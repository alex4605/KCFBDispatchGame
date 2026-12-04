// 戰術指揮：高危攻擊 RTF 聯合救護（孤狼攻擊／高危情境戒護）——熱暖冷區劃、警力編組與可視同步、可行動民眾與傷亡判定
'use strict';
Object.assign(TACK,{
 lonewolf:{f:[1,2],lay:'open',k:[3,4],b:0,nofire:1,sc:'rtf',rmode:'active',kinds:['lobby','shop','office','store','food','shelf']},
 tactical:{f:[2,4],lay:'corridor',k:[3,3],b:0,nofire:1,sc:'rtf',rmode:'standoff'}});
Object.assign(TAC_TASK,{rtf:'編成 RTF'});

// ===== 高危情境難度（0～3 級）：隨遊戲天數提高；複合式恐怖攻擊至少 2 級；訓練關卡固定 0 級 =====
// 難度越高：樓層越多、每層空間越多（K 越寬）；恐攻攻擊者越多、火力越強（fp：開火頻率與命中率倍率）
function tacRtfLv(inc){
 if(inc.train)return 0;
 const d=S.day||1;let lv=d<3?0:d<5?1:d<8?2:3;
 if(inc.k==='terror')lv=Math.min(3,Math.max(2,lv+1));
 return lv}
const TAC_RTF_LAY={
 lonewolf:[{f:[1,2],k:[3,4]},{f:[2,2],k:[4,4]},{f:[2,3],k:[4,5]},{f:[3,4],k:[5,6],st:2}],
 tactical:[{f:[2,4],k:[3,3]},{f:[3,4],k:[3,4]},{f:[3,5],k:[4,4]},{f:[4,6],k:[4,5]}],
 terror:[{f:[1,2],k:[3,4]},{f:[2,2],k:[4,4]},{f:[2,3],k:[4,5]},{f:[3,4],k:[5,6],st:2}]};
const TAC_RTF_LVN=['一般','升高','嚴重','極嚴重'];
function tacRtfScale(inc,T){
 const s=TAC_RTF_LAY[inc.k];if(!s||T.sc!=='rtf')return;
 const lv=tacRtfLv(inc);Object.assign(T,s[lv]);T.rlv=lv}

// 持械互毆：兩派人馬（甲方／乙方）各 2～4 人，手持依場景而異的近身器械，彼此纏鬥；不開槍
const TAC_RTF_MELEE={
 csite:['鋼筋','鐵鎚','鋼管','圓鍬'],ktv:['酒瓶','球棒','西瓜刀','椅子'],nightmkt:['西瓜刀','球棒','棍棒','安全帽'],
 road:['球棒','西瓜刀','棍棒','安全帽'],plaza:['棍棒','西瓜刀','球棒','旗桿'],shop:['棍棒','西瓜刀','球棒','酒瓶']};
// 器械外觀：長度（人身比例）、粗細、顏色、刃
const TAC_RTF_WPN={
 鋼筋:{l:2.4,w:.16,c:'#8b5a3c'},鋼管:{l:2.1,w:.24,c:'#9ca3af'},鐵鎚:{l:1.5,w:.18,c:'#7c5a3a',head:'#4b5563'},圓鍬:{l:2.3,w:.18,c:'#7c5a3a',head:'#6b7280'},
 酒瓶:{l:1,w:.34,c:'#2f6b3a'},球棒:{l:1.9,w:.32,c:'#b08a5a',taper:1},西瓜刀:{l:1.6,w:.22,c:'#e5e7eb',blade:1},
 棍棒:{l:1.9,w:.26,c:'#6b4a2a'},安全帽:{l:.9,w:.6,c:'#eab308',round:1},椅子:{l:1,w:.8,c:'#7a3a2a',box:1},旗桿:{l:2.6,w:.14,c:'#a16207'}};
