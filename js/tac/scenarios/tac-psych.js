// 戰術指揮：精神急症場景引擎（情緒溫度／認知功能／暴力傾向、三類家屬、自主警力、CIT 警消衛合作與 RTF 暴力昇階轉場）
'use strict';

const TAC_PSYCH_FAM_META={
 perpetrator:{nm:'施暴方',badge:'⚠ 高危施暴方',col:'#dc2626',
  lines:['這是我家務事，外人少管閒事！','敢報警妳試試看！不要拉我！','誰靠近我就打誰，不要多管閒事！','她自己愛頂嘴我才推她一下！','滾出去！這裡沒你們的事！']},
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
  outLines:['門口已實施人員管制，救護人員可安心作業。','外圍警戒正常，路過民眾請勿圍觀。','（無線電）門外戒護中，室內由救護組主導溝通。','已於出入口外戒備，若有突發衝突立即進場處置。']},
 escalate:{nm:'昇階員警',badge:'⚠ 昇階刺激',col:'#f97316',
  lines:['喂！冷靜一點，手給我放下來！','再大吼大叫我就要上銬強制帶走了！','站好別動！不要讓我重複第二次！','你是不是又沒吃藥？','鬧夠了沒？跟我們走！','再不配合我就直接壓制了喔！']},
 deesc:{nm:'CIT 員警',badge:'CIT 協助降階',col:'#38bdf8',
  lines:['放輕鬆，我們退後兩步，不逼你。','你有什麼委屈慢慢跟救護人員說，我們保護你安全。','我們不會上銬，只是想確定大家都平安。','我們都把裝備收好，慢慢談，不急。','你安全最重要，我就在旁邊陪你。'],
  walkLines:['我陪你一起走出去，外面很安全，放心。','慢慢走，我幫你擋開旁邊圍觀的人。','我們一起上救護車，有我在別擔心。']},
 hold:{nm:'牽制員警',badge:'牽制隔離',col:'#a78bfa',
  lines:['先生，我們到旁邊談，讓救護人員處理。','請你先站在這裡，不要再靠過去了。','冷靜下來，這裡由警方依法隔離處置！','麻煩先跟我在門外等，不要干擾救護作業。','一直唸只會幫倒忙刺激情緒，先跟我到旁邊冷靜一下。']}
};

const TAC_PSYCH_ORG=[
 {id:'hypoglycemia',nm:'低血糖譫妄',alsTxt:'指尖血糖 42 mg/dL（重度低血糖誘發躁動與意識混亂），已給氧並準備建立靜脈／補充葡萄糖！',blsTxt:'疑似低血糖誘發躁動與意識混亂，需緊急送醫處置！'},
 {id:'hypoxia',nm:'缺氧性躁動',alsTxt:'血氧 SpO₂ 85%、呼吸急促（低血氧誘發譫妄），已給予高濃度氧氣面罩！',blsTxt:'血氧偏低疑似缺氧性躁動，已給氧並需儘速送醫！'},
 {id:'trauma',nm:'疑似頭部外傷意識混亂',alsTxt:'額側擦挫傷且瞳孔反應稍遲緩（排除顱內出血前不可當作單純酒醉／精神疾病），需緊急送醫！',blsTxt:'發現頭部外傷痕跡合併認知混亂，需緊急送醫鑑別！'},
 {id:'delirium',nm:'物質／酒癮急性譫妄',alsTxt:'心跳 128/分、冒汗震顫、定向感喪失（急性譫妄／戒斷），需保護性約束送醫！',blsTxt:'心跳偏快、定向感混亂，疑似急性譫妄需送醫處置！'},
 {id:'overdose_med',nm:'鎮靜／安眠藥物過量',alsTxt:'呼吸速率 9 次/分、SpO₂ 91%、瞳孔縮小嗜睡，已維持呼吸道、給氧並收齊現場藥袋，須緊急送醫洗胃與解毒處置！',blsTxt:'疑似大量吞服藥物導致意識嗜睡與呼吸偏慢，已給氧並收齊藥袋，須緊急送醫！'},
 {id:'asthma_cardiac',nm:'真性心肺急症（氣喘／心因性胸痛）',alsTxt:'聽診雙側哮鳴音／12 導程心電圖出現缺血性 ST 變化，血氧 90%——屬真性急症絕不可當作過度換氣或裝病，須立即給氧送醫！',blsTxt:'血氧 90%、脈搏偏快且呼吸伴隨喘鳴，疑似真性氣喘或心因性胸痛，須立即送醫！'},
 {id:'dv_injury',nm:'家暴中重度外傷（疑腦震盪／撕裂傷）',alsTxt:'頭部腫脹伴頭暈噁心、前臂深部撕裂傷滲血，已完成加壓包紮並通報 113，須送醫進行影像檢查與驗傷！',blsTxt:'臉部與前臂明顯挫裂傷併頭暈不適，已止血包紮並通報 113，建議儘速送醫檢查驗傷！'}
];

function tacCitProf(k){
 return(typeof TAC_CIT_PROFILES!=='undefined'&&TAC_CIT_PROFILES[k])||{title:'精神急症態勢（CIT 警消衛）',patLbl:'精神急症患者',collab:'nurse',collabP:.58,polMode:'dispatch',canDecline:false}}

function tacPsychCollabMeta(h){
 const role=(h&&h.role)||'nurse';
 return(typeof TAC_COLLAB_META!=='undefined'&&TAC_COLLAB_META[role])||{nm:'衛生局公衛護理師',short:'衛生局公衛師',col:'#0d9488',bg:'rgba(17,94,89,.9)',fg:'#ccfbf1',car:true,waitWithPol:true,wait:[],assess:[],done:[]}}

function tacPsychPerp(P){return P&&P.dvMode?P.fams.find(f=>f.type==='perpetrator')||null:null}

function tacPsychPerpSafe(B,P){
 const perp=tacPsychPerp(P);if(!perp)return true;
 return!!(P.perpCuffed||perp.heldBy!=null||perp.isolated||tacPsychSameOrAdj(B,perp,P.pat)===0)}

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
 if(!P||!P.health||P.health.coDone||P.phase==='rtf'||P.doorLocked)return;
 const h=P.health,cm=tacPsychCollabMeta(h);
 h.f=P.pat.f;h.c=P.pat.c;h.coAssess=1;h.sayCd=4.5;
 const scNurse=(TAC_PSYCH_SCN[P.scn]||{}).nurse;
 h.speech=scNurse&&!h._coAnn?'我進來會同評估！'+scNurse:'我進來會同救護組一起評估現場狀況與送醫需求！';
 h.speechT=4.2;
 if(!h._coAnn){
  h._coAnn=1;
  radio(inc,h.nm,'收到，我進來'+tacNm(B,P.pat.f,P.pat.c)+'會同救護人員共同評估，確認是否需要送醫。');
  tacEvt(inc,B,'milestone',cm.nm+'進場會同評估')}}

// 反鎖房門：由患者自行解鎖開門（隔門勸導成功）
function tacPsychUnlockDoor(inc,B,P,byQ){
 if(!P||!P.doorLocked)return;
 P.doorLocked=0;P.doorUnlockedByTalk=1;
 for(const k of P.lockKeys||[]){B.lk.delete(k);B.cd.delete(k)}
 P.pat.speech='好…我相信你們，我把門鎖打開了…';P.pat.speechT=4;
 S.rep=Math.min(100,S.rep+.8);
 radio(inc,byQ?byQ.cs:'現場回報','【自行開門】經救護人員耐心隔門勸導，'+P.prof.patLbl+'情緒趨緩並主動解鎖開門（零財損，評鑑 +0.8）！請進屋接續降階與身體評估。');
 tacEvt(inc,B,'milestone','隔門勸導成功，當事人自行解鎖開門')}

// 反鎖房門：由救助／幫浦消防組破門進入
function tacPsychOnDoorBreak(inc,B,dk,q){
 const P=B.psych;if(!P||!P.doorLocked)return;
 if(P.lockKeys&&P.lockKeys.length&&!P.lockKeys.includes(dk))return;
 P.doorLocked=0;P.doorBreached=1;
 for(const k of P.lockKeys||[]){B.lk.delete(k);B.cd.delete(k)}
 if(P.unresponsive){
  P.pat.speech='（意識昏沉，無明顯回應…）';P.pat.speechT=4;
  radio(inc,q?q.cs:'現場回報','【破門成功】門鎖已破開！發現'+P.prof.patLbl+'倒臥屋內意識不清，請救護組立即入室執行「身體評估」與緊急送醫！');
  tacEvt(inc,B,'milestone','成功破門救治反鎖昏迷患者')}
 else if(P.emo>=55&&P.phase==='active'){
  P.emo=Math.min(100,P.emo+12);P.viol=Math.min(100,P.viol+14);
  P.pat.speech='你們幹嘛破門！全部退開不要進來！';P.pat.speechT=4.2;
  radio(inc,q?q.cs:'現場回報','【破門完成】門鎖已破開，但突發破門驚嚇清醒當事人（情緒升至 '+Math.round(P.emo)+'、暴力升至 '+Math.round(P.viol)+'），請救護組與警方立即穩控降階！');
  tacEvt(inc,B,'warn','破門驚嚇當事人，情緒與暴力短暫上升')}
 else{
  radio(inc,q?q.cs:'現場回報','【破門完成】反鎖房門已開通，請救護人員入室接續處置。');
  tacEvt(inc,B,'milestone','破門開通反鎖房門')}}

// 安全拒送／交由警方或校方接手結案（無須強制送醫之案類）
function tacPsychDecline(inc,B){
 const P=B.psych;if(!P||P.transported||P.phase==='rtf')return;
 if(!P.canDeclineNow){msg='本案臨床評估顯示必須送醫（具器質性急症、強制要件或強制送醫案類），不可簽具拒送！';return}
 if(P.doorLocked){msg='房門仍處於反鎖狀態，請先勸導開門或破門進入完成處置';return}
 if(!P.assessed){msg='請先完成「身體評估」排除器質性急症，才能確認是否可簽具拒送／現場交接';return}
 if(P.dvMode&&!tacPsychPerpSafe(B,P)){msg='施暴方尚未隔離！請先請警方牽制隔離施暴方確保受害方安全後再結案';return}
 if(P.emo>50){msg='當事人情緒溫度仍偏高（'+Math.round(P.emo)+'），請先降階至 50 以下再確認交接／拒送';return}
 P.transported=1;P.declined=1;P.resolution='decline';P.phase='done';
 P.pat.state='calm';
 B.resc=1;B.noTx=(B.noTx||0)+1;
 for(const q of B.sq)if(q.task==='deesc'||q.task==='assess'||q.task==='guide'||q.task==='restrain'){q.task='idle';q.tf=q.f;q.tc=q.c;q.wk=0;q.psychTgt=null}
 const desc=P.prof.declineDesc||'完成現場身體評估排除急症，簽具拒送結案';
 const eq=B.sq.find(q=>q.ty==='ems'&&!q.down);
 radio(inc,eq?eq.cs:'現場回報','【'+P.prof.declineLbl+'】'+desc+'（有效避免不必要送醫，評鑑 +1）！');
 tacEvt(inc,B,'milestone',P.prof.declineLbl);
 S.rep=Math.min(100,S.rep+1);
 msg='已完成【'+P.prof.declineLbl+'】安全結案'}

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

// 可執行言語降階／引導移動的人員編組（所有玩家可指揮之地面人力，含 11/16/71/救護等；雲梯／機器人／救生艇除外）
function tacPsychHumanSq(q){return!!(q&&!q.down&&q.ty!=='robot'&&q.ty!=='ladder'&&q.ty!=='boat')}

function tacPsychPickGuide(B,code){
 const P=B.psych;if(!P)return;
 const [kind,id]=String(code).split(':');
 if(kind==='decline'){
  const inc=S.inc.find(i=>i.id===TAC.id);
  if(inc)tacPsychDecline(inc,B);
  return}
 if(kind==='callpol'){
  const inc=S.inc.find(i=>i.id===TAC.id);
  if(inc&&inc.pol===0&&typeof callPol==='function'){
   callPol(inc);
   const withH=!!(P.healthPlan&&tacPsychCollabMeta(P.healthPlan).waitWithPol);
   msg=withH?'已轉報 110，警方與衛生局人員將同步趕赴現場':'已轉報 110，警方巡邏警網正趕赴現場支援'}
  return}
 if(kind==='hold'){tacPsychPickHold(B,id);return}
 let label='';
 if(kind==='pat'){label=P.prof.patLbl||'患者'}
 else if(kind==='fam'){
  const f=P.fams.find(x=>String(x.id)===String(id));if(!f)return;
  label=f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）'}
 else if(kind==='pol'){
  const p=P.pol.find(x=>String(x.id)===String(id));if(!p)return;
  label=p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].nm+'）'}
 else return;
 // 若目前選取的小組已是可執行引導的人員編組就保留，否則優先自動選取待命救護組或任一待命地面編組
 const curQ=B.sq.find(q=>q.u===TAC.sq);
 if(!tacPsychHumanSq(curQ)||curQ.task==='station'){
  const eq=B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task==='idle')
   ||B.sq.find(q=>tacPsychHumanSq(q)&&q.task==='idle')
   ||B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task!=='station')
   ||B.sq.find(q=>tacPsychHumanSq(q)&&q.task!=='station');
  if(eq){TAC.sq=eq.u;TAC.ms=[eq.u]}}
 TAC.ord='guide';
 TAC.guideTgt={kind,id,label};
 msg='已選定引導對象【'+label+'】，請點選目標房間或屋外安全區'}

// 側欄「派員警牽制」：自動挑一組沒在牽制的員警（優先昇階員警），由現場可指揮編組協調前往該名家屬／施暴方身旁
function tacPsychPickHold(B,famId){
 const P=B.psych,inc=S.inc.find(i=>i.id===TAC.id);if(!P||!inc)return;
 const f=P.fams.find(x=>String(x.id)===String(famId));if(!f)return;
 if(f.heldBy!=null){msg=f.nm+' 已有員警牽制中';return}
 const p=P.pol.find(x=>x.holdFam==null&&x.behavior==='escalate')||P.pol.find(x=>x.holdFam==null&&x.behavior==='watch')||P.pol.find(x=>x.holdFam==null);
 if(!p){msg='現場沒有可用員警（請先轉報 110 或待警方到場）';return}
 const curQ=B.sq.find(q=>q.u===TAC.sq);
 const eq=(tacPsychHumanSq(curQ)&&curQ.task!=='station'?curQ:null)
  ||B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task==='idle')
  ||B.sq.find(q=>tacPsychHumanSq(q)&&q.task==='idle')
  ||B.sq.find(q=>q.ty==='ems'&&!q.down&&q.task!=='station')
  ||B.sq.find(q=>tacPsychHumanSq(q)&&q.task!=='station');
 if(!eq){msg='需要一組現場可行動編組協調員警';return}
 eq._aiGuideTgt={kind:'pol',id:p.id,label:p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].nm+'）',holdFam:f.id};
 if(tacOrder(inc,eq,'guide',f.f,f.f<0?0:f.c))msg='已請 '+p.cs+' 前往牽制隔離'+f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）';
 TAC.ord=null;TAC.guideTgt=null}

