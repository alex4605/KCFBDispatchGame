// 全域狀態、地圖生成、路徑搜尋、車輛與開局
'use strict';
const RD = new Uint8Array(N * N),
  TR = new Uint8Array(N * N),
  SH = new Float32Array(N * N),
  RUN = new Uint8Array(N * N);
// 鄉間地貌細節（只影響繪製）：CROP 作物／設施種類、CANAL 灌溉水圳
const CROP = new Uint8Array(N * N),
  CANAL = new Uint8Array(N * N);
// 山坡郊區：市區與東北山區交界的過渡帶（燕坪、澄碧湖、遊樂園、長青一帶），值為離平地的距離（1～7）
const HILL = new Uint8Array(N * N);
// 道路分層與分級
// HWL：此格有「高速公路層」從地面道路／水面上方（高架）或下方（地下道）交錯通過，兩層不互通
// HG：此格高速公路的等級（RGK.HWE 高架國道、RGK.HWG 平面國道、RGK.EXP 快速道路），RG：地面道路等級，RGF：生成時指定的等級
const HWL = new Uint8Array(N * N),
  HG = new Uint8Array(N * N),
  RG = new Uint8Array(N * N),
  RGF = new Uint8Array(N * N);
const RGK = {
  HWE: 1,
  HWG: 2,
  RAMP: 3,
  EXP: 4,
  UND: 5,
  PROV: 6,
  CNTY: 7,
  CITY: 8,
  TWN: 9,
  IND: 10,
  PATH: 11,
  AIRS: 12,
  TWY: 13,
};
const RGN = [
  '',
  '高速公路（高架）',
  '高速公路（平面）',
  '高速公路匝道',
  '快速道路',
  '地下道',
  '省道',
  '縣道',
  '市道',
  '鄉道',
  '產業道路',
  '小徑',
  '機場聯絡道',
  '滑行道',
];
let ROUTES = []; // 有編號的路線：{n:'台3', g, cells}
// 郊區：市區外圍（含機場一帶）與鄉間緊鄰市區的一圈，街廓較大、混有農地與工廠
const SUBX = 74,
  SUBY = 86;
// 北側（岡原、橋尾以北）的郊區帶較寬，約 12 格才過渡到鄉間
const isSub = (x, y) =>
  (x >= 0 && y >= 0 && x < N && y < N && HILL[K(x, y)] > 0) ||
  (inCity(x, y)
    ? x - OX >= SUBX || y - OY >= SUBY
    : Math.max(OX - x, (x - OX - CITY + 1) * 0.8, (OY - y) * 0.75, (y - OY - CITY + 1) * 0.8) <= 9);
const K = (x, y) => x * N + y;
const RC = [],
  RR = [];
/** @type {Station[]} */
let SPOT = [];
let FX = 0,
  FY = 0,
  FYE = 0;
/** @type {any[]} */
let HOSP = [];
/** @type {{ x0: number, y0: number, x1: number, y1: number, [key: string]: any } | null} */
let AP = null; // AP：機場範圍
/** @type {GameState} */
let S;
let cw = 900,
  ch = 700,
  base = 14,
  zoom = 2,
  cam = { x: 0, y: 0 },
  uid = 1;
/** @type {number | null} */
let sel = null;
/** @type {number | null} */
let selU = null;
let paused = false,
  last = 0,
  uiT = 0,
  msg = '',
  mt = 0,
  shopSt = 0,
  rosterOn = false,
  rsh = '',
  dpr = 1;
