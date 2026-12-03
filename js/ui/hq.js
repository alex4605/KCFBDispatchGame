// 局本部各局處選單（點擊地圖上局本部或頂部「局本部」按鈕於右欄開啟，取代原本採購視窗）
'use strict';
const HQ_ID=-9;
let hqTab='cc';

const HQ_TABS=[
 ['cc','救災救護指揮中心','指揮中心'],
 ['civil','民力運用科','民力運用'],
 ['ems','緊急救護科','緊急救護'],
 ['rescue','災害搶救科','災害搶救'],
 ['mgmt','災害管理科','災害管理']
];

// 各分隊可採購之「救護車輛」與「救災車輛」清單（取代原 SHOP_REG / SHOP_USAR / SHOP_AP）
const HQ_EMS_REG=[['救護車輛',['91']]];
const HQ_EMS_USAR=[['特搜醫療',['99']]];
const HQ_EMS_AP=[['救護車輛',['95','91']]];

const HQ_RESC_REG=[['滅火',['11','16','57','61','21','31']],['救助',['71','43','艇','履']],['指揮與特種',['41','75','51','機','警']]];
const HQ_RESC_USAR=[['滅火',['11','16']],['救助',['搜','71','43','履']],['指揮與特種',['41','75']]];
const HQ_RESC_AP=[['滅火',['機']],['救助',['71']]];

const shopOK=i=>!!SPOT[i];
function hqVehGroups(i,kind){
 const n=SPOT[i]&&SPOT[i].n;
 if(kind==='ems')return n==='機場'?HQ_EMS_AP:/^特/.test(n)?HQ_EMS_USAR:HQ_EMS_REG;
 return n==='機場'?HQ_RESC_AP:/^特/.test(n)?HQ_RESC_USAR:HQ_RESC_REG}
function shopList(i){return hqVehGroups(i,'rescue').concat(hqVehGroups(i,'ems'))}

// 裝備採購目錄：民力運用科（義消／義消+）、緊急救護科（救護人員）、災害搶救科（警消／USAR）
const HQ_PPE_FIRE=[
 {k:'helmet',n:'歐規頭盔',c:1800,desc:'EN 443 全罩防火頭盔，提升頭部耐衝擊與高溫輻射防護'},
 {k:'turnout',n:'歐規消防衣',c:3200,desc:'EN 469 多層阻燃消防衣褲，強化耐熱隔熱與防潑水保護'},
 {k:'boots',n:'歐規消防鞋',c:1500,desc:'EN 15090 防穿刺耐高溫消防靴，降低火場行進疲勞'},
 {k:'ldv',n:'個人肺力閥',c:2400,opt:1,desc:'個人專屬正壓式肺力閥，提升面罩密合與供氣衛生'}
];
const HQ_PPE_EMS=[
 {k:'cap',n:'救護便帽',c:800,desc:'透氣高反光勤務救護便帽，強化夜間與路邊處置辨識度'},
 {k:'vest',n:'救護背心',c:1600,desc:'多口袋反光救護勤務背心，隨身攜帶檢傷與止血耗材'},
 {k:'pants',n:'工作褲',c:1200,desc:'防潑水耐磨多袋勤務工作褲，提升跪姿處置與搬運機動性'},
 {k:'shoes',n:'救護鞋',c:1400,desc:'防滑防血體液滲透勤務救護鞋，減輕長時間救護勤務疲勞'}
];
const HQ_GEAR_DEF={
 vol:{title:'義消（一般）個人裝備',sub:'配發予各轄區一般義消人員',mul:1,items:HQ_PPE_FIRE},
 volp:{title:'義消+（進階搶救）個人裝備',sub:'配發予可入室協勤之義消+ 人員',mul:1.15,items:HQ_PPE_FIRE},
 ems:{title:'救護人員個人裝備',sub:'配發予各分隊救護勤務與 EMT 人員',mul:1,items:HQ_PPE_EMS},
 ff:{title:'警消個人裝備',sub:'配發予各一般分隊正式消防人員',mul:1.2,items:HQ_PPE_FIRE},
 usar:{title:'USAR 特搜個人裝備',sub:'配發予第一、第二特種搜救分隊人員',mul:1.35,items:HQ_PPE_FIRE}
};