function tacPsychInit(inc,B,T){
 const R=rng,N=B.L.N;
 const rooms=N.filter(n=>n.ty==='room'&&!n.court);
 const halls=N.filter(n=>n.ty==='hall'||n.ty==='stair');
 B.lk.clear();B.cd.clear();
 const isTrain7=inc.train===7;
 const prof=tacCitProf(inc.k);
 const rawTxt=String((inc.pm&&inc.pm.sc&&inc.pm.sc.join?inc.pm.sc.join(''):inc.pm&&inc.pm.sc)||'')+' '+String(inc.sc||'');
 const scn=isTrain7?'psychosis':tacPsychPickScn(rawTxt,R,inc.k);
 const sm=TAC_PSYCH_SCN[scn]||TAC_PSYCH_SCN.psychosis;
 // 本人來電的自殺危機：人在頂樓（最高樓層）靠窗／欄杆的空間
 const topCall=scn==='selfcall'&&B.F-(B.bf||0)>1;
 const pf=topCall?B.F-1:(B.bf||0);
 const winRooms=rooms.filter(n=>n.wins&&n.wins.length);
 const entSet=new Set((B.ents||[]).map(e=>e.c));
 const nonEntRooms=rooms.filter(n=>!entSet.has(n.c));
 const prefRooms=nonEntRooms.length?nonEntRooms:rooms;
 const patNode=(topCall&&winRooms.length?winRooms[Math.floor(R()*winRooms.length)]:null)||prefRooms[Math.min(prefRooms.length-1,Math.max(0,prefRooms.length>2?1:0))]||N[0];
 const patC=patNode.c;
 const pt0=tacPsychCellPt(B,pf,patC);

 // 反鎖房間／浴室偵測（不鎖建築出入口格與室外場）
 let doorLocked=0,unresponsive=0;
 const lockKeys=[],lockAdj=[];
 if(!isTrain7&&!B.out&&!entSet.has(patC)&&patNode&&patNode.nb&&patNode.nb.length){
  const wantLock=(prof.lockRe&&prof.lockRe.test(rawTxt))||(prof.lockP&&R()<prof.lockP);
  if(wantLock){
   doorLocked=1;
   for(const nb of patNode.nb){
    const dk=tacDK(B,pf,patC,nb);
    B.lk.add(dk);B.cd.add(dk);
    if(B.lkK)B.lkK.set(dk,'w');
    lockKeys.push(dk);
    if(B.L.N[nb]&&B.L.N[nb].ty!=='stair')lockAdj.push(nb)}
   if(!lockAdj.length)lockAdj.push(patNode.nb[0]);
   if(inc.k==='overdose'&&R()<.55)unresponsive=1}}

 // 決定個案臨床輪廓（自願配合型 / 認知低強制型 / 器質性急症型）
 let emo,cog,viol,organic=null,legalMet=false,selfHarm=false,harmOthers=false;
 if(isTrain7){
  emo=72;cog=64;viol=48;organic=null;legalMet=false;selfHarm=false;harmOthers=false;
 }else if(unresponsive){
  emo=28;cog=18;viol=0;
  organic=TAC_PSYCH_ORG.find(o=>o.id==='overdose_med')||TAC_PSYCH_ORG[0];
  legalMet=true;selfHarm=true;harmOthers=false;
 }else{
  const sp=sm.prof,rt=Math.max(.01,sp.vol+sp.legal+sp.org),roll=R()*rt;
  if(roll<sp.vol){
   emo=Math.round(62+R()*16);cog=Math.round(56+R()*22);viol=Math.round(36+R()*22);
   legalMet=false;
  }else if(roll<sp.vol+sp.legal){
   emo=Math.round(68+R()*14);cog=Math.round(22+R()*18);viol=Math.round(48+R()*22);
   legalMet=true;selfHarm=R()<.55;harmOthers=!selfHarm||R()<.45;
  }else{
   emo=Math.round(64+R()*16);cog=Math.round(26+R()*16);viol=Math.round(42+R()*20);
   const so=sm.orgId;
   organic=(so&&TAC_PSYCH_ORG.find(o=>o.id===so))||TAC_PSYCH_ORG[Math.floor(R()*TAC_PSYCH_ORG.length)];
   legalMet=!prof.dvMode&&inc.k!=='hypervent'&&inc.k!=='polfake';
   harmOthers=legalMet&&R()<.5;selfHarm=legalMet&&!harmOthers;
  }
  emo=Math.max(25,Math.min(92,emo+(sm.emo||0)));
  cog=Math.max(12,Math.min(90,cog+(sm.cog||0)));
  viol=Math.max(5,Math.min(80,viol+(sm.viol||0)));
  if(prof.dvMode){
   // 家暴案件：viol 代表施暴方對現場構成的暴力風險，受害者本身意識多清晰
   cog=Math.max(66,Math.min(90,cog+10));
   viol=Math.round(54+R()*22);
   legalMet=false;selfHarm=false;harmOthers=false}
  else if(inc.k==='hypervent'){viol=Math.min(22,viol);legalMet=false}
  else if(inc.k==='polfake'){viol=Math.min(35,viol);if(!organic)legalMet=false}
  else if(inc.k==='drunk'){if(!organic)legalMet=false}
  else if(sm.selfHarm&&legalMet){selfHarm=true}
 }

 const pat={
  f:pf,c:patC,vgx:pt0[0],vgy:pt0[1],ang:Math.PI/2,
  state:unresponsive?'unresponsive':'agitated',speech:'',speechT:0,sayCd:2.5,
  paceT:2,paceOx:0,paceOy:0,seed:11+Math.floor(R()*80),look:sm.look||{}
 };

 // 現場家屬／施暴方／關係人
 const fams=[];
 const adjCells=patNode.nb&&patNode.nb.length?patNode.nb:[patC];
 const nearC=lockAdj.length?lockAdj[0]:(adjCells[0]!==undefined?adjCells[0]:patC);
 const famNames=inc.k==='campus'?['家長（父）','家長（母）','導師','同學']
  :inc.k==='drunk'?['同行友人','店家老闆','路過民眾']
  :prof.dvMode?['施暴方（伴侶）','報案鄰居','家屬']
  :['兄長','母親','伴侶','父親','妹妹'];
 const addFam=(idx,type,fc,ox,oy,customNm)=>{
  const fn=B.L.N[fc],sp=fn?Math.max(1,Math.min(1.8,Math.min(fn.gw,fn.gh)*.75)):1;ox*=sp;oy*=sp;
  const fp=tacPsychCellPt(B,pf,fc);
  fams.push({
   id:idx,nm:customNm||famNames[idx%famNames.length],type,
   f:pf,c:fc,vgx:fp[0]+ox,vgy:fp[1]+oy,ang:Math.atan2(pt0[1]-(fp[1]+oy),pt0[0]-(fp[0]+ox)),
   ox,oy,isolated:0,heldBy:null,accompanying:0,boarded:0,driftT:0,driftAt:type==='perpetrator'?18+R()*10:22+R()*16,
   speech:'',speechT:0,sayCd:2+idx*2.2,seed:40+idx*19
  })};

 if(isTrain7){
  addFam(0,'hostile',patC,-.28,-.22);
  addFam(1,'agitate',patC,.28,-.18);
  addFam(2,'soothe',patC,-.22,.24);
 }else if(prof.dvMode){
  // 家暴案件：必有一名高危施暴方，若受害者反鎖房內則施暴方在門外拍門叫囂
  addFam(0,'perpetrator',doorLocked?nearC:patC,-.28,-.22,'施暴方（伴侶）');
  if(R()<.6)addFam(1,R()<.6?'soothe':'agitate',nearC,.26,.18,R()<.5?'報案鄰居':'同住家屬');
 }else if(inc.k==='polfake'||inc.k==='polesc'){
  // 警方留置／戒護案件：無家屬在場
 }else if(inc.k==='campus'){
  const cCnt=1+Math.floor(R()*2);
  for(let i=0;i<cCnt;i++){
   const ty=i===0?(R()<.55?'agitate':'hostile'):'soothe';
   const fc=doorLocked?nearC:(ty==='soothe'?patC:nearC);
   addFam(i,ty,fc,(i===0?-.25:.25),-.18,ty==='soothe'?'班導師':famNames[i%2])}
 }else if(inc.k==='hypervent'){
  const hCnt=Math.floor(R()*2)+1;
  for(let i=0;i<hCnt;i++){
   const ty=i===0?(R()<.55?'agitate':'soothe'):'soothe';
   addFam(i,ty,patC,(i===0?-.25:.25),.18,['伴侶','母親','同行友人'][i%3])}
 }else{
  const fmax=sm.famMax;
  const famCnt=fmax!==undefined?Math.floor(R()*(fmax+1)):1+Math.floor(R()*3);
  const pool=fmax!==undefined?['soothe']:['hostile','agitate','soothe'];
  for(let i=0;i<famCnt;i++){
   const ty=i===0?pool[Math.floor(R()*pool.length)]:pool[(i+Math.floor(R()*2))%pool.length];
   const fc=doorLocked?nearC:(ty==='soothe'?patC:(R()<.72?patC:nearC));
   const a=i*2.1+.6;
   addFam(i,ty,fc,Math.cos(a)*.27,Math.sin(a)*.23)}
 }

 // 自主警力（依案類 polMode：none 無警力 / present 已在場 / optional 可選呼叫 / dispatch 110同步到場）
 const polPlan=[];
 const polHomeC=halls.length?halls[0].c:nearC;
 const addPol=(idx,behavior,ff,fc,ox,oy,outSlot)=>{
  const pp=tacPsychCellPt(B,ff,fc,outSlot);
  polPlan.push({
   id:idx,cs:'巡邏警網 '+(idx+1),n:2,behavior,origBehavior:behavior,
   f:ff,c:ff<0?0:fc,vgx:pp[0]+ox,vgy:pp[1]+oy,ang:0,ox,oy,outSlot:outSlot||0,
   guided:0,holdFam:null,accompanying:0,boarded:0,speech:'',speechT:0,sayCd:behavior==='watch'?5:2.5
  })};

 if(prof.polMode==='none'){
  // 純救護案件（如過度換氣）：不配置警力
 }else if(isTrain7){
  addPol(0,'watch',-1,0,0,0,-.36);
  addPol(1,'escalate',pf,patC,.26,.22,0);
 }else if(prof.polMode==='present'){
  // 警方轉報案件（酒醉／拘束不適／戒護送醫）：警方已於現場
  if(inc.pol<2)inc.pol=2;
  const polCnt=inc.k==='polesc'||R()<.65?2:1;
  for(let i=0;i<polCnt;i++){
   const pr=R();
   const beh=i===0?(pr<.65?'watch':pr<.85?'deesc':'escalate'):(pr<.7?'watch':'deesc');
   const fc=i===0?(doorLocked?nearC:patC):polHomeC;
   addPol(i,beh,pf,fc,(i-.5)*.28,.22,0)}
 }else{
  // dispatch 或 optional
  const polCnt=prof.dvMode?2:(prof.polMode==='optional'?1:(R()<.62?2:1));
  let outPolN=0;
  for(let i=0;i<polCnt;i++){
   const pr=R();
   const beh=prof.polMode==='optional'?(pr<.65?'watch':'deesc')
    :prof.dvMode?(i===0?'watch':pr<.7?'watch':'deesc')
    :(pr<.62?'watch':pr<.82?'escalate':'deesc');
   const putOut=beh==='watch'&&(outPolN===0||R()<.55);
   if(putOut){
    const slot=outPolN===0?-.36:.36;outPolN++;
    addPol(i,beh,-1,0,0,0,slot)}
   else{
    const fc=doorLocked?nearC:(beh==='escalate'?patC:beh==='deesc'&&R()<.35?patC:polHomeC);
    addPol(i,beh,pf,fc,(i-.5)*.26,.2,0)}}
 }

 // 協同專業人員（依實務切換：衛生局公衛師 / 自殺防治訪視員 / 校護輔導老師 / 無）
 let healthPlan=null;
 const collabRole=isTrain7?'nurse':(prof.collab||'none');
 if(collabRole!=='none'&&(isTrain7||R()<(prof.collabP||0))){
  const cm=TAC_COLLAB_META[collabRole]||TAC_COLLAB_META.nurse;
  const waitNode=halls.find(x=>x.c!==patC)||rooms.find(x=>x.c!==patC)||null;
  const hf=cm.waitWithPol?(waitNode?pf:-1):(waitNode?pf:pf);
  const hc=hf<0?0:(waitNode?waitNode.c:nearC);
  const hSlot=.54;
  const hp=tacPsychCellPt(B,hf,hc,hf<0?hSlot:0);
  healthPlan={
   role:collabRole,nm:cm.nm,f:hf,c:hc,homeF:hf,homeC:hc,outSlot:hSlot,
   vgx:hp[0]+(hf<0?0:.22),vgy:hp[1]+(hf<0?0:-.18),ox:hf<0?0:.22,oy:hf<0?0:-.18,ang:0,
   coAssess:0,coDone:0,_coAnn:0,speech:'',speechT:0,sayCd:3.6
  }}

 // 門外市道已停放之警用車輛與衛生局公務車（校護已在校內不生成公務車；純救護不生成警車）
 const vehsPlan=[];
 if(polPlan.length){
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
 }
 if(healthPlan&&tacPsychCollabMeta(healthPlan).car){
  const civCols=['#e2e8f0','#cbd5e1','#94a3b8','#f8fafc'];
  vehsPlan.push({kind:'health',id:9,col:civCols[Math.floor(R()*civCols.length)]});
 }

 if(isTrain7&&inc.pol<2)inc.pol=2;
 const polHere=prof.polMode==='none'||prof.polMode==='present'||isTrain7||inc.pol>=2;
 const pol=polHere?polPlan:[];
 const health=healthPlan&&(!tacPsychCollabMeta(healthPlan).waitWithPol||polHere)?healthPlan:null;
 const vehs=polHere?vehsPlan:[];

 B.psych={
  emo,cog,viol,emo0:emo,cog0:cog,viol0:viol,
  scn,prof,incKind:inc.k,dvMode:!!prof.dvMode,
  organic,legalMet,selfHarm,harmOthers,
  wpn:isTrain7?'fists':(()=>{const w=sm.wpn||['fists'];return w[Math.floor(R()*w.length)]})(),
  doorLocked,lockKeys,lockAdj,unresponsive,doorUnlockedByTalk:0,doorBreached:0,triedTalkUnresp:0,
  perpCuffed:0,rtfTarget:'',canDeclineNow:0,reported113:0,declined:0,
  imp:0,impWarn:0,
  assessed:0,deescN:0,guidedAny:0,sootheMoved:0,
  escalated:0,cuffed:0,handedOver:0,
  restrained:0,transported:0,resolution:'',accompanied:[],
  phase:'active', // active | rtf | handover | injured | done
  pat,fams,pol,health,vehs,
  polArrived:polHere?1:0,polPlan,healthPlan,vehsPlan,
  isTrain7:isTrain7?1:0,
  lastWarnT:-99,outbreakGrace:isTrain7?6:3
 };

 B.of=pf;B.oc=patC;B.vtot=1;B.resc=0;

 const famSummary=fams.length?fams.map(f=>f.nm+'（'+TAC_PSYCH_FAM_META[f.type].nm+'）').join('、'):'無家屬在場';
 const polSummary=pol.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+(p.f<0?'・門外':'')+'）').join('、');
 const lockBrief=doorLocked?(unresponsive?' ⚠ 房門反鎖且屋內呼喚無回應，請派救助／消防組破門進入救治！':' 🔒 當事人反鎖在'+tacNm(B,pf,patC)+'內！可先由救護組隔門「言語降階」勸導自行開門，或由救助／幫浦組「破門」進入。'):'';
 const healthBrief=health?'；'+health.nm+'已在場待命會同評估':'';
 if(isTrain7){
  B.sc.brief='【CIT 警消衛聯合演訓】室內有一名急性情緒失控患者（'+tacNm(B,pf,patC)+'），家屬包含'+famSummary+'，警方'+polSummary+'與衛生局公衛護理師已會同到場！請善用「引導移動」隔離敵意／激化家屬與昇階員警（安撫家屬留身旁可隨同移動並陪同就醫），執行「言語降階」穩定情緒，啟動「身體評估」由衛生局公衛師入室會同判定是否送醫！';
 }else if(prof.dvMode){
  B.sc.brief='【家暴／親密關係衝突・'+tacNm(B,pf,patC)+'】現場為高風險施暴方與受害當事人對峙（施暴風險 '+viol+'）。'+(polHere?'警方'+polSummary+'已到場，請優先以「👮 牽制」或「引導移動」請警方隔離施暴方，再進房保護並評估受害方傷勢與 113 家暴通報！':'⚠ 110 警方尚未到場！缺乏警力隔離施暴方極易遭遷怒攻擊，請先轉報 110 並謹慎拉開安全距離！')+lockBrief;
 }else if(inc.k==='campus'){
  B.sc.brief='【校園情緒危機・'+tacNm(B,pf,patC)+'】'+sm.nm+'（情緒 '+emo+'、認知 '+cog+'）。現場'+famSummary+healthBrief+'（本案無衛生局公衛介入，視需要可呼叫 110）。請與校護／輔導老師協同降階並評估送醫或交由輔導室與家長接手！'+lockBrief;
 }else if(prof.polMode==='none'){
  B.sc.brief='【'+sm.nm+'・'+tacNm(B,pf,patC)+'】情緒溫度 '+emo+'、認知功能 '+cog+'（純救護處置，無須警衛介入）。請以救護組隔離激化旁人、執行「言語降階」引導放慢呼吸並做「身體評估」排除氣喘／心因性胸痛後決定送醫或簽具拒送！';
 }else{
  const waitHealth=healthPlan&&tacPsychCollabMeta(healthPlan).waitWithPol;
  B.sc.brief=sm.nm+'（'+tacNm(B,pf,patC)+'）：情緒溫度 '+emo+'、認知功能 '+cog+'、暴力傾向 '+viol+'。現場：'+famSummary+
   (polHere?(polSummary?'；警方：'+polSummary:'')+healthBrief:'；'+(prof.polMode==='optional'?'現場目前未通知警方（必要時可呼叫 110）':'⚠ 警方'+(waitHealth?'與衛生局':'')+'尚未到場，缺乏警力保護遇攻擊受傷風險大增'))+'。'+lockBrief;
 }
 return true}

