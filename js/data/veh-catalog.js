// 局本部全車系客製化改裝目錄：6 大車系分類、車體本體升級定義（VEH_BODY）與器材櫃裝備定義（VEH_ITEMS）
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
