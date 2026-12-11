// 局本部各局處選單（點擊地圖上局本部或頂部「局本部」按鈕於右欄開啟，取代原本採購視窗）
'use strict';
const HQ_ID = -9;
let hqTab = 'cc';
/** @type {number | null} */
let hqSecOpenId = null;
/** @type {number | null} */
let hqLastBuy = null;
// 管理畫面暫停：秘書室（捐贈）、購車分頁與改裝車庫開著時，預設停止遊戲時間；玩家可切換為「時間持續」並記住設定
let mgmtRun = false;
try {
  mgmtRun = localStorage.getItem('kcfb.mgmtRun') === '1';
} catch {}
const MGMT_TABS = ['sec', 'acct', 'ems', 'rescue'];
function mgmtOpen() {
  return (
    (typeof garageOn !== 'undefined' && garageOn) ||
    (typeof emsTreeOn !== 'undefined' && emsTreeOn) ||
    (typeof sel !== 'undefined' && sel === HQ_ID && MGMT_TABS.includes(hqTab))
  );
}
function mgmtHeld() {
  return !mgmtRun && mgmtOpen();
}
function mgmtToggle() {
  mgmtRun = !mgmtRun;
  try {
    localStorage.setItem('kcfb.mgmtRun', mgmtRun ? '1' : '0');
  } catch {}
}
function mgmtRunBtn() {
  return (
    '<button class="mgmtrun' +
    (mgmtRun ? ' on' : '') +
    '" data-mgmtrun="1" title="' +
    (mgmtRun
      ? '目前管理畫面開著時遊戲時間照常流逝；點擊改為自動暫停'
      : '目前開啟捐贈／購車／改裝畫面時遊戲自動暫停；點擊改為時間持續進行') +
    '">' +
    (mgmtRun ? '▶ 時間持續進行' : '⏸ 管理時自動暫停') +
    '</button>'
  );
}

const HQ_TABS = [
  ['cc', '救災救護指揮中心', '指揮中心'],
  ['sec', '秘書室（捐贈受理・存檔）', '秘書室'],
  ['acct', '會計人事室（公務預算・收支帳務・保險理賠・員額・勤休・士氣・心理支持）', '會計人事室'],
  ['rescue', '災害搶救科（車輛採購與改裝・全市人員裝備整備）', '災害搶救'],
  ['ems', '緊急救護科（EMOC・預立醫療指導・救護評鑑）', '緊急救護'],
  ['mgmt', '災害管理科', '災害管理'],
  ['prev', '火災預防科（危險物品管理・火災調查・預防宣導）', '火災預防'],
  ['civil', '民力運用科（雙板塊義消治理・專責分科訓練・危機裁量）', '民力運用'],
  ['insp', '督察室（勤務戰情考評・職安事故調查與撫卹・系統異常診斷）', '督察室'],
];

// 各分隊可採購之「救護車輛」與「救災車輛」清單（取代原 SHOP_REG / SHOP_USAR / SHOP_AP）
const HQ_EMS_REG = [['救護車輛', ['91']]];
const HQ_EMS_USAR = [['特搜醫療', ['99']]];
const HQ_EMS_AP = [['救護車輛', ['95', '91']]];

const HQ_RESC_REG = [
  ['滅火', ['11', '16', '57', '61', '21', '31']],
  ['救助', ['71', '43', '艇', '履']],
  ['指揮與特種', ['41', '75', '51', '機', '警']],
];
const HQ_RESC_USAR = [
  ['滅火', ['11', '16']],
  ['救助', ['搜', '71', '43', '履']],
  ['指揮與特種', ['41', '75']],
];
const HQ_RESC_AP = [
  ['滅火', ['機']],
  ['救助', ['71']],
];

const shopOK = (i) => !!SPOT[i];
function hqVehGroups(i, kind) {
  const n = SPOT[i] && SPOT[i].n;
  if (kind === 'ems') return n === '機場' ? HQ_EMS_AP : /^特/.test(n) ? HQ_EMS_USAR : HQ_EMS_REG;
  return n === '機場' ? HQ_RESC_AP : /^特/.test(n) ? HQ_RESC_USAR : HQ_RESC_REG;
}
function shopList(i) {
  return hqVehGroups(i, 'rescue').concat(hqVehGroups(i, 'ems'));
}

