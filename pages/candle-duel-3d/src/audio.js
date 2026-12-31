// audio.js - all Candle Duel sounds, synthesised in code (no samples).
// createAudio(ctx) listens to the bus itself. SFX: voices -> compressor -> volume -> soft ceiling -> out.
// Music: notes -> per-track gain -> music volume -> soft ceiling. Themes are public-domain pieces (admin default).
// Never throws: with no WebAudio every call is a silent no-op.

const MAXV = 24;            // live source nodes
const MIN_GAP = 0.04;       // same cue again sooner than this is dropped

const SPELL_IDS = ['tidelash', 'emberlance', 'frostneedle', 'stormfork', 'galeknife', 'stonefang',
  'thornwhip', 'dawnspear', 'duskveil', 'starpin', 'prismshard', 'moonwisp'];
const SFX_ALIAS = {
  water: 'tidelash', fire: 'emberlance', ice: 'frostneedle', frost: 'frostneedle', electric: 'stormfork',
  zap: 'stormfork', storm: 'stormfork', wind: 'galeknife', gale: 'galeknife', rock: 'stonefang', stone: 'stonefang',
  vine: 'thornwhip', thorn: 'thornwhip', light: 'dawnspear', dawn: 'dawnspear', shadow: 'duskveil',
  dusk: 'duskveil', star: 'starpin', crystal: 'prismshard', prism: 'prismshard', spirit: 'moonwisp', moon: 'moonwisp'
};

// ---- recipes. k = kit { tone(o), noise(o) }; times are seconds after the cue starts.
// tone:  type f0 f1 t dur pk att lp steps([[time,freq]..]) vib(Hz depth) vibHz
// noise: ft f0 f1 q t dur pk att
const CAST = {
  tidelash(k) { // water: bubbling swoosh
    k.noise({ ft: 'lowpass', f0: 500, f1: 2200, q: 3, dur: 0.34, pk: 0.28, att: 0.05 });
    k.tone({ f0: 240, f1: 620, dur: 0.12, pk: 0.16 });
    k.tone({ f0: 320, f1: 840, t: 0.08, dur: 0.1, pk: 0.12 });
    k.tone({ f0: 280, f1: 760, t: 0.17, dur: 0.1, pk: 0.09 });
  },
  emberlance(k) { // fire: roaring whoosh
    k.noise({ ft: 'bandpass', f0: 260, f1: 1500, q: 0.8, dur: 0.46, pk: 0.4, att: 0.12 });
    k.noise({ ft: 'lowpass', f0: 700, f1: 180, dur: 0.42, pk: 0.22, att: 0.03 });
    k.tone({ type: 'sawtooth', f0: 70, f1: 150, dur: 0.4, pk: 0.09, lp: 400, att: 0.08 });
  },
  frostneedle(k) { // ice: glassy tsing
    k.tone({ f0: 2093, f1: 2637, dur: 0.22, pk: 0.14 });
    k.tone({ f0: 3136, f1: 3951, t: 0.03, dur: 0.2, pk: 0.08 });
    k.noise({ ft: 'highpass', f0: 5000, f1: 7500, dur: 0.16, pk: 0.14, att: 0.02 });
  },
  stormfork(k) { // electric: jagged buzz
    k.tone({ type: 'sawtooth', f0: 420, dur: 0.26, pk: 0.16, lp: 3600,
      steps: [[0.03, 1300], [0.06, 260], [0.09, 1800], [0.12, 500], [0.15, 1500], [0.19, 330]] });
    k.tone({ type: 'square', f0: 110, f1: 90, dur: 0.24, pk: 0.08, lp: 1500 });
    k.noise({ ft: 'highpass', f0: 2800, dur: 0.1, pk: 0.14 });
  },
  galeknife(k) { // wind: airy gust with a whistle
    k.noise({ ft: 'bandpass', f0: 600, f1: 2400, q: 2.5, dur: 0.48, pk: 0.4, att: 0.18 });
    k.noise({ ft: 'bandpass', f0: 1900, f1: 900, q: 9, t: 0.05, dur: 0.4, pk: 0.22, att: 0.15 });
  },
  stonefang(k) { // rock: heavy heave
    k.tone({ f0: 130, f1: 60, dur: 0.26, pk: 0.38 });
    k.noise({ ft: 'lowpass', f0: 420, f1: 220, q: 2, dur: 0.3, pk: 0.3, att: 0.02 });
    k.tone({ type: 'triangle', f0: 90, f1: 70, t: 0.06, dur: 0.2, pk: 0.14 });
  },
  thornwhip(k) { // vine: creak, rustle, lash
    k.noise({ ft: 'bandpass', f0: 3200, f1: 2200, q: 1.5, dur: 0.07, pk: 0.14 });
    k.noise({ ft: 'bandpass', f0: 2500, f1: 3800, q: 1.5, t: 0.08, dur: 0.07, pk: 0.14 });
    k.noise({ ft: 'bandpass', f0: 900, f1: 3200, q: 3, t: 0.15, dur: 0.18, pk: 0.3, att: 0.1 });
    k.tone({ type: 'sawtooth', f0: 150, f1: 260, dur: 0.22, pk: 0.09, lp: 900, att: 0.05 });
  },
  dawnspear(k) { // light: rising bell shimmer
    k.tone({ f0: 659.25, f1: 1318.5, dur: 0.3, pk: 0.17, att: 0.03 });
    k.tone({ f0: 987.77, f1: 1975.5, t: 0.04, dur: 0.28, pk: 0.08, att: 0.03 });
    k.tone({ f0: 2637, t: 0.12, dur: 0.3, pk: 0.05 });
  },
  duskveil(k) { // shadow: reverse swell, cut at the top
    k.tone({ type: 'sawtooth', f0: 55, f1: 165, dur: 0.46, pk: 0.19, lp: 700, att: 0.4 });
    k.tone({ type: 'sawtooth', f0: 58, f1: 172, dur: 0.46, pk: 0.13, lp: 700, att: 0.4 });
    k.noise({ ft: 'bandpass', f0: 200, f1: 1400, q: 2, dur: 0.46, pk: 0.24, att: 0.4 });
  },
  starpin(k) { // star: quick twinkle
    [1760, 2349, 2093, 2794, 3136].forEach((f, i) => k.tone({ type: 'triangle', f0: f, t: i * 0.045, dur: 0.12, pk: 0.11 }));
  },
  prismshard(k) { // crystal: fast rising arpeggio
    [880, 1108.7, 1318.5, 1760].forEach((f, i) => {
      k.tone({ f0: f, t: i * 0.05, dur: 0.22, pk: 0.13 });
      k.tone({ f0: f * 2.76, t: i * 0.05, dur: 0.08, pk: 0.04 });
    });
  },
  moonwisp(k) { // spirit: wavering hum
    k.tone({ f0: 330, f1: 440, dur: 0.55, pk: 0.19, att: 0.12, vib: 14, vibHz: 7 });
    k.tone({ f0: 495, f1: 660, dur: 0.5, pk: 0.09, att: 0.16, vib: 18, vibHz: 6 });
    k.noise({ ft: 'bandpass', f0: 900, f1: 1400, q: 6, dur: 0.45, pk: 0.09, att: 0.15 });
  }
};

