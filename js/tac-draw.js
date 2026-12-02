// 戰術指揮：畫面繪製（版面幾何、車輛停放、人員、水帶、建物與場景）
'use strict';
// 版面：左側樓層選擇列；建物平面置中，四周依現場地圖畫出道路、鄰棟或水域
function tacGeo(B){
 const L=B.L,sx=8,sw=146,top=28,ax=sx+sw+16,ay=top,aw=tW-ax-8,ah=tH-ay-6,m={};
 for(const s of TAC_SIDES)m[s]=B.sd[s].road?(B.sd[s].big?116:72):30; // 道路：外側兩排車位（窄路一排）、內側一條人員待命通道
 const t=Math.max(34,Math.min(170,(aw-m.w-m.e-20)/L.GW,(ah-m.n-m.s-20)/L.GH));
 const bw=t*L.GW,bh=t*L.GH;
 const bx=ax+m.w+10+Math.max(0,(aw-m.w-m.e-20-bw)/2),by=ay+m.n+10+Math.max(0,(ah-m.n-m.s-20-bh)/2);
 const band={n:[ax,by-10-m.n,aw,m.n],s:[ax,by+bh+10,aw,m.s],w:[bx-10-m.w,ay,m.w,ah],e:[bx+bw+10,ay,m.e,ah]};
 const sh=Math.max(16,Math.min(50,(tH-top-30)/(B.F+1)));
 // 車輛比例尺（px／公尺）：消防車與現場車輛共用，依每格代表的公尺數與各側可停長度取最小，上限 16
 const mpu=(B.park&&B.park.mpu)||4.5,vs=Math.max(4,Math.min(16,(bw+20)/(L.GW*mpu+16),(bh+20)/(L.GH*mpu+16)));TAC.vs=vs;
 return{t,bx,by,bw,bh,band,sx,sw,sh,L,vs,
  r:c=>{const n=L.N[c];return[bx+n.gx*t,by+n.gy*t,n.gw*t,n.gh*t]},
  ctr:c=>{const n=L.N[c];return[bx+(n.gx+n.gw/2)*t,by+(n.cy!==undefined?n.cy:n.gy+n.gh/2)*t]},
  fy:f=>top+(B.F-f)*sh}}
// 入口門的位置（依格局）
function tacDoor(G,s){const d=G.L.door[s]||[0,0];return[G.bx+d[0]*G.t,G.by+d[1]*G.t]}
// 某個入口的位置（固定架梯出入口為窗口位置；店面鐵捲門、車道入口有自己的位置）
function tacEDoor(G,e){if(e&&e.isLad)return tacWinPt(G,e.c,e.side);if(!e.pt)return tacDoor(G,e.side);return[G.bx+e.pt[0]*G.t,G.by+e.pt[1]*G.t]}
// 屋外人員在某側的站位（沿外牆排開）
function tacStage(G,s,i,B){
 if(B&&B.rtf){
  const cr=tacCorners(G,B.arr)[0];
  if(cr)return[cr[0]+14+(i%3)*18,cr[1]+30+Math.floor(i/3)*16]}
 const d=tacDoor(G,s),a=34+(i%8)*36,b=0;
 return s==='n'?[d[0]+a,G.by-22-b]:s==='s'?[d[0]+a,G.by+G.bh+22+b]:s==='w'?[G.bx-22-b,d[1]+a-G.t*.9]:[G.bx+G.bw+22+b,d[1]+a-G.t*.9]}
// ===== 車輛停放（繪製） =====
// 依模擬端的停放模型（tacParkModel，以公尺計）換算到畫面：每側道路段的長度對應該側可停長度
function tacParkPlan(inc,B,G){
 const P=B.park||(B.park=tacParkModel(inc,B)),bd=G.band,cars=[],off=[],edge={};
 const seg={n:[bd.w[0]+bd.w[2],bd.e[0]],s:[bd.w[0]+bd.w[2],bd.e[0]],w:[bd.n[1]+bd.n[3],bd.s[1]],e:[bd.n[1]+bd.n[3],bd.s[1]]};
 const VS=G.vs,o0=2.5*VS/2+4,dr=2.5*VS+6,rowC=(s,r)=>{const b=bd[s];return s==='n'?b[1]+o0+r*dr:s==='s'?b[1]+b[3]-o0-r*dr:s==='w'?b[0]+o0+r*dr:b[0]+b[2]-o0-r*dr};
 for(const s of TAC_SIDES)edge[s]=s==='n'?[seg.n[1]-30,rowC('n',0)]:s==='s'?[seg.s[1]-30,rowC('s',0)]:s==='w'?[rowC('w',0),seg.w[1]-14]:[rowC('e',0),seg.e[1]-14];
 for(const u of onScene(inc)){if(u.st!=='work')continue;const sl=P.slots[u.id];if(!sl)continue;
  // 高危攻擊（RTF）：消防與救護車輛統一停於外圍畫面外，建物周邊道路由警車與特勤廂型車進駐戒護
  if(sl.off||B.rtf){off.push({u,s:sl.s});continue}
  const s=sl.s,[A,Z]=seg[s],ppm=(Z-A)/P.front[s],hz=s==='n'||s==='s',m=(A+Z)/2+sl.o*ppm,cc=rowC(s,sl.row);
  cars.push({u,s,ghost:sl.ghost,len:sl.len*VS,wid:(TAC_VWID[u.code]||2.5)*VS,vert:!hz,x:hz?m:cc,y:hz?cc:m,hp:hz?[m,cc]:[cc,m]})}
 return{cars,off,edge}}
// 建物四角的路口：放站點帳篷（車輛不會停在那裡）；抵達側兩角優先
function tacCorners(G,side){
 const B4=G.band,rc=(v,h)=>[B4[v][0],B4[h][1],B4[v][2],B4[h][3]];
 const all={nw:rc('w','n'),ne:rc('e','n'),sw:rc('w','s'),se:rc('e','s')};
 const ord={n:['nw','ne','sw','se'],s:['sw','se','nw','ne'],e:['ne','se','nw','sw'],w:['nw','sw','ne','se']}[side];
 return ord.map(k=>all[k])}
// 家具：依房間用途畫，固定種子讓每次畫的位置一樣
// 挑空與電扶梯：中央開口（看得到下層）＋兩道交錯的電扶梯
function tacAtr(g,r,top){
 const[x,y,w,h]=r,p=Math.min(w,h)*.14;
 g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+p,y+p,w-2*p,h-2*p);
 g.strokeStyle='rgba(200,200,190,.5)';g.lineWidth=1.5;g.setLineDash([4,3]);g.strokeRect(x+p,y+p,w-2*p,h-2*p);g.setLineDash([]);
 for(let k=0;k<2;k++){const ex=x+w*(.32+k*.22),ew=w*.12;g.fillStyle='#3d3a35';g.fillRect(ex,y+h*.22,ew,h*.56);
  g.strokeStyle='rgba(220,215,200,.35)';g.lineWidth=1;for(let yy=y+h*.25;yy<y+h*.76;yy+=5){g.beginPath();g.moveTo(ex+1,yy);g.lineTo(ex+ew-1,yy);g.stroke()}
  g.fillStyle='rgba(236,234,227,.6)';g.font='10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(k?'▼':'▲',ex+ew/2,y+h*.17)}
 g.fillStyle='rgba(236,234,227,.55)';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText(top?'挑空（頂層）':'挑空・電扶梯',x+w/2,y+h-3)}
// 焦炭家具殘骸（char >= 0.62 時繪製：焦黑扭曲骨架、碎裂炭塊、灰燼）
function tacFurnWreck(g,r,kind,seed,ch){
 let sd=seed*7919+31337;const rnd=()=>((sd=(sd*9301+49297)%233280)/233280);
 const[x,y,w,h]=r,u=Math.min(w,h),p=u*.1,a=Math.min(1,.65+ch*.35);
 const cChar='rgba(20,17,15,'+a.toFixed(2)+')',cRib='rgba(66,60,54,'+(.55+ch*.3).toFixed(2)+')',cAsh='rgba(145,140,132,'+(.22+ch*.2).toFixed(2)+')';
 const heap=(cx,cy,rx,ry)=>{g.fillStyle=cChar;g.beginPath();g.ellipse(cx,cy,rx,ry,rnd()*3,0,TAU);g.fill();
  g.fillStyle=cAsh;g.beginPath();g.ellipse(cx+rx*.15,cy-ry*.1,rx*.45,ry*.4,rnd()*2,0,TAU);g.fill()};
 g.save();
 if(kind==='bed'||kind==='ward'||kind==='care'||kind==='bunk'){
  const n2=kind==='bed'?1:Math.max(2,Math.min(3,Math.floor(w/(u*.36))));
  for(let i=0;i<n2;i++){const bw=n2===1?u*.36:(w-2*p)/n2*.62,bh=n2===1?u*.5:h*.34;
   const bx=n2===1?(rnd()<.5?x+p:x+w-p-bw):x+p+i*(w-2*p)/n2,by=y+p;
   heap(bx+bw*.5,by+bh*.55,bw*.48,bh*.42);
   g.strokeStyle=cRib;g.lineWidth=1.1;g.strokeRect(bx,by,bw,bh);
   // 外露焦黑床架彈簧與橫條
   g.beginPath();for(let k=1;k<4;k++){const yy=by+bh*k/4;g.moveTo(bx+1,yy);g.lineTo(bx+bw-1,yy+(rnd()-.5)*2.5)}
   g.moveTo(bx+bw*.3,by+2);g.lineTo(bx+bw*.7,by+bh-2);g.stroke()}}
 else if(kind==='living'){
  // 塌陷焦黑沙發骨架＋焦碎茶几
  heap(x+p+w*.26,y+h-p-u*.12,w*.26,u*.12);
  g.strokeStyle=cRib;g.lineWidth=1.1;g.beginPath();
  g.moveTo(x+p,y+h-p-u*.2);g.lineTo(x+p+w*.48,y+h-p-u*.16);
  g.moveTo(x+p+u*.06,y+h-p-u*.52);g.lineTo(x+p+u*.16,y+h-p-u*.18);g.stroke();
  heap(x+w*.42,y+h*.52,w*.14,h*.09);
  for(let k=0;k<5;k++){g.fillStyle=cChar;g.fillRect(x+p+rnd()*(w-2*p),y+p+rnd()*(h-2*p),3+rnd()*5,1.8)}}
 else if(kind==='kitchen'){
  g.fillStyle=cChar;g.fillRect(x+p,y+p,w-2*p,u*.14);g.fillRect(x+p,y+p,u*.14,h*.55);
  g.strokeStyle=cRib;g.lineWidth=1;g.strokeRect(x+p,y+p,w-2*p,u*.14);
  for(let k=0;k<2;k++){g.strokeStyle='rgba(95,88,80,.55)';g.beginPath();g.arc(x+p+w*(.25+k*.22),y+p+u*.07,u*.05,0,TAU);g.stroke()}
  heap(x+w*.58,y+h*.62,u*.16,u*.14)}
 else if(kind==='office'||kind==='clinic'||kind==='act'||kind==='nurse'){
  const nx=Math.max(1,Math.floor(w/(u*.48))),ny=Math.max(1,Math.floor(h/(u*.48)));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const dx=x+p+i*(w-2*p)/nx,dy=y+p+j*(h-2*p)/ny,dw=(w-2*p)/nx*.58,dh=(h-2*p)/ny*.34;
   g.save();g.translate(dx+dw/2,dy+dh/2);g.rotate((rnd()-.5)*.28);
   g.fillStyle=cChar;g.fillRect(-dw/2,-dh/2,dw,dh);g.strokeStyle=cRib;g.lineWidth=1;g.strokeRect(-dw/2,-dh/2,dw,dh);g.restore();
   if(rnd()<.7)heap(dx+dw*.4,dy+dh+u*.06,u*.06,u*.04)}}
 else if(kind==='shelf'||kind==='rack'||kind==='ware'||kind==='store'||kind==='shop'||kind==='stall'||kind==='dock'||kind==='food'){
  const n2=Math.max(2,Math.min(5,Math.floor(h/(u*.3))));
  for(let i=0;i<n2;i++){const sy=y+p+i*(h-2*p)/n2,tilt=(rnd()-.5)*4;
   g.strokeStyle=cRib;g.lineWidth=1.4;g.beginPath();g.moveTo(x+w*.12,sy);g.lineTo(x+w*.88,sy+tilt);g.stroke();
   heap(x+w*(.28+rnd()*.45),sy+tilt*.5,w*.18,u*.07)}}
 else if(kind==='park'){
  const VS=TAC.vs||8,n2=Math.max(2,Math.floor(w/(2.6*VS)));
  for(let i=0;i<n2;i++)if(rnd()<.75){const px=x+p+i*(w-2*p)/n2,cw=(w-2*p)/n2,cwid=Math.min(cw*.8,1.8*VS),clen=Math.min(h*.45,4.5*VS);
   tacCarDraw(g,px+cw/2,y+p+2+clen/2,clen,cwid,'#1c1a18',1,true);
   heap(px+cw/2,y+p+2+clen/2,cwid*.55,clen*.28)}}
 else if(kind==='shrine'){
  heap(x+w*.5,y+p+u*.12,w*.32,u*.12);g.strokeStyle=cRib;g.lineWidth=1.2;g.beginPath();g.moveTo(x+w*.18,y+p+u*.06);g.lineTo(x+w*.82,y+p+u*.2);g.stroke();
  heap(x+w*.48,y+h*.52,w*.2,u*.1)}
 else if(kind==='bath'){
  g.fillStyle='#212326';g.fillRect(x+p,y+p,w*.55,h*.3);g.strokeStyle=cRib;g.lineWidth=1;g.strokeRect(x+p,y+p,w*.55,h*.3);
  g.fillStyle='#2a2c30';g.beginPath();g.ellipse(x+w-p-u*.1,y+h-p-u*.13,u*.08,u*.12,0,0,TAU);g.fill()}
 else{
  // 機房／廠區機台／其他焦黑骨架與炭化殘骸
  g.fillStyle=cChar;g.fillRect(x+w*.14,y+h*.22,w*.44,h*.38);g.strokeStyle=cRib;g.lineWidth=1.2;g.strokeRect(x+w*.14,y+h*.22,w*.44,h*.38);
  for(let k=0;k<4;k++)heap(x+p+rnd()*(w-2*p),y+p+rnd()*(h-2*p),u*(.08+rnd()*.08),u*(.06+rnd()*.06))}
 g.restore()}
