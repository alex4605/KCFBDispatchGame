// 指揮中心與戰術音效系統（Web Audio 即時合成，零外掛音檔）
// 119 進線提示音、重大事件警報（MAYDAY／閃燃／爆燃／結構／衝突昇階）、無線電重要節點短音，並與警笛（tac-siren.js）共用音量與主開關
'use strict';
const SFX_KEY = 'kcfb.sfx';
/** @type {{on:boolean, vol:number, call:boolean, alert:boolean, radio:boolean, ctx:AudioContext|null, cd:Record<string,number>, unlocked:boolean}} */
const SFX = {
  on: true,
  vol: 0.7,
  call: true,
  alert: true,
  radio: true,
  ctx: null,
  cd: {},
  unlocked: false,
};
(function sfxLoad() {
  try {
    const raw = localStorage.getItem(SFX_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d && typeof d === 'object') {
      if (typeof d.on === 'boolean') SFX.on = d.on;
      if (typeof d.vol === 'number' && Number.isFinite(d.vol)) SFX.vol = Math.max(0.1, Math.min(1, d.vol));
      if (typeof d.call === 'boolean') SFX.call = d.call;
      if (typeof d.alert === 'boolean') SFX.alert = d.alert;
      if (typeof d.radio === 'boolean') SFX.radio = d.radio;
    }
  } catch {}
})();

function sfxSave() {
  try {
    localStorage.setItem(
      SFX_KEY,
      JSON.stringify({ on: SFX.on, vol: +SFX.vol.toFixed(2), call: SFX.call, alert: SFX.alert, radio: SFX.radio }),
    );
  } catch {}
}

function sfxCtx() {
  if (SFX.ctx) return SFX.ctx;
  const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!AC) return null;
  try {
    SFX.ctx = new AC();
  } catch {
    SFX.ctx = null;
  }
  return SFX.ctx;
}

function sfxUnlock() {
  SFX.unlocked = true;
  if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume().catch(() => {});
}
document.addEventListener('pointerdown', sfxUnlock);
document.addEventListener('keydown', sfxUnlock);

function sfxReady(ch, cdMs, cdKey) {
  if (!SFX.on || !SFX.unlocked) return null;
  if (ch && !SFX[ch]) return null;
  const now = performance.now();
  const k = cdKey || ch || 'all';
  if (cdMs && now - (SFX.cd[k] || 0) < cdMs) return null;
  const ac = sfxCtx();
  if (!ac || ac.state === 'suspended') return null;
  SFX.cd[k] = now;
  return ac;
}

/** 播放一組短合成音符：notes 為 [startSec, durSec, freqHz, endFreqHz?, wave?, gainMult?] */
function sfxSeq(ac, notes, baseGain) {
  const t0 = ac.currentTime + 0.008;
  const master = ac.createGain();
  master.gain.value = (baseGain || 0.14) * SFX.vol;
  master.connect(ac.destination);
  for (const n of notes) {
    const st = t0 + n[0],
      dur = n[1],
      f0 = n[2],
      f1 = n[3] || f0,
      wave = /** @type {OscillatorType} */ (n[4] || 'sine'),
      gm = n[5] || 1;
    const osc = ac.createOscillator(),
      g = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, st);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, st + dur);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.linearRampToValueAtTime(gm, st + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(st);
    osc.stop(st + dur + 0.02);
  }
}

/** 119 新進線提示音（依火警／重大案件／一般勤務區分音色） */
function sfxCall(lv, cat) {
  const ac = sfxReady('call', 1500);
  if (!ac) return;
  if (lv >= 3 || cat === '重大') {
    // 重大案件／特殊日進線：急促三音指揮台警報
    sfxSeq(
      ac,
      [
        [0, 0.11, 784, 784, 'triangle', 1],
        [0.12, 0.11, 988, 988, 'triangle', 1],
        [0.24, 0.22, 1175, 1175, 'triangle', 1.05],
      ],
      0.13,
    );
  } else if (cat === '火警') {
    // 火警進線：明亮雙音警鐘感
    sfxSeq(
      ac,
      [
        [0, 0.13, 659, 659, 'triangle', 0.95],
        [0.14, 0.2, 880, 880, 'triangle', 1],
      ],
      0.12,
    );
  } else {
    // 救護／救助／一般進線：柔和雙音 CAD 提示
    sfxSeq(
      ac,
      [
        [0, 0.09, 698, 698, 'sine', 0.85],
        [0.1, 0.14, 880, 880, 'sine', 0.78],
      ],
      0.1,
    );
  }
}

/** 重大事件警報音（danger: MAYDAY／閃燃／爆燃／崩塌／衝突昇階；warn: 一般警示） */
function sfxAlert(kind) {
  const ac = sfxReady('alert', 1800);
  if (!ac) return;
  if (kind === 'danger') {
    sfxSeq(
      ac,
      [
        [0, 0.1, 960, 740, 'sawtooth', 0.72],
        [0.13, 0.1, 960, 740, 'sawtooth', 0.72],
        [0.26, 0.16, 960, 680, 'sawtooth', 0.78],
      ],
      0.11,
    );
  } else {
    sfxSeq(
      ac,
      [
        [0, 0.1, 760, 760, 'triangle', 0.8],
        [0.13, 0.14, 620, 620, 'triangle', 0.75],
      ],
      0.1,
    );
  }
}

