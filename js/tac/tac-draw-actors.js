// 戰術指揮繪製：消防人員、受困民眾、ICS 開設站點與桶裝瓦斯鋼瓶俯視圖元
'use strict';
function tacMan(g,x,y,r,col,a,opt){
 opt=opt||{};
 const gs=typeof hqGearStats==='function'?hqGearStats():null;
 const role=opt.role||(opt.coat==='#c8332c'?'rescue':'fire'),isHaz=!!opt.haz;
 g.save();g.translate(x,y);g.rotate(a);
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(1,1.5,r*1.25,r*.95,0,0,TAU);g.fill();
 // 行走時兩腳交替（步伐＋鞋靴升級外觀）
 if(opt.step){
  const s=opt.step*r*.45;
  const hi3=role==='fire'&&!isHaz&&gs&&gs.fire.boots==='hi3';
  const compB=role==='ems'&&!isHaz&&gs&&gs.ems.boots==='comp';
  g.fillStyle=compB?'#334155':'#14141a';
  g.beginPath();g.ellipse(s,-r*.45,r*.32,r*.22,0,0,TAU);g.ellipse(-s,r*.45,r*.32,r*.22,0,0,TAU);g.fill();
  if(hi3||compB){
   g.fillStyle=hi3?'#f59e0b':'#94a3b8';
   g.beginPath();g.arc(s+r*.18,-r*.45,r*.11,0,TAU);g.arc(-s+r*.18,r*.45,r*.11,0,TAU);g.fill()}}
 // 軀幹與服裝（依消防／救護／救助裝備線呈現全市統一升級外觀）
 if(role==='fire'&&!isHaz){
  const blend=gs&&gs.fire.suit==='blend_drd';
  g.fillStyle=blend?'#b89448':(opt.coat||'#1e2c52');
  g.beginPath();g.ellipse(0,0,r*.85,r*1.2,0,0,TAU);g.fill();
  g.fillStyle=blend?'#d9f99d':'#f3c43b';
  g.fillRect(-r*.2,-r*1.08,r*.26,r*2.16);
  if(blend){g.fillStyle='#ef4444';g.fillRect(-r*.62,-r*.26,r*.28,r*.52)} // DRD 拖拉帶
 }else if(role==='rescue'&&!isHaz){
  const gtx=gs&&gs.rescue.suit==='goretex';
  g.fillStyle=gtx?'#dc2626':(opt.coat||'#c8332c');
  g.beginPath();g.ellipse(0,0,r*.85,r*1.2,0,0,TAU);g.fill();
  if(gtx){
   g.fillStyle='#1e3a5f';g.fillRect(-r*.52,-r*1.12,r*.48,r*.42);g.fillRect(-r*.52,r*.7,r*.48,r*.42);
   g.fillStyle='#bef264';g.fillRect(-r*.1,-r*1.05,r*.22,r*2.1)}
  else{g.fillStyle='#f0c53a';g.fillRect(-r*.18,-r*1.02,r*.22,r*2.04)}
 }else if(role==='ems'&&!isHaz){
  const vTier=gs?gs.ems.vest:'std';
  const hasStab=!!(opt.stabVest||(gs&&gs.ems.stabVest));
  // 手臂：深藍制服袖＋藍色丁腈手套；依動作（言語降階攤掌／評估蹲檢／約束壓制／搬運）擺出不同姿勢
  const pose=opt.pose||'',sw=opt.step?opt.step*.3:0;
  const arm=(x0,y0,x1,y1)=>{g.strokeStyle='#1e3a5f';g.lineWidth=Math.max(1.4,r*.34);g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
   g.fillStyle='#60a5fa';g.beginPath();g.arc(x1,y1,r*.19,0,TAU);g.fill()};
  if(pose==='deesc'){arm(0,-r*.8,r*1.05,-r*.62);arm(0,r*.8,r*1.05,r*.62)}
  else if(pose==='assess'){arm(0,-r*.8,r*1.25,-r*.22);arm(0,r*.8,r*1.25,r*.22)}
  else if(pose==='restrain'){arm(0,-r*.8,r*1.45,-r*.1);arm(0,r*.8,r*1.45,r*.1)}
  else if(pose==='carry'){arm(0,-r*.8,r*1.2,-r*.85);arm(0,r*.8,r*1.2,r*.85)}
  else{arm(0,-r*.82,r*(.4+sw),-r*.98);arm(0,r*.82,r*(.4-sw),r*.98)}
  g.lineCap='butt';
  g.fillStyle='#1f2a44';g.beginPath();g.ellipse(0,0,r*.84,r*1.18,0,0,TAU);g.fill();
  g.fillStyle=vTier==='hiviz'?'#bef264':vTier==='molle'?'#1e3a5f':'#2563eb';
  g.beginPath();g.ellipse(0,0,r*.72,r*1.02,0,0,TAU);g.fill();
  if(vTier==='molle'){
   g.fillStyle='#a3e635';g.fillRect(-r*.14,-r*.92,r*.24,r*1.84);
   g.fillStyle='#0f172a';g.fillRect(r*.18,-r*.62,r*.26,r*.4);g.fillRect(r*.18,r*.22,r*.26,r*.4)}
  else if(vTier==='hiviz'){g.fillStyle='#f8fafc';g.fillRect(-r*.1,-r*.9,r*.18,r*1.8)}
  if(hasStab){
   // 防刺背心（外穿深藍戰術防刺護板＋雙肩護帶＋反光銀條與護盾標示，俯視圖一目了然）
   g.fillStyle='#0f172a';
   scRR(g,-r*.62,-r*.92,r*1.24,r*1.84,r*.28);g.fill();
   g.strokeStyle='#38bdf8';g.lineWidth=Math.max(.9,r*.12);g.stroke();
   g.fillStyle='#1e293b';
   scRR(g,-r*.46,-r*.66,r*.92,r*1.32,r*.16);g.fill();
   g.fillStyle='#e2e8f0';
   g.fillRect(-r*.16,-r*.86,r*.22,r*1.72);
   g.fillStyle='#38bdf8';
   g.fillRect(-r*.48,-r*.24,r*.16,r*.48);
   g.fillRect(r*.32,-r*.24,r*.16,r*.48)}
  else{
   // 背後反光條＋生命之星（俯視可見的肩背標示）
   g.fillStyle='rgba(226,232,240,.85)';g.fillRect(-r*.5,-r*.9,r*.12,r*1.8);
   g.fillStyle='#f8fafc';g.beginPath();g.arc(-r*.2,0,r*.3,0,TAU);g.fill();
   g.strokeStyle='#1d4ed8';g.lineWidth=Math.max(.8,r*.12);g.beginPath();
   for(let k=0;k<3;k++){const an=k*Math.PI/3;g.moveTo(-r*.2+Math.cos(an)*r*.22,Math.sin(an)*r*.22);g.lineTo(-r*.2-Math.cos(an)*r*.22,-Math.sin(an)*r*.22)}
   g.stroke()}
  // 隨身器材（依組員分工）：0 急救包、1 AED／心電監視器、2 氧氣瓶、3 長背板
  const kit=opt.kit;
  if(kit===0){g.fillStyle='#dc2626';scRR(g,-r*.35,r*.92,r*.9,r*.5,r*.12);g.fill();g.fillStyle='#f8fafc';g.fillRect(r*.02,r*1.04,r*.16,r*.26);g.fillRect(-r*.05,r*1.11,r*.3,r*.12)}
  else if(kit===1){g.fillStyle='#facc15';scRR(g,-r*.3,-r*1.42,r*.72,r*.52,r*.1);g.fill();g.fillStyle='#16a34a';g.fillRect(-r*.15,-r*1.32,r*.42,r*.3)}
  else if(kit===2){g.fillStyle='#16a34a';scRR(g,-r*1.08,-r*.2,r*.36,r*.9,r*.16);g.fill();g.fillStyle='#e5e7eb';g.fillRect(-r*1.02,-r*.34,r*.24,r*.16)}
  else if(kit===3){g.fillStyle='#f97316';scRR(g,-r*1.15,-r*.55,r*.3,r*1.1,r*.1);g.fill()}
 }else{
  g.fillStyle=opt.coat||'#1e2c52';g.beginPath();g.ellipse(0,0,r*.85,r*1.2,0,0,TAU);g.fill()}
 // SCBA 背架與輕量化肺力閥外觀
 if(opt.scba){
  const lite=gs&&gs.fire.ldv==='lite_ldv';
  g.fillStyle=lite?'#94a3b8':'#c9d0d8';scRR(g,-r*1.05,-r*.45,r*.5,r*.9,r*.15);g.fill();
  if(lite){g.fillStyle='#38bdf8';g.fillRect(-r*.95,-r*.32,r*.24,r*.64)}}
 // 數位遙測救命器（肩部綠光／倒地閃紅光 LED）
 if(role==='fire'&&!isHaz&&gs&&gs.fire.pass==='tele'){
  g.fillStyle=opt.down?'#ef4444':'#34d399';
  g.beginPath();g.arc(r*.14,-r*.82,r*.19,0,TAU);g.fill()}
 // 頭盔／帽具（依裝備線顯示升級外觀）
 if(role==='rescue'&&!isHaz&&gs){
  const rh=gs.rescue.helmet;
  const hCol=rh==='kevlar'?'#1e293b':rh==='pchdpe'?'#f97316':'#f8fafc';
  g.fillStyle=hCol;g.beginPath();g.arc(r*.1,0,r*.62,0,TAU);g.fill();
  if(rh==='kevlar'){
   g.fillStyle='#475569';g.fillRect(-r*.18,-r*.6,r*.52,r*.14);g.fillRect(-r*.18,r*.46,r*.52,r*.14);
   g.fillStyle='#fbbf24';g.beginPath();g.arc(r*.58,0,r*.15,0,TAU);g.fill()}
  else if(rh==='pchdpe'){
   g.fillStyle='#0f172a';g.fillRect(r*.28,-r*.42,r*.28,r*.84)}
  else{g.fillStyle='rgba(0,0,0,.3)';g.fillRect(r*.35,-r*.25,r*.26,r*.5)}
 }else if(role==='ems'&&!isHaz&&gs){
  const eh=gs.ems.helmet;
  g.fillStyle=eh==='abs'?'#f8fafc':'#e2e8f0';
  g.beginPath();g.arc(r*.1,0,r*(eh==='abs'?.5:.46),0,TAU);g.fill();
  if(eh==='abs'){g.fillStyle='#38bdf8';g.beginPath();g.arc(r*.5,0,r*.12,0,TAU);g.fill()}
  else{g.fillStyle='#1e3a8a';g.fillRect(r*.36,-r*.24,r*.18,r*.48)}
  g.strokeStyle='rgba(15,23,42,.45)';g.lineWidth=.6;g.beginPath();g.arc(r*.1,0,r*(eh==='abs'?.5:.46),0,TAU);g.stroke();
  // 頭盔頂部紅十字
  g.fillStyle='#dc2626';g.fillRect(r*.02,-r*.07,r*.18,r*.14);g.fillRect(r*.04,-r*.2,r*.14,r*.4);g.fillRect(-r*.02,-r*.05,r*.26,r*.1)
 }else{
  g.fillStyle=col;g.beginPath();g.arc(r*.1,0,r*.62,0,TAU);g.fill();
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(r*.35,-r*.25,r*.3,r*.5);
  if(role==='fire'&&!isHaz&&gs&&gs.fire.helmet==='bone'){
   g.fillStyle='#38bdf8';
   g.beginPath();g.arc(r*.04,-r*.58,r*.16,0,TAU);g.arc(r*.04,r*.58,r*.16,0,TAU);g.fill()}}
 g.restore()}
