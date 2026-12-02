// 局本部全車系客製化改裝引擎：涵蓋 19 種消防／救護／特種載具（16 種 2D 器材櫃網格＋3 種純升級）、前置規則、載重／電力硬上限與實戰效能衍生
'use strict';
const VEH_TPL_KEY='kcfb.vcfg';

// ===== 6 大車系分類（供局本部改裝台分頁使用） =====
const VEH_CATS=[
 {id:'fire',label:'滅火主力',codes:['11','16','57','61','機']},
 {id:'aerial',label:'高空雲梯',codes:['21','31']},
 {id:'rescue',label:'救助特搜',codes:['71','搜']},
 {id:'hazvent',label:'化災排煙',codes:['51','75']},
 {id:'cmdems',label:'指揮救護',codes:['41','指','91','99']},
 {id:'spec',label:'勤務特種',codes:['43','警','艇','履']}
];

// ===== 車體本體升級定義（不佔器材櫃格位） =====
const VEH_BODY={
 pump:{
  label:'車載主幫浦系統',
  tiers:{
   mech:{n:'雙行程機械幫浦',short:'機械幫浦',w:0,p:0,cost:0,pumpMult:1.0,desc:'傳統雙行程機械幫浦：可靠性高且不耗車電（無法搭配 CAFS 系統）'},
   elec_ctrl:{n:'電腦穩壓幫浦',short:'電腦穩壓幫浦',w:85,p:1.1,cost:2600,pumpMult:1.18,desc:'微電腦自動穩壓控制：射水壓制 +18%、自動維持放水壓力（安裝 CAFS 泡沫系統之必備前置）'}
  },
  order:['mech','elec_ctrl']
 },
 subpump:{
  label:'抽水幫浦系統',
  tiers:{
   none:{n:'未裝配獨立抽水幫浦',short:'無抽水幫浦',w:0,p:0,cost:0,supplyMult:1.0,desc:'依賴車載主幫浦取水'},
   mech:{n:'抽水幫浦',short:'抽水幫浦',w:95,p:0,cost:0,supplyMult:1.12,desc:'可攜式／車載機械抽水幫浦：免耗車電，水源佔水與中繼抽水 +12%'},
   elec:{n:'電動抽水幫浦',short:'電動抽水幫浦',w:65,p:1.2,cost:2200,supplyMult:1.35,desc:'高揚程電動抽水幫浦：減重 30 kg、免排廢氣，河川與移動式水槽抽水中繼效率 +35%'}
  },
  order:['none','mech','elec']
 },
 subpump61:{
  label:'抽水幫浦系統',
  tiers:{
   mech:{n:'抽水幫浦',short:'抽水幫浦',w:95,p:0,cost:0,supplyMult:1.15,desc:'水庫車標配機械抽水幫浦，適合河川／蓄水池取水'},
   elec:{n:'電動抽水幫浦',short:'電動抽水幫浦',w:65,p:1.2,cost:2400,supplyMult:1.42,desc:'高流量電動抽水幫浦：減重 30 kg，水源中繼與大流量供水速度 +42%'}
  },
  order:['mech','elec']
 },
 foam:{
  label:'車載泡沫系統',
  tiers:{
   none:{n:'無泡沫系統',short:'無',w:0,p:0,cost:0,foam:0,cafs:0,waterSave:1,desc:'標準清水幫浦配置'},
   foam:{n:'泡沫系統',short:'泡沫系統',w:180,p:.4,cost:2200,foam:1,cafs:0,waterSave:1,desc:'加裝泡沫比例混合與原液槽，依 ROE 啟用泡沫瞄（油類火滅火大幅提升）'},
   cafs:{n:'CAFS 泡沫系統（省水）',short:'CAFS 省水',w:290,p:.9,cost:4800,foam:1,cafs:1,waterSave:.65,reqPump:'elec_ctrl',desc:'壓縮空氣泡沫系統（須先升級電腦穩壓幫浦）：省水 35% 並提升抑煙與滅火效率'}
  },
  order:['none','foam','cafs']
 },
 foam57:{
  label:'泡沫／CAFS 系統',
  tiers:{
   foam:{n:'標準泡沫系統',short:'泡沫系統',w:160,p:.4,cost:0,foam:1,cafs:0,waterSave:.92,desc:'標準比例混合泡沫原液槽'},
   cafs:{n:'CAFS 泡沫系統（省水）',short:'CAFS 省水',w:260,p:.9,cost:2600,foam:1,cafs:1,waterSave:.65,reqPump:'elec_ctrl',desc:'壓縮空氣泡沫系統（須電腦穩壓幫浦）：省水 35%、油類與化災抑煙極佳'},
   cafs_hi:{n:'高倍率 CAFS 泡沫系統',short:'高倍率 CAFS',w:340,p:1.4,cost:5200,foam:1,cafs:1,waterSave:.55,foamPow:1.22,reqPump:'elec_ctrl',desc:'雙混流高倍率 CAFS（須電腦穩壓幫浦）：省水 45%、泡沫壓制威力額外 +22%'}
  },
  order:['foam','cafs','cafs_hi']
 },
 arff_turret:{
  label:'機場車頂砲塔系統',
  tiers:{
   std:{n:'大流量車頂砲塔',short:'大流量砲塔',w:180,p:.5,cost:0,arffPow:1.0,hret:0,desc:'標準機場大流量車頂水／泡沫砲塔'},
   hret:{n:'HRET 伸縮臂穿刺噴嘴（Snozzle）',short:'HRET 穿刺臂',w:420,p:1.6,cost:5600,arffPow:1.32,hret:1,desc:'高伸展穿刺滅火臂：可直接刺穿機身／密閉空間射出泡沫，航機與油槽火勢壓制 +32%'}
  },
  order:['std','hret']
 },
 foamliq_chem:{
  label:'泡沫原液配方（泡沫／化災車系）',
  tiers:{
   afff:{n:'AFFF（C6）水成膜泡沫',short:'AFFF(C6)',w:0,p:0,cost:0,foamChemMult:1.0,ecoBonus:0,desc:'標準 C6 氟素水成膜泡沫原液：油料表面迅速成膜滅火'},
   arafff:{n:'AR-AFFF（C6）抗醇泡沫',short:'AR-AFFF(C6)',w:25,p:0,cost:1800,foamChemMult:1.25,ecoBonus:0,desc:'抗極性溶劑泡沫原液：酒精／溶劑／化工槽火災壓制與中和覆蓋 +25%，防止泡沫破裂'},
   f3:{n:'F3 無氟環保泡沫',short:'F3 無氟泡沫',w:35,p:0,cost:3400,foamChemMult:1.35,ecoBonus:1,desc:'次世代無氟環保泡沫（不含 PFAS）：油化火災壓制 +35%，零環境汙染可獲額外環保評鑑加分'}
  },
  order:['afff','arafff','f3']
 },
 foamliq_cafs:{
  label:'泡沫原液配方（CAFS／ARFF）',
  tiers:{
   afff:{n:'AFFF（C6）水成膜泡沫',short:'AFFF(C6)',w:0,p:0,cost:0,foamChemMult:1.0,ecoBonus:0,desc:'標準 C6 氟素水成膜泡沫原液（搭配車載泡沫／CAFS 或 ARFF 砲塔使用）'},
   f3:{n:'F3 無氟環保泡沫',short:'F3 無氟泡沫',w:30,p:0,cost:2800,foamChemMult:1.30,ecoBonus:1,reqFoam:1,desc:'次世代無氟環保泡沫（須具備泡沫／CAFS 系統）：油化火災壓制 +30%，零 PFAS 環保加分'}
  },
  order:['afff','f3']
 },
 ladder11:{
  label:'車頂掛梯規格',
  tiers:{
   alum2:{n:'工業用鋁合金雙節梯',short:'鋁雙節梯',w:32,p:0,cost:0,lad11F:0,ladInsul:0,desc:'標準鋁合金雙節拉梯，輕便耐用但具導電性'},
   fg3:{n:'玻璃纖維絕緣三節梯',short:'玻纖絕緣三節梯',w:48,p:0,cost:2000,lad11F:1,ladInsul:1,desc:'絕緣玻璃纖維三節拉梯：架梯可達樓層 +1F，且防感電大幅降低電氣／太陽能板火場風險'}
  },
  order:['alum2','fg3']
 },
 ladder16:{
  label:'車頂掛梯規格',
  tiers:{
   alum2:{n:'工業用鋁合金雙節梯',short:'鋁雙節梯',w:28,p:0,cost:0,lad11F:0,ladInsul:0,desc:'標準鋁合金雙節拉梯，適合巷弄快速架梯'},
   fg2:{n:'玻璃纖維絕緣雙節梯',short:'玻纖絕緣雙節梯',w:34,p:0,cost:1500,lad11F:0,ladInsul:1,desc:'絕緣玻璃纖維雙節梯：防感電強化，降低巷弄高壓電線與太陽能板火場感電風險'}
  },
  order:['alum2','fg2']
 },
 lad21:{
  label:'直線雲梯車體規格（高度／車長抉擇）',
  tiers:{
   '18':{n:'18m 直線雲梯（輕快型｜約 6F）',short:'18m 雲梯',w:0,p:0,cost:0,ladH:18,ladF:6,ladLen:8.6,ladSpd:1.06,desc:'車長 8.6m｜可達 6 樓，車體緊湊、行車速度 +6% 且載重充裕'},
   '30':{n:'30m 直線雲梯（標準型｜約 10F）',short:'30m 雲梯',w:260,p:.4,cost:2400,ladH:30,ladF:10,ladLen:10.4,ladSpd:1.0,desc:'車長 10.4m｜可達 10 樓，高樓救災標準主力配置'},
   '50':{n:'50m 直線雲梯（重型長梯｜約 16F）',short:'50m 雲梯',w:620,p:.9,cost:5800,ladH:50,ladF:16,ladLen:12.4,ladSpd:.91,desc:'車長 12.4m｜可達 16 樓超高樓層，但車身較長、重載且行車速度 -9%'}
  },
  order:['18','30','50']
 },
 lad31:{
  label:'曲折雲梯車體規格（高度／車長抉擇）',
  tiers:{
   '30':{n:'30m 曲折雲梯（機動型｜約 10F）',short:'30m 曲折梯',w:0,p:0,cost:0,ladH:30,ladF:10,ladLen:10.0,ladSpd:1.05,desc:'車長 10.0m｜可達 10 樓，關節靈活、行車速度 +5% 且架梯快速'},
   '50':{n:'50m 曲折雲梯（標準高樓｜約 16F）',short:'50m 曲折梯',w:360,p:.6,cost:3200,ladH:50,ladF:16,ladLen:11.6,ladSpd:1.0,desc:'車長 11.6m｜可達 16 樓，跨障礙物與高樓工作平台主力'},
   '70':{n:'70m 曲折雲梯（旗艦超高層｜約 22F）',short:'70m 曲折梯',w:780,p:1.2,cost:7200,ladH:70,ladF:22,ladLen:13.6,ladSpd:.88,desc:'車長 13.6m｜可達 22 樓超高層大樓，超重長軸底盤須升級且行車速度 -12%'}
  },
  order:['30','50','70']
 },
 ladnozzle:{
  label:'雲梯砲塔與防護系統',
  tiers:{
   std:{n:'雲梯瞄子',short:'雲梯瞄子',w:45,p:.2,cost:0,ladPow:1.0,ladShield:0,desc:'標準雲梯前端高空瞄子'},
   curtain:{n:'雲梯瞄子（水廉防護模組）',short:'水廉防護瞄子',w:95,p:.6,cost:2600,ladPow:1.25,ladShield:1,desc:'加裝工作平台自保水廉噴嘴：高空射水效率 +25%，並大幅降低平台人員熱輻射傷害'}
  },
  order:['std','curtain']
 },
 decon_sys:{
  label:'車載除污設施',
  tiers:{
   corridor:{n:'除污走廊',short:'除污走廊',w:140,p:.2,cost:0,deconMult:1.0,desc:'標準折疊式洗消除污走廊與水池'},
   heated_tent:{n:'快充加溫除污帳',short:'快充加溫除污帳',w:240,p:1.5,cost:3800,deconMult:1.65,desc:'充氣式恆溫多通道除污帳：除污速度 +65%、大幅減緩洗消人員失溫與疲勞'}
  },
  order:['corridor','heated_tent']
 },
 cmd41:{
  label:'指揮管理系統',
  tiers:{
   board:{n:'戰術白板',short:'戰術白板',w:20,p:0,cost:0,icpBonus:1.0,teleBoard:0,desc:'傳統手寫磁吸戰術白板與人員管制板'},
   eboard:{n:'戰術電子白板',short:'戰術電子白板',w:45,p:.7,cost:2200,icpBonus:1.10,teleBoard:0,desc:'觸控數位戰術白板：即時標註火場分區與建築圖資，全場作業協同 +10%'},
   tele:{n:'遙測管制站',short:'遙測管制站',w:85,p:1.4,cost:4600,icpBonus:1.18,teleBoard:1,desc:'整合氣瓶／人員電子遙測管制：全場協同 +18%、自動回傳入室各組氣量與安全預警'}
  },
  order:['board','eboard','tele']
 },
 cmdmcv:{
  label:'行動指揮中心系統',
  tiers:{
   board:{n:'戰術白板',short:'戰術白板',w:35,p:0,cost:0,icpBonus:1.05,teleBoard:0,desc:'大型車載戰術白板與管制桌'},
   eboard:{n:'戰術電子白板',short:'戰術電子白板',w:65,p:.8,cost:2200,icpBonus:1.12,teleBoard:0,desc:'雙螢幕數位戰術白板：全場協同 +12%'},
   tele:{n:'遙測管制站',short:'遙測管制站',w:110,p:1.5,cost:4600,icpBonus:1.20,teleBoard:1,desc:'全頻段人員與氣量遙測管制站：全場協同 +20%、免等人工抄表即時監控'},
   wall:{n:'行動指揮螢幕牆',short:'行動指揮螢幕牆',w:210,p:2.8,cost:7800,icpBonus:1.30,teleBoard:1,cmdWall:1,desc:'多聯螢幕作戰指揮牆＋空拍即時影像整合：全場協同 +30%、跨大隊增援與幕僚調度效率大幅提升'}
  },
  order:['board','eboard','tele','wall']
 },
 cmdradio:{
  label:'指揮通訊中繼系統',
  tiers:{
   repeater:{n:'無線電中繼台',short:'無線電中繼台',w:55,p:1.0,cost:0,cmdBonus:1.08,repeater:1,desc:'標配車載無線電中繼台：全場各組通訊穩定 +8%'},
   dual_hi:{n:'數位雙頻＋高功率中繼台',short:'雙頻高功率中繼',w:95,p:1.9,cost:3400,cmdBonus:1.16,repeater:2,desc:'數位雙頻高功率中繼系統：穿透地下室與高樓死角，全場各組通訊與指揮協同 +16%'}
  },
  order:['repeater','dual_hi']
 },
 satcom:{
  label:'衛星通訊模組（選配）',
  tiers:{
   none:{n:'未裝配',short:'無衛星通訊',w:0,p:0,cost:0,satcom:0,desc:'僅使用地面無線電與行動網路'},
   sat:{n:'衛星通訊',short:'衛星通訊',w:65,p:1.3,cost:3600,satcom:1,desc:'車頂低軌／同步衛星通訊天線：山區、港口與大災斷網環境仍保持全場指揮加成 +8% 並加速支援調度'}
  },
  order:['none','sat']
 },
 medtent:{
  label:'現場醫療帳篷系統',
  tiers:{
   canopy:{n:'醫療天幕',short:'醫療天幕',w:55,p:0,cost:0,tentMult:1.0,negPress:0,desc:'輕量快搭式現場醫療遮陽天幕（減重省電）'},
   tent:{n:'醫療帳篷',short:'醫療帳篷',w:125,p:.4,cost:1800,tentMult:1.22,negPress:0,desc:'標準四面圍布野戰醫療帳篷：檢傷／治療區穩定度 +22%'},
   neg_tent:{n:'速充式負壓帳',short:'速充式負壓帳',w:210,p:1.6,cost:4600,tentMult:1.45,negPress:1,desc:'快速充氣負壓隔離醫療帳：檢傷治療效率 +45%、可隔離濃煙／化災汙染源並顯著抑制傷患惡化'}
  },
  order:['canopy','tent','neg_tent']
 },
 winch:{
  label:'車頭拖吊絞盤',
  tiers:{
   mech:{n:'絞盤',short:'機械絞盤',w:55,p:0,cost:0,winchMult:1.0,desc:'標準機械／手控車頭牽引絞盤'},
   elec:{n:'電動絞盤',short:'電動絞盤',w:72,p:1.1,cost:1800,winchMult:1.28,desc:'高拉力無刷電動絞盤：車禍牽引、邊坡拖救與山域脫困效率 +28%'}
  },
  order:['mech','elec']
 },
 fan75:{
  label:'車載排煙主力系統',
  tiers:{
   std:{n:'車載排煙機',short:'車載排煙機',w:220,p:.4,cost:0,ventMult:1.0,ventCool:0,desc:'標準大口徑渦輪排煙機（俯視圖：單圓風扇）'},
   hiflow:{n:'高風量排煙機',short:'高風量排煙機',w:320,p:1.4,cost:3200,ventMult:1.45,ventCool:0,desc:'雙渦輪高風量正／負壓排煙機：濃煙排除速度 +45%（俯視圖：雙葉大風口）'},
   mistcannon:{n:'水霧排煙砲',short:'水霧排煙砲',w:460,p:2.2,cost:5800,ventMult:1.75,ventCool:1,desc:'高壓細水霧＋巨量氣流排煙砲：排煙 +75% 並同步降溫抑閃燃（俯視圖：車頂重型水霧砲筒）'}
  },
  order:['std','hiflow','mistcannon']
 },
 det75:{
  label:'隨車氣體偵檢儀',
  tiers:{
   fivegas:{n:'五用氣體偵測器',short:'五用氣體偵測',w:12,p:.2,cost:0,detMult:1.0,desc:'排煙車標配五用複合氣體偵測器，監控排煙區 CO 與可燃氣體'},
   pid:{n:'PID 偵測器',short:'PID 偵測器',w:14,p:.5,cost:2400,detMult:1.65,desc:'光離子化（PID）精密偵檢儀：毒氣與揮發性有機物辨識速度 +65%'}
  },
  order:['fivegas','pid']
 },
 boatprop:{
  label:'推進系統抉擇',
  tiers:{
   prop:{n:'螺旋槳推進',short:'螺旋槳推進',w:0,p:0,cost:0,boatSpd:1.0,boatSafe:1.0,desc:'傳統舷外機螺旋槳：結構簡單耐操、油耗低'},
   jet:{n:'噴流推進',short:'噴流推進',w:35,p:0,cost:2800,boatSpd:1.35,boatSafe:1.30,desc:'無外露槳葉噴射推進：急流淺灘防纏繞雜物，水面搜救機動速度 +35%、近岸救援更安全'}
  },
  order:['prop','jet']
 },
 boatgear:{
  label:'水域搜救輔助配備',
  tiers:{
   std:{n:'標準水域搜救組',short:'標準水域組',w:0,p:0,cost:0,boatSrch:1.0,desc:'標準救生衣、拋繩袋與手提防水燈'},
   pro:{n:'強化探照＋水域數位通訊',short:'強化水域通訊',w:20,p:0,cost:1600,boatSrch:1.25,desc:'高亮度防水探照燈與水域數位通訊，落水者定位與打撈效率 +25%'}
  },
  order:['std','pro']
 },
 robomod:{
  label:'機器人核心模組抉擇',
  tiers:{
   endure:{n:'高續航模組',short:'高續航模組',w:0,p:0,cost:0,roboEndure:1.45,roboSens:0,desc:'大容量防爆電池＋強化水冷外殼：高溫熱區作戰續航 +45%、耐火耐爆大幅提升'},
   sensor:{n:'高解析感測器',short:'高解析感測器',w:0,p:0,cost:2600,roboEndure:1.0,roboSens:1,desc:'紅外線熱顯像雲台＋多氣體感測器：深入熱區即自動回傳火點與化學物質判讀（加速辨識＋搜救）'}
  },
  order:['endure','sensor']
 },
 robonoz:{
  label:'機器人砲塔射水系統抉擇',
  tiers:{
   turbo25:{n:'2.5 吋渦輪瞄',short:'2.5 吋渦輪瞄',w:0,p:0,cost:0,roboPow:1.22,roboCafs:0,desc:'大流量 2.5 吋遙控渦輪水砲：遠距穿透壓制威力 +22%'},
   cafs:{n:'CAFS 泡沫瞄',short:'CAFS 泡沫瞄',w:0,p:0,cost:3200,roboPow:1.10,roboCafs:1,desc:'壓縮空氣泡沫砲塔：依 ROE 自動出 CAFS 泡沫瞄，省水 35% 並專克油料／化工火災'}
  },
  order:['turbo25','cafs']
 },
 robofront:{
  label:'前掛作業模組',
  tiers:{
   none:{n:'無前掛模組',short:'無前掛',w:0,p:0,cost:0,roboFront:0,desc:'標準輕量車頭配置'},
   plow:{n:'液壓清障推鏟／拖曳掛鉤',short:'液壓推鏟／拖鉤',w:65,p:.4,cost:2600,roboFront:1,desc:'前掛油壓清障推鏟與重載拖曳鉤：協助排除火場／坍塌障礙與水帶拖拉，清障救援與熱區推進 +35%'}
  },
  order:['none','plow']
 },
 robocomm:{
  label:'導航避障與通訊系統',
  tiers:{
   rc:{n:'一般遙控',short:'一般遙控',w:0,p:0,cost:0,roboComm:0,desc:'傳統視距無線遙控操作'},
   lidar_hop:{n:'光達自主避障＋跳頻中繼天線',short:'光達避障＋中繼',w:22,p:.5,cost:3400,roboComm:1,desc:'3D 光達自主避障在濃煙零能見度仍可高速行進（+30%），並兼任火場深處無線電跳頻中繼節點'}
  },
  order:['rc','lidar_hop']
 },
 robovent:{
  label:'微型排煙模組',
  tiers:{
   none:{n:'未裝配排煙風扇',short:'無排煙扇',w:0,p:0,cost:0,roboVent:0,desc:'未配置車載排煙風扇'},
   micro_mist:{n:'車載微型水霧排煙風扇',short:'微型水霧排煙扇',w:48,p:.6,cost:3000,roboVent:1,desc:'隨機器人深入熱區同步釋放細水霧與正壓氣流：自動抽取所在隔間濃煙並輔助降溫抑閃燃'}
  },
  order:['none','micro_mist']
 },
 comp:{
  label:'空氣罐充機（車載空壓機）',
  tiers:{
   mech:{n:'機械空壓機',short:'機械空壓機',w:240,p:0,cost:0,airTime:3.0,fwdAirTime:4.0,airFatBonus:0,desc:'傳統機械傳動高壓空氣罐充機：換瓶 3.0 秒，免耗車載電力但重量較重'},
   elec:{n:'電動空壓機',short:'電動空壓機',w:175,p:1.5,cost:2400,airTime:2.1,fwdAirTime:2.8,airFatBonus:.05,desc:'電動高壓空壓機：減重 65 kg、氣瓶充填區換瓶縮短至 2.1 秒（前進指揮所 2.8 秒）'},
   digital:{n:'數位空壓機',short:'數位空壓機',w:195,p:2.2,cost:4600,airTime:1.4,fwdAirTime:1.9,airFatBonus:.12,desc:'智慧數位雙缸空壓機：全自動恆壓極速充填（1.4 秒換瓶），並降低隊員換瓶後疲勞累積'}
  },
  order:['mech','elec','digital']
 },
 stretcher:{
  label:'擔架與裝載系統',
  tiers:{
   std:{n:'擔架',short:'擔架',w:48,p:0,cost:0,loadMult:1.0,handoverMult:1.0,rehabBonus:1.0,desc:'標準手動折疊式救護擔架'},
   elec:{n:'電動擔架',short:'電動擔架',w:78,p:.9,cost:2400,loadMult:.70,handoverMult:.80,rehabBonus:1.15,desc:'電動液壓升降擔架：傷患裝載快 30%、到院交接快 20%、後勤照護恢復 +15%'},
   elec_lift:{n:'電動擔架＋擔架舉升器',short:'電動擔架＋舉升器',w:145,p:1.6,cost:4800,loadMult:.50,handoverMult:.65,rehabBonus:1.30,desc:'電動擔架搭配尾門油壓舉升系統：傷患裝載快 50%、到院交接快 35%、後勤照護恢復 +30%'}
  },
  order:['std','elec','elec_lift']
 },
 stairchair:{
  label:'樓梯搬運設備',
  tiers:{
   manual:{n:'手動搬運椅',short:'手動搬運椅',w:14,p:0,cost:0,stairMult:1.0,desc:'標準折疊式手動樓梯搬運椅'},
   crawler:{n:'電動履帶爬梯機',short:'電動履帶爬梯機',w:34,p:.5,cost:2200,stairMult:.72,desc:'電動履帶式上下樓爬梯機：無電梯／多樓層傷患搬運時間縮短 28%，大幅降低救護員搬運疲勞'}
  },
  order:['manual','crawler']
 },
 radio:{
  label:'車裝台無線電',
  tiers:{
   analog:{n:'類比式車裝台無線電',short:'類比',w:15,p:.3,cost:0,cmdBonus:1.0,repeater:0,desc:'標準類比 VHF/UHF 車裝台'},
   dual:{n:'數位類比雙頻車裝台無線電',short:'數位類比雙頻',w:25,p:.6,cost:1200,cmdBonus:1.06,repeater:0,desc:'數位／類比雙頻抗干擾，室內通訊與作業協同 +6%'},
   repeater:{n:'數位車裝台無線電＋中繼台',short:'數位＋中繼台',w:55,p:1.4,cost:2800,cmdBonus:1.10,repeater:1,desc:'本組作業協同 +10%，並於火場自動中繼訊號，使同場其他消防／救護編組同步獲得 +6% 通訊穩定加成'}
  },
  order:['analog','dual','repeater']
 },
 light:{
  label:'車頂警示燈',
  tiers:{
   std:{n:'傳統警燈',short:'傳統警燈',w:30,p:.5,cost:0,spdBonus:1.0,desc:'標準旋轉／鹵素警示燈條（外觀呈現傳統燈條）'},
   strobe:{n:'高亮度爆閃燈',short:'高亮度爆閃燈',w:22,p:1.3,cost:1400,spdBonus:1.10,desc:'高穿透 LED 爆閃警示燈，市區／幹道車流避讓效率提升（行車速度 +10%，外觀切換現代 LED 爆閃條）'}
  },
  order:['std','strobe']
 }
};

