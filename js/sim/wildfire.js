// 山火戰略作戰圖：火場在大地圖格子上擴展（每格約 1 公頃），受風向、坡度（地形起伏）、晝夜影響；
// 依風向把火線分成火頭、左翼、右翼、火尾四個分區，把到場車輛與外部支援派到分區執行地面水線、防火線、直升機灑水
'use strict';
const WF_SEC = { head: '火頭', left: '左翼', right: '右翼', tail: '火尾' };
const WF_SECK = ['head', 'left', 'right', 'tail'];
const WF_SCOL = { head: '#e2564f', left: '#e9a13b', right: '#d8c45a', tail: '#7db3e8' };
const WF_TASK = { water: '地面水線', brk: '防火線' };
const WF_D8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
// 燃料：林地 1、草地與農地 .5、市區街廓（房舍）.7、產業道路 .25（窄路擋不太住）、其他道路與水域 0
function wfFu(x, y) {
  if (x < 0 || y < 0 || x >= N || y >= N) return 0;
  const k = K(x, y),
    t = TR[k],
    r = RD[k];
  if (t === 1) return 0;
  if (r) return r === 5 ? 0.25 : 0;
  if (t === 2) return 1;
  if (t === 3 || t === 4) return 0.4;
  return 0.35;
}
const wfUrban = (x, y) =>
  x >= 0 && y >= 0 && x < N && y < N && !RD[K(x, y)] && (TR[K(x, y)] === 0 || TR[K(x, y)] === 3);
