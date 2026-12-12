// 核心互動自動化回歸測試（零外部相依，以 Node VM + 互動式 DOM/Canvas 測試殼執行真實 dist/app.bundle.js）
// 涵蓋：戰略路況車流與塞車改道、派遣與局本部／名冊／ROE／改裝、歷史性案件雙動線／警力增援／醫療站併車順位／防誤觸退出、Ctrl+K 指令面板、介面密度、通知中心、手機版分頁切換與確定性驗證
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const BUNDLE_PATH = path.resolve(__dirname, '..', 'dist', 'app.bundle.js');
if (!fs.existsSync(BUNDLE_PATH)) {
  console.error('找不到 dist/app.bundle.js，請先執行 npm run bundle');
  process.exit(1);
}
const BUNDLE_CODE = fs.readFileSync(BUNDLE_PATH, 'utf8');

let passCount = 0;
let failCount = 0;

function check(name, cond, detail) {
  if (cond) {
    passCount++;
    console.log('PASS ' + name + (detail ? '  ' + JSON.stringify(detail) : ''));
  } else {
    failCount++;
    console.error('FAIL ' + name + (detail ? '  ' + JSON.stringify(detail) : ''));
  }
}

/** 建立可互動、具事件與樹狀結構的輕量 DOM/Canvas 測試殼 */
function createAppSandbox(opts = {}) {
  const seed = opts.seed ?? 5;
  const width = opts.width ?? 1440;
  const height = opts.height ?? 900;
  const storage = new Map();
  const elsById = new Map();
  const canvasStats = { draws: 0 };

  function makeClassList(el) {
    const set = new Set();
    return {
      add(...cls) {
        for (const c of cls) if (c) set.add(c);
        el._className = [...set].join(' ');
      },
      remove(...cls) {
        for (const c of cls) set.delete(c);
        el._className = [...set].join(' ');
      },
      toggle(c, force) {
        if (force === undefined) {
          if (set.has(c)) set.delete(c);
          else set.add(c);
        } else if (force) {
          set.add(c);
        } else {
          set.delete(c);
        }
        el._className = [...set].join(' ');
        return set.has(c);
      },
      contains(c) {
        return set.has(c);
      },
      _syncFromString(str) {
        set.clear();
        for (const part of String(str || '').split(/\s+/)) {
          if (part) set.add(part);
        }
      },
    };
  }

  function makeCanvasCtx() {
    const grad = { addColorStop() {} };
    return new Proxy(
      {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        globalAlpha: 1,
        shadowColor: '',
        shadowBlur: 0,
        lineCap: 'butt',
        lineJoin: 'miter',
        measureText(t) {
          return { width: String(t || '').length * 7 };
        },
        createLinearGradient() {
          return grad;
        },
        createRadialGradient() {
          return grad;
        },
        getImageData(_x, _y, w, h) {
          return { data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h };
        },
      },
      {
        get(target, prop) {
          if (prop in target) return target[prop];
          return () => {
            canvasStats.draws++;
          };
        },
      },
    );
  }

  class MockElement {
    constructor(tag = 'div', id = '') {
      this.tagName = String(tag).toUpperCase();
      this.nodeType = 1;
      this.id = id;
      this.style = {};
      this.dataset = {};
      this._attrs = new Map();
      this._listeners = new Map();
      this._children = [];
      this._innerHTML = '';
      this._textContent = '';
      this._className = '';
      this.classList = makeClassList(this);
      this.parentNode = null;
      this.parentElement = null;
      this.hidden = false;
      this.disabled = false;
      this.value = '';
      this.checked = false;
      this.width = width;
      this.height = height;
      this.clientWidth = width;
      this.clientHeight = height;
      this.scrollHeight = 200;
      this.scrollTop = 0;
      this.onclick = null;
      this.oninput = null;
      this.onchange = null;
      if (this.tagName === 'TEMPLATE') {
        this.content = new MockElement('#fragment');
      }
      if (id) {
        this._attrs.set('id', id);
        elsById.set(id, this);
      }
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode._children.indexOf(this);
      return idx >= 0 ? this.parentNode._children[idx + 1] || null : null;
    }
    insertBefore(child, ref) {
      if (!ref) return this.appendChild(child);
      const idx = this._children.indexOf(ref);
      if (idx < 0) return this.appendChild(child);
      child.parentNode = this;
      child.parentElement = this;
      this._children.splice(idx, 0, child);
      return child;
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
    get className() {
      return this._className;
    }
    set className(v) {
      this._className = String(v || '');
      this.classList._syncFromString(this._className);
    }
    get children() {
      return this._children;
    }
    get childNodes() {
      return this._children;
    }
    get firstChild() {
      return this._children[0] || null;
    }
    get firstElementChild() {
      return this._children[0] || null;
    }
    get innerHTML() {
      return this._innerHTML;
    }
    set innerHTML(html) {
      this._innerHTML = String(html == null ? '' : html);
      // 同步解析主要 id（例如 cmdInput / cmdList）以便事件測試直接取得
      const idMatches = this._innerHTML.matchAll(/id="([^"]+)"/g);
      for (const m of idMatches) {
        const subId = m[1];
        if (!elsById.has(subId)) {
          const sub = new MockElement('div', subId);
          sub.parentNode = this;
          sub.parentElement = this;
        }
      }
    }
    get textContent() {
      return this._textContent;
    }
    set textContent(v) {
      this._textContent = String(v == null ? '' : v);
    }
    appendChild(child) {
      if (!child) return child;
      child.parentNode = this;
      child.parentElement = this;
      this._children.push(child);
      return child;
    }
    removeChild(child) {
      const idx = this._children.indexOf(child);
      if (idx >= 0) {
        this._children.splice(idx, 1);
        child.parentNode = null;
        child.parentElement = null;
      }
      return child;
    }
    replaceChildren(...nodes) {
      this._children = [];
      for (const n of nodes) this.appendChild(n);
    }
    setAttribute(k, v) {
      const sv = String(v);
      this._attrs.set(k, sv);
      if (k === 'id') {
        this.id = sv;
        elsById.set(sv, this);
      } else if (k === 'class') {
        this.className = sv;
      } else if (k.startsWith('data-')) {
        const dk = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[dk] = sv;
      }
    }
    getAttribute(k) {
      if (k.startsWith('data-')) {
        const dk = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        if (dk in this.dataset) return this.dataset[dk];
      }
      return this._attrs.has(k) ? this._attrs.get(k) : null;
    }
    removeAttribute(k) {
      this._attrs.delete(k);
      if (k.startsWith('data-')) {
        const dk = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        delete this.dataset[dk];
      }
    }
    hasAttribute(k) {
      return this.getAttribute(k) !== null;
    }
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      const list = this._listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    dispatchEvent(ev) {
      const event = Object.assign(
        {
          target: this,
          currentTarget: this,
          preventDefault() {},
          stopPropagation() {
            this._stopped = true;
          },
          stopImmediatePropagation() {
            this._immStopped = true;
            this._stopped = true;
          },
        },
        ev,
      );
      if (event.type === 'click' && typeof this.onclick === 'function') this.onclick(event);
      if (event.type === 'input' && typeof this.oninput === 'function') this.oninput(event);
      const list = this._listeners.get(event.type) || [];
      for (const fn of list.slice()) {
        if (event._immStopped) break;
        fn.call(this, event);
      }
      if (!event._stopped && this.parentElement) {
        this.parentElement.dispatchEvent(event);
      }
      return true;
    }
    click() {
      this.dispatchEvent({ type: 'click', target: this });
    }
    matches(sel) {
      for (const part of String(sel).split(',')) {
        const s = part.trim();
        if (!s) continue;
        if (s.startsWith('#') && this.id === s.slice(1)) return true;
        if (s.startsWith('.') && this.classList.contains(s.slice(1))) return true;
        const m = s.match(/^([a-z0-9]*)?\[data-([a-z0-9-]+)(?:="([^"]*)")?\]$/i);
        if (m) {
          const [, tag, attr, val] = m;
          if (tag && this.tagName !== tag.toUpperCase()) continue;
          const got = this.getAttribute('data-' + attr);
          if (got !== null && (val === undefined || got === val)) return true;
        }
      }
      return false;
    }
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.matches(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const ch of node._children) {
          if (ch.matches && ch.matches(sel)) out.push(ch);
          if (ch._children && ch._children.length) walk(ch);
        }
      };
      walk(this);
      return out;
    }
    getContext() {
      return makeCanvasCtx();
    }
    getBoundingClientRect() {
      return {
        left: 0,
        top: 0,
        width: this.clientWidth,
        height: this.clientHeight,
        right: this.clientWidth,
        bottom: this.clientHeight,
      };
    }
    focus() {}
    blur() {}
    select() {}
    scrollIntoView() {}
    cloneNode() {
      return new MockElement(this.tagName);
    }
  }

  // 建立核心介面骨架（與 index.html 對應）
  const docEl = new MockElement('html');
  const body = new MockElement('body');
  const app = new MockElement('div', 'app');
  app.setAttribute('data-mobtab', 'map');
  body.appendChild(app);

  for (const id of [
    'cv',
    'sc',
    'tcv',
    'hDay',
    'hClock',
    'hMoney',
    'hRep',
    'hScore',
    'hIdle',
    'hHold',
    'hTraffic',
    'chipTraffic',
    'btnSday',
    'btnCmd',
    'btnPause',
    'btnSfx',
    'btnMobMenu',
    'btnHQ',
    'btnRoster',
    'btnRoe',
    'btnHelp',
    'btnFs',
    'calls',
    'mapwrap',
    'scenewrap',
    'detail',
    'roster',
    'zMin',
    'zMax',
    'zIn',
    'zOut',
    'zFit',
    'zTraf',
    'zHeat',
    'zSwap',
    'zLeg',
    'sIn',
    'sOut',
    'sFit',
    'tac',
    'tacTop',
    'tacWarn',
    'tacSide',
    'tacBot',
    'tacRep',
    'roe',
    'garage',
    'helpModal',
    'sfxPop',
    'cmdPalette',
    'toastStack',
    'mobCallCnt',
    'mobHqCnt',
  ]) {
    const el = new MockElement(id === 'cv' || id === 'sc' || id === 'tcv' ? 'canvas' : 'div', id);
    app.appendChild(el);
  }

  const mobNav = new MockElement('nav', 'mobNav');
  for (const tab of ['map', 'calls', 'detail', 'hq']) {
    const b = new MockElement('button');
    b.setAttribute('data-mobtab', tab);
    if (tab === 'map') b.classList.add('on');
    mobNav.appendChild(b);
  }
  app.appendChild(mobNav);

  const winListeners = new Map();
  const docListeners = new Map();

  const ctx = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    TypeError,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Symbol,
    Proxy,
    Reflect,
    URLSearchParams,
    Int32Array,
    Uint8Array,
    Uint8ClampedArray,
    Float32Array,
    Float64Array,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    Element: MockElement,
    HTMLElement: MockElement,
    setTimeout: () => 1,
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    performance: { now: () => 1000 },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    location: { search: `?seed=${seed}&pause=1`, href: `http://localhost:3000/?seed=${seed}&pause=1` },
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 1,
    getComputedStyle: () => ({ position: 'static', display: 'block', paddingLeft: '0', paddingRight: '0' }),
    addEventListener(type, fn, capture) {
      const key = `${type}:${capture ? 'cap' : 'bub'}`;
      if (!winListeners.has(key)) winListeners.set(key, []);
      winListeners.get(key).push(fn);
    },
    removeEventListener() {},
    document: {
      getElementById: (id) => {
        if (!elsById.has(id)) {
          const el = new MockElement('div', id);
          app.appendChild(el);
        }
        return elsById.get(id);
      },
      querySelector: (sel) => {
        if (sel === 'main') return app;
        if (sel.startsWith('#')) return elsById.get(sel.slice(1)) || null;
        return app.querySelector(sel);
      },
      querySelectorAll: (sel) => app.querySelectorAll(sel),
      createElement: (tag) => new MockElement(tag),
      addEventListener(type, fn) {
        if (!docListeners.has(type)) docListeners.set(type, []);
        docListeners.get(type).push(fn);
      },
      removeEventListener() {},
      documentElement: docEl,
      body,
      activeElement: null,
      fullscreenElement: null,
    },
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;

  function fireKey(key, extra = {}) {
    const ev = {
      type: 'keydown',
      key,
      ctrlKey: Boolean(extra.ctrlKey),
      metaKey: Boolean(extra.metaKey),
      shiftKey: Boolean(extra.shiftKey),
      target: extra.target || body,
      preventDefault() {
        this._defaultPrevented = true;
      },
      stopPropagation() {
        this._stopped = true;
      },
      stopImmediatePropagation() {
        this._immStopped = true;
        this._stopped = true;
      },
    };
    for (const fn of winListeners.get('keydown:cap') || []) {
      if (ev._immStopped) break;
      fn(ev);
    }
    if (!ev._stopped) {
      for (const fn of winListeners.get('keydown:bub') || []) {
        if (ev._immStopped) break;
        fn(ev);
      }
      for (const fn of docListeners.get('keydown') || []) {
        if (ev._immStopped) break;
        fn(ev);
      }
    }
    return ev;
  }

  vm.createContext(ctx);
  vm.runInContext(BUNDLE_CODE, ctx, { filename: 'dist/app.bundle.js' });

  return {
    ctx,
    elsById,
    storage,
    canvasStats,
    fireKey,
    MockElement,
    run: (code) => vm.runInContext(code, ctx),
  };
}

// ============================================================
// 測試 1：核心載入、畫面渲染與 HUD 遙測
// ============================================================
const sb = createAppSandbox({ seed: 5 });
sb.run('ui(); draw();');
// 閃燈序列（記法：左側由外往內、右側由內往外）、爆閃加白光、整裝中不上路、6 大關係溫度計
const lightChk = sb.run(`(() => {
  const sym = (f) => f.L.slice().reverse().map((x) => (x ? '閃' : '暗')).join('') + '/' + f.R.map((x) => (x ? '閃' : '暗')).join('');
  const seqOf = (lv, strobe, mode) => {
    const out = [];
    for (let t = 0; t < 2.6; t += 0.01) {
      const s = sym(tacLightPat(false, lv, strobe, t, mode));
      if (out[out.length - 1] !== s) out.push(s);
    }
    return out.filter((x) => x !== '暗暗暗/暗暗暗').filter((x, i, a) => x !== a[i - 1]);
  };
  const l1 = seqOf(1, false), l2 = seqOf(2, false), l3 = seqOf(3, false);
  const seqOk =
    l1.slice(0, 2).join() === '閃閃閃/暗暗暗,暗暗暗/閃閃閃' &&
    l2.slice(0, 4).join() === '暗暗閃/閃暗暗,暗閃暗/暗閃暗,閃暗暗/暗暗閃,暗暗閃/閃暗暗' &&
    l2.includes('閃閃閃/閃閃閃') &&
    l3.slice(0, 2).join() === '閃閃暗/暗閃閃,暗暗閃/閃暗暗' &&
    seqOf(2, true).join() === l2.join();
  // 閃燈模式：棋盤交替、單向追逐、對角交替、方向導引（停車作業自動）
  const modeOk =
    seqOf(1, false, 'checker').slice(0, 2).join() === '閃暗閃/暗閃暗,暗閃暗/閃暗閃' &&
    seqOf(1, false, 'chase').slice(0, 6).join() === '閃暗暗/暗暗暗,暗閃暗/暗暗暗,暗暗閃/暗暗暗,暗暗暗/閃暗暗,暗暗暗/暗閃暗,暗暗暗/暗暗閃' &&
    seqOf(1, false, 'diag').slice(0, 2).join() === '閃暗暗/閃暗暗,暗暗閃/暗暗閃' &&
    seqOf(1, false, 'guide').slice(0, 3).join() === '暗暗暗/暗暗閃,暗暗暗/暗閃閃,暗暗暗/閃閃閃' &&
    vehFlashMode({ st: 'work', cfg: { body: { light: 'strobe' } } }) === 'guide' &&
    vehFlashMode({ st: 'go', cfg: { body: { light: 'strobe', flash: 'diag' } } }) === 'diag' &&
    vehFlashMode({ st: 'work', cfg: { body: { light: 'std', flash: 'auto' } } }) === '' &&
    VEH_CLASSES['11'].bodyKeys.includes('flash');
  const strobeOk = modeOk && tacLightPat(false, 2, true, 0).col.includes('#ffffff') && !tacLightPat(false, 2, false, 0).col.includes('#ffffff');
  const u = S.units.find((x) => SPOT[x.si] && SPOT[x.si].x);
  const sv = { st: u.st, turn: u.turn, x: u.x, y: u.y };
  u.st = 'go'; u.turn = 4; u.x = SPOT[u.si].x[0]; u.y = SPOT[u.si].x[1];
  const garA = mapInGarage(u);
  u.turn = 0;
  const garB = mapInGarage(u);
  Object.assign(u, sv);
  const rg = relGaugeHTML();
  const gaugeOk = (rg.match(/data-hq=/g) || []).length === 6 && /民意/.test(rg) && /義消/.test(rg);
  // 港務消防隊：開局即成立、獨立招考（不計人事）、只派港區；舊存檔索引遷移
  const pu = S.units.filter((x) => SPOT[x.si] && isPortSt(SPOT[x.si].n));
  const pInc = { id: -9, k: 'fire', x: PORT_ABS['港務一'][0] + 1, y: PORT_ABS['港務一'][1], z: 'port' };
  const cInc = { id: -8, k: 'fire', x: SPOT[13].p[0], y: SPOT[13].p[1], z: 'city' };
  const mig = saveMigrate({ v: 1, s: { nst: 20, tp: Array(51).fill(1), hr: { st: Array(20).fill({ auth: 9, staff: 9 }), pipe: [{ si: 15, to: 3 }] } }, units: [{ si: 13 }, { si: 14 }] });
  const portOk =
    S.nst === NST0 && pu.length === 8 && pu.every((x) => x.lim === 'port' && !hrCounted(x)) &&
    limOK(pu[0], ['11'], null, pInc) && !limOK(pu[0], ['11'], { lim: 'port' }, cInc) &&
    !send(cInc, pu[0], null) && hrWant(SNAME.indexOf('港務一')) === 0 &&
    mig.v === 2 && mig.s.nst === 22 && mig.s.tp.length === 53 && mig.s.tp[14] === 0 && mig.s.hr.st.length === 22 &&
    mig.s.hr.pipe[0].si === 17 && mig.s.hr.pipe[0].to === 3 && mig.units[0].si === 13 && mig.units[1].si === 16;
  // 名冊移撥：待命車輛改隸其他分隊、呼號重編；特殊編制與出勤中車輛不可移撥
  const mvU = S.units.find((x) => SPOT[x.si].n === '前津' && x.code === '11' && x.st === 'idle');
  const mvTo = SNAME.indexOf('小澳');
  const mvBad = unitRehomeWhy(pu[0], mvTo) !== '' && unitRehomeWhy(S.units.find((x) => x.code === '機'), mvTo) !== '';
  const mvRes = unitRehome(mvU, mvTo);
  const moveOk = mvBad && mvRes === '' && mvU.si === mvTo && /^小澳/.test(mvU.cs) && S.ix.bySt[mvTo].includes(mvU);
  return { seqOk, modeOk, strobeOk: strobeOk && portOk && moveOk, portOk, moveOk, garOk: garA && !garB, gaugeOk };
})()`);
check(
  '1. 啟動載入、戰略地圖繪製與 HUD 同步無錯誤（含閃燈序列、出車庫、關係溫度計）',
  sb.canvasStats.draws > 50 &&
    sb.elsById.get('hTraffic').textContent.length > 0 &&
    lightChk.seqOk &&
    lightChk.strobeOk &&
    lightChk.garOk &&
    lightChk.gaugeOk,
  {
    draws: sb.canvasStats.draws,
    trafficHud: sb.elsById.get('hTraffic').textContent,
    ...lightChk,
  },
);

