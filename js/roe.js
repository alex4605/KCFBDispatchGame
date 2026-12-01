// 作戰規則（ROE）獨立頁面：全域預設政策＋單案即時微調（41 自動開站、幕僚分配順序、進門策略、遇門鎖策略、高溫門把自動門控）
'use strict';
const ROE_KEY='kcfb.roe';
const ROE_STAFF_META={
 safety:{n:'安全官',sub:'入口人員管制板、自動編組 RIT、閃燃前兆示警'},
 stage:{n:'待命集結區',sub:'新到小組集中報到整裝，加快派用節奏'},
 water:{n:'水源組長',sub:'自動佔水、送水口加壓、鄰棟周界防護'},
 search:{n:'搜救組長',sub:'自動調度閒置救助組與雲梯執行搜救'},
 ems:{n:'救護組長',sub:'自動增派救護車、開設檢傷站與醫療站'}
};
const ROE_DEF={
 autoIcp:true,
 staffOrder:['safety','stage','water','search','ems'],
 staffEn:{safety:true,stage:true,water:true,search:true,ems:true},
 entryMode:'force',   // 'force' 破壞進入 | 'dctrl' 門控進入
 doorPass:'close',    // 'close' 隨手關門（無水線卡門時） | 'open' 保持打開
 doorLock:'lock',     // 'knock' 敲門呼叫 | 'lock' 破壞門鎖 | 'panel' 破壞門板 | 'hold' 待機回報
 hotAutoDctrl:true    // 門把發燙／門後高溫自動改採門控入室
};
function roeClone(src){
 const o=Object.assign({},ROE_DEF,src||{});
 const valid=Object.keys(ROE_STAFF_META);
 const ord=Array.isArray(o.staffOrder)?o.staffOrder.filter(k=>valid.includes(k)):[];
 for(const k of valid)if(!ord.includes(k))ord.push(k);
 o.staffOrder=ord;
 o.staffEn=Object.assign({},ROE_DEF.staffEn,o.staffEn||{});
 o.autoIcp=!!o.autoIcp;
 o.hotAutoDctrl=o.hotAutoDctrl!==false;
 if(!['force','dctrl'].includes(o.entryMode))o.entryMode='force';
 if(!['close','open'].includes(o.doorPass))o.doorPass='close';
 if(!['knock','lock','panel','hold'].includes(o.doorLock))o.doorLock='lock';
 return o}
let ROE_GLOBAL=(()=>{try{const raw=localStorage.getItem(ROE_KEY);return roeClone(raw?JSON.parse(raw):null)}catch(e){return roeClone(null)}})();
function saveRoe(){try{localStorage.setItem(ROE_KEY,JSON.stringify(ROE_GLOBAL))}catch(e){}}
function tacRoe(B){
 if(!B)return ROE_GLOBAL;
 if(!B.roeCfg){B.roeCfg=roeClone(ROE_GLOBAL);if(B.roe)B.roeCfg.entryMode=B.roe;else B.roe=B.roeCfg.entryMode}
 return B.roeCfg}
let roeOn=false,roeScope='global';
function roeCurInc(){return TAC.open?S.inc.find(i=>i.id===TAC.id):null}
function roeOpen(scope){
 const inc=roeCurInc();
 roeScope=scope||(inc&&inc.tac?'inc':'global');
 if(roeScope==='inc'&&!(inc&&inc.tac))roeScope='global';
 roeOn=true;roeRender()}
function roeClose(){roeOn=false;const el=document.getElementById('roe');if(el)el.classList.remove('open')}
function roeTargetCfg(){
 const inc=roeCurInc();
 if(roeScope==='inc'&&inc&&inc.tac)return{cfg:tacRoe(inc.tac),inc,B:inc.tac,isInc:true};
 return{cfg:ROE_GLOBAL,inc:null,B:null,isInc:false}}
