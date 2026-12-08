// 指揮中心下方即時輿情區：動態新聞跑馬燈＋網路即時評論（純展示層，不消耗模擬 rng）
'use strict';

const OPINION = {
  collapsed: false,
  /** @type {Array<{type:string,t:number,day:number,name:string,cls:string,addr:string,lv:number,ohca:boolean,pen:number,rg:number}>} */
  hist: [],
  newsKey: '',
  feedKey: '',
  built: false,
};

const OP_USERS = [
  ['PTT 港都板', 'kaohsiung_99'],
  ['Threads', '港都夜間外送員'],
  ['港都爆料公社', '騎車路過阿明'],
  ['在地社團', '左屯小市民'],
  ['Threads', '鼓山拿鐵控'],
  ['PTT 港都板', 'firefan_tw'],
  ['新聞直播間', '三民阿豪'],
  ['在地社團', '苓雅二寶媽'],
  ['港都爆料公社', '港邊吹風哥'],
  ['Threads', '鳳山通勤族'],
  ['PTT 港都板', 'old_driver_kh'],
  ['新聞直播間', '前鎮工程師'],
];

/** 確定性字串雜湊（零 rng 消耗） */
function opHash(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** 精簡地址顯示供跑馬燈與網友留言使用 */
function opShortAddr(addr) {
  const s = String(addr || '市區路段').trim();
  return s.length > 14 ? s.slice(0, 14) : s;
}

/** 開新局時重置輿情紀錄 */
function opinionReset() {
  OPINION.hist.length = 0;
  OPINION.newsKey = '';
  OPINION.feedKey = '';
}

/** 記錄案件結案／逾時事件供跑馬燈與網友即時反應 */
function opinionEvent(type, inc, extra) {
  if (!inc || inc.train) return;
  const Kd = typeof KIND !== 'undefined' && KIND[inc.k] ? KIND[inc.k] : { n: inc.k || '案件', cls: '其他', lv: 0 };
  OPINION.hist.unshift({
    type: String(type || 'close'),
    t: typeof S !== 'undefined' ? S.t : 0,
    day: typeof S !== 'undefined' ? S.day : 1,
    name: inc.nm || Kd.n,
    cls: Kd.cls || '其他',
    addr: opShortAddr(inc.addr),
    lv: Kd.lv || 0,
    ohca: !!(inc.pm && inc.pm.ohca),
    pen: extra && typeof extra.pen === 'number' ? extra.pen : 0,
    rg: extra && typeof extra.rg === 'number' ? extra.rg : 0,
  });
  if (OPINION.hist.length > 10) OPINION.hist.length = 10;
}

/** 產生即時新聞跑馬燈項目（反映特殊日、進行中案件、近期結果、路況與媒體信任度） */
function opinionHeadlines() {
  const out = [];
  if (typeof S === 'undefined' || !S) return out;

  // 1. 特殊日災害頭條
  if (S.sday && S.sday.active && typeof SDAY !== 'undefined' && SDAY[S.sday.active]) {
    const sd = SDAY[S.sday.active];
    out.push({
      tag: '防災快訊',
      lv: 'crit',
      text: '港都市啟動「' + sd.n + '」應變中心，消防局全線提升戒備，呼籲市民遠離危險區域並配合指引',
    });
  }

  // 2. 進行中案件（依緊急度與等級排序，最多取 3 則）
  const active = (S.inc || [])
    .filter((i) => !i.train)
    .map((i) => ({
      inc: i,
      urg: typeof radioUrgency === 'function' ? radioUrgency(i) : 0,
      lv: (typeof KIND !== 'undefined' && KIND[i.k] && KIND[i.k].lv) || 0,
    }))
    .sort((a, b) => b.urg - a.urg || b.lv - a.lv || a.inc.id - b.inc.id)
    .slice(0, 3);

  for (const item of active) {
    const inc = item.inc;
    const Kd = (typeof KIND !== 'undefined' && KIND[inc.k]) || { n: inc.k, cls: '其他', lv: 0 };
    const nm = inc.nm || Kd.n;
    const ad = opShortAddr(inc.addr);
    const al = inc.al | 0;
    const hasTrap = inc.pm && inc.pm.trap > 0;
    const isViol = /active|hostage|brawl|polinj|terror|bomb/.test(inc.k);
    if (isViol) {
      out.push({
        tag: '突發快訊',
        lv: 'crit',
        incId: inc.id,
        text: ad + '驚傳「' + nm + '」！警消聯手拉起封鎖線處置，請周邊人車立即改道避讓',
      });
    } else if (/火警/.test(Kd.cls) || Kd.w) {
      out.push({
        tag: item.urg >= 2 || al >= 2 ? '火警快訊' : '即時火訊',
        lv: item.urg >= 2 || al >= 2 ? 'crit' : 'warn',
        incId: inc.id,
        text:
          ad +
          '發生' +
          nm +
          (al >= 2 ? '（已升級 ' + al + ' 級派遣）' : '') +
          (hasTrap ? '，現場傳有人員受困，消防人車全力佈線搶救中' : '，消防局已派遣多車趕赴現場灌救'),
      });
    } else if (inc.pm && inc.pm.ohca) {
      out.push({
        tag: '緊急救護',
        lv: 'crit',
        incId: inc.id,
        text: ad + '傳出民眾無呼吸心跳（OHCA），119 線上指導急救並火速派遣救護車搶命',
      });
    } else if (/救助/.test(Kd.cls)) {
      out.push({
        tag: '即時救援',
        lv: item.urg >= 2 ? 'crit' : 'warn',
        incId: inc.id,
        text: ad + '通報「' + nm + '」，消防特搜與救災器材車已出動進行搶救與交通管制',
      });
    } else {
      out.push({
        tag: '即時動態',
        lv: item.urg >= 1 ? 'warn' : 'info',
        incId: inc.id,
        text: ad + '接獲「' + nm + '」報案，港都 119 救護與勤務人車正加速處置中',
      });
    }
  }

  // 3. 近期結案或逾時新聞（取最近 2 則、遊戲內 260 秒內）
  let histAdded = 0;
  for (const h of OPINION.hist) {
    if (histAdded >= 2) break;
    if (S.t - h.t > 260) continue;
    if (h.type === 'timeout') {
      out.push({
        tag: '輿情焦點',
        lv: 'crit',
        text: h.addr + '「' + h.name + '」救援逾時引發地方關切，市議會要求檢討調度效率與人車配置',
      });
      histAdded++;
    } else if (h.lv >= 1 || h.ohca || histAdded === 0) {
      out.push({
        tag: '任務捷報',
        lv: 'good',
        text: h.addr + '「' + h.name + '」圓滿排除結案，現場警消辛勞獲周邊民眾肯定致謝',
      });
      histAdded++;
    }
  }

  // 4. 市區路況、媒體信任與日常宣導補位（平穩時期維持跑馬燈生動不斷訊）
  if (typeof trafficHudSummary === 'function') {
    const tr = trafficHudSummary();
    if (tr && (tr.jamCount >= 2 || tr.congestedPct >= 30)) {
      out.push({
        tag: '交通快報',
        lv: 'warn',
        text: '港都市區目前車流「' + tr.label + '」，消防局呼籲用路人聽聞警笛務必禮讓救災與救護車輛',
      });
    }
  }
  const med = S.hz && S.hz.rel && typeof S.hz.rel.med === 'number' ? S.hz.rel.med : null;
  if (med !== null && med <= 45) {
    out.push({
      tag: '媒體關注',
      lv: 'warn',
      text: '近期多起災防處置受媒體高度檢視（媒體信任度 ' + Math.round(med) + '），局本部呼籲加強透明說明',
    });
  } else if (S.rep < 58) {
    out.push({
      tag: '市政焦點',
      lv: 'warn',
      text: '港都消防勤務評鑑下滑至 ' + Math.round(S.rep) + ' 分，市民期待指揮中心強化應變速度',
    });
  }
  if (out.length < 3) {
    out.push({
      tag: '港都快訊',
      lv: 'info',
      text:
        '港都市政府消防局全天候守候市民安全，累計已完成 ' +
        (S.solved || 0) +
        ' 件救援任務，現有 ' +
        (S.units ? S.units.filter((u) => u.st === 'idle').length : 0) +
        ' 部救災救護車輛待命',
    });
  }
  if (out.length < 3) {
    out.push({
      tag: '防災宣導',
      lv: 'good',
      text: '消防局提醒居家安裝住宅用火災警報器、保持防火巷淨空；遇緊急狀況請冷靜撥打 119 詳述地址',
    });
  }
  return out;
}

/** 產生 4 則貼近台灣社群風格的網路即時評論（依現況動態切換，零 rng 消耗） */
function opinionComments() {
  const out = [];
  if (typeof S === 'undefined' || !S) return out;
  const slot = Math.floor((S.t || 0) / 14);
  const pickUser = (seed) => OP_USERS[opHash(seed) % OP_USERS.length];
  const add = (seed, mood, text, incId) => {
    const [src, user] = pickUser(seed);
    out.push({ src, user, mood, text, incId: incId || 0 });
  };

  // A. 特殊日社群熱議
  if (S.sday && S.sday.active && typeof SDAY !== 'undefined' && SDAY[S.sday.active]) {
    const sd = SDAY[S.sday.active];
    const pool = [
      '今天「' + sd.n + '」超有感，剛出門就聽到好幾台消防車鳴笛，第一線真的辛苦了！',
      '大家今天沒事少出門啦，' + sd.n + '期間別去湊熱鬧添亂，讓救護車好過一點🙏',
      '看到港都消防局提前佈署因應' + sd.n + '，這次準備蠻到位的，推一個',
    ];
    add('sday|' + S.sday.active + '|' + slot, 'urg', pool[opHash('sd|' + slot) % pool.length]);
  }

  // B. 進行中案件即時直擊留言（最多 2 則）
  const active = (S.inc || [])
    .filter((i) => !i.train)
    .map((i) => ({
      inc: i,
      urg: typeof radioUrgency === 'function' ? radioUrgency(i) : 0,
      lv: (typeof KIND !== 'undefined' && KIND[i.k] && KIND[i.k].lv) || 0,
    }))
    .sort((a, b) => b.urg - a.urg || b.lv - a.lv || a.inc.id - b.inc.id);

  for (let idx = 0; idx < active.length && out.length < 3; idx++) {
    const inc = active[idx].inc;
    const urg = active[idx].urg;
    const Kd = (typeof KIND !== 'undefined' && KIND[inc.k]) || { n: inc.k, cls: '其他', lv: 0 };
    const ad = opShortAddr(inc.addr);
    const nm = inc.nm || Kd.n;
    const hasUnit = typeof onScene === 'function' && onScene(inc).length > 0;
    const h = opHash('inc|' + inc.id + '|' + slot);
    let pool;
    let mood = urg >= 2 ? 'urg' : 'neu';
    if (/active|hostage|brawl|polinj|terror|bomb/.test(inc.k)) {
      pool = [
        '剛經過' + ad + '整個封路，一堆警車跟救護車狂閃燈，大家快繞道！',
        ad + '那邊好像發生' + nm + '，拜託警察跟消防同仁都平安無事🙏',
        '現場氣氛超緊繃，聽到救護車一直在待命，希望不要再有人受傷了',
      ];
      mood = 'urg';
    } else if (/火警/.test(Kd.cls) || Kd.w) {
      pool =
        urg >= 2
          ? [
              ad + '那邊黑煙竄超高！遠遠就聞到焦味，消防車一台接一台衝進去🔥',
              '剛剛分隊火警鈴響超急，整排消防車衝出去支援' + ad + '，拜託天佑港都！',
              '水線已經拉好幾條進去了，希望火勢快點控制住、所有人都平安脫困🙏',
            ]
          : [
              '路過' + ad + '看到好多台消防車，好像是' + nm + '，經過的記得別圍觀擋路',
              '剛剛聽到鳴笛聲超響，查一下原來是' + ad + '有火警，辛苦打火弟兄了',
              ad + '附近目前有交通管制，剛要買晚餐只能繞路，願平安無事',
            ];
    } else if (inc.pm && inc.pm.ohca) {
      pool = [
        '剛在' + ad + '看到救護車飛奔過去，前面的車都有靠邊讓道，拜託一定要救回來！',
        '剛剛聽到分隊救護雙音警鈴響起馬上衝出門，每一秒都在搶命啊🙏',
        ad + '現場好像有人倒下，119 救護人員已經接手急救了，加油！',
      ];
      mood = 'urg';
    } else if (/tree|smokerep/.test(inc.k)) {
      pool = [
        ad + '這邊' + nm + '害車道全堵住，還好消防隊很快到場處理，不然下班直接卡死',
        '剛看到消防車停在' + ad + '架設器材，原本以為出大事，幸好有即時來排除',
      ];
    } else if (/救助/.test(Kd.cls)) {
      pool = [
        ad + '剛看到特搜器材車開過去，好像是' + nm + '，希望受困的人順利脫困',
        '現場已經圍起警戒線，消防員在搶救中，路過的拜託別停下來拍照啦',
        '剛在路口禮讓消防車往' + ad + '方向去，效率蠻快的，推一個',
      ];
    } else if (!hasUnit && inc.left < (inc.max || 120) * 0.55) {
      pool = [
        ad + '這邊通報' + nm + '好一陣子了，救護車快到了嗎？現場看起來蠻急的',
        '剛剛在' + ad + '看到有人在招手等救護車，希望車隊快點突破車陣趕到',
      ];
      mood = 'neg';
    } else {
      pool = [
        '剛剛經過' + ad + '有救護車閃燈停路邊，好像是' + nm + '，大家行車注意安全',
        '聽到救護車的喔伊喔伊經過路口，今天港都 119 也是超忙碌，辛苦了！',
        ad + '這邊救護人員已經到場處置了，專業又冷靜，給個讚👍',
      ];
      mood = 'pos';
    }
    add('c|' + inc.id + '|' + idx + '|' + slot, mood, pool[h % pool.length], inc.id);
  }

  // C. 近期結案／逾時網友回饋
  if (OPINION.hist.length && out.length < 4) {
    const h0 = OPINION.hist[0];
    if (S.t - h0.t <= 300) {
      const idx = opHash('hist|' + h0.t + '|' + slot);
      if (h0.type === 'timeout') {
        const pool = [
          h0.addr + '那件' + h0.name + '最後好像逾時了…是不是最近人手太吃緊？',
          '剛剛看新聞說' + h0.addr + '救援延誤，希望局裡檢討派遣流程別再漏接',
          '同時段案件太多嗎？感覺剛才救災能量有點拉警報，指揮中心要撐住啊',
        ];
        add('ht|' + h0.t + '|' + slot, 'neg', pool[idx % pool.length]);
      } else {
        const pool = [
          h0.addr + '的' + h0.name + '順利結案了！警消反應超快，給港都消防一個大推👏',
          '剛剛還很擔心' + h0.addr + '那邊，還好已經安全排除了，辛苦所有出勤同仁！',
          '看到消防車收裝備準備返隊了，真的每次都靠他們撐住這座城市💪',
        ];
        add('hc|' + h0.t + '|' + slot, 'pos', pool[idx % pool.length]);
      }
    }
  }

  // D. 城市日常／評鑑／路況社群氛圍補滿至 4 則
  const ambientPool =
    S.rep >= 85
      ? [
          ['pos', '今天港都路上聽聞警笛大家都有自動靠邊讓道，素質越來越好讚讚👍'],
          ['neu', '經過分隊看到車庫整齊排滿待命消防車，莫名覺得很有安全感'],
          ['pos', '剛看到港都消防局宣導裝住警器，週末打算買兩顆回老家裝起來'],
          ['neu', '今天天氣不錯，希望 119 的電話都安安靜靜的，平安就是福～'],
          ['pos', '朋友說前陣子家人叫救護車，港都救護員處置超專業又溫柔，真心感謝'],
        ]
      : S.rep < 58
        ? [
            ['neg', '最近感覺港都救災案件接連出狀況，市府是不是該補預算添購新車了？'],
            ['neg', '這幾天看新聞一直報救援延誤，希望指揮中心調度可以再快一點'],
            ['neu', '基層消防員其實很累吧，希望上面資源配置跟派遣能再最佳化'],
            ['neu', '大家平常多注意用火用電安全，少一件意外就是幫 119 減輕負擔'],
          ]
        : [
            ['neu', '剛在路口等紅燈看到消防車鳴笛通過，車陣讓出一條路畫面蠻帥的'],
            ['pos', '港都這幾年的救護跟防災效率其實有在進步，給前線人員加油！'],
            ['neu', '剛剛路過分隊看到救護車剛返隊補器材，24 小時待命真的不容易'],
            ['pos', '提醒大家消防栓前面真的不要違停啦，關鍵時刻會害死人！'],
            ['neu', '今天累計已經平安處理不少案件了，辛苦安民指揮中心跟各分隊同仁'],
          ];

  let k = 0;
  while (out.length < 4 && k < ambientPool.length) {
    const pickIdx = (slot + k * 2) % ambientPool.length;
    const [m, txt] = ambientPool[pickIdx];
    add('amb|' + pickIdx + '|' + slot, m, txt);
    k++;
  }
  return out.slice(0, 4);
}

/** 決定跑馬燈狀態燈號顏色（crit 紅／warn 琥珀／ok 綠） */
function opinionStatusLevel() {
  if (typeof S === 'undefined' || !S) return 'ok';
  if (S.sday && S.sday.active) return 'crit';
  if (S.inc && S.inc.some((i) => !i.train && typeof radioUrgency === 'function' && radioUrgency(i) >= 2)) return 'crit';
  if (S.inc && S.inc.some((i) => !i.train)) return 'warn';
  return 'ok';
}

function opinionNewsHTML(items) {
  const seg = items
    .map((it) => {
      const attrs = it.incId ? ' data-opfocus="' + it.incId + '" role="button" tabindex="0"' : '';
      return (
        '<span class="op-item op-' +
        it.lv +
        '"' +
        attrs +
        '><em class="op-tag">' +
        esc(it.tag) +
        '</em>' +
        esc(it.text) +
        '</span>'
      );
    })
    .join('<span class="op-sep" aria-hidden="true">◆</span>');
  // 複製兩份串接以實現無縫循環跑馬燈，依字數微調捲動秒數
  const chars = items.reduce((a, x) => a + x.text.length + x.tag.length + 4, 0);
  const dur = Math.max(24, Math.min(68, Math.round(chars * 0.34)));
  return (
    '<div class="op-marquee" style="animation-duration:' +
    dur +
    's"><div class="op-seg">' +
    seg +
    '<span class="op-sep" aria-hidden="true">◆</span></div><div class="op-seg" aria-hidden="true">' +
    seg +
    '<span class="op-sep">◆</span></div></div>'
  );
}

function opinionFeedHTML(comments) {
  return comments
    .map((c) => {
      const attrs = c.incId ? ' data-opfocus="' + c.incId + '" title="點擊定位並查看該起案件"' : '';
      return (
        '<article class="op-card op-m-' +
        c.mood +
        (c.incId ? ' is-link' : '') +
        '"' +
        attrs +
        '><div class="op-chd"><span class="op-src">' +
        esc(c.src) +
        '</span><span class="op-user">' +
        esc(c.user) +
        '</span><i class="op-mdot" aria-hidden="true"></i></div><div class="op-txt">' +
        esc(c.text) +
        '</div></article>'
      );
    })
    .join('');
}

/** 更新指揮中心下方的輿情區 DOM（跑馬燈與網友評論分開 diff，避免跑馬燈重置跳動） */
function opinionUpdate() {
  const bar = typeof document !== 'undefined' ? document.getElementById('opinionBar') : null;
  if (!bar) return;
  if (!OPINION.built || !bar.querySelector('.op-track')) {
    bar.innerHTML =
      '<div class="op-news">' +
      '<span class="op-live" id="opLive"><i class="op-dot"></i><span>港都即時新聞</span></span>' +
      '<div class="op-track" id="opTrack"></div>' +
      '<button class="op-tog" id="opTog" data-optog="1" title="收合／展開下方網路即時評論">' +
      (OPINION.collapsed ? '展開輿情 ▴' : '收合評論 ▾') +
      '</button>' +
      '</div>' +
      '<div class="op-feed-wrap">' +
      '<div class="op-flbl"><span>網路即時評論</span><small>港都社群監測</small></div>' +
      '<div class="op-feed" id="opFeed"></div>' +
      '</div>';
    OPINION.built = true;
    OPINION.newsKey = '';
    OPINION.feedKey = '';
  }
  bar.classList.toggle('collapsed', OPINION.collapsed);
  const live = document.getElementById('opLive');
  if (live) {
    const lv = opinionStatusLevel();
    live.dataset.lv = lv;
  }
  const tog = document.getElementById('opTog');
  if (tog) {
    const lbl = OPINION.collapsed ? '展開輿情 ▴' : '收合評論 ▾';
    if (tog.textContent !== lbl) tog.textContent = lbl;
  }

  const headlines = opinionHeadlines();
  const nk = headlines.map((h) => h.tag + ':' + h.lv + ':' + h.text).join('|');
  if (nk !== OPINION.newsKey) {
    OPINION.newsKey = nk;
    const tr = document.getElementById('opTrack');
    if (tr) tr.innerHTML = opinionNewsHTML(headlines);
  }

  if (!OPINION.collapsed) {
    const comments = opinionComments();
    const fk = comments.map((c) => c.src + ':' + c.user + ':' + c.mood + ':' + c.text).join('|');
    if (fk !== OPINION.feedKey) {
      OPINION.feedKey = fk;
      const fd = document.getElementById('opFeed');
      if (fd) fd.innerHTML = opinionFeedHTML(comments);
    }
  }
}

/** 收合／展開網路即時評論列（保留跑馬燈並重算畫布尺寸） */
function opinionToggle() {
  OPINION.collapsed = !OPINION.collapsed;
  opinionUpdate();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      if (typeof size === 'function') size();
    });
  } else if (typeof size === 'function') {
    size();
  }
}
