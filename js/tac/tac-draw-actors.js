// 戰術指揮繪製：受困民眾（消防人員見 tac-draw-crew.js）、ICS 開設站點與桶裝瓦斯鋼瓶俯視圖元
'use strict';
// 俯視受困／待救民眾：依狀態繪製倒地（含四肢、衣物、頭髮、意識揮手與危急警示圈）、臥床（含床墊枕頭棉被）、站立／揮手呼救、蹲姿待救或擔架搬運
// 民眾共用俯視人形（面向 +x；與消防／警察同一基準尺寸）：
// o.arms：'' 自然擺臂／wave 揮手呼救／point 指責／lecture 比手畫腳／open 攤手安撫／headhold 抱頭／crouch 抱膝蹲坐／hands 雙手前伸
// o.hs 髮型（0 短髮、1 長髮、2 馬尾、3 長者白髮）；o.prop 手持物；o.crouch 蹲坐（肩膀較寬、手臂收攏）
function tacCivFig(g, r, o) {
  const sd = Math.abs((o.seed || 0) | 0),
    T = o.T || 0,
    skin = o.skin || '#e8c6ad',
    coat = o.coat || '#64748b',
    pant = o.pant || '#334155';
  const hs = o.hs !== undefined ? o.hs : o.old ? 3 : sd % 4 === 1 ? 1 : sd % 4 === 3 ? 2 : 0,
    hair = hs === 3 ? '#d6d3d1' : o.hair || TAC_VHAIR[sd % TAC_VHAIR.length];
  const wk = o.walk || 0,
    cr = !!o.crouch;
  tacPShadow(g, r, cr ? 1.05 : 1);
  if (wk) {
    g.fillStyle = '#1c1917';
    g.beginPath();
    g.ellipse(wk * r * 0.5, -r * 0.42, r * 0.3, r * 0.19, 0, 0, TAU);
    g.ellipse(-wk * r * 0.5, r * 0.42, r * 0.3, r * 0.19, 0, 0, TAU);
    g.fill();
  }
  const A = (x1, y1, s) => tacPArm(g, r, 0, s * r * 0.8, x1, y1, coat, skin, 0.34);
  const ar = o.arms || '',
    ph = T * 8 + sd;
  if (ar === 'wave') {
    const wv = Math.sin(T * 10 + sd) * 0.55;
    A(r * 1.25, -r * (0.75 - wv), -1);
    A(r * 0.85, r * 0.75, 1);
  } else if (ar === 'point') {
    A(r * 1.75, -r * 0.15, -1);
    A(-r * 0.1, r * 1.05, 1);
  } else if (ar === 'lecture') {
    const w = Math.sin(T * 7 + sd) * 0.35;
    A(r * (1.3 + w), -r * (0.35 - w * 0.4), -1);
    A(r * (1.05 - w), r * 0.55, 1);
  } else if (ar === 'open') {
    A(r * 1.15, -r * 0.75, -1);
    A(r * 1.15, r * 0.75, 1);
  } else if (ar === 'headhold') {
    A(r * 0.35, -r * 0.42, -1);
    A(r * 0.35, r * 0.42, 1);
  } else if (ar === 'crouch') {
    A(r * 0.72, -r * 0.48, -1);
    A(r * 0.72, r * 0.48, 1);
  } else if (ar === 'hands') {
    A(r * 0.95, -r * 0.4, -1);
    A(r * 0.95, r * 0.4, 1);
  } else if (ar === 'punch') {
    const k = Math.max(0, Math.sin(T * 9 + sd));
    A(r * (0.7 + k * 0.9), -r * (0.35 - k * 0.2), -1);
    A(r * (1.3 - k * 0.6), r * 0.32, 1);
  } else if (o.run && wk) {
    const sw = wk * 0.7;
    A(r * (0.55 + sw), -r * 0.7, -1);
    A(r * (0.55 - sw), r * 0.7, 1);
  } // 奔跑：手肘彎曲大幅擺臂
  else {
    const sw = (o.pace ? Math.sin(ph) * 0.35 : 0) + wk * 0.35;
    A(r * (0.45 + sw), -r * 0.98, -1);
    A(r * (0.45 - sw), r * 0.98, 1);
  }
  tacPTorso(g, r, coat, 'rgba(0,0,0,.3)', cr ? 1.04 : 1);
  if (cr) {
    g.fillStyle = pant;
    g.beginPath();
    g.ellipse(r * 0.86, -r * 0.36, r * 0.36, r * 0.24, 0, 0, TAU);
    g.ellipse(r * 0.86, r * 0.36, r * 0.36, r * 0.24, 0, 0, TAU);
    g.fill(); // 蹲坐時膝蓋露在前方
    if (o.arms === 'crouch') {
      g.fillStyle = skin;
      g.beginPath();
      g.arc(r * 1.0, -r * 0.2, r * 0.17, 0, TAU);
      g.arc(r * 1.0, r * 0.2, r * 0.17, 0, TAU);
      g.fill();
    }
  }
  // 衣領／肩線（區分上衣款式：T 恤圓領、襯衫立領、帽 T 帽兜）
  const sty = sd % 3;
  if (sty === 2) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath();
    g.ellipse(-r * 0.4, 0, r * 0.32, r * 0.5, 0, 0, TAU);
    g.fill();
  } else {
    g.strokeStyle = sty ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.22)';
    g.lineWidth = Math.max(0.5, r * 0.1);
    g.beginPath();
    g.arc(r * 0.1, 0, r * 0.66, Math.PI * 0.6, Math.PI * 1.4);
    g.stroke();
  }
  // 手持物
  const pr = o.prop;
  if (pr === 'glass') {
    g.fillStyle = '#bae6fd';
    g.beginPath();
    g.moveTo(r * 1.05, r * 0.62);
    g.lineTo(r * 1.55, r * 0.5);
    g.lineTo(r * 1.2, r * 0.95);
    g.closePath();
    g.fill();
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = 0.7;
    g.stroke();
  } else if (pr === 'knife' || pr === 'blade') {
    g.strokeStyle = '#3f2a1d';
    g.lineWidth = Math.max(1.4, r * 0.22);
    g.beginPath();
    g.moveTo(r * 1.05, r * 0.9);
    g.lineTo(r * 1.3, r * 0.9);
    g.stroke();
    g.fillStyle = '#e5e7eb';
    g.beginPath();
    g.moveTo(r * 1.3, r * 0.78);
    g.lineTo(r * (pr === 'knife' ? 2.15 : 1.75), r * 0.88);
    g.lineTo(r * 1.3, r * 1.02);
    g.closePath();
    g.fill();
  } else if (pr === 'bat') {
    g.strokeStyle = '#b45309';
    g.lineCap = 'round';
    g.lineWidth = Math.max(1.6, r * 0.3);
    g.beginPath();
    g.moveTo(r * 1.0, r * 0.9);
    g.lineTo(r * 2.2, r * 0.45);
    g.stroke();
    g.lineCap = 'butt';
  } else if (pr === 'bottle') {
    g.fillStyle = '#15803d';
    g.beginPath();
    g.ellipse(r * 1.45, r * 0.85, r * 0.42, r * 0.2, -0.2, 0, TAU);
    g.fill();
    g.fillStyle = '#bbf7d0';
    g.fillRect(r * 1.82, r * 0.72, r * 0.22, r * 0.14);
  } else if (pr === 'chair') {
    g.strokeStyle = '#64748b';
    g.lineWidth = Math.max(1, r * 0.16);
    g.strokeRect(r * 1.0, -r * 0.5, r * 0.95, r * 1.0);
    g.beginPath();
    g.moveTo(r * 1.0, -r * 0.5);
    g.lineTo(r * 1.95, r * 0.5);
    g.stroke();
  } else if (pr === 'baby') {
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.ellipse(r * 0.62, 0, r * 0.42, r * 0.6, 0, 0, TAU);
    g.fill();
    g.fillStyle = skin;
    g.beginPath();
    g.arc(r * 0.66, -r * 0.22, r * 0.2, 0, TAU);
    g.fill();
  }
  // 頭部：膚色臉朝前、髮型（短髮／長髮披肩／馬尾／長者白髮略禿）
  if (hs === 1) {
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(-r * 0.22, 0, r * 0.5, r * 0.6, 0, 0, TAU);
    g.fill();
  } // 長髮披在肩上
  g.fillStyle = skin;
  g.beginPath();
  g.arc(r * 0.12, 0, r * 0.5, 0, TAU);
  g.fill();
  g.fillStyle = hair;
  g.beginPath();
  g.arc(r * 0.04, 0, r * 0.5, Math.PI * 0.52, Math.PI * 1.48);
  g.closePath();
  g.fill();
  if (hs !== 3) {
    g.beginPath();
    g.ellipse(-r * 0.02, 0, r * 0.36, r * 0.47, 0, 0, TAU);
    g.fill();
  } else {
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(r * 0.02, 0, r * 0.2, r * 0.26, 0, 0, TAU);
    g.fill();
  } // 長者頭頂略禿
  if (hs === 2) {
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(-r * 0.56, 0, r * 0.2, r * 0.15, 0, 0, TAU);
    g.fill();
  } // 馬尾
  if (o.old) {
    g.strokeStyle = '#78350f';
    g.lineWidth = Math.max(1, r * 0.16);
    g.beginPath();
    g.moveTo(r * 0.2, r * 1.05);
    g.lineTo(r * 1.15, r * 1.2);
    g.stroke();
  } // 拐杖
  if (o.buddyMask) {
    g.fillStyle = '#38bdf8';
    g.beginPath();
    g.arc(r * 0.58, 0, r * 0.28, 0, TAU);
    g.fill();
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = Math.max(0.9, r * 0.14);
    g.stroke();
    g.strokeStyle = 'rgba(56,189,248,.85)';
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(r * 0.14, 0, r * 0.85, 0, TAU);
    g.stroke();
  }
}
const TAC_VSHIRT = ['#5b8fb9', '#c97a63', '#5f9e86', '#c29a4b', '#8d74a8', '#6d8ea0'];
const TAC_VPANT = ['#334155', '#3f3f46', '#475569', '#2e3440'];
const TAC_VHAIR = ['#1f1b18', '#332820', '#4a3c32', '#635a52'];
function tacVicDraw(g, x, y, sc, ang, opt) {
  opt = opt || {};
  const pose = opt.pose || 'lie',
    sd = Math.abs((opt.seed || 0) | 0),
    vh = opt.vh === undefined ? 1 : opt.vh,
    T = opt.T || 0;
  const shirt = opt.coat || TAC_VSHIRT[sd % TAC_VSHIRT.length],
    pant = TAC_VPANT[sd % TAC_VPANT.length],
    hair = TAC_VHAIR[sd % TAC_VHAIR.length],
    skin = '#e8c6ad';
  g.save();
  g.translate(x, y);
  g.rotate(ang || 0);
  if (pose === 'stand' || pose === 'crouch' || pose === 'sit') {
    tacCivFig(g, sc, {
      coat: shirt,
      pant,
      hair,
      skin,
      seed: sd,
      T,
      walk: opt.walk || 0,
      arms: opt.arms || (opt.wave ? 'wave' : pose === 'stand' ? '' : 'crouch'),
      run: opt.run,
      crouch: pose !== 'stand',
      buddyMask: opt.buddyMask,
    });
    g.restore();
    return;
  }
  // 倒地（lie）／臥床（bed）／擔架搬運（carry）／明顯死亡（doa）：人朝 +x（頭在右、腳在左）
  const L = sc;
  if (pose === 'doa') {
    // 明顯死亡：白布覆蓋輪廓＋布摺陰影＋鑑識標記（01）與靜止警戒框
    g.fillStyle = 'rgba(0,0,0,.38)';
    g.beginPath();
    g.ellipse(1, 1.8, L * 1.04, L * 0.5, 0, 0, TAU);
    g.fill();
    // 白布覆蓋本體（頭側微隆、腳側略收）
    g.fillStyle = '#f1f5f9';
    scRR(g, -L * 0.96, -L * 0.42, L * 1.92, L * 0.84, L * 0.34);
    g.fill();
    g.strokeStyle = '#94a3b8';
    g.lineWidth = Math.max(0.8, L * 0.08);
    g.stroke();
    // 頭部覆蓋隆起與自然布褶
    g.fillStyle = '#e2e8f0';
    g.beginPath();
    g.ellipse(L * 0.56, 0, L * 0.26, L * 0.22, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(100,116,139,.48)';
    g.lineWidth = Math.max(0.6, L * 0.06);
    g.beginPath();
    g.moveTo(L * 0.24, -L * 0.34);
    g.quadraticCurveTo(L * 0.16, 0, L * 0.28, L * 0.34);
    g.moveTo(-L * 0.32, -L * 0.36);
    g.quadraticCurveTo(-L * 0.4, 0, -L * 0.26, L * 0.36);
    g.stroke();
    // 鑑識標示牌（警方到場保全或刑案）
    if (opt.pol) {
      g.fillStyle = '#facc15';
      g.fillRect(L * 0.92, -L * 0.62, L * 0.42, L * 0.36);
      g.strokeStyle = '#854d0e';
      g.lineWidth = 0.7;
      g.strokeRect(L * 0.92, -L * 0.62, L * 0.42, L * 0.36);
    }
    g.restore();
    return;
  }
  if (pose === 'bed') {
    // 病床／床墊、枕頭、棉被
    const crit = vh < 0.5,
      pu = 0.5 + 0.5 * Math.sin(T * (crit ? 7 : 3.5) + sd);
    g.fillStyle = 'rgba(0,0,0,.34)';
    scRR(g, -L * 1.08 + 1.5, -L * 0.58 + 1.5, L * 2.18, L * 1.16, L * 0.16);
    g.fill();
    g.fillStyle = '#dce4ec';
    scRR(g, -L * 1.08, -L * 0.58, L * 2.18, L * 1.16, L * 0.16);
    g.fill();
    g.strokeStyle = crit ? 'rgba(239,68,68,' + (0.45 + 0.45 * pu).toFixed(2) + ')' : 'rgba(70,85,105,.65)';
    g.lineWidth = crit ? 1.4 : 0.9;
    g.stroke();
    g.fillStyle = '#f8fafc';
    scRR(g, L * 0.46, -L * 0.42, L * 0.5, L * 0.84, L * 0.12);
    g.fill(); // 枕頭
    // 人體上身與手臂
    g.fillStyle = shirt;
    scRR(g, -L * 0.1, -L * 0.34, L * 0.64, L * 0.68, L * 0.18);
    g.fill();
    g.strokeStyle = shirt;
    g.lineWidth = Math.max(1.5, L * 0.18);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(L * 0.38, -L * 0.32);
    g.lineTo(-L * 0.05, -L * 0.42);
    g.moveTo(L * 0.38, L * 0.32);
    g.lineTo(-L * 0.05, L * 0.42);
    g.stroke();
    // 棉被覆蓋下半身
    g.fillStyle = '#7ca8c9';
    scRR(g, -L * 0.98, -L * 0.48, L * 1.06, L * 0.96, L * 0.12);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.32)';
    g.fillRect(L * 0.02, -L * 0.48, L * 0.1, L * 0.96); // 被緣摺邊
    // 頭與髮型
    g.fillStyle = skin;
    g.beginPath();
    g.arc(L * 0.68, 0, L * 0.24, 0, TAU);
    g.fill();
    g.fillStyle = hair;
    g.beginPath();
    g.arc(L * 0.72, 0, L * 0.23, -Math.PI * 0.48, Math.PI * 0.48);
    g.closePath();
    g.fill();
    g.lineCap = 'butt';
    g.restore();
    if (vh < 0.95) {
      const bw = Math.max(14, L * 1.7),
        bh = 2.8,
        bx = x - bw / 2,
        by = y + L * 0.72;
      g.fillStyle = 'rgba(0,0,0,.7)';
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = vh > 0.6 ? '#5dcaa5' : vh > 0.35 ? '#f59e0b' : '#ef4444';
      g.fillRect(bx, by, bw * Math.max(0, Math.min(1, vh)), bh);
    }
    return;
  }
  if (pose === 'carry') {
    // 橘色／鋁合金救護擔架＋固定帶＋受困民眾（opt.bed === 'none'：擔架由呼叫端另畫，例如救護車推床）
    if (opt.bed !== 'none') {
      g.fillStyle = 'rgba(0,0,0,.38)';
      scRR(g, -L * 1.05 + 1, -L * 0.52 + 1, L * 2.1, L * 1.04, L * 0.2);
      g.fill();
      g.fillStyle = '#e5e7eb';
      scRR(g, -L * 1.05, -L * 0.52, L * 2.1, L * 1.04, L * 0.2);
      g.fill();
      g.strokeStyle = '#d97706';
      g.lineWidth = Math.max(1.2, L * 0.12);
      g.stroke();
    }
    // 雙腿與上身
    g.strokeStyle = pant;
    g.lineWidth = Math.max(1.4, L * 0.2);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-L * 0.18, -L * 0.14);
    g.lineTo(-L * 0.82, -L * 0.15);
    g.moveTo(-L * 0.18, L * 0.14);
    g.lineTo(-L * 0.82, L * 0.15);
    g.stroke();
    g.fillStyle = shirt;
    scRR(g, -L * 0.22, -L * 0.3, L * 0.68, L * 0.6, L * 0.18);
    g.fill();
    g.fillStyle = skin;
    g.beginPath();
    g.arc(L * 0.64, 0, L * 0.23, 0, TAU);
    g.fill();
    g.fillStyle = hair;
    g.beginPath();
    g.arc(L * 0.68, 0, L * 0.22, -Math.PI * 0.48, Math.PI * 0.48);
    g.closePath();
    g.fill();
    // 擔架固定帶
    g.fillStyle = 'rgba(30,41,59,.75)';
    g.fillRect(-L * 0.48, -L * 0.44, L * 0.12, L * 0.88);
    g.fillRect(L * 0.12, -L * 0.44, L * 0.12, L * 0.88);
    g.lineCap = 'butt';
    g.restore();
    return;
  }
  // 一般倒地／受困民眾（pose==='lie'）
  const crit = vh < 0.5,
    pu = 0.5 + 0.5 * Math.sin(T * (crit ? 7 : 3.5) + sd);
  g.strokeStyle = crit
    ? 'rgba(239,68,68,' + (0.35 + 0.45 * pu).toFixed(2) + ')'
    : 'rgba(251,191,36,' + (0.22 + 0.32 * pu).toFixed(2) + ')';
  g.lineWidth = Math.max(1.1, L * 0.1);
  g.beginPath();
  g.ellipse(0, 0, L * 1.08, L * 0.66, 0, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(1, 1.5, L * 0.92, L * 0.46, 0, 0, TAU);
  g.fill();
  // 雙腿與鞋子（微彎呈現倒地自然姿態）
  const bent = crit ? 0.16 : 0.08;
  g.strokeStyle = pant;
  g.lineWidth = Math.max(1.6, L * 0.21);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-L * 0.16, -L * 0.14);
  g.lineTo(-L * 0.54, -L * (0.18 + bent));
  g.lineTo(-L * 0.88, -L * 0.16);
  g.moveTo(-L * 0.16, L * 0.14);
  g.lineTo(-L * 0.52, L * (0.22 + bent));
  g.lineTo(-L * 0.84, L * 0.26);
  g.stroke();
  g.fillStyle = '#1c1917';
  g.beginPath();
  g.arc(-L * 0.92, -L * 0.16, L * 0.1, 0, TAU);
  g.arc(-L * 0.88, L * 0.26, L * 0.1, 0, TAU);
  g.fill();
  // 軀幹與衣領
  g.fillStyle = shirt;
  scRR(g, -L * 0.22, -L * 0.31, L * 0.64, L * 0.62, L * 0.2);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.32)';
  g.lineWidth = 0.7;
  g.stroke();
  // 雙臂與手掌（仍有意識時單手微微晃動求救）
  const wv = !crit ? Math.sin(T * 5 + sd) * 0.16 : 0;
  g.strokeStyle = shirt;
  g.lineWidth = Math.max(1.4, L * 0.16);
  g.beginPath();
  g.moveTo(L * 0.32, -L * 0.28);
  g.lineTo(L * (0.52 + wv), -L * (0.52 - wv * 0.5));
  g.moveTo(L * 0.32, L * 0.28);
  g.lineTo(L * 0.08, L * 0.52);
  g.stroke();
  g.fillStyle = skin;
  g.beginPath();
  g.arc(L * (0.55 + wv), -L * (0.54 - wv * 0.5), L * 0.1, 0, TAU);
  g.arc(L * 0.06, L * 0.54, L * 0.1, 0, TAU);
  g.fill();
  // 頭部與髮型
  g.fillStyle = skin;
  g.beginPath();
  g.arc(L * 0.62, 0, L * 0.25, 0, TAU);
  g.fill();
  g.fillStyle = hair;
  g.beginPath();
  g.arc(L * 0.66, 0, L * 0.24, -Math.PI * 0.52, Math.PI * 0.52);
  g.closePath();
  g.fill();
  g.lineCap = 'butt';
  g.restore();
  // 生命徵象微血條（血量低於 95% 時顯示，方便指揮官判讀優先搶救）
  if (vh < 0.95) {
    const bw = Math.max(14, L * 1.7),
      bh = 2.8,
      bx = x - bw / 2,
      by = y + L * 0.78;
    g.fillStyle = 'rgba(0,0,0,.7)';
    g.fillRect(bx, by, bw, bh);
    g.fillStyle = vh > 0.6 ? '#5dcaa5' : vh > 0.35 ? '#f59e0b' : '#ef4444';
    g.fillRect(bx, by, bw * Math.max(0, Math.min(1, vh)), bh);
  }
}

