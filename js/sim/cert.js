// 教育訓練與證照（科技樹）：開辦課程 → 依全市目標比例送訓（受訓期間離開勤務）→ 結訓提高分隊持證比例 → 定期複訓維持
// 效果：戰略作業速度（certWorkMult）、戰術小組（certTacSq）、預立醫囑門檻與熟練度（certCaseF）、特搜集結（certNapTurn）、
//      出勤車禍（certCrashMult）、訓練名額（教官）、心理負荷消退（心理急救）
'use strict';

const CERT_CAP_BASE = 24; // 消防學校每日開班名額（全課程合計）
const CERT_CAP_INST = 12; // 消防教官全面持證時的額外名額
const CERT_FX_CAP = 0.45; // 單案證照作業加成上限

/** 案類比對：預先編譯正規式 */
const CERT_RX = /** @type {Record<string, RegExp>} */ ({});
for (const c of CERTS)
  for (const f of c.fx || []) for (const r of [f.k, f.m]) if (r && !CERT_RX[r]) CERT_RX[r] = new RegExp(r);

/** 持證比例快取（每日、送訓結訓、政策變更時重建） */
let CERT_FR = /** @type {Record<string, number[]> | null} */ (null);
let CERT_FR_S = /** @type {any} */ (null);

/** 確保證照狀態存在 */
function certEnsure() {
  if (!S.cert || typeof S.cert !== 'object') S.cert = { open: {}, tgt: {}, cnt: {}, pipe: [], last: null };
  const C = S.cert;
  if (!C.open || typeof C.open !== 'object') C.open = {};
  if (!C.tgt || typeof C.tgt !== 'object') C.tgt = {};
  if (!C.cnt || typeof C.cnt !== 'object') C.cnt = {};
  if (!Array.isArray(C.pipe)) C.pipe = [];
  if (!C.due || typeof C.due !== 'object') C.due = {};
  return C;
}

/** 分隊現員 */
function certStaff(si) {
  const H = typeof hrEnsure === 'function' ? hrEnsure() : null;
  return H && H.st[si] ? H.st[si].staff : 0;
}

/** 受訓母數：一般為現員，進階救護證照為 EMT-P 人數 */
function certBase(c, si) {
  return c.pool === 'tp' ? (S.tp && S.tp[si]) || 0 : certStaff(si);
}

/** 分隊持證人數（初任證照＝現員；EMT-P 依人事室；其餘受前置證照人數限制） */
function certCnt(id, si) {
  const c = CERT_BY[id];
  if (!c) return 0;
  if (id === 'emtp') return (S.tp && S.tp[si]) || 0;
  // NAP：特搜分隊全員持證，一般分隊人員須轉調特搜（擴編）才取得
  if (c.usar) return SPOT[si] && /^特/.test(SPOT[si].n) ? certStaff(si) : 0;
  if (c.init && c.pool !== 'tp') return certStaff(si);
  const tp = (S.tp && S.tp[si]) || 0;
  if (c.inP && c.pool === 'tp') return tp;
  const C = certEnsure();
  const raw = (C.cnt[id] && C.cnt[id][si]) || 0;
  // EMT-P 養成內含：EMT-P 人員自動持證，另加一般人員送訓取得者
  return Math.min(raw + (c.inP ? tp : 0), certPool(c, si));
}

/** 可持證上限：受訓母數與各前置證照持證人數取小 */
function certPool(c, si) {
  let p = certBase(c, si);
  for (const q of c.pre) {
    const pc = CERT_BY[q];
    if (!pc || (pc.init && pc.pool !== 'tp')) continue;
    p = Math.min(p, certCnt(q, si));
  }
  return p;
}

/** 分隊持證比例（0～1） */
function certFrac(id, si) {
  if (CERT_FR_S !== S || !CERT_FR) certRebuild();
  const a = CERT_FR && CERT_FR[id];
  return a ? a[si] || 0 : 0;
}

/** 重建持證比例快取 */
function certRebuild() {
  CERT_FR_S = S;
  CERT_FR = {};
  for (const c of CERTS) {
    const a = [];
    for (let si = 0; si < S.nst; si++) {
      const b = certBase(c, si);
      a[si] = b > 0 ? Math.min(1, certCnt(c.id, si) / b) : 0;
    }
    CERT_FR[c.id] = a;
  }
}

