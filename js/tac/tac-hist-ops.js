// @ts-check
// 戰術指揮：歷史性案件模式 Phase 3 + 延伸總覽系統
// 動態事件（風向突變、聯訪記者會、聯訪突發狀況、分區 AI 求助）、家屬等候區、降落場直升機、集結區志工調度、總覽無線電 Chatter、AAR 評分與專案模擬啟動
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

// 聯訪區突發問題與事件池（中立職稱，每案不重複）
const TAC_HIST_MEDIA_INC = [
  {
    id: 'breach',
    title: '📸 聯訪突發：記者越過封鎖線拍攝醫療區',
    desc: '兩名攝影記者趁警戒換班空檔試圖靠近醫療站入口拍攝傷患，現場救護人員請求立即處置：',
    opts: [
      ['由警方柔性勸離並引導回聯訪區提供即時簡報', '有警力／聯訪處時穩健化解（評鑑 +1、媒體信任 +2）'],
      ['派指揮部發言官當場說明檢傷流程轉移焦點', '暫時穩住秩序（媒體信任 +1）'],
      ['強制清場並拉大媒體警戒線', '立即排除干擾，但引發媒體不滿（媒體信任 -3）'],
    ],
  },
  {
    id: 'rumor',
    title: '📱 聯訪突發：直播主散播誇大傷亡數字',
    desc: '社群直播出現未經查證的失實傷亡數字，導致現場家屬情緒焦躁，請總指揮官指示回應：',
    opts: [
      ['立即於聯訪背板公布查核後實數與送醫醫院名單', '已設聯訪處時止謠效果最佳（評鑑 +2、媒體信任 +3）'],
      ['先於家屬等候區張貼最新名單再由書面澄清', '已設家屬等候區時大幅安撫家屬（評鑑 +1、降闖入風險）'],
      ['暫不回應網路傳言，全力投入前線搜救', '不耗指揮心力，但輿情略降（媒體信任 -2）'],
    ],
  },
  {
    id: 'delay',
    title: '🎤 聯訪突發：記者尖銳追問救援與水源進度',
    desc: '媒體提問質疑部分作業區尚未撲滅且現場水壓調度耗時，現場連線鏡頭正對準聯訪背板：',
    opts: [
      ['公開各作業區部署車組與安全管控現況', '已設指揮站時展現專業透明度（評鑑 +1、媒體信任 +3）'],
      ['承諾每三十分鐘於聯訪區定時更新救災進度', '平穩過關（媒體信任 +1）'],
      ['以搶救優先為由簡短帶過提問', '快速結束採訪（媒體信任 -1）'],
    ],
  },
  {
    id: 'hotzone',
    title: '🎥 聯訪突發：採訪團隊要求進入熱區近拍特搜',
    desc: '電視台團隊請求穿戴裝備隨隊進入核心災區拍攝特搜破拆畫面，安全官請總指揮裁奪：',
    opts: [
      ['堅決婉拒進入熱區，以人命與作業安全為唯一原則', '守住現場紀律（評鑑 +2、媒體信任 +1）'],
      ['由安全官引導至外圍安全側定點遠距取景', '兼顧安全與畫面需求（媒體信任 +3）'],
      ['口頭提醒注意安全並開放警戒線邊緣拍攝', '易生干擾風險（評鑑 -1、媒體信任 +1）'],
    ],
  },
];

