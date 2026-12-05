// 火災預防科 · 火災調查：
// 社會矚目（重大火災、有人罹難、地標）或涉及法律責任歸屬（列管場所、工廠、機構、疑似縱火）的火災結案後立案調查。
// 玩家派員（警備車）到現場勘查，返隊後撰寫鑑定報告 1 日；逾期未完成扣評鑑。
// 鑑定出起火原因與延伸發現（住警器、逃生行為等），完成後可選一項與發現有因果關係的宣導，短期降低火場周邊相關案類。
'use strict';
const FI_DUE = 4; // 立案後須完成調查的天數
const FI_LAB = 1; // 現場勘查後撰寫鑑定報告天數
const FI_ACT_D = 2; // 完成調查後選擇宣導活動的期限（日）
const FI_FX_R = 10; // 宣導活動影響半徑（格）
// 宣導活動：k 影響案類；cut 發生率降低比例；dur 處置時間倍率；esc 戰術畫面受困者自行避難機率
// 宣導活動：k 影響案類；cut 發生率降低比例；dur 處置時間倍率；esc 戰術畫面受困者自行避難機率
const FI_ACT = {
  unattended: {
    n: '人離火熄宣導',
    ic: '🍳',
    d: 7,
    cost: 6,
    k: ['cook', 'cookodor', 'mfire'],
    cut: 0.45,
    fx: '周邊煮食不慎、離火未熄與住宅火警減少 45%',
  },
  elec: {
    n: '用電安全宣導（延長線、老舊電線、插頭積塵）',
    ic: '🔌',
    d: 7,
    cost: 10,
    k: ['mfire', 'hifire', 'market', 'fact', 'warehouse', 'dorm'],
    cut: 0.35,
    fx: '周邊住宅、市場與工廠火警減少 35%',
  },
  smoke: {
    n: '住警器宣導安裝',
    ic: '🔔',
    d: 7,
    cost: 12,
    k: ['mfire', 'cook', 'cookodor', 'hifire', 'dorm'],
    cut: 0.2,
    dur: 0.75,
    fx: '住警器提早發現：周邊住宅火警處置時間 -25%，小火及早撲滅（發生 -20%）',
  },
  escape: {
    n: '火場逃生宣導（小火快逃、濃煙關門）',
    ic: '🏃',
    d: 7,
    cost: 8,
    k: ['mfire', 'hifire', 'dorm', 'nursing', 'skyscraper', 'cook'],
    esc: 0.4,
    fx: '周邊火警的受困者有 40% 依宣導自行避難',
  },
  heater: { n: '強制排氣熱水器宣導', ic: '♨', d: 10, cost: 15, k: ['co'], cut: 0.7, fx: '周邊一氧化碳中毒減少 70%' },
  ev: {
    n: '電動車／電動機車充電安全宣導',
    ic: '🛵',
    d: 7,
    cost: 10,
    k: ['evfire', 'carfire', 'mfire'],
    cut: 0.35,
    fx: '周邊電動車、車輛與住宅火警減少 35%',
  },
  solar: {
    n: '太陽能光電設備維護宣導',
    ic: '☀',
    d: 7,
    cost: 8,
    k: ['solarfire'],
    cut: 0.5,
    fx: '周邊太陽能板火警減少 50%',
  },
  incense: {
    n: '祭祀用火安全宣導（神明燈、蚊香、紙錢）',
    ic: '🪔',
    d: 7,
    cost: 6,
    k: ['mfire', 'grassfire'],
    cut: 0.3,
    fx: '周邊住宅火警與雜草火減少 30%',
  },
  arson: {
    n: '防制縱火宣導（照明、監視器、清除堆積物）',
    ic: '🔦',
    d: 7,
    cost: 8,
    k: ['mfire', 'carfire', 'wastefire', 'grassfire'],
    cut: 0.35,
    fx: '周邊住宅、車輛、回收場與雜草火減少 35%',
  },
  butt: {
    n: '菸蒂熄滅宣導',
    ic: '🚬',
    d: 7,
    cost: 5,
    k: ['grassfire', 'mfire', 'wastefire', 'hifire'],
    cut: 0.3,
    fx: '周邊雜草火、住宅與回收場火警減少 30%',
  },
  battery: {
    n: '廢鋰電池回收宣導',
    ic: '🔋',
    d: 7,
    cost: 8,
    k: ['wastefire', 'evfire'],
    cut: 0.45,
    fx: '周邊資源回收場與電動車火警減少 45%',
  },
  gas: {
    n: '瓦斯使用安全宣導（管線、桶裝瓦斯）',
    ic: '🔥',
    d: 7,
    cost: 10,
    k: ['gasblast', 'co', 'mfire'],
    cut: 0.4,
    fx: '周邊氣爆、一氧化碳中毒與住宅火警減少 40%',
  },
  work: {
    n: '工廠動火作業與電氣安全輔導',
    ic: '🏭',
    d: 7,
    cost: 12,
    k: ['fact', 'warehouse', 'chemfire', 'farmfire', 'majorind'],
    cut: 0.35,
    fx: '周邊工廠、倉庫與化工廠火警減少 35%',
  },
  care: {
    n: '機構夜間避難演練',
    ic: '🏥',
    d: 7,
    cost: 10,
    k: ['nursing', 'hospfire'],
    cut: 0.2,
    esc: 0.5,
    fx: '周邊機構與醫院火警減少 20%，受困者 50% 已由人員疏散',
  },
};
// 調查發現（起火原因與延伸發現）→ 對應的宣導活動
const FI_CAUSE = {
  cook_left: { n: '離火未熄：爐火烹煮中人員離開，鍋內食物乾燒起火', a: 'unattended' },
  wire: { n: '電線走火：延長線串接過載、電線老舊絕緣劣化短路', a: 'elec' },
  appl: { n: '電器使用不當：老舊電器長時間通電、插頭積塵導電', a: 'elec' },
  car_elec: { n: '車輛電系改裝不當，線路短路起火', a: 'elec' },
  incense: { n: '神明燈、蚊香等用火引燃周邊可燃物', a: 'incense' },
  burn: { n: '燃燒紙錢、雜物後未確實熄滅，延燒雜草', a: 'incense' },
  butt: { n: '菸蒂未熄滅，引燃垃圾或寢具', a: 'butt' },
  arson: { n: '人為縱火：現場採得助燃劑反應，已移送警方偵辦', a: 'arson' },
  ebike: { n: '電動機車／電池在室內充電時熱失控', a: 'ev' },
  batt: { n: '廢棄鋰電池混入一般回收物，受擠壓後短路起火', a: 'battery' },
  solar: { n: '太陽能板接線盒老化、接點鬆脫產生電弧', a: 'solar' },
  work_hot: { n: '動火作業（焊接、切割）火花引燃，未設專人監火', a: 'work' },
  gas_pipe: { n: '瓦斯管線老舊洩漏，遇火源引爆', a: 'gas' },
  heater: { n: '熱水器裝在密閉空間（陽台加裝窗戶），燃燒不完全', a: 'heater' },
  bath: { n: '罹難者在浴室被發現：未往外逃生，反而躲在室內', a: 'escape' },
  bath_found: { n: '受困者躲進浴室，由搜救人員尋獲送醫', a: 'escape' },
  alarm_ok: { n: '住警器提早發出警報，住戶及時逃生', a: 'smoke' },
  alarm_no: { n: '未裝設住警器，起火後未能及早察覺，錯失逃生時機', a: 'smoke' },
  care: { n: '夜間照護人力不足，行動不便住民疏散緩慢', a: 'care' },
};
// 各案類可能的起火原因
const FI_KCAUSE = {
  cook: ['cook_left'],
  cookodor: ['cook_left'],
  mfire: ['wire', 'appl', 'cook_left', 'incense', 'butt', 'arson', 'ebike'],
  hifire: ['wire', 'appl', 'cook_left', 'butt', 'arson'],
  dorm: ['wire', 'ebike', 'butt'],
  skyscraper: ['wire', 'work_hot'],
  carfire: ['car_elec', 'arson', 'ebike'],
  truckfire: ['car_elec'],
  evfire: ['ebike', 'batt'],
  solarfire: ['solar'],
  wastefire: ['batt', 'butt', 'arson'],
  grassfire: ['butt', 'burn', 'arson'],
  fact: ['work_hot', 'wire'],
  warehouse: ['work_hot', 'wire'],
  farmfire: ['work_hot', 'wire'],
  chemfire: ['work_hot'],
  market: ['wire', 'appl'],
  deptfire: ['wire', 'work_hot'],
  nursing: ['wire', 'appl'],
  hospfire: ['wire', 'appl'],
  gasblast: ['gas_pipe'],
  co: ['heater'],
};
const FI_HOME = ['mfire', 'hifire', 'cook', 'cookodor', 'dorm', 'skyscraper'];
// 責任歸屬類案件（工廠、倉儲、機構等）
const FI_LIAB = [
  'fact',
  'warehouse',
  'wastefire',
  'gasstn',
  'chemfire',
  'farmfire',
  'nursing',
  'dorm',
  'hospfire',
  'deptfire',
  'market',
  'gasblast',
  'evfire',
  'solarfire',
  'tunnel',
  'cargo',
  'ship',
];
function fiEnsure() {
  if (!S.fi) S.fi = { cases: [], fx: [], log: [], nDone: 0, nFail: 0 };
  return S.fi;
}
function fiLog(t) {
  const F = fiEnsure();
  F.log.unshift({ day: S.day, s: t });
  if (F.log.length > 20) F.log.length = 20;
}
// 案件雜湊（不使用模擬亂數，避免影響亂數序列）
const fiH = (inc, n) => (Math.imul((inc.id | 0) + n * 7919, 2654435761) >>> 0) / 4294967296;
// 立案理由
function fiWhy(inc) {
  const Kd = KIND[inc.k];
  if (!Kd || Kd.hoax) return null;
  if (inc.k === 'co') return fiH(inc, 1) < 0.35 ? ['一氧化碳中毒，涉熱水器安裝責任'] : null;
  if (Kd.cls !== '火警') return null;
  const B = inc.tac,
    h = fiH(inc, 1),
    w = [];
  if (B && B.lost > 0) w.push('火災致 ' + B.lost + ' 人罹難');
  if (B && B.lodd > 0) w.push('消防人員殉職');
  if ((Kd.lv || 0) >= 3) w.push('重大火災，社會矚目');
  if (inc.lm) w.push('地標建物起火，媒體關注');
  if (inc.hzSite) w.push('列管場所，涉公共危險物品管理責任');
  else if (FI_LIAB.includes(inc.k) && h < 0.55) w.push('涉及業者／管理權人責任歸屬');
  if (!w.length && (inc.k === 'mfire' || inc.k === 'hifire' || inc.k === 'carfire') && h < 0.08)
    w.push('疑似人為縱火，需會同警方鑑定');
  else if (!w.length && (inc.k === 'mfire' || inc.k === 'cook' || inc.k === 'cookodor') && h < 0.14)
    w.push('鄰里關注，里長要求說明起火原因');
  return w.length ? w : null;
}
// 調查發現：起火原因＋（住宅類）住警器與逃生情形、（機構類）照護人力
function fiFind(inc, why) {
  const f = [],
    h = (n) => fiH(inc, n),
    B = inc.tac;
  let cs = FI_KCAUSE[inc.k] || ['wire'];
  if (why.some((x) => /縱火/.test(x))) cs = ['arson'];
  f.push(cs[Math.floor(h(2) * cs.length)]);
  if (FI_HOME.includes(inc.k)) {
    if (B && B.lost > 0) f.push('bath');
    else if ((B && B.vtot > 0 && h(3) < 0.5) || (!B && h(3) < 0.25)) f.push('bath_found');
    f.push(h(4) < 0.45 ? 'alarm_ok' : 'alarm_no');
  }
  if (inc.k === 'nursing' || inc.k === 'hospfire') f.push('care');
  return f;
}
// 結案時呼叫：符合條件即立案
function fiOnClose(inc) {
  if (TRAIN.inc && TRAIN.inc === inc.id) return;
  fiSaved(inc);
  const w = fiWhy(inc);
  if (!w) return;
  const F = fiEnsure(),
    hi = w.some((x) => /罹難|殉職|矚目|媒體/.test(x));
  F.cases.push({
    id: uid++,
    n: inc.nm || KIND[inc.k].n,
    k: inc.k,
    addr: inc.addr,
    x: inc.x,
    y: inc.y,
    ax: inc.ax,
    ay: inc.ay,
    day: S.day,
    due: S.day + FI_DUE,
    why: w,
    hi: hi ? 1 : 0,
    st: 'open',
    rdy: 0,
    act: '',
    find: fiFind(inc, w),
  });
  msg += '；火災預防科已立案調查（' + w[0] + '）';
}
// 調查完成後可選的宣導（與調查發現有因果關係）
const fiActs = (c) => [...new Set((c.find || ['wire']).map((f) => FI_CAUSE[f].a))];
const fiCase = (id) => (S.fi && S.fi.cases.find((c) => c.id === id)) || null;
// 派員勘查：局本部警備車優先，其次最近的警備車、指揮車；回傳錯誤訊息，成功回傳 ''
function fiInvestigate(id) {
  const c = fiCase(id);
  if (!c) return '找不到調查案件';
  if (c.st !== 'open') return c.n + ' 已完成現場勘查';
  if (S.duties.some((d) => d.fi === id)) return c.n + ' 調查人員已出發';
  const d = /** @type {Duty} */ ({
    id: uid++,
    n: '火災調查：' + c.n,
    code: '警',
    dur: 70,
    rep: 0.5,
    sc: 30,
    x: c.x,
    y: c.y,
    ax: c.ax,
    ay: c.ay,
    left: 1e9,
    unit: null,
    run: 0,
    addr: c.addr,
    fi: id,
  });
  const hq = S.units.filter((u) => u.hq && u.code === '警' && u.st === 'idle');
  let u = null;
  if (hq.length) {
    const p = hq.map((x) => [x, chase(getF(d, modeOf(x.code)), x)]).find((a) => a[1]);
    if (p) {
      u = p[0];
      u._dp = p[1];
    }
  }
  if (!u) u = dutyNearest(d, ['警', '41']);
  if (!u) return '沒有可派遣的待命警備車或指揮車';
  dutyAssign(d, u);
  return '';
}
// 勘查完成 → 撰寫鑑定報告
function fiDutyDone(d) {
  const c = fiCase(d.fi);
  if (!c || c.st !== 'open') return;
  c.st = 'lab';
  c.rdy = S.day + FI_LAB;
  fiLog(c.n + '：現場勘查完成，採證送鑑定，第 ' + c.rdy + ' 日完成報告');
}
// 每日：報告完成、逾期、宣導活動到期
function fiDaily() {
  const F = S.fi;
  if (!F) return;
  for (const c of F.cases) {
    if (c.st === 'lab' && S.day >= c.rdy) {
      c.st = 'act';
      c.actDue = S.day + FI_ACT_D;
      F.nDone++;
      (F.per = F.per || { done: 0, fail: 0, save: 0 }).done++;
      const g = repGain(c.hi ? 2 : 1.2);
      // 縱火案：鑑定結果協助警方鎖定嫌犯破案
      if ((c.find || [])[0] === 'arson') {
        const g2 = repGain(1.5);
        if (typeof hazRel === 'function' && S.hz) hazRel('med', 4);
        fiLog(c.n + '：火調鑑定協助警方鎖定縱火嫌犯，破案（評鑑 +' + g2.toFixed(1) + '）');
      }
      fiLog(c.n + '：鑑定完成，' + FI_CAUSE[(c.find || ['wire'])[0]].n + '（評鑑 +' + g.toFixed(1) + '）');
      msg = '火災調查完成：' + c.n + '，可選擇預防宣導活動';
    } else if (c.st === 'open' && S.day > c.due) {
      c.st = 'fail';
      F.nFail++;
      (F.per = F.per || { done: 0, fail: 0, save: 0 }).fail++;
      const p = c.hi ? 4 : 2;
      S.rep -= p;
      if (typeof hazRel === 'function' && S.hz) {
        hazRel('med', -5);
        hazRel('pol', -3);
      }
      fiLog(c.n + '：逾期未完成調查，遭議會與媒體質疑（評鑑 -' + p + '，媒體信任 -5、議會關係 -3）');
      msg = '火災調查逾期：' + c.n + '（評鑑 -' + p + '）';
    } else if (c.st === 'act' && S.day > c.actDue) {
      c.st = 'done';
      fiLog(c.n + '：未辦理宣導活動，結案');
    }
  }
  if (S.rep <= 0) {
    S.rep = 0;
    S.over = true;
  }
  F.fx = F.fx.filter((f) => S.day <= f.until);
  if (S.day % FI_AWARD_D === 0) fiAward();
  F.cases = F.cases.filter((c) => !(c.st === 'done' || c.st === 'fail') || S.day - c.day < 12);
}
// 選擇宣導活動；回傳訊息
function fiAct(id, a) {
  const c = fiCase(id);
  if (!c || c.st !== 'act') return '';
  if (a === 'none') {
    c.st = 'done';
    fiLog(c.n + '：不辦理宣導，結案');
    return c.n + ' 結案（未辦理宣導）';
  }
  const A = FI_ACT[a];
  if (!A || !fiActs(c).includes(a)) return '';
  const cost = fiCost(A);
  if (S.money < cost) return '經費不足（需 ' + cost + ' 萬）';
  S.money -= cost;
  acctLog('prev', -cost);
  c.st = 'done';
  c.act = a;
  const m = typeof hazMedFx === 'function' ? +hazMedFx().toFixed(2) : 1; // 媒體信任高時願意協助宣傳
  fiEnsure().fx.push({ a, x: c.x, y: c.y, until: S.day + A.d, src: c.n, m });
  if (typeof hazRel === 'function' && S.hz) hazRel('med', 2);
  fiLog(c.n + '：於周邊辦理「' + A.n + '」，為期 ' + A.d + ' 日' + (m !== 1 ? '（媒體協助宣傳 ×' + m + '）' : ''));
  return '已於 ' + c.addr + ' 周邊辦理' + A.n + '（-' + cost + ' 萬，' + A.d + ' 日）';
}
// 宣導效果：位置 (x,y) 上對案類 k 有效的活動
function fiFx(k, x, y) {
  const F = S.fi;
  if (!F || !F.fx.length) return [];
  return F.fx.filter((f) => FI_ACT[f.a].k.includes(k) && Math.abs(f.x - x) + Math.abs(f.y - y) <= FI_FX_R);
}
// 進線時：宣導範圍內的案類有機率不發生（spawn 呼叫，回傳 true 表示取消）
function fiCut(k, c) {
  const fs = fiFx(k, c[0], c[1]);
  if (!fs.length) return false;
  const cut = Math.max(...fs.map((f) => (FI_ACT[f.a].cut || 0) * (f.m || 1)));
  return cut > 0 && rng() < cut;
}
// 案件建立後：早期偵知縮短處置、逃生宣導標記
function fiOnSpawn(inc) {
  const fs = fiFx(inc.k, inc.x, inc.y);
  if (!fs.length) return;
  for (const f of fs) {
    const A = FI_ACT[f.a];
    if (A.dur) inc.dur *= A.dur;
    if (A.esc) inc.fiEsc = Math.max(inc.fiEsc || 0, A.esc);
    if (!(inc.fiFx = inc.fiFx || []).includes(f.a)) inc.fiFx.push(f.a);
  }
}
// 社區夥伴：媒體信任 70 以上時，社區與里長協助場地與動員，宣導費用減半
const fiCost = (A) => (S.hz && S.hz.rel && S.hz.rel.med >= 70 ? Math.ceil(A.cost / 2) : A.cost);
// ── 正面回饋 ──
// 宣導救了一家人：宣導範圍內的住宅火警無人罹難，且住警器或逃生宣導有發揮作用（約一半的案件會被注意到、上新聞）
function fiSaved(inc) {
  const fx = inc.fiFx || [];
  const a = fx.includes('smoke') ? 'smoke' : fx.includes('escape') ? 'escape' : '';
  if (!a || !FI_HOME.includes(inc.k) || (inc.tac && inc.tac.lost > 0) || fiH(inc, 7) >= 0.5) return;
  const F = fiEnsure(),
    g = repGain(1);
  F.nSave = (F.nSave || 0) + 1;
  (F.per = F.per || { done: 0, fail: 0, save: 0 }).save++;
  if (typeof hazRel === 'function' && S.hz) hazRel('med', 3);
  const t =
    a === 'smoke'
      ? '住警器半夜響起，一家人及早逃出，住戶感謝消防局日前到社區宣導'
      : '住戶記得「小火快逃、濃煙關門」，全家在房內關門等待救援，平安獲救';
  fiLog((inc.nm || KIND[inc.k].n) + '：' + t + '（評鑑 +' + g.toFixed(1) + '）');
  msg += '；宣導成效：' + t;
}
// 里長邀請宣導（媒體信任高時，由 hazRelDaily 呼叫）：在市區住宅區免費辦一場
function fiInvite() {
  const c = SPAWNC.filter((p) => inCity(p[0], p[1]));
  if (!c.length) return;
  const p = c[Math.floor(rng() * c.length)],
    a = ['smoke', 'escape', 'unattended', 'elec'][Math.floor(rng() * 4)],
    A = FI_ACT[a],
    m = typeof hazMedFx === 'function' ? +hazMedFx().toFixed(2) : 1;
  fiEnsure().fx.push({ a, x: p[0], y: p[1], until: S.day + A.d, src: '里長邀請', m });
  fiLog('里長邀請到社區辦理「' + A.n + '」（免費，' + A.d + ' 日）');
  msg = '社區夥伴：里長邀請消防局到社區辦理' + A.n;
}
// 金安獎：每 30 日評比一次火災預防成績（只有獎勵，沒有懲罰）
const FI_AWARD_D = 30;
function fiAward() {
  const F = fiEnsure(),
    H = S.hz,
    per = F.per || { done: 0, fail: 0, save: 0 },
    avg = H && H.sites.length ? H.sites.reduce((a, s) => a + s.comp, 0) / H.sites.length : 0.5,
    demo = H ? H.sites.filter((s) => s.demo).length : 0;
  const pts = per.done * 2 + per.save * 2 + demo - per.fail * 3 + (avg >= 0.7 ? 3 : 0);
  /** @type {[string,number,number]|null} */
  const tier = pts >= 10 ? ['特優', 30, 3] : pts >= 5 ? ['優等', 15, 1.5] : null;
  if (tier) {
    S.money += tier[1];
    acctLog('budget', tier[1]);
    const g = repGain(tier[2]);
    if (typeof hazRel === 'function' && H) hazRel('med', 5);
    fiLog('金安獎評比「' + tier[0] + '」：公務預算 +' + tier[1] + ' 萬（評鑑 +' + g.toFixed(1) + '）');
    msg = '🏅 火災預防科獲金安獎「' + tier[0] + '」，公務預算 +' + tier[1] + ' 萬';
  } else fiLog('金安獎評比：本期未獲獎（調查 ' + per.done + ' 件、宣導救援 ' + per.save + ' 件）');
  (F.awards = F.awards || []).push({ day: S.day, tier: tier ? tier[0] : '', pts });
  F.per = { done: 0, fail: 0, save: 0 };
}
// 戰術畫面：受困者依宣導自行避難
function fiTacInit(inc, B) {
  // 住警器宣導：提早發現，起始火勢與煙層較小
  if ((inc.fiFx || []).includes('smoke') && !B.psych) {
    let k = 0;
    for (const x of B.cells)
      if (x.h > 0 || x.s > 0) {
        x.h *= 0.65;
        x.s *= 0.6;
        k++;
      }
    if (k) {
      B.fiAlarm = 1;
      radio(inc, '受理', '住宅警報器提早響起，住戶發現起火即報案，火勢仍在初期。');
    }
  }
  if (!inc.fiEsc) return;
  let n = 0;
  for (const x of B.cells) {
    const v = x.vic || 0;
    for (let i = 0; i < v; i++)
      if (rng() < inc.fiEsc) {
        x.vic--;
        n++;
      }
  }
  if (n) {
    B.vtot = Math.max(0, (B.vtot || 0) - n);
    B.esc = (B.esc || 0) + n;
    B.fiEsc = n;
    radio(
      inc,
      '受理',
      inc.hzDemo && !(inc.fiFx || []).includes('escape')
        ? '業者自衛消防編組已引導 ' + n + ' 名員工疏散至集合點。'
        : '報案人表示：社區日前辦理火場逃生宣導，已有 ' + n + ' 名住戶依「小火快逃、濃煙關門」自行避難。',
    );
  }
}
