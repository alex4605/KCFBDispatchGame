// 救護差分診斷：主訴 → 病況標籤、差分禁忌、現場初判誤讀與 TP（EMT-P）複閱
// - 由 ems-proto.js 的 emsCaseTags／emsAppliedOrders／emsEvaluateCase 呼叫；全部零 rng()（誤讀依案號雜湊固定）
// - 新增差分：MED（med-extra.js、med-medical.js）加 dx，這裡補標籤、禁忌與誤讀，立繪在 portraits-ems-dx.js
'use strict';

/** MED 印象診斷 → 病況標籤（OHCA 另依心律／ROSC 狀態加標籤） */
const EMS_MED_TAGS = {
  低血糖症: ['hypogly', 'altered'],
  腸胃炎併脫水: ['gi'],
  發熱待查: ['fever'],
  小兒發熱待查: ['fever'],
  氣喘急性發作: ['asthma'],
  食物過敏: ['allergy'],
  疑似闌尾炎: ['gi', 'pain'],
  疑似輸尿管結石: ['pain'],
  衰弱與脫水: ['gi'],
  酒精中毒: ['alcohol', 'altered'],
  單純外傷: ['minorTrauma'],
  疑似急性心肌梗塞: ['acs'],
  疑似急性冠心症: ['acs'],
  疑似急性腦中風: ['stroke'],
  // STEMI 差分：下壁合併右心室梗塞禁 NTG；左主幹病變（aVR）暫緩 P2Y12（可能緊急繞道手術）；主動脈剝離偽裝成 ACS，禁抗血小板與溶栓
  急性前壁心肌梗塞: ['acs', 'pulmEdema'],
  急性側壁心肌梗塞: ['acs'],
  急性下壁心肌梗塞: ['acs', 'brady'],
  急性下壁合併右心室梗塞: ['acs', 'brady', 'shock', 'rvInf'],
  '疑似左主幹病變（aVR ST 上升）': ['acs', 'shock', 'lmca'],
  急性後壁心肌梗塞: ['acs'],
  疑似主動脈剝離: ['acs', 'pain', 'aortic'],
  // 中風差分：後循環中風 FAST 陰性，靠 BE-FAST；腦幹、小腦中風易惡化
  '疑似急性腦中風（大血管阻塞）': ['stroke'],
  '疑似腦幹（中腦）中風': ['stroke', 'altered'],
  疑似枕葉中風: ['stroke'],
  疑似小腦中風: ['stroke', 'gi'],
  // 不緊急主訴
  門診檢驗異常待追蹤: [],
  非緊急就醫交通需求: [],
  非特異性不適: [],
  上呼吸道感染: ['fever'],
  鼻胃管滑脫: [],
  牙痛: ['pain'],
  手指小撕裂傷: ['minorTrauma'],
  慢性處方用罄: [],
  便秘腹脹: ['gi'],
  成人輕度發燒: ['fever'],
  焦慮失眠: [],
  局部蚊蟲叮咬反應: ['allergy'],
  '小兒發熱（活動力佳）': ['fever'],
  '妊娠宮縮（已服安胎藥）': ['ob'],
  '眩暈待查（周邊或中樞）': ['gi'],
  '首次癲癇發作（已停止）': ['seizure'],
  非典型胸悶: [],
  頭痛待查: ['pain'],
  小兒急性腸胃炎: ['gi'],
  跌倒後腰背挫傷: ['minorTrauma', 'pain'],
  '高血糖（無急性併發症）': [],
  眼部異物: ['minorTrauma'],
  '陣發性心悸（已緩解）': [],
  導尿管阻塞併尿滯留: ['pain'],
  疑似蜂窩性組織炎: ['fever'],
  // 創傷差分
  張力性氣胸: ['traumaMajor', 'chest', 'chestShock', 'shock'],
  骨盆骨折併出血性休克: ['traumaMajor', 'fracture', 'fractureMajor', 'hemorrhage', 'shock'],
  疑似脾臟破裂腹內出血: ['traumaMajor', 'hemorrhage', 'shock'],
  疑似硬腦膜外血腫: ['traumaMajor', 'altered', 'rsi'],
  疑似硬腦膜下出血: ['altered'],
  '疑似頸椎脊髓損傷（神經性休克）': ['traumaMajor', 'fracture', 'shock'],
  連枷胸: ['traumaMajor', 'chest', 'pain'],
  '頭部撞擊（服用抗凝血劑）': ['minorTrauma'],
  疑似手腕骨折: ['fracture', 'pain'],
  疑似肩關節脫臼: ['pain'],
  // 小兒差分
  '哮吼（中重度）': ['airway', 'croup'],
  疑似急性會厭炎: ['airway', 'fever'],
  細支氣管炎併呼吸窘迫: ['pneumonia'],
  疑似腸套疊: ['gi', 'pain'],
  小兒脫水併休克前期: ['gi', 'shock'],
  疑似小兒糖尿病酮酸血症: ['altered', 'gi'],
  疑似吞入鈕扣電池: [],
  '疑似兒虐（非意外傷害）': ['minorTrauma', 'nat'],
  '熱性痙攣（單純型，已停止）': ['fever', 'seizure'],
  '嬰兒短暫不明事件（BRUE）': [],
  // 內科差分（med-medical.js）：心律不整依處置策略分類，禁忌見 EMS_ORDER_CI
  'Wellens 症候群（左前降支嚴重狹窄）': ['acs', 'wellens'],
  完全房室傳導阻滯: ['brady', 'shock', 'avbHigh'],
  交界性心律併高血鉀: ['brady', 'hyperk'],
  '陣發性上心室頻脈（AVNRT／AVRT）': ['svt'],
  心房顫動合併快速心室反應: ['arrhythmia', 'afib'],
  '心房撲動（2:1 傳導）': ['arrhythmia', 'svt'],
  '新發心房顫動（心跳速率尚可）': ['afib'],
  '寬 QRS 心搏過速（穩定）': ['svt', 'wct'],
  '寬 QRS 心搏過速（不穩定）': ['arrhythmia', 'wct', 'shock'],
  預激症候群合併心房顫動: ['arrhythmia', 'wct', 'preex'],
  心律調節器失效: ['brady', 'shock', 'avbHigh'],
  '過敏性休克（食物誘發）': ['anaphylaxis', 'shock'],
  急性全身性蕁麻疹: ['allergy'],
  'ACEI 相關血管性水腫': ['airway', 'bradykinin'],
  藥物引起之錐體外症候群: ['eps'],
  苯二氮平類藥物過量: ['altered', 'bzd'],
  降血糖藥過量併低血糖: ['hypogly', 'altered'],
  鈣離子阻斷劑過量: ['brady', 'shock', 'ccbOd'],
  乙型阻斷劑過量: ['brady', 'shock', 'bbOd'],
  疑似急性膽囊炎: ['gi', 'pain', 'fever'],
  '右下腹痛待查（闌尾炎／子宮外孕）': ['gi', 'pain'],
  急性尿滯留: ['pain'],
  疑似深部靜脈栓塞: ['pain'],
  疑似肺栓塞: ['shock', 'pe'],
  尿毒症併意識改變: ['hyperk', 'brady', 'altered'],
  急性肺水腫: ['pulmEdema'],
  癲癇重積待評估: ['seizure', 'rsi'],
  上消化道出血併休克前期: ['medBleed', 'shock', 'gi'],
  過敏性休克: ['anaphylaxis', 'shock'],
  急性精神症狀: ['agitation'],
  精神狀態改變: ['agitation'],
  足月待產: ['ob'],
  到院前分娩: ['ob'],
  疑似一氧化碳中毒: ['toxInhal'],
  頭部外傷: ['minorTrauma'],
  四肢外傷: ['minorTrauma'],
  疑似氣胸: ['chest'],
  頸椎揮鞭損傷: ['minorTrauma', 'pain'],
  單純擦挫傷: ['minorTrauma'],
  輕微擦挫傷: ['minorTrauma'],
  蜂螫併過敏反應: ['anaphylaxis'],
  藥物過敏反應: ['anaphylaxis'],
  疑似硫化氫中毒: ['toxInhal', 'altered', 'rsi'],
  血管迷走性暈厥: ['syncope'],
  姿勢性低血壓: ['syncope'],
  暈厥待查: ['syncope'],
  疑似敗血症: ['sepsis', 'fever', 'altered'],
  疑似吸入性肺炎: ['pneumonia'],
  跌倒併橫紋肌溶解待排除: ['minorTrauma', 'pain'],
  意識改變待查: ['altered'],
  四肢擦挫傷併踝扭傷: ['minorTrauma', 'pain'],
  踝關節扭傷: ['minorTrauma', 'pain'],
  疑似股骨骨折: ['fracture', 'fractureMajor', 'pain'],
  疑似髖部骨折: ['fracture', 'pain'],
  完全性呼吸道異物梗塞: ['airway'],
  熱痙攣: ['heat'],
  疑似熱衰竭: ['heat', 'altered'],
  疑似子宮外孕破裂: ['medBleed', 'shock', 'ob'],
  過度換氣症候群: ['hypervent'],
  自傷後傷口處置: ['minorTrauma'],
  輕度失溫: ['hypotherm'],
  疑似鴉片類藥物過量: ['opioid', 'altered'],
  動物咬傷: ['minorTrauma'],
  二度燙傷: ['burn', 'pain'],
  電擊傷: ['burn', 'arrhythmia'],
  酒精中毒併輕微外傷: ['alcohol', 'agitation', 'minorTrauma'],
  多重創傷: ['traumaMajor', 'fracture', 'fractureMajor', 'hemorrhage', 'rsi'],
  胸部鈍挫傷併休克前期: ['traumaMajor', 'chest', 'chestShock', 'hemorrhage', 'shock'],
  壓砸傷併出血性休克: ['traumaMajor', 'crush', 'hemorrhage', 'shock', 'hyperk'],
};

