// 戰術指揮：高危攻擊 RTF 自主警力與嫌犯 AI（戰爭迷霧、干擾、圍堵攻堅、護衛急撤與逐室清場）
'use strict';
// ===== RTF 每幀更新（拆成：特效衰減 → 目視 → 階段 → 增援 → 嫌犯 AI → 警力 → 結算 → 2D 同步） =====
// 嫌犯多半不會有制式煙霧彈：會就地取用建物滅火器噴灑乾粉遮蔽視線、觸發火警警鈴，並躲藏在桌下、櫃內等死角
const TAC_RTF_HIDE = ['辦公桌下', '儲藏櫃內', '貨架後方', '廁所隔間', '門後死角', '雜物堆後'];
const TAC_POL_SRCH = { patrol: 4.2, swat: 3, npasog: 2.2, infantry: 2.6, reserve: 3.4, marine: 2 }; // 進房搜索躲藏者所需秒數
const tacRtfEdge = (f, a, b) => f + ':' + (a < b ? a + '-' + b : b + '-' + a);
const tacRtfNear = (B, o, f, c) => o.f === f && (o.c === c || B.L.N[o.c].nb.includes(c));
const tacRtfPos = (B, o) => (o.vgx !== undefined ? [o.vgx, o.vgy] : tacRtfCellPt(B, o.c));
const tacRtfObscured = (R, f, c) => R.smokes.some((sm) => sm.f === f && sm.c === c);
// 警組沿最短路徑前進一格（依編組速度節奏）；回傳是否移動
function tacRtfWalk(B, p, f, c, dt, mul) {
  p.mt -= dt;
  if (p.mt > 0) return false;
  const pt = tacPath(B, p.f, p.c, f, c);
  if (!pt.length) return false;
  p.f = pt[0][0];
  p.c = pt[0][1];
  p.mt = (TAC_POL_TIER[p.tier] || TAC_POL_TIER.patrol).spd * (mul || 1);
  return true;
}
// 員警把傷患搬到入口交給救護；回傳是否已交接
function tacRtfCarryOut(inc, B, p, ex, dt, done, msg) {
  p.state = 'carry';
  if (p.f === ex.f && p.c === ex.c) {
    if (typeof tacPatient === 'function') tacPatient(inc, B, p.cvh, p.cs);
    p.carry = 0;
    p.cvh = 0.75;
    p.aidT = 0;
    p.tgtK = null;
    p.aidNotified = null;
    p.state = done;
    radio(inc, p.cs, msg);
    return true;
  }
  p.mt -= dt;
  if (p.mt <= 0) {
    const pt = tacPath(B, p.f, p.c, ex.f, ex.c);
    if (pt.length) {
      p.f = pt[0][0];
      p.c = pt[0][1];
      p.mt = (TAC_POL_TIER[p.tier] || TAC_POL_TIER.patrol).spd * 1.12;
    } else {
      p.f = ex.f;
      p.c = ex.c;
    }
  }
  return false;
}
// 現場止血急救（累計 3.2 秒後扛起一名傷患）
function tacRtfAid(inc, B, p, x, dt, msg) {
  p.aidT += dt;
  x.vh = Math.min(1, x.vh + dt * 0.055);
  if (p.aidT < 3.2) return;
  p.aidT = 0;
  if (x.vic <= 0) {
    p.tgtK = null;
    p.state = 'clear';
    return;
  }
  x.vic--;
  if (!x.vic) {
    x.sl = 2;
    x.srch = 1;
  }
  p.carry = 1;
  p.cvh = Math.min(1, x.vh + 0.12);
  p.state = 'carry';
  p.tgtK = null;
  p.aidNotified = null;
  radio(inc, p.cs, msg);
}

function tacRtfStep(inc, B, dt) {
  const R = B.rtf;
  tacRtfFx(B, R, dt);
  // 更新已知情資區劃的 2~4 秒延遲同步（讓暖區→熱區變化不會被上帝視角秒知）
  if (R.zoneLag) {
    if (!R.knownZones) R.knownZones = Object.assign({}, R.zones || {});
    if (!R.justHot) R.justHot = new Map();
    for (const k of Object.keys(R.zoneLag)) {
      const lg = R.zoneLag[k];
      lg.t -= dt;
      if (lg.t <= 0) {
        const old = R.knownZones[k] || 'cold';
        R.knownZones[k] = lg.target;
        delete R.zoneLag[k];
        if (lg.target === 'hot' && old !== 'hot') R.justHot.set(+k, 5);
      }
    }
  }
  const activeT = R.threats.filter((t) => t.state !== 'down');
  const e0 = B.ents[0] || { c: 0 },
    ex = { f: tacEF(B, e0), c: e0.c };
  if (!activeT.length) {
    if (R.terror) tacRtfReinforce(inc, B, R, dt); // 恐攻：威脅排除後仍持續動員，後續警力與陸戰隊投入清搜第二枚爆裂物與化學威脅
    tacRtfClearPhase(inc, B, R, ex, dt);
    tacRtfCivStep(inc, B, R, activeT, ex, dt);
    tacRtfSyncVis(B, R, dt);
    return;
  }
  const hasSpec = R.pol.some((x) => x.tier !== 'patrol');
  tacRtfSight(inc, B, R, activeT, hasSpec);
  tacRtfPhase(inc, B, R, activeT, hasSpec, dt);
  tacRtfReinforce(inc, B, R, dt);
  tacRtfCivStep(inc, B, R, activeT, ex, dt);
  if (tacRtfThreatAI(inc, B, R, activeT, dt)) tacRtfZones(B, false);
  tacRtfSquadHotDelay(inc, B, R, dt);
  tacRtfResolve(inc, B, R, activeT, tacRtfPolice(inc, B, R, activeT, ex, hasSpec, dt), dt);
  R.zT = (R.zT || 0) - dt;
  if (R.zT <= 0) {
    R.zT = 1;
    tacRtfZones(B, false);
  }
  tacRtfSyncVis(B, R, dt);
}

// 消防編組熱區突變延遲辨識（2~4 秒）：已受命前往／處置暖區時若嫌犯移動使該區突變為熱區，延遲 2~4 秒察覺後啟動急撤
function tacRtfSquadHotDelay(inc, B, R, dt) {
  if (!R || R.cleared) return;
  for (const q of B.sq) {
    if (q.down || q.ty === 'robot' || q.ty === 'boat') continue;
    if (q.task === 'exit' || q.rtfPh === 'retreat' || q.rtfPh === 'out') {
      q.hotLagT = 0;
      q.hotLagMax = 0;
      continue;
    }
    const inHot = tacIn(q) && tacRtfZone(B, q.f, q.c) === 'hot';
    const tgtHot =
      q.tf >= 0 &&
      tacRtfZone(B, q.tf, q.tc) === 'hot' &&
      (q.task === 'rtf' || q.task === 'search' || q.task === 'search2' || q.task === 'move' || q.task === 'care');
    const nextHot = q.mt > 0 && q.nf >= 0 && tacRtfZone(B, q.nf, q.nc) === 'hot';
    if (!inHot && !tgtHot && !nextHot) {
      q.hotLagT = 0;
      q.hotLagMax = 0;
      continue;
    }
    const hf = inHot ? q.f : nextHot ? q.nf : q.tf,
      hc = inHot ? q.c : nextHot ? q.nc : q.tc;
    if (!(q.hotLagT > 0)) {
      q.hotLagT = 2.0 + rng() * 2.0;
      q.hotLagMax = q.hotLagT;
      q.hotSpot = { f: hf, c: hc };
      continue;
    }
    q.hotLagT -= dt;
    if (q.hotLagT <= 0) {
      q.hotLagT = 0;
      q.hotLagMax = 0;
      tacRtfRevealZone(B, hf, hc);
      const pt = tacRtfCellPt(B, q.f >= 0 ? q.c : hc);
      R.marks.push({ f: q.f >= 0 ? q.f : hf, x: pt[0], y: pt[1], txt: '⚠熱區突變急撤', t: 5, maxT: 5 });
      if (q.rtfLock) {
        q.rtfPh = 'retreat';
        q.tf = -1;
        q.tc = 0;
        radio(inc, q.cs, '【緊急】察覺嫌犯移動，' + tacNm(B, hf, hc) + '由暖區突變為熱區！放棄推進，隨警緊急撤退！');
      } else {
        q.task = 'exit';
        q.tf = -1;
        q.tc = 0;
        radio(inc, q.cs, '【緊急】察覺' + tacNm(B, hf, hc) + '轉為高危熱區！立即緊急撤離！');
      }
      tacEvt(inc, B, 'warn', q.cs + ' 察覺熱區突變緊急撤退（' + tacNm(B, hf, hc) + '）');
    }
  }
}

