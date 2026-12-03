// 戰術指揮：建物初始化、小組同步、路徑搜尋、能力判定與下令處理
'use strict';
function tacInit(inc){
 const T=tacVar(inc),bf=T.bfN!==undefined?T.bfN:Math.random()<T.b?1:0,Fa=tacRint(T.f[0],T.f[1]),F=Fa+bf,L=tacLayout(T,tacRint(T.k[0],T.k[1]),inc.k,T.lay==='corridor'&&(Fa>=5||inc.k==='hospfire'||!!T.bed)),W=L.N.length,R=L.nr;
 const cells=[];
 for(let f=0;f<F;f++)for(const n of L.N)cells.push({f,c:n.c,ty:n.ty,sl:0,s2:0,hid:0,o2:20.9,emb:0,fk:n.ty==='room'?TAC_RK[n.kind].fk:.5,h:0,gh:0,fu:n.ty==='room'?(n.court?0:1):n.ty==='hall'?.35:0,
  s:0,v:0,vic:0,vh:1,srch:n.ty==='room'?0:1,fl:0,wet:0,char:0,soot:0,wmark:0});
 const load={'低':.8,'中':1,'高':1.2,'極高':1.4}[inc.pm.load]||1;
 const B={F,bf,R,W,L,cells,cd:new Set(),roofV:0,roofS:0,roofH:1,st:{},role:{},pts:[],tx:0,exp:{},expW:{},expL:{},roof:0,ppv:0,ppvW:0,sq:[],resc:0,lost:0,vtot:0,peak:0,p:0,done:0,doneT:0,paid:0,
  mayday:0,lodd:0,hint:-1,aiT:0,fk:load,of:0,noRit:0};
 const rooms=L.N.filter(n=>n.ty==='room'&&!n.court).map(n=>n.c);
 // 地下室：一間小房留作機房（有牆），其餘打通成停車場
 const mech=L.N.find(n=>n.ty==='room'&&n.small);
 if(bf){const op=n=>n.ty!=='stair'&&n!==mech;for(const n of L.N)if(op(n))n.nbO=n.nb.concat(n.wl.filter(o=>op(L.N[o])&&!n.nb.includes(o)))}
 // 各樓層用途：地下室為停車場與機房；公寓 1F 為店面、大樓 1F 為大廳
 const use=(f,c,k)=>{const x=cells[f*W+c];x.k=k;x.fk=TAC_RK[k].fk};
 for(const c of rooms){const n=L.N[c];
  for(let f=0;f<bf;f++)use(f,c,n===mech?'mech':'park');
  if(Fa>=3&&(T.unit||TAC_UNIT[inc.k])&&!T.blast)use(bf,c,n.uent?'shop':n.small?'bath':'store');
  if(inc.k==='skyscraper'&&!n.small)use(bf,c,'lobby')}
 // 各樓層用途差異（隨機）：透天樓上是臥室、頂樓神明廳；醫院 1F 門診；機構 1F 活動室；百貨地下室可能是美食街
 for(const c of rooms){const n=L.N[c];
  if(inc.k==='mfire')for(let f=bf+1;f<F;f++){
   if(n.kind==='living')use(f,c,f===F-1&&Fa>=3?'shrine':Math.random()<.6?'bed':'living');
   else if(n.kind==='kitchen')use(f,c,Math.random()<.5?'bed':'store')}
  if(inc.k==='hospfire'&&!n.small)use(bf,c,Math.random()<.7?'clinic':'office');
  if(inc.k==='nursing'&&!n.small&&Math.random()<.5)use(bf,c,'act')}
 if(inc.k==='deptfire'&&bf&&T.ofB===undefined&&Math.random()<.5)for(const c of rooms)if(L.N[c]!==mech)for(let f=0;f<bf;f++)use(f,c,'food');
 // 醫院：每層走廊旁最近樓梯的一間小房為護理站
 if(inc.k==='hospfire'||inc.k==='nursing'){const ns=rooms.filter(c=>L.N[c].nb.some(o=>L.N[o].ty==='hall')).sort((a,b)=>tacGd({L},a,0)-tacGd({L},b,0));if(ns.length)L.N[ns[0]].kind='nurse',cells.filter(x=>x.c===ns[0]).forEach(x=>x.fk=TAC_RK.nurse.fk)}
 // 起火層：有地下室時約三分之一從 B1 起火（停車場、機房）
 let of=T.ofB!==undefined?T.ofB:T.ofF!==undefined?bf+Math.min(Fa-1,T.ofF):T.food||T.roofF?F-1:T.blast?bf:T.bas?0:bf&&Math.random()<.35?0:bf+((inc.k==='mfire'||inc.k==='fact')?tacRint(0,Math.min(1,Fa-1)):tacRint(Math.floor(Fa*.25),Math.floor(Fa*.6)));
 let oc=pick(rooms);
 if((T.cook||T.ext||T.elder||T.smk)&&of===bf&&Fa>1&&(T.unit||TAC_UNIT[inc.k]))of=bf+1;
 if(T.food)for(const c of rooms)if(!L.N[c].small)use(F-1,c,'food');
 if(T.ofK){const ks=rooms.filter(c=>tacK({cells,W,L},of,c)===T.ofK);if(ks.length)oc=pick(ks)}
 // 場區：加油站起火在加油島（卸油時在油槽區），回收場起火在堆置區
 if(T.yard==='gas'){const is=rooms.filter(c=>L.N[c].isl),tk=rooms.find(c=>L.N[c].kind==='tank');oc=/卸油/.test(tacTxt(inc))&&tk!==undefined?tk:is.length?pick(is):oc}
 if(T.yard==='wui'){const fs=rooms.filter(c=>L.N[c].kind==='forest');if(fs.length)oc=pick(fs)}
 if(T.yard==='grass'){const tn=rooms.filter(c=>L.N[c].kind==='tent'),gs=T.camp&&tn.length?tn:rooms.filter(c=>T.river?L.N[c].riv:L.N[c].kind!=='shack'&&L.N[c].kind!=='cars');if(gs.length)oc=pick(gs)}
 if(T.yard==='waste'){const ps=rooms.filter(c=>!L.N[c].walled&&L.N[c].kind!=='drum'&&L.N[c].kind!=='metal');if(ps.length)oc=pick(ps)}
 // 室外機：起火戶要有面向道路的窗
 if(T.ext){const ws=rooms.filter(c=>L.N[c].wins&&!L.N[c].small);if(ws.length)oc=pick(ws)}
 if(T.smk||T.elder){const ks=rooms.filter(c=>L.N[c].kind===(T.smk?'kitchen':'bed'));if(ks.length)oc=pick(ks)}
 if(T.cook){const ks=rooms.filter(c=>L.N[c].kind==='kitchen');if(ks.length)oc=pick(ks);else L.N[oc].kind='kitchen'}
 B.of=of;B.oc=oc;B.hoax=!!T.hoax;B.T=T;B.k=inc.k;
 // 建物防護：對應作戰圖上受威脅的民宅格，防護期間作戰圖不再直接延燒它
 if(T.wui&&inc.wf){const W=inc.wf;B.wui=1;B.wk=wfWuiTodo(W)[0];(W.prot||(W.prot=new Set())).add(B.wk);B.doneT=0}
 if(T.out)tacYardInit(inc,B,T);
 // 化工廠：約三分之二有化學品洩漏（起火層的廠區或倉庫）
 if(inc.k==='chemfire'&&(inc.train===4||Math.random()<.65)){B.chem=pick(TAC_CHEM);const ks=rooms.filter(c=>/machine|store/.test(L.N[c].kind));B.leak={f:of,c:ks.length?pick(ks):oc,on:1}}
 const prog=Math.min(.8,inc.work/inc.dur);
 const nIgn=T.hoax||T.nofire?0:T.cook||T.ext||T.roofF?1:T.blast||T.wui?2:Math.max(1,Math.min(R,Math.round((inc.pm.area||60)/100)));
 const cand=[];
 for(let f=of;f<Math.min(F,of+2);f++)for(const c of rooms)cand.push([tacGd(B,c,oc)+(f-of)*1.6+(L.N[c].win===L.N[oc].win?0:.5),f,c]);
 cand.sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<Math.min(nIgn,cand.length);i++){
  const x=tacCel(B,cand[i][1],cand[i][2]);
  x.h=Math.max(.12,(.62-i*.2)*(.75+.25*load)*(1-prog)+Math.random()*.1);x.s=Math.min(1,x.h*.9);
  if(T.cook){x.h=.3+Math.random()*.25;x.s=.8;x.o2=17}
  // 離火未熄：門窗緊閉的悶燒，含氧低、煙濃，開門有爆燃風險
  if(T.away){x.h=.25+Math.random()*.1;x.s=.95;x.o2=12.5;for(const o of L.N[cand[i][2]].nb)if(!tacOpn(B,cand[i][2],o))B.cd.add(tacDK(B,cand[i][1],cand[i][2],o))}
  if(T.ext||T.roofF){x.h=.12;x.s=.4}
  if(T.li&&i===0)x.li=1}
 // 住警器（煎魚）：廚房有點煙，沒有火
 if(T.smk){const x=tacCel(B,of,oc);x.s=.3}
 // 誤報謊報：查證報案指稱的樓層；偶爾只是燒焦味（微量煙、無火）
 if(T.hoax){B.hint=of;if(Math.random()<.35){const x=tacCel(B,of,oc);x.s=.35}}
 // 氣爆：起火點附近 2～3 間炸成瓦礫（搜救很慢），結構一開始就受損，瓦斯管線持續供氣
 if(T.blast){B.rub=rooms.slice().sort((a,b)=>tacGd(B,a,oc)-tacGd(B,b,oc)).slice(0,tacRint(2,3));
  for(const c of B.rub){const x=tacCel(B,bf,c);x.rub=1;x.fu=Math.min(x.fu,.5);x.s=Math.max(x.s,.6)}
  B.gasL={c:oc,t:150+Math.random()*90}}
 // 外部火源：室外機（外牆）、太陽能板（屋頂）
 if(T.ext)B.ext={f:of,c:oc,h:.7,side:L.N[oc].wins[0]};
 if(T.roofF)B.rf={h:.65};
 // 受困者：起火層與以上樓層
 let trap=T.hoax||T.away?0:T.elder?1:T.cook?(Math.random()<.3?1:0):Number.isFinite(inc.pm.trap)?inc.pm.trap:T.vic?tacRint(T.vic[0],T.vic[1]):0;
 for(let i=0;i<trap;i++){
  // 五層以上的建物，火在下方時有人會往屋頂避難
  if(Fa>=5&&of<F-2&&Math.random()<.25){B.roofV++;continue}
  let f=Math.min(F-1,of+tacRint(0,Math.min(2,F-1-of))),c=pick(rooms);
  if(T.elder){f=of;c=oc}
  // 建物防護：還沒撤離的住戶在民宅裡
  if(T.wui){const hs=rooms.filter(c=>L.N[c].kind==='home');if(hs.length)c=pick(hs)}
  // 氣爆：受困者多半埋在 1F 瓦礫中
  if(T.blast&&B.rub&&B.rub.length&&i<B.rub.length*2){f=bf;c=B.rub[i%B.rub.length]}
  tacCel(B,f,c).vic++;if(B.hint<0)B.hint=f}
 // 醫院：另有臥床病患無法自行避難
 if(inc.k==='hospfire'||T.bed)for(let i=0,n=T.bed?tacRint(T.bed[0],T.bed[1]):tacRint(2,4);i<n;i++){const f=Math.min(F-1,of+tacRint(0,1));{const x=tacCel(B,f,pick(rooms));x.vic++;x.bedv=(x.bedv||0)+1}trap++}
 B.vtot=trap;
 tacSite(inc,B);
 if(B.out)tacYardPost(inc,B,T);
 // 上鎖：建物約半數入口是鐵捲門或上鎖的鐵門（露天場區改由 tacOutPerimInit 依圍籬／開放邊界處理）；約 15% 的房門上鎖，需破壞進入
 if(!B.out)for(const e of B.ents)e.lock=Math.random()<(e.shop?.85:e.ramp?.3:.5)?1:0;
 // 窗戶可否直接開啟（開窗為主、破壞為輔）：超高層／百貨多為固定玻璃帷幕，其餘建物多數可推開開啟，少數為固定窗或卡死
 const wFixP=/^(skyscraper|deptfire)$/.test(inc.k)?0.75:0.18;
 for(const x of B.cells){const n=L.N[x.c];if(n&&n.win&&x.f>=bf)x.wFix=Math.random()<wFixP?1:0}
 B.lk=new Set();B.eo={};
 // 防火門（樓梯間與各層之間）：常閉式（自動關門器）、常開式（偵煙連動關閉）、被物品卡住常開、被拆除
 // 經濟狀況差的老舊公寓、宿舍常見防火門被拆走或卡住
 B.fd=new Map();B.fdO=new Map();B.poor=Math.random()<(T.poor||(TAC_UNIT[inc.k]?.35:inc.k==='mfire'?0:.1));
 if(T.lay!=='house')for(let f=0;f<F;f++)for(const n of L.N)if(n.ty==='stair')for(const o of n.nb){if(L.N[o].ty==='stair')continue;
  const r=Math.random(),t=B.poor?(r<.35?'gone':r<.65?'wedge':'auto'):(r<.07?'wedge':r<.4&&T.lay!=='house'?'mag':'auto');
  const key=tacDK(B,f,n.c,o);B.fd.set(key,{t,f,s:n.c,o});if(t==='auto')B.cd.add(key)}
 for(let f=0;f<F;f++)for(const n of L.N)if(n.ty==='room'&&!n.small&&Math.random()<.15)for(const o of n.nb)if(L.N[o].ty!=='room'&&!tacOpn(B,n.c,o,f)){const key=tacDK(B,f,n.c,o);if(B.fd.has(key)&&B.fd.get(key).t==='gone')continue;B.lk.add(key);B.cd.add(key)}
 // 分戶住宅的戶門平常是關著的（避難的住戶約兩成會沒關門）：火與煙經戶門外洩慢很多，直到有人開門或門被燒穿
 for(let f=0;f<F;f++)for(const n of L.N)if(n.uent&&Math.random()<.8)for(const o of n.nb)if(L.N[o].ty!=='room'&&!tacOpn(B,n.c,o,f))B.cd.add(tacDK(B,f,n.c,o));
 // 瓦斯桶：民宅與煮食不慎常見（多在廚房）；非火災情境不隨機生成
 if(!T.hoax&&!T.nofire&&!(inc.train&&inc.train<=3)&&Math.random()<(T.gas||(inc.k==='mfire'||inc.k==='cook'?.45:.2))){const ks=rooms.filter(c=>/kitchen|store|stall|machine/.test(L.N[c].kind));
  if(ks.length){B.gas=pick(ks);B.gasF=Math.max(bf,Math.min(F-1,of+tacRint(-1,1)))}}
 tacCivInit(inc,B);
 B.thin=!!T.thin;B.fdK=new Set([bf]);
 // 自動撒水設備：約 20% 因關閉、故障或水源不足而未動作
 if(T.spk)B.spk={ok:Math.random()>.2,fl:{}};
 // 養護機構：值班護理人員進行水平避難
 if(T.staff)B.staff={n:tacRint(2,3),t:20};
 // 屋主不在：起火戶的戶門上鎖
 if(T.away||T.elder){const u=L.N[oc].u,en=u!==undefined?L.N.find(n=>n.u===u&&n.uent):L.N[oc];
  if(en)for(const o of en.nb)if(L.N[o].ty!=='room'&&!tacOpn(B,en.c,o,of)){const key=tacDK(B,of,en.c,o);B.lk.add(key);B.cd.add(key)}}
 B.t0=S.t;B.ev=[];B.viol={};B.stab=TAC_STAB[inc.pm.stab]||1;B.dmg=T.blast?.4:0;
 B.elev=Fa>=6&&T.lay==='corridor'; // 六層以上走廊式建物有消防專用升降機
 B.fwdF=Math.max(bf+1,of>=bf+3?of-2:bf+Math.floor((F-bf)/2)); // 火在低樓層時設在建物中段，方便上方樓層搜索
 tacLayPost(inc,B);
 tacDoorInit(inc,B);
 if(typeof tacRoofInit==='function')tacRoofInit(inc,B);
 if(typeof tacWinBarInit==='function')tacWinBarInit(inc,B);
 if(typeof roeClone==='function'&&typeof ROE_GLOBAL!=='undefined'){B.roeCfg=roeClone(ROE_GLOBAL);B.roe=B.roeCfg.entryMode}
 tacSdbInit(inc,B);
 if(T.sc)tacScInit(inc,B,T);
 if(B.out&&typeof tacOutPerimInit==='function')tacOutPerimInit(B,T);
 tacDoorSyncLock(B);
 if(typeof tacMobCivInit==='function')tacMobCivInit(inc,B);
 tacSysInit(inc,B);
 inc.tac=B;tacSync(inc);
 if(T.hoax)radio(inc,'受理','指揮中心接管現場戰術指揮：報案指稱'+tacFlr(B,of)+'冒煙，現場未見明顯火光，請查證該層各戶。');
 else if(B.sc)radio(inc,'受理','指揮中心接管現場戰術指揮：'+B.sc.brief);
 else if(T.nofire)radio(inc,'受理','指揮中心接管現場戰術指揮：地上 '+Fa+' 層'+(bf?'、地下 1 層':'')+'建物、每層 '+R+' 室，通報位置 '+tacNm(B,of,oc)+(trap&&B.hint>=0?'，現場研判 '+tacFlr(B,B.hint)+' 有人待援':'')+'。');
 else radio(inc,'受理','指揮中心接管現場戰術指揮：地上 '+Fa+' 層'+(bf?'、地下 1 層':'')+'建物、每層 '+R+' 室，起火點 '+tacNm(B,of,oc)+
  (trap&&B.hint>=0?'，報案人表示 '+tacFlr(B,B.hint)+' 有人受困':'')+(B.roofV?'，有民眾逃往屋頂':'')+(bf?'；本建物有地下室（B1），地下室沒有對外窗，只能經樓梯排煙':'')+'。');
 const showW=!tacNoFire(B)||!!(B.chem&&!B.chem.nochem);
 radio(inc,'受理','周邊：'+TAC_SIDES.map(x=>TAC_SDN[x]+'側'+B.sd[x].nm+(B.sd[x].road&&!B.sd[x].big?'（大型車禁入）':'')).join('、')+
  (showW?(B.hyd?'；'+tacHydN(B)+'在'+TAC_SDN[B.hyd.side]+'側約 '+B.hyd.d+' m':inc.tender?'；附近無消防栓，水庫車循環送水':'；附近無消防栓')+(B.sp&&!tacNoFire(B)?'；送水口在'+TAC_SDN[B.sp.side]+'側':''):'')+'。')}
