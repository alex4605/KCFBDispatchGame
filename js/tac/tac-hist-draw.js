// 戰術指揮：歷史性案件 2D 真實街廓總覽圖（聯外幹道＋窄化真實柏油馬路＋周遭民宅與騎樓街廓＋案類封路路障＋專屬地標空間＋動態行駛救護車／搬運志工輜重推車／直升機＋無線電 Chatter 跑馬條）
'use strict';

// 純確定性雜湊（0..1，不依賴隨機數以確保零閃爍與回歸一致）
function _thHash(a, b, c) {
  let n = ((a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 1442695041) | 0;
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// 真實比例尺：每公尺像素數（總覽圖依道路寬、站點俯視圖依場地實際尺寸設定；車輛、車格、建物地塊一律以公尺換算）
let TAC_HIST_PPM = 4;
const _thM = (m) => m * TAC_HIST_PPM;
// 取得街道動態車輛對應的單位（找不到時以呼號／車種建立繪圖用替身）
// ===== 空勤直升機俯視圖（以 UH-60M 為準：全長 19.8 m、機身寬 2.4 m、主旋翼半徑 8.2 m、尾旋翼直徑 3.4 m）=====
// 以公尺為單位繪製，ppm 為像素／公尺；機頭朝 +x。spin：0 停機（旋翼靜止）～1 全速（旋翼盤）
function tacHistDrawHeli(g, x, y, ang, ppm, T, spin, alt) {
  const sp = spin === undefined ? 1 : spin;
  const h = alt || 0; // 離地高度（0~1）：影子偏移與縮小
  g.save();
  // 地面影子（高度越高越偏移、越淡）
  g.save();
  g.translate(x + h * ppm * 6, y + h * ppm * 9);
  g.rotate(ang);
  g.scale(ppm, ppm);
  g.fillStyle = 'rgba(0,0,0,' + (0.32 - h * 0.18).toFixed(3) + ')';
  g.beginPath();
  g.ellipse(1.2, 0, 5.4, 1.4, 0, 0, TAU);
  g.fill();
  g.fillRect(-12.5, -0.35, 9, 0.7);
  if (sp > 0.2) {
    g.fillStyle = 'rgba(0,0,0,' + (0.1 - h * 0.05).toFixed(3) + ')';
    g.beginPath();
    g.arc(0.3, 0, 8.2, 0, TAU);
    g.fill();
  }
  g.restore();

  g.translate(x, y);
  g.rotate(ang);
  const sc = 1 + h * 0.12;
  g.scale(ppm * sc, ppm * sc);
  // 尾桁（漸細）
  g.fillStyle = '#e2e8f0';
  g.beginPath();
  g.moveTo(-3.2, -0.6);
  g.lineTo(-12.6, -0.25);
  g.lineTo(-12.6, 0.25);
  g.lineTo(-3.2, 0.6);
  g.closePath();
  g.fill();
  // 尾桁紅色警示帶
  g.fillStyle = '#dc2626';
  g.fillRect(-11.2, -0.29, 1.1, 0.58);
  // 水平安定面
  g.fillStyle = '#cbd5e1';
  g.beginPath();
  g.moveTo(-11.4, -2.2);
  g.lineTo(-12.4, -2.2);
  g.lineTo(-12.6, 2.2);
  g.lineTo(-11.6, 2.2);
  g.closePath();
  g.fill();
  // 垂直尾翼＋尾旋翼（俯視為右側一條葉盤）
  g.fillStyle = '#94a3b8';
  g.fillRect(-13.4, -0.18, 1.4, 0.36);
  g.fillStyle = sp > 0.2 ? 'rgba(226,232,240,.45)' : '#475569';
  g.fillRect(-14.4, 0.32, 3.4, sp > 0.2 ? 0.22 : 0.12);
  // 機身（圓潤機鼻、方形客艙）
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.moveTo(-3.6, -1.15);
  g.lineTo(4.4, -1.2);
  g.quadraticCurveTo(6.6, -1.05, 6.8, 0);
  g.quadraticCurveTo(6.6, 1.05, 4.4, 1.2);
  g.lineTo(-3.6, 1.15);
  g.quadraticCurveTo(-4.1, 0, -3.6, -1.15);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(15,23,42,.45)';
  g.lineWidth = 0.08;
  g.stroke();
  // 機身側邊紅／藍塗裝條
  g.fillStyle = '#dc2626';
  g.fillRect(-3.4, -1.18, 7.6, 0.32);
  g.fillRect(-3.4, 0.86, 7.6, 0.32);
  g.fillStyle = '#1d4ed8';
  g.fillRect(-3.4, -0.86, 7.4, 0.12);
  g.fillRect(-3.4, 0.74, 7.4, 0.12);
  // 駕駛艙擋風玻璃
  g.fillStyle = '#0c4a6e';
  g.beginPath();
  g.moveTo(4.6, -0.95);
  g.quadraticCurveTo(6.3, -0.8, 6.45, 0);
  g.quadraticCurveTo(6.3, 0.8, 4.6, 0.95);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(186,230,253,.55)';
  g.fillRect(5.0, -0.6, 0.5, 0.35);
  // 雙引擎艙與排氣
  g.fillStyle = '#cbd5e1';
  scRR(g, -1.8, -0.85, 3.6, 0.55, 0.25);
  g.fill();
  scRR(g, -1.8, 0.3, 3.6, 0.55, 0.25);
  g.fill();
  g.fillStyle = '#334155';
  g.fillRect(-2.2, -0.8, 0.4, 0.45);
  g.fillRect(-2.2, 0.35, 0.4, 0.45);
  // 外掛吊掛救生吊車（右前）
  g.fillStyle = '#64748b';
  g.fillRect(2.6, 1.15, 0.9, 0.35);
  // 主旋翼
  g.translate(0.3, 0);
  if (sp > 0.2) {
    g.fillStyle = 'rgba(226,232,240,' + (0.1 + sp * 0.08).toFixed(3) + ')';
    g.beginPath();
    g.arc(0, 0, 8.2, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(241,245,249,.35)';
    g.lineWidth = 0.12;
    g.stroke();
  }
  g.rotate((T || 0) * 22 * sp);
  g.strokeStyle = sp > 0.2 ? 'rgba(241,245,249,.55)' : '#334155';
  g.lineWidth = 0.53;
  g.lineCap = 'round';
  g.beginPath();
  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi * Math.PI) / 2 + (sp > 0.2 ? 0 : 0.3);
    g.moveTo(Math.cos(ba) * 0.5, Math.sin(ba) * 0.5);
    g.lineTo(Math.cos(ba) * 8.2, Math.sin(ba) * 8.2);
  }
  g.stroke();
  g.fillStyle = '#1e293b';
  g.beginPath();
  g.arc(0, 0, 0.55, 0, TAU);
  g.fill();
  g.restore();
}

function _thVehUnit(actor, code) {
  const u =
    typeof S !== 'undefined' && S.units
      ? S.units.find((x) => (actor.uid !== undefined && x.id === actor.uid) || (actor.cs && x.cs === actor.cs))
      : null;
  return u || { id: actor.uid || 0, code: actor.code || code, cs: actor.cs || '' };
}

// 將畫布座標轉為 8x8 交通空間沙盤格位
function tacHistGridAt(inc, x, y) {
  const G = inc && inc.hist && inc.hist._gridGeo;
  if (!G) return null;
  if (x < G.x || y < G.y || x > G.x + G.w || y > G.y + G.h) return null;
  const maxC = (typeof TAC_HIST_COLS === 'number' ? TAC_HIST_COLS : 8) - 1;
  const maxR = (typeof TAC_HIST_ROWS === 'number' ? TAC_HIST_ROWS : 8) - 1;
  const gx = Math.max(0, Math.min(maxC, Math.floor((x - G.x) / G.cw)));
  const gy = Math.max(0, Math.min(maxR, Math.floor((y - G.y) / G.ch)));
  return { gx, gy };
}

// 計算路徑點（支援在窄馬路上依方向微偏車道）
function tacHistPathPoint(G, path, pVal) {
  if (!path || !path.length) return { x: G.x, y: G.y, ang: 0 };
  if (path.length === 1) {
    return { x: G.x + (path[0][0] + 0.5) * G.cw, y: G.y + (path[0][1] + 0.5) * G.ch, ang: 0 };
  }
  const segF = Math.min(path.length - 1.0001, Math.max(0, pVal * (path.length - 1)));
  const idx = Math.floor(segF);
  const frac = segF - idx;
  const p0 = path[idx],
    p1 = path[idx + 1];
  const x0 = G.x + (p0[0] + 0.5) * G.cw;
  const y0 = G.y + (p0[1] + 0.5) * G.ch;
  const x1 = G.x + (p1[0] + 0.5) * G.cw;
  const y1 = G.y + (p1[1] + 0.5) * G.ch;
  return {
    x: x0 + (x1 - x0) * frac,
    y: y0 + (y1 - y0) * frac,
    ang: Math.atan2(y1 - y0, x1 - x0),
  };
}

// 繪製俯視多層次行道樹（含地面落影、樹冠層次與亮點）
function tacHistDrawTree2D(g, x, y, r, seed) {
  const rad = Math.max(2.5, r);
  g.save();
  // 地面投影
  g.fillStyle = 'rgba(2,6,14,.34)';
  g.beginPath();
  g.arc(x + 1.8, y + 2.1, rad * 1.02, 0, TAU);
  g.fill();
  // 深色底層樹冠
  g.fillStyle = _thHash(seed, 1, 7) > 0.5 ? '#1b4332' : '#1e462f';
  g.beginPath();
  g.arc(x, y, rad, 0, TAU);
  g.fill();
  // 次層叢生葉團
  g.fillStyle = _thHash(seed, 2, 11) > 0.5 ? '#2d6a4f' : '#2f7349';
  for (let i = 0; i < 3; i++) {
    const a = _thHash(seed, i, 19) * TAU;
    g.beginPath();
    g.arc(x + Math.cos(a) * rad * 0.34, y + Math.sin(a) * rad * 0.34, rad * 0.55, 0, TAU);
    g.fill();
  }
  // 左上受光亮面
  g.fillStyle = 'rgba(134,239,172,.32)';
  g.beginPath();
  g.arc(x - rad * 0.28, y - rad * 0.28, rad * 0.42, 0, TAU);
  g.fill();
  g.restore();
}

// 繪製路邊停放民用自小客車或機車（極細俯視剪影）
function tacHistDrawParkedCar(g, x, y, ang, seed, isScooter) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  if (isScooter) {
    const scols = ['#64748b', '#991b1b', '#1d4ed8', '#cbd5e1', '#334155', '#0f766e'];
    // 機車：長 1.9 m × 寬 0.7 m
    const sl = _thM(1.9),
      sw = _thM(0.7);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(-sl / 2 + sw * 0.2, -sw / 2 + sw * 0.25, sl, sw);
    g.fillStyle = scols[Math.floor(_thHash(seed, 3, 5) * scols.length)];
    scRR(g, -sl / 2, -sw / 2, sl, sw, sw * 0.45);
    g.fill();
    g.fillStyle = '#0f172a';
    g.fillRect(-sl * 0.2, -sw * 0.36, sl * 0.4, sw * 0.72); // 坐墊
    g.fillStyle = '#cbd5e1';
    g.fillRect(sl * 0.36, -sw * 0.5, sl * 0.06, sw); // 把手
    g.restore();
    return;
  }
  const cols = ['#475569', '#64748b', '#334155', '#7f1d1d', '#1e3a5f', '#78716c', '#94a3b8', '#e5e7eb'];
  const col = cols[Math.floor(_thHash(seed, 4, 9) * cols.length)];
  // 自小客車：長 4.6 m × 寬 1.8 m
  const len = _thM(4.6),
    wid = _thM(1.8),
    rr = wid * 0.28;
  g.fillStyle = 'rgba(0,0,0,.36)';
  scRR(g, -len / 2 + wid * 0.15, -wid / 2 + wid * 0.2, len, wid, rr);
  g.fill();
  g.fillStyle = col;
  scRR(g, -len / 2, -wid / 2, len, wid, rr);
  g.fill();
  // 前擋、後擋與車頂
  g.fillStyle = '#0f172a';
  g.fillRect(len * 0.12, -wid / 2 + wid * 0.12, len * 0.17, wid * 0.76);
  g.fillRect(-len * 0.36, -wid / 2 + wid * 0.14, len * 0.11, wid * 0.72);
  g.fillStyle = 'rgba(255,255,255,.16)';
  g.fillRect(-len * 0.24, -wid / 2 + wid * 0.16, len * 0.36, wid * 0.68);
  // 後視鏡
  g.fillStyle = col;
  g.fillRect(len * 0.1, -wid / 2 - wid * 0.1, len * 0.04, wid * 0.1);
  g.fillRect(len * 0.1, wid / 2, len * 0.04, wid * 0.1);
  g.restore();
}

