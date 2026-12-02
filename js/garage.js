// 局本部全車系客製化改裝中心 UI：6 大類別分頁、19 車系範本＋單車獨立改裝、2D 器材櫃網格、純升級 2 欄版面與 Lv.0~3 即時預覽
'use strict';
let garageOn=false;
const GAR={
 mode:'unit',      // 'tpl' 車種範本 | 'unit' 單車獨立改裝
 cat:'fire',       // 當前分類頁籤：VEH_CATS[*].id
 cls:'11',         // 範本編輯中之車種代碼
 unitId:null,      // 單車改裝中之車輛 ID
 filter:'all',     // 單車清單於當前分類內的車種篩選：'all' | code
 draft:null,       // 當前編輯草稿（VehicleConfig）
 selSlot:null,     // 目前在器材櫃中選取的裝備槽位鍵值（可點格移動或旋轉）
 hover:null,       // {x,y} 網格預覽座標
 prevLv0:false,    // 預覽區是否切換檢視 Lv.0（訓練中心舊塗裝）對照
 notice:''         // 操作回饋訊息
};

function garageCatOf(code){
 const c=VEH_CLASSES[code];
 return c&&c.cat?c.cat:'fire'}

function garageCatCodes(cat){
 return VEH_CLASS_CODES.filter(c=>VEH_CLASSES[c].cat===cat)}

function garageOwnedUnits(code,cat){
 return S.units.filter(u=>!u.ma&&!u.trainee&&!u.gone&&vehSupports(u.code)&&(!code||u.code===code)&&(!cat||VEH_CLASSES[u.code].cat===cat))}

function garageCurUnit(){
 if(GAR.mode!=='unit')return null;
 return S.units.find(u=>u.id===GAR.unitId&&!u.gone&&vehSupports(u.code))||null}

function garageCurCode(){
 const u=garageCurUnit();
 return u?u.code:(vehSupports(GAR.cls)?GAR.cls:'11')}

function garageLoadDraft(){
 GAR.selSlot=null;GAR.hover=null;GAR.prevLv0=false;
 if(GAR.mode==='unit'){
  const u=garageCurUnit();
  if(u){
   if(!u.cfg)vehInitUnit(u,false,!!u.cafs);
   GAR.cls=u.code;
   GAR.cat=garageCatOf(u.code);
   GAR.draft=vehCloneCfg(u.cfg);
   return}}
 GAR.cat=garageCatOf(GAR.cls);
 GAR.draft=vehGetTemplate(GAR.cls)}

function garageOpen(opt){
 const o=opt||{};
 GAR.notice='';GAR.prevLv0=false;
 if(o.unitId){
  const u=S.units.find(x=>x.id===o.unitId&&!x.gone&&vehSupports(x.code));
  if(u){GAR.mode='unit';GAR.unitId=u.id;GAR.cls=u.code;GAR.cat=garageCatOf(u.code);GAR.filter='all'}
 }else if(o.mode==='tpl'){
  GAR.mode='tpl';
  if(o.cls&&vehSupports(o.cls)){GAR.cls=o.cls;GAR.cat=garageCatOf(o.cls)}
 }else{
  const own=garageOwnedUnits();
  if(!GAR.unitId&&own.length){GAR.unitId=own[0].id;GAR.cat=garageCatOf(own[0].code)}
  if(GAR.mode==='unit'&&!garageCurUnit()){
   if(own.length){GAR.unitId=own[0].id;GAR.cat=garageCatOf(own[0].code)}
   else GAR.mode='tpl'}}
 garageLoadDraft();
 garageOn=true;
 garageRender()}

function garageClose(){
 garageOn=false;GAR.hover=null;
 const el=document.getElementById('garage');
 if(el)el.classList.remove('open')}

// 嘗試移動或放置選定器材至 (gx, gy)；若點到靠邊格位自動往內對齊
function garagePlaceAt(gx,gy){
 if(!GAR.selSlot||!GAR.draft)return;
 const code=garageCurCode(),cls=VEH_CLASSES[code];
 if(cls.noGrid)return;
 const it=GAR.draft.items.find(x=>x.slot===GAR.selSlot);
 if(!it)return;
 const d=vehItemDim(it.slot,it.tier,it.rot);
 if(!d.w||!d.h)return;
 const cx=Math.max(0,Math.min(cls.gridW-d.w,gx));
 const cy=Math.max(0,Math.min(cls.gridH-d.h,gy));
 if(vehCanPlace(code,GAR.draft.items,it.slot,it.tier,cx,cy,it.rot,it.slot)){
  it.x=cx;it.y=cy;GAR.notice='';
 }else if(vehCanPlace(code,GAR.draft.items,it.slot,it.tier,gx,gy,it.rot,it.slot)){
  it.x=gx;it.y=gy;GAR.notice='';
 }else{
  GAR.notice='該位置與其他器材重疊或超出器材櫃範圍，可按 R 旋轉方向或點擊「自動排櫃」'}}

// 旋轉當前選取之器材（優先原地旋轉，若碰壁自動微調或尋找空位）
function garageRotateSel(){
 if(!GAR.selSlot||!GAR.draft)return;
 const code=garageCurCode(),cls=VEH_CLASSES[code];
 if(cls.noGrid)return;
 const it=GAR.draft.items.find(x=>x.slot===GAR.selSlot);
 if(!it)return;
 const d0=vehItemDim(it.slot,it.tier,0);
 if(d0.w===d0.h){GAR.notice=VEH_ITEMS[it.slot].label+'為正方形（'+d0.w+'×'+d0.h+'），旋轉不改變佔格';garageRender();return}
 const nr=it.rot?0:1;
 if(it.x<0||it.y<0){it.rot=nr;GAR.notice='';garageRender();return}
 const d1=vehItemDim(it.slot,it.tier,nr);
 const cx=Math.max(0,Math.min(cls.gridW-d1.w,it.x));
 const cy=Math.max(0,Math.min(cls.gridH-d1.h,it.y));
 if(vehCanPlace(code,GAR.draft.items,it.slot,it.tier,cx,cy,nr,it.slot)){
  it.x=cx;it.y=cy;it.rot=nr;GAR.notice='';
 }else{
  const sp=vehFindSpot(code,GAR.draft.items,it.slot,it.tier,nr,it.slot);
  if(sp&&sp.rot===nr){it.x=sp.x;it.y=sp.y;it.rot=nr;GAR.notice='已自動移至鄰近空位並旋轉 90°'}
  else{GAR.notice='周圍空間不足以旋轉 90°，請先移開鄰近器材或點擊「自動排櫃」'}}
 garageRender()}