// ===== 器材櫃裝備定義（納入 2D Grid / Slot 空間配置系統） =====
const VEH_ITEMS={
 cutter:{
  label:'破壞剪',color:'#c85a32',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,brk:1.0,cut:1.0,extr:1.0,desc:'移出器材櫃以騰出空間與載重（仍保有隨身三用敲棒）'},
   hyd:{n:'油壓破壞剪',short:'油壓剪',gw:3,gh:2,w:160,p:0,cost:0,brk:1.0,cut:1.0,extr:1.0,desc:'3×2 格｜含油壓動力泵組，免車電但體積龐大、重量重'},
   elec:{n:'電壓破壞剪',short:'電壓剪',gw:2,gh:1,w:55,p:.9,cost:2400,brk:1.45,cut:1.55,extr:1.35,desc:'2×1 格｜充電式電動液壓剪，省 4 格減重 105 kg，破門 +45%、剪鐵窗 +55%、破壞救援 +35%'}
  },
  order:['none','hyd','elec']
 },
 spreader:{
  label:'撐開器',color:'#d97706',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,extr:1.0,brk:1.0,desc:'移出撐開器以騰出器材櫃空間與載重'},
   hyd:{n:'油壓撐開器',short:'油壓撐開器',gw:3,gh:2,w:165,p:0,cost:0,extr:1.0,brk:1.0,desc:'3×2 格｜標準油壓撐開器組，免車電但體積龐大、重量重'},
   elec:{n:'電壓撐開器',short:'電壓撐開器',gw:2,gh:1,w:60,p:.9,cost:2500,extr:1.45,brk:1.25,desc:'2×1 格｜充電式電動液壓撐開器，省 4 格減重 105 kg，車禍／倒塌破壞救援 +45%、破門 +25%'}
  },
  order:['none','hyd','elec']
 },
 saw:{
  label:'圓盤切割器',color:'#b8862b',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,saw:1.0,clean:0,desc:'移出器材櫃以騰出空間與載重'},
   gas:{n:'汽油圓盤切割器',short:'汽油切割器',gw:2,gh:2,w:70,p:0,cost:0,saw:1.0,clean:0,desc:'2×2 格｜含備用油料罐，免車電但體積較大'},
   batt:{n:'電池圓盤切割器',short:'電池切割器',gw:2,gh:1,w:35,p:.8,cost:1800,saw:1.40,clean:1,desc:'2×1 格｜無需啟動暖機且無廢氣，破捲門與屋頂開孔排煙速度 +40%'}
  },
  order:['none','gas','batt']
 },
 saber:{
  label:'軍刀鋸',color:'#ca8a04',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,saber:1.0,desc:'移出軍刀鋸以騰出空間'},
   std:{n:'軍刀鋸',short:'軍刀鋸',gw:2,gh:1,w:28,p:0,cost:0,saber:1.0,desc:'2×1 格｜標準往復式軍刀鋸，適用於車體玻璃框與結構切割'},
   brushless:{n:'電池無刷軍刀鋸',short:'無刷軍刀鋸',gw:1,gh:1,w:14,p:.5,cost:1400,saber:1.35,desc:'1×1 格｜無刷高扭力鋰電軍刀鋸：縮為 1 格且減重一半，車體破拆與切割效率 +35%'}
  },
  order:['none','std','brushless']
 },
 chainsaw:{
  label:'鏈鋸',color:'#b45309',req:true,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,chainMult:1.0,desc:'未額外裝配進階鏈鋸'},
   gas:{n:'汽油鏈鋸',short:'汽油鏈鋸',gw:2,gh:1,w:18,p:0,cost:0,chainMult:1.0,desc:'2×1 格｜標準二行程汽油鏈鋸，免車電但需加油與拉繩發動'},
   batt:{n:'無刷電池鏈鋸',short:'無刷電池鏈鋸',gw:1,gh:1,w:10,p:.5,cost:1500,chainMult:1.38,desc:'1×1 格｜縮為 1 格減重 8 kg、即按即啟動且零廢氣，倒樹清除／林火開闢與屋頂開孔 +38%'}
  },
  order:['none','gas','batt']
 },
 portfan:{
  label:'移動式正壓排煙機',color:'#0284c7',req:true,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,portFanMult:1.0,portFanQuiet:0,desc:'未裝配攜帶式正壓排煙機'},
   gas:{n:'汽油正壓排煙機',short:'汽油排煙機',gw:2,gh:1,w:38,p:0,cost:0,portFanMult:1.0,portFanQuiet:0,desc:'2×1 格｜標準汽油引擎正壓排煙機（免車電，但運轉噪音大且會排廢氣）'},
   batt:{n:'電池靜音正壓排煙機',short:'電池靜音排煙機',gw:2,gh:1,w:24,p:.7,cost:1900,portFanMult:1.38,portFanQuiet:1,desc:'2×1 格｜減重 14 kg、零廢氣低噪音不干擾無線電，幫浦車自主正壓排煙效率 +38%'}
  },
  order:['none','gas','batt']
 },
 scba:{
  label:'SCBA 呼吸器組',color:'#2d7a64',req:true,
  tiers:{
   trad:{n:'傳統 SCBA',short:'傳統 SCBA',gw:2,gh:2,w:145,p:0,cost:0,air:1.0,fat:1.0,tele:0,desc:'2×2 格｜傳統鋼瓶背架組，重量較重'},
   carbon:{n:'碳纖維氣瓶 SCBA',short:'碳纖 SCBA',gw:2,gh:2,w:85,p:0,cost:2000,air:1.12,fat:.84,tele:0,desc:'2×2 格｜減重 60 kg，隊員疲勞累積 -16%、有效供氣量 +12%'},
   carbon_tele:{n:'碳纖維 SCBA（選配數位顯示氣量＋遙測）',short:'碳纖＋遙測',gw:2,gh:2,w:92,p:.5,cost:3400,air:1.15,fat:.84,tele:1,desc:'2×2 格｜除碳纖輕量與氣量 +15% 外，免等安全官管制板即可即時回傳數位氣量與低壓預警'}
  },
  order:['trad','carbon','carbon_tele']
 },
 ritpack:{
  label:'RIT 快速救援包',color:'#dc2626',req:true,
  tiers:{
   std:{n:'備用氣瓶與面罩',short:'備用瓶＋面罩',gw:2,gh:2,w:58,p:0,cost:0,ritSpd:1.0,ritAir:.70,ritHp:.50,desc:'2×2 格｜標準 RIT 備用氣瓶與面罩組，MAYDAY 接觸接氣約 4 秒'},
   quick:{n:'高壓快充管＋拖行帶',short:'快充管＋拖行帶',gw:2,gh:1,w:38,p:0,cost:2200,ritSpd:1.8,ritAir:.92,ritHp:.65,desc:'2×1 格｜RIC 高壓快充管＋快速拖行帶：省 2 格減重 20 kg，MAYDAY 救援速度 +80% 並快速補氣至 92% 撤離'}
  },
  order:['std','quick']
 },
 tic:{
  label:'熱顯像儀（TIC）',color:'#3a6ea5',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,lv:0,srch:1.0,desc:'移出熱顯像儀（濃煙中搜索與移動速度會下降）'},
   hand:{n:'手提 TIC',short:'手提 TIC',gw:1,gh:1,w:12,p:.2,cost:0,lv:1,srch:1.0,desc:'1×1 格｜標準手提式熱顯像儀，協助濃煙判位'},
   hires:{n:'手提高解析 TIC',short:'高解析 TIC',gw:1,gh:1,w:14,p:.4,cost:1500,lv:2,srch:1.15,desc:'1×1 格｜高解析熱顯像，濃煙視野損耗大幅減少、搜索效率 +15%'},
   personal:{n:'手提＋個人用高解析 TIC',short:'個人高解析 TIC',gw:2,gh:1,w:28,p:.9,cost:3200,lv:3,srch:1.28,desc:'2×1 格｜全組配置個人高解析熱顯像：濃煙幾乎零減損、搜索 +28%、提早預警門後高溫與閃燃'}
  },
  order:['none','hand','hires','personal']
 },
 cushion:{
  label:'救生氣墊',color:'#e11d48',req:true,
  tiers:{
   std:{n:'救生氣墊',short:'救生氣墊',gw:2,gh:2,w:145,p:.4,cost:0,cushSpd:1.0,cushFire:0,desc:'2×2 格｜標準高樓跳樓救生氣墊'},
   fast:{n:'快充式救生氣墊',short:'快充氣墊',gw:2,gh:2,w:135,p:.9,cost:2200,cushSpd:1.45,cushFire:0,desc:'2×2 格｜高壓雙風機快充氣墊：展開鋪設速度 +45%'},
   flame:{n:'快充式救生氣墊（阻燃升級）',short:'快充阻燃氣墊',gw:2,gh:2,w:155,p:1.1,cost:3800,cushSpd:1.55,cushFire:1,desc:'2×2 格｜阻燃防飛火表層＋極速快充：展開 +55%，高溫飛火環境仍可安全救援'}
  },
  order:['std','fast','flame']
 },
 hazsuit:{
  label:'ABC 防護衣材質',color:'#eab308',req:true,
  tiers:{
   comp:{n:'複合材質防護衣',short:'複合材質防護',gw:2,gh:2,w:95,p:0,cost:0,hazSpd:1.0,hazFire:0,hazFat:1.0,desc:'2×2 格｜標準 A/B/C 級多層複合化學防護衣'},
   aramid:{n:'防火纖維＋選擇性薄膜',short:'防火薄膜防護',gw:2,gh:2,w:108,p:0,cost:2800,hazSpd:1.12,hazFire:1,hazFat:.88,desc:'2×2 格｜阻燃外層＋透氣選擇性薄膜：著裝與移動 +12%、具瞬間閃火耐受且降低悶熱疲勞'},
   aramid_lt:{n:'防火纖維＋選擇性薄膜（輕量化升級）',short:'輕量防火防護',gw:2,gh:1,w:68,p:0,cost:4800,hazSpd:1.28,hazFire:1,hazFat:.72,desc:'2×1 格｜省 2 格減重 40 kg：化災熱區機動 +28%、悶熱疲勞 -28%、耐火與防滲漏雙重保障'}
  },
  order:['comp','aramid','aramid_lt']
 },
 detector:{
  label:'氣體偵測器',color:'#06b6d4',req:true,
  tiers:{
   none:{n:'未裝載（沿用隨車標配）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,detMult:1.0,desc:'沿用隨車基礎氣體偵測器材'},
   fivegas:{n:'五用氣體偵測器',short:'五用氣體偵測',gw:1,gh:1,w:12,p:.2,cost:0,detMult:1.0,desc:'1×1 格｜標準五用複合式氣體偵測器'},
   pid:{n:'PID 偵測器',short:'PID 偵測器',gw:1,gh:1,w:14,p:.5,cost:2400,detMult:1.65,desc:'1×1 格｜光離子化（PID）精密偵檢儀：化物辨識速度 +65%，精準判讀揮發性毒化物'}
  },
  order:['none','fivegas','pid']
 },
 drone:{
  label:'無人機系',color:'#6366f1',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,droneSrch:1.0,droneRelay:0,desc:'未配置空拍無人機'},
   visual:{n:'目視偵察機',short:'目視偵察機',gw:2,gh:1,w:18,p:.4,cost:1200,droneSrch:1.10,droneRelay:0,desc:'2×1 格｜日間高畫質目視偵察空拍機，現場搜救與範圍掌握 +10%'},
   ir:{n:'紅外線偵察機',short:'紅外線偵察機',gw:2,gh:1,w:24,p:.7,cost:2600,droneSrch:1.22,droneRelay:0,desc:'2×1 格｜搭載熱顯像鏡頭：濃煙、夜間與山林失聯目標定位速度 +22%'},
   ai_sar:{n:'AI 運算搜救機（搜救分支）',short:'AI 運算搜救機',gw:2,gh:1,w:28,p:1.1,cost:4600,droneSrch:1.42,droneRelay:0,desc:'2×1 格｜【分支 A】機載 AI 熱影像人員自動辨識：全場搜救與受困定位速度 +42%'},
   relay_sar:{n:'救災中繼與偵查機（中繼分支）',short:'中繼偵查機',gw:2,gh:2,w:42,p:1.3,cost:4600,droneSrch:1.25,droneRelay:1,desc:'2×2 格｜【分支 B】高空無線電中繼＋紅外線偵查：搜救 +25% 並提供全場高空無線電中繼訊號 +10%'}
  },
  order:['none','visual','ir','ai_sar','relay_sar']
 },
 k9:{
  label:'搜救犬認證編組',color:'#a16207',req:true,
  tiers:{
   iro_a:{n:'搜救犬（IRO A）',short:'搜救犬 IRO A',gw:2,gh:2,w:75,p:0,cost:0,k9Srch:1.0,k9Turn:1.0,desc:'2×2 格｜IRO A 級基礎瓦礫／廣域認證搜救犬含運輸籠'},
   iro_b:{n:'搜救犬（IRO B）',short:'搜救犬 IRO B',gw:2,gh:2,w:75,p:0,cost:2600,k9Srch:1.22,k9Turn:.82,desc:'2×2 格｜IRO B 級進階認證：瓦礫與山林搜救速度 +22%、特搜出勤集結縮短 18%'},
   mrt:{n:'搜救犬（MRT）',short:'搜救犬 MRT',gw:2,gh:2,w:80,p:0,cost:5200,k9Srch:1.45,k9Turn:.62,desc:'2×2 格｜聯合國級任務就緒測試（MRT）頂尖認證：搜救定位 +45%、集結出動速度加快 38%'}
  },
  order:['iro_a','iro_b','mrt']
 },
 lifedet:{
  label:'生命探測器',color:'#0891b2',req:true,
  tiers:{
   none:{n:'未裝載（沿用隨車標配）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,lifeMult:1.0,desc:'沿用隨車基礎生命探測器'},
   opt:{n:'光學生命探測器',short:'光學生探器',gw:2,gh:1,w:24,p:.3,cost:0,lifeMult:1.0,desc:'2×1 格｜蛇管光學影像探測器，需孔洞伸入檢視'},
   acoust:{n:'聲學生命探測器',short:'聲學生探器',gw:2,gh:1,w:28,p:.5,cost:2200,lifeMult:1.22,desc:'2×1 格｜高靈敏震動／聲波探測陣列：瓦礫深層定位速度 +22%'},
   radar:{n:'紅外線／雷達生命探測器',short:'紅外雷達生探',gw:2,gh:1,w:32,p:.9,cost:4400,lifeMult:1.45,desc:'2×1 格｜穿牆微動雷達＋紅外線複合探測：可隔牆偵測呼吸心跳，搜救與受困定位 +45%'}
  },
  order:['none','opt','acoust','radar']
 },
 shoring:{
  label:'Shoring 支撐材',color:'#b45309',req:true,
  tiers:{
   none:{n:'未裝載（沿用隨車標配）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,shorMult:1.0,desc:'沿用隨車基礎結構支撐器材'},
   std:{n:'標準化支撐材',short:'標準支撐材',gw:3,gh:2,w:180,p:0,cost:0,shorMult:1.0,desc:'3×2 格｜傳統木質／手動螺旋結構支撐材，重且佔用 6 格'},
   mod:{n:'模組化支撐材',short:'模組支撐材',gw:2,gh:2,w:125,p:0,cost:2400,shorMult:1.25,desc:'2×2 格｜鋁合金快扣模組支撐：省 2 格減重 55 kg，倒塌／車體穩固救援 +25%'},
   pneu:{n:'氣壓支撐材',short:'氣壓支撐材',gw:2,gh:1,w:92,p:.5,cost:4600,shorMult:1.50,desc:'2×1 格｜高壓氣動速撐系統：僅佔 2 格減重 88 kg，重型支撐與破拆穩固 +50%'}
  },
  order:['none','std','mod','pneu']
 },
 ultrasound:{
  label:'攜帶型超音波',color:'#0284c7',req:false,
  tiers:{
   none:{n:'未裝配',short:'無',gw:0,gh:0,w:0,p:0,cost:0,usSpd:1.0,usStab:1.0,desc:'未配置床邊超音波'},
   tablet:{n:'平板超音波',short:'平板超音波',gw:2,gh:1,w:14,p:.4,cost:2200,usSpd:1.16,usStab:.86,desc:'2×1 格｜平板式 POCUS 超音波：現場 FAST 內出血評估，重傷處置 +16%、惡化 -14%'},
   handheld:{n:'攜帶式超音波',short:'攜帶式超音波',gw:1,gh:1,w:6,p:.3,cost:3800,usSpd:1.26,usStab:.78,desc:'1×1 格｜掌上型無線雙探頭超音波：僅佔 1 格，現場即時判讀處置 +26%、惡化 -22%'}
  },
  order:['none','tablet','handheld']
 },
 vent:{
  label:'攜帶型呼吸機',color:'#0f766e',req:false,
  tiers:{
   none:{n:'未裝配',short:'無',gw:0,gh:0,w:0,p:0,cost:0,ventStab:1.0,ventSpd:1.0,desc:'僅以手動甦醒球通氣'},
   cmv:{n:'機械式攜帶呼吸機（CMV）',short:'機械呼吸機 CMV',gw:2,gh:1,w:18,p:.3,cost:2200,ventStab:.80,ventSpd:1.12,desc:'2×1 格｜氣動定容控制通氣：解放救護人力，危急／濃煙吸入傷患惡化 -20%'},
   multi:{n:'多模式攜帶型呼吸機',short:'多模式呼吸機',gw:2,gh:1,w:20,p:.8,cost:4200,ventStab:.64,ventSpd:1.22,desc:'2×1 格｜支援 BiPAP／SIMV／PEEP 與波形監測：危急傷患惡化大幅抑制 -36%、處置 +22%'}
  },
  order:['none','cmv','multi']
 },
 triage:{
  label:'大傷檢傷系統',color:'#db2777',req:true,
  tiers:{
   none:{n:'未裝載（沿用隨車紙本）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,triSpd:1.0,desc:'沿用隨車傳統紙本檢傷標籤'},
   paper:{n:'紙本傷票',short:'紙本傷票',gw:1,gh:1,w:6,p:0,cost:0,triSpd:1.0,desc:'1×1 格｜傳統紙本四色 START 檢傷傷票'},
   eform:{n:'大傷拍拍尺＋電子紀錄表',short:'拍拍尺＋電子表',gw:1,gh:1,w:8,p:.2,cost:1600,triSpd:1.25,desc:'1×1 格｜快速量尺分流搭配平板電子紀錄：大傷檢傷與後送建檔 +25%'},
   esys:{n:'電子傷票＋檢傷系統',short:'電子檢傷系統',gw:2,gh:1,w:14,p:.5,cost:3400,triSpd:1.50,desc:'2×1 格｜感應式電子傷票即時同步醫院與指揮站：大傷檢傷、交接與穩定速度 +50%'}
  },
  order:['none','paper','eform','esys']
 },
 airway:{
  label:'氣道處置組（ALS）',color:'#0e7490',req:true,
  tiers:{
   none:{n:'未裝載',short:'無',gw:0,gh:0,w:0,p:0,cost:0,airwaySpd:1.0,airwayStab:1.0,desc:'未裝配進階氣道組'},
   trad:{n:'傳統喉頭鏡＋氣動抽吸機',short:'傳統喉鏡＋抽吸',gw:2,gh:1,w:16,p:0,cost:0,airwaySpd:1.0,airwayStab:1.0,desc:'2×1 格｜標準直接式喉頭鏡與氣動抽吸組，免車電'},
   video:{n:'影像喉頭鏡＋電動抽吸器',short:'影像喉鏡＋電抽吸',gw:1,gh:1,w:10,p:.4,cost:2200,airwaySpd:1.22,airwayStab:.82,desc:'1×1 格｜省 1 格減重 6 kg：困難氣道插管與強力抽吸一次到位，救護處置 +22%、缺氧危急惡化 -18%'}
  },
  order:['none','trad','video']
 },
 lucas:{
  label:'自動 CPR 機（LUCAS）',color:'#be123c',req:false,
  tiers:{
   none:{n:'未裝配（手動按壓）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,lucasOn:0,desc:'由救護人員手動執行胸外按壓'},
   lucas:{n:'自動 CPR 機（LUCAS）',short:'LUCAS 自動CPR',gw:2,gh:1,w:12,p:.4,cost:3400,lucasOn:1,desc:'2×1 格｜機械式持續高品質胸外按壓：搬運途中心肺復甦不中斷，OHCA／危急處置 +20%、存活穩定大幅提升'}
  },
  order:['none','lucas']
 },
 istat:{
  label:'攜帶式血氣分析儀（i-STAT）',color:'#7c3aed',req:false,
  tiers:{
   none:{n:'未裝配',short:'無',gw:0,gh:0,w:0,p:0,cost:0,istatOn:0,desc:'未配置床邊血液生化／氣體分析儀'},
   istat:{n:'攜帶式血氣分析儀（i-STAT）',short:'i-STAT 血氣儀',gw:1,gh:1,w:4,p:.2,cost:3200,istatOn:1,desc:'1×1 格｜2 分鐘即時判讀血鉀與酸鹼值：可精準攔截壓砸症候群（Crush Syndrome）高血鉀風險，重傷惡化 -22%'}
  },
  order:['none','istat']
 },
 bloodwarmer:{
  label:'全血箱＋加壓加溫輸血器',color:'#991b1b',req:false,
  tiers:{
   none:{n:'未裝配',short:'無',gw:0,gh:0,w:0,p:0,cost:0,bloodOn:0,desc:'僅以晶體輸液進行液體復甦'},
   wholeblood:{n:'全血箱＋加壓加溫輸血器',short:'全血＋加溫輸血',gw:2,gh:1,w:24,p:.6,cost:4200,bloodOn:1,desc:'2×1 格｜低溫恆溫全血箱搭配加壓加溫輸血器：現場搶救大出血與壓砸休克，危急惡化 -30%、處置 +25%'}
  },
  order:['none','wholeblood']
 },
 rtfkit:{
  label:'RTF 防彈裝備（跨車種選配）',color:'#475569',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,rtfArmor:0,desc:'未配置防彈護具'},
   iiia:{n:'RTF 防彈裝備（IIIA 防彈衣＋頭盔）',short:'IIIA 防彈裝備',gw:2,gh:1,w:34,p:0,cost:1400,rtfArmor:.45,desc:'2×1 格｜IIIA 級軟式防彈背心與彈道頭盔：高危 RTF 任務暖區突變熱區急撤時負傷機率與傷害 -45%'},
   plate:{n:'快穿複合板甲 RTF 組',short:'複合板甲 RTF',gw:2,gh:2,w:56,p:0,cost:2800,rtfArmor:.72,desc:'2×2 格｜強化防步槍插板＋快速戰術止血包：RTF 急撤防彈防護高達 72%'}
  },
  order:['none','iiia','plate']
 },
 mistpack:{
  label:'細水霧背負滅火組',color:'#0284c7',req:false,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,mistPow:0,desc:'未配置背負式細水霧滅火組'},
   pack:{n:'細水霧背負滅火組',short:'細水霧滅火組',gw:2,gh:1,w:38,p:0,cost:1800,mistPow:1.35,desc:'2×1 格｜高壓氣動細水霧背負滅火器：山林火警與偏遠初期火勢壓制效率 +35%'}
  },
  order:['none','pack']
 },
 watertank_kit:{
  label:'移動式水槽與供水套件',color:'#0369a1',req:true,
  tiers:{
   std:{n:'標準移動式水槽＋硬管',short:'標準移動水槽',gw:3,gh:2,w:180,p:0,cost:0,tankBonus:1.0,desc:'3×2 格｜傳統帆布折疊水槽與供水組'},
   fast:{n:'快展輕量水槽＋高流量 LDH',short:'快展水槽＋LDH',gw:2,gh:2,w:125,p:0,cost:2400,tankBonus:1.30,desc:'2×2 格｜省 2 格減重 55 kg，大口徑供水效率與中繼續航 +30%'}
  },
  order:['std','fast']
 },
 proxsuit:{
  label:'高溫近火防護衣',color:'#94a3b8',req:true,
  tiers:{
   std:{n:'傳統鍍鋁高溫防護衣',short:'傳統高溫銀衣',gw:2,gh:2,w:110,p:0,cost:0,heatRes:1.0,desc:'2×2 格｜機場標準耐高溫輻射防護衣'},
   lite:{n:'輕量化複合近火防護衣',short:'輕量近火銀衣',gw:2,gh:1,w:68,p:0,cost:2800,heatRes:1.30,desc:'2×1 格｜省 2 格減重 42 kg，高溫航油火場機動性與耐火防護 +30%'}
  },
  order:['std','lite']
 },
 monitor:{
  label:'心電監視與電擊',color:'#0284c7',req:true,
  tiers:{
   none:{n:'未裝載（空出櫃位）',short:'無',gw:0,gh:0,w:0,p:0,cost:0,emsSpd:1.0,emsStab:1.0,desc:'未裝配心電監視與電擊設備'},
   aed12:{n:'AED 與 12 導程',short:'AED＋12導程',gw:2,gh:2,w:24,p:.3,cost:0,emsSpd:1.0,emsStab:1.0,desc:'2×2 格｜獨立 AED 加上 12 導程心電圖機，佔用 4 格空間'},
   portable:{n:'攜行式生理監視器',short:'攜行生理監視器',gw:2,gh:1,w:14,p:.7,cost:2600,emsSpd:1.22,emsStab:.78,desc:'2×1 格｜整合式攜行生理監視器（電擊／12 導程／EtCO₂／血壓）：省 2 格減重 10 kg、救護處置 +22%、惡化 -22%'}
  },
  order:['none','aed12','portable']
 },
 ivkit:{
  label:'輸液與血管通路',color:'#0d9488',req:true,
  tiers:{
   iv:{n:'IV 輸液包',short:'IV 輸液包',gw:2,gh:1,w:12,p:0,cost:0,ivSpd:1.0,ivStab:1.0,desc:'2×1 格｜標準靜脈注射輸液套組'},
   ivio:{n:'IVIO 輸液包',short:'IVIO 輸液包',gw:2,gh:1,w:16,p:.2,cost:1600,ivSpd:1.15,ivStab:.82,desc:'2×1 格｜靜脈＋骨針（IO）快速建立通路：危急個案處置 +15%、傷患惡化 -18%'},
   ivio_bag:{n:'IVIO 輸液包（含加壓袋）',short:'IVIO＋加壓袋',gw:2,gh:2,w:26,p:.3,cost:3200,ivSpd:1.30,ivStab:.65,desc:'2×2 格｜IV／骨針＋加壓快速輸液袋：大幅強化大出血與紅色危急傷患穩定度（處置 +30%、惡化 -35%）'}
  },
  order:['iv','ivio','ivio_bag']
 },
 auxgen:{
  label:'外掛小型發電機（選配）',color:'#7f66b8',req:false,
  tiers:{
   none:{n:'未加裝',short:'無',gw:0,gh:0,w:0,p:0,pGen:0,cost:0,desc:'未配置外掛輔助電源'},
   small:{n:'外掛小型發電機',short:'外掛發電機',gw:2,gh:2,w:150,p:0,pGen:2.2,cost:1600,desc:'2×2 格｜佔用 4 格空間與 150 kg 載重，額外提供 +2.2 kW 電力供電動器材與爆閃燈使用'}
  },
  order:['none','small']
 }
};

