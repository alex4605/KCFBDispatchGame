// 派遣：編組比對、水源、出動、停車、到場
'use strict';
function spawnDuty() {
  const t = pick(DUTY),
    cand = [];
  for (let x = OX + 2; x < OX + CITY - 2; x++)
    for (let y = OY + 2; y < OY + CITY - 2; y++) {
      const k = K(x, y);
      if (!RD[k] && !TR[k] && (cls(x + 1, y) || cls(x, y + 1))) cand.push([x, y]);
    }
  if (!cand.length) return;
  const c = pick(cand),
    a = nbRoad(c[0], c[1]);
  if (!a) return;
  S.duties.push({
    id: uid++,
    n: t.n,
    code: t.c,
    dur: t.d,
    rep: t.rep || 2,
    sc: t.sc || 50,
    ev: t.ev || null,
    x: c[0],
    y: c[1],
    ax: a[0],
    ay: a[1],
    left: 75,
    unit: null,
    run: 0,
    addr: pick(RDN) + '路',
  });
}
function match(g, u) {
  // 特搜醫療組支援 USAR 與大傷（MCI）編組（具大傷包與醫療帳篷），不擔任一般單人救護後送
  if (u.code === '99' && g.k !== 'usar' && g.k !== 'mci') return false;
  if (!g.items || !g.items.length) {
    const ok =
      g.c.indexOf(u.code) >= 0 ||
      (u.usar && g.c.indexOf('搜') >= 0) ||
      (u.code === '95' && g.c.indexOf('91') >= 0) ||
      (u.code === '機' && g.c.some((c) => c === '11' || c === '16' || c === '57' || c === '51'));
    return ok && (!g.als || u.tp);
  }
  const set = eqSet(u);
  for (const i of g.items) if (!set.has(i)) return false;
  return true;
}
const isAmbCode = (c) => c === '91' || c === '95';
const isAmb = (u) => !!(u && isAmbCode(u.code));
const isAirportInc = (inc) => {
  if (!inc) return false;
  if (inc.z === 'airport') return true;
  if (!AP) return false;
  const ix = Array.isArray(inc.x) ? inc.x[0] : inc.x,
    iy = Array.isArray(inc.x) ? inc.x[1] : inc.y;
  return ix >= AP.x0 && ix <= AP.x1 && iy >= AP.y0 && iy <= AP.y1;
};
// 港區勤務（貨櫃場、碼頭、化學品儲槽）：港務消防隊可派，且優先派遣
const isPortInc = (inc) => {
  if (!inc) return false;
  if (inc.z === 'port') return true;
  const ix = Array.isArray(inc.x) ? inc.x[0] : inc.x,
    iy = Array.isArray(inc.x) ? inc.x[1] : inc.y;
  return typeof ix === 'number' && zoneOf(ix, iy) === 'port';
};
function fill(inc, wk) {
  const r = inc.need.map(() => 0);
  let ex = 0;
  for (const u of onScene(inc)) {
    if (wk && !onDuty(u)) continue;
    let put = 0;
    for (let i = 0; i < inc.need.length; i++)
      if (r[i] < inc.need[i].n && match(inc.need[i], u)) {
        const isE =
          inc.need[i].k === 'ems' ||
          (inc.need[i].c && (inc.need[i].c.indexOf('91') >= 0 || inc.need[i].c.indexOf('95') >= 0));
        const step = u.code === '95' && isE ? Math.min(3, inc.need[i].n - r[i]) : 1;
        r[i] += step;
        put = 1;
      }
    if (!put) ex++;
  }
  r.extra = ex;
  return r;
}
function recLines(inc) {
  const d = KIND[inc.k];
  return d.fire ? Math.max(1, Math.min(6, Math.round((inc.pm.area || 60) / 90) + 1)) : 2;
}
function pumpsOn(inc) {
  let n = 0;
  for (const u of onScene(inc)) if (u.st === 'work' && CODE[u.code].cap) n++;
  return n;
}
function effLines(inc) {
  return Math.max(0, Math.min(inc.lines || 0, pumpsOn(inc) * 2));
}
// 水源角色：佔水車（含中繼）與攻擊車；面板與現場畫面共用。pumps 為在場作業中的幫浦車（不含水庫車）
function waterRoles(inc, pumps) {
  // 攻擊線由離火點最近的幫浦車負責
  const near = (l) =>
    l.slice().sort((a, b) => Math.hypot(a.x - inc.x, a.y - inc.y) - Math.hypot(b.x - inc.x, b.y - inc.y));
  if (inc.tender || inc.shuttle) return { sup: [], atk: near(pumps) };
  const n = 1 + inc.relay;
  return { sup: pumps.slice(0, n), atk: near(pumps.length > n ? pumps.slice(n) : pumps) };
}
// 循環送水時水庫車的水只經移動式水槽供應，不算在現場車上水箱
const tkU = (inc, u) => u.st === 'work' && CODE[u.code].cap && !(u.code === '61' && inc.tender && !inc.shuttle);
function tankPool(inc) {
  let a = 0,
    b = 0;
  for (const u of onScene(inc))
    if (tkU(inc, u)) {
      a += u.tank;
      b += CODE[u.code].cap;
    }
  return [a, b];
}
function drawWater(inc, L) {
  let [pool] = tankPool(inc);
  if (pool <= 0) return 0;
  const take = Math.min(L, pool),
    r = take / pool;
  for (const u of onScene(inc)) if (tkU(inc, u)) u.tank = Math.max(0, u.tank - u.tank * r);
  return take;
}
function fillTanks(inc, L) {
  for (const u of onScene(inc)) {
    if (!tkU(inc, u)) continue;
    const cap = CODE[u.code].cap;
    const room = cap - u.tank;
    if (room <= 0) continue;
    const add = Math.min(room, L);
    u.tank += add;
    L -= add;
    if (L <= 0) break;
  }
}
function refillRun(u, inc) {
  let best = null,
    bd = 1e9;
  for (const h of S.hyd) {
    const d = Math.abs(h[0] - u.x) + Math.abs(h[1] - u.y);
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  if (!best) return false;
  const p = chase(field(best[0], best[1], modeOf(u.code)), u);
  if (!p) return false;
  unpark(u);
  u.path = p;
  orientUnitToPath(u, p);
  u.st = 'fill';
  u.back = inc.id;
  u.dmpM = 0;
  u.dump = 0;
  if (u.code === '61') u.rtn = 1;
  radio(
    inc,
    u.cs,
    u.code === '61' && tenderOn(inc)
      ? '卸水完畢，空車回最近消防栓補水（每趟約 ' + fmt(tenderCycle(inc)) + '）。'
      : '水箱見底，返回最近水源補水，來回約需一段時間。',
  );
  return true;
}
// 運水接力（無消防栓且水庫車進不去）：現場水量低於一半、且沒有車在補水途中時，
// 派水最少的一輛把剩水倒給其他車後去補水；只剩一輛時等水箱見底才走
function shuttleRun(inc) {
  const ps = onScene(inc).filter((u) => u.st === 'work' && CODE[u.code].cap && !u.back);
  if (!ps.length) return;
  const away = S.units.filter((u) => u.back === inc.id).length;
  const [pool, cap] = tankPool(inc);
  if (ps.length >= 2) {
    const maxAway = pool < cap * 0.25 && ps.length >= 4 ? Math.min(3, Math.floor(ps.length / 2)) : 1;
    if (away >= maxAway || pool > cap * 0.5) return;
    const u = ps.reduce((a, b) => (b.tank < a.tank ? b : a));
    let left = u.tank;
    for (const v of ps) {
      if (v === u || left <= 0) continue;
      const add = Math.min(CODE[v.code].cap - v.tank, left);
      v.tank += add;
      left -= add;
    }
    u.tank = left;
    refillRun(u, inc);
  } else if (ps[0].tank <= 60) refillRun(ps[0], inc);
}
function hydShare(inc) {
  if (!inc.hy || inc.draft) return 1;
  let n = 1;
  for (const o of S.inc) if (o !== inc && o.hy && o.hy[0] === inc.hy[0] && o.hy[1] === inc.hy[1] && o.hooked) n++;
  return 1 / n;
}
// 供水管線的壓損：消防栓距離越遠損失越多（中繼車分段加壓，損失按段數分攤）；吸水有吸程損失
function srcLoss(inc) {
  if (inc.tender) return 1;
  if (inc.draft) return 0.92;
  return Math.max(0.55, 1 - ((inc.hd || 0) * 0.018) / (1 + (inc.relay || 0)));
}
// 每條攻擊線的瞄子壓力（kgf/cm²）與影響原因（面板顯示）：[壓力, [原因…]]
/** 水線出水壓力與原因 @returns {[number,string[]]} */
function lineInfo(inc, noz) {
  const base = noz === '2.5 吋' ? 5 : 7,
    why = [];
  let f = 1;
  if (!waterOK(inc)) return [0, ['水源見底，射水中斷']];
  if (!inc.hooked && !inc.shuttle) why.push(inc.hook > 0 ? '佔水中，暫用車上水箱' : '尚未佔水，只用車上水箱');
  else if (inc.shuttle) why.push('幫浦車往返運水，只用車上水箱');
  else if (tenderOn(inc)) {
    const T = inc.dk;
    why.push('水庫車循環送水' + (T && T.on ? '（水槽 ' + Math.round(T.v / 100) / 10 + ' 噸）' : '（水槽架設中）'));
  } else if (inc.draft) {
    f *= 0.92;
    why.push('由' + inc.drN + '吸水，吸程損失 −8%');
  } else {
    const l = srcLoss(inc);
    if (l < 0.98) {
      f *= l;
      why.push(
        '供水管線 ' +
          inc.hd +
          ' 格 −' +
          Math.round((1 - l) * 100) +
          '%' +
          (inc.relay ? '（' + inc.relay + ' 輛中繼分段加壓）' : ''),
      );
    } else if (inc.relay) why.push(inc.relay + ' 輛中繼加壓');
    const sh = hydShare(inc);
    if (sh < 1) {
      f *= Math.max(0.6, sh + 0.25);
      why.push(
        '同一消防栓 ' + Math.round(1 / sh) + ' 案共用 −' + Math.round((1 - Math.max(0.6, sh + 0.25)) * 100) + '%',
      );
    }
  }
  const use = Math.max(0, effLines(inc)) * LPS,
    inflow = inflowOf(inc);
  if (inc.hooked && inflow < use) {
    const tp = tankPool(inc);
    why.push(
      '供水 ' +
        inflow +
        ' < 用水 ' +
        use +
        ' L/s，水箱補差（剩 ' +
        (tp[1] ? Math.round((tp[0] / tp[1]) * 100) : 0) +
        '%）',
    );
  }
  if (inc.dry) {
    f *= 0.4;
    why.push('水量不足，間歇射水');
  }
  return [Math.round(base * f * 10) / 10, why.length ? why : ['正常']];
}
// 實際供水量（L/s）：模擬與面板共用同一個算式
function inflowOf(inc) {
  if (!inc.hooked) return 0;
  if (tenderOn(inc)) return Math.round(tenderRate(inc)); // 循環送水：依水庫車數量與往返時間
  let tend = 0;
  for (const u of onScene(inc)) if (u.st === 'work' && u.code === '61') tend++;
  const share = inc.tender ? 1 : hydShare(inc),
    loss = srcLoss(inc);
  return Math.round((inc.hin || INFLOW) * share * loss + Math.min(300, tend * 150));
}
function waterOK(inc) {
  if (!KIND[inc.k].w) return true;
  if (inc.hooked) return true;
  let tk = 0;
  for (const u of onScene(inc)) if (tkU(inc, u)) tk += u.tank;
  if (inc.dk && inc.dk.on) tk += inc.dk.v;
  return tk > 60;
}

function pmText(inc) {
  const d = KIND[inc.k],
    p = inc.pm;
  if (d.fire)
    return [
      ['火警分級', ['', '一級', '二級', '三級', '四級'][p.lvl] + '火警'],
      ['火載量', p.load],
      ['燃燒面積', p.area + ' ㎡'],
      ['受困人數', p.trap + ' 人'],
      ['結構穩定度', p.stab],
    ];
  if (d.med)
    return [
      ['救護等級', p.als ? 'ALS' : 'BLS'],
      ['處置', p.als ? '須 EMT-P 隨車' : '基本救護即可'],
    ];
  if (p.trap !== undefined) return [['受困人數', p.trap + ' 人']];
  return [];
}
function reveal(inc, u) {
  if (typeof sdayReveal === 'function' && sdayReveal(inc, u)) return;
  if (inc.pm.fake) {
    inc.rev = 1;
    radio(inc, u.cs, '到達現場，當事人表示手錶掉落誤觸，無人受傷，任務取消。');
    return;
  }
  const d = KIND[inc.k];
  inc.rev = 1;
  if (inc.tcert && !inc.tcertR) {
    inc.tcertR = 1;
    if (!inc.tac && inc.work < inc.dur * 0.08) inc.work = Math.min(inc.dur * 0.08, inc.dur * 0.06);
    radio(
      inc,
      (inc.tcertN || '社區') + ' T-CERT',
      '我們是社區防災士，正在現場安全區進行初期輕搜救與民眾疏導；裝備與訓練有限，請消防隊接手主攻與重型搜救！',
    );
  }
  if (inc.pol === 0 && !inc.train && polNeedsAuto(inc)) callPol(inc);
  if (d.call && typeof unclearReveal === 'function' && unclearReveal(inc, u)) return;
  if (d.fake) {
    radio(
      inc,
      u.cs,
      '到達現場，患者可自行對答與行走，生命徵象正常，' +
        pick(['主訴與檢查所見不符，仍依規定戒護送醫。', '研判無立即危險，依規定送醫由急診評估。']),
    );
    return;
  }
  // 誤報謊報：到場先查證（可進入戰術指揮逐層查證），查證完才研判
  if (d.hoax) {
    inc.dur = Math.max(inc.dur, 45);
    radio(inc, u.cs, '到達現場，外觀未見明顯火光與煙霧，逐層查證中。');
    return;
  }
  // 救護案件精簡無線電：正常個案僅報「到達現場」，避免冗長敘述洗版
  if (typeof isEmsCase === 'function' && isEmsCase(inc)) {
    const isDoa = inc.k === 'doa' || inc.k === 'doacrime' || !!(inc.pm && inc.pm.dead);
    const crit = typeof isEmsCritical === 'function' && isEmsCritical(inc);
    radio(
      inc,
      u.cs,
      isDoa
        ? '到達現場，患者明顯死亡，請警方到場保全相驗。'
        : inc.pm.ohca
          ? '到達現場，確認 OHCA 無呼吸脈搏，立即接手壓胸並貼上電擊貼片！'
          : crit
            ? '到達現場，接觸危急病患。'
            : '到達現場。',
    );
    return;
  }
  radio(
    inc,
    u.cs,
    '到達現場，' +
      (d.fire
        ? '回報' +
          ['', '一級', '二級', '三級', '四級'][inc.pm.lvl] +
          '火警，火載量 ' +
          inc.pm.load +
          '、燃燒面積約 ' +
          inc.pm.area +
          ' ㎡、受困 ' +
          inc.pm.trap +
          ' 人、結構穩定度 ' +
          inc.pm.stab
        : d.med
          ? '病患' +
            (inc.pm.ohca
              ? '無呼吸心跳，立即開始急救'
              : inc.pm.als
                ? '意識不清、呼吸窘迫，需高級救護處置'
                : '意識清楚、生命徵象穩定')
          : '現場為' + (inc.nm || d.n)) +
      '，需求 ' +
      inc.need
        .slice(0, 4)
        .map((g) => g.l + ' ' + g.n)
        .join('、') +
      (inc.need.length > 4 ? ' 等 ' + inc.need.length + ' 項器材' : '') +
      '。',
  );
  if (d.fire && inc.pm.lvl < 3 && rng() < 0.3) {
    inc.pm.lvl++;
    inc.pm.area += 60;
    const add = arrNeed(inc.pm.lvl, !!d.wild, inc.pm.trap);
    inc.need = add.concat(inc.need.filter((g) => !add.some((a) => a.l === g.l)));
    inc.pay = Math.round(inc.pay * 1.35);
    inc.left = Math.min(inc.max, inc.left + 25);
    radio(
      inc,
      u.cs,
      '火勢延燒隔棟，升級為' + ['', '一級', '二級', '三級', '四級'][inc.pm.lvl] + '火警，請安民依編組增派。',
    );
  } else if (rng() < 0.2) {
    const g = pick(inc.need);
    g.n++;
    inc.pay = Math.round(inc.pay * 1.2);
    inc.left = Math.min(inc.max, inc.left + 15);
    radio(inc, u.cs, '現場狀況超出預估，請求增派' + g.l + '一組。');
  }
}
function fireEvent(inc, u) {
  const list = EV[inc.phs[inc.ph]];
  if (!list || inc.req) return;
  const ems = typeof isEmsCase === 'function' && isEmsCase(inc);
  const pool = ems ? list.filter((x) => x.t !== 'note') : list;
  if (!pool.length) return;
  const e = pickFit(pool, inc, (x) => x.s);
  if (!e) return;
  inc.req = { t: e.t, s: e.s, c: e.c, als: e.als || 0, cs: u ? u.cs : '現場' };
  inc.reqT = 22;
  radio(inc, u ? u.cs : '現場', e.s);
}
function answer(inc, yes, timeout) {
  const r = inc.req;
  if (!r) return;
  inc.req = null;
  inc.reqT = 0;
  if (r.t === 'note') {
    if (!timeout) radio(inc, CC_CALLSIGN, r.cs + '，安民收到，請持續回報。');
    return;
  }
  if (r.t === 'call') {
    if (yes) {
      inc.log.push({
        w: '民',
        s: pick([
          '我在' + inc.addr + '的後面那條巷子，你們從側門進來。',
          '不好意思，是隔壁棟，門口有一台白色機車。',
          '我在三樓，鐵門沒鎖，直接上來就好。',
        ]),
        t: S.t - inc.t0,
      });
      radio(inc, r.cs, '位置確認，續行任務。');
    } else {
      inc.left -= 14;
      radio(inc, r.cs, '自行搜索中，耗費較多時間。');
    }
    return;
  }
  // need
  if (yes) {
    const codes = ALT[r.c] || [r.c];
    let g = inc.need.find((x) => x.c.indexOf(r.c) >= 0 && !!x.als === !!r.als);
    if (g) g.n++;
    else {
      const bk = CODEQ[r.c];
      if (bk) {
        const rows = mkItems(bk, 1, r.als, (KITEM[inc.k] && KITEM[inc.k][bk]) || null);
        for (const rr2 of rows) {
          const same = inc.need.find((x) => x.item === rr2.item);
          if (same) same.n++;
          else inc.need.push(rr2);
        }
      } else {
        g = G(codes, 1, LB[r.c], r.als);
        inc.need.push(g);
      }
    }
    inc.pay = Math.round(inc.pay * 1.08);
    const u2 = nearest(inc, codes, r.als);
    const sent = u2 && send(inc, u2, isAmb(u2) ? (r.als ? 'ALS' : 'BLS') : null);
    if (!sent && !u2) msg = '無可調度的' + LB[r.c] + '，請自行指派';
    radio(
      inc,
      CC_CALLSIGN,
      sent
        ? r.cs + '，安民同意增派' + LB[r.c] + '，已下達出動。'
        : r.cs + '，安民同意增派' + LB[r.c] + '，但目前無車可派，待調度後補派。',
    );
  } else if (r.gate) {
    radio(inc, r.cs, '了解，現場先行處置，持續等待器材到場。');
  } else {
    inc.slow = Math.max(0.62, (inc.slow || 1) * 0.85);
    radio(inc, r.cs, '了解，現場以現有人力續行，進度會慢一些。');
  }
}
function suggested(inc) {
  if (!inc.rev) return [];
  const f = fill(inc, 0);
  return inc.need.filter((g, i) => f[i] < g.n);
}
function crewUp(u, mode) {
  u._eq = null;
  if (typeof hrDirty === 'function') hrDirty();
  u.volEms = 0;
  if (!isAmb(u)) {
    u.mode = null;
    u.tp = false;
    u.crew = 2;
    return true;
  }
  if (mode === 'ALS') {
    if (!u.trainee && tpFree(u.si) <= 0) {
      if (typeof civHasPhoenix === 'function' && civHasPhoenix(u.si)) {
        u.volEms = 1;
        u.mode = 'ALS';
        u.crew = u.code === '95' ? 4 : 3;
        u.tp = true;
        u.res = false;
        return true;
      }
      msg = SPOT[u.si].n + '分隊已無可派遣的高級救護技術員';
      return false;
    }
    u.mode = 'ALS';
    u.crew = u.code === '95' ? 4 : 3;
    u.tp = true;
    u.res = !u.trainee;
    return true;
  }
  if (!u.trainee && typeof civRollPhoenix === 'function' && civRollPhoenix(u.si, false)) {
    u.volEms = 1;
    u.mode = 'ALS';
    u.crew = u.code === '95' ? 4 : 3;
    u.tp = true;
    u.res = false;
    return true;
  }
  u.mode = 'BLS';
  u.crew = u.code === '95' ? 3 : 2;
  u.tp = rng() < (u.code === '95' ? 0.25 : 0.2);
  u.res = false;
  return true;
}
function crewDown(u) {
  u._eq = null;
  if (typeof hrDirty === 'function') hrDirty();
  u.mode = null;
  u.tp = false;
  u.crew = 0;
  u.res = false;
  u.volEms = 0;
}
function send(inc, u, mode) {
  if (u.lim === 'port' && !isPortInc(inc)) {
    msg = u.cs + ' 為港務消防隊，只受理港區勤務';
    return false;
  }
  const p = pathTo(u, inc);
  if (!p) {
    msg =
      u.cs +
      ' 無法進場（' +
      (isBig(u.code) ? '大型車受巷弄或山區道路限制' : isBoat(u.code) ? '無水域或道路可通達' : '無可行路線') +
      '）';
    return false;
  }
  // 人力：清醒人員立即出動；不足時喚醒勤中休息人員（停休命令期間另有返隊人員補位），再不足則無法出勤
  const hc = typeof hrCheck === 'function' ? hrCheck(u, mode === 'ALS') : { ok: true, delay: 0, tier: 0 };
  if (!hc.ok) {
    msg = (SPOT[u.si] ? SPOT[u.si].n + '分隊' : u.cs) + '人力不足，' + u.cs + ' 無法出勤（當班人員皆已出勤）';
    return false;
  }
  // 車況：備用車與停駛車不派遣；老舊車出勤前可能故障送修
  if (typeof fleetCanRun === 'function' && !fleetCanRun(u)) {
    msg = u.cs + (u.rsv === 1 ? ' 為備用車，未排入派遣' : ' 車況過差停駛中，須大修或汰換');
    return false;
  }
  if (typeof fleetBreak === 'function' && fleetBreak(u)) return false;
  if (!crewUp(u, mode)) return false;
  if (typeof fleetWear === 'function') fleetWear(u);
  u.path = p;
  orientUnitToPath(u, p);
  u.st = 'go';
  u.tsec = undefined;
  u.tsecT = 0;
  u.turn =
    u.code === '搜'
      ? Math.round(
          (26 + rng() * 18) *
            (u.vstats ? u.vstats.k9Turn || 1 : 1) *
            (typeof certNapTurn === 'function' ? certNapTurn(u) : 1),
        )
      : 5 + rng() * 4;
  u.inc = inc.id;
  u.duty = null;
  u.jam = 0;
  u.sigWait = 0;
  u.evp = 0;
  u._jamRepAt = undefined;
  u._sigStopT = 0;
  u._sigKey = undefined;
  u._sigRepAt = undefined;
  u.lead = LEADC[u.code] && rng() < 0.22;
  u.turnTier = hc.tier || 0; // 分隊出勤動畫：喚醒／召回標示
  if (hc.delay) {
    u.turn += hc.delay;
    if (hc.tier === 2)
      radio(inc, u.cs, '當班人力已全數出勤，由停休返隊人員補位，約 ' + Math.round(u.turn) + ' 秒後出動。');
  }
  if (u.code === '搜') radio(inc, u.cs, '特搜人員與搜救犬集結中，預計 ' + Math.round(u.turn) + ' 秒後出發。');
  let cnt = 0;
  for (const v of S.units) if (v.inc === inc.id) cnt++;
  u.off = cnt - 1;
  if (cnt <= 8) radioQueueDispatch(inc, u, etaTo(u, inc) + Math.round(u.turn));
  else if (cnt % 4 === 0) radio(inc, CC_CALLSIGN, '安民通報，已陸續增派，目前編組 ' + cnt + ' 車。');
  if (typeof statsOnDispatch === 'function') statsOnDispatch(u);
  return true;
}
// 限定派遣：u.lim 為 'arff'（機場消防隊）、'port'（港務消防隊，只派港區）或 'usar'（特一特二）的車，只在 opt.lim 相符、機場範圍內勤務（arff）或 USAR 需求時才派；opt.st 限定分隊
function limOK(u, codes, opt, inc) {
  if (opt && opt.st && SPOT[u.si].n !== opt.st) return false;
  if (!u.lim) return true;
  // 港務消防隊：不論編組或手動呼叫，一律只派港區勤務
  if (u.lim === 'port') return isPortInc(inc);
  if (opt && opt.lim === u.lim) return true;
  if (u.lim === 'arff' && isAirportInc(inc)) return true;
  return u.lim === 'usar' && codes.indexOf('搜') >= 0;
}
function nearest(inc, codes, als, opt) {
  const apInc = isAirportInc(inc),
    portInc = isPortInc(inc),
    mci = !!(inc && ((KIND[inc.k] && KIND[inc.k].mci) || (inc.tac && inc.tac.pts && inc.tac.pts.length >= 3)));
  let best = null,
    bd = INF,
    bAp = 2,
    bBus = 2;
  for (const u of S.units) {
    const arffSub = apInc && u.code === '機' && codes.some((c) => c === '11' || c === '16' || c === '57' || c === '51');
    if (u.st !== 'idle' || (codes.indexOf(u.code) < 0 && !arffSub && !(u.usar && codes.indexOf('搜') >= 0))) continue;
    if (!limOK(u, codes, opt, inc)) continue;
    if (als && isAmb(u) && tpFree(u.si) <= 0 && !(typeof civHasPhoenix === 'function' && civHasPhoenix(u.si))) continue;
    if (typeof fleetCanRun === 'function' && !fleetCanRun(u)) continue;
    const hc = typeof hrCheck === 'function' ? hrCheck(u, !!als) : null;
    if (hc && !hc.ok) continue;
    let e = etaTo(u, inc);
    if (e === null) continue;
    if (hc && hc.delay) e += hc.delay;
    // 機場範圍內勤務優先派遣機場消防隊車輛、港區勤務優先派遣港務消防隊；大量傷患優先派大傷巴士（95）
    const apR = (apInc && u.lim === 'arff') || (portInc && u.lim === 'port') ? 0 : 1,
      busR = mci && u.code === '95' ? 0 : 1;
    if (apR < bAp || (apR === bAp && (busR < bBus || (busR === bBus && e < bd)))) {
      bAp = apR;
      bBus = busR;
      bd = e;
      best = u;
    }
  }
  return best;
}
// 案件對應的警方任務分層：tac 高危武力／doa 明顯死亡保全／psych 行為戒護／traffic 交通疏導／cordon 外圍警戒疏導
const POL_PSY_K = {
  psych: 1,
  crisis: 1,
  suicall: 1,
  selfharm: 1,
  dv: 1,
  overdose: 1,
  drunk: 1,
  campus: 1,
  polinj: 1,
  polsta: 1,
  polesc: 1,
  polfake: 1,
};
const POL_TRAF_K = {
  rtc: 1,
  hiway: 1,
  pileup: 1,
  buscrash: 1,
  train: 1,
  derail: 1,
  transit: 1,
  sinkhole: 1,
  tanker: 1,
  truckfire: 1,
  carfire: 1,
  tunnel: 1,
  polrtc: 1,
  moto: 1,
};
const POL_CORDON_K = {
  crowd: 1,
  mci: 1,
  hazmat: 1,
  forced: 1,
  subchem: 1,
  nightmkt: 1,
  gasblast: 1,
  dustexp: 1,
  chem: 1,
  chemfire: 1,
  majorind: 1,
  deptfire: 1,
  hospfire: 1,
  skyscraper: 1,
  market: 1,
  nursing: 1,
  dorm: 1,
  airlanding: 1,
  aircraft: 1,
};
function polRoleOf(inc) {
  if (!inc) return '';
  const d = KIND[inc.k] || {};
  if (d.tac) return 'tac';
  if (inc.k === 'doa' || inc.k === 'doacrime' || inc.k === 'odor' || (inc.pm && inc.pm.dead)) return 'doa';
  if (POL_PSY_K[inc.k]) return 'psych';
  if (d.road || POL_TRAF_K[inc.k]) return 'traffic';
  if (POL_CORDON_K[inc.k] || d.pol || d.police || (d.fire && inc.pm && inc.pm.lvl >= 2)) return 'cordon';
  return '';
}
function polNeedsAuto(inc) {
  if (!inc) return false;
  const d = KIND[inc.k] || {};
  if (d.police) return false;
  if (d.pol || (inc.pm && inc.pm.dead)) return true;
  if (POL_TRAF_K[inc.k] || POL_CORDON_K[inc.k]) return true;
  if (d.fire && inc.pm && inc.pm.lvl >= 2) return true;
  return false;
}
// 轉報 110：手動按鈕與編組／首車自動轉報共用
function callPol(inc) {
  if (inc.pol !== 0) return;
  inc.pol = 1;
  inc.polT = (25 + rng() * 20) * (inc.drillPolFast ? 0.5 : 1);
  const role = polRoleOf(inc);
  const withHealth =
    inc.k === 'psych' || inc.k === 'crisis' || inc.k === 'suicall' || inc.k === 'selfharm' || inc.k === 'overdose';
  const eta = Math.ceil(inc.polT);
  radio(
    inc,
    CC_CALLSIGN,
    withHealth
      ? '安民通報，已轉報 110，警方與衛生局公衛／自殺防治人員預估 ' + eta + ' 秒同步到場。'
      : inc.k === 'dv'
        ? '安民通報，已轉報 110（家暴緊急通報），警方預估 ' + eta + ' 秒到場協助隔離施暴方。'
        : role === 'doa'
          ? '安民通報，已轉報 110（明顯死亡現場保全），警方預估 ' + eta + ' 秒到場拉設封鎖線並接手相驗程序。'
          : role === 'traffic'
            ? '安民通報，已轉報 110，轄區派出所與交通分隊預估 ' + eta + ' 秒到場協助交通疏導與車道警戒。'
            : role === 'cordon'
              ? '安民通報，已轉報 110，警方預估 ' + eta + ' 秒到場協助外圍警戒與人潮疏導。'
              : '安民通報，已轉報 110，警方預估 ' + eta + ' 秒到場。',
  );
}
// 急救先鋒（志願 CPR／AED 人員）：依人口密度決定響應機率與到場時間
function callPioneer(inc) {
  if (!inc || inc.pio !== 0) return;
  const z = inc.z,
    dense = z === 'city' || z === 'airport' || z === 'port';
  const nBon = S.cc && S.cc.nurse >= 2 && S.cc.nurseOn ? 0.15 : 0;
  const prob = Math.min(0.95, (dense ? 0.78 : z === 'forest' ? 0.18 : 0.42) + nBon);
  if (rng() < prob) {
    inc.pio = 1;
    inc.pioT = dense ? 14 + rng() * 18 : 24 + rng() * 24;
    inc.pioAed = rng() < (dense ? 0.62 : 0.35) ? 1 : 0;
    radio(
      inc,
      CC_CALLSIGN,
      '安民通報，已推播「急救先鋒」，附近有志願 CPR 人員接單前往（預估 ' +
        Math.ceil(inc.pioT) +
        ' 秒' +
        (inc.pioAed ? '，攜帶 AED' : '') +
        '）。',
    );
  } else {
    inc.pio = -1;
    radio(inc, CC_CALLSIGN, '安民通報，已推播「急救先鋒」，目前周邊暫無志願人員接單。');
  }
}
function sendPkg(inc, p) {
  let n = 0;
  for (const item of p.l) {
    const c = item[0],
      q = item[1],
      als = item[2],
      codes = ALT[c] || [c];
    for (let i = 0; i < q; i++) {
      const u = nearest(inc, codes, als, { lim: p.lim, st: p.st });
      if (!u) {
        msg = '無可用或可進場的' + LB[c] + (als ? '（含 EMT-P）' : '') + (p.st ? '（' + p.st + '）' : '');
        break;
      }
      if (send(inc, u, isAmb(u) ? (als ? 'ALS' : 'BLS') : null)) n++;
    }
  }
  if (p.pol && n) callPol(inc);
  return n;
}
const LVN = ['', '一級', '二級', '三級'];
// 累計編組：把 al+1 ~ i+1 級尚未派遣的車組合併（同車種同 ALS 需求相加）
function lvPk(i, al) {
  const m = new Map();
  for (let j = al; j <= i; j++)
    for (const it of PKG[j].l) {
      const k = it[0] + '|' + (it[2] ? 1 : 0),
        o = m.get(k);
      if (o) o[1] += it[1];
      else m.set(k, it.slice());
    }
  const b = PKG[i];
  return { g: b.g, n: b.n, cls: b.cls, l: Array.from(m.values()) };
}
// 依序派遣到第 to 級：直接按二、三級會先補派較低級別，升級則只派下一級
function sendLv(inc, to) {
  let sent = 0;
  for (let L = (inc.al | 0) + 1; L <= to; L++) {
    const n = sendPkg(inc, PKG[L - 1]);
    if (!n) break;
    inc.al = L;
    sent += n;
    radio(inc, CC_CALLSIGN, '各分隊注意，安民下達' + LVN[L] + '火警編組出動，共 ' + n + ' 車。');
  }
  return sent;
}
function incNoAutoDisp(inc) {
  return !!(inc && (inc.handed || inc.wrap > 0 || (inc.tac && (inc.tac.handed || inc.tac.done))));
}
function auto(inc) {
  if (incNoAutoDisp(inc)) return;
  // 機場範圍內的勤務：優先派遣機場消防隊（火警與救助一併呼叫機場消防編組）
  const apInc = isAirportInc(inc);
  if (apInc && !inc.arff && (/火警/.test(KIND[inc.k].cls) || inc.k === 'aircraft' || inc.k === 'airlanding')) {
    inc.arff = 1;
    const p = PKG.find((x) => x.tag === 'arff');
    if (p && sendPkg(inc, p)) {
      reindex();
      radio(inc, CC_CALLSIGN, '機場消防隊注意，安民派遣機場範圍內案件，請優先出動。');
    }
  }
  const skip = new Set();
  for (let pass = 0; pass < 14; pass++) {
    const f = fill(inc, 0);
    let idx = -1;
    for (let i = 0; i < inc.need.length; i++)
      if (!skip.has(i) && f[i] < inc.need[i].n) {
        idx = i;
        break;
      }
    if (idx < 0) break;
    // 自動派遣：機場內案件優先動用機場消防隊；USAR 需求可動用特一特二
    const g = inc.need[idx],
      u = nearest(inc, g.c, g.als, { lim: apInc ? 'arff' : g.k === 'usar' ? 'usar' : null });
    if (!u) {
      skip.add(idx);
      continue;
    }
    // 派出後要重建車輛索引，否則下一輪的 fill() 看不到剛派的車，會一直重複派
    if (!send(inc, u, isAmb(u) ? (g.als ? 'ALS' : 'BLS') : null)) {
      skip.add(idx);
      continue;
    }
    reindex();
  }
}
// 精神專科可收的個案：精神／危機／自殺意念且無生命危險（有外傷、中毒或危急徵象一律送綜合醫院急診）
const PSY_HOSP_K = new Set(['psych', 'crisis', 'suicall']);
function psyHospOk(inc) {
  if (!inc || !PSY_HOSP_K.has(inc.k)) return false;
  const pm = inc.pm || {};
  if (pm.dead || pm.ohca || pm.als) return false;
  return !(typeof isEmsCritical === 'function' && isEmsCritical(inc));
}
// 後送醫院：取車程最短者；面板顯示與實際後送共用
// 精神專科（HPSY）只收 psyHospOk 個案，且車程在最近綜合醫院 1.5 倍內才優先送專科
function hospFor(x, y, inc) {
  const psyOk = psyHospOk(inc);
  let b = null,
    bd = INF,
    pb = null,
    pd = INF;
  const k = K(x, y);
  for (const h of HOSP) {
    const D = baseF(h, 0).D;
    let dd = D[k];
    if (dd === INF && HWL[k]) dd = D[NN + HLI[k]]; // 車在高架上：看高架層的距離
    if (HPSY.has(h.n)) {
      if (psyOk && dd < pd) {
        pd = dd;
        pb = h;
      }
      continue;
    }
    if (dd < bd) {
      bd = dd;
      b = h;
    }
  }
  if (pb && pd < INF && pd <= bd * 1.5) return { h: pb, d: pd };
  return { h: b, d: bd };
}
function toHosp(u) {
  // 醫院拒收後改送指定的重度級醫院
  const dh = typeof emsRedirDest === 'function' ? emsRedirDest(u) : null;
  const inc = !dh && u.inc != null ? S.inc.find((i) => i.id === u.inc) : null;
  const h = dh || hospFor(Math.round(u.x), Math.round(u.y), inc).h;
  return { h, p: h ? chase(baseF(h, 0), u) : null };
}
function home(u) {
  unpark(u);
  u.lead = false;
  u.jam = 0;
  u.sigWait = 0;
  u.evp = 0;
  u._jamRepAt = undefined;
  u._sigStopT = 0;
  u._sigKey = undefined;
  u._sigRepAt = undefined;
  u.tsec = undefined;
  u.tsecT = 0;
  u.hTo = undefined;
  // 跨縣市支援車隊：任務結束直接返回原縣市（離開轄區）
  // 特殊日義消車（民車／警備車）：任務結束就地解散
  if (u.ma || u.vol) {
    u.gone = 1;
    u.inc = null;
    u.st = 'idle';
    u.path = [];
    return;
  }
  const st = SPOT[u.si],
    m = modeOf(u.code);
  // 已在分隊原點：直接待命，避免空路徑卡在 back
  if (Math.round(u.x) === st.x[0] && Math.round(u.y) === st.x[1]) {
    u.x = st.x[0];
    u.y = st.x[1];
    u.path = [];
    u.st = 'idle';
    u.turn = 0;
    crewDown(u);
    u.tank = CODE[u.code].cap || 0;
    return;
  }
  let p = chase(baseF(st, m), u);
  if ((!p || !p.length) && m !== 0) p = chase(baseF(st, 0), u);
  if (!p || !p.length) {
    u.x = st.x[0];
    u.y = st.x[1];
    u.path = [];
    u.st = 'idle';
    u.turn = 0;
    crewDown(u);
    u.tank = CODE[u.code].cap || 0;
    return;
  }
  u.path = p;
  orientUnitToPath(u, p);
  u.st = 'back';
  u.turn = 0;
}
function orientUnitToPath(u, p) {
  if (!u || !p || !p.length) return;
  for (let i = 0; i < p.length; i++) {
    const dx = p[i][0] - u.x,
      dy = p[i][1] - u.y;
    if (Math.hypot(dx, dy) > 1e-4) {
      u.hd = Math.atan2(dy, dx);
      return;
    }
  }
}
function release(inc, ok) {
  onScene(inc)
    .slice()
    .forEach((u) => {
      if (u.st === 'tx' || u.st === 'give' || u.st === 'clean') {
        u.inc = null;
        return;
      }
      u.inc = null;
      unpark(u);
      if (ok && isAmb(u) && KIND[inc.k].carry && !inc.pm.dead) {
        u.hTo = undefined;
        u.hcrit = inc.pm.als || inc.pm.ohca || /trauma|stroke|stemi/.test(inc.k) ? 1 : 0;
        const tp = toHosp(u).p;
        if (tp && tp.length) {
          u.path = tp;
          orientUnitToPath(u, tp);
          u.st = 'hosp';
          u.turn = 0;
        } else {
          u.path = [];
          u.wait = typeof emsHandoverWait === 'function' ? emsHandoverWait(u) : 9;
          u.st = 'give';
          u.turn = 0;
        }
      } else home(u);
    });
}
function parkArms(inc) {
  if (inc.pk) return inc.pk;
  const seen = new Set([K(inc.ax, inc.ay)]),
    Q = [[inc.ax, inc.ay, 0]],
    spots = [],
    par = new Map();
  let qi = 0;
  while (qi < Q.length && spots.length < 80) {
    const [x, y, dd] = Q[qi++];
    if (dd > 0) {
      const hz = cls(x + 1, y) || cls(x - 1, y),
        vt = cls(x, y + 1) || cls(x, y - 1);
      const dir =
        hz && !vt ? [1, 0] : !hz && vt ? [0, 1] : Math.abs(x - inc.x) >= Math.abs(y - inc.y) ? [1, 0] : [0, 1];
      spots.push({ x, y, dir, d: dd, key: x + ',' + y });
    }
    if (dd >= 12) continue;
    for (const dv of DIR) {
      const nx = x + dv[0],
        ny = y + dv[1],
        k2 = K(nx, ny),
        cc = cls(nx, ny);
      if (seen.has(k2) || !cc || cc === 4 || cc === 7) continue;
      seen.add(k2);
      par.set(k2, K(x, y));
      Q.push([nx, ny, dd + 1]);
    }
  }
  if (!spots.length) spots.push({ x: inc.ax, y: inc.ay, dir: [1, 0], d: 0, key: inc.ax + ',' + inc.ay });
  inc.pk = { spots, par, arms: [{ cells: spots.map((p) => [p.x, p.y]), dir: [1, 0], key: 'all' }] };
  return inc.pk;
}
function stagePark(u) {
  const inc = S.inc.find((i) => i.id === u.inc);
  if (!inc) return false;
  const pk = parkArms(inc),
    used = new Set(),
    occ = new Map(),
    m = modeOf(u.code);
  for (const v of S.units)
    if (v !== u && v.inc === inc.id && v.arm) {
      used.add(v.arm);
      occ.set(v.arm, (occ.get(v.arm) || 0) + 1);
    }
  const dx = Math.round(Math.cos(u.hd || 0)),
    dy = Math.round(Math.sin(u.hd || 0));
  const ux = Math.round(u.x),
    uy = Math.round(u.y);
  const okSpot = (p) => canEnter(kcls(K(p.x, p.y), m), m);
  let best = null,
    bv = 1e9;
  for (const p of pk.spots) {
    if (used.has(p.key) || !okSpot(p)) continue;
    const back = (p.x - inc.ax) * dx + (p.y - inc.ay) * dy < 0 ? 0 : 0.4;
    const v2 = p.d + Math.abs(p.x - ux) * 0.15 + Math.abs(p.y - uy) * 0.15 + back;
    if (v2 < bv) {
      bv = v2;
      best = p;
    }
  }
  // 車位都滿了：挑停最少車、離現場最近的路段，沿道路前後排開（不再全部疊在同一點）
  let slot = 0;
  if (!best) {
    let bo = 1e9;
    for (const p of pk.spots) {
      if (!okSpot(p)) continue;
      const o = (occ.get(p.key) || 0) * 3 + p.d;
      if (o < bo) {
        bo = o;
        best = p;
      }
    }
    if (best) slot = occ.get(best.key) || 0;
  }
  if (!best || !okSpot(best)) return false;
  u.arm = best.key;
  u.slot = slot;
  const perp = [best.dir[1], best.dir[0]];
  let side = Math.sign(perp[0] * (inc.x - best.x) + perp[1] * (inc.y - best.y));
  if (!side) side = -1;
  // 同格第 2 台起：交替停在道路另一側，並沿道路方向前後錯開
  const sd2 = slot % 2 ? -side : side,
    al = slot ? Math.ceil(slot / 2) * 0.3 * (slot % 4 < 2 ? 1 : -1) : 0;
  u.ox = perp[0] * sd2 * 0.26 + best.dir[0] * al;
  u.oy = perp[1] * sd2 * 0.26 + best.dir[1] * al;
  const face = Math.sign(best.dir[0] * (inc.x - best.x) + best.dir[1] * (inc.y - best.y)) || 1;
  u.parkHd = Math.atan2(best.dir[1] * face, best.dir[0] * face);
  u.hd = u.parkHd;
  // 由停車點沿 BFS 父節點回溯到進場口，再反轉成行進路徑
  const chain = [];
  let kk = K(best.x, best.y);
  const k0 = K(inc.ax, inc.ay);
  let g2 = 0;
  while (kk !== k0 && kk !== undefined && g2++ < 40) {
    chain.push([(kk / N) | 0, kk % N]);
    kk = pk.par.get(kk);
  }
  const chainOK = kk === k0 && chain.every((pt) => canEnter(kcls(K(pt[0], pt[1]), m), m));
  if (!chainOK || Math.round(u.x) !== inc.ax || Math.round(u.y) !== inc.ay) {
    const f2 = field(best.x, best.y, m),
      p2 = chase(f2, u);
    if (!p2 || !p2.length) return false;
    u.path = p2;
    orientUnitToPath(u, p2);
    return true;
  }
  chain.reverse();
  if (!chain.length) return false;
  u.path = chain;
  orientUnitToPath(u, chain);
  return true;
}
function unpark(u) {
  u.slot = null;
  u.arm = null;
  u.parked = 0;
  u.parkHd = undefined;
  u.ox = 0;
  u.oy = 0;
}
function arrive(u) {
  u.st = 'work';
  if (u.parkHd != null) u.hd = u.parkHd;
  u.jam = 0;
  u.sigWait = 0;
  u.evp = 0;
  u._sigStopT = 0;
  u._sigKey = undefined;
  u.at = S.t;
  u.rtn = 0;
  if (u.lead) {
    const ic = S.inc.find((i) => i.id === u.inc);
    if (ic) radio(ic, u.cs, stName(u).replace(/分隊.*$/, '') + '分隊帶隊官隨車到場，率隊進入內圈作業。');
  }
  const inc = S.inc.find((i) => i.id === u.inc);
  if (!inc) return;
  if (typeof statsOnArrive === 'function') statsOnArrive(u, inc);
  const ems = typeof isEmsCase === 'function' && isEmsCase(inc);
  if (!inc.rev) reveal(inc, u);
  else radio(inc, u.cs, ems ? '到達現場。' : '到達現場，加入編組。');
  if (isAmb(u)) {
    const needALS = inc.need.some((g) => g.als);
    if (ems) {
      // 救護案件非必要不重複報編組人數：僅在危急案缺乏 EMT-P 且現場尚無 ALS 支援時呼叫增援
      if (needALS && !u.tp && !u.volEms) {
        const alsOn = onScene(inc).some((v) => v !== u && isAmb(v) && v.tp && (v.st === 'work' || v.st === 'tx'));
        if (!alsOn) radio(inc, u.cs, '無高級救護技術員，請求 ALS 支援。');
      }
      return;
    }
    if (u.volEms)
      radio(
        inc,
        u.cs,
        (u.code === '95' ? '大傷巴士四人編組' : '三人編組') +
          '（含鳳凰救護義消第三人協勤），自動升級 ALS 並採就地快速搬運（Scoop & Run）！',
      );
    else if (u.mode === 'ALS')
      radio(inc, u.cs, (u.code === '95' ? '大傷巴士四人編組' : '三人編組') + '，高級救護技術員在車，可執行高級處置。');
    else if (u.tp) radio(inc, u.cs, (u.code === '95' ? '大傷巴士' : '二人編組') + '，車上剛好有高級救護技術員。');
    else {
      const alsOn = onScene(inc).some((v) => v !== u && isAmb(v) && v.tp && (v.st === 'work' || v.st === 'tx'));
      radio(
        inc,
        u.cs,
        (u.code === '95' ? '大傷巴士' : '二人編組') +
          '，無高級救護技術員' +
          (!needALS ? '。' : alsOn ? '，高級處置由現場 ALS 組負責。' : '，無法執行高級處置，請求 ALS 支援。'),
      );
    }
  }
}
