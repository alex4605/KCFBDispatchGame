// 戰略模式宏觀／中觀背景路況模擬引擎：
// 包含潮汐通勤波（進城／出城／商務貨運）、土地利用與設施負荷（港區／工業區／醫院／交流道／橋梁）、
// 沿路網 BFS 蔓延之事故回堵衝擊波、塞車遲滯消散、BPR 體積延滯降速曲線與受限 A* 避塞改道。

export type TrafficTide = 'inbound' | 'outbound' | 'freight' | 'balanced';

export interface TrafficPhaseInfo {
  id: 'dawn' | 'morning_rush' | 'midday' | 'evening_rush' | 'night' | 'pre_dawn';
  label: string;
  base: number;
  color: string;
  tide: TrafficTide;
  tideLabel: string;
}

export interface TrafficJam {
  id: number;
  x: number;
  y: number;
  hops: number;
  radius: number;
  severity: number; // 0.20 ~ 0.90
  buildup: number; // 0.35 ~ 1.0 漸進累積係數
  ttl: number;
  maxTtl: number;
  kind: 'rush' | 'work' | 'signal' | 'freight' | 'incident' | 'clearing';
  label: string;
  incId?: number;
}

export interface TrafficUnitLike {
  id: number;
  cs: string;
  code: string;
  x: number;
  y: number;
  st: string;
  inc: number | null;
  path: Array<[number, number] | [number, number, number]>;
  vstats?: { safetyTier?: string; speedMult?: number } | null;
  jam?: number;
  _rerouteAt?: number;
  _jamRepAt?: number;
}

export interface TrafficIncidentLike {
  id: number;
  k: string;
  ax: number;
  ay: number;
  pol: number;
  pm?: { lvl?: number; [k: string]: unknown };
  wf?: unknown;
}

export interface TrafficFacilityLike {
  p?: readonly [number, number] | null;
  cells?: ReadonlyArray<readonly [number, number]>;
}

