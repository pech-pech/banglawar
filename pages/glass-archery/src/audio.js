// Glass Archery audio (maker A). All WebAudio synth, no assets. Samples are synthesised once at boot
// into AudioBuffers, so playing a sound is one source + gain + pan (cheap on a phone).
// Chain: voices -> mix (+ glass-hall reverb) -> compressor -> trim -> soft ceiling (< .87) -> volume.
import { mulberry32, clamp } from './layout.js';

const MAX_VOICES = 24;
const SR = 44100;                         // rate of the synthesised samples (the context resamples)
const D4 = 293.6648;
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];    // D lydian: the one mode every pitched sound lives in
const SHARDS = [0, 2, 4, 7, 9];           // its pentatonic core, for the tinkle clouds
const semi = (s) => Math.pow(2, s / 12);
const degree = (d) => LYDIAN[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const fin = (v, d) => (Number.isFinite(v) ? v : d);
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- sample synthesis
function buffer(sec, fill) {
  const b = new AudioBuffer({ length: Math.ceil(sec * SR), sampleRate: SR, numberOfChannels: 1 });
  const d = b.getChannelData(0);
  fill(d);
  let peak = 1e-9;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const fade = Math.min(d.length, SR * 0.008) | 0;
  for (let i = 0; i < d.length; i++) d[i] /= peak;
  for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
  return b;
}
// decaying sine partial (rotating phasor: no per-sample trig)
function partial(d, f, amp, tau, at = 0, attack = 0.0006, phase = 0) {
  if (f >= SR * 0.45) return;
  const i0 = (at * SR) | 0, w = TAU * f / SR, c = 2 * Math.cos(w), k = Math.exp(-1 / (tau * SR));
  let y1 = Math.sin(phase - w), y2 = Math.sin(phase - 2 * w), env = amp;
  const na = Math.max(1, attack * SR), n = Math.min(d.length - i0, (tau * 7 * SR) | 0);
  for (let i = 0; i < n; i++) {
    const y = c * y1 - y2; y2 = y1; y1 = y;
    d[i0 + i] += y * env * (i < na ? i / na : 1);
    env *= k;
  }
}
// noise through a swept state-variable filter; f and env are functions of 0..1
function noise(d, rnd, at, sec, f, q, env, mode = 'band', amp = 1) {
  const i0 = (at * SR) | 0, n = Math.min(d.length - i0, (sec * SR) | 0);
  let lo = 0, band = 0, g = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (!(i & 31)) g = 2 * Math.sin(Math.PI * Math.min(f(u), SR / 6.5) / SR);
    const x = rnd() * 2 - 1;
    lo += g * band;
    const hi = x - lo - band / q;
    band += g * hi;
    d[i0 + i] += (mode === 'band' ? band : mode === 'low' ? lo : hi) * env(u, i / SR) * amp;
  }
}
const reverse = (b) => buffer(b.duration, (d) => { d.set(b.getChannelData(0)); d.reverse(); });

