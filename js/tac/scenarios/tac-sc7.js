// 戰術指揮：擴充成熟機制場景（積水抽水、爆裂物／可疑包裹、持械互毆 RTF、山區搜救／失蹤協尋／登山失溫、
// 肢體／機具受困、儲能貨櫃鋰電池火警、高樓鷹架崩塌、夜市瓦斯連環氣爆、地下捷運毒化縱火複合事件）
'use strict';

Object.assign(TACK, {
  // 7 個既有案件類納入戰術指揮
  flood: { f: [1, 1], lay: 'yard', yard: 'water', k: [3, 3], b: 0, out: 1, nofire: 1, sc: 'water', wmode: 'flood' },
  hazmat: { f: [1, 1], lay: 'yard', yard: 'plaza', k: [3, 3], b: 0, out: 1, nofire: 1, sc: 'eod' },
  brawl: {
    f: [1, 1],
    lay: 'open',
    k: [3, 3],
    b: 0,
    nofire: 1,
    sc: 'rtf',
    rmode: 'fist',
    site: 'shop',
    kinds: ['lobby', 'shop', 'food', 'store'],
  },
  polinj: {
    f: [1, 1],
    lay: 'yard',
    yard: 'road',
    k: [2, 2],
    b: 0,
    out: 1,
    nofire: 1,
    sc: 'rtf',
    rmode: 'fist',
    polinj: 1,
    site: 'road',
  },
  armedfight: {
    f: [1, 1],
    lay: 'open',
    k: [3, 3],
    b: 0,
    nofire: 1,
    sc: 'rtf',
    rmode: 'brawl',
    site: 'shop',
    kinds: ['lobby', 'shop', 'food', 'store'],
  },
  mrescue: { f: [1, 1], lay: 'yard', yard: 'sar', k: [3, 3], b: 0, out: 1, nofire: 1, sc: 'sar', sarmode: 'mrescue' },
  search: { f: [1, 1], lay: 'yard', yard: 'sar', k: [3, 3], b: 0, out: 1, nofire: 1, sc: 'sar', sarmode: 'search' },
  hypothermia: { f: [1, 1], lay: 'yard', yard: 'sar', k: [3, 3], b: 0, out: 1, nofire: 1, sc: 'sar', sarmode: 'hypo' },
  stuck: { f: [1, 1], lay: 'yard', yard: 'csite', k: [2, 3], b: 0, out: 1, nofire: 1, sc: 'crane', mach: 1, stuck: 1 },
  // 4 個全新複合案類
  bessfire: { f: [1, 1], lay: 'yard', yard: 'cargo', k: [3, 3], b: 0, out: 1, sc: 'cargo', bess: 1 },
  scaffold: { f: [6, 10], lay: 'corridor', k: [3, 3], b: 0, nofire: 1, sc: 'ledge', scaff: 1 },
  nightmkt: { f: [1, 1], lay: 'yard', yard: 'nightmkt', k: [3, 3], b: 0, out: 1, sc: 'nightmkt', secs: 'nightmkt' },
  subchem: { f: [1, 1], lay: 'yard', yard: 'rail', k: [3, 4], b: 0, out: 1, sc: 'rail', mrt: 1, subchem: 1 },
});

Object.assign(TAC_SCY, { sar: 1, nightmkt: 1 });
// 徒手鬥毆依報案地點換場景（KTV、夜市、路口街頭、公園／廣場／廟口；其餘為店面大廳）
TAC_VAR.brawl = [
  [/KTV|酒店|夜店|酒吧|包廂/, { lay: 'corridor', k: [3, 3], site: 'ktv', kinds: ['ktv', 'ktv', 'lobby', 'bath'] }],
  [/夜市|熱炒|小吃|攤/, { lay: 'yard', yard: 'nightmkt', out: 1, site: 'nightmkt' }],
  [/路口|街頭|馬路|巷口|停車場|行車/, { lay: 'yard', yard: 'road', out: 1, site: 'road' }],
  [/公園|廣場|廟口/, { lay: 'yard', yard: 'plaza', out: 1, site: 'plaza' }],
];
// 警方轉報衝突受傷：預設為路口街頭，若報案提及店門／商場／廣場則切換對應場地
TAC_VAR.polinj = [
  [
    /店門|商店|超商|騎樓|餐廳/,
    { lay: 'open', out: 0, yard: undefined, k: [3, 3], site: 'shop', kinds: ['lobby', 'shop', 'food', 'store'] },
  ],
  [/公園|廣場|廟口/, { lay: 'yard', yard: 'plaza', out: 1, site: 'plaza' }],
];
// 持械互毆依報案地點換場景（site 決定雙方手上的器械）：工地、路口街頭、夜市、廟口廣場、KTV 包廂；其餘為商場店面
TAC_VAR.armedfight = [
  [/工地/, { lay: 'yard', yard: 'csite', out: 1, site: 'csite' }],
  [/路口|街頭|馬路|巷口|停車場/, { lay: 'yard', yard: 'road', out: 1, site: 'road' }],
  [/夜市/, { lay: 'yard', yard: 'nightmkt', out: 1, site: 'nightmkt' }],
  [/廟口|廟會|陣頭/, { lay: 'yard', yard: 'plaza', out: 1, site: 'plaza', temple: 1 }],
  [/廣場/, { lay: 'yard', yard: 'plaza', out: 1, site: 'plaza' }],
  [/KTV|酒店|夜店|包廂/, { lay: 'corridor', k: [3, 4], site: 'ktv', kinds: ['ktv', 'ktv', 'ktv', 'bath', 'lobby'] }],
];
Object.assign(TAC_RK, {
  trail: { n: '登山步道', fk: 0.1, sr: 0.7 },
  woods: { n: '密林坡地', fk: 0.3, sr: 1.4 },
  ravine: { n: '深谷溪溝', fk: 0.1, sr: 1.6 },
  cliff: { n: '斷崖陡坡', fk: 0.1, sr: 1.3 },
  hut: { n: '山屋涼亭', fk: 0.4, sr: 0.6 },
  ridge: { n: '稜線鞍部', fk: 0.2, sr: 1.1 },
  stall: { n: '夜市攤位', fk: 1.2, sr: 0.9 },
  stallr: { n: '氣爆攤區', fk: 1.3, sr: 1.3 },
  eodbox: { n: '可疑包裹區', fk: 0.1, sr: 0.5 },
  bess: { n: '儲能電池櫃', fk: 1.6, sr: 1 },
});
Object.assign(TAC_YFU, {
  trail: 0,
  woods: 0.3,
  ravine: 0,
  cliff: 0,
  hut: 0.4,
  ridge: 0.2,
  stall: 1.1,
  stallr: 1.2,
  eodbox: 0,
  bess: 1.7,
});

// ===== 版面：山區搜救（sar）、夜市攤販區（nightmkt） =====
function tacSc7Lay(T, K, L, add, room, cuts, R) {
  const { lanes, row } = tacLayKit(L, add, room, cuts, /shopf|hut/);
  if (T.yard === 'sar') {
    L.GW = 4.4 + K * 0.35;
    L.GH = 3.3;
    const sm = T.sarmode || 'mrescue';
    L.var = sm;
    L.varN = { mrescue: '山谷步道與斷崖', search: '郊山步道林區', hypo: '高海拔稜線山屋' }[sm];
    const y1 = 0.52,
      y2 = 1.35,
      y3 = 2.3;
    lanes(0, L.GW, 0, y1); // 北側登山口產業道路
    row(y1, y2, (i, n) => (i === Math.floor(n / 2) ? 'trail' : sm === 'hypo' && i === 0 ? 'hut' : 'woods'), 0.85, 1.25);
    row(
      y2,
      y3,
      (i, n) =>
        sm === 'hypo'
          ? i === Math.floor(n / 2)
            ? 'hut'
            : 'ridge'
          : i === Math.floor(n / 2)
            ? 'trail'
            : i === n - 1
              ? 'ravine'
              : 'woods',
      0.85,
      1.25,
    );
    row(
      y3,
      L.GH,
      (i, n) =>
        sm === 'mrescue' && i === Math.floor(n / 2)
          ? 'cliff'
          : sm === 'hypo'
            ? 'ridge'
            : i === 0
              ? 'hut'
              : i === n - 1
                ? 'cliff'
                : 'ravine',
      0.9,
      1.35,
    );
    return true;
  }
  if (T.yard === 'nightmkt') {
    L.GW = 4.4 + K * 0.35;
    L.GH = 3.3;
    L.var = 'nightmkt';
    L.varN = '觀光夜市主街';
    const y1 = 0.55,
      y2 = 1.35,
      y3 = 1.9,
      y4 = 2.75;
    const isExp = T.sc === 'nightmkt';
    lanes(0, L.GW, 0, y1); // 北側外圍道路
    row(y1, y2, (i) => (isExp && i === 1 ? 'stallr' : 'stall'), 0.78, 1.15);
    lanes(0, L.GW, y2, y3); // 夜市中央步行街
    row(y3, y4, (i, n) => (isExp && i === Math.floor(n / 2) ? 'stallr' : 'stall'), 0.78, 1.15);
    lanes(0, L.GW, y4, L.GH); // 南側外圍道路
    return true;
  }
  return false;
}