// ============================================================
// 測試 2：戰略背景路況模擬（潮汐波浪、路網回堵與消散尾流、警力疏導、BPR 降速、避塞改道與路況疊層）
// ============================================================
const trfCheck = sb.run(`(() => {
  const dayLenOk = DAY_LEN === 360;
  const pNight = trafficPhase(DAY_LEN * 0.7); // dayT=0.70 夜間順暢
  const pMorn = trafficPhase(DAY_LEN * 0.125); // dayT=0.125 早尖峰（進城潮汐）
  const pMid = trafficPhase(DAY_LEN * 0.3); // dayT=0.30 日間（商務貨運）
  const pEven = trafficPhase(DAY_LEN * 0.49); // dayT=0.49 晚尖峰（出城潮汐）
  const tideOk =
    pMorn.tide === 'inbound' &&
    pEven.tide === 'outbound' &&
    pMid.tide === 'freight' &&
    pNight.tide === 'balanced';

  // 推演 4 秒，確認背景遲滯網格與動態瓶頸正常更新
  for (let i = 0; i < 80; i++) step(0.05);
  const snap1 = trafficSnapshot();
  const hudSum = trafficHudSummary();

  // 找一格市區主幹道，驗證「沿路網 BFS 事故回堵」、「警方到場疏導」與「結案後車潮消散尾流」
  const ox = OX, oy = OY;
  let roadX = -1, roadY = -1;
  for (let x = ox + 10; x < ox + CITY - 10 && roadX < 0; x++) {
    for (let y = oy + 10; y < oy + CITY - 10; y++) {
      if (RD[K(x, y)] === 3) { roadX = x; roadY = y; break; }
    }
  }
  const densBefore = trafficDensityXY(roadX, roadY);
  const fakeInc = { id: 99901, k: 'pileup', x: roadX, y: roadY, ax: roadX, ay: roadY, pol: 0, pm: { lvl: 2 } };
  S.inc.push(fakeInc);
  trafficRebuildGrid(true);
  const densCrash = trafficDensityXY(roadX, roadY);
  fakeInc.pol = 2; // 警力到場交管
  trafficRebuildGrid(true);
  const densPol = trafficDensityXY(roadX, roadY);
  // 移除案件並執行非即時平滑更新，驗證會留下漸進消散尾流（clearing）
  fakeInc.pol = 0;
  trafficRebuildGrid(true);
  S.inc.pop();
  trafficRebuildGrid(false);
  const clearingTailOk = trafficSnapshot().jams.some(j => j.kind === 'clearing');
  trafficRebuildGrid(true);

  // 驗證消防車、大型車、船艇與 V2X 降速係數
  fakeInc.pol = 0;
  S.inc.push(fakeInc);
  trafficRebuildGrid();
  const tk = K(roadX, roadY);
  const uSmall = { id: 1, cs: '測試11', code: '11', x: roadX, y: roadY, st: 'go', inc: null, path: [], vstats: null };
  const uBig = { id: 2, cs: '測試31', code: '31', x: roadX, y: roadY, st: 'go', inc: null, path: [], vstats: null };
  const uV2x = { id: 3, cs: '測試12', code: '11', x: roadX, y: roadY, st: 'go', inc: null, path: [], vstats: { safetyTier: 'adas_pro' } };
  const uBoat = { id: 4, cs: '測試艇', code: '艇', x: roadX, y: roadY, st: 'go', inc: null, path: [], vstats: null };
  const mulSmall = trafficUnitSlow(uSmall, tk);
  const mulBig = trafficUnitSlow(uBig, tk);
  const mulV2x = trafficUnitSlow(uV2x, tk);
  const mulBoat = trafficUnitSlow(uBoat, tk);

  // 驗證嚴重塞車觸發避塞改道（找一條長度 >= 14 的真實路徑，在中段放重度事故塞車）
  let rerouted = false;
  let validDetour = false;
  let detourDiff = false;
  const srcUnit = S.units.find(u => u.code === '11');
  if (srcUnit) {
    let targetCell = null;
    for (let x = ox + 15; x < ox + CITY - 15 && !targetCell; x += 3) {
      for (let y = oy + 15; y < oy + CITY - 15; y += 3) {
        if (RD[K(x, y)] === 3 && Math.hypot(x - srcUnit.x, y - srcUnit.y) > 22) {
          const f = field(x, y, 0);
          const p = chase(f, srcUnit);
          if (p && p.length >= 16) { targetCell = { x, y, p }; break; }
        }
      }
    }
    if (targetCell) {
      const mid = targetCell.p[Math.floor(targetCell.p.length * 0.45)];
      const mid2 = targetCell.p[Math.floor(targetCell.p.length * 0.55)];
      S.inc.push({ id: 99902, k: 'pileup', x: mid[0], y: mid[1], ax: mid[0], ay: mid[1], pol: 0, pm: { lvl: 3 } });
      S.inc.push({ id: 99903, k: 'tanker', x: mid2[0], y: mid2[1], ax: mid2[0], ay: mid2[1], pol: 0, pm: { lvl: 3 } });
      trafficRebuildGrid();
      const origLen = targetCell.p.length;
      const origSig = targetCell.p.map(q => q[0] + ',' + q[1]).join(';');
      const testU = {
        id: 888, cs: '改道11', code: '11', x: srcUnit.x, y: srcUnit.y, st: 'go',
        inc: null, path: targetCell.p.map(q => q.slice()), vstats: null,
      };
      rerouted = trafficTryReroute(testU);
      const newSig = testU.path.map(q => q[0] + ',' + q[1]).join(';');
      detourDiff = newSig !== origSig;
      // 確認改道路徑每一步相鄰且皆可通行
      validDetour = testU.path.length >= 8 && testU.path.every((pt, idx) => {
        if (!RD[K(pt[0], pt[1])]) return false;
        if (idx === 0) return true;
        const prev = testU.path[idx - 1];
        return Math.abs(pt[0] - prev[0]) + Math.abs(pt[1] - prev[1]) === 1;
      });
      S.inc = S.inc.filter(x => x.id !== 99902 && x.id !== 99903);
    }
  }
  // 驗證高架道路（layer=1）不可錯誤改道至平面道路
  const overpassU = {
    id: 889, cs: '高架11', code: '11', x: roadX, y: roadY, st: 'go',
    inc: null, path: Array.from({ length: 12 }, (_, i) => [roadX + i, roadY, 1]), vstats: null,
  };
  const overpassGuardOk = trafficTryReroute(overpassU) === false;

  S.inc = S.inc.filter(x => x.id !== 99901);
  trafficRebuildGrid();

  // 驗證中觀幹道路口號誌、未鳴笛停等紅燈、鳴笛闖紅燈減速確認／車陣卡線、V2X EVP 優先綠波與停電全暗路口連動
  let jx = -1, jy = -1;
  for (const x of RC) {
    for (const y of RR) {
      if (RD[K(x, y)] === 3) { jx = x; jy = y; break; }
    }
    if (jx >= 0) break;
  }
  const jk = K(jx, jy);
  const prevT = S.t;
  let redTime = -1, greenTime = -1;
  for (let dtTry = 0; dtTry < 24; dtTry += 0.5) {
    const st = trafficSignalState(jk, 'ew', dtTry);
    if (st === 'red' && redTime < 0) redTime = dtTry;
    if (st === 'green' && greenTime < 0) greenTime = dtTry;
  }
  S.t = redTime;
  // 1) 未鳴笛返隊車從上一格（dist=1.0）接近紅燈時不提前放行，抵達停止線應正常停等（sigMul === 0, sigWait === 2），轉綠燈後放行
  const uBack = { id: 901, cs: '測試返隊', code: '11', x: jx - 1, y: jy, st: 'back', inc: null, path: [[jx, jy]], vstats: null };
  const backApproachMul = trafficStepSignal(uBack, jk, 0.2);
  uBack.x = jx - 0.5;
  const backRedMul = trafficStepSignal(uBack, jk, 0.2);
  const backRedWait = uBack.sigWait;
  S.t = greenTime;
  const backGreenMul = trafficStepSignal(uBack, jk, 0.2);

  // 2) 鳴笛一般車遇紅燈：空路減速確認（sigWait=1）；高壅塞車陣卡線再降速（sigWait=2）
  S.t = redTime;
  const uEmerg = { id: 902, cs: '測試出勤', code: '11', x: jx - 0.5, y: jy, st: 'go', inc: null, path: [[jx, jy]], vstats: null };
  const emergRedMulLow = trafficStepSignal(uEmerg, jk, 0.2);
  const emergWaitLow = uEmerg.sigWait;
  const emergCrashRed = trafficCrashFactor(uEmerg);
  const queueInc = { id: 99904, k: 'pileup', x: jx, y: jy, ax: jx, ay: jy, pol: 0, pm: { lvl: 3 } };
  S.inc.push(queueInc);
  trafficRebuildGrid(true);
  const emergRedMulQueue = trafficStepSignal(uEmerg, jk, 0.2);
  const emergWaitQueue = uEmerg.sigWait;
  S.inc = S.inc.filter(x => x.id !== 99904);
  trafficRebuildGrid(true);

  // 3) V2X（adas_pro）鳴笛車於紅燈前觸發 EVP 優先綠波，直接放行且降低路口風險
  const uEvp = { id: 903, cs: '測試V2X', code: '11', x: jx - 0.5, y: jy, st: 'go', inc: null, path: [[jx, jy]], vstats: { safetyTier: 'adas_pro' } };
  const evpRedMul = trafficStepSignal(uEvp, jk, 0.2);
  const evpEngaged = uEvp.evp === 1 && trafficSnapshot().evpCount >= 1;
  const evpCrashMul = trafficCrashFactor(uEvp);

  // 4) 停電特殊日（outage）：該區號誌轉為全暗（outage），EVP 失效、車速受限且觸發安民停電號誌無線電回報
  const prevSdayCur = S.sday ? S.sday.cur : null;
  S.sday = S.sday || {};
  S.sday.cur = { k: 'outage', lv: 1, area: [0, 0, N, N] };
  const outageState = trafficSignalState(jk, 'ew', S.t);
  const outInc = { id: 99905, k: 'mfire', x: jx, y: jy, ax: jx, ay: jy, pol: 0, log: [], t0: S.t, pm: { lvl: 1 } };
  S.inc.push(outInc);
  const uOut = { id: 904, cs: '停電11', code: '11', x: jx - 0.5, y: jy, st: 'go', inc: outInc.id, path: [[jx, jy]], vstats: { safetyTier: 'adas_pro' } };
  const outageMul = trafficStepSignal(uOut, jk, 0.2);
  const outageEvpDisabled = uOut.evp === 0;
  const outageRadioOk = outInc.log.some(l => l.s.includes('安民，停電11呼叫') && l.s.includes('停電號誌不亮'));
  S.inc = S.inc.filter(x => x.id !== 99905);
  S.sday.cur = prevSdayCur;
  S.t = prevT;
  trafficStep(10); // 清除剛才測試殘留的 EVP 過期鎖定

  const signalOk =
    snap1.signalCount > 10 &&
    redTime >= 0 &&
    greenTime >= 0 &&
    backApproachMul === 1 &&
    backRedMul === 0 &&
    backRedWait === 2 &&
    backGreenMul === 1 &&
    emergRedMulLow > 0.3 &&
    emergRedMulLow < 0.65 &&
    emergWaitLow >= 1 &&
    emergRedMulQueue < emergRedMulLow &&
    emergWaitQueue === 2 &&
    evpRedMul >= 0.85 &&
    evpEngaged &&
    evpCrashMul < emergCrashRed &&
    outageState === 'outage' &&
    outageMul < 0.7 &&
    outageEvpDisabled &&
    outageRadioOk;

  // 5) 颱風與其他特殊日對市區背景車流之動態影響（強颱／演習車流大幅稀少，輕颱中度減量）
  S.t = DAY_LEN * 0.49; // 晚尖峰基準
  S.sday.cur = null;
  trafficRebuildGrid(true);
  const avgNormalRush = trafficSnapshot().avgDensity;
  S.sday.cur = { k: 'typhoon', lv: 1 };
  trafficRebuildGrid(true);
  const avgSevTyphoon = trafficSnapshot().avgDensity;
  const hudSevTyphoon = trafficHudSummary();
  S.sday.cur = { k: 'typhoon', lv: 0 };
  trafficRebuildGrid(true);
  const avgMildTyphoon = trafficSnapshot().avgDensity;
  S.sday.cur = { k: 'resilience', lv: 1 };
  trafficRebuildGrid(true);
  const avgDrill = trafficSnapshot().avgDensity;
  S.sday.cur = prevSdayCur;
  S.t = prevT;
  trafficRebuildGrid(true);
  const sdayTrafficOk =
    avgSevTyphoon < avgMildTyphoon &&
    avgMildTyphoon < avgNormalRush &&
    avgSevTyphoon < avgNormalRush * 0.45 &&
    avgDrill < avgNormalRush * 0.45 &&
    /強颱/.test(hudSevTyphoon.label);

  // 開關路況疊層並繪製地圖（含放大 c>=14 繪製路口號誌）驗證無錯誤
  $('zTraf').click();
  const overlayOn = mapTrafficOn;
  draw();
  $('chipTraffic').click();
  const overlayOff = mapTrafficOn;

  return {
    dayLenOk,
    phaseOrder: pNight.base < pMorn.base && pMorn.base < pEven.base,
    tideOk,
    telemetryOk: snap1.avgDensity > 0.05 && snap1.congestedRatio >= 0 && hudSum.tooltip.includes('負荷'),
    spillbackOk: densCrash > densBefore + 0.25 && densPol < densCrash && clearingTailOk,
    slowOk: mulSmall < 0.78 && mulBig < mulSmall && mulV2x > mulSmall && mulBoat === 1 && uSmall.jam >= 1,
    rerouteOk: rerouted && detourDiff && validDetour && overpassGuardOk,
    signalOk,
    sdayTrafficOk,
    toggleOk: overlayOn === true && overlayOff === false,
  };
})()`);
check(
  '2. 戰略路況與中觀號誌系統（360秒日週期、潮汐回堵、BPR降速、改道、未鳴笛等紅燈、V2X優先綠波、停電與颱風特殊日車流）',
  trfCheck.dayLenOk &&
    trfCheck.phaseOrder &&
    trfCheck.tideOk &&
    trfCheck.telemetryOk &&
    trfCheck.spillbackOk &&
    trfCheck.slowOk &&
    trfCheck.rerouteOk &&
    trfCheck.signalOk &&
    trfCheck.sdayTrafficOk &&
    trfCheck.toggleOk,
  trfCheck,
);

// ============================================================
// 測試 3：戰略派遣、局本部、名冊、ROE 與改裝車庫互動
// ============================================================
const stratCheck = sb.run(`(() => {
  S.spawn = 999;
  spawn({ k: 'mfire' });
  const inc = S.inc[S.inc.length - 1];
  selInc(inc.id);
  const selOk = sel === inc.id;
  auto(inc);
  reindex();
  const dispatched = onScene(inc).length > 0;
  // 驗證出勤遇塞車無線電回報格式（「安民，OO呼叫，OO於XX路上遇塞車」）與戰略安民呼號
  const u0 = onScene(inc)[0];
  let jamRoadX = -1, jamRoadY = -1;
  for (let x = OX + 10; x < OX + CITY - 10 && jamRoadX < 0; x++) {
    for (let y = OY + 10; y < OY + CITY - 10; y++) {
      if (RD[K(x, y)] === 3) { jamRoadX = x; jamRoadY = y; break; }
    }
  }
  // 驗證一般車多緩行（非完全停滯）不會觸發遇塞車無線電回報
  const prevTJam = S.t;
  S.t = DAY_LEN * 0.28;
  trafficRebuildGrid(true);
  u0.x = jamRoadX;
  u0.y = jamRoadY;
  u0.st = 'go';
  u0.jam = 0;
  u0._jamRepAt = undefined;
  const slowLogBefore = inc.log.length;
  const slowMul = trafficUnitSlow(u0, K(jamRoadX, jamRoadY));
  const slowNoRadioOk = slowMul < 0.92 && inc.log.length === slowLogBefore;
  S.t = prevTJam;

  const jamFakeInc = { id: 99988, k: 'pileup', x: jamRoadX, y: jamRoadY, ax: jamRoadX, ay: jamRoadY, pol: 0, pm: { lvl: 3 } };
  S.inc.push(jamFakeInc);
  trafficRebuildGrid(true);
  u0.x = jamRoadX;
  u0.y = jamRoadY;
  u0.st = 'go';
  u0.jam = 0;
  u0._jamRepAt = undefined;
  const logLenBefore = inc.log.length;
  trafficUnitSlow(u0, K(jamRoadX, jamRoadY));
  // 連續同格呼叫應受冷卻保護不重複洗版
  trafficUnitSlow(u0, K(jamRoadX, jamRoadY));
  S.inc = S.inc.filter(x => x.id !== 99988);
  trafficRebuildGrid(true);
  const jamLogs = inc.log.slice(logLenBefore).map(l => l.s);
  const expectedRoad = roadNameAt(jamRoadX, jamRoadY, false);
  const jamRadioOk =
    slowNoRadioOk &&
    jamLogs.length === 1 &&
    jamLogs[0].includes('安民，' + u0.cs + '呼叫，' + u0.cs + '於' + expectedRoad + '上遇塞車') &&
    jamLogs[0].includes('完全停滯');

  // 驗證戰略無線電通聯紀錄皆以「安民」呼號呈現
  callPol(inc);
  dTab = 'log';
  const detInc = detailHTML();
  selU = u0.id;
  const detUnit = detailHTML();
  selU = null;
  const jamBadgeOk = detInc.includes('塞車') && detUnit.includes('塞車');
  const anminRadioOk = detInc.includes('安民') && inc.log.some(l => l.w === '台' && l.r && l.s.includes('安民通報'));

  // 驗證返隊與存檔讀取（含兩段確認）皆清除殘留塞車狀態
  home(u0);
  const homeClearOk = u0.jam === 0;
  u0.jam = 2;
  saveAction('save');
  saveAction('load');
  saveAction('confirm');
  const loadedU = S.units.find(x => x.id === u0.id);
  const saveClearOk = Boolean(loadedU && !loadedU.jam);

  // 驗證嚴格 TypeScript 會計帳務模組（acctLog / acctSum 忽略 0 與 NaN）
  const beforeSum = acctSum(S.acct && S.acct.tot);
  acctLog('bonus', 50);
  acctLog('veh', -20);
  acctLog('veh', 0);
  acctLog('veh', NaN);
  const afterSum = acctSum(S.acct && S.acct.tot);
  const acctOk =
    afterSum.inc === beforeSum.inc + 50 &&
    afterSum.out === beforeSum.out + 20 &&
    afterSum.net === beforeSum.net + 30 &&
    acctSum(null).net === 0;

  // 測試局本部、名冊、ROE、改裝中心開關
  hqFocus();
  const hqOk = sel === HQ_ID && detailHTML().length > 100;
  $('btnRoster').click();
  const rosterOpened = rosterOn === true;
  $('btnRoster').click();
  const rosterClosed = rosterOn === false;
  roeOpen();
  const roeOpened = roeOn === true;
  roeClose();
  garageOpen();
  const garOpened = garageOn === true;
  garageClose();

  // 驗證無線電與通聯文本標點一致性（全形句尾標點、統一安民呼號逗號、半形／重複標點正規化）
  const pInc = { id: 99989, k: 'mfire', t0: S.t, log: [], train: 1 };
  radio(pInc, '鼓嶺11', '到達現場，火勢猛烈');
  radio(pInc, '鼓嶺11', '請求增派水箱車一組');
  radio(pInc, '鼓嶺11', '水線佈設完成,水壓正常');
  radio(pInc, '110', '現場已淨空');
  radio(pInc, '受理', '已通報台電12:30斷電');
  const normUnitOk =
    radioNormText('現場無異狀') === '現場無異狀。' &&
    radioNormText('你們派人了嗎') === '你們派人了嗎？' &&
    radioNormText('安民 鼓嶺11,回報現場,水壓正常,,') === '安民，鼓嶺11，回報現場，水壓正常。' &&
    radioNormText('時間12:30，SpO2 95%') === '時間12:30，SpO2 95%。';
  const callAnsPunctOk =
    pInc.log.some((l) => l.s === '（鼓嶺11）安民，鼓嶺11呼叫。') &&
    pInc.log.some((l) => l.s === '安民回答。') &&
    pInc.log.some((l) => l.s === '（鼓嶺11）安民，鼓嶺11，請求增派水箱車一組。');
  const allLogsClean = [...inc.log, ...pInc.log].every((l) => {
    const t = String(l.s || '').trim();
    return (
      /(?:[。！？…]|[。！？…][」』”’])$/.test(t) &&
      !/[\\u4e00-\\u9fff][,!?;]|[,!?;][\\u4e00-\\u9fff]/.test(t) &&
      !/(?:^|）)安民\\s+/.test(t) &&
      !/\\S\\s+回報安民/.test(t)
    );
  });
  const radioPunctOk = normUnitOk && callAnsPunctOk && allLogsClean;

  return {
    selOk,
    dispatched,
    jamRadioOk,
    anminRadioOk,
    jamBadgeOk,
    homeClearOk,
    saveClearOk,
    acctOk,
    hqOk,
    rosterOpened,
    rosterClosed,
    roeOpened,
    garOpened,
    radioPunctOk,
  };
})()`);
check(
  '3. 戰略派遣、遇塞車安民無線電回報、塞車清除與存讀、TS 帳務、局本部／名冊／ROE／改裝',
  Object.values(stratCheck).every(Boolean),
  stratCheck,
);

// ============================================================
// 測試 4：歷史性案件核心互動（雙封路、雙後送動線、警力增援、醫療站併車與順位、家屬／降落場、防誤觸退出）
// ============================================================
const histCheck = sb.run(`(() => {
  const errLaunch = tacHistLaunchScenario('gasblast');
  const inc = S.inc.find(x => x.id === sel);
  if (!inc) return { ok: false, errLaunch };
  inc.rev = 1;
  sendLv(inc, 2);
  reindex();
  auto(inc);
  reindex();
  tacOpen(inc);
  const H = inc.hist;
  if (!H) return { ok: false, noHist: true, k: inc.k, tacS: Boolean(inc.tacS) };
  tacHistMapEnsure(inc);
  const mapReady = Boolean(H && H.map && H.map.spaces.length >= 6 && H.map.hospExits.length >= 2);
  tacHistAutoPlanMap(inc, true);
  // 驗證雙醫療站＋四動線自動規劃與評量
  tacHistRouteAutoOne(inc, 'fireIn', true);
  tacHistRouteAutoOne(inc, 'in', true);
  tacHistRouteAutoOne(inc, 'out', true);
  tacHistRouteAutoOne(inc, 'out2', true);
  const m0 = tacHistRouteEval(inc);
  const routesOk = m0.validFireIn && m0.validIn && m0.validOut;

  // 切換救護車進場模式（集結區／直達）
  tacHistSetAmbMode(inc, 'direct', true);
  const ambDirect = H.routes.ambMode === 'direct';
  tacHistSetAmbMode(inc, 'stage', true);

  // 申請交通隊／保大／義交增援並推演到場 + 自動派交管哨
  const capBefore = tacHistTrafficCaps(inc);
  const reqT = tacHistReqPolSup(inc, 'traffic', true);
  const reqY = tacHistReqPolSup(inc, 'yijiao', true);
  // 同時送入 3 名傷患至二次檢傷口（H.med.intake）
  const B0 = tacHistBoards(inc)[0];
  tacHistMedPush(inc, B0, { sev: 'yellow', hp: 0.72, cont: 0 });
  tacHistMedPush(inc, B0, { sev: 'green', hp: 0.9, cont: 0 });
  tacHistMedPush(inc, B0, { sev: 'red', hp: 0.45, cont: 0 });
  for (let i = 0; i < 200; i++) tacHistStep(inc, 0.2);
  const capAfter = tacHistTrafficCaps(inc);
  const polReinfOk = reqT && reqY && (capAfter.trafficCap > capBefore.trafficCap || capAfter.yijiaoCap > capBefore.yijiaoCap);
  tacHistAutoPostTraffic(inc, true);

  // 驗證二次檢傷完成進入 H.med.queue、批次登錄、同車併載配對與順位調整
  const qList = H.med.queue;
  const triagedOk = qList.length >= 3;
  tacHistMedRegAll(inc, true);
  const py = qList.find(x => x.sev === 'yellow') || qList[0];
  const pg = qList.find(x => x.id !== py.id && x.sev !== 'red') || qList[1];
  const pr = qList.find(x => x.id !== py.id && x.id !== pg.id) || qList[2];
  tacHistMedTogglePair(inc, py.id, true);
  tacHistMedTogglePair(inc, pg.id, true);
  const pairedOk = Boolean(py && pg && py.pairId > 0 && py.pairId === pg.pairId);
  const sortedBefore = qList.slice().sort((a, b) => (b.pri || 0) - (a.pri || 0) || (a.order || a.id) - (b.order || b.id));
  const lastP = sortedBefore[sortedBefore.length - 1];
  const ordBefore = lastP.order;
  const movedRet = tacHistMedMoveOrder(inc, lastP.id, -1, true);
  const orderMovedOk = movedRet && lastP.order < ordBefore;

  // 家屬等候區與降落場空運補給操作
  tacHistFamilyProcess(inc, true);
  tacHistLzCall(inc, 'supply', true);

  // 測試總覽畫布繪製無錯
  const g = document.getElementById('tcv').getContext('2d');
  tacHistDrawOverview(g, 900, 640, inc, S.t);

  // 防誤觸退出驗證：站點視圖按 Esc 只退回總覽不離開案件
  H.view = 'stn';
  H.stnView = 'treat';
  const backFromStn = (() => {
    if (H.view !== 'ov') { tacHistOpenOverview(inc); return H.view === 'ov' && TAC.open; }
    return false;
  })();
  tacClose();
  return {
    ok: !errLaunch && mapReady && routesOk && ambDirect && polReinfOk && triagedOk && pairedOk && orderMovedOk && backFromStn,
    mapReady, routesOk, ambDirect, polReinfOk, triagedOk, pairedOk, orderMovedOk, backFromStn,
  };
})()`);
check(
  '4. 歷史性案件核心互動（雙動線規劃、警力增援、醫療站併車配對／順位、總覽繪製與防誤觸返回）',
  histCheck.ok,
  histCheck,
);

