// @ts-check
// 緊急救護科 UI（EMOC 醫院急診看板、預立醫囑科技樹視窗、五等救護評鑑紀錄）與整合式人員裝備整備頁
'use strict';

/** @type {'emoc' | 'ops' | 'eval'} */
let hqEmsTab = 'emoc';
/** @type {'all' | 'exc' | 'good' | 'norm' | 'def' | 'liab'} */
let hqEmsEvalFilter = 'all';
/** @type {'all' | 'fire' | 'rescue' | 'ems'} */
let hqGearTab = 'all';
/** @type {'fleet' | 'gear'} */
let hqRescTab = 'fleet';
let emsTreeOn = false;
let emsTreeSel = 'acls_recert';

/** 轉義 HTML 特殊字元 */
function emsEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 統計三線人員裝備（消防・救助・救護）整體升級進度，供統一條目摘要顯示 */
function hqGearSummary() {
  const gs = typeof hqGearStore === 'function' ? hqGearStore() : { fire: {}, rescue: {}, ems: {} };
  let upg = 0;
  let tot = 0;
  for (const lk of ['fire', 'rescue', 'ems']) {
    const ln = typeof HQ_GEAR_LINES !== 'undefined' ? HQ_GEAR_LINES[lk] : null;
    if (!ln) continue;
    for (const it of ln.items) {
      tot++;
      const curId = (gs[lk] && gs[lk][it.k]) || it.tiers[0].id;
      if (curId !== it.tiers[0].id) upg++;
    }
  }
  return { upg, tot };
}

/** 整合式「人員裝備整備」頁（將災害搶救與緊急救護之個人裝備統一收納至單一條目） */
function hqGearUnifiedHTML() {
  const sum = hqGearSummary();
  let h =
    '<div class="sub" style="margin-bottom:6px">統一管理全市消防、救助與救護人員之個人防護裝備升級（目前已完成升級 <b class="mono" style="color:var(--fg)">' +
    sum.upg +
    ' / ' +
    sum.tot +
    '</b> 項，升級後全市人員俯視圖與實戰能力同步更新）。</div>';
  h += '<div class="ems-seg" role="tablist" aria-label="裝備線篩選">';
  /** @type {Array<['all' | 'fire' | 'rescue' | 'ems', string]>} */
  const tabs = [
    ['all', '全部裝備線'],
    ['fire', '消防裝備'],
    ['rescue', '救助裝備'],
    ['ems', '救護裝備'],
  ];
  for (const [k, lb] of tabs) {
    h += '<button class="' + (hqGearTab === k ? 'on' : '') + '" data-geartab="' + k + '">' + lb + '</button>';
  }
  h += '</div>';
  if (hqGearTab === 'all' || hqGearTab === 'fire') h += hqGearTrackHTML('fire');
  if (hqGearTab === 'all' || hqGearTab === 'rescue') h += hqGearTrackHTML('rescue');
  if (hqGearTab === 'all' || hqGearTab === 'ems') h += hqGearTrackHTML('ems');
  return h;
}