const HIT = {
  tidelash(k) { // splash + drops
    k.noise({ ft: 'lowpass', f0: 4200, f1: 500, dur: 0.5, pk: 0.42 });
    k.noise({ ft: 'bandpass', f0: 1800, f1: 900, q: 1.5, t: 0.04, dur: 0.3, pk: 0.2 });
    k.tone({ f0: 180, f1: 70, dur: 0.18, pk: 0.24 });
    [[0.14, 700], [0.23, 950], [0.34, 620], [0.45, 1100]].forEach(d => k.tone({ f0: d[1], f1: d[1] * 1.8, t: d[0], dur: 0.07, pk: 0.09 }));
  },
  emberlance(k) { // fireball thump + crackle
    k.noise({ ft: 'lowpass', f0: 1800, f1: 160, dur: 0.75, pk: 0.45, att: 0.02 });
    k.tone({ f0: 110, f1: 40, dur: 0.4, pk: 0.3 });
    [0.12, 0.19, 0.29, 0.36, 0.5, 0.62].forEach((t, i) => k.noise({ ft: 'bandpass', f0: 1800 + (i % 3) * 700, q: 4, t, dur: 0.03, pk: 0.26 }));
  },
  frostneedle(k) { // chime then crack
    k.tone({ f0: 1568, dur: 0.7, pk: 0.14 });
    k.tone({ f0: 2349, t: 0.02, dur: 0.6, pk: 0.09 });
    k.tone({ f0: 3729, t: 0.02, dur: 0.3, pk: 0.05 });
    k.noise({ ft: 'highpass', f0: 3000, dur: 0.05, pk: 0.4 });
    k.noise({ ft: 'bandpass', f0: 2400, q: 3, t: 0.07, dur: 0.04, pk: 0.34 });
    k.noise({ ft: 'highpass', f0: 4500, t: 0.13, dur: 0.09, pk: 0.2 });
  },
  stormfork(k) { // zap + thunder tail
    k.noise({ ft: 'highpass', f0: 1800, dur: 0.07, pk: 0.45 });
    k.tone({ type: 'sawtooth', f0: 2200, dur: 0.3, pk: 0.2, lp: 4500,
      steps: [[0.025, 300], [0.05, 1600], [0.08, 180], [0.11, 1100], [0.15, 240], [0.19, 700], [0.23, 120]] });
    k.noise({ ft: 'highpass', f0: 3500, t: 0.12, dur: 0.05, pk: 0.22 });
    k.noise({ ft: 'lowpass', f0: 500, f1: 90, t: 0.06, dur: 0.6, pk: 0.3, att: 0.03 });
  },
  galeknife(k) { // gust burst + slice
    k.noise({ ft: 'highpass', f0: 4000, f1: 2000, dur: 0.1, pk: 0.25 });
    k.noise({ ft: 'bandpass', f0: 2200, f1: 400, q: 2, t: 0.03, dur: 0.65, pk: 0.45, att: 0.07 });
    k.noise({ ft: 'bandpass', f0: 1200, f1: 2600, q: 8, t: 0.1, dur: 0.45, pk: 0.2, att: 0.2 });
  },
  stonefang(k) { // thud + rubble
    k.tone({ f0: 95, f1: 34, dur: 0.45, pk: 0.45 });
    k.noise({ ft: 'lowpass', f0: 600, f1: 120, dur: 0.4, pk: 0.38 });
    [[0.14, 900], [0.22, 600], [0.29, 1200], [0.4, 500]].forEach(d => k.noise({ ft: 'bandpass', f0: d[1], q: 5, t: d[0], dur: 0.05, pk: 0.28 }));
  },
  thornwhip(k) { // rustle + pop
    [0, 0.06, 0.11, 0.17].forEach((t, i) => k.noise({ ft: 'bandpass', f0: 2600 + (i % 2) * 1400, q: 1.2, t, dur: 0.07, pk: 0.2 }));
    k.tone({ f0: 220, f1: 900, t: 0.27, dur: 0.07, pk: 0.34 });
    k.noise({ ft: 'bandpass', f0: 1100, q: 2, t: 0.27, dur: 0.06, pk: 0.3 });
    k.noise({ ft: 'bandpass', f0: 3000, f1: 1500, q: 1, t: 0.33, dur: 0.22, pk: 0.1, att: 0.04 });
  },
  dawnspear(k) { // large bell
    [[523.25, 1.1, 0.2], [1046.5, 0.8, 0.11], [1444, 0.6, 0.07], [2093, 0.45, 0.05], [2825, 0.3, 0.04]]
      .forEach(b => k.tone({ f0: b[0], dur: b[1], pk: b[2] }));
    k.noise({ ft: 'highpass', f0: 6000, dur: 0.25, pk: 0.09 });
  },
  duskveil(k) { // swell then heavy close
    k.noise({ ft: 'bandpass', f0: 150, f1: 1100, q: 2, dur: 0.34, pk: 0.28, att: 0.3 });
    k.tone({ type: 'sawtooth', f0: 62, f1: 124, dur: 0.34, pk: 0.16, lp: 600, att: 0.3 });
    k.tone({ f0: 80, f1: 32, t: 0.33, dur: 0.55, pk: 0.42 });
    k.noise({ ft: 'lowpass', f0: 900, f1: 100, t: 0.33, dur: 0.45, pk: 0.25 });
  },
  starpin(k) { // shower of twinkles
    [2637, 3520, 2093, 3136, 2349, 3951, 2794, 4186].forEach((f, i) => k.tone({ type: 'triangle', f0: f, t: i * 0.065, dur: 0.18, pk: 0.11 - i * 0.008 }));
    k.tone({ f0: 1318.5, dur: 0.4, pk: 0.14 });
  },
  prismshard(k) { // shatter + falling arpeggio
    k.noise({ ft: 'highpass', f0: 3500, dur: 0.12, pk: 0.3 });
    [2093, 1760, 1318.5, 1108.7, 880, 1760].forEach((f, i) => {
      k.tone({ f0: f, t: i * 0.06, dur: 0.35, pk: 0.12 });
      if (i < 3) k.tone({ f0: f * 2.76, t: i * 0.06, dur: 0.1, pk: 0.04 });
    });
  },
  moonwisp(k) { // spirit chord
    [220, 329.63, 440, 554.37].forEach((f, i) => k.tone({ f0: f, f1: f * 1.02, dur: 1.0, pk: 0.14 - i * 0.02, att: 0.06, vib: 5 + i * 3, vibHz: 5 + i }));
    k.noise({ ft: 'bandpass', f0: 1500, f1: 700, q: 5, dur: 0.8, pk: 0.1, att: 0.1 });
  }
};