function hqGearStore(){
 if(!S.gear)S.gear={vol:{},volp:{},ems:{},ff:{},usar:{}};
 return S.gear}

function hqGearPrice(grpKey,item){
 const g=HQ_GEAR_DEF[grpKey];
 return Math.round(item.c*(g?g.mul:1)/100)*100}

function hqBuyGear(grpKey,itemKey){
 const def=HQ_GEAR_DEF[grpKey];if(!def)return false;
 const it=def.items.find(x=>x.k===itemKey);if(!it)return false;
 const store=hqGearStore();
 const bag=store[grpKey]||(store[grpKey]={});
 if(bag[itemKey]){msg=def.title+'之「'+it.n+'」已完成採購配發';return false}
 const cost=hqGearPrice(grpKey,it);
 if(S.money<cost){msg='經費不足（需 $'+cost+'）';return false}
 S.money-=cost;
 bag[itemKey]=1;
 msg='已為'+def.title.replace(/個人裝備$/,'')+'採購配發「'+it.n+'」（-$'+cost+'）';
 return true}

// 取得局本部（成功分隊）座標並選取開啟右欄局處選單
function hqFocus(tab){
 if(tab)hqTab=tab;
 sel=HQ_ID;selU=null;
 const hq=SPOT.find(s=>s.n==='成功');
 if(hq&&hq.p){
  const p=hq.cells&&hq.cells[1]?hq.cells[1]:hq.p;
  center({x:p[0],y:p[1]})}
 dirty();ui()}

function hqEnsureSt(){
 if(!shopOK(shopSt)||shopSt>=S.nst)shopSt=SPOT.findIndex((s,i)=>i<S.nst&&shopOK(i));
 if(shopSt<0)shopSt=0;
 return shopSt}

function hqStationSelectHTML(showEms){
 const si=hqEnsureSt();
 let h='<select id="selSt" style="margin:6px 0;width:100%">';
 for(let i=0;i<S.nst;i++){
  if(!shopOK(i))continue;
  const us=S.ix&&S.ix.bySt[i]||[];
  const emsN=us.filter(u=>u.code==='91'||u.code==='95'||u.code==='99').length;
  h+='<option value="'+i+'"'+(i===si?' selected':'')+'>'+(ST_FULL[SPOT[i].n]||SPOT[i].n+'分隊')+
   (showEms?'（救護車 '+emsN+' 輛 · EMT-P '+S.tp[i]+' 人）':'（'+us.length+' 輛 · EMT-P '+S.tp[i]+' 人）')+'</option>'}
 return h+'</select>'}

function hqGearGridHTML(grpKey){
 const def=HQ_GEAR_DEF[grpKey];
 const bag=hqGearStore()[grpKey]||{};
 const got=def.items.filter(it=>bag[it.k]).length;
 let h='<div class="shopg">'+def.title+' <span class="sub">（已配發 '+got+'/'+def.items.length+' · '+def.sub+'）</span></div><div class="buy hqbuy">';
 for(const it of def.items){
  const owned=!!bag[it.k];
  const cost=hqGearPrice(grpKey,it);
  h+='<button data-hqgear="'+grpKey+':'+it.k+'" class="'+(owned?'on':'')+'"'+(owned||S.money<cost?' disabled':'')+' title="'+esc(it.desc)+'">'+
   '<b>'+(it.opt?'(可選) ':'')+it.n+'</b> <span class="sub">'+(owned?'✓ 已配發':'$'+cost)+'</span><br>'+
   '<span class="sub">'+esc(it.desc)+'</span></button>'}
 return h+'</div>'}