const cell = () => base * zoom;
const pick = (a) => a[Math.floor(rng() * a.length)];
const wpick = (o) => {
  const r = rng();
  let s = 0;
  for (const k in o) {
    s += o[k];
    if (r < s) return k;
  }
  return Object.keys(o)[0];
};
const cls = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? RD[K(x, y)] : 0);
const ter = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? TR[K(x, y)] : 0);
const linkOK = (a, b) => (!a || !b ? false : (a === 4) !== (b === 4) ? a === 7 || b === 7 : true);
const modeOf = (code) => (BOAT[code] ? 2 : BIG[code] ? 1 : 0);
const kcls = (k, mode) => RD[k] || (mode === 2 && TR[k] === 1 ? 8 : 0);
const canEnter = (c, mode) => (!c ? false : c === 8 ? mode === 2 : !(mode === 1 && (c === 1 || c === 5)));
const isBig = (c) => !!BIG[c];
const isBoat = (c) => !!BOAT[c];
const DIR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function comps() {
  const lab = new Int32Array(N * N).fill(-1);
  let n = 0,
    sizes = [];
  for (let k = 0; k < N * N; k++) {
    if ((!RD[k] && !HWL[k]) || lab[k] >= 0) continue;
    const q = [k];
    lab[k] = n;
    let sz = 0;
    while (q.length) {
      const c = q.pop();
      sz++;
      const x = (c / N) | 0,
        y = c % N;
      for (let i = 0; i < 4; i++) {
        const nx = x + DIR[i][0],
          ny = y + DIR[i][1];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const nk = K(nx, ny);
        if ((!RD[nk] && !HWL[nk]) || lab[nk] >= 0) continue;
        if (!HWL[c] && !HWL[nk] && !linkOK(RD[c], RD[nk])) continue; // 有分層的格子在連通檢查時視為兩層都可通
        lab[nk] = n;
        q.push(nk);
      }
    }
    sizes.push(sz);
    n++;
  }
  return { lab, sizes };
}
function oneComponent() {
  const c = comps();
  return c.sizes.length <= 1;
}
function pruneIslands() {
  const { lab, sizes } = comps();
  if (!sizes.length) return;
  let best = 0;
  for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[best]) best = i;
  for (let k = 0; k < N * N; k++)
    if ((RD[k] || HWL[k]) && lab[k] !== best) {
      RD[k] = 0;
      HWL[k] = 0;
      HG[k] = 0;
    }
}
/** 最近的道路格（找不到回傳 null） @returns {[number,number]|null} */
function nbRoad(x, y) {
  for (let i = 0; i < 4; i++) {
    const c = cls(x + DIR[i][0], y + DIR[i][1]);
    if (c && c !== 4) return [x + DIR[i][0], y + DIR[i][1]];
  }
  const d2 = [
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ];
  for (let i = 0; i < 4; i++) {
    const c = cls(x + d2[i][0], y + d2[i][1]);
    if (c && c !== 4) return [x + d2[i][0], y + d2[i][1]];
  }
  return null;
}
function grid() {
  RC.length = 0;
  RR.length = 0;
  const sc = [3, 4, 3, 5, 4, 3, 5, 4],
    sr = [4, 3, 4, 3, 4, 5, 3, 4, 5, 3];
  for (let x = 0, i = 0; x < CITY; x += sc[i++ % sc.length]) RC.push(x);
  if (RC[RC.length - 1] !== CITY - 1) RC.push(CITY - 1);
  for (let y = 0, i = 0; y < CITY; y += sr[i++ % sr.length]) RR.push(y);
  if (RR[RR.length - 1] !== CITY - 1) RR.push(CITY - 1);
}
const inCity = (x, y) => x >= OX && y >= OY && x < OX + CITY && y < OY + CITY;
function inFacility(x, y) {
  for (let i = 0; i < SPOT.length; i++) if (SPOT[i].p && SPOT[i].p[0] === x && SPOT[i].p[1] === y) return true;
  for (const h of HOSP) for (const q of h.cells || [h.p]) if (q[0] === x && q[1] === y) return true;
  if (typeof SCHOOL !== 'undefined' && SCHOOL && SCHOOL.set && SCHOOL.set.has(K(x, y))) return true;
  if (typeof POL_TC !== 'undefined' && POL_TC && POL_TC.set && POL_TC.set.has(K(x, y))) return true;
  if (typeof MTN_TC !== 'undefined' && MTN_TC && MTN_TC.set && MTN_TC.set.has(K(x, y))) return true;
  if (typeof LMKC !== 'undefined' && LMKC.has(K(x, y))) return true;
  return false;
}
// 山坡郊區過渡帶：東北山區靠市區的一側約 7 格改為坡地住宅區（市區棋盤幹道延伸進來、次要道路稀疏）
// HILL 值代表坡度高低：市區側約 6 格為 1～4（山腳的低密度住宅，港都長青、澄碧湖在這一帶），原本山林的一側 5～11（坡地住宅、果園與樹林）
function hillBelt() {
  HILL.fill(0);
  const bfs = (seed, into, D) => {
    const dist = new Int16Array(N * N).fill(-1),
      q = [];
    for (let x = 0; x < CITY; x++)
      for (let y = 0; y < CITY; y++) {
        const k = K(x, y);
        if (seed(k)) {
          dist[k] = 0;
          q.push(k);
        }
      }
    for (let i = 0; i < q.length; i++) {
      const k = q[i],
        x = (k / N) | 0,
        y = k % N;
      if (dist[k] >= D) continue;
      for (const d of DIR) {
        const nx = x + d[0],
          ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= CITY || ny >= CITY) continue;
        const nk = K(nx, ny);
        if (dist[nk] >= 0 || !into(nk)) continue;
        dist[nk] = dist[k] + 1;
        q.push(nk);
      }
    }
    return dist;
  };
  const land = (k) => TR[k] !== 2 && TR[k] !== 1 && TR[k] !== 4;
  const din = bfs(
      (k) => land(k),
      (k) => TR[k] === 2,
      7,
    ),
    dout = bfs(
      (k) => TR[k] === 2,
      (k) => land(k),
      6,
    );
  for (let k = 0; k < N * N; k++) {
    if (din[k] > 0) {
      HILL[k] = 4 + din[k];
      TR[k] = 0;
    } else if (dout[k] > 0) HILL[k] = Math.max(1, 5 - dout[k]);
  }
}
// 鋪完道路後：坡地上沒有道路的地方，越往山上越多樹林與果園（成片），其餘為低密度住宅
function hillCover() {
  for (let x = 0; x < CITY; x++)
    for (let y = 0; y < CITY; y++) {
      const k = K(x, y),
        d = HILL[k];
      if (!d || RD[k]) continue;
      const b = Math.abs((Math.sin(((x / 3) | 0) * 12.9898 + ((y / 3) | 0) * 78.233) * 43758.5453) % 1);
      if (d <= 4) {
        if (b < 0.04 * d) TR[k] = 5;
        continue;
      } // 山腳：偶有菜園果園
      const e = d - 4;
      if (b < 0.12 + 0.07 * e) TR[k] = 2;
      else if (b < 0.3 + 0.05 * e) TR[k] = 5;
    }
}
function build() {
  OX = 0;
  OY = 0;
  RTOWN.forEach((t, i) => (t.c = RTOWN0[i].slice()));
  // 清掉上一局的設施位置：道路鋪設會避開設施格（inFacility），沿用舊位置會讓同一種子建出不同地圖
  SPOT = [];
  HOSP = [];
  AP = null;
  if (typeof SCHOOL !== 'undefined') {
    SCHOOL = null;
    POL_TC = null;
    MTN_TC = null;
  }
  if (typeof LMKC !== 'undefined') {
    LMK = [];
    LMKC.clear();
  }
  grid();
  RD.fill(0);
  TR.fill(0);
  SH.fill(0);
  RUN.fill(0);
  CROP.fill(0);
  CANAL.fill(0);
  HILL.fill(0);
  HWL.fill(0);
  HG.fill(0);
  RG.fill(0);
  RGF.fill(0);
  ROUTES = [];
  // 水域：蜿蜒河道 + 西南港灣
  for (let y = 0; y < CITY; y++) {
    const c = (9 + 4.5 * Math.sin(y / 7.5 / MF) + 1.5 * Math.sin(y / 3.1 / MF)) * MF;
    for (let x = 0; x < CITY; x++) if (Math.abs(x - c) < 1.8) TR[K(x, y)] = 1;
  }
  // 西南海面：市區以南沿海岸線往東南延伸（海岸線略有起伏）
  for (let y = Math.round(55 * MF); y < N; y++) {
    const cx = Math.round(17 * MF) + (y >= CITY ? 3 * Math.sin(y / 7) + (y - CITY) * 0.18 : 0);
    for (let x = 0; x < cx; x++) TR[K(x, y)] = 1;
  }
  // 市中心運河（戀河型）：由河道向東南蜿蜒
  for (let x = Math.round(14 * MF); x < Math.round(40 * MF); x++) {
    const cy = Math.round(34 * MF + 3 * Math.sin(x / 5));
    for (let d = -1; d <= 0; d++) if (cy + d > 0 && cy + d < N) TR[K(x, cy + d)] = 1;
  }
  // 西側海岸線
  for (let y = 0; y < Math.round(40 * MF); y++)
    for (let x = 0; x < 2 + Math.round(1.5 * Math.sin(y / 6) + 1.5); x++) TR[K(x, y)] = 1;
  // 山林：東北大片
  for (let x = Math.round(44 * MF); x < CITY; x++)
    for (let y = 0; y < CITY; y++) if (x - 44 * MF + y < 26 * MF) TR[K(x, y)] = 2;
  for (let x = Math.round(53 * MF); x < CITY; x++) for (let y = 0; y < Math.round(28 * MF); y++) TR[K(x, y)] = 2;
  ruralTerrain();
  hillBelt();
  // 南側丘陵
  for (let x = Math.round(20 * MF); x < Math.round(32 * MF); x++)
    for (let y = Math.round(58 * MF); y < CITY - 1; y++) if (rng() < 0.9) TR[K(x, y)] = 2;
  // 港區：南側舊港與河岸貨櫃場
  for (let x = Math.round(3 * MF); x < Math.round(18 * MF); x++)
    for (let y = Math.round(50 * MF); y < Math.round(55 * MF); y++) if (TR[K(x, y)] !== 1) TR[K(x, y)] = 3;
  for (let x = Math.round(13 * MF); x < Math.round(19 * MF); x++)
    for (let y = Math.round(28 * MF); y < Math.round(33 * MF); y++) if (TR[K(x, y)] !== 1) TR[K(x, y)] = 3;
  // 機場：東南跑道與停機坪（東西向長方形）
  for (let x = Math.round(45 * MF); x < Math.round(60 * MF); x++)
    for (let y = Math.round(45 * MF); y < Math.round(55 * MF); y++) TR[K(x, y)] = 4;
  // 郊區：市區外圍零星農地（以 4×4 區塊決定，成片）
  for (let x = 0; x < CITY; x++)
    for (let y = 0; y < CITY; y++) {
      const k = K(x, y);
      if (!isSub(x, y) || TR[k]) continue;
      const b = (Math.sin((x >> 2) * 12.9898 + (y >> 2) * 78.233) * 43758.5453) % 1;
      if (Math.abs(b) < 0.3) TR[k] = 5;
    }
  const set = (x, y, c) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const k = K(x, y);
    if (TR[k] === 1) return; // 水域不鋪路
    RD[k] = TR[k] === 2 ? 5 : c;
  }; // 山林一律降為產業道路
  // 山林裡只保留少數棋盤道路（每 4 條留 1 條），其餘不鋪
  // 郊區街廓較大：次要道路只留每 4 條 1 條；山林裡不鋪棋盤道路（另以幾條蜿蜒道路進山）
  const keep = (i, x, y) => TR[K(x, y)] !== 2 && (!isSub(x, y) || i % 2 === 1 || i % 4 === 0);
  for (let i = 0; i < RC.length; i++)
    for (let y = 0; y < CITY; y++) if (keep(i, RC[i], y)) set(RC[i], y, i % 2 ? 3 : 2);
  for (let i = 0; i < RR.length; i++)
    for (let x = 0; x < CITY; x++) if (keep(i, x, RR[i])) set(x, RR[i], i % 2 ? 3 : 2);
  hillCover();
  // 機場：場內不鋪路，外圍一圈環場道路，西側航廈有連外道路
  {
    const ax0 = Math.round(45 * MF),
      ax1 = Math.round(60 * MF) - 1,
      ay0 = Math.round(45 * MF),
      ay1 = Math.round(55 * MF) - 1;
    AP = { x0: ax0, x1: ax1, y0: ay0, y1: ay1 };
    for (let x = ax0; x <= ax1; x++) for (let y = ay0; y <= ay1; y++) RD[K(x, y)] = 0;
    for (let x = ax0 - 1; x <= ax1 + 1; x++)
      for (const y of [ay0 - 1, ay1 + 1]) if (TR[K(x, y)] !== 1) RD[K(x, y)] = RD[K(x, y)] || 2;
    for (let y = ay0 - 1; y <= ay1 + 1; y++)
      for (const x of [ax0 - 1, ax1 + 1]) if (x < CITY && TR[K(x, y)] !== 1) RD[K(x, y)] = RD[K(x, y)] || 2;
    airportLayout();
  }
  // 橋樑：部分幹道跨河；只跨窄水道（連續水面 5 格以內、兩岸都是陸地），不往海裡鋪
  const bridge = (cells) => {
    let i = 0;
    while (i < cells.length) {
      if (TR[cells[i]] !== 1) {
        i++;
        continue;
      }
      let j = i;
      while (j < cells.length && TR[cells[j]] === 1) j++;
      if (i > 0 && j < cells.length && j - i <= 5) for (let q = i; q < j; q++) RD[cells[q]] = 6;
      i = j;
    }
  };
  for (let i2 = 1; i2 < RR.length; i2 += 2) {
    const y = RR[i2],
      a = [];
    for (let x = 0; x < CITY; x++) a.push(K(x, y));
    bridge(a);
  }
  for (let i2 = 2; i2 < RC.length; i2 += 3) {
    const x = RC[i2],
      a = [];
    for (let y = 0; y < CITY; y++) a.push(K(x, y));
    bridge(a);
  }
  // 國道：南北 + 東西，交會處互通
  FX = Math.round(41 * MF);
  FY = RR[Math.round(9 * MF)] + 2;
  // 國道一號止於市區南緣；國道十號向東延伸到旗峰。市區內高架（地面道路從橋下通過），郊區與鄉間為平面（交叉道路走地下道）
  const c1 = [],
    c10 = [];
  for (let y = 0; y < CITY; y++) {
    layHW(FX, y, RGK.HWE);
    c1.push([FX, y]);
  }
  FYE = RTOWN[0].c[0] - 3;
  for (let x = 0; x <= FYE; x++) {
    if (x === FX) continue;
    layHW(x, FY, inCity(x, FY) && !isSub(x, FY) ? RGK.HWE : RGK.HWG);
    c10.push([x, FY]);
  }
  RD[K(FYE, FY)] = 7;
  HWL[K(FYE, FY)] = 0;
  ROUTES.push({ n: '國1', g: RGK.HWE, cells: c1 }, { n: '國10', g: RGK.HWE, cells: c10 });
  const rampY = [1, 4, 7, 12, 15, 18].map((i) => RR[Math.min(RR.length - 2, Math.round(i * MF))]),
    rampX = [2, 5, 9, 13, 16].map((i) => RC[Math.min(RC.length - 2, Math.round(i * MF))]);
  const ramp = (x, y) => {
    const k = K(x, y);
    RD[k] = 7;
    HWL[k] = 0;
  };
  for (const y of rampY) {
    ramp(FX, y);
    if (!RD[K(FX - 1, y)]) RD[K(FX - 1, y)] = 2;
    if (!RD[K(FX + 1, y)]) RD[K(FX + 1, y)] = 2;
  }
  for (const x of rampX) {
    if (TR[K(x, FY)] === 1) continue;
    ramp(x, FY);
    if (!RD[K(x, FY - 1)]) RD[K(x, FY - 1)] = 2;
    if (!RD[K(x, FY + 1)]) RD[K(x, FY + 1)] = 2;
  }
  ramp(FX, FY); // 國一與國十系統交流道
  // 山區道路改在 ruralRoads() 以成本路徑鋪設（少數幾條，連到聚落或幹道，不留死路）
  // 巷弄
  for (let i = 0; i < 150; i++) {
    const hz = rng() < 0.5,
      a = (hz ? RC : RR)[Math.floor(rng() * (hz ? RC : RR).length)],
      b = 1 + Math.floor(rng() * (CITY - 2)),
      d = rng() < 0.5 ? 1 : -1,
      len = 2 + Math.floor(rng() * 4);
    for (let k = 1; k <= len; k++) {
      const v = a + d * k;
      if (v < 1 || v > CITY - 2) break;
      const x = hz ? v : b,
        y = hz ? b : v,
        kk = K(x, y);
      if (TR[kk] === 1 || RD[kk] === 4 || RD[kk] === 7 || HG[kk] || (isSub(x, y) && rng() < 0.75)) break;
      if (!RD[kk]) RD[kk] = TR[kk] === 2 ? 5 : 1;
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = Math.round((18 + rng() * 16) * MF),
      y = Math.round((34 + rng() * 14) * MF);
    if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue;
    const hz = rng() < 0.5,
      len = 1 + Math.floor(rng() * 3);
    for (let k2 = 0; k2 < len; k2++) {
      const xx = hz ? x + k2 : x,
        yy = hz ? y : y + k2;
      if (xx > N - 2 || yy > N - 2) break;
      const kk = K(xx, yy);
      if (TR[kk] === 1 || RD[kk] === 4 || RD[kk] === 7 || HG[kk]) break;
      if (!RD[kk]) RD[kk] = 1;
    }
  }
  // 工業區：拆掉部分巷道形成大街廓
  for (let x = Math.round(30 * MF); x < Math.round(42 * MF); x++)
    for (let y = Math.round(50 * MF); y < Math.round(58 * MF); y++) {
      const kk = K(x, y);
      if (RD[kk] === 1 || (RD[kk] === 2 && rng() < 0.35)) RD[kk] = 0;
    }
  ruralRoads();
  pruneIslands();
  // 分隊與醫院
  SPOT = SNAME.map((n, i) => ({
    n,
    tp: STP[i],
    p: SABSN[n]
      ? null
      : n === '機場' && AP
        ? [AP.x0 + AL.arff[0], AP.y0 + AL.arff[1]]
        : PORT_ABS[n]
          ? PORT_ABS[n].slice()
          : SABS[n]
            ? SABS[n].slice()
            : [RC[SIDX[i][0]] + 1, RR[SIDX[i][1]] + 1],
  }));
  HOSP = HNAME.map((n, i) => {
    // 醫院量體夾在兩條棋盤道路之間，不壓到下一條路
    const ci = Math.min(RC.length - 2, HIDX[i][0]),
      ri = Math.min(RR.length - 2, HIDX[i][1]),
      px = RC[ci] + 1,
      py = RR[ri] + 1,
      w = Math.max(1, Math.min(HSIZE[i][0], RC[ci + 1] - px)),
      h2 = Math.max(1, Math.min(HSIZE[i][1], RR[ri + 1] - py)),
      cells = [];
    for (let a = 0; a < w; a++)
      for (let b = 0; b < h2; b++) if (px + a < N - 1 && py + b < N - 1) cells.push([px + a, py + b]);
    return { n, p: [px, py], w, h: h2, cells };
  });
  spreadStations();
  // 成德分隊（局本部）：廳舍較大，佔 2 格（分隊車庫＋局本部辦公大樓），第二格取相鄰、非道路的陸地
  {
    const hq = SPOT.find((s) => s.n === '成德');
    if (hq && hq.p)
      for (const d of DIR) {
        const x = hq.p[0] + d[0],
          y = hq.p[1] + d[1];
        if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue;
        const k = K(x, y);
        if (
          RD[k] ||
          HG[k] ||
          TR[k] === 1 ||
          SPOT.some((s) => s !== hq && s.p && s.p[0] === x && s.p[1] === y) ||
          HOSP.some((H) => H.cells.some((q) => q[0] === x && q[1] === y))
        )
          continue;
        hq.cells = [hq.p.slice(), [x, y]];
        break;
      }
  }
  const places = SPOT.filter((s) => s.p).concat(HOSP);
  const prot = new Uint8Array(N * N);
  for (const s of places) {
    if (!s.cells && TR[K(s.p[0], s.p[1])] === 1) s.p[0] += 2;
    const list = s.cells || [s.p];
    for (const q of list) {
      const k = K(q[0], q[1]);
      TR[k] = 0;
      RD[k] = 0;
    }
    for (const q of list)
      for (let i = 0; i < 4; i++) {
        const x = q[0] + DIR[i][0],
          y = q[1] + DIR[i][1];
        if (list.some((z) => z[0] === x && z[1] === y)) continue;
        if (cls(x, y)) prot[K(x, y)] = 1;
      }
  }
  // 隨機拆除路段製造繞路，保持全網連通
  for (let i = 0; i < Math.round(260 * MF * MF); i++) {
    const x = 1 + Math.floor(rng() * (CITY - 2)),
      y = 1 + Math.floor(rng() * (CITY - 2)),
      k = K(x, y),
      c = RD[k];
    if (!c || c >= 3 || prot[k] || HG[k] || TR[k] === 4) continue; // 只拆巷弄與一般道路：幹道（3）不拆，大條馬路不會被截斷；機場內的滑行道與聯絡道不拆
    RD[k] = 0;
    if (!oneComponent()) RD[k] = c;
  }
  for (let k = 0; k < N * N; k++) SH[k] = rng();
  for (const s of places) {
    let e = null;
    for (const q of s.cells || [s.p]) {
      e = nbRoad(q[0], q[1]);
      if (e) break;
    }
    if (!e) {
      // 保底：往東開一條連絡道
      for (let d = 1; d < 6 && !e; d++) {
        const x = s.p[0] + d,
          y = s.p[1];
        if (x >= N) break;
        if (TR[K(x, y)] !== 1 && !RD[K(x, y)]) RD[K(x, y)] = 2;
        e = nbRoad(s.p[0], s.p[1]);
      }
    }
    s.x = e || s.p;
  }
  pruneIslands();
  // 整體位移，補上北側郊區鄉間與西側海面，再設置北側分隊
  shiftWorld(SHX, SHY);
  extendNorth();
  pruneIslands();
  for (const s of SPOT)
    if (!s.x || !RD[K(s.x[0], s.x[1])]) {
      const e = nbRoad(s.p[0], s.p[1]);
      s.x = e || s.p;
    } // 接線點被清掉時重找
  for (const h of HOSP)
    if (!h.x || !RD[K(h.x[0], h.x[1])]) {
      let e = null;
      for (const q of h.cells) {
        e = nbRoad(q[0], q[1]);
        if (e) break;
      }
      h.x = e || h.p;
    }
  roadGrades();
  indexLayers();
  ruralDetail();
  placeSchool();
  placeLandmarks();
  spawnCands();
  buildMedians();
}
// 鋪高速公路：遇地面道路或水面成分層交會（HWL），否則為高速公路格
function layHW(x, y, g) {
  const k = K(x, y);
  HG[k] = g;
  if (RD[k] === 7) return;
  if ((RD[k] && RD[k] !== 4) || TR[k] === 1) {
    HWL[k] = 1;
    return;
  }
  RD[k] = 4;
}

