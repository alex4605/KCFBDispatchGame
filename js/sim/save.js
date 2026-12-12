// 存檔與讀檔：保存「生涯」狀態（日數、經費、評鑑、分隊與車隊、改裝、捐贈與理賠紀錄、裝備），不保存進行中案件
// 地圖不寫進存檔：存地圖種子（S.seed），讀檔時以同一種子重建出完全相同的地圖，再套回車隊與經營狀態
// 每日結算時自動存檔；局本部「秘書室」可手動存檔、讀檔、匯出／匯入 JSON 檔
'use strict';
const SAVE_KEY = 'kcfb.save',
  SAVE_VER = 2;
// 只屬於當下進行狀態的欄位，不寫入存檔（讀檔後由新局重新產生）
const SAVE_S_SKIP = new Set([
  'units',
  'inc',
  'duties',
  'ix',
  'tick',
  'mr',
  'mrT',
  'repLast',
  'spawn',
  'dspawn',
  't',
  'crashCd',
  'donT',
  'over',
  'seed',
]);
const SAVE_U_SKIP = new Set([
  'x',
  'y',
  'path',
  'st',
  'inc',
  'duty',
  'off',
  'wait',
  'turn',
  'turnTier',
  'oosT',
  'oosReason',
  'oosAfter',
  'mode',
  'tp',
  'crew',
  'res',
  'slot',
  'arm',
  'parked',
  'ox',
  'oy',
  'hd',
  'tank',
  'back',
  '_eq',
  '_eqTp',
  'lead',
  'at',
  'rtn',
  'txT',
  'clean',
  'say',
  'sayT',
  'jam',
  'sigWait',
  'evp',
  '_rerouteAt',
  '_jamRepAt',
  '_sigStopT',
  '_sigKey',
  '_sigRepAt',
]);
// 不屬於本市常備車隊的車輛：跨縣市支援、訓練車、已報廢
const saveKeepUnit = (u) => !u.ma && !u.trainee && !u.gone && !u.temp;

/** 目前遊戲狀態 → 可 JSON 化的存檔物件 */
function saveSnapshot() {
  const s = {};
  for (const k in S) {
    if (SAVE_S_SKIP.has(k)) continue;
    const v = S[k];
    if (typeof v === 'function') continue;
    s[k] = v;
  }
  const units = [];
  for (const u of S.units) {
    if (!saveKeepUnit(u)) continue;
    const o = {};
    for (const k in u) if (!SAVE_U_SKIP.has(k)) o[k] = u[k];
    units.push(o);
  }
  return JSON.parse(JSON.stringify({ v: SAVE_VER, ts: Date.now(), seed: S.seed, uid, s, units }));
}

/**
 * 第 1 版存檔 → 第 2 版：SNAME 在成德之後插入港務一、港務二（索引 14、15），
 * 存檔中第 14 號以後的分隊索引一律往後移 2；港務消防隊車輛在讀檔後補上
 * @param {any} snap
 */
function saveMigrate(snap) {
  if (!snap || typeof snap !== 'object' || snap.v !== 1) return snap;
  const AT = 14,
    sh = (si) => (typeof si === 'number' && si >= AT ? si + 2 : si);
  for (const u of snap.units || []) u.si = sh(u.si);
  const s = snap.s || {};
  if (typeof s.nst === 'number' && s.nst >= AT) s.nst += 2;
  if (Array.isArray(s.tp) && s.tp.length >= AT) s.tp.splice(AT, 0, 0, 0);
  const H = s.hr;
  if (H && typeof H === 'object') {
    if (Array.isArray(H.st) && H.st.length >= AT) H.st.splice(AT, 0, { auth: 0, staff: 0 }, { auth: 0, staff: 0 });
    for (const k of ['pipe', 'tpPipe', 'napPipe'])
      if (Array.isArray(H[k]))
        for (const p of H[k])
          if (p && typeof p === 'object') {
            p.si = sh(p.si);
            p.to = sh(p.to);
          }
  }
  delete s.brigMap; // 大隊編組依新索引重算
  snap.v = 2;
  snap.portAdd = 1;
  return snap;
}

