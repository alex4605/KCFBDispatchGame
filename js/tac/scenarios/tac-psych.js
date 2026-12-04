// 戰術指揮：精神急症場景引擎（情緒溫度／認知功能／暴力傾向、三類家屬、自主警力、CIT 警消衛合作與 RTF 暴力昇階轉場）
'use strict';

const TAC_PSYCH_FAM_META={
 hostile:{nm:'敵意家屬',badge:'敵意爭吵',col:'#ef4444',
  lines:['你每次都這樣鬧，丟不丟臉！','警察直接把他抓走啦，我受夠了！','講也講不聽，每天都在發脾氣！','鄰居都在看了，你還要鬧多久！','我上輩子欠你的是不是！','不要再演了，快點跟他走！','家裡被你搞得烏煙瘴氣！']},
 agitate:{nm:'激化家屬',badge:'說教幫倒忙',col:'#f59e0b',
  lines:['你不要想那麼多啦，放寬心就好了！','你就是太鑽牛角尖，出去走走曬太陽不就沒事了？','大驚小怪，哪有你講得那麼嚴重！','比你慘的人一大堆，你已經很幸福了知不知道？','你就是抗壓性太差，以前我們還不是這樣撐過來的！','你就是閒著沒事才會整天胡思亂想啦！','叫救護車幹嘛？睡一覺就好了，不要小題大作！','大家都是為你好，你怎麼都聽不進去？','看開一點啦，哪有人像你這樣一直走不出來的？']},
 soothe:{nm:'安撫家屬',badge:'安撫陪伴',col:'#34d399',
  lines:['沒事的，我在你旁邊，慢慢深呼吸…','救護人員是來幫忙的，別害怕。','手給我，我陪你一起去醫院看醫生。','先坐下來喝口水，大家都在聽你說。','你不是一個人，我們都在。','不急，你想講的時候再慢慢講。','放心，去醫院我也會一直陪著你。'],
  walkLines:['慢慢走沒關係，我一直都在你旁邊。','我陪你一起上救護車，別害怕。','手牽著，我們一起去看醫生。']}
};

const TAC_PSYCH_POL_META={
 watch:{nm:'警戒員警',badge:'外圍警戒',col:'#60a5fa',
  lines:['我們在一旁警戒，現場先交由救護人員主導溝通。','保持警戒視線，不主動刺激患者。','門口已管制，閒雜人等先退開。','（無線電）現場安全，救護正在溝通中。','保持安全距離戒護，有需要隨時支援。'],
  outLines:['門口已實施人員管制，救護與公衛可安心作業。','外圍警戒正常，路過民眾請勿圍觀。','（無線電）門外戒護中，室內由救護組主導溝通。','已於出入口外戒備，若有突發衝突立即進場處置。']},
 escalate:{nm:'昇階員警',badge:'⚠ 昇階刺激',col:'#f97316',
  lines:['喂！冷靜一點，手給我放下來！','再大吼大叫我就要上銬強制帶走了！','站好別動！不要讓我重複第二次！','你是不是又沒吃藥？','鬧夠了沒？跟我們走！','再不配合我就直接壓制了喔！']},
 deesc:{nm:'CIT 員警',badge:'CIT 協助降階',col:'#38bdf8',
  lines:['放輕鬆，我們退後兩步，不逼你。','你有什麼委屈慢慢跟救護人員說，我們保護你安全。','我們不會上銬，只是想確定大家都平安。','我們都把裝備收好，慢慢談，不急。','你安全最重要，我就在旁邊陪你。'],
  walkLines:['我陪你一起走出去，外面很安全，放心。','慢慢走，我幫你擋開旁邊圍觀的人。','我們一起上救護車，有我在別擔心。']},
 hold:{nm:'牽制員警',badge:'牽制家屬',col:'#a78bfa',
  lines:['先生，我們到旁邊談，讓救護人員處理。','請你先站在這裡，不要再靠過去了。','我知道你是為他好，但現在一直說教只會讓他更激動，先跟我到旁邊吧。','麻煩先跟我在門外等，有消息馬上告訴你。','一直唸只會幫倒忙刺激他，先跟我到旁邊冷靜一下。']}
};

const TAC_PSYCH_NURSE_LINES={
 wait:['衛生局公衛師在場：已調閱就醫與用藥紀錄，隨時可進場會同評估。','建議先隔離爭吵家屬，讓救護人員一對一穩步降階！','救護人員啟動「身體評估」時，我會進來一起判定是否帶走就醫。','已聯繫責任醫院急診精神科待命，確認送醫需求後即可轉銜。'],
 assess:['我進來會同救護組確認病史、認知功能與強制就醫要件！','核對過往用藥與自殺防治關懷紀錄中…','依精神衛生法與現場生命徵象，共同評估是否需要帶走就醫。','放輕鬆，我是衛生局護理師，跟救護人員一起幫你看看身體狀況。'],
 done:['會同評估完成，已同步通報責任醫院急診準備收治。','已協調家屬與醫療端窗口，準備協助後續就醫轉銜。','送醫文件與公衛關懷紀錄已建檔完成。']
};

const TAC_PSYCH_ORG=[
 {id:'hypoglycemia',nm:'低血糖譫妄',alsTxt:'指尖血糖 42 mg/dL（重度低血糖誘發躁動與意識混亂），已給氧並準備建立靜脈／補充葡萄糖！',blsTxt:'疑似低血糖誘發躁動與意識混亂，需緊急送醫處置！'},
 {id:'hypoxia',nm:'缺氧性躁動',alsTxt:'血氧 SpO₂ 85%、呼吸急促（低血氧誘發譫妄），已給予高濃度氧氣面罩！',blsTxt:'血氧偏低疑似缺氧性躁動，已給氧並需儘速送醫！'},
 {id:'trauma',nm:'疑似頭部外傷意識混亂',alsTxt:'額側擦挫傷且瞳孔反應稍遲緩（排除顱內出血前不可當作單純精神疾病），需緊急送醫！',blsTxt:'發現頭部外傷痕跡合併認知混亂，需緊急送醫鑑別！'},
 {id:'delirium',nm:'物質／酒癮急性譫妄',alsTxt:'心跳 128/分、冒汗震顫、定向感喪失（急性譫妄／戒斷），需保護性約束送醫！',blsTxt:'心跳偏快、定向感混亂，疑似急性譫妄需送醫處置！'}
];

function tacPsychCellPt(B,f,c,outSlot){
 if(f<0){
  const sd=B.arr||'s';
  const ent=B.ents&&B.ents.find(e=>e.side===sd);
  const ex=ent&&ent.pt?ent.pt[0]:(sd==='n'||sd==='s'?B.L.GW/2:sd==='w'?0:B.L.GW);
  const ey=ent&&ent.pt?ent.pt[1]:(sd==='w'||sd==='e'?B.L.GH/2:sd==='n'?0:B.L.GH);
  const nx=sd==='w'?-1:sd==='e'?1:0,ny=sd==='n'?-1:sd==='s'?1:0;
  const tx=sd==='n'||sd==='s'?1:0,ty=sd==='w'||sd==='e'?1:0;
  const lat=outSlot||0,outD=.26;
  return[ex+nx*outD+tx*lat,ey+ny*outD+ty*lat]}
 const n=B.L.N[c];if(!n)return[B.L.GW/2,B.L.GH/2];
 return[n.gx+n.gw/2,n.gy+n.gh/2]}

function tacPsychCompanions(B,P){
 if(!P||!P.pat)return{fams:[],pol:[]};
 return{
  fams:P.fams.filter(f=>f.type==='soothe'&&!f.boarded&&f.f===P.pat.f&&f.c===P.pat.c),
  pol:P.pol.filter(p=>p.behavior==='deesc'&&p.holdFam==null&&!p.boarded&&p.f===P.pat.f&&p.c===P.pat.c)}}

function tacPsychStartNurseAssess(inc,B,P){
 if(!P||!P.health||P.health.coDone||P.phase==='rtf')return;
 const h=P.health;
 h.f=P.pat.f;h.c=P.pat.c;h.coAssess=1;h.sayCd=4.5;
 const scNurse=(TAC_PSYCH_SCN[P.scn]||{}).nurse;
 h.speech=scNurse&&!h._coAnn?'我進來會同評估！'+scNurse:'我進來會同救護組一起評估是否需送醫！';
 h.speechT=4.2;
 if(!h._coAnn){
  h._coAnn=1;
  radio(inc,h.nm,'收到，我進來'+tacNm(B,P.pat.f,P.pat.c)+'會同救護人員共同進行身體與精神評估，確認是否需要帶走送醫。');
  tacEvt(inc,B,'milestone','衛生局公衛護理師進場會同評估')}}

function tacPsychSameOrAdj(B,a,b){
 if(!a||!b||a.f<0||b.f<0||a.f!==b.f)return 0;
 if(a.c===b.c)return 2; // 同室影響最強
 const n=B.L.N[a.c];
 return n&&n.nb&&n.nb.includes(b.c)?1:0}

function tacPsychGuideTarget(B,tgt){
 const P=B.psych;if(!P||!tgt)return null;
 if(tgt.kind==='pat')return P.pat;
 if(tgt.kind==='fam')return P.fams.find(x=>String(x.id)===String(tgt.id))||null;
 if(tgt.kind==='pol')return P.pol.find(x=>String(x.id)===String(tgt.id))||null;
 return null}

function tacPsychPickGuide(B,code){
 const P=B.psych;if(!P)return;
 const [kind,id]=String(code).split(':');
 if(kind==='callpol'){
  const inc=S.inc.find(i=>i.id===TAC.id);
  if(inc&&inc.pol===0&&typeof callPol==='function'){callPol(inc);msg='已轉報 110，警方與衛生局公衛護理師將同步趕赴現場'}
  return}
 if(kind==='hold'){tacPsychPickHold(B,id);return}
 let label='';
 if(kind==='pat'){label='精神急症患者'}
 else if(kind==='fam'){
  const f=P.fams.find(x=>String(x.id)===String(id));if(!f)return;
  label=f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）'}
 else if(kind==='pol'){
  const p=P.pol.find(x=>String(x.id)===String(id));if(!p)return;
  label=p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].nm+'）'}
 else return;
 // 若尚未選取救護小組，自動選取第一組待命或現場救護組
 const curQ=B.sq.find(q=>q.u===TAC.sq);
 if(!curQ||curQ.ty!=='ems'){
  const eq=B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task==='idle')||B.sq.find(q=>q.ty==='ems'&&!q.down);
  if(eq){TAC.sq=eq.u;TAC.ms=[eq.u]}}
 TAC.ord='guide';
 TAC.guideTgt={kind,id,label};
 msg='已選定引導對象【'+label+'】，請點選目標房間或屋外安全區'}

// 側欄「派員警牽制」：自動挑一組沒在牽制的員警（優先昇階員警），由救護組協調前往該名家屬身旁
function tacPsychPickHold(B,famId){
 const P=B.psych,inc=S.inc.find(i=>i.id===TAC.id);if(!P||!inc)return;
 const f=P.fams.find(x=>String(x.id)===String(famId));if(!f)return;
 if(f.heldBy!=null){msg=f.nm+' 已有員警牽制中';return}
 const p=P.pol.find(x=>x.holdFam==null&&x.behavior==='escalate')||P.pol.find(x=>x.holdFam==null&&x.behavior==='watch')||P.pol.find(x=>x.holdFam==null);
 if(!p){msg='現場員警都已在牽制其他家屬，請等待警方增援';return}
 const curQ=B.sq.find(q=>q.u===TAC.sq);
 const eq=(curQ&&curQ.ty==='ems'&&!curQ.down?curQ:null)||B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task==='idle')||B.sq.find(q=>q.ty==='ems'&&!q.down);
 if(!eq){msg='需要一組救護組協調員警';return}
 eq._aiGuideTgt={kind:'pol',id:p.id,label:p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].nm+'）',holdFam:f.id};
 if(tacOrder(inc,eq,'guide',f.f,f.f<0?0:f.c))msg='已請 '+p.cs+' 前往牽制'+f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）';
 TAC.ord=null;TAC.guideTgt=null}

