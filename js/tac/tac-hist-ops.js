// 戰術指揮：歷史性案件模式 Phase 3
// 動態總指揮事件（風向突變、聯訪記者會決策、分區 AI 緊急求助）、戰區總指揮 AAR 結案評分、戰史檔案與局本部專案模擬啟動
'use strict';

const TAC_HIST_WINDS = [
  { d: [0, 1], nm: '北風 3 m/s' },
  { d: [-0.71, 0.71], nm: '東北風 3 m/s' },
  { d: [-1, 0], nm: '東風 3 m/s' },
  { d: [-0.71, -0.71], nm: '東南風 3 m/s' },
  { d: [0, -1], nm: '南風 3 m/s' },
  { d: [0.71, -0.71], nm: '西南風 3 m/s' },
  { d: [1, 0], nm: '西風 3 m/s' },
  { d: [0.71, 0.71], nm: '西北風 3 m/s' },
];

const TAC_HIST_SCENARIOS = [
  {
    k: 'collapse2',
    kind: 'collapse',
    secs: 'collapse2',
    ic: '🏚️',
    n: '雙分區建築倒塌搜救',
    d: '雙分區（前棟主體／後棟樓板）・瓦礫支撐與重型特搜',
  },
  { k: 'derail', ic: '🚄', n: '列車出軌重大事故', d: '雙分區（前段／後段車廂）・40～60 名大傷破拆搜救' },
  { k: 'airlanding', ic: '✈️', n: '大型客機迫降事故', d: '雙分區（機身搜救／油池泡沫與草坪檢傷）' },
  { k: 'terror', ic: '🚨', n: '複合式恐怖攻擊', d: '三分區（襲擊／爆炸／毒化）・憲警特勤聯防' },
  { k: 'gasblast', ic: '💥', n: '市區連環瓦斯氣爆', d: '複合大傷＋多處火點＋建物結構倒塌搶救' },
];

function tacHistEvEnsure(inc) {
  const H = tacHistEnsure(inc);
  if (!H) return null;
  if (!H.ev) {
    H.ev = {
      windT: 75,
      windDone: 0,
      pressT: 50,
      press: null,
      pressDone: 0,
      evacBoost: 1,
      escSec: -1,
      escWhy: '',
      dryAny: 0,
      downWarnN: 0,
      pressGood: 0,
    };
  }
  return H.ev;
}

// 🌬 風向突變：將全區風向旋轉 90°～180°，迫使總指揮重新檢視上風處設站
function tacHistWindShift(inc, silent) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  const Bs = tacHistBoards(inc);
  if (!H || !E || !Bs.length) return false;
  const B0 = Bs[0];
  const curW = typeof tacOWind === 'function' ? tacOWind(B0) : { d: [0, 1] };
  // 挑選與原風向夾角接近 90°～180°（點積 <= 0.15）的新風向
  const cands = TAC_HIST_WINDS.filter((w) => w.d[0] * curW.d[0] + w.d[1] * curW.d[1] <= 0.15);
  const nxt = cands.length ? cands[Math.floor(rng() * cands.length)] : TAC_HIST_WINDS[0];
  for (const B of Bs) {
    if (B.wind) B.wind = { d: nxt.d.slice(), nm: nxt.nm };
    B.owind = { d: nxt.d.slice(), nm: nxt.nm };
  }
  E.windDone = 1;
  H.windWarn = {};
  const newUp = typeof tacUpSide === 'function' ? tacUpSide(B0) : null;
  if (!silent) {
    msg = '🌬 風向突變：轉吹' + nxt.nm + '！請確認指揮站與醫療站位置';
    radio(
      inc,
      '安全官',
      '【風向突變】現場風向轉為' +
        nxt.nm +
        '（新上風處：' +
        (newUp ? TAC_SDN[newUp] + '側' : '未知') +
        '）！請總指揮立即檢視指揮站、醫療站與照護區是否落入下風側。',
    );
  }
  tSideH = tBotH = '';
  return true;
}

