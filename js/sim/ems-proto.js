// @ts-check
// 緊急救護科核心模擬模組：EMOC 各院急診與急救室監控、預立醫囑科技樹（Standing Orders）、救護案件五等品質評價
'use strict';

/**
 * 港都市 7 家醫院（6 家急救責任醫院＋1 家精神專科）分級與量能設定（對應 config.js HNAME / HSIZE）
 * - 重度急救責任醫院：2 間急救室（可同時收治 2 名危急／OHCA 個案），具心導管／腦中風／重大創傷／ECPR 量能
 * - 中度急救責任醫院：1 間急救室，具一般急診／中度創傷／中風初評量能
 * - 一般級急救責任醫院：1 間急救室，以一般急診與初級處置為主
 */
const EMOC_HOSP_META = [
  {
    name: '港醫附設醫院',
    tier: 'heavy',
    tierLabel: '重度急救責任醫院',
    tierShort: '重度',
    resusCap: 2,
    edBeds: 36,
    baseLoad: 0.56,
    phase: 0.2,
    caps: ['心導管 PCI', '腦中風', '重大創傷', 'ECPR'],
  },
  {
    name: '大仁醫院',
    tier: 'basic',
    tierLabel: '一般級急救責任醫院',
    tierShort: '一般',
    resusCap: 1,
    edBeds: 12,
    baseLoad: 0.4,
    phase: 1.4,
    caps: ['一般急診', '初級處置'],
  },
  {
    name: '港都榮總',
    tier: 'heavy',
    tierLabel: '重度急救責任醫院',
    tierShort: '重度',
    resusCap: 2,
    edBeds: 40,
    baseLoad: 0.61,
    phase: 2.3,
    caps: ['心導管 PCI', '腦中風', '重大創傷', 'ECPR'],
  },
  {
    name: '小澳醫院',
    tier: 'mid',
    tierLabel: '中度急救責任醫院',
    tierShort: '中度',
    resusCap: 1,
    edBeds: 22,
    baseLoad: 0.48,
    phase: 3.1,
    caps: ['一般急診', '中度創傷', '中風初評'],
  },
  {
    name: '港都長青',
    tier: 'heavy',
    tierLabel: '重度急救責任醫院',
    tierShort: '重度',
    resusCap: 2,
    edBeds: 38,
    baseLoad: 0.58,
    phase: 4.5,
    caps: ['心導管 PCI', '腦中風', '重大創傷', 'ECPR'],
  },
  {
    name: '張綜合醫院',
    tier: 'mid',
    tierLabel: '中度急救責任醫院',
    tierShort: '中度',
    resusCap: 1,
    edBeds: 24,
    baseLoad: 0.5,
    phase: 5.3,
    caps: ['一般急診', '中度創傷', '婦產科'],
  },
  {
    name: '勝旋醫院',
    tier: 'psych',
    tierLabel: '精神專科醫院',
    tierShort: '精神',
    resusCap: 1,
    edBeds: 10,
    baseLoad: 0.42,
    phase: 6.1,
    caps: ['精神急診', '保護室'],
  },
];

/** 依座標找出最接近的醫院索引（供 EMOC 計算各院後送與交接量能，零 rng() 呼叫） */
function emocNearestHospIdx(x, y) {
  if (typeof HOSP === 'undefined' || !HOSP.length) return -1;
  let best = 0;
  let bd = 1e18;
  for (let i = 0; i < HOSP.length; i++) {
    const h = HOSP[i];
    const hp = h.p || [h.x, h.y];
    const d = Math.hypot(hp[0] - x, hp[1] - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/** 依醫院名稱或索引取得 EMOC 醫院基本規格 */
function emocHospMeta(idx, name) {
  if (name) {
    const found = EMOC_HOSP_META.find((m) => m.name === name);
    if (found) return found;
  }
  return EMOC_HOSP_META[idx] || EMOC_HOSP_META[1];
}

/**
 * 計算即時 EMOC 全市醫院急診態勢（純確定性計算，不消耗 rng()，完整維持模擬重現性）
 */
function emocSnapshot() {
  const list =
    typeof HOSP !== 'undefined' && HOSP.length ? HOSP : EMOC_HOSP_META.map((m, i) => ({ n: m.name, x: i * 10, y: 0 }));
  const dayLen = typeof DAY_LEN !== 'undefined' && DAY_LEN > 0 ? DAY_LEN : 480;
  const dayFrac = (((S.t % dayLen) + dayLen) % dayLen) / dayLen;
  // 模擬真實急診時段負荷曲線：白天緩升、傍晚至夜間 (17:00~22:30) 壅塞高峰、凌晨低谷
  const diurnal = 0.14 * Math.sin((dayFrac - 0.34) * Math.PI * 2) + 0.06 * Math.sin((dayFrac - 0.72) * Math.PI * 4);
  const sdaySurge = S.sday && S.sday.cur ? 0.14 : 0;

  const inbound = list.map(() => 0);
  const inboundCrit = list.map(() => 0);
  const handover = list.map(() => 0);
  const handoverCrit = list.map(() => 0);

  const incById = new Map();
  for (const inc of S.inc || []) incById.set(inc.id, inc);

  for (const u of S.units || []) {
    if (u.code !== '91' && u.code !== '95' && u.code !== '99') continue;
    if (u.st === 'tx' && u.path && u.path.length) {
      const last = u.path[u.path.length - 1];
      const hi = emocNearestHospIdx(last[0], last[1]);
      if (hi >= 0 && hi < list.length) {
        inbound[hi]++;
        const inc = u.inc != null ? incById.get(u.inc) : null;
        if (
          inc &&
          ((typeof isEmsCritical === 'function' && isEmsCritical(inc)) || (inc.pm && (inc.pm.ohca || inc.pm.als)))
        ) {
          inboundCrit[hi]++;
        }
      }
    } else if (u.st === 'give' || u.st === 'clean') {
      const hi = emocNearestHospIdx(u.x, u.y);
      if (hi >= 0 && hi < list.length) {
        handover[hi]++;
        if (u.st === 'give') {
          const inc = u.inc != null ? incById.get(u.inc) : null;
          if (
            inc &&
            ((typeof isEmsCritical === 'function' && isEmsCritical(inc)) || (inc.pm && (inc.pm.ohca || inc.pm.als)))
          ) {
            handoverCrit[hi]++;
          }
        }
      }
    }
  }

  let totResusUsed = 0;
  let totResusCap = 0;
  let inboundTot = 0;
  let handoverTot = 0;
  let fullCount = 0;
  let heavyResusUsed = 0;
  let heavyResusCap = 0;

  const hospitals = list.map((h, idx) => {
    const meta = emocHospMeta(idx, h.n);
    const wave = 0.05 * Math.sin(dayFrac * Math.PI * 2 + meta.phase + (S.day || 1) * 0.7);
    const liveLoad = inbound[idx] * 0.07 + handover[idx] * 0.05 + (inboundCrit[idx] + handoverCrit[idx]) * 0.06;
    const edRatio = Math.max(0.2, Math.min(1, meta.baseLoad + diurnal + wave + sdaySurge + liveLoad));
    const edPct = Math.round(edRatio * 100);
    const edUsed = Math.min(meta.edBeds, Math.max(1, Math.round(meta.edBeds * edRatio)));

    // 急救室占用：實際後送／交接中之危急個案 + 高峰時段背景他院轉入／自行就醫急重症
    const liveCrit = inboundCrit[idx] + handoverCrit[idx];
    const ambientCrit =
      edPct >= 82
        ? 1
        : meta.tier === 'heavy' && edPct >= 66 && (S.day + idx + Math.floor(dayFrac * 6)) % 2 === 0
          ? 1
          : 0;
    const rawResus = liveCrit + ambientCrit;
    const resusUsed = Math.min(meta.resusCap, rawResus);
    const resusOverflow = Math.max(0, rawResus - meta.resusCap);

    let status = 'normal';
    let statusLabel = '正常收治';
    if (resusUsed >= meta.resusCap || edPct >= 92) {
      status = 'full';
      statusLabel = resusUsed >= meta.resusCap ? '急救室滿載' : '滿載通報';
      fullCount++;
    } else if (edPct >= 75 || (meta.resusCap > 1 && resusUsed === meta.resusCap - 1 && edPct >= 64)) {
      status = 'busy';
      statusLabel = '急診壅塞';
    }

    totResusUsed += resusUsed;
    totResusCap += meta.resusCap;
    if (meta.tier === 'heavy') {
      heavyResusUsed += resusUsed;
      heavyResusCap += meta.resusCap;
    }
    inboundTot += inbound[idx];
    handoverTot += handover[idx];

    return {
      idx,
      name: h.n || meta.name,
      tier: meta.tier,
      tierLabel: meta.tierLabel,
      tierShort: meta.tierShort,
      resusCap: meta.resusCap,
      resusUsed,
      resusAvail: Math.max(0, meta.resusCap - resusUsed),
      resusOverflow,
      edBeds: meta.edBeds,
      edUsed,
      edPct,
      inbound: inbound[idx],
      inboundCrit: inboundCrit[idx],
      handover: handover[idx],
      caps: meta.caps,
      status,
      statusLabel,
    };
  });

  return {
    hospitals,
    totResusUsed,
    totResusCap,
    heavyResusUsed,
    heavyResusCap,
    inboundTot,
    handoverTot,
    fullCount,
  };
}

// ═══════════════════════════════════════════════════════════════
// 預立醫囑科技樹（Prehospital Standing Orders Tech Tree）
// ═══════════════════════════════════════════════════════════════

const EMS_PROTO_TIERS = [
  '基礎認證',
  '核心預立與學門',
  '心律、診斷與基礎給藥',
  '專科判讀、呼吸與進階藥理',
  '進階介入、超音波與冷鏈',
  '重症藥理、輸血與插管',
  '頂尖到院前重症照護',
  '終止急救與制度品管',
];

/**
 * 預立醫囑所需之救護車載硬體對照表（能力須車上配備對應器材方可於實戰發揮效力）
 * @type {Record<string, { label: string, short: string, check: (u: any) => boolean }>}
 */
const EMS_EQUIP_REQS = {
  portable_monitor: {
    label: '複合式攜行生理監視器（取代傳統獨立 AED）',
    short: '複合監視器',
    check: (u) => {
      if (u && u.vstats && u.vstats.hasPortableMonitor) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => it.slot === 'monitor' && it.tier === 'portable')
      );
    },
  },
  ultrasound: {
    label: '攜帶式／平板超音波（POCUS）',
    short: '超音波',
    check: (u) => {
      if (u && u.vstats && u.vstats.ultrasoundOn) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => it.slot === 'ultrasound' && it.tier !== 'none')
      );
    },
  },
  cpap_or_vent: {
    label: 'CPAP / HFNC 氧療系統（或多模式攜帶型呼吸機）',
    short: 'CPAP/HFNC',
    check: (u) => {
      if (u && u.vstats && (u.vstats.cpapOn || u.vstats.ventTier === 'multi')) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some(
          (it) => (it.slot === 'cpap' && it.tier !== 'none') || (it.slot === 'vent' && it.tier === 'multi'),
        )
      );
    },
  },
  vent: {
    label: '攜帶型呼吸機（CMV 或多模式）',
    short: '攜帶呼吸機',
    check: (u) => {
      if (u && u.vstats && u.vstats.ventOn) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => it.slot === 'vent' && it.tier !== 'none')
      );
    },
  },
  trauma_tac: {
    label: '戰術創傷包（含胸腔減壓針／減壓套件）',
    short: '戰術創傷包',
    check: (u) => {
      if (u && u.vstats && u.vstats.traumaTac) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => it.slot === 'trauma' && it.tier === 'tactical')
      );
    },
  },
  ctrlbox: {
    label: '車載電子密碼管制藥品櫃',
    short: '管制藥品櫃',
    check: (u) => {
      if (u && u.vstats && u.vstats.ctrlBoxOn) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => it.slot === 'ctrlbox' && it.tier !== 'none')
      );
    },
  },
  cooler: {
    label: '2–8°C 醫療級車載保冷箱',
    short: '車載保冷箱',
    check: (u) => {
      if (u && u.vstats && (u.vstats.coolerOn || u.vstats.bloodOn)) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => (it.slot === 'cooler' || it.slot === 'bloodwarmer') && it.tier !== 'none')
      );
    },
  },
  fluidwarmer: {
    label: '可攜式輸液加溫器（39°C）',
    short: '輸液加溫器',
    check: (u) => {
      if (u && u.vstats && (u.vstats.fluidWarmerOn || u.vstats.bloodOn)) return true;
      return !!(
        u &&
        u.cfg &&
        Array.isArray(u.cfg.items) &&
        u.cfg.items.some((it) => (it.slot === 'fluidwarmer' || it.slot === 'bloodwarmer') && it.tier !== 'none')
      );
    },
  },
  blood_transfusion: {
    label: '車載保冷箱＋輸液加溫器（或全血輸血箱）',
    short: '保冷箱＋加溫器',
    check: (u) => {
      if (!u) return false;
      if (u.vstats && (u.vstats.bloodOn || (u.vstats.coolerOn && u.vstats.fluidWarmerOn))) return true;
      if (u.cfg && Array.isArray(u.cfg.items)) {
        const hasBw = u.cfg.items.some((it) => it.slot === 'bloodwarmer' && it.tier !== 'none');
        if (hasBw) return true;
        const hasClr = u.cfg.items.some((it) => it.slot === 'cooler' && it.tier !== 'none');
        const hasFw = u.cfg.items.some((it) => it.slot === 'fluidwarmer' && it.tier !== 'none');
        return hasClr && hasFw;
      }
      return false;
    },
  },
};

/**
 * @typedef {Object} EmsProtoNode
 * @property {string} id
 * @property {string} name
 * @property {string} dose
 * @property {string} indication
 * @property {string} contra
 * @property {string} branch
 * @property {number} col
 * @property {number} row
 * @property {string[]} prereqs
 * @property {number} cost
 * @property {boolean} [defaultUnlocked]
 * @property {string} [reqEquip]
 * @property {string} [cert] 須開辦之證照課程（開放門檻，效果依現場持證比例 0.5～1 倍）
 * @property {string} [certB] 加成證照（效果依現場持證比例最多 +25%）
 * @property {string} effectLabel
 * @property {string} desc
 * @property {{ spd?: number, rosc?: number, qual?: number, trauma?: number, resp?: number, cardiac?: number, stroke?: number, neuro?: number }} bonus
 */

