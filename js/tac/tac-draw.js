// 戰術指揮繪製：主繪製流程 drawTac() 與各圖層繪製函式（周邊、車輛、屋頂、樓層、水帶、小組、側欄與檢視卡）
'use strict';

function tacDrawSurroundings(g,G,B,T){
 // 四周：道路（含名稱與大型車限制）、鄰棟、水域
 for(const s of ['w','e','n','s']){const b=G.band[s],d=B.sd[s];
  if(d.road){g.fillStyle=d.big?'#2a2a27':'#232320';g.fillRect(b[0],b[1],b[2],b[3]);
   g.strokeStyle='rgba(233,231,224,.16)';g.setLineDash([12,10]);g.beginPath();
   if(s==='n'||s==='s'){g.moveTo(b[0],b[1]+b[3]/2);g.lineTo(b[0]+b[2],b[1]+b[3]/2)}else{g.moveTo(b[0]+b[2]/2,b[1]);g.lineTo(b[0]+b[2]/2,b[1]+b[3])}
   g.stroke();g.setLineDash([]);tacRoadDeco(g,b,d,s);
   TAC.hits.push({t:'side',s,x:b[0],y:b[1],w:b[2],h:b[3]})}
  else{tacBandBg(g,b,d,s,T);
   if(B.exp[s]!==undefined){const ex=B.exp[s];
    if(ex>.02){g.fillStyle=B.expL[s]?'rgba(255,90,30,'+(.35+.15*Math.sin(T*6)).toFixed(2)+')':'rgba(255,110,40,'+(ex*.5).toFixed(2)+')';g.fillRect(b[0],b[1],b[2],b[3])}
    TAC.hits.push({t:'side',s,x:b[0],y:b[1],w:b[2],h:b[3]})}
   if(!TAC_BANDT[d.nm]){g.strokeStyle='rgba(255,255,255,.05)';g.lineWidth=1;g.beginPath();
    for(let k=-b[3];k<b[2];k+=10){g.moveTo(b[0]+k,b[1]+b[3]);g.lineTo(b[0]+k+b[3],b[1])}g.save();g.rect(b[0],b[1],b[2],b[3]);g.clip();g.stroke();g.restore()}}}
 for(const s of TAC_SIDES){const b=G.band[s],d=B.sd[s];
  g.font='11px '+FONT;g.fillStyle=d.road?(d.big?'#9d9a92':'#e9a13b'):'#6b6960';g.textBaseline='middle';
  const showExp=B.exp[s]!==undefined&&(!tacNoFire(B)||B.exp[s]>0||B.expL[s]);
  const lb=TAC_SDN[s]+'側 '+d.nm+(d.road&&!d.big?'（大型車禁入）':'')+(showExp?(B.expL[s]?' 已延燒！':' 受熱 '+Math.round(B.exp[s]*100)+'%'):'');
  if(B.exp[s]>.5)g.fillStyle='#ff8a6a';
  if(s==='n'||s==='s'){g.textAlign='left';g.fillText(lb,b[0]+6,b[1]+b[3]/2)}
  else{g.save();g.translate(b[0]+b[2]/2,b[1]+b[3]-8);g.rotate(-Math.PI/2);g.textAlign='left';g.fillText(lb,0,0);g.restore()}}}

function tacDrawVehicles(g,inc,B,G,T){
 // 車輛：依真實車長與間距停在建物各側道路上（見 tacParkPlan）；停不下的列為「已抵達（畫面外）」
 const TP={},PL=tacParkPlan(inc,B,G);TAC.off=PL.off;TAC.tp=TP;
 const bd=G.band;
 for(const v of PL.cars){const u=v.u;
  // 駛入動畫：到場（u.at）後約 1.5 秒遊戲時間內，從畫面外那一端沿道路滑入並減速停進車位
  const ar=Math.min(1,Math.max(0,(S.t-(u.at??-99))/1.5)),ease=1-Math.pow(1-ar,3);
  const from=(v.vert?bd.s[1]:bd.e[0])+v.len*.6;
  const x=v.vert?v.x:from+(v.x-from)*ease,y=v.vert?from+(v.y-from)*ease:v.y;
  TP[u.id]=[x,y];
  g.save();if(v.ghost)g.globalAlpha=.45;
  g.translate(x,y);g.rotate(v.vert?-Math.PI/2:Math.PI);   // 車頭朝行駛方向
  tacVeh(g,u,T,v.len,v.wid,ar<1?.35+(1-ease)*.65:0);g.restore();
  g.fillStyle='rgba(236,234,227,'+(.55*ar).toFixed(2)+')';g.font='9px '+FONT;g.textAlign='center';
  const lo=v.wid/2+4;
  if(v.vert){g.save();g.translate(x+(v.s==='w'?lo+6:-lo-6),y);g.rotate(-Math.PI/2);g.textBaseline='middle';g.fillText(u.cs,0,0);g.restore()}
  else{g.textBaseline=v.s==='n'?'bottom':'top';g.fillText(u.cs,x,v.s==='n'?y-lo:y+lo)}}
 // 畫面外的車：在各側道路末端標示數量
 for(const s of TAC_SIDES){const n=PL.off.filter(o=>o.s===s).length;if(!n)continue;const e=PL.edge[s];TP.off=TP.off||{};
  g.fillStyle='rgba(10,10,9,.8)';const lb='畫面外 '+n+' 輛 '+(s==='n'||s==='s'?'→':'↓');g.font='600 10px '+FONT;const tw=g.measureText(lb).width+10;
  scRR(g,e[0]-tw/2,e[1]-8,tw,16,4);g.fill();g.fillStyle='#e9a13b';g.textAlign='center';g.textBaseline='middle';g.fillText(lb,e[0],e[1])}
 for(const o of PL.off)TP[o.u.id]=PL.edge[o.s];
 // 消防栓與供水管（非火災且非化災不顯示）
 if(B.hyd&&(!tacNoFire(B)||(B.chem&&!B.chem.nochem))){const b=G.band[B.hyd.side],s=B.hyd.side;
  const hp=s==='n'||s==='s'?[Math.min(b[0]+b[2]-20,G.bx+G.bw+40),b[1]+b[3]/2]:[b[0]+b[2]/2,Math.min(b[1]+b[3]-20,G.by+G.bh+40)];
  const sup=B.sq.find(q=>q.ty==='pump'&&q.tside===s&&!q.tmv);
  if(sup&&TP[sup.u]){g.strokeStyle='rgba(125,179,232,.85)';g.lineWidth=4;g.beginPath();g.moveTo(hp[0],hp[1]);g.lineTo(TP[sup.u][0],TP[sup.u][1]);g.stroke()}
  g.fillStyle='#c8332c';g.beginPath();g.arc(hp[0],hp[1],8,0,TAU);g.fill();g.fillStyle='#fff';g.font='600 9px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('栓',hp[0],hp[1]);
  g.fillStyle=sup?'#7db3e8':'#e2564f';g.font='10px '+FONT;g.fillText(tacHydN(B)+' '+B.hyd.d+'m'+(sup?'':B.hyd.draft?'（未吸水）':'（未佔水）'),hp[0],hp[1]+(s==='n'||s==='s'?16:-16))}
 return TP}