// 🎙 觸發聯訪處現場記者會決策
function tacHistTriggerPress(inc, silent) {
  const E = tacHistEvEnsure(inc);
  if (!E || E.press || E.pressDone) return false;
  E.press = {
    title: '🎙 現場聯合記者會（聯訪處）',
    desc: '大批記者與家屬聚集封鎖線外要求說明搶救進度，請總指揮官裁示對外發布策略：',
    opts: [
      ['透明公布搶救進度與傷亡現況', '遺體妥善安置且與聯訪分開時：評鑑 +2、媒體信任 +4；否則引發媒體爭議'],
      ['擴大封鎖警戒，待搜救告一段落再統一發布', '穩健保守、避開現場畫面外洩風險（媒體信任 -1）'],
      ['強調跨分區聯防，呼籲民眾禮讓救護後送路線', '已指定獨立後送道時：評鑑 +2，且後送裝載再加速 10%'],
    ],
  };
  if (!silent) {
    radio(inc, '聯訪處', '媒體與家屬已聚集於聯訪處外，請總指揮官在總覽側欄裁示記者會對外說明方針。');
  }
  tSideH = '';
  return true;
}

// 處理聯訪記者會決策選項
function tacHistPressPick(inc, idx, silent) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E || !E.press) return false;
  E.press = null;
  E.pressDone = 1;
  const clash = H.morgue.open && H.zones.media === H.zones.morgue;
  const cleanMorgue = H.morgue.exposed === 0 && !clash;
  if (idx === 0) {
    if (cleanMorgue) {
      E.pressGood = 1;
      if (typeof repGain === 'function') repGain(2);
      if (typeof hazRel === 'function') hazRel('med', 4);
      if (!silent) {
        msg = '聯訪記者會透明獲肯定（評鑑 +2、媒體信任 +4）';
        radio(inc, '聯訪處', '總指揮透明公布救災數據且現場管控得宜，獲媒體與家屬肯定（評鑑 +2、媒體信任 +4）。');
      }
    } else {
      S.rep = Math.max(0, S.rep - 1);
      if (typeof hazRel === 'function') hazRel('med', -3);
      if (!silent) {
        msg = '現場遺體未妥善隔離遭媒體拍攝（評鑑 -1）';
        radio(
          inc,
          '聯訪處',
          '記者會現場鏡頭意外拍到未隔離之罹難者區域引發家屬抗議（評鑑 -1，請儘速開設遺體暫置處並與聯訪錯開）！',
        );
      }
    }
  } else if (idx === 1) {
    if (typeof hazRel === 'function') hazRel('med', -1);
    if (!silent) {
      msg = '已請警方擴大封鎖，待搜救穩定後統一發布';
      radio(inc, '聯訪處', '收到，已請警方擴大封鎖管制並安撫家屬，待搜救階段完成後再行說明。');
    }
  } else {
    const sepEvac = !!(H.evacSide && H.evacSide !== H.stageSide);
    if (sepEvac) {
      E.pressGood = 1;
      E.evacBoost = 0.9;
      if (typeof repGain === 'function') repGain(2);
      if (!silent) {
        msg = '市民配合禮讓後送專用道（評鑑 +2、後送再加速 10%）';
        radio(
          inc,
          '聯訪處',
          '媒體即時推播避開' + TAC_SDN[H.evacSide] + '側救護後送路線，沿線交通更為順暢（評鑑 +2、後送再加速 10%）！',
        );
      }
    } else {
      if (typeof repGain === 'function') repGain(1);
      if (!silent) {
        msg = '已對外呼籲禮讓救災動線（評鑑 +1；指定獨立後送道可再加速）';
        radio(inc, '聯訪處', '已透過媒體呼籲民眾勿圍觀並禮讓救護車輛通行（評鑑 +1）。');
      }
    }
  }
  tSideH = tBotH = '';
  return true;
}

