// 危險物品管理科（日後併入「火災預防科」的一個業務區塊）：
// 列管場所（加油站、液化石油氣分裝場、化工廠、冷凍倉儲、粉塵工廠、儲能案場）的合規率會逐日下滑；
// 科內每日自動排定安全檢查（以各分隊警備車公務執行），違規依消防法自動裁處罰鍰並限期改善、到期複查；
// 玩家只需決定兩難事項：民代關說、業者請求寬限。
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
const HAZ_DAYQ=3;                   // 每日自動排定的檢查件數上限
const HAZ_CYCLE=10;                 // 例行檢查週期（日）：超過即排入檢查
const HAZ_DLG_D=2;                  // 兩難事項未裁示的期限（日）：逾期依法處理
const HAZ_DECAY=.025;               // 每日合規率下滑
const HAZ_RE_D=3;                   // 違規限期改善天數（到期須複查）
const HAZ_FRESH_D=20;               // 檢查合格後，現場資料視為最新的天數
const HAZ_CODES=['警','41'];        // 可執行檢查的車種（警備車為主，無警備車時由指揮車執行）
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
function hazEnsure(){
 if(!S.hz&&SPAWNC.length)S.hz=hazGen();
 if(S.hz){if(!S.hz.dlg)S.hz.dlg=[];if(!S.hz.q)S.hz.q={day:0,n:0}}   // 舊存檔補欄位
 return S.hz}
const hazSite=id=>(S.hz&&S.hz.sites.find(s=>s.id===id))||null;
const hazRun=()=>S.duties.filter(d=>d.haz).length;
function hazLog(s,t){S.hz.log.unshift({day:S.day,t:Math.round(S.t),n:s.n,s:t});if(S.hz.log.length>24)S.hz.log.length=24}
// 單一場所的風險倍率：合規 0.5 → 1.0；0.95 → 0.46；0.15 → 1.42
const hazRisk=s=>s.shut?.1:.4+1.2*(1-s.comp);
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
 const ss=H.sites.filter(s=>s.t===t&&!s.shut&&!S.inc.some(i=>i.hzSite===s.id));if(!ss.length||rng()>=HAZ_T[t].p)return null;
 const tot=ss.reduce((a,s)=>a+hazRisk(s),0);let r=rng()*tot,s=ss[ss.length-1];
 for(const x of ss){r-=hazRisk(x);if(r<=0){s=x;break}}
 const inc=makeInc(k,[s.x,s.y],[s.ax,s.ay],zoneOf(s.x,s.y),true,{ax:s.ax,ay:s.ay});
 if(!inc)return null;
 inc.hzSite=s.id;inc.nm=KIND[k].n+'（'+s.n+'）';
 const fresh=s.comp>=.7&&s.last&&S.day-s.last<=HAZ_FRESH_D;
 if(fresh){inc.hzInfo=1;inc.dur*=.85}
 else if(s.comp<.35)inc.dur*=1.15;
 hazRadio(inc);hazBlame(inc,s);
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
 for(const g of H.dlg.slice())if(S.day-g.day>=HAZ_DLG_D){const m=hazDecide(g.id,'law');const s=hazSite(g.site);if(s)hazLog(s,'逾期未裁示，依法處理');if(m)msg=m}
 if(H.budCut){const c=Math.min(S.money,H.budCut);S.money-=c;acctLog('budget',-c);H.budCut=0;if(c)msg='民代刪減預算：公務預算 -'+c+' 萬'}
 for(const s of H.sites){
  if(s.shut&&S.day>s.shut)s.shut=0;
  if(s.grace&&S.day>s.grace)s.grace=0;
  s.comp=Math.max(.15,+(s.comp-HAZ_DECAY).toFixed(3));
  if(s.re&&S.day>s.re){s.re=0;s.comp=Math.max(.15,s.comp-.15);hazLog(s,'逾期未複查：業者未完成改善，合規率下降')}}}
// 場所是否到期需檢查：待複查 > 合規低 > 超過例行週期；回傳排序分數（越大越優先），0 表示不需
function hazDue(s){
 if(S.duties.some(d=>d.haz===s.id)||(s.last===S.day)||S.hz.dlg.some(g=>g.site===s.id))return 0;
 if(s.re)return 3+(S.day>=s.re-1?1:0);
 const age=s.last?S.day-s.last:99;
 if(s.comp<.5)return 2+(1-s.comp);
 return age>=HAZ_CYCLE?1+Math.min(1,age/60):0}
