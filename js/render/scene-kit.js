// 現場畫面：畫布、人員與擔架圖元、車組動畫、通用特效
'use strict';
const scv = /** @type {HTMLCanvasElement} */ (document.getElementById('sc')),
  sctx = scv.getContext('2d');
let scW = 400,
  scH = 260,
  wantSwap = true,
  isSwapped = false,
  scZoom = 1;
// 現場顯示方式：map＝直接在大地圖放大顯示（預設）、big＝現場面板放大到中央、small＝現場小窗在右欄
let scMode = 'map';
try {
  const v = localStorage.getItem('kcfb.scMode');
  if (v === 'map' || v === 'big' || v === 'small') scMode = v;
} catch {}
wantSwap = scMode === 'big';
function sizeScene() {
  const w = document.getElementById('scenewrap');
  scW = Math.max(180, w.clientWidth - 10);
  scH = isSwapped ? Math.max(220, w.clientHeight - 12) : 260;
  scv.width = Math.round(scW * dpr);
  scv.height = Math.round(scH * dpr);
  scv.style.height = scH + 'px';
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function scRR(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
/** @type {Array<[RegExp,string]>} */
const PHMODE = [
  [/破壞|切割|拆解/, 'work'],
  [/滅火|火線控制|翻堆降溫/, 'attack'],
  [/水源中繼/, 'hose'],
  [/安全評估|結構評估|登船評估|下水接觸|熱顯像|確認火點|確認火源/, 'search'],
  [/集結|警戒協調|待命/, 'line'],
  [/佈線|水線|佔水/, 'hose'],
  [/入室|射水|火勢控制|殘火|側翼|攤位|泡沫|冷卻/, 'attack'],
  [/搜索|探測|偵察|勘查|定位|查訪|查看|巡/, 'search'],
  [/接觸|處置|評估|檢傷|包紮|生產|照護|溝通|生命徵象|症狀/, 'medic'],
  [/搬運|後送|救出|脫困|疏散|轉交|上車|吊掛/, 'carry'],
  [/排煙|通風|抽水|阻漏|除污|開挖|支撐|破壞|切除|摘除|捕捉|開門|架設|確保/, 'work'],
];
function phMode(nm) {
  for (const p of PHMODE) if (p[0].test(nm)) return p[1];
  return 'work';
}
function crewOf(u) {
  if (u.code === '91') return u.crew || 2;
  if (u.code === '搜') return 5;
  if (u.code === '41') return 2;
  if (u.code === '指') return 4;
  if (u.code === '艇') return 3;
  return 3;
}
const KIT = {
  fire: { coat: '#1e2c52', leg: '#16203a', stripe: '#f3c43b', helmet: '#f3c43b', skin: '#e6c0a8' },
  medic: { coat: '#f2f2ee', leg: '#d8d8d2', stripe: '#2f6fd0', helmet: '#f6f6f2', skin: '#e6c0a8', vest: '#2f6fd0' },
  rescue: { coat: '#f0c53a', leg: '#c99f22', stripe: '#c8332c', helmet: '#f6f6f2', skin: '#e6c0a8', torso: '#c8332c' },
  cmd: { coat: '#b8861b', leg: '#8f6a16', stripe: '#e9e7e0', helmet: '#f6f6f2', skin: '#e6c0a8' },
  duty: { coat: '#c8332c', leg: '#161616', stripe: null, helmet: null, skin: '#e6c0a8' },
  civ: { coat: '#6f6c66', leg: '#57554f', stripe: null, helmet: null, skin: '#d9bfae' },
  hzA: { coat: '#8bd46b', leg: '#6fb454', stripe: null, helmet: '#8bd46b', skin: '#9fe07f' },
  hzB: { coat: '#f0c53a', leg: '#c99f22', stripe: '#6f6c66', helmet: '#f0c53a', skin: '#e6c0a8' },
  hzC: { coat: '#dfe7ef', leg: '#b9c4cf', stripe: '#2f6fd0', helmet: '#dfe7ef', skin: '#e6c0a8' },
  mcmd: { coat: '#f2f2ee', leg: '#d8d8d2', stripe: '#f3c43b', helmet: '#f6f6f2', skin: '#e6c0a8', vest: '#3fae86' },
  tcert: { coat: '#334155', leg: '#1e293b', stripe: '#fde047', helmet: '#f8fafc', skin: '#e6c0a8', vest: '#f97316' },
};
// 現場繪製是否正疊繪於大地圖真實 20m/格 比例層（由 sceneLayers() 設定）
let _scOnMap = false;
/** 現場圖層每公尺像素數：大地圖模式嚴格對齊 20m/格 標線比例，獨立現場面板採 0.09*c */
function scPpm(c, onMap) {
  const om = onMap !== undefined ? onMap : _scOnMap;
  return om && typeof MAP_SIG_CELL_M !== 'undefined' ? c / MAP_SIG_CELL_M : c * 0.09;
}
/** 俯視人員基準半徑：肩寬約 2.2*r ≈ 0.58m（著消防衣與氣瓶的實際肩寬），與車輛、道路標線同一真實比例 */
function scPersonR(c, mul) {
  return Math.max(1.1, scPpm(c) * 0.265 * (mul || 1));
}
/** 戰略近鏡頭俯視人員繪製（純俯視圖，+x 為面朝方向，肩寬約 2.2r、頭盔 r*0.58，已移除舊側視圖） */
function figure(g, x, y, r, kit, opt) {
  opt = opt || {};
  const gs = typeof hqGearStats === 'function' ? hqGearStats() : null;
  const base = typeof kit === 'string' ? KIT[kit] || KIT.civ : kit;
  const k = Object.assign({}, base);
  let bootCol = '#14130f',
    bootTip = null,
    capOnly = false,
    drdMark = false,
    bonePod = false,
    teleLed = false,
    molle = false,
    goggle = false,
    hlCol = null,
    liteLdv = false;
  if (gs && typeof kit === 'string') {
    if (kit === 'fire') {
      if (gs.fire.suit === 'blend_drd') {
        k.coat = '#b89448';
        k.leg = '#8a6f35';
        k.stripe = '#d9f99d';
        drdMark = true;
      }
      if (gs.fire.boots === 'hi3') {
        bootCol = '#1c1917';
        bootTip = '#f59e0b';
      }
      if (gs.fire.helmet === 'bone') bonePod = true;
      if (gs.fire.pass === 'tele') teleLed = true;
      if (gs.fire.ldv === 'lite_ldv') liteLdv = true;
    } else if (kit === 'medic') {
      if (gs.ems.helmet === 'cap') {
        k.helmet = '#1d4ed8';
        capOnly = true;
      } else {
        k.helmet = '#f8fafc';
        hlCol = '#38bdf8';
      }
      if (gs.ems.vest === 'hiviz') {
        k.vest = '#bef264';
        k.stripe = '#16a34a';
      } else if (gs.ems.vest === 'molle') {
        k.vest = '#1e3a5f';
        k.stripe = '#a3e635';
        molle = true;
      }
      if (gs.ems.pants === 'fluid') k.leg = '#1e3a5f';
      if (gs.ems.boots === 'comp') {
        bootCol = '#334155';
        bootTip = '#94a3b8';
      }
    } else if (kit === 'rescue') {
      if (gs.rescue.helmet === 'pchdpe') {
        k.helmet = '#f97316';
        goggle = true;
      } else if (gs.rescue.helmet === 'kevlar') {
        k.helmet = '#1e293b';
        hlCol = '#fbbf24';
      } else {
        k.helmet = '#f8fafc';
      }
      if (gs.rescue.suit === 'goretex') {
        k.coat = '#1e3a5f';
        k.leg = '#16243d';
        k.torso = '#dc2626';
        k.stripe = '#bef264';
      }
    }
  }
  const ph = opt.ph || 0,
    T = S.t,
    mv = opt.moving ? 1 : 0;
  const step = mv ? Math.sin(T * 7 + ph) : 0;
  const baseAng = typeof opt.ang === 'number' ? opt.ang : opt.face < 0 ? Math.PI : 0;
  const ang = baseAng + (mv ? step * 0.08 : Math.sin(T * 1.4 + ph * 1.3) * 0.12);
  const gr = opt.gear;

  g.save();
  g.translate(x, y);
  g.rotate(ang);

  // 1. 俯視地面柔影
  g.fillStyle = 'rgba(0,0,0,.32)';
  g.beginPath();
  g.ellipse(r * 0.14, r * 0.18, r * 1.02, r * 0.96, 0, 0, TAU);
  g.fill();

  // 2. 行進腳步（僅移動時由軀幹前後探出俯視靴尖）
  if (mv) {
    const sx = step * r * 0.52;
    // 跨步時從軀幹下緣露出的褲管（各裝備套組的褲色），再接靴尖
    g.fillStyle = k.leg || '#33363b';
    g.beginPath();
    g.ellipse(sx * 0.55, -r * 0.42, r * 0.36, r * 0.22, 0, 0, TAU);
    g.ellipse(-sx * 0.55, r * 0.42, r * 0.36, r * 0.22, 0, 0, TAU);
    g.fill();
    g.fillStyle = bootCol;
    g.beginPath();
    g.ellipse(sx, -r * 0.44, r * 0.34, r * 0.2, 0, 0, TAU);
    g.ellipse(-sx, r * 0.44, r * 0.34, r * 0.2, 0, 0, TAU);
    g.fill();
    if (bootTip) {
      g.fillStyle = bootTip;
      g.beginPath();
      g.arc(sx + r * 0.2, -r * 0.44, r * 0.1, 0, TAU);
      g.arc(-sx + r * 0.2, r * 0.44, r * 0.1, 0, TAU);
      g.fill();
    }
  }

  // 3. 背負式 SCBA 氣瓶（俯視位於肩背正後方 -x 側）
  if (opt.scba) {
    g.fillStyle = liteLdv ? '#94a3b8' : '#cbd5e1';
    scRR(g, -r * 1.18, -r * 0.36, r * 0.62, r * 0.72, r * 0.22);
    g.fill();
    g.strokeStyle = 'rgba(15,23,42,.5)';
    g.lineWidth = Math.max(0.5, r * 0.1);
    g.stroke();
    g.fillStyle = liteLdv ? '#38bdf8' : '#facc15';
    g.fillRect(-r * 1.0, -r * 0.34, r * 0.16, r * 0.68);
  }

  // 4. 俯視雙臂與雙手（從左右肩 ±y 朝前方 +x 延伸）
  let lx1, ly1, rx1, ry1;
  if (mv) {
    const sw = step * r * 0.38;
    lx1 = r * 0.35 + sw;
    ly1 = -r * 0.96;
    rx1 = r * 0.35 - sw;
    ry1 = r * 0.96;
  } else if (kit === 'cmd') {
    const talk = Math.sin(T * 0.9 + ph) > 0.15;
    lx1 = r * 0.45;
    ly1 = -r * 0.9;
    rx1 = talk ? r * 0.68 : r * 1.12;
    ry1 = talk ? r * 0.34 : r * 0.52;
  } else if (gr === 'bar' || gr === 'cutter' || gr === 'spreader' || opt.hose) {
    const p = Math.sin(T * 5.5 + ph) * r * 0.14;
    lx1 = r * 1.05 + p;
    ly1 = -r * 0.34;
    rx1 = r * 0.95 - p;
    ry1 = r * 0.34;
  } else if (gr === 'aid' || gr === 'o2') {
    const p = Math.abs(Math.sin(T * 7 + ph)) * r * 0.14;
    lx1 = r * 1.08 - p;
    ly1 = -r * 0.24;
    rx1 = r * 1.08 - p;
    ry1 = r * 0.24;
  } else if (opt.carry) {
    lx1 = r * 1.05;
    ly1 = -r * 0.78;
    rx1 = r * 1.05;
    ry1 = r * 0.78;
  } else {
    lx1 = r * 0.44;
    ly1 = -r * 0.92;
    rx1 = r * 0.44;
    ry1 = r * 0.92;
  }
  g.strokeStyle = k.coat;
  g.lineWidth = Math.max(0.9, r * 0.36);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, -r * 0.76);
  g.lineTo(lx1, ly1);
  g.moveTo(0, r * 0.76);
  g.lineTo(rx1, ry1);
  g.stroke();
  g.lineCap = 'butt';
  g.fillStyle = k.skin;
  g.beginPath();
  g.arc(lx1, ly1, r * 0.18, 0, TAU);
  g.arc(rx1, ry1, r * 0.18, 0, TAU);
  g.fill();

  // 5. 俯視肩背軀幹（橫向橢圓：寬 2.24r、厚 1.48r）
  g.fillStyle = k.coat;
  g.beginPath();
  g.ellipse(0, 0, r * 0.74, r * 1.12, 0, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(10,12,16,.42)';
  g.lineWidth = Math.max(0.5, r * 0.1);
  g.stroke();
  if (k.torso) {
    g.fillStyle = k.torso;
    g.beginPath();
    g.ellipse(r * 0.06, 0, r * 0.56, r * 0.92, 0, 0, TAU);
    g.fill();
  }
  if (k.vest) {
    g.fillStyle = k.vest;
    g.beginPath();
    g.ellipse(r * 0.04, 0, r * 0.62, r * 0.96, 0, 0, TAU);
    g.fill();
  }
  if (k.stripe) {
    g.fillStyle = k.stripe;
    g.fillRect(-r * 0.34, -r * 1.02, r * 0.24, r * 2.04);
  }
  if (molle) {
    g.fillStyle = '#0f172a';
    g.fillRect(r * 0.26, -r * 0.54, r * 0.2, r * 0.32);
    g.fillRect(r * 0.26, r * 0.22, r * 0.2, r * 0.32);
  }
  if (drdMark) {
    g.fillStyle = '#ef4444';
    g.fillRect(-r * 0.58, -r * 0.18, r * 0.22, r * 0.36);
  }
  if (teleLed) {
    g.fillStyle = '#34d399';
    g.beginPath();
    g.arc(-r * 0.42, r * 0.56, r * 0.13, 0, TAU);
    g.fill();
  }

  // 6. 俯視頭部／安全帽（偏前 +x*0.14）
  const hx = r * 0.14;
  if (k.helmet && opt.helmet !== false) {
    if (capOnly) {
      g.fillStyle = k.helmet;
      g.beginPath();
      g.arc(hx, 0, r * 0.52, 0, TAU);
      g.fill();
      g.fillRect(hx + r * 0.26, -r * 0.38, r * 0.42, r * 0.76);
    } else {
      g.fillStyle = k.helmet;
      g.beginPath();
      g.ellipse(hx, 0, r * 0.64, r * 0.58, 0, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,.34)';
      g.lineWidth = Math.max(0.5, r * 0.1);
      g.stroke();
      // 帽脊與前方護目鏡／面罩緣
      g.fillStyle = 'rgba(255,255,255,.24)';
      g.fillRect(hx - r * 0.34, -r * 0.08, r * 0.66, r * 0.16);
      g.fillStyle = 'rgba(15,23,42,.58)';
      g.fillRect(hx + r * 0.42, -r * 0.34, r * 0.18, r * 0.68);
    }
    if (goggle) {
      g.fillStyle = '#0f172a';
      g.fillRect(hx + r * 0.24, -r * 0.44, r * 0.2, r * 0.88);
    }
    if (hlCol) {
      g.fillStyle = hlCol;
      g.beginPath();
      g.arc(hx + r * 0.56, 0, r * 0.14, 0, TAU);
      g.fill();
    }
    if (bonePod) {
      g.fillStyle = '#38bdf8';
      g.beginPath();
      g.arc(hx - r * 0.06, -r * 0.5, r * 0.13, 0, TAU);
      g.fill();
    }
  } else {
    g.fillStyle = '#262320';
    g.beginPath();
    g.arc(hx, 0, r * 0.5, 0, TAU);
    g.fill();
    g.fillStyle = k.skin;
    g.beginPath();
    g.arc(hx + r * 0.18, 0, r * 0.3, -Math.PI * 0.45, Math.PI * 0.45);
    g.fill();
  }

  // 7. 俯視手持裝備／水線（皆於面朝 +x 區域繪製）
  if (gr === 'aid') {
    g.fillStyle = '#d8362f';
    scRR(g, r * 0.58, r * 0.36, r * 0.66, r * 0.48, r * 0.1);
    g.fill();
    g.fillStyle = '#fff';
    g.fillRect(r * 0.85, r * 0.46, r * 0.12, r * 0.28);
    g.fillRect(r * 0.77, r * 0.54, r * 0.28, r * 0.12);
  } else if (gr === 'o2') {
    g.fillStyle = '#2f8f6a';
    scRR(g, r * 0.58, -r * 0.76, r * 0.78, r * 0.34, r * 0.14);
    g.fill();
    g.fillStyle = '#e9e7e0';
    g.fillRect(r * 1.26, -r * 0.68, r * 0.14, r * 0.18);
  } else if (gr === 'attack') {
    g.fillStyle = '#6b7f96';
    scRR(g, -r * 1.04, -r * 0.48, r * 0.5, r * 0.96, r * 0.16);
    g.fill();
  } else if (gr === 'bar') {
    g.strokeStyle = '#9aa1a8';
    g.lineWidth = Math.max(0.9, r * 0.22);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(r * 0.5, -r * 0.45);
    g.lineTo(r * 1.65, r * 0.22);
    g.stroke();
    g.lineCap = 'butt';
  } else if (gr === 'cutter') {
    g.fillStyle = '#e0772f';
    scRR(g, r * 0.75, -r * 0.24, r * 0.62, r * 0.48, r * 0.1);
    g.fill();
    g.strokeStyle = '#d8d4c8';
    g.lineWidth = Math.max(0.8, r * 0.14);
    g.beginPath();
    g.arc(r * 1.5, 0, r * 0.34, 0, TAU);
    g.stroke();
    if (!mv) spark(g, r * 1.5, 0, r * 0.75, 'rgba(255,205,90,A)', 4, T + ph, r * 0.45);
  } else if (gr === 'spreader') {
    g.strokeStyle = '#f0c53a';
    g.lineWidth = Math.max(0.9, r * 0.24);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(r * 0.65, 0);
    g.lineTo(r * 1.25, 0);
    g.moveTo(r * 1.25, 0);
    g.lineTo(r * 1.72, -r * 0.34);
    g.moveTo(r * 1.25, 0);
    g.lineTo(r * 1.72, r * 0.34);
    g.stroke();
    g.lineCap = 'butt';
  } else if (gr === 'tcert') {
    g.fillStyle = 'rgba(254,240,138,.28)';
    g.beginPath();
    g.moveTo(r * 0.85, 0);
    g.lineTo(r * 2.2, -r * 0.52);
    g.lineTo(r * 2.2, r * 0.52);
    g.closePath();
    g.fill();
  }
  if (opt.hose) {
    g.strokeStyle = 'rgba(125,179,232,.95)';
    g.lineWidth = Math.max(0.9, r * 0.28);
    g.beginPath();
    g.moveTo(-r * 0.2, r * 0.52);
    g.lineTo(r * 1.65, 0);
    g.stroke();
  }
  if (opt.carry) {
    g.fillStyle = 'rgba(236,234,227,.95)';
    g.fillRect(r * 0.65, -r * 0.75, r * 0.28, r * 1.5);
  }
  g.restore();
}
function stryker(g, x, y, ang, c, loaded) {
  const ppm = scPpm(c);
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  const L = Math.max(6, 2.2 * ppm),
    W = Math.max(2.6, 0.78 * ppm);
  g.fillStyle = '#1b1b1b';
  for (const wx of [-L * 0.42, L * 0.42])
    for (const wy of [-W * 0.62, W * 0.62]) {
      g.beginPath();
      g.arc(wx, wy, Math.max(0.7, W * 0.14), 0, TAU);
      g.fill();
    }
  g.fillStyle = '#f2c21b';
  scRR(g, -L / 2, -W / 2, L, W, W * 0.2);
  g.fill();
  g.fillStyle = '#262626';
  scRR(g, -L / 2 + W * 0.14, -W / 2 + W * 0.12, L - W * 0.28, W - W * 0.24, W * 0.14);
  g.fill();
  g.fillStyle = '#f2c21b';
  g.fillRect(L * 0.26, -W / 2, Math.max(0.8, L * 0.06), W);
  g.fillRect(-L / 2 - Math.max(0.8, L * 0.08), -W * 0.35, Math.max(0.8, L * 0.08), W * 0.7);
  if (loaded) {
    g.fillStyle = '#2f6fd0';
    scRR(g, -L * 0.36, -W * 0.32, L * 0.56, W * 0.64, W * 0.14);
    g.fill();
    g.fillStyle = '#e6c0a8';
    g.beginPath();
    g.arc(L * 0.3, 0, W * 0.26, 0, TAU);
    g.fill();
    g.fillStyle = '#f2c21b';
    g.fillRect(-L * 0.1, -W * 0.42, Math.max(0.7, L * 0.05), W * 0.84);
    g.fillRect(L * 0.08, -W * 0.42, Math.max(0.7, L * 0.05), W * 0.84);
  }
  g.restore();
}
function spark(g, x, y, r, col, n, t, spread) {
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.9 + i * 0.37) % 1;
    g.fillStyle = col.replace('A', (1 - ph).toFixed(2));
    g.beginPath();
    g.arc(x + Math.sin(i * 2.7 + t) * spread * ph, y - ph * r * 2.4, r * (0.3 - ph * 0.18), 0, TAU);
    g.fill();
  }
}
function emsSafe(inc) {
  const d = KIND[inc.k];
  if (d.tac && inc.clr > 0) return false;
  if (d.pol && inc.pol < 2) return false;
  if (d.fire) return inc.ph >= 3;
  if (d.k === 'hazmat') return inc.ph >= 3;
  return true;
}
function drawCrew(g, inc, c, X, Y, cx, cy, mode) {
  const safe = emsSafe(inc);
  if (c < 11) return;
  let cp = null;
  const crew = [];
  for (const u of onScene(inc))
    if (u.st === 'work') {
      crew.push(u);
      if (!cp && u.code === '41') cp = u;
    }
  const interior = KIND[inc.k].fire && inc.rev && inc.ph >= 0 && /入室|搜索|逐房|樓層/.test(inc.phs[inc.ph]);
  const ENTRY = 4;
  let slotN = 0;
  const r = scPersonR(c);
  const ppm = scPpm(c);
  for (const u of crew) {
    const vx = X(u.x + (u.ox || 0)) + c / 2,
      vy = Y(u.y + (u.oy || 0)) + c / 2;
    const n = crewOf(u),
      code = u.code;
    let mm = mode;
    const isEmsV = code === '91' || code === '95' || code === '99';
    if (isEmsV && (mm === 'attack' || mm === 'hose' || mm === 'search')) mm = 'medic';
    if (isEmsV && !safe) mm = 'stage';
    const ritN = KIND[inc.k].fire && (code === '71' || code === '搜') ? Math.min(2, n - 1) : 0;
    if ((code === '11' || code === '16' || code === '57' || code === '61' || code === '機') && mm === 'medic')
      mm = 'pump';
    const isDuty = KIND[inc.k].cls === '公務';
    if (code === '41' && !isDuty) mm = 'cmd';
    const kit =
      KIND[inc.k].cls === '公務'
        ? 'duty'
        : isEmsV
          ? 'medic'
          : code === '71' || code === '搜' || code === '履'
            ? 'rescue'
            : code === '41'
              ? 'cmd'
              : 'fire';
    const isPump = !!CODE[code].cap;
    if (isPump && S.t > (u.at || 0) + 1) {
      const back = (u.hd || 0) + Math.PI;
      const rearOff = Math.max(c * 0.2, 4.2 * ppm);
      const px0 = vx + Math.cos(back) * rearOff,
        py0 = vy + Math.sin(back) * rearOff;
      g.save();
      g.translate(px0, py0);
      g.rotate(u.hd || 0);
      const pw = Math.max(3, 1.4 * ppm),
        ph0 = Math.max(3.4, 1.6 * ppm);
      g.fillStyle = 'rgba(40,38,34,.9)';
      scRR(g, -pw / 2, -ph0 / 2, pw, ph0, Math.max(0.8, pw * 0.15));
      g.fill();
      const on = ((S.t * 4) | 0) % 2;
      g.fillStyle = on ? '#8fe3c4' : '#3fae86';
      g.fillRect(-pw * 0.3, -ph0 * 0.3, pw * 0.24, ph0 * 0.22);
      g.fillStyle = '#f3c43b';
      g.fillRect(pw * 0.04, -ph0 * 0.3, pw * 0.24, ph0 * 0.22);
      g.restore();
      figure(g, px0 + Math.cos(back) * r * 1.9, py0 + Math.sin(back) * r * 1.9, r, 'fire', {
        ph: 9,
        ang: u.hd || 0,
      });
    }
    const phFrac = inc.ph >= 0 ? (inc.work / inc.dur) * inc.phs.length - inc.ph : 0;
    const curPh = inc.ph >= 0 ? inc.phs[inc.ph] : '';
    // 交接／後送／收整才是善後；脫困、救出、吊掛屬主動救援
    const handover = /轉交|後送|上車|搬運|現場復原/.test(curPh) || inc.wrap > 0;
    const carryPh = handover || (code === '91' && curPh === '次評處置' && phFrac > 0.6);
    if (!carryPh && mm === 'carry') mm = code === '91' ? 'medic' : 'work';
    if (carryPh && code === '91' && !isDuty) {
      const tri = (S.t * 0.2 + (u.id % 5) * 0.13) % 1,
        go = tri < 0.5,
        t4 = go ? tri * 2 : 2 - tri * 2;
      const sx = cx + (vx - cx) * t4,
        sy = cy + (vy - cy) * t4,
        ang = Math.atan2(vy - cy, vx - cx);
      stryker(g, sx, sy, ang, c, go);
      const endOff = Math.max(r * 2.2, 1.45 * ppm);
      const hx = sx - Math.cos(ang) * endOff,
        hy = sy - Math.sin(ang) * endOff;
      const fx = sx + Math.cos(ang) * endOff,
        fy = sy + Math.sin(ang) * endOff;
      const mvAng = go ? ang : ang + Math.PI;
      figure(g, go ? hx : fx, go ? hy : fy, r, 'medic', { ph: 1, moving: 1, gear: 'aid', ang: mvAng });
      figure(g, go ? fx : hx, go ? fy : hy, r, 'medic', { ph: 3, moving: 1, gear: 'o2', ang: mvAng });
      if (n > 2)
        figure(g, sx + Math.sin(ang) * r * 2.1, sy - Math.cos(ang) * r * 2.1, r, 'medic', {
          ph: 5,
          moving: 1,
          ang: mvAng,
        });
      continue;
    }
    if (carryPh && code !== '91') mm = 'packup';
    for (let i = 0; i < n; i++) {
      const born = (u.at || 0) + 0.5 + i * 0.5;
      if (S.t < born) continue;
      const ph = (S.t * 0.3 + i * 0.29 + (u.id % 7) * 0.13) % 1;
      let px,
        py,
        mv = 0;
      const inMode = mm === 'attack' || mm === 'search';
      if (interior && inMode && !(ritN && i < ritN)) {
        const gidx = slotN++;
        const rot = Math.floor(S.t / 26);
        if ((gidx + rot) % Math.max(ENTRY, slotN + 2) >= ENTRY) {
          const base = cp || u;
          const ax7 = X(base.x + (base.ox || 0)) + c / 2,
            ay7 = Y(base.y + (base.oy || 0)) + c / 2;
          const a8 = (base.hd || 0) - Math.PI / 2;
          const rx = ax7 + Math.cos(a8) * c * 0.55 + ((gidx % 3) - 1) * r * 2.4;
          const ry = ay7 + Math.sin(a8) * c * 0.55 + (Math.floor(gidx / 3) % 2) * r * 2.4;
          figure(g, rx, ry, r * 0.94, kit, { ph: i, helmet: false, ang: Math.atan2(cy - ry, cx - rx) });
          continue;
        }
      }
      if (ritN && i < ritN) {
        const ea = Math.atan2(Y(inc.ay) + c / 2 - cy, X(inc.ax) + c / 2 - cx);
        px = cx + Math.cos(ea) * c * 0.72 + (i - (ritN - 1) / 2) * Math.cos(ea + Math.PI / 2) * r * 2.6;
        py = cy + Math.sin(ea) * c * 0.72 + (i - (ritN - 1) / 2) * Math.sin(ea + Math.PI / 2) * r * 2.6;
        px += Math.sin(S.t * 0.9 + i) * r * 0.25;
        py += Math.cos(S.t * 0.8 + i) * r * 0.25;
        figure(g, px, py, r, 'rescue', { ph: i * 2.2, helmet: c >= 15, scba: c >= 16, ang: ea + Math.PI });
        if (i === 0 && c >= 17) {
          g.fillStyle = 'rgba(200,60,50,.85)';
          scRR(g, px - c * 0.18, py - r * 2.6 - c * 0.14, c * 0.36, c * 0.16, c * 0.03);
          g.fill();
          g.fillStyle = '#fff';
          g.font = '600 ' + Math.max(8, c * 0.13) + 'px ' + FONT;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('RIT', px, py - r * 2.6 - c * 0.06);
        }
        continue;
      }
      if (mm === 'packup') {
        const side = (u.hd || 0) + Math.PI / 2;
        if (i % 3 === 0) {
          const ph5 = (S.t * 0.25 + i * 0.3 + (u.id % 4) * 0.2) % 1,
            tr5 = ph5 < 0.5 ? ph5 * 2 : 2 - ph5 * 2;
          const ox5 = vx + (cx - vx) * 0.55,
            oy5 = vy + (cy - vy) * 0.55;
          px = vx + Math.cos(side) * c * 0.26 + (ox5 - vx) * tr5;
          py = vy + Math.sin(side) * c * 0.26 + (oy5 - vy) * tr5;
          const pa = Math.atan2(oy5 - vy, ox5 - vx) + (ph5 < 0.5 ? 0 : Math.PI);
          figure(g, px, py, r, kit, { ph: i, moving: 1, helmet: c >= 15, ang: pa });
          continue;
        }
        px =
          vx +
          Math.cos(side) * c * 0.28 +
          ((i % 3) - 1) * Math.cos(u.hd || 0) * r * 2.4 +
          Math.sin(S.t * 1.4 + i) * r * 0.2;
        py =
          vy +
          Math.sin(side) * c * 0.28 +
          ((i % 3) - 1) * Math.sin(u.hd || 0) * r * 2.4 +
          Math.cos(S.t * 1.2 + i) * r * 0.2;
      } else if (mm === 'stage') {
        const anchor = cp ? { x: X(cp.x + (cp.ox || 0)) + c / 2, y: Y(cp.y + (cp.oy || 0)) + c / 2 } : { x: vx, y: vy };
        const a6 = (u.hd || 0) + Math.PI / 2;
        px = anchor.x + Math.cos(a6) * c * 0.34 + (i - (n - 1) / 2) * r * 2.4;
        py = anchor.y + Math.sin(a6) * c * 0.34 + Math.sin(S.t * 0.8 + i) * r * 0.25;
      } else if (mm === 'line') {
        const a = (u.hd || 0) + Math.PI / 2;
        px = vx + Math.cos(a) * c * 0.28 + (i - (n - 1) / 2) * Math.cos(u.hd || 0) * r * 2.4;
        py = vy + Math.sin(a) * c * 0.28 + (i - (n - 1) / 2) * Math.sin(u.hd || 0) * r * 2.4;
      } else if (mm === 'pump') {
        px = vx + Math.cos((u.hd || 0) + Math.PI / 2) * c * 0.26;
        py = vy + Math.sin((u.hd || 0) + Math.PI / 2) * c * 0.26;
      } else if (mm === 'cmd') {
        px = vx + Math.cos((u.hd || 0) + Math.PI / 2) * c * 0.34 + (i ? r * 2.2 : -r * 2.2);
        py = vy + Math.sin((u.hd || 0) + Math.PI / 2) * c * 0.34;
      } else if (mm === 'hose' || mm === 'carry') {
        const tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        px = vx + (cx - vx) * tri;
        py = vy + (cy - vy) * tri;
        mv = 1;
      } else if (mm === 'search') {
        const a = S.t * 0.6 + i * 2.1 + (u.id % 5);
        px = cx + Math.cos(a) * c * (0.52 + 0.18 * Math.sin(S.t * 0.5 + i));
        py = cy + Math.sin(a) * c * (0.48 + 0.16 * Math.cos(S.t * 0.4 + i));
        mv = 1;
      } else {
        const a = (i / n) * TAU + (u.id % 9) * 0.3,
          rad = c * (mm === 'attack' ? 0.48 : 0.36);
        px = cx + Math.cos(a) * rad + Math.sin(S.t * 2 + i * 1.7) * r * 0.3;
        py = cy + Math.sin(a) * rad + Math.cos(S.t * 2.3 + i * 1.3) * r * 0.3;
      }
      let gear = null;
      if (!isDuty) {
        if (isEmsV) gear = i % 2 === 0 ? 'aid' : 'o2';
        else if (kit === 'rescue')
          gear = mm === 'work' || mm === 'carry' || mm === 'attack' ? (i % 2 === 0 ? 'spreader' : 'cutter') : null;
        else if (kit === 'fire' && (mm === 'attack' || mm === 'search' || mm === 'work' || mm === 'hose')) {
          if (i === 1) gear = 'attack';
          else if (i === 2 && u.id % 3 !== 0) gear = u.id % 2 ? 'bar' : 'cutter';
        }
      }
      const pAng =
        mm === 'hose' || mm === 'carry'
          ? Math.atan2(cy - vy, cx - vx) + (ph < 0.5 ? 0 : Math.PI)
          : Math.atan2(cy - py, cx - px);
      figure(g, px, py, r, u.lead && i === 0 && !isDuty ? 'cmd' : kit, {
        gear: gear,
        ph: i * 1.9,
        moving: mv,
        helmet: c >= 15,
        ang: pAng,
        scba: c >= 16 && (mm === 'attack' || mm === 'search') && !isEmsV,
        hose: c >= 15 && mm === 'attack' && (code === '11' || code === '16' || code === '57'),
        carry: mm === 'carry' && i === 0 && n > 1,
      });
    }
    if (code === '搜' && S.t > (u.at || 0) + 1) {
      const a = S.t * 1.1 + (u.id % 4);
      const dx = cx + Math.cos(a) * c * 0.9,
        dy = cy + Math.sin(a) * c * 0.85;
      g.fillStyle = '#caa46a';
      g.fillRect(dx - r * 0.7, dy - r * 0.3, r * 1.4, r * 0.55);
      g.beginPath();
      g.arc(dx + r * 0.78, dy - r * 0.34, r * 0.34, 0, TAU);
      g.fill();
      g.fillRect(dx - r * 0.9, dy - r * 0.5, r * 0.3, r * 0.3);
      const da = S.t * 1.5 + (u.id % 3);
      g.fillStyle = 'rgba(207,176,245,.9)';
      g.beginPath();
      g.arc(cx + Math.cos(da) * c * 1.25, cy + Math.sin(da) * c * 1.1, Math.max(1.2, c * 0.07), 0, TAU);
      g.fill();
      if (((S.t * 5) | 0) % 2) {
        g.fillStyle = 'rgba(255,90,90,.95)';
        g.beginPath();
        g.arc(cx + Math.cos(da) * c * 1.25, cy + Math.sin(da) * c * 1.1, Math.max(0.8, c * 0.035), 0, TAU);
        g.fill();
      }
    }
    if (code === '41' && !isDuty && S.t > (u.at || 0) + 1.5) {
      const a = (u.hd || 0) + Math.PI / 2;
      const sx = vx + Math.cos(a) * c * 0.68,
        sy = vy + Math.sin(a) * c * 0.68;
      g.fillStyle = 'rgba(243,196,122,.92)';
      scRR(g, sx - c * 0.24, sy - c * 0.17, c * 0.48, c * 0.32, c * 0.05);
      g.fill();
      g.fillStyle = 'rgba(20,18,14,.55)';
      g.fillRect(sx - c * 0.16, sy - c * 0.08, c * 0.32, c * 0.14);
      g.strokeStyle = 'rgba(243,196,122,.85)';
      g.lineWidth = Math.max(1, c * 0.04);
      g.beginPath();
      g.moveTo(sx + c * 0.22, sy - c * 0.17);
      g.lineTo(sx + c * 0.22, sy - c * 0.5);
      g.stroke();
      if (((S.t * 3) | 0) % 2) {
        g.fillStyle = '#ffd27a';
        g.beginPath();
        g.arc(sx + c * 0.22, sy - c * 0.52, Math.max(1, c * 0.05), 0, TAU);
        g.fill();
      }
      if (c >= 22) {
        g.fillStyle = '#120f0e';
        g.font = '600 ' + c * 0.17 + 'px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('指揮站', sx, sy + c * 0.02);
      }
    }
  }
}
// 現場畫面特效：等待時的雷達圈、到場後紅藍警示光、火警的火星與煙霧
function sceneFx(g, inc, d, crew, c, cx, cy) {
  const T = S.t;
  if (!crew.length) {
    const p = (T * 0.8) % 1;
    g.strokeStyle = 'rgba(233,161,59,' + (0.7 * (1 - p)).toFixed(2) + ')';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, c * (0.4 + p * 1.6), 0, TAU);
    g.stroke();
  } else {
    const a = 0.1 + 0.05 * Math.sin(T * 12),
      on = ((T * 4) | 0) % 2;
    const gr = g.createRadialGradient(cx, cy, c * 0.3, cx, cy, c * 4.5);
    gr.addColorStop(0, (on ? 'rgba(255,60,50,' : 'rgba(70,130,255,') + (a * 2).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(cx - c * 4.5, cy - c * 4.5, c * 9, c * 9);
  }
  if (d.fire && inc.work < inc.dur) {
    const lit = Math.max(0.2, 1 - inc.work / inc.dur);
    for (let i = 0; i < 16; i++) {
      const p = (T * 0.3 + i / 16) % 1,
        sx = cx + Math.sin(i * 12.9 + T * 0.9) * c * (0.5 + p * 0.6),
        sy = cy - c * 0.3 - p * c * 3;
      if (i % 2) {
        g.fillStyle = 'rgba(255,' + (150 + i * 6) + ',60,' + ((1 - p) * 0.8 * lit).toFixed(2) + ')';
        g.beginPath();
        g.arc(sx, sy, Math.max(1, c * 0.045), 0, TAU);
        g.fill();
      } else {
        g.fillStyle = 'rgba(120,116,110,' + ((1 - p) * 0.22 * lit).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, c * (0.15 + p * 0.4), 0, TAU);
        g.fill();
      }
    }
  }
}
// 現場動畫第二層：救助碎屑
function sceneFx2(g, inc, d, crew, c, X, Y, cx, cy) {
  if (c < 11 || !inc.rev) return;
  const T = S.t;
  if (!crew.some((u) => u.st === 'work')) return;
  if (d.cls === '救助') {
    g.fillStyle = 'rgba(150,144,134,.28)';
    for (let i = 0; i < 7; i++) {
      const p = (T * 0.5 + i / 7) % 1;
      g.beginPath();
      g.arc(cx + Math.sin(i * 7.7 + T) * c * 0.6, cy - p * c * 1.4, c * (0.06 + 0.1 * p), 0, TAU);
      g.fill();
    }
  }
}
// 地圖與現場畫面交換位置：選取案件且未開採購面板時才生效
// 晝夜：0 白天、1 深夜（遊戲時間每 DAY_LEN 秒一輪），現場面板與地圖現場模式共用
function dayNF() {
  const dayT = (((S.t % DAY_LEN) + DAY_LEN) % DAY_LEN) / DAY_LEN;
  return Math.max(0, Math.min(1, (dayT - 0.55) / 0.15) - Math.min(1, Math.max(0, (dayT - 0.9) / 0.08)));
}