// ============================================================
// 測試 5：第三階段現代化 UI（Ctrl+K 指令面板、介面密度、速查表、通知中心、手機版分頁）
// ============================================================
const uiCheck = (() => {
  // Ctrl+K 開啟指令面板、搜尋、執行與關閉
  sb.fireKey('k', { ctrlKey: true });
  const openedByShortcut = sb.run('cmdPaletteOn') === true;
  const inp = sb.elsById.get('cmdInput');
  inp.value = '路況';
  sb.elsById.get('cmdPalette').dispatchEvent({ type: 'input', target: inp });
  const filteredHasTraffic = sb.elsById.get('cmdList').innerHTML.includes('路況');
  // 按 Enter 執行切換路況
  sb.fireKey('Enter');
  const closedAfterEnter = sb.run('cmdPaletteOn') === false;
  const trafficToggledByCmd = sb.run('mapTrafficOn') === true;
  // 恢復關閉路況
  sb.run('toggleMapTrafficOn()');

  // 介面密度切換與持久化
  const d0 = sb.run('uiDensityGet()');
  const d1 = sb.run('uiDensityToggle()');
  const appHasCompact = sb.elsById.get('app').getAttribute('data-density') === 'compact';
  const storedDensity = sb.storage.get('kcfb.ui.density') === 'compact';
  sb.run('uiDensityToggle()');
  const appCleared = sb.elsById.get('app').getAttribute('data-density') === null;

  // 快捷鍵速查表（含 TAC_GRP 與密度鈕）
  sb.run('helpOpen()');
  const helpHtml = sb.elsById.get('helpModal').innerHTML;
  const helpOk =
    sb.run('helpOn') === true &&
    helpHtml.includes('Ctrl+K') &&
    helpHtml.includes('hlpc') &&
    helpHtml.includes('data-uidensity');
  sb.run('helpClose()');

  // 通知堆疊上限（最多 3 則）與點擊關閉
  const stack = sb.elsById.get('toastStack');
  stack.replaceChildren();
  sb.run(
    `uiToast('通知1','細節1','info',0); uiToast('通知2','細節2','ok',0); uiToast('通知3','細節3','warn',0); uiToast('通知4','細節4','err',0);`,
  );
  const toastCapOk = stack.children.length === 3 && stack.children[2].className.includes('err');
  stack.children[0].click();
  const toastDismissOk = stack.children.length === 2;

  // 行動版（<= 820px）底部 4 分頁切換驗證
  sb.ctx.innerWidth = 390;
  sb.run(`setMobTab('calls')`);
  const mobCalls = sb.elsById.get('app').dataset.mobtab === 'calls';
  sb.run(`setMobTab('hq')`);
  const mobHq = sb.elsById.get('app').dataset.mobtab === 'detail' && sb.run('sel === HQ_ID');
  sb.run(`setMobTab('map')`);
  const mobMap = sb.elsById.get('app').dataset.mobtab === 'map';
  sb.ctx.innerWidth = 1440;

  return {
    openedByShortcut,
    filteredHasTraffic,
    closedAfterEnter,
    trafficToggledByCmd,
    densityOk: d0 === 'comfortable' && d1 === 'compact' && appHasCompact && storedDensity && appCleared,
    helpOk,
    toastCapOk,
    toastDismissOk,
    mobOk: mobCalls && mobHq && mobMap,
  };
})();
check(
  '5. 第三階段 UI 與行動版互動（Ctrl+K 搜尋執行、密度持久化、速查表、通知堆疊與手機分頁）',
  Object.values(uiCheck).every(Boolean),
  uiCheck,
);

// ============================================================
// 測試 6：含戰略交通系統之雙次獨立確定性驗證（同種子逐位元一致）
// ============================================================
function runDetHash(seed) {
  const s = createAppSandbox({ seed });
  const raw = s.run(`(() => {
    for (let i = 0; i < 600; i++) step(0.05);
    const ts = trafficSnapshot();
    return JSON.stringify({
      t: +S.t.toFixed(4), day: S.day, money: S.money, rep: +S.rep.toFixed(4),
      rng: RNG_ST, trfAvg: +ts.avgDensity.toFixed(5), trfCong: +ts.congestedRatio.toFixed(5),
      jams: ts.jams.map(j => [j.x, j.y, j.kind, +j.severity.toFixed(3), +j.buildup.toFixed(3)]),
      inc: S.inc.map(x => [x.id, x.k, x.x, x.y, +x.work.toFixed(3)]),
      u: S.units.map(u => [u.id, u.st, +u.x.toFixed(2), +u.y.toFixed(2), u.jam || 0]),
    });
  })()`);
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}
const hA = runDetHash(7);
const hB = runDetHash(7);
check('6. 含動態車流之雙次獨立模擬完全確定性一致', hA === hB, { hashA: hA, hashB: hB });

// ============================================================
// 測試 7：同格不卡死、紅燈靜止免車禍、路名無重複、車頭指向、車道對齊與三段縮放 LOD
// ============================================================
const lodAndFixCheck = (() => {
  const s = createAppSandbox({ seed: 19 });
  return s.run(`(() => {
    // 1. 路名掃描：全市道路不得出現「大道路」重複字樣
    let badRoadNames = 0;
    for (let x = OX; x < OX + CITY; x += 2) {
      for (let y = OY; y < OY + CITY; y += 2) {
        if (!RD[K(x, y)]) continue;
        const rn = roadNameAt(x, y, false);
        if (rn.includes('大道路') || rn.includes('路路')) badRoadNames++;
      }
    }

    // 2. 同格出發（path.length === 0）不再卡死於 go / dgo / fill
    spawn();
    const inc = S.inc[0];
    const uGo = S.units.find(u => u.st === 'idle' && u.code === '11');
    uGo.x = inc.ax; uGo.y = inc.ay; uGo.st = 'go'; uGo.inc = inc.id; uGo.path = []; uGo.turn = 0; uGo.parked = 1;
    stepUnit(uGo, 0.05);
    const goUnstuck = uGo.st === 'work';

    const uFill = S.units.find(u => u.st === 'idle' && u.code === '61');
    uFill.st = 'fill'; uFill.path = []; uFill.turn = 0;
    stepUnit(uFill, 0.05);
    const fillUnstuck = uFill.st === 'filling';

    const uDgo = S.units.find(u => u.st === 'idle' && u.code === '91');
    S.duties.push({ id: 99901, n: '測試戒護', code: '91', dur: 30, rep: 1, sc: 10, x: uDgo.x, y: uDgo.y, ax: uDgo.x, ay: uDgo.y, left: 60, unit: uDgo.id, run: 0, addr: '中華路' });
    uDgo.st = 'dgo'; uDgo.duty = 99901; uDgo.path = []; uDgo.turn = 0;
    stepUnit(uDgo, 0.05);
    const dgoUnstuck = uDgo.st === 'duty';

    // 3. 紅燈靜止（sigWait === 2）未鳴笛車 crashFactor 為 0
    const sigNodes = trafficSignalNodes();
    const jCell = sigNodes.length ? [(sigNodes[0] / N) | 0, sigNodes[0] % N] : null;
    let redStopSafe = false;
    if (jCell) {
      const uBack = S.units.find(u => u.st === 'idle' && u.code === '11');
      uBack.st = 'back';
      uBack.sigWait = 2;
      uBack.path = [[jCell[0], jCell[1]]];
      redStopSafe = trafficCrashFactor(uBack) === 0;
      uBack.st = 'idle'; uBack.path = []; uBack.sigWait = 0;
    }

    // 4. 行進車頭指向（四方向皆準確更新 u.hd）
    const uMove = S.units.find(u => u.st === 'idle' && u.code === '11');
    const dirs = [
      [1, 0, 0],
      [-1, 0, Math.PI],
      [0, 1, Math.PI / 2],
      [0, -1, -Math.PI / 2],
    ];
    let headingOk = true;
    for (const [dx, dy, exp] of dirs) {
      uMove.x = 50; uMove.y = 50; uMove.st = 'go'; uMove.turn = 0; uMove.hd = 0;
      uMove.path = [[50 + dx, 50 + dy], [50 + dx * 2, 50 + dy * 2]];
      stepUnit(uMove, 0.05);
      const diff = Math.abs(Math.atan2(Math.sin(uMove.hd - exp), Math.cos(uMove.hd - exp)));
      if (diff > 0.02) headingOk = false;
    }

    // 5. 車道對齊與最放大真實比例（對齊標線）+ 三段縮放 LOD 繪製
    let mainRoadCell = null, indCell = null;
    for (let x = OX + 2; x < OX + CITY - 2; x++) {
      for (let y = OY + 2; y < OY + CITY - 2; y++) {
        const k = K(x, y);
        if (!mainRoadCell && RG[k] === RGK.CITY && RD[k] === 3) mainRoadCell = [x, y];
        if (!indCell && RG[k] === RGK.IND && RD[k]) indCell = [x, y];
      }
    }
    let laneAlignOk = false;
    if (mainRoadCell) {
      const offEmerg = mapLaneOffsetM(mainRoadCell[0], mainRoadCell[1], { st: 'go', path: [] });
      const offNorm = mapLaneOffsetM(mainRoadCell[0], mainRoadCell[1], { st: 'back', path: [] });
      const offInd = indCell ? mapLaneOffsetM(indCell[0], indCell[1], { st: 'go', path: [] }) : 0;
      // CITY_MAIN: inner = 1.7m, outer = 5.1m; 11車寬 2.5m 在 c=72 (ppm=3.6) 應為 9.0px < 3.4m車道(12.24px)
      const [vl72, vw72] = tacVehDim('11', 72 / MAP_SIG_CELL_M, 0, uMove, true);
      const laneW72 = 3.4 * (72 / MAP_SIG_CELL_M);
      laneAlignOk =
        Math.abs(offEmerg - 1.7) < 0.05 &&
        Math.abs(offNorm - 5.1) < 0.05 &&
        offInd === 0 &&
        vw72 < laneW72 &&
        vl72 > vw72 * 2;
    }
    const lodTiersOk = mapVehLod(12) === 0 && mapVehLod(32) === 1 && mapVehLod(72) === 2;
    // 6. CAD 配色三分類：救護(紅條/白底)、救助(紅條/黃底)、其他(黃條/紅底)
    const pEms = mapCadPalette('91'),
      pResc = mapCadPalette('71'),
      pOther = mapCadPalette('11');
    const cadColorsOk =
      pEms.bar === '#d92d20' && pEms.bg === '#f4f6f8' &&
      pResc.bar === '#d92d20' && pResc.bg === '#f5c438' &&
      pOther.bar === '#f5c438' && pOther.bg === '#d92d20';

    // 7. 轉角平滑不彈跳：90 度轉角單步視覺位移受控
    let smoothCornerOk = false;
    if (mainRoadCell) {
      uMove.x = mainRoadCell[0];
      uMove.y = mainRoadCell[1];
      uMove.st = 'back';
      uMove.hd = 0;
      uMove.path = [[mainRoadCell[0] + 1, mainRoadCell[1]], [mainRoadCell[0] + 1, mainRoadCell[1] + 1]];
      const v0 = mapUnitVisual(uMove, 72);
      S.t += 0.05;
      uMove.hd = Math.PI / 2;
      uMove.path = [[mainRoadCell[0], mainRoadCell[1] + 1]];
      const v1 = mapUnitVisual(uMove, 72);
      smoothCornerOk = Math.hypot(v1.cx - v0.cx, v1.cy - v0.cy) < 12;
    }

    // 8. 紅綠燈僅於最放大圖層繪製；「塞」「燈」僅於無紅綠燈圖層繪製
    let sigDrawCallsMid = 0, sigDrawCallsMax = 0;
    const probeCtx = {
      save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, stroke() {},
      fill() { sigDrawCallsMid++; }, fillRect() { sigDrawCallsMid++; }, fillText() { sigDrawCallsMid++; },
      translate() {}, rotate() {}, createRadialGradient() { return { addColorStop() {} }; },
      measureText() { return { width: 10 }; },
    };
    mapSignalsDraw(probeCtx, 40, 0, N - 1, 0, N - 1);
    mapFlashDraw(probeCtx, 40, 0, N - 1, 0, N - 1);
    const sigMidHidden = sigDrawCallsMid === 0;
    probeCtx.fill = () => { sigDrawCallsMax++; };
    probeCtx.fillRect = () => { sigDrawCallsMax++; };
    probeCtx.fillText = () => { sigDrawCallsMax++; };
    mapSignalsDraw(probeCtx, 72, 0, N - 1, 0, N - 1);
    const sigMaxVisible = sigDrawCallsMax > 0;

    // 檢驗「燈」「塞」於 c<SC_MAP 顯示、c>=SC_MAP 隱藏
    uMove.st = 'back';
    uMove.jam = 2;
    uMove.sigWait = 2;
    const origFillText = ctx.fillText.bind(ctx);
    const drawnMidTexts = [], drawnMidLightTexts = [], drawnMaxTexts = [];
    let drawOk = true;
    try {
      ctx.fillText = function(t) { drawnMidTexts.push(String(t)); return origFillText.apply(this, arguments); };
      setZoom(32 / base);
      draw();
      uMove.jam = 0;
      ctx.fillText = function(t) { drawnMidLightTexts.push(String(t)); return origFillText.apply(this, arguments); };
      draw();
      uMove.jam = 2;
      ctx.fillText = function(t) { drawnMaxTexts.push(String(t)); return origFillText.apply(this, arguments); };
      setZoom(72 / base);
      draw();
      ctx.fillText = origFillText;
      setZoom(12 / base);
      draw();
    } catch (e) {
      ctx.fillText = origFillText;
      drawOk = false;
    }
    const badgeLayerOk =
      drawnMidTexts.includes('塞') &&
      drawnMidLightTexts.includes('燈') &&
      !drawnMaxTexts.includes('塞') &&
      !drawnMaxTexts.includes('燈');

    return {
      ok:
        badRoadNames === 0 &&
        goUnstuck &&
        fillUnstuck &&
        dgoUnstuck &&
        redStopSafe &&
        headingOk &&
        laneAlignOk &&
        lodTiersOk &&
        cadColorsOk &&
        smoothCornerOk &&
        sigMidHidden &&
        sigMaxVisible &&
        badgeLayerOk &&
        drawOk,
      badRoadNames,
      goUnstuck,
      fillUnstuck,
      dgoUnstuck,
      redStopSafe,
      headingOk,
      laneAlignOk,
      lodTiersOk,
      cadColorsOk,
      smoothCornerOk,
      sigMidHidden,
      sigMaxVisible,
      badgeLayerOk,
      drawOk,
    };
  })()`);
})();
check('7. 同格不卡死、紅燈靜止免車禍、路名無重複、車頭指向、車道對齊與三段縮放 LOD', lodAndFixCheck.ok, lodAndFixCheck);

