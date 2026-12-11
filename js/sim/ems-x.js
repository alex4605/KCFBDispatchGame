// 緊急救護延伸系統：院際轉送、急診壓床（延遲交接）、救護人員心理負荷、TOR 終止急救
// - 院際轉送：一般／中度級醫院急診壅塞時把重症病人轉往重度級醫院，須 ALS 救護車隨車
// - 急診壓床：後送醫院急診越滿，救護車交接越久；EMOC 分流協調員可減半
// - 心理負荷：OHCA、死亡、大量傷病患與殉職累積壓力，壓力壓低士氣目標；心理支持方案與心理急救證照加速消退
'use strict';

/** 院際轉送案類（不進一般進線抽選池，由醫院依急診壅塞程度提出） */
KIND.ift = {
  n: '院際轉送',
  ch: '轉',
  t: 220,
  col: C.ems,
  lv: 0,
  carry: 1,
  z: 'none',
  quiet: 1,
  ift: 1,
  cls: '救護',
  base: [GB('ems', 1, 1)],
  dur: 10,
  pay: 1100,
  pen: 8,
  q: '病人目前的狀況和要轉去哪一家？',
  close: '收到，ALS 救護車前往，請備妥病歷、影像與轉診單。',
  dlg: [
    ['急診這邊有一位急性心肌梗塞要轉醫學中心做心導管', '已經給過抗血小板藥物，血壓還穩定'],
    ['病人疑似中風，需要轉到有血栓移除能力的醫院', '發作時間大約一個小時前'],
    ['我們急診滿床，重大外傷病人需要轉重度級醫院', '已經輸液兩袋，腹部超音波有積液'],
  ],
};
// 轉送病況：胸痛、中風、呼吸窘迫、上消化道出血、重大車禍
MCMAP.ift = [12, 13, 15, 17, 72];

/** 心理支持方案（人事室） */
const EMSX_PSY = {
  none: { n: '無', cost: 0, dec: 0, d: '僅靠個人調適' },
  cism: { n: '同儕支持（CISM）', cost: 15, dec: 3, d: '重大事件後同儕減壓座談' },
  pro: { n: '專業心理師', cost: 40, dec: 6, d: '特約心理師駐點與個別諮商' },
};
const EMSX_COORD_COST = 30; // EMOC 分流協調員每日人事費（萬元）

/** 確保延伸系統狀態 */
function emsXEnsure() {
  if (!S.emsX || typeof S.emsX !== 'object')
    S.emsX = { ift: 0, iftLog: [], coord: 0, offload: 0, offN: 0, stress: 10, psy: 'none', tor: 0 };
  const X = S.emsX;
  if (!Array.isArray(X.iftLog)) X.iftLog = [];
  if (!EMSX_PSY[X.psy]) X.psy = 'none';
  if (typeof X.stress !== 'number') X.stress = 10;
  return X;
}

/** 醫院座標（左上格） */
const emsXHospXY = (H) => (H && H.p ? H.p : [0, 0]);

/** EMOC 快照快取（每 5 秒模擬時間更新一次，避免每次交接重算） */
let EMSX_SNAP = /** @type {any} */ (null);
let EMSX_SNAP_T = -1;
function emsXSnap() {
  if (typeof emocSnapshot !== 'function') return null;
  if (!EMSX_SNAP || Math.abs(S.t - EMSX_SNAP_T) >= 5 || EMSX_SNAP_S !== S) {
    EMSX_SNAP = emocSnapshot();
    EMSX_SNAP_T = S.t;
    EMSX_SNAP_S = S;
  }
  return EMSX_SNAP;
}
let EMSX_SNAP_S = /** @type {any} */ (null);

/** 最近醫院索引 */
function emsXHospAt(x, y) {
  let bi = -1,
    bd = 1e9;
  for (let i = 0; i < HOSP.length; i++) {
    const p = emsXHospXY(HOSP[i]);
    const d = Math.abs(p[0] - x) + Math.abs(p[1] - y);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  }
  return bi;
}

