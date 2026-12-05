// 局本部 · 火災預防科：危險物品管理（hqHazHTML）與火災調查（hqFiHTML）兩個子頁
'use strict';
let prevSub = 'haz';
// 待局長處理的事項（兩難裁示＋待選宣導）
function prevPending() {
  return ((S.hz && S.hz.dlg) || []).length + ((S.fi && S.fi.cases) || []).filter((c) => c.st === 'act').length;
}
function hqPrevHTML() {
  const nd = ((S.hz && S.hz.dlg) || []).length,
    F = S.fi,
    na = F ? F.cases.filter((c) => c.st === 'act').length : 0,
    no = F ? F.cases.filter((c) => c.st === 'open').length : 0;
  const b = (k, t, n) =>
    '<button data-prevsub="' +
    k +
    '"' +
    (prevSub === k ? ' class="on"' : '') +
    '>' +
    t +
    (n ? ' <span class="hqbdg">' + n + '</span>' : '') +
    '</button>';
  return (
    '<div class="prev-sub">' +
    b('haz', '⚗ 危險物品管理', nd) +
    b('fi', '🔍 火災調查', na + no) +
    '</div>' +
    prevRelHTML() +
    (prevSub === 'fi' ? hqFiHTML() : hqHazHTML())
  );
}
// 長期關係：議會關係／媒體信任兩條量表，與目前生效的後果；以及可能被翻出的舊案
function prevRelHTML() {
  const H = S.hz;
  if (!H || !H.rel) return '';
  const r = H.rel;
  const col = (v) => (v >= 60 ? 'var(--grn)' : v >= 35 ? 'var(--amb)' : 'var(--red)');
  const bar = (k, v, eff) =>
    '<div class="rel-row"><b>' +
    HAZ_REL_N[k] +
    '</b><span class="rel-bar"><i style="width:' +
    v +
    '%;background:' +
    col(v) +
    '"></i></span>' +
    '<span class="mono" style="color:' +
    col(v) +
    '">' +
    v +
    '</span></div><div class="sub rel-eff">' +
    eff +
    '</div>';
  const pe = r.pol < 30 ? '議會質詢刪預算（每日 15%） · ' : r.pol >= 75 ? '議員爭取補助（每日 8%） · ' : '';
  const lp = Math.round(hazLobbyP() * 100);
  const me = r.med < 30 ? '負面專題（每日 10%） · ' : r.med >= 75 ? '正面報導（每日 8%） · ' : '';
  const oldP = Math.round((0.02 + ((100 - r.med) / 100) * 0.05) * 100 * 10) / 10;
  let h =
    '<div class="sec-box rel-box">' +
    bar('pol', r.pol, pe + '重罰時被關說機率 ' + lp + '%') +
    bar('med', r.med, me + '曝光追究 ×' + hazMedK().toFixed(2) + ' · 宣導成效 ×' + hazMedFx().toFixed(2));
  const old = H.old || [];
  if (old.length)
    h +=
      '<div class="sub" style="margin-top:4px">⚠ 可能被媒體翻出的舊案（每案每日約 ' +
      oldP +
      '%，' +
      HAZ_OLD_D +
      ' 日後淡出）：' +
      old.map((o) => esc(o.n) + '「' + HAZ_OLD_T[o.t].n + '」第 ' + o.day + ' 日').join('、') +
      '</div>';
  return h + '<div class="sub" style="margin-top:2px">關係每日向 50 緩慢回歸；裁示選項會標明對關係的影響</div></div>';
}
function hqHazHTML() {
  const H = hazEnsure();
  if (!H) return '<div class="sub">地圖生成中…</div>';
  const avg = H.sites.reduce((a, s) => a + s.comp, 0) / (H.sites.length || 1),
    run = hazRun();
  const pct = (v) => Math.round(v * 100) + '%',
    col = (v) => (v >= 0.7 ? 'var(--grn)' : v >= 0.45 ? 'var(--amb)' : 'var(--red)');
  const ks = [...new Set(Object.values(HAZ_T).flatMap((T) => T.k))];
  const mult = ks.reduce((a, k) => a + hazKindMult(k), 0) / ks.length;
  const pv = S.units.filter((u) => u.code === '警' && !u.temp),
    pvIdle = pv.filter((u) => u.st === 'idle').length;
  let h = '';
  // 待裁示的兩難事項
  for (const g of H.dlg) {
    const s = hazSite(g.site),
      D = HAZ_DLG[g.t];
    if (!s) continue;
    h +=
      '<div class="sec-box hz-dlg"><div class="sec-h"><b>' +
      D.ic +
      ' ' +
      D.n +
      '：' +
      esc(s.n) +
      '</b><span class="sub">第 ' +
      (g.day + HAZ_DLG_D) +
      ' 日前未裁示即依法處理</span></div>' +
      '<div style="margin:4px 0 6px">' +
      esc(g.txt) +
      '</div><div class="hz-opts">' +
      D.opt
        .map(
          (o) =>
            '<button data-hzdlg="' +
            g.id +
            ':' +
            o[0] +
            '"' +
            (o[0] === 'law' ? ' class="on"' : '') +
            '><b>' +
            o[1] +
            '</b><br><span class="sub">' +
            o[2] +
            '</span></button>',
        )
        .join('') +
      '</div></div>';
  }
  h +=
    '<div class="sec-box">' +
    '<div class="sec-h"><b>列管場所平均合規率</b><span class="mono" style="color:' +
    col(avg) +
    ';font-size:14px">' +
    pct(avg) +
    '</span></div>' +
    '<div class="kv" style="margin:5px 0 4px">' +
    '<div><b>列管場所</b>' +
    H.sites.length +
    ' 處</div>' +
    '<div><b>檢查中</b>' +
    run +
    ' / ' +
    HAZ_MAXRUN +
    ' 件</div>' +
    '<div><b>今日已排檢查</b>' +
    (H.q.day === S.day ? H.q.n : 0) +
    ' / ' +
    HAZ_DAYQ +
    ' 件</div>' +
    '<div><b>待複查</b>' +
    H.sites.filter((s) => s.re).length +
    ' 處</div>' +
    '<div><b>累計罰鍰</b>' +
    fmtMoney(H.fineTot) +
    '</div>' +
    '<div><b>警備車</b>' +
    pv.length +
    ' 輛（待命 ' +
    pvIdle +
    '）</div>' +
    '<div><b>列管案類發生率</b><span style="color:' +
    (mult <= 1 ? 'var(--grn)' : 'var(--red)') +
    '">×' +
    mult.toFixed(2) +
    '</span></div>' +
    '<div><b>合規率每日下滑</b>' +
    (HAZ_DECAY * 100).toFixed(1) +
    '%</div>' +
    '</div>' +
    '<div class="sub">安全檢查由火災預防科自動排程：待複查、合規偏低與超過 ' +
    HAZ_CYCLE +
    ' 日未檢查的場所優先，派各分隊待命的警備車以公務執行（無警備車時由指揮車執行）；違規依消防法自動裁處罰鍰並限期 ' +
    HAZ_RE_D +
    ' 日改善。遇民代關說、業者寬限、送禮、訴願、民眾檢舉或媒體追問違規名單時，由局長裁示（' +
    HAZ_DLG_D +
    ' 日內未裁示即依法處理）。合規率越高，加油站、化工廠、氣爆、液氨與粉塵爆炸等案件越少發生；近 ' +
    HAZ_FRESH_D +
    ' 日內檢查合格的場所出事時，已掌握危險物品資料（戰術畫面免化物辨識、處置較快）。</div>' +
    '</div>';
  for (const t of Object.keys(HAZ_T)) {
    const T = HAZ_T[t],
      ss = H.sites.filter((s) => s.t === t);
    if (!ss.length) continue;
    h +=
      '<div class="shopg">' +
      T.ic +
      ' ' +
      T.n +
      ' <span class="sub">影響：' +
      T.k.map((k) => (KIND[k] ? KIND[k].n : k)).join('、') +
      '</span></div><div class="sec-log">';
    for (const s of ss) {
      const busy = S.duties.find((d) => d.haz === s.id),
        bu = busy && S.units.find((u) => u.id === busy.unit),
        dl = H.dlg.some((g) => g.site === s.id);
      const tag = (c, t) => '<span class="tag" style="background:' + c + '">' + t + '</span>';
      const st =
        (busy ? tag('var(--blu)', '檢查中' + (bu ? '・' + esc(bu.cs) : '')) : '') +
        (dl ? tag('var(--amb)', '待裁示') : '') +
        (s.shut ? tag('var(--fg3)', '停工改善・至第 ' + s.shut + ' 日') : '') +
        (s.grace ? tag('var(--amb)', '寬限中') : s.re ? tag('var(--red)', '待複查・第 ' + s.re + ' 日前') : '') +
        (s.lob ? tag('#7c3aed', '曾遭關說免罰') : '');
      const due = !busy && !dl && hazDue(s);
      const btn =
        '<span class="sub">' + (busy ? '' : due ? '已排入檢查' : s.last === S.day ? '今日已檢查' : '') + '</span>';
      h +=
        '<div class="sec-lr hz-row"><span><b>' +
        esc(s.n) +
        '</b> ' +
        st +
        '<br><span class="sub">' +
        (s.last ? '上次檢查 第 ' + s.last + ' 日' : '尚未檢查') +
        ' · 檢查 ' +
        s.nInsp +
        ' 次・違規 ' +
        s.nViol +
        ' 次</span>' +
        '<span class="hz-bar"><i style="width:' +
        pct(s.comp) +
        ';background:' +
        col(s.comp) +
        '"></i></span></span>' +
        '<span class="hz-act"><span class="mono" style="color:' +
        col(s.comp) +
        '">' +
        pct(s.comp) +
        '</span>' +
        btn +
        '</span></div>';
    }
    h += '</div>';
  }
  if (H.log.length) {
    h += '<div class="shopg">檢查紀錄</div><div class="sec-log">';
    for (const l of H.log.slice(0, 10))
      h +=
        '<div class="sec-lr"><span>第 ' +
        l.day +
        ' 日 · <b>' +
        esc(l.n) +
        '</b><br><span class="sub">' +
        esc(l.s) +
        '</span></span></div>';
    h += '</div>';
  }
  return h;
}
// 地圖：列管場所標記（放大時顯示圖示，顏色代表合規率）
function hazDrawMap(g, c) {
  if (!S.hz || c < 9) return;
  const m = Math.max(9, c * 0.5);
  for (const s of S.hz.sites) {
    const x = (s.x + 0.5) * c,
      y = (s.y + 0.5) * c,
      col = s.comp >= 0.7 ? '#3fae86' : s.comp >= 0.45 ? '#e9a13b' : '#e2564f';
    g.fillStyle = 'rgba(12,12,10,.8)';
    g.beginPath();
    g.arc(x, y, m * 0.62, 0, TAU);
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = Math.max(1.5, c * 0.07);
    g.beginPath();
    g.arc(x, y, m * 0.62, 0, TAU);
    g.stroke();
    if (c >= 13) {
      g.font = m * 0.62 + 'px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(HAZ_T[s.t].ic, x, y + 0.5);
    }
  }
}