function tacFurn(g,r,kind,seed,dark,ch){
 if(ch>=.62&&kind!=='court'&&kind!=='lift'&&kind!=='pool'){tacFurnWreck(g,r,kind,seed,ch);return}
 let sd=seed*9301+49297;const rnd=()=>((sd=(sd*9301+49297)%233280)/233280);
 const[x,y,w,h]=r,u=Math.min(w,h),p=u*.1,sc=ch>=.25;
 const fc=dark?'#1a1714':sc?'#2b241d':'#4a443c',lc=dark?'#26221e':sc?'#3d332a':'#5e574d';
 const box=(a,b,c,d,col)=>{g.fillStyle=col||fc;g.fillRect(a,b,c,d);g.strokeStyle=lc;g.lineWidth=1;g.strokeRect(a,b,c,d)};
 if(kind==='bed'){const bw=u*.36,bh=u*.52,bx=rnd()<.5?x+p:x+w-p-bw;box(bx,y+p,bw,bh);g.fillStyle=dark||sc?fc:'#7b7468';g.fillRect(bx+bw*.1,y+p+bh*.05,bw*.8,bh*.16);box(bx+(bx<x+w/2?bw+p*.5:-p*1.8),y+p,p*1.3,p*1.3);
  if(w>u*1.3)box(x+w-p-u*.5,y+h-p-u*.18,u*.5,u*.18)}
 else if(kind==='living'){box(x+p,y+h-p-u*.2,w*.5,u*.2);box(x+p,y+h-p-u*.55,u*.2,u*.35);box(x+w*.3,y+h*.45,w*.22,h*.15);box(x+w-p-u*.08,y+h*.3,u*.08,h*.35)}
 else if(kind==='kitchen'){box(x+p,y+p,w-2*p,u*.16);box(x+p,y+p,u*.16,h*.6);g.fillStyle=fc;g.beginPath();g.arc(x+w*.6,y+h*.62,u*.14,0,TAU);g.fill();
  for(let k=0;k<3;k++){const a=k*2.1+.4;g.beginPath();g.arc(x+w*.6+Math.cos(a)*u*.22,y+h*.62+Math.sin(a)*u*.22,u*.04,0,TAU);g.fill()}}
 else if(kind==='bath'){box(x+p,y+p,w*.55,h*.3,dark||sc?fc:'#55606a');g.fillStyle=dark||sc?fc:'#6b7680';g.beginPath();g.ellipse(x+w-p-u*.1,y+h-p-u*.13,u*.08,u*.12,0,0,TAU);g.fill()}
 else if(kind==='store'||kind==='ware'||kind==='dock'){for(let k=0;k<(kind==='ware'?14:6);k++){const s2=u*(.12+rnd()*.1);box(x+p+rnd()*(w-2*p-s2),y+p+rnd()*(h-2*p-s2),s2,s2)}}
 else if(kind==='office'){const nx=Math.max(1,Math.floor(w/(u*.45))),ny=Math.max(1,Math.floor(h/(u*.45)));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const dx=x+p+i*(w-2*p)/nx,dy=y+p+j*(h-2*p)/ny;box(dx,dy,(w-2*p)/nx*.6,(h-2*p)/ny*.35);
   g.fillStyle=fc;g.beginPath();g.arc(dx+(w-2*p)/nx*.3,dy+(h-2*p)/ny*.55,u*.04,0,TAU);g.fill()}}
 else if(kind==='ward'){const n2=Math.max(2,Math.min(4,Math.floor(w/(u*.3))));
  for(let i=0;i<n2;i++){const bx=x+p+i*(w-2*p)/n2;box(bx,y+p,(w-2*p)/n2*.6,h*.32);g.fillStyle=dark||sc?fc:'#7b7468';g.fillRect(bx+2,y+p+2,(w-2*p)/n2*.6-4,h*.06)}
  g.strokeStyle=lc;g.setLineDash([3,3]);g.beginPath();g.moveTo(x+p,y+h*.45);g.lineTo(x+w-p,y+h*.45);g.stroke();g.setLineDash([])}
 else if(kind==='shelf'){const n2=Math.max(2,Math.floor(h/(u*.28)));for(let i=0;i<n2;i++)box(x+w*.12,y+p+i*(h-2*p)/n2,w*.76,u*.07)}
 else if(kind==='care')tacFurn(g,r,'ward',seed,dark,ch);
 else if(kind==='clinic'||kind==='act')tacFurn(g,r,'office',seed,dark,ch);
 else if(kind==='food')tacFurn(g,r,'stall',seed,dark,ch);
 else if(kind==='shrine'){box(x+w*.15,y+p,w*.7,u*.2,dark||sc?fc:'#6a3a2a');g.fillStyle=dark||sc?fc:'#c9a040';g.fillRect(x+w*.45,y+p+u*.03,w*.1,u*.12);box(x+w*.3,y+h*.45,w*.4,u*.16);box(x+p,y+h-p-u*.18,w*.35,u*.18)}
 else if(kind==='rack')tacFurn(g,r,'shelf',seed,dark,ch);
 else if(kind==='bunk'){const n2=Math.max(2,Math.floor(w/(u*.32)));for(let i=0;i<n2;i++){const bx=x+p+i*(w-2*p)/n2,bw=(w-2*p)/n2*.7;
  box(bx,y+p,bw,h*.36);box(bx,y+h-p-h*.36,bw,h*.36);g.strokeStyle=lc;g.beginPath();g.moveTo(bx,y+p+h*.18);g.lineTo(bx+bw,y+p+h*.18);g.stroke()}}
 else if(kind==='stall'){const nx=Math.max(2,Math.floor(w/(u*.35))),ny=Math.max(1,Math.floor(h/(u*.55)));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const sx=x+p+i*(w-2*p)/nx,sy=y+p+j*(h-2*p)/ny;box(sx,sy,(w-2*p)/nx*.8,(h-2*p)/ny*.45,dark||sc?fc:['#5a4a3c','#4a5a46','#5a4048'][(i+j)%3])}}
 else if(kind==='park'){ // 停車格與車輛
  const VS=TAC.vs||8,n2=Math.max(2,Math.floor(w/(2.6*VS)));g.strokeStyle=dark||sc?lc:'rgba(233,200,90,.35)';g.lineWidth=1;
  for(let i=0;i<=n2;i++){const px=x+p+i*(w-2*p)/n2;g.beginPath();g.moveTo(px,y+p);g.lineTo(px,y+p+Math.min(h*.48,5*VS));g.stroke()}
  for(let i=0;i<n2;i++)if(rnd()<.75){const px=x+p+i*(w-2*p)/n2,cw=(w-2*p)/n2,cwid=Math.min(cw*.8,1.8*VS),clen=Math.min(h*.45,4.5*VS);tacCarDraw(g,px+cw/2,y+p+2+clen/2,clen,cwid,['#5a6470','#6e5a4a','#4a5a50','#707070'][Math.floor(rnd()*4)],1,dark||sc)}}
 else if(kind==='mech'){box(x+p,y+p,w*.4,h*.45,dark||sc?fc:'#4f555c');box(x+w*.55,y+p,w*.3,h*.3,dark||sc?fc:'#4f555c');g.strokeStyle=lc;g.lineWidth=2;g.beginPath();g.moveTo(x+p,y+h*.75);g.lineTo(x+w-p,y+h*.75);g.stroke()}
 else if(kind==='shop'){box(x+p,y+h*.62,w*.55,u*.12);const n2=Math.max(1,Math.floor(w/(u*.5)));for(let i=0;i<n2;i++)box(x+p+i*(w-2*p)/n2,y+p,(w-2*p)/n2*.7,u*.1)}
 else if(kind==='lobby'){box(x+w*.35,y+h*.4,w*.3,u*.14);for(let k=0;k<2;k++)box(x+p+k*w*.6,y+h-p-u*.18,w*.25,u*.14)}
 else if(kind==='nurse'){box(x+p,y+h*.45,w-2*p,u*.14);box(x+p,y+p,u*.18,h*.3)}
 else if(kind==='court'){g.fillStyle=dark?fc:'#3a4034';g.fillRect(x,y,w,h);g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1;for(let q=x+8;q<x+w;q+=12){g.beginPath();g.moveTo(q,y);g.lineTo(q,y+h);g.stroke()}
  for(let k2=0;k2<4;k2++){g.fillStyle='#3e5a32';g.beginPath();g.arc(x+w*(.2+.2*k2),y+h*(k2%2?.3:.7),u*.08,0,TAU);g.fill()}
  g.fillStyle='rgba(236,234,227,.55)';g.font='10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('天井（露天）',x+w/2,y+h/2)}
 else if(kind==='engine'){tacFurn(g,r,'machine',seed,dark,ch);g.fillStyle=dark||sc?fc:'#5a4a3a';g.fillRect(x+w*.62,y+h*.2,w*.25,h*.6)}
 else if(kind==='lift'){box(x+p,y+p,w-2*p,h-2*p,dark?fc:'#5a6068');g.fillStyle='rgba(236,234,227,.7)';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('▲▼',x+w/2,y+h/2)}
 else if(kind==='pool'){g.fillStyle=dark?fc:'#2f6a8a';g.fillRect(x+p,y+p,w-2*p,h-2*p);g.strokeStyle=dark?lc:'#9ad0e8';g.lineWidth=1;for(let i=1;i<5;i++){g.beginPath();g.moveTo(x+p+(w-2*p)*i/5,y+p);g.lineTo(x+p+(w-2*p)*i/5,y+h-p);g.stroke()}}
 else if(kind==='machine'){box(x+w*.12,y+h*.2,w*.45,h*.4,dark||sc?fc:'#4f555c');g.strokeStyle=lc;g.lineWidth=2;
  for(let k=0;k<2;k++){g.beginPath();g.arc(x+w*.25+k*w*.2,y+h*.4,u*.07,0,TAU);g.stroke()}
  g.lineWidth=1;g.beginPath();g.moveTo(x+w*.1,y+h*.78);g.lineTo(x+w*.9,y+h*.78);g.moveTo(x+w*.1,y+h*.84);g.lineTo(x+w*.9,y+h*.84);g.stroke()}}
// 漸進焦炭與煙燻／濕痕繪製（第一層：地面焦黑斑紋、炭化裂紋與灰燼；第二層：覆蓋在家具上的灰屑與射水積水反光）
function tacCharFloor(g,r,n,x,seed){
 const ch=x.char||0,st=x.soot||0;if(ch<.04&&st<.12)return;
 let sd=seed*6151+19381;const rnd=()=>((sd=(sd*9301+49297)%233280)/233280);
 const[rx,ry,rw,rh]=r,u=Math.min(rw,rh);
 g.save();g.beginPath();g.rect(rx,ry,rw,rh);g.clip();
 // 煙燻暗化（包含未起火但受濃煙長期灌入的空間）
 if(st>=.12){
  g.fillStyle='rgba(14,13,12,'+Math.min(.52,st*.48).toFixed(3)+')';g.fillRect(rx,ry,rw,rh);
  // 牆緣煙燻陰影框
  g.strokeStyle='rgba(8,8,8,'+Math.min(.65,st*.6).toFixed(3)+')';g.lineWidth=Math.max(4,u*.14);g.strokeRect(rx,ry,rw,rh)}
 // 焦炭灼燒暈染與焦黑炭塊斑紋
 if(ch>=.08){
  const cx=rx+rw*(.3+rnd()*.4),cy=ry+rh*(.3+rnd()*.4),rad=Math.max(rw,rh)*(.32+ch*.68);
  const gr=g.createRadialGradient(cx,cy,rad*.08,cx,cy,rad);
  gr.addColorStop(0,'rgba(10,8,7,'+Math.min(.92,.35+ch*.6).toFixed(3)+')');
  gr.addColorStop(.55,'rgba(24,18,14,'+Math.min(.78,.22+ch*.55).toFixed(3)+')');
  gr.addColorStop(1,'rgba(32,24,18,0)');
  g.fillStyle=gr;g.fillRect(rx,ry,rw,rh);
  // 不規則焦黑炭塊（多層疊加）
  const np=Math.min(10,2+Math.floor(ch*9));
  for(let i=0;i<np;i++){const px=rx+rw*(.12+.76*rnd()),py=ry+rh*(.12+.76*rnd()),a=u*(.08+ch*.16*(.5+rnd()));
   g.fillStyle='rgba(12,10,9,'+(.22+ch*.45).toFixed(3)+')';
   g.beginPath();g.ellipse(px,py,a,a*(.55+rnd()*.5),rnd()*3,0,TAU);g.fill()}}
 // 鱷魚皮炭化裂紋（char >= 0.42）
 if(ch>=.42){
  const nc=Math.min(16,4+Math.floor((ch-.35)*18));
  g.lineWidth=1;
  for(let i=0;i<nc;i++){const x0=rx+rw*(.08+.84*rnd()),y0=ry+rh*(.08+.84*rnd()),ln=u*(.09+.14*rnd()),ang=rnd()*TAU;
   const x1=x0+Math.cos(ang)*ln,y1=y0+Math.sin(ang)*ln,xm=(x0+x1)/2+(rnd()-.5)*4,ym=(y0+y1)/2+(rnd()-.5)*4;
   g.strokeStyle='rgba(5,4,4,'+(.45+ch*.4).toFixed(2)+')';g.beginPath();g.moveTo(x0,y0);g.lineTo(xm,ym);g.lineTo(x1,y1);g.stroke();
   g.strokeStyle='rgba(128,120,110,'+((ch-.38)*.26).toFixed(2)+')';g.beginPath();g.moveTo(x0+.8,y0+.8);g.lineTo(xm+.8,ym+.8);g.stroke()}}
 // 灰白灰燼飄屑（char >= 0.62）
 if(ch>=.62){
  const na=Math.min(22,6+Math.floor((ch-.55)*30));
  for(let i=0;i<na;i++){const ax=rx+rw*(.08+.84*rnd()),ay=ry+rh*(.08+.84*rnd());
   g.fillStyle=i%3?'rgba(155,150,142,'+((ch-.55)*.38).toFixed(2)+')':'rgba(92,86,78,'+((ch-.55)*.34).toFixed(2)+')';
   g.fillRect(ax,ay,1.5+rnd()*2.5,1.2+rnd()*2)}}
 g.restore()}
function tacCharTop(g,r,n,x,seed){
 const wm=x.wmark||0,ch=x.char||0;if(wm<.16&&ch<.5)return;
 let sd=seed*3571+11213;const rnd=()=>((sd=(sd*9301+49297)%233280)/233280);
 const[rx,ry,rw,rh]=r,u=Math.min(rw,rh);
 g.save();g.beginPath();g.rect(rx,ry,rw,rh);g.clip();
 // 射水濕痕與積水反光（區分已射水冷卻 vs 乾燥焦炭）
 if(wm>=.16){
  const np=Math.min(5,1+Math.floor(wm*4));
  for(let i=0;i<np;i++){const px=rx+rw*(.18+.64*rnd()),py=ry+rh*(.18+.64*rnd()),prx=u*(.12+.16*rnd())*(.6+wm*.5),pry=prx*(.55+rnd()*.35);
   g.fillStyle='rgba(52,102,152,'+(wm*(ch>.25?.24:.15)).toFixed(3)+')';
   g.beginPath();g.ellipse(px,py,prx,pry,rnd()*3,0,TAU);g.fill();
   g.strokeStyle='rgba(175,215,245,'+(wm*.26).toFixed(3)+')';g.lineWidth=1;
   g.beginPath();g.arc(px-prx*.2,py-pry*.15,Math.min(prx,pry)*.55,.2,1.6);g.stroke()}}
 g.restore()}
// 門窗煙燻羽狀暈染（Soot Plumes）：從高焦炭房間的門洞與破窗向外噴吐的扇形煙燻
function tacSootPlumes(g,G,B,vf){
 if(B.out||vf>=B.F)return;
 const L=B.L,t=G.t;
 g.save();
 // 室內門洞煙燻：往相鄰走廊或房間地面扇形滲出
 for(const a of L.N){const xa=tacCel(B,vf,a.c),sc=Math.max(xa.char||0,(xa.bd?xa.soot*.75:0));if(sc<.3)continue;
  for(const bc of tacNb(B,vf,a.c)){const xb=tacCel(B,vf,bc);if((xb.char||0)>=sc-.1)continue;
   if(tacShut(B,vf,a.c,bc))continue;
   const[mx,my]=tacDoorMid(G,a.c,bc),cb=G.ctr(bc),dx=cb[0]-mx,dy=cb[1]-my,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl;
   const rad=t*(.22+sc*.22),gr=g.createRadialGradient(mx,my,2,mx+ux*rad*.45,my+uy*rad*.45,rad);
   gr.addColorStop(0,'rgba(10,10,10,'+Math.min(.62,sc*.58).toFixed(3)+')');
   gr.addColorStop(.6,'rgba(18,17,16,'+Math.min(.32,sc*.3).toFixed(3)+')');
   gr.addColorStop(1,'rgba(18,17,16,0)');
   const rb=G.r(bc);g.save();g.beginPath();g.rect(rb[0],rb[1],rb[2],rb[3]);g.clip();
   g.fillStyle=gr;g.beginPath();g.arc(mx+ux*rad*.3,my+uy*rad*.3,rad,0,TAU);g.fill();g.restore()}}
 // 外牆破窗煙燻：窗戶外緣的深灰黑噴煙痕跡
 if(vf>=B.bf)for(const n of L.N){if(!n.wins)continue;const x=tacCel(B,vf,n.c),sc=Math.max(x.char||0,(x.bd?x.soot*.8:0));
  if(!x.v||sc<.25)continue;
  for(const w of n.wins){const p=tacWinPt(G,n.c,w),dv=TAC_SDV[w],rad=t*(.18+sc*.2);
   const gr=g.createRadialGradient(p[0],p[1],2,p[0]+dv[0]*rad*.55,p[1]+dv[1]*rad*.55,rad);
   gr.addColorStop(0,'rgba(10,10,10,'+Math.min(.65,sc*.6).toFixed(3)+')');
   gr.addColorStop(.55,'rgba(22,20,19,'+Math.min(.35,sc*.32).toFixed(3)+')');
   gr.addColorStop(1,'rgba(22,20,19,0)');
   g.fillStyle=gr;g.beginPath();g.arc(p[0]+dv[0]*rad*.45,p[1]+dv[1]*rad*.45,rad,0,TAU);g.fill()}}
 g.restore()}
// 1F 騎樓（Arcade）立面與柱列繪製
function tacArcadeDraw(g,G,B,vf){
 if(B.out||vf!==B.bf||!B.L.arcade)return;
 const s=B.L.arcade,aw=Math.max(10,Math.min(18,G.t*.2));
 const rc=s==='n'?[G.bx,G.by-aw-3,G.bw,aw]:s==='s'?[G.bx,G.by+G.bh+3,G.bw,aw]:s==='w'?[G.bx-aw-3,G.by,aw,G.bh]:[G.bx+G.bw+3,G.by,aw,G.bh];
 g.save();
 g.fillStyle='rgba(115,108,96,.36)';g.fillRect(rc[0],rc[1],rc[2],rc[3]);
 g.strokeStyle='rgba(195,188,172,.55)';g.lineWidth=1.5;g.strokeRect(rc[0],rc[1],rc[2],rc[3]);
 // 騎樓柱列
 const hz=s==='n'||s==='s',len=hz?rc[2]:rc[3],nc=Math.max(3,Math.round(len/(G.t*.85))+1);
 g.fillStyle='#bdb6a8';
 for(let i=0;i<nc;i++){const u=nc===1?.5:i/(nc-1);
  const px=hz?rc[0]+u*(rc[2]-6):s==='w'?rc[0]:rc[0]+rc[2]-6;
  const py=hz?(s==='n'?rc[1]:rc[1]+rc[3]-6):rc[1]+u*(rc[3]-6);
  g.fillRect(px,py,6,6)}
 g.fillStyle='rgba(236,234,227,.68)';g.font='600 9px '+FONT;g.textAlign='center';g.textBaseline='middle';
 if(hz)g.fillText('1F 騎樓',rc[0]+rc[2]/2,rc[1]+rc[3]/2);
 else{g.translate(rc[0]+rc[2]/2,rc[1]+rc[3]/2);g.rotate(-Math.PI/2);g.fillText('1F 騎樓',0,0)}
 g.restore()}
// 窗戶在某側的外牆位置
function tacWinPt(G,c,s){const r=G.r(c);
 return s==='n'?[r[0]+r[2]/2,r[1]]:s==='s'?[r[0]+r[2]/2,r[1]+r[3]]:s==='e'?[r[0]+r[2],r[1]+r[3]/2]:[r[0],r[1]+r[3]/2]}