// 各歷史性案類專屬情境題目（依案型優先觸發，反映真實災害指揮與跨機關決策兩難）
const TAC_HIST_SCEN_INC = {
  gasblast: [
    {
      id: 'gb_pipe',
      title: '💥 氣爆專屬情境：地下管線壓力未降、鄰里要求確認疏散半徑',
      desc: '周邊社區里長與管線公司技術員回報仍有疑似可燃氣體讀值，數百名住戶在巷口觀望是否立即擴大撤離：',
      opts: [
        [
          '劃定預防性斷氣警戒圈，請警方／保大協助分區疏散',
          '有保安大隊或警力到位時零傷亡且獲高度肯定（評鑑 +2、媒體信任 +3）',
        ],
        ['先由偵檢組逐井複測數值，通知住戶暫留室內勿用火電', '穩健控管恐慌，但現場媒體追問壓力上升（評鑑 +1）'],
        ['維持現行封鎖線專注撲救箱涵火點，待管線公司自行關閉閥門', '省下警力調度，但周邊民怨與輿情下滑（媒體信任 -2）'],
      ],
    },
    {
      id: 'gb_dual',
      title: '🚧 氣爆專屬情境：雙處路面塌陷阻斷救護車迴轉空間',
      desc: '現場箱涵塌陷與路面隆起將主幹道切成南北兩段，救護分隊反映單側通道擁擠延遲送醫：',
      opts: [
        [
          '啟動雙醫療站分流並加派交警／義交於外環替代道引導',
          '已設第二醫療站或佈署路口交管時大幅加速（評鑑 +2、後送再加速 10%）',
        ],
        ['協調交警將外環民車全線改道，集中保障既有救護單行道', '有交通隊支援時有效紓解車流（評鑑 +1、媒體信任 +2）'],
        ['要求救護車於現場分段倒車進出，暫不調整動線', '免動現有站點，但現場車流擁塞（評鑑 -1）'],
      ],
    },
  ],
  derail: [
    {
      id: 'dr_power',
      title: '🚄 出軌專屬情境：高壓電車線斷電複核與軌道側搜救兩難',
      desc: '鐵路電力人員正趕往現場執行接地斷電，但受困乘客家屬已在平交道外情緒激動要求立刻強行破拆：',
      opts: [
        [
          '堅持雙重驗電接地後才令特搜上車頂破拆，並派員向家屬說明',
          '守住救災安全底線，有家屬等候區時獲家屬理解（評鑑 +2、降闖入風險）',
        ],
        [
          '先由低位安全車門啟動無電區檢傷搬運，同步催促電力斷電',
          '兼顧安全與效率，展現專業指揮（評鑑 +2、媒體信任 +2）',
        ],
        ['為安撫現場情緒先行派員攀登車體檢視', '高壓感電風險遭安全官嚴正異議（評鑑 -2）'],
      ],
    },
    {
      id: 'dr_list',
      title: '📋 出軌專屬情境：大批通勤旅客分散送醫，家屬湧入檢傷口尋人',
      desc: '列車上數十名傷患已陸續分送多家醫院，焦急家屬擠在鐵道封鎖線與醫療站外要求核對傷患去向：',
      opts: [
        [
          '於家屬等候區同步檢傷編號與後送醫院即時清冊並派志工引導',
          '已設家屬等候區時徹底化解現場推擠（評鑑 +2、媒體信任 +3、降闖入）',
        ],
        ['由聯訪處定時廣播各院收治人數並請保大協助維持秩序', '穩住秩序且保大支援下零衝突（評鑑 +1、媒體信任 +2）'],
        ['請家屬自行聯繫各鄰近醫院急診室查詢', '引發家屬強烈不滿與媒體批評（媒體信任 -3）'],
      ],
    },
  ],
  airlanding: [
    {
      id: 'ap_manifest',
      title: '✈️ 迫降專屬情境：外籍旅客名單與航司公關搶先對外發言',
      desc: '航空公司駐站代表尚未與指揮部核對完整生還與送醫人數，已準備於航廈側門單獨召開記者會：',
      opts: [
        [
          '邀請航司代表納入指揮站統一窗口，由聯訪處核實後共同發布',
          '已設指揮站與聯訪處時資訊一致零落差（評鑑 +2、媒體信任 +3）',
        ],
        ['要求航司優先協助家屬等候區外語翻譯與名單核對', '已設家屬等候區時大幅安撫家屬（評鑑 +2、降闖入風險）'],
        ['放任航司自行對外說明，指揮部僅專注跑道搶救', '雙方數字兜不攏引發媒體質疑（媒體信任 -2）'],
      ],
    },
    {
      id: 'ap_fuel',
      title: '⛽ 迫降專屬情境：機翼滲漏航油揮發氣體飄向下風民宅',
      desc: '環境偵檢組測得跑道下風處航空燃油氣味濃厚，鄰近社區民眾紛紛報案擔心引發閃燃或中毒：',
      opts: [
        ['立即請泡沫組覆蓋油膜並通報下風社區緊閉門窗、交管淨空', '專業阻絕風險並安定社區（評鑑 +2、媒體信任 +2）'],
        ['於聯訪背板即時公布油氣偵測數據與安全警戒距離', '資訊透明緩解恐慌（評鑑 +1、媒體信任 +2）'],
        ['以未達爆炸下限為由暫不對社區發布警示', '居民不滿資訊不透明（媒體信任 -2）'],
      ],
    },
  ],
  collapse: [
    {
      id: 'cl_silence',
      title: '🏚️ 倒塌專屬情境：生命探測儀測得微弱敲擊聲，需全場靜音',
      desc: '特搜聲納隊於瓦礫堆下偵測到規律敲擊聲，但外圍媒體空拍機與發電機噪音干擾定位判讀：',
      opts: [
        [
          '即刻下令全區靜音三分鐘，請警方驅離空拍機並暫停外圍重機具',
          '精準鎖定生還者位置獲高度肯定（評鑑 +2、媒體信任 +2）',
        ],
        ['僅請聯訪處協調媒體退後，其餘機具維持怠速作業', '勉強完成判讀但耗時較久（評鑑 +1）'],
        ['維持全面開挖進度不中斷重機具運轉', '恐誤判生還者方位引發特搜隊抗議（評鑑 -1、媒體信任 -2）'],
      ],
    },
    {
      id: 'cl_heavy',
      title: '🏗️ 倒塌專屬情境：結構技師警告餘震風險與重機具進場取捨',
      desc: '上層傾斜樓板位移加劇，技師建議先加固支撐再進重型吊車，但家屬期盼加快挖掘速度：',
      opts: [
        [
          '採納結構技師建議先做斜撐加固，由指揮站公開結構安全評估',
          '守住人員安全並取得家屬信任（評鑑 +2、媒體信任 +2）',
        ],
        ['請交警開闢重機具專用進場道待命，同步加快徒手支撐', '兼顧安全與效率，若已有消救進場道再加分（評鑑 +2）'],
        ['立即調派大鋼牙直接破除上層樓板', '二次崩塌威脅引發安全官警示（評鑑 -2）'],
      ],
    },
  ],
  terror: [
    {
      id: 'tr_hoax',
      title: '🚨 恐攻專屬情境：社群瘋傳鄰近轉運站出現第二枚爆裂物',
      desc: '未經證實的假訊息在網路迅速擴散，引發周邊大量民車逆向逃離，險些衝撞救護出場動線：',
      opts: [
        [
          '請保安大隊強化封鎖警戒、交通隊穩住外圍車流，並於聯訪即時闢謠',
          '有保大／交警或聯訪處時迅速平息恐慌（評鑑 +2、媒體信任 +3）',
        ],
        ['先由防爆小組派員複檢周邊集結空間，確認安全後再統一說明', '穩健查證避免誤判（評鑑 +1、媒體信任 +1）'],
        ['暫停外圍救護後送十分鐘以防埋伏', '雖謹慎但延誤重傷後送節奏（評鑑 -1）'],
      ],
    },
    {
      id: 'tr_live',
      title: '📡 恐攻專屬情境：現場自媒體直播特勤攻堅與傷患檢傷畫面',
      desc: '有網紅在高處陽台直播特勤部署方位並特寫重傷者，嚴重危及攻堅安全與傷患隱私：',
      opts: [
        ['即刻請警方依法勸離並劃設媒體禁飛／禁拍安全扇區', '保障特勤安全與隱私獲社會讚許（評鑑 +2、媒體信任 +2）'],
        [
          '由聯訪處主動提供官方安全角度畫面，交換現場媒體自律延遲播出',
          '兼顧新聞需求與行動保密（評鑑 +1、媒體信任 +3）',
        ],
        ['因人力吃緊暫不處理外圍直播行為', '特勤位置曝光引發維安疑慮（評鑑 -2）'],
      ],
    },
  ],
  haz: [
    {
      id: 'hz_plume',
      title: '☣️ 化災專屬情境：毒氣羽煙逼近下風處校區與住宅帶',
      desc: '風勢增強使煙羽飄向外圍街廓，鄰近學校與社區詢問應就地避難或由交警引導大規模撤離：',
      opts: [
        [
          '依最新風向發布下風處室內緊閉避難指引，同步佈署交管淨空救災軸線',
          '科學防災且避免撤離潮塞爆救災道路（評鑑 +2、媒體信任 +3）',
        ],
        [
          '請警方與義交協助下風最近街廓預防性疏散，並確認站點皆處上風側',
          '周全防護但須留意交通負荷（評鑑 +1、媒體信任 +2）',
        ],
        ['要求現場加強水霧稀釋，暫不對下風社區通報', '民眾聞到刺鼻氣味引發強烈抗議（評鑑 -1、媒體信任 -3）'],
      ],
    },
    {
      id: 'hz_runoff',
      title: '💧 化災專屬情境：除污與射水廢水恐流入周邊排水系統',
      desc: '現場大量射水與除污洗消產生含化藥廢水，環保監測人員提醒須防範外溢流入下游河川：',
      opts: [
        ['立即調用輜重沙包圍堵排水口並協調環保槽車抽除廢水', '展現完整環境安全指揮視野（評鑑 +2、媒體信任 +2）'],
        ['於聯訪說明已啟動水質監測並採精準霧狀水柱減少廢水量', '透明溝通爭取民眾理解（評鑑 +1、媒體信任 +1）'],
        ['以滅火救人為唯一考量，廢水問題留待災後處理', '遭環保團體與媒體質疑（媒體信任 -2）'],
      ],
    },
  ],
  mci: [
    {
      id: 'mc_walkin',
      title: '🚑 大傷專屬情境：大批輕傷民眾自行攔車離場造成名單落差',
      desc: '多名綠區輕傷者未經醫療站登記便自行攔計程車就醫，恐衝擊最近醫院急診並導致失聯統計混亂：',
      opts: [
        [
          '加派義交與志工於外圍路口引導輕傷至醫療站登錄，並通知醫院啟動分流',
          '有義交／家屬區支援時大幅降低急診壅塞（評鑑 +2、媒體信任 +2）',
        ],
        [
          '請後送官優先將重傷導向較遠醫學中心，保留最近醫院因應自行就醫潮',
          '靈活跨院分流避免急診癱瘓（評鑑 +2、後送加速 8%）',
        ],
        ['開放輕傷民眾自由離場以減輕現場醫療站負擔', '最近醫院急診塞車且名單混亂（評鑑 -1、媒體信任 -1）'],
      ],
    },
    {
      id: 'mc_traffic',
      title: '🚦 大傷專屬情境：圍觀人車癱瘓主幹道，救護車回場受阻',
      desc: '社群打卡吸引周邊大批民眾與車輛放慢車速圍觀，導致外環與進場動線車流回堵：',
      opts: [
        [
          '調度交通隊與義交實施雙環只出不進管制，並透過廣播呼籲繞道',
          '已派交通隊／義交時即刻恢復暢通（評鑑 +2、後送加速 10%）',
        ],
        [
          '切換救護車為「集結區接駁模式」避免門口回堵，同時請警方勸離圍觀',
          '有效保護醫療站門口動線（評鑑 +1、媒體信任 +2）',
        ],
        ['鳴笛加速強行借道通行，不額外設交通崗哨', '易生擦撞爭議且通行效率受限（評鑑 -1、媒體信任 -1）'],
      ],
    },
  ],
};