// ===== 全市人員個人裝備升級線（依裝備類型分類，升級後全市俯視圖與實戰能力同步套用） =====
const HQ_GEAR_LINES = {
  fire: {
    title: '消防裝備線',
    sub: '升級後全市消防／特搜／義消入室人員俯視圖與火場戰力同步更新',
    items: [
      {
        k: 'helmet',
        label: '消防頭盔',
        tiers: [
          { id: 'en443', n: 'EN443 標準消防帽', short: 'EN443 標準帽', c: 0, desc: '預設標配歐規全罩防火頭盔' },
          {
            id: 'bone',
            n: '骨傳導耳機消防帽',
            short: '骨傳導耳機帽',
            c: 2200,
            desc: '全市 1,500 頂換裝內建骨傳導通話耳機：火場吵雜與排煙環境通訊清晰，室內作業協同 +8%（俯視圖新增耳際通訊模組）',
          },
        ],
      },
      {
        k: 'suit',
        label: '消防衣褲',
        tiers: [
          { id: 'en469', n: 'EN469 標準消防衣', short: 'EN469 標準衣', c: 0, desc: '預設標配歐規多層阻燃消防衣褲' },
          {
            id: 'blend_drd',
            n: '混紡消防衣（具拖拉帶）',
            short: '混紡衣＋拖拉帶',
            c: 4800,
            desc: '全市 1,500 套芳綸混紡輕量衣＋內建 DRD 救援拖拉帶：耐熱上限提升、火場燒燙傷 -15%、RIT 拖救速度 +25%（全市改為現代高視度金卡其消防衣）',
          },
        ],
      },
      {
        k: 'boots',
        label: '消防靴',
        tiers: [
          {
            id: 'f2a',
            n: 'F2A 標準消防鞋',
            short: 'F2A 標準鞋',
            c: 0,
            desc: '預設標配歐規 EN 15090 F2A（結構火警 Type 2＋抗靜電）防穿刺防火靴',
          },
          {
            id: 'hi3',
            n: 'F2A HI3 高隔熱消防鞋',
            short: 'F2A HI3 消防鞋',
            c: 1650,
            desc: '全市 1,500 雙歐規 EN 15090 F2A HI3 最高隔熱等級輕量消防靴：火場行進 +6%、耐熱與防燙提升、體力疲勞累積 -12%（俯視圖強化高視度鞋頭）',
          },
        ],
      },
      {
        k: 'pass',
        label: '救命器（PASS）',
        tiers: [
          { id: 'std', n: '標準救命器', short: '標準救命器', c: 0, desc: '預設標配靜止高音警報救命器' },
          {
            id: 'tele',
            n: '數位遙測救命器',
            short: '數位遙測救命器',
            c: 2700,
            desc: '全市 1,500 組整合無線電／管制站數位遙測：免管制板即時顯示入室小組氣量，倒地自動定位使 RIT 救援 +15%（俯視圖肩部綠光遙測燈）',
          },
        ],
      },
      {
        k: 'ldv',
        label: '個人肺力閥（LDV）',
        tiers: [
          {
            id: 'vol_none',
            n: '無（義消）',
            short: '無（義消）',
            c: 0,
            desc: '預設狀態：一般義消無個人肺力閥，僅義消+與正職單位配有標準肺力閥',
          },
          {
            id: 'all_ldv',
            n: '個人肺力閥（義消+與其他單位全面配發）',
            short: '個人肺力閥',
            c: 1100,
            desc: '全面補齊含一般義消與各單位專屬個人肺力閥：面罩密合提升、著裝戴面罩由 3.0 秒縮短至 2.2 秒',
          },
          {
            id: 'lite_ldv',
            n: '輕量化肺力閥',
            short: '輕量化肺力閥',
            c: 2800,
            desc: '全市換裝低呼吸阻抗輕量化肺力閥：戴面罩縮短至 1.4 秒、SCBA 氣瓶續航 +10%、配戴疲勞 -8%（俯視圖低輪廓精簡面罩）',
          },
        ],
      },
    ],
  },
  ems: {
    title: '救護裝備線',
    sub: '升級後全市救護人員（91／95／99）俯視圖與處置／搬運效能同步更新',
    items: [
      {
        k: 'helmet',
        label: '頭部防護',
        tiers: [
          { id: 'cap', n: '救護便帽', short: '救護便帽', c: 0, desc: '預設標配勤務救護便帽' },
          {
            id: 'abs',
            n: 'ABS 救護岩盔',
            short: 'ABS 救護岩盔',
            c: 720,
            desc: '全市 1,200 頂抗衝擊 ABS 救護安全岩盔（附頭燈扣）：現場救護處置 +6%、CIT 鈍器與約束衝擊命中 -25%／傷害 -35%、救助落物與撞擊傷害 -35%，並可安全進入已支撐瓦礫區處置（全市救護員改戴白色岩盔）',
          },
        ],
      },
      {
        k: 'vest',
        label: '勤務背心',
        tiers: [
          { id: 'std', n: '救護背心', short: '救護背心', c: 0, desc: '預設標配基礎勤務救護背心' },
          {
            id: 'hiviz',
            n: '高視度救護背心',
            short: '高視度背心',
            c: 540,
            desc: '全市 1,200 件 EN ISO 20471 螢光高視度反光背心：夜間與快車道防護提升，救護處置 +6%（俯視圖螢光黃反光條）',
          },
          {
            id: 'molle',
            n: 'MOLLE 高視度救護背心',
            short: 'MOLLE 高視度背心',
            c: 1150,
            desc: '全市 1,200 件模組化戰術掛載＋高視度反光背心：止血帶／剪刀／傷票隨手取用，處置 +12%、重傷惡化 -8%（俯視圖戰術模組袋＋高視度十字）',
          },
        ],
      },
      {
        k: 'pants',
        label: '勤務褲',
        tiers: [
          { id: 'cargo', n: '多口袋工作褲', short: '多口袋工作褲', c: 0, desc: '預設標配耐磨多口袋勤務褲' },
          {
            id: 'fluid',
            n: '防潑水抗體液救護褲',
            short: '抗體液救護褲',
            c: 600,
            desc: '全市 1,200 件抗血體液滲透與耐磨機能褲：大出血與高感染風險處置效率 +6%（俯視圖深藍銀邊褲管）',
          },
        ],
      },
      {
        k: 'boots',
        label: '勤務靴',
        tiers: [
          { id: 'steel', n: '鋼頭短筒勤務靴', short: '鋼頭勤務靴', c: 0, desc: '預設標配傳統鋼頭短筒皮靴' },
          {
            id: 'comp',
            n: '複合材質多重防護救護靴',
            short: '複合多防救護靴',
            c: 900,
            desc: '全市 1,200 雙輕量非金屬複合防穿刺鞋頭＋減震止滑底：傷患裝載快 8%、搬運爬梯快 6% 並減緩執勤疲勞',
          },
        ],
      },
      {
        k: 'stabVest',
        label: '防刺背心',
        tiers: [
          {
            id: 'none',
            n: '未配發防刺背心',
            short: '未配發',
            c: 0,
            desc: '預設未配發：面對精神急症暴力突發或強制約束掙扎時，救護員較易受傷',
          },
          {
            id: 'stab',
            n: '全市救護防刺背心',
            short: '防刺背心',
            c: 1350,
            desc: '全市 1,200 件抗穿刺防割戰術護甲背心：精神急症暴力爆發與強制約束過程中，隊員受傷機率 -70%、傷害 -60%，約束作業更穩定安全（俯視圖救護員胸背加裝深藍防刺護板與白銀反光條）',
          },
        ],
      },
    ],
  },
  rescue: {
    title: '救助裝備線',
    sub: '升級後全市救助／USAR 特搜人員俯視圖與破拆／搜救／耐力同步更新',
    items: [
      {
        k: 'helmet',
        label: '救助頭盔',
        tiers: [
          { id: 'abs', n: 'ABS 救護岩盔', short: 'ABS 救護岩盔', c: 0, desc: '預設標配通用型白色 ABS 安全岩盔' },
          {
            id: 'pchdpe',
            n: 'PC/HDPE 救助盔',
            short: 'PC/HDPE 救助盔',
            c: 580,
            desc: '全市 450 頂耐高溫高衝擊 PC/HDPE 專業救助盔（附護目鏡）：破拆／支撐／搜救作業 +8%，二次崩塌、氣爆／粉塵爆／BLEVE 破片、未爆氣囊、車體晃動與 CIT 鈍器衝擊傷害 -15%（全市救助員改戴橘紅救助盔）',
          },
          {
            id: 'kevlar',
            n: '凱弗拉救助盔',
            short: '凱弗拉救助盔',
            c: 1150,
            desc: '全市 450 頂凱弗拉芳綸複合專業救助盔（附雙軌頭燈）：救助作業 +16%，坍塌落物、氣爆／粉塵爆／BLEVE 破片、未爆氣囊、後方來車衝擊與 CIT／RTF 鈍器傷害 -30%（全市救助員改戴霧黑凱弗拉盔＋頭燈）',
          },
        ],
      },
      {
        k: 'suit',
        label: '救助服',
        tiers: [
          { id: 'nomex', n: '諾美絲救助服', short: '諾美絲救助服', c: 0, desc: '預設標配阻燃諾美絲單層救助服' },
          {
            id: 'goretex',
            n: '高爾特防水救助服',
            short: '高爾特救助服',
            c: 1250,
            desc: '全市 450 套防風防水透氣高爾特阻燃技術救助服：長時間救助疲勞 -18%、行進速度 +8%（全市救助員改著亮黃深藍雙色防水救助服）',
          },
        ],
      },
    ],
  },
};

