// 民力運用科：都市／鄉間雙板塊義消四維參數（總隊關係度、專業度、資訊度、年齡結構）、
// 專長分科編成（義消／義消+／鳳凰救護／山域水域搜救／資通後勤）、訓練與活動排程、三～四難行政裁量危機
'use strict';

/** @type {Record<'urban'|'rural', { k:'urban'|'rural', n:string, short:string, ic:string, desc:string, leakThr:number, relCostMul:number, baseVolpBonus:number, profMul:number, capMul:number, capAdd:number, capMin:number, capMax:number }>} */
const CIV_SEC_META = {
  urban: {
    k: 'urban',
    n: '都市大隊板塊',
    short: '都市',
    ic: '🏙️',
    desc: '正職分隊密集、初期入室協勤比例較低，但青壯年上限高且利於鳳凰救護與資通發展；資訊通報極快須防外洩。',
    leakThr: 76,
    relCostMul: 1.0,
    baseVolpBonus: 0,
    profMul: 0.45,
    capMul: 0.85,
    capAdd: 0,
    capMin: 15,
    capMax: 72,
  },
  rural: {
    k: 'rural',
    n: '鄉間大隊板塊',
    short: '鄉間',
    ic: '🌾',
    desc: '偏鄉分隊長期人力吃緊、與在地義消併肩入室默契深，「義消+」實戰占比顯著偏高，但面臨青壯年老化接班斷層。',
    leakThr: 80,
    relCostMul: 1.35,
    baseVolpBonus: 16,
    profMul: 0.68,
    capMul: 1.15,
    capAdd: 8,
    capMin: 20,
    capMax: 78,
  },
};

const CIV_SPEC_MAX = { ems: 3, resc: 2, log: 2 };
const CIV_CRISIS_TOPIC_CD = 6;

const CIV_SPEC_META = {
  ems: {
    k: 'ems',
    n: '鳳凰救護義消',
    tag: '鳳凰',
    col: '#2d6fa3',
    desc: '隨 91／95 救護車第三人協勤（約 20–30% 起步、滿訓上限 60%，兼顧正職與下班協勤）：該趟升級 3 人 ALS 編組並採就地快速搬運（Scoop & Run）',
  },
  resc: {
    k: 'resc',
    n: '山域／水域搜救義消',
    tag: '搜義',
    col: '#c27a24',
    desc: '支援山林野火開防火線、水域岸際與倒塌破拆救助',
  },
  log: {
    k: 'log',
    n: '資通／後勤支援義消',
    tag: '資通',
    col: '#4a7684',
    desc: '進駐指揮站不佔小組卡：+1 ICS 幕僚名額（上限 +2）、復原區回體加速與無線電中繼',
  },
};

const CIV_TRAIN = [
  {
    k: 'basic',
    n: '常年基礎複訓',
    cost: 45,
    cd: 3,
    gain: '專業 +4 · 關係 +2',
    risk: '無負面衝擊，穩健維持基層基本功',
  },
  {
    k: 'volp_cert',
    n: '火場入室「義消+」認證班',
    cost: 120,
    cd: 5,
    gain: '專業 +8 · 義消+轉化基準 +6%',
    risk: '操課嚴格：關係 -4（鄉間 -6）；青壯年不足時效益遞減',
  },
  {
    k: 'hell_drill',
    n: '嚴格複合魔鬼演訓',
    cost: 210,
    cd: 7,
    gain: '專業 +13 · 義消+轉化基準 +4%',
    risk: '高壓淘汰：關係 -9（鄉間 -12），低關係易觸發幹部反彈',
  },
  {
    k: 'spec_ems',
    n: '鳳凰救護志工專訓',
    cost: 140,
    cd: 6,
    spec: 'ems',
    gain: '累積鳳凰專訓進度 +20～38%（滿 100% 升級，每次微幅提升協勤率）· 專業 +4 · 青壯年 +2%',
    risk: '資訊 +2（招募與救護社群活躍度提升）',
  },
  {
    k: 'spec_resc',
    n: '山域／水域搜救專訓',
    cost: 170,
    cd: 6,
    spec: 'resc',
    gain: '累積搜救專訓進度 +24～40%（滿 100% 升級）· 專業 +5（鄉間 +7）',
    risk: '體能要求高：關係 -4（青壯年 < 30% 時進度與成效打折）',
  },
  {
    k: 'spec_log',
    n: '資通與後勤站點專訓',
    cost: 130,
    cd: 5,
    spec: 'log',
    gain: '累積資通後勤進度 +24～40%（滿 100% 升級）· 資訊 +5 · 專業 +3',
    risk: '推升群組通報密度，須留意資訊外洩紅線',
  },
  {
    k: 'mask_pkg',
    n: '義消個人面罩／肺力閥專款配發',
    cost: 480,
    cd: 0,
    once: true,
    minProf: 55,
    gain: '該板塊義消+ 轉化 +10% · 入室耐力與氣量強化 · 關係 +6',
    risk: '需該板塊專業度 ≥ 55；總隊關係度 ≥ 65 獲宮廟／企業贊助折抵 35%',
  },
];

const CIV_ACT = [
  {
    k: 'cadre_meet',
    n: '總隊幹部聯繫座談會',
    cost: 40,
    cd: 4,
    gain: '關係 +8 · 舒緩訓練摩擦',
    risk: '資訊 +2（基層通報串連加速）',
  },
  {
    k: 'banquet',
    n: '分隊感恩餐會',
    cost: 140,
    cd: 7,
    gain: '關係 +14 · 議會關係 +3 · 5 日捐贈好感加成',
    risk: '若剛發生外洩風波，媒體評價會小幅扣減',
  },
  {
    k: 'youth_rec',
    n: '青壯年社群招募暨體驗營',
    ruralN: '返鄉青年招募暨協勤體驗營',
    cost: 110,
    cd: 6,
    gain: '青壯年 +5%（鄉間 +6%）· 資訊 +4',
    risk: '世代交替衝擊既得席次：關係 -3（鄉間 -5）',
  },
  {
    k: 'honor_pass',
    n: '資深榮譽幹部表揚暨世代傳承典禮',
    cost: 185,
    cd: 8,
    gain: '青壯年 +3% · 關係 +7 · 議會關係 +2',
    risk: '經費較高、冷卻較長，但可溫和推動世代交替不傷和氣',
  },
  {
    k: 'infosec',
    n: '數位通報資安與保密講習',
    cost: 55,
    cd: 4,
    gain: '清除外洩壓力 · 資訊 -8（退離紅線）· 專業 +3 · 媒體 +2',
    risk: '短期集結速度微幅收斂，換取長期法紀安全',
  },
  {
    k: 'donor_visit',
    n: '地方企業／宮廟拜會勸募',
    cost: 35,
    cd: 6,
    gain: '立即啟動民間捐贈媒合（依關係度與高齡人脈加權）· 關係 +4',
    risk: '該板塊關係度 < 45 時拜會成效大幅降低',
  },
];

const CIV_PROJ = [
  {
    k: 'joint_ex',
    n: '全市區域聯防大型綜合演訓',
    cost: 680,
    cd: 10,
    gain: '都市＋鄉間同步：專業 +8 · 關係 +6 · 青壯年 +3% · 議會 +3 · 媒體 +2',
    risk: '高規格跨區實兵聯合演練，適合中後期大幅拉升全市戰力與向心力',
  },
  {
    k: 'base_build',
    n: '民力專屬戰術訓練基地建置',
    cost: 1600,
    cd: 0,
    once: true,
    gain: '永久生效：雙板塊自然老化減半 · 義消+上限 +6% · 動員集結提速 15%（即時 專業 +6 · 關係 +8 · 議會 +4 · 媒體 +4）',
    risk: '一次性大型資本建設，有效緩解鄉間青壯年接班斷層並強化全市動員上限',
  },
];

