// 全 EMS 救護案類專屬臨床 SVG 立繪與分流護理師立繪卡
'use strict';

// 依救護案類與主訴（MED[cc]）歸類為 10 種專屬臨床視覺立繪原型
function emsPortraitCat(inc) {
  if (!inc) return 'metabolic';
  const k = inc.k || '';
  const M = inc.pm && inc.pm.cc !== undefined && typeof MED !== 'undefined' ? MED[inc.pm.cc] : null;
  const txt = ((M && M.n + ' ' + M.f + ' ' + M.imp) || '') + ' ' + (inc.nm || '');

  // 差分代碼優先：心肌梗塞的「梗塞」不可被當成呼吸道異物梗塞
  if (M && M.dx)
    return /^stroke/.test(M.dx) ? 'stroke' : /^tr/.test(M.dx) ? 'trauma' : /^p/.test(M.dx) ? 'peds' : 'cardiac';
  if (M && M.nu && M.lv === 0) return 'minor';
  if (k === 'gyn') return 'gyn';
  if (k === 'burn' || k === 'electro') return 'burn';
  if (
    k === 'co' ||
    k === 'overdose' ||
    k === 'drunk' ||
    k === 'dogbite' ||
    /一氧化碳|硫化氫|中毒|過量|蜂螫|過敏|咬傷|酒/.test(txt)
  )
    return 'toxic';
  if (k === 'choke' || k === 'hypervent' || /異物梗塞|喘|氣喘|肺炎|氣胸|呼吸|換氣|痰/.test(txt)) return 'resp';
  if (k === 'watch' || k === 'polesc' || k === 'polfake' || k === 'polsta') return 'special';
  if (k === 'suicall' || k === 'selfharm' || k === 'psych' || k === 'crisis') return 'psych';
  if (
    k === 'majortrauma' ||
    k === 'moto' ||
    k === 'homefall' ||
    k === 'sport' ||
    k === 'polrtc' ||
    k === 'polinj' ||
    /骨折|創傷|撕裂|擦挫|跌倒|外傷|車禍|出血|扭傷|揮鞭/.test(txt)
  )
    return 'trauma';
  if (/中風|無力|口齒|歪斜|癲癇|抽搐|意識改變/.test(txt)) return 'stroke';
  if (/胸痛|胸悶|冠心|心肌|心悸|剝離|心電圖|低血壓|暈厥/.test(txt)) return 'cardiac';
  if (k === 'kidfever' || k === 'heat' || k === 'faint' || k === 'clinic' || k === 'ltc') return 'metabolic';
  return 'metabolic';
}

// 12 導程縮圖：3×4 導程格，ST 上升標紅、對側下降標藍（STEMI 差分）
const EMS_LEADS = [
  ['I', 'aVR', 'V1', 'V4'],
  ['II', 'aVL', 'V2', 'V5'],
  ['III', 'aVF', 'V3', 'V6'],
];
/** @param {string[]} up @param {string[]} dn */
function emsLeadGridSVG(up, dn) {
  let h = '';
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      const L = EMS_LEADS[r][c];
      const x = 6 + c * 21.5;
      const y = 21 + r * 14.5;
      const st = up.includes(L) ? 'up' : dn.includes(L) ? 'dn' : '';
      const col = st === 'up' ? '#f87171' : st === 'dn' ? '#60a5fa' : 'rgba(148,163,184,.55)';
      const yb = y + 9;
      // 基線 → QRS → ST 段（上升／下降／平）→ T 波
      const sy = st === 'up' ? yb - 3.2 : st === 'dn' ? yb + 2.4 : yb;
      h +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="20" height="13" rx="1.2" fill="' +
        (st === 'up' ? 'rgba(248,113,113,.14)' : st === 'dn' ? 'rgba(96,165,250,.12)' : 'rgba(15,23,42,.5)') +
        '"/>' +
        '<text x="' +
        (x + 1.2) +
        '" y="' +
        (y + 4.6) +
        '" fill="' +
        col +
        '" font-size="3.8" font-family="monospace">' +
        L +
        '</text>' +
        '<path d="M' +
        (x + 1) +
        ' ' +
        yb +
        ' H' +
        (x + 6) +
        ' L' +
        (x + 7.5) +
        ' ' +
        (yb - 5.5) +
        ' L' +
        (x + 9) +
        ' ' +
        (yb + 2) +
        ' L' +
        (x + 10) +
        ' ' +
        sy +
        ' H' +
        (x + 13) +
        ' Q' +
        (x + 15) +
        ' ' +
        (sy - 2.5) +
        ' ' +
        (x + 17) +
        ' ' +
        yb +
        ' H' +
        (x + 19) +
        '" stroke="' +
        col +
        '" stroke-width="0.9" fill="none" stroke-linejoin="round"/>';
    }
  return h;
}

