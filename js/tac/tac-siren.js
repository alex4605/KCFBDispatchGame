// 戰術指揮：警笛音效（Web Audio 即時合成，不需音檔）
// 只在戰術畫面中聽得到：前往本案的車輛越接近現場聲音越大，到場（進入現場）即關閉；多台同時趕到時各自發聲、互相重疊
//  救護車 Hi-Lo（高低兩音交替）、消防車輛 Wail（長音緩慢升降）、警察車輛 Yelp（快速急促升降）
'use strict';
const SIREN_KEY = 'kcfb.siren';
const SIREN_R = 32; // 剩餘路程（格）小於此值才聽得到
const SIREN_MAXV = 8; // 同時發聲上限（取最近的幾台）
const SIREN_POL_T = 20; // RTF 警力增援倒數最後幾秒開始聽得到
// 各警笛型式：方波／三角波混合載波、中心頻率、偏移幅度、調變波形／頻率、低通濾波截止頻率
// - 救護車 Hi-Lo：非對稱節奏 高音 0.20s（1180～1250 Hz）／低音 0.32s（780～850 Hz）（中心 1015 ± 200 Hz，單車微調 ±30 Hz，週期 0.52s）
// - 消防車 Wail：630～1470 Hz 緩慢升降（0.22 Hz）
// - 警車 Yelp：650～1450 Hz（中心 1050 ± 400 Hz），每秒 3.5 次快速升降
const SIREN_TYPE = {
  hilo: {
    wave: 'square',
    wave2: 'triangle',
    mix: [0.55, 0.45],
    f: 1015,
    spread: 10,
    lfo: 'pulse',
    hiDur: 0.2,
    loDur: 0.32,
    lf: +(1 / 0.52).toFixed(4),
    lfSpread: 0.025,
    dev: 200,
    cut: 2200,
    q: 1.0,
  },
  wail: {
    wave: 'square',
    wave2: 'triangle',
    mix: [0.55, 0.45],
    f: 1050,
    spread: 4,
    lfo: 'triangle',
    lf: 0.22,
    lfSpread: 0.03,
    dev: 420,
    cut: 2400,
    q: 1.0,
  },
  yelp: {
    wave: 'square',
    wave2: 'triangle',
    mix: [0.55, 0.45],
    f: 1050,
    spread: 4,
    lfo: 'triangle',
    lf: 3.5,
    lfSpread: 0.015,
    dev: 400,
    cut: 2600,
    q: 1.1,
  },
};
const SIREN = {
  ctx: null,
  master: null,
  v: new Map(),
  on: (() => {
    try {
      return localStorage.getItem(SIREN_KEY) !== '0';
    } catch {
      return true;
    }
  })(),
};
function sirenToggle() {
  SIREN.on = !SIREN.on;
  try {
    localStorage.setItem(SIREN_KEY, SIREN.on ? '1' : '0');
  } catch {}
  if (!SIREN.on) sirenStopAll();
}
function sirenSyncGain() {
  if (SIREN.master && SIREN.ctx) {
    const vol = typeof SFX !== 'undefined' ? SFX.vol : 0.7;
    SIREN.master.gain.setTargetAtTime(0.07 * vol, SIREN.ctx.currentTime, 0.05);
  }
}
function sirenCtx() {
  if (SIREN.ctx) return SIREN.ctx;
  const shared = typeof sfxCtx === 'function' ? sfxCtx() : null;
  const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!shared && !AC) return null;
  try {
    SIREN.ctx = shared || new AC();
    SIREN.master = SIREN.ctx.createGain();
    SIREN.master.gain.value = 0.07 * (typeof SFX !== 'undefined' ? SFX.vol : 0.7);
    SIREN.master.connect(SIREN.ctx.destination);
  } catch {
    SIREN.ctx = null;
  }
  return SIREN.ctx;
}
// 瀏覽器要求使用者互動後才能出聲：第一次點擊時喚醒
document.addEventListener('pointerdown', () => {
  if (SIREN.ctx && SIREN.ctx.state === 'suspended') SIREN.ctx.resume().catch(() => {});
});
/** 建立非對稱 Hi-Lo 週期脈衝調變源（高音 hiDur 秒 +1、低音 loDur 秒 -1，附 4ms 柔化切換避免爆音） */
function sirenPulseLfo(ac, hiDur, loDur, rateMul) {
  const period = hiDur + loDur;
  const sr = ac.sampleRate || 44100;
  const len = Math.max(64, Math.round(sr * period));
  const hiN = Math.round(len * (hiDur / period));
  const edge = Math.max(2, Math.min(Math.floor(hiN / 4), Math.round(sr * 0.004)));
  const buf = ac.createBuffer(1, len, sr);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    if (i < hiN - edge) ch[i] = 1;
    else if (i < hiN) ch[i] = 1 - (2 * (i - (hiN - edge))) / edge;
    else if (i < len - edge) ch[i] = -1;
    else ch[i] = -1 + (2 * (i - (len - edge))) / edge;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.playbackRate.value = rateMul;
  return src;
}
function sirenVoice(ty, seed) {
  const ac = sirenCtx();
  if (!ac) return null;
  const P = SIREN_TYPE[ty];
  const osc = ac.createOscillator(),
    osc2 = ac.createOscillator(),
    g1 = ac.createGain(),
    g2 = ac.createGain(),
    dev = ac.createGain(),
    lp = ac.createBiquadFilter(),
    g = ac.createGain(),
    pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
  const f0 = P.f + ((seed % 7) - 3) * (P.spread || 4); // 每台車略為錯開頻率，重疊時不會互相抵消
  osc.type = P.wave;
  osc.frequency.value = f0;
  osc2.type = P.wave2 || 'triangle';
  osc2.frequency.value = f0;
  const mix = P.mix || [0.55, 0.45];
  g1.gain.value = mix[0];
  g2.gain.value = mix[1];
  const rateMul = 1 + ((seed % 5) - 2) * (P.lfSpread || 0.03);
  /** @type {OscillatorNode | AudioBufferSourceNode} */
  let lfo;
  if (P.lfo === 'pulse' && P.hiDur && P.loDur) {
    lfo = sirenPulseLfo(ac, P.hiDur, P.loDur, rateMul);
  } else {
    const lo = ac.createOscillator();
    lo.type = /** @type {OscillatorType} */ (P.lfo);
    lo.frequency.value = P.lf * rateMul;
    lfo = lo;
  }
  dev.gain.value = P.dev;
  lfo.connect(dev);
  dev.connect(osc.frequency);
  dev.connect(osc2.frequency);
  lp.type = 'lowpass';
  lp.frequency.value = P.cut;
  lp.Q.value = P.q || 1.0;
  g.gain.value = 0;
  osc.connect(g1);
  osc2.connect(g2);
  g1.connect(lp);
  g2.connect(lp);
  lp.connect(g);
  if (pan) {
    pan.pan.value = ((seed % 9) - 4) / 6;
    g.connect(pan);
    pan.connect(SIREN.master);
  } else g.connect(SIREN.master);
  osc.start();
  osc2.start();
  lfo.start();
  return { osc, osc2, lfo, g, ty };
}
function sirenKill(k, o) {
  const ac = SIREN.ctx;
  if (!ac) {
    SIREN.v.delete(k);
    return;
  }
  o.g.gain.setTargetAtTime(0, ac.currentTime, 0.06);
  const t = ac.currentTime + 0.4;
  try {
    o.osc.stop(t);
    if (o.osc2) o.osc2.stop(t);
    o.lfo.stop(t);
  } catch {}
  SIREN.v.delete(k);
}
function sirenStopAll() {
  for (const [k, o] of [...SIREN.v]) sirenKill(k, o);
}
// 本案需要發聲的車輛：[key, 型式, 音量 0～1, 種子]
function sirenWanted(inc) {
  const out = [];
  for (const u of S.units) {
    if (u.inc !== inc.id || u.st !== 'go' || !u.path) continue;
    const d = u.path.length;
    if (d >= SIREN_R) continue;
    const v = Math.pow(1 - d / SIREN_R, 2);
    out.push(['u' + u.id, isAmb(u) ? 'hilo' : 'wail', v, u.id | 0]);
  }
  // 非 RTF（含一般警戒／交管／DOA 與精神急症）支援警力：倒數最後 20 秒由遠而近的警車 Yelp 警笛聲
  if (inc.pol === 1 && inc.polT > 0 && inc.polT < SIREN_POL_T) {
    out.push(['pol-' + inc.id, 'yelp', Math.pow(1 - inc.polT / SIREN_POL_T, 2), (inc.id | 0) + 7]);
  }
  // RTF 警力增援：同時在路上的 1～3 組警力凡進入倒數 20 秒內各自發出由遠而近的 Yelp 警笛聲
  for (const B of inc.tacS || [inc.tac]) {
    const R = B && B.rtf;
    if (!R || R.pol.length >= R.maxPol || R.cleared) continue;
    if (R.mode === 'psych' && inc.pol < 2) continue;
    const secI = B.sec ? B.sec.i : 0;
    if (Array.isArray(R.polQ) && R.polQ.length) {
      for (const e of R.polQ) {
        if (!(e.eta > 0) || e.eta >= SIREN_POL_T) continue;
        out.push(['pq' + secI + '-' + e.id, 'yelp', Math.pow(1 - e.eta / SIREN_POL_T, 2), (e.id | 0) + 3]);
      }
    } else if (R.nextPolT > 0 && R.nextPolT < SIREN_POL_T) {
      out.push(['p' + secI + '-' + R.pol.length, 'yelp', Math.pow(1 - R.nextPolT / SIREN_POL_T, 2), R.pol.length + 3]);
    }
  }
  return out.sort((a, b) => b[2] - a[2]).slice(0, SIREN_MAXV);
}
// 每畫格呼叫：依戰術畫面狀態增減聲部並平滑調整音量
function sirenTick() {
  const inc = TAC.open ? S.inc.find((i) => i.id === TAC.id) : null;
  const live =
    SIREN.on &&
    (typeof SFX === 'undefined' || SFX.on) &&
    inc &&
    !paused &&
    !(typeof mgmtHeld === 'function' && mgmtHeld());
  if (!live) {
    if (SIREN.v.size) sirenStopAll();
    return;
  }
  const want = sirenWanted(inc);
  if (!want.length && !SIREN.v.size) return;
  const ac = sirenCtx();
  if (!ac) return;
  const keep = new Set();
  for (const [k, ty, v, seed] of want) {
    let o = SIREN.v.get(k);
    if (!o) {
      o = sirenVoice(ty, seed);
      if (!o) continue;
      SIREN.v.set(k, o);
    }
    keep.add(k);
    o.g.gain.setTargetAtTime(0.08 + v * 0.92, ac.currentTime, 0.25);
  }
  for (const [k, o] of [...SIREN.v]) if (!keep.has(k)) sirenKill(k, o);
}