function tacSqPos(B,G,q,i){
 const vf=TAC.vf;
 const at=(f,c)=>{
  if(f<0){if(q.ty==='ladder')return null;
   if(B.st.decon&&q.task==='decon'){const dg=tacDeconGeom(G,B);
    if(B.dq===q.u||(!B.dq&&!q.dqw))return[dg.inX,dg.inY];
    const ws=B.sq.filter(y=>y.task==='decon'&&y.u!==B.dq);
    const qi=Math.max(0,ws.indexOf(q));
    return[dg.entX+dg.qDirX*(12+qi*18),dg.entY+dg.qDirY*(12+qi*18)]}
   if(B.st.decon&&q.task==='station'&&q.stn==='decon'){const dg=tacDeconGeom(G,B);return[dg.opX,dg.opY]}
   if((q.task==='trans'||q.task==='pitchlad')&&q.side===q.ws&&(q.lf===vf||vf===B.bf)&&q.lc!==undefined){const w=tacWinPt(G,q.lc,q.ws),dv=TAC_SDV[q.ws],dist=q.task==='trans'?26:18;
    return[w[0]+dv[0]*dist+(dv[1]?(i-1)*14:0),w[1]+dv[1]*dist+(dv[0]?(i-1)*14:0)]}
   // 經由固定雙節梯／雲梯出入口登梯入室：站位於該梯窗口外側
   if(q.tf>=0&&q.ent&&q.ent.isLad&&q.side===q.ent.side){const w=tacWinPt(G,q.ent.c,q.ent.side),dv=TAC_SDV[q.ent.side];
    return[w[0]+dv[0]*22+(dv[1]?(i-1)*10:0),w[1]+dv[1]*22+(dv[0]?(i-1)*10:0)]}
   // 屋外待命：站在自己的車旁（面向建物）；車在畫面外就站在該側道路末端
   const tp=TAC.tp&&TAC.tp[q.u];
   if(tp&&(q.task==='idle'||q.task==='hold'||q.task==='sky')&&!q.prev&&!q.refill){const s=q.tside||q.side,hz=s==='n'||s==='s';
    const lane=s==='n'?G.by-22:s==='s'?G.by+G.bh+22:s==='w'?G.bx-22:G.bx+G.bw+22,o=((i%3)-1)*12;
    return hz?[tp[0]+o,lane]:[lane,tp[1]+o]}
   return tacStage(G,q.side,i,B)}
  if(f!==vf)return null;
  const p=G.ctr(c),n=B.L.N[c],o=G.t*.2;
  return[p[0]+((i%3)-1)*o,p[1]+(Math.floor(i/3)%2?o:-o*.3)+(n.ty==='stair'?-G.t*.2:0)]};
 const p=at(q.f,q.c);
 if(!q.mt||(q.nf===q.f&&q.nc===q.c))return p;
 let n=at(q.nf,q.nc);
 // 經由固定梯窗口撤出時，終點對齊該窗口外側梯端
 if(q.f>=0&&q.nf<0&&q.f===vf&&typeof tacLadderOpenAt==='function'&&!(q.f<=B.bf&&B.ents.some(e=>e.c===q.c&&tacEF(B,e)===q.f))){
  const ls=tacLadderOpenAt(B,q.f,q.c);
  if(ls.length){const w=tacWinPt(G,q.c,ls[0].side),dv=TAC_SDV[ls[0].side];n=[w[0]+dv[0]*24,w[1]+dv[1]*24]}}
 const k0=Math.min(1,q.mt/tacStepTime(B,q,[q.nf,q.nc])),k=k0*k0*(3-2*k0);   // 緩起緩停
 if(p&&n)return[p[0]+(n[0]-p[0])*k,p[1]+(n[1]-p[1])*k];
 return p||n}
// 地板材質：木地板（臥室、客廳、辦公、病房）、磁磚（廚房、浴室）、水泥（倉庫、廠區、走廊、賣場）
function tacFloorPat(g,r,n,kd){
 const k=n.ty==='hall'?'hall':n.ty==='stair'?'':kd||n.kind;if(!k)return;
 g.save();g.beginPath();g.rect(r[0],r[1],r[2],r[3]);g.clip();g.lineWidth=1;
 if(k==='bed'||k==='living'||k==='office'||k==='ward'||k==='shop'||k==='care'||k==='bunk'||k==='shrine'||k==='clinic'||k==='act'){g.strokeStyle='rgba(120,90,60,.22)';const hz=r[2]>=r[3];
  for(let a=7;a<(hz?r[3]:r[2]);a+=7){g.beginPath();if(hz){g.moveTo(r[0],r[1]+a);g.lineTo(r[0]+r[2],r[1]+a)}else{g.moveTo(r[0]+a,r[1]);g.lineTo(r[0]+a,r[1]+r[3])}g.stroke()}}
 else if(k==='kitchen'||k==='bath'||k==='lobby'||k==='nurse'){g.strokeStyle='rgba(200,210,220,.12)';
  for(let a=10;a<r[2];a+=10){g.beginPath();g.moveTo(r[0]+a,r[1]);g.lineTo(r[0]+a,r[1]+r[3]);g.stroke()}
  for(let a=10;a<r[3];a+=10){g.beginPath();g.moveTo(r[0],r[1]+a);g.lineTo(r[0]+r[2],r[1]+a);g.stroke()}}
 else{g.fillStyle='rgba(255,255,255,.04)';for(let k2=0;k2<18;k2++){const a=(n.c*31+k2*17)%97/97,b=(n.c*13+k2*29)%89/89;g.fillRect(r[0]+a*r[2],r[1]+b*r[3],2,2)}}
 g.restore()}
// 俯視車輛：50×20、車頭朝右；依車種畫車頂設備
// 俯視消防／救護車輛（以實際像素長寬繪製、中心為原點、車頭朝 +x，不再非等比縮放）
// mv：0~1 行駛中程度（駛入時頭燈亮、煞車燈隨停車變亮）
const TAC_VSTYLE={
 '11':'pump','16':'pump','57':'pump','21':'aerial','31':'platform','61':'tank','71':'rescue','搜':'rescue',
 '75':'fan','41':'cmd','指':'cmd','51':'hazmat','91':'amb','99':'amb','95':'bus','機':'arff','履':'robot','艇':'boat','警':'util','43':'util4'};
// 依真實車長寬比例換算俯視繪製尺寸，供戰略現場與地圖同步使用（支援 21/31 雲梯高度動態車長）
function tacVehDim(code,scale,minW,u){
 const vl=(u&&u.vstats&&u.vstats.ladLen)||(typeof TAC_VLEN!=='undefined'&&TAC_VLEN[code])||8;
 const vw=(typeof TAC_VWID!=='undefined'&&TAC_VWID[code])||2.5;
 return[vl*scale,Math.max(vw*scale*1.12,minW||0)]}
