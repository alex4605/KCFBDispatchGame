// 戰術指揮繪製：人物共用基準（統一尺寸、陰影、手臂、軀幹、數位迷彩）與消防／救助／救護人員俯視圖
// 所有人物（消防、救護、警察、民眾）皆以同一個基準半徑 r 繪製：軀幹 r*.78×r*1.15、頭 r*.5，面向 +x
'use strict';
// 全場人物共用尺寸（依格寬縮放；消防小組、警組、民眾、精神急症當事人一律使用）
function tacPR(t){return Math.max(3.6,Math.min(7.2,t*.065))}
function tacPShadow(g,r,k){g.fillStyle='rgba(0,0,0,.34)';g.beginPath();g.ellipse(r*.14,r*.2,r*1.0*(k||1),r*.9*(k||1),0,0,TAU);g.fill()}
function tacPArm(g,r,x0,y0,x1,y1,sleeve,hand,w){
 g.lineCap='round';g.strokeStyle=sleeve;g.lineWidth=Math.max(1.3,r*(w||.36));g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.lineCap='butt';
 if(hand){g.fillStyle=hand;g.beginPath();g.arc(x1,y1,r*.19,0,TAU);g.fill()}}
function tacPTorsoPath(g,r,k){g.beginPath();g.ellipse(0,0,r*.78*(k||1),r*1.15*(k||1),0,0,TAU)}
function tacPTorso(g,r,col,edge,k){tacPTorsoPath(g,r,k);g.fillStyle=col;g.fill();g.strokeStyle=edge||'rgba(0,0,0,.35)';g.lineWidth=Math.max(.5,r*.1);g.stroke()}
function tacPFeet(g,r,step,col,toe){
 if(!step)return;const s=step*r*.5;
 g.fillStyle=col;g.beginPath();g.ellipse(s,-r*.46,r*.32,r*.2,0,0,TAU);g.ellipse(-s,r*.46,r*.32,r*.2,0,0,TAU);g.fill();
 if(toe){g.fillStyle=toe;g.beginPath();g.arc(s+r*.2,-r*.46,r*.1,0,TAU);g.arc(-s+r*.2,r*.46,r*.1,0,TAU);g.fill()}}
// 手臂姿勢：''（擺臂）、deesc 攤掌、assess 蹲檢、restrain 壓制、carry 搬運、hands 雙手前伸
function tacPArms(g,r,pose,step,sleeve,hand,w){
 const sw=step?step*.3:0,A=(x1,y1,s)=>tacPArm(g,r,0,s*r*.8,x1,y1,sleeve,hand,w);
 if(pose==='deesc'){A(r*1.05,-r*.62,-1);A(r*1.05,r*.62,1)}
 else if(pose==='assess'){A(r*1.25,-r*.22,-1);A(r*1.25,r*.22,1)}
 else if(pose==='restrain'){A(r*1.45,-r*.1,-1);A(r*1.45,r*.1,1)}
 else if(pose==='carry'){A(r*1.2,-r*.85,-1);A(r*1.2,r*.85,1)}
 else if(pose==='hands'){A(r*.95,-r*.4,-1);A(r*.95,r*.4,1)}
 else{A(r*(.4+sw),-r*.98,-1);A(r*(.4-sw),r*.98,1)}}
// 數位迷彩（依座標雜湊固定色塊，不閃爍）；須先 clip
function tacPCamo(g,x,y,w,h,cols,cell){
 for(let i=0,px=x;px<x+w;px+=cell,i++)for(let j=0,py=y;py<y+h;py+=cell,j++){
  const hs=Math.sin(i*12.9898+j*78.233)*43758.5453,f=hs-Math.floor(hs);
  g.fillStyle=cols[Math.floor(f*cols.length)];g.fillRect(px,py,cell+.2,cell+.2)}}
// 在軀幹範圍內繪製（clip 到軀幹橢圓）
function tacPClip(g,r,fn,k){g.save();tacPTorsoPath(g,r,k);g.clip();fn();g.restore()}

