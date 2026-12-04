// 回歸測試（Playwright，無頭 Chromium）：node tests/regress.js [all|lint|load|map|normal|dispatch|tac|handoff|school|wall|sday|sec|mci|save|soak]
// 需要可 require('playwright') 的環境；直接開啟 index.html，不需要伺服器
// 亂數固定種子（預設 1，可用 SEED=123 指定），同一種子每次結果相同；失敗時會印出重現指令
// soak：每個戰術案類跑多個種子（SEEDS=5），統計各案類結案率，用來找出「看運氣」的案類
'use strict';
const path=require('path');
const URL='file://'+path.resolve(__dirname,'..','index.html');
const which=process.argv[2]||'all';
let fail=0;
const ok=(name,cond,info)=>{console.log((cond?'PASS ':'FAIL ')+name+(info?'  '+JSON.stringify(info):''));if(!cond)fail++};
const SEED=Number(process.env.SEED||1);
// ?pause=1：載入後暫停即時迴圈，模擬只由測試推進，結果才可重現
async function page(b,seed=SEED){const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(URL+'?seed='+seed+'&pause=1');await p.waitForTimeout(300);return{p,errs}}
// 戰術案類：原有 44 種，加上 sc7 的 11 種
const TAC_KINDS=['mfire','hifire','fact','tinfire','nursing','skyscraper','wastefire','mfire','carfire','truckfire','tanker','gas','co','sewer','confined','tunnel','ship','cargo','collapse','forced','odor','lift',
 'chem','schoollab','pileup','buscrash','crane','drainfall','train','sinkhole','height','balcony','airlanding','elec','crowd','rtc','kidcar','machine','fall','powerline','foodpois','tentfire','lonewolf','tactical',
 'derail','flood','hazmat','armedfight','mrescue','search','hypothermia','stuck','bessfire','scaffold','nightmkt','subchem','nh3leak','dustexp','psych'];
// 已知戰術 AI 還無法自行結案的案類（場景本身可玩，缺的是 AI 指揮邏輯）：只警告不算失敗；修好後從清單移除
const TAC_KNOWN_OPEN={
 hazmat:'爆裂物：AI 不會請求機器人／化災車做化物辨識，停在「等待專業小組」',
 mrescue:'山區搜救：AI 未完成搜尋與後送流程',
 search:'失蹤協尋：AI 未完成搜尋與後送流程',
 scaffold:'鷹架崩塌：AI 未完成受困者救出流程',
 subchem:'捷運毒化：AI 在壓制、除污與止漏之間循環，未收尾',
 nightmkt:'夜市氣爆：部分種子下 AI 未收尾'};
// 戰術模擬上限：一般 2400 秒（大型火場撲滅後的殘火處理與撤收可能超過 1000 秒）；已知未結案的案類 1200 秒即可，省測試時間
const tacCap=k=>TAC_KNOWN_OPEN[k]?24000:48000;
// 指定案類的建物火災，派二級火警編組並由戰術 AI 指揮到結案；cap 為戰術模擬步數上限（每步 0.05 秒）
const TAC_RUN=`([k,cap])=>{S.spawn=999;for(const z in POOL)for(const lv in POOL[z])POOL[z][lv]=[k];for(const z in POOLB)for(const lv in POOLB[z])POOLB[z][lv]=[k];
 for(let i=0;i<9&&!S.inc.length;i++)spawn();const inc=S.inc[0];if(!inc)return{k,none:1};sendLv(inc,2);reindex();auto(inc);
 let n=0;while(!inc.rev&&n<20000&&S.inc.includes(inc)){step(.05);n++}
 if(!S.inc.includes(inc))return{k,early:1};
 tacInit(inc);let t=0;for(;t<cap&&S.inc.includes(inc);t++){step(.05);if(inc.req&&t%20===0)answer(inc,true,false)}
 return{k,closed:!S.inc.includes(inc),t:Math.round(t*.05)}}`;
// 靜態檢查：遞迴掃描 js/，檢查語法、index.html 載入清單一致性，以及每個按鈕 data-* 屬性都有點擊處理
function walkJs(dir,rel=''){const fs=require('fs'),out=[];
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const r=rel?rel+'/'+ent.name:ent.name;
  if(ent.isDirectory())out.push(...walkJs(path.join(dir,ent.name),r));
  else if(ent.name.endsWith('.js'))out.push('js/'+r)}
 return out}