// 工具：標準 3 階底盤產生器
function mkChassis(w1,p1,w2,p2,c2,w3,p3,c3,labelTag){
 const t=labelTag||'';
 return{
  1:{n:'Lv.1 傳統機械底盤＋交流發電機',short:'Lv.1 傳統底盤',maxW:w1,maxP:p1,spd:1.00,pSave:0,cost:0,desc:'出廠標準'+t+'機械底盤（載重 '+w1+' kg｜供電 '+p1.toFixed(1)+' kW）'},
  2:{n:'Lv.2 電控高扭力底盤＋發電機組（高功率）',short:'Lv.2 電控底盤',maxW:w2,maxP:p2,spd:1.08,pSave:0,cost:c2,desc:'電控高扭力'+t+'底盤＋高功率發電機組（載重 '+w2+' kg｜供電 '+p2.toFixed(1)+' kW｜車速 +8%）'},
  3:{n:'Lv.3 現代高扭力底盤＋發電機組＋智慧配電盤',short:'Lv.3 智慧底盤',maxW:w3,maxP:p3,spd:1.15,pSave:.15,cost:c3,desc:'現代高頂'+t+'底盤＋智慧配電盤（載重 '+w3+' kg｜供電 '+p3.toFixed(1)+' kW｜全車省電 15%｜車速 +15%）'}
 }}

