// 局本部各局處即時同步室內俯視圖（秘書室、會計室、戰情室、民力、救護、搶救、災管、預防、督察）
'use strict';

// 通用辦公室地板、外牆、北側螢幕牆與底部狀態列
function hqDeptShell(g, W, H, opt) {
  const { accent, wallTitle, wallSub, wallColor, leftTxt, rightTxt, rightColor, alertTint } = opt;
  g.fillStyle = '#10141a';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.032)';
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
  if (alertTint) {
    g.fillStyle = alertTint;
    g.fillRect(4, 4, W - 8, H - 8);
  }
  g.strokeStyle = accent;
  g.globalAlpha = 0.36;
  g.lineWidth = 1.8;
  g.strokeRect(4, 4, W - 8, H - 8);
  g.globalAlpha = 1;

  // 北側局處態勢牆
  const wx = 12,
    wy = 9,
    ww = W - 24,
    wh = 28;
  g.fillStyle = '#0a0f17';
  g.strokeStyle = wallColor || accent;
  g.lineWidth = 1.25;
  scRR(g, wx, wy, ww, wh, 4);
  g.fill();
  g.stroke();
  g.font = '600 9.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#eceae3';
  g.fillText(wallTitle, wx + 8, wy + 10);
  g.font = '500 8.5px ' + FONT;
  g.fillStyle = wallColor || accent;
  g.fillText(wallSub, wx + 8, wy + 20.5);

  // 底部同步狀態列
  g.fillStyle = 'rgba(12,15,20,.9)';
  g.fillRect(5, H - 20, W - 10, 15);
  g.font = '500 9px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#9d9a92';
  g.fillText(leftTxt, 11, H - 12.5);
  g.textAlign = 'right';
  g.fillStyle = rightColor || '#5dcaa5';
  g.fillText(rightTxt, W - 11, H - 12.5);
}

// 繪製單一局處俯視辦公人員（支援任意朝向 ang 與制服配色）
function hqDrawStaff(g, x, y, opt) {
  const {
    ang = 0,
    sleeve = '#244166',
    trim = '#7db3e8',
    t = 0,
    idx = 0,
    busy = true,
    badge = '',
    chair = true,
    pose = 'type',
    hair = '#242220',
  } = opt;
  const sway = Math.sin(t * (busy ? 3.2 : 1.2) + idx * 1.9) * (busy ? 0.07 : 0.025);
  const armL = busy ? Math.sin(t * 9.5 + idx * 2.1) * 1.6 : 0;
  const armR = busy ? Math.cos(t * 9.5 + idx * 2.1) * 1.6 : 0;
  // 手的位置：type 打字／stand 垂手／point 單手指向前方／cpr 雙手按壓／hold 雙手持物／phone 單手持話筒
  const cb = Math.abs(Math.sin(t * 10.5 + idx)) * 1.8;
  const HP = {
    type: [-5, -9.5 + armL, 5, -9.5 + armR],
    stand: [-8.2, 1.5, 8.2, 1.5],
    point: [-8.2, 1.5, 6, -15 + Math.sin(t * 2 + idx) * 1.2],
    cpr: [-1.8, -9.5 + cb, 1.8, -9.5 + cb],
    hold: [-4.2, -8.5, 4.2, -8.5],
    phone: [-8.2, 1.5, 3.2, -3.5],
  }[pose] || [-5, -9.5 + armL, 5, -9.5 + armR];
  g.save();
  g.translate(x, y);
  g.rotate(ang + sway);
  if (chair) {
    g.fillStyle = '#232933';
    g.strokeStyle = '#485466';
    g.lineWidth = 0.9;
    scRR(g, -9.5, 3.5, 19, 6, 2.5);
    g.fill();
    g.stroke();
  }
  g.strokeStyle = sleeve;
  g.lineWidth = 3.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-7, -1);
  g.lineTo(HP[0], HP[1]);
  g.moveTo(7, -1);
  g.lineTo(HP[2], HP[3]);
  g.stroke();
  g.fillStyle = '#e8c4a2';
  g.beginPath();
  g.arc(HP[0], HP[1] - 0.5, 1.8, 0, TAU);
  g.moveTo(HP[2] + 1.8, HP[3] - 0.5);
  g.arc(HP[2], HP[3] - 0.5, 1.8, 0, TAU);
  g.fill();
  g.fillStyle = sleeve;
  scRR(g, -9, -4.5, 18, 8.8, 4.4);
  g.fill();
  g.strokeStyle = trim;
  g.lineWidth = 1;
  g.stroke();
  if (badge === 'gold') {
    g.fillStyle = '#f3c43b';
    g.fillRect(-8, -2, 2.6, 4);
    g.fillRect(5.4, -2, 2.6, 4);
  } else if (badge === 'med') {
    g.fillStyle = '#ecfdf5';
    g.fillRect(4.3, -1.2, 2.8, 0.9);
    g.fillRect(5.2, -2.1, 0.9, 2.8);
  }
  g.fillStyle = hair;
  g.beginPath();
  g.arc(0, -1.2, 4.6, 0, TAU);
  g.fill();
  g.fillStyle = '#e5c09e';
  g.beginPath();
  g.arc(0, -4, 2.8, Math.PI * 0.15, Math.PI * 0.85, true);
  g.fill();
  g.restore();
}

// 繪製標準辦公桌（含螢幕、文件與入座人員）
function hqDrawDesk(g, x, y, w, h, opt) {
  const {
    accent = '#7db3e8',
    label = '',
    t = 0,
    idx = 0,
    busy = true,
    sleeve,
    badge,
    papers = false,
    facing = 'N',
  } = opt;
  g.fillStyle = '#222a34';
  g.strokeStyle = accent;
  g.lineWidth = 1.1;
  scRR(g, x - w / 2, y - h / 2, w, h, 3.5);
  g.fill();
  g.stroke();
  // 螢幕與桌面微光
  const mw = Math.min(20, w * 0.44),
    mh = 4;
  const my = facing === 'N' ? y - h / 2 + 3 : y + h / 2 - 7;
  g.fillStyle = '#0c1017';
  g.fillRect(x - mw / 2, my, mw, mh);
  const pulse = 0.65 + 0.3 * Math.sin(t * 3.4 + idx * 1.3);
  g.fillStyle = accent;
  g.globalAlpha = pulse;
  g.fillRect(x - mw / 2 + 1, my + 1, mw - 2, mh - 2);
  g.globalAlpha = 0.12;
  g.fillRect(x - mw / 2 - 2, facing === 'N' ? my + mh : my - 5, mw + 4, 5);
  g.globalAlpha = 1;
  if (papers) {
    g.fillStyle = '#e2e8f0';
    g.fillRect(x + w * 0.22, y - 3, 7, 5);
    g.fillStyle = '#cbd5e1';
    g.fillRect(x + w * 0.25, y - 1, 6, 4);
  }
  const py = facing === 'N' ? y + h / 2 + 9 : y - h / 2 - 9;
  hqDrawStaff(g, x, py, {
    ang: facing === 'N' ? 0 : Math.PI,
    sleeve: sleeve || '#233f63',
    trim: accent,
    t,
    idx,
    busy,
    badge,
  });
  if (label) {
    g.font = '600 8.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.fillStyle = 'rgba(203,213,225,.82)';
    g.fillText(label, x, facing === 'N' ? y + h / 2 + 19 : y + h / 2 + 4);
  }
}

// ===== 室內道具小工具（各局處共用） =====
function hqTxt(g, s, x, y, col, sz, al) {
  g.font = '600 ' + (sz || 7.5) + 'px ' + FONT;
  g.textAlign = al || 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col || 'rgba(203,213,225,.82)';
  g.fillText(s, x, y);
}
function hqBox(g, x, y, w, h, fill, stroke, r) {
  g.fillStyle = fill;
  scRR(g, x, y, w, h, r === undefined ? 2 : r);
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }
}
// 紙箱（俯視：封箱膠帶十字）
function hqCrate(g, x, y, s, col) {
  hqBox(g, x - s / 2, y - s / 2, s, s, col || '#a16207', 'rgba(0,0,0,.4)', 1);
  g.fillStyle = 'rgba(254,243,199,.55)';
  g.fillRect(x - s / 2, y - 0.8, s, 1.6);
}
// 對話泡泡（上下浮動；ch 為符號）
function hqBubble(g, x, y, t, col, ch, idx) {
  const by = y - 3 + Math.sin(t * 4 + (idx || 0) * 1.7) * 1.5;
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, by, 5.2, 0, TAU);
  g.moveTo(x - 2, by + 4);
  g.lineTo(x - 4, by + 8);
  g.lineTo(x + 1, by + 4.5);
  g.fill();
  hqTxt(g, ch, x, by + 0.3, '#0b0f15', 7.5);
}
// 電話響鈴弧線
function hqRing(g, x, y, t, col) {
  for (let k = 0; k < 2; k++) {
    const r = 4 + ((t * 1.6 + k * 0.5) % 1) * 7,
      a = 1 - ((t * 1.6 + k * 0.5) % 1);
    g.strokeStyle = col;
    g.globalAlpha = a;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x, y, r, -0.9, 0.9);
    g.moveTo(x - r * Math.cos(0.9), y - r * Math.sin(0.9));
    g.arc(x, y, r, Math.PI + 0.9, Math.PI - 0.9, true);
    g.stroke();
  }
  g.globalAlpha = 1;
}
// 相機閃光
function hqFlash(g, x, y, t, per) {
  const k = (t % (per || 2.4)) / (per || 2.4);
  if (k > 0.12) return;
  const a = 1 - k / 0.12,
    rg = g.createRadialGradient(x, y, 0, x, y, 26);
  rg.addColorStop(0, 'rgba(255,255,255,' + (0.85 * a).toFixed(2) + ')');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(x, y, 26, 0, TAU);
  g.fill();
}
// 民眾／來賓（便服、不同髮色；站立無椅）
const HQ_CIV = ['#4b5563', '#7c2d12', '#365314', '#3f3f46', '#831843', '#1e3a8a'],
  HQ_HAIR = ['#1c1917', '#57534e', '#44403c', '#a8a29e'];
function hqGuest(g, x, y, ang, t, i, pose) {
  hqDrawStaff(g, x, y, {
    ang,
    sleeve: HQ_CIV[i % HQ_CIV.length],
    trim: 'rgba(255,255,255,.25)',
    hair: HQ_HAIR[i % HQ_HAIR.length],
    t,
    idx: i,
    busy: false,
    chair: false,
    pose: pose || 'stand',
  });
}
// 局處地面分區（防滑地墊、水泥地等）
function hqZone(g, x, y, w, h, fill, edge, lab, labCol) {
  hqBox(g, x, y, w, h, fill, edge, 4);
  if (lab) hqTxt(g, lab, x + w / 2, y + 7, labCol || edge, 7.5);
}
// 案類配色
function hqClsCol(cls) {
  return cls === '火警' ? '#ef4444' : cls === '救護' ? '#38bdf8' : cls === '救助' ? '#f59e0b' : '#94a3b8';
}