function garageSetItemTier(slot,tier){
 if(!GAR.draft)return;
 const code=garageCurCode();
 const idx=GAR.draft.items.findIndex(x=>x.slot===slot);
 if(tier==='none'){
  if(vehItemReq(code,slot))return;
  if(idx>=0)GAR.draft.items.splice(idx,1);
  if(GAR.selSlot===slot)GAR.selSlot=null;
  GAR.notice='';return}
 if(idx>=0){
  const it=GAR.draft.items[idx];
  it.tier=tier;
  if(it.x>=0&&it.y>=0&&vehCanPlace(code,GAR.draft.items,slot,tier,it.x,it.y,it.rot,slot)){
   GAR.selSlot=slot;GAR.notice='';return}
  const sp=vehFindSpot(code,GAR.draft.items,slot,tier,it.rot,slot);
  if(sp){it.x=sp.x;it.y=sp.y;it.rot=sp.rot;GAR.selSlot=slot;GAR.notice=''}
  else{it.x=-1;it.y=-1;GAR.selSlot=slot;GAR.notice='器材櫃空間不足，已移至暫放區，請重新排位或精簡其他器材'}
 }else{
  const sp=vehFindSpot(code,GAR.draft.items,slot,tier,0,null);
  const ni=sp?{slot,tier,x:sp.x,y:sp.y,rot:sp.rot}:{slot,tier,x:-1,y:-1,rot:0};
  GAR.draft.items.push(ni);
  GAR.selSlot=slot;
  GAR.notice=sp?'':'器材櫃目前無空位，已置於暫放區，請按 R 旋轉或調整現有器材位置'}}

function garageBatchStats(code,cfg){
 const list=garageOwnedUnits(code);
 const idle=list.filter(u=>u.st==='idle');
 let diffN=0,totCost=0;
 for(const u of idle){
  if(!u.cfg)vehInitUnit(u,false,!!u.cafs);
  if(!vehSameCfg(u.cfg,cfg)){diffN++;totCost+=vehDiffCost(code,u.cfg,cfg)}}
 return{tot:list.length,idleN:idle.length,diffN,totCost}}

function garageUnitSummary(x){
 if(!x.cfg)vehInitUnit(x,false,!!x.cafs);
 const cls=VEH_CLASSES[x.code],b=x.cfg.body,st=x.vstats||{},sum=[];
 if(!cls.noChassis&&b.chassis>1)sum.push('Lv.'+b.chassis);
 if(b.pump==='elec_ctrl')sum.push('穩壓');
 if(b.foam==='cafs'||b.foam57==='cafs_hi'||b.robonoz==='cafs')sum.push('CAFS');
 else if(b.foam==='foam')sum.push('泡沫');
 if(b.foamliq_chem==='f3'||b.foamliq_cafs==='f3')sum.push('F3');
 else if(b.foamliq_chem==='arafff')sum.push('AR-AFFF');
 if(b.ladder11==='fg3')sum.push('絕緣3節梯');else if(b.ladder16==='fg2')sum.push('絕緣2節梯');
 if(b.lad21)sum.push(b.lad21+'m');
 if(b.lad31)sum.push(b.lad31+'m');
 if(b.ladnozzle==='curtain')sum.push('水簾');
 if(b.arff_turret==='hret')sum.push('穿刺臂');
 if(b.comp==='digital')sum.push('數位空壓');else if(b.comp==='elec')sum.push('電動空壓');
 if(b.stretcher==='elec_lift')sum.push('電擔＋舉升');else if(b.stretcher==='elec')sum.push('電擔');
 if(b.stairchair==='crawler')sum.push('爬梯機');
 if(b.medtent==='neg_tent')sum.push('負壓帳');else if(b.medtent==='tent')sum.push('醫療帳');
 if(b.fan75==='mistcannon')sum.push('水霧排煙砲');else if(b.fan75==='hiflow')sum.push('高風量');
 if(b.det75==='pid')sum.push('PID');
 if(b.decon_sys==='heated_tent')sum.push('加溫除污');
 if(b.cmdmcv==='wall')sum.push('螢幕牆');else if(b.cmd41==='tele'||b.cmdmcv==='tele')sum.push('遙測站');
 if(b.satcom==='sat')sum.push('衛星');
 else if(b.radio==='repeater'||b.cmdradio==='dual_hi')sum.push('中繼');
 if(b.winch==='elec')sum.push('電絞盤');
 if(b.boatprop==='jet')sum.push('噴流');
 if(b.robomod==='sensor')sum.push('高解感測');else if(b.robomod==='endure')sum.push('高續航');
 if(b.robofront==='plow')sum.push('推鏟');
 if(b.robocomm==='lidar_hop')sum.push('光達中繼');
 if(b.robovent==='micro_mist')sum.push('水霧排煙');
 if(st.lucasOn)sum.push('LUCAS');
 if(st.bloodOn)sum.push('全血');
 else if(st.istatOn)sum.push('i-STAT');
 if(st.rtfArmor>0)sum.push('RTF甲');
 return sum.slice(0,3).join(' · ')}