// ===== 全 19 車系規格註冊表 =====
const VEH_CLASSES={
 // --- 滅火主力 ---
 '11':{
  code:'11',cat:'fire',name:'11 車系 · 標準幫浦車',short:'11 幫浦車',
  desc:'主力水箱幫浦車：24 格大器材櫃（6×4），標配排煙機、鏈鋸與雙節梯；升級電腦穩壓幫浦後可裝 CAFS 與 F3 環保泡沫。',
  gridW:6,gridH:4,baseWeight:620,
  chassis:mkChassis(1450,3.2,2050,5.8,3800,2600,8.0,7800,'主力'),
  bodyKeys:['pump','foam','foamliq_cafs','subpump','ladder11','radio','light'],
  itemKeys:['cutter','saw','chainsaw','portfan','scba','tic','auxgen'],
  factory:{
   body:{chassis:1,pump:'mech',foam:'none',foamliq_cafs:'afff',subpump:'none',ladder11:'alum2',radio:'analog',light:'std'},
   items:[{slot:'cutter',tier:'hyd',x:0,y:0,rot:0},{slot:'saw',tier:'gas',x:3,y:0,rot:0},{slot:'tic',tier:'hand',x:5,y:0,rot:0},{slot:'scba',tier:'trad',x:0,y:2,rot:0},{slot:'portfan',tier:'gas',x:2,y:2,rot:0},{slot:'chainsaw',tier:'gas',x:2,y:3,rot:0}]
  }
 },
 '16':{
  code:'16',cat:'fire',name:'16 車系 · 小型幫浦車',short:'16 小幫浦車',
  desc:'巷弄機動快攻車：12 格緊湊器材櫃（4×3），可選配電池排煙機、無刷鏈鋸、絕緣雙節梯與 CAFS＋F3 無氟泡沫。',
  gridW:4,gridH:3,baseWeight:420,
  chassis:mkChassis(920,2.4,1320,4.5,3000,1650,6.2,6200,'小型'),
  bodyKeys:['pump','foam','foamliq_cafs','ladder16','radio','light'],
  itemKeys:['cutter','saw','chainsaw','portfan','scba','tic','auxgen'],
  optReq:{chainsaw:false,portfan:false},
  factory:{
   body:{chassis:1,pump:'mech',foam:'none',foamliq_cafs:'afff',ladder16:'alum2',radio:'analog',light:'std'},
   items:[{slot:'scba',tier:'trad',x:0,y:0,rot:0},{slot:'saw',tier:'gas',x:2,y:0,rot:0},{slot:'tic',tier:'hand',x:0,y:2,rot:0}]
  }
 },
 '57':{
  code:'57',cat:'fire',name:'57 車系 · 泡沫 CAFS 車',short:'57 泡沫車',
  desc:'油料／化工火災主力：標配電腦穩壓幫浦與 CAFS 系統，支援高倍率 CAFS 與 AFFF→AR-AFFF→F3 泡沫原液升級。',
  gridW:6,gridH:4,baseWeight:720,
  chassis:mkChassis(1650,3.8,2250,6.2,4000,2800,8.5,8200,'泡沫'),
  bodyKeys:['pump','foam57','foamliq_chem','radio','light'],
  itemKeys:['saw','scba','tic','auxgen'],
  factory:{
   body:{chassis:1,pump:'elec_ctrl',foam57:'cafs',foamliq_chem:'afff',radio:'analog',light:'std'},
   items:[{slot:'scba',tier:'trad',x:0,y:0,rot:0},{slot:'saw',tier:'gas',x:2,y:0,rot:0},{slot:'tic',tier:'hand',x:4,y:0,rot:0}]
  }
 },
 '61':{
  code:'61',cat:'fire',name:'61 車系 · 12 噸水庫車',short:'61 水庫車',
  desc:'戰場供水命脈：升級電腦穩壓幫浦、電動抽水幫浦與快展移動水槽可大幅強化大流量中繼供水效率。',
  gridW:5,gridH:3,baseWeight:860,
  chassis:mkChassis(1550,3.2,2150,5.6,3800,2650,7.6,7600,'重型水庫'),
  bodyKeys:['pump','subpump61','radio','light'],
  itemKeys:['watertank_kit','auxgen'],
  factory:{
   body:{chassis:1,pump:'mech',subpump61:'mech',radio:'analog',light:'std'},
   items:[{slot:'watertank_kit',tier:'std',x:0,y:0,rot:0}]
  }
 },
 '機':{
  code:'機',cat:'fire',name:'ARFF · 機場／特殊化學消防車',short:'ARFF 機化車',
  desc:'合併航機與特殊化學火災重型主力：可升級 HRET 伸縮臂穿刺噴嘴、F3 無氟泡沫、輕量近火銀衣、PID 偵測器與破拆器材。',
  gridW:6,gridH:4,baseWeight:980,
  chassis:mkChassis(2000,4.2,2650,6.8,4800,3300,9.2,9200,'機場重載'),
  bodyKeys:['pump','arff_turret','foamliq_cafs','radio','light'],
  itemKeys:['proxsuit','scba','tic','cutter','saw','saber','detector','auxgen'],
  optReq:{detector:false},
  factory:{
   body:{chassis:1,pump:'elec_ctrl',arff_turret:'std',foamliq_cafs:'afff',radio:'dual',light:'std'},
   items:[{slot:'proxsuit',tier:'std',x:0,y:0,rot:0},{slot:'scba',tier:'trad',x:2,y:0,rot:0},{slot:'tic',tier:'hand',x:4,y:0,rot:0}]
  }
 },
 // --- 高空雲梯 ---
 '21':{
  code:'21',cat:'aerial',name:'21 車系 · 直線雲梯車',short:'21 直線雲梯',
  desc:'直線高空舉升與射水：可在 18m／30m／50m 車體間抉擇可達樓層、車長與機動性，並升級氣墊、水廉瞄子與高空破拆器材。',
  gridW:4,gridH:3,baseWeight:820,
  chassis:mkChassis(1650,3.4,2250,5.8,4200,2850,8.0,8400,'雲梯'),
  bodyKeys:['lad21','ladnozzle','radio','light'],
  itemKeys:['cushion','scba','tic','saw','saber','auxgen'],
  factory:{
   body:{chassis:1,lad21:'30',ladnozzle:'std',radio:'analog',light:'std'},
   items:[{slot:'cushion',tier:'std',x:0,y:0,rot:0},{slot:'scba',tier:'trad',x:2,y:0,rot:0}]
  }
 },
 '31':{
  code:'31',cat:'aerial',name:'31 車系 · 曲折雲梯車',short:'31 曲折雲梯',
  desc:'高層大樓與障礙跨越雲梯：可在 30m／50m／70m 車體間取捨超高樓涵蓋範圍、重載軸距與高空破拆支援。',
  gridW:4,gridH:3,baseWeight:920,
  chassis:mkChassis(1850,3.8,2500,6.2,4600,3150,8.5,9000,'重型曲折梯'),
  bodyKeys:['lad31','ladnozzle','radio','light'],
  itemKeys:['cushion','scba','tic','saw','saber','auxgen'],
  factory:{
   body:{chassis:1,lad31:'50',ladnozzle:'std',radio:'analog',light:'std'},
   items:[{slot:'cushion',tier:'std',x:0,y:0,rot:0},{slot:'scba',tier:'trad',x:2,y:0,rot:0}]
  }
 },
 // --- 救助特搜 ---
 '71':{
  code:'71',cat:'rescue',name:'71 車系 · 救助器材車',short:'71 救助車',
  desc:'重型救助與氣瓶充填主力：升級電池破拆組騰出空間後，可共用加裝氣壓 Shoring、雷達生探器、無刷鏈鋸與 RTF 防彈組。',
  gridW:6,gridH:4,baseWeight:720,
  chassis:mkChassis(1720,3.4,2320,6.2,4200,2900,8.6,8400,'救助'),
  bodyKeys:['comp','winch','radio','light'],
  itemKeys:['cutter','spreader','saber','chainsaw','ritpack','shoring','lifedet','tic','rtfkit','auxgen'],
  optReq:{shoring:false,lifedet:false,chainsaw:false},
  factory:{
   body:{chassis:1,comp:'mech',winch:'mech',radio:'analog',light:'std'},
   items:[{slot:'cutter',tier:'hyd',x:0,y:0,rot:0},{slot:'spreader',tier:'hyd',x:3,y:0,rot:0},{slot:'ritpack',tier:'std',x:0,y:2,rot:0},{slot:'saber',tier:'std',x:2,y:2,rot:0}]
  }
 },
 '搜':{
  code:'搜',cat:'rescue',name:'USAR · 都市搜救車',short:'USAR 搜救車',
  desc:'國家級特搜編組主力：整合無人機雙分支、搜救犬認證、生探器與 Shoring，縮減體積後亦可共用裝配電壓破壞剪／撐開器與 RTF 組。',
  gridW:6,gridH:4,baseWeight:840,
  chassis:mkChassis(1850,3.8,2450,6.5,4600,3050,8.8,8800,'特搜重載'),
  bodyKeys:['comp','winch','radio','light'],
  itemKeys:['drone','k9','lifedet','shoring','ritpack','cutter','spreader','saber','rtfkit','auxgen'],
  factory:{
   body:{chassis:1,comp:'mech',winch:'mech',radio:'dual',light:'std'},
   items:[{slot:'shoring',tier:'std',x:0,y:0,rot:0},{slot:'k9',tier:'iro_a',x:3,y:0,rot:0},{slot:'ritpack',tier:'std',x:0,y:2,rot:0},{slot:'lifedet',tier:'opt',x:2,y:2,rot:0},{slot:'drone',tier:'visual',x:4,y:2,rot:0}]
  }
 },
 // --- 化災排煙 ---
 '51':{
  code:'51',cat:'hazvent',name:'51 車系 · 化學災害車',short:'51 化災車',
  desc:'毒化災應變主力：涵蓋 ABC 防護衣防火輕量化、PID 精密偵測器、快充加溫除污帳與 AR-AFFF／F3 泡沫配方升級。',
  gridW:6,gridH:4,baseWeight:760,
  chassis:mkChassis(1650,3.5,2250,6.0,4200,2800,8.2,8400,'化災'),
  bodyKeys:['decon_sys','foamliq_chem','radio','light'],
  itemKeys:['hazsuit','detector','scba','auxgen'],
  factory:{
   body:{chassis:1,decon_sys:'corridor',foamliq_chem:'afff',radio:'analog',light:'std'},
   items:[{slot:'hazsuit',tier:'comp',x:0,y:0,rot:0},{slot:'scba',tier:'trad',x:2,y:0,rot:0},{slot:'detector',tier:'fivegas',x:4,y:0,rot:0}]
  }
 },
 '75':{
  code:'75',cat:'hazvent',name:'75 車系 · 排煙車',short:'75 排煙車',
  desc:'大型濃煙排除與降溫專車（純升級免網格）：支援排煙主力升級（高風量／水霧排煙砲，俯視圖同步變化）與隨車 PID 氣體偵檢儀。',
  noGrid:true,gridW:0,gridH:0,baseWeight:640,
  chassis:mkChassis(1300,3.0,1750,5.2,3400,2250,7.2,6800,'排煙'),
  bodyKeys:['fan75','det75','radio','light'],
  itemKeys:[],
  factory:{body:{chassis:1,fan75:'std',det75:'fivegas',radio:'analog',light:'std'},items:[]}
 },
 // --- 指揮救護 ---
 '41':{
  code:'41',cat:'cmdems',name:'41 車系 · 指揮車',short:'41 指揮車',
  desc:'前線現場指揮車：可升級戰術電子白板／遙測管制站、高功率中繼與衛星通訊，車廂可裝載無人機系與電子檢傷系統。',
  gridW:4,gridH:3,baseWeight:480,
  chassis:mkChassis(920,2.8,1320,4.8,3200,1680,6.8,6400,'指揮'),
  bodyKeys:['cmd41','cmdradio','satcom','light'],
  itemKeys:['drone','triage','tic','rtfkit','auxgen'],
  optReq:{triage:false},
  factory:{
   body:{chassis:1,cmd41:'board',cmdradio:'repeater',satcom:'none',light:'std'},
   items:[{slot:'drone',tier:'visual',x:0,y:0,rot:0}]
  }
 },
 '指':{
  code:'指',cat:'cmdems',name:'MCV · 行動指揮車',short:'MCV 行動指揮車',
  desc:'大隊／局級大型行動指揮車：可直上「行動指揮螢幕牆」、數位雙頻高功率中繼台與衛星通訊，並支援無人機偵查中繼。',
  gridW:6,gridH:4,baseWeight:880,
  chassis:mkChassis(1750,4.2,2350,6.8,4400,2950,9.4,8800,'大型指揮'),
  bodyKeys:['cmdmcv','cmdradio','satcom','light'],
  itemKeys:['drone','rtfkit','auxgen'],
  factory:{
   body:{chassis:1,cmdmcv:'board',cmdradio:'repeater',satcom:'none',light:'std'},
   items:[{slot:'drone',tier:'visual',x:0,y:0,rot:0}]
  }
 },
 '91':{
  code:'91',cat:'cmdems',name:'91 車系 · 救護車',short:'91 救護車',
  desc:'緊急醫療救護主力：涵蓋電動擔架舉升器、電動履帶爬梯機、影像喉頭鏡＋電動抽吸器、自動 CPR 機（LUCAS）及選配超音波／呼吸機。',
  gridW:4,gridH:3,baseWeight:480,
  chassis:mkChassis(920,2.4,1280,4.2,3200,1600,5.8,6600,'救護'),
  bodyKeys:['stretcher','stairchair','radio','light'],
  itemKeys:['monitor','ivkit','airway','lucas','ultrasound','vent','auxgen'],
  factory:{
   body:{chassis:1,stretcher:'std',stairchair:'manual',radio:'analog',light:'std'},
   items:[{slot:'monitor',tier:'aed12',x:0,y:0,rot:0},{slot:'ivkit',tier:'iv',x:2,y:0,rot:0},{slot:'airway',tier:'trad',x:2,y:1,rot:0}]
  }
 },
 '99':{
  code:'99',cat:'cmdems',name:'99 車系 · 特搜醫療組',short:'99 特搜醫療',
  desc:'現場重型創傷醫療站：整合速充式負壓帳、超音波、呼吸機、電子檢傷、影像氣道組、LUCAS 自動 CPR、i-STAT 血氣儀與全血加溫輸血。',
  gridW:5,gridH:4,baseWeight:580,
  chassis:mkChassis(1150,3.0,1580,5.2,3600,1980,7.2,7200,'特搜醫療'),
  bodyKeys:['medtent','radio','light'],
  itemKeys:['ultrasound','vent','triage','monitor','ivkit','airway','lucas','istat','bloodwarmer','auxgen'],
  factory:{
   body:{chassis:1,medtent:'tent',radio:'analog',light:'std'},
   items:[{slot:'triage',tier:'paper',x:0,y:0,rot:0},{slot:'monitor',tier:'aed12',x:1,y:0,rot:0},{slot:'ivkit',tier:'iv',x:3,y:0,rot:0},{slot:'airway',tier:'trad',x:3,y:1,rot:0}]
  }
 },
 // --- 勤務特種 ---
 '43':{
  code:'43',cat:'spec',name:'43 車系 · 越野警備車',short:'43 越野警備車',
  desc:'山林與偏遠勤務四驅車：可升級電動絞盤、細水霧背負滅火組與無刷鏈鋸，後車廂 12 格空間可自由裝載 RTF、TIC、無人機等支援器材。',
  gridW:4,gridH:3,baseWeight:460,
  chassis:mkChassis(920,2.4,1300,4.4,3000,1650,6.0,6000,'四驅越野'),
  bodyKeys:['winch','radio','light'],
  itemKeys:['mistpack','chainsaw','rtfkit','tic','drone','monitor','saber','auxgen'],
  optReq:{monitor:false,chainsaw:false},
  factory:{
   body:{chassis:1,winch:'mech',radio:'analog',light:'std'},
   items:[]
  }
 },
 '警':{
  code:'警',cat:'spec',name:'警備車 · 勤務支援車',short:'警備車',
  desc:'機動勤務與人員支援車：後車廂 12 格可依轄區需求彈性裝載 RTF 防彈裝備、熱顯像儀、無人機、生理監視器、軍刀鋸與外掛發電機。',
  gridW:4,gridH:3,baseWeight:420,
  chassis:mkChassis(860,2.2,1220,4.0,2800,1540,5.6,5600,'勤務'),
  bodyKeys:['radio','light'],
  itemKeys:['rtfkit','tic','drone','monitor','saber','auxgen'],
  optReq:{monitor:false},
  factory:{
   body:{chassis:1,radio:'analog',light:'std'},
   items:[{slot:'rtfkit',tier:'iiia',x:0,y:0,rot:0}]
  }
 },
 '艇':{
  code:'艇',cat:'spec',name:'艇 · 急流救生艇',short:'救生艇',
  desc:'水域與急流救助載具（純升級免網格、無底盤外觀差異）：於「螺旋槳推進」與「噴流推進」間抉擇急流防纏繞機動性。',
  noGrid:true,noChassis:true,noLvVisual:true,gridW:0,gridH:0,baseWeight:180,
  chassis:{1:{n:'充氣救生艇體',short:'標準艇體',maxW:500,maxP:2.0,spd:1.0,pSave:0,cost:0,desc:'高強度抗刺穿橡皮救生艇體'}},
  bodyKeys:['boatprop','boatgear'],
  itemKeys:[],
  factory:{body:{chassis:1,boatprop:'prop',boatgear:'std'},items:[]}
 },
 '履':{
  code:'履',cat:'spec',name:'履 · 遙控消防機器人',short:'消防機器人',
  desc:'高危熱區無人履帶砲台（純升級免網格、無底盤外觀差異）：涵蓋核心模組、砲塔系統、液壓清障推鏟、光達自主避障中繼與微型水霧排煙扇。',
  noGrid:true,noChassis:true,noLvVisual:true,gridW:0,gridH:0,baseWeight:320,
  chassis:{1:{n:'履帶機器人本體',short:'履帶本體',maxW:600,maxP:3.0,spd:1.0,pSave:0,cost:0,desc:'耐高溫全地形遙控履帶平台'}},
  bodyKeys:['robomod','robonoz','robofront','robocomm','robovent'],
  itemKeys:[],
  factory:{body:{chassis:1,robomod:'endure',robonoz:'turbo25',robofront:'none',robocomm:'rc',robovent:'none'},items:[]}
 }
};