// 警方（及須隨警同步抵達的衛生局人員）抵達現場
function tacPsychArrivePolHealth(inc,B){
 const P=B.psych;if(!P||P.polArrived)return;
 P.polArrived=1;
 P.pol=P.polPlan||[];
 const hadHealth=!!P.health;
 if(!P.health&&P.healthPlan)P.health=P.healthPlan;
 const newH=!hadHealth&&P.health?tacPsychCollabMeta(P.health):null;
 P.vehs=P.vehsPlan||[];
 const ent0=(B.ents&&B.ents.find(e=>e.side===B.arr))||(B.ents&&B.ents[0]);
 const entF=B.bf||0,entC=ent0&&ent0.c!==undefined?ent0.c:P.pat.c;
 if(P.phase==='rtf'&&B.rtf&&!B.rtf.cleared){
  if(newH&&P.health){P.health.coAssess=0;P.health.f=-1;P.health.c=0;P.health.speech='衝突昇階中，'+newH.short+'先於門外安全區待命！';P.health.speechT=4}
  const tgt=P.rtfTarget==='perp'&&tacPsychPerp(P)?tacPsychPerp(P):P.pat;
  let seq=B.rtf.polSeq||0;
  for(const op of P.pol){
   seq++;
   const sf=entF,sc2=entC,pp=tacPsychCellPt(B,sf,sc2);
   B.rtf.pol.push({
    id:seq,cs:op.cs,tier:'patrol',n:op.n||2,
    f:sf,c:sc2,vf:sf,vgx:pp[0],vgy:pp[1],
    ang:0,state:'advance',mt:.35,fireT:.6,tgtF:tgt.f,tgtC:tgt.c,tgtK:null,rtfQ:null,carry:0,cvh:.75,aidT:0,brT:0,srT:0,swT:0,blindT:0,supT:0
   })}
  B.rtf.polSeq=seq;B.rtf.wave=B.rtf.pol.length;B.rtf.waitPol=0;B.rtf.nextPolT=10;
  if(B.rtf.pol.length<2&&typeof tacRtfSpawnPol==='function')tacRtfSpawnPol(inc,B,'patrol',true);
  radio(inc,'警方指揮','警方巡邏警網'+(newH?'與'+newH.nm:'')+'已趕抵現場！員警立即衝入壓制'+(P.rtfTarget==='perp'?'施暴方':'失控當事人')+'上銬！');
  tacEvt(inc,B,'milestone','警力趕抵接手 RTF 壓制'+(newH?'（'+newH.short+'同步到場）':''))}
 else{
  const polSummary=P.pol.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+(p.f<0?'・門外':'')+'）').join('、');
  radio(inc,'警方指揮','警方'+polSummary+(newH?'與'+newH.nm:'')+'已抵達現場！'+(P.dvMode?'（請立即點右欄「👮 牽制」或引導員警隔離施暴方）':newH?'（啟動身體評估時'+newH.short+'將入室會同評估）':''));
  tacEvt(inc,B,'milestone','警方'+(newH?'與'+newH.nm:'')+'抵達現場')}}

