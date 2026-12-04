// 戰術指揮：精神急症 2D 俯視圖繪製（患者三軸狀態、敵意／沉默激化／安撫三類家屬、自主警戒／昇階／CIT 員警、衛生局公衛護理師與兩段式引導標記）
'use strict';

function tacPsychBubble(g,x,y,txt,bg,fg,bd){
 if(!txt)return;
 g.save();
 g.font='600 10px '+FONT;
 const maxW=175;
 let s=String(txt);
 if(g.measureText(s).width>maxW){
  while(s.length>6&&g.measureText(s+'…').width>maxW)s=s.slice(0,-1);
  s+='…'}
 const w=g.measureText(s).width+12,h=17,bx=x-w/2,by=y-h-7;
 g.fillStyle=bg||'rgba(250,248,240,.94)';
 scRR(g,bx,by,w,h,5);g.fill();
 if(bd){g.strokeStyle=bd;g.lineWidth=1;g.stroke()}
 g.beginPath();g.moveTo(x-4,by+h);g.lineTo(x+4,by+h);g.lineTo(x,by+h+5);g.fill();
 g.fillStyle=fg||'#14161a';
 g.textAlign='center';g.textBaseline='middle';
 g.fillText(s,x,by+h/2+.5);
 g.restore()}

function tacPsychDrawPatrol(g,x,y,r,ang,beh,T){
 const L=typeof TAC_POL_LOOK!=='undefined'&&TAC_POL_LOOK.patrol?TAC_POL_LOOK.patrol:{body:'#1e3a8a',vest:'#c3e23a',head:'#172554',visor:'#0b1226'};
 g.save();
 for(let i=0;i<2;i++){
  const lat=(i===0?-1:1)*r*.92;
  const px=x+Math.cos(ang+Math.PI/2)*lat,py=y+Math.sin(ang+Math.PI/2)*lat;
  g.save();g.translate(px,py);g.rotate(ang);
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(1,1.4,r*1.15,r*.9,0,0,TAU);g.fill();
  g.fillStyle=L.body;g.beginPath();g.ellipse(0,0,r*.82,r*1.12,0,0,TAU);g.fill();
  // 反光背心條紋
  g.fillStyle=beh==='escalate'?'#fb923c':beh==='deesc'?'#38bdf8':L.vest;
  g.fillRect(-r*.22,-r*.92,r*.28,r*1.84);
  // 警帽
  g.fillStyle=L.head;g.beginPath();g.arc(r*.1,0,r*.56,0,TAU);g.fill();
  g.fillStyle=L.visor;g.fillRect(r*.36,-r*.3,r*.28,r*.6);
  g.restore()}
 // 昇階員警橘紅警示光暈
 if(beh==='escalate'){
  const pul=.45+.35*Math.sin(T*7);
  g.strokeStyle='rgba(249,115,22,'+pul.toFixed(2)+')';g.lineWidth=1.6;
  g.beginPath();g.arc(x,y,r*2.45,0,TAU);g.stroke()}
 else if(beh==='deesc'){
  g.strokeStyle='rgba(56,189,248,.55)';g.lineWidth=1.3;
  g.beginPath();g.arc(x,y,r*2.25,0,TAU);g.stroke()}
 g.restore()}

function tacPsychDrawNurse(g,x,y,r,ang){
 g.save();g.translate(x,y);g.rotate(ang||0);
 g.fillStyle='rgba(0,0,0,.32)';g.beginPath();g.ellipse(1,1.3,r*1.1,r*.88,0,0,TAU);g.fill();
 // 白色醫療袍＋水藍背心
 g.fillStyle='#f8fafc';g.beginPath();g.ellipse(0,0,r*.82,r*1.14,0,0,TAU);g.fill();
 g.fillStyle='#0d9488';g.fillRect(-r*.28,-r*.85,r*.36,r*1.7);
 // 醫療十字標記
 g.fillStyle='#ffffff';g.fillRect(-r*.16,-r*.28,r*.12,r*.56);g.fillRect(-r*.38,-r*.06,r*.56,r*.12);
 // 頭部
 g.fillStyle='#334155';g.beginPath();g.arc(r*.12,0,r*.54,0,TAU);g.fill();
 g.restore()}