function tacDrawEntrances(g,B,G,TP,vf,t,T){
 // 出入口（1F）、送水口、正壓排煙送風機
 const accEnt=B.ents.find(x=>x.side===B.arr)||B.ents[0];
 for(const e of B.ents){const d=tacEDoor(G,e),hz=e.side==='n'||e.side==='s',ef=tacEF(B,e);
  if(tacAcc(B)&&vf===B.bf&&e===accEnt){const dv=TAC_SDV[e.side],bx2=d[0]+dv[0]*40+(dv[0]?0:-34),by2=d[1]+dv[1]*40+(dv[1]?0:-34);
   g.fillStyle='#e9e7e0';g.fillRect(bx2-9,by2-7,18,14);g.fillStyle='#2a2a27';for(let k=0;k<3;k++)g.fillRect(bx2-7,by2-5+k*4,14,2);
   g.fillStyle='#e9a13b';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('管制板',bx2,by2+8)}
  if(e.free)continue;
  if(e.gate){if(vf===B.bf){
   g.fillStyle=e.lock&&e.known?'#b91c1c':e.open?'#2f855a':'#d97706';
   if(hz)g.fillRect(d[0]-t*.22,d[1]-3.5,t*.44,7);else g.fillRect(d[0]-3.5,d[1]-t*.22,7,t*.44);
   g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;
   if(hz)g.strokeRect(d[0]-t*.22,d[1]-3.5,t*.44,7);else g.strokeRect(d[0]-3.5,d[1]-t*.22,7,t*.44);
   g.fillStyle=e.lock&&e.known?'#fca5a5':'#e5e0d4';g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText((e.gateNm||'閘門')+(e.lock&&e.known?'（鎖）':''),d[0]+TAC_SDV[e.side][0]*20,d[1]+TAC_SDV[e.side][1]*14)}continue}
  if(e.shop||e.ramp){if(vf===ef){g.fillStyle=e.lock&&e.known?'#8a2f2a':'#6b6960';if(hz)g.fillRect(d[0]-t*.22,d[1]-3,t*.44,6);else g.fillRect(d[0]-3,d[1]-t*.22,6,t*.44);
   g.fillStyle='#cfc9bb';g.font='9px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText((e.ramp?'車道':'鐵捲門')+(e.lock&&e.known?'（鎖）':''),d[0]+TAC_SDV[e.side][0]*22,d[1]+TAC_SDV[e.side][1]*12)}continue}
  if(e.lock&&e.known&&vf===B.bf){g.fillStyle='#8a2f2a';if(hz)g.fillRect(d[0]-t*.18,d[1]-4,t*.36,8);else g.fillRect(d[0]-4,d[1]-t*.18,8,t*.36);
   g.fillStyle='#ff8a6a';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('上鎖',d[0]-TAC_SDV[e.side][0]*16,d[1]-TAC_SDV[e.side][1]*14)}
  if(B.dcS&&B.dcS.has(e.side)&&vf===B.bf){g.fillStyle='#e9a13b';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('門控',d[0]+TAC_SDV[e.side][0]*30,d[1]+TAC_SDV[e.side][1]*28)}
  g.fillStyle=vf===B.bf?'#e9a13b':'rgba(233,161,59,.35)';
  if(hz)g.fillRect(d[0]-t*.16,d[1]-3,t*.32,6);else g.fillRect(d[0]-3,d[1]-t*.16,6,t*.32);
  if(vf===B.bf){g.font='10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('入口',d[0]+TAC_SDV[e.side][0]*14,d[1]+TAC_SDV[e.side][1]*12)}}
 if(B.sp&&!tacNoFire(B)){const d=tacDoor(G,B.sp.side),dv=TAC_SDV[B.sp.side],hz=B.sp.side==='n'||B.sp.side==='s';
  const p=[d[0]+(hz?t*.45:0)+dv[0]*6,d[1]+(hz?0:t*.45)+dv[1]*6];
  const su=B.sq.find(q=>q.u===B.sp.u);
  if(B.sp.on&&su&&TP[su.u]){g.strokeStyle='rgba(125,179,232,.9)';g.lineWidth=3.5;g.beginPath();g.moveTo(TP[su.u][0],TP[su.u][1]);g.lineTo(p[0],p[1]);g.stroke()}
  g.fillStyle=B.sp.on?'#7db3e8':'#8d8a81';g.beginPath();g.arc(p[0],p[1],6,0,TAU);g.fill();
  g.fillStyle='#eceae3';g.font='10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(B.sp.on?'送水口 加壓中':'送水口',p[0]+dv[0]*30+(hz?0:0),p[1]+dv[1]*14+(hz?0:-14))}
 if(B.ppv&&B.ppvSide){const d=tacDoor(G,B.ppvSide),dv=TAC_SDV[B.ppvSide],fx=d[0]+dv[0]*22,fy=d[1]+dv[1]*22;
  g.fillStyle='#3a3d44';g.beginPath();g.arc(fx,fy,10,0,TAU);g.fill();
  g.strokeStyle='#c9d0d8';g.lineWidth=2;g.beginPath();for(let k=0;k<3;k++){const a=T*14+k*TAU/3;g.moveTo(fx,fy);g.lineTo(fx+Math.cos(a)*9,fy+Math.sin(a)*9)}g.stroke()}}

function tacDrawRoutesAndHoses(g,inc,B,G,TP,vf,t,T){
 // 預計路線與指定空間：小組往目標走的路線（虛點線），目標空間外框閃動；選取中的小組最明顯
 const TCOL={attack:'125,179,232',trans:'125,179,232',guard:'125,179,232',hydro:'125,179,232',hold:'125,179,232',
  search:'93,202,165',search2:'93,202,165',pitchlad:'93,202,165',aeriallad:'250,204,21',bsrch:'56,189,248',throw:'56,189,248',trv:'250,204,21',rtf:'96,165,250',roofres:'226,86,79',ritgo:'226,86,79',carry:'226,86,79',
  confine:'233,161,59',force:'233,161,59',dctrl:'233,161,59',carrygas:'233,161,59',overhaul:'240,120,60',vent:'175,169,236',npv:'175,169,236',vvent:'175,169,236',move:'236,234,227'};
 if(vf<=B.F)for(const q of B.sq){
  const cc=q.escort&&q.carry?'56,189,248':TCOL[q.task];if(!cc||q.down)continue;
  const sel=TAC.sq===q.u,al=sel?.85:.35;
  // 路線（包含徒步引導可行動民眾的避煙安全撤出路線）
  if(q.tf>=0&&(q.f!==q.tf||q.c!==q.tc)){
   let pts=[];
   if(q.f>=0)pts=[[q.f,q.c]].concat(tacPath(B,q.f,q.c,q.tf,q.tc,q));
   else{const e=q.ent||tacBestEnt(B,q.side,q.tf,q.tc,false,q);if(e)pts=[[tacEF(B,e),e.c]].concat(tacPath(B,tacEF(B,e),e.c,q.tf,q.tc,q))}
   const on=pts.filter(p=>p[0]===vf);
   if(on.length){g.strokeStyle='rgba('+cc+','+al+')';g.lineWidth=sel?2:1.4;g.setLineDash([2,5]);g.lineDashOffset=-T*12;g.beginPath();
    if(q.f===vf){const pp=tacSqPos(B,G,q,0);if(pp)g.moveTo(pp[0],pp[1])}
    else if(q.f<0&&vf===tacEF(B,q.ent||{})&&q.ent){const d=tacEDoor(G,q.ent);g.moveTo(d[0],d[1])}
    on.forEach((p,k)=>{const c=G.ctr(p[1]);if(k===0&&q.f!==vf&&!(q.f<0&&q.ent&&vf===tacEF(B,q.ent)))g.moveTo(c[0],c[1]);else g.lineTo(c[0],c[1])});
    g.stroke();g.setLineDash([])}}
  else if(q.escort&&q.carry>0&&q.f>=0&&q.tf<0&&!q.escWait&&typeof tacEscortExitPath==='function'){
   const ep=tacEscortExitPath(B,q),on=ep.filter(p=>p[0]===vf);
   const lastIdx=ep.findIndex(p=>p[0]<0),prevExit=lastIdx>=0?(lastIdx>0?ep[lastIdx-1]:[q.f,q.c]):null;
   const exitHere=!!(prevExit&&prevExit[0]===vf);
   if(on.length||exitHere){
    g.strokeStyle='rgba('+(q.buddyMask?'56,189,248':'93,202,165')+','+(sel?.9:.48)+')';g.lineWidth=sel?2.2:1.5;g.setLineDash([3,5]);g.lineDashOffset=-T*12;g.beginPath();
    let started=false;
    if(q.f===vf){const pp=tacSqPos(B,G,q,0);if(pp){g.moveTo(pp[0],pp[1]);started=true}}
    for(const p of on){const c=G.ctr(p[1]);if(!started){g.moveTo(c[0],c[1]);started=true}else g.lineTo(c[0],c[1])}
    if(exitHere&&started){
     const lads=typeof tacLadderOpenAt==='function'?tacLadderOpenAt(B,vf,prevExit[1]):[];
     const ent=vf<=B.bf?B.ents.find(e=>e.c===prevExit[1]&&tacEF(B,e)===vf&&!(e.shop&&e.lock)):null;
     const exPt=ent?tacEDoor(G,ent):lads.length?tacWinPt(G,prevExit[1],lads[0].side):null;
     if(exPt)g.lineTo(exPt[0],exPt[1])}
    g.stroke();g.setLineDash([])}}
  // 指定空間
  const ex=q.task==='trans'||q.task==='sky'||q.task==='pitchlad'||q.ty==='ladder';
  const tf=ex?q.lf:q.task==='vvent'?B.F-1:q.tf,tc=ex?q.lc:q.task==='vvent'?q.vc:q.tc;
  if(tf===vf&&tc!==undefined&&tf>=0&&q.task!=='idle'&&q.task!=='rit'&&q.task!=='exit'){const r=G.r(tc),pu=.5+.5*Math.sin(T*5+tacUidN(q.u));
   g.strokeStyle='rgba('+cc+','+(al*(.5+.5*pu)).toFixed(2)+')';g.lineWidth=sel?3:2;g.setLineDash([6,4]);g.lineDashOffset=T*20;
   g.strokeRect(r[0]+4+pu*2,r[1]+4+pu*2,r[2]-8-pu*4,r[3]-8-pu*4);g.setLineDash([])}
  if((q.task==='force'||q.task==='dctrl')&&q.dside&&vf===B.bf){const d=tacDoor(G,q.dside),pu=.5+.5*Math.sin(T*5);
   g.strokeStyle='rgba('+cc+','+(al*(.6+.4*pu)).toFixed(2)+')';g.lineWidth=2;g.beginPath();g.arc(d[0],d[1],10+pu*4,0,TAU);g.stroke()}
  // 架梯遇一般鐵窗自動剪除火花效果
  if((q.task==='pitchlad'||q.task==='aeriallad')&&q.ladCut&&q.cutSide&&q.lf===vf&&q.lc!==undefined){
   const wp=tacWinPt(G,q.lc,q.cutSide);
   for(let k=0;k<5;k++){const a2=T*18+k*1.3,d2=3+((T*40+k*7)%9);g.fillStyle=k%2?'#fef08a':'#f97316';g.beginPath();g.arc(wp[0]+Math.cos(a2)*d2,wp[1]+Math.sin(a2)*d2,1.6,0,TAU);g.fill()}}}
 // 水線：從供水車沿道路拉到入口，再沿入室路線拉到人員身上。
 // 充水時飽滿鮮明（線越粗水壓越高）；未出水（沒水、燒破、壓力不足、尚未分到水）就扁掉變淡
 let li=0;const entN={};
 for(const q of B.sq){
  if(!(q.line||(TAC_WET[q.task]&&q.task!=='master')))continue;li++;
  const eK=((q.line&&q.lent)||q.inEnt||q.ent||{side:q.ws||'x'}).side,eI=entN[eK]=(entN[eK]||0)+1,eo=(eI-1)*5;
  const off=(li%4-1.5)*3,charged=q.line&&q.pf>0&&!(q.burst>0)&&waterOK(inc);
  const col=q.burst>0?((T*4)%1<.5?'rgba(226,86,79,.9)':'rgba(226,86,79,.25)'):charged?tacPfCol(q.pf,.95):'rgba(150,170,190,.3)';
  const lw=charged?2+2.2*q.pf:1.1;
  const pen=c2=>{g.strokeStyle=c2;g.lineWidth=lw;if(charged){g.setLineDash([10,4]);g.lineDashOffset=-T*30*Math.max(.2,q.pf)}else g.setLineDash([])};
  pen(col);
  if(q.ty==='ladder'){
   if(q.lf===vf&&TP[q.u]&&q.ext>0&&q.lside){const w=tacWinPt(G,q.lc,q.lside),tp=TP[q.u];
    g.beginPath();g.moveTo(tp[0],tp[1]);g.lineTo(tp[0]+(w[0]-tp[0])*q.ext,tp[1]+(w[1]-tp[1])*q.ext);g.stroke()}
   g.setLineDash([]);continue}
  const sp=q.line&&q.src==='sp',lu=q.lu||q.u,tp=TP[lu];
  const ts=(B.sq.find(x=>x.u===lu)||q).tside;
  if(q.task==='cover'){const b=G.band[q.cside];if(tp&&b){
   const org=q.vol?(tacSqPos(B,G,q,0)||tp):tp;
   if(q.vol&&org!==tp){g.beginPath();g.moveTo(tp[0],tp[1]);const ps=tacHoseOut(B,G,ts,tp,q.ws||q.side,org,eo);for(let k=1;k<ps.length;k++)g.lineTo(ps[k][0],ps[k][1]);g.stroke()}
   const cx=Math.max(b[0],Math.min(b[0]+b[2],org[0])),cy=Math.max(b[1],Math.min(b[1]+b[3],org[1]));
   g.beginPath();g.moveTo(org[0],org[1]);g.lineTo(cx,cy);g.stroke();g.setLineDash([]);
   if(charged){g.fillStyle='rgba(170,210,245,.5)';for(let k=0;k<6;k++){const ph=(T*2+k/6)%1;g.beginPath();g.arc(org[0]+(cx-org[0])*ph,org[1]+(cy-org[1])*ph,3+ph*8,0,TAU);g.fill()}}}
   g.setLineDash([]);continue}
  // 過渡射水：車 → 沿道路 → 窗外的射水手
  if(q.task==='sky'){g.setLineDash([]);continue} // 車頂砲塔：不拉水帶
  if(q.task==='trans'){const pp=tacSqPos(B,G,q,0);if(tp&&pp){g.beginPath();g.moveTo(tp[0],tp[1]);
    const ps=tacHoseOut(B,G,ts,tp,q.ws||q.side,pp,eo);for(let k=1;k<ps.length;k++)g.lineTo(ps[k][0],ps[k][1]);g.stroke()}
   g.setLineDash([]);continue}
  const ent=(q.line&&q.lent)||q.inEnt||q.ent;
  g.beginPath();
  const ef=ent?tacEF(B,ent):B.bf;
  if(!sp&&ent&&tp){const d=tacEDoor(G,ent);
   if(vf!==ef){g.stroke();pen(charged?tacPfCol(q.pf,.35):'rgba(150,170,190,.15)');g.beginPath()} // 地面段在其他樓層畫淡
   const ps=tacHoseOut(B,G,ts,tp,ent.side,d,eo);g.moveTo(ps[0][0],ps[0][1]);for(let k=1;k<ps.length;k++)g.lineTo(ps[k][0],ps[k][1]);
   if(q.f<0){const pp=tacSqPos(B,G,q,0);if(pp&&vf===ef)g.lineTo(pp[0],pp[1])}
   if(vf!==ef){g.stroke();pen(col);g.beginPath()}}
  // 本層經過的節點：從入口（或送水口出水的樓梯間）沿入室路線到人員（含 RF 屋頂）
  const f0=sp?q.f:ef,c0=sp?tacNearStair(B,q.f,q.c):ent?ent.c:0;
  if(q.f>=0&&vf<=B.F){const pts=[[f0,c0]].concat(tacPath(B,f0,c0,q.f,q.c,{noLad:true})).filter(p=>p[0]===vf);
   let first=!(vf===ef&&!sp&&ent&&tp);
   for(const p of pts){const c=G.ctr(p[1]);if(first){g.moveTo(c[0]+off,c[1]+off);first=false}else g.lineTo(c[0]+off,c[1]+off)}
   if(q.f===vf){const pp=tacSqPos(B,G,q,0);if(pp&&pts.length)g.lineTo(pp[0],pp[1])}
   else if(pts.length===1&&vf!==B.bf){const c=G.ctr(pts[0][1]);g.lineTo(c[0]+off,c[1]-t*.5)}}
  g.stroke();g.setLineDash([])}
 // 雲梯：只畫在目標樓層
 for(const q of B.sq){
  if(q.ty!=='ladder'||q.lf!==vf||!q.lside||q.task==='idle'||!TP[q.u]||q.tmv)continue;
  const mid={n:[G.bx+G.bw/2,G.by],s:[G.bx+G.bw/2,G.by+G.bh],w:[G.bx,G.by+G.bh/2],e:[G.bx+G.bw,G.by+G.bh/2]};
  const tp=TP[q.u],w=q.task==='roofres'?mid[q.lside]:q.task==='roof'?tacDoor(G,q.lside):tacWinPt(G,q.lc,q.lside);
  const bx=tp[0],by=tp[1],ex=bx+(w[0]-bx)*q.ext,ey=by+(w[1]-by)*q.ext,a=Math.atan2(ey-by,ex-bx),nx=-Math.sin(a)*5,ny=Math.cos(a)*5;
  g.strokeStyle=q.task==='aeriallad'?'#facc15':'#d8d4c8';g.lineWidth=2;g.beginPath();g.moveTo(bx+nx,by+ny);g.lineTo(ex+nx,ey+ny);g.moveTo(bx-nx,by-ny);g.lineTo(ex-nx,ey-ny);
  const len=Math.hypot(ex-bx,ey-by);for(let k=7;k<len;k+=7){const u=k/len;g.moveTo(bx+(ex-bx)*u+nx,by+(ey-by)*u+ny);g.lineTo(bx+(ex-bx)*u-nx,by+(ey-by)*u-ny)}g.stroke();
  if(q.ext>=1){tacMan(g,ex,ey,5,'#f3c43b',a,{scba:1});
   if(q.task==='master'&&q.line&&q.pf>0){const c=G.ctr(q.lc);g.fillStyle='rgba(170,210,245,.5)';for(let k=0;k<6;k++){const ph=(T*2+k/6)%1;
    g.beginPath();g.arc(ex+(c[0]-ex)*ph,ey+(c[1]-ey)*ph,3+ph*7,0,TAU);g.fill()}}}
  const lpr=tacTaskProg(inc,B,q);if(lpr)tacDrawTaskBar(g,ex,ey+10,lpr,T)}}

// 統一作業進度與阻塞判定：回傳 {p,l,col,warn}（進度條）、{pulse:1,l,col}（持續作業脈動條）或 {wait,col,hold}（阻塞／待援警示）；純移動與待命回傳 null
function tacTaskProg(inc,B,q){
 if(!q||q.down||q.gone)return null;
 const k=q.task,cl=tacIn(q)?tacCel(B,q.f,q.c):null,atTgt=tacIn(q)&&q.f===q.tf&&q.c===q.tc;
 const clamp=v=>Math.max(0,Math.min(1,v));
 // 1. 立即性阻塞／特殊狀態（優先於任務進度條，讓指揮官一眼看出卡在哪）
 if(q.escort&&q.carry>0&&q.escWait)return{wait:'避熱待援',col:'#ef4444'};
 if(q.burst>0)return{p:clamp(1-q.burst/8),l:'水帶搶修',col:'#ef4444'};
 if(k==='decon'){
  if(q.dqw)return{wait:'排隊除污',col:'#f59e0b'};
  if(q.dcNeed>0)return{p:clamp((q.wk||0)/q.dcNeed),l:'除污中',col:'#38bdf8'};
  return{pulse:1,l:'除污中',col:'#38bdf8'}}
 if(k==='dress'){
  const need=typeof tacDressT==='function'?tacDressT(q,q.ppeT):10;
  return{p:clamp((q.wk||0)/Math.max(1,need)),l:'著裝中',col:'#a78bfa'}}
 if(!tacIn(q)&&!tacReady(q)){
  const dur=Math.max(2,(q.epa?0:(typeof tacDressN==='function'?tacDressN(B,q):4))+(q.off?(q.offD||18)/(B.st.stage?18:12):0));
  return{p:clamp(1-(q.rdy-S.t)/dur),l:'停車整裝',col:'#94a3b8'}}
 if(q.refill==='none'&&q.air<1)return{wait:'缺備用瓶',col:'#ef4444'};
 if((!tacIn(q)||k==='fwdref')&&q.air<1&&q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat'&&q.refill){
  return{p:clamp(q.air),l:q.refill==='air'?'充填換瓶':'更換氣瓶',col:'#38bdf8'}}
 // 2. 行進中的門控／接面罩／破門／敲門／天花板掃射（非純步行，而是卡在門口作業）
 if(q.mkT>0){const mt=typeof hqGearStats==='function'?hqGearStats().fire.maskTime:3;return{p:clamp(q.mkT/Math.max(1,mt)),l:'接肺力閥',col:'#38bdf8'}}
 if(q.knk>0)return{p:clamp(q.knk/2.2),l:'敲門確認',col:'#fbbf24'};
 if(q.frc>0){
  const lockE=q.f<0&&q.ent&&q.ent.lock?q.ent:null;
  const gsM=typeof hqGearStats==='function'?hqGearStats():null;
  const spd=(q.vcfg?(lockE?q.vcfg.sawMult:q.vcfg.breakMult):1)*(q.ty==='robot'&&q.vcfg&&q.vcfg.roboFront?1.35:1)*(gsM&&q.ty==='resc'?gsM.rescue.workMult:1);
  const need=(q.ty==='resc'?4:q.ty==='robot'?6:9)/(q.usar?1.6:1)/Math.max(.5,spd);
  return{p:clamp(q.frc/need),l:lockE&&lockE.gate?'剪鎖開門':'破門中',col:'#f59e0b'}}
 if(q.dpK)return{p:clamp((q.dpT||0)/Math.max(1,(typeof TAC_DP!=='undefined'?TAC_DP.cyc*2:8))),l:'門控脈衝',col:'#38bdf8'};
 if(q.cSwpK)return{p:clamp((q.cSwpT||0)/2.5),l:'掃射天花板',col:'#60a5fa'};
 // 3. 純移動或待命不顯示進度條
 if(k==='idle'||k==='move'||k==='exit'||k==='carry'||k==='station'||k==='rit'||k==='fwdgo'||q.tmv)return null;
 // 4. 雲梯車作業
 if(q.ty==='ladder'){
  if(q.ext<1)return{p:clamp(q.ext),l:'架設雲梯',col:'#fbbf24'};
  if(k==='aeriallad')return q.ladCut?{p:clamp((q.wk||0)/5.5),l:'剪除鐵窗',col:'#f59e0b'}:{pulse:1,l:'通道維持',col:'#34d399'};
  if(k==='master'){
   const lc=tacCel(B,q.lf,q.lc);
   if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
   if(B.rf&&B.rf.h>0&&inc.pow<2&&(q.lf===B.F-1||q.lf===B.F))return{pulse:1,l:'遠距水霧',col:'#f59e0b',warn:'帶電'};
   return{p:lc?clamp(1-lc.h):1,l:'雲梯射水',col:'#38bdf8'}}
  if(k==='ladder'){
   const lc=tacCel(B,q.lf,q.lc);
   if(lc&&lc.srch<1)return{p:clamp(lc.srch),l:'窗口搜索',col:'#34d399'};
   return{p:clamp((q.wk||0)/6),l:'雲梯救人',col:'#4ade80'}}
  if(k==='roofres')return!B.roofS?{p:clamp((q.wk||0)/5),l:'屋頂搜索',col:'#34d399'}:{p:clamp((q.wk||0)/8),l:'屋頂救人',col:'#4ade80'};
  if(k==='vvent')return{p:clamp((q.wk||0)/10),l:'屋頂開孔',col:'#f59e0b'};
  if(k==='veis')return q.vp===0?{p:clamp((q.wk||0)/2),l:'VEIS破窗',col:'#fbbf24'}:q.vp===1?{p:clamp((q.wk||0)/2),l:'VEIS隔離',col:'#fbbf24'}:q.vp===2?{p:clamp((q.wk||0)/8),l:'VEIS搜索',col:'#34d399'}:{p:clamp((q.wk||0)/8),l:'VEIS救人',col:'#4ade80'};
  return{pulse:1,l:'雲梯作業',col:'#fbbf24'}}
 // 5. 屋外作業（不含純走路到定位）
 if(!tacIn(q)){
  if(q.wkS>0)return null;
  if(k==='zone')return{p:clamp((q.wk||0)/(q.ty==='hazmat'||q.epa?3:6)),l:'劃設管制區',col:'#f59e0b'};
  if(k==='stand')return B.sp&&B.sp.on?{pulse:1,l:'送水加壓',col:'#38bdf8'}:{p:clamp((q.wk||0)/8),l:'接送水口',col:'#38bdf8'};
  if(k==='cush')return{p:clamp((q.wk||0)/15),l:'架設氣墊',col:'#34d399'};
  if(k==='drain'){
   if(B.pwOn)return{wait:'待台電斷電',col:'#ef4444'};
   const lv=B.water&&B.water.floodLv!==undefined?B.water.floodLv:0;
   return{p:clamp(1-lv),l:'抽水排水',col:'#38bdf8'}}
  if(k==='pitchlad')return q.ladCut?{p:clamp((q.wk||0)/5.5),l:'剪除鐵窗',col:'#f59e0b'}:{p:clamp((q.wk||0)/6.5),l:'架設雙節梯',col:'#fbbf24'};
  if(k==='veis'){
   if(q.ext<1)return{p:clamp(q.ext),l:'架梯至窗',col:'#fbbf24'};
   return q.vp===0?{p:clamp((q.wk||0)/2),l:'VEIS破窗',col:'#fbbf24'}:q.vp===1?{p:clamp((q.wk||0)/2),l:'VEIS隔離',col:'#fbbf24'}:q.vp===2?{p:clamp((q.wk||0)/8),l:'VEIS搜索',col:'#34d399'}:{p:clamp((q.wk||0)/6),l:'VEIS救人',col:'#4ade80'}}
  if(k==='sky'){
   if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
   return{p:clamp((q.wk||0)/14),l:'車頂砲塔',col:'#38bdf8'}}
  if(k==='trans'){
   if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
   if(q.tHold)return{wait:'警戒・'+(q.tWhy||'待射'),col:'#60a5fa',hold:1};
   const lc=tacCel(B,q.lf,q.lc);
   return{p:lc?clamp(1-lc.h):1,l:'過渡射水',col:'#38bdf8'}}
  if(k==='cover')return!(q.line&&q.pf>0&&waterOK(inc))?{wait:'待供水',col:'#ef4444'}:{pulse:1,l:'周界防護',col:'#38bdf8'};
  if(k==='relay')return{pulse:1,l:'中繼送水',col:'#38bdf8'};
  if(k==='ppv')return{pulse:1,l:'正壓排煙',col:'#94a3b8'};
  if((k==='force'||k==='dctrl')&&q.wk>0){const fe=B.ents.find(x=>x.side===q.dside);return{p:clamp(q.wk/((q.ty==='resc'?4:9)/(q.vcfg?q.vcfg.sawMult:1))),l:fe&&fe.gate?'剪鎖開門':'破壞入口',col:'#f59e0b'}}
  if(k==='dctrl'&&q.side===q.dside)return{pulse:1,l:'入口控門',col:'#60a5fa'};
  return null}
 // 6. 室內／場區作業（若還在往目標點走，不顯示目標進度條）
 if(!atTgt||q.mt>0)return null;
 if(k==='attack'||k==='confine'||k==='guard'){
  if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
  if(k==='attack'&&cl)return{p:clamp(1-cl.h),l:'射水滅火',col:'#38bdf8'};
  return{pulse:1,l:k==='confine'?'侷限火勢':'防護射水',col:'#38bdf8'}}
 if(k==='dcool'){
  if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
  const y=q.dcT&&tacCel(B,q.dcT.f,q.dcT.c);
  return{p:y?clamp(1-y.h):1,l:'門控冷卻',col:'#38bdf8'}}
 if(k==='hold')return{pulse:1,l:'守線警戒',col:'#60a5fa'};
 if(k==='search'){
  if(cl&&cl.pin>0&&!tacPinFree(cl))return{wait:cl.rub?'待支撐頂升':'待穩固破拆',col:'#f59e0b'};
  return{p:clamp(cl?cl.srch:0),l:'初期搜索',col:'#34d399'}}
 if(k==='search2'){
  if(cl&&cl.pin>0&&!tacPinFree(cl))return{wait:cl.rub?'待支撐頂升':'待穩固破拆',col:'#f59e0b'};
  return{p:clamp(cl?cl.s2:0),l:'次級搜索',col:'#34d399'}}
 if(k==='overhaul')return{p:clamp((q.wk||0)/8),l:'殘火處理',col:'#fb923c',warn:cl&&tacOvhWet(B,cl)&&!(q.line&&q.pf>0)?'無水慢':''};
 if(k==='shore'){const shM=(q.vcfg?q.vcfg.shorMult||1:1)*(typeof hqGearStats==='function'&&q.ty==='resc'?hqGearStats().rescue.workMult:1);return{p:clamp((q.wk||0)/((q.usar?14:20)/shM)),l:'架設支撐',col:'#fbbf24'}}
 if(k==='stab')return{p:clamp((q.wk||0)/6),l:'車輛穩固',col:'#fbbf24'};
 if(k==='extr'){
  if(cl&&cl.pwOn)return{wait:'待斷電LOTO',col:'#ef4444'};
  if(cl&&cl.holdT>0)return{wait:'待醫療處置',col:'#f59e0b'};
  return{p:clamp(cl?cl.exP||0:0),l:'破壞脫困',col:'#f59e0b'}}
 if(k==='locate')return{p:clamp((q.wk||0)/(B.sar?(q.usar?8:16):(q.usar?10:22))),l:B.sar?'山域探測':'生命探測',col:'#a78bfa'};
 if(k==='care')return{pulse:1,l:cl&&cl.hypo?'回溫救護':'現場救護',col:'#38bdf8'};
 if(k==='gas')return{p:clamp((q.wk||0)/5),l:'氣體偵測',col:'#a78bfa'};
 if(k==='ident'){
  if(B.eod)return{p:clamp((q.wk||0)/(q.ty==='robot'?6:(q.ty==='hazmat'||q.epa?9:14))),l:'爆裂物偵檢',col:'#f59e0b'};
  const effM=q.vcfg?q.vcfg.identMult||1:1;
  return{p:clamp((q.wk||0)/((q.epa?8:25)/effM)),l:'化災偵檢',col:'#a78bfa'}}
 if(k==='plug')return{p:clamp((q.wk||0)/(q.epa?8:(q.ty==='hazmat'?14:20))),l:'止漏作業',col:'#f59e0b'};
 if(k==='dike')return{p:clamp((q.wk||0)/(q.ty==='hazmat'||q.epa?12:20)),l:'圍堵作業',col:'#f59e0b'};
 if(k==='neut')return{p:clamp((q.wk||0)/(q.ty==='hazmat'||q.epa?12:22)),l:'中和覆蓋',col:'#a78bfa'};
 if(k==='vent'){
  const needB=typeof tacWinBreakNeed==='function'&&tacWinBreakNeed(B,cl,0);
  const dur=needB?(q.ty==='vent'?2.5:4.5)/(q.vcfg?q.vcfg.breakMult:1):(q.ty==='vent'?1.4:2.5);
  return{p:clamp((q.wk||0)/dur),l:needB?'破窗排煙':'開窗排煙',col:needB?'#f59e0b':'#94a3b8'}}
 if(k==='npv')return cl&&!cl.v?{p:clamp((q.wk||0)/3),l:'架負壓機',col:'#94a3b8'}:{pulse:1,l:'負壓排煙',col:'#94a3b8'};
 if(k==='hydro'){
  if(cl&&!cl.v)return{p:clamp((q.wk||0)/3),l:'開窗排煙',col:'#94a3b8'};
  if(!(q.line&&q.pf>0&&waterOK(inc)))return{wait:'待供水',col:'#ef4444'};
  return{p:clamp(1-(cl?cl.s:0)),l:'水霧排煙',col:'#38bdf8'}}
 if(k==='vvent')return{p:clamp((q.wk||0)/(12/(q.vcfg?q.vcfg.sawMult:1))),l:'垂直排煙',col:'#f59e0b'};
 if(k==='carrygas')return{p:clamp((q.wk||0)/4),l:'關閥搬離',col:'#fbbf24'};
 if(k==='roof')return{p:clamp((q.wk||0)/4),l:'開關屋頂',col:'#94a3b8'};
 if(k==='roofres')return{p:clamp((q.wk||0)/5),l:'屋頂搜救',col:'#4ade80'};
 if(k==='ritgo'){const rs=(q.vcfg?q.vcfg.ritSpd||1:1)*(typeof hqGearStats==='function'?hqGearStats().fire.ritDragMult:1);return{p:clamp((q.wk||0)/(4/rs)),l:'RIT急救',col:'#ef4444'}}
 if(k==='rope')return{p:clamp((q.wk||0)/(q.usar?16:20)),l:'繩索垂降',col:'#4ade80'};
 if(k==='clear')return{p:clamp(cl?1-Math.max(0,(cl.crowd||0)-.3)/.7:1),l:'疏導人潮',col:'#60a5fa'};
 if(k==='extg')return{p:clamp(cl?1-cl.h:1),l:'滅火器滅火',col:'#fb923c'};
 if(k==='bsrch')return{p:clamp(q.wP||0),l:'水面搜救',col:'#38bdf8'};
 if(k==='throw')return{p:clamp(q.wP||0),l:'拋繩救援',col:'#38bdf8'};
 if(k==='trv')return{p:clamp(q.wP||0),l:'架橫渡繩',col:'#fbbf24'};
 if(k==='rtf')return q.rtfPh==='treat'?{p:clamp(q.rtfT||0),l:'RTF救護',col:'#60a5fa'}:{pulse:1,l:'RTF隨警',col:'#60a5fa'};
 if(k==='beat')return{p:clamp(cl?1-cl.h:1),l:'撲打山火',col:'#fb923c'};
 if(k==='brk')return{p:clamp((q.wk||0)/(q.ty==='resc'?15:25)),l:'開防火線',col:'#fbbf24'};
 if(k==='dctrl')return q.dcd?{pulse:1,l:'門控守門',col:'#60a5fa'}:{p:clamp((q.wk||0)/3),l:'關門控煙',col:'#60a5fa'};
 if(k==='force')return{p:clamp((q.wk||0)/6),l:'破壞門鎖',col:'#f59e0b'};
 return null}

// 戰術畫布繪製單一作業進度條或阻塞標籤
function tacDrawTaskBar(g,x,y,pr,T){
 g.save();
 if(pr.wait){
  const tx=(pr.hold?'⏸ ':'⏳ ')+pr.wait;
  g.font='600 9px '+FONT;const tw=g.measureText(tx).width+8;
  g.fillStyle=pr.col==='#ef4444'?'rgba(127,29,29,.92)':pr.hold?'rgba(30,58,138,.9)':'rgba(120,53,15,.92)';
  scRR(g,x-tw/2,y-1,tw,13,3);g.fill();
  g.strokeStyle=pr.col||'#f59e0b';g.lineWidth=.8;g.stroke();
  g.fillStyle='#f8fafc';g.textAlign='center';g.textBaseline='middle';g.fillText(tx,x,y+5.5);
  g.restore();return}
 const bw=36,bh=5,bx=x-bw/2,by=y;
 g.fillStyle='rgba(10,12,16,.84)';g.fillRect(bx-1,by-1,bw+2,bh+2);
 if(pr.pulse){
  const w2=bw*.45,off=((T*28)%(bw+w2))-w2;
  g.save();g.beginPath();g.rect(bx,by,bw,bh);g.clip();
  g.fillStyle=pr.col||'#34d399';g.fillRect(bx+off,by,w2,bh);g.restore()}
 else{
  g.fillStyle=pr.col||'#34d399';g.fillRect(bx,by,Math.max(2,bw*(pr.p||0)),bh)}
 const lb=pr.l+(pr.p!==undefined&&!pr.pulse?' '+Math.round(pr.p*100)+'%':'');
 g.font='600 8.5px '+FONT;g.textAlign='center';g.textBaseline='top';
 const lw=g.measureText(lb).width+4;
 g.fillStyle='rgba(10,12,16,.76)';g.fillRect(x-lw/2,by+bh+1,lw,10);
 g.fillStyle=pr.warn?'#fca5a5':'rgba(241,245,249,.92)';g.fillText(lb,x,by+bh+1.5);
 g.restore()}

function tacDrawSquads(g,inc,B,G,TP,vf,t,T){
 // 小組
 const fr=Math.max(3,Math.min(8,t*.055)),slot={};TAC.sqp={};const LBL=[];   // LBL：這一幀已畫的名牌框（避免屋外小組名牌疊在一起）
 // 顯示位置平滑追隨目標位置（換位、換樓層時不瞬移），朝向依實際移動方向平滑轉動
 const now=performance.now(),fdt=Math.min(.1,(now-(TAC.vt||now))/1000);TAC.vt=now;TAC.vis=TAC.vis||{};
 for(const q of B.sq){
  if(q.ty==='ladder')continue;
  const key=q.f<0?'out'+q.side:q.f+','+q.c,k=slot[key]=(slot[key]||0)+1;
  const p0=tacSqPos(B,G,q,k-1);if(!p0){delete TAC.vis[q.u];continue}
  let v=TAC.vis[q.u];
  if(!v||v.vf!==TAC.vf||Math.hypot(p0[0]-v.x,p0[1]-v.y)>t*(q.task==='decon'?10:3))v=TAC.vis[q.u]={x:p0[0],y:p0[1],a:-Math.PI/2,sp:0,vf:TAC.vf};
  const kk=1-Math.exp(-fdt*(TAC.spd>=1?14:9)),nx=v.x+(p0[0]-v.x)*kk,ny=v.y+(p0[1]-v.y)*kk,sp=fdt>0?Math.hypot(nx-v.x,ny-v.y)/fdt:0;
  if(sp>6){const ta=Math.atan2(ny-v.y,nx-v.x);let da=ta-v.a;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;v.a+=da*Math.min(1,fdt*10)}
  v.x=nx;v.y=ny;v.sp=v.sp+(sp-v.sp)*Math.min(1,fdt*8);
  const p=[v.x,v.y];
  const n=Math.min(4,q.n),sel=TAC.sq===q.u||TAC.ms.indexOf(q.u)>=0,moving=q.mt>0||q.wkS>0||v.sp>6;TAC.sqp[q.u]=p;
  const tgt=q.f===q.tf&&q.c===q.tc&&q.f>=0?G.ctr(q.c):null;
  let a=moving?v.a:(q.f>=0?v.a:-Math.PI/2);
  const qun=tacUidN(q.u);
  if(q.task==='attack'&&q.line&&tgt)a=-Math.PI/2+Math.sin(T*.7+qun)*.9;
  if(sel){g.strokeStyle='#e9a13b';g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],fr*3.2,0,TAU);g.stroke()}
  if(q.down){const pul=.5+.5*Math.sin(T*8);g.fillStyle='rgba(226,86,79,'+(.3+.35*pul).toFixed(2)+')';g.beginPath();g.arc(p[0],p[1],fr*4,0,TAU);g.fill()}
  if(q.ty==='robot'){g.save();g.translate(p[0],p[1]);g.rotate(a);g.fillStyle='#6b7f96';scRR(g,-fr*1.6,-fr*1.1,fr*3.2,fr*2.2,2);g.fill();
   g.fillStyle='#222';g.fillRect(-fr*1.6,-fr*1.4,fr*3.2,fr*.4);g.fillRect(-fr*1.6,fr*1,fr*3.2,fr*.4);g.fillStyle='#c9d3e0';g.fillRect(fr*.8,-fr*.25,fr*1.4,fr*.5);g.restore()}
  else if(q.ty==='boat'){g.save();g.translate(p[0],p[1]);g.rotate(a);
   g.fillStyle='rgba(186,230,253,.35)';g.beginPath();g.ellipse(-fr*2.2,0,fr*1.4,fr*.8,0,0,TAU);g.fill();
   g.fillStyle='#ea580c';scRR(g,-fr*2.4,-fr*1.3,fr*4.8,fr*2.6,fr*1.2);g.fill();
   g.strokeStyle='#fef3c7';g.lineWidth=1;g.stroke();
   g.fillStyle='#1e293b';scRR(g,-fr*1.4,-fr*.7,fr*2.6,fr*1.4,fr*.4);g.fill();
   if(q.bCarry&&q.bCarry.length){g.fillStyle='#fde047';g.beginPath();g.arc(fr*.4,0,fr*.55,0,TAU);g.fill()}
   g.restore()}
  else for(let i=0;i<n;i++){
   // 行進時成縱隊、步伐擺動；靜止時散開成小圈
   const gait=moving?Math.sin(T*11+i*1.7):0,sp2=moving?1.9:1.5,lat=moving?((i%2)-.5)*fr*1.1:Math.sin(i*2.1+qun)*fr*1.3;
   const ox=Math.cos(a)*(-i*fr*sp2)+Math.cos(a+Math.PI/2)*lat+Math.cos(a)*gait*fr*.15,oy=Math.sin(a)*(-i*fr*sp2)+Math.sin(a+Math.PI/2)*lat+Math.sin(a)*gait*fr*.15;
   const role=q.ty==='resc'?'rescue':q.ty==='med'?'ems':'fire';
   const col=q.ty==='resc'?'#f6f6f2':q.ty==='med'?'#f8fafc':'#f3c43b',coat=q.ty==='resc'?'#c8332c':q.ty==='med'?'#2563eb':'#1e2c52';
   tacMan(g,p[0]+ox,p[1]+oy,fr,col,q.down?a+Math.PI/2:a+gait*.18,{scba:q.f>=0||q.task==='rit',coat,step:gait,role,haz:!!(q.ppe&&q.ppe!=='F'),down:!!q.down})}
  if(q.task==='sky'&&q.line&&q.pf>0&&q.lf===vf){const tp2=TAC.tp&&TAC.tp[q.u],c2=G.ctr(q.lc);
   if(tp2){g.fillStyle='rgba(170,210,245,.6)';for(let k=0;k<12;k++){const ph=(T*2.8+k/12)%1,sp=(k%3-1)*.1;
    const ex=tp2[0]+(c2[0]-tp2[0])*ph,ey=tp2[1]+(c2[1]-tp2[1])*ph-Math.sin(ph*Math.PI)*22;g.beginPath();g.arc(ex+sp*24,ey,2.5+ph*7,0,TAU);g.fill()}}}
  if(q.task==='trans'&&q.line&&q.pf>0&&q.lf===vf&&q.side===q.ws){const c2=G.ctr(q.lc);
   if(q.tHold){const w=tacWinPt(G,q.lc,q.ws);g.save();g.strokeStyle='rgba(125,179,232,.55)';g.lineWidth=1.4;g.setLineDash([4,4]);
    g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(w[0],w[1]);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(16,22,30,.82)';const lb='警戒・'+(q.tWhy||'待射');g.font='600 9px '+FONT;const tw=g.measureText(lb).width+8;
    const mx=(p[0]+w[0])/2,my=(p[1]+w[1])/2-8;g.fillRect(mx-tw/2,my-6,tw,13);g.fillStyle='#9ecbf2';g.textAlign='center';g.textBaseline='middle';g.fillText(lb,mx,my+.5);g.restore()}
   else{g.fillStyle='rgba(170,210,245,.55)';for(let k=0;k<8;k++){const ph=(T*2.4+k/8)%1,sp=(k%3-1)*.12;
    const ex=p[0]+(c2[0]-p[0])*ph,ey=p[1]+(c2[1]-p[1])*ph-Math.sin(ph*Math.PI)*12;g.beginPath();g.arc(ex+sp*20,ey,2+ph*6,0,TAU);g.fill()}}}
  // 統一作業進度條／阻塞警示（取代零星進度條，涵蓋所有非移動作業）
  if(q.mk&&tacIn(q)&&!q.down){g.strokeStyle='rgba(125,211,232,.75)';g.lineWidth=1.2;g.beginPath();g.arc(p[0],p[1],fr*1.9,0,TAU);g.stroke()}
  if(q.task==='attack'&&q.line&&q.pf>0&&!q.burst&&tgt&&!q.down){
   g.fillStyle='rgba(170,210,245,.5)';const rch=t*.4*Math.max(.25,q.pf);
   for(let k=0;k<7;k++){const ph=(T*2.2+k/7)%1,sp=(k%3-1)*.25;
    g.beginPath();g.arc(p[0]+Math.cos(a+sp)*(fr*2+ph*rch),p[1]+Math.sin(a+sp)*(fr*2+ph*rch),fr*(.3+ph*.7),0,TAU);g.fill()}}
  if(q.carry&&q.escort){
   const cnt=Math.min(2,q.carry);
   for(let ci=0;ci<cnt;ci++){
    const gait=moving?Math.sin(T*11+ci*2.3+1.4):0;
    const back=(1.55+ci*1.45)*fr,lat=(ci===0?1.25:-1.25)*fr;
    const cx=p[0]-Math.cos(a)*back+Math.cos(a+Math.PI/2)*lat,cy=p[1]-Math.sin(a)*back+Math.sin(a+Math.PI/2)*lat;
    if(q.buddyMask){
     // 共生面罩高壓呼吸管：從消防員氣瓶連接至民眾面罩
     const sx=p[0]-Math.cos(a)*fr*.45,sy=p[1]-Math.sin(a)*fr*.45,tx=cx+Math.cos(a)*fr*.52,ty=cy+Math.sin(a)*fr*.52;
     const mx=(sx+tx)/2+Math.cos(a+Math.PI/2)*fr*.45,my=(sy+ty)/2+Math.sin(a+Math.PI/2)*fr*.45;
     g.strokeStyle='rgba(56,189,248,.92)';g.lineWidth=1.5;g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(mx,my,tx,ty);g.stroke()}
    tacVicDraw(g,cx,cy,fr*.95,a+gait*.15,{pose:'stand',walk:gait,buddyMask:!!q.buddyMask,seed:tacUidN(q.u)+ci+5,T})}}
  else if(q.carry){tacVicDraw(g,p[0]-Math.cos(a)*fr*1.9,p[1]-Math.sin(a)*fr*1.9,fr*1.35,a,{pose:'carry',seed:tacUidN(q.u)||1,T})}
  if(q.carryGas){tacGasCylDraw(g,p[0]+Math.cos(a+Math.PI/2)*fr*1.8,p[1]+Math.sin(a+Math.PI/2)*fr*1.8,.7,'carry',T)}
  const pr=tacTaskProg(inc,B,q);if(pr)tacDrawTaskBar(g,p[0],p[1]+fr*2.2,pr,T);
  g.font='10px '+FONT;g.textAlign='left';g.textBaseline='bottom';
  const dcTag=q.task==='decon'?(q.dqw?'⏳排隊除污 ':'🚿除污中 '):'';
  const escTag=q.escort&&q.carry?(q.escWait?'🔥避熱待援 ':q.buddyMask?'🫧共生面罩 ':'🚶引導民眾 '):'';
  const lt=(q.down?'MAYDAY ':'')+(q.rtfLock?'RTF🔒 ':'')+escTag+(q.carryGas?'🛢️搬瓦斯 ':'')+dcTag+(q.task==='rit'||q.task==='ritgo'?'RIT ':'')+q.cs+(q.line&&q.f>=0?' '+Math.round(q.pf*100)+'%':''),lw=g.measureText(lt).width;
  let lx=p[0]-fr*2,ly=p[1]-fr*3,shown=true;
  const hitL=y=>LBL.some(r=>lx<r[0]+r[2]&&lx+lw>r[0]&&y-11<r[1]+r[3]&&y>r[1]);
  if(hitL(ly)&&!sel&&!q.down&&q.task!=='decon'&&!q.escort){if(!hitL(ly-11))ly-=11;else if(!hitL(ly+fr*6+11))ly+=fr*6+11;else shown=q.f>=0}   // 屋外擠在一起時往上下讓位，仍重疊就不寫名字（選取、倒地、除污或引導民眾時一定顯示）
  if(shown){LBL.push([lx,ly-11,lw,11]);
  g.fillStyle=q.down?'#ff5a4a':q.escort&&q.escWait?'#fca5a5':q.escort&&q.buddyMask?'#7dd3fc':q.escort?'#86efac':q.rtfLock?'#93c5fd':q.task==='decon'?'#7dd3fc':sel?'#e9a13b':'rgba(236,234,227,.9)';
  g.fillText(lt,lx,ly);
  if(q.ty!=='robot'&&q.ty!=='boat'&&(tacAcc(B)||(q.vcfg&&q.vcfg.scbaTele)||(typeof hqGearStats==='function'&&hqGearStats().fire.telePass))){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(lx,ly+1,26,3);
   g.fillStyle=tacIn(q)&&!q.mk&&!B.wild?'#7a7870':q.air<.25?'#e2564f':q.air<.5?'#e9a13b':'#5dcaa5';g.fillRect(lx,ly+1,26*q.air,3)}}
  TAC.hits.unshift({t:'sq',id:q.u,x:p[0]-fr*3.5,y:p[1]-fr*4,w:fr*7,h:fr*7})}
 // 對話泡泡：入室小組喊話（約 3 秒）
 {const now=performance.now(),BB=[];for(const q of B.sq){if(!q.say||now-q.say.t>3000)continue;const p=TAC.sqp[q.u];if(!p||(tacIn(q)?q.f!==vf:(vf!==B.bf&&!B.out)))continue;
  g.font='600 11px '+FONT;const w=g.measureText(q.say.s).width+12,bx=p[0]-w/2;let by=p[1]-fr*4-24;
  while(BB.some(r=>bx<r[0]+r[2]&&bx+w>r[0]&&by<r[1]+20&&by+20>r[1]))by-=22;BB.push([bx,by,w]);   // 泡泡重疊就往上疊
  const a=Math.min(1,(3000-(now-q.say.t))/400);
  g.globalAlpha=a;g.fillStyle='rgba(250,248,240,.95)';scRR(g,bx,by,w,18,6);g.fill();g.beginPath();g.moveTo(p[0]-4,by+18);g.lineTo(p[0]+4,by+18);g.lineTo(p[0],by+24);g.fill();
  g.fillStyle='#1a1a18';g.textAlign='center';g.textBaseline='middle';g.fillText(q.say.s,p[0],by+9.5);g.globalAlpha=1}}
 // 雲梯組與幫浦組也可以點車輛選取
 for(const q of B.sq){const p=TP[q.u];if(p&&(q.ty==='ladder'||q.ty==='pump'||q.ty==='boat'))TAC.hits.push({t:'sq',id:q.u,x:p[0]-14,y:p[1]-14,w:28,h:28});
  if(p&&(q.ty==='ladder'||q.ty==='pump'||q.ty==='boat')&&!TAC.sqp[q.u])TAC.sqp[q.u]=p;
  if(p&&(TAC.sq===q.u||TAC.ms.indexOf(q.u)>=0)){g.strokeStyle='#e9a13b';g.lineWidth=2;g.strokeRect(p[0]-28,p[1]-14,56,28)}}}

function tacDrawFloorSidebar(g,B,G,vf,T){
 // 樓層概況：每層一列，寫出起火與溫度、煙、在場組數、受困、未搜索、餘燼；點選切換樓層
 g.fillStyle='#161615';g.fillRect(0,0,G.sx+G.sw+10,tH);
 g.fillStyle='#9d9a92';g.font='11px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText('樓層概況',G.sx,8);
 const ry=G.fy(B.F),rh=G.sh-3;
 if(!B.out){
  let rmh=0,rms=0,rfTag='';
  if(B.rfCells)for(const x of B.rfCells){rmh=Math.max(rmh,x.h);rms=Math.max(rms,x.s);if(x.h>.04&&!rfTag)rfTag=x.rfKind==='solar'?'光電火':x.rfKind==='ac'?'空調火':'屋頂火'}
  const rns=B.sq.filter(q=>q.f===B.F).length;
  g.fillStyle=B.roof?'#2a2d33':'#24211d';g.fillRect(G.sx,ry,G.sw,rh);
  if(rms>.05){g.fillStyle='rgba(90,92,98,'+(rms*.55).toFixed(2)+')';g.fillRect(G.sx,ry,G.sw,rh)}
  if(rmh>.05){g.fillStyle='rgba(255,'+(120-rmh*70|0)+',40,'+(.35+rmh*.6).toFixed(2)+')';g.fillRect(G.sx,ry+rh-4,G.sw*Math.min(1,rmh*1.2),4)}
  if(vf>=B.F){g.strokeStyle='#e9a13b';g.lineWidth=2;g.strokeRect(G.sx-1,ry-1,G.sw+2,rh+2)}
  g.fillStyle=rmh>.05?'#ff8a6a':'#eceae3';g.font='600 11px '+FONT;g.textAlign='left';g.textBaseline='middle';g.fillText('RF',G.sx+4,ry+rh/2);
  if(rns){g.fillStyle='#f3c43b';g.textAlign='right';g.fillText('●'+rns+' 組',G.sx+G.sw-4,ry+rh/2)}
  g.textAlign='left';g.font='10px '+FONT;g.fillStyle=rmh>.05||(B.roofV&&(T*2)%1<.6)?'#ff8a6a':'#9d9a92';
  g.fillText((rfTag?rfTag+' ':(B.rf&&B.rf.h>0?'光電火 ':''))+(B.roof?'排煙開 ':'')+(B.roofV?(B.roofS?'避難 '+B.roofV:'通報有人'):''),G.sx+26,ry+rh/2);
  TAC.hits.push({t:'flr',f:B.F,x:G.sx,y:ry,w:G.sw,h:rh})}
 const smk=v=>v>.7?'濃煙':v>.4?'中煙':v>.15?'薄煙':'';
 for(let f=0;f<B.F;f++){
  const y=G.fy(f),h=G.sh-3;let mh=0,ms=0,vic=0,un=0,emb=0,tmax=25;
  for(let c=0;c<B.W;c++){const x=tacCel(B,f,c);mh=Math.max(mh,x.h);ms=Math.max(ms,x.s);if(x.srch>=1)vic+=x.vic;
   if(x.ty==='room'&&x.sl<1)un++;if(x.emb)emb++;tmax=Math.max(tmax,tacParam(B,x).temp)}
  g.fillStyle=f<B.bf?'#1d1c1a':'#24211d';g.fillRect(G.sx,y,G.sw,h);
  if(ms>.05){g.fillStyle='rgba(90,92,98,'+(ms*.6).toFixed(2)+')';g.fillRect(G.sx,y,G.sw,h)}
  if(mh>.05){g.fillStyle='rgba(255,'+(120-mh*70|0)+',40,'+(.35+mh*.6).toFixed(2)+')';g.fillRect(G.sx,y+h-4,G.sw*Math.min(1,mh*1.2),4)}
  if(f===vf){g.strokeStyle='#e9a13b';g.lineWidth=2;g.strokeRect(G.sx-1,y-1,G.sw+2,h+2)}
  if(f===B.bf&&B.bf){g.strokeStyle='#5dcaa5';g.lineWidth=1;g.beginPath();g.moveTo(G.sx-2,y+h+1.5);g.lineTo(G.sx+G.sw+2,y+h+1.5);g.stroke()}
  const ns=B.sq.filter(q=>q.f===f).length,dn=B.sq.some(q=>q.f===f&&q.down);
  const big=h>=30,ty=big?y+11:y+h/2;
  g.fillStyle=f===B.of&&!B.hoax?(tacNoFire(B)?'#7db3e8':'#ff8a6a'):'#eceae3';g.font='600 11px '+FONT;g.textAlign='left';g.textBaseline='middle';g.fillText(tacFlr(B,f),G.sx+4,ty);
  if(ns){g.fillStyle=dn&&(T*3)%1<.5?'#ff5a4a':'#f3c43b';g.textAlign='right';g.fillText((dn?'MAYDAY ':'')+'●'+ns+' 組',G.sx+G.sw-4,ty)}
  // 摘要：火勢與溫度、煙、受困、未搜索、餘燼
  const parts=[];
  if(mh>.05)parts.push(['火 '+tmax+'°C','#ff8a5a']);else if(ms>.15)parts.push([smk(ms),'#b5b2aa']);
  if(vic)parts.push(['受困 '+vic,'#ff6a5a']);else if(f===B.hint&&B.cells.some(x=>x.f===f&&(x.vic||x.hid)&&x.srch<1))parts.push(['通報有人','#e9a13b']);
  if(B.cells.some(x=>x.f===f&&x.rep&&x.srch<1))parts.push(['民眾指稱','#e9a13b']);
  if(B.ladders&&B.ladders.some(l=>l.ready&&l.f===f))parts.push(['🪜梯口','#5dcaa5']);
  if(un&&(mh>.05||f===B.hint||ns))parts.push(['未搜 '+un,'#7db3e8']);
  if(emb)parts.push(['餘燼 '+emb,'#f08a3c']);
  if(B.cz&&B.cz.has(f))parts.unshift(['坍塌','#ff5a4a']);
  g.font='10px '+FONT;g.textAlign='left';
  let px=big?G.sx+4:G.sx+30;const py=big?y+h-12:y+h/2;
  for(const pr of parts){const w=g.measureText(pr[0]).width;if(px+w>G.sx+G.sw-(big?2:44))break;g.fillStyle=pr[1];g.fillText(pr[0],px,py);px+=w+6}
  TAC.hits.push({t:'flr',f,x:G.sx,y,w:G.sw,h})}}

function tacDrawHoverCard(g,inc,B,G,L,vf){
 // 空間參數提示框（滑鼠停留或左鍵釘選查看的空間，支援 RF 屋頂分區）
 const hv=TAC.pin&&TAC.pin.f===vf?TAC.pin:TAC.hov;
 if(hv&&(vf<B.F||(vf===B.F&&B.rfCells))){const h0=TAC.pin&&TAC.pin.f===vf?{f:TAC.pin.f,c:TAC.pin.c}:TAC.hits.find(h=>h.t==='cell'&&hv.x>=h.x&&hv.x<=h.x+h.w&&hv.y>=h.y&&hv.y<=h.y+h.h);
  if(h0){
   if(TAC.pin&&TAC.pin.f===vf){const pr=G.r(h0.c);g.strokeStyle='rgba(125,179,232,.9)';g.lineWidth=2;g.strokeRect(pr[0]+2,pr[1]+2,pr[2]-4,pr[3]-4)}
   const x=tacCel(B,h0.f,h0.c),P=tacParam(B,x),n=L.N[h0.c],nf=tacNoFire(B),oa=tacOpenAir(B,x),isRf=h0.f===B.F;
   const nm0=tacNm(B,h0.f,h0.c),kn=!isRf&&n.ty==='room'?TAC_RK[tacK(B,h0.f,h0.c)].n:'';
   const rows=[[nm0+(kn&&!nm0.includes(kn)?'　'+kn:''),'#eceae3']];
   if(isRf){
    rows.push(['火勢強度　'+Math.round((x.h||0)*100)+'% · 煙量 '+Math.round((x.s||0)*100)+'%',x.h>.3?'#ff6a5a':x.h>.02?'#e9a13b':'#9d9a92']);
    if(x.rfKind==='solar')rows.push([inc.pow>=2?'✓ 太陽能光電板：台電已斷電，可正常射水':'⚡ 帶電限制：未斷電水柱受限（0.28×），建議斷電或滅火器',inc.pow>=2?'#5dcaa5':'#fbbf24']);
    else if(x.rfKind==='ac')rows.push(['空調機組：可燃機電負載，燃燒會產生濃煙並波及鄰區','#e9a13b']);
    else if(x.rfKind==='tank')rows.push(['蓄水塔區：不燃物理遮蔽，阻擋屋頂橫向延燒（繞行稍慢）','#7db3e8']);
    else if(x.rfKind==='stair')rows.push(['屋頂排煙口：'+(B.roof?'已開啟排煙':'未開啟（登頂即可開啟）'),B.roof?'#5dcaa5':'#9d9a92']);
    else rows.push(['屋頂空地：露天開放空間，可作為登頂集結或避難區','#9d9a92']);
    if(x.emb)rows.push(['餘燼未處理（須殘火處理）','#ff8a5a']);
   }else{
    if(!nf){
     rows.push(
      ['溫度　煙層 '+P.temp+' °C · 腰部 '+P.tlow+' °C',P.temp>500?'#ff6a5a':P.temp>150?'#e9a13b':'#9d9a92'],
      ['能見度　'+P.vis+' m',P.vis<1?'#ff6a5a':P.vis<5?'#e9a13b':'#9d9a92'],
      ['燃燒面積　'+P.burn+' / '+P.area+' ㎡',P.burn?'#ff8a5a':'#9d9a92'],
      ['含氧量　'+P.o2+' %',P.o2<14?'#ff6a5a':P.o2<18?'#e9a13b':'#9d9a92'],
      ['煙層下緣　約 '+tacLayM(x)+' m'+(tacLayV(x)<.45?'（低姿）':''),tacLayV(x)<.25?'#ff6a5a':tacLayV(x)<.45?'#e9a13b':'#9d9a92']);
     if(oa)rows.splice(rows.length-1,1,['露天：煙順'+(B.wind?B.wind.nm.slice(0,B.wind.nm.indexOf('風')+1):'風')+'往下風處飄散','#9d9a92']);
     else{const ws=tacWinSt(B,x,n);rows.push(['對外窗戶　'+ws[0],ws[1]])}}
    else{
     if((B.sc&&B.sc.k==='pit')||P.o2<19.5)rows.push(['含氧量　'+P.o2+' %',P.o2<14?'#ff6a5a':P.o2<18?'#e9a13b':'#9d9a92']);
     if(!oa&&(B.chem||(B.sc&&/^(gas|co|ledge|chem|lab)$/.test(B.sc.k)))){const ws=tacWinSt(B,x,n);rows.push(['對外窗戶　'+ws[0],ws[1]])}}
    const bs=typeof tacRoomBarSummary==='function'?tacRoomBarSummary(B,h0.f,h0.c):null;
    if(bs){
     if(bs.hasProt)rows.push(['鐵窗　突出式外推鐵籠（禁止架梯，極度危險）','#ff6a5a']);
     if(bs.hasFlat)rows.push(['鐵窗　一般平面鐵窗（架設雙節梯／雲梯時自動剪除）','#f59e0b']);
     if(bs.hasCut&&!bs.hasFlat)rows.push(['鐵窗　已剪除（窗口可出入）','#5dcaa5'])}
    const lads=typeof tacLadderAt==='function'?tacLadderAt(B,h0.f,h0.c):[];
    if(lads.length){const openL=typeof tacLadderOpenAt==='function'?tacLadderOpenAt(B,h0.f,h0.c).length>0:true;
     rows.push(['固定出入口　'+lads.map(l=>l.kind==='aerial'?'直線雲梯':'雙節梯').join('／')+(openL?'（各組皆可進出・機器人禁行）':'（剪除鐵窗中）'),openL?'#5dcaa5':'#f59e0b'])}
    const visCivs=(B.civs||[]).filter(v=>v.f===h0.f&&v.c===h0.c&&v.state!=='rescued'&&v.state!=='dead'&&(v.atWin||v.revealed));
    if(visCivs.length)rows.push(['待救民眾　'+visCivs.length+' 名（'+(visCivs.some(v=>v.atWin)?'臨窗呼救・關門待救':'關門待救')+'）','#fbbf24']);
    {let dn=0;for(const o of tacNb(B,h0.f,h0.c)){if(tacOpn(B,h0.c,o,h0.f))continue;const dt2=tacDoorTxt(B,h0.f,h0.c,o);if(!dt2)continue;if(++dn>5)break;rows.push(['往'+tacNm(B,h0.f,o)+'：'+dt2[0],dt2[1]])}}
    if(!nf&&((x.char||0)>=.15||(x.soot||0)>=.35)){const ch=x.char||0,st=x.soot||0;
     const lb=ch>=.75?'重度焦炭 '+Math.round(ch*100)+'%':ch>=.35?'中度炭化 '+Math.round(ch*100)+'%':ch>=.15?'輕度燒灼 '+Math.round(ch*100)+'%':'煙燻痕跡 '+Math.round(st*100)+'%';
     rows.push(['火場痕跡　'+lb+((x.wmark||0)>.35?'（射水濕潤）':''),ch>=.6?'#c99a78':'#9d9a92'])}
    if(!nf&&B.fp&&B.fp.hotNodes&&B.fp.hotNodes.has(h0.f*B.W+h0.c))rows.push(['⚠ 通風路徑（Flow Path）：熱煙正被拉往排煙口','#f08a3c']);
    if(x.gm){const a=Math.round((S.t-x.gm.t)/60);rows.push(['氣體偵測（'+(a?a+' 分鐘前':'剛剛')+'）','#7db3e8']);
     for(const gk of TAC_GAS)rows.push(['　'+gk[1]+'　'+x.gm[gk[0]]+' '+gk[2],tacGasCol(gk[0],x.gm[gk[0]])])}
    if(x.emb)rows.push(['餘燼未處理（可能復燃）','#ff8a5a']);
    if(B.gasK&&!B.gasX&&!B.gasOut&&h0.f===B.gasF&&h0.c===B.gas){const hot=x.h>=.25||(x.gh||0)>=.3||(x.h>=.12&&!x.wet);
     rows.push([hot?'🛢️ 桶裝瓦斯（過熱！須先射水降溫再搬離）':'🛢️ 桶裝瓦斯（已降溫，可執行「搬離瓦斯桶」）',hot?'#ff6a5a':'#e9a13b'])}
    for(const rr of tacRescRows(B,x))rows.push(rr);
    for(const rr of tacSc6Rows(B,x))rows.push(rr);
    if(n.ty==='room')rows.push([x.sl>=2?'已次級搜索':x.sl===1?'已初期搜索':'未搜索','#7db3e8']);
    if(!nf){
     if(x.o2<13&&x.h>.35&&!x.v)rows.push(['⚠ 缺氧悶燒：開口可能爆燃','#ff6a5a']);
     if(oa){if(x.h>.5)rows.push(['⚠ 輻射熱強：下風處與鄰近區域易延燒、飛火','#ff6a5a'])}
     else if(x.h>.7&&x.s>.6&&!x.fl&&!x.vv)rows.push(['⚠ 閃燃前兆','#ff6a5a']);
     else if(tacLayV(x)<.25&&(x.h>.55||(x.gh||0)>.6)&&!x.fl)rows.push(['⚠ 煙層下降（滾燃風險）','#ff6a5a'])}}
   const showBar=!oa&&!nf&&!isRf;
   g.font='12px '+FONT;const bw=Math.max(170,...rows.map(r=>g.measureText(r[0]).width))+16+(showBar?38:0),bh=Math.max(rows.length*16+10,showBar?96:36);
   let bx=hv.x+16,by=hv.y+12;if(bx+bw>tW-4)bx=hv.x-bw-12;if(by+bh>tH-4)by=tH-bh-4;
   g.fillStyle='rgba(12,12,11,.92)';g.fillRect(bx,by,bw,bh);g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.strokeRect(bx,by,bw,bh);
   g.font='12px '+FONT;g.textAlign='left';g.textBaseline='top';
   rows.forEach((r,k)=>{g.fillStyle=r[1];g.fillText(r[0],bx+8,by+6+k*16)});
   if(showBar)tacLayBar(g,bx+bw-30,by+18,Math.min(bh-26,110),x)}}}

function drawTac(){
 const inc=S.inc.find(i=>i.id===TAC.id);
 if(!inc||!inc.tac){const b=TAC.B;
  tacClose(b&&b.done?(b.burnt>b.R*b.F*.5?'建物燒毀':'戰術指揮完成')+'：救出 '+b.resc+' 名'+(b.burnt?'、燒毀 '+b.burnt+' 室':'')+(b.lost?'、罹難 '+b.lost+' 名':'')+(b.lodd?'、殉職 '+b.lodd+' 組':''):tacNoFire(b)?'戰術指揮失敗：案件逾時，未能完成現場處置':'戰術指揮失敗：案件逾時，火勢未能控制');return}
 const B=inc.tac,g=tctx,G=tacGeo(B),T=S.t,L=B.L,t=G.t;
 if(TAC.vf===undefined||TAC.vf>B.F)TAC.vf=Math.min(B.F-1,B.of);
 if(B.out)TAC.vf=0;
 const vf=TAC.vf;
 TAC.hits=[];
 g.fillStyle='#0d1015';g.fillRect(0,0,tW,tH);
 tacDrawSurroundings(g,G,B,T);
 const TP=tacDrawVehicles(g,inc,B,G,T);
 if(vf>=B.F)tacDrawRoof(g,inc,B,G,L,t,T);
 else tacDrawFloor(g,inc,B,G,L,vf,t,T);
 tacDrawEntrances(g,B,G,TP,vf,t,T);
 tacDrawRoutesAndHoses(g,inc,B,G,TP,vf,t,T);
 tacDrawSquads(g,inc,B,G,TP,vf,t,T);
 tacDrawFloorSidebar(g,B,G,vf,T);
 // 提示列
 g.font='12px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillStyle='rgba(236,234,227,.85)';
 const sq=B.sq.find(q=>q.u===TAC.sq);
 const titleTxt=B.out
  ?'場區平面'+(B.wind&&(!tacNoFire(B)||B.chem)?'（'+B.wind.nm+'）':'')
  :vf>=B.F
   ?'屋頂'
   :tacFlr(B,vf)+' 平面'+(L.nm?' · '+L.nm:'')+(vf<B.bf?'（地下室：無對外窗）':vf===B.bf&&L.arcade?'（1F 騎樓店面）':'');
 const hintTxt=sq
  ?(TAC.ord
   ?'【'+sq.cs+'】'+(tacTN(B,TAC.ord)||TAC.ord)+'：'+((TAC_ORD.find(o=>o[0]===TAC.ord)||[])[3]||'').split('｜')[1]+'（Esc 取消）'
   :'【'+sq.cs+'】左鍵查房況 · 右鍵／雙擊下智慧指令；選下方指令再左鍵點目標')
  :'點選小組或車輛（或按 1–9）；左鍵房間查房況；左側／[ ] 切換樓層';
 g.fillText(titleTxt+'　'+hintTxt,G.sx+G.sw+18,8);
 // 坍塌樓層：整層斜線遮罩
 if(B.cz&&B.cz.has(vf)){g.save();g.beginPath();g.rect(G.bx,G.by,G.bw,G.bh);g.clip();g.fillStyle='rgba(60,20,15,.55)';g.fillRect(G.bx,G.by,G.bw,G.bh);
  g.strokeStyle='rgba(255,90,60,.35)';g.lineWidth=3;for(let k=-G.bh;k<G.bw;k+=22){g.beginPath();g.moveTo(G.bx+k,G.by+G.bh);g.lineTo(G.bx+k+G.bh,G.by);g.stroke()}g.restore();
  g.fillStyle='#ff8a6a';g.font='700 18px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('樓板坍塌・禁止進入',G.bx+G.bw/2,G.by+G.bh/2)}
 // 樓梯間：前進指揮所（2D 裝備圖示）、消防專用升降機
 if(vf<B.F){const r0=G.r(0);g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='bottom';
  if(B.fwd&&vf===B.fwd.f){
   if(tacFwdOK(B))tacStnDraw(g,'fwd',r0[0]+r0[2]/2,r0[1]-14,T,B);
   g.fillStyle=tacFwdOK(B)?'#5dcaa5':'#9d9a92';g.fillText('前進指揮所'+(tacFwdOK(B)?'（瓶 '+(B.st.air?'∞':B.fwd.stock)+'）':''),r0[0]+r0[2]/2,r0[1]-(tacFwdOK(B)?27:2))}
  if(B.elev&&vf>=B.bf){g.fillStyle=B.elOn&&vf<=tacElevTop(B)?'#7db3e8':'#6b6960';g.textBaseline='top';g.fillText(B.elOn&&vf<=tacElevTop(B)?'升降機 ●':'升降機',r0[0]+r0[2]/2,r0[1]+r0[3]+2)}}
 // 框選框
 if(TAC.drag&&Math.hypot(TAC.drag.x1-TAC.drag.x0,TAC.drag.y1-TAC.drag.y0)>8){const d=TAC.drag;
  g.strokeStyle='#e9a13b';g.lineWidth=1.5;g.setLineDash([5,4]);g.strokeRect(Math.min(d.x0,d.x1),Math.min(d.y0,d.y1),Math.abs(d.x1-d.x0),Math.abs(d.y1-d.y0));g.setLineDash([]);
  g.fillStyle='rgba(233,161,59,.08)';g.fillRect(Math.min(d.x0,d.x1),Math.min(d.y0,d.y1),Math.abs(d.x1-d.x0),Math.abs(d.y1-d.y0))}
 // 事件暫停橫幅
 if(paused&&TAC.pmsg){g.font='600 12px '+FONT;const tx='⏸ '+TAC.pmsg+'　（空白鍵繼續）',tw=Math.min(tW-240,g.measureText(tx).width+24),bx=G.sx?Math.max(G.sx+150,(tW-tw)/2):(tW-tw)/2,by=tH-30;
  g.fillStyle='rgba(120,24,20,.9)';g.fillRect(bx,by,tw,22);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  g.fillText(tx,bx+tw/2,by+11)}
 tacDrawHoverCard(g,inc,B,G,L,vf);
 if(B.mayday){g.fillStyle='rgba(226,86,79,'+(.6+.4*Math.sin(T*8)).toFixed(2)+')';g.font='700 14px '+FONT;g.textAlign='right';g.fillText('MAYDAY × '+B.mayday+'　'+B.sq.filter(q=>q.down).map(q=>q.cs+' '+tacFlr(B,q.f)).join('、'),tW-10,8)}}