function tacPsychEscalateRTF(inc,B,reason){
 const P=B.psych;if(!P||P.escalated)return;
 const perp=tacPsychPerp(P);
 const targetPerp=!!(P.dvMode&&perp&&!P.perpCuffed);
 P.escalated=1;P.phase='rtf';P.rtfTarget=targetPerp?'perp':'pat';
 if(!targetPerp){P.pat.state='violent';P.emo=Math.min(100,Math.max(P.emo,92))}
 P.viol=100;
 const tgtObj=targetPerp?perp:P.pat;
 if(P.doorLocked&&!targetPerp){
  for(const k of P.lockKeys||[]){B.lk.delete(k);B.cd.delete(k)}
  P.doorLocked=0}
 const pf=tgtObj.f,pc=tgtObj.c,pt=tacPsychCellPt(B,pf,pc);
 const N=B.L.N;
 const reachRooms=B.cells.filter(x=>x.ty==='room'&&!(N[x.c]&&N[x.c].court));

 // 動態建立 RTF 現場模式（警方全面接手壓制上銬）
 const threat={
  id:1,nm:targetPerp?'施暴方（暴力攻擊）':'失控患者（暴力攻擊）',f:pf,c:pc,vf:pf,vgx:tgtObj.vgx||pt[0],vgy:tgtObj.vgy||pt[1],
  ang:tgtObj.ang||0,hp:.52,state:'active',seen:1,seenBy:'contact',lkpF:pf,lkpC:pc,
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
 if(P.health){
  const cm=tacPsychCollabMeta(P.health);
  P.health.coAssess=0;P.health.f=-1;P.health.c=0;P.health.speech='衝突昇階，'+cm.short+'退往門外安全區！';P.health.speechT=3.5}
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

 // 室內的救護人員若與暴力目標同室（或無警力保護時處於相鄰空間），進行突發攻擊判定
 const emsG=typeof hqGearStats==='function'?hqGearStats().ems:null;
 const atkLbl=targetPerp?'施暴方':'患者';
 for(const q of B.sq){
  if(q.down||q.f<0)continue;
  const rel=tacPsychSameOrAdj(B,q,tgtObj);
  if(rel===2||(noPol&&rel===1)){
   const w=tacPsychWpn(P),vest=q.ty==='ems'&&!!(emsG&&emsG.stabVest);
   const baseHit=rel===2?(noPol?.88:.55):.42;
   const vestHitM=vest?(noPol?Math.min(1,emsG.stabHitMult*1.18):emsG.stabHitMult):1;
   const hitP=Math.min(.95,baseHit*w.hit*vestHitM);
   if(rng()<hitP){
    const baseDmg=rel===2?(noPol?.30+rng()*.18:.20+rng()*.14):(.18+rng()*.12);
    const dmg=baseDmg*w.dmg*(vest?w.vest:1)*(vest?emsG.stabDmgMult:1);
    q.hp=Math.max(P.isTrain7?.45:.12,q.hp-dmg);q.inj=1;
    const noPolTag=noPol?'（現場無警力保護！）':'';
    radio(inc,q.cs,vest
     ?atkLbl+'突然以'+w.nm+'攻擊'+noPolTag+'！防刺背心'+(w.blade?'擋下刀刃':'吸收部分衝擊')+'，隊員'+(q.hp<.45?'仍受傷':'僅輕微擦傷')+'，立即撤出'+(noPol?'等待警方到場！':'交由警方制伏！')
     :atkLbl+'突然以'+w.nm+'攻擊'+noPolTag+'！'+(q.ty==='ems'?'未配發防刺背心，':'')+'隊員遭'+(w.blade?'割傷':'擊傷')+'負傷，緊急撤出'+(noPol?'等待警方馳援！':'交由警方接手！'));
    tacEvt(inc,B,'danger',q.cs+' 遭'+atkLbl+'以'+w.nm+'攻擊負傷'+(noPol?'（無警力保護）':''));
    q.psyHitT=S.t+8;
    if(q.hp<.3&&typeof tacDown==='function'){tacDown(inc,B,q,'遭'+atkLbl+'以'+w.nm+'攻擊重傷');continue}}
   else{
    radio(inc,q.cs,vest
     ?atkLbl+'突發暴力行為！防刺背心有效防護，本組平安撤離熱區'+(noPol?'，等待 110 警方到場壓制！':'交由警方壓制上銬！')
     :atkLbl+'突發暴力行為！本組緊急拉開距離退往安全區'+(noPol?'，急待 110 警方到場接手！':'，由警方接手壓制！'))}}
  q.task='exit';q.tf=-1;q.tc=0;q.wk=0;q.psychTgt=null}

 if(noPol){
  radio(inc,'現場警告','【無警力保護・暴力爆發】'+(reason||atkLbl+'暴力傾向破表並出現攻擊行為')+'！現場缺乏警力保護、救護人員受傷風險大增，請全員撤離至屋外安全區等待 110 警力趕抵接手壓制！');
  tacEvt(inc,B,'danger','無警力保護下暴力爆發！急待 110 警方到場壓制',1)}
 else{
  radio(inc,'警方指揮','【暴力昇階・切換 RTF 控場模式】'+(reason||atkLbl+'暴力傾向破表並出現攻擊行為')+'！警方立即全面接手現場壓制上銬'+atkLbl+(targetPerp?'，排除威脅後救護組即可安全入室評估受害方！':'，救護人員請暫退安全區待警方交接後再行強制約束！'));
  tacEvt(inc,B,'danger',targetPerp?'施暴方暴力攻擊！警方接手切換 RTF 模式壓制上銬':'暴力爆發！警方接手切換 RTF 模式壓制上銬',1)}}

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
 // 警方到場時，巡邏警網與隨警同步之公衛人員抵達現場
 if(!P.polArrived&&P.prof.polMode!=='none'&&inc.pol>=2)tacPsychArrivePolHealth(inc,B);
 const pat=P.pat;
 // 現場已無可用救護組：自動向指揮中心請求增派救護車
 if(!B.sq.some(q=>q.ty==='ems'&&!q.down)){
  P.noEmsT=(P.noEmsT||0)+dt;
  if(P.noEmsT>15&&!(P.reqAmbT>S.t)&&!inc.train&&typeof tacReinf==='function'){
   P.reqAmbT=S.t+90;
   radio(inc,'現場回報','現場已無救護人員，當事人需評估與送醫，請求指揮中心增派救護車！');
   tacReinf(inc,B,'amb')}}
 else P.noEmsT=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

 // 若正處於 RTF 暴力昇階階段，交由 tacRtfStep 運行警方制伏；這裡只同步視覺座標
 if(P.phase==='rtf'){
  if(B.rtf&&B.rtf.threats&&B.rtf.threats[0]){
   const t=B.rtf.threats[0];
   const syncObj=P.rtfTarget==='perp'&&tacPsychPerp(P)?tacPsychPerp(P):pat;
   syncObj.f=t.f;syncObj.c=t.c;
   if(t.vgx!==undefined){syncObj.vgx=t.vgx;syncObj.vgy=t.vgy}}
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

 // 1) 計算環境對情緒溫度與暴力傾向的動態影響（昏迷反鎖患者不累積情緒與暴力）
 let dEmo=0,dViol=0;
 if(P.phase==='active'&&!P.unresponsive){
  const trM=P.isTrain7?.65:1;
  for(const f of P.fams){
   if(f.type==='perpetrator'&&P.perpCuffed)continue;
   const rel=tacPsychSameOrAdj(B,f,pat);
   if(f.type==='perpetrator'){
    if(rel>0){
     if(f.heldBy!=null){dEmo+=.12;dViol-=.35}
     else{
      const w=(rel===2?1.25:.68)*trM;
      dEmo+=1.05*w;dViol+=1.2*w}}
    else if(f.heldBy!=null){dViol-=.55}}
   else if(f.type==='hostile'&&rel>0){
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

  // 協同專業人員（衛生局／自殺防治／校護輔導師）在同層協助緩解
  if(P.health&&P.health.f===pat.f&&!P.doorLocked){
   dEmo-=.34;dViol-=.2}

  // 家暴案件：施暴方已上銬或安全隔離時，現場暴力風險自然大幅消退
  if(P.dvMode&&tacPsychPerpSafe(B,P)){dViol-=.7}

  // 過度圍逼懲罰：患者同室若超過 2 組人員且無正在降階，易造成壓迫
  const sqHere=B.sq.filter(q=>tacIn(q)&&!q.down&&q.f===pat.f&&(q.c===pat.c||(P.doorLocked&&P.lockAdj&&P.lockAdj.includes(q.c))));
  const sqInRoom=B.sq.filter(q=>tacIn(q)&&!q.down&&q.f===pat.f&&q.c===pat.c);
  if(!P.doorLocked&&sqInRoom.length>=2&&!sqInRoom.some(q=>q.task==='deesc')){
   dEmo+=.48*trM;dViol+=.4*trM}

  // 情緒溫度高時自然連動推升暴力傾向；情緒低時緩慢緩和暴力傾向
  if(!P.dvMode){
   if(P.emo>=82)dViol+=.62*trM;
   else if(P.emo>=70)dViol+=.25*trM;
   else if(P.emo<=42)dViol-=.55}
  else if(P.perpCuffed){dViol-=.8}

  // 正在進行言語降階（含隔門勸導）時，阻斷大部分自然惡化
  const activeDeesc=sqHere.some(q=>q.task==='deesc');
  if(activeDeesc&&dEmo>0)dEmo*=.3;
  if(activeDeesc&&dViol>0)dViol*=.25;

  P.emo=clamp(P.emo+dEmo*dt,5,100);
  const maxViol=P.dvMode&&P.perpCuffed?35:P.prof.polMode==='none'?38:100;
  P.viol=clamp(P.viol+dViol*dt,0,maxViol);
  // 認知功能受極端情緒微幅波動
  const targetCog=clamp(P.cog0-(P.emo>75?(P.emo-75)*.35:0)+(P.emo<40?4:0),10,95);
  P.cog+=(targetCog-P.cog)*Math.min(1,dt*.25);

  pat.state=P.emo<=42?'calm':'agitated';

  // 暴力傾向過高預警與爆發轉場至 RTF
  if(P.viol>=82&&S.t-P.lastWarnT>16){
   P.lastWarnT=S.t;
   radio(inc,'現場警告',P.dvMode
    ?'施暴方情緒與暴力風險已升至 '+Math.round(P.viol)+'！請立即以右欄「👮 牽制」或「引導移動」請警方隔離施暴方，否則即將爆發攻擊！'
    :'當事人暴力傾向已升至 '+Math.round(P.viol)+'！請立即以「引導移動」隔離敵意／激化家屬與昇階員警，並進行「言語降階」，否則警方將接手強制上銬！')}
  const bad=(TAC_PSYCH_SCN[P.scn]||{}).bad||'attack';
  // 衝動風險：自傷／本人來電／校園危機在情緒極高、被圍逼、員警刺激或安撫者被帶走時累積
  if(!P.isTrain7&&!P.dvMode&&(bad==='impulse'||(bad==='both'&&P.selfHarm))){
   const escNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,pat)>0);
   let dImp=P.emo>=85?1.5*(1+(sqInRoom.length>=2?.7:0)+(escNear?.6:0)+(P.sootheMoved?.5:0)):P.emo>=76?.45*(escNear||sqInRoom.length>=2?2:1):0;
   if(activeDeesc)dImp=-5;else if(P.emo<70)dImp-=2.4;
   P.imp=clamp((P.imp||0)+dImp*dt,0,100);
   if(P.imp>=60&&!P.impWarn){P.impWarn=1;
    radio(inc,'現場警告','當事人情緒崩潰、出現'+(pat.f>(B.bf||0)?'往窗邊／欄杆移動':'拿起利器比劃自己')+'的衝動徵兆（衝動風險 '+Math.round(P.imp)+'）！請立即派救護組「言語降階」、減少同室人員並讓安撫者留在身旁！');
    tacEvt(inc,B,'warn','當事人出現衝動自傷徵兆')}
   if(P.imp<35)P.impWarn=0;
   if(P.imp>=100){tacPsychImpulse(inc,B);return}}
  if(P.viol>=96){
   P.outbreakGrace-=dt;
   if(P.outbreakGrace<=0){
    if(bad==='impulse'&&!P.isTrain7&&!P.dvMode){tacPsychImpulse(inc,B);return}
    const w=tacPsychWpn(P);
    if(P.dvMode&&!P.perpCuffed){
     tacPsychEscalateRTF(inc,B,w.ico+' 施暴方徹底失控，'+(P.wpn==='fists'?'猛衝推打現場人員':'抓起'+w.nm+'攻擊受害方與救護人員'));return}
    tacPsychEscalateRTF(inc,B,w.ico+' 患者暴力傾向失控，'+(P.wpn==='fists'?'揮拳推撞現場人員':'抓起'+w.nm+'攻擊現場人員'));return}}
 }

 // 1b) 激化型家屬與未受牽制之施暴方，被口頭隔離後會再度靠回受害者／患者身邊
 if(P.phase==='active')for(const f of P.fams){
  if(f.type==='perpetrator'&&P.perpCuffed){f.driftT=0;continue}
  if((f.type!=='agitate'&&f.type!=='perpetrator')||f.heldBy!=null){f.driftT=0;continue}
  if(tacPsychSameOrAdj(B,f,pat)>0){f.driftT=0;continue}
  f.driftT+=dt;
  if(f.driftT<f.driftAt)continue;
  f.driftT=0;f.driftAt=f.type==='perpetrator'?18+rng()*10:24+rng()*14;
  const nb=(B.L.N[pat.c]&&B.L.N[pat.c].nb||[]).filter(c=>{const n=B.L.N[c];return n&&n.ty!=='stair'});
  const back=P.doorLocked?(P.lockAdj&&P.lockAdj[0]!==undefined?P.lockAdj[0]:pat.c):(nb.length&&rng()<.6?nb[Math.floor(rng()*nb.length)]:pat.c);
  f.f=pat.f;f.c=back;f.isolated=0;
  f.ox=(rng()-.5)*.5;f.oy=(rng()-.5)*.44;
  if(f.type==='perpetrator'){
   radio(inc,'現場警告','⚠ 施暴方不理會口頭勸離，又衝回'+tacNm(B,f.f,f.c)+'威嚇受害者！請點右欄「👮 牽制」請警方就近壓制隔離。');
   tacEvt(inc,B,'warn','施暴方再度逼近受害者')}
  else{
   radio(inc,'現場回報',f.nm+'（激化家屬）又跑回'+tacNm(B,f.f,f.c)+'想「開導」當事人，一直說教幫倒忙反而刺激情緒！可用「👮 牽制」讓員警就近看顧。');
   tacEvt(inc,B,'warn','激化家屬（'+f.nm+'）再度靠近當事人')}}
 // 牽制中的員警跟著家屬／施暴方移動
 for(const p of P.pol){
  if(p.holdFam==null)continue;
  const f=P.fams.find(x=>x.id===p.holdFam);
  if(!f||(f.type==='perpetrator'&&P.perpCuffed)){p.holdFam=null;continue}
  if(p.f!==f.f||p.c!==f.c){p.f=f.f;p.c=f.c;p.ox=(f.ox||0)+.2;p.oy=(f.oy||0)+.12}}

 // 2) 角色微幅移動、對話泡泡與視覺同步
 if(!P.unresponsive){
  pat.paceT-=dt;
  if(pat.paceT<=0){
   pat.paceT=pat.state==='calm'?4.5:1.6+rng()*1.4;
   const amp=pat.state==='calm'?.05:.22;
   pat.paceOx=(rng()-.5)*amp*2;pat.paceOy=(rng()-.5)*amp*2}
  const pBase=tacPsychCellPt(B,pat.f,pat.c);
  const ptx=pBase[0]+pat.paceOx,pty=pBase[1]+pat.paceOy;
  const pdx=ptx-pat.vgx,pdy=pty-pat.vgy;
  if(Math.hypot(pdx,pdy)>.01)pat.ang=Math.atan2(pdy,pdx);
  pat.vgx+=pdx*Math.min(1,dt*3.2);pat.vgy+=pdy*Math.min(1,dt*3.2)}

 if(pat.speechT>0)pat.speechT=Math.max(0,pat.speechT-dt);
 pat.sayCd-=dt;
 if(pat.sayCd<=0&&!P.unresponsive){
  pat.sayCd=6.5+rng()*4.5;
  const sc=TAC_PSYCH_SCN[P.scn]||TAC_PSYCH_SCN.psychosis;
  const confused=P.scn==='dementia'||P.scn==='diabetic'||P.scn==='drunk'||P.scn==='drunk_street'||P.scn==='overdose';
  const agiNear=P.fams.some(f=>f.type==='agitate'&&f.heldBy==null&&tacPsychSameOrAdj(B,f,pat)===2);
  const hosNear=P.fams.some(f=>(f.type==='hostile'||f.type==='perpetrator')&&!(f.type==='perpetrator'&&P.perpCuffed)&&f.heldBy==null&&tacPsychSameOrAdj(B,f,pat)===2);
  const escNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,pat)===2);
  const hasComp=tacPsychCompanions(B,P);
  const withFriendly=hasComp.fams.length+hasComp.pol.length>0;
  const hRole=P.health?P.health.role:'';
  const lines=P.doorLocked?(P.dvMode
    ?['門我鎖起來了！警察有把他隔開了我才敢開門…','他還在門外吼，我不敢開門！','救護人員，外面現在安全了嗎？']
    :['不要進來！我把門反鎖了，你們全部退後！','不要硬撞門！有話隔著門講就好…','我現在不想見任何人…讓我一個人靜一靜…'])
   :P.phase==='handover'?['不要拉我！手銬很緊…','我不是壞人…為什麼要銬我…','手好痛…放開我啦…']
   :P.health&&P.health.coAssess&&rng()<.45?(hRole==='school'
    ?['校護阿姨…老師…我不是故意的…','量血氧可以，但不要馬上叫我爸進來罵我…']
    :hRole==='suicide'
     ?['你是自殺防治中心的關懷員嗎…','你們真的不會笑我軟弱嗎…']
     :confused
      ?['你們要幫我量血壓喔…','頭好暈…不要太大力…','這是什麼夾在手指上的？']
      :['你是衛生局的護理師嗎…？','量一下血氧跟血糖可以，但不要隨便關我…','你們真的只是來幫忙評估的嗎…'])
   :escNear&&P.emo>=55&&rng()<.38?(confused
    ?['警察幹嘛這麼兇！我又沒偷東西！','叫那個大聲的出去！']
    :['警察不要靠近我！我又沒有犯罪！','你再兇我就真的不配合了！','叫警察退開，我只跟救護人員講！'])
   :agiNear&&P.emo>=50&&rng()<.45?(confused
    ?['不要一直在那邊唸了！我頭很痛！','你講的我都聽不懂啦，吵死了！']
    :['你根本不懂我有多痛苦！別再叫我「不要想那麼多」了！','什麼叫大驚小怪？！叫他閉嘴！','就是你每次都在說教，我才更崩潰！','不要再講大道理了，我如果能想開早就想開了！','叫他出去！我不想再聽他說「都是為我好」！'])
   :hosNear&&P.emo>=55&&rng()<.35?(P.dvMode
    ?['不要讓他靠近我！拜託請警察把他帶走！','他剛剛還打我，不要讓他待在這裡！']
    :confused?['你不要一直罵我啦！好吵！','不要兇我！']
    :['都是你在逼我！不要再罵了！','叫他走開，我一句都不想跟他吵！','每次都只會怪我，你們乾脆讓我走算了！'])
   :P.emo>=75?sc.hi.concat(confused||P.dvMode?[]:['不要再逼我了！你們全部退後！'])
   :P.emo>=45?sc.mid.concat(confused||P.dvMode?[]:['我腦袋很亂…先讓我喘口氣好不好…'])
   :sc.lo.concat(confused?(withFriendly?['有你在旁邊我比較不怕了…']:[]):(withFriendly?['謝謝你們願意聽我講…','有你在旁邊陪我，我安心多了…']:['謝謝你們沒有一直唸我…','好，我試著慢慢冷靜下來…']));
  pat.speech=lines[Math.floor(rng()*lines.length)];pat.speechT=3.4}

 // 家屬／施暴方位置平滑與對話
 let outFamSlot=0;
 for(const f of P.fams){
  if(f.boarded||(f.type==='perpetrator'&&P.perpCuffed))continue;
  const slot=f.f<0?(outFamSlot++%2===0?-.78:.78):0;
  const fb=tacPsychCellPt(B,f.f,f.c,slot);
  const tx=fb[0]+(f.f<0?0:(f.ox||0)),ty=fb[1]+(f.f<0?0:(f.oy||0));
  f.vgx+=(tx-f.vgx)*Math.min(1,dt*4.5);f.vgy+=(ty-f.vgy)*Math.min(1,dt*4.5);
  if(f.f===pat.f&&f.c===pat.c)f.ang=Math.atan2(pat.vgy-f.vgy,pat.vgx-f.vgx);
  if(f.speechT>0)f.speechT=Math.max(0,f.speechT-dt);
  f.sayCd-=dt;
  if(f.sayCd<=0&&(tacPsychSameOrAdj(B,f,pat)>0||f.type==='perpetrator')){
   f.sayCd=7.5+rng()*5;
   const scf=(TAC_PSYCH_SCN[P.scn]||{}).fam||{};
   const arr=f.heldBy!=null&&f.type==='perpetrator'?['警察不要推我！我沒動手了！','好啦我站在這裡行了吧！']
    :f.heldBy!=null&&f.type==='hostile'?['好啦…我不講了，你們處理。','我只是氣他不聽話…']
    :f.heldBy!=null&&f.type==='agitate'?['警察先生，我是在開導他欸，怎麼叫我出來…','好啦我不講了，我只是怕他想不開嘛…','我真的是為他好啊，現在怎麼說不得…']
    :(scf[f.type]||[]).concat(scf[f.type]||[],(TAC_PSYCH_FAM_META[f.type]||TAC_PSYCH_FAM_META.soothe).lines);
   if(arr.length){f.speech=arr[Math.floor(rng()*arr.length)];f.speechT=3.2}}}

 // 自主警力位置平滑與偶發提示
 for(const p of P.pol){
  if(p.boarded)continue;
  const pb=tacPsychCellPt(B,p.f,p.c,p.f<0?(p.outSlot||-.36):0),hf0=p.holdFam!=null&&P.fams.find(x=>x.id===p.holdFam);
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

 // 協同專業人員（衛生局公衛師／自殺防治訪視員／校護輔導老師）：平滑移動與狀態對話
 if(P.health){
  const h=P.health,cm=tacPsychCollabMeta(h);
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
   const lines=h.coAssess?(cm.assess||[]).concat(scN?[scN]:[])
    :h.coDone?(cm.done||[])
    :(cm.wait||[]).concat(scN?[scN]:[]);
   if(lines.length){h.speech=lines[Math.floor(rng()*lines.length)];h.speechT=3.6}}}}

