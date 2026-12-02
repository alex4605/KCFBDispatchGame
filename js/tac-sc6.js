// 戰術指揮：水域與急流救助（救溺／暴漲／落海／獨木舟／釣客消波塊／潛水意外）＋ 高危攻擊 RTF 聯合救護（孤狼攻擊／高危情境戒護）
'use strict';
Object.assign(TACK,{
 drown:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'drown'},
 swift:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'swift'},
 mob:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'mob'},
 kayak:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'kayak'},
 fishing:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'fishing'},
 diveacc:{f:[1,1],lay:'yard',yard:'water',k:[3,3],b:0,out:1,nofire:1,sc:'water',wmode:'diveacc'},
 lonewolf:{f:[1,2],lay:'open',k:[3,4],b:0,nofire:1,sc:'rtf',rmode:'active',kinds:['lobby','shop','office','store','food','shelf']},
 tactical:{f:[2,4],lay:'corridor',k:[3,3],b:0,nofire:1,sc:'rtf',rmode:'standoff'}});
Object.assign(TAC_SCY,{water:1});
Object.assign(TAC_RK,{
 bank:{n:'岸際堤防',fk:.1,sr:.4},launch:{n:'下水坡道',fk:.1,sr:.3},pier:{n:'防波堤',fk:.1,sr:.4},
 bar:{n:'溪中沙洲',fk:.1,sr:.7},tetra:{n:'消波塊群',fk:.1,sr:.8},shallow:{n:'淺水區',fk:0,sr:1},
 rapid:{n:'急流區',fk:0,sr:1.3},deep:{n:'深水區',fk:0,sr:1.4},eddy:{n:'迴流漩渦',fk:0,sr:1.4},
 surf:{n:'碎浪區',fk:0,sr:1.3},sea:{n:'外海海域',fk:0,sr:1.5},reef:{n:'暗礁潛點',fk:0,sr:1.6}});
Object.assign(TAC_YFU,{bank:0,launch:0,pier:0,bar:0,tetra:0,shallow:0,rapid:0,deep:0,eddy:0,surf:0,sea:0,reef:0});
Object.assign(TAC_TASK,{bsrch:'水面搜救',throw:'拋繩救援',trv:'橫渡繩索',rtf:'編成 RTF'});

// 自主警力三層編組（絕不放進 B.sq，完全由現場警方自主調度）
const TAC_POL_TIER={
 patrol:{nm:'員警',min:2,max:4,atk:.034,pin:.55,spd:1.6,col:'#3b82f6'},
 swat:{nm:'霹靂小組',min:4,max:6,atk:.072,pin:.9,spd:1.35,col:'#1d4ed8'},
 npasog:{nm:'NPASOG',min:4,max:6,atk:.115,pin:1.25,spd:1.2,col:'#6366f1'}};

// ===== 版面：水域（溪流急流／海岸消波塊／開放水域） =====
function tacSc6Lay(T,K,L,add,room,cuts,R){
 if(T.yard!=='water')return false;
 const lane=(gx,gy,gw,gh,o)=>add(Object.assign({ty:'hall',gx,gy,gw,gh,lane:1,shore:1},o||{}));
 const lanes=(x0,x1,y0,y1,o)=>{const hs=cuts(x0,x1,1,1.5);for(let i=0;i<hs.length-1;i++)lane(hs[i],y0,hs[i+1]-hs[i],y1-y0,o)};
 const wm=T.wmode||'drown';
 const v=L.var=wm==='swift'?'river':(wm==='fishing'||wm==='mob')?'coast':wm==='diveacc'?(R()<.7?'coast':'lake'):(R()<.45?'river':'lake');
 L.varN={river:'溪流急流',coast:'海岸與防波堤',lake:'開放水域'}[v];
 L.GW=4.4+K*.35;L.GH=3.35;
 const y1=.55,y2=1.1,y3=1.95,y4=2.8;
 lanes(0,L.GW,0,y1); // 北側為岸際道路（消防車／救生艇停靠與下水）
 const xs1=cuts(0,L.GW,.85,1.25),li=Math.floor((xs1.length-1)/2);
 if(v==='river'){
  for(let i=0;i<xs1.length-1;i++){
   const n=room(xs1[i],y1,xs1[i+1]-xs1[i],y2-y1,i===li?'launch':'bank');
   n.shore=1;if(i===li)n.launch=1}
  const xs2=cuts(0,L.GW,.85,1.25),bi=Math.max(1,Math.min(xs2.length-2,Math.floor((xs2.length-1)/2)));
  for(let i=0;i<xs2.length-1;i++){
   const isBar=(wm==='swift'||R()<.35)&&i===bi;
   const n=room(xs2[i],y2,xs2[i+1]-xs2[i],y3-y2,isBar?'bar':'rapid');
   if(isBar){n.bar=1;n.shallow=1;n.water=1}else{n.water=1;n.swift=1}}
  const xs3=cuts(0,L.GW,.9,1.3);
  for(let i=0;i<xs3.length-1;i++){
   const n=room(xs3[i],y3,xs3[i+1]-xs3[i],y4-y3,i===xs3.length-2?'eddy':'deep');
   n.water=1}
  const xs4=cuts(0,L.GW,.95,1.35);
  for(let i=0;i<xs4.length-1;i++){
   const n=room(xs4[i],y4,xs4[i+1]-xs4[i],L.GH-y4,'bank');n.farbank=1}
  return true}
 if(v==='coast'){
  for(let i=0;i<xs1.length-1;i++){
   const isT=i===0||i===xs1.length-2;
   const k=i===li?'launch':(isT&&wm==='fishing'?'tetra':'pier');
   const n=room(xs1[i],y1,xs1[i+1]-xs1[i],y2-y1,k);
   if(k==='tetra'){n.tetra=1;n.shallow=1;n.water=1}else{n.shore=1;if(k==='launch')n.launch=1}}
  const xs2=cuts(0,L.GW,.85,1.25),ti=wm==='fishing'?Math.floor((xs2.length-1)/2):-1;
  for(let i=0;i<xs2.length-1;i++){
   const isT=i===ti||(wm==='fishing'&&i===Math.max(0,ti-1));
   const n=room(xs2[i],y2,xs2[i+1]-xs2[i],y3-y2,isT?'tetra':'surf');
   if(isT){n.tetra=1;n.shallow=1;n.water=1}else{n.water=1;n.surf=1}}
  const xs3=cuts(0,L.GW,.9,1.35),ri=Math.floor((xs3.length-1)/2);
  for(let i=0;i<xs3.length-1;i++){
   const n=room(xs3[i],y3,xs3[i+1]-xs3[i],L.GH-y3,(wm==='diveacc'&&i===ri)?'reef':'sea');
   n.water=1;if(n.kind==='reef')n.dive=1}
  return true}
 // 開放水域（湖泊／港灣／魚塭）
 for(let i=0;i<xs1.length-1;i++){
  const n=room(xs1[i],y1,xs1[i+1]-xs1[i],y2-y1,i===li?'launch':'bank');
  n.shore=1;if(i===li)n.launch=1}
 const xs2=cuts(0,L.GW,.85,1.25);
 for(let i=0;i<xs2.length-1;i++){
  const n=room(xs2[i],y2,xs2[i+1]-xs2[i],y3-y2,'shallow');
  n.water=1;n.shallow=1}
 const xs3=cuts(0,L.GW,.9,1.35),ei=Math.floor((xs3.length-1)/2);
 for(let i=0;i<xs3.length-1;i++){
  const n=room(xs3[i],y3,xs3[i+1]-xs3[i],L.GH-y3,i===ei?'eddy':'deep');
  n.water=1}
 return true}

// ===== 工具：水域與 RTF 輔助 =====
function tacWIsDry(B,c){const n=B.L.N[c];return!!(n&&(n.shore||n.lane))}
function tacWCanLand(B,c){
 const n=B.L.N[c];if(!n)return false;
 if(n.shore||n.lane)return true;
 const x=tacCel(B,0,c);
 return!!(x&&x.rope)}
function tacWCanBoat(B,c){
 const n=B.L.N[c];if(!n)return false;
 return!!(n.water||n.launch||n.lane||n.shallow||n.bar||n.tetra)}
function tacWAdjShore(B,c){
 const n=B.L.N[c];if(!n)return null;
 if(tacWCanLand(B,c))return c;
 for(const m of n.nb)if(tacWCanLand(B,m))return m;
 return null}

// 客製化 BFS（救生艇走下水坡道＋水域；陸地小組在水域模式僅走乾燥岸際或已架設橫渡繩索的格子）
function tacSc6Path(B,f0,c0,tf,tc,allow){
 if(f0===tf&&c0===tc)return[];
 const W=B.W,q=[[f0,c0]],prev=new Map(),st=f0*W+c0,gl=tf*W+tc;prev.set(st,-1);
 for(let i=0;i<q.length;i++){
  const [f,c]=q[i],k=f*W+c;
  for(const [nf,nc] of tacAdj(B,f,c)){
   const nk=nf*W+nc;if(prev.has(nk))continue;
   if(!allow(nf,nc)&&nk!==gl)continue;
   prev.set(nk,k);
   if(nk===gl){const p=[];for(let cur=nk;cur!==st;cur=prev.get(cur))p.push([Math.floor(cur/W),cur%W]);return p.reverse()}
   q.push([nf,nc])}}
 return[]}

function tacSc6Next(B,q){
 if(!B.water)return undefined;
 if(q.f<0&&q.tf<0)return null;
 const allow=q.ty==='boat'?(f,c)=>tacWCanBoat(B,c):(f,c)=>tacWCanLand(B,c);
 if(q.f<0){
  const e=B.ents[0];if(!e)return null;
  if(q.ty==='boat'){const ln=B.L.N.find(n=>n.launch);if(ln)return[0,ln.c]}
  return[0,e.c]}
 if(q.tf<0){
  const e=B.ents[0];if(!e)return[-1,0];
  const exitC=q.ty==='boat'?(B.L.N.find(n=>n.launch)||e).c:e.c;
  if(q.f===0&&q.c===exitC)return[-1,0];
  const p=tacSc6Path(B,q.f,q.c,0,exitC,allow);
  return p[0]||[-1,0]}
 if(q.f===q.tf&&q.c===q.tc)return null;
 const p=tacSc6Path(B,q.f,q.c,q.tf,q.tc,allow);
 return p[0]||null}

// ===== RTF 區域計算（Hot / Warm / Cold）與警力編組 =====
function tacRtfBFS(B,sf,sc){
 const W=B.W,d=new Map(),q=[[sf,sc,0]];d.set(sf*W+sc,0);
 for(let i=0;i<q.length;i++){
  const [f,c,dist]=q[i];
  for(const [nf,nc] of tacAdj(B,f,c)){
   const nk=nf*W+nc;if(d.has(nk))continue;
   d.set(nk,dist+1);q.push([nf,nc,dist+1])}}
 return d}

function tacRtfZones(B,instant){
 const R=B.rtf;if(!R)return;
 const act=R.threats.filter(t=>t.state!=='down');
 const z={};
 if(!act.length){
  for(const x of B.cells)z[x.f*B.W+x.c]='cold';
  R.zones=z;R.knownZones=Object.assign({},z);R.zoneLag={};return}
 const maps=act.map(t=>({t,d:tacRtfBFS(B,t.f,t.c)}));
 for(const x of B.cells){
  const k=x.f*B.W+x.c;let lv='cold';
  for(const {t,d} of maps){
   const dist=d.get(k);
   if(x.f===t.f&&dist!==undefined&&dist<=1){lv='hot';break}
   if(dist!==undefined&&(x.f===t.f?dist<=4:Math.abs(x.f-t.f)<=1&&dist<=4))lv='warm';
   else if(x.f===t.f)lv='warm'}
  z[k]=lv}
 R.zones=z;
 // 已知情資區劃：初始化時同步；嫌犯移動導致區劃變動時具 2~4 秒情資同步延遲（非上帝視角秒知）
 if(instant||!R.knownZones){R.knownZones=Object.assign({},z);R.zoneLag={};return}
 if(!R.zoneLag)R.zoneLag={};
 for(const k in z){
  const kz=R.knownZones[k]||'cold',nz=z[k];
  if(kz===nz){delete R.zoneLag[k];continue}
  const ex=R.zoneLag[k];
  if(!ex||ex.target!==nz){
   R.zoneLag[k]={target:nz,t:2.0+Math.random()*2.0}}}}

// 真實威脅區劃（物理／嫌犯開火與隊員實際涉險判定）
const tacRtfZone=(B,f,c)=>{if(!B.rtf||f<0)return'cold';return(B.rtf.zones&&B.rtf.zones[f*B.W+c])||'cold'};
// 指揮端與消防編組「已知」區劃（受 2~4 秒情資傳遞與現場辨識延遲影響）
const tacRtfKnownZone=(B,f,c)=>{if(!B.rtf||f<0)return'cold';const R=B.rtf;if(R.knownZones&&R.knownZones[f*B.W+c])return R.knownZones[f*B.W+c];return tacRtfZone(B,f,c)};
// 立即同步特定空間（及同層相鄰）的真實熱區到已知情資（例：遭開火或隊員察覺突變）
function tacRtfRevealZone(B,f,c){
 const R=B.rtf;if(!R||!R.zones||f<0)return;
 if(!R.knownZones)R.knownZones=Object.assign({},R.zones);
 if(!R.zoneLag)R.zoneLag={};
 if(!R.justHot)R.justHot=new Map();
 const pts=[[f,c]].concat(tacAdj(B,f,c).filter(([nf])=>nf===f));
 for(const [pf,pc] of pts){
  const k=pf*B.W+pc,nz=R.zones[k]||'cold',old=R.knownZones[k]||'cold';
  R.knownZones[k]=nz;delete R.zoneLag[k];
  if(nz==='hot'&&old!=='hot')R.justHot.set(k,5)}}

function tacRtfCellPt(B,c){
 const n=B.L.N[c];if(!n)return[0,0];
 return[n.gx+n.gw/2,n.cy!==undefined?n.cy:n.gy+n.gh/2]}

function tacRtfSpawnPol(inc,B,tier,silent){
 const R=B.rtf;if(!R||R.pol.length>=R.maxPol)return null;
 const cfg=TAC_POL_TIER[tier]||TAC_POL_TIER.patrol;
 const n=tacRint(cfg.min,cfg.max);
 R.polSeq=(R.polSeq||0)+1;
 const id=R.polSeq,e=B.ents[0]||{c:0};
 const ef=tacEF(B,e),pt=tacRtfCellPt(B,e.c);
 const p={id,tier,nm:cfg.nm,cs:cfg.nm+'-'+id,n,f:ef,c:e.c,vf:ef,mt:0,state:'cordon',rtfQ:null,hp:1,
  ang:0,baseAng:0,fireT:.6+Math.random()*.8,tgtF:-1,tgtC:-1,tgtK:null,swT:0,swMax:3,aidT:0,aidNotified:null,carry:0,cvh:.75,
  vgx:pt[0],vgy:pt[1],arrT:S.t,blindT:0,supT:0,srT:0,recT:0,mv:0,walk:Math.random()*6};
 R.pol.push(p);
 if(!silent){
  radio(inc,'警方指揮',p.cs+'（'+n+'人）到場投入警戒與壓制作業（現場警力 '+R.pol.length+'/'+R.maxPol+' 組）。');
  if(tier==='swat'||tier==='npasog')tacEvt(inc,B,'milestone',p.cs+'（'+n+'人）到場支援')}
 return p}

// 警方持續向指揮中心通報（哪裡有倒地民眾／傷勢惡化）
function tacRtfNotify(inc,B,R,p){
 const seen=[[p.f,p.c]].concat(tacAdj(B,p.f,p.c).filter(([nf])=>nf===p.f));
 for(const [sf,sc] of seen){
  const x=tacCel(B,sf,sc);if(!x||!x.vic)continue;
  if(!x.polRep){
   x.polRep=1;x.rep=1;x.srch=Math.max(x.srch,1);
   R.polRepCnt=(R.polRepCnt||0)+1;
   const z=tacRtfZone(B,sf,sc);
   const zMsg=z==='hot'?'位於熱區交火線內，待威脅壓制後搶救':z==='warm'?'位於黃色暖區，請編成 RTF 由警護衛急救':'位於安全冷區，請派救護／員警協助急救搬運';
   radio(inc,p.cs,'通報指揮中心：'+tacNm(B,sf,sc)+'發現 '+x.vic+' 名倒地傷患（'+zMsg+'）！')}
  else if(x.vh<.48&&!x.polCritRep){
   x.polCritRep=1;
   radio(inc,p.cs,'緊急通報指揮中心：'+tacNm(B,sf,sc)+'倒地傷患失血惡化、意識模糊，急需急救與搬運後送！')}}}