// ===== 初始化：eod / sar / nightmkt =====
function tacSc7Init(inc, B, T, put, seed) {
  const sc = T.sc,
    R = rng,
    N = B.L.N,
    rooms = N.filter((n) => n.ty === 'room' && !n.court);
  const cel = (f, c) => tacCel(B, f, c),
    pk = (a) => a[Math.floor(R() * a.length)];
  if (sc === 'eod') {
    B.lk.clear();
    B.cd.clear();
    tacSc3Sides(B, {
      e: { road: 2, big: true, nm: '廣場道路' },
      w: { road: 2, big: true, nm: '廣場道路' },
      n: { road: 2, big: true, nm: '幹道' },
      s: { road: 2, big: true, nm: '幹道' },
    });
    const cand = rooms.filter((n) => n.kind === 'venue' || n.kind === 'crowd' || n.kind === 'stage');
    const pkg = pk(cand.length ? cand : rooms);
    pkg.kind = 'eodbox';
    cel(0, pkg.c).k = 'eodbox';
    B.eod = { c: pkg.c, found: 0, disarm: 0, disarmed: 0, polCall: 0, warnT: 0 };
    for (const n of rooms) {
      const x = cel(0, n.c);
      x.sl = 2;
      x.srch = 1;
      if (n.c !== pkg.c && (n.kind === 'crowd' || n.kind === 'venue' || n.kind === 'gate')) x.crowd = 0.55 + R() * 0.3;
    }
    B.of = 0;
    B.oc = pkg.c;
    B.sc.brief =
      inc && inc.drillKind === 'uxo'
        ? '城鎮韌性演習・無人機撞擊（UXO 未爆彈）：模擬自殺式無人機墜落撞擊' +
          tacNm(B, 0, pkg.c) +
          '，殘骸中發現未引爆彈頭（UXO）！請立即「劃設管制區」與「人潮疏導」，派消防機器人（履）或化災組（51）遠距「化物辨識」確認未爆彈特徵，隨後由警方／軍方防爆小組進場拆解，幫浦車外圍防護。'
        : '爆裂物／可疑包裹查處：民眾通報' +
          tacNm(B, 0, pkg.c) +
          '發現無人看管的可疑包裹並傳出異常滴答聲。請先「劃設管制區」與「人潮疏導」淨空圍觀群眾，再派消防機器人（履）或化災組（51）執行「化物辨識」遠距偵檢確認爆裂物特徵，隨後由刑事局防爆小組進場拆解，幫浦車於外圍待命警戒。';
    B.sc.done =
      inc && inc.drillKind === 'uxo'
        ? '無人機撞擊未爆彈（UXO）已完成遠距偵檢並由防爆小組安全拆解排除'
        : '可疑包裹已完成偵檢並由警方防爆小組安全拆解排除';
    return true;
  }
  if (sc === 'sar') {
    B.lk.clear();
    B.cd.clear();
    const sm = T.sarmode || 'mrescue';
    tacSc3Sides(B, {
      n: { road: 2, big: false, nm: '登山口產業道路' },
      s: { road: 0, big: false, nm: '深山稜線' },
      e: { road: 0, big: false, nm: '林地邊坡' },
      w: { road: 0, big: false, nm: '林地邊坡' },
    });
    B.hyd = null;
    B.sar = { mode: sm, temp: sm === 'hypo' ? 4 : 16, found: 0, droneBonus: 0 };
    for (const x of B.cells)
      if (x.ty === 'room') {
        x.srch = 0;
        x.sl = 0;
      }
    let vt = 0;
    const pickR = (fn) => {
      const a = rooms.filter(fn);
      return a.length ? pk(a) : pk(rooms);
    };
    if (sm === 'mrescue') {
      const cl = pickR((n) => n.kind === 'cliff');
      put(0, cl.c, 1, 0.68 + R() * 0.15, 1);
      cel(0, cl.c).ledge = 2;
      vt++;
      const rv = pickR((n) => n.kind === 'ravine' || n.kind === 'woods');
      if (rv && rv.c !== cl.c) {
        const x = cel(0, rv.c);
        x.hid = 1;
        x.vh = 0.72 + R() * 0.12;
        x.srch = 0;
        x.sl = 0;
        vt++;
      }
      B.oc = cl.c;
      B.sc.brief =
        '山區搜救：登山客回報同伴滑落' +
        tacNm(B, 0, cl.c) +
        '（懸掛受困，須救助組「繩索救援」或近接搶救），另有同行者迷途失聯於深谷密林中。善用熱顯像儀（TIC）、無人機與搜救犬分區搜索，並注意山區低溫失溫。';
      B.sc.done = '山區受困與失聯登山客皆已尋獲並安全撤出送醫';
    } else if (sm === 'search') {
      const cnt = tacRint(1, 2);
      const pool = rooms
        .filter((n) => n.kind === 'woods' || n.kind === 'ravine' || n.kind === 'hut')
        .sort(() => R() - 0.5);
      for (let i = 0; i < cnt; i++) {
        const o = pool[i] || pk(rooms),
          x = cel(0, o.c);
        x.hid = (x.hid || 0) + 1;
        x.vh = 0.78 + R() * 0.14;
        x.srch = 0;
        x.sl = 0;
        vt++;
        if (i === 0) B.oc = o.c;
      }
      B.sc.brief =
        '失蹤協尋：民眾於郊山林區失聯多時（研判 ' +
        vt +
        ' 名待尋），現場無明顯定位訊號。請將各小組分散至密林、步道、山屋與溪溝執行「初期搜索」與「次級搜索」（特搜搜救犬、無人機與 TIC 可大幅加速尋獲），發現後即時評估送醫。';
      B.sc.done = '失蹤民眾已尋獲並安全護送下山';
    } else {
      // hypothermia
      const cnt = tacRint(1, 2);
      const pool = rooms
        .filter((n) => n.kind === 'ridge' || n.kind === 'hut' || n.kind === 'woods')
        .sort(() => R() - 0.5);
      for (let i = 0; i < cnt; i++) {
        const o = pool[i] || pk(rooms);
        put(0, o.c, 1, 0.52 + R() * 0.14, i === 0 ? 1 : 0);
        const x = cel(0, o.c);
        x.hypo = 1;
        if (i === 0) B.oc = o.c;
        vt++;
      }
      B.sc.brief =
        '登山失溫：高海拔氣溫驟降（約 4°C），' +
        vt +
        ' 名登山客出現重度失溫、意識模糊！體溫持續快速下滑，請立即派員接觸執行「醫療處置」保暖復溫（現場具鋁毯／烤燈升級車輛可顯著減緩惡化），穩定後搬運下山後送。';
      B.sc.done = '失溫登山客已完成復溫穩定並安全後送';
    }
    B.of = 0;
    B.vtot = vt;
    return true;
  }
  if (sc === 'nightmkt') {
    B.lk.clear();
    B.cd.clear();
    tacSc3Sides(B, {
      n: { road: 2, big: true, nm: '外圍幹道' },
      s: { road: 2, big: true, nm: '夜市入口道路' },
      e: { road: 2, big: false, nm: '巷道' },
      w: { road: 2, big: false, nm: '巷道' },
    });
    const blast = rooms.filter((n) => n.kind === 'stallr'),
      stalls = rooms.filter((n) => n.kind === 'stall');
    const secSide = T.secSide; // 'e' 東段起爆核心 / 'w' 西段延燒與人潮
    const o = blast[0] || rooms[0];
    B.of = 0;
    B.oc = o.c;
    if (secSide === 'w') {
      // 西段：鄰近攤位延燒、密集受驚人潮待疏導、1 處倒塌壓傷與 1 支過熱瓦斯桶
      if (blast[0]) {
        const x = cel(0, blast[0].c);
        x.h = 0.44 + R() * 0.14;
        x.s = 0.62;
        x.rub = 1;
        x.srch = 0;
        x.sl = 0;
        put(0, blast[0].c, 1, 0.62 + R() * 0.2, 1);
        x.pin = 1;
      }
      for (const n of stalls.slice(0, 4)) {
        const x = cel(0, n.c);
        if (R() < 0.5) x.h = 0.3 + R() * 0.18;
        x.crowd = 0.62 + R() * 0.22;
        if (R() < 0.55) put(0, n.c, 1, 0.72 + R() * 0.18, 1);
      }
      const gCell = stalls[0] || o;
      B.gas = gCell.c;
      B.gasF = 0;
      B.gasK = 1;
      B.gasOut = 0;
      seed(20);
      B.sc.brief =
        '夜市瓦斯連環氣爆・西段：氣爆波及西段攤商延燒且大量逛街民眾驚慌推擠，另有過熱瓦斯桶待降溫搬離。請同步「人潮疏導」、射水侷限延燒並救出受傷民眾。';
    } else {
      for (const n of blast) {
        const x = cel(0, n.c);
        x.h = 0.58 + R() * 0.15;
        x.s = 0.72;
        x.rub = 1;
        x.srch = 0;
        x.sl = 0;
        put(0, n.c, tacRint(1, 2), 0.55 + R() * 0.22, 1);
        x.pin = 1;
      }
      for (const n of stalls.slice(0, 3)) {
        const x = cel(0, n.c);
        if (R() < 0.45) x.h = 0.28 + R() * 0.18;
        x.crowd = 0.5 + R() * 0.25;
        if (R() < 0.5) {
          put(0, n.c, 1, 0.7 + R() * 0.2, 1);
        }
      }
      // 瓦斯鋼瓶＋天然氣管線殘火
      const gCell = blast[1] || stalls[0] || o;
      B.gas = gCell.c;
      B.gasF = 0;
      B.gasK = 1;
      B.gasOut = 0;
      B.gasL = { f: 0, c: o.c, t: 180 };
      B.chem = Object.assign({}, TAC_SCCHEM.lpg, { tox: 0, vap: 0 });
      B.chemK = 1;
      B.blasted = 1;
      B.leak = { f: 0, c: o.c, on: 1 };
      seed(25);
      B.sc.brief =
        '夜市攤販瓦斯連環氣爆' +
        (secSide === 'e' ? '・東段' : '') +
        '：' +
        tacNm(B, 0, o.c) +
        '發生桶裝瓦斯氣爆並引發連環火警，攤架倒塌壓傷民眾且現場人潮混亂、另有過熱瓦斯桶待冷卻搬離！請同步射水壓制火勢、降溫後「搬離瓦斯桶」與「止漏」關斷氣源，並派員「人潮疏導」、支撐破壞救出壓傷民眾。';
    }
    B.sc.done = '夜市瓦斯氣爆火勢撲滅、鋼瓶安全移除且所有傷患皆已救出後送';
    return true;
  }
  return false;
}

