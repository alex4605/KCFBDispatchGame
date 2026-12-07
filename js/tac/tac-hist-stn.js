// 戰術指揮：歷史性案件 9 種站點專屬 2D 俯視圖（依實際開設場地差分建築與設施）
// 含醫療站門口二次檢傷＋純俯視照護圖＋右側紅黃綠醫療官與後送官併車排程、照護區人員編組出入、氣瓶暨輜重區搬運距離、集結區志工、家屬等候區、降落場直升機、聯訪處突發事件（全中立職稱）
'use strict';

// 進入某已設置站點的專屬 2D 俯視圖
function tacHistOpenStation(inc, stnKey) {
  const H = tacHistEnsure(inc);
  if (!H) return false;
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);
  const sp = typeof tacHistSpaceOf === 'function' ? tacHistSpaceOf(inc, stnKey) : null;
  if (!sp) {
    const meta = typeof tacHistStnMeta === 'function' ? tacHistStnMeta(stnKey) : null;
    msg = '請先將「' + (meta ? meta.n : stnKey) + '」拖放至周邊空間，再進入 2D 視圖';
    return false;
  }
  H.view = 'stn';
  H.stnView = stnKey;
  TAC.sq = null;
  TAC.ms = [];
  TAC.ord = null;
  TAC.pin = null;
  TAC.hov = null;
  tTopH = tWarnH = tSideH = tBotH = '';
  return true;
}

// 繪製站點 2D 視圖外部的真實都會周邊環境（前方聯外柏油馬路＋斑馬線＋警戒錐／巡邏車＋左右與後方無關民宅屋頂與小巷）
function tacHistDrawStnSurroundings(g, sp, W, H, hdrH, botY, ax, ay, aw, ah, T) {
  const seed = ((sp.gx || 0) + 2) * 37 + ((sp.gy || 0) + 3) * 53;
  g.save();
  g.beginPath();
  g.rect(0, hdrH, W, Math.max(1, botY - hdrH));
  g.clip();

  // 底層人行道與街廓鋪面
  g.fillStyle = '#141c27';
  g.fillRect(0, hdrH, W, Math.max(1, botY - hdrH));

  // 1) 上方、左側、右側：無關鄰近民宅公寓與透天屋頂（營造真實街區包圍感）
  const topH = Math.max(0, ay - hdrH - 6);
  const leftW = Math.max(0, ax - 10);
  const rightX = ax + aw + 10;
  const rightW = Math.max(0, W - rightX);
  const roadTop = ay + ah + 8;
  const roadH = Math.max(16, botY - roadTop);

  if (typeof tacHistDrawUrbanBlock === 'function') {
    if (topH >= 16) {
      const cols = Math.max(3, Math.floor(W / 120));
      const cw = W / cols;
      for (let i = 0; i < cols; i++) {
        tacHistDrawUrbanBlock(g, i * cw, hdrH + 1, cw, topH, seed + i * 17, { outer: true });
      }
    }
    if (leftW >= 20) {
      const rows = Math.max(2, Math.floor((roadTop - hdrH) / 96));
      const rh = (roadTop - ay + 6) / rows;
      for (let r = 0; r < rows; r++) {
        tacHistDrawUrbanBlock(g, 0, ay - 6 + r * rh, leftW, rh, seed + 40 + r * 19, { outer: true });
      }
    }
    if (rightW >= 20) {
      const rows = Math.max(2, Math.floor((roadTop - hdrH) / 96));
      const rh = (roadTop - ay + 6) / rows;
      for (let r = 0; r < rows; r++) {
        tacHistDrawUrbanBlock(g, rightX, ay - 6 + r * rh, rightW, rh, seed + 80 + r * 23, { outer: true });
      }
    }
  }

  // 2) 前方（南側）真實聯外柏油道路＋雙黃線＋人行道斑馬線＋警示錐＋外圍通行車流
  if (roadH >= 14) {
    if (typeof tacHistDrawArterialRoad === 'function') {
      tacHistDrawArterialRoad(g, 0, roadTop, W, roadH, true, 1, '', T, seed + 120);
    } else {
      g.fillStyle = '#161d26';
      g.fillRect(0, roadTop, W, roadH);
    }
    // 對應大門的白色斑馬線
    const gateX = ax + aw * 0.5;
    g.fillStyle = 'rgba(226,232,240,.32)';
    for (let dy = 4; dy < roadH - 5; dy += 5) {
      g.fillRect(gateX - 18, roadTop + dy, 36, 2.5);
    }
    // 站點門前交通管制三角錐與警備巡邏車剪影
    for (const dx of [-46, -34, 34, 46]) {
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(gateX + dx, roadTop + 4, 2.5, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(gateX + dx, roadTop + 4, 1, 0, TAU);
      g.fill();
    }
    // 路邊停靠警戒巡邏車（閃爍藍紅微光）
    if (sp.police > 0 && roadH >= 22) {
      const px = ax + 34;
      const py = roadTop + Math.min(11, roadH * 0.35);
      g.save();
      g.translate(px, py);
      g.fillStyle = 'rgba(0,0,0,.4)';
      scRR(g, -9, -4, 18, 8.5, 2);
      g.fill();
      g.fillStyle = '#f8fafc';
      scRR(g, -9.5, -4.5, 19, 8.5, 2);
      g.fill();
      g.fillStyle = '#1e293b';
      g.fillRect(-9.5, -4.5, 4.5, 8.5);
      g.fillRect(5, -4.5, 4.5, 8.5);
      const fl = Math.sin(T * 14) > 0;
      g.fillStyle = fl ? '#ef4444' : '#38bdf8';
      g.fillRect(-1.5, -3.6, 3, 3.4);
      g.fillStyle = fl ? '#38bdf8' : '#ef4444';
      g.fillRect(-1.5, 0.2, 3, 3.4);
      g.fillStyle = fl ? 'rgba(239,68,68,.24)' : 'rgba(56,189,248,.24)';
      g.beginPath();
      g.arc(0, 0, 10, 0, TAU);
      g.fill();
      g.restore();
    }
    // 路名與聯外方向淡字
    g.fillStyle = 'rgba(148,163,184,.48)';
    g.font = '600 9px ' + FONT;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillText('⇄ 聯外幹道（救護／補給動線）', W - 14, roadTop + roadH * 0.56);
  }

  // 3) 場地外人行道四角行道樹與停放機車點綴
  if (typeof tacHistDrawTree2D === 'function') {
    if (leftW >= 18) {
      tacHistDrawTree2D(g, ax - 12, ay + 18, 7.5, seed + 1);
      tacHistDrawTree2D(g, ax - 12, ay + ah - 18, 7.5, seed + 2);
    }
    if (rightW >= 18) {
      tacHistDrawTree2D(g, ax + aw + 12, ay + 18, 7.5, seed + 3);
      tacHistDrawTree2D(g, ax + aw + 12, ay + ah - 18, 7.5, seed + 4);
    }
  }
  if (typeof tacHistDrawParkedCar === 'function' && leftW >= 22) {
    tacHistDrawParkedCar(g, ax - 7, ay + ah * 0.44, Math.PI / 2, seed + 9, true);
    tacHistDrawParkedCar(g, ax - 7, ay + ah * 0.52, Math.PI / 2, seed + 10, true);
  }
  g.restore();
}

// 繪製站點進駐之周邊空間建築底紋（支援全部 8 種常規空間 + 8 種案類專屬地標，含立體陰影與材質細節）
function tacHistDrawSpaceShell(g, sp, ax, ay, aw, ah, T) {
  g.save();
  const floorCols = {
    school: '#193226',
    parking: '#232830',
    plaza: '#292c36',
    clinic: '#1a2f3c',
    shop: '#2d241f',
    hall: '#252b38',
    park: '#172e22',
    underpass: '#202127',
    substation: '#242331',
    stationhall: '#1e2c3c',
    mrtplaza: '#232b38',
    stadium: '#1c3030',
    containeryard: '#25262b',
    pier: '#1a2d36',
    terminal: '#1e2c3d',
    overpass: '#21242c',
  };
  // 建築外圍微落影
  g.fillStyle = 'rgba(2,6,14,.55)';
  scRR(g, ax + 4, ay + 5, aw, ah, 10);
  g.fill();

  g.fillStyle = floorCols[sp.ty] || '#1c2430';
  scRR(g, ax, ay, aw, ah, 10);
  g.fill();
  g.strokeStyle = sp.indoor ? '#38bdf8' : 'rgba(148,163,184,.58)';
  g.lineWidth = sp.indoor ? 3.2 : 1.8;
  g.stroke();

  g.beginPath();
  scRR(g, ax + 1, ay + 1, aw - 2, ah - 2, 9);
  g.clip();

  if (sp.ty === 'school' || sp.ty === 'stadium') {
    // 操場草坪條紋＋PU 跑道分道線＋看台
    g.fillStyle = 'rgba(34,197,94,.06)';
    for (let x = ax + 36; x < ax + aw - 36; x += 28) {
      g.fillRect(x, ay + 28, 14, ah - 56);
    }
    g.strokeStyle = sp.ty === 'school' ? 'rgba(194,85,68,.54)' : 'rgba(56,189,248,.34)';
    g.lineWidth = 20;
    scRR(g, ax + 24, ay + 24, aw - 48, ah - 48, Math.min(aw, ah) * 0.22);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.2)';
    g.lineWidth = 1;
    scRR(g, ax + 17, ay + 17, aw - 34, ah - 34, Math.min(aw, ah) * 0.24);
    g.stroke();
    scRR(g, ax + 24, ay + 24, aw - 48, ah - 48, Math.min(aw, ah) * 0.22);
    g.stroke();
    scRR(g, ax + 31, ay + 31, aw - 62, ah - 62, Math.min(aw, ah) * 0.2);
    g.stroke();
    // 司令台／看台陰影
    g.fillStyle = 'rgba(148,163,184,.16)';
    g.fillRect(ax + aw * 0.28, ay + 2, aw * 0.44, 10);
  } else if (sp.ty === 'parking') {
    g.strokeStyle = 'rgba(226,232,240,.18)';
    g.lineWidth = 1.5;
    for (let x = ax + 36; x < ax + aw - 24; x += 48) {
      g.beginPath();
      g.moveTo(x, ay + 12);
      g.lineTo(x, ay + 54);
      g.moveTo(x, ay + ah - 12);
      g.lineTo(x, ay + ah - 54);
      g.stroke();
      // 黃黑輪檔
      g.fillStyle = 'rgba(250,204,21,.28)';
      g.fillRect(x + 8, ay + 16, 28, 3);
      g.fillRect(x + 8, ay + ah - 19, 28, 3);
    }
    g.setLineDash([8, 8]);
    g.strokeStyle = 'rgba(251,191,36,.3)';
    g.beginPath();
    g.moveTo(ax + 16, ay + ah / 2);
    g.lineTo(ax + aw - 16, ay + ah / 2);
    g.stroke();
    g.setLineDash([]);
  } else if (
    sp.ty === 'clinic' ||
    sp.ty === 'hall' ||
    sp.ty === 'shop' ||
    sp.ty === 'stationhall' ||
    sp.ty === 'terminal'
  ) {
    g.strokeStyle = 'rgba(255,255,255,.065)';
    g.lineWidth = 1;
    const step = sp.ty === 'clinic' ? 24 : 32;
    g.beginPath();
    for (let x = ax + step; x < ax + aw; x += step) {
      g.moveTo(x, ay);
      g.lineTo(x, ay + ah);
    }
    for (let y = ay + step; y < ay + ah; y += step) {
      g.moveTo(ax, y);
      g.lineTo(ax + aw, y);
    }
    g.stroke();
    // 室內結構柱（四角與中柱）
    g.fillStyle = 'rgba(148,163,184,.28)';
    for (const [px, py] of [
      [ax + 8, ay + 8],
      [ax + aw - 16, ay + 8],
      [ax + 8, ay + ah - 16],
      [ax + aw - 16, ay + ah - 16],
    ]) {
      g.fillRect(px, py, 8, 8);
    }
    // 商店頂部櫥窗與騎樓標記
    if (sp.ty === 'shop') {
      g.fillStyle = 'rgba(217,119,6,.25)';
      g.fillRect(ax, ay, aw, 10);
      g.fillStyle = 'rgba(255,255,255,.2)';
      for (let x = ax + 8; x < ax + aw - 8; x += 18) g.fillRect(x, ay, 8, 10);
    }
    // 室內空調抗煙標示
    g.fillStyle = 'rgba(56,189,248,.16)';
    scRR(g, ax + aw - 110, ay + 10, 98, 20, 4);
    g.fill();
    g.fillStyle = '#7dd3fc';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('❄ 室內空調抗煙', ax + aw - 61, ay + 20);
  } else if (sp.ty === 'park') {
    g.fillStyle = 'rgba(148,163,184,.15)';
    g.fillRect(ax + aw * 0.44, ay, aw * 0.12, ah);
    g.fillRect(ax, ay + ah * 0.45, aw, ah * 0.1);
    const trees = [
      [ax + 24, ay + 24, 18],
      [ax + aw - 26, ay + 28, 19],
      [ax + 28, ay + ah - 26, 17],
      [ax + aw - 28, ay + ah - 24, 18],
    ];
    trees.forEach(([tx, ty, tr], ti) => {
      if (typeof tacHistDrawTree2D === 'function') tacHistDrawTree2D(g, tx, ty, tr, ti * 13 + 7);
      else {
        g.fillStyle = 'rgba(34,197,94,.22)';
        g.beginPath();
        g.arc(tx, ty, tr, 0, TAU);
        g.fill();
      }
    });
  } else if (sp.ty === 'underpass' || sp.ty === 'overpass') {
    g.fillStyle = 'rgba(0,0,0,.28)';
    for (let i = 0; i < 3; i++) {
      g.fillRect(ax + 18 + i * ((aw - 72) / 2), ay + 14, 24, 24);
      g.fillRect(ax + 18 + i * ((aw - 72) / 2), ay + ah - 38, 24, 24);
    }
    g.strokeStyle = 'rgba(148,163,184,.14)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(ax, ay + ah * 0.5);
    g.lineTo(ax + aw, ay + ah * 0.5);
    g.stroke();
  } else if (sp.ty === 'plaza' || sp.ty === 'mrtplaza') {
    g.strokeStyle = 'rgba(226,232,240,.11)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(ax + aw / 2, ay + ah / 2, Math.min(aw, ah) * 0.36, 0, TAU);
    g.arc(ax + aw / 2, ay + ah / 2, Math.min(aw, ah) * 0.21, 0, TAU);
    g.stroke();
    // 放射狀石板線
    g.strokeStyle = 'rgba(226,232,240,.05)';
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * TAU;
      g.beginPath();
      g.moveTo(ax + aw / 2, ay + ah / 2);
      g.lineTo(ax + aw / 2 + Math.cos(ang) * aw * 0.48, ay + ah / 2 + Math.sin(ang) * ah * 0.48);
      g.stroke();
    }
  } else if (sp.ty === 'containeryard') {
    const drawCtn = (cx, cy, cw, ch, col) => {
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(cx + 3, cy + 3, cw, ch);
      g.fillStyle = col;
      g.fillRect(cx, cy, cw, ch);
      g.strokeStyle = 'rgba(255,255,255,.15)';
      g.lineWidth = 0.8;
      for (let rx = cx + 5; rx < cx + cw - 3; rx += 6) {
        g.beginPath();
        g.moveTo(rx, cy + 1);
        g.lineTo(rx, cy + ch - 1);
        g.stroke();
      }
    };
    drawCtn(ax + 14, ay + 14, 66, 24, 'rgba(234,88,12,.36)');
    drawCtn(ax + aw - 82, ay + ah - 38, 68, 24, 'rgba(37,99,235,.36)');
  } else if (sp.ty === 'pier') {
    g.fillStyle = 'rgba(14,116,144,.34)';
    g.fillRect(ax, ay, aw, 20);
    g.strokeStyle = 'rgba(125,211,252,.28)';
    g.lineWidth = 1;
    for (let x = ax + 14; x < ax + aw - 14; x += 38) {
      g.beginPath();
      g.moveTo(x + Math.sin(T * 1.4 + x) * 3, ay + 9);
      g.lineTo(x + 18 + Math.sin(T * 1.4 + x) * 3, ay + 9);
      g.stroke();
    }
    g.strokeStyle = 'rgba(250,204,21,.45)';
    g.setLineDash([8, 6]);
    g.beginPath();
    g.moveTo(ax, ay + 22);
    g.lineTo(ax + aw, ay + 22);
    g.stroke();
    g.setLineDash([]);
  } else if (sp.ty === 'substation') {
    g.strokeStyle = 'rgba(250,204,21,.28)';
    g.lineWidth = 1.5;
    g.strokeRect(ax + 14, ay + 14, 54, 42);
    g.strokeRect(ax + aw - 68, ay + 14, 54, 42);
    g.fillStyle = 'rgba(148,163,184,.25)';
    g.fillRect(ax + 22, ay + 22, 16, 26);
    g.fillRect(ax + 44, ay + 22, 16, 26);
  }

  // 下風露天煙霧飄移提醒
  if (
    !sp.indoor &&
    typeof tacHistHasPlume === 'function' &&
    tacHistHasPlume(TAC.id ? S.inc.find((i) => i.id === TAC.id) : null)
  ) {
    const inc = S.inc.find((i) => i.id === TAC.id);
    if (inc && tacHistWindStatus(inc, sp.side) === 'down') {
      g.fillStyle = 'rgba(148,163,184,.14)';
      for (let i = 0; i < 4; i++) {
        const sx = ax + ((T * 24 + i * 130) % (aw + 120)) - 60;
        const sy = ay + 40 + i * ((ah - 80) / 3);
        g.beginPath();
        g.ellipse(sx, sy, 75, 22, 0.12, 0, TAU);
        g.fill();
      }
    }
  }
  g.restore();

  // 出入口警戒口
  const exitPts = [
    [ax + aw * 0.5, ay, 'n'],
    [ax + aw * 0.5, ay + ah, 's'],
    [ax, ay + ah * 0.5, 'w'],
    [ax + aw, ay + ah * 0.5, 'e'],
  ].slice(0, Math.max(1, sp.exits || 1));
  const polNeed = typeof tacHistSpacePolNeed === 'function' ? tacHistSpacePolNeed(sp) : 1;
  const polHave = sp.police || 0;
  const guardedCnt = polHave >= polNeed ? exitPts.length : Math.min(exitPts.length, polHave * 2);

  exitPts.forEach(([ex, ey, dir], idx) => {
    const horiz = dir === 'n' || dir === 's';
    g.save();
    g.fillStyle = '#0e1520';
    if (horiz) g.fillRect(ex - 26, ey - 4, 52, 8);
    else g.fillRect(ex - 4, ey - 26, 8, 52);

    const guarded = idx < guardedCnt;
    g.strokeStyle = guarded ? '#fbbf24' : '#ef4444';
    g.lineWidth = 2;
    g.setLineDash([5, 4]);
    g.beginPath();
    if (horiz) {
      g.moveTo(ex - 24, ey);
      g.lineTo(ex + 24, ey);
    } else {
      g.moveTo(ex, ey - 24);
      g.lineTo(ex, ey + 24);
    }
    g.stroke();
    g.setLineDash([]);

    const ox = dir === 'w' ? ex - 13 : dir === 'e' ? ex + 13 : ex;
    const oy = dir === 'n' ? ey - 12 : dir === 's' ? ey + 12 : ey;
    if (guarded) {
      g.fillStyle = '#1d4ed8';
      g.beginPath();
      g.arc(ox, oy, 6, 0, TAU);
      g.fill();
      g.strokeStyle = '#93c5fd';
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(ox + (horiz ? 13 : 0), oy + (horiz ? 0 : 13), 3, 0, TAU);
      g.fill();
    } else {
      const wob = Math.sin(T * 3 + idx) * 2;
      for (let k = -1; k <= 1; k += 2) {
        g.fillStyle = '#fca5a5';
        g.beginPath();
        g.arc(ox + (horiz ? k * 9 + wob : 0), oy + (horiz ? 0 : k * 9 + wob), 4.2, 0, TAU);
        g.fill();
      }
    }
    g.restore();
  });
}