function tacPsychInit(inc,B,T){
 const R=rng,N=B.L.N;
 const rooms=N.filter(n=>n.ty==='room'&&!n.court);
 const halls=N.filter(n=>n.ty==='hall'||n.ty==='stair');
 B.lk.clear();B.cd.clear();
 const isTrain7=inc.train===7;
 // 依報案內容挑選病況情境（第七關固定為思覺失調急性發作）
 const scn=isTrain7?'psychosis':tacPsychPickScn(String((inc.pm&&inc.pm.sc&&inc.pm.sc.join?inc.pm.sc.join(''):inc.pm&&inc.pm.sc)||''),R);
 // 本人來電的自殺危機：人在頂樓（最高樓層）靠窗／欄杆的空間
 const topCall=scn==='selfcall'&&B.F-(B.bf||0)>1;
 const pf=topCall?B.F-1:(B.bf||0);
 const winRooms=rooms.filter(n=>n.wins&&n.wins.length);
 const patNode=(topCall&&winRooms.length?winRooms[Math.floor(R()*winRooms.length)]:null)||rooms[Math.min(rooms.length-1,Math.max(0,rooms.length>2?1:0))]||N[0];
 const patC=patNode.c;
 const pt0=tacPsychCellPt(B,pf,patC);

 // 決定個案臨床輪廓（自願配合型 / 認知低強制型 / 器質性譫妄型）
 let emo,cog,viol,organic=null,legalMet=false,selfHarm=false,harmOthers=false;
 if(isTrain7){
  emo=72;cog=64;viol=48;organic=null;legalMet=false;selfHarm=false;harmOthers=false;
 }else{
  const sp=TAC_PSYCH_SCN[scn].prof,rt=sp.vol+sp.legal+sp.org,roll=R()*rt;
  if(roll<sp.vol){
   // 自願配合型（降階後認知足夠，可引導自願上車）
   emo=Math.round(62+R()*16);cog=Math.round(56+R()*22);viol=Math.round(36+R()*22);
   legalMet=false;
  }else if(roll<sp.vol+sp.legal){
   // 重度認知受損＋強制就醫要件型
   emo=Math.round(68+R()*14);cog=Math.round(22+R()*18);viol=Math.round(48+R()*22);
   legalMet=true;selfHarm=R()<.55;harmOthers=!selfHarm||R()<.45;
  }else{
   // 器質性急症鑑別型（低血糖／缺氧／外傷／譫妄）
   emo=Math.round(64+R()*16);cog=Math.round(26+R()*16);viol=Math.round(42+R()*20);
   const so=TAC_PSYCH_SCN[scn].orgId;
   organic=(so&&TAC_PSYCH_ORG.find(o=>o.id===so))||TAC_PSYCH_ORG[Math.floor(R()*TAC_PSYCH_ORG.length)];
   legalMet=true;harmOthers=R()<.5;selfHarm=!harmOthers;
  }
  const sm=TAC_PSYCH_SCN[scn];
  emo=Math.max(30,Math.min(92,emo+(sm.emo||0)));cog=Math.max(12,Math.min(85,cog+(sm.cog||0)));viol=Math.max(15,Math.min(78,viol+(sm.viol||0)));
  if(sm.selfHarm&&legalMet){selfHarm=true}
 }

 const pat={
  f:pf,c:patC,vgx:pt0[0],vgy:pt0[1],ang:Math.PI/2,
  state:'agitated',speech:'',speechT:0,sayCd:2.5,
  paceT:2,paceOx:0,paceOy:0,seed:11+Math.floor(R()*80),look:TAC_PSYCH_SCN[scn].look||{}
 };

 // 1～3 名家屬（敵意型／說教激化型／安撫型）
 const fams=[];
 const adjCells=patNode.nb&&patNode.nb.length?patNode.nb:[patC];
 const nearC=adjCells[0]!==undefined?adjCells[0]:patC;
 const famNames=['兄長','母親','伴侶','父親','妹妹'];
 const addFam=(idx,type,fc,ox,oy)=>{
  // 與患者拉開距離，避免人物與標籤重疊（小房間時縮小）
  const fn=B.L.N[fc],sp=fn?Math.max(1,Math.min(1.8,Math.min(fn.gw,fn.gh)*.75)):1;ox*=sp;oy*=sp;
  const fp=tacPsychCellPt(B,pf,fc);
  fams.push({
   id:idx,nm:famNames[idx%famNames.length],type,
   f:pf,c:fc,vgx:fp[0]+ox,vgy:fp[1]+oy,ang:Math.atan2(pt0[1]-(fp[1]+oy),pt0[0]-(fp[0]+ox)),
   ox,oy,isolated:0,heldBy:null,accompanying:0,boarded:0,driftT:0,driftAt:22+R()*16,speech:'',speechT:0,sayCd:2+idx*2.2,seed:40+idx*19
  })};

 if(isTrain7){
  // 第七關 CIT 警消衛聯合訓練：完整呈現三類家屬
  addFam(0,'hostile',patC,-.28,-.22);
  addFam(1,'agitate',patC,.28,-.18);
  addFam(2,'soothe',patC,-.22,.24);
 }else{
  const fmax=TAC_PSYCH_SCN[scn].famMax;
  const famCnt=fmax!==undefined?Math.floor(R()*(fmax+1)):1+Math.floor(R()*3); // 一般 1～3 人；本人來電多半獨自一人
  const pool=fmax!==undefined?['soothe']:['hostile','agitate','soothe'];
  for(let i=0;i<famCnt;i++){
   const ty=i===0?pool[Math.floor(R()*pool.length)]:pool[(i+Math.floor(R()*2))%pool.length];
   const fc=ty==='soothe'?patC:(R()<.72?patC:nearC);
   const a=i*2.1+.6;
   addFam(i,ty,fc,Math.cos(a)*.27,Math.sin(a)*.23)}
 }

 // 自主警力（多數門外／外圍警戒不介入，少數昇階或協助降階）
 const polPlan=[];
 const polHomeC=halls.length?halls[0].c:nearC;
 const addPol=(idx,behavior,ff,fc,ox,oy,outSlot)=>{
  const pp=tacPsychCellPt(B,ff,fc,outSlot);
  polPlan.push({
   id:idx,cs:'巡邏警網 '+(idx+1),n:2,behavior,origBehavior:behavior,
   f:ff,c:ff<0?0:fc,vgx:pp[0]+ox,vgy:pp[1]+oy,ang:0,ox,oy,outSlot:outSlot||0,
   guided:0,holdFam:null,accompanying:0,boarded:0,speech:'',speechT:0,sayCd:behavior==='watch'?5:2.5
  })};

 if(isTrain7){
  addPol(0,'watch',-1,0,0,0,-.36);
  addPol(1,'escalate',pf,patC,.26,.22,0);
 }else{
  const polCnt=R()<.62?2:1;
  let outPolN=0;
  for(let i=0;i<polCnt;i++){
   const pr=R();
   // 多數（62%）為警戒不介入（且多數於門外警戒），少數（20%）昇階，少數（18%）CIT 協助降階
   const beh=pr<.62?'watch':pr<.82?'escalate':'deesc';
   const putOut=beh==='watch'&&(outPolN===0||R()<.55);
   if(putOut){
    const slot=outPolN===0?-.36:.36;outPolN++;
    addPol(i,beh,-1,0,0,0,slot)}
   else{
    const fc=beh==='escalate'?patC:beh==='deesc'&&R()<.35?patC:polHomeC;
    addPol(i,beh,pf,fc,(i-.5)*.26,.2,0)}}
 }

 // 衛生局公衛護理師／關懷訪視員（與警方同步抵達；CIT 警消衛聯合訓練必駐場，一般案件中高機率會同到場）
 let healthPlan=null;
 if(isTrain7||R()<.58){
  const waitNode=halls.find(x=>x.c!==patC)||rooms.find(x=>x.c!==patC)||null;
  const hf=waitNode?pf:-1,hc=waitNode?waitNode.c:0,hSlot=.54;
  const hp=tacPsychCellPt(B,hf,hc,hf<0?hSlot:0);
  healthPlan={
   nm:'衛生局公衛護理師',f:hf,c:hc,homeF:hf,homeC:hc,outSlot:hSlot,
   vgx:hp[0]+(hf<0?0:.22),vgy:hp[1]+(hf<0?0:-.18),ox:hf<0?0:.22,oy:hf<0?0:-.18,ang:0,
   coAssess:0,coDone:0,_coAnn:0,speech:'',speechT:0,sayCd:3.6
  }}

 // 門外市道已停放之警用車輛（巡邏車／巡邏機車皆有機會出現）與衛生局一般民用公務車（隨警衛同步到場）
 const vehsPlan=[];
 if(isTrain7){
  vehsPlan.push({kind:'patrol',id:1},{kind:'moto',id:2});
 }else if(polPlan.length>=2){
  const vr=R();
  if(vr<.55)vehsPlan.push({kind:'patrol',id:1},{kind:'moto',id:2});
  else if(vr<.8)vehsPlan.push({kind:'patrol',id:1},{kind:'patrol',id:2});
  else vehsPlan.push({kind:'moto',id:1},{kind:'moto',id:2});
 }else{
  vehsPlan.push({kind:R()<.55?'patrol':'moto',id:1});
 }
 if(healthPlan){
  const civCols=['#e2e8f0','#cbd5e1','#94a3b8','#f8fafc'];
  vehsPlan.push({kind:'health',id:9,col:civCols[Math.floor(R()*civCols.length)]});
 }

 // 第七關訓練預設警消衛已同步就位；一般案件允許在警方尚未到場前即進入戰術模式，待 110 到場時警方與衛生局同步抵達
 if(isTrain7&&inc.pol<2)inc.pol=2;
 const polHere=isTrain7||inc.pol>=2;
 const pol=polHere?polPlan:[];
 const health=polHere?healthPlan:null;
 const vehs=polHere?vehsPlan:[];

 B.psych={
  emo,cog,viol,emo0:emo,cog0:cog,viol0:viol,
  scn,organic,legalMet,selfHarm,harmOthers,
  wpn:isTrain7?'fists':(()=>{const w=TAC_PSYCH_SCN[scn].wpn||['fists'];return w[Math.floor(R()*w.length)]})(),
  imp:0,impWarn:0,
  assessed:0,deescN:0,guidedAny:0,sootheMoved:0,
  escalated:0,cuffed:0,handedOver:0,
  restrained:0,transported:0,resolution:'',accompanied:[],
  phase:'active', // active | rtf | handover | done
  pat,fams,pol,health,vehs,
  polArrived:polHere?1:0,polPlan,healthPlan,vehsPlan,
  isTrain7:isTrain7?1:0,
  lastWarnT:-99,outbreakGrace:isTrain7?6:3
 };

 B.of=pf;B.oc=patC;B.vtot=1;B.resc=0;

 const famSummary=fams.length?fams.map(f=>f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）').join('、'):'無家屬在場';
 const polSummary=pol.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+(p.f<0?'・門外':'')+'）').join('、');
 B.sc.brief=(isTrain7
  ?'【CIT 警消衛聯合演訓】室內有一名急性情緒失控患者（'+tacNm(B,pf,patC)+'），家屬包含'+famSummary+'，警方'+polSummary+'與衛生局公衛護理師已會同到場！請善用「引導移動」隔離敵意／激化家屬與昇階員警（安撫家屬留身旁可隨同移動並陪同就醫），執行「言語降階」穩定情緒，啟動「身體評估」由衛生局公衛師入室會同判定是否送醫！'
  :polHere
   ?'精神急症現場（'+TAC_PSYCH_SCN[scn].nm+'・'+tacNm(B,pf,patC)+'）：情緒溫度 '+emo+'、認知功能 '+cog+'、暴力傾向 '+viol+'。現場家屬：'+famSummary+'；自主警力：'+polSummary+(health?'；衛生局公衛護理師已到場待命會同評估':'')+'。請以救護人員主導言語降階、引導隔離干擾源（激化家屬可派員警牽制；友善家屬／CIT 員警留身旁會隨行陪同就醫）與身體評估！'
   :'精神急症現場（'+TAC_PSYCH_SCN[scn].nm+'・'+tacNm(B,pf,patC)+'）：情緒溫度 '+emo+'、認知功能 '+cog+'、暴力傾向 '+viol+'。現場家屬：'+famSummary+'。⚠ 警方與衛生局尚未到場！救護人員可先行接觸降階，但缺乏警力保護若遭患者暴力攻擊受傷機率將大幅提高；待 110 警方到場時，衛生局公衛護理師將同步抵達。');
 return true}