/**
 * 差分診斷禁忌：病況標籤 → 不可給的醫囑。現場依「判讀結果」（emsDxRead）決定避不避開：
 * 判讀漏掉禁忌就照一般流程給藥（結案時有機會釀成嚴重處置失誤）；判讀多出禁忌則白白暫緩該藥
 * @type {Record<string, { ids: string[], why: string, sev: number }>}
 */
const EMS_ORDER_CI = {
  rvInf: { ids: ['ntg_sl'], why: '右心室梗塞依賴前負荷，NTG 會造成嚴重低血壓', sev: 4 },
  lmca: { ids: ['prasugrel'], why: '左主幹病變可能需緊急繞道手術，暫緩 P2Y12 負荷', sev: 3 },
  aortic: {
    ids: ['aspirin_po', 'prasugrel', 'alteplase'],
    why: '主動脈剝離偽裝成心肌梗塞，抗血小板會加劇出血',
    sev: 4,
  },
  pe: { ids: ['ntg_sl'], why: '肺栓塞右心衰竭依賴前負荷，NTG 會造成低血壓', sev: 3 },
  avbHigh: { ids: ['atropine_iv'], why: '結下高度房室阻滯或節律器失效，atropine 多無效、延誤經皮節律', sev: 2 },
  afib: { ids: ['adenosine_iv'], why: '心房顫動為不規則心律，adenosine 無效且延誤心跳控制', sev: 2 },
  preex: {
    ids: ['adenosine_iv'],
    why: '預激症候群合併心房顫動，阻斷房室結會讓旁路加速傳導、惡化成心室顫動',
    sev: 4,
  },
  bradykinin: { ids: ['epi_im'], why: 'ACEI 引起之緩激肽型血管性水腫對腎上腺素反應差，應優先確保呼吸道', sev: 2 },
  eps: { ids: ['haloperidol', 'metoclopramide'], why: '錐體外症候群再給多巴胺阻斷劑會加重肌張力不全', sev: 3 },
};

