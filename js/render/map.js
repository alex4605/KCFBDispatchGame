// 戰略地圖即時繪製、覆蓋層、小地圖與互動命中
'use strict';
let mapHeatOn = false;
function drawHeatmap(c, x0, x1, y0, y1) {
  const st = S.stats;
  if (!st) return;
  const pts = st.heat || [];
  ctx.save();
  if (pts.length) {
    const rad = Math.max(c * 4.5, 22);
    for (const p of pts) {
      if (p.x < x0 - 6 || p.x > x1 + 6 || p.y < y0 - 6 || p.y > y1 + 6) continue;
      const px = (p.x + 0.5) * c,
        py = (p.y + 0.5) * c;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      if (p.fail) {
        g.addColorStop(0, 'rgba(255,68,68,.38)');
        g.addColorStop(0.5, 'rgba(226,86,79,.16)');
        g.addColorStop(1, 'rgba(226,86,79,0)');
      } else if (p.cls === 'fire') {
        g.addColorStop(0, 'rgba(249,115,22,.28)');
        g.addColorStop(0.55, 'rgba(233,161,59,.10)');
        g.addColorStop(1, 'rgba(233,161,59,0)');
      } else if (p.cls === 'ems') {
        g.addColorStop(0, 'rgba(93,202,165,.24)');
        g.addColorStop(0.55, 'rgba(93,202,165,.08)');
        g.addColorStop(1, 'rgba(93,202,165,0)');
      } else {
        g.addColorStop(0, 'rgba(233,161,59,.24)');
        g.addColorStop(0.55, 'rgba(233,161,59,.08)');
        g.addColorStop(1, 'rgba(233,161,59,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, TAU);
      ctx.fill();
      if (p.fail) {
        ctx.strokeStyle = 'rgba(255,90,90,.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(4, c * 0.7), 0, TAU);
        ctx.stroke();
      }
    }
  }
  // 縮小時於高負荷分隊旁顯示出勤次數徽章，輔助增車／設站評估
  if (c < 34 && st.st) {
    let sum = 0,
      cnt = 0;
    for (let i = 0; i < S.nst; i++) {
      const r = st.st[i];
      if (r && r.disp) {
        sum += r.disp;
        cnt++;
      }
    }
    const avg = cnt ? sum / cnt : 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 ' + Math.max(9, Math.min(11, c * 0.5)) + 'px ' + FONT;
    for (let i = 0; i < S.nst; i++) {
      const r = st.st[i];
      if (!r || !r.disp) continue;
      const s = SPOT[i],
        busy = r.disp >= Math.max(6, avg * 1.35);
      const bx = (s.p[0] + 0.5) * c,
        by = s.p[1] * c - Math.max(8, c * 0.45);
      const lb = (busy ? '🔥' : '') + r.disp + '次';
      const tw = ctx.measureText(lb).width + 8;
      ctx.fillStyle = busy ? 'rgba(180,83,9,.92)' : 'rgba(28,36,48,.86)';
      rr(bx - tw / 2, by - 7, tw, 14, 4);
      ctx.fill();
      ctx.fillStyle = busy ? '#fff4d6' : '#cbd5e1';
      ctx.fillText(lb, bx, by);
    }
  }
  ctx.restore();
}
// 行駛中的勤務狀態（出勤、公務、返隊、送醫、後送、補水）：開頭燈
const MAP_MOVING_ST = new Set(['go', 'dgo', 'back', 'hosp', 'tx', 'fill']);
// 開警示燈的狀態：與路況系統的鳴笛車一致（出勤、送醫、後送）加上現場作業；返隊、公務、補水途中不開
const MAP_LIGHT_ST = new Set(['go', 'hosp', 'tx', 'work']);
// 三段縮放 LOD 門檻（每格像素 c）：<20 次次放大（橫向 CAD 圖標）、20~55 次放大（簡化俯視圖）、>=56 最放大（細節俯視圖＋標線真實比例＋現場示意圖）
const MAP_LOD_MID = 20;
const MAP_LOD_ALIGN = 34; // 路面車道標線開始顯示的門檻（與 map-bg.js 同步）
function mapVehLod(c) {
  return c >= SC_MAP ? 2 : c >= MAP_LOD_MID ? 1 : 0;
}
// 依所在道路真實幾何與標線計算右側車道中心偏移（公尺，垂直於行進方向右側）
// 考量行進方向前後格，避免直行穿越寬幹道交會口時被橫交路寬拉偏而左右彈跳
function mapLaneOffsetM(x, y, u, hdOverride) {
  const rx = Math.max(0, Math.min(N - 1, Math.round(x))),
    ry = Math.max(0, Math.min(N - 1, Math.round(y)));
  const k = K(rx, ry);
  if (!RD[k] && !HWL[k]) return 0;
  if (!RD[k] && TR[k] === 1) return 0;
  const onHw = Boolean((u && u.path && u.path[0] && u.path[0][2]) || (isHW(k) && !surf(k)));
  if (onHw) {
    const g = HG[k] || RGK.HWE;
    const w = g === RGK.EXP ? 0.74 : g === RGK.HWG ? 0.86 : 0.88;
    // 國道／快速道路：虛線在 ±0.17w、護欄在 ±0.46w，鳴笛車走偏內側、一般車走外側，均完全落於右側車道標線內
    const laneFrac = u && MAP_LIGHT_ST.has(u.st) ? 0.27 : 0.35;
    return laneFrac * w * MAP_SIG_CELL_M;
  }
  let s = sty(k);
  if (!s || !s.cl || s.cl === 't') return 0; // 產業道路、窄巷、匝道、滑行道居中行駛
  // 路口判斷：若車輛沿某軸線直行穿過較寬的橫交幹道，沿用本向道路寬度避免路口瞬間橫移
  const hd = hdOverride !== undefined ? hdOverride : u && u.hd ? u.hd : 0;
  const ax = Math.abs(Math.cos(hd)) >= Math.abs(Math.sin(hd)) ? (Math.cos(hd) >= 0 ? 1 : -1) : 0;
  const ay = ax === 0 ? (Math.sin(hd) >= 0 ? 1 : -1) : 0;
  const inB = (a, b) => a >= 0 && b >= 0 && a < N && b < N;
  const hasCross =
    (inB(rx - ay, ry + ax) && surf(K(rx - ay, ry + ax))) || (inB(rx + ay, ry - ax) && surf(K(rx + ay, ry - ax)));
  if (hasCross) {
    const sb = inB(rx - ax, ry - ay) && surf(K(rx - ax, ry - ay)) ? sty(K(rx - ax, ry - ay)) : null;
    const sf = inB(rx + ax, ry + ay) && surf(K(rx + ax, ry + ay)) ? sty(K(rx + ax, ry + ay)) : null;
    if (sb && sf && sb.w < s.w && sf.w < s.w) {
      s = sb.w >= sf.w ? sb : sf;
      if (!s.cl || s.cl === 't') return 0;
    }
  }
  const hwM = s.w * (MAP_SIG_CELL_M / 2);
  const edgeM = hwM - (s.eg || 0);
  if (s.ln && s.ln.length) {
    // 四線道（CITY_MAIN / PROV）：與 map-bg.js 車道箭頭公式完全一致
    const inner = s.ln[0] / 2;
    const outer = (s.ln[0] + edgeM) / 2;
    return u && MAP_LIGHT_ST.has(u.st) ? inner : outer;
  }
  // 雙線道（CNTY / CITY / TWN）：單向右側車道中心
  return Math.max(0, edgeM / 2);
}
// 僅供畫面繪製用的平滑姿態快取（不修改 S.units 模擬狀態，完全不影響確定性與存檔）
const _MAP_VEH_VIS = new Map();
function mapLaneOffsetAt(gx, gy, u, hd, useLane) {
  if (!useLane || !MAP_MOVING_ST.has(u.st) || u.ox || u.oy) return 0;
  return mapLaneOffsetM(gx, gy, u, hd) / MAP_SIG_CELL_M;
}
/** 計算雙車道轉角二次貝茲過彎圓角（右轉緊貼內側、左轉平滑大弧，車頭嚴格貼合切線方向） */
function mapEvalCornerArc(arc, t, useLane) {
  const { p1, d1, d2, R } = arc;
  const off1 = useLane ? arc.off1 : 0;
  const off2 = useLane ? arc.off2 : 0;
  // 台灣靠右行駛：行進方向右側法向量為 (-dy, dx)
  const n1x = -d1[1],
    n1y = d1[0];
  const n2x = -d2[1],
    n2y = d2[0];
  const ax = p1[0] - d1[0] * R + n1x * off1;
  const ay = p1[1] - d1[1] * R + n1y * off1;
  const bx = p1[0] + d2[0] * R + n2x * off2;
  const by = p1[1] + d2[1] * R + n2y * off2;
  // 控制點 C 為入彎車道中心線與出彎車道中心線的交點（夾過大偏移防銳角外衝）
  const det = d1[0] * d2[1] - d1[1] * d2[0];
  let cx = p1[0] + (n1x * off1 + n2x * off2) * 0.5;
  let cy = p1[1] + (n1y * off1 + n2y * off2) * 0.5;
  if (Math.abs(det) > 0.15) {
    const s = ((bx - ax) * d2[1] - (by - ay) * d2[0]) / det;
    const sc = Math.max(0.05, Math.min(R * 1.9, s));
    cx = ax + d1[0] * sc;
    cy = ay + d1[1] * sc;
  }
  const omt = 1 - t;
  const wx = omt * omt * ax + 2 * omt * t * cx + t * t * bx;
  const wy = omt * omt * ay + 2 * omt * t * cy + t * t * by;
  const tx = 2 * omt * (cx - ax) + 2 * t * (bx - cx);
  const ty = 2 * omt * (cy - ay) + 2 * t * (by - cy);
  const hd = Math.hypot(tx, ty) > 1e-4 ? Math.atan2(ty, tx) : Math.atan2(d2[1], d2[0]);
  return { wx, wy, hd };
}
function mapLookaheadHd(u) {
  const baseHd = u.hd || 0;
  if (!MAP_MOVING_ST.has(u.st) || !u.path || !u.path.length) return baseHd;
  let px = u.x,
    py = u.y,
    rem = 0.72;
  for (let i = 0; i < u.path.length && rem > 0; i++) {
    const pt = u.path[i];
    const dx = pt[0] - px,
      dy = pt[1] - py,
      d = Math.hypot(dx, dy);
    if (d <= 1e-4) continue;
    if (d >= rem) {
      const lx = px + (dx / d) * rem,
        ly = py + (dy / d) * rem;
      const tdx = lx - u.x,
        tdy = ly - u.y;
      return Math.hypot(tdx, tdy) > 1e-4 ? Math.atan2(tdy, tdx) : baseHd;
    }
    px = pt[0];
    py = pt[1];
    rem -= d;
  }
  const tdx = px - u.x,
    tdy = py - u.y;
  return Math.hypot(tdx, tdy) > 1e-4 ? Math.atan2(tdy, tdx) : baseHd;
}
// 計算車輛平滑繪製座標與車頭角（轉角採車道對齊貝茲圓弧過彎，直線精準貼合車道，無瞬間彈跳與側滑）
function mapUnitVisual(u, c) {
  const now = S.t;
  const moving = MAP_MOVING_ST.has(u.st) && !u.ox && !u.oy;
  const useLane = c >= MAP_LOD_ALIGN || Boolean(u.ox || u.oy);
  let vis = _MAP_VEH_VIS.get(u.id);
  const reset = !vis || now < vis.t || now - vis.t > 1.5 || Math.hypot(u.x - vis.x, u.y - vis.y) > 2.5;
  if (reset) {
    vis = {
      ox: u.ox || 0,
      oy: u.oy || 0,
      hd: u.hd || 0,
      t: now,
      x: u.x,
      y: u.y,
      lastP0: u.path && u.path[0] ? [u.path[0][0], u.path[0][1]] : null,
      arc: null,
    };
    _MAP_VEH_VIS.set(u.id, vis);
  }

  // 偵測即將進入或剛通過的轉角並維護過彎貝茲弧
  const p0 = u.path && u.path.length >= 1 ? u.path[0] : null;
  const p1 = u.path && u.path.length >= 2 ? u.path[1] : null;
  if (moving && p0 && p1) {
    const d1x0 = p0[0] - u.x,
      d1y0 = p0[1] - u.y,
      l1 = Math.hypot(d1x0, d1y0);
    const d2x0 = p1[0] - p0[0],
      d2y0 = p1[1] - p0[1],
      l2 = Math.hypot(d2x0, d2y0);
    if (l1 > 0.02 && l2 > 0.02) {
      const d1x = d1x0 / l1,
        d1y = d1y0 / l1;
      const d2x = d2x0 / l2,
        d2y = d2y0 / l2;
      const cross = d1x * d2y - d1y * d2x;
      if (Math.abs(cross) > 0.15) {
        const hd1 = Math.atan2(d1y, d1x),
          hd2 = Math.atan2(d2y, d2x);
        const R = Math.min(0.44, Math.max(0.24, Math.min(l2, 1) * 0.44));
        if (!vis.arc || vis.arc.p1[0] !== p0[0] || vis.arc.p1[1] !== p0[1]) {
          vis.arc = {
            p1: [p0[0], p0[1]],
            d1: [d1x, d1y],
            d2: [d2x, d2y],
            R,
            off1: mapLaneOffsetAt(p0[0] - d1x, p0[1] - d1y, u, hd1, true),
            off2: mapLaneOffsetAt(p0[0] + d2x, p0[1] + d2y, u, hd2, true),
          };
        }
      }
    }
  } else if (!moving) {
    vis.arc = null;
  }

  let thd = u.hd || 0;
  let tox = u.ox || 0,
    toy = u.oy || 0;
  let inTurn = false;

  if (moving && vis.arc) {
    const { p1: cp, d2, R } = vis.arc;
    const vx = u.x - cp[0],
      vy = u.y - cp[1];
    const distC = Math.hypot(vx, vy);
    const onEnter = p0 && p0[0] === cp[0] && p0[1] === cp[1];
    const alongExit = vx * d2[0] + vy * d2[1];
    const perpExit = Math.abs(vx * -d2[1] + vy * d2[0]);
    if (onEnter && distC <= R) {
      const t = 0.5 * (1 - distC / R);
      const ev = mapEvalCornerArc(vis.arc, t, useLane);
      tox = ev.wx - u.x;
      toy = ev.wy - u.y;
      thd = ev.hd;
      inTurn = true;
    } else if (!onEnter && alongExit >= -0.05 && alongExit <= R && perpExit <= 0.35) {
      const t = Math.min(1, 0.5 * (1 + Math.max(0, alongExit) / R));
      const ev = mapEvalCornerArc(vis.arc, t, useLane);
      tox = ev.wx - u.x;
      toy = ev.wy - u.y;
      thd = ev.hd;
      inTurn = true;
    } else if (!onEnter && (alongExit > R || distC > R + 0.5)) {
      vis.arc = null;
    }
  }

  if (!inTurn) {
    thd = moving ? (u.hd !== undefined ? u.hd : mapLookaheadHd(u)) : u.hd || 0;
    if (moving) {
      const offC = mapLaneOffsetAt(u.x, u.y, u, thd, useLane);
      if (offC > 0) {
        tox = -Math.sin(thd) * offC;
        toy = Math.cos(thd) * offC;
      }
    }
  }

  if (reset) {
    vis.ox = tox;
    vis.oy = toy;
    vis.hd = thd;
  } else {
    const dt = now - vis.t;
    if (dt > 0) {
      const da = Math.atan2(Math.sin(thd - vis.hd), Math.cos(thd - vis.hd));
      vis.hd += da * (1 - Math.exp(-dt * (inTurn ? 15 : 10)));
      const aOff = 1 - Math.exp(-dt * (inTurn ? 13 : 6));
      vis.ox += (tox - vis.ox) * aOff;
      vis.oy += (toy - vis.oy) * aOff;
      vis.t = now;
      vis.x = u.x;
      vis.y = u.y;
    }
  }
  vis.lastP0 = p0 ? [p0[0], p0[1]] : null;
  const fx = useLane || inTurn ? vis.ox : 0,
    fy = useLane || inTurn ? vis.oy : 0;
  return { cx: (u.x + 0.5 + fx) * c, cy: (u.y + 0.5 + fy) * c, hd: vis.hd };
}
// 計算車輛於戰略地圖畫布的實際中心座標（含停車偏移或右側車道對齊）
function mapUnitPos(u, c) {
  const v = mapUnitVisual(u, c);
  return [v.cx, v.cy];
}
// CAD 圖標配色（固定三類）：救護相關＝紅條/白底、救助相關＝紅條/黃底、其他＝黃條/紅底
const MAP_CAD_RESCUE = new Set(['71', '搜', '艇']);
function mapCadPalette(code) {
  if (isAmbCode(code) || code === '99') {
    return { bg: '#f4f6f8', bar: '#d92d20', fg: '#111418' };
  }
  if (MAP_CAD_RESCUE.has(code)) {
    return { bg: '#f5c438', bar: '#d92d20', fg: '#14120e' };
  }
  return { bg: '#d92d20', bar: '#f5c438', fg: '#ffffff' };
}
// 次次放大（低倍率）：固定水平橫向 CAD 圖標＋呼號數字代碼（不隨車頭旋轉）
function mapVehCadIcon(g, u, t, bw, bh, lightOn) {
  const pal = mapCadPalette(u.code);
  const rad = Math.max(2, bh * 0.22);
  const x0 = -bw / 2,
    y0 = -bh / 2;
  const barW = Math.max(2.6, bw * 0.2);
  g.fillStyle = 'rgba(0,0,0,.52)';
  rr(x0 + 0.8, y0 + 1, bw, bh, rad);
  g.fill();
  g.fillStyle = pal.bg;
  rr(x0, y0, bw, bh, rad);
  g.fill();
  // 左側識別色條（救護：紅條/白底、救助：紅條/黃底、其他：黃條/紅底）
  g.save();
  rr(x0, y0, bw, bh, rad);
  g.clip();
  g.fillStyle = pal.bar;
  g.fillRect(x0, y0, barW, bh);
  g.restore();
  g.strokeStyle = 'rgba(12,14,18,.88)';
  g.lineWidth = 1;
  rr(x0, y0, bw, bh, rad);
  g.stroke();
  // 呼號數字／代碼居中顯示於色條右側區域
  g.fillStyle = pal.fg;
  g.font = '700 ' + Math.max(8, Math.min(11, bh * 0.72)) + 'px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(u.code, barW * 0.45, 0.5);
  // 警示燈閃爍點（右上角）
  if (lightOn) {
    const fl = ((t * 6) | 0) % 2;
    g.fillStyle = fl ? '#ff3b30' : '#3b82f6';
    g.beginPath();
    g.arc(bw / 2 - 2.2, -bh / 2 + 2.2, Math.max(1.8, bh * 0.16), 0, TAU);
    g.fill();
  }
}
// 次放大（中倍率）：簡化俯視車輛造型（依 u.hd 面朝方向，尺寸固定清晰不壓縮到車道寬）
function mapVehSimple(g, u, t, L, W, mv, lightOn, afloat) {
  const col = (CODE[u.code] && CODE[u.code].col) || '#e2564f';
  const st = typeof TAC_VSTYLE !== 'undefined' ? TAC_VSTYLE[u.code] || 'pump' : 'pump';
  const hl = L / 2,
    hw = W / 2;
  if (afloat || st === 'boat') {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(-hl, -hw * 0.86);
    g.lineTo(hl * 0.45, -hw * 0.86);
    g.lineTo(hl, 0);
    g.lineTo(hl * 0.45, hw * 0.86);
    g.lineTo(-hl, hw * 0.86);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(10,14,18,.75)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#1e293b';
    g.fillRect(-hl * 0.15, -hw * 0.48, hl * 0.5, hw * 0.96);
    if (mv) {
      g.fillStyle = 'rgba(255,255,255,.48)';
      g.fillRect(-hl - L * 0.22, -hw * 0.25, L * 0.18, Math.max(1, W * 0.14));
      g.fillRect(-hl - L * 0.34, hw * 0.12, L * 0.14, Math.max(1, W * 0.12));
    }
    if (lightOn) {
      g.fillStyle = ((t * 6) | 0) % 2 ? '#ff2d26' : '#3b82f6';
      g.beginPath();
      g.arc(hl * 0.15, 0, Math.max(1.6, W * 0.18), 0, TAU);
      g.fill();
    }
    return;
  }
  const rad = Math.max(1.8, W * 0.22);
  // 地面微影
  g.fillStyle = 'rgba(0,0,0,.42)';
  rr(-hl + 1, -hw + 1.2, L, W, rad);
  g.fill();
  // 行駛頭燈短光束（強化車頭方向辨識）
  if (mv) {
    g.fillStyle = 'rgba(255,244,196,.26)';
    g.beginPath();
    g.moveTo(hl, -hw * 0.65);
    g.lineTo(hl + L * 0.34, -hw * 1.05);
    g.lineTo(hl + L * 0.34, hw * 1.05);
    g.lineTo(hl, hw * 0.65);
    g.closePath();
    g.fill();
  }
  // 車身底色（救護白車紅帶，其餘用車種主色）
  const isAmbV = st === 'amb' || st === 'bus';
  g.fillStyle = isAmbV ? '#eef2f6' : col;
  rr(-hl, -hw, L, W, rad);
  g.fill();
  g.strokeStyle = 'rgba(10,12,16,.82)';
  g.lineWidth = 1;
  rr(-hl, -hw, L, W, rad);
  g.stroke();
  // 前擋風玻璃（固定在車頭 +x 側，一眼看出面朝方向）
  const wsX = hl * 0.34,
    wsW = Math.max(2.4, L * 0.18);
  g.fillStyle = '#182230';
  g.fillRect(wsX, -hw * 0.78, wsW, W * 0.78);
  // 車頭白燈點
  g.fillStyle = '#fff5cc';
  g.fillRect(hl - 1.4, -hw * 0.74, 1.4, Math.max(1.5, W * 0.22));
  g.fillRect(hl - 1.4, hw * 0.52, 1.4, Math.max(1.5, W * 0.22));
  // 車種簡化辨識細節
  if (isAmbV) {
    g.fillStyle = '#dc2626';
    g.fillRect(-hl + 1.2, -hw * 0.88, L * 0.64, Math.max(1.2, W * 0.14));
    g.fillRect(-hl + 1.2, hw * 0.74, L * 0.64, Math.max(1.2, W * 0.14));
    const cx2 = -hl * 0.22,
      cs = Math.max(2.4, W * 0.28);
    g.fillRect(cx2 - cs * 0.25, -cs * 0.8, cs * 0.5, cs * 1.6);
    g.fillRect(cx2 - cs * 0.8, -cs * 0.25, cs * 1.6, cs * 0.5);
  } else if (st === 'aerial' || st === 'platform') {
    g.fillStyle = '#d4d8de';
    g.fillRect(-hl * 0.85, -hw * 0.28, L * 0.72, W * 0.28);
    g.fillStyle = '#64748b';
    g.fillRect(-hl * 0.75, -hw * 0.12, L * 0.56, W * 0.12);
  } else if (st === 'tank') {
    g.fillStyle = 'rgba(15,23,42,.38)';
    rr(-hl * 0.85, -hw * 0.7, L * 0.58, W * 0.7, 1.5);
    g.fill();
  } else if (st === 'rescue') {
    g.fillStyle = '#facc15';
    g.fillRect(-hl * 0.78, -hw * 0.86, L * 0.5, Math.max(1.2, W * 0.14));
    g.fillRect(-hl * 0.78, hw * 0.72, L * 0.5, Math.max(1.2, W * 0.14));
  } else if (st === 'cmd') {
    g.fillStyle = '#f8fafc';
    g.fillRect(-hl * 0.65, -hw * 0.55, L * 0.42, W * 0.55);
  } else if (st === 'hazmat') {
    g.fillStyle = '#facc15';
    g.fillRect(-hl * 0.6, -hw * 0.5, L * 0.36, W * 0.5);
  } else {
    g.fillStyle = 'rgba(255,255,255,.26)';
    g.fillRect(-hl * 0.72, -hw * 0.68, L * 0.46, W * 0.68);
  }
  // 車頂警示燈條：與戰術畫面相同的閃爍序列（依燈具等級；爆閃加入白光）
  if (lightOn) {
    const lx = wsX - Math.max(1.6, L * 0.09);
    const lp = mapLightPat(u, st, performance.now() / 1000 + u.id * 0.37);
    const sw = Math.max(1.8, L * 0.08),
      sh = (hw * 0.68) / lp.n;
    for (let k = 0; k < lp.n; k++) {
      g.fillStyle = lp.L[k] ? lp.col[k] : '#5b1414';
      g.fillRect(lx, -hw * 0.04 - (k + 1) * sh, sw, sh);
      g.fillStyle = lp.R[k] ? lp.col[k] : '#5b1414';
      g.fillRect(lx, hw * 0.04 + k * sh, sw, sh);
    }
  }
}
/** 戰略地圖車輛的車頂燈號（沿用戰術畫面 tacLightPat；舊式旋轉燈以左右交替表示） */
function mapLightPat(u, st, t) {
  const lv = typeof tacVehLv === 'function' ? tacVehLv(u) : 1;
  const cfg = u.cfg && u.cfg.body ? u.cfg.body : null;
  const strobe = !!((u.vstats && u.vstats.strobe) || (cfg && cfg.light === 'strobe'));
  if (typeof tacLightPat !== 'function' || (lv === 0 && !strobe)) {
    const on = (t * 2.2) % 1 < 0.5;
    return { n: 1, L: [on], R: [!on], col: ['#ff2d26'] };
  }
  return tacLightPat(st === 'amb' || st === 'bus', lv, strobe, t, vehFlashMode(u));
}
/** 已派遣但仍在自家分隊整裝倒數（尚未駛出車庫） @param {Unit} u */
function mapInGarage(u) {
  const sp = u.st === 'go' && u.turn > 0 && typeof SPOT !== 'undefined' ? SPOT[u.si] : null;
  return !!(sp && sp.x && Math.abs(u.x - sp.x[0]) + Math.abs(u.y - sp.x[1]) < 1.5);
}
// 戰略地圖最底部真實比例尺（最放大現場模式下顯示於左下角，對齊 20m/格 與 3.4m 車道標線）
function mapScaleBar(c) {
  const ppm = c / MAP_SIG_CELL_M;
  const barM = 20,
    barPx = barM * ppm,
    lanePx = 3.4 * ppm;
  const x = 14,
    y = ch - 18;
  ctx.save();
  ctx.fillStyle = 'rgba(10,11,13,.8)';
  rr(x - 8, y - 24, Math.max(barPx + 24, 128), 32, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.16)';
  ctx.lineWidth = 1;
  rr(x - 8, y - 24, Math.max(barPx + 24, 128), 32, 5);
  ctx.stroke();
  // 20m 比例線＋3.4m 車道標線刻段
  ctx.strokeStyle = '#e6e3db';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x, y);
  ctx.lineTo(x + barPx, y);
  ctx.lineTo(x + barPx, y - 4);
  ctx.stroke();
  ctx.fillStyle = '#38d39f';
  ctx.fillRect(x, y - 2.2, lanePx, 2.2);
  ctx.fillStyle = '#e6e3db';
  ctx.font = '600 10px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('20m（1格） · 綠段 3.4m 車道', x, y - 13);
  ctx.restore();
}
function draw() {
  const c = cell(),
    m = Math.min(c, 44); // m：標記尺寸上限，放大時地圖細節變多但圖示不再無限放大
  ctx.fillStyle = '#0b0b0a';
  ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const x0 = Math.max(0, Math.floor(cam.x / c)),
    x1 = Math.min(N - 1, Math.ceil((cam.x + cw) / c));
  const y0 = Math.max(0, Math.floor(cam.y / c)),
    y1 = Math.min(N - 1, Math.ceil((cam.y + ch) / c));
  if (bgScale !== c && (!bgScale || performance.now() - zoomT > 140) && !bakeBG()) bgScale = 0;
  if (bgScale) ctx.drawImage(bgc, 0, 0, N * c, N * c);
  else {
    drawTerrain(c, x0, x1, y0, y1);
    gridLines(c, x0, x1, y0, y1);
  }
  if (mapHeatOn) drawHeatmap(c, x0, x1, y0, y1);
  if (typeof trafficDrawMap === 'function') trafficDrawMap(ctx, c, x0, x1, y0, y1);
  mapSignalsDraw(ctx, c, x0, x1, y0, y1);
  mapFlashDraw(ctx, c, x0, x1, y0, y1);
  routeShields(c, x0, x1, y0, y1);
  if (c < 40) mapLabels(c);
  mapHydrantsDraw(ctx, c, m, x0, x1, y0, y1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const box = (x0, y0, w, h, col, t, sub, subOut) => {
    const pad = Math.min(2, c * 0.12),
      px = x0 * c + pad,
      py = y0 * c + pad,
      pw = Math.max(2, w * c - pad * 2),
      ph = Math.max(2, h * c - pad * 2);
    const s2 = Math.min(pw, ph),
      cx = px + pw / 2,
      cy = py + ph / 2;
    ctx.fillStyle = col;
    rr(px, py, pw, ph, Math.max(1.5, Math.min(s2 * 0.2, m * 0.2)));
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const inSub = !!(sub && !subOut && c >= 22 && pw >= 32 && s2 >= 18);
    if (s2 >= 10) {
      ctx.fillStyle = '#fff';
      ctx.font = '500 ' + Math.min(s2 * (t.length > 1 ? 0.36 : 0.44), m * 0.76) + 'px ' + FONT;
      ctx.fillText(t, cx, cy - (inSub ? s2 * 0.11 : 0));
    }
    if (inSub) {
      ctx.fillStyle = 'rgba(235,240,248,.92)';
      ctx.font = '400 ' + Math.max(9.5, Math.min(m * 0.3, pw / Math.max(2.6, sub.length * 1.05))) + 'px ' + FONT;
      ctx.fillText(sub, cx, cy + s2 * 0.3);
    } else if (sub && c >= 26) {
      ctx.fillStyle = '#b9b5ac';
      ctx.font = '400 ' + Math.max(9.5, m * 0.28) + 'px ' + FONT;
      ctx.fillText(sub, cx, py + ph + Math.max(7, m * 0.28));
    }
  };
  // 消防學校（楠林）與緊鄰之警訓中心（依實際佔地格數繪製，隨縮放等比例縮放）
  if (SCHOOL) {
    schoolLive(c);
    if (c < 34) box(SCHOOL.x0, SCHOOL.y0, SCHOOL.w || 2, SCHOOL.h || 2, '#6a4fb0', '校', '訓練中心');
    if (sel === SCHOOL_ID) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      rr(SCHOOL.x0 * c - 2, SCHOOL.y0 * c - 2, (SCHOOL.w || 2) * c + 4, (SCHOOL.h || 2) * c + 4, Math.max(3, m * 0.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (typeof POL_TC !== 'undefined' && POL_TC) {
    if (c < 34) box(POL_TC.x0, POL_TC.y0, POL_TC.w || 1, POL_TC.h || 2, '#1d4ed8', '警', '');
    if (sel === POL_TC_ID) {
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      rr(POL_TC.x0 * c - 2, POL_TC.y0 * c - 2, (POL_TC.w || 1) * c + 4, (POL_TC.h || 2) * c + 4, Math.max(3, m * 0.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (typeof MTN_TC !== 'undefined' && MTN_TC) {
    if (c < 34) box(MTN_TC.x0, MTN_TC.y0, MTN_TC.w || 2, MTN_TC.h || 2, '#2f7d4a', '山', '山域訓練場');
    if (sel === MTN_TC_ID) {
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      rr(MTN_TC.x0 * c - 2, MTN_TC.y0 * c - 2, (MTN_TC.w || 2) * c + 4, (MTN_TC.h || 2) * c + 4, Math.max(3, m * 0.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // 放大後：分隊、醫院、機場與地標改畫俯視圖（map-sites.js），否則依實際格數等比例縮放繪製
  drawTHSR(c, x0, x1, y0, y1);
  if (c >= 34) lmkLabels(c, x0, x1, y0, y1);
  if (c < 34) for (const lm of LMK) box(lm.x0, lm.y0, lm.w || 1, lm.h || 1, lm.col, lm.ic, lm.n);
  const hospDrawnU = new Set();
  ST_TURN_U.clear();
  if (c >= 34) siteOverlay(c, x0, x1, y0, y1, hospDrawnU);
  if (c < 34) HOSP.forEach((h) => box(h.p[0], h.p[1], h.w || 1, h.h || 1, '#1a6bb8', '醫', h.n));
  if (c < 34)
    for (let i = 0; i < S.nst; i++) {
      const s = SPOT[i];
      if (s.cells && s.cells[1]) box(s.cells[1][0], s.cells[1][1], 1, 1, '#4d5d72', '局', '局本部', 1);
      box(
        s.p[0],
        s.p[1],
        1,
        1,
        s.n === '機場' ? '#b8902a' : isPortSt(s.n) ? '#1f7a8c' : '#a8431f',
        s.n,
        (s.cells ? '局本部 · ' : '') + '待 ' + (S.ix ? S.ix.idle[i] : 0),
        1,
      );
    }
  if (typeof HQ_ID !== 'undefined' && sel === HQ_ID) {
    const hq = SPOT.find((s) => s.n === '成德'),
      cs = hq && (hq.cells || (hq.p ? [hq.p] : null));
    if (cs && cs.length) {
      const hx0 = Math.min(...cs.map((q) => q[0])),
        hy0 = Math.min(...cs.map((q) => q[1]));
      const hx1 = Math.max(...cs.map((q) => q[0])) + 1,
        hy1 = Math.max(...cs.map((q) => q[1])) + 1;
      ctx.strokeStyle = '#e9a13b';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      rr(hx0 * c - 2, hy0 * c - 2, (hx1 - hx0) * c + 4, (hy1 - hy0) * c + 4, Math.max(3, m * 0.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const d of S.duties) {
    const x = (d.x + 0.5) * c,
      y = (d.y + 0.5) * c;
    ctx.fillStyle = d.unit ? '#7f77dd' : '#46443f';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, m * 0.33), 0, TAU);
    ctx.fill();
    if (c >= 13) {
      ctx.fillStyle = '#eceae3';
      ctx.font = '500 ' + m * 0.3 + 'px ' + FONT;
      ctx.fillText('公', x, y);
    }
    if (sel === d.id) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x, y, m * 0.66, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (typeof hazDrawMap === 'function') hazDrawMap(ctx, c);
  if (typeof fiDrawMap === 'function') fiDrawMap(ctx, c);
  if (typeof sdayDrawMap === 'function') sdayDrawMap(ctx, c, x0, x1, y0, y1);
  if (typeof tacSecDrawMap === 'function') tacSecDrawMap(ctx, c);
  wfDrawMap(ctx, c);
  // 放大到門檻以上：畫面內的案件直接在地圖上畫出現場圖層（車輛、水線、人員、火煙），與現場面板共用繪製
  const live = new Set(),
    liveU = new Set();
  // 門檻前 SC_FADE 像素開始淡入，到門檻時完全取代一般標記
  const fa = Math.max(0, Math.min(1, (c - SC_MAP + SC_FADE) / SC_FADE));
  if (fa > 0) {
    const X = (v) => v * c,
      nf = dayNF() * fa;
    if (nf > 0.01) mapNight(c, x0, x1, y0, y1, nf);
    const g = fontCap(ctx, 15);
    for (const inc of S.inc) {
      if (inc.wf || inc.x < x0 - 3 || inc.x > x1 + 3 || inc.y < y0 - 3 || inc.y > y1 + 3) continue;
      live.add(inc.id);
      for (const u of onScene(inc)) if (u.st !== 'idle' && u.st !== 'oos' && u.st !== 'back') liveU.add(u.id);
      ctx.save();
      ctx.globalAlpha = fa;
      try {
        sceneLayers(inc, g, c, X, X, x0, x1, y0, y1, nf, true);
      } catch (e) {
        console.error(e);
      }
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    }
  }
  for (const inc of S.inc) {
    const d = KIND[inc.k];
    if (!addrKnown(inc)) {
      // 報案人尚未報出地址前：以基地台模糊定位圈顯示大致區域，避免提早洩露精確座標
      const jx = (((inc.id * 37) % 7) - 3) * 0.45,
        jy = (((inc.id * 53) % 7) - 3) * 0.45;
      const fx = (inc.x + 0.5 + jx) * c,
        fy = (inc.y + 0.5 + jy) * c,
        fr2 = Math.max(18, c * 3.2),
        pl = 0.5 + 0.5 * Math.sin(S.t * 4.5);
      ctx.save();
      ctx.fillStyle = 'rgba(233,161,59,' + (0.06 + 0.05 * pl) + ')';
      ctx.beginPath();
      ctx.arc(fx, fy, fr2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = sel === inc.id ? '#fff' : 'rgba(233,161,59,.75)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(fx, fy, fr2, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      if (c >= 9) {
        ctx.fillStyle = '#f6c97a';
        ctx.font = '500 ' + Math.max(10, m * 0.32) + 'px ' + FONT;
        ctx.fillText('📍 定位中', fx, fy);
      }
      ctx.restore();
      continue;
    }
    if (live.has(inc.id) && fa >= 1) {
      mapIncTag(inc, d, c, m);
      continue;
    }
    if (inc.rev && d.w && inc.hp && inc.hy && inc.hooked && !inc.tender) {
      ctx.strokeStyle = 'rgba(93,202,165,.85)';
      ctx.lineWidth = Math.max(1.5, m * 0.12);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // 由消防栓沿道路接到進場口（hp 已依序由栓往進場口排列）
      ctx.beginPath();
      if (c >= 34) {
        // 近看：由消防栓本體的出水口（地上式在人行道上，先下到路緣外的車道）接出
        const bx = inc.hy[0] * c,
          by = inc.hy[1] * c,
          nx = inc.hp[0] ? (inc.hp[0][0] + 0.5) * c : bx + c / 2,
          ny = inc.hp[0] ? (inc.hp[0][1] + 0.5) * c : by + c / 2;
        const st = mapHydHoseStart(mapHydGeom(inc.hy[0], inc.hy[1], c, true), bx, by, nx, ny);
        ctx.moveTo(st[0][0], st[0][1]);
        for (let i = 1; i < st.length; i++) ctx.lineTo(st[i][0], st[i][1]);
      } else ctx.moveTo((inc.hy[0] + 0.5) * c, (inc.hy[1] + 0.5) * c);
      for (const p of inc.hp) ctx.lineTo((p[0] + 0.5) * c, (p[1] + 0.5) * c);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
    const cx = (inc.x + 0.5) * c,
      cy = (inc.y + 0.5) * c,
      pl = 0.5 + 0.5 * Math.sin(S.t * 4.5);
    const col = inc.rev ? d.col : C.unk;
    const sz = inc.rev && d.fire ? Math.min(1.8, 0.85 + inc.pm.area / 420) : 0.85;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.16 + 0.14 * pl;
    ctx.beginPath();
    ctx.arc(cx, cy, m * sz, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4, m * 0.38), 0, TAU);
    ctx.fill();
    if (c >= 12) {
      ctx.fillStyle = '#100f0e';
      ctx.font = '500 ' + m * 0.42 + 'px ' + FONT;
      ctx.fillText(inc.rev ? d.ch : '？', cx, cy);
    }
    const rad = Math.max(6, m * 0.55);
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.lineWidth = Math.max(1.5, m * 0.09);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, TAU);
    ctx.stroke();
    const fr = Math.max(0, Math.min(1, inc.work > 0 ? inc.work / inc.dur : inc.left / inc.max));
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + TAU * fr);
    ctx.stroke();
    if (inc.rev && c >= 16 && (inc.pm.trap > 0 || inc.pm.lvl > 1)) {
      const lb = (inc.pm.lvl > 1 ? '第' + inc.pm.lvl + '報 ' : '') + (inc.pm.trap > 0 ? '困' + inc.pm.trap : '');
      ctx.font = '500 ' + m * 0.28 + 'px ' + FONT;
      const tw = ctx.measureText(lb).width + 7;
      ctx.fillStyle = 'rgba(0,0,0,.8)';
      rr(cx - tw / 2, cy - m * 1.02, tw, m * 0.34, 3);
      ctx.fill();
      ctx.fillStyle = '#f0dcdc';
      ctx.fillText(lb, cx, cy - m * 0.85);
    }
    if (sel === inc.id) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.6, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const vehLod = mapVehLod(c);
  for (const u of S.units) {
    if (u.st === 'idle' || u.st === 'oos' || u.st === 'away') {
      _MAP_VEH_VIS.delete(u.id);
      continue;
    }
    if (hospDrawnU.has(u.id) || ST_TURN_U.has(u.id) || (fa >= 1 && liveU.has(u.id))) continue;
    // 整裝出動中（分隊門口倒數未完）：車還在車庫裡，跑完出勤進度環才出現在馬路上
    if (mapInGarage(u)) continue;
    const vis = mapUnitVisual(u, c);
    const cx = vis.cx,
      cy = vis.cy,
      uhd = vis.hd;
    const wk = K(Math.round(u.x), Math.round(u.y)),
      afloat = !RD[wk] && TR[wk] === 1;
    const mv = MAP_MOVING_ST.has(u.st),
      lightOn = MAP_LIGHT_ST.has(u.st);
    const fadeOut = fa > 0 && liveU.has(u.id) ? 1 - fa : 1;
    if (fadeOut <= 0.01) continue;
    ctx.save();
    if (fadeOut < 1) ctx.globalAlpha = fadeOut;
    let badgeDx = 0,
      badgeDy = 0,
      labelY = 0;
    if (vehLod === 2) {
      // 最放大（c >= SC_MAP）：車輛細節俯視圖，嚴格對齊 20m/格 真實道路標線比例與平滑車頭方向
      const ppm = c / MAP_SIG_CELL_M;
      const [vl, vw] = typeof tacVehDim === 'function' ? tacVehDim(u.code, ppm, 0, u, true) : [8 * ppm, 2.5 * ppm];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(uhd);
      if (afloat) {
        mapVehSimple(ctx, u, S.t, vl, vw, mv, lightOn, true);
      } else if (typeof tacVeh === 'function') {
        tacVeh(ctx, u, S.t, vl, vw, mv ? 0.75 : 0);
      } else {
        mapVehSimple(ctx, u, S.t, vl, vw, mv, lightOn, false);
      }
      ctx.restore();
      labelY = cy + Math.max(vw * 0.72 + 5, 10);
    } else if (vehLod === 1) {
      // 次放大（20 <= c < SC_MAP）：車輛簡化俯視圖、面朝方向、尺寸固定清晰不用對齊車道
      const st = typeof TAC_VSTYLE !== 'undefined' ? TAC_VSTYLE[u.code] || 'pump' : 'pump';
      const longV = st === 'aerial' || st === 'platform' || st === 'tank' || st === 'bus' || st === 'arff';
      const shortV = st === 'amb' || st === 'cmd' || st === 'util' || st === 'util4' || st === 'robot';
      const sw = Math.max(9.5, Math.min(13.5, 8.2 + (c - MAP_LOD_MID) * 0.14));
      const sl = sw * (longV ? 2.75 : shortV ? 2.05 : 2.38);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(uhd);
      mapVehSimple(ctx, u, S.t, sl, sw, mv, lightOn, afloat);
      ctx.restore();
      badgeDx = Math.max(8, sl * 0.34);
      badgeDy = -Math.max(11, sw * 0.85 + 5);
      labelY = cy + Math.max(sw * 0.72 + 5, 11);
    } else {
      // 次次放大（c < 20）：車輛 CAD 圖標固定橫放不旋轉，內含車輛呼號（數字代碼）
      const bw = Math.max(16, Math.min(26, c * 1.42 + 4)),
        bh = Math.max(10.5, Math.min(15, c * 0.72 + 4));
      ctx.save();
      ctx.translate(cx, cy);
      mapVehCadIcon(ctx, u, S.t, bw, bh, lightOn);
      ctx.restore();
      badgeDx = bw * 0.5 + 1;
      badgeDy = -bh * 0.5 - 5;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 「塞」「綠」「燈」僅顯示於沒有實體紅綠燈的圖層（vehLod < 2，即 c < SC_MAP）
    if (vehLod < 2) {
      if (u.jam && u.jam >= 2 && c >= 10) {
        ctx.fillStyle = 'rgba(240,90,84,.92)';
        rr(cx + badgeDx, cy + badgeDy, 13, 12, 3);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 8.5px ' + FONT;
        ctx.fillText('塞', cx + badgeDx + 6.5, cy + badgeDy + 6);
      } else if (u.evp && (c >= 14 || (typeof mapTrafficOn !== 'undefined' && mapTrafficOn && c >= 10))) {
        ctx.fillStyle = 'rgba(56,211,159,.92)';
        rr(cx + badgeDx, cy + badgeDy, 13, 12, 3);
        ctx.fill();
        ctx.fillStyle = '#072219';
        ctx.font = '700 8.5px ' + FONT;
        ctx.fillText('綠', cx + badgeDx + 6.5, cy + badgeDy + 6);
      } else if (u.sigWait === 2 && u.st !== 'go' && u.st !== 'tx' && u.st !== 'hosp' && c >= 14) {
        ctx.fillStyle = 'rgba(226,86,79,.88)';
        rr(cx + badgeDx, cy + badgeDy, 13, 12, 3);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 8.5px ' + FONT;
        ctx.fillText('燈', cx + badgeDx + 6.5, cy + badgeDy + 6);
      }
    }
    if (selU === u.id) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(m * 0.38, 12), 0, TAU);
      ctx.stroke();
    }
    // 次放大與最放大皆顯示完整車輛呼號；次次放大已在橫向 CAD 圖標內顯示呼號數字代碼
    if (vehLod >= 1) {
      const lb = u.cs + (u.mode ? ' ' + u.mode : '');
      const fsz = vehLod === 2 ? 10.5 : Math.max(9.5, Math.min(11, c * 0.32));
      ctx.font = '600 ' + fsz + 'px ' + FONT;
      const tw = ctx.measureText(lb).width + 6;
      const th = Math.round(fsz + 4);
      ctx.fillStyle = 'rgba(0,0,0,.8)';
      rr(cx - tw / 2, labelY, tw, th, 3);
      ctx.fill();
      ctx.fillStyle = '#ece9e1';
      ctx.fillText(lb, cx, labelY + th / 2);
    }
    ctx.restore();
  }
  epaDraw(ctx, c);
  // 地圖現場模式：選取中的車輛外框
  if (fa >= 1 && selU && liveU.has(selU)) {
    const u = S.units.find((x) => x.id === selU);
    if (u) {
      const [ux, uy] = mapUnitPos(u, c);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(ux, uy, Math.max(16, (5.5 * c) / MAP_SIG_CELL_M), 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  EDGE.length = 0;
  if (fa >= 1) {
    mapEdgeTags(c, x0, x1, y0, y1);
    mapScaleBar(c);
    miniMap(c);
  }
  const lg = $('legend');
  if (lg) {
    const v = fa >= 1 ? 'none' : '';
    if (lg.style.display !== v) lg.style.display = v;
  }
}
// 地圖現場模式的門檻（每格像素）
const SC_MAP = 56,
  SC_FADE = 12;
// 現場模式下的案件標籤：案類、報數與受困、作業進度，畫在災點上方
function mapIncTag(inc, d, c, m) {
  const cx = (inc.x + 0.5) * c,
    cy = (inc.y + 0.5) * c - c * 1.15;
  const lb =
    (inc.rev ? d.n : '未到場 · 災情未明') +
    (inc.rev && inc.pm.lvl > 1 ? '　第' + inc.pm.lvl + '報' : '') +
    (inc.rev && inc.pm.trap > 0 ? '　困' + inc.pm.trap : '');
  ctx.font = '600 ' + Math.max(11, m * 0.3) + 'px ' + FONT;
  const tw = ctx.measureText(lb).width + 16,
    th = Math.max(18, m * 0.48),
    col = inc.rev ? d.col : C.unk;
  ctx.fillStyle = 'rgba(10,10,9,.82)';
  rr(cx - tw / 2, cy - th / 2, tw, th, 4);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.fillRect(cx - tw / 2, cy - th / 2, 4, th);
  const fr = Math.max(0, Math.min(1, inc.work > 0 ? inc.work / inc.dur : inc.left / inc.max));
  ctx.fillStyle = 'rgba(255,255,255,.12)';
  ctx.fillRect(cx - tw / 2 + 4, cy + th / 2 - 3, tw - 4, 3);
  ctx.fillStyle = col;
  ctx.fillRect(cx - tw / 2 + 4, cy + th / 2 - 3, (tw - 4) * fr, 3);
  ctx.fillStyle = '#eceae3';
  ctx.fillText(lb, cx + 2, cy - 1);
  if (sel === inc.id) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    rr(cx - tw / 2 - 3, cy - th / 2 - 3, tw + 6, th + 6, 6);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
// 現場圖層的文字原本隨格子放大；地圖放大時格子很大，用代理把字級限制在 max 像素內
function fontCap(g, max) {
  if (g._cap && g._capMax === max) return g._cap;
  g._capMax = max;
  return (g._cap = new Proxy(g, {
    get: (o, k) => {
      const v = o[k];
      return typeof v === 'function' ? v.bind(o) : v;
    },
    set: (o, k, v) => {
      if (k === 'font') v = String(v).replace(/([\d.]+)px/, (a, n) => Math.min(+n, max) + 'px');
      o[k] = v;
      return true;
    },
  }));
}
// 選取案件時鏡頭飛到現場：縮放以對數內插、中心點以緩動內插，約 0.7 秒
let fly = null;
const FLY_C = 84; // 飛到現場時的每格像素（高於 SC_MAP，進入地圖現場模式）
function flyTo(o) {
  const c0 = cell(),
    z1 = Math.max(zoom, Math.min(6, FLY_C / base));
  fly = {
    t0: -1,
    dur: 0.7,
    z0: zoom,
    z1,
    x0: (cam.x + cw / 2) / c0,
    y0: (cam.y + ch / 2) / c0,
    x1: o.x + 0.5,
    y1: o.y + 0.5,
  };
}
function flyStep(ts) {
  if (!fly) return;
  if (fly.t0 < 0) fly.t0 = ts;
  const k = Math.min(1, (ts - fly.t0) / 1000 / fly.dur),
    e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  zoom = fly.z0 * Math.pow(fly.z1 / fly.z0, e);
  zoomT = performance.now();
  const c = cell(),
    wx = fly.x0 + (fly.x1 - fly.x0) * e,
    wy = fly.y0 + (fly.y1 - fly.y0) * e;
  cam.x = wx * c - cw / 2;
  cam.y = wy * c - ch / 2;
  clamp();
  if (k >= 1) fly = null;
}
// 畫面外案件的邊緣指標（地圖現場模式）：貼在畫面邊緣指向案件，點按飛過去
const EDGE = [];
function mapEdgeTags(c, x0, x1, y0, y1) {
  const mx = cw / 2,
    my = ch / 2,
    pad = 22;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const inc of S.inc) {
    const sx = (inc.x + 0.5) * c - cam.x,
      sy = (inc.y + 0.5) * c - cam.y;
    if (sx > -c * 0.5 && sx < cw + c * 0.5 && sy > -c * 0.5 && sy < ch + c * 0.5) continue;
    const dx = sx - mx,
      dy = sy - my,
      k = Math.min((mx - pad) / Math.max(1e-6, Math.abs(dx)), (my - pad) / Math.max(1e-6, Math.abs(dy)));
    const ex = mx + dx * k,
      ey = my + dy * k,
      d = KIND[inc.k],
      col = inc.rev ? d.col : C.unk,
      a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(9, -6);
    ctx.lineTo(9, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(10,10,9,.85)';
    ctx.beginPath();
    ctx.arc(ex, ey, 12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = sel === inc.id ? '#fff' : col;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#eceae3';
    ctx.font = '600 12px ' + FONT;
    ctx.fillText(inc.rev ? d.ch : '？', ex, ey + 0.5);
    ctx.font = '500 10px ' + FONT;
    const lb = inc.rev ? d.n : '未到場',
      tw = ctx.measureText(lb).width + 6,
      ly = ey + (ey > ch - 40 ? -22 : 22);
    ctx.fillStyle = 'rgba(10,10,9,.8)';
    rr(ex - tw / 2, ly - 7, tw, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#b9b5ac';
    ctx.fillText(lb, ex, ly);
    EDGE.push({ x: ex, y: ey, id: inc.id });
  }
}
// 全市縮圖（地圖現場模式右下角）：顯示目前視野與各案件，點按移動視野
const MINI = { cv: null, key: '', x: 0, y: 0, s: 0 };
function miniMap(c) {
  const s = Math.min(150, Math.max(96, Math.min(cw, ch) * 0.22)),
    x = cw - s - 12,
    y = ch - s - 12;
  MINI.x = x;
  MINI.y = y;
  MINI.s = s;
  const key = s + ',' + dpr + ',' + S.mapV;
  if (MINI.key !== key) {
    MINI.key = key;
    const mc = MINI.cv || (MINI.cv = document.createElement('canvas'));
    mc.width = Math.round(s * dpr);
    mc.height = Math.round(s * dpr);
    const g = mc.getContext('2d'),
      q = (s * dpr) / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const k = K(i, j),
          tt = TR[k];
        g.fillStyle = RD[k]
          ? RD[k] === 4
            ? '#6a6050'
            : '#3a3a35'
          : tt === 1
            ? '#14324a'
            : tt === 2
              ? '#1c3322'
              : tt === 3
                ? '#263040'
                : tt === 4
                  ? '#26282c'
                  : tt === 5
                    ? '#242d1c'
                    : tt === 6
                      ? '#173540'
                      : tt === 7
                        ? '#33373d'
                        : '#1c1c1a';
        g.fillRect(i * q, j * q, q + 0.5, q + 0.5);
      }
  }
  ctx.fillStyle = 'rgba(10,10,9,.85)';
  rr(x - 4, y - 4, s + 8, s + 8, 6);
  ctx.fill();
  ctx.drawImage(MINI.cv, x, y, s, s);
  const q = s / N;
  for (const inc of S.inc) {
    const d = KIND[inc.k];
    ctx.fillStyle = inc.rev ? d.col : C.unk;
    ctx.beginPath();
    ctx.arc(x + (inc.x + 0.5) * q, y + (inc.y + 0.5) * q, sel === inc.id ? 4 : 2.6, 0, TAU);
    ctx.fill();
    if (sel === inc.id) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + (cam.x / c) * q, y + (cam.y / c) * q, Math.max(3, (cw / c) * q), Math.max(3, (ch / c) * q));
  ctx.strokeStyle = 'rgba(255,255,255,.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 0.5, y - 0.5, s + 1, s + 1);
}
// 地圖現場模式的點按判定：縮圖（回傳 true 表示已處理）與邊緣指標
function mapOverlayHit(sx, sy) {
  if (cell() < SC_MAP) return false;
  if (MINI.s && sx >= MINI.x - 4 && sx <= MINI.x + MINI.s + 4 && sy >= MINI.y - 4 && sy <= MINI.y + MINI.s + 4) {
    const c = cell(),
      q = MINI.s / N,
      wx = Math.max(0, Math.min(N, (sx - MINI.x) / q)),
      wy = Math.max(0, Math.min(N, (sy - MINI.y) / q));
    fly = null;
    cam.x = wx * c - cw / 2;
    cam.y = wy * c - ch / 2;
    clamp();
    return true;
  }
  for (const e of EDGE)
    if (Math.hypot(sx - e.x, sy - e.y) < 16) {
      selInc(e.id);
      return true;
    }
  return false;
}
// 地圖現場模式點選車輛：回傳最近的現場車輛 id（同步右側車道對齊座標）
function mapUnitHit(x, y) {
  const c = cell();
  let best = null,
    bd = 0.5;
  for (const u of S.units) {
    if (u.st === 'idle' || u.st === 'oos' || u.st === 'away') continue;
    if (mapInGarage(u)) continue;
    const [ux, uy] = mapUnitPos(u, c);
    const d = Math.hypot(ux / c - x, uy / c - y);
    if (d < bd) {
      bd = d;
      best = u.id;
    }
  }
  return best;
}
// 地圖現場模式的夜間：整體壓暗、住家窗光、路燈；窗光位置與街廓細節的建物量體一致
let _lampGlow = null;
function mapNight(c, x0, x1, y0, y1, nf) {
  ctx.fillStyle = 'rgba(8,12,28,' + (0.55 * nf).toFixed(3) + ')';
  ctx.fillRect(x0 * c, y0 * c, (x1 - x0 + 1) * c, (y1 - y0 + 1) * c);
  if (c < 34) return;
  if (!_lampGlow) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,210,140,.32)');
    gr.addColorStop(1, 'rgba(255,210,140,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    _lampGlow = cv;
  }
  const fl = 0.75 + 0.25 * Math.sin(S.t * 0.7),
    rad = c * 0.6,
    lampCol = 'rgba(255,230,180,' + (0.9 * nf).toFixed(2) + ')';
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      const k = K(x, y),
        t = TR[k],
        r = RD[k],
        px = x * c,
        py = y * c,
        s = SH[k];
      if (r) {
        if (r <= 3 && hsh(k, 50) > (inCity(x, y) ? 0.55 : 0.85)) {
          const gx = px + c * 0.08,
            gy = py + c * 0.08;
          ctx.save();
          ctx.globalAlpha = nf;
          ctx.drawImage(_lampGlow, gx - rad, gy - rad, rad * 2, rad * 2);
          ctx.restore();
          ctx.fillStyle = lampCol;
          ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
        }
        continue;
      }
      if (t !== 0) continue;
      ctx.fillStyle = 'rgba(255,206,130,' + (0.75 * nf * fl).toFixed(3) + ')';
      if (inCity(x, y)) {
        const g = c * 0.07,
          n = s < 0.4 ? 3 : 2,
          q = (c - g * 2) / n;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            if (hsh(k, i * 3 + j) < 0.18 || hsh(k, i * 3 + j + 60) < 0.45) continue;
            const bx = px + g + i * q + q * 0.08,
              by = py + g + j * q + q * 0.08,
              bw = q * (0.62 + 0.3 * hsh(k, i + j * 5 + 9)),
              bh = q * (0.62 + 0.3 * hsh(k, i * 7 + j + 4));
            for (let w = 0; w < 3; w++)
              if (hsh(k, i * 9 + j * 3 + w + 70) > 0.4)
                ctx.fillRect(
                  bx + bw * (0.15 + w * 0.27),
                  by + bh * (0.3 + 0.3 * hsh(k, w + 80)),
                  Math.max(1.5, bw * 0.12),
                  Math.max(1.5, bh * 0.1),
                );
          }
      } else if (hsh(k, 40) > 0.35) {
        ctx.fillRect(
          px + c * (0.2 + 0.5 * hsh(k, 41)),
          py + c * (0.25 + 0.4 * hsh(k, 42)),
          Math.max(2, c * 0.07),
          Math.max(2, c * 0.06),
        );
      }
    }
}

// 地名：鄉鎮、港屏溪、台灣海峽（中低倍率時顯示，放大後隱藏）
function mapLabels(c) {
  const al = Math.min(1, (40 - c) / 12);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lb = (s, x, y, sz, col, rot) => {
    ctx.save();
    ctx.translate(x * c, y * c);
    if (rot) ctx.rotate(rot);
    ctx.font = '600 ' + sz + 'px ' + FONT;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8,8,7,' + (0.7 * al).toFixed(2) + ')';
    ctx.strokeText(s, 0, 0);
    ctx.fillStyle = col.replace('A', (al * 0.85).toFixed(2));
    ctx.fillText(s, 0, 0);
    ctx.restore();
  };
  for (const t of RTOWN) lb(t.n + '區', t.c[0] + 0.5, t.c[1] - t.r - 1.2, 13, 'rgba(236,230,210,A)');
  const usz = c < 7 ? 11 : 12;
  /** @type {Array<[string,number,number]>} */
  const UDIST = [
    ['岡原', 52, 3],
    ['燕坪', 71, 12],
    ['左屯', 14, 10],
    ['楠林', 37, 6],
    ['仁和', 54, 28],
    ['鼓嶺', 17, 39],
    ['三榮', 45, 42],
    ['鳥柏', 83, 42],
    ['鹽洲', 17, 58],
    ['前鑫', 28, 58],
    ['新榮', 44, 59],
    ['苓和', 62, 56],
    ['鳳岡', 93, 62],
    ['旗洲', 9, 84],
    ['前津', 31, 75],
    ['小澳', 52, 89],
    ['大埕', 90, 91],
  ];
  for (const [nm, dx, dy] of UDIST) lb(nm + '區', OX + dx, OY + dy, usz, 'rgba(232,226,208,A)');
  lb('高 屏 溪', riverX(84) + 0.5, 84, 13, 'rgba(125,179,232,A)', Math.PI / 2);
  lb('台 灣 海 峽', 5, OY + 62, 13, 'rgba(125,179,232,A)', Math.PI / 2);
  lb('台 灣 海 峽', OX + 12, OY + 128, 13, 'rgba(125,179,232,A)');
  lb('山　區', OX + 128, OY + 14, 13, 'rgba(140,190,140,A)');
  lb('屏 東', Math.min(N - 3, riverX(OY + 110) + 6), OY + 110, 13, 'rgba(200,200,180,A)', Math.PI / 2);
  lb('二 仁 溪', OX + 40, 3.5, 12, 'rgba(125,179,232,A)');
  lb('林港工業區', OX + 93, OY + 131, 12, 'rgba(200,205,215,A)');
  for (const v of FVIL) lb(v.n, v.p[0] + 0.5, v.p[1] + (v.p[1] < 8 ? 2.2 : -1.2), 11, 'rgba(160,200,230,A)');
  if (SCHOOL) lb('消防訓練中心', SCHOOL.p[0] + 0.5, SCHOOL.y0 - 0.6, 12, 'rgba(190,170,240,A)');
  ctx.restore();
}
