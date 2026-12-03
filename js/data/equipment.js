// 車載器材、器材需求對照與需求編組產生
'use strict';
const EQ={
 '11':['水線與分水器','1.5 吋瞄子','2.5 吋瞄子','朝天瞄','水霧瞄子','4 吋進水硬管','三用敲棒',
  '雙節梯','鏈鋸','圓盤切割器','油壓剪','破壞器材組','SCBA 背架與備用氣瓶','TIC 熱顯像儀',
  '照明索','攻擊包','人力編組','正壓排煙機'],
 '16':['水線與分水器','1.5 吋瞄子','水霧瞄子','三用敲棒','單節梯','SCBA 背架與備用氣瓶','攻擊包','人力編組'],
 '21':['雲梯與工作平台','救生氣墊','雲梯瞄子','高空破壞器材','SCBA 背架與備用氣瓶','現場照明'],
 '31':['雲梯與工作平台','救生氣墊','雲梯瞄子','高空破壞器材','SCBA 背架與備用氣瓶','現場照明'],
 '41':['指揮幕僚席','戰術白板與圖資','無線電中繼台','空拍機','人員管制板','現場照明','檢傷標籤','擴音器','人力編組','稽查表單與執法記錄器','檢傷帆布組','醫療指揮背心'],
 '51':['化學防護衣','A 級防護衣','B 級防護衣','C 級防護衣','除污走廊器材','警戒旗與區劃帶','五用氣體偵測器','檢知管與試紙','阻漏工具組','除污帳與洗消器材',
  'SCBA 背架與備用氣瓶'],
 '57':['泡沫瞄與泡沫桶','CAFS 壓縮空氣泡沫','大口徑瞄子','泡沫原液槽','水線與分水器','2.5 吋瞄子'],
 '61':['12 噸水庫','4 吋硬管與集水器','移動式水槽','移動式砲塔','移動式抽水幫浦','大口徑供水線','沙包與導水板'],
 '71':['頂舉氣墊','SKED 軟式擔架','氣瓶灌充機','發電機與投光燈','油壓剪','油壓撐開器','軍刀鋸',
  'Shoring 支撐器材','生命探測器','繩索與三腳架','破壞器材組','RIT 快速救援包','TIC 熱顯像儀','彈道頭盔與防彈衣',
  '電梯開門器材','防蜂衣','捕蜂網具與伸縮桿','捕蛇夾與捕犬網','運輸籠','絕緣工具','擴音器','現場照明','鏈鋸','照明索','人力編組','檢傷帆布組'],
 '75':['正壓排煙機','負壓排煙機與排煙管','發電機與投光燈','五用氣體偵測器','現場照明'],
 '91':['擔架','搬運椅','長背板','頸圈','AED','生命徵象監視器（12 導程）','氧氣與甦醒球',
  '外傷急救包','IV 輸液包','急產包','燒燙傷包','小兒包','約束器材','保暖器材'],
 '95':['大量傷患折疊擔架組','檢傷帆布組','檢傷標籤','醫療指揮背心','擔架','搬運椅','長背板','頸圈','AED','生命徵象監視器（12 導程）','氧氣與甦醒球',
  '外傷急救包','IV 輸液包','急產包','燒燙傷包','小兒包','約束器材','保暖器材'],
 '艇':['充氣救生艇與舷外機','救生衣與拋繩袋','水域搜索裝備','繩索與三腳架'],
 '履':['遙控消防機器人','遙控射水砲'],
 '警':['現場照明','擴音器','人力編組','彈道頭盔與防彈衣','稽查表單與執法記錄器'],
 '機':['大流量車頂砲塔','大流量泡沫砲','乾粉滅火系統','泡沫原液（AFFF）','泡沫瞄與泡沫桶','泡沫原液槽','水線與分水器','2.5 吋瞄子','1.5 吋瞄子','水霧瞄子','穿刺噴嘴','高溫防護衣','化學防護衣','B 級防護衣','C 級防護衣','警戒旗與區劃帶','五用氣體偵測器','SCBA 背架與備用氣瓶','破壞器材','照明設備'],
 '43':['四輪傳動越野底盤','絞盤','山域搜救裝備','背負式水袋與吹葉機','現場照明','擴音器','人力編組','攜帶式擔架'],
 // 特搜醫療組：現場醫療支援（含大傷包與醫療帳篷），不負責一般救護後送
 '99':['特搜醫療組','大傷包','醫療帳篷','外傷急救包','IV 輸液包','急救藥品','高級呼吸道套組','生命徵象監視器（12 導程）','保暖器材'],
 '搜':['生命探測器','搜救犬','無人機','USAR 搜救人員','影像伸縮探測器','重型破拆器材','破壞器材組',
  'Shoring 支撐器材','繩索與三腳架','SKED 軟式擔架','氣瓶灌充機','RIT 快速救援包',
  '彈道頭盔與防彈衣','人力編組','現場照明']};