/** @type {EmsProtoNode[]} */
const EMS_PROTO_TREE = [
  // ═══ Col 0: Root ═══
  {
    id: 'acls_recert',
    name: '高級心臟救命術再認證',
    dose: 'ACLS 每 2 年定期複訓與筆試術科考核',
    indication: '到院前高級救命術（ALS）法定核心資格；涵蓋心律判讀、高品質 CPR、氣道處置與急救給藥。',
    contra: '認證逾期者不得執行預立醫囑給藥與手動電氣治療，須改依線上醫療指導或 BLS 規範處置。',
    branch: '核心認證',
    col: 0,
    row: 5.5,
    prereqs: [],
    cost: 0,
    defaultUnlocked: true,
    effectLabel: '現行基準已核定',
    desc: '維持全市 EMT-P 與線上醫療指導團隊之 ACLS 標準化流程再認證，為所有預立醫囑、基礎診斷學、手動電氣治療與進階藥理之制度基石。',
    bonus: {},
  },

  // ═══ Col 1: Pre-unlocked baseline protocols + foundational gateways ═══
  {
    id: 'epi_ohca',
    name: 'Epinephrine (IVP)',
    dose: '1 mg #1 IV/IO q3–5min（稀釋 1:10,000）',
    indication:
      '到院前心肺功能停止（OHCA）：不可電擊心律（Asystole／PEA）應儘早給藥；可電擊心律（VF／pVT）於第 2 次去顫後給藥。',
    contra: 'OHCA 無絕對禁忌；須確認 IV／IO 暢通並於推注後以 20 mL 生理食鹽水沖管及抬高肢體，避免外滲。',
    branch: '現行預立',
    col: 1,
    row: 0,
    prereqs: ['acls_recert'],
    cost: 0,
    defaultUnlocked: true,
    effectLabel: '現行預立已上線 · OHCA 標準升壓',
    desc: '現行已核定之預立醫療流程：OHCA 確立靜脈或骨針管路後每 3–5 分鐘給予 Epinephrine 1 mg IVP，藉由 α 受體收縮周邊血管提升冠狀動脈灌流壓。',
    bonus: {},
  },
  {
    id: 'amio_arr',
    name: 'Amiodarone',
    dose: '300 mg（150 mg #2）IV/IO → 次劑 150 mg',
    indication: '經至少 3 次去顫電擊仍持續或反覆發作之頑強性心室顫動（VF）或無脈性心室頻脈（pVT）。',
    contra: '有脈搏之多型性心室頻脈（Torsades de Pointes）或明顯 QT 延長禁用；ROSC 後須留意低血壓與心搏過緩。',
    branch: '現行預立',
    col: 1,
    row: 1.1,
    prereqs: ['acls_recert'],
    cost: 0,
    defaultUnlocked: true,
    effectLabel: '現行預立已上線 · 開啟 Atropine / Adenosine',
    desc: '現行已核定之預立醫療流程：針對多次去顫後仍持續之頑強性 VF／pVT，首劑靜脈推注 Amiodarone 150 mg #2（300 mg），並作為進階抗心律不整藥物之銜接基石。',
    bonus: {},
  },
  {
    id: 'manual_defib',
    name: '手動電擊',
    dose: '雙相波 120–200 J 人工心律判讀與預充電',
    indication:
      '心電圖監測確認為可電擊心律（VF／pVT）之 OHCA，於壓胸末段預先充電並即時判讀去顫，縮短電擊前後中斷（< 5 秒）。',
    contra:
      'Asystole／PEA 嚴禁電擊；釋放能量前須口頭確認全員與氧氣管路均遠離病患，且救護車須配備複合式攜行生理監視器方可實施。',
    branch: '電氣治療',
    col: 1,
    row: 2.4,
    prereqs: ['acls_recert'],
    cert: 'acls',
    cost: 280,
    reqEquip: 'portable_monitor',
    effectLabel: 'OHCA ROSC +5% · 救護處置 +4%（需複合監視器）',
    desc: '授權資深 EMT-P 搭配車載複合式生理監視器於壓胸充電時同步判讀心電圖並實施手動去顫，取代 AED 冗長語音分析，大幅提升 CCF 壓胸分率。',
    bonus: { rosc: 0.05, spd: 0.04, cardiac: 0.05 },
  },
  {
    id: 'basic_diag',
    name: '基礎診斷學',
    dose: '到院前理學檢查・病史鑑別・影像與心電整合',
    indication:
      '建立 EMT-P 系統性鑑別診斷思維（胸痛、休克、呼吸困難與創傷隱性出血），為 12 導程心肌梗塞判讀與 POCUS 超音波之共同前置。',
    contra: '現場診斷切忌過度延遲轉送（Stay & Play）；危急個案應以「邊評估、邊處置、邊後送」為核心原則。',
    branch: '診斷學門',
    col: 1,
    row: 4.8,
    prereqs: ['acls_recert'],
    cost: 220,
    effectLabel: '救護處置 +3% · 開啟心肌梗塞判讀與 POCUS 路線',
    desc: '強化救護技術員對急重症臨床表徵與危險徵象之判讀能力，將單純「照表操課」升級為以臨床證據為導向的到院前醫療評估。',
    bonus: { spd: 0.03, qual: 2 },
  },
  {
    id: 'basic_pharm',
    name: '基礎藥理學',
    dose: '非管制核心藥物授權・給藥五對標準作業',
    indication: '建立全市 EMT-P 基礎給藥安全、過敏史與禁忌症檢核（SAMPLE）、IV／IO 建立及給藥前後生命徵象回報規範。',
    contra: '任一禁忌症成立或無法確認過敏與劑量時不得憑預立醫囑給藥，應立即連線急診醫療指導醫師裁示。',
    branch: '藥理體系',
    col: 1,
    row: 9.8,
    prereqs: ['acls_recert'],
    cost: 240,
    effectLabel: '救護處置 +3% · 解鎖基礎給藥與管制藥制度',
    desc: '建立全市 EMT-P 基礎藥理考核、給藥五對標準作業與線上醫指回報機制，全面開啟第一線預立給藥科技線。',
    bonus: { spd: 0.03, qual: 2 },
  },

  // ═══ Col 2: Arrhythmia Meds, Electrical Upgrades, STEMI / POCUS, Basic Meds & Controlled Governance ═══
  {
    id: 'atropine_iv',
    name: 'Atropine IVP',
    dose: '緩脈 1 mg IV q3–5min（上限 3 mg）· 有機磷 2 mg 起',
    indication:
      '症狀性竇性緩脈或第一度／Mobitz I 房室阻滯（TCP 前第一線用藥）；以及有機磷農藥／神經毒劑中毒之膽鹼激性危象（分泌物氾濫、縮瞳、喘鳴）。',
    contra:
      '心臟移植病患及高階房室阻滯（Mobitz II／三度 AV Block）通常無效，切勿因給藥延誤 TCP；有機磷解毒以「肺部囉音乾燥」為滴定終點。',
    branch: '心律給藥',
    col: 2,
    row: 0.0,
    prereqs: ['amio_arr'],
    cert: 'acls',
    cost: 190,
    effectLabel: '緩脈與中毒處置 +5% · 評鑑 +2',
    desc: '承接抗心律不整藥理訓練，兼具抗副交感提升房室結傳導與有機磷中毒救命解毒雙重定位，面對鄉間農藥中毒與危急緩脈個案不可或缺。',
    bonus: { cardiac: 0.04, neuro: 0.04, qual: 2 },
  },
  {
    id: 'adenosine_iv',
    name: 'Adenosine IVP',
    dose: '6 mg → 12 mg 快速 IVP（緊接 20 mL NS 沖管）',
    indication:
      '血行動力穩定之規則窄 QRS 陣發性室上性頻脈（PSVT，HR > 150 bpm），經改良式 Valsalva 迷走神經刺激法無效者。',
    contra:
      '不規則寬 QRS 頻脈（如 WPW 併心房顫動，禁用以免誘發 VF）、二／三度 AV Block 或嚴重氣喘禁用；須走近端大靜脈三通管並全程列印心電圖。',
    branch: '心律給藥',
    col: 2,
    row: 1.1,
    prereqs: ['amio_arr'],
    cert: 'acls',
    cost: 260,
    effectLabel: '心律不整處置 +6% · 救護評鑑 +2',
    desc: '半衰期僅數秒之房室結瞬間阻斷劑，給藥前須先向清醒病患說明將有數秒短暫胸悶與臉潮紅感，並備妥去顫器待命。',
    bonus: { cardiac: 0.06, qual: 2 },
  },
  {
    id: 'sync_cardio',
    name: '同步電擊',
    dose: '窄規則 50–100 J · 寬規則 100 J · AF 120–200 J',
    indication:
      '血行動力不穩定之頻脈（HR 通常 ≥ 150 bpm），合併低血壓（SBP < 90）、急性意識改變、休克徵象、缺血性胸痛或急性心衰竭。',
    contra:
      '不適用於竇性頻脈或無脈搏心律（無脈搏應立即非同步去顫）；每次電擊前必確認螢幕出現 R 波同步標記（Sync Marker）。',
    branch: '電氣治療',
    col: 2,
    row: 2.2,
    prereqs: ['manual_defib'],
    cert: 'acls',
    cost: 340,
    reqEquip: 'portable_monitor',
    effectLabel: '危急心律處置 +8% · 救護評鑑 +3（需複合監視器）',
    desc: '針對意識改變或低血壓之不穩定頻脈病患，於 R 波同步釋放電擊復律，避免落入 T 波易損期（R-on-T）並防止惡化為心室顫動。',
    bonus: { cardiac: 0.08, qual: 3 },
  },
  {
    id: 'tcp',
    name: '經皮心律調節器 (TCP)',
    dose: '起搏速率 60–80 bpm · 電流由 30 mA 調升至捕獲',
    indication:
      '對 Atropine 無效或屬 Mobitz II／第三度完全房室阻滯（高階 AV Block）之症狀性嚴重緩脈（HR < 50 bpm 伴低血壓、意識改變或休克）。',
    contra:
      '必須同時確認「電氣捕獲（寬 QRS）」與「機械捕獲（觸診股／頸動脈脈搏相符）」；意識清醒者須注意疼痛並評估鎮靜止痛。',
    branch: '電氣治療',
    col: 2,
    row: 3.3,
    prereqs: ['manual_defib'],
    cert: 'acls',
    cost: 380,
    reqEquip: 'portable_monitor',
    effectLabel: 'OHCA ROSC +2% · 心血管處置 +7%（需複合監視器）',
    desc: '以體外多功能貼片提供經皮電刺激維持有效心輸出量，穩定危急緩脈與 ROSC 後極度心搏過緩病患，亦為 ECPR 流程之循環監測前置。',
    bonus: { rosc: 0.02, cardiac: 0.07, qual: 2 },
  },
  {
    id: 'stemi_read',
    name: '12 導程判讀複訓 (12-Lead)',
    dose: '12 導程即時上傳・STEMI 與等價型快速辨識',
    indication:
      '疑似急性冠心症（ACS）胸痛、冒冷汗、上腹痛或無痛性心肌缺血個案，於接觸病患 10 分鐘內完成 12 導程心電圖判讀並啟動重度醫院心導管室（D2B）。',
    contra:
      '未開設複訓時 EMT-P 可能判錯 STEMI 類型（下壁未加做 V4R、aVR 左主幹或後壁當成一般缺血、Wellens 當成胸痛已緩解）；現場只有 EMT-2 時改上傳醫療指導醫師群組判讀。',
    branch: '診斷學門',
    col: 2,
    row: 4.5,
    prereqs: ['basic_diag'],
    cost: 260,
    effectLabel: '心肌梗塞處置 +6% · 解鎖 Aspirin / NTG / Prasugrel',
    desc: 'EMT-P 定期複訓 12 導程判讀：ST 段上升分型、Sgarbossa 準則、後壁與右心室梗塞、Wellens，現場判讀正確才能避開差分禁忌並提早通報心導管團隊。',
    bonus: { cardiac: 0.06, qual: 3 },
  },
  {
    id: 'pocus_cert',
    name: 'POCUS 超音波認證',
    dose: '到院前重點式床邊超音波（探頭操作與切面辨識）',
    indication:
      '認證 EMT-P 使用車載攜帶式／平板超音波辨識心包填塞、腹腔積液、氣胸滑動徵與下腔靜脈容積，縮短院內急診處置決策時間。',
    contra: '超音波檢查不得中斷高品質 CPR（僅限換手檢查脈搏之 10 秒內掃描心臟切面）；需救護車配備超音波儀器方可執行。',
    branch: '診斷學門',
    col: 2,
    row: 5.8,
    prereqs: ['basic_diag'],
    cert: 'pocus1',
    cost: 320,
    reqEquip: 'ultrasound',
    effectLabel: '危急評估 +4% · 解鎖 eFAST 創傷超音波（需超音波）',
    desc: '完成標準化到院前超音波影像訓練與案例審核，將「聽診器外的第二雙眼睛」帶上救護車，開啟 eFAST、BLUE 與 RUSH 協議。',
    bonus: { spd: 0.04, qual: 3 },
  },
  {
    id: 'epi_im',
    name: 'Epinephrine 1 mg IM',
    dose: '成人 0.3–0.5 mg · 兒童 0.01 mg/kg 大腿外側 IM',
    indication:
      '嚴重過敏反應／過敏性休克（蜂螫、藥物或食物引發急性喘鳴、喉頭水腫、廣泛蕁麻疹合併低血壓或呼吸困難），必要時 5–15 分鐘重複。',
    contra:
      '過敏性休克無絕對禁忌，但嚴禁誤將高濃度 1:1,000（1 mg/mL）直接靜脈推注，以免引發致命心律不整與急性高血壓腦出血。',
    branch: '基礎給藥',
    col: 2,
    row: 7.1,
    prereqs: ['basic_pharm'],
    cost: 180,
    effectLabel: '呼吸與休克處置 +5% · 解鎖 Dexamethasone',
    desc: '針對過敏性休克於大腿前外側股外側肌即時注射腎上腺素，黃金數分鐘內逆轉上呼吸道水腫、支氣管痙攣與血管擴張性休克。',
    bonus: { resp: 0.05, qual: 2 },
  },
  {
    id: 'combivent',
    name: 'Combivent Neb',
    dose: 'Ipratropium 0.5 mg + Salbutamol 2.5 mg 氧氣霧化',
    indication: '氣喘急性發作、COPD 急性惡化或過敏反應伴支氣管痙攣（雙側哮鳴音 Wheezing、呼氣延長、使用呼吸輔助肌）。',
    contra:
      '單純心因性肺水腫應優先 NTG 與 CPAP；霧化全程監測心搏過速與 SpO₂，並警覺「靜默肺（Silent Chest）」之瀕危插管前兆。',
    branch: '基礎給藥',
    col: 2,
    row: 8.2,
    prereqs: ['basic_pharm'],
    cost: 190,
    effectLabel: '呼吸急症處置 +7% · 解鎖 CPAP / BiPAP',
    desc: '以 6–8 L/min 氧氣驅動複方抗膽鹼＋乙型交感支氣管擴張劑霧化吸入，快速緩解急性喘鳴與缺氧，並銜接正壓通氣治療路線。',
    bonus: { resp: 0.07, spd: 0.02 },
  },
  {
    id: 'd50w_gluc',
    name: 'D50W / D10W 葡萄糖靜注',
    dose: 'D50W 20–40 mL 或 D10W 100–250 mL IV 滴定',
    indication:
      '指尖血糖檢測確認低血糖（< 60–70 mg/dL）合併意識模糊、嗜睡、抽搐、行為異常或類中風單側無力，且無法安全口服糖水者。',
    contra:
      '推注前必確認靜脈留置針回血通暢（D50W 高張外滲易致組織壞死，臨床優先稀釋或改用 D10W 滴注）；10 分鐘後複測血糖與意識。',
    branch: '基礎給藥',
    col: 2,
    row: 9.3,
    prereqs: ['basic_pharm'],
    certB: 'amls',
    cost: 150,
    effectLabel: '意識與急症處置 +5% · 處置 +2%',
    desc: '快速矯正危及腦神經之嚴重低血糖，常於到院前數分鐘內使病患完全恢復意識並排除假性腦中風（Stroke Mimic），避免誤啟中風溶栓流程。',
    bonus: { neuro: 0.05, spd: 0.02, qual: 2 },
  },
  {
    id: 'txa',
    name: 'Tranexamic Acid (TXA)',
    dose: '1 g IV/IO 稀釋 100 mL 慢滴 10 分鐘',
    indication:
      '受傷 3 小時內之重大鈍傷／穿刺傷伴失血性休克徵象（SBP < 90、HR > 110 或休克指數 SI ≥ 1.0）、明顯大出血或嚴重產後大出血（PPH）。',
    contra: '受傷超過 3 小時後給藥反增出血死亡風險故禁止啟用；推注過快易誘發低血壓，且不可與血品或含鈣溶液同管路混合。',
    branch: '基礎給藥',
    col: 2,
    row: 10.4,
    prereqs: ['basic_pharm'],
    certB: 'phtls',
    cost: 240,
    effectLabel: '創傷處置 +8% · 進階藥理與全血輸血前置',
    desc: '早期給予抗纖維蛋白溶解劑抑制血塊崩解，顯著降低嚴重外傷大出血死亡率，為到院前輸血系統必備基石。',
    bonus: { trauma: 0.08, qual: 2 },
  },
  {
    id: 'naloxone',
    name: 'Naloxone IN',
    dose: '4 mg 鼻內噴霧（或 0.4 mg IV 滴定）',
    indication:
      '疑似鴉片類藥物過量（海洛因、Fentanyl、美沙冬等）引發意識昏迷、呼吸抑制（RR < 10 次/分或 SpO₂ 下降）合併針尖狀瞳孔。',
    contra:
      '給藥目標為「恢復有效自發呼吸（RR ≥ 10）」而非完全喚醒；過度拮抗可能誘發急性戒斷劇烈躁動、嘔吐嗆咳或暴力，給藥前應優先 BVM 給氧。',
    branch: '基礎給藥',
    col: 2,
    row: 11.5,
    prereqs: ['basic_pharm'],
    certB: 'amls',
    cost: 180,
    effectLabel: '中毒與意識急症處置 +6%',
    desc: '免針具鼻腔噴霧快速拮抗鴉片類受體，於無需建立靜脈管路下迅速恢復病患自發呼吸並降低現場針扎感染風險。',
    bonus: { neuro: 0.06, spd: 0.02 },
  },
  {
    id: 'acetaminophen',
    name: 'Acetaminophen 1 g IVP',
    dose: '1 g IV 靜脈輸注 15 分鐘（兒童 15 mg/kg）',
    indication:
      '血行動力穩定之中度急性疼痛（四肢骨折、燒燙傷、腎絞痛）或高燒引發顯著不適，作為非鴉片類多模式止痛核心選擇。',
    contra:
      '重度活動性肝衰竭、已知藥物過敏或近 4 小時內已服用過量乙醯胺酚成藥者禁用；注意 24 小時最大劑量上限（成人 4 g）。',
    branch: '基礎給藥',
    col: 2,
    row: 12.6,
    prereqs: ['basic_pharm'],
    cost: 150,
    effectLabel: '救護品質評分 +3 · 處置 +2%',
    desc: '非成癮性靜脈止痛與退燒處置，在無管制藥門檻下提升骨折、外傷與高燒病患之就醫舒適度與醫療評鑑表現。',
    bonus: { spd: 0.02, qual: 3 },
  },
  {
    id: 'metoclopramide',
    name: 'Metoclopramide IM',
    dose: '10 mg IM 或慢速 IV 推注 ≥ 2 分鐘',
    indication:
      '急性劇烈噁心嘔吐、前庭眩暈、偏頭痛或創傷止痛併發嘔吐，降低脊椎固定／擔架後送途中嗆咳與吸入性肺炎風險。',
    contra: '疑似機械性腸阻塞、消化道穿孔、嗜鉻細胞瘤或曾對本藥發生錐體外症候群（EPS／急性肌張力不全）者禁用。',
    branch: '基礎給藥',
    col: 2,
    row: 13.7,
    prereqs: ['basic_pharm'],
    cost: 150,
    effectLabel: '救護品質評分 +2 · 處置 +2%',
    desc: '迅速緩解急性眩暈、腸胃炎或止痛藥引發之劇烈嘔吐，減少車內嘔吐嗆咳與氣道阻塞風險。',
    bonus: { spd: 0.02, qual: 2 },
  },
  {
    id: 'ctrl_drug',
    name: '管制藥品管理制度',
    dose: '雙人核對・電子上鎖藥櫃・空安瓿繳銷',
    indication:
      '依管制藥品管理條例建置各分隊第 3／4 級管制藥品隨車配賦、電子領用稽核、雙人交班清點與醫療指導醫師簽核機制。',
    contra: '未落實雙人盤點、殘餘藥液銷毀見證或空安瓿繳回將構成重大內控缺失，且救護車須加裝管制藥品櫃方可隨車上線。',
    branch: '管制藥品',
    col: 2,
    row: 14.8,
    prereqs: ['basic_pharm'],
    cost: 420,
    effectLabel: '解鎖 Midazolam / Tramadol / Ketamine 與到院前醫師',
    desc: '建置各分隊電子密碼藥櫃、交班雙人清點與空安瓿繳回稽核制度，正式取得管制藥品隨車配賦許可。',
    bonus: { qual: 3 },
  },

  // ═══ Col 3: ACS Meds, eFAST, Dexamethasone, CPAP/BiPAP, Advanced Pharmacology, Controlled Meds ═══
  {
    id: 'aspirin_po',
    name: 'Aspirin 300 mg PO',
    dose: '100 mg × 3 顆嚼碎吞服（非腸溶劑型優先）',
    indication:
      '經 12 導程評估疑似急性冠心症（ACS／STEMI）之典型或非典型缺血性胸痛（胸悶壓迫感、冒冷汗、輻射至左臂或下巴），且病患意識清醒可安全吞嚥。',
    contra:
      '已知水楊酸／NSAIDs 過敏、活動性消化道出血、疑似主動脈剝離（撕裂感背痛／雙臂血壓差）或剛發生嚴重出血創傷者禁用。',
    branch: '心肌梗塞處置',
    col: 3,
    row: 1.5,
    prereqs: ['stemi_read'],
    cost: 140,
    effectLabel: '心肌梗塞處置 +5% · 救護評鑑 +2',
    desc: '到院前嚼服阿斯匹靈可於數分鐘內經頰黏膜與胃部吸收、迅速抑制血小板凝集，為實證醫學降低心肌梗塞死亡率最具效益之核心預立醫囑。',
    bonus: { cardiac: 0.05, qual: 2 },
  },
  {
    id: 'ntg_sl',
    name: 'Nitroglycerin SL',
    dose: '0.6 mg 舌下含片 q5min（最多 3 劑）',
    indication:
      '疑似急性冠心症缺血性胸痛（SBP ≥ 100 mmHg）及急性心因性肺水腫伴高血壓危象，藉擴張靜脈迅速降低心臟前負荷。',
    contra:
      '低血壓（SBP < 90 mmHg）、24 小時內用 Sildenafil／Vardenafil 或 48 小時內用 Tadalafil 禁用；右心室梗塞非絕對禁忌，血行動力學穩定時可謹慎給予並備妥輸液，合併低血壓則不可給。',
    branch: '心肌梗塞處置',
    col: 3,
    row: 2.6,
    prereqs: ['stemi_read'],
    cost: 200,
    effectLabel: '心胸危急處置 +7% · 救護評鑑 +2',
    desc: '給藥前加做右側導程評估右心室梗塞並複測血壓，舌下給予硝酸甘油可有效緩解心肌缺血胸痛並協同 CPAP 減輕肺水腫；現場只有 EMT-2 時，經醫療指導醫師群組判讀後依流程協助給予。',
    bonus: { cardiac: 0.07, qual: 2 },
  },
  {
    id: 'prasugrel',
    name: 'Prasugrel 60 mg PO',
    dose: '60 mg 單次口服負荷劑量（P2Y12 雙抗血小板）',
    indication:
      '12 導程確認 STEMI 並已完成心導管室（PCI）啟動之病患，經線上醫療指導醫師確認後提前給予第二種抗血小板負荷劑量，縮短血管再通血栓負荷。',
    contra:
      '既往缺血性中風或 TIA 病史絕對禁用；年齡 ≥ 75 歲、體重 < 60 kg、活動性出血或疑似主動脈剝離（需緊急開胸手術）禁用。',
    branch: '心肌梗塞處置',
    col: 3,
    row: 3.7,
    prereqs: ['stemi_read'],
    cost: 320,
    effectLabel: 'STEMI 專科處置 +8% · 救護評鑑 +3',
    desc: '與 Aspirin 構成到院前雙抗血小板（DAPT）黃金負荷，讓 STEMI 病患抵達導管室即具抗凝效果，顯著提升冠狀動脈血流暢通率。',
    bonus: { cardiac: 0.08, qual: 3 },
  },
  {
    id: 'efast',
    name: 'eFAST 創傷超音波',
    dose: '胸腹四象限＋雙側肺滑動徵 90 秒快速掃描',
    indication:
      '重大鈍傷／穿刺傷伴休克或低血壓：迅速偵測腹腔內出血（Morison 囊、脾腎窩、骨盆）、心包填塞、血胸及張力性氣胸（無肺滑動／Barcode sign）。',
    contra: 'eFAST 陰性無法完全排除後腹腔或早期微量出血，須依休克指數連續追蹤；不可為取像而延誤大出血轉送手術室。',
    branch: '超音波協議',
    col: 3,
    row: 5.5,
    prereqs: ['pocus_cert'],
    cert: 'pocus2',
    cost: 360,
    reqEquip: 'ultrasound',
    effectLabel: '創傷處置 +8% · 開啟 BLUE / RUSH 與胸腔減壓（需超音波）',
    desc: '到院前創傷評估核心影像協議，讓現場人員提早發現致命胸腹腔內出血與氣胸，直接啟動創傷小組手術室待命並銜接胸腔減壓處置。',
    bonus: { trauma: 0.08, qual: 3 },
  },
  {
    id: 'dexamethasone',
    name: 'Dexamethasone IV/IM',
    dose: '成人 8–10 mg IV/IM · 兒童哮吼 0.6 mg/kg',
    indication:
      '嚴重過敏反應給予 Epinephrine IM 後之輔助抗發炎（預防雙相性過敏反彈）、中重度氣喘／COPD 急性發作及小兒哮吼（Croup）上氣道水腫。',
    contra:
      '不可取代 Epinephrine 作為過敏性休克第一線搶救藥物（類固醇起效需 2–4 小時）；靜脈推注過快偶發會陰部短暫灼熱感，宜緩推。',
    branch: '基礎給藥',
    col: 3,
    row: 7.1,
    prereqs: ['epi_im'],
    cost: 210,
    effectLabel: '過敏與氣道水腫處置 +5% · 救護評鑑 +2',
    desc: '長效強效皮質類固醇，銜接 Epinephrine IM 壓制延遲性氣道水腫與支氣管發炎反應，大幅降低過敏與哮喘病患急診住院率。',
    bonus: { resp: 0.05, qual: 2 },
  },
  {
    id: 'cpap_bipap',
    name: 'CPAP / BiPAP 正壓呼吸',
    dose: 'PEEP 5–10 cmH₂O（BiPAP 加 IPAP 10–14）',
    indication:
      '急性心因性肺水腫（濕囉音、粉紅泡沫痰）、COPD 急性惡化（高碳酸血症呼吸疲乏）或重度氣喘伴呼吸窘迫（SpO₂ < 92%、RR > 25），且意識清醒可配合者。',
    contra:
      '意識不清無法保護氣道、疑似氣胸、嚴重低血壓（SBP < 90 mmHg）、臉部重創或持續嘔吐者禁用；須救護車裝配 CPAP/HFNC 或多模式呼吸機。',
    branch: '呼吸處置',
    col: 3,
    row: 8.2,
    prereqs: ['combivent'],
    certB: 'amls',
    cost: 300,
    reqEquip: 'cpap_or_vent',
    effectLabel: '呼吸與肺水腫處置 +7% · 解鎖 HFNC（需 CPAP/呼吸機）',
    desc: '於霧化支氣管擴張後銜接非侵襲性正壓通氣面罩系統，減少肺泡塌陷與心臟前負荷，顯著降低心肺衰竭病患之緊急插管率。',
    bonus: { resp: 0.07, cardiac: 0.03, qual: 2 },
  },
  {
    id: 'adv_pharm',
    name: '進階藥理學',
    dose: '高警訊藥物微量滴定・輸液幫浦・多系統整合',
    indication:
      '培訓資深 EMT-P 掌握血管活性藥物滴定、電解質穩定、精神激動鎮靜與多系統危急用藥整合，為冷鏈、重症與到院前醫師之核心樞紐。',
    contra: '高警訊藥物強制執行雙人覆誦核對（Closed-loop Check）與統一稀釋濃度標籤，避免計算錯誤或管路誤接。',
    branch: '藥理體系',
    col: 3,
    row: 10.4,
    prereqs: ['basic_pharm', 'txa'],
    cost: 480,
    effectLabel: '全救護處置 +5% · 解鎖 Haloperidol / MgSO₄ / Ca-Glu / 冷鏈',
    desc: '涵蓋心血行動力學、藥物交互作用與輸液幫浦精準劑量計算，開啟進階藥理、冷鏈管理、Ketamine 與重症治療體系。',
    bonus: { spd: 0.05, qual: 3 },
  },
  {
    id: 'midazolam',
    name: 'Midazolam',
    dose: '癲癇 10 mg IM / 5 mg IN · 鎮靜 2.5–5 mg',
    indication:
      '持續超過 5 分鐘或反覆發作未清醒之癲癇重積狀態（Status Epilepticus），以及具自傷傷人風險之重度激動譫妄保護性鎮靜。',
    contra: '給藥後須嚴防呼吸抑制與低血壓，全程強制監測波形 EtCO₂ 與血氧；救護車須配備電子管制藥品櫃方可上線發揮效力。',
    branch: '管制藥品',
    col: 3,
    row: 13.6,
    prereqs: ['ctrl_drug'],
    certB: 'amls',
    cost: 290,
    reqEquip: 'ctrlbox',
    effectLabel: '神經與抽搐急症處置 +8% · 評鑑 +2（需管制藥櫃）',
    desc: '第一線肌肉或鼻內給予短效苯二氮平類藥物，迅速中止持續抽搐避免缺氧性腦傷，亦提升高風險躁動現場安全。',
    bonus: { neuro: 0.08, qual: 2 },
  },
  {
    id: 'tramadol',
    name: 'Tramadol',
    dose: '50–100 mg IV 慢滴或 IM 肌肉注射',
    indication: '血行動力穩定之中重度骨折、燒燙傷、受困脫困或長距離後送之急性創傷止痛，減輕劇痛誘發之交感神經亢進。',
    contra:
      '癲癇病史、併用 MAOI／SSRI 高血清素症候群風險、嚴重呼吸抑制或 12 歲以下兒童禁用；須車載管制藥品櫃始得配賦使用。',
    branch: '管制藥品',
    col: 3,
    row: 14.8,
    prereqs: ['ctrl_drug'],
    cost: 270,
    reqEquip: 'ctrlbox',
    effectLabel: '創傷處置 +5% · 救護品質評分 +3（需管制藥櫃）',
    desc: '中樞性止痛處置，對重大骨折脫困與長距離後送病患顯著降低疼痛休克並提升服務評鑑分數。',
    bonus: { trauma: 0.05, qual: 3 },
  },

  // ═══ Col 4: BLUE/RUSH, Chest Decompression, HFNC, Prehospital MD, Haloperidol/MgSO4/CaGlu, Cold Chain, Ketamine ═══
  {
    id: 'blue_pocus',
    name: 'BLUE 肺部超音波協議',
    dose: '雙側 6 點肺區掃描（A/B-lines・肺滑動・實質化）',
    indication:
      '急性呼吸困難床邊 3 分鐘快速鑑別：區分心因性肺水腫（雙側瀰漫 B-lines）、COPD／氣喘（A-profile）、氣胸（無滑動＋Lung point）與肺炎實質化。',
    contra: '重度皮下氣腫或胸壁厚重敷料會遮蔽超音波成像，判讀結果須與臨床聽診、血壓及 SpO₂ 綜合評估。',
    branch: '超音波協議',
    col: 4,
    row: 3.3,
    prereqs: ['efast'],
    cert: 'pocus2',
    cost: 340,
    reqEquip: 'ultrasound',
    effectLabel: '呼吸急症鑑別 +7% · 評鑑 +3（需超音波）',
    desc: '以標準化 Bedside Lung Ultrasound in Emergency 流程精準區分肺水腫與氣喘，避免錯給利尿劑或過度輸液，大幅提升呼吸急症處置精準度。',
    bonus: { resp: 0.07, qual: 3 },
  },
  {
    id: 'rush_pocus',
    name: 'RUSH 休克超音波協議',
    dose: 'HI-MAP 掃描：Pump（心）・Tank（容積）・Pipes（大血管）',
    indication:
      '不明原因低血壓與休克之到院前鑑別（心因性、低血容性、阻塞性肺栓塞／心包填塞、分佈性敗血休克），指導精準輸液或及早升壓。',
    contra: '不可因詳細量測延誤明顯大出血之緊急止血與轉送，每次床邊掃描應控制在 2 分鐘內完成。',
    branch: '超音波協議',
    col: 4,
    row: 4.4,
    prereqs: ['efast'],
    cert: 'pocus2',
    cost: 380,
    reqEquip: 'ultrasound',
    effectLabel: '心血管與休克處置 +8% · 評鑑 +3（需超音波）',
    desc: '系統化評估心臟收縮力、下腔靜脈塌陷度與主動脈瘤／剝離徵象，徹底改變傳統對休克病患盲目灌水的困境。',
    bonus: { cardiac: 0.08, spd: 0.03, qual: 3 },
  },
  {
    id: 'needle_decomp',
    name: '刺針胸腔減壓',
    dose: '14G 8 cm 減壓針・第 4/5 肋間腋前線（或第 2 肋間鎖骨中線）',
    indication:
      '胸部外傷或自發性氣胸惡化為張力性氣胸：單側呼吸音消失、頸靜脈怒張、氣管偏移合併低血壓／阻塞性休克，或由 eFAST 確認無肺滑動徵之瀕死個案。',
    contra:
      '單純穩定氣胸不應盲目穿刺；進針必緊貼肋骨上緣避開肋間神經血管束，減壓後須持續監測是否再次堵塞或需進階引流。',
    branch: '創傷介入',
    col: 4,
    row: 5.5,
    prereqs: ['efast'],
    certB: 'phtls',
    cost: 360,
    reqEquip: 'trauma_tac',
    effectLabel: '重大創傷處置 +8% · OHCA ROSC +2%（需戰術創傷包）',
    desc: '以長針胸腔穿刺即時釋放高壓胸膜腔積氣，解除縱膈腔壓迫與靜脈回流阻斷，為創傷性休克與創傷 OHCA 關鍵救命技術。',
    bonus: { trauma: 0.08, rosc: 0.02, qual: 3 },
  },
  {
    id: 'finger_decomp',
    name: '手指胸腔減壓',
    dose: '第 4/5 肋間腋前線切開鈍剝進入胸膜腔（Simple Thoracostomy）',
    indication:
      '創傷性心跳停止（Traumatic Arrest）雙側減壓、厚實胸壁致刺針減壓失敗或血氣胸復發之重度張力性氣胸，提供較刺針更可靠之持續洩壓通道。',
    contra:
      '僅限昏迷插管正壓通氣或創傷心跳停止個案實施；清醒自主呼吸病患嚴禁開胸製造開放性氣胸，操作須落實無菌與防銳器割傷。',
    branch: '創傷介入',
    col: 4,
    row: 6.6,
    prereqs: ['efast'],
    certB: 'phtls',
    cost: 440,
    reqEquip: 'trauma_tac',
    effectLabel: '創傷與創傷 OHCA +10% · ROSC +3%（需戰術創傷包）',
    desc: '接軌戰術與歐美高級創傷救護標準，以手指鈍性剝離確認進入胸膜腔徹底排除氣血胸壓迫，克服刺針扭折與穿刺深度不足之盲點。',
    bonus: { trauma: 0.1, rosc: 0.03, qual: 4 },
  },
  {
    id: 'hfnc',
    name: 'HFNC 經鼻高流量氧療',
    dose: '加熱加濕高流量 30–60 L/min · 精準 FiO₂ 0.3–1.0',
    indication:
      '中重度低血氧呼吸衰竭（肺炎、濃煙吸入、間質肺病、不能耐受密閉 CPAP 面罩之幽閉恐懼或焦慮病患），以及 RSI 插管前高流量預給氧（Apneic Oxygenation）。',
    contra:
      '無法保護氣道、明顯高碳酸血症意識昏迷或嚴重顱底骨折伴鼻漏者禁用；高流量氧氣耗氧快，長途後送須嚴密監控車載氧氣鋼瓶存量。',
    branch: '呼吸處置',
    col: 4,
    row: 8.2,
    prereqs: ['cpap_bipap'],
    cost: 360,
    reqEquip: 'cpap_or_vent',
    effectLabel: '呼吸急症處置 +9% · 評鑑 +3（需 CPAP/HFNC）',
    desc: '承接 CPAP 路線升級加熱加濕經鼻高流量系統，沖洗上呼吸道解剖死腔並產生溫和 PEEP，兼具病患高度舒適性與優異血氧拉升效能。',
    bonus: { resp: 0.09, qual: 3 },
  },
  {
    id: 'prehosp_md',
    name: '到院前醫師制度',
    dose: '快速反應醫護車・線上專科雙向視訊授權',
    indication:
      '極危急個案（頑強性 OHCA、重創受困現場截肢／胸腔減壓、大量傷患醫療指揮）由急診專科醫師親赴現場或即時視訊介入。',
    contra: '醫師車組須於安全冷／暖區運作並配戴防護裝備，嚴禁未具火場裝備人員逕入高溫濃煙或未穩定坍塌熱區。',
    branch: '重症體系',
    col: 4,
    row: 9.4,
    prereqs: ['adv_pharm', 'ctrl_drug'],
    cost: 720,
    effectLabel: 'OHCA ROSC +5% · 評鑑 +5 · 解鎖重症藥理與 ECPR',
    desc: '與重度急救責任醫院合作建立到院前急診專科醫師出勤與即時視訊授權機制，突破傳統技術員處置天花板。',
    bonus: { rosc: 0.05, spd: 0.05, qual: 5 },
  },
  {
    id: 'haloperidol',
    name: 'Haloperidol IM/IV',
    dose: '5 mg IM（高齡減半 2.5 mg）· 可協同 Midazolam',
    indication:
      '急性精神病發作、幻覺妄想或重度激動譫妄伴自傷傷人風險，於口頭降溫無效時實施安全化學約束，保障病患與警消救護人員安全。',
    contra:
      '帕金森氏症、已知 QT 延長（QTc > 500 ms）、抗膽鹼毒症或疑似酒／鎮靜劑戒斷者慎用；給藥前先排除低血糖與缺氧等器質性躁動。',
    branch: '進階給藥',
    col: 4,
    row: 10.5,
    prereqs: ['adv_pharm'],
    cost: 280,
    effectLabel: '精神與躁動急症處置 +7% · 評鑑 +2',
    desc: '納入進階藥理之第一線抗精神病鎮靜處置，呼吸抑制風險遠低於單純高劑量鎮靜劑，讓急性精神與譫妄後送更安全平順。',
    bonus: { neuro: 0.07, qual: 2 },
  },
  {
    id: 'magnesium_sulfate',
    name: 'Magnesium Sulfate IV',
    dose: 'Torsades / 氣喘 2 g IV 滴 10 分 · 子癇症 4 g 負荷',
    indication:
      '多型性心室頻脈（Torsades de Pointes）、傳統霧化無效之瀕危重度氣喘發作（平滑肌舒張），以及孕產婦子癇症（Eclampsia）抽搐中止與預防。',
    contra:
      '高血鎂、重度腎衰竭或重症肌無力禁用；輸注過快易引起潮紅、低血壓與深腱反射消失／呼吸抑制，須備妥 Calcium Gluconate 作為拮抗解毒劑。',
    branch: '進階給藥',
    col: 4,
    row: 11.6,
    prereqs: ['adv_pharm'],
    cost: 320,
    effectLabel: '頑強氣喘／心律／子癇症 +7% · 評鑑 +2',
    desc: '橫跨心臟電生理、難治氣喘與產科子癇急症之全能靜脈離子製劑，與隔壁 Calcium Gluconate 互為臨床必備雙璧。',
    bonus: { resp: 0.05, cardiac: 0.05, neuro: 0.04, qual: 2 },
  },
  {
    id: 'calcium_gluconate',
    name: 'Calcium Gluconate 10%',
    dose: '10% 1–3 g（10–30 mL）IV 緩推 2–3 分鐘',
    indication:
      '疑似高血鉀危象（洗腎未透、心電圖高尖 T 波或寬 QRS）、建物倒塌壓砸症候群（Crush）脫困釋壓前心肌保護、鈣通道阻斷劑過量及硫酸鎂中毒拮抗。',
    contra:
      '嚴禁與碳酸氫鈉同管路混合（會產生沉澱堵塞）；毛地黃（Digoxin）中毒慎用；給藥全程連續監測心電圖 QRS 寬度是否收窄，為 RI+D50W 前置。',
    branch: '進階給藥',
    col: 4,
    row: 12.7,
    prereqs: ['adv_pharm'],
    cost: 340,
    effectLabel: '壓砸／高血鉀心肌穩定 +6% · ROSC +2% · RI+D50W 前置',
    desc: '於數分鐘內穩定心肌細胞膜電位，防範壓砸傷患脫困「微笑死亡」與高血鉀致命心律不整，並銜接重症降血鉀 RI+D50W 療法。',
    bonus: { trauma: 0.05, cardiac: 0.05, rosc: 0.02, qual: 2 },
  },
  {
    id: 'cold_chain',
    name: '冷鏈管理',
    dose: '2–8°C 醫療級溫控保冷箱・雲端自動告警',
    indication:
      '提供全血製劑（LTOWB）、神經肌肉阻斷劑（Rocuronium）、溶栓藥物（Alteplase）與胰島素（RI）全程低溫品管，並與血庫建立逾期輪替機制。',
    contra: '車載保冷箱脫離 2–8°C 區間逾容許時限即自動告警標記報廢，嚴禁將溫控失效之血液或生物製劑輸入病患體內。',
    branch: '冷鏈輸血',
    col: 4,
    row: 13.8,
    prereqs: ['adv_pharm'],
    cost: 520,
    reqEquip: 'cooler',
    effectLabel: '解鎖 LTOWB 全血、Rocuronium 與 Alteplase（需保冷箱）',
    desc: '於主力救護車配賦 2–8°C 醫療級恆溫保冷箱與雲端溫度紀錄儀，確保全血與溫敏生物製劑在港都酷暑下維持效價。',
    bonus: { qual: 3 },
  },
  {
    id: 'ketamine',
    name: 'Ketamine',
    dose: '止痛 0.2–0.3 mg/kg IV · 誘導／DSI 1–2 mg/kg',
    indication:
      '重大創傷劇痛（低血壓亦安全）、難治性氣喘輔助支氣管擴張、重度激動危及安全（IM 4 mg/kg）及延遲／快速順序插管誘導（DSI／RSI）。',
    contra: '靜脈推注過快易引發喉頭痙攣或短暫呼吸暫停（止痛劑量應稀釋慢滴 10 分鐘）；須車載管制藥品櫃始得配賦使用。',
    branch: '管制藥品',
    col: 4,
    row: 14.9,
    prereqs: ['ctrl_drug', 'adv_pharm'],
    cost: 360,
    reqEquip: 'ctrlbox',
    effectLabel: '創傷處置 +8% · 氣道 +4% · RSI 前置（需管制藥櫃）',
    desc: '兼具強效止痛與維持呼吸驅動及血壓優勢之解離性麻醉劑，為低血壓創傷病患與延遲順序插管（DSI）首選。',
    bonus: { trauma: 0.08, resp: 0.04, qual: 3 },
  },

  // ═══ Col 5: Critical Care Pharmacology, Blood Products, RSI ═══
  {
    id: 'crit_pharm',
    name: '重症藥理學',
    dose: '升壓微滴定・溶栓・降鉀・呼吸機與延時照護體系',
    indication:
      '整合 ICU 等級到院前危重症治療指引、雙向醫師授權與智慧輸液幫浦藥庫，開啟 ECPR、呼吸機訓練、延時傷患照護與 RI+D50W 降鉀療法。',
    contra: '所有重症用藥須詳實登錄啟動時間、滴定速率與給藥前後生命徵象，並提前通報重度急救責任醫院無縫接手。',
    branch: '重症體系',
    col: 5,
    row: 9.4,
    prereqs: ['adv_pharm', 'prehosp_md'],
    cost: 680,
    effectLabel: '全救護處置 +6% · 解鎖呼吸機／延時照護／RI+D50W／ECPR',
    desc: '整合重症加護級給藥指引與線上醫師雙重確認流程，將移動加護病房延伸至災害與重症第一現場。',
    bonus: { spd: 0.06, qual: 4 },
  },
  {
    id: 'ltowb',
    name: 'LTOWB 低效價全血',
    dose: 'O 型低效價全血 1–2 U 經 39°C 加溫器輸注',
    indication:
      '重大創傷失血性休克（SBP < 70 mmHg，或 SBP < 90 伴 HR > 110／休克指數 SI ≥ 1.0）、創傷性心跳停止復甦或嚴重內出血，優於晶體液稀釋凝血因子。',
    contra:
      '須車載保冷箱搭配 39°C 輸液加溫器（防低體溫三聯徵）；若同步配置血型試劑卡可提前通知院方血庫備血再獲協同增效。',
    branch: '冷鏈輸血',
    col: 5,
    row: 13.2,
    prereqs: ['cold_chain', 'txa'],
    certB: 'phtls',
    cost: 640,
    reqEquip: 'blood_transfusion',
    effectLabel: '創傷處置 +12% · 評鑑 +5（需保冷箱＋加溫器，血型卡加乘）',
    desc: '車載醫療保冷箱搭配可攜式輸液加溫器，於現場即刻啟動低效價 O 型全血復甦，與 TXA 及快速血型試劑卡協同大幅提升重創存活率。',
    bonus: { trauma: 0.12, qual: 5 },
  },
  {
    id: 'rocuronium',
    name: 'Rocuronium',
    dose: '1.2 mg/kg IVP（RSI 快速順序氣管插管）',
    indication:
      '經充分預給氧與鎮靜誘導後之快速順序插管（RSI），用於 GCS ≤ 8 無法保護氣道、嚴重呼吸衰竭、氣道灼傷或重度顱腦外傷。',
    contra:
      '嚴禁未先給鎮靜誘導藥即單獨注射（病患會清醒麻痺）；須車載保冷箱維持 2–8°C 儲運並備妥影像喉頭鏡與連續 EtCO₂。',
    branch: '冷鏈輸血',
    col: 5,
    row: 14.6,
    prereqs: ['cold_chain', 'ketamine'],
    cost: 480,
    reqEquip: 'cooler',
    effectLabel: '呼吸與 OHCA 氣道確立 +6% · ROSC +2%（需保冷箱）',
    desc: '搭配 Ketamine 執行快速順序插管，60 秒內提供理想聲門視野，確保重度昏迷與呼吸衰竭病患之絕對氣道安全。',
    bonus: { resp: 0.06, rosc: 0.02, qual: 3 },
  },

  // ═══ Col 6: Apex Prehospital Critical Care Interventions ═══
  {
    id: 'ecpr',
    name: 'Prehospital ECPR',
    dose: '現場超音波導引動靜脈置管 VA-ECMO 體外循環',
    indication:
      '18–70 歲、有人目擊倒地且即時 CPR、初始可電擊心律（VF／pVT）經標準 ACLS 仍頑強性無脈搏（Refractory OHCA），且預估低灌流時間 < 30–45 分鐘內可轉流者。',
    contra:
      '無目擊或 No-flow > 5–10 分鐘、初始 Asystole、末期不可逆疾病、主動脈剝離或活動性大出血、EtCO₂ 持續 < 10 mmHg 者不符適應症。',
    branch: '重症體系',
    col: 6,
    row: 4.8,
    prereqs: ['prehosp_md', 'crit_pharm', 'tcp'],
    cert: 'acls',
    cost: 1200,
    reqEquip: 'portable_monitor',
    effectLabel: 'OHCA ROSC +14% · 評鑑 +6（需複合監視器）',
    desc: '由到院前醫師與重度責任醫院葉克膜小組聯動，對頑強性心室顫動 OHCA 現場即刻建立體外維生循環，改寫無心跳病患存活極限。',
    bonus: { rosc: 0.14, cardiac: 0.06, qual: 6 },
  },
  {
    id: 'norepi',
    name: 'Norepinephrine',
    dose: '0.05–0.3 mcg/kg/min 輸液幫浦微量滴定',
    indication:
      'ROSC 後持續低血壓（SBP < 90 或 MAP < 65 mmHg）、輸液復甦後仍低血壓之敗血性休克或心因性休克，維持腦與冠狀動脈灌流。',
    contra:
      '失血性休克應優先止血與輸血（LTOWB）而非單靠升壓；周邊靜脈輸注須選近端大靜脈（肘窩以上）且每 10 分鐘檢視穿刺點防外滲壞死。',
    branch: '重症體系',
    col: 6,
    row: 6.1,
    prereqs: ['crit_pharm'],
    cost: 520,
    effectLabel: 'OHCA ROSC +4% · 危急處置 +6%',
    desc: '以微量輸液幫浦精準滴定正腎上腺素，維持平均動脈壓 MAP ≥ 65 mmHg，避免 ROSC 病患於轉送途中再次心跳停止。',
    bonus: { rosc: 0.04, cardiac: 0.06, spd: 0.03 },
  },
  {
    id: 'alteplase',
    name: 'Alteplase (rt-PA)',
    dose: '0.9 mg/kg（上限 90 mg；10% IVP，90% 滴 60 分）',
    indication:
      '行動中風治療車（MSU）車載頭部 CT 排除顱內出血後，確認急性缺血性腦中風（最後正常時間 LKW ≤ 4.5 小時）具失能風險並經遠距神經內科核准。',
    contra:
      '未做腦部 CT 排除出血絕對禁用；近 3 個月內重大腦傷／中風／顱內手術、活動性內出血、血壓無法控制於 < 185/110 mmHg 或服用抗凝血劑者禁用。',
    branch: '重症體系',
    col: 6,
    row: 7.4,
    prereqs: ['crit_pharm', 'cold_chain'],
    cost: 780,
    reqEquip: 'cooler',
    effectLabel: '腦中風處置 +14% · 救護評鑑 +5（需保冷箱）',
    desc: '結合行動中風影像與遠距神經內科會診，於發病黃金期即刻啟動 rt-PA 血栓溶解治療，大幅減少中風失能後遺症。',
    bonus: { stroke: 0.14, neuro: 0.06, qual: 5 },
  },
  {
    id: 'abx_steward',
    name: '抗生素管理計畫',
    dose: '無菌血瓶採檢兩套後即刻給予首劑廣效抗生素',
    indication:
      '疑似嚴重敗血症／敗血性休克（高燒或低體溫、意識改變、SBP < 90、qSOFA ≥ 2 或指尖乳酸升高）且後送時間較長者，落實黃金一小時抗感染處置。',
    contra: '給藥前須先完成無菌血液培養採檢避免干擾院內致病菌判讀，並確實核對 β-lactam 類抗生素嚴重過敏史。',
    branch: '重症體系',
    col: 6,
    row: 8.7,
    prereqs: ['crit_pharm'],
    cost: 460,
    effectLabel: '全救護處置 +5% · 救護評鑑 +4',
    desc: '建立到院前敗血症篩檢、無菌血液培養採檢與首劑廣效抗生素給予流程，並與醫院感染科無縫銜接抗藥性監測。',
    bonus: { spd: 0.05, qual: 4 },
  },
  {
    id: 'vent_train',
    name: '攜帶型呼吸機訓練',
    dose: '肺保護通氣 VT 6–8 mL/kg · PEEP 5–12 · 波形 EtCO₂ 監控',
    indication:
      '完成氣管內管插管（OHCA ROSC、重度顱腦傷、ARDS、氣喘重積）或重症跨院轉診個案，以精準機械通氣取代人工甦醒球過度通氣。',
    contra:
      '嚴密監控氣道峰壓（Ppeak）與吐氣末二氧化碳（防 Auto-PEEP 致氣胸與低血壓）；需救護車裝配攜帶型呼吸機（CMV／多模式）方可實施。',
    branch: '重症體系',
    col: 6,
    row: 10.0,
    prereqs: ['crit_pharm'],
    cost: 540,
    reqEquip: 'vent',
    effectLabel: '呼吸與 ROSC 處置 +10% · ROSC +3%（需攜帶呼吸機）',
    desc: '建立 ICU 等級到院前肺保護機械通氣訓練，杜絕手捏 BVM 過度通氣降低腦血流之弊端，並顯著穩定插管後轉送之血氧與酸鹼平衡。',
    bonus: { resp: 0.1, rosc: 0.03, qual: 4 },
  },
  {
    id: 'pfc_care',
    name: '延時傷患照護 (PFC)',
    dose: '受困／災難 > 2 小時持續復甦・保溫・電解質與壓砸管理',
    indication:
      '地震倒塌受困、偏遠山域水域搜救或大型災害後送受阻時，於現場執行長時程復甦、溫熱輸液維持體溫、鎮痛鎮靜循環監測與壓砸傷預處理。',
    contra: '延時照護須精算氧氣、電池、止血敷料與加溫輸液存量並定期向醫療指揮官回報，切忌在無脫困計畫下耗盡核心藥材。',
    branch: '重症體系',
    col: 6,
    row: 11.3,
    prereqs: ['crit_pharm'],
    cost: 580,
    reqEquip: 'fluidwarmer',
    effectLabel: '重大創傷與長時處置 +10% · 評鑑 +5（需輸液加溫器）',
    desc: '導入軍民通用 Prolonged Field Care 規範，讓特搜與高級救護組在建物坍塌或交通中斷的極端環境下，仍能維持重症傷患數小時生命線。',
    bonus: { trauma: 0.1, spd: 0.05, qual: 5 },
  },
  {
    id: 'ri_d50w',
    name: 'RI + D50W 高血鉀降鉀',
    dose: '正規胰島素 RI 10 U IVP + D50W 50 mL（25 g）IV',
    indication:
      '先以 Calcium Gluconate 穩定心肌後，針對嚴重高血鉀（洗腎未透、壓砸症候群脫困、心電圖寬 QRS／正弦波）迅速將血鉀移入細胞內降低致命心律不整風險。',
    contra:
      '給藥前必測指尖血糖（若原始血糖 > 250 mg/dL 可減量或暫緩 D50W），之後每 15–30 分鐘複測血糖防延遲性低血糖；正規胰島素需車載保冷箱儲運。',
    branch: '重症體系',
    col: 6,
    row: 12.7,
    prereqs: ['calcium_gluconate', 'crit_pharm'],
    cost: 490,
    reqEquip: 'cooler',
    effectLabel: '壓砸／高血鉀／OHCA +8% · ROSC +3%（需保冷箱）',
    desc: '結合鈣劑心肌保護與重症藥理之黃金高血鉀處置：15 分鐘內啟動鈉鉀幫浦降血鉀，徹底補齊倒塌壓砸與洗腎危急個案的最後一塊拼圖。',
    bonus: { trauma: 0.06, cardiac: 0.06, rosc: 0.03, qual: 4 },
  },
  {
    id: 'tor',
    name: 'TOR 終止急救認定',
    dose: 'BLS／ALS 終止急救規則（TOR）＋ 線上醫療指導醫師確認',
    indication:
      '非創傷性 OHCA 經 EMT-P 完整高級救命術仍無 ROSC、全程為不可電擊心律且未經 AED 電擊者，經線上醫療指導醫師確認後於現場終止急救。',
    contra:
      '可電擊心律、曾 ROSC、創傷、溺水、低體溫、懷孕、兒童或疑似中毒者不適用；終止後須通報警方相驗並提供家屬悲傷支持。',
    branch: '制度品管',
    col: 7,
    row: 6,
    prereqs: ['prehosp_md'],
    cert: 'acls',
    cost: 420,
    effectLabel: '符合條件之 OHCA 現場終止急救，救護車免送醫、提早歸隊',
    desc: '依國際 TOR 規則建立到院前終止急救流程：無效醫療不再佔用救護車與急救室，救護人員可陪伴家屬並通報警方相驗。執行比例依現場 ACLS 持證比例。',
    bonus: {},
  },
];