// RTF 防彈裝備外罩（iiia 軟式防彈衣／plate 快穿複合板甲）；tab 為角色識別色
function tacPArmor(g,r,kind,tab){
 if(kind==='plate'){
  g.fillStyle='#4b4a3f';scRR(g,-r*.66,-r*1.0,r*1.3,r*2.0,r*.26);g.fill();
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=Math.max(.5,r*.1);g.stroke();
  g.strokeStyle='rgba(214,211,190,.45)';g.lineWidth=Math.max(.4,r*.07);g.strokeRect(-r*.5,-r*.62,r*.5,r*1.24);g.strokeRect(r*.06,-r*.62,r*.42,r*1.24);  // 前後插板
  g.strokeStyle='rgba(0,0,0,.35)';for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(r*.1,k*r*.24);g.lineTo(r*.46,k*r*.24);g.stroke()}  // MOLLE
  g.fillStyle='#dc2626';g.fillRect(r*.2,-r*.84,r*.24,r*.2);   // 止血帶
  g.fillStyle=tab;g.fillRect(-r*.3,-r*.96,r*.3,r*.16);g.fillRect(-r*.3,r*.8,r*.3,r*.16)}
 else{
  g.fillStyle='#1f2633';scRR(g,-r*.6,-r*.94,r*1.16,r*1.88,r*.32);g.fill();
  g.strokeStyle='rgba(148,163,184,.55)';g.lineWidth=Math.max(.5,r*.09);g.stroke();
  g.fillStyle='#e5e7eb';g.fillRect(-r*.5,-r*.7,r*.16,r*1.4);   // 背後反光識別條
  g.fillStyle=tab;g.fillRect(-r*.22,-r*.92,r*.26,r*.16);g.fillRect(-r*.22,r*.76,r*.26,r*.16)}}
// 防刺背心（救護裝備線）
function tacPStab(g,r){
 g.fillStyle='#0f172a';scRR(g,-r*.62,-r*.92,r*1.24,r*1.84,r*.28);g.fill();
 g.strokeStyle='#38bdf8';g.lineWidth=Math.max(.8,r*.12);g.stroke();
 g.fillStyle='#1e293b';scRR(g,-r*.46,-r*.66,r*.92,r*1.32,r*.16);g.fill();
 g.fillStyle='#e2e8f0';g.fillRect(-r*.16,-r*.86,r*.22,r*1.72);
 g.fillStyle='#38bdf8';g.fillRect(-r*.48,-r*.24,r*.16,r*.48);g.fillRect(r*.32,-r*.24,r*.16,r*.48)}
// 彈道頭盔（RTF 防彈裝備附帶）：深灰盔體＋角色色帶
function tacPBallisticHelmet(g,r,band){
 g.fillStyle='#273142';g.beginPath();g.arc(r*.06,0,r*.58,0,TAU);g.fill();
 g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=Math.max(.5,r*.1);g.stroke();
 g.fillStyle=band;g.fillRect(-r*.5,-r*.08,r*1.0,r*.16);
 g.fillStyle='#0b0f17';g.fillRect(r*.42,-r*.3,r*.16,r*.6)}