// 1) 執勤戰情室（stats）：案件影像牆＋GIS 熱區沙盤＋AAR 覆盤區
function drawDeptStats(g, W, H, t) {
  const st =
    typeof statsEnsure === 'function'
      ? statsEnsure()
      : { tot: { ok: 0, fail: 0, arrN: 0, arrSum: 0 }, heat: [], hist: [] };
  const T = st.tot || { ok: 0, fail: 0, arrN: 0, arrSum: 0 };
  const total = T.ok + T.fail;
  const rate = total ? Math.round((T.ok / total) * 100) : 100;
  const avgArr = T.arrN ? Math.round(T.arrSum / T.arrN) : 0;
  const heatOn = typeof mapHeatOn !== 'undefined' && mapHeatOn;
  const nInc = S.inc.length,
    histN = st.hist ? st.hist.length : 0,
    surge = nInc >= 3,
    debrief = !nInc && histN > 0;
  hqDeptShell(g, W, H, {
    accent: surge ? '#ef4444' : heatOn ? '#f97316' : '#7db3e8',
    wallTitle: '執勤戰情分析室 · GIS 決策牆',
    wallSub: '累計 ' + total + ' 案 · 結案率 ' + rate + '% · 平均到場 ' + (avgArr ? avgArr + 's' : '—'),
    wallColor: heatOn ? '#fb923c' : '#7db3e8',
    leftTxt: '在席：戰情官 1 · 分析師 ' + (surge ? 3 : 2) + ' · AAR ' + histN + ' 筆',
    rightTxt: surge
      ? '多案併發 ' + nInc + ' 件 · 全員進駐'
      : debrief
        ? 'AAR 覆盤進行中'
        : heatOn
          ? '熱區圖層 啟用中'
          : '熱區圖層 待命',
    rightColor: surge ? '#f87171' : heatOn ? '#fb923c' : debrief ? '#7db3e8' : '#9d9a92',
  });

  // 北牆下方：進行中案件影像牆（一格一案，依案類著色；3 分鐘內新案閃框）
  const vx0 = 14,
    vy = 43,
    vw = Math.min(W * 0.58, 210),
    tw0 = vw / 6;
  hqBox(g, vx0 - 2, vy - 2, vw + 4, 19, '#05080c', null, 2);
  for (let i = 0; i < 6; i++) {
    const it = S.inc[i],
      x = vx0 + i * tw0 + 1;
    if (!it) {
      hqBox(g, x, vy, tw0 - 2, 15, '#0d141d', 'rgba(255,255,255,.05)', 1.5);
      continue;
    }
    const kd = KIND[it.k],
      col = hqClsCol(kd ? kd.cls : ''),
      fresh = S.t - (it.t0 || 0) < 180 && Math.sin(t * 8) > 0;
    hqBox(g, x, vy, tw0 - 2, 15, '#0d141d', fresh ? '#fde68a' : col, 1.5);
    g.globalAlpha = 0.28 + 0.12 * Math.sin(t * 3 + i);
    g.fillStyle = col;
    g.fillRect(x + 1, vy + 1, tw0 - 4, 13);
    g.globalAlpha = 1;
    // 影像內容：火焰／十字／三角
    const cx = x + (tw0 - 2) / 2,
      cy = vy + 7.5;
    g.fillStyle = col;
    if (kd && kd.cls === '火警') {
      const f = 1 + 0.18 * Math.sin(t * 11 + i);
      g.beginPath();
      g.moveTo(cx, cy - 5 * f);
      g.quadraticCurveTo(cx + 4, cy, cx, cy + 4);
      g.quadraticCurveTo(cx - 4, cy, cx, cy - 5 * f);
      g.fill();
    } else if (kd && kd.cls === '救護') {
      g.fillRect(cx - 1.2, cy - 4, 2.4, 8);
      g.fillRect(cx - 4, cy - 1.2, 8, 2.4);
    } else {
      g.beginPath();
      g.moveTo(cx, cy - 4.5);
      g.lineTo(cx + 4.5, cy + 3.5);
      g.lineTo(cx - 4.5, cy + 3.5);
      g.fill();
    }
  }

  // 中央發光 GIS 熱區沙盤桌
  const tx = W * 0.34,
    ty = 113,
    tw = Math.min(132, W * 0.4),
    th = 56;
  g.fillStyle = '#121c27';
  g.strokeStyle = heatOn ? '#f97316' : 'rgba(125,179,232,.55)';
  g.lineWidth = heatOn ? 1.8 : 1.2;
  scRR(g, tx - tw / 2, ty - th / 2, tw, th, 6);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(125,179,232,.14)';
  g.lineWidth = 0.7;
  for (let gx = tx - tw / 2 + 16; gx < tx + tw / 2; gx += 16) {
    g.beginPath();
    g.moveTo(gx, ty - th / 2 + 4);
    g.lineTo(gx, ty + th / 2 - 4);
    g.stroke();
  }
  const gridN = typeof N === 'number' && N > 0 ? N : 80;
  const buckets = new Map();
  if (Array.isArray(st.heat)) {
    for (const p of st.heat) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const bx = Math.floor(p.x / 3);
      const by = Math.floor(p.y / 3);
      const bk = bx + ',' + by;
      const cur = buckets.get(bk);
      if (cur) cur.n++;
      else buckets.set(bk, { bx, by, n: 1 });
    }
  } else if (st.heat && typeof st.heat === 'object') {
    for (const k of Object.keys(st.heat)) {
      const [bx, by] = k.split(',').map(Number);
      const n = Number(st.heat[k]);
      if (Number.isFinite(bx) && Number.isFinite(by) && Number.isFinite(n) && n > 0) {
        buckets.set(k, { bx, by, n });
      }
    }
  }
  let maxH = 1;
  for (const b of buckets.values()) if (b.n > maxH) maxH = b.n;
  for (const b of buckets.values()) {
    const px = tx - tw / 2 + 8 + (Math.max(0, Math.min(gridN, b.bx * 3)) / gridN) * (tw - 16);
    const py = ty - th / 2 + 8 + (Math.max(0, Math.min(gridN, b.by * 3)) / gridN) * (th - 16);
    const r = 3 + (b.n / maxH) * 6.5;
    if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(r) || r <= 0.5) continue;
    const rg = g.createRadialGradient(px, py, 0.5, px, py, r);
    rg.addColorStop(0, heatOn ? 'rgba(249,115,22,.85)' : 'rgba(233,161,59,.7)');
    rg.addColorStop(1, 'rgba(249,115,22,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(px, py, r, 0, TAU);
    g.fill();
  }
  // 進行中案件：沙盤上的脈動標記
  for (const it of S.inc.slice(0, 8)) {
    const ix = it.x,
      iy = it.y;
    if (!Number.isFinite(ix) || !Number.isFinite(iy)) continue;
    const px = tx - tw / 2 + 8 + (ix / gridN) * (tw - 16),
      py = ty - th / 2 + 8 + (iy / gridN) * (th - 16),
      k = (t * 1.2 + ix * 0.1) % 1;
    g.strokeStyle = hqClsCol(KIND[it.k] ? KIND[it.k].cls : '');
    g.globalAlpha = 1 - k;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(px, py, 2 + k * 7, 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
  }
  const sy = ty - th / 2 + 6 + ((t * 22) % (th - 12));
  g.strokeStyle = heatOn ? 'rgba(251,146,60,.45)' : 'rgba(125,179,232,.35)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(tx - tw / 2 + 4, sy);
  g.lineTo(tx + tw / 2 - 4, sy);
  g.stroke();
  hqDrawStaff(g, tx - 26, ty - th / 2 - 9, { ang: Math.PI, sleeve: '#1f3654', trim: '#7db3e8', t, idx: 1, busy: true });
  hqDrawStaff(g, tx + 24, ty + th / 2 + 9, {
    sleeve: '#1f3654',
    trim: '#f59e0b',
    t,
    idx: 2,
    busy: true,
    badge: 'gold',
  });
  // 多案併發：第三名分析師站到影像牆前指揮
  if (surge)
    hqDrawStaff(g, vx0 + vw * (0.5 + 0.3 * Math.sin(t * 0.6)), vy + 26, {
      sleeve: '#1f3654',
      trim: '#f87171',
      t,
      idx: 3,
      chair: false,
      pose: 'point',
    });

  // 右側 AAR 覆盤區：投影幕＋座椅；無案件且有紀錄時開覆盤會
  const ax = W * 0.79,
    sw = Math.min(70, W * 0.24);
  hqBox(g, ax - sw / 2, 44, sw, 5, '#e5e7eb', null, 1);
  g.fillStyle = debrief ? 'rgba(125,179,232,.16)' : 'rgba(255,255,255,.03)';
  g.beginPath();
  g.moveTo(ax - sw / 2, 49);
  g.lineTo(ax + sw / 2, 49);
  g.lineTo(ax + sw / 2 - 6, 92);
  g.lineTo(ax - sw / 2 + 6, 92);
  g.fill();
  if (debrief) {
    // 投影中的時間軸長條
    for (let i = 0; i < 5; i++) {
      const w = (sw - 20) * (0.3 + 0.6 * Math.abs(Math.sin(i * 1.7 + Math.floor(t / 3))));
      g.fillStyle = i % 2 ? '#7db3e8' : '#5dcaa5';
      g.globalAlpha = 0.55;
      g.fillRect(ax - sw / 2 + 10, 56 + i * 6, w, 3);
    }
    g.globalAlpha = 1;
    hqDrawStaff(g, ax - sw / 2 - 4, 72, {
      ang: Math.PI / 2,
      sleeve: '#1f3654',
      trim: '#f59e0b',
      t,
      idx: 4,
      chair: false,
      pose: 'point',
      badge: 'gold',
    });
  }
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const cx = ax - 22 + c * 22,
        cy = 118 + r * 26,
        seated = debrief && (r * 3 + c) % 2 === 0;
      if (seated) hqDrawStaff(g, cx, cy, { sleeve: '#25384f', trim: '#7db3e8', t, idx: 5 + c + r, busy: false });
      else hqBox(g, cx - 7, cy + 3, 14, 6, '#232933', '#485466', 2.5);
    }
  hqTxt(g, debrief ? 'AAR 覆盤會' : 'AAR 覆盤區', ax, 165, debrief ? '#9ecbf2' : 'rgba(157,154,146,.6)');
}