// 警方與衛生局同步抵達現場（進入戰術時若警方未到，待 inc.pol===2 時呼叫）
function tacPsychArrivePolHealth(inc,B){
 const P=B.psych;if(!P||P.polArrived)return;
 P.polArrived=1;
 P.pol=P.polPlan||[];
 P.health=P.healthPlan||null;
 P.vehs=P.vehsPlan||[];
 const ent0=(B.ents&&B.ents.find(e=>e.side===B.arr))||(B.ents&&B.ents[0]);
 const entF=B.bf||0,entC=ent0&&ent0.c!==undefined?ent0.c:P.pat.c;
 if(P.phase==='rtf'&&B.rtf&&!B.rtf.cleared){
  if(P.health){P.health.coAssess=0;P.health.f=-1;P.health.c=0;P.health.speech='衝突昇階中，公衛人員先於門外安全區待命！';P.health.speechT=4}
  let seq=B.rtf.polSeq||0;
  for(const op of P.pol){
   seq++;
   const sf=entF,sc2=entC,pp=tacPsychCellPt(B,sf,sc2);
   B.rtf.pol.push({
    id:seq,cs:op.cs,tier:'patrol',n:op.n||2,
    f:sf,c:sc2,vf:sf,vgx:pp[0],vgy:pp[1],
    ang:0,state:'advance',mt:.35,fireT:.6,tgtF:P.pat.f,tgtC:P.pat.c,tgtK:null,rtfQ:null,carry:0,cvh:.75,aidT:0,brT:0,srT:0,swT:0,blindT:0,supT:0
   })}
  B.rtf.polSeq=seq;B.rtf.wave=B.rtf.pol.length;B.rtf.waitPol=0;B.rtf.nextPolT=10;
  if(B.rtf.pol.length<2&&typeof tacRtfSpawnPol==='function')tacRtfSpawnPol(inc,B,'patrol',true);
  radio(inc,'警方指揮','警方巡邏警網'+(P.health?'與衛生局公衛護理師':'')+'已同步趕抵現場！員警立即衝入壓制失控患者上銬，公衛人員於門外安全區待命！');
  tacEvt(inc,B,'milestone','警力趕抵接手 RTF 壓制'+(P.health?'（衛生局同步到場）':''))}
 else{
  const polSummary=P.pol.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+(p.f<0?'・門外':'')+'）').join('、');
  radio(inc,'警方指揮','警方'+polSummary+(P.health?'與衛生局公衛護理師':'')+'已同步抵達現場！'+(P.health?'（啟動身體評估時公衛護理師將入室會同評估）':''));
  tacEvt(inc,B,'milestone','警方'+(P.health?'與衛生局公衛護理師':'')+'同步抵達現場')}}

function tacPsychEscalateRTF(inc,B,reason){
 const P=B.psych;if(!P||P.escalated)return;
 P.escalated=1;P.phase='rtf';P.pat.state='violent';
 P.emo=Math.min(100,Math.max(P.emo,92));
 P.viol=100;
 const pf=P.pat.f,pc=P.pat.c,pt=tacPsychCellPt(B,pf,pc);
 const N=B.L.N;
 const reachRooms=B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court));

 // 動態建立 RTF 現場模式（警方全面接手壓制上銬）
 const threat={
  id:1,nm:'失控患者（暴力攻擊）',f:pf,c:pc,vf:pf,vgx:P.pat.vgx||pt[0],vgy:P.pat.vgy||pt[1],
  ang:P.pat.ang||0,hp:.52,state:'active',seen:1,seenBy:'contact',lkpF:pf,lkpC:pc,
  mvT:14,atkT:12,fireT:1.2,mobile:0,knife:tacPsychWpn(P).blade?1:0,psych:1,wpn:tacPsychWpn(P).nm,pwk:P.wpn
 };
 const rtfPol=[];
 let seq=0;
 const ent0=(B.ents&&B.ents.find(e=>e.side===B.arr))||(B.ents&&B.ents[0]);
 const entF=B.bf||0,entC=ent0&&ent0.c!==undefined?ent0.c:pc;
 for(const op of P.pol){
  seq++;
  const sf=op.f>=0?op.f:entF,sc2=op.f>=0?op.c:entC;
  const pp=tacPsychCellPt(B,sf,sc2);
  rtfPol.push({
   id:seq,cs:op.cs,tier:'patrol',n:op.n||2,
   f:sf,c:sc2,vf:sf,
   vgx:op.f>=0&&op.vgx!==undefined?op.vgx:pp[0],vgy:op.f>=0&&op.vgy!==undefined?op.vgy:pp[1],
   ang:0,state:'advance',mt:.4,fireT:.6,tgtF:pf,tgtC:pc,tgtK:null,rtfQ:null,carry:0,cvh:.75,aidT:0,brT:0,srT:0,swT:0,blindT:0,supT:0
  })}
 if(P.health){P.health.coAssess=0;P.health.f=-1;P.health.c=0;P.health.speech='衝突昇階，公衛人員退往門外安全區！';P.health.speechT=3.5}
 const noPol=!P.polArrived||!P.pol.length||inc.pol<2;
 if(noPol&&inc.pol===0&&typeof callPol==='function'){
  callPol(inc);
  if(inc.pol===1)inc.polT=Math.min(inc.polT||25,20)}
 B.rtf={
  mode:'psych',threats:[threat],pol:rtfPol,maxPol:3,polSeq:seq,nextPolT:10,wave:rtfPol.length,
  waitPol:noPol?1:0,
  zones:{},cleared:0,t0:S.t,swept:new Set(),locks:new Set(),smokes:[],sprays:[],flashes:[],marks:[],
  dust:new Map(),srchd:new Map(),phase:'assault',intel:100,alarmT:0,
  sweepTot:reachRooms.length||1,sweepDone:0,shots:[],polRepCnt:0,lastComT:0,
  civs:[],civEscaped:0,civWounded:0,polWounded:0,ffWounded:0,maxPolInj:1
 };
 if(!noPol&&rtfPol.length<2&&typeof tacRtfSpawnPol==='function')tacRtfSpawnPol(inc,B,'patrol',true);
 if(typeof tacRtfZones==='function')tacRtfZones(B,true);

 // 室內的救護人員若與患者同室（或無警力保護時處於相鄰空間），立即進行突發攻擊判定（無警力保護時受傷機率與傷害大幅提高）
 const emsG=typeof hqGearStats==='function'?hqGearStats().ems:null;
 for(const q of B.sq){
  if(q.down||q.f<0)continue;
  const rel=tacPsychSameOrAdj(B,q,P.pat);
  if(rel===2||(noPol&&rel===1)){
   const w=tacPsychWpn(P),vest=!!(emsG&&emsG.stabVest);
   const baseHit=rel===2?(noPol?.88:.55):.42;
   const vestHitM=vest?(noPol?Math.min(1,emsG.stabHitMult*1.18):emsG.stabHitMult):1;
   const hitP=Math.min(.95,baseHit*w.hit*vestHitM);
   if(rng()<hitP){
    const baseDmg=rel===2?(noPol?.30+rng()*.18:.20+rng()*.14):(.18+rng()*.12);
    const dmg=baseDmg*w.dmg*(vest?w.vest:1)*(emsG?emsG.stabDmgMult:1);
    q.hp=Math.max(P.isTrain7?.45:.12,q.hp-dmg);q.inj=1;
    const noPolTag=noPol?'（現場無警力保護！）':'';
    radio(inc,q.cs,vest
     ?'患者突然以'+w.nm+'攻擊'+noPolTag+'！防刺背心'+(w.blade?'擋下刀刃':'吸收部分衝擊')+'，隊員'+(q.hp<.45?'仍受傷':'僅輕微擦傷')+'，立即撤出'+(noPol?'等待警方到場！':'交由警方制伏！')
     :'患者突然以'+w.nm+'攻擊'+noPolTag+'！未配發防刺背心，隊員遭'+(w.blade?'割傷':'擊傷')+'負傷，緊急撤出'+(noPol?'等待警方馳援！':'交由警方接手！'));
    tacEvt(inc,B,'danger',q.cs+' 遭失控患者以'+w.nm+'攻擊負傷'+(noPol?'（無警力保護）':''));
    q.psyHitT=S.t+8;
    if(q.hp<.3&&typeof tacDown==='function'){tacDown(inc,B,q,'遭失控患者以'+w.nm+'攻擊重傷');continue}}
   else{
    radio(inc,q.cs,emsG&&emsG.stabVest
     ?'患者突發暴力行為！防刺背心有效防護，本組平安撤離熱區'+(noPol?'，等待 110 警方到場壓制！':'交由警方壓制上銬！')
     :'患者突發暴力行為！本組緊急拉開距離退往安全區'+(noPol?'，急待 110 警方到場接手！':'，由警方接手壓制！'))}}
  q.task='exit';q.tf=-1;q.tc=0;q.wk=0;q.psychTgt=null}

 if(noPol){
  radio(inc,'現場警告','【無警力保護・暴力爆發】'+(reason||'患者暴力傾向破表並出現攻擊行為')+'！警方與衛生局尚未到場，現場缺乏警力保護、救護人員受傷風險大增，請全員撤離至屋外安全區等待 110 警力趕抵接手壓制！');
  tacEvt(inc,B,'danger','無警力保護下暴力爆發！急待 110 警方到場壓制',1)}
 else{
  radio(inc,'警方指揮','【暴力昇階・切換 RTF 控場模式】'+(reason||'患者暴力傾向破表並出現攻擊行為')+'！警方立即全面接手現場壓制上銬，救護人員請暫退安全區待警方交接後再行強制約束！');
  tacEvt(inc,B,'danger','暴力爆發！警方接手切換 RTF 模式壓制上銬',1)}}

// 患者手上的器械（決定暴力昇階時救護／警員的受傷機率與嚴重度）
function tacPsychWpn(P){return TAC_PSYCH_WPN[P&&P.wpn]||TAC_PSYCH_WPN.fists}

// 糟糕結局一：衝動行動（本人來電／自傷危機在情緒失控、被圍逼或失去安撫者時失控）
// 人在高樓且房間有窗 → 跳樓墜落（轉為屋外紅色傷患）；否則就地自傷（轉為止血急救＋擔架後送）
function tacPsychImpulse(inc,B){
 const P=B.psych,pat=P.pat;if(!P||P.transported||P.phase!=='active')return;
 const nd=B.L.N[pat.c];
 const high=pat.f>(B.bf||0)&&nd&&nd.wins&&nd.wins.length;
 const loc=tacNm(B,pat.f,pat.c);
 P.imp=100;P.emo=Math.max(P.emo,95);
 if(high){
  P.transported=1;P.phase='done';P.resolution='jump';pat.state='fallen';pat.f=-1;pat.speech='';
  B.tx=1;
  tacPatient(inc,B,.14+rng()*.12,'現場');
  for(const q of B.sq)if(q.task==='deesc'||q.task==='assess'||q.task==='restrain'||q.task==='guide'){q.task='idle';q.tf=q.f;q.tc=q.c;q.wk=0;q.psychTgt=null}
  S.rep=Math.max(0,S.rep-4);
  radio(inc,'現場警告','【緊急】患者情緒崩潰，趁隙從'+loc+'窗邊翻越墜落！樓下已有民眾通報，傷勢危急，救護車立即接手後送（評鑑 -4）！');
  tacEvt(inc,B,'danger','患者衝動墜樓（'+loc+'）',1);return}
 P.phase='injured';pat.state='injured';P.injT=0;
 P.viol=Math.min(P.viol,10);P.emo=Math.min(P.emo,60);
 for(const q of B.sq)if(q.task==='deesc'||q.task==='restrain'||q.task==='guide'){q.task='idle';q.tf=q.f;q.tc=q.c;q.wk=0;q.psychTgt=null}
 S.rep=Math.max(0,S.rep-2);
 const w=tacPsychWpn(P);
 radio(inc,'現場警告','【緊急】患者在'+loc+'突然以'+(w.blade?w.nm:'身邊物品')+'自傷、大量出血！請救護組立即進行「身體評估」止血急救，再擔架後送（評鑑 -2）！');
 tacEvt(inc,B,'danger','患者衝動自傷（'+loc+'）',1)}

