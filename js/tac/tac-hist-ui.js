// 戰術指揮：歷史性案件模式介面（頂列分區頁籤、指揮權橫幅、總覽側欄、底部列與按鈕分派）（由 tac-hist.js 拆出）
'use strict';
// ===== 頂列分區與總指揮頁籤（歷史性案件統一呈現） =====
function tacHistTabsHTML(inc) {
  const H = tacHistEnsure(inc);
  const Bs = tacHistBoards(inc);
  if (!H || !Bs.length) return '';
  const stgN = tacHistStageUnits(inc).length;
  const isOv = H.view === 'ov';
  const lowLogi = H.logi && Math.min(H.logi.air, H.logi.med, H.logi.rehab) <= 25;
  const ovBtn =
    '<button data-thov="1" class="th-ov' +
    (isOv ? ' on' : '') +
    (stgN || lowLogi ? ' has-stg' : '') +
    '" title="切換至歷史性案件總指揮總覽：檢視各分區態勢、風向與上風設站、引導後送路線、Staging Area 與輜重補給">' +
    '🏛 總指揮總覽<i>' +
    (stgN ? '🅿 集結 ' + stgN + ' 車' : lowLogi ? '📦 輜重偏低' : Bs.length + ' 分區') +
    '</i></button>';
  const secBtns = Bs.map((B, i) => {
    const left = tacSecLeft(B),
      fire = tacSecFire(B) >= 0.04,
      lk = !!(B.leak && B.leak.on),
      cmd = tacHistCmdOf(inc, B),
      mv = inc.tacS ? tacSecRaw(inc).filter((u) => u.tsec === i && u.tsecT > S.t).length : 0;
    const st = [];
    st.push(cmd === 'player' ? '⚔親自' : '🤖AI');
    if (fire) st.push('🔥');
    if (lk) st.push('☣');
    if (left > 0) st.push('待救' + left);
    st.push(B.sq.length + '組');
    if (mv) st.push('+' + mv);
    const active = !isOv && (inc.tacS ? i === inc.tacA : i === 0);
    return (
      '<button data-tsec="' +
      i +
      '" class="' +
      (active ? 'on' : '') +
      (B.done ? ' done' : '') +
      (B.mayday ? ' alert' : '') +
      '" title="' +
      esc(tacHistSecName(inc, B, i)) +
      '（' +
      (cmd === 'player' ? '玩家親自指揮中' : '分區 AI 指揮官代理中') +
      '）">' +
      esc(tacHistSecShort(inc, B, i)) +
      '<i>' +
      (B.done ? '✓ 完成' : st.join(' · ')) +
      (B.mayday ? ' ⚠' : '') +
      '</i></button>'
    );
  }).join('');
  return '<span class="tsecs">' + ovBtn + secBtns + '</span>';
}

// ===== 進入分區板時：側欄頂部指揮權狀態橫幅 =====
function tacHistBannerHTML(inc, B) {
  if (!inc || !inc.hist || inc.hist.view === 'ov') return '';
  const i = tacHistIdxOf(inc, B),
    cmd = tacHistCmdOf(inc, B),
    stgN = tacHistStageUnits(inc).length;
  if (cmd === 'ai') {
    return (
      '<div class="th-ban ai">' +
      '<div class="th-ban-t"><b>🤖 分區 AI 指揮官代理中</b><span>巡視中：下令將自動接管</span></div>' +
      '<div class="th-ban-b">' +
      '<button data-thtake="' +
      i +
      '" class="th-btn-take">⚔ Take Over 接管</button>' +
      '<button data-thov="1">🏛 總覽' +
      (stgN ? ' (🅿' + stgN + ')' : '') +
      '</button>' +
      '</div></div>'
    );
  }
  return (
    '<div class="th-ban ply">' +
    '<div class="th-ban-t"><b>⚔ 玩家親自指揮中</b><span>本分區由您直接下令</span></div>' +
    '<div class="th-ban-b">' +
    '<button data-thai="' +
    i +
    '">🤖 交回分區 AI</button>' +
    '<button data-thov="1">🏛 總覽' +
    (stgN ? ' (🅿' + stgN + ')' : '') +
    '</button>' +
    '</div></div>'
  );
}