// 繪製單棟俯視台灣常見民宅／公寓／透天屋頂（含落影、女兒牆、鐵皮加蓋、水塔、樓梯間、冷氣室外機）
// 俯視民房屋頂（以公尺繪製，TAC_HIST_PPM 換算）：
// kind：house 透天（3～5 樓）／apt 公寓（4～7 樓）／tower 大樓（9～15 樓）；face：臨街面（n/s/e/w）
// 依樓高投射東南向陰影；頂樓加蓋鐵皮（藍／綠／鏽紅／銀）、樓梯間、不鏽鋼水塔（Ø1.2 m）、冷氣室外機、
// 太陽能板、曬衣架、頂樓盆栽；大樓另有電梯機房、FRP 方形水箱與冷卻水塔；臨街面直立招牌與遮雨棚
function tacHistDrawRoofBuilding(g, bx, by, bw, bh, seed, opts) {
  const ppm = TAC_HIST_PPM;
  if (bw < 4 || bh < 4) return;
  const o = opts || {};
  const M = (m) => m * ppm;
  const H = (k) => _thHash(seed, k, 7);
  const wm = bw / ppm,
    hm = bh / ppm;
  const face = o.face || o.awningSide || 's';
  const fw = face === 'n' || face === 's' ? wm : hm; // 面寬
  const kind = o.kind || (fw <= 7.5 ? 'house' : fw > 20 ? 'tower' : 'apt');
  const floors =
    kind === 'house' ? 3 + Math.floor(H(1) * 3) : kind === 'apt' ? 4 + Math.floor(H(1) * 4) : 9 + Math.floor(H(1) * 7);
  const fine = ppm >= 2.5; // 比例尺過小時省略細部
  g.save();

  // 1) 依樓高的陰影（太陽在西北，影子朝東南；約樓高 × 0.16）
  const sh = M(floors * 3.2 * 0.16);
  g.fillStyle = 'rgba(2,6,14,.42)';
  g.beginPath();
  g.moveTo(bx + bw, by);
  g.lineTo(bx + bw + sh, by + sh);
  g.lineTo(bx + bw + sh, by + bh + sh);
  g.lineTo(bx + sh, by + bh + sh);
  g.lineTo(bx, by + bh);
  g.lineTo(bx + bw, by + bh);
  g.closePath();
  g.fill();

  // 2) 屋頂樓板與女兒牆（0.25 m）
  const roofPal =
    kind === 'tower'
      ? ['#3a414c', '#343b45', '#414650']
      : ['#3b4048', '#46423d', '#2f463b', '#44322f', '#3a3f45', '#4a4744'];
  const roofCol = roofPal[Math.floor(H(2) * roofPal.length)];
  g.fillStyle = '#525a66';
  g.fillRect(bx, by, bw, bh);
  const rim = Math.max(0.8, M(0.25));
  g.fillStyle = roofCol;
  g.fillRect(bx + rim, by + rim, bw - rim * 2, bh - rim * 2);
  // 屋頂防水層接縫
  if (fine && bw > M(6)) {
    g.strokeStyle = 'rgba(255,255,255,.035)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = bx + M(3); x < bx + bw - 1; x += M(3)) {
      g.moveTo(x, by + rim);
      g.lineTo(x, by + bh - rim);
    }
    g.stroke();
  }

  // 本地座標：u 沿面寬、v 由臨街面往後（0＝臨街）
  const lw = fw,
    ld = face === 'n' || face === 's' ? hm : wm;
  const P = (u, v) => {
    if (face === 's') return [bx + M(u), by + bh - M(v)];
    if (face === 'n') return [bx + M(u), by + M(v)];
    if (face === 'e') return [bx + bw - M(v), by + M(u)];
    return [bx + M(v), by + M(u)];
  };
  const R = (u, v, du, dv, col, shade) => {
    const [x0, y0] = P(u, v),
      [x1, y1] = P(u + du, v + dv);
    const x = Math.min(x0, x1),
      y = Math.min(y0, y1),
      w = Math.abs(x1 - x0),
      h = Math.abs(y1 - y0);
    if (shade) {
      g.fillStyle = 'rgba(0,0,0,.32)';
      g.fillRect(x + shade, y + shade, w, h);
    }
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    return [x, y, w, h];
  };
  const tank = (u, v, r) => {
    const [x, y] = P(u, v);
    const rr = Math.max(1.4, M(r));
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.arc(x + rr * 0.5, y + rr * 0.6, rr, 0, TAU);
    g.fill();
    g.fillStyle = '#9aa8b8';
    g.beginPath();
    g.arc(x, y, rr, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(241,245,249,.7)';
    g.lineWidth = Math.max(0.6, rr * 0.22);
    g.beginPath();
    g.arc(x, y, rr * 0.7, Math.PI * 1.05, Math.PI * 1.7);
    g.stroke();
  };

  // 3) 頂樓加蓋鐵皮屋（雙斜浪板，屋脊垂直臨街面）
  const hasAdd = H(3) < (kind === 'house' ? 0.62 : kind === 'apt' ? 0.42 : 0.08);
  let addD = 0;
  if (hasAdd) {
    const sheetPal = ['#2f4f6f', '#2e5a46', '#7a3b2e', '#8a9099', '#355c7d'];
    const col = sheetPal[Math.floor(H(4) * sheetPal.length)];
    const u0 = kind === 'house' ? 0.25 : lw * (0.1 + H(5) * 0.2),
      du = kind === 'house' ? lw - 0.5 : lw * (0.45 + H(6) * 0.3);
    addD = ld * (kind === 'house' ? 0.55 + H(7) * 0.3 : 0.4 + H(7) * 0.2);
    const v0 = ld - addD - 0.25;
    const [x, y, w, h] = R(u0, v0, du, addD, col, Math.max(1, M(0.6)));
    // 浪板壓紋（每 0.8 m）與屋脊、半邊明暗
    const ridgeAlongV = true;
    const horizScreen = face === 'n' || face === 's' ? !ridgeAlongV : ridgeAlongV;
    g.fillStyle = 'rgba(0,0,0,.16)';
    if (horizScreen) g.fillRect(x, y + h / 2, w, h / 2);
    else g.fillRect(x + w / 2, y, w / 2, h);
    if (fine) {
      g.strokeStyle = 'rgba(255,255,255,.12)';
      g.lineWidth = Math.max(0.5, M(0.06));
      g.beginPath();
      if (horizScreen)
        for (let xx = x + M(0.8); xx < x + w; xx += M(0.8)) {
          g.moveTo(xx, y);
          g.lineTo(xx, y + h);
        }
      else
        for (let yy = y + M(0.8); yy < y + h; yy += M(0.8)) {
          g.moveTo(x, yy);
          g.lineTo(x + w, yy);
        }
      g.stroke();
      g.strokeStyle = 'rgba(226,232,240,.3)';
      g.lineWidth = Math.max(0.7, M(0.12));
      g.beginPath();
      if (horizScreen) {
        g.moveTo(x, y + h / 2);
        g.lineTo(x + w, y + h / 2);
      } else {
        g.moveTo(x + w / 2, y);
        g.lineTo(x + w / 2, y + h);
      }
      g.stroke();
    }
  }

  // 4) 樓梯間／電梯機房
  if (kind === 'tower') {
    R(lw * 0.35, ld * 0.35, Math.min(8, lw * 0.3), Math.min(6, ld * 0.3), '#4b5563', Math.max(1, M(1)));
    R(lw * 0.35 + 0.4, ld * 0.35 + 0.4, Math.min(8, lw * 0.3) - 0.8, Math.min(6, ld * 0.3) - 0.8, '#374151');
    // FRP 方形水箱＋圓形冷卻水塔
    R(lw * 0.08, ld * 0.62, 3, 2, '#5b7fa3', Math.max(1, M(0.5)));
    if (fine) {
      const [cx, cy] = P(lw * 0.8, ld * 0.7);
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.beginPath();
      g.arc(cx + M(0.4), cy + M(0.4), M(1.6), 0, TAU);
      g.fill();
      g.fillStyle = '#6b7280';
      g.beginPath();
      g.arc(cx, cy, M(1.6), 0, TAU);
      g.fill();
      g.fillStyle = '#1f2937';
      g.beginPath();
      g.arc(cx, cy, M(1.1), 0, TAU);
      g.fill();
      g.strokeStyle = '#9ca3af';
      g.lineWidth = Math.max(0.6, M(0.15));
      g.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + seed;
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * M(1), cy + Math.sin(a) * M(1));
      }
      g.stroke();
    }
  } else {
    const nSt = kind === 'apt' && lw > 15 ? 2 : 1;
    for (let k = 0; k < nSt; k++) {
      const su = nSt === 1 ? (kind === 'house' ? lw - 2.7 : lw * 0.4) : lw * (k ? 0.68 : 0.18);
      const sv = Math.max(0.4, ld - addD - (kind === 'house' ? 3.4 : 4.5));
      if (kind === 'house' && hasAdd && addD > ld * 0.7) break;
      R(su, sv, kind === 'house' ? 2.4 : 3, kind === 'house' ? 3 : 3.8, '#4b5563', Math.max(1, M(0.5)));
      R(su + 0.25, sv + 0.25, (kind === 'house' ? 2.4 : 3) - 0.5, (kind === 'house' ? 3 : 3.8) - 0.5, '#3f4752');
      // 水塔擺在樓梯間頂
      tank(su + (kind === 'house' ? 1.2 : 0.9), sv + 1.2, 0.6);
      if (kind === 'apt') tank(su + 2.2, sv + 2.6, 0.6);
    }
    if (kind === 'apt' && H(8) < 0.5) tank(lw * 0.85, ld * 0.25, 0.6);
  }

  if (fine) {
    // 5) 冷氣室外機（0.85 × 0.3 m）沿臨街女兒牆
    const nAc = kind === 'house' ? (H(9) < 0.6 ? 1 : 2) : kind === 'apt' ? 3 + Math.floor(H(9) * 3) : 4;
    for (let k = 0; k < nAc; k++) {
      const u = 0.6 + k * Math.max(1.2, (lw - 1.4) / nAc);
      if (u > lw - 1) break;
      R(u, 0.45, kind === 'tower' ? 1.8 : 0.85, kind === 'tower' ? 1 : 0.4, '#8b97a6', Math.max(0.6, M(0.12)));
    }
    // 6) 太陽能板、曬衣架或頂樓盆栽（未加蓋的空地）
    if (!hasAdd && kind !== 'tower') {
      const r = H(10);
      if (r < 0.3 && lw > 6) {
        for (let i = 0; i < Math.floor((lw - 2) / 1.1); i++)
          for (let j = 0; j < 2; j++) {
            const [x, y, w, h] = R(1 + i * 1.1, ld * 0.35 + j * 1.8, 1, 1.7, '#172554');
            g.strokeStyle = 'rgba(96,165,250,.35)';
            g.lineWidth = 0.5;
            g.strokeRect(x, y, w, h);
          }
      } else if (r < 0.65) {
        g.strokeStyle = 'rgba(203,213,225,.4)';
        g.lineWidth = Math.max(0.5, M(0.05));
        for (const uu of [lw * 0.3, lw * 0.3 + 1.2]) {
          const [x0, y0] = P(uu, ld * 0.3),
            [x1, y1] = P(uu, ld * 0.3 + 3);
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.stroke();
        }
      } else {
        for (let k = 0; k < 6; k++) {
          const [x, y] = P(0.6 + H(20 + k) * (lw - 1.2), 1 + H(30 + k) * (ld * 0.5));
          g.fillStyle = k % 2 ? '#166534' : '#15803d';
          g.beginPath();
          g.arc(x, y, Math.max(1, M(0.35)), 0, TAU);
          g.fill();
        }
      }
    }
    // 7) 臨街直立招牌（凸出 1.2 m）
    if (o.shops !== false && kind !== 'tower' && H(11) < 0.7) {
      const sgPal = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#f8fafc', '#9333ea'];
      const n = kind === 'house' ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const u = kind === 'house' ? lw * 0.5 : lw * (0.3 + k * 0.4);
        const [x0, y0] = P(u - 0.15, 0),
          [x1, y1] = P(u + 0.15, -1.2);
        g.fillStyle = sgPal[Math.floor(H(12 + k) * sgPal.length)];
        g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.max(1, Math.abs(x1 - x0)), Math.max(1, Math.abs(y1 - y0)));
      }
    }
  }

  // 8) 臨街遮雨棚（商業／角地建築，深 1 m）
  if (o.awningSide) {
    const awColors = ['#b45309', '#0f766e', '#9a3412', '#1d4ed8', '#a16207'];
    const ac = awColors[Math.floor(H(13) * awColors.length)];
    const [x, y, w, h] = R(0.3, -1, lw - 0.6, 1, ac);
    g.fillStyle = 'rgba(255,255,255,.28)';
    if (w > h) for (let xx = x + M(0.4); xx < x + w; xx += M(1.2)) g.fillRect(xx, y, M(0.5), h);
    else for (let yy = y + M(0.4); yy < y + h; yy += M(1.2)) g.fillRect(x, yy, w, M(0.5));
  }
  g.restore();
}

// 繪製完整台灣都市無關建築街廓（多棟民宅公寓＋窄巷道＋停放汽機車＋騎樓遮雨棚＋行道樹）
function tacHistDrawUrbanBlock(g, rx, ry, w, h, seed, opts) {
  if (w < 14 || h < 14) return;
  const o = opts || {};
  g.save();
  g.beginPath();
  g.rect(rx, ry, w, h);
  g.clip();

  // 人行道與地坪鋪面
  g.fillStyle = o.outer ? '#151c26' : '#1a2330';
  g.fillRect(rx, ry, w, h);

  // 鋪面磚縫網格
  g.strokeStyle = 'rgba(148,163,184,.06)';
  g.lineWidth = 0.8;
  g.beginPath();
  for (let x = rx + 12; x < rx + w; x += 12) {
    g.moveTo(x, ry);
    g.lineTo(x, ry + h);
  }
  for (let y = ry + 12; y < ry + h; y += 12) {
    g.moveTo(rx, y);
    g.lineTo(rx + w, y);
  }
  g.stroke();

  // 街廓路緣石外框
  g.strokeStyle = 'rgba(148,163,184,.16)';
  g.lineWidth = 1;
  g.strokeRect(rx + 0.5, ry + 0.5, w - 1, h - 1);

  // 街廓外圈人行道 2 m（招牌與遮雨棚凸出於此）
  const pad = Math.min(Math.min(w, h) * 0.15, Math.max(2.5, TAC_HIST_PPM * 2));
  const ix = rx + pad;
  const iy = ry + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2;

  // 依真實地塊尺寸切分建物（TAC_HIST_PPM 公尺換算）：沿長邊排列臨街地塊，
  // 透天厝面寬 4.5～6.5 m、公寓 12～20 m、店面大樓 20～28 m，進深 12～18 m；
  // 夠深的街廓背對背兩排，中間留 2 m 防火巷（停放機車）；再更深則中央留出平面停車場（車格 2.5 × 5.5 m）
  const ppm = TAC_HIST_PPM;
  const along = iw >= ih; // true：地塊沿 x 排列、進深沿 y
  const Lp = along ? iw : ih,
    Dp = along ? ih : iw;
  const Dm = Dp / ppm;
  const alleyM = 2,
    maxDepM = 18;
  const rows = Dm >= 20 ? 2 : 1;
  const depM = rows === 2 ? Math.min(maxDepM, (Dm - alleyM) / 2) : Math.min(maxDepM, Dm);
  const depP = depM * ppm;
  const rowOff = rows === 2 ? [0, Dp - depP] : [Dm > maxDepM + 4 ? (Dp - depP) / 2 : 0];
  const maxRow = (typeof TAC_HIST_ROWS === 'number' ? TAC_HIST_ROWS : 8) - 1;
  const faceOf = (ri) =>
    along
      ? rows === 2
        ? ri === 0
          ? 'n'
          : 's'
        : o.gy === maxRow
          ? 'n'
          : 's'
      : rows === 2
        ? ri === 0
          ? 'w'
          : 'e'
        : o.gx === 0
          ? 'e'
          : 'w';
  rowOff.forEach((off, ri) => {
    let pos = 0,
      li = 0;
    while (pos < Lp - 2) {
      const hh = _thHash(seed, 31 + ri, li);
      let fm =
        hh < 0.55
          ? 4.5 + _thHash(seed, 7, li) * 2
          : hh < 0.85
            ? 12 + _thHash(seed, 9, li) * 8
            : 20 + _thHash(seed, 11, li) * 8;
      let fp = fm * ppm;
      const rest = Lp - pos - fp;
      if (rest < 4 * ppm) fp = Lp - pos; // 末段不足一間透天面寬時併入
      const gap = fp > 10 * ppm ? Math.max(1, ppm * 0.4) : Math.max(0.6, ppm * 0.15);
      const dep = depP * (hh < 0.55 ? 1 : 0.86 + _thHash(seed, 13, li) * 0.14);
      const dOff = ri === 1 || (rows === 1 && faceOf(0) === (along ? 'n' : 'w')) ? off + depP - dep : off;
      const bx = along ? ix + pos : ix + dOff,
        by = along ? iy + dOff : iy + pos,
        bw = along ? fp - gap : dep,
        bh = along ? dep : fp - gap;
      tacHistDrawRoofBuilding(g, bx, by, bw, bh, seed * 11 + ri * 97 + li, {
        outer: o.outer,
        face: faceOf(ri),
        kind: hh < 0.55 ? 'house' : hh < 0.85 ? 'apt' : 'tower',
        awningSide: o.shops ? faceOf(ri) : null,
      });
      pos += fp;
      li++;
    }
  });
  // 背對背兩排之間：2 m 防火巷，或更寬時為街廓內平面停車場
  if (rows === 2) {
    const g0 = depP,
      g1 = Dp - depP,
      gm = (g1 - g0) / ppm;
    if (gm > 0.5) {
      g.fillStyle = '#121820';
      if (along) g.fillRect(rx + 1, iy + g0, w - 2, g1 - g0);
      else g.fillRect(ix + g0, ry + 1, g1 - g0, h - 2);
      if (gm >= 5.5) {
        // 平面停車場：車格 2.5 m × 5.5 m，白色車格線，約六成停有車輛
        const sw = 2.5 * ppm,
          sl = 5.5 * ppm,
          n = Math.floor((Lp - 2) / sw),
          s0 = (Lp - n * sw) / 2;
        g.strokeStyle = 'rgba(226,232,240,.5)';
        g.lineWidth = Math.max(0.5, ppm * 0.12);
        for (let k = 0; k < n; k++) {
          const p0 = s0 + k * sw;
          const sx = along ? ix + p0 : ix + g0,
            sy = along ? iy + g0 : iy + p0;
          if (along) g.strokeRect(sx, sy, sw, sl);
          else g.strokeRect(sx, sy, sl, sw);
          if (_thHash(seed, 17, k) < 0.6)
            tacHistDrawParkedCar(
              g,
              along ? sx + sw / 2 : sx + sl / 2,
              along ? sy + sl / 2 : sy + sw / 2,
              along ? Math.PI / 2 : 0,
              seed + 50 + k,
              false,
            );
        }
      } else {
        // 防火巷內停放機車（每 3～5 m 一台）
        let pos = 2 * ppm,
          k = 0;
        while (pos < Lp - 2 * ppm) {
          if (_thHash(seed, 19, k) < 0.55)
            tacHistDrawParkedCar(
              g,
              along ? ix + pos : ix + (g0 + g1) / 2,
              along ? iy + (g0 + g1) / 2 : iy + pos,
              along ? Math.PI / 2 : 0,
              seed + k * 13,
              true,
            );
          pos += (3 + _thHash(seed, 23, k) * 2) * ppm;
          k++;
        }
      }
    }
  }

  // 街廓轉角行道樹（1～2 棵）
  if (w > 26 && h > 26) {
    const tx = o.gx === 0 ? rx + w - 7 : rx + 7;
    const ty = o.gy === 0 ? ry + h - 7 : ry + 7;
    tacHistDrawTree2D(g, tx, ty, Math.min(6.2, Math.min(w, h) * 0.11), seed + 77);
    if (w > 70 && h > 50) {
      tacHistDrawTree2D(g, rx + w - tx + rx, ty, 5.2, seed + 91);
    }
  }

  // 邊界無關街廓柔和降對比遮罩（保持中央戰術區與可設空間為視覺主軸）
  if (o.outer) {
    g.fillStyle = 'rgba(9,14,22,.28)';
    g.fillRect(rx, ry, w, h);
  } else if (o.shops) {
    // 角地民宅商家極淡標示
    const shopNames = ['民宅・五金行', '公寓・藥局', '透天・超商', '社區・早餐店'];
    g.fillStyle = 'rgba(203,213,225,.38)';
    g.font = '600 8px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'bottom';
    g.fillText(shopNames[(o.gx + o.gy) % shopNames.length], rx + 4, ry + h - 2.5, w - 16);
  }
  g.restore();
}