export interface TrafficWorldAdapter {
  N: number;
  CITY: number;
  getOX: () => number;
  getOY: () => number;
  RD: Uint8Array;
  HWL: Uint8Array;
  TR: Uint8Array;
  RG?: Uint8Array;
  MULT: readonly number[];
  getRC: () => readonly number[];
  getRR: () => readonly number[];
  getIncidents: () => readonly TrafficIncidentLike[];
  getHospitals?: () => readonly TrafficFacilityLike[];
  getStations?: () => readonly TrafficFacilityLike[];
  getUnits?: () => readonly TrafficUnitLike[];
  getSdayKind: () => string | null;
  getSimTime: () => number;
  getSeed: () => number;
  modeOf: (code: string) => number;
  isBig: (code: string) => boolean;
  canEnter: (c: number, mode: number) => boolean;
  linkOK: (a: number, b: number) => boolean;
  onJamRadio?: (u: TrafficUnitLike, tk: number, jamLv: number, dens: number) => void;
  onRerouteRadio?: (u: TrafficUnitLike, savedPct: number) => void;
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const JAM_TEMPLATES: ReadonlyArray<{
  kind: 'rush' | 'work' | 'signal' | 'freight';
  label: string;
  sev: number;
  hops: number;
}> = [
  { kind: 'rush', label: '尖峰回堵', sev: 0.64, hops: 7 },
  { kind: 'work', label: '施工縮減', sev: 0.72, hops: 5 },
  { kind: 'signal', label: '號誌壅塞', sev: 0.6, hops: 6 },
  { kind: 'freight', label: '貨運車流', sev: 0.58, hops: 6 },
];

let world: TrafficWorldAdapter | null = null;
let trfSeed = 1;
let densityGrid = new Float32Array(0);
let targetGrid = new Float32Array(0);
let scratchGrid = new Float32Array(0);
let baseGrid = new Float32Array(0);
let capacityGrid = new Float32Array(0);
let tideInGrid = new Float32Array(0);
let tideOutGrid = new Float32Array(0);
let freightGrid = new Float32Array(0);
let facilityGrid = new Float32Array(0);
let junctionMask = new Uint8Array(0);
let stationNearMask = new Uint8Array(0);

let roadCells: number[] = [];
let busyNodes: number[] = [];
let freightNodes: number[] = [];
let bridgeRampNodes: number[] = [];
let jams: TrafficJam[] = [];
let incidentBuildup = new Map<number, { buildup: number; x: number; y: number; sev: number; hops: number }>();
let nextJamId = 1;
let gridTimer = 0;
let jamSpawnTimer = 14;
let mapTrafficOnState = false;
let cityAvgDensity = 0.25;
let congestedRatio = 0;

// 專用確定性亂數產生器（不干擾主模擬 rng() 序列，且同種子完全重現）
function trfRng(): number {
  trfSeed = (trfSeed + 0x6d2b79f5) | 0;
  let t = Math.imul(trfSeed ^ (trfSeed >>> 15), 1 | trfSeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getMapTrafficOn(): boolean {
  return mapTrafficOnState;
}

export function setMapTrafficOn(v: boolean): void {
  mapTrafficOnState = Boolean(v);
}

export function toggleMapTrafficOn(): boolean {
  mapTrafficOnState = !mapTrafficOnState;
  return mapTrafficOnState;
}

/** 依遊戲時鐘（每 200 秒為一日，與 dayNF 同步）回傳當前交通時段、基礎負荷與潮汐方向 */
export function trafficPhase(simTime?: number): TrafficPhaseInfo {
  const t = simTime !== undefined ? simTime : world ? world.getSimTime() : 0;
  const dayT = (((t % 200) + 200) % 200) / 200;
  if (dayT < 0.05) {
    return {
      id: 'dawn',
      label: '清晨順暢',
      base: 0.19,
      color: '#38d39f',
      tide: 'balanced',
      tideLabel: '清晨離峰',
    };
  }
  if (dayT < 0.2) {
    const wave = Math.sin(((dayT - 0.05) / 0.15) * Math.PI);
    return {
      id: 'morning_rush',
      label: '早尖峰',
      base: 0.43 + 0.27 * wave,
      color: '#f2b138',
      tide: 'inbound',
      tideLabel: '進城潮汐',
    };
  }
  if (dayT < 0.4) {
    const lunch = Math.exp(-Math.pow((dayT - 0.29) / 0.06, 2)) * 0.12;
    return {
      id: 'midday',
      label: '日間車流',
      base: 0.29 + lunch,
      color: '#60a8ff',
      tide: 'freight',
      tideLabel: '商務貨運',
    };
  }
  if (dayT < 0.58) {
    const wave = Math.sin(((dayT - 0.4) / 0.18) * Math.PI);
    return {
      id: 'evening_rush',
      label: '晚尖峰',
      base: 0.47 + 0.32 * wave,
      color: '#f05a54',
      tide: 'outbound',
      tideLabel: '出城潮汐',
    };
  }
  if (dayT < 0.92) {
    return {
      id: 'night',
      label: '夜間順暢',
      base: 0.13,
      color: '#38d39f',
      tide: 'balanced',
      tideLabel: '夜間離峰',
    };
  }
  return {
    id: 'pre_dawn',
    label: '清晨漸增',
    base: 0.24,
    color: '#60a8ff',
    tide: 'inbound',
    tideLabel: '早班通勤',
  };
}

export function registerTrafficWorld(adapter: TrafficWorldAdapter): void {
  world = adapter;
  trafficReset();
}

function inCityCoord(x: number, y: number): boolean {
  if (!world) return false;
  const ox = world.getOX();
  const oy = world.getOY();
  return x >= ox && x < ox + world.CITY && y >= oy && y < oy + world.CITY;
}

function stampFacilityRadial(
  grid: Float32Array,
  N: number,
  cx: number,
  cy: number,
  radius: number,
  peak: number,
  RD: Uint8Array,
  HWL: Uint8Array,
): void {
  const r = Math.ceil(radius);
  const x0 = Math.max(0, cx - r);
  const x1 = Math.min(N - 1, cx + r);
  const y0 = Math.max(0, cy - r);
  const y1 = Math.min(N - 1, cy + r);
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      const k = x * N + y;
      if (!RD[k] && !HWL[k]) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d > radius) continue;
      const val = peak * (1 - d / (radius + 0.6));
      if (val > grid[k]) grid[k] = val;
    }
  }
}