// 繪製 2D 俯視人員小圓點（含地面落影、雙肩反光條與頭盔帽簷高光）
function tacHistDrawPerson2D(g, x, y, coatCol, helmetCol, ang) {
  g.save();
  g.translate(x, y);
  g.rotate(ang || 0);
  // 地面微落影
  g.fillStyle = 'rgba(0,0,0,.38)';
  g.beginPath();
  g.ellipse(1.2, 1.5, 6.8, 4.6, 0, 0, TAU);
  g.fill();
  // 肩背制服
  g.fillStyle = coatCol;
  scRR(g, -7, -4.5, 14, 9, 4);
  g.fill();
  // 細微肩部反光飾條
  g.fillStyle = 'rgba(255,255,255,.26)';
  g.fillRect(-5.8, -1.2, 2.2, 2.4);
  g.fillRect(3.6, -1.2, 2.2, 2.4);
  // 頭盔本體與受光弧
  g.fillStyle = helmetCol;
  g.beginPath();
  g.arc(0, 0, 4.2, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(15,23,42,.45)';
  g.lineWidth = 0.7;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.arc(-1.1, -1.1, 1.5, 0, TAU);
  g.fill();
  g.restore();
}

// 繪製 2D 俯視擔架／病床與躺臥患者＋旁側照護者（醫療站純視覺俯視圖，含擔架把手、點滴架與陰影細節）
function tacHistDrawBed2D(g, x, y, w, h, p, sevCol, isClinic, isSel, T) {
  g.save();
  // 床底落影
  g.fillStyle = 'rgba(0,0,0,.38)';
  scRR(g, x + 1.5, y + 2, w, h, 4);
  g.fill();
  // 擔架兩端鋁合金握把
  g.fillStyle = '#94a3b8';
  g.fillRect(x - 2.5, y + 3, 2.5, 2.2);
  g.fillRect(x - 2.5, y + h - 5.2, 2.5, 2.2);
  g.fillRect(x + w, y + 3, 2.5, 2.2);
  g.fillRect(x + w, y + h - 5.2, 2.5, 2.2);

  // 病床／擔架底座
  g.fillStyle = isClinic ? '#e2e8f0' : '#334155';
  scRR(g, x, y, w, h, 4);
  g.fill();
  g.strokeStyle = isSel ? '#38bdf8' : p ? sevCol : 'rgba(148,163,184,.35)';
  g.lineWidth = isSel ? 2.2 : p ? 1.5 : 1;
  g.stroke();

  // 枕頭
  g.fillStyle = isClinic ? '#cbd5e1' : '#475569';
  scRR(g, x + 3, y + 4, 7, h - 8, 2);
  g.fill();

  if (p) {
    // 躺臥傷患俯視人形（含保暖毛毯折線）
    g.fillStyle = sevCol;
    scRR(g, x + 13, y + 5, Math.max(12, w - 20), h - 10, 4);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x + 17, y + 5.5);
    g.lineTo(x + 17, y + h - 5.5);
    g.stroke();
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(x + 9, y + h / 2, 4.2, 0, TAU);
    g.fill();

    // 若已穩傷或已配對併車，加上點滴架與輸液袋標記
    if (p.stabilized || p.treatProg > 0.6) {
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + w - 4, y + 4);
      g.lineTo(x + w - 8, y + 8);
      g.stroke();
      g.fillStyle = '#38bdf8';
      g.beginPath();
      g.arc(x + w - 4, y + 4, 2.6, 0, TAU);
      g.fill();
    }
    if (p.pairId) {
      g.fillStyle = '#fbbf24';
      g.font = '700 8px ' + FONT;
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      g.fillText('P' + p.pairId, x + w - 2, y + h - 1);
    }

    // 生命值細微弧線條
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(x + 3, y + h - 3.5, w - 6, 2.5);
    g.fillStyle = p.hp < 0.35 ? '#ef4444' : p.hp < 0.65 ? '#f59e0b' : '#34d399';
    g.fillRect(x + 3, y + h - 3.5, Math.max(2, (w - 6) * Math.max(0, Math.min(1, p.hp))), 2.5);

    // 旁側照護者俯視動作（隨時間微動）
    const lean = Math.sin(T * 2.6 + p.id) * 1.8;
    tacHistDrawPerson2D(g, x + w * 0.55 + lean, y - 7, '#0f766e', p.sev === 'red' ? '#fecaca' : '#a7f3d0', Math.PI / 2);
  }
  g.restore();
}