// 俯視受困／待救民眾：依狀態繪製倒地（含四肢、衣物、頭髮、意識揮手與危急警示圈）、臥床（含床墊枕頭棉被）、站立／揮手呼救、蹲姿待救或擔架搬運
const TAC_VSHIRT=['#5b8fb9','#c97a63','#5f9e86','#c29a4b','#8d74a8','#6d8ea0'];
const TAC_VPANT=['#334155','#3f3f46','#475569','#2e3440'];
const TAC_VHAIR=['#1f1b18','#332820','#4a3c32','#635a52'];
function tacVicDraw(g,x,y,sc,ang,opt){
 opt=opt||{};
 const pose=opt.pose||'lie',sd=Math.abs((opt.seed||0)|0),vh=opt.vh===undefined?1:opt.vh,T=opt.T||0;
 const shirt=opt.coat||TAC_VSHIRT[sd%TAC_VSHIRT.length],pant=TAC_VPANT[sd%TAC_VPANT.length],hair=TAC_VHAIR[sd%TAC_VHAIR.length],skin='#e8c6ad';
 g.save();g.translate(x,y);g.rotate(ang||0);
 if(pose==='stand'||pose==='crouch'){
  const r=sc,crouch=pose==='crouch',wk=opt.walk||0;
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(1,1.5,r*(crouch?1.15:1.2),r*(crouch?1.0:1.15),0,0,TAU);g.fill();
  // 行走時露出微幅前後交替腳步
  if(wk){
   g.fillStyle=pant;
   g.beginPath();g.ellipse(wk*r*.45,-r*.4,r*.34,r*.2,0,0,TAU);g.ellipse(-wk*r*.45,r*.4,r*.34,r*.2,0,0,TAU);g.fill()}
  // 兩臂（呼救時揮動手臂；行走時前後擺動）
  const wv=opt.wave?Math.sin(T*10+sd)*.55:0;
  g.strokeStyle=shirt;g.lineWidth=Math.max(1.5,r*.38);g.lineCap='round';
  g.beginPath();
  g.moveTo(0,-r*.85);g.lineTo(r*(opt.wave?1.25:.65-wk*.35),-r*(opt.wave?.75-wv:.95));
  g.moveTo(0,r*.85);g.lineTo(r*(crouch?.55:.85+wk*.35),r*(crouch?.65:.75));
  g.stroke();
  g.fillStyle=skin;
  g.beginPath();g.arc(r*(opt.wave?1.3:.7-wk*.35),-r*(opt.wave?.75-wv:.95),r*.22,0,TAU);
  g.arc(r*(crouch?.6:.9+wk*.35),r*(crouch?.65:.75),r*.22,0,TAU);g.fill();
  // 肩膀與上衣
  g.fillStyle=shirt;g.beginPath();g.ellipse(0,0,r*(crouch?.78:.72),r*1.12,0,0,TAU);g.fill();
  g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.7;g.stroke();
  // 頭部與自然髮帽（不戴消防頭盔，一眼可辨為民眾）
  g.fillStyle=skin;g.beginPath();g.arc(r*.14,0,r*.54,0,TAU);g.fill();
  g.fillStyle=hair;g.beginPath();g.arc(r*.04,0,r*.52,Math.PI*.55,Math.PI*1.45);g.closePath();g.fill();
  g.beginPath();g.ellipse(-r*.04,0,r*.34,r*.46,0,0,TAU);g.fill();
  // 共生面罩（通過濃煙時配戴青色面罩與呼吸光圈）
  if(opt.buddyMask){
   g.fillStyle='#38bdf8';g.beginPath();g.arc(r*.58,0,r*.28,0,TAU);g.fill();
   g.strokeStyle='#e0f2fe';g.lineWidth=Math.max(.9,r*.14);g.stroke();
   g.strokeStyle='rgba(56,189,248,.85)';g.lineWidth=1.1;g.beginPath();g.arc(r*.14,0,r*.85,0,TAU);g.stroke()}
  g.lineCap='butt';g.restore();return}
 // 倒地（lie）／臥床（bed）／擔架搬運（carry）：人朝 +x（頭在右、腳在左）
 const L=sc;
 if(pose==='bed'){
  // 病床／床墊、枕頭、棉被
  const crit=vh<.5,pu=.5+.5*Math.sin(T*(crit?7:3.5)+sd);
  g.fillStyle='rgba(0,0,0,.34)';scRR(g,-L*1.08+1.5,-L*.58+1.5,L*2.18,L*1.16,L*.16);g.fill();
  g.fillStyle='#dce4ec';scRR(g,-L*1.08,-L*.58,L*2.18,L*1.16,L*.16);g.fill();
  g.strokeStyle=crit?'rgba(239,68,68,'+(.45+.45*pu).toFixed(2)+')':'rgba(70,85,105,.65)';g.lineWidth=crit?1.4:.9;g.stroke();
  g.fillStyle='#f8fafc';scRR(g,L*.46,-L*.42,L*.5,L*.84,L*.12);g.fill(); // 枕頭
  // 人體上身與手臂
  g.fillStyle=shirt;scRR(g,-L*.1,-L*.34,L*.64,L*.68,L*.18);g.fill();
  g.strokeStyle=shirt;g.lineWidth=Math.max(1.5,L*.18);g.lineCap='round';
  g.beginPath();g.moveTo(L*.38,-L*.32);g.lineTo(-L*.05,-L*.42);g.moveTo(L*.38,L*.32);g.lineTo(-L*.05,L*.42);g.stroke();
  // 棉被覆蓋下半身
  g.fillStyle='#7ca8c9';scRR(g,-L*.98,-L*.48,L*1.06,L*.96,L*.12);g.fill();
  g.fillStyle='rgba(255,255,255,.32)';g.fillRect(L*.02,-L*.48,L*.1,L*.96); // 被緣摺邊
  // 頭與髮型
  g.fillStyle=skin;g.beginPath();g.arc(L*.68,0,L*.24,0,TAU);g.fill();
  g.fillStyle=hair;g.beginPath();g.arc(L*.72,0,L*.23,-Math.PI*.48,Math.PI*.48);g.closePath();g.fill();
  g.lineCap='butt';g.restore();
  if(vh<.95){
   const bw=Math.max(14,L*1.7),bh=2.8,bx=x-bw/2,by=y+L*.72;
   g.fillStyle='rgba(0,0,0,.7)';g.fillRect(bx,by,bw,bh);
   g.fillStyle=vh>.6?'#5dcaa5':vh>.35?'#f59e0b':'#ef4444';g.fillRect(bx,by,bw*Math.max(0,Math.min(1,vh)),bh)}
  return}
 if(pose==='carry'){
  // 橘色／鋁合金救護擔架＋固定帶＋受困民眾
  g.fillStyle='rgba(0,0,0,.38)';scRR(g,-L*1.05+1,-L*.52+1,L*2.1,L*1.04,L*.2);g.fill();
  g.fillStyle='#e5e7eb';scRR(g,-L*1.05,-L*.52,L*2.1,L*1.04,L*.2);g.fill();
  g.strokeStyle='#d97706';g.lineWidth=Math.max(1.2,L*.12);g.stroke();
  // 雙腿與上身
  g.strokeStyle=pant;g.lineWidth=Math.max(1.4,L*.2);g.lineCap='round';
  g.beginPath();g.moveTo(-L*.18,-L*.14);g.lineTo(-L*.82,-L*.15);g.moveTo(-L*.18,L*.14);g.lineTo(-L*.82,L*.15);g.stroke();
  g.fillStyle=shirt;scRR(g,-L*.22,-L*.3,L*.68,L*.6,L*.18);g.fill();
  g.fillStyle=skin;g.beginPath();g.arc(L*.64,0,L*.23,0,TAU);g.fill();
  g.fillStyle=hair;g.beginPath();g.arc(L*.68,0,L*.22,-Math.PI*.48,Math.PI*.48);g.closePath();g.fill();
  // 擔架固定帶
  g.fillStyle='rgba(30,41,59,.75)';g.fillRect(-L*.48,-L*.44,L*.12,L*.88);g.fillRect(L*.12,-L*.44,L*.12,L*.88);
  g.lineCap='butt';g.restore();return}
 // 一般倒地／受困民眾（pose==='lie'）
 const crit=vh<.5,pu=.5+.5*Math.sin(T*(crit?7:3.5)+sd);
 g.strokeStyle=crit?'rgba(239,68,68,'+(.35+.45*pu).toFixed(2)+')':'rgba(251,191,36,'+(.22+.32*pu).toFixed(2)+')';
 g.lineWidth=Math.max(1.1,L*.1);g.beginPath();g.ellipse(0,0,L*1.08,L*.66,0,0,TAU);g.stroke();
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(1,1.5,L*.92,L*.46,0,0,TAU);g.fill();
 // 雙腿與鞋子（微彎呈現倒地自然姿態）
 const bent=crit?.16:.08;
 g.strokeStyle=pant;g.lineWidth=Math.max(1.6,L*.21);g.lineCap='round';
 g.beginPath();
 g.moveTo(-L*.16,-L*.14);g.lineTo(-L*.54,-L*(.18+bent));g.lineTo(-L*.88,-L*.16);
 g.moveTo(-L*.16,L*.14);g.lineTo(-L*.52,L*(.22+bent));g.lineTo(-L*.84,L*.26);
 g.stroke();
 g.fillStyle='#1c1917';
 g.beginPath();g.arc(-L*.92,-L*.16,L*.1,0,TAU);g.arc(-L*.88,L*.26,L*.1,0,TAU);g.fill();
 // 軀幹與衣領
 g.fillStyle=shirt;scRR(g,-L*.22,-L*.31,L*.64,L*.62,L*.2);g.fill();
 g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=.7;g.stroke();
 // 雙臂與手掌（仍有意識時單手微微晃動求救）
 const wv=!crit?Math.sin(T*5+sd)*.16:0;
 g.strokeStyle=shirt;g.lineWidth=Math.max(1.4,L*.16);
 g.beginPath();
 g.moveTo(L*.32,-L*.28);g.lineTo(L*(.52+wv),-L*(.52-wv*.5));
 g.moveTo(L*.32,L*.28);g.lineTo(L*.08,L*.52);
 g.stroke();
 g.fillStyle=skin;
 g.beginPath();g.arc(L*(.55+wv),-L*(.54-wv*.5),L*.1,0,TAU);g.arc(L*.06,L*.54,L*.1,0,TAU);g.fill();
 // 頭部與髮型
 g.fillStyle=skin;g.beginPath();g.arc(L*.62,0,L*.25,0,TAU);g.fill();
 g.fillStyle=hair;g.beginPath();g.arc(L*.66,0,L*.24,-Math.PI*.52,Math.PI*.52);g.closePath();g.fill();
 g.lineCap='butt';g.restore();
 // 生命徵象微血條（血量低於 95% 時顯示，方便指揮官判讀優先搶救）
 if(vh<.95){
  const bw=Math.max(14,L*1.7),bh=2.8,bx=x-bw/2,by=y+L*.78;
  g.fillStyle='rgba(0,0,0,.7)';g.fillRect(bx,by,bw,bh);
  g.fillStyle=vh>.6?'#5dcaa5':vh>.35?'#f59e0b':'#ef4444';g.fillRect(bx,by,bw*Math.max(0,Math.min(1,vh)),bh)}}