// 特效與暫時狀態衰減：彈道、乾粉雲／煙霧、噴灑、震撼彈、警鈴；乾粉散去後在地板留下粉塵
function tacRtfFx(B, R, dt) {
  for (const k of ['shots', 'sprays', 'flashes', 'marks']) {
    const a = R[k];
    for (let i = a.length - 1; i >= 0; i--) {
      a[i].t -= dt;
      if (a[i].t <= 0) a.splice(i, 1);
    }
  }
  if (R.justHot) {
    for (const [k, v] of R.justHot) {
      const nv = v - dt;
      if (nv <= 0) R.justHot.delete(k);
      else R.justHot.set(k, nv);
    }
  }
  for (let i = R.smokes.length - 1; i >= 0; i--) {
    const sm = R.smokes[i];
    sm.t -= dt;
    if (sm.t <= 0) {
      if (sm.kind === 'ext') R.dust.set(sm.f * B.W + sm.c, 0.6);
      R.smokes.splice(i, 1);
    }
  }
  for (const [k, v] of R.dust) {
    const nv = v - dt * 0.003;
    if (nv <= 0) R.dust.delete(k);
    else R.dust.set(k, nv);
  }
  if (R.alarmT > 0) R.alarmT = Math.max(0, R.alarmT - dt);
}

// 戰爭迷霧：接觸小組目視（同格或相鄰）／特勤屋外狙擊組透過窗戶觀測（鬥毆、精神急症沒有槍械威脅，不部署狙擊手）；躲藏或乾粉、煙霧遮蔽時看不到
function tacRtfSight(inc, B, R, activeT, hasSpec) {
  for (const t of activeT) {
    if (t.lkpF === undefined) {
      t.lkpF = t.f;
      t.lkpC = t.c;
      t.seen = 0;
      t.seenBy = '';
    }
    let by = '';
    if (!t.hide && !tacRtfObscured(R, t.f, t.c)) {
      if (R.pol.some((p) => tacRtfNear(B, p, t.f, t.c))) by = 'contact';
      else if (hasSpec && !tacRtfIsBrawl(R.mode) && R.mode !== 'psych' && B.L.N[t.c] && B.L.N[t.c].win) by = 'sniper';
    }
    const was = !!t.seen;
    if (by) {
      const moved = t.lkpF !== t.f || t.lkpC !== t.c;
      t.seen = 1;
      t.seenBy = by;
      t.lkpF = t.f;
      t.lkpC = t.c;
      if (!was || moved)
        radio(
          inc,
          by === 'sniper' ? '狙擊觀測組' : '接觸小組',
          (by === 'sniper' ? '透過窗戶目視鎖定' : '目視接觸') + t.nm + '位於' + tacNm(B, t.f, t.c) + '！',
        );
    } else if (was) {
      t.seen = 0;
      t.seenBy = '';
      radio(
        inc,
        '警方指揮',
        '失去' +
          t.nm +
          '目視！最後目擊位置（LKP）為' +
          tacNm(B, t.lkpF, t.lkpC) +
          '，研判可能躲藏於附近空間，警組逐室搜索！',
      );
    }
  }
}

// 警方戰術階段：圍堵封鎖 → 情資蒐集 → 搜索推進 →（特勤到場）破門攻堅
function tacRtfPhase(inc, B, R, activeT, hasSpec, dt) {
  if (R.intel < 100) {
    R.intel = Math.min(
      100,
      R.intel + dt * (R.mode === 'active' ? 14 : R.mode === 'fist' ? 16 : 9) * (1 + R.pol.length * 0.12),
    );
    if (R.intel >= 25 && R.phase === 'cordon') {
      R.phase = 'intel';
      radio(
        inc,
        '警方指揮',
        R.mode === 'fist'
          ? '外圍警戒區建立完成，快打警組正釐清雙方衝突人數與周邊民眾安全！'
          : '外圍封鎖線建立完成，警組正詢問目擊者並調閱監控蒐集嫌犯情資！',
      );
    }
    if (R.intel >= 100) {
      R.phase = hasSpec ? 'assault' : 'search';
      const fls = [...new Set(activeT.map((t) => tacFlr(B, t.lkpF !== undefined ? t.lkpF : t.f)))].join('、');
      radio(
        inc,
        '警方指揮',
        '情報確認：最後目擊（LKP）研判' +
          (R.mode === 'fist' ? '徒手鬥毆滋事者' : R.mode === 'brawl' ? '持械滋事者' : '武裝威脅') +
          '共 ' +
          activeT.length +
          ' 名（約位於 ' +
          fls +
          '），接觸小組展開' +
          (R.mode === 'fist' ? '隔開壓制！' : '搜索！'),
      );
      tacEvt(
        inc,
        B,
        'milestone',
        R.mode === 'fist' ? '快打警組掌握衝突位置，展開隔開壓制' : '警方完成情資蒐集，展開戰術搜索',
      );
    }
  } else if (hasSpec && R.phase !== 'assault') {
    R.phase = 'assault';
    radio(
      inc,
      '警方指揮',
      tacRtfIsBrawl(R.mode) || R.mode === 'psych'
        ? '霹靂小組就位，切換為強制壓制階段！'
        : '特勤編組與屋外狙擊觀測組就位，切換為破門攻堅階段！',
    );
  }
}

// 依情境與波次決定下一個增援警力層級（巡邏警網先行，霹靂小組／維安特勤／陸戰隊特勤逐階接續）
// 城鎮韌性演習（R.drill || R.opfor）期間，一定比例的員警／霹靂／NPASOG 會替換為陸軍步兵班與後備步兵班（乘悍馬車）
function tacRtfPickTier(R, w, k) {
  if (R.mode === 'fist') return 'patrol';
  let base;
  if (R.mode === 'brawl') base = w <= 5 ? 'patrol' : 'swat';
  else if (R.mode === 'psych') base = 'patrol';
  else if (R.terror && k >= R.maxPol) base = 'marine';
  else if (w <= 3) base = 'patrol';
  else if (w === 4) base = 'swat';
  else if (w === 5) base = R.mode === 'active' ? 'swat' : 'patrol';
  else if (w === 6) base = 'swat';
  else if (w === 7) base = 'npasog';
  else base = w % 2 ? 'swat' : 'npasog';
  if ((R.drill || R.opfor) && base !== 'marine' && R.mode !== 'psych') {
    const r = rng();
    if (base === 'patrol' && r < 0.55) return rng() < 0.65 ? 'reserve' : 'infantry';
    if (base === 'swat' && r < 0.6) return rng() < 0.65 ? 'infantry' : 'reserve';
    if (base === 'npasog' && r < 0.5) return rng() < 0.8 ? 'infantry' : 'reserve';
  }
  return base;
}

