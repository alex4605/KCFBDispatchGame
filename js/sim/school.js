// 消防學校（楠林分隊旁）與緊鄰之港都市政府警察局訓練中心（2 格）：
// 前三關為基礎教學，通過後解鎖現場指揮權；第四～九關為進階專精（化災／SWR 水域急流／高危情境 RTF／CIT 警消衛聯合訓練／車禍破壞救援／大量傷病患檢傷）
'use strict';
const SCHOOL_ID = -7,
  POL_TC_ID = -8;
// SCHOOL：{x0,y0,w,h,cells,set, p:園區中心, burn:火災模擬屋格, x:模擬屋臨路格, side:臨路側}（園區 2×2 格）
// POL_TC：{x0,y0,w,h,cells,set, p:園區中心, bldg:戰術模擬大樓格, x:臨路格, side:臨路側}（緊鄰 2 格）
let SCHOOL = null,
  POL_TC = null;
// 園區設施（CROP 代碼）：13 訓練塔、15 操場、16 報廢消防車停車場、17 火災模擬屋、18 警訓主大樓／室內靶場、19 警訓戰術模擬場
const TRAIN_N = 9;
const TRAIN = { pass: Array(TRAIN_N).fill(0), inc: null, lv: 0, open: {}, gFold: 0 };
// 關卡說明收放：列表預設收合只顯示第一句摘要；戰術側欄預設展開（gFold=1 收合），狀態跨重繪保留
function trainFold(k) {
  if (k === 'g') TRAIN.gFold = TRAIN.gFold ? 0 : 1;
  else TRAIN.open[k] = !TRAIN.open[k];
  dirty();
}
const trainSum = (b) => {
  const i = b.indexOf('。');
  return i > 0 && i < b.length - 1 ? b.slice(0, i + 1) : b;
};
const trainSteps = (b) => {
  const p = b.split(/(?=[①②③④⑤⑥⑦⑧])/);
  return p.length < 2
    ? esc(b)
    : esc(p[0]) +
        '<ol class="trsteps">' +
        p
          .slice(1)
          .map((x) => '<li>' + esc(x.replace(/^[①②③④⑤⑥⑦⑧]\s*/, '').replace(/[；;]\s*$/, '')) + '</li>')
          .join('') +
        '</ol>';
};
// 關卡卡片：標題列、摘要、可展開的完整說明、過關條件
function trainCard(i, btn) {
  const L = TRAIN_LV[i],
    ok = TRAIN.pass[i],
    lock = i < 3 ? i > 0 && !TRAIN.pass[i - 1] : !tacUnlocked(),
    op = !!TRAIN.open[i],
    tag = i < 3 ? '基礎' : '進階',
    full = L.brief,
    sum = trainSum(full);
  return (
    '<div class="trlv' +
    (ok ? ' ok' : '') +
    '"><div class="row" style="padding:0"><b>' +
    (ok ? '✅ ' : lock ? '🔒 ' : '📘 ') +
    (i < 5 || !btn ? '[' + tag + '] ' : '') +
    L.n +
    '</b>' +
    '<button data-train="' +
    (i + 1) +
    '"' +
    (lock || TRAIN.inc ? ' disabled' : '') +
    '>' +
    (ok ? '再次演練' : btn || '開始訓練') +
    '</button></div>' +
    '<div class="sub">' +
    (op ? trainSteps(full) : esc(sum)) +
    '</div>' +
    (sum !== full
      ? '<button class="trfold" data-trbrief="' + i + '">' + (op ? '▴ 收合說明' : '▾ 展開完整說明') + '</button>'
      : '') +
    '<div class="sub trgoal">過關條件：' +
    L.goals.map((g) => g[0]).join('・') +
    '</div></div>'
  );
}
try {
  const v = JSON.parse(localStorage.getItem('kcfb.train') || 'null');
  if (v && Array.isArray(v.pass)) TRAIN.pass = Array.from({ length: TRAIN_N }, (_, i) => (v.pass[i] ? 1 : 0));
} catch {}
const tacUnlocked = () => TRAIN.pass.slice(0, 3).every(Boolean);
// 跳過教學：前三關視為通過
function trainSkip() {
  TRAIN.pass = TRAIN.pass.map((v, i) => (i < 3 || v ? 1 : 0));
  trainSave();
  msg = '已跳過教學，取得現場指揮權；之後仍可回消防學校練習。';
  dirty();
}
function trainSave() {
  try {
    localStorage.setItem('kcfb.train', JSON.stringify({ pass: TRAIN.pass }));
  } catch {}
}
// 關卡：車輛、受困人數、說明與目標（每個目標回傳是否達成）
/** 消防學校關卡：goals 為 [目標說明, 達成判定] @type {{n:string,goals:Array<[string,(inc:Incident,B:TacticalState)=>any]>,[k:string]:any}[]} */
const TRAIN_LV = [
  {
    n: '第一關：基礎滅火與佈線',
    units: ['11', '11', '16'],
    trap: 0,
    brief:
      '模擬住宅初期火警，由幫浦組（訓中11、訓中12、訓中16）與義消人力組（訓中義）聯手搶救。操作重點：點選幫浦組（或按 1、2）→ 選「入室攻擊 A」點擊起火房間，水線會自動由消防車延伸入室；訓中義可協助破門與殘火處理。撲滅所有火點即可過關。',
    goals: [['撲滅所有火點', (inc, B) => tacFireOut(B)]],
  },
  {
    n: '第二關：初期搜索與救人',
    units: ['11', '11', '16', '71', '91'],
    trap: 1,
    brief:
      '模擬起火建築內有 1 名受困者。操作重點：先以幫浦組「入室攻擊 A」壓制火勢並掩護動線，同時派救助組（訓中71）執行「初期搜索 S」清查各室；尋獲受困者後會自動帶出交由救護車（訓中91）後送。完成救人、送醫與滅火即過關。',
    goals: [
      ['找到並救出受困者', (inc, B) => B.vtot > 0 && B.resc >= B.vtot],
      ['傷患送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
      ['撲滅所有火點', (inc, B) => tacFireOut(B)],
    ],
  },
  {
    n: '第三關：安全管理與現場指揮',
    units: ['11', '11', '16', '71', '41', '91'],
    trap: 1,
    brief:
      '演練火場指揮體系與人員安全管制。操作重點：① 右側 ICS 分頁開設「指揮站」並指派「安全官」（設管制板掌握各組氣量）；② 派一組屋外待命小組編成「RIT R」於入口待命；③ 現場實習自衛消防編組無氣瓶、僅能短暫協助詢問情資或關門侷限。完成搜救與滅火且全程不可有人員倒地。',
    sdb: 1,
    goals: [
      ['開設指揮站', (inc, B) => !!B.st.icp],
      ['指派安全官', (inc, B) => !!B.role.safety],
      ['編成 RIT', (inc, B) => B.sq.some((q) => q.task === 'rit' || q.task === 'ritgo') || !!B.trRit],
      ['救出受困者並送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
      ['撲滅所有火點', (inc, B) => tacFireOut(B)],
    ],
  },
  {
    n: '第四關：化災火災與消防機器人協同',
    k: 'chemfire',
    units: ['11', '11', '57', '51', '71', '41', '91', '履'],
    trap: 0,
    epa: 1,
    brief:
      '模擬化工廠起火併化學品外洩，配屬消防機器人（訓中履）與實習毒化災應變隊。建議流程：① 開設「指揮站」與上風處「除污站」（側欄可切換乾／濕除污及位置）；② 派「訓中履」免換裝進入熱區壓制火勢；③ 派化災組或應變隊「化物辨識 I」（辨識前入熱區須著 A 級）並「劃設管制區」；④ 換穿足夠防護衣「止漏 Z」與液體「圍堵」，遇禁水物改以「中和／覆蓋」乾砂悶熄；⑤ 受污染人員撤出建物後會自動前往除污站排隊除污。全員完成除污且火勢撲滅、無人倒地即過關。',
    goals: [
      ['開設指揮站', (inc, B) => !!B.st.icp],
      ['化物辨識', (inc, B) => !!B.chemK],
      ['劃設管制區', (inc, B) => !!B.zone],
      ['止漏完成', (inc, B) => !(B.leak && B.leak.on)],
      ['開設除污站', (inc, B) => !!B.st.decon],
      ['受污染人員全數完成除污', (inc, B) => !B.sq.some((q) => q.cont)],
      ['撲滅所有火點', (inc, B) => tacFireOut(B)],
    ],
  },
  {
    n: '第五關：水域與急流救助（SWR）',
    k: 'swift',
    units: ['11', '71', '艇', '41', '91', '91'],
    trap: 0,
    brief:
      '急流訓練水道模擬溪水暴漲，受困者分處溪中沙洲與急流區，水位持續上升且落水者將隨水流漂移。操作重點：① 嚴禁徒步涉入深水急流；② 派救助組（訓中71）對沙洲架設「橫渡繩索」登洲救援，或於岸際對近岸目標「拋繩救援」；③ 派救生艇（訓中艇）由下水坡道出海執行「水面搜救」攔截漂流者返岸，交由救護車（訓中91、92）全數後送。',
    goals: [
      ['運用水域裝備救援（救生艇／橫渡繩索／拋繩）', (inc, B) => !!B.trSwr],
      ['救出所有受困／落水人員', (inc, B) => B.vtot > 0 && B.resc >= B.vtot],
      ['所有傷患送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
    ],
  },
  {
    n: '第六關：高危情境與 RTF 聯合救護',
    k: 'lonewolf',
    units: ['11', '71', '41', '91', '91', '91'],
    trap: 0,
    polSite: 1,
    brief:
      '於港都市政府警察局訓練中心辦理警消聯合演訓，場內有移動中的持械威脅與多名傷患。操作重點：① 開設「指揮站」；② 紅色熱區嚴禁消防進入，警方（員警 2～4 人／霹靂小組 4～6 人／NPASOG 4～6 人，最多 8 組）將自主增援壓制威脅；③ 對黃色暖區傷患可對消防組下達「編成 RTF」，由警方武裝護衛進入急救（隨警期間暫時鎖控，返抵冷區或威脅排除後自動恢復指揮權）；④ 待警方排除全部威脅後全面搜救並全數後送即過關。',
    goals: [
      ['開設指揮站', (inc, B) => !!B.st.icp],
      ['警方排除所有武裝威脅', (inc, B) => !!(B.rtf && B.rtf.cleared)],
      ['救出所有傷患', (inc, B) => B.vtot > 0 && B.resc >= B.vtot],
      ['所有傷患送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
    ],
  },
  {
    n: '第七關：CIT 警消衛聯合訓練',
    k: 'psych',
    units: ['91', '91', '41'],
    trap: 0,
    polSite: 1,
    cit: 1,
    brief:
      '警消衛聯合危機介入（CIT）演訓：精神急症個案，現場有情緒激動家屬與員警。配置 ALS 救護組（訓中91・3人）與 BLS 救護組（訓中92・2人），家屬分敵意爭吵、說教激化、安撫三類，另有自主警戒與昇階傾向員警及衛生局公衛護理師。操作重點：① 先以「引導移動」將敵意／激化家屬與昇階員警協調退離（保留安撫家屬）；② 派救護組執行「言語降階」降低情緒溫度與暴力傾向；③ 完成「身體評估」（醫療鑑別＋強制就醫要件）；④ 依認知與要件引導患者自願步出或強制約束送醫（若暴力失控將由警方接手 RTF 制伏上銬後再交接約束）。',
    goals: [
      ['引導隔離干擾家屬或昇階員警', (inc, B) => !!(B.psych && B.psych.guidedAny)],
      ['穩定情緒（情緒 ≤ 45）或警方上銬交接', (inc, B) => !!(B.psych && (B.psych.emo <= 45 || B.psych.handedOver))],
      ['完成身體評估（醫療鑑別＋強制就醫要件）', (inc, B) => !!(B.psych && B.psych.assessed)],
      ['安全送醫（自願配合或強制約束）', (inc, B) => !!(B.psych && B.psych.transported)],
    ],
  },
  {
    n: '第八關：車禍破壞救援與救護協同',
    k: 'rtc',
    units: ['11', '71', '71', '41', '91', '91'],
    trap: 1,
    brief:
      '模擬路口車禍，轎車撞擊變形、車門打不開，駕駛與乘客受困車內，車上可能還有未爆氣囊與油料外洩。操作重點：① 開設「指揮站」，並可派幫浦組在車旁警戒預防油料起火；② 派救助組（訓中71、訓中72）對受困車輛執行「車輛穩固」（墊木、支撐、拔鑰匙斷電），車輛未穩固前任何人都不進入車內；③ 穩固後派救護編組（訓中91、訓中92）進入「醫療處置」：頸椎保護、給氧、監測生命徵象，延緩受困者惡化；④ 救助組執行「破壞救援」（油壓剪、擴張器），兩組救助組協同可加快脫困；⑤ 脫困傷患上長背板搬出，送傷患集結處由救護車後送。救護編組只做醫療處置與搬運，不執行穩固、破拆與滅火。',
    goals: [
      ['開設指揮站', (inc, B) => !!B.st.icp],
      ['完成車輛穩固', (inc, B) => !!B.trStab],
      ['救護編組醫療處置受困者', (inc, B) => !!B.trCare],
      ['破壞救援救出所有受困者', (inc, B) => B.vtot > 0 && B.resc >= B.vtot],
      ['所有傷患送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
    ],
  },
  {
    n: '第九關：大量傷病患檢傷與後送',
    k: 'mci',
    units: ['11', '71', '指', '91', '91', '91', '95'],
    trap: 0,
    vicCap: 10,
    sc: ['活動會場很多人突然倒地，有人呼吸困難', '有人昏倒、有人一直吐，現場很亂'],
    brief:
      '模擬活動會場發生大量傷病患，多名民眾倒地，分散在會場各區，人數超過現場救護車一次能載運的量。操作重點：① 開設「指揮站」（行動指揮車訓中指有 4 名幕僚），在 ICS 分頁指派「救護組長」；② 指派「檢傷官」（先選取一組救護編組再按，或由系統挑一輛救護車）：檢傷官進場以擴音器呼叫能行走的傷患到集結處（約 75% 配合，約一成留下編成志願者協助搬運），再逐一到傷患處貼紅（危急）、黃（嚴重）、綠（輕傷）標籤，救護車依顏色優先後送紅色；③ 開設「醫療站」：等待後送的傷患在醫療站處置，大幅延緩惡化；④ 派救護編組（訓中91、訓中92…）與救助組進入會場搬運傷患到傷患集結處；救護車開始裝載送醫時，該車救護編組會自動收隊上車；⑤ 大傷巴士（訓中95）一次可載運 6 名傷患，善用它減少往返。全程不可有傷患在現場死亡。',
    goals: [
      ['開設指揮站', (inc, B) => !!B.st.icp],
      ['指派救護組長', (inc, B) => !!B.role.ems],
      ['指派檢傷官（擴音呼叫可行走傷患）', (inc, B) => (B.triCall || 0) > 0],
      ['開設醫療站', (inc, B) => !!B.st.treat],
      ['救出所有傷患', (inc, B) => B.vtot > 0 && B.resc >= B.vtot],
      ['所有傷患送醫', (inc, B) => B.vtot > 0 && B.tx + (B.noTx || 0) >= B.vtot],
    ],
  },
];
const tacFireOut = (B) => B.peak > 0 && !B.cells.some((x) => x.h > 0.05);
// 地圖生成後：在楠林分隊附近找一塊沒有道路、一側臨一般道路或幹道的 2×2 陸地設消防訓練中心，並緊鄰配置 2 格港都市政府警察局訓練中心
// 前排（臨路）：除役消防車停車場、火災模擬屋；後排：操場、訓練塔；緊鄰 2 格：警訓主大樓／靶場＋戰術模擬場
function placeSchool() {
  SCHOOL = null;
  POL_TC = null;
  const s = SPOT.find((x) => x.n === '楠林');
  if (!s || !s.p) return;
  const land = (x, y) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return false;
    const k = K(x, y);
    return (
      !RD[k] &&
      !HWL[k] &&
      (TR[k] === 0 || TR[k] === 5) &&
      !inFacility(x, y) &&
      !SPOT.some((z) => z.p && z.p[0] === x && z.p[1] === y)
    );
  };
  const road = (x, y) => {
    const r = cls(x, y);
    return r === 2 || r === 3;
  };
  // 尋找與 2×2 消防學校緊鄰的 2 格（1×2 或 2×1）警訓中心候選位置，優先同樣面向主道路
  const findPol = (x0, y0, W, H, side) => {
    const slots = [
      { x0: x0 + W, y0, w: 1, h: 2, dir: 'e' },
      { x0: x0 - 1, y0, w: 1, h: 2, dir: 'w' },
      { x0, y0: y0 + H, w: 2, h: 1, dir: 's' },
      { x0, y0: y0 - 1, w: 2, h: 1, dir: 'n' },
    ];
    let bestP = null,
      bpScore = -1;
    for (const sl of slots) {
      let ok = true;
      for (let i = 0; i < sl.w && ok; i++)
        for (let j = 0; j < sl.h; j++)
          if (!land(sl.x0 + i, sl.y0 + j)) {
            ok = false;
            break;
          }
      if (!ok) continue;
      let sc = 1;
      // 同向臨路加分（並排於同一條馬路旁）
      const hz = side === 'n' || side === 's';
      if (hz && (sl.dir === 'e' || sl.dir === 'w')) {
        const ry = side === 'n' ? sl.y0 - 1 : sl.y0 + sl.h;
        if (road(sl.x0, ry)) sc += 3;
      }
      if (!hz && (sl.dir === 'n' || sl.dir === 's')) {
        const rx = side === 'w' ? sl.x0 - 1 : sl.x0 + sl.w;
        if (road(rx, sl.y0)) sc += 3;
      }
      // 任一側有路亦可
      const hasRd =
        sl.w === 2
          ? road(sl.x0, sl.y0 - 1) || road(sl.x0 + 1, sl.y0 - 1) || road(sl.x0, sl.y0 + 1) || road(sl.x0 + 1, sl.y0 + 1)
          : road(sl.x0 - 1, sl.y0) ||
            road(sl.x0 - 1, sl.y0 + 1) ||
            road(sl.x0 + 1, sl.y0) ||
            road(sl.x0 + 1, sl.y0 + 1);
      if (hasRd) sc += 1;
      if (sc > bpScore) {
        bpScore = sc;
        bestP = sl;
      }
    }
    return bestP;
  };
  let best = null,
    bestPol = null,
    bd = 1e9,
    bestNoPol = null,
    bdNoPol = 1e9;
  const W = 2,
    H = 2;
  for (let x0 = s.p[0] - 26; x0 <= s.p[0] + 26; x0++)
    for (let y0 = s.p[1] - 26; y0 <= s.p[1] + 26; y0++) {
      const d = Math.hypot(x0 + W / 2 - s.p[0], y0 + H / 2 - s.p[1]);
      if (d >= bd && d >= bdNoPol) continue;
      let ok = true;
      for (let i = 0; i < W && ok; i++)
        for (let j = 0; j < H; j++)
          if (!land(x0 + i, y0 + j)) {
            ok = false;
            break;
          }
      if (!ok) continue;
      const sides = { n: 0, s: 0, w: 0, e: 0 };
      for (let i = 0; i < W; i++) {
        if (road(x0 + i, y0 - 1)) sides.n++;
        if (road(x0 + i, y0 + H)) sides.s++;
      }
      for (let j = 0; j < H; j++) {
        if (road(x0 - 1, y0 + j)) sides.w++;
        if (road(x0 + W, y0 + j)) sides.e++;
      }
      const side = Object.keys(sides).sort((a, b) => sides[b] - sides[a])[0];
      if (sides[side] < (side === 'n' || side === 's' ? W : H) / 2) continue;
      const pol = findPol(x0, y0, W, H, side);
      if (pol && d < bd) {
        bd = d;
        best = { x0, y0, w: W, h: H, side };
        bestPol = pol;
      }
      if (d < bdNoPol) {
        bdNoPol = d;
        bestNoPol = { x0, y0, w: W, h: H, side };
      }
    }
  SCHOOL = best || bestNoPol;
  if (!SCHOOL) return;
  const S0 = SCHOOL,
    cells = [],
    set = new Set();
  // 以臨路側為「前排」：i 沿臨路方向、j 由前往後
  const hz = S0.side === 'n' || S0.side === 's',
    L = hz ? S0.w : S0.h,
    D = hz ? S0.h : S0.w;
  const at = (i, j) =>
    hz
      ? [S0.x0 + i, S0.side === 'n' ? S0.y0 + j : S0.y0 + S0.h - 1 - j]
      : [S0.side === 'w' ? S0.x0 + j : S0.x0 + S0.w - 1 - j, S0.y0 + i];
  const out = (i) =>
    hz
      ? [S0.x0 + i, S0.side === 'n' ? S0.y0 - 1 : S0.y0 + S0.h]
      : [S0.side === 'w' ? S0.x0 - 1 : S0.x0 + S0.w, S0.y0 + i];
  const bi = Math.floor(L / 2);
  for (let i = 0; i < L; i++)
    for (let j = 0; j < D; j++) {
      const [x, y] = at(i, j),
        k = K(x, y);
      TR[k] = 0;
      cells.push([x, y]);
      set.add(k);
      CROP[k] = j === 0 ? (i === bi ? 17 : 16) : j >= D - 2 && D >= 4 ? 14 : i === L - 1 && j === 1 ? 13 : 15;
    }
  S0.cells = cells;
  S0.set = set;
  S0.burn = at(bi, 0);
  S0.x = out(bi);
  if (!road(S0.x[0], S0.x[1])) S0.x = nbRoad(S0.burn[0], S0.burn[1]) || S0.x;
  S0.p = [S0.x0 + (S0.w - 1) / 2, S0.y0 + (S0.h - 1) / 2];
  // 配置緊鄰的 2 格「港都市政府警察局訓練中心」
  if (bestPol) {
    const P = bestPol,
      pcells = [],
      pset = new Set();
    for (let i = 0; i < P.w; i++)
      for (let j = 0; j < P.h; j++) {
        const x = P.x0 + i,
          y = P.y0 + j,
          k = K(x, y);
        TR[k] = 0;
        pcells.push([x, y]);
        pset.add(k);
        // 18：警訓主大樓／室內靶場，19：戰術模擬場／警車區
        CROP[k] = i === 0 && j === 0 ? 18 : 19;
      }
    P.cells = pcells;
    P.set = pset;
    P.bldg = pcells[0];
    P.x = nbRoad(P.bldg[0], P.bldg[1]) || nbRoad(pcells[1][0], pcells[1][1]) || S0.x.slice();
    P.p = [P.x0 + (P.w - 1) / 2, P.y0 + (P.h - 1) / 2];
    POL_TC = P;
  }
}
function schoolHTML() {
  const advDone = TRAIN.pass.slice(3).filter(Boolean).length;
  let h =
    '<div class="dh"><b>🎓 消防學校（楠林教育訓練中心）</b></div>' +
    foldTip(
      'school',
      '通過第 1～3 關取得現場指揮權，並解鎖第 4～9 關進階專精。',
      '進階專精：化災機器人、SWR 水域急流、警消聯合高危 RTF、CIT 精神急症、車禍破壞救援、大量傷病患檢傷。<br>訓練期間暫停新案派發與案件倒數，不影響評鑑與經費。',
    );
  TRAIN_LV.forEach((L, i) => {
    h += trainCard(i);
  });
  h += tacUnlocked()
    ? '<div class="note" style="background:#24463a;color:#d9f3e8">✅ 已取得現場指揮權：各案件均可進入「⚔ 戰術指揮」。</div>'
    : '<div class="sub" style="margin-top:6px">基礎認證進度：' +
      TRAIN.pass.slice(0, 3).filter(Boolean).length +
      ' / 3</div>';
  if (tacUnlocked())
    h +=
      '<div class="sub" style="margin-top:4px">進階專精進度：' +
      advDone +
      ' / ' +
      (TRAIN_N - 3) +
      '（化災／SWR／高危 RTF／CIT 精神急症／車禍破壞救援／大量傷病患）</div>';
  if (TRAIN.inc) h += '<button data-trainstop="1" style="margin-top:6px">放棄目前的訓練</button>';
  if (!tacUnlocked() && !TRAIN.inc)
    h +=
      '<button data-trainskip="1" style="margin-top:6px" title="不經訓練直接取得現場指揮權（之後仍可隨時回來練習）">⏭ 跳過基礎教學，直接取得指揮權</button>';
  return h;
}
function polTcHTML() {
  let h =
    '<div class="dh"><b>🛡️ 港都市政府警察局訓練中心（楠林）</b></div>' +
    '<div class="sub" style="margin:4px 0 10px">緊鄰消防局教育訓練中心，設有室內射擊靶場、CQB 戰術模擬場與警車演練區，提供員警、霹靂小組與保一總隊維安特勤隊（NPASOG）常訓，並與消防局、衛生局共同辦理高危情境 RTF 與 CIT 警消衛聯合演訓。</div>' +
    trainCard(5, '開始演訓') +
    trainCard(6, '開始演訓') +
    '<button data-gosch="1" style="margin-top:6px">🎓 前往消防學校（全部 ' +
    TRAIN_N +
    ' 關訓練）</button>';
  if (TRAIN.inc) h += '<button data-trainstop="1" style="margin-top:6px">放棄目前的訓練</button>';
  return h;
}
// 開始訓練：在訓練場建立模擬案件，由訓練隊出動並直接進入戰術指揮
function trainStart(lv) {
  if (TRAIN.inc || !SCHOOL) return;
  const L = TRAIN_LV[lv - 1];
  if (!L) return;
  const usePol = !!(L.polSite && POL_TC);
  const siteCell = usePol ? POL_TC.bldg : SCHOOL.burn,
    siteRoad = usePol ? POL_TC.x : SCHOOL.x;
  const inc = makeInc(L.k || 'mfire', siteCell, siteRoad, 'city', true, { ax: siteRoad[0], ay: siteRoad[1] });
  inc.train = lv;
  if (L.epa) {
    inc.epa = 3;
    inc.epaTr = 1;
    inc.epaB = epaBase();
  } // 實習毒化災應變隊已在訓練場
  inc.nm = (usePol ? '警消聯合演訓（' : '消防學校訓練（') + L.n.split('：')[0] + '）';
  inc.addr = usePol ? '港都市政府警察局訓練中心（警消聯合演訓場）' : '楠林消防學校訓練場';
  inc.pay = 0;
  inc.pen = 0;
  inc.left = inc.max = 99999;
  inc.pm.trap = L.trap;
  inc.pm.special = false;
  inc.calls = 1;
  if (L.sc) inc.pm.sc = L.sc.slice(); // 固定報案內容，讓場景變體一致（例：大量傷病患固定為活動會場，不抽到遊覽車事故）
  // 教學用的火勢較小：燃燒面積、火載量與火警分級壓低，基礎三關固定於 2 層火災模擬屋
  inc.pm.area = Math.min(inc.pm.area || 40, 40 + lv * 15);
  inc.pm.lvl = 1;
  inc.pm.load = '中';
  if (lv <= 3) inc.tfl = [2, 2];
  const extraTag = L.units.includes('履')
    ? '與消防機器人訓中履'
    : L.units.includes('艇')
      ? '與救生艇訓中艇'
      : L.units.includes('95')
        ? '與大傷巴士訓中95'
        : '';
  inc.log = [
    {
      w: '台',
      s: (L.cit ? 'CIT 警消衛聯合演訓 ' : usePol ? '警消聯合演訓 ' : '消防學校') + L.n + '：' + L.brief,
      t: 0,
    },
    {
      w: '台',
      s: L.cit
        ? '本關由訓中91（ALS 高救 3 人）與訓中92（BLS 救護 2 人）會同警訓中心巡邏警網與衛生局公衛護理師聯合演訓。'
        : '本關由訓練假想單位「訓中」（' +
          (lv <= 4 ? '訓中11、訓中12…另有訓中義人力組' : '訓中分隊救災編組') +
          extraTag +
          '）出動' +
          (usePol
            ? '，並由港都市政府警察局訓練中心警力（員警／霹靂小組／NPASOG）自主投入聯合演訓。'
            : '，車輛為訓練中心的除役／演訓消防車。'),
      t: 0,
    },
  ];
  TRAIN.inc = inc.id;
  TRAIN.lv = lv;
  // 訓練假想單位：訓中11、訓中12、訓中16…（訓練結束即解散）
  const st = SPOT.findIndex((s) => s.n === '楠林'),
    cnt = {};
  for (const code of L.units) {
    const baseN = parseInt(code, 10),
      kcnt = cnt[code] || 0;
    cnt[code] = kcnt + 1;
    addU(st, code);
    const u = S.units[S.units.length - 1];
    u.cs = Number.isFinite(baseN) ? '訓中' + (baseN + kcnt) : '訓中' + code + (kcnt ? kcnt + 1 : '');
    u.trainee = 1;
    u.x = SCHOOL.x[0];
    u.y = SCHOOL.x[1];
    const isAls = code === '91' && (!L.cit || kcnt === 0);
    if (send(inc, u, code === '91' ? (isAls ? 'ALS' : 'BLS') : null)) {
      if (code === '91') {
        u.mode = isAls ? 'ALS' : 'BLS';
        u.tp = isAls;
        u.crew = isAls ? 3 : 2;
      }
      u.x = inc.ax;
      u.y = inc.ay;
      u.path = [[inc.ax, inc.ay]];
    }
  }
  reindex();
  sel = inc.id;
  msg = '開始' + L.n + '：車輛到場後自動進入戰術指揮。';
  dirty();
}
// 結束訓練（通過、失敗或放棄）：移除訓練案件，車輛返隊
function trainEnd(why) {
  const inc = S.inc.find((i) => i.id === TRAIN.inc);
  if (TAC.open && TAC.id === TRAIN.inc) tacClose(why);
  if (inc) {
    release(inc, 0);
    S.inc.splice(S.inc.indexOf(inc), 1);
  }
  S.units = S.units.filter((u) => !u.trainee);
  reindex();
  TRAIN.inc = null;
  TRAIN.lv = 0;
  sel = SCHOOL_ID;
  msg = why;
  dirty();
}
// 每幀：車到場後自動進入戰術指揮、檢查目標、失敗條件
function trainStep() {
  if (!TRAIN.inc) return;
  const inc = S.inc.find((i) => i.id === TRAIN.inc);
  if (!inc) {
    TRAIN.inc = null;
    return;
  }
  if (!inc.tac || !inc.tac.played) {
    if (inc.rev && !TAC.open) tacOpen(inc);
    return;
  }
  const B = inc.tac,
    L = TRAIN_LV[TRAIN.lv - 1];
  if (TRAIN.lv <= 4 && !B.st.air && tacNeedSCBA(B)) {
    B.st.air = { u: null, side: B.arr, t: S.t, staff: 0, auto: 1 };
    for (const q of B.sq) if (q.refill === 'none') q.refill = null;
  }
  if (B.sq.some((q) => q.task === 'rit' || q.task === 'ritgo')) B.trRit = 1;
  if (
    B.water &&
    (B.water.ropes.length > 0 || B.sq.some((q) => q.task === 'bsrch' || q.task === 'trv' || q.task === 'throw'))
  )
    B.trSwr = 1;
  if (B.rtf && B.sq.some((q) => q.rtfLock || q.task === 'rtf')) B.trRtf = 1;
  // 大量傷病患教學：傷患人數上限、傷勢不低於黃色，避免一開場就有人來不及處置
  if (L.vicCap && !B.trCap) {
    B.trCap = 1;
    let n = 0,
      cut = 0;
    for (const x of B.cells) {
      if (!(x.vic > 0)) continue;
      const keep = Math.max(0, Math.min(x.vic, L.vicCap - n));
      cut += x.vic - keep;
      x.vic = keep;
      n += keep;
      if (keep) x.vh = Math.max(x.vh || 0, 0.5);
      else x.pin = 0;
    }
    B.vtot = Math.max(0, B.vtot - cut);
  }
  // 車禍破壞救援：記錄開場時已穩固的位置，之後新完成穩固才算；救護編組開始醫療處置
  if (!B.trStab0) B.trStab0 = new Set(B.cells.filter((x) => x.stab).map((x) => x.f + ':' + x.c));
  if (B.cells.some((x) => x.stab && !B.trStab0.has(x.f + ':' + x.c))) B.trStab = 1;
  if (B.sq.some((q) => q.ty === 'ems' && q.task === 'care' && q.cwS)) B.trCare = 1;
  if (!TAC.open) {
    trainEnd('已離開訓練場，訓練中止。');
    return;
  }
  if (B.lost || B.lodd || B.sq.some((q) => q.down)) {
    trainEnd('訓練未通過：' + (B.lost ? '受困者罹難' : '有隊員倒地（MAYDAY）') + '。請再試一次。');
    return;
  }
  if (L.goals.every((g) => g[1](inc, B))) {
    TRAIN.pass[TRAIN.lv - 1] = 1;
    trainSave();
    const tail =
      TRAIN.lv === 4
        ? '完成進階化災訓練。'
        : TRAIN.lv === 5
          ? '完成水域與急流救助（SWR）訓練。'
          : TRAIN.lv === 6
            ? '完成警消聯合高危情境 RTF 演訓。'
            : TRAIN.lv === 7
              ? '完成 CIT 警消衛聯合精神急症演訓。'
              : TRAIN.lv === 8
                ? '完成車禍破壞救援與救護協同訓練。'
                : TRAIN.lv === 9
                  ? '完成大量傷病患檢傷與後送訓練。'
                  : tacUnlocked()
                    ? '已取得現場指揮權，可挑戰第四～九關進階訓練（化災／SWR／高危 RTF／CIT 精神急症／車禍破壞救援／大量傷病患）。'
                    : '繼續下一關。';
    trainEnd('🎉 ' + L.n + ' 通過！' + tail);
  }
}
// 戰術側欄上方：訓練目標清單
function trainGoalsHTML(inc) {
  if (!inc.train) return '';
  const B = inc.tac,
    L = TRAIN_LV[inc.train - 1];
  const doneN = L.goals.filter((g) => g[1](inc, B)).length;
  return (
    '<div class="note" style="background:#1f3346;color:#d6e6f6"><b>🎓 ' +
    L.n +
    '（' +
    doneN +
    '/' +
    L.goals.length +
    '）</b><button class="trfold" data-trbrief="g" style="float:right">' +
    (TRAIN.gFold ? '▾ 說明' : '▴ 收合') +
    '</button>' +
    (TRAIN.gFold ? '' : '<div style="margin:4px 0 6px;line-height:1.45">' + trainSteps(L.brief) + '</div>') +
    '<div style="border-top:1px solid rgba(255,255,255,.12);padding-top:4px">' +
    (TRAIN.gFold
      ? // 收合時只顯示下一個未完成的目標
        (() => {
          const g = L.goals.find((x) => !x[1](inc, B));
          return g ? '下一步：⬜ ' + g[0] : '✅ 全部目標完成';
        })()
      : L.goals.map((g) => (g[1](inc, B) ? '✅ ' : '⬜ ') + g[0]).join('<br>')) +
    '</div></div>'
  );
}
// ===== 地圖繪製：園區細節（放大時）與動畫（地圖現場模式） =====
function schoolDetail(k, cp, px, py, c) {
  if (cp === 16) {
    // 報廢消防車：褪色、鏽斑，兩排停放
    ctx.fillStyle = '#3a3936';
    ctx.fillRect(px, py, c + 0.6, c + 0.6);
    ctx.strokeStyle = 'rgba(230,220,180,.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px + (c * i) / 3, py + c * 0.04);
      ctx.lineTo(px + (c * i) / 3, py + c * 0.96);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        if (hsh(k, i * 2 + j) < 0.15) continue;
        const x = px + c * (i / 3 + 0.04),
          y = py + c * (0.06 + j * 0.5),
          w = c * 0.25,
          h = c * 0.4;
        ctx.fillStyle = ['#8a3f37', '#7a4038', '#954a3c', '#6e3a34'][(hsh(k, i + j * 3 + 9) * 4) | 0];
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(60,50,40,.5)';
        ctx.fillRect(x + w * 0.1, y + h * (0.3 + 0.4 * hsh(k, i + j + 20)), w * 0.5, h * 0.15);
        ctx.fillStyle = 'rgba(20,30,40,.6)';
        ctx.fillRect(x + w * 0.12, y + h * 0.04, w * 0.76, h * 0.16);
      }
    return;
  }
  if (cp === 17) {
    // 火災模擬屋：水泥屋、燻黑窗口
    ctx.fillStyle = '#55504a';
    ctx.fillRect(px + c * 0.1, py + c * 0.1, c * 0.8, c * 0.8);
    ctx.fillStyle = '#2a2522';
    for (const [a, b] of [
      [0.2, 0.2],
      [0.6, 0.2],
      [0.2, 0.6],
      [0.6, 0.6],
    ])
      ctx.fillRect(px + c * a, py + c * b, c * 0.2, c * 0.16);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(px + c * 0.18, py + c * 0.12, c * 0.25, c * 0.08);
    return;
  }
  if (cp === 13) {
    // 訓練塔：多層水泥塔、外掛梯
    ctx.fillStyle = '#6a6660';
    ctx.fillRect(px + c * 0.18, py + c * 0.18, c * 0.64, c * 0.64);
    ctx.fillStyle = '#4a4742';
    ctx.fillRect(px + c * 0.28, py + c * 0.28, c * 0.44, c * 0.44);
    ctx.strokeStyle = '#c8c0a8';
    ctx.lineWidth = Math.max(1, c * 0.02);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(px + c * 0.84, py + c * (0.2 + i * 0.15));
      ctx.lineTo(px + c * 0.94, py + c * (0.2 + i * 0.15));
      ctx.stroke();
    }
    return;
  }
  if (cp === 14) {
    // 教室與宿舍：長條建物
    ctx.fillStyle = '#3f4a58';
    ctx.fillRect(px + c * 0.04, py + c * 0.15, c * 0.92, c * 0.7);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(px + c * 0.04, py + c * 0.15, c * 0.92, c * 0.08);
    ctx.fillStyle = 'rgba(180,200,230,.25)';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + c * (0.1 + i * 0.17), py + c * 0.4, c * 0.08, c * 0.1);
    return;
  }
  if (cp === 15) {
    // 操場：柏油、白線、消防栓
    ctx.fillStyle = '#34343a';
    ctx.fillRect(px, py, c + 0.6, c + 0.6);
    ctx.strokeStyle = 'rgba(235,235,230,.35)';
    ctx.lineWidth = Math.max(1, c * 0.02);
    ctx.strokeRect(px + c * 0.08, py + c * 0.08, c * 0.84, c * 0.84);
    ctx.beginPath();
    ctx.moveTo(px + c * 0.5, py + c * 0.08);
    ctx.lineTo(px + c * 0.5, py + c * 0.92);
    ctx.stroke();
    if (hsh(k, 4) > 0.5) {
      ctx.fillStyle = '#c8332c';
      ctx.beginPath();
      ctx.arc(px + c * 0.15, py + c * 0.15, c * 0.05, 0, TAU);
      ctx.fill();
    }
    return;
  }
  if (cp === 18) {
    // 警察局訓練中心主大樓／室內靶場：深警藍屋頂與白色警徽標記
    ctx.fillStyle = '#2a303a';
    ctx.fillRect(px, py, c + 0.6, c + 0.6);
    ctx.fillStyle = '#243b61';
    ctx.fillRect(px + c * 0.08, py + c * 0.1, c * 0.84, c * 0.8);
    ctx.fillStyle = '#335080';
    ctx.fillRect(px + c * 0.12, py + c * 0.14, c * 0.76, c * 0.14);
    ctx.strokeStyle = 'rgba(191,219,254,.45)';
    ctx.lineWidth = Math.max(1, c * 0.02);
    ctx.strokeRect(px + c * 0.08, py + c * 0.1, c * 0.84, c * 0.8);
    ctx.fillStyle = 'rgba(224,242,254,.8)';
    ctx.font = '700 ' + Math.max(9, c * 0.24) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('警', px + c * 0.5, py + c * 0.55);
    return;
  }
  if (cp === 19) {
    // 警察戰術模擬屋（CQB）與警車演訓區
    ctx.fillStyle = '#2f333b';
    ctx.fillRect(px, py, c + 0.6, c + 0.6);
    // 左半部 CQB 模擬屋（迷宮隔間頂視）
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(px + c * 0.08, py + c * 0.1, c * 0.44, c * 0.78);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = Math.max(1, c * 0.025);
    ctx.beginPath();
    ctx.moveTo(px + c * 0.08, py + c * 0.48);
    ctx.lineTo(px + c * 0.42, py + c * 0.48);
    ctx.moveTo(px + c * 0.3, py + c * 0.1);
    ctx.lineTo(px + c * 0.3, py + c * 0.7);
    ctx.stroke();
    // 右半部警車停放區（黑白雙色巡邏車＋藍紅警示燈）
    ctx.strokeStyle = 'rgba(191,219,254,.3)';
    ctx.lineWidth = 1;
    for (let j = 0; j < 2; j++) {
      const cx0 = px + c * 0.6,
        cy0 = py + c * (0.15 + j * 0.42),
        cw0 = c * 0.3,
        ch0 = c * 0.28;
      ctx.strokeRect(cx0 - c * 0.03, cy0 - c * 0.03, cw0 + c * 0.06, ch0 + c * 0.06);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(cx0, cy0, cw0, ch0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx0 + cw0 * 0.22, cy0, cw0 * 0.56, ch0);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(cx0 + cw0 * 0.38, cy0 + ch0 * 0.2, cw0 * 0.12, ch0 * 0.6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx0 + cw0 * 0.5, cy0 + ch0 * 0.2, cw0 * 0.12, ch0 * 0.6);
    }
  }
}
// 地圖現場模式：學員在操場跑步與操演水帶、訓練塔偶爾冒煙、緊鄰警訓中心演練
function schoolLive(c) {
  if (!SCHOOL || c < 34) return;
  const T = S.t,
    yard = SCHOOL.cells.filter((q) => CROP[K(q[0], q[1])] === 15);
  const r = Math.max(2.5, c * 0.05);
  if (yard.length) {
    const xs = yard.map((q) => q[0]),
      ys = yard.map((q) => q[1]),
      x0 = Math.min(...xs) * c + c * 0.15,
      y0 = Math.min(...ys) * c + c * 0.15,
      x1 = (Math.max(...xs) + 1) * c - c * 0.15,
      y1 = (Math.max(...ys) + 1) * c - c * 0.15;
    const per = 2 * (x1 - x0 + (y1 - y0));
    for (let i = 0; i < 10; i++) {
      let d = (((T * c * 0.25 + (i * per) / 10) % per) + per) % per,
        x,
        y;
      if (d < x1 - x0) {
        x = x0 + d;
        y = y0;
      } else if ((d -= x1 - x0) < y1 - y0) {
        x = x1;
        y = y0 + d;
      } else if ((d -= y1 - y0) < x1 - x0) {
        x = x1 - d;
        y = y1;
      } else {
        d -= x1 - x0;
        x = x0;
        y = y1 - d;
      }
      ctx.fillStyle = '#1e2c52';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f3c43b';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, 0, TAU);
      ctx.fill();
    }
    // 水帶操演：一組三人拉線射水
    const q = yard[Math.min(1, yard.length - 1)],
      hx = q[0] * c + c * 0.2,
      hy = q[1] * c + c * 0.6,
      ph = (T * 0.4) % 1;
    ctx.strokeStyle = 'rgba(125,179,232,.85)';
    ctx.lineWidth = Math.max(1.5, c * 0.03);
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + c * 0.5 * Math.min(1, ph * 2), hy);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#f3c43b';
      ctx.beginPath();
      ctx.arc(hx + c * (0.15 + i * 0.15) * Math.min(1, ph * 2), hy - c * 0.06, r * 0.8, 0, TAU);
      ctx.fill();
    }
    if (ph > 0.5) {
      ctx.fillStyle = 'rgba(200,225,250,.5)';
      for (let i = 0; i < 6; i++) {
        const p2 = (T * 2 + i / 6) % 1;
        ctx.beginPath();
        ctx.arc(hx + c * 0.55 + p2 * c * 0.35, hy - p2 * c * 0.2, r * (0.5 + p2), 0, TAU);
        ctx.fill();
      }
    }
  }
  const tw = SCHOOL.cells.find((q) => CROP[K(q[0], q[1])] === 13);
  if (tw && Math.sin(T * 0.3) > 0.3) {
    for (let i = 0; i < 4; i++) {
      const p2 = (T * 0.5 + i / 4) % 1;
      ctx.fillStyle = 'rgba(150,150,155,' + (0.4 * (1 - p2)).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(tw[0] * c + c * 0.5 + p2 * c * 0.3, tw[1] * c + c * 0.3 - p2 * c * 0.6, c * (0.08 + p2 * 0.15), 0, TAU);
      ctx.fill();
    }
  }
  // 緊鄰警察局訓練中心：特勤隊 CQB 隊形推進演練
  if (POL_TC) {
    const cq = POL_TC.cells.find((q) => CROP[K(q[0], q[1])] === 19);
    if (cq) {
      const ph = (T * 0.35) % 1;
      for (let i = 0; i < 4; i++) {
        const ox = cq[0] * c + c * (0.14 + 0.07 * i + ph * 0.14),
          oy = cq[1] * c + c * (0.25 + (i % 2) * 0.14);
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(ox, oy, r * 0.78, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#bfdbfe';
        ctx.beginPath();
        ctx.arc(ox, oy, r * 0.35, 0, TAU);
        ctx.fill();
      }
    }
  }
}