// 夜間：直升機停飛；濕度升高，延燒趨緩（與現場畫面的晝夜循環一致）
const wfNight = () => {
  const d = (S.t % 200) / 200;
  return d > 0.62 && d < 0.95;
};
const wfPump = (u) => !!CODE[u.code].cap && u.code !== '61';
function wfInit(inc) {
  // 起火點：離報案地點最近的林地（不是道路）
  let o = null,
    bd = 1e9;
  // 偏好成片林地：距離減去周圍林地密度
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      if (TR[K(x, y)] !== 2 || RD[K(x, y)]) continue;
      let fd = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (ter(x + a, y + b) === 2) fd++;
      const d = Math.hypot(x - inc.x, y - inc.y) - fd * 0.4;
      if (d < bd) {
        bd = d;
        o = [x, y];
      }
    }
  if (!o) o = [inc.x, inc.y];
  const W = (inc.wf = {
    F: new Map(),
    B: new Set(),
    BK: new Set(),
    bp: {},
    o,
    wind: tacWind(),
    peak: 1,
    as: {},
    auto: 1,
    heli: { st: 0, t: 0, n: 0, sec: 'head', cd: 0, fx: [] },
    crew: { st: 0, t: 0, n: 0, sec: 'head' },
    thr: new Set(),
    hit: new Set(),
    lost: 0,
    mop: 0,
    done: 0,
    t0: S.t,
  });
  const minV = inc.wfLv ? 0.55 : 0.3;
  if (W.wind.v < minV) {
    W.wind.v = inc.wfLv ? 0.55 : 0.4;
    W.wind.ms = inc.wfLv ? 5 : 3;
    W.wind.nm = W.wind.nm.replace(/\d+ m/, W.wind.ms + ' m');
  }
  wfIgn(W, o[0], o[1], 0.6);
  // 到場前已燒了一段時間：依通報面積先擴展。若先前以抽象進度處理（玩家沒開作戰圖），依經過時間放大火場、
  // 依已完成進度把內圈轉為已燒毀，讓接手時的火場與先前進度一致
  const p = inc.dur ? Math.min(0.9, (inc.work || 0) / inc.dur) : 0,
    grow = inc.wfAbs ? 1 + Math.min(1.5, (S.t - inc.t0) / 500) : 1;
  const baseN = (inc.wfLv ? 14 : 10) + Math.round((inc.pm.area || 80) / 25);
  const n = Math.min(inc.wfLv ? 24 : 18, Math.round(baseN * grow));
  for (let i = 0; i < n * 3 && W.F.size < n; i++) {
    const ks = [...W.F.keys()],
      k = ks[Math.floor(rng() * ks.length)],
      x = (k / N) | 0,
      y = k % N,
      d = pick(WF_D8);
    wfIgn(W, x + d[0], y + d[1], 0.3 + rng() * 0.4);
  }
  if (inc.wfAbs && p > 0) {
    const L = [...W.F].sort(
      (a, b) => Math.hypot(a[1].x - o[0], a[1].y - o[1]) - Math.hypot(b[1].x - o[0], b[1].y - o[1]),
    );
    for (const [k] of L.slice(0, Math.floor(L.length * p))) {
      W.F.delete(k);
      W.B.add(k);
    }
    const e = wfEdges(W).E.length;
    W.peak = Math.max(1, Math.round(e / Math.max(0.1, 1 - p)));
  }
  // 特殊日整備措施：空勤駐點／林務國軍預編直接啟動快速出勤
  if (inc.wfHeliFast) {
    W.heli.st = 1;
    W.heli.t = 45;
  }
  if (inc.wfCrewFast) {
    W.crew.st = 1;
    W.crew.t = 60;
  }
  radio(
    inc,
    '受理',
    inc.wfAbs
      ? '開啟山火作戰圖：目前燃燒約 ' +
          W.F.size +
          ' 公頃、已燒毀 ' +
          W.B.size +
          ' 公頃，' +
          W.wind.nm +
          '，火頭往' +
          wfDirN(W.wind.d) +
          '延燒。'
      : '山林火警啟動山火作戰圖：起火點在' +
          inc.addr +
          '附近林地，' +
          W.wind.nm +
          '，火頭往' +
          wfDirN(W.wind.d) +
          '延燒' +
          (inc.wfHeliFast || inc.wfCrewFast ? '；預置空勤與地面支援正迅速投入。' : '。'),
  );
}
function wfDirN(d) {
  const a = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
  return ['東', '東南', '南', '西南', '西', '西北', '北', '東北'][((Math.round(a / 45) % 8) + 8) % 8];
}
function wfIgn(W, x, y, h) {
  const k = K(x, y);
  if (W.prot && W.prot.has(k)) return false;
  if (x < 0 || y < 0 || x >= N || y >= N || W.F.has(k) || W.B.has(k) || W.BK.has(k)) return false;
  const fu = wfFu(x, y);
  if (fu <= 0) return false;
  W.F.set(k, { x, y, h, fu, f0: fu, wet: 0 });
  return true;
}
// 火線（仍有可燃鄰格的燃燒格）與分區：以火場重心為中心，順風方向為火頭、逆風為火尾，左右為兩翼
function wfEdges(W) {
  let cx = 0,
    cy = 0,
    n = 0;
  for (const c of W.F.values()) {
    cx += c.x;
    cy += c.y;
    n++;
  }
  if (!n) return { cx: W.o[0], cy: W.o[1], E: [] };
  cx /= n;
  cy /= n;
  const E = [],
    d = W.wind.d;
  for (const c of W.F.values()) {
    if (c.h < 0.05) continue;
    if (
      !WF_D8.some((v) => {
        const x = c.x + v[0],
          y = c.y + v[1],
          k = K(x, y);
        return wfFu(x, y) > 0 && !W.F.has(k) && !W.B.has(k) && !W.BK.has(k);
      })
    )
      continue;
    let vx = c.x - cx,
      vy = c.y - cy;
    const l = Math.hypot(vx, vy);
    if (l < 0.5) {
      vx = d[0];
      vy = d[1];
    } else {
      vx /= l;
      vy /= l;
    }
    const dot = vx * d[0] + vy * d[1],
      cr = vx * d[1] - vy * d[0];
    c.sec = dot > 0.55 ? 'head' : dot < -0.55 ? 'tail' : cr > 0 ? 'left' : 'right';
    E.push(c);
  }
  return { cx, cy, E };
}
// 是否在地面水線可及範圍：2 格內有車輛可到的道路
function wfReach(x, y) {
  for (let dx = -2; dx <= 2; dx++)
    for (let dy = -2; dy <= 2; dy++) {
      const a = x + dx,
        b = y + dy;
      if (a >= 0 && b >= 0 && a < N && b < N && RD[K(a, b)]) return true;
    }
  return false;
}
// 每秒：燃燒、延燒、壓制、防火線、直升機、外部人力、威脅民宅
// 陣風、飛火開關（測試用）
// abs：玩家沒開作戰圖時用抽象進度（測試可關掉以強制跑作戰圖）
const WF_OPT = { gust: 1, spot: 1, abs: 1 };
function wfStep(inc, dt) {
  const W = inc.wf;
  W.acc = (W.acc || 0) + dt;
  if (W.acc < 1) return;
  const s = W.acc;
  W.acc = 0;
  const night = wfNight(),
    rain = !!W.rain,
    wd = W.wind,
    wOK = waterOK(inc) || !!inc.wfWater || onScene(inc).some((u) => u.code === '61' && u.st === 'work');
  // 陣風：每 20～60 秒一陣，風速放大 1.1～1.5 倍、風向偏擺最多約 30 度，持續 10～25 秒；陣風之間風稍弱（×0.85），平均風速大致不變
  const G = W.gust || (W.gust = { g: 0.85, t: 20 + rng() * 30, on: 0, rot: 0 });
  G.t -= s;
  if (!WF_OPT.gust || rain) {
    G.on = 0;
    G.g = rain ? 0.65 : 1;
    G.rot = 0;
    G.t = 99;
  } else if (G.t <= 0) {
    if (G.on) {
      G.on = 0;
      G.g = 0.85;
      G.rot = 0;
      G.t = 20 + rng() * 40;
    } else {
      G.on = 1;
      G.g = 1.1 + rng() * 0.4;
      G.rot = (rng() - 0.5) * 1.05;
      G.t = 10 + rng() * 15;
      if (G.g > 1.3 && !(W.gwT > S.t)) {
        W.gwT = S.t + 60;
        radio(
          inc,
          '現場',
          '陣風增強（約 ' +
            Math.round(wd.ms * G.g) +
            ' m/s），火勢加速往' +
            wfDirN([
              wd.d[0] * Math.cos(G.rot) - wd.d[1] * Math.sin(G.rot),
              wd.d[0] * Math.sin(G.rot) + wd.d[1] * Math.cos(G.rot),
            ]) +
            '延燒，注意飛火！',
        );
      }
    }
  }
  const gd = [
      wd.d[0] * Math.cos(G.rot) - wd.d[1] * Math.sin(G.rot),
      wd.d[0] * Math.sin(G.rot) + wd.d[1] * Math.cos(G.rot),
    ],
    gv = wd.v * G.g;
  W.gd = gd;
  // 燃燒與延燒（鋒面降雨時濕度大增，火勢緩步降溫收斂）
  const ign = [];
  for (const [k, c] of W.F) {
    if (c.wet > 0) c.wet -= s;
    if (c.h <= 0.01) {
      W.F.delete(k);
      W.B.add(k);
      continue;
    } // 已被壓制撲滅
    if (rain) {
      c.h = Math.max(0, c.h - s * 0.022);
      c.fu = Math.max(0, c.fu - s * 0.012);
    } else if (c.fu > 0) {
      c.h = Math.min(1, c.h + s * 0.035 * (1 - c.h) * (night ? 0.6 : 1) * (c.wet > 0 ? 0.2 : 1));
      c.fu = Math.max(0, c.fu - s * 0.004 * c.h);
    } else c.h -= s * 0.03;
    if (c.h <= 0) {
      W.F.delete(k);
      W.B.add(k);
      continue;
    }
    if (c.h < 0.35 || c.wet > 0) continue;
    for (const v of WF_D8) {
      const x = c.x + v[0],
        y = c.y + v[1],
        nk = K(x, y);
      if (W.F.has(nk) || W.B.has(nk) || W.BK.has(nk)) continue;
      const f = wfFu(x, y);
      if (!f) continue;
      const l = Math.hypot(v[0], v[1]),
        dot = (v[0] * gd[0] + v[1] * gd[1]) / l,
        wf = Math.max(0.15, 1 + 1.7 * gv * dot);
      const sl = 1 + Math.max(-0.5, Math.min(1.2, (SH[nk] - SH[k]) * 3)); // 往上坡燒得快
      if (rng() < s * 0.015 * c.h * f * wf * sl * (night ? 0.5 : 1) * (rain ? 0.12 : 1) * (l > 1 ? 0.7 : 1))
        ign.push([x, y]);
    }
    // 民宅威脅
    if (c.h > 0.4)
      for (const v of WF_D8) {
        const x = c.x + v[0],
          y = c.y + v[1],
          nk = K(x, y);
        if (wfUrban(x, y) && !W.thr.has(nk)) {
          W.thr.add(nk);
          if (!(W.thrT > S.t)) {
            W.thrT = S.t + 30;
            radio(inc, '現場', '火線逼近（' + x + ',' + y + '）附近民宅與工寮，請派員周界防護、疏散住戶！');
          }
        }
      }
    if (wfUrban(c.x, c.y) && c.h > 0.5 && !W.hit.has(k)) {
      W.hit.add(k);
      W.lost++;
      const pen = inc.wfWarn ? 0.5 : 1;
      S.rep -= pen;
      radio(
        inc,
        '受理',
        '火勢延燒至（' +
          c.x +
          ',' +
          c.y +
          '）民宅工寮（' +
          (inc.wfWarn ? '住戶已提早撤離，' : '') +
          '評鑑 -' +
          pen +
          '），請加強周界防護。',
      );
      if (S.rep <= 0) {
        S.rep = 0;
        S.over = true;
      }
    }
  }
  // 飛火：猛烈的火線把火星順風送到 2～4 格外，可以跳過道路與防火線。整個火場每秒擲一次（陣風時約 20 秒一處、平時約 70 秒一處），
  // 不隨火場面積放大，避免飛火連鎖失控；鋒面降雨時不生飛火
  if (WF_OPT.spot && !rain && rng() < s * (G.on ? 0.05 : 0.014) * gv * (night ? 0.5 : 1)) {
    const hot = [...W.F.values()].filter((c) => c.h > 0.7 && !(c.wet > 0));
    if (hot.length) {
      const c = hot[Math.floor(rng() * hot.length)],
        d = 2 + rng() * 2,
        a = (rng() - 0.5) * 0.6,
        dx = gd[0] * Math.cos(a) - gd[1] * Math.sin(a),
        dy = gd[0] * Math.sin(a) + gd[1] * Math.cos(a);
      const x = Math.round(c.x + dx * d),
        y = Math.round(c.y + dy * d);
      if (wfFu(x, y) > 0.3 && wfIgn(W, x, y, 0.12)) {
        let jump = '';
        for (let t = 1; t < d; t++) {
          const k = K(Math.round(c.x + dx * t), Math.round(c.y + dy * t));
          if (W.BK.has(k)) jump = '防火線';
          else if (RD[k] && !jump) jump = '道路';
        }
        W.spotN = (W.spotN || 0) + 1;
        if (!(W.spT > S.t)) {
          W.spT = S.t + 25;
          radio(inc, '現場', '飛火' + (jump ? '跳過' + jump : '') + '，在下風處（' + x + ',' + y + '）引燃新火點！');
        }
      }
    }
  }
  for (const p of ign) wfIgn(W, p[0], p[1], 0.15);
  // 分區與派遣
  const { E } = wfEdges(W);
  W.E = E;
  W.peak = Math.max(W.peak, E.length);
  const bySec = {};
  for (const k of WF_SECK) bySec[k] = E.filter((c) => c.sec === k).sort((a, b) => b.h - a.h);
  if (W.auto) wfAuto(inc, W, bySec);
  // 火線持續擴大、現場水箱車不足時，現場指揮主動請求增派（每 2 分鐘最多一次；兵力上限隨火場大小，最多 16 輛）
  {
    const pumps = onScene(inc).filter((u) => wfPump(u)).length,
      want = Math.min(16, 3 + Math.floor(W.F.size / 15));
    if (W.F.size >= 20 && pumps < want && !inc.req && !(W.reqT > S.t)) {
      W.reqT = S.t + 120;
      const thr = W.thr && W.thr.size;
      inc.req = {
        t: 'need',
        s: '火線已擴大到約 ' + W.F.size + ' 公頃' + (thr ? '、逼近民宅' : '') + '，現場水線不足，請求增派水箱車支援。',
        c: '11',
        als: 0,
        cs: '現場指揮',
      };
      inc.reqT = 22;
      radio(inc, '現場指揮', inc.req.s);
    }
  }
  for (const u of onScene(inc)) {
    if (u.st !== 'work') continue;
    const a = W.as[u.id];
    if (!a) continue;
    if (inc.tac && inc.tac.sq.some((q) => q.u === u.id && q.task !== 'idle')) continue; // 正在建物防護戰術場景作業
    const L = bySec[a.sec];
    if (!L || !L.length) continue;
    // 地面水線：先打逼近民宅的火線（建物防護），再打最猛的
    if (a.task === 'water' && wfPump(u)) {
      const thr = (c) => (WF_D8.some((v) => wfUrban(c.x + v[0], c.y + v[1])) ? 1 : 0),
        rc = L.filter((c) => wfReach(c.x, c.y))
          .sort((a, b) => thr(b) - thr(a) || b.h - a.h)
          .slice(0, 1);
      for (const c of rc) {
        c.h = Math.max(0, c.h - s * 0.02 * (wOK ? 1 : 0.4) * (inc.wfWater ? 1.3 : 1) * (u.code === '57' ? 1.2 : 1));
        c.wet = Math.max(c.wet, 4);
      }
    } else if (a.task === 'brk') (a.ahead && a.sec === 'head' ? wfBreakAhead : wfBreak)(W, L, s / 30);
  }
  // 外部人力（林務署、國軍）：開設防火線
  if (W.crew.st === 2) {
    const crRate = (s / 22) * (inc.wfCrewFast ? 1.35 : 1);
    for (let i = 0; i < W.crew.n; i++)
      (W.auto && !W.crew.man && W.crew.sec === 'head' ? wfBreakAhead : wfBreak)(W, bySec[W.crew.sec] || [], crRate);
  }
  // 直升機（白天才能飛）：每 40 秒一趟（預先駐點 30 秒），灑在分區最猛的火線
  const H = W.heli;
  if (H.st === 1) {
    H.t -= s;
    if (H.t <= 0) {
      H.st = 2;
      H.n = 2;
      radio(inc, '空勤', '空勤總隊 2 架直升機抵達，開始吊桶灑水（夜間停飛）。');
    }
  }
  if (H.st === 2 && !night) {
    H.cd -= s;
    if (H.cd <= 0) {
      H.cd = (inc.wfHeliFast ? 30 : 40) / H.n;
      const L = bySec[H.sec] && bySec[H.sec].length ? bySec[H.sec] : E.slice().sort((a, b) => b.h - a.h);
      const c = L[0];
      if (c) {
        for (const v of [[0, 0]].concat(WF_D8)) {
          const g = W.F.get(K(c.x + v[0], c.y + v[1]));
          if (g) {
            g.h = Math.max(0, g.h - 0.35);
            g.wet = 20;
          }
        }
        H.fx.push({ x: c.x, y: c.y, t: S.t });
      }
    }
  }
  if (H.st === 2 && night && !H.nw) {
    H.nw = 1;
    radio(inc, '空勤', '天色已暗，直升機返航待命，天亮後再出勤。');
  }
  if (!night) H.nw = 0;
  const C = W.crew;
  if (C.st === 1) {
    C.t -= s;
    if (C.t <= 0) {
      C.st = 2;
      C.n = 3;
      radio(inc, '林務署', '林務署與國軍 3 個地面班抵達，開始開設防火線。');
    }
  }
}
// 防火線：在分區火線外側隔一格的可燃格清除植被
function wfBreak(W, L, rate) {
  if (!L.length) return;
  let tgt = null,
    bd = 1e9;
  for (const c of L.slice(0, 6))
    for (const v of WF_D8) {
      const x = c.x + v[0] * 2,
        y = c.y + v[1] * 2,
        k = K(x, y);
      if (wfFu(x, y) <= 0 || W.F.has(k) || W.B.has(k) || W.BK.has(k)) continue;
      const d = -(W.bp[k] || 0);
      if (d < bd) {
        bd = d;
        tgt = k;
      }
    }
  if (tgt === null) return;
  W.bp[tgt] = (W.bp[tgt] || 0) + rate;
  if (W.bp[tgt] >= 1) {
    W.BK.add(tgt);
    delete W.bp[tgt];
  }
}
// 自動分派（AI 指揮）：
// - 幫浦車依「可及火線數 × 分區權重 ÷（已派車數+1）」分散到各分區：火頭最優先，兩翼次之（從側翼包夾火頭），逼近民宅的分區加權
// - 所有分區都沒有可及火線的幫浦車，改去開防火線，不閒置
// - 非幫浦車（與改派的幫浦車）在火頭下風處 3～4 格預開防火線，攔截火頭；火頭沒有火線時改到最長的分區
// - 每 30 秒重新評估一次自動派的車；手動指定的不動
// - 火場 6 公頃以上申請直升機，10 公頃以上或有道路到不了的火線就請地面班
const WF_SW = { head: 2, left: 1.3, right: 1.3, tail: 0.6 };
function wfAuto(inc, W, bySec) {
  const reach = {},
    thr = {};
  for (const k of WF_SECK) {
    const L = bySec[k].filter((c) => wfReach(c.x, c.y));
    reach[k] = L.length;
    thr[k] = L.some((c) => WF_D8.some((v) => wfUrban(c.x + v[0], c.y + v[1]))) ? 1 : 0;
  }
  const re = !(W.aiT > S.t);
  if (re) W.aiT = S.t + 30;
  const cnt = { head: 0, left: 0, right: 0, tail: 0 },
    us = onScene(inc).filter((u) => u.st === 'work' && u.code !== '91' && u.code !== '41' && u.code !== '61');
  for (const u of us) {
    const a = W.as[u.id];
    if (a && a.task === 'water' && (a.man || !re) && bySec[a.sec].length) cnt[a.sec]++;
  }
  const longest = () =>
    WF_SECK.filter((k) => bySec[k].length).sort((a, b) => bySec[b].length - bySec[a].length)[0] || 'head';
  for (const u of us) {
    const a = W.as[u.id];
    if (a && a.man) continue;
    if (a && !re && bySec[a.sec].length && (a.task !== 'water' || reach[a.sec])) continue;
    let sec = null;
    if (wfPump(u))
      sec = WF_SECK.filter((k) => reach[k] > 0).sort(
        (x, y) =>
          (reach[y] * WF_SW[y] * (1 + thr[y])) / (cnt[y] + 1) - (reach[x] * WF_SW[x] * (1 + thr[x])) / (cnt[x] + 1),
      )[0];
    if (sec) {
      cnt[sec]++;
      W.as[u.id] = { sec, task: 'water' };
    } else W.as[u.id] = { sec: bySec.head.length ? 'head' : longest(), task: 'brk', ahead: 1 };
  }
  if (W.crew.st === 2 && !W.crew.man) W.crew.sec = bySec.head.length ? 'head' : longest();
  if (W.heli.st && !W.heli.man) {
    const nr = WF_SECK.filter((k) => bySec[k].length && !reach[k]);
    W.heli.sec =
      bySec.head.length && !reach.head
        ? 'head'
        : nr.sort((a, b) => bySec[b].length - bySec[a].length)[0] || (bySec.head.length ? 'head' : longest());
  }
  const far = W.E && W.E.some((c) => !wfReach(c.x, c.y));
  if (W.F.size >= 6 && !W.heli.st) wfHeli(inc, 1);
  if ((W.F.size >= 10 || (far && W.F.size >= 4)) && !W.crew.st) wfCrew(inc, 1);
}
// 火頭前方防火線：在火頭火線順風 3～4 格、橫向 ±2 格的範圍挑可燃格，優先接續已開工的格子、其次靠近道路（以道路為錨點）
function wfBreakAhead(W, L, rate) {
  if (!L.length) return;
  const d = W.wind.d,
    px = -d[1],
    py = d[0];
  let tgt = null,
    bd = -1e9;
  for (const c of L.slice(0, 8))
    for (const f of [3, 4])
      for (let l = -2; l <= 2; l++) {
        const x = Math.round(c.x + d[0] * f + px * l),
          y = Math.round(c.y + d[1] * f + py * l),
          k = K(x, y);
        if (wfFu(x, y) <= 0 || W.F.has(k) || W.B.has(k) || W.BK.has(k)) continue;
        const sc =
          (W.bp[k] || 0) * 10 +
          (wfReach(x, y) ? 1 : 0) -
          Math.abs(l) * 0.2 +
          (WF_D8.some((v) => W.BK.has(K(x + v[0], y + v[1]))) ? 2 : 0);
        if (sc > bd) {
          bd = sc;
          tgt = k;
        }
      }
  if (tgt === null) return wfBreak(W, L, rate);
  W.bp[tgt] = (W.bp[tgt] || 0) + rate;
  if (W.bp[tgt] >= 1) {
    W.BK.add(tgt);
    delete W.bp[tgt];
  }
}
function wfHeli(inc, ai) {
  const H = inc.wf.heli;
  if (H.st) return;
  H.st = 1;
  H.t = 280 + rng() * 120;
  radio(
    inc,
    '受理',
    (ai ? '（自動）' : '') + '已向空勤總隊申請直升機吊桶灑水，預估 ' + Math.ceil(H.t / 60) + ' 分鐘後抵達。',
  );
}
function wfCrew(inc, ai) {
  const C = inc.wf.crew;
  if (C.st) return;
  C.st = 1;
  C.t = 360 + rng() * 150;
  radio(
    inc,
    '受理',
    (ai ? '（自動）' : '') + '已請林務署與國軍支援地面人力，集結約 ' + Math.ceil(C.t / 60) + ' 分鐘。',
  );
}
// 由 stepIncident 呼叫：取代原本的抽象進度
function wfIncident(inc, dt, first) {
  if (inc.wf && inc.wf.trainWave) return;
  if (!inc.wf) wfInit(inc);
  const W = inc.wf;
  if (inc.req) {
    inc.reqT -= dt;
    if (inc.reqT <= 0) answer(inc, false, true);
  }
  if (first) wfStep(inc, dt);
  const act = W.F.size,
    ctl = W.E && W.peak > 1 ? Math.max(0, 1 - W.E.length / W.peak) : 0;
  // 建物防護場景還在進行時不結案
  if (!act && !W.done && !inc.tac) {
    W.mop += dt;
    if (W.mop >= 15) {
      W.done = 1;
      radio(
        inc,
        first ? first.cs : '現場',
        '山火撲滅、殘火處理完成，燒毀約 ' +
          W.B.size +
          ' 公頃' +
          (W.lost ? '、延燒民宅工寮 ' + W.lost + ' 處' : '') +
          '。',
      );
    }
  }
  const w = inc.dur * (W.done ? 1 : Math.min(0.96, act ? ctl * 0.9 : 0.95));
  if (w > inc.work) inc.work = w;
  const np = Math.min(inc.phs.length - 1, Math.floor((inc.work / inc.dur) * inc.phs.length));
  if (np > inc.ph) {
    inc.ph = np;
    radio(inc, first ? first.cs : '現場', '進入「' + inc.phs[np] + '」階段。');
  }
  if (!W.done) inc.left -= dt * (first ? 0.15 : 1);
}
function wfEnsure(W, inc) {
  if (!W) return null;
  if (!(W.F instanceof Map)) W.F = new Map();
  if (!(W.B instanceof Set)) W.B = new Set(Array.isArray(W.B) ? W.B : []);
  if (!(W.BK instanceof Set)) W.BK = new Set(Array.isArray(W.BK) ? W.BK : []);
  if (!(W.thr instanceof Set)) W.thr = new Set(Array.isArray(W.thr) ? W.thr : []);
  if (!(W.hit instanceof Set)) W.hit = new Set(Array.isArray(W.hit) ? W.hit : []);
  if (!W.bp || typeof W.bp !== 'object') W.bp = {};
  if (!W.as || typeof W.as !== 'object') W.as = {};
  if (!Array.isArray(W.o) || W.o.length < 2) W.o = inc ? [inc.x, inc.y] : [0, 0];
  if (!W.wind || !Array.isArray(W.wind.d)) W.wind = { d: [0, 1], nm: '北風 3 m/s', v: 0.4, ms: 3 };
  if (!W.heli || typeof W.heli !== 'object') W.heli = { st: 0, t: 0, n: 0, sec: 'head', cd: 0, fx: [] };
  if (!Array.isArray(W.heli.fx)) W.heli.fx = [];
  if (!W.crew || typeof W.crew !== 'object') W.crew = { st: 0, t: 0, n: 0, sec: 'head' };
  if (!Number.isFinite(W.peak) || W.peak < 1) W.peak = Math.max(1, W.F.size);
  return W;
}
// ===== 繪製：大地圖疊加 =====
function wfDrawMap(ctx, c) {
  for (const inc of S.inc) {
    const W = wfEnsure(inc.wf, inc);
    if (!W) continue;
    ctx.fillStyle = 'rgba(10,8,6,.55)';
    for (const k of W.B) {
      const x = (k / N) | 0,
        y = k % N;
      ctx.fillRect(x * c, y * c, c + 0.6, c + 0.6);
    }
    ctx.fillStyle = 'rgba(160,120,70,.55)';
    if (W.BK)
      for (const k of W.BK) {
        const x = (k / N) | 0,
          y = k % N;
        ctx.fillRect(x * c + c * 0.2, y * c + c * 0.2, c * 0.6, c * 0.6);
      }
    if (W.F)
      for (const [fk, f] of W.F.entries()) {
        const fx = Number.isFinite(f.x) ? f.x : (fk / N) | 0,
          fy = Number.isFinite(f.y) ? f.y : fk % N;
        ctx.fillStyle = 'rgba(255,' + ((140 - f.h * 90) | 0) + ',40,' + (0.35 + 0.5 * f.h).toFixed(2) + ')';
        ctx.fillRect(fx * c, fy * c, c + 0.6, c + 0.6);
      }
    // 派到各分區的資源：在分區火線重心標示水線車數、防火線組數、直升機
    if (c >= 8 && W.E && W.E.length)
      for (const k of WF_SECK) {
        const L = W.E.filter((e) => e.sec === k);
        if (!L.length) continue;
        let nw = 0,
          nb = 0;
        const as = W.as || {};
        for (const u of onScene(inc)) {
          const a = as[u.id];
          if (a && a.sec === k && u.st === 'work') {
            if (a.task === 'water') nw++;
            else nb++;
          }
        }
        if (W.crew && W.crew.st === 2 && W.crew.sec === k) nb += W.crew.n;
        const hl = !!(W.heli && W.heli.st === 2 && W.heli.sec === k);
        if (!nw && !nb && !hl) continue;
        const x = (L.reduce((a, e) => a + e.x, 0) / L.length + 0.5) * c,
          y = (L.reduce((a, e) => a + e.y, 0) / L.length + 0.5) * c;
        const lb = (nw ? '水' + nw : '') + (nb ? ' 線' + nb : '') + (hl ? ' 機' : '');
        ctx.font = '600 ' + Math.max(9, c * 0.32) + 'px ' + FONT;
        const tw = ctx.measureText(lb).width + 8;
        ctx.fillStyle = 'rgba(12,12,11,.85)';
        rr(x - tw / 2, y - c * 0.3, tw, c * 0.6, 3);
        ctx.fill();
        ctx.strokeStyle = WF_SCOL[k];
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#eceae3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lb.trim(), x, y);
      }
  }
}
// ===== 繪製：現場畫面改為山火作戰圖 =====
let _wfGlow = null;
function wfScene(inc, g) {
  const W = wfEnsure(inc.wf, inc);
  if (!W) {
    g.fillStyle = '#0b0b0a';
    g.fillRect(0, 0, scW, scH);
    return;
  }
  if (!_wfGlow) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c2 = cv.getContext('2d');
    const gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,230,120,.95)');
    gr.addColorStop(1, 'rgba(255,80,20,0)');
    c2.fillStyle = gr;
    c2.fillRect(0, 0, 64, 64);
    _wfGlow = cv;
  }
  const o = W.o || [inc.x, inc.y];
  let x0 = o[0],
    x1 = o[0],
    y0 = o[1],
    y1 = o[1];
  if (W.F)
    for (const k of W.F.keys()) {
      const x = (k / N) | 0,
        y = k % N;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  if (W.B)
    for (const k of W.B) {
      const x = (k / N) | 0,
        y = k % N;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  x0 -= 4;
  x1 += 4;
  y0 -= 4;
  y1 += 4;
  // 指揮站（報案地點）離火場不遠才一起框進來
  const near = Math.hypot(inc.x - o[0], inc.y - o[1]) < 10;
  if (near) {
    x0 = Math.min(x0, inc.x - 2);
    x1 = Math.max(x1, inc.x + 2);
    y0 = Math.min(y0, inc.y - 2);
    y1 = Math.max(y1, inc.y + 2);
  }
  // 至少 18×12 格，維持比例
  while (x1 - x0 < 17) {
    x0--;
    x1++;
  }
  while (y1 - y0 < 11) {
    y0--;
    y1++;
  }
  const c = Math.max(8, Math.min((scW - 20) / (x1 - x0 + 1), (scH - 60) / (y1 - y0 + 1))),
    ox = (scW - c * (x1 - x0 + 1)) / 2,
    oy = 40 + (scH - 40 - c * (y1 - y0 + 1)) / 2;
  const X = (v) => ox + (v - x0) * c,
    Y = (v) => oy + (v - y0) * c,
    T = S.t;
  g.fillStyle = '#0b0b0a';
  g.fillRect(0, 0, scW, scH);
  for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++)
    for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) {
      const k = K(x, y),
        t = TR[k],
        r = RD[k],
        sh = SH[k];
      g.fillStyle =
        t === 1
          ? '#0e2436'
          : t === 2
            ? sh < 0.5
              ? '#18291d'
              : '#1d3322'
            : t === 3
              ? '#202836'
              : t === 5
                ? '#1e2618'
                : t === 6
                  ? '#142c33'
                  : sh < 0.5
                    ? '#1c1c1a'
                    : '#21211e';
      g.fillRect(X(x), Y(y), c + 0.6, c + 0.6);
      if (t === 2 && c > 14) {
        g.fillStyle = '#24402a';
        g.beginPath();
        g.arc(X(x) + c * 0.5, Y(y) + c * 0.5, c * 0.18, 0, TAU);
        g.fill();
      }
      // 等高（以地形起伏著色的細線）
      if (t === 2 && sh > 0.6) {
        g.strokeStyle = 'rgba(120,160,110,.12)';
        g.lineWidth = 1;
        g.strokeRect(X(x) + 2, Y(y) + 2, c - 4, c - 4);
      }
      if (wfUrban(x, y) && c > 12) {
        g.fillStyle = '#3a3a40';
        g.fillRect(X(x) + c * 0.25, Y(y) + c * 0.25, c * 0.5, c * 0.4);
      }
      if (r) {
        g.fillStyle = RCOL[r];
        g.fillRect(X(x), Y(y), c + 0.6, c + 0.6);
      }
    }
  if (W.B)
    for (const k of W.B) {
      const x = (k / N) | 0,
        y = k % N;
      g.fillStyle = 'rgba(8,6,5,.75)';
      g.fillRect(X(x), Y(y), c + 0.6, c + 0.6);
    }
  if (W.bp)
    for (const kk in W.bp) {
      const k = +kk,
        x = (k / N) | 0,
        y = k % N;
      g.fillStyle = 'rgba(200,160,90,' + (0.15 + 0.4 * W.bp[k]).toFixed(2) + ')';
      g.fillRect(X(x) + c * 0.15, Y(y) + c * 0.15, c * 0.7 * W.bp[k], c * 0.7);
    }
  if (W.BK)
    for (const k of W.BK) {
      const x = (k / N) | 0,
        y = k % N;
      g.fillStyle = '#5a4530';
      g.fillRect(X(x) + 1, Y(y) + 1, c - 2, c - 2);
      g.strokeStyle = '#c9a060';
      g.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.moveTo(X(x) + (c * i) / 4, Y(y) + 2);
        g.lineTo(X(x) + (c * i) / 4, Y(y) + c - 2);
        g.stroke();
      }
    }
  if (W.F)
    for (const [fk, f] of W.F.entries()) {
      const cx = Number.isFinite(f.x) ? f.x : (fk / N) | 0,
        cy = Number.isFinite(f.y) ? f.y : fk % N;
      const px = X(cx),
        py = Y(cy);
      g.fillStyle = 'rgba(255,' + ((120 - f.h * 70) | 0) + ',30,' + (0.3 + 0.4 * f.h).toFixed(2) + ')';
      g.fillRect(px, py, c + 0.6, c + 0.6);
      for (let i = 0; i < Math.ceil(f.h * 3); i++) {
        const fx = px + c * (0.2 + 0.6 * (((cx * 7 + i * 13) % 11) / 11)),
          fy = py + c * (0.2 + 0.6 * (((cy * 5 + i * 7) % 9) / 9)),
          fr = c * (0.12 + 0.18 * f.h) * (0.8 + 0.3 * Math.sin(T * 8 + i + cx));
        g.drawImage(_wfGlow, fx - fr, fy - fr, fr * 2, fr * 2);
      }
      if (f.wet > 0) {
        g.fillStyle = 'rgba(125,179,232,.25)';
        g.fillRect(px, py, c + 0.6, c + 0.6);
      }
    }
  // 煙流
  if (W.F && W.wind)
    for (const [fk, f] of W.F.entries()) {
      const cx = Number.isFinite(f.x) ? f.x : (fk / N) | 0,
        cy = Number.isFinite(f.y) ? f.y : fk % N;
      if (f.h < 0.5 || (cx + cy) & 1) continue;
      for (let i = 0; i < 3; i++) {
        const ph = (T * 0.2 + i / 3 + cx * 0.1) % 1,
          d = ph * c * 3;
        g.fillStyle = 'rgba(80,80,84,' + ((1 - ph) * 0.35).toFixed(2) + ')';
        g.beginPath();
        g.arc(X(cx) + c / 2 + W.wind.d[0] * d, Y(cy) + c / 2 + W.wind.d[1] * d, c * (0.3 + ph * 0.6), 0, TAU);
        g.fill();
      }
    }
  // 火線分區
  for (const e of W.E || []) {
    g.strokeStyle = WF_SCOL[e.sec];
    g.lineWidth = 2.5;
    g.strokeRect(X(e.x) + 1.5, Y(e.y) + 1.5, c - 3, c - 3);
  }
  // 民宅威脅
  if (W.thr)
    for (const k of W.thr) {
      const x = (k / N) | 0,
        y = k % N;
      g.strokeStyle = W.hit && W.hit.has(k) ? '#ff4a3a' : '#e9a13b';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(X(x) + c / 2, Y(y) + 3);
      g.lineTo(X(x) + c - 3, Y(y) + c - 3);
      g.lineTo(X(x) + 3, Y(y) + c - 3);
      g.closePath();
      g.stroke();
    }
  const as = W.as || {};
  const heli = W.heli || { st: 0, t: 0, n: 0, sec: 'head', cd: 0, fx: [] };
  const crew = W.crew || { st: 0, t: 0, n: 0, sec: 'head' };
  // 現場資源：水線車停在火線外側未燃格並朝火線射水；防火線班組沿火線外側開挖；國軍／林務地面班
  {
    const fcx0 = W.E && W.E.length ? W.E.reduce((a, e) => a + e.x, 0) / W.E.length : o[0],
      fcy0 = W.E && W.E.length ? W.E.reduce((a, e) => a + e.y, 0) / W.E.length : o[1];
    /** @type {Record<number, number>} */
    const busy = {};
    const cellOf = (sec, j) => {
      const L = (W.E || []).filter((e) => e.sec === sec);
      if (!L.length) return null;
      const e = L[(j * 3) % L.length];
      let best = null,
        bd = -1e9;
      for (const v of WF_D8) {
        const nx = e.x + v[0],
          ny = e.y + v[1],
          kk = K(nx, ny);
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || (W.F && W.F.has(kk)) || (W.B && W.B.has(kk))) continue;
        const sc = Math.hypot(nx - fcx0, ny - fcy0) + (RD[kk] ? 0.8 : 0) - (busy[kk] || 0) * 2;
        if (sc > bd) {
          bd = sc;
          best = [nx, ny];
        }
      }
      if (!best) return null;
      const bk = K(best[0], best[1]);
      busy[bk] = (busy[bk] || 0) + 1;
      return { p: best, e, n: busy[bk] - 1 };
    };
    /** @type {Record<string, number>} */
    const cnt = {};
    for (const u of onScene(inc)) {
      const a = as[u.id];
      if (!a || u.st !== 'work') continue;
      const j = (cnt[a.sec] = (cnt[a.sec] || 0) + 1) - 1;
      const at = cellOf(a.sec, j);
      if (!at) continue;
      const jo = (at.n % 3) - 1,
        vx = X(at.p[0]) + c / 2 + jo * c * 0.22,
        vy = Y(at.p[1]) + c / 2 + jo * c * 0.22,
        tx = X(at.e.x) + c / 2,
        ty = Y(at.e.y) + c / 2,
        ang = Math.atan2(ty - vy, tx - vx);
      if (a.task === 'water') {
        const ph = (T * 2 + u.id * 0.3) % 1;
        g.strokeStyle = 'rgba(125,179,232,.85)';
        g.lineWidth = Math.max(1.2, c * 0.06);
        g.beginPath();
        g.moveTo(vx, vy);
        g.quadraticCurveTo((vx + tx) / 2, (vy + ty) / 2 - c * 0.35, tx, ty);
        g.stroke();
        g.fillStyle = 'rgba(191,219,254,' + (0.6 - ph * 0.5).toFixed(2) + ')';
        g.beginPath();
        g.arc(tx, ty, c * (0.15 + ph * 0.25), 0, TAU);
        g.fill();
        // 消防車俯視：紅色車身、白色駕駛室頂、警示燈，車頭朝火線
        const L = Math.max(9, c * 0.62),
          Wd = Math.max(4.5, c * 0.28);
        g.save();
        g.translate(vx, vy);
        g.rotate(ang);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(-L / 2 + 1, -Wd / 2 + 1, L, Wd);
        g.fillStyle = '#c8332c';
        g.fillRect(-L / 2, -Wd / 2, L, Wd);
        g.fillStyle = '#f1f5f9';
        g.fillRect(L / 2 - L * 0.26, -Wd / 2 + 0.6, L * 0.22, Wd - 1.2);
        g.fillStyle = (T * 3 + u.id) % 1 < 0.5 ? '#ef4444' : '#3b82f6';
        g.fillRect(L / 2 - L * 0.3, -Wd / 2, L * 0.05, Wd);
        g.restore();
      } else {
        // 防火線班組：3 名隊員沿火線外側一字排開，揮動鋤頭
        for (let i = 0; i < 3; i++) {
          const off = (i - 1) * c * 0.28,
            px = vx - Math.sin(ang) * off,
            py = vy + Math.cos(ang) * off,
            sw = Math.sin(T * 6 + i * 1.7 + u.id) * 0.5;
          g.strokeStyle = '#a16207';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + Math.cos(ang + sw) * c * 0.22, py + Math.sin(ang + sw) * c * 0.22);
          g.stroke();
          g.fillStyle = '#f3c43b';
          g.beginPath();
          g.arc(px, py, Math.max(1.8, c * 0.08), 0, TAU);
          g.fill();
        }
      }
    }
    if (crew.st === 2) {
      const at = cellOf(crew.sec, 7);
      if (at)
        for (let i = 0; i < Math.min(6, crew.n * 2); i++) {
          const px = X(at.p[0]) + c * (0.2 + (i % 3) * 0.3),
            py = Y(at.p[1]) + c * (0.3 + Math.floor(i / 3) * 0.4);
          g.fillStyle = '#4d7c0f';
          g.beginPath();
          g.arc(px, py, Math.max(1.8, c * 0.08), 0, TAU);
          g.fill();
        }
    }
  }
  // 分區標籤與派遣資源
  const res = {};
  for (const k of WF_SECK) res[k] = [];
  for (const u of onScene(inc)) {
    const a = as[u.id];
    if (a && u.st === 'work') res[a.sec].push(u.cs + (a.task === 'water' ? '💧' : '⛏'));
  }
  if (crew.st === 2) res[crew.sec].push('地面班×' + crew.n + '⛏');
  if (heli.st === 2) res[heli.sec].push('直升機×' + heli.n + (wfNight() ? '（夜停）' : ''));
  const fcx = W.E && W.E.length ? W.E.reduce((a, e) => a + e.x, 0) / W.E.length : o[0];
  const fcy = W.E && W.E.length ? W.E.reduce((a, e) => a + e.y, 0) / W.E.length : o[1];
  /** @type {number[][]} */
  const lbR = [[X(o[0]) + c / 2 - 22, Y(o[1]) - 16, 44, 18]]; // 預留「起火點」標籤位置
  g.font = '600 10.5px ' + FONT;
  for (const k of WF_SECK) {
    const L = (W.E || []).filter((e) => e.sec === k);
    if (!L.length) continue;
    const ax = L.reduce((a, e) => a + e.x, 0) / L.length,
      ay = L.reduce((a, e) => a + e.y, 0) / L.length;
    // 沿分區外法線微微外推，避免四個分區標籤在起火初期彼此重疊遮擋起火點
    let dx = ax - fcx,
      dy = ay - fcy;
    const dl = Math.hypot(dx, dy);
    if (dl > 0.05) {
      dx /= dl;
      dy /= dl;
    } else {
      const wd = W.wind.d;
      dx = k === 'head' ? wd[0] : k === 'tail' ? -wd[0] : k === 'left' ? -wd[1] : wd[1];
      dy = k === 'head' ? wd[1] : k === 'tail' ? -wd[1] : k === 'left' ? wd[0] : -wd[0];
    }
    const push = Math.max(16, c * 1.4);
    // 單行精簡標籤：分區 格數 · 💧水線車數 ⛏防火線組數（含地面班）🚁直升機；各車呼號見右側面板
    const nw = res[k].filter((t) => t.endsWith('💧')).length,
      nb = res[k].filter((t) => t.endsWith('⛏')).length,
      nh = res[k].some((t) => t.startsWith('直升機'));
    const lines = [
        WF_SEC[k] + ' ' + L.length + '格' + (nw ? ' 💧' + nw : '') + (nb ? ' ⛏' + nb : '') + (nh ? ' 🚁' : ''),
      ],
      bw = Math.max(...lines.map((s) => g.measureText(s).width)) + 14,
      bh = lines.length * 13 + 6;
    const px = Math.max(bw / 2 + 4, Math.min(scW - bw / 2 - 4, X(ax) + c / 2 + dx * push));
    let py = Math.max(46, Math.min(scH - bh - 6, Y(ay) + c / 2 + dy * push - bh / 2));
    // 與先畫的分區標籤重疊時，往遠離火場中心的方向錯開
    for (let it = 0; it < 6; it++) {
      const hit = lbR.find(
        (r) => px - bw / 2 < r[0] + r[2] && px + bw / 2 > r[0] && py < r[1] + r[3] && py + bh > r[1],
      );
      if (!hit) break;
      py = dy >= 0 ? hit[1] + hit[3] + 3 : hit[1] - bh - 3;
      py = Math.max(46, Math.min(scH - bh - 6, py));
    }
    lbR.push([px - bw / 2, py, bw, bh]);
    g.fillStyle = 'rgba(12,12,11,.8)';
    g.fillRect(px - bw / 2, py, bw, bh);
    g.strokeStyle = WF_SCOL[k];
    g.lineWidth = 1.5;
    g.strokeRect(px - bw / 2, py, bw, bh);
    g.font = '600 10.5px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    lines.forEach((s, i) => {
      g.fillStyle = i ? '#eceae3' : WF_SCOL[k];
      g.fillText(s, px, py + 3 + i * 13);
    });
  }
  // 直升機灑水動畫
  heli.fx = (heli.fx || []).filter((f) => T - f.t < 4);
  for (const f of heli.fx) {
    const k = (T - f.t) / 4;
    g.fillStyle = 'rgba(125,179,232,' + (0.5 * (1 - k)).toFixed(2) + ')';
    g.beginPath();
    g.arc(X(f.x) + c / 2, Y(f.y) + c / 2, c * (0.6 + k * 1.2), 0, TAU);
    g.fill();
  }
  if (heli.st === 2 && !wfNight())
    for (let i = 0; i < heli.n; i++) {
      const a = T * 0.6 + i * Math.PI,
        hx = X(o[0]) + Math.cos(a) * c * 3,
        hy = Y(o[1]) + Math.sin(a) * c * 2;
      g.save();
      g.translate(hx, hy);
      g.rotate(a + Math.PI / 2);
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.beginPath();
      g.ellipse(4, 6, 8, 3.5, 0, 0, TAU);
      g.fill();
      // 吊桶
      g.strokeStyle = 'rgba(203,213,225,.7)';
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 9);
      g.stroke();
      g.fillStyle = '#ea580c';
      g.beginPath();
      g.arc(0, 10, 2.2, 0, TAU);
      g.fill();
      // 機身＋尾桁＋座艙
      g.fillStyle = '#e5e7eb';
      g.beginPath();
      g.ellipse(0, 0, 6.5, 3.6, 0, 0, TAU);
      g.fill();
      g.fillRect(-13, -0.8, 8, 1.6);
      g.fillStyle = '#1e3a8a';
      g.fillRect(3, -2.2, 2.6, 4.4);
      // 主旋翼
      g.strokeStyle = 'rgba(226,232,240,.5)';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(0, 0, 10, 0, TAU);
      g.stroke();
      const rb = T * 30;
      g.strokeStyle = 'rgba(241,245,249,.85)';
      g.beginPath();
      g.moveTo(Math.cos(rb) * 10, Math.sin(rb) * 10);
      g.lineTo(-Math.cos(rb) * 10, -Math.sin(rb) * 10);
      g.stroke();
      g.restore();
    }
  // 起火點、案件位置
  g.font = '600 11px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillStyle = 'rgba(12,12,11,.78)';
  g.fillRect(X(o[0]) + c / 2 - 20, Y(o[1]) - 14, 40, 14);
  g.fillStyle = '#ff8a6a';
  g.fillText('起火點', X(o[0]) + c / 2, Y(o[1]));
  if (near) {
    g.fillStyle = '#e9a13b';
    g.beginPath();
    g.arc(X(inc.x) + c / 2, Y(inc.y) + c / 2, 5, 0, TAU);
    g.fill();
    g.textBaseline = 'top';
    g.fillText('指揮站', X(inc.x) + c / 2, Y(inc.y) + c / 2 + 7);
  }
  // 兩行緊湊標題列：避免窄欄右側截斷，清晰顯示面積、控制率、風向、陣風與晝夜／鋒面降雨
  const fN = W.F ? W.F.size : 0,
    bN = W.B ? W.B.size : 0,
    pk = W.peak || 1;
  const ctl = Math.round(Math.max(0, 1 - (W.E ? W.E.length : 0) / pk) * 100);
  g.fillStyle = 'rgba(12,12,11,.88)';
  g.fillRect(0, 0, scW, 40);
  g.fillStyle = '#eceae3';
  g.font = '600 11.5px ' + FONT;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('山火作戰圖 · 燃燒 ' + fN + 'ha · 燒毀 ' + bN + 'ha · 控制 ' + ctl + '%', 8, 12);
  g.fillStyle = W.rain ? '#7dd3fc' : '#cbd5e1';
  g.font = '500 10.5px ' + FONT;
  g.fillText(
    (W.wind ? W.wind.nm : '') +
      (W.gust && W.gust.on && W.gust.g > 1.15
        ? '・陣風' + Math.round(((W.wind && W.wind.ms) || 3) * W.gust.g) + 'm/s'
        : '') +
      '（火頭往' +
      wfDirN(W.gd || (W.wind ? W.wind.d : [0, 1])) +
      '） · ' +
      (W.rain ? '🌧 鋒面降雨趨緩' : wfNight() ? '🌙 夜間停飛' : '☀ 白天'),
    8,
    29,
  );
  // 風向標
  const wx = scW - 24,
    wy = 62,
    d = W.wind ? W.wind.d : [0, 1];
  g.fillStyle = 'rgba(12,12,11,.8)';
  g.beginPath();
  g.arc(wx, wy, 16, 0, TAU);
  g.fill();
  g.strokeStyle = '#7db3e8';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(wx - d[0] * 10, wy - d[1] * 10);
  g.lineTo(wx + d[0] * 10, wy + d[1] * 10);
  g.stroke();
  g.fillStyle = '#7db3e8';
  g.beginPath();
  g.arc(wx + d[0] * 10, wy + d[1] * 10, 3.5, 0, TAU);
  g.fill();
}
// ===== 案件詳情面板：分區派遣、外部支援 =====
function wfPanel(inc) {
  const W = wfEnsure(inc.wf, inc);
  if (!W) return '';
  const fN = W.F ? W.F.size : 0,
    bN = W.B ? W.B.size : 0,
    bkN = W.BK ? W.BK.size : 0,
    thrN = W.thr ? W.thr.size : 0,
    pk = W.peak || 1;
  const ctl = Math.round(Math.max(0, 1 - (W.E ? W.E.length : 0) / pk) * 100);
  const preps = [];
  if (inc.wfHeliFast) preps.push('🚁 空勤預駐');
  if (inc.wfCrewFast) preps.push('⛏ 林務國軍預編');
  if (inc.wfWater) preps.push('💧 山區水囊中繼');
  if (W.rain) preps.push('🌧 鋒面降雨趨緩');
  let h =
    '<div class="hd mt">山火作戰圖' +
    (preps.length ? ' <span class="sub" style="font-weight:400">' + preps.join(' · ') + '</span>' : '') +
    '</div><div class="kv"><div><b>燃燒中</b>' +
    fN +
    ' 公頃</div><div><b>已燒毀</b>' +
    bN +
    ' 公頃</div><div><b>控制</b>' +
    ctl +
    '%</div><div><b>風</b>' +
    (W.wind ? W.wind.nm : '—') +
    '</div><div><b>防火線</b>' +
    bkN +
    ' 格</div><div><b>民宅</b>' +
    (W.lost
      ? '<span style="color:var(--red)">延燒 ' + W.lost + ' 處</span>'
      : thrN
        ? '<span style="color:var(--amb)">受威脅 ' + thrN + ' 處</span>'
        : '安全') +
    '</div></div>';
  const td = wfWuiTodo(W);
  if (td.length || inc.tac || W.wd) {
    h +=
      '<div class="note" style="display:block">' +
      (inc.tac
        ? '建物防護戰術進行中（' + ((inc.tac.wk / N) | 0) + ',' + (inc.tac.wk % N) + '），完成後依序轉往下一處。'
        : td.length
          ? '火線逼近民宅 ' + td.length + ' 處：點上方「⚔ 建物防護戰術」依序親自指揮。'
          : '受威脅民宅都已處置。') +
      (W.wd ? '　已防護 ' + W.wd.size + ' 處，保住 ' + (W.svH || 0) + ' 棟、燒毀 ' + (W.lsH || 0) + ' 棟。' : '') +
      '</div>';
    if (td.length)
      h +=
        '<div class="row" style="flex-wrap:wrap;gap:4px"><span class="sub">處理順序</span>' +
        td
          .slice(0, 6)
          .map(
            (k, i) =>
              '<button data-wfpri="' +
              k +
              '" style="padding:1px 6px' +
              (i === 0 ? ';background:var(--amb);color:#111' : '') +
              '" title="設為下一處">' +
              (i + 1) +
              '.（' +
              ((k / N) | 0) +
              ',' +
              (k % N) +
              '）火勢 ' +
              Math.round(wfHeatAt(W, k) * 100) +
              '%</button>',
          )
          .join('') +
        '</div>';
  }
  if (W.trainWave) return h;
  const E = W.E || [];
  const as = W.as || {};
  const heli = W.heli || { st: 0, t: 0, n: 0, sec: 'head', cd: 0, fx: [] };
  const crew = W.crew || { st: 0, t: 0, n: 0, sec: 'head' };
  h +=
    '<div class="row" style="flex-wrap:wrap;gap:4px">' +
    WF_SECK.map(
      (k) =>
        '<span class="tag" style="background:' +
        WF_SCOL[k] +
        ';color:#111">' +
        WF_SEC[k] +
        ' ' +
        E.filter((e) => e.sec === k).length +
        '</span>',
    ).join('') +
    '<button data-wfauto="1"' +
    (W.auto ? ' class="on"' : '') +
    ' title="新到車輛自動分派到分區">自動分派' +
    (W.auto ? '：開' : '：關') +
    '</button></div>';
  h +=
    '<div class="sub" style="margin:2px 0 4px">點分區把該車派過去；點任務切換地面水線（幫浦車，需道路 2 格內）與防火線。</div>';
  for (const u of onScene(inc)) {
    if (u.st !== 'work' || u.code === '91' || u.code === '41' || u.code === '61') continue;
    const a = as[u.id] || {};
    h +=
      '<div class="row" style="gap:4px"><span class="mono" style="min-width:56px">' +
      u.cs +
      '</span><span>' +
      WF_SECK.map(
        (k) =>
          '<button data-wfu="' +
          u.id +
          '" data-wfs="' +
          k +
          '" style="padding:1px 6px' +
          (a.sec === k ? ';background:' + WF_SCOL[k] + ';color:#111' : '') +
          '">' +
          WF_SEC[k] +
          '</button>',
      ).join('') +
      '<button data-wfu="' +
      u.id +
      '" data-wft="1" style="padding:1px 6px"' +
      (wfPump(u) ? '' : ' disabled') +
      '>' +
      (a.task ? WF_TASK[a.task] : '未派') +
      '</button></span></div>';
  }
  const st = (o, a, b, c) => (o.st === 0 ? a : o.st === 1 ? b : c);
  h +=
    '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><span>空勤直升機</span>' +
    st(
      heli,
      '<button data-wfheli="1">申請</button>',
      '<span class="tag" style="background:var(--amb)">前來中 ' + fmt(heli.t) + '</span>',
      WF_SECK.map(
        (k) =>
          '<button data-wfhs="' +
          k +
          '" style="padding:1px 6px' +
          (heli.sec === k ? ';background:' + WF_SCOL[k] + ';color:#111' : '') +
          '">' +
          WF_SEC[k] +
          '</button>',
      ).join('') + (wfNight() ? '<span class="sub">夜間停飛</span>' : ''),
    ) +
    '</div>';
  h +=
    '<div class="row" style="gap:6px;flex-wrap:wrap"><span>林務署／國軍地面班</span>' +
    st(
      crew,
      '<button data-wfcrew="1">請求</button>',
      '<span class="tag" style="background:var(--amb)">集結中 ' + fmt(crew.t) + '</span>',
      WF_SECK.map(
        (k) =>
          '<button data-wfcs="' +
          k +
          '" style="padding:1px 6px' +
          (crew.sec === k ? ';background:' + WF_SCOL[k] + ';color:#111' : '') +
          '">' +
          WF_SEC[k] +
          '</button>',
      ).join(''),
    ) +
    '</div>';
  return h;
}
// 面板按鈕
function wfClick(inc, D) {
  const W = wfEnsure(inc.wf, inc);
  if (!W) return false;
  if (D.wfauto) {
    W.auto = W.auto ? 0 : 1;
    return true;
  }
  if (D.wfpri) {
    W.pri = +D.wfpri;
    return true;
  }
  if (D.wfheli) {
    wfHeli(inc);
    return true;
  }
  if (D.wfcrew) {
    wfCrew(inc);
    return true;
  }
  if (D.wfhs) {
    W.heli.sec = D.wfhs;
    W.heli.man = 1;
    return true;
  }
  if (D.wfcs) {
    W.crew.sec = D.wfcs;
    W.crew.man = 1;
    return true;
  }
  if (D.wfu) {
    const id = +D.wfu,
      a = W.as[id] || (W.as[id] = { sec: 'head', task: 'brk' });
    a.man = 1;
    const u = S.units.find((x) => x.id === id);
    if (D.wfs) a.sec = D.wfs;
    if (D.wft && u && wfPump(u)) a.task = a.task === 'water' ? 'brk' : 'water';
    if (!a.task) a.task = u && wfPump(u) ? 'water' : 'brk';
    return true;
  }
  return false;
}
// 建物防護場景的林地方向：從受威脅的民宅格看，附近燃燒中的火格（越猛、越近權重越大）在哪一側
function wfFireDir(inc) {
  const W = wfEnsure(inc.wf, inc);
  if (!W) return null;
  const k = wfWuiTodo(W)[0];
  if (k === undefined) return null;
  const hx = (k / N) | 0,
    hy = k % N;
  let sx = 0,
    sy = 0,
    sw = 0;
  if (W.F) {
    for (const [fk, c] of W.F.entries()) {
      const cx = Number.isFinite(c.x) ? c.x : (fk / N) | 0,
        cy = Number.isFinite(c.y) ? c.y : fk % N;
      const d = Math.hypot(cx - hx, cy - hy);
      if (d > 5 || d < 0.5) continue;
      const w = (c.h + 0.1) / d;
      sx += (cx - hx) * w;
      sy += (cy - hy) * w;
      sw += w;
    }
    if (!sw) {
      for (const [fk, c] of W.F.entries()) {
        const cx = Number.isFinite(c.x) ? c.x : (fk / N) | 0,
          cy = Number.isFinite(c.y) ? c.y : fk % N;
        sx += cx - hx;
        sy += cy - hy;
        sw++;
      }
    }
  }
  if (!sw) {
    const o = W.o || [inc.x, inc.y];
    sx = o[0] - hx;
    sy = o[1] - hy;
  }
  return tacDirOf(sx, sy);
}