// 派車執行檢查（警備車優先）；回傳錯誤訊息，成功回傳 ''
function hazInspect(id){
 const H=hazEnsure(),s=hazSite(id);if(!H||!s)return'找不到列管場所';
 if(S.duties.some(d=>d.haz===id))return s.n+' 已在檢查中';
 if(hazRun()>=HAZ_MAXRUN)return'檢查人力已滿（同時最多 '+HAZ_MAXRUN+' 件）';
 const d=/** @type {Duty} */({id:uid++,n:(s.re?'危險物品複查：':'危險物品檢查：')+s.n,code:'警',dur:50,rep:.4,sc:20,x:s.x,y:s.y,ax:s.ax,ay:s.ay,left:1e9,unit:null,run:0,addr:s.addr,haz:id});
 const u=dutyNearest(d,HAZ_CODES);
 if(!u)return'沒有可執行檢查的待命警備車';
 dutyAssign(d,u);return''}
// 公務派車：依車種順序找最近、可到達的待命車
function dutyNearest(d,codes){
 for(const code of codes){let best=null,bp=null,bd=INF;
  for(const u of S.units){if(u.st!=='idle'||u.code!==code||u.temp)continue;const e=Math.abs(u.x-d.x)+Math.abs(u.y-d.y);if(e>=bd)continue;
   const p=chase(getF(d,modeOf(u.code)),u);if(p){best=u;bp=p;bd=e}}
  if(best){best._dp=bp;return best}}
 return null}
function dutyAssign(d,u){
 d.code=u.code;d.unit=u.id;S.duties.push(d);
 u.path=u._dp;delete u._dp;u.st='dgo';u.turn=5+rng()*4;u.duty=d.id;u.inc=null;reindex()}
// 自動排程：每 8 秒（遊戲時間）檢查一次；每日最多 HAZ_DAYQ 件，同時最多 HAZ_MAXRUN 件
function hazAuto(){
 const H=S.hz;if(!H||TRAIN.inc)return;
 if(S.t<(H.nextT||0))return;H.nextT=S.t+8;
 // 清理：執行車輛已被改派的檢查勤務
 for(let i=S.duties.length-1;i>=0;i--){const d=S.duties[i];if(!d.haz)continue;const u=S.units.find(x=>x.id===d.unit);
  if(!u||u.duty!==d.id){S.duties.splice(i,1);if(u&&u.duty===d.id)u.duty=null}}
 if(H.q.day!==S.day)H.q={day:S.day,n:0};
 if(H.q.n>=HAZ_DAYQ||hazRun()>=HAZ_MAXRUN)return;
 let best=null,bs=0;for(const s of H.sites){const v=hazDue(s);if(v>bs){bs=v;best=s}}
 if(best&&!hazInspect(best.id))H.q.n++}
// 檢查完成：合格提升合規率；違規裁處罰鍰並限期改善（部分情況產生兩難事項，待局長裁示）
function hazInspDone(d){
 const s=hazSite(d.haz);if(!s)return;
 const re=!!s.re;s.last=S.day;s.nInsp++;
 if(re){
  if(rng()<.85){s.re=0;s.comp=+Math.min(.97,.88+rng()*.08).toFixed(2);hazLog(s,'複查合格，缺失均已改善（合規 '+Math.round(s.comp*100)+'%）');return}
  const f=Math.round(6+rng()*4);
  // 複查未過：業者常以設備採購、施工期程為由請求寬限
  if(rng()<.5){hazDlg('grace',s,f,'複查仍未改善，業者以「'+pick(['改善工程需廠商排程','防爆設備進口需時','需停產才能施工','主管機關審查中'])+'」為由，申請寬限 7 日');return}
  hazFine(s,f,'複查仍未改善：再處罰鍰 '+f+' 萬，重新限期 '+HAZ_RE_D+' 日改善');return}
 if(rng()<(1-s.comp)*.9){
  const items=1+(rng()<.4?1:0)+(rng()<(1-s.comp)*.5?1:0);
  const VI=['儲存量超過核准量','安全距離不足','靜電接地失效','緊急遮斷閥故障','滅火設備未定期檢修','未設置洩漏偵測警報','管理人員未在場'];
  const what=[];for(let i=0;i<items;i++){const v=VI[Math.floor(rng()*VI.length)];if(!what.includes(v))what.push(v)}
  let f=0;for(let i=0;i<items;i++)f+=2+Math.round(rng()*8);   // 消防法：公共危險物品違規處新臺幣 2 萬～10 萬元罰鍰（每項）
  s.nViol++;
  const txt='查獲違規 '+items+' 項（'+what.join('、')+'）';
  // 重罰時民代常出面關說
  if(f>=8&&rng()<.45){hazDlg('lobby',s,f,txt+'，擬罰鍰 '+f+' 萬；'+pick(['轄區市議員服務處','地方里長','業者所屬公會理事長','某立委辦公室'])+'來電，希望「從輕發落、給業者一次機會」');return}
  hazFine(s,f,txt+'：罰鍰 '+f+' 萬，限期 '+HAZ_RE_D+' 日改善（第 '+(S.day+HAZ_RE_D)+' 日前複查）');
  msg='危險物品檢查：'+s.n+' 查獲違規，罰鍰 '+f+' 萬';return}
 s.comp=+Math.min(.97,s.comp+.3+rng()*.1).toFixed(2);
 hazLog(s,'檢查合格（合規 '+Math.round(s.comp*100)+'%）')}