// 2) 秘書室（sec）：接待大廳＋捐贈點收區＋密集檔案庫
function drawDeptSec(g, W, H, t) {
  const dons = S.donations || [];
  const done = S.donDone || [];
  const donCh = typeof econDonChance === 'function' ? Math.round(econDonChance(S.rep) * 100) : 0;
  const hasSave = typeof saveRead === 'function' && !!saveRead();
  const nd = dons.length;
  hqDeptShell(g, W, H, {
    accent: nd ? '#e9a13b' : '#7db3e8',
    wallTitle: '秘書室 · 捐贈辦理與檔案管制',
    wallSub: '日捐贈觸發率 ' + donCh + '% · 已受理捐贈 ' + done.length + ' 案',
    wallColor: nd ? '#f59e0b' : '#9ecbf2',
    leftTxt: '在席：主任秘書 1 · 行政承辦 2' + (nd ? ' · 來賓 ' + Math.min(3, nd) + ' 位' : ''),
    rightTxt: nd ? '捐贈點交中 · 待審 ' + nd + ' 件' : '捐贈公文全數辦結',
    rightColor: nd ? '#f59e0b' : '#5dcaa5',
  });
  // 北牆：捐贈芳名榮譽牌
  for (let i = 0; i < 8; i++) {
    const filled = i < done.length;
    hqBox(
      g,
      14 + i * 22,
      42,
      18,
      8,
      filled ? 'rgba(245,158,11,.35)' : 'rgba(255,255,255,.05)',
      filled ? '#f59e0b' : 'rgba(255,255,255,.1)',
      2,
    );
  }
  // 南側大門與迎賓地墊
  const dx0 = 26;
  g.fillStyle = '#10141a';
  g.fillRect(dx0, H - 26, 44, 6);
  hqBox(g, dx0 + 4, H - 38, 36, 10, '#3f1d1d', 'rgba(248,113,113,.35)', 2);
  // 接待櫃台（L 型）＋接待員
  hqBox(g, 14, 106, 78, 11, '#3b2f25', '#a8805a', 3);
  hqBox(g, 82, 80, 10, 37, '#3b2f25', '#a8805a', 3);
  hqDrawStaff(g, 50, 96, { ang: Math.PI, sleeve: '#2b3d54', trim: '#e9a13b', t, idx: 1, busy: !!nd });
  hqTxt(g, '接待櫃台', 46, 72, 'rgba(203,213,225,.7)');
  if (nd) hqGuest(g, 44, 128, 0, t, 0, 'hold'); // 櫃台前辦理登記的來賓

  // 中央捐贈點收區：棧板、紙箱、大型捐贈支票板與拍照
  const cx0 = W * 0.31,
    cw = W * 0.37;
  g.setLineDash([3, 3]);
  g.strokeStyle = nd ? 'rgba(245,158,11,.55)' : 'rgba(255,255,255,.12)';
  g.lineWidth = 1;
  g.strokeRect(cx0, 58, cw, 108);
  g.setLineDash([]);
  if (!nd) hqTxt(g, '捐贈點收區 · 空置', cx0 + cw / 2, 112, 'rgba(157,154,146,.5)');
  else {
    hqTxt(g, '捐贈點交儀式', cx0 + cw / 2, 64, '#fbbf24');
    // 支票板（畫架）
    const bx = cx0 + cw / 2;
    hqBox(g, bx - 28, 72, 56, 16, '#fef3c7', '#d97706', 2);
    hqTxt(g, '捐 贈', bx, 80, '#92400e', 8);
    // 棧板與紙箱（依待辦件數）
    for (let i = 0; i < Math.min(3, nd); i++) {
      const px = cx0 + 14 + i * ((cw - 28) / 2.2),
        py = 142;
      hqBox(g, px - 10, py - 10, 20, 20, '#78716c', 'rgba(0,0,0,.4)', 1);
      hqCrate(g, px - 4, py - 4, 9, i % 2 ? '#b45309' : '#a16207');
      hqCrate(g, px + 4, py + 3, 9, '#92400e');
      if (i === 1) {
        // AED 捐贈箱
        hqBox(g, px + 1, py - 9, 8, 6, '#16a34a', null, 1);
      }
    }
    // 主任秘書與捐贈者握手合影＋攝影
    hqDrawStaff(g, bx - 11, 104, {
      sleeve: '#1f2a44',
      trim: '#f59e0b',
      t,
      idx: 2,
      chair: false,
      pose: 'hold',
      badge: 'gold',
    });
    hqGuest(g, bx + 11, 104, 0, t, 3, 'hold');
    if (nd > 1) hqGuest(g, bx + 28, 112, -0.3, t, 1);
    hqGuest(g, bx - 4, 124, Math.PI, t, 5, 'hold'); // 攝影
    hqFlash(g, bx - 4, 118, t, 2.6);
  }

  // 右側密集式檔案庫：手搖移動櫃（存檔時走道緩慢移動，承辦人在走道歸檔）
  const ax = W * 0.73,
    aw = W - 14 - ax,
    n = 5,
    shw = aw / (n + 1.2);
  hqTxt(g, hasSave ? '檔案庫 · 歸檔中' : '檔案庫', ax + aw / 2, 58, hasSave ? '#6ee7b7' : '#94a3b8');
  const gap = hasSave ? (Math.sin(t * 0.35) * 0.5 + 0.5) * (n - 1) : 1;
  for (let i = 0; i < n; i++) {
    const x = ax + i * shw + (i > gap ? shw * 1.2 : 0);
    hqBox(g, x, 66, shw - 2, 92, '#2a3340', '#475569', 1.5);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = ['#64748b', '#94a3b8', '#b45309', '#475569'][(i + k) % 4];
      g.fillRect(x + 2, 70 + k * 12, shw - 6, 7);
    }
    // 轉輪
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 0.8;
    g.beginPath();
    g.arc(x + (shw - 2) / 2, 160, 2.5, 0, TAU);
    g.stroke();
  }
  if (hasSave) {
    const ix = ax + (Math.floor(gap) + 1) * shw + shw * 0.1;
    hqDrawStaff(g, ix, 112 + Math.sin(t * 0.9) * 22, {
      ang: Math.PI / 2,
      sleeve: '#25384f',
      trim: '#7db3e8',
      t,
      idx: 4,
      chair: false,
      pose: 'hold',
    });
  }
}

// 3) 會計室（acct）：金庫＋出納櫃台點鈔＋理賠／預算會議
function drawDeptAcct(g, W, H, t) {
  const nextBud = typeof econDailyBudget === 'function' ? econDailyBudget(S.day + 1, S.rep, S.nst) : 0;
  const crashN = (S.crashLog || []).length;
  const lowMoney = S.money < 300; // 單位：萬元（約一日預算）
  hqDeptShell(g, W, H, {
    accent: lowMoney ? '#e2564f' : '#5dcaa5',
    wallTitle: '會計室 · 歲計預算與保險理賠',
    wallSub: '現有經費 ' + fmtMoney(S.money) + ' · 明日預估 ' + fmtMoney(nextBud),
    wallColor: lowMoney ? '#f87171' : '#6ee7b7',
    leftTxt: '在席：會計主任 1 · 佐理員 2' + (crashN ? ' · 保險公估 1' : ''),
    rightTxt: lowMoney ? '⚠ 經費吃緊 · 撙節會議' : crashN ? '車損理賠紀錄 ' + crashN + ' 件' : '財務收支平穩',
    rightColor: lowMoney ? '#f87171' : crashN ? '#f59e0b' : '#5dcaa5',
    alertTint: lowMoney ? `rgba(239,68,68,${(0.03 + 0.02 * Math.sin(t * 3)).toFixed(3)})` : null,
  });

  // 左側金庫：門開啟、庫內現金綑數對應經費；轉盤緩慢轉動
  const vx = 14,
    vy = 50,
    vw = 64,
    vh = 104;
  hqBox(g, vx, vy, vw, vh, '#2b3036', lowMoney ? '#ef4444' : '#94a3b8', 4);
  hqBox(g, vx + 5, vy + 5, vw - 10, vh - 10, '#15191e', null, 2);
  const bars = Math.min(12, Math.max(0, Math.ceil(S.money / 250)));
  for (let i = 0; i < 12; i++) {
    const col = i % 2,
      row = Math.floor(i / 2),
      x = vx + 10 + col * 24,
      y = vy + vh - 20 - row * 13;
    if (i < bars) {
      hqBox(g, x, y, 20, 10, '#3f7d4e', '#86efac', 1);
      g.fillStyle = '#fef3c7';
      g.fillRect(x + 8, y, 3, 10);
    }
  }
  // 金庫門（右側鉸鏈，向室內打開約 60°；轉盤緩慢轉動）
  g.save();
  g.translate(vx + vw - 2, vy + 4);
  g.rotate(0.75 + 0.05 * Math.sin(t * 0.7));
  hqBox(g, 0, -4, 42, 8, '#4b5563', '#9ca3af', 2);
  g.translate(22, 0);
  g.rotate(t * 0.8);
  g.strokeStyle = '#e5e7eb';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, 0, 3.2, 0, TAU);
  for (let k = 0; k < 3; k++) {
    g.moveTo(0, 0);
    g.lineTo(Math.cos((k * TAU) / 3) * 5, Math.sin((k * TAU) / 3) * 5);
  }
  g.stroke();
  g.restore();
  if (lowMoney && Math.sin(t * 6) > 0) {
    g.fillStyle = '#ef4444';
    g.beginPath();
    g.arc(vx + vw - 6, vy + 6, 3, 0, TAU);
    g.fill();
  }
  hqTxt(g, '歲計金庫', vx + vw / 2, vy + vh + 7, 'rgba(203,213,225,.7)');

  // 中央出納櫃台：防彈玻璃窗＋點鈔機（鈔票翻動）
  const cx = W * 0.44,
    cy = 78;
  hqBox(g, cx - 42, cy - 8, 84, 14, '#262d36', '#6ee7b7', 3);
  g.strokeStyle = 'rgba(186,230,253,.5)';
  g.lineWidth = 1;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    g.moveTo(cx - 40 + k * 20, cy - 8);
    g.lineTo(cx - 40 + k * 20, cy - 14);
    g.stroke();
  }
  hqBox(g, cx - 8, cy - 5, 16, 9, '#111827', '#9ca3af', 1.5);
  for (let k = 0; k < 4; k++) {
    const ph = (t * 6 + k / 4) % 1;
    g.fillStyle = '#86efac';
    g.globalAlpha = 1 - ph;
    g.fillRect(cx - 6 + ph * 12, cy - 3, 3, 5);
  }
  g.globalAlpha = 1;
  hqDrawStaff(g, cx, cy + 16, { sleeve: '#21443a', trim: '#6ee7b7', t, idx: 1, busy: true });
  hqTxt(g, '出納 · 點鈔', cx, cy + 34, 'rgba(203,213,225,.7)');

  // 右側：理賠公估（有車損）／撙節或預算會議
  const rx = W * 0.79;
  if (crashN) {
    // 車損照片板
    hqBox(g, rx - 34, 44, 68, 30, '#1f2937', '#f59e0b', 2);
    for (let i = 0; i < Math.min(4, crashN); i++) {
      const px = rx - 30 + i * 16;
      hqBox(g, px, 50, 13, 18, '#e5e7eb', null, 1);
      hqBox(g, px + 3, 53, 7, 12, '#b91c1c', null, 1);
      g.strokeStyle = '#111827';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px + 3, 57);
      g.lineTo(px + 6, 59);
      g.lineTo(px + 4, 61);
      g.lineTo(px + 9, 63);
      g.stroke();
    }
    hqDrawDesk(g, rx, 104, 50, 16, { accent: '#f59e0b', t, idx: 2, busy: true, papers: true, label: '理賠稽核' });
    hqGuest(g, rx + 34, 122, -0.6, t, 2, 'hold'); // 保險公估人
    hqBubble(g, rx + 40, 106, t, '#fde68a', '$', 2);
  } else {
    // 圓桌預算會議
    const my = 112;
    g.fillStyle = '#2a323c';
    g.strokeStyle = lowMoney ? '#ef4444' : '#5dcaa5';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(rx, my, 17, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = '#e2e8f0';
    g.fillRect(rx - 8, my - 6, 7, 9);
    g.fillRect(rx + 2, my - 2, 7, 9);
    const n = lowMoney ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * TAU) / n + 0.4;
      hqDrawStaff(g, rx + Math.cos(a) * 27, my + Math.sin(a) * 27, {
        ang: a - Math.PI / 2,
        sleeve: i === 0 ? '#1f2a44' : '#21443a',
        trim: lowMoney ? '#f87171' : '#6ee7b7',
        t,
        idx: 3 + i,
        busy: lowMoney,
        badge: i === 0 ? 'gold' : '',
      });
    }
    if (lowMoney) hqBubble(g, rx + 22, my - 30, t, '#fca5a5', '!', 1);
    hqTxt(g, lowMoney ? '撙節會議' : '預算編列', rx, my + 46, lowMoney ? '#fca5a5' : 'rgba(203,213,225,.7)');
  }
}