// 依單位層級擲出非固定抵達時間（秒）：轄區巡邏車快打馳援最快且常多台接連到場；霹靂／維安／步兵／陸戰隊整裝跨區機動，維持明顯較晚抵達
function tacRtfRollEta(R, tier, slotIdx) {
  const tm = R.terror ? 0.58 : 1;
  let eta;
  if (tier === 'patrol') {
    eta = (8 + rng() * 14 + slotIdx * (2.5 + rng() * 5.5)) * (R.terror ? 0.65 : 1);
  } else if (tier === 'reserve') {
    eta = (14 + rng() * 14 + slotIdx * (2.5 + rng() * 5)) * tm;
  } else if (tier === 'infantry') {
    eta = (20 + rng() * 14 + slotIdx * (3 + rng() * 5)) * tm;
  } else if (tier === 'swat') {
    const base = R.mode === 'brawl' ? 30 + rng() * 16 : 25 + rng() * 15;
    eta = (base + slotIdx * (3 + rng() * 5)) * tm;
  } else if (tier === 'npasog') {
    eta = (36 + rng() * 18 + slotIdx * (4 + rng() * 5)) * tm;
  } else {
    // 陸戰隊特勤隊（ROCMCSSC）：國安層級跨區重裝機動，最晚抵達
    eta = (44 + rng() * 18) * (R.terror ? 0.65 : 1);
  }
  // 錯開彼此極度重疊的到場時間，保持自然交錯滑入感
  if (Array.isArray(R.polQ)) {
    for (let tries = 0; tries < 6; tries++) {
      if (!R.polQ.some((e) => Math.abs(e.eta - eta) < 1.8)) break;
      eta += 2 + rng() * 2.6;
    }
  }
  return +eta.toFixed(2);
}

// 警力逐步自主增援（同時可有 1～3 台增援警力在路上且抵達間隔不固定；SWAT／NPASOG／陸戰隊維持較晚抵達）
function tacRtfReinforce(inc, B, R, dt) {
  if (R.pol.length >= R.maxPol) {
    if (R.polQ && R.polQ.length) R.polQ.length = 0;
    R.nextPolT = 0;
    return;
  }
  if (R.mode === 'psych' && inc.pol < 2) return;
  if (!Array.isArray(R.polQ)) R.polQ = [];

  // 1) 推進所有在途警力倒數，到場者即刻投入現場
  for (let i = R.polQ.length - 1; i >= 0; i--) {
    R.polQ[i].eta -= dt;
    if (R.polQ[i].eta <= 0) {
      const arr = R.polQ.splice(i, 1)[0];
      if (R.pol.length < R.maxPol) tacRtfSpawnPol(inc, B, arr.tier, false);
    }
  }

  // 2) 動態補派 1～3 台同時在路上（剩餘名額不足時依剩餘名額派發）
  const rem = R.maxPol - R.pol.length - R.polQ.length;
  if (rem > 0) {
    if (!R.polQ.length) {
      // 每批在途車數在 1～3 台間自然變動（首波多為 2～3 台快打馳援）
      const firstBatch = !R.polQSeq;
      R.polWant = firstBatch ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 3);
    }
    const want = Math.min(R.maxPol - R.pol.length, Math.max(1, Math.min(3, R.polWant || 2)));
    let slot = R.polQ.length;
    while (R.polQ.length < want && R.pol.length + R.polQ.length < R.maxPol) {
      const w = (R.wave = (R.wave || R.pol.length || 2) + 1);
      const k = R.pol.length + R.polQ.length + 1;
      const tier = tacRtfPickTier(R, w, k);
      const eta = tacRtfRollEta(R, tier, slot++);
      R.polQ.push({ id: (R.polQSeq = (R.polQSeq || 0) + 1), tier, eta });
    }
  }

  if (R.polQ.length > 1) R.polQ.sort((a, b) => a.eta - b.eta);
  R.nextPolT = R.polQ.length ? R.polQ[0].eta : 0;
}

// 嫌犯 AI：躲藏、位移／撤退／繞背、反鎖房門、干擾（觸發警鈴、取用滅火器噴乾粉、極少數煙霧彈）、攻擊民眾／消防員與還擊警力
function tacRtfThreatAI(inc, B, R, activeT, dt) {
  let dirty = false;
  for (const t of activeT) {
    if (t.stunT > 0) {
      t.stunT = Math.max(0, t.stunT - dt);
      t.state = 'pinned';
      continue;
    }
    if (t.hide) {
      // 躲藏中：不動、不開火；時間到或警力逼近同層相鄰空間時，可能悄悄換位置
      t.hideT -= dt;
      const close = R.pol.some((p) => p.f === t.f && B.L.N[p.c].nb.includes(t.c));
      if (t.hideT <= 0 || (close && rng() < dt * 0.05)) {
        t.hide = 0;
        t.mvT = Math.min(t.mvT, 1.5);
      }
      continue;
    }
    if (tacRtfThreatMove(inc, B, R, t, dt)) dirty = true;
    if (tacRtfIsBrawl(R.mode)) {
      if (tacRtfBrawlFight(inc, B, R, t, activeT, dt)) dirty = true;
    } else if (R.mode !== 'psych') tacRtfThreatDisrupt(inc, B, R, t, dt);
    if (R.mode === 'psych' && B.psych) {
      const syncObj = B.psych.rtfTarget === 'perp' ? B.psych.fams.find((f) => f.type === 'perpetrator') : B.psych.pat;
      if (syncObj) {
        syncObj.f = t.f;
        syncObj.c = t.c;
        if (t.vgx !== undefined) {
          syncObj.vgx = t.vgx;
          syncObj.vgy = t.vgy;
        }
      }
    }
    // 與無警力戒護的傷患同格：持續傷害
    t.atkT -= dt;
    if (t.atkT <= 0) {
      t.atkT = 12;
      const cx = tacCel(B, t.f, t.c);
      if (cx && cx.vic > 0 && t.state !== 'pinned') cx.vh = Math.max(0.18, cx.vh - 0.06);
    }
    // 攻擊射程內暴露的消防人員（包含暖區突變熱區延遲察覺中或急撤途中的 RTF 組員）
    t.atkSqT = (t.atkSqT === undefined ? 1.6 : t.atkSqT) - dt;
    if (t.atkSqT <= 0) {
      const expQ = B.sq.find((q) => tacIn(q) && !q.down && q.ty !== 'robot' && tacRtfNear(B, q, t.f, t.c));
      if (expQ) {
        t.atkSqT = 3.2;
        tacRtfHurtFire(inc, B, R, t, expQ);
      } else t.atkSqT = 0.9;
    }
    // 攻擊同格或相鄰暴露中的可行走民眾（高機率受傷；躲藏中僅同格且一定機率才被發現）
    t.atkCivT = (t.atkCivT === undefined ? 2.2 : t.atkCivT) - dt;
    if (t.atkCivT <= 0 && t.state !== 'pinned' && R.civs && R.civs.length) {
      const tgtCiv = R.civs.find(
        (cv) =>
          cv.state !== 'down' &&
          cv.state !== 'escaped' &&
          ((cv.f === t.f && cv.c === t.c) ||
            (cv.state !== 'hiding' &&
              cv.f === t.f &&
              B.L.N[t.c].nb.includes(cv.c) &&
              !R.locks.has(tacRtfEdge(t.f, t.c, cv.c)))),
      );
      if (tgtCiv) {
        t.atkCivT = 3.2;
        if (tgtCiv.state !== 'hiding' || rng() < 0.55) {
          tacRtfHurtCiv(
            inc,
            B,
            R,
            t,
            tgtCiv,
            tgtCiv.state === 'hiding' ? 'hiding' : tgtCiv.role === 'fight' ? 'fight' : 'exposed',
          );
        }
      } else t.atkCivT = 1.4;
    }
    // 對正在對峙／交火的警組開槍還擊（非常低機率造成警員負傷）
    const opp = R.pol.find(
      (p) =>
        p.f === t.f &&
        (p.state === 'engage' || p.state === 'standoff') &&
        p.tgtC === t.c &&
        ((!tacRtfIsBrawl(R.mode) && R.mode !== 'psych' && !t.knife) || p.c === t.c || B.L.N[t.c].nb.includes(p.c)),
    );
    if (opp) {
      t.fireT = (t.fireT || 1.2) - dt;
      if (t.fireT <= 0) {
        t.fireT = (t.state === 'pinned' ? 1.05 + rng() * 1.15 : 0.65 + rng() * 0.75) / (t.fp || 1);
        const tp = tacRtfPos(B, t),
          pp = tacRtfPos(B, opp);
        const isMel = R.mode === 'psych' || tacRtfIsBrawl(R.mode) || t.knife ? 1 : 0;
        R.shots.push({
          f: t.f,
          x0: tp[0],
          y0: tp[1],
          x1: pp[0] + (rng() - 0.5) * 0.16,
          y1: pp[1] + (rng() - 0.5) * 0.16,
          fromPol: 0,
          tier: 'threat',
          melee: isMel,
          t: isMel ? 0.35 : 0.28,
          maxT: isMel ? 0.35 : 0.28,
        });
        if (t.knife || R.mode === 'psych' || tacRtfIsBrawl(R.mode)) {
          t.ang = Math.atan2(pp[1] - tp[1], pp[0] - tp[0]);
          t.swT = 0.35;
        }
        tacRtfHurtPol(inc, B, R, opp, false, t);
      }
    }
  }
  return dirty;
}

