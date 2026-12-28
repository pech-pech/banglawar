// Glass Archery audio (maker A). All WebAudio synth, no assets. Samples are synthesised once at boot
// into AudioBuffers, so playing a sound is one source + gain + pan (cheap on a phone).
// The level is baked: glass hall, green fields (OUTDOOR), or one of the new worlds (NEW_WORLD, record WS below).
// Every level has the tail-camera air (bus 'hold') and the same notes for break and bounce.
// Chain: voices -> mix (+ hall or open-air reverb) -> compressor -> trim -> soft ceiling (< .87) -> volume.
import { mulberry32, clamp, OUTDOOR, NEW_WORLD, LEVEL, WORLD } from './layout.js';
import { makeLookSound } from './look-audio.js';
import { makeBarrierSound } from './barrier-audio.js';
import { poseOf } from './barriers.js';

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
const chirp = (d, at, sec, f0, f1, amp) => {                 // gliding whistle with a soft edge
  const i0 = (at * SR) | 0, n = Math.min(d.length - i0, (sec * SR) | 0);
  for (let i = 0, ph = 0; i < n; i++) {
    const u = i / n, e = Math.sin(Math.PI * u);
    ph += TAU * (f0 + (f1 - f0) * u) / SR;
    d[i0 + i] += (Math.sin(ph) + 0.12 * Math.sin(2 * ph)) * e * e * amp;
  }
};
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
  // ambience (the new worlds bring their own)
  if (!NEW_WORLD) S.drip = buffer(0.25, (d) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / SR;
      ph += TAU * (900 + 900 * Math.min(1, t / 0.05)) / SR;
      d[i] = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.035);
    }
  });
  if (!NEW_WORLD) S.flicker = buffer(0.35, (d) => {
    for (let k = 0; k < 7; k++) noise(d, rnd, R(0, 0.3), R(0.004, 0.02), () => R(500, 1400), 1.2, (u) => Math.sin(Math.PI * u), 'band', R(0.3, 1));
  });
  S.flutter = buffer(0.8, (d) => noise(d, rnd, 0, 0.8, () => 750, 1.1,
    (u, t) => Math.sin(Math.PI * u) * Math.pow(0.5 + 0.5 * Math.sin(TAU * 27 * t), 3), 'band'));
  if (!NEW_WORLD) S.rustle = buffer(0.9, (d) => {
    for (let k = 0; k < 40; k++) {
      const at = R(0, 0.82), w = Math.sin(Math.PI * at / 0.9);
      noise(d, rnd, at, R(0.01, 0.06), () => R(2500, 6000), 0.7, (u) => Math.sin(Math.PI * u), 'band', w * R(0.2, 0.8));
    }
  });
  if (!NEW_WORLD) S.pages = buffer(0.6, (d) => {
    for (let k = 0; k < 6; k++) noise(d, rnd, k * 0.08 + R(0, 0.02), 0.06, (u) => 1800 + 2500 * u, 0.8, (u) => Math.pow(Math.sin(Math.PI * u), 2), 'band', 1 - k * 0.11);
  });
  if (!NEW_WORLD) S.air = buffer(3, (d) => noise(d, rnd, 0, 3, () => 900, 0.6, () => 1, 'low'));
  // tail camera / flight air: flat noise for a loop (no fade, so no blip at the seam)
  S.hiss = new AudioBuffer({ length: 2 * SR, sampleRate: SR, numberOfChannels: 1 });
  const h = S.hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = rnd() * 2 - 1;
  if (NEW_WORLD) worldSamples(S, rnd, R);
  else if (OUTDOOR) fieldSamples(S, rnd, R);
  coverSamples(S, mulberry32(0x1eaf));      // its own stream: the other samples stay as they were
  return S;
}

// the plants over the glass: they grow, and on the first hit they go one of four ways (S.cover[fx - 1])
function coverSamples(S, rnd) {
  const R = (a, b) => a + (b - a) * rnd();
  const soft = (u) => Math.sin(Math.PI * u);
  const leaves = (d, n, at, lo, hi, w0, w1, amp = () => 1) => {   // many small leaf or twig contacts
    for (let k = 0; k < n; k++) { const t = at(), f = R(lo, hi); noise(d, rnd, t, R(w0, w1), () => f, 0.9, soft, 'band', amp(t) * R(0.2, 1)); }
  };
  S.grow = buffer(2.2, (d) => leaves(d, 110, () => R(0, 2.1), 1800, 5200, 0.008, 0.05, (t) => soft(t / 2.16)));
  S.cover = [
    buffer(1.1, (d) => {                                       // leaf burst: a rustle all at once over a soft thud
      leaves(d, 90, () => 0.9 * Math.pow(rnd(), 2.2), 1500, 6500, 0.008, 0.045, (t) => (1 - t) * (1 - t) * 0.9);
      noise(d, rnd, 0, 0.35, (u) => 3600 - 1800 * u, 0.7, (u) => Math.min(1, u * 30) * (1 - u) * (1 - u), 'band', 0.7);
      glide(d, 0, 0.3, (u) => 130 - 70 * u, (u) => Math.min(1, u * 40) * (1 - u) * (1 - u), 0.9);
    }),
    buffer(1.9, (d) => {                                       // petal swirl: air that turns and climbs, with a shimmer
      noise(d, rnd, 0, 1.9, (u) => 900 + 4600 * u * u, 2.4, (u) => Math.min(1, u * 8) * (1 - u) * (0.65 + 0.35 * Math.sin(TAU * (4 * u + 5 * u * u))), 'band', 0.5);
      [0, 2, 4, 7, 9, 12, 14, 16].forEach((s, i) => {
        partial(d, D4 * 4 * semi(s), 0.09, 0.16, 0.05 + i * 0.13, 0.03);
        partial(d, D4 * 4 * semi(s) * 1.006, 0.06, 0.18, 0.07 + i * 0.13, 0.04);
      });
    }),
    buffer(2.1, (d) => {                                       // burn: a breath of fire, then crackle that dies
      noise(d, rnd, 0, 1.1, (u) => 280 + 1700 * Math.pow(Math.sin(Math.PI * Math.sqrt(u)), 2), 0.7, (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.4)), 1.5), 'band', 0.9);
      noise(d, rnd, 0.05, 2, () => 420, 0.7, (u) => Math.min(1, u * 8) * (1 - u) * (1 - u), 'band', 0.35);
      for (let k = 0; k < 70; k++) { const t = 0.08 + 1.9 * Math.pow(rnd(), 1.7), f = R(1400, 6000); noise(d, rnd, t, R(0.002, 0.008), () => f, 1.4, (u) => (1 - u) * (1 - u), 'band', (1 - t / 2.05) * R(0.3, 1.3)); }
    }),
    buffer(2.2, (d) => {                                       // wither: dry crumble, then the wind takes the dust
      leaves(d, 150, () => 1.1 * Math.pow(rnd(), 1.4), 900, 4200, 0.002, 0.012, (t) => 1.2 - t);
      noise(d, rnd, 0.35, 1.8, (u) => 420 + 380 * Math.sin(Math.PI * Math.pow(u, 0.7)) - 180 * u, 3.2, (u) => Math.pow(Math.sin(Math.PI * u), 2), 'band', 0.28);
    }),
  ];
}

// open green fields: dry grass, stone tick, three far birds, a bee
function fieldSamples(S, rnd, R) {
  S.grass = [0, 1].map(() => buffer(2.4, (d) => {              // many dry blades, thickest mid-gust
    for (let k = 0; k < 220; k++) {
      const at = R(0, 2.3), w = Math.pow(Math.sin(Math.PI * at / 2.4), 2), f = R(2800, 7500);
      noise(d, rnd, at, R(0.008, 0.05), () => f, 0.8, (u) => Math.sin(Math.PI * u), 'band', w * R(0.15, 0.7));
    }
    noise(d, rnd, 0, 2.4, () => 3600, 0.7, (u) => Math.pow(Math.sin(Math.PI * u), 2), 'band', 0.12);
  }));
  S.tick = buffer(0.09, (d) => {                               // arrow tip on drystone: dry, no ring
    noise(d, rnd, 0, 0.018, () => 3100, 1.1, (u) => (1 - u) * (1 - u), 'band', 1.2);
    partial(d, 820, 0.5, 0.008); partial(d, 2150, 0.3, 0.005); partial(d, 240, 0.4, 0.012);
  });
  S.birds = [
    buffer(1.6, (d) => {                                       // lark: a fast rolling trill
      for (let k = 0, t = 0; k < 16; k++, t += R(0.07, 0.1)) { const f = R(3200, 4600); chirp(d, t, R(0.04, 0.065), f, f * R(0.8, 1.3), R(0.5, 1)); }
    }),
    buffer(1.1, (d) => { chirp(d, 0, 0.32, 2450, 2380, 1); chirp(d, 0.48, 0.45, 1960, 1840, 0.85); }),   // two falling notes
    buffer(0.7, (d) => { for (let k = 0; k < 3; k++) chirp(d, k * 0.17, 0.09, 2900 + 250 * k, 4300 + 200 * k, 1 - 0.2 * k); }),
  ];
  S.bee = buffer(3, (d) => {
    for (let i = 0, ph = 0; i < d.length; i++) {
      const t = i / SR, u = t / 3, e = Math.sin(Math.PI * u);
      ph += TAU * (212 + 14 * Math.sin(TAU * 1.7 * t) + 6 * Math.sin(TAU * 11 * t) - 16 * u) / SR;
      d[i] = (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.33 * Math.sin(3 * ph) + 0.2 * Math.sin(4 * ph))
           * (0.85 + 0.15 * Math.sin(TAU * 27 * t)) * e * e * e;
    }
  });
}