// ===== 站點專屬 2D 俯視圖主繪製函式 =====
function tacHistDrawStationView(g, W, H, inc, T) {
  const HS = tacHistEnsure(inc);
  if (!HS) return;
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);
  const stnKey = HS.stnView || 'icp';
  const meta = tacHistStnMeta(stnKey) || { k: stnKey, ic: '🏛', n: '站點視圖', col: '#38bdf8' };
  const sp = tacHistSpaceOf(inc, stnKey);
  TAC.hits = [];

  g.fillStyle = '#0b1118';
  g.fillRect(0, 0, W, H);

  // 頂部導覽列幾何
  const hdrH = 44;
  const pad = 14;
  const radioH = 22;
  const botAreaY = H - radioH - 8;

  // 主 2D 場地矩形（保留周遭民宅與前方聯外道路可視邊帶）
  const marginX = Math.max(38, Math.min(84, W * 0.075));
  const topGap = 32;
  const roadGap = 38;
  const ax = marginX;
  const ay = hdrH + topGap;
  const aw = Math.max(240, W - marginX * 2);
  const ah = Math.max(190, botAreaY - ay - roadGap);

  // 繪製站點外部真實都市街景（鄰近無關民宅屋頂＋前方聯外馬路＋斑馬線＋警戒巡邏車）
  if (sp) {
    tacHistDrawStnSurroundings(g, sp, W, H, hdrH, botAreaY, ax, ay, aw, ah, T);
  }

  // 頂部導覽列
  g.fillStyle = 'rgba(15,23,34,.96)';
  g.fillRect(0, 0, W, hdrH);
  g.strokeStyle = 'rgba(56,189,248,.35)';
  g.beginPath();
  g.moveTo(0, hdrH);
  g.lineTo(W, hdrH);
  g.stroke();

  const backW = 128,
    backH = 28;
  g.save();
  g.fillStyle = 'rgba(30,41,59,.96)';
  scRR(g, pad, 8, backW, backH, 6);
  g.fill();
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = '#e0f2fe';
  g.font = '700 11.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('← 返回總指揮總覽', pad + backW / 2, 22);
  g.restore();
  TAC.hits.push({ t: 'hstn_back', x: pad, y: 8, w: backW, h: backH });

  g.fillStyle = '#f8fafc';
  g.font = '700 13.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(meta.ic + ' ' + meta.n + ' · 2D 俯視作業圖', pad + backW + 14, 15);
  if (sp) {
    const need = tacHistSpacePolNeed(sp);
    const ws = tacHistWindStatus(inc, sp.side);
    const wTxt = ws === 'up' ? '上風' : ws === 'down' ? (sp.indoor ? '下風(室內抗煙)' : '⚠下風露天') : '側風';
    g.fillStyle = '#94a3b8';
    g.font = '11px ' + FONT;
    g.fillText(
      sp.ic +
        ' ' +
        sp.name +
        '（' +
        TAC_SDN[sp.side] +
        '側 · ' +
        wTxt +
        '） · 容量 ' +
        sp.stations.length +
        '/' +
        sp.size +
        ' · 曝光' +
        TAC_HIST_EXP_N[sp.exposure] +
        ' · ' +
        sp.exits +
        '出口 · 警力 ' +
        sp.police +
        '/' +
        need,
      pad + backW + 14,
      32,
      W - pad * 2 - backW - 18,
    );
  }

  if (!sp) {
    g.fillStyle = '#94a3b8';
    g.font = '600 14px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('此站點目前尚未設置，請返回總指揮總覽拖放至周邊空間', W / 2, H / 2);
    return;
  }

  tacHistDrawSpaceShell(g, sp, ax, ay, aw, ah, T);

  const others = sp.stations.filter((k) => k !== stnKey);
  if (others.length) {
    g.save();
    g.fillStyle = 'rgba(15,23,42,.86)';
    scRR(g, ax + 12, ay + 10, 178, 22, 4);
    g.fill();
    g.fillStyle = '#cbd5e1';
    g.font = '10px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(
      '同空間共駐：' +
        others
          .map((k) => {
            const m = tacHistStnMeta(k);
            return m ? m.ic + m.sh : k;
          })
          .join(' · '),
      ax + 18,
      ay + 21,
      166,
    );
    g.restore();
  }

  const Bs = tacHistBoards(inc);

  if (stnKey === 'icp') {
    // ===== 指揮站（ICP）依室內會議室 vs 露天指揮帳篷做 2D 差分 =====
    const cx = ax + aw * 0.48,
      cy = ay + ah * 0.52;
    const tentW = Math.min(aw * 0.62, 340),
      tentH = Math.min(ah * 0.58, 220);

    g.save();
    if (sp.indoor) {
      // 室內會議室隔間與白板牆
      g.fillStyle = 'rgba(30,41,59,.68)';
      scRR(g, cx - tentW / 2, cy - tentH / 2, tentW, tentH, 6);
      g.fill();
      g.strokeStyle = '#7dd3fc';
      g.lineWidth = 2.4;
      g.stroke();
      g.fillStyle = '#e2e8f0';
      g.fillRect(cx - tentW * 0.3, cy - tentH / 2 + 4, tentW * 0.6, 5);
    } else {
      // 戶外指揮帳篷（帶四隅營繩柱）
      g.fillStyle = 'rgba(14,116,144,.22)';
      scRR(g, cx - tentW / 2, cy - tentH / 2, tentW, tentH, 10);
      g.fill();
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 2;
      g.stroke();
    }

    const tbW = tentW * 0.56,
      tbH = tentH * 0.46;
    g.fillStyle = '#142030';
    scRR(g, cx - tbW / 2, cy - tbH / 2, tbW, tbH, 6);
    g.fill();
    g.strokeStyle = 'rgba(56,189,248,.65)';
    g.lineWidth = 1.4;
    g.stroke();

    const mW = tbW - 24,
      mH = tbH - 22;
    g.fillStyle = '#0c141d';
    g.fillRect(cx - mW / 2, cy - mH / 2, mW, mH);
    Bs.forEach((B, i) => {
      const sw = mW / Math.max(1, Bs.length) - 4;
      const sx = cx - mW / 2 + 2 + i * (sw + 4);
      const fire = tacSecFire(B) >= 0.04;
      g.fillStyle = B.done ? 'rgba(16,185,129,.35)' : fire ? 'rgba(239,68,68,.38)' : 'rgba(56,189,248,.25)';
      g.fillRect(sx, cy - mH / 2 + 4, sw, mH - 8);
      g.fillStyle = '#f8fafc';
      g.font = '700 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String.fromCharCode(65 + i) + '區', sx + sw / 2, cy);
    });

    tacHistDrawPerson2D(g, cx, cy - tbH / 2 - 16, '#f59e0b', '#fef08a', Math.PI / 2);
    g.fillStyle = '#fde68a';
    g.font = '700 10.5px ' + FONT;
    g.textAlign = 'center';
    g.fillText('總指揮官', cx, cy - tbH / 2 - 30);

    const roles = [
      { rk: 'safety', rnm: '安全官', rx: cx - tbW / 2 - 38, ry: cy - 26, rcol: '#facc15' },
      { rk: 'water', rnm: '水源組長', rx: cx - tbW / 2 - 38, ry: cy + 28, rcol: '#38bdf8' },
      { rk: 'search', rnm: '搜索組長', rx: cx + tbW / 2 + 38, ry: cy - 26, rcol: '#fb923c' },
      { rk: 'ems', rnm: '救護組長', rx: cx + tbW / 2 + 38, ry: cy + 28, rcol: '#34d399' },
    ];
    for (const { rk, rnm, rx, ry, rcol } of roles) {
      const on = Bs.some((B) => B.role && B.role[rk]);
      g.fillStyle = on ? 'rgba(30,58,74,.92)' : 'rgba(15,23,42,.72)';
      scRR(g, rx - 30, ry - 20, 60, 40, 6);
      g.fill();
      g.strokeStyle = on ? rcol : 'rgba(148,163,184,.38)';
      g.lineWidth = on ? 1.8 : 1;
      if (!on) g.setLineDash([4, 3]);
      g.stroke();
      g.setLineDash([]);
      if (on) tacHistDrawPerson2D(g, rx, ry - 5, '#1e3a5f', rcol, rx < cx ? 0 : Math.PI);
      g.fillStyle = on ? '#f8fafc' : '#94a3b8';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(on ? rnm : '+ ' + rnm, rx, ry + 11);
      TAC.hits.push({ t: 'hstn_role', role: rk, x: rx - 30, y: ry - 20, w: 60, h: 40 });
    }

    const cmdVeh = tacSecRaw(inc).find((u) => u.st === 'work' && (u.code === '41' || u.code === '指'));
    if (cmdVeh && typeof tacVeh === 'function') {
      g.save();
      g.translate(ax + aw - 52, cy);
      g.rotate(-Math.PI / 2);
      tacVeh(g, cmdVeh, T, 58, 22, 0);
      g.restore();
      g.fillStyle = '#bae6fd';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'center';
      g.fillText(cmdVeh.cs, ax + aw - 52, cy + 40);
    }
    // 移動發電機與無線電中繼天線（帶訊號波紋）
    const genX = ax + 34,
      genY = ay + ah - 32;
    g.fillStyle = '#b45309';
    scRR(g, genX - 14, genY - 9, 28, 18, 3);
    g.fill();
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#fde68a';
    g.font = '700 8px ' + FONT;
    g.textAlign = 'center';
    g.fillText('⚡發電', genX, genY);
    const antX = ax + 34,
      antY = ay + 48;
    const rfR = 8 + ((T * 14) % 16);
    g.strokeStyle = 'rgba(56,189,248,' + (0.45 * (1 - (rfR - 8) / 16)).toFixed(2) + ')';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(antX, antY, rfR, 0, TAU);
    g.stroke();
    g.fillStyle = '#38bdf8';
    g.beginPath();
    g.arc(antX, antY, 3.5, 0, TAU);
    g.fill();
    g.restore();
  } else if (stnKey === 'treat' || stnKey === 'treat2') {
    // ===== 醫療站①／第二醫療站② 2D 俯視圖（純患者＋照護者俯視動態＋門口二次檢傷官；整理患者卡移至右側面板） =====
    const M = HS.med;
    const isBay2 = stnKey === 'treat2';
    const isClinic = sp.ty === 'clinic';
    const isIndoor = !!sp.indoor;
    const padIn = 14;
    const triW = Math.min(104, aw * 0.2);
    const bayW = Math.min(104, aw * 0.2);
    const midX = ax + padIn + triW + 10;
    const midW = aw - padIn * 2 - triW - bayW - 20;
    const zoneW = (midW - 14) / 3;
    const zoneTop = ay + 36;
    const zoneH = ah - 50;

    g.save();
    // 1) 左側入口：門口二次檢傷官（Secondary Triage Gate）
    const tx = ax + padIn;
    g.fillStyle = isClinic ? 'rgba(30,58,84,.72)' : 'rgba(15,23,42,.86)';
    scRR(g, tx, zoneTop, triW, zoneH, 8);
    g.fill();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 1.5;
    g.stroke();

    g.fillStyle = '#bae6fd';
    g.font = '700 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🚪 門口二次檢傷', tx + triW / 2, zoneTop + 14);

    // 檢傷台與二次檢傷官
    g.fillStyle = '#0c4a6e';
    scRR(g, tx + 10, zoneTop + 28, triW - 20, 14, 3);
    g.fill();
    tacHistDrawPerson2D(g, tx + triW / 2, zoneTop + 50, '#0284c7', '#fde047', -Math.PI / 2);
    g.fillStyle = '#fde68a';
    g.font = '600 9px ' + FONT;
    g.fillText('檢傷官 (已分流 ' + M.triOfficer.done + ')', tx + triW / 2, zoneTop + 65, triW - 8);

    // 門口排隊等待二次檢傷之擔架俯視
    const intakeShow = M.intake.slice(0, Math.max(2, Math.floor((zoneH - 95) / 34)));
    intakeShow.forEach((p, idx) => {
      const py = zoneTop + 80 + idx * 34;
      const col = p.sev === 'red' ? '#f87171' : p.sev === 'yellow' ? '#fbbf24' : '#34d399';
      tacHistDrawBed2D(g, tx + 12, py, triW - 24, 22, p, col, isClinic, false, T);
      g.fillStyle = '#38bdf8';
      g.fillRect(tx + 12, py + 23, Math.max(2, (triW - 24) * (p.triProg || 0)), 2.5);
    });
    if (!intakeShow.length) {
      g.fillStyle = '#64748b';
      g.font = '9px ' + FONT;
      g.fillText('入口暢通待接傷患', tx + triW / 2, zoneTop + 108, triW - 8);
    }
    // 若未設家屬等候區且闖入風險高，門口外畫焦急家屬警示
    if (HS.family && HS.family.intrusionRisk > 0.45) {
      g.fillStyle = '#fca5a5';
      g.font = '700 9px ' + FONT;
      g.fillText('⚠ 家屬聚集入口', tx + triW / 2, zoneTop + zoneH - 12, triW - 6);
    }

    // 2) 中央：紅／黃／綠區純患者＋照護者 2D 俯視（依診所隔間／室內行軍床／戶外帳篷做差分）
    const zones = [
      ['red', '🔴 紅區', 'rgba(220,38,38,.16)', '#f87171', '#fca5a5'],
      ['yellow', '🟡 黃區', 'rgba(217,119,6,.15)', '#fbbf24', '#fde68a'],
      ['green', '🟢 綠區', 'rgba(16,185,129,.14)', '#34d399', '#a7f3d0'],
    ];
    zones.forEach(([sev, lbl, bg, bd, helCol], zi) => {
      const zx = midX + zi * (zoneW + 7);
      const list = M.queue.filter((p) => p.sev === sev);
      const isActiveTab = M.medTab === sev;

      g.fillStyle = bg;
      scRR(g, zx, zoneTop, zoneW, zoneH, isClinic ? 3 : 8);
      g.fill();
      g.strokeStyle = isActiveTab ? '#f8fafc' : bd;
      g.lineWidth = isActiveTab ? 2 : 1.4;
      g.stroke();

      // 場地差分特徵：診所隔簾線 vs 戶外帳篷頂角柱
      if (isClinic) {
        g.strokeStyle = 'rgba(226,232,240,.22)';
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(zx + 6, zoneTop + zoneH * 0.5);
        g.lineTo(zx + zoneW - 6, zoneTop + zoneH * 0.5);
        g.stroke();
        g.setLineDash([]);
      } else if (!isIndoor) {
        // 戶外檢傷帳篷四角營柱與頂篷線
        g.fillStyle = bd;
        for (const [cxp, cyp] of [
          [zx + 5, zoneTop + 5],
          [zx + zoneW - 5, zoneTop + 5],
          [zx + 5, zoneTop + zoneH - 5],
          [zx + zoneW - 5, zoneTop + zoneH - 5],
        ]) {
          g.beginPath();
          g.arc(cxp, cyp, 2.5, 0, TAU);
          g.fill();
        }
      }

      // 區名與人數
      g.fillStyle = '#f8fafc';
      g.font = '700 10.5px ' + FONT;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(lbl + ' (' + list.length + ')', zx + 8, zoneTop + 14, zoneW - 14);

      // 該區醫療官站位
      tacHistDrawPerson2D(g, zx + zoneW - 16, zoneTop + 15, '#1e3a8a', helCol, Math.PI);

      // 繪製純 2D 俯視病床／擔架網格（無冗餘文字，點擊床位可直接於右側面板查看該患者）
      const bedW = Math.max(44, Math.min(64, (zoneW - 18) / (zoneW > 130 ? 2 : 1)));
      const cols = Math.max(1, Math.floor((zoneW - 12) / (bedW + 6)));
      const bedH = 24;
      const rows = Math.max(2, Math.floor((zoneH - 42) / (bedH + 14)));
      const slots = Math.max(
        list.length ? Math.min(cols * rows, Math.max(4, list.length)) : 4,
        Math.min(6, cols * rows),
      );
      for (let idx = 0; idx < Math.min(cols * rows, slots); idx++) {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = zx + 7 + col * (bedW + 6);
        const by = zoneTop + 34 + row * (bedH + 14);
        const p = list[idx] || null;
        tacHistDrawBed2D(g, bx, by, bedW, bedH, p, bd, isClinic, !!(p && M.selPid === p.id), T);
        if (p) {
          TAC.hits.push({ t: 'hstn_pat', pid: p.id, sev, x: bx, y: by, w: bedW, h: bedH });
        }
      }

      // 志工醫療輔助人員俯視
      const volMed = HS.vol && HS.vol.asg ? HS.vol.asg.med || 0 : 0;
      if (volMed > zi) {
        const vx = zx + 18 + Math.sin(T * 1.5 + zi) * 6;
        tacHistDrawPerson2D(g, vx, zoneTop + zoneH - 14, '#047857', '#fef08a', -Math.PI / 2);
      }
    });

    // 3) 右側：後送官＋救護車裝載車道
    const bx = ax + aw - padIn - bayW;
    g.fillStyle = 'rgba(15,23,42,.88)';
    scRR(g, bx, zoneTop, bayW, zoneH, 8);
    g.fill();
    g.strokeStyle = '#34d399';
    g.lineWidth = 1.4;
    g.setLineDash([6, 4]);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#6ee7b7';
    g.font = '700 10px ' + FONT;
    g.textAlign = 'center';
    g.fillText(isBay2 ? '🚑 後送裝載道②' : '🚑 後送裝載道①', bx + bayW / 2, zoneTop + 14);
    tacHistDrawPerson2D(g, bx + 16, zoneTop + 34, '#0369a1', '#f8fafc', 0);
    g.fillStyle = '#7dd3fc';
    g.font = '600 8.5px ' + FONT;
    g.fillText('後送官', bx + 46, zoneTop + 34);

    const ambs = typeof tacHistTransportAmbs === 'function' ? tacHistTransportAmbs(inc) : [];
    const showAmbs = ambs
      .filter((u) => u.load > 0)
      .concat(ambs.filter((u) => !(u.load > 0)))
      .slice(0, 3);
    showAmbs.forEach((u, ai) => {
      const uy = zoneTop + 72 + ai * 72;
      if (typeof tacVeh === 'function') {
        g.save();
        g.translate(bx + bayW / 2, uy);
        g.rotate(-Math.PI / 2);
        tacVeh(g, u, T, 40, 17, 0);
        g.restore();
      }
      g.fillStyle = u.load > 0 ? '#fde68a' : '#cbd5e1';
      g.font = '600 9.5px ' + FONT;
      g.fillText(u.cs + (u.load > 0 ? ' 裝載中' : ' 待命'), bx + bayW / 2, uy + 28);
    });
    if (!showAmbs.length) {
      g.fillStyle = '#94a3b8';
      g.font = '9.5px ' + FONT;
      g.fillText('無可用 91/95', bx + bayW / 2, zoneTop + 80);
    }
    // 醫材補給推車搬運志工於底部通道往返
    if (
      typeof tacHistDrawHaulVolunteer === 'function' &&
      ((HS.vol && HS.vol.asg && HS.vol.asg.haul > 0) || (HS.logi && HS.logi.med > 20))
    ) {
      const cyc = (T * 0.22) % 2;
      const back = cyc >= 1;
      const f = back ? 2 - cyc : cyc;
      const vx = midX + 20 + f * Math.max(40, midW - 40);
      const vy = ay + ah - 11;
      tacHistDrawHaulVolunteer(g, vx, vy, back ? Math.PI : 0, 'med', back, false, T, 1.3);
    }
    g.restore();
  } else if (stnKey === 'rehab') {
    // ===== 後勤照護區（依場地 shop / hall / park / outdoor 差分設施＋人員編組進出動畫） =====
    g.save();
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    const canW = Math.min(aw * 0.8, 460),
      canH = Math.min(ah * 0.74, 260);
    const isShop = sp.ty === 'shop';
    const isPark = sp.ty === 'park';

    // 主照護空間外框（友善店家門市／公園涼亭／活動中心大廳／戶外降溫棚）
    g.fillStyle = isShop ? 'rgba(217,119,6,.14)' : isPark ? 'rgba(34,197,94,.16)' : 'rgba(16,185,129,.14)';
    scRR(g, cx - canW / 2, cy - canH / 2, canW, canH, isShop ? 4 : isPark ? 16 : 10);
    g.fill();
    g.strokeStyle = isShop ? '#f59e0b' : '#34d399';
    g.lineWidth = 2;
    g.stroke();

    // 場地專屬設備
    if (isShop) {
      // 超商冷藏飲料櫃＋收銀櫃檯
      g.fillStyle = '#0c4a6e';
      scRR(g, cx - canW / 2 + 12, cy - canH / 2 + 12, canW - 24, 24, 3);
      g.fill();
      g.fillStyle = '#bae6fd';
      g.font = '700 10.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(
        '🧊 友善店家冷藏飲品櫃與空調座位區（補水 ' + Math.round(HS.logi.rehab) + '%）',
        cx,
        cy - canH / 2 + 24,
      );
    } else {
      // 旋轉降溫水霧風扇 x2
      for (const fx of [cx - canW / 2 + 28, cx + canW / 2 - 28]) {
        const fy = cy - canH / 2 + 28;
        g.save();
        g.translate(fx, fy);
        g.fillStyle = 'rgba(56,189,248,.18)';
        g.beginPath();
        g.arc(0, 0, 17, 0, TAU);
        g.fill();
        g.rotate(T * 7);
        g.strokeStyle = '#7dd3fc';
        g.lineWidth = 2.4;
        for (let b = 0; b < 3; b++) {
          g.rotate(TAU / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(11, 0);
          g.stroke();
        }
        g.restore();
      }
      g.fillStyle = '#1e3a4a';
      scRR(g, cx - 105, cy - canH / 2 + 14, 210, 26, 5);
      g.fill();
      g.fillStyle = '#a7f3d0';
      g.font = '700 10.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const titleTxt = isPark
        ? '🌳 公園涼亭飲水補給站（' + Math.round(HS.logi.rehab) + '%）'
        : sp.indoor
          ? '❄ 室內空調飲水輪休區（' + Math.round(HS.logi.rehab) + '%）'
          : '🥤 降溫水霧與電解質補給（' + Math.round(HS.logi.rehab) + '%）';
      g.fillText(titleTxt, cx, cy - canH / 2 + 27);
    }

    // 繪製固定休整座位（桌椅／長凳）與正在進場／休息／退場歸隊的小組動態
    const logs = HS.rehabLog || [];
    const chairs = 8;
    const cols = 4;
    const gapX = (canW - 60) / cols;
    const entryX = cx;
    const entryY = cy + canH / 2 + 12;

    for (let i = 0; i < chairs; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const sx = cx - canW / 2 + 30 + gapX * (c + 0.5);
      const sy = cy - 18 + r * 66;
      g.fillStyle = isShop ? 'rgba(51,38,30,.88)' : 'rgba(15,23,42,.82)';
      scRR(g, sx - 30, sy - 20, 60, 44, isShop ? 3 : 6);
      g.fill();
      g.strokeStyle = isShop ? 'rgba(245,158,11,.4)' : 'rgba(52,211,153,.4)';
      g.lineWidth = 1;
      g.stroke();

      const rec = logs[i];
      if (rec) {
        let px = sx,
          py = sy - 4;
        if (rec.st === 'in') {
          px = entryX + (sx - entryX) * rec.p;
          py = entryY + (sy - 4 - entryY) * rec.p;
        } else if (rec.st === 'out') {
          px = sx + (entryX - sx) * rec.p;
          py = sy - 4 + (entryY - (sy - 4)) * rec.p;
        }
        tacHistDrawPerson2D(g, px, py, '#334155', '#fbbf24', rec.st === 'out' ? Math.PI / 2 : -Math.PI / 2);
        g.fillStyle = '#f1f5f9';
        g.font = '600 9.5px ' + FONT;
        g.textAlign = 'center';
        g.fillText(rec.cs + (rec.st === 'in' ? ' 進入' : rec.st === 'out' ? ' 歸隊' : ''), sx, sy + 12, 56);
        g.fillStyle = 'rgba(255,255,255,.12)';
        g.fillRect(sx - 20, sy + 18, 40, 3);
        g.fillStyle = rec.fat > 0.6 ? '#ef4444' : '#34d399';
        g.fillRect(sx - 20, sy + 18, 40 * Math.min(1, rec.fat), 3);
      } else {
        g.fillStyle = '#64748b';
        g.font = '9.5px ' + FONT;
        g.textAlign = 'center';
        g.fillText(isShop ? '空座位' : isPark ? '空長凳' : '空休位', sx, sy + 4);
      }
    }
    // 飲水桶補給架＋搬運志工推車送水進照護區
    if (typeof tacHistDrawHaulVolunteer === 'function') {
      const cyc = (T * 0.2) % 2;
      const back = cyc >= 1;
      const f = back ? 2 - cyc : cyc;
      const vx = cx - canW * 0.36 + f * (canW * 0.72);
      const vy = cy + canH / 2 - 12;
      tacHistDrawHaulVolunteer(g, vx, vy, back ? Math.PI : 0, 'rehab', back, false, T, 2.7);
    }
    // 入口編組報到標示
    g.fillStyle = '#6ee7b7';
    g.font = '600 9.5px ' + FONT;
    g.textAlign = 'center';
    g.fillText('▲ 編組輪休出入口（退勤降溫 → 恢復歸隊）', cx, cy + canH / 2 + 12);
    g.restore();
  } else if (stnKey === 'stage') {
    // ===== 待命集結區（車輛整備車位 ＋ 志工報到集結桌） =====
    const staged = tacHistStageUnits(inc);
    const volH = 66;
    g.save();
    g.fillStyle = '#fde68a';
    g.font = '700 11.5px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('🅿 待命整備車位（點擊車輛立即投入最缺兵力分區）', ax + 18, ay + 22);

    const cols = Math.max(3, Math.min(6, Math.floor((aw - 40) / 84)));
    const rows = 2;
    const cw = (aw - 44 - (cols - 1) * 10) / cols;
    const ch = Math.max(46, (ah - 64 - volH - (rows - 1) * 10) / rows);
    for (let i = 0; i < cols * rows; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const bx = ax + 22 + c * (cw + 10);
      const by = ay + 38 + r * (ch + 10);
      const u = staged[i];
      g.fillStyle = u ? 'rgba(245,158,11,.14)' : 'rgba(15,23,42,.55)';
      scRR(g, bx, by, cw, ch, 6);
      g.fill();
      g.strokeStyle = u ? '#fbbf24' : 'rgba(148,163,184,.25)';
      g.lineWidth = u ? 1.5 : 1;
      g.stroke();
      if (u) {
        if (typeof tacVeh === 'function') {
          g.save();
          g.translate(bx + cw / 2, by + ch * 0.44);
          g.rotate(-Math.PI / 2);
          tacVeh(g, u, T, Math.min(ch * 0.56, 44), Math.min(cw * 0.36, 17), 0);
          g.restore();
        }
        g.fillStyle = '#f8fafc';
        g.font = '700 10px ' + FONT;
        g.textAlign = 'center';
        g.fillText(u.cs, bx + cw / 2, by + ch - 10, cw - 8);
        TAC.hits.push({ t: 'hstn_stg', uid: u.id, x: bx, y: by, w: cw, h: ch });
      } else {
        g.fillStyle = '#64748b';
        g.font = '9.5px ' + FONT;
        g.textAlign = 'center';
        g.fillText('車位 #' + (i + 1), bx + cw / 2, by + ch / 2);
      }
    }

    // 底部：義消／鳳凰志工集結報到帳篷
    const vy = ay + ah - volH - 6;
    const V = HS.vol || { total: 0, pool: 0, asg: { haul: 0, med: 0, rehab: 0, family: 0 } };
    g.fillStyle = 'rgba(16,185,129,.12)';
    scRR(g, ax + 20, vy, aw - 40, volH - 4, 8);
    g.fill();
    g.strokeStyle = '#34d399';
    g.lineWidth = 1.3;
    g.stroke();
    g.fillStyle = '#a7f3d0';
    g.font = '700 10.5px ' + FONT;
    g.textAlign = 'left';
    g.fillText(
      '🦺 志工集結報到站（共 ' +
        V.total +
        ' 名 · 待命 ' +
        V.pool +
        ' · 輜重 ' +
        V.asg.haul +
        ' · 醫療 ' +
        V.asg.med +
        ' · 照護 ' +
        V.asg.rehab +
        ' · 家屬 ' +
        V.asg.family +
        '）',
      ax + 30,
      vy + 15,
      aw - 60,
    );
    for (let i = 0; i < Math.min(12, V.total); i++) {
      const px = ax + 38 + i * 26;
      const py = vy + 40 + Math.sin(T * 2 + i) * 1.5;
      const isIdle = i < V.pool;
      tacHistDrawPerson2D(g, px, py, isIdle ? '#f59e0b' : '#059669', '#fef08a', -Math.PI / 2);
    }
    g.restore();
  } else if (stnKey === 'media') {
    // ===== 聯訪處（中立前線聯合發布背板；突發事件時動態呈現越線記者） =====
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    const hasInc = !!(HS.ev && HS.ev.mediaInc);
    const isBreach = hasInc && HS.ev.mediaInc.id === 'breach';
    g.save();
    g.fillStyle = '#1e1b4b';
    scRR(g, cx - 130, ay + 44, 260, 26, 4);
    g.fill();
    g.strokeStyle = '#a78bfa';
    g.lineWidth = 1.6;
    g.stroke();
    g.fillStyle = '#ddd6fe';
    g.font = '700 11px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🎙 災害應變前線聯合新聞發布背板', cx, ay + 57);

    g.fillStyle = '#4c1d95';
    scRR(g, cx - 28, ay + 82, 56, 20, 4);
    g.fill();
    tacHistDrawPerson2D(g, cx, ay + 76, '#1e3a8a', '#f8fafc', Math.PI / 2);

    g.strokeStyle = hasInc ? '#f87171' : '#fbbf24';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ax + 40, cy + 16);
    g.lineTo(ax + aw - 40, cy + 16);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const rx = cx - 135 + i * 54;
      const breachStep = isBreach && (i === 1 || i === 4) ? -22 : 0;
      const ry = cy + 44 + breachStep + Math.sin(T * 2.2 + i) * 3;
      tacHistDrawPerson2D(g, rx, ry, isBreach && breachStep ? '#dc2626' : '#334155', '#e2e8f0', -Math.PI / 2);
      if (i % 2 === 0) {
        g.fillStyle = '#0f172a';
        g.fillRect(rx - 4, ry - 15, 8, 10);
        g.fillStyle = Math.sin(T * 5 + i) > 0 ? '#ef4444' : '#7f1d1d';
        g.beginPath();
        g.arc(rx, ry - 13, 2, 0, TAU);
        g.fill();
      }
    }
    const expGood = sp.exposure === 'high';
    const clash = HS.morgue.open && HS.zones.media === HS.zones.morgue;
    g.fillStyle = hasInc ? '#fde68a' : clash ? '#fca5a5' : expGood ? '#6ee7b7' : '#cbd5e1';
    g.font = '600 11px ' + FONT;
    g.fillText(
      hasInc
        ? '⚠ 聯訪突發狀況發生中，請於右側面板立即裁處！'
        : clash
          ? '⚠ 與遺體暫置處同側，媒體鏡頭恐拍攝到遺體區！'
          : expGood
            ? '✓ 高曝光空間發布效果佳，媒體溝通順利'
            : '目前曝光度：' + TAC_HIST_EXP_N[sp.exposure] + '（移至高曝光廣場發布效果更佳）',
      cx,
      ay + ah - 22,
    );
    g.restore();
  } else if (stnKey === 'morgue') {
    // ===== 遺體暫置處 2D 俯視圖 =====
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    g.save();
    const mw = Math.min(aw * 0.72, 360),
      mh = Math.min(ah * 0.64, 210);
    g.fillStyle = 'rgba(30,41,59,.92)';
    scRR(g, cx - mw / 2, cy - mh / 2, mw, mh, 8);
    g.fill();
    g.strokeStyle = sp.exposure === 'high' ? '#ef4444' : '#94a3b8';
    g.lineWidth = 2.4;
    g.stroke();

    g.fillStyle = '#334155';
    scRR(g, cx - mw * 0.36, cy - mh * 0.34, mw * 0.72, mh * 0.68, 6);
    g.fill();
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 1.2;
    g.stroke();

    g.fillStyle = '#f1f5f9';
    g.font = '700 12.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🕯 不透明隱私圍幕・遺體暫置帳篷', cx, cy - 16);
    g.fillStyle = HS.morgue.exposed > 0 ? '#fca5a5' : '#94a3b8';
    g.font = '600 11.5px ' + FONT;
    g.fillText('已妥善安置：' + HS.morgue.bodies + ' 名 · 現場暴露：' + HS.morgue.exposed + ' 名', cx, cy + 10);
    if (sp.exposure === 'high') {
      g.fillStyle = '#fca5a5';
      g.fillText('⚠ 此空間曝光度過高，建議移至活動中心或橋下隱蔽空間', cx, cy + 36);
    }
    g.restore();
  } else if (stnKey === 'air') {
    // ===== 氣瓶暨輜重區（複合空壓充填＋輜重搬運發貨台，往醫療／照護／作業區） =====
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    const ld = typeof tacHistLogiDist === 'function' ? tacHistLogiDist(inc) : null;
    g.save();
    const u71 = tacSecRaw(inc).find((u) => u.st === 'work' && u.code === '71');
    if (u71 && typeof tacVeh === 'function') {
      g.save();
      g.translate(cx - 120, cy - 20);
      tacVeh(g, u71, T, 64, 22, 0);
      g.restore();
    } else {
      g.fillStyle = '#1e3a5f';
      scRR(g, cx - 156, cy - 48, 84, 52, 6);
      g.fill();
      g.strokeStyle = '#60a5fa';
      g.stroke();
      g.fillStyle = '#bfdbfe';
      g.font = '700 10.5px ' + FONT;
      g.textAlign = 'center';
      g.fillText('71 空壓充填', cx - 114, cy - 22);
    }

    // 右上：12 支 SCBA 氣瓶架
    const airPct = Math.max(0, Math.min(100, HS.logi.air || 0));
    const lit = Math.round((airPct / 100) * 12);
    g.fillStyle = 'rgba(15,23,42,.88)';
    scRR(g, cx - 44, cy - 66, 176, 86, 8);
    g.fill();
    g.strokeStyle = '#60a5fa';
    g.lineWidth = 1.4;
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / 6),
        c = i % 6;
      const bx = cx - 24 + c * 26,
        by = cy - 42 + r * 30;
      g.fillStyle = i < lit ? '#facc15' : '#334155';
      g.beginPath();
      g.arc(bx, by, 6.5, 0, TAU);
      g.fill();
      g.fillStyle = '#0f172a';
      g.beginPath();
      g.arc(bx, by, 2.2, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#93c5fd';
    g.font = '700 10px ' + FONT;
    g.textAlign = 'center';
    g.fillText('SCBA 氣瓶 ' + Math.round(airPct) + '%', cx + 44, cy + 12);

    // 71 空壓機連結 SCBA 氣瓶架之高壓充填管線
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 2;
    g.setLineDash([5, 3]);
    g.lineDashOffset = -(T * 18) % 8;
    g.beginPath();
    g.moveTo(cx - 86, cy - 20);
    g.lineTo(cx - 44, cy - 20);
    g.stroke();
    g.setLineDash([]);

    // 底部：三向輜重搬運發貨棧板（醫療醫材 / 照護飲水 / 作業區氣瓶）
    const py = cy + 34;
    const boxes = [
      { k: 'med', lbl: '🩺 醫材棧板 → 醫療站', pct: HS.logi.med, info: ld ? ld.toMed : null, col: '#10b981' },
      { k: 'rehab', lbl: '🥤 飲水棧板 → 照護區', pct: HS.logi.rehab, info: ld ? ld.toRehab : null, col: '#34d399' },
      { k: 'air', lbl: '🫧 氣瓶棧板 → 作業區', pct: HS.logi.air, info: ld ? ld.toCore : null, col: '#60a5fa' },
    ];
    const bw = Math.min(144, (aw - 60) / 3);
    const haulVolN = HS.vol && HS.vol.asg ? HS.vol.asg.haul || 0 : 0;
    boxes.forEach((b, i) => {
      const bx = cx - (bw * 3 + 16) / 2 + i * (bw + 8);
      // 木棧板橫條底紋
      g.fillStyle = 'rgba(15,23,42,.92)';
      scRR(g, bx, py, bw, 62, 6);
      g.fill();
      g.fillStyle = 'rgba(180,83,9,.16)';
      for (let sy = py + 40; sy < py + 58; sy += 6) g.fillRect(bx + 6, sy, bw - 12, 3);
      g.strokeStyle = b.info && b.info.far ? '#f87171' : b.col;
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = '#f1f5f9';
      g.font = '700 9.5px ' + FONT;
      g.textAlign = 'center';
      g.fillText(b.lbl, bx + bw / 2, py + 14, bw - 8);
      g.fillStyle = b.info && b.info.far ? '#fca5a5' : '#94a3b8';
      g.font = '600 9px ' + FONT;
      g.fillText(
        '存量 ' + Math.round(b.pct) + '% · 距' + (b.info ? b.info.lbl + '(' + b.info.d + '格)' : '--'),
        bx + bw / 2,
        py + 30,
        bw - 8,
      );
      // 搬運志工推動滿載手推車動畫
      const wave = Math.sin(T * 2.1 + i * 2.1);
      const dir = Math.cos(T * 2.1 + i * 2.1) >= 0 ? 0 : Math.PI;
      const cartX = bx + bw * 0.5 + wave * Math.min(28, bw * 0.24);
      if (typeof tacHistDrawHaulVolunteer === 'function') {
        tacHistDrawHaulVolunteer(g, cartX, py + 49, dir, b.k, false, haulVolN >= 2 && i === 0, T, i * 1.7);
      } else {
        g.fillStyle = b.col;
        g.fillRect(cartX - 6, py + 46, 12, 6);
      }
    });
    g.restore();
  } else if (stnKey === 'family') {
    // ===== 家屬等候區（Family Waiting Area）2D 俯視圖 =====
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    const F = HS.family || { waiting: 0, reunited: 0, intrusionRisk: 0 };
    g.save();
    // 失聯名單與送醫查詢白板（可點擊直接執行核對安撫）
    const wbW = Math.min(260, aw * 0.62);
    g.fillStyle = '#1e293b';
    scRR(g, cx - wbW / 2, ay + 38, wbW, 38, 6);
    g.fill();
    g.strokeStyle = '#f472b6';
    g.lineWidth = 1.6;
    g.stroke();
    g.fillStyle = '#fbcfe8';
    g.font = '700 11px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('📋 傷患送醫去向與失聯名單查詢板（點擊核對安撫）', cx, ay + 51, wbW - 14);
    g.fillStyle = '#94a3b8';
    g.font = '600 9.5px ' + FONT;
    g.fillText('等候查詢 ' + F.waiting + ' 組 · 已核對安撫 ' + F.reunited + ' 組', cx, ay + 66);
    TAC.hits.push({ t: 'hstn_fam', x: cx - wbW / 2, y: ay + 38, w: wbW, h: 38 });

    // 接待志工桌
    g.fillStyle = '#3b1c32';
    scRR(g, cx - 72, ay + 90, 144, 22, 4);
    g.fill();
    const vFam = HS.vol && HS.vol.asg ? HS.vol.asg.family || 0 : 0;
    tacHistDrawPerson2D(g, cx - 22, ay + 85, '#be185d', '#fbcfe8', Math.PI / 2);
    if (vFam > 0) tacHistDrawPerson2D(g, cx + 22, ay + 85, '#059669', '#fef08a', Math.PI / 2);

    // 等候區座椅與焦急家屬身影（依室內大廳 vs 戶外帳篷呈現）
    const seats = Math.max(8, Math.min(12, F.waiting + 4));
    const cols = 4;
    const gapX = Math.min(92, (aw - 90) / cols);
    for (let i = 0; i < seats; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const sx = cx - ((cols - 1) * gapX) / 2 + c * gapX;
      const sy = cy + 12 + r * 48;
      g.fillStyle = sp.indoor ? 'rgba(30,41,59,.85)' : 'rgba(15,23,42,.75)';
      scRR(g, sx - 22, sy - 14, 44, 28, 5);
      g.fill();
      g.strokeStyle = 'rgba(244,114,182,.38)';
      g.stroke();
      if (i < F.waiting) {
        tacHistDrawPerson2D(g, sx, sy, '#9d174d', '#f9a8d4', -Math.PI / 2);
      }
    }
    g.restore();
  } else if (stnKey === 'lz') {
    // ===== 降落場（Landing Zone / Helipad）2D 俯視圖 =====
    const cx = ax + aw / 2,
      cy = ay + ah / 2;
    const rad = Math.min(aw, ah) * 0.34;
    const heli = HS.lz ? HS.lz.heli : { st: 'idle', p: 0 };
    const polOk = (sp.police || 0) >= tacHistSpacePolNeed(sp);

    g.save();
    // 黃色 H 降落圓圈
    g.strokeStyle = polOk ? '#facc15' : '#ef4444';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, rad, 0, TAU);
    g.stroke();
    g.strokeStyle = 'rgba(250,204,21,.45)';
    g.lineWidth = 1.5;
    g.setLineDash([8, 6]);
    g.beginPath();
    g.arc(cx, cy, rad + 14, 0, TAU);
    g.stroke();
    g.setLineDash([]);

    // 巨大 H 標線
    g.fillStyle = polOk ? '#facc15' : '#f87171';
    const hh = rad * 0.9,
      hw = rad * 0.62;
    g.fillRect(cx - hw / 2, cy - hh / 2, 10, hh);
    g.fillRect(cx + hw / 2 - 10, cy - hh / 2, 10, hh);
    g.fillRect(cx - hw / 2, cy - 5, hw, 10);

    // 實時風向袋（依戰區真實風向旋轉）
    const B0 = Bs[0];
    const wVec = B0 && typeof tacOWind === 'function' ? tacOWind(B0) : { d: [1, 0], nm: '微風' };
    const wx = ax + aw - 54,
      wy = ay + 54;
    g.save();
    g.translate(wx, wy);
    g.fillStyle = '#94a3b8';
    g.beginPath();
    g.arc(0, 0, 4, 0, TAU);
    g.fill();
    g.rotate(Math.atan2(wVec.d[1], wVec.d[0]));
    g.fillStyle = '#f97316';
    g.beginPath();
    g.moveTo(2, -4);
    g.lineTo(24 + Math.sin(T * 6) * 2, -2);
    g.lineTo(24 + Math.sin(T * 6) * 2, 2);
    g.lineTo(2, 4);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff';
    g.fillRect(9, -3, 5, 6);
    g.restore();
    g.fillStyle = '#bae6fd';
    g.font = '600 9.5px ' + FONT;
    g.textAlign = 'center';
    g.fillText('風向袋 · ' + wVec.nm, wx, wy + 26);

    // 四隅起降誘導閃光燈標＋泡沫滅火戒備小組
    for (let li = 0; li < 4; li++) {
      const la = Math.PI / 4 + (li * Math.PI) / 2;
      const lx = cx + Math.cos(la) * (rad + 22);
      const ly = cy + Math.sin(la) * (rad + 22);
      const lit = Math.floor(T * 4 + li) % 2 === 0;
      g.fillStyle = lit ? 'rgba(250,204,21,.34)' : 'rgba(250,204,21,.08)';
      g.beginPath();
      g.arc(lx, ly, lit ? 9 : 5, 0, TAU);
      g.fill();
      g.fillStyle = lit ? '#fde047' : '#854d0e';
      g.beginPath();
      g.arc(lx, ly, 2.5, 0, TAU);
      g.fill();
    }
    // 左側起降安全戒備消防員與輪式乾粉滅火器
    const fx = ax + 34,
      fy = cy + 28;
    g.fillStyle = '#dc2626';
    scRR(g, fx - 5, fy - 4, 10, 8, 2);
    g.fill();
    tacHistDrawPerson2D(g, fx + 14, fy, '#1e293b', '#facc15', 0);
    g.fillStyle = '#94a3b8';
    g.font = '600 8.5px ' + FONT;
    g.textAlign = 'center';
    g.fillText('滅火戒備', fx + 7, fy + 16);

    // 空勤直升機起降與旋翼下洗氣流動畫
    if (heli.st !== 'idle') {
      const offX = heli.st === 'inbound' ? (1 - heli.p) * 140 : heli.st === 'outbound' ? heli.p * 140 : 0;
      const offY = heli.st === 'inbound' ? -(1 - heli.p) * 90 : heli.st === 'outbound' ? -heli.p * 90 : 0;
      const hx = cx + offX,
        hy = cy + offY;
      // 下洗氣流圓環
      g.strokeStyle = 'rgba(34,211,238,.28)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, hy, rad * (0.65 + ((T * 1.4) % 0.45)), 0, TAU);
      g.stroke();
      // 機身
      g.save();
      g.translate(hx, hy);
      g.fillStyle = '#dc2626';
      scRR(g, -26, -11, 52, 22, 10);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.fillRect(-10, -10, 14, 20);
      g.fillRect(-46, -3, 24, 6);
      g.fillStyle = '#0ea5e9';
      scRR(g, 14, -8, 10, 16, 4);
      g.fill();
      // 高速主旋翼
      g.rotate(T * 20);
      g.strokeStyle = 'rgba(241,245,249,.85)';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(-48, 0);
      g.lineTo(48, 0);
      g.moveTo(0, -48);
      g.lineTo(0, 48);
      g.stroke();
      g.restore();
    }

    g.fillStyle = polOk ? '#6ee7b7' : '#fca5a5';
    g.font = '700 11px ' + FONT;
    g.textAlign = 'center';
    g.fillText(
      !polOk
        ? '⚠ 警戒警力不足，請於右側調派警力淨空降落場周邊'
        : heli.st === 'idle'
          ? '✓ 降落場已淨空待命（可於右側呼叫重症空運後送或緊急空投補給）'
          : '🚁 空勤直升機執行中：' + (heli.mode === 'airlift' ? '重症空中後送' : '緊急空運輜重補給'),
      cx,
      ay + ah - 18,
    );
    g.restore();
  }

  // 站點視圖底部即時無線電 Chatter 條
  const rY = H - radioH - 6;
  const lastC = HS.chatter && HS.chatter.last;
  const rText = lastC ? '📻 [' + lastC.cs + '] ' + lastC.s : '📻 [總指揮站] 各站點與作業區無線電通聯正常';
  g.save();
  g.fillStyle = 'rgba(15,23,34,.92)';
  scRR(g, pad, rY, W - pad * 2, radioH, 5);
  g.fill();
  g.strokeStyle = 'rgba(56,189,248,.28)';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#bae6fd';
  g.font = '600 10.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(rText, pad + 10, rY + radioH / 2, W - pad * 2 - 20);
  g.restore();
}