function hqVehGridHTML(kind){
 const si=hqEnsureSt();
 const st=SPOT[si],nm=ST_FULL[st.n]||st.n+'分隊',us=S.ix.bySt[si]||[],cnt=c=>us.filter(u=>u.code===c).length;
 let h='<div class="sub" style="margin-bottom:4px">'+nm+'現有：'+(us.length?us.map(u=>u.cs).join('、'):'無')+'</div>';
 for(const [gn,cs] of hqVehGroups(si,kind)){
  h+='<div class="shopg">'+gn+'</div><div class="buy hqbuy">';
  for(const c of cs){
   const d=CODE[c];
   const tplExtra=(typeof vehSupports==='function'&&vehSupports(c)&&VEH_STORE.autoApply[c])?vehDiffCost(c,vehFactoryCfg(c,false),vehGetTemplate(c)):0;
   const totP=d.c+tplExtra;
   h+='<button data-buy="'+c+'"'+(S.money<totP?' disabled title="經費不足"':'')+'>'+
    '<span class="mono">'+unitCsNext(si,c)+'</span> <span class="sub">'+(cnt(c)?'現有 '+cnt(c):'新車種')+'</span><br>'+
    '<span class="sub">'+d.n+(d.cap?' '+d.cap+'L':'')+' · $'+totP+(tplExtra?'（含範本）':'')+'</span></button>'}
  h+='</div>'}
 return h}

// ① 救災救護指揮中心（含室內俯視圖＋派遣員／護理師聘用）
function hqCCHTML(){
 const cc=S.cc||(S.cc={disp:1,nurse:0,dispOn:1,nurseOn:1,t:0});
 const extraDisp=Math.max(0,cc.disp-1);
 const upkeep=extraDisp*400+cc.nurse*350;
 let h='<div class="ccwrap"><canvas id="ccView" width="340" height="224"></canvas></div>';
 h+='<div class="sub" style="margin:6px 0 4px">開局固定編制 <b>1 名派遣員</b>（免維護費），你坐鎮中央<b>主管席</b>。每增聘一名派遣員或分流護理師，指揮中心俯視圖會即時入座一名值勤人員。</div>';
 h+='<div class="shopg">指揮中心人力配置 <span class="sub">（每日增聘維護費 $'+upkeep+'）</span></div><div class="buy hqbuy">';
 h+='<button data-cc="disp"'+(cc.disp>=4||S.money<5000?' disabled':'')+'><b>增聘派遣員</b> <span class="sub">在席 '+cc.disp+'/4</span><br><span class="sub">自動依編組派遣與補派 · $5000（維護 $400/日）</span></button>';
 h+='<button data-cc="nurse"'+(cc.nurse>=2||S.money<4500?' disabled':'')+'><b>增聘分流護理師</b> <span class="sub">在席 '+cc.nurse+'/2</span><br><span class="sub">自動 DA-CPR、推播急救先鋒、救護加速 · $4500（維護 $350/日）</span></button>';
 h+='<button data-cctog="disp" class="'+(cc.dispOn?'on':'')+'"><b>自動派遣</b><br><span class="sub">'+(cc.dispOn?'開啟中（點擊暫停）':'已暫停（點擊開啟）')+'</span></button>';
 if(cc.nurse>0)h+='<button data-cctog="nurse" class="'+(cc.nurseOn?'on':'')+'"><b>護理師分流</b><br><span class="sub">'+(cc.nurseOn?'開啟中（點擊暫停）':'已暫停（點擊開啟）')+'</span></button>';
 h+='</div>';
 return h}

// ② 民力運用科（義消／義消+ 個人裝備採購）
function hqCivilHTML(){
 return '<div class="sub" style="margin-bottom:4px">負責全市義消與進階搶救義消（義消+）個人防護裝備採購與整備。</div>'+
  hqGearGridHTML('vol')+hqGearGridHTML('volp')}

