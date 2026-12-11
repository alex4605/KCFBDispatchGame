// 民意輿情（整體參數 0～100）：市民對消防局的整體觀感，由日常勤務的具體表現累積
// - 每案：準時結案、受困救出、OHCA 救回加分；逾時、出包扣分（重大案件放大）
// - 每日：依前一日結案成功率趨近表現分數（成功率 90% → 50、95% → 65、100% → 80）；弊案曝光、救護國賠等醜聞直接扣分
// - 議會關係每日往民意值回歸（民意 70 → 議會關係慢慢升到 70）
'use strict';

const PUB_START = 60;

/** 確保民意狀態存在 */
function pubEnsure() {
  if (!S.pub || typeof S.pub !== 'object') S.pub = { v: PUB_START, d: 0, why: {}, hist: [] };
  const P = S.pub;
  if (typeof P.v !== 'number') P.v = PUB_START;
  if (!P.why || typeof P.why !== 'object') P.why = {};
  if (!Array.isArray(P.hist)) P.hist = [];
  return P;
}

/** 目前民意值 */
function pubGet() {
  return S.pub && typeof S.pub.v === 'number' ? S.pub.v : PUB_START;
}

/** 民意即時增減（當日累計原因供面板顯示） */
function pubAdd(d, why) {
  const P = pubEnsure();
  P.v = Math.max(0, Math.min(100, P.v + d));
  P.d += d;
  if (why) P.why[why] = (P.why[why] || 0) + d;
}

/** 案件結案／逾時對民意的影響 */
function pubOnCase(type, inc, pen) {
  if (!inc || inc.train) return;
  const Kd = KIND[inc.k];
  if (!Kd || inc.k === 'hoax') return;
  const amp = 1 + (Kd.lv || 0) * 0.5 + (Kd.big ? 1 : 0);
  if (type === 'timeout') {
    pubAdd(-(0.4 + (pen || 0) * 0.04) * amp, '案件逾時');
    return;
  }
  const pm = inc.pm || {};
  if (pm.ohcaRosc) pubAdd(0.3, 'OHCA 救回');
  else if ((pm.trap || 0) > 0) pubAdd(0.12 * amp, '受困救出');
  else if (Kd.lv && inc.max > 0 && (inc.left || 0) / inc.max >= 0.45) pubAdd(0.05 * amp, '重大案件迅速結案');
}

/** 民意等級文字 */
function pubLabel(v) {
  return v >= 80 ? '高度肯定' : v >= 65 ? '肯定' : v >= 45 ? '持平' : v >= 30 ? '不滿' : '強烈不滿';
}

/** 每日：依前一日結案成功率趨近表現分數，留下紀錄 */
function pubDaily() {
  const P = pubEnsure();
  const st = typeof statsEnsure === 'function' ? statsEnsure() : null;
  const row = st && st.days ? st.days.find((d) => d.day === S.day - 1) : null;
  const n = row ? row.ok + row.fail : 0;
  if (n > 0) {
    const perf = Math.max(0, Math.min(100, 50 + (row.ok / n - 0.9) * 300));
    const dv = (perf - P.v) * 0.12;
    P.v = Math.max(0, Math.min(100, P.v + dv));
    P.d += dv;
    P.why['結案成功率'] = (P.why['結案成功率'] || 0) + dv;
  }
  P.hist.push({ day: S.day - 1, v: Math.round(P.v * 10) / 10, d: Math.round(P.d * 10) / 10, why: P.why });
  if (P.hist.length > 30) P.hist.shift();
  P.d = 0;
  P.why = {};
}