/** 檢查存檔格式；回傳錯誤原因，沒問題回傳 '' */
function saveCheck(snap) {
  if (!snap || typeof snap !== 'object') return '不是存檔格式';
  saveMigrate(snap);
  if (snap.v !== SAVE_VER) return '存檔版本不符（' + snap.v + '，目前為 ' + SAVE_VER + '）';
  if (
    !Number.isFinite(snap.seed) ||
    !snap.s ||
    !Number.isFinite(snap.s.day) ||
    !Array.isArray(snap.units) ||
    !snap.units.length
  )
    return '存檔內容不完整';
  return '';
}

/** 套用存檔：以存檔種子重建地圖，再還原車隊與經營狀態；回傳錯誤原因，成功回傳 '' */
function saveApply(snap) {
  const bad = saveCheck(snap);
  if (bad) return bad;
  reset(snap.seed);
  S.units = [];
  let maxId = 0;
  for (const su of snap.units) {
    if (!SPOT[su.si] || !CODE[su.code]) continue;
    const u = addU(su.si, su.code);
    Object.assign(u, su);
    u.jam = 0;
    u.sigWait = 0;
    u.evp = 0;
    delete u._rerouteAt;
    delete u._jamRepAt;
    delete u._sigStopT;
    delete u._sigKey;
    delete u._sigRepAt;
    if (typeof vehSupports === 'function' && vehSupports(u.code) && u.cfg) vehApplyToUnit(u, u.cfg);
    maxId = Math.max(maxId, u.id);
  }
  for (const k in snap.s) if (!SAVE_S_SKIP.has(k)) S[k] = snap.s[k];
  // 舊版存檔沒有港務消防隊：依開局編制補上
  if (snap.portAdd)
    for (const [si, codes] of PORT_ROSTER) if (!S.units.some((u) => u.si === si)) for (const c of codes) addU(si, c);
  // 時間接在該日開頭；新的一日結算在本日結束時
  S.t = DAY_LEN * (S.day - 1);
  S.over = S.rep <= 0;
  uid = Math.max(uid, snap.uid || 0, maxId + 1);
  S.ix = null;
  reindex();
  if (typeof sdayAfterLoad === 'function') sdayAfterLoad();
  if (typeof trafficRebuildGrid === 'function') trafficRebuildGrid();
  return '';
}

function saveWrite(snap) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
    return true;
  } catch {
    return false;
  }
}
function saveRead() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return v && !saveCheck(v) ? v : null;
  } catch {
    return null;
  }
}
// 每日結算後自動存檔（訓練或評鑑歸零時不存）
function saveAuto() {
  if (S.over || (typeof TRAIN !== 'undefined' && TRAIN.inc)) return;
  saveWrite(saveSnapshot());
}

const saveDesc = (v) =>
  '第 ' +
  v.s.day +
  ' 日 · 經費 ' +
  fmtMoney(v.s.money) +
  ' · 評鑑 ' +
  Math.round(v.s.rep) +
  ' · 分隊 ' +
  v.s.nst +
  ' · 車輛 ' +
  v.units.length +
  ' 輛';
function saveStamp(ts) {
  const d = new Date(ts),
    p = (n) => String(n).padStart(2, '0');
  return (
    d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
  );
}

let savePend = null;