// 在場作業的車輛 → 戰術小組（新到場加入，離場移除）
function tacSync(inc){
 const B=inc.tac;
 for(const u of onScene(inc)){
  if(u.st!=='work'||!TAC_SQ[u.code])continue;
  if(B.sq.some(q=>q.u===u.id))continue;
  const ty=TAC_SQ[u.code];
  const sq={rookie:u.trainee?1:0,cafs:u.cafs||u.code==='機'?1:0,foam:0,vcfg:u.vstats?Object.assign({},u.vstats):null,usar:u.usar?1:0,ma:u.ma||null,u:u.id,cs:u.cs,code:u.code,ty,n:ty==='robot'?1:crewOf(u),f:-1,c:0,nf:-1,nc:0,mt:0,tf:-1,tc:0,
   task:'idle',air:1,hp:1,down:0,carry:0,line:0,lt:0,prev:null,resc:null,low:0,ext:0,wk:0,
   tside:B.arr,side:B.arr,tmv:0,pf:0,len:0,src:null,burst:0,ent:null,ws:null,fat:0,cyl:2};
  sq.foam=(typeof tacFoamUse==='function'&&tacFoamUse(B,sq,null))?1:0;
  B.sq.push(sq)}
 tacEpaSync(inc,B);
 tacSdbSync(inc,B);
 // 集結區開設後，新到小組直接在集結區那側整裝待命
 if(B.st&&B.st.stage)for(const q of B.sq)if(!q.seen){q.seen=1;if(q.ty!=='ladder')q.side=B.st.stage.side}
 tacVolSync(inc,B);
 B.sq=B.sq.filter(q=>{if(q.epa||q.vol||q.sdb)return true;const u=S.units.find(x=>x.id===q.u);
  if(u&&u.inc===inc.id&&u.st==='work')return true;
  if(q.down)B.mayday=Math.max(0,B.mayday-1);
  if(B.sp&&B.sp.u===q.u){B.sp.on=0;B.sp.u=null}
  if(q.ty==='ladder'&&typeof tacClearAerialBy==='function')tacClearAerialBy(B,q.u);
  return false})}