/** 無線電重要節點短音（prio=1 里程碑雙響，prio=0 輕微通話提示） */
function sfxRadio(prio) {
  const ac = sfxReady('radio', prio ? 1200 : 3600);
  if (!ac) return;
  if (prio) {
    sfxSeq(
      ac,
      [
        [0, 0.045, 1046, 1046, 'sine', 0.7],
        [0.06, 0.07, 1318, 1318, 'sine', 0.8],
      ],
      0.08,
    );
  } else {
    sfxSeq(ac, [[0, 0.032, 1240, 1180, 'sine', 0.55]], 0.065);
  }
}

/** 救命器「咕－啾啾」聲學規格（整體長度約 0.365 秒，落在 0.35～0.5 秒內） */
const SFX_PASSKEY_SPEC = {
  bloop: { start: 0.0, dur: 0.08, f0: 350, f1: 650, atk: 0.006 },
  gap1: 0.065,
  chirp1: { start: 0.145, dur: 0.065, f0: 1620, f1: 1920, atk: 0.005 },
  gap2: 0.05,
  chirp2: { start: 0.26, dur: 0.07, f0: 1760, f1: 2100, atk: 0.005 },
  totalDur: 0.365,
};

/** 交 PASSKEY／SCBA 救命器開機自檢初始化聲（「咕－啾啾」） */
function sfxPasskey() {
  const ac = sfxReady('radio', 550, 'passkey');
  if (!ac) return;
  const S0 = SFX_PASSKEY_SPEC;
  const t0 = ac.currentTime + 0.008;
  const master = ac.createGain();
  master.gain.value = 0.135 * SFX.vol;
  master.connect(ac.destination);

  // 低通濾波器柔化方波毛邊，保留清脆壓電蜂鳴質感而不刺耳
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2800;
  lp.Q.value = 0.8;
  lp.connect(master);

  const playTone = (seg, wave, gainPeak, dest) => {
    const st = t0 + seg.start;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(seg.f0, st);
    osc.frequency.exponentialRampToValueAtTime(seg.f1, st + seg.dur);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.linearRampToValueAtTime(gainPeak, st + seg.atk);
    g.gain.exponentialRampToValueAtTime(0.0001, st + seg.dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(st);
    osc.stop(st + seg.dur + 0.02);
  };

  // 「咕」：60～100 ms、350→650 Hz 快速滑升 bubble bloop（快速 Attack 與 Decay）
  playTone(S0.bloop, 'sine', 0.92, master);
  playTone(S0.bloop, 'triangle', 0.24, lp);

  // 「啾啾」：間隔 50～80 ms 後兩聲緊湊高頻短音（間隔 40～60 ms，1400～2200 Hz 微上揚）
  playTone(S0.chirp1, 'sine', 0.82, master);
  playTone(S0.chirp1, 'square', 0.18, lp);
  playTone(S0.chirp2, 'sine', 0.88, master);
  playTone(S0.chirp2, 'square', 0.2, lp);
}

/** 下達指令／派遣時的無線電拍馬音（MDC-1200 FSK 資料脈衝＋話權短音） */
function sfxPtt(kind) {
  const ac = sfxReady('radio', 240, 'ptt');
  if (!ac) return;
  const t0 = ac.currentTime + 0.005;
  const master = ac.createGain();
  master.gain.value = 0.115 * SFX.vol;
  master.connect(ac.destination);

  // 1) MDC-1200 1200/1800Hz FSK 拍馬資料脈衝（經帶通濾波模擬無線電窄頻語音通道）
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1520;
  bp.Q.value = 1.35;
  bp.connect(master);

  const bits =
    kind === 'disp'
      ? [1200, 1800, 1200, 1800, 1800, 1200, 1800, 1200, 1800]
      : [1800, 1200, 1800, 1200, 1200, 1800, 1200, 1800];
  const chip = 0.0095;
  const osc = ac.createOscillator();
  const og = ac.createGain();
  osc.type = 'square';
  for (let i = 0; i < bits.length; i++) osc.frequency.setValueAtTime(bits[i], t0 + i * chip);
  const burstEnd = t0 + bits.length * chip;
  og.gain.setValueAtTime(0.0001, t0);
  og.gain.linearRampToValueAtTime(0.62, t0 + 0.004);
  og.gain.setValueAtTime(0.62, burstEnd - 0.006);
  og.gain.exponentialRampToValueAtTime(0.0001, burstEnd + 0.006);
  osc.connect(og);
  og.connect(bp);
  osc.start(t0);
  osc.stop(burstEnd + 0.015);

  // 2) 短促話筒按下靜噪尾音（固定種子雜訊緩衝）
  const nLen = Math.max(128, Math.floor(ac.sampleRate * 0.024));
  const buf = ac.createBuffer(1, nLen, ac.sampleRate);
  const ch = buf.getChannelData(0);
  let seed = kind === 'disp' ? 1337 : 4242;
  for (let i = 0; i < nLen; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    ch[i] = ((seed / 0xffffffff) * 2 - 1) * (1 - i / nLen);
  }
  const nSrc = ac.createBufferSource();
  nSrc.buffer = buf;
  const nBp = ac.createBiquadFilter();
  nBp.type = 'bandpass';
  nBp.frequency.value = 1950;
  nBp.Q.value = 1.6;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.26, burstEnd - 0.004);
  ng.gain.exponentialRampToValueAtTime(0.0001, burstEnd + 0.022);
  nSrc.connect(nBp);
  nBp.connect(ng);
  ng.connect(master);
  nSrc.start(burstEnd - 0.004);

  // 3) 話權確認短響（派遣雙音、戰術下令單音）
  if (kind === 'disp') {
    sfxSeq(
      ac,
      [
        [bits.length * chip + 0.012, 0.028, 1480, 1480, 'sine', 0.55],
        [bits.length * chip + 0.044, 0.036, 1780, 1780, 'sine', 0.62],
      ],
      0.085,
    );
  } else {
    sfxSeq(ac, [[bits.length * chip + 0.012, 0.032, 1680, 1640, 'sine', 0.52]], 0.08);
  }
}