function tacPsychCan(B,q,k,f,c){
 const P=B.psych;if(!P)return null;
 // 若已昇階 RTF 且尚未壓制完成，defer 'rtf' 給 sc6，其餘 CIT 處置暫時鎖定
 if(P.phase==='rtf'&&B.rtf&&!B.rtf.cleared){
  if(k==='rtf')return null;
  if(k==='deesc'||k==='assess'||k==='guide'||k==='restrain')return P.rtfTarget==='perp'?'施暴方正暴力攻擊，警方壓制上銬中；請退避安全區待警方控制施暴方後再入室保護受害方':'患者已暴力失控，警方正壓制上銬中；請退避安全區待警方控場交接後再行強制約束';
  return null}
 if(P.phase==='injured'&&(k==='deesc'||k==='assess'||k==='guide'||k==='restrain')){
  if(q.ty!=='ems')return'當事人已自傷出血，需由救護編組（91／95）攜帶急救器材執行「身體評估」止血急救';
  if(k!=='assess')return'當事人已自傷出血，請改以「身體評估」立即止血急救並擔架後送';
  if(f!==undefined&&(f!==P.pat.f||c!==P.pat.c))return'請點選當事人所在位置（'+tacNm(B,P.pat.f,P.pat.c)+'）';
  return P.bleedCtl?'已完成止血，正擔架後送':''}
 if(k==='deesc'||k==='assess'||k==='guide'||k==='restrain'){
  if(q.task==='station')return'駐守'+tacStnDef(q.stn).n+'，請先撤除站點';
  if(k==='assess'&&q.ty!=='ems')return'身體評估需使用血氧機、血糖機等救護器材，僅限救護編組（91／95）執行';
  if(k==='restrain'&&q.ty!=='ems')return'保護性強制約束需使用約束器材與擔架，僅限救護編組（91／95）執行';
  if((k==='deesc'||k==='guide')&&!tacPsychHumanSq(q))return'此指令需由人員編組執行（雲梯、機器人、救生艇除外）';
  if(P.transported)return P.declined?'本案已完成現場處置結案':'當事人已安全上救護車送醫';
  if(k==='guide'){
   if(f===undefined)return'';
   if(TAC.guideTgt){
    const obj=tacPsychGuideTarget(B,TAC.guideTgt);
    if(!obj)return'找不到指定的引導對象';
    if(TAC.guideTgt.kind==='pat'){
     if(P.doorLocked)return'房門仍處於反鎖狀態，無法引導當事人移動；請先隔門「言語降階」勸導開門或派消防組破門';
     if(f<0){
      if(P.escalated&&P.rtfTarget!=='perp')return'患者曾暴力失控且已由警方上銬，須改執行「強制約束」送醫';
      if(P.handedOver)return'患者已由警方上銬交接，須改執行「強制約束」送醫';
      if(!P.assessed)return'請先由救護組完成「身體評估」（醫療鑑別＋風險要件），再安排送醫';
      if(P.dvMode&&!tacPsychPerpSafe(B,P))return'施暴方尚未隔離！請先由警方牽制或隔離施暴方，再護送受害方離開';
      if(P.emo>45)return'當事人情緒溫度仍偏高（'+Math.round(P.emo)+'），請先以「言語降階」降至 45 以下';
      if(P.cog<45||P.legalMet)return'當事人認知功能不足（'+Math.round(P.cog)+'）或符強制就醫要件，無法自願配合，請改由救護組執行「強制約束」送醫'}}}
   return''}
  const onPat=f===undefined||(f===P.pat.f&&c===P.pat.c);
  const onLockAdj=f!==undefined&&P.doorLocked&&f===P.pat.f&&P.lockAdj&&P.lockAdj.includes(c);
  if(k==='deesc'){
   if(P.handedOver)return'患者已由警方上銬交接，請由救護組直接執行「強制約束」送醫';
   if(!onPat&&!onLockAdj)return P.doorLocked?'請點選反鎖房間（'+tacNm(B,P.pat.f,P.pat.c)+'）或門外相鄰空間執行隔門勸導':'請點選當事人所在位置（'+tacNm(B,P.pat.f,P.pat.c)+'）';
   return''}
  if(!onPat)return'請點選當事人所在位置（'+tacNm(B,P.pat.f,P.pat.c)+'）';
  if(P.doorLocked)return'房門反鎖中！請先在門外執行「言語降階」隔門勸導自行開門，或派救助（71）／幫浦（11）組「破門」進入';
  if(k==='assess'){
   if(P.assessed)return'已完成身體評估與送醫要件判定';
   if(P.dvMode&&!tacPsychPerpSafe(B,P)){
    const perp=tacPsychPerp(P);
    if(perp&&tacPsychSameOrAdj(B,perp,P.pat)===2)return'施暴方仍在受害者同室且未隔離！請先以右欄「👮 牽制」或「引導移動」隔離施暴方再進房評估'}
   if(!P.handedOver&&!P.unresponsive&&P.emo>58)return'當事人情緒溫度過高（'+Math.round(P.emo)+'），拒絕近身接觸；請先隔離干擾源並執行「言語降階」至 58 以下';
   return''}
  if(k==='restrain'){
   if(P.restrained)return'已完成強制約束，正搬運上車中';
   if(P.handedOver)return'';
   if(!P.assessed)return'請先完成「身體評估」確認醫療鑑別與強制就醫要件，再評估是否需強制約束';
   if(P.dvMode)return'家暴受害方意識清楚且非強制精神就醫對象，請以「引導移動」陪伴就醫或於右欄簽具拒送並完成 113 通報';
   if(P.cog>=45&&!P.legalMet)return'當事人認知功能充足（'+Math.round(P.cog)+'）且無須強制約束，請先降階後以「引導移動」陪伴自願上救護車'+(P.canDeclineNow?'，或於右欄執行【'+P.prof.declineLbl+'】':'');
   return''}}
 return null}

