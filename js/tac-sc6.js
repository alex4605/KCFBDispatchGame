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

function tacRtfZones(B){
 const R=B.rtf;if(!R)return;
 const act=R.threats.filter(t=>t.state!=='down');
 const z={};
 if(!act.length){
  for(const x of B.cells)z[x.f*B.W+x.c]='cold';
  R.zones=z;return}
 const maps=act.map(t=>({t,d:tacRtfBFS(B,t.f,t.c)}));
 for(const x of B.cells){
  const k=x.f*B.W+x.c;let lv='cold';
  for(const {t,d} of maps){
   const dist=d.get(k);
   if(x.f===t.f&&dist!==undefined&&dist<=1){lv='hot';break}
   if(dist!==undefined&&(x.f===t.f?dist<=4:Math.abs(x.f-t.f)<=1&&dist<=4))lv='warm';
   else if(x.f===t.f)lv='warm'}
  z[k]=lv}
 R.zones=z}

const tacRtfZone=(B,f,c)=>{if(!B.rtf||f<0)return'cold';return(B.rtf.zones&&B.rtf.zones[f*B.W+c])||'cold'};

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
  vgx:pt[0],vgy:pt[1]};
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

// 平滑更新警方與威脅的 2D 座標與朝向
function tacRtfSyncVis(B,R,dt){
 const lerp=Math.min(1,dt*4.8);
 for(const th of R.threats){
  const pt=tacRtfCellPt(B,th.c);
  if(th.vf!==th.f||th.vgx===undefined){th.vgx=pt[0];th.vgy=pt[1];th.vf=th.f}
  else{
   const dx=pt[0]-th.vgx,dy=pt[1]-th.vgy;
   th.vgx+=dx*lerp;th.vgy+=dy*lerp;
   if(th.state!=='down'){
    const nearP=R.pol.find(p=>p.f===th.f&&(p.state==='engage'||p.state==='standoff'));
    if(nearP&&nearP.vgx!==undefined)th.ang=Math.atan2(nearP.vgy-th.vgy,nearP.vgx-th.vgx);
    else if(Math.hypot(dx,dy)>.02)th.ang=Math.atan2(dy,dx)}}}
 for(const p of R.pol){
  const pt=tacRtfCellPt(B,p.c);
  const slot=((p.id%3)-1)*.13,slotY=((Math.floor(p.id/3)%2)-.5)*.11;
  let tx=pt[0]+slot,ty=pt[1]+slotY;
  if((p.state==='engage'||p.state==='standoff')&&p.tgtF===p.f&&p.tgtC>=0&&p.tgtC!==p.c){
   const tp=tacRtfCellPt(B,p.tgtC);
   tx=pt[0]+(tp[0]-pt[0])*.24+slot*.5;ty=pt[1]+(tp[1]-pt[1])*.24+slotY*.5}
  else if(p.state==='escort'&&p.rtfQ){
   const q=B.sq.find(x=>x.u===p.rtfQ);
   if(q&&q.f===p.f){tx=pt[0]+.14;ty=pt[1]-.1}}
  if(p.vf!==p.f||p.vgx===undefined){p.vgx=tx;p.vgy=ty;p.vf=p.f}
  else{
   const dx=tx-p.vgx,dy=ty-p.vgy;
   p.vgx+=dx*lerp;p.vgy+=dy*lerp;
   if((p.state==='engage'||p.state==='standoff')&&p.tgtF===p.f&&p.tgtC>=0){
    const th=R.threats.find(t=>t.state!=='down'&&t.f===p.tgtF&&t.c===p.tgtC);
    const tp=th&&th.vgx!==undefined?[th.vgx,th.vgy]:tacRtfCellPt(B,p.tgtC);
    p.ang=Math.atan2(tp[1]-p.vgy,tp[0]-p.vgx)}
   else if(p.state==='sweep'&&p.swT>0){
    p.ang=(p.baseAng||0)+Math.sin(S.t*3.6+p.id*1.7)*1.45}
   else if(Math.hypot(dx,dy)>.02){
    p.ang=Math.atan2(dy,dx);p.baseAng=p.ang}}}}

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
   swept:new Set(),sweepTot:reachRooms.length||B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court)).length,sweepDone:0,shots:[],polRepCnt:0,lastComT:0};
  tacRtfZones(B);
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
  // 初期警力：2 組員警（2~4人/組）先行到場建立警戒與接觸組
  tacRtfSpawnPol(inc,B,'patrol',true);
  tacRtfSpawnPol(inc,B,'patrol',true);
  B.of=t0.f;B.oc=t0.c;B.vtot=vt;
  B.sc.brief=(mode==='active'
   ?'孤狼攻擊（RTF 聯合救護）：現場有 '+threats.length+' 名移動中的持械威脅，約 '+vt+' 名傷患散落各區。紅色熱區嚴禁消防進入；警力（員警／霹靂小組／NPASOG，最多 8 組）將自主增援壓制並即時通報倒地傷患位置。對黃色暖區傷患可下達「編成 RTF」隨警進入急救；威脅排除後特勤將逐室清場，員警同步協助急救搬運傷患。'
   :'高危情境戒護（RTF 聯合救護）：武裝嫌犯據守 '+tacNm(B,t0.f,t0.c)+'，現場共 '+vt+' 名傷患／人質。初期員警先行持槍對峙封控，待霹靂小組與 NPASOG 到場攻堅壓制，過程中警方會持續通報指揮中心傷患位置；暖區可下達「編成 RTF」隨警急救，威脅排除後特勤將逐室清場、員警協助急救搬運。');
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

 if(B.rtf){
  const R=B.rtf;
  if(!R.swept)R.swept=new Set();
  if(!R.shots)R.shots=[];
  // 衰減槍火彈道特效
  for(let i=R.shots.length-1;i>=0;i--){R.shots[i].t-=dt;if(R.shots[i].t<=0)R.shots.splice(i,1)}

  // 1) 檢查威脅是否全數排除；排除後進入「特勤逐室清場＋員警急救搬運」階段
  const activeT=R.threats.filter(t=>t.state!=='down');
  if(!activeT.length){
   if(!R.cleared){
    R.cleared=1;tacRtfZones(B);
    radio(inc,'警方指揮','所有武裝威脅已排除！霹靂／NPASOG 持續逐室清場排除殘餘威脅，員警協助現場傷患急救與搬運，消防救護全面進場！');
    tacEvt(inc,B,'milestone','警方排除威脅，進入逐室清場與救援階段');
    for(const q of B.sq)if(q.rtfLock)tacRtfUnlock(inc,B,q,'威脅已排除，解除 RTF 隨警鎖控，恢復由消防指揮。',false);
    for(const p of R.pol){p.rtfQ=null;p.tgtF=-1;p.tgtC=-1;p.tgtK=null;p.swT=0;if(!p.carry)p.state='clear'}}

   const e0=B.ents[0]||{c:0},ef0=tacEF(B,e0);
   for(const p of R.pol){
    const cfg=TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol;
    tacRtfNotify(inc,B,R,p);

    // A) 員警搬運傷患往出口交由救護接手
    if(p.carry>0){
     p.state='carry';
     if(p.f===ef0&&p.c===e0.c){
      if(typeof tacPatient==='function')tacPatient(inc,B,p.cvh,p.cs);
      p.carry=0;p.cvh=.75;p.aidT=0;p.tgtK=null;p.state='clear';
      radio(inc,p.cs,'已將民眾搬運出建物交由現場救護人員接手！')}
     else{
      p.mt-=dt;
      if(p.mt<=0){
       const pt=tacPath(B,p.f,p.c,ef0,e0.c);
       if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd*1.12}
       else{p.f=ef0;p.c=e0.c}}}
     continue}

    // B) 員警（patrol）：優先對傷患做現場急救與搬運（SWAT 與 NPASOG 專注清場，絕不做急救搬運）
    if(p.tier==='patrol'){
     const vPool=B.cells.filter(x=>{
      if(x.vic<=0)return false;
      const k=x.f*B.W+x.c;
      if(R.pol.some(o=>o!==p&&o.tgtK===k&&(o.state==='aid'||o.state==='carry')))return false;
      if(B.sq.some(q=>!q.down&&(q.task==='search'||q.task==='rtf')&&q.f===x.f&&q.c===x.c))return false;
      return true});
     let bestV=null,bestD=999;
     for(const x of vPool){
      const same=x.f===p.f&&x.c===p.c;
      const pt=same?null:tacPath(B,p.f,p.c,x.f,x.c);
      if(!same&&(!pt||!pt.length))continue;
      const d=same?0:pt.length;
      if(d<bestD){bestD=d;bestV=x}}
     if(bestV){
      const vk=bestV.f*B.W+bestV.c;
      p.tgtK=vk;p.state='aid';p.swT=0;
      if(p.f===bestV.f&&p.c===bestV.c){
       if(p.aidNotified!==vk){
        p.aidNotified=vk;
        radio(inc,p.cs,'於'+tacNm(B,bestV.f,bestV.c)+'對倒地民眾實施現場止血急救，隨後搬運出建物！')}
       p.aidT+=dt;
       bestV.vh=Math.min(1,bestV.vh+dt*.055);
       if(p.aidT>=3.2){
        p.aidT=0;
        if(bestV.vic>0){
         bestV.vic--;
         const vh=Math.min(1,bestV.vh+.12);
         if(!bestV.vic){bestV.sl=2;bestV.srch=1}
         p.carry=1;p.cvh=vh;p.state='carry';p.tgtK=null;p.aidNotified=null;
         radio(inc,p.cs,'完成'+tacNm(B,bestV.f,bestV.c)+'傷患急救包紮，正將民眾搬運往出口交給救護！')}
        else{p.tgtK=null;p.state='clear'}}}
      else{
       p.aidT=0;p.mt-=dt;
       if(p.mt<=0){
        const pt=tacPath(B,p.f,p.c,bestV.f,bestV.c);
        if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd}}}
      continue}}

    // C) 逐室搜索每個角落排除殘餘威脅（SWAT／NPASOG 全力清場；無待援民眾時員警亦協助補清場）
    if(!R.sweepDone){
     let tgt=null;
     if(p.tgtK!==null&&!R.swept.has(p.tgtK)){
      const tf=Math.floor(p.tgtK/B.W),tc=p.tgtK%B.W;
      const cx=tacCel(B,tf,tc);
      if(cx&&cx.ty==='room')tgt={x:cx,k:p.tgtK}}
     if(!tgt)tgt=tacRtfPickSweep(B,R,p);
     if(tgt){
      p.tgtK=tgt.k;p.state='sweep';
      if(p.f===tgt.x.f&&p.c===tgt.x.c){
       p.swMax=p.tier==='npasog'?2.1:p.tier==='swat'?2.9:3.6;
       p.swT+=dt;
       if(p.swT>=p.swMax){
        p.swT=0;R.swept.add(tgt.k);p.tgtK=null;
        tgt.x.srch=Math.max(tgt.x.srch,1);
        if(tgt.x.vic>0&&(p.tier==='swat'||p.tier==='npasog')){
         radio(inc,p.cs,tacNm(B,tgt.x.f,tgt.x.c)+'清場無殘餘威脅，屋內有 '+tgt.x.vic+' 名傷患交由員警與救護處置，本組繼續推進清場！')}
        if(R.swept.size>=R.sweepTot&&!R.sweepDone){
         R.sweepDone=1;
         radio(inc,'警方指揮','全棟 '+R.sweepTot+' 處空間已逐室清場完畢，確認各角落均無殘餘威脅！');
         tacEvt(inc,B,'milestone','警方全棟逐室清場淨空')}}}
      else{
       p.swT=0;p.mt-=dt;
       if(p.mt<=0){
        const pt=tacPath(B,p.f,p.c,tgt.x.f,tgt.x.c);
        if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd}}}
      continue}}

    // 全棟已清場完畢：原地警戒待命
    p.state='clear';p.swT=0;p.tgtK=null}

   tacRtfSyncVis(B,R,dt);
   return}

  // 初始化戰術進階狀態（嫌犯反鎖門、煙霧彈、火警警報干擾、警方階段與震撼彈）
  if(!R.locks)R.locks=new Set();
  if(!R.smokes)R.smokes=[];
  if(!R.flashes)R.flashes=[];
  if(!R.phase)R.phase='cordon';
  if(R.intel===undefined)R.intel=0;
  if(R.alarmT>0)R.alarmT=Math.max(0,R.alarmT-dt);
  for(let i=R.smokes.length-1;i>=0;i--){R.smokes[i].t-=dt;if(R.smokes[i].t<=0)R.smokes.splice(i,1)}
  for(let i=R.flashes.length-1;i>=0;i--){R.flashes[i].t-=dt;if(R.flashes[i].t<=0)R.flashes.splice(i,1)}
  const edgeKey=(f,a,b)=>f+':'+(a<b?a+'-'+b:b+'-'+a);
  const hasSpec=R.pol.some(x=>x.tier==='swat'||x.tier==='npasog');

  // 1.2) 戰爭迷霧：初始化最後目擊位置（LKP）＋ 接觸小組目視 ／ SWAT・NPASOG 屋外狙擊組窗外觀測
  for(const t of activeT){
   if(t.lkpF===undefined){t.lkpF=t.f;t.lkpC=t.c;t.seen=0;t.seenBy=''}
   const inSmoke=R.smokes.some(sm=>sm.f===t.f&&sm.c===t.c);
   const byContact=!inSmoke&&R.pol.some(p=>p.f===t.f&&(p.c===t.c||B.L.N[p.c].nb.includes(t.c)));
   const hasWin=!!(B.L.N[t.c]&&B.L.N[t.c].win);
   const bySniper=!inSmoke&&hasSpec&&hasWin;
   const wasSeen=!!t.seen;
   if(byContact||bySniper){
    t.seen=1;t.seenBy=byContact?'contact':'sniper';
    const moved=t.lkpF!==t.f||t.lkpC!==t.c;
    t.lkpF=t.f;t.lkpC=t.c;
    if(!wasSeen||moved){
     radio(inc,bySniper&&!byContact?'狙擊觀測組':'接觸小組',
      (bySniper&&!byContact?'透過窗戶目視鎖定':'目視接觸')+t.nm+'位於'+tacNm(B,t.f,t.c)+'！')}}
   else if(wasSeen){
    t.seen=0;t.seenBy='';
    radio(inc,'警方指揮','失去'+t.nm+'目視！最後目擊位置（LKP）為'+tacNm(B,t.lkpF,t.lkpC)+'，警組展開搜索！')}}

  // 1.5) 警方戰術階段推進：圍堵封鎖（cordon）→ 蒐集情報（intel）→ 搜索推進（search）→ 破門攻堅（assault）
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
   radio(inc,'警方指揮','特勤編組與屋外狙擊觀測組就位，切換為破門攻堅階段！')}

  // 2) 警力逐步自主增援（最高 8 組：員警 2~4 / 霹靂小組 4~6 / NPASOG 4~6；同步增加外圍警車與特勤廂型車）
  if(R.pol.length<R.maxPol){
   R.nextPolT-=dt;
   if(R.nextPolT<=0){
    R.wave=(R.wave||2)+1;
    const w=R.wave;
    const tier=w<=3?'patrol':w===4?'swat':w===5?(R.mode==='active'?'swat':'patrol'):w===6?'swat':'npasog';
    tacRtfSpawnPol(inc,B,tier,false);
    R.nextPolT=w<=4?16:w<=6?18:20}}

  // 3) 嫌犯戰術 AI：位移、撤退、繞背、反鎖房門、干擾（觸發火警警報／少見煙霧彈）與還擊
  let zDirty=false;
  for(const t of activeT){
   if(t.stunT>0){t.stunT=Math.max(0,t.stunT-dt);t.state='pinned';continue}
   t.mvT-=dt*(t.state==='pinned'?.25:1);
   if(t.mvT<=0){
    t.mvT=t.mobile?tacRint(12,19):tacRint(22,34);
    const adj=tacAdj(B,t.f,t.c).filter(([nf,nc])=>nf===t.f&&!R.pol.some(p=>p.f===nf&&p.c===nc));
    const polSameF=R.pol.filter(p=>p.f===t.f);
    // 3a) 低血量或遭特勤壓制：戰術撤退並嘗試反鎖房門
    const lowHp=t.hp<.55;
    if(adj.length&&(lowHp||t.state!=='pinned')){
     let pick=null,mode='move';
     if(lowHp&&polSameF.length){
      // 挑選離警力最遠的房間撤退
      let bestScore=-1;
      for(const cand of adj){
       const pt=tacRtfCellPt(B,cand[1]);
       const minD=Math.min(...polSameF.map(p=>Math.hypot(pt[0]-(p.vgx||0),pt[1]-(p.vgy||0))));
       const rmBon=B.L.N[cand[1]].ty==='room'?1.2:0;
       if(minD+rmBon>bestScore){bestScore=minD+rmBon;pick=cand;mode='retreat'}}}
     else if(polSameF.length&&adj.length>=2&&Math.random()<.42){
      // 繞背：挑一個尚未被警力正對盯住的相鄰格機動
      const flankers=adj.filter(cand=>!polSameF.some(p=>p.c===cand[1]||p.tgtC===cand[1]));
      if(flankers.length){pick=flankers[Math.floor(Math.random()*flankers.length)];mode='flank'}}
     else if(t.mobile||Math.random()<.38){
      pick=adj[Math.floor(Math.random()*adj.length)]}
     if(pick){
      const oldC=t.c;
      t.f=pick[0];t.c=pick[1];zDirty=true;
      // 退入房間時有機會反鎖房門，逼迫警方破門攻堅
      if(B.L.N[t.c].ty==='room'&&(mode==='retreat'||Math.random()<.35)){
       const ek=edgeKey(t.f,oldC,t.c);
       if(!R.locks.has(ek)){
        R.locks.add(ek);
        if(t.seen)radio(inc,'警方指揮','通報：'+t.nm+'退入'+tacNm(B,t.f,t.c)+'並反鎖房門！特勤準備破門攻堅！')}}
      else if(t.seen&&mode==='flank'){
       radio(inc,'警方指揮','警戒！'+t.nm+'利用側門繞道移動至'+tacNm(B,t.f,t.c)+'，注意側翼與熱區變化！')}
      else if(t.seen&&mode==='retreat'){
       radio(inc,'警方指揮',t.nm+'遭火力壓制，正退守'+tacNm(B,t.f,t.c)+'！')}
      else if(t.seen){
       radio(inc,'警方指揮','通報指揮中心：'+t.nm+'移動至'+tacNm(B,t.f,t.c)+'，注意熱區變動！')}}}}
   // 3b) 干擾行為：觸發火警警鈴或少見投擲煙霧彈（遮蔽視線降低命中）
   t.disT=(t.disT===undefined?tacRint(18,32):t.disT)-dt;
   if(t.disT<=0&&t.state!=='down'){
    t.disT=tacRint(26,42);
    if(!R.alarmT&&Math.random()<.28){
     R.alarmT=18;
     radio(inc,'警方指揮','干擾通報：嫌犯刻意觸發建物火警警報混淆視聽（現場確認無火煙）！')}
    else if(R.smokes.length<2&&Math.random()<.18){
     R.smokes.push({f:t.f,c:t.c,t:26});
     radio(inc,'警方指揮','警戒！'+t.nm+'於'+tacNm(B,t.f,t.c)+'投擲煙霧彈掩護，視線受阻！')}}
   // 若與無警力戒護的傷患同格，會造成額外傷害
   t.atkT-=dt;
   if(t.atkT<=0){
    t.atkT=12;
    const cx=tacCel(B,t.f,t.c);
    if(cx&&cx.vic>0&&t.state!=='pinned'){cx.vh=Math.max(.18,cx.vh-.06)}}
   // 威脅向對峙／交火中的警力開槍還擊
   const opp=R.pol.find(p=>p.f===t.f&&(p.state==='engage'||p.state==='standoff')&&p.tgtC===t.c);
   if(opp){
    t.fireT=(t.fireT||1.2)-dt;
    if(t.fireT<=0){
     t.fireT=t.state==='pinned'?(1.05+Math.random()*1.15):(.65+Math.random()*.75);
     const tp=t.vgx!==undefined?[t.vgx,t.vgy]:tacRtfCellPt(B,t.c);
     const pp=opp.vgx!==undefined?[opp.vgx,opp.vgy]:tacRtfCellPt(B,opp.c);
     R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:pp[0]+(Math.random()-.5)*.16,y1:pp[1]+(Math.random()-.5)*.16,fromPol:0,tier:'threat',t:.28,maxT:.28})}}}
  if(zDirty)tacRtfZones(B);

  // 4) 自主警力行動（圍堵→情報→搜索→破門震撼彈攻堅→交火壓制＋護衛 RTF＋冷區員警急救搬運）
  const engageMap=new Map();
  const e0=B.ents[0]||{c:0},ef0=tacEF(B,e0);
  for(const p of R.pol){
   const cfg=TAC_POL_TIER[p.tier]||TAC_POL_TIER.patrol;
   tacRtfNotify(inc,B,R,p);

   // 護衛中的警組：緊跟所屬 RTF 消防組
   if(p.rtfQ){
    const q=B.sq.find(x=>x.u===p.rtfQ);
    if(!q||q.down||!q.rtfLock||q.f<0&&q.rtfPh==='out'){
     p.rtfQ=null;p.state='cordon';continue}
    p.state='escort';p.tgtF=-1;p.tgtC=-1;
    if(q.f>=0){p.f=q.f;p.c=q.c}
    // 若威脅迫近 RTF 所在格（變成熱區），警組短暫壓制並立刻掩護 RTF 撤回冷區
    const nearT=activeT.find(t=>t.f===q.f&&(t.c===q.c||tacAdj(B,t.f,t.c).some(a=>a[0]===q.f&&a[1]===q.c)));
    if(nearT&&q.rtfPh!=='out'&&q.rtfPh!=='retreat'){
     q.rtfPh='retreat';q.tf=-1;q.tc=0;
     nearT.state='pinned';
     radio(inc,p.cs,'威脅迫近暖區！火力掩護 '+q.cs+' 撤回冷區！')}
    continue}

   // 若員警正搬運冷區傷患：優先送出建物交接
   if(p.carry>0){
    p.state='carry';
    if(p.f===ef0&&p.c===e0.c){
     if(typeof tacPatient==='function')tacPatient(inc,B,p.cvh,p.cs);
     p.carry=0;p.cvh=.75;p.aidT=0;p.tgtK=null;p.state='cordon';
     radio(inc,p.cs,'已將冷區傷患搬運出建物交由現場救護人員接手！')}
    else{
     p.mt-=dt;
     if(p.mt<=0){const pt=tacPath(B,p.f,p.c,ef0,e0.c);if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd*1.12}}}
    continue}

   // 非護衛警組：留 1 組員警（當總數 >=2 且暖區有傷患時）在冷區入口附近待命供 RTF 編成（順手協助冷區傷患）
   const hasWarmVic=B.cells.some(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm');
   const reserve=R.pol.find(x=>!x.rtfQ&&x.tier==='patrol');
   if(hasWarmVic&&R.pol.length>=2&&reserve===p){
    const coldV=B.cells.find(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='cold'&&!B.sq.some(q=>!q.down&&q.f===x.f&&q.c===x.c));
    if(coldV){
     p.state='aid';p.tgtF=-1;p.tgtC=-1;p.tgtK=coldV.f*B.W+coldV.c;
     if(p.f===coldV.f&&p.c===coldV.c){
      p.aidT+=dt;coldV.vh=Math.min(1,coldV.vh+dt*.055);
      if(p.aidT>=3.2){
       p.aidT=0;
       if(coldV.vic>0){coldV.vic--;const vh=Math.min(1,coldV.vh+.12);if(!coldV.vic){coldV.sl=2;coldV.srch=1}
        p.carry=1;p.cvh=vh;p.state='carry';p.tgtK=null;
        radio(inc,p.cs,'完成冷區'+tacNm(B,coldV.f,coldV.c)+'傷患止血，正搬運往出口！')}}}
     else{p.mt-=dt;if(p.mt<=0){const pt=tacPath(B,p.f,p.c,coldV.f,coldV.c);if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd}}}
     continue}
    p.state='cordon';p.tgtF=-1;p.tgtC=-1;
    if(p.f!==ef0||p.c!==e0.c){p.mt-=dt;if(p.mt<=0){const pt=tacPath(B,p.f,p.c,ef0,e0.c);if(pt.length){p.f=pt[0][0];p.c=pt[0][1];p.mt=cfg.spd}}}
    continue}

   // 對峙模式且情資尚未完成前，一般員警維持圍堵封鎖不盲目突入
   if(R.mode==='standoff'&&R.intel<100&&p.tier==='patrol'){
    p.state=R.phase==='intel'?'intel':'cordon';p.tgtF=-1;p.tgtC=-1;continue}

   // 找最近的未排除威脅：已目視者直追真實位置；未目視者先搜索最後目擊位置（LKP），到了沒人再搜相鄰房間
   let bestT=activeT[0],bestD=999,bestP=null,bestGoal=null;
   for(const t of activeT){
    const gf=t.seen?t.f:(t.lkpF!==undefined?t.lkpF:t.f);
    const gc=t.seen?t.c:(t.lkpC!==undefined?t.lkpC:t.c);
    const pt=tacPath(B,p.f,p.c,gf,gc);
    if(pt.length<bestD){bestD=pt.length;bestT=t;bestP=pt;bestGoal=[gf,gc]}}
   if(!bestT)continue;
   // 若警組已抵達 LKP 卻未目視嫌犯：就近向相鄰格搜索（推進 LKP 並誘發接觸）
   if(!bestT.seen&&bestD===0){
    const adjS=tacAdj(B,p.f,p.c);
    if(adjS.length){
     // 朝嫌犯方向或隨機相鄰格推進搜索
     const toward=tacPath(B,p.f,p.c,bestT.f,bestT.c);
     const nx=toward.length?toward[0]:adjS[Math.floor(Math.random()*adjS.length)];
     bestT.lkpF=nx[0];bestT.lkpC=nx[1];
     bestP=[nx];bestD=1;bestGoal=nx}}
   const realD=(p.f===bestT.f&&(p.c===bestT.c||B.L.N[p.c].nb.includes(bestT.c)))?1:99;
   p.tgtF=bestGoal[0];p.tgtC=bestGoal[1];
   if(bestT.seen&&realD<=1){
    // 檢查門是否遭嫌犯反鎖：一般員警對峙待特勤，霹靂／NPASOG 破門＋投擲震撼彈突入！
    const lk=p.f===bestT.f?edgeKey(p.f,p.c,bestT.c):null;
    if(lk&&R.locks.has(lk)){
     if(p.tier==='patrol'){
      p.state='standoff';continue}
     p.state='breach';
     p.brT=(p.brT||0)+dt;
     if(p.brT>=(p.tier==='npasog'?1.8:2.5)){
      p.brT=0;R.locks.delete(lk);
      bestT.stunT=3.8;bestT.state='pinned';
      const tp=bestT.vgx!==undefined?[bestT.vgx,bestT.vgy]:tacRtfCellPt(B,bestT.c);
      R.flashes.push({f:bestT.f,x:tp[0],y:tp[1],t:.75,maxT:.75});
      radio(inc,p.cs,'破門成功！投擲震撼彈突入'+tacNm(B,bestT.f,bestT.c)+'攻堅！')}
     continue}
    p.brT=0;
    const isStandoff=R.mode==='standoff'&&p.tier==='patrol'&&!hasSpec;
    p.state=isStandoff?'standoff':'engage';
    const inSmoke=R.smokes.some(sm=>sm.f===bestT.f&&sm.c===bestT.c);
    const mult=(isStandoff?.45:1)*(inSmoke?.55:1);
    engageMap.set(bestT.id,(engageMap.get(bestT.id)||0)+cfg.atk*mult*(1+p.n*.06));
    if(bestT.state==='active'&&cfg.pin>=.55)bestT.state='pinned';
    // 同樓層對峙／交火槍火特效與節流無線電通報
    if(p.f===bestT.f){
     p.fireT-=dt;
     if(p.fireT<=0){
      p.fireT=isStandoff?(1.6+Math.random()*1.3):p.tier==='npasog'?(.35+Math.random()*.35):p.tier==='swat'?(.48+Math.random()*.42):(.85+Math.random()*.7);
      const pp=p.vgx!==undefined?[p.vgx,p.vgy]:tacRtfCellPt(B,p.c);
      const tp=bestT.vgx!==undefined?[bestT.vgx,bestT.vgy]:tacRtfCellPt(B,bestT.c);
      const bursts=p.tier==='npasog'||p.tier==='swat'?2:1;
      for(let bi=0;bi<bursts;bi++){
       R.shots.push({f:p.f,x0:pp[0]+(Math.random()-.5)*.08,y0:pp[1]+(Math.random()-.5)*.08,
        x1:tp[0]+(Math.random()-.5)*.14,y1:tp[1]+(Math.random()-.5)*.14,fromPol:1,tier:p.tier,t:.24+bi*.08,maxT:.24+bi*.08})}
      if(S.t-(R.lastComT||0)>=14){
       R.lastComT=S.t;
       radio(inc,p.cs,isStandoff?'與'+bestT.nm+'於'+tacNm(B,bestT.f,bestT.c)+'外持槍對峙警戒中，已封鎖通道待特勤到場！':'於'+tacNm(B,bestT.f,bestT.c)+'與'+bestT.nm+'駁火壓制中，持續火力牽制！')}}}}
   else{
    p.brT=0;p.state='advance';
    p.mt-=dt;
    if(p.mt<=0&&bestP&&bestP.length){p.f=bestP[0][0];p.c=bestP[0][1];p.mt=cfg.spd}}}

  // 結算警方對威脅的壓制與排除
  let anyDown=false;
  for(const t of activeT){
   const dps=engageMap.get(t.id)||0;
   if(dps>0){
    t.state='pinned';
    t.hp=Math.max(0,t.hp-dt*dps);
    if(t.hp<=0){
     t.state='down';anyDown=true;
     radio(inc,'警方指揮',t.nm+'（'+tacNm(B,t.f,t.c)+'）已遭警方開火壓制制伏！');
     tacEvt(inc,B,'milestone',t.nm+'已遭制伏')}}
   else if(t.state==='pinned'&&!(t.stunT>0))t.state='active'}
  if(anyDown)tacRtfZones(B);

  // 5) 定期重算區域防漂移 ＋ 平滑更新 2D 座標朝向
  R.zT=(R.zT||0)-dt;if(R.zT<=0){R.zT=1;tacRtfZones(B)}
  tacRtfSyncVis(B,R,dt)}}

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
   const z=tacRtfZone(B,f,c);
   if(z==='hot')return'該區域為熱區（威脅活動中），RTF 僅能進入暖區';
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
  const hot=rt.find(p=>tacRtfZone(B,p[0],p[1])==='hot');
  if(hot)return'拒絕：'+tacNm(B,hot[0],hot[1])+'為高危熱區（威脅活動中），消防人員不得進入，須由警方先行壓制排除';
  const warm=rt.find(p=>tacRtfZone(B,p[0],p[1])==='warm');
  if(warm)return'拒絕：'+tacNm(B,warm[0],warm[1])+'為暖區仍有潛在威脅，請下達「編成 RTF」由警方護衛進入，或待警方排除威脅後再搜救'}
 return''}

