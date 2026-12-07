// 戰術指揮：歷史性案件 9 種站點專屬 2D 俯視圖（依實際開設場地差分建築與設施）
// 含醫療站門口二次檢傷＋純俯視照護圖＋右側紅黃綠醫療官與後送官併車排程、照護區人員編組出入、氣瓶暨輜重區搬運距離、集結區志工、家屬等候區、降落場直升機、聯訪處突發事件（全中立職稱）
'use strict';

// 各類周邊空間真實尺寸（寬 × 深，公尺；南側為臨路大門），站點俯視圖依此換算比例尺
const TAC_HIST_VENUE_M = {
  school: [120, 76], // 200 m 跑道操場
  parking: [66, 42], // 平面停車場（雙排車格＋車道）
  plaza: [54, 34],
  clinic: [26, 17], // 診所一樓＋騎樓
  shop: [22, 14], // 店面＋騎樓
  hall: [36, 23], // 活動中心一樓大廳
  park: [60, 38],
  underpass: [64, 30],
  substation: [44, 28],
  stationhall: [64, 40],
  mrtplaza: [48, 30],
  stadium: [96, 60],
  containeryard: [120, 72],
  pier: [96, 52],
  terminal: [80, 50],
  overpass: [84, 34],
};

// 正式設站素材（tac-draw-actors.js tacStnHist：帳篷、站務車、氣瓶架、背板、隱私圍幕與人員）放大至真實尺寸：
// 素材 1 單位約 0.14 m，84 × 54 單位模組放大成 wm 公尺寬
// 制式模組寬度不超過可用場地（扣除 2 m 邊距、深度依 84:54 長寬比；變電所／碼頭／貨櫃場扣除禁入或堆置帶）
function tacHistFitW(wm, V) {
  const M = TAC_HIST_PPM;
  const wM = V.aw / M - 2,
    hM = V.ah / M - 2 - (V.resM || 0);
  return Math.max(6, Math.min(wm, wM, (hM * 84) / 54));
}
// 站點視圖大門位置（南側出入口）：設施由此拉出 1.5 m 寬人車動線
let TAC_HIST_GATE = null;
let TAC_HIST_OUTDOOR = false;
// 露天站點支援設備（真實尺寸）：拖車式照明燈塔 3×1.5 m、發電機 2.5×1.2 m（含電纜）、流動廁所 1.2×1.2 m ×2
function tacHistDrawSupportKit(g, x0, y0, T, seed) {
  const M = (m) => m * TAC_HIST_PPM;
  g.save();
  // 發電機
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(x0 - M(2.5) + 1.5, y0 + 1.5, M(2.5), M(1.2));
  g.fillStyle = '#ca8a04';
  g.fillRect(x0 - M(2.5), y0, M(2.5), M(1.2));
  g.fillStyle = '#1f2937';
  g.fillRect(x0 - M(2.2), y0 + M(0.3), M(0.8), M(0.6));
  // 電纜
  g.strokeStyle = 'rgba(15,23,42,.8)';
  g.lineWidth = Math.max(1, M(0.06));
  g.beginPath();
  g.moveTo(x0, y0 + M(0.6));
  g.quadraticCurveTo(x0 + M(0.6), y0 + M(1.6), x0 + M(1.2), y0 + M(0.9));
  g.stroke();
  // 照明燈塔（拖車＋四燈頭，夜間光暈）
  const ly = y0 + M(2.2);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(x0 - M(3) + 1.5, ly + 1.5, M(3), M(1.5));
  g.fillStyle = '#64748b';
  g.fillRect(x0 - M(3), ly, M(3), M(1.5));
  g.fillStyle = '#fde68a';
  for (let k = 0; k < 4; k++) g.fillRect(x0 - M(2.6) + k * M(0.6), ly + M(0.5), M(0.45), M(0.5));
  g.fillStyle = 'rgba(253,230,138,' + (0.06 + 0.02 * Math.sin((T || 0) * 2 + seed)).toFixed(3) + ')';
  g.beginPath();
  g.arc(x0 - M(1.5), ly + M(0.75), M(9), 0, TAU);
  g.fill();
  // 流動廁所 ×2
  for (let k = 0; k < 2; k++) {
    const tx = x0 - M(2.6) + k * M(1.4),
      ty = ly + M(2.4);
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(tx + 1.2, ty + 1.2, M(1.2), M(1.2));
    g.fillStyle = '#1d4ed8';
    g.fillRect(tx, ty, M(1.2), M(1.2));
    g.fillStyle = '#93c5fd';
    g.fillRect(tx + M(0.2), ty + M(0.2), M(0.8), M(0.3));
  }
  g.restore();
}
function tacHistDrawModule(g, k, cx, cy, wm, T, B) {
  if (typeof tacStnHist !== 'function') return;
  if (TAC_HIST_OUTDOOR && wm >= 14 && k !== 'morgue')
    tacHistDrawSupportKit(
      g,
      cx - (wm * TAC_HIST_PPM) / 2 - TAC_HIST_PPM * 1.2,
      cy - (wm * TAC_HIST_PPM * 27) / 84,
      T,
      wm,
    );
  const s = (wm * TAC_HIST_PPM) / 84;
  const G = TAC_HIST_GATE;
  const by = cy + (wm * TAC_HIST_PPM * 27) / 84;
  if (G && G.y > by + 4) {
    g.save();
    g.strokeStyle = 'rgba(226,232,240,.13)';
    g.lineWidth = Math.max(4, TAC_HIST_PPM * 1.5);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(G.x, G.y);
    g.lineTo(G.x, by + (G.y - by) * 0.5);
    g.lineTo(cx, by + (G.y - by) * 0.5);
    g.lineTo(cx, by);
    g.stroke();
    g.strokeStyle = 'rgba(250,204,21,.35)';
    g.lineWidth = 1;
    g.setLineDash([4, 4]);
    g.stroke();
    g.restore();
  }
  // 歷史性案件實景素材（公尺繪製）優先，無對應者沿用制式站點素材
  if (typeof tacHistDrawStnReal === 'function' && tacHistDrawStnReal(g, k, cx, cy, wm, T, B)) return;
  g.save();
  g.translate(cx, cy);
  g.scale(s, s);
  tacStnHist(g, k, T, B || { st: {}, sq: [], pts: [], cells: [] });
  g.restore();
}
// 站務資訊面板（固定字級，疊在畫面右上角；實體設施另以真實比例畫在場地內）
function tacHistPanelRect(W, hdrH, botY, pw, ph) {
  const w = Math.min(pw, W - 24),
    h = Math.min(ph, botY - hdrH - 16);
  return { x: W - w - 12, y: hdrH + 10, w, h };
}
function tacHistDrawPanelBg(g, P, title, col) {
  g.save();
  g.fillStyle = 'rgba(10,16,26,.9)';
  scRR(g, P.x, P.y, P.w, P.h, 10);
  g.fill();
  g.strokeStyle = col || 'rgba(56,189,248,.5)';
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = '#7dd3fc';
  g.font = '700 10.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(title, P.x + 12, P.y + 13);
  g.restore();
  return { x: P.x, y: P.y + 20, w: P.w, h: P.h - 20 };
}
// 實體設施中心：場地中央偏大門，若與資訊面板重疊則往左移
function tacHistModPos(V, P, wpx, hpx) {
  // 設施靠近大門（南側）設立：前方保留 6 m 車輛進出／後送迴轉空間，避免深入場內
  const M = TAC_HIST_PPM;
  let cx = V.ax + V.aw / 2;
  const top = V.ay + (V.resM || 0) * M + hpx / 2 + M * 0.5;
  const cy = Math.min(V.ay + V.ah - hpx / 2 - M * 0.5, Math.max(top, V.ay + V.ah - hpx / 2 - M * 6));
  if (P && P.x < cx + wpx / 2 + 8 && P.y + P.h > cy - hpx / 2)
    cx = Math.max(V.ax + wpx / 2 + 6, Math.min(cx, P.x - wpx / 2 - 10));
  return [cx, cy];
}

// ===== 同空間共駐：依各站實際所需面寬（公尺）沿場地長邊切分作業分區 =====
// 降落場需 45 m 見方安全區（UH-60 等級），集結區至少兩排車＋迴車道，其餘依制式模組大小
const TAC_HIST_STN_NEED_M = {
  lz: 46,
  stage: 36,
  treat: 40,
  treat2: 40,
  icp: 32,
  rehab: 28,
  air: 26,
  media: 30,
  morgue: 22,
  family: 18,
};
const TAC_HIST_CO_ORDER = ['stage', 'air', 'icp', 'treat', 'treat2', 'rehab', 'family', 'media', 'morgue', 'lz'];
function tacHistCoSlots(sp, V, ppm) {
  if (!sp || !sp.stations || sp.stations.length < 2) return null;
  const ks = sp.stations.slice().sort((a, b) => TAC_HIST_CO_ORDER.indexOf(a) - TAC_HIST_CO_ORDER.indexOf(b));
  const gapM = 4; // 分區間 4 m 緩衝（三角錐＋警戒帶，兼作人車動線）
  const totM = V.aw / ppm - gapM * (ks.length - 1);
  // 降落場優先保留 46 m（至多佔總面寬 60%），其餘站點依需求比例分配剩餘面寬
  const lzM = ks.includes('lz') ? Math.min(46, totM * 0.6) : 0;
  const restM = totM - lzM;
  const need = ks.reduce((a, k) => a + (k === 'lz' ? 0 : TAC_HIST_STN_NEED_M[k] || 28), 0);
  const out = {};
  let x = V.ax;
  ks.forEach((k) => {
    const wm = k === 'lz' ? lzM : (restM * (TAC_HIST_STN_NEED_M[k] || 28)) / Math.max(1, need);
    out[k] = { ax: x, ay: V.ay, aw: wm * ppm, ah: V.ah, wm, hm: V.ah / ppm, k, resM: V.resM || 0 };
    x += (wm + gapM) * ppm;
  });
  out._order = ks;
  return out;
}