// 揀選下一個尚未清場的可達房間（排除中庭／不可達格）
function tacRtfPickSweep(B,R,p){
 const cand=[];
 for(const x of B.cells){
  if(x.ty!=='room'||(B.L.N[x.c]&&B.L.N[x.c].court))continue;
  const k=x.f*B.W+x.c;
  if(R.swept.has(k))continue;
  const taken=R.pol.some(o=>o!==p&&o.tgtK===k&&o.state==='sweep');
  cand.push({x,k,taken})}
 if(!cand.length)return null;
 const pool=cand.some(o=>!o.taken)?cand.filter(o=>!o.taken):cand;
 let best=null,bestD=999;
 for(const o of pool){
  const same=o.x.f===p.f&&o.x.c===p.c;
  const pt=same?null:tacPath(B,p.f,p.c,o.x.f,o.x.c);
  if(!same&&(!pt||!pt.length))continue;
  const d=same?0:pt.length;
  if(d<bestD){bestD=d;best=o}}
 return best}

// 平滑更新警方與威脅的 2D 座標與朝向；警組每位組員各自在隊形槽位間平滑移動（單位：人身間距）
// 隊形槽位：x 向前、y 向右；a 為相對組長朝向的視線角，k=1 蹲姿
const TAC_POL_FORM={
 column:[[0,0,0],[-1,.2,-.5],[-2,-.2,.5],[-3,.2,-.9],[-4,-.2,.9],[-4.8,0,3.14]],      // 縱隊推進：交替警戒左右，殿後回顧
 wedge:[[0,0,0],[-.8,-.95,-.25],[-.8,.95,.25],[-1.6,-1.9,-.5],[-1.6,1.9,.5],[-2.3,0,3.14]],
 line:[[0,0,0,1],[-.1,-1.15,-.12,1],[-.1,1.15,.12,1],[-.3,-2.3,-.25,0],[-.3,2.3,.25,0],[-1.3,0,3.14,0]],  // 對峙：散開蹲姿
 stack:[[0,0,0,1],[-.72,.1,.35,0],[-1.44,-.05,-.35,0],[-2.16,.1,.35,0],[-2.88,-.05,0,0],[-3.6,.1,3.14,0]],  // 破門：貼牆縱列
 diamond:[[1,0,0],[0,-1,-1.57],[0,1,1.57],[-1,0,3.14],[-.1,-2,-1.2],[-.1,2,1.2]],       // 警戒：四面朝外
 escort:[[1.1,-.5,0],[1.1,.5,.4],[-.9,-.9,-1.9],[-.9,.9,1.9],[-1.6,0,3.14],[0,-1.4,-1.57]],
 ring:[[.95,0,3.14,1],[-.95,0,0,1],[0,-1.5,-1.57],[0,1.5,1.57],[-1.6,-1,2.4],[-1.6,1,-2.4]],  // 急救：兩人跪地包紮、其餘警戒
 carry:[[.55,-.55,0],[-.55,-.55,0],[1.6,.6,.3],[-1.6,.6,3.14],[.4,1.5,1.2],[-.6,1.5,2]],     // 搬運：兩人抬、其餘護送
 split:[[.9,-1,-.7],[.9,1,.7],[-.3,-1.6,-1.6],[-.3,1.6,1.6],[0,0,0],[-1.4,0,3.14]]};       // 清場：分角搜索
const TAC_POL_FST={advance:'column',search:'split',breach:'stack',engage:'wedge',standoff:'line',escort:'escort',
 cordon:'diamond',intel:'diamond',clear:'diamond',aid:'ring',carry:'carry',sweep:'split'};
const tacAngLerp=(a,b,k)=>{let d=b-a;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return a+d*k};

function tacRtfSyncVis(B,R,dt){
 const lerp=Math.min(1,dt*4.8);
 for(const th of R.threats){
  const pt=tacRtfCellPt(B,th.c);
  if(th.vf!==th.f||th.vgx===undefined){th.vgx=pt[0];th.vgy=pt[1];th.vf=th.f;continue}
  const dx=pt[0]-th.vgx,dy=pt[1]-th.vgy;
  th.vgx+=dx*lerp;th.vgy+=dy*lerp;
  if(th.state==='down'||th.hide)continue;
  const nearP=R.pol.find(p=>p.f===th.f&&(p.state==='engage'||p.state==='standoff'));
  if(nearP&&nearP.vgx!==undefined)th.ang=Math.atan2(nearP.vgy-th.vgy,nearP.vgx-th.vgx);
  else if(Math.hypot(dx,dy)>.02)th.ang=Math.atan2(dy,dx)}
 for(const p of R.pol){
  const pt=tacRtfCellPt(B,p.c);
  const slot=((p.id%3)-1)*.13,slotY=((Math.floor(p.id/3)%2)-.5)*.11;
  let tx=pt[0]+slot,ty=pt[1]+slotY;
  const aimC=(p.state==='engage'||p.state==='standoff'||p.state==='breach')&&p.tgtF===p.f&&p.tgtC>=0&&p.tgtC!==p.c;
  if(aimC){const tp=tacRtfCellPt(B,p.tgtC);tx=pt[0]+(tp[0]-pt[0])*(p.state==='breach'?.4:.24)+slot*.5;ty=pt[1]+(tp[1]-pt[1])*(p.state==='breach'?.4:.24)+slotY*.5}
  else if(p.state==='escort'&&p.rtfQ){const q=B.sq.find(x=>x.u===p.rtfQ);if(q&&q.f===p.f){tx=pt[0]+.14;ty=pt[1]-.1}}
  if(p.vf!==p.f||p.vgx===undefined){p.vgx=tx;p.vgy=ty;p.vf=p.f;p.fAng=p.ang||0}
  else{
   const dx=tx-p.vgx,dy=ty-p.vgy;
   p.vgx+=dx*lerp;p.vgy+=dy*lerp;
   // 移動量 → 步伐相位（停下時腳步漸止）
   const v=Math.hypot(dx,dy)*lerp/Math.max(dt,1e-4);
   p.mv=(p.mv||0)+(Math.min(1,v*3)-(p.mv||0))*Math.min(1,dt*6);
   p.walk=(p.walk||0)+dt*(4+v*20)*p.mv;
   if(aimC||(p.state==='engage'||p.state==='standoff')&&p.tgtF===p.f&&p.tgtC>=0){
    const th=R.threats.find(t=>t.state!=='down'&&!t.hide&&t.f===p.tgtF&&t.c===p.tgtC);
    const tp=th&&th.vgx!==undefined?[th.vgx,th.vgy]:tacRtfCellPt(B,p.tgtC);
    p.ang=Math.atan2(tp[1]-p.vgy,tp[0]-p.vgx)}
   else if((p.state==='sweep'&&p.swT>0)||(p.state==='search'&&p.srT>0))p.ang=(p.baseAng||0)+Math.sin(S.t*1.4+p.id*1.7)*.9;
   else if(Math.hypot(dx,dy)>.004){p.ang=Math.atan2(dy,dx);p.baseAng=p.ang}}
  p.fAng=tacAngLerp(p.fAng===undefined?p.ang||0:p.fAng,p.ang||0,Math.min(1,dt*5));
  if(p.recT>0)p.recT=Math.max(0,p.recT-dt);
  // 組員槽位平滑（隊形切換時各自走位，而非瞬間跳位）
  const F=TAC_POL_FORM[TAC_POL_FST[p.state]||'diamond'],n=Math.min(6,Math.max(1,p.n||2));
  if(!p.mem||p.mem.length!==n)p.mem=Array.from({length:n},(_,i)=>({x:F[i][0],y:F[i][1],a:F[i][2],k:0}));
  const km=Math.min(1,dt*3.2),scan=(p.state==='sweep'||p.state==='search'||p.state==='cordon'||p.state==='intel')?Math.sin(S.t*1.1+p.id):0;
  for(let i=0;i<n;i++){
   const m=p.mem[i],s=F[i];
   m.x+=(s[0]-m.x)*km;m.y+=(s[1]-m.y)*km;
   m.a=tacAngLerp(m.a,s[2]+scan*.45*(i%2?1:-1),km);
   m.k+=((s[3]||0)-m.k)*km}}
 for(const cv of R.civs||[]){
  if(cv.state==='escaped'||cv.state==='down')continue;
  const pt=tacRtfCellPt(B,cv.c);
  const tx=pt[0]+(cv.slotX||0),ty=pt[1]+(cv.slotY||0);
  if(cv.vf!==cv.f||cv.vgx===undefined){cv.vgx=tx;cv.vgy=ty;cv.vf=cv.f;continue}
  const dx=tx-cv.vgx,dy=ty-cv.vgy;
  cv.vgx+=dx*lerp;cv.vgy+=dy*lerp;
  const v=Math.hypot(dx,dy)*lerp/Math.max(dt,1e-4);
  cv.mv=(cv.mv||0)+(Math.min(1,v*3.2)-(cv.mv||0))*Math.min(1,dt*6);
  cv.walk=(cv.walk||0)+dt*(5+v*22)*cv.mv;
  if(Math.hypot(dx,dy)>.005)cv.ang=Math.atan2(dy,dx)}}

function tacRtfUnlock(inc,B,q,reason,quiet){
 if(!q||!q.rtfLock)return;
 const R=B.rtf;
 if(R&&q.rtfPol){const p=R.pol.find(x=>x.id===q.rtfPol);if(p&&p.rtfQ===q.u){p.rtfQ=null;p.state='cordon'}}
 q.rtfLock=0;q.rtfPol=null;q.rtfPh=null;q.rtfT=0;
 if(q.task==='rtf')q.task=q.carry?'exit':'idle';
 if(!quiet&&reason)radio(inc,q.cs,reason)}

// ===== 初始化 =====
function tacSc6Init(inc,B,T,put,seed){
 const sc=T.sc,R=Math.random,N=B.L.N,rooms=N.filter(n=>n.ty==='room'&&!n.court);
 const cel=(f,c)=>tacCel(B,f,c),pk=a=>a[Math.floor(R()*a.length)];
 if(sc==='water'){
  B.lk.clear();B.cd.clear();
  const v=B.L.var,wm=T.wmode||'drown';
  const lns=N.filter(n=>n.lane),lcy=lns.reduce((a,n)=>a+n.gy+n.gh/2,0)/(lns.length||1),rs=lcy<B.L.GH/2?'n':'s',os=rs==='n'?'s':'n';
  const sd={};
  sd[rs]={road:2,big:true,nm:v==='coast'?'防波堤道路':v==='river'?'河岸防汛道':'岸際道路'};
  sd[os]={road:0,big:false,nm:v==='coast'?'外海':v==='river'?'對岸':'對岸水域'};
  sd.e={road:0,big:false,nm:v==='river'?'下游':'水域'};
  sd.w={road:0,big:false,nm:v==='river'?'上游':'水域'};
  tacSc3Sides(B,sd);
  B.hyd=null;
  const dir=R()<.5?1:-1;
  const flow=wm==='swift'?.85:wm==='mob'?.65:wm==='kayak'?.55:wm==='fishing'?.5:wm==='diveacc'?.35:.4;
  B.water={mode:wm,var:v,dir,flow,rise:wm==='swift'?.18:0,lkp:-1,sub:0,ropes:[],roadSide:rs};
  if(v==='river'){B.sd.w.nm=dir>0?'上游':'下游';B.sd.e.nm=dir>0?'下游':'上游'}
  let vt=0;
  const pickC=fn=>{const a=rooms.filter(fn);return a.length?pk(a):pk(rooms.filter(n=>n.water)||rooms)};
  if(wm==='fishing'){
   const ts=rooms.filter(n=>n.tetra),n=tacRint(1,2);
   for(let i=0;i<n;i++){const o=ts.length?ts[i%ts.length]:pickC(x=>x.water);put(0,o.c,1,.82+R()*.12,1);vt++}
   B.oc=(ts[0]||rooms[0]).c;B.water.lkp=B.oc;
   B.sc.brief='釣客受困消波塊：浪潮拍打防波堤，'+vt+' 名釣客受困外側消波塊，漲潮浪勢漸強。可由救助組架設「橫渡繩索」跨上消波塊救援、由防波堤「拋繩救援」，或由救生艇「水面搜救」接近接駁。'}
  else if(wm==='swift'){
   const bars=rooms.filter(n=>n.bar),raps=rooms.filter(n=>n.swift||n.kind==='deep');
   const b0=bars.length?bars[0]:pickC(x=>x.water),cnt=inc.train===5?2:tacRint(2,3);
   put(0,b0.c,Math.max(1,cnt-1),inc.train===5?.86:.8+R()*.12,1);vt+=Math.max(1,cnt-1);
   if(cnt>=2&&raps.length&&(inc.train===5||R()<.65)){const r0=pk(raps);put(0,r0.c,1,inc.train===5?.82:.72+R()*.12,1);vt++;cel(0,r0.c).drift=1}
   B.oc=b0.c;B.water.lkp=b0.c;
   B.sc.brief='溪流暴漲受困：上游暴雨造成溪水暴漲，'+vt+' 名民眾受困沙洲／急流中，水位持續上升！嚴禁人員徒步涉水：由救助組對沙洲架設「橫渡繩索」、岸際「拋繩救援」，並派遣救生艇下水執行「水面搜救」攔截漂流者。'}
  else if(wm==='diveacc'){
   const rf=pickC(x=>x.dive||x.kind==='sea'||x.kind==='deep'||x.kind==='eddy');
   put(0,rf.c,1,.68+R()*.15,1);vt++;
   const cx=cel(0,rf.c);cx.sub=1;cx.hid=1;B.water.sub=1;B.water.lkp=rf.c;B.oc=rf.c;
   if(R()<.45){const near=pickC(x=>x.water&&x.c!==rf.c);put(0,near.c,1,.78+R()*.12,1);vt++;cel(0,near.c).drift=1}
   B.sc.brief='潛水意外：潛水員於最後目擊點（LKP）失聯未浮出水面（'+vt+' 名待救）。請派遣救生艇由下水坡道出海，針對 LKP 與下流水域執行「水面搜救」搜索水下失聯者並拉上艇後送。'}
  else if(wm==='mob'){
   const far=pickC(x=>x.kind==='sea'||x.kind==='surf');
   const n=tacRint(1,2);
   for(let i=0;i<n;i++){const o=i===0?far:pickC(x=>x.water);put(0,o.c,1,.7+R()*.16,1);cel(0,o.c).drift=1;vt++}
   B.oc=far.c;B.water.lkp=far.c;
   B.sc.brief='人員落海：'+vt+' 名落海者隨海流漂移，體溫逐漸流失。岸邊若距落水點過遠無法拋繩，立即派遣救生艇下水執行「水面搜救」追截打撈，返岸交由救護車後送。'}
  else if(wm==='kayak'){
   const mid=pickC(x=>x.kind==='rapid'||x.kind==='shallow'||x.kind==='deep');
   const n=tacRint(2,3);
   for(let i=0;i<n;i++){const o=i===0?mid:pickC(x=>x.water);put(0,o.c,1,.78+R()*.14,1);cel(0,o.c).drift=1;vt++}
   B.oc=mid.c;B.water.lkp=mid.c;
   B.sc.brief='獨木舟翻覆：'+vt+' 名民眾翻船落水、隨水流漂散。近岸者可先由岸際「拋繩救援」拉回，水域中央漂流者須由救生艇「水面搜救」接駁上岸。'}
  else{ // drown
   const o=pickC(x=>x.kind==='deep'||x.kind==='eddy'||x.kind==='rapid'||x.kind==='shallow');
   put(0,o.c,1,.68+R()*.16,1);vt++;
   const cx=cel(0,o.c);
   if(R()<.4){cx.sub=1;cx.hid=1;B.water.sub=1}else cx.drift=1;
   B.oc=o.c;B.water.lkp=o.c;
   B.sc.brief='水域救溺：民眾於'+tacNm(B,0,o.c)+'溺水'+(cx.sub?'並已沉入水中（標記最後目擊點 LKP）':'、隨水流漂移')+'。岸際近處可用「拋繩救援」，深水與下水搜索須由救生艇執行「水面搜救」。'}
  B.of=0;B.vtot=vt;
  return true}

 if(sc==='rtf'){
  B.lk.clear();B.cd.clear();
  const mode=T.rmode||'active';
  const e0=B.ents[0]||{c:0},ef0=tacEF(B,e0);
  // 選取離入口最遠的房間作為威脅初始位置
  const farD=tacRtfBFS(B,ef0,e0.c);
  const scored=[],reachRooms=[];
  for(const x of B.cells){
   if(x.ty!=='room'||(N[x.c]&&N[x.c].court))continue;
   const d=farD.get(x.f*B.W+x.c);if(d===undefined)continue;
   scored.push({f:x.f,c:x.c,d});reachRooms.push(x)}
  scored.sort((a,b)=>b.d-a.d);
  const t0=scored[0]||{f:B.F-1,c:rooms[rooms.length-1].c};
  const pt0=tacRtfCellPt(B,t0.c);
  const threats=[{id:1,nm:mode==='active'?'持械攻擊者':'武裝持槍嫌犯',f:t0.f,c:t0.c,vf:t0.f,vgx:pt0[0],vgy:pt0[1],ang:Math.PI,hp:1,state:'active',mvT:mode==='active'?14:26,atkT:10,fireT:1.4,mobile:mode==='active'?1:0}];
  if(mode==='active'&&inc.train!==6&&B.F>=2&&R()<.25&&scored.length>4){
   const t1=scored[Math.min(scored.length-1,3)],pt1=tacRtfCellPt(B,t1.c);
   threats.push({id:2,nm:'持械共犯',f:t1.f,c:t1.c,vf:t1.f,vgx:pt1[0],vgy:pt1[1],ang:Math.PI,hp:.85,state:'active',mvT:18,atkT:12,fireT:1.8,mobile:1})}
  B.rtf={mode,threats,pol:[],maxPol:8,polSeq:0,nextPolT:16,wave:2,zones:{},cleared:0,t0:S.t,
   swept:new Set(),locks:new Set(),smokes:[],sprays:[],flashes:[],marks:[],dust:new Map(),srchd:new Map(),phase:'cordon',intel:0,alarmT:0,sweepTot:reachRooms.length||B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court)).length,sweepDone:0,shots:[],polRepCnt:0,lastComT:0,
   civs:[],civEscaped:0,civWounded:0,polWounded:0,ffWounded:0,maxPolInj:2};
  tacRtfZones(B,true);
  // 傷患配置：暖區（可由 RTF 搶救）＋部分在熱區（待警方排除威脅後救出；部分由警方現場發現再通報指揮中心）
  let vt=0;
  const okRooms=reachRooms.length?reachRooms:B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court));
  const warmCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='warm');
  const hotCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='hot');
  const coldCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='cold');
  const nWarm=inc.train===6?2:(mode==='active'?tacRint(3,5):tacRint(1,2));
  const nHot=inc.train===6?1:(mode==='active'?tacRint(1,2):tacRint(1,2));
  const poolW=warmCells.length?warmCells:coldCells.length?coldCells:okRooms;
  const baseH=inc.train===6?.8:.62;
  for(let i=0;i<nWarm;i++){const x=pk(poolW);put(x.f,x.c,1,baseH+R()*(inc.train===6?.08:.22),inc.train===6||i<2?1:0);vt++}
  for(let i=0;i<nHot&&hotCells.length;i++){const x=pk(hotCells);put(x.f,x.c,1,(inc.train===6?.82:.68)+R()*(inc.train===6?.08:.2),0);vt++}
  if(!vt){const x=poolW[0]||B.cells[0];put(x.f,x.c,1,.75,1);vt++}
  // 依情境配置可行走民眾（Run 為主、Hide 為主、Fight 極少）
  tacRtfCivInit(inc,B,B.rtf,mode,okRooms,t0);
  // 初期警力：2 組員警（2~4人/組）先行到場建立警戒與接觸組
  tacRtfSpawnPol(inc,B,'patrol',true);
  tacRtfSpawnPol(inc,B,'patrol',true);
  B.of=t0.f;B.oc=t0.c;B.vtot=vt;
  const cR=B.rtf.civs.filter(c=>c.role==='run').length,cH=B.rtf.civs.filter(c=>c.role==='hide').length,cF=B.rtf.civs.filter(c=>c.role==='fight').length;
  B.sc.brief=(mode==='active'
   ?'孤狼攻擊（RTF 聯合救護）：現場有 '+threats.length+' 名移動中的持械威脅，約 '+vt+' 名倒地傷患散落各區，另有 '+B.rtf.civs.length+' 名可行動民眾正逃生／躲藏（跑離 '+cR+'、躲藏 '+cH+(cF?'、反擊 '+cF:'')+'）。紅色熱區嚴禁消防進入；警力（員警／霹靂小組／NPASOG，最多 8 組）將自主增援壓制並即時通報倒地傷患位置。對黃色暖區傷患可下達「編成 RTF」隨警進入急救；威脅排除後特勤將逐室清場，員警同步協助急救搬運傷患。'
   :'高危情境戒護（RTF 聯合救護）：武裝嫌犯據守 '+tacNm(B,t0.f,t0.c)+'，現場共 '+vt+' 名傷患／人質，建物內另有 '+B.rtf.civs.length+' 名民眾避難中（躲藏 '+cH+'、跑離 '+cR+(cF?'、反擊 '+cF:'')+'）。初期員警先行持槍對峙封控，待霹靂小組與 NPASOG 到場攻堅壓制，過程中警方會持續通報指揮中心傷患位置；暖區可下達「編成 RTF」隨警急救，威脅排除後特勤將逐室清場、員警協助急救搬運。')+'嫌犯多半沒有制式煙霧彈，常就地取用建物滅火器噴灑乾粉遮蔽視線、按下火警發信機干擾，並躲藏在桌下、櫃內等死角；警方須到最後目擊位置（LKP）逐室搜索。';
  return true}
 return false}