const EQALS=['高級呼吸道套組','急救藥品','手動電擊器（TCP）','手持超音波'];
const EQCOM=['LED 充電式泛光工作燈','交通錐與閃燈','車裝台無線電'];
// 升級品項向上相容對照表：車上裝載清單顯示新裝備名稱，任務／關卡檢核自動相容原基礎裝備需求
const EQ_COMPAT={
 '電壓破壞剪':['油壓剪','破壞器材組'],
 '電壓撐開器':['油壓撐開器','破壞器材組'],
 '電池圓盤切割器':['圓盤切割器'],
 '電池無刷軍刀鋸':['軍刀鋸'],
 '機械空壓機':['氣瓶灌充機'],
 '電動空壓機':['氣瓶灌充機'],
 '數位空壓機':['氣瓶灌充機'],
 'RIT 包（備用氣瓶與面罩）':['RIT 快速救援包'],
 'RIT 包（高壓快充管＋拖行帶）':['RIT 快速救援包'],
 '標準碳纖氣瓶 SCBA':['SCBA 背架與備用氣瓶'],
 '高容輕量碳纖 SCBA（300 bar）':['SCBA 背架與備用氣瓶'],
 '數位氣量顯示＋遙測 SCBA':['SCBA 背架與備用氣瓶'],
 '碳纖維氣瓶 SCBA':['SCBA 背架與備用氣瓶'],
 '碳纖維 SCBA（數位氣量＋遙測）':['SCBA 背架與備用氣瓶'],
 '手提高解析 TIC':['TIC 熱顯像儀'],
 '手提＋個人用高解析 TIC':['TIC 熱顯像儀'],
 '電動擔架':['擔架'],
 '電動擔架＋擔架舉升器':['擔架'],
 '攜行式生理監視器':['AED','生命徵象監視器（12 導程）'],
 'IVIO 輸液包':['IV 輸液包'],
 'IVIO 輸液包（含加壓袋）':['IV 輸液包'],
 '數位類比雙模車裝台無線電':['車裝台無線電'],
 '高功率數位雙頻車裝台無線電':['車裝台無線電'],
 '數位類比雙頻車裝台無線電':['車裝台無線電'],
 '數位車裝台無線電＋中繼台':['車裝台無線電','無線電中繼台'],
 '數位雙頻無線電中繼台':['車裝台無線電','無線電中繼台'],
 '高功率數位雙頻中繼台':['車裝台無線電','無線電中繼台'],
 '數位雙頻＋高功率中繼台':['車裝台無線電','無線電中繼台'],
 '標準 LED 警示燈':['交通錐與閃燈'],
 '高亮度矩陣爆閃燈（含方向導引）':['交通錐與閃燈'],
 'LED 充電式泛光工作燈':['手提照明燈','現場照明'],
 '手提照明燈':['LED 充電式泛光工作燈'],
 '大傷包':['檢傷標籤','檢傷帆布組'],
 '醫療帳篷':['檢傷帆布組'],
 '醫療天幕':['醫療帳篷','檢傷帆布組'],
 '速充式負壓帳':['醫療帳篷','檢傷帆布組'],
 '電腦穩壓幫浦':['水線與分水器'],
 '電動抽水幫浦':['移動式抽水幫浦'],
 '快展輕量水槽＋高流量 LDH':['移動式水槽','大口徑供水線'],
 'HRET 伸縮臂穿刺噴嘴（Snozzle）':['大流量車頂砲塔','穿刺噴嘴'],
 '輕量化複合近火防護衣':['高溫防護衣'],
 '快充式救生氣墊':['救生氣墊'],
 '快充式救生氣墊（阻燃升級）':['救生氣墊'],
 '雲梯瞄子（水廉防護模組）':['雲梯瞄子'],
 '複合材質防護衣':['化學防護衣','A 級防護衣','B 級防護衣','C 級防護衣'],
 '防火纖維＋選擇性薄膜防護衣':['化學防護衣','A 級防護衣','B 級防護衣','C 級防護衣'],
 '輕量防火薄膜防護衣':['化學防護衣','A 級防護衣','B 級防護衣','C 級防護衣'],
 '五用氣體偵測器':['四用氣體偵測器'],
 '四用氣體偵測器':['五用氣體偵測器'],
 'PID 偵測器':['五用氣體偵測器','四用氣體偵測器','檢知管與試紙'],
 '快充加溫除污帳':['除污走廊器材','除污帳與洗消器材'],
 '戰術電子白板':['戰術白板與圖資'],
 '遙測管制站':['戰術白板與圖資','人員管制板'],
 '行動指揮螢幕牆':['戰術白板與圖資','人員管制板','指揮幕僚席'],
 '目視偵察機':['空拍機','無人機'],
 '紅外線偵察機':['空拍機','無人機'],
 'AI 運算搜救機':['空拍機','無人機'],
 '救災中繼與偵查機':['空拍機','無人機','無線電中繼台'],
 '搜救犬（IRO A）':['搜救犬'],
 '搜救犬（IRO B）':['搜救犬'],
 '搜救犬（MRT）':['搜救犬'],
 '光學生命探測器':['生命探測器','影像伸縮探測器'],
 '聲學生命探測器':['生命探測器'],
 '紅外線／雷達生命探測器':['生命探測器','影像伸縮探測器'],
 '標準化支撐材':['Shoring 支撐器材'],
 '模組化支撐材':['Shoring 支撐器材'],
 '氣壓支撐材':['Shoring 支撐器材'],
 '平板超音波':['手持超音波'],
 '攜帶式超音波':['手持超音波'],
 '機械式攜帶呼吸機（CMV）':['高級呼吸道套組'],
 '多模式攜帶型呼吸機':['高級呼吸道套組'],
 '大傷拍拍尺＋電子紀錄表':['檢傷標籤'],
 '電子傷票＋檢傷系統':['檢傷標籤','大傷包'],
 'RTF 防彈裝備（IIIA 防彈衣＋頭盔）':['彈道頭盔與防彈衣'],
 '快穿複合板甲 RTF 組':['彈道頭盔與防彈衣'],
 '電動絞盤':['絞盤'],
 '背負式水袋與吹葉機':['背負式水袋','打火拍'],
 '細水霧背負滅火組':['背負式水袋與吹葉機','背負式水袋','打火拍'],
 '高風量排煙機':['正壓排煙機','負壓排煙機與排煙管'],
 '水霧排煙砲':['正壓排煙機','負壓排煙機與排煙管'],
 '噴流推進救生艇':['充氣救生艇與舷外機'],
 '機器人 CAFS 泡沫瞄':['遙控射水砲','泡沫瞄與泡沫桶','CAFS 壓縮空氣泡沫'],
 '機器人 2.5 吋渦輪瞄':['遙控射水砲'],
 '汽油正壓排煙機':['正壓排煙機'],
 '電池靜音正壓排煙機':['正壓排煙機'],
 '汽油鏈鋸':['鏈鋸'],
 '無刷電池鏈鋸':['鏈鋸'],
 '工業用鋁合金雙節梯':['雙節梯','單節梯'],
 '玻璃纖維絕緣三節梯':['雙節梯'],
 '玻璃纖維絕緣雙節梯':['單節梯','雙節梯'],
 'AR-AFFF（C6）抗醇泡沫':['泡沫原液（AFFF）','泡沫原液槽'],
 'F3 無氟環保泡沫':['泡沫原液（AFFF）','泡沫原液槽'],
 '傳統喉頭鏡＋氣動抽吸機':['高級呼吸道套組'],
 '影像喉頭鏡＋電動抽吸器':['高級呼吸道套組'],
 '電動履帶爬梯機':['搬運椅'],
 '自動 CPR 機（LUCAS）':['AED'],
 '攜帶式血氣分析儀（i-STAT）':['急救藥品'],
 '全血箱＋加壓加溫輸血器':['IV 輸液包'],
 '液壓清障推鏟／拖曳掛鉤':['破壞器材組'],
 '光達自主避障＋跳頻中繼天線':['無線電中繼台'],
 '車載微型水霧排煙風扇':['正壓排煙機'],
 '醫院棉被':['保暖器材'],
 '保暖鋁毯':['保暖器材'],
 '鋁毯＋烤燈':['保暖器材'],
 '創傷包':['外傷急救包'],
 '戰術創傷包':['外傷急救包'],
 'CPAP / HFNC':['氧氣與甦醒球','高級呼吸道套組'],
 '尾門液壓擔架舉升平台／電動履帶爬梯機':['擔架','搬運椅'],
 '負壓隔離空調':['醫療帳篷'],
 '車載集中供氧匯流排':['氧氣與甦醒球'],
 'AED＋基礎急救包':['AED','外傷急救包'],
 '長背板＋頸圈＋固定器':['長背板','頸圈'],
 '抽吸式固定擔架':['長背板','頸圈'],
 '比色檢知管':['檢知管與試紙'],
 '攜帶式 FTIR／拉曼光譜儀':['檢知管與試紙','五用氣體偵測器','四用氣體偵測器'],
 '遙測型光譜儀':['檢知管與試紙','五用氣體偵測器','四用氣體偵測器'],
 '防爆碳纖頂舉氣墊':['頂舉氣墊'],
 '液壓／氣動自動頂舉系統':['頂舉氣墊','破壞器材組'],
 '手動架設（繩索與三腳架）':['繩索與三腳架'],
 '電動上升器＋複合材質三腳架':['繩索與三腳架']
};
function eqExpand(set){
 for(const k of Array.from(set)){
  const al=EQ_COMPAT[k];
  if(al)for(const a of al)set.add(a)}
 return set}