function tacPsychStep(inc,B,dt){
 const P=B.psych;if(!P||P.transported)return;
 // 警方到場時，巡邏警網與衛生局公衛護理師同步抵達現場（包含暴力爆發等待警力時）
 if(!P.polArrived&&inc.pol>=2)tacPsychArrivePolHealth(inc,B);
 const pat=P.pat;
 // 現場已無可用救護組（例如唯一的救護車人員負傷報停返隊）：自動向指揮中心請求增派救護車
 if(!B.sq.some(q=>q.ty==='ems'&&!q.down)){
  P.noEmsT=(P.noEmsT||0)+dt;
  if(P.noEmsT>15&&!(P.reqAmbT>S.t)&&!inc.train&&typeof tacReinf==='function'){
   P.reqAmbT=S.t+90;
   radio(inc,'警方指揮','現場已無救護人員，患者需送醫，請求指揮中心增派救護車！');
   tacReinf(inc,B,'amb')}}
 else P.noEmsT=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

 // 若正處於 RTF 暴力昇階階段，交由 tacRtfStep 運行警方制伏；這裡只同步視覺座標
 if(P.phase==='rtf'){
  if(B.rtf&&B.rtf.threats&&B.rtf.threats[0]){
   const t=B.rtf.threats[0];
   pat.f=t.f;pat.c=t.c;
   if(t.vgx!==undefined){pat.vgx=t.vgx;pat.vgy=t.vgy}}
  return}
 // 自傷後：出血等待止血，拖越久評鑑越差
 if(P.phase==='injured'&&!P.bleedCtl){
  P.injT=(P.injT||0)+dt;
  if(P.injT>90&&!P.injLate){P.injLate=1;S.rep=Math.max(0,S.rep-2);radio(inc,'現場警告','自傷患者出血超過 90 秒未止血，意識逐漸模糊（評鑑 -2）！請盡快派救護組止血急救！')}}
 if(P.phase==='injured'&&!pat.carried){pat.ang=pat.ang||0;return}

 // 患者已被約束並隨救護搬運／自願步出撤出中（身旁的友善家屬與 CIT 員警同步隨行陪同就醫）
 if(pat.state==='restrained'||pat.state==='walking'||pat.carried){
  const escQ=B.sq.find(q=>q.psychCarry||(q.task==='guide'&&q.psychTgt&&q.psychTgt.kind==='pat'));
  if(escQ&&escQ.f>=0){pat.carried=1;
   const qp=tacPsychCellPt(B,escQ.f,escQ.c);
   pat.f=escQ.f;pat.c=escQ.c;
   pat.vgx+=(qp[0]+.18-pat.vgx)*Math.min(1,dt*6);
   pat.vgy+=(qp[1]+.14-pat.vgy)*Math.min(1,dt*6);
   let fi=0;
   for(const f of P.fams){
    if(f.speechT>0)f.speechT=Math.max(0,f.speechT-dt);
    if(!f.accompanying||f.boarded)continue;
    f.f=pat.f;f.c=pat.c;
    const fx=pat.vgx-.22-fi*.12,fy=pat.vgy+.16;fi++;
    f.vgx+=(fx-f.vgx)*Math.min(1,dt*6);f.vgy+=(fy-f.vgy)*Math.min(1,dt*6);
    f.ang=Math.atan2(pat.vgy-f.vgy,pat.vgx-f.vgx);
    f.sayCd-=dt;
    if(f.sayCd<=0){f.sayCd=5.5+rng()*3;const wl=TAC_PSYCH_FAM_META.soothe.walkLines;f.speech=wl[Math.floor(rng()*wl.length)];f.speechT=3.2}}
   let pi=0;
   for(const p of P.pol){
    if(p.speechT>0)p.speechT=Math.max(0,p.speechT-dt);
    if(!p.accompanying||p.boarded)continue;
    p.f=pat.f;p.c=pat.c;
    const px=pat.vgx+.24+pi*.12,py=pat.vgy+.18;pi++;
    p.vgx+=(px-p.vgx)*Math.min(1,dt*6);p.vgy+=(py-p.vgy)*Math.min(1,dt*6);
    p.ang=Math.atan2(pat.vgy-p.vgy,pat.vgx-p.vgx);
    p.sayCd-=dt;
    if(p.sayCd<=0){p.sayCd=5.5+rng()*3;const wl=TAC_PSYCH_POL_META.deesc.walkLines;p.speech=wl[Math.floor(rng()*wl.length)];p.speechT=3.2}}}
  if(pat.speechT>0)pat.speechT=Math.max(0,pat.speechT-dt);
  if(P.health&&P.health.speechT>0)P.health.speechT=Math.max(0,P.health.speechT-dt);
  return}

 // 1) 計算環境對情緒溫度與暴力傾向的動態影響
 let dEmo=0,dViol=0;
 if(P.phase==='active'){
  const trM=P.isTrain7?.65:1;
  for(const f of P.fams){
   const rel=tacPsychSameOrAdj(B,f,pat);
   if(f.type==='hostile'&&rel>0){
    const w=(rel===2?1:.45)*trM*(f.heldBy!=null?.35:1);
    dEmo+=.92*w;dViol+=.82*w}
   else if(f.type==='agitate'&&rel>0){
    const w=(rel===2?1:.4)*trM*(f.heldBy!=null?.15:1);
    dEmo+=.68*w;dViol+=.5*w}
   else if(f.type==='soothe'&&rel===2){
    dEmo-=.58;dViol-=.34}}

  for(const p of P.pol){
   const rel=tacPsychSameOrAdj(B,p,pat);
   if(p.behavior==='escalate'&&rel>0){
    const w=(rel===2?1:.45)*trM;
    dEmo+=.85*w;dViol+=.9*w}
   else if(p.behavior==='deesc'&&rel>0){
    const w=rel===2?1:.5;
    dEmo-=.52*w;dViol-=.38*w}}

  // 衛生局公衛護理師在同層協助緩解
  if(P.health&&P.health.f===pat.f){
   dEmo-=.34;dViol-=.2}

  // 過度圍逼懲罰：患者同室若超過 2 組人員且無正在降階，易造成壓迫
  const sqHere=B.sq.filter(q=>tacIn(q)&&!q.down&&q.f===pat.f&&q.c===pat.c);
  if(sqHere.length>=2&&!sqHere.some(q=>q.task==='deesc')){
   dEmo+=.48*trM;dViol+=.4*trM}

  // 情緒溫度高時自然連動推升暴力傾向；情緒低時緩慢緩和暴力傾向
  if(P.emo>=82)dViol+=.62*trM;
  else if(P.emo>=70)dViol+=.25*trM;
  else if(P.emo<=42)dViol-=.55;

  // 正在進行言語降階時，阻斷大部分自然惡化
  const activeDeesc=sqHere.some(q=>q.task==='deesc');
  if(activeDeesc&&dEmo>0)dEmo*=.3;
  if(activeDeesc&&dViol>0)dViol*=.25;

  P.emo=clamp(P.emo+dEmo*dt,5,100);
  P.viol=clamp(P.viol+dViol*dt,0,100);
  // 認知功能受極端情緒微幅波動（高情緒壓抑溝通認知，冷靜後回穩至基準附近）
  const targetCog=clamp(P.cog0-(P.emo>75?(P.emo-75)*.35:0)+(P.emo<40?4:0),10,95);
  P.cog+=(targetCog-P.cog)*Math.min(1,dt*.25);

  // 更新患者姿態
  pat.state=P.emo<=42?'calm':'agitated';

  // 暴力傾向過高預警與爆發轉場至 RTF
  if(P.viol>=82&&S.t-P.lastWarnT>16){
   P.lastWarnT=S.t;
   radio(inc,'現場警告','患者暴力傾向已升至 '+Math.round(P.viol)+'！請立即以「引導移動」隔離敵意／激化家屬與昇階員警，並進行「言語降階」，否則警方將接手強制上銬！')}
  const bad=(TAC_PSYCH_SCN[P.scn]||{}).bad||'attack';
  // 衝動風險：自傷／本人來電型在情緒極高、被圍逼、員警刺激或安撫者被帶走時快速累積；降階與情緒回落時消退
  if(!P.isTrain7&&(bad==='impulse'||(bad==='both'&&P.selfHarm))){
   const escNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,pat)>0);
   let dImp=P.emo>=85?1.5*(1+(sqHere.length>=2?.7:0)+(escNear?.6:0)+(P.sootheMoved?.5:0)):P.emo>=76?.45*(escNear||sqHere.length>=2?2:1):0;
   if(activeDeesc)dImp=-5;else if(P.emo<70)dImp-=2.4;
   P.imp=clamp((P.imp||0)+dImp*dt,0,100);
   if(P.imp>=60&&!P.impWarn){P.impWarn=1;
    radio(inc,'現場警告','患者情緒崩潰、出現'+(pat.f>(B.bf||0)?'往窗邊／欄杆移動':'拿起利器比劃自己')+'的衝動徵兆（衝動風險 '+Math.round(P.imp)+'）！請立即派救護組「言語降階」、減少同室人員並讓安撫者留在身旁！');
    tacEvt(inc,B,'warn','患者出現衝動自傷徵兆')}
   if(P.imp<35)P.impWarn=0;
   if(P.imp>=100){tacPsychImpulse(inc,B);return}}
  if(P.viol>=96){
   P.outbreakGrace-=dt;
   if(P.outbreakGrace<=0){
    if(bad==='impulse'&&!P.isTrain7){tacPsychImpulse(inc,B);return}
    const w=tacPsychWpn(P);
    tacPsychEscalateRTF(inc,B,w.ico+' 患者暴力傾向失控，'+(P.wpn==='fists'?'揮拳推撞現場人員':'抓起'+w.nm+'攻擊現場人員'));return}}
 }

 // 1b) 激化型家屬沒有員警牽制時，被隔離後會一再找機會靠回患者身邊持續施壓
 if(P.phase==='active')for(const f of P.fams){
  if(f.type!=='agitate'||f.heldBy!=null){f.driftT=0;continue}
  if(tacPsychSameOrAdj(B,f,pat)>0){f.driftT=0;continue}
  f.driftT+=dt;
  if(f.driftT<f.driftAt)continue;
  f.driftT=0;f.driftAt=24+rng()*14;
  const nb=(B.L.N[pat.c]&&B.L.N[pat.c].nb||[]).filter(c=>{const n=B.L.N[c];return n&&n.ty!=='stair'});
  const back=nb.length&&rng()<.6?nb[Math.floor(rng()*nb.length)]:pat.c;
  f.f=pat.f;f.c=back;f.isolated=0;
  const op=f.ox||0;f.ox=(rng()-.5)*.5;f.oy=(rng()-.5)*.44;void op;
  radio(inc,'現場回報',f.nm+'（激化家屬）又跑回'+tacNm(B,f.f,f.c)+'想「開導」患者，一直說教幫倒忙反而刺激情緒！可用「引導移動」選取員警，再點這名家屬，讓員警就近牽制。');
  tacEvt(inc,B,'warn','激化家屬（'+f.nm+'）再度靠近患者')}
 // 牽制中的員警跟著家屬移動（家屬被引導到哪裡，員警就陪到哪裡）
 for(const p of P.pol){
  if(p.holdFam==null)continue;
  const f=P.fams.find(x=>x.id===p.holdFam);
  if(!f){p.holdFam=null;continue}
  if(p.f!==f.f||p.c!==f.c){p.f=f.f;p.c=f.c;p.ox=(f.ox||0)+.2;p.oy=(f.oy||0)+.12}}

 // 2) 角色微幅移動、對話泡泡與視覺同步
 // 患者踱步（高情緒焦躁來回走動，冷靜後靜坐）
 pat.paceT-=dt;
 if(pat.paceT<=0){
  pat.paceT=pat.state==='calm'?4.5:1.6+rng()*1.4;
  const amp=pat.state==='calm'?.05:.22;
  pat.paceOx=(rng()-.5)*amp*2;pat.paceOy=(rng()-.5)*amp*2}
 const pBase=tacPsychCellPt(B,pat.f,pat.c);
 const ptx=pBase[0]+pat.paceOx,pty=pBase[1]+pat.paceOy;
 const pdx=ptx-pat.vgx,pdy=pty-pat.vgy;
 if(Math.hypot(pdx,pdy)>.01)pat.ang=Math.atan2(pdy,pdx);
 pat.vgx+=pdx*Math.min(1,dt*3.2);pat.vgy+=pdy*Math.min(1,dt*3.2);

 if(pat.speechT>0)pat.speechT=Math.max(0,pat.speechT-dt);
 pat.sayCd-=dt;
 if(pat.sayCd<=0){
  pat.sayCd=6.5+rng()*4.5;
  const sc=TAC_PSYCH_SCN[P.scn]||TAC_PSYCH_SCN.psychosis;
  const confused=P.scn==='dementia'||P.scn==='diabetic'||P.scn==='drunk';
  const agiNear=P.fams.some(f=>f.type==='agitate'&&f.heldBy==null&&tacPsychSameOrAdj(B,f,pat)===2);
  const hosNear=P.fams.some(f=>f.type==='hostile'&&f.heldBy==null&&tacPsychSameOrAdj(B,f,pat)===2);
  const escNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,pat)===2);
  const hasComp=tacPsychCompanions(B,P);
  const withFriendly=hasComp.fams.length+hasComp.pol.length>0;
  const lines=P.phase==='handover'?['不要拉我！手銬很緊…','我不是壞人…為什麼要銬我…','手好痛…放開我啦…']
   :P.health&&P.health.coAssess&&rng()<.4?(confused
    ?['你們要幫我量血壓喔…','頭好暈…不要太大力…','這是什麼夾在手指上的？']
    :['你是衛生局的護理師嗎…？','量一下血氧跟血糖可以，但不要隨便關我…','你們真的只是來幫忙評估的嗎…'])
   :escNear&&P.emo>=55&&rng()<.38?(confused
    ?['警察幹嘛這麼兇！我又沒偷東西！','叫那個大聲的出去！']
    :['警察不要靠近我！我又沒有犯罪！','你再兇我就真的不配合了！','叫警察退開，我只跟救護人員講！'])
   :agiNear&&P.emo>=50&&rng()<.45?(confused
    ?['不要一直在那邊唸了！我頭很痛！','你講的我都聽不懂啦，吵死了！']
    :['你根本不懂我有多痛苦！別再叫我「不要想那麼多」了！','什麼叫大驚小怪？！叫他閉嘴！','就是你每次都在說教，我才更崩潰！','不要再講大道理了，我如果能想開早就想開了！','叫他出去！我不想再聽他說「都是為我好」！'])
   :hosNear&&P.emo>=55&&rng()<.35?(confused
    ?['你不要一直罵我啦！好吵！','不要兇我！']
    :['都是你在逼我！不要再罵了！','叫他走開，我一句都不想跟他吵！','每次都只會怪我，你們乾脆讓我走算了！'])
   :P.emo>=75?sc.hi.concat(confused?[]:['不要再逼我了！你們全部退後！'])
   :P.emo>=45?sc.mid.concat(confused?[]:['我腦袋很亂…先讓我喘口氣好不好…'])
   :sc.lo.concat(confused?(withFriendly?['有你在旁邊我比較不怕了…']:[]):(withFriendly?['謝謝你們願意聽我講…','有你在旁邊陪我，我安心多了…']:['謝謝你們沒有一直唸我…','好，我試著慢慢冷靜下來…']));
  pat.speech=lines[Math.floor(rng()*lines.length)];pat.speechT=3.4}

 // 家屬位置平滑與對話（敵意爭吵／說教幫倒忙／安撫陪伴皆會依情境說話）
 let outFamSlot=0;
 for(const f of P.fams){
  if(f.boarded)continue;
  const slot=f.f<0?(outFamSlot++%2===0?-.78:.78):0;
  const fb=tacPsychCellPt(B,f.f,f.c,slot);
  const tx=fb[0]+(f.f<0?0:(f.ox||0)),ty=fb[1]+(f.f<0?0:(f.oy||0));
  f.vgx+=(tx-f.vgx)*Math.min(1,dt*4.5);f.vgy+=(ty-f.vgy)*Math.min(1,dt*4.5);
  if(f.f===pat.f&&f.c===pat.c)f.ang=Math.atan2(pat.vgy-f.vgy,pat.vgx-f.vgx);
  if(f.speechT>0)f.speechT=Math.max(0,f.speechT-dt);
  f.sayCd-=dt;
  if(f.sayCd<=0&&tacPsychSameOrAdj(B,f,pat)>0){
   f.sayCd=7.5+rng()*5;
   const scf=(TAC_PSYCH_SCN[P.scn]||{}).fam||{};
   const arr=f.heldBy!=null&&f.type==='hostile'?['好啦…我不講了，你們處理。','我只是氣他不聽話…']
    :f.heldBy!=null&&f.type==='agitate'?['警察先生，我是在開導他欸，怎麼叫我出來…','好啦我不講了，我只是怕他想不開嘛…','我真的是為他好啊，現在怎麼說不得…']
    :(scf[f.type]||[]).concat(scf[f.type]||[],TAC_PSYCH_FAM_META[f.type].lines);
   if(arr.length){f.speech=arr[Math.floor(rng()*arr.length)];f.speechT=3.2}}}

 // 自主警力位置平滑與偶發提示（門外警戒員警會面向入口／街道並顯示門外戒護對話）
 for(const p of P.pol){
  if(p.boarded)continue;
  const pb=tacPsychCellPt(B,p.f,p.c,p.f<0?(p.outSlot||-.36):0),hf0=p.holdFam!=null&&P.fams.find(x=>x.id===p.holdFam);
  // 牽制中：站在家屬與患者之間（擋住視線），其餘依所在空間定位
  let tx=pb[0]+(p.f<0?0:(p.ox||0)),ty=pb[1]+(p.f<0?0:(p.oy||0));
  if(hf0&&hf0.f===p.f){const dx=pat.f===hf0.f?pat.vgx-hf0.vgx:0,dy=pat.f===hf0.f?pat.vgy-hf0.vgy:1,dl=Math.hypot(dx,dy)||1,st=Math.min(.3,dl*.38);tx=hf0.vgx+dx/dl*st;ty=hf0.vgy+dy/dl*st}
  p.vgx+=(tx-p.vgx)*Math.min(1,dt*4.5);p.vgy+=(ty-p.vgy)*Math.min(1,dt*4.5);
  const hf=p.holdFam!=null&&P.fams.find(x=>x.id===p.holdFam);
  if(hf)p.ang=Math.atan2(hf.vgy-p.vgy,hf.vgx-p.vgx);
  else if(p.f===pat.f)p.ang=Math.atan2(pat.vgy-p.vgy,pat.vgx-p.vgx);
  else if(p.f<0){const sd=B.arr||'s';p.ang=sd==='n'?Math.PI/2:sd==='s'?-Math.PI/2:sd==='w'?0:Math.PI}
  if(p.speechT>0)p.speechT=Math.max(0,p.speechT-dt);
  p.sayCd-=dt;
  if(p.sayCd<=0){
   p.sayCd=p.behavior==='escalate'?7+rng()*4:11+rng()*6;
   const pm=TAC_PSYCH_POL_META[p.behavior];
   const arr=p.f<0&&p.behavior==='watch'&&pm.outLines?pm.outLines:pm.lines;
   if(arr.length&&(p.behavior!=='watch'||rng()<.55)&&(p.f<0||p.f===pat.f)){
    p.speech=arr[Math.floor(rng()*arr.length)];p.speechT=3.2}}}

 // 衛生局公衛護理師：平滑移動（身體評估時走入患者身旁會同評估）與狀態對話
 if(P.health){
  const h=P.health;
  let htx,hty;
  if(h.coAssess&&h.f===pat.f&&h.c===pat.c){
   htx=pat.vgx-.26;hty=pat.vgy+.22}
  else{
   const hb=tacPsychCellPt(B,h.f,h.c,h.f<0?(h.outSlot||.54):0);
   htx=hb[0]+(h.f<0?0:(h.ox||0));hty=hb[1]+(h.f<0?0:(h.oy||0))}
  h.vgx+=(htx-h.vgx)*Math.min(1,dt*4.5);h.vgy+=(hty-h.vgy)*Math.min(1,dt*4.5);
  if(h.f===pat.f&&h.c===pat.c)h.ang=Math.atan2(pat.vgy-h.vgy,pat.vgx-h.vgx);
  else if(h.f<0){const sd=B.arr||'s';h.ang=sd==='n'?Math.PI/2:sd==='s'?-Math.PI/2:sd==='w'?0:Math.PI}
  if(h.speechT>0)h.speechT=Math.max(0,h.speechT-dt);
  h.sayCd-=dt;
  if(h.sayCd<=0&&P.phase==='active'){
   h.sayCd=h.coAssess?5.5+rng()*3:10+rng()*5;
   const scN=(TAC_PSYCH_SCN[P.scn]||{}).nurse;
   const lines=h.coAssess?TAC_PSYCH_NURSE_LINES.assess.concat(scN?[scN]:[])
    :h.coDone?TAC_PSYCH_NURSE_LINES.done
    :TAC_PSYCH_NURSE_LINES.wait.concat(scN?[scN]:[]);
   h.speech=lines[Math.floor(rng()*lines.length)];h.speechT=3.6}}}