function garagePerfItems(code,cls,st){
 const out=[];
 if(!cls.noChassis)out.push('車速 <b class="mono">×'+st.speedMult.toFixed(2)+'</b>');
 if(code==='11'||code==='16'||code==='57'||code==='61'||code==='機'){
  if(code!=='61')out.push('幫浦流量 <b class="mono">×'+st.pumpMult.toFixed(2)+'</b>');
  if(code==='61'||st.supplyMult>1)out.push('抽水中繼 <b class="mono">×'+st.supplyMult.toFixed(2)+'</b>');
  if(code==='機')out.push('機場／化災泡沫 <b class="mono">×'+(st.arffPow*(st.foamChemMult||1)).toFixed(2)+'</b>'+(st.hret?' · 穿刺臂':'')+(st.ecoBonus?' · F3環保':''));
  else if(code!=='61')out.push('滅火系統 <b>'+(st.cafs?'CAFS 省水 35%':st.foamSys?'泡沫系統':'標準清水')+(st.foamChemMult>1?' · ×'+st.foamChemMult.toFixed(2):'')+(st.ecoBonus?' · F3':'')+'</b>');
  if(st.heatRes>1)out.push('近火防護 <b class="mono">+'+Math.round((st.heatRes-1)*100)+'%</b>');
  if(code==='機'&&st.detMult>1)out.push('化物偵檢 <b class="mono">×'+st.detMult.toFixed(2)+'</b>');
  if(code==='11'||code==='16'){
   out.push('掛梯 <b>'+(st.lad11F?'玻纖絕緣3節(4F)':st.ladInsul?'玻纖絕緣2節':'鋁雙節梯')+'</b>');
   if(st.hasPortFan)out.push('正壓排煙 <b class="mono">×'+st.portFanMult.toFixed(2)+'</b>'+(st.portFanQuiet?' · 靜音無廢氣':''));
   if(st.chainMult>1)out.push('鏈鋸破拆 <b class="mono">×'+st.chainMult.toFixed(2)+'</b>');
   out.push('破門／剪窗 <b class="mono">×'+st.breakMult.toFixed(2)+' / ×'+st.cutMult.toFixed(2)+'</b>');
   out.push('SCBA <b class="mono">+'+Math.round((st.airMult-1)*100)+'%</b>'+(st.scbaTele?' · 遙測':''));
   out.push('TIC 搜索 <b class="mono">+'+Math.round((st.srchMult-1)*100)+'%</b>')}}
 else if(code==='21'||code==='31'){
  out.push('雲梯高度 <b class="mono">'+st.ladH+'m / '+st.ladMaxF+'F</b>');
  out.push('車長 <b class="mono">'+st.ladLen.toFixed(1)+'m</b>');
  out.push('高空瞄子 <b class="mono">×'+st.ladPow.toFixed(2)+'</b>'+(st.ladShield?' · 水簾防護':''));
  out.push('氣墊快充 <b class="mono">×'+st.cushSpd.toFixed(2)+'</b>'+(st.cushFire?' · 阻燃':''))}
 else if(code==='71'){
  out.push('空壓換瓶 <b class="mono">'+st.airRefillTime.toFixed(1)+'秒</b>'+(st.airFatBonus?' · 降疲勞':''));
  out.push('破壞救援 <b class="mono">×'+st.extrMult.toFixed(2)+'</b>');
  out.push('絞盤牽引 <b class="mono">×'+st.winchMult.toFixed(2)+'</b>');
  if(st.shorMult>1)out.push('支撐 <b class="mono">×'+st.shorMult.toFixed(2)+'</b>');
  if(st.srchMult>1)out.push('生探搜救 <b class="mono">×'+st.srchMult.toFixed(2)+'</b>');
  out.push('RIT 救援 <b class="mono">×'+st.ritSpd.toFixed(1)+'</b>（補氣 '+Math.round(st.ritAir*100)+'%）')}
 else if(code==='搜'){
  out.push('搜救定位 <b class="mono">×'+st.srchMult.toFixed(2)+'</b>');
  out.push('搜救犬集結 <b class="mono">-'+Math.round((1-st.k9Turn)*100)+'%</b> 時間');
  out.push('支撐／破拆 <b class="mono">×'+st.shorMult.toFixed(2)+' / ×'+st.extrMult.toFixed(2)+'</b>');
  out.push('RIT 救援 <b class="mono">×'+st.ritSpd.toFixed(1)+'</b>')}
 else if(code==='51'){
  out.push('ABC 防護 <b class="mono">'+(st.hazFire?'防火薄膜':'複合')+' · 疲勞 '+Math.round((st.hazFat-1)*100)+'%</b>');
  out.push('化物辨識 <b class="mono">×'+st.detMult.toFixed(2)+'</b>');
  out.push('除污效率 <b class="mono">×'+st.deconMult.toFixed(2)+'</b>');
  out.push('泡沫配方 <b>'+(st.foamLiq==='f3'?'F3 無氟(×1.35)':st.foamLiq==='arafff'?'AR-AFFF(×1.25)':'AFFF(C6)')+'</b>')}
 else if(code==='75'){
  out.push('排煙效率 <b class="mono">×'+st.ventMult.toFixed(2)+'</b>');
  out.push('降溫抑閃燃 <b>'+(st.ventCool?'水霧冷卻啟用':'無')+'</b>');
  out.push('隨車偵檢 <b class="mono">×'+st.detMult.toFixed(2)+'</b>')}
 else if(code==='41'||code==='指'){
  out.push('全場指揮協同 <b class="mono">+'+Math.round((st.cmdBonus-1)*100)+'%</b>');
  out.push('管制模式 <b>'+(st.cmdWall?'螢幕牆（+1 幕僚）':st.teleBoard?'遙測管制（免等抄表）':'傳統白板')+'</b>');
  out.push('通訊備援 <b>'+(st.satcom?'衛星通訊＋雙頻中繼':st.repeater>=2?'數位雙頻高功率中繼':'標準無線電')+'</b>');
  if(st.triSpd>1)out.push('電子檢傷 <b class="mono">×'+st.triSpd.toFixed(2)+'</b>')}
 else if(code==='91'){
  out.push('裝載／交接 <b class="mono">-'+Math.round((1-st.loadMult)*100)+'% / -'+Math.round((1-st.handoverMult)*100)+'%</b>');
  if(st.stairMult<1)out.push('爬梯搬運 <b class="mono">-'+Math.round((1-st.stairMult)*100)+'%</b> 時間');
  out.push('處置效率 <b class="mono">×'+st.emsSpd.toFixed(2)+'</b>');
  out.push('惡化抑制 <b class="mono">-'+Math.round((1-st.emsStab)*100)+'%</b>'+(st.lucasOn?' · LUCAS':''));
  out.push('照護恢復 <b class="mono">×'+st.rehabBonus.toFixed(2)+'</b>')}
 else if(code==='99'){
  out.push('醫療收治 <b class="mono">×'+st.tentMult.toFixed(2)+'</b>'+(st.negPress?' · 負壓隔離':''));
  out.push('檢傷速度 <b class="mono">×'+st.triSpd.toFixed(2)+'</b>');
  const tags99=[];if(st.lucasOn)tags99.push('LUCAS');if(st.istatOn)tags99.push('i-STAT');if(st.bloodOn)tags99.push('全血加溫');
  out.push('重症穩定 <b class="mono">-'+Math.round((1-st.emsStab)*100)+'%</b> 惡化'+(tags99.length?' · '+tags99.join('＋'):''))}
 else if(code==='43'||code==='警'){
  if(code==='43')out.push('絞盤牽引 <b class="mono">×'+st.winchMult.toFixed(2)+'</b>');
  if(st.mistPow>1)out.push('細水霧滅火 <b class="mono">×'+st.mistPow.toFixed(2)+'</b>');
  if(st.chainMult>1)out.push('鏈鋸 <b class="mono">×'+st.chainMult.toFixed(2)+'</b>');
  out.push('RTF 防彈防護 <b class="mono">'+(st.rtfArmor?'-'+Math.round(st.rtfArmor*100)+'% 傷損':'未裝備')+'</b>');
  if(st.srchMult>1)out.push('偵搜輔助 <b class="mono">+'+Math.round((st.srchMult-1)*100)+'%</b>')}
 else if(code==='艇'){
  out.push('水域搜救速度 <b class="mono">×'+st.boatSpd.toFixed(2)+'</b>');
  out.push('防捲傷安全 <b class="mono">×'+st.boatSafe.toFixed(2)+'</b>'+(st.boatJet?' · 噴流推進':' · 螺旋槳'))}
 else if(code==='履'){
  out.push('作戰續航 <b class="mono">×'+st.roboEndure.toFixed(2)+'</b>');
  out.push('感測／通訊 <b>'+(st.roboSens?'高解析熱像':'標準')+(st.roboComm?' · 光達避障＋中繼':'')+'</b>');
  out.push('車載水砲 <b class="mono">×'+st.roboPow.toFixed(2)+'</b>'+(st.cafs?' · CAFS 省水':' · 2.5 渦輪瞄'));
  if(st.roboFront)out.push('前掛 <b>液壓推鏟／拖鉤</b>');
  if(st.roboVent)out.push('排煙 <b>微型水霧排煙扇</b>')}
 if(!cls.noChassis&&code!=='41'&&code!=='指')out.push('通訊 <b class="mono">+'+Math.round((st.cmdBonus-1)*100)+'%</b>'+(st.repeater?' · 中繼':''));
 return out}

