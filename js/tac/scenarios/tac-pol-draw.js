// 戰術指揮：警察／軍方人員與車輛俯視圖（員警、霹靂小組、NPASOG、陸戰隊特勤隊；巡邏車、警用速克達、霹靂廂型車、維安裝甲車、軍用悍馬車）
// 人物與消防／民眾共用 tac-draw-crew.js 的基準尺寸與部件；車頭／人物面向 +x
'use strict';
// 四層警力外觀：員警（藏青制服＋黑色防彈背心＋警帽）、霹靂小組（深藍戰術服＋板甲背心＋頭盔）、
// NPASOG（全黑裝備＋夜視鏡）、陸戰隊特勤隊（數位迷彩＋遊騎兵綠板甲＋迷彩盔＋夜視鏡）
const TAC_POL_LOOK={
 patrol:{body:'#1e3a8a',glove:'#d6b49a',tag:'#2563eb',nm:'警'},
 swat:{body:'#1c2742',glove:'#111827',tag:'#1e40af',nm:'霹靂'},
 npasog:{body:'#17181c',glove:'#0b0b0d',tag:'#4338ca',nm:'NPASOG'},
 marine:{body:'#4a5a36',glove:'#3f3a2c',tag:'#4d7c0f',nm:'陸戰特勤'}};
const TAC_MARINE_CAMO=['#5b6b3c','#3d4a2a','#7a6f4a','#2a2f22','#4f5d33'];