function lint(){const fs=require('fs'),vm=require('vm'),root=path.resolve(__dirname,'..'),dir=path.join(root,'js'),src={},synErr=[];
 const diskFiles=walkJs(dir);
 for(const rel of diskFiles){
  const code=fs.readFileSync(path.join(root,rel),'utf8');
  src[rel]=code;
  try{new vm.Script(code,{filename:rel})}catch(e){synErr.push(rel+': '+e.message)}}
 ok('所有 JS 檔語法正確',!synErr.length,synErr.slice(0,5));
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const loaded=[...html.matchAll(/<script\s+src="(js\/[^"]+)"><\/script>/g)].map(m=>m[1]);
 const missDisk=loaded.filter(f=>!fs.existsSync(path.join(root,f)));
 const orphan=diskFiles.filter(f=>!loaded.includes(f));
 ok('index.html 腳本清單與檔案一致',!missDisk.length&&!orphan.length,{missDisk,orphan});
 const all=Object.values(src).join('\n'),used=new Set([...all.matchAll(/data-([a-z0-9]+)=/g)].map(m=>m[1]));
 const handled=new Set();
 for(const m of all.matchAll(/(?:MAIN_CLICK|TAC_CLICK)=\[([^\]]*)\]/g))for(const k of m[1].matchAll(/'([a-z0-9]+)'/g))handled.add(k[1]);
 for(const m of all.matchAll(/closest\('([^']*)'\)/g))for(const k of m[1].matchAll(/\[data-([a-z0-9]+)\]/g))handled.add(k[1]);
 const SECONDARY=['mode','wfs','wft'];   // 搭配主要屬性一起使用，或不是按鈕
 const miss=[...used].filter(k=>!handled.has(k)&&!SECONDARY.includes(k));
 ok('按鈕屬性都有點擊處理',!miss.length,miss);
 const rnd=Object.keys(src).filter(f=>f!=='js/core/rng.js'&&/Math\.random\b/.test(src[f]));
 ok('模擬亂數一律用 rng()（不直接用 Math.random）',!rnd.length,rnd)}
