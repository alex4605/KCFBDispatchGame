// 面板更新、事件處理、主迴圈
'use strict';
/** 依 ID 取元素（各處元素型別不同，回傳 any） @type {(id:string)=>any} */
const $ = (id) => document.getElementById(id);
// 就地更新 DOM：只改動有變化的節點，避免整塊 innerHTML 重建造成的重排與點擊落空
const _tpl = document.createElement('template');
function sameKey(a, b) {
  // data-* 不同視為不同元件，整個換掉，避免點擊落到別的按鈕
  const x = a.dataset,
    y = b.dataset;
  for (const k in y) if (x[k] !== y[k]) return false;
  for (const k in x) if (!(k in y)) return false;
  return true;
}
function patchEl(a, b) {
  const an = a.attributes,
    bn = b.attributes;
  for (let i = an.length - 1; i >= 0; i--) if (!b.hasAttribute(an[i].name)) a.removeAttribute(an[i].name);
  for (let i = 0; i < bn.length; i++) {
    const t = bn[i];
    if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
  }
  if (a.tagName === 'INPUT') {
    const v = b.getAttribute('value') || '';
    if (a.value !== v) a.value = v;
  }
  patchKids(a, b);
  if (a.tagName === 'SELECT') {
    const opt = b.querySelector('option[selected]');
    if (opt && a.value !== opt.value) a.value = opt.value;
  }
}
function patchKids(a, b) {
  let x = a.firstChild,
    y = b.firstChild;
  while (y) {
    const ny = y.nextSibling;
    if (!x) a.appendChild(y);
    else {
      const nx = x.nextSibling;
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && !sameKey(x, y)))
        a.replaceChild(y, x);
      else if (x.nodeType === 1) patchEl(x, y);
      else if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
      x = nx;
    }
    y = ny;
  }
  while (x) {
    const nx = x.nextSibling;
    a.removeChild(x);
    x = nx;
  }
}
function morph(el, html) {
  _tpl.innerHTML = html;
  patchKids(el, _tpl.content);
}
let rh = '',
  dh = '',
  hud = '',
  mobTab = 'map';
const isMob = () => window.innerWidth <= 820;
function syncMobNav() {
  const app = $('app');
  if (!app) return;
  const eff = mobTab === 'hq' ? 'detail' : mobTab;
  if (app.dataset.mobtab !== eff) app.dataset.mobtab = eff;
  const nav = $('mobNav');
  if (nav) {
    const activeKey = eff === 'detail' && typeof HQ_ID !== 'undefined' && sel === HQ_ID ? 'hq' : eff;
    for (const btn of nav.querySelectorAll('button[data-mobtab]')) {
      btn.classList.toggle('on', btn.dataset.mobtab === activeKey);
    }
  }
}
function setMobTab(tab) {
  mobTab = tab;
  const app = $('app');
  if (app) app.classList.remove('mob-menu-open');
  if (tab === 'hq' && typeof hqFocus === 'function') hqFocus();
  syncMobNav();
  if (isMob()) {
    requestAnimationFrame(() => {
      size();
      if (typeof HQ_ID !== 'undefined' && sel === HQ_ID) {
        if (hqTab === 'cc' && typeof drawCCView === 'function') drawCCView();
        else if (hqTab !== 'cc' && typeof drawHQDeptView === 'function') drawHQDeptView(hqTab);
      }
    });
  }
}
function ui() {
  reindex();
  const hqp = typeof hqPending === 'function' ? hqPending() : { total: (S.donations || []).length, tip: '' };
  const hs =
    S.day +
    '|' +
    Math.floor(S.t) +
    '|' +
    S.money +
    '|' +
    Math.round(S.rep) +
    '|' +
    S.score +
    '|' +
    hqp.total +
    '|' +
    hqp.tip;
  if (hs !== hud) {
    hud = hs;
    $('hDay').textContent = S.day;
    $('hClock').textContent = fmt(S.t);
    $('hMoney').textContent = fmtMoney(S.money);
    $('hRep').textContent =
      Math.round(S.rep) + (S.repLast && S.t - S.repLast.t < 4 ? ' +' + S.repLast.g.toFixed(1) : '');
    $('hScore').textContent = S.score;
    let fr = 0;
    for (let i = 0; i < S.nst; i++) fr += S.ix.idle[i];
    $('hIdle').textContent = fr + '/' + S.units.length;
    const bh = $('btnHQ');
    if (bh) {
      bh.textContent = hqp.total ? '局本部 (' + hqp.total + ')' : '局本部';
      bh.classList.toggle('has-don', hqp.total > 0);
      bh.title = hqp.tip
        ? '局本部｜' + hqp.tip + '（點選開啟局本部選單）'
        : '定位並開啟局本部各局處選單（點選地圖上局本部亦可開啟）';
    }
  }
  {
    const hh = $('hHold'),
      hv = !mgmtHeld();
    if (hh && hh.hidden !== hv) hh.hidden = hv;
  }
  {
    const sb = $('btnSday'),
      t = typeof sdayHud === 'function' ? sdayHud() : '';
    if (sb) {
      if (sb.textContent !== t) sb.textContent = t;
      if (sb.hidden !== !t) sb.hidden = !t;
    }
  }
  const b = callsHTML();
  if (b !== rh) {
    rh = b;
    morph($('calls'), b);
  }
  {
    const mc = $('mobCallCnt');
    if (mc) {
      const cnt = S.inc.length + S.duties.length;
      const urg = S.inc.some((i) => i.req || !onScene(i).length);
      mc.hidden = !cnt;
      if (cnt) mc.textContent = cnt > 99 ? '99+' : String(cnt);
      mc.classList.toggle('urg', urg);
    }
    const mh = $('mobHqCnt');
    if (mh) {
      mh.hidden = !hqp.total;
      if (hqp.total) mh.textContent = hqp.total > 99 ? '99+' : String(hqp.total);
    }
    syncMobNav();
  }
  if (!(document.activeElement && document.activeElement.id === 'note')) {
    const c = detailHTML();
    if (c !== dh) {
      const lb = $('logbox');
      const follow = !lb || lb.scrollTop + lb.clientHeight >= lb.scrollHeight - 6;
      dh = c;
      morph($('detail'), c);
      if (typeof HQ_ID !== 'undefined' && sel === HQ_ID) {
        if (hqTab === 'cc' && typeof drawCCView === 'function') drawCCView();
        else if (hqTab !== 'cc' && typeof drawHQDeptView === 'function') drawHQDeptView(hqTab);
      }
      const nb = $('logbox');
      if (nb && follow) nb.scrollTop = nb.scrollHeight;
    }
  }
  {
    const rp = $('roster');
    if (rosterOn) {
      const e = rosterHTML();
      if (e !== rsh) {
        rsh = e;
        morph(rp, e);
      }
      rp.classList.add('open');
    } else {
      if (rp.classList.contains('open')) rp.classList.remove('open');
      rsh = '';
    }
  }
}
function center(o) {
  cam.x = (o.x + 0.5) * cell() - cw / 2;
  cam.y = (o.y + 0.5) * cell() - ch / 2;
  clamp();
}