// ===== 每幀更新：水域漂流／漲水 ＋ RTF 威脅移動／自主警力／鎖控管理 =====
function tacSc6Step(inc,B,dt){
 if(B.water){
  const W=B.water;
  // 溪流暴漲水位上升
  if(W.mode==='swift'&&W.rise<1){
   const prev=W.rise;W.rise=Math.min(1,W.rise+dt*.0065);
   if(prev<.75&&W.rise>=.75){
    radio(inc,'安全官','上游洪峰抵達，溪中沙洲開始淹水，請加速撤離受困者！');
    tacEvt(inc,B,'danger','溪水暴漲淹沒沙洲')}}
  // 水中失溫／溺水體力流失＋水流漂移
  for(const x of B.cells){
   if(!x.vic)continue;
   const n=B.L.N[x.c];if(!n.water)continue;
   const beingSaved=B.sq.some(q=>!q.down&&((q.task==='bsrch'&&q.f===0&&q.c===x.c)||(q.task==='throw'&&q.tf===0&&q.tc===x.c&&q.f>=0)));
   if(!beingSaved){
    const decay=x.sub?.0022:n.bar?(W.rise>.75?.0026:.0005):n.tetra?.0007:.0014*(.7+W.flow*.5);
    x.vh=Math.max(.08,x.vh-dt*decay)}
   // 漂流（僅水中未卡住的漂流者，且未正在被救；邊界內夾緊絕不漂出地圖）
   if(x.drift&&!n.bar&&!n.tetra&&!beingSaved){
    x.driftT=(x.driftT||0)+dt*(.45+W.flow);
    if(x.driftT>=18){
     x.driftT=0;
     const curX=n.gx+n.gw/2,curY=n.gy+n.gh/2;
     const cand=n.nb.map(m=>B.L.N[m]).filter(m=>m&&m.water&&!m.bar&&!m.tetra&&!m.shore);
     const offDir=W.roadSide==='s'?-1:1;
     const down=cand.filter(m=>(W.dir>0?(m.gx+m.gw/2>curX+.15):(m.gx+m.gw/2<curX-.15))||(W.mode==='mob'&&(m.gy+m.gh/2-curY)*offDir>.2));
     if(down.length){
      const dst=down[0],y=tacCel(B,0,dst.c);
      y.vic+=x.vic;y.vh=Math.min(y.vh||1,x.vh);y.drift=1;y.rep=x.rep||1;y.sl=0;y.srch=0;
      if(x.sub){y.sub=1;y.hid=1;x.sub=0;x.hid=0}
      x.vic=0;x.drift=0;x.sl=2;x.srch=1;
      radio(inc,'觀察員','水流漂移：落水者已往'+(W.dir>0?'東側下游':'西側下游')+'漂至'+tacNm(B,0,dst.c)+'！')}}}}
  return}

 if(B.rtf)tacRtfStep(inc,B,dt)}

// ===== RTF 每幀更新（拆成：特效衰減 → 目視 → 階段 → 增援 → 嫌犯 AI → 警力 → 結算 → 2D 同步） =====
// 嫌犯多半不會有制式煙霧彈：會就地取用建物滅火器噴灑乾粉遮蔽視線、觸發火警警鈴，並躲藏在桌下、櫃內等死角
const TAC_RTF_HIDE=['辦公桌下','儲藏櫃內','貨架後方','廁所隔間','門後死角','雜物堆後'];
const TAC_POL_SRCH={patrol:4.2,swat:3,npasog:2.2};   // 進房搜索躲藏者所需秒數
const tacRtfEdge=(f,a,b)=>f+':'+(a<b?a+'-'+b:b+'-'+a);
const tacRtfNear=(B,o,f,c)=>o.f===f&&(o.c===c||B.L.N[o.c].nb.includes(c));
const tacRtfPos=(B,o)=>o.vgx!==undefined?[o.vgx,o.vgy]:tacRtfCellPt(B,o.c);
const tacRtfObscured=(R,f,c)=>R.smokes.some(sm=>sm.f===f&&sm.c===c);
// 警組沿最短路徑前進一格（依編組速度節奏）；回傳是否移動
function tacRtfWalk(B,p,f,c,dt,mul){
 p.mt-=dt;if(p.mt>0)return false;
 const pt=tacPath(B,p.f,p.c,f,c);if(!pt.length)return false;
 p.f=pt[0][0];p.c=pt[0][1];p.mt=(TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol).spd*(mul||1);return true}
// 員警把傷患搬到入口交給救護；回傳是否已交接
function tacRtfCarryOut(inc,B,p,ex,dt,done,msg){
 p.state='carry';
 if(p.f===ex.f&&p.c===ex.c){
  if(typeof tacPatient==='function')tacPatient(inc,B,p.cvh,p.cs);
  p.carry=0;p.cvh=.75;p.aidT=0;p.tgtK=null;p.aidNotified=null;p.state=done;radio(inc,p.cs,msg);return true}
 p.mt-=dt;
 if(p.mt<=0){const pt=tacPath(B,p.f,p.c,ex.f,ex.c);
  if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=(TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol).spd*1.12}else{p.f=ex.f;p.c=ex.c}}
 return false}
// 現場止血急救（累計 3.2 秒後扛起一名傷患）
function tacRtfAid(inc,B,p,x,dt,msg){
 p.aidT+=dt;x.vh=Math.min(1,x.vh+dt*.055);
 if(p.aidT<3.2)return;
 p.aidT=0;
 if(x.vic<=0){p.tgtK=null;p.state='clear';return}
 x.vic--;if(!x.vic){x.sl=2;x.srch=1}
 p.carry=1;p.cvh=Math.min(1,x.vh+.12);p.state='carry';p.tgtK=null;p.aidNotified=null;
 radio(inc,p.cs,msg)}

// RTF 交火／受攻擊受傷機率分級：警員極低（防彈背心／盾牌與戰術掩蔽）、消防員中（無武器交火防護有限）、民眾高（無防護）
const TAC_RTF_HIT={
 pol:{patrol:.015,swat:.008,npasog:.005,ambushPatrol:.035,ambushSpec:.015},
 fire:{rtf:.28,unescorted:.42},
 civ:{exposed:.78,fight:.80,hiding:.65}};

// 依情境配置現場可行動民眾：Run（跑離，為主）、Hide（躲藏，為主）、Fight（反擊，極少）
function tacRtfCivInit(inc,B,R,mode,okRooms,t0){
 const rnd=Math.random,pk=a=>a[Math.floor(rnd()*a.length)];
 const tot=inc.train===6?4:(mode==='active'?tacRint(6,10):tacRint(4,7));
 const hasFight=!inc.train&&rnd()<(mode==='active'?.25:.18)?1:0;
 const rem=Math.max(0,tot-hasFight);
 // 孤狼隨機攻擊：跑離略多於躲藏；對峙戒護：躲藏略多於跑離；兩者皆以 Run／Hide 為主、Fight 極少
 let nRun=Math.max(1,Math.round(rem*(mode==='active'?.58:.40)));
 let nHide=Math.max(0,rem-nRun);
 if(rem>=2&&nHide===0){nHide=1;nRun=rem-1}
 const roles=[];
 for(let i=0;i<nRun;i++)roles.push('run');
 for(let i=0;i<nHide;i++)roles.push('hide');
 for(let i=0;i<hasFight;i++)roles.push('fight');
 const safeRooms=okRooms.filter(x=>!(x.f===t0.f&&x.c===t0.c));
 const roomPool=safeRooms.length?safeRooms:okRooms;
 const nearT=roomPool.filter(x=>x.f===t0.f&&tacRtfZone(B,x.f,x.c)!=='cold');
 const warmCold=roomPool.filter(x=>tacRtfZone(B,x.f,x.c)!=='hot');
 const hCells=B.cells.filter(x=>x.ty==='hall'&&!(x.f===t0.f&&x.c===t0.c)&&tacRtfZone(B,x.f,x.c)!=='hot');
 const runPool=warmCold.concat(hCells.slice(0,3));
 for(let i=0;i<roles.length;i++){
  const role=roles[i];
  const cell=role==='fight'?(nearT.length?pk(nearT):pk(roomPool)):
   role==='run'?(runPool.length?pk(runPool):pk(roomPool)):
   (warmCold.length?pk(warmCold):pk(roomPool));
  if(!cell)continue;
  const pt=tacRtfCellPt(B,cell.c);
  const sx=(rnd()-.5)*.28,sy=(rnd()-.5)*.24;
  R.civs.push({id:i+1,role,state:role==='hide'?'hiding':'active',f:cell.f,c:cell.c,vf:cell.f,
   vgx:pt[0]+sx,vgy:pt[1]+sy,slotX:sx,slotY:sy,ang:rnd()*TAU,walk:rnd()*6,mv:0,
   mt:.6+rnd()*1.2,calmT:0,fought:0,spot:role==='hide'?pk(TAC_RTF_HIDE):'',seed:100+i*17})}}

// 民眾逃生尋路（避開活動中的嫌犯與上鎖房門，傾向走遠離威脅的安全路線前往出口）
function tacRtfCivPath(B,R,activeT,f0,c0,ef,ec){
 if(f0===ef&&c0===ec)return[];
 const W=B.W,key=(f,c)=>f*W+c,st=key(f0,c0),gl=key(ef,ec);
 const dist=new Map([[st,0]]),prev=new Map([[st,null]]),pq=[[0,f0,c0]];
 while(pq.length){
  pq.sort((a,b)=>a[0]-b[0]);
  const [d,f,c]=pq.shift(),k=key(f,c);
  if(d>(dist.get(k)??1e9))continue;
  if(k===gl)break;
  for(const [nf,nc] of tacAdj(B,f,c)){
   if(nf<0)continue;
   if(nf===f&&R.locks.has(tacRtfEdge(f,c,nc)))continue;
   let w=nf!==f?2.2:1.5;
   for(const t of activeT){
    if(t.hide)continue;
    if(t.f===nf&&t.c===nc)w+=50;
    else if(t.f===nf&&B.L.N[t.c].nb.includes(nc))w+=16}
   const nk=key(nf,nc),nd=d+w;
   if(nd<(dist.get(nk)??1e9)){dist.set(nk,nd);prev.set(nk,[f,c]);pq.push([nd,nf,nc])}}}
 if(!prev.has(gl))return[];
 const out=[];let cur=[ef,ec];
 while(key(cur[0],cur[1])!==st){out.push(cur);cur=prev.get(key(cur[0],cur[1]));if(!cur)return[]}
 out.reverse();return out}

// 警員交火負傷檢定（非常低機率；負傷員警改以倒地傷患等待 RTF／警消急救送醫）
function tacRtfHurtPol(inc,B,R,p,ambush){
 if(!p||p.n<=1||(R.polWounded||0)>=(R.maxPolInj||2))return false;
 const prob=ambush?(p.tier==='patrol'?TAC_RTF_HIT.pol.ambushPatrol:TAC_RTF_HIT.pol.ambushSpec):(TAC_RTF_HIT.pol[p.tier]||TAC_RTF_HIT.pol.patrol);
 if(Math.random()>=prob)return false;
 p.n=Math.max(1,p.n-1);if(p.mem&&p.mem.length>p.n)p.mem.length=p.n;
 R.polWounded=(R.polWounded||0)+1;
 const x=tacCel(B,p.f,p.c);
 if(x){
  const vh=.52+Math.random()*.22;
  x.vh=x.vic>0?Math.min(x.vh||1,vh):vh;x.vic=(x.vic||0)+1;B.vtot=(B.vtot||0)+1;
  x.polInj=(x.polInj||0)+1;x.polRep=1;x.rep=1;x.srch=Math.max(x.srch,1)}
 const pp=tacRtfPos(B,p);
 R.marks.push({f:p.f,x:pp[0],y:pp[1],txt:'🩸警員負傷',t:7,maxT:7});
 radio(inc,p.cs,'緊急通報！交火中 '+tacNm(B,p.f,p.c)+' 一名警員中彈負傷倒地，隊友掩護止血，請求 RTF／救護接應！');
 tacEvt(inc,B,'danger','警員交火負傷（'+tacNm(B,p.f,p.c)+'）');
 return true}