/** 快取失效 */
function certDirty() {
  CERT_FR = null;
}

/** 全市持證比例 */
function certCityFrac(id) {
  const c = CERT_BY[id];
  if (!c) return 0;
  let n = 0,
    b = 0;
  for (let si = 0; si < S.nst; si++) {
    n += certCnt(id, si);
    b += certBase(c, si);
  }
  return b > 0 ? n / b : 0;
}

/** 全市持證人數 */
function certTotal(id) {
  let n = 0;
  for (let si = 0; si < S.nst; si++) n += certCnt(id, si);
  return Math.round(n);
}

/** 課程是否已開辦（初任證照與 EMT-P 視為已開辦） */
function certOpened(id) {
  const c = CERT_BY[id];
  if (!c) return false;
  return !!(c.init || c.usar || id === 'emtp' || (c.inP && c.pool === 'tp') || certEnsure().open[id]);
}

/** 可否開辦：前置證照均已開辦 */
function certMissing(id) {
  const c = CERT_BY[id];
  return c ? c.pre.filter((q) => !certOpened(q)) : [];
}

/** 開辦課程（成功回傳空字串） */
function certOpen(id) {
  const c = CERT_BY[id];
  if (!c) return '找不到此證照';
  if (certOpened(id)) return '課程已開辦';
  const miss = certMissing(id);
  if (miss.length) return '須先開辦：' + miss.map((q) => CERT_BY[q].n).join('、');
  const cost = c.open || 0;
  if (S.money < cost) return '經費不足（需 ' + fmtMoney(cost) + '）';
  S.money -= cost;
  if (typeof acctLog === 'function') acctLog('train', -cost);
  const C = certEnsure();
  C.open[id] = 1;
  if (C.tgt[id] === undefined) C.tgt[id] = 1;
  // 輿情用：隊員會在社群分享新開辦的課程
  C.lastOpen = { id, n: String(c.full || c.n).split('（')[0], day: S.day };
  certDirty();
  msg =
    '消防學校開辦「' +
    c.full +
    '」課程，依目標比例每日最多送訓 ' +
    (c.seats || 0) +
    ' 名（每名 ' +
    fmtMoney(c.cost || 0) +
    '、受訓 ' +
    (c.days || 0) +
    ' 天）';
  return '';
}

/** 設定送訓目標等級（0 停辦～3 全面） */
function certSetTgt(id, lv) {
  const c = CERT_BY[id];
  if (!c || !certOpened(id) || (c.init && c.pool !== 'tp') || c.usar || id === 'emtp') return;
  const C = certEnsure();
  C.tgt[id] = Math.max(0, Math.min(CERT_TGT.length - 1, lv | 0));
  const t = CERT_TGT[C.tgt[id]];
  msg =
    c.n +
    ' 送訓目標：' +
    t.n +
    (t.r ? '（全市持證 ' + Math.round(t.r * 100) + '%）' : '，停止送訓' + (c.renew ? '，持證者將逐漸逾期失效' : ''));
}

/** 分隊受訓中（離開勤務）人數：證照課程＋EMT-P 特考養成（由分隊現員報考，受訓期間離開勤務） */
function certAway(si) {
  let n = 0;
  // ARFF 為民航局另行招考，不抽調分隊人力
  if (S.cert && Array.isArray(S.cert.pipe)) for (const p of S.cert.pipe) if (p.si === si && !p.rec) n++;
  if (S.hr && Array.isArray(S.hr.tpPipe)) for (const p of S.hr.tpPipe) if (p.si === si) n++;
  return n;
}

/** 證照效期屆滿時的複訓費（全體持證者 × 初訓費六成） */
function certRefreshFee(id) {
  const c = CERT_BY[id];
  const C = certEnsure();
  if (!c || !C.cnt[id]) return 0;
  let n = 0;
  for (let si = 0; si < S.nst; si++) n += C.cnt[id][si] || 0;
  return Math.round(n * (c.cost || 0) * 0.6);
}