// 方位四選按鈕列（北／南／西／東）
function tacHistSideBtnsHTML(inc, key, curSide) {
  return (
    '<span class="th-sbtns">' +
    ['n', 's', 'w', 'e']
      .map((s) => {
        const ws = tacHistWindStatus(inc, s);
        const cls = (curSide === s ? 'on ' : '') + (ws === 'up' ? 'up' : ws === 'down' ? 'dn' : '');
        const tip = TAC_SDN[s] + '側（' + (ws === 'up' ? '上風安全' : ws === 'down' ? '下風處' : '側風') + '）';
        return (
          '<button data-thside="' +
          key +
          ':' +
          s +
          '" class="' +
          cls +
          '" title="' +
          tip +
          '">' +
          TAC_SDN[s] +
          '</button>'
        );
      })
      .join('') +
    '</span>'
  );
}

// ===== 總指揮總覽：右側分頁指揮面板 HTML =====
function tacHistSideHTML(inc) {
  const H = tacHistEnsure(inc);
  const Bs = tacHistBoards(inc);
  const staged = tacHistStageUnits(inc);
  const totVic = Bs.reduce((a, B) => a + (B.vtot || 0), 0);
  const totResc = Bs.reduce((a, B) => a + (B.resc || 0), 0);
  const totTx = Bs.reduce((a, B) => a + (B.tx || 0), 0);
  const totLost = Bs.reduce((a, B) => a + (B.lost || 0), 0);
  const totSq = Bs.reduce((a, B) => a + B.sq.length, 0);
  const chip = (k, v, c) =>
    '<span class="tch"><i>' + k + '</i><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b></span>';
  const minLogi = Math.min(H.logi.air, H.logi.med, H.logi.rehab);
  const siteWarn =
    (H.morgue.exposed > 0 ? 1 : 0) +
    (minLogi <= 25 ? 1 : 0) +
    (!H.evacSide ? 1 : 0) +
    (tacHistHasPlume(inc) && ['icp', 'treat', 'rehab'].some((k) => tacHistWindStatus(inc, H.zones[k]) === 'down')
      ? 1
      : 0);

  let h =
    '<div class="msheet-hd mob-only"><b>🏛 歷史性案件總指揮</b><button data-tmpane="side">✕ 關閉</button></div>' +
    (inc.train && typeof trainGoalsHTML === 'function' ? trainGoalsHTML(inc) : '') +
    '<div class="tstat">' +
    chip('分區', Bs.length) +
    chip('集結待命', staged.length + ' 車', staged.length ? 'var(--amb)' : '') +
    chip('投入小組', totSq) +
    chip('受困／救出', totResc + '/' + totVic) +
    chip('已送醫', totTx + (totLost ? ' · 罹難 ' + totLost : ''), totLost ? 'var(--red)' : 'var(--grn)') +
    '</div>' +
    (typeof tacHistOpsAlertsHTML === 'function' ? tacHistOpsAlertsHTML(inc) : '') +
    '<div class="ttabs">' +
    '<button data-thotab="cmd" class="' +
    (H.ovTab === 'cmd' ? 'on' : '') +
    '">指揮・兵力' +
    (staged.length ? '<i>' + staged.length + '</i>' : '') +
    '</button>' +
    '<button data-thotab="site" class="' +
    (H.ovTab === 'site' ? 'on' : '') +
    '">空間・輜重' +
    (siteWarn ? '<i>' + siteWarn + '</i>' : '') +
    '</button>' +
    '<button data-thotab="rd" class="' +
    (H.ovTab === 'rd' ? 'on' : '') +
    '">無線電</button></div><div class="ttabc">';

  if (H.ovTab === 'site') {
    const B0 = tacHistRefBoard(inc);
    const w = B0 && typeof tacOWind === 'function' ? tacOWind(B0) : { nm: '無風' };
    const up = B0 && typeof tacUpSide === 'function' ? tacUpSide(B0) : null;
    const evM = tacHistEvacMult(inc);
    const evBonus = evM < 1 ? '後送裝載加速 +' + Math.round((1 / evM - 1) * 100) + '%' : '尚未指定（標準速度）';
    const clash = H.morgue.open && H.zones.media === H.zones.morgue;

    h +=
      '<div class="th-wbox"><div><b>🧭 風向：' +
      esc(w.nm) +
      '</b>' +
      (up ? '<span>建議上風設站：' + TAC_SDN[up] + '側</span>' : '') +
      '</div><button data-thauto="1" class="th-btn-take">🧭 一鍵上風分流</button></div>';

    // 全戰區 ICS 關鍵站點運作總覽
    const stnKeys = [
      ['icp', '🚩指揮站'],
      ['triage', '🏷檢傷站'],
      ['treat', '🩺醫療站'],
      ['air', '🫧氣瓶充填'],
      ['rehab', '🥤照護區'],
      ['media', '🎙聯訪處'],
      ['morgue', '🕯遺體暫置'],
    ];
    h += '<div class="hd mt">全戰區 ICS 關鍵站點狀態</div><div class="th-meta" style="margin-bottom:4px">';
    for (const [sk, slb] of stnKeys) {
      const on = sk === 'morgue' ? !!H.morgue.open : Bs.some((b) => b.st && b.st[sk]);
      h +=
        '<span class="th-wp' +
        (on ? ' up' : '') +
        '" title="' +
        (on ? '戰區內已開設' : '尚未於任一分區開設（可於分區板 ICS 分頁架設）') +
        '">' +
        (on ? '✓ ' : '') +
        slb +
        '</span>';
    }
    h += '</div>';

    // 動線配置：Staging Area 與引導後送路線
    h += '<div class="hd mt">動線與集結區方位</div><div class="th-zlist">';
    h +=
      '<div class="th-zrow"><div class="th-znm"><b>🅿 待命集結區</b><span>Staging Area 停車方位</span></div>' +
      tacHistSideBtnsHTML(inc, 'stage', H.stageSide) +
      '</div>';
    h +=
      '<div class="th-zrow"><div class="th-znm"><b>🚑 引導後送路線</b><span style="color:' +
      (H.evacSide && H.evacSide !== H.stageSide ? 'var(--grn)' : H.evacSide ? 'var(--amb)' : 'var(--fg3)') +
      '">' +
      (H.evacSide === H.stageSide ? '⚠ 與集結區同側（擁擠）' : evBonus) +
      '</span></div>' +
      tacHistSideBtnsHTML(inc, 'evac', H.evacSide) +
      '</div></div>';

    // 上風處設站配置
    h += '<div class="hd mt">戰區站點方位（上風處考量）</div><div class="th-zlist">';
    for (const [k, nm, tip] of TAC_HIST_ZONES) {
      const sd = H.zones[k];
      const ws = tacHistWindStatus(inc, sd);
      const pill =
        k === 'morgue'
          ? clash
            ? '<i class="th-wp dn">⚠與聯訪同側</i>'
            : '<i class="th-wp up">隱蔽區</i>'
          : ws === 'up'
            ? '<i class="th-wp up">🟢上風</i>'
            : ws === 'down'
              ? '<i class="th-wp dn">🔴下風</i>'
              : '<i class="th-wp">🟡側風</i>';
      h +=
        '<div class="th-zrow" title="' +
        esc(tip) +
        '"><div class="th-znm"><b>' +
        nm +
        ' ' +
        pill +
        '</b><span>' +
        esc(tip) +
        '</span></div>' +
        tacHistSideBtnsHTML(inc, k, sd) +
        '</div>';
    }
    h += '</div>';

    // 遺體暫時放置處
    h +=
      '<div class="hd mt">🕯 遺體暫時放置處（Temporary Morgue）</div>' +
      '<div class="th-card' +
      (H.morgue.exposed > 0 ? ' alert' : H.morgue.open ? ' done' : '') +
      '">' +
      '<div class="th-chd"><b>' +
      (H.morgue.open ? '已搭設隱私圍幕（' + TAC_SDN[H.zones.morgue] + '側）' : '尚未開設') +
      '</b><button data-thmorg="1" class="' +
      (H.morgue.open ? '' : 'th-btn-take') +
      '">' +
      (H.morgue.open ? '撤除' : '開設暫置處') +
      '</button></div>' +
      '<div class="th-meta"><span>已妥善移置 ' +
      H.morgue.bodies +
      ' 名</span>' +
      (H.morgue.exposed
        ? '<span style="color:var(--red);font-weight:700">⚠ 現場待移置 ' + H.morgue.exposed + ' 名</span>'
        : '<span>無暴露遺體</span>') +
      (clash ? '<span style="color:var(--amb)">⚠ 與聯訪處同側，請調整方位</span>' : '') +
      '</div></div>';

    // 戰區輜重與後勤補給
    const L = H.logi;
    const bar = (ic, lb, val, note) => {
      const col = val <= 20 ? '#ef4444' : val <= 45 ? '#f59e0b' : '#34d399';
      return (
        '<div class="th-lrow"><div class="th-lhd"><span>' +
        ic +
        ' ' +
        lb +
        '</span><b style="color:' +
        col +
        '">' +
        Math.round(val) +
        '%</b></div><div class="th-lbar"><i style="width:' +
        Math.round(val) +
        '%;background:' +
        col +
        '"></i></div><div class="sub">' +
        note +
        '</div></div>'
      );
    };
    const hasAir = Bs.some((B) => B.st && B.st.air);
    h +=
      '<div class="hd mt">📦 戰區輜重存量（免經費・重調度）</div><div class="th-card">' +
      bar('🫧', '備用氣瓶（SCBA）', L.air, hasAir ? '71 氣瓶充填區運轉中（自動灌充）' : '無充填區時換瓶消耗存量') +
      bar('🩺', '大傷醫療耗材', L.med, '止血帶／氧氣／輸液（大量傷患處置消耗）') +
      bar('🥤', '飲水與體力補給', L.rehab, '後勤照護區人員輪休恢復消耗') +
      '<button data-thsup="1" class="th-btn-take" style="width:100%;margin-top:4px"' +
      (L.reqT > 0 ? ' disabled' : '') +
      '>' +
      (L.reqT > 0 ? '🚚 補給車前往中（剩 ' + Math.ceil(L.reqT) + ' 秒）' : '🚚 請求後勤輜重補給車（補滿 100%）') +
      '</button></div>';
  } else if (H.ovTab === 'rd') {
    h += '<div class="hd mt">全戰區無線電通聯</div><div class="tlog" style="max-height:none">';
    for (const l of inc.log.slice(-35).reverse())
      h += '<div class="' + (l.w === '台' ? 'lt' : l.w === '民' ? 'lm' : 'lf') + '">' + esc(l.s) + '</div>';
    h += '</div>';
  } else {
    // 分頁 1：指揮・兵力
    h += '<div class="hd mt">分區指揮官態勢</div><div class="th-list">';
    for (let i = 0; i < Bs.length; i++) {
      const B = Bs[i],
        cmd = tacHistCmdOf(inc, B),
        left = tacSecLeft(B),
        fireP = B.peak > 0 ? Math.round((tacSecFire(B) / Math.max(0.1, B.peak)) * 100) : 0,
        lk = !!(B.leak && B.leak.on),
        pts = B.pts.length,
        us = tacHistSecUnits(inc, i),
        rubTot = B.sc && B.sc.k === 'collapse' ? B.cells.filter((x) => x.rub && (x.vic > 0 || x.shore)).length : 0,
        rubUn = B.sc && B.sc.k === 'collapse' ? B.cells.filter((x) => x.rub && !x.shore && x.vic > 0).length : 0;
      h +=
        '<div class="th-card ' +
        (B.done ? 'done' : cmd === 'player' ? 'ply' : 'ai') +
        (B.mayday ? ' alert' : '') +
        '">' +
        '<div class="th-chd"><b>' +
        String.fromCharCode(65 + i) +
        ' 區 · ' +
        esc(tacHistSecShort(inc, B, i)) +
        '</b><span class="th-badge ' +
        (B.done ? 'done' : cmd) +
        '">' +
        (B.done ? '✓ 已完成' : cmd === 'player' ? '⚔ 親自指揮' : '🤖 AI 指揮官') +
        '</span></div>' +
        '<div class="sub">' +
        esc(tacHistSecName(inc, B, i)) +
        '</div>' +
        '<div class="th-meta">' +
        (fireP > 0 ? '<span>🔥 火勢 ' + fireP + '%</span>' : '') +
        (lk ? '<span style="color:var(--red)">☣ 洩漏中</span>' : '') +
        (rubUn > 0
          ? '<span style="color:var(--amb)">🧱 未支撐 ' + rubUn + ' 處</span>'
          : rubTot > 0
            ? '<span style="color:var(--grn)">🛡 瓦礫已支撐</span>'
            : '') +
        '<span>👥 待救 ' +
        left +
        (pts ? ' · 待送 ' + pts : '') +
        '</span><span>🚒 ' +
        us.length +
        ' 車 / ' +
        B.sq.length +
        ' 組</span>' +
        (B.mayday ? '<span style="color:var(--red);font-weight:700">🚨 MAYDAY</span>' : '') +
        '</div>' +
        '<div class="th-acts">' +
        '<button data-tsec="' +
        i +
        '">👁 巡視戰術板</button>' +
        (cmd === 'ai'
          ? '<button data-thtake="' + i + '" class="th-btn-take">⚔ Take Over 接管</button>'
          : '<button data-thai="' + i + '">🤖 交回 AI</button>') +
        '</div></div>';
    }
    h += '</div>';

    // Staging Area 待命集結區
    h +=
      '<div class="hd mt th-hdrow"><span>🅿 待命集結區（' +
      TAC_SDN[H.stageSide] +
      '側 · ' +
      staged.length +
      ' 車）</span>' +
      '<button data-thhold="1" class="th-mini' +
      (H.stageHold ? ' on' : '') +
      '" title="開啟時，新抵達現場的增援車輛先停靠待命集結區，由總指揮官指派前往分區">' +
      (H.stageHold ? '新車先集結：開' : '新車先集結：關') +
      '</button></div>';
    if (staged.length) {
      h +=
        '<div class="th-stg-top"><button data-thbal="1" class="th-btn-take" style="width:100%">⚡ 一鍵依專長平衡分派全部（' +
        staged.length +
        ' 輛）</button></div><div class="th-stg-list">';
      for (const u of staged) {
        h +=
          '<div class="th-urow"><div class="th-unm"><b>' +
          tacHistVehIc(u.code) +
          ' ' +
          esc(u.cs) +
          '</b><span>' +
          esc((CODE[u.code] && CODE[u.code].n) || u.code) +
          '</span></div><div class="th-ubtns">' +
          Bs.map(
            (B, i) =>
              '<button data-thsend="' +
              u.id +
              ':' +
              i +
              '"' +
              (B.done ? ' disabled' : '') +
              '>→ ' +
              esc(tacHistSecShort(inc, B, i)) +
              '</button>',
          ).join('') +
          '</div></div>';
      }
      h += '</div>';
    } else {
      h +=
        '<div class="sub">目前待命集結區無車輛。新抵達的增援車將自動於此報到，或可自下方分區調回車輛重新編組。</div>';
    }

    // 各分區已部署單位（可調回集結區）
    h += '<div class="hd mt">分區部署車輛（可調回集結區）</div><div class="th-dep">';
    for (let i = 0; i < Bs.length; i++) {
      const B = Bs[i],
        us = tacHistSecUnits(inc, i);
      h +=
        '<div class="th-dep-g"><div class="th-dep-h">' +
        esc(tacHistSecShort(inc, B, i)) +
        '（' +
        us.length +
        ' 車）</div>';
      if (!us.length) {
        h += '<div class="sub">尚無車輛部署</div>';
      } else {
        for (const u of us) {
          const why = tacHistCanRecall(inc, u);
          const mv = u.tsecT > S.t;
          h +=
            '<div class="th-urow"><span><b>' +
            tacHistVehIc(u.code) +
            ' ' +
            esc(u.cs) +
            '</b>' +
            (mv ? ' <i class="sub">（轉移中）</i>' : '') +
            '</span><button data-thret="' +
            u.id +
            '"' +
            (why ? ' disabled title="' + esc(why) + '"' : ' title="將此單位撤回待命集結區，供重新分派分區"') +
            '>↩ 調回集結區</button></div>';
        }
      }
      h += '</div>';
    }
    h += '</div>';
  }
  h += '</div>';
  return h;
}