// 兩派人數依空間多寡 4～7 人；同一派聚在一起、兩派相鄰（正在互毆）
function tacRtfBrawlInit(B,T,scored,threats,t0){
 const pool=TAC_RTF_MELEE[T.site]||TAC_RTF_MELEE.shop,R=rng;
 const near=scored.slice().sort((a,b)=>Math.abs(a.d-t0.d)-Math.abs(b.d-t0.d)||(a.f===t0.f?0:1)).slice(0,6);
 const nA=2+Math.floor(R()*2)+(scored.length>8&&R()<.5?1:0),nB=2+Math.floor(R()*2);
 threats.length=0;let id=1;
 for(let fac=0;fac<2;fac++)for(let j=0;j<(fac?nB:nA);j++){
  const cell=near[Math.min(near.length-1,fac*2+Math.floor(j/2))]||t0,pt=tacRtfCellPt(B,cell.c),wpn=pool[Math.floor(R()*pool.length)];
  threats.push({id:id++,fac,wpn,nm:(fac?'乙方':'甲方')+'持'+wpn+'男子',f:cell.f,c:cell.c,vf:cell.f,vgx:pt[0],vgy:pt[1],ang:fac?0:Math.PI,
   hp:.55+R()*.15,state:'active',mvT:8+R()*8,atkT:10+R()*6,fireT:1.5+R(),mobile:1,hat:T.site==='csite'&&R()<.6})}}

// 自主警力三層編組（絕不放進 B.sq，完全由現場警方自主調度）
const TAC_POL_TIER={
 patrol:{nm:'員警',min:2,max:4,atk:.034,pin:.55,spd:1.6,col:'#3b82f6'},
 swat:{nm:'霹靂小組',min:4,max:6,atk:.072,pin:.9,spd:1.35,col:'#1d4ed8'},
 npasog:{nm:'NPASOG',min:4,max:6,atk:.115,pin:1.25,spd:1.2,col:'#6366f1'},
 // 第 12 組：海軍陸戰隊特勤隊（ROCMCSSC），只在複合式恐怖攻擊出動；4~6 人編組＋軍用悍馬車，攜帶化防裝備
 marine:{nm:'陸戰隊特勤隊',min:4,max:6,atk:.13,pin:1.35,spd:1.15,col:'#4d7c0f'}};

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
   R.zoneLag[k]={target:nz,t:2.0+rng()*2.0}}}}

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
  ang:0,baseAng:0,fireT:.6+rng()*.8,tgtF:-1,tgtC:-1,tgtK:null,swT:0,swMax:3,aidT:0,aidNotified:null,carry:0,cvh:.75,
  vgx:pt[0],vgy:pt[1],arrT:S.t,blindT:0,supT:0,srT:0,recT:0,mv:0,walk:rng()*6};
 R.pol.push(p);
 if(!silent){
  radio(inc,'警方指揮',p.cs+'（'+n+'人）到場投入警戒與壓制作業（現場警力 '+R.pol.length+'/'+R.maxPol+' 組）。');
  if(tier==='marine')radio(inc,'警方指揮','國防部同意支援：海軍陸戰隊特勤隊（ROCMCSSC）'+n+' 人搭乘悍馬車抵達，攜帶化防裝備，編入第 '+R.pol.length+' 組投入攻堅。');
  if(tier!=='patrol')tacEvt(inc,B,'milestone',p.cs+'（'+n+'人）到場支援')}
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
  // 同一空間有多人時各自錯開站位（互毆兩派常擠在同處）
  if(R.threats.length>1){pt[0]+=((th.id*.618)%1-.5)*.36;pt[1]+=((th.id*.382+.2)%1-.5)*.3}
  if(th.vf!==th.f||th.vgx===undefined){th.vgx=pt[0];th.vgy=pt[1];th.vf=th.f;continue}
  if(th.swT>0)th.swT=Math.max(0,th.swT-dt);
  const dx=pt[0]-th.vgx,dy=pt[1]-th.vgy;
  th.vgx+=dx*lerp;th.vgy+=dy*lerp;
  if(th.state==='down'||th.hide)continue;
  const nearP=R.pol.find(p=>p.f===th.f&&(p.state==='engage'||p.state==='standoff'));
  const rv=R.mode==='brawl'&&!nearP?R.threats.find(o=>o.fac!==th.fac&&o.state!=='down'&&!o.hide&&o.f===th.f&&o.vgx!==undefined&&Math.hypot(o.vgx-th.vgx,o.vgy-th.vgy)<1.6):null;
  if(th.swT>0){}                                                         // 揮砍中：維持朝向對手
  else if(nearP&&nearP.vgx!==undefined)th.ang=Math.atan2(nearP.vgy-th.vgy,nearP.vgx-th.vgx);
  else if(rv)th.ang=Math.atan2(rv.vgy-th.vgy,rv.vgx-th.vgx);            // 互毆：面向敵對一方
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