const VEH_CLASS_CODES=Object.keys(VEH_CLASSES);
const vehSupports=code=>!!VEH_CLASSES[code];
const vehItemReq=(code,slot)=>{
 const cls=VEH_CLASSES[code];
 if(cls&&cls.optReq&&slot in cls.optReq)return !!cls.optReq[slot];
 return !!(VEH_ITEMS[slot]&&VEH_ITEMS[slot].req)};

function vehItemDim(slot,tier,rot){
 const def=VEH_ITEMS[slot]&&VEH_ITEMS[slot].tiers[tier];
 if(!def||!def.gw||!def.gh)return{w:0,h:0};
 return rot?{w:def.gh,h:def.gw}:{w:def.gw,h:def.gh}}

function vehCloneCfg(cfg){
 return{
  body:Object.assign({},cfg.body),
  items:(cfg.items||[]).map(x=>({slot:x.slot,tier:x.tier,x:x.x,y:x.y,rot:x.rot?1:0}))
 }}

function vehFactoryCfg(code,asCafs){
 const cls=VEH_CLASSES[code];
 if(!cls)return null;
 const c=vehCloneCfg(cls.factory);
 if(asCafs){
  if(cls.bodyKeys.includes('pump'))c.body.pump='elec_ctrl';
  if(cls.bodyKeys.includes('foam'))c.body.foam='cafs';
  if(cls.bodyKeys.includes('foam57'))c.body.foam57='cafs';
  const ev=vehEval(code,c);
  if(ev&&(ev.overWeight||ev.overPower)&&!cls.noChassis)c.body.chassis=2}
 return c}