/** 依 ID 查詢科技樹節點 */
function emsProtoNode(id) {
  return EMS_PROTO_TREE.find((n) => n.id === id) || null;
}

/** 檢查單一救護車輛是否具備指定的必要車載器材 */
function emsUnitHasEquip(u, reqKey) {
  if (!reqKey) return true;
  const spec = EMS_EQUIP_REQS[reqKey];
  if (!spec) return true;
  if (!u || (u.code !== '91' && u.code !== '95' && u.code !== '99')) return false;
  return spec.check(u);
}

/** 統計全市救護車隊（91 / 95 / 99）對此器材的裝配就緒數 */
function emsFleetEquipStats(reqKey) {
  const units = (S && Array.isArray(S.units) ? S.units : []).filter(
    (u) => u.code === '91' || u.code === '95' || u.code === '99',
  );
  if (!reqKey) return { ready: units.length, total: units.length };
  let ready = 0;
  for (const u of units) {
    if (emsUnitHasEquip(u, reqKey)) ready++;
  }
  return { ready, total: units.length };
}

/** 檢查某案件現場（或傳入車組）是否至少有一輛救護車配備所需器材 */
function emsCaseHasEquip(inc, reqKey, unitsOpt) {
  if (!reqKey) return true;
  const list = Array.isArray(unitsOpt) ? unitsOpt : typeof onScene === 'function' && inc ? onScene(inc) : [];
  for (const u of list) {
    if (emsUnitHasEquip(u, reqKey)) return true;
  }
  return false;
}

