// 戰術指揮：歷史性案件模式互動總覽畫布繪製與點擊處理（由 tac-hist.js 拆出）
'use strict';
// ===== 總指揮總覽：互動戰區總覽畫布（含四側上風配置帶、後送引導走廊、Staging Area 與輜重面板） =====
function tacHistDrawOverview(g, W, H, inc, T) {
  const HS = tacHistEnsure(inc);
  const Bs = tacHistBoards(inc);
  const staged = tacHistStageUnits(inc);
  TAC.hits = [];

  // 背景底圖與戰術座標網格
  g.fillStyle = '#0b1118';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(125,179,232,.07)';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x < W; x += 36) {
    g.moveTo(x, 0);
    g.lineTo(x, H);
  }
  for (let y = 0; y < H; y += 36) {
    g.moveTo(0, y);
    g.lineTo(W, y);
  }
  g.stroke();

  const pad = Math.max(12, Math.min(20, W * 0.02));
  const hdrH = 42;

  // 頂部標題橫條
  g.fillStyle = 'rgba(15,23,34,.94)';
  g.fillRect(0, 0, W, hdrH);
  g.strokeStyle = 'rgba(232,163,58,.35)';
  g.beginPath();
  g.moveTo(0, hdrH);
  g.lineTo(W, hdrH);
  g.stroke();

  g.fillStyle = '#f8fafc';
  g.font = '700 13.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('🏛 歷史性案件・總指揮總覽  |  ' + (inc.nm || KIND[inc.k].n), pad, 15);
  g.fillStyle = '#94a3b8';
  g.font = '10.5px ' + FONT;
  g.fillText('點選分區卡片巡視或 Take Over；規劃上風設站、獨立後送路線、Staging Area 調派與輜重補給', pad, 31);

  // 右上角風向羅盤
  const B0 = Bs[0];
  if (B0 && typeof tacOWind === 'function') {
    const w = tacOWind(B0);
    const up = typeof tacUpSide === 'function' ? tacUpSide(B0) : null;
    const cy = 21;
    g.save();
    g.fillStyle = 'rgba(30,41,59,.9)';
    scRR(g, W - 214, 5, 202, 32, 6);
    g.fill();
    g.strokeStyle = 'rgba(56,189,248,.45)';
    g.lineWidth = 1;
    g.stroke();
    const ang = Math.atan2(w.d[1], w.d[0]);
    g.translate(W - 194, cy);
    g.rotate(ang);
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-8, 0);
    g.lineTo(8, 0);
    g.lineTo(3, -4);
    g.moveTo(8, 0);
    g.lineTo(3, 4);
    g.stroke();
    g.restore();

    g.fillStyle = '#bae6fd';
    g.font = '600 11px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(w.nm + (up ? ' · 上風' + TAC_SDN[up] + '側' : ''), W - 176, cy);
  }

  // ===== 四側戰區空間配置帶（北／南／西／東，含上風標記與後送專用道狀態） =====
  const barY = hdrH + 8;
  const barH = 38;
  const sideGap = 8;
  const autoW = 108;
  const sideW = (W - pad * 2 - autoW - sideGap * 4) / 4;
  const sides = ['n', 's', 'w', 'e'];
  for (let i = 0; i < 4; i++) {
    const s = sides[i];
    const sx = pad + i * (sideW + sideGap);
    const ws = tacHistWindStatus(inc, s);
    const tags = [];
    if (HS.stageSide === s) tags.push('🅿集結');
    if (HS.evacSide === s) tags.push('🚑後送道');
    if (HS.zones.icp === s) tags.push('🚩指揮');
    if (HS.zones.treat === s) tags.push('🩺醫療');
    if (HS.zones.rehab === s) tags.push('🥤照護');
    if (HS.zones.media === s) tags.push('🎙聯訪');
    if (HS.morgue.open && HS.zones.morgue === s) tags.push('🕯遺體');
    const badDown =
      ws === 'down' && tacHistHasPlume(inc) && (HS.zones.icp === s || HS.zones.treat === s || HS.zones.rehab === s);

    g.save();
    g.fillStyle = badDown ? 'rgba(127,29,29,.42)' : HS.evacSide === s ? 'rgba(6,78,59,.38)' : 'rgba(18,26,38,.88)';
    scRR(g, sx, barY, sideW, barH, 6);
    g.fill();
    g.strokeStyle = badDown
      ? '#ef4444'
      : HS.evacSide === s
        ? '#34d399'
        : ws === 'up'
          ? 'rgba(56,189,248,.55)'
          : 'rgba(148,163,184,.28)';
    g.lineWidth = badDown || HS.evacSide === s ? 1.5 : 1;
    g.stroke();

    g.fillStyle = ws === 'up' ? '#7dd3fc' : ws === 'down' ? '#fca5a5' : '#cbd5e1';
    g.font = '700 10.5px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(
      TAC_SDN[s] + '側 ' + (ws === 'up' ? '🟢上風' : ws === 'down' ? '🔴下風' : '🟡側風'),
      sx + 7,
      barY + 12,
      sideW - 14,
    );
    g.fillStyle = tags.length ? '#f1f5f9' : '#64748b';
    g.font = '10px ' + FONT;
    g.fillText(tags.length ? tags.join(' ') : '（空置方位）', sx + 7, barY + 27, sideW - 14);
    g.restore();
    TAC.hits.push({ t: 'hsite', x: sx, y: barY, w: sideW, h: barH });
  }
  // 右側「一鍵上風分流」快捷鈕
  const ax = W - pad - autoW;
  g.save();
  g.fillStyle = 'rgba(14,116,144,.88)';
  scRR(g, ax, barY, autoW, barH, 6);
  g.fill();
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '700 11px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('🧭 上風分流', ax + autoW / 2, barY + 13);
  g.fillStyle = '#bae6fd';
  g.font = '9.5px ' + FONT;
  g.fillText('一鍵最佳配置', ax + autoW / 2, barY + 27);
  g.restore();
  TAC.hits.push({ t: 'hauto', x: ax, y: barY, w: autoW, h: barH });

  // ===== 中段：各分區指揮卡片 =====
  const secTop = barY + barH + 12;
  const stgH = Math.max(122, Math.min(158, H * 0.28));
  const gapMid = 28;
  const secH = Math.max(150, H - secTop - stgH - gapMid - pad);
  const n = Math.max(1, Bs.length);
  const cardGap = 14;
  const cardW = Math.min(390, (W - pad * 2 - cardGap * (n - 1)) / n);
  const rowW = cardW * n + cardGap * (n - 1);
  const startX = (W - rowW) / 2;

  const stgY = secTop + secH + gapMid;
  const stgX = pad;
  const logiW = Math.max(220, Math.min(285, (W - pad * 2) * 0.32));
  const stgW = W - pad * 2 - logiW - 12;

  // 連接線（Staging Area -> 各分區）＋ 若有後送道則畫綠色後送動線標示
  for (let i = 0; i < n; i++) {
    const cx = startX + i * (cardW + cardGap) + cardW / 2;
    const y0 = stgY;
    const y1 = secTop + secH;
    const mv = inc.tacS ? tacSecRaw(inc).filter((u) => u.tsec === i && u.tsecT > S.t).length : 0;
    g.save();
    g.strokeStyle = mv ? 'rgba(251,191,36,.75)' : 'rgba(148,163,184,.3)';
    g.lineWidth = mv ? 2.2 : 1.4;
    g.setLineDash([6, 5]);
    g.lineDashOffset = -(T * 18) % 22;
    g.beginPath();
    g.moveTo(cx, y0);
    g.lineTo(cx, y1);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = mv ? '#fbbf24' : 'rgba(148,163,184,.5)';
    g.beginPath();
    g.moveTo(cx, y1 + 1);
    g.lineTo(cx - 5, y1 + 9);
    g.lineTo(cx + 5, y1 + 9);
    g.closePath();
    g.fill();
    if (mv) {
      const lb = '調派中 +' + mv;
      g.font = '600 10px ' + FONT;
      const tw = g.measureText(lb).width + 10;
      g.fillStyle = 'rgba(120,53,15,.92)';
      scRR(g, cx - tw / 2, (y0 + y1) / 2 - 8, tw, 16, 4);
      g.fill();
      g.fillStyle = '#fde68a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(lb, cx, (y0 + y1) / 2);
    }
    g.restore();
  }
  // 中央走廊：救護引導後送專用道狀態標籤
  if (HS.evacSide) {
    const evM = tacHistEvacMult(inc);
    const sep = HS.evacSide !== HS.stageSide;
    const elbl =
      '🚑 引導後送專用道（' +
      TAC_SDN[HS.evacSide] +
      '側 → 醫院）' +
      (sep ? ' · 裝載 +' + Math.round((1 / evM - 1) * 100) + '%' : ' · ⚠與集結同側');
    g.save();
    g.font = '600 10.5px ' + FONT;
    const tw = g.measureText(elbl).width + 16;
    const ex = W / 2 - tw / 2,
      ey = secTop + secH + 5;
    g.fillStyle = sep ? 'rgba(6,78,59,.92)' : 'rgba(120,53,15,.92)';
    scRR(g, ex, ey, tw, 18, 9);
    g.fill();
    g.strokeStyle = sep ? '#34d399' : '#f59e0b';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = sep ? '#a7f3d0' : '#fde68a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(elbl, W / 2, ey + 9);
    g.restore();
  }

  // 繪製各分區卡片
  for (let i = 0; i < n; i++) {
    const B = Bs[i];
    const x = startX + i * (cardW + cardGap);
    const y = secTop;
    const cmd = tacHistCmdOf(inc, B);
    const fire = tacSecFire(B);
    const fireR = B.peak > 0 ? Math.min(1, fire / Math.max(0.1, B.peak)) : fire > 0 ? 0.5 : 0;
    const left = tacSecLeft(B);
    const pts = B.pts.length;
    const lk = !!(B.leak && B.leak.on);
    const us = tacHistSecUnits(inc, i);

    g.save();
    g.fillStyle = B.done ? 'rgba(16,42,36,.85)' : 'rgba(18,26,38,.94)';
    scRR(g, x, y, cardW, secH, 10);
    g.fill();
    const borderCol = B.mayday
      ? 'rgba(239,68,68,' + (0.65 + 0.35 * Math.sin(T * 7)).toFixed(2) + ')'
      : B.done
        ? '#34d399'
        : cmd === 'player'
          ? '#f59e0b'
          : '#38bdf8';
    g.strokeStyle = borderCol;
    g.lineWidth = B.mayday || cmd === 'player' ? 2.2 : 1.4;
    g.stroke();

    // 頂部色條
    g.fillStyle = B.done ? 'rgba(52,211,153,.22)' : cmd === 'player' ? 'rgba(245,158,11,.22)' : 'rgba(56,189,248,.16)';
    scRR(g, x + 2, y + 2, cardW - 4, 34, 8);
    g.fill();

    // 分區代碼徽章
    g.fillStyle = B.done ? '#10b981' : cmd === 'player' ? '#f59e0b' : '#0284c7';
    scRR(g, x + 10, y + 8, 22, 22, 5);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '700 12px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String.fromCharCode(65 + i), x + 21, y + 19);

    g.fillStyle = '#f8fafc';
    g.font = '700 13px ' + FONT;
    g.textAlign = 'left';
    g.fillText(tacHistSecShort(inc, B, i), x + 40, y + 19, cardW - 140);

    const badge = B.done ? '✓ 完成' : cmd === 'player' ? '⚔ 親自指揮' : '🤖 AI 指揮官';
    g.font = '600 10.5px ' + FONT;
    const bw = g.measureText(badge).width + 12;
    g.fillStyle = B.done ? 'rgba(16,185,129,.28)' : cmd === 'player' ? 'rgba(245,158,11,.3)' : 'rgba(14,165,233,.28)';
    scRR(g, x + cardW - bw - 10, y + 9, bw, 20, 10);
    g.fill();
    g.fillStyle = B.done ? '#6ee7b7' : cmd === 'player' ? '#fde68a' : '#7dd3fc';
    g.textAlign = 'center';
    g.fillText(badge, x + cardW - bw / 2 - 10, y + 19);

    g.fillStyle = '#94a3b8';
    g.font = '11px ' + FONT;
    g.textAlign = 'left';
    g.fillText(tacHistSecName(inc, B, i), x + 12, y + 48, cardW - 24);

    // 火勢／災情熱度條
    const barX = x + 12,
      barY2 = y + 63,
      barW = cardW - 24;
    g.fillStyle = 'rgba(255,255,255,.08)';
    scRR(g, barX, barY2, barW, 8, 4);
    g.fill();
    if (fireR > 0.01) {
      g.fillStyle = fireR > 0.6 ? '#ef4444' : fireR > 0.25 ? '#f59e0b' : '#fb923c';
      scRR(g, barX, barY2, Math.max(6, barW * fireR), 8, 4);
      g.fill();
    } else if (B.done) {
      g.fillStyle = '#10b981';
      scRR(g, barX, barY2, barW, 8, 4);
      g.fill();
    }

    g.font = '600 11.5px ' + FONT;
    g.fillStyle = '#e2e8f0';
    const statY = y + 84;
    const fireTxt = fire >= 0.04 ? '🔥 火勢 ' + Math.round(fireR * 100) + '%' : lk ? '☣ 化學洩漏' : '✓ 無明火';
    g.fillText(fireTxt, x + 12, statY);
    g.fillText('👥 待救 ' + left + (pts ? ' · 待送 ' + pts : ''), x + Math.min(130, cardW * 0.44), statY);

    const vehY = y + 106;
    g.fillStyle = '#94a3b8';
    g.font = '10.5px ' + FONT;
    g.fillText('已部署：' + us.length + ' 車 / ' + B.sq.length + ' 組', x + 12, vehY);
    const maxPips = Math.min(us.length, Math.floor((cardW - 135) / 14));
    for (let k = 0; k < maxPips; k++) {
      const u = us[k];
      const px = x + 122 + k * 14;
      g.fillStyle =
        u.code === '91' || u.code === '95' || u.code === '99'
          ? '#e2e8f0'
          : u.code === '71' || u.code === '搜'
            ? '#f59e0b'
            : u.code === '51'
              ? '#a78bfa'
              : u.code === '41' || u.code === '指'
                ? '#38bdf8'
                : '#ef4444';
      scRR(g, px, vehY - 5, 10, 10, 2);
      g.fill();
    }
    if (us.length > maxPips) {
      g.fillStyle = '#cbd5e1';
      g.fillText('+' + (us.length - maxPips), x + 122 + maxPips * 14 + 2, vehY);
    }

    let infoY = y + 126;
    const rubUnC = B.sc && B.sc.k === 'collapse' ? B.cells.filter((x) => x.rub && !x.shore && x.vic > 0).length : 0;
    if (B.mayday || lk || (B.rtf && !B.rtf.cleared) || rubUnC > 0) {
      g.fillStyle = B.mayday || (B.rtf && !B.rtf.cleared) ? '#fca5a5' : '#fcd34d';
      g.font = '700 11px ' + FONT;
      g.fillText(
        B.mayday
          ? '🚨 MAYDAY 人員受困！建議立即接管'
          : B.rtf && !B.rtf.cleared
            ? '⚠ 現場高危威脅未排除（RTF 控場中）'
            : lk
              ? '☣ 熱區化學外洩中（需防護與除污）'
              : '🧱 瓦礫區尚有 ' + rubUnC + ' 處未支撐（須救助組先架設支撐）',
        x + 12,
        infoY,
        cardW - 24,
      );
      infoY += 18;
    }

    if (secH >= 195) {
      const boxY = infoY + 4;
      const boxH = Math.max(40, y + secH - 46 - boxY);
      g.fillStyle = 'rgba(11,17,24,.58)';
      scRR(g, x + 10, boxY, cardW - 20, boxH, 6);
      g.fill();
      g.strokeStyle = 'rgba(148,163,184,.16)';
      g.lineWidth = 1;
      g.stroke();

      g.fillStyle = '#94a3b8';
      g.font = '600 10.5px ' + FONT;
      g.textAlign = 'left';
      g.fillText('現場編組', x + 18, boxY + 14);
      g.fillStyle = '#e2e8f0';
      g.font = '11px ' + FONT;
      const csTxt = us.length
        ? us
            .slice(0, 6)
            .map((u) => u.cs)
            .join(' · ') + (us.length > 6 ? ' +' + (us.length - 6) : '')
        : '尚無車輛部署（可自集結區調派）';
      g.fillText(csTxt, x + 18, boxY + 30, cardW - 36);

      if (boxH >= 64) {
        const stns = Object.keys(B.st || {})
          .filter((k) => B.st[k])
          .map((k) => (typeof tacStnLabel === 'function' ? tacStnLabel(k, inc, B) : k));
        g.fillStyle = '#94a3b8';
        g.font = '600 10.5px ' + FONT;
        g.fillText('已設站點（ICS）', x + 18, boxY + 50);
        g.fillStyle = stns.length ? '#6ee7b7' : '#64748b';
        g.font = '11px ' + FONT;
        g.fillText(stns.length ? stns.join(' · ') : '尚未開設站點', x + 18, boxY + 66, cardW - 36);
      }
      if (boxH >= 100) {
        g.fillStyle = '#94a3b8';
        g.font = '600 10.5px ' + FONT;
        g.fillText('分區指揮備註', x + 18, boxY + 86);
        g.fillStyle = cmd === 'player' ? '#fde68a' : '#7dd3fc';
        g.font = '10.5px ' + FONT;
        g.fillText(
          cmd === 'player'
            ? '由總指揮直接接管中，分區 AI 已暫停自動調度'
            : '分區 AI 指揮官正自動指揮搶救與搜救，隨時可 Take Over',
          x + 18,
          boxY + 102,
          cardW - 36,
        );
      }
    }

    // 底部兩個互動按鈕
    const btnH = 28;
    const btnY = y + secH - btnH - 10;
    const btnW = (cardW - 30) / 2;

    g.fillStyle = 'rgba(30,41,59,.95)';
    scRR(g, x + 10, btnY, btnW, btnH, 6);
    g.fill();
    g.strokeStyle = 'rgba(148,163,184,.5)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#e2e8f0';
    g.font = '600 11.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('👁 進入巡視', x + 10 + btnW / 2, btnY + btnH / 2);
    TAC.hits.push({ t: 'hsec', i, x: x + 10, y: btnY, w: btnW, h: btnH });

    const rx = x + 20 + btnW;
    g.fillStyle = cmd === 'ai' ? 'rgba(217,119,6,.9)' : 'rgba(14,116,144,.85)';
    scRR(g, rx, btnY, btnW, btnH, 6);
    g.fill();
    g.strokeStyle = cmd === 'ai' ? '#fbbf24' : '#38bdf8';
    g.stroke();
    g.fillStyle = '#fff';
    g.fillText(cmd === 'ai' ? '⚔ Take Over' : '🤖 交回 AI', rx + btnW / 2, btnY + btnH / 2);
    TAC.hits.push({ t: cmd === 'ai' ? 'htake' : 'hai', i, x: rx, y: btnY, w: btnW, h: btnH });

    TAC.hits.push({ t: 'hsec', i, x, y, w: cardW, h: secH - btnH - 12 });
    g.restore();
  }

  // ===== 下半左側：Staging Area 待命集結區停車坪 =====
  g.save();
  g.fillStyle = '#171c22';
  scRR(g, stgX, stgY, stgW, stgH, 10);
  g.fill();
  g.strokeStyle = staged.length ? 'rgba(251,191,36,.7)' : 'rgba(148,163,184,.35)';
  g.lineWidth = 1.6;
  g.setLineDash([8, 5]);
  g.stroke();
  g.setLineDash([]);

  g.fillStyle = '#fbbf24';
  g.font = '700 12px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(
    '🅿 STAGING AREA · 待命集結區（' + TAC_SDN[HS.stageSide] + '側 · 待命 ' + staged.length + ' 輛）',
    stgX + 12,
    stgY + 17,
    stgW - 140,
  );

  if (staged.length) {
    const bw = 116,
      bh = 22,
      bx = stgX + stgW - bw - 10,
      by = stgY + 6;
    g.fillStyle = 'rgba(217,119,6,.9)';
    scRR(g, bx, by, bw, bh, 5);
    g.fill();
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#fff';
    g.font = '600 10.5px ' + FONT;
    g.textAlign = 'center';
    g.fillText('⚡ 一鍵平衡分派', bx + bw / 2, by + bh / 2);
    TAC.hits.push({ t: 'hbal', x: bx, y: by, w: bw, h: bh });
  }

  const bayTop = stgY + 34;
  const bayH = stgH - 42;
  const slots = Math.max(5, Math.min(10, Math.floor((stgW - 20) / 62)));
  const slotW = (stgW - 20) / slots;
  for (let k = 0; k < slots; k++) {
    const sx = stgX + 10 + k * slotW;
    g.strokeStyle = 'rgba(251,191,36,.2)';
    g.lineWidth = 1;
    g.strokeRect(sx + 3, bayTop, slotW - 6, bayH);
    const u = staged[k];
    if (u) {
      const vx = sx + slotW / 2;
      const vy = bayTop + bayH * 0.43;
      const vlen = Math.min(bayH * 0.56, 36);
      const vwid = Math.min(slotW * 0.44, 15);
      if (typeof tacVeh === 'function') {
        g.save();
        g.translate(vx, vy);
        g.rotate(-Math.PI / 2);
        tacVeh(g, u, T, vlen, vwid, 0);
        g.restore();
      } else {
        g.fillStyle = '#ef4444';
        scRR(g, vx - vwid / 2, vy - vlen / 2, vwid, vlen, 3);
        g.fill();
      }
      g.fillStyle = '#e2e8f0';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText(u.cs, vx, bayTop + bayH - 3, slotW - 8);
    }
  }
  if (!staged.length) {
    g.fillStyle = 'rgba(148,163,184,.72)';
    g.font = '11.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(
      '新抵達現場的增援將自動於此集結報到，也可自右側調回分區車輛',
      stgX + stgW / 2,
      bayTop + bayH / 2,
      stgW - 24,
    );
  }
  g.restore();

  // ===== 下半右側：戰區輜重與遺體暫置狀態面板 =====
  const lx = stgX + stgW + 12;
  const L = HS.logi;
  g.save();
  g.fillStyle = 'rgba(18,26,38,.94)';
  scRR(g, lx, stgY, logiW, stgH, 10);
  g.fill();
  const lowAny = Math.min(L.air, L.med, L.rehab) <= 25;
  g.strokeStyle = lowAny ? '#f59e0b' : 'rgba(56,189,248,.45)';
  g.lineWidth = 1.4;
  g.stroke();

  g.fillStyle = '#7dd3fc';
  g.font = '700 12px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('📦 戰區輜重與後勤', lx + 12, stgY + 17);

  // 遺體暫置處狀態小徽章
  const mTxt = HS.morgue.open
    ? '🕯 暫置 ' + HS.morgue.bodies
    : HS.morgue.exposed > 0
      ? '⚠ 未安置 ' + HS.morgue.exposed
      : '🕯 暫置未開';
  g.font = '600 10px ' + FONT;
  g.fillStyle = HS.morgue.exposed > 0 ? '#fca5a5' : HS.morgue.open ? '#6ee7b7' : '#94a3b8';
  g.textAlign = 'right';
  g.fillText(mTxt, lx + logiW - 12, stgY + 17);

  const items = [
    ['🫧 氣瓶', L.air],
    ['🩺 醫療', L.med],
    ['🥤 飲水', L.rehab],
  ];
  for (let i = 0; i < items.length; i++) {
    const [nm, val] = items[i];
    const ry = stgY + 38 + i * 21;
    const col = val <= 20 ? '#ef4444' : val <= 45 ? '#f59e0b' : '#34d399';
    g.fillStyle = '#e2e8f0';
    g.font = '600 10.5px ' + FONT;
    g.textAlign = 'left';
    g.fillText(nm, lx + 12, ry);
    const bx = lx + 68,
      bw2 = logiW - 116;
    g.fillStyle = 'rgba(255,255,255,.08)';
    scRR(g, bx, ry - 4, bw2, 8, 4);
    g.fill();
    g.fillStyle = col;
    scRR(g, bx, ry - 4, Math.max(4, bw2 * (val / 100)), 8, 4);
    g.fill();
    g.fillStyle = col;
    g.textAlign = 'right';
    g.fillText(Math.round(val) + '%', lx + logiW - 12, ry);
  }

  // 底部補給車請求按鈕
  const sbH = 24,
    sbY = stgY + stgH - sbH - 9,
    sbW = logiW - 24;
  g.fillStyle = L.reqT > 0 ? 'rgba(30,41,59,.95)' : 'rgba(217,119,6,.9)';
  scRR(g, lx + 12, sbY, sbW, sbH, 5);
  g.fill();
  g.strokeStyle = L.reqT > 0 ? '#38bdf8' : '#fbbf24';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '600 11px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(
    L.reqT > 0 ? '🚚 輜重補給車途中（' + Math.ceil(L.reqT) + 's）' : '🚚 請求後勤輜重補給',
    lx + logiW / 2,
    sbY + sbH / 2,
  );
  if (L.reqT <= 0) TAC.hits.push({ t: 'hsup', x: lx + 12, y: sbY, w: sbW, h: sbH });
  g.restore();
}

// 總覽畫布點擊處理
function tacHistCanvasClick(inc, hit) {
  if (!hit || !inc) return false;
  if (hit.t === 'hsec') {
    tacHistInspect(inc, hit.i);
    tacUI();
    return true;
  }
  if (hit.t === 'htake') {
    tacHistSetCmd(inc, hit.i, 'player');
    tacUI();
    return true;
  }
  if (hit.t === 'hai') {
    tacHistSetCmd(inc, hit.i, 'ai');
    tacUI();
    return true;
  }
  if (hit.t === 'hbal') {
    tacHistBalanceStage(inc);
    tacUI();
    return true;
  }
  if (hit.t === 'hauto') {
    tacHistAutoUpwind(inc);
    tacUI();
    return true;
  }
  if (hit.t === 'hsup') {
    tacHistReqSupply(inc);
    tacUI();
    return true;
  }
  if (hit.t === 'hsite') {
    const H = tacHistEnsure(inc);
    if (H) H.ovTab = 'site';
    tSideH = '';
    tacUI();
    return true;
  }
  return false;
}
