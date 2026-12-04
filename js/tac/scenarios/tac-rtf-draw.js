// 戰術指揮：高危 RTF 疊加層繪製（熱／暖／冷區、乾粉雲與煙霧、俯視警員編組動畫、武裝威脅、彈道、外圍警車與封鎖線）
// 模擬狀態由 tac-sc6.js 更新；本檔只讀取 B.rtf 繪圖
'use strict';
// 三層警力外觀：員警（藏青制服＋螢光反光背心＋警帽）、霹靂小組（深藍戰術背心＋頭盔）、NPASOG（黑色裝備＋夜視鏡）
const TAC_POL_LOOK={
 // 高危現場（RTF／暴力／精神急症）的巡邏員警：制服外罩深色防彈背心（非交通勤務的螢光反光背心）
 patrol:{body:'#1e3a8a',vest:'#252c38',vest2:'#cbd5e1',head:'#172554',visor:'#0b1226',tag:'#2563eb',nm:'警'},
 swat:{body:'#1e293b',vest:'#2b3a52',vest2:'#111827',head:'#1d4ed8',visor:'#0f172a',tag:'#1e40af',nm:'霹靂'},
 npasog:{body:'#101114',vest:'#3a3a40',vest2:'#17171b',head:'#1c1c20',visor:'#0a0a0c',tag:'#4338ca',nm:'NPASOG'}};
const TAC_POL_TAG={standoff:'對峙',engage:'交火',escort:'護衛',sweep:'清場',search:'搜索',breach:'破門',aid:'急救',carry:'搬運',advance:'推進',intel:'情蒐',cordon:'警戒',clear:'淨空'};

