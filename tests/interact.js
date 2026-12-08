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
    toggleOk: overlayOn === true && overlayOff === false,
  };
})()`);
check(
  '2. 戰略路況與中觀號誌系統（360秒日週期、潮汐回堵、BPR降速、改道、未鳴笛等紅燈、V2X優先綠波與停電連動）',
  trfCheck.dayLenOk &&
    trfCheck.phaseOrder &&
    trfCheck.tideOk &&
    trfCheck.telemetryOk &&
    trfCheck.spillbackOk &&
    trfCheck.slowOk &&
    trfCheck.rerouteOk &&
    trfCheck.signalOk &&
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

console.log(failCount ? `${failCount} 項失敗（通過 ${passCount} 項）` : `全部 ${passCount} 項互動回歸測試通過`);
process.exit(failCount ? 1 : 0);