function garageHTML(){
 const code=garageCurCode(),cls=VEH_CLASSES[code];
 const u=garageCurUnit();
 const isTpl=GAR.mode==='tpl';
 const readOnly=!isTpl&&(!u||u.st!=='idle');
 if(!GAR.draft)garageLoadDraft();
 const ev=vehEval(code,GAR.draft);
 const st=ev.stats;
 const noGrid=!!cls.noGrid,noCh=!!cls.noChassis;

 // 0) 6 大車系分類分頁列
 const catBar='<div class="gcatbar">'+VEH_CATS.map(ct=>{
  const cnt=isTpl?garageCatCodes(ct.id).length:garageOwnedUnits(null,ct.id).length;
  return'<button class="gcattab'+(GAR.cat===ct.id?' on':'')+'" data-gcat="'+ct.id+'">'+ct.label+' <span class="mono">'+cnt+'</span></button>'}).join('')+'</div>';

 // 1) 頂部硬上限儀表（純模組車系改顯示模組狀態）
 let metrics='';
 if(!noCh){
  const wPct=Math.min(100,Math.round(ev.weight/Math.max(1,ev.maxWeight)*100));
  const pPct=Math.min(100,Math.round(ev.effPower/Math.max(.1,ev.maxPower)*100));
  const gPct=noGrid?0:Math.min(100,Math.round(ev.usedSlots/Math.max(1,ev.totalSlots)*100));
  metrics='<div class="gmet'+(noGrid?' two':'')+'">'+
   '<div class="gmcard'+(ev.overWeight?' over':'')+'">'+
    '<div class="gmh"><span>車體載重上限</span><b class="mono">'+ev.weight+' / '+ev.maxWeight+' kg'+(ev.overWeight?' · 超載':'')+'</b></div>'+
    '<div class="gmbar"><i style="width:'+wPct+'%;background:'+(ev.overWeight?'var(--red)':wPct>85?'var(--amb)':'var(--grn)')+'"></i></div>'+
   '</div>'+
   '<div class="gmcard'+(ev.overPower?' over':'')+'">'+
    '<div class="gmh"><span>電力負載'+(ev.pSave?' · 智慧配電 -15%':'')+(ev.genPower>0?' · 外掛 +'+ev.genPower.toFixed(1)+'kW':'')+'</span><b class="mono">'+ev.effPower.toFixed(1)+' / '+ev.maxPower.toFixed(1)+' kW'+(ev.overPower?' · 超載':'')+'</b></div>'+
    '<div class="gmbar"><i style="width:'+pPct+'%;background:'+(ev.overPower?'var(--red)':pPct>85?'var(--amb)':'var(--blu)')+'"></i></div>'+
   '</div>'+
   (noGrid?'':'<div class="gmcard'+(ev.unplaced.length||ev.overlaps.length||ev.outOfBounds.length?' over':'')+'">'+
    '<div class="gmh"><span>器材櫃空間（'+ev.gridW+'×'+ev.gridH+'）</span><b class="mono">'+ev.usedSlots+' / '+ev.totalSlots+' 格'+(ev.unplaced.length?' · 未放 '+ev.unplaced.length:'')+'</b></div>'+
    '<div class="gmbar"><i style="width:'+gPct+'%;background:'+(ev.unplaced.length?'var(--red)':gPct>85?'var(--amb)':'#7f66b8')+'"></i></div>'+
   '</div>')+
  '</div>'}

 // 1b) 俯視圖預覽卡（含 Lv.0 訓練車切換對照）＋戰力指標列
 const lvTag=cls.noLvVisual?'專用構型':GAR.prevLv0?'Lv.0 訓練車塗裝':'Lv.'+st.chassisLv;
 const subMeta=cls.noLvVisual?(code==='艇'?(st.boatJet?'噴流推進':'螺旋槳推進'):(st.cafs?'CAFS 泡沫砲':'2.5 吋渦輪瞄')):
  (st.strobe?'LED 爆閃燈':'傳統警燈')+(st.satcom?' · 衛星通訊':st.repeater?' · 中繼天線':'')+(st.ladH?' · '+st.ladH+'m':'');
 const lvToggle=cls.noLvVisual?'':'<button class="glv0'+(GAR.prevLv0?' on':'')+'" data-gact="prevlv0" title="切換檢視訓練中心 Lv.0 舊塗裝與目前改裝 Lv.'+st.chassisLv+' 外觀差異">'+(GAR.prevLv0?'返回 Lv.'+st.chassisLv:'對照 Lv.0')+'</button>';
 const prevBox='<div class="gprev"><canvas id="garPrev" width="236" height="72"></canvas><div class="gprev-m"><b>'+cls.short+' · '+lvTag+'</b><span class="sub">'+subMeta+'</span>'+lvToggle+'</div></div>';
 const perfStrip='<div class="gperf-wrap">'+prevBox+'<div class="gperf">'+garagePerfItems(code,cls,st).join('<span class="gsep">·</span>')+'</div></div>';

 // 2) 左欄：車種範本 / 現役單車清單（依當前分類頁籤過濾）
 const catCodes=garageCatCodes(GAR.cat);
 let leftH='<div class="gmode">'+
  '<button data-gmode="unit" class="'+(!isTpl?'on':'')+'">單車獨立改裝</button>'+
  '<button data-gmode="tpl" class="'+(isTpl?'on':'')+'">車種範本</button>'+
 '</div>';
 if(isTpl){
  leftH+='<div class="sub" style="margin:2px 0">選擇本分類車種範本編輯，可設為新購車自動套用，或批次改裝所有待命車。</div><div class="gulist">';
  for(const c of catCodes){
   const cl=VEH_CLASSES[c],bs=garageBatchStats(c,VEH_STORE.templates[c]||vehFactoryCfg(c,false));
   const autoOn=!!VEH_STORE.autoApply[c];
   leftH+='<div class="gtpl'+(code===c?' sel':'')+'" data-gcls="'+c+'">'+
    '<div class="row" style="padding:0"><b>'+cl.name+'</b><span class="mono sub">'+(cl.noGrid?'純升級':cl.gridW+'×'+cl.gridH)+'</span></div>'+
    '<div class="sub">局屬現役 '+bs.tot+' 輛 · 待命 '+bs.idleN+' 輛 · 新車套用 '+(autoOn?'<span style="color:var(--grn)">開</span>':'關')+'</div>'+
   '</div>'}
  leftH+='</div>';
  const autoCur=!!VEH_STORE.autoApply[code];
  leftH+='<div class="gauto"><button data-gauto="'+code+'" class="'+(autoCur?'on':'')+'">新購 '+cls.short+' 自動套用範本：'+(autoCur?'開啟':'關閉')+'</button></div>';
 }else{
  const catOwn=garageOwnedUnits(null,GAR.cat);
  if(GAR.filter!=='all'&&!catCodes.includes(GAR.filter))GAR.filter='all';
  leftH+='<div class="gfilt">'+
   [['all','全分類 '+catOwn.length]].concat(catCodes.map(c=>[c,c+' '+catOwn.filter(x=>x.code===c).length]))
   .map(([k,lb])=>'<button data-gfilt="'+k+'" class="'+(GAR.filter===k?'on':'')+'">'+lb+'</button>').join('')+
  '</div><div class="gulist">';
  const vis=catOwn.filter(x=>GAR.filter==='all'||x.code===GAR.filter);
  const bySt=new Map();
  for(const x of vis){const sn=stName(x);if(!bySt.has(sn))bySt.set(sn,[]);bySt.get(sn).push(x)}
  for(const [sn,list] of bySt){
   leftH+='<div class="gust">'+esc(sn)+'</div>';
   for(const x of list){
    const stInfo=ST[x.st]||['待命','#5dcaa5'];
    const sum=garageUnitSummary(x);
    leftH+='<button class="gurow'+(u&&u.id===x.id?' sel':'')+(x.st!=='idle'?' busy':'')+'" data-gunit="'+x.id+'">'+
     '<span class="gdot" style="background:'+stInfo[1]+'"></span>'+
     '<b class="mono">'+esc(x.cs)+'</b>'+
     '<span class="sub">'+x.code+(sum?' · '+sum:'')+'</span>'+
     '<span class="gustat" style="color:'+stInfo[1]+'">'+stInfo[0]+'</span>'+
    '</button>'}}
  if(!vis.length){
   leftH+='<div class="sub" style="padding:10px;line-height:1.5">此分類目前尚無局屬現役車輛（可於增購介面購買，或切至「車種範本」預先規劃配置）。</div>'}
  leftH+='</div>'}

 // 3) 中欄：車體本體升級（純升級車系則佔據主要工作區並以 2 欄呈現選項）
 let bodyH='<div class="gsec-h"><b>'+(noCh?'專用模組升級':noGrid?'車體與核心設備升級':'車體本體升級')+'</b><span class="sub">'+(noGrid?'本車種採純升級改裝，免排器材櫃網格':'固定於車體結構，不佔用器材櫃格位')+'</span></div>';
 if(!noCh){
  bodyH+='<div class="ggrp"><div class="ggrpl">底盤與發電機組（Lv.1–Lv.3 影響俯視圖外觀、載重與供電）</div><div class="gopts'+(noGrid?' g2':'')+'">';
  for(const lv of [1,2,3]){
   const ch=cls.chassis[lv],on=GAR.draft.body.chassis===lv;
   bodyH+='<button class="gopt'+(on?' on':'')+'" data-gbody="chassis:'+lv+'"'+(readOnly?' disabled':'')+'>'+
    '<div class="gopth"><b>'+ch.n+'</b><span class="mono">'+(ch.cost?'$'+ch.cost:'出廠')+'</span></div>'+
    '<div class="sub">載重 '+ch.maxW+' kg · 供電 '+ch.maxP.toFixed(1)+' kW'+(ch.pSave?' · 全車省電 15%':'')+(ch.spd>1?' · 車速 +'+Math.round((ch.spd-1)*100)+'%':'')+'</div>'+
   '</button>'}
  bodyH+='</div></div>'}
 for(const bk of cls.bodyKeys){
  const grp=VEH_BODY[bk];if(!grp)continue;
  bodyH+='<div class="ggrp"><div class="ggrpl">'+grp.label+'</div><div class="gopts'+(noGrid?' g2':'')+'">';
  for(const tk of grp.order){
   const t=grp.tiers[tk],on=GAR.draft.body[bk]===tk;
   const needPump=!!(t.reqPump&&cls.bodyKeys.includes('pump')&&GAR.draft.body.pump!==t.reqPump);
   const needFoam=!!(t.reqFoam&&cls.bodyKeys.includes('foam')&&GAR.draft.body.foam==='none');
   const specParts=[];
   if(t.w)specParts.push(t.w+' kg');
   if(t.p)specParts.push(t.p.toFixed(1)+' kW');
   if(needPump)specParts.push('需先裝配電腦穩壓幫浦');
   if(needFoam)specParts.push('需先加裝泡沫或 CAFS 系統');
   bodyH+='<button class="gopt'+(on?' on':'')+(needPump||needFoam?' req':'')+'" data-gbody="'+bk+':'+tk+'"'+(readOnly?' disabled':'')+'>'+
    '<div class="gopth"><b>'+t.n+'</b><span class="mono">'+(t.cost?'$'+t.cost:'出廠')+'</span></div>'+
    '<div class="sub">'+(specParts.length?specParts.join(' · ')+' — ':'')+t.desc+'</div>'+
   '</button>'}
  bodyH+='</div></div>'}
 if(noGrid){
  bodyH+='<div class="gtools" style="margin-top:4px"><button data-gact="factory"'+(readOnly?' disabled':'')+' title="恢復出廠標準配備">還原出廠配備</button></div>'}

 // 4) 右欄：2D 器材櫃網格配置 ＋ 器材升級清單（僅一般 16 車系顯示）
 let gridH='';
 if(!noGrid){
  const selIt=GAR.selSlot?GAR.draft.items.find(x=>x.slot===GAR.selSlot):null;
  const selDim=selIt?vehItemDim(selIt.slot,selIt.tier,selIt.rot):null;
  let prevCells=new Set(),prevOk=false;
  if(selIt&&GAR.hover&&!readOnly&&selDim&&selDim.w&&selDim.h){
   const cx=Math.max(0,Math.min(cls.gridW-selDim.w,GAR.hover.x));
   const cy=Math.max(0,Math.min(cls.gridH-selDim.h,GAR.hover.y));
   prevOk=vehCanPlace(code,GAR.draft.items,selIt.slot,selIt.tier,cx,cy,selIt.rot,selIt.slot);
   for(let dy=0;dy<selDim.h;dy++)for(let dx=0;dx<selDim.w;dx++)prevCells.add((cy+dy)+','+(cx+dx))}

  gridH='<div class="gsec-h"><b>器材櫃空間配置（2D Grid）</b><span class="sub">'+cls.short+' · '+cls.gridW+'×'+cls.gridH+' 格'+(readOnly?' · 出勤中唯讀':' · 點選器材 → 點空位移動，按 R 旋轉')+'</span></div>';
  gridH+='<div class="gtools">'+
   '<button data-gact="rot"'+(readOnly||!selIt?' disabled':'')+' title="旋轉 90°（快捷鍵 R）">旋轉 90° (R)</button>'+
   '<button data-gact="pack"'+(readOnly?' disabled':'')+' title="自動整理器材至網格">自動排櫃</button>'+
   '<button data-gact="unplace"'+(readOnly||!selIt||selIt.x<0?' disabled':'')+' title="暫時拿起此器材">暫時拿起</button>'+
   '<button data-gact="factory"'+(readOnly?' disabled':'')+' title="恢復出廠標準配備">還原出廠</button>'+
   '<span class="sp"></span>'+
   (selIt?'<span class="sub">已選：<b style="color:var(--amb)">'+VEH_ITEMS[selIt.slot].label+'</b>（'+selDim.w+'×'+selDim.h+'）</span>':'<span class="sub">點擊器材塊可移動或旋轉</span>')+
  '</div>';

  const cellPx=cls.gridW<=4?56:cls.gridW<=5?50:46;
  gridH+='<div class="gcab-wrap"><div class="gcab" style="--gw:'+cls.gridW+';--gh:'+cls.gridH+';--cp:'+cellPx+'px">';
  for(let y=0;y<cls.gridH;y++){
   for(let x=0;x<cls.gridW;x++){
    const pv=prevCells.has(y+','+x);
    gridH+='<button class="gcell'+(pv?(prevOk?' pv-ok':' pv-bad'):'')+'" style="grid-column:'+(x+1)+';grid-row:'+(y+1)+'" data-gcell="'+x+','+y+'"'+(readOnly?' disabled':'')+' aria-label="器材櫃格位 '+(x+1)+','+(y+1)+'"></button>'}}
  for(const it of GAR.draft.items){
   if(it.x<0||it.y<0)continue;
   const meta=VEH_ITEMS[it.slot],td=meta&&meta.tiers[it.tier];if(!td)continue;
   const d=vehItemDim(it.slot,it.tier,it.rot);
   const bad=ev.overlaps.includes(it.slot)||ev.outOfBounds.includes(it.slot);
   const isSel=GAR.selSlot===it.slot;
   gridH+='<button class="gblk'+(isSel?' sel':'')+(bad?' bad':'')+'" data-gslot="'+it.slot+'" style="grid-column:'+(it.x+1)+' / span '+d.w+';grid-row:'+(it.y+1)+' / span '+d.h+';--bc:'+meta.color+'" title="'+esc(td.n+'（'+d.w+'×'+d.h+'格｜'+td.w+'kg｜'+(td.pGen?'+'+td.pGen+'kW供電':td.p+'kW')+'）')+'">'+
    '<span class="gblkt">'+td.short+'</span>'+
    '<span class="gblkm mono">'+d.w+'×'+d.h+' · '+td.w+'kg'+(td.pGen?' · +'+td.pGen+'kW':td.p?' · '+td.p+'kW':'')+'</span>'+
   '</button>'}
  gridH+='</div></div>';

  const unpl=GAR.draft.items.filter(it=>it.x<0||it.y<0);
  if(unpl.length){
   gridH+='<div class="gunpl"><div class="gunplh">待放入器材櫃（空間不足或已拿起，點選後再點上方空位放置）：</div><div class="gunplb">';
   for(const it of unpl){
    const meta=VEH_ITEMS[it.slot],td=meta.tiers[it.tier],d=vehItemDim(it.slot,it.tier,it.rot);
    gridH+='<button class="gchip'+(GAR.selSlot===it.slot?' sel':'')+'" data-gslot="'+it.slot+'" style="border-color:'+meta.color+'"><b>'+td.short+'</b> <span class="mono">'+d.w+'×'+d.h+'</span></button>'}
   gridH+='</div></div>'}

  gridH+='<div class="gsec-h" style="margin-top:6px"><b>器材櫃裝備選配與升級</b><span class="sub">選配高階電動／輕量器材可省格減重，但需考量電力與載重</span></div>';
  gridH+='<div class="gitlist">';
  for(const sk of cls.itemKeys){
   const meta=VEH_ITEMS[sk];if(!meta)continue;
   const isReq=vehItemReq(code,sk);
   const curIt=GAR.draft.items.find(x=>x.slot===sk);
   const curTier=curIt?curIt.tier:'none';
   gridH+='<div class="gitrow"><div class="gitlbl"><i style="background:'+meta.color+'"></i><b>'+meta.label+'</b><span class="sub">'+(isReq?'必備':'可選配')+'</span></div><div class="gitbtns">';
   for(const tk of meta.order){
    if(tk==='none'&&isReq)continue;
    const t=meta.tiers[tk],on=curTier===tk;
    const spec=tk==='none'?'0格 · 0kg':(t.gw+'×'+t.gh+'格 · '+t.w+'kg · '+(t.pGen?'+'+t.pGen+'kW':t.p?t.p+'kW':'免電')+(t.cost?' · $'+t.cost:''));
    gridH+='<button class="gitb'+(on?' on':'')+'" data-gitem="'+sk+':'+tk+'"'+(readOnly?' disabled':'')+' title="'+esc(t.desc)+'"><b>'+t.n+'</b><span class="mono">'+spec+'</span></button>'}
   gridH+='</div></div>'}
  gridH+='</div>'}

 // 5) 底部防呆警示與操作列
 let footH='';
 if(ev.errors.length){
  footH+='<div class="gerr"><b>無法套用：</b> '+ev.errors.map(esc).join(' · ')+'</div>'}
 else if(GAR.notice){
  footH+='<div class="gnote">'+esc(GAR.notice)+'</div>'}
 if(isTpl){
  const bs=garageBatchStats(code,GAR.draft);
  const sameTpl=vehSameCfg(VEH_STORE.templates[code],GAR.draft);
  const canBatch=ev.valid&&bs.diffN>0&&S.money>=bs.totCost;
  footH+='<div class="gfoot">'+
   '<span class="sub">範本估值 <b class="mono">$'+ev.value+'</b> · 局屬待命 '+cls.short+' '+bs.idleN+'/'+bs.tot+' 輛（待變更 '+bs.diffN+' 輛）</span>'+
   '<span class="sp"></span>'+
   '<button data-gact="savetpl"'+(ev.valid&&!sameTpl?'':' disabled')+' class="gpri">儲存為 '+cls.short+' 範本</button>'+
   '<button data-gact="batch"'+(canBatch?'':' disabled')+' title="'+(bs.diffN===0?'所有待命同型車皆已符合此範本':S.money<bs.totCost?'經費不足（需 $'+bs.totCost+'）':'批次套用至所有待命同型車')+'">批次套用至待命車（'+bs.diffN+' 輛 · $'+bs.totCost+'）</button>'+
  '</div>';
 }else{
  const cost=u&&u.cfg?vehDiffCost(code,u.cfg,GAR.draft):0;
  const sameU=u&&u.cfg?vehSameCfg(u.cfg,GAR.draft):true;
  const canApply=!readOnly&&ev.valid&&!sameU&&S.money>=cost;
  footH+='<div class="gfoot">'+
   '<span class="sub">'+(u?(readOnly?'<b style="color:var(--amb)">'+esc(u.cs)+' 目前非待命狀態，須返隊待命後方可進廠改裝</b>':'改裝對象：<b class="mono">'+esc(u.cs)+'</b>（'+esc(stName(u))+'） · 淨費用 <b class="mono">$'+cost+'</b>'):'此分類尚無現役車輛可改裝')+'</span>'+
   '<span class="sp"></span>'+
   '<button data-gact="loadtpl"'+(readOnly?' disabled':'')+'>載入車種範本</button>'+
   '<button data-gact="unit2tpl"'+(ev.valid?'':' disabled')+'>存為車種範本</button>'+
   '<button data-gact="applyunit" class="gpri"'+(canApply?'':' disabled')+'>'+(sameU?'已為目前配置':S.money<cost?'經費不足（需 $'+cost+'）':'確認改裝此車（-$'+cost+'）')+'</button>'+
  '</div>'}

 return'<div class="gbox">'+
  '<div class="ghd"><div><span class="hd" style="margin:0">局本部 · 全車系客製化改裝中心</span><div class="sub">全 19 車系改裝與車種範本 · 2D 器材櫃網格 · 載重／電力硬上限 · Lv.0–Lv.3 俯視圖即時預覽</div></div>'+
   '<div class="ghdr"><span class="gmoney">局庫經費 <b class="mono">$'+S.money+'</b></span><button data-gclose="1">關閉</button></div></div>'+
  catBar+metrics+perfStrip+
  '<div class="gbody'+(noGrid?' nogrid':'')+'">'+
   '<aside class="gleft">'+leftH+'</aside>'+
   '<section class="gmid">'+bodyH+'</section>'+
   (noGrid?'':'<section class="gright">'+gridH+'</section>')+
  '</div>'+
  footH+
 '</div>'}