// 化災防護衣（A：氣密全身式、B：防濺式＋外背 SCBA、C：連身防護衣＋全面罩濾毒罐）
function tacPHaz(g,r,lv,o){
 const suit=lv==='A'?'#c9d63c':lv==='B'?'#ea7a1e':'#eef2f6',dark=lv==='A'?'#8f9c22':lv==='B'?'#a8530f':'#b6bfcc';
 const glove=lv==='C'?'#22c55e':lv==='B'?'#1f2937':'#14532d';
 tacPFeet(g,r,o.step,lv==='C'?'#facc15':'#111827');
 tacPArms(g,r,o.pose,o.step,suit,glove,lv==='A'?.46:.4);
 if(lv==='A'){
  // 氣密衣把 SCBA 包在衣內：背後明顯隆起
  g.fillStyle=dark;g.beginPath();g.ellipse(-r*.5,0,r*.5,r*.72,0,0,TAU);g.fill();
  tacPTorso(g,r,suit,'rgba(60,70,10,.6)',1.1);
  g.strokeStyle=dark;g.lineWidth=Math.max(.5,r*.08);g.beginPath();g.moveTo(-r*.8,0);g.lineTo(r*.2,0);g.stroke();   // 背部拉鍊縫線
  g.fillStyle=suit;g.beginPath();g.arc(r*.18,0,r*.66,0,TAU);g.fill();g.strokeStyle='rgba(60,70,10,.6)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.fillStyle='rgba(30,58,95,.85)';g.beginPath();g.ellipse(r*.5,0,r*.28,r*.48,0,0,TAU);g.fill();   // 大面積面窗
  g.fillStyle='rgba(224,242,254,.55)';g.beginPath();g.ellipse(r*.56,-r*.18,r*.08,r*.14,0,0,TAU);g.fill();
  return}
 if(lv==='B'){
  g.fillStyle='#9ca3af';scRR(g,-r*1.08,-r*.42,r*.52,r*.84,r*.18);g.fill();   // 外背 SCBA
  g.fillStyle='#4b5563';g.fillRect(-r*.98,-r*.14,r*.32,r*.28)}
 tacPTorso(g,r,suit,'rgba(0,0,0,.4)');
 tacPClip(g,r,()=>{g.fillStyle=dark;g.fillRect(-r,-r*.06,r*2,r*.12);g.fillRect(-r*.2,-r*1.2,r*.1,r*2.4)});   // 膠條縫線
 if(lv==='B'){g.strokeStyle='#4b5563';g.lineWidth=Math.max(.6,r*.14);g.beginPath();g.moveTo(-r*.6,-r*.5);g.lineTo(r*.3,-r*.7);g.moveTo(-r*.6,r*.5);g.lineTo(r*.3,r*.7);g.stroke()}   // 背帶
 // 頭罩＋面罩
 g.fillStyle=suit;g.beginPath();g.arc(r*.1,0,r*.6,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
 g.fillStyle='#1f2937';g.beginPath();g.ellipse(r*.44,0,r*.2,r*.34,0,0,TAU);g.fill();
 if(lv==='C'){g.fillStyle='#a3a31a';g.beginPath();g.arc(r*.56,-r*.3,r*.15,0,TAU);g.arc(r*.56,r*.3,r*.15,0,TAU);g.fill()}   // 雙濾毒罐
 else{g.fillStyle='#64748b';g.beginPath();g.arc(r*.6,0,r*.12,0,TAU);g.fill()}}                                              // 肺力閥

// 消防／救助／救護人員（面向 +x）
// opt：role fire|rescue|ems、lead 小隊長、rookie 菜鳥、haz 防護等級（F/A/B/C）、hiRisk RTF／精神急症高危現場、
//      armor iiia|plate、stab 防刺背心、scba、step、kit、pose、down
function tacMan(g,x,y,r,col,a,opt){
 opt=opt||{};
 const rookie=!!opt.rookie,gs=rookie||typeof hqGearStats!=='function'?null:hqGearStats();
 const role=opt.role||'fire',haz=opt.haz==='A'||opt.haz==='B'||opt.haz==='C'?opt.haz:'';
 const armor=opt.hiRisk?(opt.armor||''):'',stab=!!(opt.hiRisk&&role==='ems'&&opt.stab);
 const pose=opt.pose||'',step=opt.step||0;
 g.save();g.translate(x,y);g.rotate(a);
 tacPShadow(g,r);
 if(haz){tacPHaz(g,r,haz,{step,pose});if(armor)tacPArmor(g,r,armor,'#facc15');g.restore();return}
 if(role==='ems'){tacManEms(g,r,gs,{pose,step,kit:opt.kit,armor,stab,rookie});g.restore();return}
 // ---- 滅火編組（消防衣帽鞋）／救助編組（救助服＋救助盔）／菜鳥（固定訓練裝） ----
 const resc=role==='rescue'&&!rookie,lead=!!opt.lead&&!rookie;
 const blend=!!(gs&&gs.fire.suit==='blend_drd'),gtx=!!(gs&&gs.rescue.suit==='goretex');
 const coat=rookie?'#2b3447':resc?(gtx?'#fde047':'#eab308'):lead?(blend?'#d6a321':'#e6b422'):(blend?'#1d4ed8':'#1e3a8a');
 const trimA=rookie?'#cbd5e1':resc?'#e5e7eb':blend?'#d9f99d':lead?'#e5e7eb':'#facc15',trimB=blend||resc?'#f1f5f9':'#cbd5e1';
 const hi3=!!(gs&&gs.fire.boots==='hi3')&&!resc;
 tacPFeet(g,r,step,'#14141a',hi3?'#f59e0b':null);
 tacPArms(g,r,pose,step,coat,resc?'#111827':'#2a1d14');
 // SCBA 背架（標準鋼瓶／輕量化碳纖瓶）
 const lite=!!(gs&&gs.fire.ldv==='lite_ldv');
 tacPTorso(g,r,coat,'rgba(0,0,0,.4)');
 tacPClip(g,r,()=>{
  if(resc&&gtx){g.fillStyle='#1e3a5f';g.fillRect(-r,-r*1.2,r*.6,r*.5);g.fillRect(-r,r*.7,r*.6,r*.5)}   // 高爾特深藍肩片
  // 反光條：背後橫向雙條（高視度／混紡為三條）
  g.fillStyle=trimA;g.fillRect(-r*.52,-r*1.2,r*.13,r*2.4);
  g.fillStyle=trimB;g.fillRect(-r*.36,-r*1.2,r*.06,r*2.4);
  if(blend||resc){g.fillStyle=trimA;g.fillRect(r*.22,-r*1.2,r*.1,r*2.4)}
  if(rookie){g.fillStyle='#16a34a';g.fillRect(-r*.1,-r*1.2,r*.12,r*2.4)}});   // 訓練中心綠色識別條
 if(opt.scba){
  // SCBA 背架：背帶＋背上氣瓶（標準鋼瓶銀色黃環／輕量化碳纖瓶深灰藍環）
  g.strokeStyle='#1f2937';g.lineWidth=Math.max(.6,r*.13);g.beginPath();g.moveTo(-r*.5,-r*.62);g.lineTo(r*.3,-r*.72);g.moveTo(-r*.5,r*.62);g.lineTo(r*.3,r*.72);g.stroke();
  g.fillStyle=lite?'#334155':'#c9d0d8';scRR(g,-r*1.0,-r*.36,r*.66,r*.72,r*.3);g.fill();
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.fillStyle=lite?'#38bdf8':'#facc15';g.fillRect(-r*.84,-r*.36,r*.1,r*.72);
  g.fillStyle='#4b5563';g.beginPath();g.arc(-r*.36,0,r*.12,0,TAU);g.fill()}
 if(blend&&!resc&&!rookie){g.fillStyle='#ef4444';g.fillRect(-r*.5,-r*.2,r*.22,r*.4)}   // DRD 拖拉帶把手（後領）
 if(gs&&gs.fire.pass==='tele'&&!resc){g.fillStyle=opt.down?'#ef4444':'#34d399';g.beginPath();g.arc(r*.18,-r*.84,r*.17,0,TAU);g.fill()}   // 遙測救命器
 if(armor)tacPArmor(g,r,armor,resc?'#facc15':lead?'#f8fafc':'#facc15');
 // 頭部
 if(armor)tacPBallisticHelmet(g,r,resc?'#facc15':lead?'#f8fafc':'#facc15');
 else if(resc){
  const rh=gs?gs.rescue.helmet:'abs',hc=rh==='kevlar'?'#1f2937':rh==='pchdpe'?'#f97316':'#f8fafc';
  g.fillStyle=hc;g.beginPath();g.arc(r*.1,0,r*.52,0,TAU);g.fill();
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.strokeStyle=rh==='kevlar'?'#475569':'rgba(0,0,0,.25)';g.lineWidth=Math.max(.4,r*.07);   // 頂部通風槽
  g.beginPath();g.moveTo(-r*.24,-r*.16);g.lineTo(r*.3,-r*.16);g.moveTo(-r*.24,r*.16);g.lineTo(r*.3,r*.16);g.stroke();
  if(rh==='kevlar'){g.fillStyle='#fde047';g.beginPath();g.arc(r*.58,-r*.2,r*.12,0,TAU);g.arc(r*.58,r*.2,r*.12,0,TAU);g.fill()}   // 雙軌頭燈
  else if(rh==='pchdpe'){g.fillStyle='#0f172a';g.fillRect(r*.4,-r*.36,r*.18,r*.72)}                                         // 護目鏡
  else{g.fillStyle='#64748b';g.fillRect(r*.48,-r*.12,r*.12,r*.24)}}                                                        // 頭燈扣
 else{
  // 消防頭盔：盔體＋後簷；小隊長白盔紅脊、隊員黃盔；菜鳥灰白盔綠條
  const hc=rookie?'#d1d5db':lead?'#f8fafc':(col&&col!=='#f3c43b'?col:'#f3c43b');
  g.fillStyle=hc;g.beginPath();g.ellipse(-r*.02,0,r*.56,r*.5,0,0,TAU);g.fill();   // 盔體（含後簷）
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
  g.fillStyle=lead?'#dc2626':rookie?'#16a34a':'rgba(0,0,0,.18)';g.fillRect(-r*.54,-r*.07,r*.92,r*.14);   // 盔脊
  if(opt.scba){g.fillStyle='#111827';g.beginPath();g.ellipse(r*.48,0,r*(lite?.14:.2),r*.34,0,0,TAU);g.fill();
   g.fillStyle='#64748b';g.beginPath();g.arc(r*.62,0,r*(lite?.08:.12),0,TAU);g.fill()}   // 面罩與肺力閥
  else{g.fillStyle='rgba(15,23,42,.55)';g.fillRect(r*.4,-r*.3,r*.18,r*.6)}                // 面罩護目鏡
  if(gs&&gs.fire.helmet==='bone'){g.fillStyle='#38bdf8';g.beginPath();g.arc(r*.04,-r*.6,r*.14,0,TAU);g.arc(r*.04,r*.6,r*.14,0,TAU);g.fill()}}
 g.restore()}

// 救護人員：只依救護裝備線變化；RTF／精神急症高危現場另顯示防刺背心或防彈衣
function tacManEms(g,r,gs,o){
 const e=gs?gs.ems:{helmet:'cap',vest:'std',pants:'cargo',boots:'steel',stabVest:0};
 tacPFeet(g,r,o.step,e.boots==='comp'?'#334155':'#14141a',e.boots==='comp'?'#94a3b8':null);
 tacPArms(g,r,o.pose,o.step,'#1e3a5f','#60a5fa');
 tacPTorso(g,r,'#1f2a44','rgba(0,0,0,.4)');
 const vT=e.vest;
 g.fillStyle=vT==='hiviz'?'#bef264':vT==='molle'?'#1e3a5f':'#2563eb';g.beginPath();g.ellipse(0,0,r*.68,r*1.0,0,0,TAU);g.fill();
 if(e.pants==='fluid'){g.strokeStyle='#cbd5e1';g.lineWidth=Math.max(.5,r*.08);g.beginPath();g.ellipse(0,0,r*.68,r*1.0,0,0,TAU);g.stroke()}
 if(vT==='molle'){g.fillStyle='#a3e635';g.fillRect(-r*.14,-r*.9,r*.24,r*1.8);g.fillStyle='#0f172a';g.fillRect(r*.18,-r*.62,r*.26,r*.4);g.fillRect(r*.18,r*.22,r*.26,r*.4)}
 else if(vT==='hiviz'){g.fillStyle='#f8fafc';g.fillRect(-r*.1,-r*.9,r*.18,r*1.8)}
 if(o.armor)tacPArmor(g,r,o.armor,'#ef4444');
 else if(o.stab)tacPStab(g,r);
 else{
  // 背後反光條＋生命之星
  g.fillStyle='rgba(226,232,240,.85)';g.fillRect(-r*.5,-r*.88,r*.12,r*1.76);
  g.fillStyle='#f8fafc';g.beginPath();g.arc(-r*.2,0,r*.3,0,TAU);g.fill();
  g.strokeStyle='#1d4ed8';g.lineWidth=Math.max(.8,r*.12);g.beginPath();
  for(let k=0;k<3;k++){const an=k*Math.PI/3;g.moveTo(-r*.2+Math.cos(an)*r*.22,Math.sin(an)*r*.22);g.lineTo(-r*.2-Math.cos(an)*r*.22,-Math.sin(an)*r*.22)}
  g.stroke()}
 // 隨身器材（依組員分工）：0 急救包、1 AED／心電監視器、2 氧氣瓶、3 長背板
 const kit=o.kit;
 if(kit===0){g.fillStyle='#dc2626';scRR(g,-r*.35,r*.92,r*.9,r*.5,r*.12);g.fill();g.fillStyle='#f8fafc';g.fillRect(r*.02,r*1.04,r*.16,r*.26);g.fillRect(-r*.05,r*1.11,r*.3,r*.12)}
 else if(kit===1){g.fillStyle='#facc15';scRR(g,-r*.3,-r*1.42,r*.72,r*.52,r*.1);g.fill();g.fillStyle='#16a34a';g.fillRect(-r*.15,-r*1.32,r*.42,r*.3)}
 else if(kit===2){g.fillStyle='#16a34a';scRR(g,-r*1.08,-r*.2,r*.36,r*.9,r*.16);g.fill();g.fillStyle='#e5e7eb';g.fillRect(-r*1.02,-r*.34,r*.24,r*.16)}
 else if(kit===3){g.fillStyle='#f97316';scRR(g,-r*1.15,-r*.55,r*.3,r*1.1,r*.1);g.fill()}
 // 頭部：彈道頭盔（防彈裝備）／ABS 救護岩盔／救護便帽
 if(o.armor){tacPBallisticHelmet(g,r,'#ef4444');return}
 const abs=e.helmet==='abs',hr=r*(abs?.52:.48);
 g.fillStyle=abs?'#f8fafc':'#1e3a8a';g.beginPath();g.arc(r*.08,0,hr,0,TAU);g.fill();
 g.strokeStyle='rgba(15,23,42,.45)';g.lineWidth=Math.max(.5,r*.08);g.stroke();
 if(abs){g.fillStyle='#38bdf8';g.beginPath();g.arc(r*.5,0,r*.12,0,TAU);g.fill()}
 else{g.fillStyle='#172554';g.beginPath();g.ellipse(r*.5,0,r*.16,r*.36,0,0,TAU);g.fill()}   // 便帽帽簷
 g.fillStyle='#dc2626';g.fillRect(r*.0,-r*.06,r*.2,r*.12);g.fillRect(r*.04,-r*.16,r*.12,r*.32)}
