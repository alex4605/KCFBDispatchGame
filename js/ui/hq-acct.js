// 局本部 · 會計室：公務預算試算、每日收支帳（分科目）、累計收支、預算撥入與保險理賠紀錄
'use strict';
function hqAcctHTML() {
  const nextB =
    typeof econDailyBudget === 'function'
      ? econDailyBudget(S.day + 1, S.rep, S.nst)
      : { base: 320, stBonus: 0, repFac: 1, gross: 320, upkeep: 0, net: 320 };
  const A = S.acct || { days: [], tot: {} },
    crashes = S.crashLog || [],
    blogs = S.budgetLog || [];
  const mny = (v) =>
    '<span class="mono" style="color:' +
    (v > 0 ? 'var(--grn)' : v < 0 ? 'var(--red)' : 'var(--fg3)') +
    '">' +
    (v > 0 ? '+' : '') +
    fmtMoney(v) +
    '</span>';
  let h =
    '<div class="sec-box">' +
    '<div class="sec-h"><b>現有經費</b><span class="mono" style="color:var(--amb);font-size:14px">' +
    fmtMoney(S.money) +
    '</span></div>' +
    '<div class="sec-h" style="margin-top:4px"><b>明日預估公務預算</b><span class="mono" style="color:var(--grn);font-size:14px">+' +
    fmtMoney(nextB.net) +
    '</span></div>' +
    '<div class="kv" style="margin:5px 0 4px">' +
    '<div><b>基本額度（第 ' +
    (S.day + 1) +
    ' 日）</b>' +
    fmtMoney(nextB.base) +
    (nextB.stBonus ? ' +分隊 ' + fmtMoney(nextB.stBonus) : '') +
    '</div>' +
    '<div><b>評鑑係數（評鑑 ' +
    Math.round(S.rep) +
    '）</b>×' +
    nextB.repFac.toFixed(2) +
    '</div>' +
    '<div><b>議會審議係數（議會關係 ' +
    Math.round(S.hz && S.hz.rel ? S.hz.rel.pol : 50) +
    '）</b>×' +
    (nextB.polFac || 1).toFixed(2) +
    '</div>' +
    '<div><b>民力關係係數（總隊 ' +
    (typeof civGlobalMetrics === 'function' ? civGlobalMetrics().rel : 50) +
    '）</b><span style="color:' +
    ((nextB.civFac || 1) > 1 ? 'var(--grn)' : (nextB.civFac || 1) < 1 ? 'var(--red)' : 'var(--fg)') +
    '">×' +
    (nextB.civFac || 1).toFixed(2) +
    '</span> → ' +
    fmtMoney(nextB.gross) +
    (nextB.capped ? ' <span class="sub">（達市府上限）</span>' : '') +
    '</div>' +
    '<div><b>指揮中心日維護</b>' +
    (nextB.upkeep ? '-' + fmtMoney(nextB.upkeep) : '0萬') +
    '</div>' +
    '<div><b>跨縣市互助信用</b>' +
    (S.maCredit || 0) +
    ' 點' +
    (S.maCredit ? '（鄰縣支援免扣）' : '') +
    '</div>' +
    '</div>' +
    '<div class="sub">日常案件與公務計入評鑑，評鑑越高每日預算越多；市政府每日公務預算基本額度上限 ' +
    fmtMoney(ECON.dailyBaseCap) +
    '、總撥款上限 ' +
    fmtMoney(ECON.dailyBudgetCap) +
    '，親自指揮戰術案件另核發專案獎金。</div>' +
    '</div>';
  // 每日收支（最近 7 日，分科目）
  h +=
    '<div class="shopg">每日收支帳 <span class="sub">（最近 ' +
    Math.min(7, A.days.length) +
    ' 日；收入綠、支出紅）</span></div>';
  if (!A.days.length)
    h += '<div class="sub" style="padding:6px 8px">尚無收支紀錄：每日結算撥入預算、採購或核發獎金後會開始記帳。</div>';
  else {
    h += '<div class="sec-log">';
    for (const d of A.days.slice(0, 7)) {
      const t = acctSum(d.c);
      h +=
        '<div class="sec-lr"><span><b>第 ' +
        d.day +
        ' 日</b> <span class="sub">收入 ' +
        fmtMoney(t.inc) +
        ' · 支出 ' +
        fmtMoney(t.out) +
        '</span></span>' +
        mny(t.net) +
        '</div>';
      h +=
        '<div class="acct-cats">' +
        Object.keys(d.c)
          .sort((a, b) => Math.abs(d.c[b]) - Math.abs(d.c[a]))
          .map((k) => '<span>' + esc((ACCT_CAT[k] || [k])[0]) + ' ' + mny(d.c[k]) + '</span>')
          .join('') +
        '</div>';
    }
    h += '</div>';
  }
  // 累計收支（依科目）
  const ks = Object.keys(A.tot);
  if (ks.length) {
    const t = acctSum(A.tot);
    h +=
      '<div class="shopg">累計收支（依科目） <span class="sub">收入 ' +
      fmtMoney(t.inc) +
      ' · 支出 ' +
      fmtMoney(t.out) +
      '</span></div><div class="kv">';
    for (const k of ks.sort((a, b) => Math.abs(A.tot[b]) - Math.abs(A.tot[a])))
      h += '<div><b>' + esc((ACCT_CAT[k] || [k])[0]) + '</b>' + mny(A.tot[k]) + '</div>';
    h += '</div>';
  }
  if (blogs.length) {
    h += '<div class="shopg">每日公務預算撥入紀錄</div><div class="sec-log">';
    for (const b of blogs.slice(0, 7)) {
      const cf = b.civFac != null ? b.civFac : 1;
      h +=
        '<div class="sec-lr"><span>第 ' +
        b.day +
        ' 日 · 評鑑 ' +
        b.rep +
        '（×' +
        b.repFac.toFixed(2) +
        '）' +
        ' · 民力 <b style="color:' +
        (cf > 1 ? 'var(--grn)' : cf < 1 ? 'var(--red)' : 'var(--fg2)') +
        '">×' +
        cf.toFixed(2) +
        '</b>' +
        (b.capped ? ' · <span class="sub">達上限</span>' : '') +
        (b.upkeep ? ' · 扣維護 ' + fmtMoney(b.upkeep) : '') +
        '</span>' +
        '<span class="mono" style="color:var(--grn)">+' +
        fmtMoney(b.net) +
        '</span></div>';
    }
    h += '</div>';
  }
  if (crashes.length) {
    h += '<div class="shopg">車輛出勤事故與保險理賠紀錄</div><div class="sec-log">';
    for (const c of crashes.slice(0, 8)) {
      h +=
        '<div class="sec-lr"><span>第 ' +
        c.day +
        ' 日 · <b style="color:' +
        (c.severe ? 'var(--red)' : 'var(--amb)') +
        '">' +
        esc(c.cs) +
        '</b>（' +
        (c.severe ? '事故報廢' : '報停大修') +
        '）<span class="sub">｜' +
        esc(c.tier) +
        '</span></span>' +
        '<span class="mono" style="color:' +
        (c.comp > 0 ? 'var(--grn)' : 'var(--fg3)') +
        '">' +
        (c.comp > 0 ? '+' + fmtMoney(c.comp) : '0萬') +
        '</span></div>';
    }
    h += '</div>';
  }
  return h;
}