export function trafficReset(): void {
  if (!world) return;
  const { N, RD, HWL, TR, RG } = world;
  const NN = N * N;
  trfSeed = ((world.getSeed() || 1) ^ 0x54524146) >>> 0 || 1;
  densityGrid = new Float32Array(NN);
  targetGrid = new Float32Array(NN);
  scratchGrid = new Float32Array(NN);
  baseGrid = new Float32Array(NN);
  capacityGrid = new Float32Array(NN);
  tideInGrid = new Float32Array(NN);
  tideOutGrid = new Float32Array(NN);
  freightGrid = new Float32Array(NN);
  facilityGrid = new Float32Array(NN);
  junctionMask = new Uint8Array(NN);
  stationNearMask = new Uint8Array(NN);

  roadCells = [];
  busyNodes = [];
  freightNodes = [];
  bridgeRampNodes = [];
  jams = [];
  incidentBuildup = new Map();
  nextJamId = 1;
  gridTimer = 0;
  jamSpawnTimer = 14;

  const rcSet = new Set(world.getRC());
  const rrSet = new Set(world.getRR());
  const ox = world.getOX();
  const oy = world.getOY();
  const cx = ox + world.CITY * 0.5;
  const cy = oy + world.CITY * 0.5;
  const maxCityR = world.CITY * 0.55;

  // 標記醫療院所周邊道路與消防分隊出車口優先區域
  const hosps = world.getHospitals ? world.getHospitals() : [];
  for (const h of hosps) {
    if (h.p) stampFacilityRadial(facilityGrid, N, h.p[0], h.p[1], 3.5, 0.22, RD, HWL);
  }
  const stations = world.getStations ? world.getStations() : [];
  for (const s of stations) {
    if (!s.p) continue;
    const sx = s.p[0];
    const sy = s.p[1];
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const nx = sx + dx;
        const ny = sy + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (Math.abs(dx) + Math.abs(dy) <= 2) {
          stationNearMask[nx * N + ny] = 1;
        }
      }
    }
  }

  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      const k = x * N + y;
      const r = RD[k];
      if (!r && !HWL[k]) continue;

      const downtown = inCityCoord(x, y);
      const distNorm = downtown ? Math.min(1, Math.hypot(x - cx, y - cy) / maxCityR) : 1;
      const centerWeight = downtown ? 1.16 - distNorm * 0.34 : 0.44;

      let roadBias = 0.34;
      let cap = 1.0;
      if (r === 3) {
        roadBias = 1.06; // 主幹道
        cap = 1.12;
      } else if (r === 7) {
        roadBias = 1.16; // 交流道匝道（匯流瓶頸）
        cap = 0.84;
      } else if (r === 6) {
        roadBias = 1.04; // 橋梁瓶頸
        cap = 0.88;
      } else if (r === 4 || HWL[k]) {
        roadBias = 0.9; // 國道／快速道路
        cap = 1.28;
      } else if (r === 2) {
        roadBias = 0.72; // 一般道路
        cap = 0.96;
      } else if (r === 1) {
        roadBias = 0.28; // 巷弄
        cap = 0.72;
      } else if (r === 5) {
        roadBias = 0.16; // 山區產業道路
        cap = 0.7;
      }

      // 參照真實道路分級（省道／快速道路／地下道等）微調負荷與容量
      const rg = RG ? RG[k] : 0;
      if (rg === 4) {
        roadBias *= 1.06;
        cap *= 1.1; // 快速道路
      } else if (rg === 5) {
        cap *= 0.88; // 地下道容易回堵
      } else if (rg === 6) {
        roadBias *= 1.05; // 省道幹道
      }

      const onArterial = rcSet.has(x) || rrSet.has(y);
      const isJunction = rcSet.has(x) && rrSet.has(y);
      if (isJunction && (r === 3 || r === 2 || r === 7)) {
        junctionMask[k] = 1;
        cap *= 0.9; // 號誌交會路口為結構性瓶頸
      }
      const jMul = isJunction ? 1.22 : onArterial ? 1.08 : 1;

      baseGrid[k] = Math.min(1.38, roadBias * centerWeight * jMul);
      capacityGrid[k] = cap;

      // 潮汐權重：早尖峰進城（外環／橋梁／匝道／市區外緣幹道）vs. 晚尖峰出城（市中心／交會口／匝道）
      const ringFactor = downtown ? Math.max(0, 1 - Math.abs(distNorm - 0.68) * 1.9) : 0.45;
      const coreFactor = downtown ? Math.max(0, 1 - distNorm * 1.15) : 0.12;
      const isBridgeOrRamp = r === 6 || r === 7;
      tideInGrid[k] =
        (isBridgeOrRamp ? 0.28 : 0) + (onArterial || r === 3 || r === 4 ? 0.18 * ringFactor : 0.05 * ringFactor);
      tideOutGrid[k] = (isBridgeOrRamp ? 0.26 : 0) + (isJunction ? 0.14 : 0) + (downtown ? 0.22 * coreFactor : 0.04);

      // 貨運與工業／港區車流場（掃描周圍 2 格是否鄰近港區 TR=3 或工業區 TR=4）
      let nearFreight = false;
      for (let dx = -2; dx <= 2 && !nearFreight; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          const tr = TR[nx * N + ny];
          if (tr === 3 || tr === 4) {
            nearFreight = true;
            break;
          }
        }
      }
      if (nearFreight) {
        freightGrid[k] = r === 3 || r === 4 || r === 7 ? 0.24 : 0.15;
      } else if (r === 4 || r === 7) {
        freightGrid[k] = 0.09;
      }

      if (r === 2 || r === 3 || r === 4 || r === 6 || r === 7 || HWL[k]) {
        roadCells.push(k);
        if (downtown && (r === 3 || r === 6 || r === 7 || isJunction)) {
          busyNodes.push(k);
        }
        if (nearFreight && (r === 3 || r === 4 || r === 7)) {
          freightNodes.push(k);
        }
        if (isBridgeOrRamp) {
          bridgeRampNodes.push(k);
        }
      }
    }
  }

  trafficRebuildGrid(true);
}