function sfxSetMaster(on) {
  SFX.on = !!on;
  sfxSave();
  if (typeof sirenSyncGain === 'function') sirenSyncGain();
  if (!SFX.on && typeof sirenStopAll === 'function') sirenStopAll();
}

function sfxSetVol(v) {
  SFX.vol = Math.max(0.1, Math.min(1, Number(v) || 0.7));
  sfxSave();
  if (typeof sirenSyncGain === 'function') sirenSyncGain();
}

function sfxToggleChannel(ch) {
  if (ch === 'siren') {
    if (typeof sirenToggle === 'function') sirenToggle();
    return;
  }
  if (ch === 'call' || ch === 'alert' || ch === 'radio') {
    SFX[ch] = !SFX[ch];
    sfxSave();
  }
}

function sfxSyncHeaderBtn() {
  const b = document.getElementById('btnSfx');
  if (!b) return;
  const anyOn = SFX.on && (SFX.call || SFX.alert || SFX.radio || (typeof SIREN !== 'undefined' && SIREN.on));
  b.textContent = anyOn ? '🔊 音效' : '🔇 靜音';
  b.classList.toggle('on', anyOn);
}

let sfxPopOn = false;
function sfxPopHTML() {
  const sirOn = typeof SIREN !== 'undefined' ? SIREN.on : true;
  const pct = Math.round(SFX.vol * 100);
  const row = (k, label, desc, on) =>
    '<div class="sfxr"><div><b>' +
    label +
    '</b><div class="sub">' +
    desc +
    '</div></div><button data-sfxtog="' +
    k +
    '" class="' +
    (on ? 'on' : '') +
    '">' +
    (on ? '開啟' : '關閉') +
    '</button></div>';
  return (
    '<div class="sfxhd"><b>🔊 音效與警示設定</b><button data-sfxclose="1" aria-label="關閉">✕</button></div>' +
    '<div class="sfxr"><div><b>總開關</b><div class="sub">一鍵靜音所有指揮中心與戰術音效</div></div>' +
    '<button data-sfxmaster="1" class="' +
    (SFX.on ? 'on' : '') +
    '">' +
    (SFX.on ? '開啟' : '已靜音') +
    '</button></div>' +
    '<div class="sfxvol"><span>主音量</span><input id="sfxVol" type="range" min="10" max="100" step="5" value="' +
    pct +
    '"><b class="mono">' +
    pct +
    '%</b></div>' +
    '<div class="sfxlist">' +
    row('call', '119 進線提示音', '新案件進線時依火警／重大／一般案件提示', SFX.call) +
    row('alert', '緊急事件警報', 'MAYDAY、閃燃、爆燃、結構警告與衝突昇階', SFX.alert) +
    row('radio', '無線電／PASS 音效', '下令拍馬音、交 PASSKEY 初始化聲與通聯節點', SFX.radio) +
    row('siren', '現場警笛（戰術）', '前往現場車輛的 Hi-Lo／Wail／Yelp 接近聲', sirOn) +
    '</div>' +
    '<div class="sfxtest"><button data-sfxtest="call">試聽進線</button><button data-sfxtest="alert">試聽警報</button><button data-sfxtest="ptt">試聽拍馬音</button><button data-sfxtest="passkey">試聽PASS</button><button data-sfxtest="radio">試聽通聯</button></div>'
  );
}

function sfxPopRender() {
  const el = document.getElementById('sfxPop');
  if (!el) return;
  if (!sfxPopOn) {
    el.classList.remove('open');
    return;
  }
  el.innerHTML = sfxPopHTML();
  el.classList.add('open');
}

function sfxPopToggle() {
  sfxUnlock();
  sfxPopOn = !sfxPopOn;
  sfxPopRender();
}

function sfxPopClose() {
  if (!sfxPopOn) return;
  sfxPopOn = false;
  const el = document.getElementById('sfxPop');
  if (el) el.classList.remove('open');
}
