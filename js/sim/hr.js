// 人事系統：分隊編制員額、現員、勤休制度（輪休模式 × 勤中作息）、士氣、超勤加班費、召回與新進人員訓練
// 基本薪資由市府人事預算支應（不從局內經費扣），局內經費只負擔超勤加班費、召回加班與新進訓練。
// 本模組不呼叫 rng()：請假、離職皆以確定性比例與小數累積計算，維持固定種子可重現。
'use strict';

/** 各車種出勤佔用人數（救護車依 ALS／BLS 編組另計） */
const HR_SEATS = {
  11: 4,
  16: 3,
  21: 2,
  31: 2,
  41: 2,
  43: 2,
  51: 3,
  57: 3,
  61: 2,
  71: 4,
  75: 2,
  99: 3,
  艇: 2,
  履: 1,
  警: 2,
  機: 3,
  搜: 6,
  指: 3,
};
/** 輪休模式：當班比例 */
const HR_ROT = {
  d1: { n: '勤一休一', r: 1 / 2, d: '上一天班休一天，當班人力約一半；負擔較輕' },
  d2: { n: '勤二休一', r: 2 / 3, d: '上兩天班休一天，當班人力約三分之二；超勤時數與疲勞大增' },
};
/** 勤中作息：24 小時勤務日內的勤務／休息時數 */
const HR_REST = {
  4: { n: '20/4', d: '勤務 20 小時、休息 4 小時：隨時可出勤人力最多，但疲勞最重、超勤費最高' },
  6: { n: '18/6', d: '勤務 18 小時、休息 6 小時' },
  8: { n: '16/8', d: '勤務 16 小時、休息 8 小時：休息中人員出勤需喚醒著裝，疲勞最輕' },
};
/** 超勤加班費政策 */
const HR_OT = {
  full: { n: '全額給付', pay: 1, mor: 5, leave: 0, d: '依實際超勤時數全額發給，士氣 +5' },
  cap: { n: '設定上限', pay: 0.6, mor: -8, leave: 0, d: '超過上限時數不給付，省 40% 經費但士氣 -8' },
  comp: { n: '改發補休', pay: 0, mor: -2, leave: 0.06, d: '不發加班費改給補休：零經費，但請假人數 +6%' },
};
const HR_OT_RATE = 0.04; // 超勤每人每小時（萬元）
const HR_DELAY_WAKE = 2; // 動用勤中休息人員：喚醒著裝延遲（秒）
const HR_DELAY_RECALL = 12; // 召回休假人員：返隊延遲（秒）
const HR_RECALL_K = 0.5; // 休假人員最多可召回比例
const HR_AUTH_K = 2.2; // 編制：分隊車輛座位數 × 2.2（兩班輪替＋請假預備）
const HR_TRAIN_DAYS = 4; // 新進人員消防學校受訓天數
const HR_HIRE_COST = 6; // 每名新進人員訓練費（萬元）

/** @type {number[] | null} 各分隊出勤中佔用人數快取（每 tick 與每次編組變動時重算） */
let HR_DEP = null;

/** 是否計入本市分隊人力（跨縣市支援、訓練、臨時、義消車輛不計） */
function hrCounted(u) {
  return !!u && !u.ma && !u.temp && !u.trainee && !u.vol && !u.gone && typeof u.si === 'number' && u.si >= 0;
}

/** 出勤所需人數：救護車依編組模式（ALS 三人、大傷巴士多一人），其餘依車種 */
function hrNeed(u, als) {
  if (typeof isAmb === 'function' && isAmb(u)) return (als ? 3 : 2) + (u.code === '95' ? 1 : 0);
  return HR_SEATS[u.code] || 2;
}

/** 出勤中車輛實際佔用人數 */
function hrSeatsOf(u) {
  if (!u.crew) return 0;
  if (typeof isAmb === 'function' && isAmb(u)) return Math.max(0, u.crew - (u.volEms ? 1 : 0));
  return HR_SEATS[u.code] || 2;
}

/** 分隊車輛滿編座位數（開局與新設分隊推算編制用） */
function hrStationSeats(si) {
  let n = 0;
  for (const u of S.units) if (hrCounted(u) && u.si === si) n += hrNeed(u, false);
  return n;
}

/** 確保人事狀態存在；舊存檔或新設分隊自動依車隊推算編制並補滿 */
function hrEnsure() {
  if (!S.hr || typeof S.hr !== 'object') {
    S.hr = { rot: 'd1', rest: 8, ot: 'full', morale: 70, st: [], pipe: [], attrAcc: 0, recallH: 0, short: 0, log: [] };
  }
  const H = S.hr;
  if (!Array.isArray(H.st)) H.st = [];
  if (!Array.isArray(H.pipe)) H.pipe = [];
  if (!Array.isArray(H.log)) H.log = [];
  for (let si = 0; si < S.nst; si++) {
    if (H.st[si]) continue;
    const auth = Math.max(6, Math.ceil(hrStationSeats(si) * HR_AUTH_K));
    H.st[si] = { auth, staff: auth };
  }
  return H;
}