// ===== 2D 俯視開設站點繪製（指揮站、待命集結區、氣瓶充填區、後勤照護區、檢傷區／站、醫療區／站、前進指揮所、聯訪處）=====
function tacStnDraw(g, k, cx, cy, T, B, inc) {
  g.save();
  g.translate(cx, cy);
  // 地面陰影墊
  g.fillStyle = 'rgba(0,0,0,.35)';
  scRR(g, -24, -13, 48, 28, 4);
  g.fill();
  if (k === 'icp') {
    // 指揮站：橘琥珀色指揮帳篷（屋脊十字筋）＋側邊戰術白板桌＋飄揚指揮旗＋兩名幕僚
    g.fillStyle = '#b45309';
    scRR(g, -22, -13, 32, 24, 3);
    g.fill();
    g.fillStyle = '#f59e0b';
    scRR(g, -20, -11, 28, 20, 2);
    g.fill();
    g.strokeStyle = 'rgba(255,248,220,.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-20, -11);
    g.lineTo(8, 9);
    g.moveTo(8, -11);
    g.lineTo(-20, 9);
    g.stroke();
    g.fillStyle = '#fef3c7';
    g.beginPath();
    g.arc(-6, -1, 2.2, 0, TAU);
    g.fill();
    // 戰術桌與無線電監控螢幕
    g.fillStyle = '#334155';
    scRR(g, 10, -10, 12, 18, 2);
    g.fill();
    g.fillStyle = '#e2e8f0';
    g.fillRect(12, -8, 8, 7);
    g.fillStyle = '#38bdf8';
    g.fillRect(12, 1, 8, 5);
    // 飄揚紅橘指揮旗
    const wv = Math.sin(T * 6) * 1.8;
    g.strokeStyle = '#e5e7eb';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-21, -13);
    g.lineTo(-21, -22);
    g.stroke();
    g.fillStyle = '#ef4444';
    g.beginPath();
    g.moveTo(-21, -22);
    g.quadraticCurveTo(-15, -21 + wv, -10, -19.5);
    g.lineTo(-21, -17);
    g.closePath();
    g.fill();
    // 兩名指揮幕僚（白盔／橘盔）
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(-11, 11, 2.6, 0, TAU);
    g.arc(1, 11, 2.6, 0, TAU);
    g.fill();
    g.strokeStyle = '#1e293b';
    g.lineWidth = 0.8;
    g.stroke();
  } else if (k === 'stage') {
    // 待命集結區：柏油停車格、黃黑警戒帶邊條、四角交通錐、報到桌與器材箱
    g.fillStyle = '#272a30';
    scRR(g, -23, -13, 46, 26, 3);
    g.fill();
    g.strokeStyle = 'rgba(250,204,21,.65)';
    g.lineWidth = 1.2;
    g.setLineDash([4, 3]);
    g.strokeRect(-20, -10, 40, 20);
    g.setLineDash([]);
    // 停車格分線
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-7, -9);
    g.lineTo(-7, 9);
    g.moveTo(7, -9);
    g.lineTo(7, 9);
    g.stroke();
    // 報到桌與器材裝備箱
    g.fillStyle = '#64748b';
    g.fillRect(-16, -6, 7, 12);
    g.fillStyle = '#f8fafc';
    g.fillRect(-15, -4, 5, 4);
    g.fillStyle = '#eab308';
    g.fillRect(-3, -5, 7, 5);
    g.fillStyle = '#ef4444';
    g.fillRect(-3, 1, 7, 5);
    g.fillStyle = '#94a3b8';
    g.fillRect(10, -5, 8, 10);
    g.fillStyle = '#38bdf8';
    g.fillRect(11, -3, 6, 2);
    // 四角交通錐
    for (const p of [
      [-22, -12],
      [22, -12],
      [-22, 12],
      [22, 12],
    ]) {
      g.fillStyle = '#f97316';
      g.beginPath();
      g.arc(p[0], p[1], 2.8, 0, TAU);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(p[0], p[1], 1.1, 0, TAU);
      g.fill();
    }
  } else if (k === 'air') {
    // 氣瓶充填區：高壓空壓機＋防爆充填櫃＋滿瓶氣瓶架（綠標黃瓶）
    g.fillStyle = '#1e293b';
    scRR(g, -23, -13, 46, 26, 3);
    g.fill();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 1.2;
    scRR(g, -23, -13, 46, 26, 3);
    g.stroke();
    // 空壓機主機與散熱扇
    g.fillStyle = '#475569';
    scRR(g, -20, -10, 16, 20, 2);
    g.fill();
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.arc(-12, 0, 5.5, 0, TAU);
    g.fill();
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 1;
    g.beginPath();
    for (let j = 0; j < 3; j++) {
      const a = T * 7 + (j * TAU) / 3;
      g.moveTo(-12, 0);
      g.lineTo(-12 + Math.cos(a) * 4.8, Math.sin(a) * 4.8);
    }
    g.stroke();
    g.fillStyle = (T * 2) % 1 < 0.6 ? '#22c55e' : '#15803d';
    g.beginPath();
    g.arc(-18, -7, 1.4, 0, TAU);
    g.fill();
    // 防爆充填箱＋壓力表
    g.fillStyle = '#334155';
    g.fillRect(-2, -10, 10, 12);
    g.fillStyle = '#38bdf8';
    g.beginPath();
    g.arc(3, -4, 2.5, 0, TAU);
    g.fill();
    // SCBA 氣瓶排架（5 支）
    g.fillStyle = '#0f172a';
    g.fillRect(10, -10, 11, 20);
    for (let j = 0; j < 5; j++) {
      const yy = -8 + j * 4;
      g.fillStyle = '#facc15';
      g.fillRect(11.5, yy, 7.5, 2.6);
      g.fillStyle = '#22c55e';
      g.fillRect(18.5, yy, 1.6, 2.6);
    }
    g.fillStyle = '#94a3b8';
    g.fillRect(-2, 4, 10, 6);
  } else if (k === 'rehab') {
    // 後勤照護區：紫藍色遮陽帳篷＋摺疊椅＋飲水桶＋旋轉噴霧降溫扇
    g.fillStyle = '#5b21b6';
    scRR(g, -23, -13, 34, 26, 3);
    g.fill();
    g.fillStyle = '#7c3aed';
    scRR(g, -21, -11, 30, 22, 2);
    g.fill();
    g.strokeStyle = 'rgba(233,213,255,.45)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-21, 0);
    g.lineTo(9, 0);
    g.moveTo(-6, -11);
    g.lineTo(-6, 11);
    g.stroke();
    // 摺疊椅與飲水機桶
    g.fillStyle = '#cbd5e1';
    for (let j = 0; j < 3; j++) {
      g.fillRect(-18 + j * 8, -8, 5, 4);
      g.fillRect(-18 + j * 8, 4, 5, 4);
    }
    g.fillStyle = '#38bdf8';
    g.beginPath();
    g.arc(15, -6, 4, 0, TAU);
    g.fill();
    g.fillStyle = '#fb923c';
    g.beginPath();
    g.arc(15, 4, 3.5, 0, TAU);
    g.fill();
    // 降溫水霧風扇
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.arc(15, 10, 4.5, 0, TAU);
    g.fill();
    g.strokeStyle = '#bae6fd';
    g.lineWidth = 1.1;
    g.beginPath();
    for (let j = 0; j < 3; j++) {
      const a = T * 11 + (j * TAU) / 3;
      g.moveTo(15, 10);
      g.lineTo(15 + Math.cos(a) * 3.8, 10 + Math.sin(a) * 3.8);
    }
    g.stroke();
  } else if (k === 'triage') {
    const isHist = typeof tacIsHistoric === 'function' && tacIsHistoric(inc, B);
    if (!isHist) {
      // 一般案件「檢傷區」：簡易劃設區域（虛線圍界＋四角交通錐＋地面小型四色檢傷墊與記錄夾，不搭設正式檢傷站桌棚）
      g.fillStyle = 'rgba(30,41,59,.72)';
      scRR(g, -22, -12, 44, 24, 3);
      g.fill();
      g.strokeStyle = 'rgba(250,204,21,.75)';
      g.lineWidth = 1.2;
      g.setLineDash([4, 3]);
      g.strokeRect(-20, -10, 40, 20);
      g.setLineDash([]);
      // 四角交通錐
      for (const [cx2, cy2] of [
        [-19, -9],
        [19, -9],
        [-19, 9],
        [19, 9],
      ]) {
        g.fillStyle = '#f97316';
        g.beginPath();
        g.arc(cx2, cy2, 2.2, 0, TAU);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(cx2, cy2, 0.8, 0, TAU);
        g.fill();
      }
      // 地面簡易四色檢傷地墊＋檢傷記錄板
      const cols = ['#dc2626', '#eab308', '#16a34a', '#64748b'];
      for (let j = 0; j < 4; j++) {
        g.fillStyle = cols[j];
        g.fillRect(-14 + j * 7.2, -2, 6, 9);
      }
      g.fillStyle = '#f8fafc';
      scRR(g, -6, -8, 12, 4.5, 1);
      g.fill();
    } else {
      // 歷史性案件「檢傷站」：紅／黃／綠／黑灰 START 四色帆布墊＋前端檢傷報到桌紅十字
      g.fillStyle = '#1f2937';
      scRR(g, -24, -13, 48, 26, 3);
      g.fill();
      const cols = ['#dc2626', '#eab308', '#16a34a', '#4b5563'];
      for (let j = 0; j < 4; j++) {
        g.fillStyle = cols[j];
        g.fillRect(-21 + j * 10.8, -5, 9.6, 16);
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 0.8;
        g.strokeRect(-21 + j * 10.8, -5, 9.6, 16);
      }
      // 檢傷報到桌與紅十字
      g.fillStyle = '#f8fafc';
      scRR(g, -18, -12, 36, 5.5, 1.5);
      g.fill();
      g.fillStyle = '#dc2626';
      g.fillRect(-1.2, -11.5, 2.4, 4.5);
      g.fillRect(-2.5, -10.2, 5, 2);
    }
  } else if (k === 'treat') {
    const isHist = typeof tacIsHistoric === 'function' && tacIsHistoric(inc, B);
    if (!isHist) {
      // 一般案件「醫療區」：簡易路側處置區（翡翠綠虛線圍界＋交通錐＋地面綠色救護帆布＋單具折疊擔架＋橘色救護包，不搭大型白色醫療帳篷）
      g.fillStyle = 'rgba(20,40,34,.78)';
      scRR(g, -22, -12, 44, 24, 3);
      g.fill();
      g.strokeStyle = 'rgba(52,211,153,.8)';
      g.lineWidth = 1.2;
      g.setLineDash([4, 3]);
      g.strokeRect(-20, -10, 40, 20);
      g.setLineDash([]);
      for (const [cx2, cy2] of [
        [-19, -9],
        [19, -9],
        [-19, 9],
        [19, 9],
      ]) {
        g.fillStyle = '#f97316';
        g.beginPath();
        g.arc(cx2, cy2, 2.2, 0, TAU);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(cx2, cy2, 0.8, 0, TAU);
        g.fill();
      }
      // 地面救護墊＋小綠十字＋折疊擔架＋橘色創傷救護包
      g.fillStyle = '#065f46';
      scRR(g, -15, -7, 20, 14, 2);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.fillRect(-6.4, -4.5, 2.8, 9);
      g.fillRect(-9.5, -1.4, 9, 2.8);
      g.fillStyle = '#cbd5e1';
      scRR(g, 7, -6, 9, 12, 1.5);
      g.fill();
      g.fillStyle = '#ea580c';
      scRR(g, -14, 3, 5, 3.5, 1);
      g.fill();
    } else {
      // 歷史性案件「醫療站」：白色醫療帳篷＋屋頂翡翠綠／紅十字＋側邊雙擔架床＋生理監視器綠燈
      g.fillStyle = '#059669';
      scRR(g, -23, -13, 34, 26, 3);
      g.fill();
      g.fillStyle = '#f1f5f9';
      scRR(g, -21, -11, 30, 22, 2);
      g.fill();
      // 醫療紅十字
      g.fillStyle = '#dc2626';
      g.fillRect(-8.5, -6.5, 5, 13);
      g.fillRect(-12.5, -2.5, 13, 5);
      // 雙擔架床（右側開放區）
      g.fillStyle = '#334155';
      scRR(g, 12, -11, 11, 22, 2);
      g.fill();
      g.fillStyle = '#cbd5e1';
      g.fillRect(13.5, -9, 8, 8);
      g.fillRect(13.5, 1, 8, 8);
      g.fillStyle = '#10b981';
      g.fillRect(14.5, -7, 6, 2);
      g.fillRect(14.5, 3, 6, 2);
      if ((T * 2.5) % 1 < 0.5) {
        g.fillStyle = '#4ade80';
        g.beginPath();
        g.arc(20, -10, 1.5, 0, TAU);
        g.fill();
      }
    }
  } else if (k === 'fwd') {
    // 前進指揮所：戰術地墊＋行動管制白板＋備用氣瓶束（數量對應 B.fwd.stock）
    g.fillStyle = '#134e4a';
    scRR(g, -20, -11, 40, 22, 3);
    g.fill();
    g.strokeStyle = '#5eead4';
    g.lineWidth = 1.2;
    scRR(g, -20, -11, 40, 22, 3);
    g.stroke();
    // 管制白板
    g.fillStyle = '#f1f5f9';
    g.fillRect(-17, -8, 14, 10);
    g.fillStyle = '#0f172a';
    g.fillRect(-15, -6, 10, 1.5);
    g.fillRect(-15, -3, 8, 1.5);
    g.fillRect(-15, 0, 9, 1.5);
    // 備用 SCBA 氣瓶束
    const nCyl = B && B.st && B.st.air ? 6 : B && B.fwd ? Math.max(0, Math.min(6, B.fwd.stock)) : 4;
    for (let j = 0; j < nCyl; j++) {
      const r = j % 3,
        cl2 = Math.floor(j / 3);
      g.fillStyle = '#facc15';
      g.beginPath();
      g.arc(3 + r * 5.5, -5 + cl2 * 7, 2.2, 0, TAU);
      g.fill();
      g.fillStyle = '#22c55e';
      g.beginPath();
      g.arc(3 + r * 5.5, -5 + cl2 * 7, 0.8, 0, TAU);
      g.fill();
    }
    // 無線電桌
    g.fillStyle = '#38bdf8';
    g.fillRect(-15, 4, 10, 4);
  } else if (k === 'media') {
    // 聯訪處：黃黑警戒線圍欄＋深藍新聞背板＋講台麥克風＋兩具攝影機三腳架
    g.fillStyle = '#1e293b';
    scRR(g, -23, -13, 46, 26, 3);
    g.fill();
    g.strokeStyle = '#facc15';
    g.lineWidth = 1.4;
    g.setLineDash([4, 4]);
    g.strokeRect(-22, -12, 44, 24);
    g.setLineDash([]);
    // 新聞發布背板
    g.fillStyle = '#1d4ed8';
    g.fillRect(-19, -10, 38, 5);
    g.fillStyle = '#93c5fd';
    g.fillRect(-15, -8.5, 30, 2);
    // 講台與麥克風
    g.fillStyle = '#94a3b8';
    scRR(g, -5, -3, 10, 6, 1.5);
    g.fill();
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(0, -1, 1.3, 0, TAU);
    g.fill();
    // 攝影機與閃光指示
    for (const cx2 of [-11, 11]) {
      g.fillStyle = '#475569';
      g.fillRect(cx2 - 3, 5, 6, 5);
      g.fillStyle = '#0f172a';
      g.fillRect(cx2 - 1.2, 2.5, 2.4, 3);
      if ((T * 3 + cx2) % 1 < 0.25) {
        g.fillStyle = '#fef08a';
        g.beginPath();
        g.arc(cx2, 2, 1.6, 0, TAU);
        g.fill();
      }
    }
  } else {
    g.fillStyle = '#9d9a92';
    scRR(g, -14, -10, 28, 20, 3);
    g.fill();
  }
  g.restore();
}
// ===== 2D 桶裝瓦斯鋼瓶繪製（室內待搬／過熱警告／人員搬運中／屋外已安全移出）=====
function tacGasCylDraw(g, x, y, sc, state, T) {
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  if (state === 'hot' || state === 'room') {
    const pul = 0.5 + 0.5 * Math.sin(T * (state === 'hot' ? 9 : 4));
    g.strokeStyle =
      state === 'hot'
        ? 'rgba(239,68,68,' + (0.55 + 0.4 * pul).toFixed(2) + ')'
        : 'rgba(245,158,11,' + (0.45 + 0.35 * pul).toFixed(2) + ')';
    g.lineWidth = state === 'hot' ? 2.4 : 1.8;
    g.beginPath();
    g.arc(0, 0, 11 + pul * 2.5, 0, TAU);
    g.stroke();
  } else if (state === 'safe') {
    g.fillStyle = 'rgba(22,163,74,.24)';
    g.beginPath();
    g.arc(0, 0, 13, 0, TAU);
    g.fill();
    g.strokeStyle = '#4ade80';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, 13, 0, TAU);
    g.stroke();
  }
  // 鋼瓶主體（台灣常見灰色桶裝瓦斯）
  g.fillStyle = '#9ca3af';
  scRR(g, -5.5, -7, 11, 15, 4.5);
  g.fill();
  g.fillStyle = '#d1d5db';
  g.fillRect(-3.5, -4, 2.5, 9); // 金屬高光
  g.strokeStyle = '#374151';
  g.lineWidth = 1;
  scRR(g, -5.5, -7, 11, 15, 4.5);
  g.stroke();
  // 護圈與紅色閥門
  g.fillStyle = '#4b5563';
  scRR(g, -4, -9.5, 8, 3.2, 1.2);
  g.fill();
  g.fillStyle = state === 'safe' ? '#22c55e' : '#ef4444';
  g.beginPath();
  g.arc(0, -8, 2, 0, TAU);
  g.fill();
  // 底部標籤
  if (state !== 'carry') {
    g.font = '600 9.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    const lb = state === 'safe' ? '✓ 瓦斯已移出' : state === 'hot' ? '🔥瓦斯過熱' : '瓦斯桶';
    const tw = g.measureText(lb).width + 6;
    g.fillStyle = 'rgba(16,16,14,.84)';
    scRR(g, -tw / 2, 10, tw, 12, 2.5);
    g.fill();
    g.fillStyle = state === 'safe' ? '#4ade80' : state === 'hot' ? '#ff6a5a' : '#fbbf24';
    g.fillText(lb, 0, 11);
  }
  g.restore();
}