/** EMOC 緊急醫療應變中心各院急診即時看板 */
function hqEmocHTML() {
  const snap = typeof emocSnapshot === 'function' ? emocSnapshot() : null;
  if (!snap) return '<div class="sub">EMOC 資料載入中…</div>';
  let h = '<div class="emoc-kpi">';
  h +=
    '<div><span>重度急救室</span><b class="mono">' +
    snap.heavyResusUsed +
    ' / ' +
    snap.heavyResusCap +
    '</b></div>' +
    '<div><span>全市急救室</span><b class="mono">' +
    snap.totResusUsed +
    ' / ' +
    snap.totResusCap +
    '</b></div>' +
    '<div><span>救護後送／交接</span><b class="mono">' +
    snap.inboundTot +
    ' / ' +
    snap.handoverTot +
    '</b></div>' +
    '<div><span>滿載通報</span><b class="mono" style="color:' +
    (snap.fullCount ? 'var(--red)' : 'var(--grn)') +
    '">' +
    snap.fullCount +
    ' / ' +
    snap.hospitals.length +
    ' 院</b></div>';
  h += '</div>';

  h += '<div class="emoc-list">';
  for (const hs of snap.hospitals) {
    let bays = '';
    for (let i = 0; i < hs.resusCap; i++) {
      const occ = i < hs.resusUsed;
      bays +=
        '<span class="emoc-bay' +
        (occ ? ' occ' : '') +
        '" title="' +
        (occ ? '急救室占用中' : '急救室空置可收治') +
        '">' +
        (occ ? '占用' : '空床') +
        '</span>';
    }
    const barCol = hs.status === 'full' ? 'var(--red)' : hs.status === 'busy' ? 'var(--amb)' : 'var(--grn)';
    h +=
      '<div class="emoc-card ' +
      hs.status +
      '">' +
      '<div class="emoc-hd">' +
      '<div class="emoc-nm"><b>' +
      hs.name +
      '</b><span class="emoc-tier ' +
      hs.tier +
      '">' +
      hs.tierLabel +
      '</span></div>' +
      '<span class="emoc-st ' +
      hs.status +
      '">' +
      hs.statusLabel +
      '</span>' +
      '</div>' +
      '<div class="emoc-row">' +
      '<div class="emoc-resus"><span class="sub">急救室（' +
      hs.resusUsed +
      '/' +
      hs.resusCap +
      (hs.resusOverflow ? ' · 待床 +' + hs.resusOverflow : '') +
      '）</span><div class="emoc-bays">' +
      bays +
      '</div></div>' +
      '<div class="emoc-ed">' +
      '<div class="emoc-edhd"><span class="sub">急診佔床</span><span class="mono">' +
      hs.edUsed +
      '/' +
      hs.edBeds +
      '（' +
      hs.edPct +
      '%）</span></div>' +
      '<div class="emoc-bar"><i style="width:' +
      hs.edPct +
      '%;background:' +
      barCol +
      '"></i></div>' +
      '</div>' +
      '</div>' +
      '<div class="emoc-ft">' +
      '<span class="sub mono">後送中 ' +
      hs.inbound +
      (hs.inboundCrit ? '（危急 ' + hs.inboundCrit + '）' : '') +
      ' · 院內交接 ' +
      hs.handover +
      '</span>' +
      '<span class="emoc-caps">' +
      hs.caps.join(' · ') +
      '</span>' +
      '</div>' +
      '</div>';
  }
  h += '</div>';
  h +=
    '<div class="sub" style="margin-top:6px">重度急救責任醫院配置 2 間急救室並具心導管／腦中風／重大創傷與 ECPR 量能；中度與一般級配置 1 間急救室。</div>';
  if (typeof emsXEnsure === 'function') {
    const X = emsXEnsure();
    h +=
      '<div class="shopg">轉送與交接</div><div class="ems-skill"><div class="sub">院際轉送由民間救護車執行；消防救護車遭拒收改送 <b class="mono">' +
      X.ref +
      '</b> 件 · 昨日急診壓床延誤 <b class="mono">' +
      (X.offDay || 0) +
      '</b> 秒 · TOR 現場終止急救 <b class="mono">' +
      (X.tor || 0) +
      '</b> 件</div>';
    for (const l of X.refLog.slice(-3).reverse())
      h +=
        '<div class="sub">· 第 ' +
        l.day +
        ' 天 ' +
        hrEsc(l.from) +
        '拒收（' +
        hrEsc(l.why) +
        '）→ ' +
        hrEsc(l.to) +
        '</div>';
    h +=
      '<div class="buy hqbuy ems-train" style="margin-top:4px"><button data-emsx="coord:1"' +
      (X.coord ? ' class="on"' : '') +
      '><b>EMOC 分流協調員' +
      (X.coord ? '（上線中）' : '') +
      '</b> <span class="sub">每日 ' +
      fmtMoney(EMSX_COORD_COST) +
      '</span><br><span class="sub">急診滿床時協調分流，壓床交接延誤減半</span></button></div></div>';
  }
  return h;
}

