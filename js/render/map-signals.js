// 大地圖放大（每格 34 像素以上）時的幹道路口號誌俯視圖：
// 四個路口臂各一支轉角號誌桿＋懸臂，燈頭（紅黃綠橫式三燈）懸在該方向車道上方，
// 依 trafficSignalLamp 亮燈（綠燈最後 2.5 秒轉黃）；近距離另顯示停止線與倒數秒數。
// 停電區號誌全暗；V2X 緊急優先（EVP）啟動時燈頭旁亮青色優先燈。
// 比例：一格約 20 公尺（市區幹道路寬 0.78 格 ≈ 15.6 公尺，雙向四車道含標線）
const MAP_SIG_CELL_M = 20;
// 四個進入方向：行進向量（東向車從西臂進入路口）與所屬號誌軸
/** @type {[number, number, 'ew' | 'ns'][]} */
const MAP_SIG_APPROACH = [
  [1, 0, 'ew'],
  [-1, 0, 'ew'],
  [0, 1, 'ns'],
  [0, -1, 'ns'],
];
const MAP_SIG_LAMP = { red: '#ff3b30', yellow: '#ffc107', green: '#22e07a' };

function mapSignalsDraw(ctx, c, x0, x1, y0, y1) {
  if (c < 34 || typeof trafficSignalNodes !== 'function') return;
  const nodes = trafficSignalNodes();
  if (!nodes.length) return;
  const ppm = c / MAP_SIG_CELL_M;
  const near = c >= 70;
  ctx.save();
  for (let i = 0; i < nodes.length; i++) {
    const k = nodes[i];
    const x = (k / N) | 0,
      y = k % N;
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    const cx = (x + 0.5) * c,
      cy = (y + 0.5) * c;
    // 兩條路各自的半寬（依相鄰路段的道路等級）
    const hwOf = (dx, dy) => {
      const a = x + dx,
        b = y + dy;
      const kk = a >= 0 && b >= 0 && a < N && b < N ? K(a, b) : -1;
      return kk >= 0 && RD[kk] ? kk : -1;
    };
    const kE = hwOf(1, 0) >= 0 ? hwOf(1, 0) : hwOf(-1, 0),
      kS = hwOf(0, 1) >= 0 ? hwOf(0, 1) : hwOf(0, -1);
    const hwEW = ((kE >= 0 ? sty(kE) : sty(k)).w * c) / 2,
      hwNS = ((kS >= 0 ? sty(kS) : sty(k)).w * c) / 2;
    const lamps = { ew: trafficSignalLamp(k, 'ew'), ns: trafficSignalLamp(k, 'ns') };
    for (const [dx, dy, ax] of MAP_SIG_APPROACH) {
      // 路口臂存在才設號誌（進入方向的來源格必須是道路）
      if (hwOf(-dx, -dy) < 0) continue;
      const L = lamps[ax];
      const hwOwn = ax === 'ew' ? hwEW : hwNS, // 本向道路半寬
        hwX = ax === 'ew' ? hwNS : hwEW; // 交叉道路半寬
      // 右側通行：行進方向右手邊（畫面座標 y 向下）
      const rx = -dy,
        ry = dx;
      // 停止線退在斑馬線（距中心 0.36 格）外側
      const back = Math.max(hwX + 1.5 * ppm, c * 0.47);
      const sx = cx - dx * back,
        sy = cy - dy * back;
      if (near) {
        ctx.fillStyle = 'rgba(236,234,226,.78)';
        const lw = Math.max(1, 0.4 * ppm);
        const ax0 = sx + rx * 0.15 * ppm,
          ay0 = sy + ry * 0.15 * ppm,
          ax1 = sx + rx * (hwOwn - 0.3 * ppm),
          ay1 = sy + ry * (hwOwn - 0.3 * ppm);
        ctx.fillRect(
          Math.min(ax0, ax1) - (dx ? lw / 2 : 0),
          Math.min(ay0, ay1) - (dy ? lw / 2 : 0),
          Math.abs(ax1 - ax0) + (dx ? lw : 0),
          Math.abs(ay1 - ay0) + (dy ? lw : 0),
        );
      }
      // 號誌桿：立在進入側右前方人行道轉角，懸臂橫跨本向車道
      const pb = Math.max(hwX + 0.9 * ppm, c * 0.42);
      const px = cx - dx * pb + rx * (hwOwn + 1.1 * ppm),
        py = cy - dy * pb + ry * (hwOwn + 1.1 * ppm);
      const hx = cx - dx * pb + rx * hwOwn * 0.45,
        hy = cy - dy * pb + ry * hwOwn * 0.45;
      // 懸臂陰影＋桿身
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = Math.max(1, 0.25 * ppm);
      ctx.beginPath();
      ctx.moveTo(px + 0.6 * ppm, py + 0.6 * ppm);
      ctx.lineTo(hx + 0.6 * ppm, hy + 0.6 * ppm);
      ctx.stroke();
      ctx.strokeStyle = '#8a8f96';
      ctx.lineWidth = Math.max(1, 0.22 * ppm);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = '#6b7078';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, 0.28 * ppm), 0, TAU);
      ctx.fill();
      // 燈頭：1.2 × 0.42 公尺黑色燈箱，沿懸臂（垂直行進方向）擺放，燈面朝來車
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(Math.atan2(ry, rx));
      const bl = Math.max(4, 1.5 * ppm),
        bw = Math.max(1.6, 0.55 * ppm);
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(-bl / 2 + 0.4 * ppm, -bw / 2 + 0.4 * ppm, bl, bw);
      ctx.fillStyle = '#16181b';
      ctx.fillRect(-bl / 2, -bw / 2, bl, bw);
      // 三燈由外而內：紅、黃、綠（靠中央分隔一側為紅燈）
      const slots = [
        ['red', -bl / 3],
        ['yellow', 0],
        ['green', bl / 3],
      ];
      const st = L.s === 'evp' ? 'green' : L.s;
      for (const [col, ox] of slots) {
        const on = st === col;
        ctx.fillStyle = on ? MAP_SIG_LAMP[col] : 'rgba(70,70,70,.9)';
        ctx.beginPath();
        ctx.arc(ox, 0, Math.max(0.9, bw * 0.38), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      // 亮燈光暈（投在來車方向的路面上）
      const glowCol =
        L.s === 'outage' ? null : st === 'green' ? '34,224,122' : st === 'yellow' ? '255,193,7' : '255,59,48';
      if (glowCol) {
        const gx = hx - dx * 1.4 * ppm,
          gy = hy - dy * 1.4 * ppm,
          gr = Math.max(3, 2.2 * ppm);
        const gd = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        gd.addColorStop(0, 'rgba(' + glowCol + ',.42)');
        gd.addColorStop(1, 'rgba(' + glowCol + ',0)');
        ctx.fillStyle = gd;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, TAU);
        ctx.fill();
      }
      if (L.s === 'evp') {
        // V2X 緊急優先：燈頭旁青色優先燈閃爍
        if (((S.t * 4) | 0) % 2 === 0) {
          ctx.fillStyle = '#5eead4';
          ctx.beginPath();
          ctx.arc(hx + rx * 0.9 * ppm, hy + ry * 0.9 * ppm, Math.max(1, 0.22 * ppm), 0, TAU);
          ctx.fill();
        }
      }
      // 倒數計時器（桿上，紅綠燈秒數）
      if (near && (L.s === 'green' || L.s === 'red') && c >= 110) {
        const tx = px - dx * 0.9 * ppm,
          ty = py - dy * 0.9 * ppm;
        const sec = String(Math.ceil(L.left));
        ctx.font = '700 ' + Math.max(7, 0.75 * ppm) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(sec).width + 3;
        ctx.fillStyle = '#0b0b0c';
        ctx.fillRect(tx - tw / 2, ty - 0.5 * ppm, tw, ppm);
        ctx.fillStyle = L.s === 'green' ? '#4ade80' : '#f87171';
        ctx.fillText(sec, tx, ty + 0.03 * ppm);
      }
    }
    // 停電：路口中央交通錐提醒（號誌全暗，車輛須自行停等）
    if (lamps.ew.s === 'outage' && near) {
      ctx.fillStyle = '#f97316';
      for (const [ox, oy] of [
        [-1, -1],
        [1, 1],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox * 1.2 * ppm, cy + oy * 1.2 * ppm, Math.max(1, 0.35 * ppm), 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ===== 閃光號誌（鄉間與市區次要道路路口）=====
// 路口中央以鋼索懸吊四面單燈：幹道方向閃黃燈（減速慢行）、支道方向閃紅燈（停車再開）；
// 支道路面另畫停止線與「停」字。多數小路口不設號誌，由路況系統決定哪些路口設置。
function mapFlashDraw(ctx, c, x0, x1, y0, y1) {
  if (c < 20 || typeof trafficFlashNodes !== 'function') return;
  const nodes = trafficFlashNodes();
  if (!nodes.length) return;
  const ppm = c / MAP_SIG_CELL_M;
  const on = ((S.t * 1.6) | 0) % 2 === 0; // 約每秒閃一次
  const near = c >= 34;
  ctx.save();
  for (let i = 0; i < nodes.length; i++) {
    const k = nodes[i];
    const x = (k / N) | 0,
      y = k % N;
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    const main = trafficFlashMain(k);
    const cx = (x + 0.5) * c,
      cy = (y + 0.5) * c;
    if (!near) {
      // 中距離：路口一顆小閃燈
      if (on) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.4, c * 0.07), 0, TAU);
        ctx.fill();
      }
      continue;
    }
    const road = (a, b) => a >= 0 && b >= 0 && a < N && b < N && RD[K(a, b)];
    const hw = (sty(k).w * c) / 2;
    // 支道停止線與「停」字
    for (const [dx, dy, ax] of MAP_SIG_APPROACH) {
      if (ax === main || !road(x - dx, y - dy)) continue;
      const rx = -dy,
        ry = dx;
      const back = Math.max(hw + 1 * ppm, c * 0.4);
      const sx = cx - dx * back,
        sy = cy - dy * back;
      ctx.fillStyle = 'rgba(236,234,226,.78)';
      const lw = Math.max(1, 0.4 * ppm);
      const a0x = sx + rx * 0.1 * ppm,
        a0y = sy + ry * 0.1 * ppm,
        a1x = sx + rx * (hw - 0.3 * ppm),
        a1y = sy + ry * (hw - 0.3 * ppm);
      ctx.fillRect(
        Math.min(a0x, a1x) - (dx ? lw / 2 : 0),
        Math.min(a0y, a1y) - (dy ? lw / 2 : 0),
        Math.abs(a1x - a0x) + (dx ? lw : 0),
        Math.abs(a1y - a0y) + (dy ? lw : 0),
      );
      if (c >= 60) {
        const tx = sx - dx * 2.2 * ppm + rx * hw * 0.5,
          ty = sy - dy * 2.2 * ppm + ry * hw * 0.5;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2); // 字頭朝路口，來車讀得到
        ctx.fillStyle = 'rgba(236,234,226,.7)';
        ctx.font = '700 ' + Math.max(7, 1.6 * ppm) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('停', 0, 0);
        ctx.restore();
      }
    }
    // 懸吊鋼索（對角兩支桿）
    const cr = hw + 1 * ppm;
    ctx.strokeStyle = 'rgba(30,30,30,.7)';
    ctx.lineWidth = Math.max(0.6, 0.08 * ppm);
    ctx.beginPath();
    ctx.moveTo(cx - cr, cy - cr);
    ctx.lineTo(cx + cr, cy + cr);
    ctx.stroke();
    ctx.fillStyle = '#6b7078';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + s * cr, cy + s * cr, Math.max(1.1, 0.25 * ppm), 0, TAU);
      ctx.fill();
    }
    // 四面燈箱與各方向單燈
    const bs = Math.max(3, 0.8 * ppm);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(cx - bs / 2 + 0.4 * ppm, cy - bs / 2 + 0.4 * ppm, bs, bs);
    ctx.fillStyle = '#16181b';
    ctx.fillRect(cx - bs / 2, cy - bs / 2, bs, bs);
    for (const [dx, dy, ax] of MAP_SIG_APPROACH) {
      if (!road(x - dx, y - dy)) continue;
      const yel = ax === main;
      const col = yel ? '#facc15' : '#ff3b30';
      const lx = cx - (dx * bs) / 2,
        ly = cy - (dy * bs) / 2;
      ctx.fillStyle = on ? col : 'rgba(70,70,70,.9)';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(0.9, bs * 0.24), 0, TAU);
      ctx.fill();
      if (on) {
        const gx = cx - dx * 1.8 * ppm,
          gy = cy - dy * 1.8 * ppm,
          gr = Math.max(3, 1.8 * ppm);
        const gd = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        gd.addColorStop(0, yel ? 'rgba(250,204,21,.34)' : 'rgba(255,59,48,.34)');
        gd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gd;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