/** 新設分隊：依配屬車輛核定編制，先到位六成，其餘由消防學校結訓分發 */
function hrOnNewStation(si) {
  const H = hrEnsure();
  const auth = Math.max(6, Math.ceil(hrStationSeats(si) * HR_AUTH_K));
  H.st[si] = { auth, staff: Math.ceil(auth * 0.6) };
}

/** 請假比例：基本 4%，士氣低於 60 每點 +0.4%，補休政策 +6% */
function hrLeaveFrac() {
  const H = hrEnsure();
  const ot = HR_OT[H.ot] || HR_OT.full;
  return 0.04 + Math.max(0, 60 - H.morale) * 0.004 + ot.leave;
}

/** 分隊當班狀態：當班人數、清醒可立即出勤人數、可召回人數 */
function hrShift(si) {
  const H = hrEnsure();
  const s = H.st[si] || { auth: 0, staff: 0 };
  const rot = HR_ROT[H.rot] || HR_ROT.d1;
  const shift = Math.floor(s.staff * rot.r);
  const on = Math.max(0, Math.floor(shift * (1 - hrLeaveFrac())));
  const awake = Math.floor((on * (24 - H.rest)) / 24);
  const recallCap = Math.floor((s.staff - shift) * HR_RECALL_K);
  return { on, awake, recallCap, staff: s.staff, auth: s.auth };
}

/** 各分隊出勤中佔用人數 */
function hrDeployed(si) {
  if (!HR_DEP || HR_DEP.length !== S.nst) {
    HR_DEP = new Array(S.nst).fill(0);
    for (const u of S.units) if (hrCounted(u) && u.si < S.nst) HR_DEP[u.si] += hrSeatsOf(u);
  }
  return HR_DEP[si] || 0;
}

/** 編組變動後清除快取 */
function hrDirty() {
  HR_DEP = null;
}

/**
 * 出勤人力判定：tier 0 清醒人員立即出動、1 喚醒休息人員、2 召回休假人員、ok=false 為人力不足
 * @returns {{ ok: boolean, delay: number, tier: number }}
 */
function hrCheck(u, als) {
  if (!hrCounted(u)) return { ok: true, delay: 0, tier: 0 };
  const sh = hrShift(u.si);
  const need = hrDeployed(u.si) + hrNeed(u, als);
  if (need <= sh.awake) return { ok: true, delay: 0, tier: 0 };
  if (need <= sh.on) return { ok: true, delay: HR_DELAY_WAKE, tier: 1 };
  if (need <= sh.on + sh.recallCap) return { ok: true, delay: HR_DELAY_RECALL, tier: 2 };
  return { ok: false, delay: 0, tier: 3 };
}

/** 每週實際勤務時數（扣除勤中休息） */
function hrWeekHours() {
  const H = hrEnsure();
  const rot = HR_ROT[H.rot] || HR_ROT.d1;
  return (168 * rot.r * (24 - H.rest)) / 24;
}

/** 每人每日超勤時數（每週法定 40 小時以外） */
function hrOtPerDay() {
  return Math.max(0, hrWeekHours() - 40) / 7;
}

/** 每 tick：累計召回人員的加班時數 */
function hrStep(dt) {
  hrDirty();
  const H = hrEnsure();
  let extra = 0;
  for (let si = 0; si < S.nst; si++) {
    const over = hrDeployed(si) - hrShift(si).on;
    if (over > 0) extra += over;
  }
  if (extra > 0) H.recallH += (extra * dt * 24) / (typeof DAY_LEN === 'number' ? DAY_LEN : 360);
}

/** 士氣即時增減（事件用） */
function hrMorale(delta) {
  const H = hrEnsure();
  H.morale = Math.max(0, Math.min(100, Math.round((H.morale + delta) * 10) / 10));
}

/** 全市員額統計 */
function hrTotals() {
  const H = hrEnsure();
  let auth = 0,
    staff = 0,
    on = 0;
  for (let si = 0; si < S.nst; si++) {
    const s = H.st[si];
    if (!s) continue;
    auth += s.auth;
    staff += s.staff;
    on += hrShift(si).on;
  }
  let pipe = 0;
  for (const p of H.pipe) pipe += p.n;
  return { auth, staff, on, pipe };
}

/** 士氣趨近目標與組成（供 UI 顯示） */
function hrMoraleTarget() {
  const H = hrEnsure();
  const T = hrTotals();
  const ot = HR_OT[H.ot] || HR_OT.full;
  const fat = Math.max(0, hrWeekHours() - 50) * 0.6;
  const fill = T.auth ? T.staff / T.auth : 1;
  const under = fill < 0.9 ? (0.9 - fill) * 60 : 0;
  const recall = T.staff ? Math.min(15, (H.recallH / T.staff) * 8) : 0;
  const short = H.short ? 8 : 0;
  const parts = { base: 70, fat: -fat, pay: ot.mor, under: -under, recall: -recall, short: -short };
  const t = 70 - fat + ot.mor - under - recall - short;
  return { t: Math.max(5, Math.min(95, Math.round(t))), parts };
}