/** 救護品質五等評價（優秀／良好／普通／缺失／國賠）總覽與逐案稽核清單 */
function hqEmsEvalHTML() {
  const ev = typeof emsEvalEnsure === 'function' ? emsEvalEnsure() : null;
  if (!ev) return '<div class="sub">救護評鑑資料載入中…</div>';
  const tot = ev.log.length;
  let h = '<div class="ems-eval-grid">';
  for (const t of EMS_EVAL_TIERS) {
    const cnt = ev.counts[t.key] || 0;
    const on = hqEmsEvalFilter === t.key;
    h +=
      '<button class="ems-eval-box' +
      (on ? ' on' : '') +
      '" data-emsevalf="' +
      (on ? 'all' : t.key) +
      '" title="' +
      t.desc +
      '">' +
      '<span class="ems-eval-lb" style="color:' +
      t.color +
      '">' +
      t.label +
      '</span>' +
      '<b class="mono">' +
      cnt +
      '</b>' +
      '</button>';
  }
  h += '</div>';

  const rows = hqEmsEvalFilter === 'all' ? ev.log : ev.log.filter((r) => r.grade === hqEmsEvalFilter);
  h +=
    '<div class="ems-eval-hd"><span class="sub">累計評核 ' +
    tot +
    ' 件救護案' +
    (hqEmsEvalFilter !== 'all' ? ' · 篩選：' + emsEvalTierOf(hqEmsEvalFilter).label : '') +
    '</span>' +
    (hqEmsEvalFilter !== 'all' ? '<button class="ems-clrbtn" data-emsevalf="all">顯示全部</button>' : '') +
    '</div>';

  if (!rows.length) {
    h +=
      '<div class="note" style="margin-top:4px">' +
      (tot
        ? '此評等目前尚無救護案件紀錄。'
        : '尚無已結案或逾時之救護案件。每件救護任務完成後，系統將依到場時效、EMT-P 編配、OHCA 處置與預立醫囑執行情形自動評定「優秀／良好／普通／缺失／國賠」五等品質紀錄。') +
      '</div>';
    return h;
  }

  h += '<div class="ems-eval-list">';
  for (const r of rows.slice(0, 30)) {
    const tier = emsEvalTierOf(r.grade);
    h +=
      '<div class="ems-eval-row">' +
      '<div class="ems-eval-top">' +
      '<span class="ems-grade" style="color:' +
      tier.color +
      ';border-color:' +
      tier.color +
      '">' +
      r.label +
      '</span>' +
      '<b class="ems-eval-nm">' +
      emsEsc(r.name) +
      '</b>' +
      '<span class="mono sub" style="margin-left:auto">Day ' +
      r.day +
      ' · ' +
      r.score +
      ' 分</span>' +
      '</div>' +
      '<div class="sub">' +
      emsEsc(r.addr) +
      (r.hosp ? ' · 後送 ' + emsEsc(r.hosp) : '') +
      (r.rosc ? ' · <span style="color:var(--grn)">ROSC</span>' : '') +
      '</div>' +
      (r.orders && r.orders.length
        ? '<div class="sub" style="color:var(--blu)">預立醫囑：' + emsEsc(r.orders.join('、')) + '</div>'
        : '') +
      (r.factors && r.factors.length ? '<div class="ems-eval-fac">' + emsEsc(r.factors.join('；')) + '</div>' : '') +
      '</div>';
  }
  h += '</div>';
  return h;
}

/** 本醫囑能力門檻是否高於全市 EMT-P 能力值 */
function emsSkillShort(id) {
  if (typeof EMS_ORDER_RISK === 'undefined' || !EMS_ORDER_RISK[id]) return false;
  return EMS_ORDER_RISK[id][1] > emsSkillEnsure().skill;
}