let _hpD = 0,
  _hpK = 0; // hpop 結果暫存，避免每次彈出都配置新陣列
function hpush(h, k, d) {
  h.push(d, k);
  let i = (h.length >> 1) - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p * 2] <= h[i * 2]) break;
    const a = h[p * 2],
      b = h[p * 2 + 1];
    h[p * 2] = h[i * 2];
    h[p * 2 + 1] = h[i * 2 + 1];
    h[i * 2] = a;
    h[i * 2 + 1] = b;
    i = p;
  }
}
function hpop(h) {
  const d0 = h[0],
    k0 = h[1],
    n = (h.length >> 1) - 1;
  h[0] = h[n * 2];
  h[1] = h[n * 2 + 1];
  h.length -= 2;
  let i = 0;
  const m = h.length >> 1;
  for (;;) {
    const a = 2 * i + 1,
      b = a + 1;
    let s = i;
    if (a < m && h[a * 2] < h[s * 2]) s = a;
    if (b < m && h[b * 2] < h[s * 2]) s = b;
    if (s === i) break;
    const x = h[s * 2],
      y = h[s * 2 + 1];
    h[s * 2] = h[i * 2];
    h[s * 2 + 1] = h[i * 2 + 1];
    h[i * 2] = x;
    h[i * 2 + 1] = y;
    i = s;
  }
  _hpD = d0;
  _hpK = k0;
}
// 路徑場（由目標往外的最短路）：節點 0..NN-1 為地面層，NN 起為分層交會格的高速公路層（只配置分層格，見 HLI／HLC）
// 從高速公路（4）或匝道（7）進入分層格時走高速公路層，其餘走地面層；兩層不互通，所以高架下、地下道不能轉上國道
const NN = N * N,
  HLI = new Int32Array(NN).fill(-1);