// ===== 站點 2D 視圖畫布點擊處理 =====
function tacHistStnCanvasClick(inc, hit) {
  if (!hit || !inc) return false;
  const H = tacHistEnsure(inc);
  if (!H) return false;
  if (hit.t === 'hstn_back') {
    tacHistOpenOverview(inc);
    tacUI();
    return true;
  }
  if (hit.t === 'hstn_pat') {
    if (H.med) {
      H.med.selPid = hit.pid;
      if (hit.sev) H.med.medTab = hit.sev;
      msg = '已選取傷患 #' + hit.pid + '（請於右側醫療官／後送官面板操作穩傷、併車與排程）';
    }
    tSideH = '';
    tacUI();
    return true;
  }
  if (hit.t === 'hstn_role') {
    tacHistToggleRoleAll(inc, hit.role);
    tacUI();
    return true;
  }
  if (hit.t === 'hstn_stg') {
    const u = S.units.find((x) => x.id === hit.uid && x.inc === inc.id);
    if (u) {
      const idx = tacHistPickBestSec(inc, u);
      tacHistSendFromStage(inc, u.id, idx);
      tacUI();
    }
    return true;
  }
  if (hit.t === 'hstn_fam') {
    if (typeof tacHistFamilyProcess === 'function') tacHistFamilyProcess(inc);
    tacUI();
    return true;
  }
  return false;
}

