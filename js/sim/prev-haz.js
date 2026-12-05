// 危險物品管理科（日後併入「火災預防科」的一個業務區塊）：
// 列管場所（加油站、液化石油氣分裝場、化工廠、冷凍倉儲、粉塵工廠、儲能案場）的合規率會逐日下滑；
// 玩家從局本部排定安全檢查（以公務勤務派車），發現違規依消防法裁處罰鍰並限期改善、到期複查。
// 合規率影響：(1) 對應案類的發生權重 (2) 該類案件發生在列管場所的機率
// (3) 發生在近期檢查合格的場所時，已掌握化學品資料（戰術畫面免化物辨識）、處置時間縮短
'use strict';
const HAZ_T={
 gas:{n:'加油站',ic:'⛽',k:['gasstn'],z:['city'],cnt:4,p:.75},
 lpg:{n:'液化石油氣分裝場',ic:'🛢',k:['gasblast'],z:['city','industry'],cnt:2,p:.6},
 chem:{n:'化工廠',ic:'⚗',k:['chemfire','chem','majorind'],z:['industry','city'],cnt:3,p:.5},
 cold:{n:'冷凍倉儲（液氨）',ic:'❄',k:['nh3leak'],z:['industry','port','city'],cnt:1,p:.8},
 dust:{n:'粉塵作業工廠',ic:'🌫',k:['dustexp'],z:['industry','city'],cnt:1,p:.8},
 bess:{n:'儲能案場',ic:'🔋',k:['bessfire'],z:['industry','city','rural'],cnt:1,p:.8}};