// 消防員遭威脅攻擊檢定（中機率受傷；遇熱區突變或未擊中亦迫使急撤並同步已知熱區）
function tacRtfHurtFire(inc,B,R,t,q){
 if(!q||q.down||q.f<0||q.ty==='robot')return false;
 const tp=tacRtfPos(B,t),qp=tacRtfCellPt(B,q.c);
 R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:qp[0]+(Math.random()-.5)*.16,y1:qp[1]+(Math.random()-.5)*.16,fromPol:0,tier:'threat',t:.28,maxT:.28});
 tacRtfRevealZone(B,q.f,q.c);
 tacRtfRevealZone(B,t.f,t.c);
 const wasShift=!!(q.hotLagT>0||q.rtfPh==='retreat');
 q.hotLagT=0;q.hotLagMax=0;
 let armor=q.vcfg&&q.vcfg.rtfArmor?q.vcfg.rtfArmor:0;
 for(const u of onScene(inc))if(u.st==='work'&&u.vstats&&u.vstats.rtfArmor>armor)armor=u.vstats.rtfArmor;
 const prob=(q.rtfLock?TAC_RTF_HIT.fire.rtf:TAC_RTF_HIT.fire.unescorted)*(1-armor*.55);
 if(Math.random()<prob){
  R.ffWounded=(R.ffWounded||0)+1;
  const dmg=(inc.train===6?(.24+Math.random()*.12):(.34+Math.random()*.22))*(1-armor*.5);
  q.hp=Math.max(inc.train===6?.34:.22,q.hp-dmg);q.inj=1;
  R.marks.push({f:q.f,x:qp[0],y:qp[1],txt:armor>0?'🦺防彈衣緩衝負傷':'🩸消防員中彈負傷',t:7,maxT:7});
  radio(inc,q.cs,(wasShift?'熱區突變撤退途中遭武裝嫌犯開火擊中！':'遭武裝嫌犯攻擊！')+tacNm(B,q.f,q.c)+(armor>0?'防彈背心吸收部分衝擊，隊員輕傷急撤回冷區！':'隊員負傷，緊急撤回冷區！'));
  tacEvt(inc,B,'danger','消防人員遭攻擊負傷（'+q.cs+'）');
  if(q.hp<.3){if(q.rtfLock)tacRtfUnlock(inc,B,q,'',true);tacDown(inc,B,q,'遭武裝嫌犯攻擊倒地')}
  else{if(q.rtfLock)q.rtfPh='retreat';else q.task='exit';q.tf=-1;q.tc=0}
  return true}
 if(!(q._rtfMissW>S.t)){q._rtfMissW=S.t+10;radio(inc,q.cs,(wasShift?'熱區突變急撤途中遭嫌犯開火！幸未擊中，全速撤回冷區！':'遭嫌犯開火威脅，幸未擊中！立即撤回冷區掩蔽！'))}
 if(q.rtfLock&&q.rtfPh!=='out'){q.rtfPh='retreat';q.tf=-1;q.tc=0}
 else if(!q.rtfLock){q.task='exit';q.tf=-1;q.tc=0}
 return false}

// 民眾遭威脅攻擊檢定（高機率受傷；受傷倒地轉為現場傷患待救護車後送）
function tacRtfHurtCiv(inc,B,R,t,cv,ctx){
 if(!cv||cv.state==='down'||cv.state==='escaped')return false;
 const tp=tacRtfPos(B,t),cp=tacRtfPos(B,cv);
 R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:cp[0]+(Math.random()-.5)*.14,y1:cp[1]+(Math.random()-.5)*.14,fromPol:0,tier:'threat',t:.28,maxT:.28});
 const prob=ctx==='fight'?TAC_RTF_HIT.civ.fight:ctx==='hiding'?TAC_RTF_HIT.civ.hiding:TAC_RTF_HIT.civ.exposed;
 if(Math.random()<prob){
  cv.state='down';R.civWounded=(R.civWounded||0)+1;
  const x=tacCel(B,cv.f,cv.c);
  if(x){
   const vh=.40+Math.random()*.28;
   x.vh=x.vic>0?Math.min(x.vh||1,vh):vh;x.vic=(x.vic||0)+1;B.vtot=(B.vtot||0)+1;
   if(t.seen||R.pol.some(p=>tacRtfNear(B,p,cv.f,cv.c))){x.rep=1;x.srch=Math.max(x.srch,1)}}
  R.marks.push({f:cv.f,x:cp[0],y:cp[1],txt:ctx==='fight'?'🩸反擊民眾倒地':'🩸民眾遭攻擊',t:7,maxT:7});
  if(ctx==='fight'||!(R.civAtkRad>S.t)){
   R.civAtkRad=S.t+10;
   radio(inc,'現場通報',ctx==='fight'?'勇敢民眾於'+tacNm(B,cv.f,cv.c)+'試圖反擊牽制嫌犯，遭攻擊受傷倒地！':tacNm(B,cv.f,cv.c)+'傳出尖叫與攻擊聲，逃生民眾遭襲受傷倒地！')}
  tacEvt(inc,B,'danger',(ctx==='fight'?'反擊民眾受傷（':'民眾遭攻擊受傷（')+tacNm(B,cv.f,cv.c)+'）');
  return true}
 // 僥倖未中：立刻轉為跑離
 cv.role='run';cv.state='active';cv.mt=0;
 return false}

// RTF 現場可行走民眾行為更新（Run 跑離／Hide 躲藏／Fight 反擊）
function tacRtfCivStep(inc,B,R,activeT,ex,dt){
 if(!R.civs||!R.civs.length)return;
 for(const cv of R.civs){
  if(cv.state==='escaped'||cv.state==='down')continue;
  // 威脅已全數排除：躲藏民眾陸續現身，所有人安全撤出建物（無外傷者不佔用救護車）
  if(R.cleared){
   if(cv.state==='hiding'){
    cv.calmT=(cv.calmT||0)+dt;
    const swept=R.swept&&R.swept.has(cv.f*B.W+cv.c);
    const hasHelp=R.pol.some(p=>p.f===cv.f&&p.c===cv.c)||B.sq.some(q=>tacIn(q)&&q.f===cv.f&&q.c===cv.c);
    if(swept||hasHelp||cv.calmT>=6){cv.state='active';cv.role='run';cv.mt=.4}
    else continue}
   if(cv.f===ex.f&&cv.c===ex.c){
    cv.mt-=dt;if(cv.mt<=0){cv.state='escaped';R.civEscaped=(R.civEscaped||0)+1}
    continue}
   cv.mt-=dt;
   if(cv.mt<=0){
    const pt=tacPath(B,cv.f,cv.c,ex.f,ex.c);
    if(pt.length){cv.f=pt[0][0];cv.c=pt[0][1];cv.mt=1.3}
    else{cv.state='escaped';R.civEscaped=(R.civEscaped||0)+1}}
   continue}
  // 威脅活動中：同格遇上未躲藏之活動嫌犯
  const sameT=activeT.find(t=>!t.hide&&t.f===cv.f&&t.c===cv.c);
  if(sameT&&cv.role==='fight'&&!cv.fought){
   cv.fought=1;cv.state='fighting';
   sameT.stunT=Math.max(sameT.stunT||0,2.0);sameT.fireT=(sameT.fireT||1)+1.4;
   sameT.hp=Math.max(.12,sameT.hp-.08);
   const cp=tacRtfPos(B,cv);
   R.marks.push({f:cv.f,x:cp[0],y:cp[1],txt:'✊民眾反擊',t:6,maxT:6});
   radio(inc,'現場通報',tacNm(B,cv.f,cv.c)+'有勇敢民眾試圖反擊牽制嫌犯，為周遭爭取逃生時間！');
   tacEvt(inc,B,'warn','民眾反擊嫌犯（'+tacNm(B,cv.f,cv.c)+'）');
   tacRtfHurtCiv(inc,B,R,sameT,cv,'fight');
   continue}
  if(cv.role==='fight'){
   // 極少數反擊民眾：若同層 2 格內有可見／活動威脅且尚未反擊，上前牽制；否則改為逃生
   const nearT=!cv.fought?activeT.find(t=>!t.hide&&t.f===cv.f&&tacPath(B,cv.f,cv.c,t.f,t.c).length<=2):null;
   if(nearT){
    cv.state='fighting';cv.mt-=dt;
    if(cv.mt<=0){
     const pt=tacPath(B,cv.f,cv.c,nearT.f,nearT.c);
     if(pt.length){cv.f=pt[0][0];cv.c=pt[0][1];cv.mt=1.25}
     else cv.mt=.6}
    continue}
   else{cv.role='run';cv.state='active'}}
  if(cv.role==='hide'){
   const n=B.L.N[cv.c],inRoom=n&&n.ty==='room'&&!n.court;
   const dangerHere=!!sameT;
   // 冷區遇警消接觸：安心現身撤離
   if(cv.state==='hiding'&&!dangerHere&&tacRtfZone(B,cv.f,cv.c)==='cold'&&(R.pol.some(p=>p.f===cv.f&&p.c===cv.c)||B.sq.some(q=>tacIn(q)&&q.f===cv.f&&q.c===cv.c))){
    cv.role='run';cv.state='active';cv.mt=.4;continue}
   if(!inRoom||dangerHere){
    cv.mt-=dt;
    if(cv.mt<=0){
     const adj=tacAdj(B,cv.f,cv.c).filter(([nf,nc])=>nf===cv.f&&!R.locks.has(tacRtfEdge(cv.f,cv.c,nc))&&!activeT.some(t=>!t.hide&&t.f===nf&&t.c===nc));
     const rm=adj.find(([,nc])=>B.L.N[nc]&&B.L.N[nc].ty==='room'&&!B.L.N[nc].court)||adj[0];
     if(rm){cv.f=rm[0];cv.c=rm[1];cv.state=B.L.N[rm[1]].ty==='room'?'hiding':'active';cv.spot=TAC_RTF_HIDE[cv.id%TAC_RTF_HIDE.length];cv.mt=1.4}
     else{cv.role='run';cv.state='active';cv.mt=.5}}}
   else cv.state='hiding';
   continue}
  // Run（跑離）：快速避開威脅往出口撤出
  if(cv.f===ex.f&&cv.c===ex.c){
   cv.mt-=dt;
   if(cv.mt<=0){
    cv.state='escaped';R.civEscaped=(R.civEscaped||0)+1;
    if(!(R.civEscRad>S.t)){
     R.civEscRad=S.t+18;
     radio(inc,'外圍警力','多名可行動民眾自入口跑出逃生，已引導至外圍安全區（無外傷，免送醫）。')}}
   continue}
  cv.mt-=dt;
  if(cv.mt<=0){
   const pt=tacRtfCivPath(B,R,activeT,cv.f,cv.c,ex.f,ex.c);
   if(pt.length&&!activeT.some(t=>!t.hide&&t.f===pt[0][0]&&t.c===pt[0][1])){
    cv.f=pt[0][0];cv.c=pt[0][1];cv.mt=1.35}
   else{
    // 去出口的路被嫌犯擋住：往離嫌犯最遠的相鄰空間暫避
    const adj=tacAdj(B,cv.f,cv.c).filter(([nf,nc])=>nf>=0&&!(nf===cv.f&&R.locks.has(tacRtfEdge(cv.f,cv.c,nc)))&&!activeT.some(t=>!t.hide&&t.f===nf&&t.c===nc));
    if(adj.length){
     adj.sort((a,b)=>{
      const pa=tacRtfCellPt(B,a[1]),pb=tacRtfCellPt(B,b[1]);
      const da=Math.min(...activeT.map(t=>Math.hypot(pa[0]-(t.vgx||0),pa[1]-(t.vgy||0))+(a[0]!==t.f?5:0)));
      const db=Math.min(...activeT.map(t=>Math.hypot(pb[0]-(t.vgx||0),pb[1]-(t.vgy||0))+(b[0]!==t.f?5:0)));
      return db-da});
     cv.f=adj[0][0];cv.c=adj[0][1];cv.mt=1.5}
    else cv.mt=1.2}}}}

function tacRtfStep(inc,B,dt){
 const R=B.rtf;
 tacRtfFx(B,R,dt);
 // 更新已知情資區劃的 2~4 秒延遲同步（讓暖區→熱區變化不會被上帝視角秒知）
 if(R.zoneLag){
  if(!R.knownZones)R.knownZones=Object.assign({},R.zones||{});
  if(!R.justHot)R.justHot=new Map();
  for(const k of Object.keys(R.zoneLag)){
   const lg=R.zoneLag[k];lg.t-=dt;
   if(lg.t<=0){
    const old=R.knownZones[k]||'cold';
    R.knownZones[k]=lg.target;delete R.zoneLag[k];
    if(lg.target==='hot'&&old!=='hot')R.justHot.set(+k,5)}}}
 const activeT=R.threats.filter(t=>t.state!=='down');
 const e0=B.ents[0]||{c:0},ex={f:tacEF(B,e0),c:e0.c};
 if(!activeT.length){tacRtfClearPhase(inc,B,R,ex,dt);tacRtfCivStep(inc,B,R,activeT,ex,dt);tacRtfSyncVis(B,R,dt);return}
 const hasSpec=R.pol.some(x=>x.tier!=='patrol');
 tacRtfSight(inc,B,R,activeT,hasSpec);
 tacRtfPhase(inc,B,R,activeT,hasSpec,dt);
 tacRtfReinforce(inc,B,R,dt);
 tacRtfCivStep(inc,B,R,activeT,ex,dt);
 if(tacRtfThreatAI(inc,B,R,activeT,dt))tacRtfZones(B,false);
 tacRtfSquadHotDelay(inc,B,R,dt);
 tacRtfResolve(inc,B,R,activeT,tacRtfPolice(inc,B,R,activeT,ex,hasSpec,dt),dt);
 R.zT=(R.zT||0)-dt;if(R.zT<=0){R.zT=1;tacRtfZones(B,false)}
 tacRtfSyncVis(B,R,dt)}

// 消防編組熱區突變延遲辨識（2~4 秒）：已受命前往／處置暖區時若嫌犯移動使該區突變為熱區，延遲 2~4 秒察覺後啟動急撤
function tacRtfSquadHotDelay(inc,B,R,dt){
 if(!R||R.cleared)return;
 for(const q of B.sq){
  if(q.down||q.ty==='robot'||q.ty==='boat')continue;
  if(q.task==='exit'||q.rtfPh==='retreat'||q.rtfPh==='out'){q.hotLagT=0;q.hotLagMax=0;continue}
  const inHot=tacIn(q)&&tacRtfZone(B,q.f,q.c)==='hot';
  const tgtHot=q.tf>=0&&tacRtfZone(B,q.tf,q.tc)==='hot'&&(q.task==='rtf'||q.task==='search'||q.task==='search2'||q.task==='move'||q.task==='care');
  const nextHot=q.mt>0&&q.nf>=0&&tacRtfZone(B,q.nf,q.nc)==='hot';
  if(!inHot&&!tgtHot&&!nextHot){q.hotLagT=0;q.hotLagMax=0;continue}
  const hf=inHot?q.f:nextHot?q.nf:q.tf,hc=inHot?q.c:nextHot?q.nc:q.tc;
  if(!(q.hotLagT>0)){
   q.hotLagT=2.0+Math.random()*2.0;q.hotLagMax=q.hotLagT;q.hotSpot={f:hf,c:hc};
   continue}
  q.hotLagT-=dt;
  if(q.hotLagT<=0){
   q.hotLagT=0;q.hotLagMax=0;
   tacRtfRevealZone(B,hf,hc);
   const pt=tacRtfCellPt(B,q.f>=0?q.c:hc);
   R.marks.push({f:q.f>=0?q.f:hf,x:pt[0],y:pt[1],txt:'⚠熱區突變急撤',t:5,maxT:5});
   if(q.rtfLock){
    q.rtfPh='retreat';q.tf=-1;q.tc=0;
    radio(inc,q.cs,'【緊急】察覺嫌犯移動，'+tacNm(B,hf,hc)+'由暖區突變為熱區！放棄推進，隨警緊急撤退！')}
   else{
    q.task='exit';q.tf=-1;q.tc=0;
    radio(inc,q.cs,'【緊急】察覺'+tacNm(B,hf,hc)+'轉為高危熱區！立即緊急撤離！')}
   tacEvt(inc,B,'warn',q.cs+' 察覺熱區突變緊急撤退（'+tacNm(B,hf,hc)+'）')}}}