function tacPsychCan(B,q,k,f,c){
 const P=B.psych;if(!P)return null;
 // 若已昇階 RTF 且尚未壓制完成，defer 'rtf' 給 sc6，其餘精神急症處置暫時鎖定
 if(P.phase==='rtf'&&B.rtf&&!B.rtf.cleared){
  if(k==='rtf')return null;
  if(k==='deesc'||k==='assess'||k==='guide'||k==='restrain')return'患者已暴力失控，警方正壓制上銬中；請退避安全區待警方控場交接後再行強制約束';
  return null}
 if(P.phase==='injured'&&(k==='deesc'||k==='assess'||k==='guide'||k==='restrain')){
  if(q.ty!=='ems')return'此指令需由救護人員（91／95 救護組）執行';
  if(k!=='assess')return'患者已自傷出血，請改以「身體評估」立即止血急救並擔架後送';
  if(f!==undefined&&(f!==P.pat.f||c!==P.pat.c))return'請點選患者所在位置（'+tacNm(B,P.pat.f,P.pat.c)+'）';
  return P.bleedCtl?'已完成止血，正擔架後送':''}
 if(k==='deesc'||k==='assess'||k==='guide'||k==='restrain'){
  if(q.ty!=='ems')return'此指令需由救護人員（91／95 救護組）執行';
  if(P.transported)return'患者已安全上救護車送醫';
  if(k==='guide'){
   // 選按鈕階段尚未選定對象與目的地時允許啟動兩步驟選取
   if(f===undefined)return'';
   if(TAC.guideTgt){
    const obj=tacPsychGuideTarget(B,TAC.guideTgt);
    if(!obj)return'找不到指定的引導對象';
    if(TAC.guideTgt.kind==='pat'&&f<0){
     if(P.escalated||P.handedOver)return'患者曾暴力失控且已由警方上銬，須改執行「強制約束」送醫';
     if(!P.assessed)return'請先完成「身體評估」（醫療鑑別＋強制就醫要件），再安排送醫';
     if(P.emo>45)return'患者情緒溫度仍偏高（'+Math.round(P.emo)+'），請先以「言語降階」降至 45 以下';
     if(P.cog<45||P.legalMet)return'患者認知功能不足（'+Math.round(P.cog)+'）或符強制就醫要件，無法自願配合，請改執行「強制約束」送醫'}}
   return''}
  if(f!==undefined&&(f!==P.pat.f||c!==P.pat.c))return'請點選患者所在位置（'+tacNm(B,P.pat.f,P.pat.c)+'）';
  if(k==='deesc'){
   if(P.handedOver)return'患者已由警方上銬交接，請直接執行「強制約束」送醫';
   return''}
  if(k==='assess'){
   if(P.assessed)return'已完成身體評估與強制就醫要件判定';
   if(!P.handedOver&&P.emo>58)return'患者情緒溫度過高（'+Math.round(P.emo)+'），拒絕近身接觸；請先隔離干擾源並執行「言語降階」至 58 以下';
   return''}
  if(k==='restrain'){
   if(P.restrained)return'已完成強制約束，正搬運上車中';
   if(P.handedOver)return'';
   if(!P.assessed)return'請先完成「身體評估」確認醫療鑑別與強制就醫要件，再評估是否需強制約束';
   if(P.cog>=45&&!P.legalMet)return'患者認知功能充足（'+Math.round(P.cog)+'）且無須強制約束，請先降階後以「引導移動」帶患者自願上救護車';
   return''}}
 return null}

function tacPsychOrder(inc,B,q,k,f,c,quiet){
 const P=B.psych;if(!P)return null;
 if(k!=='deesc'&&k!=='assess'&&k!=='guide'&&k!=='restrain')return null;
 if(k==='guide'){
  const tgt=q._aiGuideTgt||TAC.guideTgt;
  if(!tgt){if(!quiet)msg='請先點選要引導的對象（患者／家屬／員警）';return false}
  const obj=tacPsychGuideTarget(B,tgt);
  if(!obj){if(!quiet)msg='找不到指定對象';return false}
  if(tgt.kind==='pat'&&f<0){
   const why=tacPsychCan(B,q,'guide',f,c);
   if(why){if(!quiet)tacNo(inc,q,why);return false}}
  const destF=f<0?-1:f,destC=f<0?0:c;
  q.prev=null;q.wk=0;q.task='guide';
  q.psychTgt={kind:tgt.kind,id:tgt.id,label:tgt.label,destF,destC,holdFam:tgt.holdFam!=null?tgt.holdFam:null};
  q.psychNeed=tgt.kind==='pat'?3.2:obj.f<0?1.6:2.4;
  if(obj.f<0){
   q.tf=q.f>=0?q.f:-1;q.tc=q.f>=0?q.c:0;q.ent=null}
  else{
   q.tf=obj.f;q.tc=obj.c;
   q.ent=q.f<0?tacBestEnt(B,q.side,q.tf,q.tc,false,q):null}
  q._aiGuideTgt=null;
  if(!quiet)radio(inc,q.cs,'收到，'+(obj.f<0?'協調門外':'前往引導')+'【'+tgt.label+'】移動至'+(destF<0?'屋外安全區':tacNm(B,destF,destC))+'。');
  return true}
 q.prev=null;q.wk=0;q.task=k;q.tf=P.pat.f;q.tc=P.pat.c;
 q.ent=q.f<0?tacBestEnt(B,q.side,q.tf,q.tc,false,q):null;
 if(k==='deesc')q.psychNeed=q.als?6.2:8.2;
 else if(k==='assess'){
  q.psychNeed=q.als?5.2:7.6;
  if(P.phase!=='injured')tacPsychStartNurseAssess(inc,B,P)}
 else if(k==='restrain')q.psychNeed=(q.als?5.2:7.8)*(typeof hqGearStats==='function'&&hqGearStats().ems.stabVest?.86:1);
 if(!quiet)radio(inc,q.cs,'收到，前往'+tacNm(B,q.tf,q.tc)+'對患者執行「'+TAC_TASK[k]+'」'+(k==='assess'&&P.health&&P.phase!=='injured'?'（衛生局公衛護理師同步入室會同評估）':'')+'。');
 return true}