function vehNormalizeCfg(code,raw){
 const cls=VEH_CLASSES[code];
 const f=vehFactoryCfg(code,false);
 if(!raw||!raw.body)return f;
 const out={body:Object.assign({},f.body),items:[]};
 const maxCh=cls.noChassis?1:3;
 const ch=raw.body.chassis|0;
 out.body.chassis=(ch>=1&&ch<=maxCh)?ch:1;
 for(const bk of cls.bodyKeys){
  const grp=VEH_BODY[bk];
  const v=raw.body[bk];
  if(grp&&grp.tiers[v])out.body[bk]=v}
 if(!cls.noGrid){
  const seen=new Set();
  for(const it of (raw.items||[])){
   if(!it||!cls.itemKeys.includes(it.slot)||seen.has(it.slot))continue;
   const def=VEH_ITEMS[it.slot];
   if(!def||!def.tiers[it.tier]||it.tier==='none')continue;
   seen.add(it.slot);
   out.items.push({slot:it.slot,tier:it.tier,x:Number.isFinite(it.x)?it.x:-1,y:Number.isFinite(it.y)?it.y:-1,rot:it.rot?1:0})}
  for(const sk of cls.itemKeys){
   if(vehItemReq(code,sk)&&!seen.has(sk)){
    const fi=f.items.find(x=>x.slot===sk);
    const firstValid=VEH_ITEMS[sk].order.find(t=>t!=='none')||VEH_ITEMS[sk].order[0];
    const t=fi?fi.tier:firstValid;
    const sp=vehFindSpot(code,out.items,sk,t,0,null);
    out.items.push(sp?{slot:sk,tier:t,x:sp.x,y:sp.y,rot:sp.rot}:{slot:sk,tier:t,x:-1,y:-1,rot:0})}}}
 return out}

