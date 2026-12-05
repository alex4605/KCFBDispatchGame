// 戰術指揮：分區指揮（大型現場切成多個戰術板）
// 例：列車出軌分「前段車廂（第 1～5 節）」「後段車廂（第 6～10 節）」；複合式恐怖攻擊分「襲擊區」「爆炸區」「毒化區」（tac-terror.js）。每個分區是一個完整的戰術板（inc.tacS），
// inc.tac 永遠指向玩家目前檢視的分區；模擬時輪流把 inc.tac 換成各分區跑一次 tacIncident0。
// 車輛以 u.tsec 編入分區（到場時自動依需求分配），onScene(inc) 在處理某分區時只回傳該分區的車；
// 小組可「轉移分區」（徒步，數十秒後到位）；玩家沒在看的分區由戰術 AI 代理；全部分區完成才結案。
'use strict';
let tacSecCur = -1;
const TAC_SECMV = 25; // 轉移分區步行時間（遊戲秒）
// 目前要過濾的分區：模擬或建板時由 tacSecCur 指定；戰術畫面互動（非模擬步進）時為玩家正在看的分區
function tacSecOf(inc) {
  if (tacSecCur >= 0) return tacSecCur;
  if (!simStepping && typeof TAC !== 'undefined' && TAC.open && TAC.id === inc.id && inc.tac && inc.tac.sec)
    return inc.tac.sec.i;
  return -1;
}
// 分區定義：回傳 [{n 名稱, sh 短名, T 覆寫該分區的情境參數}]
function tacSecDefs(inc, T) {
  if (T.secs === 'rail') {
    const nc = 8 + tacRint(0, 2),
      h = Math.ceil(nc / 2),
      dr = [];
    for (let i = 0; i < nc; i++) dr.push(rng() < 0.45);
    const seg = (a, b) => {
      const d = dr.slice(a - 1, b);
      if (!d.some(Boolean)) d[Math.floor(rng() * d.length)] = true;
      return d;
    };
    inc.pm.cars = nc;
    return [
      { n: '前段車廂（第 1～' + h + ' 節）', sh: '前段', T: { secCars: [1, h], secDr: seg(1, h) } },
      {
        n: '後段車廂（第 ' + (h + 1) + '～' + nc + ' 節）',
        sh: '後段',
        T: { secCars: [h + 1, nc], secDr: seg(h + 1, nc) },
      },
    ];
  }
  if (T.secs === 'terror' && typeof tacTerrorSecDefs === 'function') return tacTerrorSecDefs(inc);
  return [{ n: '現場', sh: '現場', T: {} }];
}
// 分區內尚待處置的人數（受困、隱藏、待後送、搬運中）
function tacSecLeft(B) {
  let n = B.roofV || 0;
  for (const x of B.cells) n += x.vic + x.hid;
  for (const q of B.sq) n += q.carry + (q.bCarry ? q.bCarry.length : 0);
  return n + B.pts.length + (B.tri ? B.tri.walk.length : 0);
}
// 在場的車（不經分區過濾）
const tacSecRaw = (inc) => (S.ix && S.ix.m.get(inc.id)) || [];
// 新到場（或轉移後無分區）的車：依需求編入分區；救護車優先去待後送最多的分區
function tacSecAssign(inc, init, nInit) {
  const Bs = inc.tacS,
    n = nInit || Bs.length;
  let rr = 0;
  for (const u of tacSecRaw(inc)) {
    if (u.st !== 'work' || u.tsec !== undefined) continue;
    if (init || !Bs.length) {
      u.tsec = rr++ % n;
      continue;
    }
    // 化災車（A／B 級防護衣）優先編入有化學洩漏的分區
    if (typeof TAC_PPEK !== 'undefined' && TAC_PPEK[u.code]) {
      const hz = Bs.find((B) => !B.done && B.chem);
      if (hz) {
        u.tsec = hz.sec.i;
        continue;
      }
    }
    const amb = u.code === '91' || u.code === '95';
    let best = -1,
      bv = -1;
    for (const B of Bs) {
      if (B.done) continue;
      const sqN = B.sq.filter((q) => !q.vol && !q.epa && !q.sdb).length,
        need = amb ? B.pts.length * 2 + tacSecLeft(B) : tacSecLeft(B) + 1;
      const v = need / (1 + sqN);
      if (v > bv) {
        bv = v;
        best = B.sec.i;
      }
    }
    u.tsec = best >= 0 ? best : 0;
  }
}
// 完成的分區：人車自動轉往仍在作業的分區（最需要的那一區）
function tacSecAutoMove(inc) {
  const open = inc.tacS.filter((B) => !B.done);
  if (!open.length) return;
  for (const B of inc.tacS) {
    if (!B.done || B.secMoved) continue;
    B.secMoved = 1;
    const to = open.slice().sort((a, b) => tacSecLeft(b) - tacSecLeft(a))[0];
    let n = 0;
    for (const u of tacSecRaw(inc))
      if (u.tsec === B.sec.i && u.st === 'work') {
        u.tsec = to.sec.i;
        u.tsecT = S.t + TAC_SECMV;
        n++;
      }
    if (n) radio(inc, '受理', '【' + B.sec.sh + '】分區任務完成，' + n + ' 個單位轉往【' + to.sec.sh + '】支援。');
  }
}
// 建立分區：已到場的車先平均編入，再逐一建板
function tacSecInit(inc, T) {
  const defs = tacSecDefs(inc, T);
  inc.tacS = [];
  inc.tacA = 0;
  tacSecAssign(inc, true, defs.length);
  for (let i = 0; i < defs.length; i++) {
    tacSecCur = i;
    try {
      const B = tacBuild(inc, Object.assign({}, T, defs[i].T));
      B.sec = { i, n: defs[i].n, sh: defs[i].sh };
      inc.tacS.push(B);
    } finally {
      tacSecCur = -1;
    }
  }
  const hz = inc.tacS.find((B) => B.chem);
  if (hz && typeof TAC_PPEK !== 'undefined')
    for (const u of tacSecRaw(inc)) if (u.st === 'work' && TAC_PPEK[u.code]) u.tsec = hz.sec.i;
  for (const B of inc.tacS) {
    tacSecCur = B.sec.i;
    inc.tac = B;
    try {
      tacSync(inc);
    } finally {
      tacSecCur = -1;
    }
  }
  inc.tac = inc.tacS[0];
  const tot = inc.tacS.reduce((a, B) => a + B.vtot, 0),
    pin = inc.tacS.reduce((a, B) => a + B.cells.reduce((b, x) => b + (x.pin || 0), 0), 0);
  radio(
    inc,
    '受理',
    '指揮中心接管現場戰術指揮（分區指揮）：' +
      (T.secs === 'terror'
        ? '複合式恐怖攻擊，啟動國安層級應變（警力最多 12 組，國防部支援陸戰隊特勤隊），'
        : inc.pm.cars
          ? '列車 ' + inc.pm.cars + ' 節車廂出軌，'
          : '') +
      '傷患約 ' +
      tot +
      ' 名、' +
      pin +
      ' 名被夾住。現場分為' +
      inc.tacS.map((B) => '【' + B.sec.n + '】').join('、') +
      '，各設分區指揮官；在戰術畫面上方切換分區，小組可「轉移分區」互相支援，沒在看的分區由 AI 分區指揮官代理。',
  );
  for (const B of inc.tacS) radio(inc, '受理', '【' + B.sec.sh + '】' + ((B.sc && B.sc.brief) || ''));
}
// 每幀：分區分配、完成分區人車轉移、逐區模擬，最後彙整進度與結案
function tacSecStep(inc, dt, first, flow) {
  tacSecAssign(inc, false);
  tacSecAutoMove(inc);
  const A = inc.tac;
  let lines = 0;
  for (const B of inc.tacS) {
    tacSecCur = B.sec.i;
    inc.tac = B;
    try {
      let f1 = null;
      for (const u of onScene(inc))
        if (onDuty(u)) {
          f1 = u;
          break;
        }
      tacIncident0(inc, dt, f1 || first, flow);
      lines += B.nLines || 0;
    } finally {
      tacSecCur = -1;
    }
  }
  inc.tac = A;
  inc.lines = Math.max(1, lines);
  const n = inc.tacS.length,
    done = inc.tacS.every((B) => B.done);
  const p = inc.tacS.reduce((a, B) => a + (B.done ? 1 : Math.min(0.96, B.p)), 0) / n;
  const w = inc.dur * (done ? 1 : Math.min(0.96, p));
  if (w > inc.work) inc.work = w;
  const np = Math.min(inc.phs.length - 1, Math.floor((inc.work / inc.dur) * inc.phs.length));
  if (np > inc.ph) {
    inc.ph = np;
    radio(inc, first ? first.cs : '現場', '進入「' + inc.phs[np] + '」階段。');
  }
  if (done && !inc.secDone) {
    inc.secDone = 1;
    const r = (k) => inc.tacS.reduce((a, B) => a + (B[k] || 0), 0);
    radio(
      inc,
      '受理',
      '全部分區任務完成：救出 ' +
        r('resc') +
        ' 名、送醫 ' +
        r('tx') +
        ' 名' +
        (r('lost') ? '、罹難 ' + r('lost') + ' 名' : '') +
        '。',
    );
  }
  if (!done) inc.left -= dt * (first ? 0.22 : 1);
}
// 切換檢視的分區
function tacSecSwitch(inc, i) {
  const B = inc.tacS && inc.tacS[i];
  if (!B || inc.tacA === i) return;
  inc.tacA = i;
  inc.tac = B;
  B.played = 1;
  TAC.B = B;
  TAC.vf = 0;
  TAC.sq = null;
  TAC.ms = [];
  TAC.ord = null;
  TAC.guideTgt = null;
  TAC.pin = null;
  TAC.hov = null;
  tTopH = tWarnH = tSideH = tBotH = '';
}
// 轉移分區：選取的小組徒步轉往另一分區（搬運傷患中、義消、外部機關不能轉）
function tacSecMove(inc, B, j) {
  const T = inc.tacS && inc.tacS[j];
  if (!T || T === B) return;
  const ids = TAC.ms.length ? TAC.ms : TAC.sq != null ? [TAC.sq] : [];
  let n = 0,
    why = '';
  for (const id of ids) {
    const q = B.sq.find((x) => x.u === id);
    if (!q) continue;
    if (q.vol || q.epa || q.sdb || q.tri) {
      why = q.cs + ' 不能轉移分區';
      continue;
    }
    if (q.carry || (q.bCarry && q.bCarry.length)) {
      why = q.cs + ' 正在搬運傷患，送到傷患集結處後才能轉移';
      continue;
    }
    const u = S.units.find((x) => x.id === q.u);
    if (!u) continue;
    u.tsec = j;
    u.tsecT = S.t + TAC_SECMV;
    n++;
    radio(
      inc,
      u.cs,
      '收到，由【' +
        B.sec.sh +
        '】徒步轉往【' +
        T.sec.sh +
        '】支援，約 ' +
        Math.round((TAC_SECMV * TAC_RT) / 60) +
        ' 分鐘到位。',
    );
  }
  if (why) msg = why;
  if (n) {
    TAC.sq = null;
    TAC.ms = [];
    TAC.ord = null;
  }
}
// 戰術畫面頂部：分區頁籤（剩餘傷患、小組數、MAYDAY、完成）
function tacSecTabsHTML(inc) {
  if (!inc.tacS) return '';
  return (
    '<span class="tsecs">' +
    inc.tacS
      .map((B, i) => {
        const left = tacSecLeft(B),
          mv = tacSecRaw(inc).filter((u) => u.tsec === i && u.tsecT > S.t).length;
        return (
          '<button data-tsec="' +
          i +
          '" class="' +
          (i === inc.tacA ? 'on' : '') +
          (B.done ? ' done' : '') +
          (B.mayday ? ' alert' : '') +
          '" title="' +
          esc(B.sec.n) +
          '">' +
          esc(B.sec.sh) +
          '<i>' +
          (B.done ? '✓ 完成' : '待救 ' + left + ' · ' + B.sq.length + ' 組' + (mv ? ' · +' + mv + ' 轉移中' : '')) +
          (B.mayday ? ' ⚠' : '') +
          '</i></button>'
        );
      })
      .join('') +
    '</span>'
  );
}
// 底部指令列：轉移分區
function tacSecMoveHTML(inc, B) {
  if (!inc.tacS || (!TAC.ms.length && TAC.sq == null)) return '';
  return (
    '<div class="tgrp">' +
    inc.tacS
      .filter((T) => T !== B)
      .map(
        (T) =>
          '<button data-tsecmv="' +
          T.sec.i +
          '" title="選取的小組徒步轉往' +
          esc(T.sec.n) +
          '（約 ' +
          Math.round((TAC_SECMV * TAC_RT) / 60) +
          ' 分鐘）">🚶 轉移到' +
          esc(T.sec.sh) +
          '</button>',
      )
      .join('') +
    '</div>'
  );
}
// 戰略地圖：分區指揮案件佔多格（沿道路的現場範圍）
function tacSecFoot(inc) {
  const out = [[inc.x, inc.y]],
    seen = new Set([K(inc.x, inc.y)]);
  let cur = [inc.x, inc.y];
  for (let i = 0; i < 3; i++) {
    let nx = null;
    for (const [dx, dy] of DIR) {
      const x = cur[0] + dx,
        y = cur[1] + dy;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const k = K(x, y);
      if (seen.has(k) || !RD[k]) continue;
      nx = [x, y];
      break;
    }
    if (!nx) break;
    seen.add(K(nx[0], nx[1]));
    out.push(nx);
    cur = nx;
  }
  return out;
}
function tacSecDrawMap(ctx, c) {
  for (const inc of S.inc) {
    if (!inc.foot) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(226,75,74,.85)';
    ctx.setLineDash([5, 3]);
    ctx.lineWidth = Math.max(1.5, c * 0.08);
    for (const p of inc.foot) ctx.strokeRect(p[0] * c + 1, p[1] * c + 1, c - 2, c - 2);
    ctx.restore();
  }
}