/** 沿真實連通路網（BFS）擴散壅塞回堵衝擊波，避免跨河或跨街區不合理穿透 */
function applyRoadSpillback(grid: Float32Array, jam: TrafficJam): void {
  if (!world) return;
  const { N, RD, HWL } = world;
  const startK = jam.x * N + jam.y;
  if (startK < 0 || startK >= N * N) return;

  // 若定位格本身非道路，尋找最近 1 格鄰接道路作為衝擊波起點
  let seedK = RD[startK] || HWL[startK] ? startK : -1;
  if (seedK < 0) {
    for (let d = 0; d < 4; d++) {
      const nx = jam.x + DIRS[d][0];
      const ny = jam.y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = nx * N + ny;
      if (RD[nk] || HWL[nk]) {
        seedK = nk;
        break;
      }
    }
  }
  if (seedK < 0) return;

  const maxHops = Math.max(2, Math.round(jam.hops));
  const effSev = jam.severity * jam.buildup;
  const visited = new Map<number, number>();
  const queue: number[] = [seedK];
  visited.set(seedK, 0);

  let head = 0;
  while (head < queue.length) {
    const k = queue[head++];
    const dist = visited.get(k) || 0;
    const falloff = Math.pow(1 - dist / (maxHops + 1.4), 1.15);
    const r = RD[k];
    // 橋梁、匝道與主要號誌路口回堵放大
    const bottleMul = r === 7 ? 1.16 : r === 6 || junctionMask[k] ? 1.1 : 1.0;
    const add = effSev * falloff * bottleMul;
    grid[k] = Math.min(0.98, grid[k] + add);

    if (dist >= maxHops) continue;
    const cx = (k / N) | 0;
    const cy = k % N;
    const cc = RD[k];
    const onHw = Boolean(HWL[k] && !cc);

    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0];
      const ny = cy + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = nx * N + ny;
      if (visited.has(nk)) continue;
      const nc = RD[nk];
      if (onHw) {
        if (!HWL[nk] && nc !== 4 && nc !== 7) continue;
      } else {
        if (!nc && !HWL[nk]) continue;
        if (cc && nc && !world.linkOK(cc, nc)) continue;
      }
      visited.set(nk, dist + 1);
      queue.push(nk);
    }
  }
}

function spawnDynamicJam(): void {
  if (!world || !busyNodes.length) return;
  const phase = trafficPhase();
  const sdayK = world.getSdayKind();
  const maxJams =
    sdayK === 'outage' || sdayK === 'quake'
      ? 4
      : phase.id === 'evening_rush'
        ? 3
        : phase.id === 'morning_rush' || phase.id === 'midday'
          ? 2
          : 1;
  const nonIncJams = jams.filter((j) => j.kind !== 'incident' && j.kind !== 'clearing');
  if (nonIncJams.length >= maxJams) return;

  const { N } = world;
  // 依時段與特殊日挑選具代表性的瓶頸樣本池
  let tplIdx = Math.floor(trfRng() * JAM_TEMPLATES.length);
  let pool = busyNodes;
  if (sdayK === 'outage') {
    tplIdx = 2; // 號誌壅塞
  } else if (sdayK === 'quake' && bridgeRampNodes.length && trfRng() < 0.6) {
    tplIdx = 1; // 橋梁／匝道檢修縮減
    pool = bridgeRampNodes;
  } else if (phase.id === 'midday' && freightNodes.length && trfRng() < 0.55) {
    tplIdx = 3; // 港區／工業區貨運車流
    pool = freightNodes;
  } else if (phase.id === 'night' || phase.id === 'dawn') {
    tplIdx = 1; // 夜間道路施工
  } else if (phase.id === 'morning_rush' && bridgeRampNodes.length && trfRng() < 0.5) {
    tplIdx = 0; // 進城橋梁／匝道尖峰回堵
    pool = bridgeRampNodes;
  }

  const tpl = JAM_TEMPLATES[tplIdx];
  for (let tries = 0; tries < 12; tries++) {
    const k = pool[Math.floor(trfRng() * pool.length)];
    const x = (k / N) | 0;
    const y = k % N;
    if (jams.some((j) => Math.hypot(j.x - x, j.y - y) < 11)) continue;
    const dur = 52 + trfRng() * 48;
    const sevBoost = phase.id === 'evening_rush' ? 0.12 : sdayK === 'outage' ? 0.14 : 0;
    jams.push({
      id: nextJamId++,
      x,
      y,
      hops: tpl.hops,
      radius: Math.max(3, Math.round(tpl.hops * 0.62)),
      severity: Math.min(0.86, tpl.sev + sevBoost),
      buildup: 0.55,
      ttl: dur,
      maxTtl: dur,
      kind: tpl.kind,
      label: sdayK === 'outage' && tpl.kind === 'signal' ? '停電號誌故障' : tpl.label,
    });
    return;
  }
}

