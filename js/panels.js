// 車輛動態、進線案件、通聯紀錄、車輛資料、採購等面板 HTML
'use strict';
const fmt=s=>{s=Math.max(0,Math.round(s));
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
let rosterFilter='all',rosterSelU=null;
const RF_OPTS=[
 ['all','全部','#eceae3',()=>true],
 ['idle','待命',ST.idle[1],u=>u.st==='idle'],
 ['go','出勤',ST.go[1],u=>u.st==='go'||u.st==='dgo'||u.st==='duty'],
 ['work','到達',ST.work[1],u=>u.st==='work'],
 ['hosp','送醫',ST.hosp[1],u=>u.st==='hosp'||u.st==='give'||u.st==='tx'],
 ['back','補水返隊',ST.back[1],u=>u.st==='back'||u.st==='fill'||u.st==='filling'||u.st==='clean'],
 ['oos','報停',ST.oos[1],u=>u.st==='oos']
];
let callOrd=[],callOrdT=0,callsHover=false;
// 戰略層已到場案件的可行動卡關項目（僅在到場確認後顯示，避免提前劇透）
function incBlockers(i){
 if(!i.rev||i.tac)return[];
 const d=KIND[i.k],out=[];
 if(d.pol&&i.pol===0)out.push({k:'pol',l:'未轉報 110'});
 if(d.pow&&i.pow===0)out.push({k:'pow',l:'未通報台電斷電'});
 if(d.w&&i.dry)out.push({k:'dry',l:'水箱見底'});
 const gm=i.ph>=0&&typeof phaseMiss==='function'?phaseMiss(i):null;
 if(gm&&gm.length)out.push({k:'eq',l:'缺'+gm[0]});
 return out}
function callsHTML(){
 const nAll=S.inc.length+S.duties.length+(S.mr||[]).length;
 const out=['<div class="hd chd"><span>進線案件</span><span class="ccnt">'+nAll+'</span></div>'];
 if(!nAll)out.push('<div class="sub cempty">目前無受理案件，待命監聽 119 進線中…</div>');
 // 依剩餘時間排序，但滑鼠停在列表上時凍結順序、平常每 2 秒才重排，避免點下去的瞬間換位
 const now=performance.now();
 if(!callsHover&&now-callOrdT>2000){callOrdT=now;callOrd=S.inc.slice().sort((a,b)=>a.left-b.left).map(i=>i.id)}
 const list=callOrd.map(id=>S.inc.find(i=>i.id===id)).filter(Boolean).concat(S.inc.filter(i=>callOrd.indexOf(i.id)<0));
 for(const i of list){
  const d=KIND[i.k],f=fill(i,0),got=f.reduce((a,b)=>a+b,0),tot=i.need.reduce((a,g)=>a+g.n,0);
  const urg=i.left/i.max<.35,col=i.rev?d.col:'#6b6960';
  const blk=incBlockers(i),pend=!!i.req||blk.length>0;
  const meta=['編組 '+got+'/'+(i.rev?tot:'?')];
  if(i.rev&&i.ph>=0)meta.push(i.phs[i.ph]);
  if(i.rev&&d.pol&&i.pol===1)meta.push('警方出動中');
  if(i.rev&&d.pow&&i.pow===1)meta.push('台電處理中');
  if(i.note)meta.push(esc(i.note));
  const alerts=[];
  if(i.req)alerts.push('<span class="pendb">⚑ 待回覆 '+Math.ceil(i.reqT)+' 秒</span>');
  if(blk.length)alerts.push('<span class="pendb">⚠ 卡關：'+blk.map(b=>b.l).join('、')+'</span>');
  out.push('<div class="call'+(sel===i.id?' sel':'')+(pend?' pend':'')+'" data-sel="'+i.id+'" style="border-left-color:'+col+'">'+
   '<div class="row" style="padding:0"><span class="tag" style="background:'+col+';color:'+(i.rev?'#111110':'#eceae3')+'">'+
   (i.rev?(i.nm||d.n)+(i.pm.lvl>1?' '+['','一級','二級','三級','四級'][i.pm.lvl]+'火警':'')+(i.pm.trap?' 困'+i.pm.trap:''):d.cls+'類 · 待確認')+'</span>'+
   '<span class="mono ctime" style="color:'+(urg?'var(--red)':'var(--fg2)')+'">'+(tacFrozen(i)?'⏸ ':'')+fmt(i.left)+'</span></div>'+
   '<div class="sub caddr">'+esc(addrText(i))+' · '+(i.calls||1)+' 通</div>'+
   '<div class="sub cmeta">'+meta.join(' · ')+'</div>'+
   (alerts.length?'<div class="calert">'+alerts.join(' · ')+'</div>':'')+
   '</div>')}
 for(const r of S.mr||[])
  out.push('<div class="call'+(sel===r.id?' sel':'')+(r.sent?'':' pend')+'" data-sel="'+r.id+'" style="border-left-color:#7f77dd">'+
   '<div class="row" style="padding:0"><span class="tag" style="background:#7f77dd;color:#fff">跨縣市支援 · '+r.from+'</span>'+
   '<span class="mono ctime" style="color:var(--fg2)">'+(r.sent?'支援中':'<b class="pendb">⚑</b> '+fmt(r.left))+'</span></div>'+
   '<div class="sub caddr">'+r.n+' · 評鑑 +'+r.rep+'</div>'+
   '<div class="sub cmeta">請求 '+r.need.map(g=>(g.c==='usar'?'USAR':LB[g.c]||g.c)+'×'+g.n).join('、')+'</div></div>');
 for(const d of S.duties)
  out.push('<div class="call'+(sel===d.id?' sel':'')+'" data-sel="'+d.id+'" style="border-left-color:var(--pur)">'+
   '<div class="row" style="padding:0"><span class="tag" style="background:var(--pur)">公務 · '+d.n+'</span>'+
   '<span class="mono ctime" style="color:var(--fg2)">'+(d.unit?'執行中':fmt(d.left))+'</span></div>'+
   '<div class="sub caddr">'+esc(d.addr)+'</div>'+
   '<div class="sub cmeta">需 '+CODE[d.code].n+'</div></div>');
 return out.join('')}
function logHTML(inc){
 const el=S.t-inc.t0,vis=inc.log.filter(l=>l.t<=el).sort((a,b)=>a.t-b.t).slice(-120);
 const out=[fh('log','通聯紀錄',1,' <span class="sub">共 '+vis.length+' 則</span>')+'<div class="talk" id="logbox">'];
 for(const l of vis){
  const col=l.w==='台'?'var(--fg3)':l.w==='場'?'var(--amb)':l.w==='警'?'var(--blu)':'var(--fg)';
  out.push('<div class="ln"><span class="who" style="color:'+col+'">'+
   (l.w==='台'?'受理':l.w==='場'?'現場':l.w==='警'?'警方':'報案')+'</span><span style="color:'+col+'">'+esc(l.s)+'</span></div>')}
 if(!inc.rev&&inc.log.some(l=>l.t>el))out.push('<div class="sub" style="padding-left:47px">通話中…</div>');
 const a=inc.ai;
 if(a&&a.busy)out.push('<div class="sub" style="padding-left:47px">報案人回應中…</div>');
 let chat='';
 if(a&&!a.fb){
  const live=aiLive(inc);
  chat='<div class="row" style="gap:6px;padding:6px 0 0"><input id="aiq" data-keep="'+inc.id+'" maxlength="120" autocomplete="off" placeholder="'+
   (live?'輸入要問報案人的話，按 Enter 送出':inc.rev?'通話已結束（消防人員已到場）':'通話已結束')+'"'+(live?'':' disabled')+'>'+
   '<button data-aisend="1" style="flex:none;white-space:nowrap"'+(live&&!a.busy?'':' disabled')+'>送出</button></div>'}
 return out.join('')+'</div>'+chat+'</div>'}
function unitHTML(u,inRoster){
 const inc=S.inc.find(i=>i.id===u.inc),dy=S.duties.find(x=>x.id===u.duty);
 let h='<div class="hd">車輛資料</div><div class="mono" style="font-size:15px">'+u.cs+
  ' <span class="sub">'+CODE[u.code].n+' · '+(u.stn||stName(u)+'分隊')+'</span></div>';
 h+='<div class="sub" style="margin:6px 0">狀態：<span style="color:'+ST[u.st][1]+'">● '+ST[u.st][0]+'</span>'+
  (u.turn>0?'（整裝中 '+Math.ceil(u.turn)+' 秒）':'')+
  (u.st==='oos'?'（'+Math.ceil(u.oosT)+' 秒後復歸）':'')+
  (u.mode?' · '+u.mode+' 編組 '+u.crew+' 人'+(u.tp?'、EMT-P 隨車':'、無 EMT-P'):'')+
  (inc?' · 執行 '+KIND[inc.k].n+' '+esc(inc.addr):'')+(dy?' · '+dy.n:'')+'</div>';
 if(CODE[u.code].cap)h+='<div class="sub">水箱 '+Math.round(u.tank)+' / '+CODE[u.code].cap+' L</div>';
 if(typeof vehSummaryTags==='function'&&vehSupports(u.code)){
  const tags=vehSummaryTags(u);
  if(tags.length)h+='<div class="sub" style="margin-top:4px;color:var(--blu)">改裝配置：'+tags.map(esc).join(' · ')+'</div>'}
 h+='<div class="hd mt">車上裝載</div><div class="chips">'+
  carries(u).map(x=>'<span class="tag" style="background:#2a2a27;color:#c9c6bd">'+x+'</span>').join('')+'</div>';
 h+='<div class="sub">'+(isBig(u.code)?'大型車：不可進入巷弄與山區產業道路':isBoat(u.code)?'救生艇：可於水域航行，也可經道路機動':'一般車：可進入巷弄與山區產業道路')+'</div>';
 h+='<div class="row" style="justify-content:flex-start;gap:6px;margin-top:6px">'+(typeof vehSupports==='function'&&vehSupports(u.code)?'<button data-garage="u:'+u.id+'">局本部改裝</button>':'')+(u.st==='idle'?'<button data-oos="'+u.id+'">報停</button>':'')+
  (u.st==='oos'?'<button data-ret="'+u.id+'">復歸</button>':'')+
  (inRoster?'<button data-ucenter="'+u.id+'">在地圖定位</button><button data-ruc="1">收起詳情</button>':'<button data-uc="1">關閉</button>')+'</div>';
 return h}
// 名冊與即時車輛燈號（承接原左側車輛動態：含狀態篩選、EMT-P、訓中與跨縣市支援）
function rosterHTML(){
 const own=u=>!u.ma&&!u.trainee&&!u.gone;
 const activeAll=S.units.filter(u=>!u.gone);
 const rfObj=RF_OPTS.find(o=>o[0]===rosterFilter)||RF_OPTS[0];
 const passF=u=>rfObj[3](u);
 const chip=u=>{const st=ST[u.st];return'<span class="'+(rosterSelU===u.id?'sel':'')+'" data-ru="'+u.id+'" title="'+esc(LB[u.code]+' · '+st[0]+(u.mode?' ('+u.mode+')':''))+'"><i style="background:'+st[1]+'"></i><b class="mono">'+u.cs+(u.mode?'<small style="color:var(--fg3);margin-left:1px">'+(u.mode==='ALS'?'ᴀ':'ʙ')+'</small>':'')+'</b><em class="sub">'+LB[u.code]+'</em></span>'};
 const row=(nm,us,si)=>{
  const vis=us.filter(passF);
  if(rosterFilter!=='all'&&!vis.length)return '';
  const tp=si>=0?'<span class="rp">P'+tpFree(si)+'/'+S.tp[si]+'</span>':'';
  return'<div class="rs"><b><span>'+nm+' <span class="sub">'+us.filter(u=>u.st==='idle').length+'/'+us.length+'</span></span>'+tp+'</b><div class="ru">'+(vis.length?vis.map(chip).join(''):'<span class="sub" style="background:none;cursor:default">無</span>')+'</div></div>'};
 const stUs=i=>S.ix.bySt[i].filter(u=>own(u)&&!u.hq);
 let tpF=0,tpT=0;for(let i=0;i<S.nst;i++){tpF+=tpFree(i);tpT+=S.tp[i]}
 const ownAll=S.units.filter(own),idleN=ownAll.filter(u=>u.st==='idle').length;
 let h='<div class="row" style="padding:0"><span class="hd" style="margin:0">高雄市政府消防局 · 名冊與車輛燈號 <span class="sub">待命 <b class="mono" style="color:var(--grn)">'+idleN+'</b>/'+ownAll.length+' 輛 · EMT-P <b class="mono">'+tpF+'/'+tpT+'</b></span></span><button data-rosterclose="1">關閉</button></div>';
 h+='<div class="rfbar">'+RF_OPTS.map(o=>{const n=activeAll.filter(o[3]).length;return'<button data-rf="'+o[0]+'" class="'+(rosterFilter===o[0]?'on':'')+'"><i style="background:'+o[2]+'"></i>'+o[1]+' <span class="mono" style="opacity:.75">'+n+'</span></button>'}).join('')+'</div>';
 if(rosterSelU){const su=S.units.find(x=>x.id===rosterSelU&&!x.gone);if(su)h+='<div class="rudet">'+unitHTML(su,true)+'</div>'}
 const hq=S.units.filter(u=>own(u)&&u.hq);
 const hqRow=row('局本部',hq,-1);
 if(hqRow)h+='<div class="rg" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span>局本部 <span class="sub">與成功分隊同一廳舍辦公</span></span><button data-garage="tpl:11" style="padding:2px 8px;font-size:11px">消防車改裝中心</button></div>'+hqRow;
 {let sr='';for(const n of['特一','特二']){const i=SNAME.indexOf(n);if(i>=0&&i<S.nst)sr+=row(ST_FULL[n]+'分隊',stUs(i),i)}
  if(sr)h+='<div class="rg">特種搜救大隊 <span class="sub">平時不出動一般救災救護，呼叫特一、特二時派遣</span></div>'+sr}
 const reg=[];for(let i=0;i<S.nst;i++)if(!/^特|^機場/.test(SPOT[i].n))reg.push(i);
 const mcv=S.units.filter(u=>u.brig).sort((a,b)=>a.brig-b.brig);
 if(!S.brigMap||Object.keys(S.brigMap).length!==reg.length)assignBrigades(Math.max(1,mcv.length));
 const grp=mcv.map(()=>[]);
 for(const i of reg){const bi=(S.brigMap&&S.brigMap[i]?S.brigMap[i]-1:0);const k=Math.max(0,Math.min(grp.length-1,bi));if(grp[k])grp[k].push(i)}
 mcv.forEach((m,k)=>{let br='';for(const i of grp[k])br+=row(ST_FULL[SPOT[i].n]||SPOT[i].n+'分隊',stUs(i),i);
  if(br)h+='<div class="rg">第'+BRIG_N[m.brig-1]+'救災救護大隊 <span class="sub">所屬 '+grp[k].length+' 個分隊 · 大隊行動指揮車 '+m.cs+'（駐 '+SPOT[m.si].n+'分隊）</span></div>'+br});
 const ap=SNAME.indexOf('機場');
 if(ap>=0&&ap<S.nst){const ar=row('機場消防隊',stUs(ap),ap);if(ar)h+='<div class="rg">機場消防隊 <span class="sub">民航局所屬，機場範圍內勤務優先出動，其餘於呼叫機場消防時協力</span></div>'+ar}
 {const trUs=S.units.filter(u=>u.trainee&&!u.gone);const trR=trUs.length?row('🎓 訓中（訓練隊）',trUs,-1):'';
  if(trR)h+='<div class="rg" style="color:#bfaaf0">消防訓練中心 <span class="sub">教學與演練編組</span></div>'+trR}
 {let maH='';for(const k in MA_DEF){const us=S.units.filter(u=>u.ma===k&&!u.gone);if(!us.length)continue;maH+=row(maGrp(k),us,-1)}
  if(maH)h+='<div class="rg" style="color:#9ab8e8">跨縣市支援車隊 <span class="sub">任務完成後自動返防</span></div>'+maH}
 return h}
// 採購：依分隊類型列出可購車種（特搜沒有一般救護車；機場消防隊可增購大傷巴士 95、救護車、機場消防車與救助器材車）
const SHOP_REG=[['滅火',['11','16','57','61','21','31']],['救助',['71','43','艇','履']],['救護',['91']],['指揮與特種',['41','75','51','機','警']]];
const SHOP_USAR=[['滅火',['11','16']],['救助',['搜','71','43','履']],['救護',['99']],['指揮與特種',['41','75']]];
const SHOP_AP=[['救護',['95','91']],['滅火',['機']],['救助',['71']]];
const shopOK=i=>!!SPOT[i];
const shopList=i=>SPOT[i].n==='機場'?SHOP_AP:/^特/.test(SPOT[i].n)?SHOP_USAR:SHOP_REG;
function shopHTML(){
 if(!shopOK(shopSt))shopSt=SPOT.findIndex((s,i)=>i<S.nst&&shopOK(i));
 const st=SPOT[shopSt],nm=ST_FULL[st.n]||st.n+'分隊',us=S.ix.bySt[shopSt]||[],cnt=c=>us.filter(u=>u.code===c).length;
 const cc=S.cc||(S.cc={disp:0,nurse:0,dispOn:1,nurseOn:1,t:0});
 const upkeep=cc.disp*400+cc.nurse*350;
 let h='<div class="row shophd"><span class="hd" style="margin:0">車輛採購 · 經費 <b class="mono">$'+S.money+'</b></span><button data-shopclose="1">關閉</button></div>';
 h+='<div class="shopg">勤務指揮中心升級 <span class="sub">（每日維護費 $'+upkeep+'／一般分隊免維護費）</span></div><div class="buy">';
 h+='<button data-cc="disp"'+(cc.disp>=3||S.money<5000?' disabled':'')+'><b>增聘派遣員</b> <span class="sub">Lv '+cc.disp+'/3</span><br><span class="sub">自動依編組派遣與補派 · $5000（維護 $400/日）</span></button>';
 h+='<button data-cc="nurse"'+(cc.nurse>=2||S.money<4500?' disabled':'')+'><b>增聘分流護理師</b> <span class="sub">Lv '+cc.nurse+'/2</span><br><span class="sub">自動 DA-CPR、推播急救先鋒、救護加速 · $4500（維護 $350/日）</span></button>';
 if(cc.disp>0)h+='<button data-cctog="disp" class="'+(cc.dispOn?'on':'')+'">自動派遣：'+(cc.dispOn?'開啟中':'已暫停')+'</button>';
 if(cc.nurse>0)h+='<button data-cctog="nurse" class="'+(cc.nurseOn?'on':'')+'">護理師分流：'+(cc.nurseOn?'開啟中':'已暫停')+'</button>';
 h+='</div>';
 h+='<select id="selSt" style="margin:8px 0;width:100%">';
 for(let i=0;i<S.nst;i++)if(shopOK(i))h+='<option value="'+i+'"'+(i===shopSt?' selected':'')+'>'+(ST_FULL[SPOT[i].n]||SPOT[i].n+'分隊')+'（'+(S.ix.bySt[i]||[]).length+' 輛 · EMT-P '+S.tp[i]+' 人）</option>';
 h+='</select>';
 h+='<div class="sub" style="margin-bottom:6px">'+nm+'現有：'+(us.length?us.map(u=>u.cs).join('、'):'無')+'</div>';
 for(const[gn,cs]of shopList(shopSt)){h+='<div class="shopg">'+gn+'</div><div class="buy">';
  if(gn==='救護')h+='<button data-hire="1"'+(S.money<2500?' disabled':'')+'><b>高級救護技術員</b> <span class="sub">現有 '+S.tp[shopSt]+' 人</span><br><span class="sub">EMT-P 招募 · $2500</span></button>';
  for(const c of cs){const d=CODE[c];
   const tplExtra=(typeof vehSupports==='function'&&vehSupports(c)&&VEH_STORE.autoApply[c])?vehDiffCost(c,vehFactoryCfg(c,false),vehGetTemplate(c)):0;
   const totP=d.c+tplExtra;
   h+='<button data-buy="'+c+'"'+(S.money<totP?' disabled title="經費不足"':'')+'><span class="mono">'+unitCsNext(shopSt,c)+'</span> <span class="sub">'+(cnt(c)?'現有 '+cnt(c):'新車種')+'</span><br>'+
   '<span class="sub">'+d.n+(d.cap?' '+d.cap+'L':'')+' · $'+totP+(tplExtra?'（含範本）':'')+'</span></button>'}
  h+='</div>'}
 if(S.nst<SPOT.length){const n2=SPOT[S.nst].n,rur=SABS[n2]||SABSN[n2];
  h+='<button data-newst="1" class="newst"'+(S.money<12000?' disabled':'')+'>增設 '+n2+'分隊 · $12000<br><span class="sub">附編幫浦車 3 輛（第一輛為 CAFS）、救護車 1 輛、指揮車 1 輛'+(rur?'、越野警備車 1 輛（鄉間分隊）':'')+'</span></button>'}
 return h}