// ===== 後處理（bessfire / scaffold / stuck / subchem） =====
function tacSc7Post(inc, B, T, seed) {
  const k = inc.k,
    R = rng,
    N = B.L.N,
    rooms = N.filter((n) => n.ty === 'room' && !n.court);
  const cel = (f, c) => tacCel(B, f, c),
    pk = (a) => a[Math.floor(R() * a.length)];
  let d = 0;
  if (k === 'bessfire') {
    B.bess = { reign: 0, coolT: 0 };
    B.pwScn = 1;
    const conts = rooms.filter((n) => n.kind === 'cont');
    for (const n of conts) {
      n.kind = 'bess';
      const x = cel(0, n.c);
      x.k = 'bess';
      x.li = 1;
      x.fu = 1.8;
      x.deep = 1;
    }
    const o = conts.find((n) => n.c === B.oc) || conts[0];
    if (o) {
      const x = cel(0, o.c);
      x.h = 0.65;
      x.s = 0.88;
      x.li = 1;
      x.o2 = 13;
    }
    B.dg = null;
    B.sc.brief =
      '儲能貨櫃／大型鋰電池倉儲火警：' +
      tacNm(B, 0, B.oc) +
      '發生鋰電池熱失控起火，產生大量高溫氟化氫毒煙並極易復燃及延燒相鄰電池櫃！請通知電力公司切斷儲能站高壓電（側欄），以消防機器人（履）、車頂砲塔與大水量多線持續冷卻降溫，嚴防火勢竄入鄰櫃與爆燃。';
    B.sc.done = '儲能貨櫃熱失控已徹底冷卻控制，殘火監測無復燃';
    return d;
  }
  if (k === 'scaffold') {
    // 雙威脅：高樓外牆懸空工人（原本 ledge）＋ 1F 崩塌鷹架瓦礫壓傷（需支撐＋破壞救援）
    const r1 = rooms.filter((n) => n.wins && n.wins.length);
    const g0 = pk(r1.length ? r1 : rooms);
    const gx = cel(B.bf, g0.c);
    gx.rub = 1;
    gx.sl = 0;
    gx.srch = 0;
    const addN = tacRint(1, 2);
    gx.vic = (gx.vic || 0) + addN;
    gx.pin = (gx.pin || 0) + addN;
    gx.vh = 0.58 + R() * 0.15;
    gx.rep = 1;
    d += addN;
    B.sc.brief =
      '高樓鷹架崩塌：外牆施工鷹架局部崩塌，1F ' +
      tacNm(B, B.bf, g0.c) +
      '瓦礫下壓住 ' +
      addN +
      ' 名工人（須「架設支撐」後「破壞救援」），同時 ' +
      tacFlr(B, B.of) +
      ' ' +
      tacNm(B, B.of, B.oc) +
      '外牆尚有 1 名工人懸空搖搖欲墜（須立即架設「救生氣墊」，並以雲梯或「繩索救援」搶救）！';
    B.sc.done = '懸空與受困瓦礫下之施工人員皆已安全救出送醫';
    return d;
  }
  if (k === 'stuck') {
    B.mach = 1;
    B.pwScn = 1;
    for (const n of rooms)
      if (n.kind === 'debris') {
        n.kind = 'mach';
        const x = cel(0, n.c);
        x.rub = 0;
        x.k = '';
        x.stab = 1;
        if (!(x.vic > 0)) {
          x.vic = 1;
          x.vh = 0.66;
          x.rep = 1;
          d += 1;
        }
        x.pin = 1;
        x.vic = Math.min(x.vic, 1);
        B.oc = n.c;
      }
    for (const n of rooms)
      if (n.kind !== 'mach') {
        const x = cel(0, n.c);
        x.rub = 0;
        if (x.vic) {
          d -= x.vic;
          x.vic = 0;
          x.pin = 0;
          x.rep = 0;
        }
      }
    B.sc.brief =
      '肢體／機具受困：民眾肢體卡入' +
      tacNm(B, 0, B.oc) +
      '大型機具齒輪縫隙動彈不得。請先通知斷電上鎖（LOTO，側欄）防止機具誤動，同步給予「醫療處置」止血止痛，確認斷電後由救助組以破壞器材細部拆解脫困。';
    B.sc.done = '機具已安全拆解，受困民眾脫困並交救護送醫';
    return d;
  }
  if (k === 'subchem') {
    // 地下捷運毒化／縱火複合：軌道第三軌帶電＋列車傷患＋刺激性／毒性化學品釋放＋車廂局部起火
    const rcars = rooms.filter((n) => n.kind === 'rcar');
    const src = pk(rcars.length ? rcars : rooms);
    const cnm = pk(['氯氣', '氨氣', '鹽酸']);
    B.chem = Object.assign({}, TAC_CHEM.find((c) => c.n === cnm) || { n: cnm, lv: 2 }, { vap: 1 });
    B.chemK = 0;
    B.leak = { f: 0, c: src.c, on: 1 };
    const sx = cel(0, src.c);
    if (R() < 0.7) {
      sx.h = 0.42;
      sx.s = 0.65;
    }
    for (const n of rooms)
      if (n.kind === 'rcar' || n.kind === 'loco') {
        const x = cel(0, n.c);
        if (x.vic > 4) {
          const cut = x.vic - 4;
          x.vic = 4;
          d -= cut;
        }
      }
    if (typeof seed === 'function') seed(55);
    B.sc.brief =
      '地下捷運毒化／縱火複合事件：捷運列車於月台旁遭釋放不明有毒氣體' +
      (sx.h > 0.1 ? '並引燃車廂火勢' : '') +
      '，多名乘客昏迷嗆傷且部分受困車廂！請先通知捷運第三軌斷電（側欄）、上風處開設除污站，派化災組（51）或毒化災應變隊「化物辨識」與「止漏」，同步壓制火勢、搜救除污後送。';
    B.sc.done = '地下捷運火勢與毒化洩漏已排除，所有乘客除污檢傷後送完畢';
    return d;
  }
  return d;
}

