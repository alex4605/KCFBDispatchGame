// 大地圖放大（每格 34 像素以上）時的設施俯視圖：分隊（車庫、待命車）、醫院（急診、救護車位、直升機坪）、機場（航廈空橋、飛機、塔台、滑行道）
'use strict';
// 俯視消防車（長 L、寬 W，車頭朝 +x）；褪色用於除役車
function siteTruck(x, y, a, L, W, col, u) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(-L / 2 + 1, -W / 2 + 1.5, L, W);
  ctx.fillStyle = col;
  ctx.fillRect(-L / 2, -W / 2, L, W);
  ctx.fillStyle = 'rgba(20,30,40,.65)';
  ctx.fillRect(L / 2 - L * 0.2, -W / 2 + 1, L * 0.14, W - 2);
  const on = u && (S.t * 3 + u.id) % 1 < 0.5;
  if (u && u.st !== 'idle') {
    ctx.fillStyle = on ? '#ff4a3a' : '#4a8aff';
    ctx.fillRect(L / 2 - L * 0.26, -W / 2, L * 0.05, W);
  }
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(-L / 2 + L * 0.08, -W * 0.12, L * 0.6, W * 0.24);
  ctx.restore();
}
// 分隊：一格。屋舍在後、車庫門朝向臨路側，待命車停在車庫前坪；旗桿與隊名
// 車庫優先序：主力救災車在前
const ST_BAY = [
  '11',
  '16',
  '57',
  '21',
  '31',
  '71',
  '61',
  '搜',
  '51',
  '75',
  '91',
  '99',
  '41',
  '指',
  '43',
  '警',
  '95',
  '機',
  '艇',
  '履',
];
const stBayPri = (u) => {
  const k = ST_BAY.indexOf(u.code);
  return k < 0 ? 99 : k;
};
function stationSite(s, i, c) {
  const cx = (s.p[0] + 0.5) * c,
    cy = (s.p[1] + 0.5) * c,
    ax = s.x[0] - s.p[0],
    ay = s.x[1] - s.p[1];
  const a = Math.atan2(ay, ax) - Math.PI / 2; // 旋轉後 +y 朝向道路
  const us = S.ix ? S.ix.bySt[i].filter((u) => !u.ma && !u.trainee) : [],
    idle = us.filter((u) => u.st === 'idle');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  const h = c / 2;
  ctx.fillStyle = '#3a3833';
  ctx.fillRect(-h, -h, c, c); // 場區鋪面
  // 車庫：挑幾台主力車（幫浦、雲梯、救助、救護…依編制優先序）各佔一個車庫，在隊時車頭露出車庫門，出勤時車庫門關上
  const at = (u) => u.st === 'idle' || u.st === 'oos';
  const n = Math.max(2, Math.min(4, Math.ceil(us.length / 2))),
    dw = (c * 0.86) / n,
    doorY = -h * 0.92 + c * 0.5;
  const bay = us
    .slice()
    .sort((a, b) => stBayPri(a) - stBayPri(b) || a.id - b.id)
    .slice(0, n);
  const mpx = (dw * 0.72) / 2.5; // 每公尺像素：最寬車（約 2.5 公尺）剛好進車庫門
  bay.forEach((u, k) => {
    if (!at(u)) return;
    const bx = -h * 0.86 + k * dw + dw / 2;
    if (typeof tacVeh === 'function' && typeof tacVehDim === 'function') {
      const [L, W] = tacVehDim(u.code, mpx, 0, u),
        out = Math.min(L * 0.4, h - doorY - c * 0.04); // 車頭露出約四成
      ctx.save();
      ctx.translate(bx, doorY + out - L / 2);
      ctx.rotate(Math.PI / 2);
      tacVeh(ctx, u, S.t, L, Math.min(W, dw * 0.8), 0);
      ctx.restore();
    } else
      siteTruck(
        bx,
        doorY,
        Math.PI / 2,
        c * 0.34,
        Math.min(dw * 0.7, c * 0.16),
        u.code === '91' ? '#efefe9' : '#c8332c',
        u,
      );
  });
  ctx.fillStyle = s.n === '機場' ? '#6a5a2a' : '#7a3428';
  ctx.fillRect(-h * 0.92, -h * 0.92, c * 0.92, c * 0.5); // 屋頂（蓋住車身後段）
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  ctx.fillRect(-h * 0.92, -h * 0.92, c * 0.92, c * 0.08);
  for (let k = 0; k < n; k++) {
    const u = bay[k],
      x0 = -h * 0.86 + k * dw + dw * 0.08,
      y0 = doorY - c * 0.06;
    if (u && at(u)) {
      ctx.fillStyle = '#14120f';
      ctx.fillRect(x0, y0, dw * 0.84, c * 0.015);
    } // 捲門捲起
    else {
      ctx.fillStyle = '#8a8a84';
      ctx.fillRect(x0, y0, dw * 0.84, c * 0.06);
      ctx.strokeStyle = 'rgba(0,0,0,.3)';
      ctx.lineWidth = 1;
      for (let j = 1; j < 3; j++) {
        ctx.beginPath();
        ctx.moveTo(x0, y0 + j * c * 0.02);
        ctx.lineTo(x0 + dw * 0.84, y0 + j * c * 0.02);
        ctx.stroke();
      }
    }
    if (u && u.st === 'oos') {
      ctx.font = Math.max(9, dw * 0.3) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.save();
      ctx.translate(-h * 0.86 + k * dw + dw / 2, doorY + c * 0.08);
      ctx.rotate(-a);
      ctx.fillText('🔧', 0, 0);
      ctx.restore();
    }
  }
  // 旗桿
  ctx.fillStyle = '#ddd';
  ctx.fillRect(h * 0.82, -h * 0.2, c * 0.015, c * 0.3);
  ctx.fillStyle = '#c8332c';
  ctx.fillRect(h * 0.83, -h * 0.2, c * 0.08, c * 0.05);
  ctx.restore();
  // 局本部辦公大樓（成德分隊第二格）
  if (s.cells && s.cells[1]) {
    const bx = s.cells[1][0] * c,
      by = s.cells[1][1] * c;
    ctx.fillStyle = '#3a3833';
    ctx.fillRect(bx, by, c, c);
    ctx.fillStyle = '#5d6a7a';
    ctx.fillRect(bx + c * 0.06, by + c * 0.06, c * 0.88, c * 0.88);
    ctx.fillStyle = '#7d8a9a';
    for (let r = 0; r < 4; r++)
      for (let q = 0; q < 4; q++)
        ctx.fillRect(bx + c * 0.12 + q * c * 0.2, by + c * 0.12 + r * c * 0.2, c * 0.12, c * 0.12);
    ctx.fillStyle = '#c8332c';
    ctx.fillRect(bx + c * 0.4, by + c * 0.4, c * 0.2, c * 0.2);
    ctx.fillStyle = '#fff';
    ctx.font = '600 ' + Math.max(9, c * 0.14) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('局本部', bx + c / 2, by + c / 2);
  }
  ctx.fillStyle = 'rgba(10,10,9,.75)';
  const lb = (ST_FULL[s.n] || s.n + '分隊') + ' · 待命 ' + idle.length;
  ctx.font = '600 11px ' + FONT;
  const tw = ctx.measureText(lb).width + 10;
  rr(cx - tw / 2, cy - h - 17, tw, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#f0c8b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lb, cx, cy - h - 9.5);
}
// 醫院：主建物（中庭）、屋頂紅十字、直升機坪、臨路的急診雨遮與救護車位
function hospSite(H, c) {
  const x = H.p[0] * c,
    y = H.p[1] * c,
    w = (H.w || 1) * c,
    h = (H.h || 1) * c;
  ctx.fillStyle = '#3a3a3e';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#d8dde2';
  ctx.fillRect(x + w * 0.06, y + h * 0.08, w * 0.88, h * 0.62);
  ctx.fillStyle = '#9aa4ad';
  ctx.fillRect(x + w * 0.3, y + h * 0.25, w * 0.4, h * 0.28); // 中庭
  ctx.fillStyle = '#c8332c';
  const cs = Math.min(w, h) * 0.16;
  ctx.fillRect(x + w * 0.18 - cs / 2, y + h * 0.2 - cs * 0.17, cs, cs * 0.34);
  ctx.fillRect(x + w * 0.18 - cs * 0.17, y + h * 0.2 - cs / 2, cs * 0.34, cs);
  // 直升機坪
  const hx = x + w * 0.8,
    hy = y + h * 0.3,
    hr = Math.min(w, h) * 0.14;
  ctx.fillStyle = '#4a4e54';
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#f0d060';
  ctx.lineWidth = Math.max(1, c * 0.02);
  ctx.beginPath();
  ctx.arc(hx, hy, hr * 0.8, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '700 ' + Math.max(9, hr) + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', hx, hy + 1);
  // 急診雨遮與救護車位（正在交接、清消的救護車畫在這裡）
  ctx.fillStyle = '#b8332c';
  ctx.fillRect(x + w * 0.06, y + h * 0.72, w * 0.5, h * 0.06);
  ctx.fillStyle = '#fff';
  ctx.font = '600 ' + Math.max(9, c * 0.13) + 'px ' + FONT;
  ctx.fillText('急診', x + w * 0.31, y + h * 0.75);
  const amb = S.units.filter(
    (u) =>
      (u.st === 'give' || u.st === 'clean') &&
      Math.hypot(u.x - (H.p[0] + (H.w || 1) / 2), u.y - (H.p[1] + (H.h || 1) / 2)) < 4,
  );
  amb
    .slice(0, 4)
    .forEach((u, k) =>
      siteTruck(x + w * (0.12 + k * 0.12), y + h * 0.88, -Math.PI / 2, c * 0.22, c * 0.1, '#efefe9', u),
    );
  ctx.strokeStyle = 'rgba(240,240,230,.35)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(x + w * (0.06 + k * 0.12), y + h * 0.8);
    ctx.lineTo(x + w * (0.06 + k * 0.12), y + h * 0.97);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,10,9,.75)';
  ctx.font = '600 11px ' + FONT;
  const tw = ctx.measureText(H.n).width + 10;
  rr(x + w / 2 - tw / 2, y - 16, tw, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#cfe2f5';
  ctx.fillText(H.n, x + w / 2, y - 8.5);
}
// 機場：航廈登機門與空橋、停機坪上的飛機、塔台、滑行道連接線、跑道編號
function airportSite(c, x0, x1, y0, y1) {
  const A = AP;
  if (!A || A.x1 < x0 || A.x0 > x1 || A.y1 < y0 || A.y0 > y1) return;
  const X = (i) => (A.x0 + i) * c,
    Y = (j) => (A.y0 + j) * c;
  // 跑道編號與跑道中線燈
  ctx.fillStyle = 'rgba(240,240,232,.85)';
  ctx.font = '700 ' + Math.max(10, c * 0.3) + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  AL.runways.forEach((r, i) => {
    ctx.save();
    ctx.translate(X(AL.rx[0]) + c * 1.5, Y(r) + c / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(i ? '09L' : '09R', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(X(AL.rx[1]) - c * 0.5, Y(r) + c / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(i ? '27R' : '27L', 0, 0);
    ctx.restore();
  });
  // 登機門與空橋、停機坪上的客機
  for (let j = AL.apron[2]; j <= AL.apron[3]; j += 2) {
    const gx = X(AL.apron[0]),
      gy = Y(j) + c / 2;
    ctx.fillStyle = '#8a8f96';
    ctx.fillRect(gx - c * 0.1, gy - c * 0.05, c * 0.5, c * 0.1);
    if (hsh(K(A.x0, A.y0 + j), 5) > 0.2) {
      ctx.save();
      ctx.translate(gx + c * 1.35, gy);
      ctx.fillStyle = '#e6e8ea';
      ctx.beginPath();
      ctx.ellipse(0, 0, c * 0.85, c * 0.11, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-c * 0.1, 0);
      ctx.lineTo(c * 0.2, -c * 0.75);
      ctx.lineTo(c * 0.38, -c * 0.75);
      ctx.lineTo(c * 0.22, 0);
      ctx.lineTo(c * 0.38, c * 0.75);
      ctx.lineTo(c * 0.2, c * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c * 0.62, 0);
      ctx.lineTo(c * 0.78, -c * 0.26);
      ctx.lineTo(c * 0.86, -c * 0.26);
      ctx.lineTo(c * 0.8, 0);
      ctx.lineTo(c * 0.86, c * 0.26);
      ctx.lineTo(c * 0.78, c * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ['#1a5aa8', '#c8332c', '#2a8a5a'][(hsh(K(A.x0, A.y0 + j), 6) * 3) | 0];
      ctx.fillRect(c * 0.72, -c * 0.03, c * 0.14, c * 0.06);
      ctx.restore();
    }
  }
  // 設施名稱（中倍率以上）
  const lab = (s, i, j) => {
    ctx.font = '600 11px ' + FONT;
    const tw = ctx.measureText(s).width + 10;
    ctx.fillStyle = 'rgba(10,10,9,.75)';
    rr(X(i) - tw / 2, Y(j) - 8, tw, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#e8dca8';
    ctx.fillText(s, X(i), Y(j));
  };
  lab('港都國際機場 航廈', (AL.term[0] + AL.term[1] + 1) / 2, AL.term[2] - 0.6);
  lab('塔台', AL.tower[0] + 0.5, AL.tower[1] - 0.3);
  lab('貨運站', (AL.cargo[0] + AL.cargo[1] + 1) / 2, AL.cargo[2] - 0.4);
  lab('修護棚廠', (AL.hangar[0] + AL.hangar[1] + 1) / 2, AL.hangar[2] - 0.4);
  lab('油庫', (AL.fuel[0] + AL.fuel[1] + 1) / 2, AL.fuel[2] - 0.4);
}
function siteOverlay(c, x0, x1, y0, y1) {
  airportSite(c, x0, x1, y0, y1);
  for (const H of HOSP) {
    if (H.p[0] > x1 + 1 || H.p[0] + (H.w || 1) < x0 - 1 || H.p[1] > y1 + 1 || H.p[1] + (H.h || 1) < y0 - 1) continue;
    hospSite(H, c);
  }
  for (let i = 0; i < S.nst; i++) {
    const s = SPOT[i];
    if (!s.p || s.p[0] < x0 - 1 || s.p[0] > x1 + 1 || s.p[1] < y0 - 1 || s.p[1] > y1 + 1) continue;
    stationSite(s, i, c);
  }
}