/**
 * 現場初判可能的誤讀：[誤讀成的差分, 機率, 複閱需要的醫囑節點]。
 * TP（EMT-P）到場且核定對應判讀（或能力值 ≥ 75）即複閱更正；否則沿用 EMT 初判
 * @type {Record<string, [string, number, string[]]>}
 */
const EMS_DX_MISREAD = {
  stemiRv: ['stemiInf', 0.6, ['stemi_read']], // 沒加做 V4R
  stemiAvr: ['nstemi', 0.55, ['stemi_read']], // 廣泛 ST↓ 當成一般缺血，漏看 aVR
  stemiPost: ['nstemi', 0.5, ['stemi_read']], // V1–V3 ST↓ 當成前壁缺血，沒加做 V7–V9
  stemiInf: ['stemiRv', 0.15, ['stemi_read']],
  stemiAnt: ['stemiLat', 0.2, ['stemi_read']],
  stemiLat: ['stemiAnt', 0.2, ['stemi_read']],
  ad: ['nstemi', 0.5, ['rush_pocus', 'blue_pocus', 'efast']], // 沒量兩臂血壓、沒做超音波
  arWellens: ['tNonsp', 0.5, ['stemi_read']], // 胸痛已緩解，T 波倒置當成非特異變化
  arAvb3: ['brSinus', 0.35, ['basic_diag']], // P 波沒對齊看，當成竇性心搏過緩
  arAfRvr: ['arSvt', 0.3, ['basic_diag']], // 速率快時不規則不明顯，當成 SVT
  arAfl: ['arSvt', 0.3, ['basic_diag']],
  arWctStable: ['svtAb', 0.3, ['basic_diag']], // 當成 SVT 合併差異傳導
  arWctIrr: ['svtAb', 0.45, ['basic_diag']],
  alAna: ['alUrt', 0.25, ['basic_diag']], // 只看到疹子，漏評低血壓
  alAngio: ['alAna', 0.5, ['basic_diag']], // 嘴唇腫當成過敏
  txEps: ['szRead', 0.4, ['basic_diag']], // 眼球上吊當成癲癇
  txBzd: ['opRead', 0.4, ['basic_diag']], // 當成鴉片類過量
  vPe: ['nstemi', 0.4, ['stemi_read', 'rush_pocus', 'blue_pocus']], // 右心勞損當成缺血
};
/** 誤讀成的差分代碼 → 該判讀會帶出的病況標籤（不在 MED 中的「非 ST 上升急性冠心症」等） */
const EMS_DX_READ_TAGS = {
  stemiInf: ['acs', 'brady'],
  stemiRv: ['acs', 'brady', 'shock', 'rvInf'],
  stemiAnt: ['acs', 'pulmEdema'],
  stemiLat: ['acs'],
  nstemi: ['acs'],
  tNonsp: [],
  brSinus: ['brady'],
  arSvt: ['svt'],
  svtAb: ['svt'],
  alUrt: ['allergy'],
  alAna: ['anaphylaxis', 'shock'],
  szRead: ['seizure', 'agitation'],
  opRead: ['opioid', 'altered'],
};
/** 誤讀時顯示的中文判讀名稱 */
const EMS_DX_READ_N = {
  stemiInf: '急性下壁心肌梗塞',
  stemiRv: '急性下壁合併右心室梗塞',
  stemiAnt: '急性前壁心肌梗塞',
  stemiLat: '急性側壁心肌梗塞',
  nstemi: '非 ST 上升急性冠心症',
  tNonsp: '胸痛已緩解（T 波非特異變化）',
  brSinus: '竇性心搏過緩',
  arSvt: '陣發性上心室頻脈',
  svtAb: '上心室頻脈合併差異傳導',
  alUrt: '急性全身性蕁麻疹',
  alAna: '過敏性休克',
  szRead: '癲癇發作',
  opRead: '鴉片類藥物過量',
};

