// 特殊日系統：颱風、豪雨、地震、停電
// 隨機發生（約每 10～15 日一次）＋局本部「災害管理科」手動演練挑戰；重大等級第 20 日後才會出現。
// 流程：預警（地震無預警）→ 災害期間額外進線＋道路減速 → 結束結算（中央災害準備金與評鑑）。
'use strict';
// 事件定義：lv 名稱、預警秒數、持續秒數、平均進線間隔（一般／重大），pool：[案類, 權重, 位置, 僅重大]
// 位置：w＝臨河海、m＝山區鄉間、f＝低窪淹水區、空白＝市區（停電則限停電區內）
const SDAY = {
  typhoon: {
    n: '颱風',
    ic: '🌀',
    lv: ['颱風', '強烈颱風'],
    lead: [200, 240],
    dur: [170, 240],
    iv: [13, 8.5],
    warn: ['中央氣象署發布海上陸上颱風警報，暴風圈預計今晚觸陸', '強烈颱風警報：暴風圈半徑擴大，預計直撲高屏地區'],
    pool: [
      ['tree', 5],
      ['powerline', 3],
      ['flood', 3, 'f'],
      ['swift', 1.4, 'w'],
      ['slide', 1.4, 'm'],
      ['moto', 1.4],
      ['rtc', 1],
      ['lift', 1],
      ['mob', 0.8, 'w'],
      ['collapse', 0.5, '', 1],
      ['scaffold', 0.5, '', 1],
    ],
  },
  rain: {
    n: '豪雨',
    ic: '🌧️',
    lv: ['豪雨', '超大豪雨'],
    lead: [110, 150],
    dur: [140, 190],
    iv: [14, 9],
    warn: ['滯留鋒面南移，中央氣象署發布豪雨特報', '西南氣流增強，發布超大豪雨特報：24 小時累積雨量恐逾 500 毫米'],
    pool: [
      ['flood', 6, 'f'],
      ['swift', 2, 'w'],
      ['slide', 2, 'm'],
      ['sinkhole', 1.5],
      ['drainfall', 1.4],
      ['powerline', 1],
      ['rtc', 1.4],
      ['moto', 1],
      ['mob', 0.6, 'w'],
    ],
  },
  quake: {
    n: '地震',
    ic: '🫨',
    lv: ['有感地震', '強烈地震'],
    lead: [0, 0],
    dur: [110, 170],
    iv: [19, 11],
    burst: [4, 9],
    warn: ['', ''],
    pool: [
      ['lift', 4],
      ['gas', 3],
      ['homefall', 2],
      ['mfire', 2],
      ['powerline', 1],
      ['fall', 1],
      ['collapse', 0.6, '', 1],
      ['gasblast', 0.5, '', 1],
      ['majorind', 0.4, '', 1],
      ['mci', 0.3, '', 1],
    ],
  },
  outage: {
    n: '停電',
    ic: '🔌',
    lv: ['區域停電', '全市大停電'],
    lead: [60, 45],
    dur: [120, 180],
    iv: [10, 6.5],
    warn: ['電力公司通報：變電所設備異常，預計將執行分區輪流停電', '電力公司通報：電廠機組跳脫，全市即將大範圍停電'],
    pool: [
      ['smokerep', 7],
      ['lift', 3],
      ['co', 2],
      ['ventpwr', 2],
      ['rtc', 1.5],
      ['mfire', 0.6],
    ],
  },
};
// 應變措施（萬元；重大等級 ×1.5）。ev 限定事件類型
const SDAY_PREP = {
  eoc: { n: '開設災害應變中心', c: 300, d: '一級開設：本次災害案件處理時限 +30%' },
  vol: {
    n: '義消待命編組',
    c: 400,
    d: '本次災害案件首車到場後，在地義消開民車或義消警備車載 2～4 組義消趕到現場，支援人力、照明與交通管制',
  },
  warn: { n: '細胞廣播預警', c: 150, d: '民眾提早避難與自主防災：災害案件進線量 -25%' },
  boat: { n: '預置救生艇與抽水機', c: 250, ev: ['typhoon', 'rain'], d: '積水、溪流、落海案件時限 +40%、作業時間 -30%' },
  usar: { n: '特搜隊預備待命', c: 300, ev: ['quake'], d: '倒塌、氣爆、大傷、電梯受困案件時限 +40%、作業時間 -25%' },
  power: { n: '電力公司優先復電協調', c: 250, ev: ['outage'], d: '停電時間縮短 35%' },
  care: {
    n: '維生器材個案關懷',
    c: 120,
    ev: ['outage'],
    d: '事先聯繫居家呼吸器個案並宣導發電機勿置室內：呼吸器斷電報案 -60%、一氧化碳 -50%',
  },
};
const SDAY_BOOST = { boat: ['flood', 'swift', 'mob'], usar: ['collapse', 'gasblast', 'majorind', 'mci', 'lift'] };
// 災害期間專屬報案對話（只用在一般對話格式的案類）
const SDAY_DLG = {
  typhoon: {
    tree: [
      ['颱風把路樹整棵吹倒，壓在機車上', '路完全不能過，旁邊電線也被扯到'],
      ['頂樓的鐵皮招牌被風掀下來掉在騎樓', '還在晃，下面剛好有人走過'],
      ['整排行道樹倒在馬路上', '有一台車被壓住，駕駛自己爬出來了'],
    ],
    powerline: [['風太大電線桿歪掉了，電線垂到地上', '還在冒火花，有人差點踩到']],
    flood: [
      ['海水倒灌，一樓已經進水', '水淹到膝蓋，老人家走不動'],
      ['地下室停車場淹水，車子都泡在裡面', '有人說要下去移車，我叫他不要'],
    ],
  },
  rain: {
    flood: [
      ['雨下太大，水淹到膝蓋了，一樓都進水', '老人家在一樓走不動，水還在漲'],
      ['地下道積水，有一台車熄火卡在裡面', '駕駛爬到車頂上了'],
      ['排水溝倒灌，整條巷子變成河', '有人在搬沙包，水還在漲'],
    ],
  },
  quake: {
    lift: [
      ['剛剛地震電梯就卡住了', '裡面有三個人，有人在喊頭暈'],
      ['地震後電梯停在兩層中間', '對講機沒人回應，裡面有老人家'],
    ],
    gas: [
      ['地震完聞到很濃的瓦斯味', '整棟樓都在聞，有人說管線好像被震裂'],
      ['廚房的瓦斯管被震鬆了', '我把總開關關了，可是味道還很重'],
    ],
    powerline: [['地震把電線桿震倒了', '電線掉在車上，車裡還有人']],
  },
  outage: {
    lift: [
      ['停電了電梯卡在半空中', '裡面有小孩，一直在哭'],
      ['大樓停電，電梯困了兩個人', '發電機沒有啟動，裡面很悶'],
    ],
    rtc: [['停電紅綠燈都不亮，路口兩台車撞在一起', '有一個人卡在駕駛座']],
  },
};
// 停電疑似火警（多數是久未運轉的發電機排白煙，少數是蠟燭或用電不慎的真火警）
KIND.smokerep = {
  n: '疑似火警',
  ch: '煙',
  t: 170,
  col: C.red,
  lv: 0,
  z: 'city',
  quiet: 1,
  cls: '火警',
  base: [GB('water', 1), GB('manpower', 1)],
  dur: 6,
  pay: 420,
  pen: 6,
  q: '你看得到火光嗎？味道像什麼？',
  close: '收到，車輛已出勤，請不要靠近，看到火光請立即離開。',
  dlg: [['巷子裡有一戶在冒煙', '黑漆漆的看不清楚，不知道是什麼在燒']],
};
KIND.ventpwr = {
  n: '居家呼吸器斷電',
  ch: '呼',
  t: 140,
  col: C.ems,
  lv: 0,
  carry: 1,
  z: 'city',
  cls: '救護',
  base: [GB('ems', 1)],
  dur: 10,
  pay: 900,
  pen: 9,
  q: '呼吸器的備用電池還能撐多久？',
  close: '收到，救護車已派，先用甦醒球幫他擠壓通氣，我在線上陪您。',
  dlg: [
    ['停電了，我爸的居家呼吸器沒電了', '備用電池只剩十幾分鐘，他已經開始喘'],
    ['家裡的氧氣製造機停了，我媽嘴唇發紫', '我們沒有氧氣瓶，不知道怎麼辦'],
    ['停電呼吸器一直在叫', '病人是漸凍症，沒有呼吸器撐不久'],
  ],
};
PHX.smokerep = ['到場查看', '確認煙源', '衛教說明'];
PHX.ventpwr = PH.med;
const SDAY_SMOKE = {
  f: [
    ['對面那戶一直冒白煙，停電之後才開始的', '有轟轟的引擎聲，聞起來像柴油味'],
    ['樓下騎樓有煙一直飄上來', '好像是店家在用發電機，煙很濃我不敢確定'],
    ['隔壁頂樓冒煙，烏漆抹黑看不清楚', '有機器在響，味道像汽油'],
  ],
  r: [
    ['鄰居家窗戶有煙，裡面好像有火光在閃', '聞到燒焦塑膠的味道，他們剛剛點了蠟燭'],
    ['樓上一直冒煙，停電後他們用延長線接發電機', '有燒焦味，好像有東西在燒'],
  ],
  a: [
    ['巷子裡有一戶在冒煙', '黑漆漆的看不清楚，不知道是什麼在燒'],
    ['我看到對面公寓有煙', '停電了整條街都暗的，看不出來是哪一戶'],
  ],
};
// 道路速度倍率（null＝無影響）、淹水距離圖與停電區
let SDS = null,
  SDFLZ = null,
  SDIMG = null;