function hqGearDefaults() {
  return {
    fire: { helmet: 'en443', suit: 'en469', boots: 'f2a', pass: 'std', ldv: 'vol_none' },
    ems: { helmet: 'cap', vest: 'std', pants: 'cargo', boots: 'steel', stabVest: 'none' },
    rescue: { helmet: 'abs', suit: 'nomex' },
  };
}

// 已補齊預設值的裝備物件（讀檔會換掉 S.gear，以物件身分判斷是否需重新檢查）
let hqGearOK = null;
function hqGearStore() {
  if (S.gear && S.gear === hqGearOK) return S.gear;
  const def = hqGearDefaults();
  if (!S.gear || !S.gear.fire || !S.gear.ems || !S.gear.rescue) {
    S.gear = hqGearOK = def;
    return S.gear;
  }
  for (const lk of Object.keys(def)) {
    if (!S.gear[lk]) S.gear[lk] = Object.assign({}, def[lk]);
    for (const k of Object.keys(def[lk])) if (!S.gear[lk][k]) S.gear[lk][k] = def[lk][k];
  }
  hqGearOK = S.gear;
  return S.gear;
}

// 彙整全市人員個人裝備實戰加成與俯視圖旗標（模擬每步多次呼叫：裝備組合不變時沿用快取，回傳物件唯讀）
// 快取鍵＝計算用到的各欄位等級（直接改 S.gear 欄位也會失效）
let hqGearMemo = null,
  hqGearSig = '';