function tacVeh(g,u,T,L,W,mv){
 const c=u.code,st=TAC_VSTYLE[c]||'pump',hl=L/2,hw=W/2,old=!!u.trainee;
 const cfg=u.cfg&&u.cfg.body?u.cfg.body:null;
 const noLv=st==='robot'||st==='boat';
 const lv=noLv?1:(old?0:Math.max(1,Math.min(3,(u.vstats&&u.vstats.chassisLv)||(cfg&&cfg.chassis)||1)));
 const strobe=!!((u.vstats&&u.vstats.strobe)||(cfg&&cfg.light==='strobe'));
 const rep=!!((u.vstats&&u.vstats.repeater)||(cfg&&(cfg.radio==='repeater'||cfg.cmdradio==='repeater'||cfg.cmdradio==='dual_hi')));
 const hiRep=!!(cfg&&cfg.cmdradio==='dual_hi');
 const satcom=!!((u.vstats&&u.vstats.satcom)||(cfg&&cfg.satcom==='sat'));
 const auxGen=!!((u.vstats&&u.vstats.hasAuxGen)||(u.cfg&&u.cfg.items&&u.cfg.items.some(it=>it.slot==='auxgen'&&it.tier!=='none')));
 const white=st==='amb'||st==='bus';
 // 底盤世代塗裝差異：Lv.0（訓練中心舊漆）→ Lv.1（傳統標準）→ Lv.2（電控現代雙色飾線）→ Lv.3（現代高頂流線旗艦）
 const red=lv===0?'#964b41':lv===1?'#c8332c':lv===2?'#d12d26':'#dc2626';
 const redD=lv===0?'#763830':lv===1?'#9c2420':lv===2?'#991f1b':'#8f1818';
 const arffCol=lv===0?'#a89748':lv===1?'#d9c23a':lv===2?'#d4d936':'#bef264';
 const body=white?(lv===0?'#d5d2c7':lv===1?'#f2f2ec':lv===2?'#f7f8fa':'#ffffff'):st==='arff'?arffCol:red;
 const cabL=Math.min(L*(lv>=3?.265:lv===0?.225:.24),W*(lv>=3?1.24:1.15)),cabX=hl-cabL;   // 駕駛艙長度（Lv.3 高頂流線略長）
 const cabR=lv===0?W*.05:lv===1?W*.11:lv===2?W*.14:W*.19;
 const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 // 陰影與輪胎（依車長 2～3 軸）
 g.fillStyle='rgba(0,0,0,.38)';scRR(g,-hl+2,-hw+2.5,L,W,cabR);g.fill();
 const ax=L>W*4.2?[hl-cabL*.55,-hl+L*.28,-hl+L*.14]:[hl-cabL*.55,-hl+L*.2];
 g.fillStyle='#0b0d10';for(const x of ax){g.fillRect(x-W*.2,-hw-W*.06,W*.4,W*.14);g.fillRect(x-W*.2,hw-W*.08,W*.4,W*.14)}
 if(st==='robot'){ // 消防機器人：履帶＋水砲（不做 Lv.0~Lv.3 底盤差異，僅呈現選配模組細節）
  R(-hl,-hw,L,W*.26,'#1f2328');R(-hl,hw-W*.26,L,W*.26,'#1f2328');
  g.strokeStyle='#4b5058';g.lineWidth=1;for(let x=-hl+2;x<hl;x+=3.5){g.beginPath();g.moveTo(x,-hw);g.lineTo(x,-hw+W*.26);g.moveTo(x,hw);g.lineTo(x,hw-W*.26);g.stroke()}
  if(cfg&&cfg.robofront==='plow'){ // 前掛液壓清障推鏟
   R(hl*.82,-hw*.92,L*.16,W*.92,'#d97706');R(hl*.92,-hw*.95,L*.08,W*.95,'#f59e0b')}
  R(-hl*.8,-hw*.5,L*.8,W*.5,'#c8332c');
  if(cfg&&cfg.robovent==='micro_mist'){ // 後置微型水霧排煙風扇
   g.fillStyle='#0284c7';g.beginPath();g.arc(-hl*.55,0,W*.22,0,TAU);g.fill();
   g.strokeStyle='#bae6fd';g.lineWidth=1;g.beginPath();g.arc(-hl*.55,0,W*.15,0,TAU);g.stroke()}
  g.fillStyle='#3a3d44';g.beginPath();g.arc(0,0,W*.22,0,TAU);g.fill();
  R(0,-W*.05,hl*.95,W*.1,cfg&&cfg.robonoz==='cafs'?'#38bdf8':'#c9d0d8');
  if(cfg&&cfg.robocomm==='lidar_hop'){ // 光達圓頂＋跳頻天線
   g.fillStyle='#38bdf8';g.beginPath();g.arc(hl*.32,-hw*.32,W*.09,0,TAU);g.fill();
   g.strokeStyle='#e2e8f0';g.lineWidth=1;g.beginPath();g.moveTo(-hl*.6,hw*.34);g.lineTo(-hl*.92,hw*.52);g.stroke()}
  return}
 if(st==='boat'){ // 救生艇＋拖車（不做 Lv.0~Lv.3 底盤差異）
  R(-hl,-W*.06,L*.2,W*.12,'#3a3d44');
  g.fillStyle='#ea580c';g.beginPath();g.moveTo(-hl*.6,-hw);g.lineTo(hl*.5,-hw);g.quadraticCurveTo(hl,0,hl*.5,hw);g.lineTo(-hl*.6,hw);g.closePath();g.fill();
  g.strokeStyle='#7c2d12';g.lineWidth=W*.12;g.stroke();R(-hl*.3,-hw*.45,L*.35,W*.45,'#1e293b');R(-hl*.62,-W*.12,L*.06,W*.24,'#cbd5e1');return}
 // 車身主體
 g.fillStyle=body;scRR(g,-hl,-hw,L,W,cabR);g.fill();
 g.strokeStyle=lv>=3?'rgba(15,23,42,.55)':'rgba(0,0,0,.42)';g.lineWidth=lv>=3?.95:.8;g.stroke();
 // 駕駛艙（Lv.0 方正舊車頭 → Lv.1 標準 → Lv.2 雙色流線強化 → Lv.3 高頂流線＋立體導流脊＋大面積全景前擋）
 const cabCol=white?(lv===0?'#c7c3b7':lv===1?'#e7e7e0':lv===2?'#eef2f6':'#f8fafc'):st==='arff'?(lv===0?'#96863d':lv>=3?'#a3e635':'#c8b030'):redD;
 g.fillStyle=cabCol;scRR(g,cabX,-hw+1,cabL-1,W-2,cabR*.85);g.fill();
 if(lv===0){
  g.fillStyle='#24303c';g.fillRect(hl-cabL*.24,-hw*.74,cabL*.18,W*.74);
  R(cabX+cabL*.12,-hw*.68,cabL*.46,W*.68,'rgba(0,0,0,.11)');
  R(hl-cabL*.4,-hw-W*.08,W*.12,W*.1,'#3a3e44');R(hl-cabL*.4,hw-W*.02,W*.12,W*.1,'#3a3e44');
 }else if(lv===1){
  g.fillStyle='#1b2733';g.beginPath();g.moveTo(hl-cabL*.28,-hw*.82);g.lineTo(hl-1.2,-hw*.7);g.lineTo(hl-1.2,hw*.7);g.lineTo(hl-cabL*.28,hw*.82);g.closePath();g.fill();
  g.fillStyle='rgba(180,210,235,.25)';g.fillRect(hl-cabL*.26,-hw*.6,cabL*.08,W*.3);
  R(hl-cabL*.4,-hw-W*.1,W*.14,W*.12,'#2a2f36');R(hl-cabL*.4,hw-W*.02,W*.14,W*.12,'#2a2f36');
 }else if(lv===2){
  g.fillStyle='#162230';g.beginPath();g.moveTo(hl-cabL*.34,-hw*.85);g.lineTo(hl-1,-hw*.7);g.lineTo(hl-1,hw*.7);g.lineTo(hl-cabL*.34,hw*.85);g.closePath();g.fill();
  g.fillStyle='rgba(186,230,253,.3)';g.fillRect(hl-cabL*.3,-hw*.64,cabL*.09,W*.36);
  R(cabX+cabL*.06,-hw*.62,cabL*.44,W*.08,white?'rgba(30,64,175,.28)':'rgba(255,255,255,.2)');
  R(cabX+cabL*.06,hw*.54,cabL*.44,W*.08,white?'rgba(30,64,175,.28)':'rgba(255,255,255,.2)');
  R(hl-cabL*.42,-hw-W*.12,W*.16,W*.13,'#1f2937');R(hl-cabL*.42,hw-W*.01,W*.16,W*.13,'#1f2937');
 }else{
  g.fillStyle=white?'#e2e8f0':st==='arff'?'#84cc16':'#b91c1c';
  scRR(g,cabX+cabL*.06,-hw*.76,cabL*.54,W*.76,cabR*.65);g.fill();
  g.strokeStyle=white?'rgba(100,116,139,.45)':'rgba(254,202,202,.42)';g.lineWidth=.8;g.stroke();
  R(cabX+cabL*.12,-hw*.46,cabL*.38,W*.06,'rgba(255,255,255,.35)');
  R(cabX+cabL*.12,hw*.4,cabL*.38,W*.06,'rgba(255,255,255,.35)');
  g.fillStyle='#0f1a28';
  g.beginPath();g.moveTo(hl-cabL*.38,-hw*.88);g.quadraticCurveTo(hl-.6,-hw*.74,hl-.8,-hw*.58);
  g.lineTo(hl-.8,hw*.58);g.quadraticCurveTo(hl-.6,hw*.74,hl-cabL*.38,hw*.88);g.closePath();g.fill();
  g.fillStyle='rgba(191,219,254,.36)';g.fillRect(hl-cabL*.33,-hw*.68,cabL*.09,W*.42);
  g.fillStyle='rgba(255,255,255,.2)';g.fillRect(hl-cabL*.2,-hw*.6,cabL*.04,W*.26);
  R(hl-cabL*.44,-hw-W*.14,W*.18,W*.14,'#111827');R(hl-cabL*.44,hw,W*.18,W*.14,'#111827');
  R(hl-cabL*.4,-hw-W*.13,W*.1,W*.04,'#94a3b8');R(hl-cabL*.4,hw+W*.09,W*.1,W*.04,'#94a3b8')}
 // 車身（後段設備區）
 const x0=-hl+1.5,bl=cabX-x0-1.5;
 const reflect=y=>{
  if(lv===0){R(x0,y,bl,Math.max(1,W*.05),'rgba(235,226,196,.48)')}
  else if(lv===1){R(x0,y,bl,Math.max(1,W*.06),'#f3d34a')}
  else if(lv===2){
   R(x0,y,bl,Math.max(1.1,W*.065),'#facc15');
   R(x0,y+(y<0?W*.06:-W*.04),bl,Math.max(.8,W*.03),'rgba(248,250,252,.78)')}
  else{
   R(x0,y,bl,Math.max(1.2,W*.075),'#bef264');
   R(x0,y+(y<0?W*.07:-W*.04),bl,Math.max(.8,W*.035),'#f8fafc')}};
 const rollups=(n)=>{g.strokeStyle=lv>=2?'rgba(15,23,42,.38)':'rgba(0,0,0,.28)';g.lineWidth=.8;for(let i=1;i<n;i++){const x=x0+bl*i/n;g.beginPath();g.moveTo(x,-hw);g.lineTo(x,-hw+W*.1);g.moveTo(x,hw);g.lineTo(x,hw-W*.1);g.stroke()}};
 const ry0=-hw+W*.1,rh=W*.8;
 const silver=()=>{
  const gr=g.createLinearGradient(0,ry0,0,ry0+rh);
  gr.addColorStop(0,lv===0?'#9a9a92':lv>=3?'#d2d8e0':'#c3c8ce');
  gr.addColorStop(.5,lv===0?'#b5b5ad':lv>=3?'#eef2f6':'#e1e4e8');
  gr.addColorStop(1,lv===0?'#909088':lv>=3?'#bec6d0':'#b4bac1');
  g.fillStyle=gr;g.fillRect(x0,ry0,bl,rh);g.strokeStyle=lv>=3?'rgba(30,41,59,.45)':'rgba(0,0,0,.35)';g.lineWidth=.7;g.strokeRect(x0,ry0,bl,rh);
  g.strokeStyle='rgba(90,96,104,.28)';g.lineWidth=.6;g.beginPath();const d=Math.max(2.5,W*.13);
  for(let x=x0+d*.5,i=0;x<x0+bl;x+=d,i++)for(let y=ry0+d*.5+(i%2)*d*.5;y<ry0+rh;y+=d){g.moveTo(x-d*.18,y-d*.12);g.lineTo(x+d*.18,y+d*.12)}g.stroke()};
 const suction=(xa,xb,y)=>{const h=W*.115;g.fillStyle='#16181b';scRR(g,xa,y-h/2,xb-xa,h,h/2);g.fill();
  g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=.6;g.beginPath();for(let x=xa+2;x<xb-1;x+=Math.max(1.6,W*.08)){g.moveTo(x,y-h/2+.5);g.lineTo(x,y+h/2-.5)}g.stroke();
  R(xa-W*.04,y-h*.55,W*.07,h*1.1,'#8a9099');R(xb-W*.03,y-h*.55,W*.07,h*1.1,'#8a9099')};
 const monitor=(x,y)=>{g.fillStyle='#2b2e34';g.beginPath();g.arc(x,y,W*.13,0,TAU);g.fill();g.strokeStyle='#9aa3ad';g.lineWidth=.7;g.stroke();
  R(x,y-W*.035,W*.36,W*.07,'#d4d8dc');R(x+W*.32,y-W*.055,W*.07,W*.11,'#a7aeb7')};
 const ladder=(xa,xb,y,h)=>{for(const [a,b,o] of [[xa,xb-(xb-xa)*.18,0],[xa+(xb-xa)*.18,xb,h*.18]]){
  g.strokeStyle=lv===0?'#8c8c86':'#5d646d';g.lineWidth=Math.max(.8,W*.04);g.beginPath();g.moveTo(a,y-h/2+o);g.lineTo(b,y-h/2+o);g.moveTo(a,y+h/2+o-h*.18);g.lineTo(b,y+h/2+o-h*.18);
  for(let x=a+1.5;x<b;x+=Math.max(2.2,W*.16)){g.moveTo(x,y-h/2+o);g.lineTo(x,y+h/2+o-h*.18)}g.stroke()}};
 const box=(x,y,w,h)=>{g.fillStyle=lv===0?'#7a7a74':lv>=3?'#475569':'#6b7280';g.fillRect(x,y,w,h);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.7;g.strokeRect(x,y,w,h);
  g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x+w*.1,y+h*.15,w*.8,Math.max(.6,h*.12))};
 const drawWinch=(isElec)=>{
  R(hl-.5,-W*.2,W*.16,W*.4,isElec?'#1e293b':'#1f2328');
  g.strokeStyle=isElec?'#38bdf8':'#9aa3ad';g.lineWidth=.85;g.beginPath();
  for(let k=1;k<4;k++){g.moveTo(hl+W*.04*k,-W*.18);g.lineTo(hl+W*.04*k,W*.18)}g.stroke();
  R(hl+W*.15,-W*.03,W*.08,W*.06,isElec?'#facc15':'#c9a227')};
 if(st==='pump'){
  rollups(4);reflect(-hw+W*.03);reflect(hw-W*.09);silver();
  ladder(x0+bl*.05,x0+bl*.99,hw*.53,W*.28);
  suction(x0+bl*.12,x0+bl*.8,-hw*.66);suction(x0+bl*.12,x0+bl*.8,-hw*.34);
  box(x0+bl*.06,-hw*.15,bl*.3,W*.18);
  monitor(x0+bl*.62,-hw*.04);
  const fMode=(cfg&&(cfg.foam||cfg.foam57))||(u.cafs?'cafs':c==='57'?'cafs':'none');
  if(fMode==='cafs'||fMode==='cafs_hi'||fMode==='foam'){
   g.fillStyle=fMode==='cafs_hi'?'#34d399':fMode==='cafs'?'#38bdf8':'#facc15';
   g.font='700 '+Math.max(4.8,W*.17).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText(fMode==='cafs_hi'?'CAFS+':fMode==='cafs'?'CAFS':'泡沫',x0+bl*.21,-hw*.06)}}
 else if(st==='aerial'||st==='platform'){
  reflect(-hw+W*.03);reflect(hw-W*.09);silver();
  const tx=x0+bl*.18;g.fillStyle=lv>=3?'#334155':'#4b5058';g.beginPath();g.arc(tx,0,W*.33,0,TAU);g.fill();
  const lw=W*.42;R(tx,-lw/2,hl-tx-cabL*.25,lw,'rgba(0,0,0,.3)');
  const rungSp=Math.max(2.6,W*(cfg&&(cfg.lad21==='50'||cfg.lad31==='70')?.14:.18));
  g.strokeStyle=lv===0?'#b5b0a2':lv>=3?'#f8fafc':'#e6e2d6';g.lineWidth=1.2;g.beginPath();
  g.moveTo(tx,-lw/2);g.lineTo(hl-cabL*.25,-lw/2);g.moveTo(tx,lw/2);g.lineTo(hl-cabL*.25,lw/2);
  for(let x=tx+3;x<hl-cabL*.25;x+=rungSp){g.moveTo(x,-lw/2);g.lineTo(x,lw/2)}g.stroke();
  if(st==='platform'){g.fillStyle=lv>=3?'#e2e8f0':'#f3f4f6';g.fillRect(hl-cabL*.3,-lw*.75,W*.4,lw*1.5);g.strokeStyle='#475569';g.strokeRect(hl-cabL*.3,-lw*.75,W*.4,lw*1.5)}
  if(cfg&&cfg.ladnozzle==='curtain'){
   g.fillStyle='#38bdf8';g.beginPath();g.arc(hl-cabL*.25,-lw*.45,W*.07,0,TAU);g.arc(hl-cabL*.25,lw*.45,W*.07,0,TAU);g.fill()}
  const stabCol=lv>=3?'#bef264':'#f3d34a';
  for(const sx of [x0+bl*.05,x0+bl*.75])for(const sy of [-1,1])R(sx,sy>0?hw-1:-hw-W*.12+1,W*.2,W*.12,stabCol);
  const ladH=(u.vstats&&u.vstats.ladH)||(cfg&&(+(cfg.lad21||cfg.lad31)))||0;
  if(ladH&&W>=18){g.fillStyle='#f8fafc';g.font='700 '+Math.max(4.6,W*.16).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(ladH+'m',tx,0)}}
 else if(st==='tank'){
  rollups(3);reflect(-hw+W*.03);reflect(hw-W*.09);silver();
  suction(x0+bl*.08,x0+bl*.7,-hw*.66);suction(x0+bl*.08,x0+bl*.7,-hw*.34);
  for(const mx of [x0+bl*.2,x0+bl*.48]){g.fillStyle=lv>=3?'#334155':'#4b5058';g.beginPath();g.arc(mx,hw*.42,W*.13,0,TAU);g.fill();g.strokeStyle='#9aa3ad';g.lineWidth=.7;g.stroke()}
  box(x0+bl*.62,hw*.18,bl*.2,W*.26);
  if(cfg&&cfg.subpump61==='elec'){R(x0+bl*.65,hw*.24,bl*.12,W*.14,'#0ea5e9')}
  monitor(x0+bl*.82,-hw*.1)}
 else if(st==='rescue'){
  rollups(5);reflect(-hw+W*.03);reflect(hw-W*.09);
  const elecW=!!(cfg&&cfg.winch==='elec');
  if(c==='搜'){
   silver();
   R(x0,-hw*.14,bl,W*.14,lv===0?'#b45309':lv>=3?'#fb923c':'#f97316');
   box(x0+bl*.08,-hw*.68,bl*.36,W*.34);box(x0+bl*.52,-hw*.68,bl*.34,W*.34);
   // USAR 無人機停機坪標記
   if(u.cfg&&u.cfg.items&&u.cfg.items.some(it=>it.slot==='drone'&&it.tier!=='none')){
    g.strokeStyle='#38bdf8';g.lineWidth=.8;g.strokeRect(x0+bl*.1,hw*.22,bl*.24,W*.38);
    g.fillStyle='#38bdf8';g.font='700 '+Math.max(4.5,W*.16).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('H',x0+bl*.22,hw*.41)}
   drawWinch(elecW);
  }else{
   silver();
   g.fillStyle='#111317';g.beginPath();g.arc(x0+W*.16,-hw*.62,W*.13,0,TAU);g.fill();
   R(x0+W*.1,-hw*.68,W*.12,hw*1.36,'#16181b');R(x0+W*.12,hw*.62,W*.08,W*.08,'#f3d34a');
   drawWinch(elecW);
   for(let i=0;i<3;i++)box(x0+W*.35+i*(bl-W*.4)*.31,-hw*.62,(bl-W*.4)*.27,W*.34)}
  // 71 / 搜 空壓機艙（電動／數位空壓機加上散熱鰭片與數位指示燈）
  const cp=cfg&&cfg.comp?cfg.comp:'mech';
  if(cp!=='mech'){
   const cx2=x0+W*.38,cw2=(bl-W*.4)*.38;
   R(cx2,hw*.14,cw2,W*.28,cp==='digital'?'#1e293b':'#334155');
   g.strokeStyle='rgba(148,163,184,.5)';g.lineWidth=.6;g.strokeRect(cx2,hw*.14,cw2,W*.28);
   if(cp==='digital'){R(cx2+cw2*.18,hw*.22,cw2*.26,W*.1,'#38bdf8')}}
  g.fillStyle='#e5e7eb';g.beginPath();g.arc(x0+bl*.74,hw*.45,W*.12,0,TAU);g.fill();g.strokeStyle='#64748b';g.lineWidth=1;g.stroke()}
 else if(st==='fan'){
  rollups(3);reflect(-hw+W*.04);reflect(hw-W*.1);silver();
  const fMode=(cfg&&cfg.fan75)||'std';
  if(fMode==='mistcannon'){
   // 水霧排煙砲：大型旋轉砲座＋錐形水霧砲筒＋藍色噴霧環
   const fx=x0+bl*.42,fr=W*.34;
   g.fillStyle='#1e293b';g.beginPath();g.arc(fx,0,fr,0,TAU);g.fill();
   g.strokeStyle='#94a3b8';g.lineWidth=1;g.stroke();
   g.fillStyle='#334155';g.beginPath();g.moveTo(fx-fr*.4,-W*.24);g.lineTo(fx+bl*.42,-W*.16);g.lineTo(fx+bl*.42,W*.16);g.lineTo(fx-fr*.4,W*.24);g.closePath();g.fill();
   g.strokeStyle='#38bdf8';g.lineWidth=1.1;g.beginPath();g.moveTo(fx+bl*.42,-W*.17);g.lineTo(fx+bl*.42,W*.17);g.stroke();
   g.fillStyle='#38bdf8';g.beginPath();g.arc(fx,0,W*.1,0,TAU);g.fill();
  }else if(fMode==='hiflow'){
   // 高風量排煙機：前後雙大型渦輪風鼓
   for(const ox of [x0+bl*.26,x0+bl*.64]){
    const fr=W*.3;g.fillStyle='#1f2937';g.beginPath();g.arc(ox,0,fr,0,TAU);g.fill();
    g.strokeStyle='#cbd5e1';g.lineWidth=.9;g.stroke();
    g.strokeStyle='#e2e8f0';g.lineWidth=1.2;g.beginPath();
    for(let k=0;k<6;k++){const a=k*TAU/6+T*9;g.moveTo(ox,0);g.lineTo(ox+Math.cos(a)*fr*.84,Math.sin(a)*fr*.84)}g.stroke()}
  }else{
   // 標準車載排煙機：單圓風扇
   const fx=x0+bl*.35,fr=W*.36;g.fillStyle='#2a2d33';g.beginPath();g.arc(fx,0,fr,0,TAU);g.fill();
   g.strokeStyle='#9aa3ad';g.lineWidth=1;g.stroke();g.strokeStyle='#c9d0d8';g.lineWidth=1.4;g.beginPath();
   for(let k=0;k<5;k++){const a=k*TAU/5+T*7;g.moveTo(fx,0);g.lineTo(fx+Math.cos(a)*fr*.88,Math.sin(a)*fr*.88)}g.stroke()}}
 else if(st==='cmd'){
  reflect(-hw+W*.03);reflect(hw-W*.1);
  R(x0+bl*.08,-hw*.62,bl*.78,W*.62,lv>=3?'rgba(15,23,42,.36)':'rgba(0,0,0,.2)');
  if(c==='指'){rollups(3);silver();R(x0+bl*.08,-hw*.58,bl*.78,W*.58,lv>=3?'rgba(30,41,59,.45)':'rgba(15,23,42,.28)')}
  g.strokeStyle='#d4d8dc';g.lineWidth=1;g.beginPath();g.moveTo(x0+bl*.2,-hw*.4);g.lineTo(x0+bl*.2,-hw*.4-W*.3);g.moveTo(x0+bl*.3,hw*.4);g.lineTo(x0+bl*.3,hw*.4+W*.25);g.stroke();
  if(satcom){
   const sx=x0+bl*.24;g.fillStyle='#f8fafc';g.beginPath();g.arc(sx,0,W*.22,0,TAU);g.fill();
   g.strokeStyle='#0ea5e9';g.lineWidth=.8;g.stroke();g.fillStyle='#cbd5e1';g.beginPath();g.arc(sx,0,W*.07,0,TAU);g.fill()}
  g.fillStyle=lv>=3?'#bef264':'#f3d34a';g.font='700 '+Math.max(5.5,W*(c==='指'?.24:.3)).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  g.fillText(c==='指'?'MCV':'指揮',x0+bl*(satcom?.64:.5),0)}
 else if(st==='hazmat'){
  rollups(4);reflect(-hw+W*.03);reflect(hw-W*.09);silver();
  R(x0,-hw*.1,bl,W*.1,lv===0?'#b59c3c':lv>=3?'#bef264':'#facc15');
  const dx=x0+bl*.38,d=W*.28;g.fillStyle=lv===0?'#c4aa45':'#facc15';g.beginPath();g.moveTo(dx,-d);g.lineTo(dx+d,0);g.lineTo(dx,d);g.lineTo(dx-d,0);g.closePath();g.fill();
  g.strokeStyle='#111';g.lineWidth=.8;g.stroke();g.fillStyle='#111';g.font='700 '+Math.max(5,W*.22).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('!',dx,0);
  if(cfg&&cfg.decon_sys==='heated_tent'){
   R(x0+bl*.66,-hw*.52,bl*.24,W*.52,'#1e293b');g.strokeStyle='#38bdf8';g.lineWidth=.7;g.strokeRect(x0+bl*.66,-hw*.52,bl*.24,W*.52);
   R(x0+bl*.72,-hw*.12,bl*.12,W*.12,'#f97316')}}
 else if(st==='amb'||st==='bus'){
  const ambStripe=c==='99'?(lv===0?'#4b7a67':lv>=3?'#10b981':'#2f8f6a'):(lv===0?'#a64b42':lv>=3?'#dc2626':'#d8362f');
  R(x0,-hw+W*.06,bl+cabL*.6,W*.09,ambStripe);R(x0,hw-W*.15,bl+cabL*.6,W*.09,ambStripe);
  if(lv>=2){R(x0,-hw+W*.16,bl+cabL*.3,W*.035,lv>=3?'#bef264':'#facc15');R(x0,hw-W*.195,bl+cabL*.3,W*.035,lv>=3?'#bef264':'#facc15')}
  if(st==='bus'){g.fillStyle='rgba(30,41,59,.55)';for(let x=x0+3;x<cabX-4;x+=W*.45){g.fillRect(x,-hw+W*.18,W*.3,W*.08);g.fillRect(x,hw-W*.26,W*.3,W*.08)}}
  if(c==='99'){
   // 99 特搜醫療車頂醫療帳篷模組（天幕 / 帳篷 / 速充式負壓帳）
   const mt=(cfg&&cfg.medtent)||'tent';
   if(mt==='neg_tent'){
    g.fillStyle='#0f766e';scRR(g,x0+bl*.08,-hw*.46,bl*.36,W*.46,W*.1);g.fill();
    g.strokeStyle='#38bdf8';g.lineWidth=.8;g.stroke();R(x0+bl*.14,-hw*.14,bl*.12,W*.14,'#38bdf8');
   }else if(mt==='tent'){
    R(x0+bl*.1,-hw*.44,bl*.3,W*.44,'#15803d');g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=.65;g.strokeRect(x0+bl*.1,-hw*.44,bl*.3,W*.44);
   }else{
    R(x0+bl*.12,-hw*.38,bl*.22,W*.38,'#cbd5e1');g.strokeStyle='#64748b';g.lineWidth=.6;g.strokeRect(x0+bl*.12,-hw*.38,bl*.22,W*.38)}
  }else if(lv===0){R(x0+bl*.12,-hw*.48,bl*.28,W*.48,'#b8b8b0');g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.7;g.strokeRect(x0+bl*.12,-hw*.48,bl*.28,W*.48)}
  else if(lv>=3){g.fillStyle='#cbd5e1';scRR(g,x0+bl*.08,-hw*.42,bl*.3,W*.42,W*.12);g.fill();g.strokeStyle='#64748b';g.lineWidth=.65;g.stroke()}
  else R(x0+bl*.1,-hw*.45,bl*.25,W*.45,'#d4d8dc');
  const sx=x0+bl*.64,s=W*.2;g.fillStyle=c==='99'?'#0f766e':lv===0?'#4b6b99':'#2563eb';
  for(let k=0;k<3;k++){g.save();g.translate(sx,0);g.rotate(k*Math.PI/3);g.fillRect(-s,-s*.28,s*2,s*.56);g.restore()}
  g.fillStyle='#fff';g.fillRect(sx-s*.07,-s*.6,s*.14,s*1.2);
  R(-hl,-hw*.6,1.4,W*.6,'rgba(0,0,0,.35)');
  if(cfg&&cfg.stretcher==='elec_lift'){
   R(-hl-W*.1,-hw*.54,W*.12,W*.54,'#94a3b8');g.strokeStyle='#334155';g.lineWidth=.6;g.strokeRect(-hl-W*.1,-hw*.54,W*.12,W*.54)}}
 else if(st==='arff'){
  reflect(-hw+W*.04);reflect(hw-W*.1);
  R(x0,-W*.06,bl,W*.12,red);
  if(cfg&&cfg.arff_turret==='hret'){
   // HRET 伸縮臂穿刺噴嘴（Snozzle）
   g.fillStyle='#1e293b';g.beginPath();g.arc(x0+bl*.22,0,W*.22,0,TAU);g.fill();
   R(x0+bl*.22,-W*.08,bl*.68,W*.16,'#334155');
   R(x0+bl*.32,-W*.04,bl*.58,W*.08,'#e2e8f0');
   g.fillStyle='#38bdf8';g.beginPath();g.moveTo(hl-cabL*.15,-W*.07);g.lineTo(hl+W*.18,0);g.lineTo(hl-cabL*.15,W*.07);g.closePath();g.fill();
  }else{
   g.fillStyle='#3a3d44';g.beginPath();g.arc(x0+bl*.75,0,W*.18,0,TAU);g.fill();
   R(x0+bl*.75,-W*.05,W*.7,W*.1,'#e5e7eb')}}
 else if(st==='util'){
  reflect(-hw+W*.03);reflect(hw-W*.09);
  R(x0+bl*.08,-hw*.68,bl*.74,W*.68,lv>=3?'rgba(15,23,42,.28)':'rgba(0,0,0,.16)');
  g.strokeStyle=lv>=3?'rgba(226,232,240,.75)':'rgba(203,213,225,.55)';g.lineWidth=.8;
  g.strokeRect(x0+bl*.16,-hw*.54,bl*.54,W*.54);
  R(x0,-hw*.66,bl*.09,W*.66,'#1b2733');
  g.fillStyle='#f8fafc';g.font='700 '+Math.max(5.5,W*.26).toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('警備',x0+bl*.43,0)}
 else if(st==='util4'){
  reflect(-hw+W*.04);reflect(hw-W*.1);
  const bedL=bl*.64;
  R(x0,-hw*.76,bedL,W*.76,'#22262c');g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=.7;g.strokeRect(x0,-hw*.76,bedL,W*.76);
  R(x0+bedL-W*.12,-hw*.76,W*.1,W*.76,'#525864');
  box(x0+bedL*.12,-hw*.62,bedL*.36,W*.56);
  R(x0+bedL*.55,-hw*.55,bedL*.28,W*.22,'#e9a13b');R(x0+bedL*.55,hw*.18,bedL*.28,W*.22,'#5dcaa5');
  drawWinch(!!(cfg&&cfg.winch==='elec'))}
 // Lv.2 / Lv.3 車體世代細節：前設備區發電機組散熱格柵＋Lv.3 智慧配電盤與車尾高能見度反光斜紋
 if(lv>=2&&bl>W*.65){
  const gx=cabX-Math.min(bl*.16,W*.36),gw=Math.min(bl*.13,W*.28);
  R(gx,-hw*.46,gw,W*.46,lv>=3?'#1e293b':'#374151');
  g.strokeStyle='rgba(203,213,225,.42)';g.lineWidth=.6;
  for(let y=-hw*.36;y<=hw*.36;y+=Math.max(1.5,W*.12)){g.beginPath();g.moveTo(gx+1,y);g.lineTo(gx+gw-1,y);g.stroke()}
  if(lv>=3){R(gx+gw*.22,-hw*.22,gw*.36,W*.1,'#34d399');R(gx+gw*.22,hw*.12,gw*.36,W*.1,'#38bdf8')}}
 if(lv>=3){
  const chW=Math.max(1.8,L*.028);
  for(let sy=-hw*.78,k=0;sy<hw*.7;sy+=W*.22,k++){
   R(-hl+.6,sy,chW,Math.min(W*.2,hw*.78-sy),k%2?'#bef264':'#dc2626')}}
 // 外掛小型發電機（獨立於底盤等級）
 if(auxGen&&bl>W*.5){
  R(x0+bl*.03,hw*.52,Math.max(3,bl*.12),W*.22,'#d97706');
  g.strokeStyle='#111827';g.lineWidth=.6;g.strokeRect(x0+bl*.03,hw*.52,Math.max(3,bl*.12),W*.22)}
 // 數位無線電中繼台天線（獨立於底盤等級；雙頻高功率顯示雙天線）
 if(rep){
  const rx=cabX+cabL*.1,ry=-hw*.46;
  g.fillStyle='#e2e8f0';g.beginPath();g.arc(rx,ry,Math.max(1.4,W*.09),0,TAU);g.fill();
  g.strokeStyle='#0ea5e9';g.lineWidth=.8;g.stroke();
  g.strokeStyle='#f8fafc';g.lineWidth=.9;g.beginPath();g.moveTo(rx,ry);g.lineTo(rx-W*.18,ry-W*.26);g.stroke();
  if(hiRep){
   const ry2=hw*.46;g.fillStyle='#e2e8f0';g.beginPath();g.arc(rx,ry2,Math.max(1.4,W*.09),0,TAU);g.fill();
   g.strokeStyle='#38bdf8';g.lineWidth=.8;g.stroke();
   g.strokeStyle='#f8fafc';g.lineWidth=.9;g.beginPath();g.moveTo(rx,ry2);g.lineTo(rx-W*.18,ry2+W*.26);g.stroke()}}
 // 警示燈條（完全獨立於底盤等級：僅在改裝「高亮度爆閃燈」時改為現代薄型全幅 LED 爆閃燈條）
 const bx=cabX+cabL*(lv>=3?.28:.22);
 const secCol=st==='amb'||st==='bus'||st==='pol'?'#3b82f6':'#f8fafc';
 if(!strobe){
  // 傳統警燈（雙區鹵素旋轉／閃爍燈條）
  const bw=Math.max(2.4,cabL*.15),on=(T*3+u.id*.37)%1<.5;
  g.fillStyle='#1f2937';g.fillRect(bx-.5,-hw*.78,bw+1,hw*1.56);
  g.fillStyle=on?'#ff3b30':secCol;g.fillRect(bx,-hw*.76,bw,hw*.7);
  g.fillStyle=on?secCol:'#ff3b30';g.fillRect(bx,hw*.06,bw,hw*.7);
  const gl=g.createRadialGradient(bx+bw/2,0,0,bx+bw/2,0,W*.95);
  gl.addColorStop(0,on?'rgba(255,59,48,.24)':'rgba(255,255,255,.12)');gl.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gl;g.beginPath();g.arc(bx+bw/2,0,W*.95,0,TAU);g.fill();
 }else{
  // 高亮度爆閃燈（現代薄型全幅透明 LED 燈條＋雙連閃脈衝＋高亮度光芯與大範圍反光暈）
  const bw=Math.max(2,cabL*.12),p=(T*5.5+u.id*.37)%1;
  const fA=p<.16||(p>.22&&p<.38),fB=p>=.5&&(p<.66||(p>.72&&p<.88));
  g.fillStyle='rgba(226,232,240,.88)';scRR(g,bx-.4,-hw*.86,bw+.8,hw*1.72,bw*.4);g.fill();
  g.fillStyle='#1e293b';g.fillRect(bx,-hw*.14,bw,hw*.28);
  g.fillStyle=fA?'#ff2424':'#7f1d1d';g.fillRect(bx,-hw*.82,bw,hw*.62);
  g.fillStyle=fB?(white?'#38bdf8':'#ffffff'):(white?'#1e3a8a':'#94a3b8');g.fillRect(bx,hw*.2,bw,hw*.62);
  if(fA){g.fillStyle='#fff';g.fillRect(bx+bw*.2,-hw*.68,bw*.6,hw*.34)}
  if(fB){g.fillStyle='#fff';g.fillRect(bx+bw*.2,hw*.34,bw*.6,hw*.34)}
  if(fA||fB){
   const gl=g.createRadialGradient(bx+bw/2,0,0,bx+bw/2,0,W*1.38);
   gl.addColorStop(0,fA?'rgba(255,48,48,.42)':(white?'rgba(56,189,248,.4)':'rgba(255,255,255,.34)'));
   gl.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=gl;g.beginPath();g.arc(bx+bw/2,0,W*1.38,0,TAU);g.fill()}}
 // 車側警示燈（高亮度爆閃燈改裝亦同步升級側燈亮度與脈衝）
 tacSideLights(g,[hl-cabL*.18,x0+bl*.5,-hl+W*.14],hw,W,T*(strobe?6.5:4)+u.id*.37,white?'#3b82f6':'#f8fafc',strobe);
 // 頭燈（駛入中）與煞車燈（減速時）
 if(mv>0){
  const hg=g.createRadialGradient(hl,0,0,hl,0,W*1.6);hg.addColorStop(0,'rgba(255,250,220,'+(.35*mv).toFixed(2)+')');hg.addColorStop(1,'rgba(255,250,220,0)');
  g.fillStyle=hg;g.beginPath();g.moveTo(hl,-hw*.7);g.lineTo(hl+W*1.6,-hw*1.4);g.lineTo(hl+W*1.6,hw*1.4);g.lineTo(hl,hw*.7);g.closePath();g.fill()}
 const hdCol=lv>=3?'#e0f2fe':'#fff7d6';
 R(hl-1.2,-hw*.85,1.2,W*.18,hdCol);R(hl-1.2,hw*.67,1.2,W*.18,hdCol);
 const br=mv>0?'#ff2d20':'#7f1d1d';R(-hl,-hw*.85,1.4,W*.18,br);R(-hl,hw*.67,1.4,W*.18,br);
 if(mv>0){g.fillStyle='rgba(255,45,32,'+(.3*mv).toFixed(2)+')';g.beginPath();g.arc(-hl,-hw*.75,W*.35,0,TAU);g.arc(-hl,hw*.75,W*.35,0,TAU);g.fill()}}