function sdayS() {
  return S.sday || (S.sday = { next: 9 + ((((S.seed | 0) % 4) + 4) % 4), sched: null, cur: null, log: [], seq: 1 });
}
function sdayName(k, lv) {
  return SDAY[k].lv[lv];
}
function sdayPrepCost(p, lv) {
  return Math.round(SDAY_PREP[p].c * (lv ? 1.5 : 1));
}
// 各水域（河道、海、魚塭）向外的曼哈頓距離（≤6），供淹水區與臨水案件選點
function sdayFloodMap() {
  if (SDFLZ) return SDFLZ;
  const D = new Uint8Array(N * N).fill(255),
    q = [];
  for (let k = 0; k < N * N; k++)
    if (TR[k] === 1 || TR[k] === 6) {
      D[k] = 0;
      q.push(k);
    }
  for (let h = 0; h < q.length; h++) {
    const k = q[h],
      x = k % N,
      y = (k / N) | 0,
      d = D[k];
    if (d >= 6) continue;
    for (const [dx, dy] of DIR) {
      const xx = x + dx,
        yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
      const k2 = K(xx, yy);
      if (D[k2] > d + 1) {
        D[k2] = d + 1;
        q.push(k2);
      }
    }
  }
  return (SDFLZ = D);
}
// 排程：每日結算時檢查（訓練中不排）
function sdayDaily() {
  if (typeof TRAIN !== 'undefined' && TRAIN.inc) return;
  const s = sdayS();
  if (s.sched || s.cur || s.wrap || S.day < s.next) return;
  const r = rng() * 4.2,
    k = r < 1 ? 'typhoon' : r < 2.3 ? 'rain' : r < 3.1 ? 'quake' : 'outage';
  const lv = S.day >= 20 && rng() < 0.35 ? 1 : 0;
  sdaySchedule(k, lv, false);
  s.next = S.day + 10 + Math.floor(rng() * 6);
}
// 排入一場災害（手動演練挑戰或隨機），預警期間可啟動應變措施
function sdaySchedule(k, lv, man) {
  const s = sdayS(),
    E = SDAY[k];
  if (s.sched || s.cur) return '已有災害進行中或預警中';
  if (s.wrap) return '上一場災害收尾中，完成結算後才能再開演練';
  if (lv && S.day < 20) return '重大等級第 20 日後開放';
  const lead = k === 'quake' ? (man ? 25 : 30 + rng() * 120) : E.lead[lv];
  s.sched = { k, lv, at: S.t + lead, ann: S.t, man: !!man, hide: k === 'quake', prep: {} };
  if (k !== 'quake')
    msg =
      E.ic +
      ' ' +
      E.warn[lv] +
      '（約 ' +
      Math.round(lead) +
      ' 秒後' +
      (k === 'outage' ? '停電' : '影響本市') +
      '）— 可至局本部災害管理科啟動應變措施';
  return '';
}
// 應變措施：預警或災害期間皆可啟動
function sdayPrep(p) {
  const s = sdayS(),
    ev = s.cur || s.sched,
    P = SDAY_PREP[p];
  if (!ev || !P || (ev.hide && !s.cur)) return;
  if (P.ev && !P.ev.includes(ev.k)) return;
  if (ev.prep[p]) return;
  const c = sdayPrepCost(p, ev.lv);
  if (S.money < c) {
    msg = '經費不足：' + P.n + ' 需 ' + fmtMoney(c);
    return;
  }
  S.money -= c;
  acctLog('sday', -c);
  ev.prep[p] = 1;
  if (p === 'power' && s.cur) {
    const c2 = s.cur;
    c2.t1 = c2.t0 + (c2.t1 - c2.t0) * 0.65;
  }
  msg = '已啟動：' + P.n + '（-' + fmtMoney(c) + '）';
}
// 義消待命：首車到場後，在地義消從附近（4～9 格外的道路）開民車或義消警備車趕到現場；任務結束就地解散、不存檔
function sdayVolSend(inc, cur) {
  let a = null;
  for (let r = 4; r <= 9 && !a; r++)
    for (let dx = -r; dx <= r && !a; dx++) {
      const dy = r - Math.abs(dx);
      for (const yy of dy ? [inc.ay + dy, inc.ay - dy] : [inc.ay]) {
        const xx = inc.ax + dx;
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        const k = K(xx, yy);
        if (RD[k] && RD[k] !== 4 && RD[k] !== 5) {
          a = [xx, yy];
          break;
        }
      }
    }
  if (!a) return;
  let si = 0,
    bd = INF;
  for (let i = 0; i < S.nst; i++) {
    const d = Math.abs(SPOT[i].p[0] - inc.x) + Math.abs(SPOT[i].p[1] - inc.y);
    if (d < bd) {
      bd = d;
      si = i;
    }
  }
  const civ = rng() < 0.55,
    g = 2 + Math.floor(rng() * 3);
  cur.vn = (cur.vn || 0) + 1;
  const u = addU(si, '警');
  u.temp = 1;
  u.vol = 1;
  u.volG = g;
  u.cs = SPOT[si].n + '義消' + (civ ? '民車' : '') + cur.vn;
  u.stn = SPOT[si].n + '義消分隊';
  u.x = a[0];
  u.y = a[1];
  reindex();
  if (send(inc, u)) {
    u.turn = 8 + rng() * 14;
    radio(
      inc,
      u.cs,
      '在地義消 ' +
        g +
        ' 組' +
        (civ ? '開自用車' : '搭義消警備車') +
        '趕往現場協助，預計 ' +
        (etaTo(u, inc) + Math.round(u.turn)) +
        ' 秒到達。',
    );
  } else u.gone = 1;
}
// T-CERT（社區自主防災編組）：災害期間部分案件已有防災士先行處置，爭取時間並提供現場情資
const SDAY_TCERT = { typhoon: 0.3, rain: 0.3, quake: 0.35, outage: 0.25 };
function sdayTcert(k, real) {
  if (k === 'smokerep')
    return real === undefined
      ? '防災士正在查看冒煙的那一戶'
      : rng() < 0.9
        ? real
          ? '防災士說屋內有火光、聞到燒焦味，已經疏散鄰居'
          : '防災士確認是發電機在排煙，屋主已經關機'
        : real
          ? '防災士說好像只是發電機，但不太確定'
          : '防災士說屋裡可能有東西在燒，不太確定';
  return (
    {
      flood: '防災士已協助一樓住戶撤到二樓，正在堆沙包',
      swift: '防災士在岸邊拋繩，持續用手電筒照著受困者',
      tree: '防災士已經拉起封鎖線，指揮車輛改道',
      powerline: '防災士已拉起警戒線，不讓民眾靠近',
      lift: '防災士已用對講機確認裡面的人狀況，持續安撫',
      gas: '防災士已關閉瓦斯總開關，正在疏散整棟住戶',
      collapse: '防災士已清點住戶，知道還有誰沒出來',
      slide: '防災士已疏散坡下住戶，正在清點人數',
      mfire: '防災士已用滅火器初期滅火，協助住戶疏散',
      homefall: '防災士在旁邊陪伴，幫傷者保暖、不讓他亂動',
      co: '防災士已打開門窗通風，把人移到戶外',
      ventpwr: '防災士送來行動電源，暫時讓呼吸器撐住',
      sinkhole: '防災士已拉起封鎖線、引導車輛繞道',
      drainfall: '防災士在孔口拋繩，持續跟落水者對話',
    }[k] || '防災士已在現場維持秩序，等一下會引導消防車進來'
  );
}
// 災害開始：計算影響範圍、道路減速，地震先湧入一波報案
function sdayBegin() {
  const s = sdayS(),
    sc = s.sched,
    E = SDAY[sc.k];
  s.sched = null;
  const cur = {
    id: s.seq++,
    k: sc.k,
    lv: sc.lv,
    man: sc.man,
    t0: S.t,
    t1: S.t + E.dur[sc.lv] * (sc.prep.power ? 0.65 : 1),
    sp: 4,
    prep: sc.prep,
    st: { n: 0, ok: 0, fail: 0, sF: 0, sR: 0, rep0: S.rep },
    area: null,
  };
  s.cur = cur;
  SDIMG = null;
  if (cur.k === 'outage') {
    if (cur.lv) cur.area = [OX, OY, OX + CITY, OY + CITY];
    else {
      const w = 13 + Math.floor(rng() * 5),
        cx = OX + w + Math.floor(rng() * Math.max(1, CITY - 2 * w)),
        cy = OY + w + Math.floor(rng() * Math.max(1, CITY - 2 * w));
      cur.area = [cx - w, cy - w, cx + w, cy + w];
    }
  }
  sdayGrid(cur);
  msg =
    E.ic +
    ' ' +
    sdayName(cur.k, cur.lv) +
    (cur.k === 'quake'
      ? '：' + (cur.lv ? '規模 6.8，本市震度 6 強，多處災情' : '規模 5.6，本市震度 4 級')
      : cur.k === 'outage'
        ? '：' + (cur.lv ? '全市停電' : '停電區域內號誌全暗')
        : '：災害應變開始') +
    '，請注意大量進線';
  if (cur.k === 'quake') {
    const n = E.burst[cur.lv] + (cur.prep.warn ? -1 : 0);
    for (let i = 0; i < n; i++) sdaySpawn(cur);
  }
}
function sdayInArea(cur, x, y) {
  const a = cur.area;
  return !a || (x >= a[0] && y >= a[1] && x < a[2] && y < a[3]);
}
function sdayGrid(cur) {
  const g = new Float32Array(N * N).fill(1),
    lv = cur.lv;
  if (cur.k === 'typhoon' || cur.k === 'rain') {
    const D = sdayFloodMap(),
      R = cur.k === 'rain' ? (lv ? 5 : 3) : 2,
      v = cur.k === 'rain' ? (lv ? 0.4 : 0.55) : lv ? 0.5 : 0.65,
      base = cur.k === 'typhoon' ? (lv ? 0.8 : 0.9) : 1;
    for (let k = 0; k < N * N; k++) g[k] = D[k] <= R ? v : base;
  } else if (cur.k === 'quake') {
    if (lv) for (let k = 0; k < N * N; k++) g[k] = RD[k] === 6 ? 0.3 : 0.9;
  } else if (cur.k === 'outage') {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (sdayInArea(cur, x, y)) g[K(x, y)] = 0.8;
  }
  SDS = g;
}
// 災害解除：道路恢復、義消解編；本次案件全部結案或逾時後才結算（收尾期最多 240 秒）
function sdayEnd() {
  const s = sdayS(),
    cur = s.cur;
  if (!cur) return;
  s.cur = null;
  SDS = null;
  SDIMG = null;
  cur.tw = S.t;
  s.wrap = cur;
  msg =
    SDAY[cur.k].ic +
    ' ' +
    sdayName(cur.k, cur.lv) +
    '解除，災害案件收尾中（尚有 ' +
    S.inc.filter((i) => i.sd === cur.id).length +
    ' 件），全部處理完畢後結算';
}
function sdaySettle() {
  const s = sdayS(),
    cur = s.wrap;
  if (!cur) return;
  s.wrap = null;
  const st = cur.st,
    done = st.ok + st.fail,
    rate = done ? st.ok / done : 1;
  let money = st.ok * (cur.lv ? 40 : 25),
    rg = 0;
  if (done && rate >= 0.9) {
    money += cur.lv ? 600 : 300;
    rg = repGain(cur.lv ? 8 : 4);
  } else if (rate >= 0.75) rg = repGain(cur.lv ? 3 : 1.5);
  S.money += money;
  acctLog('sday', money);
  const r = {
    k: cur.k,
    lv: cur.lv,
    man: cur.man,
    day: S.day,
    n: st.n,
    ok: st.ok,
    fail: st.fail,
    sF: st.sF,
    sR: st.sR,
    tc: st.tc || 0,
    money,
    rep: Math.round(rg * 10) / 10,
    grade: rate >= 0.9 ? 'A' : rate >= 0.75 ? 'B' : rate >= 0.5 ? 'C' : 'D',
  };
  s.log.unshift(r);
  s.log.length = Math.min(s.log.length, 8);
  msg =
    SDAY[cur.k].ic +
    ' ' +
    sdayName(cur.k, cur.lv) +
    '結算：處理 ' +
    st.ok +
    '/' +
    done +
    ' 件，評等 ' +
    r.grade +
    '，中央災害準備金 +' +
    fmtMoney(money) +
    (rg ? '，評鑑 +' + r.rep : '');
}
// 依權重挑選案類並在對應位置進線；應變措施調整時限與作業時間
function sdaySpawn(cur) {
  const E = SDAY[cur.k],
    P = cur.prep,
    ent = [];
  let tot = 0;
  for (const e of E.pool) {
    if (e[3] && !cur.lv) continue;
    let w = e[1];
    if (P.care && e[0] === 'ventpwr') w *= 0.4;
    if (P.care && e[0] === 'co') w *= 0.5;
    ent.push([e, w]);
    tot += w;
  }
  let r = rng() * tot,
    e = ent[0][0];
  for (const [x, w] of ent) {
    r -= w;
    if (r <= 0) {
      e = x;
      break;
    }
  }
  const k = e[0],
    D = sdayFloodMap();
  const where =
    e[2] === 'w'
      ? (x, y) => D[K(x, y)] <= 3
      : e[2] === 'm'
        ? (x, y) => {
            const z = zoneOf(x, y);
            return z === 'forest' || z === 'rural';
          }
        : e[2] === 'f'
          ? (x, y) => D[K(x, y)] <= (cur.lv ? 5 : 3) && (cur.lv || inCity(x, y))
          : cur.area
            ? (x, y) => sdayInArea(cur, x, y) && inCity(x, y)
            : (x, y) => inCity(x, y);
  const ov = { pm: {} },
    dl = SDAY_DLG[cur.k] && SDAY_DLG[cur.k][k];
  if (k === 'smokerep') {
    const real = rng() < (cur.lv ? 0.22 : 0.18);
    ov.pm.real = real ? 1 : 0;
    const r2 = rng();
    ov.sc = pick(
      real
        ? r2 < 0.55
          ? SDAY_SMOKE.r
          : r2 < 0.9
            ? SDAY_SMOKE.a
            : SDAY_SMOKE.f
        : r2 < 0.6
          ? SDAY_SMOKE.f
          : SDAY_SMOKE.a,
    );
  } else if (dl) ov.sc = pick(dl);
  let inc = null;
  for (let t = 0; t < 3 && !inc; t++) inc = spawn({ k, where, ov });
  if (!inc) return null;
  inc.sd = cur.id;
  cur.st.n++;
  let lm = P.eoc ? 1.3 : 1,
    dm = 1;
  if (rng() < (SDAY_TCERT[cur.k] || 0)) {
    inc.tcert = 1;
    lm *= 1.2;
    cur.st.tc = (cur.st.tc || 0) + 1;
    const vil = pick(['興中', '光華', '民權', '忠孝', '福德', '仁愛', '中正', '復興', '大同', '和平']) + '里';
    inc.tcertN = vil;
    inc.log.push({
      w: '民',
      s: '（' + vil + ' T-CERT 防災士）' + sdayTcert(k) + '。',
      t: (inc.log.length ? inc.log[inc.log.length - 1].t : 0) + 3,
    });
  }
  for (const p in SDAY_BOOST)
    if (P[p] && SDAY_BOOST[p].includes(k)) {
      lm *= 1.4;
      dm *= p === 'boat' ? 0.7 : 0.75;
    }
  if (lm !== 1) {
    inc.left = Math.round(inc.left * lm);
    inc.max = inc.left;
  }
  if (dm !== 1) inc.dur = Math.max(4, Math.round(inc.dur * dm));
  return inc;
}
// 每幀：預警倒數、災害期間額外進線、解編返隊的義消車
function sdayStep(dt) {
  if (typeof TRAIN !== 'undefined' && TRAIN.inc) return;
  const s = S.sday;
  if (!s) return;
  for (const u of S.units) {
    if (u.tempEnd && (u.st === 'idle' || u.st === 'oos')) u.gone = 1;
    if (u.vol && u.st === 'work' && !u.volOn) {
      u.volOn = 1;
      const ic = S.inc.find((i) => i.id === u.inc);
      if (ic) {
        ic.left = Math.min(ic.max + 60, ic.left + 12 * u.volG);
        ic.max = Math.max(ic.max, ic.left);
        ic.dur = Math.max(4, Math.round(ic.dur * 0.88));
        radio(ic, u.cs, '義消 ' + u.volG + ' 組到場，協助人力搬運、照明、交通管制與民眾安置。');
      }
    }
  }
  if (s.wrap && (S.t - s.wrap.tw > 240 || !S.inc.some((i) => i.sd === s.wrap.id))) sdaySettle();
  if (s.sched && S.t >= s.sched.at) sdayBegin();
  const cur = s.cur;
  if (!cur) return;
  if (!SDS) sdayGrid(cur);
  if (S.t >= cur.t1) {
    sdayEnd();
    return;
  }
  const p = (S.t - cur.t0) / Math.max(1, cur.t1 - cur.t0);
  const f =
    cur.k === 'quake' ? Math.pow(1 - p, 1.5) * 1.6 : cur.k === 'outage' ? 1.5 - p : 0.5 + 0.8 * Math.sin(Math.PI * p);
  cur.sp -= dt * Math.max(0.15, f);
  if (cur.sp <= 0) {
    sdaySpawn(cur);
    cur.sp = SDAY[cur.k].iv[cur.lv] * (0.6 + rng() * 0.8) * (cur.prep.warn ? 1.33 : 1);
  }
}
// 結案／逾時統計（sim-incident.js 呼叫）
function sdayDone(inc, ok) {
  const s = S.sday,
    cur = s && (s.cur && s.cur.id === inc.sd ? s.cur : s.wrap && s.wrap.id === inc.sd ? s.wrap : null);
  if (!cur) return;
  if (ok) cur.st.ok++;
  else cur.st.fail++;
}
// 停電疑似火警首車到場：多數為發電機白煙，少數為真火警需增援
function sdayReveal(inc, u) {
  if (inc.sd) {
    const s = S.sday,
      c = s && (s.cur && s.cur.id === inc.sd ? s.cur : s.wrap && s.wrap.id === inc.sd ? s.wrap : null);
    if (c && c.prep.vol && !inc.volSent && !u.vol) {
      inc.volSent = 1;
      sdayVolSend(inc, c);
    }
    if (inc.tcert && !inc.tcertR) {
      inc.tcertR = 1;
      if (!inc.tac && inc.work < inc.dur * 0.08) inc.work = Math.min(inc.dur * 0.08, inc.dur * 0.06);
      radio(
        inc,
        inc.tcertN + ' T-CERT',
        '我們是社區防災士，正在現場進行初期輕搜救——' +
          sdayTcert(inc.k, inc.k === 'smokerep' ? !!inc.pm.real : undefined) +
          '；我們裝備與能力有限，請消防隊接手主攻！',
      );
    }
  }
  if (inc.k !== 'smokerep') return false;
  inc.rev = 1;
  const s = S.sday,
    cur = s && (s.cur && s.cur.id === inc.sd ? s.cur : s.wrap && s.wrap.id === inc.sd ? s.wrap : null),
    st = cur ? cur.st : null;
  if (!inc.pm.real) {
    inc.dur = Math.min(inc.dur, 6);
    inc.pay = Math.round(inc.pay * 0.5);
    if (st) st.sF++;
    radio(
      inc,
      u.cs,
      '到達現場，' +
        pick([
          '住戶的發電機久未運轉，啟動時排出大量白煙，非火災，已協助移至戶外通風處。',
          '為店家柴油發電機排氣，無火光、無燃燒跡象，已宣導發電機勿置於室內。',
          '頂樓備用發電機積碳冒煙，現場無延燒，已請管委會關機檢修。',
        ]),
    );
    return true;
  }
  const why = pick([
    ['蠟燭', '蠟燭倒落引燃窗簾'],
    ['延長線', '延長線串接發電機過載起火'],
    ['發電機', '發電機置於室內，排氣管引燃雜物'],
    ['復電', '復電瞬間電器短路起火'],
  ]);
  if (st) st.sR++;
  inc.nm = '民宅火警（' + why[0] + '）';
  const add = sdayFlat('smokerep', [GB('water', 2), GB('ems', 1)]);
  for (const r of add) {
    const same = inc.need.find((x) => x.item === r.item);
    if (same) same.n = Math.max(same.n, r.n);
    else inc.need.push(r);
  }
  inc.dur = Math.round(inc.dur * 2.6);
  inc.pay = Math.round(inc.pay * 3);
  inc.pen += 8;
  inc.max += 30;
  inc.left += 30;
  inc.phs = ['到場查看', '佈線滅火', '殘火處理', '排煙通風', '衛教說明'];
  radio(inc, u.cs, '到達現場，確認為' + why[1] + '，火勢侷限室內，請求增派幫浦車與救護車。');
  return true;
}
function sdayFlat(k, groups) {
  const flat = [];
  for (const g of groups) {
    if (!g.k) {
      flat.push(g);
      continue;
    }
    for (const r of mkItems(g.k, g.n, g.als, (KITEM[k] && KITEM[k][g.k]) || g.items)) {
      const same = flat.find((x) => x.item === r.item);
      if (same) same.n = Math.max(same.n, r.n);
      else flat.push(r);
    }
  }
  return flat;
}
// 存檔讀回：進行中案件不保存，因此進行中的災害直接結束（不結算），預警保留
function sdayAfterLoad() {
  const s = S.sday;
  SDS = null;
  SDIMG = null;
  if (!s) return;
  s.cur = null;
  s.wrap = null;
  if (s.sched && s.sched.at < S.t) s.sched.at = S.t + 20;
}
// 頂部列：預警倒數或災害進行中
function sdayHud() {
  const s = S.sday;
  if (!s) return '';
  if (s.cur) {
    const c = s.cur;
    return SDAY[c.k].ic + ' ' + sdayName(c.k, c.lv) + ' 剩 ' + Math.max(0, Math.ceil(c.t1 - S.t)) + ' 秒';
  }
  if (s.sched && !s.sched.hide) {
    const c = s.sched;
    return (
      SDAY[c.k].ic +
      ' ' +
      sdayName(c.k, c.lv) +
      (c.k === 'outage' ? '預告' : '警報') +
      ' ' +
      Math.max(0, Math.ceil(c.at - S.t)) +
      ' 秒'
    );
  }
  return '';
}
// 戰略地圖：淹水區、停電區、地震封閉檢查中的橋梁
function sdayDrawMap(ctx, c, x0, x1, y0, y1) {
  const cur = S.sday && S.sday.cur;
  if (!cur) return;
  if (cur.k === 'typhoon' || cur.k === 'rain') {
    if (!SDIMG && SDS) {
      SDIMG = document.createElement('canvas');
      SDIMG.width = N;
      SDIMG.height = N;
      const g = SDIMG.getContext('2d'),
        im = g.createImageData(N, N);
      for (let k = 0; k < N * N; k++)
        if (SDS[k] < 0.7 && TR[k] !== 1) {
          const x = k % N,
            y = (k / N) | 0,
            o = (y * N + x) * 4;
          im.data[o] = 60;
          im.data[o + 1] = 130;
          im.data[o + 2] = 220;
          im.data[o + 3] = 80;
        }
      g.putImageData(im, 0, 0);
    }
    if (SDIMG) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(SDIMG, 0, 0, N * c, N * c);
      ctx.restore();
    }
  } else if (cur.k === 'outage' && cur.area) {
    const a = cur.area;
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,30,.32)';
    ctx.fillRect(a[0] * c, a[1] * c, (a[2] - a[0]) * c, (a[3] - a[1]) * c);
    ctx.strokeStyle = 'rgba(233,193,59,.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(a[0] * c, a[1] * c, (a[2] - a[0]) * c, (a[3] - a[1]) * c);
    ctx.setLineDash([]);
    ctx.fillStyle = '#e9c13b';
    ctx.font = '600 ' + Math.max(11, Math.min(c * 0.9, 18)) + 'px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('🔌 停電區', a[0] * c + 6, a[1] * c + 6);
    ctx.restore();
  } else if (cur.k === 'quake' && cur.lv) {
    ctx.save();
    ctx.strokeStyle = 'rgba(226,75,74,.85)';
    ctx.lineWidth = Math.max(1, c * 0.12);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (RD[K(x, y)] === 6) ctx.strokeRect(x * c + 1, y * c + 1, c - 2, c - 2);
    ctx.restore();
  }
}
// 局本部災害管理科：特殊日狀態、應變措施、演練挑戰與歷次結算
function sdayHQHTML() {
  const s = sdayS(),
    ev = s.cur || s.sched;
  let h = '<div class="shopg">特殊日災害應變</div>';
  if (s.wrap)
    h +=
      '<div class="sub" style="margin-bottom:4px">' +
      SDAY[s.wrap.k].ic +
      ' ' +
      sdayName(s.wrap.k, s.wrap.lv) +
      '已解除，收尾中：剩 ' +
      S.inc.filter((i) => i.sd === s.wrap.id).length +
      ' 件（已結案 ' +
      s.wrap.st.ok +
      '、逾時 ' +
      s.wrap.st.fail +
      '）</div>';
  if (ev && !(ev.hide && !s.cur)) {
    const E = SDAY[ev.k],
      on = !!s.cur;
    h +=
      '<div class="note" style="border-color:rgba(233,161,59,.45);background:rgba(233,161,59,.08)">' +
      E.ic +
      ' <b>' +
      sdayName(ev.k, ev.lv) +
      '</b> ' +
      (on
        ? '進行中，剩 ' +
          Math.ceil(s.cur.t1 - S.t) +
          ' 秒 · 已進線 ' +
          s.cur.st.n +
          ' 件（結案 ' +
          s.cur.st.ok +
          '、逾時 ' +
          s.cur.st.fail +
          '）' +
          (ev.k === 'outage' ? ' · 疑似火警：誤判 ' + s.cur.st.sF + '、真火警 ' + s.cur.st.sR : '') +
          (s.cur.st.tc ? ' · T-CERT 先行處置 ' + s.cur.st.tc + ' 件' : '')
        : '預計 ' + Math.ceil(ev.at - S.t) + ' 秒後' + (ev.k === 'outage' ? '停電' : '影響本市')) +
      (ev.man ? ' <span class="sub">（演練挑戰）</span>' : '') +
      '</div>';
    h += '<div class="buy hqbuy">';
    for (const p in SDAY_PREP) {
      const P = SDAY_PREP[p];
      if (P.ev && !P.ev.includes(ev.k)) continue;
      const c = sdayPrepCost(p, ev.lv),
        done = !!ev.prep[p];
      h +=
        '<button data-sdprep="' +
        p +
        '"' +
        (done || S.money < c ? ' disabled' : '') +
        (done ? ' class="on"' : '') +
        '><b>' +
        P.n +
        '</b> <span class="sub">' +
        (done ? '已啟動' : fmtMoney(c)) +
        '</span><br><span class="sub">' +
        P.d +
        '</span></button>';
    }
    h += '</div>';
  } else
    h +=
      '<div class="sub" style="margin-bottom:4px">目前無災害預警。特殊日約每 10～15 日隨機發生一次（地震無預警）；重大等級於第 20 日後出現。</div>';
  h +=
    '<div class="shopg">災害情境演練挑戰 <span class="sub">（立即發布預警；結算與隨機災害相同）</span></div><div class="buy hqbuy">';
  for (const k in SDAY)
    for (let lv = 0; lv < 2; lv++) {
      const lock = !!ev || !!s.wrap || (lv && S.day < 20);
      h +=
        '<button data-sdgo="' +
        k +
        ':' +
        lv +
        '"' +
        (lock ? ' disabled' : '') +
        '><b>' +
        SDAY[k].ic +
        ' ' +
        sdayName(k, lv) +
        '</b><br><span class="sub">' +
        (lv && S.day < 20
          ? '第 20 日後開放'
          : ev
            ? '災害進行中'
            : s.wrap
              ? '上一場收尾中'
              : '預警 ' +
                (k === 'quake' ? '無（25 秒後發生）' : SDAY[k].lead[lv] + ' 秒') +
                ' · 持續約 ' +
                SDAY[k].dur[lv] +
                ' 秒') +
        '</span></button>';
    }
  h += '</div>';
  if (s.log.length) {
    h += '<div class="shopg">歷次災害結算</div><div class="sec-log">';
    for (const r of s.log) {
      h +=
        '<div class="sec-lr"><span>第 ' +
        r.day +
        ' 日 ' +
        SDAY[r.k].ic +
        ' ' +
        sdayName(r.k, r.lv) +
        (r.man ? '（演練）' : '') +
        ' · 處理 ' +
        r.ok +
        '/' +
        (r.ok + r.fail) +
        (r.k === 'outage' ? ' · 疑似火警 ' + (r.sF + r.sR) + '（真 ' + r.sR + '）' : '') +
        (r.tc ? ' · T-CERT ' + r.tc : '') +
        '</span><span class="mono">' +
        r.grade +
        ' · +' +
        fmtMoney(r.money) +
        (r.rep ? ' · 評鑑 +' + r.rep : '') +
        '</span></div>';
    }
    h += '</div>';
  }
  return h;
}
// 特殊日道路減速（豪雨／颱風視線不良與停電號誌停擺）：具 AEB 環景或 V2X 智慧防撞的車輛可減緩部分行車降速（地震橋檢不減免）
function sdayUnitSlow(u, tk) {
  if (!SDS || modeOf(u.code) === 2) return 1;
  const raw = SDS[tk];
  if (!(raw < 1)) return raw;
  const cur = S.sday && S.sday.cur;
  if (!cur || (cur.k !== 'rain' && cur.k !== 'typhoon' && cur.k !== 'outage')) return raw;
  const st = u.vstats && u.vstats.safetyTier;
  if (st === 'adas_pro') return raw + (1 - raw) * (cur.k === 'outage' ? 0.55 : 0.45);
  if (st === 'adas') return raw + (1 - raw) * 0.25;
  return raw;
}
// 特殊日豪雨／颱風／停電號誌停擺之額外行車事故防護係數（具備 AEB／V2X 於惡劣天候與號誌停擺時額外降低事故機率）
function sdayCrashFactor(u) {
  const cur = S.sday && S.sday.cur;
  if (!cur || (cur.k !== 'outage' && cur.k !== 'typhoon' && cur.k !== 'rain')) return 1;
  const st = u.vstats && u.vstats.safetyTier;
  if (st === 'adas_pro') return cur.k === 'outage' ? 0.45 : 0.55;
  if (st === 'adas') return 0.75;
  return 1;
}