// ===== 2D 俯視開設站點繪製（指揮站、待命集結區、氣瓶充填區、後勤照護區、檢傷站、醫療站、前進指揮所、聯訪處）=====
function tacStnDraw(g,k,cx,cy,T,B){
 g.save();g.translate(cx,cy);
 // 地面陰影墊
 g.fillStyle='rgba(0,0,0,.35)';scRR(g,-24,-13,48,28,4);g.fill();
 if(k==='icp'){
  // 指揮站：橘琥珀色指揮帳篷（屋脊十字筋）＋側邊戰術白板桌＋飄揚指揮旗＋兩名幕僚
  g.fillStyle='#b45309';scRR(g,-22,-13,32,24,3);g.fill();
  g.fillStyle='#f59e0b';scRR(g,-20,-11,28,20,2);g.fill();
  g.strokeStyle='rgba(255,248,220,.55)';g.lineWidth=1.2;
  g.beginPath();g.moveTo(-20,-11);g.lineTo(8,9);g.moveTo(8,-11);g.lineTo(-20,9);g.stroke();
  g.fillStyle='#fef3c7';g.beginPath();g.arc(-6,-1,2.2,0,TAU);g.fill();
  // 戰術桌與無線電監控螢幕
  g.fillStyle='#334155';scRR(g,10,-10,12,18,2);g.fill();
  g.fillStyle='#e2e8f0';g.fillRect(12,-8,8,7);
  g.fillStyle='#38bdf8';g.fillRect(12,1,8,5);
  // 飄揚紅橘指揮旗
  const wv=Math.sin(T*6)*1.8;
  g.strokeStyle='#e5e7eb';g.lineWidth=1.4;g.beginPath();g.moveTo(-21,-13);g.lineTo(-21,-22);g.stroke();
  g.fillStyle='#ef4444';g.beginPath();g.moveTo(-21,-22);g.quadraticCurveTo(-15,-21+wv,-10,-19.5);g.lineTo(-21,-17);g.closePath();g.fill();
  // 兩名指揮幕僚（白盔／橘盔）
  g.fillStyle='#f8fafc';g.beginPath();g.arc(-11,11,2.6,0,TAU);g.arc(1,11,2.6,0,TAU);g.fill();
  g.strokeStyle='#1e293b';g.lineWidth=.8;g.stroke();
 }else if(k==='stage'){
  // 待命集結區：柏油停車格、黃黑警戒帶邊條、四角交通錐、報到桌與器材箱
  g.fillStyle='#272a30';scRR(g,-23,-13,46,26,3);g.fill();
  g.strokeStyle='rgba(250,204,21,.65)';g.lineWidth=1.2;g.setLineDash([4,3]);g.strokeRect(-20,-10,40,20);g.setLineDash([]);
  // 停車格分線
  g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;g.beginPath();g.moveTo(-7,-9);g.lineTo(-7,9);g.moveTo(7,-9);g.lineTo(7,9);g.stroke();
  // 報到桌與器材裝備箱
  g.fillStyle='#64748b';g.fillRect(-16,-6,7,12);g.fillStyle='#f8fafc';g.fillRect(-15,-4,5,4);
  g.fillStyle='#eab308';g.fillRect(-3,-5,7,5);g.fillStyle='#ef4444';g.fillRect(-3,1,7,5);
  g.fillStyle='#94a3b8';g.fillRect(10,-5,8,10);g.fillStyle='#38bdf8';g.fillRect(11,-3,6,2);
  // 四角交通錐
  for(const p of[[-22,-12],[22,-12],[-22,12],[22,12]]){
   g.fillStyle='#f97316';g.beginPath();g.arc(p[0],p[1],2.8,0,TAU);g.fill();
   g.fillStyle='#f8fafc';g.beginPath();g.arc(p[0],p[1],1.1,0,TAU);g.fill()}
 }else if(k==='air'){
  // 氣瓶充填區：高壓空壓機＋防爆充填櫃＋滿瓶氣瓶架（綠標黃瓶）
  g.fillStyle='#1e293b';scRR(g,-23,-13,46,26,3);g.fill();
  g.strokeStyle='#38bdf8';g.lineWidth=1.2;scRR(g,-23,-13,46,26,3);g.stroke();
  // 空壓機主機與散熱扇
  g.fillStyle='#475569';scRR(g,-20,-10,16,20,2);g.fill();
  g.fillStyle='#0f172a';g.beginPath();g.arc(-12,0,5.5,0,TAU);g.fill();
  g.strokeStyle='#94a3b8';g.lineWidth=1;g.beginPath();
  for(let j=0;j<3;j++){const a=T*7+j*TAU/3;g.moveTo(-12,0);g.lineTo(-12+Math.cos(a)*4.8,Math.sin(a)*4.8)}g.stroke();
  g.fillStyle=(T*2)%1<.6?'#22c55e':'#15803d';g.beginPath();g.arc(-18,-7,1.4,0,TAU);g.fill();
  // 防爆充填箱＋壓力表
  g.fillStyle='#334155';g.fillRect(-2,-10,10,12);g.fillStyle='#38bdf8';g.beginPath();g.arc(3,-4,2.5,0,TAU);g.fill();
  // SCBA 氣瓶排架（5 支）
  g.fillStyle='#0f172a';g.fillRect(10,-10,11,20);
  for(let j=0;j<5;j++){const yy=-8+j*4;
   g.fillStyle='#facc15';g.fillRect(11.5,yy,7.5,2.6);
   g.fillStyle='#22c55e';g.fillRect(18.5,yy,1.6,2.6)}
  g.fillStyle='#94a3b8';g.fillRect(-2,4,10,6);
 }else if(k==='rehab'){
  // 後勤照護區：紫藍色遮陽帳篷＋摺疊椅＋飲水桶＋旋轉噴霧降溫扇
  g.fillStyle='#5b21b6';scRR(g,-23,-13,34,26,3);g.fill();
  g.fillStyle='#7c3aed';scRR(g,-21,-11,30,22,2);g.fill();
  g.strokeStyle='rgba(233,213,255,.45)';g.lineWidth=1;
  g.beginPath();g.moveTo(-21,0);g.lineTo(9,0);g.moveTo(-6,-11);g.lineTo(-6,11);g.stroke();
  // 摺疊椅與飲水機桶
  g.fillStyle='#cbd5e1';for(let j=0;j<3;j++){g.fillRect(-18+j*8,-8,5,4);g.fillRect(-18+j*8,4,5,4)}
  g.fillStyle='#38bdf8';g.beginPath();g.arc(15,-6,4,0,TAU);g.fill();g.fillStyle='#fb923c';g.beginPath();g.arc(15,4,3.5,0,TAU);g.fill();
  // 降溫水霧風扇
  g.fillStyle='#1e293b';g.beginPath();g.arc(15,10,4.5,0,TAU);g.fill();
  g.strokeStyle='#bae6fd';g.lineWidth=1.1;g.beginPath();
  for(let j=0;j<3;j++){const a=T*11+j*TAU/3;g.moveTo(15,10);g.lineTo(15+Math.cos(a)*3.8,10+Math.sin(a)*3.8)}g.stroke();
 }else if(k==='triage'){
  // 檢傷站：紅／黃／綠／黑灰 START 四色帆布墊＋前端檢傷報到桌紅十字
  g.fillStyle='#1f2937';scRR(g,-24,-13,48,26,3);g.fill();
  const cols=['#dc2626','#eab308','#16a34a','#4b5563'];
  for(let j=0;j<4;j++){g.fillStyle=cols[j];g.fillRect(-21+j*10.8,-5,9.6,16);
   g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=.8;g.strokeRect(-21+j*10.8,-5,9.6,16)}
  // 檢傷報到桌與紅十字
  g.fillStyle='#f8fafc';scRR(g,-18,-12,36,5.5,1.5);g.fill();
  g.fillStyle='#dc2626';g.fillRect(-1.2,-11.5,2.4,4.5);g.fillRect(-2.5,-10.2,5,2);
 }else if(k==='treat'){
  // 醫療站：白色醫療帳篷＋屋頂翡翠綠／紅十字＋側邊雙擔架床＋生理監視器綠燈
  g.fillStyle='#059669';scRR(g,-23,-13,34,26,3);g.fill();
  g.fillStyle='#f1f5f9';scRR(g,-21,-11,30,22,2);g.fill();
  // 醫療紅十字
  g.fillStyle='#dc2626';g.fillRect(-8.5,-6.5,5,13);g.fillRect(-12.5,-2.5,13,5);
  // 雙擔架床（右側開放區）
  g.fillStyle='#334155';scRR(g,12,-11,11,22,2);g.fill();
  g.fillStyle='#cbd5e1';g.fillRect(13.5,-9,8,8);g.fillRect(13.5,1,8,8);
  g.fillStyle='#10b981';g.fillRect(14.5,-7,6,2);g.fillRect(14.5,3,6,2);
  if((T*2.5)%1<.5){g.fillStyle='#4ade80';g.beginPath();g.arc(20,-10,1.5,0,TAU);g.fill()}
 }else if(k==='fwd'){
  // 前進指揮所：戰術地墊＋行動管制白板＋備用氣瓶束（數量對應 B.fwd.stock）
  g.fillStyle='#134e4a';scRR(g,-20,-11,40,22,3);g.fill();
  g.strokeStyle='#5eead4';g.lineWidth=1.2;scRR(g,-20,-11,40,22,3);g.stroke();
  // 管制白板
  g.fillStyle='#f1f5f9';g.fillRect(-17,-8,14,10);
  g.fillStyle='#0f172a';g.fillRect(-15,-6,10,1.5);g.fillRect(-15,-3,8,1.5);g.fillRect(-15,0,9,1.5);
  // 備用 SCBA 氣瓶束
  const nCyl=B&&B.st&&B.st.air?6:B&&B.fwd?Math.max(0,Math.min(6,B.fwd.stock)):4;
  for(let j=0;j<nCyl;j++){const r=j%3,cl2=Math.floor(j/3);
   g.fillStyle='#facc15';g.beginPath();g.arc(3+r*5.5,-5+cl2*7,2.2,0,TAU);g.fill();
   g.fillStyle='#22c55e';g.beginPath();g.arc(3+r*5.5,-5+cl2*7,.8,0,TAU);g.fill()}
  // 無線電桌
  g.fillStyle='#38bdf8';g.fillRect(-15,4,10,4);
 }else if(k==='media'){
  // 聯訪處：黃黑警戒線圍欄＋深藍新聞背板＋講台麥克風＋兩具攝影機三腳架
  g.fillStyle='#1e293b';scRR(g,-23,-13,46,26,3);g.fill();
  g.strokeStyle='#facc15';g.lineWidth=1.4;g.setLineDash([4,4]);g.strokeRect(-22,-12,44,24);g.setLineDash([]);
  // 新聞發布背板
  g.fillStyle='#1d4ed8';g.fillRect(-19,-10,38,5);g.fillStyle='#93c5fd';g.fillRect(-15,-8.5,30,2);
  // 講台與麥克風
  g.fillStyle='#94a3b8';scRR(g,-5,-3,10,6,1.5);g.fill();
  g.fillStyle='#f8fafc';g.beginPath();g.arc(0,-1,1.3,0,TAU);g.fill();
  // 攝影機與閃光指示
  for(const cx2 of[-11,11]){g.fillStyle='#475569';g.fillRect(cx2-3,5,6,5);g.fillStyle='#0f172a';g.fillRect(cx2-1.2,2.5,2.4,3);
   if((T*3+cx2)%1<.25){g.fillStyle='#fef08a';g.beginPath();g.arc(cx2,2,1.6,0,TAU);g.fill()}}
 }else{
  g.fillStyle='#9d9a92';scRR(g,-14,-10,28,20,3);g.fill()}
 g.restore()}