function tacRtfThreatMove(inc, B, R, t, dt) {
  t.mvT -= dt * (t.state === 'pinned' ? 0.25 : 1);
  if (t.mvT > 0) return false;
  t.mvT = t.mobile ? tacRint(12, 19) : tacRint(22, 34);
  const N = B.L.N,
    lowHp = t.hp < 0.55,
    polF = R.pol.filter((p) => p.f === t.f);
  // 未被目視且身在房間：躲進桌下／櫃內等死角（低血量或警力逼近時更傾向躲藏；街頭徒手鬥毆不躲藏避免卡關）
  if (!t.seen && N[t.c].ty === 'room' && R.pol.length && R.mode !== 'fist') {
    const pH =
      ((t.mobile ? 0.2 : 0.38) + (lowHp ? 0.25 : 0) + (polF.length ? 0.12 : 0)) * (R.mode === 'brawl' ? 0.3 : 1); // 互毆的人很少躲
    if (rng() < pH) {
      t.hide = 1;
      t.hideT = tacRint(24, 46);
      t.hideSpot = TAC_RTF_HIDE[Math.floor(rng() * TAC_RTF_HIDE.length)];
      t.state = 'active';
      return false;
    }
  }
  const adj = tacAdj(B, t.f, t.c).filter(([nf, nc]) => nf === t.f && !R.pol.some((p) => p.f === nf && p.c === nc));
  if (!adj.length || (!lowHp && t.state === 'pinned')) return false;
  let pick = null,
    mode = 'move';
  // 互毆：沒有警力貼身時，往最近的敵對一方逼近
  if (tacRtfIsBrawl(R.mode) && !lowHp && !polF.some((p) => p.c === t.c) && rng() < 0.65) {
    const riv = R.threats.filter((o) => o.fac !== t.fac && o.state !== 'down' && !o.hide && o.f === t.f);
    if (riv.length) {
      let bd = 1e9;
      const here = tacRtfCellPt(B, t.c);
      const dist = (pt) => Math.min(...riv.map((o) => Math.hypot(pt[0] - o.vgx, pt[1] - o.vgy)));
      if (!riv.some((o) => o.c === t.c || N[t.c].nb.includes(o.c)))
        for (const cand of adj) {
          const d = dist(tacRtfCellPt(B, cand[1]));
          if (d < bd && d < dist(here)) {
            bd = d;
            pick = cand;
          }
        }
      if (!pick) return false;
    }
  } else if (lowHp && polF.length) {
    // 戰術撤退：挑離警力最遠（房間加分）的相鄰空間
    let best = -1;
    for (const cand of adj) {
      const pt = tacRtfCellPt(B, cand[1]);
      const s =
        Math.min(...polF.map((p) => Math.hypot(pt[0] - (p.vgx || 0), pt[1] - (p.vgy || 0)))) +
        (N[cand[1]].ty === 'room' ? 1.2 : 0);
      if (s > best) {
        best = s;
        pick = cand;
        mode = 'retreat';
      }
    }
  } else if (polF.length && adj.length >= 2 && rng() < 0.42) {
    // 繞背：挑一個沒有被警力正對盯住的相鄰空間
    const fl = adj.filter((cand) => !polF.some((p) => p.c === cand[1] || p.tgtC === cand[1]));
    if (fl.length) {
      pick = fl[Math.floor(rng() * fl.length)];
      mode = 'flank';
    }
  } else if (t.mobile || rng() < 0.38) pick = adj[Math.floor(rng() * adj.length)];
  if (!pick) return false;
  const oldC = t.c;
  t.f = pick[0];
  t.c = pick[1];
  // 若嫌犯移入後正好貼近已入室的消防人員，加快其發現開火反應（形成熱區突變風險）
  if (B.sq.some((q) => tacIn(q) && !q.down && q.ty !== 'robot' && tacRtfNear(B, q, t.f, t.c)))
    t.atkSqT = Math.min(t.atkSqT || 1.2, 1.1);
  // 退入房間時可能反鎖房門，逼迫警方破門攻堅（徒手鬥毆無特勤破門故不反鎖）
  if (N[t.c].ty === 'room' && R.mode !== 'fist' && (mode === 'retreat' || rng() < 0.35)) {
    const ek = tacRtfEdge(t.f, oldC, t.c);
    if (!R.locks.has(ek)) {
      R.locks.add(ek);
      if (t.seen)
        radio(inc, '警方指揮', '通報：' + t.nm + '退入' + tacNm(B, t.f, t.c) + '並反鎖房門！特勤準備破門攻堅！');
    }
  } else if (t.seen)
    radio(
      inc,
      '警方指揮',
      mode === 'flank'
        ? '警戒！' + t.nm + '利用側門繞道移動至' + tacNm(B, t.f, t.c) + '，注意側翼與熱區變化！'
        : mode === 'retreat'
          ? t.nm + (R.mode === 'fist' ? '遭快打警力壓制，正退往' : '遭火力壓制，正退守') + tacNm(B, t.f, t.c) + '！'
          : R.mode === 'fist'
            ? '通報：' + t.nm + '移動至' + tacNm(B, t.f, t.c) + '，注意現場人員安全！'
            : '通報指揮中心：' + t.nm + '移動至' + tacNm(B, t.f, t.c) + '，注意熱區變動！',
    );
  return true;
}

