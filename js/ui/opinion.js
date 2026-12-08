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
      text: '「' + sd.n + '」應變中心開設，各分隊加派人力待命，沒事別往危險區域跑',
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
        text: ad + '發生「' + nm + '」，警方封鎖現場，附近道路暫時管制',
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
          (al >= 2 ? '，已加派至 ' + al + ' 級' : '') +
          (hasTrap ? '，據報有人受困' : '，消防車陸續到場'),
      });
    } else if (inc.pm && inc.pm.ohca) {
      out.push({
        tag: '緊急救護',
        lv: 'crit',
        incId: inc.id,
        text: ad + '有人倒地沒呼吸心跳，派遣員電話指導家屬 CPR，救護車趕往中',
      });
    } else if (/救助/.test(Kd.cls)) {
      out.push({
        tag: '即時救援',
        lv: item.urg >= 2 ? 'crit' : 'warn',
        incId: inc.id,
        text: ad + '「' + nm + '」，消防人員到場救援，部分車道封閉',
      });
    } else {
      out.push({
        tag: '即時動態',
        lv: item.urg >= 1 ? 'warn' : 'info',
        incId: inc.id,
        text: ad + '「' + nm + '」，119 已派車處理',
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
        tag: '地方關切',
        lv: 'crit',
        text: h.addr + '「' + h.name + '」等太久才有車到，議員要消防局說清楚',
      });
      histAdded++;
    } else if (h.lv >= 1 || h.ohca || histAdded === 0) {
      out.push({
        tag: '後續',
        lv: 'good',
        text: h.addr + '「' + h.name + '」處理完畢，現場解除管制',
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
        text: '市區車流「' + tr.label + '」，聽到警笛請靠邊讓一下',
      });
    }
  }
  const med = S.hz && S.hz.rel && typeof S.hz.rel.med === 'number' ? S.hz.rel.med : null;
  if (med !== null && med <= 45) {
    out.push({
      tag: '媒體關注',
      lv: 'warn',
      text: '消防局近來處置屢被媒體追問（媒體信任度 ' + Math.round(med) + '），外界要求公開說明',
    });
  } else if (S.rep < 58) {
    out.push({
      tag: '市政焦點',
      lv: 'warn',
      text: '消防勤務評鑑掉到 ' + Math.round(S.rep) + ' 分，市民抱怨車來得慢',
    });
  }
  if (out.length < 3) {
    out.push({
      tag: '港都快訊',
      lv: 'info',
      text:
        '今天到目前處理 ' +
        (S.solved || 0) +
        ' 件，在隊待命 ' +
        (S.units ? S.units.filter((u) => u.st === 'idle').length : 0) +
        ' 部車',
    });
  }
  if (out.length < 3) {
    out.push({
      tag: '防災宣導',
      lv: 'good',
      text: '家裡記得裝住警器、防火巷別堆東西；打 119 先講地址',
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
      '「' + sd.n + '」今天真的有感，出門十分鐘聽到三台消防車',
      sd.n + '期間沒事就待家裡啦，不要跑去看熱鬧',
      '分隊門口車都排好了，看來這次' + sd.n + '有先準備',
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
        ad + '整條封起來了，警車一排，要過去的先繞',
        ad + '那邊是' + nm + '？有人知道狀況嗎',
        '住附近，樓下全是警察，救護車停在巷口沒走',
      ];
      mood = 'urg';
    } else if (/火警/.test(Kd.cls) || Kd.w) {
      pool =
        urg >= 2
          ? [
              ad + '那個煙好黑，隔兩條街都聞得到',
              '分隊車一台接一台出去，往' + ad + '方向',
              '在對面看，水線拉了好幾條進去，人應該都有出來吧',
            ]
          : [
              '路過' + ad + '一堆消防車，' + nm + '的樣子，別停下來看擋到路',
              '剛剛笛聲一直響，原來' + ad + '火警',
              ad + '那邊管制，晚餐要繞一大圈 QQ',
            ];
    } else if (inc.pm && inc.pm.ohca) {
      pool = [
        '剛在' + ad + '看到救護車衝過去，前面車子都有讓，拜託救回來',
        '住分隊旁邊，鈴一響不到一分鐘救護車就出去了',
        ad + '有人倒在地上，路人在壓胸，救護車剛到',
      ];
      mood = 'urg';
    } else if (/tree|smokerep/.test(inc.k)) {
      pool = [ad + '這邊' + nm + '，車道堵一半，下班的注意', '消防車停在' + ad + '，還以為出大事，結果是' + nm];
    } else if (/救助/.test(Kd.cls)) {
      pool = [
        ad + '剛看到救助器材車開過去，好像是' + nm,
        '拉封鎖線了，路過的不要停下來拍啦',
        '剛在路口讓消防車，往' + ad + '那邊開',
      ];
    } else if (!hasUnit && inc.left < (inc.max || 120) * 0.55) {
      pool = [ad + '這邊打 119 好一陣子了，車還沒到…', ad + '有人站路邊在等救護車，這個時段車超多'];
      mood = 'neg';
    } else {
      pool = [
        ad + '救護車停路邊閃燈，' + nm + '吧，經過的慢一點',
        '今天救護車好像特別多，一直聽到喔伊喔伊',
        ad + '救護車到了，人已經在處理',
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
          h0.addr + '那件' + h0.name + '車很晚才到欸，人手不夠嗎',
          '新聞說' + h0.addr + '等很久，這種真的會出人命',
          '剛才是不是案子全擠在一起？車都派光了吧',
        ];
        add('ht|' + h0.t + '|' + slot, 'neg', pool[idx % pool.length]);
      } else {
        const pool = [
          h0.addr + '那個' + h0.name + '處理完了，車來得蠻快的',
          h0.addr + '那邊解除了，路通了',
          '消防車在收水帶了，應該沒事了',
        ];
        add('hc|' + h0.t + '|' + slot, 'pos', pool[idx % pool.length]);
      }
    }
  }

  // D. 城市日常／評鑑／路況社群氛圍補滿至 4 則
  const ambientPool =
    S.rep >= 85
      ? [
          ['pos', '今天路上聽到警笛大家都有讓，難得'],
          ['neu', '經過分隊，車都在車庫裡，今天應該還算平靜'],
          ['pos', '被宣導洗腦了，週末要買住警器回老家裝'],
          ['neu', '今天好安靜，連救護車都沒聽到幾台'],
          ['pos', '上次家裡叫救護車，來的那幾個人超冷靜，真的感謝'],
        ]
      : S.rep < 58
        ? [
            ['neg', '最近出包好多次，是車不夠還是人不夠'],
            ['neg', '這幾天新聞一直在講救護車晚到，有點扯'],
            ['neu', '基層一定很累，罵也罵不到他們身上吧'],
            ['neu', '延長線不要一直串啦，少一件是一件'],
          ]
        : [
            ['neu', '等紅燈遇到消防車，整排車往兩邊讓，蠻帥的'],
            ['pos', '老實說這幾年救護車來的速度有變快'],
            ['neu', '路過分隊，救護車剛回來在補東西，又要準備下一趟了'],
            ['pos', '消防栓前面不要停車啦，每次都有人停'],
            ['neu', '今天案子好像蠻多的，警笛一整天沒停過'],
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