// ===== 2D 桶裝瓦斯鋼瓶繪製（室內待搬／過熱警告／人員搬運中／屋外已安全移出）=====
function tacGasCylDraw(g,x,y,sc,state,T){
 g.save();g.translate(x,y);g.scale(sc,sc);
 if(state==='hot'||state==='room'){
  const pul=.5+.5*Math.sin(T*(state==='hot'?9:4));
  g.strokeStyle=state==='hot'?'rgba(239,68,68,'+(.55+.4*pul).toFixed(2)+')':'rgba(245,158,11,'+(.45+.35*pul).toFixed(2)+')';
  g.lineWidth=state==='hot'?2.4:1.8;g.beginPath();g.arc(0,0,11+pul*2.5,0,TAU);g.stroke()}
 else if(state==='safe'){
  g.fillStyle='rgba(22,163,74,.24)';g.beginPath();g.arc(0,0,13,0,TAU);g.fill();
  g.strokeStyle='#4ade80';g.lineWidth=1.5;g.beginPath();g.arc(0,0,13,0,TAU);g.stroke()}
 // 鋼瓶主體（台灣常見灰色桶裝瓦斯）
 g.fillStyle='#9ca3af';scRR(g,-5.5,-7,11,15,4.5);g.fill();
 g.fillStyle='#d1d5db';g.fillRect(-3.5,-4,2.5,9); // 金屬高光
 g.strokeStyle='#374151';g.lineWidth=1;scRR(g,-5.5,-7,11,15,4.5);g.stroke();
 // 護圈與紅色閥門
 g.fillStyle='#4b5563';scRR(g,-4,-9.5,8,3.2,1.2);g.fill();
 g.fillStyle=state==='safe'?'#22c55e':'#ef4444';g.beginPath();g.arc(0,-8,2,0,TAU);g.fill();
 // 底部標籤
 if(state!=='carry'){
  g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='top';
  const lb=state==='safe'?'✓ 瓦斯已移出':state==='hot'?'🔥瓦斯過熱':'瓦斯桶';
  const tw=g.measureText(lb).width+6;
  g.fillStyle='rgba(16,16,14,.84)';scRR(g,-tw/2,10,tw,12,2.5);g.fill();
  g.fillStyle=state==='safe'?'#4ade80':state==='hot'?'#ff6a5a':'#fbbf24';
  g.fillText(lb,0,11)}
 g.restore()}
