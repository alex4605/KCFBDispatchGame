// 戰術指揮繪製：車輛旁作業動畫
// (1) 停車整裝：器材箱捲門拉開，隊員在車側取器材、背氣瓶、戴面罩
// (2) 佈線出水：機關員在車尾幫浦操作面板前操作，面板儀表燈亮、引擎排氣
// (3) 充填換瓶：器材箱打開取備用瓶
'use strict';
// 會開器材箱的車種外型
const TAC_CMP_ST = { pump: 1, rescue: 1, tank: 1, hazmat: 1, fan: 1, aerial: 1, platform: 1 };
// 車輛位置與朝向（tacDrawVehicles 每幀寫入 TAC.tv）：bs 為建物方向在車輛座標系（車頭 +x）中的 y 符號
const TAC_BS = { n: -1, s: 1, w: 1, e: -1 };
function tacVehFrame(v) {
  const ax = v.vert ? 0 : -1,
    ay = v.vert ? -1 : 0,
    sx = v.vert ? 1 : 0,
    sy = v.vert ? 0 : -1,
    bs = TAC_BS[v.s] || 1;
  return {
    x: v.x,
    y: v.y,
    len: v.len,
    wid: v.wid,
    ax,
    ay,
    sx,
    sy,
    bs,
    // 車輛座標 (fx,fy) → 畫面座標
    at: (fx, fy) => [v.x + ax * fx + sx * fy, v.y + ay * fx + sy * fy],
    ang: Math.atan2(ay, ax),
  };
}
// 小組是否在車旁整裝（尚未整裝完成、還沒入室）
const tacGearing = (B, q) =>
  !tacIn(q) && !tacReady(q) && q.f < 0 && !q.epa && q.ty !== 'ladder' && q.ty !== 'robot' && q.ty !== 'boat';