function tacPsychTask(inc,B,q,k,cl,dt){
 const P=B.psych;if(!P)return false;
 const emsG=typeof hqGearStats==='function'?hqGearStats().ems:null;
 const spdMult=emsG?emsG.spdMult:1;

 if(k==='deesc'){
  const need=q.psychNeed||(q.als?6.2:8.2);
  const hostileNear=P.fams.some(f=>(f.type==='hostile'||f.type==='agitate')&&tacPsychSameOrAdj(B,f,P.pat)===2);
  const polEscNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)===2);
  const eff=(q.als?1.25:1)*spdMult*(hostileNear?.62:1)*(polEscNear?.58:1)*(P.health?1.12:1);
  q.wk=(q.wk||0)+dt*eff;
  P.emo=Math.max(12,P.emo-dt*(q.als?5.2:3.8)*(hostileNear?.55:1)*(polEscNear?.5:1));
  P.viol=Math.max(0,P.viol-dt*(q.als?3.8:2.7)*(hostileNear?.55:1)*(polEscNear?.5:1));
  if(rng()<dt*.35)tacSay(q,'deesc');
  if(q.wk>=need){
   q.wk=0;P.deescN++;
   const cleanBonus=!hostileNear&&!polEscNear?1.35:1;
   P.emo=Math.max(10,P.emo-(q.als?14:10)*cleanBonus);
   P.viol=Math.max(0,P.viol-(q.als?13:9)*cleanBonus);
   q.task='idle';q.tf=q.f;q.tc=q.c;
   radio(inc,q.cs,'完成一輪言語降階！患者情緒溫度降至 '+Math.round(P.emo)+'、暴力傾向降至 '+Math.round(P.viol)+
    (hostileNear||polEscNear?'（現場仍有干擾源在同室，建議先以「引導移動」隔離）':P.emo<=48&&!P.assessed?'，可接續執行「身體評估」。':'。'));
   if(P.emo<=40)tacEvt(inc,B,'milestone','言語降階成功，患者情緒穩定')}
  return true}

 if(k==='assess'&&P.phase==='injured'){
  q.wk=(q.wk||0)+dt*(q.als?1.25:1)*spdMult;
  if(rng()<dt*.35)tacSay(q,'assess');
  if(q.wk>=(q.als?5:6.8)){
   q.wk=0;P.bleedCtl=1;P.assessed=1;P.pat.state='restrained';
   q.psychCarry=1;q.carry=1;q.escort=0;q.task='exit';q.tf=-1;q.tc=0;
   radio(inc,q.cs,'傷口加壓止血包紮完成'+(q.als?'、已建立靜脈輸液':'')+'，生命徵象勉強穩定，擔架搬運送醫！');
   tacEvt(inc,B,'milestone','自傷患者止血急救完成，擔架後送')}
  return true}
 if(k==='assess'){
  if(P.health&&!P.health.coAssess&&!P.health.coDone)tacPsychStartNurseAssess(inc,B,P);
  const need=q.psychNeed||(q.als?5.2:7.6);
  const nurseM=P.health&&P.health.coAssess?1.22:1;
  q.wk=(q.wk||0)+dt*(q.als?1.2:1)*spdMult*nurseM;
  if(P.health&&P.health.coAssess)P.emo=Math.max(10,P.emo-dt*1.2);
  if(rng()<dt*.35)tacSay(q,'assess');
  if(q.wk>=need){
   q.wk=0;P.assessed=1;q.task='idle';q.tf=q.f;q.tc=q.c;
   const orgStr=P.organic?(q.als?P.organic.alsTxt:P.organic.blsTxt):'生命徵象、血氧（98%）、指尖血糖（104 mg/dL）均正常，初步排除急性低血糖／缺氧／頭部外傷，研判為急性精神急症。';
   const legalStr=P.legalMet
    ?'【強制就醫要件：符合】具'+(P.selfHarm&&P.harmOthers?'自傷及傷人之虞':P.selfHarm?'自傷之虞':'傷人之虞')+'，且認知功能偏低（'+Math.round(P.cog)+'），建議執行「強制約束」安全送醫。'
    :'【強制就醫要件：未達強制標準】認知功能尚足（'+Math.round(P.cog)+'），情緒穩定後請以「引導移動」陪伴患者自願步出上救護車！';
   // 可逆的器質性病因（低血糖／缺氧）：當場給糖或給氧後意識恢復，改為可自願配合送醫
   let fixStr='';
   if(P.organic&&(P.organic.id==='hypoglycemia'||P.organic.id==='hypoxia')){
    P.cog=Math.min(85,P.cog+38);P.cog0=Math.max(P.cog0,P.cog);P.emo=Math.max(10,P.emo-16);P.viol=Math.max(0,P.viol-18);
    P.legalMet=false;P.selfHarm=false;P.harmOthers=false;P.reversed=1;
    fixStr=P.organic.id==='hypoglycemia'
     ?(q.als?'已靜脈推注 50% 葡萄糖，':'已給予口服葡萄糖凝膠，')+'數分鐘後意識轉清、躁動明顯緩解，改為陪同自願就醫。'
     :'持續高流量給氧後血氧回升、躁動緩解，改為陪同自願就醫。'}
   let nurseStr='';
   if(P.health){
    P.health.coAssess=0;P.health.coDone=1;P.health.sayCd=7;
    if(P.reversed){
     nurseStr='【衛生局公衛師會同判定】確認屬可逆器質性急症非單純精神發作，處置後已改善，協調陪同自願就醫追蹤。';
     P.health.speech='確認是身體急症不是單純發作，我們陪同自願送醫！'}
    else if(P.legalMet){
     nurseStr='【衛生局公衛師會同判定】綜合精神病史與現場高風險，符合精神衛生法強制護送就醫要件，已通報指定責任醫院急診收治！';
     P.health.speech='會同判定須強制送醫，已通知責任醫院急診接手！'}
    else{
     nurseStr='【衛生局公衛師會同判定】個案仍具溝通與病識感，無須強制約束，建議溫和勸導並安排門急診自願就醫！';
     P.health.speech='會同評估可自願就醫，已聯繫責任醫院，請陪伴步出上車！'}
    P.health.speechT=4.5}
   P.assessReport={org:orgStr+(fixStr?' '+fixStr:''),legal:fixStr?'【強制就醫要件：不適用】病因為可逆的器質性急症，已處置改善，情緒穩定後請以「引導移動」陪同患者自願上救護車。':legalStr,nurse:nurseStr,byAls:!!q.als};
   radio(inc,q.cs,'身體評估完成'+(P.health?'（衛生局公衛護理師會同）':'')+'！'+P.assessReport.org+' '+P.assessReport.legal+(nurseStr?' '+nurseStr:''));
   tacEvt(inc,B,'milestone','完成身體評估'+(P.health?'（警消衛會同判定是否送醫）':'（醫療鑑別＋強制就醫要件）'))}
  return true}

 if(k==='guide'){
  const gt=q.psychTgt;
  if(!gt){q.task='idle';return true}
  const obj=tacPsychGuideTarget(B,gt);
  if(!obj){q.task='idle';q.psychTgt=null;return true}
  const need=q.psychNeed||2.4;
  q.wk=(q.wk||0)+dt*(q.als?1.15:1)*spdMult;
  if(rng()<dt*.4)tacSay(q,'guide');
  if(q.wk>=need){
   q.wk=0;
   const df=gt.destF,dc=gt.destC;
   P.guidedAny=1;
   if(gt.kind==='fam'){
    obj.f=df;obj.c=dc;
    const away=df<0||tacPsychSameOrAdj(B,obj,P.pat)===0;
    obj.isolated=away?1:0;
    if(obj.type==='soothe'&&away){
     P.sootheMoved=1;P.emo=Math.min(100,P.emo+12);P.viol=Math.min(100,P.viol+8);
     radio(inc,q.cs,'已將安撫型家屬（'+obj.nm+'）帶離患者身旁，患者失去安全感、情緒反升至 '+Math.round(P.emo)+'！建議讓安撫家屬留守身旁。')}
    else{
     P.emo=Math.max(10,P.emo-(away&&obj.type!=='soothe'?7:0));
     P.viol=Math.max(0,P.viol-(away&&obj.type!=='soothe'?6:0));
     radio(inc,q.cs,'已順利引導'+obj.nm+'（'+TAC_PSYCH_FAM_META[obj.type].nm+'）移至'+(df<0?'屋外安全區':tacNm(B,df,dc))+(away&&obj.type!=='soothe'?'，干擾源已隔離！':'。'));
     if(away&&obj.type!=='soothe')tacEvt(inc,B,'milestone','成功引導隔離干擾家屬（'+obj.nm+'）')}
    q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}
   else if(gt.kind==='pol'){
    obj.f=df;obj.c=dc;obj.guided=1;
    const wasEsc=obj.behavior==='escalate';
    // 目的地有尚未被牽制的激化／敵意家屬：優先牽制明確指定的 holdFam，其次牽制目標房內的激化／敵意家屬
    const holdF=(gt.holdFam!=null&&P.fams.find(x=>x.id===gt.holdFam&&x.heldBy==null))
     ||P.fams.find(x=>(x.type==='agitate'||x.type==='hostile')&&x.heldBy==null&&x.f===df&&(df<0||x.c===dc));
    if(holdF){
     if(obj.holdFam!=null){const of=P.fams.find(x=>x.id===obj.holdFam);if(of)of.heldBy=null}
     obj.holdFam=holdF.id;holdF.heldBy=obj.id;obj.behavior='hold';obj.speech='';obj.speechT=0;obj.sayCd=2;
     obj.f=holdF.f;obj.c=holdF.c;obj.ox=(holdF.ox||0)+.2;obj.oy=(holdF.oy||0)+.12;
     if(wasEsc){P.emo=Math.max(10,P.emo-6);P.viol=Math.max(0,P.viol-7)}
     P.emo=Math.max(10,P.emo-4);
     radio(inc,obj.cs,'收到，由本組就近牽制'+holdF.nm+'（'+TAC_PSYCH_FAM_META[holdF.type].nm+'），不讓他再靠近或刺激患者。');
     tacEvt(inc,B,'milestone','員警牽制'+TAC_PSYCH_FAM_META[holdF.type].nm+'（'+holdF.nm+'）');
     q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null;return true}
    if(obj.holdFam!=null){const of=P.fams.find(x=>x.id===obj.holdFam);if(of)of.heldBy=null;obj.holdFam=null;obj.behavior='watch'}
    if(wasEsc&&(df<0||tacPsychSameOrAdj(B,obj,P.pat)===0)){
     obj.behavior='watch';P.emo=Math.max(10,P.emo-8);P.viol=Math.max(0,P.viol-9);
     radio(inc,q.cs,'已協調引導 '+obj.cs+' 退至'+(df<0?'屋外外圍':tacNm(B,df,dc))+'警戒，停止言語刺激，由救護人員主導溝通！');
     tacEvt(inc,B,'milestone','成功協調引導昇階員警退居外圍警戒')}
    else if(obj.behavior==='deesc'&&df===P.pat.f&&dc===P.pat.c){
     obj.speech='我就在旁邊陪你，放輕鬆。';obj.speechT=3.5;
     radio(inc,q.cs,'已協調 '+obj.cs+'（CIT 員警）進駐患者身旁協助降階，引導患者移動或送醫時將同步陪同！')}
    else{
     radio(inc,q.cs,'已協調 '+obj.cs+' 調整警戒位置至'+(df<0?'屋外門外警戒區':tacNm(B,df,dc))+'。')}
    q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}
   else if(gt.kind==='pat'){
    const comp=tacPsychCompanions(B,P);
    const compNames=[];
    if(df<0){
     // 自願配合送醫：身旁的安撫家屬或友善 CIT 員警同步隨行並陪同就醫
     for(const cf of comp.fams){cf.accompanying=1;cf.speech='我陪你一起去醫院，別怕。';cf.speechT=4;cf.sayCd=5;compNames.push(cf.nm+'（安撫家屬）')}
     for(const cp of comp.pol){cp.accompanying=1;cp.speech='我陪你一起走出去上救護車，放心。';cp.speechT=4;cp.sayCd=5;compNames.push(cp.cs+'（CIT 員警）')}
     if(compNames.length){P.pat.speech='有你陪我去醫院，我比較安心了…';P.pat.speechT=4}
     P.pat.state='walking';
     q.psychCarry=1;q.carry=1;q.escort=1;q.task='exit';q.tf=-1;q.tc=0;q.psychTgt=null;
     radio(inc,q.cs,'患者同意自願配合就醫！正溫和陪伴步出前往救護車送醫'+(compNames.length?'，'+compNames.join('、')+'同步隨行並陪同就醫！':'。'))}
    else{
     obj.f=df;obj.c=dc;
     for(const cf of comp.fams){cf.f=df;cf.c=dc;cf.isolated=0;cf.speech='我跟你一起過去，別擔心。';cf.speechT=3.6;compNames.push(cf.nm+'（安撫家屬）')}
     for(const cp of comp.pol){cp.f=df;cp.c=dc;cp.speech='我們一起移步過去，放輕鬆。';cp.speechT=3.6;compNames.push(cp.cs+'（CIT 員警）')}
     if(compNames.length){P.emo=Math.max(10,P.emo-3);P.pat.speech='好，你跟我一起過去…';P.pat.speechT=3.2}
     radio(inc,q.cs,'已引導患者移步至'+tacNm(B,df,dc)+'較安靜空間'+(compNames.length?'，身旁的'+compNames.join('、')+'同步隨行陪伴！':'。'));
     q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}}}
  return true}

 if(k==='restrain'){
  const need=q.psychNeed||6.5;
  q.wk=(q.wk||0)+dt*(q.als?1.2:1)*spdMult;
  if(rng()<dt*.4)tacSay(q,'restrain');
  // 未上銬且情緒仍高時，約束過程中可能遭遇激烈掙扎（無警力保護時反抗與受傷機率大增）
  if(!P.handedOver&&P.emo>62&&!q._resChk&&q.wk>need*.45){
   q._resChk=1;
   const noPol=!P.polArrived||!P.pol.length||inc.pol<2;
   if(P.viol>=(noPol?58:72)&&rng()<(noPol?.72:.55)){
    q.wk=0;q.task='exit';q.tf=-1;q.tc=0;
    tacPsychEscalateRTF(inc,B,noPol?'無警力戒護下強行約束引發患者激烈暴力反抗':'未充分降階即強行約束引發激烈暴力反抗');
    return true}
   const hitP=Math.min(.92,(noPol?.80:.45)*(emsG?emsG.stabHitMult:1));
   if(rng()<hitP){
    const dmg=(noPol?.26+rng()*.18:.18+rng()*.14)*(emsG?emsG.stabDmgMult:1);
    q.hp=Math.max(noPol?.22:.35,q.hp-dmg);q.inj=1;
    radio(inc,q.cs,emsG&&emsG.stabVest
     ?'約束過程中患者掙扎衝撞'+(noPol?'（無警力協同壓制）':'')+'，防刺背心吸收衝擊，救護員穩定完成壓制！'
     :'約束過程中患者劇烈掙扎'+(noPol?'（現場缺乏警力保護）':'')+'，未穿防刺背心導致救護員負傷！');
    if(q.hp<.3&&typeof tacDown==='function'){tacDown(inc,B,q,'無警力戒護下強制約束遭患者反抗重傷');return true}}}
  if(q.wk>=need){
   q.wk=0;q._resChk=0;P.restrained=1;P.pat.state='restrained';
   const comp=tacPsychCompanions(B,P),compNames=[];
   for(const cf of comp.fams){cf.accompanying=1;cf.speech='我在你旁邊，到醫院就沒事了！';cf.speechT=4;compNames.push(cf.nm+'（安撫家屬）')}
   for(const cp of comp.pol){cp.accompanying=1;cp.speech='我們隨車護送，確保全程安全。';cp.speechT=4;compNames.push(cp.cs+'（CIT 員警）')}
   q.psychCarry=1;q.carry=1;q.escort=0;q.task='exit';q.tf=-1;q.tc=0;
   radio(inc,q.cs,'保護性強制約束完成（確認呼吸道與末梢循環正常），擔架搬運患者前往救護車送醫'+(compNames.length?'，'+compNames.join('、')+'同步陪同就醫！':'！'));
   tacEvt(inc,B,'milestone','完成保護性強制約束，擔架搬運上車')}
  return true}

 return false}

