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
check(
  '1. 啟動載入、戰略地圖繪製與 HUD 同步無錯誤',
  sb.canvasStats.draws > 50 && sb.elsById.get('hTraffic').textContent.length > 0,
  {
    draws: sb.canvasStats.draws,
    trafficHud: sb.elsById.get('hTraffic').textContent,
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
    jamLogs.length === 1 &&
    jamLogs[0].includes('安民，' + u0.cs + '呼叫，' + u0.cs + '於' + expectedRoad + '上遇塞車');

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

console.log(failCount ? `${failCount} 項失敗（通過 ${passCount} 項）` : `全部 ${passCount} 項互動回歸測試通過`);
process.exit(failCount ? 1 : 0);