// ============================================================
// 測試 8：輿情與新聞跑馬燈（無俚頭日常＋戰南北字庫、零政治擦邊、平時約 8 成日常、車輛目擊貼文、特殊日、短址、爆裂物）
// ============================================================
const opinionCheck = (() => {
  const sOp = createAppSandbox({ seed: 23 });
  return sOp.run(`(() => {
    const cats = ['debate', 'econ', 'livelihood', 'traffic', 'life', 'culture', 'tech'];
    const newsCats = new Set(OP_CIVIC_NEWS.map((x) => x.cat));
    const cmtCats = new Set(OP_CIVIC_COMMENTS.map((x) => x.cat));
    const allCivicText =
      OP_CIVIC_NEWS.map((x) => x.text).join('\\n') + '\\n' + OP_CIVIC_COMMENTS.map((x) => x.text).join('\\n');
    const noPoliticsOk = !/議會|立院|政論|選舉|朝野|議員|官員|政見/.test(allCivicText);
    const noBlameOk = !/主計|房東|薪資面議|共體時艱/.test(allCivicText);
    const noNamedGameOk = !/Steam|PS5|Switch|iPhone|GTA|原神|英雄聯盟|RTX|薩爾達|寶可夢/i.test(allCivicText);
    const kaomojiCnt = OP_CIVIC_COMMENTS.filter((x) => /= =|QQ|XD|orz|><|T_T|QAQ|ˊ_>ˋ|´|Σ|ヽ/.test(x.text)).length;
    const debateTopicsOk =
      allCivicText.includes('3D') &&
      allCivicText.includes('芋頭') &&
      allCivicText.includes('香菜') &&
      allCivicText.includes('三色豆') &&
      allCivicText.includes('40k') &&
      allCivicText.includes('9 萬 1') &&
      allCivicText.includes('45 塊') &&
      allCivicText.includes('大作') &&
      allCivicText.includes('隱藏版') &&
      allCivicText.includes('臭豆腐') &&
      allCivicText.includes('美乃滋') &&
      allCivicText.includes('邪教') &&
      allCivicText.includes('崩潰日記') &&
      allCivicText.includes('吐司') &&
      /濕度|自然捲|瀏海/.test(allCivicText) &&
      /協尋|失物招領|藍白拖/.test(allCivicText) &&
      kaomojiCnt >= 115;
    const corpusOk =
      OP_CIVIC_NEWS.length >= 165 &&
      OP_CIVIC_COMMENTS.length >= 190 &&
      cats.every((c) => newsCats.has(c) && cmtCats.has(c)) &&
      noPoliticsOk &&
      noBlameOk &&
      noNamedGameOk &&
      debateTopicsOk;

    // 1) 平靜與日常小案狀態：多時段抽樣確認無關日常占比約 8 成以上、同槽不重複帳號且零 rng 消耗
    S.inc = [];
    S.rep = 82;
    OPINION.hist.length = 0;
    if (S.sday) { S.sday.cur = null; S.sday.sched = null; }
    let calmNewsTot = 0, calmNewsCivic = 0, calmCmtTot = 0, calmCmtCivic = 0;
    let uniqueUsersOk = true;
    const rngBefore = rng();
    const detA = opinionHeadlines().map((x) => x.text).join('|') + '||' + opinionComments().map((x) => x.text).join('|');
    const detB = opinionHeadlines().map((x) => x.text).join('|') + '||' + opinionComments().map((x) => x.text).join('|');
    const deterministicOk = detA === detB && typeof rngBefore === 'number';
    for (let s = 0; s < 12; s++) {
      S.t = s * 35;
      const hl = opinionHeadlines();
      const cm = opinionComments();
      for (const h of hl) { calmNewsTot++; if (h.civic) calmNewsCivic++; }
      const uSet = new Set(cm.map((c) => c.user));
      if (uSet.size !== cm.length) uniqueUsersOk = false;
      for (const c of cm) { calmCmtTot++; if (c.civic) calmCmtCivic++; }
    }
    const calmRatioOk =
      calmNewsCivic / calmNewsTot >= 0.78 &&
      calmCmtCivic / calmCmtTot >= 0.78 &&
      opinionStatusLevel() === 'ok';

    // 2) 短址淨化：不殘留未閉合左括號，且口語留言不出現生硬電桿代碼
    const a1 = opShortAddr('電桿 H9859 FB53（靠海側轉彎處）', false);
    const a2 = opShortAddr('電桿 H9859 FB53（靠海側轉彎處）', true);
    const a3 = opShortAddr('港都國際機場 滑行道／停機坪（北側）', true);
    const addrOk =
      !a1.includes('（') &&
      !a2.includes('（') &&
      !a3.includes('（') &&
      a2 === '附近路段' &&
      a1.length > 0 &&
      a3.length > 0;

    // 3) 爆裂物查處（hazmat）與案類專屬直擊（異味破門 odor、情侶家暴 dv、火災看到煙）
    S.inc = [{ id: 88001, k: 'hazmat', nm: '爆裂物查處', addr: '四季路380號', al: 0, pm: {}, left: 150, max: 200, log: [] }];
    const eodHl = opinionHeadlines();
    const eodCm = opinionComments();
    const eodOk =
      opinionStatusLevel() === 'crit' &&
      eodHl.some((h) => h.tag === '防爆警戒' && h.text.includes('防爆小組')) &&
      eodCm.some((c) => c.incId === 88001 && !c.text.includes('救護車'));
    const odorCmt = opIncidentComment(
      { inc: { id: 88010, k: 'odor', nm: '異味破門', addr: '中正路50號', al: 0, pm: {} }, Kd: KIND.odor || { n: '異味破門', cls: '救助', lv: 0 }, kind: 'rescue', urg: 0, major: false },
      1, 0, new Set(),
    );
    const dvCmt = opIncidentComment(
      { inc: { id: 88011, k: 'dv', nm: '家暴／親密關係衝突', addr: '中山路12號', al: 0, pm: {} }, Kd: KIND.dv || { n: '家暴／親密關係衝突', cls: '救護', lv: 0 }, kind: 'ems', urg: 0, major: false },
      1, 0, new Set(),
    );
    let fireSmokeOk = true;
    for (let sl = 0; sl < 6; sl++) {
      const fc0 = opIncidentComment(
        { inc: { id: 88012 + sl, k: 'mfire', nm: '雜物火警', addr: '民權路30號', al: 0, pm: {} }, Kd: KIND.mfire || { n: '雜物火警', cls: '火警', lv: 0, w: 1 }, kind: 'fire', urg: 0, major: false },
        sl, 0, new Set(),
      );
      const fc2 = opIncidentComment(
        { inc: { id: 88022 + sl, k: 'house', nm: '住宅火警', addr: '民生路88號', al: 2, pm: {} }, Kd: KIND.house || { n: '住宅火警', cls: '火警', lv: 1, w: 1 }, kind: 'fire', urg: 2, major: true },
        sl, 0, new Set(),
      );
      if (!/煙/.test(fc0.text) || !/煙/.test(fc2.text)) fireSmokeOk = false;
    }
    const linkedWitnessOk =
      /阿伯|怪味|異味/.test(odorCmt.text) &&
      /吵架|摔東西|砸東西|報警/.test(dvCmt.text) &&
      fireSmokeOk;

    // 4) 媒體關係連動：關係佳偶爾出現消防局正面報導與口碑，關係差時降為 0
    S.inc = [];
    S.rep = 85;
    // 輿情是民意的可見版本：民意 75 時正面口碑才會出現
    pubEnsure().v = 75;
    S.hz = S.hz || { rel: {} };
    S.hz.rel = S.hz.rel || {};
    S.hz.rel.med = 90;
    let goodMedNews = 0, goodMedCmt = 0;
    for (let s = 0; s < 20; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.mediaGood)) goodMedNews++;
      if (opinionComments().some((c) => c.mediaGood)) goodMedCmt++;
    }
    S.hz.rel.med = 35;
    let badMedGoodNews = 0, badMedGoodCmt = 0;
    for (let s = 0; s < 20; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.mediaGood)) badMedGoodNews++;
      if (opinionComments().some((c) => c.mediaGood)) badMedGoodCmt++;
    }
    S.hz.rel.med = 60;
    const mediaRelOk = goodMedNews > 0 && goodMedCmt > 0 && badMedGoodNews === 0 && badMedGoodCmt === 0;

    // 4.5) 義消規模提升：基線不出現，擴編義消後偶爾出現義消分享日常與知名義消人物專訪
    let baseVolNews = 0, baseVolCmt = 0;
    for (let s = 0; s < 20; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.volPost)) baseVolNews++;
      if (opinionComments().some((c) => c.volPost)) baseVolCmt++;
    }
    const savedUrbanSpecs = S.civ && S.civ.sectors && S.civ.sectors.urban ? { ...S.civ.sectors.urban.specs } : null;
    if (S.civ && S.civ.sectors && S.civ.sectors.urban) {
      S.civ.sectors.urban.specs = { ems: 3, resc: 2, log: 2 };
    }
    let highVolNews = 0, highVolCmt = 0;
    for (let s = 0; s < 24; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.volPost)) highVolNews++;
      if (opinionComments().some((c) => c.volPost)) highVolCmt++;
    }
    if (savedUrbanSpecs && S.civ && S.civ.sectors && S.civ.sectors.urban) {
      S.civ.sectors.urban.specs = savedUrbanSpecs;
    }
    const volOpinionOk = baseVolNews === 0 && baseVolCmt === 0 && highVolNews > 0 && highVolCmt > 0;

    // 5) 路上移動車輛即時目擊貼文＋過度誇張派車回饋＋急救先鋒持 AED 狂奔＋結案家屬感謝貼文
    const sampleRoute = (ROUTES || []).find((r) => r && r.cells && r.cells.length > 2 && !/^國|^台/.test(r.n || ''));
    const samplePt = sampleRoute ? sampleRoute.cells[Math.floor(sampleRoute.cells.length / 2)] : [30, 30];
    const savedUnits = S.units;
    S.inc = [{ id: 88002, k: 'house', nm: '住宅火警', addr: '中正一路12號', al: 1, pm: {}, left: 140, max: 180, log: [] }];
    S.units = [
      { id: 'test_lad_1', code: '21', st: 'go', x: samplePt[0], y: samplePt[1], inc: 88002, path: [[samplePt[0], samplePt[1], 0]] },
    ];
    const emgSight = opVehicleSightingComment(7, new Set(), false);
    const expectedRoad = opUnitRoad(S.units[0]);
    const emgSightOk =
      !!emgSight &&
      emgSight.sighting === 1 &&
      emgSight.incId === 88002 &&
      emgSight.text.includes('雲梯車') &&
      emgSight.text.includes(expectedRoad) &&
      /發生什麼事|怎麼了|狀況/.test(emgSight.text);
    S.inc = [];
    S.units = [
      { id: 'test_eng_2', code: '11', st: 'back', x: samplePt[0], y: samplePt[1], inc: null, path: [[samplePt[0], samplePt[1], 0]] },
    ];
    const calmSight = opVehicleSightingComment(8, new Set(), true);
    const calmSightOk =
      !!calmSight &&
      calmSight.sighting === 1 &&
      calmSight.incId === 0 &&
      calmSight.text.includes('消防車') &&
      /沒鳴笛|沒開警笛|停紅燈|沒閃燈/.test(calmSight.text);

    // 5.2) 過度誇張派遣（小案捕蜂派了 5 台車含雲梯車）
    S.inc = [{ id: 88050, k: 'bee', nm: '摘除蜂窩', addr: '成功一路5號', al: 0, pm: {}, left: 150, max: 180, log: [] }];
    S.units = [
      { id: 'od1', code: '11', st: 'work', x: samplePt[0], y: samplePt[1], inc: 88050, path: [] },
      { id: 'od2', code: '11', st: 'work', x: samplePt[0], y: samplePt[1], inc: 88050, path: [] },
      { id: 'od3', code: '21', st: 'work', x: samplePt[0], y: samplePt[1], inc: 88050, path: [] },
      { id: 'od4', code: '61', st: 'go', x: samplePt[0], y: samplePt[1], inc: 88050, path: [] },
      { id: 'od5', code: '71', st: 'go', x: samplePt[0], y: samplePt[1], inc: 88050, path: [] },
    ];
    const odHl = opinionHeadlines();
    const odCm = opinionComments();
    const overdispatchOk =
      odHl.some((h) => h.overdispatch === 1 && h.text.includes('5 輛')) &&
      odCm.some((c) => c.overdispatch === 1 && c.incId === 88050 && /停了|排滿|來了/.test(c.text));

    // 5.3) 通報急救先鋒（有人抱著 AED 狂奔）
    S.inc = [{ id: 88060, k: 'ohca', nm: 'OHCA 倒地', addr: '五福三路20號', al: 0, pm: { ohca: 1 }, pio: 1, pioAed: 1, left: 120, max: 150, log: [] }];
    S.units = [];
    const pioCm = opinionComments();
    const pioneerOk = pioCm.some((c) => c.pioneerPost === 1 && c.incId === 88060 && c.text.includes('AED') && /跑|奔|衝/.test(c.text));

    // 5.4) 處理妥善結案後觸發家屬感謝貼文
    S.inc = [];
    S.t = 500;
    OPINION.hist.length = 0;
    opinionEvent('close', { id: 88070, k: 'ohca', nm: 'OHCA 倒地', addr: '建國二路66號', pm: { ohca: 1 }, left: 80, max: 150 }, { rg: 3.6 });
    const thxCm = opinionComments();
    const familyThanksOk = thxCm.some((c) => c.familyThanks === 1 && /家屬|家人/.test(c.text) && /謝謝|感謝|感激/.test(c.text));
    OPINION.hist.length = 0;

    // 5.5) 民間捐車交車、跨縣市支援、罕見特種裝備現場作業、急診救護排隊、分隊連軸轉、新分隊開幕與四季換季
    S.inc = [];
    S.units = [];
    S.donDone = [{ day: S.day, donor: '港都慈愛宮', cs: '成功91', code: '91', st: '成功分隊' }];
    const donOk =
      opinionHeadlines().some((h) => h.donPost === 1 && h.text.includes('港都慈愛宮')) &&
      opinionComments().some((c) => c.donPost === 1 && c.text.includes('港都慈愛宮'));
    S.donDone = [];

    S.mr = [{ sent: 1, from: '府城', n: '建物倒塌', need: [{ c: 'usar', n: 2 }], us: [] }];
    const maOutOk =
      opinionHeadlines().some((h) => h.mutualPost === 1 && h.usarPost === 1 && h.text.includes('府城') && /特搜|搜救隊/.test(h.text)) &&
      opinionComments().some((c) => c.mutualPost === 1 && c.usarPost === 1 && c.text.includes('府城') && /特搜|搜救隊/.test(c.text));
    S.mr = [];
    S.units = [{ id: 'ma_1', code: '搜', st: 'work', ma: 'nfa', stn: '署特搜', gone: 0, x: samplePt[0], y: samplePt[1], inc: null, path: [] }];
    const maInOk =
      opinionHeadlines().some((h) => h.mutualPost === 1 && h.usarPost === 1 && /消防署特種搜救隊|特搜/.test(h.text)) &&
      opinionComments().some((c) => c.mutualPost === 1 && c.usarPost === 1 && /消防署特種搜救隊|特搜|搜救隊/.test(c.text));
    const mutualOk = maOutOk && maInOk;

    S.inc = [{ id: 88081, k: 'house', nm: '住宅火警', addr: '中華三路10號', al: 1, pm: {}, left: 120, max: 180, log: [] }];
    S.units = [{ id: 'rob_1', code: '履', st: 'work', x: samplePt[0], y: samplePt[1], inc: 88081, path: [] }];
    const rareWorkOk = opinionComments().some((c) => c.rareWorkPost === 1 && c.incId === 88081 && c.text.includes('消防機器人'));

    S.inc = [];
    S.units = [
      { id: 'hb1', code: '91', st: 'hosp', si: 0, x: 10, y: 10, inc: null, path: [] },
      { id: 'hb2', code: '91', st: 'hosp', si: 1, x: 10, y: 10, inc: null, path: [] },
      { id: 'hb3', code: '91', st: 'tx', si: 2, x: 10, y: 10, inc: null, path: [] },
      { id: 'hb4', code: '91', st: 'hosp', si: 3, x: 10, y: 10, inc: null, path: [] },
    ];
    const hospBusyOk =
      opinionHeadlines().some((h) => h.hospBusyPost === 1 && /急診/.test(h.text)) &&
      opinionComments().some((c) => c.hospBusyPost === 1 && /急診|救護車/.test(c.text));

    S.units = Array.from({ length: 9 }, (_, i) => ({
      id: 'bc' + i, code: '11', st: 'work', si: i < 5 ? 0 : 1, x: 10, y: 10, inc: null, path: [],
    }));
    const busyCrewOk = opinionComments().some((c) => c.busyCrewPost === 1 && /便當|捲門|警鈴/.test(c.text));

    S.units = [];
    const savedNst = S.nst;
    S.nst = Math.min(SPOT.length, 15);
    let newStnNews = 0, newStnCmt = 0;
    for (let s = 0; s < 16; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.newStnPost === 1)) newStnNews++;
      if (opinionComments().some((c) => c.newStnPost === 1)) newStnCmt++;
    }
    S.nst = savedNst;
    const newStnOk = newStnNews > 0 && newStnCmt > 0;

    const savedDay = S.day;
    S.day = 22; // 第 4 週 -> winter
    let winNews = 0, winCmt = 0;
    for (let s = 0; s < 12; s++) {
      S.t = s * 32;
      if (opinionHeadlines().some((h) => h.season === 'winter' && h.civic === 1)) winNews++;
      if (opinionComments().some((c) => c.season === 'winter' && c.civic === 1)) winCmt++;
    }
    const seasonOk = opSeasonKey() === 'winter' && winNews > 0 && winCmt > 0;
    S.day = savedDay;
    S.units = savedUnits;

    // 6) 特殊日 S.sday.cur（地震文、颱風假文、淹水咕嚕文、演習被手機嚇到文）
    S.inc = [];
    S.sday = S.sday || {};
    const sdTests = [
      ['quake', /地震|搖|吊燈|晃/],
      ['typhoon', /颱風假|全聯|衣架|招牌/],
      ['rain', /咕嚕|泳池|臉盆|地下道/],
      ['resilience', /警報|手機|演習|嚇/],
    ];
    let sdayOk = true;
    for (const [sk, re] of sdTests) {
      S.sday.cur = { k: sk, lv: 0 };
      const cm = opinionComments();
      const hl = opinionHeadlines();
      if (opinionStatusLevel() !== 'crit' || !hl.some((h) => h.lv === 'crit') || !cm.some((c) => c.sdayPost && re.test(c.text))) {
        sdayOk = false;
      }
    }
    S.sday.cur = null;

    // 6.5) 特殊日整備連動（開設應變中心、預置機具新聞；義消待命、細胞廣播嚇到貼文）＋颱風逼近討論熱度漸進升溫
    S.sday.cur = null;
    S.t = 400;
    S.sday.sched = {
      k: 'typhoon',
      lv: 1,
      ann: 200,
      at: 440,
      hide: false,
      prep: { eoc: 1, boat: 1, vol: 1, warn: 1 },
    };
    const prepHl = opinionHeadlines();
    const prepCm = opinionComments();
    const sdayPrepOk =
      prepHl.some((h) => h.sdayPrepPost === 1 && /應變中心/.test(h.text)) &&
      prepHl.some((h) => h.sdayPrepPost === 1 && /救生艇|抽水機|預置/.test(h.text)) &&
      prepCm.some((c) => c.sdayPrepPost === 1 && /細胞廣播|防災警報|嚇|彈起來/.test(c.text)) &&
      prepCm.some((c) => c.sdayPrepPost === 1 && c.volPost === 1 && /義消|待命/.test(c.text));

    // 颱風遠距 vs 迫近討論數對比
    let farTyphoonCmt = 0, nearTyphoonCmt = 0;
    for (let s = 0; s < 8; s++) {
      S.t = 600 + s * 16;
      S.sday.sched = { k: 'typhoon', lv: 1, ann: S.t, at: S.t + 220, hide: false, prep: {} };
      farTyphoonCmt += opinionComments().filter((c) => c.sdayPost === 1).length;
      S.sday.sched = { k: 'typhoon', lv: 1, ann: S.t - 220, at: S.t + 20, hide: false, prep: {} };
      nearTyphoonCmt += opinionComments().filter((c) => c.sdayPost === 1).length;
    }
    const sdayApproachOk = nearTyphoonCmt > farTyphoonCmt;
    S.sday.sched = null;

    // 6.6) 城鎮韌性演習專屬驗證：含教召／國軍動態新聞／防空警報未停車／街頭見國軍驚訝／裝備帥氣與辛苦了，且即使演習大傷也不出現捐款文
    S.sday.sched = null;
    S.sday.cur = { k: 'resilience', lv: 1, t0: 700 };
    S.inc = [
      { id: 88088, k: 'collapse', nm: '演習建物倒塌', addr: '中山路1號', al: 3, pm: { trap: 6, mci: 8 }, left: 160, max: 220, log: [] },
    ];
    let resNoDonateOk = true;
    let resMilNewsOk = false;
    let resAllTexts = '';
    for (let s = 0; s < 12; s++) {
      S.t = 700 + s * 16;
      const rhl = opinionHeadlines();
      const rcm = opinionComments();
      if (rhl.some((h) => /捐款/.test(h.text)) || rcm.some((c) => c.severePost || /捐款/.test(c.text))) {
        resNoDonateOk = false;
      }
      if (rhl.some((h) => h.resiliencePost === 1 && /國軍|教召/.test(h.text))) resMilNewsOk = true;
      resAllTexts += ' | ' + rcm.map((c) => c.text).join(' | ');
    }
    const resilienceOk =
      resNoDonateOk &&
      resMilNewsOk &&
      /教召/.test(resAllTexts) &&
      /沒停車|沒在停車/.test(resAllTexts) &&
      /電影現場|裝甲軍車|國軍機動/.test(resAllTexts) &&
      /帥|專業/.test(resAllTexts) &&
      /辛苦了/.test(resAllTexts);

    // 6.7) 地震剛發生瞬間（45 秒內）全版 4 卡洗版「地震！」，過後恢復震後災情與報平安討論
    S.inc = [];
    S.t = 910;
    S.sday.cur = { k: 'quake', lv: 1, t0: 900 };
    const qfCm = opinionComments();
    const qfHl = opinionHeadlines();
    const quakeFloodNowOk =
      qfCm.length === 4 &&
      qfCm.every((c) => c.quakeFlood === 1 && /^地震/.test(c.text)) &&
      qfHl.some((h) => h.tag === '地震快訊');
    S.t = 970; // 超過 45 秒後解除洗版
    const qAfterCm = opinionComments();
    const quakeFloodAfterOk = !qAfterCm.some((c) => c.quakeFlood === 1);
    const quakeFloodOk = quakeFloodNowOk && quakeFloodAfterOk;
    S.sday.cur = null;

    // 6.8) 台灣網路迷因與玩梗語料覆蓋確認
    const memeCmtTexts = OP_CIVIC_COMMENTS.map((c) => c.text).join(' | ');
    const memeOk =
      /已購買，小孩愛吃/.test(memeCmtTexts) &&
      /小孩子才做選擇/.test(memeCmtTexts) &&
      /真香/.test(memeCmtTexts) &&
      /第五層|大氣層/.test(memeCmtTexts) &&
      /我就爛/.test(memeCmtTexts) &&
      /大意了沒有閃/.test(memeCmtTexts) &&
      /我的超人/.test(memeCmtTexts) &&
      /歸剛欸/.test(memeCmtTexts);

    // 7) 嚴重災害門檻驗證：二級資源回收場火警不可誤觸發捐款文，達建物倒塌多人受困才湧現報平安與捐款文
    S.inc = [
      { id: 88089, k: 'majorind', nm: '資源回收場火警', addr: '大寮路99號', al: 2, pm: {}, left: 160, max: 220, log: [] },
    ];
    const yardHl = opinionHeadlines();
    const yardCm = opinionComments();
    const noEarlyDonationOk =
      !yardHl.some((h) => h.tag === '災情匯整' || /捐款/.test(h.text)) &&
      !yardCm.some((c) => c.severePost || /捐款/.test(c.text));

    S.inc = [
      { id: 88090, k: 'collapse', nm: '建物倒塌', addr: '中山二路88號', al: 2, pm: { trap: 4 }, left: 160, max: 220, log: [] },
    ];
    const sevHl = opinionHeadlines();
    const sevCm = opinionComments();
    const severeOk =
      noEarlyDonationOk &&
      sevHl.some((h) => h.tag === '災情匯整' && /捐款/.test(h.text)) &&
      sevCm.filter((c) => c.severePost).length >= 2 &&
      sevCm.some((c) => /報平安|確認平安|還好嗎|安全嗎/.test(c.text)) &&
      sevCm.some((c) => /捐款|物資|災情回報/.test(c.text));

    // 7.5) 滾動留言、跨天後續／每週回顧、派遣缺口、組合留言與嚴肅案件去顏文字
    const KAO = /(QQ|QAQ|T_T|><|= =|XD|orz|ˊ_>ˋ|Σ\\(|ヽ\\(|\\(´|\\(ง|\\(・|\\(ﾟ)\\s*$/;
    opinionReset();
    S.inc = [];
    if (S.sday) { S.sday.cur = null; S.sday.sched = null; }
    S.day = 3;
    S.t = DAY_LEN * 2 + 20;
    const feed0 = opinionFeedTick().map((c) => c.fid);
    let pushedNew = false, replied = false, feedUniqOk = true;
    for (let i = 0; i < 24; i++) {
      S.t += 8;
      const f = opinionFeedTick();
      if (f.length !== 4 || new Set(f.map((c) => c.user)).size !== 4) feedUniqOk = false;
      if (f[0].fid > Math.max(...feed0) && f[0].fid === Math.max(...f.map((c) => c.fid))) pushedNew = true;
      if (f.some((c) => c.replies.length > 0)) replied = true;
    }
    const feedOk = feed0.length === 4 && pushedNew && replied && feedUniqOk;

    opinionReset();
    S.day = 5;
    S.t = DAY_LEN * 4 + 100;
    opinionEvent('close', { id: 88101, k: 'mfire', nm: '住宅火警', addr: '自由路18號', al: 1, pm: {}, left: 30, max: 200 }, { rg: 1 });
    opinionEvent('timeout', { id: 88102, k: 'ems', nm: '路倒', addr: '博愛路99號', pm: {}, left: 0, max: 120 }, { pen: 4 });
    S.day = 6;
    let followFire = false, followTimeout = false;
    for (let i = 0; i < 6; i++) {
      S.t = DAY_LEN * 5 + 4 + i * 32;
      for (const h of opinionHeadlines()) {
        if (h.followUp && /昨天/.test(h.text) && /初步研判/.test(h.text)) followFire = true;
        if (h.followUp && /延誤/.test(h.text)) followTimeout = true;
      }
    }
    const followOk = (followFire || followTimeout);
    opinionReset();
    for (let d = 1; d <= 7; d++) {
      S.day = d;
      S.t = DAY_LEN * (d - 1) + 50;
      opinionEvent('close', { id: 88200 + d, k: 'mfire', nm: '住宅火警', addr: '中華路' + d + '號', al: 1, pm: {}, left: 30, max: 200 }, { rg: 1 });
    }
    S.day = 8;
    let weeklyNews = false;
    for (let i = 0; i < 6; i++) {
      S.t = DAY_LEN * 7 + 4 + i * 32;
      if (opinionHeadlines().some((h) => h.weekly && /上週/.test(h.text) && /火警 7 起/.test(h.text))) weeklyNews = true;
    }
    const crossDayOk = followOk && weeklyNews;

    opinionReset();
    S.day = 9;
    S.t = DAY_LEN * 8 + 30;
    S.inc = [{ id: 88301, k: 'mfire', nm: '住宅火警', addr: '七賢路5號', al: 1, pm: {}, left: 120, max: 200, log: [], ph: 1, phs: ['佈線', '攻擊'], fl: { g1: 1 }, need: [{ k: 'stage', item: '雲梯', l: '雲梯' }] }];
    const gapHl = opinionHeadlines();
    const gapCm = opinionComments();
    const gapNow = gapHl.some((h) => h.dispatchIssue && h.text.includes('雲梯')) && gapCm.some((c) => c.dispatchIssue && c.text.includes('雲梯'));
    S.t += 60;
    const gapExpired = !opinionHeadlines().some((h) => h.dispatchIssue);
    const dispatchGapOk = gapNow && gapExpired;

    let seriousKaoOk = true;
    const composed = new Set();
    for (let sl = 0; sl < 30; sl++) {
      for (const [k, nm, kind] of [['dv', '家暴／親密關係衝突', 'ems'], ['odor', '異味破門', 'rescue'], ['ohca', 'OHCA 倒地', 'ohca'], ['hazmat', '爆裂物查處', 'eod']]) {
        const c = opIncidentComment({ inc: { id: 88400 + sl, k, nm, addr: '中山路12號', al: 0, pm: {} }, Kd: { n: nm, cls: '救護', lv: 0 }, kind, urg: 0, major: false }, sl, 0, new Set());
        if (KAO.test(c.text)) seriousKaoOk = false;
      }
      const fc = opIncidentComment({ inc: { id: 88500 + sl, k: 'mfire', nm: '雜物火警', addr: '民權路30號', al: 0, pm: {} }, Kd: { n: '雜物火警', cls: '火警', lv: 0, w: 1 }, kind: 'fire', urg: 0, major: false }, sl, 0, new Set());
      if (/^(早上出門|上班路上|送小孩上學|買早餐的時候|中午買便當|午休出來|下午跑外務|剛去郵局辦事|下班路上|去接小孩|出來買晚餐|傍晚騎車|半夜買宵夜|剛下小夜班|深夜騎車回家|睡前下樓倒垃圾)經過/.test(fc.text)) composed.add(fc.text);
    }
    const composeOk = composed.size >= 3;
    S.inc = [];

    // 7.6) 多樣化貼文類型（祭品／做夢／創作／業配／通靈／裝備讚嘆）與回文適配性驗證（含平台隔離與嚴肅貼文不刷梗）
    const styleCnt = {};
    for (const c of OP_CIVIC_COMMENTS) {
      if (c.style) styleCnt[c.style] = (styleCnt[c.style] || 0) + 1;
    }
    const postStyleOk =
      (styleCnt.offering || 0) >= 4 &&
      (styleCnt.dream || 0) >= 4 &&
      (styleCnt.fiction || 0) >= 4 &&
      (styleCnt.ad || 0) >= 4 &&
      (styleCnt.psychic || 0) >= 4 &&
      (styleCnt.sighting || 0) >= 2;

    const sampleReplies = (tgt, activeIds, n = 40) => {
      const out = [];
      for (let i = 0; i < n; i++) out.push(opPickReply(tgt, activeIds, 'rm|' + i));
      return out;
    };
    const emptyAct = new Set();
    const oneAct = new Set([99001]);
    const JOKE_RE = /創作文|業配|葉佩雯|電梯向下|雀食|推簽名檔|專業五樓|笑死|媽我在這|雞排/;
    const seriousReplies = [
      ...sampleReplies({ src: 'PTT 港都板', user: 'a', mood: 'pos', text: '謝謝救護員把家人救回來', incId: 0, familyThanks: 1 }, emptyAct),
      ...sampleReplies({ src: 'Threads', user: 'b', mood: 'urg', text: '剛剛報平安了大家還好嗎', incId: 0, severePost: 1 }, emptyAct),
      ...sampleReplies({ src: 'PTT 港都板', user: 'c', mood: 'neg', text: '現場好像少了雲梯車', incId: 99001, dispatchIssue: 1 }, oneAct),
      ...sampleReplies({ src: 'PTT 港都板', user: 'd', mood: 'urg', text: '中山路有人 OHCA 倒地救護員在壓胸', incId: 99001, style: 'serious' }, oneAct),
    ];
    const seriousGuardOk = seriousReplies.every((r) => !JOKE_RE.test(r));

    const pttReps = sampleReplies({ src: 'PTT 八卦板', user: 'u1', mood: 'neu', text: '南部粽才是王道', incId: 0 }, emptyAct);
    const threadsReps = sampleReplies({ src: 'Threads', user: 'u2', mood: 'neu', text: '南部粽才是王道', incId: 0 }, emptyAct);
    const bahaReps = sampleReplies({ src: '巴哈場外', user: 'u3', mood: 'neu', text: '南部粽才是王道', incId: 0 }, emptyAct);
    const platformMatchOk =
      pttReps.some((r) => /專業五樓|推簽名檔|低調推|專業推/.test(r)) &&
      threadsReps.every((r) => !/專業五樓|推簽名檔|電梯向下/.test(r)) &&
      bahaReps.some((r) => /電梯向下|神串留名|朝聖/.test(r)) &&
      threadsReps.some((r) => /確實|雀食\\.jpg|同感|留友看|鴿子封包/.test(r));

    const offReps = sampleReplies({ src: 'PTT 棒球板', user: 'u4', mood: 'pos', text: '祭品紅茶', incId: 0, style: 'offering' }, emptyAct);
    const drmReps = sampleReplies({ src: 'PTT 八卦板', user: 'u5', mood: 'neu', text: '夢到內幕', incId: 0, style: 'dream' }, emptyAct);
    const ficReps = sampleReplies({ src: 'Dcard 閒聊', user: 'u6', mood: 'neu', text: '超扯故事', incId: 0, style: 'fiction' }, emptyAct);
    const adReps = sampleReplies({ src: 'Threads', user: 'u7', mood: 'pos', text: '非業配分享', incId: 0, style: 'ad' }, emptyAct);
    const psySongReps = sampleReplies({ src: 'PTT 港都板', user: 'u8', mood: 'neu', text: '有一首歌副歌一直喵喵喵', incId: 0, style: 'psychic' }, emptyAct);
    const psyShopReps = sampleReplies({ src: 'Threads', user: 'u8b', mood: 'neu', text: '港都有一間紅色招牌的麵線', incId: 0, style: 'psychic' }, emptyAct);
    const sgtReps = sampleReplies({ src: 'Threads', user: 'u9', mood: 'pos', text: '裝備超帥', incId: 0, style: 'sighting' }, emptyAct);
    const liveIncReps = sampleReplies({ src: '港都爆料公社', user: 'u10', mood: 'neu', text: '中山路消防車停路邊', incId: 99001 }, oneAct);
    const styleReplyOk =
      offReps.some((r) => /卡祭品/.test(r)) &&
      offReps.every((r) => !/雞排/.test(r)) &&
      drmReps.some((r) => /低調推|記者快來抄|夢/.test(r)) &&
      ficReps.some((r) => /這是創作文吧|沒圖沒真相|圖勒/.test(r)) &&
      adReps.some((r) => /被燒到/.test(r)) &&
      adReps.some((r) => /業配|葉佩雯|留友看/.test(r)) &&
      psySongReps.some((r) => /你是要我通靈嗎，太多歌都這樣了/.test(r)) &&
      psyShopReps.some((r) => /你是要我通靈嗎/.test(r)) &&
      psyShopReps.every((r) => !/太多歌/.test(r)) &&
      sgtReps.some((r) => /同感|確實|雀食\\.jpg|圖勒|沒圖沒真相|專業推/.test(r)) &&
      liveIncReps.some((r) => /查報案系統/.test(r));

    // 地震不可出現「提早進駐」「來襲前」「預置」「提早準備」「提早防備」
    S.sday.cur = { k: 'quake', lv: 1, t0: S.t - 60, prep: { eoc: 1, usar: 1, vol: 1, warn: 1 } };
    const qPrepHl = opinionHeadlines();
    const qPrepCm = opinionComments();
    const qPrepAll = qPrepHl.map((h) => h.text).concat(qPrepCm.map((c) => c.text)).join(' | ');
    const quakeNoPreDeployOk = !/提早進駐|提早準備|提早防備|來襲前|預置|預先部署/.test(qPrepAll);
    S.sday.cur = null;

    const replyMatchOk = seriousGuardOk && platformMatchOk && styleReplyOk && quakeNoPreDeployOk;

    // 8) DOM 更新與收合展開正常無錯
    opinionUpdate();
    opinionToggle();
    const toggledOff = OPINION.collapsed === true;
    opinionToggle();
    const toggledOn = OPINION.collapsed === false;

    return {
      ok:
        corpusOk &&
        deterministicOk &&
        uniqueUsersOk &&
        calmRatioOk &&
        addrOk &&
        eodOk &&
        linkedWitnessOk &&
        mediaRelOk &&
        volOpinionOk &&
        emgSightOk &&
        calmSightOk &&
        overdispatchOk &&
        pioneerOk &&
        familyThanksOk &&
        donOk &&
        mutualOk &&
        rareWorkOk &&
        hospBusyOk &&
        busyCrewOk &&
        newStnOk &&
        seasonOk &&
        sdayOk &&
        sdayPrepOk &&
        sdayApproachOk &&
        resilienceOk &&
        quakeFloodOk &&
        memeOk &&
        severeOk &&
        feedOk &&
        crossDayOk &&
        dispatchGapOk &&
        seriousKaoOk &&
        composeOk &&
        postStyleOk &&
        replyMatchOk &&
        toggledOff &&
        toggledOn,
      newsPool: OP_CIVIC_NEWS.length,
      cmtPool: OP_CIVIC_COMMENTS.length,
      kaomojiCnt,
      calmNewsPct: Math.round((calmNewsCivic / calmNewsTot) * 100),
      calmCmtPct: Math.round((calmCmtCivic / calmCmtTot) * 100),
      noPoliticsOk,
      noBlameOk,
      noNamedGameOk,
      debateTopicsOk,
      corpusOk,
      deterministicOk,
      uniqueUsersOk,
      calmRatioOk,
      addrOk,
      eodOk,
      fireSmokeOk,
      linkedWitnessOk,
      mediaRelOk,
      volOpinionOk,
      emgSightOk,
      calmSightOk,
      overdispatchOk,
      pioneerOk,
      familyThanksOk,
      donOk,
      mutualOk,
      rareWorkOk,
      hospBusyOk,
      busyCrewOk,
      newStnOk,
      seasonOk,
      sdayOk,
      sdayPrepOk,
      sdayApproachOk,
      farTyphoonCmt,
      nearTyphoonCmt,
      resilienceOk,
      quakeFloodOk,
      memeOk,
      severeOk,
      feedOk,
      followOk,
      weeklyNews,
      dispatchGapOk,
      seriousKaoOk,
      composeOk,
      postStyleOk,
      replyMatchOk,
      toggledOff,
      toggledOn,
    };
  })()`);
})();
check(
  '8. 輿情與新聞跑馬燈（迷因玩梗、跨縣特搜、特殊日整備與逼近升溫、捐車、特種裝備、急診塞車、新分隊與四季）',
  opinionCheck.ok,
  opinionCheck,
);