/** 1-pass 路網飽和溢流擴散：當單一路段超過 0.66 飽和門檻時，溢流壓力會向鄰接道路回推 */
function runOverflowDiffusion(grid: Float32Array): void {
  if (!world) return;
  const { N, RD, HWL } = world;
  scratchGrid.set(grid);
  for (let i = 0; i < roadCells.length; i++) {
    const k = roadCells[i];
    const d = scratchGrid[k];
    if (d <= 0.66) continue;
    const spill = (d - 0.66) * 0.24;
    const cx = (k / N) | 0;
    const cy = k % N;
    const cc = RD[k];
    for (let dir = 0; dir < 4; dir++) {
      const nx = cx + DIRS[dir][0];
      const ny = cy + DIRS[dir][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = nx * N + ny;
      const nc = RD[nk];
      if (!nc && !HWL[nk]) continue;
      if (cc && nc && !world.linkOK(cc, nc)) continue;
      const nextVal = Math.min(0.96, grid[nk] + spill);
      if (nextVal > grid[nk]) grid[nk] = nextVal;
    }
  }
}

export function trafficRebuildGrid(instant = true): void {
  if (!world || !densityGrid.length) return;
  const { N, RD } = world;
  const phase = trafficPhase();
  const sdayK = world.getSdayKind();

  // 天候／特殊日對道路有效容量與基礎干擾之影響
  const capWeatherMul = sdayK === 'typhoon' ? 0.72 : sdayK === 'rain' ? 0.84 : sdayK === 'quake' ? 0.82 : 1.0;
  const baseWeatherAdd =
    sdayK === 'outage' ? 0.16 : sdayK === 'typhoon' ? 0.15 : sdayK === 'rain' ? 0.1 : sdayK === 'quake' ? 0.12 : 0;

  const isDaytime = phase.id === 'morning_rush' || phase.id === 'midday' || phase.id === 'evening_rush';

  for (let i = 0; i < roadCells.length; i++) {
    const k = roadCells[i];
    let demand = phase.base * baseGrid[k];
    if (phase.tide === 'inbound') demand += tideInGrid[k];
    else if (phase.tide === 'outbound') demand += tideOutGrid[k];
    else if (phase.tide === 'freight') demand += freightGrid[k] + facilityGrid[k] * 0.85;
    else demand += freightGrid[k] * 0.25;

    if (isDaytime && phase.tide !== 'freight') {
      demand += facilityGrid[k] * 0.5;
    }

    // 特殊日結構性瓶頸：停電重創號誌交會口、地震影響橋梁與匝道
    if (sdayK === 'outage' && junctionMask[k]) demand += 0.3;
    if (sdayK === 'quake' && (RD[k] === 6 || RD[k] === 7)) demand += 0.26;

    const effCap = Math.max(0.45, (capacityGrid[k] || 1) * capWeatherMul);
    const vc = demand / effCap;
    // 非線性飽和映射（低負荷接近線性，接近容量 0.7+ 時加速爬升）
    const nonlinear = vc <= 0.55 ? vc : 0.55 + Math.pow(vc - 0.55, 0.88) * 0.92;
    targetGrid[k] = Math.min(0.95, Math.max(0.05, nonlinear + baseWeatherAdd));
  }

  // 統計各案件現場集結車輛數（無警力交管時，過多救災車會微幅擠壓路權）
  const onSceneCount = new Map<number, number>();
  const units = world.getUnits ? world.getUnits() : [];
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.inc != null && (u.st === 'on' || u.st === 'work' || u.st === 'stage')) {
      onSceneCount.set(u.inc, (onSceneCount.get(u.inc) || 0) + 1);
    }
  }

  // 同步事故回堵，並將剛結案之重大回堵轉為漸進消散尾流（clearing）
  jams = jams.filter((j) => j.kind !== 'incident');
  const activeIncIds = new Set<number>();
  const incs = world.getIncidents();
  for (const inc of incs) {
    if (inc.wf) continue;
    const ax = inc.ax;
    const ay = inc.ay;
    if (ax < 0 || ay < 0 || ax >= N || ay >= N) continue;
    const isRoadInc =
      inc.k === 'rtc' ||
      inc.k === 'hiway' ||
      inc.k === 'pileup' ||
      inc.k === 'buscrash' ||
      inc.k === 'carfire' ||
      inc.k === 'truckfire' ||
      inc.k === 'tanker';
    const lvl = Number(inc.pm?.lvl || 0);
    if (!isRoadInc && lvl < 2) continue;

    activeIncIds.add(inc.id);
    const prevRec = incidentBuildup.get(inc.id);
    const buildup = prevRec ? Math.min(1, prevRec.buildup + (instant ? 0 : 0.08)) : 0.76;

    const polFactor = inc.pol >= 2 ? 0.5 : 1.0; // 警方到場交管可緩解一半回堵
    const stagedN = onSceneCount.get(inc.id) || 0;
    const crowdAdd = inc.pol >= 2 ? 0 : Math.min(0.14, Math.max(0, stagedN - 3) * 0.035);
    const sev = Math.min(0.9, ((isRoadInc ? 0.76 : 0.48 + lvl * 0.08) + crowdAdd) * polFactor);
    const hops = isRoadInc ? (inc.pol >= 2 ? 5 : 8) : inc.pol >= 2 ? 4 : 6;
    incidentBuildup.set(inc.id, { buildup, x: ax, y: ay, sev, hops });

    jams.push({
      id: -inc.id,
      x: ax,
      y: ay,
      hops,
      radius: Math.max(3, hops * 0.58),
      severity: sev,
      buildup,
      ttl: 99,
      maxTtl: 99,
      kind: 'incident',
      label: inc.pol >= 2 ? '警力疏導' : '事故回堵',
      incId: inc.id,
    });
  }

  // 已結案的事故回堵：轉為短暫的「車潮消散」餘波（instant 重建時直接清除）
  for (const [incId, rec] of incidentBuildup) {
    if (!activeIncIds.has(incId)) {
      incidentBuildup.delete(incId);
      if (!instant && rec.sev >= 0.42) {
        const dur = 18;
        jams.push({
          id: nextJamId++,
          x: rec.x,
          y: rec.y,
          hops: Math.max(3, Math.round(rec.hops * 0.7)),
          radius: Math.max(2.5, rec.hops * 0.42),
          severity: rec.sev * 0.65,
          buildup: 1,
          ttl: dur,
          maxTtl: dur,
          kind: 'clearing',
          label: '車潮消散',
        });
      }
    }
  }

  // 將所有回堵熱點沿路網 BFS 疊加至 targetGrid
  for (const jam of jams) {
    applyRoadSpillback(targetGrid, jam);
  }

  // 1-pass 飽和溢流擴散
  runOverflowDiffusion(targetGrid);

  // 套用至實際 densityGrid（instant 模式直接對齊；週期推演採非對稱遲滯平滑）
  let sum = 0;
  let congested = 0;
  const cnt = roadCells.length;
  for (let i = 0; i < cnt; i++) {
    const k = roadCells[i];
    const tgt = targetGrid[k];
    let cur: number;
    if (instant) {
      cur = tgt;
    } else {
      const prev = densityGrid[k];
      const alpha = tgt >= prev ? 0.56 : 0.3; // 壅塞累積快、消散慢（遲滯效應）
      cur = prev + (tgt - prev) * alpha;
    }
    densityGrid[k] = cur;
    sum += cur;
    if (cur >= 0.55) congested++;
  }

  cityAvgDensity = cnt ? sum / cnt : phase.base;
  congestedRatio = cnt ? congested / cnt : 0;
}