const UI = {
  tap(k) { k.tone({ f0: 760, f1: 520, dur: 0.06, pk: 0.24 }); },
  miss(k) { // soft splash
    k.noise({ ft: 'lowpass', f0: 2600, f1: 400, dur: 0.4, pk: 0.2, att: 0.03 });
    k.tone({ f0: 620, f1: 1100, t: 0.14, dur: 0.07, pk: 0.06 });
    k.tone({ f0: 480, f1: 860, t: 0.25, dur: 0.08, pk: 0.04 });
  },
  puff(k) {
    k.noise({ ft: 'lowpass', f0: 1100, f1: 180, dur: 0.16, pk: 0.42, att: 0.012 });
    k.tone({ f0: 150, f1: 70, dur: 0.08, pk: 0.13 });
  },
  breath(k) { // wrong: a short soft sigh (not a scream), then a frost crack
    k.noise({ ft: 'bandpass', f0: 900, f1: 340, q: 4, dur: 0.85, pk: 0.26, att: 0.25 });
    k.tone({ f0: 392, f1: 294, dur: 0.8, pk: 0.07, att: 0.22, vib: 6, vibHz: 5 });
    k.tone({ f0: 196, f1: 147, dur: 0.8, pk: 0.06, att: 0.22 });
    k.noise({ ft: 'highpass', f0: 3200, t: 0.55, dur: 0.04, pk: 0.3 });
    k.noise({ ft: 'bandpass', f0: 4800, q: 5, t: 0.62, dur: 0.03, pk: 0.22 });
    k.noise({ ft: 'highpass', f0: 5600, t: 0.7, dur: 0.07, pk: 0.14 });
  },
  chime(k) { // right: bright chime + the Dementor's dissolve hiss
    k.tone({ f0: 1046.5, dur: 0.4, pk: 0.19 });
    k.tone({ f0: 1568, t: 0.11, dur: 0.55, pk: 0.19 });
    k.tone({ f0: 2093, t: 0.11, dur: 0.25, pk: 0.05 });
    k.noise({ ft: 'highpass', f0: 2600, f1: 7000, t: 0.08, dur: 0.8, pk: 0.09, att: 0.15 });
  },
  question(k) { // two soft harp-like notes going up
    k.tone({ type: 'triangle', f0: 493.88, dur: 0.5, pk: 0.1, lp: 3000 });
    k.tone({ type: 'triangle', f0: 659.25, t: 0.14, dur: 0.7, pk: 0.1, lp: 3000 });
  },
  rival(k) { // rival scores: two low muted plucks
    k.tone({ type: 'triangle', f0: 329.63, dur: 0.22, pk: 0.13, lp: 1400 });
    k.tone({ type: 'triangle', f0: 246.94, t: 0.16, dur: 0.35, pk: 0.13, lp: 1400 });
  },
  heart(k) { // last 3 candles
    k.tone({ f0: 92, f1: 52, dur: 0.13, pk: 0.34, att: 0.012 });
    k.tone({ f0: 80, f1: 48, t: 0.19, dur: 0.14, pk: 0.24, att: 0.012 });
  },
  harp(k, o) { // aim: one note of the glide, o.f = Hz
    k.tone({ type: 'triangle', f0: o.f, dur: 0.7, pk: 0.085, att: 0.006, lp: 3200 });
    k.tone({ f0: o.f * 2, dur: 0.3, pk: 0.018 });
  },
  tick(k, o) { // carousel hop, o.n = hop number
    const f = 520 * Math.pow(2, Math.min(o.n || 0, 28) / 14);
    k.tone({ type: 'triangle', f0: f, f1: f * 0.92, dur: 0.07, pk: 0.28 });
    k.noise({ ft: 'bandpass', f0: f * 3, q: 4, dur: 0.02, pk: 0.15 });
  },
  unlock(k) { // fanfare
    [523.25, 659.25, 783.99].forEach((f, i) => k.tone({ type: 'triangle', f0: f, t: i * 0.11, dur: 0.18, pk: 0.19, lp: 3800 }));
    [1046.5, 1318.5, 1568].forEach((f, i) => k.tone({ type: 'triangle', f0: f, t: 0.36, dur: 1.0, pk: 0.14 - i * 0.02, lp: 4500 }));
    k.tone({ f0: 261.63, t: 0.36, dur: 0.9, pk: 0.14 });
    k.noise({ ft: 'highpass', f0: 6000, t: 0.36, dur: 0.6, pk: 0.09, att: 0.05 });
    [2637, 3136, 4186].forEach((f, i) => k.tone({ f0: f, t: 0.55 + i * 0.09, dur: 0.2, pk: 0.05 }));
  },
  win(k) { // the Sugar Plum phrase turned major (admin default)
    [[80, 0, .25], [76, .17, .25], [80, .34, .25], [78, .51, .25], [75, .68, .25], [78, .85, .25], [76, 1.02, 1.3]].forEach(n => {
      k.tone({ f0: hz(n[0]), t: n[1], dur: n[2] + 0.25, pk: 0.17 });
      k.tone({ f0: hz(n[0]) * 4, t: n[1], dur: 0.12, pk: 0.025 });
    });
    [52, 59, 68].forEach(m => k.tone({ type: 'triangle', f0: hz(m), t: 1.02, dur: 1.3, pk: 0.09, lp: 2500 }));
  },
  lose(k) { // the same phrase falling, soft
    [[67, 0, .3], [64, .24, .3], [67, .48, .3], [66, .72, .3], [63, .96, .3], [60, 1.2, .35], [59, 1.5, 1.2]].forEach(n =>
      k.tone({ type: 'triangle', f0: hz(n[0]), t: n[1], dur: n[2] + 0.2, pk: 0.11, lp: 1800, att: 0.02 }));
    k.tone({ f0: hz(40), t: 1.5, dur: 1.2, pk: 0.08, att: 0.05 });
  },
  draw(k) {
    k.tone({ type: 'triangle', f0: 392, dur: 0.48, pk: 0.18, lp: 2400, att: 0.02 });
    k.tone({ type: 'triangle', f0: 392, t: 0.42, dur: 0.6, pk: 0.18, lp: 2400, att: 0.02 });
    k.tone({ f0: 196, dur: 1.0, pk: 0.09, att: 0.02 });
  },
  wager(k) { // sting
    k.tone({ f0: 90, f1: 45, dur: 0.5, pk: 0.34 });
    [220, 261.63, 311.13, 369.99].forEach((f, i) => k.tone({ type: 'sawtooth', f0: f, f1: f * 1.02, t: i * 0.09, dur: 0.6, pk: 0.09, lp: 1900, att: 0.02 }));
    k.noise({ ft: 'bandpass', f0: 500, f1: 3600, q: 1.5, dur: 0.75, pk: 0.15, att: 0.6 });
  }
};