/** 今日開班名額（含消防教官加成） */
function certCap() {
  return CERT_CAP_BASE + Math.round(CERT_CAP_INST * certCityFrac('inst'));
}

/** 每日：結訓、複訓或逾期、依目標送訓、發加給 */
function certDaily() {
  const C = certEnsure();
  certDirty();
  let grad = 0,
    sent = 0,
    spend = 0,
    lapse = 0;
  // 結訓
  C.pipe = C.pipe.filter((p) => {
    if (p.day > S.day) return true;
    const c = CERT_BY[p.id];
    if (c) {
      if (!C.cnt[p.id]) C.cnt[p.id] = [];
      const cur = C.cnt[p.id][p.si] || 0;
      if (cur < certPool(c, p.si)) {
        C.cnt[p.id][p.si] = cur + 1;
        grad++;
      }
    }
    return false;
  });
  // 複訓（證照效期屆滿）：每個效期週期一次付清全體持證者的複訓費（初訓費六成）；
  // 停辦或經費不足則三成持證者逾期失效，一週後再試
  let refresh = 0;
  for (const c of CERTS) {
    if (!c.renew || !C.cnt[c.id]) continue;
    let n = 0;
    for (let si = 0; si < S.nst; si++) n += C.cnt[c.id][si] || 0;
    if (n <= 0) continue;
    if (!(C.due[c.id] > 0)) C.due[c.id] = S.day + c.renew;
    if (S.day < C.due[c.id]) continue;
    const fee = certRefreshFee(c.id);
    if ((C.tgt[c.id] || 0) > 0 && S.money >= fee) {
      S.money -= fee;
      spend += fee;
      refresh += fee;
      C.due[c.id] = S.day + c.renew;
    } else {
      for (let si = 0; si < S.nst; si++) {
        const v = C.cnt[c.id][si] || 0;
        const d = v * 0.3;
        C.cnt[c.id][si] = Math.max(0, v - d);
        lapse += d;
      }
      C.due[c.id] = S.day + 7;
    }
  }
  // 送訓：各課程輪流各派一名（每日起點輪替），直到課程名額或全校名額用完；每名挑「目標差距」最大的分隊
  let cap = certCap();
  const away = new Array(S.nst).fill(0);
  for (const p of C.pipe) if (!p.rec) away[p.si]++;
  const act = CERTS.filter((c) => (C.tgt[c.id] || 0) > 0 && c.seats && c.id !== 'emtp' && certOpened(c.id));
  const used = new Array(act.length).fill(0);
  const inPipe = act.map((c) => {
    const a = new Array(S.nst).fill(0);
    for (const p of C.pipe) if (p.id === c.id) a[p.si]++;
    return a;
  });
  const done = new Array(act.length).fill(false);
  let left = act.length;
  for (let r = 0; cap > 0 && left > 0; r++) {
    const j = (r + S.day) % act.length;
    if (done[j]) continue;
    const c = act[j],
      tr = CERT_TGT[C.tgt[c.id]].r;
    let bi = -1,
      bg = 0.5;
    if (used[j] < (c.seats || 0) && S.money >= (c.cost || 0))
      for (let si = 0; si < S.nst; si++) {
        const have = certCnt(c.id, si) + inPipe[j][si];
        if (have + 1 > certPool(c, si)) continue;
        // 同一分隊同時受訓不超過現員一成五，避免抽空勤務
        if (!c.rec && away[si] >= Math.max(1, Math.floor(certStaff(si) * 0.15))) continue;
        const g = tr * certBase(c, si) - have;
        if (g > bg) {
          bg = g;
          bi = si;
        }
      }
    if (bi < 0) {
      done[j] = true;
      left--;
      continue;
    }
    S.money -= c.cost || 0;
    spend += c.cost || 0;
    C.pipe.push(
      c.rec
        ? { id: c.id, si: bi, day: S.day + (c.days || 1), rec: 1 }
        : { id: c.id, si: bi, day: S.day + (c.days || 1) },
    );
    inPipe[j][bi]++;
    used[j]++;
    // 特考招募不佔消防學校名額
    if (!c.rec) {
      away[bi]++;
      cap--;
    }
    sent++;
  }
  if (spend > 0 && typeof acctLog === 'function') acctLog('train', -Math.round(spend));
  // 專業加給
  let pay = 0;
  for (const c of CERTS) if (c.pay && !c.init) pay += certTotal(c.id) * c.pay;
  pay = Math.round(pay);
  if (pay > 0 && S.money >= pay) {
    S.money -= pay;
    if (typeof acctLog === 'function') acctLog('certPay', -pay);
  }
  C.last = {
    day: S.day,
    grad,
    sent,
    spend: Math.round(spend),
    pay,
    lapse: Math.round(lapse),
    refresh: Math.round(refresh),
  };
  certDirty();
  return C.last;
}