// 4) 民力運用科（civil）：義消大隊部（態勢白板、裝備櫃、訓練墊、會議／表揚區）
function drawDeptCivil(g, W, H, t) {
  const gs =
    typeof hqGearStore === 'function'
      ? hqGearStore().fire
      : { helmet: 'en443', suit: 'en469', boots: 'f2a', pass: 'std', ldv: 'vol_none' };
  const cg = typeof civGlobalMetrics === 'function' ? civGlobalMetrics() : null;
  const c = typeof civEnsure === 'function' ? civEnsure() : null;
  const cr = c && c.crisis,
    def = cr && typeof CIV_CRISES !== 'undefined' ? CIV_CRISES[cr.type] : null,
    good = !!(def && def.good),
    hasCrisis = !!cr && !good;
  const leakWarn = !!(cg && (cg.u.leakRisk === 'high' || cg.r.leakRisk === 'high'));
  const drd = gs.suit === 'blend_drd';
  const volUp = (gs.ldv && gs.ldv !== 'vol_none') || !!(cg && (cg.u.maskEquipped || cg.r.maskEquipped));
  const sp = cg
    ? {
        ems: cg.u.specs.ems || cg.r.specs.ems,
        resc: cg.u.specs.resc || cg.r.specs.resc,
        log: cg.u.specs.log || cg.r.specs.log,
      }
    : {};
  const specsOn = (sp.ems ? 1 : 0) + (sp.resc ? 1 : 0) + (sp.log ? 1 : 0);
  hqDeptShell(g, W, H, {
    accent: hasCrisis ? '#e2564f' : good ? '#facc15' : '#e9a13b',
    wallTitle: '民力運用科 · 義消大隊部與裝備整備室',
    wallSub: cg
      ? '都市義消+ ' + cg.u.volpRate + '% · 鄉間義消+ ' + cg.r.volpRate + '% · 總隊關係 ' + cg.rel
      : drd
        ? 'DRD 複合防護服'
        : '義消裝備整備',
    wallColor: hasCrisis ? '#f87171' : '#f59e0b',
    leftTxt: '在席：民力科長 1 · 承辦 2 · 義消幹部 ' + (1 + specsOn),
    rightTxt: hasCrisis
      ? '⚠ ' + (def ? def.tag : '危機') + ' · 協調會'
      : good
        ? '✨ ' + def.tag + ' · 待裁示'
        : leakWarn
          ? '⚠ 資訊紅線警戒'
          : specsOn
            ? '專責分科 ' + specsOn + '/3 編成'
            : '雙板塊常態運轉',
    rightColor: hasCrisis ? '#f87171' : good ? '#facc15' : leakWarn ? '#fbbf24' : '#5dcaa5',
  });

  // 左上：雙板塊態勢白板（掛牆）
  const rx = 12,
    ry = 42,
    rw = Math.round(W * 0.4),
    rh = 52;
  hqBox(g, rx, ry, rw, rh, '#e5e7eb', '#94a3b8', 3);
  if (cg) {
    const bw = rw / 2 - 14;
    /** @type {Array<[string, any, number]>} */ ([
      ['都市', cg.u, rx + 7],
      ['鄉間', cg.r, rx + rw / 2 + 5],
    ]).forEach(([nm, m, bx]) => {
      hqTxt(g, nm + ' +' + m.volpRate + '%', bx, ry + 8, '#1f2937', 7.5, 'left');
      [
        [m.rel, m.rel <= 32 ? '#dc2626' : '#16a34a'],
        [m.prof, '#d97706'],
        [m.info, m.leakRisk === 'high' ? '#dc2626' : '#0284c7'],
        [m.youth, '#2563eb'],
      ].forEach(([v, col], k) => {
        g.fillStyle = '#cbd5e1';
        g.fillRect(bx, ry + 17 + k * 8, bw, 4);
        g.fillStyle = col;
        g.fillRect(bx, ry + 17 + k * 8, (bw * Math.max(0, Math.min(100, v))) / 100, 4);
      });
    });
  }
  // 右上：義消裝備櫃（消防衣＋頭盔；配發面罩時掛面罩）
  const lx = W * 0.47,
    lw = W - 14 - lx,
    nL = Math.max(5, Math.floor(lw / 17));
  for (let i = 0; i < nL; i++) {
    const x = lx + (i * lw) / nL,
      w = lw / nL - 2,
      open = (Math.floor(t / 2.5) + i * 3) % 7 === 0;
    hqBox(g, x, 42, w, 24, '#1f2937', '#4b5563', 1.5);
    hqBox(g, x + 2, 46, w - 4, 15, drd ? '#c8a96a' : '#3f3a2a', null, 2);
    g.fillStyle = '#facc15';
    g.fillRect(x + 2, 52, w - 4, 1.6);
    g.fillStyle = '#e5e7eb';
    g.beginPath();
    g.arc(x + w / 2, 44.5, 2.6, 0, TAU);
    g.fill();
    if (volUp) {
      g.fillStyle = '#475569';
      g.beginPath();
      g.arc(x + w - 3, 63, 2, 0, TAU);
      g.fill();
    }
    if (open) hqBox(g, x + w - 1, 42, 3, 24, '#6b7280', null, 0.5);
  }
  hqTxt(g, volUp ? '裝備櫃 · 面罩已列管' : '義消裝備櫃', lx + lw / 2, 72, 'rgba(203,213,225,.65)');

  // 左下：訓練墊（依專責分科開設訓練站：鳳凰 CPR／搜義 繩索／資通 無線電）
  const mx = 12,
    my = 100,
    mw = rw,
    mh = 66;
  hqZone(g, mx, my, mw, mh, '#16324a', 'rgba(56,189,248,.35)', '專訓墊', '#7dd3fc');
  const sx = [mx + mw * 0.2, mx + mw * 0.5, mx + mw * 0.8],
    syy = my + 40;
  // 鳳凰：安妮＋按壓
  hqBox(g, sx[0] - 4, syy - 14, 8, 16, '#fde68a', null, 3);
  if (sp.ems)
    hqDrawStaff(g, sx[0], syy + 8, { sleeve: '#1e3a5f', trim: '#f97316', t, idx: 1, chair: false, pose: 'cpr' });
  // 搜義：繩索（拉繩來回）
  const pull = Math.sin(t * 2.4) * 3;
  g.strokeStyle = '#f59e0b';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(sx[1], syy - 18);
  g.quadraticCurveTo(sx[1] + 6, syy - 6, sx[1], syy + pull);
  g.stroke();
  if (sp.resc)
    hqDrawStaff(g, sx[1], syy + 6 + pull, {
      sleeve: '#1e3a5f',
      trim: '#f97316',
      t,
      idx: 2,
      chair: false,
      pose: 'hold',
    });
  // 資通：無線電機＋天線訊號
  hqBox(g, sx[2] - 6, syy - 14, 12, 8, '#374151', '#9ca3af', 1);
  if (sp.log) {
    hqRing(g, sx[2], syy - 16, t, '#5dcaa5');
    hqDrawStaff(g, sx[2], syy + 6, { sleeve: '#1e3a5f', trim: '#f97316', t, idx: 3, busy: true });
  }
  if (!specsOn) hqTxt(g, '尚未編成專責分科', mx + mw / 2, my + mh - 8, 'rgba(157,154,146,.6)');

  // 右下：依事件切換（危機協調會／表揚與邀約／資安警戒／日常點裝）
  const ex = W * 0.47 + lw / 2,
    ey = 124;
  if (hasCrisis) {
    g.fillStyle = '#2a323c';
    g.strokeStyle = '#ef4444';
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(ex, ey, 30, 15, 0, 0, TAU);
    g.fill();
    g.stroke();
    const seat = [
      [-44, 0, Math.PI / 2],
      [44, 0, -Math.PI / 2],
      [-16, -24, Math.PI],
      [16, -24, Math.PI],
      [0, 24, 0],
    ];
    seat.forEach(([dx, dy, a], i) =>
      hqDrawStaff(g, ex + dx, ey + dy, {
        ang: a,
        sleeve: i === 4 ? '#1f2a44' : '#1e3a5f',
        trim: i === 4 ? '#f59e0b' : '#f97316',
        t,
        idx: 6 + i,
        busy: true,
        badge: i === 4 ? 'gold' : '',
      }),
    );
    hqBubble(g, ex - 30 + (Math.floor(t * 0.8) % 3) * 30, ey - 34, t, '#fca5a5', '!', 0);
    hqTxt(g, def ? def.tag + ' 協調會' : '危機協調會', ex, ey + 44, '#fca5a5');
  } else if (good) {
    // 表揚／邀約：紅布條、講台、受獎義消與拍照
    hqBox(g, ex - 40, 80, 80, 9, '#b91c1c', '#facc15', 2);
    hqTxt(g, def ? def.tag : '表揚', ex, 84.5, '#fde68a', 7);
    hqBox(g, ex - 9, 94, 18, 9, '#78350f', '#d97706', 2);
    hqDrawStaff(g, ex, 110, {
      ang: Math.PI,
      sleeve: '#1f2a44',
      trim: '#f59e0b',
      t,
      idx: 6,
      chair: false,
      pose: 'hold',
      badge: 'gold',
    });
    for (let i = 0; i < 3; i++)
      hqDrawStaff(g, ex - 24 + i * 24, 140, {
        sleeve: '#1e3a5f',
        trim: '#f97316',
        t,
        idx: 7 + i,
        chair: false,
        pose: 'stand',
      });
    hqFlash(g, ex + 36, 126, t, 2.2);
    hqGuest(g, ex + 38, 132, -2.2, t, 4, 'hold');
  } else if (leakWarn) {
    hqBox(g, ex - 18, ey - 10, 36, 18, '#111827', '#fbbf24', 2);
    const on = Math.sin(t * 6) > 0;
    g.strokeStyle = on ? '#ef4444' : '#7f1d1d';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(ex, ey - 3, 3, Math.PI, 0);
    g.stroke();
    g.fillStyle = on ? '#ef4444' : '#7f1d1d';
    g.fillRect(ex - 4, ey - 3, 8, 6);
    hqDrawStaff(g, ex, ey + 20, { sleeve: '#1e3a5f', trim: '#fbbf24', t, idx: 6, busy: true });
    hqTxt(g, '資安稽核中', ex, ey + 40, '#fde68a');
  } else {
    // 日常點裝：幹部拿清冊沿裝備櫃巡檢，義消開櫃
    hqDrawStaff(g, lx + 10 + (Math.sin(t * 0.4) * 0.5 + 0.5) * (lw - 20), 88, {
      ang: Math.PI,
      sleeve: '#1f2a44',
      trim: '#f59e0b',
      t,
      idx: 6,
      chair: false,
      pose: 'hold',
      badge: 'gold',
    });
    hqDesk2(g, ex, 136, t);
  }
}
// 民力：日常承辦桌（兩席面對面）
function hqDesk2(g, x, y, t) {
  hqBox(g, x - 26, y - 8, 52, 16, '#222a34', '#e9a13b', 3);
  g.fillStyle = '#e2e8f0';
  g.fillRect(x - 6, y - 4, 7, 6);
  hqDrawStaff(g, x - 12, y + 17, { sleeve: '#233f63', trim: '#e9a13b', t, idx: 8, busy: true });
  hqDrawStaff(g, x + 12, y - 17, { ang: Math.PI, sleeve: '#233f63', trim: '#7db3e8', t, idx: 9, busy: true });
}