let HLC = new Int32Array(0);
// 建圖完成後編列分層格：HLI[格]＝第幾個分層格，HLC[i]＝格索引
function indexLayers() {
  HLI.fill(-1);
  const a = [];
  for (let k = 0; k < NN; k++)
    if (HWL[k]) {
      HLI[k] = a.length;
      a.push(k);
    }
  HLC = Int32Array.from(a);
}
// 分隔島：平行並排的兩條地面道路（兩格都沿同一軸向延伸、沒有橫交道路貫穿）之間不能橫越，
// 只在約每 100 公尺（5 格）留一處開口供換車道／迴轉；MEDB[格] 的第 i 位元＝往 DIR[i] 被分隔島擋住
const MEDB = new Uint8Array(NN);
const medSurf = (x, y) => x >= 0 && y >= 0 && x < N && y < N && RD[K(x, y)] && RD[K(x, y)] !== 4;
function medRaw(x, y, i) {
  const a = x + DIR[i][0],
    b = y + DIR[i][1];
  return medSurf(x, y) && medSurf(a, b) && linkOK(RD[K(x, y)], RD[K(a, b)]);
}
/** 兩格是否為平行並排道路（繪製與尋路共用的相鄰格規定） */
function medParallel(x, y, i) {
  const a = x + DIR[i][0],
    b = y + DIR[i][1];
  const perp = DIR[i][0] ? [2, 3] : [0, 1];
  if (!perp.some((j) => medRaw(x, y, j)) || !perp.some((j) => medRaw(a, b, j))) return false;
  return !medRaw(x, y, i ^ 1) && !medRaw(a, b, i);
}
const MED_GAP = 5;
function buildMedians() {
  MEDB.fill(0);
  for (const i of [0, 2]) {
    // i=0：接縫在 x 與 x+1 之間、沿 y 延伸；i=2：接縫在 y 與 y+1 之間、沿 x 延伸
    for (let u = 0; u < N; u++) {
      let run = [];
      const flush = () => {
        const L = run.length;
        run.forEach(([x, y], j) => {
          // 每段至少一處開口：短段開在中間，長段每 5 格開一處
          if (L <= 3 ? j === L >> 1 : j % MED_GAP === 2) return;
          MEDB[K(x, y)] |= 1 << i;
          MEDB[K(x + DIR[i][0], y + DIR[i][1])] |= 1 << (i ^ 1);
        });
        run = [];
      };
      for (let v = 0; v < N; v++) {
        const x = i === 0 ? u : v,
          y = i === 0 ? v : u;
        if (medRaw(x, y, i) && medParallel(x, y, i)) run.push([x, y]);
        else if (run.length) flush();
      }
      if (run.length) flush();
    }
  }
}
// 路徑場節點 → 格索引
const cellOf = (n) => (n < NN ? n : HLC[n - NN]);
function field(tx, ty, mode) {
  const M = NN + HLC.length,
    D = new Float32Array(M).fill(INF),
    P = new Int32Array(M).fill(-1),
    k0 = K(tx, ty);
  if (!canEnter(kcls(k0, mode), mode)) return { D, P };
  D[k0] = 0;
  const h = [];
  hpush(h, k0, 0);
  while (h.length) {
    hpop(h);
    const d = _hpD,
      n = _hpK;
    if (d > D[n]) continue;
    const L = n >= NN,
      k = L ? HLC[n - NN] : n,
      x = (k / N) | 0,
      y = k % N,
      cc = L ? 4 : kcls(k, mode),
      step = Math.fround(d + 1 / MULT[cc]); // 與 Float32 陣列一致，避免被誤判為過時節點
    for (let i = 0; i < 4; i++) {
      const nx = x + DIR[i][0],
        ny = y + DIR[i][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = K(nx, ny);
      let nn = nk,
        nc;
      if (HWL[nk] && (cc === 4 || cc === 7)) {
        nn = NN + HLI[nk];
        nc = 4;
      } else nc = kcls(nk, mode);
      if (!canEnter(nc, mode) || !linkOK(nc, cc)) continue;
      if (!L && nn === nk && (MEDB[k] >> i) & 1) continue; // 地面層不橫越分隔島
      if (step < D[nn]) {
        D[nn] = step;
        P[nn] = n;
        hpush(h, nn, step);
      }
    }
  }
  return { D, P };
}
function getF(o, m) {
  o.F = o.F || {};
  if (!o.F[m]) o.F[m] = field(o.ax !== undefined ? o.ax : o.x[0], o.ay !== undefined ? o.ay : o.x[1], m);
  return o.F[m];
}
function baseF(place, m) {
  place.F = place.F || {};
  if (!place.F[m]) place.F[m] = field(place.x[0], place.x[1], m);
  return place.F[m];
}
function etaTo(u, o) {
  const f = getF(o, modeOf(u.code)),
    d = f.D[K(Math.round(u.x), Math.round(u.y))];
  return d === INF ? null : Math.round(d / CODE[u.code].s);
}
function chase(f, u) {
  let k = K(Math.round(u.x), Math.round(u.y));
  if (!f) return null;
  if (f.D[k] === INF) {
    if (HWL[k] && f.D[NN + HLI[k]] !== INF) k = NN + HLI[k];
    else return null;
  } // 車在高架上
  const p = [];
  while (f.P[k] >= 0) {
    k = f.P[k];
    const c = cellOf(k);
    p.push(k >= NN ? [(c / N) | 0, c % N, 1] : [(c / N) | 0, c % N]);
  }
  return p;
}
const pathTo = (u, o) => chase(getF(o, modeOf(u.code)), u);

// 下一輛的呼號：同車種依序編號（11、12、13…），與其他車種撞號時再往後跳
function unitCsNext(si, code) {
  const st = SPOT[si],
    b = parseInt(code, 10);
  let same = S.units.filter((u) => u.si === si && u.code === code).length;
  if (st.n === '機場' && code === '機') return '機消' + (same + 1);
  const mk = (k) =>
    st.n + (isNaN(b) ? code + (k ? String(k + 1) : '') : b + k > 99 ? code + '-' + (k + 1) : String(b + k));
  while (S.units.some((u) => u.cs === mk(same))) same++;
  return mk(same);
}
// 名冊移撥：把待命中的車輛改隸其他分隊（呼號依新分隊重編）；回傳不能移撥的原因，可以移撥回傳 ''
// 特搜、機場、港務消防隊各自獨立編制，不與一般分隊互相移撥；車種須是目標分隊可配置的車種
/** @param {Unit} u @param {number} si */
function unitRehomeWhy(u, si) {
  if (!u || u.gone || u.ma || u.trainee || u.vol || u.temp) return '非本局常備車輛';
  if (u.hq) return '局本部車輛不移撥';
  if (u.brig) return '大隊行動指揮車隨大隊編組，不個別移撥';
  if (!(si >= 0 && si < S.nst) || !SPOT[si]) return '目標分隊尚未成立';
  if (si === u.si) return '已是該分隊車輛';
  if (u.st !== 'idle') return '車輛須在隊待命才能移撥';
  const to = SPOT[si].n,
    toLim = /^特/.test(to) ? 'usar' : to === '機場' ? 'arff' : isPortSt(to) ? 'port' : null;
  if ((u.lim || null) !== toLim) return '特搜、機場、港務消防隊為獨立編制，不與一般分隊互相移撥';
  if (typeof econDonationStations === 'function' && !econDonationStations(u.code).includes(si) && !toLim)
    return (ST_FULL[to] || to + '分隊') + '不配置' + (LB[u.code] || u.code);
  return '';
}
/** @param {Unit} u @param {number} si */
function unitRehome(u, si) {
  const why = unitRehomeWhy(u, si);
  if (why) return why;
  const from = stName(u),
    cs0 = u.cs;
  u.cs = unitCsNext(si, u.code);
  u.si = si;
  u.x = SPOT[si].x[0];
  u.y = SPOT[si].x[1];
  u.path = [];
  reindex();
  if (typeof hrDirty === 'function') hrDirty();
  msg = cs0 + '（' + LB[u.code] + '）由 ' + from + ' 移撥至 ' + stName(u) + '，新呼號 ' + u.cs;
  return '';
}
function addU(si, code, useTpl) {
  const st = SPOT[si];
  // 機場消防隊的機場消防車呼號為「機消1、機消2…」
  const u = /** @type {Unit} */ (
    /** @type {any} */ ({
      id: uid++,
      si,
      code,
      cs: unitCsNext(si, code),
      usar: /^特/.test(st.n) ? 1 : 0,
      lim: /^特/.test(st.n) ? 'usar' : st.n === '機場' ? 'arff' : isPortSt(st.n) ? 'port' : null,
      x: st.x[0],
      y: st.x[1],
      path: [],
      st: 'idle',
      inc: null,
      duty: null,
      off: 0,
      wait: 0,
      turn: 0,
      oosT: 0,
      mode: null,
      tp: false,
      crew: 0,
      res: false,
      slot: null,
      arm: null,
      parked: 0,
      ox: 0,
      oy: 0,
      hd: 0,
      tank: CODE[code].cap || 0,
      back: null,
    })
  );
  if (code === '警') u.pv = PV_KEYS[(si + S.units.filter((x) => x.si === si && x.code === '警').length) % 3]; // 警備車外型（民車加警示燈），各分隊輪流配置
  if (typeof vehInitUnit === 'function' && vehSupports(code)) vehInitUnit(u, !!useTpl, false);
  // 開局車隊由 fleetEnsure 依車號推算車齡；之後新增的車輛（採購、新分隊、受贈）為新車
  if (S.t > 0 && typeof fleetInit === 'function') fleetInit(u);
  S.units.push(u);
  return u;
}
// 評鑑：累積制，增加有邊際效應（評鑑越高，同樣的表現加得越少）；扣分不打折，歸零即失去指揮權
function repGain(base) {
  if (base <= 0) return 0;
  const g = (base * 150) / (150 + Math.max(0, S.rep));
  S.rep += g;
  S.repLast = { g, t: S.t };
  return g;
}
// 救災救護大隊平均分配與動態新編：依一般分隊數每約 5 隊編成一個大隊，以地理分群＋人數平衡分配（各大隊所屬分隊數差不超過 1），隨新設分隊自動重算並在達門檻時成立新大隊與配置行動指揮車
const BRIG_N = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
function assignBrigades(K) {
  const reg = [];
  for (let i = 0; i < S.nst; i++) if (!/^特|^機場|^港務/.test(SPOT[i].n)) reg.push(i);
  const map = {};
  if (!reg.length) {
    S.brigMap = map;
    return [];
  }
  const k = Math.max(1, Math.min(K || 1, reg.length));
  const base = Math.floor(reg.length / k),
    rem = reg.length % k;
  const caps = [];
  for (let b = 0; b < k; b++) caps.push(base + (b < rem ? 1 : 0));
  // 依地理位置（南北主軸、東西次軸）切分初始群心，使各大隊轄區連貫
  const ord = reg.slice().sort((a, b) => SPOT[a].p[1] - SPOT[b].p[1] || SPOT[a].p[0] - SPOT[b].p[0]);
  let grp = [],
    idx = 0;
  for (let b = 0; b < k; b++) {
    grp.push(ord.slice(idx, idx + caps[b]));
    idx += caps[b];
  }
  // 6 輪容量限制地理分群（最大遺憾優先），同時兼顧地理鄰近與各大隊分隊數平均
  for (let it = 0; it < 6; it++) {
    const ctr = grp.map((g) => {
      if (!g.length) return [0, 0];
      let sx = 0,
        sy = 0;
      for (const i of g) {
        sx += SPOT[i].p[0];
        sy += SPOT[i].p[1];
      }
      return [sx / g.length, sy / g.length];
    });
    const ng = Array.from({ length: k }, () => []);
    const cand = reg.map((i) => {
      const ds = ctr
        .map((c, b) => ({ b, d: Math.hypot(SPOT[i].p[0] - c[0], SPOT[i].p[1] - c[1]) }))
        .sort((a, b) => a.d - b.d);
      return { i, ds, regret: ds.length > 1 ? ds[1].d - ds[0].d : 0 };
    });
    cand.sort((a, b) => b.regret - a.regret);
    for (const item of cand) {
      const pick = item.ds.find((o) => ng[o.b].length < caps[o.b]) || item.ds[0];
      ng[pick.b].push(item.i);
    }
    grp = ng;
  }
  // 依重心由南往北（或既有大隊編號）排序，並對每個大隊內分隊依編號排整齊
  grp.forEach((g) => g.sort((a, b) => a - b));
  grp.sort((a, b) => {
    const ay = a.reduce((s, i) => s + SPOT[i].p[1], 0) / Math.max(1, a.length);
    const by = b.reduce((s, i) => s + SPOT[i].p[1], 0) / Math.max(1, b.length);
    return by - ay;
  });
  grp.forEach((g, b) => {
    for (const i of g) map[i] = b + 1;
  });
  S.brigMap = map;
  return grp;
}
function mcvBrigades() {
  const reg = [];
  for (let i = 0; i < S.nst; i++) if (!/^特|^機場|^港務/.test(SPOT[i].n)) reg.push(i);
  const want = Math.min(BRIG_N.length, Math.max(1, Math.floor((reg.length + 1) / 5)));
  const grp = assignBrigades(want);
  const mcvs = S.units.filter((u) => u.brig).sort((a, b) => a.brig - b.brig);
  const created = [];
  const hostOf = (g, usedSi) => {
    let sx = 0,
      sy = 0;
    for (const i of g) {
      sx += SPOT[i].p[0];
      sy += SPOT[i].p[1];
    }
    sx /= Math.max(1, g.length);
    sy /= Math.max(1, g.length);
    const pool = g.filter((i) => SPOT[i].n !== '成德' && !usedSi.has(i));
    const list = pool.length ? pool : g.filter((i) => !usedSi.has(i));
    const src = list.length ? list : g;
    return src
      .slice()
      .sort(
        (a, b) => Math.hypot(SPOT[a].p[0] - sx, SPOT[a].p[1] - sy) - Math.hypot(SPOT[b].p[0] - sx, SPOT[b].p[1] - sy),
      )[0];
  };
  const usedSi = new Set();
  // 既有大隊行動指揮車若分隊已重編，且目前在隊待命，則平滑駐點到該大隊內最靠近重心之分隊
  for (let b = 0; b < mcvs.length && b < grp.length; b++) {
    const m = mcvs[b],
      g = grp[b];
    if (!g.includes(m.si)) {
      const h = hostOf(g, usedSi);
      if (h !== undefined) {
        m.si = h;
        if (m.st === 'idle') {
          m.x = SPOT[h].x[0];
          m.y = SPOT[h].x[1];
        }
      }
    }
    usedSi.add(m.si);
  }
  // 達門檻時自動新成立救災救護大隊並配置行動指揮車
  for (let b = mcvs.length; b < want && b < grp.length; b++) {
    const si = hostOf(grp[b], usedSi);
    if (si === undefined) break;
    usedSi.add(si);
    addU(si, '指');
    const u = S.units[S.units.length - 1];
    u.brig = b + 1;
    u.cs = BRIG_N[b] + '大指';
    created.push('第' + BRIG_N[b] + '救災救護大隊（' + u.cs + ' 駐 ' + SPOT[si].n + '分隊）');
  }
  return created;
}
// 車輛所屬分隊名稱（跨縣市支援車隊用原單位分隊）
const ST_FULL = {
  特一: '第一特搜',
  特二: '第二特搜',
  機場: '機場消防隊',
  成德: '成德分隊（局本部）',
  港務一: '港務消防隊第一分隊',
  港務二: '港務消防隊第二分隊',
};
const stName = (u) => u.stn || ST_FULL[SPOT[u.si].n] || SPOT[u.si].n;
function tpFree(si) {
  let n = 0;
  for (const u of S.units) if (u.si === si && u.res) n++;
  return S.tp[si] - n;
}
function reindex() {
  S.tick = (S.tick || 0) + 1;
  const m = new Map(),
    bySt = [],
    idle = [];
  for (let i = 0; i < SPOT.length; i++) {
    bySt.push([]);
    idle.push(0);
  }
  for (const u of S.units) {
    bySt[u.si].push(u);
    if (u.st === 'idle') idle[u.si]++;
    if (u.inc != null) {
      let a = m.get(u.inc);
      if (!a) m.set(u.inc, (a = []));
      a.push(u);
    }
  }
  S.ix = { m, bySt, idle };
}
// 分區指揮（tac-sec.js）與歷史性案件集結區（tac-hist.js）：模擬或畫面正在處理某一分區時，只回傳該分區的車（尚未編入分區、仍在途中的車各分區都看得到）
const onScene = (inc) => {
  const a = (S.ix && S.ix.m.get(inc.id)) || [];
  if (inc.tacS) {
    const s = tacSecOf(inc);
    if (s >= 0) return a.filter((u) => (u.tsec === undefined ? u.st !== 'work' : u.tsec === s && !(u.tsecT > S.t)));
  }
  // 歷史性案件：停在待命集結區（u.tsec === -1）的車尚未投入任何分區，戰略與戰術判斷一律不算在現場（集結區操作改用 tacSecRaw）
  if (inc.hist) return a.filter((u) => u.tsec !== -1);
  return a;
};
/** 本案是否有符合條件的單位（現場作業中或已指派前往） @param {Incident} inc @param {(u:Unit)=>boolean} pred */
const incHasUnit = (inc, pred) => onScene(inc).some(pred) || S.units.some((u) => u.inc === inc.id && pred(u));
const onDuty = (u) => u.st === 'work' || u.st === 'tx' || u.st === 'give' || u.st === 'clean';
// 開新局：重設亂數種子後重建地圖與編制（同一種子＝同一張地圖與消防栓分布，供存檔重建使用）
// 第一次呼叫沿用網址或載入時的種子；之後「重新開始」未指定種子時另取新種子
let RESET_N = 0;
function reset(seed) {
  if (typeof radioResetDispatch === 'function') radioResetDispatch();
  if (typeof opinionReset === 'function') opinionReset();
  const first = !RESET_N++,
    sd = rngSeed(seed !== undefined ? seed : first ? RNG_SEED : rngFresh());
  build();
  S = /** @type {GameState} */ (
    /** @type {any} */ ({
      seed: sd,
      day: 1,
      t: 0,
      money: ECON.startMoney,
      rep: 100,
      score: 0,
      solved: 0,
      units: [],
      inc: [],
      duties: [],
      spawn: 10,
      dspawn: 90,
      nst: NST0,
      over: false,
      hyd: [],
      tp: SPOT.map((s) => s.tp),
      donations: [],
      donDone: [],
      crashLog: [],
      budgetLog: [],
      maCredit: 0,
      crashCd: 120,
      donT: 105,
      cc: { disp: 1, nurse: 0, dispOn: 1, nurseOn: 1, t: 0 },
      gear:
        typeof hqGearDefaults === 'function'
          ? hqGearDefaults()
          : {
              fire: { helmet: 'en443', suit: 'en469', boots: 'f2a', pass: 'std', ldv: 'vol_none' },
              ems: { helmet: 'cap', vest: 'std', pants: 'cargo', boots: 'steel' },
              rescue: { helmet: 'abs', suit: 'nomex' },
            },
    })
  );
  if (typeof civEnsure === 'function') civEnsure();
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      const k = K(x, y);
      if (
        RD[k] &&
        RD[k] < 4 &&
        (TR[k] === 7
          ? rng() < 0.14
          : !TR[k] && (inCity(x, y) ? (RC.indexOf(x) >= 0 || RR.indexOf(y) >= 0) && rng() < 0.085 : rng() < 0.05))
      )
        S.hyd.push([x, y]);
    }
  // 消防訓練中心、警訓中心與機場內部消防栓
  if (SCHOOL && !S.hyd.some((h) => h[0] === SCHOOL.x[0] && h[1] === SCHOOL.x[1])) S.hyd.push(SCHOOL.x.slice());
  if (
    typeof POL_TC !== 'undefined' &&
    POL_TC &&
    POL_TC.x &&
    !S.hyd.some((h) => h[0] === POL_TC.x[0] && h[1] === POL_TC.x[1])
  )
    S.hyd.push(POL_TC.x.slice());
  if (
    typeof MTN_TC !== 'undefined' &&
    MTN_TC &&
    MTN_TC.x &&
    !S.hyd.some((h) => h[0] === MTN_TC.x[0] && h[1] === MTN_TC.x[1])
  )
    S.hyd.push(MTN_TC.x.slice());
  if (typeof airportHydrants === 'function') airportHydrants();
  const roster = [
    [0, '11', '16', '71', '71', '99'],
    [1, '11', '16', '71', '99'],
    [2, '11', '11', '16', '31', '21', '41', '61', '91', '91', '71', '75', '警'],
    [3, '11', '11', '11', '57', '61', '91', '91', '71', '警'],
    [4, '11', '11', '16', '61', '91', '91', '71', '警'],
    [5, '11', '11', '16', '51', '91', '91', '41', '警'],
    [6, '11', '11', '16', '21', '91', '91', '61', '警'],
    [7, '11', '11', '16', '艇', '71', '91', '91', '警'],
    [8, '16', '11', '11', '艇', '57', '91', '91', '警'],
    [9, '11', '11', '16', '41', '91', '91', '71', '警'],
    [10, '11', '16', '61', '91', '71', '43', '警'],
    [11, '11', '16', '61', '91', '91', '警'],
    [12, '機', '機', '機', '機', '機', '71', '91', '警'],
    [13, '11', '11', '16', '91', '71', '41', '41', '指', '警', '警', '警', '警'],
    // 港務消防隊：港區化學品碼頭與貨櫃場，配化學車、泡沫車與水庫車（save.js 舊存檔補車共用）
    ...PORT_ROSTER.map((r) => [r[0], ...r[1]]),
  ];
  roster.forEach((r) => {
    const si = r[0];
    for (let i = 1; i < r.length; i++) addU(si, r[i]);
  });
  for (const u of S.units)
    if (CAFS_CS.includes(u.cs)) {
      u.cafs = 1;
      if (typeof vehInitUnit === 'function' && vehSupports(u.code)) vehInitUnit(u, false, true);
    }
  // 局本部（與成德分隊同一廳舍辦公）：局本部41、42 與局本部行動指揮車；特一、特二各有行動指揮車
  {
    const hq = SNAME.indexOf('成德');
    let n41 = 41;
    for (const u of S.units)
      if (u.si === hq && (u.code === '41' || u.code === '指')) {
        u.hq = 1;
        u.cs = u.code === '指' ? '局本部指' : '局本部' + n41++;
      }
    // 局本部配屬 3 輛警備車（廂型、轎車、休旅各一），成德分隊自有 1 輛
    const pw = S.units.filter((u) => u.si === hq && u.code === '警');
    pw.slice(1).forEach((u, i) => {
      u.hq = 1;
      u.cs = '局本部警' + (i + 1);
      u.pv = PV_KEYS[i];
    });
  }
  for (const n of ['特一', '特二']) {
    addU(SNAME.indexOf(n), '指');
    S.units[S.units.length - 1].cs = n + '指';
  }
  mcvBrigades();
  S.ix = null;
  reindex();
  sel = selU = null;
  paused = false;
  zoom = 2;
  if (typeof TRAIN !== 'undefined') {
    TRAIN.inc = null;
    TRAIN.lv = 0;
  }
  if (typeof TAC !== 'undefined') {
    TAC.open = false;
    TAC.id = null;
  }
  cam = { x: (SPOT[0].p[0] + 0.5) * cell() - cw / 2, y: (SPOT[0].p[1] + 0.5) * cell() - ch / 2 };
  clamp();
  if (typeof registerAcctState === 'function') registerAcctState(() => S);
  if (typeof registerOpinionHost === 'function') {
    registerOpinionHost({
      getS: () => S,
      getKIND: () => (typeof KIND !== 'undefined' ? KIND : undefined),
      getSPOT: () => (typeof SPOT !== 'undefined' ? SPOT : undefined),
      getST_FULL: () => (typeof ST_FULL !== 'undefined' ? ST_FULL : undefined),
      getCODE: () => (typeof CODE !== 'undefined' ? CODE : undefined),
      getSDAY: () => (typeof SDAY !== 'undefined' ? SDAY : undefined),
      getDAY_LEN: () => (typeof DAY_LEN === 'number' ? DAY_LEN : 360),
      esc: (v) => (typeof esc === 'function' ? esc(v) : String(v ?? '')),
      onScene: (inc) => (typeof onScene === 'function' ? onScene(inc) : []),
      radioUrgency: (inc) => (typeof radioUrgency === 'function' ? radioUrgency(inc) : 0),
      sdayName: (k, lv) => (typeof sdayName === 'function' ? sdayName(k, lv) : k),
      roadNameAt: (x, y, onHw) => (typeof roadNameAt === 'function' ? roadNameAt(x, y, onHw) : ''),
      trafficHudSummary: () => (typeof trafficHudSummary === 'function' ? trafficHudSummary() : null),
      size: () => {
        if (typeof size === 'function') size();
      },
    });
  }
  if (typeof registerTrafficWorld === 'function') {
    registerTrafficWorld({
      N,
      CITY,
      dayLen: DAY_LEN,
      getOX: () => OX,
      getOY: () => OY,
      RD,
      HWL,
      TR,
      RG,
      MULT,
      getRC: () => RC,
      getRR: () => RR,
      getIncidents: () => S.inc,
      getHospitals: () => HOSP,
      getStations: () => SPOT,
      getUnits: () => S.units,
      getSdayKind: () => (S.sday && S.sday.cur ? S.sday.cur.k : null),
      getSdayLevel: () => (S.sday && S.sday.cur ? S.sday.cur.lv || 0 : 0),
      isOutageAt: (x, y) => {
        const cur = S.sday && S.sday.cur;
        if (!cur || cur.k !== 'outage') return false;
        return typeof sdayInArea === 'function' ? sdayInArea(cur, x, y) : true;
      },
      getSimTime: () => S.t,
      getSeed: () => S.seed || 1,
      modeOf,
      isBig,
      canEnter,
      linkOK,
      medianCut: (k, d) => ((MEDB[k] >> d) & 1) === 1,
      onJamRadio: (u) => {
        if (u.inc == null || typeof radio !== 'function') return;
        const inc = S.inc.find((x) => x.id === u.inc);
        if (!inc) return;
        const onHw = Boolean(u.path && u.path[0] && u.path[0][2]);
        const rn = roadNameAt(Math.round(u.x), Math.round(u.y), onHw);
        radio(inc, u.cs, '安民，' + u.cs + '呼叫，' + u.cs + '於' + rn + '上遇塞車，車陣完全停滯無法動彈。');
      },
      onRerouteRadio: (u, savedPct) => {
        if (u.inc == null || typeof radio !== 'function') return;
        const inc = S.inc.find((x) => x.id === u.inc);
        if (!inc) return;
        if (typeof isEmsCase === 'function' && isEmsCase(inc)) return;
        const onHw = Boolean(u.path && u.path[0] && u.path[0][2]);
        const rn = roadNameAt(Math.round(u.x), Math.round(u.y), onHw);
        radio(
          inc,
          u.cs,
          '安民，' + u.cs + '呼叫，' + u.cs + '於' + rn + '已啟動避塞改道（估計省時 ' + savedPct + '%）。',
        );
      },
      onSignalRadio: (u, _tk, kind) => {
        if (u.inc == null || typeof radio !== 'function') return;
        const inc = S.inc.find((x) => x.id === u.inc);
        if (!inc) return;
        const rn = roadNameAt(Math.round(u.x), Math.round(u.y), false);
        if (kind === 'outage') {
          radio(inc, u.cs, '安民，' + u.cs + '呼叫，' + u.cs + '行經' + rn + '口遇停電號誌不亮，減速警戒通過中。');
        }
      },
    });
  }
}