export function trafficDensityAt(k: number): number {
  if (k < 0 || k >= densityGrid.length) return 0;
  return densityGrid[k];
}

export function trafficDensityXY(x: number, y: number): number {
  if (!world) return 0;
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (rx < 0 || ry < 0 || rx >= world.N || ry >= world.N) return 0;
  return densityGrid[rx * world.N + ry];
}

/** 依 BPR 非線性體積延滯曲線計算車輛在目前格位的交通降速係數（0.30 ~ 1.0），並寫入 u.jam 等級 */
export function trafficUnitSlow(u: TrafficUnitLike, tk: number): number {
  if (!world || !densityGrid.length) return 1;
  const mode = world.modeOf(u.code);
  if (mode === 2) {
    u.jam = 0;
    return 1; // 船艇走水域不受路況影響
  }
  const r = world.RD[tk];
  if (!r && !world.HWL[tk]) {
    u.jam = 0;
    return 1;
  }
  const dens = densityGrid[tk] || 0;
  const emergency = u.st === 'go' || u.st === 'tx' || u.st === 'hosp';
  const big = world.isBig(u.code);

  // 鳴笛執勤車於中低車流可由民車禮讓通行；分隊出車口享有輕微優先號誌禮讓
  const stnBonus = emergency && stationNearMask[tk] ? 0.05 : 0;
  const thresh = (emergency ? (big ? 0.34 : 0.4) : 0.22) + stnBonus;
  if (dens <= thresh) {
    u.jam = 0;
    return 1;
  }

  // BPR 風格非線性延滯：進入高負荷區後延滯迅速上升，重型車輛受限更明顯
  const norm = Math.min(1, (dens - thresh) / (1 - thresh));
  const alpha = emergency ? (big ? 2.15 : 1.55) : 2.3;
  let mul = 1 / (1 + alpha * Math.pow(norm, 1.45));

  // V2X 優先號誌／主動防撞系統可緩解部分路口回堵
  const st = u.vstats?.safetyTier;
  if (st === 'adas_pro') mul = mul + (1 - mul) * 0.28;
  else if (st === 'adas') mul = mul + (1 - mul) * 0.12;

  const prevJam = u.jam || 0;
  mul = Math.max(0.3, Math.min(1, mul));
  u.jam = mul <= 0.62 ? 2 : mul <= 0.84 ? 1 : 0;

  // 出勤／後送途中遇塞車時透過無線電向安民（勤務指揮中心）回報所在路段
  if (emergency && u.inc != null && u.jam >= 1 && (u.jam === 2 || prevJam === 0) && dens >= 0.5 && world.onJamRadio) {
    const now = world.getSimTime();
    if (u._jamRepAt === undefined || now - u._jamRepAt >= 48) {
      u._jamRepAt = now;
      world.onJamRadio(u, tk, u.jam, dens);
    }
  }
  return mul;
}