// 掃描各 AI 代理分區是否有緊急狀況需向總指揮求助
function tacHistScanEsc(inc) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return;
  const Bs = tacHistBoards(inc);
  let sec = -1,
    why = '';
  for (let i = 0; i < Bs.length; i++) {
    const B = Bs[i];
    if (B.done || tacHistCmdOf(inc, B) !== 'ai') continue;
    if (B.mayday) {
      sec = i;
      why = '發生 MAYDAY 人員受困，請求總指揮立即接管或增援！';
      break;
    }
    if (B.pts && B.pts.length >= 6 && typeof tacAmbFree === 'function' && tacAmbFree(inc, B) === 0) {
      sec = i;
      why = '傷患積壓 ' + B.pts.length + ' 名且救護車不足，請求由集結區調派救護支援！';
      break;
    }
    if (tacSecFire(B) >= 2.2 && B.sq.length < 3) {
      sec = i;
      why = '火勢猛烈但現場兵力偏少，請求自集結區增派幫浦組或親自接管！';
      break;
    }
    if (
      B.sc &&
      B.sc.k === 'collapse' &&
      B.cells.some((x) => x.rub && !x.shore && x.vic > 0) &&
      !B.sq.some((q) => !q.down && (q.ty === 'resc' || q.usar))
    ) {
      sec = i;
      why = '瓦礫區尚未完成支撐且缺乏救助／特搜組，請求自集結區調派救助車支援！';
      break;
    }
  }
  E.escSec = sec;
  E.escWhy = why;
}

// 每幀由 tacHistStep 呼叫的 Phase 3 動態更新
function tacHistOpsStep(inc, dt, activePlayer) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return;
  const L = H.logi;
  if (L && (L.air <= 0 || L.med <= 0 || L.rehab <= 0)) E.dryAny = 1;
  E.downWarnN = Math.max(E.downWarnN || 0, Object.keys(H.windWarn || {}).length);
  tacHistScanEsc(inc);
  if (!activePlayer || dt <= 0) return;
  if (!E.windDone && tacHistHasPlume(inc)) {
    E.windT = Math.max(0, E.windT - dt);
    if (E.windT <= 0) tacHistWindShift(inc);
  }
  if (!E.pressDone && !E.press) {
    const Bs = tacHistBoards(inc);
    const hasActivity = Bs.some((B) => B.resc > 0 || B.lost > 0 || (B.pts && B.pts.length > 0));
    if (hasActivity) {
      E.pressT = Math.max(0, E.pressT - dt);
      if (E.pressT <= 0) tacHistTriggerPress(inc);
    }
  }
}

// 總覽側欄頂部：聯訪記者會決策卡 ＋ 分區 AI 緊急求助橫幅
function tacHistOpsAlertsHTML(inc) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return '';
  let h = '';
  if (E.press) {
    const P = E.press;
    h +=
      '<div class="tdec" style="border-color:#fbbf24;background:rgba(217,119,6,.16)">' +
      '<b style="color:#fde68a">' +
      esc(P.title) +
      '</b><div class="sub">' +
      esc(P.desc) +
      '</div>' +
      P.opts
        .map(
          (o, i) =>
            '<button data-thpress="' +
            i +
            '">' +
            (i + 1) +
            '. ' +
            esc(o[0]) +
            '<span>' +
            esc(o[1]) +
            '</span></button>',
        )
        .join('') +
      '</div>';
  }
  if (E.escSec >= 0) {
    const Bs = tacHistBoards(inc);
    const B = Bs[E.escSec];
    if (B) {
      h +=
        '<div class="th-esc"><div><b>📣 分區指揮官求助 · ' +
        String.fromCharCode(65 + E.escSec) +
        ' 區（' +
        esc(tacHistSecShort(inc, B, E.escSec)) +
        '）</b><span>' +
        esc(E.escWhy) +
        '</span></div><button data-thtake="' +
        E.escSec +
        '" class="th-btn-take">⚔ 立即接管</button></div>';
    }
  }
  return h;
}