// 繪製一條延伸至畫布邊界的聯外幹道（雙黃線＋白虛線＋方向箭頭＋路燈光暈＋外圍交通管制點）
function tacHistDrawArterialRoad(g, x, y, w, h, horiz, dirSign, label, T, seed) {
  if (w < 4 || h < 4) return;
  g.save();
  // 混凝土路緣石＋柏油車道
  g.fillStyle = '#364152';
  g.fillRect(x, y, w, h);
  const curb = 2.2;
  const rx = horiz ? x : x + curb;
  const ry = horiz ? y + curb : y;
  const rw = horiz ? w : Math.max(2, w - curb * 2);
  const rh = horiz ? Math.max(2, h - curb * 2) : h;
  g.fillStyle = '#151c25';
  g.fillRect(rx, ry, rw, rh);

  // 柏油輪胎磨耗微光帶
  g.fillStyle = 'rgba(255,255,255,.022)';
  if (horiz) {
    g.fillRect(rx, ry + rh * 0.22, rw, rh * 0.14);
    g.fillRect(rx, ry + rh * 0.64, rw, rh * 0.14);
  } else {
    g.fillRect(rx + rw * 0.22, ry, rw * 0.14, rh);
    g.fillRect(rx + rw * 0.64, ry, rw * 0.14, rh);
  }

  // 雙黃中線
  g.strokeStyle = 'rgba(234,179,8,.46)';
  g.lineWidth = 1;
  g.beginPath();
  if (horiz) {
    const cy = ry + rh / 2;
    g.moveTo(rx, cy - 1.2);
    g.lineTo(rx + rw, cy - 1.2);
    g.moveTo(rx, cy + 1.2);
    g.lineTo(rx + rw, cy + 1.2);
  } else {
    const cx = rx + rw / 2;
    g.moveTo(cx - 1.2, ry);
    g.lineTo(cx - 1.2, ry + rh);
    g.moveTo(cx + 1.2, ry);
    g.lineTo(cx + 1.2, ry + rh);
  }
  g.stroke();

  // 車道邊白實線
  g.strokeStyle = 'rgba(226,232,240,.2)';
  g.lineWidth = 0.8;
  g.beginPath();
  if (horiz) {
    g.moveTo(rx, ry + 2);
    g.lineTo(rx + rw, ry + 2);
    g.moveTo(rx, ry + rh - 2);
    g.lineTo(rx + rw, ry + rh - 2);
  } else {
    g.moveTo(rx + 2, ry);
    g.lineTo(rx + 2, ry + rh);
    g.moveTo(rx + rw - 2, ry);
    g.lineTo(rx + rw - 2, ry + rh);
  }
  g.stroke();

  // 路面白色方向指示箭頭
  const drawLaneArrow = (ax, ay, ang) => {
    g.save();
    g.translate(ax, ay);
    g.rotate(ang);
    g.fillStyle = 'rgba(226,232,240,.24)';
    g.beginPath();
    g.moveTo(5, 0);
    g.lineTo(-1, -2.6);
    g.lineTo(-1, -1);
    g.lineTo(-5, -1);
    g.lineTo(-5, 1);
    g.lineTo(-1, 1);
    g.lineTo(-1, 2.6);
    g.closePath();
    g.fill();
    g.restore();
  };
  if (horiz && rw > 22) {
    const mx = rx + rw * 0.5;
    drawLaneArrow(mx, ry + rh * 0.27, Math.PI);
    drawLaneArrow(mx, ry + rh * 0.73, 0);
  } else if (!horiz && rh > 22) {
    const my = ry + rh * 0.5;
    drawLaneArrow(rx + rw * 0.27, my, Math.PI / 2);
    drawLaneArrow(rx + rw * 0.73, my, -Math.PI / 2);
  }

  // 路邊暖色路燈光暈
  const lampSpan = 48;
  if (horiz) {
    for (let lx = rx + 18; lx < rx + rw - 10; lx += lampSpan) {
      g.fillStyle = 'rgba(251,191,36,.07)';
      g.beginPath();
      g.arc(lx, ry + 2, 13, 0, TAU);
      g.fill();
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.arc(lx, ry - 0.5, 1.2, 0, TAU);
      g.fill();
    }
  } else {
    for (let ly = ry + 18; ly < ry + rh - 10; ly += lampSpan) {
      g.fillStyle = 'rgba(251,191,36,.07)';
      g.beginPath();
      g.arc(rx + 2, ly, 13, 0, TAU);
      g.fill();
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.arc(rx - 0.5, ly, 1.2, 0, TAU);
      g.fill();
    }
  }

  // 外圍交通改道緩行民車（位於遠離戰術核心之外側車道，營造都會封鎖線真實感）
  const span = horiz ? rw : rh;
  if (span > 34) {
    const phase = ((T * 0.08 + _thHash(seed, 7, 11)) % 1) * 0.55 + 0.15;
    const pos = dirSign < 0 ? 1 - phase : phase;
    if (horiz) {
      tacHistDrawParkedCar(
        g,
        rx + rw * pos,
        ry + rh * (dirSign < 0 ? 0.27 : 0.73),
        dirSign < 0 ? Math.PI : 0,
        seed + 5,
        false,
      );
    } else {
      tacHistDrawParkedCar(
        g,
        rx + rw * (dirSign < 0 ? 0.73 : 0.27),
        ry + rh * pos,
        dirSign < 0 ? -Math.PI / 2 : Math.PI / 2,
        seed + 5,
        false,
      );
    }
  }

  // 聯外道路指示小牌（僅在空間足夠時繪製）
  if (label && ((horiz && rw > 42) || (!horiz && rh > 22))) {
    const cx = rx + rw / 2;
    const cy = ry + rh / 2;
    g.fillStyle = 'rgba(6,78,59,.84)';
    const bw = Math.min(horiz ? rw - 8 : 66, 68);
    scRR(g, cx - bw / 2, cy - 7, bw, 14, 3);
    g.fill();
    g.strokeStyle = 'rgba(52,211,153,.55)';
    g.lineWidth = 0.8;
    g.stroke();
    g.fillStyle = '#a7f3d0';
    g.font = '700 8px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, cx, cy, bw - 6);
  }
  g.restore();
}

// 繪製 8x8 沙盤外部的城市背景（無關民宅建築群＋延伸至畫布邊界的 8 條聯外幹道）
function tacHistDrawOuterUrban(g, inc, HS, W, H, G, hdrH, botY, T) {
  const { x: mapX, y: mapY, w: mapW, h: mapH, cw, ch } = G;
  const nCols = typeof TAC_HIST_COLS === 'number' ? TAC_HIST_COLS : 8;
  const nRows = typeof TAC_HIST_ROWS === 'number' ? TAC_HIST_ROWS : 8;
  const rw = Math.max(15, Math.min(cw * 0.5, ch * 0.56));
  const rh = Math.max(15, Math.min(ch * 0.52, cw * 0.54));
  const M = HS.map;
  const hospByKey = {};
  if (M && M.hospExits) {
    for (const he of M.hospExits) hospByKey[he.gx + ',' + he.gy] = he;
  }

  g.save();
  g.beginPath();
  g.rect(0, hdrH, W, Math.max(1, botY - hdrH));
  g.clip();

  // 1) 四周外圍無關民宅建築群（依 8x8 街廓對齊切塊）
  const leftW = Math.max(0, mapX);
  const rightX = mapX + mapW;
  const rightW = Math.max(0, W - rightX);
  const topH = Math.max(0, mapY - hdrH);
  const botStartY = mapY + mapH;
  const botH = Math.max(0, botY - botStartY);

  if (leftW >= 12) {
    const cols = Math.max(1, Math.ceil(leftW / Math.max(58, cw)));
    const bw = leftW / cols;
    for (let gy = 0; gy < nRows; gy++) {
      for (let c = 0; c < cols; c++) {
        tacHistDrawUrbanBlock(g, c * bw, mapY + gy * ch, bw, ch, 100 + gy * 17 + c * 31, { outer: true });
      }
    }
  }
  if (rightW >= 12) {
    const cols = Math.max(1, Math.ceil(rightW / Math.max(58, cw)));
    const bw = rightW / cols;
    for (let gy = 0; gy < nRows; gy++) {
      for (let c = 0; c < cols; c++) {
        tacHistDrawUrbanBlock(g, rightX + c * bw, mapY + gy * ch, bw, ch, 200 + gy * 19 + c * 37, { outer: true });
      }
    }
  }
  if (topH >= 10) {
    for (let gx = 0; gx < nCols; gx++) {
      tacHistDrawUrbanBlock(g, mapX + gx * cw, hdrH, cw, topH, 300 + gx * 23, { outer: true });
    }
  }
  if (botH >= 10) {
    for (let gx = 0; gx < nCols; gx++) {
      tacHistDrawUrbanBlock(g, mapX + gx * cw, botStartY, cw, botH, 400 + gx * 29, { outer: true });
    }
  }

  // 2) 無縫延伸 8x8 四側主幹道（gx/gy ∈ {2,5}）至畫布四邊成為「聯外幹道」
  for (const gy of [2, 5]) {
    const cy = mapY + (gy + 0.5) * ch;
    if (leftW > 2) {
      const he = hospByKey['0,' + gy];
      const lbl = he ? '← 往醫院' : '⇄ 西聯外';
      tacHistDrawArterialRoad(g, 0, cy - rh / 2 - 2.2, leftW + 2, rh + 4.4, true, -1, lbl, T, 510 + gy);
    }
    if (rightW > 2) {
      const he = hospByKey[nCols - 1 + ',' + gy];
      const lbl = he ? '往醫院 →' : '⇄ 東聯外';
      tacHistDrawArterialRoad(g, rightX - 2, cy - rh / 2 - 2.2, rightW + 2, rh + 4.4, true, 1, lbl, T, 520 + gy);
    }
  }
  for (const gx of [2, 5]) {
    const cx = mapX + (gx + 0.5) * cw;
    if (topH > 2) {
      tacHistDrawArterialRoad(g, cx - rw / 2 - 2.2, hdrH, rw + 4.4, topH + 2, false, -1, '', T, 530 + gx);
    }
    if (botH > 2) {
      tacHistDrawArterialRoad(g, cx - rw / 2 - 2.2, botStartY - 2, rw + 4.4, botH + 2, false, 1, '', T, 540 + gx);
    }
  }

  if (leftW > 88) {
    const rxOuter = leftW * 0.42;
    tacHistDrawArterialRoad(g, rxOuter - 9, hdrH, 18, botY - hdrH, false, 1, '', T, 561);
  }
  if (rightW > 88) {
    const rxOuter = rightX + rightW * 0.58;
    tacHistDrawArterialRoad(g, rxOuter - 9, hdrH, 18, botY - hdrH, false, -1, '', T, 562);
  }

  g.restore();
}

// 繪製一條手拉救護道路折線（貼合窄馬路車道、含流動箭頭）
function tacHistDrawRouteLine(g, G, pts, col, glow, offsetPx, T) {
  if (!pts || pts.length < 2) return;
  const cx = (p) => G.x + (p[0] + 0.5) * G.cw + offsetPx;
  const cy = (p) => G.y + (p[1] + 0.5) * G.ch + offsetPx;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = glow;
  g.lineWidth = 7;
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(cx(p), cy(p)) : g.moveTo(cx(p), cy(p))));
  g.stroke();

  g.strokeStyle = col;
  g.lineWidth = 3;
  g.setLineDash([8, 6]);
  g.lineDashOffset = -(T * 26) % 14;
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(cx(p), cy(p)) : g.moveTo(cx(p), cy(p))));
  g.stroke();
  g.setLineDash([]);

  for (let i = 0; i < pts.length - 1; i++) {
    const x0 = cx(pts[i]),
      y0 = cy(pts[i]),
      x1 = cx(pts[i + 1]),
      y1 = cy(pts[i + 1]);
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    g.save();
    g.translate(mx, my);
    g.rotate(ang);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(5.5, 0);
    g.lineTo(-3.5, -4);
    g.lineTo(-1.8, 0);
    g.lineTo(-3.5, 4);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.restore();
}

// 繪製四隅真實民宅與街邊店家街廓（委派高細節都市街廓渲染器）
function tacHistDrawCornerShops(g, rx, ry, cw, ch, gx, gy) {
  tacHistDrawUrbanBlock(g, rx, ry, cw, ch, gx * 19 + gy * 31 + 7, { shops: true, gx, gy });
}