/** 確保 S.emsProto 已初始化（含預設已解鎖之 ACLS、Epinephrine 1mg #1 IVP、Amiodarone 150mg #2 IVP） */
function emsProtoEnsure() {
  if (!S.emsProto || typeof S.emsProto !== 'object') {
    S.emsProto = { unlocked: {} };
  }
  if (!S.emsProto.unlocked || typeof S.emsProto.unlocked !== 'object') {
    S.emsProto.unlocked = {};
  }
  const U = S.emsProto.unlocked;
  // 舊存檔（單一層次）：已核定的一律視為第二層預立醫囑
  if (!S.emsProto.lv2) {
    for (const k in U) if (U[k]) U[k] = 2;
    S.emsProto.lv2 = 1;
  }
  for (const n of EMS_PROTO_TREE) {
    if (n.defaultUnlocked && !U[n.id]) U[n.id] = 2;
  }
  return S.emsProto;
}

/**
 * 須經線上醫療指導階段的醫囑：有現場給藥／處置（EMS_ORDER_IND），且不是到院前醫師制度本身或其後續項目
 * （到院前醫師之後的重症項目由醫師在場或視訊授權，不受線上醫療指導影響）
 * （EMS_ORDER_IND 在檔案後段定義，第一次用到時才計算）
 * @returns {Set<string>}
 */
