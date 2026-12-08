// 戰略地圖消防栓：分地上式與地下式（依位置決定，不存檔、不影響模擬）
// - 地下式：市區幹道常見，鑄鐵圓蓋埋在車道邊，周圍黃色「消防栓」標線框與紅色禁停線
// - 地上式：郊區、工業區、鄉間常見，人行道邊的紅色立式栓體，兩側出水口
// 遠看是小圓點（地上式實心、地下式空心環）；每格 34 像素以上畫俯視細節，位置靠路緣
const MAP_HYD_CELL_M = 20;

// 位置雜湊（0～1），只用格座標，與模擬亂數無關
function mapHydHash(x, y, s) {
  let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// 'u'：地下式；'a'：地上式
function mapHydType(x, y) {
  const k = K(x, y);
  if (TR[k] === 7) return mapHydHash(x, y, 1) < 0.25 ? 'u' : 'a'; // 工業區多地上式
  if (inCity(x, y)) return mapHydHash(x, y, 1) < 0.75 ? 'u' : 'a';
  return mapHydHash(x, y, 1) < 0.3 ? 'u' : 'a';
}
// 消防栓所在路段：路寬方向與擺放的路緣側（回傳路中心到路緣的偏移向量，單位：格）
function mapHydCurb(x, y) {
  const k = K(x, y);
  if (!RD[k]) return null;
  const road = (a, b) => a >= 0 && b >= 0 && a < N && b < N && RD[K(a, b)];
  const ew = road(x - 1, y) || road(x + 1, y),
    ns = road(x, y - 1) || road(x, y + 1);
  const hw = sty(k).w / 2;
  const side = mapHydHash(x, y, 2) < 0.5 ? -1 : 1;
  const along = (mapHydHash(x, y, 3) - 0.5) * 0.5; // 沿路方向錯開，不都在格中央
  // 東西向道路：栓在南北兩側路緣；南北向（或路口）則在東西兩側
  if (ew && !ns) return { nx: 0, ny: side, ax: 1, ay: 0, hw, along };
  return { nx: side, ny: 0, ax: 0, ay: 1, hw, along };
}

// 消防栓俯視幾何（像素，相對於所在格左上角）：栓體中心、朝向、繪製比例與可接水帶的出水口
// 地上式：兩側 65 mm 出水口（沿路方向）；地下式：鑄鐵蓋下的栓口（蓋中心）
function mapHydGeom(x, y, c) {
  const ty = mapHydType(x, y);
  const ppm = c / MAP_HYD_CELL_M;
  const ex = Math.max(1, Math.min(2.4, 60 / c)) * 1.6; // 實物太小，放大倍數隨縮放遞減
  const s = ppm * ex; // 繪製用每公尺像素
  const cb = mapHydCurb(x, y);
  let ox = c / 2,
    oy = c / 2,
    ang = 0,
    curb = null;
  if (cb) {
    ox += cb.ax * cb.along * c;
    oy += cb.ay * cb.along * c;
    ang = Math.atan2(cb.ay, cb.ax); // 沿路方向
    curb = [ox + cb.nx * cb.hw * c, oy + cb.ny * cb.hw * c];
    // 地上式：人行道上，距路緣約 0.6 公尺；地下式：車道邊，距路緣約 1 公尺
    const off = ty === 'a' ? cb.hw * c + 0.6 * ppm + 0.45 * s : cb.hw * c - 1.5 * ppm;
    ox += cb.nx * off;
    oy += cb.ny * off;
  }
  const ca = Math.cos(ang),
    sa = Math.sin(ang);
  let outs;
  if (ty === 'a') {
    const d = Math.max(1.8, 0.4 * s) * 1.95;
    outs = [
      [ox + ca * d, oy + sa * d],
      [ox - ca * d, oy - sa * d],
    ];
  } else {
    const d = -Math.max(5, 1.8 * s) * 0.18;
    outs = [[ox + ca * d, oy + sa * d]];
  }
  return { ty, cb, ox, oy, ang, s, ppm, curb, outs };
}
// 畫一支消防栓（位置以 mapHydGeom 算好的像素座標，bx、by 為所在格左上角）
function mapHydDrawAt(ctx, G, bx, by) {
  if (G.curb) mapHydCurbLine(ctx, bx + G.curb[0], by + G.curb[1], G.cb, G.ppm, G.ty === 'a' ? '#dc2626' : '#facc15');
  if (G.ty === 'a') mapHydAbove(ctx, bx + G.ox, by + G.oy, G.s, G.ang);
  else mapHydUnder(ctx, bx + G.ox, by + G.oy, G.s, G.ang);
}

function mapHydrantsDraw(ctx, c, m, x0, x1, y0, y1) {
  const detail = c >= 34;
  ctx.save();
  for (const h of S.hyd) {
    const x = h[0],
      y = h[1];
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    if (!detail) {
      const ty = mapHydType(x, y),
        cx = (x + 0.5) * c,
        cy = (y + 0.5) * c;
      const r = Math.max(1.2, m * 0.11);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      if (ty === 'a') {
        ctx.fillStyle = C.hyd;
        ctx.fill();
      } else {
        ctx.strokeStyle = C.hyd;
        ctx.lineWidth = Math.max(1, r * 0.55);
        ctx.stroke();
      }
      continue;
    }
    // 不在道路上（訓練中心、場站內）時 mapHydGeom 回傳格中央
    mapHydDrawAt(ctx, mapHydGeom(x, y, c), x * c, y * c);
  }
  ctx.restore();
}
// 路緣禁停標線：沿路緣前後各 5 公尺
function mapHydCurbLine(ctx, px, py, cb, ppm, col) {
  const L = 5 * ppm,
    w = Math.max(1, 0.25 * ppm);
  ctx.fillStyle = col;
  if (cb.ax) ctx.fillRect(px - L, py - w / 2, L * 2, w);
  else ctx.fillRect(px - w / 2, py - L, w, L * 2);
}
// 地上式：紅色立式栓體（Ø0.35 m）、圓頂蓋、左右兩個 65 mm 出水口（沿路方向）與栓帽
function mapHydAbove(ctx, x, y, s, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const r = Math.max(1.8, 0.4 * s); // 實物 Ø0.35 m，放大以便辨識
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.arc(r * 0.35, r * 0.35, r * 1.05, 0, TAU);
  ctx.fill();
  // 出水口
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-r * 1.75, -r * 0.32, r * 3.5, r * 0.64);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(-r * 1.95, -r * 0.36, r * 0.32, r * 0.72);
  ctx.fillRect(r * 1.63, -r * 0.36, r * 0.32, r * 0.72);
  // 栓體與頂蓋
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  const gd = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r * 0.8);
  gd.addColorStop(0, '#fca5a5');
  gd.addColorStop(1, '#b91c1c');
  ctx.fillStyle = gd;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0, TAU);
  ctx.fill();
  // 頂部五角操作帽
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.26, Math.sin(a) * r * 0.26);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
// 地下式：黃色標線框（約 1.6 × 1.0 m，框內「消防栓」字樣）＋鑄鐵圓蓋（Ø0.6 m，格紋）
function mapHydUnder(ctx, x, y, s, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const bw = Math.max(5, 1.8 * s),
    bh = Math.max(3.4, 1.1 * s);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(1, 0.12 * s);
  ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
  const r = Math.max(1.5, 0.3 * s);
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.arc(-bw * 0.18, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = Math.max(0.6, r * 0.14);
  ctx.beginPath();
  ctx.arc(-bw * 0.18, 0, r * 0.82, 0, TAU);
  ctx.stroke();
  // 蓋面格紋
  ctx.save();
  ctx.beginPath();
  ctx.arc(-bw * 0.18, 0, r * 0.72, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(161,161,170,.6)';
  ctx.lineWidth = Math.max(0.4, r * 0.08);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-bw * 0.18 + i * r * 0.28, -r);
    ctx.lineTo(-bw * 0.18 + i * r * 0.28, r);
    ctx.stroke();
  }
  ctx.restore();
  // 字樣（夠大才寫）
  if (bh >= 9) {
    ctx.fillStyle = '#facc15';
    ctx.font = '700 ' + Math.max(6, bh * 0.36) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(bw * 0.2, 0);
    ctx.rotate(-ang); // 字樣保持正向
    ctx.fillText('栓', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