// 繪製窄化真實道路格（人行道磚紋＋路緣石＋窄柏油車道＋雙黃線＋停止線與斑馬線＋號誌燈＋人孔／排水孔＋停放機車＋封路路障）
function tacHistDrawStreetCell(g, G, gx, gy, inc, R, dockSets, hospByKey, T) {
  const rx = G.x + gx * G.cw;
  const ry = G.y + gy * G.ch;
  const cw = G.cw;
  const ch = G.ch;
  const cx = rx + cw / 2;
  const cy = ry + ch / 2;
  const seed = gx * 23 + gy * 41 + 9;
  const maxC = (typeof TAC_HIST_COLS === 'number' ? TAC_HIST_COLS : 8) - 1;
  const maxR = (typeof TAC_HIST_ROWS === 'number' ? TAC_HIST_ROWS : 8) - 1;

  // 檢查四向鄰格是否為道路（僅主幹道端點 gx/gy ∈ {2,5} 無縫銜接外部聯外幹道，外環替代道轉彎不凸出）
  const nN = tacHistIsRoadBase(gx, gy - 1) || (gy === 0 && (gx === 2 || gx === 5));
  const nS = tacHistIsRoadBase(gx, gy + 1) || (gy === maxR && (gx === 2 || gx === 5));
  const nW = tacHistIsRoadBase(gx - 1, gy) || (gx === 0 && (gy === 2 || gy === 5));
  const nE = tacHistIsRoadBase(gx + 1, gy) || (gx === maxC && (gy === 2 || gy === 5));

  // 窄化車道寬度（約格寬 48%，其餘留給真實人行道與路緣石）
  const rw = Math.max(15, Math.min(cw * 0.5, ch * 0.56));
  const rh = Math.max(15, Math.min(ch * 0.52, cw * 0.54));

  g.save();
  // 1) 人行道底色＋地磚接縫
  g.fillStyle = '#1d2632';
  g.fillRect(rx, ry, cw, ch);
  g.strokeStyle = 'rgba(148,163,184,.07)';
  g.lineWidth = 0.8;
  g.beginPath();
  for (let x = rx + 10; x < rx + cw; x += 10) {
    g.moveTo(x, ry);
    g.lineTo(x, ry + ch);
  }
  for (let y = ry + 10; y < ry + ch; y += 10) {
    g.moveTo(rx, y);
    g.lineTo(rx + cw, y);
  }
  g.stroke();

  // 2) 路緣石外框（帶受光斜邊）＋ 窄柏油路面
  const drawRoadArm = (col, pad) => {
    g.fillStyle = col;
    g.fillRect(cx - rw / 2 - pad, cy - rh / 2 - pad, rw + pad * 2, rh + pad * 2);
    if (nN) g.fillRect(cx - rw / 2 - pad, ry, rw + pad * 2, ch / 2 + pad);
    if (nS) g.fillRect(cx - rw / 2 - pad, cy - pad, rw + pad * 2, ch / 2 + pad);
    if (nW) g.fillRect(rx, cy - rh / 2 - pad, cw / 2 + pad, rh + pad * 2);
    if (nE) g.fillRect(cx - pad, cy - rh / 2 - pad, cw / 2 + pad, rh + pad * 2);
  };
  drawRoadArm('#475569', 2.4); // 混凝土路緣石
  drawRoadArm('#161d26', 0); // 柏油車道

  // 柏油輪轍微亮帶與路面人孔蓋／側溝蓋
  const deg = (nN ? 1 : 0) + (nS ? 1 : 0) + (nW ? 1 : 0) + (nE ? 1 : 0);
  if (_thHash(seed, 1, 2) > 0.45) {
    // 鑄鐵圓形人孔蓋
    g.fillStyle = '#25303f';
    g.beginPath();
    g.arc(cx + (nW && nE ? 6 : 0), cy + (nN && nS ? 6 : 0), 2.5, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(148,163,184,.25)';
    g.lineWidth = 0.6;
    g.stroke();
  }
  // 路邊排水孔格柵
  g.fillStyle = '#0f172a';
  if (nW && !nN) g.fillRect(rx + 4, cy - rh / 2 + 1, 4.5, 2.2);
  if (nE && !nS) g.fillRect(rx + cw - 8.5, cy + rh / 2 - 3.2, 4.5, 2.2);
  if (nN && !nW) g.fillRect(cx - rw / 2 + 1, ry + 4, 2.2, 4.5);
  if (nS && !nE) g.fillRect(cx + rw / 2 - 3.2, ry + ch - 8.5, 2.2, 4.5);

  // 3) 車道標線：雙黃線／虛線、白色邊線與路口停止線
  g.strokeStyle = 'rgba(234,179,8,.46)';
  g.lineWidth = 1.1;
  g.setLineDash(deg >= 3 ? [4, 4] : []);
  g.beginPath();
  const cutX = deg >= 3 ? rw * 0.52 : 0;
  const cutY = deg >= 3 ? rh * 0.52 : 0;
  if (nW) {
    g.moveTo(rx + 1, cy - 0.9);
    g.lineTo(cx - cutX, cy - 0.9);
    g.moveTo(rx + 1, cy + 0.9);
    g.lineTo(cx - cutX, cy + 0.9);
  }
  if (nE) {
    g.moveTo(cx + cutX, cy - 0.9);
    g.lineTo(rx + cw - 1, cy - 0.9);
    g.moveTo(cx + cutX, cy + 0.9);
    g.lineTo(rx + cw - 1, cy + 0.9);
  }
  if (nN) {
    g.moveTo(cx - 0.9, ry + 1);
    g.lineTo(cx - 0.9, cy - cutY);
    g.moveTo(cx + 0.9, ry + 1);
    g.lineTo(cx + 0.9, cy - cutY);
  }
  if (nS) {
    g.moveTo(cx - 0.9, cy + cutY);
    g.lineTo(cx - 0.9, ry + ch - 1);
    g.moveTo(cx + 0.9, cy + cutY);
    g.lineTo(cx + 0.9, ry + ch - 1);
  }
  g.stroke();
  g.setLineDash([]);

  // 路口白斑馬線、停止線與微亮號誌燈（三叉或十字路口繪製）
  if (deg >= 3) {
    g.fillStyle = 'rgba(226,232,240,.28)';
    if (nN) {
      for (let i = -2; i <= 2; i++) g.fillRect(cx + i * 3.6 - 0.9, cy - rh / 2 - 5.5, 1.8, 4.4);
      g.fillRect(cx - rw / 2 + 1.5, cy - rh / 2 - 7.5, rw / 2 - 2.5, 1.2);
    }
    if (nS) {
      for (let i = -2; i <= 2; i++) g.fillRect(cx + i * 3.6 - 0.9, cy + rh / 2 + 1.1, 1.8, 4.4);
      g.fillRect(cx + 1, cy + rh / 2 + 6.3, rw / 2 - 2.5, 1.2);
    }
    if (nW) {
      for (let i = -2; i <= 2; i++) g.fillRect(cx - rw / 2 - 5.5, cy + i * 3.4 - 0.9, 4.4, 1.8);
      g.fillRect(cx - rw / 2 - 7.5, cy + 1, 1.2, rh / 2 - 2.5);
    }
    if (nE) {
      for (let i = -2; i <= 2; i++) g.fillRect(cx + rw / 2 + 1.1, cy + i * 3.4 - 0.9, 4.4, 1.8);
      g.fillRect(cx + rw / 2 + 6.3, cy - rh / 2 + 1.5, 1.2, rh / 2 - 2.5);
    }
    // 路口角落交通號誌桿與切換紅綠燈光點
    const nsGreen = Math.sin((T || 0) * 0.45 + gx + gy) >= 0;
    const drawSig = (sx, sy, isGreen) => {
      g.fillStyle = '#64748b';
      g.beginPath();
      g.arc(sx, sy, 1.6, 0, TAU);
      g.fill();
      g.fillStyle = isGreen ? '#22c55e' : '#ef4444';
      g.beginPath();
      g.arc(sx, sy, 1.1, 0, TAU);
      g.fill();
    };
    drawSig(cx - rw / 2 - 3.8, cy - rh / 2 - 3.8, nsGreen);
    drawSig(cx + rw / 2 + 3.8, cy + rh / 2 + 3.8, !nsGreen);
  }

  // 人行道角落行道樹、路燈微光與停放機車（僅在非道路角落）
  if (!nN && !nW) {
    tacHistDrawTree2D(g, rx + 7.5, ry + 7.5, 4.6, seed + 1);
  }
  if (!nS && !nE) {
    tacHistDrawTree2D(g, rx + cw - 7.5, ry + ch - 7.5, 4.6, seed + 2);
  }
  if (!nN && !nE && _thHash(seed, 5, 8) > 0.35) {
    tacHistDrawParkedCar(g, rx + cw - 8, ry + 6.5, 0, seed + 15, true);
    tacHistDrawParkedCar(g, rx + cw - 15, ry + 6.5, 0, seed + 16, true);
  }
  if (!nS && !nW && _thHash(seed, 6, 9) > 0.4) {
    // 暖色街燈光暈
    g.fillStyle = 'rgba(251,191,36,.08)';
    g.beginPath();
    g.arc(rx + 8, ry + ch - 8, 12, 0, TAU);
    g.fill();
    g.fillStyle = '#fde047';
    g.beginPath();
    g.arc(rx + 6, ry + ch - 6, 1.3, 0, TAU);
    g.fill();
  }

  // 4) 案類專屬封路路障（紅白／橘白反光斜紋柵欄＋三角錐＋閃爍警示燈＋封閉原因）
  const blk = tacHistRoadBlockInfo(inc, gx, gy);
  if (blk) {
    g.fillStyle = 'rgba(127,29,29,.45)';
    g.fillRect(cx - rw * 0.56, cy - rh * 0.56, rw * 1.12, rh * 1.12);
    g.strokeStyle = '#f97316';
    g.lineWidth = 1.8;
    g.strokeRect(cx - rw * 0.56, cy - rh * 0.56, rw * 1.12, rh * 1.12);
    // 橘白條紋路障橫桿
    const barW = Math.min(cw - 10, rw * 1.15);
    g.fillStyle = '#ea580c';
    scRR(g, cx - barW / 2, cy - 11, barW, 7, 2);
    g.fill();
    g.fillStyle = '#fff';
    for (let sx = -barW / 2 + 4; sx < barW / 2 - 4; sx += 10) {
      g.fillRect(cx + sx, cy - 10, 4, 5);
    }
    // 兩側反光三角錐與閃爍橘色警示燈
    const blink = Math.sin((T || 0) * 8 + gx * 3 + gy) > 0;
    for (const dx of [-barW / 2 + 3, barW / 2 - 3]) {
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(cx + dx, cy - 14.5, 2.3, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(cx + dx, cy - 14.5, 1, 0, TAU);
      g.fill();
      if (blink) {
        g.fillStyle = 'rgba(251,146,60,.45)';
        g.beginPath();
        g.arc(cx + dx, cy - 14.5, 6, 0, TAU);
        g.fill();
      }
    }
    g.fillStyle = '#fed7aa';
    g.font = '700 8.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🚧 ' + blk.why.slice(0, 6), cx, cy + 7, cw - 6);
    g.restore();
    return;
  }

  // 5) 手拉／點選路線模式高亮可拉車道與對應接駁口（消救進場／救護進場／主後送①／副後送②）
  const rk = gx + ',' + gy;
  if (R.mode) {
    const modeTint =
      R.mode === 'fireIn'
        ? 'rgba(245,158,11,.2)'
        : R.mode === 'in'
          ? 'rgba(56,189,248,.18)'
          : R.mode === 'out2'
            ? 'rgba(45,212,191,.2)'
            : 'rgba(52,211,153,.18)';
    const modeStroke =
      R.mode === 'fireIn' ? '#f59e0b' : R.mode === 'in' ? '#38bdf8' : R.mode === 'out2' ? '#2dd4bf' : '#34d399';
    g.fillStyle = modeTint;
    g.fillRect(cx - rw / 2, cy - rh / 2, rw, rh);
    const isDock =
      (R.mode === 'fireIn' && dockSets.stgAdj.has(rk)) ||
      (R.mode === 'in' && (dockSets.medAdj.has(rk) || dockSets.med2Adj.has(rk) || dockSets.stgAdj.has(rk))) ||
      (R.mode === 'out' && dockSets.medAdj.has(rk)) ||
      (R.mode === 'out2' && dockSets.med2Adj.has(rk));
    if (isDock) {
      g.strokeStyle = modeStroke;
      g.lineWidth = 2;
      g.strokeRect(cx - rw / 2 - 2, cy - rh / 2 - 2, rw + 4, rh + 4);
    }
  }

  // 6) 邊界醫院出口方向門架標牌（高辨識綠色快速道路牌風格）
  const he = hospByKey[rk];
  if (he) {
    g.fillStyle = 'rgba(6,78,59,.92)';
    scRR(g, rx + 4, ry + 4, cw - 8, ch - 8, 5);
    g.fill();
    g.strokeStyle = '#34d399';
    g.lineWidth = 1.4;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.32)';
    g.lineWidth = 0.7;
    scRR(g, rx + 6, ry + 6, cw - 12, ch - 12, 3.5);
    g.stroke();
    const arr = he.side === 'n' ? '↑' : he.side === 's' ? '↓' : he.side === 'w' ? '←' : '→';
    g.fillStyle = '#ecfdf5';
    g.font = '700 9.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(arr + ' 🏥 ' + he.name.slice(0, 5), cx, ry + ch * 0.36, cw - 14);
    g.fillStyle = '#6ee7b7';
    g.font = '600 8.5px ' + FONT;
    g.fillText('聯外往醫院 · ' + he.etaMin + '分', cx, ry + ch * 0.68, cw - 14);
  }
  g.restore();
}