// 5) 緊急救護科（ems）：線上醫療指導台＋救護車動態板＋技能教室＋衛材庫
function drawDeptEms(g, W, H, t) {
  let tot = 0,
    idle = 0,
    tp = 0,
    emsCalls = 0,
    ohca = 0;
  const amb = [];
  for (const u of S.units) {
    if (u.code === '91' || u.code === '95' || u.code === '99') {
      tot++;
      if (u.st === 'idle') idle++;
      amb.push(u.st === 'idle');
    }
  }
  for (let i = 0; i < S.nst; i++) tp += S.tp[i] || 0;
  for (const inc of S.inc) {
    if (KIND[inc.k].cls === '救護' || inc.pm.ohca) emsCalls++;
    if (inc.pm.ohca) ohca++;
  }
  const eg = typeof hqGearStore === 'function' ? hqGearStore().ems : {};
  const hasVest = eg && eg.vest && eg.vest !== 'none';
  const busyDay = emsCalls >= 3;
  hqDeptShell(g, W, H, {
    accent: ohca ? '#ef4444' : '#38bdf8',
    wallTitle: '緊急救護科 · EMS 醫療指導室',
    wallSub: '救護車待命 ' + idle + '/' + tot + ' 輛 · 全市 EMT-P ' + tp + ' 名',
    wallColor: ohca ? '#f87171' : '#38bdf8',
    leftTxt: '在席：救護科長 1 · 醫指醫師 1 · 教官 1',
    rightTxt: ohca
      ? 'OHCA 線上醫療指導中'
      : emsCalls
        ? '救護勤務 ' + emsCalls + ' 件進行中'
        : '救護量能充裕 · 技能複訓',
    rightColor: ohca ? '#f87171' : emsCalls ? '#38bdf8' : '#5dcaa5',
  });
  // 心電圖監測窗（北牆右端；OHCA 時轉為 VF 亂顫波形）
  const ex = W - 82,
    ey = 23;
  g.strokeStyle = ohca ? '#f87171' : '#34d399';
  g.lineWidth = 1.2;
  g.beginPath();
  for (let i = 0; i <= 56; i += 2) {
    const ph = ((i / 56 + t * 0.65) % 1) * 10;
    let dy = 0;
    if (ohca) dy = Math.sin(i * 0.9 + t * 14) * 3 + Math.sin(i * 0.37 + t * 5) * 2;
    else if (ph > 4.2 && ph < 4.7) dy = -6.5;
    else if (ph >= 4.7 && ph < 5.1) dy = 4.5;
    else if (ph > 5.4 && ph < 6.0) dy = -2.2;
    if (i === 0) g.moveTo(ex + i, ey + dy);
    else g.lineTo(ex + i, ey + dy);
  }
  g.stroke();

  // 左上：線上醫療指導台（醫師戴耳麥；OHCA 時起身、無線電波）
  const L = Math.round(W * 0.44);
  hqZone(g, 12, 42, L, 50, ohca ? 'rgba(127,29,29,.35)' : '#13202a', ohca ? '#ef4444' : 'rgba(56,189,248,.4)');
  hqBox(g, 22, 48, L - 20, 12, '#0f172a', ohca ? '#f87171' : '#38bdf8', 2);
  for (let k = 0; k < 3; k++) {
    const on = ohca ? Math.sin(t * 9 + k) > 0 : true;
    hqBox(g, 28 + k * ((L - 32) / 3), 50, (L - 40) / 3, 8, on ? (ohca ? '#7f1d1d' : '#0c4a6e') : '#111827', null, 1);
  }
  const docX = 12 + L / 2;
  hqDrawStaff(g, docX, 74, {
    sleeve: '#f1f5f9',
    trim: '#38bdf8',
    t,
    idx: 1,
    busy: !ohca,
    chair: !ohca,
    pose: ohca ? 'phone' : 'type',
    badge: 'med',
  });
  // 耳麥
  g.strokeStyle = '#111827';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(docX, 73, 5.4, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  if (ohca) {
    hqRing(g, docX + 14, 62, t, '#f87171');
    hqTxt(g, 'OHCA 線上指導 CPR', 12 + L / 2, 88, '#fca5a5', 7);
  } else hqTxt(g, '線上醫療指導台', 12 + L / 2, 88, 'rgba(125,211,252,.75)', 7);

  // 左下：技能教室（安妮＋學員按壓；勤務繁忙時學員被調回）
  hqZone(
    g,
    12,
    98,
    L,
    68,
    '#14303a',
    'rgba(52,211,153,.35)',
    busyDay ? '技能教室 · 學員回防' : 'EMT 技能複訓',
    '#6ee7b7',
  );
  const nT = busyDay ? 1 : 2;
  for (let i = 0; i < 2; i++) {
    const mx = 12 + L * (0.3 + i * 0.4),
      my = 132;
    hqBox(g, mx - 9, my - 5, 18, 10, '#334155', null, 3);
    hqBox(g, mx - 3, my - 4, 7, 8, '#fde68a', null, 2);
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(mx + 7, my, 2.6, 0, TAU);
    g.fill();
    if (i < nT)
      hqDrawStaff(g, mx, my + 13, { sleeve: '#15544d', trim: '#34d399', t, idx: 2 + i, chair: false, pose: 'cpr' });
  }
  hqDrawStaff(g, 12 + L / 2, 156, {
    ang: Math.PI,
    sleeve: '#15544d',
    trim: '#f59e0b',
    t,
    idx: 4,
    chair: false,
    pose: 'point',
    badge: 'med',
  });

  // 右上：救護車動態板（每格一車：綠＝待命、橘＝出勤）
  const bx = 12 + L + 10,
    bw = W - 14 - bx;
  hqBox(g, bx, 42, bw, 50, '#0b1219', 'rgba(56,189,248,.4)', 3);
  const cols = Math.max(6, Math.floor(bw / 12)),
    nA = Math.min(amb.length, cols * 3);
  for (let i = 0; i < nA; i++) {
    const x = bx + 6 + (i % cols) * ((bw - 12) / cols),
      y = 49 + Math.floor(i / cols) * 13;
    hqBox(g, x, y, 9, 6, '#f1f5f9', null, 1);
    g.fillStyle = '#dc2626';
    g.fillRect(x, y + 2.4, 9, 1.2);
    g.fillStyle = amb[i] ? '#34d399' : Math.sin(t * 6 + i) > 0 ? '#f59e0b' : '#7c2d12';
    g.beginPath();
    g.arc(x + 4.5, y + 9.5, 1.6, 0, TAU);
    g.fill();
  }
  hqTxt(g, '救護車動態', bx + bw / 2, 88, 'rgba(125,211,252,.7)', 7);
  // 右下：衛材庫（氧氣瓶、創傷包、AED、背心架）＋補給員
  const sy = 100;
  hqBox(g, bx, sy, bw, 66, '#151d26', 'rgba(255,255,255,.1)', 3);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = '#15803d';
    g.beginPath();
    g.arc(bx + 8 + i * 7, sy + 10, 2.8, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 4; i++) hqBox(g, bx + 8 + i * 12, sy + 20, 10, 8, '#dc2626', null, 1.5);
  hqBox(g, bx + bw - 20, sy + 7, 12, 10, '#16a34a', '#bbf7d0', 1.5);
  hqTxt(g, '+', bx + bw - 14, sy + 12, '#fff', 8);
  for (let i = 0; i < 4; i++)
    hqBox(
      g,
      bx + 8 + i * 12,
      sy + 34,
      9,
      12,
      hasVest ? '#1e3a8a' : 'rgba(255,255,255,.06)',
      hasVest ? '#93c5fd' : null,
      2,
    );
  hqTxt(g, hasVest ? '防刺背心 已配發' : '背心架', bx + 30, sy + 52, hasVest ? '#bae6fd' : '#64748b', 7);
  if (emsCalls) {
    const k = Math.sin(t * 0.8) * 0.5 + 0.5;
    hqDrawStaff(g, bx + bw - 16, sy + 26 + k * 28, {
      ang: -Math.PI / 2,
      sleeve: '#15544d',
      trim: '#38bdf8',
      t,
      idx: 6,
      chair: false,
      pose: 'hold',
    });
  }
}

// 6) 災害搶救科（rescue）：車輛維修工場＋戰術磁鐵板＋氣瓶充填站
function drawDeptRescue(g, W, H, t) {
  let tot = 0,
    idle = 0;
  const fires = [];
  for (const u of S.units) {
    if (u.code !== '91' && u.code !== '95' && u.code !== '99') {
      tot++;
      if (u.st === 'idle') idle++;
    }
  }
  for (const inc of S.inc) if (KIND[inc.k].cls !== '救護') fires.push(inc);
  const frCalls = fires.length,
    alarm = frCalls > 0;
  hqDeptShell(g, W, H, {
    accent: '#e2564f',
    wallTitle: '災害搶救科 · 車輛整備工場與戰術規劃',
    wallSub: '救災車輛待命 ' + idle + '/' + tot + ' 輛 · 轄區分隊 ' + S.nst + ' 處',
    wallColor: '#f87171',
    leftTxt: '在席：搶救科長 1 · 車輛技士 2',
    rightTxt: alarm ? '火警／救助 ' + frCalls + ' 件 · 整備車趕修歸建' : '救災車隊全線待命 · 例行保養',
    rightColor: alarm ? '#f87171' : '#5dcaa5',
  });
  // 左側維修車道：水泥地、黃線、維修中的水箱車
  const bx = 12,
    bw = Math.round(W * 0.52);
  hqBox(g, bx, 42, bw, 124, '#1b1e23', 'rgba(250,204,21,.25)', 3);
  g.setLineDash([5, 4]);
  g.strokeStyle = 'rgba(250,204,21,.55)';
  g.lineWidth = 1.2;
  g.strokeRect(bx + 8, 66, bw - 16, 60);
  g.setLineDash([]);
  hqTxt(g, alarm ? '維修車道 · 緊急歸建' : '維修車道 · 例行保養', bx + bw / 2, 51, alarm ? '#fca5a5' : '#fde68a', 7.5);
  const vx = bx + bw / 2 - 6,
    vy = 96,
    vl = Math.min(110, bw - 34),
    vw = 30;
  // 車身
  hqBox(g, vx - vl / 2, vy - vw / 2, vl, vw, '#b91c1c', '#fecaca', 3);
  // 器材箱捲門分隔
  g.strokeStyle = 'rgba(0,0,0,.35)';
  g.lineWidth = 1;
  for (let k = 1; k < 4; k++) {
    g.beginPath();
    g.moveTo(vx - vl / 2 + (k * vl * 0.7) / 4, vy - vw / 2);
    g.lineTo(vx - vl / 2 + (k * vl * 0.7) / 4, vy + vw / 2);
    g.stroke();
  }
  // 駕駛室：保養時前傾（露出引擎），趕修時復位且警示燈閃
  const cab = vl * 0.26,
    tilt = alarm ? 0 : 10 + Math.sin(t * 0.5) * 1;
  if (!alarm) hqBox(g, vx + vl / 2 - cab, vy - vw / 2 + 4, cab - 2, vw - 8, '#374151', '#6b7280', 2);
  hqBox(g, vx + vl / 2 - cab + tilt, vy - vw / 2, cab, vw, '#991b1b', '#fecaca', 3);
  const fl = Math.sin(t * 9) > 0;
  g.fillStyle = alarm ? (fl ? '#ef4444' : '#3b82f6') : '#4b5563';
  g.fillRect(vx + vl / 2 - cab + tilt + 2, vy - vw / 2 + 2, 3, vw / 2 - 2);
  g.fillStyle = alarm ? (fl ? '#3b82f6' : '#ef4444') : '#4b5563';
  g.fillRect(vx + vl / 2 - cab + tilt + 2, vy, 3, vw / 2 - 2);
  // 技士：保養時蹲在引擎旁（火花）；趕修時走向駕駛座
  if (!alarm) {
    const tx0 = vx + vl / 2 - cab + 4,
      ty0 = vy + vw / 2 + 10;
    hqDrawStaff(g, tx0, ty0, { sleeve: '#1e3a8a', trim: '#f59e0b', t, idx: 1, chair: false, pose: 'hold' });
    for (let k = 0; k < 5; k++) {
      const ph = (t * 3 + k * 0.21) % 1;
      g.fillStyle = 'rgba(253,224,71,' + (1 - ph).toFixed(2) + ')';
      g.fillRect(tx0 + Math.cos(k * 2.3) * ph * 9, ty0 - 12 + Math.sin(k * 2.3) * ph * 7 - ph * 4, 1.4, 1.4);
    }
    hqDrawStaff(g, vx - vl / 2 + 14, vy - vw / 2 - 10, {
      ang: Math.PI,
      sleeve: '#1e3a8a',
      trim: '#94a3b8',
      t,
      idx: 2,
      chair: false,
      pose: 'hold',
    });
  } else {
    const k = (t * 0.5) % 1;
    hqDrawStaff(g, vx - vl / 2 + k * vl, vy + vw / 2 + 10, {
      ang: Math.PI / 2,
      sleeve: '#1e3a8a',
      trim: '#f59e0b',
      t,
      idx: 1,
      chair: false,
      pose: 'stand',
    });
  }
  // 工具推車
  hqBox(g, bx + 10, 134, 26, 14, '#7f1d1d', '#fca5a5', 2);
  for (let k = 0; k < 3; k++) hqBox(g, bx + 13 + k * 8, 137, 5, 8, ['#94a3b8', '#f59e0b', '#64748b'][k], null, 1);

  // 右上：戰術磁鐵板（每件火警／救助一顆閃爍磁鐵；有案時科長站板前指揮）
  const rx = bx + bw + 8,
    rw = W - 14 - rx;
  hqBox(g, rx, 42, rw, 46, '#e5e7eb', '#94a3b8', 3);
  g.strokeStyle = 'rgba(100,116,139,.35)';
  g.lineWidth = 0.6;
  for (let k = 1; k < 4; k++) {
    g.beginPath();
    g.moveTo(rx + (k * rw) / 4, 44);
    g.lineTo(rx + (k * rw) / 4, 86);
    g.stroke();
  }
  const gridN = typeof N === 'number' && N > 0 ? N : 80;
  fires.slice(0, 10).forEach((it, i) => {
    const ix = it.x,
      iy = it.y,
      px = rx + 6 + (ix / gridN) * (rw - 12),
      py = 46 + (iy / gridN) * 38;
    g.fillStyle = Math.sin(t * 5 + i) > -0.3 ? hqClsCol(KIND[it.k].cls) : '#7f1d1d';
    g.beginPath();
    g.arc(px, py, 3, 0, TAU);
    g.fill();
  });
  if (!frCalls) hqTxt(g, '戰術板 · 無進行中案件', rx + rw / 2, 65, '#64748b', 7);
  if (alarm)
    hqDrawStaff(g, rx + rw / 2, 100, {
      sleeve: '#3b242a',
      trim: '#f87171',
      t,
      idx: 3,
      chair: false,
      pose: 'point',
      badge: 'gold',
    });
  else hqDesk2b(g, rx + rw / 2, 108, t);
  // 右下：空氣呼吸器氣瓶充填站（瓶身充氣進度循環）
  const cy0 = 128;
  hqBox(g, rx, cy0, rw, 38, '#151a20', 'rgba(255,255,255,.12)', 3);
  for (let i = 0; i < 4; i++) {
    const x = rx + 8 + i * ((rw - 16) / 4),
      lv = (t * 0.12 + i * 0.27) % 1,
      w = (rw - 16) / 4 - 4;
    hqBox(g, x, cy0 + 6, w, 22, '#334155', '#94a3b8', 3);
    g.fillStyle = lv > 0.9 ? '#34d399' : '#facc15';
    g.fillRect(x + 1.5, cy0 + 27 - lv * 20, w - 3, lv * 20);
  }
  hqTxt(g, '氣瓶充填站', rx + rw / 2, cy0 + 33, 'rgba(203,213,225,.65)', 7);
}
function hqDesk2b(g, x, y, t) {
  hqBox(g, x - 24, y - 7, 48, 13, '#222a34', '#f87171', 3);
  g.fillStyle = '#e2e8f0';
  g.fillRect(x - 14, y - 4, 9, 6);
  hqDrawStaff(g, x, y + 15, { sleeve: '#3b242a', trim: '#f87171', t, idx: 3, busy: true, badge: 'gold' });
}

// 7) 災害管理科 / EOC 應變中心（mgmt）：平時規劃 → 預警整備 → 一級開設 → 復原收尾
function drawDeptMgmt(g, W, H, t) {
  const sd = S.sday || {};
  const warn = !!(sd.sched && !sd.sched.hide),
    eoc = !!sd.cur,
    wrap = !eoc && !!sd.wrap;
  const ek = eoc ? sd.cur.k : warn ? sd.sched.k : '';
  const sdn = ek && typeof SDAY !== 'undefined' && SDAY[ek] ? SDAY[ek].n : '';
  const mode = eoc ? 'eoc' : warn ? 'warn' : wrap ? 'wrap' : 'norm';
  hqDeptShell(g, W, H, {
    accent: eoc ? '#ef4444' : warn ? '#f59e0b' : '#5dcaa5',
    wallTitle: eoc ? '災害應變中心（EOC）· 一級開設' : '災害管理科 · 分隊布建與減災室',
    wallSub:
      (eoc
        ? (sdn || '災害') + ' 應變中'
        : warn
          ? (sdn || '災害') + ' 預警 · 整備中'
          : wrap
            ? '災後復原收尾中'
            : '平時減災與分隊規劃') +
      ' · 現役分隊 ' +
      S.nst +
      '/' +
      SPOT.length,
    wallColor: eoc ? '#f87171' : warn ? '#fbbf24' : '#5dcaa5',
    leftTxt: eoc
      ? '進駐：指揮官 1 · 跨局處聯絡官 6'
      : warn
        ? '在席：災管科長 1 · 整備人員 3'
        : '在席：災管科長 1 · 規劃員 2',
    rightTxt: eoc ? '警戒應變模式' : warn ? '預警 · 物資前推' : wrap ? '復原報告彙整' : '全市常態整備',
    rightColor: eoc ? '#ef4444' : warn ? '#fbbf24' : '#5dcaa5',
    alertTint: eoc
      ? `rgba(239,68,68,${(0.05 + 0.03 * Math.sin(t * 4)).toFixed(3)})`
      : warn
        ? 'rgba(245,158,11,.04)'
        : null,
  });
  // 災害視覺化（颱風／豪雨：旋轉雲系；地震：震波；停電：電網）
  const hazard = (x, y, r) => {
    if (ek === 'quake') {
      g.strokeStyle = '#f87171';
      g.lineWidth = 1.2;
      g.beginPath();
      for (let i = 0; i <= 2 * r; i += 2) {
        const a = Math.sin(i * 0.8 + t * 18) * Math.exp(-Math.abs(i - r) / (r * 0.35)) * r * 0.45;
        if (i === 0) g.moveTo(x - r + i, y + a);
        else g.lineTo(x - r + i, y + a);
      }
      g.stroke();
    } else if (ek === 'outage') {
      for (let i = 0; i < 16; i++) {
        const dark = (i * 7 + Math.floor(t * 0.5)) % 5 < 2;
        g.fillStyle = dark ? '#0b0f15' : '#fde68a';
        g.fillRect(x - r + (i % 4) * (r / 2), y - r * 0.5 + Math.floor(i / 4) * (r / 4), r / 2 - 1.5, r / 4 - 1.5);
      }
    } else {
      g.save();
      g.translate(x, y);
      g.rotate(-t * 0.9);
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = ek === 'rain' ? 'rgba(96,165,250,.8)' : 'rgba(226,232,240,.8)';
        g.lineWidth = 2;
        g.beginPath();
        for (let a = 0; a < 4.5; a += 0.25) {
          const rr = (a / 4.5) * r,
            aa = a + (k * TAU) / 3;
          if (a === 0) g.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          else g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        g.stroke();
      }
      g.fillStyle = '#0b0f15';
      g.beginPath();
      g.arc(0, 0, 2.5, 0, TAU);
      g.fill();
      g.restore();
    }
  };
  if (mode === 'eoc') {
    // 主牆：災害態勢大螢幕
    const cx = W / 2;
    hqBox(g, cx - 70, 42, 140, 34, '#0a1220', '#f87171', 3);
    hazard(cx - 38, 59, 14);
    hqTxt(g, sdn || '災害', cx + 22, 52, '#fecaca', 8);
    const st = sd.cur.st || { n: 0, ok: 0 };
    hqTxt(g, '案件 ' + st.n + ' · 結案 ' + st.ok, cx + 22, 66, '#fca5a5', 7);
    // 聯合進駐席（兩排面向主螢幕）：各局處聯絡官（警察、國軍、電力、自來水、工務、社會）
    const AG = [
      ['警', '#1e3a8a', '#93c5fd'],
      ['軍', '#3f6212', '#bef264'],
      ['電', '#78350f', '#fde047'],
      ['水', '#0c4a6e', '#7dd3fc'],
      ['工', '#7c2d12', '#fdba74'],
      ['社', '#581c87', '#d8b4fe'],
    ];
    const dw = Math.min(70, (W - 60) / 3);
    AG.forEach(([lab, sl, tr], i) => {
      const x = cx + ((i % 3) - 1) * (dw + 12),
        y = 106 + Math.floor(i / 3) * 40;
      hqBox(g, x - dw / 2, y - 6, dw, 11, '#222a34', tr, 3);
      hqBox(g, x - 8, y - 4, 16, 4, '#0c1017', null, 1);
      hqBox(g, x + dw / 2 - 14, y - 4, 10, 7, '#e5e7eb', null, 1);
      hqTxt(g, lab, x + dw / 2 - 9, y - 0.5, '#111827', 6.5);
      hqDrawStaff(g, x, y + 15, { sleeve: sl, trim: tr, t, idx: i, busy: true });
      if ((Math.floor(t * 0.7) + i * 2) % 5 === 0) hqRing(g, x - dw / 2 + 6, y, t, tr);
    });
    // 指揮官（站在主螢幕旁指揮）
    hqDrawStaff(g, cx - 84, 64 + Math.sin(t * 0.4) * 3, {
      ang: Math.PI / 2,
      sleeve: '#1c4042',
      trim: '#f87171',
      t,
      idx: 9,
      chair: false,
      pose: 'point',
      badge: 'gold',
    });
    return;
  }
  // 平時／預警／收尾：中央分隊布建沙盤
  const mx = W * 0.4,
    my = 108,
    mw = Math.min(150, W * 0.46),
    mh = 62;
  g.fillStyle = '#0e1924';
  g.strokeStyle = warn ? '#f59e0b' : '#5dcaa5';
  g.lineWidth = 1.3;
  scRR(g, mx - mw / 2, my - mh / 2, mw, mh, 6);
  g.fill();
  g.stroke();
  const gridN = typeof N === 'number' && N > 0 ? N : 80;
  for (let i = 0; i < SPOT.length; i++) {
    const sp = SPOT[i];
    if (!sp || !sp.p) continue;
    const px = mx - mw / 2 + 12 + (sp.p[0] / gridN) * (mw - 24);
    const py = my - mh / 2 + 10 + (sp.p[1] / gridN) * (mh - 20);
    if (i < S.nst) {
      g.fillStyle = wrap ? '#a7f3d0' : '#34d399';
      g.beginPath();
      g.arc(px, py, 3, 0, TAU);
      g.fill();
      if (wrap && i % 3 === 0) hqTxt(g, '✓', px + 4, py - 3, '#6ee7b7', 6);
    } else if (i === S.nst) {
      const p = 0.55 + 0.45 * Math.sin(t * 5);
      g.fillStyle = `rgba(250,204,21,${p.toFixed(2)})`;
      g.beginPath();
      g.arc(px, py, 3.6, 0, TAU);
      g.fill();
    } else {
      g.fillStyle = 'rgba(148,163,184,.28)';
      g.beginPath();
      g.arc(px, py, 2, 0, TAU);
      g.fill();
    }
  }
  if (warn) hazard(mx + mw / 2 - 16, my - mh / 2 + 14, 10);
  hqDrawStaff(g, mx - 34, my - mh / 2 - 9, {
    ang: Math.PI,
    sleeve: '#1c4042',
    trim: warn ? '#fbbf24' : '#5dcaa5',
    t,
    idx: 1,
    busy: true,
    badge: 'gold',
  });
  hqDrawStaff(g, mx + 34, my + mh / 2 + 9, { sleeve: '#1f3654', trim: '#7db3e8', t, idx: 2, busy: true });
  if (wrap) {
    // 復原報告堆
    for (let k = 0; k < 4; k++) hqBox(g, mx - 10 + k * 3, my + mh / 2 - 12 - k * 2, 14, 10, '#e2e8f0', '#94a3b8', 1);
  }
  // 右側：防災物資儲備區（沙包、抽水機、發電機）；預警時人員把物資推往門口
  const sx = W * 0.8,
    sw = W - 14 - (sx - 30);
  hqZone(
    g,
    sx - 30,
    42,
    sw,
    124,
    '#1a1e24',
    warn ? 'rgba(251,191,36,.55)' : 'rgba(255,255,255,.12)',
    warn ? '物資前推' : '防災物資庫',
    warn ? '#fde68a' : '#94a3b8',
  );
  const stock = warn ? 4 : 7;
  for (let i = 0; i < stock; i++) {
    const x = sx - 22 + (i % 3) * 18,
      y = 64 + Math.floor(i / 3) * 18;
    if (i % 3 === 2)
      hqBox(g, x - 6, y - 6, 13, 11, '#1d4ed8', '#93c5fd', 2); // 抽水機
    else {
      g.fillStyle = '#a8a29e';
      for (let k = 0; k < 3; k++) {
        scRR(g, x - 7, y - 6 + k * 4, 14, 3.5, 1.5);
        g.fill();
      }
    }
  }
  if (warn) {
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.25 + i * 0.5) % 1,
        y = 112 + k * 46;
      hqDrawStaff(g, sx - 12 + i * 22, y, {
        ang: Math.PI,
        sleeve: '#1c4042',
        trim: '#fbbf24',
        t,
        idx: 3 + i,
        chair: false,
        pose: 'hold',
      });
      hqCrate(g, sx - 12 + i * 22, y + 9, 8, '#78716c');
    }
  } else
    hqDrawStaff(g, sx - 4, 140, {
      ang: Math.PI,
      sleeve: '#1c4042',
      trim: '#5dcaa5',
      t,
      idx: 3,
      chair: false,
      pose: 'hold',
    });
}