/** 誤讀時的現場發現描述 */
const EMS_DX_READ_F = {
  stemiInf: '12 導程 II、III、aVF ST 段上升（未加做右側導程）',
  stemiRv: '12 導程 II、III、aVF ST 段上升，疑似右心室受影響',
  stemiAnt: '12 導程 V1–V4 ST 段上升',
  stemiLat: '12 導程 I、aVL、V5–V6 ST 段上升',
  nstemi: '12 導程多導程 ST 段下降，未見明確 ST 上升',
  tNonsp: '胸痛已緩解，12 導程 T 波變化不具特異性',
  brSinus: '心搏過緩，判讀為竇性',
  arSvt: '規則窄 QRS 心搏過速',
  svtAb: '寬 QRS 心搏過速，判讀為上心室頻脈合併差異傳導',
  alUrt: '全身蕁麻疹',
  alAna: '嘴唇舌頭腫脹，判讀為過敏反應',
  szRead: '眼球上吊、頸部扭轉，判讀為癲癇發作',
  opRead: '嗜睡、呼吸偏慢，判讀為鴉片類過量',
};
/**
 * 目前對外顯示的主懷疑與發現（TP 複閱前沿用初判）
 * @param {Incident} inc @returns {{ imp: string, f: string, mis: boolean }}
 */