function tacRtfInit(inc,B,T,put){
 const R=rng,N=B.L.N,rooms=N.filter(n=>n.ty==='room'&&!n.court);
 const pk=a=>a[Math.floor(R()*a.length)];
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
  const threats=[{id:1,nm:mode==='active'?'持械攻擊者':'武裝持槍嫌犯',f:t0.f,c:t0.c,vf:t0.f,vgx:pt0[0],vgy:pt0[1],ang:Math.PI,hp:mode==='brawl'?.65:1,state:'active',mvT:mode==='brawl'?15:mode==='active'?14:26,atkT:mode==='brawl'?13:10,fireT:mode==='brawl'?2.2:1.4,mobile:mode==='standoff'?0:1}];
  if(mode==='brawl')tacRtfBrawlInit(B,T,scored,threats,t0);
  // 複合式恐怖攻擊：2～3 名持長槍、著防彈背心的武裝恐怖分子分散據點，同步隨機攻擊
  else if(T.terror){
   // 攻擊者為複數：2 級 3 人、3 級 3～4 人（三層以上再加 1 人），分散在不同樓層據點；難度越高火力越強（步槍＋手榴彈）
   const lv=T.rlv||2,fp=lv>=3?1.7:1.4;
   const n=Math.min(5,(lv>=3?tacRint(3,4):3)+(B.F>=3&&lv>=3?1:0));
   threats[0].nm=lv>=3?'武裝恐怖分子（步槍・手榴彈）':'武裝恐怖分子（步槍）';threats[0].hp=2.6+(lv-2)*.4;threats[0].fireT=1.1;threats[0].armor=1;threats[0].fp=fp;
   const used=[t0];
   for(let j=1;j<n;j++){
    // 優先挑還沒有攻擊者的樓層，且離已有據點最遠的空間
    const free=scored.filter(s=>!used.some(u=>u.f===s.f&&u.c===s.c));if(!free.length)break;
    const nf=free.filter(s=>!used.some(u=>u.f===s.f)),pool=nf.length?nf:free;
    const t1=pool.slice().sort((a,b)=>Math.min(...used.map(u=>u.f===b.f?tacGd(B,u.c,b.c):9))-Math.min(...used.map(u=>u.f===a.f?tacGd(B,u.c,a.c):9))||b.d-a.d)[0];
    used.push(t1);const pt1=tacRtfCellPt(B,t1.c);
    threats.push({id:j+1,nm:threats[0].nm,f:t1.f,c:t1.c,vf:t1.f,vgx:pt1[0],vgy:pt1[1],ang:Math.PI,hp:2.3+(lv-2)*.4,armor:1,fp,state:'active',mvT:12+j*3,atkT:10-lv,fireT:1.2,mobile:1})}}
  // 孤狼多半持槍，少數是持刀隨機砍人（只能近身攻擊，警方仍持槍喝令制止）
  else if(mode==='active'&&inc.train!==6&&(/刀|砍/.test(T.txt||'')||!/槍/.test(T.txt||'')&&R()<.2)){threats[0].knife=1;threats[0].nm='持刀攻擊者'}
  else if(mode==='active'&&inc.train!==6&&B.F>=2&&R()<.25+(T.rlv||0)*.1&&scored.length>4){
   const t1=scored[Math.min(scored.length-1,3)],pt1=tacRtfCellPt(B,t1.c);
   threats.push({id:2,nm:'持械共犯',f:t1.f,c:t1.c,vf:t1.f,vgx:pt1[0],vgy:pt1[1],ang:Math.PI,hp:.85,state:'active',mvT:18,atkT:12,fireT:1.8,mobile:1})}
  B.rtf={mode,threats,pol:[],maxPol:mode==='brawl'?7:T.terror?12:8,terror:!!T.terror,polSeq:0,nextPolT:16,wave:2,zones:{},cleared:0,t0:S.t,
   swept:new Set(),locks:new Set(),smokes:[],sprays:[],flashes:[],marks:[],dust:new Map(),srchd:new Map(),phase:'cordon',intel:0,alarmT:0,sweepTot:reachRooms.length||B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court)).length,sweepDone:0,shots:[],polRepCnt:0,lastComT:0,
   civs:[],civEscaped:0,civWounded:0,polWounded:0,ffWounded:0,maxPolInj:2};
  tacRtfZones(B,true);
  // 傷患配置：暖區（可由 RTF 搶救）＋部分在熱區（待警方排除威脅後救出；部分由警方現場發現再通報指揮中心）
  let vt=0;
  const okRooms=reachRooms.length?reachRooms:B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court));
  const warmCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='warm');
  const hotCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='hot');
  const coldCells=okRooms.filter(x=>tacRtfZone(B,x.f,x.c)==='cold');
  const nWarm=inc.train===6?2:T.terror?tacRint(4,6)+Math.max(0,B.F-2):(mode==='active'?tacRint(3,5)+Math.max(0,B.F-2):tacRint(1,2)+(B.F>=4?1:0));
  const nHot=inc.train===6?1:T.terror?tacRint(2,3):(mode==='active'?tacRint(1,2):tacRint(1,2));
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
  if(T.terror){B.rtf.nextPolT=10;tacRtfSpawnPol(inc,B,'swat',true)}   // 恐攻：轄區霹靂小組已同步抵達
  B.of=t0.f;B.oc=t0.c;B.vtot=vt;
  const cR=B.rtf.civs.filter(c=>c.role==='run').length,cH=B.rtf.civs.filter(c=>c.role==='hide').length,cF=B.rtf.civs.filter(c=>c.role==='fight').length;
  B.sc.brief=(T.terror
   ?'複合式恐怖攻擊・襲擊區（RTF 聯合救護）：'+threats.length+' 名持長槍、著防彈背心的武裝恐怖分子分散於建物內同步攻擊，約 '+vt+' 名槍傷倒地傷患散落各區，另有 '+B.rtf.civs.length+' 名民眾正逃生／躲藏。國安層級全面動員：警力最多 12 組（員警／霹靂小組／NPASOG），第 12 組由國防部支援海軍陸戰隊特勤隊（ROCMCSSC，攜帶化防裝備）搭悍馬車到場。紅色熱區嚴禁消防進入；暖區傷患下達「編成 RTF」隨警進入止血後送。現場可能還有第二枚爆裂物或化學毒劑，注意其他分區回報。'
   :mode==='brawl'
   ?'持械互毆多傷患（RTF 聯合救護）：甲乙兩派共 '+threats.length+' 人（甲方 '+threats.filter(x=>!x.fac).length+'、乙方 '+threats.filter(x=>x.fac).length+' 人）手持'+[...new Set(threats.map(x=>x.wpn))].join('、')+'仍在互毆，'+vt+' 名刀傷／鈍傷倒地傷患散落各區！雙方未持槍，但器械近身揮砍危險；紅色熱區嚴禁消防單獨進入；警方快打部隊（員警／霹靂小組）將進場壓制清場，暖區傷患可下達「編成 RTF」隨警進入止血後送。'
   :mode==='active'
   ?'孤狼攻擊（RTF 聯合救護）：現場有 '+threats.length+' 名移動中的'+(threats[0].knife?'持刀攻擊者（無槍械，近身砍人）':'持械威脅')+'，約 '+vt+' 名倒地傷患散落各區，另有 '+B.rtf.civs.length+' 名可行動民眾正逃生／躲藏（跑離 '+cR+'、躲藏 '+cH+(cF?'、反擊 '+cF:'')+'）。紅色熱區嚴禁消防進入；警力（員警／霹靂小組／NPASOG，最多 8 組）將自主增援壓制並即時通報倒地傷患位置。對黃色暖區傷患可下達「編成 RTF」隨警進入急救；威脅排除後特勤將逐室清場，員警同步協助急救搬運傷患。'
   :'高危情境戒護（RTF 聯合救護）：武裝嫌犯據守 '+tacNm(B,t0.f,t0.c)+'，現場共 '+vt+' 名傷患／人質，建物內另有 '+B.rtf.civs.length+' 名民眾避難中（躲藏 '+cH+'、跑離 '+cR+(cF?'、反擊 '+cF:'')+'）。初期員警先行持槍對峙封控，待霹靂小組與 NPASOG 到場攻堅壓制，過程中警方會持續通報指揮中心傷患位置；暖區可下達「編成 RTF」隨警急救，威脅排除後特勤將逐室清場、員警協助急救搬運。')+(mode==='brawl'?'':'嫌犯多半沒有制式煙霧彈，常就地取用建物滅火器噴灑乾粉遮蔽視線、按下火警發信機干擾，並躲藏在桌下、櫃內等死角；警方須到最後目擊位置（LKP）逐室搜索。');
  if(T.rlv!==undefined)B.sc.brief+='【威脅等級：'+TAC_RTF_LVN[T.rlv]+'・建物 '+B.F+' 層、每層 '+rooms.length+' 個空間'+(threats.length>1?'、攻擊者 '+threats.length+' 人':'')+'】';
  return true}