// 8) 火災預防科（prev）：左 危物安檢股（偵測器充電架、業者來電）／右 火調實驗室與宣導股
function drawDeptPrev(g, W, H, t) {
  const sub = typeof prevSub !== 'undefined' ? prevSub : 'haz';
  const hz = S.hz || { sites: [], dlg: [] };
  const fi = S.fi || /** @type {any} */ ({ cases: [], fx: [] });
  const sites = hz.sites || [],
    dlgN = (hz.dlg || []).length,
    caseN = (fi.cases || []).length,
    campN = (fi.fx || []).length,
    ev = fi.evt && typeof FI_EVT !== 'undefined' ? FI_EVT[fi.evt.k] : null;
  hqDeptShell(g, W, H, {
    accent: sub === 'fi' ? '#f59e0b' : '#38bdf8',
    wallTitle: '火災預防科 · ' + (sub === 'fi' ? '火災調查與宣導股' : '危物安檢與業者列管股'),
    wallSub: '列管場所 ' + sites.length + ' 處 · 待回覆來電 ' + dlgN + ' · 火調待結 ' + caseN,
    wallColor: sub === 'fi' ? '#f59e0b' : '#7db3e8',
    leftTxt: '安檢列管 ' + sites.length + ' 處 · 宣導專案 ' + campN + ' 項',
    rightTxt: dlgN
      ? '業者來電待處置 ' + dlgN
      : ev
        ? (ev.good ? '✨ ' : '') + ev.n + ' · 待回覆'
        : caseN
          ? '火調鑑定中 ' + caseN + ' 案'
          : '預防業務正常',
    rightColor: dlgN ? '#ef4444' : ev ? '#fbbf24' : caseN ? '#f59e0b' : '#5dcaa5',
  });
  const lx = 12,
    lw = Math.round(W * 0.46),
    rx = lx + lw + 8,
    rw = W - rx - 12;
  // ---- 左：危物安檢股 ----
  hqZone(
    g,
    lx,
    42,
    lw,
    124,
    sub === 'haz' ? 'rgba(56,189,248,.07)' : 'rgba(255,255,255,.025)',
    sub === 'haz' ? 'rgba(56,189,248,.5)' : 'rgba(255,255,255,.1)',
    '危物安檢股',
    '#7db3e8',
  );
  // 列管場所合規燈牆（2 列）
  const nS = Math.min(12, Math.max(6, sites.length));
  for (let i = 0; i < nS; i++) {
    const s = sites[i],
      x = lx + 8 + (i % 6) * ((lw - 16) / 6),
      y = 56 + Math.floor(i / 6) * 10;
    const c = !s ? '#334155' : s.comp >= 75 ? '#34d399' : s.comp >= 45 ? '#f59e0b' : '#ef4444';
    hqBox(g, x, y, (lw - 16) / 6 - 3, 6, c, null, 1.5);
  }
  // 氣體偵測器充電架（指示燈閃）
  const dy0 = 84;
  hqBox(g, lx + 8, dy0, lw * 0.46, 22, '#111827', '#475569', 2);
  for (let i = 0; i < 5; i++) {
    const x = lx + 12 + i * ((lw * 0.46 - 8) / 5);
    hqBox(g, x, dy0 + 4, 7, 13, '#facc15', '#713f12', 1.5);
    g.fillStyle = Math.sin(t * 3 + i * 1.3) > 0 ? '#22c55e' : '#14532d';
    g.fillRect(x + 2.5, dy0 + 6, 2, 2);
  }
  hqTxt(g, '偵測器充電架', lx + 8 + lw * 0.23, dy0 + 28, 'rgba(203,213,225,.6)', 7);
  // 安檢員：有業者來電時起身接電話（響鈴），否則校正偵測器
  const px = lx + lw * 0.76,
    py = 112;
  hqBox(g, px - 22, py - 14, 44, 12, '#222a34', dlgN ? '#ef4444' : '#7db3e8', 3);
  hqBox(g, px + 8, py - 12, 8, 7, '#0f172a', null, 1);
  if (dlgN) {
    hqRing(g, px + 12, py - 9, t, '#f87171');
    hqDrawStaff(g, px, py + 9, { sleeve: '#1f3654', trim: '#ef4444', t, idx: 1, chair: false, pose: 'phone' });
    hqBubble(g, px - 16, py - 20, t, '#fca5a5', String(Math.min(9, dlgN)), 1);
  } else hqDrawStaff(g, px, py + 9, { sleeve: '#1f3654', trim: '#7db3e8', t, idx: 1, busy: sub === 'haz' });
  hqTxt(g, dlgN ? '業者來電中' : '安檢承辦', px, py + 30, dlgN ? '#fca5a5' : 'rgba(203,213,225,.7)', 7);
  // 安全帽與檢查表
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.arc(lx + 20, 150, 5, 0, TAU);
  g.fill();
  hqBox(g, lx + 30, 145, 9, 11, '#e2e8f0', '#94a3b8', 1);

  // ---- 右：火調實驗室＋宣導股 ----
  hqZone(
    g,
    rx,
    42,
    rw,
    124,
    sub === 'fi' ? 'rgba(245,158,11,.07)' : 'rgba(255,255,255,.025)',
    sub === 'fi' ? 'rgba(245,158,11,.5)' : 'rgba(255,255,255,.1)',
    '火調實驗室 · 宣導股',
    '#f59e0b',
  );
  // 殘跡鑑定台（焦黑殘骸、證物袋；有案時餘燼紅光閃爍）
  const tx = rx + 8,
    tw = rw * 0.62;
  hqBox(g, tx, 56, tw, 34, '#cbd5e1', '#64748b', 2);
  if (caseN) {
    g.fillStyle = '#1c1917';
    g.beginPath();
    g.moveTo(tx + 8, 64);
    g.lineTo(tx + 22, 60);
    g.lineTo(tx + 30, 70);
    g.lineTo(tx + 20, 84);
    g.lineTo(tx + 9, 78);
    g.closePath();
    g.fill();
    const em = 0.35 + 0.35 * Math.sin(t * 7);
    g.fillStyle = 'rgba(249,115,22,' + em.toFixed(2) + ')';
    g.fillRect(tx + 16, 70, 3, 3);
    g.fillRect(tx + 21, 75, 2, 2);
    for (let i = 0; i < Math.min(4, caseN); i++) {
      hqBox(g, tx + 36 + (i % 2) * 12, 60 + Math.floor(i / 2) * 14, 10, 12, 'rgba(255,255,255,.75)', '#94a3b8', 1);
      g.fillStyle = '#facc15';
      g.fillRect(tx + 37 + (i % 2) * 12, 61 + Math.floor(i / 2) * 14, 8, 3);
    }
    // 鑑識人員（白色防護衣）
    hqDrawStaff(g, tx + tw / 2, 100, {
      sleeve: '#e5e7eb',
      trim: '#f59e0b',
      hair: '#3b82f6',
      t,
      idx: 2,
      chair: false,
      pose: 'hold',
    });
  } else hqTxt(g, '鑑定台清空', tx + tw / 2, 73, '#64748b', 7);
  // 顯微鏡
  const mcx = tx + tw + (rw - tw - 8) / 2;
  hqBox(g, mcx - 7, 60, 14, 18, '#1f2937', '#9ca3af', 2);
  g.fillStyle = '#9ca3af';
  g.beginPath();
  g.arc(mcx, 66, 3, 0, TAU);
  g.fill();
  // 宣導品區：吉祥物立牌＋宣導品紙箱（宣導中箱子減少、搬運）
  const ax = rx + 18,
    ay = 136;
  g.fillStyle = '#ef4444';
  g.beginPath();
  g.arc(ax, ay, 8, 0, TAU);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(ax - 3, ay - 2, 1.6, 0, TAU);
  g.arc(ax + 3, ay - 2, 1.6, 0, TAU);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(ax, ay + 1, 3.5, 0.2, Math.PI - 0.2);
  g.stroke();
  const boxes = Math.max(1, 5 - campN);
  for (let i = 0; i < boxes; i++) hqCrate(g, ax + 18 + (i % 3) * 11, ay - 4 + Math.floor(i / 3) * 11, 9, '#b45309');
  if (campN) {
    const k = (t * 0.3) % 1;
    hqDrawStaff(g, ax + 30 + k * (rw - 56), ay + 14, {
      ang: Math.PI / 2,
      sleeve: '#1f3654',
      trim: '#f59e0b',
      t,
      idx: 3,
      chair: false,
      pose: 'hold',
    });
  }
  // 社區事件：訪客在門口等候回覆
  if (ev) {
    hqGuest(g, rx + rw - 14, 150, -0.3, t, 4, 'hold');
    hqBubble(g, rx + rw - 12, 132, t, ev.good ? '#fde68a' : '#fdba74', '?', 3);
    g.font = '9px ' + FONT;
    g.textAlign = 'center';
    g.fillText(ev.ic, rx + rw - 28, 128);
  }
}