// 分區之間的三角錐＋警戒帶
function tacHistDrawCoDividers(g, slots, ppm) {
  const ks = slots._order;
  g.save();
  for (let i = 0; i < ks.length - 1; i++) {
    const a = slots[ks[i]];
    const x = a.ax + a.aw + 2 * ppm;
    g.strokeStyle = 'rgba(250,204,21,.55)';
    g.lineWidth = Math.max(1, ppm * 0.12);
    g.setLineDash([ppm * 1.2, ppm * 0.8]);
    g.beginPath();
    g.moveTo(x, a.ay + ppm * 1.5);
    g.lineTo(x, a.ay + a.ah - ppm * 1.5);
    g.stroke();
    g.setLineDash([]);
    for (let y = a.ay + ppm * 1.5; y <= a.ay + a.ah - ppm * 1.4; y += ppm * 5) {
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(x, y, Math.max(1.8, ppm * 0.3), 0, TAU);
      g.fill();
    }
  }
  g.restore();
}

// 停機坪標線（安全區 45 m、FATO 30 m、TLOF 20 m、接地圈半徑 5 m、H 高 3 m）
function tacHistDrawHelipad(g, cx, cy, ppm, polOk) {
  const Mm = (m) => m * ppm;
  const fato = Mm(30),
    tlof = Mm(20),
    safeA = Mm(45),
    rad = Mm(5);
  g.save();
  g.strokeStyle = 'rgba(250,204,21,.3)';
  g.lineWidth = 1;
  g.setLineDash([Mm(1.5), Mm(1.5)]);
  g.strokeRect(cx - safeA / 2, cy - safeA / 2, safeA, safeA);
  g.strokeStyle = 'rgba(250,204,21,.6)';
  g.lineWidth = Math.max(1.5, Mm(0.3));
  g.setLineDash([Mm(3), Mm(2)]);
  g.strokeRect(cx - fato / 2, cy - fato / 2, fato, fato);
  g.setLineDash([]);
  g.fillStyle = 'rgba(100,116,139,.45)';
  g.fillRect(cx - tlof / 2, cy - tlof / 2, tlof, tlof);
  g.strokeStyle = polOk ? '#f8fafc' : '#fca5a5';
  g.lineWidth = Math.max(1.5, Mm(0.3));
  g.strokeRect(cx - tlof / 2, cy - tlof / 2, tlof, tlof);
  g.fillStyle = 'rgba(250,204,21,.8)';
  g.font = '600 9px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.fillText('FATO 30 m', cx - fato / 2 + 3, cy - fato / 2 + 3);
  g.fillStyle = 'rgba(250,204,21,.55)';
  g.fillText('安全區 45 m', cx - safeA / 2 + 3, cy - safeA / 2 + 3);
  g.strokeStyle = polOk ? '#facc15' : '#ef4444';
  g.lineWidth = Math.max(2, Mm(0.5));
  g.beginPath();
  g.arc(cx, cy, rad, 0, TAU);
  g.stroke();
  g.fillStyle = polOk ? '#f8fafc' : '#f87171';
  const hh = Mm(3),
    hw = Mm(1.8),
    st = Math.max(2, Mm(0.4));
  g.fillRect(cx - hw / 2, cy - hh / 2, st, hh);
  g.fillRect(cx + hw / 2 - st, cy - hh / 2, st, hh);
  g.fillRect(cx - hw / 2, cy - st / 2, hw, st);
  g.restore();
}

// 待命集結區・草地／操場自由停放（不鋪柏油、不劃線）：車頭朝大門、車間保留 2.5 m 開門空間、列間 5 m 行車道
// R：可用區（像素），gate：大門座標；回傳顯示車數
function tacHistDrawStagingLoose(g, R, units, T, ppm, gate, hits) {
  const Mm = (m) => m * ppm;
  const pitchX = Mm(5.2);
  const cols = Math.max(1, Math.floor((R.aw - Mm(4)) / pitchX));
  const rowLenM = units.reduce((m, u) => {
    const d = typeof tacVehDim === 'function' ? tacVehDim(u.code, 1, 0, u) : [8, 2.5];
    return Math.max(m, d[0]);
  }, 7);
  const pitchY = Mm(rowLenM + 5);
  const rows = Math.max(1, Math.floor((R.ah - Mm(2)) / pitchY));
  const n = Math.min(units.length, cols * rows);
  // 由靠大門一側開始停放（第一排最接近出口，隨時可出勤），左右以大門為中心
  const usedC = Math.min(cols, Math.max(1, units.length));
  let x0 = R.ax + (R.aw - cols * pitchX) / 2 + pitchX / 2;
  if (gate)
    x0 = Math.max(
      R.ax + pitchX / 2,
      Math.min(R.ax + R.aw - usedC * pitchX + pitchX / 2, gate.x - ((usedC - 1) * pitchX) / 2),
    );
  const y0 = R.ay + R.ah - Mm(1.5) - pitchY + Mm(5);
  g.save();
  // 車輪壓過草地的胎痕（由大門駛入）
  if (n && gate) {
    g.strokeStyle = 'rgba(15,23,42,.22)';
    g.lineWidth = Math.max(2, Mm(0.35));
    for (const off of [-0.9, 0.9]) {
      g.beginPath();
      g.moveTo(gate.x + Mm(off), gate.y);
      const ex = x0 + ((usedC - 1) * pitchX) / 2 + Mm(off),
        ey = y0 + Mm(rowLenM + 1.5);
      g.bezierCurveTo(gate.x + Mm(off), gate.y - Mm(3), ex, ey + Mm(3), ex, ey);
      g.stroke();
    }
  }
  for (let i = 0; i < n; i++) {
    const u = units[i];
    const r = Math.floor(i / cols),
      c = i % cols;
    const hsh = ((u.id || i) * 2654435761) >>> 0;
    const jx = (((hsh & 255) / 255) * 2 - 1) * Mm(0.5);
    const jy = ((((hsh >> 8) & 255) / 255) * 2 - 1) * Mm(0.8);
    const ja = ((((hsh >> 16) & 255) / 255) * 2 - 1) * 0.07;
    const d = typeof tacVehDim === 'function' ? tacVehDim(u.code, ppm, 0, u) : [Mm(8), Mm(2.5)];
    const vx = x0 + c * pitchX + jx;
    const vy = y0 - r * pitchY + d[0] / 2 + jy;
    if (typeof tacVeh === 'function') {
      g.save();
      g.translate(vx, vy);
      g.rotate(Math.PI / 2 + ja);
      tacVeh(g, u, T, d[0], d[1], 0);
      g.restore();
    }
    g.fillStyle = 'rgba(2,6,23,.78)';
    g.font = '700 9.5px ' + FONT;
    const tw = Math.max(d[1] + 6, g.measureText(u.cs).width + 6);
    g.fillRect(vx - tw / 2, vy - d[0] / 2 - 13, tw, 12);
    g.fillStyle = '#fde68a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(u.cs, vx, vy - d[0] / 2 - 7);
    if (hits)
      TAC.hits.push({ t: 'hstn_stg', uid: u.id, x: vx - pitchX / 2, y: vy - d[0] / 2 - 13, w: pitchX, h: d[0] + 13 });
  }
  // 集結範圍四角三角錐＋集結管制官（橘背心）
  if (n) {
    const usedR = Math.ceil(n / cols);
    const bx0 = x0 - pitchX / 2,
      bx1 = x0 + (Math.min(cols, n) - 0.5) * pitchX,
      by0 = y0 - (usedR - 1) * pitchY - Mm(0.5),
      by1 = y0 + Mm(rowLenM + 0.5);
    for (const [cx, cy] of [
      [bx0, by0],
      [bx1, by0],
      [bx0, by1],
      [bx1, by1],
    ]) {
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(cx, cy, Math.max(2, Mm(0.35)), 0, TAU);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(cx, cy, Math.max(0.8, Mm(0.12)), 0, TAU);
      g.fill();
    }
    tacHistDrawPerson2D(g, bx1 + Mm(1.6), by1 - Mm(1), '#1e293b', '#f8fafc', Math.PI, '#f97316', false);
  }
  g.restore();
  return n;
}

// 待命集結區・停車場（既有白線車格 2.5 m × 5.5 m，大型車跨兩格停放）
function tacHistDrawStagingLined(g, R, units, T, ppm, hits) {
  const Mm = (m) => m * ppm;
  const stW = Mm(2.5),
    stD = Mm(5.5),
    aisle = Mm(6);
  const cols = Math.max(2, Math.floor((R.aw - Mm(2)) / stW));
  const pairH = stD * 2 + aisle;
  const bands = Math.max(1, Math.floor((R.ah - Mm(2) + aisle) / (pairH + aisle)));
  const gx0 = R.ax + (R.aw - cols * stW) / 2;
  const gy0 = R.ay + Mm(1);
  g.save();
  // 既有停車格白線（停車場原有劃線）
  g.strokeStyle = 'rgba(241,245,249,.55)';
  g.lineWidth = Math.max(1, Mm(0.12));
  for (let b = 0; b < bands; b++) {
    for (let r = 0; r < 2; r++) {
      const y = gy0 + b * (pairH + aisle) + (r ? stD + aisle : 0);
      g.beginPath();
      for (let c = 0; c <= cols; c++) {
        g.moveTo(gx0 + c * stW, y);
        g.lineTo(gx0 + c * stW, y + stD);
      }
      const backY = r ? y + stD : y;
      g.moveTo(gx0, backY);
      g.lineTo(gx0 + cols * stW, backY);
      g.stroke();
    }
  }
  // 大型車跨格：依車寬換算佔用格數
  const slots = [];
  for (let b = 0; b < bands; b++) for (let r = 0; r < 2; r++) slots.push({ b, r, c: 0 });
  let n = 0;
  for (const u of units) {
    const d = typeof tacVehDim === 'function' ? tacVehDim(u.code, ppm, 0, u) : [Mm(8), Mm(2.5)];
    const span = d[0] > stD * 1.15 ? 2 : 1; // 長車（>6.3 m）頭尾越線，以兩格寬停放留足開門空間
    const row = slots.find((sl) => sl.c + span <= cols);
    if (!row) break;
    const x = gx0 + (row.c + span / 2) * stW;
    const yTop = gy0 + row.b * (pairH + aisle) + (row.r ? stD + aisle : 0);
    const vy = row.r ? yTop + stD - d[0] / 2 + Mm(0.3) : yTop + d[0] / 2 - Mm(0.3);
    if (typeof tacVeh === 'function') {
      g.save();
      g.translate(x, vy);
      g.rotate(row.r ? -Math.PI / 2 : Math.PI / 2);
      tacVeh(g, u, T, d[0], d[1], 0);
      g.restore();
    }
    g.fillStyle = 'rgba(2,6,23,.78)';
    g.fillRect(x - span * stW * 0.5 + 1, row.r ? yTop + stD - 13 : yTop + 1, span * stW - 2, 12);
    g.fillStyle = '#fde68a';
    g.font = '700 9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(u.cs, x, row.r ? yTop + stD - 7 : yTop + 7, span * stW + 8);
    if (hits)
      TAC.hits.push({
        t: 'hstn_stg',
        uid: u.id,
        x: x - (span * stW) / 2,
        y: Math.min(vy - d[0] / 2, yTop),
        w: span * stW,
        h: Math.max(d[0], stD),
      });
    row.c += span;
    n++;
  }
  g.restore();
  return n;
}