// 戰區全域切換某 ICS 幕僚
function tacHistToggleRoleAll(inc, roleKey) {
  const Bs = tacHistBoards(inc);
  if (!Bs.length) return false;
  const cur = Bs.some((B) => B.role && B.role[roleKey]);
  const nxt = !cur;
  let ok = false;
  for (const B of Bs) {
    if (!B.st || !B.st.icp) continue;
    if (nxt) {
      if (B.staffOff) delete B.staffOff[roleKey];
      tacRoleSet(inc, B, roleKey, true);
      if (B.role && B.role[roleKey]) ok = true;
    } else {
      (B.staffOff || (B.staffOff = {}))[roleKey] = 1;
      tacRoleSet(inc, B, roleKey, false);
      ok = true;
    }
  }
  tSideH = tBotH = '';
  return ok;
}

// 照護區一鍵召回所有疲勞過高且空閒的小組至屋外休整
function tacHistRecallFatigued(inc) {
  const Bs = tacHistBoards(inc);
  let n = 0;
  for (const B of Bs) {
    for (const q of B.sq) {
      if (!q.down && !q.carry && tacIn(q) && q.fat >= 0.55) {
        if (tacOrder(inc, q, 'exit', -1, 0, true)) n++;
      }
    }
  }
  msg = n ? '已令 ' + n + ' 組疲勞小組退勤前往後勤照護區降溫休整' : '目前室內無疲勞超過 55% 之小組需立即退勤';
  if (n) radio(inc, '後勤照護區', '已通知 ' + n + ' 組高疲勞人員退勤至後勤照護區補水降溫。');
  tSideH = '';
  return n;
}