const tacIn=q=>q.f>=0;
// 可通行的鄰點：同層經門相通；樓梯間上下樓（含登頂至 RF 屋頂分區）；1F 入口或已開通之架梯窗口通往屋外（機器人禁走梯與登頂）
function tacAdj(B,f,c,opt){
 const isBot=!!(opt&&opt.ty==='robot'),noLad=isBot||!!(opt&&opt.noLad);
 if(f===B.F&&B.rfCells){
  const r=(typeof tacRoofNb==='function'?tacRoofNb(B,c):B.L.N[c].nb).map(x=>[B.F,x]);
  if(tacStair(B,c)&&!(B.cz&&B.cz.has(B.F-1)))r.push([B.F-1,c]);
  return r}
 const r=tacNb(B,f,c).map(x=>[f,x]);
 if(tacStair(B,c)){const ok=x=>!(B.cz&&B.cz.has(x));
  if(f>0&&ok(f-1))r.push([f-1,c]);
  if(f<B.F-1&&ok(f+1))r.push([f+1,c]);
  if(f===B.F-1&&!B.out&&B.rfCells&&!isBot)r.push([B.F,c])}
 if(f<=B.bf&&B.ents.some(e=>e.c===c&&tacEF(B,e)===f&&!(e.shop&&e.lock)))r.push([-1,0]);
 else if(!noLad&&f>=B.bf&&f<B.F&&typeof tacLadderOpenAt==='function'&&tacLadderOpenAt(B,f,c).length)r.push([-1,0]);
 return r}
// 從 (f0,c0) 到 (tf,tc) 的最短路徑（廣度優先，含拓樸版本快取）；回傳整條路徑，不含起點
function tacPath(B,f0,c0,tf,tc,opt){
 const key=(f,c)=>f<0?-1:f*B.W+c,goal=key(tf,tc),start=key(f0,c0);
 if(goal===start)return[];
 const isBot=!!(opt&&opt.ty==='robot'),noLad=opt===true||isBot||!!(opt&&opt.noLad);
 let pv=(B.cz?B.cz.size:0)*31+(B.ents?B.ents.length:0);
 if(B.ents)for(let i=0;i<B.ents.length;i++)if(B.ents[i].shop&&B.ents[i].lock)pv+=1024*(i+1);
 if(B.ladders&&B.ladders.length){let lo=0;for(let i=0;i<B.ladders.length;i++){const l=B.ladders[i],b=typeof tacWinBar==='function'?tacWinBar(B,l.f,l.c,l.side):null;if(l.ready&&(!b||b.type==='none'||b.cut))lo+=(i+1)*131}pv+=lo*17+B.ladders.length*7}
 if(B._pv!==pv){B._pv=pv;B._pc=new Map()}
 const modeTag=isBot?2:noLad?1:0,ck=(start*100003+goal)*4+modeTag,hit=B._pc.get(ck);
 if(hit!==undefined)return hit;
 const adjOpt={ty:isBot?'robot':null,noLad};
 const prev=new Map([[start,null]]),qu=[[f0,c0]];let qi=0;
 while(qi<qu.length){const n=qu[qi++];if(key(n[0],n[1])===goal)break;if(n[0]<0)continue;
  for(const m of tacAdj(B,n[0],n[1],adjOpt)){const k=key(m[0],m[1]);if(!prev.has(k)){prev.set(k,n);qu.push(m)}}}
 if(!prev.has(goal)){B._pc.set(ck,[]);return[]}
 const out=[];let cur=tf<0?[-1,0]:[tf,tc];
 while(key(cur[0],cur[1])!==start){out.push(cur);cur=prev.get(key(cur[0],cur[1]))}
 out.reverse();B._pc.set(ck,out);return out}