// 特效與暫時狀態衰減：彈道、乾粉雲／煙霧、噴灑、震撼彈、警鈴；乾粉散去後在地板留下粉塵
function tacRtfFx(B,R,dt){
 for(const k of ['shots','sprays','flashes','marks']){const a=R[k];for(let i=a.length-1;i>=0;i--){a[i].t-=dt;if(a[i].t<=0)a.splice(i,1)}}
 if(R.justHot){for(const [k,v] of R.justHot){const nv=v-dt;if(nv<=0)R.justHot.delete(k);else R.justHot.set(k,nv)}}
 for(let i=R.smokes.length-1;i>=0;i--){const sm=R.smokes[i];sm.t-=dt;
  if(sm.t<=0){if(sm.kind==='ext')R.dust.set(sm.f*B.W+sm.c,.6);R.smokes.splice(i,1)}}
 for(const [k,v] of R.dust){const nv=v-dt*.003;if(nv<=0)R.dust.delete(k);else R.dust.set(k,nv)}
 if(R.alarmT>0)R.alarmT=Math.max(0,R.alarmT-dt)}

// 戰爭迷霧：接觸小組目視（同格或相鄰）／特勤屋外狙擊組透過窗戶觀測；躲藏或乾粉、煙霧遮蔽時看不到
function tacRtfSight(inc,B,R,activeT,hasSpec){
 for(const t of activeT){
  if(t.lkpF===undefined){t.lkpF=t.f;t.lkpC=t.c;t.seen=0;t.seenBy=''}
  let by='';
  if(!t.hide&&!tacRtfObscured(R,t.f,t.c)){
   if(R.pol.some(p=>tacRtfNear(B,p,t.f,t.c)))by='contact';
   else if(hasSpec&&B.L.N[t.c]&&B.L.N[t.c].win)by='sniper'}
  const was=!!t.seen;
  if(by){
   const moved=t.lkpF!==t.f||t.lkpC!==t.c;
   t.seen=1;t.seenBy=by;t.lkpF=t.f;t.lkpC=t.c;
   if(!was||moved)radio(inc,by==='sniper'?'狙擊觀測組':'接觸小組',(by==='sniper'?'透過窗戶目視鎖定':'目視接觸')+t.nm+'位於'+tacNm(B,t.f,t.c)+'！')}
  else if(was){
   t.seen=0;t.seenBy='';
   radio(inc,'警方指揮','失去'+t.nm+'目視！最後目擊位置（LKP）為'+tacNm(B,t.lkpF,t.lkpC)+'，研判可能躲藏於附近空間，警組逐室搜索！')}}}

// 警方戰術階段：圍堵封鎖 → 情資蒐集 → 搜索推進 →（特勤到場）破門攻堅
function tacRtfPhase(inc,B,R,activeT,hasSpec,dt){
 if(R.intel<100){
  R.intel=Math.min(100,R.intel+dt*(R.mode==='active'?14:9)*(1+R.pol.length*.12));
  if(R.intel>=25&&R.phase==='cordon'){
   R.phase='intel';
   radio(inc,'警方指揮','外圍封鎖線建立完成，警組正詢問目擊者並調閱監控蒐集嫌犯情資！')}
  if(R.intel>=100){
   R.phase=hasSpec?'assault':'search';
   const fls=[...new Set(activeT.map(t=>tacFlr(B,t.lkpF!==undefined?t.lkpF:t.f)))].join('、');
   radio(inc,'警方指揮','情報確認：最後目擊（LKP）研判武裝威脅共 '+activeT.length+' 名（約位於 '+fls+'），接觸小組展開搜索！');
   tacEvt(inc,B,'milestone','警方完成情資蒐集，展開戰術搜索')}}
 else if(hasSpec&&R.phase!=='assault'){
  R.phase='assault';
  radio(inc,'警方指揮','特勤編組與屋外狙擊觀測組就位，切換為破門攻堅階段！')}}

// 警力逐步自主增援（最多 8 組：員警 2~4／霹靂小組 4~6／NPASOG 4~6；同步增加外圍警車與特勤車）
function tacRtfReinforce(inc,B,R,dt){
 if(R.pol.length>=R.maxPol)return;
 R.nextPolT-=dt;if(R.nextPolT>0)return;
 const w=R.wave=(R.wave||2)+1;
 tacRtfSpawnPol(inc,B,w<=3?'patrol':w===4?'swat':w===5?(R.mode==='active'?'swat':'patrol'):w===6?'swat':'npasog',false);
 R.nextPolT=w<=4?16:w<=6?18:20}

// 嫌犯 AI：躲藏、位移／撤退／繞背、反鎖房門、干擾（觸發警鈴、取用滅火器噴乾粉、極少數煙霧彈）、攻擊民眾／消防員與還擊警力
function tacRtfThreatAI(inc,B,R,activeT,dt){
 let dirty=false;
 for(const t of activeT){
  if(t.stunT>0){t.stunT=Math.max(0,t.stunT-dt);t.state='pinned';continue}
  if(t.hide){
   // 躲藏中：不動、不開火；時間到或警力逼近同層相鄰空間時，可能悄悄換位置
   t.hideT-=dt;
   const close=R.pol.some(p=>p.f===t.f&&B.L.N[p.c].nb.includes(t.c));
   if(t.hideT<=0||(close&&Math.random()<dt*.05)){t.hide=0;t.mvT=Math.min(t.mvT,1.5)}
   continue}
  if(tacRtfThreatMove(inc,B,R,t,dt))dirty=true;
  tacRtfThreatDisrupt(inc,B,R,t,dt);
  // 與無警力戒護的傷患同格：持續傷害
  t.atkT-=dt;
  if(t.atkT<=0){t.atkT=12;const cx=tacCel(B,t.f,t.c);if(cx&&cx.vic>0&&t.state!=='pinned')cx.vh=Math.max(.18,cx.vh-.06)}
  // 攻擊射程內暴露的消防人員（包含暖區突變熱區延遲察覺中或急撤途中的 RTF 組員）
  t.atkSqT=(t.atkSqT===undefined?1.6:t.atkSqT)-dt;
  if(t.atkSqT<=0){
   const expQ=B.sq.find(q=>tacIn(q)&&!q.down&&q.ty!=='robot'&&tacRtfNear(B,q,t.f,t.c));
   if(expQ){t.atkSqT=3.2;tacRtfHurtFire(inc,B,R,t,expQ)}
   else t.atkSqT=.9}
  // 攻擊同格或相鄰暴露中的可行走民眾（高機率受傷；躲藏中僅同格且一定機率才被發現）
  t.atkCivT=(t.atkCivT===undefined?2.2:t.atkCivT)-dt;
  if(t.atkCivT<=0&&t.state!=='pinned'&&R.civs&&R.civs.length){
   const tgtCiv=R.civs.find(cv=>cv.state!=='down'&&cv.state!=='escaped'&&(
    (cv.f===t.f&&cv.c===t.c)||
    (cv.state!=='hiding'&&cv.f===t.f&&B.L.N[t.c].nb.includes(cv.c)&&!R.locks.has(tacRtfEdge(t.f,t.c,cv.c)))));
   if(tgtCiv){
    t.atkCivT=3.2;
    if(tgtCiv.state!=='hiding'||Math.random()<.55){
     tacRtfHurtCiv(inc,B,R,t,tgtCiv,tgtCiv.state==='hiding'?'hiding':tgtCiv.role==='fight'?'fight':'exposed')}}
   else t.atkCivT=1.4}
  // 對正在對峙／交火的警組開槍還擊（非常低機率造成警員負傷）
  const opp=R.pol.find(p=>p.f===t.f&&(p.state==='engage'||p.state==='standoff')&&p.tgtC===t.c);
  if(opp){
   t.fireT=(t.fireT||1.2)-dt;
   if(t.fireT<=0){
    t.fireT=t.state==='pinned'?(1.05+Math.random()*1.15):(.65+Math.random()*.75);
    const tp=tacRtfPos(B,t),pp=tacRtfPos(B,opp);
    R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:pp[0]+(Math.random()-.5)*.16,y1:pp[1]+(Math.random()-.5)*.16,fromPol:0,tier:'threat',t:.28,maxT:.28});
    tacRtfHurtPol(inc,B,R,opp,false)}}}
 return dirty}

function tacRtfThreatMove(inc,B,R,t,dt){
 t.mvT-=dt*(t.state==='pinned'?.25:1);
 if(t.mvT>0)return false;
 t.mvT=t.mobile?tacRint(12,19):tacRint(22,34);
 const N=B.L.N,lowHp=t.hp<.55,polF=R.pol.filter(p=>p.f===t.f);
 // 未被目視且身在房間：躲進桌下／櫃內等死角（低血量或警力逼近時更傾向躲藏）
 if(!t.seen&&N[t.c].ty==='room'&&R.pol.length){
  const pH=(t.mobile?.2:.38)+(lowHp?.25:0)+(polF.length?.12:0);
  if(Math.random()<pH){
   t.hide=1;t.hideT=tacRint(24,46);t.hideSpot=TAC_RTF_HIDE[Math.floor(Math.random()*TAC_RTF_HIDE.length)];t.state='active';
   return false}}
 const adj=tacAdj(B,t.f,t.c).filter(([nf,nc])=>nf===t.f&&!R.pol.some(p=>p.f===nf&&p.c===nc));
 if(!adj.length||(!lowHp&&t.state==='pinned'))return false;
 let pick=null,mode='move';
 if(lowHp&&polF.length){
  // 戰術撤退：挑離警力最遠（房間加分）的相鄰空間
  let best=-1;
  for(const cand of adj){
   const pt=tacRtfCellPt(B,cand[1]);
   const s=Math.min(...polF.map(p=>Math.hypot(pt[0]-(p.vgx||0),pt[1]-(p.vgy||0))))+(N[cand[1]].ty==='room'?1.2:0);
   if(s>best){best=s;pick=cand;mode='retreat'}}}
 else if(polF.length&&adj.length>=2&&Math.random()<.42){
  // 繞背：挑一個沒有被警力正對盯住的相鄰空間
  const fl=adj.filter(cand=>!polF.some(p=>p.c===cand[1]||p.tgtC===cand[1]));
  if(fl.length){pick=fl[Math.floor(Math.random()*fl.length)];mode='flank'}}
 else if(t.mobile||Math.random()<.38)pick=adj[Math.floor(Math.random()*adj.length)];
 if(!pick)return false;
 const oldC=t.c;t.f=pick[0];t.c=pick[1];
 // 若嫌犯移入後正好貼近已入室的消防人員，加快其發現開火反應（形成熱區突變風險）
 if(B.sq.some(q=>tacIn(q)&&!q.down&&q.ty!=='robot'&&tacRtfNear(B,q,t.f,t.c)))t.atkSqT=Math.min(t.atkSqT||1.2,1.1);
 // 退入房間時可能反鎖房門，逼迫警方破門攻堅
 if(N[t.c].ty==='room'&&(mode==='retreat'||Math.random()<.35)){
  const ek=tacRtfEdge(t.f,oldC,t.c);
  if(!R.locks.has(ek)){R.locks.add(ek);if(t.seen)radio(inc,'警方指揮','通報：'+t.nm+'退入'+tacNm(B,t.f,t.c)+'並反鎖房門！特勤準備破門攻堅！')}}
 else if(t.seen)radio(inc,'警方指揮',mode==='flank'?'警戒！'+t.nm+'利用側門繞道移動至'+tacNm(B,t.f,t.c)+'，注意側翼與熱區變化！'
  :mode==='retreat'?t.nm+'遭火力壓制，正退守'+tacNm(B,t.f,t.c)+'！':'通報指揮中心：'+t.nm+'移動至'+tacNm(B,t.f,t.c)+'，注意熱區變動！');
 return true}

// 干擾：觸發火警警鈴、取下牆上滅火器朝警方噴灑乾粉（主要手段）、極少數持有煙霧彈
function tacRtfThreatDisrupt(inc,B,R,t,dt){
 if(t.disT===undefined)t.disT=tacRint(18,32);
 const pressed=R.pol.some(p=>tacRtfNear(B,p,t.f,t.c));
 t.disT-=dt*(pressed?1.6:1);
 if(t.disT>0)return;
 t.disT=tacRint(24,40);
 if(t.ext===undefined)t.ext=tacRint(1,2);   // 沿途可取得的建物滅火器數量
 const r=Math.random();
 if(t.ext>0&&R.smokes.length<3&&(pressed?r<.62:r<.3)){
  t.ext--;
  const tp=tacRtfPos(B,t);
  R.smokes.push({kind:'ext',f:t.f,c:t.c,t:15,maxT:15});
  R.sprays.push({f:t.f,x:tp[0],y:tp[1],ang:t.ang||0,tid:t.id,t:2.6,maxT:2.6});
  for(const p of R.pol)if(tacRtfNear(B,p,t.f,t.c))p.blindT=5;
  radio(inc,'警方指揮','警戒！'+(t.seen?t.nm+'於'+tacNm(B,t.f,t.c):'嫌犯')+'取下建物滅火器朝警方噴灑乾粉，現場粉塵瀰漫視線受阻！')}
 else if(!R.alarmT&&r<.55){
  R.alarmT=18;
  radio(inc,'警方指揮','干擾通報：嫌犯刻意按下火警發信機觸發警鈴混淆視聽（現場確認無火煙）！')}
 else if(R.mode==='standoff'&&!t.nade&&r>.97){
  t.nade=1;
  R.smokes.push({kind:'smoke',f:t.f,c:t.c,t:26,maxT:26});
  radio(inc,'警方指揮','警戒！'+(t.seen?t.nm+'於'+tacNm(B,t.f,t.c):'嫌犯')+'投擲煙霧彈掩護（研判事前預謀準備），視線受阻！')}}