let _routeNameMap = null;
let _routeNameSrc = null;
/** 依地圖格座標反查一致的路段名稱（供無線電回報遇塞車／改道所在路名） */
function roadNameAt(x, y, onHw) {
  const rx = Math.max(0, Math.min(N - 1, Math.round(x)));
  const ry = Math.max(0, Math.min(N - 1, Math.round(y)));
  const k = K(rx, ry);
  if (_routeNameSrc !== ROUTES) {
    _routeNameSrc = ROUTES;
    _routeNameMap = new Map();
    for (const rt of ROUTES || []) {
      const label = /^國/.test(rt.n)
        ? '國道' + rt.n.slice(1) + '號'
        : /^台88/.test(rt.n)
          ? '台88線快速道路'
          : /^台/.test(rt.n)
            ? rt.n + '線'
            : rt.n;
      for (const pt of rt.cells || []) {
        _routeNameMap.set(K(pt[0], pt[1]), label);
      }
    }
  }
  const named = _routeNameMap && _routeNameMap.get(k);
  if (named) return named;
  if (onHw || (HWL[k] && !RD[k])) return '國道高架路段';
  const r = RD[k];
  if (r === 7) return '交流道匝道';
  if (r === 6) return RDN[(rx + ry) % RDN.length] + '大橋';
  if (r === 5) return '山區產業道路';
  // 市區與鄉鎮一般道路：依東西向／南北向對齊固定路名，確保同一條街路名一致
  const hasH = (rx > 0 && RD[K(rx - 1, ry)]) || (rx < N - 1 && RD[K(rx + 1, ry)]);
  const hasV = (ry > 0 && RD[K(rx, ry - 1)]) || (ry < N - 1 && RD[K(rx, ry + 1)]);
  const onRR = RR.indexOf(ry);
  const onRC = RC.indexOf(rx);
  let idx;
  if (onRR >= 0 && (onRC < 0 || !hasV)) {
    idx = onRR % RDN.length;
  } else if (onRC >= 0) {
    idx = (onRC + 7) % RDN.length;
  } else if (hasH && !hasV) {
    idx = Math.abs(ry) % RDN.length;
  } else {
    idx = (Math.abs(rx) + 7) % RDN.length;
  }
  const nm = RDN[idx];
  return /[路街大道]$/.test(nm) ? nm : nm + '路';
}
// 分隊均勻分布：依人口權重（市區建物 > 郊區 > 鄉鎮 > 港區 > 農地）做 Lloyd 迭代，
// 每個可移動的分隊移到自己責任區的重心，再貼齊最近、臨一般道路或幹道的空地；鄉鎮、特搜與離島分隊固定
function spreadStations() {
  const W = new Float32Array(N * N);
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      const k = K(x, y),
        t = TR[k];
      W[k] =
        t === 1
          ? 0
          : t === 2
            ? 0.02
            : t === 3
              ? 0.3
              : t === 4
                ? 0.1
                : t === 5
                  ? 0.05
                  : t === 6
                    ? 0.03
                    : inCity(x, y)
                      ? isSub(x, y)
                        ? 0.6
                        : 1
                      : 0.5;
    }
  const mov = SPOT.map((s) => s.p && !SABS[s.n] && !SFIX[s.n]);
  for (let it = 0; it < 12; it++) {
    const sx = new Float64Array(SPOT.length),
      sy = new Float64Array(SPOT.length),
      sw = new Float64Array(SPOT.length);
    for (let x = 0; x < N; x += 2)
      for (let y = 0; y < N; y += 2) {
        const w = W[K(x, y)];
        if (!w) continue;
        let b = 0,
          bd = 1e9;
        for (let i = 0; i < SPOT.length; i++) {
          if (!SPOT[i].p) continue;
          const d = (SPOT[i].p[0] - x) ** 2 + (SPOT[i].p[1] - y) ** 2;
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        sx[b] += x * w;
        sy[b] += y * w;
        sw[b] += w;
      }
    for (let i = 0; i < SPOT.length; i++)
      if (mov[i] && sw[i] > 0) {
        const s = SPOT[i];
        s.p = [Math.round(s.p[0] * 0.3 + (sx[i] / sw[i]) * 0.7), Math.round(s.p[1] * 0.3 + (sy[i] / sw[i]) * 0.7)];
      }
  }
  // 貼齊：臨一般道路或幹道的陸地空格，避開醫院、機場、港區與其他分隊
  const used = new Set(SPOT.filter((s, i) => !mov[i] && s.p).map((s) => K(s.p[0], s.p[1])));
  const ok = (x, y) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return false;
    const k = K(x, y);
    if (RD[k] || TR[k] === 1 || TR[k] === 2 || TR[k] === 3 || TR[k] === 4 || used.has(k)) return false;
    if (HOSP.some((h) => Math.abs(h.p[0] - x) < 4 && Math.abs(h.p[1] - y) < 4)) return false;
    for (let j = 0; j < 4; j++) {
      const r = cls(x + DIR[j][0], y + DIR[j][1]);
      if (r === 2 || r === 3) return true;
    }
    return false;
  };
  for (let i = 0; i < SPOT.length; i++) {
    if (!mov[i]) continue;
    const s = SPOT[i];
    let best = null;
    for (let r = 0; r < 12 && !best; r++)
      for (let a = -r; a <= r && !best; a++)
        for (let b = -r; b <= r; b++) {
          if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
          if (ok(s.p[0] + a, s.p[1] + b)) {
            best = [s.p[0] + a, s.p[1] + b];
            break;
          }
        }
    if (best) {
      s.p = best;
      used.add(K(best[0], best[1]));
    }
  }
}