const PRI = { tap: 1, tick: 1, puff: 1, miss: 2, breath: 3, chime: 3, unlock: 3, win: 3, lose: 3, draw: 3, wager: 3,
  question: 2, rival: 2, heart: 3, harp: 3 };
export const CUES = [
  ...SPELL_IDS.map(id => 'cast:' + id), ...SPELL_IDS.map(id => 'hit:' + id), ...Object.keys(UI)
];

// ---- music. Notes typed in from memory of the public-domain scores, not checked against a score (admin default).
// "C#5:.5" = note:beats, "E3+G3:1" = chord, "r:1" = rest.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) { return SEMI[n[0]] + (n[1] === '#' ? 1 : 0) + 12 * (+n[n.length - 1] + 1); }
function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function build(bpm, pent, layers) {
  const ev = [];
  let len = 0;
  layers.forEach(([inst, vel, seq]) => {
    let b = 0;
    seq.trim().split(/\s+/).forEach(tok => {
      const [n, d] = tok.split(':');
      if (n !== 'r') n.split('+').forEach(x => ev.push([b, inst, midi(x), +d, vel]));
      b += +d;
    });
    len = Math.max(len, b);
  });
  ev.sort((a, b) => a[0] - b[0]);
  return { bpm, len, ev, pent };
}
const times = (str, n) => Array(n).fill(str).join(' ');
const oom = (bass, chord) => `${bass}:.5 ${chord}:.5`;
const EM = oom('E2', 'G3+B3+E4'), EM5 = oom('B2', 'G3+B3+E4'), B7 = oom('B2', 'F#3+A3+D#4'), AM = oom('A2', 'A3+C4+E4');
const PLUM_BASS = [EM, EM5, EM, EM5, /* intro */ EM, B7, AM, EM, EM, AM, B7, EM].join(' ');
const PLUM_TUNE = 'r:8 ' +
  'G5:.5 E5:.5 G5:.5 F#5:.5 D#5:.5 E5:.5 D5:.25 D5:.25 D5:.5 C#5:.25 C#5:.25 C#5:.5 C5:.25 C5:.25 C5:.5 B4:.5 E5:.5 C5:.25 E5:.25 B4:.5 ' +
  'G5:.5 E5:.5 G5:.5 F#5:.5 C5:.5 B4:.5 G5:.25 G5:.25 G5:.5 F#5:.25 F#5:.25 F#5:.5 E5:.25 E5:.25 E5:.5 D#5:.5 F#5:.5 E5:1';