function vehFindSpot(code,items,slot,tier,prefRot,ignoreSlot){
 const cls=VEH_CLASSES[code];
 if(!cls||cls.noGrid)return null;
 const rots=prefRot?[1,0]:[0,1];
 for(const rot of rots){
  const d=vehItemDim(slot,tier,rot);
  if(!d.w||!d.h)return{x:-1,y:-1,rot:0};
  for(let y=0;y<=cls.gridH-d.h;y++){
   for(let x=0;x<=cls.gridW-d.w;x++){
    if(vehCanPlace(code,items,slot,tier,x,y,rot,ignoreSlot))return{x,y,rot}}}}
 return null}

function vehCanPlace(code,items,slot,tier,x,y,rot,ignoreSlot){
 const cls=VEH_CLASSES[code];
 if(!cls||cls.noGrid)return false;
 const d=vehItemDim(slot,tier,rot);
 if(!d.w||!d.h)return true;
 if(x<0||y<0||x+d.w>cls.gridW||y+d.h>cls.gridH)return false;
 for(const it of items){
  if(it.slot===ignoreSlot||it.x<0||it.y<0)continue;
  const od=vehItemDim(it.slot,it.tier,it.rot);
  if(!od.w||!od.h)continue;
  if(x<it.x+od.w&&x+d.w>it.x&&y<it.y+od.h&&y+d.h>it.y)return false}
 return true}

function vehAutoPack(code,cfg){
 const cls=VEH_CLASSES[code];
 if(!cls||cls.noGrid)return true;
 const list=cfg.items.slice().sort((a,b)=>{
  const da=vehItemDim(a.slot,a.tier,0),db=vehItemDim(b.slot,b.tier,0);
  return (db.w*db.h)-(da.w*da.h)});
 const placed=[];
 let allOk=true;
 for(const it of list){
  const sp=vehFindSpot(code,placed,it.slot,it.tier,it.rot,null);
  if(sp){it.x=sp.x;it.y=sp.y;it.rot=sp.rot;placed.push(it)}
  else{it.x=-1;it.y=-1;allOk=false}}
 return allOk}

// 計算組態之載重、供電／耗電、網格合法性、前置條件、價值與戰略／戰術效能
function vehEval(code,cfg){
 const cls=VEH_CLASSES[code];
 if(!cls||!cfg)return null;
 const ch=cls.chassis[cfg.body.chassis]||cls.chassis[1];
 const bDef={};
 let weight=cls.baseWeight,rawPower=0,genPower=0,value=ch.cost,usedSlots=0;
 const reqErrors=[];
 for(const bk of cls.bodyKeys){
  const grp=VEH_BODY[bk];
  const tk=cfg.body[bk];
  const t=(grp&&grp.tiers[tk])||grp.tiers[grp.order[0]];
  bDef[bk]=t;
  weight+=t.w||0;
  rawPower+=t.p||0;
  value+=t.cost||0;
  if(t.reqPump&&cls.bodyKeys.includes('pump')&&cfg.body.pump!==t.reqPump){
   reqErrors.push(t.n+'須先將主幫浦升級為「電腦穩壓幫浦」')}
  if(t.reqFoam&&cls.bodyKeys.includes('foam')&&cfg.body.foam==='none'){
   reqErrors.push(t.n+'須先加裝「車載泡沫系統」或「CAFS 泡沫系統」')}}

 const grid=cls.noGrid?[]:Array.from({length:cls.gridH},()=>Array(cls.gridW).fill(null));
 const overlaps=[],outOfBounds=[],unplaced=[];
 const bySlot={};

 if(!cls.noGrid){
  for(const it of cfg.items){
   const def=VEH_ITEMS[it.slot]&&VEH_ITEMS[it.slot].tiers[it.tier];
   if(!def||it.tier==='none')continue;
   bySlot[it.slot]=def;
   weight+=def.w;
   rawPower+=def.p||0;
   genPower+=def.pGen||0;
   value+=def.cost||0;
   const d=vehItemDim(it.slot,it.tier,it.rot);
   if(it.x<0||it.y<0){unplaced.push(it.slot);continue}
   if(it.x+d.w>cls.gridW||it.y+d.h>cls.gridH){outOfBounds.push(it.slot);continue}
   let hit=false;
   for(let dy=0;dy<d.h;dy++)for(let dx=0;dx<d.w;dx++){
    const gx=it.x+dx,gy=it.y+dy;
    if(grid[gy][gx]){hit=true;if(!overlaps.includes(it.slot))overlaps.push(it.slot)}
    else{grid[gy][gx]=it.slot;usedSlots++}}
   if(hit&&!overlaps.includes(it.slot))overlaps.push(it.slot)}}

 const maxWeight=ch.maxW;
 const maxPower=+(ch.maxP+genPower).toFixed(2);
 const effPower=+(rawPower*(1-(ch.pSave||0))).toFixed(2);
 const overWeight=!cls.noChassis&&weight>maxWeight+1e-6;
 const overPower=!cls.noChassis&&effPower>maxPower+1e-6;
 const errors=reqErrors.slice();
 if(overWeight)errors.push('載重超載 +'+(weight-maxWeight)+' kg（須升級底盤或減輕裝備）');
 if(overPower)errors.push('電力超載 +'+(effPower-maxPower).toFixed(1)+' kW（須升級底盤／智慧配電盤或加裝外掛發電機）');
 if(unplaced.length)errors.push('器材櫃空間不足，尚有 '+unplaced.map(k=>VEH_ITEMS[k].label).join('、')+' 未放入網格');
 if(outOfBounds.length)errors.push('裝備超出器材櫃邊界：'+outOfBounds.map(k=>VEH_ITEMS[k].label).join('、'));
 if(overlaps.length)errors.push('器材櫃格位重疊衝突：'+overlaps.map(k=>VEH_ITEMS[k].label).join('、'));

 const pm=bDef.pump||{pumpMult:1.0};
 const sub=bDef.subpump||bDef.subpump61||{supplyMult:1.0};
 const fm=bDef.foam||bDef.foam57||VEH_BODY.foam.tiers.none;
 const flq=bDef.foamliq_chem||bDef.foamliq_cafs||{foamChemMult:1.0,ecoBonus:0};
 const l11=bDef.ladder11||bDef.ladder16||{lad11F:0,ladInsul:0};
 const arffT=bDef.arff_turret||{arffPow:1.0,hret:0};
 const lad=bDef.lad21||bDef.lad31||null;
 const ladN=bDef.ladnozzle||{ladPow:1.0,ladShield:0};
 const dcn=bDef.decon_sys||{deconMult:1.0};
 const cmdP=bDef.cmd41||bDef.cmdmcv||{icpBonus:1.0,teleBoard:0,cmdWall:0};
 const rd=bDef.cmdradio||bDef.radio||VEH_BODY.radio.tiers.analog;
 const sat=bDef.satcom||{satcom:0};
 const mt=bDef.medtent||{tentMult:1.0,negPress:0};
 const wn=bDef.winch||{winchMult:1.0};
 const f75=bDef.fan75||{ventMult:1.0,ventCool:0};
 const d75=bDef.det75||{detMult:1.0};
 const bp=bDef.boatprop||{boatSpd:1.0,boatSafe:1.0};
 const bg=bDef.boatgear||{boatSrch:1.0};
 const rm=bDef.robomod||{roboEndure:1.0,roboSens:0};
 const rn=bDef.robonoz||{roboPow:1.0,roboCafs:0};
 const rf=bDef.robofront||{roboFront:0};
 const rc=bDef.robocomm||{roboComm:0};
 const rv=bDef.robovent||{roboVent:0};
 const cm=bDef.comp||VEH_BODY.comp.tiers.mech;
 const stB=bDef.stretcher||VEH_BODY.stretcher.tiers.std;
 const stC=bDef.stairchair||{stairMult:1.0};
 const lt=bDef.light||VEH_BODY.light.tiers.std;

 const cut=bySlot.cutter||VEH_ITEMS.cutter.tiers.none;
 const spr=bySlot.spreader||VEH_ITEMS.spreader.tiers.none;
 const saw=bySlot.saw||VEH_ITEMS.saw.tiers.none;
 const sab=bySlot.saber||VEH_ITEMS.saber.tiers.none;
 const chn=bySlot.chainsaw||VEH_ITEMS.chainsaw.tiers.none;
 const pfn=bySlot.portfan||VEH_ITEMS.portfan.tiers.none;
 const scba=bySlot.scba||VEH_ITEMS.scba.tiers.trad;
 const rit=bySlot.ritpack||VEH_ITEMS.ritpack.tiers.std;
 const tic=bySlot.tic||VEH_ITEMS.tic.tiers.none;
 const cush=bySlot.cushion||{cushSpd:1.0,cushFire:0};
 const hzs=bySlot.hazsuit||{hazSpd:1.0,hazFire:0,hazFat:1.0};
 const det=bySlot.detector||{detMult:1.0};
 const drn=bySlot.drone||VEH_ITEMS.drone.tiers.none;
 const k9=bySlot.k9||{k9Srch:1.0,k9Turn:1.0};
 const ldt=bySlot.lifedet||{lifeMult:1.0};
 const shr=bySlot.shoring||{shorMult:1.0};
 const us=bySlot.ultrasound||VEH_ITEMS.ultrasound.tiers.none;
 const vnt=bySlot.vent||VEH_ITEMS.vent.tiers.none;
 const tri=bySlot.triage||{triSpd:1.0};
 const airw=bySlot.airway||VEH_ITEMS.airway.tiers.none;
 const luc=bySlot.lucas||VEH_ITEMS.lucas.tiers.none;
 const ist=bySlot.istat||VEH_ITEMS.istat.tiers.none;
 const bld=bySlot.bloodwarmer||VEH_ITEMS.bloodwarmer.tiers.none;
 const rtf=bySlot.rtfkit||VEH_ITEMS.rtfkit.tiers.none;
 const mst=bySlot.mistpack||VEH_ITEMS.mistpack.tiers.none;
 const wtk=bySlot.watertank_kit||{tankBonus:1.0};
 const prx=bySlot.proxsuit||{heatRes:1.0};
 const mon=bySlot.monitor||VEH_ITEMS.monitor.tiers.none;
 const iv=bySlot.ivkit||{ivSpd:1.0,ivStab:1.0};
 const aux=bySlot.auxgen||VEH_ITEMS.auxgen.tiers.none;

 const extrMult=+((cut.extr||1)*(spr.extr||1)*Math.pow(sab.saber||1,.65)*(wn.winchMult||1)*(shr.shorMult||1)).toFixed(3);
 const breakMult=+((cut.brk||1)*(spr.brk||1)).toFixed(3);
 const sawMult=+((saw.saw||1)*(sab.saber||1)*Math.pow(chn.chainMult||1,.6)).toFixed(3);
 const emsSpd=+((mon.emsSpd||1)*(iv.ivSpd||1)*(us.usSpd||1)*(vnt.ventSpd||1)*(mt.tentMult||1)*(tri.triSpd||1)*(airw.airwaySpd||1)*(luc.lucasOn?1.20:1)*(bld.bloodOn?1.25:1)).toFixed(3);
 const emsStab=+((mon.emsStab||1)*(iv.ivStab||1)*(us.usStab||1)*(vnt.ventStab||1)*(mt.negPress?.88:1)*(airw.airwayStab||1)*(luc.lucasOn?.78:1)*(ist.istatOn?.78:1)*(bld.bloodOn?.70:1)).toFixed(3);
 const srchCombined=+((cls.itemKeys.includes('tic')?tic.srch:1)*(drn.droneSrch||1)*(k9.k9Srch||1)*(ldt.lifeMult||1)*(bg.boatSrch||1)).toFixed(3);
 const cmdCombined=+((rd.cmdBonus||1)*(cmdP.icpBonus||1)*(sat.satcom?1.08:1)*(drn.droneRelay?1.06:1)).toFixed(3);
 const speedMult=+(ch.spd*(lt.spdBonus||1)*(lad?lad.ladSpd:1)*(code==='艇'?bp.boatSpd:1)).toFixed(3);
 const foamActive=(fm.foam||0)||(rn.roboCafs?1:0)||(code==='機'||code==='51'?1:0);

 const stats={
  chassisLv:cls.noChassis?1:cfg.body.chassis,
  speedMult,
  pumpMult:pm.pumpMult||1.0,
  supplyMult:+((sub.supplyMult||1)*(wtk.tankBonus||1)).toFixed(3),
  foamSys:(fm.foam||0)||(rn.roboCafs?1:0),
  cafs:(fm.cafs||0)||(rn.roboCafs?1:0),
  foamPow:fm.foamPow||1.0,
  foamLiq:cfg.body.foamliq_chem||cfg.body.foamliq_cafs||null,
  foamChemMult:foamActive?(flq.foamChemMult||1.0):1.0,
  ecoBonus:foamActive?(flq.ecoBonus||0):0,
  waterSave:rn.roboCafs?.65:(fm.waterSave||1),
  arffPow:arffT.arffPow||1.0,
  hret:arffT.hret||0,
  heatRes:prx.heatRes||1.0,
  // 11 / 16 掛梯與隨車排煙／鏈鋸
  lad11F:l11.lad11F||0,
  ladInsul:l11.ladInsul||0,
  chainMult:chn.chainMult||1.0,
  hasPortFan:bySlot.portfan?1:0,
  portFanMult:pfn.portFanMult||1.0,
  portFanQuiet:pfn.portFanQuiet||0,
  // 21 / 31 雲梯專屬
  ladH:lad?lad.ladH:0,
  ladMaxF:lad?lad.ladF:0,
  ladLen:lad?lad.ladLen:0,
  ladPow:ladN.ladPow||1.0,
  ladShield:ladN.ladShield||0,
  cushSpd:cush.cushSpd||1.0,
  cushFire:cush.cushFire||0,
  // 51 / 75 / 機 化災偵檢專屬
  deconMult:dcn.deconMult||1.0,
  heatedDecon:cfg.body.decon_sys==='heated_tent'?1:0,
  hazSpd:hzs.hazSpd||1.0,
  hazFire:hzs.hazFire||0,
  hazFat:hzs.hazFat||1.0,
  detMult:Math.max(det.detMult||1.0,d75.detMult||1.0),
  // 41 / 指 指揮通訊
  cmdBonus:cmdCombined,
  repeater:(rd.repeater||0)+(drn.droneRelay?1:0)+(rc.roboComm?1:0),
  satcom:sat.satcom||0,
  teleBoard:cmdP.teleBoard||0,
  cmdWall:cmdP.cmdWall||0,
  strobe:cfg.body.light==='strobe'?1:0,
  // 破拆／搜救／USAR／RTF／43
  breakMult,
  cutMult:cut.cut||1,
  extrMult,
  sawMult,
  cleanSaw:saw.clean||0,
  saberMult:sab.saber||1,
  winchMult:wn.winchMult||1.0,
  airMult:scba.air||1,
  fatMult:+((scba.fat||1)*(hzs.hazFat||1)).toFixed(3),
  scbaTele:(scba.tele||0)||(cmdP.teleBoard||0),
  ticLv:cls.itemKeys.includes('tic')?tic.lv:1,
  srchMult:srchCombined,
  droneTier:bySlot.drone?cfg.items.find(x=>x.slot==='drone').tier:'none',
  k9Turn:k9.k9Turn||1.0,
  shorMult:shr.shorMult||1.0,
  rtfArmor:rtf.rtfArmor||0,
  mistPow:mst.mistPow||0,
  // 71 / 搜 空壓機與 RIT
  compTier:cls.bodyKeys.includes('comp')?cfg.body.comp:null,
  airRefillTime:cm.airTime||3.0,
  fwdAirRefillTime:cm.fwdAirTime||4.0,
  airFatBonus:cm.airFatBonus||0,
  ritSpd:rit.ritSpd||1.0,
  ritAir:rit.ritAir||.70,
  ritHp:rit.ritHp||.50,
  // 91 / 99 救護與醫療
  stretcherTier:cls.bodyKeys.includes('stretcher')?cfg.body.stretcher:null,
  loadMult:stB.loadMult||1.0,
  handoverMult:stB.handoverMult||1.0,
  rehabBonus:stB.rehabBonus||1.0,
  stairMult:stC.stairMult||1.0,
  airwaySpd:airw.airwaySpd||1.0,
  airwayStab:airw.airwayStab||1.0,
  lucasOn:luc.lucasOn||0,
  istatOn:ist.istatOn||0,
  bloodOn:bld.bloodOn||0,
  tentTier:cls.bodyKeys.includes('medtent')?cfg.body.medtent:null,
  tentMult:mt.tentMult||1.0,
  negPress:mt.negPress||0,
  triSpd:tri.triSpd||1.0,
  emsSpd,
  emsStab,
  // 75 / 艇 / 履 純升級專屬
  fanTier:cls.bodyKeys.includes('fan75')?cfg.body.fan75:null,
  ventMult:Math.max(f75.ventMult||1.0,pfn.portFanMult||1.0),
  ventCool:f75.ventCool||0,
  boatSpd:bp.boatSpd||1.0,
  boatSafe:bp.boatSafe||1.0,
  boatJet:cfg.body.boatprop==='jet'?1:0,
  roboEndure:rm.roboEndure||1.0,
  roboSens:rm.roboSens||0,
  roboPow:rn.roboPow||1.0,
  roboFront:rf.roboFront||0,
  roboComm:rc.roboComm||0,
  roboVent:rv.roboVent||0,
  hasAuxGen:aux.pGen>0?1:0
 };

 return{
  code,weight,maxWeight,overWeight,
  rawPower:+rawPower.toFixed(2),effPower,basePower:ch.maxP,genPower:+genPower.toFixed(2),maxPower,overPower,pSave:ch.pSave||0,
  usedSlots,totalSlots:cls.noGrid?0:cls.gridW*cls.gridH,gridW:cls.gridW,gridH:cls.gridH,grid,
  overlaps,outOfBounds,unplaced,noGrid:!!cls.noGrid,noChassis:!!cls.noChassis,
  valid:!errors.length,errors,value,stats
 }}