/** 案類是否符合證照效果條目 */
function certFxHit(f, inc, Kd) {
  if (f.k) return CERT_RX[f.k].test(inc.k);
  // 依主訴差分代碼（例如小兒 p*）
  if (f.m) {
    const M = inc.pm && inc.pm.cc !== undefined ? MED[inc.pm.cc] : null;
    return !!(M && M.dx && CERT_RX[f.m].test(M.dx));
  }
  if (f.f) return !!Kd[f.f];
  if (f.c) return Kd.cls === f.c;
  return false;
}

/** 戰略作業速度加成：到場車輛所屬分隊的持證比例 × 證照效果 */
function certWorkMult(inc) {
  const Kd = KIND[inc.k];
  if (!Kd) return 1;
  const us = onScene(inc).filter(
    (u) => (u.st === 'work' || u.st === 'tx') && typeof u.si === 'number' && u.si >= 0 && u.si < S.nst && !u.ma,
  );
  if (!us.length) return 1;
  let sum = 0;
  for (const c of CERTS) {
    if (!c.fx || !certOpened(c.id)) continue;
    let w = 0;
    for (const f of c.fx) if (f.w > w && certFxHit(f, inc, Kd)) w = f.w;
    if (!w) continue;
    let cov = 0;
    for (const u of us) cov += certFrac(c.id, u.si);
    sum += (w * cov) / us.length;
  }
  return 1 + Math.min(CERT_FX_CAP, sum);
}

/** 戰術小組加成：{ w 作業倍率, t 移動與作業時間倍率 } */
function certTacSq(u, ty) {
  if (!u || typeof u.si !== 'number' || u.si < 0 || u.si >= S.nst || u.ma || u.trainee) return { w: 1, t: 1 };
  let s = 0;
  for (const c of CERTS) {
    const v = c.tac && c.tac[ty];
    if (v && certOpened(c.id)) s += v * certFrac(c.id, u.si);
  }
  s = Math.min(0.35, s);
  return { w: 1 + s, t: 1 / (1 + s * 0.5) };
}

/**
 * 醫囑熟練度：現場救護車所屬分隊此證照持證比例
 * 門檻證照：未開辦 0.5、全員持證 1；加成證照（bonus）：未開辦 1、全員持證 1.25
 */
function certCaseF(id, units, bonus) {
  if (!id || !CERT_BY[id]) return 1;
  if (!certOpened(id)) return bonus ? 1 : 0.5;
  const amb = units.filter(
    (u) =>
      (u.code === '91' || u.code === '95' || u.code === '99') && typeof u.si === 'number' && u.si >= 0 && u.si < S.nst,
  );
  if (!amb.length) return 1;
  let cov = 0;
  for (const u of amb) cov += certFrac(id, u.si);
  cov /= amb.length;
  return bonus ? 1 + 0.25 * cov : 0.5 + 0.5 * cov;
}

/** 特搜集結時間倍率（NAP 認證） */
function certNapTurn(u) {
  if (typeof u.si !== 'number' || u.si < 0 || u.si >= S.nst || typeof hrUsarFrac !== 'function') return 1;
  return 1 - 0.35 * hrUsarFrac();
}

/** 出勤車禍機率倍率（安全官） */
function certCrashMult() {
  return certOpened('iso') ? 1 - 0.3 * certCityFrac('iso') : 1;
}
