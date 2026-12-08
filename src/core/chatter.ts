// 戰術與戰略模式背景無線電通聯：以 Web Audio 程序化合成「偽語音」（共振峰母音＋聲調曲線＋子音雜訊），
// 再經無線電頻寬濾波、輕度失真、底噪與靜噪尾音處理；聽得出在講話、刻意聽不清內容，避免干擾玩家判讀。
// 由 radio() 觸發，戰術畫面播放本案、戰略模式播放指揮中心通聯；不消耗模擬 rng、不影響確定性。

import { SFX, sfxCtx, sfxNoiseBuf } from './sfx';

export interface ChatOptions {
  bg?: boolean;
  strat?: number;
  urgent?: boolean;
}

export interface ChatQueueItem {
  cs: string;
  s: string;
  opt: ChatOptions | null;
}

export interface ChatState {
  q: ChatQueueItem[];
  busy: boolean;
  nextAt: number;
  timer: ReturnType<typeof setTimeout> | null;
}

export interface ChatVoice {
  f0: number;
  rate: number;
  fk: number;
}

export interface ChatSyllable {
  p?: number;
  v?: number;
  tn?: number;
  c?: boolean;
  d?: number;
}

interface LegacyChatterHost {
  paused?: boolean;
  mgmtHeld?: () => boolean;
  SIREN?: { v?: { size: number } };
}

function chatterHost(): LegacyChatterHost {
  return globalThis as unknown as LegacyChatterHost;
}

export const CHAT: ChatState = {
  q: [],
  busy: false,
  nextAt: 0,
  timer: null,
};

// 普通話母音共振峰近似值（F1, F2, F3）
export const CHAT_VOW: ReadonlyArray<readonly [number, number, number]> = [
  [800, 1300, 2600],
  [300, 2300, 3000],
  [330, 850, 2400],
  [500, 1900, 2600],
  [550, 950, 2500],
  [300, 1900, 2500],
  [520, 1400, 2500],
];

// 四聲＋輕聲音高曲線（相對於說話者基頻的倍率：起、中、迄）
export const CHAT_TONE: ReadonlyArray<readonly [number, number, number]> = [
  [1.18, 1.18, 1.16],
  [0.98, 1.06, 1.22],
  [0.94, 0.8, 0.98],
  [1.24, 1.06, 0.82],
  [1.0, 0.96, 0.92],
];

export function chatHash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return h || 1;
}

/** 呼號 → 說話者聲線（基頻、語速、共振峰偏移），同一呼號固定同一個聲音 */
export function chatVoice(cs?: string): ChatVoice {
  const h = chatHash(cs || '台');
  const disp = cs === '受理' || cs === '安民';
  return {
    f0: disp ? 205 + (h % 30) : 98 + (h % 70),
    rate: 0.9 + ((h >>> 8) % 25) / 100,
    fk: disp ? 1.14 : 0.94 + ((h >>> 16) % 14) / 100,
  };
}

/** 文字 → 音節序列（每字一個音節，標點為停頓，英數字串視為 1～3 音節），最多約 3 秒 */
export function chatSyllables(s: string, seed = 0): ChatSyllable[] {
  let sd = seed >>> 0;
  const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 0xffffffff;
  const out: ChatSyllable[] = [];
  let tot = 0;
  const txt = String(s || '').replace(/[（(][^）)]*[）)]/g, '');
  for (const ch of txt) {
    if (tot > 3.1) break;
    if (/[，。、！？；：,.!?;:…—]/.test(ch)) {
      if (out.length && !out[out.length - 1].p) {
        const p = /[。！？!?]/.test(ch) ? 0.26 : 0.15;
        out.push({ p });
        tot += p;
      }
      continue;
    }
    if (/\s/.test(ch)) continue;
    const d = 0.1 + rnd() * 0.07;
    out.push({ v: Math.floor(rnd() * CHAT_VOW.length), tn: Math.floor(rnd() * 5), c: rnd() < 0.38, d });
    tot += d;
  }
  while (out.length && out[out.length - 1].p) out.pop();
  return out;
}