/** 遇嚴重塞車時，以二元最小堆積受限 A* 尋找低壅塞繞道；若有效時間縮短 ≥14% 則即時改道 */
export function trafficTryReroute(u: TrafficUnitLike): boolean {
  if (!world || !densityGrid.length) return false;
  if (u.st !== 'go' && u.st !== 'tx' && u.st !== 'hosp') return false;
  if (!u.path || u.path.length < 8) return false;
  const mode = world.modeOf(u.code);
  if (mode === 2) return false;

  const first = u.path[0];
  const goal = u.path[u.path.length - 1];
  // 位於高架國道分層（p[2] === 1）或目的地在高架層時不強制改走平面路，避免跨層瞬移
  if ((first && first[2]) || (goal && goal[2])) return false;

  const now = world.getSimTime();
  if (u._rerouteAt !== undefined && now - u._rerouteAt < 18) return false;
  u._rerouteAt = now;

  // 評估現行剩餘路徑的壅塞加權成本
  const { N, RD, HWL, MULT } = world;
  const evalPathCost = (pts: ReadonlyArray<readonly number[]>): number => {
    let cost = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const k = p[0] * N + p[1];
      const c = p[2] ? 4 : RD[k] || (HWL[k] ? 4 : 2);
      const spd = Math.max(0.25, (MULT[c] || 1) * (1 - Math.max(0, (densityGrid[k] || 0) - 0.35) * 0.88));
      cost += 1 / spd;
    }
    return cost;
  };

  const curCost = evalPathCost(u.path);
  const startX = Math.max(0, Math.min(N - 1, Math.round(u.x)));
  const startY = Math.max(0, Math.min(N - 1, Math.round(u.y)));
  const gx = goal[0];
  const gy = goal[1];

  // 若起點在無平面路的純高架格，略過改道
  const startK = startX * N + startY;
  const goalK = gx * N + gy;
  if (startK === goalK || !RD[startK] || !RD[goalK]) return false;

  // 以二元最小堆積加速局部視窗 A* 搜尋（最多擴展 1600 節點）
  const gScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const heap: Array<{ k: number; f: number; g: number }> = [];
  const pushHeap = (node: { k: number; f: number; g: number }): void => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= heap[i].f) break;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
  };
  const popHeap = (): { k: number; f: number; g: number } => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      const len = heap.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let sm = i;
        if (l < len && heap[l].f < heap[sm].f) sm = l;
        if (r < len && heap[r].f < heap[sm].f) sm = r;
        if (sm === i) break;
        const tmp = heap[sm];
        heap[sm] = heap[i];
        heap[i] = tmp;
        i = sm;
      }
    }
    return top;
  };

  pushHeap({ k: startK, f: (Math.abs(gx - startX) + Math.abs(gy - startY)) / 2.4, g: 0 });
  gScore.set(startK, 0);

  const closed = new Set<number>();
  let expanded = 0;
  let found = false;

  while (heap.length && expanded < 1600) {
    const cur = popHeap();

    if (cur.k === goalK) {
      found = true;
      break;
    }
    if (closed.has(cur.k)) continue;
    closed.add(cur.k);
    expanded++;

    const cx = (cur.k / N) | 0;
    const cy = cur.k % N;
    const cc = RD[cur.k];

    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0];
      const ny = cy + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = nx * N + ny;
      if (closed.has(nk)) continue;
      const nc = RD[nk];
      if (!world.canEnter(nc, mode) || !world.linkOK(cc, nc)) continue;

      const dens = densityGrid[nk] || 0;
      const effSpd = Math.max(0.22, (MULT[nc] || 1) * (1 - Math.max(0, dens - 0.35) * 0.92));
      const ng = cur.g + 1 / effSpd;
      const prev = gScore.get(nk);
      if (prev === undefined || ng < prev) {
        gScore.set(nk, ng);
        cameFrom.set(nk, cur.k);
        const h = (Math.abs(gx - nx) + Math.abs(gy - ny)) / 2.4;
        pushHeap({ k: nk, f: ng + h, g: ng });
      }
    }
  }

  if (!found) return false;
  const newPath: Array<[number, number]> = [];
  let trace = goalK;
  while (trace !== startK) {
    newPath.push([(trace / N) | 0, trace % N]);
    const p = cameFrom.get(trace);
    if (p === undefined) return false;
    trace = p;
  }
  newPath.reverse();
  if (!newPath.length) return false;

  const newCost = evalPathCost(newPath);
  if (newCost >= curCost * 0.86) return false;

  u.path = newPath;
  const savedPct = Math.round(((curCost - newCost) / curCost) * 100);
  if (world.onRerouteRadio) world.onRerouteRadio(u, savedPct);
  return true;
}

/** 推進背景路況狀態：動態壅塞累積／消散、瓶頸生成與非對稱遲滯網格更新 */
export function trafficStep(dt: number): void {
  if (!world || !densityGrid.length) return;

  // 1. 動態壅塞與消散尾流計時更新
  for (let i = jams.length - 1; i >= 0; i--) {
    const j = jams[i];
    if (j.kind === 'incident') continue;
    j.ttl -= dt;
    if (j.kind === 'clearing') {
      j.buildup = Math.max(0, j.ttl / Math.max(1, j.maxTtl));
    } else {
      // 動態瓶頸具「前段累積、尾段疏解」包絡線
      const age = j.maxTtl - j.ttl;
      if (age < 12) j.buildup = 0.55 + (age / 12) * 0.45;
      else if (j.ttl < 14) j.buildup = Math.max(0.2, j.ttl / 14);
      else j.buildup = 1.0;
    }
    if (j.ttl <= 0) jams.splice(i, 1);
  }

  jamSpawnTimer -= dt;
  if (jamSpawnTimer <= 0) {
    spawnDynamicJam();
    jamSpawnTimer = 24 + trfRng() * 22;
  }

  // 2. 週期推進路況模擬網格（非對稱遲滯 + 路網溢流擴散）
  gridTimer -= dt;
  if (gridTimer <= 0) {
    trafficRebuildGrid(false);
    gridTimer = 0.9;
  }
}