// ---------------------------------------------------------------- the eight new worlds (slice 3)
// One record per world, only the one of this page is ever built. All of it is data for the shared player below:
// ir      room echo {len, pre, tau, on (soft start), dark (0 bright..1 closed), slaps [[s, gain]], e energy}, wet = its return level
// loops   the steady bed {buf, type, f, q, g, wide, gustG, gustF, lfo}; level = g + gustG * gust, colour = f + gustF * gust
// tones   slow warm sines [hz, level, breath hz] (moon only)
// spots   sounds now and then {s sample set, at first, every [a, b], g, rate, rev, lp, pan, twice (chance to answer), notes}
// hits    arrow on a surface, by block kind, wall = the yard edge; g gain
// settle  shards landing {s, g, rate, lp, share (rest is the thin glass tinkle), tink its level}, hush = the long one after a break
const WORLD_SOUND = {
  lake: { ir: { len: 2.4, pre: 0.05, tau: 0.42, on: 0.05, dark: 0.35, slaps: [[0.19, 0.16], [0.33, -0.1], [0.52, 0.06]], e: 0.6 }, wet: 0.6,
    gust: { len: [4, 8], gap: [2, 7] },
    loops: [{ buf: 'wind', type: 'bandpass', f: 1250, q: 1.1, g: 0.034, gustG: 0.055, gustF: 700, lfo: 0.07 }],
    spots: [{ s: 'groan', at: 2.5, every: [7, 15], g: [0.05, 0.1], rate: [0.75, 1.25], rev: 1.5, lp: 900 },
      { s: 'pew', at: 6, every: [9, 21], g: [0.012, 0.026], rate: [0.75, 1.2], rev: 2, lp: 3200, twice: 0.35 }],
    hits: { wall: 'ice', box: 'ice', g: 0.15 }, settle: { s: 'snow', g: 0.075, rate: [0.8, 1.3], share: 0.75, tink: 0.45 }, hush: 0.09 },
  clouds: { ir: { len: 1.5, pre: 0.04, tau: 0.26, on: 0.12, dark: 0.6, slaps: [], e: 0.4 }, wet: 0.55,
    gust: { len: [4, 9], gap: [1, 5] },
    loops: [{ buf: 'wind', type: 'bandpass', f: 720, q: 0.6, g: 0.056, gustG: 0.07, gustF: 480, lfo: 0.06 }],
    spots: [{ s: 'rope', at: 1.8, every: [4, 9], g: [0.025, 0.05], rate: [0.8, 1.2], rev: 0.5, lp: 2600 },
      { s: 'farbell', at: 4, every: [8, 17], g: [0.016, 0.028], rate: [1, 1], rev: 2, lp: 2000, twice: 0.5, notes: [-12, -5, 0, -8] }],
    hits: { wall: 'pier', box: 'pier', g: 0.24 }, settle: { s: 'puff', g: 0.05, rate: [0.8, 1.3], share: 0.6, tink: 0.45 }, hush: 0.05 },
  desert: { ir: { len: 0.8, pre: 0.03, tau: 0.12, on: 0.01, dark: 0.3, slaps: [[0.067, 0.2], [0.118, -0.13], [0.19, 0.07]], e: 0.4 }, wet: 0.55,
    gust: { len: [3, 7], gap: [1, 5] },
    loops: [{ buf: 'wind', type: 'lowpass', f: 380, q: 0.5, g: 0.085, gustG: 0.14, gustF: 420, lfo: 0.08 },
      { buf: 'wind', type: 'bandpass', f: 4600, q: 0.7, g: 0.007, gustG: 0.05, gustF: 1300, rate: 1.4 }],
    spots: [{ s: 'sand', at: 3, every: [5, 11], g: [0.018, 0.034], rate: [0.7, 1.1], rev: 0.2, lp: 7000 }],
    hits: { wall: 'sandstone', box: 'sandstone', mirror: 'bronze', g: 0.2 }, settle: { s: 'grit', g: 0.065, rate: [0.8, 1.4], share: 0.65, tink: 0.45 }, hush: 0.05 },
  river: { ir: { len: 1.0, pre: 0.02, tau: 0.17, on: 0.02, dark: 0.55, slaps: [[0.05, 0.13], [0.12, 0.07]], e: 0.45 }, wet: 0.55,
    loops: [{ buf: 'water', type: 'lowpass', f: 2600, q: 0.5, g: 0.075, wide: 0.6, lfo: 0.09 },
      { buf: 'crickets', type: 'highpass', f: 2500, q: 0.5, g: 0.022, lfo: 0.043 }],
    spots: [{ s: 'moor', at: 2, every: [3.5, 9], g: [0.03, 0.06], rate: [0.8, 1.25], rev: 0.8, lp: 1800, twice: 0.5, gap: [0.25, 0.6] }],
    hits: { wall: 'plank', box: 'plank', g: 0.22 }, settle: { s: 'plip', g: 0.06, rate: [0.7, 1.5], share: 0.85, tink: 0.4 }, hush: 0.06 },
  autumn: { ir: { len: 1.2, pre: 0.015, tau: 0.2, on: 0.03, dark: 0.65, slaps: [[0.031, 0.14], [0.054, -0.12], [0.083, 0.1], [0.127, -0.08], [0.171, 0.06]], e: 0.4 }, wet: 0.55,
    gust: { len: [3, 7], gap: [1, 4] },
    loops: [{ buf: 'wind', type: 'lowpass', f: 520, q: 0.5, g: 0.05, gustG: 0.12, gustF: 750, lfo: 0.07 },
      { buf: 'leaves', type: 'highpass', f: 900, q: 0.5, g: 0.024, gustG: 0.09, gustF: 0, wide: 0.7 }],
    spots: [{ s: 'bird', at: 3, every: [6, 15], g: [0.01, 0.02], rate: [0.92, 1.06], rev: 1.6, lp: 4200, twice: 0.35 },
      { s: 'leaf', at: 1.5, every: [2, 6], g: [0.015, 0.03], rate: [0.8, 1.3], rev: 0.3 }],
    hits: { wall: 'mossrock', box: 'mossrock', round: 'bark', g: 0.24 }, settle: { s: 'leaf', g: 0.06, rate: [0.9, 1.5], share: 0.7, tink: 0.4 }, hush: 0.06 },
  forge: { ir: { len: 2.2, pre: 0.025, tau: 0.38, on: 0.03, dark: 0.75, slaps: [[0.041, 0.18], [0.077, -0.14], [0.13, 0.1]], e: 0.75 }, wet: 0.65,
    loops: [{ buf: 'rumble', type: 'lowpass', f: 420, q: 0.5, g: 0.07, lfo: 0.09 },
      { buf: 'bubbling', type: 'lowpass', f: 1500, q: 0.5, g: 0.045, wide: 0.5, lfo: 0.13 }],
    spots: [{ s: 'hammer', at: 3, every: [7, 14], g: [0.022, 0.034], rate: [0.97, 1.03], rev: 2, lp: 1700, twice: 0.75, gap: [0.72, 0.78] },
      { s: 'blob', at: 1.2, every: [1.5, 5], g: [0.02, 0.045], rate: [0.7, 1.3], rev: 0.7 }],
    hits: { wall: 'iron', box: 'iron', g: 0.17 }, settle: { s: 'cinder', g: 0.05, rate: [0.8, 1.3], share: 0.45, tink: 0.5 }, hush: 0.05 },
  moon: { ir: { len: 2.8, pre: 0.03, tau: 0.6, on: 0.25, dark: 0.55, slaps: [], e: 0.8 }, wet: 0.7,
    loops: [{ buf: 'wind', type: 'lowpass', f: 300, q: 0.5, g: 0.008, lfo: 0.05 }],
    tones: [[D4 / 2, 0.0062, 0.041], [D4 * semi(7) / 2, 0.0046, 0.029], [D4 * semi(2), 0.0028, 0.053], [D4 * semi(6), 0.0014, 0.023]],
    spots: [],
    hits: { wall: 'moonstone', box: 'moonstone', g: 0.2 }, settle: { s: 'silver', g: 0.028, rate: [1, 1], share: 0.6, tink: 0.4, notes: true }, hush: 0.02 },
  storm: { ir: { len: 0.9, pre: 0.02, tau: 0.15, on: 0.01, dark: 0.45, slaps: [[0.028, 0.16], [0.061, -0.1]], e: 0.4 }, wet: 0.5,
    gust: { len: [3, 6], gap: [0.5, 3] },
    loops: [{ buf: 'rain', type: 'highpass', f: 700, q: 0.5, g: 0.085, gustG: 0.04, gustF: 0, wide: 0.75 },
      { buf: 'wind', type: 'bandpass', f: 420, q: 0.8, g: 0.05, gustG: 0.1, gustF: 330, lfo: 0.09 }],
    spots: [{ s: 'wave', at: 0.8, every: [4, 7.5], g: [0.06, 0.12], rate: [0.8, 1.15], rev: 0.5, lp: 3500 },
      { s: 'thunder', at: 7, every: [14, 32], g: [0.09, 0.16], rate: [0.8, 1.15], rev: 1, lp: 700 }],
    hits: { wall: 'wetstone', box: 'wetstone', g: 0.22 }, settle: { s: 'plip', g: 0.05, rate: [0.9, 1.7], share: 0.5, tink: 0.5 }, hush: 0.05 },
};
const WS = NEW_WORLD ? WORLD_SOUND[LEVEL] ?? WORLD_SOUND.clouds : null;