// ===== 每幀更新 =====
function tacSc7Step(inc, B, dt) {
  // 1) 爆裂物／可疑包裹：偵檢完成後由防爆小組自動拆解
  if (B.eod) {
    const E = B.eod;
    if (E.found && !E.disarmed) {
      const crowdLeft = B.cells.some((x) => (x.crowd || 0) > 0.3);
      E.pol = inc.pol;
      // 爆裂物拆解由刑事局防爆小組（隨警方出動）執行：警方未到場前只能偵檢、劃設管制區與疏導
      if (inc.pol < 2) {
        if (inc.pol === 0 && typeof callPol === 'function') callPol(inc);
        if (!(E.polW > S.t)) {
          E.polW = S.t + 25;
          radio(
            inc,
            '指揮官',
            '已確認爆裂物特徵，拆解須由刑事局防爆小組執行（隨警方出動' +
              (inc.pol === 1 ? '，' + tacRS(inc.polT) + '到場' : '') +
              '），消防維持管制區外警戒，任何人不得接近。',
          );
        }
      } else if (B.zone && !crowdLeft) {
        E.disarm = Math.min(1, E.disarm + dt / 24);
        if (E.disarm >= 1) {
          E.disarmed = 1;
          radio(inc, '防爆小組', '刑事局防爆小組已完成水砲破壞與引信拆除，確認無二次爆裂物威脅！');
          tacEvt(inc, B, 'milestone', '爆裂物安全拆解完成');
        }
      } else if (!(E.warnT > S.t)) {
        E.warnT = S.t + 22;
        radio(inc, '防爆小組', '等待現場淨空：請完成「劃設管制區」與「人潮疏導」，防爆小組方可執行拆解作業！');
      }
    }
  }

  // 2) 山區搜救／失蹤協尋／登山失溫
  if (B.sar) {
    const warmLv = onScene(inc).reduce(
      (m, u) => Math.max(m, u.st === 'work' && u.vstats ? u.vstats.warmthLv || 0 : 0),
      0,
    );
    const hasDrone = onScene(inc).some((u) => u.st === 'work' && u.vstats && u.vstats.drone);
    if (hasDrone && !B.sar.droneBonus) {
      B.sar.droneBonus = 1;
      for (const x of B.cells)
        if (x.hid > 0 && !x.rep) {
          x.rep = 1;
          radio(inc, '無人機組', '熱顯像無人機空拍偵得微弱熱源訊號，標記疑似位置於' + tacNm(B, 0, x.c) + '！');
          tacEvt(inc, B, 'milestone', '無人機空拍標記熱源');
        }
    }
    for (const x of B.cells) {
      if (x.hypo && x.vic > 0) {
        const cared = tacCared(x);
        const warmM = warmLv >= 3 ? 0.38 : warmLv >= 2 ? 0.58 : 1;
        if (cared) x.vh = Math.min(0.95, x.vh + dt * (warmLv >= 3 ? 0.0045 : warmLv >= 2 ? 0.003 : 0.0018));
        else x.vh = Math.max(0.05, x.vh - dt * 0.0019 * warmM);
      }
      if (x.ledge && x.vic > 0 && B.sar.mode === 'mrescue') {
        // 斷崖受困：若長時間無人救援體力下降
        const sec = B.sq.some(
          (q) => (tacIn(q) && q.f === x.f && q.c === x.c && !q.down) || (q.task === 'rope' && q.rT && q.rT.c === x.c),
        );
        if (!sec) x.vh = Math.max(0.08, x.vh - dt * 0.0008);
      }
    }
  }

  // 3) 儲能貨櫃（bessfire）：鋰電池熱失控易復燃，未完全冷卻前持續升溫並向鄰櫃熱輻射
  if (B.bess) {
    B.bess.t = (B.bess.t || 0) + dt;
    if (B.bess.t >= 2) {
      B.bess.t = 0;
      for (const x of B.cells) {
        const n = B.L.N[x.c];
        if (!n || n.kind !== 'bess') continue;
        const cooled = B.sq.some(
          (q) =>
            !q.down &&
            q.line &&
            q.pf > 0 &&
            ((q.task === 'attack' && q.c === x.c) || (q.task === 'sky' && q.lc === x.c)),
        );
        if (x.h > 0.02 && x.h < 0.25 && x.fu > 0.2 && !cooled && rng() < 0.12) {
          x.h = Math.min(0.75, x.h + 0.14);
          x.s = Math.min(1, x.s + 0.18);
          if (!B.bess.reign) {
            B.bess.reign = 1;
            radio(inc, '安全官', tacNm(B, 0, x.c) + '儲能鋰電池內部熱失控復燃！須持續大水量冷卻降溫。');
            tacEvt(inc, B, 'warn', '儲能櫃鋰電池復燃');
          }
        }
      }
    }
  }
}

// ===== 能力／拒絕／下令／執行 =====
function tacSc7Can(B, q, k, f, c) {
  if (k === 'drain') {
    if (!B.water || B.water.mode !== 'flood') return '此現場非積水抽水勤務';
    if (q.ty !== 'pump') return '需要幫浦車／水庫車或移動式幫浦執行抽水排水';
    if (tacIn(q)) return '人員在積水區內，請先撤至道路側架設抽水幫浦';
    return '';
  }
  if (k === 'ident' && B.eod) {
    if (B.eod.found) return '可疑包裹已完成偵檢，防爆小組處理中';
    if (q.ty !== 'hazmat' && !q.epa && q.ty !== 'robot')
      return '爆裂物偵檢需由消防機器人（履）、化災組（51）或毒化災應變隊執行';
    if (f !== undefined && f >= 0 && c !== B.eod.c) return '請點選可疑包裹所在位置（' + tacNm(B, 0, B.eod.c) + '）';
    return '';
  }
  if (k === 'zone' && B.eod) {
    if (B.zone) return '現場管制區已劃設完成';
    if (q.ty === 'robot' || q.ty === 'ladder' || q.ty === 'boat') return '此組無法劃設管制區';
    if (tacIn(q)) return '人員在現場內，請於外圍劃設管制區';
    return '';
  }
  if (k === 'locate' && B.sar) {
    if (q.ty === 'robot' || q.ty === 'ladder' || q.ty === 'boat') return '此組無法執行生命探測';
    if (f === undefined || f < 0) return '請點選欲探測的山林區域';
    const x = tacCel(B, f, c);
    if (x.loc) return '此區已探測過';
    if (q.ty !== 'resc' && !q.usar) return '生命探測需要救助組（探測器材）或特搜（搜救犬）';
    return '';
  }
  return null;
}