/** 合成並播放一段通聯；回傳整段長度（秒），未播放回傳 0 */
export function chatSpeak(cs: string, s: string, opt?: ChatOptions | null): number {
  const host = chatterHost();
  if (host.paused) return 0;
  if (typeof host.mgmtHeld === 'function' && host.mgmtHeld()) return 0;
  const ac = sfxCtx();
  if (!ac || ac.state !== 'running') return 0;
  const vc = chatVoice(cs);
  const seed = chatHash(cs + '|' + s);
  const syl = chatSyllables(s, seed);
  if (!syl.length) return 0;
  let sd = seed ^ 0x9e3779b9;
  const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 0xffffffff;
  const sirenOn = Boolean(host.SIREN && host.SIREN.v && host.SIREN.v.size > 0);
  const volMul = opt && opt.bg ? 0.56 : opt && opt.strat ? 0.8 : 1;
  const t0 = ac.currentTime + 0.03;

  const out = ac.createGain();
  out.gain.value = 0.12 * SFX.vol * (sirenOn ? 0.7 : 1) * volMul;
  out.connect(ac.destination);
  const flut = ac.createGain();
  flut.gain.value = 0.82;
  flut.connect(out);
  const lfo = ac.createOscillator();
  const lfoG = ac.createGain();
  lfo.frequency.value = 7 + rnd() * 6;
  lfoG.gain.value = 0.18;
  lfo.connect(lfoG);
  lfoG.connect(flut.gain);
  const ws = ac.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * 2 - 1;
    curve[i] = Math.tanh(x * 2.6) / Math.tanh(2.6);
  }
  ws.curve = curve;
  ws.connect(flut);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3000;
  lp.Q.value = 0.9;
  lp.connect(ws);
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 350;
  hp.Q.value = 0.8;
  hp.connect(lp);

  const src = ac.createOscillator();
  src.type = 'sawtooth';
  const vg = ac.createGain();
  vg.gain.value = 0;
  src.connect(vg);
  const fm = [0, 1, 2].map((k) => {
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = k === 0 ? 5 : 8;
    const g = ac.createGain();
    g.gain.value = k === 0 ? 1.5 : k === 1 ? 1.1 : 0.45;
    vg.connect(bp);
    bp.connect(g);
    g.connect(hp);
    return bp;
  });
  const nb = sfxNoiseBuf(ac, 0.08, seed, 0.6);

  let t = t0 + 0.07;
  const f0 = vc.f0;
  src.frequency.setValueAtTime(f0, t0);
  for (let i = 0; i < syl.length; i++) {
    const sy = syl[i];
    if (sy.p) {
      t += sy.p / vc.rate;
      continue;
    }
    const d = (sy.d || 0.12) / vc.rate;
    const tn = CHAT_TONE[sy.tn || 0];
    const dec = 1 - (0.12 * i) / syl.length;
    const V = CHAT_VOW[sy.v || 0];
    if (sy.c) {
      const n = ac.createBufferSource();
      n.buffer = nb;
      const nh = ac.createBiquadFilter();
      nh.type = 'highpass';
      nh.frequency.value = 1800 + rnd() * 1600;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(0.55, t + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      n.connect(nh);
      nh.connect(ng);
      ng.connect(hp);
      n.start(t);
      n.stop(t + 0.06);
      t += 0.028;
    }
    vg.gain.setValueAtTime(0.0001, t);
    vg.gain.linearRampToValueAtTime(0.32, t + 0.016);
    vg.gain.setValueAtTime(0.3, t + d * 0.7);
    vg.gain.linearRampToValueAtTime(0.0001, t + d);
    src.frequency.setValueAtTime(f0 * tn[0] * dec, t);
    src.frequency.linearRampToValueAtTime(f0 * tn[1] * dec, t + d * 0.5);
    src.frequency.linearRampToValueAtTime(f0 * tn[2] * dec, t + d);
    for (let k = 0; k < 3; k++) fm[k].frequency.setTargetAtTime(V[k] * vc.fk * (0.95 + rnd() * 0.1), t, 0.02);
    t += d + 0.012;
  }
  const tEnd = t;
  src.start(t0);
  src.stop(tEnd + 0.05);
  lfo.start(t0);
  lfo.stop(tEnd + 0.2);

  const bedBuf = sfxNoiseBuf(ac, Math.min(4.5, tEnd - t0 + 0.2), seed ^ 77, 0.05);
  const bed = ac.createBufferSource();
  bed.buffer = bedBuf;
  const bedG = ac.createGain();
  bedG.gain.setValueAtTime(0.0001, t0);
  bedG.gain.linearRampToValueAtTime(0.06, t0 + 0.02);
  bedG.gain.setValueAtTime(0.06, tEnd);
  bedG.gain.linearRampToValueAtTime(0.0001, tEnd + 0.03);
  bed.connect(bedG);
  bedG.connect(hp);
  bed.start(t0);
  bed.stop(tEnd + 0.06);
  const clk = ac.createBufferSource();
  clk.buffer = sfxNoiseBuf(ac, 0.006, seed ^ 5, 2);
  const cg = ac.createGain();
  cg.gain.value = 0.5;
  clk.connect(cg);
  cg.connect(hp);
  clk.start(t0);
  const tail = ac.createBufferSource();
  tail.buffer = sfxNoiseBuf(ac, 0.11, seed ^ 9, 1.4);
  const tg = ac.createGain();
  tg.gain.value = 0.42;
  tail.connect(tg);
  tg.connect(hp);
  tail.start(tEnd + 0.02);
  return tEnd + 0.15 - ac.currentTime;
}