/** 科技樹節點詳情：失誤風險與建議能力門檻 */
function emsSkillReqHTML(id) {
  if (typeof EMS_ORDER_RISK === 'undefined' || !EMS_ORDER_RISK[id] || !EMS_ORDER_RISK[id][0]) return '';
  const r = EMS_ORDER_RISK[id];
  const sk = emsSkillEnsure().skill;
  const short = r[1] > sk;
  const sevTxt = ['', '輕微', '輕度', '中度', '重度', '致命'][r[0]];
  const pct = Math.round(emsOrderErrP(id, sk, false) * 1000) / 10;
  return (
    '<div><span>失誤風險／建議 EMT-P 能力門檻</span><b style="color:' +
    (short ? 'var(--red)' : 'var(--grn)') +
    '">失誤後果' +
    sevTxt +
    (r[0] >= 4 ? '（可能國賠）' : '') +
    ' · 門檻 ' +
    r[1] +
    ' · 目前能力 ' +
    Math.round(sk) +
    ' · 每次執行失誤率約 ' +
    pct +
    '%' +
    (short ? '（能力不足：效果打折且容易出錯）' : '') +
    '</b></div>'
  );
}

/** 車隊與 EMT-P 分頁：全市能力值、訓練負擔與教育訓練等級 */
function hqEmsSkillHTML() {
  if (typeof emsSkillEnsure !== 'function') return '';
  const P = emsSkillEnsure();
  const tg = emsSkillTarget();
  const bd = emsSkillBurden();
  const sk = Math.round(P.skill);
  const col = sk >= 70 ? 'var(--grn)' : sk >= 45 ? 'var(--amb)' : 'var(--red)';
  const arrow = tg > sk ? '↗' : tg < sk ? '↘' : '→';
  let shortN = 0;
  const u = emsProtoEnsure().unlocked;
  for (const id in EMS_ORDER_RISK) if (u[id] && EMS_ORDER_RISK[id][1] > P.skill) shortN++;
  let h = '<div class="shopg">EMT-P 能力值與教育訓練</div>';
  h +=
    '<div class="ems-skill"><div class="ems-skill-hd"><b style="color:' +
    col +
    '">全市 EMT-P 能力值 <span class="mono">' +
    sk +
    '</span></b><span class="sub">' +
    arrow +
    ' 目標 <span class="mono">' +
    tg +
    '</span> · 已核定醫囑訓練負擔 <span class="mono">' +
    bd +
    '</span></span></div>' +
    '<div class="ems-skill-bar"><i style="width:' +
    sk +
    '%;background:' +
    col +
    '"></i><s style="left:' +
    tg +
    '%"></s></div>' +
    '<div class="sub">核定越多高風險醫囑，維持熟練所需的訓練就越多。能力值低於醫囑門檻時，給藥效果打折且容易出錯，重度失誤將面臨國家賠償。' +
    (shortN ? ' <b style="color:var(--red)">目前有 ' + shortN + ' 項已核定醫囑的門檻高於能力值。</b>' : '') +
    '</div>' +
    '<div class="sub">累計失誤：輕微 ' +
    P.err.minor +
    ' · 中度 ' +
    P.err.mod +
    ' · <b style="color:var(--red)">國賠 ' +
    P.err.sev +
    ' 件（賠償 ' +
    fmtMoney(P.err.paid) +
    '）</b></div></div>';
  h += '<div class="buy hqbuy ems-train">';
  EMS_TRAIN_LV.forEach((lv, i) => {
    h +=
      '<button data-emstrain="' +
      i +
      '"' +
      (P.train === i ? ' class="on"' : '') +
      '><b>' +
      emsEsc(lv.n) +
      '</b> <span class="sub">' +
      (lv.cost ? '每日 ' + fmtMoney(lv.cost) : '免費') +
      '</span><br><span class="sub">' +
      emsEsc(lv.d) +
      '</span></button>';
  });
  h += '</div>';
  return h;
}