// ③ 緊急救護科（救護車 91/95/99、各分隊 EMT-P 招募、救護人員裝備）
function hqEmsHTML(){
 const si=hqEnsureSt();
 let tpTot=0;for(let i=0;i<S.nst;i++)tpTot+=S.tp[i];
 let h='<div class="sub" style="margin-bottom:4px">管理救護車輛（91／95／99）增購、各分隊高級救護技術員（EMT-P，全市共 '+tpTot+' 人）招募與救護個人裝備。</div>';
 h+='<div class="shopg">選擇配屬分隊</div>'+hqStationSelectHTML(true);
 h+=hqVehGridHTML('ems');
 h+='<div class="shopg">高級救護技術員（EMT-P）招募</div><div class="buy hqbuy">';
 h+='<button data-hire="1"'+(S.money<2500?' disabled':'')+'><b>招募 EMT-P</b> <span class="sub">本分隊現有 '+S.tp[si]+' 人</span><br><span class="sub">提升 ALS 出勤量能與救護處置能力 · $2500</span></button>';
 h+='</div>';
 h+=hqGearGridHTML('ems');
 return h}

// ④ 災害搶救科（其他救災車輛、警消與 USAR 個人裝備）
function hqRescueHTML(){
 let h='<div class="row" style="padding:0 0 4px"><span class="sub">管理滅火、救助與特種車輛採購，以及警消／USAR 個人防護裝備。</span><button data-garage="tpl:11" style="flex:none;padding:3px 8px;font-size:11px">車輛改裝中心</button></div>';
 h+='<div class="shopg">選擇配屬分隊</div>'+hqStationSelectHTML(false);
 h+=hqVehGridHTML('rescue');
 h+=hqGearGridHTML('ff')+hqGearGridHTML('usar');
 return h}

// ⑤ 災害管理科（成立新分隊）
function hqMgmtHTML(){
 let h='<div class="sub" style="margin-bottom:6px">規劃全市分隊布點與新設分隊成立作業（目前已成立 <b>'+S.nst+'</b> / '+SPOT.length+' 個分隊）。</div>';
 if(S.nst<SPOT.length){
  const n2=SPOT[S.nst].n,rur=SABS[n2]||SABSN[n2];
  h+='<div class="shopg">成立新分隊</div>';
  h+='<button data-newst="1" class="hqnewst"'+(S.money<12000?' disabled':'')+'>'+
   '<b>成立 '+n2+'分隊</b> <span class="mono" style="color:var(--amb)">$12000</span><br>'+
   '<span class="sub">附編幫浦車 3 輛（首輛為 CAFS）、救護車 1 輛、指揮車 1 輛'+(rur?'、越野警備車 1 輛（鄉間分隊）':'')+'；成立後自動重編大隊轄區</span></button>'}
 else{
  h+='<div class="note" style="color:var(--grn);border-color:rgba(93,202,165,.35);background:rgba(93,202,165,.08)">全市規劃之 '+SPOT.length+' 個分隊皆已成立完畢！</div>'}
 h+='<div class="shopg">規劃成立分隊進度</div><div class="hqstlist">';
 for(let i=14;i<SPOT.length;i++){
  const nm=SPOT[i].n,open=i<S.nst,next=i===S.nst;
  h+='<span class="hqst'+(open?' on':next?' next':'')+'">'+nm+'分隊 <i>'+(open?'已成立':next?'下一順位':'待設立')+'</i></span>'}
 h+='</div>';
 return h}

function hqHTML(){
 const cur=HQ_TABS.find(t=>t[0]===hqTab)||HQ_TABS[0];
 let body='';
 if(hqTab==='cc')body=hqCCHTML();
 else if(hqTab==='civil')body=hqCivilHTML();
 else if(hqTab==='ems')body=hqEmsHTML();
 else if(hqTab==='rescue')body=hqRescueHTML();
 else body=hqMgmtHTML();
 return '<div class="dtop"><div class="row" style="padding:0"><span style="font-size:15px;font-weight:600">🏛️ 高雄市政府消防局 · 局本部</span>'+
  '<span class="mono" style="color:var(--amb)">經費 $'+S.money+'</span></div>'+
  '<div class="sub" style="margin-top:2px">'+cur[1]+' · 點選下方各局處切換業務</div>'+
  '<div class="hqtabs">'+HQ_TABS.map(([k,full,short])=>'<button class="hqtab'+(hqTab===k?' on':'')+'" data-hqtab="'+k+'" title="'+full+'">'+short+'</button>').join('')+'</div></div>'+
  body}