// 志工報到站：制式集結站模組（真實比例）＋排隊報到的待命志工
function tacHistDrawVolCheckin(g, R, V, T, B, ppm) {
  const Mm = (m) => m * ppm;
  const wm = Math.min(12, (R.aw / ppm) * 0.32);
  const wpx = Mm(wm),
    hpx = (wpx * 54) / 84;
  const mx = R.ax + R.aw - wpx / 2 - Mm(1.5),
    my = R.ay + R.ah - hpx / 2 - Mm(1.5);
  tacHistDrawModule(g, 'stage', mx, my, wm, T, B);
  // 待命志工於帳篷左側排隊（間距 0.9 m）、已派遣者以小計顯示
  const nQ = Math.min(18, V.pool || 0);
  const step = Math.max(8, Mm(0.9));
  for (let i = 0; i < nQ; i++) {
    const row = Math.floor(i / 9);
    const px = mx - wpx / 2 - Mm(1.2) - (i % 9) * step;
    const py = my + Mm(1.2) - row * Math.max(10, Mm(1.1)) + Math.sin(T * 2 + i) * 0.6;
    tacHistDrawVol2D(g, px, py, i % 3 === 0 ? 'haul' : i % 3 === 1 ? 'med' : 'pool', 0);
  }
  return { x: mx - wpx / 2, y: my - hpx / 2, w: wpx, h: hpx };
}