let EMS_OLMC_CACHE = /** @type {Set<string> | null} */ (null);
function emsOlmcIds() {
  if (EMS_OLMC_CACHE) return EMS_OLMC_CACHE;
  const after = new Set(['prehosp_md']);
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of EMS_PROTO_TREE)
      if (!after.has(n.id) && n.prereqs.some((p) => after.has(p))) {
        after.add(n.id);
        grew = true;
      }
  }
  const out = new Set();
  for (const n of EMS_PROTO_TREE) if (EMS_ORDER_IND[n.id] && !after.has(n.id) && !n.defaultUnlocked) out.add(n.id);
  EMS_OLMC_CACHE = out;
  return out;
}
/** 由線上醫療指導升級為預立醫囑的費用比例（相對於首次核定費用） */
const EMS_STANDING_COST = 0.6;

/** 醫囑層次：0 未核定、1 線上醫療指導（現場 EMT-P 須電話請示醫師）、2 預立醫囑 @param {string} id */
function emsProtoLv(id) {
  const v = emsProtoEnsure().unlocked[id];
  return v ? (v >= 2 || !emsOlmcIds().has(id) ? 2 : 1) : 0;
}
/** 下一階段的費用（已是預立醫囑回傳 0） @param {string} id */
function emsProtoNextCost(id) {
  const n = emsProtoNode(id);
  if (!n) return 0;
  const lv = emsProtoLv(id);
  if (lv === 0) return n.cost;
  if (lv === 1) return Math.max(10, Math.round((n.cost * EMS_STANDING_COST) / 10) * 10);
  return 0;
}