// 繪製周邊可運用空間的高細節 2D 街景底紋（操場跑道＋看台／停車場車位與燈柱／診所入口雨遮／公園步道涼亭／廣場地磚／貨櫃／碼頭／橋梁等）
function tacHistDrawSpaceBackdrop(g, sp, sx, sy, sw, sh) {
  const seed = (sp.gx + 3) * 31 + (sp.gy + 5) * 17;
  g.save();
  g.beginPath();
  scRR(g, sx + 1, sy + 1, sw - 2, sh - 2, 5);
  g.clip();

  if (sp.ty === 'school' || sp.ty === 'stadium') {
    // 操場紅磚／藍膠跑道＋中線草坪＋側邊看台
    g.fillStyle = 'rgba(22,101,52,.22)';
    scRR(g, sx + 14, sy + 16, sw - 28, sh - 26, Math.min(sw, sh) * 0.22);
    g.fill();
    g.strokeStyle = sp.ty === 'school' ? 'rgba(217,100,72,.44)' : 'rgba(56,189,248,.36)';
    g.lineWidth = 6.5;
    scRR(g, sx + 10, sy + 13, sw - 20, sh - 22, Math.min(sw, sh) * 0.28);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.lineWidth = 0.8;
    scRR(g, sx + 10, sy + 13, sw - 20, sh - 22, Math.min(sw, sh) * 0.28);
    g.stroke();
    // 足球場中圈
    g.beginPath();
    g.arc(sx + sw / 2, sy + sh * 0.52, Math.min(sw, sh) * 0.13, 0, TAU);
    g.stroke();
    // 側邊階梯看台
    g.fillStyle = 'rgba(148,163,184,.18)';
    g.fillRect(sx + 8, sy + 3, sw - 16, 4.5);
  } else if (sp.ty === 'parking') {
    // 停車場雙排停車格線＋輪檔＋照明燈柱＋少數停放民車
    g.strokeStyle = 'rgba(226,232,240,.18)';
    g.lineWidth = 1;
    for (let x = sx + 12; x < sx + sw - 8; x += 13) {
      g.beginPath();
      g.moveTo(x, sy + sh - 16);
      g.lineTo(x, sy + sh - 3);
      g.moveTo(x, sy + 3);
      g.lineTo(x, sy + 13);
      g.stroke();
      g.fillStyle = 'rgba(250,204,21,.22)';
      g.fillRect(x + 2, sy + sh - 6, 8, 1.5);
    }
    if (!sp.stations.length) {
      tacHistDrawParkedCar(g, sx + 18, sy + sh - 10, -Math.PI / 2, seed + 1, false);
      tacHistDrawParkedCar(g, sx + sw - 18, sy + sh - 10, -Math.PI / 2, seed + 2, false);
    }
  } else if (sp.ty === 'shop') {
    // 友善店家屋頂結構＋水塔＋紅白條紋遮雨棚＋門前停放機車
    tacHistDrawRoofBuilding(g, sx + 4, sy + 4, sw - 8, sh - 14, seed + 9, { outer: false });
    g.fillStyle = '#b45309';
    g.fillRect(sx + 2, sy + sh - 8, sw - 4, 6);
    g.fillStyle = 'rgba(255,255,255,.34)';
    for (let x = sx + 5; x < sx + sw - 5; x += 9) g.fillRect(x, sy + sh - 8, 3.5, 6);
    tacHistDrawParkedCar(g, sx + 14, sy + sh - 2.5, 0, seed + 3, true);
    tacHistDrawParkedCar(g, sx + 22, sy + sh - 2.5, 0, seed + 4, true);
  } else if (sp.ty === 'clinic') {
    // 協力診所屋頂結構＋冷氣主機＋鮮明急救綠十字＋接駁雨遮
    tacHistDrawRoofBuilding(g, sx + 4, sy + 4, sw - 8, sh - 12, seed + 12, { outer: false });
    g.fillStyle = 'rgba(14,116,144,.32)';
    scRR(g, sx + sw - 24, sy + 5, 16, 16, 3);
    g.fill();
    g.fillStyle = 'rgba(52,211,153,.72)';
    g.fillRect(sx + sw - 18, sy + 7.5, 4, 11);
    g.fillRect(sx + sw - 21.5, sy + 11, 11, 4);
  } else if (sp.ty === 'park') {
    // 社區公園彎曲石磚步道＋涼亭＋多棵層次樹冠
    g.strokeStyle = 'rgba(203,213,225,.2)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(sx + 4, sy + sh * 0.72);
    g.quadraticCurveTo(sx + sw * 0.5, sy + sh * 0.35, sx + sw - 4, sy + sh * 0.62);
    g.stroke();
    // 六角涼亭頂
    g.fillStyle = 'rgba(180,83,9,.42)';
    g.beginPath();
    g.arc(sx + sw * 0.52, sy + sh * 0.52, 8, 0, TAU);
    g.fill();
    tacHistDrawTree2D(g, sx + sw - 13, sy + sh - 12, 9.5, seed + 1);
    tacHistDrawTree2D(g, sx + 14, sy + sh - 11, 8, seed + 2);
    tacHistDrawTree2D(g, sx + sw - 16, sy + 14, 7, seed + 3);
  } else if (sp.ty === 'plaza' || sp.ty === 'mrtplaza') {
    // 鋪石大廣場＋同心圓地磚＋花台綠帶
    g.strokeStyle = 'rgba(226,232,240,.13)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(sx + sw / 2, sy + sh * 0.54, Math.min(sw, sh) * 0.32, 0, TAU);
    g.arc(sx + sw / 2, sy + sh * 0.54, Math.min(sw, sh) * 0.16, 0, TAU);
    g.stroke();
    tacHistDrawTree2D(g, sx + 10, sy + sh - 9, 5, seed + 4);
    tacHistDrawTree2D(g, sx + sw - 10, sy + sh - 9, 5, seed + 5);
  } else if (sp.ty === 'hall' || sp.ty === 'temple') {
    // 活動中心／廟埕大屋頂與前庭階梯
    tacHistDrawRoofBuilding(g, sx + 6, sy + 5, sw - 12, sh * 0.52, seed + 18, { outer: false });
    g.strokeStyle = 'rgba(251,191,36,.18)';
    g.lineWidth = 1;
    g.strokeRect(sx + 8, sy + sh * 0.6, sw - 16, sh * 0.32);
  } else if (sp.ty === 'containeryard') {
    // 貨櫃堆疊區（壓紋彩色貨櫃＋吊車軌道）
    const cCols = ['#c2410c', '#1d4ed8', '#0f766e', '#b45309'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = cCols[i % cCols.length];
      g.globalAlpha = 0.45;
      g.fillRect(sx + sw - 30, sy + 5 + i * 10, 24, 7.5);
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.16)';
      g.lineWidth = 0.6;
      g.strokeRect(sx + sw - 30, sy + 5 + i * 10, 24, 7.5);
    }
  } else if (sp.ty === 'pier') {
    // 港灣防波堤水域波紋＋繫船柱
    g.fillStyle = 'rgba(14,116,144,.38)';
    g.fillRect(sx, sy, sw, 11);
    g.strokeStyle = 'rgba(125,211,252,.28)';
    g.lineWidth = 0.8;
    for (let wx = sx + 6; wx < sx + sw - 8; wx += 14) {
      g.beginPath();
      g.moveTo(wx, sy + 5);
      g.lineTo(wx + 7, sy + 5);
      g.stroke();
    }
    g.fillStyle = '#94a3b8';
    for (let bx = sx + 10; bx < sx + sw - 8; bx += 22) {
      g.beginPath();
      g.arc(bx, sy + 13, 2, 0, TAU);
      g.fill();
    }
  } else if (sp.ty === 'stationhall' || sp.ty === 'terminal') {
    // 車站大廳玻璃帷幕採光屋頂結構格柵
    g.strokeStyle = 'rgba(148,163,184,.18)';
    g.lineWidth = 1;
    for (let x = sx + 10; x < sx + sw; x += 13) {
      g.beginPath();
      g.moveTo(x, sy + 2);
      g.lineTo(x, sy + sh - 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(56,189,248,.1)';
    g.fillRect(sx + 6, sy + 6, sw - 12, sh * 0.35);
  } else if (sp.ty === 'overpass' || sp.ty === 'underpass') {
    // 高架橋墩陰影與混凝土伸縮縫
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(sx + 6, sy + sh - 13, 12, 9);
    g.fillRect(sx + sw - 18, sy + sh - 13, 12, 9);
    g.strokeStyle = 'rgba(148,163,184,.2)';
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(sx + 4, sy + sh * 0.5);
    g.lineTo(sx + sw - 4, sy + sh * 0.5);
    g.stroke();
    g.setLineDash([]);
  } else if (sp.ty === 'substation') {
    // 變電設施變壓器組與高壓警戒線
    g.strokeStyle = 'rgba(250,204,21,.28)';
    g.lineWidth = 1;
    g.strokeRect(sx + sw - 26, sy + 6, 18, 16);
    g.fillStyle = 'rgba(148,163,184,.26)';
    g.fillRect(sx + sw - 23, sy + 9, 5, 10);
    g.fillRect(sx + sw - 16, sy + 9, 5, 10);
  }
  g.restore();
}

// 繪製在窄馬路上實際行駛的救護車（含頭燈光錐、車頂十字標與空調箱、閃爍紅藍警示燈＋裝載／塞車狀態標記）
function tacHistDrawStreetAmb(g, G, actor, T) {
  if (!actor || !actor.path || actor.path.length < 2) return;
  const pt = tacHistPathPoint(G, actor.path, actor.st === 'load' ? 1 : actor.p);
  const laneOff = _thM(1.75); // 行駛於車道中線（車道寬 3.5 m）
  const nx = -Math.sin(pt.ang) * laneOff;
  const ny = Math.cos(pt.ang) * laneOff;
  const ax = pt.x + nx;
  const ay = pt.y + ny;

  g.save();
  g.translate(ax, ay);
  g.rotate(pt.ang);

  const isBus = actor.code === '95';
  const u = _thVehUnit(actor, isBus ? '95' : '91');
  const dm = typeof tacVehDim === 'function' ? tacVehDim(u.code, TAC_HIST_PPM, 0, u) : [_thM(6), _thM(2.3)];
  const len = dm[0],
    wid = dm[1];

  // 車前雙頭燈柔光錐（約 8 m）
  if (actor.st !== 'load') {
    g.fillStyle = 'rgba(254,249,195,.14)';
    g.beginPath();
    g.moveTo(len / 2, -wid * 0.32);
    g.lineTo(len / 2 + _thM(8), -wid * 0.85);
    g.lineTo(len / 2 + _thM(8), wid * 0.85);
    g.lineTo(len / 2, wid * 0.32);
    g.closePath();
    g.fill();
  }
  if (typeof tacVeh === 'function') {
    // 沿用戰術畫面真實比例救護車俯視圖（車型、塗裝、警示燈與戰術板一致）
    tacVeh(g, u, T, len, wid, actor.st === 'load' ? 0 : 1);
    if (actor.st === 'load' && typeof tacAmbDoors === 'function') tacAmbDoors(g, u, len, wid, 1, 'all');
  } else {
    g.fillStyle = isBus ? '#fef3c7' : '#f8fafc';
    scRR(g, -len / 2, -wid / 2, len, wid, wid * 0.2);
    g.fill();
    g.fillStyle = isBus ? '#ea580c' : '#dc2626';
    g.fillRect(-len / 2, -wid * 0.1, len, wid * 0.2);
  }
  g.restore();

  // 車頂狀態小標（裝載中／送醫人數／塞車）
  if (actor.st === 'load' || actor.jammed || actor.st === 'out') {
    g.save();
    g.font = '700 8px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillStyle = actor.jammed ? '#fca5a5' : actor.st === 'load' ? '#fde68a' : '#a7f3d0';
    const lbl = actor.jammed
      ? '⚠塞車'
      : actor.st === 'load'
        ? '裝載 ' + actor.patCount + '人'
        : actor.hasRed
          ? '🔴' + actor.patCount + '人'
          : '🚑' + actor.patCount + '人';
    g.fillText(lbl, ax, ay - Math.max(6.5, _thM(1.5) + 3));
    g.restore();
  }
}

// 繪製在消救進場道行駛的動態消防車／特搜車（俯視紅車身＋車頂鋁梯＋閃爍紅藍警示燈＋呼號）
function tacHistDrawStreetFireVeh(g, G, actor, T) {
  if (!actor || !actor.path || actor.path.length < 2) return;
  const pt = tacHistPathPoint(G, actor.path, actor.p);
  const laneOff = -_thM(1.75);
  const ax = pt.x - Math.sin(pt.ang) * laneOff;
  const ay = pt.y + Math.cos(pt.ang) * laneOff;

  g.save();
  g.translate(ax, ay);
  g.rotate(pt.ang);

  const u = _thVehUnit(actor, actor.code || '11');
  const dm = typeof tacVehDim === 'function' ? tacVehDim(u.code, TAC_HIST_PPM, 0, u) : [_thM(8.5), _thM(2.5)];
  const len = dm[0],
    wid = dm[1];

  // 頭燈光錐（約 8 m）
  g.fillStyle = 'rgba(254,240,138,.14)';
  g.beginPath();
  g.moveTo(len / 2, -wid * 0.34);
  g.lineTo(len / 2 + _thM(8), -wid * 0.85);
  g.lineTo(len / 2 + _thM(8), wid * 0.85);
  g.lineTo(len / 2, wid * 0.34);
  g.closePath();
  g.fill();
  if (typeof tacVeh === 'function') {
    // 沿用戰術畫面真實比例消防車俯視圖（依車種：水箱、雲梯、救助、化災…）
    tacVeh(g, u, T, len, wid, 1);
  } else {
    g.fillStyle = '#dc2626';
    scRR(g, -len / 2, -wid / 2, len, wid, wid * 0.2);
    g.fill();
  }
  g.restore();

  g.save();
  g.font = '700 7.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillStyle = actor.jammed ? '#fca5a5' : '#fde68a';
  g.fillText(actor.jammed ? '⚠塞車' : '🚒' + (actor.cs || '').slice(-3), ax, ay - Math.max(6.5, _thM(1.5) + 3));
  g.restore();
}

// 繪製外環改道行駛之一般民車（遇交警／義交哨點配合減速禮讓）
function tacHistDrawStreetCiv(g, G, actor) {
  if (!actor || !actor.path || actor.path.length < 2) return;
  const pt = tacHistPathPoint(G, actor.path, actor.p);
  const laneOff = 3.2;
  const ax = pt.x - Math.sin(pt.ang) * laneOff;
  const ay = pt.y + Math.cos(pt.ang) * laneOff;
  tacHistDrawParkedCar(g, ax, ay, pt.ang, actor.seed || 7, false);
}

// 繪製路口交警／義交指揮交通 2D 俯視（反光背心＋頭盔＋揮舞發光指揮棒＋三角錐＋巡邏微光）
function tacHistDrawTrafficPost(g, G, gx, gy, kind, T) {
  const cx = G.x + (gx + 0.5) * G.cw;
  const cy = G.y + (gy + 0.5) * G.ch;
  const isPol = kind === 'traffic';
  const wave = Math.sin((T || 0) * 6.5 + gx * 1.7 + gy * 2.3);

  g.save();
  g.translate(cx, cy);

  // 路口兩個反光三角錐界定交管崗位
  for (const [dx, dy] of [
    [-9, -6],
    [9, 6],
  ]) {
    g.fillStyle = '#f97316';
    g.beginPath();
    g.arc(dx, dy, 2.3, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(dx, dy, 0.9, 0, TAU);
    g.fill();
  }

  // 交通指揮微光底圈
  g.fillStyle = isPol ? 'rgba(56,189,248,.16)' : 'rgba(251,146,60,.16)';
  g.beginPath();
  g.arc(0, 0, 9.5, 0, TAU);
  g.fill();

  // 地面落影
  g.fillStyle = 'rgba(0,0,0,.42)';
  g.beginPath();
  g.arc(1.1, 1.4, 4.8, 0, TAU);
  g.fill();

  // 擺動手臂與發光 LED 指揮棒
  const batonAng = -Math.PI * 0.35 + wave * 0.65;
  const bx0 = Math.cos(batonAng) * 3.2;
  const by0 = Math.sin(batonAng) * 3.2;
  const bx1 = Math.cos(batonAng) * 10.5;
  const by1 = Math.sin(batonAng) * 10.5;
  g.strokeStyle = isPol ? 'rgba(239,68,68,.45)' : 'rgba(251,146,60,.45)';
  g.lineWidth = 4.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(bx0, by0);
  g.lineTo(bx1, by1);
  g.stroke();
  g.strokeStyle = isPol ? '#ff4d4f' : '#fb923c';
  g.lineWidth = 1.9;
  g.beginPath();
  g.moveTo(bx0, by0);
  g.lineTo(bx1, by1);
  g.stroke();

  // 制服與高能見度反光背心
  g.fillStyle = isPol ? '#1e3a8a' : '#ea580c';
  g.beginPath();
  g.ellipse(0, 0, 4.6, 3.6, 0, 0, TAU);
  g.fill();
  g.fillStyle = isPol ? '#a3e635' : '#fde047';
  g.fillRect(-3.1, -1.6, 6.2, 3.2);

  // 頭盔（交警白盔藍條；義交黃盔）
  g.fillStyle = isPol ? '#f8fafc' : '#facc15';
  g.beginPath();
  g.arc(0, 0, 2.7, 0, TAU);
  g.fill();
  if (isPol) {
    g.fillStyle = '#2563eb';
    g.fillRect(-2.1, -0.6, 4.2, 1.2);
  }

  // 緊湊崗位標籤
  g.fillStyle = isPol ? 'rgba(15,23,42,.88)' : 'rgba(41,24,10,.88)';
  scRR(g, -13, 6.5, 26, 10, 3);
  g.fill();
  g.strokeStyle = isPol ? '#38bdf8' : '#fb923c';
  g.lineWidth = 0.8;
  g.stroke();
  g.fillStyle = isPol ? '#bae6fd' : '#fed7aa';
  g.font = '700 7.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(isPol ? '交警' : '義交', 0, 11.5);
  g.restore();
}

// 繪製俯視搬運志工與輜重手推車（反光背心＋安全帽＋擺動步伐＋車上可視氣瓶／醫材箱／飲水箱）
function tacHistDrawHaulVolunteer(g, x, y, ang, kind, returning, hasPartner, T, phase) {
  const step = Math.sin(T * 11 + phase);
  g.save();
  g.translate(x, y);
  g.rotate(ang);

  // 推車與人員地面落影
  g.fillStyle = 'rgba(0,0,0,.38)';
  scRR(g, -11, -4.5, 22, 10, 3);
  g.fill();

  // 1) 前方四輪平板手推車
  g.fillStyle = '#334155';
  scRR(g, -2, -4.8, 12.5, 9.6, 1.5);
  g.fill();
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 0.9;
  g.stroke();
  // 推車金屬扶手
  g.strokeStyle = '#cbd5e1';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-2.2, -4.2);
  g.lineTo(-2.2, 4.2);
  g.stroke();

  // 車上物資細節（空車返程則僅顯示車板）
  if (!returning) {
    if (kind === 'air') {
      // 3 支並排 SCBA 高壓黃藍氣瓶
      for (let i = -1; i <= 1; i++) {
        g.fillStyle = '#eab308';
        scRR(g, 0.2, i * 2.8 - 1.1, 8.2, 2.2, 1);
        g.fill();
        g.fillStyle = '#1e3a8a';
        g.fillRect(7.4, i * 2.8 - 0.8, 1.4, 1.6);
      }
    } else if (kind === 'med') {
      // 白色醫材箱（帶紅十字）
      g.fillStyle = '#f8fafc';
      scRR(g, 0.5, -3.5, 8.2, 7, 1.2);
      g.fill();
      g.fillStyle = '#dc2626';
      g.fillRect(3.9, -2.2, 1.4, 4.4);
      g.fillRect(2.4, -0.7, 4.4, 1.4);
    } else {
      // 飲水補給箱＋橘色保冷桶
      g.fillStyle = '#38bdf8';
      g.fillRect(0.5, -3.6, 4.8, 7.2);
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(7.4, 0, 2.4, 0, TAU);
      g.fill();
    }
  }

  // 2) 後方推車搬運志工（高能見度橘色／螢光黃反光背心＋頭盔＋手臂推握）
  const drawVolSprite = (vx, vy, isLead) => {
    g.save();
    g.translate(vx, vy);
    // 擺動腳步
    g.fillStyle = '#0f172a';
    g.fillRect(-1.2 + step * 1.4, -2.6, 2.2, 1.5);
    g.fillRect(-1.2 - step * 1.4, 1.1, 2.2, 1.5);
    // 前伸手臂握推把
    g.strokeStyle = isLead ? '#fb923c' : '#a3e635';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, -2.8);
    g.lineTo(3.4, -2.6);
    g.moveTo(0, 2.8);
    g.lineTo(3.4, 2.6);
    g.stroke();
    // 軀幹反光背心
    g.fillStyle = isLead ? '#f97316' : '#84cc16';
    g.beginPath();
    g.ellipse(0, 0, 2.8, 4.2, 0, 0, TAU);
    g.fill();
    // 雙條銀白反光肩帶
    g.fillStyle = '#fef08a';
    g.fillRect(-0.8, -3.3, 1.1, 6.6);
    // 安全頭盔
    g.fillStyle = '#fde047';
    g.beginPath();
    g.arc(0.4, 0, 2.2, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(15,23,42,.55)';
    g.lineWidth = 0.6;
    g.stroke();
    g.restore();
  };

  drawVolSprite(-6.4, 0, true);
  // 若已配置 >=2 名輜重志工，側邊繪製協同扶貨搭檔志工
  if (hasPartner) {
    drawVolSprite(1.5, -7.2 + step * 0.4, false);
  }
  g.restore();
}

// 繪製站點間徒步奔走之支援志工（自集結區往醫療／照護／家屬區穿梭送物資與引導）
function tacHistDrawStreetVolunteers(g, G, inc, HS, T) {
  const V = HS.vol;
  if (!V || !V.asg) return;
  const stgSp = tacHistSpaceOf(inc, 'stage') || tacHistSpaceOf(inc, 'air');
  if (!stgSp) return;
  const routes = [
    { k: 'med', stn: 'treat', col: '#34d399', box: '#f8fafc', n: V.asg.med || 0 },
    { k: 'rehab', stn: 'rehab', col: '#38bdf8', box: '#38bdf8', n: V.asg.rehab || 0 },
    { k: 'family', stn: 'family', col: '#f472b6', box: '#fbcfe8', n: V.asg.family || 0 },
  ];
  const sx0 = G.x + (stgSp.gx + 0.5) * G.cw;
  const sy0 = G.y + (stgSp.gy + 0.5) * G.ch;

  for (let ri = 0; ri < routes.length; ri++) {
    const rt = routes[ri];
    if (rt.n <= 0) continue;
    const dst = tacHistSpaceOf(inc, rt.stn);
    if (!dst || dst.id === stgSp.id) continue;
    const tx0 = G.x + (dst.gx + 0.5) * G.cw;
    const ty0 = G.y + (dst.gy + 0.5) * G.ch;
    const count = Math.min(2, rt.n);
    for (let ci = 0; ci < count; ci++) {
      const cyc = (T * 0.12 + ri * 0.31 + ci * 0.5) % 2;
      const back = cyc >= 1;
      const p = back ? 2 - cyc : cyc;
      // 沿街廓正交折線步行（先橫後直，貼近人行道感）
      const midX = tx0;
      const midY = sy0;
      let vx, vy, ang;
      if (p < 0.5) {
        const f = p * 2;
        vx = sx0 + (midX - sx0) * f;
        vy = sy0;
        ang = Math.atan2(0, midX - sx0) + (back ? Math.PI : 0);
      } else {
        const f = (p - 0.5) * 2;
        vx = midX;
        vy = midY + (ty0 - midY) * f;
        ang = Math.atan2(ty0 - midY, 0) + (back ? Math.PI : 0);
      }
      g.save();
      g.translate(vx, vy);
      g.rotate(ang);
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.beginPath();
      g.arc(1, 1.2, 3.6, 0, TAU);
      g.fill();
      g.fillStyle = '#84cc16';
      g.beginPath();
      g.ellipse(0, 0, 2.4, 3.6, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(0.3, 0, 1.9, 0, TAU);
      g.fill();
      if (!back) {
        g.fillStyle = rt.box;
        g.fillRect(2.1, -1.8, 3.2, 3.6);
      }
      g.restore();
    }
  }
}

// ===== 總指揮總覽：聯外幹道＋周遭民宅＋窄化真實馬路＋中央作業區＋周邊空間與專屬地標＋動態車流與搬運志工 =====
function tacHistDrawOverview(g, W, H, inc, T) {
  const HS = tacHistEnsure(inc);
  if (!HS) return;
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);
  const M = HS.map;
  const R = HS.routes;
  const Bs = tacHistBoards(inc);
  const staged = tacHistStageUnits(inc);
  TAC.hits = [];

  // 1) 深色都會底圖
  g.fillStyle = '#0b1118';
  g.fillRect(0, 0, W, H);

  const pad = Math.max(8, Math.min(16, W * 0.015));
  const hdrH = 40;

  // 2) 計算 8x8 雙環交通街廓總覽區、無線電 Chatter 條與底部精簡 Dock（先定幾何再繪外圍城市底景）
  const nCols = typeof TAC_HIST_COLS === 'number' ? TAC_HIST_COLS : 8;
  const nRows = typeof TAC_HIST_ROWS === 'number' ? TAC_HIST_ROWS : 8;
  const radioH = 22;
  const dockH = Math.max(70, Math.min(84, H * 0.145));
  const mapTop = hdrH + 8;
  const botAreaY = H - radioH - dockH - 8;
  const availH = Math.max(210, botAreaY - mapTop - 6);
  const availW = Math.max(280, W - pad * 2);
  // 略微擴大 8x8 交通圖佔比以清晰呈現雙環路網、交警指揮與四層車流，同時保留兩側聯外幹道與周遭民宅上下文
  const mapW = Math.min(availW * 0.93, Math.max(availH * 1.28, availW * 0.85));
  const mapH = availH;
  const mapX = (W - mapW) / 2;
  const mapY = mapTop;
  const cw = mapW / nCols;
  const ch = mapH / nRows;
  const G = { x: mapX, y: mapY, w: mapW, h: mapH, cw, ch };
  // 比例尺：街區道路柏油面（與 tacHistDrawStreetCell 同式）視為 12 m 寬（雙向各一車道＋路邊停車帶）
  TAC_HIST_PPM = (Math.max(15, Math.min(cw * 0.5, ch * 0.56)) + Math.max(15, Math.min(ch * 0.52, cw * 0.54))) / 2 / 12;
  HS._gridGeo = G;

  // 2.5) 繪製外部都會無關建築（民宅公寓群）與無縫延伸之聯外道路
  tacHistDrawOuterUrban(g, inc, HS, W, H, G, hdrH, botAreaY, T);

  // 頂部標題橫條 + 風向羅盤 + 一鍵智慧配置鈕
  g.fillStyle = 'rgba(15,23,34,.96)';
  g.fillRect(0, 0, W, hdrH);
  g.strokeStyle = 'rgba(232,163,58,.35)';
  g.beginPath();
  g.moveTo(0, hdrH);
  g.lineTo(W, hdrH);
  g.stroke();

  g.fillStyle = '#f8fafc';
  g.font = '700 13px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('🏛 歷史性案件・8×8 交通與空間總覽  |  ' + (inc.nm || KIND[inc.k].n), pad, 14, W - 320);

  const subCue = R.mode
    ? R.mode === 'fireIn'
      ? '🚒 繪製【消救進場道】：點選起訖道路格（或拖曳）將聯外入口連至待命集結區'
      : R.mode === 'in'
        ? '🚑 繪製【救護進場／接駁道】：點選起訖道路格（或拖曳）連至醫療站相鄰道路'
        : R.mode === 'out2'
          ? '🏥 繪製【第二醫療站②後送道】：由第二醫療站相鄰道路連至醫院方向出口'
          : '🏥 繪製【主醫療站①後送道】：由主醫療站相鄰道路連至醫院方向出口'
    : M.selStn
      ? '📍 已選站點「' + (tacHistStnMeta(M.selStn)?.n || M.selStn) + '」：請點選綠色可設周邊空間放置'
      : '拖放站點至周邊空間 · 直接點擊地圖路口可派駐交警／義交 · 雙封路案可設雙醫療站與雙後送道';
  g.fillStyle = R.mode ? '#7dd3fc' : M.selStn ? '#fde68a' : '#94a3b8';
  g.font = '10.5px ' + FONT;
  g.fillText(subCue, pad, 30, W - 320);

  // 一鍵智慧配置鈕（hauto）
  const autoW = 98,
    autoH = 28,
    autoX = W - pad - autoW,
    autoY = 6;
  g.save();
  g.fillStyle = 'rgba(14,116,144,.9)';
  scRR(g, autoX, autoY, autoW, autoH, 6);
  g.fill();
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 1.1;
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '700 11px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('🧭 智慧配置', autoX + autoW / 2, autoY + autoH / 2);
  g.restore();
  TAC.hits.push({ t: 'hauto', x: autoX, y: autoY, w: autoW, h: autoH });

  // 風向羅盤
  const B0 = Bs[0];
  if (B0 && typeof tacOWind === 'function') {
    const w = tacOWind(B0);
    const up = typeof tacUpSide === 'function' ? tacUpSide(B0) : null;
    const compW = 166,
      compX = autoX - compW - 8;
    g.save();
    g.fillStyle = 'rgba(30,41,59,.92)';
    scRR(g, compX, 6, compW, 28, 6);
    g.fill();
    g.strokeStyle = 'rgba(56,189,248,.4)';
    g.lineWidth = 1;
    g.stroke();
    const ang = Math.atan2(w.d[1], w.d[0]);
    g.translate(compX + 16, 20);
    g.rotate(ang);
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-7, 0);
    g.lineTo(7, 0);
    g.lineTo(3, -3.5);
    g.moveTo(7, 0);
    g.lineTo(3, 3.5);
    g.stroke();
    g.restore();
    g.fillStyle = '#bae6fd';
    g.font = '600 10.5px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(w.nm + (up ? ' · 上風' + TAC_SDN[up] : ''), compX + 30, 20, compW - 36);
  }

  // 戰區管制警戒線外框（極細黃色虛線界定 8x8 核心戰區，仍保留聯外路網視覺連續性）
  g.save();
  g.fillStyle = '#121923';
  g.fillRect(mapX, mapY, mapW, mapH);
  g.strokeStyle = 'rgba(250,204,21,.34)';
  g.lineWidth = 1.2;
  g.setLineDash([6, 4]);
  g.strokeRect(mapX - 1, mapY - 1, mapW + 2, mapH + 2);
  g.setLineDash([]);
  g.restore();

  // 4) 繪製 8x8 雙環窄化真實道路網格與所有非道路／非可用空間的無關民宅街廓
  const medSp = tacHistSpaceOf(inc, 'treat');
  const med2Sp = tacHistSpaceOf(inc, 'treat2');
  const stgSp = tacHistSpaceOf(inc, 'stage');
  const dockSets = {
    medAdj: new Set(tacHistAdjRoads(medSp, inc).map((p) => p[0] + ',' + p[1])),
    med2Adj: new Set(tacHistAdjRoads(med2Sp, inc).map((p) => p[0] + ',' + p[1])),
    stgAdj: new Set(tacHistAdjRoads(stgSp, inc).map((p) => p[0] + ',' + p[1])),
  };
  const hospByKey = {};
  for (const he of M.hospExits) hospByKey[he.gx + ',' + he.gy] = he;
  const occSet = new Set();
  for (const sp of M.spaces) occSet.add(sp.gx + ',' + sp.gy);
  for (const c of M.core) {
    for (let dy = 0; dy < c.h; dy++) for (let dx = 0; dx < c.w; dx++) occSet.add(c.gx + dx + ',' + (c.gy + dy));
  }

  for (let gy = 0; gy < nRows; gy++) {
    for (let gx = 0; gx < nCols; gx++) {
      if (tacHistIsRoadBase(gx, gy)) {
        tacHistDrawStreetCell(g, G, gx, gy, inc, R, dockSets, hospByKey, T);
      } else if (!occSet.has(gx + ',' + gy)) {
        tacHistDrawCornerShops(g, mapX + gx * cw, mapY + gy * ch, cw, ch, gx, gy);
      }
    }
  }

  // 5) 繪製氣瓶暨輜重區至醫療／第二醫療／照護／作業區的搬運距離細虛線（提示距離不可太遠）
  const ld = typeof tacHistLogiDist === 'function' ? tacHistLogiDist(inc) : null;
  if (ld && ld.airSp) {
    const ax = mapX + (ld.airSp.gx + 0.5) * cw;
    const ay = mapY + (ld.airSp.gy + 0.5) * ch;
    const drawLink = (tx, ty, far, col) => {
      g.save();
      g.strokeStyle = far ? 'rgba(248,113,113,.55)' : col;
      g.lineWidth = far ? 1.8 : 1.2;
      g.setLineDash([4, 5]);
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(tx, ty);
      g.stroke();
      g.setLineDash([]);
      g.restore();
    };
    if (ld.medSp)
      drawLink(mapX + (ld.medSp.gx + 0.5) * cw, mapY + (ld.medSp.gy + 0.5) * ch, ld.toMed.far, 'rgba(16,185,129,.35)');
    if (ld.med2Sp)
      drawLink(
        mapX + (ld.med2Sp.gx + 0.5) * cw,
        mapY + (ld.med2Sp.gy + 0.5) * ch,
        ld.toMed.far,
        'rgba(45,212,191,.35)',
      );
    if (ld.rehSp)
      drawLink(
        mapX + (ld.rehSp.gx + 0.5) * cw,
        mapY + (ld.rehSp.gy + 0.5) * ch,
        ld.toRehab.far,
        'rgba(52,211,153,.32)',
      );
    drawLink(mapX + 4 * cw, mapY + 4 * ch, ld.toCore.far, 'rgba(96,165,250,.32)');
  }

  // 6) 繪製四層分流動線：消救進場道（琥珀）、救護進場／接駁（天藍）、主後送①（翠綠）、副後送②（青綠）
  tacHistDrawRouteLine(g, G, R.fireIn, '#f59e0b', 'rgba(245,158,11,.22)', -4.2, T);
  tacHistDrawRouteLine(g, G, R.inbound, '#38bdf8', 'rgba(56,189,248,.22)', -1.4, T);
  tacHistDrawRouteLine(g, G, R.outbound, '#34d399', 'rgba(52,211,153,.22)', 1.6, T);
  tacHistDrawRouteLine(g, G, R.outbound2, '#2dd4bf', 'rgba(45,212,191,.24)', 4.2, T);

  // 交錯路口狀態標示（未交管紅牌 vs 已派交警／義交綠牌）
  if (R.metrics && R.metrics.mitigatedOverlaps && R.metrics.mitigatedOverlaps.length) {
    for (const [ox, oy] of R.metrics.mitigatedOverlaps) {
      const mx = mapX + (ox + 0.5) * cw;
      const my = mapY + (oy + 0.5) * ch - 11;
      g.save();
      g.fillStyle = 'rgba(6,95,70,.9)';
      scRR(g, mx - 20, my - 6.5, 40, 13, 3);
      g.fill();
      g.fillStyle = '#a7f3d0';
      g.font = '700 8px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('✓ 交管', mx, my);
      g.restore();
    }
  }
  if (R.metrics && R.metrics.overlaps && R.metrics.overlaps.length) {
    for (const [ox, oy] of R.metrics.overlaps) {
      const mx = mapX + (ox + 0.5) * cw;
      const my = mapY + (oy + 0.5) * ch;
      g.save();
      g.fillStyle = 'rgba(220,38,38,.92)';
      scRR(g, mx - 22, my - 8, 44, 16, 4);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '700 8.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('⚠ 交錯', mx, my);
      g.restore();
    }
  }

  // 6.5) 繪製各路口站崗指揮交通的交通隊警員／義交
  if (R.posts) {
    for (const key in R.posts) {
      const kind = R.posts[key];
      if (!kind) continue;
      const [px, py] = key.split(',').map(Number);
      if (Number.isFinite(px) && Number.isFinite(py)) {
        tacHistDrawTrafficPost(g, G, px, py, kind, T);
      }
    }
  }

  // 7) 繪製在窄馬路上奔馳的改道民車、消救消防車、救護車、推車搬運志工與穿梭志工
  if (R.civActors && R.civActors.length) {
    for (const ca of R.civActors) tacHistDrawStreetCiv(g, G, ca);
  }
  const haulVolN = HS.vol && HS.vol.asg ? HS.vol.asg.haul || 0 : 0;
  if (HS.logi && HS.logi.hauls && HS.logi.hauls.length) {
    HS.logi.hauls.forEach((hl, hi) => {
      const pt = tacHistPathPoint(G, hl.path, hl.p);
      const kind = hl.k || (hl.col === '#60a5fa' ? 'air' : hl.col === '#10b981' ? 'med' : 'rehab');
      tacHistDrawHaulVolunteer(g, pt.x, pt.y, pt.ang, kind, !!hl.ret, haulVolN >= 2, T, hi * 1.9);
      if (!hl.ret) {
        g.save();
        g.fillStyle = '#f8fafc';
        g.font = '700 8px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText('🦺' + hl.lbl, pt.x, pt.y - 8);
        g.restore();
      }
    });
  }
  tacHistDrawStreetVolunteers(g, G, inc, HS, T);

  if (R.fireActors && R.fireActors.length) {
    for (const fa of R.fireActors) tacHistDrawStreetFireVeh(g, G, fa, T);
  }
  if (R.ambActors && R.ambActors.length) {
    for (const a of R.ambActors) tacHistDrawStreetAmb(g, G, a, T);
  }

  // 8) 繪製外圍 8 個參數化可運用空間（含真實街景底紋、專屬地標標記與 9 種站點徽章）
  const activeStn = (HS.drag && HS.drag.stnKey) || M.selStn;
  for (const sp of M.spaces) {
    const sx = mapX + sp.gx * cw + 2;
    const sy = mapY + sp.gy * ch + 2;
    const sw = cw - 4;
    const sh = ch - 4;
    const isSel = M.selSpace === sp.id;
    const need = tacHistSpacePolNeed(sp);
    const lowPol = sp.stations.length > 0 && sp.police < need;
    const dropChk = activeStn ? tacHistCanPlace(inc, activeStn, sp) : null;

    g.save();
    g.fillStyle = sp.col || '#1f2937';
    scRR(g, sx, sy, sw, sh, 6);
    g.fill();

    // 專屬街景底紋
    tacHistDrawSpaceBackdrop(g, sp, sx, sy, sw, sh);

    if (dropChk) {
      if (!dropChk.ok) {
        g.fillStyle = 'rgba(10,14,20,.62)';
        scRR(g, sx, sy, sw, sh, 6);
        g.fill();
        g.strokeStyle = 'rgba(148,163,184,.28)';
        g.lineWidth = 1;
      } else if (dropChk.warn && dropChk.warn.length) {
        g.strokeStyle = '#f59e0b';
        g.lineWidth = 2.2;
      } else {
        g.strokeStyle = '#34d399';
        g.lineWidth = 2.2;
      }
    } else {
      g.strokeStyle = isSel
        ? '#38bdf8'
        : lowPol
          ? '#f59e0b'
          : sp.special
            ? 'rgba(251,191,36,.65)'
            : sp.stations.length
              ? 'rgba(56,189,248,.6)'
              : 'rgba(148,163,184,.32)';
      g.lineWidth = isSel ? 2 : sp.special ? 1.5 : 1.1;
    }
    g.stroke();

    // 空間名稱列
    g.fillStyle = '#f1f5f9';
    g.font = '700 10.5px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText((sp.special ? '★' : '') + sp.ic + ' ' + sp.name, sx + 5, sy + 11, sw - 10);

    // 固定參數精簡文字
    const metaStr =
      '容' +
      sp.stations.length +
      '/' +
      sp.size +
      ' · 曝' +
      TAC_HIST_EXP_N[sp.exposure] +
      ' · ' +
      sp.exits +
      '口' +
      (sp.indoor ? ' · 室' : '');
    g.fillStyle = '#cbd5e1';
    g.font = '9px ' + FONT;
    g.fillText(metaStr, sx + 5, sy + 22, sw - 10);

    if (dropChk && HS.drag) {
      g.fillStyle = !dropChk.ok ? '#94a3b8' : dropChk.warn.length ? '#fde68a' : '#6ee7b7';
      g.font = '700 9.5px ' + FONT;
      g.fillText(
        !dropChk.ok ? '✕ 不可設' : dropChk.warn.length ? '⚠ ' + dropChk.warn[0] : '✓ 放開設置',
        sx + 5,
        sy + sh - 9,
        sw - 10,
      );
    } else if (sp.stations.length) {
      const bGap = 3;
      const bW = Math.min(sw - 8, (sw - 8 - bGap * (sp.stations.length - 1)) / sp.stations.length);
      const bH = Math.min(21, Math.max(16, sh - 34));
      const bY = sy + 29;
      sp.stations.forEach((sk, bi) => {
        const stM = tacHistStnMeta(sk) || { ic: '🏛', sh: sk, col: '#38bdf8' };
        const bx = sx + 4 + bi * (bW + bGap);
        g.fillStyle = 'rgba(15,23,42,.92)';
        scRR(g, bx, bY, bW, bH, 4);
        g.fill();
        g.strokeStyle = stM.col;
        g.lineWidth = 1.2;
        g.stroke();
        g.fillStyle = '#f8fafc';
        g.font = '700 9px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const extra =
          sk === 'treat' && HS.med && tacHistTotalMedQueue(inc)
            ? ' ' + tacHistTotalMedQueue(inc)
            : sk === 'family' && HS.family && HS.family.waiting
              ? ' ' + HS.family.waiting
              : '';
        g.fillText(stM.ic + (bW >= 42 ? stM.sh : '') + extra, bx + bW / 2, bY + bH / 2, bW - 3);
        TAC.hits.push({ t: 'hstn_badge', k: sk, spId: sp.id, x: bx, y: bY, w: bW, h: bH });
      });

      if (sh >= 62) {
        g.fillStyle = lowPol ? '#fbbf24' : '#7dd3fc';
        g.font = '600 8.5px ' + FONT;
        g.textAlign = 'left';
        g.fillText((lowPol ? '⚠缺警 ' : '👮警 ') + sp.police + '/' + need, sx + 5, sy + sh - 7, sw - 10);
      }
    } else if (sh >= 52) {
      g.fillStyle = 'rgba(203,213,225,.6)';
      g.font = '8.5px ' + FONT;
      g.fillText(
        '可設：' +
          sp.accepts
            .slice(0, 3)
            .map((k) => tacHistStnMeta(k)?.sh || k)
            .join('/'),
        sx + 5,
        sy + sh - 8,
        sw - 10,
      );
    }

    // 降落場空勤直升機起降動態俯視
    if (sp.stations.includes('lz') && HS.lz && HS.lz.heli && HS.lz.heli.st !== 'idle') {
      const heli = HS.lz.heli;
      const dx = heli.st === 'inbound' ? (1 - heli.p) * 34 : heli.st === 'outbound' ? heli.p * 34 : 0;
      const dy = heli.st === 'inbound' ? (1 - heli.p) * 28 : heli.st === 'outbound' ? heli.p * 28 : 0;
      const hx = sx + sw / 2 + dx,
        hy = sy + sh / 2 - dy;
      const hdg = heli.st === 'outbound' ? Math.atan2(-28, 34) : Math.atan2(28, -34);
      const alt = heli.st === 'landed' ? 0 : Math.min(1, Math.hypot(dx, dy) / 44);
      tacHistDrawHeli(g, hx, hy, hdg, Math.min(TAC_HIST_PPM, sw / 22), T, 1, alt);
    }

    TAC.hits.push({ t: 'hsite', spId: sp.id, x: sx, y: sy, w: sw, h: sh });
    g.restore();
  }

  // 9) 繪製中央 2~4 格戰術核心（維持分區即時態勢顯示＋巡視／接管互動）
  for (const c of M.core) {
    const cx = mapX + c.gx * cw + 3;
    const cy = mapY + c.gy * ch + 3;
    const cardW = c.w * cw - 6;
    const cardH = c.h * ch - 6;

    if (c.link || c.secIdx < 0) {
      const qN = tacHistTotalMedQueue(inc);
      const txN = HS.med ? HS.med.txTotal : 0;
      g.save();
      g.fillStyle = 'rgba(15,34,46,.94)';
      scRR(g, cx, cy, cardW, cardH, 7);
      g.fill();
      g.strokeStyle = '#34d399';
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = '#6ee7b7';
      g.font = '700 10.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('🚑 傷患轉運交接口', cx + cardW / 2, cy + cardH * 0.28, cardW - 10);
      g.fillStyle = '#e2e8f0';
      g.font = '600 10px ' + FONT;
      g.fillText('醫療站待送 ' + qN + ' · 已送 ' + txN, cx + cardW / 2, cy + cardH * 0.56, cardW - 10);
      g.fillStyle = '#94a3b8';
      g.font = '9px ' + FONT;
      g.fillText('救出→醫療站門口二次檢傷', cx + cardW / 2, cy + cardH * 0.8, cardW - 10);
      g.restore();
      continue;
    }

    const i = c.secIdx;
    const B = Bs[i];
    if (!B) continue;
    const cmd = tacHistCmdOf(inc, B);
    const fire = tacSecFire(B);
    const fireR = B.peak > 0 ? Math.min(1, fire / Math.max(0.1, B.peak)) : fire > 0 ? 0.5 : 0;
    const left = tacSecLeft(B);
    const lk = !!(B.leak && B.leak.on);
    const us = tacHistSecUnits(inc, i);

    g.save();
    g.fillStyle = B.done ? 'rgba(16,42,36,.92)' : 'rgba(18,26,38,.96)';
    scRR(g, cx, cy, cardW, cardH, 8);
    g.fill();
    const borderCol = B.mayday
      ? 'rgba(239,68,68,' + (0.65 + 0.35 * Math.sin(T * 7)).toFixed(2) + ')'
      : B.done
        ? '#34d399'
        : cmd === 'player'
          ? '#f59e0b'
          : '#38bdf8';
    g.strokeStyle = borderCol;
    g.lineWidth = B.mayday || cmd === 'player' ? 2.2 : 1.5;
    g.stroke();

    g.fillStyle = B.done ? 'rgba(52,211,153,.2)' : cmd === 'player' ? 'rgba(245,158,11,.2)' : 'rgba(56,189,248,.16)';
    scRR(g, cx + 2, cy + 2, cardW - 4, 24, 6);
    g.fill();
    g.fillStyle = '#f8fafc';
    g.font = '700 11px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(String.fromCharCode(65 + i) + '區 · ' + tacHistSecShort(inc, B, i), cx + 8, cy + 14, cardW - 64);

    g.fillStyle = B.done ? '#6ee7b7' : cmd === 'player' ? '#fde68a' : '#7dd3fc';
    g.font = '700 9.5px ' + FONT;
    g.textAlign = 'right';
    g.fillText(B.done ? '✓完成' : cmd === 'player' ? '⚔親自' : '🤖AI', cx + cardW - 8, cy + 14);

    const barY = cy + 31;
    g.fillStyle = 'rgba(255,255,255,.08)';
    scRR(g, cx + 8, barY, cardW - 16, 6, 3);
    g.fill();
    if (fireR > 0.01) {
      g.fillStyle = fireR > 0.6 ? '#ef4444' : '#f59e0b';
      scRR(g, cx + 8, barY, Math.max(6, (cardW - 16) * fireR), 6, 3);
      g.fill();
    } else if (B.done) {
      g.fillStyle = '#10b981';
      scRR(g, cx + 8, barY, cardW - 16, 6, 3);
      g.fill();
    }

    g.fillStyle = '#e2e8f0';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'left';
    const stLine =
      (fire >= 0.04 ? '🔥' + Math.round(fireR * 100) + '%' : lk ? '☣洩漏' : '✓無火') +
      ' · 👥待救' +
      left +
      ' · 🚒' +
      us.length +
      '車/' +
      B.sq.length +
      '組';
    g.fillText(stLine, cx + 8, cy + 48, cardW - 16);

    if (B.mayday && cardH >= 96) {
      g.fillStyle = '#fca5a5';
      g.font = '700 10px ' + FONT;
      g.fillText('🚨 MAYDAY 人員受困！', cx + 8, cy + 64, cardW - 16);
    }

    const btnH = Math.min(23, Math.max(18, cardH * 0.24));
    const btnY = cy + cardH - btnH - 6;
    const btnW = (cardW - 20) / 2;

    g.fillStyle = 'rgba(30,41,59,.95)';
    scRR(g, cx + 7, btnY, btnW, btnH, 5);
    g.fill();
    g.strokeStyle = 'rgba(148,163,184,.5)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#e2e8f0';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('👁 巡視', cx + 7 + btnW / 2, btnY + btnH / 2);
    TAC.hits.push({ t: 'hsec', i, x: cx + 7, y: btnY, w: btnW, h: btnH });

    const rx = cx + 13 + btnW;
    g.fillStyle = cmd === 'ai' ? 'rgba(217,119,6,.92)' : 'rgba(14,116,144,.88)';
    scRR(g, rx, btnY, btnW, btnH, 5);
    g.fill();
    g.strokeStyle = cmd === 'ai' ? '#fbbf24' : '#38bdf8';
    g.stroke();
    g.fillStyle = '#fff';
    g.fillText(cmd === 'ai' ? '⚔ 接管' : '🤖 AI', rx + btnW / 2, btnY + btnH / 2);
    TAC.hits.push({ t: cmd === 'ai' ? 'htake' : 'hai', i, x: rx, y: btnY, w: btnW, h: btnH });

    TAC.hits.push({ t: 'hsec', i, x: cx, y: cy, w: cardW, h: Math.max(10, cardH - btnH - 8) });
    g.restore();
  }

  // 10) 實時戰區無線電 Chatter 條（純文字「·」分隔，無裝飾脈動綠點）
  const radioY = mapY + mapH + 5;
  const lastC = HS.chatter && HS.chatter.last;
  const fallbackLog = inc.log && inc.log.length ? inc.log[inc.log.length - 1] : null;
  const rText = lastC
    ? '📻 [' + lastC.cs + '] ' + lastC.s
    : fallbackLog
      ? '📻 ' + fallbackLog.s
      : '📻 [總指揮站] 各作業區與周邊站點無線電待命通聯中';
  g.save();
  g.fillStyle = 'rgba(15,23,34,.92)';
  scRR(g, pad, radioY, W - pad * 2, radioH, 5);
  g.fill();
  g.strokeStyle = 'rgba(56,189,248,.28)';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#bae6fd';
  g.font = '600 10.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(rText, pad + 10, radioY + radioH / 2, W - pad * 2 - 20);
  g.restore();

  // 11) 底部精簡 Dock：左側 Staging Area（車＋志工） ＋ 右側戰區輜重與距離效率
  const dockY = radioY + radioH + 6;
  const logiW = Math.max(216, Math.min(290, (W - pad * 2) * 0.36));
  const stgW = W - pad * 2 - logiW - 10;

  g.save();
  g.fillStyle = '#151b23';
  scRR(g, pad, dockY, stgW, dockH, 8);
  g.fill();
  g.strokeStyle = staged.length ? 'rgba(251,191,36,.7)' : 'rgba(148,163,184,.3)';
  g.lineWidth = 1.2;
  g.setLineDash([7, 4]);
  g.stroke();
  g.setLineDash([]);

  const volTxt = HS.vol ? ' · 志工 ' + HS.vol.pool + '/' + HS.vol.total : '';
  g.fillStyle = '#fbbf24';
  g.font = '700 11px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(
    '🅿 集結區（' + TAC_SDN[HS.stageSide] + '側 · 待命 ' + staged.length + ' 車' + volTxt + '）',
    pad + 10,
    dockY + 14,
    stgW - 122,
  );

  const bw = 102,
    bh = 20,
    bx = pad + stgW - bw - 8,
    by = dockY + 4;
  g.fillStyle = staged.length ? 'rgba(217,119,6,.92)' : 'rgba(51,65,85,.7)';
  scRR(g, bx, by, bw, bh, 4);
  g.fill();
  g.strokeStyle = staged.length ? '#fbbf24' : 'rgba(148,163,184,.4)';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = staged.length ? '#fff' : '#94a3b8';
  g.font = '600 10px ' + FONT;
  g.textAlign = 'center';
  g.fillText('⚡ 一鍵平衡分派', bx + bw / 2, by + bh / 2);
  TAC.hits.push({ t: 'hbal', x: bx, y: by, w: bw, h: bh });

  const bayY = dockY + 27;
  const bayH = dockH - 32;
  if (staged.length) {
    const slots = Math.min(8, Math.max(4, Math.floor((stgW - 16) / 66)));
    const slotW = (stgW - 16) / slots;
    for (let k = 0; k < Math.min(slots, staged.length); k++) {
      const u = staged[k];
      const ux = pad + 8 + k * slotW;
      g.fillStyle = 'rgba(30,41,59,.8)';
      scRR(g, ux + 2, bayY, slotW - 4, bayH, 4);
      g.fill();
      if (typeof tacVeh === 'function') {
        g.save();
        g.translate(ux + slotW / 2, bayY + bayH * 0.42);
        tacVeh(g, u, T, Math.min(slotW * 0.56, 30), Math.min(bayH * 0.34, 12), 0);
        g.restore();
      }
      g.fillStyle = '#e2e8f0';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText(u.cs, ux + slotW / 2, bayY + bayH - 2, slotW - 8);
    }
  } else {
    g.fillStyle = '#94a3b8';
    g.font = '10px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    const rStat = R.metrics ? R.metrics.status : '';
    g.fillText(
      '🚑 ' +
        rStat +
        ' · 二檢 ' +
        (HS.med ? HS.med.intake.length : 0) +
        ' · 待送 ' +
        (HS.med ? HS.med.queue.length : 0),
      pad + 10,
      bayY + bayH / 2,
      stgW - 20,
    );
  }
  g.restore();

  // 右側：輜重存量與搬運距離狀態
  const lx = pad + stgW + 10;
  const L = HS.logi;
  g.save();
  g.fillStyle = 'rgba(18,26,38,.95)';
  scRR(g, lx, dockY, logiW, dockH, 8);
  g.fill();
  g.strokeStyle = Math.min(L.air, L.med, L.rehab) <= 25 || (ld && ld.warnFar) ? '#f59e0b' : 'rgba(56,189,248,.4)';
  g.lineWidth = 1.2;
  g.stroke();

  g.fillStyle = '#7dd3fc';
  g.font = '700 10.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(
    '📦 氣' + Math.round(L.air) + '% · 醫' + Math.round(L.med) + '% · 飲' + Math.round(L.rehab) + '%',
    lx + 10,
    dockY + 14,
    logiW - 20,
  );
  const distLine =
    ld && ld.airSp
      ? '輜重距：醫' + ld.toMed.lbl + ' · 照' + ld.toRehab.lbl + ' · 作' + ld.toCore.lbl
      : '尚未設氣瓶暨輜重區';
  g.fillStyle = ld && ld.warnFar ? '#fbbf24' : '#94a3b8';
  g.font = '600 9.5px ' + FONT;
  g.fillText(distLine, lx + 10, dockY + 31, logiW - 20);

  const sbH = 22,
    sbY = dockY + dockH - sbH - 6,
    sbW = logiW - 20;
  g.fillStyle = L.reqT > 0 ? 'rgba(30,41,59,.95)' : 'rgba(217,119,6,.92)';
  scRR(g, lx + 10, sbY, sbW, sbH, 5);
  g.fill();
  g.strokeStyle = L.reqT > 0 ? '#38bdf8' : '#fbbf24';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '600 10px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(
    L.reqT > 0 ? '🚚 補給車途中（' + Math.ceil(L.reqT) + 's）' : '🚚 請求後勤輜重補給',
    lx + logiW / 2,
    sbY + sbH / 2,
  );
  if (L.reqT <= 0) TAC.hits.push({ t: 'hsup', x: lx + 10, y: sbY, w: sbW, h: sbH });
  g.restore();

  // 12) 若正在手拉站點，於游標位置繪製半透明拖曳浮標
  if (HS.drag && HS.drag.moved) {
    const dm = tacHistStnMeta(HS.drag.stnKey);
    if (dm) {
      const gx = HS.drag.x,
        gy = HS.drag.y;
      g.save();
      g.fillStyle = 'rgba(15,23,42,.94)';
      scRR(g, gx - 52, gy - 16, 104, 32, 6);
      g.fill();
      g.strokeStyle = dm.col;
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#fff';
      g.font = '700 11.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(dm.ic + ' ' + dm.n, gx, gy);
      g.restore();
    }
  }
}