// ===== 9. 戰術平均耗時校正、歷史性案件電腦自動耗時大幅拉長與歷史性案件介面升級 =====
const histCalCheck = (() => {
  const sb = createAppSandbox({ seed: 13 });
  return sb.run(`(() => {
    const tacKeys = Object.keys(KIND).filter((k) => !!TACK[k]);
    const calCovered = tacKeys.every((k) => typeof STRAT_TAC_CAL[k] === 'number' && STRAT_TAC_CAL[k] > 0);
    // 找市區可進大型車的格位生成各類案件
    let cPos = null;
    for (const c of SPAWNC) {
      if (!inCity(c[0], c[1])) continue;
      for (const d of DIR) {
        const ax = c[0] + d[0], ay = c[1] + d[1];
        if (cls(ax, ay)) { cPos = { c, a: [ax, ay] }; break; }
      }
      if (cPos) break;
    }
    const probe = { ax: cPos.a[0], ay: cPos.a[1], F: {} };
    const collapseInc = makeInc('collapse', cPos.c, cPos.a, 'city', true, { ax: cPos.a[0], ay: cPos.a[1], F: {} });
    const terrorInc = makeInc('terror', cPos.c, cPos.a, 'city', true, { ax: cPos.a[0], ay: cPos.a[1], F: {} });
    const marketInc = makeInc('market', cPos.c, cPos.a, 'city', true, { ax: cPos.a[0], ay: cPos.a[1], F: {} });
    const trainCollapse = makeInc('collapse', cPos.c, cPos.a, 'city', true, { ax: cPos.a[0], ay: cPos.a[1], F: {} }, { train: true });
    const normalFire = makeInc('hospfire', cPos.c, cPos.a, 'city', true, probe);
    const histDurOk =
      collapseInc.histAuto === 1 &&
      collapseInc.dur >= HIST_AUTO_MIN_DUR &&
      collapseInc.dur >= trainCollapse.dur * 2.5 &&
      collapseInc.left >= 220 &&
      terrorInc.dur >= 1000 &&
      marketInc.histAuto === 1 &&
      marketInc.dur >= HIST_AUTO_MIN_DUR &&
      normalFire.histAuto === 0 &&
      normalFire.dur >= 180;

    // 進入歷史性案件總指揮並檢查升級後 UI 結構
    S.inc = [collapseInc];
    collapseInc.rev = 1;
    for (const u of S.units.slice(0, 6)) {
      u.inc = collapseInc.id; u.st = 'work'; u.x = collapseInc.ax; u.y = collapseInc.ay;
    }
    reindex();
    tacInit(collapseInc);
    tacHistAutoUpwind(collapseInc, true);
    const tabsH = tacHistTabsHTML(collapseInc);
    const cmdH = tacHistSideHTML(collapseInc);
    collapseInc.hist.ovTab = 'site';
    collapseInc.hist.map.selStn = 'icp';
    const siteH = tacHistSideHTML(collapseInc);
    collapseInc.hist.map.selStn = null;
    collapseInc.hist.ovTab = 'med';
    collapseInc.hist.med.queue.push({ id: 901, sev: 'red', hp: 0.42, fromNm: 'A區', reg: false, pri: 0, hospIdx: 0 });
    const medH = tacHistSideHTML(collapseInc);
    collapseInc.hist.view = 'stn';
    collapseInc.hist.stnView = 'treat';
    const stnH = tacHistStnSideHTML(collapseInc);

    const uiOk =
      tabsH.includes('th-tsep') &&
      tabsH.includes('th-tbar') &&
      cmdH.includes('th-hero') &&
      cmdH.includes('th-ready') &&
      cmdH.includes('th-sbar') &&
      cmdH.includes('th-dep-det') &&
      siteH.includes('th-modebar') &&
      siteH.includes('th-palette') &&
      medH.includes('sev-red') &&
      medH.includes('th-hpbar') &&
      stnH.includes('th-stn-title') &&
      stnH.includes('th-hpbar');

    return {
      ok: calCovered && histDurOk && uiOk,
      tacKeysN: tacKeys.length,
      calCovered,
      collapseDur: collapseInc.dur,
      trainCollapseDur: trainCollapse.dur,
      terrorDur: terrorInc.dur,
      marketDur: marketInc.dur,
      hospfireDur: normalFire.dur,
      histDurOk,
      uiOk,
    };
  })()`);
})();
check('9. 戰術平均耗時校正、歷史性案件電腦自動耗時大幅拉長與歷史性案件介面升級', histCalCheck.ok, histCalCheck);