// ===== 醫療站右側共用面板：紅／黃／綠區醫療官整理患者卡 ＋ 後送官併車順位排程 =====
function tacHistMedOfficersHTML(inc) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return '';
  const M = H.med;
  const redL = M.queue.filter((p) => p.sev === 'red');
  const yelL = M.queue.filter((p) => p.sev === 'yellow');
  const grnL = M.queue.filter((p) => p.sev === 'green');
  const unregN = M.queue.filter((p) => !p.reg && !(p.cont > 0)).length;
  const ambs = typeof tacHistTransportAmbs === 'function' ? tacHistTransportAmbs(inc) : [];

  let h =
    '<div class="th-spcard">' +
    '<div class="th-chd"><b>🚪 門口二次檢傷官</b><span>檢傷中 ' +
    M.intake.length +
    ' · 已分流 ' +
    M.triOfficer.done +
    '</span></div>' +
    '<div class="sub">覆核升紅 ' +
    M.triOfficer.upgraded +
    ' · 降級 ' +
    M.triOfficer.downgraded +
    ' · 可用運輸 91/95：' +
    ambs.length +
    ' 輛' +
    (H.family && H.family.intrusionRisk > 0.45 ? ' · <span style="color:var(--red)">⚠ 家屬圍堵影響效率</span>' : '') +
    '</div></div>';

  // 四分頁：紅區醫療官 / 黃區醫療官 / 綠區醫療官 / 後送官
  h +=
    '<div class="th-mtabs">' +
    [
      ['red', '🔴 紅區官', redL.length],
      ['yellow', '🟡 黃區官', yelL.length],
      ['green', '🟢 綠區官', grnL.length],
      ['evac', '🚑 後送官', M.queue.length],
    ]
      .map(
        ([tk, tl, cnt]) =>
          '<button data-thmtab="' +
          tk +
          '" class="' +
          (M.medTab === tk ? 'on' : '') +
          '">' +
          tl +
          '<i>' +
          cnt +
          '</i></button>',
      )
      .join('') +
    '</div>';

  if (M.medTab === 'evac') {
    const ordered = M.queue
      .slice()
      .sort((a, b) => (b.pri || 0) - (a.pri || 0) || (a.order || a.id) - (b.order || b.id));
    h +=
      '<div class="th-acts" style="margin:6px 0">' +
      '<button data-thmregall="1" class="th-btn-take"' +
      (unregN ? '' : ' disabled') +
      '>✓ 全部完成登記（' +
      unregN +
      '）</button>' +
      '<button data-tamb="1">🚑 增派救護車</button></div>' +
      '<div class="th-pol-row">' +
      [
        ['auto', '依排程順位'],
        ['red_first', '紅傷快送'],
        ['bus_batch', '95 批次'],
      ]
        .map(
          ([pk, pl]) =>
            '<button data-thmpol="' + pk + '" class="' + (M.policy === pk ? 'on' : '') + '">' + pl + '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="sub" style="margin:4px 0">後送官排程：點「▲/▼」決定先後出發順序，點「併車」配對 2 人同車（限 1重+1輕 或 2輕）' +
      (M.pairSel ? ' · <b style="color:var(--amb)">已選 #' + M.pairSel + '，請選第 2 位配對</b>' : '') +
      '</div>';

    if (!ordered.length) {
      h += '<div class="sub">目前尚無完成二次檢傷之待後送傷患。</div>';
    } else {
      h += '<div class="th-medlist">';
      ordered.slice(0, 14).forEach((p, idx) => {
        const sevC = p.sev === 'red' ? '#f87171' : p.sev === 'yellow' ? '#fbbf24' : '#34d399';
        const isPairPick = M.pairSel === p.id;
        const hospBtns = H.map.hospExits
          .map(
            (he) =>
              '<button data-thmhosp="' +
              p.id +
              ':' +
              he.hospIdx +
              '" class="' +
              (p.hospIdx === he.hospIdx ? 'on' : '') +
              '">' +
              esc(he.name.slice(0, 4)) +
              '</button>',
          )
          .join('');
        h +=
          '<div class="th-medrow' +
          (M.selPid === p.id ? ' sel' : '') +
          (p.pairId ? ' paired' : '') +
          '">' +
          '<div class="th-medtop"><b style="color:' +
          sevC +
          '">' +
          (idx + 1) +
          '. #' +
          p.id +
          ' ' +
          TAC_SEVN[p.sev] +
          (p.pairId ? ' [併P' + p.pairId + ']' : '') +
          '</b><span>' +
          esc(p.fromNm) +
          ' · ' +
          Math.round(p.hp * 100) +
          '%</span></div>' +
          '<div class="th-evac-ctl">' +
          '<button data-thmord="' +
          p.id +
          ':-1"' +
          (idx === 0 ? ' disabled' : '') +
          ' title="提前後送順位">▲</button>' +
          '<button data-thmord="' +
          p.id +
          ':1"' +
          (idx === ordered.length - 1 ? ' disabled' : '') +
          ' title="延後後送順位">▼</button>' +
          '<button data-thmpair="' +
          p.id +
          '" class="' +
          (p.pairId || isPairPick ? 'on' : '') +
          '">' +
          (p.pairId ? '拆併 P' + p.pairId : isPairPick ? '選第2人…' : '併車配對') +
          '</button>' +
          '<button data-thmreg="' +
          p.id +
          '" class="' +
          (p.reg ? '' : 'th-btn-take') +
          '">' +
          (p.reg ? (p.pri ? '取消★' : '★優先') : '登記') +
          '</button></div>' +
          '<div class="th-medhosp"><span>醫院</span>' +
          hospBtns +
          '</div></div>';
      });
      h += '</div>';
    }
  } else {
    // 紅區／黃區／綠區醫療官整理患者卡
    const sev = M.medTab;
    const list = sev === 'red' ? redL : sev === 'yellow' ? yelL : grnL;
    const sevTitle =
      sev === 'red'
        ? '🔴 紅區醫療官（危急穩定）'
        : sev === 'yellow'
          ? '🟡 黃區醫療官（重傷監測）'
          : '🟢 綠區醫療官（輕傷照護）';
    h += '<div class="hd mt">' + sevTitle + ' · 共 ' + list.length + ' 名</div>';
    if (!list.length) {
      h += '<div class="sub">本分區目前無傷患，醫療官待命接收門口二次檢傷分流。</div>';
    } else {
      h += '<div class="th-medlist">';
      for (const p of list.slice(0, 12)) {
        const sevC = sev === 'red' ? '#f87171' : sev === 'yellow' ? '#fbbf24' : '#34d399';
        h +=
          '<div class="th-medrow' +
          (M.selPid === p.id ? ' sel' : '') +
          '">' +
          '<div class="th-medtop"><b style="color:' +
          sevC +
          '">#' +
          p.id +
          ' ' +
          esc(p.fromNm) +
          '</b><span>生命 ' +
          Math.round(p.hp * 100) +
          '% · ' +
          (p.reTriNote || '已檢傷') +
          '</span></div>' +
          '<div class="th-evac-ctl">' +
          '<span class="sub" style="flex:1">' +
          (p.cont > 0
            ? '☣ 待除污'
            : p.stabilized
              ? '✓ 已重點穩傷'
              : '處置進度 ' + Math.round((p.treatProg || 0) * 100) + '%') +
          '</span>' +
          '<button data-thmboost="' +
          p.id +
          '" class="' +
          (p.stabilized ? '' : 'th-btn-take') +
          '"' +
          (p.stabilized ? ' disabled' : '') +
          '>💉 重點穩傷</button>' +
          '<button data-thmreg="' +
          p.id +
          '">' +
          (p.reg ? '✓已登記' : '登記後送') +
          '</button></div></div>';
      }
      h += '</div>';
    }
  }
  return h;
}