/** 秘書室的存檔區塊 */
function saveHTML() {
  const v = saveRead();
  let pend = '';
  if (savePend) {
    const isDel = savePend.kind === 'del';
    const txt = isDel
      ? '確定刪除本機存檔？刪除後無法復原。'
      : '讀取' +
        savePend.from +
        '（<b>' +
        saveDesc(savePend.v) +
        '</b>）將取代目前進度，進行中的案件不會保留。確定讀取？';
    pend =
      '<div class="note" style="margin:6px 0 2px;padding:8px 10px;background:rgba(245,158,11,.14);border-left:3px solid #f59e0b;color:var(--fg)">' +
      '<div style="margin-bottom:6px">⚠ ' +
      txt +
      '</div>' +
      '<div class="row" style="justify-content:flex-start;gap:6px;padding:0">' +
      '<button data-save="confirm" class="on">' +
      (isDel ? '✓ 確定刪除' : '✓ 確定讀取') +
      '</button>' +
      '<button data-save="cancel">取消</button>' +
      '</div></div>';
  }
  return (
    '<div class="shopg">存檔管理 <span class="sub">（每日結算自動存檔；進行中案件不保存）</span></div>' +
    '<div class="sec-log"><div class="sec-lr"><span>' +
    (v ? '目前存檔：<b>' + saveDesc(v) + '</b>' : '尚無存檔') +
    '</span>' +
    '<span class="mono">' +
    (v ? saveStamp(v.ts) : '') +
    '</span></div></div>' +
    '<div class="row" style="justify-content:flex-start;gap:6px;padding:4px 0;flex-wrap:wrap">' +
    '<button data-save="save" class="on">💾 立即存檔</button>' +
    '<button data-save="load"' +
    (v ? '' : ' disabled') +
    '>讀取存檔</button>' +
    '<button data-save="export">匯出存檔檔案</button>' +
    '<button data-save="import">匯入存檔檔案</button>' +
    '<button data-save="del"' +
    (v ? '' : ' disabled') +
    '>刪除存檔</button>' +
    '</div>' +
    pend
  );
}

function saveLoadConfirm(v, from) {
  savePend = { kind: 'load', v, from };
  msg = '請確認是否讀取' + from;
  dirty();
  ui();
}

/** 秘書室存檔按鈕 */
function saveAction(k) {
  if (k === 'cancel') {
    savePend = null;
    msg = '已取消操作';
    return;
  }
  if (k === 'confirm') {
    const p = savePend;
    savePend = null;
    if (!p) return;
    if (p.kind === 'del') {
      try {
        localStorage.removeItem(SAVE_KEY);
        msg = '已刪除存檔';
      } catch {
        msg = '刪除存檔失敗';
      }
      return;
    }
    if (p.kind === 'load') {
      const err = saveApply(p.v);
      msg = err ? '讀檔失敗：' + err : '已讀取' + p.from + '：' + saveDesc(p.v);
      bgScale = 0;
      return;
    }
  }
  if (k === 'save') {
    savePend = null;
    const v = saveSnapshot();
    msg = saveWrite(v) ? '已存檔：' + saveDesc(v) : '存檔失敗：瀏覽器不允許寫入本機儲存空間';
    return;
  }
  if (k === 'load') {
    const v = saveRead();
    if (v) saveLoadConfirm(v, '存檔');
    else msg = '沒有可讀取的存檔';
    return;
  }
  if (k === 'del') {
    const v = saveRead();
    if (v) {
      savePend = { kind: 'del' };
      msg = '請確認是否刪除本機存檔';
    } else msg = '尚無可刪除的存檔';
    return;
  }
  if (k === 'export') {
    savePend = null;
    const v = saveSnapshot(),
      a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(v)], { type: 'application/json' }));
    a.download = 'kcfb-save-day' + v.s.day + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg = '已匯出存檔：' + saveDesc(v);
    return;
  }
  if (k === 'import') {
    savePend = null;
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      f.text().then((t) => {
        let v = null;
        try {
          v = JSON.parse(t);
        } catch {}
        const bad = saveCheck(v);
        if (bad) {
          msg = '匯入失敗：' + bad;
          dirty();
          ui();
          return;
        }
        saveLoadConfirm(v, '匯入的存檔');
      });
    };
    inp.click();
  }
}