// ===== 總覽畫布點擊、拖放站點與手拉路線互動 =====
function tacHistStartDragFromUI(inc, stnKey, e) {
  const H = tacHistEnsure(inc);
  if (!H) return false;
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);
  const r = tcv.getBoundingClientRect();
  const x = (e.clientX - r.left) / TAC_UIS;
  const y = (e.clientY - r.top) / TAC_UIS;
  H.drag = { stnKey, x0: x, y0: y, x, y, moved: true, fromUI: true };
  H.map.selStn = stnKey;
  if (H.routes) H.routes.mode = null;
  return true;
}

function tacHistPtrDown(inc, x, y, e) {
  const H = tacHistEnsure(inc);
  if (!H || H.view !== 'ov') return false;
  if (typeof tacHistMapEnsure === 'function') tacHistMapEnsure(inc);

  // 1) 手拉／兩點接線路線模式（支援 fireIn / in / out / out2，自動 BFS 繞過封路格）
  if (H.routes && H.routes.mode) {
    const gPos = tacHistGridAt(inc, x, y);
    if (gPos && tacHistIsRoadBase(gPos.gx, gPos.gy)) {
      const blk = tacHistRoadBlockInfo(inc, gPos.gx, gPos.gy);
      if (blk) {
        msg = '🚧 該路段封閉（' + blk.why + '），請改走外環替代道或設第二醫療站分流';
        tacUI();
        return true;
      }
      const which = H.routes.mode;
      const curArr = typeof tacHistRouteArr === 'function' ? tacHistRouteArr(H.routes, which) : H.routes.inbound;
      // 兩點接線快捷：若前一點已定為單一起點，第二次點擊另一道路格立即 BFS 自動接線並完成！
      if (
        H.routes._anchorMode === which &&
        curArr &&
        curArr.length === 1 &&
        (curArr[0][0] !== gPos.gx || curArr[0][1] !== gPos.gy)
      ) {
        tacHistRoutePush(inc, which, gPos.gx, gPos.gy);
        H.routes._anchorMode = null;
        H.routes._drawing = null;
        H.routes.mode = null;
        tacHistRouteEval(inc);
        msg = '已連線：' + (H.routes.metrics ? H.routes.metrics.status : '動線更新完成');
        tSideH = tBotH = '';
        tacUI();
        return true;
      }
      if (which === 'fireIn') H.routes.fireIn = [[gPos.gx, gPos.gy]];
      else if (which === 'out') H.routes.outbound = [[gPos.gx, gPos.gy]];
      else if (which === 'out2') H.routes.outbound2 = [[gPos.gx, gPos.gy]];
      else H.routes.inbound = [[gPos.gx, gPos.gy]];
      H.routes._drawing = which;
      H.routes._anchorMode = null;
      tacHistRouteEval(inc);
      if (e && tcv.setPointerCapture) {
        try {
          tcv.setPointerCapture(e.pointerId);
        } catch (_err) {
          /* ignore */
        }
      }
      return true;
    }
  }

  // 2) 檢查是否點到已設置站點徽章（輕點進 2D 視圖，拖曳超過 7px 改移至其他空間）
  const hit = TAC.hits.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  if (hit && hit.t === 'hstn_badge') {
    H.drag = { stnKey: hit.k, x0: x, y0: y, x, y, moved: false, fromUI: false };
    if (e && tcv.setPointerCapture) {
      try {
        tcv.setPointerCapture(e.pointerId);
      } catch (_err) {
        /* ignore */
      }
    }
    return true;
  }

  if (hit) return tacHistCanvasClick(inc, hit);

  // 3) 非路線繪製模式時，直接點擊任一可通行路口道路格即可佈署／切換交通隊警員或義交！
  if (!H.map || !H.map.selStn) {
    const gPos = tacHistGridAt(inc, x, y);
    if (gPos && tacHistIsRoad(gPos.gx, gPos.gy, inc) && typeof tacHistToggleTrafficPost === 'function') {
      tacHistToggleTrafficPost(inc, gPos.gx, gPos.gy);
      tacUI();
      return true;
    }
  }
  return false;
}