function tacRtfOverlay(g,G,B,vf,t){
 const R=B.rtf,ur=Math.max(3.8,Math.min(6.4,G.t*.075));
 const toPx=(gx,gy)=>[G.bx+gx*G.t,G.by+gy*G.t];
 // 0) 外圍：封鎖線、警車／特勤車、外圍戒護警力、冷區集結點（每一層都畫：樓上看的是同一條街）
 tacRtfDrawPerimeter(g,G,B,R,t);
 // 1) 區域底色、清場標記、乾粉粉塵、乾粉雲／煙霧、反鎖房門、警方通報倒人
 for(const n of B.L.N){
  const r=G.r(n.c);if(!r)continue;
  const k=vf*B.W+n.c;
  if(!R.cleared){
   const z=typeof tacRtfKnownZone==='function'?tacRtfKnownZone(B,vf,n.c):tacRtfZone(B,vf,n.c);
   if(z!=='cold'){
    const flashHot=z==='hot'&&R.justHot&&R.justHot.has(k)&&(Math.floor(t*6)%2===0);
    g.fillStyle=z==='hot'?(flashHot?'rgba(239,68,68,.36)':'rgba(239,68,68,.22)'):'rgba(245,158,11,.14)';g.fillRect(r[0]+1,r[1]+1,r[2]-2,r[3]-2);
    g.strokeStyle=z==='hot'?(flashHot?'rgba(254,202,202,.92)':'rgba(248,113,113,.55)'):'rgba(251,191,36,.35)';g.lineWidth=flashHot?2:1.2;g.strokeRect(r[0]+1.5,r[1]+1.5,r[2]-3,r[3]-3);
    if(flashHot){g.fillStyle='#fecaca';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('⚠熱區擴張',r[0]+r[2]/2,r[1]+3)}}}
  else if(n.ty==='room'&&R.swept.has(k)){
   g.fillStyle='rgba(59,130,246,.08)';g.fillRect(r[0]+1,r[1]+1,r[2]-2,r[3]-2);
   g.fillStyle='rgba(134,239,172,.82)';g.font='700 9px '+FONT;g.textAlign='right';g.textBaseline='bottom';
   g.fillText('✓淨空',r[0]+r[2]-4,r[1]+r[3]-3)}
  const du=R.dust.get(k);if(du)tacRtfDust(g,r,du,n.c);
  for(const nb of n.nb){
   if(n.c>nb||!R.locks.has(tacRtfEdge(vf,n.c,nb)))continue;
   const [mx,my]=tacDoorMid(G,n.c,nb);
   g.save();g.fillStyle='#dc2626';g.beginPath();g.arc(mx,my,6.5,0,TAU);g.fill();
   g.fillStyle='#fff';g.font='700 8px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('🔒',mx,my);g.restore()}
  const x=tacCel(B,vf,n.c);
  if(x&&x.polRep&&x.vic>0){
   g.fillStyle='rgba(59,130,246,.9)';g.font='700 9px '+FONT;g.textAlign='left';g.textBaseline='bottom';
   g.fillText('📡警通報倒人',r[0]+4,r[1]+r[3]-3)}}
 for(const sm of R.smokes)if(sm.f===vf)tacRtfCloud(g,G,B,sm,t);
 for(const sp of R.sprays)if(sp.f===vf)tacRtfSpray(g,sp,toPx(sp.x,sp.y),ur,t);
 // 嫌犯按下火警發信機：建物外框紅閃
 if(R.alarmT>0&&Math.floor(t*4)%2===0){
  g.save();g.strokeStyle='rgba(239,68,68,.85)';g.lineWidth=3;g.strokeRect(G.bx-2,G.by-2,G.bw+4,G.bh+4);
  g.fillStyle='rgba(220,38,38,.9)';g.fillRect(G.bx+G.bw/2-92,G.by-16,184,15);
  g.fillStyle='#fff';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='middle';
  g.fillText('🚨 嫌犯按下火警發信機（無火煙）',G.bx+G.bw/2,G.by-8.5);g.restore()}
 // 震撼彈白光
 for(const fl of R.flashes){
  if(fl.f!==vf)continue;
  const fr=Math.max(0,Math.min(1,fl.t/(fl.maxT||.75))),[fx,fy]=toPx(fl.x,fl.y);
  g.fillStyle='rgba(255,255,255,'+(fr*.85).toFixed(2)+')';g.beginPath();g.arc(fx,fy,G.t*(.25+(1-fr)*.85),0,TAU);g.fill()}
 // 2) RTF 消防組與護衛警組連線，以及熱區突變察覺延遲／急撤標記
 for(const q of B.sq){
  if(q.f===vf&&!q.down&&(q.hotLagT>0||q.rtfPh==='retreat')){
   const pq=G.ctr(q.c);
   const txt=q.hotLagT>0?'⚠察覺熱區異狀…':'⚡熱區急撤';
   g.save();g.font='700 9px '+FONT;const tw=g.measureText(txt).width+8;
   g.fillStyle=q.hotLagT>0?'rgba(180,83,9,.92)':'rgba(185,28,28,.94)';
   g.fillRect(pq[0]-tw/2,pq[1]-ur*4.2-13,tw,13);
   g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
   g.fillText(txt,pq[0],pq[1]-ur*4.2-6.5);g.restore()}
  if(!q.rtfLock||q.f!==vf||!q.rtfPol)continue;
  const p=R.pol.find(x=>x.id===q.rtfPol);if(!p||p.f!==vf)continue;
  const pq=G.ctr(q.c),pp=p.vgx!==undefined?toPx(p.vgx,p.vgy):G.ctr(p.c);
  g.save();g.strokeStyle=q.rtfPh==='retreat'?'#f87171':'#60a5fa';g.lineWidth=2;g.setLineDash([4,3]);g.beginPath();g.moveTo(pq[0],pq[1]);g.lineTo(pp[0],pp[1]);g.stroke();g.restore()}
 // 2.5) RTF 現場可行走民眾（Run 逃離／Hide 躲藏／Fight 反擊）
 if(R.civs&&R.civs.length)tacRtfDrawCivs(g,G,B,R,vf,ur,t);
 // 3) 俯視警員編組
 const memPx=new Map();
 for(const p of R.pol){
  if(p.f!==vf)continue;
  const [px,py]=p.vgx!==undefined?toPx(p.vgx,p.vgy):G.ctr(p.c);
  memPx.set(p.id,tacRtfDrawPol(g,B,R,p,px,py,ur,t))}
 // 4) 武裝威脅（目視／狙擊觀測／已制伏才顯示真實位置；否則只顯示最後目擊位置 LKP）
 const spec=R.pol.some(x=>x.tier!=='patrol');
 for(const th of R.threats){
  if(th.state==='down'||th.seen){
   if(th.f!==vf)continue;
   const [tx,ty]=th.vgx!==undefined?toPx(th.vgx,th.vgy):G.ctr(th.c);
   if(th.seenBy==='sniper'&&spec&&th.state!=='down'){
    const sx=G.bx+G.bw+26,sy=G.by+18;
    g.save();g.strokeStyle='rgba(74,222,128,.65)';g.lineWidth=1.4;g.setLineDash([5,4]);g.beginPath();g.moveTo(sx,sy);g.lineTo(tx,ty);g.stroke();g.setLineDash([]);
    g.fillStyle='#15803d';g.beginPath();g.arc(sx,sy,5,0,TAU);g.fill();
    g.fillStyle='#86efac';g.font='700 8px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('🎯狙擊觀測',sx,sy-6);g.restore()}
   tacRtfDrawThreat(g,th,tx,ty,ur,t,R.sprays.some(s=>s.tid===th.id))}
  else{
   if(th.lkpF!==vf)continue;
   const [lx,ly]=G.ctr(th.lkpC),pulse=(t*1.4)%1;
   g.save();g.strokeStyle='rgba(251,191,36,'+(0.85-pulse*.5).toFixed(2)+')';g.lineWidth=1.8;g.setLineDash([4,3]);
   g.beginPath();g.arc(lx,ly,ur*2.2+pulse*ur*1.4,0,TAU);g.stroke();g.setLineDash([]);
   g.fillStyle='#fde047';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('？ LKP',lx,ly);
   g.fillStyle='rgba(254,240,138,.85)';g.font='500 8px '+FONT;g.textBaseline='top';g.fillText('最後目擊（未目視・可能躲藏）',lx,ly+ur*2.2);g.restore()}}
 // 搜出躲藏者的位置標記
 for(const m of R.marks){
  if(m.f!==vf)continue;
  const [mx,my]=toPx(m.x,m.y),a=Math.min(1,m.t/2);
  g.save();g.globalAlpha=a;g.strokeStyle='#f472b6';g.lineWidth=1.6;g.setLineDash([3,3]);
  g.beginPath();g.arc(mx,my,ur*3.2,0,TAU);g.stroke();g.setLineDash([]);
  g.fillStyle='rgba(15,23,42,.85)';g.font='700 9px '+FONT;const tw=g.measureText(m.txt).width+8;
  g.fillRect(mx-tw/2,my-ur*3.2-15,tw,13);g.fillStyle='#f9a8d4';g.textAlign='center';g.textBaseline='middle';g.fillText(m.txt,mx,my-ur*3.2-8.5);g.restore()}
 // 5) 彈道、槍口火光（警方彈道從實際開槍的組員槍口射出）與彈著火花
 for(const s of R.shots){
  if(s.f!==vf)continue;
  const frac=Math.max(0,Math.min(1,s.t/(s.maxT||.26)));
  let [x0,y0]=toPx(s.x0,s.y0);const [x1,y1]=toPx(s.x1,s.y1);
  const mp=s.fromPol&&memPx.get(s.pid);if(mp&&mp[s.mi||0]){x0=mp[s.mi||0][0];y0=mp[s.mi||0][1]}
  // 持械互毆：沒有槍火——滋事者是近身揮砍弧，警方近身用警棍、稍遠用電擊槍
  if(R.mode==='brawl'||s.melee){tacRtfMeleeFx(g,s,x0,y0,x1,y1,frac,ur);continue}
  const ang=Math.atan2(y1-y0,x1-x0),mx=x0+Math.cos(ang)*ur*1.9,my=y0+Math.sin(ang)*ur*1.9;
  g.save();
  g.strokeStyle=s.fromPol?'rgba(253,224,71,'+(frac*.95).toFixed(2)+')':'rgba(251,113,133,'+(frac*.95).toFixed(2)+')';
  g.lineWidth=s.tier==='npasog'||s.tier==='swat'?1.9:1.5;
  g.beginPath();g.moveTo(mx,my);g.lineTo(x1,y1);g.stroke();
  if(frac>.38){
   const fr=ur*(.9+frac*.8);
   g.save();g.translate(mx,my);g.rotate(ang);
   g.fillStyle='rgba(254,240,138,'+Math.min(1,frac*1.3).toFixed(2)+')';
   g.beginPath();g.moveTo(fr*1.6,0);g.lineTo(fr*.3,-fr*.55);g.lineTo(fr*.6,-fr*.12);g.lineTo(-fr*.2,-fr*.45);g.lineTo(0,0);
   g.lineTo(-fr*.2,fr*.45);g.lineTo(fr*.6,fr*.12);g.lineTo(fr*.3,fr*.55);g.closePath();g.fill();
   g.fillStyle='#fff';g.beginPath();g.arc(fr*.2,0,fr*.28,0,TAU);g.fill();
   g.restore()}
  if(frac<.72){
   const sr=ur*(.9+(1-frac)*.8);
   g.strokeStyle=s.fromPol?'rgba(251,191,36,'+(frac*1.1).toFixed(2)+')':'rgba(248,113,113,'+(frac*1.1).toFixed(2)+')';g.lineWidth=1.2;
   g.beginPath();for(let k=0;k<4;k++){const a2=ang+Math.PI+(k-1.5)*.7;g.moveTo(x1,y1);g.lineTo(x1+Math.cos(a2)*sr,y1+Math.sin(a2)*sr)}g.stroke()}
  g.restore()}}

// 近身揮砍弧（滋事者紅、警棍藍白）與電擊槍（兩條細導線＋電弧）
function tacRtfMeleeFx(g,s,x0,y0,x1,y1,frac,ur){
 const d=Math.hypot(x1-x0,y1-y0),ang=Math.atan2(y1-y0,x1-x0);
 g.save();
 if(s.fromPol&&d>ur*4.5){
  const a=frac.toFixed(2);g.strokeStyle='rgba(253,224,71,'+a+')';g.lineWidth=.8;
  for(const o of[-1,1]){g.beginPath();g.moveTo(x0,y0);
   for(let k=1;k<=6;k++){const u=k/6,j=(k%2?1:-1)*ur*.25;g.lineTo(x0+(x1-x0)*u-Math.sin(ang)*(o*ur*.18+j),y0+(y1-y0)*u+Math.cos(ang)*(o*ur*.18+j))}g.stroke()}
  g.strokeStyle='rgba(191,219,254,'+a+')';g.lineWidth=1.3;g.beginPath();
  for(let k=0;k<5;k++){const a2=k*1.26+frac*9;g.moveTo(x1,y1);g.lineTo(x1+Math.cos(a2)*ur*1.1,y1+Math.sin(a2)*ur*1.1)}g.stroke()}
 else{
  const sw=1-frac,cx=s.fromPol?x0:x0+(x1-x0)*.35,cy=s.fromPol?y0:y0+(y1-y0)*.35,r=Math.min(d,ur*3)*.9+ur;
  g.strokeStyle=s.fromPol?'rgba(191,219,254,'+(frac*.9).toFixed(2)+')':'rgba(248,113,113,'+(frac*.95).toFixed(2)+')';
  g.lineWidth=ur*.45;g.lineCap='round';
  g.beginPath();g.arc(cx,cy,r,ang-1.1+sw*1.6,ang-.3+sw*1.6);g.stroke();
  if(frac<.6){g.fillStyle=s.fromPol?'rgba(255,255,255,.8)':'rgba(254,202,202,.85)';g.font='700 '+Math.round(ur*2)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText(s.fromPol?'✱':'✶',x1,y1-ur*1.6)}}
 g.restore()}

// 乾粉滅火器雲（淡黃白 ABC 乾粉，快速膨脹後緩慢沉降、溢到相鄰空間）或制式煙霧彈（灰白濃煙）
function tacRtfCloud(g,G,B,sm,T){
 const r=G.r(sm.c);if(!r)return;
 const life=1-sm.t/sm.maxT,grow=Math.min(1,life*5),fade=Math.pow(sm.t/sm.maxT,.55);
 const ext=sm.kind==='ext',col=ext?'250,246,214':'203,213,225';
 const cx=r[0]+r[2]/2,cy=r[1]+r[3]/2,R0=Math.min(r[2],r[3]);
 g.save();
 for(let i=0;i<8;i++){
  const a=i*2.4+sm.c,d=R0*(.08+(i%4)*.07)*grow;
  const ox=Math.cos(a+T*.35)*d+Math.sin(T*1.3+i)*R0*.04,oy=Math.sin(a+T*.3)*d*.85+(ext?life*R0*.06:0);
  const rr=R0*(.14+(i%3)*.06)*(.5+grow*.6)*(ext?1+life*.25:1);
  g.fillStyle='rgba('+col+','+(fade*(ext?.5:.42)).toFixed(3)+')';
  g.beginPath();g.arc(cx+ox,cy+oy,rr,0,TAU);g.fill()}
 // 乾粉溢到相鄰空間（較淡）
 if(ext&&grow>.6)for(const nb of B.L.N[sm.c].nb){
  const r2=G.r(nb);if(!r2)continue;
  const [dx,dy]=tacDoorMid(G,sm.c,nb);
  for(let i=0;i<3;i++){g.fillStyle='rgba('+col+','+(fade*.22).toFixed(3)+')';
   g.beginPath();g.arc(dx+Math.sin(T+i*2)*R0*.06+(r2[0]+r2[2]/2-dx)*.18*i,dy+(r2[1]+r2[3]/2-dy)*.18*i,R0*(.1+i*.03),0,TAU);g.fill()}}
 g.fillStyle=ext?'#fef3c7':'#e2e8f0';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';
 g.fillText(ext?'🧯 乾粉瀰漫（視線受阻）':'💨 煙霧彈',cx,r[1]+3);
 g.restore()}

// 乾粉散去後的地板粉塵（固定點位，逐漸淡去）
function tacRtfDust(g,r,a,seed){
 g.fillStyle='rgba(250,240,190,'+(a*.35).toFixed(3)+')';
 for(let i=0;i<18;i++){
  const h=Math.sin(seed*91.7+i*12.9898)*43758.5453,fx=h-Math.floor(h),h2=Math.sin(seed*17.3+i*78.233)*12543.21,fy=h2-Math.floor(h2);
  g.beginPath();g.arc(r[0]+r[2]*(.15+fx*.7),r[1]+r[3]*(.15+fy*.7),1.2+(i%3)*1.1,0,TAU);g.fill()}}

// 嫌犯持滅火器噴灑：乾粉噴流（粒子沿噴嘴方向擴散）
function tacRtfSpray(g,sp,pt,ur,T){
 const fr=sp.t/sp.maxT,len=ur*9;
 g.save();g.translate(pt[0],pt[1]);g.rotate(sp.ang);
 for(let j=0;j<16;j++){
  const u=((T*2.6+j/16)%1),d=ur*1.6+u*len,spread=(.08+u*.42)*Math.sin(j*1.7+T*5);
  g.fillStyle='rgba(254,249,215,'+((1-u)*.7*Math.min(1,fr*2)).toFixed(3)+')';
  g.beginPath();g.arc(d,d*spread,ur*(.35+u*1.1),0,TAU);g.fill()}
 g.restore()}

// 俯視單一警員（已平移、旋轉到該員位置與朝向；+x 為面向）
function tacRtfOfficer(g,tier,ur,o){
 if(o.bv)tier='patrol';   // 互毆的霹靂小組：穿巡邏制服外罩防彈背心
 const L=TAC_POL_LOOK[tier]||TAC_POL_LOOK.patrol,k=o.kneel||0,bs=1-k*.16,rc=(o.rec||0)*ur*.4;
 g.fillStyle='rgba(0,0,0,.34)';g.beginPath();g.ellipse(ur*.2,ur*.25,ur*1.12,ur*.95*bs,0,0,TAU);g.fill();
 // 腳：蹲姿單膝前伸；行走時左右腳交替
 g.fillStyle='#0b1020';
 if(k>.5){g.beginPath();g.ellipse(ur*.78,ur*.42,ur*.46,ur*.24,0,0,TAU);g.fill();g.beginPath();g.ellipse(-ur*.72,-ur*.3,ur*.36,ur*.22,0,0,TAU);g.fill()}
 else if(o.step){const s=o.step*ur*.55;g.beginPath();g.ellipse(s,-ur*.45,ur*.32,ur*.2,0,0,TAU);g.fill();g.beginPath();g.ellipse(-s,ur*.45,ur*.32,ur*.2,0,0,TAU);g.fill()}
 // 照明：槍燈／手電筒光錐
 if(o.light){
  const gr=g.createRadialGradient(ur,0,ur*.3,ur,0,ur*7.5);
  gr.addColorStop(0,'rgba(254,249,195,.3)');gr.addColorStop(1,'rgba(254,249,195,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(ur*1.4,0);g.arc(ur*1.4,0,ur*7.5,-.3,.3);g.closePath();g.fill()}
 // 身體、背心
 g.fillStyle=L.body;g.beginPath();g.ellipse(0,0,ur*.8,ur*1.22*bs,0,0,TAU);g.fill();
 g.fillStyle=L.vest;scRR(g,-ur*.62,-ur*1.0*bs,ur*1.12,ur*2.0*bs,ur*.36);g.fill();
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.7;g.stroke();
 if(tier==='patrol'){
  // 防彈背心：背後銀灰「警察 POLICE」識別條、胸前金色警徽、側邊魔鬼氈護片、肩上無線電
  g.fillStyle=L.vest2;g.fillRect(-ur*.52,-ur*.78*bs,ur*.2,ur*1.56*bs);
  g.fillStyle='#3b4556';g.fillRect(-ur*.1,-ur*.96*bs,ur*.5,ur*.2);g.fillRect(-ur*.1,ur*.76*bs,ur*.5,ur*.2);
  g.fillStyle='#facc15';g.beginPath();g.arc(ur*.3,-ur*.32,ur*.13,0,TAU);g.fill();
  g.fillStyle='#111827';g.fillRect(-ur*.2,-ur*1.05*bs,ur*.32,ur*.24)}
 else{g.fillStyle=L.vest2;for(let j=-1;j<=1;j++)g.fillRect(ur*.24,j*ur*.5-ur*.16,ur*.26,ur*.32)}  // 彈匣袋
 // 手臂與裝備
 g.lineCap='round';
 const arm=(x0,y0,x1,y1)=>{g.strokeStyle=L.body;g.lineWidth=ur*.38;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.fillStyle=tier==='patrol'?'#d6b49a':'#1f2937';g.beginPath();g.arc(x1,y1,ur*.2,0,TAU);g.fill()};
 if(o.gun==='shield'){
  arm(ur*.1,-ur*.7,ur*.85,-ur*.35);arm(ur*.1,ur*.7,ur*.7,ur*.5);
  g.strokeStyle='#0f172a';g.lineWidth=ur*.55;g.beginPath();g.arc(-ur*.2,0,ur*1.55,-.78,.78);g.stroke();
  g.strokeStyle='#64748b';g.lineWidth=ur*.18;g.beginPath();g.arc(-ur*.2,0,ur*1.78,-.74,.74);g.stroke();
  g.fillStyle='#93c5fd';g.fillRect(ur*1.2,-ur*.26,ur*.2,ur*.52)}                       // 防彈盾牌觀察窗
 else if(o.gun==='rifle'){
  arm(ur*.05,-ur*.6,ur*1.25-rc,ur*.08);arm(ur*.1,ur*.6,ur*.5-rc,ur*.32);
  g.strokeStyle='#0b0f17';g.lineWidth=ur*.3;g.beginPath();g.moveTo(ur*.05-rc,ur*.3);g.lineTo(ur*(tier==='npasog'?2.25:1.95)-rc,ur*.12);g.stroke();
  g.fillStyle='#475569';g.fillRect(ur*.7-rc,ur*.03,ur*.4,ur*.2);                      // 光學瞄具
  if(o.laser){g.strokeStyle='rgba(74,222,128,.55)';g.lineWidth=.9;g.beginPath();g.moveTo(ur*2.2-rc,ur*.12);g.lineTo(ur*8,ur*.12);g.stroke()}}
 else if(o.gun==='baton'){                                                          // 伸縮警棍＋腰間電擊槍
  arm(ur*.1,-ur*.62,ur*.7,-ur*.75);arm(ur*.1,ur*.62,ur*.85-rc,ur*.3);
  g.strokeStyle='#111827';g.lineWidth=ur*.2;g.beginPath();g.moveTo(ur*.85-rc,ur*.3);g.lineTo(ur*2.05-rc,ur*.05);g.stroke();
  g.fillStyle='#facc15';g.fillRect(-ur*.35,-ur*.95,ur*.35,ur*.2)}
 else if(o.gun==='pistol'){
  arm(ur*.1,-ur*.62,ur*1.0-rc,-ur*.05);arm(ur*.1,ur*.62,ur*1.0-rc,ur*.05);
  g.fillStyle='#0b0f17';g.fillRect(ur*1.0-rc,-ur*.1,ur*.5,ur*.2)}
 else if(o.hands){arm(0,-ur*.62,ur*.95,-ur*.4);arm(0,ur*.62,ur*.95,ur*.4)}            // 急救／搬運：雙手前伸
 else{const sw=(o.step||0)*ur*.45;arm(0,-ur*.66,sw,-ur*.95);arm(0,ur*.66,-sw,ur*.95)}  // 步行擺臂
 // 頭部：警帽／頭盔／夜視鏡
 if(tier==='patrol'){
  g.fillStyle=L.head;g.beginPath();g.arc(ur*.02,0,ur*.48,0,TAU);g.fill();
  g.fillStyle=L.visor;g.beginPath();g.ellipse(ur*.44,0,ur*.18,ur*.38,0,0,TAU);g.fill();
  g.fillStyle='#facc15';g.beginPath();g.arc(ur*.26,0,ur*.11,0,TAU);g.fill()}
 else{
  g.fillStyle=L.head;g.beginPath();g.arc(ur*.02,0,ur*.54,0,TAU);g.fill();
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=.8;g.stroke();
  g.fillStyle='#0b0f17';g.beginPath();g.arc(0,-ur*.58,ur*.18,0,TAU);g.arc(0,ur*.58,ur*.18,0,TAU);g.fill();   // 耳罩通訊
  if(tier==='npasog'){g.fillStyle='#22c55e';g.fillRect(ur*.42,-ur*.3,ur*.26,ur*.2);g.fillRect(ur*.42,ur*.1,ur*.26,ur*.2)}
  else{g.fillStyle=L.visor;g.fillRect(ur*.38,-ur*.34,ur*.22,ur*.68)}}
 g.lineCap='butt'}

// 俯視警員編組：每位組員依隊形槽位、步伐、蹲姿、裝備與動作繪製；回傳各組員畫面座標（供彈道起點）
function tacRtfDrawPol(g,B,R,p,px,py,ur,T){
 const L=TAC_POL_LOOK[p.tier]||TAC_POL_LOOK.patrol,mem=p.mem||[{x:0,y:0,a:0,k:0}],n=mem.length,sp=ur*1.95;
 const a=p.fAng||p.ang||0,ca=Math.cos(a),sa=Math.sin(a);
 let mx=0,my=0;for(const m of mem){mx+=m.x;my+=m.y}mx/=n;my/=n;   // 以隊形重心置中
 const pos=mem.map(m=>{const lx=(m.x-mx)*sp,ly=(m.y-my)*sp;return[px+lx*ca-ly*sa,py+lx*sa+ly*ca]});
 const st=p.state,aid=st==='aid',carry=st==='carry',srch=st==='search'||st==='sweep',aiming=st==='engage'||st==='standoff'||st==='breach'||st==='escort';
 g.save();
 // 隊形底層：交火壓制弧、對峙警戒弧
 if(st==='engage'||st==='standoff'){
  g.save();g.translate(px,py);g.rotate(a);
  g.strokeStyle=st==='engage'?'rgba(96,165,250,.5)':'rgba(250,204,21,.6)';g.lineWidth=1.4;if(st==='standoff')g.setLineDash([4,3]);
  g.beginPath();g.arc(0,0,ur*4.2,-.6,.6);g.stroke();g.setLineDash([]);g.restore()}
 // 搬運：擔架與傷患在兩名抬運組員之間
 if(carry&&n>=2){
  const [x0,y0]=pos[0],[x1,y1]=pos[1],cx=(x0+x1)/2,cy=(y0+y1)/2,ang=Math.atan2(y1-y0,x1-x0);
  g.save();g.translate(cx,cy);g.rotate(ang);
  g.fillStyle='#e2e8f0';g.fillRect(-sp*.75,-ur*.75,sp*1.5,ur*1.5);
  g.fillStyle='#7a4a9a';g.beginPath();g.ellipse(0,0,sp*.5,ur*.48,0,0,TAU);g.fill();
  g.fillStyle='#d9bfae';g.beginPath();g.arc(sp*.55,0,ur*.36,0,TAU);g.fill();g.restore()}
 // 急救：中央傷患＋進度環＋綠十字
 if(aid){
  g.fillStyle='#7a4a9a';g.beginPath();g.ellipse(px,py,ur*1.3,ur*.55,a,0,TAU);g.fill();
  g.fillStyle='#d9bfae';g.beginPath();g.arc(px+Math.cos(a)*ur*1.35,py+Math.sin(a)*ur*1.35,ur*.38,0,TAU);g.fill()}
 // 每位組員
 for(let i=0;i<n;i++){
  const m=mem[i],[ox,oy]=pos[i];
  const busy=(aid&&i<2)||(carry&&i<2);
  const gun=busy?null:R.mode==='brawl'?((i===0&&st!=='clear')||p.tier!=='patrol'&&i<2?'shield':'baton'):p.tier==='patrol'?'pistol':(p.tier==='swat'&&i===0&&st!=='clear')?'shield':'rifle';
  const step=p.mv>.05?Math.sin(p.walk+i*1.9)*p.mv:0;
  const light=!busy&&gun!=='shield'&&(srch||(st==='advance'&&i<2)||(st==='breach'&&i<2));
  g.save();g.translate(ox,oy);g.rotate(a+(busy&&aid?(i?0:Math.PI):m.a));
  tacRtfOfficer(g,p.tier,ur,{step:busy&&aid?0:step,kneel:m.k,gun,hands:busy,light,bv:R.mode==='brawl'&&p.tier==='swat',
   laser:p.tier==='npasog'&&aiming&&i<3,rec:p.recT>0&&(p.recI||0)===i?p.recT/.12:0});
  g.restore()}
 // 進度環：急救／清場／搜索／破門
 const prog=aid&&p.aidT>0?p.aidT/3.2:st==='sweep'&&p.swT>0?p.swT/(p.swMax||3):st==='search'&&p.srT>0?p.srT/(TAC_POL_SRCH[p.tier]||4):st==='breach'&&p.brT>0?p.brT/(p.tier==='npasog'?1.8:2.5):0;
 if(prog>0){
  g.strokeStyle=aid?'#22c55e':st==='breach'?'#f97316':st==='search'?'#fde047':'#60a5fa';g.lineWidth=2.2;
  g.beginPath();g.arc(px,py,sp*1.9,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,prog));g.stroke();
  if(aid){g.fillStyle='#22c55e';g.fillRect(px-1.5,py-sp*1.9-7,3,8);g.fillRect(px-4,py-sp*1.9-4.5,8,3)}}
 // 破門：撞門錘撞擊動畫
 if(st==='breach'&&n){
  const [bx,by]=pos[0],hit=Math.abs(Math.sin(T*9));
  g.save();g.translate(bx,by);g.rotate(a);g.strokeStyle='#9ca3af';g.lineWidth=ur*.5;
  g.beginPath();g.moveTo(ur*.6+hit*ur*.6,-ur*.9);g.lineTo(ur*1.9+hit*ur*.6,-ur*.9);g.stroke();g.restore()}
 // 乾粉嗆咳／遭突襲壓制
 if(p.blindT>0){
  g.fillStyle='rgba(254,249,215,'+(Math.min(1,p.blindT/2)*.45).toFixed(2)+')';
  for(let i=0;i<5;i++){const u=(T*1.5+i/5)%1;g.beginPath();g.arc(px+Math.cos(i*1.3)*sp*(.4+u),py-sp*.3-u*sp,ur*(.5+u*.6),0,TAU);g.fill()}}
 if(p.supT>0&&Math.floor(T*8)%2===0){g.strokeStyle='rgba(248,113,113,.9)';g.lineWidth=2;g.beginPath();g.arc(px,py,sp*2.2,0,TAU);g.stroke()}
 // 標籤
 let maxY=py;for(const q of pos)maxY=Math.max(maxY,q[1]);
 const tag=TAC_POL_TAG[st]||'',lbl=L.nm+p.n+(tag?'・'+tag:'')+(p.blindT>0?'・乾粉嗆咳':p.supT>0?'・遭突襲':'');
 g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';
 const tw=g.measureText(lbl).width+10,ly=maxY+ur*1.6;
 g.fillStyle='rgba(15,23,42,.82)';scRR(g,px-tw/2,ly,tw,12,6);g.fill();
 g.fillStyle=L.tag;scRR(g,px-tw/2,ly,4,12,2);g.fill();
 g.fillStyle=aid||carry?'#86efac':st==='engage'?'#fde047':st==='standoff'||st==='breach'?'#fbbf24':st==='search'?'#fef08a':'#bfdbfe';
 g.fillText(lbl,px+2,ly+1.5);
 g.restore();
 return pos}

// 武裝威脅俯視圖（活動／壓制中／已制伏）；噴灑乾粉時手持紅色滅火器
function tacRtfDrawThreat(g,th,tx,ty,ur,T,spraying){
 if(th.wpn){tacRtfDrawBrawler(g,th,tx,ty,ur,T);return}
 g.save();
 if(th.state==='down'){
  g.save();g.translate(tx,ty);g.rotate(th.ang||0);
  g.fillStyle='rgba(100,116,139,.75)';g.beginPath();g.ellipse(0,0,ur*1.3,ur*.6,0,0,TAU);g.fill();
  g.fillStyle='#334155';g.beginPath();g.arc(ur*1.3,0,ur*.48,0,TAU);g.fill();
  g.restore();
  g.fillStyle='#94a3b8';g.font='600 8px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('嫌犯已制伏',tx,ty+ur*1.3);
  g.restore();return}
 const pulse=(T*1.8)%1;
 g.strokeStyle='rgba(239,68,68,'+(1-pulse)*.9+')';g.lineWidth=2;g.beginPath();g.arc(tx,ty,ur*1.6+pulse*ur*2.6,0,TAU);g.stroke();
 g.save();g.translate(tx,ty);g.rotate(th.ang||0);
 g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(1,1.5,ur*1.4,ur*1.1,0,0,TAU);g.fill();
 g.fillStyle='#3f3f46';g.beginPath();g.ellipse(0,0,ur*.95,ur*1.4,0,0,TAU);g.fill();   // 便服（深色帽T）
 g.strokeStyle='#f87171';g.lineWidth=1.1;g.stroke();
 g.strokeStyle='#27272a';g.lineWidth=ur*.4;g.lineCap='round';
 if(spraying){
  g.beginPath();g.moveTo(ur*.1,-ur*.7);g.lineTo(ur*.9,-ur*.35);g.moveTo(ur*.1,ur*.7);g.lineTo(ur*.8,ur*.4);g.stroke();
  g.fillStyle='#dc2626';scRR(g,ur*.55,-ur*.45,ur*1.25,ur*.9,ur*.4);g.fill();          // 滅火器鋼瓶
  g.strokeStyle='#111';g.lineWidth=ur*.2;g.beginPath();g.moveTo(ur*1.8,0);g.lineTo(ur*2.3,-ur*.15);g.stroke()}
 else{
  if(th.knife){   // 持刀：單手前伸握刀，另一手護身
   const sw=th.swT>0?Math.sin(T*22)*.6:0;
   g.beginPath();g.moveTo(ur*.2,ur*.65);g.lineTo(ur*.95,ur*.45);g.moveTo(ur*.2,-ur*.65);g.lineTo(ur*.6,-ur*.85);g.stroke();
   g.save();g.translate(ur*.6,ur*.45);g.rotate(sw-.15);tacRtfWeapon(g,'西瓜刀',ur*.9);g.restore()}
  else{
  g.beginPath();g.moveTo(ur*.2,-ur*.65);g.lineTo(ur*1.15,0);g.moveTo(ur*.2,ur*.65);g.lineTo(ur*1.15,0);g.stroke();
  g.strokeStyle='#fecaca';g.lineWidth=2;g.beginPath();g.moveTo(ur*.95,0);g.lineTo(ur*2.05,0);g.stroke()}}
 g.lineCap='butt';
 g.fillStyle='#18181b';g.beginPath();g.arc(ur*.1,0,ur*.68,0,TAU);g.fill();
 g.restore();
 const bw=ur*4.6,bh=3.5,bx=tx-bw/2,by=ty-ur*2.4-6;
 g.fillStyle='rgba(15,23,42,.85)';g.fillRect(bx-1,by-1,bw+2,bh+2);
 g.fillStyle='#ef4444';g.fillRect(bx,by,bw*Math.max(0,th.hp),bh);
 g.fillStyle='#fecaca';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='bottom';
 g.fillText(th.stunT>0?'⚡震懾中!':spraying?'噴灑滅火器!':th.state==='pinned'?(th.knife?'持刀(壓制)':'武裝威脅(壓制)'):th.knife?'持刀攻擊者!':'武裝威脅!',tx,by-2);
 g.restore()}

// 互毆滋事者：甲方紅衣、乙方黑綠衣（工地多戴工程帽），手持各自的器械；揮砍時器械掃過一個弧
const TAC_RTF_FAC=[{body:'#9f1239',edge:'#fb7185',tag:'#fecdd3',nm:'甲方'},{body:'#1f3b2d',edge:'#4ade80',tag:'#bbf7d0',nm:'乙方'}];
function tacRtfWeapon(g,wpn,ur){
 const W=TAC_RTF_WPN[wpn]||TAC_RTF_WPN.棍棒,L=W.l*ur*1.1,wd=Math.max(1.7,W.w*ur*1.1);
 g.lineCap='round';
 if(W.box){g.fillStyle=W.c;g.fillRect(ur*.6,-wd/2,wd,wd);g.strokeStyle='#2a1a14';g.lineWidth=1;g.strokeRect(ur*.6,-wd/2,wd,wd);return}
 if(W.round){g.fillStyle=W.c;g.beginPath();g.ellipse(ur*1.05,0,wd*.55,wd*.5,0,0,TAU);g.fill();g.strokeStyle='#713f12';g.lineWidth=.8;g.stroke();return}
 if(W.blade){g.strokeStyle='#1f2937';g.lineWidth=wd*.9;g.beginPath();g.moveTo(ur*.5,0);g.lineTo(ur*.9,0);g.stroke();
  g.fillStyle=W.c;g.beginPath();g.moveTo(ur*.9,-wd*.6);g.lineTo(ur*.5+L,-wd*.2);g.lineTo(ur*.5+L*.92,wd*.5);g.lineTo(ur*.9,wd*.5);g.closePath();g.fill();return}
 g.strokeStyle=W.c;g.lineWidth=wd;g.beginPath();g.moveTo(ur*.45,0);g.lineTo(ur*.45+L,0);g.stroke();
 if(W.taper){g.lineWidth=wd*1.35;g.beginPath();g.moveTo(ur*.45+L*.55,0);g.lineTo(ur*.45+L,0);g.stroke()}
 if(W.head){g.fillStyle=W.head;g.fillRect(ur*.45+L-wd*.6,-wd*1.6,wd*1.3,wd*3.2)}
 if(wpn==='鋼筋'){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.6;for(let k=1;k<5;k++){const x=ur*.45+L*k/5;g.beginPath();g.moveTo(x,-wd*.6);g.lineTo(x+wd*.4,wd*.6);g.stroke()}}}
function tacRtfDrawBrawler(g,th,tx,ty,ur,T){
 const F=TAC_RTF_FAC[th.fac||0];
 g.save();
 if(th.state==='down'){
  g.translate(tx,ty);g.rotate(th.ang||0);
  if(th.inj){g.fillStyle='rgba(185,28,28,.5)';g.beginPath();g.ellipse(ur*.3,ur*.4,ur*1.6,ur*.9,.4,0,TAU);g.fill()}
  g.fillStyle=F.body;g.beginPath();g.ellipse(0,0,ur*1.3,ur*.6,0,0,TAU);g.fill();
  g.fillStyle='#d9bfae';g.beginPath();g.arc(ur*1.3,0,ur*.45,0,TAU);g.fill();
  if(!th.inj){g.strokeStyle='#cbd5e1';g.lineWidth=1.2;g.beginPath();g.arc(-ur*.6,-ur*.4,ur*.22,0,TAU);g.moveTo(-ur*.38,ur*.4);g.arc(-ur*.6,ur*.4,ur*.22,0,TAU);g.stroke()}  // 手銬
  g.save();g.translate(-ur*.2,-ur*1.5);g.rotate(-.5);g.globalAlpha=.85;tacRtfWeapon(g,th.wpn,ur*.8);g.restore();       // 掉在地上的器械
  g.rotate(-(th.ang||0));
  g.fillStyle=th.inj?'#fca5a5':'#94a3b8';g.font='600 8px '+FONT;g.textAlign='center';g.textBaseline='top';
  g.fillText(th.inj?'🩸'+F.nm+'受傷倒地':th.surr?F.nm+'棄械投降':F.nm+'已上銬',0,ur*1.4);
  g.restore();return}
 const fight=th.swT>0,pulse=(T*1.6)%1;
 g.strokeStyle='rgba(251,146,60,'+((1-pulse)*.75).toFixed(2)+')';g.lineWidth=1.6;g.beginPath();g.arc(tx,ty,ur*1.5+pulse*ur*1.8,0,TAU);g.stroke();
 g.save();g.translate(tx,ty);g.rotate(th.ang||0);
 g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(1,1.5,ur*1.3,ur*1.05,0,0,TAU);g.fill();
 g.fillStyle=F.body;g.beginPath();g.ellipse(0,0,ur*.9,ur*1.3,0,0,TAU);g.fill();
 g.strokeStyle=F.edge;g.lineWidth=1;g.stroke();
 // 持械手臂：揮砍時由後往前掃（0.35 秒）
 const k=fight?1-th.swT/.35:0,swing=fight?(-1.3+k*2.4):-.35+Math.sin(T*3+th.id)*.12;
 g.strokeStyle='#d6b49a';g.lineWidth=ur*.36;g.lineCap='round';
 g.beginPath();g.moveTo(ur*.1,-ur*.6);g.lineTo(ur*.55,-ur*.95);g.moveTo(ur*.1,ur*.62);g.lineTo(ur*.6,ur*.45);g.stroke();
 g.save();g.translate(ur*.55,ur*.45);g.rotate(swing);tacRtfWeapon(g,th.wpn,ur);g.restore();
 g.fillStyle='#1c1917';g.beginPath();g.arc(ur*.08,0,ur*.6,0,TAU);g.fill();
 if(th.hat){g.fillStyle='#facc15';g.beginPath();g.arc(ur*.08,0,ur*.66,0,TAU);g.fill();g.strokeStyle='#a16207';g.lineWidth=.8;g.beginPath();g.moveTo(-ur*.5,0);g.lineTo(ur*.66,0);g.stroke()}
 g.restore();
 const bw=ur*4,bh=3,bx=tx-bw/2,by=ty-ur*2.2-6;
 g.fillStyle='rgba(15,23,42,.85)';g.fillRect(bx-1,by-1,bw+2,bh+2);
 g.fillStyle=F.edge;g.fillRect(bx,by,bw*Math.max(0,th.hp),bh);
 g.fillStyle=F.tag;g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='bottom';
 g.fillText(th.stunT>0?'⚡電擊制止':th.state==='pinned'?F.nm+'·遭壓制':F.nm+'·持'+th.wpn+(fight?'揮砍!':''),tx,by-2);
 g.restore()}

// ===== 外圍部署：黃黑警戒膠帶封鎖線、三角錐、警車（車門開啟＋車門後掩蔽警戒）、霹靂／NPASOG 特勤車、交管員警 =====
function tacRtfDrawPerimeter(g,G,B,R,T){
 const bd=G.band,VS=G.vs||8,ur=Math.max(3.1,Math.min(4.8,G.t*.06));
 const flash=Math.floor(T*6)%2;
 const bcx=G.bx+G.bw/2,bcy=G.by+G.bh/2;
 g.save();
 // 1) 封鎖線（黃黑警戒膠帶，柱間微垂並隨風擺動）
 const m=14,x0=G.bx-m,y0=G.by-m,x1=G.bx+G.bw+m,y1=G.by+G.bh+m;
 const posts=[[x0,y0],[(x0+x1)/2,y0],[x1,y0],[x1,(y0+y1)/2],[x1,y1],[(x0+x1)/2,y1],[x0,y1],[x0,(y0+y1)/2]];
 const tape=(dash,off,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.lineDashOffset=off;g.beginPath();
  for(let i=0;i<posts.length;i++){const a=posts[i],b=posts[(i+1)%posts.length],sag=2+Math.sin(T*1.8+i)*1.2;
   const nx=-(b[1]-a[1]),ny=b[0]-a[0],l=Math.hypot(nx,ny)||1;
   if(i===0)g.moveTo(a[0],a[1]);g.quadraticCurveTo((a[0]+b[0])/2+nx/l*sag,(a[1]+b[1])/2+ny/l*sag,b[0],b[1])}
  g.stroke()};
 tape([],0,'#facc15',3.2);tape([5,7],0,'#111827',3.2);g.setLineDash([]);
 for(const [px,py] of posts){g.fillStyle='#e5e7eb';g.beginPath();g.arc(px,py,2.6,0,TAU);g.fill();g.fillStyle='#111827';g.beginPath();g.arc(px,py,1.2,0,TAU);g.fill()}
 g.fillStyle='rgba(17,24,39,.85)';g.font='700 8px '+FONT;g.textAlign='center';g.textBaseline='middle';
 const tl='警戒線　禁止進入',tw=g.measureText(tl).width+8;
 for(const [lx,ly] of [[(x0+x1)/2-60,y0],[(x0+x1)/2+60,y1]]){g.fillStyle='#facc15';g.fillRect(lx-tw/2,ly-5.5,tw,11);g.fillStyle='#111827';g.fillText(tl,lx,ly)}
 const roadSides=TAC_SIDES.filter(s=>B.sd[s]&&B.sd[s].road);
 if(!roadSides.length){g.restore();return}
 const seg={n:[bd.w[0]+bd.w[2],bd.e[0]],s:[bd.w[0]+bd.w[2],bd.e[0]],w:[bd.n[1]+bd.n[3],bd.s[1]],e:[bd.n[1]+bd.n[3],bd.s[1]]};
 // 2) 道路兩端：三角錐管制＋交管員警（揮動指揮棒）
 for(const s of roadSides){
  const [A,Z]=seg[s],b=bd[s],hz=s==='n'||s==='s';
  for(const [end,dir] of [[A+10,1],[Z-10,-1]]){
   for(let j=0;j<4;j++){
    const w=hz?b[3]:b[2],o=w*(.18+j*.2);
    const cx=hz?end:b[0]+o,cy=hz?b[1]+o:end;
    g.fillStyle='#f97316';g.beginPath();g.arc(cx,cy,3.2,0,TAU);g.fill();
    g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(cx,cy,1.8,0,TAU);g.stroke()}
   const ox=hz?end+dir*12:b[0]+(hz?0:b[2]*.5),oy=hz?b[1]+b[3]*.5:end+dir*12;
   const fa=hz?(dir>0?Math.PI:0):(dir>0?-Math.PI/2:Math.PI/2);
   g.save();g.translate(ox,oy);g.rotate(fa);
   tacRtfOfficer(g,'patrol',ur*.95,{step:0,gun:null});
   const wv=Math.sin(T*4)*.7;g.strokeStyle='rgba(251,146,60,.95)';g.lineWidth=2.2;g.lineCap='round';
   g.beginPath();g.moveTo(ur*.8,ur*.7);g.lineTo(ur*.8+Math.cos(wv)*ur*2.2,ur*.7+Math.sin(wv)*ur*2.2);g.stroke();g.lineCap='butt';
   g.restore()}}
 // 3) 各警組的車輛：依到場順序沿道路停放，到場時從道路端駛入
 const sideIdx={};for(const s of roadSides)sideIdx[s]=0;
 for(let i=0;i<R.pol.length;i++){
  const p=R.pol[i],van=p.tier!=='patrol',s=roadSides[i%roadSides.length],idx=sideIdx[s]++;
  const [A,Z]=seg[s],hz=s==='n'||s==='s',span=Math.max(60,Z-A);
  const len=(van?6.4:5)*VS,wid=(van?2.4:2)*VS;
  const per=Math.max(2,Math.floor((span-50)/(len+12))),row=Math.floor(idx/per);
  const frac=(idx%per+.5)/per,b=bd[s],offRow=(wid*.6+5)+row*(wid+6);
  let along=A+25+(span-50)*frac;
  // 駛入動畫（約 1.5 秒遊戲時間，減速停車）
  const ar=Math.min(1,Math.max(0,(S.t-(p.arrT||-99))/1.5)),ease=1-Math.pow(1-ar,3);
  const startAt=i%2?Z+len:A-len;along=startAt+(along-startAt)*ease;
  const cx=hz?along:(s==='w'?b[0]+offRow:b[0]+b[2]-offRow);
  const cy=hz?(s==='n'?b[1]+offRow:b[1]+b[3]-offRow):along;
  const rot=hz?(i%2?Math.PI:0):(i%2?-Math.PI/2:Math.PI/2);
  // 建物在車的哪一側（+1：車輛右側）
  const toB=[bcx-cx,bcy-cy],rx=-Math.sin(rot),ry=Math.cos(rot),bSide=toB[0]*rx+toB[1]*ry>0?1:-1;
  g.save();g.translate(cx,cy);g.rotate(rot);
  tacRtfCar(g,p.tier,len,wid,flash,ar>=1?bSide:0,p.id,T);
  g.restore();
  if(ar<1)continue;
  // 4) 車旁戒護：員警蹲在開啟的車門後持槍警戒；特勤車留一名隊員持長槍警戒
  const ga=Math.atan2(bcy-cy,bcx-cx)+Math.sin(T*1.2+i)*.12;
  const dx=van?-len*.05:len*.02,dy=bSide*(wid*.5+(van?ur*1.8:wid*.32));   // 員警蹲在開啟車門與車身之間
  const gx=cx+dx*Math.cos(rot)-dy*Math.sin(rot),gy=cy+dx*Math.sin(rot)+dy*Math.cos(rot);
  g.save();g.translate(gx,gy);g.rotate(ga);
  tacRtfOfficer(g,van?p.tier:'patrol',ur,{kneel:van?0:1,gun:van?(R.mode==='brawl'?'baton':'rifle'):'pistol',light:false,bv:van&&R.mode==='brawl'});
  g.restore()}
 // 5) 冷區消防／救護集結點（消防車輛停於畫面外）
 if(typeof tacCorners==='function'){
  const cr=tacCorners(G,B.arr)[0];
  if(cr){
   g.fillStyle='rgba(234,179,8,.14)';g.fillRect(cr[0]+3,cr[1]+3,cr[2]-6,cr[3]-6);
   g.strokeStyle='rgba(250,204,21,.7)';g.lineWidth=1.4;g.setLineDash([4,3]);g.strokeRect(cr[0]+3,cr[1]+3,cr[2]-6,cr[3]-6);g.setLineDash([]);
   g.fillStyle='#fde047';g.font='700 9px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('🚒 冷區集結點',cr[0]+cr[2]/2,cr[1]+5);
   g.fillStyle='rgba(254,240,138,.8)';g.font='500 8px '+FONT;g.fillText('消防車停畫面外',cr[0]+cr[2]/2,cr[1]+16)}}
 g.restore()}

// 俯視警用車輛（車頭朝 +x）：巡邏車（白車身藍腰線、紅藍燈條、車頂「警察」）、霹靂小組廂型車、NPASOG 裝甲車
// door：0 關門，±1 開啟該側駕駛門（作為掩體）
function tacRtfCar(g,tier,len,wid,flash,door,id,T){
 const hl=len/2,hw=wid/2;
 g.fillStyle='rgba(0,0,0,.36)';scRR(g,-hl+1.8,-hw+2,len,wid,wid*(tier==='patrol'?.28:.18));g.fill();
 g.fillStyle='#0b0f17';for(const [x,y] of [[hl*.55,-hw],[hl*.55,hw],[-hl*.6,-hw],[-hl*.6,hw]])g.fillRect(x-len*.08,y-wid*.07,len*.16,wid*.14);   // 輪胎
 if(tier==='patrol'){
  g.fillStyle='#f8fafc';scRR(g,-hl,-hw,len,wid,wid*.28);g.fill();
  g.save();scRR(g,-hl,-hw,len,wid,wid*.28);g.clip();
  g.fillStyle='#172554';g.fillRect(hl*.48,-hw,hl*.54,wid);g.fillRect(-hl,-hw,hl*.38,wid);   // 車頭（引擎蓋）與車尾深藍
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(hl*.52,-hw*.58,hl*.34,wid*.06);g.fillRect(hl*.52,hw*.52,hl*.34,wid*.06); // 引擎蓋摺線
  g.fillStyle='#1d4ed8';g.fillRect(-hl*.62,-hw,len*.62,wid*.08);g.fillRect(-hl*.62,hw-wid*.08,len*.62,wid*.08); // 車側警用藍飾條
  g.restore();
  g.strokeStyle='rgba(15,23,42,.55)';g.lineWidth=.8;scRR(g,-hl,-hw,len,wid,wid*.28);g.stroke();
  g.fillStyle='#1e293b';g.beginPath();g.moveTo(hl*.2,-hw*.78);g.lineTo(hl*.48,-hw*.64);g.lineTo(hl*.48,hw*.64);g.lineTo(hl*.2,hw*.78);g.closePath();g.fill();   // 前擋風玻璃
  g.fillStyle='rgba(186,230,253,.28)';g.fillRect(hl*.26,-hw*.58,len*.05,wid*.32);          // 玻璃反光
  g.fillStyle='#1e293b';g.beginPath();g.moveTo(-hl*.42,-hw*.74);g.lineTo(-hl*.62,-hw*.62);g.lineTo(-hl*.62,hw*.62);g.lineTo(-hl*.42,hw*.74);g.closePath();g.fill(); // 後擋風玻璃
  g.fillStyle='#f1f5f9';scRR(g,-hl*.4,-hw*.72,len*.3,wid*.72,wid*.1);g.fill();             // 白色車頂
  g.fillStyle='#172554';g.font='700 '+Math.max(5.5,wid*.3).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  g.save();g.translate(-hl*.22,0);g.rotate(Math.PI/2);g.fillText('警察',0,0);g.restore();
  g.fillStyle='#64748b';g.fillRect(hl*.18,-hw-wid*.08,len*.05,wid*.1);g.fillRect(hl*.18,hw-wid*.02,len*.05,wid*.1);   // 後照鏡
  g.fillStyle='#fef3c7';g.fillRect(hl-1.3,-hw*.76,1.3,wid*.2);g.fillRect(hl-1.3,hw*.56,1.3,wid*.2);                   // 頭燈
  g.fillStyle='#dc2626';g.fillRect(-hl,-hw*.76,1.3,wid*.2);g.fillRect(-hl,hw*.56,1.3,wid*.2);                         // 尾燈
 }else if(tier==='swat'){
  g.fillStyle='#1e3a5f';scRR(g,-hl,-hw,len,wid,wid*.18);g.fill();
  g.strokeStyle='#60a5fa';g.lineWidth=1;g.stroke();
  g.fillStyle='#0f172a';g.fillRect(hl*.62,-hw*.8,len*.1,wid*.8);
  g.strokeStyle='rgba(148,163,184,.45)';g.lineWidth=.8;for(let x=-hl*.7;x<hl*.4;x+=len*.08){g.beginPath();g.moveTo(x,-hw*.55);g.lineTo(x,hw*.55);g.stroke()}  // 車頂行李架
  g.fillStyle='#bfdbfe';g.font='700 '+Math.max(6,wid*.3).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('霹靂小組',-hl*.22,0);
 }else{
  g.fillStyle='#202024';g.beginPath();const c=wid*.22;
  g.moveTo(-hl+c,-hw);g.lineTo(hl-c,-hw);g.lineTo(hl,-hw+c);g.lineTo(hl,hw-c);g.lineTo(hl-c,hw);g.lineTo(-hl+c,hw);g.lineTo(-hl,hw-c);g.lineTo(-hl,-hw+c);g.closePath();g.fill();   // 裝甲倒角車身
  g.strokeStyle='#4ade80';g.lineWidth=.9;g.stroke();
  g.fillStyle='#0a0a0c';g.fillRect(hl*.6,-hw*.75,len*.1,wid*.75);
  g.fillStyle='#3f3f46';g.beginPath();g.arc(-hl*.68,0,wid*.2,0,TAU);g.fill();        // 車頂艙蓋
  g.fillStyle='#a1a1aa';g.font='700 '+Math.max(5.5,wid*.26).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('維安特勤',-hl*.12,0)}
 // 紅藍警示燈條＋路面反光
 const lx=tier==='patrol'?hl*.12:hl*.48,lw=len*.05,on=(flash+id)%2;
 g.fillStyle=on?'#ef4444':'#1e3a8a';g.fillRect(lx-lw/2,-hw*.72,lw,hw*.7);
 g.fillStyle=on?'#1e3a8a':'#3b82f6';g.fillRect(lx-lw/2,hw*.02,lw,hw*.7);
 const gr=g.createRadialGradient(lx,0,0,lx,0,wid*1.1);
 gr.addColorStop(0,on?'rgba(239,68,68,.32)':'rgba(59,130,246,.32)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.beginPath();g.arc(lx,0,wid*1.1,0,TAU);g.fill();
 // 車側警示燈（前、後葉子板，紅藍交替）
 if(typeof tacSideLights==='function')tacSideLights(g,[hl*.72,-hl*.78],hw,wid,(T||0)*4+id*.37,'#3b82f6');
 // 開啟的駕駛門（約 55° 外開）
 if(door){
  const hx=hl*.2,hy=door*hw;
  g.save();g.translate(hx,hy);g.rotate(-door*.95);
  g.fillStyle=tier==='patrol'?'#f1f5f9':tier==='swat'?'#1e3a5f':'#202024';g.fillRect(-len*.24,door>0?0:-wid*.1,len*.24,wid*.1);
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.6;g.strokeRect(-len*.24,door>0?0:-wid*.1,len*.24,wid*.1);
  g.restore();
  if(tier!=='patrol'){g.fillStyle='#0b0f17';g.fillRect(-hl*.5,door>0?hw-wid*.05:-hw-wid*.0,len*.35,wid*.05)}}}  // 特勤車側滑門開啟
// 俯視警用機車（車頭朝 +x）：與 tacRtfCar 同風格，含陰影、前後輪、流線整流罩、透明風鏡、寬手把與後照鏡、藍白警用塗裝、雙側警用箱、後行李箱與前後紅藍爆閃燈
function tacRtfMoto(g,len,wid,flash,id,T){
 const hl=len/2,hw=wid/2,on=(flash+(id||0))%2;
 // 地面陰影
 g.fillStyle='rgba(0,0,0,.35)';scRR(g,-hl*.85+1.2,-hw*.68+1.5,len*.92,wid*.74,wid*.34);g.fill();
 // 前後輪胎（黑色橡膠＋輪框中線）
 const tw=Math.max(1.8,wid*.24);
 g.fillStyle='#0b0f17';
 scRR(g,hl*.36,-tw/2,len*.32,tw,tw*.42);g.fill();
 scRR(g,-hl*.92,-tw/2,len*.34,tw,tw*.42);g.fill();
 g.strokeStyle='rgba(148,163,184,.28)';g.lineWidth=.6;
 g.beginPath();g.moveTo(hl*.44,0);g.lineTo(hl*.64,0);g.moveTo(-hl*.84,0);g.lineTo(-hl*.64,0);g.stroke();
 // 雙側警用側箱（白底深藍飾條）
 const pw=len*.34,ph=wid*.28;
 for(const sy of [-1,1]){
  const py=sy>0?hw*.26:-hw*.26-ph;
  g.fillStyle='#f8fafc';scRR(g,-hl*.68,py,pw,ph,wid*.08);g.fill();
  g.fillStyle='#1d4ed8';g.fillRect(-hl*.62,sy>0?py+ph*.55:py+ph*.15,pw*.72,ph*.28);
  g.strokeStyle='rgba(15,23,42,.55)';g.lineWidth=.65;scRR(g,-hl*.68,py,pw,ph,wid*.08);g.stroke()}
 // 主車身與油箱（警用藍白塗裝）
 g.fillStyle='#f8fafc';scRR(g,-hl*.62,-hw*.38,len*.92,wid*.38*2,wid*.26);g.fill();
 g.fillStyle='#172554';scRR(g,hl*.02,-hw*.3,len*.28,wid*.3*2,wid*.16);g.fill();
 g.fillStyle='#cbd5e1';g.beginPath();g.arc(hl*.12,0,Math.max(1.1,wid*.09),0,TAU);g.fill();   // 油箱蓋
 // 黑色騎士座墊
 g.fillStyle='#1e293b';scRR(g,-hl*.48,-hw*.3,len*.44,wid*.3*2,wid*.16);g.fill();
 g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=.6;g.beginPath();g.moveTo(-hl*.42,0);g.lineTo(-hl*.08,0);g.stroke();
 // 車尾警用裝備箱（後箱＋反光條）
 g.fillStyle='#f1f5f9';scRR(g,-hl*.86,-hw*.34,len*.26,wid*.34*2,wid*.12);g.fill();
 g.fillStyle='#172554';g.fillRect(-hl*.82,-hw*.24,len*.16,wid*.24*2);
 g.strokeStyle='rgba(15,23,42,.5)';g.lineWidth=.65;scRR(g,-hl*.86,-hw*.34,len*.26,wid*.34*2,wid*.12);g.stroke();
 // 流線車頭整流罩（白色主體＋深藍中線＋前大燈）
 g.fillStyle='#f8fafc';
 g.beginPath();g.moveTo(hl*.24,-hw*.48);g.quadraticCurveTo(hl*.66,-hw*.42,hl*.82,0);
 g.quadraticCurveTo(hl*.66,hw*.42,hl*.24,hw*.48);g.closePath();g.fill();
 g.strokeStyle='rgba(15,23,42,.55)';g.lineWidth=.7;g.stroke();
 g.fillStyle='#172554';g.beginPath();g.moveTo(hl*.34,-hw*.22);g.lineTo(hl*.74,0);g.lineTo(hl*.34,hw*.22);g.closePath();g.fill();
 g.fillStyle='#fef3c7';g.beginPath();g.ellipse(hl*.78,0,Math.max(1.1,len*.055),Math.max(1.2,wid*.13),0,0,TAU);g.fill();   // 前大燈
 // 透明風鏡
 g.fillStyle='rgba(147,197,253,.42)';
 g.beginPath();g.moveTo(hl*.3,-hw*.36);g.quadraticCurveTo(hl*.58,-hw*.3,hl*.64,0);
 g.quadraticCurveTo(hl*.58,hw*.3,hl*.3,hw*.36);g.closePath();g.fill();
 g.strokeStyle='rgba(224,242,254,.65)';g.lineWidth=.6;g.stroke();
 // 寬手把、橡膠握把與雙側後照鏡
 g.strokeStyle='#94a3b8';g.lineWidth=Math.max(1.1,wid*.09);g.lineCap='round';
 g.beginPath();g.moveTo(hl*.3,-hw*.84);g.lineTo(hl*.36,-hw*.28);g.lineTo(hl*.36,hw*.28);g.lineTo(hl*.3,hw*.84);g.stroke();
 g.strokeStyle='#0f172a';g.lineWidth=Math.max(1.4,wid*.12);
 g.beginPath();g.moveTo(hl*.3,-hw*.86);g.lineTo(hl*.32,-hw*.62);g.moveTo(hl*.3,hw*.86);g.lineTo(hl*.32,hw*.62);g.stroke();
 g.lineCap='butt';
 g.fillStyle='#475569';
 g.beginPath();g.ellipse(hl*.44,-hw*.72,Math.max(1,len*.05),Math.max(1.2,wid*.1),0,0,TAU);
 g.ellipse(hl*.44,hw*.72,Math.max(1,len*.05),Math.max(1.2,wid*.1),0,0,TAU);g.fill();
 // 前整流罩雙側紅藍警示燈＋尾桿爆閃燈＋路面反光暈
 const r0=Math.max(1.2,wid*.11);
 g.fillStyle=on?'#ef4444':'#1e3a8a';g.beginPath();g.arc(hl*.56,-hw*.36,r0,0,TAU);g.fill();
 g.fillStyle=on?'#1e3a8a':'#3b82f6';g.beginPath();g.arc(hl*.56,hw*.36,r0,0,TAU);g.fill();
 g.fillStyle=on?'#3b82f6':'#ef4444';g.beginPath();g.arc(-hl*.88,0,r0*1.15,0,TAU);g.fill();
 const gr=g.createRadialGradient(-hl*.88,0,0,-hl*.88,0,wid*1.25);
 gr.addColorStop(0,on?'rgba(59,130,246,.34)':'rgba(239,68,68,.34)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.beginPath();g.arc(-hl*.88,0,wid*1.25,0,TAU);g.fill();
 const gf=g.createRadialGradient(hl*.56,0,0,hl*.56,0,wid*1.05);
 gf.addColorStop(0,on?'rgba(239,68,68,.28)':'rgba(59,130,246,.28)');gf.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gf;g.beginPath();g.arc(hl*.56,0,wid*1.05,0,TAU);g.fill()}
// RTF 現場可行走民眾（Run 跑離／Hide 躲藏／Fight 反擊）俯視繪製
function tacRtfDrawCivs(g,G,B,R,vf,ur,T){
 const toPx=(gx,gy)=>[G.bx+gx*G.t,G.by+gy*G.t];
 for(const cv of R.civs){
  if(cv.f!==vf||cv.state==='escaped'||cv.state==='down')continue;
  const [cx,cy]=cv.vgx!==undefined?toPx(cv.vgx,cv.vgy):G.ctr(cv.c);
  const hiding=cv.state==='hiding',fighting=cv.state==='fighting';
  const gait=hiding?0:Math.sin(cv.walk||0)*(cv.mv||0);
  g.save();
  if(fighting){
   // 反擊民眾：橘紅光環提示
   g.strokeStyle='rgba(251,146,60,'+(.55+.35*Math.sin(T*9)).toFixed(2)+')';g.lineWidth=1.8;
   g.beginPath();g.arc(cx,cy,ur*1.75,0,TAU);g.stroke()}
  if(typeof tacVicDraw==='function'){
   tacVicDraw(g,cx,cy,ur*(hiding?.85:.95),cv.ang||0,{pose:hiding?'sit':'stand',walk:gait,seed:cv.seed||cv.id,T})}
  else{
   g.fillStyle=fighting?'#fb923c':hiding?'#94a3b8':'#86efac';
   g.beginPath();g.arc(cx,cy,ur*.9,0,TAU);g.fill()}
  const tag=fighting?'✊反擊':hiding?'🫣躲藏':'🏃逃離';
  const col=fighting?'#fdba74':hiding?'#cbd5e1':'#86efac';
  g.font='600 8px '+FONT;g.textAlign='center';g.textBaseline='bottom';
  g.fillStyle='rgba(15,23,42,.72)';const tw=g.measureText(tag).width+6;
  g.fillRect(cx-tw/2,cy-ur*1.5-10,tw,10);
  g.fillStyle=col;g.fillText(tag,cx,cy-ur*1.5-1);
  g.restore()}}