// 計算從 fromCfg 改裝至 toCfg 的淨費用（拆舊件折抵 60%，不退現金但可抵扣新件）
function vehDiffCost(code,fromCfg,toCfg){
 const cls=VEH_CLASSES[code];if(!cls)return 0;
 let add=0,credit=0;
 const ch0=(cls.chassis[fromCfg.body.chassis]||cls.chassis[1]).cost;
 const ch1=(cls.chassis[toCfg.body.chassis]||cls.chassis[1]).cost;
 if(ch1>ch0)add+=ch1-ch0;else if(ch0>ch1)credit+=(ch0-ch1)*.6;
 for(const bk of cls.bodyKeys){
  const c0=(VEH_BODY[bk].tiers[fromCfg.body[bk]]||{cost:0}).cost;
  const c1=(VEH_BODY[bk].tiers[toCfg.body[bk]]||{cost:0}).cost;
  if(c1>c0)add+=c1-c0;else if(c0>c1)credit+=(c0-c1)*.6}
 for(const sk of cls.itemKeys){
  const i0=fromCfg.items.find(x=>x.slot===sk),i1=toCfg.items.find(x=>x.slot===sk);
  const c0=(VEH_ITEMS[sk].tiers[i0?i0.tier:'none']||{cost:0}).cost;
  const c1=(VEH_ITEMS[sk].tiers[i1?i1.tier:'none']||{cost:0}).cost;
  if(c1>c0)add+=c1-c0;else if(c0>c1)credit+=(c0-c1)*.6}
 return Math.max(0,Math.round(add-credit))}

function vehSameCfg(a,b){
 if(!a||!b)return false;
 if(a.body.chassis!==b.body.chassis)return false;
 const bKeys=new Set(Object.keys(a.body).concat(Object.keys(b.body)));
 for(const bk of bKeys)if(a.body[bk]!==b.body[bk])return false;
 if(a.items.length!==b.items.length)return false;
 for(const it of a.items){
  const m=b.items.find(x=>x.slot===it.slot);
  if(!m||m.tier!==it.tier||m.x!==it.x||m.y!==it.y||!!m.rot!==!!it.rot)return false}
 return true}

// ===== 車種範本持久化 =====
let VEH_STORE=(()=>{
 const def={templates:{},autoApply:{}};
 for(const code of VEH_CLASS_CODES){def.templates[code]=vehFactoryCfg(code,false);def.autoApply[code]=true}
 try{
  const raw=localStorage.getItem(VEH_TPL_KEY);
  if(raw){
   const parsed=JSON.parse(raw);
   for(const code of VEH_CLASS_CODES){
    if(parsed.templates&&parsed.templates[code])def.templates[code]=vehNormalizeCfg(code,parsed.templates[code]);
    if(parsed.autoApply&&parsed.autoApply[code]!==undefined)def.autoApply[code]=!!parsed.autoApply[code]}}}
 catch(e){}
 return def})();

function vehSaveStore(){
 try{localStorage.setItem(VEH_TPL_KEY,JSON.stringify(VEH_STORE))}catch(e){}}

function vehGetTemplate(code){
 if(!vehSupports(code))return null;
 if(!VEH_STORE.templates[code])VEH_STORE.templates[code]=vehFactoryCfg(code,false);
 return vehCloneCfg(VEH_STORE.templates[code])}

function vehSetTemplate(code,cfg){
 if(!vehSupports(code))return false;
 const ev=vehEval(code,cfg);if(!ev||!ev.valid)return false;
 VEH_STORE.templates[code]=vehCloneCfg(cfg);
 vehSaveStore();
 return true}

function vehApplyToUnit(u,cfg){
 if(!u||!vehSupports(u.code))return false;
 const norm=vehNormalizeCfg(u.code,cfg);
 const ev=vehEval(u.code,norm);
 if(!ev||!ev.valid)return false;
 u.cfg=norm;
 u.vstats=ev.stats;
 u.cafs=ev.stats.cafs?1:0;
 u.foamSys=ev.stats.foamSys?1:0;
 u._eq=null;
 return true}

function vehInitUnit(u,useTpl,forceCafs){
 if(!u||!vehSupports(u.code))return;
 let cfg=null;
 if(useTpl&&VEH_STORE.autoApply[u.code])cfg=vehGetTemplate(u.code);
 if(!cfg)cfg=vehFactoryCfg(u.code,!!forceCafs);
 if(forceCafs){
  if(VEH_CLASSES[u.code].bodyKeys.includes('pump'))cfg.body.pump='elec_ctrl';
  if(VEH_CLASSES[u.code].bodyKeys.includes('foam'))cfg.body.foam='cafs';
  if(VEH_CLASSES[u.code].bodyKeys.includes('foam57'))cfg.body.foam57='cafs';
  const ev=vehEval(u.code,cfg);
  if(ev&&(ev.overWeight||ev.overPower)&&!VEH_CLASSES[u.code].noChassis)cfg.body.chassis=Math.min(3,Math.max(2,cfg.body.chassis))}
 vehApplyToUnit(u,cfg)}

function vehSummaryTags(u){
 if(!u||!u.cfg||!vehSupports(u.code))return[];
 const c=u.cfg,cls=VEH_CLASSES[u.code],out=[];
 if(!cls.noChassis)out.push(cls.chassis[c.body.chassis].short);
 for(const bk of cls.bodyKeys){
  const grp=VEH_BODY[bk],tk=c.body[bk];
  if(!grp||!tk)continue;
  if(['none','analog','std','afff','alum2','manual','rc','fivegas'].includes(tk)&&bk!=='boatprop'&&bk!=='robomod'&&bk!=='robonoz')continue;
  if(bk==='pump'&&tk==='mech')continue;
  const t=grp.tiers[tk];
  if(t)out.push(t.short)}
 for(const it of c.items){
  const t=VEH_ITEMS[it.slot]&&VEH_ITEMS[it.slot].tiers[it.tier];
  if(t&&it.tier!=='none')out.push(t.short)}
 return out}