// 干擾：觸發火警警鈴、取下牆上滅火器朝警方噴灑乾粉（主要手段）、極少數持有煙霧彈
function tacRtfThreatDisrupt(inc, B, R, t, dt) {
  if (t.disT === undefined) t.disT = tacRint(18, 32);
  const pressed = R.pol.some((p) => tacRtfNear(B, p, t.f, t.c));
  t.disT -= dt * (pressed ? 1.6 : 1);
  if (t.disT > 0) return;
  t.disT = tacRint(24, 40);
  if (t.ext === undefined) t.ext = tacRint(1, 2); // 沿途可取得的建物滅火器數量
  const r = rng();
  if (t.ext > 0 && R.smokes.length < 3 && (pressed ? r < 0.62 : r < 0.3)) {
    t.ext--;
    const tp = tacRtfPos(B, t);
    R.smokes.push({ kind: 'ext', f: t.f, c: t.c, t: 15, maxT: 15 });
    R.sprays.push({ f: t.f, x: tp[0], y: tp[1], ang: t.ang || 0, tid: t.id, t: 2.6, maxT: 2.6 });
    for (const p of R.pol) if (tacRtfNear(B, p, t.f, t.c)) p.blindT = 5;
    radio(
      inc,
      '警方指揮',
      '警戒！' +
        (t.seen ? t.nm + '於' + tacNm(B, t.f, t.c) : '嫌犯') +
        '取下建物滅火器朝警方噴灑乾粉，現場粉塵瀰漫視線受阻！',
    );
  } else if (!R.alarmT && r < 0.55) {
    R.alarmT = 18;
    radio(inc, '警方指揮', '干擾通報：嫌犯刻意按下火警發信機觸發警鈴混淆視聽（現場確認無火煙）！');
  } else if (R.mode === 'standoff' && !t.nade && r > 0.97) {
    t.nade = 1;
    R.smokes.push({ kind: 'smoke', f: t.f, c: t.c, t: 26, maxT: 26 });
    radio(
      inc,
      '警方指揮',
      '警戒！' +
        (t.seen ? t.nm + '於' + tacNm(B, t.f, t.c) : '嫌犯') +
        '投擲煙霧彈掩護（研判事前預謀準備），視線受阻！',
    );
  }
}

// 自主警力行動：圍堵→情報→搜索（含進房搜索躲藏者）→破門震撼彈攻堅→交火壓制＋護衛 RTF＋冷區員警急救搬運
function tacRtfPolice(inc, B, R, activeT, ex, hasSpec, dt) {
  const dmg = new Map();
  // 每幀只算一次：暖區是否有傷患、留守冷區的員警、尚無人處理的冷區傷患
  const hasWarmVic = B.cells.some((x) => x.vic > 0 && tacRtfZone(B, x.f, x.c) === 'warm');
  const reserve =
    hasWarmVic && R.pol.length >= 2
      ? R.pol.find((x) => !x.rtfQ && (x.tier === 'patrol' || x.tier === 'reserve'))
      : null;
  for (const p of R.pol) {
    const cfg = TAC_POL_TIER[p.tier] || TAC_POL_TIER.patrol;
    if (p.blindT > 0) p.blindT = Math.max(0, p.blindT - dt);
    if (p.supT > 0) p.supT = Math.max(0, p.supT - dt);
    if (p.state !== 'search') p.srT = 0;
    tacRtfNotify(inc, B, R, p);
    if (p.rtfQ) {
      tacRtfEscort(inc, B, R, p, activeT);
      continue;
    }
    if (p.carry > 0) {
      tacRtfCarryOut(inc, B, p, ex, dt, 'cordon', '已將冷區傷患搬運出建物交由現場救護人員接手！');
      continue;
    }
    // 留 1 組員警在冷區入口：協助冷區傷患，並作為 RTF 編成的待命警力
    if (p === reserve) {
      const cv = B.cells.find(
        (x) =>
          x.vic > 0 && tacRtfZone(B, x.f, x.c) === 'cold' && !B.sq.some((q) => !q.down && q.f === x.f && q.c === x.c),
      );
      p.tgtF = -1;
      p.tgtC = -1;
      if (cv) {
        p.state = 'aid';
        p.tgtK = cv.f * B.W + cv.c;
        if (p.f === cv.f && p.c === cv.c)
          tacRtfAid(inc, B, p, cv, dt, '完成冷區' + tacNm(B, cv.f, cv.c) + '傷患止血，正搬運往出口！');
        else tacRtfWalk(B, p, cv.f, cv.c, dt);
      } else {
        p.state = 'cordon';
        if (p.f !== ex.f || p.c !== ex.c) tacRtfWalk(B, p, ex.f, ex.c, dt);
      }
      continue;
    }
    // 對峙模式且情資尚未完成：一般員警維持圍堵封鎖，不盲目突入
    if (R.mode === 'standoff' && R.intel < 100 && p.tier === 'patrol') {
      p.state = R.phase === 'intel' ? 'intel' : 'cordon';
      p.tgtF = -1;
      p.tgtC = -1;
      continue;
    }
    tacRtfHunt(inc, B, R, p, cfg, activeT, hasSpec, dmg, dt);
  }
  return dmg;
}

// 護衛中的警組：緊跟所屬 RTF 消防組；威脅突入時待察覺反應（非瞬間全知）後火力掩護其急撤回冷區
function tacRtfEscort(inc, B, R, p, activeT) {
  const q = B.sq.find((x) => x.u === p.rtfQ);
  if (!q || q.down || !q.rtfLock || (q.f < 0 && q.rtfPh === 'out')) {
    p.rtfQ = null;
    p.state = 'cordon';
    return;
  }
  p.state = 'escort';
  p.tgtF = -1;
  p.tgtC = -1;
  if (q.f >= 0) {
    p.f = q.f;
    p.c = q.c;
  }
  const nearT = activeT.find((t) => !t.hide && tacRtfNear(B, { f: q.f, c: q.c }, t.f, t.c));
  // 若 RTF 尚在熱區突變察覺延遲初期（> 0.6s），警組亦須短暫反應，避免瞬間無敵消弭突變風險
  if (nearT && q.rtfPh !== 'out' && q.rtfPh !== 'retreat' && (!(q.hotLagT > 0) || q.hotLagT <= 0.6)) {
    q.hotLagT = 0;
    q.hotLagMax = 0;
    tacRtfRevealZone(B, q.f, q.c);
    tacRtfRevealZone(B, nearT.f, nearT.c);
    q.rtfPh = 'retreat';
    q.tf = -1;
    q.tc = 0;
    nearT.state = 'pinned';
    const pp = tacRtfPos(B, p),
      tp = tacRtfPos(B, nearT);
    const melE = tacRtfIsBrawl(R.mode) || R.mode === 'psych' ? 1 : 0;
    R.shots.push({
      f: p.f,
      pid: p.id,
      mi: 0,
      x0: pp[0],
      y0: pp[1],
      x1: tp[0],
      y1: tp[1],
      fromPol: 1,
      tier: p.tier,
      melee: melE,
      t: melE ? 0.35 : 0.24,
      maxT: melE ? 0.35 : 0.24,
    });
    radio(
      inc,
      p.cs,
      R.mode === 'fist'
        ? '衝突波及警戒區！以盾牌警棍擋護 ' + q.cs + ' 緊急撤回冷區！'
        : R.mode === 'brawl'
          ? '持械滋事者逼近暖區！警示壓制掩護 ' + q.cs + ' 緊急撤回冷區！'
          : '威脅突入迫近暖區！火力掩護 ' + q.cs + ' 緊急撤回冷區！',
    );
  }
}