function tacSc7Refuse(B, q, k, f, c, rt) {
  if (B.eod && !B.eod.disarmed && k !== 'exit' && k !== 'ident' && k !== 'clear' && k !== 'zone' && q.ty !== 'robot') {
    if (c === B.eod.c || rt.some((p) => p[1] === B.eod.c))
      return '拒絕：可疑爆裂物尚未由防爆小組拆解排除，人員不可貿然靠近（請先派機器人或化災組偵檢並淨空人潮）';
  }
  if (B.bess && B.pwOn && k === 'attack' && B.L.N[c] && B.L.N[c].kind === 'bess' && q.ty !== 'robot') {
    return '拒絕：儲能貨櫃高壓電尚未切斷，近距離射水有感電危險；請先通知電力公司斷電（側欄）或派消防機器人／車頂砲塔遠距降溫';
  }
  return '';
}

function tacSc7Order(inc, B, q, k, f, c, quiet) {
  if (k === 'drain') {
    q.prev = null;
    q.wk = 0;
    q.task = 'drain';
    q.tf = -1;
    q.tc = 0;
    q.ent = null;
    const dm = tacFloodDrainMult(inc, q);
    if (!quiet)
      radio(
        inc,
        q.cs,
        '收到，於道路側架設' +
          (dm >= 1.3
            ? '高流量電動抽水幫浦（效率 ×' + dm.toFixed(2) + '）'
            : dm > 1.05
              ? '車載抽水幫浦（效率 ×' + dm.toFixed(2) + '）'
              : '抽水幫浦') +
          '對積水地下道執行抽水排水！',
      );
    return true;
  }
  if (k === 'zone' && B.eod) {
    q.prev = null;
    q.wk = 0;
    q.task = 'zone';
    q.tf = -1;
    q.tc = 0;
    q.ent = null;
    if (!quiet) radio(inc, q.cs, '收到，建立爆裂物安全警戒線與人員管制區。');
    return true;
  }
  return null;
}

// 地下道抽水倍率：採用本組車輛抽水幫浦（subpump）與在場 61 水庫車抽水幫浦（subpump61）之最佳供水倍率；61 同場支援並聯再額外加成
function tacFloodDrainMult(inc, q) {
  let m = q && q.vcfg && q.vcfg.supplyMult ? q.vcfg.supplyMult : 1;
  let tank61 = 1;
  for (const u of onScene(inc)) {
    if (u.st !== 'work' || !u.vstats) continue;
    const sm = u.vstats.supplyMult || 1;
    if (u.code === '61' && sm > tank61) tank61 = sm;
    if (sm > m) m = sm;
  }
  // 61 水庫車在場並聯移動式抽水幫浦額外 +12% 排量；豪雨／颱風特殊日改裝高流量抽水幫浦發揮額外優勢
  if (tank61 > 1) m *= 1.12;
  if (m > 1.05 && S.sday && S.sday.cur && (S.sday.cur.k === 'rain' || S.sday.cur.k === 'typhoon')) m *= 1.1;
  return +m.toFixed(2);
}

function tacSc7Task(inc, B, q, k, cl, dt) {
  // 抽水排水（屋外）
  if (k === 'drain') {
    if (!B.water || B.water.mode !== 'flood') {
      q.task = 'idle';
      return true;
    }
    if (B.pwOn) {
      if (!(q._pwWarn > S.t)) {
        q._pwWarn = S.t + 18;
        radio(inc, q.cs, '積水地下道配電箱仍帶電，抽水作業暫緩，等待電力公司斷電（側欄）！');
      }
      return true;
    }
    const supM = tacFloodDrainMult(inc, q);
    const prev = B.water.floodLv;
    B.water.floodLv = Math.max(0, B.water.floodLv - dt * 0.018 * supM);
    if (prev > 0.25 && B.water.floodLv <= 0.25) {
      radio(inc, q.cs, '地下道積水已抽降至安全深度，人員可直接涉水進入車道搶救受困車輛！');
      tacEvt(inc, B, 'milestone', '積水抽降至安全水位');
    }
    if (B.water.floodLv <= 0.02) {
      B.water.floodLv = 0;
      q.task = 'idle';
      radio(inc, q.cs, '積水已全數抽排完畢，停止抽水作業。');
    }
    return true;
  }
  // 爆裂物偵檢（ident on B.eod）
  if (k === 'ident' && B.eod) {
    const E = B.eod;
    if (E.found) {
      q.task = 'idle';
      return true;
    }
    if (q.c !== E.c) {
      q.tf = 0;
      q.tc = E.c;
      return true;
    }
    const need = q.ty === 'robot' && q.vcfg && q.vcfg.roboSens ? 3 : q.epa ? 5 : 9;
    q.wk += dt;
    if (q.wk >= need) {
      q.wk = 0;
      E.found = 1;
      q.task = 'idle';
      const tool =
        q.ty === 'robot' ? '消防機器人遠距影像與感測器' : q.epa ? '毒化隊光譜與爆裂物偵檢器' : '化災組偵檢儀';
      radio(inc, q.cs, tool + '偵檢完成：確認為疑似土製爆裂物（無毒氣洩漏），已回報刑事局防爆小組進場拆解！');
      tacEvt(inc, B, 'milestone', '爆裂物偵檢完成・防爆小組接手');
      if (q.ty !== 'robot') {
        q.task = 'exit';
        q.tf = -1;
        q.tc = 0;
      }
    }
    return true;
  }
  // 山區生命探測（locate on B.sar）
  if (k === 'locate' && B.sar) {
    q.wk += dt * (q.vcfg ? q.vcfg.srchMult || 1 : 1);
    if (q.wk >= (q.usar ? 8 : 16)) {
      q.wk = 0;
      cl.loc = 1;
      q.task = 'idle';
      let found = 0;
      for (const cc of [cl.c].concat(B.L.N[cl.c].nb)) {
        const y = tacCel(B, 0, cc);
        if (y && y.hid > 0) {
          y.vic += y.hid;
          found += y.hid;
          y.hid = 0;
          y.rep = 1;
          y.srch = 1;
          y.sl = Math.max(y.sl || 0, 1);
        }
      }
      if (found)
        radio(
          inc,
          q.cs,
          (q.usar ? '搜救犬尋獲目標！' : '生命探測與聲響回報：') +
            '於' +
            tacNm(B, 0, cl.c) +
            '周邊發現 ' +
            found +
            ' 名失聯民眾！',
        );
      else radio(inc, q.cs, tacNm(B, 0, cl.c) + '周邊探測無生命訊號，續往鄰區搜索。');
    }
    return true;
  }
  return false;
}