function hqGearStats() {
  const g = hqGearStore(),
    f = g.fire,
    e = g.ems,
    r = g.rescue;
  const sig =
    f.helmet +
    '|' +
    f.suit +
    '|' +
    f.boots +
    '|' +
    f.pass +
    '|' +
    f.ldv +
    '|' +
    e.helmet +
    '|' +
    e.vest +
    '|' +
    e.pants +
    '|' +
    e.boots +
    '|' +
    e.stabVest +
    '|' +
    r.helmet +
    '|' +
    r.suit;
  if (hqGearMemo && sig === hqGearSig) return hqGearMemo;
  hqGearSig = sig;
  return (hqGearMemo = hqGearCalc(g));
}
/** @param {any} g */
function hqGearCalc(g) {
  const f = g.fire,
    e = g.ems,
    r = g.rescue;
  const fireFat = +((f.boots === 'hi3' ? 0.88 : 1) * (f.ldv === 'lite_ldv' ? 0.92 : 1)).toFixed(3);
  const emsSpd = +(
    (e.helmet === 'abs' ? 1.06 : 1) *
    (e.vest === 'molle' ? 1.12 : e.vest === 'hiviz' ? 1.06 : 1) *
    (e.pants === 'fluid' ? 1.06 : 1)
  ).toFixed(3);
  return {
    fire: {
      helmet: f.helmet,
      suit: f.suit,
      boots: f.boots,
      pass: f.pass,
      ldv: f.ldv,
      cmdMult: f.helmet === 'bone' ? 1.08 : 1.0,
      hotAdd: f.suit === 'blend_drd' ? 0.06 : 0,
      fireDmgMult: f.suit === 'blend_drd' ? 0.85 : 1.0,
      ritDragMult: +((f.suit === 'blend_drd' ? 1.25 : 1) * (f.pass === 'tele' ? 1.15 : 1)).toFixed(3),
      moveMult: f.boots === 'hi3' ? 0.94 : 1.0,
      fatMult: fireFat,
      telePass: f.pass === 'tele' ? 1 : 0,
      maskTime: f.ldv === 'lite_ldv' ? 1.4 : f.ldv === 'all_ldv' ? 2.2 : 3.0,
      airMult: f.ldv === 'lite_ldv' ? 1.1 : 1.0,
    },
    ems: {
      helmet: e.helmet,
      vest: e.vest,
      pants: e.pants,
      boots: e.boots,
      stabVest: e.stabVest === 'stab' ? 1 : 0,
      spdMult: emsSpd,
      stabMult: e.vest === 'molle' ? 0.92 : 1.0,
      loadMult: e.boots === 'comp' ? 0.92 : 1.0,
      stairMult: e.boots === 'comp' ? 0.94 : 1.0,
      stabHitMult: e.stabVest === 'stab' ? 0.3 : 1.0,
      stabDmgMult: e.stabVest === 'stab' ? 0.4 : 1.0,
      helmetDmgMult: e.helmet === 'abs' ? 0.65 : 1.0,
      bluntHitMult: e.helmet === 'abs' ? 0.75 : 1.0,
    },
    rescue: {
      helmet: r.helmet,
      suit: r.suit,
      workMult: r.helmet === 'kevlar' ? 1.16 : r.helmet === 'pchdpe' ? 1.08 : 1.0,
      dmgMult: r.helmet === 'kevlar' ? 0.7 : r.helmet === 'pchdpe' ? 0.85 : 1.0,
      bluntHitMult: r.helmet === 'kevlar' ? 0.75 : r.helmet === 'pchdpe' ? 0.88 : 1.0,
      moveMult: r.suit === 'goretex' ? 0.92 : 1.0,
      fatMult: r.suit === 'goretex' ? 0.82 : 1.0,
    },
  };
}
// 頭盔對撞擊／落物／爆炸破片／鈍器傷害的減傷倍率（ABS 救護岩盔、PC/HDPE 與凱弗拉救助盔共用）
function tacHelmetDmgMult(q, isBlade) {
  if (!q || q.ty === 'robot' || isBlade) return 1.0;
  const gs = hqGearStats();
  if (q.ty === 'resc' || q.usar) return gs.rescue.dmgMult;
  if (q.ty === 'ems') return gs.ems.helmetDmgMult;
  return 1.0;
}
function tacHelmetHitMult(q, isBlade) {
  if (!q || q.ty === 'robot' || isBlade) return 1.0;
  const gs = hqGearStats();
  if (q.ty === 'resc' || q.usar) return gs.rescue.bluntHitMult;
  if (q.ty === 'ems') return gs.ems.bluntHitMult;
  return 1.0;
}

function hqBuyGear(lineKey, itemKey, tierId) {
  const line = HQ_GEAR_LINES[lineKey];
  if (!line) return false;
  const it = line.items.find((x) => x.k === itemKey);
  if (!it) return false;
  const store = hqGearStore();
  const curId = store[lineKey][itemKey];
  const curIdx = Math.max(
    0,
    it.tiers.findIndex((t) => t.id === curId),
  );
  const tgtIdx = tierId ? it.tiers.findIndex((t) => t.id === tierId) : curIdx + 1;
  if (tgtIdx <= curIdx || tgtIdx < 0 || tgtIdx >= it.tiers.length) {
    msg = '目前已配發此等級或更進階之「' + it.label + '」';
    return false;
  }
  if (tgtIdx > curIdx + 1) {
    msg = '請先完成前一階「' + it.tiers[curIdx + 1].n + '」升級';
    return false;
  }
  const tgt = it.tiers[tgtIdx];
  if (S.money < tgt.c) {
    msg = '經費不足（需 ' + fmtMoney(tgt.c) + '）';
    return false;
  }
  S.money -= tgt.c;
  acctLog('gear', -tgt.c);
  store[lineKey][itemKey] = tgt.id;
  msg = '全市' + line.title + '升級完成：「' + tgt.n + '」（-' + fmtMoney(tgt.c) + '），全市人員外觀與戰力已同步更新';
  return true;
}

// 取得局本部（成德分隊）座標並選取開啟右欄局處選單
function hqFocus(tab) {
  if (tab) hqTab = tab;
  sel = HQ_ID;
  selU = null;
  const hq = SPOT.find((s) => s.n === '成德');
  if (hq && hq.p) {
    const p = hq.cells && hq.cells[1] ? hq.cells[1] : hq.p;
    center({ x: p[0], y: p[1] });
  }
  dirty();
  ui();
}

function hqEnsureSt() {
  if (!shopOK(shopSt) || shopSt >= S.nst) shopSt = SPOT.findIndex((s, i) => i < S.nst && shopOK(i));
  if (shopSt < 0) shopSt = 0;
  return shopSt;
}

function hqStationSelectHTML(showEms) {
  const si = hqEnsureSt();
  let h = '<select id="selSt" style="margin:6px 0;width:100%">';
  for (let i = 0; i < S.nst; i++) {
    if (!shopOK(i)) continue;
    const us = (S.ix && S.ix.bySt[i]) || [];
    const emsN = us.filter((u) => u.code === '91' || u.code === '95' || u.code === '99').length;
    h +=
      '<option value="' +
      i +
      '"' +
      (i === si ? ' selected' : '') +
      '>' +
      (ST_FULL[SPOT[i].n] || SPOT[i].n + '分隊') +
      (showEms
        ? '（救護車 ' + emsN + ' 輛 · EMT-P ' + S.tp[i] + ' 人）'
        : '（' + us.length + ' 輛 · EMT-P ' + S.tp[i] + ' 人）') +
      '</option>';
  }
  return h + '</select>';
}