// ===== 歷史性案件戰區總指揮 AAR 評分（第五維 sc.hist ＋ 檢討 ＋ 全戰區彙總） =====
function tacHistReport(inc, B, sc, notes) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return null;
  const Bs = tacHistBoards(inc);
  let hs = 75;
  const sepEvac = !!(H.evacSide && H.evacSide !== H.stageSide);
  if (sepEvac) {
    hs += 10;
    notes.push('✓ 劃設獨立救護引導後送路線（' + TAC_SDN[H.evacSide] + '側），大傷後送流暢');
  } else if (!H.evacSide) {
    hs -= 5;
    notes.push('未指定救護引導後送路線，建議於總指揮總覽先規劃獨立後送道');
  } else {
    notes.push('救護後送路線與集結區設於同側，建議分流以減少擁擠');
  }
  const dwN = E.downWarnN || 0;
  if (dwN === 0) {
    hs += 8;
  } else {
    hs -= Math.min(16, dwN * 8);
    notes.push('有站點曾設於下風處受煙毒影響（' + dwN + ' 次警告），應隨時依風向移至上風側');
  }
  const totLost = Bs.reduce((a, b) => a + (b.lost || 0), 0);
  const clash = H.morgue.open && H.zones.media === H.zones.morgue;
  if (totLost > 0) {
    if (H.morgue.open && H.morgue.exposed === 0 && !clash) {
      hs += 7;
      notes.push('✓ 遺體暫時放置處妥善搭設隱私圍幕並與聯訪處分離');
    } else {
      hs -= 10;
      notes.push(
        clash ? '遺體暫置處與聯訪處設於同側，造成媒體畫面外洩風險' : '現場出現罹難者但未及時開設遺體暫置處妥善安置',
      );
    }
  }
  if (E.dryAny) {
    hs -= 8;
    notes.push('戰區輜重曾耗盡歸零，影響前線換瓶或穩傷效率');
  } else {
    hs += 5;
  }
  if (E.pressGood) hs += 5;
  sc.hist = Math.max(0, Math.min(100, Math.round(hs)));

  const totResc = Bs.reduce((a, b) => a + (b.resc || 0), 0);
  const totTx = Bs.reduce((a, b) => a + (b.tx || 0), 0);
  const takeN = Bs.filter((b, i) => (H.cmds && H.cmds[i]) === 'player').length;
  return {
    sum: [
      ['戰區分區／親自接管', Bs.length + ' 區（接管 ' + takeN + ' 區）'],
      ['全區總救出／送醫', totResc + ' / ' + totTx + (totLost ? '（罹難 ' + totLost + '）' : '')],
      ['引導後送路線', H.evacSide ? TAC_SDN[H.evacSide] + '側' + (sepEvac ? '（獨立分流）' : '（同側）') : '未指定'],
      ['戰區輜重補給', (H.logi.calls || 0) + ' 次' + (E.dryAny ? '（曾斷鏈）' : '（穩定）')],
    ],
  };
}

// 紀錄歷史性案件結案戰史至 S.histLog（相容存檔）
function tacHistLogRecord(inc, rep) {
  if (!inc || !rep) return;
  if (!Array.isArray(S.histLog)) S.histLog = [];
  if (S.histLog.some((x) => x.id === inc.id)) return;
  const Bs = tacHistBoards(inc);
  S.histLog.push({
    id: inc.id,
    day: S.day,
    k: inc.k,
    nm: inc.nm || (KIND[inc.k] && KIND[inc.k].n) || inc.k,
    grade: rep.grade,
    avg: rep.avg,
    histSc: rep.sc && rep.sc.hist !== undefined ? rep.sc.hist : rep.avg,
    resc: Bs.reduce((a, b) => a + (b.resc || 0), 0),
    tx: Bs.reduce((a, b) => a + (b.tx || 0), 0),
    lost: Bs.reduce((a, b) => a + (b.lost || 0), 0),
    secs: Bs.length,
  });
  if (S.histLog.length > 20) S.histLog.shift();
}

