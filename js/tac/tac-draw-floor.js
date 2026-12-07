// 戰術指揮繪製：屋頂分區（RF）與樓層平面（站點、隔間、牆門、標記、鐵窗、民眾與架梯出入口）
'use strict';

function tacDrawRoof(g, inc, B, G, L, t, T) {
  g.fillStyle = '#4a463f';
  g.fillRect(G.bx - 6, G.by - 6, G.bw + 12, G.bh + 12);
  g.strokeStyle = '#bdb6a8';
  g.lineWidth = 4;
  g.strokeRect(G.bx - 3, G.by - 3, G.bw + 6, G.bh + 6);
  let openHost = null,
    anySolFire = false;
  for (const n of L.N) {
    const r = G.r(n.c),
      x = tacCel(B, B.F, n.c) || /** @type {Cell} */ ({}),
      rk = x.rfKind || (n.ty === 'stair' ? 'stair' : 'open'),
      topC = tacCel(B, B.F - 1, n.c);
    TAC.hits.push({ t: 'cell', f: B.F, c: n.c, x: r[0], y: r[1], w: r[2], h: r[3] });
    if (rk === 'open' && !openHost) openHost = r;
    // 屋頂分區底色與伸縮縫
    g.fillStyle =
      rk === 'stair'
        ? '#2b2f38'
        : rk === 'tank'
          ? '#2e3539'
          : rk === 'ac'
            ? '#343632'
            : rk === 'solar'
              ? '#242c3c'
              : '#3a3833';
    g.fillRect(r[0], r[1], r[2], r[3]);
    g.strokeStyle = 'rgba(255,255,255,.08)';
    g.lineWidth = 1;
    g.strokeRect(r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1);
    if (rk === 'solar') {
      // 太陽能光電板陣列
      const p = Math.max(4, Math.min(r[2], r[3]) * 0.09);
      g.fillStyle = x.h > 0.02 ? '#2c3552' : '#182742';
      g.fillRect(r[0] + p, r[1] + p, r[2] - 2 * p, r[3] - 2 * p);
      g.strokeStyle = 'rgba(125,179,232,.42)';
      g.lineWidth = 1;
      g.strokeRect(r[0] + p, r[1] + p, r[2] - 2 * p, r[3] - 2 * p);
      for (let k = r[0] + p + 10; k < r[0] + r[2] - p; k += 10) {
        g.beginPath();
        g.moveTo(k, r[1] + p);
        g.lineTo(k, r[1] + r[3] - p);
        g.stroke();
      }
      for (let k = r[1] + p + 14; k < r[1] + r[3] - p; k += 14) {
        g.beginPath();
        g.moveTo(r[0] + p, k);
        g.lineTo(r[0] + r[2] - p, k);
        g.stroke();
      }
      const elecOn = inc.pow < 2;
      g.fillStyle = elecOn ? 'rgba(245,158,11,.92)' : 'rgba(93,202,165,.9)';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText(elecOn ? '⚡帶電' : '✓斷電', r[0] + 4, r[1] + 3);
      g.fillStyle = 'rgba(236,234,227,.82)';
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('太陽能板', r[0] + r[2] / 2, r[1] + r[3] - 3);
      if (x.h > 0.02) anySolFire = true;
    } else if (rk === 'ac') {
      // 空調機組（可燃機電負載，含雙風扇）
      const p = Math.max(5, Math.min(r[2], r[3]) * 0.12),
        uw = r[2] - 2 * p,
        uh = r[3] - 2 * p;
      g.fillStyle = '#4b525c';
      g.fillRect(r[0] + p, r[1] + p, uw, uh * 0.68);
      g.strokeStyle = '#8b95a5';
      g.lineWidth = 1.2;
      g.strokeRect(r[0] + p, r[1] + p, uw, uh * 0.68);
      const fr2 = Math.max(4, Math.min(uw * 0.18, uh * 0.24));
      for (let k = 0; k < 2; k++) {
        const fx = r[0] + p + uw * (0.28 + k * 0.44),
          fy = r[1] + p + uh * 0.34;
        g.fillStyle = '#1f2329';
        g.beginPath();
        g.arc(fx, fy, fr2, 0, TAU);
        g.fill();
        g.strokeStyle = '#aeb6c2';
        g.lineWidth = 1.2;
        g.beginPath();
        for (let j = 0; j < 3; j++) {
          const a2 = (x.h > 0.2 ? 0 : T * 5) + (j * TAU) / 3;
          g.moveTo(fx, fy);
          g.lineTo(fx + Math.cos(a2) * (fr2 - 1), fy + Math.sin(a2) * (fr2 - 1));
        }
        g.stroke();
      }
      g.fillStyle = '#e2e0d8';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('空調機組', r[0] + r[2] / 2, r[1] + r[3] - 3);
    } else if (rk === 'tank') {
      // 不鏽鋼蓄水塔（不燃障礙＋熱遮蔽）
      const tr = Math.max(7, Math.min(r[2], r[3]) * 0.22);
      for (let k = 0; k < 2; k++) {
        const cx2 = r[0] + r[2] * (0.32 + k * 0.36),
          cy2 = r[1] + r[3] * 0.44;
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.beginPath();
        g.arc(cx2 + 2, cy2 + 2, tr, 0, TAU);
        g.fill();
        g.fillStyle = '#9aa6b2';
        g.beginPath();
        g.arc(cx2, cy2, tr, 0, TAU);
        g.fill();
        g.strokeStyle = '#d8e2ec';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(cx2, cy2, tr * 0.72, -Math.PI * 0.85, -Math.PI * 0.15);
        g.stroke();
        g.fillStyle = '#52606d';
        g.beginPath();
        g.arc(cx2, cy2, tr * 0.24, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#7db3e8';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('水塔・遮蔽', r[0] + r[2] / 2, r[1] + r[3] - 3);
    } else if (rk === 'stair') {
      // 屋頂樓梯間凸出屋與排煙蓋板
      g.fillStyle = '#464a54';
      g.fillRect(r[0] + r[2] * 0.1, r[1] + r[3] * 0.18, r[2] * 0.8, r[3] * 0.64);
      g.fillStyle = B.roof ? '#07080a' : '#5b574f';
      g.fillRect(r[0] + r[2] * 0.2, r[1] + r[3] * 0.36, r[2] * 0.6, r[3] * 0.28);
      if (B.roof && topC && topC.s > 0.05)
        for (let k = 0; k < 3; k++) {
          const ph = (T * 0.5 + k / 3) % 1;
          g.fillStyle = 'rgba(120,122,128,' + (topC.s * 0.6 * (1 - ph) + 0.05).toFixed(3) + ')';
          g.beginPath();
          g.arc(r[0] + r[2] / 2 + (k - 1) * 8, r[1] + r[3] / 2 - ph * 36, 5 + ph * 9, 0, TAU);
          g.fill();
        }
      g.fillStyle = '#eceae3';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(B.roof ? '排煙口 開' : '屋頂出入口', r[0] + r[2] / 2, r[1] + r[3] * 0.24);
    } else {
      // 屋頂空地（水泥鋪面＋垂直排煙口）
      g.strokeStyle = 'rgba(255,255,255,.04)';
      g.lineWidth = 1;
      for (let k = r[0] + 14; k < r[0] + r[2]; k += 14) {
        g.beginPath();
        g.moveTo(k, r[1]);
        g.lineTo(k, r[1] + r[3]);
        g.stroke();
      }
      if (topC && topC.vv) {
        g.fillStyle = '#07080a';
        g.fillRect(r[0] + r[2] * 0.35, r[1] + r[3] * 0.35, r[2] * 0.3, r[3] * 0.3);
        for (let k = 0; k < 3; k++) {
          const ph = (T * 0.6 + k / 3) % 1;
          g.fillStyle = 'rgba(140,142,148,' + ((1 - ph) * 0.6).toFixed(2) + ')';
          g.beginPath();
          g.arc(r[0] + r[2] / 2, r[1] + r[3] / 2 - ph * 28, 5 + ph * 9, 0, TAU);
          g.fill();
        }
        g.fillStyle = '#eceae3';
        g.font = '9.5px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'top';
        g.fillText('垂直排煙口', r[0] + r[2] / 2, r[1] + r[3] * 0.68);
      }
    }
    // 屋頂分區火勢、焦痕、餘燼、煙羽
    if ((x.char || 0) > 0.15) {
      g.fillStyle = 'rgba(16,14,12,' + Math.min(0.6, (x.char || 0) * 0.65).toFixed(2) + ')';
      g.fillRect(r[0], r[1], r[2], r[3]);
    }
    if (x.h > 0.02) {
      g.fillStyle = 'rgba(255,' + ((110 - x.h * 60) | 0) + ',30,' + (x.h * 0.42).toFixed(3) + ')';
      g.fillRect(r[0], r[1], r[2], r[3]);
      const nF = Math.max(1, Math.ceil(x.h * 5));
      for (let k = 0; k < nF; k++) {
        const fx = r[0] + r[2] * (0.2 + 0.6 * (((n.c * 7 + k * 13) % 11) / 11)),
          fy = r[1] + r[3] * (0.2 + 0.6 * (((n.c * 3 + k * 5) % 7) / 7)),
          fr = t * (0.06 + 0.09 * x.h) * (0.8 + 0.25 * Math.sin(T * 9 + k));
        tacFlameGlow(g, fx, fy, fr * 1.6);
      }
    }
    if (x.emb && x.h < 0.05) {
      for (let k = 0; k < 3; k++) {
        const pu = 0.5 + 0.5 * Math.sin(T * 6 + k * 2);
        g.fillStyle = 'rgba(255,100,40,' + (0.5 + 0.4 * pu).toFixed(2) + ')';
        g.beginPath();
        g.arc(r[0] + r[2] * (0.25 + k * 0.25), r[1] + r[3] * 0.5, 2.5 + pu * 1.4, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#ff9a5a';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'right';
      g.textBaseline = 'top';
      g.fillText('餘燼', r[0] + r[2] - 3, r[1] + 3);
    }
    if (x.s > 0.04) {
      g.fillStyle = 'rgba(76,78,84,' + (0.1 + 0.48 * x.s).toFixed(3) + ')';
      g.fillRect(r[0], r[1], r[2], r[3]);
    }
  }
  // 屋頂避難民眾（安置於屋頂空地或中央）
  const vc = openHost
    ? [openHost[0] + openHost[2] / 2, openHost[1] + openHost[3] / 2]
    : [G.bx + G.bw * 0.62, G.by + G.bh * 0.5];
  if (B.roofV > 0) {
    if (B.roofS) {
      for (let k = 0; k < B.roofV; k++) {
        const a = k * 1.3;
        tacVicDraw(g, vc[0] + Math.cos(a) * t * 0.22, vc[1] + Math.sin(a) * t * 0.22, tacPR(t), a, {
          pose: 'stand',
          wave: 1,
          seed: k + 3,
          T,
        });
      }
      g.fillStyle = '#ff5a4a';
      g.font = '600 11px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('屋頂避難 ' + B.roofV + ' 名', vc[0], vc[1] - t * 0.32);
    } else {
      g.fillStyle = '#e9a13b';
      g.font = '600 11px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('通報：有民眾逃往屋頂（尚未確認）', vc[0], vc[1]);
    }
  }
  // 屋頂帶電警示橫條
  if (anySolFire || (B.rf && B.rf.h > 0)) {
    g.fillStyle = 'rgba(16,18,22,.84)';
    g.fillRect(G.bx + 8, G.by + G.bh - 24, G.bw - 16, 18);
    g.fillStyle = inc.pow >= 2 ? '#5dcaa5' : '#fbbf24';
    g.font = '600 11px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(
      inc.pow >= 2
        ? '屋頂光電板：電力公司已斷電，可正常水線壓制'
        : '⚡ 屋頂太陽能光電板帶電中：水柱射水受限，建議通知電力公司斷電或使用滅火器',
      G.bx + G.bw / 2,
      G.by + G.bh - 15,
    );
  }
}

// 現場站點（2D 俯視裝備與帳篷）：在樓層格與牆面之後繪製，避免被場區地面蓋住
function tacDrawStations(g, inc, B, G, T) {
  // 排在各自那側道路的末端路口
  {
    // 每個路口依大小排成格子（每格 64×50；歷史性案件正式設站放大為 96×74），大的路口先用
    const hist = typeof tacIsHistoric === 'function' && tacIsHistoric(inc, B),
      SW0 = hist ? 96 : 64,
      SH0 = hist ? 74 : 50;
    const need = TAC_STN.filter(
      (d) => B.st[d.k] && d.k !== 'decon' && d.k !== 'mdecon' && !(d.k === 'fwd' && B.fwd && !B.out),
    ).length;
    const cors = tacCorners(G, B.arr);
    // 站點多、路口小時逐步縮小格子（最小 6 成），讓每個站點都有自己的位置、不互相重疊
    let sc = 1,
      slots = [];
    for (; sc >= 0.6; sc -= 0.05) {
      const SW = SW0 * sc,
        SH = SH0 * sc;
      slots = [];
      cors
        .map((cr, o) => ({ cr, o, cap: Math.max(1, Math.floor(cr[2] / SW)) * Math.max(1, Math.floor(cr[3] / SH)) }))
        .sort((p, q) => q.cap - p.cap || p.o - q.o)
        .forEach(({ cr }) => {
          const cl = Math.max(1, Math.floor(cr[2] / SW)),
            rw = Math.max(1, Math.floor(cr[3] / SH));
          for (let j = 0; j < rw; j++)
            for (let i = 0; i < cl; i++)
              slots.push([cr[0] + (cr[2] * (i + 0.5)) / cl, cr[1] + (cr[3] * (j + 0.5)) / rw - 6]);
        });
      if (slots.length >= need) break;
    }
    sc = Math.max(0.6, Math.min(1, sc));
    let i = 0;
    for (const d of TAC_STN) {
      const o = B.st[d.k];
      if (!o || d.k === 'decon' || d.k === 'mdecon') continue;
      if (d.k === 'fwd' && B.fwd && !B.out) continue; // 室內建物前進指揮所畫在目標樓層樓梯間旁
      // 歷史性案件作業區為純作戰區，不顯示 ICS 戰區站點 2D 圖（站點已獨立設於總指揮總覽周邊空間，但效果同步套用）
      if (inc && inc.hist && d.k !== 'fwd') continue;
      const sp = slots[i++ % slots.length],
        x = sp[0],
        y = sp[1];
      const dw = hist && typeof tacHistStnDown === 'function' && tacHistStnDown(inc, B, d.k) ? ' ⚠下風' : '';
      const lbl = (typeof tacStnLabel === 'function' ? tacStnLabel(d.k, inc, B) : d.n) + dw;
      g.save();
      g.translate(x, y);
      g.scale(sc, sc);
      tacStnDraw(g, d.k, 0, 0, T, B, inc);
      g.restore();
      g.font = '600 9.5px ' + FONT;
      const tw2 = g.measureText(lbl).width + 8;
      g.fillStyle = dw ? 'rgba(127,29,29,.9)' : 'rgba(18,18,16,.84)';
      const ly = y + (hist && d.k !== 'fwd' ? 29 : 15) * sc;
      scRR(g, x - tw2 / 2, ly, tw2, 13, 3);
      g.fill();
      g.fillStyle = dw ? '#fca5a5' : '#eceae3';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(lbl, x, ly + 6.5);
    }
  }
}

function tacDrawFloorCells(g, inc, B, G, L, vf, t, T, burnt) {
  // 已安全搬離至屋外的桶裝瓦斯
  if (B.gas !== undefined && B.gasOut === 2) {
    const sd = B.gasOutSide || B.arr,
      e = B.ents.find((x) => x.side === sd) || B.ents[0],
      d = tacDoor(G, e.side),
      dv = TAC_SDV[e.side];
    const gx = d[0] + dv[0] * 34 - (dv[0] ? 0 : G.t * 0.65),
      gy = d[1] + dv[1] * 34 - (dv[1] ? 0 : G.t * 0.65);
    tacGasCylDraw(g, gx, gy, 1, 'safe', T);
  }
  // 傷患集結處（一般案件）／傷患轉運交接口（歷史性案件：轉送至總覽集中醫療站登記後送）
  const histMedQ = inc && inc.hist && typeof tacHistTotalMedQueue === 'function' ? tacHistTotalMedQueue(inc) : 0;
  if (B.pts.length || (inc && inc.hist && histMedQ > 0) || onScene(inc).some((u) => u.load > 0)) {
    const e = B.ents.find((x) => x.side === B.arr) || B.ents[0],
      d = tacDoor(G, e.side),
      dv = TAC_SDV[e.side];
    const bx = d[0] + dv[0] * 34 + (dv[0] ? 0 : G.t * 0.6),
      by = d[1] + dv[1] * 34 + (dv[1] ? 0 : G.t * 0.6);
    if (inc && inc.hist) {
      g.fillStyle = 'rgba(16,185,129,.18)';
      scRR(g, bx - 44, by - 14, 118, 28, 5);
      g.fill();
      g.strokeStyle = 'rgba(52,211,153,.6)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = '#a7f3d0';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('🚑 轉送總覽醫療站 (' + (histMedQ + B.pts.length) + ')', bx - 38, by);
    } else {
      g.fillStyle = 'rgba(236,234,227,.12)';
      g.fillRect(bx - 36, by - 16, 90, 32);
      B.pts.forEach((p, i) => {
        g.fillStyle = p.sev === 'red' ? '#e2564f' : p.sev === 'yellow' ? '#e9a13b' : '#5dcaa5';
        g.beginPath();
        g.arc(bx - 28 + (i % 8) * 10, by - 6 + Math.floor(i / 8) * 10, 4, 0, TAU);
        g.fill();
      });
      g.fillStyle = '#eceae3';
      g.font = '10px ' + FONT;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText('傷患集結 ' + B.pts.length, bx - 34, by + 6);
    }
  }
  // 建物外牆底與 1F 騎樓
  if (B.out) tacYardBase(g, G, B);
  else {
    g.fillStyle = '#4a463f';
    g.fillRect(G.bx - 5, G.by - 5, G.bw + 10, G.bh + 10);
    tacArcadeDraw(g, G, B, vf);
  }
  for (const n of L.N) {
    const x = tacCel(B, vf, n.c),
      r = G.r(n.c),
      ch = x.char || 0;
    TAC.hits.push({ t: 'cell', f: vf, c: n.c, x: r[0], y: r[1], w: r[2], h: r[3] });
    const kd = vf < B.F ? tacK(B, vf, n.c) : n.kind;
    if (B.out) tacYardCell(g, G, B, n, x, r, T);
    else {
      g.fillStyle = burnt(x)
        ? '#13110f'
        : ch > 0.4
          ? '#1d1916'
          : n.ty === 'room'
            ? '#2b2722'
            : n.ty === 'hall'
              ? '#38352f'
              : '#23262c';
      g.fillRect(r[0], r[1], r[2], r[3]);
      if (ch < 0.72) tacFloorPat(g, r, n, kd);
      tacCharFloor(g, r, n, x, n.c * 11 + vf * 5 + 3);
      if (n.ty === 'room') tacFurn(g, r, kd, n.c * 7 + vf * 3 + 1, burnt(x) || x.fu < 0.3, ch);
      tacCharTop(g, r, n, x, n.c * 13 + vf * 7 + 2);
      if (B.sc && n.ty === 'room') tacScPostDraw(g, B, x, r);
      if (n.atr) tacAtr(g, r, vf === B.F - 1);
      if (n.ty === 'hall') {
        g.strokeStyle = 'rgba(255,255,255,.05)';
        g.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          g.beginPath();
          g.moveTo(r[0] + (r[2] * k) / 4, r[1]);
          g.lineTo(r[0] + (r[2] * k) / 4, r[1] + r[3]);
          g.stroke();
        }
      }
    }
    if (n.ty === 'stair') {
      g.strokeStyle = 'rgba(200,200,190,.25)';
      g.lineWidth = 1;
      for (let k = 1; k < 10; k++) {
        const yy = r[1] + (r[3] * k) / 10;
        g.beginPath();
        g.moveTo(r[0] + r[2] * 0.12, yy);
        g.lineTo(r[0] + r[2] * 0.88, yy);
        g.stroke();
      }
      g.fillStyle = 'rgba(236,234,227,.55)';
      g.font = '600 11px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('▲ ' + (vf < B.F - 1 ? tacFlr(B, vf + 1) : B.roof ? '屋頂 開' : '屋頂'), r[0] + r[2] / 2, r[1] + 14);
      g.fillText(
        vf === B.bf ? '▼ 出口' + (B.bf ? '／B1' : '') : vf > 0 ? '▼ ' + tacFlr(B, vf - 1) : '',
        r[0] + r[2] / 2,
        r[1] + r[3] - 14,
      );
      if (B.sp && !tacNoFire(B)) {
        g.fillStyle = B.sp.on ? '#7db3e8' : '#6b6960';
        g.font = '10px ' + FONT;
        g.fillText(B.sp.on ? '出水口 ●' : '出水口', r[0] + r[2] / 2, r[1] + r[3] * 0.32);
      }
      // 多座樓梯：編號與攻擊梯／避難梯
      const sts = L.N.filter((m) => m.ty === 'stair');
      if (sts.length > 1) {
        const no = sts.indexOf(n) + 1,
          nf2 = tacNoFire(B),
          ev = !nf2 && (B.evS !== undefined ? n.c === B.evS : !!(B.atkS && B.atkS.size && !B.atkS.has(n.c))),
          atk = !nf2 && !ev && (B.evS !== undefined || (B.atkS && B.atkS.has(n.c)));
        g.font = '600 10px ' + FONT;
        g.fillStyle = atk ? '#e9a13b' : ev ? '#5dcaa5' : 'rgba(236,234,227,.45)';
        g.fillText(no + '號梯' + (atk ? '・攻擊' : ev ? '・避難' : ''), r[0] + r[2] / 2, r[1] + r[3] * 0.68);
      }
    }
    if (x.h > 0.02) {
      g.fillStyle = 'rgba(255,' + ((110 - x.h * 60) | 0) + ',30,' + (x.h * 0.45).toFixed(3) + ')';
      g.fillRect(r[0], r[1], r[2], r[3]);
    }
    if (x.h > 0.15) {
      const nF = Math.ceil(x.h * 6);
      for (let k = 0; k < nF; k++) {
        const sd = ((n.c * 7 + k * 13) % 17) / 17,
          sd2 = ((n.c * 3 + k * 29) % 19) / 19;
        const fx = r[0] + r[2] * (0.15 + 0.7 * sd),
          fy = r[1] + r[3] * (0.15 + 0.7 * sd2),
          fr = t * (0.06 + 0.1 * x.h) * (0.8 + 0.25 * Math.sin(T * 9 + k * 2));
        tacFlameGlow(g, fx, fy, fr * 1.6);
      }
    }
    if (n.ty === 'room') {
      if (x.srch >= 1) {
        if (x.vic > 0) {
          const cols = Math.min(x.vic, x.vic > 2 ? 2 : x.vic),
            rows = Math.ceil(x.vic / cols),
            sc = tacVicSc(t);
          for (let k = 0; k < x.vic; k++) {
            const ci = k % cols,
              ri = Math.floor(k / cols),
              isBed = k < (x.bedv || 0);
            const vx = r[0] + r[2] * (((ci + 0.5) / cols) * 0.68 + 0.16),
              vy = r[1] + r[3] * (rows === 1 ? 0.62 : 0.34 + ((ri + 0.5) / rows) * 0.46);
            const ang = isBed ? 0 : (((n.c * 11 + k * 17) % 5) - 2) * 0.28;
            tacVicDraw(g, vx, vy, sc, ang, { pose: isBed ? 'bed' : 'lie', vh: x.vh, seed: n.c * 7 + k, T });
          }
          if ((T * 2) % 1 < 0.75) {
            if (x.triT) {
              tacTriDrawTag(g, x, r[0] + r[2] / 2, r[1] + r[3] - 11);
            } else {
              const lb = '受困 ' + x.vic + (x.bedv ? '（臥床 ' + x.bedv + '）' : '');
              g.font = '600 10px ' + FONT;
              const tw = g.measureText(lb).width + 8,
                tx = r[0] + r[2] / 2,
                ty = r[1] + r[3] - 11;
              g.fillStyle = 'rgba(16,12,12,.82)';
              scRR(g, tx - tw / 2, ty - 7, tw, 14, 3);
              g.fill();
              g.fillStyle = x.vh < 0.5 ? '#ff5a4a' : '#fbbf24';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(lb, tx, ty);
            }
          }
        }
        if (x.doa) {
          const dcx = r[0] + r[2] * 0.5,
            dcy = r[1] + r[3] * 0.55;
          tacVicDraw(g, dcx, dcy, tacVicSc(t), 0.12, { pose: 'doa', pol: inc.pol >= 2, seed: n.c, T });
          if (inc.pol >= 2) {
            g.save();
            g.strokeStyle = '#facc15';
            g.lineWidth = 2;
            g.strokeRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8);
            g.strokeStyle = '#111827';
            g.setLineDash([4, 4]);
            g.strokeRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8);
            g.restore();
            // 警方進入現場：員警守在門側、鑑識人員（白色防護衣）蹲在遺體旁拍照採證
            const ur = tacPR(t),
              VL = tacVicSc(t);
            if (typeof tacRtfOfficer === 'function') {
              g.save();
              g.translate(r[0] + Math.max(ur * 1.6, r[2] * 0.16), r[1] + r[3] * 0.3);
              g.rotate(0.5);
              tacRtfOfficer(g, 'patrol', ur * 0.92, { step: 0, gun: null });
              g.restore();
            }
            tacForensic(g, dcx + VL * 0.4, dcy - VL * 0.95, ur, T + n.c);
          }
          const dlb = inc.pol >= 2 ? '明顯死亡・警方保全' : '明顯死亡・待警保全';
          g.font = '600 9.5px ' + FONT;
          const dtw = g.measureText(dlb).width + 8;
          g.fillStyle = 'rgba(15,23,42,.88)';
          scRR(g, dcx - dtw / 2, r[1] + r[3] - 18, dtw, 14, 3);
          g.fill();
          g.fillStyle = inc.pol >= 2 ? '#facc15' : '#e2e8f0';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(dlb, dcx, r[1] + r[3] - 11);
        }
        if (!x.vic && !x.doa && !B.wild && !(B.sc && B.out) && !n.court) {
          g.fillStyle = x.sl >= 2 ? 'rgba(93,202,165,.75)' : 'rgba(233,161,59,.75)';
          g.font = '600 10px ' + FONT;
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText(x.sl >= 2 ? '次搜✓' : '初搜', r[0] + 4, r[1] + 4);
        }
        if (x.sl === 1 && x.s2 > 0 && x.s2 < 1) {
          g.fillStyle = 'rgba(93,202,165,.85)';
          g.fillRect(r[0] + 4, r[1] + r[3] - 6, (r[2] - 8) * x.s2, 3);
        }
      } else {
        if (x.srch > 0) {
          g.fillStyle = 'rgba(125,179,232,.85)';
          g.fillRect(r[0] + 4, r[1] + r[3] - 6, (r[2] - 8) * x.srch, 3);
        }
        g.fillStyle = 'rgba(236,234,227,.2)';
        g.font = '600 ' + Math.max(12, (t * 0.22) | 0) + 'px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', r[0] + r[2] / 2, r[1] + r[3] / 2);
      }
      g.fillStyle = 'rgba(236,234,227,.45)';
      g.font = '10px ' + FONT;
      g.textAlign = 'right';
      g.textBaseline = 'top';
      if (B.out) {
        g.textAlign = 'left';
        g.fillStyle = 'rgba(236,234,227,.6)';
        g.fillText(tacYardNm(B, n.c), r[0] + (x.srch >= 1 && !x.vic ? 36 : 5), r[1] + 4);
      } else {
        g.fillText(tacRm(B, vf, vf < B.bf ? n.bi : n.no), r[0] + r[2] - 5, r[1] + 4);
        g.textAlign = 'left';
        g.fillStyle = 'rgba(236,234,227,.4)';
        g.fillText(TAC_RK[kd].n, r[0] + (x.srch >= 1 && !x.vic ? 36 : 5), r[1] + 4);
      }
    }
    if (x.s > 0.03) {
      g.fillStyle = 'rgba(66,68,74,' + (0.12 + 0.68 * x.s).toFixed(3) + ')';
      g.fillRect(r[0], r[1], r[2], r[3]);
      for (let k = 0; k < 3; k++) {
        const ph = (T * 0.15 + k / 3 + n.c * 0.13) % 1;
        g.fillStyle = 'rgba(120,122,128,' + (x.s * 0.18).toFixed(3) + ')';
        g.beginPath();
        g.arc(
          r[0] + r[2] * (0.2 + 0.6 * ph),
          r[1] + r[3] * (0.3 + 0.4 * ((k * 0.37 + n.c * 0.21) % 1)),
          t * 0.18,
          0,
          TAU,
        );
        g.fill();
      }
    }
  }
}