/** 緊急救護科主視圖（取代原 hqEmsHTML，整合 EMOC、預立醫囑科技樹入口、五等品質評鑑與車隊人員管理） */
function hqEmsFullHTML() {
  const eff =
    typeof emsProtoEffects === 'function' ? emsProtoEffects() : { count: 3, total: 26, roscBonus: 0, spdMult: 1 };
  const ev = typeof emsEvalEnsure === 'function' ? emsEvalEnsure() : null;
  const liabCnt = ev ? ev.counts.liab || 0 : 0;
  let tpTot = 0;
  for (let i = 0; i < S.nst; i++) tpTot += S.tp[i] || 0;

  let h =
    '<button data-emstree="open" class="hqgarbtn ems-tree-launch">' +
    '<span class="hqgar-t">🧬 預立醫囑（Standing Orders 科技樹）</span>' +
    '<span class="hqgar-s">已核定 <b class="mono">' +
    eff.count +
    ' / ' +
    eff.total +
    '</b> 項 · 處置效能最高 +' +
    Math.round((eff.spdMult - 1) * 100) +
    '% · OHCA ROSC 最高 +' +
    Math.round(eff.roscBonus * 100) +
    '%' +
    (typeof emsSkillEnsure === 'function'
      ? ' · EMT-P 能力 <b class="mono">' + Math.round(emsSkillEnsure().skill) + '</b>'
      : '') +
    '</span>' +
    '</button>';

  h += '<div class="ems-seg" role="tablist" aria-label="緊急救護科功能分頁">';
  h += '<button class="' + (hqEmsTab === 'emoc' ? 'on' : '') + '" data-emstab="emoc">EMOC 急診看板</button>';
  h +=
    '<button class="' +
    (hqEmsTab === 'eval' ? 'on' : '') +
    '" data-emstab="eval">五等救護評鑑' +
    (liabCnt ? ' <b style="color:var(--red)">(' + liabCnt + ')</b>' : '') +
    '</button>';
  h += '<button class="' + (hqEmsTab === 'ops' ? 'on' : '') + '" data-emstab="ops">車隊與 EMT-P</button>';
  h += '</div>';

  if (hqEmsTab === 'emoc') {
    h += hqEmocHTML();
  } else if (hqEmsTab === 'eval') {
    h += hqEmsEvalHTML();
  } else {
    hqEnsureSt();
    const gs = hqGearSummary();
    h +=
      '<div class="sub" style="margin-bottom:4px">管理救護車輛（91／95／99）增購與高級救護技術員（EMT-P，全市共 ' +
      tpTot +
      ' 名），EMT-P 特考招募請至訓練中心。</div>';
    h += hqEmsSkillHTML();
    h += '<div class="shopg">選擇配屬分隊</div>' + hqStationSelectHTML(true);
    h += hqVehGridHTML('ems');
    h +=
      '<button data-hqtab="train" class="hqgearlink"><span>🎓 EMT-P 比例政策與進階救護證照（ACLS、PALS、PHTLS、POCUS…）已移至訓練中心</span><span class="mono sub">EMT-P ' +
      tpTot +
      ' 名</span></button>';
    h +=
      '<button data-hqtab="rescue:gear" class="hqgearlink">' +
      '<span>🛡 人員裝備整備（由災害搶救科統籌）</span>' +
      '<span class="mono sub">已升級 ' +
      gs.upg +
      '/' +
      gs.tot +
      ' 項 →</span>' +
      '</button>';
  }
  return h;
}

// ═══════════════════════════════════════════════════════════════
// 預立醫囑科技樹互動視窗（#emsTreeModal）
// ═══════════════════════════════════════════════════════════════

function emsTreeOpen(nodeId) {
  if (nodeId && typeof emsProtoNode === 'function' && emsProtoNode(nodeId)) emsTreeSel = nodeId;
  emsTreeOn = true;
  emsTreeRender();
}

function emsTreeClose() {
  emsTreeOn = false;
  const el = $('emsTreeModal');
  if (el) {
    el.classList.remove('open');
    el.innerHTML = '';
  }
  dirty();
  ui();
}