// ===== 10. EMS Phase 1：OHCA 五態狀態機與 ROSC 回傳、全 EMS 立繪、無線電防洗版＋危急到院前預告、分流護理師檢傷 =====
const emsPhase1Check = (() => {
  const sb = createAppSandbox({ seed: 31 });
  return sb.run(`(() => {
    let cPos = null;
    for (const c of SPAWNC) {
      if (!inCity(c[0], c[1])) continue;
      for (const d of DIR) {
        const ax = c[0] + d[0], ay = c[1] + d[1];
        if (cls(ax, ay)) { cPos = { c, a: [ax, ay] }; break; }
      }
      if (cPos) break;
    }
    const mkProbe = () => ({ ax: cPos.a[0], ay: cPos.a[1], F: {} });

    // 1) OHCA 五態狀態機與五張專屬 SVG 立繪 + ROSC 真實生命徵象回傳
    const ohcaInc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { ohca: true, als: true, cc: 24 } });
    delete ohcaInc.pm.ohcaStage;
    initOhcaState(ohcaInc);
    ohcaInc.pm.ohcaRhythm = 'vf';
    ohcaInc.pm.ohcaShockable = 1;
    ohcaInc.pm.ohcaStage = 'arrest';
    const svgArrest = portraitOhcaHTML(ohcaInc);
    ohcaInc.pio = 2; ohcaInc.pioAed = 1;
    stepOhcaState(ohcaInc, 1, null);
    const stgPio = ohcaStageOf(ohcaInc);
    const svgPio = portraitOhcaHTML(ohcaInc);

    const amb = S.units.find((u) => isAmb(u) && u.tp) || S.units.find((u) => isAmb(u));
    S.inc = [ohcaInc];
    amb.inc = ohcaInc.id; amb.st = 'work'; amb.x = ohcaInc.ax; amb.y = ohcaInc.ay;
    ohcaInc.rev = 1; ohcaInc.work = 3;
    reindex();
    stepOhcaState(ohcaInc, 6, amb);
    const stgShock = ohcaStageOf(ohcaInc);
    const shocksAfter = ohcaInc.pm.ohcaShocks;
    const svgShock = portraitOhcaHTML(ohcaInc);

    ohcaInc.pm.ohcaRhythm = 'asystole'; ohcaInc.pm.ohcaShockable = 0;
    stepOhcaState(ohcaInc, 1, amb);
    const stgNonShock = ohcaStageOf(ohcaInc);
    const svgNonShock = portraitOhcaHTML(ohcaInc);

    const rvs = vsRosc(MED[24]);
    ohcaInc.pm.ohcaRosc = 1; ohcaInc.pm.ohcaStage = 'rosc'; ohcaInc.pm.roscVs = rvs; ohcaInc.pm.vs2 = rvs;
    const stgRosc = ohcaStageOf(ohcaInc);
    const svgRosc = portraitOhcaHTML(ohcaInc);
    const ohcaFiveOk =
      svgArrest.includes('OHCA · 0 BPM') &&
      stgPio === 'pioneer' && svgPio.includes('PIONEER') &&
      stgShock === 'cpr_shock' && shocksAfter >= 1 && svgShock.includes('可電擊') &&
      stgNonShock === 'cpr_nonshock' && svgNonShock.includes('不可電擊') &&
      stgRosc === 'rosc' && rvs.hr >= 74 && rvs.sp >= 93 && rvs.etco2 >= 34 &&
      svgRosc.includes('ROSC · HR ' + rvs.hr) && svgRosc.includes(rvs.bp);

    // 2) 全 EMS 救護案類均有專屬臨床 SVG 立繪卡
    const emsKinds = Object.keys(KIND).filter((k) => KIND[k].cls === '救護');
    const emsPortraitsOk = emsKinds.every((k) => {
      const inc = makeInc(k, cPos.c, cPos.a, 'city', true, mkProbe());
      const html = portraitEmsHTML(inc);
      return html.includes('<svg') && html.includes('aria-label="EMS ');
    });

    // 3) 無線電瘦身：一般 BLS 救護到場僅報 1 則到達現場，無呼叫禮儀／二人編組／階段／例行閒聊洗版
    amb.inc = null; amb.st = 'idle'; amb.tp = false;
    const blsInc = makeInc('sport', cPos.c, cPos.a, 'city', true, mkProbe());
    blsInc.log = [];
    S.inc = [blsInc];
    amb.inc = blsInc.id; amb.st = 'go'; amb.x = blsInc.ax; amb.y = blsInc.ay;
    reindex();
    arrive(amb);
    const revLogs = blsInc.log.filter((e) => e.w === '場').length;
    const noCeremonyOk =
      blsInc.log.length === 1 &&
      !blsInc.log.some((e) => e.s.includes('呼叫') || e.s.includes('安民回答') || e.s.includes('二人編組'));
    medReports(blsInc, '初步評估', amb);
    medReports(blsInc, '次評處置', amb);
    medReports(blsInc, '車內照護', amb);
    blsInc.ambT = 0;
    stepChatter(blsInc, KIND[blsInc.k], 1, amb);
    const blsLogsAfter = blsInc.log.filter((e) => e.w === '場');
    const blsQuietOk =
      noCeremonyOk &&
      revLogs === 1 &&
      blsLogsAfter.length === 1 &&
      blsLogsAfter[0].s.includes('到達現場') &&
      !!blsInc.pm.vs1 &&
      !!blsInc.pm.vs2;

    // 4) 危急個案（如重大創傷／ALS）：出發送醫時發一則含狀況、生命徵象、ETA 分鐘與醫院準備急救的預告
    amb.inc = null; amb.st = 'idle'; amb.path = [];
    const critInc = makeInc('majortrauma', cPos.c, cPos.a, 'city', true, mkProbe());
    critInc.log = [];
    S.inc = [critInc];
    amb.inc = critInc.id; amb.st = 'work'; amb.x = critInc.ax; amb.y = critInc.ay;
    reindex();
    reveal(critInc, amb);
    const critRevN = critInc.log.filter((e) => e.w === '場').length;
    medReports(critInc, '初步評估', amb);
    medReports(critInc, '車內照護', amb);
    const critLogs = critInc.log.filter((e) => e.w === '場').map((e) => e.s);
    const preLine = critLogs.find((s) => s.includes('危急個案通報')) || '';
    const critPreOk =
      critLogs.length === critRevN + 1 &&
      preLine.includes('生命徵象') &&
      /預計 \\d+ 分鐘抵達/.test(preLine) &&
      preLine.includes('準備');

    // 5) 分流護理師：自動篩檢 TTAS 4-5 級不緊急案件、衛教勸導免派車、次優先緩派、惡化複評與危急預警
    amb.inc = null; amb.st = 'idle'; amb.path = [];
    S.cc = { disp: 1, nurse: 1, dispOn: 1, nurseOn: 1, t: 0 };
    S.nurseSaved = 0;
    const nonUrg = makeInc('sport', cPos.c, cPos.a, 'city', true, mkProbe());
    const critScreen = makeInc('majortrauma', cPos.c, cPos.a, 'city', true, mkProbe());
    const cardHtml = dNurseTriage(nonUrg);
    const leftBefore = nonUrg.left;
    S.inc = [nonUrg, critScreen];
    handleIncidentClick(nonUrg, { ntriage: 'defer' });
    const deferOk = nonUrg.nurseTriage.action === 'defer' && nonUrg.left >= leftBefore + 119;
    nonUrg.nurseTriage.hiddenCrit = 0;
    handleIncidentClick(nonUrg, { ntriage: 'advise' });
    const adviseOk = !S.inc.includes(nonUrg) && S.nurseSaved === 1;

    const escInc = makeInc('kidfever', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: medIdxByImp('發熱待查'), als: false } });
    S.inc = [escInc];
    escInc.nurseTriage.hiddenCrit = 1;
    handleIncidentClick(escInc, { ntriage: 'advise' });
    const escOk = escInc.nurseTriage.action === 'escalated' && escInc.nurseTriage.nonUrgent === 0 && !!escInc.pm.als;
    const nurseOk =
      !!cardHtml.includes('data-ntriage="advise"') &&
      !!cardHtml.includes('data-ntriage="defer"') &&
      !!critScreen.nurseTriage &&
      critScreen.nurseTriage.flaggedCrit === 1 &&
      critScreen.nurseTriage.nonUrgent === 0 &&
      deferOk &&
      adviseOk &&
      escOk;

    // 6) 新主訴：極度不緊急 TTAS 5、稍不緊急 TTAS 4 藏危急（頭暈→小腦中風）、STEMI／中風差分立繪與醫囑禁忌
    const mi = (imp) => medIdxByImp(imp);
    const mkCc = (imp) => makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi(imp), als: false, ohca: false } });
    const nu5 = mkCc('門診檢驗異常待追蹤');
    const nu4 = mkCc('眩暈待查（周邊或中樞）');
    const ttasOk = nu5.nurseTriage && nu5.nurseTriage.ttas === 5 && nu4.nurseTriage && nu4.nurseTriage.ttas === 4;
    S.inc = [nu4];
    nu4.nurseTriage.hiddenCrit = 1;
    handleIncidentClick(nu4, { ntriage: 'advise' });
    const hidOk = MED[nu4.pm.cc].imp === '疑似小腦中風' && nu4.log.some((e) => /小腦中風/.test(e.s));
    const nNu5 = MED.filter((m) => m.nu === 5).length;
    const nNu4 = MED.filter((m) => m.nu === 4).length;
    const dxs = MED.filter((m) => m.dx).map((m) => m.dx);
    const dxArtOk = dxs.every((dx) => {
      const i = MED.findIndex((m) => m.dx === dx);
      const inc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: i, als: true } });
      inc.rev = 1;
      const h = portraitEmsHTML(inc);
      const cat = emsDxCat(dx);
      // 未開設判讀複訓時顯示現場判讀（可能判錯）與判讀來源
      const rd = emsDxRead(inc);
      return (
        h.includes(EMS_DX_ART[rd.read].lbl) &&
        h.includes('EMS ' + cat + ' ') &&
        (!rd.src || h.includes(EMS_DX_SRC_N[rd.src]))
      );
    });
    // 右心室梗塞：已核定 NTG、無判讀能力 → 照給（禁忌）；核定 12 導程判讀且 EMT-P 在場 → 避開
    const Pp = emsSkillEnsure();
    const unl0 = Object.assign({}, Pp.unlocked);
    const sk0 = Pp.skill;
    Pp.skill = 40;
    const rvInc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi('急性下壁合併右心室梗塞'), als: true, ohca: false } });
    const medic = Object.assign({}, amb, { code: '91', tp: 1, volEms: 0, st: 'work' });
    Pp.unlocked = Object.assign({}, unl0, { ntg_sl: 1 });
    delete Pp.unlocked.stemi_read;
    // 初判誤讀（沒加做 V4R）的案號與判讀正確的案號；誤讀依案號雜湊固定
    let misId = 1;
    while (emsIdHash(misId, 7) >= 0.6) misId++;
    let okId = 1;
    while (emsIdHash(okId, 7) < 0.6) okId++;
    rvInc.id = misId;
    const apA = emsAppliedOrders(rvInc, [medic]);
    const shownA = emsShownDx(rvInc, [medic]);
    Pp.unlocked.stemi_read = 1;
    const apB = emsAppliedOrders(rvInc, [medic]);
    delete Pp.unlocked.stemi_read;
    rvInc.id = okId;
    const apC = emsAppliedOrders(rvInc, [medic]);
    // 下壁梗塞誤讀成右心室梗塞、但血壓穩定：右心室梗塞非絕對禁忌，NTG 照給
    const infInc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi('急性下壁心肌梗塞'), als: true, ohca: false } });
    infInc.id = 1;
    while (emsIdHash(infInc.id, 7) >= 0.15) infInc.id++;
    const apD = emsAppliedOrders(infInc, [medic]);
    // 只有 EMT-2：12 導程上傳醫療指導醫師群組，判斷為急性心肌梗塞，依流程協助給 NTG（右心室梗塞合併低血壓 → 禁忌照給）
    const emt2 = Object.assign({}, amb, { code: '91', tp: 0, volEms: 0, st: 'work' });
    rvInc.id = misId;
    const apT = emsAppliedOrders(rvInc, [emt2]);
    const shownE = emsShownDx(Object.assign({}, rvInc));
    // 右心室梗塞但現場血壓穩定：NTG 可謹慎給予
    rvInc.pm.vs1 = { bp: '126/80', hr: 70, sp: 96, bt: 36.5, av: 'A' };
    Pp.unlocked.stemi_read = 1;
    const apF = emsAppliedOrders(rvInc, [medic]);
    delete rvInc.pm.vs1;
    Pp.unlocked = unl0;
    Pp.skill = sk0;
    const ciOk =
      apA.read.mis &&
      !apA.read.rev &&
      apA.read.src === 'tp' &&
      apA.ciGiven.some((c) => c.id === 'ntg_sl') &&
      !apA.ids.includes('ntg_sl') &&
      shownA.mis &&
      /下壁/.test(shownA.imp) &&
      !/右心室/.test(shownA.imp) &&
      /EMT-P/.test(shownA.note) &&
      apB.read.rev &&
      apB.held.length > 0 &&
      !apB.ciGiven.length &&
      !apC.read.mis &&
      apC.held.length > 0 &&
      !apD.misHeld.length &&
      apD.ids.includes('ntg_sl') &&
      apT.read.src === 'tele' &&
      apT.read.read === 'teleAmi' &&
      apT.ciGiven.some((c) => c.id === 'ntg_sl') &&
      /醫療指導/.test(shownE.imp + shownE.f) &&
      apF.ids.includes('ntg_sl') &&
      !apF.ciGiven.length;
    // 7) 創傷／小兒差分、專屬案類接主訴、報案講不清楚（小朋友報案、惡作劇、SWATTING、謊報病情）
    const nTr = MED.filter((m) => /^tr/.test(m.dx || '')).length;
    const nPeds = MED.filter((m) => /^p/.test(m.dx || '')).length;
    const strokeK = makeInc('stroke', cPos.c, cPos.a, 'city', true, mkProbe());
    const kindCcOk = strokeK.pm.cc !== undefined && isEmsCritical(strokeK) && strokeK.need.some((g) => g.als);
    const kid = makeInc('kidcall', cPos.c, cPos.a, 'city', true, mkProbe(), {
      pm: { cc: mi('疑似急性腦中風'), alsH: 1, unk: 1, als: false },
    });
    const kidHidOk = !isEmsCritical(kid) && !kid.nurseTriage && kid.log.some((e) => /小朋友/.test(e.s)) && kid.addrAt >= 9;
    const blsU = Object.assign({}, amb, { tp: 0, cs: '測試91', inc: kid.id, st: 'work', x: kid.ax, y: kid.ay });
    S.inc = [kid];
    S.ix.m.set(kid.id, [blsU]);
    reveal(kid, blsU);
    const kidRevOk = !!kid.req && kid.req.als === 1 && kid.pm.als === true && isEmsCritical(kid);
    const pr = makeInc('prank', cPos.c, cPos.a, 'city', true, mkProbe());
    const prDisgOk = pr.nm !== KIND.prank.n && KIND.prank.disguise.includes(pr.nm);
    reveal(pr, blsU);
    const prRevOk = pr.nm === KIND.prank.n && emsEvaluateCase(pr, 1) === null;
    S.ix.m.delete(kid.id);
    let prClosed = false;
    for (let i = 0; i < 20 && !prClosed; i++) {
      const p2 = makeInc('prank', cPos.c, cPos.a, 'city', true, mkProbe());
      S.inc = [p2];
      handleIncidentClick(p2, { cb: 1 });
      prClosed = !S.inc.includes(p2);
    }
    const sw = makeInc('swat', cPos.c, cPos.a, 'city', true, mkProbe());
    const swCb = unclearCallback(sw);
    const swOk = isEmsCritical(sw) && /網路電話/.test(swCb.msg) && !swCb.closePrank && sw.log.some((e) => /網路電話/.test(e.s));
    let kidCbOk = false;
    for (let i = 0; i < 20 && !kidCbOk; i++) {
      const k2 = makeInc('kidcall', cPos.c, cPos.a, 'city', true, mkProbe());
      unclearCallback(k2);
      kidCbOk = k2.pm.cbOk === 1 && !k2.pm.unk;
    }
    const unclearOk = kidHidOk && kidRevOk && prDisgOk && prRevOk && prClosed && swOk && kidCbOk;
    // 8) 內科差分：心律不整／過敏／中毒的初判誤讀與禁忌、PHPLS 小兒證照
    const nMedDx = MED.filter((m) => /^(ar|al|tx|ab|gu|v)[A-Z]/.test(m.dx || '')).length;
    /** 找初判會（或不會）誤讀的案號 @param {string} dx @param {boolean} want */
    const idFor = (dx, want) => {
      let id = 1;
      while (emsIdHash(id, 7) < EMS_DX_MISREAD[dx][1] !== want) id++;
      return id;
    };
    const medIncOf = (imp, id) => {
      const x = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi(imp), als: true, ohca: false } });
      x.id = id;
      return x;
    };
    const unl1 = Object.assign({}, Pp.unlocked);
    const sk1 = Pp.skill;
    Pp.skill = 40;
    Pp.unlocked = Object.assign({}, unl1, { adenosine_iv: 1, epi_im: 1, haloperidol: 1, midazolam: 1 });
    delete Pp.unlocked.basic_diag;
    const preInc = medIncOf('預激症候群合併心房顫動', idFor('arWctIrr', true));
    const apP = emsAppliedOrders(preInc, [medic]);
    const anaInc = medIncOf('過敏性休克（食物誘發）', idFor('alAna', true));
    const apN = emsAppliedOrders(anaInc, [medic]);
    const epsInc = medIncOf('藥物引起之錐體外症候群', idFor('txEps', true));
    const apE = emsAppliedOrders(epsInc, [medic]);
    Pp.unlocked.basic_diag = 1;
    const apP2 = emsAppliedOrders(preInc, [medic]);
    const apN2 = emsAppliedOrders(anaInc, [medic]);
    // 特殊差分：子癇誤判癲癇漏給硫酸鎂、巴拉刈誤判照給高濃度氧、高滲狀態誤判中風照給溶栓
    Object.assign(Pp.unlocked, { magnesium_sulfate: 1, hfnc: 1, alteplase: 1 });
    delete Pp.unlocked.basic_diag;
    const eclInc = medIncOf('子癇（妊娠高血壓併抽搐）', idFor('obEclampsia', true));
    const apEc = emsAppliedOrders(eclInc, [medic]);
    const apPq = emsAppliedOrders(medIncOf('巴拉刈中毒', idFor('txPq', true)), [medic]);
    const apHh = emsAppliedOrders(medIncOf('高血糖高滲狀態', idFor('mdHhs', true)), [medic]);
    Pp.unlocked.basic_diag = 1;
    const apEc2 = emsAppliedOrders(eclInc, [medic]);
    const apHh2 = emsAppliedOrders(medIncOf('高血糖高滲狀態', idFor('mdHhs', true)), [medic]);
    Pp.unlocked = unl1;
    Pp.skill = sk1;
    const medDxOk =
      nMedDx >= 24 &&
      apP.ciGiven.some((c) => c.id === 'adenosine_iv' && c.sev === 4) &&
      apP2.read.rev &&
      !apP2.ciGiven.length &&
      !apP2.ids.includes('adenosine_iv') &&
      apN.missed.length > 0 &&
      !apN.ids.includes('epi_im') &&
      apN2.ids.includes('epi_im') &&
      apE.ciGiven.some((c) => c.id === 'haloperidol');
    const bxInc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi('重量級病患呼吸衰竭'), als: true, ohca: false } });
    const bx1 = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi('重量級病患跌倒無法起身'), als: false, ohca: false } });
    const msInc = medIncOf('疑似麻疹', 1);
    const ciOf = (imp, rd) => emsCaseCi(new Set(EMS_MED_TAGS[imp]), new Set(EMS_DX_READ_TAGS[rd]), 120);
    const ciPq = ciOf('巴拉刈中毒', 'txUnk');
    const ciHh = ciOf('高血糖高滲狀態', 'strokeRead');
    const specOk =
      apEc.missed.length > 0 &&
      !apEc.ids.includes('magnesium_sulfate') &&
      apEc2.ids.includes('magnesium_sulfate') &&
      apPq.read.read === 'txUnk' &&
      ciPq.hfnc.real &&
      !ciPq.hfnc.seen &&
      apHh.read.read === 'strokeRead' &&
      ciHh.alteplase.real &&
      !ciHh.alteplase.seen &&
      ciHh.alteplase.sev === 4 &&
      apHh2.read.read === 'mdHhs' &&
      bxInc.need.some((g) => g.k === 'aerial') &&
      bx1.need.some((g) => g.k === 'manpower') &&
      emsCaseDownWait(msInc) > 0 &&
      emsCaseDownWait(eclInc) === 0;
    // 電梯受困：預設轉電梯公司，內有急病才由消防破門＋救護；演唱會改消防車煙火駐點
    let liftSp = null,
      liftN = null;
    for (let i = 0; i < 40 && !(liftSp && liftN); i++) {
      const L = makeInc('lift', cPos.c, cPos.a, 'city', true, mkProbe());
      if (L.pm.special) liftSp = L;
      else liftN = L;
    }
    const liftOk =
      KIND.lift.defl === '電梯公司' &&
      !!liftSp &&
      !!liftN &&
      liftSp.need.some((g) => g.k === 'ems') &&
      liftSp.pm.cc !== undefined &&
      !liftN.need.some((g) => g.k === 'ems');
    const dutyOk = DUTY.some((t) => t.ev && KIND[t.ev[0]] && t.ev[2]) && !DUTY.some((t) => /救護站/.test(t.n));
    const ph = CERT_BY.phpls;
    const pedInc = makeInc('ems', cPos.c, cPos.a, 'city', true, mkProbe(), { pm: { cc: mi('哮吼（中重度）') } });
    const phplsOk =
      !!ph &&
      ph.pre.includes('emt2') &&
      ph.fx.some((f) => certFxHit(f, pedInc, KIND[pedInc.k])) &&
      !ph.fx.some((f) => certFxHit(f, preInc, KIND[preInc.k]));
    const newCcOk2 = nTr >= 10 && nPeds >= 10 && kindCcOk && unclearOk;
    const newCcOk = newCcOk2 && ttasOk && hidOk && nNu5 >= 10 && nNu4 >= 10 && dxs.length >= 11 && dxArtOk && ciOk && medDxOk && phplsOk && specOk && liftOk && dutyOk;

    return {
      ok: ohcaFiveOk && emsPortraitsOk && blsQuietOk && critPreOk && nurseOk && newCcOk,
      newCcOk, nTr, nPeds, kindCcOk, kidHidOk, kidRevOk, prDisgOk, prRevOk, prClosed, swOk, kidCbOk, ttasOk, hidOk, nNu5, nNu4, nDx: dxs.length, dxArtOk, ciOk, nMedDx, medDxOk, phplsOk, specOk, liftOk, dutyOk,
      ohcaFiveOk,
      emsKindsN: emsKinds.length,
      emsPortraitsOk,
      blsQuietOk,
      critPreOk,
      nurseOk,
      deferOk,
      adviseOk,
      escOk,
    };
  })()`);
})();
check(
  '10. EMS Phase 1（OHCA 五態與 ROSC 回傳、全 EMS 立繪、無線電防洗版＋危急預告、分流護理師篩檢）',
  emsPhase1Check.ok,
  emsPhase1Check,
);