function roeHTML(){
 const inc=roeCurInc(),hasInc=!!(inc&&inc.tac);
 if(roeScope==='inc'&&!hasInc)roeScope='global';
 const {cfg,B,isInc}=roeTargetCfg();
 const seg=(field,opts)=>opts.map(([v,lb,desc])=>'<button class="roeb'+(cfg[field]===v?' on':'')+'" data-roeset="'+field+':'+v+'" title="'+esc(desc||'')+'"><b>'+lb+'</b>'+(desc?'<span>'+esc(desc)+'</span>':'')+'</button>').join('');
 const staffRows=cfg.staffOrder.map((k,i)=>{
  const m=ROE_STAFF_META[k],on=cfg.staffEn[k]!==false;
  return'<div class="roesr'+(on?'':' off')+'">'+
   '<span class="roenum mono">'+(i+1)+'</span>'+
   '<button class="roechk'+(on?' on':'')+'" data-roestaff="'+k+'" title="切換是否納入自動指派">'+(on?'啟用':'略過')+'</button>'+
   '<div class="roesn"><b>'+m.n+'</b><span class="sub">'+m.sub+'</span></div>'+
   '<div class="roemv">'+
    '<button data-roemove="'+k+':-1"'+(i===0?' disabled':'')+' title="提高優先順序">↑</button>'+
    '<button data-roemove="'+k+':1"'+(i===cfg.staffOrder.length-1?' disabled':'')+' title="降低優先順序">↓</button>'+
   '</div></div>'}).join('');
 const scopeBar=hasInc?
  '<div class="roescope">'+
   '<button data-roescope="inc" class="'+(isInc?'on':'')+'">本案即時微調（'+esc(inc.nm||KIND[inc.k].n)+'）</button>'+
   '<button data-roescope="global" class="'+(!isInc?'on':'')+'">全域預設政策</button>'+
   '<span class="sp"></span>'+
   (isInc?'<button data-roeact="toGlobal" title="將本案設定存為後續所有案件的全域預設">存為全域預設</button><button data-roeact="fromGlobal" title="以全域預設覆蓋本案設定">還原全域預設</button>':
    '<button data-roeact="applyInc" title="立即將全域預設套用到目前進行中的案件">套用到本案</button>')+
  '</div>':
  '<div class="roescope"><span class="sub">全域預設政策：套用於所有新進入之戰術指揮案件；進入戰術畫面後亦可即時單案微調。</span><span class="sp"></span><button data-roeact="resetDef">恢復出廠預設</button></div>';
 return'<div class="roebox">'+
  '<div class="roehd"><div><span class="hd" style="margin:0">作戰規則（ROE）設定中心</span><div class="sub">'+(isInc?'目前編輯：單案即時政策（立即生效於本場戰術單位）':'目前編輯：全域預設政策（自動保存於本機）')+'</div></div><button data-roeclose="1">關閉</button></div>'+
  scopeBar+
  '<div class="roegrid">'+
   '<section class="roesec">'+
    '<div class="roet">指揮站與幕僚自動編組</div>'+
    '<div class="roerow"><div><b>41／大隊行動指揮車到場自動開設指揮站</b><div class="sub">指揮車（41）或行動指揮車（指）到場停妥後立即開設現場指揮站（ICP）</div></div>'+
     '<button class="roetog'+(cfg.autoIcp?' on':'')+'" data-roetog="autoIcp">'+(cfg.autoIcp?'已開啟':'已關閉')+'</button></div>'+
    '<div class="sub" style="margin:8px 0 5px">指揮站開設後，依下列順序自動分配可用幕僚（41 提供 2 名、行動指揮車提供 4 名）：</div>'+
    '<div class="roeslist">'+staffRows+'</div>'+
   '</section>'+
   '<section class="roesec">'+
    '<div class="roet">門控、進門與破門策略</div>'+
    '<div class="roef"><label>進門後門扇處置（通過室內門後）</label><div class="roeseg two">'+
     seg('doorPass',[
      ['close','隨手關門','無水線卡門時自動關回，維持火煙侷限；帶水線則以水線卡門微開'],
      ['open','保持打開','通過後不關門，加快撤退與後勤通行但會擴大煙流路徑']
     ])+'</div></div>'+
    '<div class="roef"><label>遇門鎖處置策略（室內上鎖房門）</label><div class="roeseg four">'+
     seg('doorLock',[
      ['knock','敲門呼叫','先敲門呼喊；若屋內有清醒民眾將由內解鎖，無人應門則待機回報'],
      ['lock','破壞門鎖','使用撬棒／破壞器材破壞鎖舌開門（標準速度與門扇完整度）'],
      ['panel','破壞門板','快速破開門板搶入（木門較快，但門扇全毀無法再關、爆燃風險較高）'],
      ['hold','待機回報','停止前進並標記門鎖，透過無線電回報請指揮官指示是否破門']
     ])+'</div></div>'+
    '<div class="roef"><label>預設開門入室方式</label><div class="roeseg two">'+
     seg('entryMode',[
      ['force','破壞進入','快速開門進攻；悶燒缺氧空間爆燃風險高'],
      ['dctrl','門控進入','反覆開關門脈衝冷卻煙層後入室；較慢但大幅降低爆燃風險']
     ])+'</div></div>'+
    '<div class="roerow" style="margin-top:8px"><div><b>門把發燙自動門控入室</b><div class="sub">接近緊閉房門且偵測門後高溫／門把發燙時，自動切換為門控脈衝入室以防爆燃</div></div>'+
     '<button class="roetog'+(cfg.hotAutoDctrl?' on':'')+'" data-roetog="hotAutoDctrl">'+(cfg.hotAutoDctrl?'自動啟動':'關閉')+'</button></div>'+
   '</section>'+
  '</div>'+
 '</div>'}