function tacSc6Order(inc,B,q,k,f,c,quiet){
 if(k==='rtf'){
  const R=B.rtf;if(!R||R.cleared)return false;
  // 挑選優先待命（cordon）且未護衛的警組，其次任何未護衛警組
  const pol=R.pol.find(p=>!p.rtfQ&&p.state==='cordon')||R.pol.find(p=>!p.rtfQ);
  if(!pol){if(!quiet)tacNo(inc,q,'目前無可用警力可護衛 RTF，請待警方增援或現有 RTF 返隊');return false}
  // 若使用者未指明格子或目標為冷區，自動鎖定最近的暖區傷患格
  let tf=f,tc=c;
  if(tf===undefined||tf<0||tacRtfZone(B,tf,tc)!=='warm'){
   const wv=B.cells.find(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm');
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
  // 偵測周圍水下失聯者
  for(const mc of [cl.c].concat(B.L.N[cl.c].nb)){
   const y=tacCel(B,0,mc);
   if(y&&y.sub){
    q.wP=(q.wP||0)+dt*(mc===cl.c?.22:.12);
    if(q.wP>=1){
     q.wP=0;y.sub=0;y.hid=0;y.rep=1;
     radio(inc,q.cs,'水面／水下搜救發現失聯者於'+tacNm(B,0,mc)+'，立刻拉上救生艇！');
     tacEvt(inc,B,'milestone','救生艇尋獲水下失聯者');
     if(mc!==cl.c){q.tf=0;q.tc=mc;return}}}}
  if(cl.vic>0&&!cl.sub){
   q.wP=(q.wP||0)+dt*.34;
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
  if(tacRtfZone(B,cl.f,cl.c)==='hot'){
   q.rtfPh='retreat';q.tf=-1;q.tc=0;
   radio(inc,q.cs,'目標區域轉為熱區，隨警撤回冷區！');return}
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
   const nearW=B.cells.find(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm'&&x.f===cl.f);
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
   // 暖區傷患：若有可用警力，自動編成 RTF 進場搶救
   const wVics=B.cells.filter(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='warm');
   for(const x of wVics){
    if(B.sq.some(q=>q.task==='rtf'&&q.tf===x.f&&q.tc===x.c))continue;
    if(!B.rtf.pol.some(p=>!p.rtfQ))break;
    const r=free.find(q=>q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat'&&!q.rtfLock);
    if(r&&tacOrder(inc,r,'rtf',x.f,x.c,1))take(r)}
   // 冷區傷患可直接搜救
   const cVics=B.cells.filter(x=>x.vic>0&&tacRtfZone(B,x.f,x.c)==='cold');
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
 const vicP=B.vtot?Math.min(1,(B.resc+B.tx)/(B.vtot*2)):1;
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
  if(k==='fire'){B.ocKnown=1;const t=B.rtf.threats.find(x=>x.state!=='down');return t?'剛才看到嫌犯在'+tacNm(B,t.f,t.c)+'一帶！':'警察說威脅已經制伏了。'}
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
  h+='<div class="sub">威脅狀態：'+(R.cleared?'<b style="color:#86efac">全數排除（冷區開放）</b>':'<b style="color:#fb7185">'+act.length+' 名活動中</b>（'+act.map(t=>tacNm(B,t.f,t.c)+(t.state==='pinned'?'・壓制中':'')).join('、')+'）')+'</div>';
  if(R.cleared&&swT)h+='<div class="sub" style="color:'+(R.sweepDone?'#86efac':'#93c5fd')+';margin-top:2px">🔍 逐室清場：<b>'+(R.sweepDone?'全棟已淨空（'+swT+'/'+swT+'）':swN+' / '+swT+' 室（特勤清場中）')+'</b></div>';
  h+='<div class="sub" style="margin-top:3px">自主警力（'+R.pol.length+'/'+R.maxPol+' 組，警方自動調度）：</div>';
  h+='<div class="sub" style="color:#93c5fd">・員警：'+cnt.patrol[0]+' 組（'+cnt.patrol[1]+'人）　霹靂：'+cnt.swat[0]+' 組（'+cnt.swat[1]+'人）　NPASOG：'+cnt.npasog[0]+' 組（'+cnt.npasog[1]+'人）</div>';
  const actBits=[];
  if(nEng)actBits.push('交火 '+nEng);if(nSt)actBits.push('對峙 '+nSt);if(nSw)actBits.push('清場 '+nSw);if(nAid)actBits.push('急救搬運 '+nAid);
  if(actBits.length)h+='<div class="sub" style="color:#cbd5e1;margin-top:2px">現場動作：'+actBits.join('｜')+'</div>';
  if(locked.length)h+='<div class="sub" style="color:#fde047;margin-top:3px">🔒 RTF 隨警任務中：'+locked.map(q=>q.cs).join('、')+'</div>';
  h+='</div>';return h}
 return''}

const TAC_POL_ST={cordon:'圍堵警戒',intel:'情資蒐集',advance:'搜索推進',standoff:'持槍對峙',breach:'破門攻堅',engage:'交火壓制',escort:'RTF 護衛',sweep:'逐室清場',aid:'現場急救',carry:'搬運傷患',clear:'淨空警戒'};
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
  if(x.polRep&&x.vic>0)out.push(['警方通報　已通報指揮中心倒地 '+x.vic+' 名','#93c5fd']);
  const ts=B.rtf.threats.filter(t=>t.f===x.f&&t.c===x.c);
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

 // RTF 疊加層：熱／暖／冷區、逐室淨空標記、俯視警員編組、俯視武裝威脅、對峙／清場扇形、開槍彈道與槍口火光
 if(B.rtf){
  const R=B.rtf,ur=Math.max(3.3,Math.min(5.2,G.t*.065));
  const toPx=(gx,gy)=>[G.bx+gx*G.t,G.by+gy*G.t];

  // 0) 外圍警車、警用廂型車、外圍戒護警力與冷區消防集結點（在 1F 呈現，隨警力增援逐步停滿道路）
  if(vf===B.bf||vf===0)tacRtfDrawPerimeter(g,G,B,R,t);

  // 1) 熱／暖區透明底色（威脅未排除）或警方清場淨空標記（威脅已排除）
  for(const n of B.L.N){
   const r=G.r(n.c);if(!r)continue;
   if(!R.cleared){
    const z=tacRtfZone(B,vf,n.c);
    if(z!=='cold'){
     g.fillStyle=z==='hot'?'rgba(239,68,68,.24)':'rgba(245,158,11,.15)';
     g.fillRect(r[0]+1,r[1]+1,r[2]-2,r[3]-2);
     g.strokeStyle=z==='hot'?'rgba(248,113,113,.55)':'rgba(251,191,36,.35)';
     g.lineWidth=1.2;g.strokeRect(r[0]+1.5,r[1]+1.5,r[2]-3,r[3]-3)}}
   else if(n.ty==='room'&&R.swept&&R.swept.has(vf*B.W+n.c)){
    g.fillStyle='rgba(59,130,246,.08)';
    g.fillRect(r[0]+1,r[1]+1,r[2]-2,r[3]-2);
    g.fillStyle='rgba(134,239,172,.82)';g.font='700 9px '+FONT;g.textAlign='right';g.textBaseline='bottom';
    g.fillText('✓淨空',r[0]+r[2]-4,r[1]+r[3]-3)}
   // 嫌犯投擲煙霧彈：局部濃密翻滾煙霧
   if(R.smokes&&R.smokes.some(sm=>sm.f===vf&&sm.c===n.c)){
    g.save();
    for(let si=0;si<5;si++){
     const ox=Math.sin(t*1.6+si*1.4)*r[2]*.18,oy=Math.cos(t*1.3+si*1.9)*r[3]*.18;
     g.fillStyle='rgba(203,213,225,.42)';
     g.beginPath();g.arc(r[0]+r[2]/2+ox,r[1]+r[3]/2+oy,Math.min(r[2],r[3])*(.24+(si%3)*.08),0,TAU);g.fill()}
    g.fillStyle='#e2e8f0';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';
    g.fillText('💨 煙霧彈',r[0]+r[2]/2,r[1]+3);g.restore()}
   // 嫌犯反鎖房門標示
   if(R.locks&&R.locks.size){
    for(const nb of n.nb){
     const ek=vf+':'+(n.c<nb?n.c+'-'+nb:nb+'-'+n.c);
     if(n.c<nb&&R.locks.has(ek)){
      const r2=G.r(nb);if(r2){
       const mx=(r[0]+r[2]/2+r2[0]+r2[2]/2)/2,my=(r[1]+r[3]/2+r2[1]+r2[3]/2)/2;
       g.save();g.fillStyle='#dc2626';g.beginPath();g.arc(mx,my,6.5,0,TAU);g.fill();
       g.fillStyle='#fff';g.font='700 8px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('🔒',mx,my);g.restore()}}}}
   // 警方通報倒地民眾提示
   const x=tacCel(B,vf,n.c);
   if(x&&x.polRep&&x.vic>0){
    g.fillStyle='rgba(59,130,246,.9)';g.font='700 9px '+FONT;g.textAlign='left';g.textBaseline='bottom';
    g.fillText('📡警通報倒人',r[0]+4,r[1]+r[3]-3)}}
  // 嫌犯觸發火警警鈴干擾：頂部紅閃提示
  if(R.alarmT>0&&Math.floor(t*4)%2===0){
   g.save();g.strokeStyle='rgba(239,68,68,.85)';g.lineWidth=3;g.strokeRect(G.bx-2,G.by-2,G.bw+4,G.bh+4);
   g.fillStyle='rgba(220,38,38,.9)';g.fillRect(G.bx+G.bw/2-86,G.by-16,172,15);
   g.fillStyle='#fff';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText('🚨 嫌犯觸發火警警鈴（無火煙）',G.bx+G.bw/2,G.by-8.5);g.restore()}
  // 震撼彈（Flashbang）白光擴散特效
  if(R.flashes&&R.flashes.length){
   for(const fl of R.flashes){
    if(fl.f!==vf)continue;
    const fr=Math.max(0,Math.min(1,fl.t/(fl.maxT||.75)));
    const [fx,fy]=toPx(fl.x,fl.y);
    g.save();g.fillStyle='rgba(255,255,255,'+(fr*.85).toFixed(2)+')';
    g.beginPath();g.arc(fx,fy,G.t*(.25+(1-fr)*.85),0,TAU);g.fill();g.restore()}}

  // 2) RTF 消防組與護衛警組連線
  for(const q of B.sq){
   if(!q.rtfLock||q.f!==vf||!q.rtfPol)continue;
   const p=R.pol.find(x=>x.id===q.rtfPol);if(!p||p.f!==vf)continue;
   const pq=G.ctr(q.c),pp=p.vgx!==undefined?toPx(p.vgx,p.vgy):G.ctr(p.c);
   g.save();g.strokeStyle='#60a5fa';g.lineWidth=2;g.setLineDash([4,3]);
   g.beginPath();g.moveTo(pq[0],pq[1]);g.lineTo(pp[0],pp[1]);g.stroke();g.setLineDash([]);g.restore()}

  // 3) 俯視警員編組（依員警／霹靂小組／NPASOG 繪製陣形、裝備、槍械、盾牌、雷射、清場手電筒、急救與搬運）
  for(const p of R.pol){
   if(p.f!==vf)continue;
   const [px,py]=p.vgx!==undefined?toPx(p.vgx,p.vgy):G.ctr(p.c);
   tacRtfDrawPol(g,p,px,py,ur,t)}

  // 4) 武裝威脅俯視圖（僅接觸小組目視／狙擊組窗外觀測／已制伏時顯示真實位置；未目視只顯示最後目擊位置 LKP）
  const hasSpecVis=R.pol.some(x=>x.tier==='swat'||x.tier==='npasog');
  for(const th of R.threats){
   if(th.state==='down'||th.seen){
    if(th.f!==vf)continue;
    const [tx,ty]=th.vgx!==undefined?toPx(th.vgx,th.vgy):G.ctr(th.c);
    // 狙擊組透過窗戶目視鎖定：從屋外繪製綠色觀測瞄準線
    if(th.seenBy==='sniper'&&hasSpecVis&&th.state!=='down'){
     const sx=G.bx+G.bw+26,sy=G.by+18;
     g.save();g.strokeStyle='rgba(74,222,128,.65)';g.lineWidth=1.4;g.setLineDash([5,4]);
     g.beginPath();g.moveTo(sx,sy);g.lineTo(tx,ty);g.stroke();g.setLineDash([]);
     g.fillStyle='#15803d';g.beginPath();g.arc(sx,sy,5,0,TAU);g.fill();
     g.fillStyle='#86efac';g.font='700 8px '+FONT;g.textAlign='center';g.textBaseline='bottom';
     g.fillText('🎯狙擊觀測',sx,sy-6);g.restore()}
    tacRtfDrawThreat(g,th,tx,ty,ur,t)}
   else{
    const lf=th.lkpF!==undefined?th.lkpF:th.f,lc=th.lkpC!==undefined?th.lkpC:th.c;
    if(lf!==vf)continue;
    const [lx,ly]=G.ctr(lc),pulse=(t*1.4)%1;
    g.save();
    g.strokeStyle='rgba(251,191,36,'+(0.85-pulse*.5).toFixed(2)+')';g.lineWidth=1.8;g.setLineDash([4,3]);
    g.beginPath();g.arc(lx,ly,ur*2.2+pulse*ur*1.4,0,TAU);g.stroke();g.setLineDash([]);
    g.fillStyle='#fde047';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='middle';
    g.fillText('？ LKP',lx,ly);
    g.fillStyle='rgba(254,240,138,.85)';g.font='500 8px '+FONT;g.textBaseline='top';
    g.fillText('最後目擊（未目視）',lx,ly+ur*2.2);g.restore()}}

  // 5) 開槍彈道、槍口火光與彈著火花
  if(R.shots&&R.shots.length){
   for(const s of R.shots){
    if(s.f!==vf)continue;
    const frac=Math.max(0,Math.min(1,s.t/(s.maxT||.26)));
    const [x0,y0]=toPx(s.x0,s.y0),[x1,y1]=toPx(s.x1,s.y1);
    const ang=Math.atan2(y1-y0,x1-x0);
    const mx=x0+Math.cos(ang)*ur*2.2,my=y0+Math.sin(ang)*ur*2.2;
    g.save();
    // 彈道軌跡
    g.strokeStyle=s.fromPol?'rgba(253,224,71,'+(frac*.95).toFixed(2)+')':'rgba(251,113,133,'+(frac*.95).toFixed(2)+')';
    g.lineWidth=s.tier==='npasog'||s.tier==='swat'?2.1:1.6;
    g.beginPath();g.moveTo(mx,my);g.lineTo(x1,y1);g.stroke();
    // 槍口火光（初期最亮）
    if(frac>.38){
     const fr=ur*(1.1+frac*.9);
     g.save();g.translate(mx,my);g.rotate(ang);
     g.fillStyle='rgba(254,240,138,'+Math.min(1,frac*1.3).toFixed(2)+')';
     g.beginPath();
     g.moveTo(fr*1.6,0);g.lineTo(fr*.3,-fr*.55);g.lineTo(fr*.6,-fr*.12);
     g.lineTo(-fr*.2,-fr*.45);g.lineTo(0,0);
     g.lineTo(-fr*.2,fr*.45);g.lineTo(fr*.6,fr*.12);g.lineTo(fr*.3,fr*.55);
     g.closePath();g.fill();
     g.fillStyle='#ffffff';g.beginPath();g.arc(fr*.2,0,fr*.28,0,TAU);g.fill();
     g.restore()}
    // 彈著點火花
    if(frac<.72){
     const sr=ur*(.9+(1-frac)*.8);
     g.strokeStyle=s.fromPol?'rgba(251,191,36,'+(frac*1.1).toFixed(2)+')':'rgba(248,113,113,'+(frac*1.1).toFixed(2)+')';
     g.lineWidth=1.2;
     for(let k=0;k<4;k++){
      const a2=ang+Math.PI+(k-1.5)*.7;
      g.beginPath();g.moveTo(x1,y1);g.lineTo(x1+Math.cos(a2)*sr,y1+Math.sin(a2)*sr);g.stroke()}}
    g.restore()}}}}

// 俯視警員編組繪製（員警／霹靂小組／NPASOG）
function tacRtfDrawPol(g,p,px,py,ur,T){
 const ang=p.ang||0,cnt=Math.min(6,Math.max(1,p.n||2)),sp=ur*1.45;
 const forms={
  1:[[0,0]],
  2:[[.25,-.65],[-.25,.65]],
  3:[[.7,0],[-.55,-.75],[-.55,.75]],
  4:[[.75,-.48],[.75,.48],[-.6,-.78],[-.6,.78]],
  5:[[.95,0],[.15,-.82],[.15,.82],[-.7,-.48],[-.7,.48]],
  6:[[.95,-.35],[.95,.35],[.05,-.88],[.05,.88],[-.8,-.48],[-.8,.48]]};
 const pts=forms[cnt]||forms[4];
 const moving=p.state==='advance'||p.state==='carry'||(p.state==='aid'&&p.aidT===0);
 const armed=p.state!=='aid'&&p.state!=='carry';
 const aiming=p.state==='engage'||p.state==='standoff'||p.state==='sweep'||p.state==='escort';

 g.save();
 // 1) 視野／警戒扇形（清場掃描手電筒、對峙封控弧線、交火壓制線）
 if(p.state==='sweep'&&p.swT>0){
  g.save();g.translate(px,py);g.rotate(ang);
  const cone=ur*6.5;
  const gr=g.createRadialGradient(0,0,ur,0,0,cone);
  gr.addColorStop(0,'rgba(147,197,253,.34)');gr.addColorStop(1,'rgba(147,197,253,0)');
  g.fillStyle=gr;
  g.beginPath();g.moveTo(0,0);g.arc(0,0,cone,-.42,.42);g.closePath();g.fill();
  g.restore()}
 else if(p.state==='standoff'){
  g.save();g.translate(px,py);g.rotate(ang);
  g.strokeStyle='rgba(250,204,21,.6)';g.lineWidth=1.5;g.setLineDash([4,3]);
  g.beginPath();g.arc(0,0,ur*3.2,-.65,.65);g.stroke();g.setLineDash([]);g.restore()}
 else if(p.state==='engage'){
  g.save();g.translate(px,py);g.rotate(ang);
  g.strokeStyle='rgba(96,165,250,.55)';g.lineWidth=1.4;
  g.beginPath();g.arc(0,0,ur*3.1,-.55,.55);g.stroke();g.restore()}

 // 2) 逐一繪製每位俯視警員
 const ca=Math.cos(ang),sa=Math.sin(ang);
 for(let i=0;i<pts.length;i++){
  const lx=pts[i][0]*sp,ly=pts[i][1]*sp;
  const ox=px+lx*ca-ly*sa,oy=py+lx*sa+ly*ca;
  const step=moving?Math.sin(T*10+i*1.6):0;
  g.save();g.translate(ox,oy);g.rotate(ang);
  // 地面陰影
  g.fillStyle='rgba(0,0,0,.38)';g.beginPath();g.ellipse(1,1.3,ur*1.15,ur*.9,0,0,TAU);g.fill();
  // 腳步動作
  if(step){
   g.fillStyle='#0f172a';
   g.beginPath();g.ellipse(step*ur*.4,-ur*.42,ur*.28,ur*.19,0,0,TAU);
   g.ellipse(-step*ur*.4,ur*.42,ur*.28,ur*.19,0,0,TAU);g.fill()}
  // 肩膀與戰術背心／制服
  if(p.tier==='npasog'){
   g.fillStyle='#0b0f19';g.beginPath();g.ellipse(0,0,ur*.78,ur*1.18,0,0,TAU);g.fill();
   g.strokeStyle='#6366f1';g.lineWidth=.9;g.stroke()}
  else if(p.tier==='swat'){
   g.fillStyle='#1e293b';g.beginPath();g.ellipse(0,0,ur*.8,ur*1.16,0,0,TAU);g.fill();
   g.fillStyle='#2563eb';g.fillRect(-ur*.35,-ur*1.02,ur*.7,ur*.26);g.fillRect(-ur*.35,ur*.76,ur*.7,ur*.26)}
  else{
   g.fillStyle='#1e3a8a';g.beginPath();g.ellipse(0,0,ur*.76,ur*1.12,0,0,TAU);g.fill();
   g.fillStyle='#60a5fa';g.fillRect(-ur*.22,-ur*.96,ur*.44,ur*.22);g.fillRect(-ur*.22,ur*.74,ur*.44,ur*.22)}
  // 武器／防彈盾牌
  if(armed){
   if(p.tier==='swat'&&i===0){
    // 霹靂前鋒：曲面防彈盾牌＋單手警戒
    g.strokeStyle='#94a3b8';g.lineWidth=2.3;
    g.beginPath();g.arc(ur*.45,0,ur*1.15,-.8,.8);g.stroke();
    g.strokeStyle='#0f172a';g.lineWidth=1.1;
    g.beginPath();g.arc(ur*.3,0,ur*1.05,-.75,.75);g.stroke()}
   else if(p.tier==='swat'||p.tier==='npasog'){
    // 突擊步槍／衝鋒槍
    g.strokeStyle='#cbd5e1';g.lineWidth=1.7;
    g.beginPath();g.moveTo(ur*.2,ur*.28);g.lineTo(ur*1.75,ur*.08);g.stroke();
    g.strokeStyle='#0f172a';g.lineWidth=2.2;
    g.beginPath();g.moveTo(ur*.1,ur*.3);g.lineTo(ur*1.05,ur*.18);g.stroke();
    // NPASOG 雷射瞄準光束
    if(p.tier==='npasog'&&aiming&&i<2){
     g.strokeStyle='rgba(74,222,128,.48)';g.lineWidth=.9;
     g.beginPath();g.moveTo(ur*1.75,ur*.08);g.lineTo(ur*6.2,ur*.08);g.stroke()}}
   else{
    // 員警：雙手平舉手槍
    g.strokeStyle='#1e3a8a';g.lineWidth=1.4;
    g.beginPath();g.moveTo(ur*.2,-ur*.55);g.lineTo(ur*.95,0);g.moveTo(ur*.2,ur*.55);g.lineTo(ur*.95,0);g.stroke();
    g.strokeStyle='#e2e8f0';g.lineWidth=1.5;
    g.beginPath();g.moveTo(ur*.85,0);g.lineTo(ur*1.45,0);g.stroke()}}
  // 頭部與頭盔／警帽／夜視鏡
  if(p.tier==='npasog'){
   g.fillStyle='#111827';g.beginPath();g.arc(ur*.08,0,ur*.58,0,TAU);g.fill();
   g.fillStyle='#4ade80';g.fillRect(ur*.48,-ur*.28,ur*.24,ur*.2);g.fillRect(ur*.48,ur*.08,ur*.24,ur*.2)}
  else if(p.tier==='swat'){
   g.fillStyle='#1d4ed8';g.beginPath();g.arc(ur*.08,0,ur*.58,0,TAU);g.fill();
   g.fillStyle='#0f172a';g.fillRect(ur*.38,-ur*.32,ur*.26,ur*.64)}
  else{
   g.fillStyle='#172554';g.beginPath();g.arc(ur*.1,0,ur*.56,0,TAU);g.fill();
   g.fillStyle='#facc15';g.beginPath();g.arc(ur*.42,0,ur*.15,0,TAU);g.fill()}
  g.restore()}

 // 3) 特殊動作覆蓋：搬運民眾／現場急救進度／逐室清場進度
 if(p.state==='carry'){
  g.save();g.translate(px,py);g.rotate(ang);
  g.fillStyle='#7a4a9a';g.beginPath();g.ellipse(0,0,ur*1.1,ur*.52,0,0,TAU);g.fill();
  g.fillStyle='#d9bfae';g.beginPath();g.arc(ur*1.15,0,ur*.38,0,TAU);g.fill();
  g.restore()}
 else if(p.state==='aid'&&p.aidT>0){
  const prog=Math.min(1,p.aidT/3.2);
  g.strokeStyle='#22c55e';g.lineWidth=2.2;
  g.beginPath();g.arc(px,py,ur*2.4,-Math.PI/2,-Math.PI/2+TAU*prog);g.stroke();
  // 急救綠十字
  g.fillStyle='#22c55e';
  g.fillRect(px-1.5,py-ur*3.2-4,3,8);g.fillRect(px-4,py-ur*3.2-1.5,8,3)}
 else if(p.state==='sweep'&&p.swT>0){
  const prog=Math.min(1,p.swT/(p.swMax||3));
  g.strokeStyle='#60a5fa';g.lineWidth=2;
  g.beginPath();g.arc(px,py,ur*2.4,-Math.PI/2,-Math.PI/2+TAU*prog);g.stroke()}

 // 4) 編組與動作標籤
 const stTag={standoff:'對峙',engage:'交火',escort:'護衛',sweep:'清場',aid:'急救',carry:'搬運'}[p.state]||'';
 const lbl=(p.tier==='npasog'?'NPASOG':p.tier==='swat'?'霹靂':'警')+p.n+(stTag?'・'+stTag:'');
 g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';
 const tw=g.measureText(lbl).width+6;
 g.fillStyle='rgba(15,23,42,.78)';g.fillRect(px-tw/2,py+ur*2.1,tw,12);
 g.fillStyle=p.state==='aid'||p.state==='carry'?'#86efac':p.state==='engage'?'#fde047':p.state==='standoff'?'#fbbf24':'#bfdbfe';
 g.fillText(lbl,px,py+ur*2.1+1.5);
 g.restore()}

// 武裝威脅俯視圖（活動／壓制中／已制伏）
function tacRtfDrawThreat(g,th,tx,ty,ur,T){
 g.save();
 if(th.state==='down'){
  // 已制伏倒地標記
  g.save();g.translate(tx,ty);g.rotate(th.ang||0);
  g.fillStyle='rgba(100,116,139,.75)';g.beginPath();g.ellipse(0,0,ur*1.3,ur*.6,0,0,TAU);g.fill();
  g.fillStyle='#334155';g.beginPath();g.arc(ur*1.3,0,ur*.48,0,TAU);g.fill();
  g.restore();
  g.fillStyle='#94a3b8';g.font='600 8px '+FONT;g.textAlign='center';g.textBaseline='top';
  g.fillText('嫌犯已制伏',tx,ty+ur*1.3);
  g.restore();return}
 const pulse=(T*1.8)%1;
 g.strokeStyle='rgba(239,68,68,'+(1-pulse)*.9+')';g.lineWidth=2;
 g.beginPath();g.arc(tx,ty,ur*1.6+pulse*ur*2.6,0,TAU);g.stroke();
 // 俯視持械歹徒
 g.save();g.translate(tx,ty);g.rotate(th.ang||0);
 g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(1,1.5,ur*1.4,ur*1.1,0,0,TAU);g.fill();
 g.fillStyle='#7f1d1d';g.beginPath();g.ellipse(0,0,ur*.95,ur*1.4,0,0,TAU);g.fill();
 g.strokeStyle='#f87171';g.lineWidth=1.1;g.stroke();
 // 伸手舉槍
 g.strokeStyle='#450a0a';g.lineWidth=1.8;
 g.beginPath();g.moveTo(ur*.2,-ur*.65);g.lineTo(ur*1.15,0);g.moveTo(ur*.2,ur*.65);g.lineTo(ur*1.15,0);g.stroke();
 g.strokeStyle='#fecaca';g.lineWidth=2;
 g.beginPath();g.moveTo(ur*.95,0);g.lineTo(ur*2.05,0);g.stroke();
 // 頭部
 g.fillStyle='#18181b';g.beginPath();g.arc(ur*.1,0,ur*.68,0,TAU);g.fill();
 g.restore();
 // 血條／壓制進度條
 const bw=ur*4.6,bh=3.5,bx=tx-bw/2,by=ty-ur*2.4-6;
 g.fillStyle='rgba(15,23,42,.85)';g.fillRect(bx-1,by-1,bw+2,bh+2);
 g.fillStyle='#ef4444';g.fillRect(bx,by,bw*Math.max(0,th.hp),bh);
 g.fillStyle='#fecaca';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='bottom';
 g.fillText(th.stunT>0?'⚡震懾中!':th.state==='pinned'?'武裝威脅(壓制)':'武裝威脅!',tx,by-2);
 g.restore()}

// 外圍警方部署繪製：隨警力增援逐步於道路停滿巡邏警車、霹靂／維安警用廂型車、外圍戒護警力與冷區消防集結點
function tacRtfDrawPerimeter(g,G,B,R,T){
 const bd=G.band,VS=G.vs||8,ur=Math.max(3.1,Math.min(4.8,G.t*.06));
 const seg={n:[bd.w[0]+bd.w[2],bd.e[0]],s:[bd.w[0]+bd.w[2],bd.e[0]],w:[bd.n[1]+bd.n[3],bd.s[1]],e:[bd.n[1]+bd.n[3],bd.s[1]]};
 const roadSides=TAC_SIDES.filter(s=>B.sd[s]&&B.sd[s].road);
 if(!roadSides.length)return;
 const flash=Math.floor(T*6)%2;
 const vehs=[];
 for(let i=0;i<R.pol.length;i++){
  const p=R.pol[i];
  vehs.push({tier:p.tier,van:p.tier==='swat'||p.tier==='npasog',cs:p.cs})}
 // 警方外圍封鎖線
 g.save();
 g.strokeStyle='rgba(59,130,246,.55)';g.lineWidth=2;g.setLineDash([7,5]);
 g.strokeRect(G.bx-14,G.by-14,G.bw+28,G.bh+28);
 g.setLineDash([]);
 const sideIdx={};for(const s of roadSides)sideIdx[s]=0;
 for(let i=0;i<vehs.length;i++){
  const v=vehs[i],s=roadSides[i%roadSides.length],idx=sideIdx[s]++;
  const [A,Z]=seg[s],hz=s==='n'||s==='s',span=Math.max(60,Z-A);
  const len=(v.van?6.4:5.1)*VS,wid=(v.van?2.45:2.1)*VS;
  const slotsPerSide=Math.max(2,Math.floor(span/(len+10)));
  const frac=(idx%slotsPerSide+0.5)/slotsPerSide;
  const row=Math.floor(idx/slotsPerSide);
  const b=bd[s],offRow=(wid*.6+5)+row*(wid+5);
  const cx=hz?(A+span*frac):(s==='w'?b[0]+offRow:b[0]+b[2]-offRow);
  const cy=hz?(s==='n'?b[1]+offRow:b[1]+b[3]-offRow):(A+span*frac);
  // 1) 警車／警用廂型車 2D 俯視圖
  g.save();g.translate(cx,cy);if(!hz)g.rotate(Math.PI/2);
  g.fillStyle='rgba(0,0,0,.38)';g.fillRect(-len/2+1.5,-wid/2+1.5,len,wid);
  if(v.van){
   g.fillStyle=v.tier==='npasog'?'#18181b':'#1e3a5f';
   rr2(g,-len/2,-wid/2,len,wid,3);g.fill();
   g.strokeStyle=v.tier==='npasog'?'#22c55e':'#60a5fa';g.lineWidth=1;g.stroke();
   g.fillStyle='rgba(148,163,184,.3)';g.fillRect(len*.26,-wid*.38,len*.16,wid*.76);
   g.strokeStyle='rgba(255,255,255,.22)';g.strokeRect(-len*.36,-wid*.32,len*.5,wid*.64);
  }else{
   g.fillStyle='#1f2937';rr2(g,-len/2,-wid/2,len,wid,3.5);g.fill();
   g.fillStyle='#f1f5f9';g.fillRect(-len*.26,-wid*.44,len*.52,wid*.88);
   g.fillStyle='rgba(56,189,248,.35)';g.fillRect(len*.22,-wid*.36,len*.12,wid*.72);
   g.strokeStyle='#94a3b8';g.lineWidth=.8;rr2(g,-len/2,-wid/2,len,wid,3.5);g.stroke()}
  const ly1=-wid*.24,ly2=wid*.24;
  g.fillStyle=flash?'#ef4444':'#3b82f6';g.fillRect(-2.2,ly1-2,4.4,4);
  g.fillStyle=flash?'#3b82f6':'#ef4444';g.fillRect(-2.2,ly2-2,4.4,4);
  g.globalAlpha=.35;
  g.fillStyle=flash?'#ef4444':'#3b82f6';g.beginPath();g.arc(0,ly1,wid*.55,0,TAU);g.fill();
  g.fillStyle=flash?'#3b82f6':'#ef4444';g.beginPath();g.arc(0,ly2,wid*.55,0,TAU);g.fill();
  g.globalAlpha=1;g.restore();
  // 2) 車旁外圍戒護警力（朝建物方向持槍警戒）
  const gx=cx+(hz?0:(s==='w'?wid*.9:-wid*.9));
  const gy=cy+(hz?(s==='n'?wid*.9:-wid*.9):0);
  const aim=Math.atan2(G.by+G.bh/2-gy,G.bx+G.bw/2-gx)+Math.sin(T*1.4+i)*.14;
  g.save();g.translate(gx,gy);g.rotate(aim);
  g.fillStyle='rgba(59,130,246,.12)';g.beginPath();g.moveTo(0,0);g.arc(0,0,ur*5.5,-.28,.28);g.closePath();g.fill();
  g.fillStyle=v.van?'#0f172a':'#1d4ed8';g.beginPath();g.ellipse(0,0,ur*.75,ur*1.05,0,0,TAU);g.fill();
  g.strokeStyle='#93c5fd';g.lineWidth=.9;g.stroke();
  g.strokeStyle='#cbd5e1';g.lineWidth=1.5;g.beginPath();g.moveTo(ur*.4,0);g.lineTo(ur*1.7,0);g.stroke();
  g.fillStyle='#0f172a';g.beginPath();g.arc(ur*.1,0,ur*.5,0,TAU);g.fill();
  g.restore()}
 // 3) 冷區消防／救護集結點標記（僅此處有我方人員，消防車輛停於畫面外）
 if(typeof tacCorners==='function'){
  const cr=tacCorners(G,B.arr)[0];
  if(cr){
   g.fillStyle='rgba(234,179,8,.14)';g.fillRect(cr[0]+3,cr[1]+3,cr[2]-6,cr[3]-6);
   g.strokeStyle='rgba(250,204,21,.7)';g.lineWidth=1.4;g.setLineDash([4,3]);
   g.strokeRect(cr[0]+3,cr[1]+3,cr[2]-6,cr[3]-6);g.setLineDash([]);
   g.fillStyle='#fde047';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';
   g.fillText('🚒 冷區集結點',cr[0]+cr[2]/2,cr[1]+5);
   g.fillStyle='rgba(254,240,138,.8)';g.font='500 8px '+FONT;
   g.fillText('消防車停畫面外',cr[0]+cr[2]/2,cr[1]+16)}}
 g.restore()}
function rr2(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()}