/** 腦部側視圖：標出病灶腦區（大腦中動脈、中腦、枕葉、小腦） @param {string} zone */
function emsBrainSVG(zone) {
  const Z = {
    lvo: '<path d="M40 30 C46 26 56 27 60 33 C56 38 47 40 41 37 Z" fill="rgba(248,113,113,.5)" stroke="#fca5a5" stroke-width="0.8"/>',
    mid: '<ellipse cx="52" cy="45" rx="4" ry="5" fill="rgba(248,113,113,.6)" stroke="#fca5a5" stroke-width="0.8"/>',
    occ: '<path d="M64 30 C69 33 70 40 66 44 C63 42 61 36 64 30 Z" fill="rgba(248,113,113,.55)" stroke="#fca5a5" stroke-width="0.8"/>',
    cbl: '<path d="M54 49 C58 46 66 47 67 52 C64 56 57 56 54 53 Z" fill="rgba(248,113,113,.6)" stroke="#fca5a5" stroke-width="0.8"/>',
  };
  return (
    // 大腦（面向左）、腦幹、小腦輪廓
    '<path d="M30 40 C27 30 35 21 47 21 C60 20 70 28 69 38 C69 44 66 47 62 47 L50 47 C44 48 35 47 30 40 Z" fill="rgba(192,132,252,.14)" stroke="#c084fc" stroke-width="1.2"/>' +
    '<path d="M50 44 L49 58 M54 44 L54 58" stroke="#c084fc" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M55 49 C59 46.5 66 47.5 67 52 C64 55.5 58 55.5 55 53" fill="rgba(192,132,252,.1)" stroke="#c084fc" stroke-width="0.9"/>' +
    (Z[zone] || '')
  );
}

/**
 * 人形俯視圖：標出致命部位（創傷）或小兒病灶（小兒加 Broselow 體重色帶）
 * @param {string} zone @param {boolean} [child]
 */
function emsBodySVG(zone, child) {
  // 小兒頭身比較大
  const hr = child ? 7.5 : 5.5;
  const Z = {
    head: '<circle cx="48" cy="' + (child ? 27 : 26) + '" r="' + (hr + 0.5) + '" fill="rgba(248,113,113,.55)"/>',
    neck: '<rect x="45" y="' + (child ? 34 : 31) + '" width="6" height="5" fill="rgba(248,113,113,.7)"/>',
    chestR: '<path d="M40 38 H48 V48 H40 Z" fill="rgba(248,113,113,.6)"/>',
    chestL: '<path d="M48 38 H56 V48 H48 Z" fill="rgba(248,113,113,.6)"/>',
    lungs: '<path d="M40 38 H56 V48 H40 Z" fill="rgba(56,189,248,.5)"/>',
    airway: '<rect x="46" y="' + (child ? 33 : 31) + '" width="4" height="8" fill="rgba(56,189,248,.75)"/>',
    abdL: '<circle cx="53" cy="50" r="3.5" fill="rgba(248,113,113,.6)"/>',
    abd: '<path d="M41 48 H55 V56 H41 Z" fill="rgba(251,191,36,.45)"/>',
    pelvis: '<path d="M40 55 H56 L53 60 H43 Z" fill="rgba(248,113,113,.6)"/>',
    wrist: '<circle cx="31" cy="57" r="2.6" fill="rgba(251,146,60,.75)"/>',
    shoulder: '<circle cx="38" cy="38" r="3" fill="rgba(251,146,60,.75)"/>',
    bruise:
      '<circle cx="42" cy="44" r="1.6" fill="#a78bfa"/><circle cx="54" cy="50" r="1.8" fill="#facc15"/><circle cx="37" cy="47" r="1.4" fill="#a78bfa"/><circle cx="57" cy="42" r="1.4" fill="#84cc16"/>',
  };
  const hy = child ? 27 : 26;
  const body =
    '<circle cx="48" cy="' +
    hy +
    '" r="' +
    hr +
    '" fill="rgba(148,163,184,.14)" stroke="#94a3b8" stroke-width="1.1"/>' +
    '<path d="M40 ' +
    (child ? 36 : 33) +
    ' H56 L57 58 H39 Z" fill="rgba(148,163,184,.12)" stroke="#94a3b8" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<path d="M40 37 L32 56 M56 37 L64 56 M43 58 L42 ' +
    (child ? 63 : 64) +
    ' M53 58 L54 ' +
    (child ? 63 : 64) +
    '" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>';
  // Broselow 體重色帶（小兒依身長換算體重給藥）
  const tape = child
    ? ['#ec4899', '#f43f5e', '#a855f7', '#eab308', '#f8fafc', '#3b82f6', '#f97316', '#22c55e']
        .map(
          (c, i) =>
            '<rect x="' +
            (72 + (i % 2) * 7) +
            '" y="' +
            (22 + Math.floor(i / 2) * 9) +
            '" width="6" height="8" rx="1" fill="' +
            c +
            '" opacity=".8"/>',
        )
        .join('')
    : '';
  return body + (Z[zone] || '') + tape;
}