function makeSamples(rnd) {
  const R = (a, b) => a + (b - a) * rnd();
  const S = {};
  // shard tinkle: nominal pitch D6, inharmonic thin-glass modes, a tiny contact click
  const T0 = D4 * 4;
  S.tinkle = [0, 1, 2, 3, 4].map(() => buffer(0.7, (d) => {
    const tau = R(0.09, 0.17);
    partial(d, T0, 1, tau);
    partial(d, T0 * R(1.004, 1.009), 0.45, tau * 0.8);           // beating: glassy shimmer
    partial(d, T0 * R(2.25, 2.4), R(0.3, 0.5), tau * 0.5);
    partial(d, T0 * R(3.8, 4.3), R(0.15, 0.3), tau * 0.3);
    partial(d, T0 * R(6.0, 6.8), 0.12, tau * 0.18);
    noise(d, rnd, 0, 0.006, () => 6500, 0.8, (u) => (1 - u) * (1 - u), 'high', 0.5);
  }));
  S.tinkleRev = S.tinkle.slice(0, 3).map(reverse);
  // bounce bell, nominal D5: a strong fundamental so the climb is unmistakable
  const B0 = D4 * 2;
  S.bell = buffer(2.4, (d) => {
    partial(d, B0, 1, 0.55, 0, 0.0015);
    partial(d, B0 + 1.1, 0.4, 0.6, 0, 0.0015);
    partial(d, B0 * 0.5, 0.16, 0.7, 0, 0.012);
    partial(d, B0 * 2.0, 0.34, 0.3);
    partial(d, B0 * 3.0, 0.2, 0.17);
    partial(d, B0 * 4.18, 0.14, 0.09);
    partial(d, B0 * 5.43, 0.08, 0.05);
    noise(d, rnd, 0, 0.012, () => 4200, 1.2, (u) => (1 - u) * (1 - u), 'band', 0.35);
  });
  // break layer 1: crack transient (2 ms hard edge, then a few split clicks in the first 60 ms)
  S.crack = buffer(0.14, (d) => {
    noise(d, rnd, 0, 0.03, () => 3800, 0.7, (u) => Math.exp(-u * 9), 'high', 1.4);
    for (let k = 0; k < 9; k++) {
      const at = 0.004 + 0.065 * Math.pow(rnd(), 1.3), f = R(2200, 7500);
      noise(d, rnd, at, R(0.003, 0.009), () => f, 2.5, (u) => (1 - u) * (1 - u), 'band', R(0.35, 0.8));
    }
    partial(d, 1900, 0.35, 0.006);
  });
  // break layer 2: body burst (the pane giving way): falling noise + dense plate modes
  S.burst = buffer(0.75, (d) => {
    noise(d, rnd, 0, 0.45, (u) => 5200 - 3600 * u, 0.9, (u, t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.085), 'band', 0.9);
    for (let k = 0; k < 26; k++) partial(d, 520 * Math.pow(11, rnd()), R(0.06, 0.2), R(0.025, 0.13), R(0, 0.035));
    partial(d, 330, 0.25, 0.04);
  });
  // last break: low thud
  S.thud = buffer(0.9, (d) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / SR;
      ph += TAU * (42 + 70 * Math.exp(-t / 0.055)) / SR;
      d[i] = Math.sin(ph) * Math.min(1, t / 0.004) * Math.exp(-t / 0.2)
           + 0.22 * Math.sin(ph * 2.01) * Math.min(1, t / 0.003) * Math.exp(-t / 0.09);
    }
    noise(d, rnd, 0, 0.05, () => 180, 0.8, (u) => (1 - u) * (1 - u), 'low', 0.9);
  });
  // reversed swell into slow-mo (ends at full level, exactly on the break)
  S.swell = reverse(buffer(1.3, (d) => {
    noise(d, rnd, 0, 1.3, (u) => 3400 - 2600 * u, 1.3, (u, t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.36), 'band', 0.5);
    for (const [s, a] of [[0, 1], [7, 0.7], [12, 0.6], [16, 0.45], [18, 0.3]]) partial(d, D4 * semi(s), a * 0.3, 0.42, 0, 0.015);
  }));
  // bow
  S.thrum = buffer(0.8, (d) => {
    for (let h = 1; h <= 9; h++) partial(d, 98 * h * (1 + 0.0006 * h * h), 1 / Math.pow(h, 1.1), 0.22 / Math.sqrt(h), 0, 0.001);
    partial(d, 392, 0.3, 0.07); partial(d, D4 * 4, 0.1, 0.25);
    noise(d, rnd, 0, 0.02, () => 2500, 0.9, (u) => 1 - u, 'band', 0.5);
  });
  S.whoosh = buffer(0.7, (d) => noise(d, rnd, 0, 0.7, (u) => 500 + 2600 * Math.sin(Math.PI * Math.min(1, u * 1.5)), 2.2,
    (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.45)), 2)));
  S.creak = [0, 1, 2].map(() => buffer(0.09, (d) => {          // stick-slip pulses through a woody resonance
    for (let t = 0; t < 0.07; t += R(0.004, 0.012)) {
      const a = R(0.4, 1);
      partial(d, R(420, 620), a, 0.004, t); partial(d, R(1100, 1500), a * 0.4, 0.0025, t);
    }
  }));
  S.knock = buffer(0.3, (d) => {                               // arrow on stone / brass plate
    partial(d, 185, 1, 0.035); partial(d, 463, 0.5, 0.025); partial(d, 1240, 0.3, 0.018);
    noise(d, rnd, 0, 0.025, () => 2600, 0.8, (u) => (1 - u) * (1 - u), 'band', 0.7);
  });
  // ambience
  S.drip = buffer(0.25, (d) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / SR;
      ph += TAU * (900 + 900 * Math.min(1, t / 0.05)) / SR;
      d[i] = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.035);
    }
  });
  S.flicker = buffer(0.35, (d) => {
    for (let k = 0; k < 7; k++) noise(d, rnd, R(0, 0.3), R(0.004, 0.02), () => R(500, 1400), 1.2, (u) => Math.sin(Math.PI * u), 'band', R(0.3, 1));
  });
  S.flutter = buffer(0.8, (d) => noise(d, rnd, 0, 0.8, () => 750, 1.1,
    (u, t) => Math.sin(Math.PI * u) * Math.pow(0.5 + 0.5 * Math.sin(TAU * 27 * t), 3), 'band'));
  S.rustle = buffer(0.9, (d) => {
    for (let k = 0; k < 40; k++) {
      const at = R(0, 0.82), w = Math.sin(Math.PI * at / 0.9);
      noise(d, rnd, at, R(0.01, 0.06), () => R(2500, 6000), 0.7, (u) => Math.sin(Math.PI * u), 'band', w * R(0.2, 0.8));
    }
  });
  S.pages = buffer(0.6, (d) => {
    for (let k = 0; k < 6; k++) noise(d, rnd, k * 0.08 + R(0, 0.02), 0.06, (u) => 1800 + 2500 * u, 0.8, (u) => Math.pow(Math.sin(Math.PI * u), 2), 'band', 1 - k * 0.11);
  });
  S.air = buffer(3, (d) => noise(d, rnd, 0, 3, () => 900, 0.6, () => 1, 'low'));
  return S;
}