/** 檢查指定預立醫療節點是否已解鎖 */
function emsProtoHas(id) {
  return !!emsProtoEnsure().unlocked[id];
}

/** 檢查指定節點是否滿足前置條件並可解鎖 */
function emsProtoStatus(id) {
  const n = emsProtoNode(id);
  if (!n) return { state: 'missing', missing: [], canAfford: false };
  const lv = emsProtoLv(id);
  if (lv === 2) return { state: 'unlocked', missing: [], canAfford: true };
  // 已在線上醫療指導階段：可再升級為預立醫囑
  if (lv === 1) return { state: 'olmc', missing: [], canAfford: S.money >= emsProtoNextCost(id) };
  const missing = n.prereqs.filter((pid) => !emsProtoHas(pid));
  const canAfford = S.money >= n.cost;
  if (missing.length) return { state: 'locked', missing, canAfford };
  if (n.cert && typeof certOpened === 'function' && !certOpened(n.cert))
    return { state: 'locked', missing: [], canAfford, cert: n.cert };
  return { state: 'available', missing: [], canAfford };
}

/** 解鎖預立醫囑節點（驗證前置與經費，成功回傳空字串，否則回傳錯誤訊息） */
function emsProtoUnlock(id) {
  const n = emsProtoNode(id);
  if (!n) return '找不到指定的預立醫囑項目';
  const st = emsProtoStatus(id);
  if (st.state === 'unlocked') return '此項目已核定為預立醫囑';
  if (st.state === 'olmc') {
    const c2 = emsProtoNextCost(id);
    if (S.money < c2) return '經費不足（需 ' + fmtMoney(c2) + '）';
    S.money -= c2;
    if (typeof acctLog === 'function') acctLog('gear', -c2);
    emsProtoEnsure().unlocked[n.id] = 2;
    msg = '「' + n.name + '」升級為預立醫囑：EMT-P 依標準流程直接執行，不再逐案電話請示醫師';
    if (typeof uiToast === 'function') uiToast('預立醫囑上線', n.name + ' · 免線上請示', 'ok');
    return '';
  }
  if (st.state === 'locked' && st.cert)
    return '須先於訓練中心開辦「' + (CERT_BY[st.cert] ? CERT_BY[st.cert].full : st.cert) + '」課程';
  if (st.state === 'locked') {
    const names = st.missing
      .map((pid) => {
        const p = emsProtoNode(pid);
        return p ? p.name : pid;
      })
      .join('、');
    return '尚未完成前置項目：' + names;
  }
  if (S.money < n.cost) return '經費不足（需 ' + fmtMoney(n.cost) + '）';
  S.money -= n.cost;
  if (typeof acctLog === 'function') acctLog('gear', -n.cost);
  const olmc = emsOlmcIds().has(n.id);
  emsProtoEnsure().unlocked[n.id] = olmc ? 1 : 2;
  const eqNote =
    n.reqEquip && emsFleetEquipStats(n.reqEquip).ready === 0 && EMS_EQUIP_REQS[n.reqEquip]
      ? '（提醒：請至車輛改裝為救護車配賦「' + EMS_EQUIP_REQS[n.reqEquip].short + '」方可於現場啟動）'
      : '';
  const rk = EMS_ORDER_RISK[n.id];
  const sk = emsSkillEnsure().skill;
  const skNote =
    rk && rk[1] > sk
      ? '（警告：全市 EMT-P 能力值 ' + Math.round(sk) + ' 低於本項建議門檻 ' + rk[1] + '，未加強教育訓練前容易出錯）'
      : '';
  msg =
    (olmc ? '已核定線上醫療指導：「' : '已核定預立醫囑：「') +
    n.name +
    '」（' +
    n.dose +
    '）' +
    (olmc ? '；現場 EMT-P 須電話請示醫師後執行，可再升級為預立醫囑' : '') +
    eqNote +
    skNote;
  if (typeof uiToast === 'function')
    uiToast(
      olmc ? '線上醫療指導上線' : '預立醫囑上線',
      n.name + (eqNote ? ' · 需車載' + EMS_EQUIP_REQS[n.reqEquip].short : ' · ' + n.effectLabel),
      'ok',
    );
  return '';
}

/** 統計已解鎖的預立醫囑理論加總加成（預設 3 項基礎項均為 0，確保未研發時零飄移） */
function emsProtoEffects() {
  const u = emsProtoEnsure().unlocked;
  let spd = 0;
  let rosc = 0;
  let qual = 0;
  let trauma = 0;
  let resp = 0;
  let cardiac = 0;
  let stroke = 0;
  let neuro = 0;
  let count = 0;
  for (const n of EMS_PROTO_TREE) {
    if (!u[n.id]) continue;
    count++;
    const b = n.bonus || {};
    spd += b.spd || 0;
    rosc += b.rosc || 0;
    qual += b.qual || 0;
    trauma += b.trauma || 0;
    resp += b.resp || 0;
    cardiac += b.cardiac || 0;
    stroke += b.stroke || 0;
    neuro += b.neuro || 0;
  }
  return {
    count,
    total: EMS_PROTO_TREE.length,
    // 顯示用：套用單案上限後的最大可能值（實際依病況、器材與 EMT-P 能力而定）
    spdMult: 1 + Math.min(EMS_SYS_SPD_CAP + EMS_ORDER_SPD_CAP, spd),
    roscBonus: Math.min(EMS_ROSC_CAP, rosc),
    qualBonus: qual,
    traumaMult: 1 + trauma,
    respMult: 1 + resp,
    cardiacMult: 1 + cardiac,
    strokeMult: 1 + stroke,
    neuroMult: 1 + neuro,
  };
}

// ═══════════════════════════════════════════════════════════════
// 預立醫囑適應症：病況標籤 → 醫囑（取代關鍵字粗分類，避免「發燒」被當燒燙傷、「血壓」被當壓砸傷）
// 主訴標籤、差分禁忌與初判誤讀見 ems-dx.js
// ═══════════════════════════════════════════════════════════════

/** 病況標籤 → 預立醫囑分科（決定吃哪一項分科加成） */
const EMS_TAG_CAT = {
  acs: 'cardiac',
  brady: 'cardiac',
  svt: 'cardiac',
  arrhythmia: 'cardiac',
  afib: 'cardiac',
  wct: 'cardiac',
  preex: 'cardiac',
  avbHigh: 'cardiac',
  wellens: 'cardiac',
  pe: 'cardiac',
  ccbOd: 'cardiac',
  bbOd: 'cardiac',
  bradykinin: 'resp',
  eps: 'neuro',
  bzd: 'neuro',
  shock: 'cardiac',
  pulmEdema: 'cardiac',
  asthma: 'resp',
  anaphylaxis: 'resp',
  allergy: 'resp',
  airway: 'resp',
  croup: 'resp',
  pneumonia: 'resp',
  toxInhal: 'resp',
  rsi: 'resp',
  traumaMajor: 'trauma',
  fracture: 'trauma',
  fractureMajor: 'trauma',
  hemorrhage: 'trauma',
  medBleed: 'trauma',
  chest: 'trauma',
  chestShock: 'trauma',
  crush: 'trauma',
  burn: 'trauma',
  pain: 'trauma',
  traumaArrest: 'trauma',
  stroke: 'stroke',
  seizure: 'neuro',
  hypogly: 'neuro',
  opioid: 'neuro',
  agitation: 'neuro',
  altered: 'neuro',
  hyperk: 'neuro',
  ohca: 'cardiac',
  shockable: 'cardiac',
  rosc: 'cardiac',
  crit: 'cardiac',
  eclampsia: 'neuro',
  opPest: 'neuro',
  paraquat: 'resp',
  snHemo: 'trauma',
  snNeuro: 'resp',
  heatstroke: 'neuro',
  dcs: 'resp',
  age: 'stroke',
  sympath: 'neuro',
  thyroid: 'cardiac',
  adrenal: 'cardiac',
  hhs: 'neuro',
  withdrawal: 'neuro',
  infx: 'resp',
};

/**
 * 預立醫囑適應症：tags 任一符合才給；minLv 為最低病況等級；bls 為中級救護技術員即可執行（其餘須 EMT-P）
 * @type {Record<string, { tags: string[], minLv?: number, bls?: boolean }>}
 */
const EMS_ORDER_IND = {
  epi_ohca: { tags: ['ohca'] },
  amio_arr: { tags: ['shockable'] },
  manual_defib: { tags: ['shockable'] },
  ecpr: { tags: ['shockable'] },
  norepi: { tags: ['rosc', 'sepsis'], minLv: 1 },
  vent_train: { tags: ['ohca', 'rsi'] },
  rocuronium: { tags: ['rsi'], minLv: 1 },
  stemi_read: { tags: ['acs'] },
  aspirin_po: { tags: ['acs'], bls: true },
  ntg_sl: { tags: ['acs', 'pulmEdema'] },
  prasugrel: { tags: ['acs'], minLv: 1 },
  atropine_iv: { tags: ['brady', 'opPest'] },
  adenosine_iv: { tags: ['svt'] },
  sync_cardio: { tags: ['arrhythmia', 'svt'], minLv: 1 },
  tcp: { tags: ['brady'], minLv: 1 },
  magnesium_sulfate: { tags: ['asthma', 'arrhythmia', 'eclampsia'] },
  rush_pocus: { tags: ['shock'], minLv: 1 },
  combivent: { tags: ['asthma', 'pneumonia'] },
  epi_im: { tags: ['anaphylaxis'] },
  dexamethasone: { tags: ['asthma', 'anaphylaxis', 'allergy', 'croup', 'adrenal'] },
  cpap_bipap: { tags: ['pulmEdema', 'pneumonia'] },
  hfnc: { tags: ['pulmEdema', 'pneumonia', 'toxInhal'] },
  blue_pocus: { tags: ['pulmEdema', 'pneumonia', 'chest'] },
  efast: { tags: ['traumaMajor', 'chest'] },
  txa: { tags: ['hemorrhage', 'traumaArrest'], minLv: 1 },
  needle_decomp: { tags: ['chest', 'traumaArrest'], minLv: 1 },
  finger_decomp: { tags: ['chestShock', 'traumaArrest'], minLv: 1 },
  ltowb: { tags: ['hemorrhage', 'medBleed', 'traumaArrest'], minLv: 1 },
  calcium_gluconate: { tags: ['hyperk', 'ccbOd', 'bbOd'] },
  ri_d50w: { tags: ['hyperk', 'ccbOd'] },
  tramadol: { tags: ['fracture', 'pain'] },
  ketamine: { tags: ['fractureMajor', 'traumaMajor', 'burn', 'crush'], minLv: 1 },
  pfc_care: { tags: ['traumaMajor', 'crush', 'burn'], minLv: 1 },
  acetaminophen: { tags: ['fever', 'pain', 'burn'] },
  d50w_gluc: { tags: ['hypogly', 'altered'] },
  naloxone: { tags: ['opioid'] },
  midazolam: { tags: ['seizure', 'agitation'] },
  haloperidol: { tags: ['agitation'] },
  alteplase: { tags: ['stroke'], minLv: 1 },
  metoclopramide: { tags: ['gi'] },
  abx_steward: { tags: ['sepsis'] },
  prehosp_md: { tags: ['crit'] },
};

/** 線上醫療指導：每項請示醫師造成的處置效率損失（現場等醫師回電） */
const EMS_OLMC_SLOW = 0.03;
/** 線上醫療指導：能力不足（低於建議門檻）時，醫師把關讓失誤率降為幾成 */
const EMS_OLMC_ERR = 0.35;
/** 單案預立醫囑處置加成上限、系統訓練加成上限與 ROSC 加成上限 */
const EMS_ORDER_SPD_CAP = 0.25;
const EMS_SYS_SPD_CAP = 0.15;
const EMS_ROSC_CAP = 0.2;

/** 無 MED 診斷時的保守分類（整詞比對，不再用「燒／壓／傷」單字） */
/** @type {Array<[RegExp, string]>} */
const EMS_TAG_FALLBACK = [
  [/心肌梗塞|胸痛|冠心症/, 'acs'],
  [/中風|偏癱|口齒不清/, 'stroke'],
  [/氣喘|哮喘/, 'asthma'],
  [/過敏性休克|蜂螫/, 'anaphylaxis'],
  [/肺水腫/, 'pulmEdema'],
  [/異物梗塞|噎/, 'airway'],
  [/癲癇|抽搐/, 'seizure'],
  [/低血糖/, 'hypogly'],
  [/藥物過量|鴉片/, 'opioid'],
  [/燒燙傷|燙傷|燒傷/, 'burn'],
  [/骨折/, 'fracture'],
  [/壓砸|重物壓/, 'crush'],
  [/大出血|出血性休克/, 'hemorrhage'],
  [/氣胸/, 'chest'],
  [/敗血/, 'sepsis'],
  [/發燒|高燒|發熱/, 'fever'],
  [/嘔吐|腹痛|腸胃/, 'gi'],
  [/躁動|精神|情緒激動/, 'agitation'],
  [/一氧化碳|硫化氫|中毒/, 'toxInhal'],
];