function eqSet(u){
 if(!u._eq||u._eqTp!==!!u.tp){u._eq=eqExpand(new Set(carries(u)));u._eqTp=!!u.tp}
 return u._eq}
const INVS={};
function invSet(c){return INVS[c]||(INVS[c]=eqExpand(new Set((EQ[c]||[]).concat(EQCOM).concat(c==='91'||c==='95'?EQALS:[]))))}
function codesFor(items){
 const out=[];
 for(const c in EQ){
  const inv=invSet(c);
  if(items.every(i=>inv.has(i)))out.push(c)}
 return out}
const needsALS=items=>items.some(i=>EQALS.indexOf(i)>=0)?1:0;
const EQK={
 water:{l:'水線與瞄子'},
 supply:{l:'大量供水器材'},
 aerial:{l:'雲梯與救生氣墊'},
 rescue:{l:'重型救助器材'},
 vent:{l:'排煙設備'},
 foam:{l:'泡沫瞄與泡沫桶'},
 hazmat:{l:'化學防護與偵檢'},
 ems:{l:'救護處置'},
 cmd:{l:'指揮幕僚與通信'},
 marine:{l:'水域救生裝備'},
 robot:{l:'遙控射水機器人'},
 manpower:{l:'人力支援與搬運'},
 detect:{l:'偵檢與監測器材'},
 usar:{l:'都市搜救專業能量'},
 insp:{l:'稽查裝備'},
 mci:{l:'大量傷患器材'},
 decon:{l:'化災區劃與除污'},
 rtf:{l:'RTF 戰術醫療編組'}};
const GB=(k,n,als)=>mkGroup(k,n,als);
const BITEM={
 water:['水線與分水器','1.5 吋瞄子'],
 supply:['12 噸水庫','大口徑供水線'],
 aerial:['雲梯與工作平台','救生氣墊'],
 rescue:['油壓撐開器','頂舉氣墊','破壞器材組'],
 vent:['正壓排煙機','負壓排煙機與排煙管'],
 foam:['泡沫瞄與泡沫桶','泡沫原液槽'],
 hazmat:['化學防護衣','五用氣體偵測器'],
 ems:['擔架','長背板','生命徵象監視器（12 導程）'],
 cmd:['指揮幕僚席','無線電中繼台','人員管制板'],
 marine:['充氣救生艇與舷外機','救生衣與拋繩袋'],
 robot:['遙控消防機器人','遙控射水砲'],
 manpower:['人力編組','LED 充電式泛光工作燈'],
 detect:['五用氣體偵測器'],
 usar:['生命探測器','搜救犬','USAR 搜救人員'],
 insp:['稽查表單與執法記錄器'],
 mci:['檢傷帆布組','檢傷標籤'],
 decon:['A 級防護衣','除污走廊器材','警戒旗與區劃帶'],
 rtf:['彈道頭盔與防彈衣']};