/** 差分立繪：同一分類下依 dx 換成專屬導程分布／腦區圖（覆蓋 lbl、foot、art） */
const EMS_DX_ART = {
  stemiAnt: {
    lbl: 'ANT STEMI',
    foot: '前壁梗塞・V1–V4 ST↑',
    art: () => emsLeadGridSVG(['V1', 'V2', 'V3', 'V4'], ['III', 'aVF']),
  },
  stemiLat: {
    lbl: 'LAT STEMI',
    foot: '側壁梗塞・I aVL V5–V6',
    art: () => emsLeadGridSVG(['I', 'aVL', 'V5', 'V6'], ['III', 'aVF']),
  },
  stemiInf: {
    lbl: 'INF STEMI',
    foot: '下壁梗塞・II III aVF',
    art: () => emsLeadGridSVG(['II', 'III', 'aVF'], ['I', 'aVL']),
  },
  stemiRv: {
    lbl: 'INF+RV · V4R',
    foot: '右心室梗塞・禁 NTG',
    // 右側導程 V4R 取代 V4 顯示
    art: () => emsLeadGridSVG(['II', 'III', 'aVF', 'V4'], ['I', 'aVL']).replace('>V4<', '>V4R<'),
  },
  stemiAvr: {
    lbl: 'aVR ST↑ · LMCA',
    foot: '左主幹・廣泛 ST↓',
    art: () => emsLeadGridSVG(['aVR', 'V1'], ['I', 'II', 'III', 'aVF', 'aVL', 'V4', 'V5', 'V6']),
  },
  stemiPost: { lbl: 'POST · V7–V9', foot: '後壁梗塞・V1–V3 ST↓', art: () => emsLeadGridSVG([], ['V1', 'V2', 'V3']) },
  ad: {
    lbl: 'AORTIC DISSECT',
    foot: '主動脈剝離・禁抗血小板',
    art: () =>
      // 主動脈弓與降主動脈，內膜撕裂假腔
      '<path d="M34 58 V40 C34 26 60 24 62 38 V60" stroke="#f87171" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<path d="M34 58 V40 C34 26 60 24 62 38 V60" stroke="#180c0f" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M57 30 L61 36 L59 44 L63 52" stroke="#fde68a" stroke-width="1.2" fill="none"/>' +
      '<text x="20" y="30" fill="#fca5a5" font-size="5" font-family="monospace">R 178</text>' +
      '<text x="66" y="30" fill="#93c5fd" font-size="5" font-family="monospace">L 138</text>',
  },
  trTension: { lbl: 'TENSION PTX', foot: '張力性氣胸・針刺減壓', art: () => emsBodySVG('chestR') },
  trPelvis: { lbl: 'PELVIC FX', foot: '骨盆骨折・骨盆帶固定', art: () => emsBodySVG('pelvis') },
  trAbd: { lbl: 'SPLEEN · FAST+', foot: '脾臟破裂・腹內出血', art: () => emsBodySVG('abdL') },
  trEdh: { lbl: 'EDH · LUCID', foot: '硬腦膜外血腫・清醒期後惡化', art: () => emsBodySVG('head') },
  trSdh: { lbl: 'SDH · ANTICOAG', foot: '硬腦膜下出血・抗凝血', art: () => emsBodySVG('head') },
  trSpine: { lbl: 'C-SPINE · NEURO', foot: '脊髓損傷・神經性休克', art: () => emsBodySVG('neck') },
  trFlail: { lbl: 'FLAIL CHEST', foot: '連枷胸・矛盾呼吸', art: () => emsBodySVG('chestL') },
  trHeadMinor: { lbl: 'HEAD · ANTICOAG', foot: '頭部撞擊・延遲出血風險', art: () => emsBodySVG('head') },
  trWrist: { lbl: 'WRIST FX', foot: '手腕骨折・副木固定', art: () => emsBodySVG('wrist') },
  trShoulder: { lbl: 'SHOULDER DISLOC', foot: '肩關節脫臼・懸吊固定', art: () => emsBodySVG('shoulder') },
  pCroup: { lbl: 'PEDS · CROUP', foot: '哮吼・吸氣喘鳴', art: () => emsBodySVG('airway', true) },
  pEpi: { lbl: 'PEDS · EPIGLOTTIS', foot: '會厭炎・勿刺激勿壓舌', art: () => emsBodySVG('airway', true) },
  pBronch: { lbl: 'PEDS · RSV', foot: '細支氣管炎・呼吸窘迫', art: () => emsBodySVG('lungs', true) },
  pIntus: { lbl: 'PEDS · INTUSS', foot: '腸套疊・果醬樣血便', art: () => emsBodySVG('abd', true) },
  pDehyd: { lbl: 'PEDS · SHOCK', foot: '脫水休克・回填延長', art: () => emsBodySVG('abd', true) },
  pDka: { lbl: 'PEDS · DKA', foot: '酮酸血症・深大呼吸', art: () => emsBodySVG('lungs', true) },
  pBattery: { lbl: 'PEDS · BATTERY', foot: '吞入鈕扣電池・2 小時內', art: () => emsBodySVG('airway', true) },
  pNat: { lbl: 'PEDS · NAT', foot: '疑似兒虐・責任通報', art: () => emsBodySVG('bruise', true) },
  pFebSz: { lbl: 'PEDS · FEB SZ', foot: '熱性痙攣・已停止', art: () => emsBodySVG('head', true) },
  pBrue: { lbl: 'PEDS · BRUE', foot: '嬰兒短暫不明事件', art: () => emsBodySVG('lungs', true) },
  strokeLvo: { lbl: 'LVO · NIHSS 18', foot: '大血管阻塞・取栓中心', art: () => emsBrainSVG('lvo') },
  strokeMid: { lbl: 'MIDBRAIN · CN III', foot: '中腦中風・眼瞼下垂', art: () => emsBrainSVG('mid') },
  strokeOcc: { lbl: 'BE-FAST · EYES', foot: '枕葉中風・同側偏盲', art: () => emsBrainSVG('occ') },
  strokeCbl: { lbl: 'BE-FAST · BALANCE', foot: '小腦中風・FAST 陰性', art: () => emsBrainSVG('cbl') },
};