function tacHistPtrMove(inc, x, y) {
  const H = inc && inc.hist;
  if (!H || H.view !== 'ov') return false;
  if (H.routes && H.routes._drawing) {
    const gPos = tacHistGridAt(inc, x, y);
    if (gPos && tacHistIsRoadBase(gPos.gx, gPos.gy)) {
      tacHistRoutePush(inc, H.routes._drawing, gPos.gx, gPos.gy);
    }
    return true;
  }
  if (H.drag) {
    H.drag.x = x;
    H.drag.y = y;
    if (!H.drag.moved && Math.hypot(x - H.drag.x0, y - H.drag.y0) > 7) H.drag.moved = true;
    return true;
  }
  return false;
}

function tacHistPtrUp(inc, x, y) {
  const H = inc && inc.hist;
  if (!H || H.view !== 'ov') return false;
  if (H.routes && H.routes._drawing) {
    const which = H.routes._drawing;
    const arr = typeof tacHistRouteArr === 'function' ? tacHistRouteArr(H.routes, which) : [];
    H.routes._drawing = null;
    if (arr && arr.length === 1) {
      // 僅輕點起點未拖曳：保留模式等待玩家點選第二個終點道路格自動連通
      H.routes._anchorMode = which;
      msg = '已定起點，請直接點擊目標道路格完成自動連線（或重新拖曳）';
    } else {
      H.routes._anchorMode = null;
      H.routes.mode = null;
      tacHistRouteEval(inc);
      msg = '交通動線：' + (H.routes.metrics ? H.routes.metrics.status : '已更新');
    }
    tSideH = tBotH = '';
    tacUI();
    return true;
  }
  if (H.drag) {
    const d = H.drag;
    H.drag = null;
    if (!d.moved && !d.fromUI) {
      if (typeof tacHistOpenStation === 'function') tacHistOpenStation(inc, d.stnKey);
      tacUI();
      return true;
    }
    const gPos = tacHistGridAt(inc, x, y);
    if (gPos && H.map) {
      const sp = H.map.spaces.find((s) => s.gx === gPos.gx && s.gy === gPos.gy);
      if (sp) {
        if (tacHistPlaceStation(inc, d.stnKey, sp.id)) {
          H.map.selSpace = sp.id;
          H.map.selStn = null;
        }
      }
    }
    tSideH = tBotH = '';
    tacUI();
    return true;
  }
  return false;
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
    if (H && H.map) {
      if (hit.spId && H.map.selStn) {
        if (tacHistPlaceStation(inc, H.map.selStn, hit.spId)) {
          H.map.selStn = null;
          H.map.selSpace = hit.spId;
        }
      } else if (hit.spId) {
        H.map.selSpace = hit.spId;
      }
      H.ovTab = 'site';
    }
    tSideH = tBotH = '';
    tacUI();
    return true;
  }
  if (hit.t === 'hstn_badge') {
    if (typeof tacHistOpenStation === 'function') tacHistOpenStation(inc, hit.k);
    tacUI();
    return true;
  }
  return false;
}