function tacPsychOutside(inc,B,q){
 const P=B.psych;if(!P||!q.psychCarry)return;
 q.psychCarry=0;q.carry=0;q.escort=0;
 const acc=[];
 for(const f of P.fams)if(f.accompanying){f.accompanying=0;f.boarded=1;f.f=-1;acc.push(f.nm+'（安撫家屬）')}
 for(const p of P.pol)if(p.accompanying){p.accompanying=0;p.boarded=1;p.f=-1;acc.push(p.cs+'（CIT 員警）')}
 P.accompanied=acc;
 P.transported=1;P.pat.state='boarded';P.pat.f=-1;P.pat.carried=0;
 P.resolution=P.phase==='injured'||P.bleedCtl?'selfharm':P.escalated?'rtf_restraint':P.restrained?'restraint':'voluntary';
 P.phase='done';
 B.resc=1;B.tx=1;
 const accTxt=acc.length?'（'+acc.join('、')+'隨車陪同就醫）':'';
 const desc=P.resolution==='selfharm'?'自傷患者止血後擔架送醫，已通知醫院急診與精神科會診。':P.resolution==='voluntary'
  ?'患者情緒平穩自願登上救護車送醫'+accTxt+'（零約束、高評鑑表現）！'
  :P.resolution==='rtf_restraint'
   ?'警方壓制交接後，救護人員順利完成保護性約束並安全送醫'+accTxt+'！'
   :'經完整醫療鑑別與要件評估，救護人員完成保護性約束並安全擔架送醫'+accTxt+'！';
 radio(inc,q.cs,desc);
 tacEvt(inc,B,'victim','患者已安全登上救護車送醫'+accTxt);
 if(P.resolution==='voluntary'&&!P.sootheMoved)S.rep=Math.min(100,S.rep+(acc.length?1.5:1))}

function tacPsychAI(inc,B,free){
 const P=B.psych;if(!P||P.transported||P.phase==='rtf')return;
 if(!P.polArrived&&inc.pol===0&&typeof callPol==='function')callPol(inc);
 const eq=free.find(q=>q.ty==='ems'&&!q.down);if(!eq)return;
 if(P.phase==='injured'){if(!P.bleedCtl&&!B.sq.some(q=>q.task==='assess'))tacOrder(inc,eq,'assess',P.pat.f,P.pat.c,1);return}
 // 1. 優先隔離同室的敵意家屬、激化家屬或昇階員警
 const rooms=B.L.N.filter(n=>n.ty==='room'&&n.c!==P.pat.c);
 const isoC=rooms.length?rooms[0].c:0;
 const badFam=P.fams.find(f=>(f.type==='hostile'||f.type==='agitate')&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)>0);
 if(badFam){
  eq._aiGuideTgt={kind:'fam',id:badFam.id,label:badFam.nm+'（'+TAC_PSYCH_FAM_META[badFam.type].nm+'）'};
  tacOrder(inc,eq,'guide',-1,0,1);return}
 // 1b. 已隔離但無人牽制的激化家屬：派一組員警（優先昇階員警）就近牽制，避免一再靠回
 const looseAgi=P.fams.find(f=>f.type==='agitate'&&f.heldBy==null);
 const freePol=P.pol.find(p=>p.holdFam==null&&p.behavior==='escalate')||P.pol.find(p=>p.holdFam==null&&p.behavior==='watch')||P.pol.find(p=>p.holdFam==null);
 if(looseAgi&&freePol&&!B.sq.some(q=>q.task==='guide'&&q.psychTgt&&q.psychTgt.kind==='pol')){
  eq._aiGuideTgt={kind:'pol',id:freePol.id,label:freePol.cs,holdFam:looseAgi.id};
  tacOrder(inc,eq,'guide',looseAgi.f,looseAgi.f<0?0:looseAgi.c,1);return}
 const badPol=P.pol.find(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)>0);
 if(badPol){
  eq._aiGuideTgt={kind:'pol',id:badPol.id,label:badPol.cs+'（昇階員警）'};
  tacOrder(inc,eq,'guide',-1,0,1);return}
 // 2. 若已由警方上銬交接，直接強制約束
 if(P.handedOver){tacOrder(inc,eq,'restrain',P.pat.f,P.pat.c,1);return}
 // 3. 情緒偏高先言語降階
 if(P.emo>45){tacOrder(inc,eq,'deesc',P.pat.f,P.pat.c,1);return}
 // 4. 未評估先身體評估
 if(!P.assessed){tacOrder(inc,eq,'assess',P.pat.f,P.pat.c,1);return}
 // 5. 依認知與要件分支結案
 if(P.cog>=45&&!P.legalMet){
  eq._aiGuideTgt={kind:'pat',id:0,label:'精神急症患者'};
  tacOrder(inc,eq,'guide',-1,0,1)}
 else{
  tacOrder(inc,eq,'restrain',P.pat.f,P.pat.c,1)}
 void isoC}