function tacHistScenIncPool(inc) {
  if (!inc) return [];
  const k = inc.k || '';
  if (TAC_HIST_SCEN_INC[k]) return TAC_HIST_SCEN_INC[k];
  if (['tunnel', 'tanker', 'majorind', 'subchem'].includes(k)) return TAC_HIST_SCEN_INC.haz;
  if (['crowd', 'stampede', 'buscrash', 'mci', 'foodpois'].includes(k)) return TAC_HIST_SCEN_INC.mci;
  return TAC_HIST_SCEN_INC.mci;
}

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
      mediaIncT: 38,
      mediaInc: null,
      mediaIncUsed: [],
      evacBoost: 1,
      escSec: -1,
      escWhy: '',
      dryAny: 0,
      downWarnN: 0,
      pressGood: 0,
    };
  }
  if (!Array.isArray(H.ev.mediaIncUsed)) H.ev.mediaIncUsed = [];
  if (typeof H.ev.mediaIncT !== 'number') H.ev.mediaIncT = 38;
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
    radio(inc, '聯訪處', '媒體與家屬已聚集於聯訪處外，請總指揮官於側欄或聯訪處 2D 視圖裁示說明方針。');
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
  const morgSp = typeof tacHistSpaceOf === 'function' ? tacHistSpaceOf(inc, 'morgue') : null;
  const mediaSp = typeof tacHistSpaceOf === 'function' ? tacHistSpaceOf(inc, 'media') : null;
  const clash =
    (H.morgue.open && H.zones.media === H.zones.morgue) ||
    !!(morgSp && mediaSp && morgSp.id === mediaSp.id) ||
    !!(morgSp && morgSp.exposure === 'high');
  const cleanMorgue = H.morgue.exposed === 0 && !clash;
  const mediaExpBonus = mediaSp && mediaSp.exposure === 'high' ? 2 : 0;
  if (idx === 0) {
    if (cleanMorgue) {
      E.pressGood = 1;
      if (typeof repGain === 'function') repGain(2);
      if (typeof hazRel === 'function') hazRel('med', 4 + mediaExpBonus);
      if (!silent) {
        msg = '聯訪記者會透明獲肯定（評鑑 +2、媒體信任 +' + (4 + mediaExpBonus) + '）';
        radio(
          inc,
          '聯訪處',
          '總指揮透明公布救災數據且現場管控得宜，獲媒體與家屬肯定（評鑑 +2、媒體信任 +' + (4 + mediaExpBonus) + '）。',
        );
      }
    } else {
      S.rep = Math.max(0, S.rep - 1);
      if (typeof hazRel === 'function') hazRel('med', -3);
      if (!silent) {
        msg = '現場遺體未妥善隔離遭媒體拍攝（評鑑 -1）';
        radio(
          inc,
          '聯訪處',
          '記者會現場鏡頭意外拍到未隔離之罹難者區域引發抗議（評鑑 -1，請儘速開設遺體暫置處並與聯訪錯開）！',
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
        msg = '已對外呼籲禮讓救災動線（評鑑 +1；規劃獨立後送道可再加速）';
        radio(inc, '聯訪處', '已透過媒體呼籲民眾勿圍觀並禮讓救護車輛通行（評鑑 +1）。');
      }
    }
  }
  tSideH = tBotH = '';
  return true;
}