// ============================================================
// 測試 11：緊急救護科 Phase 2（EMOC 急救室看板、預立醫囑科技樹、整合人員裝備條目、五等救護品質評價）
// ============================================================
const emsPhase2Check = (() => {
  const s2 = createAppSandbox({ seed: 37 });
  return s2.run(`(() => {
    // 1) EMOC 急診監控：7 家醫院（含精神專科）、重度 2 急救室、中度/一般 1 急救室、即時後送連動且零 rng 消耗
    const rngBefore = RNG_ST;
    const snap0 = emocSnapshot();
    const heavyOk = snap0.hospitals
      .filter((h) => h.tier === 'heavy')
      .every((h) => h.resusCap === 2);
    const nonHeavyOk = snap0.hospitals
      .filter((h) => h.tier !== 'heavy')
      .every((h) => h.resusCap === 1);
    const amb = S.units.find((u) => u.code === '91');
    const targetH = HOSP[0];
    const critInc = {
      id: 77001, k: 'majortrauma', nm: 'OHCA 倒地', addr: '中正一路10號',
      ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      left: 80, max: 140, work: 0, dur: 40, rev: 1, t0: S.t,
      pm: { ohca: true, als: true, cc: 0 }, need: [{ c: ['91'], n: 1, als: true }], log: [],
    };
    S.inc = [critInc];
    amb.st = 'tx';
    amb.inc = critInc.id;
    amb.path = [[targetH.x, targetH.y]];
    const snap1 = emocSnapshot();
    const h0 = snap1.hospitals[0];
    const emocOk =
      snap0.hospitals.length === HNAME.length && HNAME.length === 7 &&
      (() => {
        // 勝旋醫院（精神專科）只收非危急精神個案；危急或一般個案改送綜合醫院
        const P = HOSP.find((h) => HPSY.has(h.n));
        const D = baseF(P, 0).D;
        let q = [P.p[0], P.p[1]];
        for (let r = 1; r < 6 && D[K(q[0], q[1])] === INF; r++)
          for (const o of [[r, 0], [0, r], [-r, 0], [0, -r], [r, r]])
            if (D[K(P.p[0] + o[0], P.p[1] + o[1])] < INF) q = [P.p[0] + o[0], P.p[1] + o[1]];
        const at = (inc) => (hospFor(q[0], q[1], inc).h || { n: '' }).n;
        return at({ k: 'psych', pm: {} }) === P.n && at({ k: 'psych', pm: { als: true } }) !== P.n && at(null) !== P.n;
      })() &&
      heavyOk &&
      nonHeavyOk &&
      snap0.heavyResusCap === 6 &&
      h0.inbound >= 1 &&
      h0.inboundCrit >= 1 &&
      h0.resusUsed >= 1 &&
      RNG_ST === rngBefore;

    // 2) 預立醫囑科技樹：預設解鎖 3 項、含全部 43 節點與新支線、嚴格由左至右無重疊、硬體門檻驗證
    emsProtoEnsure();
    const defaultOk =
      emsProtoHas('acls_recert') &&
      emsProtoHas('epi_ohca') &&
      emsProtoHas('amio_arr') &&
      !emsProtoHas('manual_defib') &&
      emsProtoEffects().roscBonus === 0 &&
      emsProtoEffects().spdMult === 1;
    const reqNodes = [
      'acls_recert', 'epi_ohca', 'amio_arr', 'manual_defib', 'basic_diag', 'basic_pharm',
      'atropine_iv', 'adenosine_iv', 'sync_cardio', 'tcp', 'stemi_read', 'pocus_cert',
      'epi_im', 'combivent', 'd50w_gluc', 'txa', 'naloxone', 'acetaminophen', 'metoclopramide', 'ctrl_drug',
      'aspirin_po', 'ntg_sl', 'prasugrel', 'efast', 'dexamethasone', 'cpap_bipap', 'adv_pharm', 'midazolam', 'tramadol',
      'blue_pocus', 'rush_pocus', 'needle_decomp', 'finger_decomp', 'hfnc', 'prehosp_md', 'haloperidol',
      'magnesium_sulfate', 'calcium_gluconate', 'cold_chain', 'ketamine',
      'crit_pharm', 'ltowb', 'rocuronium',
      'ecpr', 'norepi', 'alteplase', 'abx_steward', 'vent_train', 'pfc_care', 'ri_d50w',
    ];
    const hasPrereq = (id, reqs) => {
      const n = emsProtoNode(id);
      return !!n && reqs.every((r) => n.prereqs.includes(r));
    };
    const lineageOk =
      hasPrereq('atropine_iv', ['amio_arr']) &&
      hasPrereq('adenosine_iv', ['amio_arr']) &&
      hasPrereq('basic_diag', ['acls_recert']) &&
      hasPrereq('stemi_read', ['basic_diag']) &&
      hasPrereq('aspirin_po', ['stemi_read']) &&
      hasPrereq('ntg_sl', ['stemi_read']) &&
      hasPrereq('prasugrel', ['stemi_read']) &&
      hasPrereq('pocus_cert', ['basic_diag']) &&
      hasPrereq('efast', ['pocus_cert']) &&
      hasPrereq('blue_pocus', ['efast']) &&
      hasPrereq('rush_pocus', ['efast']) &&
      hasPrereq('needle_decomp', ['efast']) &&
      hasPrereq('finger_decomp', ['efast']) &&
      hasPrereq('dexamethasone', ['epi_im']) &&
      hasPrereq('cpap_bipap', ['combivent']) &&
      hasPrereq('hfnc', ['cpap_bipap']) &&
      hasPrereq('haloperidol', ['adv_pharm']) &&
      hasPrereq('magnesium_sulfate', ['adv_pharm']) &&
      hasPrereq('calcium_gluconate', ['adv_pharm']) &&
      hasPrereq('ri_d50w', ['calcium_gluconate', 'crit_pharm']) &&
      hasPrereq('vent_train', ['crit_pharm']) &&
      hasPrereq('pfc_care', ['crit_pharm']) &&
      emsProtoNode('cpap_bipap').col >= 3 &&
      Math.abs(emsProtoNode('magnesium_sulfate').row - emsProtoNode('calcium_gluconate').row) <= 1.2;

    // 幾何拓樸不重疊與由左至右連線不回折檢查
    let topoOk = true;
    for (const n of EMS_PROTO_TREE) {
      for (const pid of n.prereqs) {
        const pn = emsProtoNode(pid);
        if (!pn || pn.col >= n.col) topoOk = false;
      }
      for (const m of EMS_PROTO_TREE) {
        if (m.id !== n.id && m.col === n.col && Math.abs(m.row - n.row) < 0.95) topoOk = false;
      }
    }

    const allNodesPresent =
      reqNodes.every((id) => !!emsProtoNode(id)) &&
      lineageOk &&
      topoOk &&
      EMS_PROTO_TREE.every((n) => n.indication.length >= 15 && typeof n.contra === 'string' && n.contra.length >= 15);

    S.money = 20000;
    const blockLtowb = emsProtoUnlock('ltowb');
    const blockEcpr = emsProtoUnlock('ecpr');
    const blockRi = emsProtoUnlock('ri_d50w');
    const prereqBlockedOk = Boolean(
      blockLtowb && blockEcpr && blockRi && !emsProtoHas('ltowb') && !emsProtoHas('ecpr') && !emsProtoHas('ri_d50w'),
    );

    const unlocks = [
      'manual_defib', 'basic_diag', 'stemi_read', 'aspirin_po', 'ntg_sl', 'prasugrel',
      'basic_pharm', 'txa', 'adv_pharm', 'calcium_gluconate', 'cold_chain', 'ltowb',
      'tcp', 'ctrl_drug', 'midazolam', 'prehosp_md', 'crit_pharm', 'ecpr', 'ri_d50w', 'vent_train', 'pfc_care',
    ].map((id) => emsProtoUnlock(id));

    // 2.5) 救護車新裝備（保冷箱、血型試劑卡、輸液加溫器、管制藥品櫃）與硬體門檻聯動驗證
    const newItemsExist =
      ['cooler', 'bloodtype', 'fluidwarmer', 'ctrlbox'].every(
        (k) => !!VEH_ITEMS[k] && VEH_CLASSES['91'].itemKeys.includes(k) && VEH_CLASSES['95'].itemKeys.includes(k) && VEH_CLASSES['99'].itemKeys.includes(k),
      );
    // 測試未裝配硬體之出廠 91：手動電擊、ECPR 不應給予 ROSC 加成，Midazolam 與 LTOWB 應列入缺件
    const raw91 = { code: '91', tp: true, cfg: vehFactoryCfg('91'), vstats: vehEval('91', vehFactoryCfg('91')).stats };
    // 可電擊心律 OHCA（VF）：手動電擊／ECPR 的適應症
    const vfInc = {
      id: 77004, k: 'cardiac', nm: '到院前心跳停止', addr: '中華一路7號',
      ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      pm: { cc: 19, ohca: 1, ohcaShockable: 1, als: 1 }, log: [],
    };
    const roscNoEquip = emsCaseRoscBonus(vfInc, [raw91]);
    const ordNoEquip = emsAppliedOrders(vfInc, [raw91]);
    const neuroInc = {
      id: 77002, k: 'seizure', nm: '癲癇抽搐', addr: '中華一路5號',
      ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      pm: { cc: 16, als: 1 }, log: [],
    };
    const traumaInc = {
      id: 77003, k: 'majortrauma', nm: '重大創傷大出血', addr: '中山二路9號',
      ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      pm: { cc: 73, als: 1 }, log: [],
    };
    const neuroNoBox = emsAppliedOrders(neuroInc, [raw91]);
    const traumaNoBlood = emsAppliedOrders(traumaInc, [raw91]);

    // 升級 91 裝上複合生理監視器、保冷箱、輸液加溫器、血型試劑卡、管制藥品櫃，檢查空間／載重／電力合法且能力立即啟動
    const upgCfg = vehFactoryCfg('91');
    upgCfg.body.chassis = 2;
    const monIt = upgCfg.items.find((x) => x.slot === 'monitor');
    if (monIt) monIt.tier = 'portable';
    upgCfg.items.push(
      { slot: 'cooler', tier: 'med_cooler', x: 0, y: 1, rot: 0 },
      { slot: 'bloodtype', tier: 'eldon', x: 1, y: 1, rot: 0 },
      { slot: 'fluidwarmer', tier: 'warmer39', x: 4, y: 0, rot: 0 },
      { slot: 'ctrlbox', tier: 'elock', x: 4, y: 1, rot: 0 },
    );
    const upgEv = vehEval('91', upgCfg);
    const upg91 = { code: '91', tp: true, cfg: upgCfg, vstats: upgEv.stats };
    const roscWithEquip = emsCaseRoscBonus(vfInc, [upg91]);
    const ordWithEquip = emsAppliedOrders(vfInc, [upg91]);
    // 適應症與 EMT-P 門檻：發燒不得套創傷醫囑、PEA 不得手動電擊、無 EMT-P（含鳳凰義消補位）不得執行 ALS 醫囑
    const feverOrd = emsAppliedOrders({ k: 'ems', pm: { cc: 3 } }, [upg91]);
    const peaOrd = emsAppliedOrders({ k: 'cardiac', pm: { cc: 20, ohca: 1, ohcaShockable: 0, als: 1 } }, [upg91]);
    const amiNoTp = emsAppliedOrders({ k: 'cardiac', pm: { cc: 12, als: 1 } }, [{ code: '91', tp: false, cfg: upgCfg, vstats: upgEv.stats }]);
    const amiVol = emsAppliedOrders({ k: 'cardiac', pm: { cc: 12, als: 1 } }, [{ code: '91', tp: true, volEms: 1, cfg: upgCfg, vstats: upgEv.stats }]);
    const indicationOk =
      !feverOrd.ids.some((id) => ['txa', 'ltowb', 'ketamine', 'efast'].includes(id)) &&
      !peaOrd.ids.includes('manual_defib') &&
      peaOrd.ids.includes('epi_ohca') &&
      amiNoTp.ids.join() === 'aspirin_po' &&
      amiNoTp.noMedic.includes('Nitroglycerin SL') &&
      amiVol.ids.join() === 'aspirin_po' &&
      ordWithEquip.mult <= 1.4 &&
      roscWithEquip <= 0.2;
    const neuroWithBox = emsAppliedOrders(neuroInc, [upg91]);
    const traumaWithBlood = emsAppliedOrders(traumaInc, [upg91]);

    const equipGateOk =
      newItemsExist &&
      upgEv.valid &&
      upgEv.stats.hasPortableMonitor === 1 &&
      upgEv.stats.coolerOn === 1 &&
      upgEv.stats.bloodTypeOn === 1 &&
      upgEv.stats.fluidWarmerOn === 1 &&
      upgEv.stats.ctrlBoxOn === 1 &&
      roscNoEquip < roscWithEquip &&
      ordNoEquip.missingEquip.some((m) => m.id === 'manual_defib') &&
      ordWithEquip.orders.includes('手動電擊') &&
      neuroNoBox.missingEquip.some((m) => m.id === 'midazolam') &&
      neuroWithBox.orders.includes('Midazolam') &&
      traumaNoBlood.missingEquip.some((m) => m.id === 'ltowb') &&
      traumaWithBlood.orders.includes('LTOWB 低效價全血') &&
      traumaWithBlood.orders.includes('快速血型定型協同') &&
      indicationOk;

    // EMT-P 能力值：醫囑負擔拉低目標、教育訓練拉高；能力不足時高風險醫囑易出錯，重度失誤列國賠並扣款
    const P0 = emsSkillEnsure();
    const sk0 = P0.skill, tr0 = P0.train, money0 = S.money, err0 = JSON.stringify(P0.err);
    P0.train = 0;
    const tgLow = emsSkillTarget();
    P0.train = 4;
    const tgHigh = emsSkillTarget();
    P0.skill = 20;
    const daySkill0 = P0.skill;
    const mBefore = S.money;
    emsSkillDaily();
    const dailyOk = P0.skill > daySkill0 && S.money === mBefore - EMS_TRAIN_LV[4].cost;
    const pLow = emsOrderErrP('rocuronium', 20, false);
    const pHigh = emsOrderErrP('rocuronium', 95, false);
    const pMd = emsOrderErrP('rocuronium', 20, true);
    const liabInc = { id: 77010, k: 'cardiac', nm: '重大創傷', addr: '測試路1號', rev: 1, max: 100, left: 50, pm: { cc: 73, als: 1 }, need: [], log: [] };
    P0.skill = 5;
    let liabRec = null;
    for (let i = 0; i < 40 && !(liabRec && liabRec.err && liabRec.err.sev >= 4); i++) {
      liabInc.emsRating = null;
      liabInc.id = 77010 + i;
      const ap = emsAppliedOrders(liabInc, [upg91]);
      const roll = ap.ids.length ? emsRollOrderErrors(ap.ids) : null;
      if (roll && roll.sev >= 4) {
        const scoreBefore = 64;
        liabRec = { err: roll, scoreBefore };
        emsApplyOrderError(liabInc, roll);
      }
    }
    const skillOk =
      tgHigh > tgLow &&
      dailyOk &&
      pLow > pHigh &&
      pMd < pLow &&
      !!(liabRec && liabRec.err.sev >= 4) &&
      P0.err.sev >= 1 &&
      P0.err.paid > 0 &&
      emsAppliedOrders(liabInc, [upg91]).mult < 1.4 &&
      hqEmsSkillHTML().includes('data-emstrain="4"') &&
      emsSkillReqHTML('rocuronium').includes('門檻 85');
    P0.skill = sk0;
    P0.train = tr0;
    P0.err = JSON.parse(err0);
    S.money = money0;

    const chainOk =
      unlocks.every((e) => e === '') &&
      emsProtoHas('ltowb') &&
      emsProtoHas('ecpr') &&
      emsProtoHas('ri_d50w') &&
      S.money < 20000 &&
      emsProtoEffects().roscBonus >= 0.2 &&
      ordWithEquip.mult > ordNoEquip.mult &&
      skillOk;

    emsTreeOpen('manual_defib');
    const modalHtml = $('emsTreeModal').innerHTML;
    const modalOk =
      emsTreeOn === true &&
      modalHtml.includes('手動電擊') &&
      modalHtml.includes('車載必要器材') &&
      modalHtml.includes('禁忌症與臨床注意事項') &&
      modalHtml.includes('data-garage="tpl:91"') &&
      modalHtml.includes('<svg') &&
      modalHtml.includes('data-emsnode="ri_d50w"');
    emsTreeClose();
    const modalClosedOk = emsTreeOn === false;

    // 3) 人員裝備歸屬災害搶救科子分頁（非獨立局處），整合消防・救助・救護三線並由緊急救護科提供快捷跳轉
    const noStandaloneGearTab = !HQ_TABS.some((t) => t[0] === 'gear');
    hqTab = 'rescue';
    hqRescTab = 'fleet';
    const rescFleetHtml = hqRescueHTML();
    hqRescTab = 'gear';
    hqGearTab = 'all';
    const rescGearHtml = hqRescueHTML();
    hqTab = 'ems';
    hqEmsTab = 'ops';
    const emsOpsHtml = hqEmsHTML();
    const gearUnifiedOk =
      noStandaloneGearTab &&
      rescFleetHtml.includes('data-resctab="gear"') &&
      !rescFleetHtml.includes('data-hqgear="fire:') &&
      rescGearHtml.includes('消防裝備線') &&
      rescGearHtml.includes('救助裝備線') &&
      rescGearHtml.includes('救護裝備線') &&
      emsOpsHtml.includes('data-hqtab="rescue:gear"') &&
      !emsOpsHtml.includes('data-hqgear="ems:');

    // 4) 救護案件五等品質評價（優秀／良好／普通／缺失／國賠）
    S.emsEval = undefined;
    amb.st = 'work';
    amb.tp = true;
    amb.inc = 77010;
    const incExc = {
      id: 77010, k: 'majortrauma', nm: 'OHCA 倒地', addr: '三多一路1號', ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      left: 110, max: 140, rev: 1, dai: 'cpr', pio: 2, pioAed: 1,
      pm: { ohca: true, ohcaRosc: 1, als: true, cc: 0 }, need: [{ c: ['91'], n: 1, als: true }],
    };
    const incDef = {
      id: 77011, k: 'sport', nm: '運動扭傷', addr: '和平一路5號', ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      left: 0, max: 140, rev: 1, pm: { cc: 2 }, need: [{ c: ['91'], n: 1 }],
    };
    const incLiab = {
      id: 77012, k: 'majortrauma', nm: 'OHCA 倒地', addr: '中華三路88號', ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      left: 0, max: 140, rev: 0, pm: { ohca: true, als: true, cc: 0 }, need: [{ c: ['91'], n: 1, als: true }],
    };
    const incNorm = {
      id: 77013, k: 'sport', nm: '運動扭傷', addr: '五福二路20號', ax: targetH.x, ay: targetH.y, x: targetH.x, y: targetH.y,
      left: 10, max: 140, rev: 1, pm: { cc: 2 }, need: [{ c: ['91'], n: 1 }],
    };
    // 暫時還原基礎科技以驗證普通分檔
    S.emsProto = { unlocked: { acls_recert: 1, epi_ohca: 1, amio_arr: 1 } };
    S.inc = [incExc, incDef, incLiab, incNorm];
    reindex();
    const rExc = emsEvaluateCase(incExc, 1);
    const rDef = emsEvaluateCase(incDef, 0);
    const rLiab = emsEvaluateCase(incLiab, 0);
    const rNorm = emsEvaluateCase(incNorm, 1);
    statsRecord(incExc, 1, 2);
    const histRec = S.stats.hist[0];
    const evalHtml = hqEmsEvalHTML();
    const evalOk =
      rExc.label === '優秀' &&
      rDef.label === '缺失' &&
      rLiab.label === '國賠' &&
      (rNorm.label === '普通' || rNorm.label === '良好') &&
      S.emsEval.counts.exc === 1 &&
      S.emsEval.counts.def === 1 &&
      S.emsEval.counts.liab === 1 &&
      histRec.emsGradeLabel === '優秀' &&
      evalHtml.includes('優秀') &&
      evalHtml.includes('良好') &&
      evalHtml.includes('普通') &&
      evalHtml.includes('缺失') &&
      evalHtml.includes('國賠');

    // 兩階段醫囑：首次核定為線上醫療指導（請示醫師：較慢、能力不足時失誤率降低），再升級為預立醫囑；
    // 到院前醫師制度及其後續項目單一層次
    S.money = 1e6;
    const tid = [...emsOlmcIds()].find((id) => emsProtoLv(id) === 0 && emsProtoStatus(id).state === 'available');
    const r1 = emsProtoUnlock(tid);
    const lv1 = emsProtoLv(tid), st1 = emsProtoStatus(tid).state;
    const rk = EMS_ORDER_RISK[tid] || [3, 60];
    const pOl = emsOrderErrP(tid, rk[1] - 30, false, true), pSo = emsOrderErrP(tid, rk[1] - 30, false, false);
    const pOkHi = emsOrderErrP(tid, rk[1] + 20, false, true) === emsOrderErrP(tid, rk[1] + 20, false, false);
    const r2 = emsProtoUnlock(tid);
    const twoOk =
      r1 === '' && lv1 === 1 && st1 === 'olmc' && pOl < pSo && pOkHi && r2 === '' && emsProtoLv(tid) === 2 &&
      !emsOlmcIds().has('prehosp_md') && !emsOlmcIds().has('ecpr') && emsOlmcIds().has('stemi_read');
    return {
      ok:
        twoOk &&
        emocOk &&
        defaultOk &&
        allNodesPresent &&
        prereqBlockedOk &&
        equipGateOk &&
        chainOk &&
        modalOk &&
        modalClosedOk &&
        gearUnifiedOk &&
        evalOk,
      emocOk,
      defaultOk,
      allNodesPresent,
      lineageOk,
      topoOk,
      prereqBlockedOk,
      equipGateOk,
      chainOk,
      modalOk,
      modalClosedOk,
      gearUnifiedOk,
      evalOk,
      twoOk,
      tid,
    };
  })()`);
})();
check(
  '11. 緊急救護科 Phase 2（EMOC 看板、擴充預立醫囑樹與線上醫療指導兩階段、救護車四項新裝備與硬體門檻、五等救護評價）',
  emsPhase2Check.ok,
  emsPhase2Check,
);

const hrCheck12 = (() => {
  const s3 = createAppSandbox({ seed: 41 });
  return s3.run(`(() => {
    const H = hrEnsure();
    const T0 = hrTotals();
    const seeded = H.st.length === S.nst && T0.auth > 0 && T0.staff === T0.auth;
    // 1) 出勤人力分級：清醒→喚醒→召回→不足
    const si = 0;
    const pump = S.units.find((u) => u.si === si && u.code === '11');
    H.st[si].staff = 30;
    hrDirty();
    const sh = hrShift(si);
    const others = S.units.filter((u) => u.si === si && u !== pump);
    for (const u of others) u.crew = 0;
    hrDirty();
    const t0 = hrCheck(pump, false);
    // 以其他車輛佔用人力，逼出喚醒／召回／不足
    const filler = others[0];
    const seat0 = HR_SEATS[filler.code];
    const tiers = [];
    for (const k of [sh.awake - 4 + 1, sh.on - 4 + 1]) {
      filler.crew = 1;
      HR_SEATS[filler.code] = Math.max(0, k);
      hrDirty();
      tiers.push(hrCheck(pump, false).tier);
    }
    // 平時不召回：當班不足即無法出勤；停休命令只能在災害時下達，返隊人員補位（tier 2），災害解除自動撤銷
    const noDisaster = hrStopOrder(1) === false && !H.stop;
    sdayS().cur = { id: 99, k: 'typhoon', lv: 0, t0: S.t, t1: S.t + 999, st: {}, prep: {} };
    const stopOn = hrStopOrder(1) && H.stop === 1 && hrShift(si).stopX > 0;
    hrDirty();
    tiers.push(hrCheck(pump, false).tier);
    sdayS().cur = null;
    hrStep(0.1);
    const stopOff = H.stop === 0;
    hrDirty();
    tiers.push(hrCheck(pump, false).tier);
    filler.crew = 0;
    const tierOk = t0.tier === 0 && tiers[0] === 1 && tiers[1] === 3 && tiers[2] === 2 && tiers[3] === 3 && noDisaster && stopOn && stopOff && !HR_REST[6];
    // send() 遇人力不足拒絕出勤
    const inc = { id: 88001, k: 'fire', nm: '測試', addr: 'x', ax: pump.x, ay: pump.y, x: pump.x + 30, y: pump.y, need: [], pm: {}, log: [] };
    S.inc.push(inc);
    reindex();
    filler.crew = 1;
    hrDirty();
    const refused = send(inc, pump) === false && /人力不足/.test(msg);
    filler.crew = 0;
    if (seat0 === undefined) delete HR_SEATS[filler.code];
    else HR_SEATS[filler.code] = seat0;
    hrDirty();
    // 2) 政策：勤二休一 20/4 當班人多、超勤費高、士氣目標低
    H.st[si].staff = H.st[si].auth;
    const on1 = hrTotals().on;
    const m1 = hrMoraleTarget().t;
    const ot1 = hrOtPerDay();
    hrSetPolicy('rot', 'd2');
    hrSetPolicy('rest', '4');
    const on2 = hrTotals().on;
    const m2 = hrMoraleTarget().t;
    const ot2 = hrOtPerDay();
    const face2 = hrCouncilFace();
    // 16/8：超勤領不滿（士氣扣在收入）但議會好交代；勤二休一 20/4：收入滿但過勞、議會觀感差
    hrSetPolicy('rot', 'd1');
    hrSetPolicy('rest', '8');
    const P1 = hrMoraleTarget().parts;
    const face1 = hrCouncilFace();
    hrSetPolicy('ot', 'comp');
    const faceC = hrCouncilFace();
    hrSetPolicy('ot', 'full');
    hrSetPolicy('rot', 'd2');
    hrSetPolicy('rest', '4');
    const P2 = hrMoraleTarget().parts;
    const otModelOk = P1.pay < 0 && P1.fat === 0 && P2.pay > 0 && P2.fat < -10 && face1 > 0 && face2 < 0 && faceC >= face1;
    const policyOk = on2 > on1 && ot2 > ot1 * 2 && m2 < m1 && /勤二休一/.test(msg) && otModelOk;
    // 3) 每日：支付超勤費、士氣下滑、低士氣離職、缺額招募與結訓分發
    const money0 = S.money = 50000;
    H.morale = 30;
    const staff0 = hrTotals().staff;
    hrDaily();
    const L = H.log[0];
    const dailyOk = L.ot > 0 && S.money < money0 && L.quit > 0 && hrTotals().staff < staff0 && L.hired > 0 && H.pipe.length > 0;
    const day0 = S.day;
    S.day = day0 + HR_TRAIN_DAYS;
    const before = hrTotals().staff;
    hrDaily();
    const arriveOk = H.log[0].arrived > 0 && hrTotals().staff > before - H.log[0].quit;
    // 4) 低士氣效應
    const effOk = hrErrMult() > 1 && hrCrashMult() > 1 && hrWorkMult() < 1;
    // 6) 議會員額審議：需求缺口依議會關係核准；關係惡劣刪減出缺
    for (let i = 0; i < S.nst; i++) H.st[i].auth = hrWant(i);
    H.st[1].auth = hrWant(1) - 10;
    H.req = 'need';
    hazEnsure();
    S.hz.rel.pol = 70;
    const c1 = hrCouncil();
    const fullOk = c1.asked === 10 && c1.approved === 10 && H.st[1].auth === hrWant(1);
    H.st[1].auth -= 10;
    S.hz.rel.pol = 50;
    const c2 = hrCouncil();
    const halfOk = c2.approved === 5;
    S.hz.rel.pol = 20;
    H.st[2].staff = H.st[2].auth - 10;
    H.pipe = [];
    const auth2 = H.st[2].auth;
    const c3 = hrCouncil();
    const cutOk = c3.approved === 0 && c3.cut > 0 && H.st[2].auth === auth2 - 3;
    const councilOk = fullOk && halfOk && cutOk;
    // 7) EMT-P 比例政策：送訓扣款、結訓後增加分隊 EMT-P
    S.money = 50000;
    hrSetPlan('emtp', 'p15');
    const tp0 = S.tp.reduce((a, b) => a + b, 0);
    const r1 = hrEmtpDaily();
    const sentOk = r1.sent === HR_EMTP_SEATS && H.tpPipe.length === HR_EMTP_SEATS;
    S.day += HR_EMTP_DAYS;
    const r2 = hrEmtpDaily();
    const emtpOk = sentOk && r2.grad === HR_EMTP_SEATS && S.tp.reduce((a, b) => a + b, 0) === tp0 + HR_EMTP_SEATS;
    // EMT-P 由分隊現員報考：受訓期間計入離開勤務
    H.tpPipe.push({ si: 3, day: S.day + 5 });
    const away3 = certAway(3);
    H.tpPipe.pop();
    const tpAwayOk = away3 === certAway(3) + 1;
    // 特搜擴編：一般分隊轉調（編制、現員各減一）→ NAP 訓練 → 編入特搜；NAP 持證＝特搜現員
    const us = hrUsarSts();
    const napBase = certCnt('nap', us[0]) === H.st[us[0]].staff && certCnt('nap', 0) === (us.includes(0) ? H.st[0].staff : 0);
    const tot0 = hrTotals();
    const usStaff0 = us.reduce((a, i) => a + H.st[i].staff, 0);
    hrSetPlan('usar', '1');
    const u1 = hrUsarDaily();
    const midT = hrTotals();
    S.day += HR_NAP_DAYS;
    const u2 = hrUsarDaily();
    const usStaff1 = us.reduce((a, i) => a + H.st[i].staff, 0);
    const usarOk = us.length === 2 && napBase && u1.sent === 2 && midT.staff === tot0.staff - 2 && midT.auth === tot0.auth - 2 && u2.grad === 2 && usStaff1 === usStaff0 + 2 && H.usarN === 2 && hrUsarFrac() > 0;
    hqTab = 'ems';
    hqEmsTab = 'ops';
    const emsHtml = hqEmsHTML();
    CERT_SEL = 'emtp';
    const trHtml = hqTrainHTML();
    CERT_SEL = 'nap';
    const napHtml = hqTrainHTML();
    const emtpUiOk = napHtml.includes('data-hrplan="usar:3"') && trHtml.includes('data-hrplan="emtp:p25"') && emsHtml.includes('data-hqtab="train"') && !emsHtml.includes('data-hire');
    // 5) 人事室分頁
    hqTab = 'hr';
    const html = hqHTML();
    const uiOk = html.includes('基層士氣') && html.includes('data-hrpol="rot:d1"') && html.includes('各分隊人力') && html.includes('data-hrplan="req:plus"') && emtpUiOk;
    return { ok: seeded && tierOk && refused && policyOk && dailyOk && arriveOk && effOk && uiOk && councilOk && emtpOk && tpAwayOk && usarOk,
      councilOk, c1, c2, c3, emtpOk, r1, r2, tpAwayOk, usarOk, napBase, u1, u2, otModelOk, P1, P2, face1, face2, faceC, noDisaster, stopOn, stopOff,
      seeded, tierOk, tiers, t0: t0.tier, refused, policyOk, dailyOk, arriveOk, effOk, uiOk };
  })()`);
})();
check(
  '12. 人事室（勤休制度、出勤人力分級、士氣、超勤加班費、離職與招募、議會員額審議、EMT-P 比例政策）',
  hrCheck12.ok,
  hrCheck12,
);