function tacPsychSideHTML(inc,B){
 const P=B.psych;if(!P)return'';
 const bar=(lbl,val,col,sub)=>'<div class="row"><span>'+lbl+'</span><span><b style="color:'+col+'">'+Math.round(val)+'</b> <span class="tbar"><i style="width:'+Math.round(Math.max(0,Math.min(100,val)))+'%;background:'+col+'"></i></span>'+(sub?' <span class="sub">'+sub+'</span>':'')+'</span></div>';
 const emoCol=P.emo>=75?'var(--red)':P.emo>=50?'var(--amb)':'var(--grn)';
 const cogCol=P.cog<45?'var(--red)':P.cog<60?'var(--amb)':'var(--grn)';
 const violCol=P.viol>=75?'var(--red)':P.viol>=50?'var(--amb)':'var(--grn)';
 const stTxt=P.resolution==='jump'?'⚠ 患者衝動墜樓（轉為傷患後送）':P.phase==='injured'?'⚠ 患者自傷出血（待止血後送）':P.transported?'已安全送醫':P.phase==='rtf'?(!P.polArrived?'⚠ 暴力失控（警方尚未到場！急撤等待 110）':'⚠ 暴力失控（警方 RTF 壓制中）'):P.phase==='handover'?'警方已上銬交接（待救護強制約束）':P.emo<=42?'情緒趨緩':'情緒激動';
 const scm=TAC_PSYCH_SCN[P.scn]||TAC_PSYCH_SCN.psychosis;
 let h='<div class="hd mt">精神急症態勢（CIT 警消衛）</div><div class="twater">';
 h+='<div class="row"><span>病況情境</span><b style="color:#c88fd0">'+scm.nm+'</b></div><div class="sub" style="margin:-2px 0 3px">'+scm.tag+'</div>';
 h+='<div class="row"><span>現場階段</span><b style="color:'+(P.phase==='rtf'?'var(--red)':P.phase==='handover'?'var(--amb)':P.transported?'var(--grn)':'#c88fd0')+'">'+stTxt+'</b></div>';
 if(!P.polArrived&&!P.transported){
  h+='<div class="note" style="margin:5px 0;background:rgba(245,158,11,.14);border-left:3px solid #f59e0b;color:var(--fg)">'+
   (inc.pol===0
    ?'<b>⚠ 警方與衛生局尚未到場</b><br>現場缺乏警力保護，若患者暴力攻擊救護人員受傷機率大幅提高！<div style="margin-top:4px"><button data-tpg="callpol:0" class="on" style="padding:2px 8px;font-size:11px">📞 轉報 110（通知警方與衛生局同步到場）</button></div>'
    :'<b>🚔 警方與衛生局趕赴中（約 '+Math.ceil(inc.polT||0)+' 秒）</b><br>警方到場時衛生局公衛護理師將同步抵達；到場前缺乏警力保護，接觸時請特別防範暴力昇階。')+'</div>'}
 h+=bar('情緒溫度',P.emo,emoCol,P.emo<=42?'穩定':P.emo>=75?'高危':'激動');
 h+=bar('認知功能',P.cog,cogCol,P.cog>=45?'可溝通':'受損');
 h+=bar('暴力傾向',P.viol,violCol,P.viol>=80?'逼近爆發':'');
 {const w=tacPsychWpn(P),bad=scm.bad||'attack';
  h+='<div class="row"><span>手持器械</span><b>'+w.ico+' '+w.nm+'</b></div>';
  if(!P.transported&&(bad==='impulse'||(bad==='both'&&P.selfHarm))&&!P.isTrain7)h+=bar('衝動風險',P.imp||0,(P.imp||0)>=60?'var(--red)':(P.imp||0)>=30?'var(--amb)':'var(--grn)',(P.imp||0)>=60?'極危險':'自傷／墜落')}
 // 身體評估報告
 if(P.assessed&&P.assessReport){
  h+='<div class="note" style="margin:6px 0;background:rgba(56,189,248,.12);border-left:3px solid #38bdf8;color:var(--fg)">'+
   '<b>🩺 身體評估報告</b><br>'+esc(P.assessReport.org)+'<br>'+esc(P.assessReport.legal)+
   (P.assessReport.nurse?'<br><span style="color:#5eead4">'+esc(P.assessReport.nurse)+'</span>':'')+'</div>'}
 else if(!P.transported&&P.phase!=='rtf'){
  h+='<div class="sub" style="margin:4px 0">尚未完成「身體評估」（需先降階至情緒 58 以下'+(P.health?'；啟動時衛生局公衛師將入室會同評估是否送醫':!P.polArrived?'；警方到場時衛生局公衛師將同步抵達會同評估':'')+'）。</div>'}
 if(P.accompanied&&P.accompanied.length){
  h+='<div class="sub" style="margin:4px 0;color:#6ee7b7">🤝 陪同就醫：'+esc(P.accompanied.join('、'))+'</div>'}

 // 現場人員清單與「引導移動」一鍵選取按鈕
 if(!P.transported&&P.phase!=='rtf'){
  const isSel=(k,id)=>TAC.ord==='guide'&&TAC.guideTgt&&TAC.guideTgt.kind===k&&String(TAC.guideTgt.id)===String(id);
  h+='<div class="sub" style="margin:6px 0 3px"><b>現場互動對象</b>（點右側按鈕啟動「引導移動」①選對象 → ②點房間或屋外安全區）</div>';
  h+='<div class="row"><span>🧑 <b>精神急症患者</b>（'+esc(tacNm(B,P.pat.f,P.pat.c))+'）</span>'+
   '<button data-tpg="pat:0" class="'+(isSel('pat',0)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導患者</button></div>';
  for(const f of P.fams){
   if(f.boarded)continue;
   const m=TAC_PSYCH_FAM_META[f.type];
   const loc=f.f<0?'屋外安全區':tacNm(B,f.f,f.c);
   const held=f.heldBy!=null&&P.pol.find(p=>p.id===f.heldBy);
   const compTag=f.accompanying?' · <span style="color:#34d399">陪同就醫中</span>':f.type==='soothe'&&f.f===P.pat.f&&f.c===P.pat.c?' · <span style="color:#6ee7b7">可隨行陪同</span>':'';
   h+='<div class="row"><span><b style="color:'+m.col+'">●</b> '+esc(f.nm)+'（'+m.nm+(f.type==='agitate'?'・說教幫倒忙':'')+' · '+esc(loc)+(held?' · <span style="color:#a78bfa">'+esc(held.cs)+' 牽制中</span>':'')+compTag+'）</span><span style="display:flex;gap:3px">'+
    ((f.type==='agitate'||f.type==='hostile')&&!held&&P.pol.length?'<button data-tpg="hold:'+f.id+'" style="padding:2px 6px;font-size:11px" title="派一組員警就近牽制此家屬，避免他再靠近刺激患者">👮 牽制</button>':'')+
    '<button data-tpg="fam:'+f.id+'" class="'+(isSel('fam',f.id)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導</button></span></div>'}
  for(const p of P.pol){
   if(p.boarded)continue;
   const m=TAC_PSYCH_POL_META[p.behavior];
   const loc=p.f<0?'門外警戒':tacNm(B,p.f,p.c);
   const compTag=p.accompanying?' · <span style="color:#38bdf8">陪同護送中</span>':p.behavior==='deesc'&&p.f===P.pat.f&&p.c===P.pat.c?' · <span style="color:#7dd3fc">可隨行陪同</span>':'';
   h+='<div class="row"><span><b style="color:'+m.col+'">★</b> '+esc(p.cs)+'（'+m.badge+' · '+esc(loc)+compTag+'）</span>'+
    '<button data-tpg="pol:'+p.id+'" class="'+(isSel('pol',p.id)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導</button></div>'}
  if(P.health){
   const hl=P.health.f<0?'門外待命':tacNm(B,P.health.f,P.health.c);
   const hst=P.health.coAssess?'<span style="color:#2dd4bf">會同評估中</span>':P.health.coDone?'已會同評估':'待命協調（評估時入室）';
   h+='<div class="row"><span><b style="color:#2dd4bf">✚</b> '+esc(P.health.nm)+'（'+esc(hl)+'）</span><span class="sub">'+hst+'</span></div>'}}
 h+='</div>';
 return h}

function tacPsychHints(inc,B,add){
 const P=B.psych;if(!P||P.transported)return;
 if(P.phase==='injured'){add(1,'患者自傷出血！請派救護組對患者執行「身體評估」止血急救，完成後自動擔架後送。');return}
 if((P.imp||0)>=40)add(1,'⚠ 衝動風險 '+Math.round(P.imp)+'：患者隨時可能'+(P.pat.f>(B.bf||0)?'翻窗墜落':'自傷')+'！立即「言語降階」，同室只留一組救護＋安撫者，昇階員警退開。');
 if(P.phase==='rtf'){
  add(1,!P.polArrived?'⚠ 患者暴力失控但警方尚未到場！救護人員請立即撤離至屋外安全區，等待 110 警力趕抵接手壓制。':'患者暴力失控，現場已轉為警方主導 RTF 控場模式，請靜待警方壓制上銬後由救護組進場強制約束。');return}
 if(!P.polArrived){
  if(inc.pol===0)add(1,'⚠ 警方與衛生局尚未到場（缺乏警力保護，遇攻擊受傷機率大增）：可點右側「📞 轉報 110」通知警衛同步抵達。');
  else add(0,'🚔 警方與衛生局公衛護理師趕赴中（約 '+Math.ceil(inc.polT||0)+' 秒後同步抵達）；到場前請避免刺激患者或強行約束。')}
 if(P.phase==='handover'){
  add(1,'警方已完成上銬控制並交接，請點選救護組對患者下達「強制約束」並擔架送醫。');return}
 const badF=P.fams.filter(f=>(f.type==='hostile'||f.type==='agitate')&&tacPsychSameOrAdj(B,f,P.pat)>0);
 if(badF.length)add(1,'有 '+badF.length+' 名'+badF.map(x=>TAC_PSYCH_FAM_META[x.type].nm).join('／')+'持續推高情緒，請用「引導移動」隔離至他室或屋外！');
 const looseA=P.fams.filter(f=>f.type==='agitate'&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)===0);
 if(looseA.length&&P.pol.some(p=>p.holdFam==null))add(1,'激化家屬沒人看著會一再靠回患者身邊：點右欄「👮 牽制」，或「引導移動」選員警後點該家屬，讓員警就近牽制。');
 const badP=P.pol.filter(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)>0);
 if(badP.length)add(1,'有昇階傾向員警正刺激患者，請用「引導移動」協調員警退居外圍警戒！');
 if(!P.assessed&&P.emo>58)add(1,'情緒溫度偏高（'+Math.round(P.emo)+'），請派救護組執行「言語降階」後再進行「身體評估」。');
 else if(!P.assessed)add(1,'情緒已達可接觸範圍，請派救護組執行「身體評估」（醫療鑑別＋強制就醫要件）。');
 else if(P.cog>=45&&!P.legalMet&&P.emo<=45)add(1,'評估確認可自願配合就醫：請以「引導移動」選取患者並點屋外安全區，陪伴自願上救護車！');
 else if(P.cog>=45&&!P.legalMet)add(1,'請再進行一輪「言語降階」使情緒降至 45 以下，即可引導患者自願步出送醫。');
 else add(1,'評估顯示認知受損或符合強制就醫要件，請由救護組執行「強制約束」擔架送醫。')}

registerTacScenario({
 id:'psych',
 priority:65,
 init(inc,B,T){
  if(T.sc!=='psych')return false;
  return tacPsychInit(inc,B,T)},
 step(inc,B,dt){
  if(B.psych)tacPsychStep(inc,B,dt)},
 can(B,q,k,f,c){
  if(!B.psych)return null;
  return tacPsychCan(B,q,k,f,c)},
 order(inc,B,q,k,f,c,quiet){
  if(!B.psych)return null;
  return tacPsychOrder(inc,B,q,k,f,c,quiet)},
 task(inc,B,q,k,cl,dt){
  if(!B.psych)return false;
  return tacPsychTask(inc,B,q,k,cl,dt)},
 outTask(inc,B,q,k,dt){
  if(!B.psych||k!=='guide')return false;
  return tacPsychTask(inc,B,q,k,null,dt)},
 outside(inc,B,q){
  if(B.psych)tacPsychOutside(inc,B,q)},
 ai(inc,B,free){
  if(B.psych)tacPsychAI(inc,B,free)},
 readyDone(B){
  if(!B.psych)return true; // 非精神急症案件不擋結案（回傳 false 會卡住所有其他案類）
  return!!B.psych.transported&&!B.sq.some(q=>q.down)},
 prog(B){
  const P=B.psych;if(!P)return null;
  if(P.transported)return 1;
  let p=.1;
  if(P.guidedAny)p+=.18;
  if(P.emo<=50||P.handedOver)p+=.24;
  if(P.assessed||P.handedOver)p+=.24;
  if(P.restrained||P.pat.state==='walking')p+=.16;
  return Math.min(.95,p)},
 done(B){
  const P=B.psych;if(!P)return undefined;
  const acc=P.accompanied&&P.accompanied.length?'（'+P.accompanied.join('、')+'陪同就醫）':'';
  if(P.resolution==='jump')return'精神急症處置失敗：患者在處置過程中情緒崩潰、衝動墜樓，已轉為重傷患後送（評鑑扣分）。';
  if(P.resolution==='selfharm')return'精神急症處置不理想：患者衝動自傷出血，經止血急救後擔架送醫（評鑑扣分）。';
  if(P.resolution==='voluntary')return'精神急症處置完成：成功降階與評估，患者自願配合登上救護車送醫'+acc+'（零約束）。';
  if(P.resolution==='rtf_restraint')return'精神急症處置完成：暴力昇階由警方壓制上銬交接後，救護組完成保護性約束送醫'+acc+'。';
  return'精神急症處置完成：完成醫療鑑別與強制就醫要件評估，保護性約束送醫'+acc+'。'},
 civ(inc,B,k){
  const P=B.psych;if(!P)return undefined;
  const loc=tacNm(B,P.pat.f,P.pat.c);
  if(k==='open')return['裡面在'+loc+'有一位情緒非常激動的人，'+(P.polArrived?'家屬跟警察已經在裡面了！':'家屬還在裡面，警察跟衛生局還沒到！'),'沒有失火也沒有瓦斯味，但裡面氣氛很緊張，好像快要衝突起來了。'];
  if(k==='who')return'患者在'+loc+'，旁邊還有 '+P.fams.length+' 位家屬'+(P.polArrived?'跟員警在場。':'（警方與衛生局尚未到場）。');
  if(k==='fire')return'沒有起火也沒冒煙，是情緒失控需要救護協助。';
  if(k==='gas')return'沒有危險物品或瓦斯味，主要是情緒與衝突風險。';
  if(k==='lock')return'門沒有鎖，救護人員可以直接進去溝通。';
  if(k==='layout')return'就在 '+loc+'，旁邊還有其他房間可以把家屬或圍觀者分開。';
  return''},
 hints(inc,B,add){
  if(B.psych)tacPsychHints(inc,B,add)},
 sideHTML(inc,B){
  return B.psych?tacPsychSideHTML(inc,B):''},
 rows(B,x){
  const P=B.psych;if(!P)return[];
  const out=[];
  if(P.pat&&P.pat.f===x.f&&P.pat.c===x.c){
   out.push(['精神急症患者','情緒 '+Math.round(P.emo)+' · 認知 '+Math.round(P.cog)+' · 暴力 '+Math.round(P.viol)])}
  const fs=P.fams.filter(f=>f.f===x.f&&f.c===x.c);
  if(fs.length)out.push(['現場家屬',fs.map(f=>f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）').join('、')]);
  const ps=P.pol.filter(p=>p.f===x.f&&p.c===x.c);
  if(ps.length)out.push(['自主警力',ps.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+'）').join('、')]);
  return out},
 overlay(g,G,B,vf,T){
  if(B.psych&&typeof tacPsychOverlay==='function')tacPsychOverlay(g,G,B,vf,T)}
});