// ===== 聯訪區與案類專屬突發情境（優先出案類專屬題目，再混入通用聯訪事件，每案不重複） =====
function tacHistTriggerMediaInc(inc, silent) {
  const E = tacHistEvEnsure(inc);
  if (!E || E.mediaInc || E.press) return false;
  const scenPool = tacHistScenIncPool(inc).filter((x) => !E.mediaIncUsed.includes(x.id));
  const genPool = TAC_HIST_MEDIA_INC.filter((x) => !E.mediaIncUsed.includes(x.id));
  const pool = scenPool.length ? scenPool : genPool;
  if (!pool.length) return false;
  const pick = pool[Math.floor(rng() * pool.length)];
  E.mediaInc = pick;
  E.mediaIncUsed.push(pick.id);
  if (!silent) {
    radio(inc, '指揮中心', '【現場情境】' + pick.title.replace(/^[^\s]+\s/, '') + '，請總指揮官儘速裁處！');
  }
  tSideH = '';
  return true;
}

function tacHistMediaIncPick(inc, idx, silent) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E || !E.mediaInc) return false;
  const ev = E.mediaInc;
  E.mediaInc = null;
  E.mediaIncT = 55;
  const hasMedia = !!tacHistSpaceOf(inc, 'media');
  const hasFam = !!tacHistSpaceOf(inc, 'family');
  const hasIcp = !!tacHistSpaceOf(inc, 'icp');
  const hasTreat2 = !!tacHistSpaceOf(inc, 'treat2');
  const hasFireIn = !!(H.routes && H.routes.metrics && H.routes.metrics.validFireIn);
  const postsN = (H.routes && H.routes.metrics && H.routes.metrics.trafficPosts) || 0;
  const P = typeof tacHistPolSupEnsure === 'function' ? tacHistPolSupEnsure(inc) : null;
  const hasBao = !!(P && P.baoCap > 0);
  const hasTraffic = !!(P && (P.trafficCap > 1 || postsN > 0));
  let note;
  if (ev.id === 'breach') {
    if (idx === 0) {
      if (typeof repGain === 'function') repGain(hasMedia ? 1 : 0);
      if (typeof hazRel === 'function') hazRel('med', hasMedia ? 2 : 1);
      note = '警方已柔性引導記者返回聯訪區（秩序恢復）';
    } else if (idx === 1) {
      if (typeof hazRel === 'function') hazRel('med', 1);
      note = '指揮部發言官現場說明，媒體已停止靠近傷患區';
    } else {
      if (typeof hazRel === 'function') hazRel('med', -3);
      note = '已強制清場擴大封鎖（媒體信任 -3）';
    }
  } else if (ev.id === 'rumor') {
    if (idx === 0) {
      if (typeof repGain === 'function') repGain(hasMedia ? 2 : 1);
      if (typeof hazRel === 'function') hazRel('med', hasMedia ? 3 : 1);
      if (H.family) H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - 0.2);
      note = hasMedia ? '聯訪背板即時發布查核名單成功止謠（評鑑 +2）' : '已發布澄清數據（評鑑 +1）';
    } else if (idx === 1) {
      if (typeof repGain === 'function') repGain(hasFam ? 1 : 0);
      if (H.family) H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - (hasFam ? 0.45 : 0.15));
      note = hasFam ? '已於家屬等候區張貼最新名單，家屬情緒大幅穩定' : '已書面澄清名單（開設家屬等候區效果更佳）';
    } else {
      if (typeof hazRel === 'function') hazRel('med', -2);
      note = '已專注前線搶救，網路傳言持續發酵（媒體信任 -2）';
    }
  } else if (ev.id === 'delay') {
    if (idx === 0) {
      if (typeof repGain === 'function') repGain(hasIcp ? 1 : 0);
      if (typeof hazRel === 'function') hazRel('med', hasIcp ? 3 : 1);
      note = '公開各作業區部署與安全規劃，獲現場媒體理解';
    } else if (idx === 1) {
      if (typeof hazRel === 'function') hazRel('med', 1);
      note = '已建立定時說明節奏，現場提問暫歇';
    } else {
      if (typeof hazRel === 'function') hazRel('med', -1);
      note = '簡短回應後結束聯訪';
    }
  } else if (ev.id === 'hotzone') {
    if (idx === 0) {
      if (typeof repGain === 'function') repGain(2);
      if (typeof hazRel === 'function') hazRel('med', 1);
      note = '堅守熱區安全紀律獲安全官與民眾肯定（評鑑 +2）';
    } else if (idx === 1) {
      if (typeof hazRel === 'function') hazRel('med', 3);
      note = '安全官陪同於外圍安全側定點取景，媒體滿意度提升';
    } else {
      S.rep = Math.max(0, S.rep - 1);
      if (typeof hazRel === 'function') hazRel('med', 1);
      note = '警戒線邊緣拍攝干擾水線作業（評鑑 -1）';
    }
  } else if (ev.id === 'gb_dual' || ev.id === 'mc_traffic') {
    if (idx === 0) {
      const ok = hasTreat2 || hasTraffic || postsN > 0;
      if (typeof repGain === 'function') repGain(ok ? 2 : 1);
      if (typeof hazRel === 'function') hazRel('med', ok ? 3 : 1);
      if (ok) E.evacBoost = Math.min(E.evacBoost || 1, 0.9);
      note = ok
        ? '雙醫療分流與路口交管即時見效（評鑑 +2、後送加速 10%）'
        : '已加強外環交管引導（設第二醫療站或佈署交警效果更佳）';
    } else if (idx === 1) {
      if (typeof repGain === 'function') repGain(1);
      if (typeof hazRel === 'function') hazRel('med', 2);
      note = '已協調外環改道與集結緩衝，舒緩醫療站門口車流（評鑑 +1）';
    } else {
      S.rep = Math.max(0, S.rep - 1);
      if (typeof hazRel === 'function') hazRel('med', -1);
      note = '現場車流回堵影響回場節奏（評鑑 -1）';
    }
  } else if (ev.id === 'dr_list' || ev.id === 'ap_manifest' || ev.id === 'tr_hoax') {
    if (idx === 0) {
      const ok = hasFam || hasMedia || hasBao || hasIcp;
      if (typeof repGain === 'function') repGain(ok ? 2 : 1);
      if (typeof hazRel === 'function') hazRel('med', ok ? 3 : 2);
      if (H.family) H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - (hasFam || hasBao ? 0.35 : 0.15));
      note = ok ? '跨站聯動統一發布查核資訊，有效穩住現場秩序（評鑑 +2）' : '已統一窗口說明現況（評鑑 +1）';
    } else if (idx === 1) {
      if (typeof repGain === 'function') repGain(hasFam || hasBao ? 2 : 1);
      if (typeof hazRel === 'function') hazRel('med', 2);
      if (H.family) H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - 0.25);
      note = '已優先協助家屬與外圍警戒核對，現場情緒平穩';
    } else {
      if (ev.id === 'tr_hoax') S.rep = Math.max(0, S.rep - 1);
      if (typeof hazRel === 'function') hazRel('med', -2);
      note = '資訊溝通不足引發家屬與媒體質疑（媒體信任 -2）';
    }
  } else {
    // 通用案類專屬情境（gb_pipe, dr_power, ap_fuel, cl_silence, cl_heavy, tr_live, hz_plume, hz_runoff, mc_walkin）
    if (idx === 0) {
      const bonus = ev.id === 'gb_pipe' ? hasBao || postsN > 0 : ev.id === 'mc_walkin' ? hasTraffic || hasFam : true;
      if (typeof repGain === 'function') repGain(bonus ? 2 : 1);
      if (typeof hazRel === 'function') hazRel('med', bonus ? 3 : 2);
      if (H.family && (ev.id === 'dr_power' || ev.id === 'mc_walkin')) {
        H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - 0.25);
      }
      note = '總指揮裁示兼顧安全底線與現場管制，獲各單位與社會肯定（評鑑 +' + (bonus ? 2 : 1) + '）';
    } else if (idx === 1) {
      const extra = ev.id === 'cl_heavy' && hasFireIn ? 2 : 1;
      if (typeof repGain === 'function') repGain(extra);
      if (typeof hazRel === 'function') hazRel('med', 2);
      if (ev.id === 'mc_walkin') E.evacBoost = Math.min(E.evacBoost || 1, 0.92);
      note = '已採取穩健協調方案，維持現場作業順暢（評鑑 +' + extra + '）';
    } else {
      const severe = ['dr_power', 'cl_heavy', 'tr_live'].includes(ev.id);
      S.rep = Math.max(0, S.rep - (severe ? 2 : 1));
      if (typeof hazRel === 'function') hazRel('med', -2);
      note = severe ? '處置冒進引發安全官與輿論強烈質疑（評鑑 -2）' : '忽略外圍風險引發輿情不滿（評鑑 -1）';
    }
  }
  if (!silent) {
    msg = note;
    radio(inc, '聯訪處', note + '。');
  }
  tSideH = tBotH = '';
  return true;
}