// a loop without a seam: what would come after the end is blended into the start
function loopBuffer(sec, fill, mix = 0.3) {
  const n = (sec * SR) | 0, m = (mix * SR) | 0, t = new Float32Array(n + m);
  fill(t);
  for (let i = 0; i < m; i++) { const a = i / m * Math.PI / 2; t[i] = t[i] * Math.sin(a) + t[n + i] * Math.cos(a); }
  const b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }), d = b.getChannelData(0);
  let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(t[i]));
  for (let i = 0; i < n; i++) d[i] = t[i] / peak;
  return b;
}
// one gliding tone; f and env are functions of 0..1
function glide(d, at, sec, f, env, amp = 1) {
  const i0 = (at * SR) | 0, n = Math.min(d.length - i0, (sec * SR) | 0);
  for (let i = 0, ph = 0; i < n; i++) { const u = i / n; ph += TAU * f(u) / SR; d[i0 + i] += Math.sin(ph) * env(u) * amp; }
}
const bell2 = (u) => Math.pow(Math.sin(Math.PI * u), 2), hump = (u) => Math.sin(Math.PI * u), fall = (u) => (1 - u) * (1 - u);

function worldSamples(S, rnd, R) {
  const many = (n, sec, fill) => Array.from({ length: n }, (_, i) => buffer(sec, (d) => fill(d, i)));
  // an arrow tip on something: modes [hz, level, decay s], and the contact noise {f, sec, level}
  const hit = (sec, modes, f, len, amp) => buffer(sec, (d) => {
    for (const [hz, a, tau] of modes) partial(d, hz, a, tau, 0, 0.0008);
    noise(d, rnd, 0, len, () => f, 0.9, fall, 'band', amp);
  });
  const puff = (n, sec, f, q = 0.6) => many(n, sec, (d) => noise(d, rnd, 0, sec, (u) => R(0.97, 1.03) * f * (1.2 - 0.6 * u), q, (u) => Math.min(1, u / 0.08) * fall(u), 'band'));
  const grains = (d, n, sec, lo, hi, w0, w1, w = () => 1) => {
    for (let k = 0; k < n; k++) { const at = R(0, sec), f = R(lo, hi); noise(d, rnd, at, R(w0, w1), () => f, 1, hump, 'band', w(at / sec) * R(0.2, 1)); }
  };
  const drop = (d, at, f, amp, tau = 0.03) => glide(d, at, tau * 6, (u) => f * (1 + 0.9 * Math.min(1, u * 4)), (u) => Math.min(1, u * 60) * Math.exp(-u * 6) * (1 - u), amp);
  if (WS.loops.some((l) => l.buf === 'wind')) S.wind = loopBuffer(5, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; });

  ({
    lake() {
      S.groan = many(1, 4.2, (d) => {                             // the ice sheet shifting far out: slow bent low tones
        const f0 = 86;                                          // one sample, the pitch differs each time
        for (const [m, a] of [[1, 1], [2.02, 0.7], [3.1, 0.4], [4.7, 0.2]]) {
          glide(d, 0, 4.2, (u) => f0 * m * (1 - 0.32 * u + 0.05 * Math.sin(9 * u + m) + 0.02 * Math.sin(41 * u)), (u) => bell2(Math.pow(u, 0.6)) * (0.7 + 0.3 * Math.sin(u * 60 + m)), a);
        }
        noise(d, rnd, 0, 4.2, (u) => 260 - 120 * u, 3, (u) => bell2(Math.pow(u, 0.5)), 'band', 0.5);
      });
      S.pew = many(2, 0.9, (d) => {                             // a crack running through the sheet: highs come first
        const top = R(2200, 3000);
        glide(d, 0, 0.85, (u) => 170 + top * Math.exp(-u * 9), (u) => Math.min(1, u * 90) * Math.exp(-u * 5) * (1 - u), 1);
        glide(d, 0.012, 0.8, (u) => 260 + 1.6 * top * Math.exp(-u * 13), (u) => Math.min(1, u * 90) * Math.exp(-u * 8) * (1 - u), 0.4);
      });
      S.ice = hit(0.9, [[D4 * 4, 0.7, 0.16], [D4 * 6.02, 0.55, 0.12], [D4 * 9.1, 0.4, 0.08], [D4 * 13.4, 0.25, 0.04], [310, 0.5, 0.02]], 5200, 0.014, 0.8);
      S.snow = many(3, 0.32, (d) => { noise(d, rnd, 0, 0.32, () => 3800, 0.5, (u) => Math.min(1, u / 0.12) * fall(u), 'band', 0.8); grains(d, 14, 0.24, 2500, 7000, 0.004, 0.014, (u) => 1 - u); });
      S.hush = buffer(2, (d) => { noise(d, rnd, 0, 2, (u) => 5200 - 3000 * u, 0.5, (u) => Math.min(1, u / 0.1) * fall(u), 'band'); grains(d, 120, 1.7, 3000, 8000, 0.004, 0.02, fall); });
    },
    clouds() {
      S.rope = many(3, 1.3, (d) => {                            // a mooring line taking the load
        const f = R(260, 380);
        for (let t = 0.02, k = R(0.05, 0.07); t < 1.15; t += k * R(0.85, 1.15)) {
          const a = hump(t / 1.2) * R(0.5, 1);
          partial(d, f * (1 + 0.3 * t), a, 0.012, t, 0.001); partial(d, f * 2.7, a * 0.4, 0.006, t, 0.001);
          k = 0.022 + 0.05 * Math.abs(t - 0.6);
        }
      });
      S.farbell = [buffer(3.6, (d) => {
        for (const [m, a, tau] of [[0.5, 0.3, 1], [1, 1, 0.9], [1.002, 0.5, 0.9], [2, 0.4, 0.5], [2.99, 0.18, 0.3], [4.1, 0.1, 0.16]]) partial(d, D4 * 2 * m, a, tau, 0, 0.006);
      })];
      S.pier = hit(0.45, [[147, 1, 0.055], [331, 0.7, 0.035], [612, 0.4, 0.022], [1130, 0.2, 0.012]], 1700, 0.02, 0.7);
      S.puff = puff(3, 0.4, 1100);
      S.hush = puff(1, 1.4, 1500)[0];
    },
    desert() {
      S.sand = many(2, 2.2, (d) => { grains(d, 220, 2.1, 4200, 9000, 0.003, 0.016, bell2); noise(d, rnd, 0, 2.2, () => 6200, 0.6, bell2, 'band', 0.3); });
      S.bronze = buffer(2, (d) => {                             // a struck mirror: a small bright gong, tuned to the bell
        for (const [m, a, tau] of [[1, 0.8, 0.4], [1.006, 0.5, 0.42], [1.5, 0.5, 0.3], [2.52, 0.4, 0.22], [3.74, 0.35, 0.14], [5.1, 0.25, 0.08], [7.3, 0.15, 0.04]]) partial(d, D4 * m, a, tau, 0, 0.0012);
        noise(d, rnd, 0, 0.012, () => 3600, 1, fall, 'band', 0.5);
      });
      S.sandstone = hit(0.16, [[210, 0.6, 0.016], [540, 0.4, 0.01], [1300, 0.2, 0.006]], 1900, 0.03, 1);
      S.grit = many(3, 0.26, (d) => { noise(d, rnd, 0, 0.2, () => 2600, 0.6, (u) => Math.min(1, u / 0.06) * fall(u), 'band', 0.8); grains(d, 16, 0.2, 3000, 7000, 0.003, 0.01, (u) => 1 - u); });
      S.hush = buffer(1.4, (d) => { grains(d, 130, 1.3, 3000, 8000, 0.003, 0.014, fall); noise(d, rnd, 0, 1.4, () => 3600, 0.6, (u) => Math.min(1, u / 0.08) * fall(u), 'band', 0.3); });
    },
    river() {
      S.water = loopBuffer(6, (d) => {
        noise(d, rnd, 0, 7, (u) => 520 + 130 * Math.sin(u * 40) + 90 * Math.sin(u * 97), 0.7, (u) => 0.75 + 0.25 * Math.sin(u * 61), 'band', 0.8);
        for (let k = 0; k < 170; k++) drop(d, R(0, 6.2), R(380, 1300), R(0.05, 0.28), R(0.012, 0.035));
      });
      S.crickets = loopBuffer(7, (d) => {                       // two singers, each with its own beat
        for (const [f, beat, amp, t0] of [[4180, 0.62, 1, 0.4], [4720, 0.83, 0.5, 0.7]]) {
          for (let t = t0; t < 6.6; t += beat * R(0.92, 1.1)) {
            if (rnd() < 0.22) continue;
            for (let p = 0; p < 4; p++) glide(d, t + p * 0.034, 0.022, () => f, bell2, amp * (0.7 + 0.1 * p));
          }
        }
      });
      S.moor = many(3, 0.3, (d) => { const f = R(180, 260); partial(d, f, 1, 0.04, 0, 0.003); partial(d, f * 2.3, 0.4, 0.022, 0, 0.002); partial(d, f * 4.1, 0.12, 0.01); });
      S.plank = hit(0.35, [[236, 1, 0.04], [548, 0.7, 0.028], [1190, 0.4, 0.016], [2100, 0.15, 0.008]], 2300, 0.014, 0.6);
      S.plip = many(3, 0.3, (d) => { drop(d, 0, R(650, 900), 1, 0.028); if (rnd() < 0.7) drop(d, R(0.05, 0.09), R(1000, 1500), 0.4, 0.018); });
      S.hush = buffer(1.5, (d) => { noise(d, rnd, 0, 0.7, (u) => 2600 - 1600 * u, 0.6, (u) => Math.min(1, u / 0.06) * fall(u), 'band', 0.8); for (let k = 0; k < 26; k++) { const t = 1.25 * Math.pow(rnd(), 1.4); drop(d, t, R(500, 1500), 0.7 - 0.45 * t, R(0.012, 0.03)); } });
      S.pop = buffer(0.25, (d) => { noise(d, rnd, 0, 0.2, (u) => 900 - 500 * u, 0.8, (u) => Math.min(1, u / 0.05) * fall(u), 'band'); partial(d, 180, 0.5, 0.025, 0, 0.002); });
    },
    autumn() {
      S.leaves = loopBuffer(6, (d) => { grains(d, 900, 6.25, 2200, 6500, 0.006, 0.04); noise(d, rnd, 0, 7, () => 3400, 0.6, () => 1, 'band', 0.12); });
      S.leaf = many(3, 0.5, (d) => grains(d, 24, 0.44, 1800, 5200, 0.005, 0.035, hump));
      S.bird = [
        buffer(1.3, (d) => { chirp(d, 0, 0.36, 2650, 2560, 1); chirp(d, 0.5, 0.5, 2130, 2050, 0.8); }),
        buffer(0.9, (d) => { for (let k = 0; k < 4; k++) chirp(d, k * 0.19, 0.08, 3500 - 180 * k, 2700 - 120 * k, 1 - 0.15 * k); }),
      ];
      S.bark = hit(0.3, [[168, 1, 0.034], [372, 0.55, 0.02], [790, 0.25, 0.011]], 1250, 0.035, 1);
      S.mossrock = hit(0.16, [[230, 0.5, 0.014], [760, 0.3, 0.007]], 2100, 0.02, 1);
      S.hush = buffer(1.5, (d) => grains(d, 90, 1.4, 1800, 6000, 0.006, 0.04, fall));
    },
    forge() {
      S.rumble = loopBuffer(6, (d) => {
        noise(d, rnd, 0, 7, (u) => 110 + 30 * Math.sin(u * 23), 0.9, (u) => 0.8 + 0.2 * Math.sin(u * 37), 'low');
        noise(d, rnd, 0, 7, () => 260, 1.2, (u) => 0.5 + 0.5 * Math.sin(u * 53), 'band', 0.35);
      });
      const blob = (d, at, f, amp) => { glide(d, at, 0.16, (u) => f * (1 + 1.1 * u), (u) => Math.min(1, u * 12) * fall(u), amp); noise(d, rnd, at + 0.09, 0.05, () => f * 4, 1, fall, 'band', amp * 0.3); };
      S.bubbling = loopBuffer(6, (d) => { for (let k = 0; k < 90; k++) blob(d, R(0, 6.1), R(110, 330), R(0.15, 0.8)); });
      S.blob = many(3, 0.5, (d) => { blob(d, 0, R(90, 150), 1); if (rnd() < 0.7) blob(d, R(0.12, 0.25), R(160, 260), 0.5); });
      S.hammer = [buffer(1.6, (d) => { for (const [m, a, tau] of [[1, 1, 0.3], [1.5, 0.5, 0.22], [2.76, 0.6, 0.2], [4.1, 0.3, 0.1], [5.4, 0.25, 0.07]]) partial(d, D4 * 2 * m, a, tau); noise(d, rnd, 0, 0.03, () => 1800, 0.8, fall, 'band', 1); })];
      S.iron = hit(0.9, [[D4 * 1.5, 0.6, 0.11], [D4 * 2, 0.6, 0.15], [D4 * 4.03, 0.5, 0.13], [D4 * 6.7, 0.35, 0.07], [D4 * 10.2, 0.2, 0.035]], 3000, 0.012, 0.9);
      S.cinder = many(3, 0.35, (d) => { noise(d, rnd, 0, 0.35, () => 5200, 0.6, (u) => Math.min(1, u / 0.04) * fall(u), 'high', 0.35); partial(d, R(600, 900), 0.8, 0.012); partial(d, R(1500, 2300), 0.4, 0.007); });
      S.hush = buffer(1.6, (d) => { noise(d, rnd, 0, 1.6, () => 4200, 0.5, (u) => Math.min(1, u / 0.05) * fall(u), 'band', 0.4); grains(d, 60, 1.4, 1200, 5000, 0.002, 0.008, fall); });
      S.ignite = buffer(1.2, (d) => {                           // the flame takes: a soft low thump, then a roaring breath
        noise(d, rnd, 0, 1.2, (u) => 260 + 1500 * bell2(Math.pow(u, 0.5)), 0.7, (u) => Math.pow(hump(Math.pow(u, 0.4)), 1.5), 'band', 1);
        noise(d, rnd, 0.02, 0.8, () => 3800, 0.7, (u) => bell2(Math.pow(u, 0.5)), 'band', 0.3);
        glide(d, 0, 0.35, (u) => 120 - 60 * u, (u) => Math.min(1, u * 20) * fall(u), 0.7);
      });
      S.crackle = loopBuffer(3, (d) => {
        noise(d, rnd, 0, 4, (u) => 420 + 160 * Math.sin(u * 90), 0.7, (u) => 0.7 + 0.3 * Math.sin(u * 137), 'band', 0.5);
        for (let k = 0; k < 85; k++) { const f = R(1400, 6000); noise(d, rnd, R(0, 3.2), R(0.002, 0.008), () => f, 1.4, fall, 'band', R(0.3, 1.2)); }
      }, 0.2);
      S.lid = buffer(0.9, (d) => {                              // black lava glass giving way: low, dry, no ring
        noise(d, rnd, 0, 0.05, () => 1100, 0.7, (u) => Math.exp(-u * 6), 'band', 1.5);
        for (let k = 0; k < 12; k++) partial(d, 130 * Math.pow(6, rnd()), R(0.15, 0.45), R(0.015, 0.05), R(0, 0.05));
        glide(d, 0, 0.4, (u) => 105 - 50 * u, (u) => Math.min(1, u * 40) * fall(u), 1);
        for (let k = 0; k < 18; k++) { const t = 0.05 + 0.7 * Math.pow(rnd(), 1.5), f = R(400, 1700); noise(d, rnd, t, R(0.006, 0.025), () => f, 1.2, fall, 'band', 0.8 * (1 - t)); }
      });
    },
    moon() {
      S.moonstone = hit(0.4, [[156, 1, 0.05], [318, 0.5, 0.03], [D4 * 2, 0.15, 0.08]], 700, 0.02, 0.4);
      S.silver = [0, 1].map(() => buffer(1.6, (d) => { partial(d, D4 * 4, 1, 0.3, 0, 0.012); partial(d, D4 * 4 * R(1.002, 1.004), 0.6, 0.32, 0, 0.012); partial(d, D4 * 8.02, 0.15, 0.12, 0, 0.006); }));
      S.hush = buffer(2.6, (d) => noise(d, rnd, 0, 2.6, (u) => 1500 - 700 * u, 0.6, (u) => bell2(Math.pow(u, 0.5)), 'band'));
    },
    storm() {
      S.rain = loopBuffer(5, (d) => {
        noise(d, rnd, 0, 6, () => 4800, 0.4, () => 1, 'band', 0.28);
        grains(d, 1300, 5.27, 1800, 8000, 0.002, 0.008);
      });
      S.wave = many(1, 5, (d) => {                              // rises, breaks on the rock, drains away
        const e = (u) => (u < 0.34 ? Math.pow(u / 0.34, 2.2) : Math.exp(-(u - 0.34) * 5) * (1 - u) / 0.66);
        noise(d, rnd, 0, 5, (u) => 260 + 1500 * e(u), 0.6, e, 'band');
        noise(d, rnd, 0, 5, () => 150, 0.8, (u) => bell2(Math.pow(u, 0.7)), 'low', 0.6);
        noise(d, rnd, 1.6, 3.2, (u) => 4600 - 1800 * u, 0.6, (u) => Math.min(1, u / 0.08) * fall(u), 'band', 0.3);
      });
      S.thunder = many(2, 6, (d) => {
        for (let k = 0; k < 6; k++) { const at = k ? R(0.1, 3) : 0, f = R(70, 190); noise(d, rnd, at, R(1.5, 2.8), (u) => f * (1.5 - 0.8 * u), 0.9, (u) => Math.min(1, u / 0.12) * fall(u), 'low', (1 - at / 4) * R(0.5, 1)); }
        noise(d, rnd, 0, 5, () => 330, 0.8, (u) => Math.min(1, u / 0.05) * Math.exp(-u * 5) * (1 - u), 'band', 0.5);
      });
      S.wetstone = buffer(0.4, (d) => {
        noise(d, rnd, 0, 0.018, () => 2700, 1, fall, 'band', 1.1); partial(d, 250, 0.5, 0.014); partial(d, 880, 0.4, 0.008);
        noise(d, rnd, 0.012, 0.22, () => 5200, 0.6, (u) => Math.min(1, u / 0.1) * fall(u), 'band', 0.35);
        for (let k = 0; k < 4; k++) drop(d, R(0.03, 0.18), R(1100, 2200), 0.16, 0.012);
      });
      S.plip = many(3, 0.25, (d) => { drop(d, 0, R(900, 1300), 1, 0.02); noise(d, rnd, 0, 0.05, () => 5000, 0.8, fall, 'band', 0.4); });
      S.hush = buffer(1.3, (d) => { noise(d, rnd, 0, 1.2, (u) => 5200 - 2500 * u, 0.6, (u) => Math.min(1, u / 0.06) * fall(u), 'band', 0.5); for (let k = 0; k < 12; k++) drop(d, R(0.05, 1), R(900, 2000), R(0.1, 0.4), 0.014); });
    },
  })[LEVEL]?.();
  // paper lantern: a warm soft-edged chime, nominal D5
  if (WORLD.twist.lanterns) S.chime = buffer(2.2, (d) => {
    for (const [m, a, tau] of [[1, 1, 0.5], [1.003, 0.4, 0.55], [0.5, 0.25, 0.5], [2, 0.3, 0.28], [3, 0.1, 0.14], [4.02, 0.05, 0.08]]) partial(d, D4 * 2 * m, a, tau, 0, 0.007);
  });
}

