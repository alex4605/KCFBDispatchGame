// 會計室帳務：所有經費收支依科目記帳（每日分科目小計，保留最近 15 日；另記累計總額）
// 呼叫端先自行增減 S.money，再呼叫 acctLog(科目, 金額)；收入為正、支出為負（萬元）
'use strict';
const ACCT_CAT = {
  budget: ['公務預算撥款', '收入'],
  bonus: ['戰術專案獎金', '收入'],
  ins: ['車損保險理賠', '收入'],
  sday: ['特殊日整備／災害準備金', '收支'],
  upkeep: ['指揮中心日維護', '支出'],
  veh: ['購車與改裝', '支出'],
  gear: ['裝備採購', '支出'],
  staff: ['增聘人力', '支出'],
  station: ['新設分隊', '支出'],
  fine: ['危險物品罰鍰', '收入'],
  prev: ['火災預防宣導', '支出'],
  civil: ['民力訓練與活動', '支出'],
  don: ['受贈車自籌補貼', '支出'],
  comp: ['因公傷亡賠償／撫卹', '支出'],
};
const ACCT_KEEP = 15;
function acctLog(cat, amt) {
  if (!amt) return;
  const A = S.acct || (S.acct = { days: [], tot: {} });
  let d = A.days[0];
  if (!d || d.day !== S.day) {
    d = { day: S.day, c: {} };
    A.days.unshift(d);
    if (A.days.length > ACCT_KEEP) A.days.length = ACCT_KEEP;
  }
  d.c[cat] = (d.c[cat] || 0) + amt;
  A.tot[cat] = (A.tot[cat] || 0) + amt;
}
// 指定日（或累計）的收入、支出合計
function acctSum(c) {
  let inc = 0,
    out = 0;
  for (const k in c) {
    if (c[k] > 0) inc += c[k];
    else out -= c[k];
  }
  return { inc, out, net: inc - out };
}