// ===== 家屬等候區（Family Waiting Area）：穩輿情、核對失聯名單、防闖入醫療站 =====
function tacHistFamilyProcess(inc, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.family) return false;
  const famSp = tacHistSpaceOf(inc, 'family');
  if (!famSp) {
    if (!silent) msg = '請先於總覽將「家屬等候區」配置至周邊室內／低曝光空間';
    return false;
  }
  if (H.family.cd > 0) {
    if (!silent) msg = '家屬接待人員正在核對名單中（剩 ' + Math.ceil(H.family.cd) + ' 秒）';
    return false;
  }
  const take = Math.max(1, Math.min(3, H.family.waiting || 1));
  H.family.waiting = Math.max(0, H.family.waiting - take);
  H.family.reunited += take;
  H.family.calmed++;
  H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - 0.55);
  H.family.cd = 12;
  if (typeof repGain === 'function') repGain(1);
  if (typeof hazRel === 'function') hazRel('med', 1);
  if (!silent) {
    msg = '家屬等候區完成 ' + take + ' 組家屬名單核對與安撫（評鑑 +1、醫療站干擾下降）';
    radio(inc, '家屬等候區', '已完成 ' + take + ' 組家屬送醫去向查核並引導至室內休息，現場秩序穩定。');
  }
  tSideH = '';
  return true;
}

// ===== 降落場（Landing Zone / Helipad）：重症空中後送 & 緊急空投補給 =====
function tacHistLzCall(inc, mode, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.lz) return false;
  const lzSp = tacHistSpaceOf(inc, 'lz');
  if (!lzSp) {
    if (!silent) msg = '請先將「降落場」配置於開闊空間（操場／停車場／體育館／碼頭等）';
    return false;
  }
  const need = tacHistSpacePolNeed(lzSp);
  if ((lzSp.police || 0) < need) {
    if (!silent) msg = '降落場淨空警力不足（需 ' + need + ' 組警力管制週邊，避免旋翼下洗氣流傷及民眾）';
    return false;
  }
  const heli = H.lz.heli;
  if (heli.st !== 'idle') {
    if (!silent) msg = '空勤直升機正在執行任務中（' + (heli.mode === 'airlift' ? '空中後送' : '空運補給') + '）';
    return false;
  }
  if (heli.cd > 0) {
    if (!silent) msg = '空勤直升機航程整備冷卻中（剩 ' + Math.ceil(heli.cd) + ' 秒）';
    return false;
  }
  if (mode === 'airlift') {
    const cand = H.med.queue
      .filter((p) => !(p.cont > 0))
      .sort((a, b) => TAC_SEVP[a.sev] - TAC_SEVP[b.sev] || (b.pri || 0) - (a.pri || 0) || a.hp - b.hp)[0];
    if (!cand) {
      if (!silent) msg = '醫療站目前無可空運之待送傷患';
      return false;
    }
    heli.st = 'inbound';
    heli.p = 0;
    heli.mode = 'airlift';
    heli.pid = cand.id;
    if (!silent) {
      msg = '🚁 已申請空勤直升機降落，執行傷患 #' + cand.id + '（' + TAC_SEVN[cand.sev] + '）重症空中後送';
      radio(
        inc,
        '降落場',
        '降落場已淨空，空勤直升機預計數秒內進場，準備空中後送傷患 #' + cand.id + '（不受地面塞車影響）！',
      );
    }
  } else {
    heli.st = 'inbound';
    heli.p = 0;
    heli.mode = 'supply';
    heli.pid = null;
    if (!silent) {
      msg = '🚁 已呼叫空運緊急輜重補給直飛降落場';
      radio(inc, '降落場', '空運緊急補給直升機進場中，將攜帶高壓氣瓶、大傷血漿耗材與飲水空投至降落場。');
    }
  }
  tSideH = '';
  return true;
}