// 車側警示燈：xs 為沿車身的位置；兩色（紅＋白／藍）依燈位交替閃爍，並在路面投出光暈；hi=true 為高亮度 LED 爆閃模式
function tacSideLights(g,xs,hw,W,ph,col2,hi){
 const lw=Math.max(2,W*(hi?.2:.18)),lh=Math.max(1.2,W*.07);
 for(let i=0;i<xs.length;i++)for(const sy of [-1,1]){
  const p=(ph+i*.5+(sy>0?.25:0))%1;
  const on=hi?(p<.18||(p>.26&&p<.44)):(p<.5),col=on?'#ff3b30':col2,x=xs[i],y=sy*(hw-lh/2);
  if(on){const rad=W*(hi?.82:.6);const gr=g.createRadialGradient(x,sy*hw,0,x,sy*hw,rad);
   gr.addColorStop(0,hi?'rgba(255,59,48,.42)':'rgba(255,59,48,.3)');gr.addColorStop(1,'rgba(255,59,48,0)');
   g.fillStyle=gr;g.beginPath();g.arc(x,sy*hw,rad,0,TAU);g.fill()}
  g.fillStyle=on?col:'rgba(90,20,20,.9)';g.fillRect(x-lw/2,y-lh/2,lw,lh);
  if(on&&hi){g.fillStyle='#fff';g.fillRect(x-lw*.25,y-lh*.35,lw*.5,lh*.7)}
  if(!on){g.fillStyle=col2;g.globalAlpha=.55;g.fillRect(x-lw/2,y-lh/2,lw/2,lh);g.globalAlpha=1}}}