// 依法裁處：收取罰鍰、限期改善
function hazFine(s,f,txt){
 S.money+=f;acctLog('fine',f);S.hz.fineTot+=f;s.re=S.day+HAZ_RE_D;s.comp=+Math.max(s.comp,.55).toFixed(2);hazLog(s,txt)}
// 兩難事項：lobby 關說／grace 寬限
const HAZ_DLG={
 lobby:{n:'民代關說',opt:[['law','依法裁處','收取罰鍰並限期改善；民代不滿，明日公務預算 -8 萬'],['soft','從輕發落','免罰、不列複查；場所合規維持偏低，日後該場所出事且被媒體追查時評鑑 -8']]},
 grace:{n:'業者請求寬限',opt:[['law','依法處分','再處罰鍰並勒令停工改善 3 日（停工期間不會發生事故）；業者陳情，評鑑 -0.5'],['grace','同意寬限 7 日','暫不處罰，7 日後複查；寬限期間若發生事故，評鑑 -5']]}};
function hazDlg(t,s,f,txt){
 S.hz.dlg.push({id:uid++,t,site:s.id,fine:f,txt,day:S.day});
 hazLog(s,txt+'（待局長裁示）');
 msg='危險物品管理科：'+s.n+' '+HAZ_DLG[t].n+'，請至局本部「危險物品」頁裁示'}
// 裁示（opt 為 HAZ_DLG 選項代碼）；回傳訊息
function hazDecide(id,opt){
 const H=hazEnsure(),i=H?H.dlg.findIndex(g=>g.id===id):-1;if(i<0)return'';
 const g=H.dlg[i],s=hazSite(g.site);H.dlg.splice(i,1);if(!s)return'';
 if(opt==='law'){
  hazFine(s,g.fine,(g.t==='lobby'?'拒絕關說，依法裁處':'駁回寬限，依法處分')+'：罰鍰 '+g.fine+' 萬'+(g.t==='grace'?'，勒令停工改善 3 日':'，限期 '+HAZ_RE_D+' 日改善'));
  if(g.t==='lobby'){H.budCut=(H.budCut||0)+8;return'已依法裁處 '+s.n+'（罰鍰 '+g.fine+' 萬），民代揚言刪減預算'}
  s.shut=S.day+3;s.re=S.day+3;S.rep-=.5;return'已勒令 '+s.n+' 停工改善 3 日（罰鍰 '+g.fine+' 萬）'}
 if(opt==='soft'){s.lob=1;s.re=0;hazLog(s,'局長裁示從輕發落：免罰、不列複查');return'已從輕發落 '+s.n}
 if(opt==='grace'){s.re=S.day+7;s.grace=S.day+7;hazLog(s,'同意寬限至第 '+s.re+' 日複查');return'已同意 '+s.n+' 寬限 7 日'}
 return''}
// 列管場所發生事故時的追究（由 hazSpawn 呼叫）
function hazBlame(inc,s){
 if(s.lob){s.lob=0;S.rep-=8;hazLog(s,'發生事故，媒體揭露先前遭關說免罰（評鑑 -8）');radio(inc,'受理','媒體已披露本場所先前違規遭關說免罰，輿論譁然！');msg='關說曝光：'+s.n+' 事故（評鑑 -8）'}
 else if(s.grace&&S.day<=s.grace){S.rep-=5;hazLog(s,'寬限期間發生事故（評鑑 -5）');msg='寬限期間出事：'+s.n+'（評鑑 -5）'}
 if(S.rep<=0){S.rep=0;S.over=true}}