function roeRender(){
 const el=document.getElementById('roe');if(!el)return;
 el.classList.toggle('open',roeOn);
 if(roeOn)el.innerHTML=roeHTML()}
(function(){
 const el=document.getElementById('roe');if(!el)return;
 el.addEventListener('click',e=>{
  if(e.target===el){roeClose();return}
  const b=e.target.closest('[data-roeclose],[data-roescope],[data-roetog],[data-roeset],[data-roemove],[data-roestaff],[data-roeact]');
  if(!b)return;
  const D=b.dataset;
  if(D.roeclose){roeClose();return}
  if(D.roescope){roeScope=D.roescope;roeRender();return}
  const {cfg,inc,B,isInc}=roeTargetCfg();
  if(D.roetog){
   cfg[D.roetog]=!cfg[D.roetog];
   if(isInc&&B&&D.roetog==='autoIcp'&&cfg.autoIcp)B.icpOff=0;
   if(!isInc)saveRoe();
   if(isInc&&inc)radio(inc,'指揮官','本案 ROE 變更：'+(D.roetog==='autoIcp'?'指揮車到場自動開站 '+(cfg.autoIcp?'開啟':'關閉'):'門把發燙自動門控 '+(cfg.hotAutoDctrl?'開啟':'關閉'))+'。');
  }
  if(D.roeset){
   const [fld,val]=D.roeset.split(':');
   cfg[fld]=val;
   if(isInc&&B&&fld==='entryMode'){B.roe=val;B.roeSet=1}
   if(!isInc)saveRoe();
   if(isInc&&inc){
    const lbl={doorPass:{close:'隨手關門（無水線卡門）',open:'保持打開'},doorLock:{knock:'敲門呼叫',lock:'破壞門鎖',panel:'破壞門板',hold:'待機回報'},entryMode:{force:'破壞進入',dctrl:'門控進入'}};
    radio(inc,'指揮官','本案 ROE 更新：'+((lbl[fld]&&lbl[fld][val])||val)+'。')}
  }
  if(D.roestaff){
   const k=D.roestaff;cfg.staffEn[k]=!(cfg.staffEn[k]!==false);
   if(isInc&&B&&B.staffOff&&cfg.staffEn[k])delete B.staffOff[k];
   if(!isInc)saveRoe()}
  if(D.roemove){
   const [k,dir]=D.roemove.split(':'),i=cfg.staffOrder.indexOf(k),j=i+(+dir);
   if(i>=0&&j>=0&&j<cfg.staffOrder.length){const tmp=cfg.staffOrder[i];cfg.staffOrder[i]=cfg.staffOrder[j];cfg.staffOrder[j]=tmp}
   if(!isInc)saveRoe()}
  if(D.roeact){
   if(D.roeact==='toGlobal'&&isInc){ROE_GLOBAL=roeClone(cfg);saveRoe();msg='已將本案 ROE 存為全域預設'}
   else if(D.roeact==='fromGlobal'&&isInc&&B){B.roeCfg=roeClone(ROE_GLOBAL);B.roe=B.roeCfg.entryMode;msg='已還原全域預設 ROE'}
   else if(D.roeact==='applyInc'&&!isInc){const ci=roeCurInc();if(ci&&ci.tac){ci.tac.roeCfg=roeClone(ROE_GLOBAL);ci.tac.roe=ci.tac.roeCfg.entryMode;msg='已將全域 ROE 套用至本案'}}
   else if(D.roeact==='resetDef'){ROE_GLOBAL=roeClone(ROE_DEF);saveRoe();msg='已恢復出廠預設 ROE'}}
  if(TAC.open){tTopH=tBotH='';tacUI()}
  roeRender()})})();