// 整裝進度 0~1
function tacGearP(B, q) {
  const dur = Math.max(
    2,
    (typeof tacDressN === 'function' ? tacDressN(B, q) : 4) + (q.off ? (q.offD || 18) / (B.st.stage ? 18 : 12) : 0),
  );
  return Math.max(0, Math.min(1, 1 - (q.rdy - S.t) / dur));
}
// 車上幫浦是否運轉（有水線由此車供水、或佔用消防栓供水）
function tacPumping(B, u) {
  if (!CODE[u.code] || !CODE[u.code].cap) return false;
  if (B.sq.some((q) => q.line && q.lu === u.id && !q.down)) return true;
  return !!(
    B.hyd &&
    B.sq.some((q) => q.u === u.id && q.ty === 'pump' && q.tside === B.hyd.side && !q.tmv && B.sq.some((y) => y.line))
  );
}
// 小組整裝時在車側的中心位置（tacSqPos 用）
function tacGearCtr(q, fr) {
  const v = TAC.tv && TAC.tv[q.u];
  if (!v) return null;
  const F = tacVehFrame(v);
  return F.at(-v.len * 0.12, F.bs * (v.wid / 2 + fr * 1.8));
}
// 整裝中的第 i 名隊員：位置、朝向、動作
function tacGearMember(B, q, i, n, fr, T) {
  const v = TAC.tv && TAC.tv[q.u];
  if (!v) return null;
  const F = tacVehFrame(v),
    p = tacGearP(B, q),
    seed = tacUidN(q.u);
  const along = -v.len * 0.12 + (i - (n - 1) / 2) * Math.min(v.len * 0.2, fr * 3.2),
    lat = F.bs * (v.wid / 2 + fr * 1.6);
  const done = p > (i + 1) / (n + 1); // 依序完成著裝
  const ph = (T * 0.35 + i * 0.37 + seed * 0.13) % 1;
  const toTruck = F.ang + (F.bs > 0 ? -Math.PI / 2 : Math.PI / 2),
    away = toTruck + Math.PI;
  let act = '',
    pose = '',
    a = toTruck,
    cyl = 0,
    dx = 0;
  if (!done) {
    if (ph < 0.45) {
      pose = 'hands';
      cyl = 1;
    } // 伸手進器材箱取器材
    else if (ph < 0.8) {
      act = 'dress';
      cyl = 2;
      a = away;
    } // 抬起氣瓶背上
    else {
      pose = 'carry';
      a = away;
      dx = Math.sin(ph * TAU * 2) * fr * 0.4;
      cyl = 1;
    }
  } // 搬器材到車旁
  else if (i === 0 && n > 1 && ph < 0.5) {
    act = 'radio';
    a = away;
  } // 隊長回報、交 passkey
  else {
    act = ph < 0.5 ? 'mask' : 'dress';
    a = away;
  } // 已背氣瓶：戴面罩、互相檢查背架
  const [x, y] = F.at(along + dx, lat);
  // 地上的氣瓶（還沒背上時放在腳邊）
  const cp = cyl === 1 ? F.at(along + fr * 0.9, F.bs * (v.wid / 2 + fr * 0.6)) : null;
  return { x, y, a, act, pose, scba: done || cyl === 2, cyl: cp };
}
// 地上的空氣呼吸器（黃色氣瓶＋黑色背架）
function tacScbaProp(g, x, y, r, a) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(-r * 0.9 + 1, -r * 0.32 + 1, r * 1.8, r * 0.64);
  g.fillStyle = '#1f2328';
  g.fillRect(-r * 0.95, -r * 0.36, r * 1.9, r * 0.72);
  g.fillStyle = '#facc15';
  scRR(g, -r * 0.85, -r * 0.26, r * 1.6, r * 0.52, r * 0.25);
  g.fill();
  g.fillStyle = '#9ca3af';
  g.fillRect(r * 0.75, -r * 0.12, r * 0.25, r * 0.24);
  g.restore();
}
// 救護車組員：站在車尾後門。BLS 2 人；ALS 3 人（第一員為高級救護技術員，金色肩章＋ALS 臂章）；
// 鳳凰救護義消協勤時最後一員為義消（橘色反光背心、橘帽、攜鏟式擔架）。裝載傷患時兩人抬擔架上車
function tacAmbOps(g, u, v, T, fr) {
  const n = Math.max(2, Math.min(4, u.crew || 2)),
    hl = v.len / 2,
    hw = v.wid / 2,
    als = u.mode === 'ALS',
    load = u.load > 0;
  // 後門左右打開
  g.fillStyle = '#e5e7eb';
  g.fillRect(-hl - fr * 0.9, -hw - fr * 0.1, fr * 0.9, fr * 0.22);
  g.fillRect(-hl - fr * 0.9, hw - fr * 0.12, fr * 0.9, fr * 0.22);
  // 站位（車尾後方，面向車尾）：待命時散開；裝載時兩人在擔架兩側抬、其餘殿後
  const P = load
    ? [
        [-hl - fr * 2.4, -fr * 1.5],
        [-hl - fr * 2.4, fr * 1.5],
        [-hl - fr * 5.0, 0],
        [-hl - fr * 5.0, fr * 2.2],
      ]
    : [
        [-hl - fr * 3.8, 0],
        [-hl - fr * 1.9, -fr * 1.7],
        [-hl - fr * 1.9, fr * 1.7],
        [-hl - fr * 3.8, fr * 2.6],
      ];
  // BLS 二人站兩側（i=0 不站中間）
  const pos = (i) => (n === 2 && !load ? P[i + 1] : P[i]);
  for (let i = 0; i < n; i++) {
    const emsR = u.volEms && i === n - 1 ? 'vol' : als && i === 0 ? 'als' : '';
    const [x, y] = pos(i),
      side = y < 0 ? -1 : y > 0 ? 1 : 0;
    tacMan(g, x, y, fr, '#f3c43b', load && i < 2 ? side * (Math.PI / 2) * -1 : side * -0.35, {
      role: 'ems',
      emsR,
      kit: load && i < 2 ? undefined : emsR === 'vol' ? 4 : emsR === 'als' ? 1 : i === 1 ? 0 : 2,
      pose: load && i < 2 ? 'carry' : '',
      act: !load && i === 0 && (T + u.id) % 6 < 2 ? 'radio' : '',
      t: T + i * 0.4 + u.id * 0.2,
    });
  }
  if (load) {
    // 擔架床與傷患（往車尾推入）
    const sx = -hl - fr * 2.4 + Math.sin(T * 1.4 + u.id) * fr * 0.25;
    g.fillStyle = '#94a3b8';
    g.fillRect(sx - fr * 1.8, -fr * 0.7, fr * 3.6, fr * 1.4);
    g.fillStyle = '#f8fafc';
    g.fillRect(sx - fr * 1.5, -fr * 0.55, fr * 3.0, fr * 1.1);
    g.fillStyle = '#e8b796';
    g.beginPath();
    g.arc(sx + fr * 1.0, 0, fr * 0.42, 0, TAU);
    g.fill();
  }
}
// 車輛座標系內（已平移旋轉、車頭 +x）的作業繪製：器材箱、幫浦面板、機關員
function tacVehOps(g, inc, B, u, v, T, fr) {
  if (isAmb(u)) {
    if (!B.sq.some((q) => q.u === u.id)) tacAmbOps(g, u, v, T, fr); // 已編成徒步救護組（精神急症）時由小組繪製
    return;
  }
  const st = TAC_VSTYLE[u.code];
  if (!TAC_CMP_ST[st]) return;
  const L = v.len,
    W = v.wid,
    hl = L / 2,
    hw = W / 2,
    bs = TAC_BS[v.s] || 1;
  const qs = B.sq.filter((q) => q.u === u.id);
  const gear = qs.some((q) => tacGearing(B, q)),
    refill = qs.some((q) => !tacIn(q) && q.refill && q.air < 1 && q.f < 0);
  const pump = tacPumping(B, u);
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  // 器材箱捲門：駕駛艙後方到車尾分 3～4 門
  if (gear || refill) {
    const cabL = Math.min(L * 0.24, W * 1.15),
      x0 = -hl + L * 0.05,
      x1 = hl - cabL - L * 0.04,
      nd = L > W * 3.6 ? 4 : 3,
      dw = (x1 - x0) / nd,
      dep = W * 0.24;
    for (let k = 0; k < nd; k++) {
      if (refill && !gear && k !== nd - 1) continue; // 換瓶只開放備用瓶的最後一門
      const cx = x0 + k * dw,
        y0 = bs > 0 ? hw - dep : -hw;
      R(cx + dw * 0.06, y0, dw * 0.88, dep, '#11161d'); // 箱內
      const items = ['#f59e0b', '#cbd5e1', '#e11d48', '#facc15', '#64748b'];
      for (let j = 0; j < 3; j++)
        R(
          cx + dw * (0.12 + j * 0.27),
          y0 + dep * (bs > 0 ? 0.12 : 0.4),
          dw * 0.2,
          dep * 0.48,
          items[(k * 3 + j + u.id) % items.length],
        );
      R(cx + dw * 0.04, bs > 0 ? hw : -hw - W * 0.09, dw * 0.92, W * 0.09, '#a3abb5'); // 放下的踏板
      R(cx + dw * 0.04, bs > 0 ? hw + W * 0.09 : -hw - W * 0.11, dw * 0.92, W * 0.02, 'rgba(0,0,0,.35)');
    }
  }
  // 幫浦運轉：車尾操作面板、儀表燈、出水口水帶、引擎排氣
  if (pump) {
    const px = -hl,
      pw = W * 0.7;
    R(px - W * 0.05, -pw / 2, W * 0.08, pw, '#2b3038');
    for (let k = 0; k < 4; k++) {
      const on = (T * 3 + k * 0.27 + u.id * 0.1) % 1 < 0.7;
      g.fillStyle = k === 3 ? (on ? '#f59e0b' : '#5b4210') : on ? '#4ade80' : '#14532d';
      g.beginPath();
      g.arc(px - W * 0.01, -pw * 0.36 + k * pw * 0.24, Math.max(0.8, W * 0.05), 0, TAU);
      g.fill();
    }
    g.strokeStyle = 'rgba(125,179,232,.9)';
    g.lineWidth = Math.max(1.2, W * 0.1);
    g.beginPath();
    g.moveTo(px, pw * 0.4);
    g.quadraticCurveTo(px - W * 0.35, pw * 0.55, px - W * 0.45, pw * 0.95);
    g.stroke();
    // 排氣（駕駛艙後方，略往外飄）
    for (let k = 0; k < 3; k++) {
      const ph = (T * 1.6 + k / 3) % 1;
      g.fillStyle = 'rgba(120,120,120,' + (0.28 * (1 - ph)).toFixed(2) + ')';
      g.beginPath();
      g.arc(hl * 0.35 - ph * W * 0.4, -bs * (hw + ph * W * 0.9), W * (0.12 + ph * 0.25), 0, TAU);
      g.fill();
    }
    // 機關員：站在面板後方面向車尾操作
    tacMan(g, px - fr * 1.6, 0, fr, '#f3c43b', 0, { role: 'fire', act: 'tool', t: T + u.id * 0.3 });
  }
}