function emsTreeRender() {
  const el = $('emsTreeModal');
  if (!el) return;
  if (!emsTreeOn) {
    el.classList.remove('open');
    el.innerHTML = '';
    return;
  }
  if (typeof emsProtoEnsure === 'function') emsProtoEnsure();
  const eff = emsProtoEffects();
  const selNode = emsProtoNode(emsTreeSel) || EMS_PROTO_TREE[0];
  const selSt = emsProtoStatus(selNode.id);

  // 科技樹網格座標幾何參數（px）
  const COL_W = 192;
  const ROW_H = 64;
  const NODE_W = 160;
  const NODE_H = 52;
  const PAD_X = 24;
  const PAD_Y = 42;
  const maxCol = Math.max(
    EMS_PROTO_TIERS.length - 1,
    EMS_PROTO_TREE.reduce((m, n) => Math.max(m, n.col), 0),
  );
  const maxRow = Math.ceil(EMS_PROTO_TREE.reduce((m, n) => Math.max(m, n.row), 12));
  const canvasW = PAD_X * 2 + maxCol * COL_W + NODE_W;
  const canvasH = PAD_Y + (maxRow + 0.9) * ROW_H + 20;

  const posOf = (n) => ({
    x: PAD_X + n.col * COL_W,
    y: PAD_Y + n.row * ROW_H,
  });

  // 繪製前置連線 SVG
  let edges = '';
  for (const n of EMS_PROTO_TREE) {
    const p2 = posOf(n);
    const nUnlocked = emsProtoHas(n.id);
    const nStatus = emsProtoStatus(n.id).state;
    for (const pid of n.prereqs) {
      const pn = emsProtoNode(pid);
      if (!pn) continue;
      const p1 = posOf(pn);
      const x1 = p1.x + NODE_W;
      const y1 = p1.y + NODE_H / 2;
      const x2 = p2.x;
      const y2 = p2.y + NODE_H / 2;
      const mx = (x1 + x2) / 2;
      const pUnlocked = emsProtoHas(pid);
      const cls =
        pUnlocked && nUnlocked
          ? 'ems-edge done'
          : pUnlocked && nStatus === 'available'
            ? 'ems-edge ready'
            : pUnlocked
              ? 'ems-edge part'
              : 'ems-edge';
      edges +=
        '<path class="' +
        cls +
        '" d="M' +
        x1 +
        ',' +
        y1 +
        ' C' +
        mx +
        ',' +
        y1 +
        ' ' +
        mx +
        ',' +
        y2 +
        ' ' +
        x2 +
        ',' +
        y2 +
        '"/>';
    }
  }

  // 繪製欄位標題
  let colsHtml = '';
  for (let c = 0; c < EMS_PROTO_TIERS.length; c++) {
    colsHtml +=
      '<div class="ems-tier-hd" style="left:' +
      (PAD_X + c * COL_W) +
      'px;width:' +
      NODE_W +
      'px">' +
      EMS_PROTO_TIERS[c] +
      '</div>';
  }

  // 繪製節點卡片
  let nodesHtml = '';
  for (const n of EMS_PROTO_TREE) {
    const p = posOf(n);
    const st = emsProtoStatus(n.id);
    const isSel = n.id === selNode.id;
    const eqSpec = n.reqEquip && typeof EMS_EQUIP_REQS !== 'undefined' ? EMS_EQUIP_REQS[n.reqEquip] : null;
    const eqStat = n.reqEquip && typeof emsFleetEquipStats === 'function' ? emsFleetEquipStats(n.reqEquip) : null;
    const eqMissing = !!(st.state === 'unlocked' && eqStat && eqStat.ready === 0);
    const two = emsOlmcIds().has(n.id);
    const stTxt =
      st.state === 'unlocked'
        ? eqMissing
          ? '已核定 · 缺器材'
          : two
            ? '預立醫囑'
            : '已解鎖'
        : st.state === 'olmc'
          ? '線上醫療指導 · 升級 ' + fmtMoney(emsProtoNextCost(n.id))
          : st.state === 'available'
            ? (two ? '可核定線上指導 · ' : '可解鎖 · ') + fmtMoney(n.cost)
            : '需前置 · ' + fmtMoney(n.cost);
    nodesHtml +=
      '<button type="button" class="ems-node ' +
      st.state +
      (eqMissing ? ' warn-eq' : '') +
      (st.state === 'unlocked' && emsSkillShort(n.id) ? ' warn-sk' : '') +
      (isSel ? ' sel' : '') +
      '" style="left:' +
      p.x +
      'px;top:' +
      p.y +
      'px;width:' +
      NODE_W +
      'px;height:' +
      NODE_H +
      'px" data-emsnode="' +
      n.id +
      '">' +
      '<span class="ems-node-st">' +
      stTxt +
      (eqSpec ? ' · 需' + emsEsc(eqSpec.short) : '') +
      (st.state === 'unlocked' && emsSkillShort(n.id) ? ' · 能力不足' : '') +
      '</span>' +
      '<b class="ems-node-nm">' +
      emsEsc(n.name) +
      '</b>' +
      '<span class="ems-node-sub">' +
      emsEsc(n.dose) +
      '</span>' +
      '</button>';
  }

  // 右側臨床檢視與解鎖區
  let prereqHtml = '<div class="sub">無前置需求（基礎資格）</div>';
  if (selNode.prereqs.length) {
    prereqHtml = '<div class="ems-pre-list">';
    for (const pid of selNode.prereqs) {
      const pn = emsProtoNode(pid);
      if (!pn) continue;
      const done = emsProtoHas(pid);
      prereqHtml +=
        '<button type="button" class="ems-pre-item' +
        (done ? ' done' : '') +
        '" data-emsnode="' +
        pn.id +
        '">' +
        '<span>' +
        (done ? '✓ ' : '○ ') +
        emsEsc(pn.name) +
        '</span>' +
        '<span class="sub">' +
        (done ? '已完成' : '尚未解鎖') +
        '</span>' +
        '</button>';
    }
    prereqHtml += '</div>';
  }

  const selEqSpec = selNode.reqEquip && typeof EMS_EQUIP_REQS !== 'undefined' ? EMS_EQUIP_REQS[selNode.reqEquip] : null;
  const selEqStat =
    selNode.reqEquip && typeof emsFleetEquipStats === 'function' ? emsFleetEquipStats(selNode.reqEquip) : null;
  let equipHtml = '';
  if (selEqSpec && selEqStat) {
    const okEq = selEqStat.ready > 0;
    equipHtml =
      '<div><span>車載必要器材（實戰啟動條件）</span><b style="color:' +
      (okEq ? 'var(--grn)' : 'var(--amb)') +
      '">' +
      emsEsc(selEqSpec.label) +
      ' · 全市 ' +
      selEqStat.ready +
      ' / ' +
      selEqStat.total +
      ' 輛救護車已配備' +
      (okEq ? '（已就緒）' : '（尚未裝配）') +
      '</b>' +
      '<button type="button" class="ems-eq-go" data-garage="tpl:91">前往改裝 91 救護車器材櫃 →</button>' +
      '</div>';
  }

  let actHtml;
  const selTwo = emsOlmcIds().has(selNode.id);
  if (selSt.state === 'olmc') {
    const c2 = emsProtoNextCost(selNode.id);
    actHtml =
      '<div class="ems-done-bar olmc">☎ 線上醫療指導中：現場 EMT-P 執行前須電話請示醫師，處置較慢，但超出能力時醫師把關、失誤率大幅降低</div>' +
      '<button type="button" class="ems-unlock-btn" data-emsunlock="' +
      selNode.id +
      '"' +
      (selSt.canAfford ? '' : ' disabled') +
      '>' +
      (selSt.canAfford ? '升級為預立醫囑（' + fmtMoney(c2) + '）' : '經費不足（需 ' + fmtMoney(c2) + '）') +
      '</button>';
  } else if (selSt.state === 'unlocked') {
    actHtml =
      selEqSpec && selEqStat && selEqStat.ready === 0
        ? '<div class="ems-done-bar warn">已核定上線 · 尚需為救護車裝配「' +
          emsEsc(selEqSpec.short) +
          '」方可發揮實戰效力</div>'
        : '<div class="ems-done-bar">✓ 已由醫療指導委員會核定' +
          (selTwo ? '為預立醫囑：EMT-P 依標準流程直接執行' : '上線') +
          '</div>';
  } else if (selSt.state === 'available') {
    actHtml =
      '<button type="button" class="ems-unlock-btn" data-emsunlock="' +
      selNode.id +
      '"' +
      (selSt.canAfford ? '' : ' disabled') +
      '>' +
      (selSt.canAfford
        ? (selTwo ? '核定為線上醫療指導（' : '核定並上線此預立醫囑（') + fmtMoney(selNode.cost) + '）'
        : '經費不足（需 ' + fmtMoney(selNode.cost) + '）') +
      '</button>' +
      (selTwo
        ? '<div class="sub" style="margin-top:4px">兩階段：先核定線上醫療指導（逐案電話請示醫師），之後可再升級為預立醫囑（直接執行）</div>'
        : '');
  } else if (selSt.cert) {
    actHtml =
      '<button type="button" class="ems-unlock-btn" data-hqtab="train" data-cert="sel:' +
      selSt.cert +
      '">需證照：' +
      emsEsc(CERT_BY[selSt.cert] ? CERT_BY[selSt.cert].full : selSt.cert) +
      '（前往訓練中心開辦）</button>';
  } else {
    actHtml =
      '<button type="button" class="ems-unlock-btn" disabled>尚須完成 ' +
      selSt.missing.length +
      ' 項前置條件（' +
      fmtMoney(selNode.cost) +
      '）</button>';
  }

  el.classList.add('open');
  el.innerHTML =
    '<div class="ems-modal">' +
    '<div class="ems-mhd">' +
    '<div><b>預立醫囑（Prehospital Standing Orders）科技樹</b><span class="sub">港都市政府消防局醫療指導委員會 · 已核定 ' +
    eff.count +
    ' / ' +
    eff.total +
    ' 項（部分能力須到場救護車配備對應硬體方可啟動）</span></div>' +
    '<div class="ems-mhd-r">' +
    '<span class="mono" style="color:var(--amb)">現有經費 ' +
    fmtMoney(S.money) +
    '</span>' +
    '<span class="sub mono">處置最高 +' +
    Math.round((eff.spdMult - 1) * 100) +
    '% · ROSC 最高 +' +
    Math.round(eff.roscBonus * 100) +
    '%</span>' +
    '<button type="button" data-emstree="close">關閉 Esc</button>' +
    '</div>' +
    '</div>' +
    '<div class="ems-mbody">' +
    '<div class="ems-canvas-wrap">' +
    '<div class="ems-canvas" style="width:' +
    canvasW +
    'px;height:' +
    canvasH +
    'px">' +
    colsHtml +
    '<svg class="ems-svg" width="' +
    canvasW +
    '" height="' +
    canvasH +
    '" viewBox="0 0 ' +
    canvasW +
    ' ' +
    canvasH +
    '">' +
    edges +
    '</svg>' +
    nodesHtml +
    '</div>' +
    '</div>' +
    '<aside class="ems-insp">' +
    '<div class="ems-insp-br">' +
    emsEsc(selNode.branch) +
    ' · ' +
    EMS_PROTO_TIERS[selNode.col] +
    '</div>' +
    '<h3>' +
    emsEsc(selNode.name) +
    '</h3>' +
    '<div class="ems-insp-kv">' +
    '<div><span>建議劑量／途徑規範</span><b class="mono">' +
    emsEsc(selNode.dose) +
    '</b></div>' +
    '<div><span>到院前臨床適應症</span><b>' +
    emsEsc(selNode.indication) +
    '</b></div>' +
    (selNode.contra
      ? '<div><span>禁忌症與臨床注意事項</span><b style="color:var(--amb);font-weight:500">' +
        emsEsc(selNode.contra) +
        '</b></div>'
      : '') +
    equipHtml +
    emsSkillReqHTML(selNode.id) +
    '<div><span>實戰效益</span><b style="color:var(--grn)">' +
    emsEsc(selNode.effectLabel) +
    '</b></div>' +
    '</div>' +
    '<p class="ems-insp-desc">' +
    emsEsc(selNode.desc) +
    '</p>' +
    '<div class="ems-insp-sec">前置需求（點擊跳轉）</div>' +
    prereqHtml +
    '<div class="ems-insp-act">' +
    actHtml +
    '</div>' +
    '</aside>' +
    '</div>' +
    '</div>';
}
