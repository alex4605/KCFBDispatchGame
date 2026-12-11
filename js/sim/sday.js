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
  wildfire: {
    n: '山林大火',
    ic: '🔥',
    lv: ['乾旱林火警戒', '重大焚風山林大火'],
    lead: [130, 170],
    dur: [190, 250],
    iv: [22, 14],
    warn: [
      '連續乾旱與強風來襲，林業署與氣象署發布山林火災紅色警戒，山區濕度驟降',
      '強烈焚風與極端乾旱：氣象署發布重大山林大火特報，山區聚落面臨延燒威脅',
    ],
    pool: [
      ['grassfire', 5, 'm'],
      ['tentfire', 2, 'm'],
      ['powerline', 1.6, 'm'],
      ['smoke', 1.2],
      ['mfire', 1.1, 'm'],
      ['heat', 1.2],
      ['asthma', 1.2],
    ],
  },
  resilience: {
    n: '全國城鎮韌性防空演習',
    ic: '🪖',
    lv: ['全國城鎮韌性防空演習', '全國城鎮韌性防空演習（高壓測試）'],
    lead: [120, 160],
    dur: [180, 240],
    iv: [22, 15],
    warn: [
      '行政院與市政府啟動「全國城鎮韌性防空演習」動員：市區多處演練無人機撞擊未爆彈（UXO）、空襲防護與重要設施反特攻',
      '全國城鎮韌性防空演習（高壓測試）動員：防空警報、紅軍反特攻、無人機未爆彈、毒化與戰傷大傷救護同步展開',
    ],
    pool: [
      ['hazmat', 2.4],
      ['mfire', 3.2],
      ['collapse', 1.3],
      ['tactical', 1.5],
      ['terror', 0.45, '', 1],
      ['mci', 0.85],
      ['chem', 1.0],
      ['powerline', 1.6],
      ['ventpwr', 1.4],
      ['lift', 1.4],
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
  warn: { n: '細胞廣播預警', c: 150, d: '民眾提早避難與自主防災：災害案件進線量 -25%（山火聚落提早疏散）' },
  boat: { n: '預置救生艇與抽水機', c: 250, ev: ['typhoon', 'rain'], d: '積水、溪流、落海案件時限 +40%、作業時間 -30%' },
  usar: { n: '特搜隊預備待命', c: 300, ev: ['quake'], d: '倒塌、氣爆、大傷、電梯受困案件時限 +40%、作業時間 -25%' },
  power: { n: '電力公司優先復電協調', c: 250, ev: ['outage'], d: '停電時間縮短 35%' },
  care: {
    n: '維生器材個案關懷',
    c: 120,
    ev: ['outage'],
    d: '事先聯繫居家呼吸器個案並宣導發電機勿置室內：呼吸器斷電報案 -60%、一氧化碳 -50%',
  },
  wf_heli: {
    n: '空勤直升機預先駐點',
    c: 200,
    ev: ['wildfire'],
    d: '空勤總隊提前進駐本市：山林主火場 45 秒內即起飛吊桶灑水，且出勤頻率提升',
  },
  wf_crew: {
    n: '林務署與國軍預編待命',
    c: 180,
    ev: ['wildfire'],
    d: '地面救火班預置山區：山林主火場 60 秒內進場開闢防火線，效率 +35%',
  },
  wf_water: {
    n: '山區移動水囊與中繼站',
    c: 160,
    ev: ['wildfire'],
    d: '山區道路預置水槽與中繼加壓：山火視同穩定供水、地面水線壓制 +30%，雜草／山火時限 +40%',
  },
  res_opfor: {
    n: '國軍憲警聯合演訓協調',
    c: 180,
    ev: ['resilience'],
    d: '憲警與防爆小組提前進駐重要設施：反特攻與未爆彈（UXO）演習警方到場時間減半',
  },
  res_civ: {
    n: '民防團與防災士動員',
    c: 140,
    ev: ['resilience'],
    d: '動員民防與 T-CERT 協助避難引導：演習案件 T-CERT 覆蓋率倍增、時限 +35%',
  },
  res_med: {
    n: '戰備急救站與備援留守',
    c: 160,
    ev: ['resilience'],
    d: '預置戰備急救站並協調留守：演習救護作業時間 -25%，中途「終止演習」之議會／媒體代價減半',
  },
};
const SDAY_BOOST = {
  boat: ['flood', 'swift', 'mob'],
  usar: ['collapse', 'gasblast', 'majorind', 'mci', 'lift'],
  wf_water: ['forest', 'grassfire', 'tentfire'],
  res_med: ['mci', 'ventpwr'],
};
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
  wildfire: {
    grassfire: [
      ['乾旱風太大，山腳草坡突然竄出火苗', '火星一直往旁邊果園飄過來'],
      ['路邊雜草起火，焚風一吹燒得超快', '濃煙整片蓋住產業道路'],
    ],
    powerline: [['強風把山區高壓電線吹斷，掉在乾草堆冒火花', '周圍樹葉已經開始冒煙']],
    heat: [['焚風太熱又都是煙，山區巡園阿伯中暑倒在路邊', '意識有點迷糊、呼吸很快']],
  },
  resilience: {
    hazmat: [
      [
        '【演習想定】一架模擬自殺式無人機墜落撞擊廣場，殘骸中發現未引爆彈頭（UXO）',
        '裁判官要求劃設管制區並通報防爆小組處置',
      ],
    ],
    mfire: [['【演習想定】空襲警報後模擬彈著點引燃建物起火，現場施放演訓濃煙', '有多名假想受困民眾在樓上待援']],
    collapse: [['【演習想定】空襲模擬震波導致建物局部坍塌，多名假想傷患受困瓦礫下', '請啟動特搜破壞與支撐搜救演練']],
    tactical: [
      ['【演習想定】著城市迷彩、戴紅色頭盔的紅軍假想敵滲透重要基礎設施！', '請憲警特勤與消防啟動反特攻 RTF 聯合戒護'],
    ],
    terror: [
      [
        '【演習想定】多組城市迷彩、紅頭盔假想敵對重要關鍵基礎設施發動複合式破壞！',
        '同步模擬爆裂與化劑外洩，啟動分區指揮演練',
      ],
    ],
    mci: [['【演習想定】空襲波及車站周邊，現場設定大量戰傷假想傷患', '請開設檢傷分類站並分流後送各責任醫院']],
    chem: [['【演習想定】重要設施管線遭紅軍特攻破壞模擬毒化外洩', '請執行化物辨識、A 級止漏與除污站演練']],
    powerline: [['【演習想定】空襲造成配電線路斷裂倒塌，影響避難路線', '請警戒管制並協調電力搶修']],
    ventpwr: [['【演習想定】防空疏散斷電演練，社區維生器材個案備援電力告急', '請救護與防災士協助後備電源與轉送']],
    lift: [['【演習想定】空襲斷電導致地下防空避難大樓電梯受困', '內有假想避難民眾待救']],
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
// 排程：每日結算時檢查（訓練中不排；城鎮韌性防空演習為玩家主動發起，不隨機強制觸發）
function sdayDaily() {
  if (typeof TRAIN !== 'undefined' && TRAIN.inc) return;
  const s = sdayS();
  if (s.sched || s.cur || s.wrap || S.day < s.next) return;
  const r = rng() * 5.2,
    k = r < 1 ? 'typhoon' : r < 2.2 ? 'rain' : r < 3.0 ? 'quake' : r < 4.1 ? 'outage' : 'wildfire';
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
      (k === 'outage' ? '停電' : k === 'resilience' ? '開始演習' : '影響本市') +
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
  // 山林大火進行中補啟應變措施：即時生效於主山火案件
  if (s.cur && s.cur.k === 'wildfire') {
    for (const ic of S.inc) {
      if (ic.sd !== s.cur.id || !ic.sdWf) continue;
      if (p === 'wf_heli') {
        ic.wfHeliFast = 1;
        if (ic.wf && ic.wf.heli.st < 2) {
          ic.wf.heli.st = 1;
          ic.wf.heli.t = Math.min(ic.wf.heli.t || 45, 45);
        }
      } else if (p === 'wf_crew') {
        ic.wfCrewFast = 1;
        if (ic.wf && ic.wf.crew.st < 2) {
          ic.wf.crew.st = 1;
          ic.wf.crew.t = Math.min(ic.wf.crew.t || 60, 60);
        }
      } else if (p === 'wf_water') ic.wfWater = 1;
      else if (p === 'warn') ic.wfWarn = 1;
    }
  }
  // 城鎮韌性演習進行中補啟憲警聯合演訓協調：即時加速所有演習警方到場
  if (s.cur && s.cur.k === 'resilience' && p === 'res_opfor') {
    for (const ic of S.inc) {
      if (ic.sd === s.cur.id && ic.drill) ic.drillPolFast = 1;
    }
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
const SDAY_TCERT = { typhoon: 0.3, rain: 0.3, quake: 0.35, outage: 0.25, wildfire: 0.35, resilience: 0.35 };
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
      forest: '防災士已協助山區聚落住戶預先撤離，並在入口引導消防車上山',
      grassfire: '防災士已勸導附近農戶遠離火線並協助引導水箱車進入產業道路',
      hazmat: '民防與防災士已拉設無人機殘骸／未爆彈警戒線，引導周邊民眾撤離',
      tactical: '防災士已協助重要設施人員就地掩蔽並向憲警通報紅軍假想敵動向',
      terror: '民防團已完成周邊疏散與警戒引導，等待反特攻與分區救災編組接手',
      mci: '民防與防災士已協助將模擬戰傷傷患集中至預定檢傷區',
      chem: '防災士已引導上風處民眾避難，並標示模擬毒化警戒範圍',
    }[k] || '防災士已在現場維持秩序，等一下會引導消防車進來'
  );
}
// 災害開始：計算影響範圍、道路減速，地震先湧入一波報案，山林大火生成主山火戰役，韌性演習展開核心課目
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
    st: { n: 0, ok: 0, fail: 0, abort: 0, sF: 0, sR: 0, rep0: S.rep },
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
        : cur.k === 'wildfire'
          ? '：山區主火場爆發，請啟動山火作戰圖與聚落防護'
          : cur.k === 'resilience'
            ? '：全市演習課目展開（無人機 UXO、空襲防護、紅軍反特攻）；若車輛吃緊可隨時於案件中「終止演習」'
            : '：災害應變開始') +
    (cur.k === 'wildfire' || cur.k === 'resilience' ? '' : '，請注意大量進線');
  if (cur.k === 'quake') {
    const n = E.burst[cur.lv] + (cur.prep.warn ? -1 : 0);
    for (let i = 0; i < n; i++) sdaySpawn(cur);
  } else if (cur.k === 'resilience') {
    // 立即展開三項核心演習課目：無人機未爆彈 UXO、重要設施紅軍反特攻、空襲建物火警
    sdaySpawn(cur, 'hazmat');
    sdaySpawn(cur, cur.lv ? 'terror' : 'tactical');
    sdaySpawn(cur, 'mfire');
    cur.sp = E.iv[cur.lv] * (cur.prep.warn ? 1.33 : 1);
  } else if (cur.k === 'wildfire') {
    let wfInc = null;
    for (let t = 0; t < 4 && !wfInc; t++) wfInc = spawn({ k: 'forest', where: (x, y) => zoneOf(x, y) === 'forest' });
    if (wfInc) {
      wfInc.sd = cur.id;
      wfInc.sdWf = 1;
      wfInc.wfLv = cur.lv;
      wfInc.wfHeliFast = !!cur.prep.wf_heli;
      wfInc.wfCrewFast = !!cur.prep.wf_crew;
      wfInc.wfWater = !!cur.prep.wf_water;
      wfInc.wfWarn = !!cur.prep.warn;
      cur.st.n++;
      const lm = (cur.prep.eoc ? 1.3 : 1) * (cur.prep.wf_water ? 1.4 : 1);
      if (lm !== 1) {
        wfInc.left = Math.round(wfInc.left * lm);
        wfInc.max = wfInc.left;
      }
      if (rng() < (SDAY_TCERT.wildfire || 0.35) + (cur.prep.warn ? 0.35 : 0)) {
        wfInc.tcert = 1;
        cur.st.tc = (cur.st.tc || 0) + 1;
        wfInc.tcertN = pick(['美里', '旗峰', '杉林', '六龜', '甲仙', '燕坪']) + '里';
        wfInc.log.push({
          w: '民',
          s: '（' + wfInc.tcertN + ' T-CERT 防災士）' + sdayTcert('forest') + '。',
          t: (wfInc.log.length ? wfInc.log[wfInc.log.length - 1].t : 0) + 3,
        });
      }
    }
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
  } else if (cur.k === 'wildfire') {
    // 山區產業道路因濃煙與能見度下降略微減速
    const sv = lv ? 0.72 : 0.82;
    for (let k = 0; k < N * N; k++) if (RD[k] === 5) g[k] = sv;
  } else if (cur.k === 'resilience') {
    // 防空避難與演訓交通管制：市區幹道略微減速
    const sv = lv ? 0.82 : 0.88;
    for (let k = 0; k < N * N; k++) if (RD[k] === 2 || RD[k] === 3) g[k] = sv;
  }
  SDS = g;
}
// 災害解除：道路恢復、義消解編；本次案件全部結案或逾時後才結算（收尾期上限 SDAY_WRAP_MAX 秒，配合電腦處置工時校正後的長案件）
const SDAY_WRAP_MAX = 600;
function sdayEnd() {
  const s = sdayS(),
    cur = s.cur;
  if (!cur) return;
  s.cur = null;
  SDS = null;
  SDIMG = null;
  cur.tw = S.t;
  s.wrap = cur;
  if (cur.k === 'wildfire') {
    for (const ic of S.inc) {
      if (ic.sd === cur.id && ic.wf) {
        ic.wf.rain = 1;
        radio(ic, '氣象署', '鋒面雲系移入山區並降下間歇雨勢，火勢延燒與飛火顯著趨緩，請各分區加緊收尾！');
      }
    }
  }
  msg =
    SDAY[cur.k].ic +
    ' ' +
    sdayName(cur.k, cur.lv) +
    (cur.k === 'wildfire' ? '鋒面降雨移入，' : cur.k === 'resilience' ? '演習時段結束，' : '解除，') +
    (cur.k === 'resilience' ? '演習課目收尾中（尚有 ' : '災害案件收尾中（尚有 ') +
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
    abort = st.abort || 0,
    denom = done + abort,
    rate = denom ? st.ok / denom : 1;
  let money = st.ok * (cur.lv ? 40 : 25),
    rg = 0;
  if (denom && rate >= 0.9) {
    money += cur.lv ? 600 : 300;
    rg = repGain(cur.lv ? 8 : 4);
  } else if (denom && rate >= 0.75) rg = repGain(cur.lv ? 3 : 1.5);
  S.money += money;
  acctLog('sday', money);
  // 撐過災害：表現好全隊有成就感；表現差則挫折（停休命令的辛苦另計）
  if (typeof hrMoraleEv === 'function' && denom && !cur.man) {
    if (rate >= 0.9) hrMoraleEv(cur.lv ? 5 : 3, '撐過災害');
    else if (rate < 0.75) hrMoraleEv(-3, '災害應變挫敗');
  }
  const r = {
    k: cur.k,
    lv: cur.lv,
    man: cur.man,
    day: S.day,
    n: st.n,
    ok: st.ok,
    fail: st.fail,
    abort,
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
    denom +
    ' 件' +
    (abort ? '（終止演習 ' + abort + ' 件）' : '') +
    '，評等 ' +
    r.grade +
    '，中央災害準備金 +' +
    fmtMoney(money) +
    (rg ? '，評鑑 +' + r.rep : '');
}
// 城鎮韌性演習案件標記：設定課目名稱、UXO／紅軍假想敵旗標與憲警加速
const SDAY_DRILL_NM = {
  hazmat: '【演習】無人機撞擊・未爆彈 UXO',
  mfire: '【演習】空襲模擬・建物火警',
  collapse: '【演習】空襲模擬・建物坍塌',
  tactical: '【演習】重要設施反特攻（紅軍）',
  terror: '【演習】關鍵設施複合反特攻（紅軍）',
  mci: '【演習】空襲戰傷・大量傷患救護',
  chem: '【演習】關鍵設施毒化防護',
  powerline: '【演習】空襲配電受損・電線垂落',
  ventpwr: '【演習】戰備停電・居家維生器材',
  lift: '【演習】空襲斷電・避難電梯受困',
};
function sdayTagDrill(inc, cur) {
  inc.drill = 1;
  inc.nm = SDAY_DRILL_NM[inc.k] || '【演習】' + inc.nm;
  if (cur.prep.res_opfor) inc.drillPolFast = 1;
  if (inc.k === 'hazmat') inc.drillKind = 'uxo';
  if (inc.k === 'tactical' || inc.k === 'terror') inc.drillOpfor = 1;
}
// 計算中途「終止演習」的評鑑／議會／媒體代價；若轄區同時有真實急迫災情，代價大幅減免（甚至獲媒體正面肯定）
function sdayAbortCost(inc) {
  const s = S.sday,
    cur = s && (s.cur && s.cur.id === inc.sd ? s.cur : s.wrap && s.wrap.id === inc.sd ? s.wrap : null);
  const lv = cur ? cur.lv : 0;
  const hasMed = !!(cur && cur.prep && cur.prep.res_med);
  const realInc = S.inc.filter((x) => !x.drill && x.id !== inc.id);
  const realBusy =
    realInc.some((x) => {
      const K = KIND[x.k];
      return (K && (K.fire || K.cls === '火警' || K.cls === '搶救' || K.cls === '化災')) || x.pen >= 10;
    }) || realInc.length >= 2;
  if (realBusy) return { rep: -0.5, pol: -1, med: 1, realBusy: true };
  const major = inc.k === 'terror' || inc.k === 'tactical' || inc.k === 'collapse' || inc.k === 'mci';
  let rep = -(major ? 2.5 : 1.5) - (lv ? 0.5 : 0);
  let pol = -(major ? 6 : 4) - (lv ? 2 : 0);
  let med = -(major ? 5 : 3) - (lv ? 2 : 0);
  if (hasMed) {
    pol = Math.round(pol * 0.5);
    med = Math.round(med * 0.5);
  }
  return { rep, pol, med, realBusy: false };
}
// 立即終止單一演習課目並釋放所有出勤車輛
function sdayAbortDrill(inc) {
  if (!inc || !inc.drill) return false;
  const ac = sdayAbortCost(inc);
  for (const u of S.units) {
    if (u.inc !== inc.id) continue;
    u.inc = null;
    if (typeof crewDown === 'function') crewDown(u);
    home(u);
  }
  if (typeof TAC !== 'undefined' && TAC.open && TAC.id === inc.id && typeof tacClose === 'function') tacClose();
  const idx = S.inc.indexOf(inc);
  if (idx >= 0) S.inc.splice(idx, 1);
  if (sel === inc.id) sel = null;
  S.rep = Math.max(0, Math.round((S.rep + ac.rep) * 10) / 10);
  const H = typeof hazEnsure === 'function' ? hazEnsure() : S.hz;
  if (H && H.rel) {
    H.rel.pol = Math.max(0, Math.min(100, H.rel.pol + ac.pol));
    H.rel.med = Math.max(0, Math.min(100, H.rel.med + ac.med));
  }
  const s = S.sday,
    cur = s && (s.cur && s.cur.id === inc.sd ? s.cur : s.wrap && s.wrap.id === inc.sd ? s.wrap : null);
  if (cur) cur.st.abort = (cur.st.abort || 0) + 1;
  msg =
    '⏹ 已終止演習「' +
    inc.nm +
    '」並釋放所有車輛（評鑑 ' +
    ac.rep +
    '、議會 ' +
    ac.pol +
    '、媒體 ' +
    (ac.med > 0 ? '+' : '') +
    ac.med +
    (ac.realBusy ? '；因轄區真實急迫災情減免代價' : '') +
    '）';
  return true;
}
// 依權重挑選案類並在對應位置進線；應變措施調整時限與作業時間
function sdaySpawn(cur, forceK) {
  const E = SDAY[cur.k],
    P = cur.prep;
  let e;
  if (forceK) {
    e = E.pool.find((x) => x[0] === forceK) || [forceK, 1];
  } else {
    const ent = [];
    let tot = 0;
    for (const x of E.pool) {
      if (x[3] && !cur.lv) continue;
      let w = x[1];
      if (P.care && x[0] === 'ventpwr') w *= 0.4;
      if (P.care && x[0] === 'co') w *= 0.5;
      ent.push([x, w]);
      tot += w;
    }
    let r = rng() * tot;
    e = ent[0][0];
    for (const [x, w] of ent) {
      r -= w;
      if (r <= 0) {
        e = x;
        break;
      }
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
  if (cur.k === 'resilience') ov.drill = 1;
  let inc = null;
  for (let t = 0; t < 3 && !inc; t++) inc = spawn({ k, where, ov });
  if (!inc) return null;
  inc.sd = cur.id;
  if (cur.k === 'resilience') sdayTagDrill(inc, cur);
  cur.st.n++;
  let lm = (P.eoc ? 1.3 : 1) * (cur.k === 'resilience' && P.res_civ ? 1.35 : 1),
    dm = 1;
  const tcP = (SDAY_TCERT[cur.k] || 0) * (cur.k === 'resilience' && P.res_civ ? 2 : 1);
  if (rng() < Math.min(0.85, tcP)) {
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
  if (s.wrap && (S.t - s.wrap.tw > SDAY_WRAP_MAX || !S.inc.some((i) => i.sd === s.wrap.id))) sdaySettle();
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
      (c.k === 'outage' ? '預告' : c.k === 'resilience' ? '動員' : '警報') +
      ' ' +
      Math.max(0, Math.ceil(c.at - S.t)) +
      ' 秒'
    );
  }
  return '';
}
// 戰略地圖：淹水區、停電區、地震封閉檢查中的橋梁、山火區、城鎮韌性演習交管範圍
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
  } else if (cur.k === 'wildfire') {
    if (!SDIMG) {
      SDIMG = document.createElement('canvas');
      SDIMG.width = N;
      SDIMG.height = N;
      const g = SDIMG.getContext('2d'),
        im = g.createImageData(N, N);
      for (let k = 0; k < N * N; k++)
        if (TR[k] === 2) {
          const x = k % N,
            y = (k / N) | 0,
            o = (y * N + x) * 4;
          im.data[o] = 235;
          im.data[o + 1] = 110;
          im.data[o + 2] = 40;
          im.data[o + 3] = cur.lv ? 64 : 44;
        }
      g.putImageData(im, 0, 0);
    }
    if (SDIMG) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(SDIMG, 0, 0, N * c, N * c);
      ctx.restore();
    }
  } else if (cur.k === 'resilience') {
    ctx.save();
    ctx.strokeStyle = 'rgba(245,158,11,.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.strokeRect(OX * c, OY * c, CITY * c, CITY * c);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(180,83,9,.06)';
    ctx.fillRect(OX * c, OY * c, CITY * c, CITY * c);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '600 ' + Math.max(11, Math.min(c * 0.9, 17)) + 'px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('🪖 城鎮韌性演習區（防空疏散交管）', OX * c + 8, OY * c + 8);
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
      (s.wrap.k === 'resilience' ? '演習時段結束，收尾中：剩 ' : '已解除，收尾中：剩 ') +
      S.inc.filter((i) => i.sd === s.wrap.id).length +
      ' 件（已結案 ' +
      s.wrap.st.ok +
      '、逾時 ' +
      s.wrap.st.fail +
      (s.wrap.st.abort ? '、終止演習 ' + s.wrap.st.abort : '') +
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
          (s.cur.st.abort ? '、終止演習 ' + s.cur.st.abort : '') +
          '）' +
          (ev.k === 'outage' ? ' · 疑似火警：誤判 ' + s.cur.st.sF + '、真火警 ' + s.cur.st.sR : '') +
          (s.cur.st.tc ? ' · T-CERT 先行處置 ' + s.cur.st.tc + ' 件' : '')
        : '預計 ' +
          Math.ceil(ev.at - S.t) +
          ' 秒後' +
          (ev.k === 'outage' ? '停電' : ev.k === 'resilience' ? '開始演習' : '影響本市')) +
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
    if (typeof hrStopOrder === 'function') {
      const H = hrEnsure(),
        asked = H.stopFor === hrDisasterKey();
      h +=
        '<div class="shopg">停休命令</div><div class="buy hqbuy"><button data-hrplan="stop:1"' +
        (H.stop ? ' class="on"' : '') +
        '><b>下達停休命令</b><br><span class="sub">全體休假人員返隊上班，出勤量能大增；返隊時數計超勤，士氣承壓</span></button><button data-hrplan="stop:0"' +
        (!H.stop && asked ? ' class="on"' : '') +
        '><b>不下達</b><br><span class="sub">維持正常輪休，省超勤費</span></button></div>';
    }
  } else
    h +=
      '<div class="sub" style="margin-bottom:4px">目前無災害預警。特殊日約每 10～15 日隨機發生一次（地震無預警）；重大等級於第 20 日後出現。</div>';
  h +=
    '<div class="shopg">🪖 主動演訓：參與全國城鎮韌性防空演習 <span class="sub">（高壓壓力測試，不隨機強制觸發；車輛吃緊可於案件中「終止演習」）</span></div><div class="buy hqbuy">';
  for (let lv = 0; lv < 2; lv++) {
    const lock = !!ev || !!s.wrap || (lv && S.day < 20);
    h +=
      '<button data-sdgo="resilience:' +
      lv +
      '"' +
      (lock ? ' disabled' : '') +
      '><b>🪖 參與全國城鎮韌性防空演習' +
      (lv ? '（高壓測試）' : '') +
      '</b><br><span class="sub">' +
      (lv && S.day < 20
        ? '第 20 日後開放'
        : ev
          ? '災害或演習進行中'
          : s.wrap
            ? '上一場收尾中'
            : '動員預警 ' +
              SDAY.resilience.lead[lv] +
              ' 秒 · 持續約 ' +
              SDAY.resilience.dur[lv] +
              ' 秒 · UXO／空襲／紅軍反特攻／國軍悍馬聯防') +
      '</span></button>';
  }
  h += '</div>';
  const simOpen = typeof UI_FOLD !== 'undefined' && !!UI_FOLD.sdaySim;
  h +=
    '<div class="shopg" style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
    '<span>🧪 模擬演練 <span class="sub">（原本可能隨機發生之歷史性重大災難／特殊日情境）</span></span>' +
    '<button class="fold-btn" data-fold="sdaySim" style="flex-shrink:0;white-space:nowrap">' +
    (simOpen ? '▴ 收合' : '▸ 展開') +
    '</button></div>';
  if (simOpen) {
    if (typeof tacHistHqLaunchHTML === 'function') h += tacHistHqLaunchHTML();
    h +=
      '<div class="shopg">災害情境演練挑戰 <span class="sub">（立即發布預警；結算與隨機災害相同）</span></div><div class="buy hqbuy">';
    for (const k in SDAY) {
      if (k === 'resilience') continue;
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
    }
    h += '</div>';
  }
  if (typeof tacHistHqLogHTML === 'function') h += tacHistHqLogHTML();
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
        (r.ok + r.fail + (r.abort || 0)) +
        (r.abort ? '（終止 ' + r.abort + '）' : '') +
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
  if (!cur || (cur.k !== 'rain' && cur.k !== 'typhoon' && cur.k !== 'outage' && cur.k !== 'wildfire')) return raw;
  const st = u.vstats && u.vstats.safetyTier;
  if (st === 'adas_pro') return raw + (1 - raw) * (cur.k === 'outage' ? 0.55 : 0.45);
  if (st === 'adas') return raw + (1 - raw) * 0.25;
  return raw;
}
// 特殊日豪雨／颱風／停電號誌停擺／山火濃煙之額外行車事故防護係數（具備 AEB／V2X 於惡劣天候與視線不良時額外降低事故機率）
function sdayCrashFactor(u) {
  const cur = S.sday && S.sday.cur;
  if (!cur || (cur.k !== 'outage' && cur.k !== 'typhoon' && cur.k !== 'rain' && cur.k !== 'wildfire')) return 1;
  const st = u.vstats && u.vstats.safetyTier;
  if (st === 'adas_pro') return cur.k === 'outage' ? 0.45 : 0.55;
  if (st === 'adas') return 0.75;
  return 1;
}