/** 依 MED 診斷與 OHCA 狀態推定病況等級與標籤（零 rng() 呼叫） */
function emsCaseTags(inc) {
  /** @type {Set<string>} */
  const tags = new Set();
  if (!inc || !inc.pm) return { lv: 0, tags, dead: false };
  const pm = inc.pm;
  const M = pm.cc !== undefined && typeof MED !== 'undefined' ? MED[pm.cc] : null;
  const Kd = typeof KIND !== 'undefined' ? KIND[inc.k] : null;
  const dead = !!(pm.dead || (M && M.dead && /明顯死亡/.test(M.imp || '')) || inc.k === 'doa' || inc.k === 'doacrime');
  let lv = M ? M.lv || 0 : (Kd && Kd.lv) || 0;
  if (pm.als && lv < 1) lv = 1;
  if (dead) return { lv: 0, tags, dead: true };
  if (pm.ohca) {
    lv = 2;
    tags.add('ohca');
    if (pm.ohcaShockable) tags.add('shockable');
    if (pm.ohcaRosc) tags.add('rosc');
    if (inc.k === 'traumaohca' || (M && /創傷/.test(M.imp || ''))) tags.add('traumaArrest');
  } else if (M && EMS_MED_TAGS[M.imp]) {
    for (const t of EMS_MED_TAGS[M.imp]) tags.add(t);
  } else {
    const txt = (M ? M.n + ' ' + M.imp : '') + ' ' + (inc.nm || '') + ' ' + (Kd ? Kd.n || '' : '');
    for (const [re, t] of EMS_TAG_FALLBACK) if (re.test(txt)) tags.add(t);
  }
  if (lv >= 1 || (typeof isEmsCritical === 'function' && isEmsCritical(inc))) tags.add('crit');
  return { lv, tags, dead };
}

/** 現場是否有可執行預立醫囑的 EMT-P（鳳凰義消補位之三人編組不算，車上並無高級救護技術員） */
function emsCaseHasParamedic(units) {
  return units.some(
    (u) => (u.code === '91' || u.code === '95' || u.code === '99') && u.tp && !u.volEms && u.st !== 'idle',
  );
}

/** 單一醫囑節點對本案的加成：取符合標籤所屬分科之最大分科加成，否則退回節點 spd */
function emsOrderGain(n, matched) {
  const b = n.bonus || {};
  let g = 0;
  for (const t of matched) {
    const c = EMS_TAG_CAT[t];
    if (c && b[c]) g = Math.max(g, b[c]);
  }
  if (!g) g = b.spd || 0.02;
  return g;
}

/** 依現場救護車硬體與 EMT-P 實際配置計算本案 OHCA ROSC 加成（未符適應症、缺硬體或無 EMT-P 皆不生效） */
function emsCaseRoscBonus(inc, unitsOpt) {
  const ap = emsAppliedOrders(inc, unitsOpt);
  return ap.rosc;
}

/** 依救護案件病況、現場硬體與 EMT-P 計算本案實際生效的預立醫囑、缺件清單與處置倍率（零 rng() 呼叫） */
function emsAppliedOrders(inc, unitsOpt) {
  const empty = {
    orders: [],
    ids: [],
    missingEquip: [],
    noMedic: [],
    mult: 1,
    rosc: 0,
    qual: 0,
    tags: [],
    lv: 0,
    held: [],
    ciGiven: [],
    misHeld: [],
    missed: [],
    read: { dx: '', read: '', mis: false, rev: false, need: [], src: '' },
    peds: false,
  };
  if (!inc || !inc.pm) return empty;
  const units = Array.isArray(unitsOpt) ? unitsOpt : typeof onScene === 'function' ? onScene(inc) : [];
  const ct = emsCaseTags(inc);
  if (ct.dead) return Object.assign({}, empty, { lv: 0 });
  const unlocked = emsProtoEnsure().unlocked;
  const medic = emsCaseHasParamedic(units);
  const skill = emsSkillEnsure().skill;
  /** @type {string[]} */
  const orders = [];
  /** @type {string[]} */
  const ids = [];
  /** @type {Array<{ id: string, name: string, equip: string }>} */
  const missingEquip = [];
  /** @type {string[]} */
  const noMedic = [];
  let extra = 0;
  let rosc = 0;
  let qual = 0;
  const rd = emsDxRead(inc, units);
  const readTags = rd.read !== rd.dx && EMS_DX_READ_TAGS[rd.read] ? new Set(EMS_DX_READ_TAGS[rd.read]) : ct.tags;
  const ci = emsCaseCi(ct.tags, readTags, emsCaseSbp(inc));
  /** @type {string[]} */
  const held = [];
  /** @type {string[]} */
  const misHeld = [];
  /** @type {string[]} */
  const missed = [];
  /** @type {Array<{ id: string, name: string, sev: number, why: string }>} */
  const ciGiven = [];
  /** @type {string[]} 線上醫療指導：電話請示醫師後才執行的項目 */
  const olmc = [];

  for (const n of EMS_PROTO_TREE) {
    const ind = EMS_ORDER_IND[n.id];
    if (!ind || !unlocked[n.id]) continue;
    if ((ind.minLv || 0) > ct.lv) continue;
    // 現場依判讀結果給藥：誤讀時會漏掉真正該給的（例如過敏性休克看成蕁麻疹，沒給腎上腺素）
    const matched = ind.tags.filter((t) => readTags.has(t));
    if (!matched.length) {
      if (readTags !== ct.tags && ind.tags.some((t) => ct.tags.has(t))) missed.push(n.name);
      continue;
    }
    if (n.reqEquip && !emsCaseHasEquip(inc, n.reqEquip, units)) {
      const eq = EMS_EQUIP_REQS[n.reqEquip];
      missingEquip.push({ id: n.id, name: n.name, equip: eq ? eq.short : n.reqEquip });
      continue;
    }
    // 只有 EMT-2 時：醫療指導醫師群組判讀為急性心肌梗塞後，依流程協助給予 NTG
    const teleNtg = n.id === 'ntg_sl' && rd.src === 'tele';
    if (!ind.bls && !medic && !teleNtg) {
      noMedic.push(n.name);
      continue;
    }
    const ban = ci[n.id];
    if (ban) {
      // 判讀看出禁忌就避開；漏看就照一般流程給了（無加成，結案判定失誤）；誤讀出不存在的禁忌則白白暫緩
      if (ban.real && ban.seen) held.push(n.name);
      else if (ban.real) ciGiven.push({ id: n.id, name: n.name, sev: ban.sev, why: ban.why });
      else misHeld.push(n.name);
      if (ban.real || ban.seen) continue;
    }
    ids.push(n.id);
    orders.push(n.name);
    // 熟練度：EMT-P 能力值低於本項門檻時效果打折（0.3～1.2 倍）
    const rk = EMS_ORDER_RISK[n.id];
    let prof = rk ? Math.max(0.3, Math.min(1.2, 0.5 + (skill - rk[1]) / 50)) : 1;
    // 證照：開放門檻證照依現場持證比例 0.5～1 倍；加成證照最多 +25%
    if (typeof certCaseF === 'function') prof *= certCaseF(n.cert || n.certB, units, !n.cert);
    // 線上醫療指導：等醫師回覆才執行，處置延後（效益打六折），每項再多花一些現場時間
    let og = 1;
    if (unlocked[n.id] === 1 && emsOlmcIds().has(n.id)) {
      olmc.push(n.name);
      og = 0.6;
    }
    extra += emsOrderGain(n, matched) * prof * og;
    if (ct.tags.has('ohca') && n.bonus && n.bonus.rosc) rosc += n.bonus.rosc * prof;
    qual += (n.bonus && n.bonus.qual) || 0;
  }

  // 輸注全血時同步補鈣（大量輸血檸檬酸鹽螯合）
  if (ids.includes('ltowb') && unlocked.calcium_gluconate && !ids.includes('calcium_gluconate') && medic) {
    const n = emsProtoNode('calcium_gluconate');
    if (n) {
      ids.push(n.id);
      orders.push(n.name);
      extra += 0.02;
    }
  }
  // 快速血型試劑卡與 LTOWB 全血輸注協同加成
  if (
    ids.includes('ltowb') &&
    units.some(
      (u) =>
        (u.vstats && u.vstats.bloodTypeOn) ||
        (u.cfg &&
          Array.isArray(u.cfg.items) &&
          u.cfg.items.some((it) => it.slot === 'bloodtype' && it.tier !== 'none')),
    )
  ) {
    extra += 0.03;
    orders.push('快速血型定型協同');
  }

  // 系統面訓練（診斷學、藥理學、管制藥品、冷鏈等非給藥節點）：須有 EMT-P 到場才發揮
  let sys = 0;
  if (medic) {
    for (const n of EMS_PROTO_TREE) {
      if (EMS_ORDER_IND[n.id] || !unlocked[n.id] || !n.bonus) continue;
      if (n.reqEquip && !emsCaseHasEquip(inc, n.reqEquip, units)) continue;
      sys += n.bonus.spd || 0;
      qual += n.bonus.qual || 0;
    }
  }

  return {
    orders,
    ids,
    missingEquip,
    noMedic,
    mult: Math.max(
      0.85,
      1 + Math.min(EMS_SYS_SPD_CAP, sys) + Math.min(EMS_ORDER_SPD_CAP, extra) - olmc.length * EMS_OLMC_SLOW,
    ),
    olmc,
    rosc: Math.min(EMS_ROSC_CAP, rosc),
    qual,
    tags: Array.from(ct.tags),
    lv: ct.lv,
    held,
    ciGiven,
    misHeld,
    missed,
    read: rd,
    peds: /^p/.test(rd.dx),
  };
}

// ═══════════════════════════════════════════════════════════════
// EMT-P 全市能力值：教育訓練投入 vs. 已核定醫囑的訓練負擔；能力不足時給藥／處置出錯，嚴重者國賠
// ═══════════════════════════════════════════════════════════════

/** 各醫囑的失誤嚴重度（1 輕微～5 致命）與安全執行之建議能力門檻 */
const EMS_ORDER_RISK = {
  epi_ohca: [1, 20],
  amio_arr: [2, 35],
  manual_defib: [3, 50],
  ecpr: [5, 90],
  norepi: [4, 70],
  vent_train: [4, 70],
  rocuronium: [5, 85],
  stemi_read: [2, 40],
  aspirin_po: [1, 15],
  ntg_sl: [3, 45],
  prasugrel: [3, 55],
  atropine_iv: [2, 40],
  adenosine_iv: [3, 55],
  sync_cardio: [4, 65],
  tcp: [4, 65],
  magnesium_sulfate: [3, 50],
  rush_pocus: [2, 55],
  combivent: [1, 20],
  epi_im: [2, 35],
  dexamethasone: [1, 25],
  cpap_bipap: [3, 50],
  hfnc: [2, 45],
  blue_pocus: [2, 55],
  efast: [2, 55],
  txa: [2, 40],
  needle_decomp: [4, 60],
  finger_decomp: [5, 75],
  ltowb: [4, 70],
  calcium_gluconate: [3, 55],
  ri_d50w: [4, 70],
  tramadol: [2, 40],
  ketamine: [4, 60],
  pfc_care: [3, 60],
  acetaminophen: [1, 20],
  d50w_gluc: [2, 30],
  naloxone: [2, 30],
  midazolam: [4, 60],
  haloperidol: [3, 55],
  alteplase: [5, 85],
  metoclopramide: [1, 25],
  abx_steward: [2, 50],
  prehosp_md: [0, 0],
};

/** 教育訓練等級（每日經費） */
const EMS_TRAIN_LV = [
  { n: '無專案訓練', d: '僅法定最低時數，能力逐日退化', cost: 0 },
  { n: '年度複訓', d: '每年集中複訓與筆試', cost: 25 },
  { n: '季度情境模擬', d: '每季高擬真情境演練與個案回饋', cost: 60 },
  { n: '月度高擬真訓練', d: '每月 SimMan 演練＋品管個案討論', cost: 110 },
  { n: '專責教官制度', d: '各大隊專責教官、隨車督導與線上醫療指導回饋', cost: 180 },
];

/** 確保能力值狀態（舊存檔補預設） */
function emsSkillEnsure() {
  const P = emsProtoEnsure();
  if (typeof P.skill !== 'number') P.skill = 50;
  if (typeof P.train !== 'number') P.train = 0;
  if (!P.err || typeof P.err !== 'object') P.err = { minor: 0, mod: 0, sev: 0, paid: 0 };
  return P;
}

/** 已核定醫囑之訓練負擔（各醫囑失誤嚴重度加總） */
function emsSkillBurden() {
  const u = emsProtoEnsure().unlocked;
  let b = 0;
  for (const id in EMS_ORDER_RISK) if (u[id]) b += EMS_ORDER_RISK[id][0];
  return b;
}

/** 依訓練等級與醫囑負擔推算能力值趨近目標 */
function emsSkillTarget() {
  const P = emsSkillEnsure();
  const tr = Math.max(0, Math.min(EMS_TRAIN_LV.length - 1, P.train | 0));
  const cover = 22 * tr;
  const t = 40 + 13 * tr - 0.5 * Math.max(0, emsSkillBurden() - cover);
  return Math.max(10, Math.min(95, Math.round(t)));
}

/** 每日：扣訓練經費、能力值向目標移動（訓練需要時間累積，退化也是） */
function emsSkillDaily() {
  const P = emsSkillEnsure();
  const lv = EMS_TRAIN_LV[P.train] || EMS_TRAIN_LV[0];
  if (lv.cost) {
    S.money -= lv.cost;
    if (typeof acctLog === 'function') acctLog('emsTrain', -lv.cost);
  }
  const tg = emsSkillTarget();
  P.skill = Math.round((P.skill + (tg - P.skill) * 0.3) * 10) / 10;
}

/** 設定教育訓練等級 */
function emsSkillSetTrain(lv) {
  const P = emsSkillEnsure();
  const v = Math.max(0, Math.min(EMS_TRAIN_LV.length - 1, lv | 0));
  P.train = v;
  msg =
    'EMT-P 教育訓練改為「' +
    EMS_TRAIN_LV[v].n +
    '」' +
    (EMS_TRAIN_LV[v].cost ? '（每日 ' + fmtMoney(EMS_TRAIN_LV[v].cost) + '）' : '') +
    '，能力值將逐日趨近 ' +
    emsSkillTarget();
}

/** 新進 EMT-P 以基礎能力 40 加入，拉低全市平均 */
function emsSkillOnHire() {
  const P = emsSkillEnsure();
  let tot = 0;
  for (let i = 0; i < S.nst; i++) tot += S.tp[i] || 0;
  if (tot <= 1) return;
  P.skill = Math.round(((P.skill * (tot - 1) + 40) / tot) * 10) / 10;
}