// 共駐其他站點的簡化實景（真實比例，淡化）
function tacHistDrawCoGhost(g, k, R, inc, T, B, ppm, sp) {
  const HS = inc.hist;
  const Mm = (m) => m * ppm;
  const cx = R.ax + R.aw / 2,
    cy = R.ay + R.ah / 2;
  g.save();
  g.globalAlpha = 0.82;
  if (k === 'lz') {
    tacHistDrawHelipad(g, cx, cy, ppm, (sp.police || 0) >= tacHistSpacePolNeed(sp));
    const heli = HS.lz && HS.lz.heli;
    if (heli && heli.st === 'landed') tacHistDrawHeli(g, cx, cy, Math.atan2(40, -60), ppm, T, 0.7, 0);
  } else if (k === 'stage') {
    const units = tacHistStageUnits(inc);
    const R2 = { ax: R.ax, ay: R.ay, aw: R.aw, ah: R.ah - Mm(10) };
    if (sp.ty === 'parking') tacHistDrawStagingLined(g, R2, units, T, ppm, true);
    else tacHistDrawStagingLoose(g, R2, units, T, ppm, null, true);
  } else {
    const modK = k === 'treat2' ? 'treat' : k === 'family' ? 'rehab' : k;
    const wm = tacHistFitW(TAC_HIST_STN_NEED_M[k] * 0.8 || 20, R);
    const [mx, my] = tacHistModPos(R, null, wm * ppm, (wm * ppm * 54) / 84);
    tacHistDrawModule(g, modK, mx, my, wm, T, B);
  }
  g.globalAlpha = 1;
  const m = tacHistStnMeta(k);
  const lbl = (m ? m.ic + ' ' + m.n : k) + '（點擊切換）';
  g.font = '700 10px ' + FONT;
  const tw = g.measureText(lbl).width + 12;
  g.fillStyle = 'rgba(15,23,42,.86)';
  scRR(g, cx - tw / 2, R.ay + Mm(1), tw, 18, 4);
  g.fill();
  g.fillStyle = '#e2e8f0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(lbl, cx, R.ay + Mm(1) + 9);
  g.restore();
  TAC.hits.push({ t: 'hstn_co', k, x: cx - tw / 2, y: R.ay + Mm(1), w: tw, h: 18 });
}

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
  const ppm = TAC_HIST_PPM;
  const M = (m) => m * ppm;
  g.save();
  g.beginPath();
  g.rect(0, hdrH, W, Math.max(1, botY - hdrH));
  g.clip();

  // 底層人行道鋪面
  g.fillStyle = '#1a222d';
  g.fillRect(0, hdrH, W, Math.max(1, botY - hdrH));

  // 場地四周 3 m 人行道（磚縫依 0.5 m 方磚）
  const walk = M(3);
  g.fillStyle = '#212b38';
  g.fillRect(ax - walk, ay - walk, aw + walk * 2, ah + walk * 2);
  if (ppm >= 8) {
    g.strokeStyle = 'rgba(148,163,184,.06)';
    g.lineWidth = 1;
    g.beginPath();
    const st = M(1);
    for (let x = ax - walk; x < ax + aw + walk; x += st) {
      g.moveTo(x, ay - walk);
      g.lineTo(x, ay + ah + walk);
    }
    for (let y = ay - walk; y < ay + ah + walk; y += st) {
      g.moveTo(ax - walk, y);
      g.lineTo(ax + aw + walk, y);
    }
    g.stroke();
  }

  // 1) 左、右、後方：6 m 巷道外即為鄰房（地塊依真實面寬／進深切分，延伸出畫面外）
  const lane = M(6);
  const roadTop = ay + ah + walk;
  const roadH = M(12);
  const blkL = ax - walk - lane,
    blkR = ax + aw + walk + lane,
    blkT = ay - walk - lane;
  const lanes = [
    [ax - walk - lane, hdrH, lane, roadTop - hdrH],
    [ax + aw + walk, hdrH, lane, roadTop - hdrH],
    [ax - walk - lane, ay - walk - lane, aw + walk * 2 + lane * 2, lane],
  ];
  g.fillStyle = '#161d26';
  for (const r of lanes) g.fillRect(r[0], r[1], r[2], r[3]);
  // 巷道白色邊線
  g.strokeStyle = 'rgba(226,232,240,.18)';
  g.lineWidth = Math.max(0.6, M(0.12));
  g.setLineDash([M(1.5), M(1.5)]);
  g.beginPath();
  g.moveTo(ax - walk - lane / 2, hdrH);
  g.lineTo(ax - walk - lane / 2, blkT + lane / 2);
  g.lineTo(ax + aw + walk + lane / 2, blkT + lane / 2);
  g.lineTo(ax + aw + walk + lane / 2, hdrH);
  g.moveTo(ax - walk - lane / 2, blkT + lane / 2);
  g.lineTo(ax - walk - lane / 2, roadTop);
  g.moveTo(ax + aw + walk + lane / 2, blkT + lane / 2);
  g.lineTo(ax + aw + walk + lane / 2, roadTop);
  g.stroke();
  g.setLineDash([]);
  if (typeof tacHistDrawUrbanBlock === 'function') {
    const depth = M(34); // 街廓縱深（背對背兩排透天／公寓）
    if (blkL > 4) {
      // 左側：沿縱向切成多個街廓（每 40～60 m 一條 4 m 小巷）
      for (let y = roadTop, i = 0; y > hdrH - depth; i++) {
        const bh = M(40 + _thHash(seed, 3, i) * 20);
        tacHistDrawUrbanBlock(g, blkL - depth, y - bh, depth, bh - M(4), seed + 40 + i * 19, { outer: true });
        y -= bh;
      }
    }
    if (W - blkR > 4) {
      for (let y = roadTop, i = 0; y > hdrH - depth; i++) {
        const bh = M(40 + _thHash(seed, 5, i) * 20);
        tacHistDrawUrbanBlock(g, blkR, y - bh, depth, bh - M(4), seed + 80 + i * 23, { outer: true });
        y -= bh;
      }
    }
    if (blkT > hdrH + 4) {
      for (let x = blkL, i = 0; x < blkR; i++) {
        const bw = M(40 + _thHash(seed, 7, i) * 24);
        tacHistDrawUrbanBlock(g, x, blkT - depth, Math.min(bw, blkR - x) - M(4), depth, seed + i * 17, {
          outer: true,
        });
        x += bw;
      }
    }
  }

  // 2) 南側聯外道路（12 m：雙向各一車道 3.5 m＋兩側路邊停車帶 2.5 m），延伸出畫面外
  g.fillStyle = '#475569';
  g.fillRect(0, roadTop - M(0.2), W, M(0.2));
  g.fillStyle = '#161d26';
  g.fillRect(0, roadTop, W, roadH);
  const yC = roadTop + M(6),
    yPk2 = roadTop + M(9.5);
  // 中央雙黃線
  g.fillStyle = 'rgba(234,179,8,.6)';
  g.fillRect(0, yC - M(0.25), W, M(0.15));
  g.fillRect(0, yC + M(0.1), W, M(0.15));
  // 路邊停車格（平行車格 2.5 m × 6 m，白線）
  const gateX = ax + aw * 0.5;
  const pkW = M(6);
  g.strokeStyle = 'rgba(226,232,240,.42)';
  g.lineWidth = Math.max(0.6, M(0.1));
  let k = 0;
  for (let x = (gateX % pkW) - pkW; x < W; x += pkW, k++) {
    const nearGate = Math.abs(x + pkW / 2 - gateX) < M(12); // 大門前 24 m 劃紅線禁停（救護車裝載區）
    for (const [yy, side] of [
      [roadTop, 0],
      [yPk2, 1],
    ]) {
      if (nearGate && side === 0) continue;
      g.strokeRect(x, yy, pkW, M(2.5));
      if (_thHash(seed + side * 7, 29, k) < 0.55)
        tacHistDrawParkedCar(g, x + pkW / 2, yy + M(1.25), side ? Math.PI : 0, seed + k * 3 + side, false);
    }
  }
  // 大門前紅線禁停＋斑馬線（每條 0.4 m、間距 0.4 m，長 4 m）
  g.fillStyle = 'rgba(239,68,68,.7)';
  g.fillRect(gateX - M(12), roadTop + M(0.1), M(24), M(0.18));
  g.fillStyle = 'rgba(226,232,240,.34)';
  for (let x = gateX - M(4); x < gateX + M(4); x += M(0.8)) g.fillRect(x, roadTop + M(2.6), M(0.4), M(7));
  // 交通錐（直徑約 0.35 m）
  for (const dx of [-12.5, -11, 11, 12.5]) {
    g.fillStyle = '#f97316';
    g.beginPath();
    g.arc(gateX + M(dx), roadTop + M(1.2), Math.max(1.6, M(0.25)), 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(gateX + M(dx), roadTop + M(1.2), Math.max(0.7, M(0.1)), 0, TAU);
    g.fill();
  }
  // 門前警戒巡邏車（停於紅線內，真實車長 4.6 m）
  if (sp.police > 0) {
    const px = gateX - M(16),
      py = roadTop + M(7.75);
    g.save();
    g.translate(px, py);
    const L = M(4.6),
      Wd = M(1.8);
    g.fillStyle = 'rgba(0,0,0,.4)';
    scRR(g, -L / 2 + M(0.2), -Wd / 2 + M(0.25), L, Wd, Wd * 0.25);
    g.fill();
    g.fillStyle = '#f8fafc';
    scRR(g, -L / 2, -Wd / 2, L, Wd, Wd * 0.25);
    g.fill();
    g.fillStyle = '#1e3a8a';
    g.fillRect(-L / 2, -Wd * 0.12, L, Wd * 0.24);
    g.fillStyle = '#0f172a';
    g.fillRect(L * 0.12, -Wd * 0.38, L * 0.17, Wd * 0.76);
    const fl = Math.sin(T * 14) > 0;
    g.fillStyle = fl ? '#ef4444' : '#38bdf8';
    g.fillRect(-L * 0.05, -Wd * 0.4, L * 0.1, Wd * 0.38);
    g.fillStyle = fl ? '#38bdf8' : '#ef4444';
    g.fillRect(-L * 0.05, Wd * 0.02, L * 0.1, Wd * 0.38);
    g.fillStyle = fl ? 'rgba(239,68,68,.22)' : 'rgba(56,189,248,.22)';
    g.beginPath();
    g.arc(0, 0, L * 0.7, 0, TAU);
    g.fill();
    g.restore();
  }
  g.fillStyle = 'rgba(148,163,184,.5)';
  g.font = '600 9px ' + FONT;
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  g.fillText('⇄ 聯外幹道 12 m（救護／補給動線）', W - 14, Math.min(botY - 8, yC + M(1.8)));

  // 3) 人行道行道樹（每 8 m 一棵，樹冠半徑約 2.2 m）
  if (typeof tacHistDrawTree2D === 'function') {
    const tr = Math.max(3, M(1.6));
    for (let x = ax - walk / 2, i = 0; x < ax + aw + walk; x += M(8), i++) {
      if (Math.abs(x - gateX) < M(12)) continue;
      tacHistDrawTree2D(g, x, roadTop - walk / 2, tr, seed + i);
    }
    for (let y = ay + M(4), i = 0; y < ay + ah; y += M(8), i++) {
      tacHistDrawTree2D(g, ax - walk / 2, y, tr, seed + 50 + i);
      tacHistDrawTree2D(g, ax + aw + walk / 2, y, tr, seed + 90 + i);
    }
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

  const M = (m) => m * TAC_HIST_PPM;
  const gx = ax + aw / 2; // 南側大門（車輛出入口）
  const hs = (i) => ((i * 2654435761) >>> 0) / 4294967296;
  // 俯視車輛（一般民車）：4.6 m × 1.8 m
  const car = (x, y, ang, col) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(-M(2.3) + 1.5, -M(0.9) + 1.5, M(4.6), M(1.8));
    g.fillStyle = col;
    scRR(g, -M(2.3), -M(0.9), M(4.6), M(1.8), M(0.5));
    g.fill();
    g.fillStyle = 'rgba(15,23,42,.7)';
    g.fillRect(M(0.6), -M(0.75), M(0.7), M(1.5));
    g.fillRect(-M(1.6), -M(0.7), M(0.5), M(1.4));
    g.restore();
  };
  const carCols = ['#cbd5e1', '#64748b', '#1e293b', '#f8fafc', '#7f1d1d', '#1e3a8a', '#a8a29e'];
  // 樹冠（半徑公尺）
  const tree = (x, y, rm, seed) => {
    if (typeof tacHistDrawTree2D === 'function') tacHistDrawTree2D(g, x, y, Math.max(5, M(rm)), seed);
    else {
      g.fillStyle = 'rgba(34,197,94,.3)';
      g.beginPath();
      g.arc(x, y, M(rm), 0, TAU);
      g.fill();
    }
  };
  // 柱網（室內 8.4 m 跨距、柱 0.6 m）
  const columns = (bay) => {
    g.fillStyle = 'rgba(148,163,184,.32)';
    const nx = Math.max(1, Math.round(aw / M(bay))),
      ny = Math.max(1, Math.round(ah / M(bay)));
    for (let i = 1; i < nx; i++)
      for (let j = 1; j < ny; j++) {
        const cx = ax + (aw * i) / nx,
          cy = ay + (ah * j) / ny;
        g.fillRect(cx - M(0.35), cy - M(0.35), M(0.7), M(0.7));
      }
  };
  // 地磚格線（公尺）
  const tiles = (stepM, a) => {
    g.strokeStyle = 'rgba(255,255,255,' + a + ')';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = ax + M(stepM); x < ax + aw; x += M(stepM)) {
      g.moveTo(x, ay);
      g.lineTo(x, ay + ah);
    }
    for (let y = ay + M(stepM); y < ay + ah; y += M(stepM)) {
      g.moveTo(ax, y);
      g.lineTo(ax + aw, y);
    }
    g.stroke();
  };
  const label = (txt, x, y, col) => {
    g.fillStyle = col || 'rgba(226,232,240,.5)';
    g.font = '600 9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, x, y);
  };

  if (sp.ty === 'school' || sp.ty === 'stadium') {
    // 操場草坪條紋（5 m 剪草紋）＋PU 跑道分道線
    g.fillStyle = 'rgba(34,197,94,.06)';
    for (let x = ax + M(10); x < ax + aw - M(10); x += M(10)) g.fillRect(x, ay + M(9), M(5), ah - M(18));
    // 6 道 PU 跑道（每道 1.22 m，總寬約 7.3 m），中心線距場地邊 6 m
    const tw = Math.max(6, TAC_HIST_PPM * 7.3),
      ti = TAC_HIST_PPM * 6,
      tr = Math.min(aw, ah) * 0.3;
    g.strokeStyle = sp.ty === 'school' ? 'rgba(194,85,68,.54)' : 'rgba(56,189,248,.34)';
    g.lineWidth = tw;
    scRR(g, ax + ti, ay + ti, aw - ti * 2, ah - ti * 2, tr);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.2)';
    g.lineWidth = 1;
    for (let k = 0; k <= 6; k++) {
      const o2 = ti - tw / 2 + (tw * k) / 6;
      scRR(g, ax + o2, ay + o2, aw - o2 * 2, ah - o2 * 2, Math.max(4, tr + ti - o2));
      g.stroke();
    }
    // 足球場中線、中圈（半徑 9.15 m）與兩端球門（7.32 m）
    const fx0 = ax + ti + tw / 2 + M(3),
      fx1 = ax + aw - ti - tw / 2 - M(3);
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.beginPath();
    g.moveTo(ax + aw / 2, ay + ti + tw / 2 + M(1));
    g.lineTo(ax + aw / 2, ay + ah - ti - tw / 2 - M(1));
    g.stroke();
    g.beginPath();
    g.arc(ax + aw / 2, ay + ah / 2, M(9.15), 0, TAU);
    g.stroke();
    g.fillStyle = 'rgba(241,245,249,.55)';
    g.fillRect(fx0 - M(1), ay + ah / 2 - M(3.66), M(1), M(7.32));
    g.fillRect(fx1, ay + ah / 2 - M(3.66), M(1), M(7.32));
    if (sp.ty === 'school') {
      // 司令台（12 m × 5 m）與升旗台
      g.fillStyle = 'rgba(148,163,184,.4)';
      g.fillRect(ax + aw / 2 - M(6), ay + M(0.3), M(12), M(5));
      g.fillStyle = 'rgba(100,116,139,.6)';
      g.fillRect(ax + aw / 2 - M(6), ay + M(0.3), M(12), M(1.2));
      label('司令台', ax + aw / 2, ay + M(3.2));
      g.fillStyle = '#e2e8f0';
      g.beginPath();
      g.arc(ax + aw / 2 + M(9), ay + M(2.5), Math.max(1.5, M(0.25)), 0, TAU);
      g.fill();
    } else {
      // 看台座席（上下兩側 5 m 深）＋四角照明燈塔
      for (const yy of [ay, ay + ah - M(5)]) {
        g.fillStyle = 'rgba(71,85,105,.5)';
        g.fillRect(ax + aw * 0.2, yy, aw * 0.6, M(5));
        g.strokeStyle = 'rgba(148,163,184,.35)';
        g.beginPath();
        for (let r = 1; r < 6; r++) {
          g.moveTo(ax + aw * 0.2, yy + M(r * 0.85));
          g.lineTo(ax + aw * 0.8, yy + M(r * 0.85));
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(253,224,71,.55)';
      for (const [lx, ly] of [
        [ax + M(2), ay + M(2)],
        [ax + aw - M(2), ay + M(2)],
        [ax + M(2), ay + ah - M(2)],
        [ax + aw - M(2), ay + ah - M(2)],
      ]) {
        g.beginPath();
        g.arc(lx, ly, Math.max(2.5, M(0.8)), 0, TAU);
        g.fill();
      }
    }
  } else if (sp.ty === 'parking') {
    // 平面停車場：上下兩排停車格（2.5 m × 5.5 m）＋6 m 車道；中央雙排格位已淨空供設站
    const stW = M(2.5),
      stD = M(5.5);
    const n = Math.floor((aw - M(2)) / stW);
    const x0 = ax + (aw - n * stW) / 2;
    const hasStage = sp.stations && sp.stations.includes('stage');
    const rowsY = hasStage ? [] : [ay + M(0.5), ay + ah - M(0.5) - stD];
    if (!hasStage) rowsY.push(ay + M(0.5) + stD + M(6), ay + ah - M(0.5) - stD * 2 - M(6));
    g.strokeStyle = 'rgba(226,232,240,.3)';
    g.lineWidth = Math.max(1, M(0.12));
    rowsY.forEach((y, ri) => {
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        g.moveTo(x0 + i * stW, y);
        g.lineTo(x0 + i * stW, y + stD);
      }
      g.stroke();
      // 民眾車輛（周邊兩排，約四成占用；大門前 ±6 m 淨空）
      // 設集結區時由警方淨空民眾車輛
      if (ri < 2 && !hasStage)
        for (let i = 0; i < n; i++) {
          const cx = x0 + (i + 0.5) * stW;
          if (ri === 1 && Math.abs(cx - gx) < M(7)) continue;
          if (hs(i * 7 + ri * 131 + sp.gx * 17 + sp.gy) < 0.42)
            car(cx, y + stD / 2, Math.PI / 2, carCols[Math.floor(hs(i + ri * 37) * carCols.length)]);
        }
    });
    // 車道箭頭
    g.fillStyle = 'rgba(226,232,240,.18)';
    g.font = '700 ' + Math.max(9, M(1.6)) + 'px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('→', ax + aw * 0.3, ay + M(0.5) + stD + M(3));
    g.fillText('←', ax + aw * 0.7, ay + ah - M(0.5) - stD - M(3));
    // 繳費機／出入柵欄（大門旁）
    g.fillStyle = 'rgba(250,204,21,.7)';
    g.fillRect(gx - M(4), ay + ah - M(1.2), M(3), Math.max(2, M(0.25)));
  } else if (
    sp.ty === 'clinic' ||
    sp.ty === 'hall' ||
    sp.ty === 'shop' ||
    sp.ty === 'stationhall' ||
    sp.ty === 'terminal'
  ) {
    tiles(sp.ty === 'clinic' ? 0.6 * 3 : 1.2 * 2, 0.05);
    columns(8.4);
    if (sp.ty === 'clinic') {
      // 沿北牆診間（4 m 寬 × 3 m 深）隔間＋大門旁掛號櫃檯
      g.strokeStyle = 'rgba(148,163,184,.35)';
      g.lineWidth = Math.max(1, M(0.15));
      g.beginPath();
      g.moveTo(ax, ay + M(3));
      g.lineTo(ax + aw, ay + M(3));
      for (let x = ax + M(4); x < ax + aw - M(1); x += M(4)) {
        g.moveTo(x, ay);
        g.lineTo(x, ay + M(3));
      }
      g.stroke();
      g.fillStyle = 'rgba(203,213,225,.35)';
      g.fillRect(gx + M(3), ay + ah - M(3.2), M(5), M(0.8));
      label('掛號', gx + M(5.5), ay + ah - M(3.9));
    } else if (sp.ty === 'hall') {
      // 北側舞台（12 m × 4 m）
      g.fillStyle = 'rgba(120,53,15,.4)';
      g.fillRect(ax + aw / 2 - M(6), ay, M(12), M(4));
      label('舞台', ax + aw / 2, ay + M(2));
    } else if (sp.ty === 'shop') {
      // 南側騎樓（3.6 m 深，柱距 4 m）＋兩側貨架
      g.fillStyle = 'rgba(217,119,6,.14)';
      g.fillRect(ax, ay + ah - M(3.6), aw, M(3.6));
      g.fillStyle = 'rgba(148,163,184,.45)';
      for (let x = ax + M(0.3); x < ax + aw; x += M(4)) g.fillRect(x, ay + ah - M(0.8), M(0.6), M(0.6));
      g.fillStyle = 'rgba(100,116,139,.35)';
      g.fillRect(ax + M(0.5), ay + M(1), M(1.2), ah - M(6));
      g.fillRect(ax + aw - M(1.7), ay + M(1), M(1.2), ah - M(6));
      label('騎樓', ax + M(3), ay + ah - M(1.8));
    } else if (sp.ty === 'stationhall') {
      // 北側驗票閘門列＋售票機
      const gy = ay + M(6);
      g.fillStyle = 'rgba(148,163,184,.4)';
      for (let x = ax + aw * 0.3; x < ax + aw * 0.7; x += M(1.4)) g.fillRect(x, gy, M(0.3), M(1.6));
      g.fillStyle = 'rgba(56,189,248,.35)';
      for (let i = 0; i < 4; i++) g.fillRect(ax + M(2), ay + M(4) + i * M(1.6), M(1), M(1.2));
      label('驗票閘門', ax + aw / 2, gy - M(1));
    } else {
      // 轉運站：北側鋸齒式公車月台（4 席）＋停靠客運
      const bayW = M(14);
      for (let i = 0; i < 4; i++) {
        const bx = ax + aw * 0.15 + i * (bayW + M(2));
        if (bx + bayW > ax + aw - M(2)) break;
        g.fillStyle = 'rgba(148,163,184,.25)';
        g.fillRect(bx, ay, bayW, M(1.5));
        if (hs(i + sp.gx * 3) < 0.6) {
          g.fillStyle = 'rgba(0,0,0,.3)';
          g.fillRect(bx + M(1.6), ay + M(2.1), M(12), M(2.5));
          g.fillStyle = i % 2 ? '#0f766e' : '#1d4ed8';
          scRR(g, bx + M(1.2), ay + M(1.8), M(12), M(2.5), M(0.4));
          g.fill();
          g.fillStyle = 'rgba(226,232,240,.5)';
          g.fillRect(bx + M(2), ay + M(2.2), M(10), M(1.7));
        }
      }
      label('客運月台', ax + aw * 0.1, ay + M(3));
    }
    // 候車座椅（每排 6 m × 0.6 m，排距 1.8 m）沿東西兩側；活動中心為牆邊疊放折疊椅
    if (sp.ty === 'stationhall' || sp.ty === 'terminal') {
      for (const side of [0, 1]) {
        const bx0 = side ? ax + aw - M(8) : ax + M(2);
        for (let r = 0; r < 6; r++) {
          const yy = ay + ah * 0.3 + r * M(1.8);
          if (yy > ay + ah - M(5)) break;
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(bx0 + 1, yy + 1, M(6), M(0.6));
          g.fillStyle = sp.ty === 'terminal' ? '#0e7490' : '#475569';
          g.fillRect(bx0, yy, M(6), M(0.6));
          g.strokeStyle = 'rgba(255,255,255,.18)';
          g.lineWidth = 0.6;
          g.beginPath();
          for (let k = 1; k < 10; k++) {
            g.moveTo(bx0 + M(0.6 * k), yy);
            g.lineTo(bx0 + M(0.6 * k), yy + M(0.6));
          }
          g.stroke();
        }
      }
    } else if (sp.ty === 'hall') {
      g.fillStyle = 'rgba(100,116,139,.55)';
      for (let k = 0; k < 8; k++) g.fillRect(ax + M(1) + k * M(1.3), ay + ah - M(2), M(1), M(1));
      for (let k = 0; k < 3; k++) g.fillRect(ax + aw - M(3), ay + M(6) + k * M(2.2), M(1.8), M(0.8));
    }
    // 室內空調抗煙標示
    g.fillStyle = 'rgba(56,189,248,.16)';
    scRR(g, ax + aw - 110, ay + ah - 30, 98, 20, 4);
    g.fill();
    g.fillStyle = '#7dd3fc';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('❄ 室內空調抗煙', ax + aw - 61, ay + ah - 20);
  } else if (sp.ty === 'park') {
    // 3 m 寬步道（十字）＋涼亭＋遊具＋外圍樹冠
    g.fillStyle = 'rgba(203,213,225,.14)';
    g.fillRect(gx - M(1.5), ay, M(3), ah);
    g.fillRect(ax, ay + ah * 0.42 - M(1.5), aw, M(3));
    g.fillStyle = 'rgba(120,53,15,.45)';
    g.fillRect(ax + aw * 0.78, ay + M(3), M(6), M(6));
    g.strokeStyle = 'rgba(253,230,138,.4)';
    g.strokeRect(ax + aw * 0.78, ay + M(3), M(6), M(6));
    label('涼亭', ax + aw * 0.78 + M(3), ay + M(6));
    g.fillStyle = 'rgba(251,146,60,.22)';
    g.beginPath();
    g.arc(ax + aw * 0.16, ay + M(7), M(4.5), 0, TAU);
    g.fill();
    label('遊具', ax + aw * 0.16, ay + M(7));
    for (let i = 0; i < 14; i++) {
      const t = i / 14;
      const edge = i % 4;
      const tx = edge < 2 ? ax + M(3) + t * (aw - M(6)) : edge === 2 ? ax + M(2.5) : ax + aw - M(2.5);
      const ty = edge === 0 ? ay + M(2.5) : edge === 1 ? ay + ah - M(2.5) : ay + M(6) + hs(i) * (ah - M(12));
      if (Math.abs(tx - gx) < M(6) && ty > ay + ah / 2) continue;
      tree(tx, ty, 2.5 + hs(i * 3) * 1.5, i * 13 + 7);
    }
  } else if (sp.ty === 'underpass' || sp.ty === 'overpass') {
    // 高架橋版下方：橋面投影帶＋雙排橋墩（直徑 2 m，跨距 30 m）＋伸縮縫
    const deckY0 = ay + ah * 0.18,
      deckY1 = ay + ah * 0.82;
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(ax, deckY0, aw, deckY1 - deckY0);
    g.strokeStyle = 'rgba(148,163,184,.22)';
    g.lineWidth = 1;
    for (let x = ax + M(15); x < ax + aw; x += M(30)) {
      g.beginPath();
      g.moveTo(x + M(15), deckY0);
      g.lineTo(x + M(15), deckY1);
      g.stroke();
      for (const py of [deckY0 + M(2), deckY1 - M(2)]) {
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.beginPath();
        g.arc(x + 2, py + 2, M(1), 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(148,163,184,.55)';
        g.beginPath();
        g.arc(x, py, M(1), 0, TAU);
        g.fill();
      }
    }
    label('▲ 高架橋版遮蔽（淨高約 8 m）', ax + aw / 2, deckY0 + M(1.2), 'rgba(203,213,225,.45)');
  } else if (sp.ty === 'plaza' || sp.ty === 'mrtplaza') {
    tiles(1.5, 0.04);
    g.strokeStyle = 'rgba(226,232,240,.11)';
    g.lineWidth = 1.5;
    if (sp.ty === 'plaza') {
      g.beginPath();
      g.arc(ax + aw / 2, ay + ah / 2, M(10), 0, TAU);
      g.stroke();
      // 北側旗桿區＋周邊花台（2 m × 6 m）與座椅
      g.fillStyle = '#e2e8f0';
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.arc(ax + aw / 2 + i * M(2.5), ay + M(2), Math.max(1.5, M(0.2)), 0, TAU);
        g.fill();
      }
      for (const [px, py] of [
        [ax + M(2), ay + M(4)],
        [ax + aw - M(4), ay + M(4)],
        [ax + M(2), ay + ah - M(10)],
        [ax + aw - M(4), ay + ah - M(10)],
      ]) {
        g.fillStyle = 'rgba(21,128,61,.45)';
        g.fillRect(px, py, M(2), M(6));
      }
    } else {
      // 捷運出入口（玻璃頂棚 7 m × 14 m）＋電梯＋自行車停車架
      g.fillStyle = 'rgba(56,189,248,.22)';
      g.fillRect(ax + M(2), ay + M(2), M(14), M(7));
      g.strokeStyle = 'rgba(125,211,252,.6)';
      g.strokeRect(ax + M(2), ay + M(2), M(14), M(7));
      g.fillStyle = 'rgba(15,23,42,.6)';
      g.fillRect(ax + M(4), ay + M(4), M(10), M(3));
      label('Ⓜ 捷運出入口', ax + M(9), ay + M(5.5), '#bae6fd');
      g.fillStyle = 'rgba(148,163,184,.45)';
      g.fillRect(ax + M(18), ay + M(3), M(2.5), M(2.5));
      g.strokeStyle = 'rgba(148,163,184,.4)';
      g.lineWidth = Math.max(1, M(0.12));
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const bx = ax + aw - M(22) + i * M(0.8);
        g.moveTo(bx, ay + M(2));
        g.lineTo(bx, ay + M(3.8));
      }
      g.stroke();
      label('自行車架', ax + aw - M(16), ay + M(5));
    }
  } else if (sp.ty === 'containeryard') {
    // 貨櫃堆場：40 呎櫃 12.2 m × 2.44 m，北側與東西兩側各一區堆疊（色深表堆高層數），中央保留作業空地
    const ctnCols = ['#b45309', '#1d4ed8', '#15803d', '#991b1b', '#475569', '#0e7490', '#7c2d12'];
    const ctn = (x, y, w, h, i) => {
      const tier = 1 + Math.floor(hs(i * 5 + 3) * 3);
      g.fillStyle = 'rgba(0,0,0,' + (0.18 + tier * 0.08) + ')';
      g.fillRect(x + tier * 1.2, y + tier * 1.2, w, h);
      g.fillStyle = ctnCols[Math.floor(hs(i * 11 + 1) * ctnCols.length)];
      g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(255,255,255,.16)';
      g.lineWidth = 0.7;
      g.beginPath();
      const horiz = w > h;
      for (let k = 1; k < 10; k++) {
        if (horiz) {
          g.moveTo(x + (w * k) / 10, y);
          g.lineTo(x + (w * k) / 10, y + h);
        } else {
          g.moveTo(x, y + (h * k) / 10);
          g.lineTo(x + w, y + (h * k) / 10);
        }
      }
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,' + tier * 0.05 + ')';
      g.fillRect(x, y, w, h);
    };
    let ci = 0;
    // 北側：5 列 × 6 排
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 6; c++) {
        if (hs(ci + 77) < 0.12) {
          ci++;
          continue;
        }
        ctn(ax + M(4) + c * M(13.2), ay + M(1) + r * M(2.74), M(12.2), M(2.44), ci++);
      }
    // 東側：直向 3 排
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 3; r++)
        ctn(ax + aw - M(3) - (c + 1) * M(2.74), ay + M(18) + r * M(13.2), M(2.44), M(12.2), ci++);
    // 正面吊運機（Reach Stacker）停放
    g.fillStyle = '#ca8a04';
    g.fillRect(ax + M(84), ay + M(18), M(10), M(4));
    g.fillStyle = '#1e293b';
    g.fillRect(ax + M(92), ay + M(18.8), M(1.6), M(2.4));
    label('貨櫃堆疊區', ax + M(40), ay + M(15.5));
  } else if (sp.ty === 'pier') {
    // 碼頭：北側水域 8 m＋岸壁、繫船柱（每 15 m）與防舷材、泊靠巡防艇（30 m × 6.5 m）、岸緣 2 m 黃色警戒線
    const qY = ay + M(8);
    g.fillStyle = 'rgba(14,116,144,.55)';
    g.fillRect(ax, ay, aw, qY - ay);
    g.strokeStyle = 'rgba(125,211,252,.3)';
    g.lineWidth = 1;
    for (let x = ax + M(4); x < ax + aw - M(4); x += M(9)) {
      const wy = ay + M(2 + ((x / M(9)) % 3) * 1.8);
      g.beginPath();
      g.moveTo(x + Math.sin(T * 1.4 + x) * 3, wy);
      g.lineTo(x + M(4) + Math.sin(T * 1.4 + x) * 3, wy);
      g.stroke();
    }
    // 泊靠巡防艇
    const bx = ax + aw * 0.18;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.moveTo(bx + 2, qY - M(0.6) + 2);
    g.lineTo(bx + M(26) + 2, qY - M(0.6) + 2);
    g.lineTo(bx + M(30) + 2, qY - M(3.85) + 2);
    g.lineTo(bx + M(26) + 2, qY - M(7.1) + 2);
    g.lineTo(bx + 2, qY - M(7.1) + 2);
    g.fill();
    g.fillStyle = '#f1f5f9';
    g.beginPath();
    g.moveTo(bx, qY - M(0.6));
    g.lineTo(bx + M(26), qY - M(0.6));
    g.lineTo(bx + M(30), qY - M(3.85));
    g.lineTo(bx + M(26), qY - M(7.1));
    g.lineTo(bx, qY - M(7.1));
    g.closePath();
    g.fill();
    g.fillStyle = '#1d4ed8';
    g.fillRect(bx + M(14), qY - M(7.1), M(2), M(6.5));
    g.fillStyle = '#94a3b8';
    g.fillRect(bx + M(8), qY - M(5.6), M(10), M(3.5));
    // 岸壁＋繫船柱＋防舷材
    g.fillStyle = 'rgba(148,163,184,.5)';
    g.fillRect(ax, qY - M(0.4), aw, M(0.8));
    for (let x = ax + M(7.5); x < ax + aw; x += M(15)) {
      g.fillStyle = '#334155';
      g.beginPath();
      g.arc(x, qY + M(1), Math.max(2, M(0.45)), 0, TAU);
      g.fill();
      g.fillStyle = '#111827';
      g.fillRect(x - M(1.2), qY - M(0.9), M(2.4), M(0.5));
    }
    g.strokeStyle = 'rgba(250,204,21,.55)';
    g.setLineDash([M(1.5), M(1)]);
    g.beginPath();
    g.moveTo(ax, qY + M(2));
    g.lineTo(ax + aw, qY + M(2));
    g.stroke();
    g.setLineDash([]);
  } else if (sp.ty === 'substation') {
    // 變電所：北側 40% 為圍籬禁入的變壓器區（主變壓器 5 m × 3.5 m），南側為可用整備空地
    const yy = ay + ah * 0.32;
    g.fillStyle = 'rgba(120,113,108,.25)';
    g.fillRect(ax + M(1), ay + M(1), aw - M(2), yy - ay - M(1));
    for (let i = 0; i < 4; i++) {
      const tx = ax + M(3) + i * M(9.5);
      if (tx + M(5) > ax + aw - M(2)) break;
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.fillRect(tx + 2, ay + M(3) + 2, M(5), M(3.5));
      g.fillStyle = '#64748b';
      g.fillRect(tx, ay + M(3), M(5), M(3.5));
      g.fillStyle = '#94a3b8';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(tx + M(1 + k * 1.5), ay + M(3.6), Math.max(1.2, M(0.25)), 0, TAU);
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(250,204,21,.6)';
    g.lineWidth = Math.max(1.2, M(0.15));
    g.setLineDash([4, 3]);
    g.strokeRect(ax + M(1), ay + M(1), aw - M(2), yy - ay - M(1));
    g.setLineDash([]);
    label('⚡ 高壓變電設備・禁止進入', ax + aw / 2, yy - M(1.5), 'rgba(253,224,71,.8)');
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
  // 主出入口一律為南側大門；碼頭（北側為水域）、變電所與貨櫃場（北側為禁入／堆置區）改由東西側開口
  const backBlocked = sp.ty === 'pier' || sp.ty === 'substation' || sp.ty === 'containeryard';
  const exitPts = (
    backBlocked
      ? [
          [ax + aw * 0.5, ay + ah, 's'],
          [ax, ay + ah * 0.62, 'w'],
          [ax + aw, ay + ah * 0.62, 'e'],
        ]
      : [
          [ax + aw * 0.5, ay + ah, 's'],
          [ax + aw * 0.5, ay, 'n'],
          [ax, ay + ah * 0.5, 'w'],
          [ax + aw, ay + ah * 0.5, 'e'],
        ]
  ).slice(0, Math.max(1, sp.exits || 1));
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
// 俯視人物（肩寬約 0.5 m；依目前比例尺縮放，但保留可辨識的最小尺寸）
// vest：反光背心底色（志工／義消），cap：true 為鴨舌帽（志工）而非頭盔
function tacHistDrawPerson2D(g, x, y, coatCol, helmetCol, ang, vest, cap) {
  const k = Math.max(0.6, Math.min(1, (TAC_HIST_PPM * 0.62) / 14));
  g.save();
  g.translate(x, y);
  g.rotate(ang || 0);
  g.scale(k, k);
  // 地面微落影
  g.fillStyle = 'rgba(0,0,0,.38)';
  g.beginPath();
  g.ellipse(1.2, 1.5, 6.8, 4.6, 0, 0, TAU);
  g.fill();
  // 雙臂
  g.fillStyle = coatCol;
  g.beginPath();
  g.ellipse(0, -5.6, 2.2, 1.7, 0, 0, TAU);
  g.ellipse(0, 5.6, 2.2, 1.7, 0, 0, TAU);
  g.fill();
  // 肩背制服
  scRR(g, -4.5, -6, 9, 12, 4);
  g.fill();
  if (vest) {
    // 反光背心（前後片＋兩道銀色反光條）
    g.fillStyle = vest;
    scRR(g, -4, -5.2, 8, 10.4, 3);
    g.fill();
    g.fillStyle = 'rgba(241,245,249,.9)';
    g.fillRect(-2.6, -5.2, 1.1, 10.4);
    g.fillRect(1.5, -5.2, 1.1, 10.4);
  } else {
    // 細微肩部反光飾條
    g.fillStyle = 'rgba(255,255,255,.26)';
    g.fillRect(-1.2, -5.2, 2.4, 2.2);
    g.fillRect(-1.2, 3, 2.4, 2.2);
  }
  // 頭盔／鴨舌帽
  g.fillStyle = helmetCol;
  g.beginPath();
  g.arc(0, 0, 3.6, 0, TAU);
  g.fill();
  if (cap) {
    // 帽簷朝前（+x）
    g.beginPath();
    g.ellipse(3.6, 0, 1.8, 2.6, 0, -Math.PI / 2, Math.PI / 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(15,23,42,.45)';
  g.lineWidth = 0.7;
  g.beginPath();
  g.arc(0, 0, 3.6, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.arc(-1.1, -1.1, 1.3, 0, TAU);
  g.fill();
  g.restore();
}

// 志工俯視：義消（深藍制服＋螢光黃綠背心＋黃盔）、鳳凰志工（淺藍制服＋背心＋白帽）、照護／家屬接待志工（背心＋鴨舌帽）
const TAC_HIST_VOL_LOOK = {
  haul: ['#1e3a8a', '#facc15', '#bef264', false],
  med: ['#7dd3fc', '#f8fafc', '#bef264', true],
  rehab: ['#065f46', '#f8fafc', '#a3e635', true],
  family: ['#9d174d', '#fbcfe8', '#fda4af', true],
  pool: ['#334155', '#fde68a', '#bef264', true],
};
function tacHistDrawVol2D(g, x, y, role, ang) {
  const L = TAC_HIST_VOL_LOOK[role] || TAC_HIST_VOL_LOOK.pool;
  tacHistDrawPerson2D(g, x, y, L[0], L[1], ang, L[2], L[3]);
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

  // 主 2D 場地矩形：依場地真實尺寸（公尺）取最大可容比例尺，場地維持真實長寬比置中；
  // 四周保留至少一段人行道＋鄰房，南側（大門）保留人行道與聯外道路可視帶
  const vm = (sp && TAC_HIST_VENUE_M[sp.ty]) || [60, 40];
  // 兩側與後方各保留：人行道 3 m＋巷道 6 m＋鄰房 8 m；南側保留人行道 3 m＋半條聯外道路 7 m
  const ppm = Math.max(1, Math.min((W - 8) / (vm[0] + 34), (botAreaY - hdrH - 4) / (vm[1] + 3 + 6 + 8 + 3 + 7)));
  TAC_HIST_PPM = ppm;
  const aw = vm[0] * ppm,
    ah = vm[1] * ppm;
  const ax = (W - aw) / 2;
  const ay = Math.max(hdrH + 17 * ppm, botAreaY - 10 * ppm - ah);
  const V0 = { ax, ay, aw, ah };
  TAC_HIST_GATE = { x: ax + aw / 2, y: ay + ah };
  TAC_HIST_OUTDOOR = !!(sp && !sp.indoor);
  // 北側不可用帶（公尺）：碼頭水域＋岸緣、貨櫃堆疊、變電設備禁入區
  V0.resM = sp ? { pier: 10, containeryard: 15, substation: vm[1] * 0.32 }[sp.ty] || 0 : 0;
  const Mm = (m) => m * ppm;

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

  const Bs = tacHistBoards(inc);

  // 同空間共駐：切分作業分區，本站使用自己的分區 VS，其他站以淡化實景呈現
  const slots = tacHistCoSlots(sp, V0, ppm);
  const VS = (slots && slots[stnKey]) || V0;
  if (slots) {
    tacHistDrawCoDividers(g, slots, ppm);
    for (const k of slots._order) if (k !== stnKey) tacHistDrawCoGhost(g, k, slots[k], inc, T, Bs[0], ppm, sp);
    // 本站分區外框
    g.save();
    g.strokeStyle = meta.col || '#38bdf8';
    g.lineWidth = 1.5;
    g.setLineDash([6, 4]);
    g.strokeRect(VS.ax + 1, VS.ay + 1, VS.aw - 2, VS.ah - 2);
    g.setLineDash([]);
    g.restore();
    if (stnKey === 'lz' && (VS.wm < 45 || VS.hm < 45)) {
      g.save();
      g.fillStyle = 'rgba(127,29,29,.9)';
      scRR(g, VS.ax + 6, VS.ay + VS.ah - 30, VS.aw - 12, 22, 4);
      g.fill();
      g.fillStyle = '#fecaca';
      g.font = '700 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(
        '⚠ 分區僅 ' + Math.round(VS.wm) + '×' + Math.round(VS.hm) + ' m，不足 45 m 安全區：旋翼下洗恐吹動鄰區帳篷',
        VS.ax + VS.aw / 2,
        VS.ay + VS.ah - 19,
        VS.aw - 20,
      );
      g.restore();
    }
  }

  if (stnKey === 'icp') {
    // ===== 指揮站（ICP）依室內會議室 vs 露天指揮帳篷做 2D 差分 =====
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 560, 340);
    {
      const wmF = tacHistFitW(16, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      tacHistDrawModule(g, 'icp', mx, my, wmF, T, Bs[0]);
      const cvP = tacSecRaw(inc).find((u) => u.st === 'work' && (u.code === '41' || u.code === '指'));
      if (cvP && typeof tacVeh === 'function' && typeof tacVehDim === 'function') {
        const d = tacVehDim(cvP.code, TAC_HIST_PPM, 0, cvP);
        const vx = mx + wpx / 2 + Mm(2) + d[1] / 2;
        g.save();
        g.translate(vx, my);
        g.rotate(-Math.PI / 2);
        tacVeh(g, cvP, T, d[0], d[1], 0);
        g.restore();
        g.fillStyle = '#e2e8f0';
        g.font = '600 9.5px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'top';
        g.fillText(cvP.cs, vx, my + d[0] / 2 + 3);
      }
    }
    const P1 = tacHistDrawPanelBg(g, P0, '🚩 指揮站站務板（戰區狀態與幕僚編組）');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    // 醫療站實際佔地（貼近大門）：門口檢傷 6 m＋紅黃綠三區＋後送官區 7 m，總寬至多 52 m、深至多 22 m
    const fw = Math.min(VS.aw - Mm(2), Mm(52)),
      fh = Math.min(VS.ah - Mm(2), Mm(22));
    const ax = VS.ax + (VS.aw - fw) / 2,
      ay = VS.ay + VS.ah - fh - Mm(1),
      aw = fw,
      ah = fh;
    if (!isIndoor) {
      // 戶外醫療帳篷群地坪
      g.fillStyle = 'rgba(15,23,42,.45)';
      g.fillRect(ax - Mm(0.5), ay - Mm(0.5), aw + Mm(1), ah + Mm(1));
    }
    const padIn = Math.max(3, Mm(0.6));
    const triW = Math.max(64, Mm(6));
    const bayW = Math.max(80, Mm(7));
    const midX = ax + padIn + triW + Math.max(4, Mm(0.8));
    const midW = aw - padIn * 2 - triW - bayW - Math.max(8, Mm(1.6));
    const zoneGap = Math.max(4, Mm(0.8));
    const zoneW = (midW - zoneGap * 2) / 3;
    const zoneTop = ay + Math.max(4, Mm(0.6));
    const zoneH = ah - Math.max(8, Mm(1.2));
    // 行軍床／擔架：2.0 m × 0.75 m，床間走道 0.9 m、排距 1.1 m
    const cotW = Math.max(16, Mm(2)),
      cotH = Math.max(6, Mm(0.75)),
      cotGX = Math.max(3, Mm(0.9)),
      cotGY = Math.max(4, Mm(1.1)),
      hdrIn = 28;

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
    const inW = Math.min(triW - 8, cotW);
    const intakeShow = M.intake.slice(0, Math.max(2, Math.floor((zoneH - 80) / (cotH + cotGY + 3))));
    intakeShow.forEach((p, idx) => {
      const py = zoneTop + 74 + idx * (cotH + cotGY + 3);
      const col = p.sev === 'red' ? '#f87171' : p.sev === 'yellow' ? '#fbbf24' : '#34d399';
      tacHistDrawBed2D(g, tx + (triW - inW) / 2, py, inW, cotH, p, col, isClinic, false, T);
      g.fillStyle = '#38bdf8';
      g.fillRect(tx + (triW - inW) / 2, py + cotH + 1, Math.max(2, inW * (p.triProg || 0)), 2);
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
      const zx = midX + zi * (zoneW + zoneGap);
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
      const bedW = cotW,
        bedH = cotH;
      const cols = Math.max(1, Math.floor((zoneW - cotGX) / (bedW + cotGX)));
      const rows = Math.max(1, Math.floor((zoneH - hdrIn - 6) / (bedH + cotGY)));
      const slots = Math.max(
        list.length ? Math.min(cols * rows, Math.max(4, list.length)) : 4,
        Math.min(6, cols * rows),
      );
      for (let idx = 0; idx < Math.min(cols * rows, slots); idx++) {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = zx + cotGX + col * (bedW + cotGX);
        const by = zoneTop + hdrIn + row * (bedH + cotGY);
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
        tacHistDrawVol2D(g, vx, zoneTop + zoneH - 14, 'med', -Math.PI / 2);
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
    // 救護車停在大門前紅線裝載區（路邊車道，真實車長），裝載中開啟後門
    const curbY = V0.ay + V0.ah + Mm(3) + Mm(1.25),
      gateX = V0.ax + V0.aw / 2;
    showAmbs.forEach((u, ai) => {
      const d = typeof tacVehDim === 'function' ? tacVehDim(u.code, TAC_HIST_PPM, 0, u) : [Mm(6), Mm(2.3)];
      const vx = gateX + (ai - 1) * Mm(7.6);
      if (typeof tacVeh === 'function') {
        g.save();
        g.translate(vx, curbY);
        tacVeh(g, u, T, d[0], d[1], 0);
        if (u.load > 0 && typeof tacAmbDoors === 'function') tacAmbDoors(g, u, d[0], d[1], 1, 'all');
        g.restore();
      }
      g.fillStyle = u.load > 0 ? '#fde68a' : '#e2e8f0';
      g.font = '700 9px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.fillText(u.cs, vx, curbY + d[1] / 2 + 2);
      // 後送官區排程清單
      g.fillStyle = u.load > 0 ? '#fde68a' : '#cbd5e1';
      g.font = '600 9.5px ' + FONT;
      g.textBaseline = 'middle';
      g.fillText(u.cs + (u.load > 0 ? ' 裝載中' : ' 待命'), bx + bayW / 2, zoneTop + 58 + ai * 16, bayW - 8);
    });
    g.fillStyle = '#64748b';
    g.font = '9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(
      showAmbs.length ? '↓ 門前紅線區裝載' : '無可用 91/95',
      bx + bayW / 2,
      zoneTop + 58 + showAmbs.length * 16 + 4,
      bayW - 8,
    );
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
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 520, 330);
    {
      const wmF = tacHistFitW(16, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      tacHistDrawModule(g, 'rehab', mx, my, wmF, T, Bs[0]);
    }
    const P1 = tacHistDrawPanelBg(g, P0, '🥤 後勤照護區輪休狀態');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    // ===== 待命集結區 =====
    // 操場／草地／廣場：車輛找空地自由停放（不另鋪柏油劃線）；停車場：沿用既有白線車格，大型車跨兩格
    const staged = tacHistStageUnits(inc);
    const V = HS.vol || { total: 0, pool: 0, asg: { haul: 0, med: 0, rehab: 0, family: 0 } };
    const lined = sp.ty === 'parking';
    const topPad = 30 + Mm(VS.resM || 0);
    g.save();
    g.fillStyle = '#fde68a';
    g.font = '700 11px ' + FONT;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(
      (lined ? '🅿 停車場既有車格' : '🅿 空地自由停放') + '（點擊車輛立即投入最缺兵力分區）',
      VS.ax + 10,
      VS.ay + topPad - 12,
      VS.aw - 20,
    );
    const ckH = Math.min(VS.ah * 0.3, Mm(Math.min(12, (VS.aw / ppm) * 0.32) * (54 / 84)) + Mm(3));
    const R = { ax: VS.ax + Mm(1), ay: VS.ay + topPad, aw: VS.aw - Mm(2), ah: VS.ah - topPad - ckH - Mm(1) };
    const gate = { x: V0.ax + V0.aw / 2, y: V0.ay + V0.ah };
    const shown = lined
      ? tacHistDrawStagingLined(g, R, staged, T, ppm, true)
      : tacHistDrawStagingLoose(g, R, staged, T, ppm, gate, true);
    if (staged.length > shown) {
      g.fillStyle = '#fbbf24';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'right';
      g.fillText('另有 ' + (staged.length - shown) + ' 車於場外路邊待命', VS.ax + VS.aw - 10, VS.ay + topPad - 12);
    }
    if (!staged.length) {
      g.fillStyle = '#94a3b8';
      g.font = '600 11px ' + FONT;
      g.textAlign = 'center';
      g.fillText('目前無待命車輛（新到場車輛將先進入此處集結）', R.ax + R.aw / 2, R.ay + R.ah / 2);
    }
    // 志工報到站（制式模組＋排隊志工）與統計
    const ck = tacHistDrawVolCheckin(g, VS, V, T, Bs[0], ppm);
    const info =
      '🦺 志工報到 ' +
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
      V.asg.family;
    g.font = '700 10px ' + FONT;
    const iw = Math.min(VS.aw - 12, g.measureText(info).width + 14);
    const ix = Math.max(VS.ax + 6, ck.x + ck.w - iw);
    g.fillStyle = 'rgba(6,78,59,.9)';
    scRR(g, ix, ck.y - 22, iw, 18, 4);
    g.fill();
    g.fillStyle = '#a7f3d0';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(info, ix + 7, ck.y - 13, iw - 12);
    g.restore();
  } else if (stnKey === 'media') {
    // ===== 聯訪處（中立前線聯合發布背板；突發事件時動態呈現越線記者） =====
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 520, 330);
    {
      const wmF = tacHistFitW(22, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      tacHistDrawModule(g, 'media', mx, my, wmF, T, Bs[0]);
    }
    const P1 = tacHistDrawPanelBg(g, P0, '🎙 聯訪處狀態');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 440, 280);
    {
      const wmF = tacHistFitW(16, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      tacHistDrawModule(g, 'morgue', mx, my, wmF, T, Bs[0]);
    }
    const P1 = tacHistDrawPanelBg(g, P0, '🕯 遺體暫置處');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 560, 330);
    {
      const wmF = tacHistFitW(14, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      tacHistDrawModule(g, 'air', mx, my, wmF, T, Bs[0]);
      const u71P = tacSecRaw(inc).find((u) => u.st === 'work' && u.code === '71');
      if (u71P && typeof tacVeh === 'function' && typeof tacVehDim === 'function') {
        const d = tacVehDim(u71P.code, TAC_HIST_PPM, 0, u71P);
        const vx = mx + wpx / 2 + Mm(2) + d[1] / 2;
        g.save();
        g.translate(vx, my);
        g.rotate(-Math.PI / 2);
        tacVeh(g, u71P, T, d[0], d[1], 0);
        g.restore();
        g.fillStyle = '#e2e8f0';
        g.font = '600 9.5px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'top';
        g.fillText(u71P.cs, vx, my + d[0] / 2 + 3);
      }
    }
    const P1 = tacHistDrawPanelBg(g, P0, '📦 氣瓶充填與輜重發貨');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    // 實體設施（真實比例）＋站務資訊面板（固定字級）
    const P0 = tacHistPanelRect(W, hdrH, botAreaY, 460, 300);
    {
      const wmF = tacHistFitW(12, VS),
        wpx = Mm(wmF),
        hpx = (wpx * 54) / 84;
      const [mx, my] = tacHistModPos(VS, P0, wpx, hpx);
      // 家屬等候帳篷（約 12 × 7.6 m）：服務桌、6 排折疊椅、陪伴志工；就座人數依實際等候家屬
      const F0 = HS.family || { waiting: 0 };
      const s0 = (wmF * TAC_HIST_PPM) / 84;
      g.save();
      g.translate(mx, my);
      g.scale(s0, s0);
      g.fillStyle = 'rgba(15,23,42,.35)';
      g.fillRect(-42, -27, 84, 54);
      if (typeof tacCanopy === 'function') tacCanopy(g, -40, -25, 80, 50, 'rgba(244,114,182,.14)', '#f472b6', 1);
      g.fillStyle = '#e2e8f0';
      g.fillRect(-14, -22, 28, 6);
      if (typeof tacStnMan === 'function') {
        tacStnMan(g, -7, -12, -Math.PI / 2, '#be185d', '#f8fafc', 'clip', T);
        tacStnMan(g, 7, -12, -Math.PI / 2, '#be185d', '#f8fafc', '', T);
      }
      let seat = 0;
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 10; c++) {
          const x = -33 + c * 7.4,
            y = -2 + r * 7;
          g.fillStyle = '#475569';
          g.fillRect(x - 2.2, y - 1.4, 4.4, 3.6);
          if (seat < Math.min(40, F0.waiting || 0) && typeof tacStnMan === 'function')
            tacStnMan(
              g,
              x,
              y,
              -Math.PI / 2,
              ['#334155', '#7c2d12', '#1e3a5f', '#365314'][(r + c) % 4],
              '#e0b48a',
              '',
              T,
            );
          seat++;
        }
      g.restore();
    }
    const P1 = tacHistDrawPanelBg(g, P0, '👪 家屬等候區（失聯名單與送醫查詢）');
    const ax = P1.x,
      ay = P1.y,
      aw = P1.w,
      ah = P1.h;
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
    if (vFam > 0) tacHistDrawVol2D(g, cx + 22, ay + 85, 'family', Math.PI / 2);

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
    const cx = VS.ax + VS.aw / 2,
      cy = VS.ay + VS.ah / 2;
    // 真實比例（以 UH-60M 黑鷹 D≈19.8 m 為設計機型）：FATO 30 m、TLOF 20 m、安全區 45 m、接地瞄準圈半徑 5 m
    const fato = Mm(30),
      safeA = Mm(45);
    const heli = HS.lz ? HS.lz.heli : { st: 'idle', p: 0 };
    const polOk = (sp.police || 0) >= tacHistSpacePolNeed(sp);

    g.save();
    tacHistDrawHelipad(g, cx, cy, ppm, polOk);

    // 實時風向袋（依戰區真實風向旋轉）
    const B0 = Bs[0];
    const wVec = B0 && typeof tacOWind === 'function' ? tacOWind(B0) : { d: [1, 0], nm: '微風' };
    const wx = Math.min(VS.ax + VS.aw - 30, cx + safeA / 2 + Mm(2)),
      wy = Math.max(VS.ay + 40, cy - safeA / 2);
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
      const lx = cx + Math.sign(Math.cos(la)) * (fato / 2);
      const ly = cy + Math.sign(Math.sin(la)) * (fato / 2);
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
    const fx = Math.max(VS.ax + 10, cx - Mm(25)),
      fy = cy + Mm(4);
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
      const appX = Mm(60),
        appY = Mm(40);
      const offX = heli.st === 'inbound' ? (1 - heli.p) * appX : heli.st === 'outbound' ? heli.p * appX : 0;
      const offY = heli.st === 'inbound' ? -(1 - heli.p) * appY : heli.st === 'outbound' ? -heli.p * appY : 0;
      const hx = cx + offX,
        hy = cy + offY;
      const hdg = heli.st === 'outbound' ? Math.atan2(-appY, appX) : Math.atan2(appY, -appX);
      // 下洗氣流圓環（旋翼直徑約 16.4 m，下洗影響半徑約 2D）
      g.strokeStyle = 'rgba(34,211,238,.28)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, hy, Mm(10 + ((T * 14) % 18)), 0, TAU);
      g.stroke();
      const alt = heli.st === 'landed' ? 0 : Math.min(1, Math.hypot(offX, offY) / Mm(50));
      tacHistDrawHeli(g, hx, hy, hdg, ppm, T, heli.st === 'landed' ? 0.7 : 1, alt);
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
      VS.ay + VS.ah - 18,
      VS.aw - 12,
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
  if (hit.t === 'hstn_co') {
    if (tacHistOpenStation(inc, hit.k)) tacUI();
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