function tacPsychOrder(inc,B,q,k,f,c,quiet){
 const P=B.psych;if(!P)return null;
 if(k!=='deesc'&&k!=='assess'&&k!=='guide'&&k!=='restrain')return null;
 if(k==='guide'){
  const tgt=q._aiGuideTgt||TAC.guideTgt;
  if(!tgt){if(!quiet)msg='請先點選要引導的對象（當事人／家屬／員警）';return false}
  const obj=tacPsychGuideTarget(B,tgt);
  if(!obj){if(!quiet)msg='找不到指定對象';return false}
  if(tgt.kind==='pat'){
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
 q.prev=null;q.wk=0;q.task=k;
 if(k==='deesc'&&P.doorLocked&&P.lockAdj&&P.lockAdj.length){
  q.tf=P.pat.f;
  q.tc=P.lockAdj.includes(c)?c:P.lockAdj[0]}
 else{
  q.tf=P.pat.f;q.tc=P.pat.c}
 q.ent=q.f<0?tacBestEnt(B,q.side,q.tf,q.tc,false,q):null;
 if(k==='deesc')q.psychNeed=P.doorLocked?(P.unresponsive?3.2:(q.ty==='ems'?(q.als?5.5:7.2):7.8)):(q.ty==='ems'?(q.als?6.2:8.2):8.8);
 else if(k==='assess'){
  q.psychNeed=q.als?5.2:7.6;
  if(P.phase!=='injured'&&!P.doorLocked)tacPsychStartNurseAssess(inc,B,P)}
 else if(k==='restrain')q.psychNeed=(q.als?5.2:7.8)*(typeof hqGearStats==='function'&&hqGearStats().ems.stabVest?.86:1);
 const colNote=k==='assess'&&P.health&&P.phase!=='injured'&&!P.doorLocked?'（'+P.health.nm+'同步入室會同評估）':'';
 if(!quiet)radio(inc,q.cs,'收到，前往'+tacNm(B,q.tf,q.tc)+(k==='deesc'&&P.doorLocked?'隔門執行「言語降階」勸導開門':'對'+P.prof.patLbl+'執行「'+TAC_TASK[k]+'」')+colNote+'。');
 return true}

function tacPsychTask(inc,B,q,k,cl,dt){
 const P=B.psych;if(!P)return false;
 const emsG=typeof hqGearStats==='function'?hqGearStats().ems:null;
 const isEms=q.ty==='ems';
 const spdMult=isEms&&emsG?emsG.spdMult:1;

 if(k==='deesc'){
  const need=q.psychNeed||(isEms?(q.als?6.2:8.2):8.8);
  const roleM=isEms?(q.als?1.2:1):.85;
  // 隔門言語勸導（反鎖房門）
  if(P.doorLocked){
   const eff=roleM*spdMult;
   q.wk=(q.wk||0)+dt*eff;
   if(!P.unresponsive){
    const perpBad=P.dvMode&&!tacPsychPerpSafe(B,P);
    const m=perpBad?.45:1;
    P.emo=Math.max(18,P.emo-dt*(isEms?(q.als?4.6:3.4):2.9)*m);
    P.viol=Math.max(0,P.viol-dt*(isEms?(q.als?3.2:2.2):1.9)*m)}
   if(rng()<dt*.35)tacSay(q,'deesc');
   if(q.wk>=need){
    q.wk=0;P.deescN++;
    q.task='idle';q.tf=q.f;q.tc=q.c;
    if(P.unresponsive){
     P.triedTalkUnresp=1;
     radio(inc,q.cs,'⚠ 隔門反覆敲門呼喚皆毫無回應！屋內疑似意識不清或藥物過量昏迷，無法自行開門，請立即派救助（71）或幫浦（11）組執行「破門」進入救治！');
     tacEvt(inc,B,'warn','反鎖房門隔門呼喚無回應，急需消防組破門');
     return true}
    const perpBad=P.dvMode&&!tacPsychPerpSafe(B,P);
    P.emo=Math.max(15,P.emo-(isEms?(q.als?13:9):8)*(perpBad?.5:1.1));
    P.viol=Math.max(0,P.viol-(isEms?(q.als?11:8):7)*(perpBad?.5:1.1));
    if(perpBad){
     radio(inc,q.cs,'隔門勸導中，受害方表示外面施暴方尚未隔離仍不敢開門！請先請警方牽制隔離施暴方。')}
    else if(P.emo<=56||(P.deescN>=2&&P.emo<=65)){
     tacPsychUnlockDoor(inc,B,P,q)}
    else{
     radio(inc,q.cs,'完成一輪隔門勸導，屋內情緒降至 '+Math.round(P.emo)+'，已願意隔門對話！再接續一輪「言語降階」即可勸導自行解鎖開門（或急迫時由消防破門）。')}}
   return true}

  const hostileNear=P.fams.some(f=>(f.type==='hostile'||f.type==='agitate'||(f.type==='perpetrator'&&!P.perpCuffed))&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)===2);
  const polEscNear=P.pol.some(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)===2);
  const eff=(isEms?(q.als?1.25:1):.85)*spdMult*(hostileNear?.62:1)*(polEscNear?.58:1)*(P.health?1.12:1);
  q.wk=(q.wk||0)+dt*eff;
  P.emo=Math.max(12,P.emo-dt*(isEms?(q.als?5.2:3.8):3.2)*(hostileNear?.55:1)*(polEscNear?.5:1));
  P.viol=Math.max(0,P.viol-dt*(isEms?(q.als?3.8:2.7):2.3)*(hostileNear?.55:1)*(polEscNear?.5:1));
  if(rng()<dt*.35)tacSay(q,'deesc');
  if(q.wk>=need){
   q.wk=0;P.deescN++;
   const cleanBonus=!hostileNear&&!polEscNear?1.35:1;
   P.emo=Math.max(10,P.emo-(isEms?(q.als?14:10):8.5)*cleanBonus);
   P.viol=Math.max(0,P.viol-(isEms?(q.als?13:9):7.5)*cleanBonus);
   q.task='idle';q.tf=q.f;q.tc=q.c;
   radio(inc,q.cs,'完成一輪言語降階！'+P.prof.patLbl+'情緒溫度降至 '+Math.round(P.emo)+'、暴力傾向降至 '+Math.round(P.viol)+
    (hostileNear||polEscNear?'（現場仍有干擾源在同室，建議先隔離）':P.emo<=48&&!P.assessed?'，可由救護組接續執行「身體評估」。':'。'));
   if(P.emo<=40)tacEvt(inc,B,'milestone','言語降階成功，當事人情緒穩定')}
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
   // 反鎖破門後之昏迷藥物過量：立即呼吸道處置並擔架後送
   if(P.unresponsive){
    P.pat.state='restrained';P.restrained=1;
    P.assessReport={org:q.als?P.organic.alsTxt:P.organic.blsTxt,legal:'【緊急送醫】當事人意識不清併呼吸偏慢，已暢通呼吸道、給氧並收齊現場藥袋，立即擔架搬運緊急送醫！',nurse:'',byAls:!!q.als};
    q.psychCarry=1;q.carry=1;q.escort=0;q.task='exit';q.tf=-1;q.tc=0;
    radio(inc,q.cs,'身體評估完成！'+P.assessReport.org+' 立即擔架搬運緊急送醫！');
    tacEvt(inc,B,'milestone','完成昏迷過量患者評估，緊急擔架後送');
    return true}

   if(P.dvMode)P.reported113=1;
   let orgStr=P.organic?(q.als?P.organic.alsTxt:P.organic.blsTxt)
    :P.dvMode?'身體檢查為雙臂輕微瘀青擦傷、意識清晰、生命徵象穩定，已完成清創包紮與 113 家暴責任通報！'
    :P.incKind==='hypervent'?'血氧 99%、雙側呼吸音清澈、心電圖無缺血變化，排除氣喘與心因性胸痛，確認為單純情緒誘發過度換氣！'
    :P.incKind==='polfake'?'血氧 99%、心電圖竇性心律正常、無呼吸喘鳴或壓痛異常，排除真性胸痛與心肺急症！'
    :P.incKind==='drunk'?'血氧 98%、血糖正常、雙側瞳孔等大無頭部外傷痕跡，為單純急性酒醉。'
    :P.incKind==='campus'?'血氧 99%、呼吸與脈搏趨穩、無明顯自傷裂傷與生理急症，研判為急性校園情緒危機。'
    :'生命徵象、血氧（98%）、指尖血糖（104 mg/dL）均正常，初步排除急性低血糖／缺氧／頭部外傷，研判為急性精神急症。';

   let fixStr='';
   if(P.organic&&(P.organic.id==='hypoglycemia'||P.organic.id==='hypoxia')){
    P.cog=Math.min(85,P.cog+38);P.cog0=Math.max(P.cog0,P.cog);P.emo=Math.max(10,P.emo-16);P.viol=Math.max(0,P.viol-18);
    P.legalMet=false;P.selfHarm=false;P.harmOthers=false;P.reversed=1;
    fixStr=P.organic.id==='hypoglycemia'
     ?(q.als?'已靜脈推注 50% 葡萄糖，':'已給予口服葡萄糖凝膠，')+'數分鐘後意識轉清、躁動明顯緩解，改為陪同自願就醫。'
     :'持續高流量給氧後血氧回升、躁動緩解，改為陪同自願就醫。'}

   P.canDeclineNow=!!(P.prof.canDecline&&!P.organic&&!P.legalMet&&!P.prof.mustTx);

   let legalStr='';
   if(fixStr){
    legalStr='【送醫判定】病因為可逆的器質性急症，已處置改善，情緒穩定後請以「引導移動」陪同自願上救護車。'}
   else if(P.organic){
    legalStr='【緊急送醫】檢出器質性急症／中重度外傷（'+P.organic.nm+'），必須送醫不可拒送！'+(P.legalMet||P.cog<45?'請執行「強制約束」擔架送醫。':'請以「引導移動」陪伴上救護車送醫。')}
   else if(P.canDeclineNow){
    legalStr='【結案選項】排除生理急症且無強制就醫要件！可於情緒穩定後點右欄「✅ '+P.prof.declineLbl+'」結案，或以「引導移動」陪同自願送醫。'}
   else if(P.legalMet){
    legalStr='【強制就醫要件：符合】具'+(P.selfHarm&&P.harmOthers?'自傷及傷人之虞':P.selfHarm?'自傷之虞':'傷人之虞')+'，且認知功能偏低（'+Math.round(P.cog)+'），建議執行「強制約束」安全送醫。'}
   else{
    legalStr='【送醫要件：自願就醫】認知功能尚足（'+Math.round(P.cog)+'），情緒穩定後請以「引導移動」陪伴'+P.prof.patLbl+'自願步出上救護車！'}

   let nurseStr='';
   if(P.health){
    const cm=tacPsychCollabMeta(P.health);
    P.health.coAssess=0;P.health.coDone=1;P.health.sayCd=7;
    if(P.health.role==='school'){
     if(P.organic||P.legalMet){
      nurseStr='【校護／輔導室聯合判定】檢出高風險自傷或生理急症，已緊急通知家長與導師至急診會合，請救護組協助送醫！';
      P.health.speech='已通知家長前往急診會合，請救護組安全護送就醫！'}
     else{
      nurseStr='【校護／輔導室聯合判定】學生情緒趨緩且無明顯外傷，可依意願送醫評估，或點右欄「交由輔導室與家長接手」安全結案！';
      P.health.speech='學生平穩多了，可交由輔導室與家長接手照護，或陪同就醫！'}}
    else if(P.reversed){
     nurseStr='【'+cm.short+'會同判定】確認屬可逆器質性急症非單純精神發作，處置後已改善，協調陪同自願就醫追蹤。';
     P.health.speech='確認是身體急症不是單純發作，我們陪同自願送醫！'}
    else if(P.legalMet){
     nurseStr='【'+cm.short+'會同判定】綜合病史與現場高風險，符合強制護送就醫要件，已通報指定責任醫院急診收治！';
     P.health.speech='會同判定須強制送醫，已通知責任醫院急診接手！'}
    else{
     nurseStr='【'+cm.short+'會同判定】個案仍具溝通與病識感，無須強制約束，建議溫和勸導並安排自願就醫！';
     P.health.speech='會同評估可自願就醫，已聯繫責任醫院，請陪伴步出上車！'}
    P.health.speechT=4.5}
   P.assessReport={org:orgStr+(fixStr?' '+fixStr:''),legal:legalStr,nurse:nurseStr,byAls:!!q.als};
   radio(inc,q.cs,'身體評估完成'+(P.health?'（'+P.health.nm+'會同）':'')+'！'+P.assessReport.org+' '+P.assessReport.legal+(nurseStr?' '+nurseStr:''));
   tacEvt(inc,B,'milestone','完成身體評估'+(P.dvMode?'（含 113 家暴通報）':P.health?'（'+P.health.nm+'會同判定）':'（醫療鑑別＋風險要件）'))}
  return true}

 if(k==='guide'){
  const gt=q.psychTgt;
  if(!gt){q.task='idle';return true}
  const obj=tacPsychGuideTarget(B,gt);
  if(!obj){q.task='idle';q.psychTgt=null;return true}
  const need=q.psychNeed||2.4;
  q.wk=(q.wk||0)+dt*(isEms?(q.als?1.15:1)*spdMult:1);
  if(rng()<dt*.4)tacSay(q,'guide');
  if(q.wk>=need){
   q.wk=0;
   const df=gt.destF,dc=gt.destC;
   P.guidedAny=1;
   if(gt.kind==='fam'){
    // 家暴無警力時直接試圖引導高危施暴方可能觸發激烈反抗
    if(obj.type==='perpetrator'&&obj.heldBy==null&&(!P.polArrived||!P.pol.length)&&P.viol>=75&&rng()<.55){
     q.task='exit';q.tf=-1;q.tc=0;q.psychTgt=null;
     tacPsychEscalateRTF(inc,B,'無警力戒護下直接勸離高危施暴方遭暴力反抗攻擊');
     return true}
    obj.f=df;obj.c=dc;
    const away=df<0||tacPsychSameOrAdj(B,obj,P.pat)===0;
    obj.isolated=away?1:0;
    if(obj.type==='soothe'&&away){
     P.sootheMoved=1;P.emo=Math.min(100,P.emo+12);P.viol=Math.min(100,P.viol+8);
     radio(inc,q.cs,'已將安撫型家屬（'+obj.nm+'）帶離身旁，當事人失去安全感、情緒反升至 '+Math.round(P.emo)+'！建議讓安撫者留守身旁。')}
    else if(obj.type==='perpetrator'){
     if(away){P.emo=Math.max(10,P.emo-12);P.viol=Math.max(10,P.viol-22)}
     radio(inc,q.cs,'已暫時口頭勸離施暴方至'+(df<0?'屋外安全區':tacNm(B,df,dc))+(away?'，但若無員警牽制仍可能再度衝回，建議點右欄「👮 牽制」！':'。'));
     if(away)tacEvt(inc,B,'milestone','成功拉開施暴方與受害者距離')}
    else{
     P.emo=Math.max(10,P.emo-(away&&obj.type!=='soothe'?7:0));
     P.viol=Math.max(0,P.viol-(away&&obj.type!=='soothe'?6:0));
     radio(inc,q.cs,'已順利引導'+obj.nm+'（'+TAC_PSYCH_FAM_META[obj.type].nm+'）移至'+(df<0?'屋外安全區':tacNm(B,df,dc))+(away&&obj.type!=='soothe'?'，干擾源已隔離！':'。'));
     if(away&&obj.type!=='soothe')tacEvt(inc,B,'milestone','成功引導隔離干擾家屬（'+obj.nm+'）')}
    q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}
   else if(gt.kind==='pol'){
    obj.f=df;obj.c=dc;obj.guided=1;
    const wasEsc=obj.behavior==='escalate';
    const holdF=(gt.holdFam!=null&&P.fams.find(x=>x.id===gt.holdFam&&x.heldBy==null&&!(x.type==='perpetrator'&&P.perpCuffed)))
     ||P.fams.find(x=>(x.type==='perpetrator'||x.type==='agitate'||x.type==='hostile')&&!(x.type==='perpetrator'&&P.perpCuffed)&&x.heldBy==null&&x.f===df&&(df<0||x.c===dc));
    if(holdF){
     if(obj.holdFam!=null){const of=P.fams.find(x=>x.id===obj.holdFam);if(of)of.heldBy=null}
     obj.holdFam=holdF.id;holdF.heldBy=obj.id;obj.behavior='hold';obj.speech='';obj.speechT=0;obj.sayCd=2;
     obj.f=holdF.f;obj.c=holdF.c;obj.ox=(holdF.ox||0)+.2;obj.oy=(holdF.oy||0)+.12;
     if(wasEsc){P.emo=Math.max(10,P.emo-6);P.viol=Math.max(0,P.viol-7)}
     if(holdF.type==='perpetrator'){
      P.emo=Math.max(10,P.emo-12);P.viol=Math.max(8,P.viol-28);
      radio(inc,obj.cs,'收到！警方已依法牽制隔離施暴方（'+holdF.nm+'），受害當事人安全無虞，救護組可安心進房評估傷勢與通報 113！');
      tacEvt(inc,B,'milestone','警方成功牽制隔離家暴施暴方')}
     else{
      P.emo=Math.max(10,P.emo-4);
      radio(inc,obj.cs,'收到，由本組就近牽制'+holdF.nm+'（'+TAC_PSYCH_FAM_META[holdF.type].nm+'），不讓他再靠近或刺激當事人。');
      tacEvt(inc,B,'milestone','員警牽制'+TAC_PSYCH_FAM_META[holdF.type].nm+'（'+holdF.nm+'）')}
     q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null;return true}
    if(obj.holdFam!=null){const of=P.fams.find(x=>x.id===obj.holdFam);if(of)of.heldBy=null;obj.holdFam=null;obj.behavior='watch'}
    if(wasEsc&&(df<0||tacPsychSameOrAdj(B,obj,P.pat)===0)){
     obj.behavior='watch';P.emo=Math.max(10,P.emo-8);P.viol=Math.max(0,P.viol-9);
     radio(inc,q.cs,'已協調引導 '+obj.cs+' 退至'+(df<0?'屋外外圍':tacNm(B,df,dc))+'警戒，停止言語刺激，由救護人員主導溝通！');
     tacEvt(inc,B,'milestone','成功協調引導昇階員警退居外圍警戒')}
    else if(obj.behavior==='deesc'&&df===P.pat.f&&dc===P.pat.c){
     obj.speech='我就在旁邊陪你，放輕鬆。';obj.speechT=3.5;
     radio(inc,q.cs,'已協調 '+obj.cs+'（CIT 員警）進駐身旁協助降階，引導移動或送醫時將同步陪同！')}
    else{
     radio(inc,q.cs,'已協調 '+obj.cs+' 調整警戒位置至'+(df<0?'屋外門外警戒區':tacNm(B,df,dc))+'。')}
    q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}
   else if(gt.kind==='pat'){
    const comp=tacPsychCompanions(B,P);
    const compNames=[];
    if(df<0){
     for(const cf of comp.fams){cf.accompanying=1;cf.speech='我陪你一起去醫院，別怕。';cf.speechT=4;cf.sayCd=5;compNames.push(cf.nm+'（安撫家屬）')}
     for(const cp of comp.pol){cp.accompanying=1;cp.speech='我陪你一起走出去上救護車，放心。';cp.speechT=4;cp.sayCd=5;compNames.push(cp.cs+'（CIT 員警）')}
     if(compNames.length){P.pat.speech='有你陪我去醫院，我比較安心了…';P.pat.speechT=4}
     P.pat.state='walking';
     q.psychCarry=1;q.carry=1;q.escort=1;q.task='exit';q.tf=-1;q.tc=0;q.psychTgt=null;
     radio(inc,q.cs,P.prof.patLbl+'同意自願配合就醫！正溫和陪伴步出前往救護車送醫'+(compNames.length?'，'+compNames.join('、')+'同步隨行並陪同就醫！':'。'))}
    else{
     obj.f=df;obj.c=dc;
     for(const cf of comp.fams){cf.f=df;cf.c=dc;cf.isolated=0;cf.speech='我跟你一起過去，別擔心。';cf.speechT=3.6;compNames.push(cf.nm+'（安撫家屬）')}
     for(const cp of comp.pol){cp.f=df;cp.c=dc;cp.speech='我們一起移步過去，放輕鬆。';cp.speechT=3.6;compNames.push(cp.cs+'（CIT 員警）')}
     if(compNames.length){P.emo=Math.max(10,P.emo-3);P.pat.speech='好，你跟我一起過去…';P.pat.speechT=3.2}
     radio(inc,q.cs,'已引導'+P.prof.patLbl+'移步至'+tacNm(B,df,dc)+'較安靜空間'+(compNames.length?'，身旁的'+compNames.join('、')+'同步隨行陪伴！':'。'));
     q.task='idle';q.tf=q.f;q.tc=q.c;q.psychTgt=null}}}
  return true}

 if(k==='restrain'){
  const need=q.psychNeed||6.5;
  q.wk=(q.wk||0)+dt*(q.als?1.2:1)*spdMult;
  if(rng()<dt*.4)tacSay(q,'restrain');
  if(!P.handedOver&&P.emo>62&&!q._resChk&&q.wk>need*.45){
   q._resChk=1;
   const noPol=P.prof.polMode!=='none'&&(!P.polArrived||!P.pol.length||inc.pol<2);
   if(P.viol>=(noPol?58:72)&&rng()<(noPol?.72:.55)){
    q.wk=0;q.task='exit';q.tf=-1;q.tc=0;
    tacPsychEscalateRTF(inc,B,noPol?'無警力戒護下強行約束引發激烈暴力反抗':'未充分降階即強行約束引發激烈暴力反抗');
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
   radio(inc,q.cs,'保護性強制約束完成（確認呼吸道與末梢循環正常），擔架搬運'+P.prof.patLbl+'前往救護車送醫'+(compNames.length?'，'+compNames.join('、')+'同步陪同就醫！':'！'));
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
 P.resolution=P.phase==='injured'||P.bleedCtl?'selfharm':P.unresponsive?'overdose':P.escalated&&P.rtfTarget!=='perp'?'rtf_restraint':P.restrained?'restraint':'voluntary';
 P.phase='done';
 B.resc=1;B.tx=1;
 const accTxt=acc.length?'（'+acc.join('、')+'隨車陪同就醫）':'';
 const desc=P.resolution==='selfharm'?'自傷患者止血後擔架送醫，已通知醫院急診與精神科會診。'
  :P.resolution==='overdose'?'反鎖破門救出之疑似藥物過量患者已維持呼吸道並緊急送醫！'
  :P.resolution==='voluntary'
   ?P.prof.patLbl+'情緒平穩自願登上救護車送醫'+(P.reported113?'（已完成 113 家暴通報）':'')+accTxt+'（零約束、高評鑑表現）！'
   :P.resolution==='rtf_restraint'
    ?'警方壓制交接後，救護人員順利完成保護性約束並安全送醫'+accTxt+'！'
    :'經完整醫療鑑別與要件評估，救護人員完成保護性約束並安全擔架送醫'+accTxt+'！';
 radio(inc,q.cs,desc);
 tacEvt(inc,B,'victim',P.prof.patLbl+'已安全登上救護車送醫'+accTxt);
 if(P.resolution==='voluntary'&&!P.sootheMoved)S.rep=Math.min(100,S.rep+(acc.length?1.5:1))}

function tacPsychAI(inc,B,free){
 const P=B.psych;if(!P||P.transported||P.phase==='rtf')return;
 if(!P.polArrived&&inc.pol===0&&(P.prof.polMode==='dispatch'||(P.prof.polMode==='optional'&&P.viol>=72))&&typeof callPol==='function')callPol(inc);
 // 反鎖昏迷或隔門無回應：由救助／幫浦組破門（無消防車時自動請援）
 if(P.doorLocked&&(P.unresponsive||P.triedTalkUnresp)){
  const fq=free.find(q=>q.ty!=='ems'&&q.ty!=='ladder'&&q.ty!=='robot'&&q.ty!=='boat'&&!q.down);
  if(fq&&!B.sq.some(q=>q.task==='force')){tacOrder(inc,fq,'force',P.pat.f,P.pat.c,1);return}
  if(!B.sq.some(q=>q.ty!=='ems'&&q.ty!=='ladder'&&!q.down)&&!(P.reqForceT>S.t)&&!inc.train&&typeof tacReinf==='function'){
   P.reqForceT=S.t+90;tacReinf(inc,B,'resc')}}
 const eq=free.find(q=>q.ty==='ems'&&!q.down);
 const hq=eq||free.find(q=>tacPsychHumanSq(q)&&q.task!=='station');
 if(!hq)return;
 if(P.phase==='injured'){if(eq&&!P.bleedCtl&&!B.sq.some(q=>q.task==='assess'))tacOrder(inc,eq,'assess',P.pat.f,P.pat.c,1);return}
 // 家暴施暴方優先由警方牽制或隔離（所有地面人員皆可協助協調）
 if(P.dvMode&&!tacPsychPerpSafe(B,P)){
  const perp=tacPsychPerp(P);
  const freePol=P.pol.find(p=>p.holdFam==null);
  if(perp&&freePol&&!B.sq.some(q=>q.task==='guide'&&q.psychTgt&&q.psychTgt.kind==='pol')){
   hq._aiGuideTgt={kind:'pol',id:freePol.id,label:freePol.cs,holdFam:perp.id};
   tacOrder(inc,hq,'guide',perp.f,perp.f<0?0:perp.c,1);return}
  if(perp&&perp.heldBy==null&&P.polArrived){
   hq._aiGuideTgt={kind:'fam',id:perp.id,label:perp.nm};
   tacOrder(inc,hq,'guide',-1,0,1);return}}
 // 反鎖房門：先隔門言語勸導
 if(P.doorLocked){
  if(!P.triedTalkUnresp&&!B.sq.some(q=>q.task==='deesc')){
   const ac=P.lockAdj&&P.lockAdj.length?P.lockAdj[0]:P.pat.c;
   tacOrder(inc,hq,'deesc',P.pat.f,ac,1)}
  return}
 // 1. 優先隔離同室的敵意家屬、激化家屬或昇階員警（各編組皆可執行引導）
 const badFam=P.fams.find(f=>(f.type==='hostile'||f.type==='agitate')&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)>0);
 if(badFam){
  hq._aiGuideTgt={kind:'fam',id:badFam.id,label:badFam.nm+'（'+TAC_PSYCH_FAM_META[badFam.type].nm+'）'};
  tacOrder(inc,hq,'guide',-1,0,1);return}
 const looseAgi=P.fams.find(f=>f.type==='agitate'&&f.heldBy==null);
 const freePol=P.pol.find(p=>p.holdFam==null&&p.behavior==='escalate')||P.pol.find(p=>p.holdFam==null&&p.behavior==='watch')||P.pol.find(p=>p.holdFam==null);
 if(looseAgi&&freePol&&!B.sq.some(q=>q.task==='guide'&&q.psychTgt&&q.psychTgt.kind==='pol')){
  hq._aiGuideTgt={kind:'pol',id:freePol.id,label:freePol.cs,holdFam:looseAgi.id};
  tacOrder(inc,hq,'guide',looseAgi.f,looseAgi.f<0?0:looseAgi.c,1);return}
 const badPol=P.pol.find(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)>0);
 if(badPol){
  hq._aiGuideTgt={kind:'pol',id:badPol.id,label:badPol.cs+'（昇階員警）'};
  tacOrder(inc,hq,'guide',-1,0,1);return}
 // 2. 若已由警方上銬交接，直接由救護組強制約束
 if(P.handedOver){if(eq)tacOrder(inc,eq,'restrain',P.pat.f,P.pat.c,1);return}
 // 3. 情緒偏高先言語降階（各編組皆可協助降階）
 if(!P.unresponsive&&P.emo>45){
  if(!B.sq.some(q=>q.task==='deesc'))tacOrder(inc,hq,'deesc',P.pat.f,P.pat.c,1);
  return}
 // 4. 未評估先身體評估（僅限救護組）
 if(!P.assessed){if(eq)tacOrder(inc,eq,'assess',P.pat.f,P.pat.c,1);return}
 // 5. 可現場安全結案（拒送／交警／校方接手）時自動結案
 if(P.canDeclineNow&&P.emo<=50&&(!P.dvMode||tacPsychPerpSafe(B,P))){
  tacPsychDecline(inc,B);return}
 // 6. 依認知與要件分支送醫
 if(P.cog>=45&&!P.legalMet){
  hq._aiGuideTgt={kind:'pat',id:0,label:P.prof.patLbl};
  tacOrder(inc,hq,'guide',-1,0,1)}
 else if(eq){
  tacOrder(inc,eq,'restrain',P.pat.f,P.pat.c,1)}}