// 自主警力行動：圍堵→情報→搜索（含進房搜索躲藏者）→破門震撼彈攻堅→交火壓制＋護衛 RTF＋冷區員警急救搬運
function tacRtfPolice(inc,B,R,activeT,ex,hasSpec,dt){
 const dmg=new Map();
 // 每幀只算一次：暖區是否有傷患、留守冷區的員警、尚無人處理的冷區傷患
 const hasWarmVic=B.cells.some(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm');
 const reserve=hasWarmVic&&R.pol.length>=2?R.pol.find(x=>!x.rtfQ&&x.tier==='patrol'):null;
 for(const p of R.pol){
  const cfg=TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol;
  if(p.blindT>0)p.blindT=Math.max(0,p.blindT-dt);
  if(p.supT>0)p.supT=Math.max(0,p.supT-dt);
  if(p.state!=='search')p.srT=0;
  tacRtfNotify(inc,B,R,p);
  if(p.rtfQ){tacRtfEscort(inc,B,R,p,activeT);continue}
  if(p.carry>0){tacRtfCarryOut(inc,B,p,ex,dt,'cordon','已將冷區傷患搬運出建物交由現場救護人員接手！');continue}
  // 留 1 組員警在冷區入口：協助冷區傷患，並作為 RTF 編成的待命警力
  if(p===reserve){
   const cv=B.cells.find(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='cold'&&!B.sq.some(q=>!q.down&&q.f===x.f&&q.c===x.c));
   p.tgtF=-1;p.tgtC=-1;
   if(cv){
    p.state='aid';p.tgtK=cv.f*B.W+cv.c;
    if(p.f===cv.f&&p.c===cv.c)tacRtfAid(inc,B,p,cv,dt,'完成冷區'+tacNm(B,cv.f,cv.c)+'傷患止血，正搬運往出口！');
    else tacRtfWalk(B,p,cv.f,cv.c,dt)}
   else{p.state='cordon';if(p.f!==ex.f||p.c!==ex.c)tacRtfWalk(B,p,ex.f,ex.c,dt)}
   continue}
  // 對峙模式且情資尚未完成：一般員警維持圍堵封鎖，不盲目突入
  if(R.mode==='standoff'&&R.intel<100&&p.tier==='patrol'){p.state=R.phase==='intel'?'intel':'cordon';p.tgtF=-1;p.tgtC=-1;continue}
  tacRtfHunt(inc,B,R,p,cfg,activeT,hasSpec,dmg,dt)}
 return dmg}

// 護衛中的警組：緊跟所屬 RTF 消防組；威脅突入時待察覺反應（非瞬間全知）後火力掩護其急撤回冷區
function tacRtfEscort(inc,B,R,p,activeT){
 const q=B.sq.find(x=>x.u===p.rtfQ);
 if(!q||q.down||!q.rtfLock||q.f<0&&q.rtfPh==='out'){p.rtfQ=null;p.state='cordon';return}
 p.state='escort';p.tgtF=-1;p.tgtC=-1;
 if(q.f>=0){p.f=q.f;p.c=q.c}
 const nearT=activeT.find(t=>!t.hide&&tacRtfNear(B,{f:q.f,c:q.c},t.f,t.c));
 // 若 RTF 尚在熱區突變察覺延遲初期（> 0.6s），警組亦須短暫反應，避免瞬間無敵消弭突變風險
 if(nearT&&q.rtfPh!=='out'&&q.rtfPh!=='retreat'&&(!(q.hotLagT>0)||q.hotLagT<=0.6)){
  q.hotLagT=0;q.hotLagMax=0;
  tacRtfRevealZone(B,q.f,q.c);tacRtfRevealZone(B,nearT.f,nearT.c);
  q.rtfPh='retreat';q.tf=-1;q.tc=0;nearT.state='pinned';
  const pp=tacRtfPos(B,p),tp=tacRtfPos(B,nearT);
  R.shots.push({f:p.f,pid:p.id,mi:0,x0:pp[0],y0:pp[1],x1:tp[0],y1:tp[1],fromPol:1,tier:p.tier,t:.24,maxT:.24});
  radio(inc,p.cs,'威脅突入迫近暖區！火力掩護 '+q.cs+' 緊急撤回冷區！')}}

// 追緝最近的威脅：已目視直追；未目視先到最後目擊位置（LKP）進房搜索，沒有再往相鄰空間推進
function tacRtfHunt(inc,B,R,p,cfg,activeT,hasSpec,dmg,dt){
 let bestT=null,bestD=999,bestP=null,goal=null;
 for(const t of activeT){
  const gf=t.seen?t.f:t.lkpF,gc=t.seen?t.c:t.lkpC;
  const pt=tacPath(B,p.f,p.c,gf,gc);
  if(pt.length<bestD){bestD=pt.length;bestT=t;bestP=pt;goal=[gf,gc]}}
 if(!bestT)return;
 p.tgtF=goal[0];p.tgtC=goal[1];
 // 抵達 LKP 卻未目視：進房搜索（手電筒逐一檢查桌下、櫃內等死角）
 if(!bestT.seen&&bestD===0){
  p.state='search';p.brT=0;
  p.srT=(p.srT||0)+dt*(p.blindT>0?.6:1);
  if(p.srT<(TAC_POL_SRCH[p.tier]||4))return;
  p.srT=0;
  const k=p.f*B.W+p.c;R.srchd.set(k,S.t);
  if(bestT.hide&&bestT.f===p.f&&bestT.c===p.c){tacRtfFound(inc,B,R,p,bestT);return}
  // 這裡沒人：往相鄰、近期沒搜過的空間推進（偏向嫌犯實際方向，以免無止境亂搜）
  const adj=tacAdj(B,p.f,p.c).filter(a=>a[0]>=0);
  if(!adj.length)return;
  const fresh=adj.filter(a=>!(S.t-(R.srchd.get(a[0]*B.W+a[1])||-999)<40));
  const toward=tacPath(B,p.f,p.c,bestT.f,bestT.c)[0];
  const nx=toward&&(Math.random()<.6||!fresh.length)?toward:(fresh.length?fresh:adj)[Math.floor(Math.random()*(fresh.length?fresh:adj).length)];
  bestT.lkpF=nx[0];bestT.lkpC=nx[1];
  radio(inc,p.cs,tacNm(B,p.f,p.c)+'搜索完畢無發現，推進搜索'+tacNm(B,nx[0],nx[1])+'。');
  return}
 if(bestT.seen&&tacRtfNear(B,p,bestT.f,bestT.c)){
  // 門遭反鎖：一般員警對峙等待特勤；霹靂／NPASOG 破門＋震撼彈突入
  const lk=tacRtfEdge(p.f,p.c,bestT.c);
  if(p.c!==bestT.c&&R.locks.has(lk)){
   if(p.tier==='patrol'){p.state='standoff';return}
   p.state='breach';p.brT=(p.brT||0)+dt;
   if(p.brT>=(p.tier==='npasog'?1.8:2.5)){
    p.brT=0;R.locks.delete(lk);
    bestT.stunT=3.8;bestT.state='pinned';
    const tp=tacRtfPos(B,bestT);
    R.flashes.push({f:bestT.f,x:tp[0],y:tp[1],t:.75,maxT:.75});
    radio(inc,p.cs,'破門成功！投擲震撼彈突入'+tacNm(B,bestT.f,bestT.c)+'攻堅！')}
   return}
  p.brT=0;
  const standoff=R.mode==='standoff'&&p.tier==='patrol'&&!hasSpec;
  p.state=standoff?'standoff':'engage';
  if(p.supT>0)return;   // 遭突襲壓制：短暫無法還擊
  const mult=(standoff?.45:1)*(tacRtfObscured(R,bestT.f,bestT.c)?.55:1)*(p.blindT>0?.5:1);
  dmg.set(bestT.id,(dmg.get(bestT.id)||0)+cfg.atk*mult*(1+p.n*.06));
  if(bestT.state==='active'&&cfg.pin>=.55)bestT.state='pinned';
  p.fireT-=dt;
  if(p.fireT<=0){
   p.fireT=(standoff?(1.6+Math.random()*1.3):p.tier==='npasog'?(.35+Math.random()*.35):p.tier==='swat'?(.48+Math.random()*.42):(.85+Math.random()*.7))*(p.blindT>0?1.6:1);
   const pp=tacRtfPos(B,p),tp=tacRtfPos(B,bestT),bursts=p.tier==='patrol'?1:2;
   let mi=Math.floor(Math.random()*Math.min(p.n,p.tier==='swat'?3:2));if(p.tier==='swat'&&mi===0&&p.n>1)mi=1;   // 霹靂盾牌手不開槍
   for(let bi=0;bi<bursts;bi++)R.shots.push({f:p.f,pid:p.id,mi,x0:pp[0],y0:pp[1],
    x1:tp[0]+(Math.random()-.5)*.14,y1:tp[1]+(Math.random()-.5)*.14,fromPol:1,tier:p.tier,t:.24+bi*.08,maxT:.24+bi*.08});
   p.recT=.12;p.recI=mi;
   if(S.t-(R.lastComT||0)>=14){
    R.lastComT=S.t;
    radio(inc,p.cs,standoff?'與'+bestT.nm+'於'+tacNm(B,bestT.f,bestT.c)+'外持槍對峙警戒中，已封鎖通道待特勤到場！':'於'+tacNm(B,bestT.f,bestT.c)+'與'+bestT.nm+'駁火壓制中，持續火力牽制！')}}
  return}
 p.brT=0;p.state='advance';
 if(bestP&&bestP.length){p.mt-=dt;if(p.mt<=0){p.f=bestP[0][0];p.c=bestP[0][1];p.mt=cfg.spd}}}

// 搜出躲藏的嫌犯：有機會先遭對方突襲開槍（員警較容易被突襲）
function tacRtfFound(inc,B,R,p,t){
 t.hide=0;t.seen=1;t.seenBy='contact';t.lkpF=t.f;t.lkpC=t.c;t.state='active';t.mvT=Math.max(t.mvT,6);
 const tp=tacRtfPos(B,t);
 R.marks.push({f:t.f,x:tp[0],y:tp[1],txt:'躲藏處：'+(t.hideSpot||'死角'),t:8,maxT:8});
 if(Math.random()<(p.tier==='patrol'?.45:.22)){
  p.supT=2.5;
  const pp=tacRtfPos(B,p);
  for(let i=0;i<3;i++)R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:pp[0]+(Math.random()-.5)*.2,y1:pp[1]+(Math.random()-.5)*.2,fromPol:0,tier:'threat',t:.22+i*.1,maxT:.22+i*.1});
  radio(inc,p.cs,'遭突襲！'+t.nm+'躲在'+tacNm(B,t.f,t.c)+(t.hideSpot||'')+'突然開火，組員就掩蔽回擊！');
  tacRtfHurtPol(inc,B,R,p,true)}
 else radio(inc,p.cs,'搜索發現'+t.nm+'躲藏於'+tacNm(B,t.f,t.c)+(t.hideSpot||'')+'！持槍喝令壓制中！');
 tacEvt(inc,B,'milestone','警方搜出躲藏的嫌犯')}

// 結算警方火力對威脅的壓制與排除
function tacRtfResolve(inc,B,R,activeT,dmg,dt){
 let down=false;
 for(const t of activeT){
  const d=dmg.get(t.id)||0;
  if(d>0){
   t.state='pinned';t.hp=Math.max(0,t.hp-dt*d);
   if(t.hp<=0){
    t.state='down';t.hide=0;down=true;
    radio(inc,'警方指揮',t.nm+'（'+tacNm(B,t.f,t.c)+'）已遭警方開火壓制制伏！');
    tacEvt(inc,B,'milestone',t.nm+'已遭制伏')}}
  else if(t.state==='pinned'&&!(t.stunT>0))t.state='active'}
 if(down)tacRtfZones(B,true)}

// 威脅全數排除後：員警急救搬運，霹靂／NPASOG 逐室清場
function tacRtfClearPhase(inc,B,R,ex,dt){
 if(!R.cleared){
  R.cleared=1;tacRtfZones(B,true);
  radio(inc,'警方指揮','所有武裝威脅已排除！霹靂／NPASOG 持續逐室清場排除殘餘威脅，員警協助現場傷患急救與搬運，消防救護全面進場！');
  tacEvt(inc,B,'milestone','警方排除威脅，進入逐室清場與救援階段');
  for(const q of B.sq)if(q.rtfLock)tacRtfUnlock(inc,B,q,'威脅已排除，解除 RTF 隨警鎖控，恢復由消防指揮。',false);
  for(const p of R.pol){p.rtfQ=null;p.tgtF=-1;p.tgtC=-1;p.tgtK=null;p.swT=0;p.srT=0;if(!p.carry)p.state='clear'}}
 for(const p of R.pol){
  const cfg=TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol;
  tacRtfNotify(inc,B,R,p);
  if(p.carry>0){tacRtfCarryOut(inc,B,p,ex,dt,'clear','已將民眾搬運出建物交由現場救護人員接手！');continue}
  // 員警：優先對傷患急救搬運（特勤專注清場）
  if(p.tier==='patrol'){
   let bestV=null,bestD=999;
   for(const x of B.cells){
    if(x.vic<=0)continue;
    const k=x.f*B.W+x.c;
    if(R.pol.some(o=>o!==p&&o.tgtK===k&&(o.state==='aid'||o.state==='carry')))continue;
    if(B.sq.some(q=>!q.down&&(q.task==='search'||q.task==='rtf')&&q.f===x.f&&q.c===x.c))continue;
    const same=x.f===p.f&&x.c===p.c,pt=same?null:tacPath(B,p.f,p.c,x.f,x.c);
    if(!same&&!pt.length)continue;
    const d=same?0:pt.length;if(d<bestD){bestD=d;bestV=x}}
   if(bestV){
    const vk=bestV.f*B.W+bestV.c;
    p.tgtK=vk;p.state='aid';p.swT=0;
    if(bestD===0){
     if(p.aidNotified!==vk){p.aidNotified=vk;radio(inc,p.cs,'於'+tacNm(B,bestV.f,bestV.c)+'對倒地民眾實施現場止血急救，隨後搬運出建物！')}
     tacRtfAid(inc,B,p,bestV,dt,'完成'+tacNm(B,bestV.f,bestV.c)+'傷患急救包紮，正將民眾搬運往出口交給救護！')}
    else{p.aidT=0;tacRtfWalk(B,p,bestV.f,bestV.c,dt)}
    continue}}
  if(!R.sweepDone){
   let tgt=null;
   if(p.tgtK!==null&&!R.swept.has(p.tgtK)){const cx=tacCel(B,Math.floor(p.tgtK/B.W),p.tgtK%B.W);if(cx&&cx.ty==='room')tgt={x:cx,k:p.tgtK}}
   if(!tgt)tgt=tacRtfPickSweep(B,R,p);
   if(tgt){
    p.tgtK=tgt.k;p.state='sweep';
    if(p.f===tgt.x.f&&p.c===tgt.x.c){
     p.swMax=p.tier==='npasog'?2.1:p.tier==='swat'?2.9:3.6;
     p.swT+=dt;
     if(p.swT>=p.swMax){
      p.swT=0;R.swept.add(tgt.k);p.tgtK=null;tgt.x.srch=Math.max(tgt.x.srch,1);
      if(tgt.x.vic>0&&p.tier!=='patrol')radio(inc,p.cs,tacNm(B,tgt.x.f,tgt.x.c)+'清場無殘餘威脅，屋內有 '+tgt.x.vic+' 名傷患交由員警與救護處置，本組繼續推進清場！');
      if(R.swept.size>=R.sweepTot){
       R.sweepDone=1;
       radio(inc,'警方指揮','全棟 '+R.sweepTot+' 處空間已逐室清場完畢，確認各角落均無殘餘威脅！');
       tacEvt(inc,B,'milestone','警方全棟逐室清場淨空')}}}
    else{p.swT=0;tacRtfWalk(B,p,tgt.x.f,tgt.x.c,dt)}
    continue}}
  p.state='clear';p.swT=0;p.tgtK=null}}

// ===== 能力檢查、拒絕規則與下令 =====
function tacSc6Can(B,q,k,f,c){
 if(q.rtfLock)return'該組正由警方護衛執行 RTF 任務，暫時不受消防單獨控制';
 if(q.ty==='boat'){
  if(k==='exit'||k==='idle')return'';
  if(k==='bsrch'){
   if(f!==undefined&&f>=0&&!B.L.N[c].water&&!B.L.N[c].launch)return'請選擇水域格子執行水面搜救';
   return''}
  return'救生艇僅能執行「水面搜救」或撤離返岸'}
 if(k==='bsrch')return'只有救生艇可以執行水面搜救';
 if(k==='throw'){
  if(!B.water)return'此現場非水域救助';
  if(q.ty==='robot'||q.ty==='ladder')return'該組無法執行拋繩救援';
  if(f!==undefined&&f>=0){
   const x=tacCel(B,0,c);
   if(!B.L.N[c].water)return'請選擇水域格子執行拋繩救援';
   if(tacWAdjShore(B,c)===null)return'該水域距離岸邊過遠，拋繩無法觸及，請派救生艇或先架設橫渡繩索';
   if(x&&x.sub)return'水下失聯者無法岸際拋繩，請派救生艇執行水面搜救'}
  return''}
 if(k==='trv'){
  if(!B.water)return'此現場非水域救助';
  if(q.ty!=='resc'&&!q.usar&&q.ty!=='pump')return'須由救助組或幫浦組架設橫渡繩索';
  if(f!==undefined&&f>=0){
   const n=B.L.N[c];
   if(!n.bar&&!n.tetra)return'橫渡繩索須以沙洲或消波塊為錨點目標';
   if(tacCel(B,0,c).rope)return'該處已架設橫渡繩索'}
  return''}
 if(k==='rtf'){
  if(!B.rtf)return'此現場非高危 RTF 情境';
  if(B.rtf.cleared)return'現場威脅已排除，可直接進行一般搜救';
  if(q.ty==='robot'||q.ty==='ladder'||q.ty==='boat')return'該組無法編成 RTF';
  if(f!==undefined&&f>=0){
   const z=tacRtfKnownZone(B,f,c);
   if(z==='hot')return'該區域為已知熱區（威脅活動中），RTF 僅能進入暖區';
   if(z==='cold')return'該區域為冷區，可直接搜救不須編成 RTF'}
  const avail=B.rtf.pol.find(p=>!p.rtfQ);
  if(!avail)return'目前現場警力皆在護衛中，請等候增援警力到場或現有 RTF 返回冷區';
  return''}
 return null}

function tacSc6Refuse(B,q,k,f,c,rt){
 if(B.water&&q.ty!=='boat'&&k!=='exit'&&k!=='throw'&&k!=='trv'){
  if(!tacWCanLand(B,c))return'拒絕：'+tacNm(B,0,c)+'為深水／急流不可徒步涉水，請派遣救生艇（水面搜救）、岸際拋繩救援，或先架設橫渡繩索';
  const s0=q.f>=0?q.c:(B.ents[0]?B.ents[0].c:0);
  if(s0!==c&&!tacSc6Path(B,0,s0,0,c,(ff,cc)=>tacWCanLand(B,cc)).length)
   return'拒絕：前往'+tacNm(B,0,c)+'須經過深水／急流不可徒步涉水，請派遣救生艇或先架設橫渡繩索'}
 if(B.rtf&&!B.rtf.cleared&&k!=='exit'&&k!=='rtf'&&k!=='rit'&&k!=='stage'){
  // 消防編組會拒絕進入「已知的」熱區與暖區；若剛因嫌犯移動變熱區而尚未同步情資，將於推進後 2~4 秒察覺並急撤
  const hot=rt.find(p=>tacRtfKnownZone(B,p[0],p[1])==='hot');
  if(hot)return'拒絕：'+tacNm(B,hot[0],hot[1])+'為已知高危熱區（威脅活動中），消防人員不得進入，須由警方先行壓制排除';
  const warm=rt.find(p=>tacRtfKnownZone(B,p[0],p[1])==='warm');
  if(warm)return'拒絕：'+tacNm(B,warm[0],warm[1])+'為暖區仍有潛在威脅，請下達「編成 RTF」由警方護衛進入，或待警方排除威脅後再搜救'}
 return''}

