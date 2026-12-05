// 局本部・救災救護指揮中心（119 CAD）室內俯視圖繪製
'use strict';

// 繪製單一俯視坐姿人員（面向北方螢幕牆；role: 'chief' | 'disp' | 'nurse'）
function ccDrawPerson(g, x, y, role, t, idx, busy) {
  const sway = Math.sin(t * (busy ? 3.6 : 1.3) + idx * 1.7) * (busy ? 0.08 : 0.03);
  const typeL = busy ? Math.sin(t * 11 + idx * 2.3) * 1.8 : 0;
  const typeR = busy ? Math.cos(t * 11 + idx * 2.3) * 1.8 : 0;
  g.save();
  g.translate(x, y);
  g.rotate(sway);
  // 旋轉椅背（在人員身後）
  g.fillStyle = role === 'chief' ? '#3b2f1d' : '#232933';
  g.strokeStyle = role === 'chief' ? '#c9963a' : '#485466';
  g.lineWidth = 1;
  scRR(g, -11, 4, 22, 7, 3);
  g.fill();
  g.stroke();
  // 雙手前伸操作鍵盤／話機
  const sleeve = role === 'chief' ? '#1f3454' : role === 'nurse' ? '#165c52' : '#224066';
  g.strokeStyle = sleeve;
  g.lineWidth = 3.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-8, -1);
  g.lineTo(-6, -11 + typeL);
  g.moveTo(8, -1);
  g.lineTo(6, -11 + typeR);
  g.stroke();
  g.fillStyle = '#e8c4a2';
  g.beginPath();
  g.arc(-6, -11.5 + typeL, 2.1, 0, TAU);
  g.arc(6, -11.5 + typeR, 2.1, 0, TAU);
  g.fill();
  // 肩膀與制服
  g.fillStyle = sleeve;
  scRR(g, -10.5, -5, 21, 10, 5);
  g.fill();
  g.strokeStyle = role === 'chief' ? '#e9a13b' : role === 'nurse' ? '#5dcaa5' : '#60a5fa';
  g.lineWidth = 1.1;
  g.stroke();
  // 主管肩章／護理師十字標記
  if (role === 'chief') {
    g.fillStyle = '#f3c43b';
    g.fillRect(-9.5, -2.5, 3, 5);
    g.fillRect(6.5, -2.5, 3, 5);
  } else if (role === 'nurse') {
    g.fillStyle = '#ecfdf5';
    g.fillRect(5.2, -1.5, 3.2, 1);
    g.fillRect(6.3, -2.6, 1, 3.2);
  }
  // 頭部與耳麥
  g.fillStyle = '#242220';
  g.beginPath();
  g.arc(0, -1.5, 5.4, 0, TAU);
  g.fill();
  g.fillStyle = '#e5c09e';
  g.beginPath();
  g.arc(0, -4.6, 3.4, Math.PI * 0.15, Math.PI * 0.85, true);
  g.fill();
  // 耳麥頭箍與話筒
  g.strokeStyle = role === 'chief' ? '#f3c43b' : '#cbd5e1';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, -1.5, 5.9, Math.PI * 1.05, Math.PI * 1.95);
  g.stroke();
  g.beginPath();
  g.moveTo(5.6, -2);
  g.lineTo(3.2, -7.5);
  g.stroke();
  g.restore();
}