function garageDrawPreview(){
 const cv=document.getElementById('garPrev');
 if(!cv||!GAR.draft||typeof tacVeh!=='function')return;
 const ctx=cv.getContext('2d');if(!ctx)return;
 const code=garageCurCode(),cls=VEH_CLASSES[code],ev=vehEval(code,GAR.draft);
 const W=cv.width,H=cv.height;
 ctx.clearRect(0,0,W,H);
 ctx.fillStyle='#101419';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=1;
 for(let x=16;x<W;x+=16){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
 for(let y=12;y<H;y+=12){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 const fakeU={id:1,code,trainee:(!cls.noLvVisual&&GAR.prevLv0)?1:0,cfg:GAR.draft,vstats:ev?ev.stats:null,cafs:ev&&ev.stats.cafs?1:0,foamSys:ev&&ev.stats.foamSys?1:0};
 const scale=code==='履'?26:code==='91'||code==='41'||code==='43'||code==='警'?17:code==='16'||code==='艇'?16.5:13.5;
 const [vL,vW]=typeof tacVehDim==='function'?tacVehDim(code,scale,26,fakeU):[120,38];
 ctx.save();
 ctx.translate(W/2,H/2);
 tacVeh(ctx,fakeU,S.t||0,Math.min(W-24,vL),Math.min(H-14,vW),0.2);
 ctx.restore()}

function garageRender(){
 const el=document.getElementById('garage');if(!el)return;
 el.classList.toggle('open',garageOn);
 if(garageOn){el.innerHTML=garageHTML();garageDrawPreview()}}

(function(){
 const el=document.getElementById('garage');if(!el)return;
 el.addEventListener('pointerover',e=>{
  if(!garageOn||!GAR.selSlot)return;
  const c=e.target.closest('[data-gcell]');
  if(!c)return;
  const [x,y]=c.dataset.gcell.split(',').map(Number);
  if(!GAR.hover||GAR.hover.x!==x||GAR.hover.y!==y){GAR.hover={x,y};garageRender()}});
 el.addEventListener('pointerleave',()=>{
  if(GAR.hover){GAR.hover=null;if(garageOn)garageRender()}});
 el.addEventListener('click',e=>{
  if(e.target===el){garageClose();return}
  const b=e.target.closest('[data-gclose],[data-gcat],[data-gmode],[data-gcls],[data-gunit],[data-gfilt],[data-gauto],[data-gbody],[data-gitem],[data-gcell],[data-gslot],[data-gact]');
  if(!b)return;
  const D=b.dataset;
  if(D.gclose){garageClose();return}
  if(D.gcat){
   GAR.cat=D.gcat;GAR.filter='all';GAR.notice='';GAR.prevLv0=false;
   const cc=garageCatCodes(GAR.cat);
   if(GAR.mode==='tpl'){
    if(!cc.includes(GAR.cls)&&cc.length)GAR.cls=cc[0];
   }else{
    const own=garageOwnedUnits(null,GAR.cat);
    if(own.length){GAR.unitId=own[0].id;GAR.cls=own[0].code}
    else{GAR.unitId=null;if(cc.length)GAR.cls=cc[0]}}
   garageLoadDraft();garageRender();return}
  if(D.gmode){GAR.mode=D.gmode;GAR.notice='';GAR.prevLv0=false;
   if(GAR.mode==='unit'){
    const ownCat=garageOwnedUnits(null,GAR.cat);
    if(!garageCurUnit()||garageCatOf(garageCurUnit().code)!==GAR.cat){
     const pickU=ownCat[0]||garageOwnedUnits()[0];
     if(pickU){GAR.unitId=pickU.id;GAR.cls=pickU.code;GAR.cat=garageCatOf(pickU.code)}}}
   garageLoadDraft();garageRender();return}
  if(D.gcls){GAR.cls=D.gcls;GAR.cat=garageCatOf(D.gcls);GAR.notice='';garageLoadDraft();garageRender();return}
  if(D.gunit){GAR.unitId=+D.gunit;GAR.mode='unit';GAR.notice='';garageLoadDraft();garageRender();return}
  if(D.gfilt){GAR.filter=D.gfilt;garageRender();return}
  if(D.gauto){const c=D.gauto;VEH_STORE.autoApply[c]=!VEH_STORE.autoApply[c];vehSaveStore();garageRender();return}
  const code=garageCurCode(),u=garageCurUnit(),cls=VEH_CLASSES[code];
  const readOnly=GAR.mode==='unit'&&(!u||u.st!=='idle');
  if(D.gbody&&!readOnly){
   const [fld,val]=D.gbody.split(':');
   GAR.draft.body[fld]=fld==='chassis'?+val:val;
   const td=VEH_BODY[fld]&&VEH_BODY[fld].tiers[val];
   if(td&&td.reqPump&&cls.bodyKeys.includes('pump')&&GAR.draft.body.pump!==td.reqPump){
    GAR.notice='提示：'+td.n+' 須搭配「電腦穩壓幫浦」，請同步切換幫浦規格方可套用'}
   else if(td&&td.reqFoam&&cls.bodyKeys.includes('foam')&&GAR.draft.body.foam==='none'){
    GAR.notice='提示：'+td.n+' 須先加裝「車載泡沫系統」或「CAFS 泡沫系統」方可套用'}
   else GAR.notice='';
   GAR.prevLv0=false;garageRender();return}
  if(D.gitem&&!readOnly){
   const [sk,tk]=D.gitem.split(':');
   garageSetItemTier(sk,tk);garageRender();return}
  if(D.gslot){
   GAR.selSlot=(GAR.selSlot===D.gslot?null:D.gslot);GAR.hover=null;garageRender();return}
  if(D.gcell&&!readOnly){
   const [x,y]=D.gcell.split(',').map(Number);
   if(GAR.selSlot){garagePlaceAt(x,y);GAR.hover=null;garageRender()}
   return}
  if(D.gact){
   const act=D.gact;
   if(act==='prevlv0'){GAR.prevLv0=!GAR.prevLv0;garageRender();return}
   if(act==='rot'&&!readOnly){garageRotateSel();return}
   if(act==='pack'&&!readOnly){
    const ok=vehAutoPack(code,GAR.draft);
    GAR.notice=ok?'已完成器材櫃自動最佳化排櫃！':'器材櫃總格數仍不足以容納全部已選器材，請升級縮體積器材或移出部分選配';
    garageRender();return}
   if(act==='unplace'&&!readOnly&&GAR.selSlot){
    const it=GAR.draft.items.find(x=>x.slot===GAR.selSlot);
    if(it){it.x=-1;it.y=-1;GAR.notice='已暫時拿起 '+VEH_ITEMS[it.slot].label+'，請點選空位放置'}
    garageRender();return}
   if(act==='factory'&&!readOnly){
    GAR.draft=vehFactoryCfg(code,false);GAR.selSlot=null;GAR.prevLv0=false;GAR.notice='已還原 '+cls.short+' 出廠標準配備';garageRender();return}
   if(act==='loadtpl'&&!readOnly){
    GAR.draft=vehGetTemplate(code);GAR.selSlot=null;GAR.notice='已載入 '+cls.short+' 車種範本至草稿（尚未扣款）';garageRender();return}
   if(act==='savetpl'||act==='unit2tpl'){
    if(vehSetTemplate(code,GAR.draft)){
     GAR.notice='已將目前配置儲存為 '+cls.short+' 標準範本！';msg='已更新 '+cls.short+' 改裝範本'}
    garageRender();return}
   if(act==='batch'){
    const ev=vehEval(code,GAR.draft);if(!ev||!ev.valid)return;
    const bs=garageBatchStats(code,GAR.draft);
    if(bs.diffN>0&&S.money>=bs.totCost){
     S.money-=bs.totCost;
     vehSetTemplate(code,GAR.draft);
     let n=0;
     for(const x of garageOwnedUnits(code)){
      if(x.st!=='idle')continue;
      if(!x.cfg)vehInitUnit(x,false,!!x.cafs);
      if(!vehSameCfg(x.cfg,GAR.draft)){vehApplyToUnit(x,GAR.draft);n++}}
     GAR.notice='已完成批次改裝：'+n+' 輛待命 '+cls.short+' 套用新配置（共支出 $'+bs.totCost+'）';
     msg=GAR.notice;dirty();ui()}
    garageRender();return}
   if(act==='applyunit'&&!readOnly&&u){
    const ev=vehEval(code,GAR.draft);if(!ev||!ev.valid)return;
    const cost=vehDiffCost(code,u.cfg,GAR.draft);
    if(S.money>=cost){
     S.money-=cost;
     vehApplyToUnit(u,GAR.draft);
     GAR.draft=vehCloneCfg(u.cfg);
     GAR.notice='已完工！'+u.cs+' 改裝完成（扣除 $'+cost+'），新裝備已投入待命。';
     msg=u.cs+' 改裝完成（-$'+cost+'）';dirty();ui()}
    garageRender();return}}})})();