// RTF 交火／受攻擊受傷機率分級：警員極低（防彈背心／盾牌與戰術掩蔽）、消防員中（無武器交火防護有限）、民眾高（無防護）
const TAC_RTF_HIT={
 pol:{patrol:.015,swat:.008,npasog:.005,marine:.004,ambushPatrol:.035,ambushSpec:.015},
 fire:{rtf:.28,unescorted:.42},
 civ:{exposed:.78,fight:.80,hiding:.65}};

// 依情境配置現場可行動民眾：Run（跑離，為主）、Hide（躲藏，為主）、Fight（反擊，極少）
function tacRtfCivInit(inc,B,R,mode,okRooms,t0){
 const rnd=rng,pk=a=>a[Math.floor(rnd()*a.length)];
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
function tacRtfHurtPol(inc,B,R,p,ambush,t){
 if(!p||p.n<=1||(R.polWounded||0)>=(R.maxPolInj||2))return false;
 const pw=R.mode==='psych'&&t&&typeof TAC_PSYCH_WPN!=='undefined'?TAC_PSYCH_WPN[t.pwk]||TAC_PSYCH_WPN.fists:null;
 const prob=(ambush?(p.tier==='patrol'?TAC_RTF_HIT.pol.ambushPatrol:TAC_RTF_HIT.pol.ambushSpec):(TAC_RTF_HIT.pol[p.tier]||TAC_RTF_HIT.pol.patrol))*(pw?pw.hit*Math.min(1.3,.45+pw.dmg*.5):1)*(t&&t.fp||1);
 if(rng()>=prob)return false;
 p.n=Math.max(1,p.n-1);if(p.mem&&p.mem.length>p.n)p.mem.length=p.n;
 R.polWounded=(R.polWounded||0)+1;
 if(pw){
  // 精神急症：員警遭患者手持器械所傷，由同組隊友帶出交救護車後送（不在屋內留下待救受困者）
  const pp=tacRtfPos(B,p);
  R.marks.push({f:p.f,x:pp[0],y:pp[1],txt:'🩸警員負傷',t:7,maxT:7});
  tacPatient(inc,B,pw.blade?.4+rng()*.2:.55+rng()*.25,p.cs);
  radio(inc,p.cs,'壓制過程中一名警員遭患者以'+pw.nm+(pw.blade?'割傷':'擊傷')+'，'+(pw.blade?'防彈背心未能護住手臂，':'')+'隊友帶出交救護組處置，其餘警力持續控制患者！');
  tacEvt(inc,B,'danger','警員遭失控患者以'+pw.nm+'所傷（'+tacNm(B,p.f,p.c)+'）');
  return true}
 const x=tacCel(B,p.f,p.c);
 if(x){
  const vh=.52+rng()*.22;
  x.vh=x.vic>0?Math.min(x.vh||1,vh):vh;x.vic=(x.vic||0)+1;B.vtot=(B.vtot||0)+1;
  x.polInj=(x.polInj||0)+1;x.polRep=1;x.rep=1;x.srch=Math.max(x.srch,1)}
 const pp=tacRtfPos(B,p);
 R.marks.push({f:p.f,x:pp[0],y:pp[1],txt:'🩸警員負傷',t:7,maxT:7});
 radio(inc,p.cs,R.mode==='brawl'||(t&&t.knife)?'緊急通報！'+tacNm(B,p.f,p.c)+' 一名警員遭'+(t&&t.knife?'刀械':'器械')+'砍傷倒地，隊友掩護止血，請求 RTF／救護接應！':'緊急通報！交火中 '+tacNm(B,p.f,p.c)+' 一名警員中彈負傷倒地，隊友掩護止血，請求 RTF／救護接應！');
 tacEvt(inc,B,'danger','警員交火負傷（'+tacNm(B,p.f,p.c)+'）');
 return true}

// 消防員遭威脅攻擊檢定（中機率受傷；遇熱區突變或未擊中亦迫使急撤並同步已知熱區）
function tacRtfHurtFire(inc,B,R,t,q){
 if(!q||q.down||q.f<0||q.ty==='robot')return false;
 if(R.mode==='psych'&&q.psyHitT>S.t){if(!q.rtfLock){q.task='exit';q.tf=-1;q.tc=0}return false} // 剛在暴力爆發瞬間受傷撤離中，不重複判定
 const tp=tacRtfPos(B,t),qp=tacRtfCellPt(B,q.c);
 R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:qp[0]+(rng()-.5)*.16,y1:qp[1]+(rng()-.5)*.16,fromPol:0,tier:'threat',t:.28,maxT:.28});
 tacRtfRevealZone(B,q.f,q.c);
 tacRtfRevealZone(B,t.f,t.c);
 const wasShift=!!(q.hotLagT>0||q.rtfPh==='retreat');
 q.hotLagT=0;q.hotLagMax=0;
 let armor=q.vcfg&&q.vcfg.rtfArmor?q.vcfg.rtfArmor:0;
 for(const u of onScene(inc))if(u.st==='work'&&u.vstats&&u.vstats.rtfArmor>armor)armor=u.vstats.rtfArmor;
 const emsG=q.ty==='ems'&&typeof hqGearStats==='function'?hqGearStats().ems:null;
 const stabOn=!!(emsG&&emsG.stabVest);
 const pw=R.mode==='psych'&&typeof TAC_PSYCH_WPN!=='undefined'?TAC_PSYCH_WPN[t.pwk]||TAC_PSYCH_WPN.fists:null;
 const noPolP=R.mode==='psych'&&(!R.pol||!R.pol.length);
 const isBlunt=(R.mode==='brawl'||R.mode==='psych')&&!t.knife&&!(pw&&pw.blade);
 const hHitM=isBlunt&&typeof tacHelmetHitMult==='function'?tacHelmetHitMult(q,false):1;
 const hDmgM=isBlunt&&typeof tacHelmetDmgMult==='function'?tacHelmetDmgMult(q,false):1;
 const helmOn=hDmgM<1;
 const prob=Math.min(.94,(q.rtfLock?TAC_RTF_HIT.fire.rtf:TAC_RTF_HIT.fire.unescorted)*(1-armor*.55)*(stabOn?emsG.stabHitMult:1)*hHitM*(pw?pw.hit:1)*(noPolP?1.65:1)*(t.fp||1));
 if(rng()<prob){
  R.ffWounded=(R.ffWounded||0)+1;
  const dmg=(inc.train===6||inc.train===7?(.22+rng()*.10):(.34+rng()*.22))*(1-armor*.5)*(stabOn?emsG.stabDmgMult:1)*hDmgM*(pw?pw.dmg*(stabOn?pw.vest:1):1)*(noPolP?1.25:1);
  q.hp=Math.max(inc.train===6||inc.train===7?.38:.22,q.hp-dmg);q.inj=1;
  const mel=R.mode==='brawl'||R.mode==='psych'||t.knife,who=R.mode==='psych'?'失控患者':t.knife?'持刀攻擊者':'滋事者',wp=R.mode==='psych'?(t.wpn||'拳腳／抓扯'):t.wpn||(t.knife?'刀':'器械');
  R.marks.push({f:q.f,x:qp[0],y:qp[1],txt:stabOn&&helmOn?'🦺防刺衣＋岩盔緩衝':stabOn?'🦺防刺背心緩衝':helmOn?'⛑️頭盔緩衝鈍擊':armor>0?'🦺防護衣緩衝負傷':mel?'🩸人員遭攻擊負傷':'🩸消防員中彈負傷',t:7,maxT:7});
  radio(inc,q.cs,(wasShift?(mel?'撤退途中遭'+who+'以'+wp+'攻擊！':'熱區突變撤退途中遭武裝嫌犯開火擊中！'):mel?'遭'+who+'以'+wp+'攻擊'+(noPolP?'（無警力保護）':'')+'！':'遭武裝嫌犯攻擊！')+tacNm(B,q.f,q.c)+(stabOn&&helmOn?'防刺背心與頭盔有效吸收衝擊，僅輕微擦挫傷，立即退回安全區！':stabOn?'防刺背心成功吸收主要衝擊，救護員僅輕微擦挫傷，立即退回安全區！':helmOn?(q.ty==='ems'?'ABS 救護岩盔護住頭部緩衝鈍擊，輕傷退回安全區！':'專業救助盔緩衝頭部衝擊，輕傷退回安全區！'):armor>0?'防彈背心吸收部分衝擊，隊員輕傷急撤回冷區！':'隊員負傷，緊急撤回冷區！'));
  tacEvt(inc,B,'danger','現場人員遭攻擊負傷（'+q.cs+'）');
  if(q.hp<.3){if(q.rtfLock)tacRtfUnlock(inc,B,q,'',true);tacDown(inc,B,q,mel?'遭'+who+'擊傷倒地':'遭武裝嫌犯攻擊倒地')}
  else{if(q.rtfLock)q.rtfPh='retreat';else q.task='exit';q.tf=-1;q.tc=0}
  return true}
 if(!(q._rtfMissW>S.t)){q._rtfMissW=S.t+10;const melM=R.mode==='brawl'||R.mode==='psych'||t.knife,whoM=R.mode==='psych'?'失控患者':t.knife?'持刀攻擊者':'滋事者';
  radio(inc,q.cs,melM?(wasShift?'撤退途中遭'+whoM+'撲抓，幸及時閃開，全速撤回冷區！':'遭'+whoM+'揮打撲抓，幸及時閃開！立即拉開距離撤回冷區！'):(wasShift?'熱區突變急撤途中遭嫌犯開火！幸未擊中，全速撤回冷區！':'遭嫌犯開火威脅，幸未擊中！立即撤回冷區掩蔽！'))}
 if(q.rtfLock&&q.rtfPh!=='out'){q.rtfPh='retreat';q.tf=-1;q.tc=0}
 else if(!q.rtfLock){q.task='exit';q.tf=-1;q.tc=0}
 return false}

// 民眾遭威脅攻擊檢定（高機率受傷；受傷倒地轉為現場傷患待救護車後送）
function tacRtfHurtCiv(inc,B,R,t,cv,ctx){
 if(!cv||cv.state==='down'||cv.state==='escaped')return false;
 const tp=tacRtfPos(B,t),cp=tacRtfPos(B,cv);
 R.shots.push({f:t.f,x0:tp[0],y0:tp[1],x1:cp[0]+(rng()-.5)*.14,y1:cp[1]+(rng()-.5)*.14,fromPol:0,tier:'threat',t:.28,maxT:.28});
 const prob=Math.min(.95,(ctx==='fight'?TAC_RTF_HIT.civ.fight:ctx==='hiding'?TAC_RTF_HIT.civ.hiding:TAC_RTF_HIT.civ.exposed)*(1+((t&&t.fp||1)-1)*.4));
 if(rng()<prob){
  cv.state='down';R.civWounded=(R.civWounded||0)+1;
  const x=tacCel(B,cv.f,cv.c);
  if(x){
   const vh=.40+rng()*.28;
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
