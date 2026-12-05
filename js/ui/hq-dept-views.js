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
  const { ang = 0, sleeve = '#244166', trim = '#7db3e8', t = 0, idx = 0, busy = true, badge = '', chair = true } = opt;
  const sway = Math.sin(t * (busy ? 3.2 : 1.2) + idx * 1.9) * (busy ? 0.07 : 0.025);
  const armL = busy ? Math.sin(t * 9.5 + idx * 2.1) * 1.6 : 0;
  const armR = busy ? Math.cos(t * 9.5 + idx * 2.1) * 1.6 : 0;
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
  g.lineTo(-5, -9.5 + armL);
  g.moveTo(7, -1);
  g.lineTo(5, -9.5 + armR);
  g.stroke();
  g.fillStyle = '#e8c4a2';
  g.beginPath();
  g.arc(-5, -10 + armL, 1.8, 0, TAU);
  g.arc(5, -10 + armR, 1.8, 0, TAU);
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
  g.fillStyle = '#242220';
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

// 1) 執勤戰情室（stats）
function drawDeptStats(g, W, H, t) {
  const st =
    typeof statsEnsure === 'function'
      ? statsEnsure()
      : { tot: { ok: 0, fail: 0, arrN: 0, arrSum: 0 }, heat: {}, hist: [] };
  const T = st.tot || { ok: 0, fail: 0, arrN: 0, arrSum: 0 };
  const total = T.ok + T.fail;
  const rate = total ? Math.round((T.ok / total) * 100) : 100;
  const avgArr = T.arrN ? Math.round(T.arrSum / T.arrN) : 0;
  const heatOn = typeof mapHeatOn !== 'undefined' && mapHeatOn;
  hqDeptShell(g, W, H, {
    accent: heatOn ? '#f97316' : '#7db3e8',
    wallTitle: '執勤戰情分析室 · GIS 決策牆',
    wallSub: '累計 ' + total + ' 案 · 結案率 ' + rate + '% · 平均到場 ' + (avgArr ? avgArr + 's' : '—'),
    wallColor: heatOn ? '#fb923c' : '#7db3e8',
    leftTxt: '在席：戰情官 1 · 分析師 2 · AAR ' + (st.hist ? st.hist.length : 0) + ' 筆',
    rightTxt: heatOn ? '全市熱區圖層 啟用中' : '熱區圖層 待命',
    rightColor: heatOn ? '#fb923c' : '#9d9a92',
  });

  // 中央發光 GIS 熱區沙盤桌
  const tx = W * 0.37,
    ty = 104,
    tw = Math.min(138, W * 0.42),
    th = 66;
  g.fillStyle = '#121c27';
  g.strokeStyle = heatOn ? '#f97316' : 'rgba(125,179,232,.55)';
  g.lineWidth = heatOn ? 1.8 : 1.2;
  scRR(g, tx - tw / 2, ty - th / 2, tw, th, 6);
  g.fill();
  g.stroke();
  // 桌內網格
  g.strokeStyle = 'rgba(125,179,232,.14)';
  g.lineWidth = 0.7;
  for (let gx = tx - tw / 2 + 16; gx < tx + tw / 2; gx += 16) {
    g.beginPath();
    g.moveTo(gx, ty - th / 2 + 4);
    g.lineTo(gx, ty + th / 2 - 4);
    g.stroke();
  }
  for (let gy = ty - th / 2 + 14; gy < ty + th / 2; gy += 14) {
    g.beginPath();
    g.moveTo(tx - tw / 2 + 4, gy);
    g.lineTo(tx + tw / 2 - 4, gy);
    g.stroke();
  }
  // 繪製真實熱區點位
  const hKeys = Object.keys(st.heat || {});
  let maxH = 1;
  for (const k of hKeys) if (st.heat[k] > maxH) maxH = st.heat[k];
  const gridN = typeof N === 'number' && N > 0 ? N : 80;
  for (const k of hKeys) {
    const [bx, by] = k.split(',').map(Number);
    const px = tx - tw / 2 + 8 + ((bx * 3) / gridN) * (tw - 16);
    const py = ty - th / 2 + 8 + ((by * 3) / gridN) * (th - 16);
    const r = 3 + (st.heat[k] / maxH) * 6.5;
    const rg = g.createRadialGradient(px, py, 0.5, px, py, r);
    rg.addColorStop(0, heatOn ? 'rgba(249,115,22,.85)' : 'rgba(233,161,59,.7)');
    rg.addColorStop(1, 'rgba(249,115,22,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(px, py, r, 0, TAU);
    g.fill();
  }
  // 掃描線
  const sy = ty - th / 2 + 6 + ((t * 22) % (th - 12));
  g.strokeStyle = heatOn ? 'rgba(251,146,60,.45)' : 'rgba(125,179,232,.35)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(tx - tw / 2 + 4, sy);
  g.lineTo(tx + tw / 2 - 4, sy);
  g.stroke();

  // 圍桌戰情分析師
  hqDrawStaff(g, tx - 26, ty - th / 2 - 9, { ang: Math.PI, sleeve: '#1f3654', trim: '#7db3e8', t, idx: 1, busy: true });
  hqDrawStaff(g, tx + 24, ty + th / 2 + 9, {
    ang: 0,
    sleeve: '#1f3654',
    trim: '#f59e0b',
    t,
    idx: 2,
    busy: true,
    badge: 'gold',
  });

  // 右側 AAR 覆盤端末席
  hqDrawDesk(g, W * 0.8, 98, 56, 20, {
    accent: '#5dcaa5',
    label: 'AAR 覆盤席',
    t,
    idx: 3,
    busy: (st.hist && st.hist.length > 0) || S.inc.length > 0,
    papers: true,
  });
}

// 2) 秘書室（sec）
function drawDeptSec(g, W, H, t) {
  const dons = S.donations || [];
  const done = S.donDone || [];
  const donCh = typeof econDonChance === 'function' ? Math.round(econDonChance(S.rep) * 100) : 0;
  const hasSave = typeof saveRead === 'function' && !!saveRead();
  hqDeptShell(g, W, H, {
    accent: dons.length ? '#e9a13b' : '#7db3e8',
    wallTitle: '秘書室 · 捐贈辦理與檔案管制',
    wallSub: '日捐贈觸發率 ' + donCh + '% · 已受理捐贈 ' + done.length + ' 案',
    wallColor: dons.length ? '#f59e0b' : '#9ecbf2',
    leftTxt: '在席：主任秘書 1 · 行政承辦 2',
    rightTxt: dons.length ? '待審捐贈 ' + dons.length + ' 件' : '捐贈公文全數辦結',
    rightColor: dons.length ? '#f59e0b' : '#5dcaa5',
  });

  // 北側榮譽捐贈芳名牌列
  const px0 = 18;
  for (let i = 0; i < 8; i++) {
    const filled = i < done.length;
    g.fillStyle = filled ? 'rgba(245,158,11,.35)' : 'rgba(255,255,255,.05)';
    g.strokeStyle = filled ? '#f59e0b' : 'rgba(255,255,255,.1)';
    g.lineWidth = 0.8;
    scRR(g, px0 + i * 24, 43, 19, 9, 2);
    g.fill();
    g.stroke();
  }

  // 左側待辦捐贈收件長桌（依 dons.length 擺放實體黃色公文夾）
  const dx = W * 0.34,
    dy = 104,
    dw = 126,
    dh = 26;
  g.fillStyle = '#252b34';
  g.strokeStyle = dons.length ? '#f59e0b' : '#64748b';
  g.lineWidth = 1.2;
  scRR(g, dx - dw / 2, dy - dh / 2, dw, dh, 4);
  g.fill();
  g.stroke();
  for (let i = 0; i < Math.min(8, dons.length); i++) {
    const fx = dx - dw / 2 + 8 + i * 14;
    const pulse = 0.72 + 0.28 * Math.sin(t * 5 + i);
    g.fillStyle = `rgba(245,158,11,${pulse.toFixed(2)})`;
    scRR(g, fx, dy - 6, 10, 12, 1.5);
    g.fill();
    g.fillStyle = '#fef3c7';
    g.fillRect(fx + 2, dy - 3, 6, 1.5);
  }
  if (!dons.length) {
    g.font = '500 8.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(157,154,146,.55)';
    g.fillText('待審捐贈區 · 空置', dx, dy);
  }
  hqDrawStaff(g, dx - 28, dy + 22, {
    sleeve: '#2b3d54',
    trim: '#e9a13b',
    t,
    idx: 1,
    busy: dons.length > 0,
    badge: 'gold',
  });
  hqDrawStaff(g, dx + 28, dy + 22, { sleeve: '#25384f', trim: '#7db3e8', t, idx: 2, busy: dons.length > 0 });

  // 右側檔案室與存檔備份伺服器
  const sx = W * 0.8,
    sy = 64;
  g.fillStyle = '#151b24';
  g.strokeStyle = hasSave ? '#5dcaa5' : 'rgba(255,255,255,.15)';
  g.lineWidth = 1.1;
  scRR(g, sx - 28, sy - 14, 56, 26, 4);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = hasSave ? '#6ee7b7' : '#94a3b8';
  g.fillText(hasSave ? '檔案備份 已存' : '檔案室 待存', sx, sy - 4);
  for (let i = 0; i < 4; i++) {
    const on = hasSave && Math.sin(t * 4 + i * 1.7) > -0.3;
    g.fillStyle = on ? '#34d399' : '#334155';
    g.beginPath();
    g.arc(sx - 15 + i * 10, sy + 6, 2.2, 0, TAU);
    g.fill();
  }
  hqDrawDesk(g, sx, 122, 54, 18, {
    accent: '#5dcaa5',
    label: '文書歸檔席',
    t,
    idx: 3,
    busy: true,
    papers: true,
  });
}

// 3) 會計室（acct）
function drawDeptAcct(g, W, H, t) {
  const nextBud = typeof econDailyBudget === 'function' ? econDailyBudget(S.day + 1, S.rep, S.nst) : 0;
  const crashN = (S.crashLog || []).length;
  const lowMoney = S.money < 45000;
  hqDeptShell(g, W, H, {
    accent: lowMoney ? '#e2564f' : '#5dcaa5',
    wallTitle: '會計室 · 歲計預算與保險理賠',
    wallSub: '現有經費 ' + fmtMoney(S.money) + ' · 明日預估 ' + fmtMoney(nextBud),
    wallColor: lowMoney ? '#f87171' : '#6ee7b7',
    leftTxt: '在席：會計主任 1 · 佐理員 2',
    rightTxt: crashN ? '車損理賠紀錄 ' + crashN + ' 件' : '財務收支平穩',
    rightColor: crashN ? '#f59e0b' : '#5dcaa5',
  });

  // 左側經費金庫與資產能量柱
  const vx = 44,
    vy = 104;
  g.fillStyle = '#18202a';
  g.strokeStyle = lowMoney ? '#e2564f' : '#5dcaa5';
  g.lineWidth = 1.4;
  scRR(g, vx - 28, vy - 46, 56, 92, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#cbd5e1';
  g.fillText('歲計金庫', vx, vy - 41);
  const bars = Math.min(6, Math.max(1, Math.ceil(S.money / 80000)));
  for (let i = 0; i < 6; i++) {
    const on = i < bars;
    g.fillStyle = on ? (lowMoney ? '#ef4444' : '#34d399') : 'rgba(255,255,255,.07)';
    scRR(g, vx - 18, vy + 30 - i * 10, 36, 7, 2);
    g.fill();
  }

  // 右側 3 席帳務工作站
  hqDrawDesk(g, W * 0.44, 72, 56, 18, {
    accent: '#5dcaa5',
    label: '預算編列',
    t,
    idx: 1,
    busy: true,
    papers: true,
    badge: 'gold',
  });
  hqDrawDesk(g, W * 0.77, 72, 56, 18, {
    accent: crashN ? '#f59e0b' : '#7db3e8',
    label: '理賠稽核',
    t,
    idx: 2,
    busy: crashN > 0 || S.inc.length > 0,
    papers: true,
  });
  hqDrawDesk(g, W * 0.6, 134, 62, 18, {
    accent: '#6ee7b7',
    label: '出納憑證',
    t,
    idx: 3,
    busy: true,
  });
}

// 4) 民力運用科（civil）
function drawDeptCivil(g, W, H, t) {
  const gs =
    typeof hqGearStore === 'function'
      ? hqGearStore().fire
      : { helmet: 'en443', suit: 'en469', boots: 'f2a', pass: 'std', ldv: 'vol_none' };
  const cg = typeof civGlobalMetrics === 'function' ? civGlobalMetrics() : null;
  const c = typeof civEnsure === 'function' ? civEnsure() : null;
  const hasCrisis = !!(c && c.crisis);
  const leakWarn = !!(cg && (cg.u.leakRisk === 'high' || cg.r.leakRisk === 'high'));
  const drd = gs.suit === 'blend_drd';
  const volUp = (gs.ldv && gs.ldv !== 'vol_none') || !!(cg && (cg.u.maskEquipped || cg.r.maskEquipped));
  const specsOn = cg
    ? (cg.u.specs.ems || cg.r.specs.ems ? 1 : 0) +
      (cg.u.specs.resc || cg.r.specs.resc ? 1 : 0) +
      (cg.u.specs.log || cg.r.specs.log ? 1 : 0)
    : 0;
  hqDeptShell(g, W, H, {
    accent: hasCrisis ? '#e2564f' : '#e9a13b',
    wallTitle: '民力運用科 · 雙板塊義消治理中心',
    wallSub: cg
      ? '都市義消+ ' + cg.u.volpRate + '% · 鄉間義消+ ' + cg.r.volpRate + '% · 總隊關係 ' + cg.rel
      : drd
        ? 'DRD 複合防護服'
        : '義消裝備整備',
    wallColor: hasCrisis ? '#f87171' : '#f59e0b',
    leftTxt: '在席：民力科長 1 · 訓練／聯繫承辦 2',
    rightTxt: hasCrisis
      ? '⚠ 危機待裁示'
      : leakWarn
        ? '⚠ 資訊紅線警戒'
        : specsOn
          ? '專責分科 ' + specsOn + '/3 編成'
          : volUp
            ? '義消面罩 已列管'
            : '雙板塊常態運轉',
    rightColor: hasCrisis ? '#f87171' : leakWarn ? '#fbbf24' : '#5dcaa5',
  });

  // 左側：都市／鄉間雙板塊即時戰情看板＋專責裝備架
  const rx = 16,
    ry = 46,
    rw = Math.round(W * 0.48),
    rh = 116;
  g.fillStyle = '#141a22';
  g.strokeStyle = hasCrisis ? 'rgba(226,86,79,.75)' : 'rgba(233,161,59,.45)';
  g.lineWidth = 1.2;
  scRR(g, rx, ry, rw, rh, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = hasCrisis ? '#f87171' : '#f59e0b';
  g.fillText(hasCrisis ? '⚠ 民力急件待局長裁示' : '都市 / 鄉間義消態勢板', rx + rw / 2, ry + 5);

  if (cg) {
    const drawMiniBar = (x, y, w, val, col) => {
      g.fillStyle = '#253040';
      g.fillRect(x, y, w, 4);
      g.fillStyle = col;
      g.fillRect(x, y, Math.round((w * Math.min(100, Math.max(0, val))) / 100), 4);
    };
    const cols = [
      { nm: '都市', m: cg.u, bx: rx + 8 },
      { nm: '鄉間', m: cg.r, bx: rx + Math.round(rw / 2) + 4 },
    ];
    const bw = Math.round(rw / 2) - 16;
    for (const { nm, m, bx } of cols) {
      g.font = '600 8px ' + FONT;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillStyle = '#e2e8f0';
      g.fillText(nm + ' 義+' + m.volpRate + '%', bx, ry + 20);
      drawMiniBar(bx, ry + 33, bw, m.rel, m.rel <= 32 ? '#ef4444' : '#34d399');
      drawMiniBar(bx, ry + 41, bw, m.prof, '#f59e0b');
      drawMiniBar(bx, ry + 49, bw, m.info, m.leakRisk === 'high' ? '#ef4444' : '#38bdf8');
      drawMiniBar(bx, ry + 57, bw, m.youth, '#60a5fa');
    }
  }

  // 下方：專責分科與個人面罩指示燈
  g.fillStyle = '#0d1219';
  scRR(g, rx + 8, ry + 68, rw - 16, 40, 4);
  g.fill();
  const pulse = 0.55 + 0.45 * Math.sin(t * 6);
  const dots = [
    { label: '鳳凰', on: !!(cg && (cg.u.specs.ems || cg.r.specs.ems)), col: '#38bdf8' },
    { label: '搜義', on: !!(cg && (cg.u.specs.resc || cg.r.specs.resc)), col: '#f59e0b' },
    { label: '資通', on: !!(cg && (cg.u.specs.log || cg.r.specs.log)), col: '#5dcaa5' },
    { label: '面罩', on: volUp, col: drd ? '#fde68a' : '#a78bfa' },
  ];
  g.font = '600 8px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  dots.forEach(({ label, on, col }, idx) => {
    const dx = rx + 16 + (idx % 2) * (rw / 2 - 12);
    const dy = ry + 80 + Math.floor(idx / 2) * 16;
    g.fillStyle = on ? col : '#475569';
    g.beginPath();
    g.arc(dx, dy, 3, 0, TAU);
    g.fill();
    g.fillStyle = on ? '#e2e8f0' : '#64748b';
    g.fillText(label, dx + 6, dy);
  });

  // 危機／外洩警示燈
  if (hasCrisis || leakWarn) {
    g.fillStyle = `rgba(239,68,68,${pulse.toFixed(2)})`;
    g.beginPath();
    g.arc(rx + rw - 10, ry + 10, 4, 0, TAU);
    g.fill();
  }

  // 右側兩名承辦員
  hqDrawDesk(g, W * 0.76, 72, 64, 18, {
    accent: hasCrisis ? '#e2564f' : '#e9a13b',
    label: '總隊聯繫席',
    t,
    idx: 1,
    busy: true,
    badge: 'gold',
  });
  hqDrawDesk(g, W * 0.76, 132, 64, 18, {
    accent: '#7db3e8',
    label: '專訓編組席',
    t,
    idx: 2,
    busy: S.inc.length > 0 || hasCrisis,
    papers: true,
  });
}

// 5) 緊急救護科（ems）
function drawDeptEms(g, W, H, t) {
  let tot = 0,
    idle = 0,
    tp = 0,
    emsCalls = 0;
  for (const u of S.units) {
    if (u.code === '91' || u.code === '95' || u.code === '99') {
      tot++;
      if (u.st === 'idle') idle++;
    }
  }
  for (let i = 0; i < S.nst; i++) tp += S.tp[i] || 0;
  for (const inc of S.inc) if (KIND[inc.k].cls === '救護' || inc.pm.ohca) emsCalls++;
  const eg = typeof hqGearStore === 'function' ? hqGearStore().ems : {};
  const hasVest = eg && eg.vest && eg.vest !== 'none';

  hqDeptShell(g, W, H, {
    accent: '#38bdf8',
    wallTitle: '緊急救護科 · EMS 醫療指導室',
    wallSub: '救護車待命 ' + idle + '/' + tot + ' 輛 · 全市 EMT-P ' + tp + ' 名',
    wallColor: '#38bdf8',
    leftTxt: '在席：救護科長 1 · 醫療指導員 2',
    rightTxt: emsCalls ? '救護勤務 ' + emsCalls + ' 件進行中' : '救護量能充裕',
    rightColor: emsCalls ? '#38bdf8' : '#5dcaa5',
  });

  // 心電圖動態監測窗（北牆右端）
  g.save();
  const ex = W - 82,
    ey = 23;
  g.strokeStyle = '#34d399';
  g.lineWidth = 1.2;
  g.beginPath();
  for (let i = 0; i <= 56; i += 2) {
    const ph = ((i / 56 + t * 0.65) % 1) * 10;
    let dy = 0;
    if (ph > 4.2 && ph < 4.7) dy = -6.5;
    else if (ph >= 4.7 && ph < 5.1) dy = 4.5;
    else if (ph > 5.4 && ph < 6.0) dy = -2.2;
    if (i === 0) g.moveTo(ex + i, ey + dy);
    else g.lineTo(ex + i, ey + dy);
  }
  g.stroke();
  g.restore();

  // 左側救護衛材整備桌與防刺背心架
  const bx = 20,
    by = 50,
    bw = Math.round(W * 0.4),
    bh = 110;
  g.fillStyle = '#13202a';
  g.strokeStyle = 'rgba(56,189,248,.42)';
  g.lineWidth = 1.1;
  scRR(g, bx, by, bw, bh, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#38bdf8';
  g.fillText('ALS 衛材與救護防護整備台', bx + bw / 2, by + 6);
  // 醫療急救箱（紅十字）
  g.fillStyle = '#e2e8f0';
  scRR(g, bx + 14, by + 26, 36, 24, 3);
  g.fill();
  g.fillStyle = '#ef4444';
  g.fillRect(bx + 29, by + 31, 6, 14);
  g.fillRect(bx + 25, by + 35, 14, 6);
  // 生理監視器／AED
  g.fillStyle = '#0f172a';
  g.strokeStyle = '#34d399';
  scRR(g, bx + bw - 50, by + 26, 36, 24, 3);
  g.fill();
  g.stroke();
  g.fillStyle = '#34d399';
  g.font = '700 7.5px ' + FONT;
  g.fillText('AED', bx + bw - 32, by + 34);
  // 防刺背心／救護防護槽
  g.fillStyle = hasVest ? 'rgba(56,189,248,.22)' : 'rgba(255,255,255,.04)';
  g.strokeStyle = hasVest ? '#38bdf8' : 'rgba(255,255,255,.12)';
  scRR(g, bx + 12, by + 62, bw - 24, 36, 4);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.fillStyle = hasVest ? '#bae6fd' : '#94a3b8';
  g.fillText(hasVest ? '防刺背心與進階衛材 已配發' : '標準救護防護整備中', bx + bw / 2, by + 75);

  // 右側兩名救護指導官
  hqDrawDesk(g, W * 0.72, 72, 64, 18, {
    accent: '#38bdf8',
    label: '品管指導席',
    sleeve: '#15544d',
    badge: 'med',
    t,
    idx: 1,
    busy: emsCalls > 0,
  });
  hqDrawDesk(g, W * 0.72, 132, 64, 18, {
    accent: '#5dcaa5',
    label: 'EMT-P 培訓',
    sleeve: '#15544d',
    badge: 'med',
    t,
    idx: 2,
    busy: true,
    papers: true,
  });
}

// 6) 災害搶救科（rescue）
function drawDeptRescue(g, W, H, t) {
  let tot = 0,
    idle = 0,
    frCalls = 0;
  for (const u of S.units) {
    if (u.code !== '91' && u.code !== '95' && u.code !== '99') {
      tot++;
      if (u.st === 'idle') idle++;
    }
  }
  for (const inc of S.inc) if (KIND[inc.k].cls !== '救護') frCalls++;

  hqDeptShell(g, W, H, {
    accent: '#e2564f',
    wallTitle: '災害搶救科 · 車輛整備與戰術規劃',
    wallSub: '救災車輛待命 ' + idle + '/' + tot + ' 輛 · 轄區分隊 ' + S.nst + ' 處',
    wallColor: '#f87171',
    leftTxt: '在席：搶救科長 1 · 車輛技士 2',
    rightTxt: frCalls ? '火警／救助 ' + frCalls + ' 件搶救中' : '救災車隊全線待命',
    rightColor: frCalls ? '#f87171' : '#5dcaa5',
  });

  // 中央大型藍圖製圖桌（消防水箱車俯視設計圖）
  const bx = W * 0.36,
    by = 104,
    bw = Math.min(138, W * 0.42),
    bh = 68;
  g.fillStyle = '#10243d';
  g.strokeStyle = '#60a5fa';
  g.lineWidth = 1.3;
  scRR(g, bx - bw / 2, by - bh / 2, bw, bh, 5);
  g.fill();
  g.stroke();
  // 藍圖網格
  g.strokeStyle = 'rgba(147,197,253,.14)';
  g.lineWidth = 0.6;
  for (let gx = bx - bw / 2 + 12; gx < bx + bw / 2; gx += 12) {
    g.beginPath();
    g.moveTo(gx, by - bh / 2 + 3);
    g.lineTo(gx, by + bh / 2 - 3);
    g.stroke();
  }
  // 繪製俯視消防車藍圖剪影
  g.fillStyle = 'rgba(239,68,68,.75)';
  g.strokeStyle = '#fef2f2';
  g.lineWidth = 1;
  scRR(g, bx - 36, by - 13, 72, 26, 4);
  g.fill();
  g.stroke();
  // 駕駛室與捲門器材箱
  g.fillStyle = '#0f172a';
  g.fillRect(bx + 18, by - 10, 12, 20);
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.strokeRect(bx - 28, by - 9, 40, 18);
  // 頂部警示燈條微閃
  const fl = Math.sin(t * 9) > 0;
  g.fillStyle = fl ? '#ef4444' : '#38bdf8';
  g.fillRect(bx + 14, by - 11, 3, 10);
  g.fillStyle = fl ? '#38bdf8' : '#ef4444';
  g.fillRect(bx + 14, by + 1, 3, 10);
  g.font = '600 7.5px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#93c5fd';
  g.fillText('SPEC · 消防車輛編裝藍圖', bx, by + 18);

  hqDrawStaff(g, bx - 26, by - bh / 2 - 9, { ang: Math.PI, sleeve: '#3b242a', trim: '#f87171', t, idx: 1, busy: true });
  hqDrawStaff(g, bx + 26, by + bh / 2 + 9, {
    ang: 0,
    sleeve: '#223b59',
    trim: '#e9a13b',
    t,
    idx: 2,
    busy: true,
    badge: 'gold',
  });

  // 右側裝備與戰備檢查席
  hqDrawDesk(g, W * 0.79, 98, 56, 20, {
    accent: '#f87171',
    label: '搶救整備席',
    t,
    idx: 3,
    busy: frCalls > 0 || true,
    papers: true,
  });
}

// 7) 災害管理科 / EOC 應變中心（mgmt）
function drawDeptMgmt(g, W, H, t) {
  const sd = S.sday || {};
  const eoc = !!(sd.cur || sd.warn || sd.wrap);
  const eocTxt = sd.cur
    ? '一級應變中心 開設中'
    : sd.warn
      ? '二級預警應變 整備中'
      : sd.wrap
        ? '災後復原收尾中'
        : '平時減災與分隊規劃';
  hqDeptShell(g, W, H, {
    accent: eoc ? '#ef4444' : '#5dcaa5',
    wallTitle: eoc ? '災害應變中心（EOC）· 聯合開設' : '災害管理科 · 分隊布建與減災室',
    wallSub: eocTxt + ' · 現役分隊 ' + S.nst + '/' + SPOT.length,
    wallColor: eoc ? '#f87171' : '#5dcaa5',
    leftTxt: eoc ? '進駐：指揮官 1 · 跨局處聯絡官 4' : '在席：災管科長 1 · 規劃員 2',
    rightTxt: eoc ? '警戒應變模式' : '全市常態整備',
    rightColor: eoc ? '#ef4444' : '#5dcaa5',
    alertTint: eoc ? `rgba(239,68,68,${(0.05 + 0.03 * Math.sin(t * 4)).toFixed(3)})` : null,
  });

  // 中央港都分隊布建沙盤桌
  const mx = W * 0.44,
    my = 104,
    mw = Math.min(156, W * 0.48),
    mh = 68;
  g.fillStyle = '#0e1924';
  g.strokeStyle = eoc ? '#ef4444' : '#5dcaa5';
  g.lineWidth = 1.3;
  scRR(g, mx - mw / 2, my - mh / 2, mw, mh, 6);
  g.fill();
  g.stroke();
  // 繪製已建分隊（綠點）與下一個預定分隊（閃爍黃點）
  const gridN = typeof N === 'number' && N > 0 ? N : 80;
  for (let i = 0; i < SPOT.length; i++) {
    const sp = SPOT[i];
    if (!sp || !sp.p) continue;
    const px = mx - mw / 2 + 12 + (sp.p[0] / gridN) * (mw - 24);
    const py = my - mh / 2 + 10 + (sp.p[1] / gridN) * (mh - 20);
    if (i < S.nst) {
      g.fillStyle = '#34d399';
      g.beginPath();
      g.arc(px, py, 3, 0, TAU);
      g.fill();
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
  // 應變中心開設時顯示氣象／震波雷達掃描圈
  if (eoc) {
    const r = 10 + ((t * 24) % 28);
    g.strokeStyle = 'rgba(248,113,113,.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(mx, my, r, 0, TAU);
    g.stroke();
  }

  // 圍桌進駐人員（平時 2 人，EOC 開設增為 4 人）
  hqDrawStaff(g, mx - 34, my - mh / 2 - 9, {
    ang: Math.PI,
    sleeve: '#1c4042',
    trim: eoc ? '#f87171' : '#5dcaa5',
    t,
    idx: 1,
    busy: true,
    badge: 'gold',
  });
  hqDrawStaff(g, mx + 34, my + mh / 2 + 9, { ang: 0, sleeve: '#1f3654', trim: '#7db3e8', t, idx: 2, busy: true });
  if (eoc) {
    hqDrawStaff(g, mx + 34, my - mh / 2 - 9, {
      ang: Math.PI,
      sleeve: '#472a22',
      trim: '#f59e0b',
      t,
      idx: 3,
      busy: true,
    });
    hqDrawStaff(g, mx - 34, my + mh / 2 + 9, { ang: 0, sleeve: '#2b334d', trim: '#38bdf8', t, idx: 4, busy: true });
  }

  // 右側無線電與氣象監看台
  hqDrawDesk(g, W * 0.84, 100, 48, 18, {
    accent: eoc ? '#f59e0b' : '#7db3e8',
    label: eoc ? '應變聯絡' : '氣象監看',
    t,
    idx: 5,
    busy: eoc || S.inc.length > 0,
  });
}

// 8) 火災預防科（prev — 同步 prevSub：haz 危物安檢 / fi 火調宣導）
function drawDeptPrev(g, W, H, t) {
  const sub = typeof prevSub !== 'undefined' ? prevSub : 'haz';
  const hz = S.hz || { sites: [], dlg: [] };
  const fi = S.fi || { cases: [], fx: [] };
  const sites = hz.sites || [],
    dlgN = (hz.dlg || []).length,
    caseN = (fi.cases || []).length,
    campN = (fi.fx || []).length;

  hqDeptShell(g, W, H, {
    accent: sub === 'fi' ? '#f59e0b' : '#38bdf8',
    wallTitle: '火災預防科 · ' + (sub === 'fi' ? '火災調查與宣導股' : '危物安檢與業者列管股'),
    wallSub: '列管場所 ' + sites.length + ' 處 · 待回覆來電 ' + dlgN + ' · 火調待結 ' + caseN,
    wallColor: sub === 'fi' ? '#f59e0b' : '#7db3e8',
    leftTxt: '安檢列管 ' + sites.length + ' 處 · 宣導專案 ' + campN + ' 項',
    rightTxt: dlgN ? '業者來電待處置 ' + dlgN : caseN ? '火調報告待審 ' + caseN : '預防業務正常',
    rightColor: dlgN ? '#ef4444' : caseN ? '#f59e0b' : '#5dcaa5',
  });

  // 左半區：危物安檢列管牆（12 場所合規狀態燈矩陣）
  const lx = 12,
    lw = Math.round(W * 0.45),
    rx = lx + lw + 8,
    rw = W - rx - 12;
  g.fillStyle = sub === 'haz' ? 'rgba(56,189,248,.07)' : 'rgba(255,255,255,.025)';
  g.strokeStyle = sub === 'haz' ? 'rgba(56,189,248,.5)' : 'rgba(255,255,255,.1)';
  g.lineWidth = sub === 'haz' ? 1.3 : 1;
  scRR(g, lx, 44, lw, 122, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#7db3e8';
  g.fillText('危物安檢合規燈牆', lx + lw / 2, 48);
  for (let i = 0; i < Math.min(12, Math.max(6, sites.length)); i++) {
    const s = sites[i];
    const col = i % 4,
      row = i >> 2;
    const bx = lx + 14 + col * ((lw - 28) / 3);
    const by = 64 + row * 12;
    const c = !s ? '#334155' : s.comp >= 75 ? '#34d399' : s.comp >= 45 ? '#f59e0b' : '#ef4444';
    g.fillStyle = c;
    scRR(g, bx - 9, by, 18, 7, 2);
    g.fill();
  }
  hqDrawDesk(g, lx + lw / 2, 122, 58, 17, {
    accent: dlgN ? '#ef4444' : '#7db3e8',
    label: dlgN ? '安檢·來電中' : '安檢股',
    t,
    idx: 1,
    busy: sub === 'haz' || dlgN > 0,
    papers: true,
  });

  // 右半區：火調跡證台與宣導股
  g.fillStyle = sub === 'fi' ? 'rgba(245,158,11,.07)' : 'rgba(255,255,255,.025)';
  g.strokeStyle = sub === 'fi' ? 'rgba(245,158,11,.5)' : 'rgba(255,255,255,.1)';
  g.lineWidth = sub === 'fi' ? 1.3 : 1;
  scRR(g, rx, 44, rw, 122, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#f59e0b';
  g.fillText('火調跡證與宣導股', rx + rw / 2, 48);
  // 跡證採樣桌
  g.fillStyle = '#181e27';
  g.strokeStyle = caseN ? '#f59e0b' : 'rgba(255,255,255,.14)';
  scRR(g, rx + 12, 62, rw - 24, 30, 3);
  g.fill();
  g.stroke();
  for (let i = 0; i < Math.min(5, caseN); i++) {
    g.fillStyle = '#fbbf24';
    g.fillRect(rx + 20 + i * 18, 70, 10, 13);
  }
  if (!caseN) {
    g.font = '500 8px ' + FONT;
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(157,154,146,.55)';
    g.fillText(campN ? '宣導執行中 (' + campN + ')' : '跡證台清空', rx + rw / 2, 77);
  }
  hqDrawDesk(g, rx + rw / 2, 122, 58, 17, {
    accent: '#f59e0b',
    label: '火調股',
    t,
    idx: 2,
    busy: sub === 'fi' || caseN > 0 || campN > 0,
  });
}

// 9) 督察室（insp）
function drawDeptInsp(g, W, H, t) {
  const I = typeof INSP !== 'undefined' ? INSP : { err: [], stuck: [], fr: { n: 0, sum: 0, slow: 0 } };
  const errN = I.err.length,
    stuckN = I.stuck.length,
    avgMs = I.fr.n ? I.fr.sum / I.fr.n : 16.7,
    fps = Math.min(120, Math.round(1000 / Math.max(8, avgMs)));
  const bad = errN > 0 || stuckN > 0;

  hqDeptShell(g, W, H, {
    accent: bad ? '#ef4444' : '#5dcaa5',
    wallTitle: '督察室 · 勤務稽核與系統體檢中心',
    wallSub: '畫面 ~' + fps + ' FPS · 異常 ' + errN + ' · 卡關 ' + stuckN + ' · 緩幀 ' + I.fr.slow,
    wallColor: bad ? '#f87171' : '#5dcaa5',
    leftTxt: '在席：督察長 1 · 稽核督察員 1',
    rightTxt: bad ? '發現 ' + (errN + stuckN) + ' 項待檢異常' : '全系統健康無異常',
    rightColor: bad ? '#f87171' : '#5dcaa5',
  });

  // 左側稽核主機與狀態燈柱
  const sx = 20,
    sy = 48,
    sw = Math.round(W * 0.34),
    sh = 114;
  g.fillStyle = '#121822';
  g.strokeStyle = bad ? 'rgba(239,68,68,.55)' : 'rgba(93,202,165,.4)';
  g.lineWidth = 1.2;
  scRR(g, sx, sy, sw, sh, 5);
  g.fill();
  g.stroke();
  g.font = '600 8px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = bad ? '#f87171' : '#6ee7b7';
  g.fillText('執勤遙測機櫃', sx + sw / 2, sy + 6);
  for (let r = 0; r < 4; r++) {
    const ry = sy + 24 + r * 20;
    g.fillStyle = '#0b0f15';
    scRR(g, sx + 9, ry, sw - 18, 14, 2.5);
    g.fill();
    for (let c = 0; c < 4; c++) {
      const blink = Math.sin(t * (bad ? 8 : 2.5) + r * 2 + c * 1.4) > -0.2;
      g.fillStyle = bad && r === 0 ? (blink ? '#ef4444' : '#7f1d1d') : blink ? '#34d399' : '#1e293b';
      g.beginPath();
      g.arc(sx + 18 + c * 14, ry + 7, 2.2, 0, TAU);
      g.fill();
    }
  }

  // 右側兩名督察員審閱監控畫面
  hqDrawDesk(g, W * 0.69, 72, 72, 18, {
    accent: bad ? '#f87171' : '#5dcaa5',
    label: '勤務稽核席',
    t,
    idx: 1,
    busy: true,
    badge: 'gold',
  });
  hqDrawDesk(g, W * 0.69, 132, 72, 18, {
    accent: '#7db3e8',
    label: '系統巡檢席',
    t,
    idx: 2,
    busy: bad || S.inc.length > 0,
    papers: true,
  });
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