// ===== 總指揮總覽：底部精簡指揮列 HTML =====
function tacHistBotHTML(inc) {
  const H = tacHistEnsure(inc);
  const Bs = tacHistBoards(inc);
  const staged = tacHistStageUnits(inc);
  const evTxt = H.evacSide
    ? '🚑 後送道：' + TAC_SDN[H.evacSide] + '側' + (H.evacSide !== H.stageSide ? '（分流加速）' : '（同側擁擠）')
    : '🚑 尚未指定後送路線';
  const stgTxt = staged.length
    ? '🅿 集結 ' +
      staged.length +
      ' 車（' +
      staged
        .slice(0, 4)
        .map((u) => u.cs)
        .join('、') +
      (staged.length > 4 ? '…' : '') +
      '）'
    : '🅿 集結 0 車';
  return (
    '<div class="th-bot">' +
    '<div class="th-bot-l"><b>🏛 總指揮模式</b><span>' +
    esc(stgTxt + ' · ' + evTxt) +
    '</span></div>' +
    '<div class="th-bot-r">' +
    '<button data-thauto="1" title="一鍵將指揮／醫療／照護設於上風側，並錯開集結區、後送道、聯訪與遺體區">🧭 上風分流</button>' +
    (staged.length ? '<button data-thbal="1" class="th-btn-take">⚡ 平衡分派</button>' : '') +
    Bs.map((B, i) => {
      const cmd = tacHistCmdOf(inc, B);
      return (
        '<button data-thtake="' +
        i +
        '" class="' +
        (cmd === 'player' ? 'on' : '') +
        '">' +
        (cmd === 'player' ? '⚔ 進入 ' : '⚔ 接管 ') +
        esc(tacHistSecShort(inc, B, i)) +
        '</button>'
      );
    }).join('') +
    '</div></div>'
  );
}