// 追緝最近的威脅：已目視直追；未目視先到最後目擊位置（LKP）進房搜索，沒有再往相鄰空間推進
function tacRtfHunt(inc, B, R, p, cfg, activeT, hasSpec, dmg, dt) {
  let bestT = null,
    bestD = 999,
    bestP = null,
    goal = null;
  for (const t of activeT) {
    const gf = t.seen ? t.f : t.lkpF,
      gc = t.seen ? t.c : t.lkpC;
    const pt = tacPath(B, p.f, p.c, gf, gc);
    if (pt.length < bestD) {
      bestD = pt.length;
      bestT = t;
      bestP = pt;
      goal = [gf, gc];
    }
  }
  if (!bestT) return;
  p.tgtF = goal[0];
  p.tgtC = goal[1];
  // 抵達 LKP 卻未目視：進房搜索（手電筒逐一檢查桌下、櫃內等死角）
  if (!bestT.seen && bestD === 0) {
    p.state = 'search';
    p.brT = 0;
    p.srT = (p.srT || 0) + dt * (p.blindT > 0 ? 0.6 : 1);
    if (p.srT < (TAC_POL_SRCH[p.tier] || 4)) return;
    p.srT = 0;
    const k = p.f * B.W + p.c;
    R.srchd.set(k, S.t);
    if (bestT.hide && bestT.f === p.f && bestT.c === p.c) {
      tacRtfFound(inc, B, R, p, bestT);
      return;
    }
    // 這裡沒人：往相鄰、近期沒搜過的空間推進（偏向嫌犯實際方向，以免無止境亂搜）
    const adj = tacAdj(B, p.f, p.c).filter((a) => a[0] >= 0);
    if (!adj.length) return;
    const fresh = adj.filter((a) => !(S.t - (R.srchd.get(a[0] * B.W + a[1]) || -999) < 40));
    const toward = tacPath(B, p.f, p.c, bestT.f, bestT.c)[0];
    const nx =
      toward && (rng() < 0.6 || !fresh.length)
        ? toward
        : (fresh.length ? fresh : adj)[Math.floor(rng() * (fresh.length ? fresh : adj).length)];
    bestT.lkpF = nx[0];
    bestT.lkpC = nx[1];
    radio(inc, p.cs, tacNm(B, p.f, p.c) + '搜索完畢無發現，推進搜索' + tacNm(B, nx[0], nx[1]) + '。');
    return;
  }
  if (bestT.seen && tacRtfNear(B, p, bestT.f, bestT.c)) {
    // 門遭反鎖：一般員警對峙等待特勤；霹靂／NPASOG 破門＋震撼彈突入
    const lk = tacRtfEdge(p.f, p.c, bestT.c);
    if (p.c !== bestT.c && R.locks.has(lk)) {
      if (p.tier === 'patrol') {
        p.state = 'standoff';
        return;
      }
      p.state = 'breach';
      p.brT = (p.brT || 0) + dt;
      if (p.brT >= (p.tier === 'npasog' || p.tier === 'marine' ? 1.8 : 2.5)) {
        p.brT = 0;
        R.locks.delete(lk);
        bestT.stunT = 3.8;
        bestT.state = 'pinned';
        const tp = tacRtfPos(B, bestT);
        R.flashes.push({ f: bestT.f, x: tp[0], y: tp[1], t: 0.75, maxT: 0.75 });
        if (typeof TAC !== 'undefined' && TAC.open && TAC.id === inc.id) {
          if (typeof sfxBreach === 'function') sfxBreach();
          if (typeof sfxFlashbang === 'function') sfxFlashbang();
        }
        radio(inc, p.cs, '破門成功！投擲震撼彈突入' + tacNm(B, bestT.f, bestT.c) + '攻堅！');
      }
      return;
    }
    p.brT = 0;
    const standoff = R.mode === 'standoff' && p.tier === 'patrol' && !hasSpec;
    p.state = standoff ? 'standoff' : 'engage';
    if (p.supT > 0) return; // 遭突襲壓制：短暫無法還擊
    const mult = (standoff ? 0.45 : 1) * (tacRtfObscured(R, bestT.f, bestT.c) ? 0.55 : 1) * (p.blindT > 0 ? 0.5 : 1);
    dmg.set(bestT.id, (dmg.get(bestT.id) || 0) + cfg.atk * mult * (1 + p.n * 0.06));
    if (bestT.state === 'active' && cfg.pin >= 0.55) bestT.state = 'pinned';
    p.fireT -= dt;
    if (p.fireT <= 0) {
      p.fireT =
        (standoff
          ? 1.6 + rng() * 1.3
          : p.tier === 'npasog' || p.tier === 'marine'
            ? 0.35 + rng() * 0.35
            : p.tier === 'swat' || p.tier === 'infantry'
              ? 0.45 + rng() * 0.4
              : p.tier === 'reserve'
                ? 0.68 + rng() * 0.55
                : 0.85 + rng() * 0.7) * (p.blindT > 0 ? 1.6 : 1);
      const pp = tacRtfPos(B, p),
        tp = tacRtfPos(B, bestT),
        bursts = p.tier === 'patrol' ? 1 : 2;
      let mi = Math.floor(rng() * Math.min(p.n, p.tier === 'swat' ? 3 : 2));
      if ((p.tier === 'swat' || tacRtfIsBrawl(R.mode)) && mi === 0 && p.n > 1) mi = 1; // 盾牌手不揮射
      const useSpray = R.mode === 'fist' && rng() < 0.42 ? 1 : 0;
      for (let bi = 0; bi < bursts; bi++)
        R.shots.push({
          f: p.f,
          pid: p.id,
          mi,
          x0: pp[0],
          y0: pp[1],
          x1: tp[0] + (rng() - 0.5) * 0.14,
          y1: tp[1] + (rng() - 0.5) * 0.14,
          fromPol: 1,
          tier: p.tier,
          melee: R.mode === 'psych' || tacRtfIsBrawl(R.mode) ? 1 : 0,
          spray: useSpray,
          fist: R.mode === 'fist' ? 1 : 0,
          t: (useSpray ? 0.44 : 0.24) + bi * 0.08,
          maxT: (useSpray ? 0.44 : 0.24) + bi * 0.08,
        });
      if (
        R.mode !== 'psych' &&
        !tacRtfIsBrawl(R.mode) &&
        typeof TAC !== 'undefined' &&
        TAC.open &&
        TAC.id === inc.id &&
        typeof sfxShot === 'function'
      )
        sfxShot(p.tier !== 'patrol');
      p.recT = 0.12;
      p.recI = mi;
      if (S.t - (R.lastComT || 0) >= 14) {
        R.lastComT = S.t;
        radio(
          inc,
          p.cs,
          R.mode === 'psych'
            ? '於' + tacNm(B, bestT.f, bestT.c) + '以警棍、電擊槍與優勢警力壓制失控患者準備上銬！'
            : standoff
              ? '與' + bestT.nm + '於' + tacNm(B, bestT.f, bestT.c) + '外持槍對峙警戒中，已封鎖通道待特勤到場！'
              : bestT.knife
                ? '於' + tacNm(B, bestT.f, bestT.c) + '持槍喝令' + bestT.nm + '放下刀械，保持安全距離，必要時開槍制止！'
                : R.mode === 'fist'
                  ? '於' + tacNm(B, bestT.f, bestT.c) + '以盾牌隔開雙方，警棍與辣椒水壓制' + bestT.nm + '中！'
                  : R.mode === 'brawl'
                    ? '於' + tacNm(B, bestT.f, bestT.c) + '以盾牌隔開雙方，警棍、電擊槍壓制' + bestT.nm + '中！'
                    : '於' + tacNm(B, bestT.f, bestT.c) + '與' + bestT.nm + '駁火壓制中，持續火力牽制！',
        );
      }
    }
    return;
  }
  p.brT = 0;
  p.state = 'advance';
  if (bestP && bestP.length) {
    p.mt -= dt;
    if (p.mt <= 0) {
      p.f = bestP[0][0];
      p.c = bestP[0][1];
      p.mt = cfg.spd;
    }
  }
}