// ===== 待命集結區志工集結與指派（搬運／醫療／照護／家屬） =====
function tacHistVolAssign(inc, role, delta, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.vol || !H.vol.asg || !(role in H.vol.asg)) return false;
  const V = H.vol;
  const roleNm = { haul: '輜重搬運', med: '醫療輔助', rehab: '照護補水', family: '家屬接待' };
  if (delta > 0) {
    if (V.pool <= 0) {
      if (!silent) msg = '集結區目前沒有可指派的待命志工';
      return false;
    }
    V.pool--;
    V.asg[role]++;
  } else if (delta < 0) {
    if (V.asg[role] <= 0) return false;
    V.asg[role]--;
    V.pool++;
  }
  if (!silent) msg = '已調整「' + roleNm[role] + '」志工為 ' + V.asg[role] + ' 名（集結待命 ' + V.pool + ' 名）';
  tSideH = '';
  return true;
}

// ===== 總覽與站點模式實時無線電 Chatter（不消耗模擬 rng()，僅於總覽／站點模式輕量播放） =====
function tacHistChatterStep(inc, dt, activePlayer) {
  const H = inc && inc.hist;
  if (!H || !H.chatter || !activePlayer || dt <= 0) return;
  if (H.view !== 'ov' && H.view !== 'stn') return;
  H.chatter.nextT -= dt;
  if (H.chatter.nextT > 0) return;
  H.chatter.nextT = 9.5 + (H.chatter.idx % 5) * 1.1;

  const lines = [];
  const M = H.med;
  const R = H.routes;
  const Bs = tacHistBoards(inc);
  const ld = typeof tacHistLogiDist === 'function' ? tacHistLogiDist(inc) : null;

  if (M && M.intake.length > 0) {
    lines.push(['二次檢傷官', '醫療站入口接收作業區送出傷患 ' + M.intake.length + ' 名，正進行二次檢傷分流。']);
  }
  if (M && M.queue.some((p) => p.sev === 'red')) {
    const rn = M.queue.filter((p) => p.sev === 'red').length;
    lines.push(['紅區醫療官', '紅區目前照護 ' + rn + ' 名危急傷患，已建立靜脈輸液，請後送官優先排車。']);
  }
  if (R && R.ambActors && R.ambActors.length > 0) {
    const a = R.ambActors[0];
    lines.push([
      a.cs,
      a.st === 'out'
        ? '已載運傷患駛離醫療站，沿出場道前往' + (a.hospNm || '目標醫院') + '。'
        : a.st === 'load'
          ? '已停靠醫療站裝載車道，正配合後送官上擔架。'
          : '正沿進場車道接近醫療站，請交管協助淨空路口。',
    ]);
  }
  if (ld && ld.airSp) {
    lines.push([
      '輜重組',
      ld.warnFar
        ? '氣瓶暨輜重區距部分站點較遠，推車搬運耗時增加，建議調整位置或增派搬運志工。'
        : '輜重推車正穩定往返醫療站、照護區與作業區補充氣瓶與耗材。',
    ]);
  }
  if (H.family) {
    const famSp = tacHistSpaceOf(inc, 'family');
    if (!famSp && H.family.intrusionRisk > 0.35) {
      lines.push(['醫療站', '多名焦急家屬在醫療站入口詢問傷患名單，建議開設家屬等候區引導。']);
    } else if (famSp) {
      lines.push(['家屬等候區', '家屬均已引導至等候區查核名單，現場情緒平穩。']);
    }
  }
  if (H.lz && tacHistSpaceOf(inc, 'lz')) {
    const hs = H.lz.heli.st;
    lines.push([
      '降落場',
      hs === 'idle'
        ? '降落場淨空警戒維持中，風向袋與標線正常，隨時可接應直升機。'
        : '注意下洗氣流！空勤直升機正在進場起降作業！',
    ]);
  }
  if (H.vol && H.vol.total > 0) {
    lines.push(['集結官', '目前有 ' + H.vol.total + ' 名志工於現場報到協助，待命 ' + H.vol.pool + ' 名可隨時調派。']);
  }
  for (let i = 0; i < Bs.length; i++) {
    const B = Bs[i];
    if (!B.done && tacSecLeft(B) > 0) {
      lines.push([
        String.fromCharCode(65 + i) + '區指揮',
        tacHistSecShort(inc, B, i) + '持續搜救中，尚有 ' + tacSecLeft(B) + ' 名受困待援，救出後直轉總覽醫療站。',
      ]);
      break;
    }
  }
  if (!lines.length) {
    lines.push(['總指揮站', '各站點與作業區無線電通聯正常，持續監控風向與後送動線。']);
  }

  const pick = lines[H.chatter.idx % lines.length];
  H.chatter.idx++;
  H.chatter.last = { cs: pick[0], s: pick[1], t: S.t };
  if (typeof chatSay === 'function') {
    chatSay(pick[0], pick[1], { urgent: pick[0] === '紅區醫療官' || pick[0] === '降落場' });
  }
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

// 每幀由 tacHistStep 呼叫的 Phase 3 + 延伸系統動態更新
function tacHistOpsStep(inc, dt, activePlayer) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return;
  const L = H.logi;
  if (L && (L.air <= 0 || L.med <= 0 || L.rehab <= 0)) E.dryAny = 1;
  E.downWarnN = Math.max(E.downWarnN || 0, Object.keys(H.windWarn || {}).length);
  tacHistScanEsc(inc);
  if (dt <= 0) return;

  const Bs = tacHistBoards(inc);

  // 1) 集結區志工陸續集結報到（上限 12 人，設於捷運站／學校／廣場更快）
  if (H.vol && tacHistSpaceOf(inc, 'stage') && H.vol.total < (H.vol.max || 12)) {
    const stgSp = tacHistSpaceOf(inc, 'stage');
    const rate = stgSp && (stgSp.ty === 'mrtplaza' || stgSp.ty === 'school' || stgSp.ty === 'plaza') ? 1.35 : 1;
    H.vol.musterT -= dt * rate;
    if (H.vol.musterT <= 0) {
      H.vol.total++;
      H.vol.pool++;
      H.vol.musterT = 22;
    }
  }

  // 1.5) 警力隨時間自動增援（轄區分局波次）＋ 申請之交通隊／保安大隊／義交到場結算
  if (typeof tacHistPolSupEnsure === 'function') {
    const P = tacHistPolSupEnsure(inc);
    if (P) {
      if (P.reqTrafficCd > 0) P.reqTrafficCd = Math.max(0, P.reqTrafficCd - dt);
      if (P.reqBaoCd > 0) P.reqBaoCd = Math.max(0, P.reqBaoCd - dt);
      if (P.reqYijiaoCd > 0) P.reqYijiaoCd = Math.max(0, P.reqYijiaoCd - dt);

      // 隨時間自動抵達之轄區警力增援（最多 4 波，每波 +2 組空間警力）
      if (P.autoWaves < 4) {
        P.autoT = (P.autoT || 55) - dt;
        if (P.autoT <= 0) {
          P.autoWaves++;
          P.baseBonus = (P.baseBonus || 0) + 2;
          P.autoT = 65;
          // 自動補位至尚缺警力的已開站空間，減輕玩家微操負擔
          let rem = 2;
          if (H.map && H.map.spaces) {
            for (const sp of H.map.spaces) {
              if (rem <= 0) break;
              const need = tacHistSpacePolNeed(sp);
              if (sp.stations.length > 0 && sp.police < need) {
                const add = Math.min(rem, need - sp.police);
                sp.police += add;
                rem -= add;
              }
            }
          }
          radio(
            inc,
            '轄區警力',
            '第 ' +
              P.autoWaves +
              ' 波分局增援警力（+2 組）已抵達現場報到，全戰區管制上限提升至 ' +
              tacHistPoliceCap(inc) +
              ' 組！',
          );
          tSideH = tBotH = '';
        }
      }

      // 申請中增援單位（交通隊／保安大隊／義交）倒數抵達
      for (let i = P.pending.length - 1; i >= 0; i--) {
        const item = P.pending[i];
        item.eta -= dt;
        if (item.eta <= 0) {
          P.pending.splice(i, 1);
          if (item.kind === 'traffic') {
            P.trafficCap = (P.trafficCap || 0) + item.qty;
            radio(inc, '交通大隊', '增援交通警察 ' + item.qty + ' 組已到場，可派駐動線路口指揮交通消除塞車！');
          } else if (item.kind === 'bao') {
            P.baoCap = (P.baoCap || 0) + item.qty;
            if (H.family) H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - 0.3);
            radio(
              inc,
              '保安大隊',
              '增援保安大隊 ' + item.qty + ' 組已抵達（空間封鎖力 +' + item.qty * 2 + '、強化防闖入與維安）！',
            );
          } else if (item.kind === 'yijiao') {
            P.yijiaoCap = (P.yijiaoCap || 0) + item.qty;
            radio(inc, '義交中隊', '增援義交人員 ' + item.qty + ' 名已集結報到，可立即支援外圍路口疏導！');
          }
          tSideH = tBotH = '';
        }
      }
      // 保安大隊在場時持續協助壓低家屬闖入風險
      if (P.baoCap > 0 && H.family && H.family.intrusionRisk > 0) {
        H.family.intrusionRisk = Math.max(0, H.family.intrusionRisk - dt * 0.025 * P.baoCap);
      }
    }
  }

  // 2) 家屬等候區動態（隨救出／傷亡出現焦急家屬；未設家屬區會升高醫療站闖入風險）
  if (H.family) {
    const F = H.family;
    if (F.cd > 0) F.cd = Math.max(0, F.cd - dt);
    const famSp = tacHistSpaceOf(inc, 'family');
    const totCase = Bs.reduce((a, b) => a + (b.resc || 0) + (b.lost || 0), 0) + (H.med ? H.med.queue.length : 0);
    const targetFam = Math.min(10, Math.floor(totCase * 0.45));
    if (F.waiting + F.reunited < targetFam) {
      F._arrT = (F._arrT || 0) + dt;
      if (F._arrT >= 8) {
        F._arrT = 0;
        F.waiting++;
      }
    }
    if (famSp) {
      const volFam = H.vol && H.vol.asg ? H.vol.asg.family || 0 : 0;
      const indoorBon = famSp.indoor ? 1.35 : 1;
      F.intrusionRisk = Math.max(0, F.intrusionRisk - dt * 0.06 * indoorBon * (1 + volFam * 0.4));
      if (volFam > 0 && F.waiting > 0) {
        F._volT = (F._volT || 0) + dt * volFam;
        if (F._volT >= 14) {
          F._volT = 0;
          F.waiting--;
          F.reunited++;
        }
      }
    } else if (F.waiting > 0) {
      F.intrusionRisk = Math.min(1, F.intrusionRisk + dt * 0.018 * Math.min(3, F.waiting));
    }
  }

  // 3) 降落場直升機航程動畫與任務完成
  if (H.lz && H.lz.heli) {
    const heli = H.lz.heli;
    if (heli.cd > 0) heli.cd = Math.max(0, heli.cd - dt);
    if (heli.st === 'inbound') {
      heli.p = Math.min(1, heli.p + dt * 0.22);
      if (heli.p >= 1) {
        heli.st = 'landed';
        heli.p = 0;
      }
    } else if (heli.st === 'landed') {
      heli.p = Math.min(1, heli.p + dt * 0.28);
      if (heli.p >= 1) {
        if (heli.mode === 'airlift') {
          const idx = H.med.queue.findIndex((p) => p.id === heli.pid);
          const pat = idx >= 0 ? H.med.queue.splice(idx, 1)[0] : H.med.queue.shift();
          if (pat) {
            if (pat.pairId) for (const x of H.med.queue) if (x.pairId === pat.pairId) x.pairId = 0;
            const oB = Bs[pat.secIdx] || Bs[0];
            if (oB) oB.tx = (oB.tx || 0) + 1;
            H.med.txTotal++;
            heli.airliftN++;
            radio(
              inc,
              '空勤直升機',
              '傷患 #' + pat.id + '（' + TAC_SEVN[pat.sev] + '）已登機起飛，直飛醫學中心創傷病房！',
            );
          }
        } else if (heli.mode === 'supply') {
          L.air = 100;
          L.med = 100;
          L.rehab = 100;
          L.warnA = L.warnM = L.warnR = 0;
          heli.supplyN++;
          radio(inc, '空勤直升機', '緊急空運輜重物資已於降落場卸載完成，全戰區氣瓶／醫療／飲水補滿至 100%！');
        }
        heli.st = 'outbound';
        heli.p = 0;
      }
    } else if (heli.st === 'outbound') {
      heli.p = Math.min(1, heli.p + dt * 0.26);
      if (heli.p >= 1) {
        heli.st = 'idle';
        heli.p = 0;
        heli.pid = null;
        heli.cd = 32;
      }
    }
  }

  // 4) 總覽與站點模式無線電 Chatter
  tacHistChatterStep(inc, dt, activePlayer);

  if (!activePlayer) return;
  if (!E.windDone && tacHistHasPlume(inc)) {
    E.windT = Math.max(0, E.windT - dt);
    if (E.windT <= 0) tacHistWindShift(inc);
  }
  const hasActivity =
    Bs.some((B) => B.resc > 0 || B.lost > 0 || (B.pts && B.pts.length > 0)) || (H.med && H.med.queue.length > 0);
  if (!E.pressDone && !E.press && !E.mediaInc && hasActivity) {
    E.pressT = Math.max(0, E.pressT - dt);
    if (E.pressT <= 0) tacHistTriggerPress(inc);
  }
  const maxMediaPool = TAC_HIST_MEDIA_INC.length + tacHistScenIncPool(inc).length;
  if (!E.mediaInc && !E.press && hasActivity && E.mediaIncUsed.length < maxMediaPool) {
    E.mediaIncT = Math.max(0, E.mediaIncT - dt);
    if (E.mediaIncT <= 0) tacHistTriggerMediaInc(inc);
  }
}