function hqGearTrackHTML(lineKey, onlyKeys) {
  const line = HQ_GEAR_LINES[lineKey];
  if (!line) return '';
  const bag = hqGearStore()[lineKey] || {};
  const items = onlyKeys ? line.items.filter((it) => onlyKeys.includes(it.k)) : line.items;
  let upgN = 0,
    maxN = 0;
  for (const it of items) {
    const ci = Math.max(
      0,
      it.tiers.findIndex((t) => t.id === bag[it.k]),
    );
    upgN += ci;
    maxN += it.tiers.length - 1;
  }
  let h =
    '<div class="shopg">' +
    line.title +
    ' <span class="sub">（已升級 ' +
    upgN +
    '/' +
    maxN +
    ' · 全市俯視圖同步更新）</span></div>';
  h += '<div class="hqglist">';
  for (const it of items) {
    const ci = Math.max(
      0,
      it.tiers.findIndex((t) => t.id === bag[it.k]),
    );
    const cur = it.tiers[ci];
    h +=
      '<div class="hqgcard">' +
      '<div class="hqgh"><span class="hqgl">' +
      it.label +
      '</span><span class="hqgcur">目前：' +
      cur.short +
      '</span></div>' +
      '<div class="hqgtrack">';
    for (let i = 0; i < it.tiers.length; i++) {
      const t = it.tiers[i];
      const isCur = i === ci,
        isDone = i < ci,
        isNext = i === ci + 1,
        locked = i > ci + 1;
      const canBuy = isNext && S.money >= t.c;
      if (i > 0) h += '<span class="hqgarr">→</span>';
      h +=
        '<button class="hqgstep' +
        (isCur ? ' cur' : isDone ? ' done' : isNext ? ' next' : ' lock') +
        '" data-hqgear="' +
        lineKey +
        ':' +
        it.k +
        ':' +
        t.id +
        '"' +
        (!canBuy ? ' disabled' : '') +
        ' title="' +
        esc(t.desc) +
        '">' +
        '<b>' +
        t.n +
        '</b>' +
        '<span class="mono">' +
        (i === 0 && isCur
          ? '預設'
          : isCur
            ? '✓ 配發中'
            : isDone
              ? '✓ 已超越'
              : locked
                ? '需先升前階'
                : '升級 ' + fmtMoney(t.c)) +
        '</span>' +
        '</button>';
    }
    h += '</div><div class="sub hqgdesc">' + esc((it.tiers[ci + 1] || cur).desc) + '</div></div>';
  }
  return h + '</div>';
}

function hqVehGridHTML(kind) {
  const si = hqEnsureSt();
  const st = SPOT[si],
    nm = ST_FULL[st.n] || st.n + '分隊',
    us = S.ix.bySt[si] || [],
    cnt = (c) => us.filter((u) => u.code === c).length;
  let h = '';
  const nu = hqLastBuy != null && S.units.find((u) => u.id === hqLastBuy);
  if (nu && typeof vehSupports === 'function' && vehSupports(nu.code))
    h +=
      '<div class="hqnew"><span>🚒 已增購 <b class="mono">' +
      esc(nu.cs) +
      '</b>（' +
      CODE[nu.code].n +
      '）</span><button data-garage="u:' +
      nu.id +
      '">立即改裝此車</button></div>';
  h +=
    '<div class="sub" style="margin-bottom:4px">' +
    nm +
    '現有：' +
    (us.length ? us.map((u) => u.cs).join('、') : '無') +
    '</div>';
  for (const [gn, cs] of hqVehGroups(si, kind)) {
    h += '<div class="shopg">' + gn + '</div><div class="buy hqbuy">';
    for (const c of cs) {
      const d = CODE[c];
      const tplExtra =
        typeof vehSupports === 'function' && vehSupports(c) && VEH_STORE.autoApply[c]
          ? vehDiffCost(c, vehFactoryCfg(c, false), vehGetTemplate(c))
          : 0;
      const totP = d.c + tplExtra;
      h +=
        '<button data-buy="' +
        c +
        '"' +
        (S.money < totP ? ' disabled title="經費不足"' : '') +
        '>' +
        '<span class="mono">' +
        unitCsNext(si, c) +
        '</span> <span class="sub">' +
        (cnt(c) ? '現有 ' + cnt(c) : '新車種') +
        '</span><br>' +
        '<span class="sub">' +
        d.n +
        (d.cap ? ' ' + d.cap + 'L' : '') +
        ' · ' +
        fmtMoney(totP) +
        (tplExtra ? '（含範本）' : '') +
        '</span></button>';
    }
    h += '</div>';
  }
  return h;
}

// ① 救災救護指揮中心（含室內俯視圖＋派遣員／護理師聘用）
function hqCCHTML() {
  const cc = S.cc || (S.cc = { disp: 1, nurse: 0, dispOn: 1, nurseOn: 1, t: 0 });
  const extraDisp = Math.max(0, cc.disp - 1);
  const upkeep = extraDisp * ECON.ccDispUpkeep + cc.nurse * ECON.ccNurseUpkeep;
  let h = '<div class="ccwrap"><canvas id="ccView" width="340" height="252"></canvas></div>';
  h +=
    '<div class="sub" style="margin:6px 0 4px">開局固定編制 <b>1 名派遣員</b>（免維護費），你坐鎮中央<b>主管席</b>。最多可擴編至 <b>6 席派遣員</b>（5～6 席可平行處理多案並顯著加速派遣），每席旁設有三色柱狀燈號（紅火警／黃救助／藍救護）。</div>';
  h +=
    '<div class="shopg">指揮中心人力配置 <span class="sub">（每日增聘維護費 ' +
    fmtMoney(upkeep) +
    '）</span></div><div class="buy hqbuy">';
  h +=
    '<button data-cc="disp"' +
    (cc.disp >= 6 || S.money < ECON.ccDispHire ? ' disabled' : '') +
    '><b>增聘派遣員</b> <span class="sub">在席 ' +
    cc.disp +
    '/6</span><br><span class="sub">自動依編組派遣與補派 · ' +
    fmtMoney(ECON.ccDispHire) +
    '（維護 ' +
    fmtMoney(ECON.ccDispUpkeep) +
    '/日）</span></button>';
  h +=
    '<button data-cc="nurse"' +
    (cc.nurse >= 2 || S.money < ECON.ccNurseHire ? ' disabled' : '') +
    '><b>增聘分流護理師</b> <span class="sub">在席 ' +
    cc.nurse +
    '/2' +
    (S.nurseSaved ? ' · 已免派 ' + S.nurseSaved + ' 車' : '') +
    '</span><br><span class="sub">自動 DA-CPR、推播急救先鋒、篩檢不緊急救護勸導免派車 · ' +
    fmtMoney(ECON.ccNurseHire) +
    '（維護 ' +
    fmtMoney(ECON.ccNurseUpkeep) +
    '/日）</span></button>';
  h +=
    '<button data-cctog="disp" class="' +
    (cc.dispOn ? 'on' : '') +
    '"><b>自動派遣</b><br><span class="sub">' +
    (cc.dispOn ? '開啟中（點擊暫停）' : '已暫停（點擊開啟）') +
    '</span></button>';
  if (cc.nurse > 0)
    h +=
      '<button data-cctog="nurse" class="' +
      (cc.nurseOn ? 'on' : '') +
      '"><b>護理師分流</b><br><span class="sub">' +
      (cc.nurseOn ? '開啟中（點擊暫停）' : '已暫停（點擊開啟）') +
      '</span></button>';
  h += '</div>';
  return h;
}