// ===== SOP / AI =====
function tacSc7AI(inc, B, free, take, M) {
  if (B.water && B.water.mode === 'flood') {
    if (B.pwOn && !inc.pow && typeof tacPowReq === 'function') {
      tacPowReq(inc, B, 1);
    }
    if (B.water.floodLv > 0.05 && !B.sq.some((q) => q.task === 'drain')) {
      const p = free.find((q) => q.ty === 'pump' && !tacIn(q));
      if (p && tacOrder(inc, p, 'drain', -1, 0, 1)) take(p);
    }
    if (B.water.floodLv <= 0.25) {
      for (const x of B.cells)
        if (x.vic > 0) {
          if (x.pin > 0 && !B.sq.some((q) => q.task === 'extr' && q.tc === x.c)) {
            const r = free.find((q) => q.ty === 'resc' || q.usar || q.ty === 'pump');
            if (r && tacOrder(inc, r, 'extr', 0, x.c, 1)) take(r);
          } else if (!x.pin && !B.sq.some((q) => q.task === 'search' && q.tc === x.c)) {
            const r = free.find((q) => q.ty !== 'boat' && q.ty !== 'robot' && q.ty !== 'ladder');
            if (r && tacOrder(inc, r, 'search', 0, x.c, 1)) take(r);
          }
        }
    }
    return;
  }
  if (B.eod) {
    const E = B.eod;
    if (!B.zone && !B.sq.some((q) => q.task === 'zone')) {
      const r = free.find((q) => !tacIn(q) && q.ty !== 'robot' && q.ty !== 'ladder');
      if (r && tacOrder(inc, r, 'zone', -1, 0, 1)) take(r);
    }
    for (const x of B.cells)
      if ((x.crowd || 0) > 0.3 && !B.sq.some((q) => q.task === 'clear' && q.tc === x.c)) {
        const r = free.find((q) => q.ty !== 'robot' && q.ty !== 'ladder' && q.ty !== 'hazmat');
        if (r && tacOrder(inc, r, 'clear', 0, x.c, 1)) take(r);
      }
    // 現場沒有機器人／化災組／毒化隊：請求化災車（含機器人）並通報毒化災應變隊，避免停在「等待專業小組」
    if (
      !E.found &&
      !B.reqEod &&
      !B.sq.some((q) => !q.gone && (q.ty === 'robot' || q.ty === 'hazmat' || q.epa)) &&
      !S.units.some((u) => u.inc === inc.id && u.st === 'go' && (u.code === '51' || u.code === '機'))
    ) {
      B.reqEod = 1;
      tacReinf(inc, B, 'hazmat');
      if (!inc.epa && typeof epaCall === 'function') epaCall(inc, 1);
    }
    if (!E.found && !B.sq.some((q) => q.task === 'ident')) {
      const r = free.find((q) => q.ty === 'robot') || free.find((q) => q.ty === 'hazmat' || q.epa);
      if (r && tacOrder(inc, r, 'ident', 0, E.c, 1)) take(r);
    }
    return;
  }
  if (B.sar) {
    for (const x of B.cells) {
      if (x.ledge && x.vic > 0 && !B.sq.some((q) => q.task === 'rope' && q.rT && q.rT.c === x.c)) {
        const r = free.find((q) => q.ty === 'resc' || q.usar);
        if (r && tacOrder(inc, r, 'rope', 0, x.c, 1)) {
          take(r);
          continue;
        }
      }
      if (x.hypo && x.vic > 0 && x.vh < 0.68 && !B.sq.some((q) => q.task === 'care' && q.tc === x.c)) {
        const r = free.find((q) => q.ty === 'med') || free.find((q) => q.ty === 'pump' || q.ty === 'resc');
        if (r && tacOrder(inc, r, 'care', 0, x.c, 1)) {
          take(r);
          continue;
        }
      }
    }
    const uns = B.cells.filter(
      (x) =>
        x.ty === 'room' && x.sl < 1 && !B.sq.some((q) => (q.task === 'search' || q.task === 'locate') && q.tc === x.c),
    );
    for (const x of uns) {
      const r = free.find((q) => q.ty !== 'robot' && q.ty !== 'ladder' && q.ty !== 'boat');
      if (!r) break;
      if (tacOrder(inc, r, 'search', 0, x.c, 1)) take(r);
    }
    // 初搜完仍有失聯者（hid）：救助組／特搜做生命探測，其餘各組次級搜索（初搜找不到藏在密林深谷的人）
    if (!uns.length && B.cells.some((x) => x.hid > 0)) {
      const busy = (x) => B.sq.some((q) => (q.task === 'search2' || q.task === 'locate') && q.tc === x.c);
      const tgt = B.cells.filter((x) => x.ty === 'room' && !busy(x)).sort((a, b) => (b.rep ? 1 : 0) - (a.rep ? 1 : 0));
      for (const x of tgt) {
        if (!x.loc) {
          const r = free.find((q) => q.usar) || free.find((q) => q.ty === 'resc');
          if (r && tacOrder(inc, r, 'locate', 0, x.c, 1)) {
            take(r);
            continue;
          }
        }
        if (x.sl < 2) {
          const r = free.find((q) => q.ty !== 'robot' && q.ty !== 'ladder' && q.ty !== 'boat' && q.ty !== 'ems');
          if (r && tacOrder(inc, r, 'search2', 0, x.c, 1)) take(r);
        }
      }
    }
    return;
  }
  if (B.bess && B.pwOn && !inc.pow && typeof tacPowReq === 'function') tacPowReq(inc, B, 1);
}

// ===== 結案條件、進度、提示、民眾問答 =====
function tacSc7ReadyDone(B) {
  if (B.eod && !B.eod.disarmed) return false;
  if (B.water && B.water.mode === 'flood' && B.water.floodLv > 0.25) return false;
  return true;
}

function tacSc7Prog(B) {
  if (B.eod) {
    const z = B.zone ? 0.2 : 0,
      cl = B.cells.some((x) => (x.crowd || 0) > 0.3) ? 0 : 0.2,
      fd = B.eod.found ? 0.25 : 0,
      ds = (B.eod.disarm || 0) * 0.35;
    return Math.min(0.98, z + cl + fd + ds);
  }
  if (B.water && B.water.mode === 'flood') {
    const dr = 1 - (B.water.floodLv || 0);
    const vp = B.vtot ? Math.min(1, (B.resc + (B.tx || 0) + (B.noTx || 0)) / (B.vtot * 2)) : 1;
    return Math.min(0.98, 0.5 * dr + 0.5 * vp);
  }
  return null;
}

function tacSc7Done(B) {
  if (B.eod) return '可疑爆裂物已由防爆小組安全拆解排除，現場警戒解除';
  if (B.water && B.water.mode === 'flood') return '地下道積水抽排完成，受困車輛與民眾全數安全脫困';
  if (B.sar) return B.sc.done || '山區搜救完成，受困與失聯人員全數尋獲撤出';
  return '';
}

function tacSc7Hints(inc, B, add) {
  if (B.water && B.water.mode === 'flood') {
    if (B.pwOn) add(0, '地下道配電箱帶電中：請先於側欄通知電力公司斷電，方可安全啟動抽水！');
    if (B.water.floodLv > 0.25 && !B.sq.some((q) => q.task === 'drain'))
      add(1, '積水深度 ' + Math.round(B.water.floodLv * 100) + '%，請派幫浦車執行「抽水排水」降低水位。');
    else if (B.water.floodLv <= 0.25 && B.cells.some((x) => x.vic > 0))
      add(2, '積水已降至安全水位，人員可直接進入車道破壞／救出受困駕駛。');
    return;
  }
  if (B.eod) {
    if (!B.zone) add(0, '可疑爆裂物尚未劃設安全警戒區：請派組執行「劃設管制區」。');
    if (B.cells.some((x) => (x.crowd || 0) > 0.3)) add(1, '現場仍有圍觀群眾，請執行「人潮疏導」淨空區域。');
    if (!B.eod.found) add(1, '請派消防機器人（履）或化災組（51）對可疑包裹執行「化物辨識」偵檢。');
    else if (!B.eod.disarmed && !(B.eod.pol >= 2))
      add(0, '爆裂物拆解須由刑事局防爆小組執行：請轉報 110，警方與防爆小組到場前任何人不得接近包裹。');
    else if (!B.eod.disarmed) add(2, '防爆小組拆解作業中（' + Math.round(B.eod.disarm * 100) + '%），請維持封鎖警戒。');
    return;
  }
  if (B.sar) {
    if (B.sar.mode === 'hypo' && B.cells.some((x) => x.hypo && x.vic > 0))
      add(0, '高海拔低溫（' + B.sar.temp + '°C）：失溫患者體溫快速流失，請優先「醫療處置」復溫穩定！');
    if (B.cells.some((x) => x.ledge && x.vic > 0)) add(1, '斷崖處有受困登山客，請派救助組或特搜執行「繩索救援」。');
    if (B.cells.some((x) => x.hid > 0))
      add(2, '尚有未定位失聯者，請分區執行「初期搜索」或「生命探測」（搜救犬／無人機可加速）。');
    return;
  }
  if (B.bess) {
    if (B.pwOn) add(0, '儲能貨櫃高壓電未切斷：請先於側欄通知電力公司斷電，或由機器人／砲塔遠距冷卻！');
    add(2, '鋰電池熱失控易復燃：請以多線持續冷卻降溫並警戒相鄰電池櫃。');
  }
}