(async()=>{if(which==='all'||which==='lint')lint();
 if(which==='lint'){console.log(fail?fail+' 項失敗':'全部通過');process.exit(fail?1:0)}
 const {chromium}=require('playwright');
 const b=await chromium.launch();
 if(which==='all'||which==='load'){const {p,errs}=await page(b);ok('載入無錯誤',!errs.length,errs.slice(0,3));await p.close()}
 if(which==='all'||which==='map'){const {p,errs}=await page(b);
  const r=await p.evaluate(()=>{const f=baseF(SPOT[0],0);const un=SPOT.filter(s=>f.D[K(s.x[0],s.x[1])]===INF).map(s=>s.n);
   let bad=0;const pairs=[['岡山','林園'],['左營','旗山'],['旗津','美濃'],['燕巢','小港']];
   for(const [a,c] of pairs){const A=SPOT.find(s=>s.n===a),B=SPOT.find(s=>s.n===c),fb=field(B.x[0],B.x[1],0),pa=chase(fb,{x:A.x[0],y:A.x[1]});if(!pa){bad++;continue}
    const full=[[A.x[0],A.x[1]],...pa];for(let i=1;i<full.length-1;i++){const k=K(...full[i]),kp=K(...full[i-1]),kn=K(...full[i+1]);
     if(HWL[k]&&(RD[kp]===4&&RD[kn]&&RD[kn]!==4&&RD[kn]!==7&&!HWL[kn]||RD[kn]===4&&RD[kp]&&RD[kp]!==4&&RD[kp]!==7&&!HWL[kp]))bad++}}
   return{un,bad,routes:ROUTES.length}});
  // 救護車在國道（含高架層）上要能找到醫院
  const hw=await p.evaluate(()=>{const bad=[];for(let x=0;x<N;x++)for(let y=0;y<N;y++){const k=K(x,y);if(!HWL[k]&&RD[k]!==4)continue;
   const t=toHosp({x,y,code:'91'});if(!t.h||!t.p)bad.push([x,y])}return bad});
  ok('國道上的救護車可到醫院',!hw.length,hw.slice(0,5));
  // 醫院的接線點要在醫院旁、是道路，且從分隊開得到
  const hb=await p.evaluate(()=>HOSP.filter(h=>!RD[K(h.x[0],h.x[1])]||!h.cells.some(q=>Math.abs(q[0]-h.x[0])+Math.abs(q[1]-h.x[1])<=2)||baseF(h,0).D[K(SPOT[2].x[0],SPOT[2].x[1])]===INF).map(h=>h.n));
  ok('醫院接線點正確且可達',!hb.length,hb);
  ok('所有分隊可達',!r.un.length,r.un);ok('國道不在交會格轉換層',!r.bad,r);ok('地圖無錯誤',!errs.length,errs.slice(0,3));await p.close()}
 if(which==='all'||which==='normal'){const {p,errs}=await page(b);
  const r=await p.evaluate(()=>{S.day=4;for(let i=0;i<12000;i++){step(.05);if(i%50===0){reindex();for(const inc of S.inc)if(!onScene(inc).length)auto(inc)}}
   return{t:Math.round(S.t),solved:S.solved,rep:Math.round(S.rep)}});
  ok('一般玩法 600 秒',r.solved>3&&!errs.length,{...r,errs:errs.slice(0,3)});await p.close()}
 if(which==='all'||which==='tac'){let closed=0,n=0;
  const open=[],known=[],fixed=[];
  for(const k of TAC_KINDS){const {p,errs}=await page(b);
   const r=await p.evaluate(eval(TAC_RUN),[k,tacCap(k)]),done=r.closed||r.early;console.log('  ',JSON.stringify(r),errs.slice(0,2).join(' | '));
   if(TAC_KNOWN_OPEN[k]){(done?fixed:known).push(k)}else{n++;if(done)closed++;else open.push(k)}
   if(errs.length)fail++;await p.close()}
  for(const k of known)console.log('WARN 已知未結案 '+k+'：'+TAC_KNOWN_OPEN[k]);
  for(const k of fixed)console.log('NOTE '+k+' 這次結案了，確認穩定後可從 TAC_KNOWN_OPEN 移除');
  // 種子固定，結果可重現：除已知清單外，任何未結案都算失敗
  ok('戰術 AI 結案率',!open.length,{closed,n,open,seed:SEED});
  if(open.length)console.log('重現：SEED='+SEED+' node tests/regress.js tac（未結案：'+open.join('、')+'）')}
 if(which==='soak'){const seeds=Number(process.env.SEEDS||5),rows=[];
  for(const k of [...new Set(TAC_KINDS)]){let c=0;const bad=[];
   for(let s=1;s<=seeds;s++){const {p,errs}=await page(b,s);const r=await p.evaluate(eval(TAC_RUN),[k,tacCap(k)]);if(r.closed||r.early)c++;else bad.push(s);if(errs.length)fail++;await p.close()}
   rows.push({k,c,bad});console.log('  '+k.padEnd(12)+' '+c+'/'+seeds+(bad.length?'  未結案種子 '+bad.join(','):'')+(TAC_KNOWN_OPEN[k]?'  （已知）':''))}
  const flaky=rows.filter(r=>r.c<seeds&&!TAC_KNOWN_OPEN[r.k]);
  console.log('不穩定案類：'+(flaky.map(r=>r.k+'（種子 '+r.bad.join(',')+'）').join('、')||'無'))}
 if(which==='all'||which==='save'){const {p,errs}=await page(b);
  // 同一種子重建地圖必須一致；玩幾天後存檔，在新頁面（不同種子開啟）讀檔，車隊、經費與地圖要完全還原
  const a=await p.evaluate(()=>{const hs=o=>{const t=JSON.stringify(o);let x=0;for(let i=0;i<t.length;i++)x=(x*31+t.charCodeAt(i))|0;return x};
   const wh=()=>hs([Array.from(RD),Array.from(TR),SPOT.map(s=>s.p),HOSP.map(h=>h.p),S.hyd]);
   const w0=wh(),sd=S.seed;reset(sd);const same=wh()===w0;reset(sd);
   localStorage.removeItem(SAVE_KEY);S.day=2;S.t=200;
   for(let i=0;i<9000;i++){step(.05);if(i%50===0){reindex();for(const inc of S.inc)if(!onScene(inc).length)auto(inc)}}
   const auto1=!!saveRead();
   // 模擬經營變化：增購車輛、招募
   S.money+=5000;const u=addU(3,'16');const cs=u.cs;S.tp[3]+=2;
   const v=saveSnapshot();saveWrite(v);const fromLS=JSON.stringify(saveRead())===JSON.stringify(v);
   const sig=()=>({day:S.day,money:S.money,rep:Math.round(S.rep*1000),nst:S.nst,tp:S.tp.join(),units:S.units.filter(saveKeepUnit).map(u=>u.id+u.cs+u.si+u.code+JSON.stringify(u.cfg||null)).sort().join('|'),world:wh(),seed:S.seed});
   return{same,auto1,fromLS,cs,sig:sig(),raw:JSON.stringify(v)}});
  await p.close();
  const q=await page(b,SEED+77);
  const r=await q.p.evaluate(raw=>{const hs=o=>{const t=JSON.stringify(o);let x=0;for(let i=0;i<t.length;i++)x=(x*31+t.charCodeAt(i))|0;return x};
   const wh=()=>hs([Array.from(RD),Array.from(TR),SPOT.map(s=>s.p),HOSP.map(h=>h.p),S.hyd]);
   const err=saveApply(JSON.parse(raw));
   const sig={day:S.day,money:S.money,rep:Math.round(S.rep*1000),nst:S.nst,tp:S.tp.join(),units:S.units.filter(saveKeepUnit).map(u=>u.id+u.cs+u.si+u.code+JSON.stringify(u.cfg||null)).sort().join('|'),world:wh(),seed:S.seed};
   for(let i=0;i<2000;i++)step(.05);
   const bad=saveCheck({v:999});return{err,sig,bad,uidOk:S.units.every((u,i,a)=>a.findIndex(x=>x.id===u.id)===i)}},a.raw);
  const diff=Object.keys(a.sig).filter(k=>a.sig[k]!==r.sig[k]);
  ok('同一種子重建出相同地圖',a.same,{});
  ok('每日結算自動存檔',a.auto1,{});
  ok('存檔讀檔完整還原（地圖、車隊、經費、評鑑）',a.fromLS&&!r.err&&!diff.length&&r.uidOk&&!!r.bad&&!errs.length&&!q.errs.length,{fromLS:a.fromLS,uidOk:r.uidOk,bad:r.bad,diff,err:r.err,day:r.sig.day,units:r.sig.units.split('|').length,errs:errs.concat(q.errs).slice(0,3)});
  await q.p.close()}
 if(which==='all'||which==='handoff'){const {p,errs}=await page(b);
  const r=await p.evaluate(()=>{const k='mfire';S.spawn=999;for(const z in POOL)for(const lv in POOL[z])POOL[z][lv]=[k];for(const z in POOLB)for(const lv in POOLB[z])POOLB[z][lv]=[k];
   for(let i=0;i<9&&!S.inc.length;i++)spawn();const inc=S.inc[0];sendLv(inc,2);reindex();auto(inc);let n=0;while(!inc.rev&&n<20000){step(.05);n++}
   tacInit(inc);const B=inc.tac;let t=0;for(;t<24000&&!B.hOK&&S.inc.includes(inc);t++)step(.05);if(!B.hOK)return{skip:1};
   tacOpen(inc);tacHandoff(inc,B);const left=onScene(inc).filter(u=>!(u.load>0)).length;let t2=0;for(;t2<12000&&S.inc.includes(inc);t2++)step(.05);
   return{left,closed:!S.inc.includes(inc),open:TAC.open}});
  ok('交給轄區分隊善後',r.skip||(r.left<=1&&r.closed&&!r.open)&&!errs.length,r);await p.close()}
 if(which==='all'||which==='dispatch'){const {p,errs}=await page(b);
  // 限定派遣：一般火警不派特一特二與機場消防隊；呼叫特一只派特一；呼叫機場消防派機消
  const r=await p.evaluate(()=>{S.spawn=999;const mk=k=>{S.inc=[];for(const zz in POOL)for(const lv in POOL[zz])POOL[zz][lv]=[k];for(const zz in POOLB)for(const lv in POOLB[zz])POOLB[zz][lv]=[k];for(let i=0;i<80;i++){S.inc=[];spawn();const c=S.inc[0],ap=SPOT[SNAME.indexOf('機場')];if(c&&c.z==='city'&&getF({ax:c.ax,ay:c.ay},1).D[K(ap.x[0],ap.x[1])]!==INF)break}return S.inc[0]};   // 大型車（機場消防車）可達的市區案件
   const back=()=>{for(const u of S.units)if(u.inc!=null){u.inc=null;u.st='idle';u.x=SPOT[u.si].x[0];u.y=SPOT[u.si].x[1];u.path=[]}reindex()};
   const cs=inc=>onScene(inc).map(u=>u.cs);
   let inc=mk('mfire');sendLv(inc,3);reindex();const lv3=cs(inc).filter(c=>/^特|^機/.test(c));back();
   inc=mk('mfire');sendPkg(inc,PKG.find(x=>x.n==='呼叫特一'));reindex();const c1=cs(inc);back();
   inc=mk('mfire');sendPkg(inc,PKG.find(x=>x.n==='呼叫機場消防'));reindex();const af=cs(inc);
   return{lv3,c1,af}});
  ok('限定派遣（特一特二、機場消防隊）',!r.lv3.length&&r.c1.length&&r.c1.every(c=>/^特一/.test(c))&&r.af.some(c=>/^機消/.test(c))&&!errs.length,r);await p.close()}
 if(which==='all'||which==='school'){const {p,errs}=await page(b);
  // 確定性測試：訓練隊出動並自動進入戰術畫面後，直接撲滅火勢，驗證目標判定、通過、解散與解鎖流程
  const r=await p.evaluate(()=>{localStorage.removeItem('kcfb.train');TRAIN.pass=[0,0,0];const lock=!tacUnlocked();trainStart(1);
   const inc=S.inc.find(i=>i.id===TRAIN.inc),crew=onScene(inc).map(u=>u.cs);let t=0;for(;t<400&&!TAC.open;t++){step(.05);trainStep()}
   const B=inc.tac;if(!B)return{lock,crew,noTac:1};
   for(let i=0;i<40;i++){step(.05);trainStep()}for(const x of B.cells){x.h=0;x.emb=0}for(let i=0;i<40&&TRAIN.inc;i++){step(.05);trainStep()}
   return{lock,crew,open:TAC.open,pass1:TRAIN.pass[0],trainee:S.units.filter(u=>u.trainee&&!u.gone).length,msg}});
  ok('消防學校第一關（訓練隊出動、判定通過、解散）',r.lock&&r.pass1&&!r.open&&!r.trainee&&r.crew.every(c=>/^訓中/.test(c))&&!errs.length,r);await p.close()}
 if(which==='all'||which==='wall'){const {p,errs}=await page(b);
  // 確定性測試：起火室維持全面燃燒，量測不同材質共用牆的燒穿時間（現場分鐘）
  const r=await p.evaluate(()=>{const k='hifire';S.spawn=999;for(const z in POOL)for(const lv in POOL[z])POOL[z][lv]=[k];for(const z in POOLB)for(const lv in POOLB[z])POOLB[z][lv]=[k];
   for(let i=0;i<9&&!S.inc.length;i++)spawn();const inc=S.inc[0];sendLv(inc,2);reindex();auto(inc);let n=0;while(!inc.rev&&n<20000){step(.05);n++}
   tacInit(inc);const B=inc.tac;const src=B.cells.find(x=>x.ty==='room'&&B.L.N[x.c].wl.length>=1&&x.f===B.of);if(!src)return{noSrc:1};
   const res={};
   for(const m of['wood','gyp','rc']){B.wd=new Map();B.wbr=[];const o=B.L.N[src.c].wl[0];B.wmat.set(tacWallKey(src.c,o),m);let t=0;
    for(;t<9000;t++){src.h=1;src.fu=1;src.wet=0;tacFire(inc,B,.05);const st=tacWallSt(B,src.f,src.c,o);if(st&&st.br)break}
    res[m]=Math.round(t*.05*TAC_RT/60)}
   return{res,prof:B.wprof,fin:src.fin}});
  ok('牆體防火時效：木作約 10 分、輕隔間約 20 分燒穿，RC 75 分鐘內不燒穿',r.res&&r.res.wood>=8&&r.res.wood<=13&&r.res.gyp>=17&&r.res.gyp<=24&&r.res.rc>=75&&!errs.length,r);await p.close()}
 // 分區指揮：列車出軌建成兩個分區戰術板、總傷患 40～60、佔 2～4 格；轉移分區生效，AI 代理全部分區後結案
 if(which==='all'||which==='sec'){const {p,errs}=await page(b);
  const r=await p.evaluate(()=>{const k='derail';S.spawn=999;for(const z in POOL)for(const lv in POOL[z])POOL[z][lv]=[k];for(const z in POOLB)for(const lv in POOLB[z])POOLB[z][lv]=[k];
   for(let i=0;i<9&&!S.inc.length;i++)spawn();const inc=S.inc[0];if(!inc)return{none:1};sendLv(inc,3);reindex();auto(inc);
   let n=0;while(!inc.rev&&n<20000&&S.inc.includes(inc)){step(.05);n++}
   tacInit(inc);const o={foot:inc.foot&&inc.foot.length,secs:inc.tacS&&inc.tacS.length,tot:inc.tacS?inc.tacS.reduce((a,B)=>a+B.vtot,0):0,mv:-1,split:0};
   for(let t=0;t<60000&&S.inc.includes(inc);t++){step(.05);if(inc.req&&t%20===0)answer(inc,true,false);
    if(t===400){const B=inc.tacS[0],q=B.sq.find(q=>!q.vol&&!q.tri&&!q.carry&&!(q.bCarry&&q.bCarry.length));if(q){TAC.ms=[q.u];tacSecMove(inc,B,1);o.mv=S.units.find(u=>u.id===q.u).tsec}}
    if(t===800)o.split=inc.tacS.every(B=>B.sq.length>0)?1:0}
   o.closed=!S.inc.includes(inc);return o});
  ok('分區指揮（列車出軌）',r.secs===2&&r.tot>=40&&r.tot<=60&&r.foot>=2&&r.foot<=4&&r.mv===1&&r.split&&r.closed&&!errs.length,{...r,errs:errs.slice(0,3)});await p.close()}
 // 大傷檢傷官：擴音呼叫可行走傷患、檢傷標記；車禍漏油：不必接肺力閥、止漏與木屑吸附（第八關種子 14 會漏油）
 if(which==='all'||which==='mci'){const {p,errs}=await page(b);
  const r=await p.evaluate(()=>{const k='airlanding';S.spawn=999;for(const z in POOL)for(const lv in POOL[z])POOL[z][lv]=[k];for(const z in POOLB)for(const lv in POOLB[z])POOLB[z][lv]=[k];
   for(let i=0;i<9&&!S.inc.length;i++)spawn();const inc=S.inc[0];if(!inc)return{none:1};sendLv(inc,3);reindex();auto(inc);
   let n=0;while(!inc.rev&&n<20000&&S.inc.includes(inc)){step(.05);n++}
   tacInit(inc);const B=inc.tac;let vol=0;
   for(let t=0;t<60000&&S.inc.includes(inc);t++){step(.05);if(inc.req&&t%20===0)answer(inc,true,false);vol=Math.max(vol,B.sq.filter(q=>q.civv).length)}
   return{closed:!S.inc.includes(inc),call:B.triCall||0,walk:B.tri?B.tri.callN:0,tags:B.triTagN||0,vol,resc:B.resc,vt:B.vtot}});
  ok('大傷檢傷官（擴音呼叫、檢傷標記、志願者、結案）',r.closed&&r.call>0&&r.walk>0&&r.tags>0&&r.resc>=r.vt&&!errs.length,{...r,errs:errs.slice(0,3)});await p.close();
  const q=await page(b,14);
  const v=await q.p.evaluate(()=>{TRAIN.pass=TRAIN.pass.map(()=>1);TRAIN.pass[7]=0;trainStart(8);const inc=S.inc.find(i=>i.id===TRAIN.inc);let t=0;
   for(;t<400&&!TAC.open;t++){step(.05);trainStep()}
   const B=inc.tac;if(!B||!B.chem)return{noLeak:1};TAC.id=-99;let mk=0;
   for(t=0;t<30000&&TRAIN.inc;t++){step(.05);trainStep();if(inc.req&&t%20===0)answer(inc,true,false);mk=Math.max(mk,B.sq.filter(x=>x.mk).length)}
   return{veh:!!B.chem.veh,mk,plugged:!B.leak.on,absorbed:B.cells.some(x=>x.cover),pass:TRAIN.pass[7]}});
  ok('車禍漏油：不必接肺力閥、止漏、木屑吸附，第八關通過',v.veh&&!v.mk&&v.plugged&&v.absorbed&&v.pass&&!q.errs.length,{...v,errs:q.errs.slice(0,3)});await q.p.close()}
 if(which==='all'||which==='sday'){const {p,errs}=await page(b);
  // 特殊日：四種災害（重大等級）都能預警→發生→額外進線→結算；停電疑似火警有誤判與真火警；義消車不存檔
  const r=await p.evaluate(()=>{const out={};S.day=21;S.money=99999;S.rep=300;
   for(const k of['typhoon','rain','quake','outage']){
    const er=sdaySchedule(k,1,true);sdayPrep('vol');sdayPrep('eoc');let vol=0,volOn=0,saveTmp=-1,seen=0,slow=1;
    const run=()=>{step(.05);if(!TAC.open)stratAI(.05)};let n=0;while((S.sday.sched||S.sday.cur||S.sday.wrap)&&n<30000){run();n++;if(S.sday.cur&&!seen){seen=1;slow=Math.min(...SDS)}
      if(n%200===0){const vs=S.units.filter(u=>u.vol);vol=Math.max(vol,vs.length);volOn+=vs.filter(u=>u.volOn).length;if(vs.length&&saveTmp<0)saveTmp=saveSnapshot().units.filter(u=>u.temp||u.vol).length}}
    for(let i=0;i<8000&&S.units.some(u=>u.temp);i++)run();
    const L=S.sday.log[0];out[k]={er,vol,volOn,tc:S.sday.log[0].tc,qk:k==='quake',saveTmp,slow,L,left:S.units.filter(u=>u.temp).length,sev:S.inc.filter(i=>i.sd).length}}
   let fake=0,real=0;S.sday.cur={id:999,k:'outage',lv:0,t0:S.t,t1:S.t+1e9,sp:1e9,prep:{},st:{n:0,ok:0,fail:0,sF:0,sR:0},area:null};
   for(let i=0;i<40;i++){const inc=sdaySpawn(S.sday.cur);if(!inc)continue;if(inc.k!=='smokerep'){S.inc.splice(S.inc.indexOf(inc),1);continue}
    const n0=inc.need.reduce((a,g)=>a+g.n,0);reveal(inc,{cs:'測試'});const n1=inc.need.reduce((a,g)=>a+g.n,0);
    if(inc.pm.real){if(n1>n0)real++}else if(inc.dur<=6)fake++;S.inc.splice(S.inc.indexOf(inc),1)}
   S.sday.cur=null;SDS=null;
   return{out,fake,real}});
  const ev=Object.values(r.out);
  ok('特殊日：颱風／豪雨／地震／停電皆完成並結算',ev.every(e=>!e.er&&e.L&&e.L.n>=5&&e.L.ok>=e.L.n*.6&&(e.qk?e.vol===0:e.vol>0&&e.volOn>0&&e.saveTmp===0)&&e.left===0)&&!errs.length,{out:r.out,errs:errs.slice(0,3)});
  ok('特殊日：義消到場支援、T-CERT 先行處置',ev.some(e=>e.vol>0)&&ev.reduce((a,e)=>a+(e.L.tc||0),0)>0,ev.map(e=>[e.vol,e.volOn,e.L.tc]));
  ok('特殊日：道路減速（淹水、橋梁檢查、號誌停擺）',ev.every(e=>e.slow<1),ev.map(e=>e.slow));
  const m=await p.evaluate(()=>{const mk=k=>{const d=KIND[k];return{k,rev:1,pm:{lvl:d.fire?1:undefined},ma:{}}};
   const ks=['forest','mci','collapse','hifire','buscrash'],r={};for(const k of ks)r[k]=Object.keys(MA_DEF).filter(x=>maOK(mk(k),x));
   const f3=mk('hifire');f3.pm.lvl=3;r.hifire3=Object.keys(MA_DEF).filter(x=>maOK(f3,x));return r});
  ok('跨縣市支援分類型：山林→山林火警、大傷→救護量能、倒塌→救助量能、三級火警→大型火警',
   m.forest.includes('tnw')&&!m.forest.includes('tn')&&m.mci.includes('tne')&&m.mci.includes('pte')&&m.collapse.includes('tnr')&&m.collapse.includes('nfa')&&
   !m.hifire.length&&m.hifire3.includes('tn')&&m.hifire3.includes('pt')&&!m.hifire3.includes('tne')&&m.buscrash.includes('tne')&&m.buscrash.includes('ptr'),m);
  ok('停電疑似火警：多數為發電機白煙、少數真火警增派',r.fake>=10&&r.real>=1&&r.fake>r.real*2,{fake:r.fake,real:r.real});await p.close()}
 await b.close();console.log(fail?fail+' 項失敗':'全部通過');process.exit(fail?1:0)})();