const HAZ_MAXRUN=2;                 // 同時執行的檢查上限（科內檢查人力）
const HAZ_DECAY=.025;               // 每日合規率下滑
const HAZ_RE_D=3;                   // 違規限期改善天數（到期須複查）
const HAZ_FRESH_D=20;               // 檢查合格後，現場資料視為最新的天數
const HAZ_CODES=['41','11','16'];   // 可執行檢查的車種（指揮車優先，其次幫浦車）
// 地圖生成後依地圖種子產生列管場所（獨立亂數，不影響模擬亂數序列）
function hazGen(){
 let st=((S.seed||1)^0x9e3779b9)>>>0;
 const R=()=>{let t=st=(st+0x6D2B79F5)>>>0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 const sites=[],used=[];let id=1;
 for(const t of Object.keys(HAZ_T)){const T=HAZ_T[t];
  for(let n=0;n<T.cnt;n++){
   let cand=[];
   for(const z of T.z){cand=SPAWNC.filter(c=>zoneOf(c[0],c[1])===z&&(z!=='city'||inCity(c[0],c[1]))&&!lmkAt(c[0],c[1])&&used.every(u=>Math.abs(u[0]-c[0])+Math.abs(u[1]-c[1])>=5));if(cand.length)break}
   if(!cand.length)continue;
   const c=cand[Math.floor(R()*cand.length)],a=nbRoad(c[0],c[1]);if(!a)continue;
   used.push(c);
   // 路名不重複（同路名多處時加「二」「三」區分）
   let rd=RDN[Math.floor(R()*RDN.length)]+'路';const dup=sites.filter(x=>x.addr===rd||x.addr.startsWith(rd+'（')).length;if(dup)rd+='（'+'二三四五六'[Math.min(4,dup-1)]+'）';
   sites.push({id:id++,t,n:T.n+'（'+rd+'）',addr:rd,x:c[0],y:c[1],ax:a[0],ay:a[1],comp:+(.4+R()*.35).toFixed(2),last:0,re:0,nInsp:0,nViol:0})}}
 return{sites,log:[],fineTot:0}}
function hazEnsure(){if(!S.hz&&SPAWNC.length)S.hz=hazGen();return S.hz}
const hazSite=id=>(S.hz&&S.hz.sites.find(s=>s.id===id))||null;
const hazRun=()=>S.duties.filter(d=>d.haz).length;
function hazLog(s,t){S.hz.log.unshift({day:S.day,t:Math.round(S.t),n:s.n,s:t});if(S.hz.log.length>24)S.hz.log.length=24}
// 單一場所的風險倍率：合規 0.5 → 1.0；0.95 → 0.46；0.15 → 1.42
const hazRisk=s=>.4+1.2*(1-s.comp);
// 案類 k 的發生權重倍率（所有同類場所平均）；非列管案類回傳 1
function hazKindMult(k){
 const H=S&&S.hz;if(!H)return 1;
 const ts=Object.keys(HAZ_T).filter(t=>HAZ_T[t].k.includes(k));if(!ts.length)return 1;
 const ss=H.sites.filter(s=>ts.includes(s.t));if(!ss.length)return 1;
 return ss.reduce((a,s)=>a+hazRisk(s),0)/ss.length}
// 列管案類發生時，依類型機率改發生在某個列管場所（合規越差越容易被抽中）
function hazSpawn(k){
 const H=hazEnsure();if(!H)return null;
 const t=Object.keys(HAZ_T).find(t=>HAZ_T[t].k.includes(k));if(!t)return null;
 const ss=H.sites.filter(s=>s.t===t&&!S.inc.some(i=>i.hzSite===s.id));if(!ss.length||rng()>=HAZ_T[t].p)return null;
 const tot=ss.reduce((a,s)=>a+hazRisk(s),0);let r=rng()*tot,s=ss[ss.length-1];
 for(const x of ss){r-=hazRisk(x);if(r<=0){s=x;break}}
 const inc=makeInc(k,[s.x,s.y],[s.ax,s.ay],zoneOf(s.x,s.y),true,{ax:s.ax,ay:s.ay});
 if(!inc)return null;
 inc.hzSite=s.id;inc.n=KIND[k].n+'（'+s.n+'）';
 const fresh=s.comp>=.7&&s.last&&S.day-s.last<=HAZ_FRESH_D;
 if(fresh){inc.hzInfo=1;inc.dur*=.85}
 else if(s.comp<.35)inc.dur*=1.15;
 hazRadio(inc);
 return inc}
// 受理時的列管資料提示（無線電）
function hazRadio(inc){
 const s=inc.hzSite&&hazSite(inc.hzSite);if(!s)return;
 radio(inc,'受理',inc.hzInfo?'本址為列管'+HAZ_T[s.t].n+'，第 '+s.last+' 日檢查合格：已掌握危險物品種類、存量與緊急遮斷位置，資料已傳送出勤單位。':
  s.comp<.35?'本址為列管'+HAZ_T[s.t].n+'，近期檢查紀錄不良（合規 '+Math.round(s.comp*100)+'%），可能有超量儲存或安全設備失效，請提高警覺！':
  '本址為列管'+HAZ_T[s.t].n+'，列管資料已逾期，到場後請先確認危險物品種類。')}
// 戰術畫面：近期檢查合格的場所，化學品已辨識
function hazTacInit(inc,B){
 if(!inc.hzInfo)return;
 if(B.chem&&!B.chemK){B.chemK=1;radio(inc,'受理','依危險物品列管資料：場內為'+B.chem.n+'，免再執行化物辨識，請依建議防護等級進入。')}}
// 每日：合規率下滑、改善期限到期
function hazDaily(){
 const H=hazEnsure();if(!H)return;
 for(const s of H.sites){
  s.comp=Math.max(.15,+(s.comp-HAZ_DECAY).toFixed(3));
  if(s.re&&S.day>s.re){s.re=0;s.comp=Math.max(.15,s.comp-.15);hazLog(s,'逾期未複查：業者未完成改善，合規率下降')}}}
// 排定檢查：派最近的待命指揮車／幫浦車前往（以公務勤務執行）；回傳錯誤訊息，成功回傳 ''
function hazInspect(id){
 const H=hazEnsure(),s=hazSite(id);if(!H||!s)return'找不到列管場所';
 if(S.duties.some(d=>d.haz===id))return s.n+' 已在檢查中';
 if(s.last===S.day&&!s.re)return s.n+' 今日已檢查過';
 if(hazRun()>=HAZ_MAXRUN)return'檢查人力已滿（同時最多 '+HAZ_MAXRUN+' 件）';
 const d=/** @type {Duty} */({id:uid++,n:(s.re?'危險物品複查：':'危險物品檢查：')+s.n,code:'41',dur:50,rep:1.2,sc:30,x:s.x,y:s.y,ax:s.ax,ay:s.ay,left:1e9,unit:null,run:0,addr:s.addr,haz:id});
 let best=null,bp=null,bd=INF;
 for(const code of HAZ_CODES){
  for(const u of S.units){if(u.st!=='idle'||u.code!==code)continue;const e=Math.abs(u.x-s.x)+Math.abs(u.y-s.y);if(e>=bd)continue;
   const p=chase(getF(d,modeOf(u.code)),u);if(p){best=u;bp=p;bd=e}}
  if(best)break}
 if(!best)return'沒有可執行檢查的待命車輛（指揮車或幫浦車）';
 d.code=best.code;d.unit=best.id;S.duties.push(d);
 best.path=bp;best.st='dgo';best.turn=5+rng()*4;best.duty=d.id;best.inc=null;reindex();
 return''}
// 檢查完成：合格提升合規率；違規裁處罰鍰並限期改善
function hazInspDone(d){
 const s=hazSite(d.haz);if(!s)return;
 const re=!!s.re;s.last=S.day;s.nInsp++;
 if(re){
  if(rng()<.85){s.re=0;s.comp=+Math.min(.97,.88+rng()*.08).toFixed(2);hazLog(s,'複查合格，缺失均已改善（合規 '+Math.round(s.comp*100)+'%）');return}
  const f=Math.round(6+rng()*4);S.money+=f;acctLog('fine',f);S.hz.fineTot+=f;s.re=S.day+HAZ_RE_D;s.nViol++;
  hazLog(s,'複查仍未改善：再處罰鍰 '+f+' 萬，重新限期 '+HAZ_RE_D+' 日改善');return}
 if(rng()<(1-s.comp)*.9){
  const items=1+(rng()<.4?1:0)+(rng()<(1-s.comp)*.5?1:0);
  const VI=['儲存量超過核准量','安全距離不足','靜電接地失效','緊急遮斷閥故障','滅火設備未定期檢修','未設置洩漏偵測警報','管理人員未在場'];
  const what=[];for(let i=0;i<items;i++){const v=VI[Math.floor(rng()*VI.length)];if(!what.includes(v))what.push(v)}
  let f=0;for(let i=0;i<items;i++)f+=2+Math.round(rng()*8);   // 消防法：公共危險物品違規處新臺幣 2 萬～10 萬元罰鍰（每項）
  S.money+=f;acctLog('fine',f);S.hz.fineTot+=f;
  s.nViol++;s.re=S.day+HAZ_RE_D;s.comp=+Math.max(s.comp,.55).toFixed(2);
  hazLog(s,'查獲違規 '+items+' 項（'+what.join('、')+'）：罰鍰 '+f+' 萬，限期 '+HAZ_RE_D+' 日改善（第 '+s.re+' 日前複查）');
  msg='危險物品檢查：'+s.n+' 查獲違規，罰鍰 '+f+' 萬';return}
 s.comp=+Math.min(.97,s.comp+.3+rng()*.1).toFixed(2);
 hazLog(s,'檢查合格（合規 '+Math.round(s.comp*100)+'%）');
 msg='危險物品檢查：'+s.n+' 合格'}