function tacSc6Order(inc,B,q,k,f,c,quiet){
 if(k==='rtf'){
  const R=B.rtf;if(!R||R.cleared)return false;
  // 挑選優先待命（cordon）且未護衛的警組，其次任何未護衛警組
  const pol=R.pol.find(p=>!p.rtfQ&&p.state==='cordon')||R.pol.find(p=>!p.rtfQ);
  if(!pol){if(!quiet)tacNo(inc,q,'目前無可用警力可護衛 RTF，請待警方增援或現有 RTF 返隊');return false}
  // 若使用者未指明格子或目標為冷區，自動鎖定最近的已知暖區傷患格
  let tf=f,tc=c;
  if(tf===undefined||tf<0||tacRtfKnownZone(B,tf,tc)!=='warm'){
   const wv=B.cells.find(x=>x.vic>0&&tacRtfKnownZone(B,x.f,x.c)==='warm');
   if(!wv){if(!quiet)tacNo(inc,q,'暖區目前沒有待救傷患');return false}
   tf=wv.f;tc=wv.c}
  q.prev=null;q.wk=0;q.task='rtf';q.tf=tf;q.tc=tc;q.rtfLock=1;q.rtfPol=pol.id;q.rtfPh='in';q.rtfT=0;
  q.ent=q.f<0?tacBestEnt(B,q.side,tf,tc,false):null;
  pol.rtfQ=q.u;pol.state='escort';
  if(q.f>=0){pol.f=q.f;pol.c=q.c}
  if(!quiet){
   radio(inc,q.cs,'與警方 '+pol.cs+'（'+pol.nm+' '+pol.n+'人）編成 RTF 進入'+tacNm(B,tf,tc)+'救援（隨警任務期間暫時由警方節奏控制）。');
   tacEvt(inc,B,'milestone',q.cs+' 編成 RTF 隨警進場')}
  return true}
 if(k==='throw'){
  const shoreC=tacWAdjShore(B,c);
  if(shoreC===null){if(!quiet)tacNo(inc,q,'該水域距離岸邊過遠，無法岸際拋繩');return false}
  q.prev=null;q.wk=0;q.task='throw';q.tf=0;q.tc=shoreC;q.wTgt=c;q.wP=0;q.ent=q.f<0?(B.ents[0]||null):null;
  if(!quiet)radio(inc,q.cs,'前往岸際'+tacNm(B,0,shoreC)+'對'+tacNm(B,0,c)+'實施拋繩救援。');
  return true}
 if(k==='trv'){
  const shoreC=tacWAdjShore(B,c);
  const anchor=shoreC!==null?shoreC:(B.L.N.find(n=>n.shore&&!n.lane)||B.L.N[B.ents[0].c]).c;
  q.prev=null;q.wk=0;q.task='trv';q.tf=0;q.tc=anchor;q.wTgt=c;q.wP=0;q.ent=q.f<0?(B.ents[0]||null):null;
  if(!quiet)radio(inc,q.cs,'前往'+tacNm(B,0,anchor)+'架設橫渡繩索至'+tacNm(B,0,c)+'。');
  return true}
 return null}

// ===== 任務執行（bsrch / throw / trv / rtf） =====
function tacSc6Task(inc,B,q,k,cl,dt){
 if(k==='bsrch'){
  if(!cl)return;
  // 若已載滿 2 名或目標格沒人且車上有人：直接開回北岸交接
  if((q.bCarry&&q.bCarry.length>=2)||(q.bCarry&&q.bCarry.length>0&&!cl.vic)){
   q.tf=-1;q.tc=0;q.task='exit';return}
  // 偵測周圍水下失聯者（噴流推進艇可快速貼近並安全打撈）
  const bSpd=q.vcfg&&q.vcfg.boatSpd?q.vcfg.boatSpd:1;
  for(const mc of [cl.c].concat(B.L.N[cl.c].nb)){
   const y=tacCel(B,0,mc);
   if(y&&y.sub){
    q.wP=(q.wP||0)+dt*(mc===cl.c?.22:.12)*bSpd;
    if(q.wP>=1){
     q.wP=0;y.sub=0;y.hid=0;y.rep=1;
     radio(inc,q.cs,'水面／水下搜救發現失聯者於'+tacNm(B,0,mc)+'，立刻拉上救生艇！');
     tacEvt(inc,B,'milestone','救生艇尋獲水下失聯者');
     if(mc!==cl.c){q.tf=0;q.tc=mc;return}}}}
  if(cl.vic>0&&!cl.sub){
   q.wP=(q.wP||0)+dt*.34*bSpd*(q.vcfg&&q.vcfg.boatSafe?q.vcfg.boatSafe:1);
   if(q.wP>=1){
    q.wP=0;cl.vic--;
    q.bCarry=q.bCarry||[];q.bCarry.push({vh:cl.vh});
    if(!cl.vic){cl.sl=2;cl.srch=1;cl.drift=0}
    radio(inc,q.cs,'救生艇於'+tacNm(B,0,cl.c)+'拉起 1 名落水者（艇上 '+q.bCarry.length+' 名）'+(cl.vic?'，繼續搶救同處人員。':'，準備返岸交由救護後送。'));
    if(!cl.vic||q.bCarry.length>=2){q.tf=-1;q.tc=0;q.task='exit'}}}
  else if(!cl.vic&&!cl.sub){
   cl.sl=2;cl.srch=1;
   // 自動接續搜尋下一格有傷患或未搜深水格
   const nxt=B.cells.find(x=>x.vic>0&&B.L.N[x.c].water);
   if(nxt){q.tf=0;q.tc=nxt.c}
   else{q.tf=-1;q.tc=0;q.task='exit'}}
  return}

 if(k==='throw'){
  const tgt=tacCel(B,0,q.wTgt);
  if(!tgt||!tgt.vic||tgt.sub||tacWAdjShore(B,q.wTgt)===null){
   q.task='idle';q.tf=-1;q.tc=0;return}
  q.wP=(q.wP||0)+dt*(q.ty==='resc'||q.usar?.28:.2);
  if(q.wP>=1){
   q.wP=0;tgt.vic--;
   if(!tgt.vic){tgt.sl=2;tgt.srch=1;tgt.drift=0}
   q.carry=1;q.cvh=tgt.vh;q.task='carry';q.tf=-1;q.tc=0;
   radio(inc,q.cs,'岸際拋繩成功將'+tacNm(B,0,tgt.c)+'落水者拉回岸邊，護送至救護區！')}
  return}

 if(k==='trv'){
  const tgt=tacCel(B,0,q.wTgt);
  if(!tgt||tgt.rope){q.task='idle';return}
  q.wP=(q.wP||0)+dt*(q.ty==='resc'||q.usar?.16:.1);
  if(q.wP>=1){
   q.wP=0;tgt.rope=1;
   B.water.ropes.push({a:q.c,b:tgt.c});
   // 若中間隔了一格急流／碎浪也一併標記橫渡可通行
   for(const m of B.L.N[q.c].nb)if(B.L.N[m].nb.includes(tgt.c))tacCel(B,0,m).rope=1;
   radio(inc,q.cs,'橫渡繩索架設完成（'+tacNm(B,0,q.c)+' ⇄ '+tacNm(B,0,tgt.c)+'），人員可安全上島／上消波塊救援！');
   tacEvt(inc,B,'milestone','橫渡繩索系統架設完成');
   if(tgt.vic>0){q.task='search';q.tf=0;q.tc=tgt.c}else q.task='idle'}
  return}

 if(k==='rtf'){
  if(!B.rtf||B.rtf.cleared){tacRtfUnlock(inc,B,q,'現場已安全，解除 RTF 鎖控。',false);return}
  if(q.rtfPh==='retreat'||q.rtfPh==='out'){q.tf=-1;q.tc=0;return}
  if(!cl)return;
  // 若此格已知為熱區且不在突變延遲中才直接撤退；剛由暖區突變為熱區時交由 tacRtfSquadHotDelay 經 2~4 秒辨識延遲再急撤
  if(tacRtfZone(B,cl.f,cl.c)==='hot'&&tacRtfKnownZone(B,cl.f,cl.c)==='hot'&&!(q.hotLagT>0)){
   q.rtfPh='retreat';q.tf=-1;q.tc=0;
   radio(inc,q.cs,'目標區域已轉為熱區，隨警急撤回冷區！');return}
  if(cl.vic>0){
   q.rtfPh='treat';
   q.rtfT=(q.rtfT||0)+dt*(q.ty==='med'||q.usar?.38:.28);
   if(q.rtfT>=1){
    q.rtfT=0;cl.vic--;
    const vh=Math.min(1,cl.vh+.18); // 戰術止血帶與快速檢傷穩住傷勢
    if(!cl.vic){cl.sl=2;cl.srch=1}
    q.carry=1;q.cvh=vh;q.rtfPh='out';q.tf=-1;q.tc=0;
    radio(inc,q.cs,'暖區完成緊急止血處置，隨警將傷患搬運撤回冷區！')}}
  else{
   cl.sl=2;cl.srch=1;
   const nearW=B.cells.find(x=>x.vic>0&&tacRtfKnownZone(B,x.f,x.c)==='warm'&&x.f===cl.f);
   if(nearW){q.tf=nearW.f;q.tc=nearW.c;q.rtfPh='in'}
   else{q.rtfPh='out';q.tf=-1;q.tc=0}}
  return}}

// 戶外交接（救生艇靠岸卸載多名落水者 ＋ RTF 返抵冷區自動解除鎖控）
function tacSc6Outside(inc,B,q){
 if(q.bCarry&&q.bCarry.length){
  while(q.bCarry.length){
   const c0=q.bCarry.shift();
   if(typeof tacPatient==='function')tacPatient(inc,B,c0.vh,q.cs)}
  radio(inc,q.cs,'救生艇返抵岸邊，已將獲救人員交由救護組處置。');
  if(q.task==='exit')q.task='idle'}
 if(q.rtfLock&&q.f<0&&(q.rtfPh==='out'||q.rtfPh==='retreat'||q.task==='exit'||q.task==='idle')){
  tacRtfUnlock(inc,B,q,'RTF 任務完成返抵冷區，解除警方鎖控並恢復消防指揮權。',false)}}