// 10 種臨床 SVG 圖示與色票設定
const EMS_PORTRAIT_META = {
  cardiac: {
    lbl: '12-LEAD · ACS',
    foot: '心血管急症・12 導程監測',
    col: '#f87171',
    titleCol: '#fca5a5',
    brd: 'rgba(248,113,113,.55)',
    bg: '#180c0f',
    art:
      '<path d="M48 25 C44.5 21 39 22.8 39.8 27.5 C40.6 31.8 48 37 48 37 C48 37 55.4 31.8 56.2 27.5 C57 22.8 51.5 21 48 25 Z" fill="rgba(248,113,113,.25)" stroke="#f87171" stroke-width="1.4"/>' +
      // ST 段上升波形（STEMI）
      '<path d="M8 52 L22 52 L26 48 L29 52 L32 34 L36 55 L40 43 L48 43 Q54 43 58 52 L70 52 L74 35 L78 55 L82 44 L88 44" stroke="#f87171" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>',
  },
  stroke: {
    lbl: 'CODE STROKE',
    foot: '神經急症・FAST 評估',
    col: '#c084fc',
    titleCol: '#d8b4fe',
    brd: 'rgba(192,132,252,.55)',
    bg: '#150e1f',
    art:
      // 腦部輪廓與左半球警示區
      '<path d="M36 46 C28 46 25 38 28 32 C26 25 34 20 42 23 C46 19 56 20 58 26 C66 26 69 34 65 40 C67 46 60 51 54 49 L48 55 L43 49 C40 50 38 48 36 46 Z" fill="rgba(192,132,252,.16)" stroke="#c084fc" stroke-width="1.4"/>' +
      '<circle cx="56" cy="34" r="5" fill="rgba(248,113,113,.45)" stroke="#fca5a5" stroke-width="1"/>' +
      '<rect x="14" y="57" width="68" height="11" rx="2" fill="rgba(192,132,252,.16)" stroke="rgba(192,132,252,.45)" stroke-width="0.8"/>' +
      '<text x="48" y="64.8" text-anchor="middle" fill="#e9d5ff" font-size="6.3" font-weight="700" font-family="monospace">F · A · S · T</text>',
  },
  resp: {
    lbl: 'AIRWAY · SpO₂',
    foot: '呼吸道與氧合處置',
    col: '#38bdf8',
    titleCol: '#7dd3fc',
    brd: 'rgba(56,189,248,.55)',
    bg: '#091520',
    art:
      // 氣管與雙肺輪廓
      '<path d="M48 21 V35 M48 31 L39 38 M48 31 L57 38" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M43 32 C34 32 27 42 28 53 C29 59 38 60 44 55 Z" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width="1.3"/>' +
      '<path d="M53 32 C62 32 69 42 68 53 C67 59 58 60 52 55 Z" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width="1.3"/>' +
      '<text x="77" y="30" text-anchor="middle" fill="#bae6fd" font-size="7" font-weight="700" font-family="monospace">O₂</text>',
  },
  trauma: {
    lbl: 'TRAUMA CARE',
    foot: '創傷止血與固定處置',
    col: '#fb923c',
    titleCol: '#fdba74',
    brd: 'rgba(251,146,60,.55)',
    bg: '#1c1209',
    art:
      // 急救十字與加壓敷料／固定帶
      '<circle cx="48" cy="43" r="18" fill="rgba(251,146,60,.14)" stroke="#fb923c" stroke-width="1.3"/>' +
      '<rect x="44" y="31" width="8" height="24" rx="1.5" fill="#fb923c"/>' +
      '<rect x="36" y="39" width="24" height="8" rx="1.5" fill="#fb923c"/>' +
      '<path d="M22 57 L34 49 M74 57 L62 49" stroke="#fed7aa" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="3 2"/>',
  },
  burn: {
    lbl: 'BURN · ELEC',
    foot: '燒燙傷／電擊傷處置',
    col: '#fbbf24',
    titleCol: '#fde68a',
    brd: 'rgba(251,191,36,.58)',
    bg: '#1b1408',
    art:
      '<path d="M48 22 C43 31 35 37 35 46 C35 54 41 59 48 59 C55 59 61 54 61 46 C61 38 54 32 48 22 Z" fill="rgba(251,191,36,.22)" stroke="#fbbf24" stroke-width="1.4"/>' +
      '<path d="M49 33 L43 44 H48 L45.5 54 L54 42 H49 Z" fill="#fde68a"/>' +
      '<circle cx="24" cy="42" r="2.2" fill="#38bdf8"/><circle cx="72" cy="42" r="2.2" fill="#38bdf8"/><circle cx="24" cy="50" r="1.7" fill="#7dd3fc"/><circle cx="72" cy="50" r="1.7" fill="#7dd3fc"/>',
  },
  metabolic: {
    lbl: 'EMS MEDICAL',
    foot: '內科急症・生命徵象監測',
    col: '#5dcaa5',
    titleCol: '#86efac',
    brd: 'rgba(93,202,165,.55)',
    bg: '#091815',
    art:
      // 聽診器／體溫與穩健竇性心電圖
      '<circle cx="31" cy="36" r="10" fill="rgba(93,202,165,.18)" stroke="#5dcaa5" stroke-width="1.4"/>' +
      '<path d="M31 31 V41 M26 36 H36" stroke="#a7f3d0" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M46 39 L55 39 L58 29 L62 47 L66 39 L74 39 L78 34 L82 39 L88 39" stroke="#5dcaa5" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<rect x="14" y="54" width="68" height="7" rx="2" fill="rgba(93,202,165,.14)"/>',
  },
  toxic: {
    lbl: 'TOXIC · CO',
    foot: '中毒／過敏／暴露處置',
    col: '#e879f9',
    titleCol: '#f0abfc',
    brd: 'rgba(232,121,249,.55)',
    bg: '#190d1d',
    art:
      '<polygon points="48,22 68,56 28,56" fill="rgba(232,121,249,.16)" stroke="#e879f9" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M48 34 V45" stroke="#f5d0fe" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="48" cy="51" r="1.8" fill="#f5d0fe"/>',
  },
  gyn: {
    lbl: 'OB-GYN · CARE',
    foot: '婦科急症・平躺保暖後送',
    col: '#f472b6',
    titleCol: '#fbcfe8',
    brd: 'rgba(244,114,182,.55)',
    bg: '#1d0f18',
    art:
      '<circle cx="48" cy="36" r="12" fill="rgba(244,114,182,.18)" stroke="#f472b6" stroke-width="1.6"/>' +
      '<path d="M48 48 V61 M42 55 H54" stroke="#fbcfe8" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M48 31 V41 M43 36 H53" stroke="#f9a8d4" stroke-width="1.8" stroke-linecap="round"/>',
  },
  psych: {
    lbl: 'CRISIS · SAFE',
    foot: '情緒危機・安撫協同處置',
    col: '#a78bfa',
    titleCol: '#c4b5fd',
    brd: 'rgba(167,139,250,.55)',
    bg: '#131020',
    art:
      '<path d="M48 22 L65 29 V43 C65 53 57 59 48 63 C39 59 31 53 31 43 V29 Z" fill="rgba(167,139,250,.18)" stroke="#a78bfa" stroke-width="1.4"/>' +
      '<path d="M48 35 C45.5 32.5 42 34 42.5 37.5 C43 40.5 48 44 48 44 C48 44 53 40.5 53.5 37.5 C54 34 50.5 32.5 48 35 Z" fill="#c4b5fd"/>',
  },
  minor: {
    lbl: 'TTAS 4–5',
    foot: '非緊急・可衛教自行就醫',
    col: '#94a3b8',
    titleCol: '#cbd5e1',
    brd: 'rgba(148,163,184,.5)',
    bg: '#10151c',
    art:
      // 檢傷板與平穩心電圖
      '<rect x="30" y="22" width="36" height="40" rx="3" fill="rgba(148,163,184,.12)" stroke="#94a3b8" stroke-width="1.3"/>' +
      '<rect x="40" y="19" width="16" height="6" rx="1.5" fill="#475569"/>' +
      '<path d="M36 33 H60 M36 40 H56 M36 47 H58" stroke="#cbd5e1" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M34 55 H44 L46 51 L48 58 L50 55 H62" stroke="#5dcaa5" stroke-width="1.3" fill="none" stroke-linejoin="round"/>',
  },
  peds: {
    lbl: 'PEDS · PALS',
    foot: '小兒急症・體重換算給藥',
    col: '#facc15',
    titleCol: '#fde68a',
    brd: 'rgba(250,204,21,.55)',
    bg: '#1a170a',
    art: emsBodySVG('', true),
  },
  special: {
    lbl: 'SOS · ESCORT',
    foot: '特勤轉報／穿戴定位救護',
    col: '#7db3e8',
    titleCol: '#bfdbfe',
    brd: 'rgba(125,179,232,.55)',
    bg: '#0c1522',
    art:
      '<rect x="33" y="25" width="30" height="34" rx="7" fill="rgba(125,179,232,.18)" stroke="#7db3e8" stroke-width="1.5"/>' +
      '<rect x="41" y="19" width="14" height="6" rx="1.5" fill="#475569"/>' +
      '<rect x="41" y="59" width="14" height="6" rx="1.5" fill="#475569"/>' +
      '<path d="M38 42 L44 42 L47 34 L50 49 L53 42 L58 42" stroke="#93c5fd" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  },
};

// 全 EMS 救護案件專屬臨床立繪卡（未到場顯示報案評估、到場後顯示即時生命徵象與主懷疑）
function portraitEmsHTML(inc, opt) {
  opt = opt || {};
  if (!inc) return '';
  const d = typeof KIND !== 'undefined' ? KIND[inc.k] : null;
  const M = inc.pm && inc.pm.cc !== undefined && typeof MED !== 'undefined' ? MED[inc.pm.cc] : null;
  const cat = emsPortraitCat(inc);
  const base = EMS_PORTRAIT_META[cat] || EMS_PORTRAIT_META.metabolic;
  // 差分立繪只在到場評估後顯示（報案時還分不出前壁／下壁、哪個腦區）
  const dxA = inc.rev && M && M.dx ? EMS_DX_ART[M.dx] : null;
  const meta = dxA ? Object.assign({}, base, { lbl: dxA.lbl, foot: dxA.foot, art: dxA.art() }) : base;
  const vs = (inc.pm && (inc.pm.vs2 || inc.pm.vs1)) || null;
  const isCrit = typeof isEmsCritical === 'function' ? isEmsCritical(inc) : !!(inc.pm && inc.pm.als);
  const fr = inc.dur ? Math.min(1, (inc.work || 0) / inc.dur) : 0;

  const title = inc.rev && M ? M.imp || M.n : inc.nm || (d ? d.n : '緊急救護');
  const badge = !inc.rev
    ? isCrit
      ? '<span style="color:#fbbf24;font-weight:600">⚠ 研判危急個案（建議配置 ALS 救護車）</span>'
      : '<span style="color:#86efac;font-weight:600">🚑 一般救護進線 · 派遣救護車前往評估</span>'
    : isCrit
      ? '<span style="color:#f87171;font-weight:600">🚨 危急個案 · ' +
        (vs ? 'HR ' + vs.hr + ' · BP ' + vs.bp + ' · SpO₂ ' + vs.sp + '%' : 'ALS 急救處置中') +
        '</span>'
      : '<span style="color:#86efac;font-weight:600">✓ 生命徵象相對穩定 · ' +
        (vs ? 'HR ' + vs.hr + ' · BP ' + vs.bp + ' · SpO₂ ' + vs.sp + '%' : '現場評估處置中') +
        '</span>';

  const subText =
    inc.rev && M
      ? '主訴：' + M.n + ' · 發現：' + M.f + '。'
      : '依報案線索啟動救護處置流程，到場後回傳生命徵象並評估送醫醫院。';

  const subCode = vs
    ? 'HR ' + (vs.hr || '—') + ' · Sp ' + (vs.sp || '—') + '%'
    : isCrit
      ? 'ALS PRIORITY'
      : 'BLS STANDBY';

  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:' +
    meta.bg +
    ';border:1px solid ' +
    meta.brd +
    '" aria-label="EMS ' +
    cat +
    ' 臨床立繪">' +
    '<rect width="96" height="96" fill="' +
    meta.bg +
    '"/>' +
    '<path d="M0 24 H96 M0 48 H96 M0 72 H96 M24 0 V96 M48 0 V96 M72 0 V96" stroke="rgba(148,163,184,0.09)" stroke-width="0.7"/>' +
    '<rect x="4" y="4" width="88" height="14" rx="2" fill="rgba(15,23,42,0.9)"/>' +
    '<text x="8" y="13.5" fill="' +
    meta.col +
    '" font-size="7" font-weight="700" font-family="monospace">' +
    meta.lbl +
    '</text>' +
    '<circle cx="85" cy="11" r="2.4" fill="' +
    (isCrit ? '#f87171' : meta.col) +
    '"/>' +
    meta.art +
    '<rect x="6" y="66" width="84" height="13" rx="2.5" fill="rgba(15,23,42,0.88)" stroke="rgba(148,163,184,0.2)" stroke-width="0.7"/>' +
    '<text x="10" y="75" fill="#cbd5e1" font-size="6.1" font-family="monospace">' +
    subCode +
    '</text>' +
    '<text x="86" y="75" text-anchor="end" fill="' +
    meta.col +
    '" font-size="6.2" font-weight="700" font-family="monospace">' +
    (inc.rev ? Math.round(fr * 100) + '%' : '待到場') +
    '</text>' +
    '<rect x="4" y="83" width="88" height="10" rx="2" fill="rgba(15,23,42,0.92)"/>' +
    '<text x="48" y="90.3" text-anchor="middle" fill="' +
    meta.col +
    '" font-size="5.9" font-weight="700">' +
    meta.foot +
    '</text>' +
    '</svg>';

  return _portraitWrap(svg, title, meta.titleCol, badge, subText, meta.brd, 'rgba(12,18,24,.82)');
}