// ①-B 秘書室（公務預算預估、民間／廟宇／企業捐贈待辦佇列、交車與車損理賠紀錄）
function hqSecHTML() {
  const dons = S.donations || [],
    done = S.donDone || [];
  const donCh = typeof econDonChance === 'function' ? Math.round(econDonChance(S.rep) * 100) : 0;
  let h =
    '<div class="sub" style="margin-bottom:6px">公務預算、撥款與保險理賠帳務已移至<b>會計室</b>。維持高評鑑可提高民間捐贈意願（目前日捐贈觸發率約 <b>' +
    donCh +
    '%</b>）。</div>';
  if (typeof pubSetSpk === 'function') {
    const P = pubEnsure();
    h += '<div class="shopg">新聞發言人</div><div class="buy hqbuy ems-train">';
    for (const k in PUB_SPK) {
      const o = PUB_SPK[k];
      h +=
        '<button data-pubspk="' +
        k +
        '"' +
        (String(P.spk) === k ? ' class="on"' : '') +
        '><b>' +
        o.n +
        '</b> <span class="sub">' +
        (o.cost ? '每日 ' + fmtMoney(o.cost) : '免費') +
        '</span><br><span class="sub">' +
        o.d +
        '</span></button>';
    }
    h +=
      '</div><div class="sub" style="margin-bottom:6px">重大案件現場開設聯訪處可避免謠言；累計謠言 ' +
      P.rum +
      ' 則。媒體關係越差，負面消息對民意的衝擊越大。</div>';
  }

  h +=
    '<div class="shopg">民間／廟宇／企業捐贈意向排程 <span class="sub">（待處理 ' +
    dons.length +
    ' / 8 · 點擊卡片展開辦理）</span></div>';
  if (!dons.length) {
    h +=
      '<div class="sub" style="padding:8px 10px;background:var(--pnl2);border:1px solid var(--line);border-radius:7px;line-height:1.55">目前尚無排隊中之民間捐贈案。維持高評鑑（85 以上起跳、115／145 以上大幅提高企業大型救災車捐贈機會），廟宇、企業與熱心市民將主動來函表達捐贈意向。</div>';
  } else {
    h += '<div class="sec-list">';
    for (const d of dons) {
      const open = hqSecOpenId === d.id;
      const codeTxt = d.fixedCode
        ? CODE[d.fixedCode].n + '（捐方指定）'
        : '自選車種（' +
          d.allowCodes
            .slice(0, 4)
            .map((c) => CODE[c].n)
            .join('／') +
          (d.allowCodes.length > 4 ? '…' : '') +
          '）';
      const stTxt =
        d.fixedSt != null
          ? (ST_FULL[SPOT[d.fixedSt].n] || SPOT[d.fixedSt].n + '分隊') + '（捐方指定）'
          : '局本部自選配屬分隊';
      const kCls = d.kind === 'temple' ? 'tm' : d.kind === 'corp' ? 'cp' : 'ct';
      h +=
        '<div class="sec-card' +
        (open ? ' open' : '') +
        '">' +
        '<button class="sec-ctop" data-donopen="' +
        d.id +
        '">' +
        '<div class="sec-ct1"><span class="sec-tag ' +
        kCls +
        '">' +
        d.kindLbl +
        '</span><b>' +
        esc(d.donor) +
        '</b><span class="mono" style="color:var(--amb)">' +
        fmtMoney(d.budget) +
        '</span></div>' +
        '<div class="sub sec-ct2">第 ' +
        d.day +
        ' 日來函 · ' +
        esc(codeTxt) +
        ' · ' +
        esc(stTxt) +
        '</div>' +
        '</button>';
      if (open) {
        h +=
          '<div class="sec-cbody">' +
          '<div class="sub" style="line-height:1.5;color:var(--fg)">「' +
          esc(d.note) +
          '」</div>' +
          '<div class="kv" style="margin:6px 0">' +
          '<div><b>捐贈預算額度</b><span class="mono" style="color:var(--grn)">' +
          fmtMoney(d.budget) +
          '</span></div>' +
          '<div><b>超額選配規則</b>超出部分可由局庫自籌補貼</div>' +
          '<div><b>車種條件</b>' +
          esc(codeTxt) +
          '</div>' +
          '<div><b>駐地分隊</b>' +
          esc(stTxt) +
          '</div>' +
          '</div>' +
          '<div class="row" style="justify-content:flex-start;gap:6px;padding:0">' +
          '<button data-doncfg="' +
          d.id +
          '" class="on">🔧 進入改裝中心規劃規格與交車</button>' +
          '<button data-donrej="' +
          d.id +
          '">函復婉謝</button>' +
          '</div></div>';
      }
      h += '</div>';
    }
    h += '</div>';
  }

  if (done.length) {
    h +=
      '<div class="shopg">近期受贈交車名錄 <span class="sub">（最近 ' +
      Math.min(6, done.length) +
      ' 筆）</span></div><div class="sec-log">';
    for (const r of done.slice(0, 6)) {
      h +=
        '<div class="sec-lr"><span>第 ' +
        r.day +
        ' 日 · <b>' +
        esc(r.cs) +
        '</b>（' +
        CODE[r.code].n +
        ' → ' +
        esc(r.st) +
        '）<span class="sub">｜' +
        esc(r.donor) +
        '</span></span>' +
        '<span class="mono">' +
        (r.copay > 0 ? '補貼 ' + fmtMoney(r.copay) : '全額受贈') +
        '</span></div>';
    }
    h += '</div>';
  }

  h += saveHTML();
  return h;
}