const KITEM={
 mfire:{water:['水線與分水器','2.5 吋瞄子','攻擊包'],supply:['12 噸水庫','大口徑供水線'],
  aerial:['雲梯與工作平台','救生氣墊'],rescue:['破壞器材組','TIC 熱顯像儀']},
 hifire:{water:['朝天瞄','2.5 吋瞄子','水線與分水器'],aerial:['雲梯與工作平台','雲梯瞄子','救生氣墊']},
 fact:{water:['2.5 吋瞄子','4 吋進水硬管'],foam:['泡沫瞄與泡沫桶','泡沫原液槽']},
 forest:{water:['1.5 吋瞄子','水線與分水器'],supply:['12 噸水庫','移動式砲塔'],rescue:['軍刀鋸','破壞器材組']},
 market:{water:['2.5 吋瞄子','朝天瞄','水線與分水器'],vent:['正壓排煙機','負壓排煙機與排煙管']},
 nursing:{water:['水線與分水器','2.5 吋瞄子'],aerial:['雲梯與工作平台','救生氣墊'],
  ems:['擔架','搬運椅','氧氣與甦醒球'],rescue:['破壞器材組','TIC 熱顯像儀']},
 smoke:{vent:['正壓排煙機','負壓排煙機與排煙管'],water:['水線與分水器','水霧瞄子'],
  ems:['氧氣與甦醒球','生命徵象監視器（12 導程）']},
 tunnel:{vent:['正壓排煙機','負壓排煙機與排煙管'],water:['水線與分水器','2.5 吋瞄子']},
 carfire:{water:['水線與分水器','1.5 吋瞄子']},
 truckfire:{foam:['泡沫瞄與泡沫桶','泡沫原液槽'],water:['2.5 吋瞄子','水線與分水器']},
 gasstn:{foam:['泡沫瞄與泡沫桶','泡沫原液槽'],water:['大口徑瞄子','水線與分水器']},
 elec:{water:['水霧瞄子','水線與分水器'],cmd:['人員管制板','現場照明']},
 gas:{water:['水霧瞄子','水線與分水器'],detect:['五用氣體偵測器'],cmd:['人員管制板','擴音器']},
 chem:{hazmat:['化學防護衣','檢知管與試紙','阻漏工具組'],water:['水霧瞄子','水線與分水器'],
  ems:['氧氣與甦醒球','生命徵象監視器（12 導程）']},
 hazmat:{cmd:['人員管制板','擴音器'],water:['水霧瞄子','水線與分水器'],detect:['五用氣體偵測器']},
 ship:{marine:['充氣救生艇與舷外機','救生衣與拋繩袋'],foam:['泡沫瞄與泡沫桶','泡沫原液槽'],
  water:['大口徑瞄子','水線與分水器']},
 cargo:{foam:['泡沫瞄與泡沫桶','泡沫原液槽'],supply:['12 噸水庫','移動式砲塔'],water:['2.5 吋瞄子','水線與分水器']},
 aircraft:{foam:['大流量泡沫砲','乾粉滅火系統'],hazmat:['化學防護衣','五用氣體偵測器'],
  ems:['擔架','長背板','外傷急救包'],rescue:['油壓撐開器','破壞器材組']},
 rtc:{rescue:['油壓撐開器','頂舉氣墊','破壞器材組'],ems:['長背板','頸圈','外傷急救包'],
  water:['水線與分水器','交通錐與閃燈'],cmd:['人員管制板','現場照明']},
 hiway:{rescue:['油壓撐開器','軍刀鋸','頂舉氣墊'],ems:['長背板','外傷急救包'],
  water:['水線與分水器','交通錐與閃燈'],cmd:['人員管制板','擴音器']},
 train:{rescue:['油壓撐開器','Shoring 支撐器材','軍刀鋸'],ems:['長背板','外傷急救包'],
  water:['水線與分水器','交通錐與閃燈'],cmd:['人員管制板','擴音器']},
 collapse:{rescue:['Shoring 支撐器材','生命探測器','軍刀鋸'],robot:['遙控消防機器人','遙控射水砲'],
  ems:['擔架','長背板','外傷急救包'],cmd:['指揮幕僚席','人員管制板'],water:['水線與分水器']},
 crane:{rescue:['Shoring 支撐器材','油壓撐開器','軍刀鋸'],aerial:['雲梯與工作平台'],
  ems:['長背板','外傷急救包'],cmd:['人員管制板','現場照明']},
 slide:{rescue:['生命探測器','Shoring 支撐器材','破壞器材組'],ems:['擔架','保暖器材'],
  cmd:['指揮幕僚席','擴音器'],water:['水線與分水器']},
 confined:{rescue:['繩索與三腳架','氣瓶灌充機','SKED 軟式擔架'],vent:['正壓排煙機','負壓排煙機與排煙管'],
  detect:['五用氣體偵測器'],ems:['氧氣與甦醒球','生命徵象監視器（12 導程）'],cmd:['人員管制板']},
 fall:{rescue:['SKED 軟式擔架','繩索與三腳架','頂舉氣墊'],ems:['長背板','頸圈','外傷急救包'],
  aerial:['雲梯與工作平台','雲梯瞄子']},
 mrescue:{rescue:['繩索與三腳架','SKED 軟式擔架','擴音器'],ems:['擔架','保暖器材'],
  cmd:['戰術白板與圖資','無線電中繼台'],manpower:['人力編組','LED 充電式泛光工作燈']},
 drown:{marine:['充氣救生艇與舷外機','水域搜索裝備'],rescue:['繩索與三腳架','SKED 軟式擔架'],
  ems:['擔架','保暖器材','氧氣與甦醒球']},
 flood:{supply:['移動式抽水幫浦','沙包與導水板'],manpower:['人力編組','LED 充電式泛光工作燈']},
 lift:{rescue:['電梯開門器材','破壞器材組'],manpower:['人力編組','LED 充電式泛光工作燈']},
 bee:{rescue:['防蜂衣','捕蜂網具與伸縮桿']},
 animal:{rescue:['捕蛇夾與捕犬網','運輸籠']},
 tree:{rescue:['鏈鋸','繩索與三腳架'],manpower:['人力編組','交通錐與閃燈']},
 search:{rescue:['擴音器','繩索與三腳架','TIC 熱顯像儀'],cmd:['戰術白板與圖資','無線電中繼台','空拍機'],
  ems:['擔架','保暖器材'],manpower:['人力編組','LED 充電式泛光工作燈']},
 mci:{ems:['擔架','搬運椅','外傷急救包'],cmd:['檢傷標籤','人員管制板','擴音器'],
  manpower:['人力編組','LED 充電式泛光工作燈'],rescue:['SKED 軟式擔架','頂舉氣墊']},
 co:{ems:['氧氣與甦醒球','生命徵象監視器（12 導程）'],vent:['正壓排煙機','負壓排煙機與排煙管'],
  detect:['五用氣體偵測器'],manpower:['人力編組','LED 充電式泛光工作燈']},
 psych:{ems:['約束器材','生命徵象監視器（12 導程）','擔架'],manpower:['人力編組','LED 充電式泛光工作燈']},
 crisis:{rescue:['繩索與三腳架','SKED 軟式擔架'],ems:['約束器材','外傷急救包'],
  cmd:['指揮幕僚席','人員管制板']},
 birth:{ems:['急產包','小兒包','氧氣與甦醒球']},
 ems:{ems:['擔架','生命徵象監視器（12 導程）','外傷急救包'],manpower:['人力編組','LED 充電式泛光工作燈']},
 polinj:{ems:['外傷急救包','生命徵象監視器（12 導程）','擔架']},
 polsta:{ems:['生命徵象監視器（12 導程）','IV 輸液包','擔架']},
 polesc:{ems:['擔架','約束器材']},
 polrtc:{ems:['長背板','頸圈','外傷急救包']},
 polfake:{ems:['生命徵象監視器（12 導程）','擔架']},
 sewer:{rescue:['繩索與三腳架','氣瓶灌充機','SKED 軟式擔架'],vent:['正壓排煙機','負壓排煙機與排煙管'],
  detect:['五用氣體偵測器'],ems:['高級呼吸道套組','氧氣與甦醒球'],cmd:['人員管制板']},
 alarm:{water:['水線與分水器','1.5 吋瞄子'],manpower:['人力編組','LED 充電式泛光工作燈']},
 clinic:{ems:['擔架','生命徵象監視器（12 導程）','IV 輸液包']},
 ltc:{ems:['擔架','氧氣與甦醒球','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 forced:{rescue:['破壞器材組','油壓剪'],ems:['擔架','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 doa:{ems:['生命徵象監視器（12 導程）','AED'],manpower:['人力編組','LED 充電式泛光工作燈']},
 doacrime:{ems:['生命徵象監視器（12 導程）','AED'],manpower:['人力編組','LED 充電式泛光工作燈']},
 brawl:{ems:['外傷急救包','生命徵象監視器（12 導程）','擔架'],manpower:['人力編組','LED 充電式泛光工作燈']},
 traumaohca:{ems:['高級呼吸道套組','AED','長背板']},
 majortrauma:{ems:['高級呼吸道套組','外傷急救包','長背板']},
 sinkhole:{rescue:['繩索與三腳架','SKED 軟式擔架','頂舉氣墊'],cmd:['人員管制板','現場照明'],manpower:['人力編組','交通錐與閃燈']},
 powerline:{manpower:['人力編組','交通錐與閃燈'],water:['交通錐與閃燈']},
 kidcar:{rescue:['破壞器材組'],ems:['小兒包','生命徵象監視器（12 導程）','IV 輸液包']},
 machine:{rescue:['油壓剪','油壓撐開器','軍刀鋸'],ems:['高級呼吸道套組','外傷急救包']},
 stuck:{rescue:['油壓剪','破壞器材組']},
 dogbite:{ems:['外傷急救包','擔架']},
 burn:{ems:['燒燙傷包','生命徵象監視器（12 導程）']},
 electro:{ems:['AED','高級呼吸道套組','燒燙傷包']},
 grassfire:{water:['1.5 吋瞄子','水線與分水器'],manpower:['人力編組','LED 充電式泛光工作燈']},
 wastefire:{water:['2.5 吋瞄子','水線與分水器'],supply:['12 噸水庫','移動式砲塔'],vent:['正壓排煙機']},
 drunk:{ems:['外傷急救包','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 evfire:{water:['水線與分水器','2.5 吋瞄子'],supply:['12 噸水庫','移動式砲塔'],cmd:['人員管制板']},
 solarfire:{water:['水霧瞄子','水線與分水器'],aerial:['雲梯與工作平台'],cmd:['人員管制板']},
 height:{aerial:['雲梯與工作平台','救生氣墊'],rescue:['繩索與三腳架','SKED 軟式擔架'],ems:['長背板','外傷急救包']},
 swift:{marine:['充氣救生艇與舷外機','救生衣與拋繩袋'],rescue:['繩索與三腳架'],ems:['保暖器材','生命徵象監視器（12 導程）'],cmd:['人員管制板']},
 crowd:{ems:['外傷急救包','擔架','生命徵象監視器（12 導程）'],mci:['檢傷帆布組','檢傷標籤'],cmd:['擴音器','人員管制板'],manpower:['人力編組','LED 充電式泛光工作燈']},
 overdose:{ems:['高級呼吸道套組','急救藥品','生命徵象監視器（12 導程）']},
 transit:{rescue:['油壓撐開器','頂舉氣墊','破壞器材組'],ems:['長背板','外傷急救包'],cmd:['人員管制板','擴音器']},
 mob:{marine:['充氣救生艇與舷外機','救生衣與拋繩袋'],ems:['氧氣與甦醒球','保暖器材']},
 hypothermia:{rescue:['SKED 軟式擔架','繩索與三腳架'],ems:['保暖器材','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 buscrash:{rescue:['油壓撐開器','頂舉氣墊','破壞器材組'],mci:['檢傷帆布組','檢傷標籤'],cmd:['指揮幕僚席','人員管制板']},
 poolgas:{decon:['A 級防護衣','除污走廊器材','警戒旗與區劃帶'],detect:['五用氣體偵測器'],mci:['檢傷帆布組','檢傷標籤'],vent:['正壓排煙機']},
 airlanding:{foam:['泡沫瞄與泡沫桶','泡沫原液槽'],mci:['檢傷帆布組','檢傷標籤'],rescue:['油壓撐開器','破壞器材組']},
 majorind:{rescue:['Shoring 支撐器材','生命探測器','軍刀鋸'],mci:['檢傷帆布組','檢傷標籤'],aerial:['雲梯與工作平台']},
 pileup:{rescue:['油壓撐開器','頂舉氣墊','軍刀鋸'],mci:['檢傷帆布組','檢傷標籤'],water:['水線與分水器','交通錐與閃燈']},
 deptfire:{water:['水線與分水器','2.5 吋瞄子'],aerial:['雲梯與工作平台','救生氣墊'],vent:['正壓排煙機','負壓排煙機與排煙管'],mci:['檢傷帆布組','檢傷標籤']},
 gasblast:{water:['水霧瞄子','水線與分水器'],rescue:['Shoring 支撐器材','生命探測器'],detect:['五用氣體偵測器'],mci:['檢傷帆布組','檢傷標籤']},
 tanker:{decon:['A 級防護衣','除污走廊器材','警戒旗與區劃帶'],hazmat:['阻漏工具組','檢知管與試紙'],foam:['泡沫瞄與泡沫桶','泡沫原液槽'],water:['水霧瞄子','水線與分水器']},
 armedfight:{ems:['高級呼吸道套組','外傷急救包','擔架'],rtf:['彈道頭盔與防彈衣'],cmd:['人員管制板','無線電中繼台'],manpower:['人力編組']},
 lonewolf:{ems:['高級呼吸道套組','外傷急救包','擔架'],rtf:['彈道頭盔與防彈衣'],cmd:['檢傷標籤','人員管制板','無線電中繼台'],manpower:['人力編組','LED 充電式泛光工作燈']},
 skyscraper:{water:['水線與分水器','2.5 吋瞄子','朝天瞄'],aerial:['雲梯與工作平台','救生氣墊'],
  vent:['正壓排煙機','負壓排煙機與排煙管'],cmd:['指揮幕僚席','無線電中繼台','人員管制板'],rescue:['RIT 快速救援包','破壞器材組']},
 dorm:{water:['水線與分水器','2.5 吋瞄子'],aerial:['雲梯與工作平台','救生氣墊'],cmd:['人員管制板','擴音器'],
  rescue:['破壞器材組','TIC 熱顯像儀'],manpower:['人力編組','LED 充電式泛光工作燈']},
 hospfire:{water:['水線與分水器','1.5 吋瞄子'],ems:['擔架','搬運椅','氧氣與甦醒球'],cmd:['指揮幕僚席','人員管制板'],
  manpower:['人力編組','LED 充電式泛光工作燈'],vent:['正壓排煙機','負壓排煙機與排煙管']},
 chemfire:{water:['水霧瞄子','水線與分水器'],foam:['泡沫瞄與泡沫桶','泡沫原液槽'],hazmat:['化學防護衣','五用氣體偵測器'],
  detect:['五用氣體偵測器'],cmd:['指揮幕僚席','人員管制板']},
 farmfire:{water:['1.5 吋瞄子','水線與分水器'],supply:['12 噸水庫','移動式抽水幫浦']},
 warehouse:{water:['2.5 吋瞄子','水線與分水器'],supply:['12 噸水庫','大口徑供水線'],aerial:['雲梯與工作平台','雲梯瞄子'],vent:['正壓排煙機']},
 odor:{rescue:['破壞器材組','油壓剪'],ems:['生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 moto:{ems:['長背板','頸圈','外傷急救包'],manpower:['人力編組','交通錐與閃燈']},
 homefall:{ems:['長背板','搬運椅','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 choke:{ems:['高級呼吸道套組','急救藥品','氧氣與甦醒球']},
 kidfever:{ems:['小兒包','生命徵象監視器（12 導程）']},
 heat:{ems:['生命徵象監視器（12 導程）','IV 輸液包']},
 gyn:{ems:['高級呼吸道套組','急救藥品','IV 輸液包']},
 faint:{ems:['生命徵象監視器（12 導程）','擔架']},
 hypervent:{ems:['生命徵象監視器（12 導程）','氧氣與甦醒球']},
 suicall:{ems:['生命徵象監視器（12 導程）','擔架'],manpower:['人力編組','LED 充電式泛光工作燈']},
 selfharm:{ems:['外傷急救包','生命徵象監視器（12 導程）'],manpower:['人力編組','LED 充電式泛光工作燈']},
 sport:{ems:['外傷急救包','擔架']},
 kayak:{marine:['充氣救生艇與舷外機','救生衣與拋繩袋'],ems:['保暖器材','生命徵象監視器（12 導程）']},
 watch:{ems:['外傷急救包','生命徵象監視器（12 導程）']},
 cook:{water:['水線與分水器','1.5 吋瞄子'],manpower:['人力編組','LED 充電式泛光工作燈']},
 cookodor:{water:['水線與分水器'],rescue:['破壞器材組'],manpower:['人力編組','LED 充電式泛光工作燈']},
 bessfire:{water:['2.5 吋瞄子','水線與分水器'],supply:['12 噸水庫','移動式砲塔'],robot:['遙控消防機器人','遙控射水砲'],cmd:['指揮幕僚席','人員管制板']},
 scaffold:{rescue:['Shoring 支撐器材','繩索與三腳架','頂舉氣墊'],aerial:['雲梯與工作平台','救生氣墊'],ems:['長背板','外傷急救包'],cmd:['人員管制板','現場照明']},
 nightmkt:{water:['水霧瞄子','水線與分水器'],rescue:['Shoring 支撐器材','破壞器材組'],detect:['五用氣體偵測器'],mci:['檢傷帆布組','檢傷標籤']},
 subchem:{decon:['A 級防護衣','除污走廊器材','警戒旗與區劃帶'],hazmat:['化學防護衣','五用氣體偵測器','檢知管與試紙'],rescue:['油壓撐開器','破壞器材組'],mci:['檢傷帆布組','檢傷標籤'],vent:['正壓排煙機']}};
const CODEQ={'搜':'usar','11':'water','16':'water','57':'foam','機':'foam','61':'supply','21':'aerial','31':'aerial',
 '71':'rescue','75':'vent','51':'hazmat','91':'ems','95':'ems','41':'cmd','艇':'marine','履':'robot'};
function shuf(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
function mkItems(k,n,als,pool){
 const P=(pool||BITEM[k]||[]).slice();
 if(k==='ems'&&als)for(const x of ['急救藥品','高級呼吸道套組'])if(P.indexOf(x)<0)P.unshift(x);
 if(!P.length)return[];
 const out=[{it:P[0],n:n}];
 const rest=shuf(P.slice(1));
 const take=Math.min(rest.length,1+Math.floor(Math.random()*2));
 for(let i=0;i<take;i++){
  const cnt=Math.max(1,Math.min(n,1+Math.floor(Math.random()*Math.max(1,n-1))));
  out.push({it:rest[i],n:cnt})}
 return out.map(o=>({item:o.it,l:o.it,n:o.n,c:codesFor([o.it]),als:needsALS([o.it]),k,items:[o.it]}))}
function mkGroup(k,n,als,items){
 const it=(items||BITEM[k]||[]).slice();
 if(k==='ems'&&als)for(const x of ['高級呼吸道套組','急救藥品'])if(it.indexOf(x)<0)it.unshift(x);
 const a=needsALS(it);
 return{c:codesFor(it),n,l:EQK[k].l+(a?'（ALS）':''),als:a,k,items:it}}
const G=(c,n,l,als)=>{
 const k=CODEQ[c[0]];
 if(!k)return{c,n,l,als:als||0,items:[]};
 return mkGroup(k,n,als)};
function carries(u){
 const a=(EQ[u.code]||[]).filter(x=>EQCOM.indexOf(x)<0);
 const com=EQCOM.slice();
 // 全 20 車系客製化改裝即時同步到車上裝載裝備清單（並透過 EQ_COMPAT 向上相容案件需求）
 if(u.cfg&&typeof vehSupports==='function'&&vehSupports(u.code)){
  const drop=k=>{const idx=a.indexOf(k);if(idx>=0)a.splice(idx,1)};
  const add=k=>{if(a.indexOf(k)<0)a.push(k)};
  const rep=(oldK,newK)=>{const idx=a.indexOf(oldK);if(idx>=0)a[idx]=newK;else add(newK)};
  const cls=VEH_CLASSES[u.code],b=u.cfg.body,itOf=s=>u.cfg.items.find(x=>x.slot===s);
  const inFac=s=>cls.factory.items.some(x=>x.slot===s);
  if(cls.bodyKeys.includes('pump')&&b.pump==='elec_ctrl')add('電腦穩壓幫浦');
  if(cls.bodyKeys.includes('subpump')||cls.bodyKeys.includes('subpump61')){
   const sp=b.subpump||b.subpump61;
   if(sp==='elec')rep('移動式抽水幫浦','電動抽水幫浦');
   else if(sp==='mech')add('移動式抽水幫浦')}
  if(cls.bodyKeys.includes('foam')||cls.bodyKeys.includes('foam57')){
   const fm=b.foam||b.foam57;
   if(fm==='foam'||fm==='cafs'||fm==='cafs_hi'){add('泡沫瞄與泡沫桶');add('泡沫原液槽')}
   if(fm==='cafs'||fm==='cafs_hi')add('CAFS 壓縮空氣泡沫');
   if(fm==='cafs_hi')add('高倍率 CAFS 系統')}
  if(cls.bodyKeys.includes('foamliq_chem')||cls.bodyKeys.includes('foamliq_cafs')){
   const fl=b.foamliq_chem||b.foamliq_cafs;
   const hasFm=(u.code==='57'||u.code==='機')||(b.foam&&b.foam!=='none');
   if(hasFm){
    if(fl==='arafff')rep('泡沫原液（AFFF）','AR-AFFF（C6）抗醇泡沫');
    else if(fl==='f3')rep('泡沫原液（AFFF）','F3 無氟環保泡沫')}}
  if(cls.bodyKeys.includes('ladder11')){
   rep('雙節梯',b.ladder11==='fg3'?'玻璃纖維絕緣三節梯':'工業用鋁合金雙節梯')}
  if(cls.bodyKeys.includes('ladder16')){
   rep('單節梯',b.ladder16==='fg2'?'玻璃纖維絕緣雙節梯':'工業用鋁合金雙節梯')}
  if(cls.bodyKeys.includes('arff_turret')&&b.arff_turret==='hret'){
   rep('大流量車頂砲塔','HRET 伸縮臂穿刺噴嘴（Snozzle）');drop('穿刺噴嘴')}
  if(cls.bodyKeys.includes('lad21')||cls.bodyKeys.includes('lad31')){
   const lh=b.lad21||b.lad31;
   if(lh)rep('雲梯與工作平台',(u.code==='31'?lh+'m 曲折雲梯車體':lh+'m 直線雲梯車體'))}
  if(cls.bodyKeys.includes('ladnozzle')&&b.ladnozzle==='curtain')rep('雲梯瞄子','雲梯瞄子（水廉防護模組）');
  if(cls.bodyKeys.includes('decon_sys')&&b.decon_sys==='heated_tent'){
   rep('除污走廊器材','快充加溫除污帳');drop('除污帳與洗消器材')}
  if(cls.bodyKeys.includes('cmd41')||cls.bodyKeys.includes('cmdmcv')){
   const cm=b.cmd41||b.cmdmcv;
   if(cm==='eboard')rep('戰術白板與圖資','戰術電子白板');
   else if(cm==='tele'){rep('戰術白板與圖資','遙測管制站');drop('人員管制板')}
   else if(cm==='wall'){rep('戰術白板與圖資','行動指揮螢幕牆');drop('人員管制板')}}
  if(cls.bodyKeys.includes('cmdradio')){
   rep('無線電中繼台',b.cmdradio==='dual_hi'?'高功率數位雙頻中繼台':'數位雙頻無線電中繼台')}
  if(cls.bodyKeys.includes('satcom')&&b.satcom==='sat')add('衛星通訊');
  if(cls.bodyKeys.includes('medtent')){
   const mn={canopy:'醫療天幕',tent:'醫療帳篷',neg_tent:'速充式負壓帳'}[b.medtent]||'醫療帳篷';
   rep('醫療帳篷',mn)}
  if(cls.bodyKeys.includes('winch')&&b.winch==='elec')rep('絞盤','電動絞盤');
  if(cls.bodyKeys.includes('fan75')){
   if(b.fan75==='hiflow')rep('正壓排煙機','高風量排煙機');
   else if(b.fan75==='mistcannon'){rep('正壓排煙機','水霧排煙砲');drop('負壓排煙機與排煙管')}}
  if(cls.bodyKeys.includes('det75')){
   rep('五用氣體偵測器',b.det75==='pid'?'PID 偵測器':'五用氣體偵測器')}
  if(cls.bodyKeys.includes('boatprop')&&b.boatprop==='jet')rep('充氣救生艇與舷外機','噴流推進救生艇');
  if(cls.bodyKeys.includes('boatgear')&&b.boatgear==='pro')add('強化探照＋水域數位通訊');
  if(cls.bodyKeys.includes('robomod')){
   add(b.robomod==='sensor'?'機器人高解析感測器':'機器人高續航模組')}
  if(cls.bodyKeys.includes('robonoz')){
   rep('遙控射水砲',b.robonoz==='cafs'?'機器人 CAFS 泡沫瞄':'機器人 2.5 吋渦輪瞄')}
  if(cls.bodyKeys.includes('robofront')&&b.robofront==='plow')add('液壓清障推鏟／拖曳掛鉤');
  if(cls.bodyKeys.includes('robofront')&&b.robofront==='micro_mist')add('車載微型水霧排煙風扇');
  if(cls.bodyKeys.includes('robocomm')&&b.robocomm==='lidar_hop')add('光達自主避障＋跳頻中繼天線');
  if(cls.bodyKeys.includes('comp')){
   const cn={mech:'機械空壓機',elec:'電動空壓機',digital:'數位空壓機'}[b.comp]||'機械空壓機';
   rep('氣瓶灌充機',cn)}
  if(cls.bodyKeys.includes('stretcher')){
   const sn={std:'擔架',elec:'電動擔架',elec_lift:'電動擔架＋擔架舉升器'}[b.stretcher]||'擔架';
   rep('擔架',sn)}
  if(cls.bodyKeys.includes('stairchair')&&b.stairchair==='crawler')rep('搬運椅','電動履帶爬梯機');
  if(cls.bodyKeys.includes('bus_lift')&&b.bus_lift==='hyd_lift'){
   rep('擔架','尾門液壓擔架舉升平台／電動履帶爬梯機');drop('搬運椅')}
  if(cls.bodyKeys.includes('bus_ac')&&b.bus_ac==='neg_iso')add('負壓隔離空調');
  if(cls.bodyKeys.includes('bus_o2')&&b.bus_o2==='manifold')rep('氧氣與甦醒球','車載集中供氧匯流排');
  if(b.radio==='analog'){
   const ri=com.indexOf('車裝台無線電');if(ri>=0)com[ri]='數位類比雙模車裝台無線電';else add('數位類比雙模車裝台無線電')}
  else if(b.radio==='dual'){
   const ri=com.indexOf('車裝台無線電');if(ri>=0)com[ri]='高功率數位雙頻車裝台無線電';else add('高功率數位雙頻車裝台無線電')}
  else if(b.radio==='repeater'){
   const ri=com.indexOf('車裝台無線電');if(ri>=0)com[ri]='數位車裝台無線電＋中繼台';else add('數位車裝台無線電＋中繼台');
   add('無線電中繼台')}
  if(b.light==='strobe')add('高亮度矩陣爆閃燈（含方向導引）');
  if(cls.itemKeys.includes('cutter')){
   const cut=itOf('cutter');
   if(!cut){if(inFac('cutter'))drop('油壓剪')}
   else if(cut.tier==='elec')rep('油壓剪','電壓破壞剪');
   else add('油壓剪')}
  if(cls.itemKeys.includes('spreader')){
   const spr=itOf('spreader');
   if(!spr){if(inFac('spreader'))drop('油壓撐開器')}
   else if(spr.tier==='elec')rep('油壓撐開器','電壓撐開器');
   else add('油壓撐開器')}
  if(cls.itemKeys.includes('saw')){
   const saw=itOf('saw');
   if(!saw){if(inFac('saw'))drop('圓盤切割器')}
   else if(saw.tier==='batt')rep('圓盤切割器','電池圓盤切割器');
   else add('圓盤切割器')}
  if(cls.itemKeys.includes('saber')){
   const sab=itOf('saber');
   if(!sab){if(inFac('saber'))drop('軍刀鋸')}
   else if(sab.tier==='brushless')rep('軍刀鋸','電池無刷軍刀鋸');
   else add('軍刀鋸')}
  if(cls.itemKeys.includes('chainsaw')){
   const chn=itOf('chainsaw');
   if(!chn){if(inFac('chainsaw'))drop('鏈鋸')}
   else rep('鏈鋸',chn.tier==='batt'?'無刷電池鏈鋸':'汽油鏈鋸')}
  if(cls.itemKeys.includes('portfan')){
   const pf=itOf('portfan');
   if(!pf){if(inFac('portfan'))drop('正壓排煙機')}
   else rep('正壓排煙機',pf.tier==='batt'?'電池靜音正壓排煙機':'汽油正壓排煙機')}
  if(cls.itemKeys.includes('scba')){
   const sc=itOf('scba');
   if(sc&&sc.tier==='carbon')rep('SCBA 背架與備用氣瓶','高容輕量碳纖 SCBA（300 bar）');
   else if(sc&&sc.tier==='carbon_tele')rep('SCBA 背架與備用氣瓶','數位氣量顯示＋遙測 SCBA');
   else if(sc)rep('SCBA 背架與備用氣瓶','標準碳纖氣瓶 SCBA')}
  if(cls.itemKeys.includes('ritpack')){
   const rt=itOf('ritpack');
   if(rt&&rt.tier==='quick')rep('RIT 快速救援包','RIT 包（高壓快充管＋拖行帶）');
   else rep('RIT 快速救援包','RIT 包（備用氣瓶與面罩）')}
  if(cls.itemKeys.includes('tic')){
   const tic=itOf('tic');
   if(!tic){if(inFac('tic'))drop('TIC 熱顯像儀')}
   else if(tic.tier==='hires')rep('TIC 熱顯像儀','手提高解析 TIC');
   else if(tic.tier==='personal')rep('TIC 熱顯像儀','手提＋個人用高解析 TIC');
   else add('TIC 熱顯像儀')}
  if(cls.itemKeys.includes('cushion')){
   const cs=itOf('cushion');
   if(cs&&cs.tier==='fast')rep('救生氣墊','快充式救生氣墊');
   else if(cs&&cs.tier==='flame')rep('救生氣墊','快充式救生氣墊（阻燃升級）')}
  if(cls.itemKeys.includes('hazsuit')){
   const hs=itOf('hazsuit');
   const hn={comp:'複合材質防護衣',aramid:'防火纖維＋選擇性薄膜防護衣',aramid_lt:'輕量防火薄膜防護衣'}[hs?hs.tier:'comp'];
   rep('化學防護衣',hn)}
  if(cls.itemKeys.includes('detector')){
   const dt=itOf('detector');
   if(dt)rep('五用氣體偵測器',dt.tier==='pid'?'PID 偵測器':'五用氣體偵測器')}
  if(cls.itemKeys.includes('drone')){
   const dr=itOf('drone');
   if(!dr){if(inFac('drone')){drop('空拍機');drop('無人機')}}
   else{
    const dn={visual:'目視偵察機',ir:'紅外線偵察機',ai_sar:'AI 運算搜救機',relay_sar:'救災中繼與偵查機'}[dr.tier];
    if(a.includes('空拍機'))rep('空拍機',dn);else rep('無人機',dn)}}
  if(cls.itemKeys.includes('k9')){
   const k9=itOf('k9');
   const kn={iro_a:'搜救犬（IRO A）',iro_b:'搜救犬（IRO B）',mrt:'搜救犬（MRT）'}[k9?k9.tier:'iro_a'];
   rep('搜救犬',kn)}
  if(cls.itemKeys.includes('lifedet')){
   const ld=itOf('lifedet');
   if(ld){
    const ln={opt:'光學生命探測器',acoust:'聲學生命探測器',radar:'紅外線／雷達生命探測器'}[ld.tier];
    if(ln)rep('生命探測器',ln)}}
  if(cls.itemKeys.includes('shoring')){
   const sh=itOf('shoring');
   if(sh){
    const sn={std:'標準化支撐材',mod:'模組化支撐材',pneu:'氣壓支撐材'}[sh.tier];
    if(sn)rep('Shoring 支撐器材',sn)}}
  if(cls.itemKeys.includes('ultrasound')){
   const us=itOf('ultrasound');
   if(us&&us.tier==='tablet')add('平板超音波');
   else if(us&&us.tier==='handheld')add('攜帶式超音波')}
  if(cls.itemKeys.includes('vent')){
   const vt=itOf('vent');
   if(vt&&vt.tier==='cmv')add('機械式攜帶呼吸機（CMV）');
   else if(vt&&vt.tier==='multi')add('多模式攜帶型呼吸機')}
  if(cls.itemKeys.includes('triage')){
   const tr=itOf('triage');
   if(tr&&tr.tier==='eform')add('大傷拍拍尺＋電子紀錄表');
   else if(tr&&tr.tier==='esys')add('電子傷票＋檢傷系統')}
  if(cls.itemKeys.includes('airway')){
   const aw=itOf('airway');
   if(aw)rep('高級呼吸道套組',aw.tier==='video'?'影像喉頭鏡＋電動抽吸器':'傳統喉頭鏡＋氣動抽吸機')}
  if(cls.itemKeys.includes('lucas')&&itOf('lucas'))add('自動 CPR 機（LUCAS）');
  if(cls.itemKeys.includes('istat')&&itOf('istat'))add('攜帶式血氣分析儀（i-STAT）');
  if(cls.itemKeys.includes('bloodwarmer')&&itOf('bloodwarmer'))add('全血箱＋加壓加溫輸血器');
  if(cls.itemKeys.includes('warmth')){
   const wm=itOf('warmth');
   if(wm){
    const wn={blanket:'醫院棉被',foil:'保暖鋁毯',foil_lamp:'鋁毯＋烤燈'}[wm.tier]||'醫院棉被';
    rep('保暖器材',wn)}}
  if(cls.itemKeys.includes('trauma')){
   const tr=itOf('trauma');
   if(tr)rep('外傷急救包',tr.tier==='tactical'?'戰術創傷包':'創傷包')}
  if(cls.itemKeys.includes('cpap')&&itOf('cpap'))add('CPAP / HFNC');
  if(cls.itemKeys.includes('spine')){
   const sp=itOf('spine');
   if(sp){
    const sn=sp.tier==='vacuum'?'抽吸式固定擔架':'長背板＋頸圈＋固定器';
    if(a.includes('長背板')){rep('長背板',sn);drop('頸圈')}else add(sn)}}
  if(cls.itemKeys.includes('specid')){
   const si=itOf('specid');
   if(si){
    const sn={tube:'比色檢知管',ftir:'攜帶式 FTIR／拉曼光譜儀',standoff:'遙測型光譜儀'}[si.tier]||'比色檢知管';
    rep('檢知管與試紙',sn)}}
  if(cls.itemKeys.includes('liftbag')){
   const lb=itOf('liftbag');
   if(lb){
    const ln=lb.tier==='auto_sys'?'液壓／氣動自動頂舉系統':'防爆碳纖頂舉氣墊';
    if(a.includes('頂舉氣墊'))rep('頂舉氣墊',ln);else add(ln)}}
  if(cls.itemKeys.includes('ropekit')){
   const rk=itOf('ropekit');
   if(!rk){if(inFac('ropekit'))drop('繩索與三腳架')}
   else{
    const rn=rk.tier==='elec_tripod'?'電動上升器＋複合材質三腳架':'手動架設（繩索與三腳架）';
    if(a.includes('繩索與三腳架'))rep('繩索與三腳架',rn);else add(rn)}}
  if(cls.itemKeys.includes('rtfkit')){
   const rf=itOf('rtfkit');
   if(!rf){if(inFac('rtfkit'))drop('彈道頭盔與防彈衣')}
   else rep('彈道頭盔與防彈衣',rf.tier==='plate'?'快穿複合板甲 RTF 組':'RTF 防彈裝備（IIIA 防彈衣＋頭盔）')}
  if(cls.itemKeys.includes('mistpack')){
   const ms=itOf('mistpack');
   if(ms&&ms.tier==='pack')add('細水霧背負滅火組')}
  if(cls.itemKeys.includes('watertank_kit')){
   const wk=itOf('watertank_kit');
   if(wk&&wk.tier==='fast'){rep('移動式水槽','快展輕量水槽＋高流量 LDH');drop('大口徑供水線')}}
  if(cls.itemKeys.includes('proxsuit')){
   const px=itOf('proxsuit');
   if(px&&px.tier==='lite')rep('高溫防護衣','輕量化複合近火防護衣')}
  if(cls.itemKeys.includes('monitor')){
   const mon=itOf('monitor');
   if(!mon){if(inFac('monitor')){drop('AED');drop('生命徵象監視器（12 導程）')}}
   else if(mon.tier==='portable'){drop('AED');rep('生命徵象監視器（12 導程）','攜行式生理監視器')}
   else if(mon.tier==='aed12'){add('AED');add('生命徵象監視器（12 導程）')}}
  if(cls.itemKeys.includes('ivkit')){
   const iv=itOf('ivkit');
   if(iv&&iv.tier==='ivio')rep('IV 輸液包','IVIO 輸液包');
   else if(iv&&iv.tier==='ivio_bag')rep('IV 輸液包','IVIO 輸液包（含加壓袋）')}
  if(cls.itemKeys.includes('aedkit')&&itOf('aedkit'))add('AED＋基礎急救包');
  if(cls.itemKeys.includes('portgen')){
   const pg=itOf('portgen');
   if(pg)add(pg.tier==='lfp'?'行動磷酸鐵鋰電源站':'手提式變頻發電機')}
  if(itOf('auxgen'))add('外掛小型發電機')}
 // 特搜分隊的車（11、16、71、99）都具備 USAR 能量
 if(u.usar)for(const x of EQ['搜'])if(a.indexOf(x)<0&&EQCOM.indexOf(x)<0)a.push(x);
 if((u.code==='91'||u.code==='95')&&u.tp){
  const hasAw=a.includes('影像喉頭鏡＋電動抽吸器')||a.includes('傳統喉頭鏡＋氣動抽吸機');
  for(const x of EQALS)if(!(x==='高級呼吸道套組'&&hasAw)&&a.indexOf(x)<0)a.push(x)}
 return a.concat(com)}