export function trafficHudSummary(): {
  label: string;
  color: string;
  jamCount: number;
  avg: number;
  tide: string;
  congestedPct: number;
  tooltip: string;
} {
  const phase = trafficPhase();
  const activeJams = jams.filter((j) => j.kind !== 'clearing');
  const jamCount = activeJams.length;
  const congestedPct = Math.round(congestedRatio * 100);
  const heavy = cityAvgDensity >= 0.54 || congestedPct >= 36 || jamCount >= 3;
  const label = heavy
    ? `${phase.label}·塞${jamCount}`
    : jamCount > 0
      ? `${phase.label}·${jamCount}處回堵`
      : phase.label;
  const color = heavy ? '#f05a54' : phase.color;
  const avgPct = Math.round(cityAvgDensity * 100);
  const tooltip = `即時路況（點擊切換地圖路況色帶）｜${phase.label}（${phase.tideLabel}）· 平均負荷 ${avgPct}% · 壅塞路段 ${congestedPct}% · 活躍瓶頸 ${jamCount} 處`;
  return { label, color, jamCount, avg: cityAvgDensity, tide: phase.tideLabel, congestedPct, tooltip };
}

export function trafficSnapshot(): {
  phase: TrafficPhaseInfo;
  jams: ReadonlyArray<TrafficJam>;
  avgDensity: number;
  congestedRatio: number;
  tideLabel: string;
  overlayOn: boolean;
} {
  const phase = trafficPhase();
  return {
    phase,
    jams: jams.slice(),
    avgDensity: cityAvgDensity,
    congestedRatio,
    tideLabel: phase.tideLabel,
    overlayOn: mapTrafficOnState,
  };
}

/** 在戰略地圖畫布上繪製即時路況色帶（按「路況」按鈕開啟）與壅塞熱點標記 */
export function trafficDrawMap(
  ctx: CanvasRenderingContext2D,
  c: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): void {
  if (!world || !densityGrid.length) return;
  const { N, RD, HWL } = world;
  ctx.save();

  // 1. 開啟「路況」圖層時，依道路等級與即時負荷繪製清晰的交通壅塞色帶
  if (mapTrafficOnState) {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const k = x * N + y;
        const r = RD[k];
        if (!r && !HWL[k]) continue;
        if (r === 1 || r === 5) continue;
        const d = densityGrid[k];
        if (d < 0.28) ctx.fillStyle = 'rgba(56, 211, 159, 0.24)';
        else if (d < 0.48) ctx.fillStyle = 'rgba(242, 177, 56, 0.36)';
        else if (d < 0.68) ctx.fillStyle = 'rgba(249, 115, 22, 0.50)';
        else ctx.fillStyle = 'rgba(240, 90, 84, 0.64)';

        // 幹道／橋梁／匝道／國道色帶略寬，一般道路保持精簡
        const isMain = r === 3 || r === 4 || r === 6 || r === 7 || Boolean(HWL[k]);
        const pad = Math.max(0.8, c * (isMain ? 0.16 : 0.26));
        const sz = Math.max(1.5, c - pad * 2);
        ctx.fillRect(x * c + pad, y * c + pad, sz, sz);
      }
    }
  }

  // 2. 壅塞熱點標示（開啟路況圖層時顯示全部熱點與嚴重度；未開時只顯示重大事故回堵警示環）
  for (let i = 0; i < jams.length; i++) {
    const jam = jams[i];
    if (jam.x < x0 - 6 || jam.x > x1 + 6 || jam.y < y0 - 6 || jam.y > y1 + 6) continue;
    const effSev = jam.severity * jam.buildup;
    if (!mapTrafficOnState && (jam.kind !== 'incident' || effSev < 0.55)) continue;
    const jx = (jam.x + 0.5) * c;
    const jy = (jam.y + 0.5) * c;
    const rad = Math.max(10, jam.radius * c * 0.55);

    const strokeCol =
      jam.kind === 'incident'
        ? 'rgba(240, 90, 84, 0.62)'
        : jam.kind === 'clearing'
          ? 'rgba(96, 168, 255, 0.50)'
          : 'rgba(242, 177, 56, 0.58)';
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = mapTrafficOnState ? 1.8 : 1.25;
    ctx.setLineDash(jam.kind === 'clearing' ? [3, 4] : [4, 3]);
    ctx.beginPath();
    ctx.arc(jx, jy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (mapTrafficOnState && c >= 9) {
      const pct = Math.min(99, Math.max(15, Math.round(effSev * 100)));
      const txt = `${jam.label} ${pct}%`;
      ctx.font = '600 10px "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(txt).width + 10;
      ctx.fillStyle = 'rgba(19, 23, 29, 0.90)';
      ctx.fillRect(jx - tw / 2, jy - 18, tw, 15);
      ctx.strokeStyle = jam.kind === 'incident' ? '#f05a54' : jam.kind === 'clearing' ? '#60a8ff' : '#f2b138';
      ctx.lineWidth = 1;
      ctx.strokeRect(jx - tw / 2, jy - 18, tw, 15);
      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, jx, jy - 10.5);
    }
  }

  ctx.restore();
}