// 持械互毆：同處或相鄰的敵對兩派互相揮砍；被砍到體力見底的一方倒地（變成傷患，等警方控制後由 RTF 救出），最多 2 人
function tacRtfBrawlFight(inc, B, R, t, activeT, dt) {
  if (t.state === 'pinned') return false;
  t.brwT = (t.brwT === undefined ? 0.5 + rng() * 2 : t.brwT) - dt;
  if (t.brwT > 0) return false;
  t.brwT = 1.4 + rng() * 1.8;
  const N = B.L.N,
    riv = activeT.find(
      (o) =>
        o !== t &&
        o.fac !== t.fac &&
        !o.hide &&
        o.state !== 'down' &&
        o.f === t.f &&
        (o.c === t.c || N[t.c].nb.includes(o.c)),
    );
  if (!riv) return false;
  const tp = tacRtfPos(B, t),
    rp = tacRtfPos(B, riv);
  R.shots.push({
    f: t.f,
    x0: tp[0],
    y0: tp[1],
    x1: rp[0],
    y1: rp[1],
    fromPol: 0,
    tier: 'threat',
    melee: 1,
    t: 0.35,
    maxT: 0.35,
  });
  t.ang = Math.atan2(rp[1] - tp[1], rp[0] - tp[0]);
  t.swT = 0.35;
  riv.hp = Math.max(0.12, riv.hp - (0.04 + rng() * 0.05));
  if (riv.hp > 0.2 || (R.brawlDown || 0) >= 2 || rng() >= 0.5) return false;
  R.brawlDown = (R.brawlDown || 0) + 1;
  riv.state = 'down';
  riv.inj = 1;
  riv.seen = 1;
  riv.lkpF = riv.f;
  riv.lkpC = riv.c;
  const x = tacCel(B, riv.f, riv.c);
  if (x) {
    const vh = 0.45 + rng() * 0.2;
    x.vh = x.vic > 0 ? Math.min(x.vh || 1, vh) : vh;
    x.vic = (x.vic || 0) + 1;
    B.vtot = (B.vtot || 0) + 1;
    x.rep = 1;
    x.srch = Math.max(x.srch || 0, 1);
  }
  R.marks.push({ f: riv.f, x: rp[0], y: rp[1], txt: R.mode === 'fist' ? '🩸互毆倒地' : '🩸遭砍傷倒地', t: 7, maxT: 7 });
  radio(
    inc,
    '警方指揮',
    riv.nm +
      '在' +
      tacNm(B, riv.f, riv.c) +
      (R.mode === 'fist'
        ? '互毆推擠倒地受傷，已無反抗能力，請 RTF 待快打警力控場後接手救護！'
        : '遭對方' + t.wpn + '擊傷倒地，已無反抗能力，請 RTF 待警方控制現場後接手救護！'),
  );
  tacEvt(inc, B, 'danger', '互毆一方遭擊傷倒地（' + tacNm(B, riv.f, riv.c) + '）');
  tacRtfZones(B, true);
  return true;
}

// 搜出躲藏的嫌犯：有機會先遭對方突襲開槍（員警較容易被突襲）
function tacRtfFound(inc, B, R, p, t) {
  t.hide = 0;
  t.seen = 1;
  t.seenBy = 'contact';
  t.lkpF = t.f;
  t.lkpC = t.c;
  t.state = 'active';
  t.mvT = Math.max(t.mvT, 6);
  const tp = tacRtfPos(B, t);
  R.marks.push({ f: t.f, x: tp[0], y: tp[1], txt: '躲藏處：' + (t.hideSpot || '死角'), t: 8, maxT: 8 });
  if (rng() < (p.tier === 'patrol' ? 0.45 : 0.22)) {
    p.supT = 2.5;
    const pp = tacRtfPos(B, p);
    const mel = tacRtfIsBrawl(R.mode) || t.knife;
    for (let i = 0; i < (mel ? 1 : 3); i++)
      R.shots.push({
        f: t.f,
        x0: tp[0],
        y0: tp[1],
        x1: pp[0] + (rng() - 0.5) * 0.2,
        y1: pp[1] + (rng() - 0.5) * 0.2,
        fromPol: 0,
        tier: 'threat',
        melee: mel ? 1 : 0,
        t: 0.22 + i * 0.1 + (mel ? 0.13 : 0),
        maxT: 0.22 + i * 0.1 + (mel ? 0.13 : 0),
      });
    radio(
      inc,
      p.cs,
      '遭突襲！' +
        t.nm +
        '躲在' +
        tacNm(B, t.f, t.c) +
        (t.hideSpot || '') +
        (R.mode === 'fist'
          ? '突然衝出揮拳，組員舉盾擋護！'
          : R.mode === 'brawl'
            ? '突然衝出揮砍，組員舉盾格擋！'
            : t.knife
              ? '突然持刀衝出，組員後退拉開距離持槍喝令！'
              : '突然開火，組員就掩蔽回擊！'),
    );
    tacRtfHurtPol(inc, B, R, p, true, t);
  } else
    radio(
      inc,
      p.cs,
      '搜索發現' +
        t.nm +
        '躲藏於' +
        tacNm(B, t.f, t.c) +
        (t.hideSpot || '') +
        (R.mode === 'fist'
          ? '！喝令停止反抗、壓制上銬中！'
          : R.mode === 'brawl'
            ? '！喝令放下器械、上銬壓制中！'
            : t.knife
              ? '！持槍喝令放下刀械壓制中！'
              : '！持槍喝令壓制中！'),
    );
  tacEvt(inc, B, 'milestone', '警方搜出躲藏的嫌犯');
}

// 結算警方火力對威脅的壓制與排除
function tacRtfResolve(inc, B, R, activeT, dmg, dt) {
  let down = false;
  for (const t of activeT) {
    const d = dmg.get(t.id) || 0;
    if (d > 0) {
      t.state = 'pinned';
      t.hp = Math.max(0, t.hp - dt * d);
      // 互毆：被警力圍住、體力下降時常會棄械投降／放棄反抗
      const surr = tacRtfIsBrawl(R.mode) && t.hp < 0.45 && rng() < dt * (R.mode === 'fist' ? 0.18 : 0.12);
      if (t.hp <= 0 || surr) {
        t.state = 'down';
        t.hide = 0;
        down = true;
        t.surr = surr ? 1 : 0;
        if (R.mode === 'psych') {
          t.cuffed = 1;
          if (B.psych) {
            if (B.psych.rtfTarget === 'perp') {
              B.psych.perpCuffed = 1;
              B.psych.phase = 'active';
              B.psych.escalated = 0;
              const pfam = B.psych.fams.find((f) => f.type === 'perpetrator');
              if (pfam) {
                pfam.heldBy = 'cuffed';
                pfam.isolated = 1;
                pfam.f = -1;
                pfam.c = 0;
                pfam.speech = '放開我！';
                pfam.speechT = 3;
              }
              B.psych.emo = Math.min(B.psych.emo, 58);
              B.psych.viol = Math.min(B.psych.viol, 20);
              radio(
                inc,
                '警方指揮',
                '施暴方（' +
                  tacNm(B, t.f, t.c) +
                  '）已遭警方壓制上銬帶離現場！現場恢復安全，請救護組進場安撫並評估受害當事人傷勢！',
              );
              tacEvt(inc, B, 'milestone', '警方制伏上銬施暴方，開放救護評估受害者');
            } else {
              B.psych.cuffed = 1;
              B.psych.handedOver = 1;
              B.psych.phase = 'handover';
              B.psych.pat.state = 'cuffed';
              B.psych.pat.f = t.f;
              B.psych.pat.c = t.c;
              if (t.vgx !== undefined) {
                B.psych.pat.vgx = t.vgx;
                B.psych.pat.vgy = t.vgy;
              }
              B.psych.emo = Math.min(B.psych.emo, 55);
              B.psych.viol = Math.min(B.psych.viol, 25);
              radio(
                inc,
                '警方指揮',
                t.nm + '（' + tacNm(B, t.f, t.c) + '）已遭警方壓制上銬控制！現移交救護人員進場執行「強制約束」送醫。',
              );
              tacEvt(inc, B, 'milestone', '警方制伏上銬完成，移交救護人員強制約束');
            }
          } else {
            radio(inc, '警方指揮', t.nm + '（' + tacNm(B, t.f, t.c) + '）已遭警方壓制上銬控制！');
          }
        } else {
          radio(
            inc,
            '警方指揮',
            t.nm +
              '（' +
              tacNm(B, t.f, t.c) +
              '）' +
              (!tacRtfIsBrawl(R.mode)
                ? '已遭警方開火壓制制伏！'
                : R.mode === 'fist'
                  ? surr
                    ? '停止反抗配合蹲伏，已上銬控制！'
                    : '已遭快打警力壓制上銬！'
                  : surr
                    ? '棄械投降，已上銬控制！'
                    : '已遭警方以警棍、電擊槍壓制上銬！'),
          );
          tacEvt(inc, B, 'milestone', t.nm + '已遭制伏');
        }
      }
    } else if (t.state === 'pinned' && !(t.stunT > 0)) t.state = 'active';
  }
  if (down) tacRtfZones(B, true);
}