function emsShownDx(inc) {
  const M = inc && inc.pm && inc.pm.cc !== undefined ? MED[inc.pm.cc] : null;
  if (!M) return { imp: '', f: '', mis: false };
  const rd = M.dx ? emsDxRead(inc) : null;
  if (rd && rd.read !== rd.dx)
    return { imp: (EMS_DX_READ_N[rd.read] || M.imp) + '（初判）', f: EMS_DX_READ_F[rd.read] || M.f, mis: true };
  return { imp: M.imp, f: M.f, mis: false };
}

/** 到場救護車小兒救命術持證比例（PHPLS、PALS 取高者，0～1） */
function emsPedsCov(units) {
  if (typeof certCaseF !== 'function') return 0;
  return Math.max(certCaseF('phpls', units, true), certCaseF('pals', units, true)) * 4 - 4;
}

/** 案件固定的 0～1 雜湊（不耗用 rng，存讀檔一致） */
function emsIdHash(id, salt) {
  let h = (Math.imul((id | 0) + 1, 2654435761) ^ Math.imul(salt | 0, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return (h % 10000) / 10000;
}

/**
 * 現場判讀：{ dx 真實差分, read 目前採用的判讀, mis 初判是否誤讀, rev 是否已由 TP 複閱 }（零 rng() 呼叫）
 * @param {Incident} inc @param {Unit[]} [unitsOpt]
 */
function emsDxRead(inc, unitsOpt) {
  const M = inc && inc.pm && inc.pm.cc !== undefined && typeof MED !== 'undefined' ? MED[inc.pm.cc] : null;
  const dx = (M && M.dx) || '';
  const mr = EMS_DX_MISREAD[dx];
  if (!mr) return { dx, read: dx, mis: false, rev: false, need: [] };
  const mis = emsIdHash(inc.id, 7) < mr[1];
  const units = Array.isArray(unitsOpt) ? unitsOpt : typeof onScene === 'function' ? onScene(inc) : [];
  const unl = emsProtoEnsure().unlocked;
  const rev = emsCaseHasParamedic(units) && (emsSkillEnsure().skill >= 75 || mr[2].some((id) => unl[id]));
  return { dx, read: mis && !rev ? mr[0] : dx, mis, rev: mis && rev, need: mr[2] };
}

/**
 * 本案禁忌醫囑（零 rng() 呼叫）：real 真的有此禁忌、seen 判讀有看出（或誤讀出）此禁忌
 * @param {Set<string>} tags 真實標籤 @param {Set<string>} readTags 判讀標籤
 */
function emsCaseCi(tags, readTags) {
  /** @type {Record<string, { why: string, sev: number, real: boolean, seen: boolean }>} */
  const ban = {};
  for (const t in EMS_ORDER_CI) {
    const real = tags.has(t),
      seen = readTags.has(t);
    if (!real && !seen) continue;
    const c = EMS_ORDER_CI[t];
    for (const id of c.ids) {
      const b = ban[id];
      ban[id] = b
        ? { why: real ? c.why : b.why, sev: Math.max(b.sev, c.sev), real: b.real || real, seen: b.seen || seen }
        : { why: c.why, sev: c.sev, real, seen };
    }
  }
  return ban;
}