function tacPsychSideHTML(inc,B){
 const P=B.psych;if(!P)return'';
 const bar=(lbl,val,col,sub)=>'<div class="row"><span>'+lbl+'</span><span><b style="color:'+col+'">'+Math.round(val)+'</b> <span class="tbar"><i style="width:'+Math.round(Math.max(0,Math.min(100,val)))+'%;background:'+col+'"></i></span>'+(sub?' <span class="sub">'+sub+'</span>':'')+'</span></div>';
 const emoCol=P.emo>=75?'var(--red)':P.emo>=50?'var(--amb)':'var(--grn)';
 const cogCol=P.cog<45?'var(--red)':P.cog<60?'var(--amb)':'var(--grn)';
 const violCol=P.viol>=75?'var(--red)':P.viol>=50?'var(--amb)':'var(--grn)';
 const stTxt=P.resolution==='jump'?'⚠ 衝動墜樓（轉為傷患後送）'
  :P.resolution==='decline'?'✅ '+P.prof.declineLbl
  :P.phase==='injured'?'⚠ 自傷出血（待止血後送）'
  :P.transported?'已安全送醫'
  :P.phase==='rtf'?(!P.polArrived?'⚠ 暴力失控（警方尚未到場！急撤等待 110）':P.rtfTarget==='perp'?'⚠ 施暴方攻擊（警方 RTF 壓制中）':'⚠ 暴力失控（警方 RTF 壓制中）')
  :P.phase==='handover'?'警方已上銬交接（待救護強制約束）'
  :P.doorLocked?(P.triedTalkUnresp?'🔒 房門反鎖・屋內無回應（急需破門）':'🔒 房門反鎖中（隔門勸導或破門）')
  :P.emo<=42?'情緒趨緩':'情緒激動';
 const scm=TAC_PSYCH_SCN[P.scn]||TAC_PSYCH_SCN.psychosis;
 const waitHealth=!!(P.healthPlan&&tacPsychCollabMeta(P.healthPlan).waitWithPol);
 const waitHNm=waitHealth?tacPsychCollabMeta(P.healthPlan).nm:'';
 let h='<div class="hd mt">'+esc(P.prof.title)+'</div><div class="twater">';
 h+='<div class="row"><span>現場情境</span><b style="color:#c88fd0">'+esc(scm.nm)+'</b></div><div class="sub" style="margin:-2px 0 3px">'+esc(scm.tag)+'</div>';
 h+='<div class="row"><span>處置階段</span><b style="color:'+(P.phase==='rtf'?'var(--red)':P.phase==='handover'||P.doorLocked?'var(--amb)':P.transported?'var(--grn)':'#c88fd0')+'">'+esc(stTxt)+'</b></div>';
 // 反鎖房門提示卡
 if(P.doorLocked&&!P.transported&&P.phase!=='rtf'){
  h+='<div class="note" style="margin:5px 0;background:'+(P.triedTalkUnresp?'rgba(239,68,68,.16)':'rgba(245,158,11,.14)')+';border-left:3px solid '+(P.triedTalkUnresp?'#ef4444':'#f59e0b')+';color:var(--fg)">'+
   (P.triedTalkUnresp
    ?'<b>🚨 反鎖房門・隔門呼喚無回應！</b><br>屋內疑似意識不清，無法自行開門；請派救助組（71）或幫浦組（11）對房間執行「破門」進入救治！'
    :'<b>🔒 房門反鎖（'+esc(tacNm(B,P.pat.f,P.pat.c))+'）</b><br>① 各可行動地面編組點選房間／走廊執行「言語降階」可隔門勸導自行開門（零財損加分）<br>② 急迫或無回應時，改派救助（71）／幫浦（11）組「破門」進入')+'</div>'}
 // 警方狀態提示卡（依 polMode 區分：none 隱藏 / optional 靜態按鈕 / dispatch 警示）
 if(!P.polArrived&&!P.transported&&P.prof.polMode!=='none'){
  const warnStyle=P.prof.polMode==='dispatch'||P.viol>=65;
  h+='<div class="note" style="margin:5px 0;background:'+(warnStyle?'rgba(245,158,11,.14)':'rgba(56,189,248,.1)')+';border-left:3px solid '+(warnStyle?'#f59e0b':'#38bdf8')+';color:var(--fg)">'+
   (inc.pol===0
    ?(warnStyle
      ?'<b>⚠ 警方'+(waitHealth?'與衛生局':'')+'尚未到場</b><br>'+(P.dvMode?'缺乏警力隔離施暴方，強行接觸極易遭遷怒攻擊！':'現場缺乏警力保護，若發生暴力攻擊救護人員受傷機率大幅提高！')+'<div style="margin-top:4px"><button data-tpg="callpol:0" class="on" style="padding:2px 8px;font-size:11px">📞 轉報 110（通知警方'+(waitHealth?'與'+esc(waitHNm)+'同步':'')+'到場）</button></div>'
      :'<b>ℹ 現場未通報警方（可選協同）</b><br>本案由現場人員主導處置即可；若情緒惡化或有攻擊風險，可隨時呼叫 110 支援。<div style="margin-top:4px"><button data-tpg="callpol:0" style="padding:2px 8px;font-size:11px">📞 呼叫 110 警方支援</button></div>')
    :'<b>🚔 警方'+(waitHealth?'與'+esc(waitHNm):'')+'趕赴中（約 '+Math.ceil(inc.polT||0)+' 秒）</b><br>到場前請避免刺激衝突或強行壓制。')+'</div>'}
 // 家暴專屬狀態列（施暴方安全＋113 通報）
 if(P.dvMode){
  const perp=tacPsychPerp(P);
  const perpSt=P.perpCuffed?'<b style="color:var(--grn)">🔒 已由警方上銬帶離</b>'
   :perp&&perp.heldBy!=null?'<b style="color:#a78bfa">👮 警方牽制隔離中</b>'
   :perp&&tacPsychPerpSafe(B,P)?'<b style="color:var(--amb)">暫時拉開（未牽制易衝回）</b>'
   :'<b style="color:var(--red)">⚠ 未隔離（威嚇中）</b>';
  h+='<div class="row"><span>施暴方控管</span><span>'+perpSt+'</span></div>';
  h+='<div class="row"><span>113 家暴通報</span><span>'+(P.reported113?'<b style="color:var(--grn)">✓ 已完成責任通報</b>':'<span class="sub">完成身體評估後自動通報</span>')+'</span></div>'}
 h+=bar('情緒溫度',P.emo,emoCol,P.unresponsive?'昏迷':P.emo<=42?'穩定':P.emo>=75?'高危':'激動');
 h+=bar('認知功能',P.cog,cogCol,P.unresponsive?'無意識':P.cog>=45?'可溝通':'受損');
 h+=bar(P.dvMode?'施暴風險':'暴力傾向',P.viol,violCol,P.viol>=80?'逼近爆發':'');
 {const w=tacPsychWpn(P),bad=scm.bad||'attack';
  if(!P.unresponsive&&P.prof.polMode!=='none')h+='<div class="row"><span>現場器械</span><b>'+w.ico+' '+w.nm+'</b></div>';
  if(!P.transported&&!P.dvMode&&(bad==='impulse'||(bad==='both'&&P.selfHarm))&&!P.isTrain7)h+=bar('衝動風險',P.imp||0,(P.imp||0)>=60?'var(--red)':(P.imp||0)>=30?'var(--amb)':'var(--grn)',(P.imp||0)>=60?'極危險':'自傷／墜落')}
 // 身體評估報告與 AMA／現場交接結案按鈕
 if(P.assessed&&P.assessReport){
  h+='<div class="note" style="margin:6px 0;background:rgba(56,189,248,.12);border-left:3px solid #38bdf8;color:var(--fg)">'+
   '<b>🩺 身體評估報告</b><br>'+esc(P.assessReport.org)+'<br>'+esc(P.assessReport.legal)+
   (P.assessReport.nurse?'<br><span style="color:#5eead4">'+esc(P.assessReport.nurse)+'</span>':'')+'</div>';
  if(P.canDeclineNow&&!P.transported&&P.phase==='active'){
   const readyDec=P.emo<=50&&(!P.dvMode||tacPsychPerpSafe(B,P));
   h+='<div style="margin:5px 0"><button data-tpg="decline:0" class="'+(readyDec?'on':'')+'" style="width:100%;padding:5px 8px;font-size:12px;background:'+(readyDec?'rgba(16,185,129,.22)':'rgba(100,116,139,.2)')+';border:1px solid '+(readyDec?'#10b981':'#64748b')+';color:'+(readyDec?'#a7f3d0':'var(--fg2)')+'">✅ '+esc(P.prof.declineLbl)+'</button>'+
    (!readyDec?'<div class="sub" style="margin-top:2px">'+(P.dvMode&&!tacPsychPerpSafe(B,P)?'須先請警方隔離施暴方':'須先降階至情緒 50 以下')+'才可安全結案</div>':'')+'</div>'}}
 else if(!P.transported&&P.phase!=='rtf'){
  const colHint=P.health?'；啟動時'+P.health.nm+'將入室會同評估':waitHealth&&!P.polArrived?'；警方到場時'+waitHNm+'將同步抵達':'';
  h+='<div class="sub" style="margin:4px 0">尚未完成「身體評估」（'+(P.doorLocked?'須先解鎖或破門進房':P.unresponsive?'破門後即可直接評估':'需先降階至情緒 58 以下')+colHint+'）。</div>'}
 if(P.accompanied&&P.accompanied.length){
  h+='<div class="sub" style="margin:4px 0;color:#6ee7b7">🤝 陪同就醫：'+esc(P.accompanied.join('、'))+'</div>'}

 // 現場人員清單與「引導移動」一鍵選取按鈕
 if(!P.transported&&P.phase!=='rtf'){
  const isSel=(k,id)=>TAC.ord==='guide'&&TAC.guideTgt&&TAC.guideTgt.kind===k&&String(TAC.guideTgt.id)===String(id);
  h+='<div class="sub" style="margin:6px 0 3px"><b>現場互動對象</b>（點右側按鈕啟動「引導移動」①選對象 → ②點房間或屋外安全區）</div>';
  h+='<div class="row"><span>🧑 <b>'+esc(P.prof.patLbl)+'</b>（'+esc(tacNm(B,P.pat.f,P.pat.c))+(P.doorLocked?' · 🔒反鎖':'')+'）</span>'+
   (P.doorLocked?'<span class="sub">門鎖中</span>':'<button data-tpg="pat:0" class="'+(isSel('pat',0)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導</button>')+'</div>';
  for(const f of P.fams){
   if(f.boarded)continue;
   if(f.type==='perpetrator'&&P.perpCuffed){
    h+='<div class="row"><span><b style="color:#64748b">🔒</b> '+esc(f.nm)+'（已由警方上銬帶離）</span><span class="sub">已排除</span></div>';
    continue}
   const m=TAC_PSYCH_FAM_META[f.type]||TAC_PSYCH_FAM_META.soothe;
   const loc=f.f<0?'屋外安全區':tacNm(B,f.f,f.c);
   const held=f.heldBy!=null&&P.pol.find(p=>p.id===f.heldBy);
   const compTag=f.accompanying?' · <span style="color:#34d399">陪同就醫中</span>':f.type==='soothe'&&f.f===P.pat.f&&f.c===P.pat.c?' · <span style="color:#6ee7b7">可隨行陪同</span>':'';
   const canHold=(f.type==='perpetrator'||f.type==='agitate'||f.type==='hostile')&&!held&&P.pol.length;
   h+='<div class="row"><span><b style="color:'+m.col+'">●</b> '+esc(f.nm)+'（'+m.nm+(f.type==='agitate'?'・說教幫倒忙':'')+' · '+esc(loc)+(held?' · <span style="color:#a78bfa">'+esc(held.cs)+' 牽制中</span>':'')+compTag+'）</span><span style="display:flex;gap:3px">'+
    (canHold?'<button data-tpg="hold:'+f.id+'" style="padding:2px 6px;font-size:11px" title="派一組員警就近牽制隔離">👮 牽制</button>':'')+
    '<button data-tpg="fam:'+f.id+'" class="'+(isSel('fam',f.id)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導</button></span></div>'}
  for(const p of P.pol){
   if(p.boarded)continue;
   const m=TAC_PSYCH_POL_META[p.behavior];
   const loc=p.f<0?'門外警戒':tacNm(B,p.f,p.c);
   const compTag=p.accompanying?' · <span style="color:#38bdf8">陪同護送中</span>':p.behavior==='deesc'&&p.f===P.pat.f&&p.c===P.pat.c?' · <span style="color:#7dd3fc">可隨行陪同</span>':'';
   h+='<div class="row"><span><b style="color:'+m.col+'">★</b> '+esc(p.cs)+'（'+m.badge+' · '+esc(loc)+compTag+'）</span>'+
    '<button data-tpg="pol:'+p.id+'" class="'+(isSel('pol',p.id)?'on':'')+'" style="padding:2px 6px;font-size:11px">🧭 引導</button></div>'}
  if(P.health){
   const cm=tacPsychCollabMeta(P.health);
   const hl=P.health.f<0?'門外待命':tacNm(B,P.health.f,P.health.c);
   const hst=P.health.coAssess?'<span style="color:'+cm.col+'">會同評估中</span>':P.health.coDone?'已會同評估':'待命協調（評估時入室）';
   h+='<div class="row"><span><b style="color:'+cm.col+'">✚</b> '+esc(P.health.nm)+'（'+esc(hl)+'）</span><span class="sub">'+hst+'</span></div>'}}
 h+='</div>';
 return h}

function tacPsychHints(inc,B,add){
 const P=B.psych;if(!P||P.transported)return;
 if(P.phase==='injured'){add(1,'當事人自傷出血！請派救護組執行「身體評估」止血急救，完成後自動擔架後送。');return}
 if((P.imp||0)>=40)add(1,'⚠ 衝動風險 '+Math.round(P.imp)+'：當事人隨時可能'+(P.pat.f>(B.bf||0)?'翻窗墜落':'自傷')+'！立即「言語降階」，同室只留一組救護＋安撫者，昇階員警退開。');
 if(P.phase==='rtf'){
  add(1,!P.polArrived?'⚠ 暴力失控但警方尚未到場！救護人員請立即撤離至屋外安全區，等待 110 警力趕抵接手壓制。':P.rtfTarget==='perp'?'施暴方暴力攻擊，警方正切換 RTF 壓制上銬中；排除施暴方後救護組即可安全入室保護受害方。':'暴力失控已轉為警方主導 RTF 控場模式，請靜待警方壓制上銬後由救護組進場強制約束。');return}
 if(!P.polArrived&&P.prof.polMode==='dispatch'){
  const wH=P.healthPlan&&tacPsychCollabMeta(P.healthPlan).waitWithPol;
  if(inc.pol===0)add(1,'⚠ 警方'+(wH?'與衛生局':'')+'尚未到場（缺乏警力保護，遇攻擊受傷機率大增）：可點右側「📞 轉報 110」通知到場。');
  else add(0,'🚔 警方'+(wH?'與'+tacPsychCollabMeta(P.healthPlan).nm:'')+'趕赴中（約 '+Math.ceil(inc.polT||0)+' 秒後抵達）；到場前請避免刺激衝突。')}
 if(P.phase==='handover'){
  add(1,'警方已完成上銬控制並交接，請點選救護組對當事人下達「強制約束」並擔架送醫。');return}
 if(P.dvMode&&!tacPsychPerpSafe(B,P)){
  add(1,P.pol.length?'⚠ 高危施暴方尚未隔離！請點右欄「👮 牽制」由員警依法隔離施暴方，保護受害方並防止暴力昇階。':'⚠ 高危施暴方仍在現場且警方未到！請先點右欄「📞 轉報 110」，避免與施暴方正面衝突。')}
 if(P.doorLocked){
  if(P.triedTalkUnresp)add(1,'🚨 反鎖房門隔門呼喚無回應！請派救助（71）或幫浦（11）組執行「破門」進入救治昏迷患者（無消防車可增派救助車）。');
  else add(1,'🔒 當事人反鎖在'+tacNm(B,P.pat.f,P.pat.c)+'！可派任一地面編組（救護／消防）執行「言語降階」隔門勸導自行開門（零財損加分），或派救助／幫浦組「破門」。');
  return}
 const badF=P.fams.filter(f=>(f.type==='hostile'||f.type==='agitate')&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)>0);
 if(badF.length)add(1,'有 '+badF.length+' 名'+badF.map(x=>TAC_PSYCH_FAM_META[x.type].nm).join('／')+'持續推高情緒，請用「引導移動」隔離至他室或屋外！');
 const looseA=P.fams.filter(f=>f.type==='agitate'&&f.heldBy==null&&tacPsychSameOrAdj(B,f,P.pat)===0);
 if(looseA.length&&P.pol.some(p=>p.holdFam==null))add(1,'激化家屬沒人看著會一再靠回身邊：點右欄「👮 牽制」讓員警就近看顧。');
 const badP=P.pol.filter(p=>p.behavior==='escalate'&&tacPsychSameOrAdj(B,p,P.pat)>0);
 if(badP.length)add(1,'有昇階傾向員警正刺激當事人，請用「引導移動」協調員警退居外圍警戒！');
 if(!P.assessed&&!P.unresponsive&&P.emo>58)add(1,'情緒溫度偏高（'+Math.round(P.emo)+'），請派現場編組執行「言語降階」後再由救護組進行「身體評估」。');
 else if(!P.assessed)add(1,'情緒已達可接觸範圍，請派救護組（91／95）攜帶器材執行「身體評估」（醫療鑑別'+(P.dvMode?'＋113 通報':'＋風險要件')+'）。');
 else if(P.canDeclineNow&&P.emo<=50)add(1,'評估排除生理急症！可點右欄「✅ '+P.prof.declineLbl+'」安全結案，或以「引導移動」陪同自願就醫。');
 else if(P.cog>=45&&!P.legalMet&&P.emo<=45)add(1,'評估確認可自願配合就醫：請以「引導移動」選取'+P.prof.patLbl+'並點屋外安全區，陪伴自願上救護車！');
 else if(P.cog>=45&&!P.legalMet)add(1,'請再進行一輪「言語降階」使情緒降至 45 以下，即可引導自願步出送醫'+(P.canDeclineNow?'或簽具拒送結案':'')+'。');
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
  if(!B.psych)return true;
  return!!B.psych.transported&&!B.sq.some(q=>q.down)},
 prog(B){
  const P=B.psych;if(!P)return null;
  if(P.transported)return 1;
  let p=.1;
  if(!P.doorLocked&&(P.doorUnlockedByTalk||P.doorBreached))p+=.12;
  if(P.guidedAny||(P.dvMode&&tacPsychPerpSafe(B,P)))p+=.18;
  if(P.emo<=50||P.handedOver)p+=.24;
  if(P.assessed||P.handedOver)p+=.24;
  if(P.restrained||P.pat.state==='walking')p+=.16;
  return Math.min(.95,p)},
 done(B){
  const P=B.psych;if(!P)return undefined;
  const acc=P.accompanied&&P.accompanied.length?'（'+P.accompanied.join('、')+'陪同就醫）':'';
  if(P.resolution==='decline')return'處置完成（'+P.prof.declineLbl+'）：'+P.prof.declineDesc+'。';
  if(P.resolution==='jump')return'處置失敗：當事人在處置過程中情緒崩潰、衝動墜樓，已轉為重傷患後送（評鑑扣分）。';
  if(P.resolution==='selfharm')return'處置不理想：當事人衝動自傷出血，經止血急救後擔架送醫（評鑑扣分）。';
  if(P.resolution==='overdose')return'緊急救援完成：破門救出反鎖意識不清之疑似藥物過量患者，維持呼吸道後送醫。';
  if(P.resolution==='voluntary')return'處置完成：成功降階與評估，'+P.prof.patLbl+'自願配合登上救護車送醫'+(P.reported113?'（已完成 113 家暴通報）':'')+acc+'（零約束）。';
  if(P.resolution==='rtf_restraint')return'處置完成：暴力昇階由警方壓制上銬交接後，救護組完成保護性約束送醫'+acc+'。';
  return'處置完成：完成醫療鑑別與強制就醫要件評估，保護性約束送醫'+acc+'。'},
 civ(inc,B,k){
  const P=B.psych;if(!P)return undefined;
  const loc=tacNm(B,P.pat.f,P.pat.c);
  if(k==='open'){
   if(P.dvMode)return['裡面在'+loc+'有一對伴侶激烈衝突動手，'+(P.doorLocked?'受害者嚇得反鎖在房間裡面！':'施暴方還在裡面大吼大叫！'),P.polArrived?'警察已經到了，但對方情緒還是很激動。':'還沒看到警察來，拜託小心一點！'];
   if(P.incKind==='campus')return['有一位學生在'+loc+'情緒崩潰，'+(P.doorLocked?'把門反鎖起來不讓大家進去！':'校護跟輔導老師正在旁邊安撫。'),'沒有失火也沒有危險品，主要是怕學生一時想不開。'];
   if(P.prof.polMode==='none')return['有人在'+loc+'突然喘不過氣、手腳發麻，講話很急促！','旁邊人都在旁邊催他深呼吸，但好像越喘越嚴重。'];
   return['裡面在'+loc+'有一位情緒非常激動的人，'+(P.doorLocked?'他把自己反鎖在房內不肯開門！':P.polArrived?'相關人員已經在現場了！':'現場還沒看到警方到場！'),'沒有失火也沒有瓦斯味，但裡面氣氛很緊張。']}
  if(k==='who')return P.prof.patLbl+'在'+loc+'，旁邊有 '+P.fams.length+' 位關係人'+(P.health?'與'+P.health.nm:'')+(P.pol.length?'及員警在場。':'。');
  if(k==='fire')return'沒有起火也沒冒煙，是情緒與醫療危機需要協助。';
  if(k==='gas')return'沒有危險物品或瓦斯味。';
  if(k==='lock')return P.doorLocked?'房門從裡面反鎖了！可以先隔門喊話勸導，如果沒反應可能要麻煩消防破門！':'門沒有鎖，救護人員可以直接進去溝通。';
  if(k==='layout')return'就在 '+loc+'，旁邊還有其他空間可以把情緒激動的旁人分開。';
  return''},
 hints(inc,B,add){
  if(B.psych)tacPsychHints(inc,B,add)},
 sideHTML(inc,B){
  return B.psych?tacPsychSideHTML(inc,B):''},
 rows(B,x){
  const P=B.psych;if(!P)return[];
  const out=[];
  if(P.pat&&P.pat.f===x.f&&P.pat.c===x.c){
   out.push([P.prof.patLbl,(P.doorLocked?'🔒反鎖 · ':'')+'情緒 '+Math.round(P.emo)+' · 認知 '+Math.round(P.cog)+' · '+(P.dvMode?'施暴風險 ':'暴力 ')+Math.round(P.viol)])}
  const fs=P.fams.filter(f=>f.f===x.f&&f.c===x.c&&!(f.type==='perpetrator'&&P.perpCuffed));
  if(fs.length)out.push(['現場人員',fs.map(f=>f.nm+'（'+(TAC_PSYCH_FAM_META[f.type]||TAC_PSYCH_FAM_META.soothe).nm+'）').join('、')]);
  const ps=P.pol.filter(p=>p.f===x.f&&p.c===x.c);
  if(ps.length)out.push(['現場警力',ps.map(p=>p.cs+'（'+TAC_PSYCH_POL_META[p.behavior].badge+'）').join('、')]);
  return out},
 overlay(g,G,B,vf,T){
  if(B.psych&&typeof tacPsychOverlay==='function')tacPsychOverlay(g,G,B,vf,T)}
});