// 俯視單一警員（已平移、旋轉到該員位置與朝向；+x 為面向）
// o：step 步伐、kneel 蹲姿、gun shield|rifle|baton|pistol、hands 雙手前伸、light 槍燈、laser 雷射、rec 後座力、bv 互毆時霹靂改穿巡邏裝
function tacRtfOfficer(g,tier,ur,o){
 if(o.bv)tier='patrol';
 if(!TAC_POL_LOOK[tier])tier='patrol';
 const L=TAC_POL_LOOK[tier],r=ur,k=o.kneel||0,bs=1-k*.12,rc=(o.rec||0)*r*.4,mil=tier==='marine';
 tacPShadow(g,r);
 // 腳：蹲姿單膝前伸；行走時左右腳交替
 const boot=mil?'#5c4a32':'#0b1020';
 g.fillStyle=boot;
 if(k>.5){g.beginPath();g.ellipse(r*.78,r*.42,r*.46,r*.24,0,0,TAU);g.fill();g.beginPath();g.ellipse(-r*.72,-r*.3,r*.36,r*.22,0,0,TAU);g.fill()}
 else tacPFeet(g,r,o.step||0,boot);
 // 槍燈／手電筒光錐
 if(o.light){
  const gr=g.createRadialGradient(r,0,r*.3,r,0,r*7.5);
  gr.addColorStop(0,'rgba(254,249,195,.3)');gr.addColorStop(1,'rgba(254,249,195,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(r*1.4,0);g.arc(r*1.4,0,r*7.5,-.3,.3);g.closePath();g.fill()}
 // 軀幹（制服／戰術服／數位迷彩）
 tacPTorso(g,r,L.body,'rgba(0,0,0,.4)',bs);
 if(mil)tacPClip(g,r,()=>tacPCamo(g,-r,-r*1.2,r*2,r*2.4,TAC_MARINE_CAMO,Math.max(.8,r*.26)),bs);
 // 背心
 if(tier==='patrol'){
  g.fillStyle='#1f2430';scRR(g,-r*.6,-r*.94*bs,r*1.12,r*1.88*bs,r*.32);g.fill();g.strokeStyle='rgba(148,163,184,.4)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.fillStyle='#e5e7eb';g.fillRect(-r*.52,-r*.72*bs,r*.2,r*1.44*bs);   // 背後「警察 POLICE」反光識別條
  g.fillStyle='#facc15';g.beginPath();g.arc(r*.3,-r*.36,r*.13,0,TAU);g.fill();   // 胸前警徽
  g.fillStyle='#0b0f17';g.fillRect(-r*.12,-r*1.02*bs,r*.3,r*.22)}               // 肩上無線電
 else{
  const pc=tier==='swat'?'#111a2e':tier==='npasog'?'#3a3b40':'#4b5536',pouch=tier==='swat'?'#1f2a44':tier==='npasog'?'#26272b':'#7a6a48';
  g.fillStyle=pc;scRR(g,-r*.64,-r*1.0*bs,r*1.24,r*2.0*bs,r*.26);g.fill();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=Math.max(.5,r*.09);g.stroke();
  g.fillStyle=pouch;for(let j=-1;j<=1;j++)scRR(g,r*.2,j*r*.5-r*.17,r*.32,r*.34,r*.06),g.fill();   // 胸前彈匣袋
  g.fillStyle=tier==='swat'?'#e5e7eb':tier==='npasog'?'#6b7280':'#3d4a2a';g.fillRect(-r*.5,-r*.5*bs,r*.36,r*1.0*bs);   // 背後識別片／水袋
  if(tier==='npasog'){g.fillStyle='#9ca3af';g.fillRect(-r*.44,-r*.2,r*.22,r*.4)}                                          // 紅外線識別章
  if(mil){g.fillStyle='#1f2a14';g.fillRect(-r*.46,-r*.86*bs,r*.18,r*.18);g.fillStyle='#e5e7eb';g.fillRect(-r*.44,-r*.84*bs,r*.06,r*.14);
   // 化防裝備：後腰防毒面具袋（含備用濾罐）、左後腰化學偵檢紙／解毒針袋（沙色、紅條）
   g.fillStyle='#3b4a24';scRR(g,-r*.92,r*.18*bs,r*.46,r*.66*bs,r*.14);g.fill();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=Math.max(.5,r*.07);g.stroke();
   g.fillStyle='#1b1f17';g.beginPath();g.arc(-r*.69,r*.51*bs,r*.16,0,TAU);g.fill();g.fillStyle='#4b5a2e';g.beginPath();g.arc(-r*.69,r*.51*bs,r*.08,0,TAU);g.fill();
   g.fillStyle='#d6c38a';scRR(g,-r*.9,-r*.72*bs,r*.4,r*.4*bs,r*.08);g.fill();g.fillStyle='#b91c1c';g.fillRect(-r*.86,-r*.56*bs,r*.32,r*.08)}}
 // 手臂與裝備
 const arm=(x0,y0,x1,y1)=>tacPArm(g,r,x0,y0,x1,y1,mil?'#4f5d33':L.body,L.glove,.38);
 if(o.gun==='shield'){
  arm(r*.1,-r*.7,r*.85,-r*.35);arm(r*.1,r*.7,r*.7,r*.5);
  g.strokeStyle='#0f172a';g.lineWidth=r*.55;g.beginPath();g.arc(-r*.2,0,r*1.55,-.78,.78);g.stroke();
  g.strokeStyle='#64748b';g.lineWidth=r*.18;g.beginPath();g.arc(-r*.2,0,r*1.78,-.74,.74);g.stroke();
  g.fillStyle='#93c5fd';g.fillRect(r*1.2,-r*.26,r*.2,r*.52)}                           // 防彈盾牌觀察窗
 else if(o.gun==='rifle'){
  arm(r*.05,-r*.6,r*1.25-rc,r*.08);arm(r*.1,r*.6,r*.5-rc,r*.32);
  const ln=tier==='npasog'?2.3:mil?2.2:1.95;
  g.lineCap='round';g.strokeStyle=mil?'#2a2a26':'#0b0f17';g.lineWidth=r*.3;g.beginPath();g.moveTo(r*.05-rc,r*.3);g.lineTo(r*ln-rc,r*.12);g.stroke();g.lineCap='butt';
  if(mil){g.fillStyle='#8a7550';g.fillRect(r*.2-rc,r*.16,r*.5,r*.24)}                 // 沙色護木
  g.fillStyle='#475569';g.fillRect(r*.7-rc,r*.03,r*.4,r*.2);                          // 光學瞄具
  if(tier==='npasog'){g.fillStyle='#111';g.fillRect(r*ln-rc,r*.04,r*.36,r*.16)}         // 滅音器
  if(o.laser){g.strokeStyle='rgba(74,222,128,.55)';g.lineWidth=.9;g.beginPath();g.moveTo(r*2.2-rc,r*.12);g.lineTo(r*8,r*.12);g.stroke()}}
 else if(o.gun==='baton'){
  arm(r*.1,-r*.62,r*.7,-r*.75);arm(r*.1,r*.62,r*.85-rc,r*.3);
  g.strokeStyle='#111827';g.lineWidth=r*.2;g.beginPath();g.moveTo(r*.85-rc,r*.3);g.lineTo(r*2.05-rc,r*.05);g.stroke();
  g.fillStyle='#facc15';g.fillRect(-r*.35,-r*.95,r*.35,r*.2)}                          // 腰間電擊槍
 else if(o.gun==='pistol'){
  arm(r*.1,-r*.62,r*1.0-rc,-r*.05);arm(r*.1,r*.62,r*1.0-rc,r*.05);
  g.fillStyle='#0b0f17';g.fillRect(r*1.0-rc,-r*.1,r*.5,r*.2)}
 else if(o.hands&&o.cpr){const k=Math.abs(Math.sin(o.cpr*9))*.18;arm(0,-r*.62,r*(1.2-k),-r*.08);arm(0,r*.62,r*(1.2-k),r*.08)}   // 胸外按壓
 else if(o.hands){arm(0,-r*.62,r*.95,-r*.4);arm(0,r*.62,r*.95,r*.4)}
 else{const sw=(o.step||0)*r*.45;arm(0,-r*.66,sw,-r*.95);arm(0,r*.66,-sw,r*.95)}
 // 開火槍口焰（後座力期間）
 if(o.flash&&(o.gun==='rifle'||o.gun==='pistol')){const mx=o.gun==='rifle'?r*(tier==='npasog'?2.66:mil?2.2:1.95)-rc:r*1.5-rc,my=o.gun==='rifle'?r*.12:0;
  g.fillStyle='rgba(253,224,71,.9)';g.beginPath();for(let k=0;k<8;k++){const an=k*Math.PI/4,rr=k%2?r*.18:r*.5;g.lineTo(mx+r*.25+Math.cos(an)*rr,my+Math.sin(an)*rr)}g.closePath();g.fill();
  g.fillStyle='#fff7ed';g.beginPath();g.arc(mx+r*.22,my,r*.14,0,TAU);g.fill()}
 // 隊長回報：肩上無線電訊號
 if(o.radio&&Math.floor(o.radio*2.5)%3!==2){g.strokeStyle='rgba(125,211,252,.75)';g.lineWidth=Math.max(.5,r*.08);
  for(const k of [1,1.6]){g.beginPath();g.arc(-r*.05,-r*.95,r*.3*k,-2.4,-.7);g.stroke()}}
 // 頭部：警帽／戰術盔／夜視鏡
 if(tier==='patrol'){
  g.fillStyle='#172554';g.beginPath();g.arc(r*.04,0,r*.5,0,TAU);g.fill();
  g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.fillStyle='#0b1226';g.beginPath();g.ellipse(r*.46,0,r*.18,r*.38,0,0,TAU);g.fill();  // 帽簷
  g.fillStyle='#facc15';g.beginPath();g.arc(r*.28,0,r*.11,0,TAU);g.fill()}            // 帽徽
 else{
  const hc=tier==='swat'?'#1f2c4d':tier==='npasog'?'#1c1c20':'#5a6440';
  g.fillStyle=hc;g.beginPath();g.arc(r*.04,0,r*.56,0,TAU);g.fill();
  if(mil)tacPClip2(g,r*.04,0,r*.56,()=>tacPCamo(g,-r*.6,-r*.6,r*1.3,r*1.2,TAC_MARINE_CAMO,Math.max(.7,r*.22)));
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=.8;g.beginPath();g.arc(r*.04,0,r*.56,0,TAU);g.stroke();
  g.fillStyle='#0b0f17';g.beginPath();g.arc(0,-r*.58,r*.18,0,TAU);g.arc(0,r*.58,r*.18,0,TAU);g.fill();   // 耳罩通訊
  if(tier==='npasog'){g.fillStyle='#0b0b0d';scRR(g,r*.34,-r*.3,r*.2,r*.6,r*.06);g.fill();                    // 雙眼夜視鏡：橋接座＋左右兩支鏡筒
   for(const y of [-.19,.19]){g.fillStyle='#151518';g.fillRect(r*.5,y*r-r*.12,r*.3,r*.24);g.fillStyle='#22c55e';g.fillRect(r*.78,y*r-r*.08,r*.07,r*.16)}}
  else if(mil){
   if(o.cbrn){g.fillStyle='#16181a';g.beginPath();g.ellipse(r*.58,0,r*.2,r*.4,0,0,TAU);g.fill();                // 防毒面具（面罩＋雙側濾罐）
    for(const y of [-1,1]){g.fillStyle='#2b2f2a';g.beginPath();g.arc(r*.6,y*r*.46,r*.17,0,TAU);g.fill();g.fillStyle='#55604a';g.beginPath();g.arc(r*.6,y*r*.46,r*.08,0,TAU);g.fill()}}
   g.fillStyle='#1f2a14';g.fillRect(r*.36,-r*.14,r*.3,r*.28);g.fillStyle='#22c55e';g.fillRect(r*.62,-r*.08,r*.08,r*.16)}   // 單筒夜視鏡
  else{g.fillStyle='#0f172a';g.fillRect(r*.38,-r*.34,r*.22,r*.68)}}}                                         // 護目鏡
// 圓形 clip（頭盔迷彩）
function tacPClip2(g,x,y,rad,fn){g.save();g.beginPath();g.arc(x,y,rad,0,TAU);g.clip();fn();g.restore()}

// 警用／軍用車輛警示燈條（紅藍交替＋路面反光）
function tacPolLightBar(g,lx,hw,wid,lw,on){
 g.fillStyle='#111827';g.fillRect(lx-lw/2-.4,-hw*.76,lw+.8,hw*1.52);
 g.fillStyle=on?'#ef4444':'#3f1212';g.fillRect(lx-lw/2,-hw*.72,lw,hw*.68);
 g.fillStyle=on?'#1e3a8a':'#3b82f6';g.fillRect(lx-lw/2,hw*.04,lw,hw*.68);
 const gr=g.createRadialGradient(lx,0,0,lx,0,wid*1.1);
 gr.addColorStop(0,on?'rgba(239,68,68,.3)':'rgba(59,130,246,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.beginPath();g.arc(lx,0,wid*1.1,0,TAU);g.fill()}
function tacPolWheels(g,hl,hw,len,wid,xs,tw,tl){
 g.fillStyle='#0b0f17';for(const x of xs)for(const sy of [-1,1])g.fillRect(x-len*(tl||.08),sy<0?-hw-wid*(tw||.07):hw-wid*.0,len*(tl||.08)*2,wid*(tw||.07))}

// 俯視警用車輛（車頭朝 +x）：patrol 巡邏車、swat 霹靂小組廂型車、npasog 維安特勤裝甲車、marine 陸戰隊悍馬車
// door：0 關門，±1 開啟該側車門（作為掩體）
function tacRtfCar(g,tier,len,wid,flash,door,id,T){
 const hl=len/2,hw=wid/2,on=(flash+(id||0))%2;
 g.fillStyle='rgba(0,0,0,.36)';scRR(g,-hl+1.8,-hw+2,len,wid,wid*(tier==='patrol'?.28:.14));g.fill();
 if(tier==='patrol'){
  tacPolWheels(g,hl,hw,len,wid,[hl*.55,-hl*.6]);
  g.fillStyle='#f8fafc';scRR(g,-hl,-hw,len,wid,wid*.28);g.fill();
  g.save();scRR(g,-hl,-hw,len,wid,wid*.28);g.clip();
  g.fillStyle='#172554';g.fillRect(hl*.48,-hw,hl*.54,wid);g.fillRect(-hl,-hw,hl*.38,wid);   // 車頭（引擎蓋）與車尾深藍
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(hl*.52,-hw*.58,hl*.34,wid*.06);g.fillRect(hl*.52,hw*.52,hl*.34,wid*.06);
  g.fillStyle='#1d4ed8';g.fillRect(-hl*.62,-hw,len*.62,wid*.08);g.fillRect(-hl*.62,hw-wid*.08,len*.62,wid*.08);   // 車側警用藍飾條
  g.restore();
  g.strokeStyle='rgba(15,23,42,.55)';g.lineWidth=.8;scRR(g,-hl,-hw,len,wid,wid*.28);g.stroke();
  g.fillStyle='#1e293b';g.beginPath();g.moveTo(hl*.2,-hw*.78);g.lineTo(hl*.48,-hw*.64);g.lineTo(hl*.48,hw*.64);g.lineTo(hl*.2,hw*.78);g.closePath();g.fill();
  g.fillStyle='rgba(186,230,253,.28)';g.fillRect(hl*.26,-hw*.58,len*.05,wid*.32);
  g.fillStyle='#1e293b';g.beginPath();g.moveTo(-hl*.42,-hw*.74);g.lineTo(-hl*.62,-hw*.62);g.lineTo(-hl*.62,hw*.62);g.lineTo(-hl*.42,hw*.74);g.closePath();g.fill();
  g.fillStyle='#f1f5f9';scRR(g,-hl*.4,-hw*.72,len*.3,wid*.72,wid*.1);g.fill();
  g.fillStyle='#172554';g.font='700 '+Math.max(5.5,wid*.3).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  g.save();g.translate(-hl*.22,0);g.rotate(Math.PI/2);g.fillText('警察',0,0);g.restore();
  g.fillStyle='#64748b';g.fillRect(hl*.18,-hw-wid*.08,len*.05,wid*.1);g.fillRect(hl*.18,hw-wid*.02,len*.05,wid*.1);
  g.fillStyle='#fef3c7';g.fillRect(hl-1.3,-hw*.76,1.3,wid*.2);g.fillRect(hl-1.3,hw*.56,1.3,wid*.2);
  g.fillStyle='#dc2626';g.fillRect(-hl,-hw*.76,1.3,wid*.2);g.fillRect(-hl,hw*.56,1.3,wid*.2);
  tacPolLightBar(g,hl*.12,hw,wid,len*.05,on);
  if(typeof tacSideLights==='function')tacSideLights(g,[hl*.72,-hl*.78],hw,wid,(T||0)*4+(id||0)*.37,'#3b82f6')}
 else if(tier==='swat')tacPolVan(g,hl,hw,len,wid,on,T,id);
 else if(tier==='marine')tacHumvee(g,hl,hw,len,wid,T,id);
 else tacPolArmored(g,hl,hw,len,wid,on,T,id);
 // 開啟的車門（約 55° 外開；廂型車為側滑門）
 if(door){
  if(tier==='swat'){g.fillStyle='#0b0f17';g.fillRect(-hl*.1,door>0?hw-wid*.06:-hw,len*.3,wid*.06);
   g.fillStyle='#1e2a44';g.fillRect(-hl*.62,door>0?hw:-hw-wid*.06,len*.3,wid*.06)}
  else{
   const hx=tier==='marine'?hl*.1:hl*.2,hy=door*hw;
   g.save();g.translate(hx,hy);g.rotate(-door*.95);
   g.fillStyle=tier==='patrol'?'#f1f5f9':tier==='marine'?'#4b5a2e':'#26262b';g.fillRect(-len*.22,door>0?0:-wid*.1,len*.22,wid*.1);
   g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.6;g.strokeRect(-len*.22,door>0?0:-wid*.1,len*.22,wid*.1);
   g.restore()}}}

// 霹靂小組戰術廂型車：深藍廂體、平頭車頭、前擋風玻璃、車頂行李架＋攻堅梯、天窗、紅藍燈條與後雙開門
function tacPolVan(g,hl,hw,len,wid,on,T,id){
 tacPolWheels(g,hl,hw,len,wid,[hl*.68,-hl*.62]);
 g.fillStyle='#1e2a44';scRR(g,-hl,-hw,len,wid,wid*.12);g.fill();
 g.strokeStyle='rgba(148,163,184,.45)';g.lineWidth=.9;g.stroke();
 g.fillStyle='#24345a';g.fillRect(hl*.8,-hw*.9,hl*.18,wid*.9);                       // 短車頭
 g.fillStyle='#0f172a';g.beginPath();g.moveTo(hl*.62,-hw*.86);g.lineTo(hl*.8,-hw*.78);g.lineTo(hl*.8,hw*.78);g.lineTo(hl*.62,hw*.86);g.closePath();g.fill();   // 前擋風玻璃
 g.fillStyle='rgba(186,230,253,.25)';g.fillRect(hl*.66,-hw*.6,len*.03,wid*.3);
 g.fillStyle='#26365e';g.fillRect(-hl*.96,-hw*.86,hl*1.56,wid*.86);                  // 車頂板
 g.strokeStyle='rgba(15,23,42,.6)';g.lineWidth=.6;for(let x=-hl*.9;x<hl*.56;x+=len*.07){g.beginPath();g.moveTo(x,-hw*.86);g.lineTo(x,hw*.86);g.stroke()}   // 車頂加強筋
 g.strokeStyle='#94a3b8';g.lineWidth=Math.max(.8,wid*.04);                          // 行李架縱桿
 g.beginPath();g.moveTo(-hl*.9,-hw*.7);g.lineTo(hl*.44,-hw*.7);g.moveTo(-hl*.9,hw*.7);g.lineTo(hl*.44,hw*.7);g.stroke();
 g.strokeStyle='#cbd5e1';g.lineWidth=Math.max(.6,wid*.03);                          // 攻堅梯
 g.beginPath();g.moveTo(-hl*.84,-hw*.52);g.lineTo(hl*.1,-hw*.52);g.moveTo(-hl*.84,-hw*.28);g.lineTo(hl*.1,-hw*.28);
 for(let x=-hl*.8;x<hl*.1;x+=len*.045){g.moveTo(x,-hw*.52);g.lineTo(x,-hw*.28)}g.stroke();
 g.fillStyle='#111827';g.fillRect(-hl*.3,hw*.12,len*.14,wid*.3);g.strokeStyle='#475569';g.strokeRect(-hl*.3,hw*.12,len*.14,wid*.3);   // 天窗
 g.fillStyle='#bfdbfe';g.font='700 '+Math.max(5.5,wid*.24).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('霹靂',-hl*.5,hw*.34);
 g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.7;g.beginPath();g.moveTo(-hl,0);g.lineTo(-hl*.94,0);g.stroke();   // 後雙開門縫
 g.fillStyle='#fef3c7';g.fillRect(hl-1.2,-hw*.8,1.2,wid*.16);g.fillRect(hl-1.2,hw*.64,1.2,wid*.16);
 g.fillStyle='#dc2626';g.fillRect(-hl,-hw*.82,1.2,wid*.14);g.fillRect(-hl,hw*.68,1.2,wid*.14);
 g.fillStyle='#475569';g.fillRect(hl*.62,-hw-wid*.08,len*.04,wid*.1);g.fillRect(hl*.62,hw-wid*.02,len*.04,wid*.1);
 tacPolLightBar(g,hl*.54,hw,wid,len*.04,on);
 if(typeof tacSideLights==='function')tacSideLights(g,[hl*.8,-hl*.86],hw,wid,(T||0)*4+(id||0)*.37,'#3b82f6')}

// 維安特勤裝甲車：倒角裝甲車身、螺栓裝甲板、前推撞板、小型防彈窗、車頂旋轉射口與艙蓋、前角紅藍爆閃
function tacPolArmored(g,hl,hw,len,wid,on,T,id){
 tacPolWheels(g,hl,hw,len,wid,[hl*.56,-hl*.56],.1,.11);
 g.fillStyle='#3f3f46';g.fillRect(hl*.96,-hw*.86,len*.05,wid*.86);                 // 前推撞板
 g.fillStyle='#202024';g.beginPath();const c=wid*.22;
 g.moveTo(-hl+c,-hw);g.lineTo(hl-c,-hw);g.lineTo(hl,-hw+c);g.lineTo(hl,hw-c);g.lineTo(hl-c,hw);g.lineTo(-hl+c,hw);g.lineTo(-hl,hw-c);g.lineTo(-hl,-hw+c);g.closePath();g.fill();
 g.strokeStyle='#52525b';g.lineWidth=.9;g.stroke();
 g.fillStyle='#2a2a30';g.fillRect(hl*.36,-hw*.82,hl*.5,wid*.82);                    // 引擎蓋裝甲板
 g.fillStyle='#27272d';g.fillRect(-hl*.9,-hw*.82,hl*1.12,wid*.82);                  // 車頂裝甲板
 g.fillStyle='#71717a';for(const [x,y] of [[-.86,-.74],[-.86,.74],[.18,-.74],[.18,.74],[.4,-.74],[.4,.74],[.82,-.74],[.82,.74]]){g.beginPath();g.arc(hl*x,hw*y,Math.max(.6,wid*.025),0,TAU);g.fill()}   // 螺栓
 g.fillStyle='#0b0b0d';g.fillRect(hl*.24,-hw*.72,len*.05,wid*.26);g.fillRect(hl*.24,hw*.18,len*.05,wid*.26);   // 小型防彈前窗
 g.fillStyle='rgba(147,197,253,.25)';g.fillRect(hl*.25,-hw*.66,len*.02,wid*.1);
 g.fillStyle='#3f3f46';g.beginPath();g.arc(-hl*.32,0,wid*.26,0,TAU);g.fill();g.strokeStyle='#71717a';g.lineWidth=.8;g.stroke();   // 車頂旋轉射口
 g.fillStyle='#18181b';g.beginPath();g.arc(-hl*.32,0,wid*.17,0,TAU);g.fill();
 g.strokeStyle='#0b0b0d';g.lineWidth=Math.max(1,wid*.06);g.beginPath();g.moveTo(-hl*.32,0);g.lineTo(-hl*.32+wid*.42,0);g.stroke();
 g.fillStyle='#3f3f46';g.fillRect(-hl*.82,-hw*.3,len*.1,wid*.3);                    // 後艙蓋
 const fl=(x,y,col)=>{g.fillStyle=col;g.fillRect(x,y,len*.035,wid*.1)};
 fl(hl*.9,-hw*.92,on?'#ef4444':'#3f1212');fl(hl*.9,hw*.92-wid*.1,on?'#1e3a8a':'#3b82f6');
 const gr=g.createRadialGradient(hl,0,0,hl,0,wid*1.1);gr.addColorStop(0,on?'rgba(239,68,68,.26)':'rgba(59,130,246,.26)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.beginPath();g.arc(hl,0,wid*1.1,0,TAU);g.fill()}

// 陸戰隊特勤隊軍用悍馬車：寬低車身、國軍綠迷彩、平引擎蓋＋水箱護罩格柵、雙片擋風玻璃、車頂機槍塔（護盾＋槍管）、後貨斗
function tacHumvee(g,hl,hw,len,wid,T,id){
 tacPolWheels(g,hl,hw,len,wid,[hl*.6,-hl*.6],.09,.1);
 const body='#4b5a2e';
 g.fillStyle=body;scRR(g,-hl,-hw,len,wid,wid*.08);g.fill();
 g.save();scRR(g,-hl,-hw,len,wid,wid*.08);g.clip();
 g.fillStyle='#2f3a1d';for(const [x,y,rx,ry] of [[.6,-.5,.22,.3],[-.1,.55,.3,.26],[-.7,-.4,.24,.3],[.2,-.1,.12,.2]]){g.beginPath();g.ellipse(hl*x,hw*y,hl*rx,hw*ry,.4,0,TAU);g.fill()}
 g.fillStyle='#6b5a3a';for(const [x,y,rx,ry] of [[.32,.5,.14,.22],[-.45,.2,.16,.2],[.8,.3,.1,.18]]){g.beginPath();g.ellipse(hl*x,hw*y,hl*rx,hw*ry,-.3,0,TAU);g.fill()}
 g.restore();
 g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=.9;scRR(g,-hl,-hw,len,wid,wid*.08);g.stroke();
 g.fillStyle='#1c2410';for(let k=-3;k<=3;k++)g.fillRect(hl*.94,k*hw*.2-hw*.05,hl*.05,hw*.1);   // 水箱護罩格柵
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.6;g.beginPath();g.moveTo(hl*.9,-hw*.46);g.lineTo(hl*.36,-hw*.46);g.moveTo(hl*.9,hw*.46);g.lineTo(hl*.36,hw*.46);g.stroke();   // 引擎蓋稜線
 g.fillStyle='#16200c';g.fillRect(hl*.24,-hw*.86,len*.05,wid*.4);g.fillRect(hl*.24,hw*.06,len*.05,wid*.4);   // 雙片擋風玻璃
 g.fillStyle='rgba(186,230,253,.22)';g.fillRect(hl*.26,-hw*.7,len*.015,wid*.2);
 g.fillStyle='#3f4a26';g.fillRect(-hl*.45,-hw*.86,hl*.68,wid*.86);                  // 車頂
 g.fillStyle='#2a3318';g.beginPath();g.arc(-hl*.1,0,wid*.3,0,TAU);g.fill();g.strokeStyle='#1a1f10';g.lineWidth=1;g.stroke();   // 機槍塔環
 g.strokeStyle='#59663a';g.lineWidth=Math.max(1.2,wid*.08);g.beginPath();g.arc(-hl*.1,0,wid*.34,-.9,.9);g.stroke();            // 槍塔護盾
 g.strokeStyle='#111';g.lineWidth=Math.max(1,wid*.06);g.beginPath();g.moveTo(-hl*.1,0);g.lineTo(-hl*.1+wid*.62,0);g.stroke();      // 機槍槍管
 g.fillStyle='#4b3f2a';g.fillRect(-hl*.96,-hw*.8,hl*.48,wid*.8);                    // 後貨斗
 g.fillStyle='#6b5a3a';g.fillRect(-hl*.9,-hw*.6,hl*.18,wid*.26);g.fillRect(-hl*.66,hw*.1,hl*.16,wid*.3);   // 裝備箱
 g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.5;for(let x=-hl*.92;x<-hl*.5;x+=len*.04){g.beginPath();g.moveTo(x,-hw*.8);g.lineTo(x,hw*.8);g.stroke()}   // 貨網
 g.fillStyle='#1a1f10';g.fillRect(hl*.18,-hw-wid*.07,len*.04,wid*.08);g.fillRect(hl*.18,hw-wid*.01,len*.04,wid*.08);   // 後照鏡
 g.fillStyle='#fef3c7';g.fillRect(hl-1,-hw*.8,1,wid*.12);g.fillRect(hl-1,hw*.68,1,wid*.12);
 g.fillStyle='#b91c1c';g.fillRect(-hl,-hw*.8,1,wid*.1);g.fillRect(-hl,hw*.7,1,wid*.1)}

// 俯視警用速克達（臺灣常見 125cc 白色警用機車，車頭朝 +x）：小輪徑前後輪、前擋板與把手頭燈、平坦腳踏板、
// 長座墊、車身側殼藍色警用飾條、後置警用置物箱與紅藍警示燈桿；所有部件以半寬 hw 為基準置中
function tacRtfMoto(g,len,wid,flash,id,T){
 const hl=len/2,hw=wid/2,on=(flash+(id||0))%2;
 const RR=(x0,x1,yh,r,col)=>{g.fillStyle=col;scRR(g,x0,-yh,x1-x0,yh*2,Math.min(r,yh));g.fill()};
 g.fillStyle='rgba(0,0,0,.35)';scRR(g,-hl*.95+1.2,-hw*.5+1.4,len*.92,hw,hw*.45);g.fill();
 // 小輪徑前後輪
 const ty=Math.max(.8,hw*.15);
 RR(hl*.62,hl*.96,ty,ty,'#0b0f17');RR(-hl*.94,-hl*.6,ty*1.1,ty,'#0b0f17');
 // 車身側殼（白）＋藍色警用飾條
 RR(-hl*.7,hl*.05,hw*.4,hw*.3,'#f8fafc');
 g.strokeStyle='rgba(15,23,42,.45)';g.lineWidth=.55;scRR(g,-hl*.7,-hw*.4,hl*.75,hw*.8,hw*.3);g.stroke();
 g.fillStyle='#1d4ed8';g.fillRect(-hl*.66,-hw*.4,hl*.66,hw*.1);g.fillRect(-hl*.66,hw*.3,hl*.66,hw*.1);
 // 長座墊
 RR(-hl*.62,-hl*.02,hw*.27,hw*.22,'#1e293b');
 g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=.5;g.beginPath();g.moveTo(-hl*.56,0);g.lineTo(-hl*.08,0);g.stroke();
 // 平坦腳踏板（防滑紋）
 RR(hl*.02,hl*.44,hw*.32,hw*.08,'#334155');
 g.strokeStyle='rgba(148,163,184,.45)';g.lineWidth=.45;for(let x=hl*.08;x<hl*.42;x+=hl*.08){g.beginPath();g.moveTo(x,-hw*.26);g.lineTo(x,hw*.26);g.stroke()}
 // 前擋板（白＋藍色中線）
 g.fillStyle='#f8fafc';g.beginPath();g.moveTo(hl*.44,-hw*.36);g.quadraticCurveTo(hl*.7,-hw*.34,hl*.76,0);g.quadraticCurveTo(hl*.7,hw*.34,hl*.44,hw*.36);g.closePath();g.fill();
 g.strokeStyle='rgba(15,23,42,.5)';g.lineWidth=.55;g.stroke();
 g.fillStyle='#1d4ed8';g.fillRect(hl*.5,-hw*.06,hl*.22,hw*.12);
 // 把手、握把、後照鏡與把手頭燈
 g.lineCap='round';g.strokeStyle='#94a3b8';g.lineWidth=Math.max(.7,hw*.12);
 g.beginPath();g.moveTo(hl*.52,-hw*.76);g.lineTo(hl*.56,0);g.lineTo(hl*.52,hw*.76);g.stroke();
 g.strokeStyle='#0f172a';g.lineWidth=Math.max(1,hw*.18);g.beginPath();g.moveTo(hl*.52,-hw*.78);g.lineTo(hl*.53,-hw*.58);g.moveTo(hl*.52,hw*.78);g.lineTo(hl*.53,hw*.58);g.stroke();
 g.strokeStyle='#475569';g.lineWidth=Math.max(.5,hw*.07);g.beginPath();g.moveTo(hl*.55,-hw*.42);g.lineTo(hl*.66,-hw*.82);g.moveTo(hl*.55,hw*.42);g.lineTo(hl*.66,hw*.82);g.stroke();
 g.lineCap='butt';g.fillStyle='#334155';
 for(const sy of [-1,1]){g.beginPath();g.ellipse(hl*.67,sy*hw*.84,Math.max(.6,hl*.04),Math.max(.7,hw*.12),0,0,TAU);g.fill()}
 g.fillStyle='#f8fafc';scRR(g,hl*.5,-hw*.24,hl*.2,hw*.48,hw*.12);g.fill();                  // 把手頭燈罩
 g.fillStyle='#fef3c7';g.beginPath();g.ellipse(hl*.7,0,Math.max(.6,hl*.04),Math.max(.8,hw*.14),0,0,TAU);g.fill();
 // 後置警用置物箱＋紅藍警示燈桿
 RR(-hl*.98,-hl*.66,hw*.38,hw*.12,'#f1f5f9');
 g.strokeStyle='rgba(15,23,42,.5)';g.lineWidth=.55;scRR(g,-hl*.98,-hw*.38,hl*.32,hw*.76,hw*.12);g.stroke();
 g.fillStyle='#1d4ed8';g.fillRect(-hl*.95,-hw*.1,hl*.26,hw*.2);
 g.fillStyle=on?'#ef4444':'#3f1010';g.fillRect(-hl*.78,-hw*.36,hl*.08,hw*.32);
 g.fillStyle=on?'#1e3a8a':'#3b82f6';g.fillRect(-hl*.78,hw*.04,hl*.08,hw*.32);
 const glow=(x,y,rad,rgb)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba('+rgb+',.3)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,TAU);g.fill()};
 glow(-hl*.74,on?-hw*.2:hw*.2,wid*1.1,on?'239,68,68':'59,130,246');
 // 前擋板兩側小型警示燈
 g.fillStyle=on?'#3b82f6':'#ef4444';g.beginPath();g.arc(hl*.6,-hw*.3,Math.max(.6,hw*.09),0,TAU);g.arc(hl*.6,hw*.3,Math.max(.6,hw*.09),0,TAU);g.fill()}