// ===== 集結區志工調度共用面板（供集結區 2D 視圖與總覽側欄使用） =====
function tacHistVolPanelHTML(inc) {
  const H = tacHistEnsure(inc);
  if (!H || !H.vol) return '';
  const V = H.vol;
  const rows = [
    ['haul', '📦 輜重搬運', '縮短搬運距離懲罰、加速推車補貨'],
    ['med', '🩺 醫療輔助', '加快門口二次檢傷與登記速度'],
    ['rehab', '🥤 照護補水', '提升輪休恢復並節省飲水消耗'],
    ['family', '👪 家屬接待', '自動核對名單安撫家屬、防闖入'],
  ];
  let h =
    '<div class="hd mt">🦺 集結區志工調派（共 ' +
    V.total +
    ' 名 · 待命 ' +
    V.pool +
    ' 名）</div><div class="th-zlist">';
  for (const [rk, rn, rd] of rows) {
    h +=
      '<div class="th-zrow"><div class="th-znm"><b>' +
      rn +
      '（' +
      V.asg[rk] +
      '）</b><span>' +
      rd +
      '</span></div><div class="th-polctl">' +
      '<button data-thvol="' +
      rk +
      ':-1"' +
      (V.asg[rk] <= 0 ? ' disabled' : '') +
      '>－</button><button data-thvol="' +
      rk +
      ':1"' +
      (V.pool <= 0 ? ' disabled' : '') +
      '>＋</button></div></div>';
  }
  h += '</div>';
  return h;
}