// ② 民力運用科（都市／鄉間雙板塊四維治理、專責分科訓練、活動排程、三～四難危機裁量與裝備同步）
function hqCivilHTML() {
  if (typeof hqCivilFullHTML === 'function') return hqCivilFullHTML();
  return '<div class="sub">民力運用科資料載入中…</div>';
}

// ③ 緊急救護科（EMOC 醫院急診看板、預立醫療指導科技樹、五等救護評鑑、車隊與 EMT-P）
function hqEmsHTML() {
  if (typeof hqEmsFullHTML === 'function') return hqEmsFullHTML();
  return '<div class="sub">緊急救護科資料載入中…</div>';
}

// ④ 災害搶救科（車輛改裝中心、救災車輛增購與全市人員裝備整備統一入口）
function hqRescueHTML() {
  const gs = typeof hqGearSummary === 'function' ? hqGearSummary() : { upg: 0, tot: 0 };
  const tab = typeof hqRescTab !== 'undefined' ? hqRescTab : 'fleet';
  let h = '<div class="ems-seg" role="tablist" aria-label="災害搶救科業務分頁">';
  h += '<button class="' + (tab === 'fleet' ? 'on' : '') + '" data-resctab="fleet">車輛與改裝</button>';
  h +=
    '<button class="' +
    (tab === 'gear' ? 'on' : '') +
    '" data-resctab="gear">人員裝備（' +
    gs.upg +
    '/' +
    gs.tot +
    '）</button>';
  h += '</div>';
  if (tab === 'gear') {
    return h + (typeof hqGearUnifiedHTML === 'function' ? hqGearUnifiedHTML() : '');
  }
  h += '<div class="sub" style="margin-bottom:6px">管理滅火、救助與特種車輛採購及全車系改裝整備。</div>';
  h +=
    '<button data-garage="tpl:11" class="hqgarbtn"><span class="hqgar-t">🔧 局本部車輛改裝中心</span><span class="hqgar-s">全 20 車系出廠範本・車體升級・2D 器材櫃網格客製</span></button>';
  h += '<div class="shopg">選擇配屬分隊</div>' + hqStationSelectHTML(false);
  h += hqVehGridHTML('rescue');
  if (typeof fleetSummaryHTML === 'function') h += fleetSummaryHTML();
  return h;
}

// ⑤ 災害管理科（成立新分隊）
function hqMgmtHTML() {
  let h =
    '<div class="sub" style="margin-bottom:6px">規劃全市分隊布點與新設分隊成立作業（目前已成立 <b>' +
    S.nst +
    '</b> / ' +
    SPOT.length +
    ' 個分隊；每增設 1 個分隊每日公務預算基本額度 +' +
    fmtMoney(ECON.stBonus) +
    '（市府每日總撥款上限 ' +
    fmtMoney(ECON.dailyBudgetCap) +
    '），日常進線頻率同步依分隊數成比例提升，目前 <b>×' +
    (typeof spawnFreq === 'function' ? spawnFreq().toFixed(2) : '1.00') +
    '</b>）。</div>';
  if (S.nst < SPOT.length) {
    const n2 = SPOT[S.nst].n,
      rur = SABS[n2] || SABSN[n2];
    h += '<div class="shopg">成立新分隊</div>';
    h +=
      '<button data-newst="1" class="hqnewst"' +
      (S.money < ECON.newStation ? ' disabled' : '') +
      '>' +
      '<b>成立 ' +
      n2 +
      '分隊</b> <span class="mono" style="color:var(--amb)">' +
      fmtMoney(ECON.newStation) +
      '</span><br>' +
      '<span class="sub">廳舍與基本編制：標準幫浦車 1 輛、救護車 1 輛、警備車 1 輛' +
      (rur ? '、越野警備車 1 輛（鄉間分隊）' : '') +
      '；其餘車輛可自購或等待民間捐贈，成立後自動重編大隊轄區</span></button>';
  } else {
    h +=
      '<div class="note" style="color:var(--grn);border-color:rgba(93,202,165,.35);background:rgba(93,202,165,.08)">全市規劃之 ' +
      SPOT.length +
      ' 個分隊皆已成立完畢！</div>';
  }
  h += '<div class="shopg">規劃成立分隊進度</div><div class="hqstlist">';
  for (let i = 14; i < SPOT.length; i++) {
    const nm = SPOT[i].n,
      open = i < S.nst,
      next = i === S.nst;
    h +=
      '<span class="hqst' +
      (open ? ' on' : next ? ' next' : '') +
      '">' +
      nm +
      '分隊 <i>' +
      (open ? '已成立' : next ? '下一順位' : '待設立') +
      '</i></span>';
  }
  h += '</div>';
  // 特殊日：預警、進行中或收尾時置頂，平時放在最下方
  if (typeof sdayHQHTML === 'function') {
    const sd = sdayHQHTML();
    h = S.sday && (S.sday.cur || S.sday.wrap || (S.sday.sched && !S.sday.sched.hide)) ? sd + h : h + sd;
  }
  return h;
}