// 威脅全數排除後：員警急救搬運，霹靂／NPASOG 逐室清場
function tacRtfClearPhase(inc, B, R, ex, dt) {
  if (!R.cleared) {
    R.cleared = 1;
    if (R.mode === 'psych' || R.mode === 'fist') R.sweepDone = 1;
    tacRtfZones(B, true);
    if (R.mode === 'psych') {
      if (B.psych && B.psych.rtfTarget === 'perp') {
        radio(inc, '警方指揮', '施暴方已上銬控制帶離，請救護組安全接觸受害方執行安撫與身體評估！');
        tacEvt(inc, B, 'milestone', '施暴方已控制，開放受害方安全評估');
      } else {
        radio(inc, '警方指揮', '失控患者已上銬控制並警戒中，請救護組立即進入對患者執行「強制約束」並後送就醫！');
        tacEvt(inc, B, 'milestone', '警方控場完成，開放救護組強制約束送醫');
      }
    } else {
      radio(
        inc,
        '警方指揮',
        R.mode === 'fist'
          ? '鬥毆雙方已全數隔開壓制上銬！快打員警協助傷患急救與搬運，消防救護可全面接手！'
          : R.mode === 'brawl'
            ? '互毆雙方已全數控制、器械已扣押！員警協助現場傷患急救與搬運，消防救護全面進場！'
            : '所有武裝威脅已排除！霹靂／NPASOG 持續逐室清場排除殘餘威脅，員警協助現場傷患急救與搬運，消防救護全面進場！',
      );
      tacEvt(
        inc,
        B,
        'milestone',
        R.mode === 'fist' ? '快打警力完成控場，開放救護接手與協助搬運' : '警方排除威脅，進入逐室清場與救援階段',
      );
    }
    for (const q of B.sq)
      if (q.rtfLock) tacRtfUnlock(inc, B, q, '威脅已排除，解除 RTF 隨警鎖控，恢復由消防指揮。', false);
    for (const p of R.pol) {
      p.rtfQ = null;
      p.tgtF = -1;
      p.tgtC = -1;
      p.tgtK = null;
      p.swT = 0;
      p.srT = 0;
      if (!p.carry) p.state = 'clear';
    }
  }
  if (R.mode === 'psych') return;
  for (const p of R.pol) {
    tacRtfNotify(inc, B, R, p);
    if (p.carry > 0) {
      tacRtfCarryOut(inc, B, p, ex, dt, 'clear', '已將民眾搬運出建物交由現場救護人員接手！');
      continue;
    }
    // 員警：優先對傷患急救搬運（特勤專注清場）
    if (p.tier === 'patrol') {
      let bestV = null,
        bestD = 999;
      for (const x of B.cells) {
        if (x.vic <= 0) continue;
        const k = x.f * B.W + x.c;
        if (R.pol.some((o) => o !== p && o.tgtK === k && (o.state === 'aid' || o.state === 'carry'))) continue;
        if (B.sq.some((q) => !q.down && (q.task === 'search' || q.task === 'rtf') && q.f === x.f && q.c === x.c))
          continue;
        const same = x.f === p.f && x.c === p.c,
          pt = same ? null : tacPath(B, p.f, p.c, x.f, x.c);
        if (!same && !pt.length) continue;
        const d = same ? 0 : pt.length;
        if (d < bestD) {
          bestD = d;
          bestV = x;
        }
      }
      if (bestV) {
        const vk = bestV.f * B.W + bestV.c;
        p.tgtK = vk;
        p.state = 'aid';
        p.swT = 0;
        if (bestD === 0) {
          if (p.aidNotified !== vk) {
            p.aidNotified = vk;
            radio(inc, p.cs, '於' + tacNm(B, bestV.f, bestV.c) + '對倒地民眾實施現場止血急救，隨後搬運出建物！');
          }
          tacRtfAid(
            inc,
            B,
            p,
            bestV,
            dt,
            '完成' + tacNm(B, bestV.f, bestV.c) + '傷患急救包紮，正將民眾搬運往出口交給救護！',
          );
        } else {
          p.aidT = 0;
          tacRtfWalk(B, p, bestV.f, bestV.c, dt);
        }
        continue;
      }
    }
    if (!R.sweepDone) {
      let tgt = null;
      if (p.tgtK !== null && !R.swept.has(p.tgtK)) {
        const cx = tacCel(B, Math.floor(p.tgtK / B.W), p.tgtK % B.W);
        if (cx && cx.ty === 'room') tgt = { x: cx, k: p.tgtK };
      }
      if (!tgt) tgt = tacRtfPickSweep(B, R, p);
      if (tgt) {
        p.tgtK = tgt.k;
        p.state = 'sweep';
        if (p.f === tgt.x.f && p.c === tgt.x.c) {
          p.swMax =
            p.tier === 'npasog' || p.tier === 'marine'
              ? 2.1
              : p.tier === 'swat' || p.tier === 'infantry'
                ? 2.7
                : p.tier === 'reserve'
                  ? 3.2
                  : 3.6;
          p.swT += dt;
          if (p.swT >= p.swMax) {
            p.swT = 0;
            R.swept.add(tgt.k);
            p.tgtK = null;
            tgt.x.srch = Math.max(tgt.x.srch, 1);
            if (tgt.x.vic > 0 && p.tier !== 'patrol')
              radio(
                inc,
                p.cs,
                tacNm(B, tgt.x.f, tgt.x.c) +
                  '清場無殘餘威脅，屋內有 ' +
                  tgt.x.vic +
                  ' 名傷患交由員警與救護處置，本組繼續推進清場！',
              );
            if (R.swept.size >= R.sweepTot) {
              R.sweepDone = 1;
              radio(inc, '警方指揮', '全棟 ' + R.sweepTot + ' 處空間已逐室清場完畢，確認各角落均無殘餘威脅！');
              tacEvt(inc, B, 'milestone', '警方全棟逐室清場淨空');
            }
          }
        } else {
          p.swT = 0;
          tacRtfWalk(B, p, tgt.x.f, tgt.x.c, dt);
        }
        continue;
      }
    }
    p.state = 'clear';
    p.swT = 0;
    p.tgtK = null;
  }
}