const ripple = notes => notes.split(' ').map(n => n + ':.25').join(' ');
const SEA_AM = times(ripple('A5 E5 C5 A4'), 4), SEA_E = times(ripple('G#5 E5 D5 B4'), 4), SEA_F = times(ripple('A5 F5 C5 A4'), 4);
const KING_TUNE = 'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:1 F4:.5 C#4:.5 F4:1 E4:.5 C4:.5 E4:1 ' +
  'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:.5 B4:.5 A4:.5 F#4:.5 D4:.5 F#4:.5 A4:2';
const E_PENT = [64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88]; // 11 harp steps per key
export const TRACKS = {
  home: build(66, [64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88], [ // Saint-Saens, Aquarium
    ['harp', 0.035, [SEA_AM, SEA_E, SEA_AM, SEA_E, SEA_F, SEA_E, SEA_AM, SEA_E].join(' ')],
    ['strings', 0.03, 'E5:1 F5:.5 E5:.5 D#5:.5 E5:.5 C5:1 B4:1 A4:1 G#4:2 E5:1 F5:.5 E5:.5 D#5:.5 E5:.5 D5:1 C5:1 B4:3 r:16'],
    ['strings', 0.018, 'A3+E4:4 E3+D4:4 A3+E4:4 E3+D4:4 F3+C4:4 E3+D4:4 A3+E4:4 E3+D4:4']
  ]),
  plum: build(88, E_PENT, [ // Tchaikovsky, Dance of the Sugar Plum Fairy
    ['celesta', 0.085, PLUM_TUNE],
    ['pizz', 0.055, PLUM_BASS]
  ]),
  hall: build(96, [66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90], [ // Grieg, In the Hall of the Mountain King
    ['pizz', 0.07, KING_TUNE],
    ['pizz', 0.05, times('B2:1 F#3:1', 8)]
  ])
};

function ceilingCurve() { // straight up to 0.7, then bends; can never pass 0.92
  const n = 2049, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22));
  }
  return c;
}