/**
 * 到院交接等待秒數：基本 9 秒 × 車載交接倍率 × 急診壅塞倍率
 * 急診使用率超過 70% 起逐步加長，滿載最多 2.6 倍；危急個案遇急救室滿床再加 0.5 倍；分流協調員讓壅塞延誤減半
 */
function emsHandoverWait(u) {
  const base = 9 * (u.vstats ? u.vstats.handoverMult || 1 : 1);
  let f = 1;
  const snap = emsXSnap();
  const hi = HOSP.length ? emsXHospAt(Math.round(u.x), Math.round(u.y)) : -1;
  const h = snap && hi >= 0 ? snap.hospitals[hi] : null;
  if (h) {
    let extra = Math.max(0, Math.min(1, (h.edPct - 70) / 30)) * 1.6;
    const inc = u.inc != null ? S.inc.find((i) => i.id === u.inc) : null;
    if (inc && inc.pm && (inc.pm.als || inc.pm.ohca) && h.resusAvail === 0) extra += 0.5;
    const X = emsXEnsure();
    if (X.coord) extra *= 0.5;
    f += extra;
    if (extra > 0) {
      X.offload += base * extra;
      X.offN++;
    }
  }
  return Math.max(4, Math.round(base * f));
}

/** 院際轉送目的地：該案件指定的重度級醫院 */
function emsIftDest(u) {
  if (u.inc == null) return null;
  const inc = S.inc.find((i) => i.id === u.inc);
  if (!inc || inc.iftTo == null || !HOSP[inc.iftTo]) return null;
  return HOSP[inc.iftTo];
}

/** 每 tick：依一般／中度級醫院急診壅塞程度累積院際轉送需求 */
function emsXStep(dt) {
  if (!HOSP.length || typeof spawn !== 'function') return;
  const snap = emsXSnap();
  if (!snap) return;
  const X = emsXEnsure();
  // 各一般／中度級醫院各自累積轉出需求（急診越滿越快），先滿一件者提出
  if (!Array.isArray(X.iftA)) X.iftA = [];
  const dl = typeof DAY_LEN === 'number' ? DAY_LEN : 360;
  let from = -1;
  for (const h of snap.hospitals) {
    if (h.tier === 'heavy' || h.idx >= HOSP.length) continue;
    X.iftA[h.idx] = (X.iftA[h.idx] || 0) + (dt * (0.5 + Math.max(0, h.edPct - 60) / 40)) / dl;
    if (X.iftA[h.idx] >= 1 && from < 0) from = h.idx;
  }
  if (from < 0) return;
  X.iftA[from] -= 1;
  // 目的地：距離最近的重度級醫院
  const fpX = emsXHospXY(HOSP[from]);
  let to = -1,
    td = 1e9;
  for (const h of snap.hospitals) {
    if (h.tier !== 'heavy' || h.idx >= HOSP.length) continue;
    const p = emsXHospXY(HOSP[h.idx]);
    const d = Math.abs(p[0] - fpX[0]) + Math.abs(p[1] - fpX[1]);
    if (d < td) {
      td = d;
      to = h.idx;
    }
  }
  if (to < 0) return;
  const H = HOSP[from];
  const near = (x, y) =>
    x >= H.p[0] - 2 && x <= H.p[0] + (H.w || 1) + 1 && y >= H.p[1] - 2 && y <= H.p[1] + (H.h || 1) + 1;
  const inc = spawn({ k: 'ift', where: near, ov: { nm: '院際轉送：' + H.n + ' → ' + HOSP[to].n } });
  if (!inc) return;
  inc.iftFrom = from;
  inc.iftTo = to;
  inc.pm.als = 1;
  X.ift++;
  X.iftLog.push({ day: S.day, from: H.n, to: HOSP[to].n });
  if (X.iftLog.length > 20) X.iftLog.shift();
}

/** 心理負荷增減 */
function emsStress(v) {
  const X = emsXEnsure();
  X.stress = Math.max(0, Math.min(100, X.stress + v));
}