// 9) 督察室（insp）：遙測機櫃＋監看牆＋約談室
function drawDeptInsp(g, W, H, t) {
  const I = typeof INSP !== 'undefined' ? INSP : { err: [], stuck: [], fr: { n: 0, sum: 0, slow: 0 } };
  const errN = I.err.length,
    stuckN = I.stuck.length,
    lodN = typeof lodPending === 'function' ? lodPending() : 0,
    avgMs = I.fr.n ? I.fr.sum / I.fr.n : 16.7,
    fps = Math.min(120, Math.round(1000 / Math.max(8, avgMs)));
  const bad = errN > 0 || stuckN > 0 || lodN > 0;
  hqDeptShell(g, W, H, {
    accent: bad ? '#ef4444' : '#5dcaa5',
    wallTitle: '督察室 · 勤務稽核與職安調查中心',
    wallSub: '畫面 ~' + fps + ' FPS · 職安待辦 ' + lodN + ' · 異常 ' + errN + ' · 卡關 ' + stuckN,
    wallColor: bad ? '#f87171' : '#5dcaa5',
    leftTxt: '在席：督察長 1 · 職安督察員 ' + (lodN ? 2 : 1),
    rightTxt: lodN
      ? '傷亡調查待辦 ' + lodN + ' 件 · 專案會議中'
      : errN + stuckN > 0
        ? '發現 ' + (errN + stuckN) + ' 項 · 約談調查中'
        : '全系統健康無異常 · 例行監看',
    rightColor: bad ? '#f87171' : '#5dcaa5',
  });
  // 左側遙測機櫃
  const sx = 14,
    sy = 44,
    sw = Math.round(W * 0.26),
    sh = 120;
  hqBox(g, sx, sy, sw, sh, '#121822', bad ? 'rgba(239,68,68,.55)' : 'rgba(93,202,165,.4)', 4);
  hqTxt(g, '遙測機櫃', sx + sw / 2, sy + 8, bad ? '#f87171' : '#6ee7b7', 7.5);
  for (let r = 0; r < 5; r++) {
    const ry = sy + 18 + r * 19;
    hqBox(g, sx + 6, ry, sw - 12, 14, '#0b0f15', null, 2);
    for (let c = 0; c < 4; c++) {
      const blink = Math.sin(t * (bad ? 8 : 2.5) + r * 2 + c * 1.4) > -0.2;
      g.fillStyle = bad && r === 0 ? (blink ? '#ef4444' : '#7f1d1d') : blink ? '#34d399' : '#1e293b';
      g.beginPath();
      g.arc(sx + 14 + c * ((sw - 24) / 3), ry + 7, 2, 0, TAU);
      g.fill();
    }
  }
  // 中上：監看牆（6 格勤務畫面：車流移動、畫面雜訊；異常格閃紅）
  const mx = sx + sw + 10,
    mw = W - 14 - mx,
    tw = mw / 3;
  for (let i = 0; i < 6; i++) {
    const x = mx + (i % 3) * tw,
      y = 44 + Math.floor(i / 3) * 24,
      er = bad && i === 0 && Math.sin(t * 6) > 0;
    hqBox(g, x + 1, y, tw - 2, 21, '#0a0f16', er ? '#ef4444' : '#334155', 1.5);
    g.strokeStyle = 'rgba(148,163,184,.3)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + 3, y + 13);
    g.lineTo(x + tw - 3, y + 13);
    g.stroke();
    const k = (t * (0.2 + i * 0.05) + i * 0.3) % 1;
    g.fillStyle = i % 2 ? '#ef4444' : '#f1f5f9';
    g.fillRect(x + 3 + k * (tw - 10), y + 11, 5, 3);
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(x + 2, y + 2 + ((t * 30 + i * 7) % 16), tw - 4, 1);
    if (er) hqTxt(g, 'ERR', x + tw / 2, y + 7, '#fca5a5', 7);
  }
  // 下方：約談室（異常時兩人對坐、錄音燈閃；平時督察員監看畫面＋巡查）
  const cx = mx + mw / 2,
    cy = 130;
  if (bad) {
    hqBox(g, cx - 22, cy - 9, 44, 18, '#2a2f37', '#f87171', 3);
    g.fillStyle = Math.sin(t * 4) > 0 ? '#ef4444' : '#450a0a';
    g.beginPath();
    g.arc(cx + 14, cy, 2.4, 0, TAU);
    g.fill();
    g.fillStyle = '#e2e8f0';
    g.fillRect(cx - 12, cy - 5, 8, 9);
    hqDrawStaff(g, cx - 6, cy - 19, {
      ang: Math.PI,
      sleeve: '#1f2a44',
      trim: '#f59e0b',
      t,
      idx: 1,
      busy: true,
      badge: 'gold',
    });
    hqDrawStaff(g, cx + 2, cy + 19, { sleeve: '#3f3f46', trim: 'rgba(255,255,255,.2)', t, idx: 2, busy: false });
    hqBubble(g, cx + 20, cy + 6, t, '#fde68a', '?', 2);
    hqTxt(g, '約談室', cx - 34, cy + 22, '#fca5a5', 7);
  } else {
    hqDrawDesk(g, cx - mw * 0.2, 112, 50, 14, {
      accent: '#5dcaa5',
      t,
      idx: 1,
      busy: true,
      badge: 'gold',
      label: '監看席',
    });
    const k = Math.sin(t * 0.5) * 0.5 + 0.5;
    hqDrawStaff(g, cx + mw * 0.12 + k * mw * 0.2, 150, {
      ang: Math.PI / 2,
      sleeve: '#1f2a44',
      trim: '#7db3e8',
      t,
      idx: 2,
      chair: false,
      pose: 'hold',
    });
  }
}

// 統一入口：依目前局本部分頁繪製對應局處即時俯視圖
function drawHQDeptView(tab) {
  const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('hqDeptView'));
  if (!cv) return;
  const W = cv.clientWidth || 340,
    H = 196;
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
  if (tab === 'stats' || (tab === 'insp' && typeof inspSub !== 'undefined' && inspSub === 'stats'))
    drawDeptStats(g, W, H, t);
  else if (tab === 'sec') drawDeptSec(g, W, H, t);
  else if (tab === 'acct') drawDeptAcct(g, W, H, t);
  else if (tab === 'civil') drawDeptCivil(g, W, H, t);
  else if (tab === 'ems') drawDeptEms(g, W, H, t);
  else if (tab === 'rescue') drawDeptRescue(g, W, H, t);
  else if (tab === 'prev' || tab === 'haz' || tab === 'fi') drawDeptPrev(g, W, H, t);
  else if (tab === 'insp') drawDeptInsp(g, W, H, t);
  else drawDeptMgmt(g, W, H, t);
}