// tall glass hall: pre-delay, early slaps off the panes, long tail that darkens as it dies
function impulse(ac, rnd) {
  const sr = ac.sampleRate, len = (2.8 * sr) | 0, ir = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0, e = 0;
    for (let i = (0.022 * sr) | 0; i < len; i++) {
      const t = i / sr, a = 0.85 * Math.exp(-t / 0.8) + 0.08;   // one-pole coefficient: closes over time
      lp += a * (rnd() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / 0.42) * Math.min(1, (t - 0.022) / 0.03) * Math.min(1, (2.8 - t) / 0.3);
      e += d[i] * d[i];
    }
    const k = 1 / Math.sqrt(e);
    for (let i = 0; i < len; i++) d[i] *= k;
    for (const [t, g] of [[0.013, 0.3], [0.021, -0.24], [0.034, 0.2], [0.047, -0.16], [0.069, 0.13]]) {
      d[((t + (ch ? 0.0043 : 0) + rnd() * 0.002) * sr) | 0] += g;
    }
  }
  return ir;
}

function ceilingCurve() {
  const c = new Float32Array(4097);
  for (let i = 0; i < c.length; i++) {
    const x = i / 2048 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.68 ? a : 0.68 + 0.19 * Math.tanh((a - 0.68) / 0.19));
  }
  return c;
}

