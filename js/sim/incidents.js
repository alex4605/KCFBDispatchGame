// 案件生成：災情參數、報案對話
'use strict';
function nearHyd(inc) {
  const f = getF(inc, 0);
  let b = null,
    bd = INF;
  for (const h of S.hyd) {
    const d = f.D[K(h[0], h[1])];
    if (d < bd) {
      bd = d;
      b = h;
    }
  }
  if (!b) return { h: null, d: 999, p: null, cl: 0 };
  let k = K(b[0], b[1]);
  const p = [];
  while (f.P[k] >= 0) {
    k = f.P[k];
    const c = cellOf(k);
    p.push([(c / N) | 0, c % N]);
  }
  return { h: b, d: Math.round(bd), p, cl: RD[K(b[0], b[1])] || 2 };
}

function arrNeed(level, wild, trap) {
  const acc = {},
    tbl = wild ? WARR : ARR;
  for (let l = 1; l <= level; l++) for (const it of tbl[l]) acc[it[0]] = (acc[it[0]] || 0) + it[1];
  const order = ['11', '21', '57', '61', '75', '71', '履', '41', '91'];
  return order
    .filter((c) => acc[c])
    .map((c) => {
      const als = c === '91' && trap >= 1;
      // 山區（WARR）：越野警備車可代替指揮車與救助車
      const codes = (ALT[c] || [c]).concat(wild && (c === '41' || c === '71') ? ['43'] : []);
      return G(codes, acc[c], LB[c] + (c === '91' ? (als ? ' ALS' : ' BLS') : ''), als ? 1 : 0);
    });
}
function mkFire(d) {
  const area = Math.round((30 + rng() * rng() * (d.wild ? 520 : 300)) / 5) * 5;
  const load = d.fac
    ? wpick({ 高: 0.45, 極高: 0.4, 中: 0.15 })
    : d.wild
      ? wpick({ 中: 0.5, 高: 0.4, 低: 0.1 })
      : wpick({ 低: 0.28, 中: 0.42, 高: 0.24, 極高: 0.06 });
  const r = rng();
  const trap = d.wild
    ? r < 0.85
      ? 0
      : 1
    : r < 0.4
      ? 0
      : r < 0.66
        ? 1
        : r < 0.84
          ? 2
          : r < 0.94
            ? 3
            : 4 + Math.floor(rng() * 3);
  const stab = wpick({ 高: 0.74, 中: 0.2, 低: 0.06 });
  let lvl = 1;
  if (area >= 120 || trap >= 2 || load === '高' || load === '極高' || d.hi) lvl = 2;
  if (area >= 340 || trap >= 5 || (stab === '低' && area >= 180) || (load === '極高' && area >= 240)) lvl = 3;
  const need = arrNeed(lvl, d.wild, trap);
  if (trap >= 1 && !need.some((g) => g.c.indexOf('71') >= 0)) need.push(G(['71'], 1, '救助器材車'));
  if (stab === '低' && !d.wild) need.push(G(['履'], 1, '消防機器人'));
  if (load === '極高' && !need.some((g) => g.c.indexOf('57') >= 0) && !d.wild) need.push(G(['57'], 1, '泡沫車'));
  const LF = { 低: 0.85, 中: 1, 高: 1.25, 極高: 1.5 }[load];
  const tot = need.reduce((a, g) => a + g.n, 0);
  return {
    need,
    pm: { area, load, trap, stab, lvl },
    dur: Math.round((10 + tot * 1.5) * LF * (1 + area / 420)),
    t: 130 + lvl * 30 + (d.wild ? 40 : 0),
    pay: Math.round(700 + area * 8 + trap * 600 + lvl * 900),
    pen: 7 + trap * 3 + lvl * 2 + (stab === '低' ? 5 : 0),
  };
}
function vsOf(m, round2, improved) {
  const j = (x, d) => Math.max(0, Math.round(x + (rng() * 2 - 1) * d));
  if (m.lv === 2 || m.dead) return { bt: m.dead ? '—' : m.bt, hr: 0, bp: '0/0', sp: 0, av: 'U' };
  const k = round2 ? (improved ? 1 : -1) : 0;
  const hr = j(m.hr - k * 6, 3),
    sp = Math.min(100, j(m.sp + k * 3, 1));
  const sys = Math.round(parseInt(m.bp) + k * 4 + (rng() * 8 - 4));
  const dia = Math.round(parseInt(m.bp.split('/')[1]) + k * 2);
  return { bt: (m.bt + (rng() * 0.2 - 0.1)).toFixed(1), hr, bp: sys + '/' + dia, sp, av: m.av };
}
function mkMed() {
  const r = rng(),
    tier = r < 0.55 ? 0 : r < 0.86 ? 1 : 2;
  const pool = MED.filter((m) => m.lv === tier && m.a),
    m = pick(pool),
    ci = MED.indexOf(m);
  if (tier === 2)
    return {
      need: [G(['91'], 1, '救護 ALS', 1), GB('manpower', 1)],
      pm: { als: 1, ohca: 1, cc: ci },
      dur: 18,
      pay: 1800,
      pen: 18,
    };
  return {
    need: [G(['91'], 1, tier ? '救護 ALS' : '救護 BLS', tier ? 1 : 0)],
    pm: { als: tier === 1, cc: ci },
    dur: tier ? 14 : 8,
    pay: tier ? 900 : 480,
    pen: tier ? 12 : 8,
  };
}
function mkTrap() {
  const trap = 1 + Math.floor(rng() * 3),
    als = trap >= 2;
  const need = [
    G(['71'], 1, '救助器材車'),
    G(['91'], Math.max(1, Math.ceil(trap / 2)), als ? '救護 ALS' : '救護 BLS', als ? 1 : 0),
    G(['11', '16'], 2, '幫浦車'),
  ];
  if (trap >= 2) need.push(G(['41'], 1, '指揮車'));
  return { need, pm: { trap }, dur: 12 + trap * 2, pay: 1100 + trap * 520, pen: 10 + trap * 2 };
}
const CALM = {
  open: ['先不要緊張，慢慢講，我在聽。', '深呼吸一下，我一步一步問你。', '好，我知道你很急，先穩住，我馬上幫你處理。'],
  urgent: ['拜託你們快一點！', '怎麼辦，他看起來很不舒服！', '車子大概要多久才會到？', '我好怕，我不知道要怎麼做'],
  reply: [
    '請保持冷靜，我會一直陪你講電話。',
    '你做得很好，我們正在安排{V}前往。',
    '別擔心，我們馬上派遣{V}，先照我的指示做。',
    '我知道你很擔心，我們正調派{V}趕過去，先撐一下。',
  ],
  ack: ['好，我知道了，拜託快一點。', '好，我照你說的做。', '了解，我先退到旁邊等。'],
  fireHome: [
    '請先離開屋內，不要回去拿東西。',
    '低姿勢往外走，出去後把門帶上可以擋煙。',
    '到了外面先確認家人有沒有都出來。',
  ],
  fireHi: ['不要搭電梯，走安全梯往下撤離。', '若樓梯間濃煙太重，請回屋內關門塞門縫待救。'],
  fireOut: ['請所有人退到上風處安全距離，不要靠近火場。', '請協助提醒周邊人車遠離現場。'],
  fireWild: ['請不要靠近火場，往上風處移動。', '請留在安全的地方，幫我們注意火勢往哪個方向燒。'],
  emsHome: ['繼續陪著他，注意他的呼吸。', '如果他狀況變差，馬上再打回來。', '把門打開、燈打亮，方便救護人員找到。'],
  emsOut: ['繼續陪著他，注意他的呼吸與意識。', '請在路旁安全處協助引導救護車。'],
  rescue: ['請不要自己冒險施救，等消防隊專業處理。', '請先離開危險區域，保持安全距離。'],
  police: ['收到，我們會跟貴分局保持聯繫。', '麻煩請同仁協助引導人員進場。'],
  other: ['收到，我們會盡快派人過去處理。', '請先在安全的地方等候。'],
  duty: ['謝謝您的檢舉，我們會依規定處理。', '如需補充資料，可以再來電告知。'],
};
const K_OUTFIRE = {
  carfire: 1,
  hwfire: 1,
  tanker: 1,
  tentfire: 1,
  grassfire: 1,
  wastefire: 1,
  gasstn: 1,
  aircraft: 1,
  airlanding: 1,
  ship: 1,
  container: 1,
  tunnel: 1,
  acfire: 1,
  solarfire: 1,
};
const K_HIFIRE = { hifire: 1, skyscraper: 1, deptfire: 1, hospfire: 1, nursing: 1, dorm: 1 };
const K_OUTEMS = {
  rtc: 1,
  hiway: 1,
  pileup: 1,
  buscrash: 1,
  train: 1,
  derail: 1,
  transit: 1,
  drown: 1,
  swift: 1,
  mob: 1,
  kayak: 1,
  fishing: 1,
  diveacc: 1,
  fall: 1,
  crowd: 1,
  mci: 1,
  sport: 1,
  heat: 1,
  burn: 1,
};
const K_BEHAV = { psych: 1, crisis: 1, selfharm: 1, suicall: 1, dv: 1, campus: 1 };
const addrKnown = (inc) => !inc || inc.rev || inc.train || inc.addrAt === undefined || S.t - inc.t0 >= inc.addrAt;
const addrText = (inc) => (addrKnown(inc) ? inc.addr : '📍 位置確認中（' + (inc.addrHint || '定位中') + '）');
function calmPass(L, d, inc) {
  if (!L.length) return L;
  const last = L[L.length - 1];
  if (last.w !== '台') return L;
  const k = inc.k,
    body = L.slice(0, -1),
    out = [];
  const key =
    d.cls === '公務'
      ? 'duty'
      : d.police
        ? 'police'
        : d.cls === '火警'
          ? 'fire'
          : d.cls === '救護' || d.carry
            ? 'ems'
            : d.cls === '救助'
              ? 'rescue'
              : 'other';
  const isDead = k === 'doa' || k === 'odor' || !!inc.pm.dead;
  const isForced = k === 'forced';
  const isBehav = !!K_BEHAV[k];
  const canCalm = d.cls !== '公務' && !d.police && !d.gps;
  // 開場安撫僅插入在第一句報案內容之後（問地址之前），絕不在報完地址後才問地址
  let calmed = 0;
  for (let i = 0; i < body.length; i++) {
    out.push(body[i]);
    if (!calmed && i === 1 && body[i].w === '民' && canCalm && rng() < 0.4) {
      out.push({ w: '台', s: pick(CALM.open), calm: 1 });
      calmed = 1;
    }
  }
  const V = key === 'fire' ? '消防車' : key === 'ems' ? '救護車' : key === 'rescue' ? '救援車隊' : '車輛';
  const canSeePerson = !isDead && !isForced && (key === 'ems' || inc.pm.trap > 0 || inc.pm.cc !== undefined);
  const tense =
    canCalm &&
    !d.hoax &&
    !isDead &&
    !isForced &&
    (inc.pm.als || inc.pm.ohca || inc.pm.trap > 0 || d.fire || rng() < 0.35);
  const genericLast = /^(收到，車輛|消防車跟救護車|車已經出勤|我們馬上安排派遣|收到，我們馬上安排派遣)/.test(last.s);
  if (tense) {
    out.push({ w: '民', s: pick(CALM.urgent.filter((x) => canSeePerson || x.indexOf('他') < 0)) });
    if (genericLast) out.push({ w: '台', s: pick(CALM.reply).replace('{V}', V) });
    else out.push(last);
  } else {
    out.push(last);
  }
  // 僅在結尾尚未含具體安全指示時，補上最多 1 句符合情境的叮囑（中間插一句民眾回應，避免受理員連講 3 句）
  let pool;
  if (key === 'duty') pool = CALM.duty;
  else if (key === 'police') pool = CALM.police;
  else if (isDead || isForced || isBehav) pool = [];
  else if (key === 'fire') {
    if (d.wild) pool = CALM.fireWild;
    else if (d.road || d.fac || K_OUTFIRE[k]) pool = CALM.fireOut;
    else if (k === 'hoaxfire' || k === 'alarm') pool = ['請先留意現場有無異常煙味或聲響。'];
    else if (d.hi || K_HIFIRE[k]) pool = CALM.fireHi.concat(CALM.fireHome.slice(0, 2));
    else pool = CALM.fireHome;
  } else if (key === 'ems') {
    if (inc.pm.ohca) pool = [];
    else pool = d.road || K_OUTEMS[k] ? CALM.emsOut : CALM.emsHome;
  } else if (key === 'rescue') pool = CALM.rescue;
  else pool = CALM.other;
  const lastS = out[out.length - 1].s;
  const dedup = pool.filter(
    (s) =>
      !(lastS.includes('不要自行') && s.includes('不要自己')) &&
      !(lastS.includes('安全距離') && s.includes('安全距離')) &&
      !(lastS.includes('不要靠近') && s.includes('不要靠近')) &&
      !(lastS.includes('引導') && s.includes('引導')),
  );
  if (dedup.length && !d.police && d.cls !== '公務' && !inc.pm.ohca && rng() < 0.65) {
    if (canCalm && !d.hoax) out.push({ w: '民', s: pick(CALM.ack) });
    out.push({ w: '台', s: pick(dedup) });
  }
  for (let i = 0; i < out.length; i++) {
    out[i].t = i * 2.4;
    if (typeof radioNormText === 'function') out[i].s = radioNormText(out[i].s);
  }
  const ai = out.findIndex((x) => x.addrLine);
  inc.addrAt = d.police || d.gps || inc.train || ai < 0 ? 0 : out[ai].t;
  return out;
}
// 依報地址方式（電箱／路燈／里程碑／地標前・附近／門牌）產生報案人回報位置的對話
function addAddrExchange(L, inc, ask, fallback) {
  const add = (w, s, f) => L.push(Object.assign({ w, s, t: L.length * 2.4 }, f || {}));
  const ak = inc.addrKind,
    cue = inc.addrCue || inc.addr;
  if (ak === 'pole') {
    add('台', ask || '附近有門牌，或電線桿、電箱編號嗎？');
    add('民', '這邊沒有門牌，我看到旁邊寫著「' + cue + '」。', { addrLine: 1 });
    add('台', '收到，已用電力公司電力座標反查定位。');
    return;
  }
  if (ak === 'lamp') {
    add('台', ask || '確切地址在哪裡？路邊有路燈編號嗎？');
    add('民', '我在路邊不清楚幾號，旁邊路燈寫「' + cue + '」。', { addrLine: 1 });
    add('台', '收到，已依路燈編號定位確認位置。');
    return;
  }
  if (ak === 'mile') {
    add('台', ask || '請告訴我大概在哪個里程碑附近？');
    add('民', '大概在 ' + cue + ' 附近。', { addrLine: 1 });
    return;
  }
  if (ak === 'lmk_front' || ak === 'lmk_near') {
    add('台', ask || '地址或附近有什麼明顯地標嗎？');
    add('民', '就在 ' + cue + ' 這邊！', { addrLine: 1 });
    return;
  }
  add('台', ask || '地址在哪裡？');
  add('民', fallback || inc.addr + '。', { addrLine: 1 });
}
function mkLog(k, d, inc) {
  const L = [],
    add = (w, s, f) => L.push(Object.assign({ w, s, t: L.length * 2.4 }, f || {})),
    p = inc.pm;
  if (!d.police) add('台', '119 消防隊，請說您的位置和狀況。');
  if (d.fire) {
    add(
      '民',
      pick(
        d.hi
          ? ['大樓高層一直冒煙，警報器響個不停', '樓上在燒，樓梯間都是煙下不去']
          : d.wild
            ? ['山上有一片濃煙，看起來越燒越大', '產業道路旁邊的雜木林在燒，風很大']
            : d.fac
              ? ['鐵皮工廠在燒，旁邊堆了很多桶子', '工業區傳出爆炸聲，黑煙很大']
              : [
                  '隔壁在燒，火從窗戶竄出來',
                  '二樓一直冒白煙，聞到很重的燒焦味',
                  '頂樓加蓋那邊有火光，整片都紅的',
                  '我家廚房油鍋起火，我拿鍋蓋蓋不住',
                  '神明廳的香爐倒了，桌布整個燒起來',
                  '客廳沙發起火，整個房間都是黑煙',
                  '臥室電線走火，門外都聞得到焦味',
                ],
      ),
    );
    addAddrExchange(
      L,
      inc,
      '地址在哪裡？',
      d.wild
        ? inc.addr + '附近，從路邊就看得到。'
        : inc.addr + '，大門在' + pick(['大馬路邊', '巷子裡面', '後面的小路']) + '。',
    );
    add('台', d.wild ? '附近還有沒有人？' : '裡面還有沒有人？');
    add(
      '民',
      d.wild
        ? p.trap >= 1
          ? '有一個人還在上面沒下來，電話打不通'
          : '沒看到人，附近的人都離開了'
        : p.trap >= 3
          ? '裡面應該還有好幾個人沒出來，我聽到有人在喊'
          : p.trap === 2
            ? '好像還有兩個人在裡面'
            : p.trap === 1
              ? '有一個人還沒看到出來，不確定'
              : '人都跑出來了，都在外面等',
    );
    add('台', '火燒多大、燒到哪裡了？');
    add(
      '民',
      d.wild
        ? p.area < 80
          ? '一小片在燒，煙很濃'
          : p.area < 180
            ? '燒了一大片，一直往上坡燒'
            : '整面山坡都在燒，風一吹又更大'
        : p.area < 80
          ? '看起來一個房間在燒'
          : p.area < 180
            ? '整層都是火，窗戶都破了'
            : '一整棟都在燒，隔壁也快燒到了',
    );
    if (p.stab !== '高' && !d.wild)
      add('民', '剛剛有東西掉下來，' + (p.stab === '低' ? '牆壁看起來快垮了' : '感覺結構有點怪'));
    add('台', '我們馬上安排派遣，請退到安全距離等候。');
  } else if (d.med) {
    const M = MED[p.cc] || MED[0];
    add('民', M.a);
    addAddrExchange(L, inc, '地址給我一下。', inc.addr + '。');
    add('台', M.q);
    add('民', M.b);
    add(
      '台',
      p.ohca
        ? '我們馬上派救護車，如果他沒有呼吸，我可以在線上教您壓胸。'
        : p.als
          ? '我們馬上派救護車，請讓他保持不動，注意他的呼吸。'
          : '我們馬上派救護車，先讓他坐著休息，不要隨意移動。',
    );
  } else if (d.trap) {
    add(
      '民',
      pick(
        d.hw
          ? ['國道上連環撞，有車翻過去了', '高速公路有車自撞，已經塞住了']
          : [
              '機車跟小客車對撞，人壓在車底下',
              '汽車自撞護欄，駕駛卡在裡面',
              '有一台車翻在路邊，裡面的人出不來',
              '砂石車跟轎車撞在一起，轎車整個變形',
              '公車跟機車擦撞，騎士倒在車底下',
              '路口三台車追撞，有人說脖子很痛不敢動',
            ],
      ),
    );
    addAddrExchange(L, inc, '確切位置？', inc.addr + (d.hw ? '，往南方向。' : '，路口附近。'));
    add('台', '有幾個人受困？');
    add('民', p.trap + ' 個出不來，' + (p.trap >= 2 ? '有人流很多血' : '意識還清楚'));
    add('台', '我們馬上安排派遣消防車與救護車。');
  } else if (d.police) {
    const sc = inc.pm.sc || pick(d.dlg),
      W = '警';
    add('台', '港都市政府消防局，請說。');
    add(W, sc[0]);
    add('台', '確切位置？');
    add(W, inc.addr + '，我們的人在現場。', { addrLine: 1 });
    add('台', d.q || '傷者狀況？');
    add(W, sc[1]);
    add('台', d.close || '收到，我們馬上安排派遣，請協助引導。');
  } else {
    const sc = inc.pm.sc || pick(inc.pm.special && d.sp ? d.sp : d.dlg || [['現場狀況不明', '我也說不上來']]);
    const ln = Array.isArray(sc) ? sc : [sc];
    add('民', ln[0]);
    if (d.gps) {
      add('台', '系統定位中。');
      add('民', '（系統）座標定位：' + inc.addr + '附近。', { addrLine: 1 });
    } else addAddrExchange(L, inc, '地址在哪裡？', inc.addr + '。');
    if (ln[1]) {
      add('台', inc.pm.special && d.spq ? d.spq : d.q || '現場現在什麼情況？');
      add('民', ln[1]);
    }
    if (d.close) add('台', d.close);
    else if (d.pol)
      add(
        '台',
        K_BEHAV[k]
          ? '請保持冷靜、不要刺激對方，我們馬上安排派遣並協請警方到場。'
          : '收到，請保持安全距離不要靠近，我們馬上安排派遣並協請警方到場。',
      );
    else if (d.pow)
      add(
        '台',
        k === 'elec'
          ? '請不要靠近變電箱，也不要用水潑，我們馬上安排派遣並通報電力公司斷電。'
          : '請遠離帶電區域與設備，切勿觸碰或潑水，我們馬上安排派遣並通知相關單位斷電。',
      );
    else if (k === 'birth') add('台', '讓產婦側躺、不要用力，我們馬上派救護車，我會在線上指導您。');
    else add('台', '收到，我們馬上安排派遣。');
  }
  return calmPass(L, d, inc);
}
function zoneOf(x, y) {
  for (let i = 0; i < 4; i++) {
    const c = cls(x + DIR[i][0], y + DIR[i][1]);
    if (c === 4 || c === 7) return 'hiway';
  }
  if (ter(x, y) === 7) return 'industry';
  for (let i = 0; i < 4; i++) if (ter(x + DIR[i][0], y + DIR[i][1]) === 7) return 'industry';
  if (ter(x, y) === 4) return 'airport';
  if (ter(x, y) === 3) return 'port';
  for (let i = 0; i < 4; i++) if (ter(x + DIR[i][0], y + DIR[i][1]) === 3) return 'port';
  if (ter(x, y) === 2) return 'forest';
  for (let i = 0; i < 4; i++) if (ter(x + DIR[i][0], y + DIR[i][1]) === 2) return 'forest';
  for (let i = 0; i < 4; i++) if (ter(x + DIR[i][0], y + DIR[i][1]) === 1) return 'water';
  return inCity(x, y) ? 'city' : 'rural';
}