/** 每日：發放超勤加班費、士氣趨近、離職、新進人員分發與招募 */
function hrDaily() {
  const H = hrEnsure();
  const T = hrTotals();
  const ot = HR_OT[H.ot] || HR_OT.full;
  // 超勤加班費：制度內超勤＋召回加班
  const hours = T.staff * hrOtPerDay() + H.recallH;
  const cost = Math.round(hours * HR_OT_RATE * ot.pay);
  let paid = cost;
  H.short = 0;
  if (cost > 0) {
    if (S.money < cost) {
      paid = Math.max(0, Math.floor(S.money));
      H.short = 1;
    }
    S.money -= paid;
    if (paid && typeof acctLog === 'function') acctLog('ot', -paid);
  }
  // 士氣
  const tg = hrMoraleTarget().t;
  H.morale = Math.round((H.morale + (tg - H.morale) * 0.25) * 10) / 10;
  // 離職：士氣低於 50 時按比例累積
  let quit = 0;
  if (H.morale < 50) {
    H.attrAcc += T.staff * (50 - H.morale) * 0.0006;
    while (H.attrAcc >= 1) {
      let bi = -1,
        br = -1;
      for (let si = 0; si < S.nst; si++) {
        const s = H.st[si];
        if (!s || s.staff <= 2) continue;
        const r = s.staff / Math.max(1, s.auth);
        if (r > br) {
          br = r;
          bi = si;
        }
      }
      if (bi < 0) break;
      H.st[bi].staff--;
      if (S.tp && S.tp[bi] > H.st[bi].staff) S.tp[bi] = H.st[bi].staff;
      H.attrAcc -= 1;
      quit++;
    }
  }
  // 結訓分發
  let arrived = 0;
  H.pipe = H.pipe.filter((p) => {
    if (p.day > S.day) return true;
    const s = H.st[p.si];
    if (s) {
      s.staff = Math.min(s.auth, s.staff + p.n);
      arrived += p.n;
    }
    return false;
  });
  // 編制隨車輛核增（之後由議會審議員額取代）
  for (let si = 0; si < S.nst; si++) {
    const s = H.st[si];
    if (!s) continue;
    const want = Math.max(6, Math.ceil(hrStationSeats(si) * HR_AUTH_K));
    if (want > s.auth) s.auth = want;
  }
  // 招募：補足編制缺額（每日梯次上限依分隊數）
  let quota = Math.max(2, Math.ceil(S.nst * 0.3));
  let hired = 0;
  for (let si = 0; si < S.nst && quota > 0; si++) {
    const s = H.st[si];
    if (!s) continue;
    let inPipe = 0;
    for (const p of H.pipe) if (p.si === si) inPipe += p.n;
    const vac = s.auth - s.staff - inPipe;
    if (vac <= 0) continue;
    const n = Math.min(vac, quota);
    const c = n * HR_HIRE_COST;
    if (S.money < c) break;
    S.money -= c;
    if (typeof acctLog === 'function') acctLog('hire', -c);
    H.pipe.push({ si, n, day: S.day + HR_TRAIN_DAYS });
    quota -= n;
    hired += n;
  }
  H.log.unshift({ day: S.day, ot: paid, short: H.short, morale: H.morale, quit, arrived, hired });
  if (H.log.length > 10) H.log.length = 10;
  H.recallH = 0;
  if (H.short) msg = '⚠ 經費不足，超勤加班費僅發放 ' + fmtMoney(paid) + '（應發 ' + fmtMoney(cost) + '），基層士氣下滑';
}

/** 設定勤休制度與超勤政策 */
function hrSetPolicy(key, val) {
  const H = hrEnsure();
  if (key === 'rot' && HR_ROT[val]) H.rot = val;
  else if (key === 'rest' && HR_REST[val]) H.rest = Number(val);
  else if (key === 'ot' && HR_OT[val]) H.ot = val;
  else return;
  hrDirty();
  msg =
    '勤休制度調整為「' +
    HR_ROT[H.rot].n +
    ' · ' +
    HR_REST[H.rest].n +
    ' · 超勤' +
    HR_OT[H.ot].n +
    '」，預估每日超勤費 ' +
    fmtMoney(Math.round(hrTotals().staff * hrOtPerDay() * HR_OT_RATE * HR_OT[H.ot].pay));
}

/** 士氣對作業速度的影響（士氣 70 為基準，±0.2%／點） */
function hrWorkMult() {
  if (!S.hr) return 1;
  return 1 + (S.hr.morale - 70) * 0.002;
}

/** 士氣低落時救護給藥失誤率倍率 */
function hrErrMult() {
  if (!S.hr) return 1;
  return 1 + Math.max(0, 50 - S.hr.morale) / 50;
}

/** 疲勞與士氣對出勤車禍風險的倍率 */
function hrCrashMult() {
  if (!S.hr) return 1;
  return 1 + Math.max(0, 50 - S.hr.morale) / 100 + (hrWeekHours() > 70 ? 0.15 : 0);
}