/** 局部確定性亂數（依種子與天數衍生，避免擾動既有戰術與主模擬 rng 序列） */
function civRoll(salt) {
  let st = (((S.seed || 1) * 1664525) ^ ((S.day || 1) * 2654435761) ^ (salt * 2246822519)) >>> 0;
  st = (st + 0x6d2b79f5) >>> 0;
  let t = Math.imul(st ^ (st >>> 15), st | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const civClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function civCreateState() {
  const hasLdv = !!(S && S.gear && S.gear.fire && S.gear.fire.ldv && S.gear.fire.ldv !== 'vol_none');
  return {
    sectors: {
      urban: {
        rel: 52,
        prof: 52,
        info: 62,
        youth: 58,
        certBonus: 0,
        maskEquipped: hasLdv,
        specs: { ems: 1, resc: 0, log: 0 },
        specProg: { ems: 0, resc: 0, log: 0 },
        leakHeat: 0,
      },
      rural: {
        rel: 68,
        prof: 42,
        info: 38,
        youth: 38,
        certBonus: 0,
        maskEquipped: hasLdv,
        specs: { ems: 1, resc: 0, log: 0 },
        specProg: { ems: 0, resc: 0, log: 0 },
        leakHeat: 0,
      },
    },
    cds: {},
    crisis: null,
    crisisDoneDay: 0,
    crisisHistory: {},
    lastLeakDay: -99,
    donBoostUntil: 0,
    noPushUntil: { urban: 0, rural: 0 },
    crossSupportUntil: 0,
    baseBuilt: false,
    chief: { mode: 'off', reserve: 400, autoCrisis: 0, last: '' },
    log: [],
    ui: { sub: 'ov', sec: 'urban' },
  };
}

function civEnsure() {
  if (!S.civ || !S.civ.sectors || !S.civ.sectors.urban || !S.civ.sectors.rural) {
    S.civ = civCreateState();
  }
  const c = S.civ;
  if (!c.cds) c.cds = {};
  if (!c.crisisHistory) c.crisisHistory = {};
  if (!c.log) c.log = [];
  if (!c.ui) c.ui = { sub: 'ov', sec: 'urban' };
  if (!c.noPushUntil) c.noPushUntil = { urban: 0, rural: 0 };
  if (c.baseBuilt == null) c.baseBuilt = false;
  if (!c.chief) c.chief = { mode: 'off', reserve: 400, autoCrisis: 0, last: '' };
  if (!c.chief.mode) c.chief.mode = 'off';
  if (c.chief.reserve == null) c.chief.reserve = 400;
  if (c.chief.autoCrisis == null) c.chief.autoCrisis = 0;
  if (c.chief.last == null) c.chief.last = '';
  if (S.gear && S.gear.fire && S.gear.fire.ldv && S.gear.fire.ldv !== 'vol_none') {
    c.sectors.urban.maskEquipped = true;
    c.sectors.rural.maskEquipped = true;
  }
  for (const k of /** @type {const} */ (['urban', 'rural'])) {
    const s = c.sectors[k];
    if (!s.specs) s.specs = { ems: 1, resc: 0, log: 0 };
    if (!s.specProg) s.specProg = { ems: 0, resc: 0, log: 0 };
    if (s.specProg.ems == null) s.specProg.ems = 0;
    if (s.specProg.resc == null) s.specProg.resc = 0;
    if (s.specProg.log == null) s.specProg.log = 0;
    if (s.certBonus == null) s.certBonus = 0;
    if (s.leakHeat == null) s.leakHeat = 0;
  }
  return c;
}

/** 依分隊名稱判斷都市或鄉間板塊 */
function civSectorOfStation(name) {
  if (!name) return 'urban';
  return (typeof SABS !== 'undefined' && SABS[name]) || (typeof SABSN !== 'undefined' && SABSN[name])
    ? 'rural'
    : 'urban';
}

/** 依災害座標判斷歸屬板塊（就近一般分隊） */
function civSectorOfInc(inc) {
  if (!inc || typeof SPOT === 'undefined' || !SPOT.length) return 'urban';
  let best = null,
    bd = 1e9;
  for (const s of SPOT) {
    if (!s || !s.p || /^特|^機場|^局本部/.test(s.n)) continue;
    const d = Math.hypot(s.p[0] - inc.x, s.p[1] - inc.y);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best ? civSectorOfStation(best.n) : 'urban';
}

/** 取得目前遊戲小時（0–23） */
function civHourNow() {
  const frac = ((S.t % 200) + 200) % 200;
  return Math.floor((frac / 200) * 24);
}

/** 計算指定板塊的所有衍生戰術與治理指標 */
function civMetrics(secKey) {
  const c = civEnsure();
  const M = CIV_SEC_META[secKey] || CIV_SEC_META.urban;
  const s = c.sectors[M.k];
  const rel = Math.round(s.rel);
  const prof = Math.round(s.prof);
  const info = Math.round(s.info);
  const youth = Math.round(s.youth);
  const senior = 100 - youth;
  const baseCap = c.baseBuilt ? 6 : 0;
  const volpCap = civClamp(Math.round(youth * M.capMul + M.capAdd) + baseCap, M.capMin, M.capMax + baseCap);
  const maskBonus = s.maskEquipped ? 10 : 0;
  const rawVolp = Math.round(prof * M.profMul + M.baseVolpBonus + (s.certBonus || 0) + maskBonus);
  const volpRate = Math.min(volpCap, civClamp(rawVolp, 8, 88));
  const capped = rawVolp >= volpCap;

  // 動員延遲（資訊度越高集結越快；基地建置提速 15%；若因危機暫停即時推播則拉長延遲）
  const pushMuted = (c.noPushUntil[M.k] || 0) >= S.day;
  const effInfo = pushMuted ? Math.max(20, info - 24) : info;
  const speedFrac = civClamp((effInfo - 20) / 70, 0, 1);
  const baseEtaMul = c.baseBuilt ? 0.85 : 1;
  const etaMin = Math.round((145 - speedFrac * 105) * baseEtaMul); // 145s -> 40s (base: 34s)
  const etaMax = Math.round((265 - speedFrac * 170) * baseEtaMul); // 265s -> 95s (base: 81s)

  // 時段與青壯年出勤係數（都市白天受上班通勤折減；鄉間在地白日較穩定但受老化影響）
  const hr = civHourNow();
  const isDay = hr >= 8 && hr < 18;
  const daytimeMul =
    M.k === 'urban'
      ? isDay
        ? +(0.64 + youth * 0.003).toFixed(2)
        : +(1.04 + youth * 0.002).toFixed(2)
      : isDay
        ? +(0.82 + youth * 0.0028).toFixed(2)
        : +(0.94 + youth * 0.0022).toFixed(2);

  // 預期動員出勤機率與規模
  const callProb = civClamp(0.28 + effInfo * 0.0052 + (rel - 50) * 0.0025, 0.18, 0.88);
  const leakRisk = info >= M.leakThr ? 'high' : info >= M.leakThr - 8 ? 'warn' : 'low';
  const relWarn = rel <= 32;
  const ageWarn = M.k === 'rural' && youth <= 32;

  const maskDiscount = rel >= 65;
  const maskCost = maskDiscount ? Math.round(480 * 0.65) : 480;

  return {
    k: M.k,
    meta: M,
    raw: s,
    rel,
    prof,
    info,
    youth,
    senior,
    volpCap,
    volpRate,
    rawVolp,
    capped,
    etaMin,
    etaMax,
    isDay,
    daytimeMul,
    callProb,
    leakRisk,
    relWarn,
    ageWarn,
    pushMuted,
    maskEquipped: !!s.maskEquipped,
    maskDiscount,
    maskCost,
    specs: s.specs,
    specProg: s.specProg,
  };
}

/** 計算指定板塊某機能型義消單次專訓可累積之進度（%）：越高級所需累積次數越多，受專業度、青壯年與訓練基地影響 */
function civSpecStep(secKey, specKey) {
  const c = civEnsure();
  const s = c.sectors[secKey];
  if (!s) return 0;
  const maxLv = CIV_SPEC_MAX[specKey] || 2;
  const lv = (s.specs && s.specs[specKey]) || 0;
  if (lv >= maxLv) return 0;
  // Lv.0→1 約 3 次成軍、Lv.1→2 約 4 次擴編、Lv.2→3 約 5 次精銳滿編
  const base = lv === 0 ? 34 : lv === 1 ? 25 : 20;
  let step = base + (s.prof >= 65 ? 3 : s.prof >= 55 ? 1 : 0);
  if (specKey === 'resc' && s.youth < 30) step = Math.round(step * 0.75);
  else if (s.youth >= 52) step += 2;
  if (c.baseBuilt) step += 4;
  return civClamp(step, 16, 42);
}

/** 累加指定機能型義消專訓進度；達 100% 時升級並結轉多餘進度 */
function civSpecAddProg(secKey, specKey, delta) {
  const c = civEnsure();
  const s = c.sectors[secKey];
  const maxLv = CIV_SPEC_MAX[specKey] || 2;
  let lv = (s.specs && s.specs[specKey]) || 0;
  if (lv >= maxLv) {
    s.specProg[specKey] = 0;
    return { leveled: false, lv, prog: 0, gain: 0 };
  }
  let prog = ((s.specProg && s.specProg[specKey]) || 0) + delta;
  let leveled = false;
  while (prog >= 100 && lv < maxLv) {
    prog -= 100;
    lv++;
    leveled = true;
  }
  if (lv >= maxLv) prog = 0;
  s.specs[specKey] = lv;
  s.specProg[specKey] = Math.round(prog);
  return { leveled, lv, prog: s.specProg[specKey], gain: delta };
}

/** 全市加權指標與行政層連動（預算、捐贈） */
function civGlobalMetrics() {
  const c = civEnsure();
  const u = civMetrics('urban');
  const r = civMetrics('rural');
  const rel = Math.round(u.rel * 0.55 + r.rel * 0.45);
  const prof = Math.round(u.prof * 0.55 + r.prof * 0.45);
  const info = Math.round(u.info * 0.55 + r.info * 0.45);
  const youth = Math.round(u.youth * 0.55 + r.youth * 0.45);
  // 中性死區收窄至 46..54，讓關係度對公務預算的增減更有體感（最大 ±14%）
  const budgetMul =
    rel > 54
      ? +Math.min(1.14, 1 + (rel - 54) * 0.0032).toFixed(3)
      : rel < 46
        ? +Math.max(0.86, 1 - (46 - rel) * 0.0032).toFixed(3)
        : 1;
  const donBoost = (c.donBoostUntil || 0) >= S.day ? 0.12 : 0;
  const donBonus = +((rel - 50) * 0.0035 + donBoost).toFixed(3);
  return { u, r, rel, prof, info, youth, budgetMul, donBonus, donBoost: donBoost > 0, baseBuilt: !!c.baseBuilt };
}

/** 查詢指定分隊所屬板塊之鳳凰救護義消等級（0 未編成、1–3 級） */
function civPhoenixLv(si) {
  if (si == null || si < 0 || typeof SPOT === 'undefined' || !SPOT[si]) return 0;
  const nm = SPOT[si].n;
  if (/^特|^機場|^局本部/.test(nm)) return 0;
  const c = civEnsure();
  const secKey = civSectorOfStation(nm);
  return (c.sectors[secKey] && c.sectors[secKey].specs && c.sectors[secKey].specs.ems) || 0;
}

/** 計算指定板塊鳳凰救護義消實時隨車協勤率（開局 Lv.1 約 20–30%，隨專訓累積平順爬升，滿級硬上限 60%） */
function civPhoenixRate(secKey) {
  const m = civMetrics(secKey);
  const lv = (m.specs && m.specs.ems) || 0;
  if (lv <= 0) return 0;
  const prog = (m.specProg && m.specProg.ems) || 0;
  const t = lv >= CIV_SPEC_MAX.ems ? 0 : civClamp(prog, 0, 99) / 100;
  // 有正職熱血志工寫實曲線：日間上班較低、下班夜間較高，滿級硬上限 60%
  const b1 = m.isDay ? 0.21 : 0.29;
  const b2 = m.isDay ? 0.33 : 0.45;
  const b3 = m.isDay ? 0.44 : 0.58;
  const base = lv >= 3 ? b3 : lv === 2 ? b2 + (b3 - b2) * t : b1 + (b2 - b1) * t;
  const mod = (m.rel - 50) * 0.0008 + (m.youth - 45) * 0.0006;
  return +civClamp(base + mod, 0.16, 0.6).toFixed(3);
}

/** 該分隊是否具備鳳凰救護義消隨車第三人協勤（可升級 ALS 編組） */
function civHasPhoenix(si) {
  return civPhoenixLv(si) >= 1;
}

/** 救護車出勤時擲骰決定是否由鳳凰救護義消擔任第三人隨車協勤（升級 3 人 ALS＋Scoop & Run） */
function civRollPhoenix(si, forceForAls) {
  const lv = civPhoenixLv(si);
  if (lv <= 0) return false;
  if (forceForAls) return true;
  const nm = SPOT[si] && SPOT[si].n;
  const secKey = civSectorOfStation(nm);
  return rng() < civPhoenixRate(secKey);
}

function civLogAdd(text, tone) {
  const c = civEnsure();
  c.log.unshift({ day: S.day, text, tone: tone || 'info' });
  if (c.log.length > 12) c.log.length = 12;
}

function civAdjPolMed(polDelta, medDelta) {
  if (typeof hazRel !== 'function') return '';
  const parts = [];
  if (polDelta) parts.push(hazRel('pol', polDelta));
  if (medDelta) parts.push(hazRel('med', medDelta));
  return parts.join('、');
}

function civCdLeft(secKey, actKey) {
  const c = civEnsure();
  const until = c.cds[secKey + ':' + actKey] || 0;
  return Math.max(0, until - S.day);
}

/** 執行訓練課程 */
function civRunTrain(secKey, trainKey) {
  const c = civEnsure();
  const M = CIV_SEC_META[secKey];
  const def = CIV_TRAIN.find((x) => x.k === trainKey);
  if (!M || !def) return '找不到該項訓練課程';
  const s = c.sectors[M.k];
  const m = civMetrics(M.k);

  if (def.once && s.maskEquipped) return M.short + '板塊已完成個人面罩／肺力閥配發';
  const maxLv = def.spec ? CIV_SPEC_MAX[def.spec] || 2 : 2;
  if (def.spec && (s.specs[def.spec] || 0) >= maxLv)
    return M.short + '板塊「' + CIV_SPEC_META[def.spec].n + '」已達最高等級 Lv.' + maxLv;
  if (def.minProf && m.prof < def.minProf) return '資格未符：需' + M.short + '板塊專業度達 ' + def.minProf + ' 以上';
  const cd = civCdLeft(M.k, def.k);
  if (cd > 0) return '訓練排程冷卻中（尚餘 ' + cd + ' 天）';

  const cost = def.k === 'mask_pkg' ? m.maskCost : def.cost;
  if (S.money < cost) return '經費不足（需 ' + fmtMoney(cost) + '）';

  S.money -= cost;
  acctLog('civil', -cost);
  if (def.cd > 0) c.cds[M.k + ':' + def.k] = S.day + def.cd;

  const youthFactor = s.youth < 30 ? 0.65 : s.youth < 38 ? 0.82 : 1.0;
  const relMul = M.relCostMul;
  let note = '';

  if (def.k === 'basic') {
    s.prof = civClamp(s.prof + 4, 0, 100);
    s.rel = civClamp(s.rel + 2, 0, 100);
    note = M.short + '完成常年基礎複訓（專業 +4、關係 +2）';
  } else if (def.k === 'volp_cert') {
    const dp = Math.max(4, Math.round(8 * youthFactor));
    const dr = -Math.round(4 * relMul);
    s.prof = civClamp(s.prof + dp, 0, 100);
    s.certBonus = Math.min(24, (s.certBonus || 0) + 6);
    s.rel = civClamp(s.rel + dr, 0, 100);
    note = M.short + '辦理義消+ 入室認證班（專業 +' + dp + '、轉化基準 +6%、關係 ' + dr + '）';
  } else if (def.k === 'hell_drill') {
    const dp = Math.max(7, Math.round(13 * youthFactor));
    const dr = -Math.round(9 * relMul);
    s.prof = civClamp(s.prof + dp, 0, 100);
    s.certBonus = Math.min(24, (s.certBonus || 0) + 4);
    s.rel = civClamp(s.rel + dr, 0, 100);
    note = M.short + '實施嚴格複合魔鬼演訓（專業 +' + dp + '、關係 ' + dr + '）';
  } else if (def.k === 'spec_ems') {
    const res = civSpecAddProg(M.k, 'ems', civSpecStep(M.k, 'ems'));
    s.prof = civClamp(s.prof + 4, 0, 100);
    s.youth = civClamp(s.youth + 2, 15, 85);
    s.info = civClamp(s.info + 2, 0, 100);
    const ratePct = Math.round(civPhoenixRate(M.k) * 100);
    note =
      M.short +
      '完成鳳凰救護專訓（' +
      (res.leveled
        ? '鳳凰救護升至 Lv.' + res.lv + '！'
        : '進度 +' + res.gain + '% → ' + res.prog + '%（Lv.' + res.lv + '）') +
      '，現時協勤約 ' +
      ratePct +
      '%、專業 +4、青壯年 +2%）';
  } else if (def.k === 'spec_resc') {
    const res = civSpecAddProg(M.k, 'resc', civSpecStep(M.k, 'resc'));
    const dp = Math.round((M.k === 'rural' ? 7 : 5) * (s.youth < 30 ? 0.75 : 1));
    s.prof = civClamp(s.prof + dp, 0, 100);
    s.rel = civClamp(s.rel - 4, 0, 100);
    note =
      M.short +
      '完成山域／水域搜救專訓（' +
      (res.leveled
        ? '搜救升至 Lv.' + res.lv + '！'
        : '進度 +' + res.gain + '% → ' + res.prog + '%（' + (res.lv ? 'Lv.' + res.lv : '籌訓中') + '）') +
      '、專業 +' +
      dp +
      '、關係 -4）';
  } else if (def.k === 'spec_log') {
    const res = civSpecAddProg(M.k, 'log', civSpecStep(M.k, 'log'));
    s.info = civClamp(s.info + 5, 0, 100);
    s.prof = civClamp(s.prof + 3, 0, 100);
    note =
      M.short +
      '完成資通與後勤專訓（' +
      (res.leveled
        ? '資通後勤升至 Lv.' + res.lv + '！'
        : '進度 +' + res.gain + '% → ' + res.prog + '%（' + (res.lv ? 'Lv.' + res.lv : '籌訓中') + '）') +
      '、資訊 +5、專業 +3）';
  } else if (def.k === 'mask_pkg') {
    s.maskEquipped = true;
    s.rel = civClamp(s.rel + 6, 0, 100);
    if (c.sectors.urban.maskEquipped && c.sectors.rural.maskEquipped && typeof hqGearStore === 'function') {
      const fg = hqGearStore().fire;
      if (fg.ldv === 'vol_none') fg.ldv = 'all_ldv';
    }
    note =
      M.short +
      '完成義消個人面罩／肺力閥配發（-' +
      fmtMoney(cost) +
      (m.maskDiscount ? '，已獲地方企業／宮廟贊助 35%' : '') +
      '，義消+轉化 +10%、關係 +6）';
  }

  civLogAdd(note, 'good');
  msg = '民力運用科：' + note;
  return '';
}

/** 執行組織活動／世代治理 */
function civRunAct(secKey, actKey) {
  const c = civEnsure();
  const M = CIV_SEC_META[secKey];
  const def = CIV_ACT.find((x) => x.k === actKey);
  if (!M || !def) return '找不到該項活動';
  const s = c.sectors[M.k];
  const cd = civCdLeft(M.k, def.k);
  if (cd > 0) return '活動排程冷卻中（尚餘 ' + cd + ' 天）';
  if (S.money < def.cost) return '經費不足（需 ' + fmtMoney(def.cost) + '）';

  S.money -= def.cost;
  acctLog('civil', -def.cost);
  c.cds[M.k + ':' + def.k] = S.day + def.cd;

  let note = '';
  if (def.k === 'cadre_meet') {
    s.rel = civClamp(s.rel + 8, 0, 100);
    s.info = civClamp(s.info + 2, 0, 100);
    note = M.short + '召開總隊幹部聯繫座談會（關係 +8、資訊 +2）';
  } else if (def.k === 'banquet') {
    s.rel = civClamp(s.rel + 14, 0, 100);
    c.donBoostUntil = Math.max(c.donBoostUntil || 0, S.day + 5);
    const recentLeak = S.day - (c.lastLeakDay || -99) <= 3;
    const relTxt = civAdjPolMed(3, recentLeak ? -3 : 0);
    note =
      M.short +
      '舉辦感恩餐會（關係 +14、啟動 5 日捐贈好感' +
      (relTxt ? '、' + relTxt : '') +
      (recentLeak ? '，因近期外洩風波遭媒體微幅檢視' : '') +
      '）';
  } else if (def.k === 'youth_rec') {
    const dy = M.k === 'rural' ? 6 : 5;
    const dr = M.k === 'rural' ? -5 : -3;
    s.youth = civClamp(s.youth + dy, 15, 85);
    s.info = civClamp(s.info + 4, 0, 100);
    s.rel = civClamp(s.rel + dr, 0, 100);
    note =
      M.short +
      '辦理' +
      (M.k === 'rural' ? '返鄉青年招募營' : '青壯年社群招募營') +
      '（青壯年 +' +
      dy +
      '%、資訊 +4、關係 ' +
      dr +
      '）';
  } else if (def.k === 'honor_pass') {
    s.youth = civClamp(s.youth + 3, 15, 85);
    s.rel = civClamp(s.rel + 7, 0, 100);
    const relTxt = civAdjPolMed(2, 0);
    note = M.short + '舉辦資深榮譽幹部表揚暨世代傳承典禮（青壯年 +3%、關係 +7' + (relTxt ? '、' + relTxt : '') + '）';
  } else if (def.k === 'infosec') {
    s.info = civClamp(s.info - 8, 15, 100);
    s.prof = civClamp(s.prof + 3, 0, 100);
    s.leakHeat = 0;
    const relTxt = civAdjPolMed(0, 2);
    note = M.short + '完成資安與保密規範講習（外洩壓力歸零、資訊 -8、專業 +3' + (relTxt ? '、' + relTxt : '') + '）';
  } else if (def.k === 'donor_visit') {
    s.rel = civClamp(s.rel + 4, 0, 100);
    const m = civMetrics(M.k);
    const successP = civClamp((m.rel - 30) * 0.011 + m.senior * 0.0045, 0.12, 0.82);
    const hit = civRoll(701 + Math.round(S.t)) < successP;
    let gotDon = false;
    if (hit && typeof econTryDonate === 'function') {
      gotDon = !!econTryDonate(true, false);
    }
    note =
      M.short +
      '完成地方企業／宮廟拜會勸募（關係 +4；' +
      (gotDon
        ? '成功促成一筆新捐贈意向，已送秘書室排程！'
        : m.rel < 45
          ? '因總隊關係偏冷，暫未獲捐贈承諾'
          : '對方允諾納入年度公益評估') +
      '）';
  }

  civLogAdd(note, 'good');
  msg = '民力運用科：' + note;
  return '';
}

/** 執行全市中後期大型民力專案（區域聯防演訓、戰術訓練基地） */
function civRunProj(projKey) {
  const c = civEnsure();
  const def = CIV_PROJ.find((x) => x.k === projKey);
  if (!def) return '找不到該項全市專案';
  if (def.once && c.baseBuilt) return '民力專屬戰術訓練基地已建置完成';
  const cd = civCdLeft('all', def.k);
  if (cd > 0) return '專案冷卻中（尚餘 ' + cd + ' 天）';
  if (S.money < def.cost) return '經費不足（需 ' + fmtMoney(def.cost) + '）';

  S.money -= def.cost;
  acctLog('civil', -def.cost);
  if (def.cd > 0) c.cds['all:' + def.k] = S.day + def.cd;

  let note = '';
  if (def.k === 'joint_ex') {
    for (const k of /** @type {const} */ (['urban', 'rural'])) {
      const s = c.sectors[k];
      s.prof = civClamp(s.prof + 8, 0, 100);
      s.rel = civClamp(s.rel + 6, 0, 100);
      s.youth = civClamp(s.youth + 3, 15, 85);
    }
    const relTxt = civAdjPolMed(3, 2);
    note = '完成全市區域聯防大型綜合演訓（雙板塊專業 +8、關係 +6、青壯年 +3%' + (relTxt ? '、' + relTxt : '') + '）';
  } else if (def.k === 'base_build') {
    c.baseBuilt = true;
    for (const k of /** @type {const} */ (['urban', 'rural'])) {
      const s = c.sectors[k];
      s.prof = civClamp(s.prof + 6, 0, 100);
      s.rel = civClamp(s.rel + 8, 0, 100);
    }
    const relTxt = civAdjPolMed(4, 4);
    note =
      '民力專屬戰術訓練基地啟用（雙板塊老化減半、義消+上限 +6%、集結提速 15%、專業 +6、關係 +8' +
      (relTxt ? '、' + relTxt : '') +
      '）';
  }
  civLogAdd(note, 'good');
  msg = '民力運用科：' + note;
  return '';
}

// ===== 三至四選一行政裁量危機題庫 =====
const CIV_CRISES = {
  leak_photo: {
    tag: '資訊外洩危機',
    title: '義消通報群組搶快外流傷患與火場內部照',
    desc: (secN) =>
      secN + '板塊的義消通報群組有成員把重傷患與屋主個資照片轉到公開社團，家屬與議員強烈抗議，媒體已來電查證。',
    opts: [
      {
        k: 'strict',
        t: '嚴格依法懲處並關閉私群',
        tone: 'law',
        sub: '追查洩密者退隊、收回民間即時通報權限（資訊 -16、關係 -14、媒體 +6、議會 +3）',
      },
      {
        k: 'tier',
        t: '折衷：改制官方分級推播＋保密講習',
        tone: 'mid',
        cost: 60,
        sub: '投入 60萬導入唯讀簡訊與幹部二級轉傳（資訊 -10、關係 -4、媒體 -2、外洩歸零）',
      },
      {
        k: 'hush',
        t: '私下請總隊幹部壓下風波、對外稱測試誤傳',
        tone: 'pol',
        sub: '力保集結速度與人情（關係 +3，但媒體 -8、議會 -6、評鑑 -3）',
      },
      {
        k: 'pact',
        t: '公開致歉並推動「義消資安自律公約」',
        tone: 'mid',
        cost: 120,
        sub: '投入 120萬辦理公關修復與自律宣導（資訊 -8、專業 +3、關係 -2、媒體 +4、議會 +2）',
      },
    ],
  },
  leak_media: {
    tag: '資訊外洩危機',
    title: '記者從義消群組截圖搶先報導未證實死傷',
    desc: (secN) =>
      secN + '板塊通報群組權限太寬，記者拿到內部快訊截圖，在現場清點完成前就報出錯誤死傷數字，家屬恐慌、議會質詢。',
    opts: [
      {
        k: 'audit',
        t: '徹查群組名冊並強制實名稽核',
        tone: 'law',
        sub: '清查非編制成員並縮緊推播範圍（資訊 -14、關係 -10、媒體 +5、專業 +2）',
      },
      {
        k: 'delay',
        t: '折衷：建立發言窗口並延遲 60 秒推播細項',
        tone: 'mid',
        cost: 50,
        sub: '投入 50萬調整通報流程，保留出勤速報但隱藏死傷細節（資訊 -9、關係 -3、媒體 +2）',
      },
      {
        k: 'coord',
        t: '透過地方政商關係協調媒體撤稿更正',
        tone: 'pol',
        sub: '保住群組效率與幹部面子，但欠下人情（關係 +2、議會 -5、媒體 -6、評鑑 -2）',
      },
      {
        k: 'mute',
        t: '行政處分：暫停該板塊即時文字推播 3 日',
        tone: 'law',
        sub: '強制冷卻通報熱度 3 天（外洩歸零、資訊 -6、關係 -6、議會 +2、短期集結放慢）',
      },
    ],
  },
  cadre_revolt: {
    tag: '組織失衡危機',
    title: '高強度訓練引發資深幹部串連反彈、揚言集體退隊',
    desc: (secN) =>
      secN + '板塊多名資深分隊長認為操課太嚴、不尊重老幹部，聯合要求放寬入室認證門檻，否則集體請辭並向議會陳情。',
    opts: [
      {
        k: 'firm',
        t: '堅持火場安全紅線，不達標不配發入室資格',
        tone: 'law',
        sub: '維持高標準（專業 +4、媒體 +3，但關係 -8、議會 -6）',
      },
      {
        k: 'advisor',
        t: '折衷：設立「資深督導與外圍顧問組」分流安置',
        tone: 'mid',
        cost: 110,
        sub: '投入 110萬改制編組，保留資深幹部尊榮並守住入室標準（關係 +13、專業不掉、議會 +2）',
      },
      {
        k: 'relax',
        t: '妥協：放寬認證時數與考核門檻',
        tone: 'pol',
        sub: '立刻平息退隊風暴（關係 +15、議會 +3，但專業 -8、義消+轉化 -5%）',
      },
      {
        k: 'visit',
        t: '局長親自下鄉餐敘溝通、暫緩高壓演訓',
        tone: 'mid',
        cost: 90,
        sub: '投入 90萬逐一拜會安撫（關係 +11、媒體 +1、魔鬼訓冷卻 5 天）',
      },
    ],
  },
  pol_lobby: {
    tag: '地方政治危機',
    title: '地方議員關說指定名譽副大隊長與裝備配額',
    desc: (secN) =>
      secN +
      '板塊有地方民代以「預算審查配合」為籌碼，要求局本部破格核派特定樁腳擔任義消幹部，並優先配發面罩與救災物資給其選區分隊。',
    opts: [
      {
        k: 'refuse',
        t: '依規定回絕，堅持公開績效遴選',
        tone: 'law',
        sub: '守住行政中立（專業 +3、媒體 +4、評鑑 +2，但議會 -7、關係 -5）',
      },
      {
        k: 'honor',
        t: '折衷：改聘「顧問團榮譽委員」，不握指揮與配發實權',
        tone: 'mid',
        cost: 40,
        sub: '投入 40萬辦理聘書與座談，兼顧面子與制度（關係 +6、議會 +2、專業不減）',
      },
      {
        k: 'yield',
        t: '順水推舟配合安插，換取議會預算與捐贈背書',
        tone: 'pol',
        sub: '換取短期政治資源（議會 +7、關係 +5、預算經費 +80萬，但專業 -6、媒體 -6、評鑑 -3）',
      },
      {
        k: 'board',
        t: '轉交總隊評議會共同審查背書',
        tone: 'mid',
        sub: '由組織合議分攤壓力（關係 +4、議會 -2、資訊 +3）',
      },
    ],
  },
  rural_gap: {
    tag: '世代斷層危機',
    title: '鄉間主力義消+ 接連屆齡退居二線，偏鄉火場入室面臨斷層',
    desc: () => '鄉間分隊長年靠在地義消一起入室，但主力骨幹陸續屆齡退休，青壯年比例已跌破警戒線，偏鄉火場戰力吃緊。',
    opts: [
      {
        k: 'subsidy',
        t: '啟動「返鄉青農與在地青年」協勤補貼招募專案',
        tone: 'mid',
        cost: 150,
        sub: '投入 150萬補貼證照與裝備（鄉間青壯年 +9%、資訊 +4、關係 -2）',
      },
      {
        k: 'cross',
        t: '折衷：簽署都市義消+ 與搜救分隊跨區協防協議',
        tone: 'mid',
        cost: 75,
        sub: '投入 75萬建置 10 日跨區支援調度（鄉間義消+ 支援補強、關係 +4、青壯年 +2%）',
      },
      {
        k: 'mentor',
        t: '推動「資深義消+ 轉任教官帶徒制」暨榮譽表揚',
        tone: 'law',
        cost: 110,
        sub: '投入 110萬延攬老骨幹帶新血（鄉間青壯年 +6%、專業 +5、關係 +8）',
      },
    ],
  },
  vol_injury: {
    tag: '公傷保障議題',
    title: '義消協勤嗆傷與肌腱拉傷，基層要求提高醫療與意外險補助',
    desc: (secN) =>
      secN +
      '板塊一名義消在火場吸入濃煙並搬重物受傷送醫。幹部反映法定給付太低，若局本部不加碼慰問或補強團保，志工與家屬的出勤意願會動搖。',
    opts: [
      {
        k: 'full',
        t: '專案核發全額慰問金與自費醫療差額補助',
        tone: 'mid',
        cost: 130,
        sub: '投入 130萬即時照顧傷員與家屬（關係 +12、媒體 +4、議會 +2、青壯年 +1%）',
      },
      {
        k: 'insure',
        t: '常態加保「義消高風險協勤團體意外險」',
        tone: 'law',
        cost: 180,
        sub: '投入 180萬制度化提升保障（關係 +10、專業 +3、青壯年 +3%、媒體 +3）',
      },
      {
        k: 'statutory',
        t: '依現行法定給付標準核辦，不另開行政特例',
        tone: 'law',
        sub: '守住財政紀律（免額外經費，但關係 -9、青壯年 -2%、媒體 -3）',
      },
      {
        k: 'fund',
        t: '媒合地方企業與宮廟慈善專戶共同致贈慰問',
        tone: 'pol',
        cost: 45,
        sub: '投入 45萬行政配合並借力地方人脈（關係 +6、議會 +3、資訊 +2、媒體 -1）',
      },
    ],
  },
  phoenix_scope: {
    tag: '醫療協勤議題',
    title: '急救責任醫院反映鳳凰志工處置界線模糊、請求釐清授權',
    desc: (secN) =>
      secN +
      '板塊鳳凰救護義消協勤積極，但急診向醫療指導醫師反映：部分志工交班紀錄不全、偶有逾越處置權限，要求局本部訂出規範。',
    opts: [
      {
        k: 'sop',
        t: '會同醫療指導醫師重訂授權清單並辦實務複訓',
        tone: 'law',
        cost: 70,
        sub: '投入 70萬完善法制與交班流程（專業 +6、媒體 +3、關係 -2）',
      },
      {
        k: 'dual',
        t: '建立「正職主責＋鳳凰副手」雙人核對簽章制',
        tone: 'mid',
        cost: 110,
        sub: '投入 110萬兼顧醫療安全與團隊默契（專業 +5、關係 +5、議會 +2、資訊 -3）',
      },
      {
        k: 'restrict',
        t: '暫時限縮鳳凰志工僅執行搬運與基礎維生協助',
        tone: 'law',
        sub: '立即消除醫療爭議（媒體 +2，但重創志工士氣：關係 -8、青壯年 -2%、專業 -3）',
      },
      {
        k: 'defend',
        t: '公開力挺鳳凰志工熱忱，請醫院端多予包容協調',
        tone: 'pol',
        sub: '保住基層熱血向心力（關係 +7、青壯年 +2%，但專業 -4、媒體 -6、議會 -3）',
      },
    ],
  },
  daytime_employer: {
    tag: '職場公假議題',
    title: '在職義消白天協勤遭民營雇主刁難公假並扣發全勤獎金',
    desc: (secN) =>
      secN +
      '板塊近期幾起日間大火拖得很久，有正職的青壯年義消回公司後被拒給公假、甚至扣薪，基層陳情希望局本部出面協調。',
    opts: [
      {
        k: 'labor',
        t: '會同勞工局發函重申公假規定並表揚友善企業',
        tone: 'law',
        cost: 50,
        sub: '投入 50萬聯手勞政端依法護權（青壯年 +4%、關係 +7、媒體 +5、議會 -2）',
      },
      {
        k: 'stipend',
        t: '核發重大災害日間協勤誤餐與請假津貼',
        tone: 'mid',
        cost: 140,
        sub: '投入 140萬實質補貼在職志工損失（青壯年 +5%、關係 +9、議會 +2）',
      },
      {
        k: 'shift',
        t: '推行「日間機動班＋下班接力班」彈性動員分流',
        tone: 'mid',
        cost: 60,
        sub: '投入 60萬優化排班降低請假衝突（專業 +3、關係 +4、青壯年 +2%、資訊 +2）',
      },
      {
        k: 'self',
        t: '請各分隊自行柔性溝通，局本部不介入民間勞資',
        tone: 'pol',
        sub: '避免惹議與支出（免經費，但青壯年 -4%、關係 -7、媒體 -3）',
      },
    ],
  },
  equip_turf: {
    tag: '資源分配議題',
    title: '企業指定捐贈高階裝備給都市指標分隊，引發鄉間義消抗議不公',
    desc: () =>
      '企業捐贈一批熱顯像儀與面罩，指定全數給曝光度高的都市分隊；長年支援缺人分隊入室的鄉間義消幹部不滿，質疑局本部重都輕鄉。',
    opts: [
      {
        k: 'match',
        t: '局本部自籌配合款同步採購補足鄉間分隊裝備',
        tone: 'mid',
        cost: 150,
        sub: '投入 150萬拉齊城鄉戰備落差（鄉間關係 +12、都市關係 +4、雙板塊專業 +3、議會 +3）',
      },
      {
        k: 'pool',
        t: '說服捐贈方改由局本部依出勤風險統籌調撥',
        tone: 'law',
        cost: 40,
        sub: '投入 40萬協調重配（鄉間關係 +8、專業 +4、媒體 +3，但都市關係 -6、議會 -2）',
      },
      {
        k: 'honor_donor',
        t: '完全尊重企業指定用途，按原案全數撥交都市',
        tone: 'pol',
        sub: '維持企業捐贈意願（都市關係 +7、議會 +2，但鄉間關係 -11、鄉間專業 -2）',
      },
      {
        k: 'rotate',
        t: '設立跨區聯防共用裝備庫，遇重大災害機動支援',
        tone: 'mid',
        cost: 65,
        sub: '投入 65萬建置機動調度庫（雙板塊專業 +4、鄉間關係 +4、都市關係 +2、資訊 +3）',
      },
    ],
  },
};

// ===== 資料驅動的民力事件（正面機會、社區協力與一般行政議題）：選項以 fx 描述效果，由 civApplyFx 統一結算 =====
// fx：rel／prof／info／youth 為該板塊數值；pol／med 為議會／媒體；rep 評鑑；give 收入（萬）
const CIV_FX_N = { rel: '關係', prof: '專業', info: '資訊', youth: '青壯年', pol: '議會', med: '媒體', rep: '評鑑' };
function civFxTxt(fx) {
  const t = [];
  for (const k in CIV_FX_N)
    if (fx[k]) t.push(CIV_FX_N[k] + (fx[k] > 0 ? ' +' : ' ') + fx[k] + (k === 'youth' ? '%' : ''));
  if (fx.give) t.push('收入 +' + fx.give + '萬');
  return t.join('、');
}
/** @param {string} t @param {string} d @param {Record<string, number>} fx @param {string} tone @param {number} [cost] */
const civOpt = (k, t, d, fx, tone, cost) => ({ k, t, tone, cost, fx, sub: d + '（' + civFxTxt(fx) + '）' });
function civApplyFx(s, fx) {
  for (const k of ['rel', 'prof', 'info', 'youth']) if (fx[k]) s[k] = civClamp(+(s[k] + fx[k]).toFixed(2), 0, 100);
  if (fx.pol || fx.med) civAdjPolMed(fx.pol || 0, fx.med || 0);
  if (fx.rep) S.rep = Math.max(5, S.rep + fx.rep);
  if (fx.give) {
    S.money += fx.give;
    acctLog('civil', fx.give);
  }
  return civFxTxt(fx);
}
Object.assign(CIV_CRISES, {
  temple_parade: {
    tag: '社區協力',
    good: 1,
    title: '宮廟遶境主委邀請義消沿線協勤',
    desc: (secN) => secN + '板塊年度遶境預估湧入數萬信眾，主委透過里長邀請義消沿線設置救護站、協助交管與鞭炮火警警戒。',
    opts: [
      civOpt(
        'full',
        '全程沿線協勤',
        '義消排班跟隨陣頭，消防局派救護車待命',
        { rel: 6, prof: 1, pol: 2, med: 1 },
        'mid',
      ),
      civOpt('post', '只設固定救護站', '在廟埕與終點各設一站，兼做防火宣導', { rel: 3, med: 2 }, 'law'),
      civOpt('no', '婉拒，請主辦單位自聘保全', '避免占用勤務人力', { rel: -5, pol: -2 }, 'risk'),
    ],
  },
  hero_offduty: {
    tag: '好人好事',
    good: 1,
    title: '義消下班途中衝入火場救出獨居長者',
    desc: (secN) =>
      secN + '板塊一名義消下班騎車經過，發現民宅冒煙，以濕毛巾掩口鼻將受困長者背出，影片在網路瘋傳，媒體爭相採訪。',
    opts: [
      civOpt('press', '局長公開表揚並開記者會', '藉機宣導「小火快逃、濃煙關門」', { med: 5, rel: 4, youth: 2 }, 'mid'),
      civOpt('quiet', '低調頒發獎狀', '同時提醒未著裝入室的風險', { rel: 3, prof: 1 }, 'law'),
      civOpt('nation', '提報全國好人好事代表', '協助整理事蹟、安排受獎', { med: 3, youth: 3, rel: 2 }, 'mid', 10),
    ],
  },
  recruit_wave: {
    tag: '招募契機',
    good: 1,
    title: '重大災害後青年踴躍報名義消',
    desc: (secN) =>
      secN + '板塊在大型災害新聞後，一週內湧入上百份義消報名表，多數是大學生與年輕上班族，但訓練量能有限。',
    opts: [
      civOpt('wide', '擴大招募、全部錄取', '加開基礎訓練梯次', { youth: 6, prof: -3, rel: 1 }, 'risk', 40),
      civOpt('strict', '依體能與訓練成績擇優錄取', '寧缺勿濫', { youth: 2, prof: 2 }, 'law'),
      civOpt(
        'cadet',
        '成立青年預備隊',
        '先參與宣導與後勤，滿一年再升正式隊員',
        { youth: 5, rel: 2, prof: 1 },
        'mid',
        60,
      ),
    ],
  },
  school_cpr: {
    tag: '社區協力',
    good: 1,
    title: '國中小邀請義消到校教授 CPR＋AED',
    desc: (secN) => secN + '板塊多所學校響應「全民 CPR」，希望義消到校示範並讓學生實際操作安妮假人。',
    opts: [
      civOpt('teach', '派義消教官到校', '以分隊為單位認養學校', { prof: 2, med: 2, youth: 1 }, 'law'),
      civOpt('recruit', '結合義消招募說明會', '邀家長一起參加', { youth: 3, med: 1, rel: 1 }, 'mid', 10),
      civOpt('no', '人力不足，婉拒', '改提供教學影片', { med: -1 }, 'risk'),
    ],
  },
  typhoon_cleanup: {
    tag: '社區協力',
    title: '颱風過後里長請義消協助清理家園',
    desc: (secN) => secN + '板塊颱風過後多處淹水、倒樹，里長聯名請求義消協助清淤與搬運家具，但隊員已連續出勤多日。',
    opts: [
      civOpt('all', '全面動員協助清理', '義消輪班、局本部提供便當與保險', { rel: 3, pol: 4, prof: -1 }, 'mid', 15),
      civOpt('elder', '只支援獨居長者與身障家戶', '由社會局提供名單', { rel: 1, pol: 2, med: 2 }, 'law'),
      civOpt('epa', '轉請環保局與國軍支援', '讓隊員休息', { pol: -3, rel: -1 }, 'risk'),
    ],
  },
  uniform_rally: {
    tag: '行政中立',
    title: '義消穿著制服出席候選人造勢活動',
    desc: (secN) =>
      secN + '板塊數名義消幹部穿著義消制服站上候選人造勢舞台，照片被對手陣營貼上網，質疑消防局行政不中立。',
    opts: [
      civOpt('law', '依規定議處並重申行政中立', '當事幹部記過、停職一個月', { rel: -6, med: 4, pol: -1 }, 'law'),
      civOpt('warn', '發函全體義消提醒', '不點名處分，下不為例', { rel: -2, med: 1 }, 'mid'),
      civOpt('none', '個人行為，不予處理', '幹部私下表示感謝', { rel: 2, med: -5, pol: 1 }, 'risk'),
    ],
  },
  fund_dispute: {
    tag: '經費管理',
    title: '義消分隊樂捐款帳目不清遭隊員檢舉',
    desc: (secN) => secN + '板塊一個義消分隊多年收受地方樂捐，未入帳也未公開用途，隊員向議員陳情後，媒體開始追問。',
    opts: [
      civOpt('audit', '會計室查帳並公開結果', '建立樂捐款專戶', { rel: -4, med: 4, prof: 1 }, 'law', 20),
      civOpt('coach', '輔導建立帳冊、限期補正', '不追究過往', { rel: -1, med: 1 }, 'mid', 10),
      civOpt('inside', '由分隊長內部處理', '避免傷了義消士氣', { rel: 2, med: -4, rep: -1 }, 'risk'),
    ],
  },
  corp_vehicle: {
    tag: '企業捐贈',
    good: 1,
    title: '企業擬捐贈義消救災車並要求車身冠名',
    desc: (secN) => secN + '板塊在地企業願捐一輛四輪傳動救災車給義消，但希望車身漆上企業標誌與「愛心捐贈」字樣。',
    opts: [
      civOpt('name', '接受並以小字標示捐贈', '依捐贈規範保留消防局識別', { rel: 3, prof: 3, med: -1 }, 'mid'),
      civOpt('fund', '改捐義消訓練基金、不冠名', '企業同意折現', { give: 60, rel: 1 }, 'law'),
      civOpt('no', '婉拒，避免利益衝突疑慮', '感謝企業心意', { pol: -1, med: 1 }, 'risk'),
    ],
  },
});
// 依板塊數值挑一件資料驅動事件（正面機會在關係好時較常出現）
function civPickEvt(c, g) {
  const good = ['temple_parade', 'hero_offduty', 'recruit_wave', 'school_cpr', 'corp_vehicle'],
    other = ['typhoon_cleanup', 'uniform_rally', 'fund_dispute'];
  const pool = (g.rel >= 50 && civRoll(61) < 0.65 ? good : other.concat(good)).filter((t) => civCrisisReady(c, t));
  return pool.length ? pool[Math.floor(civRoll(62) * pool.length)] : '';
}

function civCrisisReady(c, typeKey) {
  const last = (c.crisisHistory && c.crisisHistory[typeKey]) || -99;
  return S.day - last >= CIV_CRISIS_TOPIC_CD;
}

function civTriggerCrisis(typeKey, secKey) {
  const c = civEnsure();
  if (c.crisis) return false;
  const def = CIV_CRISES[typeKey];
  if (!def) return false;
  c.crisis = {
    id: uid++,
    type: typeKey,
    sec: secKey,
    day: S.day,
  };
  if (!c.crisisHistory) c.crisisHistory = {};
  c.crisisHistory[typeKey] = S.day;
  const secN = CIV_SEC_META[secKey].short;
  civLogAdd('【' + def.tag + '】' + secN + '板塊：' + def.title, def.good ? 'good' : 'warn');
  msg = (def.good ? '✨ 民力運用科：' : '⚠ 民力運用科急件：') + def.title + '（請至局本部「民力運用科」裁示）';
  return true;
}

/** 玩家針對民力危機作出三～四選一裁示 */
function civDecideCrisis(optKey) {
  const c = civEnsure();
  if (!c.crisis) return '目前沒有待裁示的民力危機';
  const cr = c.crisis;
  const def = CIV_CRISES[cr.type];
  const opt = def && def.opts.find((o) => o.k === optKey);
  if (!def || !opt) return '無效的裁示選項';
  if (opt.cost && S.money < opt.cost) return '經費不足（需 ' + fmtMoney(opt.cost) + '）';
  if (opt.cost) {
    S.money -= opt.cost;
    acctLog('civil', -opt.cost);
  }

  const s = c.sectors[cr.sec];
  const secN = CIV_SEC_META[cr.sec].short;
  let summary = '';

  if (cr.type === 'leak_photo') {
    c.lastLeakDay = S.day;
    s.leakHeat = 0;
    if (optKey === 'strict') {
      s.info = civClamp(s.info - 16, 15, 100);
      s.rel = civClamp(s.rel - 14, 0, 100);
      summary = '嚴懲洩密並收回私群權限（資訊 -16、關係 -14、' + civAdjPolMed(3, 6) + '）';
    } else if (optKey === 'tier') {
      s.info = civClamp(s.info - 10, 15, 100);
      s.rel = civClamp(s.rel - 4, 0, 100);
      summary = '改制分級唯讀推播並完成講習（資訊 -10、關係 -4、' + civAdjPolMed(0, -2) + '）';
    } else if (optKey === 'hush') {
      s.rel = civClamp(s.rel + 3, 0, 100);
      S.rep = Math.max(5, S.rep - 3);
      summary = '低調壓下風波（關係 +3、評鑑 -3、' + civAdjPolMed(-6, -8) + '）';
    } else {
      s.info = civClamp(s.info - 8, 15, 100);
      s.prof = civClamp(s.prof + 3, 0, 100);
      s.rel = civClamp(s.rel - 2, 0, 100);
      summary = '公開致歉並推動資安自律公約（資訊 -8、專業 +3、關係 -2、' + civAdjPolMed(2, 4) + '）';
    }
  } else if (cr.type === 'leak_media') {
    c.lastLeakDay = S.day;
    s.leakHeat = 0;
    if (optKey === 'audit') {
      s.info = civClamp(s.info - 14, 15, 100);
      s.rel = civClamp(s.rel - 10, 0, 100);
      s.prof = civClamp(s.prof + 2, 0, 100);
      summary = '完成群組實名稽核（資訊 -14、關係 -10、專業 +2、' + civAdjPolMed(0, 5) + '）';
    } else if (optKey === 'delay') {
      s.info = civClamp(s.info - 9, 15, 100);
      s.rel = civClamp(s.rel - 3, 0, 100);
      summary = '建立統一發言與延遲細項推播（資訊 -9、關係 -3、' + civAdjPolMed(0, 2) + '）';
    } else if (optKey === 'coord') {
      s.rel = civClamp(s.rel + 2, 0, 100);
      S.rep = Math.max(5, S.rep - 2);
      summary = '協調撤稿更正（關係 +2、評鑑 -2、' + civAdjPolMed(-5, -6) + '）';
    } else {
      s.info = civClamp(s.info - 6, 15, 100);
      s.rel = civClamp(s.rel - 6, 0, 100);
      c.noPushUntil[cr.sec] = S.day + 3;
      summary = '暫停' + secN + '即時文字推播 3 日（資訊 -6、關係 -6、' + civAdjPolMed(2, 0) + '）';
    }
  } else if (cr.type === 'cadre_revolt') {
    if (optKey === 'firm') {
      s.prof = civClamp(s.prof + 4, 0, 100);
      s.rel = civClamp(s.rel - 8, 0, 100);
      summary = '堅持火場認證紅線（專業 +4、關係 -8、' + civAdjPolMed(-6, 3) + '）';
    } else if (optKey === 'advisor') {
      s.rel = civClamp(s.rel + 13, 0, 100);
      summary = '設立資深督導與顧問組分流安置（關係 +13、' + civAdjPolMed(2, 0) + '）';
    } else if (optKey === 'relax') {
      s.rel = civClamp(s.rel + 15, 0, 100);
      s.prof = civClamp(s.prof - 8, 0, 100);
      s.certBonus = Math.max(0, (s.certBonus || 0) - 5);
      summary = '放寬考核門檻平息退隊潮（關係 +15、專業 -8、' + civAdjPolMed(3, 0) + '）';
    } else {
      s.rel = civClamp(s.rel + 11, 0, 100);
      c.cds[cr.sec + ':hell_drill'] = Math.max(c.cds[cr.sec + ':hell_drill'] || 0, S.day + 5);
      summary = '親自溝通並暫緩魔鬼訓（關係 +11、' + civAdjPolMed(0, 1) + '）';
    }
  } else if (cr.type === 'pol_lobby') {
    if (optKey === 'refuse') {
      s.prof = civClamp(s.prof + 3, 0, 100);
      s.rel = civClamp(s.rel - 5, 0, 100);
      S.rep += 2;
      summary = '依規回絕關說並公開遴選（專業 +3、評鑑 +2、關係 -5、' + civAdjPolMed(-7, 4) + '）';
    } else if (optKey === 'honor') {
      s.rel = civClamp(s.rel + 6, 0, 100);
      summary = '改聘榮譽顧問委員化解施壓（關係 +6、' + civAdjPolMed(2, 0) + '）';
    } else if (optKey === 'yield') {
      s.rel = civClamp(s.rel + 5, 0, 100);
      s.prof = civClamp(s.prof - 6, 0, 100);
      S.money += 80;
      acctLog('bonus', 80);
      S.rep = Math.max(5, S.rep - 3);
      summary = '順水推舟換取配合款 +80萬（關係 +5、專業 -6、評鑑 -3、' + civAdjPolMed(7, -6) + '）';
    } else {
      s.rel = civClamp(s.rel + 4, 0, 100);
      s.info = civClamp(s.info + 3, 0, 100);
      summary = '交付總隊評議會合議審查（關係 +4、資訊 +3、' + civAdjPolMed(-2, 0) + '）';
    }
  } else if (cr.type === 'rural_gap') {
    if (optKey === 'subsidy') {
      s.youth = civClamp(s.youth + 9, 15, 85);
      s.info = civClamp(s.info + 4, 0, 100);
      s.rel = civClamp(s.rel - 2, 0, 100);
      summary = '啟動返鄉青農招募補貼專案（鄉間青壯年 +9%、資訊 +4、關係 -2）';
    } else if (optKey === 'cross') {
      s.rel = civClamp(s.rel + 4, 0, 100);
      s.youth = civClamp(s.youth + 2, 15, 85);
      c.crossSupportUntil = S.day + 10;
      summary = '簽署 10 日都市義消+ 與搜救跨區協防協議（鄉間關係 +4、青壯年 +2%）';
    } else {
      s.youth = civClamp(s.youth + 6, 15, 85);
      s.prof = civClamp(s.prof + 5, 0, 100);
      s.rel = civClamp(s.rel + 8, 0, 100);
      summary = '推動資深義消+ 教官帶徒制暨傳承表揚（鄉間青壯年 +6%、專業 +5、關係 +8）';
    }
  } else if (cr.type === 'vol_injury') {
    if (optKey === 'full') {
      s.rel = civClamp(s.rel + 12, 0, 100);
      s.youth = civClamp(s.youth + 1, 15, 85);
      summary = '專案核發全額慰問與醫療補助（關係 +12、青壯年 +1%、' + civAdjPolMed(2, 4) + '）';
    } else if (optKey === 'insure') {
      s.rel = civClamp(s.rel + 10, 0, 100);
      s.prof = civClamp(s.prof + 3, 0, 100);
      s.youth = civClamp(s.youth + 3, 15, 85);
      summary = '常態加保高風險協勤團體意外險（關係 +10、專業 +3、青壯年 +3%、' + civAdjPolMed(0, 3) + '）';
    } else if (optKey === 'statutory') {
      s.rel = civClamp(s.rel - 9, 0, 100);
      s.youth = civClamp(s.youth - 2, 15, 85);
      summary = '依現行法定標準核辦（關係 -9、青壯年 -2%、' + civAdjPolMed(0, -3) + '）';
    } else {
      s.rel = civClamp(s.rel + 6, 0, 100);
      s.info = civClamp(s.info + 2, 0, 100);
      summary = '媒合企業與宮廟專戶慰問（關係 +6、資訊 +2、' + civAdjPolMed(3, -1) + '）';
    }
  } else if (cr.type === 'phoenix_scope') {
    if (optKey === 'sop') {
      s.prof = civClamp(s.prof + 6, 0, 100);
      s.rel = civClamp(s.rel - 2, 0, 100);
      summary = '會同醫療指導醫師重訂鳳凰授權 SOP（專業 +6、關係 -2、' + civAdjPolMed(0, 3) + '）';
    } else if (optKey === 'dual') {
      s.prof = civClamp(s.prof + 5, 0, 100);
      s.rel = civClamp(s.rel + 5, 0, 100);
      s.info = civClamp(s.info - 3, 15, 100);
      summary = '建立正職與鳳凰雙人核對簽章制（專業 +5、關係 +5、資訊 -3、' + civAdjPolMed(2, 0) + '）';
    } else if (optKey === 'restrict') {
      s.rel = civClamp(s.rel - 8, 0, 100);
      s.youth = civClamp(s.youth - 2, 15, 85);
      s.prof = civClamp(s.prof - 3, 0, 100);
      summary = '暫時限縮鳳凰志工處置範圍（關係 -8、青壯年 -2%、專業 -3、' + civAdjPolMed(0, 2) + '）';
    } else {
      s.rel = civClamp(s.rel + 7, 0, 100);
      s.youth = civClamp(s.youth + 2, 15, 85);
      s.prof = civClamp(s.prof - 4, 0, 100);
      summary = '公開力挺鳳凰志工熱忱（關係 +7、青壯年 +2%、專業 -4、' + civAdjPolMed(-3, -6) + '）';
    }
  } else if (cr.type === 'daytime_employer') {
    if (optKey === 'labor') {
      s.youth = civClamp(s.youth + 4, 15, 85);
      s.rel = civClamp(s.rel + 7, 0, 100);
      summary = '會同勞工局依法重申公假並表揚友善企業（青壯年 +4%、關係 +7、' + civAdjPolMed(-2, 5) + '）';
    } else if (optKey === 'stipend') {
      s.youth = civClamp(s.youth + 5, 15, 85);
      s.rel = civClamp(s.rel + 9, 0, 100);
      summary = '核發重大災害日間協勤補貼（青壯年 +5%、關係 +9、' + civAdjPolMed(2, 0) + '）';
    } else if (optKey === 'shift') {
      s.prof = civClamp(s.prof + 3, 0, 100);
      s.rel = civClamp(s.rel + 4, 0, 100);
      s.youth = civClamp(s.youth + 2, 15, 85);
      s.info = civClamp(s.info + 2, 0, 100);
      summary = '推行日間機動＋下班接力彈性排班制（專業 +3、關係 +4、青壯年 +2%、資訊 +2）';
    } else {
      s.youth = civClamp(s.youth - 4, 15, 85);
      s.rel = civClamp(s.rel - 7, 0, 100);
      summary = '未介入民間勞資爭議（青壯年 -4%、關係 -7、' + civAdjPolMed(0, -3) + '）';
    }
  } else if (def.opts[0].fx) {
    summary = def.title + '：' + opt.t + '（' + civApplyFx(s, opt.fx) + '）';
  } else if (cr.type === 'equip_turf') {
    const u = c.sectors.urban;
    const r = c.sectors.rural;
    if (optKey === 'match') {
      u.rel = civClamp(u.rel + 4, 0, 100);
      r.rel = civClamp(r.rel + 12, 0, 100);
      u.prof = civClamp(u.prof + 3, 0, 100);
      r.prof = civClamp(r.prof + 3, 0, 100);
      summary = '自籌配合款補足鄉間裝備（鄉間關係 +12、都市關係 +4、雙板塊專業 +3、' + civAdjPolMed(3, 0) + '）';
    } else if (optKey === 'pool') {
      r.rel = civClamp(r.rel + 8, 0, 100);
      u.rel = civClamp(u.rel - 6, 0, 100);
      r.prof = civClamp(r.prof + 4, 0, 100);
      summary = '說服捐贈方改由局本部統籌調撥（鄉間關係 +8、專業 +4、都市關係 -6、' + civAdjPolMed(-2, 3) + '）';
    } else if (optKey === 'honor_donor') {
      u.rel = civClamp(u.rel + 7, 0, 100);
      r.rel = civClamp(r.rel - 11, 0, 100);
      r.prof = civClamp(r.prof - 2, 0, 100);
      summary = '依企業指定全數配發都市（都市關係 +7、鄉間關係 -11、鄉間專業 -2、' + civAdjPolMed(2, 0) + '）';
    } else {
      u.prof = civClamp(u.prof + 4, 0, 100);
      r.prof = civClamp(r.prof + 4, 0, 100);
      r.rel = civClamp(r.rel + 4, 0, 100);
      u.rel = civClamp(u.rel + 2, 0, 100);
      s.info = civClamp(s.info + 3, 0, 100);
      summary = '建置跨區聯防共用裝備庫（雙板塊專業 +4、鄉間關係 +4、都市關係 +2、資訊 +3）';
    }
  }

  c.crisis = null;
  c.crisisDoneDay = S.day;
  civLogAdd('裁示結案（' + secN + '）：' + summary, 'good');
  msg = '民力運用科裁示完成：' + summary;
  return '';
}

/** 每日跨日結算：自然老化、高齡幹部關係底盤、外洩／失衡／斷層與多元行政危機檢定（含 6 日同題冷卻） */
function civDaily() {
  const c = civEnsure();
  const u = c.sectors.urban;
  const r = c.sectors.rural;

  // 1) 緩慢人口自然老化（鄉間老化壓力較明顯；建置戰術訓練基地後老化減半）
  u.youth = civClamp(+(u.youth - (c.baseBuilt ? 0.07 : 0.15)).toFixed(2), 18, 85);
  r.youth = civClamp(+(r.youth - (c.baseBuilt ? 0.17 : 0.35)).toFixed(2), 18, 85);

  // 2) 高齡資深幹部為總隊關係度提供穩定底盤
  for (const k of /** @type {const} */ (['urban', 'rural'])) {
    const s = c.sectors[k];
    const senior = 100 - s.youth;
    if (senior >= 50) {
      const floor = Math.min(72, 50 + (senior - 50) * 0.45);
      if (s.rel < floor) s.rel = civClamp(+(s.rel + 0.9).toFixed(2), 0, 100);
    }
  }

  // 3) 議會關係連動
  const g = civGlobalMetrics();
  if (g.rel >= 72 && civRoll(11) < 0.45) civAdjPolMed(1, 0);
  else if (g.rel <= 35) civAdjPolMed(-2, 0);

  // 4) 資訊外洩熱度累積
  for (const k of /** @type {const} */ (['urban', 'rural'])) {
    const M = CIV_SEC_META[k];
    const s = c.sectors[k];
    if (s.info >= M.leakThr && (c.noPushUntil[k] || 0) < S.day) {
      s.leakHeat = Math.min(100, (s.leakHeat || 0) + (s.info - M.leakThr) * 4 + 14);
    } else {
      s.leakHeat = Math.max(0, (s.leakHeat || 0) - 10);
    }
  }

  // 4.5) 科長自動代理（依玩家設定大方向執行當日排程與選擇性代批事件）
  civChiefDaily();

  // 5) 未處理危機逾期懲罰
  if (c.crisis) {
    const cd = CIV_CRISES[c.crisis.type];
    if (cd && cd.good) {
      // 正面機會不扣分：3 日未回覆就自然失效
      if (S.day - c.crisis.day >= 3) {
        civLogAdd('機會已過期：' + cd.title, 'info');
        c.crisis = null;
        c.crisisDoneDay = S.day;
      }
      return;
    }
    if (S.day - c.crisis.day >= 2) {
      civAdjPolMed(-2, -2);
      civLogAdd('待裁示危機已逾期，議會與媒體評價持續流失', 'warn');
    }
    return;
  }

  // 6) 新危機觸發檢定（結案後至少緩衝 2 日，且每項議題具備 6 日同題冷卻）
  if (S.day <= 1 || S.day - (c.crisisDoneDay || 0) < 2) return;

  // 優先檢查資訊外洩
  for (const k of /** @type {const} */ (['urban', 'rural'])) {
    const M = CIV_SEC_META[k];
    const s = c.sectors[k];
    if (s.info >= M.leakThr && (c.noPushUntil[k] || 0) < S.day) {
      const leakOpts = ['leak_photo', 'leak_media'].filter((t) => civCrisisReady(c, t));
      if (!leakOpts.length) continue;
      const p = civClamp(0.22 + (s.leakHeat || 0) * 0.006, 0.22, 0.78);
      if (civRoll(k === 'urban' ? 21 : 22) < p) {
        const pick =
          leakOpts.length === 2
            ? s.info >= M.leakThr + 6 && civRoll(23) < 0.5
              ? 'leak_media'
              : 'leak_photo'
            : leakOpts[0];
        civTriggerCrisis(pick, k);
        return;
      }
    }
  }

  // 次之檢查關係失衡（幹部反彈／公傷爭議／議員關說）
  for (const k of /** @type {const} */ (['rural', 'urban'])) {
    const s = c.sectors[k];
    if (s.rel <= 32 && civRoll(k === 'rural' ? 31 : 32) < 0.5) {
      const relOpts = ['cadre_revolt', 'vol_injury', 'pol_lobby'].filter((t) => civCrisisReady(c, t));
      if (relOpts.length) {
        civTriggerCrisis(relOpts[Math.floor(civRoll(33) * relOpts.length)], k);
        return;
      }
    }
  }

  // 檢查鄉間青壯年接班斷層
  if (r.youth <= 30 && civRoll(41) < 0.45) {
    if (civCrisisReady(c, 'rural_gap')) {
      civTriggerCrisis('rural_gap', 'rural');
      return;
    }
    if (civCrisisReady(c, 'daytime_employer')) {
      civTriggerCrisis('daytime_employer', 'rural');
      return;
    }
  }

  // 常態多元行政議題輪動（公傷保障、鳳凰處置界線、在職公假、企業捐贈分配、議員關說）
  if (S.day >= 3 && civRoll(51) < 0.24) {
    const pool = /** @type {Array<[string, 'urban'|'rural']>} */ ([]);
    const randSec = () => (civRoll(52) < 0.52 ? 'urban' : 'rural');
    if (civCrisisReady(c, 'vol_injury')) pool.push(['vol_injury', randSec()]);
    if (civCrisisReady(c, 'daytime_employer')) pool.push(['daytime_employer', civRoll(53) < 0.6 ? 'urban' : 'rural']);
    if (civCrisisReady(c, 'equip_turf')) pool.push(['equip_turf', 'rural']);
    if (civCrisisReady(c, 'pol_lobby')) pool.push(['pol_lobby', civRoll(54) < 0.55 ? 'rural' : 'urban']);
    if (((u.specs && u.specs.ems) || (r.specs && r.specs.ems)) && civCrisisReady(c, 'phoenix_scope')) {
      const pSec =
        u.specs && u.specs.ems && r.specs && r.specs.ems
          ? civRoll(55) < 0.6
            ? 'urban'
            : 'rural'
          : u.specs && u.specs.ems
            ? 'urban'
            : 'rural';
      pool.push(['phoenix_scope', pSec]);
    }
    // 社區協力、好人好事、招募契機等資料驅動事件與行政議題同池輪動，降低危機比重
    const ev = civPickEvt(c, g);
    if (ev) pool.push([ev, randSec()], [ev, randSec()]);
    if (pool.length) {
      const [pickType, pickSec] = pool[Math.floor(civRoll(56) * pool.length)];
      civTriggerCrisis(pickType, pickSec);
    }
  }
}

// ===== 民力運用科科長建議與自動代理系統 =====
const CIV_CHIEF_MODES = [
  { k: 'off', ic: '✋', n: '手動管理', desc: '科長僅每日彙整雙板塊評估與建議，由局長親自決定與動支經費。' },
  {
    k: 'gen',
    ic: '🌱',
    n: '補世代斷層',
    desc: '優先處理鄉間／都市青壯年老化斷層，自動排程招募營、世代傳承典禮、鳳凰專訓與訓練基地。',
  },
  {
    k: 'train',
    ic: '🎯',
    n: '訓練優先',
    desc: '優先拉升專業度與「義消+」轉化率，自動排程基礎複訓、義消+認證、專責分科與個人面罩配發。',
  },
  {
    k: 'rel',
    ic: '🤝',
    n: '關係優先',
    desc: '優先穩固總隊向心力與議會／民間捐贈資源，自動安排幹部座談、感恩餐會、傳承表揚與企業勸募。',
  },
  {
    k: 'bal',
    ic: '⚖️',
    n: '均衡治理',
    desc: '由科長每日動態掃描最急迫缺口（防外洩 → 補關係 → 補世代 → 補訓練）並自動編排。',
  },
];

function civChiefSetMode(mode) {
  const c = civEnsure();
  if (!CIV_CHIEF_MODES.some((m) => m.k === mode)) return '無效的科長治理方向';
  c.chief.mode = mode;
  const def = CIV_CHIEF_MODES.find((m) => m.k === mode);
  msg = '民力運用科：科長治理大方向已設為「' + def.n + '」' + (mode === 'off' ? '（切回手動）' : '（每日自動代理）');
  return '';
}

function civChiefSetReserve(val) {
  const c = civEnsure();
  const n = Math.max(0, Number(val) || 0);
  c.chief.reserve = n;
  msg = '民力運用科：科長自動代理經費安全底線設為 ' + fmtMoney(n);
  return '';
}

function civChiefToggleCrisis() {
  const c = civEnsure();
  c.chief.autoCrisis = c.chief.autoCrisis ? 0 : 1;
  msg =
    '民力運用科：' +
    (c.chief.autoCrisis ? '已授權科長於自動模式下依大方向代批危機與機會事件' : '危機與機會事件改回由局長親自裁示');
  return '';
}

/** 科長即時評估雙板塊現況、推薦大方向與下一步最具體行動 */
function civChiefAdvise(modeOverride) {
  const c = civEnsure();
  const mu = civMetrics('urban');
  const mr = civMetrics('rural');
  const secs = [mr, mu]; // 偏鄉老化與人力吃緊常為優先痛點
  const mode = modeOverride || c.chief.mode || 'off';
  // 診斷最急迫風險與推薦方向
  let urgency = 'ok',
    recMode = 'bal',
    headline = '雙板塊運作平穩，建議視預算穩步精進專責訓練與世代接班。';
  const leakSec = secs.find((m) => m.info >= m.meta.leakThr - 3 && !m.pushMuted);
  const lowRelSec = secs.slice().sort((a, b) => a.rel - b.rel)[0];
  const lowYouthSec = secs.slice().sort((a, b) => a.youth - b.youth)[0];
  const lowProfSec = secs.slice().sort((a, b) => a.prof - b.prof)[0];
  if (leakSec) {
    urgency = leakSec.info >= leakSec.meta.leakThr ? 'danger' : 'warn';
    recMode = 'bal';
    headline =
      leakSec.meta.short +
      '板塊資訊度已達 ' +
      leakSec.info +
      '/' +
      leakSec.meta.leakThr +
      ' 逼近外洩紅線，建議立即辦理資安保密講習防範外洩風波。';
  } else if (lowRelSec.rel <= 42) {
    urgency = lowRelSec.rel <= 34 ? 'danger' : 'warn';
    recMode = 'rel';
    headline =
      lowRelSec.meta.short + '板塊總隊關係偏低（' + lowRelSec.rel + '），易引發幹部反彈與預算損失，建議優先維繫關係。';
  } else if (lowYouthSec.youth <= 38) {
    urgency = lowYouthSec.youth <= 31 ? 'danger' : 'warn';
    recMode = 'gen';
    headline =
      lowYouthSec.meta.short +
      '板塊青壯年僅 ' +
      lowYouthSec.youth +
      '%（義消+上限受壓縮至 ' +
      lowYouthSec.volpCap +
      '%），建議優先補世代斷層。';
  } else if (lowProfSec.prof < 58 || !mu.maskEquipped || !mr.maskEquipped) {
    urgency = lowProfSec.prof < 46 ? 'warn' : 'ok';
    recMode = 'train';
    headline =
      lowProfSec.meta.short + '板塊專業度 ' + lowProfSec.prof + '，建議優先投入訓練與專責分科拉升「義消+」實戰戰力。';
  } else if (lowRelSec.rel < 68) {
    recMode = 'rel';
    headline = '基本戰力與世代結構已穩，建議拉抬總隊關係至 65 以上以解鎖面罩贊助折抵與民間捐贈加成。';
  }

  const effMode = mode === 'off' ? recMode : mode;
  const cand = [];
  const addAct = (sec, k, score, reason) => {
    const def = CIV_ACT.find((x) => x.k === k);
    if (!def || civCdLeft(sec, k) > 0) return;
    const M = CIV_SEC_META[sec];
    cand.push({
      kind: 'act',
      sec,
      k,
      name: M.short + '・' + (sec === 'rural' && def.ruralN ? def.ruralN : def.n),
      cost: def.cost,
      score,
      reason,
    });
  };
  const addTr = (sec, k, score, reason) => {
    const def = CIV_TRAIN.find((x) => x.k === k);
    if (!def || civCdLeft(sec, k) > 0) return;
    const m = civMetrics(sec);
    if (def.once && m.maskEquipped) return;
    if (def.minProf && m.prof < def.minProf) return;
    if (def.spec && (m.specs[def.spec] || 0) >= (CIV_SPEC_MAX[def.spec] || 2)) return;
    const cost = def.k === 'mask_pkg' && m.maskDiscount ? Math.round(def.cost * 0.65) : def.cost;
    cand.push({
      kind: 'train',
      sec,
      k,
      name: m.meta.short + '・' + def.n,
      cost,
      score,
      reason,
    });
  };
  const addProj = (k, score, reason) => {
    const def = CIV_PROJ.find((x) => x.k === k);
    if (!def || (def.once && c.baseBuilt) || civCdLeft('all', k) > 0) return;
    cand.push({ kind: 'proj', k, name: '全市・' + def.n, cost: def.cost, score, reason });
  };

  // 安全防護（全模式共通）：外洩逼近紅線優先資安講習；關係過低先穩住關係避免反彈
  for (const m of secs) {
    const sec = m.meta.k;
    if (m.info >= m.meta.leakThr - 3 && !m.pushMuted)
      addAct(sec, 'infosec', 120 + (m.info - (m.meta.leakThr - 4)) * 5, '資訊度逼近外洩紅線，先做資安保密降溫');
    if (m.rel <= 38) addAct(sec, 'cadre_meet', 105 + (40 - m.rel), '總隊關係過低，避免觸發幹部反彈');
  }

  for (const m of secs) {
    const sec = m.meta.k;
    if (effMode === 'gen') {
      if (m.youth < 62) {
        if (m.rel >= 48) addAct(sec, 'youth_rec', 90 - m.youth * 0.7, '加速補足青壯年比例與義消+上限');
        addAct(sec, 'honor_pass', 82 - m.youth * 0.5 + (m.rel < 52 ? 14 : 0), '溫和推動世代交替並兼顧資深幹部關係');
      }
      if ((m.specs.ems || 0) < CIV_SPEC_MAX.ems)
        addTr(sec, 'spec_ems', 64 - m.youth * 0.3, '鳳凰救護專訓可吸引青壯年加入（青壯 +2%）');
      if (m.prof < 55) addTr(sec, 'basic', 40, '維持基層基本戰力');
    } else if (effMode === 'train') {
      if (!m.maskEquipped && m.prof >= 55)
        addTr(sec, 'mask_pkg', 92 + (m.maskDiscount ? 8 : 0), '已達面罩門檻，配發個人肺力閥大幅拉升義消+戰力');
      if (m.rel >= 48 && m.prof < 78) addTr(sec, 'volp_cert', 84 - m.prof * 0.4, '拉升專業度與義消+認證轉化率');
      if (m.prof < 65) addTr(sec, 'basic', 72 - m.prof * 0.4, '穩健提升專業度且不傷總隊關係');
      const sp = m.specProg || {};
      if ((m.specs.ems || 0) < CIV_SPEC_MAX.ems)
        addTr(
          sec,
          'spec_ems',
          74 - (m.specs.ems || 0) * 5 + (sp.ems || 0) * 0.08,
          '累積鳳凰救護專訓進度，穩步擴充 3 人 ALS 協勤量能',
        );
      if ((m.specs.resc || 0) < CIV_SPEC_MAX.resc && m.rel >= 48)
        addTr(
          sec,
          'spec_resc',
          73 - (m.specs.resc || 0) * 7 + (sp.resc || 0) * 0.08,
          '累積山域／水域／倒塌搜救專訓，編成搜救義消支援',
        );
      if ((m.specs.log || 0) < CIV_SPEC_MAX.log && m.info < m.meta.leakThr - 10)
        addTr(
          sec,
          'spec_log',
          70 - (m.specs.log || 0) * 7 + (sp.log || 0) * 0.08,
          '累積資通後勤專訓，擴充 ICS 幕僚名額與復原區回體效率',
        );
    } else if (effMode === 'rel') {
      if (m.rel < 78) addAct(sec, 'cadre_meet', 86 - m.rel * 0.5, '低成本穩定拉抬總隊關係度');
      if (m.rel < 74 && S.day - (c.lastLeakDay || -99) > 3)
        addAct(sec, 'banquet', 84 - m.rel * 0.45, '大幅拉升總隊與議會關係並開啟捐贈好感');
      if (m.rel < 72) addAct(sec, 'honor_pass', 76 - m.rel * 0.4, '兼顧關係、議會好感與世代傳承');
      if (m.rel >= 55) addAct(sec, 'donor_visit', 68 + (m.rel - 55) * 0.3, '善用高關係與地方人脈爭取民間捐贈');
    } else {
      // 均衡治理：優先防守老化與低專業短板，關係達標後不再過度重複慰勞，並輪動培育三大機能型義消
      const sp = m.specProg || {};
      if (m.youth < 50) {
        const yUrg = (sec === 'rural' && m.youth < 42 ? 8 : 0) + (m.youth < 36 ? 8 : 0);
        if (m.rel >= 48) addAct(sec, 'youth_rec', 90 - m.youth * 0.65 + yUrg, '優先補足老化板塊青壯年結構');
        addAct(sec, 'honor_pass', 82 - m.youth * 0.5 + yUrg * 0.6, '兼顧世代交替與總隊和諧');
      }
      if (m.rel < 62) addAct(sec, 'cadre_meet', 74 - m.rel * 0.55, '拉升關係至 65 解鎖贊助折抵');
      if (!m.maskEquipped && m.prof >= 55) addTr(sec, 'mask_pkg', 86, '配發個人面罩強化義消+實戰能力');
      if (m.prof < 64) addTr(sec, 'basic', 72 - m.prof * 0.42, '穩健補齊專業度短板');
      if (m.rel >= 50 && m.prof < 72) addTr(sec, 'volp_cert', 70 - m.prof * 0.32, '擴大義消+可用比例');
      if ((m.specs.ems || 0) < CIV_SPEC_MAX.ems)
        addTr(sec, 'spec_ems', 65 - (m.specs.ems || 0) * 5 + (sp.ems || 0) * 0.08, '累積培育鳳凰救護協勤');
      if ((m.specs.resc || 0) < CIV_SPEC_MAX.resc && m.rel >= 50)
        addTr(sec, 'spec_resc', 64 - (m.specs.resc || 0) * 7 + (sp.resc || 0) * 0.08, '累積編成山域／水域搜救義消');
      if ((m.specs.log || 0) < CIV_SPEC_MAX.log && m.info < m.meta.leakThr - 12)
        addTr(sec, 'spec_log', 61 - (m.specs.log || 0) * 7 + (sp.log || 0) * 0.08, '累積編成資通／後勤義消');
      if (m.rel >= 62 && m.youth >= 44 && m.prof >= 56) addAct(sec, 'donor_visit', 46, '維繫地方捐贈管道');
    }
  }
  if (!c.baseBuilt && (effMode === 'gen' || effMode === 'bal') && S.money >= 1600 + (c.chief.reserve || 0))
    addProj('base_build', effMode === 'gen' ? 95 : 88, '經費充裕，建置民力戰術基地永久減半自然老化');
  if ((effMode === 'train' || effMode === 'bal') && S.money >= 680 + (c.chief.reserve || 0) + 400)
    addProj('joint_ex', 70, '預算充裕，辦理跨區大型聯防演訓拉升全市戰力');

  cand.sort((a, b) => b.score - a.score || a.cost - b.cost);
  const res = c.chief.reserve || 0;
  // 自動模式挑選不跌破安全底線之最高分項；若皆超標則退回顯示最高分供參考
  const affordPick = cand.find((x) => S.money - x.cost >= res);
  const next = mode !== 'off' ? affordPick || cand[0] || null : cand[0] || null;
  return {
    urgency,
    headline,
    recMode,
    mode: effMode,
    next,
    canAfford: !!(next && S.money - next.cost >= (mode !== 'off' ? res : 0)),
  };
}

/** 執行科長目前建議的單一行動（auto=true 時嚴格遵守安全底線） */
function civChiefExec(auto) {
  const c = civEnsure();
  const adv = civChiefAdvise();
  const nx = adv.next;
  if (!nx) return auto ? '' : '目前無須執行的建議項目';
  const minLeft = auto ? c.chief.reserve || 0 : 0;
  if (S.money - nx.cost < minLeft) return auto ? '' : '經費不足（需 ' + fmtMoney(nx.cost) + '）';
  let err = '';
  if (nx.kind === 'act') err = civRunAct(nx.sec, nx.k);
  else if (nx.kind === 'train') err = civRunTrain(nx.sec, nx.k);
  else if (nx.kind === 'proj') err = civRunProj(nx.k);
  if (!err) {
    const tag = auto ? '科長自動執行：' : '已採納科長建議：';
    c.chief.last = 'D' + S.day + ' ' + tag + nx.name + '（' + fmtMoney(nx.cost) + '）';
    if (auto) civLogAdd('🧭 ' + tag + nx.name + '（' + nx.reason + '）', 'good');
  }
  return err;
}

/** 依治理大方向替待裁示危機／機會評選最適選項 */
function civChiefPickCrisisOpt(cr, mode) {
  const def = cr && CIV_CRISES[cr.type];
  if (!def || !def.opts || !def.opts.length) return null;
  const c = civEnsure();
  const res = c.chief.reserve || 0;
  const scoreOpt = (o) => {
    if (o.cost && S.money - o.cost < res) return -999;
    const fx = o.fx || {};
    let sc = o.tone === 'law' ? 6 : o.tone === 'mid' ? 4 : -6;
    if (mode === 'gen') sc += (fx.youth || 0) * 5 + (fx.rel || 0) * 1.2 + (fx.prof || 0) * 1;
    else if (mode === 'train') sc += (fx.prof || 0) * 4 + (fx.rel || 0) * 1 + (fx.med || 0) * 1.5;
    else if (mode === 'rel') sc += (fx.rel || 0) * 4 + (fx.pol || 0) * 3 + (fx.youth || 0) * 1.5;
    else
      sc += (fx.rel || 0) * 2 + (fx.prof || 0) * 2 + (fx.youth || 0) * 2.5 + (fx.med || 0) * 1.5 + (fx.pol || 0) * 1.5;
    if (fx.info && fx.info > 0) sc -= fx.info * 0.5;
    if (o.cost) sc -= o.cost * 0.015;
    return sc;
  };
  let best = null,
    bs = -1e9;
  for (const o of def.opts) {
    if (o.cost && S.money < o.cost) continue;
    const s = scoreOpt(o);
    if (s > bs) {
      bs = s;
      best = o;
    }
  }
  return bs > -500 ? best : null;
}

/** 每日結算時若已開啟科長自動代理：視設定代批事件並自動排程至多 1 項治理行動 */
function civChiefDaily() {
  const c = civEnsure();
  if (!c.chief || c.chief.mode === 'off') return;
  if (c.crisis && c.chief.autoCrisis) {
    const crTitle = (CIV_CRISES[c.crisis.type] && CIV_CRISES[c.crisis.type].title) || '民力事件';
    const pick = civChiefPickCrisisOpt(c.crisis, c.chief.mode);
    if (pick && !civDecideCrisis(pick.k)) {
      c.chief.last = 'D' + S.day + ' 科長代批「' + crTitle + '」→ ' + pick.t;
      civLogAdd('🧭 科長依大方向代批「' + crTitle + '」：' + pick.t, 'info');
    }
  }
  civChiefExec(true);
}

/** 待辦數量（提供局本部紅點與頂部待辦彙整） */
function civPending() {
  const c = S && S.civ;
  return c && c.crisis ? 1 : 0;
}