const fleetCheck13 = (() => {
  const s4 = createAppSandbox({ seed: 43 });
  return s4.run(`(() => {
    // 1) 收納系統：救護艙三階（塑膠玻璃收納格→快拆式裝備袋→裝備攜行箱），各車系皆有收納升級
    const stowNames = VEH_BODY.stow_ems.order.map((k) => VEH_BODY.stow_ems.tiers[k].n).join('>');
    const namesOk = stowNames === '塑膠玻璃收納格>快拆式裝備袋>裝備攜行箱';
    const allHave = Object.values(VEH_CLASSES).every((c) => c.noGrid || !!c.stowKey);
    const cfg = vehFactoryCfg('91', false);
    const g0 = vehGrid('91', cfg.body);
    cfg.body.stow_ems = 'case';
    const g2 = vehGrid('91', cfg.body);
    const ev = vehEval('91', cfg);
    // 裝滿全部救護器材：出廠格數放不下、攜行箱可以
    // 大傷巴士裝滿全部救護器材（各取最小規格）：出廠 6×4 放不下、攜行箱 7×5 可以
    const full = { body: vehFactoryCfg('95', false).body, items: [] };
    for (const sk of VEH_CLASSES['95'].itemKeys) {
      const tks = VEH_ITEMS[sk].order.filter((k) => k !== 'none' && vehTierAllowed('95', sk, k));
      if (!tks.length) continue;
      const area = (k) => VEH_ITEMS[sk].tiers[k].gw * VEH_ITEMS[sk].tiers[k].gh;
      const tk = tks.reduce((m, k) => (area(k) < area(m) ? k : m), tks[0]);
      full.items.push({ slot: sk, tier: tk, x: -1, y: -1, rot: 0 });
    }
    const packBase = vehAutoPack('95', full);
    full.body.stow_ems = 'case';
    const packCase = vehAutoPack('95', full);
    const evFull = vehEval('95', full);
    const stowOk = namesOk && allHave && g0.w === 5 && g0.h === 3 && g2.w === 6 && g2.h === 4 &&
      ev.gridW === 6 && ev.totalSlots === 24 && !packBase && packCase && !evFull.outOfBounds.length;
    // 2) 車況：開局依車號分歧、出勤磨耗、低車況故障、停駛不派遣
    fleetEnsure();
    const amb = S.units.find((u) => u.code === '91' && fleetCounted(u));
    const ensureOk = S.units.filter(fleetCounted).every((u) => u.cond >= 55 && u.cond <= 100);
    amb.cond = 60;
    fleetWear(amb);
    const wearOk = amb.cond === 59 && amb.runs === 1;
    amb.cond = 5;
    const stopOk = !fleetCanRun(amb) && fleetBreakP({ cond: 30 }) > 0 && fleetBreakP({ cond: 80 }) === 0 && fleetCrashMult(amb) > 1;
    // 3) 大修延役（效益遞減）、汰換新車
    S.money = 50000;
    const I1 = fleetOvhInfo(amb);
    fleetAct('ovh', amb.id);
    const ovh1 = amb.cond === I1.cap && amb.st === 'oos' && amb.oosReason === '大修延役';
    amb.st = 'idle';
    amb.cond = 5;
    const I2 = fleetOvhInfo(amb);
    const ovhOk = ovh1 && I2.cap < I1.cap;
    fleetAct('replace', amb.id);
    const replOk = amb.cond === 100 && amb.runs === 0 && amb.ovh === 0;
    amb.st = 'idle';
    amb.oosReason = '';
    // 4) 備用車：不派遣、不佔人力；同型車送修時自動頂替，修復後退回備用
    const si = amb.si;
    const r = addU(si, '91');
    fleetInit(r);
    fleetAct('rsv', r.id);
    hrDirty();
    const seatsBefore = hrStationSeats(si);
    const rsvOk = r.rsv === 1 && !fleetCanRun(r) && !hrCounted(r);
    amb.st = 'oos';
    amb.oosT = 50;
    amb.oosReason = '故障送修';
    fleetStep(1.1);
    const subOk = r.rsv === 2 && r.sub === amb.id && fleetCanRun(r);
    amb.st = 'idle';
    amb.oosReason = '';
    fleetStep(1.1);
    const backOk = r.rsv === 1;
    // 5) 每日維護費入帳、復歸鍵不能跳過送修
    const m0 = S.money;
    const cost = fleetDaily();
    const maintOk = cost > 0 && S.money === m0 - cost;
    amb.st = 'oos';
    amb.oosReason = '故障送修';
    const panelOk = !unitHTML(amb, false).includes('data-ret=') && unitHTML(amb, false).includes('data-flt="replace:');
    hqTab = 'rescue';
    hqRescTab = 'fleet';
    const hqOk = hqRescueHTML().includes('車隊車況');
    return { ok: stowOk && ensureOk && wearOk && stopOk && ovhOk && replOk && rsvOk && subOk && backOk && maintOk && panelOk && hqOk,
      stowOk, namesOk, allHave, packBase, packCase, ensureOk, wearOk, stopOk, ovhOk, replOk, rsvOk, subOk, backOk, maintOk, panelOk, hqOk, seatsBefore };
  })()`);
})();
check(
  '13. 車體收納系統（器材櫃擴充）與車隊生命週期（車況、故障、停駛、大修延役、汰換、備用車、維護費）',
  fleetCheck13.ok,
  fleetCheck13,
);

const certCheck14 = (() => {
  const s5 = createAppSandbox({ seed: 44 });
  return s5.run(`(() => {
    // 1) 七張畢業證照預設全員持有；證照總數涵蓋救災救護救助（含 NAP、POCUS 兩階）
    const inits = CERTS.filter((c) => c.init && c.pool !== 'tp').map((c) => c.id).sort().join(',');
    const initOk = inits === 'cdl,emt1,emt2,ff1,h470,life,r1' && certFrac('ff1', 0) === 1 && certFrac('cdl', 3) === 1;
    const listOk = CERTS.length >= 45 && !!CERT_BY.nap && !!CERT_BY.pocus1 && !!CERT_BY.pocus2 && CERT_BY.nap.pre.includes('r3');
    // 2) 開辦課程：扣開辦費、送訓（人員離開勤務）、結訓後持證比例上升、每日複訓費
    S.money = 1e6;
    const m0 = S.money;
    const lockMsg = certOpen('r3');
    const openErr = certOpen('ff2');
    const openOk = !openErr && certOpened('ff2') && S.money === m0 - CERT_BY.ff2.open && !!lockMsg;
    certSetTgt('ff2', 3);
    const on0 = hrShift(0).on;
    certDaily();
    const away = certAway(0);
    const awayOk = S.cert.pipe.length > 0 && hrShift(0).on <= on0;
    for (let d = 0; d < CERT_BY.ff2.days + 2; d++) { S.day++; certDaily(); }
    const gradOk = certCityFrac('ff2') > 0 && S.cert.last.grad >= 0;
    // 3) 證照影響作業：救助案件車輛救援證照比例提高作業倍率
    // 4) 醫囑樹：POCUS 中階節點需先開辦證照；TOR 位於醫囑樹末端
    const P = emsProtoEnsure();
    for (const pid of emsProtoNode('efast').prereqs) P.unlocked[pid] = 1;
    const gate = emsProtoStatus('efast');
    const gateMsg = emsProtoUnlock('efast');
    const gateOk = gate.state === 'locked' && gate.cert === 'pocus2' && /訓練中心/.test(gateMsg);
    certOpen('pocus1');
    certOpen('pocus2');
    const openGate = emsProtoStatus('efast').state === 'available';
    const tor = emsProtoNode('tor');
    const torOk = !!tor && tor.prereqs.includes('prehosp_md') && tor.cert === 'acls' && emsProtoNode('pocus_cert').cert === 'pocus1';
    // 5) 院際轉送由民護執行（無消防轉送案類）；急診滿床／無專科時低機率拒收，改送重度級醫院
    const iftGone = !KIND.ift;
    const realSnap0 = emsXSnap;
    const midIdx = HOSP.findIndex((h, i) => EMOC_HOSP_META[i] && EMOC_HOSP_META[i].tier !== 'heavy');
    emsXSnap = () => ({ hospitals: HOSP.map((h, i) => ({ idx: i, tier: EMOC_HOSP_META[i].tier, edPct: i === midIdx ? 100 : 50, resusAvail: i === midIdx ? 0 : 2 })) });
    const ra = S.units.find((u) => u.code === '91');
    // 救護車實際抵達該院的路口位置
    ra.hTo = midIdx;
    const rp = toHosp(ra).p;
    const at = rp[rp.length - 1];
    let refused = 0, redirTo = -1;
    for (let k = 0; k < 60 && !refused; k++) {
      ra.x = at[0]; ra.y = at[1]; ra.hTo = undefined; ra.hcrit = 1; ra.st = 'hosp';
      if (emsHospRefuse(ra)) { refused = 1; redirTo = ra.hTo; }
    }
    ra.x = at[0]; ra.y = at[1];
    const again = emsHospRefuse(ra);
    emsXSnap = realSnap0;
    const iftOk = iftGone && refused === 1 && EMOC_HOSP_META[redirTo].tier === 'heavy' && !again && emsXEnsure().ref >= 1;
    ra.hTo = undefined; ra.st = 'idle'; ra.path = [];
    // 5b) 證照修正：EMT-P 特考內含 PHTLS／ACLS／TECC／ETTC；ARFF、NAP 特考不抽調人力；PFA、NRP、CIT 在 EMT-2 之後；雲梯與駕駛不是證照
    S.tp[0] = 5;
    certDirty();
    const bundleOk = certCnt('acls', 0) === 5 && certCnt('ettc', 0) === 5 && certCnt('phtls', 0) >= 5 && certCnt('tecc', 0) >= 5 && certOpened('acls');
    const recOk = CERT_BY.arff.rec && CERT_BY.nap.usar && CERT_BY.emtp.rec && !CERT_BY.dro && !CERT_BY.aer;
    const preOk = ['pfa', 'nrp', 'cit'].every((id) => CERT_BY[id].pre.join() === 'emt2' && CERT_BY[id].col === 2) && CERT_BY.pfa.n === 'PFA';
    S.hr.tpPipe.push({ si: 0, day: S.day + 5 });
    // EMT-P 由分隊現員報考：受訓期間離開勤務；ARFF（民航局特考）不抽調
    const tpAwayOk = certAway(0) === S.cert.pipe.filter((p) => p.si === 0 && !p.rec).length + 1;
    S.hr.tpPipe.pop();
    // 5c) 民意輿情：逾時扣分、OHCA 救回加分；議會關係往民意回歸
    const P0 = pubEnsure();
    P0.spk = 0;
    P0.v = 60;
    pubOnCase('timeout', { k: 'ems', pm: {}, left: 0, max: 100 }, 10);
    const pubDown = pubGet() < 60;
    const pv0 = pubGet();
    pubOnCase('close', { k: 'ems', pm: { ohcaRosc: 1 }, left: 50, max: 100 }, 0);
    const pubUp = pubGet() > pv0;
    // 議會觀感歸零（勤一休一 20/4 全額給付：帳面超勤 30 小時）
    hrSetPolicy('rest', '4');
    const face0 = hrCouncilFace() === 0;
    P0.v = 80;
    hazEnsure().rel.pol = 50;
    hazRelDaily();
    const polUp = S.hz.rel.pol === 53; // 差距 30 → 每日拉近一成
    P0.v = 20;
    hazRelDaily();
    const polDown = S.hz.rel.pol === 50;
    S.hz.rel.pol = 60;
    P0.v = 59;
    hazRelDaily();
    const polMin1 = S.hz.rel.pol === 59;
    hrSetPolicy('rest', '8');
    const facePull = hrCouncilFace() > 0;
    // 5d) 民意不一定尊重專業：窗口火煙未過渡射水、臨窗呼救、休息組過多、重大案件未開聯訪處（謠言）
    hazEnsure().rel.med = 50;
    P0.v = 60;
    const cells = [{ h: 0.5, s: 0.6 }, { h: 0, s: 0 }];
    const fB = { L: { N: [{ c: 0, wins: ['n'] }] }, bf: 0, F: 2, W: 1, cells, sq: [{ task: 'idle' }], civs: [{ state: 'window' }], st: {} };
    const fInc = { id: 77001, k: 'mci', pm: {} };
    for (let i = 0; i < 70; i++) pubTacStep(fInc, fB, 1);
    const winHit = fB.pubT.nWin === 1 && fB.civs[0].pubHit === 1 && pubGet() < 60;
    fB.sq[0].task = 'trans';
    const nw = fB.pubT.nWin;
    for (let i = 0; i < 70; i++) pubTacStep(fInc, fB, 1);
    const transOk = fB.pubT.nWin === nw;
    const rumOk = fB.pubT.nRum >= 1 && S.hz.rel.med < 50 && /謠言/.test(fB.ev.map((e) => e.s).join());
    const med1 = S.hz.rel.med;
    const fB2 = { L: { N: [] }, bf: 0, F: 1, W: 1, cells: [{ h: 0, s: 0 }], sq: [{ task: 'idle' }], st: { media: 1 } };
    for (let i = 0; i < 200; i++) pubTacStep(fInc, fB2, 1);
    const mediaOk = !fB2.pubT.nRum && S.hz.rel.med === med1;
    // 媒體放大：關係差時壞消息放大；發言人政策減輕
    S.hz.rel.med = 20;
    P0.v = 60;
    pubAdd(-1, 't');
    const bad = 60 - pubGet();
    S.hz.rel.med = 80;
    P0.v = 60;
    pubAdd(-1, 't');
    const good = 60 - pubGet();
    pubSetSpk('1');
    P0.v = 60;
    pubAdd(-1, 't');
    const spk = 60 - pubGet();
    pubSetSpk('0');
    // 期待落差：民意高時加分遞減
    P0.v = 95;
    pubAdd(1, 't');
    const hiGain = pubGet() - 95;
    const ampOk = bad > 1.2 && good < 0.8 && spk < good && hiGain < 0.2;
    // 轉報動保處／認定非緊急：約三成五機率扣民意
    P0.v = 60;
    for (let i = 0; i < 40; i++) pubOnRefer(i % 2 ? 'animal' : 'nonemg');
    const referOk = pubGet() < 60 && pubGet() > 60 - 40 * 0.5;
    const secHtml = (hqTab = 'sec', hqHTML());
    // 5e) 輿情是民意的可見版本：現場畫面被轉傳時社群出現負面貼文
    opinionViral('win', { addr: '測試路1號', nm: '火警' });
    const virOk = opinionComments().some((c) => c.mood === 'neg' && /射水|灑水/.test(c.text));
    // 5f) 評鑑 → 議會交代、預算 × 議會審議係數
    S.hz.rel.pol = 100;
    const bHi = econDailyBudget(10, 100, S.nst);
    S.hz.rel.pol = 0;
    const bLo = econDailyBudget(10, 100, S.nst);
    S.hz.rel.pol = 50;
    const polBudOk = bHi.polFac.toFixed(2) === '1.20' && bLo.polFac.toFixed(2) === '0.80' && bHi.gross > bLo.gross;
    const rep0 = S.rep;
    S.rep = 300;
    const fHi = hazRepFace();
    S.rep = 40;
    const fLo = hazRepFace();
    S.rep = rep0;
    const repFaceOk = fHi === 5 && fLo < 0;
    // 5g) 人事負擔：超出市府補助基準的現員每人每日負擔
    const Hh = hrEnsure();
    const bz0 = hrBurden();
    Hh.st[0].staff += 10;
    const bz1 = hrBurden();
    Hh.st[0].staff -= 10;
    const burdenOk = bz1 - bz0 === Math.round(10 * HR_STAFF_DAY) || (bz0 === 0 && bz1 === Math.round(Math.max(0, hrTotals().staff + 10 - Hh.base) * HR_STAFF_DAY));
    // 5h) 證照效期屆滿：一次付清全體持證者複訓費；付不出則三成失效
    const Cc = certEnsure();
    Cc.open.r2 = 1;
    Cc.tgt.r2 = 2;
    Cc.cnt.r2 = [10];
    Cc.due.r2 = S.day;
    S.money = 100000;
    const fee = certRefreshFee('r2');
    const mny0 = S.money;
    certDaily();
    const paidOk = fee > 0 && Cc.due.r2 === S.day + CERT_BY.r2.renew && S.cert.last.refresh === fee && mny0 - S.money >= fee;
    Cc.due.r2 = S.day;
    Cc.tgt.r2 = 0;
    const c0 = Cc.cnt.r2[0];
    certDaily();
    const lapseOk = Math.abs(Cc.cnt.r2[0] - c0 * 0.7) < 0.01 && Cc.due.r2 === S.day + 7;
    // 士氣事件：殉職重扣、每日消退，計入士氣目標；分隊越多預算上限越高
    const He = hrEnsure();
    He.ev = 0;
    He.evLog = [];
    const tA = hrMoraleTarget().t;
    hrMoraleEv(-8, '同袍殉職');
    const tB = hrMoraleTarget().t;
    hrMoraleEv(20, 'x');
    const evClamp = He.ev === 10;
    He.ev = -8;
    hrDaily();
    const evDecay = Math.abs(He.ev - -6.8) < 0.01;
    He.ev = 0;
    const evOk = tA - tB === 8 && evClamp && evDecay && He.evLog.some((e) => e.why === '同袍殉職') && typeof hrMoraleTarget().parts.pub === 'number';
    const capOk = econBudgetCap(SPOT.length) === ECON.dailyBudgetCap + (SPOT.length - NST0) * ECON.capPerSt && econBudgetCap(NST0) === ECON.dailyBudgetCap;
    const econOk = virOk && polBudOk && repFaceOk && burdenOk && paidOk && lapseOk && evOk && capOk;
    const pub2Ok = winHit && transOk && rumOk && mediaOk && ampOk && referOk && secHtml.includes('data-pubspk="1"') && econOk;
    const pubOk = pubDown && pubUp && polUp && polDown && polMin1 && face0 && facePull && pub2Ok;
    // 6) 急診壓床延誤：急診滿床時交接變久，分流協調員減半
    const realSnap = emsXSnap;
    emsXSnap = () => ({ hospitals: HOSP.map(() => ({ edPct: 100, resusAvail: 0 })) });
    const amb = S.units.find((u) => u.code === '91') || S.units.find((u) => u.cls === '救護');
    const H0 = HOSP[0];
    amb.x = H0.p[0]; amb.y = H0.p[1]; amb.inc = null;
    const w1 = emsHandoverWait(amb);
    emsXSet('coord');
    const w2 = emsHandoverWait(amb);
    emsXSet('coord');
    emsXSnap = realSnap;
    const handOk = w1 > 9 && w2 < w1 && w2 > 9;
    // 7) 心理負荷：OHCA 未恢復累積壓力、超過 30 拉低士氣、心理支持方案加速消化
    const X = emsXEnsure();
    X.stress = 10;
    emsStressOnClose({ k: 'ems', pm: { ohca: 1, dead: 1 } });
    const stOk = X.stress > 10;
    X.stress = 70;
    const morOk = emsStressMor() > 0 && hrMoraleTarget().parts.psy < 0;
    emsXSet('psy', 'pro');
    const s1 = X.stress;
    emsXDaily();
    const psyOk = X.psy === 'pro' && s1 - X.stress >= 7;
    // 8) 介面：訓練中心（證照科技樹）、會計人事室合併（心理支持、民意）、EMOC 協調員
    CERT_SEL = 'nap';
    tcOpen();
    const ui1 = schoolHTML();
    hqTab = 'hr';
    const ui2 = hqHTML();
    const ui3 = hqEmocHTML();
    const tabsOk = HQ_TABS.some((t) => t[2] === '會計人事室') && !HQ_TABS.some((t) => t[0] === 'hr' || t[0] === 'train');
    const uiOk = tabsOk && sel === SCHOOL_ID && /NAP/.test(ui1) && ui1.includes('data-cert="sel:ff2"') && ui1.includes('INSARAG') && ui1.includes('data-tctab="lv"') &&
      ui2.includes('data-emsx="psy:pro"') && ui2.includes('民意輿情') && ui2.includes('data-hqtab="acct:acct"') && ui3.includes('data-emsx="coord:1"');
    return { ok: initOk && listOk && openOk && awayOk && gradOk && gateOk && openGate && torOk && iftOk && bundleOk && recOk && preOk && tpAwayOk && pubOk && handOk && stOk && morOk && psyOk && uiOk,
      initOk, inits, listOk, n: CERTS.length, openOk, openErr, awayOk, away, gradOk, gateOk, gate, openGate, torOk, iftOk, refused, bundleOk, recOk, preOk, tpAwayOk, pubOk, pubDown, pubUp, polUp, polDown, winHit, transOk, rumOk, mediaOk, ampOk, referOk, virOk, polBudOk, repFaceOk, burdenOk, paidOk, lapseOk, evOk, capOk, fee, bad, good, spk, hiGain, handOk, w1, w2, stOk, morOk, psyOk, uiOk, tabsOk };
  })()`);
})();
check(
  '14. 訓練中心證照科技樹（七張畢業證照、送訓與特考、EMT-P 內含證照、持證比例、POCUS 醫囑門檻、TOR）、醫院拒收改送、急診壓床、心理負荷、民意輿情與議會回歸、會計人事室',
  certCheck14.ok,
  certCheck14,
);

console.log(failCount ? `${failCount} 項失敗（通過 ${passCount} 項）` : `全部 ${passCount} 項互動回歸測試通過`);
process.exit(failCount ? 1 : 0);