/** 結案時累積心理負荷 */
function emsStressOnClose(inc) {
  const Kd = KIND[inc.k];
  if (!Kd) return;
  let v = Kd.cls === '救護' ? 0.12 : 0.04; // 勤務量本身的累積
  if (inc.pm && inc.pm.ohca && !inc.pm.ohcaRosc) v += 1.2;
  if (inc.pm && inc.pm.dead) v += 0.8;
  if (Kd.big) v += 0.6;
  if (Kd.mci) v += 3;
  if (inc.k === 'terror' || inc.k === 'lonewolf') v += 4;
  if (/^(kidcar|balcony)$/.test(inc.k)) v += 1;
  if (v) emsStress(v);
}

/** 心理負荷對士氣目標的影響（人事室士氣計算） */
function emsStressMor() {
  const X = S.emsX;
  return X ? Math.max(0, X.stress - 30) * 0.4 : 0;
}

/** 每日：心理負荷消退、心理支持與分流協調員費用 */
function emsXDaily() {
  const X = emsXEnsure();
  const P = EMSX_PSY[X.psy];
  let cost = P.cost;
  if (X.coord) cost += EMSX_COORD_COST;
  if (cost > 0) {
    if (S.money >= cost) {
      S.money -= cost;
      if (typeof acctLog === 'function') {
        if (P.cost) acctLog('psy', -P.cost);
        if (X.coord) acctLog('emsTrain', -EMSX_COORD_COST);
      }
    } else {
      X.psy = 'none';
      X.coord = 0;
    }
  }
  const pfa = typeof certCityFrac === 'function' && certOpened('pfa') ? certCityFrac('pfa') : 0;
  emsStress(-(1 + EMSX_PSY[X.psy].dec + 4 * pfa));
  X.offDay = Math.round(X.offload);
  X.offload = 0;
  X.offN = 0;
}

/** 心理支持方案與分流協調員設定 */
function emsXSet(key, val) {
  const X = emsXEnsure();
  if (key === 'psy' && EMSX_PSY[val]) {
    X.psy = val;
    msg =
      '心理支持方案：' + EMSX_PSY[val].n + (EMSX_PSY[val].cost ? '（每日 ' + fmtMoney(EMSX_PSY[val].cost) + '）' : '');
  } else if (key === 'coord') {
    X.coord = X.coord ? 0 : 1;
    msg = X.coord
      ? 'EMOC 分流協調員上線（每日 ' + fmtMoney(EMSX_COORD_COST) + '）：急診壓床延誤減半'
      : 'EMOC 分流協調員撤除';
  }
}

/**
 * TOR 終止急救：OHCA 未達 ROSC 時檢查是否符合條件；符合時現場終止急救、免送醫，回傳 true
 * 條件：已核定 TOR、非創傷／溺水／兒童、全程不可電擊且未經電擊、現場有 EMT-P；執行機率依現場 ACLS 持證比例
 */
function emsTorCheck(inc, emsList, hasPio) {
  if (typeof emsProtoHas !== 'function' || !emsProtoHas('tor')) return false;
  if (/trauma|drown|mob|kayak|swift|dive|kid|birth|hypo|co$|overdose/.test(inc.k)) return false;
  if (inc.pm.ohcaShockable || (inc.pm.ohcaShocks || 0) > 0 || (hasPio && inc.pioAed)) return false;
  if (!emsList.some((u) => u.tp && !u.volEms)) return false;
  const f = typeof certCaseF === 'function' ? certCaseF('acls', emsList) : 1;
  if (rng() >= f) return false;
  inc.pm.tor = 1;
  inc.work = Math.max(inc.work || 0, inc.dur);
  emsXEnsure().tor++;
  emsStress(1);
  const cs = (emsList[0] && emsList[0].cs) || '現場';
  radio(
    inc,
    cs,
    '已完成高級救命術仍無 ROSC，符合 TOR 終止急救條件，經線上醫療指導醫師同意於現場終止急救，通報轄區派出所相驗並陪伴家屬。',
  );
  return true;
}