function tacPsychDrawGuideRing(g,x,y,rad,selected,T){
 g.save();
 const pul=.55+.45*Math.sin(T*8);
 g.strokeStyle=selected?'#22d3ee':'rgba(250,204,21,'+pul.toFixed(2)+')';
 g.lineWidth=selected?2.4:1.6;
 g.setLineDash(selected?[]:[4,3]);
 g.beginPath();g.arc(x,y,rad+(selected?2:pul*2.5),0,TAU);g.stroke();
 g.setLineDash([]);
 if(selected){
  g.font='700 9px '+FONT;const tx='✓ 引導對象';const tw=g.measureText(tx).width+8;
  g.fillStyle='rgba(8,51,68,.92)';scRR(g,x-tw/2,y+rad+3,tw,13,3);g.fill();
  g.strokeStyle='#22d3ee';g.lineWidth=.9;g.stroke();
  g.fillStyle='#a5f3fc';g.textAlign='center';g.textBaseline='middle';g.fillText(tx,x,y+rad+9.5)}
 g.restore()}

function tacPsychOverlay(g,G,B,vf,T){
 const P=B.psych;if(!P)return;
 const toPx=(gx,gy)=>[G.bx+gx*G.t,G.by+gy*G.t];
 const r=Math.max(4.4,Math.min(7.4,G.t*.065));
 const pat=P.pat;
 const patOnFloor=pat&&pat.f===vf&&pat.state!=='boarded';
 const patPt=patOnFloor?toPx(pat.vgx,pat.vgy):null;
 const guideMode=TAC.ord==='guide'&&P.phase!=='rtf'&&!P.transported;
 const isSel=(kind,id)=>!!(TAC.guideTgt&&TAC.guideTgt.kind===kind&&String(TAC.guideTgt.id)===String(id));

 // 1) 若處於「引導移動」第 2 步（已選對象），在到達側道路顯示屋外安全區提示
 if(guideMode&&TAC.guideTgt){
  const sd=B.arr||'s',bd=G.band&&G.band[sd];
  if(bd){
   g.save();
   const pul=.45+.35*Math.sin(T*6);
   g.strokeStyle='rgba(52,211,153,'+pul.toFixed(2)+')';g.lineWidth=2;g.setLineDash([6,4]);
   g.strokeRect(bd[0]+3,bd[1]+3,bd[2]-6,bd[3]-6);g.setLineDash([]);
   const lb=TAC.guideTgt.kind==='pat'?'點此引導患者自願步出上救護車':'點此將【'+TAC.guideTgt.label+'】引導至屋外安全區';
   g.font='700 10px '+FONT;const tw=g.measureText(lb).width+14;
   const cx=bd[0]+bd[2]/2,cy=bd[1]+bd[3]/2;
   g.fillStyle='rgba(6,78,59,.9)';scRR(g,cx-tw/2,cy-9,tw,18,5);g.fill();
   g.fillStyle='#a7f3d0';g.textAlign='center';g.textBaseline='middle';g.fillText(lb,cx,cy);
   g.restore()}}

 // 2) 家屬（1～3 人：敵意爭吵／激化沉默／安撫陪伴）
 for(const f of P.fams){
  if(f.f!==vf)continue;
  const [fx,fy]=toPx(f.vgx,f.vgy);
  const meta=TAC_PSYCH_FAM_META[f.type]||TAC_PSYCH_FAM_META.soothe;
  const near=patOnFloor&&tacPsychSameOrAdj(B,f,pat)>0&&P.phase!=='rtf';
  // 家屬與患者互動連線（敵意鋸齒紅線／激化沉默虛線緊盯／安撫柔和綠線）
  if(near&&patPt){
   g.save();
   if(f.type==='hostile'){
    g.strokeStyle='rgba(239,68,68,.75)';g.lineWidth=1.6;
    g.beginPath();
    const segs=5;
    for(let i=0;i<=segs;i++){
     const u=i/segs,mx=fx+(patPt[0]-fx)*u,my=fy+(patPt[1]-fy)*u;
     const off=(i>0&&i<segs)?((i%2?1:-1)*3.5*Math.sin(T*14+i)):0;
     if(i===0)g.moveTo(mx,my);else g.lineTo(mx+off,my-off)}
    g.stroke()}
   else if(f.type==='agitate'){
    // 激化型家屬：無聲緊盯施壓視線＋脈動琥珀壓力環（絕不畫對話泡泡）
    const pul=.4+.4*Math.sin(T*5+f.id);
    g.strokeStyle='rgba(245,158,11,'+pul.toFixed(2)+')';g.lineWidth=1.5;g.setLineDash([3,4]);
    g.beginPath();g.moveTo(fx,fy);g.lineTo(patPt[0],patPt[1]);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(245,158,11,'+(.12+.1*pul).toFixed(2)+')';
    g.beginPath();g.arc(fx,fy,r*2.4+pul*3,0,TAU);g.fill()}
   else if(f.type==='soothe'){
    g.strokeStyle='rgba(52,211,153,.65)';g.lineWidth=1.4;
    g.beginPath();g.moveTo(fx,fy);g.lineTo(patPt[0],patPt[1]);g.stroke()}
   g.restore()}
  // 家屬圓環與人物俯視
  g.save();
  g.strokeStyle=meta.col;g.lineWidth=1.6;
  g.beginPath();g.arc(fx,fy,r*1.65,0,TAU);g.stroke();
  g.restore();
  const coat=f.type==='hostile'?'#991b1b':f.type==='agitate'?'#92400e':'#047857';
  tacVicDraw(g,fx,fy,r*.92,f.ang||0,{pose:'stand',coat,wave:f.type==='hostile'&&near,seed:f.seed||31,T});
  // 標籤
  g.save();
  const lbl=(f.type==='hostile'?'敵意':f.type==='agitate'?'激化(沉默)':'安撫')+'・'+f.nm;
  g.font='600 9px '+FONT;const tw=g.measureText(lbl).width+8;
  g.fillStyle='rgba(15,18,24,.84)';scRR(g,fx-tw/2,fy+r*1.8,tw,12.5,3);g.fill();
  g.fillStyle=meta.col;g.textAlign='center';g.textBaseline='middle';g.fillText(lbl,fx,fy+r*1.8+6.3);
  g.restore();
  // 僅敵意型與安撫型會說話；激化型家屬（agitate）嚴格不顯示任何對話泡泡
  if(f.type!=='agitate'&&f.speech&&f.speechT>0){
   tacPsychBubble(g,fx,fy-r*1.6,f.speech,f.type==='hostile'?'rgba(127,29,29,.94)':'rgba(6,78,59,.92)','#f8fafc',meta.col)}
  // 引導互動圈與命中框
  if(P.phase!=='rtf'&&!P.transported){
   const sel=isSel('fam',f.id);
   if(guideMode&&(!TAC.guideTgt||sel))tacPsychDrawGuideRing(g,fx,fy,r*2.2,sel,T);
   TAC.hits.unshift({t:'psychAct',kind:'fam',id:f.id,label:f.nm+'（'+meta.nm+'）',f:f.f,c:f.c,x:fx-r*2.5,y:fy-r*2.5,w:r*5,h:r*5})}}

 // 3) 自主警力（在 RTF 暴力爆發期間交由 tac-rtf-draw.js 繪製，避免重疊）
 if(P.phase!=='rtf'){
  for(const p of P.pol){
   if(p.f!==vf)continue;
   const [px,py]=toPx(p.vgx,p.vgy);
   const pm=TAC_PSYCH_POL_META[p.behavior]||TAC_PSYCH_POL_META.watch;
   tacPsychDrawPatrol(g,px,py,r*.92,p.ang||0,p.behavior,T);
   g.save();
   const plb=p.cs+'·'+(p.behavior==='escalate'?'⚠昇階':p.behavior==='deesc'?'CIT降階':'警戒');
   g.font='600 9px '+FONT;const tw=g.measureText(plb).width+8;
   g.fillStyle='rgba(15,23,42,.88)';scRR(g,px-tw/2,py+r*1.9,tw,12.5,3);g.fill();
   g.fillStyle=pm.col;g.textAlign='center';g.textBaseline='middle';g.fillText(plb,px,py+r*1.9+6.3);
   g.restore();
   if(p.speech&&p.speechT>0){
    tacPsychBubble(g,px,py-r*1.9,p.speech,p.behavior==='escalate'?'rgba(154,52,18,.94)':'rgba(30,58,138,.92)','#f8fafc',pm.col)}
   if(!P.transported){
    const sel=isSel('pol',p.id);
    if(guideMode&&(!TAC.guideTgt||sel))tacPsychDrawGuideRing(g,px,py,r*2.5,sel,T);
    TAC.hits.unshift({t:'psychAct',kind:'pol',id:p.id,label:p.cs+'（'+pm.nm+'）',f:p.f,c:p.c,x:px-r*2.8,y:py-r*2.6,w:r*5.6,h:r*5.2})}}}

 // 4) 衛生局公衛護理師
 if(P.health&&P.health.f===vf){
  const h=P.health,[hx,hy]=toPx(h.vgx,h.vgy);
  tacPsychDrawNurse(g,hx,hy,r*.95,h.ang||0);
  g.save();
  const hlb='衛生局公衛師';
  g.font='600 9px '+FONT;const tw=g.measureText(hlb).width+8;
  g.fillStyle='rgba(17,94,89,.9)';scRR(g,hx-tw/2,hy+r*1.8,tw,12.5,3);g.fill();
  g.fillStyle='#ccfbf1';g.textAlign='center';g.textBaseline='middle';g.fillText(hlb,hx,hy+r*1.8+6.3);
  g.restore();
  if(h.speech&&h.speechT>0){
   tacPsychBubble(g,hx,hy-r*1.8,h.speech,'rgba(17,94,89,.94)','#f0fdfa','#2dd4bf')}}

 // 5) 精神急症患者（RTF 壓制中交由 tac-rtf-draw.js 繪製武裝／暴力目標，解除或平時在此繪製）
 if(patOnFloor&&P.phase!=='rtf'){
  const [px,py]=patPt;
  const emoCol=P.emo>=75?'#ef4444':P.emo>=46?'#f59e0b':'#34d399';
  const pul=.5+.5*Math.sin(T*(P.viol>=70?10:4.5));
  g.save();
  // 情緒外環
  g.fillStyle=P.emo>=75?'rgba(239,68,68,.18)':P.emo>=46?'rgba(245,158,11,.15)':'rgba(52,211,153,.14)';
  g.beginPath();g.arc(px,py,r*(2.2+pul*.35),0,TAU);g.fill();
  g.strokeStyle=emoCol;g.lineWidth=2;
  g.beginPath();g.arc(px,py,r*1.9,0,TAU);g.stroke();
  // 高暴力傾向脈衝警示
  if(P.viol>=68&&pat.state!=='cuffed'&&pat.state!=='restrained'){
   g.strokeStyle='rgba(248,113,113,'+(.5+.45*pul).toFixed(2)+')';g.lineWidth=1.8;g.setLineDash([4,3]);
   g.beginPath();g.arc(px,py,r*(2.65+pul*.45),0,TAU);g.stroke();g.setLineDash([])}
  g.restore();

  // 人物俯視姿態
  const pose=pat.state==='restrained'?'carry':pat.state==='cuffed'?'crouch':'stand';
  const walk=pat.state==='walking'?Math.sin(T*10):0;
  tacVicDraw(g,px,py,r*1.1,pat.ang||0,{pose,walk,wave:P.emo>=70&&pat.state==='agitated',coat:'#7c3aed',seed:pat.seed||13,T});

  // 上銬標記（警方交接後）
  if(pat.state==='cuffed'){
   g.save();
   g.strokeStyle='#e2e8f0';g.lineWidth=1.8;
   g.beginPath();g.arc(px-3.5,py+1,3,0,TAU);g.arc(px+3.5,py+1,3,0,TAU);g.stroke();
   g.restore()}
  // 低認知混淆標記
  if(P.cog<45&&pat.state!=='restrained'&&pat.state!=='cuffed'){
   g.save();g.fillStyle='#c084fc';g.font='700 11px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText('?',px+r*1.7,py-r*1.6);g.restore()}

  // 患者上方三參數迷你指示條（情／認／暴）
  g.save();
  const bw=48,bx=px-bw/2,by=py-r*2.4-21;
  g.fillStyle='rgba(12,14,18,.88)';scRR(g,bx-3,by-2,bw+6,21,3);g.fill();
  g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=.8;g.stroke();
  const bars=[
   ['情',P.emo,P.emo>=75?'#ef4444':P.emo>=46?'#f59e0b':'#34d399'],
   ['認',P.cog,P.cog>=45?'#38bdf8':'#c084fc'],
   ['暴',P.viol,P.viol>=75?'#ef4444':P.viol>=45?'#f97316':'#94a3b8']
  ];
  g.font='600 7.5px '+FONT;g.textAlign='left';g.textBaseline='middle';
  for(let i=0;i<3;i++){
   const y0=by+3+i*6;
   g.fillStyle='#cbd5e1';g.fillText(bars[i][0],bx,y0);
   g.fillStyle='rgba(255,255,255,.12)';g.fillRect(bx+11,y0-2,bw-12,3.6);
   g.fillStyle=bars[i][2];g.fillRect(bx+11,y0-2,Math.max(1,(bw-12)*Math.max(0,Math.min(1,bars[i][1]/100))),3.6)}
  g.restore();

  // 患者狀態標籤
  g.save();
  const stTxt=pat.state==='cuffed'?'🔒警方已上銬・待約束':pat.state==='restrained'?'擔架保護約束中':pat.state==='walking'?'自願步出就醫':P.assessed?(P.cog>=45&&!P.legalMet?'患者(可自願)':'患者(需約束)'):'精神急症患者';
  g.font='700 9.5px '+FONT;const tw=g.measureText(stTxt).width+10;
  g.fillStyle=pat.state==='cuffed'?'rgba(30,58,138,.94)':'rgba(15,18,24,.88)';
  scRR(g,px-tw/2,py+r*2.1,tw,13.5,3);g.fill();
  g.fillStyle=pat.state==='cuffed'?'#93c5fd':emoCol;
  g.textAlign='center';g.textBaseline='middle';g.fillText(stTxt,px,py+r*2.1+6.8);
  g.restore();

  if(pat.speech&&pat.speechT>0){
   tacPsychBubble(g,px,by-2,pat.speech,'rgba(30,27,75,.94)','#f8fafc',emoCol)}

  if(!P.transported){
   const sel=isSel('pat','0');
   if(guideMode&&(!TAC.guideTgt||sel))tacPsychDrawGuideRing(g,px,py,r*2.6,sel,T);
   TAC.hits.unshift({t:'psychAct',kind:'pat',id:'0',label:'精神急症患者',f:pat.f,c:pat.c,x:px-r*2.8,y:py-r*2.8,w:r*5.6,h:r*5.6})}}}
