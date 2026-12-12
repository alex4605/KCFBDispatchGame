// @ts-check
// 指揮中心面板按鈕事件路由器（依領域拆分為局本部／名冊訓練／案件派遣，與主迴圈解耦）
'use strict';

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
  'ntriage',
  'cb',
  'stand',
  'abdrill',
  'tac',
  'buy',
  'hrplan',
  'pubspk',
  'flt',
  'tctab',
  'cert',
  'emsx',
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
  'optog',
  'opfocus',
  'emstab',
  'emstree',
  'emsnode',
  'emsunlock',
  'emstrain',
  'hrpol',
  'emsevalf',
  'geartab',
  'resctab',
];
const MAIN_CLICK_SEL = MAIN_CLICK.map((k) => '[data-' + k + ']').join(',') + ',#rs';

/**
 * 處理局本部、統計、預防、民力、督察、存檔、特殊日、購車與人資操作
 * @param {DOMStringMap} D
 * @returns {boolean} 是否已消費該點擊事件
 */
function handleHqClick(D) {
  if (D.optog) {
    if (typeof opinionToggle === 'function') opinionToggle();
    return true;
  }
  if (D.opfocus) {
    const id = +D.opfocus;
    const inc = S.inc.find((x) => x.id === id);
    if (inc) {
      selInc(inc.id);
      if (isMob()) setMobTab('detail');
    }
    return true;
  }
  if (D.mobtab) {
    setMobTab(D.mobtab);
    return true;
  }
  if (D.dtab) {
    dTab = D.dtab;
    dirty();
    ui();
    return true;
  }
  if (D.tctab) {
    TC_TAB = D.tctab === 'lv' ? 'lv' : 'cert';
    dirty();
    ui();
    return true;
  }
  if (D.hqtab) {
    const [tb, sub] = String(D.hqtab).split(':');
    // 證照與 EMT-P 已移到訓練中心
    if (tb === 'train') {
      if (typeof emsTreeOn !== 'undefined' && emsTreeOn && typeof emsTreeClose === 'function') emsTreeClose();
      tcOpen(D.cert);
      if (isMob()) setMobTab('detail');
      return true;
    }
    if (tb === 'acct' || tb === 'hr') hqAhSub = tb === 'hr' || sub === 'hr' ? 'hr' : 'acct';
    hqTab = tb;
    if (tb === 'insp' && sub && typeof inspSub !== 'undefined') inspSub = sub;
    if (tb === 'rescue' && typeof hqRescTab !== 'undefined')
      hqRescTab = /** @type {'fleet' | 'gear'} */ (sub === 'gear' ? 'gear' : 'fleet');
    hqLastBuy = null;
    if (typeof emsTreeOn !== 'undefined' && emsTreeOn && typeof emsTreeClose === 'function') emsTreeClose();
    dirty();
    ui();
    return true;
  }
  if (D.resctab) {
    if (typeof hqRescTab !== 'undefined') hqRescTab = /** @type {'fleet' | 'gear'} */ (D.resctab);
    dirty();
    ui();
    return true;
  }
  if (D.emstab) {
    if (typeof hqEmsTab !== 'undefined') hqEmsTab = /** @type {'emoc' | 'ops' | 'eval'} */ (D.emstab);
    dirty();
    ui();
    return true;
  }
  if (D.emsevalf) {
    if (typeof hqEmsEvalFilter !== 'undefined')
      hqEmsEvalFilter = /** @type {'all' | 'exc' | 'good' | 'norm' | 'def' | 'liab'} */ (D.emsevalf);
    dirty();
    ui();
    return true;
  }
  if (D.geartab) {
    if (typeof hqGearTab !== 'undefined') hqGearTab = /** @type {'all' | 'fire' | 'rescue' | 'ems'} */ (D.geartab);
    dirty();
    ui();
    return true;
  }
  if (D.emstree) {
    if (D.emstree === 'open' && typeof emsTreeOpen === 'function') emsTreeOpen();
    else if (typeof emsTreeClose === 'function') emsTreeClose();
    return true;
  }
  if (D.emsnode) {
    if (typeof emsTreeSel !== 'undefined') emsTreeSel = D.emsnode;
    if (typeof emsTreeRender === 'function') emsTreeRender();
    return true;
  }
  if (D.hrpol) {
    const [k, v] = String(D.hrpol).split(':');
    if (typeof hrSetPolicy === 'function') hrSetPolicy(k, v);
    dirty();
    ui();
    return true;
  }
  if (D.emstrain !== undefined) {
    if (typeof emsSkillSetTrain === 'function') emsSkillSetTrain(Number(D.emstrain));
    dirty();
    ui();
    return true;
  }
  if (D.emsunlock) {
    if (typeof emsProtoUnlock === 'function') {
      const err = emsProtoUnlock(D.emsunlock);
      if (err) msg = err;
    }
    if (typeof emsTreeRender === 'function') emsTreeRender();
    dirty();
    ui();
    return true;
  }
  if (D.inspsub) {
    if (typeof inspSub !== 'undefined') inspSub = D.inspsub;
    dirty();
    ui();
    return true;
  }
  if (D.lodstart) {
    const [id, mode] = String(D.lodstart).split(':');
    if (typeof lodStartInv === 'function') lodStartInv(+id, /** @type {'int' | 'ext'} */ (mode));
    dirty();
    ui();
    return true;
  }
  if (D.loddec) {
    const [id, key] = String(D.loddec).split(':');
    if (typeof lodDecide === 'function') lodDecide(+id, key);
    dirty();
    ui();
    return true;
  }
  if (D.inspexp) {
    inspExport();
    return true;
  }
  if (D.inspclr) {
    inspClear();
    dirty();
    ui();
    return true;
  }
  if (D.stfilt) {
    statsFilter = D.stfilt;
    dirty();
    ui();
    return true;
  }
  if (D.strep) {
    if (typeof statsOpenRep === 'function') statsOpenRep(+D.strep);
    dirty();
    ui();
    return true;
  }
  if (D.stfocus) {
    const sp = SPOT[+D.stfocus];
    if (sp && sp.p) {
      if (isMob()) setMobTab('map');
      if (zoom < 14) setZoom(14);
      center({ x: sp.p[0], y: sp.p[1] });
    }
    return true;
  }
  if (D.stloc) {
    const [lx, ly] = D.stloc.split(',').map(Number);
    if (Number.isFinite(lx) && Number.isFinite(ly)) {
      if (isMob()) setMobTab('map');
      if (zoom < 14) setZoom(14);
      center({ x: lx, y: ly });
    }
    return true;
  }
  if (D.mapheat) {
    mapHeatOn = !mapHeatOn;
    const zh = $('zHeat');
    if (zh) zh.classList.toggle('on', mapHeatOn);
    msg = mapHeatOn ? '地圖案件熱區與分隊負荷圖層已開啟' : '地圖案件熱區圖層已關閉';
    dirty();
    ui();
    return true;
  }
  if (D.fold) {
    UI_FOLD[D.fold] = !UI_FOLD[D.fold];
    dirty();
    ui();
    return true;
  }
  if (D.prevsub) {
    prevSub = D.prevsub;
    dirty();
    ui();
    return true;
  }
  if (D.civsub) {
    if (typeof civEnsure === 'function') civEnsure().ui.sub = D.civsub;
    dirty();
    ui();
    return true;
  }
  if (D.civsec) {
    if (typeof civEnsure === 'function') civEnsure().ui.sec = D.civsec;
    dirty();
    ui();
    return true;
  }
  if (D.civtr) {
    const [secK, trK] = String(D.civtr).split(':');
    if (typeof civRunTrain === 'function') {
      const err = civRunTrain(secK, trK);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
  }
  if (D.civact) {
    const [secK, actK] = String(D.civact).split(':');
    if (typeof civRunAct === 'function') {
      const err = civRunAct(secK, actK);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
  }
  if (D.civcr) {
    if (typeof civDecideCrisis === 'function') {
      const err = civDecideCrisis(D.civcr);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
  }
  if (D.civproj) {
    if (typeof civRunProj === 'function') {
      const err = civRunProj(D.civproj);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
  }
  if (D.civmode) {
    if (typeof civChiefSetMode === 'function') {
      const err = civChiefSetMode(D.civmode);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
  }
  if (D.civres) {
    if (typeof civChiefSetReserve === 'function') {
      const err = civChiefSetReserve(+D.civres);
      if (err) msg = err;
    }
    dirty();
    ui();
    return true;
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
    return true;
  }
  if (D.hzdlg) {
    const [a, b2] = D.hzdlg.split(':');
    msg = hazDecide(+a, b2) || msg;
    dirty();
    ui();
    return true;
  }
  if (D.fiinv) {
    const e2 = fiInvestigate(+D.fiinv);
    msg = e2 || '已派員前往火場勘查：' + (fiCase(+D.fiinv) || { n: '' }).n;
    dirty();
    ui();
    return true;
  }
  if (D.fievt) {
    msg = fiEvtDecide(D.fievt) || msg;
    dirty();
    ui();
    return true;
  }
  if (D.fiact) {
    const [a, b2] = D.fiact.split(':');
    msg = fiAct(+a, b2) || msg;
    dirty();
    ui();
    return true;
  }
  if (D.save) {
    saveAction(D.save);
    dirty();
    ui();
    return true;
  }
  if (D.sdprep) {
    sdayPrep(D.sdprep);
    dirty();
    ui();
    return true;
  }
  if (D.sdgo) {
    const [k2, l2] = String(D.sdgo).split(':');
    const er = sdaySchedule(k2, +l2, true);
    if (er) msg = er;
    dirty();
    ui();
    return true;
  }
  if (D.hlaunch && typeof tacHistLaunchScenario === 'function') {
    const er = tacHistLaunchScenario(D.hlaunch);
    if (er) msg = er;
    dirty();
    ui();
    return true;
  }
  if (D.hqgear) {
    const [gk, ik, tk] = String(D.hqgear).split(':');
    hqBuyGear(gk, ik, tk);
    dirty();
    ui();
    return true;
  }
  if (D.donopen) {
    const id = +D.donopen;
    hqSecOpenId = hqSecOpenId === id ? null : id;
    dirty();
    ui();
    return true;
  }
  if (D.doncfg) {
    if (typeof garageOpen === 'function') garageOpen({ mode: 'donate', donId: +D.doncfg });
    return true;
  }
  if (D.donrej) {
    if (typeof econRejectDonation === 'function') econRejectDonation(+D.donrej);
    if (hqSecOpenId === +D.donrej) hqSecOpenId = null;
    dirty();
    ui();
    return true;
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
    return true;
  }
  if (D.cctog) {
    const cc = S.cc;
    if (cc) {
      if (D.cctog === 'disp') cc.dispOn = cc.dispOn ? 0 : 1;
      if (D.cctog === 'nurse') cc.nurseOn = cc.nurseOn ? 0 : 1;
    }
    dirty();
    ui();
    return true;
  }
  if (D.mgmtrun) {
    mgmtToggle();
    if (typeof garageOn !== 'undefined' && garageOn) garageRender();
    dh = '';
    ui();
    return true;
  }
  if (D.garage) {
    hqLastBuy = null;
    if (typeof emsTreeOn !== 'undefined' && emsTreeOn && typeof emsTreeClose === 'function') emsTreeClose();
    if (typeof garageOpen === 'function') {
      const [k, v] = String(D.garage).split(':');
      if (k === 'u') garageOpen({ unitId: +v });
      else if (k === 'tpl') garageOpen({ mode: 'tpl', cls: v || '11' });
      else garageOpen();
    }
    return true;
  }
  if (D.pubspk !== undefined) {
    if (typeof pubSetSpk === 'function') pubSetSpk(D.pubspk);
    dirty();
    ui();
    return true;
  }
  if (D.hrplan) {
    const [k, v] = String(D.hrplan).split(':');
    if (typeof hrSetPlan === 'function') hrSetPlan(k, v);
    dirty();
    ui();
    return true;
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
      // 輿情用：新車交車打卡文
      S.opNew = { k: 'veh', day: S.day, t: S.t, cs: u.cs, n: CODE[c].n, st: SPOT[shopSt].n };
      if (typeof hrMoraleEv === 'function') hrMoraleEv(1, '新車到位');
      msg = '已增購 ' + u.cs + '（' + CODE[c].n + '，-' + fmtMoney(totP) + '）';
      if (typeof hrWant === 'function' && S.hr && S.hr.st[shopSt]) {
        const gap = hrWant(shopSt) - S.hr.st[shopSt].auth;
        if (gap > 0) msg += '；分隊人力需求超出編制 ' + gap + ' 人，請至人事室送議會增員';
      }
    }
    dirty();
    ui();
    return true;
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
      if (typeof hrOnNewStation === 'function') hrOnNewStation(i);
      // 輿情用：新分隊開幕打卡文
      S.opNew = { k: 'stn', day: S.day, t: S.t, cs: '', n: '', st: SPOT[i].n };
      const nb = mcvBrigades();
      msg =
        '已成立 ' +
        SPOT[i].n +
        '分隊（-' +
        fmtMoney(ECON.newStation) +
        '，配屬 1 幫浦 1 救護 1 警備' +
        (SABS[SPOT[i].n] || SABSN[SPOT[i].n] ? ' 1 越野警備' : '') +
        '）' +
        (nb && nb.length
          ? '，並新成立 ' + nb.join('、') + '！'
          : '，每日公務預算基本額度 +' + fmtMoney(ECON.stBonus) + '。');
    }
    dirty();
    ui();
    return true;
  }
  return false;
}

/**
 * 處理名冊、車輛保養／歸隊、互助支援、消防學校訓練與公務派遣
 * @param {DOMStringMap} D
 * @param {HTMLElement} b
 * @returns {boolean} 是否已消費該點擊事件
 */
/** 名冊移撥（拖曳或選單）：成功後重繪，失敗顯示原因 @param {number} id @param {number} si */
function rosterRehome(id, si) {
  const u = S.units.find((x) => x.id === id);
  if (!u) return;
  const why = unitRehome(u, si);
  if (why) msg = (u.cs || '') + ' 無法移撥：' + why;
  rsh = '';
  dirty();
  ui();
}
function handleRosterUnitClick(D, b) {
  if (D.rf) {
    rosterFilter = D.rf;
    rsh = '';
    ui();
    return true;
  }
  if (D.ru) {
    const id = +D.ru;
    rosterSelU = rosterSelU === id ? null : id;
    rsh = '';
    ui();
    return true;
  }
  if (D.ruc) {
    rosterSelU = null;
    rsh = '';
    ui();
    return true;
  }
  if (D.ucenter) {
    const uid2 = +D.ucenter;
    const u = S.units.find((x) => x.id === uid2);
    rosterOn = false;
    rsh = '';
    if (u) {
      selU = u.id;
      if (isMob()) setMobTab('map');
      center(u);
    }
    dirty();
    ui();
    return true;
  }
  if (D.mrsend) {
    const mrId = +D.mrsend;
    const r = (S.mr || []).find((x) => x.id === mrId);
    if (r) mrSend(r);
    dirty();
    return true;
  }
  if (D.mrno) {
    const mrId = +D.mrno;
    S.mr = (S.mr || []).filter((x) => x.id !== mrId);
    sel = null;
    msg = '已婉拒支援請求';
    dirty();
    return true;
  }
  if (D.rosterclose) {
    rosterOn = false;
    rsh = '';
    return true;
  }
  if (D.uc) {
    selU = null;
    dirty();
    return true;
  }
  if (D.oos) {
    const uid2 = +D.oos;
    const u = S.units.find((x) => x.id === uid2);
    if (u && u.st === 'idle') {
      u.st = 'oos';
      u.oosT = 60;
      u.oosReason = '例行保養';
    }
    dirty();
    return true;
  }
  if (D.cert) {
    certClick(D.cert);
    dirty();
    ui();
    return true;
  }
  if (D.emsx) {
    const [k, v] = String(D.emsx).split(':');
    if (typeof emsXSet === 'function') emsXSet(k, v);
    dirty();
    ui();
    return true;
  }
  if (D.flt) {
    const [act, id] = String(D.flt).split(':');
    if (typeof fleetAct === 'function') fleetAct(act, +id);
    dirty();
    ui();
    return true;
  }
  if (D.ret) {
    const uid2 = +D.ret;
    const u = S.units.find((x) => x.id === uid2);
    if (u && u.st === 'oos' && !u.gone && (!u.oosReason || u.oosReason === '例行保養')) {
      u.st = 'idle';
      u.oosT = 0;
      u.oosReason = '';
    }
    dirty();
    return true;
  }
  if (D.sel) {
    if (!b.closest('#calls')) {
      selInc(+D.sel);
      if (isMob()) setMobTab('detail');
    }
    return true;
  }
  // 消防學校
  if (D.gosch) {
    sel = SCHOOL_ID;
    selU = null;
    if (SCHOOL) center({ x: SCHOOL.p[0], y: SCHOOL.p[1] });
    if (isMob()) setMobTab('detail');
    dirty();
    return true;
  }
  // 田埔山域訓練場
  if (D.gomtn) {
    sel = MTN_TC_ID;
    selU = null;
    if (typeof MTN_TC !== 'undefined' && MTN_TC) center({ x: MTN_TC.p[0], y: MTN_TC.p[1] });
    if (isMob()) setMobTab('detail');
    dirty();
    return true;
  }
  if (D.train) {
    trainStart(+D.train);
    return true;
  }
  if (D.trainstop) {
    trainEnd('已放棄訓練。');
    return true;
  }
  if (D.trainskip) {
    trainSkip();
    return true;
  }
  if (D.trbrief !== undefined) {
    if (!b.closest('#tac')) {
      trainFold(D.trbrief);
      ui();
    }
    return true; // 戰術側欄的同一按鈕由 tac-view.js 處理
  }
  if (D.duty) {
    const uid2 = +D.duty;
    const u = S.units.find((x) => x.id === uid2),
      d = S.duties.find((x) => x.id === sel);
    if (u && d && !d.unit) {
      const p = chase(getF(d, modeOf(u.code)), u);
      if (p) {
        u.path = p;
        if (typeof orientUnitToPath === 'function') orientUnitToPath(u, p);
        u.st = 'dgo';
        u.turn = 5 + rng() * 4;
        u.duty = d.id;
        u.inc = null;
        d.unit = u.id;
      } else msg = u.cs + ' 無法抵達勤務地點';
    }
    dirty();
    return true;
  }
  return false;
}

/**
 * 處理選中案件的勤務派遣、線上指導（DAI）、跨單位協調與接管現場指揮
 * @param {Incident} inc
 * @param {DOMStringMap} D
 */
function handleIncidentClick(inc, D) {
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
      if (typeof pubOnRefer === 'function') pubOnRefer(/動保|農業/.test(ag) ? 'animal' : 'nonemg');
      if (typeof statsRecord === 'function') statsRecord(inc, 1, g);
      release(inc, 0);
      S.inc.splice(S.inc.indexOf(inc), 1);
      if (sel === inc.id) sel = null;
    }
    dirty();
    return;
  }
  if (D.cb && typeof unclearCanCallback === 'function' && unclearCanCallback(inc)) {
    const r = unclearCallback(inc);
    msg = r.msg;
    if (r.closePrank) {
      // 證實惡作劇：免派車結案
      const g = repGain(0.6);
      S.score += 20;
      S.solved++;
      if (typeof statsRecord === 'function') statsRecord(inc, 1, g);
      release(inc, 0);
      S.inc.splice(S.inc.indexOf(inc), 1);
      if (sel === inc.id) sel = null;
      msg += '（評鑑 +' + g.toFixed(1) + '）';
    }
    dirty();
    return;
  }
  if (D.ntriage && inc.nurseTriage && inc.nurseTriage.nonUrgent && !inc.rev) {
    const nt = inc.nurseTriage;
    const T = S.t - inc.t0;
    if (D.ntriage === 'advise') {
      if (nt.hiddenCrit) {
        nt.nonUrgent = 0;
        nt.action = 'escalated';
        inc.pm.als = true;
        S.rep -= 3;
        // 藏著的危急病況浮現（例如頭暈其實是小腦中風）：改判主訴
        const M0 = inc.pm.cc !== undefined ? MED[inc.pm.cc] : null;
        const hi = M0 && M0.hidTo && typeof medIdxByImp === 'function' ? medIdxByImp(M0.hidTo) : -1;
        if (hi >= 0) {
          inc.pm.cc = hi;
          // 已量過的生命徵象跟著惡化，避免「過敏性休克」卻 BP 150
          if (inc.pm.vs1) inc.pm.vs1 = vsOf(MED[hi], 0, 0);
          if (inc.pm.vs2) inc.pm.vs2 = vsOf(MED[hi], 1, 0);
        }
        const hidTxt = hi >= 0 ? '，疑似' + MED[hi].imp.replace(/^疑似/, '') : '';
        inc.log.push({
          w: '台',
          s:
            '（分流護理師）複評時病患症狀加劇' +
            (hidTxt || '且伴隨胸悶頭暈') +
            '，已立即中止勸導並請求儘速派遣救護車！',
          t: T,
        });
        msg = '分流複評警示：' + (inc.nm || KIND[inc.k].n) + ' 症狀惡化' + hidTxt + '，仍須派遣救護車！（評鑑 -3）';
      } else {
        const g = repGain(0.9);
        S.score += 45;
        S.solved++;
        S.nurseSaved = (S.nurseSaved || 0) + 1;
        if (typeof pubOnRefer === 'function') pubOnRefer('nonemg');
        msg =
          '分流護理師衛教結案：' +
          (inc.nm || KIND[inc.k].n) +
          ' ' +
          inc.addr +
          '（免派救護車，評鑑 +' +
          g.toFixed(1) +
          '）';
        if (typeof emsEvaluateCase === 'function') emsEvaluateCase(inc, 1, { diverted: true });
        if (typeof statsRecord === 'function') statsRecord(inc, 1, g);
        release(inc, 0);
        S.inc.splice(S.inc.indexOf(inc), 1);
        if (sel === inc.id) sel = null;
      }
    } else if (D.ntriage === 'defer' && nt.action !== 'defer') {
      nt.action = 'defer';
      inc.left += 120;
      inc.max = Math.max(inc.max, inc.left);
      inc.log.push({
        w: '台',
        s: '（分流護理師）已向報案人衛教並說明列為次優先緩派，如有惡化請立即再次撥打 119。',
        t: T,
      });
      msg = '已列為次優先緩派：' + (inc.nm || KIND[inc.k].n) + '（應派時限 +120 秒）';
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
      if (!sendLv(inc, pi + 1) && !msg) msg = '已派遣' + LVN[(inc.al || 0) | 0] + '火警編組';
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
    const uid2 = +D.rc;
    const u = S.units.find((x) => x.id === uid2);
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
    const uid2 = +D.send;
    const u = S.units.find((x) => x.id === uid2);
    if (u && u.st === 'idle') {
      send(inc, u, D.mode || null);
      if (typeof sfxPtt === 'function') sfxPtt('disp');
    }
    dirty();
  }
}

/** 掛載指揮中心全域點擊與表單事件分派 */
function bindMainClickRouter() {
  document.body.addEventListener('click', (e) => {
    const el = evEl(e);
    if (el.id === 'emsTreeModal' && typeof emsTreeClose === 'function') {
      emsTreeClose();
      return;
    }
    const appEl = $('app');
    if (appEl && appEl.classList.contains('mob-menu-open') && !el.closest('#btnMobMenu,.hdr-extra')) {
      appEl.classList.remove('mob-menu-open');
    }

    const f = el.closest('[data-fold]');
    if (f && f.dataset.fold) {
      const k = f.dataset.fold;
      FOLD[k] = !FOLD[k];
      UI_FOLD[k] = !UI_FOLD[k];
      dirty();
      ui();
      return;
    }

    const up = el.closest('[data-up]');
    if (up) {
      const incUp = S.inc.find((x) => x.id === sel);
      if (incUp) {
        msg = '';
        const al = (incUp.al || 0) | 0;
        if (al < 1) msg = '請先派遣一級火警';
        else if (al >= 3) msg = '已是三級火警編組';
        else if (!sendLv(incUp, al + 1) && !msg) msg = '無法升級';
        dirty();
        ui();
      }
      return;
    }

    const b = el.closest(MAIN_CLICK_SEL);
    if (!b) return;
    msg = '';
    const D = b.dataset;

    if (handleHqClick(D)) return;
    if (handleRosterUnitClick(D, b)) return;

    const wi = S.inc.find((x) => x.id === sel);
    if (wi && wfClick(wi, D)) {
      dirty();
      return;
    }
    if (b.id === 'rs') {
      reset();
      bgScale = 0;
      dirty();
      return;
    }
    if (!wi) return;
    handleIncidentClick(wi, D);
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
    if (t.dataset && t.dataset.rmv && t.value !== '') rosterRehome(+t.dataset.rmv, +t.value);
  });
  // 名冊拖曳移撥：把待命車輛拖到其他分隊列
  const rp = $('roster');
  if (rp) {
    rp.addEventListener('dragstart', (e) => {
      const c =
        /** @type {HTMLElement} */ (e.target).closest && /** @type {HTMLElement} */ (e.target).closest('[data-ru]');
      if (!c || !e.dataTransfer) return;
      e.dataTransfer.setData('text/plain', c.getAttribute('data-ru') || '');
      e.dataTransfer.effectAllowed = 'move';
      rp.classList.add('dragging');
    });
    rp.addEventListener('dragend', () => {
      rp.classList.remove('dragging');
      for (const el of rp.querySelectorAll('.rs.dropok')) el.classList.remove('dropok');
    });
    rp.addEventListener('dragover', (e) => {
      const r =
        /** @type {HTMLElement} */ (e.target).closest && /** @type {HTMLElement} */ (e.target).closest('[data-rst]');
      if (!r) return;
      e.preventDefault();
      for (const el of rp.querySelectorAll('.rs.dropok')) if (el !== r) el.classList.remove('dropok');
      r.classList.add('dropok');
    });
    rp.addEventListener('drop', (e) => {
      const r =
        /** @type {HTMLElement} */ (e.target).closest && /** @type {HTMLElement} */ (e.target).closest('[data-rst]');
      if (!r || !e.dataTransfer) return;
      e.preventDefault();
      r.classList.remove('dropok');
      rp.classList.remove('dragging');
      rosterRehome(+e.dataTransfer.getData('text/plain'), +(r.getAttribute('data-rst') || -1));
    });
  }
}