export function createAudio(ctx) {
  const G = globalThis, doc = G.document;
  const save = (ctx && ctx.save) || {};
  let on = save.sound !== false, vol = save.vol == null ? 0.8 : clamp01(save.vol);
  let ac = null, tried = false, input = null, master = null, noiseBuf = null;
  let voices = [], lastSpell = null, aimStep = -1;
  let musicOn = save.music !== false, musicVol = save.musicVol == null ? 0.6 : clamp01(save.musicVol);
  let musicOut = null, song = null, mixM = 1, mixS = 1, rivalSeen = 0;
  let ticks = 0, lastTick = -10;
  const lastPlay = {};
  let seed = 0x5eed1234;

  function clamp01(v) { v = +v; return v > 0 ? (v < 1 ? v : 1) : 0; }
  function rnd() { // own noise generator (mulberry32)
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const quiet = p => { if (p && p.catch) p.catch(() => {}); };
  const hidden = () => !!(doc && doc.hidden);

  function ensure() {
    if (ac || tried) return ac;
    const C = G.AudioContext || G.webkitAudioContext;
    if (!C) return null;
    tried = true;
    try {
      ac = new C();
      input = ac.createDynamicsCompressor();
      input.threshold.value = -9; input.knee.value = 6; input.ratio.value = 14;
      input.attack.value = 0.003; input.release.value = 0.18;
      master = ac.createGain(); master.gain.value = sfxLevel();
      const ceil = ac.createWaveShaper(); ceil.curve = ceilingCurve();
      input.connect(master); master.connect(ceil); ceil.connect(ac.destination);
      musicOut = ac.createGain(); musicOut.gain.value = musicLevel(); musicOut.connect(ceil);
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    } catch (e) { ac = input = master = musicOut = noiseBuf = null; }
    return ac;
  }

  function sfxLevel() { return on ? Math.min(1, vol * mixS) : 0; }
  function musicLevel() { return musicOn ? Math.min(1.5, musicVol * mixM) : 0; }
  function levels() {
    try {
      if (!ac) return;
      master.gain.setTargetAtTime(sfxLevel(), ac.currentTime, 0.02);
      musicOut.gain.setTargetAtTime(musicLevel(), ac.currentTime, 0.05);
    } catch (e) {}
  }

  function unlock() { // runs inside a user gesture
    try {
      if (!ensure() || hidden() || ac.state === 'running') return;
      if (ac.resume) quiet(ac.resume());
      const s = ac.createBufferSource(); // iOS wants a sound started in the gesture
      s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start(0);
    } catch (e) {}
  }

  // ---- voices
  function kill(v) {
    try {
      const t = ac.currentTime, p = v.gain.gain;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t);
      p.setTargetAtTime(0, t, 0.004);
      v.src.stop(t + 0.03);
    } catch (e) {}
  }
  function claim(pri) { // make room for one more source; false = drop it
    const t = ac.currentTime;
    voices = voices.filter(v => v.end > t);
    if (voices.length < MAXV) return true;
    let w = 0;
    for (let i = 1; i < voices.length; i++) if (voices[i].pri < voices[w].pri) w = i; // array order = age
    if (voices[w].pri > pri) return false;
    kill(voices[w]); voices.splice(w, 1);
    return true;
  }
  function track(src, gain, end, pri, extra) {
    voices.push({ src, gain, end, pri });
    src.onended = () => {
      try { src.disconnect(); gain.disconnect(); if (extra) extra.forEach(n => n.disconnect()); } catch (e) {}
    };
  }
  function envelope(t, dur, pk, att) {
    const g = ac.createGain(), p = g.gain;
    att = Math.min(att || 0.004, dur * 0.9);
    pk = Math.max(0.001, pk);
    p.value = 0;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(pk, t + att);
    p.exponentialRampToValueAtTime(pk * 0.004, t + dur);
    p.linearRampToValueAtTime(0, t + dur + 0.015);
    return g;
  }
  function kit(t0, pri, gainK, pitchK) {
    return {
      tone(o) {
        if (!claim(pri)) return;
        const t = t0 + (o.t || 0), dur = o.dur, s = ac.createOscillator(), extra = [];
        const g = envelope(t, dur, o.pk * gainK, o.att);
        s.type = o.type || 'sine';
        s.frequency.setValueAtTime(o.f0 * pitchK, t);
        if (o.f1 && o.f1 !== o.f0) s.frequency.exponentialRampToValueAtTime(o.f1 * pitchK, t + dur);
        if (o.steps) o.steps.forEach(st => s.frequency.setValueAtTime(st[1] * pitchK, t + st[0]));
        if (o.vib) { // vibrato as a value curve, so no extra oscillator voice
          const n = Math.ceil(dur * 120) + 1, c = new Float32Array(n);
          for (let i = 0; i < n; i++) c[i] = o.vib * Math.sin(2 * Math.PI * o.vibHz * dur * i / (n - 1));
          s.detune.setValueCurveAtTime(c.map(v => v * 4), t, dur);
        }
        if (o.lp) {
          const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp;
          s.connect(f); f.connect(g); extra.push(f);
        } else s.connect(g);
        g.connect(input);
        s.start(t); s.stop(t + dur + 0.04);
        track(s, g, t + dur + 0.04, pri, extra);
      },
      noise(o) {
        if (!claim(pri)) return;
        const t = t0 + (o.t || 0), dur = o.dur, s = ac.createBufferSource(), f = ac.createBiquadFilter();
        const g = envelope(t, dur, o.pk * gainK, o.att);
        s.buffer = noiseBuf; s.loop = true;
        f.type = o.ft; f.Q.value = o.q || 1;
        f.frequency.setValueAtTime(o.f0 * pitchK, t);
        if (o.f1 && o.f1 !== o.f0) f.frequency.exponentialRampToValueAtTime(o.f1 * pitchK, t + dur);
        s.connect(f); f.connect(g); g.connect(input);
        s.start(t, rnd() * 0.9); s.stop(t + dur + 0.04);
        track(s, g, t + dur + 0.04, pri, [f]);
      }
    };
  }

  function live() {
    // 'suspended' right after the first gesture is fine: resume() is on its way.
    return !!(ac && on && vol > 0 && !hidden());
  }

  // play('cast:tidelash' | 'hit:..' | 'tap' | ..., {delay, gain, pitch, n})
  function play(name, o = {}) {
    try {
      if (!live()) return false;
      const c = name.indexOf(':'), group = c < 0 ? null : name.slice(0, c), id = name.slice(c + 1);
      const table = group === 'cast' ? CAST : group === 'hit' ? HIT : group ? null : UI;
      if (!table || !Object.prototype.hasOwnProperty.call(table, id)) return false;
      const now = ac.currentTime;
      if (lastPlay[name] != null && now >= lastPlay[name] && now - lastPlay[name] < MIN_GAP) return false;
      lastPlay[name] = now;
      const pri = group ? 2 : PRI[id];
      table[id](kit(now + 0.005 + (o.delay || 0), pri, o.gain == null ? 1 : o.gain, o.pitch || 1), o);
      return true;
    } catch (e) { return false; }
  }

  // ---- aim: soft harp glide up a pentatonic scale in the music's key; stops at full pull
  function charge(power) {
    try {
      power = clamp01(power);
      if (!power || !live()) { aimStep = -1; return; }
      const scale = TRACKS[song ? song.name : 'plum'].pent, top = scale.length - 1;
      const step = Math.min(top, Math.floor(power * top + 0.02));
      if (step > aimStep) {
        const from = Math.max(aimStep + 1, step - 3); // a fast flick still sounds as a short roll
        for (let i = from; i <= step; i++) {
          delete lastPlay.harp;
          play('harp', { f: hz(scale[i]), delay: (i - from) * 0.045 });
        }
        aimStep = step;
      } else if (step < aimStep - 1) aimStep = step; // eased off: may climb again (no flutter)
    } catch (e) {}
  }

  // ---- music
  function note(inst, m, t, sec, vel, out) {
    const f = hz(m);
    const voice = (type, freq, pk, att, dur, lp, cents) => {
      const s = ac.createOscillator(), g = envelope(t, dur, pk, att);
      s.type = type; s.frequency.setValueAtTime(freq, t);
      if (cents) s.detune.setValueAtTime(cents, t);
      let fl = null;
      if (lp) { fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; s.connect(fl); fl.connect(g); }
      else s.connect(g);
      g.connect(out);
      s.onended = () => { try { s.disconnect(); g.disconnect(); if (fl) fl.disconnect(); } catch (e) {} };
      s.start(t); s.stop(t + dur + 0.04);
    };
    if (inst === 'celesta') { voice('sine', f, vel, 0.004, 1.1, 0, 0); voice('sine', f * 4, vel * 0.18, 0.003, 0.18, 0, 0); }
    else if (inst === 'harp') voice('triangle', f, vel, 0.008, 0.9, 2600, 0);
    else if (inst === 'pizz') voice('triangle', f, vel, 0.005, 0.24, 1500, 0);
    else { // soft strings
      const dur = sec + 0.3;
      voice('sawtooth', f, vel * 0.6, Math.min(0.35, sec * 0.5), dur, 1300, -6);
      voice('sawtooth', f, vel * 0.6, Math.min(0.35, sec * 0.5), dur, 1300, 6);
    }
  }
  function songStop() {
    if (!song) return;
    const g = song.gain; song = null;
    try {
      g.gain.setTargetAtTime(0, ac.currentTime, 0.12);
      if (G.setTimeout) G.setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 900);
    } catch (e) {}
  }
  function wanted() { // which theme fits the screen now
    const d = ctx && ctx.duel && ctx.duel.state;
    if (!d || !d.phase || d.phase === 'idle') return 'home';
    if (d.phase === 'end') return null; // the win / lose sting has the floor
    const from = (ctx.cfg && ctx.cfg.tensionFrom) || 6;
    return d.n >= from ? 'hall' : 'plum';
  }
  function music() { // schedules a third of a second ahead; called every frame
    if (!ac || hidden()) return;
    const name = musicLevel() > 0 ? wanted() : null;
    if (song && song.name !== name) songStop();
    if (!name) return;
    const now = ac.currentTime;
    if (!song) {
      const gain = ac.createGain();
      gain.gain.value = 0; gain.gain.setTargetAtTime(1, now, 0.25); gain.connect(musicOut);
      song = { name, gain, i: 0, at: now + 0.1, start: now };
    }
    const tr = TRACKS[name];
    if (song.at < now - 0.2) song.at = now + 0.05; // after a stall: carry on, no burst of old notes
    for (let guard = 0; guard < 64 && song.at < now + 0.35; guard++) {
      const e = tr.ev[song.i];
      const bpm = name === 'hall' ? tr.bpm + Math.min(44, (now - song.start) * 0.5) : tr.bpm; // the King speeds up a little
      const spb = 60 / bpm;
      note(e[1], e[2], Math.max(song.at, now), e[3] * spb, e[4], song.gain);
      song.i = (song.i + 1) % tr.ev.length;
      const next = song.i ? tr.ev[song.i][0] : tr.len + tr.ev[0][0];
      song.at += (next - e[0]) * spb;
    }
  }

  function stopAll() {
    if (!ac) return;
    aimStep = -1;
    voices.forEach(kill);
    voices = [];
  }

  function setOn(b) {
    on = !!b;
    if (!on) stopAll();
    levels();
  }
  function setVol(v) { vol = clamp01(v); levels(); }
  function setMusicOn(b) { musicOn = !!b; if (!musicOn) songStop(); levels(); }
  function setMusicVol(v) { musicVol = clamp01(v); levels(); }

  // ---- wiring
  function spellId(s) {
    if (s == null) s = lastSpell || save.spell;
    if (typeof s === 'number') s = ctx && ctx.spells && ctx.spells[s];
    if (s && typeof s === 'object') s = s.id || s.sfx;
    return CAST[s] ? s : SFX_ALIAS[s] || 'tidelash';
  }

  const bus = ctx && ctx.bus;
  if (bus && bus.on) {
    const listen = (name, fn) => bus.on(name, d => { try { fn(d || {}); } catch (e) {} });
    listen('cast', d => {
      aimStep = -1;
      lastSpell = spellId(d.spell == null ? save.spell : d.spell);
      const p = d.power == null ? 1 : clamp01(d.power);
      play('cast:' + lastSpell, { gain: 0.75 + 0.25 * p, pitch: 0.94 + 0.1 * p });
    });
    listen('hit', d => play('hit:' + spellId(d.spell), { gain: d.right === false ? 0.6 : 1 }));
    listen('miss', () => play('miss'));
    listen('answer', d => {
      if (d.right) play('chime', { delay: 0.3 });
      else play('breath', { delay: d.timeout ? 0 : 0.2, gain: d.timeout ? 0.75 : 1 });
    });
    listen('candleout', d => {
      play('puff');
      if (d.k > 0 && d.k <= 3) play('heart', { delay: 0.12 });
    });
    listen('question', () => play('question', { delay: 0.1 }));
    listen('wager', () => play('wager'));
    listen('end', d => {
      const r = String(d.result || '').toLowerCase();
      play(r[0] === 'w' ? 'win' : r[0] === 'd' || r[0] === 't' ? 'draw' : 'lose', { delay: 0.15 });
    });
    listen('tick', () => {
      if (!ac) return;
      if (ac.currentTime - lastTick > 1.5) ticks = 0;
      lastTick = ac.currentTime;
      play('tick', { n: ticks++ });
    });
    listen('unlock', () => { ticks = 0; play('unlock', { delay: 0.05 }); });
    listen('choose', () => play('tap'));
    listen('tap', () => play('tap'));
    listen('charge', d => charge(d.power));
  }

  function suspend() {
    try { if (!ac) return; stopAll(); songStop(); if (ac.suspend) quiet(ac.suspend()); } catch (e) {}
  }
  function resume() {
    try { if (ac && !hidden() && ac.resume) quiet(ac.resume()); } catch (e) {}
  }

  function update() {
    try {
      const cfg = (ctx && ctx.cfg) || {};
      const m = cfg.musicVol == null ? 1 : cfg.musicVol, x = cfg.sfxVol == null ? 1 : cfg.sfxVol;
      if (m !== mixM || x !== mixS) { mixM = m; mixS = x; levels(); }
      const d = ctx && ctx.duel && ctx.duel.state; // no bus event for the rival, so watch the score
      const score = (d && d.rScore) || 0;
      if (score > rivalSeen) play('rival', { delay: 1.1 });
      rivalSeen = score;
      music();
    } catch (e) {}
  }

  try {
    if (G.addEventListener) ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(n => G.addEventListener(n, unlock, { capture: true, passive: true }));
    if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', () => { if (hidden()) suspend(); else resume(); });
  } catch (e) {}

  return {
    setOn, setVol, setMusicOn, setMusicVol, play, unlock, suspend, resume, update,
    voices() { if (!ac) return 0; const t = ac.currentTime; return voices.filter(v => v.end > t).length; },
    track() { return song ? song.name : null; },
    resize() {}
  };
}
