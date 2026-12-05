// 局本部 · 危險物品管理科（日後併入「火災預防科」，本檔的 hqHazHTML 即為其中一個區塊）
'use strict';
function hqHazHTML(){
 const H=hazEnsure();
 if(!H)return'<div class="sub">地圖生成中…</div>';
 const avg=H.sites.reduce((a,s)=>a+s.comp,0)/(H.sites.length||1),run=hazRun();
 const pct=v=>Math.round(v*100)+'%',col=v=>v>=.7?'var(--grn)':v>=.45?'var(--amb)':'var(--red)';
 const ks=[...new Set(Object.values(HAZ_T).flatMap(T=>T.k))];
 const mult=ks.reduce((a,k)=>a+hazKindMult(k),0)/ks.length;
 let h='<div class="sec-box">'+
  '<div class="sec-h"><b>列管場所平均合規率</b><span class="mono" style="color:'+col(avg)+';font-size:14px">'+pct(avg)+'</span></div>'+
  '<div class="kv" style="margin:5px 0 4px">'+
   '<div><b>列管場所</b>'+H.sites.length+' 處</div>'+
   '<div><b>檢查中</b>'+run+' / '+HAZ_MAXRUN+' 件</div>'+
   '<div><b>待複查</b>'+H.sites.filter(s=>s.re).length+' 處</div>'+
   '<div><b>累計罰鍰</b>'+fmtMoney(H.fineTot)+'</div>'+
   '<div><b>列管案類發生率</b><span style="color:'+(mult<=1?'var(--grn)':'var(--red)')+'">×'+mult.toFixed(2)+'</span></div>'+
   '<div><b>合規率每日下滑</b>'+(HAZ_DECAY*100).toFixed(1)+'%</div>'+
  '</div>'+
  '<div class="sub">合規率越高，加油站、化工廠、氣爆、液氨與粉塵爆炸等案件越少發生；近 '+HAZ_FRESH_D+' 日內檢查合格的場所出事時，已掌握危險物品資料（戰術畫面免化物辨識、處置較快）。檢查以公務派遣最近的待命指揮車或幫浦車，查獲違規依消防法裁處罰鍰並限期 '+HAZ_RE_D+' 日改善，逾期未複查合規率會大幅下降。</div>'+
 '</div>';
 for(const t of Object.keys(HAZ_T)){const T=HAZ_T[t],ss=H.sites.filter(s=>s.t===t);if(!ss.length)continue;
  h+='<div class="shopg">'+T.ic+' '+T.n+' <span class="sub">影響：'+T.k.map(k=>KIND[k]?KIND[k].n:k).join('、')+'</span></div><div class="sec-log">';
  for(const s of ss){
   const busy=S.duties.some(d=>d.haz===s.id),done=s.last===S.day&&!s.re;
   const st=busy?'<span class="tag" style="background:var(--blu)">檢查中</span>':s.re?'<span class="tag" style="background:var(--red)">待複查・第 '+s.re+' 日前</span>':'';
   const btn=busy?'':'<button data-hzinsp="'+s.id+'"'+(done||run>=HAZ_MAXRUN?' disabled':'')+(s.re?' class="on"':'')+'>'+(done?'今日已檢查':s.re?'複查':'檢查')+'</button>';
   h+='<div class="sec-lr hz-row"><span><b>'+esc(s.n)+'</b> '+st+'<br><span class="sub">'+(s.last?'上次檢查 第 '+s.last+' 日':'尚未檢查')+' · 檢查 '+s.nInsp+' 次・違規 '+s.nViol+' 次</span>'+
    '<span class="hz-bar"><i style="width:'+pct(s.comp)+';background:'+col(s.comp)+'"></i></span></span>'+
    '<span class="hz-act"><span class="mono" style="color:'+col(s.comp)+'">'+pct(s.comp)+'</span>'+btn+'</span></div>'}
  h+='</div>'}
 if(H.log.length){
  h+='<div class="shopg">檢查紀錄</div><div class="sec-log">';
  for(const l of H.log.slice(0,10))h+='<div class="sec-lr"><span>第 '+l.day+' 日 · <b>'+esc(l.n)+'</b><br><span class="sub">'+esc(l.s)+'</span></span></div>';
  h+='</div>'}
 return h}
// 地圖：列管場所標記（放大時顯示圖示，顏色代表合規率）
function hazDrawMap(g,c){
 if(!S.hz||c<9)return;
 const m=Math.max(9,c*.5);
 for(const s of S.hz.sites){
  const x=(s.x+.5)*c,y=(s.y+.5)*c,col=s.comp>=.7?'#3fae86':s.comp>=.45?'#e9a13b':'#e2564f';
  g.fillStyle='rgba(12,12,10,.8)';g.beginPath();g.arc(x,y,m*.62,0,TAU);g.fill();
  g.strokeStyle=col;g.lineWidth=Math.max(1.5,c*.07);g.beginPath();g.arc(x,y,m*.62,0,TAU);g.stroke();
  if(c>=13){g.font=(m*.62)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(HAZ_T[s.t].ic,x,y+.5)}}}