// 歷史性案件按鈕點擊處理（供 tac-view.js 統一分派）
function tacHistClick(inc, D) {
  if (!inc || !inc.tac) return false;
  if (D.thov) {
    tacHistOpenOverview(inc);
    return true;
  }
  if (D.thotab) {
    const H = tacHistEnsure(inc);
    if (H) H.ovTab = D.thotab;
    return true;
  }
  if (D.thside) {
    const [key, side] = String(D.thside).split(':');
    tacHistSetSide(inc, key, side);
    return true;
  }
  if (D.thauto) {
    tacHistAutoUpwind(inc);
    return true;
  }
  if (D.thmorg) {
    tacHistToggleMorgue(inc);
    return true;
  }
  if (D.thsup) {
    tacHistReqSupply(inc);
    return true;
  }
  if (D.thpress !== undefined && typeof tacHistPressPick === 'function') {
    tacHistPressPick(inc, +D.thpress);
    return true;
  }
  if (D.thtake !== undefined) {
    tacHistSetCmd(inc, +D.thtake, 'player');
    return true;
  }
  if (D.thai !== undefined) {
    tacHistSetCmd(inc, +D.thai, 'ai');
    return true;
  }
  if (D.thsend) {
    const [uid, sIdx] = String(D.thsend).split(':').map(Number);
    tacHistSendFromStage(inc, uid, sIdx);
    return true;
  }
  if (D.thret !== undefined) {
    tacHistRecallToStage(inc, +D.thret);
    return true;
  }
  if (D.thbal) {
    tacHistBalanceStage(inc);
    return true;
  }
  if (D.thhold) {
    const H = tacHistEnsure(inc);
    if (H) {
      H.stageHold = H.stageHold ? 0 : 1;
      msg = H.stageHold ? '新到增援車輛將先進入待命集結區' : '新到增援車輛將直接編入分區';
      if (!H.stageHold && tacHistStageUnits(inc).length) tacHistBalanceStage(inc);
    }
    return true;
  }
  return false;
}