// 總覽與聯訪處側欄頂部：聯訪記者會決策卡 ＋ 聯訪突發事件卡 ＋ 分區 AI 緊急求助橫幅
function tacHistOpsAlertsHTML(inc) {
  const H = tacHistEnsure(inc);
  const E = tacHistEvEnsure(inc);
  if (!H || !E) return '';
  let h = '';
  if (E.press) {
    const P = E.press;
    h +=
      '<div class="tdec th-alert-amber">' +
      '<b>' +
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
  if (E.mediaInc) {
    const MI = E.mediaInc;
    h +=
      '<div class="tdec th-alert-violet">' +
      '<b>' +
      esc(MI.title) +
      '</b><div class="sub">' +
      esc(MI.desc) +
      '</div>' +
      MI.opts
        .map(
          (o, i) =>
            '<button data-thminc="' + i + '">' + (i + 1) + '. ' + esc(o[0]) + '<span>' + esc(o[1]) + '</span></button>',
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
  const R = H.routes && H.routes.metrics;
  const oneWayOk = !!(R && R.validIn && R.validOut && R.overlaps.length === 0);
  const sepEvac = oneWayOk || !!(H.evacSide && H.evacSide !== H.stageSide);
  if (oneWayOk) {
    hs += 12;
    notes.push('✓ 手拉單向分離進出場救護動線（' + R.status + '），大傷後送效率優異');
  } else if (R && R.overlaps && R.overlaps.length > 0) {
    hs -= 6;
    notes.push('進出場救護路線存在 ' + R.overlaps.length + ' 格重疊交錯，造成救護車動線打結');
  } else if (sepEvac) {
    hs += 10;
    notes.push('✓ 劃設獨立救護引導後送路線（' + TAC_SDN[H.evacSide] + '側），大傷後送流暢');
  } else if (!H.evacSide) {
    hs -= 5;
    notes.push('未指定救護引導後送路線，建議於總指揮總覽規劃進出場單向動線');
  } else {
    notes.push('救護後送路線與集結區設於同側，建議分流以減少擁擠');
  }
  const dwN = E.downWarnN || 0;
  if (dwN === 0) {
    hs += 8;
  } else {
    hs -= Math.min(16, dwN * 8);
    notes.push('有站點曾設於下風處受煙毒影響（' + dwN + ' 次警告），應隨時依風向移至上風側或室內空間');
  }
  const totLost = Bs.reduce((a, b) => a + (b.lost || 0), 0);
  const morgSp = typeof tacHistSpaceOf === 'function' ? tacHistSpaceOf(inc, 'morgue') : null;
  const clash = (H.morgue.open && H.zones.media === H.zones.morgue) || !!(morgSp && morgSp.exposure === 'high');
  if (totLost > 0) {
    if (H.morgue.open && H.morgue.exposed === 0 && !clash) {
      hs += 7;
      notes.push('✓ 遺體暫時放置處妥善搭設於低曝光空間並與聯訪處分離');
    } else {
      hs -= 10;
      notes.push(
        clash
          ? '遺體暫置處曝光度過高或與聯訪處重疊，造成媒體畫面外洩風險'
          : '現場出現罹難者但未及時開設遺體暫置處妥善安置',
      );
    }
  }
  if (H.family && tacHistSpaceOf(inc, 'family')) {
    hs += 4;
    notes.push('✓ 開設家屬等候區妥善引導查核名單，避免家屬湧入醫療站');
  }
  if (H.lz && H.lz.heli && (H.lz.heli.airliftN > 0 || H.lz.heli.supplyN > 0)) {
    hs += 4;
    notes.push('✓ 善用降落場空勤支援（空運後送 ' + H.lz.heli.airliftN + ' 人／空投 ' + H.lz.heli.supplyN + ' 次）');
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
  const apArea = typeof AP !== 'undefined' ? AP : null;
  const where =
    kind === 'airlanding' && apArea
      ? (x, y) => x >= apArea.x0 && x <= apArea.x1 && y >= apArea.y0 && y <= apArea.y1
      : null;
  /** @type {Incident | null} */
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

function tacHistHqLaunchHTML() {
  let h =
    '<div class="shopg">🏛 歷史性重大災難模擬啟動 <span class="sub">（免經費・直接於戰略地圖出題，體驗空間總覽、9 站配置、二次檢傷與後送排程）</span></div><div class="buy hqbuy">';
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
  return h;
}

function tacHistHqLogHTML() {
  const logs = Array.isArray(S.histLog) ? S.histLog : [];
  if (!logs.length) return '';
  let h =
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
  return h;
}