// 俯視人員：頭盔、空氣瓶、肩膀
function tacMan(g,x,y,r,col,a,opt){
 g.save();g.translate(x,y);g.rotate(a);
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(1,1.5,r*1.25,r*.95,0,0,TAU);g.fill();
 // 行走時兩腳交替（步伐）
 if(opt.step){const s=opt.step*r*.45;g.fillStyle='#14141a';g.beginPath();g.ellipse(s,-r*.45,r*.32,r*.22,0,0,TAU);g.ellipse(-s,r*.45,r*.32,r*.22,0,0,TAU);g.fill()}
 g.fillStyle=opt.coat||'#1e2c52';g.beginPath();g.ellipse(0,0,r*.85,r*1.2,0,0,TAU);g.fill();
 if(opt.scba){g.fillStyle='#c9d0d8';scRR(g,-r*1.05,-r*.45,r*.5,r*.9,r*.15);g.fill()}
 g.fillStyle=col;g.beginPath();g.arc(r*.1,0,r*.62,0,TAU);g.fill();
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(r*.35,-r*.25,r*.3,r*.5);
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
// 兩個相鄰空間之間的門（共用邊的中點）
function tacDoorMid(G,a,b){const ra=G.r(a),rb=G.r(b);return[(Math.max(ra[0],rb[0])+Math.min(ra[0]+ra[2],rb[0]+rb[2]))/2,(Math.max(ra[1],rb[1])+Math.min(ra[1]+ra[3],rb[1]+rb[3]))/2]}
// 屋外水帶：車 → 垂直拉到牆外通道 → 沿通道（轉角處轉彎）→ 入口門外 → 門口；o 為並排錯開量
function tacHoseOut(B,G,ts,tp,es,d,o){
 const lane=s=>s==='n'?G.by-16-o:s==='s'?G.by+G.bh+16+o:s==='w'?G.bx-16-o:G.bx+G.bw+16+o;
 const hz=s=>s==='n'||s==='s',pts=[[tp[0],tp[1]]];
 const onLane=(s,p)=>hz(s)?[p[0],lane(s)]:[lane(s),p[1]];
 pts.push(onLane(ts,tp));
 let cur=ts;
 const turn=to=>{const c=hz(cur)?[lane(to),lane(cur)]:[lane(cur),lane(to)];pts.push(c);cur=to};
 if(ts!==es){if(tacOpp(ts,es)){const via=hz(ts)?(B.sd.e.road||!B.sd.w.road?'e':'w'):(B.sd.s.road||!B.sd.n.road?'s':'n');turn(via)}turn(es)}
 const dd=hz(es)?[d[0]+o*.6,d[1]]:[d[0],d[1]+o*.6];
 pts.push(onLane(es,dd));pts.push(dd);
 return pts}
const tacPfCol=(pf,a)=>(pf>=.7?'rgba(125,179,232,':pf>=.4?'rgba(233,161,59,':'rgba(226,86,79,')+a+')';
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
  else{g.save();g.translate(b[0]+b[2]/2,b[1]+b[3]-8);g.rotate(-Math.PI/2);g.textAlign='left';g.fillText(lb,0,0);g.restore()}}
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
 if(vf>=B.F){ // 屋頂獨立樓層分區：太陽能光電板（帶電限制）、空調機組（可燃）、水塔（物理遮蔽阻火）、樓梯間出入口、屋頂空地
  g.fillStyle='#4a463f';g.fillRect(G.bx-6,G.by-6,G.bw+12,G.bh+12);
  g.strokeStyle='#bdb6a8';g.lineWidth=4;g.strokeRect(G.bx-3,G.by-3,G.bw+6,G.bh+6);
  let openHost=null,anySolFire=false;
  for(const n of L.N){
   const r=G.r(n.c),x=tacCel(B,B.F,n.c)||{},rk=x.rfKind||(n.ty==='stair'?'stair':'open'),topC=tacCel(B,B.F-1,n.c);
   TAC.hits.push({t:'cell',f:B.F,c:n.c,x:r[0],y:r[1],w:r[2],h:r[3]});
   if(rk==='open'&&!openHost)openHost=r;
   // 屋頂分區底色與伸縮縫
   g.fillStyle=rk==='stair'?'#2b2f38':rk==='tank'?'#2e3539':rk==='ac'?'#343632':rk==='solar'?'#242c3c':'#3a3833';
   g.fillRect(r[0],r[1],r[2],r[3]);
   g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=1;g.strokeRect(r[0]+.5,r[1]+.5,r[2]-1,r[3]-1);
   if(rk==='solar'){ // 太陽能光電板陣列
    const p=Math.max(4,Math.min(r[2],r[3])*.09);
    g.fillStyle=x.h>.02?'#2c3552':'#182742';g.fillRect(r[0]+p,r[1]+p,r[2]-2*p,r[3]-2*p);
    g.strokeStyle='rgba(125,179,232,.42)';g.lineWidth=1;g.strokeRect(r[0]+p,r[1]+p,r[2]-2*p,r[3]-2*p);
    for(let k=r[0]+p+10;k<r[0]+r[2]-p;k+=10){g.beginPath();g.moveTo(k,r[1]+p);g.lineTo(k,r[1]+r[3]-p);g.stroke()}
    for(let k=r[1]+p+14;k<r[1]+r[3]-p;k+=14){g.beginPath();g.moveTo(r[0]+p,k);g.lineTo(r[0]+r[2]-p,k);g.stroke()}
    const elecOn=inc.pow<2;
    g.fillStyle=elecOn?'rgba(245,158,11,.92)':'rgba(93,202,165,.9)';g.font='600 9.5px '+FONT;g.textAlign='left';g.textBaseline='top';
    g.fillText(elecOn?'⚡帶電':'✓斷電',r[0]+4,r[1]+3);
    g.fillStyle='rgba(236,234,227,.82)';g.textAlign='center';g.textBaseline='bottom';g.fillText('太陽能板',r[0]+r[2]/2,r[1]+r[3]-3);
    if(x.h>.02)anySolFire=true}
   else if(rk==='ac'){ // 空調機組（可燃機電負載，含雙風扇）
    const p=Math.max(5,Math.min(r[2],r[3])*.12),uw=r[2]-2*p,uh=r[3]-2*p;
    g.fillStyle='#4b525c';g.fillRect(r[0]+p,r[1]+p,uw,uh*.68);
    g.strokeStyle='#8b95a5';g.lineWidth=1.2;g.strokeRect(r[0]+p,r[1]+p,uw,uh*.68);
    const fr2=Math.max(4,Math.min(uw*.18,uh*.24));
    for(let k=0;k<2;k++){const fx=r[0]+p+uw*(.28+k*.44),fy=r[1]+p+uh*.34;
     g.fillStyle='#1f2329';g.beginPath();g.arc(fx,fy,fr2,0,TAU);g.fill();
     g.strokeStyle='#aeb6c2';g.lineWidth=1.2;g.beginPath();
     for(let j=0;j<3;j++){const a2=(x.h>.2?0:T*5)+j*TAU/3;g.moveTo(fx,fy);g.lineTo(fx+Math.cos(a2)*(fr2-1),fy+Math.sin(a2)*(fr2-1))}g.stroke()}
    g.fillStyle='#e2e0d8';g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('空調機組',r[0]+r[2]/2,r[1]+r[3]-3)}
   else if(rk==='tank'){ // 不鏽鋼蓄水塔（不燃障礙＋熱遮蔽）
    const tr=Math.max(7,Math.min(r[2],r[3])*.22);
    for(let k=0;k<2;k++){const cx2=r[0]+r[2]*(.32+k*.36),cy2=r[1]+r[3]*.44;
     g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(cx2+2,cy2+2,tr,0,TAU);g.fill();
     g.fillStyle='#9aa6b2';g.beginPath();g.arc(cx2,cy2,tr,0,TAU);g.fill();
     g.strokeStyle='#d8e2ec';g.lineWidth=1.5;g.beginPath();g.arc(cx2,cy2,tr*.72,-Math.PI*.85,-Math.PI*.15);g.stroke();
     g.fillStyle='#52606d';g.beginPath();g.arc(cx2,cy2,tr*.24,0,TAU);g.fill()}
    g.fillStyle='#7db3e8';g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('水塔・遮蔽',r[0]+r[2]/2,r[1]+r[3]-3)}
   else if(rk==='stair'){ // 屋頂樓梯間凸出屋與排煙蓋板
    g.fillStyle='#464a54';g.fillRect(r[0]+r[2]*.1,r[1]+r[3]*.18,r[2]*.8,r[3]*.64);
    g.fillStyle=B.roof?'#07080a':'#5b574f';g.fillRect(r[0]+r[2]*.2,r[1]+r[3]*.36,r[2]*.6,r[3]*.28);
    if(B.roof&&topC&&topC.s>.05)for(let k=0;k<3;k++){const ph=(T*.5+k/3)%1;g.fillStyle='rgba(120,122,128,'+(topC.s*.6*(1-ph)+.05).toFixed(3)+')';
     g.beginPath();g.arc(r[0]+r[2]/2+(k-1)*8,r[1]+r[3]/2-ph*36,5+ph*9,0,TAU);g.fill()}
    g.fillStyle='#eceae3';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(B.roof?'排煙口 開':'屋頂出入口',r[0]+r[2]/2,r[1]+r[3]*.24)}
   else{ // 屋頂空地（水泥鋪面＋垂直排煙口）
    g.strokeStyle='rgba(255,255,255,.04)';g.lineWidth=1;
    for(let k=r[0]+14;k<r[0]+r[2];k+=14){g.beginPath();g.moveTo(k,r[1]);g.lineTo(k,r[1]+r[3]);g.stroke()}
    if(topC&&topC.vv){g.fillStyle='#07080a';g.fillRect(r[0]+r[2]*.35,r[1]+r[3]*.35,r[2]*.3,r[3]*.3);
     for(let k=0;k<3;k++){const ph=(T*.6+k/3)%1;g.fillStyle='rgba(140,142,148,'+((1-ph)*.6).toFixed(2)+')';g.beginPath();g.arc(r[0]+r[2]/2,r[1]+r[3]/2-ph*28,5+ph*9,0,TAU);g.fill()}
     g.fillStyle='#eceae3';g.font='9.5px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('垂直排煙口',r[0]+r[2]/2,r[1]+r[3]*.68)}}
   // 屋頂分區火勢、焦痕、餘燼、煙羽
   if((x.char||0)>.15){g.fillStyle='rgba(16,14,12,'+Math.min(.6,(x.char||0)*.65).toFixed(2)+')';g.fillRect(r[0],r[1],r[2],r[3])}
   if(x.h>.02){
    g.fillStyle='rgba(255,'+(110-x.h*60|0)+',30,'+(x.h*.42).toFixed(3)+')';g.fillRect(r[0],r[1],r[2],r[3]);
    const nF=Math.max(1,Math.ceil(x.h*5));
    for(let k=0;k<nF;k++){const fx=r[0]+r[2]*(.2+.6*((n.c*7+k*13)%11/11)),fy=r[1]+r[3]*(.2+.6*((n.c*3+k*5)%7/7)),fr=t*(.06+.09*x.h)*(.8+.25*Math.sin(T*9+k));
     tacFlameGlow(g,fx,fy,fr*1.6)}}
   if(x.emb&&x.h<.05){for(let k=0;k<3;k++){const pu=.5+.5*Math.sin(T*6+k*2);g.fillStyle='rgba(255,100,40,'+(.5+.4*pu).toFixed(2)+')';
    g.beginPath();g.arc(r[0]+r[2]*(.25+k*.25),r[1]+r[3]*.5,2.5+pu*1.4,0,TAU);g.fill()}
    g.fillStyle='#ff9a5a';g.font='600 9.5px '+FONT;g.textAlign='right';g.textBaseline='top';g.fillText('餘燼',r[0]+r[2]-3,r[1]+3)}
   if(x.s>.04){g.fillStyle='rgba(76,78,84,'+(.1+.48*x.s).toFixed(3)+')';g.fillRect(r[0],r[1],r[2],r[3])}}
  // 屋頂避難民眾（安置於屋頂空地或中央）
  const vc=openHost?[openHost[0]+openHost[2]/2,openHost[1]+openHost[3]/2]:[G.bx+G.bw*.62,G.by+G.bh*.5];
  if(B.roofV>0){
   if(B.roofS){for(let k=0;k<B.roofV;k++){const a=k*1.3;tacVicDraw(g,vc[0]+Math.cos(a)*t*.22,vc[1]+Math.sin(a)*t*.22,5.5,a,{pose:'stand',wave:1,seed:k+3,T})}
    g.fillStyle='#ff5a4a';g.font='600 11px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('屋頂避難 '+B.roofV+' 名',vc[0],vc[1]-t*.32)}
   else{g.fillStyle='#e9a13b';g.font='600 11px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('通報：有民眾逃往屋頂（尚未確認）',vc[0],vc[1])}}
  // 屋頂帶電警示橫條
  if(anySolFire||(B.rf&&B.rf.h>0)){
   g.fillStyle='rgba(16,18,22,.84)';g.fillRect(G.bx+8,G.by+G.bh-24,G.bw-16,18);
   g.fillStyle=inc.pow>=2?'#5dcaa5':'#fbbf24';g.font='600 11px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText(inc.pow>=2?'屋頂光電板：台電已斷電，可正常水線壓制':'⚡ 屋頂太陽能光電板帶電中：水柱射水受限，建議通知台電斷電或使用滅火器',G.bx+G.bw/2,G.by+G.bh-15)}}
 else{
 // 現場站點（2D 俯視裝備與帳篷）：排在各自那側道路的末端路口
 {// 每個路口依大小排成格子（每格 64×50），大的路口先用
  const slots=[];
  tacCorners(G,B.arr).map((cr,o)=>({cr,o,cap:Math.max(1,Math.floor(cr[2]/64))*Math.max(1,Math.floor(cr[3]/50))}))
   .sort((a,b)=>b.cap-a.cap||a.o-b.o).forEach(({cr})=>{const cl=Math.max(1,Math.floor(cr[2]/64)),rw=Math.max(1,Math.floor(cr[3]/50));
    for(let j=0;j<rw;j++)for(let i=0;i<cl;i++)slots.push([cr[0]+cr[2]*(i+.5)/cl,cr[1]+cr[3]*(j+.5)/rw-6])});
  let i=0;
  for(const d of TAC_STN){const o=B.st[d.k];if(!o||d.k==='decon'||d.k==='mdecon')continue;
   if(d.k==='fwd'&&B.fwd&&!B.out)continue; // 室內建物前進指揮所畫在目標樓層樓梯間旁
   const sp=slots[i++%slots.length],x=sp[0],y=sp[1];
   tacStnDraw(g,d.k,x,y,T,B);
   g.font='600 9.5px '+FONT;const tw2=g.measureText(d.n).width+8;
   g.fillStyle='rgba(18,18,16,.84)';scRR(g,x-tw2/2,y+15,tw2,13,3);g.fill();
   g.fillStyle='#eceae3';g.textAlign='center';g.textBaseline='middle';g.fillText(d.n,x,y+21.5)}}
 // 已安全搬離至屋外的桶裝瓦斯
 if(B.gas!==undefined&&B.gasOut===2){const sd=B.gasOutSide||B.arr,e=B.ents.find(x=>x.side===sd)||B.ents[0],d=tacDoor(G,e.side),dv=TAC_SDV[e.side];
  const gx=d[0]+dv[0]*34-(dv[0]?0:G.t*.65),gy=d[1]+dv[1]*34-(dv[1]?0:G.t*.65);
  tacGasCylDraw(g,gx,gy,1,'safe',T)}
 // 傷患集結處：在抵達側入口旁，依檢傷顏色排列
 if(B.pts.length||onScene(inc).some(u=>u.load>0)){const e=B.ents.find(x=>x.side===B.arr)||B.ents[0],d=tacDoor(G,e.side),dv=TAC_SDV[e.side];
  const bx=d[0]+dv[0]*34+(dv[0]?0:G.t*.6),by=d[1]+dv[1]*34+(dv[1]?0:G.t*.6);
  g.fillStyle='rgba(236,234,227,.12)';g.fillRect(bx-36,by-16,90,32);
  B.pts.forEach((p,i)=>{g.fillStyle=p.sev==='red'?'#e2564f':p.sev==='yellow'?'#e9a13b':'#5dcaa5';g.beginPath();g.arc(bx-28+(i%8)*10,by-6+Math.floor(i/8)*10,4,0,TAU);g.fill()});
  g.fillStyle='#eceae3';g.font='10px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText('傷患集結 '+B.pts.length,bx-34,by+6)}
 // 建物外牆底與 1F 騎樓
 if(B.out)tacYardBase(g,G,B);else{g.fillStyle='#4a463f';g.fillRect(G.bx-5,G.by-5,G.bw+10,G.bh+10);tacArcadeDraw(g,G,B,vf)}
 const burnt=x=>x.ty!=='stair'&&(x.fu<.05||(x.char||0)>=.82);
 for(const n of L.N){
  const x=tacCel(B,vf,n.c),r=G.r(n.c),ch=x.char||0;
  TAC.hits.push({t:'cell',f:vf,c:n.c,x:r[0],y:r[1],w:r[2],h:r[3]});
  const kd=vf<B.F?tacK(B,vf,n.c):n.kind;
  if(B.out)tacYardCell(g,G,B,n,x,r,T);else{
  g.fillStyle=burnt(x)?'#13110f':ch>.4?'#1d1916':n.ty==='room'?'#2b2722':n.ty==='hall'?'#38352f':'#23262c';g.fillRect(r[0],r[1],r[2],r[3]);
  if(ch<.72)tacFloorPat(g,r,n,kd);
  tacCharFloor(g,r,n,x,n.c*11+vf*5+3);
  if(n.ty==='room')tacFurn(g,r,kd,n.c*7+vf*3+1,burnt(x)||x.fu<.3,ch);
  tacCharTop(g,r,n,x,n.c*13+vf*7+2);
  if(n.atr)tacAtr(g,r,vf===B.F-1);
  if(n.ty==='hall'){g.strokeStyle='rgba(255,255,255,.05)';g.lineWidth=1;for(let k=1;k<4;k++){g.beginPath();g.moveTo(r[0]+r[2]*k/4,r[1]);g.lineTo(r[0]+r[2]*k/4,r[1]+r[3]);g.stroke()}}}
  if(n.ty==='stair'){
   g.strokeStyle='rgba(200,200,190,.25)';g.lineWidth=1;
   for(let k=1;k<10;k++){const yy=r[1]+r[3]*k/10;g.beginPath();g.moveTo(r[0]+r[2]*.12,yy);g.lineTo(r[0]+r[2]*.88,yy);g.stroke()}
   g.fillStyle='rgba(236,234,227,.55)';g.font='600 11px '+FONT;g.textAlign='center';g.textBaseline='middle';
   g.fillText('▲ '+(vf<B.F-1?tacFlr(B,vf+1):(B.roof?'屋頂 開':'屋頂')),r[0]+r[2]/2,r[1]+14);
   g.fillText(vf===B.bf?'▼ 出口'+(B.bf?'／B1':''):vf>0?'▼ '+tacFlr(B,vf-1):'',r[0]+r[2]/2,r[1]+r[3]-14);
   if(B.sp&&!tacNoFire(B)){g.fillStyle=B.sp.on?'#7db3e8':'#6b6960';g.font='10px '+FONT;g.fillText(B.sp.on?'出水口 ●':'出水口',r[0]+r[2]/2,r[1]+r[3]*.32)}
   // 多座樓梯：編號與攻擊梯／避難梯
   const sts=L.N.filter(m=>m.ty==='stair');
   if(sts.length>1){const no=sts.indexOf(n)+1,nf2=tacNoFire(B),ev=!nf2&&(B.evS!==undefined?n.c===B.evS:!!(B.atkS&&B.atkS.size&&!B.atkS.has(n.c))),atk=!nf2&&!ev&&(B.evS!==undefined||(B.atkS&&B.atkS.has(n.c)));
    g.font='600 10px '+FONT;g.fillStyle=atk?'#e9a13b':ev?'#5dcaa5':'rgba(236,234,227,.45)';g.fillText(no+'號梯'+(atk?'・攻擊':ev?'・避難':''),r[0]+r[2]/2,r[1]+r[3]*.68)}}
  if(x.h>.02){g.fillStyle='rgba(255,'+(110-x.h*60|0)+',30,'+(x.h*.45).toFixed(3)+')';g.fillRect(r[0],r[1],r[2],r[3])}
  if(x.h>.15){const nF=Math.ceil(x.h*6);
   for(let k=0;k<nF;k++){const sd=(n.c*7+k*13)%17/17,sd2=(n.c*3+k*29)%19/19;
    const fx=r[0]+r[2]*(.15+.7*sd),fy=r[1]+r[3]*(.15+.7*sd2),fr=t*(.06+.1*x.h)*(.8+.25*Math.sin(T*9+k*2));
    tacFlameGlow(g,fx,fy,fr*1.6)}}
  if(n.ty==='room'){
   if(x.srch>=1){
    if(x.vic>0){
     const cols=Math.min(x.vic,x.vic>2?2:x.vic),rows=Math.ceil(x.vic/cols),sc=Math.max(5.5,Math.min(11,t*.125));
     for(let k=0;k<x.vic;k++){
      const ci=k%cols,ri=Math.floor(k/cols),isBed=k<(x.bedv||0);
      const vx=r[0]+r[2]*((ci+.5)/cols*.68+.16),vy=r[1]+r[3]*(rows===1?.62:.34+(ri+.5)/rows*.46);
      const ang=isBed?0:((n.c*11+k*17)%5-2)*.28;
      tacVicDraw(g,vx,vy,sc,ang,{pose:isBed?'bed':'lie',vh:x.vh,seed:n.c*7+k,T})}
     if((T*2)%1<.75){
      const lb='受困 '+x.vic+(x.bedv?'（臥床 '+x.bedv+'）':'');
      g.font='600 10px '+FONT;const tw=g.measureText(lb).width+8,tx=r[0]+r[2]/2,ty=r[1]+r[3]-11;
      g.fillStyle='rgba(16,12,12,.82)';scRR(g,tx-tw/2,ty-7,tw,14,3);g.fill();
      g.fillStyle=x.vh<.5?'#ff5a4a':'#fbbf24';g.textAlign='center';g.textBaseline='middle';g.fillText(lb,tx,ty)}}
    if(!x.vic&&!B.wild&&!(B.sc&&B.out)&&!n.court){g.fillStyle=x.sl>=2?'rgba(93,202,165,.75)':'rgba(233,161,59,.75)';g.font='600 10px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText(x.sl>=2?'次搜✓':'初搜',r[0]+4,r[1]+4)}
    if(x.sl===1&&x.s2>0&&x.s2<1){g.fillStyle='rgba(93,202,165,.85)';g.fillRect(r[0]+4,r[1]+r[3]-6,(r[2]-8)*x.s2,3)}}
   else{
    if(x.srch>0){g.fillStyle='rgba(125,179,232,.85)';g.fillRect(r[0]+4,r[1]+r[3]-6,(r[2]-8)*x.srch,3)}
    g.fillStyle='rgba(236,234,227,.2)';g.font='600 '+Math.max(12,t*.22|0)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
    g.fillText('?',r[0]+r[2]/2,r[1]+r[3]/2)}
   g.fillStyle='rgba(236,234,227,.45)';g.font='10px '+FONT;g.textAlign='right';g.textBaseline='top';
   if(B.out){g.textAlign='left';g.fillStyle='rgba(236,234,227,.6)';g.fillText(tacYardNm(B,n.c),r[0]+(x.srch>=1&&!x.vic?36:5),r[1]+4)}else{
   g.fillText(tacRm(B,vf,vf<B.bf?n.bi:n.no),r[0]+r[2]-5,r[1]+4);
   g.textAlign='left';g.fillStyle='rgba(236,234,227,.4)';g.fillText(TAC_RK[kd].n,r[0]+(x.srch>=1&&!x.vic?36:5),r[1]+4)}}
  if(x.s>.03){g.fillStyle='rgba(66,68,74,'+(.12+.68*x.s).toFixed(3)+')';g.fillRect(r[0],r[1],r[2],r[3]);
   for(let k=0;k<3;k++){const ph=(T*.15+k/3+n.c*.13)%1;g.fillStyle='rgba(120,122,128,'+(x.s*.18).toFixed(3)+')';
    g.beginPath();g.arc(r[0]+r[2]*(.2+.6*ph),r[1]+r[3]*(.3+.4*((k*.37+n.c*.21)%1)),t*.18,0,TAU);g.fill()}}}
 // 牆與門（含 1F 騎樓店面打通無隔牆與門窗煙燻暈染）
 tacSootPlumes(g,G,B,vf);
 g.strokeStyle='#8a857a';g.lineWidth=3;
 const opn=vf<B.bf; // 地下停車場：開放空間，只畫柱列與停車區標線
 for(const n of L.N){const r=G.r(n.c);if(B.out)continue;
  if(opn&&n.nbO){g.save();g.strokeStyle='rgba(233,200,90,.18)';g.lineWidth=1;g.setLineDash([6,5]);g.strokeRect(r[0]+2,r[1]+2,r[2]-4,r[3]-4);g.restore();
   g.fillStyle='#8a857a';for(const p of[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0],r[1]+r[3]],[r[0]+r[2],r[1]+r[3]]])g.fillRect(p[0]-4,p[1]-4,8,8)}
  else g.strokeRect(r[0],r[1],r[2],r[3])}
 if(opn&&B.ramp&&B.ramp.f===vf){const r=G.r(B.ramp.c),s2=B.ramp.side;g.save();g.fillStyle='rgba(233,200,90,.12)';
  const rw=s2==='n'||s2==='s'?[r[0]+r[2]*.3,s2==='n'?r[1]:r[1]+r[3]*.55,r[2]*.4,r[3]*.45]:[s2==='w'?r[0]:r[0]+r[2]*.55,r[1]+r[3]*.3,r[2]*.45,r[3]*.4];
  g.fillRect(rw[0],rw[1],rw[2],rw[3]);g.strokeStyle='rgba(233,200,90,.4)';g.lineWidth=1;for(let k=1;k<6;k++){g.beginPath();
   if(s2==='n'||s2==='s'){const yy=rw[1]+rw[3]*k/6;g.moveTo(rw[0],yy);g.lineTo(rw[0]+rw[2],yy)}else{const xx=rw[0]+rw[2]*k/6;g.moveTo(xx,rw[1]);g.lineTo(xx,rw[1]+rw[3])}g.stroke()}
  g.fillStyle='#e9c85a';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('車道坡道',rw[0]+rw[2]/2,rw[1]+rw[3]/2);g.restore()}
 // 分戶：每戶外圍以較粗的分戶牆框起（1F 店面打通層不畫分戶牆）
 if(L.nu&&vf>B.bf){g.strokeStyle='#a69f90';g.lineWidth=5;
  for(let u=0;u<L.nu;u++){const rs=L.N.filter(n=>n.u===u).map(n=>G.r(n.c));if(!rs.length)continue;
   const x0=Math.min(...rs.map(r=>r[0])),y0=Math.min(...rs.map(r=>r[1])),x1=Math.max(...rs.map(r=>r[0]+r[2])),y1=Math.max(...rs.map(r=>r[1]+r[3]));g.strokeRect(x0,y0,x1-x0,y1-y0)}}
 if(!B.out){g.strokeStyle='#bdb6a8';g.lineWidth=7;g.strokeRect(G.bx-1,G.by-1,G.bw+2,G.bh+2);
 g.strokeStyle='#5c574f';g.lineWidth=1.5;g.strokeRect(G.bx+2.5,G.by+2.5,G.bw-5,G.bh-5)}
 const flr=c=>{const x=tacCel(B,vf,c),n=L.N[c];return burnt(x)?'#13110f':(x.char||0)>.4?'#1d1916':n.ty==='room'?'#2b2722':n.ty==='hall'?'#38352f':'#23262c'};
 for(const a of L.N)for(const bc of tacNb(B,vf,a.c)){if(bc<a.c||(opn&&a.nbO&&L.N[bc].nbO)||(B.out&&!a.walled&&!L.N[bc].walled))continue;const ra=G.r(a.c),rb=G.r(bc);let s;
  const opg1=vf===B.bf&&L.op1&&L.op1.has(Math.min(a.c,bc)*1000+Math.max(a.c,bc));
  if(Math.abs(ra[1]+ra[3]-rb[1])<1||Math.abs(rb[1]+rb[3]-ra[1])<1){const y=Math.abs(ra[1]+ra[3]-rb[1])<1?rb[1]:ra[1];
   const x0=Math.max(ra[0],rb[0]),x1=Math.min(ra[0]+ra[2],rb[0]+rb[2]);
   s=opg1?[x0+5,y-3,Math.max(4,x1-x0-10),6]:[(x0+x1)/2-t*.14,y-3,t*.28,6]}
  else{const x=Math.abs(ra[0]+ra[2]-rb[0])<1?rb[0]:ra[0];const y0=Math.max(ra[1],rb[1]),y1=Math.min(ra[1]+ra[3],rb[1]+rb[3]);
   s=opg1?[x-3,y0+5,6,Math.max(4,y1-y0-10)]:[x-3,(y0+y1)/2-t*.14,6,t*.28]}
  const opg=tacOpn(B,a.c,bc,vf);if(opg&&!opg1){if(s[2]>s[3]){s[0]-=t*.16;s[2]+=t*.32}else{s[1]-=t*.16;s[3]+=t*.32}}   // 沒有門的開口：畫成較寬的缺口
  g.fillStyle=flr(a.ty==='room'?bc:a.c);g.fillRect(s[0],s[1],s[2],s[3]);
  if(opg1){ // 1F 店面打通：畫虛線分區與結構柱頭
   g.save();g.strokeStyle='rgba(233,200,90,.28)';g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();
   if(s[2]>s[3]){g.moveTo(s[0],s[1]+3);g.lineTo(s[0]+s[2],s[1]+3)}else{g.moveTo(s[0]+3,s[1]);g.lineTo(s[0]+3,s[1]+s[3])}
   g.stroke();g.restore()}
  if(!opg&&!(vf<B.F&&tacShut(B,vf,a.c,bc))){const rm=a.ty==='room'?a:L.N[bc],rr=G.r(rm.c),dw=t*.17;
   g.strokeStyle='rgba(200,190,170,.55)';g.lineWidth=1;g.beginPath();
   if(s[2]>s[3]){const hx=s[0],hy=s[1]+3,dir=rr[1]>hy-3?1:-1;g.moveTo(hx,hy);g.lineTo(hx,hy+dir*dw);g.arc(hx,hy,dw,dir>0?Math.PI/2:-Math.PI/2,0,dir<0)}
   else{const hx=s[0]+3,hy=s[1],dir=rr[0]>hx-3?1:-1;g.moveTo(hx,hy);g.lineTo(hx+dir*dw,hy);g.arc(hx,hy,dw,dir>0?0:Math.PI,Math.PI/2,dir<0)}
   g.stroke()}
  if(vf<B.F&&tacShut(B,vf,a.c,bc)){g.fillStyle='#b5853f';if(s[2]>s[3])g.fillRect(s[0],s[1]+1.5,s[2],3);else g.fillRect(s[0]+1.5,s[1],3,s[3])}
  else if(vf<B.F&&tacLeakC(B,vf,a.c,bc)){g.fillStyle='#8a7860';const nn=4;for(let k=0;k<nn;k++){if(s[2]>s[3])g.fillRect(s[0]+s[2]*k/nn,s[1]+1.5,s[2]/nn-1.5,3);else g.fillRect(s[0]+1.5,s[1]+s[3]*k/nn,3,s[3]/nn-1.5)}}}
 // 化學品危害區、除污站、場區遮雨棚與風向
 tacHazDraw(g,G,B,vf);tacZoneDraw(g,G,B,vf);tacDeconDraw(g,G,B,vf,T);if(B.out)tacYardTop(g,G,B,T);tacSysDraw(g,G,B,vf);tacDPulseDraw(g,G,B,vf,T);tacVeisDraw(g,G,B,vf);tacSc4LedgeDraw(g,G,B,vf,T);tacSc6Overlay(g,G,B,vf,T);tacSmokeArrows(g,G,B,vf,T);tacOutSmokeDraw(g,G,B,T);tacTgtDraw(g,G,B,vf,T,B.sq.filter(q=>TAC.ms.indexOf(q.u)>=0||q.u===TAC.sq));
 // 撒水頭動作的空間：藍色水滴
 if(B.spk&&B.spk.ok&&vf<B.F)for(const n of L.N){const x=tacCel(B,vf,n.c);if(!x.spkOn)continue;const r=G.r(n.c);
  for(let k=0;k<5;k++){const ph=(T*1.5+k/5)%1;g.fillStyle='rgba(125,179,232,'+(.7*(1-ph)).toFixed(2)+')';g.beginPath();g.arc(r[0]+r[2]*(.15+.7*((k*37+n.c*11)%17/17)),r[1]+r[3]*(.15+ph*.7),2.2,0,TAU);g.fill()}}
 // 氣體偵測標記：量過的空間角落顯示「偵」，超標為紅色
 if(vf<B.F)for(const n of L.N){const x=tacCel(B,vf,n.c);if(!x.gm)continue;const r=G.r(n.c),bad=tacGasBad(x.gm).length;
  g.fillStyle=bad?'#a8362f':'#2f5f8a';g.fillRect(r[0]+4,r[1]+r[3]-20,20,16);g.fillStyle='#eceae3';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('偵',r[0]+14,r[1]+r[3]-12)}
 // 氣爆瓦礫
 if(vf<B.F)for(const n of L.N){const x=tacCel(B,vf,n.c);if(!x.rub)continue;const r=G.r(n.c);
  for(let k=0;k<14;k++){const a=(n.c*17+k*31)%97/97,b=(n.c*7+k*13)%89/89,sz=6+(k*7)%9;g.fillStyle=k%3?'#5a5048':'#6e6258';
   g.save();g.translate(r[0]+r[2]*(.1+.8*a),r[1]+r[3]*(.1+.8*b));g.rotate(k);g.fillRect(-sz/2,-sz/3,sz,sz*.66);g.restore()}
  g.fillStyle='rgba(233,161,59,.9)';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('瓦礫',r[0]+r[2]/2,r[1]+r[3]-4)}
 // 外牆室外機火
 if(B.ext&&B.ext.h>0&&(vf===B.ext.f||vf===B.ext.f+1)){const w=tacWinPt(G,B.ext.c,B.ext.side),dv=TAC_SDV[B.ext.side],up=vf===B.ext.f+1;
  const fx=w[0]+dv[0]*14,fy=w[1]+dv[1]*14,fr=t*(up?.12:.2)*B.ext.h*(.85+.2*Math.sin(T*9));
  tacFlameGlow(g,fx,fy,fr*1.8,up?.55:1);
  g.fillStyle='#ff8a6a';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(up?'下層外牆火往上竄':'室外機火 '+Math.round(B.ext.h*100)+'%',fx+dv[0]*30+(dv[0]?0:0),fy+dv[1]*22+(dv[1]?0:-18))}
 // 防火門（樓梯間）：已知樓層才顯示狀態（非火災場景隱藏）
 if(vf<B.F&&B.fd&&!tacNoFire(B)){g.font='600 9px '+FONT;g.textAlign='center';g.textBaseline='middle';
  for(const[key,d]of B.fd){if(d.f!==vf)continue;
   const co=G.ctr(d.o),[m0,m1]=tacDoorMid(G,d.s,d.o);
   // 標籤往走廊那側偏一點，避免蓋住樓梯間的文字
   const dl=Math.hypot(co[0]-m0,co[1]-m1)||1,mx=m0+(co[0]-m0)/dl*12,my=m1+(co[1]-m1)/dl*12;
   const kn=B.fdK.has(vf),shut=B.cd.has(key),held=B.fdO.has(key)&&B.fdO.get(key).w;
   const lb=!kn?'防?':d.t==='gone'?'拆除':d.t==='wedge'?'卡住':held?'水帶卡':shut?'防火門':d.t==='mag'?'常開':'開';
   const col=!kn?'#9d9a92':d.t==='gone'||d.t==='wedge'||held?'#e2564f':shut?'#d0a050':'#7db3e8';
   g.fillStyle='rgba(20,18,16,.85)';g.fillRect(mx-16,my-7,32,14);g.strokeStyle=col;g.lineWidth=1.2;g.strokeRect(mx-16,my-7,32,14);
   if(kn&&d.t==='gone'){g.setLineDash([2,2]);g.strokeRect(mx-16,my-7,32,14);g.setLineDash([])}
   g.fillStyle=col;g.fillText(lb,mx,my+.5)}}
 // 上鎖的房門（紅叉）、門控位置
 if(vf<B.F){
  for(const a of L.N)for(const bc of tacNb(B,vf,a.c)){if(bc<a.c||tacOpn(B,a.c,bc,vf))continue;
   const lk=B.lk.has(tacDK(B,vf,a.c,bc))&&!!B.lkK&&B.lkK.has(tacDK(B,vf,a.c,bc)),dcx=B.dcN&&(B.dcN.has(vf*B.W+a.c)||B.dcN.has(vf*B.W+bc));
   if(!lk&&!dcx)continue;const [mx,my]=tacDoorMid(G,a.c,bc);
   if(lk){g.strokeStyle='#e2564f';g.lineWidth=2;g.beginPath();g.moveTo(mx-5,my-5);g.lineTo(mx+5,my+5);g.moveTo(mx+5,my-5);g.lineTo(mx-5,my+5);g.stroke()}}
  for(const x of B.cells){if(x.f!==vf)continue;const r=G.r(x.c),key=vf*B.W+x.c;
   // 民眾提供的資訊：指稱有人、瓦斯桶、起火點
   if(x.rep&&x.srch<1){g.fillStyle='rgba(233,161,59,.9)';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('民眾指稱有人',r[0]+r[2]/2,r[1]+r[3]-6)}
   if(B.gasK&&!B.gasX&&!B.gasOut&&vf===B.gasF&&x.c===B.gas){const cx2=r[0]+r[2]-20,cy2=r[1]+r[3]-20,hot=x.h>=.25||(x.gh||0)>=.3||(x.h>=.12&&!x.wet);
    tacGasCylDraw(g,cx2,cy2,1,hot?'hot':'room',T)}
   if(B.ocKnown&&vf===B.of&&x.c===B.oc){
    if(!tacNoFire(B)&&(B.peak>0||B.cells.some(y=>y.h>.02)||(B.ext&&B.ext.h>0)||(B.rf&&B.rf.h>0))){
     g.fillStyle='rgba(255,120,80,.95)';g.font='600 10px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText('🔥起火點',r[0]+4,r[1]+18)}
    else if(tacNoFire(B)&&!B.water&&!B.rtf&&!B.out&&!(B.leak&&B.leak.on&&B.leak.f===vf&&B.leak.c===x.c)){
     const sck=B.sc&&B.sc.k,lb=sck==='pit'?'⬇人孔入口':sck==='lift'?'🛗受困電梯':'📍通報位置';
     g.fillStyle='rgba(125,179,232,.95)';g.font='600 10px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText(lb,r[0]+4,r[1]+18)}}
   if(B.dcN&&B.dcN.has(key)){g.fillStyle='#e9a13b';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='bottom';g.fillText('門控',r[0]+r[2]/2,r[1]+r[3]-4)}
   // 餘燼：閃爍的紅點（熱顯像可見）
   if(x.emb&&x.h<.05){for(let k=0;k<4;k++){const a=(x.c*7+k*13)%17/17,b2=(x.c*5+k*11)%13/13,pu=.5+.5*Math.sin(T*6+k*2);
     g.fillStyle='rgba(255,'+(70+pu*60|0)+',30,'+(.5+.4*pu).toFixed(2)+')';g.beginPath();g.arc(r[0]+r[2]*(.2+.6*a),r[1]+r[3]*(.25+.55*b2),2.5+pu*1.5,0,TAU);g.fill()}
    g.fillStyle='rgba(255,140,60,.85)';g.font='600 10px '+FONT;g.textAlign='right';g.textBaseline='bottom';g.fillText('餘燼',r[0]+r[2]-4,r[1]+r[3]-4)}
   // 垂直排煙：頂樓房間天花板開孔
   if(x.vv){g.fillStyle='rgba(7,8,10,.8)';g.fillRect(r[0]+r[2]*.4,r[1]+r[3]*.4,r[2]*.2,r[3]*.2);
    for(let k=0;k<3;k++){const ph=(T*.7+k/3)%1;g.fillStyle='rgba(140,142,148,'+((1-ph)*.5).toFixed(2)+')';g.beginPath();g.arc(r[0]+r[2]/2,r[1]+r[3]/2-ph*r[3]*.3,4+ph*8,0,TAU);g.fill()}}
   // 負壓排煙：窗口的排風機
   if(B.npvS&&B.npvS.has(key)&&B.L.N[x.c].wins){const w=tacWinPt(G,x.c,B.L.N[x.c].wins[0]),dv=TAC_SDV[B.L.N[x.c].wins[0]];
    const fx=w[0]-dv[0]*10,fy=w[1]-dv[1]*10;g.fillStyle='#3a3d44';g.beginPath();g.arc(fx,fy,8,0,TAU);g.fill();
    g.strokeStyle='#c9d0d8';g.lineWidth=1.6;g.beginPath();for(let k=0;k<3;k++){const a2=-T*14+k*TAU/3;g.moveTo(fx,fy);g.lineTo(fx+Math.cos(a2)*7,fy+Math.sin(a2)*7)}g.stroke()}}}
 // 對外窗（各方向）與鐵窗標記（突出式鐵籠／一般平面鐵窗／已剪除）
 for(const n of L.N){if(!n.wins||vf<B.bf||B.out)continue;const x=tacCel(B,vf,n.c);
  for(const w of n.wins){const p=tacWinPt(G,n.c,w),hz=w==='n'||w==='s',ww=(hz?G.r(n.c)[2]:G.r(n.c)[3])*.4,dv=TAC_SDV[w];
   const rx=hz?p[0]-ww/2:p[0]-3,ry=hz?p[1]-3:p[1]-ww/2,rw=hz?ww:6,rh=hz?6:ww;
   TAC.hits.push({t:'cell',f:vf,c:n.c,x:rx-4,y:ry-4,w:rw+8,h:rh+8});
   if(x.v){g.fillStyle='#07080a';g.fillRect(rx,ry,rw,rh);
    if(x.s>.05||x.h>.2)for(let k=0;k<3;k++){const ph=(T*.6+k/3)%1;
     g.fillStyle=x.h>.5&&k===0?'rgba(255,120,40,'+(.6*(1-ph)).toFixed(2)+')':'rgba(120,122,128,'+((x.s*.6+.1)*(1-ph)).toFixed(3)+')';
     g.beginPath();g.arc(p[0]+dv[0]*ph*30+(hz?(k-1)*ww*.3:0),p[1]+dv[1]*ph*30+(hz?0:(k-1)*ww*.3),4+ph*9,0,TAU);g.fill()}}
   else{g.fillStyle=x.h>.3?'rgba(255,160,70,.9)':'#5d86a8';g.fillRect(rx,ry,rw,rh)}
   // 鐵窗繪製
   const bar=typeof tacWinBar==='function'?tacWinBar(B,vf,n.c,w):null;
   if(bar&&bar.type==='protruding'){ // 突出式外推鐵籠（禁止架梯）
    const dOut=9;
    g.strokeStyle='#e2564f';g.lineWidth=1.6;
    const cx0=hz?p[0]-ww*.55:p[0],cy0=hz?p[1]:p[1]-ww*.55,cw=hz?ww*1.1:dOut*dv[0],ch=hz?dOut*dv[1]:ww*1.1;
    g.strokeRect(Math.min(cx0,cx0+cw),Math.min(cy0,cy0+ch),Math.abs(cw),Math.abs(ch));
    g.strokeStyle='rgba(245,158,11,.7)';g.lineWidth=1;g.beginPath();
    for(let k=1;k<=3;k++){
     if(hz){const xx=p[0]-ww*.55+ww*1.1*k/4;g.moveTo(xx,p[1]);g.lineTo(xx,p[1]+dOut*dv[1])}
     else{const yy=p[1]-ww*.55+ww*1.1*k/4;g.moveTo(p[0],yy);g.lineTo(p[0]+dOut*dv[0],yy)}}g.stroke();
    g.fillStyle='#ff8a6a';g.font='600 8.5px '+FONT;g.textAlign='center';g.textBaseline='middle';
    g.fillText('鐵籠',p[0]+dv[0]*15,p[1]+dv[1]*13)}
   else if(bar&&bar.type==='flat'&&!bar.cut){ // 一般平面鐵窗（可架梯但須剪除才能入室）
    g.strokeStyle='#cbd5e1';g.lineWidth=1.4;g.beginPath();
    for(let k=1;k<=4;k++){
     if(hz){const xx=rx+rw*k/5;g.moveTo(xx,ry-1);g.lineTo(xx,ry+rh+1)}
     else{const yy=ry+rh*k/5;g.moveTo(rx-1,yy);g.lineTo(rx+rw+1,yy)}}
    g.stroke();g.strokeStyle='#64748b';g.lineWidth=1;g.strokeRect(rx-1,ry-1,rw+2,rh+2)}
   else if(bar&&bar.type==='flat'&&bar.cut){ // 已剪除的鐵窗殘端
    g.strokeStyle='#5dcaa5';g.lineWidth=1.8;g.beginPath();
    if(hz){g.moveTo(rx,p[1]);g.lineTo(rx+4,p[1]);g.moveTo(rx+rw-4,p[1]);g.lineTo(rx+rw,p[1])}
    else{g.moveTo(p[0],ry);g.lineTo(p[0],ry+4);g.moveTo(p[0],ry+rh-4);g.lineTo(p[0],ry+rh)}g.stroke()}}}
 // 未起火樓層自行移動民眾（嚴格遵守迷霧規則：僅臨窗呼救或搜索／進房後顯示）
 for(const cv of B.civs||[]){
  if(cv.f!==vf||cv.state==='rescued'||cv.state==='dead'||(!cv.revealed&&!cv.atWin))continue;
  const n2=L.N[cv.c];if(!n2)continue;
  if(cv.atWin&&n2.wins&&n2.wins.length){
   const ws=cv.winSide||n2.wins[0],wp=tacWinPt(G,cv.c,ws),dv=TAC_SDV[ws];
   const px=wp[0]-dv[0]*9,py=wp[1]-dv[1]*9,ang=Math.atan2(dv[1],dv[0]);
   tacVicDraw(g,px,py,5.2,ang,{pose:'stand',wave:1,coat:'#38bdf8',seed:cv.c+1,T});
   const wv=Math.sin(T*10)*4;
   g.strokeStyle='#fde047';g.lineWidth=2;g.beginPath();
   g.moveTo(px+dv[0]*4,py+dv[1]*4);g.lineTo(px+dv[0]*12+(dv[1]?wv:0),py+dv[1]*12+(dv[0]?wv:0));g.stroke();
   if((T*2.5)%1<.75){g.fillStyle='#fbbf24';g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='middle';
    g.fillText('👋臨窗呼救',wp[0]+dv[0]*24,wp[1]+dv[1]*16)}}
  else{
   const ct=G.ctr(cv.c);
   tacVicDraw(g,ct[0]+t*.12,ct[1]+t*.1,5.2,0,{pose:'crouch',coat:'#38bdf8',seed:cv.c+2,T});
   g.fillStyle='#7dd3fc';g.font='600 9.5px '+FONT;g.textAlign='center';g.textBaseline='bottom';
   g.fillText('關門待救',ct[0]+t*.12,ct[1]+t*.1-8)}}
 // 已架設之雙節梯與雲梯固定出入口（各非機器人小組皆可進出）
 for(const l of B.ladders||[]){
  if(vf>l.f||vf<B.bf)continue;
  const wp=tacWinPt(G,l.c,l.side),dv=TAC_SDV[l.side],isTgt=vf===l.f,len=l.kind==='aerial'?40:26;
  const ex=wp[0]+dv[0]*len,ey=wp[1]+dv[1]*len,nx=-dv[1]*4.2,ny=dv[0]*4.2,hz=l.side==='n'||l.side==='s';
  g.save();g.globalAlpha=isTgt?1:.42;
  g.strokeStyle=l.kind==='aerial'?'#facc15':'#e2e8f0';g.lineWidth=2;g.beginPath();
  g.moveTo(wp[0]+nx,wp[1]+ny);g.lineTo(ex+nx,ey+ny);
  g.moveTo(wp[0]-nx,wp[1]-ny);g.lineTo(ex-nx,ey-ny);
  for(let k=5;k<len;k+=6){const u=k/len;g.moveTo(wp[0]+dv[0]*len*u+nx,wp[1]+dv[1]*len*u+ny);g.lineTo(wp[0]+dv[0]*len*u-nx,wp[1]+dv[1]*len*u-ny)}
  g.stroke();
  if(isTgt){
   const bar=typeof tacWinBar==='function'?tacWinBar(B,l.f,l.c,l.side):null,blocked=!l.ready||(bar&&bar.type==='flat'&&!bar.cut);
   if(!blocked){
    // 固定出入口標示條（翠綠色門檻，一眼識別為全隊可進出的固定出入口）
    g.fillStyle='#5dcaa5';
    if(hz)g.fillRect(wp[0]-t*.16,wp[1]-3,t*.32,6);else g.fillRect(wp[0]-3,wp[1]-t*.16,6,t*.32)}
   const tag=blocked?'✂️自動剪鐵窗':(l.kind==='aerial'?'🪜雲梯出入口':'🪜雙節梯出入口');
   g.font='600 9px '+FONT;const tw3=g.measureText(tag).width+8,mx=ex+dv[0]*12,my=ey+dv[1]*10;
   g.fillStyle='rgba(15,18,22,.88)';scRR(g,mx-tw3/2,my-6.5,tw3,13,3);g.fill();
   g.fillStyle=blocked?'#f59e0b':'#5dcaa5';g.textAlign='center';g.textBaseline='middle';g.fillText(tag,mx,my)}
  g.restore()}
 }
 // 出入口（1F）、送水口、正壓排煙送風機
 for(const e of B.ents){const d=tacEDoor(G,e),hz=e.side==='n'||e.side==='s',ef=tacEF(B,e);
  if(e.shop||e.ramp){if(vf===ef){g.fillStyle=e.lock&&e.known?'#8a2f2a':'#6b6960';if(hz)g.fillRect(d[0]-t*.22,d[1]-3,t*.44,6);else g.fillRect(d[0]-3,d[1]-t*.22,6,t*.44);
   g.fillStyle='#cfc9bb';g.font='9px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText((e.ramp?'車道':'鐵捲門')+(e.lock&&e.known?'（鎖）':''),d[0]+TAC_SDV[e.side][0]*22,d[1]+TAC_SDV[e.side][1]*12)}continue}
  if(e.lock&&e.known&&vf===B.bf){g.fillStyle='#8a2f2a';if(hz)g.fillRect(d[0]-t*.18,d[1]-4,t*.36,8);else g.fillRect(d[0]-4,d[1]-t*.18,8,t*.36);
   g.fillStyle='#ff8a6a';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('上鎖',d[0]-TAC_SDV[e.side][0]*16,d[1]-TAC_SDV[e.side][1]*14)}
  if(tacAcc(B)&&vf===B.bf&&e===(B.ents.find(x=>x.side===B.arr)||B.ents[0])){const dv=TAC_SDV[e.side],bx2=d[0]+dv[0]*40+(dv[0]?0:-34),by2=d[1]+dv[1]*40+(dv[1]?0:-34);
   g.fillStyle='#e9e7e0';g.fillRect(bx2-9,by2-7,18,14);g.fillStyle='#2a2a27';for(let k=0;k<3;k++)g.fillRect(bx2-7,by2-5+k*4,14,2);
   g.fillStyle='#e9a13b';g.font='600 10px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillText('管制板',bx2,by2+8)}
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
  g.strokeStyle='#c9d0d8';g.lineWidth=2;g.beginPath();for(let k=0;k<3;k++){const a=T*14+k*TAU/3;g.moveTo(fx,fy);g.lineTo(fx+Math.cos(a)*9,fy+Math.sin(a)*9)}g.stroke()}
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
    g.beginPath();g.arc(ex+(c[0]-ex)*ph,ey+(c[1]-ey)*ph,3+ph*7,0,TAU);g.fill()}}}}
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
   const col=q.ty==='resc'?'#f6f6f2':'#f3c43b',coat=q.ty==='resc'?'#c8332c':'#1e2c52';
   tacMan(g,p[0]+ox,p[1]+oy,fr,col,q.down?a+Math.PI/2:a+gait*.18,{scba:q.f>=0||q.task==='rit',coat,step:gait})}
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
  // 接上肺力閥中：青色進度條；已接上：人員外圈青色細環（面罩）
  if(q.mkT>0){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(p[0]-14,p[1]+fr*2.2,28,4);g.fillStyle='#7dd3e8';g.fillRect(p[0]-14,p[1]+fr*2.2,28*Math.min(1,q.mkT/3),4)}
  if(q.mk&&tacIn(q)&&!q.down){g.strokeStyle='rgba(125,211,232,.75)';g.lineWidth=1.2;g.beginPath();g.arc(p[0],p[1],fr*1.9,0,TAU);g.stroke()}
  if(q.frc>0){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(p[0]-14,p[1]+fr*2.2,28,4);g.fillStyle='#e9a13b';g.fillRect(p[0]-14,p[1]+fr*2.2,28*Math.min(1,q.frc/(q.ty==='resc'?4:9)),4)}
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
  if(q.task==='decon'&&!q.dqw&&q.dcNeed>0){g.fillStyle='rgba(0,0,0,.65)';g.fillRect(p[0]-15,p[1]+fr*2.2,30,4);g.fillStyle=tacDcn(B).mode==='dry'?'#fbbf24':'#38bdf8';g.fillRect(p[0]-15,p[1]+fr*2.2,30*Math.min(1,q.wk/q.dcNeed),4)}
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
  if(q.ty!=='robot'&&q.ty!=='boat'&&(tacAcc(B)||(q.vcfg&&q.vcfg.scbaTele))){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(lx,ly+1,26,3);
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
  if(p&&(TAC.sq===q.u||TAC.ms.indexOf(q.u)>=0)){g.strokeStyle='#e9a13b';g.lineWidth=2;g.strokeRect(p[0]-28,p[1]-14,56,28)}}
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
  TAC.hits.push({t:'flr',f,x:G.sx,y,w:G.sw,h})}
 // 提示列
 g.font='12px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillStyle='rgba(236,234,227,.85)';
 const sq=B.sq.find(q=>q.u===TAC.sq);
 g.fillText((B.out?'場區平面'+(B.wind&&(!tacNoFire(B)||B.chem)?'（'+B.wind.nm+'）':''):vf>=B.F?'屋頂':tacFlr(B,vf)+' 平面'+(L.nm?' · '+L.nm:'')+(vf<B.bf?'（地下室：無對外窗）':vf===B.bf&&L.arcade?'（1F 騎樓店面）':''))+'　'+(sq?(TAC.ord?'【'+sq.cs+'】'+(tacTN(B,TAC.ord)||TAC.ord)+'：'+((TAC_ORD.find(o=>o[0]===TAC.ord)||[])[3]||'').split('｜')[1]+'（Esc 取消）':'【'+sq.cs+'】左鍵查房況 · 右鍵／雙擊下智慧指令；選下方指令再左鍵點目標'):'點選小組或車輛（或按 1–9）；左鍵房間查房況；左側／[ ] 切換樓層'),G.sx+G.sw+18,8);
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
   if(showBar)tacLayBar(g,bx+bw-30,by+18,Math.min(bh-26,110),x)}}
 if(B.mayday){g.fillStyle='rgba(226,86,79,'+(.6+.4*Math.sin(T*8)).toFixed(2)+')';g.font='700 14px '+FONT;g.textAlign='right';g.fillText('MAYDAY × '+B.mayday+'　'+B.sq.filter(q=>q.down).map(q=>q.cs+' '+tacFlr(B,q.f)).join('、'),tW-10,8)}}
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