function tacDrawFloorWalls(g, B, G, L, vf, t, burnt) {
  // 牆與門（含 1F 騎樓店面打通無隔牆與門窗煙燻暈染）
  tacSootPlumes(g, G, B, vf);
  g.strokeStyle = '#8a857a';
  g.lineWidth = 3;
  const opn = vf < B.bf; // 地下停車場：開放空間，只畫柱列與停車區標線
  for (const n of L.N) {
    const r = G.r(n.c);
    if (B.out) continue;
    if (opn && n.nbO) {
      g.save();
      g.strokeStyle = 'rgba(233,200,90,.18)';
      g.lineWidth = 1;
      g.setLineDash([6, 5]);
      g.strokeRect(r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4);
      g.restore();
      g.fillStyle = '#8a857a';
      for (const p of [
        [r[0], r[1]],
        [r[0] + r[2], r[1]],
        [r[0], r[1] + r[3]],
        [r[0] + r[2], r[1] + r[3]],
      ])
        g.fillRect(p[0] - 4, p[1] - 4, 8, 8);
    } else g.strokeRect(r[0], r[1], r[2], r[3]);
  }
  if (opn && B.ramp && B.ramp.f === vf) {
    const r = G.r(B.ramp.c),
      s2 = B.ramp.side;
    g.save();
    g.fillStyle = 'rgba(233,200,90,.12)';
    const rw =
      s2 === 'n' || s2 === 's'
        ? [r[0] + r[2] * 0.3, s2 === 'n' ? r[1] : r[1] + r[3] * 0.55, r[2] * 0.4, r[3] * 0.45]
        : [s2 === 'w' ? r[0] : r[0] + r[2] * 0.55, r[1] + r[3] * 0.3, r[2] * 0.45, r[3] * 0.4];
    g.fillRect(rw[0], rw[1], rw[2], rw[3]);
    g.strokeStyle = 'rgba(233,200,90,.4)';
    g.lineWidth = 1;
    for (let k = 1; k < 6; k++) {
      g.beginPath();
      if (s2 === 'n' || s2 === 's') {
        const yy = rw[1] + (rw[3] * k) / 6;
        g.moveTo(rw[0], yy);
        g.lineTo(rw[0] + rw[2], yy);
      } else {
        const xx = rw[0] + (rw[2] * k) / 6;
        g.moveTo(xx, rw[1]);
        g.lineTo(xx, rw[1] + rw[3]);
      }
      g.stroke();
    }
    g.fillStyle = '#e9c85a';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('車道坡道', rw[0] + rw[2] / 2, rw[1] + rw[3] / 2);
    g.restore();
  }
  // 分戶：每戶外圍以較粗的分戶牆框起（1F 店面打通層不畫分戶牆）
  if (L.nu && vf > B.bf) {
    g.strokeStyle = '#a69f90';
    g.lineWidth = 5;
    for (let u = 0; u < L.nu; u++) {
      const rs = L.N.filter((n) => n.u === u).map((n) => G.r(n.c));
      if (!rs.length) continue;
      const x0 = Math.min(...rs.map((r) => r[0])),
        y0 = Math.min(...rs.map((r) => r[1])),
        x1 = Math.max(...rs.map((r) => r[0] + r[2])),
        y1 = Math.max(...rs.map((r) => r[1] + r[3]));
      g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  if (!B.out) {
    g.strokeStyle = '#bdb6a8';
    g.lineWidth = 7;
    g.strokeRect(G.bx - 1, G.by - 1, G.bw + 2, G.bh + 2);
    g.strokeStyle = '#5c574f';
    g.lineWidth = 1.5;
    g.strokeRect(G.bx + 2.5, G.by + 2.5, G.bw - 5, G.bh - 5);
  }
  const flr = (c) => {
    const x = tacCel(B, vf, c),
      n = L.N[c];
    return burnt(x)
      ? '#13110f'
      : (x.char || 0) > 0.4
        ? '#1d1916'
        : n.ty === 'room'
          ? '#2b2722'
          : n.ty === 'hall'
            ? '#38352f'
            : '#23262c';
  };
  for (const a of L.N)
    for (const bc of tacNb(B, vf, a.c)) {
      if (bc < a.c || (opn && a.nbO && L.N[bc].nbO) || (B.out && !a.walled && !L.N[bc].walled)) continue;
      const ra = G.r(a.c),
        rb = G.r(bc);
      let s;
      const opg1 = vf === B.bf && L.op1 && L.op1.has(Math.min(a.c, bc) * 1000 + Math.max(a.c, bc));
      if (Math.abs(ra[1] + ra[3] - rb[1]) < 1 || Math.abs(rb[1] + rb[3] - ra[1]) < 1) {
        const y = Math.abs(ra[1] + ra[3] - rb[1]) < 1 ? rb[1] : ra[1];
        const x0 = Math.max(ra[0], rb[0]),
          x1 = Math.min(ra[0] + ra[2], rb[0] + rb[2]);
        s = opg1 ? [x0 + 5, y - 3, Math.max(4, x1 - x0 - 10), 6] : [(x0 + x1) / 2 - t * 0.14, y - 3, t * 0.28, 6];
      } else {
        const x = Math.abs(ra[0] + ra[2] - rb[0]) < 1 ? rb[0] : ra[0];
        const y0 = Math.max(ra[1], rb[1]),
          y1 = Math.min(ra[1] + ra[3], rb[1] + rb[3]);
        s = opg1 ? [x - 3, y0 + 5, 6, Math.max(4, y1 - y0 - 10)] : [x - 3, (y0 + y1) / 2 - t * 0.14, 6, t * 0.28];
      }
      const opg = tacOpn(B, a.c, bc, vf);
      if (opg && !opg1) {
        if (s[2] > s[3]) {
          s[0] -= t * 0.16;
          s[2] += t * 0.32;
        } else {
          s[1] -= t * 0.16;
          s[3] += t * 0.32;
        }
      } // 沒有門的開口：畫成較寬的缺口
      g.fillStyle = flr(a.ty === 'room' ? bc : a.c);
      g.fillRect(s[0], s[1], s[2], s[3]);
      if (opg1) {
        // 1F 店面打通：畫虛線分區與結構柱頭
        g.save();
        g.strokeStyle = 'rgba(233,200,90,.28)';
        g.lineWidth = 1;
        g.setLineDash([4, 4]);
        g.beginPath();
        if (s[2] > s[3]) {
          g.moveTo(s[0], s[1] + 3);
          g.lineTo(s[0] + s[2], s[1] + 3);
        } else {
          g.moveTo(s[0] + 3, s[1]);
          g.lineTo(s[0] + 3, s[1] + s[3]);
        }
        g.stroke();
        g.restore();
      }
      if (!opg && !(vf < B.F && tacShut(B, vf, a.c, bc))) {
        const rm = a.ty === 'room' ? a : L.N[bc],
          rr = G.r(rm.c),
          dw = t * 0.17;
        g.strokeStyle = 'rgba(200,190,170,.55)';
        g.lineWidth = 1;
        g.beginPath();
        if (s[2] > s[3]) {
          const hx = s[0],
            hy = s[1] + 3,
            dir = rr[1] > hy - 3 ? 1 : -1;
          g.moveTo(hx, hy);
          g.lineTo(hx, hy + dir * dw);
          g.arc(hx, hy, dw, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0, dir < 0);
        } else {
          const hx = s[0] + 3,
            hy = s[1],
            dir = rr[0] > hx - 3 ? 1 : -1;
          g.moveTo(hx, hy);
          g.lineTo(hx + dir * dw, hy);
          g.arc(hx, hy, dw, dir > 0 ? 0 : Math.PI, Math.PI / 2, dir < 0);
        }
        g.stroke();
      }
      if (vf < B.F && tacShut(B, vf, a.c, bc)) {
        g.fillStyle = '#b5853f';
        if (s[2] > s[3]) g.fillRect(s[0], s[1] + 1.5, s[2], 3);
        else g.fillRect(s[0] + 1.5, s[1], 3, s[3]);
      } else if (vf < B.F && tacLeakC(B, vf, a.c, bc)) {
        g.fillStyle = '#8a7860';
        const nn = 4;
        for (let k = 0; k < nn; k++) {
          if (s[2] > s[3]) g.fillRect(s[0] + (s[2] * k) / nn, s[1] + 1.5, s[2] / nn - 1.5, 3);
          else g.fillRect(s[0] + 1.5, s[1] + (s[3] * k) / nn, 3, s[3] / nn - 1.5);
        }
      }
    }
}

function tacDrawFloorMarks(g, B, G, L, vf, t, T) {
  // 化學品危害區、除污站、場區遮雨棚與風向
  tacWallDraw(g, G, B, vf);
  tacHazDraw(g, G, B, vf);
  tacZoneDraw(g, G, B, vf);
  tacDeconDraw(g, G, B, vf, T);
  if (B.out) tacYardTop(g, G, B, T);
  tacSysDraw(g, G, B, vf);
  tacDPulseDraw(g, G, B, vf, T);
  tacVeisDraw(g, G, B, vf);
  tacScOverlay(g, G, B, vf, T);
  tacSmokeArrows(g, G, B, vf, T);
  tacOutSmokeDraw(g, G, B, T);
  tacTgtDraw(
    g,
    G,
    B,
    vf,
    T,
    B.sq.filter((q) => TAC.ms.indexOf(q.u) >= 0 || q.u === TAC.sq),
  );
  // 撒水頭動作的空間：藍色水滴
  if (B.spk && B.spk.ok && vf < B.F)
    for (const n of L.N) {
      const x = tacCel(B, vf, n.c);
      if (!x.spkOn) continue;
      const r = G.r(n.c);
      for (let k = 0; k < 5; k++) {
        const ph = (T * 1.5 + k / 5) % 1;
        g.fillStyle = 'rgba(125,179,232,' + (0.7 * (1 - ph)).toFixed(2) + ')';
        g.beginPath();
        g.arc(
          r[0] + r[2] * (0.15 + 0.7 * (((k * 37 + n.c * 11) % 17) / 17)),
          r[1] + r[3] * (0.15 + ph * 0.7),
          2.2,
          0,
          TAU,
        );
        g.fill();
      }
    }
  // 氣體偵測標記：量過的空間角落顯示「偵」，超標為紅色
  if (vf < B.F)
    for (const n of L.N) {
      const x = tacCel(B, vf, n.c);
      if (!x.gm) continue;
      const r = G.r(n.c),
        bad = tacGasBad(x.gm).length;
      g.fillStyle = bad ? '#a8362f' : '#2f5f8a';
      g.fillRect(r[0] + 4, r[1] + r[3] - 20, 20, 16);
      g.fillStyle = '#eceae3';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('偵', r[0] + 14, r[1] + r[3] - 12);
    }
  // 氣爆瓦礫
  if (vf < B.F)
    for (const n of L.N) {
      const x = tacCel(B, vf, n.c);
      if (!x.rub) continue;
      const r = G.r(n.c);
      for (let k = 0; k < 14; k++) {
        const a = ((n.c * 17 + k * 31) % 97) / 97,
          b = ((n.c * 7 + k * 13) % 89) / 89,
          sz = 6 + ((k * 7) % 9);
        g.fillStyle = k % 3 ? '#5a5048' : '#6e6258';
        g.save();
        g.translate(r[0] + r[2] * (0.1 + 0.8 * a), r[1] + r[3] * (0.1 + 0.8 * b));
        g.rotate(k);
        g.fillRect(-sz / 2, -sz / 3, sz, sz * 0.66);
        g.restore();
      }
      g.fillStyle = 'rgba(233,161,59,.9)';
      g.font = '600 10px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('瓦礫', r[0] + r[2] / 2, r[1] + r[3] - 4);
    }
  // 外牆室外機火
  if (B.ext && B.ext.h > 0 && (vf === B.ext.f || vf === B.ext.f + 1)) {
    const w = tacWinPt(G, B.ext.c, B.ext.side),
      dv = TAC_SDV[B.ext.side],
      up = vf === B.ext.f + 1;
    const fx = w[0] + dv[0] * 14,
      fy = w[1] + dv[1] * 14,
      fr = t * (up ? 0.12 : 0.2) * B.ext.h * (0.85 + 0.2 * Math.sin(T * 9));
    tacFlameGlow(g, fx, fy, fr * 1.8, up ? 0.55 : 1);
    g.fillStyle = '#ff8a6a';
    g.font = '600 10px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(
      up ? '下層外牆火往上竄' : '室外機火 ' + Math.round(B.ext.h * 100) + '%',
      fx + dv[0] * 30 + (dv[0] ? 0 : 0),
      fy + dv[1] * 22 + (dv[1] ? 0 : -18),
    );
  }
  // 防火門（樓梯間）：已知樓層才顯示狀態（非火災場景隱藏）
  if (vf < B.F && B.fd && !tacNoFire(B)) {
    g.font = '600 9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [key, d] of B.fd) {
      if (d.f !== vf) continue;
      const co = G.ctr(d.o),
        [m0, m1] = tacDoorMid(G, d.s, d.o);
      // 標籤往走廊那側偏一點，避免蓋住樓梯間的文字
      const dl = Math.hypot(co[0] - m0, co[1] - m1) || 1,
        mx = m0 + ((co[0] - m0) / dl) * 12,
        my = m1 + ((co[1] - m1) / dl) * 12;
      const kn = B.fdK.has(vf),
        shut = B.cd.has(key),
        held = B.fdO.has(key) && B.fdO.get(key).w;
      const lb = !kn
        ? '防?'
        : d.t === 'gone'
          ? '拆除'
          : d.t === 'wedge'
            ? '卡住'
            : held
              ? '水帶卡'
              : shut
                ? '防火門'
                : d.t === 'mag'
                  ? '常開'
                  : '開';
      const col = !kn
        ? '#9d9a92'
        : d.t === 'gone' || d.t === 'wedge' || held
          ? '#e2564f'
          : shut
            ? '#d0a050'
            : '#7db3e8';
      g.fillStyle = 'rgba(20,18,16,.85)';
      g.fillRect(mx - 16, my - 7, 32, 14);
      g.strokeStyle = col;
      g.lineWidth = 1.2;
      g.strokeRect(mx - 16, my - 7, 32, 14);
      if (kn && d.t === 'gone') {
        g.setLineDash([2, 2]);
        g.strokeRect(mx - 16, my - 7, 32, 14);
        g.setLineDash([]);
      }
      g.fillStyle = col;
      g.fillText(lb, mx, my + 0.5);
    }
  }
  // 上鎖的房門（紅叉）、門控位置
  if (vf < B.F) {
    for (const a of L.N)
      for (const bc of tacNb(B, vf, a.c)) {
        if (bc < a.c || tacOpn(B, a.c, bc, vf)) continue;
        const lk = B.lk.has(tacDK(B, vf, a.c, bc)) && !!B.lkK && B.lkK.has(tacDK(B, vf, a.c, bc)),
          dcx = B.dcN && (B.dcN.has(vf * B.W + a.c) || B.dcN.has(vf * B.W + bc));
        if (!lk && !dcx) continue;
        const [mx, my] = tacDoorMid(G, a.c, bc);
        if (lk) {
          g.strokeStyle = '#e2564f';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(mx - 5, my - 5);
          g.lineTo(mx + 5, my + 5);
          g.moveTo(mx + 5, my - 5);
          g.lineTo(mx - 5, my + 5);
          g.stroke();
        }
      }
    for (const x of B.cells) {
      if (x.f !== vf) continue;
      const r = G.r(x.c),
        key = vf * B.W + x.c;
      // 民眾提供的資訊：指稱有人、瓦斯桶、起火點
      if (x.rep && x.srch < 1) {
        g.fillStyle = 'rgba(233,161,59,.9)';
        g.font = '600 10px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText('民眾指稱有人', r[0] + r[2] / 2, r[1] + r[3] - 6);
      }
      if (B.gasK && !B.gasX && !B.gasOut && vf === B.gasF && x.c === B.gas) {
        const cx2 = r[0] + r[2] - 20,
          cy2 = r[1] + r[3] - 20,
          hot = x.h >= 0.25 || (x.gh || 0) >= 0.3 || (x.h >= 0.12 && !x.wet);
        tacGasCylDraw(g, cx2, cy2, 1, hot ? 'hot' : 'room', T);
      }
      if (B.ocKnown && vf === B.of && x.c === B.oc) {
        if (
          !tacNoFire(B) &&
          (B.peak > 0 || B.cells.some((y) => y.h > 0.02) || (B.ext && B.ext.h > 0) || (B.rf && B.rf.h > 0))
        ) {
          g.fillStyle = 'rgba(255,120,80,.95)';
          g.font = '600 10px ' + FONT;
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText('🔥起火點', r[0] + 4, r[1] + 18);
        } else if (
          tacNoFire(B) &&
          !B.water &&
          !B.rtf &&
          !B.out &&
          !(B.leak && B.leak.on && B.leak.f === vf && B.leak.c === x.c)
        ) {
          const sck = B.sc && B.sc.k,
            lb = sck === 'pit' ? '⬇人孔入口' : sck === 'lift' ? '🛗受困電梯' : '📍通報位置';
          g.fillStyle = 'rgba(125,179,232,.95)';
          g.font = '600 10px ' + FONT;
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText(lb, r[0] + 4, r[1] + 18);
        }
      }
      if (B.dcN && B.dcN.has(key)) {
        g.fillStyle = '#e9a13b';
        g.font = '600 10px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText('門控', r[0] + r[2] / 2, r[1] + r[3] - 4);
      }
      // 餘燼：閃爍的紅點（熱顯像可見）
      if (x.emb && x.h < 0.05) {
        for (let k = 0; k < 4; k++) {
          const a = ((x.c * 7 + k * 13) % 17) / 17,
            b2 = ((x.c * 5 + k * 11) % 13) / 13,
            pu = 0.5 + 0.5 * Math.sin(T * 6 + k * 2);
          g.fillStyle = 'rgba(255,' + ((70 + pu * 60) | 0) + ',30,' + (0.5 + 0.4 * pu).toFixed(2) + ')';
          g.beginPath();
          g.arc(r[0] + r[2] * (0.2 + 0.6 * a), r[1] + r[3] * (0.25 + 0.55 * b2), 2.5 + pu * 1.5, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(255,140,60,.85)';
        g.font = '600 10px ' + FONT;
        g.textAlign = 'right';
        g.textBaseline = 'bottom';
        g.fillText('餘燼', r[0] + r[2] - 4, r[1] + r[3] - 4);
      }
      // 垂直排煙：頂樓房間天花板開孔
      if (x.vv) {
        g.fillStyle = 'rgba(7,8,10,.8)';
        g.fillRect(r[0] + r[2] * 0.4, r[1] + r[3] * 0.4, r[2] * 0.2, r[3] * 0.2);
        for (let k = 0; k < 3; k++) {
          const ph = (T * 0.7 + k / 3) % 1;
          g.fillStyle = 'rgba(140,142,148,' + ((1 - ph) * 0.5).toFixed(2) + ')';
          g.beginPath();
          g.arc(r[0] + r[2] / 2, r[1] + r[3] / 2 - ph * r[3] * 0.3, 4 + ph * 8, 0, TAU);
          g.fill();
        }
      }
      // 負壓排煙：窗口掛排風機，把煙往外抽
      if (B.npvS && B.npvS.has(key) && B.L.N[x.c].wins) {
        const w = tacWinPt(G, x.c, B.L.N[x.c].wins[0]),
          dv = TAC_SDV[B.L.N[x.c].wins[0]];
        tacFanDraw(g, w[0] - dv[0] * 6, w[1] - dv[1] * 6, 6.5, Math.atan2(dv[1], dv[0]), T, 'npv');
      }
    }
  }
  // 對外窗（各方向）與鐵窗標記（突出式鐵籠／一般平面鐵窗／已剪除）
  for (const n of L.N) {
    if (!n.wins || vf < B.bf || B.out) continue;
    const x = tacCel(B, vf, n.c);
    for (const w of n.wins) {
      const p = tacWinPt(G, n.c, w),
        hz = w === 'n' || w === 's',
        ww = (hz ? G.r(n.c)[2] : G.r(n.c)[3]) * 0.4,
        dv = TAC_SDV[w];
      const rx = hz ? p[0] - ww / 2 : p[0] - 3,
        ry = hz ? p[1] - 3 : p[1] - ww / 2,
        rw = hz ? ww : 6,
        rh = hz ? 6 : ww;
      TAC.hits.push({ t: 'cell', f: vf, c: n.c, x: rx - 4, y: ry - 4, w: rw + 8, h: rh + 8 });
      if (x.v) {
        g.fillStyle = '#07080a';
        g.fillRect(rx, ry, rw, rh);
        // 有正壓送風時，出風口的煙被推出：流速更快、噴得更遠、煙柱更集中
        const pushed = !!B.ppv,
          nP = pushed ? 5 : 3,
          rng2 = pushed ? 52 : 30;
        if (x.s > 0.05 || x.h > 0.2)
          for (let k = 0; k < nP; k++) {
            const ph = (T * (pushed ? 1.5 : 0.6) + k / nP) % 1;
            g.fillStyle =
              x.h > 0.5 && k === 0
                ? 'rgba(255,120,40,' + (0.6 * (1 - ph)).toFixed(2) + ')'
                : 'rgba(120,122,128,' + ((x.s * 0.6 + 0.1) * (1 - ph)).toFixed(3) + ')';
            g.beginPath();
            const spr = pushed ? 0.12 : 0.3;
            g.arc(
              p[0] + dv[0] * ph * rng2 + (hz ? ((k % 3) - 1) * ww * spr : 0),
              p[1] + dv[1] * ph * rng2 + (hz ? 0 : ((k % 3) - 1) * ww * spr),
              (pushed ? 3 : 4) + ph * (pushed ? 11 : 9),
              0,
              TAU,
            );
            g.fill();
          }
      } else {
        g.fillStyle = x.h > 0.3 ? 'rgba(255,160,70,.9)' : '#5d86a8';
        g.fillRect(rx, ry, rw, rh);
      }
      // 鐵窗繪製
      const bar = typeof tacWinBar === 'function' ? tacWinBar(B, vf, n.c, w) : null;
      if (bar && bar.type === 'protruding') {
        // 突出式外推鐵籠（禁止架梯）
        const dOut = 9;
        g.strokeStyle = '#e2564f';
        g.lineWidth = 1.6;
        const cx0 = hz ? p[0] - ww * 0.55 : p[0],
          cy0 = hz ? p[1] : p[1] - ww * 0.55,
          cw = hz ? ww * 1.1 : dOut * dv[0],
          ch = hz ? dOut * dv[1] : ww * 1.1;
        g.strokeRect(Math.min(cx0, cx0 + cw), Math.min(cy0, cy0 + ch), Math.abs(cw), Math.abs(ch));
        g.strokeStyle = 'rgba(245,158,11,.7)';
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 1; k <= 3; k++) {
          if (hz) {
            const xx = p[0] - ww * 0.55 + (ww * 1.1 * k) / 4;
            g.moveTo(xx, p[1]);
            g.lineTo(xx, p[1] + dOut * dv[1]);
          } else {
            const yy = p[1] - ww * 0.55 + (ww * 1.1 * k) / 4;
            g.moveTo(p[0], yy);
            g.lineTo(p[0] + dOut * dv[0], yy);
          }
        }
        g.stroke();
        g.fillStyle = '#ff8a6a';
        g.font = '600 8.5px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('鐵籠', p[0] + dv[0] * 15, p[1] + dv[1] * 13);
      } else if (bar && bar.type === 'flat' && !bar.cut) {
        // 一般平面鐵窗（可架梯但須剪除才能入室）
        g.strokeStyle = '#cbd5e1';
        g.lineWidth = 1.4;
        g.beginPath();
        for (let k = 1; k <= 4; k++) {
          if (hz) {
            const xx = rx + (rw * k) / 5;
            g.moveTo(xx, ry - 1);
            g.lineTo(xx, ry + rh + 1);
          } else {
            const yy = ry + (rh * k) / 5;
            g.moveTo(rx - 1, yy);
            g.lineTo(rx + rw + 1, yy);
          }
        }
        g.stroke();
        g.strokeStyle = '#64748b';
        g.lineWidth = 1;
        g.strokeRect(rx - 1, ry - 1, rw + 2, rh + 2);
      } else if (bar && bar.type === 'flat' && bar.cut) {
        // 已剪除的鐵窗殘端
        g.strokeStyle = '#5dcaa5';
        g.lineWidth = 1.8;
        g.beginPath();
        if (hz) {
          g.moveTo(rx, p[1]);
          g.lineTo(rx + 4, p[1]);
          g.moveTo(rx + rw - 4, p[1]);
          g.lineTo(rx + rw, p[1]);
        } else {
          g.moveTo(p[0], ry);
          g.lineTo(p[0], ry + 4);
          g.moveTo(p[0], ry + rh - 4);
          g.lineTo(p[0], ry + rh);
        }
        g.stroke();
      }
    }
  }
  // 未起火樓層自行移動民眾（嚴格遵守迷霧規則：僅臨窗呼救或搜索／進房後顯示）
  for (const cv of B.civs || []) {
    if (cv.f !== vf || cv.state === 'rescued' || cv.state === 'dead' || (!cv.revealed && !cv.atWin)) continue;
    const n2 = L.N[cv.c];
    if (!n2) continue;
    if (cv.atWin && n2.wins && n2.wins.length) {
      const ws = cv.winSide || n2.wins[0],
        wp = tacWinPt(G, cv.c, ws),
        dv = TAC_SDV[ws];
      const px = wp[0] - dv[0] * 9,
        py = wp[1] - dv[1] * 9,
        ang = Math.atan2(dv[1], dv[0]);
      tacVicDraw(g, px, py, tacPR(t), ang, { pose: 'stand', wave: 1, coat: '#38bdf8', seed: cv.c + 1, T });
      const wv = Math.sin(T * 10) * 4;
      g.strokeStyle = '#fde047';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(px + dv[0] * 4, py + dv[1] * 4);
      g.lineTo(px + dv[0] * 12 + (dv[1] ? wv : 0), py + dv[1] * 12 + (dv[0] ? wv : 0));
      g.stroke();
      if ((T * 2.5) % 1 < 0.75) {
        g.fillStyle = '#fbbf24';
        g.font = '600 9.5px ' + FONT;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('👋臨窗呼救', wp[0] + dv[0] * 24, wp[1] + dv[1] * 16);
      }
    } else {
      const ct = G.ctr(cv.c);
      tacVicDraw(g, ct[0] + t * 0.12, ct[1] + t * 0.1, tacPR(t), 0, {
        pose: 'crouch',
        coat: '#38bdf8',
        seed: cv.c + 2,
        T,
      });
      g.fillStyle = '#7dd3fc';
      g.font = '600 9.5px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('關門待救', ct[0] + t * 0.12, ct[1] + t * 0.1 - 8);
    }
  }
  // 已架設之雙節梯與雲梯固定出入口（各非機器人小組皆可進出）
  for (const l of B.ladders || []) {
    if (vf > l.f || vf < B.bf) continue;
    const wp = tacWinPt(G, l.c, l.side),
      dv = TAC_SDV[l.side],
      isTgt = vf === l.f,
      len = l.kind === 'aerial' ? 40 : 26;
    const ex = wp[0] + dv[0] * len,
      ey = wp[1] + dv[1] * len,
      nx = -dv[1] * 4.2,
      ny = dv[0] * 4.2,
      hz = l.side === 'n' || l.side === 's';
    g.save();
    g.globalAlpha = isTgt ? 1 : 0.42;
    g.strokeStyle = l.kind === 'aerial' ? '#facc15' : '#e2e8f0';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(wp[0] + nx, wp[1] + ny);
    g.lineTo(ex + nx, ey + ny);
    g.moveTo(wp[0] - nx, wp[1] - ny);
    g.lineTo(ex - nx, ey - ny);
    for (let k = 5; k < len; k += 6) {
      const u = k / len;
      g.moveTo(wp[0] + dv[0] * len * u + nx, wp[1] + dv[1] * len * u + ny);
      g.lineTo(wp[0] + dv[0] * len * u - nx, wp[1] + dv[1] * len * u - ny);
    }
    g.stroke();
    if (isTgt) {
      const bar = typeof tacWinBar === 'function' ? tacWinBar(B, l.f, l.c, l.side) : null,
        blocked = !l.ready || (bar && bar.type === 'flat' && !bar.cut);
      if (!blocked) {
        // 固定出入口標示條（翠綠色門檻，一眼識別為全隊可進出的固定出入口）
        g.fillStyle = '#5dcaa5';
        if (hz) g.fillRect(wp[0] - t * 0.16, wp[1] - 3, t * 0.32, 6);
        else g.fillRect(wp[0] - 3, wp[1] - t * 0.16, 6, t * 0.32);
      }
      const tag = blocked ? '✂️自動剪鐵窗' : l.kind === 'aerial' ? '🪜雲梯出入口' : '🪜雙節梯出入口';
      g.font = '600 9px ' + FONT;
      const tw3 = g.measureText(tag).width + 8,
        mx = ex + dv[0] * 12,
        my = ey + dv[1] * 10;
      g.fillStyle = 'rgba(15,18,22,.88)';
      scRR(g, mx - tw3 / 2, my - 6.5, tw3, 13, 3);
      g.fill();
      g.fillStyle = blocked ? '#f59e0b' : '#5dcaa5';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(tag, mx, my);
    }
    g.restore();
  }
}

function tacDrawFloor(g, inc, B, G, L, vf, t, T) {
  const burnt = (x) => x.ty !== 'stair' && (x.fu < 0.05 || (x.char || 0) >= 0.82);
  tacDrawFloorCells(g, inc, B, G, L, vf, t, T, burnt);
  tacDrawFloorWalls(g, B, G, L, vf, t, burnt);
  tacDrawFloorMarks(g, B, G, L, vf, t, T);
  tacDrawStations(g, inc, B, G, T);
}
// 鑑識人員俯視：白色連身防護衣＋藍色口罩，蹲姿面向遺體，相機閃光燈間歇閃爍
function tacForensic(g, x, y, r, t) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.PI / 2);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(0.8, 1.2, r * 0.95, r * 0.8, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.ellipse(0, 0, r * 0.85, r * 0.95, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 0.7;
  g.stroke();
  g.fillStyle = '#e2e8f0';
  g.beginPath();
  g.arc(r * 0.15, 0, r * 0.5, 0, TAU);
  g.fill();
  g.fillStyle = '#7dd3fc';
  g.fillRect(r * 0.45, -r * 0.22, r * 0.18, r * 0.44);
  g.fillStyle = '#111827';
  g.fillRect(r * 0.75, -r * 0.2, r * 0.32, r * 0.4);
  if (t % 3.4 < 0.12) {
    const gl = g.createRadialGradient(r * 1.1, 0, 0, r * 1.1, 0, r * 3);
    gl.addColorStop(0, 'rgba(255,255,255,.75)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl;
    g.beginPath();
    g.arc(r * 1.1, 0, r * 3, 0, TAU);
    g.fill();
  }
  g.restore();
}