// 繪製單一作業席位（空席或有人入座）
function ccDrawDesk(g, x, y, w, h, opt) {
  const { label, occ, role, t, idx, busy, accent } = opt;
  // 桌面
  g.fillStyle = occ ? '#242c36' : '#181c22';
  g.strokeStyle = occ ? accent : 'rgba(255,255,255,.12)';
  g.lineWidth = occ ? 1.3 : 1;
  scRR(g, x - w / 2, y - h / 2, w, h, 4);
  g.fill();
  g.stroke();
  // 雙螢幕（面向南方人員）
  const mw = w * 0.34,
    mh = 4.5,
    my = y - h / 2 + 4;
  for (const dx of [-w * 0.21, w * 0.21]) {
    g.fillStyle = '#0d1117';
    g.fillRect(x + dx - mw / 2, my, mw, mh);
    if (occ) {
      const pulse = 0.68 + 0.28 * Math.sin(t * 3.5 + idx + dx);
      g.fillStyle =
        role === 'chief'
          ? `rgba(233,161,59,${pulse.toFixed(2)})`
          : role === 'nurse'
            ? `rgba(93,202,165,${pulse.toFixed(2)})`
            : `rgba(125,179,232,${pulse.toFixed(2)})`;
      g.fillRect(x + dx - mw / 2 + 1, my + 1, mw - 2, mh - 2);
      // 螢幕投射在桌面上的微光
      g.fillStyle =
        role === 'chief' ? 'rgba(233,161,59,.10)' : role === 'nurse' ? 'rgba(93,202,165,.10)' : 'rgba(125,179,232,.10)';
      g.fillRect(x + dx - mw / 2 - 1, my + mh, mw + 2, 6);
    } else {
      g.fillStyle = 'rgba(255,255,255,.06)';
      g.fillRect(x + dx - mw / 2 + 1, my + 1, mw - 2, mh - 2);
    }
  }
  // 鍵盤與話機
  g.fillStyle = occ ? '#333c48' : '#20252d';
  g.fillRect(x - w * 0.18, y + 1, w * 0.36, 4);
  g.fillStyle = occ && busy ? '#e2564f' : '#2a313b';
  g.fillRect(x + w * 0.24, y, 5, 5);
  // 席位後方空椅或入座人員
  if (occ) {
    ccDrawPerson(g, x, y + h / 2 + 11, role, t, idx, busy);
    if (busy && Math.sin(t * 5 + idx * 2) > 0.2) {
      g.strokeStyle = accent;
      g.lineWidth = 1;
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(x, y + h / 2 + 10, 14 + ((t * 14 + idx * 4) % 7), Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.globalAlpha = 1;
    }
  } else {
    g.fillStyle = '#1b2028';
    g.strokeStyle = 'rgba(255,255,255,.10)';
    g.lineWidth = 1;
    scRR(g, x - 9, y + h / 2 + 5, 18, 10, 4);
    g.fill();
    g.stroke();
    g.fillStyle = '#232830';
    scRR(g, x - 10, y + h / 2 + 12, 20, 4, 2);
    g.fill();
  }
  // 席位標籤
  g.font = '600 9px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = occ ? accent : 'rgba(157,154,146,.52)';
  g.fillText(label + (occ ? '' : ' · 空席'), x, y + h / 2 + 23);
}

function drawCCView() {
  const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('ccView'));
  if (!cv) return;
  const W = cv.clientWidth || 340,
    H = 224;
  const d = window.devicePixelRatio || 1;
  const pw = Math.round(W * d),
    ph = Math.round(H * d);
  if (cv.width !== pw || cv.height !== ph) {
    cv.width = pw;
    cv.height = ph;
  }
  const g = cv.getContext('2d');
  if (!g) return;
  g.setTransform(d, 0, 0, d, 0, 0);
  const t = performance.now() / 1000;
  const cc = S.cc || { disp: 1, nurse: 0, dispOn: 1, nurseOn: 1 };
  const activeCalls = S.inc.length;
  const hasUrg = S.inc.some((i) => i.req || KIND[i.k].cls === '火警');
  const hasEms = S.inc.some((i) => KIND[i.k].cls === '救護' || i.pm.ohca || i.pm.trap > 0);
  let idleN = 0;
  for (let i = 0; i < S.nst; i++) idleN += S.ix && S.ix.idle ? S.ix.idle[i] : 0;

  // 室地板與格線
  g.fillStyle = '#10141a';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.035)';
  g.lineWidth = 1;
  for (let x = 16; x < W; x += 20) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 16; y < H; y += 20) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }

  // 外牆邊框
  g.strokeStyle = 'rgba(125,179,232,.25)';
  g.lineWidth = 2;
  g.strokeRect(4, 4, W - 8, H - 8);

  // 北側 119 巨幅勤務電子螢幕牆
  const wx = 14,
    wy = 10,
    ww = W - 28,
    wh = 30;
  g.fillStyle = '#0a0f17';
  g.strokeStyle = hasUrg ? 'rgba(226,86,79,.65)' : 'rgba(125,179,232,.45)';
  g.lineWidth = 1.4;
  scRR(g, wx, wy, ww, wh, 4);
  g.fill();
  g.stroke();
  // 螢幕牆三格內容（左側 GIS 迷你圖、中央 119 態勢、右側時鐘／待命）
  const seg = ww / 3;
  g.strokeStyle = 'rgba(255,255,255,.08)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(wx + seg, wy + 3);
  g.lineTo(wx + seg, wy + wh - 3);
  g.moveTo(wx + seg * 2, wy + 3);
  g.lineTo(wx + seg * 2, wy + wh - 3);
  g.stroke();
  // 迷你地圖點位（含淡色 GIS 網格線）
  g.fillStyle = 'rgba(125,179,232,.14)';
  g.fillRect(wx + 5, wy + 4, seg - 10, wh - 8);
  g.strokeStyle = 'rgba(125,179,232,.22)';
  g.lineWidth = 0.7;
  for (let gx = wx + 14; gx < wx + seg - 6; gx += 12) {
    g.beginPath();
    g.moveTo(gx, wy + 4);
    g.lineTo(gx, wy + wh - 4);
    g.stroke();
  }
  for (let gy = wy + 11; gy < wy + wh - 4; gy += 8) {
    g.beginPath();
    g.moveTo(wx + 5, gy);
    g.lineTo(wx + seg - 5, gy);
    g.stroke();
  }
  g.font = '600 7.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.fillStyle = 'rgba(158,203,242,.65)';
  g.fillText('GIS', wx + 8, wy + 6);
  for (let i = 0; i < Math.min(6, activeCalls); i++) {
    const ix = wx + 10 + ((i * 23 + 11) % Math.max(12, seg - 20)),
      iy = wy + 8 + ((i * 13 + 5) % (wh - 16));
    g.fillStyle = i === 0 && hasUrg ? '#e2564f' : '#e9a13b';
    g.beginPath();
    g.arc(ix, iy, 2.2, 0, TAU);
    g.fill();
  }
  g.font = '600 9.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#eceae3';
  g.fillText('119 勤務指揮態勢牆', wx + ww / 2, wy + 11);
  g.font = '600 9px ' + FONT;
  g.fillStyle = activeCalls ? '#e9a13b' : '#5dcaa5';
  g.fillText(activeCalls ? '受理案件 ' + activeCalls + ' 件' : '全市平穩待命', wx + ww / 2, wy + 22);
  g.fillStyle = '#9ecbf2';
  g.fillText('待命 ' + idleN + '/' + S.units.length + ' 輛', wx + seg * 2.5, wy + 11);
  g.fillStyle = '#9d9a92';
  g.fillText('第 ' + S.day + ' 日 ' + fmt(S.t), wx + seg * 2.5, wy + 22);

  // 區域地板標線：左翼（派遣席）、中央（主管高台）、右翼（護理席）
  const midX = W * 0.52,
    leftW = W * 0.35,
    rightX = W * 0.86;
  // 中央主管指揮台地毯
  g.fillStyle = 'rgba(233,161,59,.07)';
  g.strokeStyle = 'rgba(233,161,59,.28)';
  g.lineWidth = 1;
  scRR(g, midX - 38, 82, 76, 78, 6);
  g.fill();
  g.stroke();
  // 左右翼區塊底色
  g.fillStyle = 'rgba(125,179,232,.04)';
  scRR(g, 10, 48, leftW, 146, 5);
  g.fill();
  g.fillStyle = 'rgba(93,202,165,.04)';
  scRR(g, W * 0.71, 48, W * 0.29 - 10, 146, 5);
  g.fill();

  // 分區標頭字樣
  g.font = '600 8.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = 'rgba(125,179,232,.75)';
  g.fillText('派遣席 (' + cc.disp + '/4)', 10 + leftW / 2, 51);
  g.fillStyle = 'rgba(233,161,59,.85)';
  g.fillText('中央主管席', midX, 86);
  g.fillStyle = 'rgba(93,202,165,.75)';
  g.fillText('護理分流席 (' + cc.nurse + '/2)', W * 0.71 + (W * 0.29 - 10) / 2, 51);

  // 1) 左翼 4 席派遣員（2×2 配置，開局即有 派1 入座）
  const dw = Math.min(44, Math.max(36, leftW * 0.38)),
    dh = 17;
  const dCols = [10 + leftW * 0.26, 10 + leftW * 0.74],
    dRows = [78, 142];
  for (let i = 0; i < 4; i++) {
    const col = i % 2,
      row = i >> 1;
    ccDrawDesk(g, dCols[col], dRows[row], dw, dh, {
      label: '派' + (i + 1),
      occ: i < cc.disp,
      role: 'disp',
      t,
      idx: i + 1,
      busy: i < cc.disp && !!cc.dispOn && activeCalls > 0,
      accent: '#7db3e8',
    });
  }

  // 2) 中央主管席（玩家固定就座）
  ccDrawDesk(g, midX, 112, Math.min(62, Math.max(52, W * 0.18)), 19, {
    label: '主管（你）',
    occ: true,
    role: 'chief',
    t,
    idx: 0,
    busy: activeCalls > 0,
    accent: '#e9a13b',
  });

  // 3) 右翼 2 席分流護理師（上下兩席，購買即入座）
  const nw = Math.min(52, Math.max(40, W * 0.15)),
    nh = 17;
  const nRows = [78, 142];
  for (let i = 0; i < 2; i++) {
    ccDrawDesk(g, rightX - 3, nRows[i], nw, nh, {
      label: '護' + (i + 1),
      occ: i < cc.nurse,
      role: 'nurse',
      t,
      idx: 10 + i,
      busy: i < cc.nurse && !!cc.nurseOn && hasEms,
      accent: '#5dcaa5',
    });
  }

  // 底部狀態列
  g.fillStyle = 'rgba(12,15,20,.88)';
  g.fillRect(5, H - 21, W - 10, 16);
  g.font = '500 9.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#9d9a92';
  g.fillText('在席：主管 1 · 派遣員 ' + cc.disp + '/4 · 護理師 ' + cc.nurse + '/2', 12, H - 13);
  g.textAlign = 'right';
  g.fillStyle = cc.dispOn ? '#5dcaa5' : '#e9a13b';
  g.fillText(cc.dispOn ? '自動派遣 運作中' : '自動派遣 已暫停', W - 12, H - 13);
}