/** 單一醫囑本案失誤機率（能力低於門檻越多越高；到院前醫師在場減半；線上醫療指導在能力不足時降為三成半） */
function emsOrderErrP(id, skill, withMd, olmc) {
  const r = EMS_ORDER_RISK[id];
  if (!r || !r[0]) return 0;
  const gap = r[1] - skill;
  let p = r[0] * 0.02 * (gap > 0 ? 1 + gap / 10 : Math.max(0.1, 1 + gap / 25));
  if (withMd) p *= 0.5;
  // 線上醫療指導：超過能力時有醫師逐步把關，失誤率大幅下降（能力足夠時無差別）
  if (olmc && gap > 0) p *= EMS_OLMC_ERR;
  if (typeof hrErrMult === 'function') p *= hrErrMult();
  return Math.min(0.6, p);
}

/**
 * 結案時判定本案已執行醫囑是否出錯；回傳最嚴重的一筆（無則 null）
 * @param {string[]} ids
 */
function emsRollOrderErrors(ids) {
  const P = emsSkillEnsure();
  const withMd = ids.includes('prehosp_md');
  /** @type {{ id: string, name: string, sev: number } | null} */
  let worst = null;
  for (const id of ids) {
    const p = emsOrderErrP(id, P.skill, withMd, emsProtoLv(id) === 1);
    if (p <= 0 || rng() >= p) continue;
    const sev = EMS_ORDER_RISK[id][0];
    if (!worst || sev > worst.sev) {
      const n = emsProtoNode(id);
      worst = { id, name: n ? n.name : id, sev };
    }
  }
  return worst;
}

/**
 * 處置失誤後果：輕微只記點、中度扣評鑑、嚴重（國賠）扣款＋扣評鑑＋督察究責
 * @param {any} inc
 * @param {{ id: string, name: string, sev: number }} err
 */
function emsApplyOrderError(inc, err) {
  const P = emsSkillEnsure();
  if (err.sev >= 4) {
    const amt = 400 + err.sev * 150;
    P.err.sev++;
    P.err.paid += amt;
    S.money -= amt;
    if (typeof acctLog === 'function') acctLog('emsLiab', -amt);
    S.rep = Math.max(0, S.rep - 3);
    if (typeof pubAdd === 'function') pubAdd(-2, '救護國賠');
    if (typeof hrMoraleEv === 'function') hrMoraleEv(-2, '救護國賠');
    msg =
      '⚖ 救護國賠：' +
      (inc.addr || '') +
      '「' +
      err.name +
      '」處置失誤，賠償 ' +
      fmtMoney(amt) +
      '、評鑑 -3。請檢討 EMT-P 教育訓練與已核定醫囑範圍';
    if (typeof uiToast === 'function') uiToast('救護國賠', err.name + ' 處置失誤 · -' + fmtMoney(amt), 'err');
  } else if (err.sev === 3) {
    P.err.mod++;
    S.rep = Math.max(0, S.rep - 1);
  } else {
    P.err.minor++;
  }
}

// ═══════════════════════════════════════════════════════════════
// 救護案件五等品質評價系統（優秀 · 良好 · 普通 · 缺失 · 國賠）
// ═══════════════════════════════════════════════════════════════

const EMS_EVAL_TIERS = [
  { key: 'exc', label: '優秀', color: '#5dcaa5', min: 86, desc: '處置精準迅速，符合高標準到院前醫療品質' },
  { key: 'good', label: '良好', color: '#7db3e8', min: 70, desc: '處置完善合規，病患獲得適切照護' },
  { key: 'norm', label: '普通', color: '#9d9a92', min: 52, desc: '完成基本救護流程，尚有精進空間' },
  { key: 'def', label: '缺失', color: '#e9a13b', min: 30, desc: '時效、人力編配或處置流程出現明顯疏漏' },
  { key: 'liab', label: '國賠', color: '#e2564f', min: 0, desc: '重大延誤或危急處置失當，面臨國家賠償與究責風險' },
];

/** 確保 S.emsEval 結構存在（自動隨存檔持久化） */
function emsEvalEnsure() {
  if (!S.emsEval || typeof S.emsEval !== 'object') {
    S.emsEval = {
      counts: { exc: 0, good: 0, norm: 0, def: 0, liab: 0 },
      log: [],
    };
  }
  if (!S.emsEval.counts) S.emsEval.counts = { exc: 0, good: 0, norm: 0, def: 0, liab: 0 };
  for (const t of EMS_EVAL_TIERS) {
    if (typeof S.emsEval.counts[t.key] !== 'number') S.emsEval.counts[t.key] = 0;
  }
  if (!Array.isArray(S.emsEval.log)) S.emsEval.log = [];
  return S.emsEval;
}

/** 依評等代號取得規格 */
function emsEvalTierOf(key) {
  return EMS_EVAL_TIERS.find((t) => t.key === key) || EMS_EVAL_TIERS[2];
}

/** 依分數對映五等品質評價 */
function emsEvalTierFromScore(score) {
  for (const t of EMS_EVAL_TIERS) {
    if (score >= t.min) return t;
  }
  return EMS_EVAL_TIERS[EMS_EVAL_TIERS.length - 1];
}

/**
 * 評估單一救護案件並寫入五等評價紀錄（優秀／良好／普通／缺失／國賠）
 * 預留可擴充欄位（score, factors, orders, missingEquip, hosp, rosc, diverted）供後續醫療紀錄深度稽核使用
 * @param {Incident} inc
 * @param {number | boolean} ok
 * @param {{ diverted?: boolean }} [opt]
 */
function emsEvaluateCase(inc, ok, opt) {
  if (!inc || inc.train) return null;
  const Kd = typeof KIND !== 'undefined' ? KIND[inc.k] : null;
  const isEms = (Kd && Kd.cls === '救護') || (inc.pm && (inc.pm.cc !== undefined || inc.pm.ohca));
  if (!isEms || (Kd && Kd.prank)) return null;
  if (inc.emsRating) return inc.emsRating;

  const opts = opt || {};
  const isOhca = !!(inc.pm && inc.pm.ohca);
  const isCrit = (typeof isEmsCritical === 'function' && isEmsCritical(inc)) || isOhca || !!(inc.pm && inc.pm.als);
  const needAls = isOhca || !!(inc.pm && inc.pm.als) || (inc.need || []).some((g) => g.als);
  const units = typeof onScene === 'function' ? onScene(inc) : [];
  const hasAls = units.some((u) => (u.code === '91' || u.code === '95' || u.code === '99') && u.tp);
  const applied = emsAppliedOrders(inc, units);

  let hospName = '';
  if (typeof hospFor === 'function') {
    const hf = hospFor(inc.ax, inc.ay, inc);
    if (hf && hf.h) hospName = hf.h.n;
  }

  /** @type {string[]} */
  const factors = [];
  let score = 64;
  /** @type {{ id: string, name: string, sev: number } | null} */
  let err = null;

  if (opts.diverted) {
    score = 84;
    factors.push('分流護理師正確衛教分流，節省救護車資源');
    if (inc.max > 0 && inc.left / inc.max >= 0.55) {
      score += 6;
      factors.push('受理分流即時');
    }
    hospName = '衛教自行就醫';
  } else if (!ok) {
    if (isOhca) {
      score = 10;
      factors.push('OHCA 案件逾時未完成搶救，構成重大國家賠償風險');
    } else if (isCrit) {
      score = 18;
      factors.push('危急救護個案延誤逾時，面臨國家賠償與督察究責');
    } else if (!inc.rev) {
      score = 24;
      factors.push('未派車到場即逾時，重大勤務疏失');
    } else {
      score = 38;
      factors.push('一般救護案件逾時，處置時效缺失');
    }
  } else {
    const rem = inc.max > 0 ? inc.left / inc.max : 0.4;
    if (rem >= 0.45) {
      score += 10;
      factors.push('到場與後送時效優異');
    } else if (rem >= 0.25) {
      score += 5;
      factors.push('處置時效良好');
    } else if (rem < 0.1) {
      score -= 10;
      factors.push('接近時限結案，反應偏慢');
    }

    if (needAls) {
      if (hasAls) {
        score += 8;
        factors.push('EMT-P 到場執行高級救命術');
      } else {
        score -= 14;
        factors.push('危急案缺乏 EMT-P 支援');
      }
    }

    if (isOhca) {
      if (inc.dai === 'cpr') {
        score += 8;
        factors.push('線上 DA-CPR 指導得宜');
      }
      if (inc.pio === 2) {
        score += inc.pioAed ? 8 : 6;
        factors.push(inc.pioAed ? '急救先鋒 CPR+AED 提前介入' : '急救先鋒提前接手 CPR');
      }
      if (inc.pm.ohcaRosc) {
        score += 14;
        factors.push('病患成功恢復自發性循環（ROSC）');
      }
      if (inc.dai !== 'cpr' && inc.pio !== 2) {
        score -= 22;
        factors.push('OHCA 未實施 DA-CPR 且無先鋒介入，延誤黃金時間');
      }
    }

    // 對症套用預立醫囑：依病況等級給分（不因開出醫囑數量灌分）
    if (applied.orders.length) {
      score += applied.lv >= 2 ? 8 : applied.lv >= 1 ? 6 : 3;
      factors.push('對症套用預立醫囑：' + applied.orders.slice(0, 3).join('、'));
    }
    if (applied.olmc && applied.olmc.length)
      factors.push('線上醫療指導：EMT-P 電話請示醫師後執行「' + applied.olmc.slice(0, 2).join('、') + '」，處置較慢');
    if (applied.noMedic && applied.noMedic.length) {
      factors.push('已核定「' + applied.noMedic[0] + '」但現場無 EMT-P，依規定不得執行');
    }
    if (applied.missingEquip && applied.missingEquip.length) {
      const m0 = applied.missingEquip[0];
      factors.push('已核定「' + m0.name + '」但到場救護車未裝配「' + m0.equip + '」未能啟動');
    }
    // 品質加成：僅計本案實際發揮的訓練與醫囑節點
    if (applied.qual > 0) score += Math.min(6, Math.round(applied.qual * 0.3));

    // 差分診斷：看出禁忌並避開加分；沒看出來照一般流程給藥，過半機率釀成處置失誤
    if (applied.tags.includes('nat')) {
      score += 4;
      factors.push('傷勢與說法不符，依兒少權益保障法 24 小時內完成責任通報');
    }
    if (applied.held.length) {
      score += 4;
      factors.push('依差分診斷避開禁忌：' + applied.held.slice(0, 2).join('、'));
    }
    // 現場判讀：已開設判讀複訓的 EMT-P 判讀正確加分；未複訓判錯扣分；只有 EMT-2 時交醫療指導醫師群組判讀
    const rd = applied.read;
    if (rd.mis && rd.rev) {
      score += 3;
      factors.push(
        'EMT-P 完成判讀複訓，正確判讀（避免誤判為「' + (EMS_DX_READ_N[EMS_DX_MISREAD[rd.dx][0]] || '') + '」）',
      );
    } else if (rd.read !== rd.dx && rd.src !== 'tele') {
      score -= 3;
      factors.push(
        (rd.src === 'tp' ? 'EMT-P 未經判讀複訓' : '現場 EMT') +
          '判讀為「' +
          (EMS_DX_READ_N[rd.read] || rd.read) +
          '」，到院後醫師更正',
      );
    } else if (rd.src === 'tele') factors.push('現場無 EMT-P，12 導程上傳醫療指導醫師群組判讀為急性心肌梗塞');
    if (applied.misHeld.length) factors.push('誤判禁忌而暫緩：' + applied.misHeld.slice(0, 2).join('、'));
    if (applied.missed.length) {
      score -= 4;
      factors.push('依初判處置，漏給：' + applied.missed.slice(0, 2).join('、'));
    }
    // 傳染病：升級防護、救護車終期消毒；潛水傷害：改送高壓氧中心
    const dn = EMS_DX_DOWN[rd.dx];
    if (dn && rd.read !== rd.dx && /^if/.test(rd.dx)) {
      score -= 3;
      factors.push('未及早辨識傳染病，救護人員未升級防護而暴露（需追蹤與預防性投藥）');
    } else if (dn && rd.read !== rd.dx) factors.push('未及時辨識潛水傷害，到院後再轉送高壓氧中心');
    else if (dn) factors.push((/^if/.test(rd.dx) ? '升級防護（N95／隔離衣），' : '') + dn[1]);
    // 小兒差分：PHPLS／PALS 持證比例（小兒評估三角、身長色帶給藥）
    if (applied.peds) {
      const cov = emsPedsCov(units);
      if (cov > 0.05) {
        score += Math.round(4 * cov);
        factors.push('小兒評估三角與身長色帶給藥（PHPLS／PALS 持證 ' + Math.round(cov * 100) + '%）');
      }
    }
    // EMT-P 能力不足之給藥／處置失誤
    err = applied.ids.length ? emsRollOrderErrors(applied.ids) : null;
    // 小兒依體重換算劑量：沒有小兒救命術訓練時容易算錯
    if (!err && applied.peds && applied.ids.length && emsPedsCov(units) < 0.3 && rng() < 0.12)
      err = { id: applied.ids[0], name: applied.orders[0] + '（小兒劑量換算）', sev: 2 };
    if (applied.ciGiven.length && rng() < 0.55) {
      const c = applied.ciGiven.reduce((a, b) => (b.sev > a.sev ? b : a));
      if (!err || c.sev >= err.sev) err = { id: c.id, name: c.name + '（禁忌：' + c.why + '）', sev: c.sev };
    }
    if (err) {
      const P = emsSkillEnsure();
      if (err.sev >= 4) {
        score = Math.min(score, 22);
        factors.push(
          '「' + err.name + '」嚴重處置失誤造成病患傷害，家屬提起國家賠償（EMT-P 能力值 ' + Math.round(P.skill) + '）',
        );
      } else if (err.sev === 3) {
        score -= 18;
        factors.push('「' + err.name + '」處置失誤導致病況惡化（EMT-P 能力值 ' + Math.round(P.skill) + '）');
      } else {
        score -= 8;
        factors.push('「' + err.name + '」給藥流程瑕疵（劑量或紀錄不符）');
      }
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const tier = emsEvalTierFromScore(score);
  if (err) emsApplyOrderError(inc, err);

  const rec = {
    id: inc.id,
    day: S.day || 1,
    t: Math.round(S.t || 0),
    name: inc.nm || (Kd ? Kd.n : '救護案件'),
    addr: inc.addr || '',
    grade: tier.key,
    label: tier.label,
    score,
    ok: !!ok,
    crit: isCrit,
    ohca: isOhca,
    rosc: !!(inc.pm && inc.pm.ohcaRosc),
    hosp: hospName,
    orders: applied.orders.slice(0, 4),
    missingEquip: applied.missingEquip.slice(0, 3),
    factors,
    diverted: !!opts.diverted,
    err: err ? { name: err.name, sev: err.sev } : null,
  };

  inc.emsRating = rec;
  const ev = emsEvalEnsure();
  ev.counts[tier.key] = (ev.counts[tier.key] || 0) + 1;
  ev.log.unshift(rec);
  if (ev.log.length > 80) ev.log.length = 80;
  return rec;
}