function worldImpulse(ac, rnd) {
  const { len: sec, pre, tau, on, dark, slaps, e: energy } = WS.ir;
  const sr = ac.sampleRate, len = (sec * sr) | 0, ir = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0, e = 0;
    for (let i = (pre * sr) | 0; i < len; i++) {
      const t = i / sr, a = (1 - dark) * (0.25 + 0.75 * Math.exp(-(t - pre) / tau)) + 0.05;
      lp += a * (rnd() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / tau) * Math.min(1, (t - pre) / on) * Math.min(1, (sec - t) / (sec * 0.15));
      e += d[i] * d[i];
    }
    const k = energy / Math.sqrt(e);
    for (let i = 0; i < len; i++) d[i] *= k;
    for (const [t, g] of slaps) {                               // a far wall is no mirror: each slap is a tiny soft cluster
      for (let j = 0; j < 4; j++) d[((t + (ch ? 0.006 : 0) + j * 0.0011 + rnd() * 0.0008) * sr) | 0] += g * [0.5, 1, 0.7, 0.3][j] * 0.6;
    }
  }
  return ir;
}

// open air: a short, thin scatter off the walls, no hall tail
function openImpulse(ac, rnd) {
  const sr = ac.sampleRate, len = (0.6 * sr) | 0, ir = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0, e = 0;
    for (let i = (0.03 * sr) | 0; i < len; i++) {
      const t = i / sr;
      lp += 0.35 * (rnd() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / 0.11) * Math.min(1, (0.6 - t) / 0.1);
      e += d[i] * d[i];
    }
    const k = 0.45 / Math.sqrt(e);
    for (let i = 0; i < len; i++) d[i] *= k;
    for (const [t, g] of [[0.019, 0.18], [0.043, -0.1], [0.088, 0.06]]) d[((t + (ch ? 0.005 : 0) + rnd() * 0.003) * sr) | 0] += g;
  }
  return ir;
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