function tacSc7Civ(inc, B, k) {
  if (B.eod) {
    if (k === 'open')
      return ['廣場那邊有個沒人認領的紙箱跟提袋，剛剛好像聽到滴答聲！', '大家還在圍觀拍照，拜託趕快把人疏散開來！'];
    if (k === 'who') return '沒有看到有人受傷，但周圍還有很多圍觀民眾沒離開！';
    if (k === 'fire') {
      B.ocKnown = 1;
      return '那個可疑包裹就放在' + tacNm(B, 0, B.eod.c) + '中央！';
    }
    if (k === 'gas') return '沒聞到瓦斯味，主要是怕裡面裝爆裂物！';
    if (k === 'lock') return '開放廣場，四周道路都可以進出。';
    if (k === 'layout') return '四面都是幹道，方便拉警戒線封鎖。';
    return '';
  }
  if (B.sar) {
    const sm = B.sar.mode;
    if (k === 'open')
      return sm === 'hypo'
        ? ['山上突然起霧降溫，我們裝備淋濕了，同伴發抖講不出話！', '他在上面稜線山屋附近，我們不敢亂移動他！']
        : sm === 'search'
          ? ['家人一早來爬這條步道，傍晚還沒下山，手機完全沒訊號！', '最後有人在步道口看過他往林區方向走。']
          : ['同伴踩滑摔到斷崖邊抓著樹根，另外一個人去求救結果在霧裡走散了！', '山區訊號很差，拜託快點派人上來！'];
    if (k === 'who')
      return '估計還有 ' + B.cells.reduce((a, x) => a + (x.vic || 0) + (x.hid || 0), 0) + ' 名待尋／受困人員！';
    if (k === 'fire') {
      B.ocKnown = 1;
      return '最後通報位置在' + tacNm(B, 0, B.oc) + '一帶。';
    }
    if (k === 'gas') return '山林現場沒有毒氣或火災，主要是低溫失溫與地形陡峭。';
    if (k === 'lock') return '北側就是登山口產業道路，大型車不易進入。';
    if (k === 'layout') return '順著步道進去會通往密林、溪溝與稜線斷崖。';
    return '';
  }
  return undefined;
}

// ===== 側欄狀態區塊 & 懸停資訊 =====
function tacSc7HTML(inc, B) {
  if (B.water && B.water.mode === 'flood') {
    const lv = Math.round((B.water.floodLv || 0) * 100);
    const drainQs = B.sq.filter((q) => q.task === 'drain' && !q.down);
    const bestM = drainQs.length
      ? Math.max(...drainQs.map((q) => tacFloodDrainMult(inc, q)))
      : tacFloodDrainMult(inc, null);
    let h =
      '<div class="tac-box" style="border-color:#0284c7"><div class="tac-bh" style="color:#7dd3fc">🌊 積水抽水態勢</div>';
    h +=
      '<div class="sub">地下道積水深度：<b style="color:' +
      (lv > 25 ? '#fbbf24' : '#86efac') +
      '">' +
      lv +
      '%</b>' +
      (lv <= 25 ? '（已達人員可涉水救援深度）' : '（水位過深，須先抽水）') +
      '</div>';
    if (B.pwOn) h += '<div class="sub" style="color:#fca5a5">⚡ 配電箱帶電中（抽水暫停，請通知電力公司斷電）</div>';
    else if (drainQs.length)
      h +=
        '<div class="sub" style="color:#86efac">🌀 抽水幫浦運轉中（' +
        drainQs.length +
        ' 組' +
        (bestM > 1.05 ? ' · 排量 ×' + bestM.toFixed(2) : '') +
        '）</div>';
    h += '</div>';
    return h;
  }
  if (B.eod) {
    const E = B.eod,
      cLeft = B.cells.filter((x) => (x.crowd || 0) > 0.3).length;
    let h =
      '<div class="tac-box" style="border-color:' +
      (E.disarmed ? '#2e7d57' : '#d97706') +
      '"><div class="tac-bh" style="color:' +
      (E.disarmed ? '#86efac' : '#fcd34d') +
      '">💣 爆裂物／防爆查處</div>';
    if (typeof portraitEodHTML === 'function') h += portraitEodHTML(inc, B, { compact: 1 });
    h +=
      '<div class="sub">管制警戒：' +
      (B.zone ? '<b style="color:#86efac">已封鎖</b>' : '<b style="color:#fbbf24">未劃設</b>') +
      '｜圍觀未清：<b>' +
      cLeft +
      '</b> 區</div>';
    h +=
      '<div class="sub">遠距偵檢：' +
      (E.found ? '<b style="color:#86efac">已完成</b>' : '<b style="color:#fbbf24">待機器人／化災組偵檢</b>') +
      '</div>';
    if (E.found)
      h +=
        '<div class="sub" style="color:' +
        (E.disarmed ? '#86efac' : '#93c5fd') +
        '">防爆拆解：<b>' +
        (E.disarmed ? '已完成安全排除' : Math.round(E.disarm * 100) + '%') +
        '</b></div>';
    h += '</div>';
    return h;
  }
  if (B.sar) {
    const hid = B.cells.reduce((a, x) => a + (x.hid || 0), 0),
      vis = B.cells.reduce((a, x) => a + (x.vic || 0), 0);
    let h =
      '<div class="tac-box" style="border-color:#2f855a"><div class="tac-bh" style="color:#86efac">⛰️ 山域搜救態勢</div>';
    h +=
      '<div class="sub">氣溫：<b>' +
      B.sar.temp +
      '°C</b>｜已定位待救：<b>' +
      vis +
      '</b> 名｜未定位失聯：<b>' +
      hid +
      '</b> 名</div>';
    if (B.sar.droneBonus) h += '<div class="sub" style="color:#7dd3fc">🛸 無人機熱顯像空拍已標記疑似熱源</div>';
    h += '</div>';
    return h;
  }
  if (B.bess) {
    let h =
      '<div class="tac-box" style="border-color:#dc2626"><div class="tac-bh" style="color:#fca5a5">🔋 儲能鋰電池熱失控</div>';
    h +=
      '<div class="sub">高壓電源：' +
      (B.pwOn
        ? '<b style="color:#fbbf24">帶電中（限遠距射水／機器人）</b>'
        : '<b style="color:#86efac">電力公司已斷電</b>') +
      '</div>';
    h += '<div class="sub" style="color:#cbd5e1">鋰電池櫃極易復燃，請持續大水量降溫並防範鄰櫃延燒。</div></div>';
    return h;
  }
  return '';
}

function tacSc7Rows(B, x) {
  const out = [];
  if (B.eod && x.c === B.eod.c) {
    out.push([
      '可疑包裹　' +
        (B.eod.disarmed
          ? '✓ 防爆小組已安全拆解'
          : B.eod.found
            ? '💣 已偵檢確認・防爆拆解 ' + Math.round(B.eod.disarm * 100) + '%'
            : '⚠ 待機器人／化災組偵檢'),
      B.eod.disarmed ? '#86efac' : '#fbbf24',
    ]);
  }
  if (B.water && B.water.mode === 'flood' && B.L.N[x.c] && B.L.N[x.c].flood) {
    const lv = Math.round((B.water.floodLv || 0) * 100);
    out.push([
      '積水深度　' + lv + '%' + (lv <= 25 ? '（人員可涉水進入）' : '（水位過深・須先抽水）'),
      lv <= 25 ? '#86efac' : '#38bdf8',
    ]);
  }
  if (x.hypo && x.vic > 0) out.push(['⚠ 登山失溫　體溫持續流失，請立即「醫療處置」復溫', '#7dd3fc']);
  if (B.L.N[x.c] && B.L.N[x.c].kind === 'bess')
    out.push(['🔋 儲能鋰電池櫃　熱失控高復燃風險' + (B.pwOn ? '・⚡帶電' : ''), '#fca5a5']);
  return out;
}