export function chatPump(): void {
  CHAT.timer = null;
  if (CHAT.busy || !CHAT.q.length) return;
  const now = performance.now();
  if (now < CHAT.nextAt) {
    CHAT.timer = setTimeout(chatPump, CHAT.nextAt - now + 5);
    return;
  }
  const m = CHAT.q.shift();
  if (!m) return;
  let dur: number;
  try {
    dur = chatSpeak(m.cs, m.s, m.opt);
  } catch {
    dur = 0;
  }
  if (dur <= 0) {
    if (CHAT.q.length) CHAT.timer = setTimeout(chatPump, 50);
    return;
  }
  CHAT.busy = true;
  const gapMin = m.opt && m.opt.bg ? 1800 : m.opt && m.opt.strat ? 1100 : 600;
  const gapSpan = m.opt && m.opt.bg ? 2200 : m.opt && m.opt.strat ? 1600 : 1400;
  setTimeout(
    () => {
      CHAT.busy = false;
      CHAT.nextAt = performance.now() + gapMin + (chatHash(String(performance.now())) % gapSpan);
      chatPump();
    },
    dur * 1000 + 20,
  );
}

/** 排入一段背景通聯（同時只播一路，佇列最多 2 句，滿了丟最舊的；戰略模式背景案件不覆蓋已選取案件） */
export function chatSay(cs?: string, s?: string, opt?: ChatOptions | null): void {
  if (!SFX.on || !SFX.unlocked || !SFX.chat) return;
  if (opt && opt.bg && CHAT.q.some((m) => !m.opt || !m.opt.bg)) return;
  CHAT.q.push({ cs: String(cs || ''), s: String(s || ''), opt: opt || null });
  while (CHAT.q.length > 2) CHAT.q.shift();
  if (!CHAT.busy && !CHAT.timer) chatPump();
}

/** 離開戰術畫面或關閉頻道時清空待播佇列（正在播的那句自然結束） */
export function chatFlush(): void {
  CHAT.q.length = 0;
  if (CHAT.timer) clearTimeout(CHAT.timer);
  CHAT.timer = null;
}