// ===== 站點專屬右側操作面板 HTML =====
function tacHistStnSideHTML(inc) {
  const H = tacHistEnsure(inc);
  if (!H) return '';
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);
  const k = H.stnView || 'icp';
  const meta = tacHistStnMeta(k) || { ic: '🏛', n: '站點', desc: '' };
  const sp = tacHistSpaceOf(inc, k);
  const Bs = tacHistBoards(inc);

  let h =
    '<div class="msheet-hd mob-only"><b>' +
    meta.ic +
    ' ' +
    meta.n +
    '</b><button data-tmpane="side">✕ 關閉</button></div>' +
    '<div class="th-stn-hd">' +
    '<button data-thov="1" class="th-btn-take">← 返回總指揮總覽</button>' +
    '<button data-thrm="' +
    k +
    '">撤除此站點</button></div>';

  if (sp) {
    const need = tacHistSpacePolNeed(sp);
    const cap = tacHistPoliceCap(inc);
    const used = tacHistPoliceUsed(H);
    const ctrlPct = Math.round(tacHistSpaceCtrl(sp) * 100);
    h +=
      '<div class="th-spcard"><div class="th-chd"><b>' +
      sp.ic +
      ' ' +
      esc(sp.name) +
      '</b><span>' +
      TAC_SDN[sp.side] +
      '側 · ' +
      (sp.indoor ? '室內抗煙' : '露天') +
      '</span></div>' +
      '<div class="sub">容量 ' +
      sp.stations.length +
      '/' +
      sp.size +
      ' · 曝光' +
      TAC_HIST_EXP_N[sp.exposure] +
      ' · ' +
      sp.exits +
      ' 出入口 · 運作效率 ' +
      ctrlPct +
      '%</div>' +
      '<div class="th-polctl"><span>👮 警戒警力 ' +
      sp.police +
      '/' +
      need +
      '（全區 ' +
      used +
      '/' +
      cap +
      '）</span><div>' +
      '<button data-thpol="' +
      sp.id +
      ':-1"' +
      (sp.police <= 0 ? ' disabled' : '') +
      '>－</button>' +
      '<button data-thpol="' +
      sp.id +
      ':1"' +
      (used >= cap ? ' disabled' : '') +
      '>＋</button></div></div></div>';
  }

  if (k === 'treat' || k === 'treat2') {
    h += tacHistMedOfficersHTML(inc);
  } else if (k === 'icp') {
    const B0 = Bs[0];
    const slots = B0 ? tacRoleSlots(inc, B0) : 0;
    const usedR = B0 ? Object.values(B0.role || {}).filter(Boolean).length : 0;
    h += '<div class="hd mt">全戰區 ICS 幕僚編組（已派 ' + usedR + '/' + slots + '）</div><div class="th-zlist">';
    for (const r of TAC_ROLE) {
      const on = Bs.some((B) => B.role && B.role[r.k]);
      h +=
        '<div class="th-zrow"><div class="th-znm"><b>' +
        esc(r.n) +
        '</b><span>' +
        esc(r.d) +
        '</span></div><button data-thsrole="' +
        r.k +
        '" class="' +
        (on ? 'on' : '') +
        '">' +
        (on ? '✓ 在位' : '指派') +
        '</button></div>';
    }
    h += '</div>';
    h += '<div class="hd mt">各空間警力管制總表</div><div class="th-zlist">';
    for (const s of H.map.spaces) {
      if (!s.stations.length) continue;
      const nd = tacHistSpacePolNeed(s);
      const cap = tacHistPoliceCap(inc);
      const used = tacHistPoliceUsed(H);
      h +=
        '<div class="th-zrow"><div class="th-znm"><b>' +
        s.ic +
        ' ' +
        esc(s.name) +
        '</b><span>警戒 ' +
        s.police +
        '/' +
        nd +
        '（' +
        s.exits +
        '出口）</span></div><div class="th-polctl">' +
        '<button data-thpol="' +
        s.id +
        ':-1"' +
        (s.police <= 0 ? ' disabled' : '') +
        '>－</button><button data-thpol="' +
        s.id +
        ':1"' +
        (used >= cap ? ' disabled' : '') +
        '>＋</button></div></div>';
    }
    h +=
      '</div><button data-thsup="1" class="th-btn-take" style="width:100%;margin-top:8px"' +
      (H.logi.reqT > 0 ? ' disabled' : '') +
      '>' +
      (H.logi.reqT > 0 ? '🚚 補給車途中（' + Math.ceil(H.logi.reqT) + 's）' : '🚚 呼叫後勤輜重補給車') +
      '</button>';
  } else if (k === 'rehab') {
    const fatigued = [];
    for (const B of Bs) for (const q of B.sq) if (!q.down && q.fat >= 0.45) fatigued.push({ q, B });
    h +=
      '<div class="hd mt">輪休降溫與飲水補給</div>' +
      '<div class="sub">飲水補給存量：<b>' +
      Math.round(H.logi.rehab) +
      '%</b>' +
      (sp && sp.ty === 'shop' ? ' · 友善店家空調加成 +15%' : '') +
      '</div>' +
      '<div class="th-acts" style="margin:6px 0">' +
      '<button data-threst="1" class="th-btn-take">🥤 召回高疲勞小組輪休</button>' +
      '<button data-thsup="1"' +
      (H.logi.reqT > 0 ? ' disabled' : '') +
      '>🚚 補充輜重</button></div>' +
      '<div class="hd mt">人員編組輪休狀態（目前 ' +
      (H.rehabLog ? H.rehabLog.length : 0) +
      ' 組出入）</div>';
    if (!fatigued.length) h += '<div class="sub">目前各分區隊員體力狀況良好。</div>';
    else {
      for (const { q } of fatigued.slice(0, 10)) {
        h +=
          '<div class="th-urow"><b>' +
          esc(q.cs) +
          '</b><span>疲勞 ' +
          Math.round(q.fat * 100) +
          '% · ' +
          (tacIn(q) ? '室內作業中' : '照護區休整中') +
          '</span></div>';
      }
    }
  } else if (k === 'stage') {
    const staged = tacHistStageUnits(inc);
    h +=
      '<div class="hd mt">待命集結車輛（' +
      staged.length +
      ' 輛）</div>' +
      '<div class="th-acts" style="margin-bottom:6px">' +
      '<button data-thbal="1" class="th-btn-take"' +
      (staged.length ? '' : ' disabled') +
      '>⚡ 一鍵平衡分派</button>' +
      '<button data-thhold="1">' +
      (H.stageHold ? '新車先集結：開' : '新車先集結：關') +
      '</button></div>';
    if (!staged.length) h += '<div class="sub">目前待命集結區無車輛。</div>';
    for (const u of staged) {
      h +=
        '<div class="th-urow"><div class="th-unm"><b>' +
        tacHistVehIc(u.code) +
        ' ' +
        esc(u.cs) +
        '</b></div><div class="th-ubtns">' +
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
    h += tacHistVolPanelHTML(inc);
  } else if (k === 'media') {
    h +=
      '<div class="hd mt">聯訪新聞發布與突發應變</div>' +
      (typeof tacHistOpsAlertsHTML === 'function' ? tacHistOpsAlertsHTML(inc) : '') +
      '<div class="sub">' +
      (sp && sp.exposure === 'high'
        ? '目前位於高曝光空間，發布說明與處理突發提問可獲得額外媒體信任加成。'
        : '目前空間曝光度為「' +
          (sp ? TAC_HIST_EXP_N[sp.exposure] : '中') +
          '」，可於總覽拖移至高曝光廣場提升溝通成效。') +
      '</div>';
  } else if (k === 'morgue') {
    h +=
      '<div class="hd mt">遺體尊嚴安置管理</div>' +
      '<div class="sub">已妥善安置：<b>' +
      H.morgue.bodies +
      '</b> 名 · 尚未移置：<b>' +
      H.morgue.exposed +
      '</b> 名</div>' +
      '<div class="sub" style="margin-top:4px">' +
      (sp && sp.exposure === 'high'
        ? '⚠ 警告：高曝光空間易遭拍攝，請於總覽將遺體暫置處移至低曝光空間（活動中心／橋下）。'
        : '✓ 隱蔽條件良好，請維持足夠警戒警力防止圍觀闖入。') +
      '</div>';
  } else if (k === 'air') {
    const ld = typeof tacHistLogiDist === 'function' ? tacHistLogiDist(inc) : null;
    const dRow = (nm, info) =>
      '<div class="th-urow"><b>' +
      nm +
      '</b><span style="color:' +
      (info && info.far ? 'var(--red)' : 'var(--grn)') +
      '">' +
      (info ? '距離 ' + info.d + ' 格 · ' + info.lbl + (info.far ? '（⚠ 搬運耗時）' : '') : '尚未配置目標站') +
      '</span></div>';
    h +=
      '<div class="hd mt">氣瓶充填與輜重搬運距離</div>' +
      '<div class="sub">氣瓶 <b>' +
      Math.round(H.logi.air) +
      '%</b> · 醫材 <b>' +
      Math.round(H.logi.med) +
      '%</b> · 飲水 <b>' +
      Math.round(H.logi.rehab) +
      '%</b></div>' +
      (ld
        ? dRow('→ 醫療站（醫材）', ld.medSp ? ld.toMed : null) +
          dRow('→ 照護區（飲水）', ld.rehSp ? ld.toRehab : null) +
          dRow('→ 作業區（氣瓶）', ld.toCore)
        : '') +
      '<div class="sub" style="margin-top:4px">搬運志工支援：' +
      (H.vol ? H.vol.asg.haul : 0) +
      ' 名（可至集結區加派以抵銷搬運距離）</div>' +
      '<button data-thsup="1" class="th-btn-take" style="width:100%;margin-top:6px"' +
      (H.logi.reqT > 0 ? ' disabled' : '') +
      '>' +
      (H.logi.reqT > 0 ? '🚚 補給車途中（' + Math.ceil(H.logi.reqT) + 's）' : '🚚 請求後勤輜重補給車') +
      '</button>';
  } else if (k === 'family') {
    const F = H.family || { waiting: 0, reunited: 0, intrusionRisk: 0, cd: 0 };
    const riskPct = Math.round((F.intrusionRisk || 0) * 100);
    h +=
      '<div class="hd mt">家屬安撫與失聯名單查詢</div>' +
      '<div class="sub">現場等候家屬：<b>' +
      F.waiting +
      '</b> 組 · 已核對安撫：<b>' +
      F.reunited +
      '</b> 組 · 醫療站闖入風險：<b style="color:' +
      (riskPct > 45 ? 'var(--red)' : 'var(--grn)') +
      '">' +
      riskPct +
      '%</b></div>' +
      '<button data-thfam="1" class="th-btn-take" style="width:100%;margin-top:6px"' +
      (F.cd > 0 ? ' disabled' : '') +
      '>' +
      (F.cd > 0 ? '核對名單中（' + Math.ceil(F.cd) + 's）' : '📋 核對失聯名單並安撫家屬（評鑑 +1）') +
      '</button>' +
      '<div class="sub" style="margin-top:6px">家屬接待志工：' +
      (H.vol ? H.vol.asg.family : 0) +
      ' 名（派駐志工可持續自動安撫並壓低闖入風險）</div>';
  } else if (k === 'lz') {
    const heli = H.lz ? H.lz.heli : { st: 'idle', cd: 0, airliftN: 0, supplyN: 0 };
    const polOk = sp && (sp.police || 0) >= tacHistSpacePolNeed(sp);
    const busy = heli.st !== 'idle' || heli.cd > 0;
    h +=
      '<div class="hd mt">降落場空勤支援調度</div>' +
      '<div class="sub">累計空運重症：<b>' +
      heli.airliftN +
      '</b> 人 · 空運補給：<b>' +
      heli.supplyN +
      '</b> 次</div>' +
      '<div class="sub" style="margin:4px 0;color:' +
      (polOk ? 'var(--grn)' : 'var(--red)') +
      '">' +
      (polOk ? '✓ 周邊警力淨空完成，允許直升機起降' : '⚠ 須先於上方調派足夠警力淨空降落場') +
      '</div>' +
      '<div class="th-acts" style="margin-top:6px">' +
      '<button data-thlz="airlift" class="th-btn-take"' +
      (!polOk || busy || !H.med.queue.length ? ' disabled' : '') +
      '>🚁 重症空中後送</button>' +
      '<button data-thlz="supply"' +
      (!polOk || busy ? ' disabled' : '') +
      '>📦 空運緊急補給</button></div>' +
      (heli.st !== 'idle'
        ? '<div class="sub" style="margin-top:4px;color:var(--amb)">直升機執行中：' +
          (heli.st === 'inbound' ? '進場降落中…' : heli.st === 'landed' ? '地面裝卸作業中…' : '爬升離場中…') +
          '</div>'
        : heli.cd > 0
          ? '<div class="sub" style="margin-top:4px">航程冷卻中（剩 ' + Math.ceil(heli.cd) + ' 秒）</div>'
          : '');
  }

  return h;
}

// ===== 站點 2D 視圖底部快速切換列 =====
function tacHistStnBotHTML(inc) {
  const H = tacHistEnsure(inc);
  if (!H || !H.map) return '';
  const cur = H.stnView;
  const placed = TAC_HIST_STNS.filter((st) => tacHistSpaceOf(inc, st.k));
  return (
    '<div class="th-bot">' +
    '<div class="th-bot-l"><b>' +
    (tacHistStnMeta(cur) ? tacHistStnMeta(cur).ic + ' ' + tacHistStnMeta(cur).n : '站點 2D 視圖') +
    '</b><span>切換檢視其他已設站點，或按 Esc 返回總指揮總覽</span></div>' +
    '<div class="th-bot-r">' +
    '<button data-thov="1" class="th-btn-take">← 總指揮總覽</button>' +
    placed
      .map(
        (st) =>
          '<button data-thstn="' +
          st.k +
          '" class="' +
          (cur === st.k ? 'on' : '') +
          '">' +
          st.ic +
          ' ' +
          st.sh +
          '</button>',
      )
      .join('') +
    '</div></div>'
  );
}