function ceilingCurve(knee = 0.68, room = 0.19) {
  const c = new Float32Array(4097);
  for (let i = 0; i < c.length; i++) {
    const x = i / 2048 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= knee ? a : knee + room * Math.tanh((a - knee) / room));
  }
  return c;
}

// score attack (made when first needed). The heartbeat's weight sits at 120..250 Hz so a phone speaker carries it.
function heartSample() {
  return buffer(0.5, (d) => {
    for (const [at, amp, f] of [[0, 1, 1], [0.17, 0.7, 1.18]]) {
      let ph = 0;
      for (let i = (at * SR) | 0, t = 0; i < d.length; i++, t += 1 / SR) {
        ph += TAU * f * (70 + 90 * Math.exp(-t / 0.03)) / SR;
        const env = amp * Math.min(1, t / 0.004) * Math.exp(-t / 0.065);
        d[i] += (0.6 * Math.sin(ph) + 0.8 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph)) * env;
      }
    }
  });
}
// a breath drawn and held: air that swells and stops short
function breathSample(rnd) {
  return buffer(1.8, (d) => {
    noise(d, rnd, 0, 1.8, (u) => 350 + 1500 * u * u, 1.6, (u) => u * u * Math.min(1, (1 - u) * 12), 'band', 1);
    partial(d, D4 / 2, 0.12, 0.6, 0.5, 0.9);
  });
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
    const verb = ac.createConvolver(); verb.normalize = false; verb.buffer = (NEW_WORLD ? worldImpulse : OUTDOOR ? openImpulse : impulse)(ac, mulberry32(0x9A11));
    const wet = ac.createGain(); wet.gain.value = NEW_WORLD ? WS.wet : OUTDOOR ? 0.55 : 0.8;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 6;
    comp.attack.value = 0.002; comp.release.value = 0.2;
    const trim = ac.createGain(); trim.gain.value = 0.78;       // undoes the compressor's built-in make-up
    const ceil = ac.createWaveShaper(); ceil.curve = NEW_WORLD ? ceilingCurve(0.34, 0.15) : ceilingCurve();   // new worlds never pass .49
    vol = ac.createGain(); vol.gain.value = muted ? 0 : volume;
    mix.connect(hp); send.connect(verb); verb.connect(wet); wet.connect(hp);
    hp.connect(comp); comp.connect(trim); trim.connect(ceil); ceil.connect(vol); vol.connect(ac.destination);
    // the ambience has its own bus, so the tail camera can muffle it
    bedLp = ac.createBiquadFilter(); bedLp.type = 'lowpass'; bedLp.frequency.value = OPEN_HZ; bedLp.Q.value = -3;
    bedBus = ac.createGain(); bedBus.connect(bedLp); bedLp.connect(mix);
    bedSend = ac.createGain(); bedSend.connect(send);
    nodes = { mix, send, comp, trim, ceil, vol, bedBus, bedLp };
    bed();
    flightAir();
    lastAc = ac.currentTime;
  }

  // ---- voices: cap with priority. Lowest priority, then oldest, is stolen; a weaker new sound is dropped.
  function play(buf, { gain = 0.2, rate = 1, pan = 0, when = 0, prio = 3, rev = 1, lp = 0, amb = false } = {}) {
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
    tail.connect(g); g.connect(p); p.connect(amb ? bedBus : mix);
    let s = null;
    if (rev > 0) { s = ac.createGain(); s.gain.value = rev; p.connect(s); s.connect(amb ? bedSend : send); }
    src.onended = () => { src.disconnect(); f?.disconnect(); g.disconnect(); p.disconnect(); s?.disconnect(); };
    src.start(start);
    const v = { src, g, p, level, prio, start, end: start + buf.duration / rate };
    voices.push(v);
    if (voices.length > peakVoices) peakVoices = voices.length;
    return v;
  }

  // ---- bed: air, glass-harmonica drone that breathes, bow hum (all fixed nodes, not voices)
  const OPEN_HZ = 18000;
  let hum = null, humOsc = null, bedBus = null, bedLp = null, bedSend = null, windG = null, windF = null;
  function bed() {
    const lfo = (hz, depth, param) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(param); o.start();
    };
    if (NEW_WORLD) worldBed(lfo);
    else if (OUTDOOR) windBed(lfo);
    else hallBed(lfo);
    hum = ac.createGain(); hum.gain.value = 0;
    humOsc = [1, 2.004, 3.01].map((m, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = D4 * m; g.gain.value = [1, 0.45, 0.2][i];
      o.connect(g); g.connect(hum); o.start();
      return { o, m };
    });
    hum.connect(mix); hum.connect(send);
  }
  function windBed(lfo) {                 // level and colour are steered by gusts in update()
    const air = ac.createBufferSource(); air.buffer = S.air; air.loop = true;
    windF = ac.createBiquadFilter(); windF.type = 'lowpass'; windF.frequency.value = 600;
    windG = ac.createGain(); windG.gain.value = 0.04 * wind();
    air.connect(windF); windF.connect(windG); windG.connect(bedBus); air.start();
    lfo(0.083, 90, windF.frequency);
  }
  // loops, tones and (forge) the burning arrow's crackle: fixed nodes, the gusts steer them in newWorld()
  const layers = [];
  let fireG = null, burning = false;
  function worldBed(lfo) {
    for (const l of WS.loops) {
      const f = ac.createBiquadFilter(), g = ac.createGain(), k = l.buf === 'wind' ? wind() : 1;
      f.type = l.type; f.frequency.value = l.f; f.Q.value = l.q; g.gain.value = l.g * k;
      for (const side of l.wide ? [-1, 1] : [0]) {                // wide: the same loop left and right, half a turn apart
        const src = ac.createBufferSource(); src.buffer = S[l.buf]; src.loop = true; src.playbackRate.value = (l.rate ?? 1) * (1 + 0.013 * side);
        if (side) {
          const p = ac.createStereoPanner(); p.pan.value = side * l.wide; src.connect(p); p.connect(f);
        } else src.connect(f);
        src.start(0, side > 0 ? S[l.buf].duration / 2 : 0);
      }
      f.connect(g); g.connect(bedBus);
      if (l.lfo) lfo(l.lfo, l.g * 0.22 * k, g.gain);
      layers.push({ l, f, g });
    }
    (WS.tones ?? []).forEach(([hz, lvl, breath], i) => {
      const g = ac.createGain(), s = ac.createGain(); g.gain.value = lvl; s.gain.value = 0.9;
      for (const m of [1, 1.0023]) { const o = ac.createOscillator(); o.frequency.value = hz * m * (1 + i * 0.0004); o.connect(g); o.start(); }
      g.connect(bedBus); g.connect(s); s.connect(bedSend);
      lfo(breath, lvl * 0.7, g.gain);
    });
    if (S.crackle) {
      const src = ac.createBufferSource(); src.buffer = S.crackle; src.loop = true;
      fireG = ac.createGain(); fireG.gain.value = 0;
      src.connect(fireG); fireG.connect(mix); src.start();
    }
  }
  function hallBed(lfo) {
    const air = ac.createBufferSource(); air.buffer = S.air; air.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
    const ag = ac.createGain(); ag.gain.value = 0.022;
    air.connect(f); f.connect(ag); ag.connect(bedBus); air.start();
    lfo(0.061, 0.009, ag.gain); lfo(0.037, 160, f.frequency);
    [[D4 / 2, 0.011, 0.083], [D4 * semi(7), 0.007, 0.059], [D4 * semi(16), 0.0042, 0.047], [D4 * semi(18), 0.0022, 0.031]]
      .forEach(([hz, lvl, breath], i) => {
        const o = ac.createOscillator(), trem = ac.createGain(), g = ac.createGain();
        o.frequency.value = hz; trem.gain.value = 1; g.gain.value = lvl;
        o.connect(trem); trem.connect(g); g.connect(bedBus);
        const s = ac.createGain(); s.gain.value = 0.7; g.connect(s); s.connect(bedSend);
        lfo(breath, lvl * 0.9, g.gain); lfo(3.7 + i * 0.83, 0.18, trem.gain);
        o.start();
      });
  }

  // ---- flight air: one looping noise, not a voice. Faint while the arrow flies, a rush on the tail camera.
  let airSrc = null, airBp = null, airG = null, flying = false, held = false, airT = 0;
  function flightAir() {
    airSrc = ac.createBufferSource(); airSrc.buffer = S.hiss; airSrc.loop = true;
    airBp = ac.createBiquadFilter(); airBp.type = 'bandpass'; airBp.frequency.value = 900; airBp.Q.value = 0.8;
    airG = ac.createGain(); airG.gain.value = 0;
    airSrc.connect(airBp); airBp.connect(airG); airG.connect(mix); airSrc.start();
  }
  // metres per real second, relative to the normal 12
  const pace = () => clamp(fin(ctx?.flight?.speed, 12) * fin(ctx?.scale, 1) / 12, 0.1, 3);
  let lastV = 0, sinceBounce = 9;
  function steerAir(tc) {
    const t = ac.currentTime, v = flying ? pace() : 1;
    if (loopV) loopV.src.playbackRate.setTargetAtTime(clamp(0.65 + 0.35 * v, 0.6, 1.3), t, tc);   // slow motion lowers it
    if (fireG) {
      burning = flying && !!ctx?.flight?.burn;
      fireG.gain.setTargetAtTime(burning ? (held ? 0.13 : 0.075) : 0, t, burning ? 0.12 : 0.06);
    }
    if (NEW_WORLD) {                           // louder and higher with the arrow's own speed: each ice bounce is heard
      airG.gain.setTargetAtTime(!flying ? 0 : (held ? 0.15 : 0.022) * clamp(Math.pow(v, 1.4), held ? 0.5 : 0.2, 2.2), t, tc);
      airBp.frequency.setTargetAtTime((held ? 1100 : 850) * v, t, tc);
      airSrc.playbackRate.setTargetAtTime(clamp(0.5 + 0.5 * v, 0.5, 1.9), t, tc);
      return;
    }
    airG.gain.setTargetAtTime(!flying ? 0 : held ? 0.17 * clamp(0.5 + 0.5 * v, 0.55, 1.4) : 0.016, t, tc);
    airBp.frequency.setTargetAtTime((held ? 1150 : 850) * Math.pow(v, 0.7), t, tc);
    airSrc.playbackRate.setTargetAtTime(clamp(0.6 + 0.4 * v, 0.5, 1.6), t, tc);
  }
  function muffle(tc) {
    const t = ac.currentTime;
    bedLp.frequency.setTargetAtTime(held ? 900 : OPEN_HZ, t, tc);
    bedBus.gain.setTargetAtTime(held ? 0.65 : 1, t, tc);
    bedSend.gain.setTargetAtTime(held ? 0.5 : 1, t, tc);
  }
  // the ice let the arrow go faster: a short rush that starts higher after every boost
  function rush() {
    const v = fin(ctx?.flight?.speed, 0);
    if (lastV > 0 && v > lastV * 1.08 && sinceBounce < 0.3) {
      const k = clamp(v / Math.max(1, fin(ctx?.tw?.('speed'), 12)), 1, 2.5);
      play(S.whoosh, { gain: 0.07 * k, rate: 0.8 * k * k, prio: 5, rev: 0.6 });
    }
    lastV = v;
  }
  function hold(on) {
    if (!live()) return;
    held = !!on && flying;
    const tc = held ? 0.1 : 0.13;              // in by .3 s, back by .4 s
    steerAir(tc); muffle(tc);
  }
  // ---- projectile looks (look-audio.js): the look is the one that left the string; samples made on first use
  const lookSets = new Map();
  let shot = null, loopV = null;                // the set of the arrow in the air, and its running loop
  function lookSet() {
    const id = ctx?.api?.looks?.shot;
    if (!id || id === 'classic') return null;
    if (!lookSets.has(id)) lookSets.set(id, makeLookSound(id, { buffer, partial, noise, glide, loop: loopBuffer }, mulberry32));
    return lookSets.get(id);
  }
  const accent = (name, pan, prio) => { if (shot) play(shot[name][0], { gain: shot[name][1], rate: R(0.95, 1.05), pan, prio, rev: shot.rev }); };
  function startLoop() {                        // a looping voice of play(): mute, volume and the cap hold for it too
    endLoop();
    const v = shot?.loop && play(shot.loop[0], { gain: shot.loop[1], prio: 6, rev: shot.rev * 0.5 });
    if (!v) return;
    v.src.loop = true; v.end = Infinity;
    v.g.gain.value = 0;
    v.g.gain.setValueAtTime(0, v.start);
    v.g.gain.setTargetAtTime(v.level, v.start, 0.07);
    loopV = v;
  }
  function endLoop(now = false) {               // now: no fade, for a page that hides or a world that stops
    const v = loopV;
    if (!v) return;
    loopV = null;
    const t = ac.currentTime;
    v.g.gain.cancelScheduledValues(t);
    if (now) v.g.disconnect();
    else { v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.18); }
    try { v.src.stop(now ? t : t + 0.2); } catch { /* already stopped */ }
    v.end = now ? t : t + 0.2;
  }
  function land() {                             // the flight is over: nothing of it keeps sounding
    endLoop();
    if (!flying) return;
    flying = false;
    if (!live()) return;
    steerAir(0.05);
    if (held) { held = false; muffle(0.13); }
  }

  // ---- draw / release
  let pullWas = 0, drawing = false;
  function draw(pull) {
    if (!live()) return;
    pull = clamp(fin(pull, 0), 0, 1);
    const t = ac.currentTime;
    if (!drawing) lookSet();                    // made at the first pull, so the release has no hitch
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

  // ---- barriers (barrier-audio.js): samples made on first use
  const barSet = new Map();
  function barrier(name, { x, ...o } = {}) {
    if (!live()) return;
    if (!barSet.has(name)) barSet.set(name, makeBarrierSound(name, { buffer, partial, noise, glide }, mulberry32));
    const [buf, gain] = barSet.get(name);
    play(buf, { gain, pan: clamp(fin(x, 0) / 7, -0.7, 0.7), rev: 0.4, ...o });
  }
  function portal(e = {}) {
    barrier('portalIn', { x: e.from?.x, prio: 6 });
    barrier('portalOut', { x: e.to?.x, when: 0.09, prio: 6 });
  }
  // gates tick once as `warn` begins (.5 s before they move), only while aiming or flying
  const warned = [], pose = {};
  function gateTicks() {
    const list = ctx?.stage?.barriers;
    if (!list) return;
    const on = ctx.state === 'aim' || ctx.state === 'flight';
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.type !== 'gate') continue;
      const warn = poseOf(b, fin(ctx.stage.t, 0), pose).warn;
      if (on && warn && warned[i] === false) barrier('tick', { x: b.x, prio: 3, rev: 0.3 });
      warned[i] = warn;
    }
  }

  // ---- bounce: one bell per bounce, a lydian step (two of them past the first) up per multiplier
  const bellStep = (mult) => clamp(Math.round((clamp(fin(mult, 1), 1, 40) - 1) * 2), 0, 14);
  function surface(e) {
    const kind = e.kind === 'block' ? ctx?.stage?.blocks?.[e.block]?.kind ?? 'box' : 'wall';
    return S[WS.hits[kind] ?? WS.hits.box] ?? S.tick;
  }
  function bounce(e = {}) {
    const d = bellStep(e.mult), pan = clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7);
    sinceBounce = 0;
    if (e.kind === 'bar') barrier(e.barType === 'bumper' ? 'boing' : 'clack', { x: e.pos?.x, rate: R(0.96, 1.04), prio: 5 });
    else if (NEW_WORLD) play(surface(e), { gain: WS.hits.g * (e.kind === 'block' ? 1.15 : 1), rate: R(0.96, 1.04), pan, prio: 5, rev: 0.6 });
    else if (OUTDOOR) play(S.tick, { gain: e.kind === 'block' ? 0.24 : 0.19, rate: (e.kind === 'block' ? 1.15 : 1) * R(0.9, 1.1), pan, prio: 5, rev: 0.4 });
    else play(S.knock, { gain: e.kind === 'block' ? 0.2 : 0.14, rate: e.kind === 'near' ? 1.7 : e.kind === 'block' ? 1.35 : R(0.9, 1.1), pan, prio: 5, rev: 0.5 });
    if (held) doppler(pan);
    accent('bounce', pan, 6);
    if (e.free) return;                        // admin default: a free bounce (bumper) does not climb the bells
    play(S.bell, { gain: 0.3, rate: semi(degree(d)), pan, prio: 7, rev: 1.1 });
    if (d >= 4) play(S.bell, { gain: 0.09, rate: semi(degree(d + 4)), pan: -pan, when: 0.07, prio: 4, rev: 1.3 });
  }

  // the wall going past the tail camera: a whoosh that falls in pitch and crosses over
  function doppler(pan) {
    const v = play(S.whoosh, { gain: 0.09, rate: 1.5, pan, prio: 4, rev: 0.4 });
    if (!v) return;
    v.src.playbackRate.setValueAtTime(1.5, v.start);
    v.src.playbackRate.exponentialRampToValueAtTime(0.75, v.start + 0.4);
    v.p.pan.setValueAtTime(clamp(pan, -1, 1), v.start);
    v.p.pan.linearRampToValueAtTime(clamp(-pan, -1, 1), v.start + 0.45);
    v.end = v.start + S.whoosh.duration / 0.75;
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
    const n = OUTDOOR ? (tier === 0 ? 9 : last ? 22 : 15) : tier === 0 ? 18 : last ? 46 : 32;
    for (let i = 0; i < n; i++) {
      const u = (i + rnd()) / n, at = 0.045 + 1.5 * Math.pow(u, 1.7);
      const oct = 12 * ((rnd() * rnd() * 2.6) | 0);
      push(at, 0, semi(SHARDS[(rnd() * SHARDS.length) | 0] + oct - (rnd() < 0.2 ? 12 : 0)) * R(0.996, 1.004),
        (OUTDOOR ? 0.075 : 0.125) * (1 - 0.75 * u) * R(0.45, 1), clamp(pan + R(-0.55, 0.55) * (0.3 + u), -1, 1));
    }
    if (last) play(S.thud, { gain: 0.5, when: 0.0, prio: 9, rev: 0.35 });
    accent('hit', pan, 7);
    if (NEW_WORLD) play(S.hush, { gain: WS.hush, rate: R(0.9, 1.1), pan: pan * 0.6, when: 0.22, prio: 2, rev: 0.4 });
    else if (OUTDOOR) play(S.grass[0], { gain: 0.05, rate: R(1.3, 1.7), pan, when: 0.2, prio: 1, rev: 0.2 });
    else {
      play(S.pages, { gain: 0.05, rate: R(0.9, 1.15), pan: -pan, when: 0.18, prio: 1 });
      play(S.rustle, { gain: 0.035, rate: R(0.8, 1.1), pan: R(-0.8, 0.8), when: 0.25, prio: 1 });
    }
  }

  // glass shards landing (size 0..1, big = lower). Rate limited; lowest priority above the ambience.
  let lastTinkle = -1;
  function tinkle(size = 0.3, pan = 0) {
    if (!live()) return;
    const now = ac.currentTime;
    if (now - lastTinkle < (OUTDOOR ? 0.075 : 0.03) && now >= lastTinkle) return;
    lastTinkle = now;
    const s = clamp(fin(size, 0.3), 0, 1);
    if (NEW_WORLD && rnd() < WS.settle.share) {                  // the ground answers: snow, sand, leaves, water...
      const o = WS.settle, set = S[o.s];
      play(set[(rnd() * set.length) | 0], { gain: o.g * (0.45 + 0.55 * s), rate: (o.notes ? semi(SHARDS[(rnd() * SHARDS.length) | 0]) : R(o.rate[0], o.rate[1])) * (1.15 - 0.3 * s), pan, prio: 1, rev: 0.4 });
      return;
    }
    const note = SHARDS[(rnd() * SHARDS.length) | 0] + (s > 0.6 ? -12 : s > 0.3 ? 0 : 12);
    play(S.tinkle[(rnd() * S.tinkle.length) | 0], { gain: (0.03 + 0.055 * s) * (NEW_WORLD ? WS.settle.tink : OUTDOOR ? 0.55 : 1), rate: semi(note), pan: clamp(fin(pan, 0), -1, 1), prio: 1, rev: 0.6, lp: OUTDOOR ? 4500 : 0 });
  }

  // ---- lantern, fire, lid
  let lamps = 0;                                                // lanterns lit this round: each one a step up the scale
  function lantern(e = {}) {
    const n = Math.min(lamps++, 14), pan = clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7);
    const at = (k) => semi(SHARDS[k % 5] + 12 * Math.floor(k / 5));
    if (S.pop) play(S.pop, { gain: 0.1, pan, prio: 5, rev: 0.4 });
    play(S.chime, { gain: 0.2, rate: at(n), pan, when: 0.01, prio: 7, rev: 1.2 });
    play(S.chime, { gain: 0.07, rate: at(n + 2), pan: -pan, when: 0.13, prio: 4, rev: 1.4 });
  }
  function fire(e = {}) {
    play(S.ignite, { gain: 0.24, rate: R(0.95, 1.05), pan: clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7), prio: 7, rev: 0.6 });
    airT = 0;                                                   // the crackle starts with the next update
  }
  function lid(e = {}) {
    play(S.lid, { gain: 0.42, rate: R(0.94, 1.06), pan: clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7), prio: 8, rev: 0.6 });
  }

  // ---- the plants go: one sound per effect, its small turns seeded by the event
  const COVER_GAIN = [0.34, 0.22, 0.3, 0.28];
  function cover(e = {}) {
    const k = clamp(fin(e.fx, 1) | 0, 1, 4) - 1, pan = clamp(fin(e.pos?.x, 0) / 7, -0.7, 0.7);
    const r = mulberry32(fin(e.seed, 1) >>> 0);
    const v = play(S.cover[k], { gain: COVER_GAIN[k], rate: 0.93 + 0.14 * r(), pan, prio: 7, rev: k === 1 ? 1 : 0.5 });
    if (v && k === 1) {                                         // the swirl goes round the place it started
      const w = r() < 0.5 ? -0.35 : 0.35;
      v.p.pan.setValueAtTime(pan, v.start);
      [w, -w, w * 0.6, 0].forEach((o, i) => v.p.pan.linearRampToValueAtTime(clamp(pan + o, -1, 1), v.start + 0.35 * (i + 1)));
    }
  }
  // they grow back with the glass: very soft, under the chord
  function grow() {
    if (!(ctx?.stage?.cover > 0)) return;
    const dur = clamp(fin(ctx?.tw?.('regrow'), 2.2), 0.5, 4);
    play(S.grow, { gain: 0.035, rate: S.grow.duration / dur, prio: 1, rev: 0.3 });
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
    slack(0.1); land();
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
    const cruise = held ? clamp(fin(ctx.tw?.('holdSlow'), 0.5), 0.1, 1) : 1;
    const real = Math.max(0, rem - 0.18) / cruise + Math.min(rem, 0.18) / slow;
    if (real < 0.15) return;
    play(S.swell, { gain: 0.24, rate: clamp(S.swell.duration / real, 0.75, 3), prio: 8, rev: 0.6 });
  }

  // ---- update: queue, ambience one-shots. Allocates nothing while idle.
  let tDrip = 1.5, tFlick = 0.8, tMoth = 3, tRustle = 5, tPage = 7;

  // ---- fields ambience: gusts swell and fall, grass answers, far birds, a rare bee
  const wind = () => clamp(fin(ctx?.tw?.('wind'), 1), 0, 2.5);
  const BIRD_GAIN = [0.02, 0.028, 0.022];
  let tGust = 2, gustAge = 99, gustLen = 1, gustAmp = 0, tWind = 0, tBird = 2.5, tBee = 18;
  function fields(real) {
    const w = wind();
    gustAge += real;
    if ((tGust -= real) < 0) {
      gustLen = R(3, 6); gustAge = 0; gustAmp = R(0.45, 1); tGust = gustLen + R(1, 5);
      if (w > 0.05) play(S.grass[(rnd() * 2) | 0], { gain: 0.05 * gustAmp * Math.min(w, 2), rate: clamp(2.4 / gustLen * R(0.9, 1.2), 0.5, 1), pan: R(-0.6, 0.6), when: gustLen * 0.15, prio: 1, rev: 0.2, amb: true });
    }
    if ((tWind -= real) < 0) {
      tWind = 0.12;
      const g = gustAge < gustLen ? gustAmp * Math.pow(Math.sin(Math.PI * gustAge / gustLen), 2) : 0;
      windG.gain.setTargetAtTime((0.032 + 0.075 * g) * w, ac.currentTime, 0.25);
      windF.frequency.setTargetAtTime(420 + 650 * g, ac.currentTime, 0.3);
    }
    if ((tBird -= real) < 0) {
      tBird = R(3.5, 10);
      const k = (rnd() * 3) | 0, pan = R(-0.9, 0.9), gain = BIRD_GAIN[k] * R(0.5, 1), rate = R(0.94, 1.06);
      play(S.birds[k], { gain, rate, pan, prio: 0, rev: 1.2, lp: 5200, amb: true });
      if (rnd() < 0.3) play(S.birds[k], { gain: gain * 0.6, rate, pan, when: R(1.8, 2.6), prio: 0, rev: 1.2, lp: 4200, amb: true });   // it calls again
    }
    if ((tBee -= real) < 0) {
      tBee = R(25, 55);
      const side = rnd() < 0.5 ? -1 : 1;
      const v = play(S.bee, { gain: 0.03, rate: R(0.9, 1.1), pan: -side, prio: 0, rev: 0.1, amb: true });
      if (v) { v.p.pan.setValueAtTime(-side * 0.9, v.start); v.p.pan.linearRampToValueAtTime(side * 0.9, v.end); }
    }
  }
  // ---- new worlds: one gust for all loops, and the sounds that come now and then
  const spots = (WS?.spots ?? []).map((o) => ({ o, t: o.at }));
  function newWorld(real) {
    const w = wind(), gust = WS.gust;
    gustAge += real;
    if (gust && (tGust -= real) < 0) {
      gustLen = R(gust.len[0], gust.len[1]); gustAge = 0; gustAmp = R(0.45, 1); tGust = gustLen + R(gust.gap[0], gust.gap[1]);
    }
    if (gust && (tWind -= real) < 0) {
      tWind = 0.12;
      const g = gustAge < gustLen ? gustAmp * Math.pow(Math.sin(Math.PI * gustAge / gustLen), 2) : 0;
      for (const { l, f, g: out } of layers) {
        const k = l.buf === 'wind' ? w : l.buf === 'leaves' ? Math.min(1, w) : 1;
        out.gain.setTargetAtTime((l.g + (l.gustG ?? 0) * g) * k, ac.currentTime, 0.3);
        if (l.gustF) f.frequency.setTargetAtTime(l.f + l.gustF * g, ac.currentTime, 0.35);
      }
    }
    for (const p of spots) {
      if ((p.t -= real) >= 0) continue;
      const o = p.o, set = S[o.s];
      p.t = R(o.every[0], o.every[1]);
      const buf = set[(rnd() * set.length) | 0], pan = R(-0.85, 0.85), gain = R(o.g[0], o.g[1]), n = o.notes;
      const rate = n ? semi(n[(rnd() * n.length) | 0]) : R(o.rate[0], o.rate[1]);
      play(buf, { gain, rate, pan, prio: 0, rev: o.rev, lp: o.lp ?? 0, amb: true });
      if (o.twice && rnd() < o.twice) {
        play(buf, { gain: gain * 0.65, rate: n ? semi(n[(rnd() * n.length) | 0]) : rate, pan, when: o.gap ? R(o.gap[0], o.gap[1]) : R(1.4, 2.4), prio: 0, rev: o.rev, lp: o.lp ?? 0, amb: true });
      }
    }
  }
  function hall(real) {
    if ((tDrip -= real) < 0) { tDrip = R(1.2, 4.5); play(S.drip, { gain: R(0.012, 0.035), rate: R(0.7, 1.35), pan: R(-0.9, 0.9), prio: 0, rev: 1.6, amb: true }); }
    if ((tFlick -= real) < 0) { tFlick = R(0.5, 2); play(S.flicker, { gain: R(0.008, 0.02), rate: R(0.8, 1.2), pan: R(-0.8, 0.8), prio: 0, rev: 0.3, amb: true }); }
    if ((tMoth -= real) < 0) { tMoth = R(4, 9); play(S.flutter, { gain: R(0.01, 0.02), rate: R(0.85, 1.3), pan: R(-0.9, 0.9), prio: 0, rev: 0.6, amb: true }); }
    if ((tRustle -= real) < 0) { tRustle = R(6, 13); play(S.rustle, { gain: 0.014, rate: R(0.6, 0.9), pan: R(-0.9, 0.9), prio: 0, amb: true }); }
    if ((tPage -= real) < 0) { tPage = R(8, 17); play(S.pages, { gain: 0.016, rate: R(0.8, 1.1), pan: R(-0.9, 0.9), prio: 0, amb: true }); }
  }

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
    sinceBounce += real;
    gateTicks();
    if (flying) {
      if (ctx?.flight && WS && WORLD.twist.iceSpeed) rush();
      if (!ctx?.flight) land();
      else if ((airT -= real) < 0) { airT = 0.08; steerAir(held ? 0.1 : 0.13); }
    }
    if (NEW_WORLD) newWorld(real);
    else if (OUTDOOR) fields(real);
    else hall(real);
  }

  // ---- bus
  const on = (n, fn) => ctx?.bus?.on?.(n, fn);
  on('draw', (e) => draw(e?.pull));
  on('cancel', () => slack(0.08));
  on('release', (e = {}) => {
    const p = clamp(fin(e.pull, 0.8), 0, 1);
    slack(0.03); swellDone = false;
    // a slower arrow leaves lower and longer; the flight air then lasts as long as the flight
    shot = live() ? lookSet() : null;
    const bow = shot ? 0.5 : 1;                 // with a look the bow's own twang steps back
    play(S.thrum, { gain: (0.2 + 0.16 * p) * bow, rate: 0.82 + 0.18 * p, prio: 7, rev: 0.5 });
    play(S.whoosh, { gain: (0.08 + 0.08 * p) * bow, rate: 0.62 + 0.26 * p, when: 0.02, prio: 6, rev: 0.7 });
    accent('launch', 0, 7);
    flying = true; airT = 0; lastV = 0;
    startLoop();
    if (live()) steerAir(0.08);
  });
  on('hold', (e) => hold(e?.on));
  on('bounce', bounce);
  on('portal', portal);
  on('ring', (e) => barrier('chime', { x: e?.pos?.x, prio: 7, rev: 1 }));
  on('break', brk);
  on('cover', cover);
  if (WORLD.twist.lanterns) on('lantern', lantern);
  if (WORLD.twist.fires) { on('fire', fire); on('lid', lid); }
  on('arrowend', (e) => {
    land();
    const pan = clamp(fin(e?.pos?.x, 0) / 7, -0.7, 0.7);
    play(S.flutter, { gain: 0.07, rate: 1.4, pan, prio: 3, rev: 1 });
    play(S.tinkleRev[0], { gain: 0.04, rate: semi(7), pan, prio: 3, rev: 1.4 });
  });
  on('stage', () => { warned.length = 0; swellDone = false; lamps = 0; land(); regrow(); grow(); });
  on('end', end);
  on('ui', () => play(S.tinkle[0], { gain: 0.05, rate: semi(12), prio: 6, rev: 0.4 }));

  // ---- score attack: the last five seconds, the last arrow, time up
  on('lastsec', (e) => {
    if (!live()) return;
    const k = 5 - clamp(fin(e?.n, 5) | 0, 1, 5);               // 0 at five seconds .. 4 at one
    S.heart ??= heartSample();
    play(S.heart, { gain: 0.34 + 0.11 * k, rate: 1 + 0.015 * k, prio: 9, rev: 0.12 });
  });
  on('late', () => {
    if (!live()) return;
    S.breath ??= breathSample(mulberry32(0xB4EA7));
    play(S.breath, { gain: 0.3, prio: 9, rev: 0.7 });
  });
  on('timeup', () => {
    if (!live()) return;
    play(S.crack, { gain: 0.5, rate: 0.8, prio: 9, rev: 0.8 });
    play(S.burst, { gain: 0.45, rate: 0.75, prio: 9, rev: 1.2 });
    play(S.burst, { gain: 0.2, rate: 1.35, when: 0.05, prio: 8, rev: 1 });
    [0, 7, 12, 16].forEach((s, i) => play(S.tinkle[i], { gain: 0.16, rate: semi(s - 5), pan: (i - 1.5) * 0.4, when: 0.07 + i * 0.06, prio: 8, rev: 1.3 }));
    play(S.bell, { gain: 0.3, rate: 0.25, when: 0.12, prio: 9, rev: 1.4 });      // the low bell, D3
    play(S.bell, { gain: 0.14, rate: 0.5, when: 0.12, prio: 9, rev: 1.4 });
  });
  on('break', (e) => {
    if (!e?.bull) return;
    play(S.bell, { gain: 0.16, rate: semi(12), when: 0.05, prio: 8, rev: 1.1 });
    play(S.tinkle[1], { gain: 0.14, rate: semi(19), when: 0.12, prio: 7, rev: 1.2 });
  });

  // ---- unlock / hide (L-HB-2). pointerup too: touch only grants activation there.
  // A realm (ctx.host) is an iframe: a gesture on either page counts, and a realm still hidden stays silent.
  const realm = !!ctx?.host;
  let stopped = false;
  const gestures = ['pointerdown', 'pointerup', 'keydown'], wake = () => { resume(); };
  const shown = () => {
    const f = win?.frameElement;
    try { return !f?.checkVisibility || f.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); } catch { return true; }
  };
  let top = null;                                   // the shell's document, while listened to
  /** A realm about to be removed: silence, and let go of the parent page. */
  function stop() {
    stopped = true;
    for (const n of gestures) { try { top?.removeEventListener(n, wake, { capture: true }); } catch { /* gone */ } }
    top = null;
    endLoop(true);
    for (const v of voices) { try { v.src.stop(); } catch { /* already stopped */ } }
    voices.length = 0;
    if (ac && !offline) ac.close?.().catch(() => {});
  }
  function resume() {
    if (offline) return Promise.resolve(true);
    if (!Ctor || stopped || document.hidden || (realm && !shown())) return Promise.resolve(false);
    try {
      if (!ac || ac.state === 'closed') { voices.length = layers.length = 0; loopV = null; build(new Ctor({ latencyHint: 'interactive' })); }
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
    for (const n of gestures) win.addEventListener(n, wake, { capture: true, passive: true });
    if (realm) {
      try {
        if (win.parent !== win) { top = win.parent.document; for (const n of gestures) top.addEventListener(n, wake, { capture: true, passive: true }); }
      } catch { top = null; /* not the same origin */ }
      win.addEventListener('pagehide', (e) => { if (!e.persisted) stop(); });
      on('state', wake);
    }
    document.addEventListener('visibilitychange', () => {
      if (!ac) return;
      if (document.hidden) { endLoop(true); ac.suspend().catch(() => {}); }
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
    stop,
    tinkle,
    debug: () => ({ state: ac?.state ?? 'none', muted, volume, target: muted ? 0 : volume, voices: voices.length, peakVoices, stolen, dropped, queued: qLive, burning, lamps, ac, nodes, samples: S, looping: !!loopV, lookSets }),
  };
}