// ===== 局本部：歷史性重大災難專案模擬啟動與戰史檔案 =====
function tacHistLaunchScenario(key) {
  const def = TAC_HIST_SCENARIOS.find((x) => x.k === key);
  if (!def) return '未知的歷史性案件情境';
  const kind = def.kind || def.k;
  if (S.inc.some((i) => i.k === kind && (!def.secs || (i.pm && i.pm.secs === def.secs))))
    return '場上已有相同類型的歷史性案件正在處置中';
  const where =
    kind === 'airlanding' && typeof AP !== 'undefined' && AP
      ? (x, y) => x >= AP.x0 && x <= AP.x1 && y >= AP.y0 && y <= AP.y1
      : null;
  // spawn 遇到大型車進不去的災點會把案類降為一般救護（ems）：此時撤銷並換點重試，避免以一般案件冒充歷史性案件
  let inc = null;
  for (let t = 0; t < 8 && !inc; t++) {
    const c = spawn({ k: kind, where: t < 4 ? where : null });
    if (c && c.k !== kind) S.inc.splice(S.inc.indexOf(c), 1);
    else if (c) inc = c;
  }
  if (!inc) return '目前地圖暫無合適的臨路災點可生成此歷史性案件';
  if (def.secs) {
    inc.pm.secs = def.secs;
    inc.nm = def.n;
  }
  sel = inc.id;
  msg = '🏛 已啟動歷史性案件模擬：' + def.n + '（請由戰略地圖派遣人車，首車到場後進入總指揮！）';
  radio(inc, '119', '【歷史性重大災害通報】' + def.n + '，請立即調派先遣部隊趕赴現場並準備啟動總指揮！');
  return '';
}

function tacHistHqHTML() {
  let h =
    '<div class="shopg">🏛 歷史性重大災難模擬啟動 <span class="sub">（免經費・直接於戰略地圖出題，體驗分區 AI／Take Over／上風設站／後送道與輜重調度）</span></div><div class="buy hqbuy">';
  for (const sc of TAC_HIST_SCENARIOS) {
    const kind = sc.kind || sc.k;
    const busy = S.inc.some((i) => i.k === kind && (!sc.secs || (i.pm && i.pm.secs === sc.secs)));
    h +=
      '<button data-hlaunch="' +
      sc.k +
      '"' +
      (busy ? ' disabled' : '') +
      '><b>' +
      sc.ic +
      ' ' +
      sc.n +
      '</b><br><span class="sub">' +
      (busy ? '此情境已在場上處置中' : sc.d) +
      '</span></button>';
  }
  h += '</div>';
  const logs = Array.isArray(S.histLog) ? S.histLog : [];
  if (logs.length) {
    h +=
      '<div class="shopg">📜 本局歷史性案件戰史紀錄 <span class="sub">（共 ' +
      logs.length +
      ' 場）</span></div><div class="twater" style="margin-bottom:8px">';
    for (const r of logs.slice(-6).reverse()) {
      h +=
        '<div class="row"><span>第 ' +
        r.day +
        ' 日 · <b>' +
        esc(r.nm) +
        '</b>（' +
        r.secs +
        ' 分區）</span><span><b>' +
        r.grade +
        ' 級</b>（' +
        r.avg +
        ' 分 · 總指揮 ' +
        r.histSc +
        '）· 救 ' +
        r.resc +
        '／送 ' +
        r.tx +
        (r.lost ? '／亡 ' + r.lost : '') +
        '</span></div>';
    }
    h += '</div>';
  }
  return h;
}