// ===== 戰術 AI（SOP 自動模式支援水域與 RTF） =====
function tacSc6AI(inc,B,free,take,M){
 if(B.water){
  const vics=B.cells.filter(x=>x.vic>0);
  if(!vics.length)return;
  // 1) 救生艇自動水面搜救
  const boats=free.filter(q=>q.ty==='boat');
  for(const b of boats){
   const tgt=vics.find(x=>x.sub)||vics.find(x=>B.L.N[x.c].water&&!tacWCanLand(B,x.c))||vics[0];
   if(tgt&&tacOrder(inc,b,'bsrch',0,tgt.c,1)){take(b);radio(inc,b.cs,'救生艇下水執行水面搜救。')}}
  // 若有水下／離岸傷患且現場與在途都無救生艇，自動請求增援救生艇
  const needBoat=vics.some(x=>x.sub||(B.L.N[x.c].water&&tacWAdjShore(B,x.c)===null&&!B.L.N[x.c].bar&&!B.L.N[x.c].tetra));
  if(needBoat&&!B.reqBoat&&!B.sq.some(q=>q.ty==='boat')&&!S.units.some(u=>u.inc===inc.id&&u.code==='艇')){
   B.reqBoat=1;tacReinf(inc,B,'boat')}
  // 2) 沙洲／消波塊受困：架設橫渡繩索，或已架設時派人上去救
  for(const x of vics){
   const n=B.L.N[x.c];
   if((n.bar||n.tetra)&&!x.rope&&!B.sq.some(q=>q.task==='trv'&&q.wTgt===x.c)){
    const r=free.find(q=>q.ty==='resc'||q.usar||q.ty==='pump');
    if(r&&tacOrder(inc,r,'trv',0,x.c,1)){take(r);continue}}
   if((n.bar||n.tetra)&&x.rope&&!B.sq.some(q=>q.task==='search'&&q.tc===x.c)){
    const r=free.find(q=>q.ty!=='boat'&&q.ty!=='robot'&&q.ty!=='ladder');
    if(r&&tacOrder(inc,r,'search',0,x.c,1)){take(r);continue}}
   // 3) 近岸漂流者：岸際拋繩救援
   if(!x.sub&&tacWAdjShore(B,x.c)!==null&&!B.sq.some(q=>q.task==='throw'&&q.wTgt===x.c)){
    const r=free.find(q=>q.ty!=='boat'&&q.ty!=='robot'&&q.ty!=='ladder');
    if(r&&tacOrder(inc,r,'throw',0,x.c,1))take(r)}}
  return}

 if(B.rtf){
  if(!B.rtf.cleared){
   // 暖區傷患：若有可用警力，自動編成 RTF 進場搶救（依已知情資區劃決策）
   const wVics=B.cells.filter(x=>x.vic>0&&tacRtfKnownZone(B,x.f,x.c)==='warm');
   for(const x of wVics){
    if(B.sq.some(q=>q.task==='rtf'&&q.tf===x.f&&q.tc===x.c))continue;
    if(!B.rtf.pol.some(p=>!p.rtfQ))break;
    const r=free.find(q=>q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat'&&!q.rtfLock);
    if(r&&tacOrder(inc,r,'rtf',x.f,x.c,1))take(r)}
   // 冷區傷患可直接搜救
   const cVics=B.cells.filter(x=>x.vic>0&&tacRtfKnownZone(B,x.f,x.c)==='cold');
   for(const x of cVics){
    if(B.sq.some(q=>q.task==='search'&&q.tf===x.f&&q.tc===x.c))continue;
    const r=free.find(q=>q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat'&&!q.rtfLock);
    if(r&&tacOrder(inc,r,'search',x.f,x.c,1))take(r)}}
  else{
   // 威脅排除後：全面搜救剩餘傷患
   const left=B.cells.filter(x=>x.vic>0);
   for(const x of left){
    if(B.sq.some(q=>q.task==='search'&&q.tf===x.f&&q.tc===x.c))continue;
    const r=free.find(q=>q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat');
    if(r&&tacOrder(inc,r,'search',x.f,x.c,1))take(r)}}}}

// ===== 結案條件、進度、提示、民眾問答 =====
function tacSc6ReadyDone(B){
 if(B.rtf&&B.rtf.threats.some(t=>t.state!=='down'))return false;
 if(B.rtf&&B.rtf.pol.some(p=>p.carry>0))return false;
 if(B.sq.some(q=>q.bCarry&&q.bCarry.length))return false;
 return true}

function tacSc6Prog(B){
 if(!B.rtf)return null;
 const totT=B.rtf.threats.length||1;
 const thP=B.rtf.threats.reduce((a,t)=>a+(t.state==='down'?1:1-t.hp),0)/totT;
 const vicP=B.vtot?Math.min(1,(B.resc+(B.tx||0)+(B.noTx||0))/(B.vtot*2)):1;
 return Math.min(.98,.55*thP+.45*vicP)}

function tacSc6Done(B){
 if(B.water)return'水域搜救完成，所有落水／受困人員均已救出並交由救護處置';
 if(B.rtf)return'警方已排除現場威脅，RTF 與消防搜救完成，所有傷患皆已後送';
 return''}

function tacSc6Hints(inc,B,add){
 if(B.water){
  const v=B.cells.filter(x=>x.vic>0);
  if(v.some(x=>x.sub)&&!B.sq.some(q=>q.ty==='boat'))add(0,'水下失聯者須由救生艇「水面搜救」搜尋，請點擊增援「救生艇」！');
  else if(v.some(x=>B.L.N[x.c].water&&tacWAdjShore(B,x.c)===null&&!B.L.N[x.c].bar&&!B.L.N[x.c].tetra)&&!B.sq.some(q=>q.ty==='boat'))add(1,'落水者位於深水／外海無法岸際拋繩，請加派救生艇。');
  if(B.water.mode==='swift'&&B.water.rise>.6)add(0,'溪水水位暴漲（'+Math.round(B.water.rise*100)+'%），沙洲即將淹沒！');
  if(v.some(x=>(B.L.N[x.c].bar||B.L.N[x.c].tetra)&&!x.rope))add(2,'沙洲／消波塊可由救助組架設「橫渡繩索」，或由救生艇接駁。');
  return}
 if(B.rtf){
  if(!B.rtf.cleared){
   const act=B.rtf.threats.filter(t=>t.state!=='down').length;
   add(0,'現場尚有 '+act+' 名武裝威脅活動中（紅色熱區嚴禁消防進入）；警力自主壓制中（'+B.rtf.pol.length+'/'+B.rtf.maxPol+' 組）。');
   if(B.cells.some(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm')&&B.rtf.pol.some(p=>!p.rtfQ))
    add(1,'暖區有待救傷患，可對消防組下達「編成 RTF」由警方武裝護衛進入急救後送。')}
  else if(B.cells.some(x=>x.vic>0))add(2,'警方已排除所有威脅，請派員全面入室搜救剩餘傷患。')}}

function tacSc6Civ(inc,B,k){
 if(B.water){
  if(k==='open')return B.water.mode==='fishing'?['浪突然打上來，釣客卡在消波塊回不來！','海流一直往外帶，不敢直接跳下去救。']:
   B.water.mode==='swift'?['上游突然山洪暴漲，溪水一下子就漲起來了！','有人卡在中間的沙洲上，還有人被沖走！']:
   B.water.mode==='diveacc'?['我們一起潛水，他剛才在標記點附近沒上來！','海面還看得到一點氣泡，流向往'+(B.water.dir>0?'東':'西')+'邊帶。']:
   ['有人落水了！水很深，水流往'+(B.water.dir>0?'東':'西')+'邊流！','剛才還在'+tacNm(B,0,B.water.lkp)+'附近看到人影。'];
  if(k==='who')return'落水／受困大概有 '+B.vtot+' 個人，請趕快救他們！';
  if(k==='fire'){B.ocKnown=1;return'剛才最後看到落水者在'+tacNm(B,0,B.water.lkp>=0?B.water.lkp:B.oc)+'附近，水流往'+(B.water.dir>0?'東':'西')+'帶！'}
  if(k==='gas')return'現場沒有化學品或瓦斯外洩，主要是水流湍急與失溫風險。';
  if(k==='lock')return'岸邊開放通行，沒有上鎖門禁；深水區域切勿徒步涉水。';
  if(k==='layout')return(B.water.roadSide==='s'?'南邊':'北邊')+'有道路和下水坡道可以讓救生艇下水。';
  return''}
 if(B.rtf){
  if(k==='open')return B.rtf.mode==='active'?['裡面有人持械隨機攻擊，大家都在往外逃！','好幾個人流血倒在裡面，不敢再進去！']:
   ['裡面有人拿武器跟警察對峙，還有人受傷在裡面！','警察已經封鎖入口了。'];
  if(k==='who')return'裡面大概還有 '+B.cells.reduce((a,x)=>a+x.vic,0)+' 個人受傷沒出來！';
  if(k==='fire'){B.ocKnown=1;const t=B.rtf.threats.find(x=>x.state!=='down');return!t?'警察說威脅已經制伏了。':t.hide?'剛才在'+tacNm(B,t.lkpF!==undefined?t.lkpF:t.f,t.lkpC!==undefined?t.lkpC:t.c)+'附近看到他，後來就不見了，可能躲起來了！':'剛才看到嫌犯在'+tacNm(B,t.f,t.c)+'一帶！'}
  if(k==='gas')return'沒有聽說有火或氣體外洩，主要是嫌犯持有武器。';
  if(k==='lock')return'入口由警方封鎖管制，沒有上鎖。';
  if(k==='layout')return'這棟共 '+(B.F-B.bf)+' 層樓，入口與樓梯可直接通行。';
  return''}
 return undefined}

// ===== 側欄狀態區塊 & 懸停資訊 =====
function tacSc6HTML(inc,B){
 if(B.water){
  const W=B.water,dirN=W.dir>0?'向東 →':'← 向西',flowN=W.flow>=.75?'急流':W.flow>=.5?'中強流':'緩流';
  const subN=B.cells.filter(x=>x.sub).length,ropeN=W.ropes.length;
  let h='<div class="tac-box" style="border-color:#2c7ea8"><div class="tac-bh" style="color:#7dd3fc">🌊 水域救助態勢</div>';
  h+='<div class="sub">流速：<b>'+flowN+'</b>（'+dirN+'）'+(W.mode==='swift'?'｜水位：<b>'+Math.round(W.rise*100)+'%</b>':'')+'</div>';
  if(subN)h+='<div class="sub" style="color:#fbbf24">⚠ 水下失聯待搜：'+subN+' 名（請派救生艇「水面搜救」）</div>';
  if(ropeN)h+='<div class="sub" style="color:#86efac">🪢 已架設橫渡繩索：'+ropeN+' 條</div>';
  h+='</div>';return h}
 if(B.rtf){
  const R=B.rtf,act=R.threats.filter(t=>t.state!=='down');
  const cnt={patrol:[0,0],swat:[0,0],npasog:[0,0]};
  let nEng=0,nSt=0,nSw=0,nAid=0;
  for(const p of R.pol){
   cnt[p.tier][0]++;cnt[p.tier][1]+=p.n;
   if(p.state==='engage')nEng++;
   else if(p.state==='standoff')nSt++;
   else if(p.state==='sweep')nSw++;
   else if(p.state==='aid'||p.state==='carry')nAid++}
  const locked=B.sq.filter(q=>q.rtfLock);
  const swN=R.swept?R.swept.size:0,swT=R.sweepTot||0;
  let h='<div class="tac-box" style="border-color:'+(R.cleared?'#2e7d57':'#c94b6b')+'"><div class="tac-bh" style="color:'+(R.cleared?'#86efac':'#fda4af')+'">🛡️ 高危 RTF 聯合戒護</div>';
  h+='<div class="sub">威脅狀態：'+(R.cleared?'<b style="color:#86efac">全數排除（冷區開放）</b>':'<b style="color:#fb7185">'+act.length+' 名活動中</b>（'+act.map(t=>t.seen?tacNm(B,t.f,t.c)+(t.state==='pinned'?'・壓制中':''):'LKP '+tacNm(B,t.lkpF!==undefined?t.lkpF:t.f,t.lkpC!==undefined?t.lkpC:t.c)+'・未目視').join('、')+'）')+'</div>';
  if(R.cleared&&swT)h+='<div class="sub" style="color:'+(R.sweepDone?'#86efac':'#93c5fd')+';margin-top:2px">🔍 逐室清場：<b>'+(R.sweepDone?'全棟已淨空（'+swT+'/'+swT+'）':swN+' / '+swT+' 室（特勤清場中）')+'</b></div>';
  h+='<div class="sub" style="margin-top:3px">自主警力（'+R.pol.length+'/'+R.maxPol+' 組，警方自動調度）：</div>';
  h+='<div class="sub" style="color:#93c5fd">・員警：'+cnt.patrol[0]+' 組（'+cnt.patrol[1]+'人）　霹靂：'+cnt.swat[0]+' 組（'+cnt.swat[1]+'人）　NPASOG：'+cnt.npasog[0]+' 組（'+cnt.npasog[1]+'人）</div>';
  const actBits=[];
  if(nEng)actBits.push('交火 '+nEng);if(nSt)actBits.push('對峙 '+nSt);if(nSw)actBits.push('清場 '+nSw);if(nAid)actBits.push('急救搬運 '+nAid);
  if(actBits.length)h+='<div class="sub" style="color:#cbd5e1;margin-top:2px">現場動作：'+actBits.join('｜')+'</div>';
  if(R.civs&&R.civs.length){
   const nRun=R.civs.filter(c=>c.state==='active'&&c.role==='run').length;
   const nHide=R.civs.filter(c=>c.state==='hiding').length;
   const nFgt=R.civs.filter(c=>c.state==='fighting').length;
   const cBits=[];
   if(nRun)cBits.push('🏃逃離 '+nRun);if(nHide)cBits.push('🫣躲藏 '+nHide);if(nFgt)cBits.push('✊反擊 '+nFgt);
   if(R.civEscaped)cBits.push('✓疏散 '+R.civEscaped);
   if(cBits.length)h+='<div class="sub" style="color:#a7f3d0;margin-top:2px">民眾動態：'+cBits.join('｜')+'</div>'}
  if(R.polWounded||R.ffWounded){
   const wBits=[];
   if(R.polWounded)wBits.push('警員負傷 '+R.polWounded);
   if(R.ffWounded)wBits.push('消防負傷 '+R.ffWounded);
   h+='<div class="sub" style="color:#fca5a5;margin-top:2px">⚠ 執勤負傷：'+wBits.join('｜')+'</div>'}
  if(locked.length)h+='<div class="sub" style="color:#fde047;margin-top:3px">🔒 RTF 隨警任務中：'+locked.map(q=>q.cs).join('、')+'</div>';
  h+='</div>';return h}
 return''}

const TAC_POL_ST={cordon:'圍堵警戒',intel:'情資蒐集',advance:'搜索推進',search:'進房搜索',standoff:'持槍對峙',breach:'破門攻堅',engage:'交火壓制',escort:'RTF 護衛',sweep:'逐室清場',aid:'現場急救',carry:'搬運傷患',clear:'淨空警戒'};
const TAC_POL_PH={cordon:'圍堵封鎖',intel:'情資蒐集',search:'戰術搜索',assault:'破門攻堅',sweep:'逐室淨空'};

function tacSc6Rows(B,x){
 const out=[];
 if(B.water){
  const n=B.L.N[x.c];
  out.push(['地形　'+(n.water?(n.bar?'溪中沙洲（水域）':n.tetra?'消波塊群（水域）':'水域・'+TAC_RK[n.kind].n):'乾燥岸際'),'#7dd3fc']);
  if(x.rope)out.push(['橫渡繩索　已架設（人員可安全通行）','#86efac']);
  if(x.sub)out.push(['水下目標　LKP 失聯點（須救生艇水面搜救）','#fbbf24']);
  if(x.drift)out.push(['水流漂移　落水者隨水流漂移中','#fbbf24'])}
 if(B.rtf){
  const z=tacRtfZone(B,x.f,x.c);
  out.push(['安全區域　'+(z==='hot'?'🔴 熱區（威脅活動・禁入）':z==='warm'?'🟡 暖區（須編成 RTF 隨警進入）':'🟢 冷區（可一般搜救）'),z==='hot'?'#fb7185':z==='warm'?'#fbbf24':'#86efac']);
  if(B.rtf.swept&&B.rtf.swept.has(x.f*B.W+x.c))out.push(['警方清場　✓ 已逐角搜索確認淨空','#86efac']);
  if(x.polRep&&x.vic>0)out.push(['警方通報　已通報指揮中心倒地 '+x.vic+' 名'+(x.polInj?'（含負傷警員 '+x.polInj+' 名）':''),x.polInj?'#fca5a5':'#93c5fd']);
  const cs=(B.rtf.civs||[]).filter(cv=>cv.f===x.f&&cv.c===x.c&&cv.state!=='escaped'&&cv.state!=='down');
  if(cs.length){
   const rN=cs.filter(c=>c.state==='active').length,hN=cs.filter(c=>c.state==='hiding').length,fN=cs.filter(c=>c.state==='fighting').length;
   const parts=[];if(rN)parts.push('逃離中 '+rN);if(hN)parts.push('躲藏中 '+hN);if(fN)parts.push('反擊中 '+fN);
   out.push(['可行動民眾　'+parts.join('、'),fN?'#fbbf24':'#a7f3d0'])}
  const ts=B.rtf.threats.filter(t=>t.f===x.f&&t.c===x.c&&(t.seen||t.state==='down'));   // 未目視（含躲藏）不洩漏真實位置
  if(ts.length)out.push(['威脅　'+ts.map(t=>t.nm+(t.state==='down'?'（已制伏）':t.state==='pinned'?'（警方壓制中）':'（活動中）')).join('、'),ts.some(t=>t.state!=='down')?'#fb7185':'#94a3b8']);
  const ps=B.rtf.pol.filter(p=>p.f===x.f&&p.c===x.c);
  if(ps.length)out.push(['現場警力　'+ps.map(p=>p.cs+'（'+p.n+'人・'+(TAC_POL_ST[p.state]||'警戒')+'）').join('、'),'#93c5fd'])}
 return out}

// ===== 2D 畫面繪製（水域地形＋流向＋LKP＋橫渡繩；RTF 熱暖冷區＋威脅＋自主警力＋護衛連線） =====
function tacSc6Draw(g,G,B,n,x,r,k,dark,rnd){
 if(!B.water||!k)return false;
 const t=G.t||0;
 const colMap={
  bank:'#4c5548',launch:'#5e6770',pier:'#5a5e63',
  bar:'#8d7e5e',tetra:'#566573',
  shallow:'#216b85',rapid:'#185f8a',deep:'#103f66',eddy:'#0d3356',
  surf:'#1f6e8c',sea:'#0e3b5e',reef:'#10465e'};
 g.fillStyle=dark?'#0c1824':(colMap[k]||'#164c72');
 g.fillRect(r[0],r[1],r[2],r[3]);
 if(n.water&&!n.bar&&!n.tetra){
  // 水波紋動畫（依流向移動）
  const dir=B.water.dir||1,spd=(B.water.flow||.4)*18;
  g.strokeStyle=n.swift||n.surf?'rgba(186,230,253,.32)':'rgba(125,211,252,.2)';
  g.lineWidth=1.2;
  for(let i=0;i<3;i++){
   const yy=r[1]+r[3]*(.22+i*.28);
   const off=((t*spd*dir+i*17)%22+22)%22;
   g.beginPath();
   for(let xx=r[0]-22+off;xx<r[0]+r[2]+10;xx+=22){
    g.moveTo(Math.max(r[0],xx),yy);
    g.quadraticCurveTo(Math.min(r[0]+r[2],xx+6),yy-2.5,Math.min(r[0]+r[2],xx+12),yy)}
   g.stroke()}
  if(k==='eddy'){
   g.strokeStyle='rgba(147,197,253,.35)';g.lineWidth=1.3;
   const cx=r[0]+r[2]/2,cy=r[1]+r[3]/2,rr=Math.min(r[2],r[3])*.26;
   g.beginPath();g.arc(cx,cy,rr,t*1.6,t*1.6+Math.PI*1.4);g.stroke()}}
 else if(k==='bar'){
  // 溪中沙洲（暴漲時水位漫上變藍）
  const flood=B.water.rise||0;
  g.fillStyle=flood>.7?'#3b6978':'#9c8c69';
  g.beginPath();g.ellipse(r[0]+r[2]/2,r[1]+r[3]/2,r[2]*(.42-flood*.12),r[3]*(.38-flood*.1),0,0,TAU);g.fill()}
 else if(k==='tetra'){
  // 幾何消波塊
  g.fillStyle='#78828c';g.strokeStyle='#3c434a';g.lineWidth=1;
  for(let i=0;i<4;i++){
   const px=r[0]+r[2]*(.22+(i%2)*.52),py=r[1]+r[3]*(.28+Math.floor(i/2)*.44),sz=Math.min(r[2],r[3])*.15;
   g.beginPath();g.moveTo(px,py-sz);g.lineTo(px+sz,py+sz*.8);g.lineTo(px-sz,py+sz*.8);g.closePath();g.fill();g.stroke()}}
 else if(k==='launch'){
  // 下水坡道斜線標記
  g.strokeStyle='rgba(250,204,21,.45)';g.lineWidth=1.5;
  for(let yy=r[1]+6;yy<r[1]+r[3]-4;yy+=6){g.beginPath();g.moveTo(r[0]+8,yy);g.lineTo(r[0]+r[2]-8,yy);g.stroke()}}
 return true}

function tacSc6Overlay(g,G,B,vf,T){
 const t=T||0;
 // 水域疊加層：流向箭頭、橫渡繩索、LKP 漣漪圈
 if(B.water&&vf===0){
  const W=B.water;
  // 橫渡繩索
  for(const rp of W.ropes){
   const pa=G.ctr(rp.a),pb=G.ctr(rp.b);
   g.save();g.strokeStyle='#fde047';g.lineWidth=2.6;g.setLineDash([6,4]);
   g.beginPath();g.moveTo(pa[0],pa[1]);g.lineTo(pb[0],pb[1]);g.stroke();
   g.setLineDash([]);g.fillStyle='#fde047';
   g.beginPath();g.arc(pa[0],pa[1],3.5,0,TAU);g.arc(pb[0],pb[1],3.5,0,TAU);g.fill();g.restore()}
  // 流向指示箭頭
  const waterN=B.L.N.filter(n=>n.water&&!n.bar&&!n.tetra);
  if(waterN.length){
   g.save();g.strokeStyle='rgba(186,230,253,.55)';g.fillStyle='rgba(186,230,253,.55)';g.lineWidth=1.6;
   for(let i=0;i<waterN.length;i+=2){
    const p=G.ctr(waterN[i].c),d=W.dir||1;
    g.beginPath();g.moveTo(p[0]-10*d,p[1]-8);g.lineTo(p[0]+10*d,p[1]-8);g.stroke();
    g.beginPath();g.moveTo(p[0]+10*d,p[1]-8);g.lineTo(p[0]+5*d,p[1]-11);g.lineTo(p[0]+5*d,p[1]-5);g.closePath();g.fill()}
   g.restore()}
  // LKP 與水下失聯脈動圈
  for(const x of B.cells)if(x.sub||(x.c===W.lkp&&W.sub)){
   const p=G.ctr(x.c),pulse=(t*1.2)%1;
   g.save();g.strokeStyle='rgba(251,191,36,'+(1-pulse)*.9+')';g.lineWidth=2;
   g.beginPath();g.arc(p[0],p[1],8+pulse*16,0,TAU);g.stroke();
   g.fillStyle='#fde047';g.font='700 10px '+FONT;g.textAlign='center';g.fillText('LKP',p[0],p[1]-10);g.restore()}
  return}

 if(B.rtf)tacRtfOverlay(g,G,B,vf,t)}