// ===== 2D 畫面繪製 =====
function tacSc7Draw(g, G, B, n, x, r, k, dark, rnd) {
  if (k === 'eodbox') {
    g.fillStyle = dark ? '#181816' : '#33363b';
    g.fillRect(r[0], r[1], r[2], r[3]);
    const cx = r[0] + r[2] / 2,
      cy = r[1] + r[3] / 2;
    g.strokeStyle = B.eod && B.eod.disarmed ? '#4ade80' : 'rgba(251,191,36,.85)';
    g.lineWidth = 2;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.arc(cx, cy, Math.min(r[2], r[3]) * 0.34, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#92400e';
    g.fillRect(cx - 8, cy - 6, 16, 12);
    g.strokeStyle = '#facc15';
    g.lineWidth = 1.2;
    g.strokeRect(cx - 8, cy - 6, 16, 12);
    g.fillStyle = B.eod && B.eod.disarmed ? '#86efac' : '#fde047';
    g.font = '600 9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillText(B.eod && B.eod.disarmed ? '已拆解' : '💣 可疑包裹', cx, r[1] + r[3] - 3);
    return true;
  }
  if (/^(trail|woods|ravine|cliff|hut|ridge)$/.test(k)) {
    const cm = {
      trail: '#4a4638',
      woods: '#1f3a26',
      ravine: '#1b313a',
      cliff: '#4a423c',
      hut: '#5c4938',
      ridge: '#354038',
    };
    g.fillStyle = dark ? '#141916' : cm[k];
    g.fillRect(r[0], r[1], r[2], r[3]);
    if (k === 'trail') {
      g.strokeStyle = 'rgba(214,199,165,.45)';
      g.lineWidth = 3;
      g.setLineDash([7, 5]);
      g.beginPath();
      g.moveTo(r[0] + r[2] / 2, r[1] + 3);
      g.lineTo(r[0] + r[2] / 2, r[1] + r[3] - 3);
      g.stroke();
      g.setLineDash([]);
    } else if (k === 'woods') {
      g.fillStyle = 'rgba(34,90,48,.65)';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(
          r[0] + r[2] * (0.18 + ((i * 37) % 64) / 100),
          r[1] + r[3] * (0.22 + ((i * 53) % 58) / 100),
          Math.min(r[2], r[3]) * 0.12,
          0,
          TAU,
        );
        g.fill();
      }
    } else if (k === 'cliff') {
      g.strokeStyle = 'rgba(209,213,219,.45)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const yy = r[1] + r[3] * (0.25 + i * 0.25);
        g.beginPath();
        g.moveTo(r[0] + 6, yy);
        g.lineTo(r[0] + r[2] - 6, yy + 4);
        g.stroke();
      }
    } else if (k === 'hut') {
      g.fillStyle = '#8b5a2b';
      g.fillRect(r[0] + r[2] * 0.25, r[1] + r[3] * 0.28, r[2] * 0.5, r[3] * 0.44);
      g.strokeStyle = '#e2c091';
      g.lineWidth = 1.5;
      g.strokeRect(r[0] + r[2] * 0.25, r[1] + r[3] * 0.28, r[2] * 0.5, r[3] * 0.44);
    } else if (k === 'ravine') {
      g.strokeStyle = 'rgba(125,211,252,.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(r[0] + 4, r[1] + r[3] * 0.5);
      g.quadraticCurveTo(r[0] + r[2] / 2, r[1] + r[3] * 0.3, r[0] + r[2] - 4, r[1] + r[3] * 0.55);
      g.stroke();
    }
    return true;
  }
  if (k === 'stall' || k === 'stallr') {
    g.fillStyle = dark ? '#1c1816' : k === 'stallr' ? '#4a2822' : '#38332c';
    g.fillRect(r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4);
    const cols = ['#c2410c', '#1d4ed8', '#15803d', '#b45309'];
    g.fillStyle = dark ? '#26201c' : cols[n.c % cols.length];
    g.fillRect(r[0] + 5, r[1] + 5, r[2] - 10, Math.max(8, r[3] * 0.28));
    g.strokeStyle = 'rgba(255,255,255,.18)';
    g.lineWidth = 1;
    g.strokeRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8);
    return true;
  }
  if (k === 'bess') {
    g.fillStyle = dark ? '#181a1e' : '#334155';
    g.fillRect(r[0] + 3, r[1] + 4, r[2] - 6, r[3] - 8);
    g.strokeStyle = x.h > 0.05 ? '#f97316' : '#38bdf8';
    g.lineWidth = 1.8;
    g.strokeRect(r[0] + 3, r[1] + 4, r[2] - 6, r[3] - 8);
    g.fillStyle = x.h > 0.05 ? '#fb923c' : '#7dd3fc';
    g.font = '700 9px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('⚡BESS', r[0] + r[2] / 2, r[1] + r[3] / 2);
    return true;
  }
  return false;
}

// 刑事局防爆小組：防爆衣技術員蹲在包裹旁作業，另一名隊員操作水砲破壞器
function tacEodTeam(g, p, pr, t) {
  const r = 5.2,
    inP = Math.min(1, pr / 0.15),
    tx = p[0] - 34 + 22 * inP,
    ty = p[1] + 4;
  g.save();
  // 水砲破壞器（三腳架＋砲管指向包裹）
  g.strokeStyle = '#334155';
  g.lineWidth = 1.4;
  g.beginPath();
  for (const a of [0.6, 2.6, 4.6]) {
    g.moveTo(p[0] + 20, p[1] - 14);
    g.lineTo(p[0] + 20 + Math.cos(a) * 6, p[1] - 14 + Math.sin(a) * 6);
  }
  g.stroke();
  g.strokeStyle = '#0f172a';
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(p[0] + 20, p[1] - 14);
  g.lineTo(p[0] + 8, p[1] - 5);
  g.stroke();
  // 防爆衣技術員（橄欖綠厚重防爆衣＋護頸頭盔與面罩）
  g.translate(tx, ty);
  g.rotate(-0.25);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(1, 1.5, r * 1.3, r * 1.15, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#4d5a34';
  g.beginPath();
  g.ellipse(0, 0, r * 1.15, r * 1.3, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#2b3320';
  g.lineWidth = 0.8;
  g.stroke();
  g.fillStyle = '#2b3320';
  g.fillRect(-r * 0.9, -r * 0.2, r * 1.8, r * 0.4);
  g.fillStyle = '#3f4a2a';
  g.beginPath();
  g.arc(r * 0.2, 0, r * 0.62, 0, TAU);
  g.fill();
  g.fillStyle = '#93c5fd';
  g.fillRect(r * 0.55, -r * 0.32, r * 0.22, r * 0.64);
  if (inP >= 1) {
    // 手持工具微動（拆解中）
    const w = Math.sin(t * 6) * 0.15;
    g.fillStyle = '#cbd5e1';
    g.fillRect(r * 1.0, -r * 0.5 + w * r, r * 0.6, r * 0.18);
  }
  g.restore();
}
function tacSc7Overlay(g, G, B, vf, t) {
  if (vf !== 0) return;
  if (B.eod && !B.eod.disarmed) {
    const p = G.ctr(B.eod.c),
      pu = (t * 1.4) % 1;
    g.save();
    g.strokeStyle = 'rgba(251,191,36,' + (1 - pu) * 0.85 + ')';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(p[0], p[1], 10 + pu * 18, 0, TAU);
    g.stroke();
    if (B.eod.found && B.eod.pol >= 2) tacEodTeam(g, p, B.eod.disarm || 0, t);
    if (B.eod.found) {
      g.fillStyle = 'rgba(15,23,42,.85)';
      g.fillRect(p[0] - 26, p[1] + 12, 52, 8);
      g.fillStyle = '#38bdf8';
      g.fillRect(p[0] - 25, p[1] + 13, 50 * (B.eod.disarm || 0), 6);
    }
    g.restore();
  }
  if (B.water && B.water.mode === 'flood') {
    const lv = B.water.floodLv || 0;
    if (lv > 0.02) {
      for (const n of B.L.N)
        if (n.flood) {
          const r = G.r(n.c);
          g.fillStyle = 'rgba(14,116,144,' + (0.12 + lv * 0.48).toFixed(2) + ')';
          g.fillRect(r[0], r[1], r[2], r[3]);
        }
    }
  }
}

registerTacScenario({
  id: 'sc7',
  priority: 70,
  lay: tacSc7Lay,
  init: tacSc7Init,
  post: tacSc7Post,
  step: tacSc7Step,
  can: tacSc7Can,
  refuse: tacSc7Refuse,
  order: tacSc7Order,
  outTask: (inc, B, q, k, dt) => k === 'drain' && tacSc7Task(inc, B, q, k, null, dt),
  task: tacSc7Task,
  ai: tacSc7AI,
  readyDone: tacSc7ReadyDone,
  prog: tacSc7Prog,
  done: tacSc7Done,
  hints: tacSc7Hints,
  civ: tacSc7Civ,
  sideHTML: tacSc7HTML,
  rows: tacSc7Rows,
  draw: tacSc7Draw,
  overlay: tacSc7Overlay,
});