function dirty() {
  rh = dh = rsh = '';
}
document.body.addEventListener('click', (e) => {
  const f = evEl(e).closest('[data-fold]');
  if (f) {
    const k = f.dataset.fold;
    FOLD[k] = !FOLD[k];
    dirty();
    ui();
    return;
  }
  const up = evEl(e).closest('[data-up]');
  if (up) {
    const inc = S.inc.find((x) => x.id === sel);
    if (inc) {
      msg = '';
      const al = inc.al | 0;
      if (al < 1) msg = '請先派遣一級火警';
      else if (al >= 3) msg = '已是三級火警編組';
      else if (!sendLv(inc, al + 1) && !msg) msg = '無法升級';
      dirty();
      ui();
    }
    return;
  }
});
// 進線列表在按下時就選取（列表每 0.28 秒重繪，等放開才算點擊容易落空）
function selInc(id) {
  sel = id;
  selU = null;
  const o = /** @type {any} */ (S.inc.find((x) => x.id === sel) || S.duties.find((x) => x.id === sel));
  if (o) {
    if (scMode === 'map' && S.inc.includes(o) && !o.wf) flyTo(o);
    else center(o);
  }
  dirty();
  ui();
}
$('calls').addEventListener('pointerdown', (e) => {
  const b = evEl(e).closest('[data-sel]');
  if (!b || e.button !== 0) return;
  msg = '';
  selInc(+b.dataset.sel);
  if (isMob()) setMobTab('detail');
});
$('calls').addEventListener('pointerenter', () => {
  callsHover = true;
});
$('calls').addEventListener('pointerleave', () => {
  callsHover = false;
});
// ↑／↓ 在進線案件間切換；空白鍵暫停／繼續（輸入框內不作用）
document.addEventListener('keydown', (e) => {
  const inInput = /INPUT|TEXTAREA|SELECT/.test(evEl(e).tagName);
  if (e.key === 'Escape' && typeof helpOn !== 'undefined' && helpOn) {
    helpClose();
    return;
  }
  if (e.key === 'Escape' && typeof sfxPopOn !== 'undefined' && sfxPopOn) {
    sfxPopClose();
    return;
  }
  if (!inInput && e.key === '?' && typeof helpToggle === 'function') {
    e.preventDefault();
    helpToggle();
    return;
  }
  if (e.key === 'Escape' && typeof garageOn !== 'undefined' && garageOn) {
    garageTryClose();
    return;
  }
  if (e.key === 'Escape' && typeof roeOn !== 'undefined' && roeOn) {
    roeClose();
    return;
  }
  if (typeof garageOn !== 'undefined' && garageOn) {
    if ((e.key === 'r' || e.key === 'R') && !inInput) {
      e.preventDefault();
      garageRotateSel();
    }
    return;
  }
  if (TAC.open || inInput) return;
  if ((e.key === 'r' || e.key === 'R') && typeof roeOpen === 'function') {
    e.preventDefault();
    roeOpen('global');
    return;
  }
  if (e.key === ' ' && evEl(e).tagName !== 'BUTTON') {
    e.preventDefault();
    paused = !paused;
    $('btnPause').textContent = paused ? '繼續' : '暫停';
    return;
  }
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  const ids = [...document.querySelectorAll('#calls [data-sel]')].map(
    (x) => +(/** @type {HTMLElement} */ (x).dataset.sel),
  );
  if (!ids.length) return;
  e.preventDefault();
  const i = ids.indexOf(sel);
  selInc(ids[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : ids.length - 1)) % ids.length]);
});
// 指揮中心面板的按鈕：點擊時依 data-* 屬性分派。新增按鈕屬性時要加進 MAIN_CLICK（tests/regress.js lint 會檢查）
const MAIN_CLICK = [
  'fold',
  'mrsend',
  'mrno',
  'ma',
  'wfpri',
  'wfu',
  'wfauto',
  'wfheli',
  'wfcrew',
  'wfhs',
  'wfcs',
  'sel',
  'u',
  'uc',
  'oos',
  'ret',
  'duty',
  'pkg',
  'note',
  'auto',
  'rc',
  'send',
  'req',
  'ext',
  'inspexp',
  'inspclr',
  'hzdlg',
  'fiinv',
  'fiact',
  'fievt',
  'prevsub',
  'civsub',
  'civsec',
  'civtr',
  'civact',
  'civcr',
  'civproj',
  'civmode',
  'civres',
  'civchief',
  'inspsub',
  'lodstart',
  'loddec',
  'dai',
  'defl',
  'stand',
  'abdrill',
  'tac',
  'buy',
  'hire',
  'newst',
  'cc',
  'cctog',
  'hqtab',
  'hqgear',
  'donopen',
  'doncfg',
  'donrej',
  'rosterclose',
  'gosch',
  'gomtn',
  'train',
  'trainstop',
  'trainskip',
  'trbrief',
  'dtab',
  'rf',
  'ru',
  'ruc',
  'ucenter',
  'garage',
  'save',
  'mgmtrun',
  'sdprep',
  'sdgo',
  'hlaunch',
  'stfilt',
  'strep',
  'stfocus',
  'stloc',
  'mapheat',
  'mobtab',
];
const MAIN_CLICK_SEL = MAIN_CLICK.map((k) => '[data-' + k + ']').join(',') + ',#rs';
document.body.addEventListener('click', (e) => {
  const appEl = $('app');
  if (appEl && appEl.classList.contains('mob-menu-open') && !evEl(e).closest('#btnMobMenu,.hdr-extra')) {
    appEl.classList.remove('mob-menu-open');
  }
  const b = evEl(e).closest(MAIN_CLICK_SEL);
  if (!b) return;
  msg = '';
  const D = b.dataset;
  if (D.mobtab) {
    setMobTab(D.mobtab);
    return;
  }
  if (D.dtab) {
    dTab = D.dtab;
    dirty();
    ui();
    return;
  }
  if (D.hqtab) {
    const [tb, sub] = String(D.hqtab).split(':');
    hqTab = tb;
    if (tb === 'insp' && sub && typeof inspSub !== 'undefined') inspSub = sub;
    hqLastBuy = null;
    dirty();
    ui();
    return;
  }
  if (D.inspsub) {
    if (typeof inspSub !== 'undefined') inspSub = D.inspsub;
    dirty();
    ui();
    return;
  }
  if (D.lodstart) {
    const [id, mode] = String(D.lodstart).split(':');
    if (typeof lodStartInv === 'function') lodStartInv(+id, mode);
    dirty();
    ui();
    return;
  }
  if (D.loddec) {
    const [id, key] = String(D.loddec).split(':');
    if (typeof lodDecide === 'function') lodDecide(+id, key);
    dirty();
    ui();
    return;
  }
  if (D.inspexp) {
    inspExport();
    return;
  }
  if (D.inspclr) {
    inspClear();
    dirty();
    ui();
    return;
  }
  if (D.stfilt) {
    statsFilter = D.stfilt;
    dirty();
    ui();
    return;
  }
  if (D.strep) {
    if (typeof statsOpenRep === 'function') statsOpenRep(+D.strep);
    dirty();
    ui();
    return;
  }
  if (D.stfocus) {
    const sp = SPOT[+D.stfocus];
    if (sp && sp.p) {
      if (isMob()) setMobTab('map');
      if (zoom < 14) setZoom(14);
      center({ x: sp.p[0], y: sp.p[1] });
    }
    return;
  }
  if (D.stloc) {
    const [lx, ly] = D.stloc.split(',').map(Number);
    if (Number.isFinite(lx) && Number.isFinite(ly)) {
      if (isMob()) setMobTab('map');
      if (zoom < 14) setZoom(14);
      center({ x: lx, y: ly });
    }
    return;
  }
  if (D.mapheat) {
    mapHeatOn = !mapHeatOn;
    const zh = $('zHeat');
    if (zh) zh.classList.toggle('on', mapHeatOn);
    msg = mapHeatOn ? '地圖案件熱區與分隊負荷圖層已開啟' : '地圖案件熱區圖層已關閉';
    dirty();
    ui();
    return;
  }
  if (D.fold) {
    UI_FOLD[D.fold] = !UI_FOLD[D.fold];
    dirty();
    ui();
    return;
  }
  if (D.prevsub) {
    prevSub = D.prevsub;
    dirty();
    ui();
    return;
  }
  if (D.civsub) {
    if (typeof civEnsure === 'function') civEnsure().ui.sub = D.civsub;
    dirty();
    ui();
    return;
  }
  if (D.civsec) {
    if (typeof civEnsure === 'function') civEnsure().ui.sec = D.civsec;
    dirty();
    ui();
    return;
  }
  if (D.civtr) {
    const [secK, trK] = String(D.civtr).split(':');
    if (typeof civRunTrain === 'function') {
      const err = civRunTrain(secK, trK);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civact) {
    const [secK, actK] = String(D.civact).split(':');
    if (typeof civRunAct === 'function') {
      const err = civRunAct(secK, actK);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civcr) {
    if (typeof civDecideCrisis === 'function') {
      const err = civDecideCrisis(D.civcr);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civproj) {
    if (typeof civRunProj === 'function') {
      const err = civRunProj(D.civproj);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civmode) {
    if (typeof civChiefSetMode === 'function') {
      const err = civChiefSetMode(D.civmode);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civres) {
    if (typeof civChiefSetReserve === 'function') {
      const err = civChiefSetReserve(+D.civres);
      if (err) msg = err;
    }
    dirty();
    ui();
    return;
  }
  if (D.civchief) {
    if (D.civchief === 'exec' && typeof civChiefExec === 'function') {
      const err = civChiefExec(false);
      if (err) msg = err;
    } else if (D.civchief === 'crisis' && typeof civChiefToggleCrisis === 'function') {
      civChiefToggleCrisis();
    }
    dirty();
    ui();
    return;
  }
  if (D.hzdlg) {
    const [a, b] = D.hzdlg.split(':');
    msg = hazDecide(+a, b) || msg;
    dirty();
    ui();
    return;
  }
  if (D.fiinv) {
    const e = fiInvestigate(+D.fiinv);
    msg = e || '已派員前往火場勘查：' + (fiCase(+D.fiinv) || { n: '' }).n;
    dirty();
    ui();
    return;
  }
  if (D.fievt) {
    msg = fiEvtDecide(D.fievt) || msg;
    dirty();
    ui();
    return;
  }
  if (D.fiact) {
    const [a, b] = D.fiact.split(':');
    msg = fiAct(+a, b) || msg;
    dirty();
    ui();
    return;
  }
  if (D.save) {
    saveAction(D.save);
    dirty();
    ui();
    return;
  }
  if (D.sdprep) {
    sdayPrep(D.sdprep);
    dirty();
    ui();
    return;
  }
  if (D.sdgo) {
    const [k2, l2] = String(D.sdgo).split(':');
    const er = sdaySchedule(k2, +l2, true);
    if (er) msg = er;
    dirty();
    ui();
    return;
  }
  if (D.hlaunch && typeof tacHistLaunchScenario === 'function') {
    const er = tacHistLaunchScenario(D.hlaunch);
    if (er) msg = er;
    dirty();
    ui();
    return;
  }
  if (D.hqgear) {
    const [gk, ik, tk] = String(D.hqgear).split(':');
    hqBuyGear(gk, ik, tk);
    dirty();
    ui();
    return;
  }
  if (D.donopen) {
    const id = +D.donopen;
    hqSecOpenId = hqSecOpenId === id ? null : id;
    dirty();
    ui();
    return;
  }
  if (D.doncfg) {
    if (typeof garageOpen === 'function') garageOpen({ mode: 'donate', donId: +D.doncfg });
    return;
  }
  if (D.donrej) {
    if (typeof econRejectDonation === 'function') econRejectDonation(+D.donrej);
    if (hqSecOpenId === +D.donrej) hqSecOpenId = null;
    dirty();
    ui();
    return;
  }
  if (D.rf) {
    rosterFilter = D.rf;
    rsh = '';
    ui();
    return;
  }
  if (D.ru) {
    const id = +D.ru;
    rosterSelU = rosterSelU === id ? null : id;
    rsh = '';
    ui();
    return;
  }
  if (D.ruc) {
    rosterSelU = null;
    rsh = '';
    ui();
    return;
  }
  if (D.ucenter) {
    const u = S.units.find((x) => x.id === +D.ucenter);
    rosterOn = false;
    rsh = '';
    if (u) {
      selU = u.id;
      if (isMob()) setMobTab('map');
      center(u);
    }
    dirty();
    ui();
    return;
  }
  if (D.mrsend) {
    const r = (S.mr || []).find((x) => x.id === +D.mrsend);
    if (r) mrSend(r);
    dirty();
    return;
  }
  if (D.mrno) {
    S.mr = (S.mr || []).filter((x) => x.id !== +D.mrno);
    sel = null;
    msg = '已婉拒支援請求';
    dirty();
    return;
  }
  {
    const wi = S.inc.find((x) => x.id === sel);
    if (wi && wfClick(wi, D)) {
      dirty();
      return;
    }
  }
  if (b.id === 'rs') {
    reset();
    bgScale = 0;
    dirty();
    return;
  }
  if (D.rosterclose) {
    rosterOn = false;
    rsh = '';
    return;
  }
  if (D.cc) {
    const cc = S.cc || (S.cc = { disp: 1, nurse: 0, dispOn: 1, nurseOn: 1, t: 0 });
    if (D.cc === 'disp' && cc.disp < 6 && S.money >= ECON.ccDispHire) {
      S.money -= ECON.ccDispHire;
      acctLog('staff', -ECON.ccDispHire);
      cc.disp++;
      cc.dispOn = 1;
      msg = '已增聘派遣員（在席 ' + cc.disp + '/6，維護費 ' + fmtMoney(ECON.ccDispUpkeep) + '/日）';
    }
    if (D.cc === 'nurse' && cc.nurse < 2 && S.money >= ECON.ccNurseHire) {
      S.money -= ECON.ccNurseHire;
      acctLog('staff', -ECON.ccNurseHire);
      cc.nurse++;
      cc.nurseOn = 1;
      msg = '已增聘分流護理師（在席 ' + cc.nurse + '/2，維護費 ' + fmtMoney(ECON.ccNurseUpkeep) + '/日）';
    }
    dirty();
    ui();
    return;
  }
  if (D.cctog) {
    const cc = S.cc;
    if (cc) {
      if (D.cctog === 'disp') cc.dispOn = cc.dispOn ? 0 : 1;
      if (D.cctog === 'nurse') cc.nurseOn = cc.nurseOn ? 0 : 1;
    }
    dirty();
    ui();
    return;
  }
  if (D.mgmtrun) {
    mgmtToggle();
    if (typeof garageOn !== 'undefined' && garageOn) garageRender();
    dh = '';
    ui();
    return;
  }
  if (D.garage) {
    hqLastBuy = null;
    if (typeof garageOpen === 'function') {
      const [k, v] = String(D.garage).split(':');
      if (k === 'u') garageOpen({ unitId: +v });
      else if (k === 'tpl') garageOpen({ mode: 'tpl', cls: v || '11' });
      else garageOpen();
    }
    return;
  }
  if (D.hire) {
    if (S.money >= ECON.emtpHire) {
      S.money -= ECON.emtpHire;
      acctLog('staff', -ECON.emtpHire);
      S.tp[shopSt]++;
      msg =
        '已為 ' +
        (ST_FULL[SPOT[shopSt].n] || SPOT[shopSt].n + '分隊') +
        ' 招募 1 名 EMT-P（-' +
        fmtMoney(ECON.emtpHire) +
        '）';
    }
    dirty();
    ui();
    return;
  }
  if (D.buy) {
    const c = D.buy;
    const tplExtra =
      typeof vehSupports === 'function' && vehSupports(c) && VEH_STORE.autoApply[c]
        ? vehDiffCost(c, vehFactoryCfg(c, false), vehGetTemplate(c))
        : 0;
    const totP = CODE[c].c + tplExtra;
    if (shopOK(shopSt) && shopList(shopSt).some((g) => g[1].includes(c)) && S.money >= totP) {
      S.money -= totP;
      acctLog('veh', -totP);
      const u = addU(shopSt, c, true);
      hqLastBuy = u.id;
      msg = '已增購 ' + u.cs + '（' + CODE[c].n + '，-' + fmtMoney(totP) + '）';
    }
    dirty();
    ui();
    return;
  }
  if (D.newst) {
    if (S.money >= ECON.newStation && S.nst < SPOT.length) {
      S.money -= ECON.newStation;
      acctLog('station', -ECON.newStation);
      const i = S.nst++;
      addU(i, '11');
      addU(i, '91');
      addU(i, '警');
      // 鄉間分隊另配越野警備車；其餘車輛由局庫增購或待民間捐贈充實
      if (SABS[SPOT[i].n] || SABSN[SPOT[i].n]) addU(i, '43');
      const nb = mcvBrigades();
      msg =
        '已成立 ' +
        SPOT[i].n +
        '分隊（-' +
        fmtMoney(ECON.newStation) +
        '，配屬 1 幫浦 1 救護 1 警備' +
        (SABS[SPOT[i].n] || SABSN[SPOT[i].n] ? ' 1 越野警備' : '') +
        '）' +
        (nb && nb.length ? '，並新成立 ' + nb.join('、') + '！' : '，每日公務預算基本額度 +25萬。');
    }
    dirty();
    ui();
    return;
  }
  if (D.u) {
    selU = +D.u;
    const u = S.units.find((x) => x.id === selU);
    if (u && u.st !== 'idle') center(u);
    dirty();
    return;
  }
  if (D.uc) {
    selU = null;
    dirty();
    return;
  }
  if (D.oos) {
    const u = S.units.find((x) => x.id === +D.oos);
    if (u && u.st === 'idle') {
      u.st = 'oos';
      u.oosT = 60;
      u.oosReason = '例行保養';
    }
    dirty();
    return;
  }
  if (D.ret) {
    const u = S.units.find((x) => x.id === +D.ret);
    if (u && u.st === 'oos') {
      u.st = 'idle';
      u.oosT = 0;
      u.oosReason = '';
    }
    dirty();
    return;
  }
  if (D.sel) {
    if (!b.closest('#calls')) {
      selInc(+D.sel);
      if (isMob()) setMobTab('detail');
    }
    return;
  }
  // 消防學校
  if (D.gosch) {
    sel = SCHOOL_ID;
    selU = null;
    if (SCHOOL) center({ x: SCHOOL.p[0], y: SCHOOL.p[1] });
    if (isMob()) setMobTab('detail');
    dirty();
    return;
  }
  // 田埔山域訓練場
  if (D.gomtn) {
    sel = MTN_TC_ID;
    selU = null;
    if (typeof MTN_TC !== 'undefined' && MTN_TC) center({ x: MTN_TC.p[0], y: MTN_TC.p[1] });
    if (isMob()) setMobTab('detail');
    dirty();
    return;
  }
  if (D.train) {
    trainStart(+D.train);
    return;
  }
  if (D.trainstop) {
    trainEnd('已放棄訓練。');
    return;
  }
  if (D.trainskip) {
    trainSkip();
    return;
  }
  if (D.trbrief !== undefined) {
    if (!b.closest('#tac')) {
      trainFold(D.trbrief);
      ui();
    }
    return;
  } // 戰術側欄的同一按鈕由 tac-view.js 處理
  if (D.duty) {
    const u = S.units.find((x) => x.id === +D.duty),
      d = S.duties.find((x) => x.id === sel);
    if (u && d && !d.unit) {
      const p = chase(getF(d, modeOf(u.code)), u);
      if (p) {
        u.path = p;
        u.st = 'dgo';
        u.turn = 5 + rng() * 4;
        u.duty = d.id;
        u.inc = null;
        d.unit = u.id;
      } else msg = u.cs + ' 無法抵達勤務地點';
    }
    dirty();
    return;
  }
  const inc = S.inc.find((x) => x.id === sel);
  if (!inc) return;
  if (D.tac) {
    if (tacUnlocked() || inc.train) tacOpen(inc);
    else msg = '需先通過消防學校三關訓練，才能接管現場指揮權';
    dirty();
    return;
  }
  if (D.note) {
    const el = $('note'),
      er = $('nerr');
    if (!el.value.trim()) {
      if (er) er.textContent = '輸入內容後再儲存';
      return;
    }
    inc.note = el.value.trim().slice(0, 30);
    dirty();
    return;
  }
  if (D.defl && !inc.defl) {
    const ag = KIND[inc.k].defl;
    if (inc.pm.special) {
      inc.defl = 1;
      S.rep -= 4;
      msg = ag + '回覆：現場有人受傷或危及安全，仍應由消防處理（評鑑 -4）';
      radio(inc, '受理', ag + '回覆本案涉及人員受傷，不予受理，請消防隊續處。');
    } else {
      const g = repGain(0.8);
      S.score += 30;
      S.solved++;
      msg = '已轉報' + ag + '受理：' + KIND[inc.k].n + ' ' + inc.addr + '（評鑑 +' + g.toFixed(1) + '）';
      if (typeof statsRecord === 'function') statsRecord(inc, 1, g);
      release(inc, 0);
      S.inc.splice(S.inc.indexOf(inc), 1);
      if (sel === inc.id) sel = null;
    }
    dirty();
    return;
  }
  if (D.dai && !inc.dai) {
    const m = D.dai,
      T = S.t - inc.t0;
    if (m === 'dead') {
      inc.dai = 'none';
      const L2 = [
        ['台', '我知道這很難受，我需要問你幾個問題，好嗎？'],
        ['民', '……好。'],
        ['台', '請問他的身體摸起來是冰冷、僵硬的嗎？'],
        ['民', '是……已經冷掉了，手臂也彎不動。'],
        ['台', '皮膚上有沒有出現暗紫色的斑塊？'],
        ['民', '有，背後那邊顏色很深。'],
        ['台', '好，這樣的情況不需要進行心肺復甦術。請不要移動他，也不要碰觸現場其他東西。'],
        ['台', '你先到屋外或門口等候，救護與警方都在路上，你不是一個人。'],
      ];
      L2.forEach((x, i) => inc.log.push({ w: x[0], s: x[1], t: T + i * 2.2 }));
    } else if (m === 'cpr') {
      if (inc.pm.ohca) {
        inc.dai = 'cpr';
        inc.log.push({ w: '台', s: '請把他平放在硬的地面上，兩手掌重疊壓在胸口正中央，跟著我的節奏用力壓。', t: T });
        inc.log.push({ w: '民', s: '好…我在壓了，一、二、三、四…', t: T + 2 });
        inc.log.push({ w: '台', s: '很好，不要停，救護車快到了，到場前都要持續壓。', t: T + 4 });
      } else {
        inc.dai = 'none';
        inc.log.push({ w: '台', s: '請確認一下他有沒有呼吸？', t: T });
        inc.log.push({ w: '民', s: '有，他會喘也叫得動，只是很不舒服。', t: T + 2 });
        inc.log.push({ w: '台', s: '那先不用壓胸，讓他採舒適姿勢，救護車馬上到。', t: T + 4 });
      }
    } else {
      inc.dai = m;
      const line =
        m === 'birth'
          ? '讓產婦側躺、深呼吸不要用力，準備乾淨毛巾，我在線上陪您到救護車抵達。'
          : m === 'bleed'
            ? '拿乾淨的布直接壓住傷口，用力壓不要放開，不要綁緊肢體。'
            : '請所有人往樓下或上風處疏散，低姿勢用濕毛巾摀住口鼻，不要搭電梯。';
      inc.log.push({ w: '台', s: line, t: T });
      inc.log.push({ w: '民', s: '好，我照做。', t: T + 2 });
    }
    dirty();
    return;
  }
  if (D.ma) {
    maCall(inc, D.ma);
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.ext) {
    if (D.ext === 'pol') callPol(inc);
    if (D.ext === 'epa') epaCall(inc);
    if (D.ext === 'pio') callPioneer(inc);
    if (D.ext === 'pow' && inc.pow === 0) {
      inc.pow = 1;
      inc.powT = 30 + rng() * 30;
      radio(inc, '受理', '已通報電力公司，預估 ' + Math.ceil(inc.powT) + ' 秒完成斷電。');
    }
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.req) {
    answer(inc, D.req === '1', false);
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.stand) {
    const keep = new Set();
    const cnt = inc.need.map(() => 0);
    for (const u of onScene(inc)) {
      let used = 0;
      for (let i2 = 0; i2 < inc.need.length; i2++)
        if (cnt[i2] < inc.need[i2].n && match(inc.need[i2], u)) {
          cnt[i2]++;
          used = 1;
        }
      if (used) keep.add(u.id);
    }
    let n2 = 0;
    for (const u of onScene(inc).slice())
      if (!keep.has(u.id)) {
        u.inc = null;
        crewDown(u);
        home(u);
        n2++;
      }
    msg = n2 ? '已解除 ' + n2 + ' 輛多餘車輛返隊' : '現場沒有多餘車輛';
    if (n2) {
      radio(inc, '受理', '現場多餘車輛 ' + n2 + ' 輛解除任務返隊。');
      if (typeof sfxPtt === 'function') sfxPtt('disp');
    }
    dirty();
    return;
  }
  if (D.abdrill) {
    if (typeof sdayAbortDrill === 'function') sdayAbortDrill(inc);
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.pkg) {
    const pi = +D.pkg;
    if (pi < 3) {
      if (!sendLv(inc, pi + 1) && !msg) msg = '已派遣' + LVN[inc.al | 0] + '火警編組';
    } else sendPkg(inc, PKG[pi]);
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.auto) {
    inc.rcHold = 0;
    auto(inc);
    if (typeof sfxPtt === 'function') sfxPtt('disp');
    dirty();
    return;
  }
  if (D.rc) {
    const u = S.units.find((x) => x.id === +D.rc);
    if (u) {
      u.inc = null;
      crewDown(u);
      home(u);
      if (inc.rev) inc.rcHold = S.t + 60;
      if (typeof sfxPtt === 'function') sfxPtt('disp');
    }
    dirty();
    return;
  }
  if (D.send) {
    const u = S.units.find((x) => x.id === +D.send);
    if (u && u.st === 'idle') {
      send(inc, u, D.mode || null);
      if (typeof sfxPtt === 'function') sfxPtt('disp');
    }
    dirty();
  }
});
document.body.addEventListener('input', (e) => {
  if (evEl(e).id === 'note') {
    const er = $('nerr');
    if (er) er.textContent = '';
  }
});
document.body.addEventListener('change', (e) => {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (t.id === 'selSt') {
    shopSt = +t.value;
    dh = '';
    ui();
  }
});
function closeMobMenu() {
  const a = $('app');
  if (a) a.classList.remove('mob-menu-open');
}
if ($('btnMobMenu')) {
  $('btnMobMenu').onclick = (e) => {
    e.stopPropagation();
    const a = $('app');
    if (a) a.classList.toggle('mob-menu-open');
  };
}
if ($('zLeg')) {
  $('zLeg').onclick = () => {
    const m = $('mapwrap');
    if (m) m.classList.toggle('leg-open');
    $('zLeg').classList.toggle('on', !!(m && m.classList.contains('leg-open')));
  };
}
$('btnPause').onclick = (e) => {
  paused = !paused;
  evEl(e).textContent = paused ? '繼續' : '暫停';
};
$('btnHQ').onclick = () => {
  closeMobMenu();
  if (typeof hqFocus === 'function') hqFocus();
  if (isMob()) setMobTab('detail');
};
$('btnSday').onclick = () => {
  closeMobMenu();
  if (typeof hqFocus === 'function') hqFocus('mgmt');
  if (isMob()) setMobTab('detail');
};
$('btnRoster').onclick = () => {
  closeMobMenu();
  rosterOn = !rosterOn;
  rsh = '';
  if (rosterOn && isMob()) setMobTab('map');
  ui();
};
$('btnRoe').onclick = () => {
  closeMobMenu();
  if (typeof roeOpen === 'function') roeOpen('global');
};
$('btnSfx').onclick = () => {
  closeMobMenu();
  if (typeof sfxPopToggle === 'function') sfxPopToggle();
};
$('btnHelp').onclick = () => {
  closeMobMenu();
  if (typeof helpToggle === 'function') helpToggle();
};
if (typeof sfxSyncHeaderBtn === 'function') sfxSyncHeaderBtn();
$('btnFs').onclick = () => {
  closeMobMenu();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
};
function setZoom(z) {
  fly = null;
  const mx = cam.x + cw / 2,
    my = cam.y + ch / 2,
    old = cell();
  zoom = Math.max(0.12, Math.min(6, z));
  zoomT = performance.now();
  cam.x = (mx / old) * cell() - cw / 2;
  cam.y = (my / old) * cell() - ch / 2;
  clamp();
}
$('zIn').onclick = () => setZoom(zoom * 1.35);
$('zOut').onclick = () => setZoom(zoom / 1.35);
$('zFit').onclick = fit;
// 全市圖收合：只在現場畫面放大（地圖在右欄）時可用，把空間讓給案件詳情與 ARR 派遣
function setMapMin(v) {
  document.querySelector('main').classList.toggle('mapc', v);
  size();
}
$('zMin').onclick = () => setMapMin(true);
$('zMax').onclick = () => setMapMin(false);
// 現場顯示方式循環切換：地圖現場 → 現場面板放大 → 現場小窗
const SCM_LB = {
  map: ['◎', '現場顯示：直接在大地圖放大（點按切換為現場面板放大）'],
  big: ['⇄', '現場顯示：現場面板放大到中央（點按切換為右欄小窗）'],
  small: ['▭', '現場顯示：右欄小窗（點按切換為大地圖放大）'],
};
function scModeBtn() {
  const b = $('zSwap');
  b.textContent = SCM_LB[scMode][0];
  b.title = SCM_LB[scMode][1];
  b.setAttribute('aria-label', SCM_LB[scMode][1]);
  b.style.background = scMode === 'small' ? '' : '#2a4a6a';
}
$('zSwap').onclick = () => {
  scMode = scMode === 'map' ? 'big' : scMode === 'big' ? 'small' : 'map';
  wantSwap = scMode === 'big';
  try {
    localStorage.setItem('kcfb.scMode', scMode);
  } catch {}
  scModeBtn();
  drawScene();
  applySwap();
  size();
  const inc = S.inc.find((x) => x.id === sel);
  if (inc && scMode === 'map' && !inc.wf) flyTo(inc);
  msg = SCM_LB[scMode][1].split('（')[0];
  dirty();
};
scModeBtn();
if ($('zHeat')) {
  $('zHeat').onclick = () => {
    mapHeatOn = !mapHeatOn;
    $('zHeat').classList.toggle('on', mapHeatOn);
    msg = mapHeatOn ? '地圖案件熱區與分隊負荷圖層已開啟' : '地圖案件熱區圖層已關閉';
    dirty();
    ui();
  };
}
function scSetZoom(z) {
  scZoom = Math.max(0.5, Math.min(3.5, z));
}
$('sIn').onclick = () => scSetZoom(scZoom * 1.25);
$('sOut').onclick = () => scSetZoom(scZoom / 1.25);
$('sFit').onclick = () => {
  scZoom = 1;
};
scv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    scSetZoom(scZoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  },
  { passive: false },
);
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
  },
  { passive: false },
);
let dg = null;
cv.addEventListener('pointerdown', (e) => {
  const rb = cv.getBoundingClientRect();
  if (mapOverlayHit(((e.clientX - rb.left) / rb.width) * cw, ((e.clientY - rb.top) / rb.height) * ch)) {
    dg = null;
    dirty();
    return;
  }
  fly = null;
  dg = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, m: 0 };
  cv.setPointerCapture(e.pointerId);
  cv.style.cursor = 'grabbing';
});
cv.addEventListener('pointermove', (e) => {
  if (!dg) return;
  const dx = e.clientX - dg.x,
    dy = e.clientY - dg.y;
  dg.m = Math.max(dg.m, Math.hypot(dx, dy));
  cam.x = dg.cx - dx;
  cam.y = dg.cy - dy;
  clamp();
});
cv.addEventListener('pointerup', (e) => {
  if (!dg) return;
  const mv = dg.m;
  dg = null;
  cv.style.cursor = 'grab';
  if (mv > 6) return;
  const r = cv.getBoundingClientRect(),
    c = cell();
  const x = (((e.clientX - r.left) / r.width) * cw + cam.x) / c,
    y = (((e.clientY - r.top) / r.height) * ch + cam.y) / c;
  let best = null,
    bd = Math.max(1.4, 22 / c);
  for (const i of S.inc) {
    const d = Math.hypot(i.x + 0.5 - x, i.y + 0.5 - y);
    if (d < bd) {
      bd = d;
      best = i.id;
    }
  }
  for (const i of S.duties) {
    const d = Math.hypot(i.x + 0.5 - x, i.y + 0.5 - y);
    if (d < bd) {
      bd = d;
      best = i.id;
    }
  }
  // 地圖現場模式：點到車輛時選取車輛（案件選取不變）
  if (c >= SC_MAP) {
    const uh = mapUnitHit(x, y);
    if (uh) {
      selU = uh;
      dirty();
      return;
    }
  }
  // 點到局本部（成德分隊／局本部辦公大樓）於右欄開啟各局處選單
  if (best === null && typeof HQ_ID !== 'undefined') {
    const hq = SPOT.find((s) => s.n === '成德'),
      cs = hq && (hq.cells || (hq.p ? [hq.p] : null));
    if (
      cs &&
      cs.some(
        (q) =>
          (x >= q[0] && x <= q[0] + 1 && y >= q[1] && y <= q[1] + 1) ||
          Math.hypot(q[0] + 0.5 - x, q[1] + 0.5 - y) < Math.max(1, 16 / c),
      )
    ) {
      sel = HQ_ID;
      selU = null;
      dirty();
      ui();
      if (isMob()) setMobTab('detail');
      return;
    }
  }
  // 點到消防學校或緊鄰之警察局訓練中心
  if (
    SCHOOL &&
    best === null &&
    x >= SCHOOL.x0 &&
    x <= SCHOOL.x0 + SCHOOL.w &&
    y >= SCHOOL.y0 &&
    y <= SCHOOL.y0 + SCHOOL.h
  ) {
    sel = SCHOOL_ID;
    selU = null;
    dirty();
    if (isMob()) setMobTab('detail');
    return;
  }
  if (
    typeof POL_TC !== 'undefined' &&
    POL_TC &&
    best === null &&
    x >= POL_TC.x0 &&
    x <= POL_TC.x0 + POL_TC.w &&
    y >= POL_TC.y0 &&
    y <= POL_TC.y0 + POL_TC.h
  ) {
    sel = POL_TC_ID;
    selU = null;
    dirty();
    if (isMob()) setMobTab('detail');
    return;
  }
  if (
    typeof MTN_TC !== 'undefined' &&
    MTN_TC &&
    best === null &&
    x >= MTN_TC.x0 &&
    x <= MTN_TC.x0 + MTN_TC.w &&
    y >= MTN_TC.y0 &&
    y <= MTN_TC.y0 + MTN_TC.h
  ) {
    sel = MTN_TC_ID;
    selU = null;
    dirty();
    if (isMob()) setMobTab('detail');
    return;
  }
  sel = best;
  selU = null;
  const bi = S.inc.find((i) => i.id === best);
  if (bi && scMode === 'map' && !bi.wf && c < SC_MAP) flyTo(bi);
  dirty();
  if (best !== null && isMob()) setMobTab('detail');
});
// 地圖現場模式：雙擊放大中的案件進入戰術指揮
cv.addEventListener('dblclick', () => {
  if (cell() < SC_MAP) return;
  const inc = S.inc.find((x) => x.id === sel);
  if (inc && tacHas(inc) && (tacUnlocked() || inc.train)) {
    fly = null;
    tacOpen(inc);
    dirty();
  }
});
function size() {
  const w = $('mapwrap');
  dpr = window.devicePixelRatio || 1;
  bgScale = 0;
  cw = w.clientWidth;
  ch = w.clientHeight;
  base = Math.max(13, Math.min(cw, ch) / 25);
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  ctxMain.setTransform(dpr, 0, 0, dpr, 0, 0);
  clamp();
  if (document.getElementById('scenewrap').style.display !== 'none') sizeScene();
}
window.addEventListener('resize', () => {
  size();
  if (TAC.open) sizeTac();
});
// 雙擊現場畫面進入戰術指揮
scv.addEventListener('dblclick', () => {
  const inc = S.inc.find((x) => x.id === sel);
  if (inc && tacHas(inc) && (tacUnlocked() || inc.train)) {
    tacOpen(inc);
    dirty();
  }
});
size();
reset();
size();
// 測試用：?pause=1 載入後先暫停，避免即時畫面迴圈在測試開始前推進模擬
if (RNG_QS.get('pause') === '1') paused = true;
{
  const sv = saveRead();
  if (sv) {
    msg = '偵測到存檔（' + saveDesc(sv) + '），可到局本部「秘書室」讀取';
    mt = -25;
  }
}
let faults = 0;
let frameN = 0;
function loop(ts) {
  const fms = ts - last,
    dt = Math.min(0.05, fms / 1000 || 0);
  last = ts;
  if (fms > 0 && fms < 1000 && typeof inspFrame === 'function') inspFrame(fms);
  try {
    // 戰術畫面開著時整體時間放慢（戰略與戰術共用同一個時鐘）
    if (!paused && !mgmtHeld()) step(dt * (TAC.open ? TAC.spd : 1));
    trainStep();
    if (TAC.open) drawTac();
    else {
      flyStep(ts);
      draw();
      if ((++frameN & 1) === 0) {
        drawScene();
        if (typeof HQ_ID !== 'undefined' && sel === HQ_ID) {
          if (hqTab === 'cc' && typeof drawCCView === 'function') drawCCView();
          else if (hqTab !== 'cc' && typeof drawHQDeptView === 'function') drawHQDeptView(hqTab);
        }
      }
    }
    if (typeof sirenTick === 'function') sirenTick();
    if (typeof inspTick === 'function') inspTick();
    uiT += dt;
    if (uiT > 0.28) {
      uiT = 0;
      ui();
      if (TAC.open) tacUI();
    }
    if (msg) {
      mt += dt;
      if (mt > 5) {
        msg = '';
        mt = 0;
        dh = '';
      }
    } else mt = 0;
  } catch (err) {
    faults++;
    console.error(err);
    if (typeof inspErr === 'function') inspErr(err, '主迴圈');
    msg = '系統異常已跳過一次更新（' + faults + '）';
    mt = 0;
    dh = '';
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