// ---------------------------------------------------------------- module
// opts.context: render into a given (Offline)AudioContext instead of unlocking a live one (tests).
export function createAudio(ctx, opts = {}) {
  const rnd = mulberry32(((ctx?.seed | 0) ^ 0x5EAA0D10) >>> 0);
  const R = (a, b) => a + (b - a) * rnd();
  const win = typeof window !== 'undefined' ? window : null;
  const Ctor = win && (win.AudioContext || win.webkitAudioContext);
  const offline = !!opts.context;
  const S = (offline || Ctor) ? makeSamples(mulberry32(0x61A55)) : null;

  let ac = null, mix = null, send = null, vol = null, nodes = null;
  let volume = 0.9, muted = false, tier = fin(ctx?.tier, 2);
  const voices = [];
  let peakVoices = 0, stolen = 0, dropped = 0;

  // ---- tinkle queue (sim-time, so the scatter slows with slow-mo). Preallocated.
  const QN = 160;
  const qT = new Float64Array(QN).fill(-1), qRate = new Float32Array(QN), qGain = new Float32Array(QN),
        qPan = new Float32Array(QN), qKind = new Uint8Array(QN);
  let qClock = 0, qHead = 0, lastAc = 0, qLive = 0;

  const live = () => ac && (offline || ac.state === 'running');

  function build(context) {
    ac = context;
    mix = ac.createGain(); mix.gain.value = 0.85;
    send = ac.createGain(); send.gain.value = 0.3;
    const verb = ac.createConvolver(); verb.normalize = false; verb.buffer = impulse(ac, mulberry32(0x9A11));
    const wet = ac.createGain(); wet.gain.value = 0.8;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 6;
    comp.attack.value = 0.002; comp.release.value = 0.2;
    const trim = ac.createGain(); trim.gain.value = 0.78;       // undoes the compressor's built-in make-up
    const ceil = ac.createWaveShaper(); ceil.curve = ceilingCurve();
    vol = ac.createGain(); vol.gain.value = muted ? 0 : volume;
    mix.connect(hp); send.connect(verb); verb.connect(wet); wet.connect(hp);
    hp.connect(comp); comp.connect(trim); trim.connect(ceil); ceil.connect(vol); vol.connect(ac.destination);
    nodes = { mix, send, comp, trim, ceil, vol };
    bed();
    lastAc = ac.currentTime;
  }

  // ---- voices: cap with priority. Lowest priority, then oldest, is stolen; a weaker new sound is dropped.
  function play(buf, { gain = 0.2, rate = 1, pan = 0, when = 0, prio = 3, rev = 1, lp = 0 } = {}) {
    if (!live() || !buf) return null;
    const now = ac.currentTime;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= now) voices.splice(i, 1);
    if (voices.length >= MAX_VOICES) {
      let w = 0;
      for (let i = 1; i < voices.length; i++) {
        const v = voices[i], b = voices[w];
        if (v.prio < b.prio || (v.prio === b.prio && v.start < b.start)) w = i;
      }
      const v = voices[w];
      if (v.prio > prio) { dropped++; return null; }
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setValueAtTime(v.level, now);
      v.g.gain.linearRampToValueAtTime(0, now + 0.012);
      try { v.src.stop(now + 0.014); } catch { /* already stopped */ }
      voices.splice(w, 1); stolen++;
    }
    const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    const start = now + Math.max(0, fin(when, 0));
    rate = clamp(fin(rate, 1), 0.2, 5);
    src.buffer = buf; src.playbackRate.value = rate;
    const level = clamp(fin(gain, 0), 0, 1);
    g.gain.value = level;
    p.pan.value = clamp(fin(pan, 0), -1, 1);
    let tail = src, f = null;
    if (lp) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; src.connect(f); tail = f; }
    tail.connect(g); g.connect(p); p.connect(mix);
    let s = null;
    if (rev > 0) { s = ac.createGain(); s.gain.value = rev; p.connect(s); s.connect(send); }
    src.onended = () => { src.disconnect(); f?.disconnect(); g.disconnect(); p.disconnect(); s?.disconnect(); };
    src.start(start);
    const v = { src, g, level, prio, start, end: start + buf.duration / rate };
    voices.push(v);
    if (voices.length > peakVoices) peakVoices = voices.length;
    return v;
  }

  // ---- bed: air, glass-harmonica drone that breathes, bow hum (all fixed nodes, not voices)
  let hum = null, humOsc = null;
  function bed() {
    const lfo = (hz, depth, param) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(param); o.start();
    };
    const air = ac.createBufferSource(); air.buffer = S.air; air.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
    const ag = ac.createGain(); ag.gain.value = 0.022;
    air.connect(f); f.connect(ag); ag.connect(mix); air.start();
    lfo(0.061, 0.009, ag.gain); lfo(0.037, 160, f.frequency);
    [[D4 / 2, 0.011, 0.083], [D4 * semi(7), 0.007, 0.059], [D4 * semi(16), 0.0042, 0.047], [D4 * semi(18), 0.0022, 0.031]]
      .forEach(([hz, lvl, breath], i) => {
        const o = ac.createOscillator(), trem = ac.createGain(), g = ac.createGain();
        o.frequency.value = hz; trem.gain.value = 1; g.gain.value = lvl;
        o.connect(trem); trem.connect(g); g.connect(mix);
        const s = ac.createGain(); s.gain.value = 0.7; g.connect(s); s.connect(send);
        lfo(breath, lvl * 0.9, g.gain); lfo(3.7 + i * 0.83, 0.18, trem.gain);
        o.start();
      });
    hum = ac.createGain(); hum.gain.value = 0;
    humOsc = [1, 2.004, 3.01].map((m, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = D4 * m; g.gain.value = [1, 0.45, 0.2][i];
      o.connect(g); g.connect(hum); o.start();
      return { o, m };
    });
    hum.connect(mix); hum.connect(send);
  }

  // ---- draw / release
  let pullWas = 0, drawing = false;
  function draw(pull) {
    if (!live()) return;
    pull = clamp(fin(pull, 0), 0, 1);
    const t = ac.currentTime;
    drawing = true;
    hum.gain.setTargetAtTime(0.05 * Math.pow(pull, 1.3), t, 0.05);
    for (const { o, m } of humOsc) o.frequency.setTargetAtTime(D4 * m * semi(12 * pull), t, 0.06);   // glass hum rises an octave
    if (Math.abs(pull - pullWas) > 0.08) {
      play(S.creak[(rnd() * 3) | 0], { gain: 0.07 + 0.08 * pull, rate: 0.75 + 0.6 * pull + R(-0.06, 0.06), prio: 3, rev: 0.4 });
      pullWas = pull;
    }
  }
  function slack(tc) {
    pullWas = 0; drawing = false;
    if (live()) hum.gain.setTargetAtTime(0, ac.currentTime, tc);
  }

  // ---- bounce: one bell per bounce, a lydian step (two of them past the first) up per multiplier
  const bellStep = (mult) => clamp(Math.round((clamp(fin(mult, 1), 1, 40) - 1) * 2), 0, 14);
  function bounce(e = {}) {
    const d = bellStep(e.mult), pan = clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7);
    play(S.knock, { gain: e.kind === 'block' ? 0.2 : 0.14, rate: e.kind === 'near' ? 1.7 : e.kind === 'block' ? 1.35 : R(0.9, 1.1), pan, prio: 5, rev: 0.5 });
    play(S.bell, { gain: 0.3, rate: semi(degree(d)), pan, prio: 7, rev: 1.1 });
    if (d >= 4) play(S.bell, { gain: 0.09, rate: semi(degree(d + 4)), pan: -pan, when: 0.07, prio: 4, rev: 1.3 });
  }

  // ---- break
  function push(delay, kind, rate, gain, pan) {
    if (qT[qHead] < 0) qLive++;
    qT[qHead] = qClock + delay; qKind[qHead] = kind; qRate[qHead] = rate; qGain[qHead] = gain; qPan[qHead] = pan;
    qHead = (qHead + 1) % QN;
  }
  function brk(e = {}) {
    if (!live()) return;
    const pan = clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7), ring = clamp(fin(e.ring, 5), 1, 10), last = !!e.last;
    play(S.crack, { gain: 0.7, rate: R(0.94, 1.08), pan, prio: 8, rev: 0.5 });
    play(S.burst, { gain: 0.34, rate: 0.9 + ring * 0.018 + R(-0.03, 0.03), pan, when: 0.022, prio: 8, rev: 0.7 });
    // the scoring note: higher for a better ring
    play(S.bell, { gain: 0.11, rate: semi(degree(Math.round(ring / 2) + 2)), pan, when: 0.05, prio: 6, rev: 1.2 });
    const n = tier === 0 ? 18 : last ? 46 : 32;
    for (let i = 0; i < n; i++) {
      const u = (i + rnd()) / n, at = 0.045 + 1.5 * Math.pow(u, 1.7);
      const oct = 12 * ((rnd() * rnd() * 2.6) | 0);
      push(at, 0, semi(SHARDS[(rnd() * SHARDS.length) | 0] + oct - (rnd() < 0.2 ? 12 : 0)) * R(0.996, 1.004),
        0.125 * (1 - 0.75 * u) * R(0.45, 1), clamp(pan + R(-0.55, 0.55) * (0.3 + u), -1, 1));
    }
    if (last) play(S.thud, { gain: 0.5, when: 0.0, prio: 9, rev: 0.35 });
    play(S.pages, { gain: 0.05, rate: R(0.9, 1.15), pan: -pan, when: 0.18, prio: 1 });
    play(S.rustle, { gain: 0.035, rate: R(0.8, 1.1), pan: R(-0.8, 0.8), when: 0.25, prio: 1 });
  }

  // glass shards landing (size 0..1, big = lower). Rate limited; lowest priority above the ambience.
  let lastTinkle = -1;
  function tinkle(size = 0.3, pan = 0) {
    if (!live()) return;
    const now = ac.currentTime;
    if (now - lastTinkle < 0.03 && now >= lastTinkle) return;
    lastTinkle = now;
    const s = clamp(fin(size, 0.3), 0, 1);
    const note = SHARDS[(rnd() * SHARDS.length) | 0] + (s > 0.6 ? -12 : s > 0.3 ? 0 : 12);
    play(S.tinkle[(rnd() * S.tinkle.length) | 0], { gain: 0.03 + 0.055 * s, rate: semi(note), pan: clamp(fin(pan, 0), -1, 1), prio: 1, rev: 0.6 });
  }

  // ---- regrow: tinkles played backwards, climbing into a chord
  function regrow() {
    if (!live()) return;
    const dur = clamp(fin(ctx?.tw?.('regrow'), 2.2), 0.5, 4);
    const n = tier === 0 ? 12 : 22, len = S.tinkleRev[0].duration;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), rate = semi(degree(Math.round(u * 11) - 5));
      // place each reversed grain so it ENDS (its bright point) on the climb
      push(Math.max(0, dur * Math.pow(u, 0.8) - len / rate), 1, rate, 0.035 + 0.06 * u, R(-0.7, 0.7) * (1 - 0.6 * u));
    }
    [0, 7, 16, 23].forEach((s, i) => play(S.bell, { gain: 0.1, rate: semi(s - 12), pan: (i - 1.5) * 0.3, when: dur + i * 0.035, prio: 6, rev: 1.4 }));
  }

  function end(e = {}) {
    slack(0.1);
    if (e.win) {
      [0, 4, 7, 11, 14, 18].forEach((s, i) => play(S.bell, { gain: 0.15, rate: semi(s - 12), pan: (i - 2.5) * 0.2, when: 0.1 + i * 0.11, prio: 8, rev: 1.4 }));
      const stars = clamp(fin(e.stars, 1) | 0, 0, 3);
      for (let i = 0; i < stars; i++) {
        play(S.tinkle[i], { gain: 0.2, rate: semi([0, 4, 7][i]), pan: (i - 1) * 0.4, when: 1.0 + i * 0.34, prio: 9, rev: 1.2 });
        play(S.bell, { gain: 0.14, rate: semi([12, 16, 19][i]), pan: (i - 1) * 0.4, when: 1.0 + i * 0.34, prio: 9, rev: 1.2 });
      }
    } else {
      [4, 0].forEach((s, i) => play(S.bell, { gain: 0.14, rate: semi(s - 12), when: 0.15 + i * 0.4, prio: 8, rev: 1.5, lp: 1800 }));
    }
  }

  // ---- reversed swell, started early so it lands on the last break as slow-mo takes hold
  let swellDone = false;
  function watchSwell() {
    const f = ctx?.flight;
    if (swellDone || !f || !(f.lastAt >= 0) || !(f.speed > 0)) return;
    const rem = (f.lastAt - f.s) / f.speed;                    // sim seconds to the break
    if (rem > 0.35 || rem <= 0) return;
    swellDone = true;
    const slow = ctx.reduced ? 1 : clamp(fin(ctx.tw?.('slowmo'), 0.16), 0.05, 1);
    const real = Math.max(0, rem - 0.18) + Math.min(rem, 0.18) / slow;
    if (real < 0.15) return;
    play(S.swell, { gain: 0.24, rate: clamp(S.swell.duration / real, 0.75, 3), prio: 8, rev: 0.6 });
  }

  // ---- update: queue, ambience one-shots. Allocates nothing while idle.
  let tDrip = 1.5, tFlick = 0.8, tMoth = 3, tRustle = 5, tPage = 7;
  function update(dt) {
    if (!live()) return;
    const now = ac.currentTime, real = clamp(now - lastAc, 0, 0.1);
    lastAc = now;
    const step = Math.max(fin(dt, real), real * 0.25);
    qClock += step;
    if (qLive) {
      for (let i = 0; i < QN; i++) {
        const t = qT[i];
        if (t < 0 || t > qClock) continue;
        qT[i] = -1; qLive--;
        const set = qKind[i] ? S.tinkleRev : S.tinkle;
        play(set[i % set.length], { gain: qGain[i], rate: qRate[i], pan: qPan[i], prio: 2, rev: 0.8, when: (i % 7) * 0.0025 });
      }
    }
    watchSwell();
    if (drawing && ctx?.state !== 'aim' && ctx?.state !== 'regrow') slack(0.05);
    if ((tDrip -= real) < 0) { tDrip = R(1.2, 4.5); play(S.drip, { gain: R(0.012, 0.035), rate: R(0.7, 1.35), pan: R(-0.9, 0.9), prio: 0, rev: 1.6 }); }
    if ((tFlick -= real) < 0) { tFlick = R(0.5, 2); play(S.flicker, { gain: R(0.008, 0.02), rate: R(0.8, 1.2), pan: R(-0.8, 0.8), prio: 0, rev: 0.3 }); }
    if ((tMoth -= real) < 0) { tMoth = R(4, 9); play(S.flutter, { gain: R(0.01, 0.02), rate: R(0.85, 1.3), pan: R(-0.9, 0.9), prio: 0, rev: 0.6 }); }
    if ((tRustle -= real) < 0) { tRustle = R(6, 13); play(S.rustle, { gain: 0.014, rate: R(0.6, 0.9), pan: R(-0.9, 0.9), prio: 0 }); }
    if ((tPage -= real) < 0) { tPage = R(8, 17); play(S.pages, { gain: 0.016, rate: R(0.8, 1.1), pan: R(-0.9, 0.9), prio: 0 }); }
  }

  // ---- bus
  const on = (n, fn) => ctx?.bus?.on?.(n, fn);
  on('draw', (e) => draw(e?.pull));
  on('cancel', () => slack(0.08));
  on('release', (e = {}) => {
    const p = clamp(fin(e.pull, 0.8), 0, 1);
    slack(0.03); swellDone = false;
    play(S.thrum, { gain: 0.2 + 0.16 * p, rate: 0.9 + 0.2 * p, prio: 7, rev: 0.5 });
    play(S.whoosh, { gain: 0.09 + 0.09 * p, rate: 0.85 + 0.35 * p, when: 0.02, prio: 6, rev: 0.7 });
  });
  on('bounce', bounce);
  on('break', brk);
  on('arrowend', (e) => {
    const pan = clamp(fin(e?.pos?.x, 0) / 7, -0.7, 0.7);
    play(S.flutter, { gain: 0.07, rate: 1.4, pan, prio: 3, rev: 1 });
    play(S.tinkleRev[0], { gain: 0.04, rate: semi(7), pan, prio: 3, rev: 1.4 });
  });
  on('stage', () => { swellDone = false; regrow(); });
  on('end', end);
  on('ui', () => play(S.tinkle[0], { gain: 0.05, rate: semi(12), prio: 6, rev: 0.4 }));

  // ---- unlock / hide (L-HB-2). pointerup too: touch only grants activation there.
  function resume() {
    if (offline) return Promise.resolve(true);
    if (!Ctor || document.hidden) return Promise.resolve(false);
    try {
      if (!ac || ac.state === 'closed') { voices.length = 0; build(new Ctor({ latencyHint: 'interactive' })); }
      if (ac.state === 'running') return Promise.resolve(true);
      return ac.resume().then(() => {
        lastAc = ac.currentTime;
        if (document.hidden) { ac.suspend().catch(() => {}); return false; }
        return true;
      }).catch(() => false);
    } catch { return Promise.resolve(false); }          // no audio device: the game runs silent
  }
  if (offline) build(opts.context);
  else if (Ctor) {
    for (const n of ['pointerdown', 'pointerup', 'keydown']) win.addEventListener(n, () => { resume(); }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!ac) return;
      if (document.hidden) ac.suspend().catch(() => {});
      else resume();
    });
  }

  function level() {
    if (vol) vol.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, 0.02);
  }
  return {
    update,
    setTier(t) { tier = fin(t, tier); },
    setVolume(v) { volume = clamp(fin(v, volume), 0, 1); level(); },
    setMuted(m) { muted = !!m; level(); },
    resume,
    tinkle,
    debug: () => ({ state: ac?.state ?? 'none', muted, volume, target: muted ? 0 : volume, voices: voices.length, peakVoices, stolen, dropped, queued: qLive, ac, nodes, samples: S }),
  };
}