// 火災預防科 · 火災調查：調查案件、宣導活動
function hqFiHTML() {
  const F = fiEnsure(),
    act = F.cases.filter((c) => c.st === 'act'),
    open = F.cases.filter((c) => c.st === 'open' || c.st === 'lab');
  let h = '';
  for (const c of act) {
    h +=
      '<div class="sec-box hz-dlg"><div class="sec-h"><b>📋 調查完成：' +
      esc(c.n) +
      '</b><span class="sub">第 ' +
      c.actDue +
      ' 日前選擇</span></div>' +
      '<div class="sub" style="margin:2px 0 4px">' +
      esc(c.addr) +
      ' · ' +
      c.why.map(esc).join('、') +
      '</div>' +
      '<div class="fi-find">' +
      (c.find || ['wire']).map((f, i) => '<div>' + (i ? '▸ ' : '🔥 起火原因：') + FI_CAUSE[f].n + '</div>').join('') +
      '</div>' +
      '<div class="sub" style="margin:4px 0">依調查發現，可於火場周邊 ' +
      FI_FX_R +
      ' 格內辦理一項預防宣導：</div><div class="hz-opts">';
    for (const a of fiActs(c)) {
      const A = FI_ACT[a];
      h +=
        '<button data-fiact="' +
        c.id +
        ':' +
        a +
        '"' +
        (S.money < A.cost ? ' disabled' : '') +
        '><b>' +
        A.ic +
        ' ' +
        A.n +
        '</b> <span class="mono">' +
        A.cost +
        ' 萬 · ' +
        A.d +
        ' 日</span><br><span class="sub">' +
        A.fx +
        '</span></button>';
    }
    h += '<button data-fiact="' + c.id + ':none"><b>不辦理宣導</b><br><span class="sub">直接結案</span></button>';
    h += '</div></div>';
  }
  h +=
    '<div class="sec-box"><div class="sec-h"><b>火災調查</b><span class="sub">完成 ' +
    F.nDone +
    ' 件 · 逾期 ' +
    F.nFail +
    ' 件</span></div>' +
    '<div class="sub">社會矚目（重大火災、有人罹難或殉職、地標建物）或涉及責任歸屬（列管場所、工廠倉儲、機構、疑似縱火）的火災結案後立案。請在 ' +
    FI_DUE +
    ' 日內派員勘查（優先派局本部警備車），返隊後鑑定報告需 ' +
    FI_LAB +
    ' 日；逾期未完成會遭議會與媒體質疑而扣評鑑（矚目案件 -4、其餘 -2）。鑑定會釐清起火原因（例如離火未熄、電線走火、縱火）與延伸發現（住警器是否發揮作用、受困者是否躲在浴室），完成後可辦理與發現有因果關係的宣導，短期降低火場周邊相關案類。</div></div>';
  h += '<div class="shopg">調查中案件</div>';
  if (!open.length) h += '<div class="sub" style="padding:4px 8px">目前沒有待調查的火災案件。</div>';
  else {
    h += '<div class="sec-log">';
    for (const c of open) {
      const busy = S.duties.find((d) => d.fi === c.id),
        bu = busy && S.units.find((u) => u.id === busy.unit),
        left = c.due - S.day;
      const st =
        c.st === 'lab'
          ? '<span class="tag" style="background:var(--blu)">鑑定報告撰寫中・第 ' + c.rdy + ' 日完成</span>'
          : busy
            ? '<span class="tag" style="background:var(--blu)">勘查中' + (bu ? '・' + esc(bu.cs) : '') + '</span>'
            : '<span class="tag" style="background:' +
              (left <= 1 ? 'var(--red)' : 'var(--amb)') +
              '">期限 第 ' +
              c.due +
              ' 日（剩 ' +
              left +
              ' 日）</span>';
      h +=
        '<div class="sec-lr hz-row"><span><b>' +
        esc(c.n) +
        '</b> ' +
        (c.hi ? '<span class="tag" style="background:var(--red)">矚目</span> ' : '') +
        st +
        '<br><span class="sub">第 ' +
        c.day +
        ' 日 · ' +
        esc(c.addr) +
        ' · ' +
        c.why.map(esc).join('、') +
        (c.st === 'lab' ? ' · 起火原因鑑定中' : '') +
        '</span></span>' +
        '<span class="hz-act">' +
        (c.st === 'open' && !busy ? '<button data-fiinv="' + c.id + '" class="on">派員勘查</button>' : '') +
        '</span></div>';
    }
    h += '</div>';
  }
  if (F.fx.length) {
    h += '<div class="shopg">進行中的宣導活動</div><div class="sec-log">';
    for (const f of F.fx) {
      const A = FI_ACT[f.a];
      h +=
        '<div class="sec-lr"><span>' +
        A.ic +
        ' <b>' +
        A.n +
        '</b> · ' +
        esc(f.src) +
        ' 周邊 · 至第 ' +
        f.until +
        ' 日<br><span class="sub">' +
        A.fx +
        '</span></span></div>';
    }
    h += '</div>';
  }
  if (F.log.length) {
    h += '<div class="shopg">調查紀錄</div><div class="sec-log">';
    for (const l of F.log.slice(0, 10))
      h += '<div class="sec-lr"><span>第 ' + l.day + ' 日 · ' + esc(l.s) + '</span></div>';
    h += '</div>';
  }
  return h;
}
// 地圖：調查中火場與宣導範圍
function fiDrawMap(g, c) {
  const F = S.fi;
  if (!F) return;
  for (const f of F.fx) {
    const x = (f.x + 0.5) * c,
      y = (f.y + 0.5) * c,
      r = FI_FX_R * c;
    g.fillStyle = 'rgba(93,202,165,.06)';
    g.strokeStyle = 'rgba(93,202,165,.5)';
    g.lineWidth = 1.5;
    g.setLineDash([6, 5]);
    g.beginPath();
    g.moveTo(x, y - r);
    g.lineTo(x + r, y);
    g.lineTo(x, y + r);
    g.lineTo(x - r, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.setLineDash([]);
    if (c >= 7) {
      g.font = Math.max(11, c * 0.8) + 'px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(FI_ACT[f.a].ic, x, y);
    }
  }
  if (c < 9) return;
  for (const k of F.cases) {
    if (k.st !== 'open' && k.st !== 'lab') continue;
    const x = (k.x + 0.5) * c,
      y = (k.y + 0.5) * c,
      m = Math.max(9, c * 0.5);
    g.fillStyle = 'rgba(12,12,10,.8)';
    g.beginPath();
    g.arc(x, y, m * 0.62, 0, TAU);
    g.fill();
    g.strokeStyle = k.hi ? '#e2564f' : '#e9a13b';
    g.lineWidth = Math.max(1.5, c * 0.07);
    g.beginPath();
    g.arc(x, y, m * 0.62, 0, TAU);
    g.stroke();
    if (c >= 13) {
      g.font = m * 0.62 + 'px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText('🔍', x, y + 0.5);
    }
  }
}