// 局本部各科待處理彙整（供頂欄「局本部」徽章、分頁紅點與快速跳轉條共用）
function hqPending() {
  const sec = (S.donations || []).length;
  const prevBase = typeof prevPending === 'function' ? prevPending() : 0;
  const fiOpen = ((S.fi && S.fi.cases) || []).filter((c) => c.st === 'open').length;
  const prev = prevBase + fiOpen;
  const civil = typeof civPending === 'function' ? civPending() : 0;
  const mgmt = S.sday && (S.sday.cur || S.sday.wrap || (S.sday.sched && !S.sday.sched.hide)) ? 1 : 0;
  const lod = typeof lodPending === 'function' ? lodPending() : 0;
  const insp = (typeof INSP !== 'undefined' ? INSP.err.length + INSP.stuck.length : 0) + lod;
  const parts = [];
  if (sec) parts.push('捐贈待審 ' + sec);
  if (prev) parts.push('火災預防 ' + prev);
  if (civil) parts.push('民力危機 ' + civil);
  if (lod) parts.push('職安傷亡調查 ' + lod);
  if (mgmt) parts.push(S.sday && S.sday.cur ? '特殊日應變中' : '特殊日預警');
  return {
    sec,
    prev,
    civil,
    mgmt,
    lod,
    insp,
    total: sec + prev + civil + mgmt + lod,
    tip: parts.length ? '待處理：' + parts.join(' · ') : '',
  };
}

/** 會計人事室子分頁：acct 會計、hr 人事 */
let hqAhSub = 'acct';

function hqHTML() {
  if (hqTab === 'hr') {
    hqTab = 'acct';
    hqAhSub = 'hr';
  }
  if (hqTab === 'train') hqTab = 'cc';
  const cur = HQ_TABS.find((t) => t[0] === hqTab) || HQ_TABS[0];
  const P = hqPending();
  let body;
  if (hqTab === 'cc') body = hqCCHTML();
  else if (hqTab === 'sec') body = hqSecHTML();
  else if (hqTab === 'acct')
    body =
      '<div class="hqtabs" style="grid-template-columns:1fr 1fr;margin-bottom:6px"><button data-hqtab="acct:acct"' +
      (hqAhSub !== 'hr' ? ' class="on"' : '') +
      '>會計（預算・帳務・理賠）</button><button data-hqtab="acct:hr"' +
      (hqAhSub === 'hr' ? ' class="on"' : '') +
      '>人事（員額・勤休・士氣）</button></div>' +
      (hqAhSub === 'hr' ? hqHrHTML() : hqAcctHTML());
  else if (hqTab === 'insp' || hqTab === 'stats') body = hqInspHTML();
  else if (hqTab === 'prev' || hqTab === 'haz' || hqTab === 'fi') body = hqPrevHTML();
  else if (hqTab === 'civil') body = hqCivilHTML();
  else if (hqTab === 'ems') body = hqEmsHTML();
  else if (hqTab === 'rescue') body = hqRescueHTML();
  else body = hqMgmtHTML();
  const quick = [];
  if (P.sec) quick.push('<button class="hqqa" data-hqtab="sec">🎁 捐贈待審 ' + P.sec + '</button>');
  if (P.prev) quick.push('<button class="hqqa" data-hqtab="prev">⚗ 火災預防 ' + P.prev + '</button>');
  if (P.civil) quick.push('<button class="hqqa err" data-hqtab="civil">⚠ 民力危機 ' + P.civil + '</button>');
  if (P.lod) quick.push('<button class="hqqa err" data-hqtab="insp:lod">⚖️ 傷亡調查 ' + P.lod + '</button>');
  if (P.mgmt)
    quick.push(
      '<button class="hqqa sday" data-hqtab="mgmt">🌀 ' +
        (S.sday && S.sday.cur ? '特殊日應變中' : '特殊日預警') +
        '</button>',
    );
  const inspErr = P.insp - P.lod;
  if (inspErr > 0) quick.push('<button class="hqqa err" data-hqtab="insp:diag">🔎 督察異常 ' + inspErr + '</button>');
  return (
    '<div class="dtop"><div class="row" style="padding:0"><span style="font-size:15px;font-weight:600">🏛️ 港都市政府消防局 · 局本部</span>' +
    '<span class="mono" style="color:var(--amb)">經費 ' +
    fmtMoney(S.money) +
    '</span></div>' +
    (MGMT_TABS.includes(hqTab)
      ? '<div class="mgmtbar">' +
        mgmtRunBtn() +
        '<span class="sub">' +
        (mgmtRun ? '時間照常流逝' : '畫面開啟期間遊戲已暫停') +
        '</span></div>'
      : '') +
    '<div class="sub" style="margin-top:2px">' +
    cur[1] +
    ' · 點選下方各局處切換業務</div>' +
    '<div class="hqtabs">' +
    HQ_TABS.map(([k, full, short]) => {
      const cnt =
        k === 'sec'
          ? P.sec
          : k === 'prev'
            ? P.prev
            : k === 'civil'
              ? P.civil
              : k === 'mgmt'
                ? P.mgmt
                : k === 'insp'
                  ? P.insp
                  : 0;
      const bCls = k === 'mgmt' ? 'hqbdg blu' : k === 'insp' || k === 'civil' ? 'hqbdg red' : 'hqbdg';
      const bTxt = k === 'mgmt' ? '!' : String(cnt);
      return (
        '<button class="hqtab' +
        (hqTab === k ? ' on' : '') +
        (cnt && (k !== 'insp' || P.lod) ? ' has-don' : '') +
        '" data-hqtab="' +
        k +
        '" title="' +
        full +
        '">' +
        short +
        (cnt ? '<span class="' + bCls + '">' + bTxt + '</span>' : '') +
        '</button>'
      );
    }).join('') +
    '</div>' +
    (quick.length ? '<div class="hqqbar"><span class="sub">待辦：</span>' + quick.join('') + '</div>' : '') +
    '</div>' +
    (hqTab !== 'cc'
      ? '<div class="ccwrap deptwrap"><canvas id="hqDeptView" width="340" height="196"></canvas></div>'
      : '') +
    body
  );
}