// 換瓶前的任務已經沒有意義（射水目標火已熄）
const tacStale=(B,p)=>!!TAC_WET[p.task]&&p.task!=='cover'&&p.tf>=0&&tacCel(B,p.tf,p.tc).h<.05;
function tacNext(B,q){
 if(B.water){const s6=tacSc6Next(B,q);if(s6!==undefined)return s6}
 if(typeof tacRetreatNext==='function'){const rn=tacRetreatNext(B,q);if(rn!==undefined)return rn}
 if(q.f===q.tf&&q.c===q.tc)return null;
 if(q.f<0){if(!q.ent)q.ent=tacBestEnt(B,q.side,q.tf,q.tc,false,q);return q.ent?[tacEF(B,q.ent),q.ent.c]:null}
 return tacPath(B,q.f,q.c,q.tf,q.tc,q.ty==='robot'?{ty:'robot'}:null)[0]||null}
function tacStepTime(B,q,ns){
 if(q.ty==='boat')return 1.3/(q.vcfg&&q.vcfg.boatSpd?q.vcfg.boatSpd:1);
 const viaLad=(q.f<0&&q.ent&&q.ent.isLad)||(ns[0]<0&&q.f>=0&&typeof tacLadderOpenAt==='function'&&tacLadderOpenAt(B,q.f,q.c).length>0&&!(q.f<=B.bf&&B.ents.some(e=>e.c===q.c&&tacEF(B,e)===q.f)));
 const openEdge=(q.f<0&&q.ent&&q.ent.free)||(ns[0]<0&&B.openPerim);
 let t=viaLad?(q.carry?(q.escort?3.5:4.5):2.8):openEdge?.9:q.f<0||ns[0]<0?1.5:ns[0]!==q.f?(tacElevOK(B,q.f,ns[0])?.6:2.2):1.8;
 if((q.ppe==='A'||q.ppe==='B'||q.ppe==='C')&&q.vcfg&&q.vcfg.hazSpd)t/=q.vcfg.hazSpd;
 const cl=ns[0]>=0?tacCel(B,ns[0],ns[1]):null;
 if(cl){const tlv=q&&q.vcfg?q.vcfg.ticLv:(tacTIC(q)?1:0);const rLidar=q.ty==='robot'&&q.vcfg&&q.vcfg.roboComm;t*=1+cl.s*(rLidar?.15:tlv>=3?.2:tlv===2?.35:tlv===1?.5:1.4)}
 if(cl&&cl.f===B.F&&cl.rfKind==='tank')t*=1.45;     // 屋頂蓄水塔：物理障礙繞行較慢
 if(cl&&q.ty!=='robot')t*=tacLowPost(cl);           // 煙層低：蹲低、爬行前進          // 濃煙中摸索前進：有 TIC 較快
 if(q.task==='attack'&&q.line)t*=1.4;
 if(q.carry&&!viaLad){t*=q.escort?(q.buddyMask?1.2:1.1):(q.cbed?tacBedSlow(q)*(B._bedSlowMult||1):1.5);
  if(ns[0]!==q.f&&ns[0]>=0&&q.f>=0&&B._stairMult&&B._stairMult<1)t*=B._stairMult}
 if(q.carryGas)t*=1.35;
 if(ns[0]>=0&&(B.L.N[ns[1]].hole||(q.f>=0&&B.L.N[q.c].hole)))t*=(q.carry?5:2.5)/(q.vcfg&&q.vcfg.ropeMult?q.vcfg.ropeMult:1); // 人孔：垂降、以三腳架吊升（電動上升器＋複合三腳架可顯著加速）
 if(q.ty==='robot'){t*=1.6*(q.vcfg&&q.vcfg.roboComm?.76:1)*(q.vcfg&&q.vcfg.roboFront&&cl&&cl.rub?.72:q.vcfg&&q.vcfg.roboFront?.88:1)}
 const gs=typeof hqGearStats==='function'?hqGearStats():null;
 if(gs&&q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat')t*=q.ty==='resc'?gs.rescue.moveMult:gs.fire.moveMult;
 t*=tacSk(q).t;                            // 能力分級：菜鳥、義消較慢，特搜較快
 if(q.task==='ritgo')t*=.8;
 return t*(1+(q.fat||0)*.6)}
// 耐熱上限（無水線掩護）：超過就拒絕進入；所在空間再熱一點（+.05）就自動撤退。機器人不受限
// h .55 約 460°C（正職、特搜）；菜鳥與義消經驗不足，.45 約 370°C 就不進入；混紡消防衣＋HI3 消防鞋可提升耐熱上限
const tacHotLim=q=>q.ty==='robot'?9:q.sdb?.3:(q.rookie||q.sk==='rookie'||q.sk==='vol'||q.sk==='volp'?.45:.55)+(typeof hqGearStats==='function'?hqGearStats().fire.hotAdd:0);
// 殘火處理需要水線的空間：深層悶燒（堆積物）、鋰電池、油品、可燃物多的倉儲與賣場
const tacOvhWet=(B,x)=>!!(x&&(x.deep||x.li||x.fuel||(x.ty==='room'&&(TAC_RK[tacK(B,x.f,x.c)]||{fk:1}).fk>=1.4)));
// 帶著有水、壓力足夠的水線：可以邊射水邊推進，不受耐熱上限限制
const tacCovered=(q,eff)=>!!(TAC_WET[q.task]&&q.line&&eff>0&&q.pf>.15&&!(q.burst>0));
const tacTmp=(B,x)=>tacParam(B,x).temp;
// 從目前位置（屋外時從最近入口）到目標經過的空間
function tacRoute(B,q,f,c){
 const pOpt=q&&q.ty==='robot'?{ty:'robot'}:null;
 if(q.f>=0)return tacPath(B,q.f,q.c,f,c,pOpt);
 const e=tacBestEnt(B,q.side,f,c,false,q);return e?[[tacEF(B,e),e.c]].concat(tacPath(B,tacEF(B,e),e.c,f,c,pOpt)):[]}
// 會帶水線出水的任務：靠水線掩護推進，不用耐熱上限拒絕（沒有水線時由移動中的檢查擋下）
const TAC_HOSEK={dcool:1,attack:1,confine:1,hydro:1,guard:1};
// 安全區：沒有煙、熱（含熱煙層）、化學品、缺氧的空間，可以不戴面罩（不接肺力閥、不耗氣）
const tacSafe=x=>x.s<.12&&x.h<.04&&(x.gh||0)<.15&&!(x.hz>0)&&x.o2>=19.5&&!((x.cz||0)>.03);
// 一般義消可進入做初期搜索的乾淨無煙空間（無明火、無濃煙、無熱煙層、無化災/瓦礫、氧氣正常）
const tacVolClean=x=>!!x&&!x.rub&&x.h<.03&&x.s<.15&&(x.gh||0)<.12&&!(x.hz>0)&&x.o2>=19.5&&!((x.cz||0)>.03);
// 高樓：起火層的直下層是安全區邊界，進入起火層（以上）前一定要先接上肺力閥
const tacHiR=B=>B.F-B.bf>=5;
// 接上肺力閥的時機：要進入不安全的空間（低樓層在燃燒門外、高樓在起火層直下層）
function tacMaskNeed(B,q,ns){
 if(q.mk||q.ty==='robot'||q.ty==='ladder'||q.ty==='boat'||B.wild||B.water||B.rtf||(q.ppe||'F')==='C')return false;
 if(!tacSafe(tacCel(B,ns[0],ns[1])))return true;
 return tacHiR(B)&&ns[0]>=B.of&&B.cells.some(x=>x.f===B.of&&(x.h>.05||x.s>.2))}
// 小組拒絕命令：回傳以「拒絕：」開頭的原因（'' 表示接受）。機器人不會拒絕
function tacRefuse(B,q,k,f,c){
 if(q.ty==='robot'||q.ty==='ladder'||q.down)return'';
 if(k==='exit'||k==='rit'||k==='truck'||k==='ppv'||k==='stand'||k==='hyd'||k==='cover'||k==='sky'||k==='trans'||k==='relay'||/^ppe/.test(k))return'';
 {const w=tacSdbRefuse(B,q,k,f,c);if(w)return w}
 if(q.fat>=.85&&(f===undefined||f>=0||k==='roof'||k==='roofres'))return'拒絕：隊員體力透支（疲勞 '+Math.round(q.fat*100)+'%），需先撤出休息';
 if(f===undefined||f<0)return'';
 {const w=tacScRefuse(B,q,k,f,c);if(w)return w}
 if(TAC_HOSEK[k]||(k==='neut'&&B.chem&&tacCP(B.chem).wr))return'';
 const lim=tacHotLim(q),tf=k==='roof'||k==='roofres'?B.F-1:f;
 const rt=tacRoute(B,q,tf,k==='roof'||k==='roofres'?tacNearStair(B,B.F-1,0):c),hot=rt.find(p=>tacHx(B,tacCel(B,p[0],p[1]))>lim);
 if(hot){const x=tacCel(B,hot[0],hot[1]),tg=hot[0]===f&&hot[1]===c;
  return'拒絕：'+(tg?'目標':'路線經過的')+tacNm(B,hot[0],hot[1])+'煙層溫度約 '+tacTmp(B,x)+'°C，沒有水線掩護無法進入'+(lim<.5?'（'+tacSk(q).n+'耐熱上限較低）':'')+'，請先射水降溫'}
 return''}
// 能力：回傳 '' 表示可以，否則為不可執行的原因
const tacCanFoam=q=>!!(q&&(q.code==='57'||q.code==='機'||q.cafs||(q.vcfg&&q.vcfg.foamSys)));
function tacCan(B,q,k,f,c){
 if(q.down)return'該組已倒地，等待 RIT 救援';
 if(typeof tacSc7Can==='function'){const s7=tacSc7Can(B,q,k,f,c);if(s7!==null)return s7}
 {const s6=tacSc6Can(B,q,k,f,c);if(s6!==null)return s6}
 {const cb=tacCbCan(B,q,k,f,c);if(cb!==null)return cb}
 {const s3=tacSc3Can(B,q,k,f,c);if(s3!==null)return s3}
 {const s4=tacSc4Can(B,q,k,f,c);if(s4!==null)return s4}
 {const rs=tacRescCan(B,q,k,f,c);if(rs!==null)return rs}
 if(typeof tacLadCan==='function'){const lc=tacLadCan(B,q,k,f,c);if(lc!==null)return lc}
 {const w=tacOutCan(B,q,k,f,c)||tacHazCan(B,q,k)||tacScCan(B,q,k,f,c)||tacSdbCan(q,k);if(w)return w}
 if(q.sk==='vol'&&(TAC_VOLNO[k]||(k==='dctrl'&&f>=0)))return'拒絕：義消（一般）限屋外水線與乾淨無煙空間初期搜索，不執行入室攻擊或深入火場任務（可改派義消+或正職）';
 if(q.sk==='vol'&&(k==='search'||k==='move')&&f>=0){const vx=tacCel(B,f,c);
  if(!tacVolClean(vx)||tacRoute(B,q,f,c).some(p=>!tacVolClean(tacCel(B,p[0],p[1]))))return'拒絕：義消（一般）僅能在乾淨無煙的空間'+(k==='search'?'進行初期搜索':'移動')+'（該處或路線有煙熱／危害，請改派義消+或正職）'}
 if(q.vol&&k==='sky')return'義消徒步到場，沒有車頂砲塔';
 if(q.vol&&(k==='attack'||k==='confine'||k==='trans'||k==='cover'||k==='hydro'||k==='guard')&&!tacVolPump(B)&&!(q.sk==='volp'&&(k==='attack'||k==='confine'||k==='hydro'||k==='guard')&&B.sp&&B.sp.on&&f!==undefined&&f>B.bf))return'現場無停妥之警消幫浦車可供拉水線';
 if(q.ty==='med'&&k!=='move'&&k!=='exit')return'特搜醫療組在屋外支援傷患處置，不進入建物';
 if(k==='beat'||k==='brk')return tacWildCan(B,q,k,c);
 if(q.task==='station')return'駐守'+tacStnDef(q.stn).n+'，請先撤除站點';
 if(B.cz&&f!==undefined&&B.cz.has(f)&&k!=='exit')return'該樓層已坍塌，禁止進入';
 if(B.dmg>=.8&&f!==undefined&&f>=B.of&&q.ty!=='ladder'&&q.ty!=='robot'&&k!=='exit'&&k!=='rit'&&k!=='truck'&&k!=='stand'&&k!=='ppv'&&k!=='cover')return'結構有坍塌危險，起火樓層以上禁止入室（請用雲梯射水等外部防禦）';
 const lad=q.ty==='ladder';
 if(k==='exit')return lad?'雲梯組在建物外作業':'';
 if(k==='relay')return tacRelayCan(B,q);
 if(k==='truck')return(q.ty==='pump'||lad)?'':'只有幫浦車與雲梯車需要移車';
 if(k==='stand')return q.ty!=='pump'?'只有幫浦組能做送水口加壓':!B.sp?'本建物沒有連結送水管（七層以上，或五層以上的大型場所才有）':B.sp.on&&B.sp.u!==q.u?'送水口已由其他車接妥':tacIn(q)?'人員在室內':tacCanSide(B,q,B.sp.side);
 if(k==='ppv')return q.ty==='vent'||(q.ty==='pump'&&(q.code==='11'||(q.vcfg&&q.vcfg.hasPortFan)))?'':'需要排煙組或配置正壓排煙機的幫浦車';
 if(k==='hyd')return q.ty!=='pump'?'只有幫浦車能佔水':!B.hyd?'附近沒有消防栓或可吸水的水域（水庫車循環送水）':tacIn(q)?'人員在室內':q.tside===B.hyd.side&&!q.tmv?'已在'+tacHydN(B)+'那一側':tacCanSide(B,q,B.hyd.side);
 if(k==='rit')return(lad||q.ty==='robot')?'此組無法編為 RIT':'';
 if(k==='cover')return(q.ty!=='pump'&&!q.vol)?'只有幫浦組或義消（自現場幫浦車拉線）能做周界防護':Object.keys(B.exp).length?'':'四周沒有鄰棟';
 if(q.air<.3&&!lad&&q.ty!=='robot'&&k!=='exit'&&k!=='force'&&k!=='dctrl')return'空氣瓶不足，需先撤出換瓶';
 if((k==='force'||k==='dctrl')&&(f===undefined||f<0))return q.ty==='robot'?'機器人無法執行':tacIn(q)?'人員在室內':'';
 if(f===undefined||f<0)return'請點選建物內的位置';
 if(f===B.F){
  if(B.out||!B.rfCells)return'室外場景沒有屋頂分區';
  if(q.ty==='robot')return'拒絕：機器人無法登上屋頂分區';
  if(lad){
   const lmax=tacLadMax(q);
   if(B.F-B.bf>lmax)return'屋頂超出雲梯可達高度（限 '+lmax+'F）';
   if(k==='roofres'||k==='roof'||k==='master')return tacLadSide(B,q,null)?'':'沒有大型車可停靠的道路，雲梯無法架設';
   return'雲梯在屋頂只能執行屋頂救援、屋頂排煙或高空射水'}
  if(k==='attack'||k==='confine'||k==='guard')return(q.ty==='pump'||q.sk==='volp')?'':'此組沒有水線';
  if(k==='overhaul'||k==='move'||k==='gas'||k==='roofres'||k==='roof'||k==='extg')return'';
  return'屋頂分區不適用「'+(TAC_TASK[k]||k)+'」'}
 if(k==='shore')return tacShoreCan(B,q,f,c);
 if(lad){
  const lmax=tacLadMax(q);
  if(f<B.bf)return'地下室無法使用雲梯';
  if(k==='roofres')return B.F-B.bf>lmax?'屋頂超出雲梯可達高度（限 '+lmax+'F）':'';
  if(f-B.bf>=lmax)return'超出雲梯可達高度（'+lmax+'F 以下）';
  if(k==='roof')return tacLadSide(B,q,null)?'':'沒有大型車可停靠的道路，雲梯無法架設';
  if(k==='vvent')return f!==B.F-1||B.L.N[c].ty!=='room'?'垂直排煙請點頂樓的房間':B.F-B.bf>lmax?'屋頂超出雲梯可達高度（限 '+lmax+'F）':tacLadSide(B,q,null)?'':'沒有大型車可停靠的道路';
  if(k==='ladder'||k==='master'||k==='vent'){const n=B.L.N[c];
   if(!n.wins)return'雲梯須靠對外窗作業';
   return tacLadSide(B,q,n.wins)?'':'此室的窗戶面向'+n.wins.map(w=>TAC_SDN[w]+'側'+B.sd[w].nm).join('、')+'，雲梯車無法停靠'}
  return'雲梯組只能雲梯救援、雲梯射水、架雲梯通道或經窗排煙'}
 if(k==='master'||k==='ladder')return'需要雲梯車';
 if(k==='move'||k==='gas'||k==='ident'||k==='plug')return'';
 if(k==='sky'){if(q.ty!=='pump')return'車頂砲塔需要幫浦車';if(tacIn(q))return'人員在室內，請先撤出';
  if(tacSkyOpen(B,c))return tacSkySides(B,q,c).length?'':'超出車頂砲塔射程（約 '+TAC_SKYR*5+' 公尺，從幫浦車可停靠的道路量起）';
  if(f<B.bf||f-B.bf>2)return'車頂砲塔只能打 1F～3F 的窗口';
  if(!tacSkySides(B,q,c).length)return'此室的窗戶不面向幫浦車可停靠的道路';return''}
 if(k==='guard'&&!B.out)return'周界防護只針對鄰接的建築物，請點選鄰棟那一側';
 if(k==='attack'||k==='guard'||k==='confine')return(q.ty==='pump'||q.ty==='robot'||q.sk==='volp'||(q.vol&&k==='guard'&&B.out))?'':'此組沒有水線';
 if(k==='force'||k==='dctrl')return q.ty==='robot'?'機器人無法執行':'';
 if(k==='overhaul')return q.ty==='robot'?'機器人無法翻搜殘火':B.L.N[c].ty!=='room'?'請點選房間':'';
 if(k==='npv')return q.ty!=='vent'?'負壓排煙需要排煙組的排風機':f<B.bf?'地下室沒有對外窗':!B.L.N[c].wins?'此處沒有對外窗':'';
 if(k==='vvent')return q.ty==='robot'?'機器人無法上屋頂':f!==B.F-1||B.L.N[c].ty!=='room'?'垂直排煙請點頂樓的房間（在其正上方屋頂開孔）':'';
 if(k==='hydro')return(q.ty!=='pump'&&q.sk!=='volp')?'水霧排煙需要幫浦組或義消+的水線':f<B.bf?'地下室沒有對外窗':!B.L.N[c].wins?'此處沒有對外窗':'';
 if(k==='trans'){if(q.ty!=='pump'&&!q.vol)return'過渡射水需要幫浦組或義消（自現場幫浦車拉線）';if(tacIn(q))return'過渡射水只能由室外經窗口往室內打，人員要先在屋外';if(f<B.bf||f-B.bf>1)return'過渡射水只能從地面打 1F、2F 的窗口';
  const n=B.L.N[c];if(!n.wins||!n.wins.some(w=>B.sd[w].road))return'此室的窗戶不面向可站位的道路';return''}
 if(k==='search2')return q.ty==='robot'?'機器人無法搜索搬運':B.L.N[c].ty!=='room'?'只有房間需要搜索':'';
 if(k==='search')return q.ty==='robot'?'機器人無法搜索搬運':B.L.N[c].ty!=='room'&&!(f>=0&&tacCel(B,f,c).vic)?'只有房間需要搜索':'';
 if(k==='carrygas'){
  if(q.ty==='robot'||q.ty==='ladder'||q.ty==='boat'||q.ty==='med'||q.sk==='vol'||q.sdb)return'此組無法執行搬離瓦斯桶（需正職或義消+）';
  if(B.gas===undefined||!B.gasK||B.gasX||B.gasOut===2)return'現場無待搬離的瓦斯桶';
  if(B.gasOut===1)return'已有其他小組正在搬離瓦斯桶';
  if(f!==B.gasF||c!==B.gas)return'請點選瓦斯桶所在的空間（'+tacNm(B,B.gasF,B.gas)+'）';
  const gx=tacCel(B,f,c);
  if(gx.h>=.25||(gx.gh||0)>=.3||(gx.h>=.12&&!gx.wet))return'拒絕：'+tacNm(B,f,c)+'溫度過高（約 '+tacTmp(B,gx)+'°C），直接搬運瓦斯桶極易引爆，請先射水降溫後再搬離';
  return''}
 if(k==='roofres')return q.ty==='robot'?'機器人無法上屋頂':'';
 if(k==='vent'&&f<B.bf)return'地下室沒有對外窗，只能經樓梯與屋頂排煙';
 if(k==='vent')return q.ty==='robot'?'機器人無法操作窗戶':!B.L.N[c].win?(tacStair(B,c)?'屋頂排煙請點頂樓樓梯間':'此處沒有對外窗'):'';
 if(k==='roof')return q.ty==='robot'?'機器人無法上屋頂':'';
 return''}
// 下達指令
// 命令被拒絕或無法執行：畫面提示；小組自己拒絕的（「拒絕：」開頭）另以無線電回報
function tacNo(inc,q,why){const r=/^拒絕：/.test(why);msg=q.cs+'：'+(r?why.slice(3):why);
 if(r)radio(inc,q.cs,'報告指揮官，無法執行：'+why.slice(3)+'。')}
// 雲梯車可停靠的一側：wins 為窗戶方向（null 表示任一側，用於屋頂），優先目前所在側
function tacLadSide(B,q,wins){
 const ok=(wins||TAC_SIDES).filter(s=>!tacCanSide(B,q,s));
 return ok.includes(q.tside)?q.tside:ok[0]||null}
// 親自指揮的程度（0～1）：親自下令過的小組數（每個親自做的決策也算 1）相對全部小組（6 成以上、至少 2 組全額）；同一組反覆下令不會加分
const tacPlayF=B=>{const n=Object.keys(B.pcU||{}).length+(B.decN||0);return n<1?0:Math.min(1,n/Math.max(2,Math.ceil(B.sq.length*.6)))};
function tacOrder(inc,q,k,f,c,quiet,side,door){
 const B=inc.tac,ok=tacOrderDo(inc,B,q,k,f,c,quiet,side,door);
 if(ok){q.wd=0;if(!tacAIRun){q.pc=1;q.pcI=0;B.pcN=(B.pcN||0)+1;(B.pcU||(B.pcU={}))[q.u]=1}}
 return ok}
function tacOrderDo(inc,B,q,k,f,c,quiet,side,door){
 if(q.rtfLock){if(!quiet)tacNo(inc,q,'該組正由警方護衛執行 RTF 任務，暫時不受消防單獨控制');return false}
 if(q.carryGas&&k!=='exit'){if(!quiet)msg=q.cs+'：正在搬離瓦斯桶撤出中，待放置屋外安全區後再下令';return false}
 if(/^ppe/.test(k))return tacPPE(inc,B,q,k.slice(3),quiet);
 if(k==='relay')return tacRelayOrder(inc,B,q,quiet);
 let rOpen=0;if(k==='vent'&&f===B.F-1&&tacStair(B,c)){k='roof';rOpen=1} // 經窗排煙點頂樓樓梯間＝開啟屋頂出入口
 if(k==='truck')return tacTruck(inc,B,q,side,quiet);
 if(k==='hyd'){const why=tacCan(B,q,'hyd');if(why){if(!quiet)msg=q.cs+'：'+why;return false}
  if(tacTruck(inc,B,q,B.hyd.side,1)){radio(inc,q.cs,'收到，移車至'+TAC_SDN[B.hyd.side]+'側'+tacHydN(B)+(B.hyd.draft?'架設吸水管取水。':'佔水。'));return true}return false}
 if(k==='guard'&&side){k='cover'}
 if(k==='cover'){
  if(q.vol){
   const why=!side||B.exp[side]===undefined?'請點選鄰棟那一側':tacIn(q)?'人員在室內':'';
   const p=why?null:tacVolPump(B,null,side);
   const ws=why||!p?null:(TAC_SIDES.filter(x=>x!==side&&!tacOpp(x,side)&&B.sd[x].road).sort((a,b)=>tacOutLen(p.tside,a)-tacOutLen(p.tside,b))[0]||null);
   if(why||!p||!ws){if(!quiet)msg=q.cs+'：'+(why||(!p?'現場無停妥之警消幫浦車可供拉水線':'沒有相鄰道路可站位射水'));return false}
   q.prev=null;q.task='cover';q.cside=side;q.tf=-1;q.tc=0;q.lt=S.t;q.ws=ws;q.lu=p.u;
   if(!quiet)radio(inc,q.cs,'收到，自 '+p.cs+' 拉水線於'+TAC_SDN[ws]+'側對'+TAC_SDN[side]+'側鄰棟外牆周界防護。');
   return true}
  const why=q.ty!=='pump'?'只有幫浦組能做周界防護':!side||B.exp[side]===undefined?'請點選鄰棟那一側':tacIn(q)?'人員在室內':'';
  const ts=why?null:tacCoverSide(B,q,side);
  if(why||!ts){if(!quiet)msg=q.cs+'：'+(why||'沒有相鄰道路可停車射水');return false}
  if(B.sp&&B.sp.u===q.u){B.sp.on=0;B.sp.u=null;radio(inc,q.cs,'離開送水口，連結送水管停止加壓！')}
  q.prev=null;q.task='cover';q.cside=side;q.tf=-1;q.tc=0;q.lt=S.t;q.ws=null;
  if(ts!==q.tside)tacTruck(inc,B,q,ts,1);
  if(!quiet)radio(inc,q.cs,'收到，於'+TAC_SDN[ts]+'側對'+TAC_SDN[side]+'側鄰棟外牆周界防護。');
  return true}
 if(k==='rope')return tacSc4RopeOrder(inc,B,q,f,c,quiet);
 if(k==='dcool')return tacDcoolOrder(inc,B,q,f,c,quiet);
 if(k==='veis')return tacVeisOrder(inc,B,q,f,c,quiet);
 const why=tacCan(B,q,k,f,c)||tacRefuse(B,q,k,f,c);
 if(why){if(!quiet)tacNo(inc,q,why);return false}
 q._clnSay=0;q.ladCut=0;q.cutSide=null;
 if(q.ty==='ladder'&&k!=='aeriallad'&&typeof tacClearAerialBy==='function')tacClearAerialBy(B,q.u);
 if(typeof tacLadOrder==='function'){const lo=tacLadOrder(inc,B,q,k,f,c,quiet);if(lo!==null)return lo}
 if(typeof tacSc7Order==='function'){const s7o=tacSc7Order(inc,B,q,k,f,c,quiet);if(s7o!==null)return s7o}
 {const s6o=tacSc6Order(inc,B,q,k,f,c,quiet);if(s6o!==null)return s6o}
 // AI 下令（quiet）：路線或目標經過超過本組防護等級的化學品區域就不派
 if(quiet&&B.chem&&f>=0&&k!=='exit'&&k!=='trans'&&k!=='sky'&&q.ty!=='ladder'&&q.ty!=='robot'){const p=tacPPEx(q,k)+(k==='attack'&&B.st.decon&&B.chem.fl&&!B.chem.tox?1:0),st=q.f>=0?[q.f,q.c]:null;
  const e=st?null:tacBestEnt(B,q.side,f,c,false,q),path=st?tacPath(B,st[0],st[1],f,c):e?[[tacEF(B,e),e.c]].concat(tacPath(B,tacEF(B,e),e.c,f,c)):[];
  if(path.some(x=>(tacCel(B,x[0],x[1]).hz||0)>p))return false}
 // 攻擊線：先確認水帶拉得到
 let ln=null;
 if((k==='force'||k==='dctrl')&&side){
  const se=B.ents.find(e=>e.side===side);
  if(!se){if(!quiet)msg=q.cs+'：該側沒有入口';return false}
  if(B.openPerim||se.free){if(!quiet)msg=q.cs+'：此側為開放式露天邊界，可直接步入，不需破壞或門控';return false}
  if(k==='dctrl'&&se.gate){if(!quiet)msg=q.cs+'：圍籬閘門無需室內門控，請直接進入或視上鎖狀態下令破壞進入';return false}
  if(B.sp&&B.sp.u===q.u){B.sp.on=0;B.sp.u=null}
  q.prev=null;q.wk=0;q.dcd=0;q.task=k;q.tf=-1;q.tc=0;q.ws=side;q.dside=side;q.ent=null;
  if(!quiet)radio(inc,q.cs,'收到，'+TAC_TASK[k]+'，'+TAC_SDN[side]+'側'+(se.gate?(se.gateNm||'圍籬閘門'):'入口')+'。');
  return true}
 if(k==='vvent'&&q.ty!=='ladder'){
  q.prev=null;q.wk=0;q.task='vvent';q.vc=c;q.tf=B.F-1;q.tc=tacNearStair(B,B.F-1,c);q.ent=tacBestEnt(B,q.side,q.tf,q.tc,false,q);
  if(!quiet)radio(inc,q.cs,'收到，上屋頂於'+tacNm(B,f,c)+'正上方開孔垂直排煙。');
  return true}
 if(k==='trans'){
  const p=q.vol?tacVolPump(B,q.side):q;
  if(q.vol&&!p){if(!quiet)msg=q.cs+'：現場無停妥之警消幫浦車可供拉水線';return false}
  const sd=B.L.N[c].wins.filter(w=>B.sd[w].road).sort((a,b)=>tacOutLen(p.tside,a)-tacOutLen(p.tside,b))[0];
  const p2=q.vol?(tacVolPump(B,sd)||p):q;
  if(B.sp&&B.sp.u===q.u){B.sp.on=0;B.sp.u=null;radio(inc,q.cs,'離開送水口，連結送水管停止加壓！')}
  q.prev=null;q.wk=0;q.task='trans';q.tf=-1;q.tc=0;q.lf=f;q.lc=c;q.ws=sd;q.lt=S.t;q.ent=null;q.lu=p2.u;q.warn=0;q.tHold=0;q.tWhy='';q.tMan=quiet?0:1;
  if(!quiet)radio(inc,q.cs,'收到，'+(q.vol?'自 '+p2.cs+' 拉水線':'')+'由'+TAC_SDN[sd]+'側窗口對'+tacNm(B,f,c)+'過渡射水，壓制降溫並持線警戒（室內有人時自動停放）。');
  return true}
 if(k==='sky'){const sd=tacSkySides(B,q,c).sort((a,b)=>(a===q.tside?0:1)-(b===q.tside?0:1))[0];
  if(B.sp&&B.sp.u===q.u){B.sp.on=0;B.sp.u=null;radio(inc,q.cs,'離開送水口，連結送水管停止加壓！')}
  q.prev=null;q.wk=0;q.task='sky';q.tf=-1;q.tc=0;q.lf=f;q.lc=c;q.ws=sd;q.lt=S.t;q.ent=null;q.warn=0;
  if(sd!==q.tside)tacTruck(inc,B,q,sd,1);
  if(!quiet)radio(inc,q.cs,'收到，'+(sd!==q.tside?'移車至'+TAC_SDN[sd]+'側，':'')+'以車頂砲塔對'+tacNm(B,f,c)+'射水壓制'+(tacSkyOpen(B,c)?'（直接打露天火點）':'（經窗口打進室內）')+'。');
  return true}
 if(k==='attack'||k==='guard'||k==='hydro'||k==='confine'){ln=tacLineTo(B,q,f,c);
  if(!ln){if(!quiet)msg=q.cs+'：水帶長度不足（上限 '+TAC_HOSE+' 條）'+(B.sp&&f>=1?'，請先做送水口加壓，改由各樓層出水口接線':'')+'，或移車到較近入口那側';return false}}
 if(B.sp&&B.sp.u===q.u&&k!=='stand'){B.sp.on=0;B.sp.u=null;radio(inc,q.cs,'離開送水口，連結送水管停止加壓！')}
 q.prev=null;q.wk=0;q.ext=0;q.ws=null;q.dcd=0;q.dpK=null;q.dpO=0;q.dpRisk=0;q.dpOpen=0;q.dpDone=null;q.cSwpK=null;q.cSwpI=null;q.cSwpT=0;q.cSwpDone=null;if(k!=='fwdref')q.refill=null;q.dto=(k==='force'||k==='dctrl')&&door!=null?door:null;
 if(ln)q.lu=ln.u;
 q.ent=ln&&ln.ent&&ln.src==='pump'&&(ln.u===q.u||q.vol)?ln.ent:(f>=0&&q.ty!=='ladder'?tacBestEnt(B,q.side,f,c,false,q):null);
 if(k==='exit'){q.task='exit';q.tf=-1;q.tc=0}
 else if(k==='stand'){q.task='stand';q.tf=-1;q.tc=0;
  if(q.tside!==B.sp.side)tacTruck(inc,B,q,B.sp.side,1)}
 else if(k==='rit'){q.task='rit';q.tf=-1;q.tc=0;
  const dn=B.sq.find(x=>x.down&&!B.sq.some(y=>y.task==='ritgo'&&y.resc===x.u));
  if(dn){q.task='ritgo';q.resc=dn.u;q.tf=dn.f;q.tc=dn.c}}
 else if(k==='ppv'){
  if(B.ppv&&q.task==='ppv'){B.ppv=0;q.task='idle';if(!quiet)radio(inc,q.cs,'正壓排煙停止，送風機關閉。');return true}
  q.task='ppv';q.tf=-1;q.tc=0;q.ws=side&&B.ents.some(e=>e.side===side)?side:(B.ents.find(e=>e.side===q.side)||B.ents[0]).side}
 else if(k==='roof'){q.task='roof';q.roofOp=B.roof&&!rOpen?'close':'open';q.tf=q.ty==='ladder'?-1:B.F-1;q.tc=0;q.lf=B.F-1;q.lc=0}
 else if(k==='roofres'){q.task='roofres';q.tf=q.ty==='ladder'?-1:B.F-1;q.tc=0;q.lf=B.F;q.lc=0}
 else if(k==='vvent'){q.task='vvent';q.tf=-1;q.tc=0;q.lf=B.F;q.lc=0;q.vc=c}
 else if(q.ty==='ladder'){q.task=k;q.tf=-1;q.tc=0;q.lf=f;q.lc=c}
 if(q.ty==='ladder'&&(k==='ladder'||k==='master'||k==='vent'||k==='roof'||k==='roofres'||k==='vvent')){
  const sd=tacLadSide(B,q,k==='roof'||k==='roofres'||k==='vvent'||f===B.F?null:B.L.N[c].wins);q.lside=sd;
  if(sd!==q.tside)tacTruck(inc,B,q,sd,1)}
 else if(k!=='stand'&&k!=='ppv'&&k!=='exit'&&k!=='rit'&&k!=='roof'){q.task=k;q.tf=f;q.tc=c}
 if(TAC_WET[k])q.lt=S.t;
 if(!quiet)radio(inc,q.cs,'收到，'+TAC_TASK[q.task]+(f>=0&&k!=='rit'&&k!=='exit'&&k!=='ppv'?'，'+(k==='move'?'前往 ':'目標 ')+(k==='roof'||k==='roofres'?'屋頂':tacNm(B,f,c)):'')+'。');
 return true}
function tacDown(inc,B,q,why){
 if(q.down)return;
 if(q.carry&&q.f>=0){const x=tacCel(B,q.f,q.c);x.vh=x.vic>0?Math.min(x.vh||1,q.cvh||.7):(q.cvh||.7);x.vic+=q.carry;if(q.cbed)x.bedv=(x.bedv||0)+1;q.cbed=0}
 if(q.carryGas&&q.f>=0){B.gasF=q.f;B.gas=q.c;B.gasOut=0;q.carryGas=0}
 q.down=1;q.carry=0;q.escort=0;q.buddyMask=0;q.escWait=0;q._escSay=0;q._bmSay=0;q._escHotW=0;if(typeof tacDPClear==='function')tacDPClear(q);q.dpDone=null;q.cSwpK=null;q.cSwpI=null;q.cSwpDone=null;B.mayday++;B.mdN=(B.mdN||0)+1;q.inj=1;
 tacEvt(inc,B,'mayday','MAYDAY：'+q.cs+' '+why+'（'+tacNm(B,q.f,q.c)+'）',1);
 radio(inc,q.cs,'MAYDAY！MAYDAY！MAYDAY！'+why+'，位置 '+tacNm(B,q.f,q.c)+'，'+q.n+' 名隊員。');
 const r=B.sq.find(x=>x.task==='rit'&&!x.down);
 if(r){r.task='ritgo';r.resc=q.u;r.tf=q.f;r.tc=q.c;radio(inc,r.cs,'RIT 收到，立即入室救援 '+q.cs+'。')}
 else{B.noRit++;radio(inc,'受理','現場未編成 RIT！請立即指派小組救援 '+q.cs+'。')}}
// 已發現但還沒有人去搬的受困者（換瓶回來的小組優先去接手）
function tacKnownVic(B,q){if(q.ty==='robot'||q.ty==='ladder'||q.sk==='vol')return null;
 return B.cells.find(x=>tacPinFree(x)>0&&x.srch>=1&&x.h<.6&&!B.sq.some(y=>y!==q&&(y.task==='search'||y.task==='search2')&&y.tf===x.f&&y.tc===x.c))||null}
// 換瓶休息後回原任務；有已發現的受困者待搬運就先去接手
function tacResume(inc,B,q,p,where){const kv=tacKnownVic(B,q);
 if(kv){q.task='search';q.tf=kv.f;q.tc=kv.c;radio(inc,q.cs,where+'換瓶完成，前往'+tacNm(B,kv.f,kv.c)+'接手搬運受困者。');return}
 q.task=p.task;q.tf=p.tf;q.tc=p.tc;radio(inc,q.cs,where+'換瓶完成，返回'+tacFlr(B,p.tf)+'續行'+TAC_TASK[p.task]+'。')}
