// audio.js - all Candle Duel sounds, synthesised in code (no samples, no music).
// createAudio(ctx) listens to the bus itself. Chain: voices -> compressor -> volume -> soft ceiling -> out.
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
  miss(k) { k.noise({ ft: 'bandpass', f0: 1800, f1: 320, q: 2, dur: 0.38, pk: 0.24, att: 0.12 }); },
  puff(k) {
    k.noise({ ft: 'lowpass', f0: 1100, f1: 180, dur: 0.16, pk: 0.42, att: 0.012 });
    k.tone({ f0: 150, f1: 70, dur: 0.08, pk: 0.13 });
  },
  breath(k) { // cold breath
    k.noise({ ft: 'bandpass', f0: 1500, f1: 280, q: 3, dur: 1.5, pk: 0.42, att: 0.45 });
    k.noise({ ft: 'highpass', f0: 5200, f1: 2600, dur: 1.2, pk: 0.07, att: 0.4 });
    k.tone({ f0: 82, f1: 64, dur: 1.4, pk: 0.14, att: 0.3 });
    k.tone({ f0: 87, f1: 67, dur: 1.4, pk: 0.14, att: 0.3 });
  },
  chime(k) {
    k.tone({ f0: 1046.5, dur: 0.4, pk: 0.19 });
    k.tone({ f0: 1568, t: 0.11, dur: 0.55, pk: 0.19 });
    k.tone({ f0: 2093, t: 0.11, dur: 0.25, pk: 0.05 });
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
  win(k) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const d = i === 3 ? 1.1 : 0.24;
      k.tone({ type: 'triangle', f0: f, t: i * 0.16, dur: d, pk: 0.21, lp: 3800 });
      k.tone({ f0: f * 2, t: i * 0.16, dur: d * 0.6, pk: 0.05 });
    });
    k.tone({ f0: 783.99, t: 0.48, dur: 1.1, pk: 0.09 });
    k.tone({ f0: 261.63, t: 0.48, dur: 1.1, pk: 0.13 });
  },
  lose(k) {
    [440, 392, 311.13].forEach((f, i) => k.tone({ type: 'triangle', f0: f, f1: i === 2 ? f * 0.96 : f, t: i * 0.32, dur: i === 2 ? 0.8 : 0.36, pk: 0.19, lp: 1700, att: 0.02 }));
    k.tone({ f0: 110, f1: 98, t: 0.64, dur: 0.85, pk: 0.14, att: 0.03 });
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

const PRI = { tap: 1, tick: 1, puff: 1, miss: 2, breath: 3, chime: 3, unlock: 3, win: 3, lose: 3, draw: 3, wager: 3 };
export const CUES = [
  ...SPELL_IDS.map(id => 'cast:' + id), ...SPELL_IDS.map(id => 'hit:' + id), ...Object.keys(UI), 'charge'
];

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
  let voices = [], hum = null, lastCharge = 0, lastSpell = null;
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
      master = ac.createGain(); master.gain.value = on ? vol : 0;
      const ceil = ac.createWaveShaper(); ceil.curve = ceilingCurve();
      input.connect(master); master.connect(ceil); ceil.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    } catch (e) { ac = input = master = noiseBuf = null; }
    return ac;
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

  // ---- charge hum
  function humStop() {
    if (!hum) return;
    const h = hum; hum = null;
    try {
      const t = ac.currentTime;
      h.gain.gain.cancelScheduledValues(t);
      h.gain.gain.setTargetAtTime(0, t, 0.02);
      h.srcs.forEach(s => s.stop(t + 0.15));
      voices = voices.filter(v => h.srcs.indexOf(v.src) < 0);
    } catch (e) {}
  }
  function charge(power) {
    try {
      power = clamp01(power);
      if (!power || !live()) { humStop(); return; }
      const t = ac.currentTime;
      if (!hum) {
        const gain = ac.createGain(), lp = ac.createBiquadFilter(), srcs = [];
        gain.gain.value = 0; lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.value = 400;
        lp.connect(gain); gain.connect(input);
        [['sawtooth', 1], ['triangle', 1.5], ['sine', 2.01]].forEach(d => {
          if (!claim(3)) return;
          const s = ac.createOscillator();
          s.type = d[0]; s.frequency.value = 110 * d[1]; s.connect(lp); s.start(t);
          voices.push({ src: s, gain, end: Infinity, pri: 3 });
          srcs.push(s);
          s.onended = () => { try { s.disconnect(); if (s === srcs[0]) { lp.disconnect(); gain.disconnect(); } } catch (e) {} };
        });
        hum = { gain, lp, srcs, mul: [1, 1.5, 2.01] };
      }
      lastCharge = t;
      const f = 110 * Math.pow(2, power * 1.6), level = 0.02 + 0.045 * power;
      hum.srcs.forEach((s, i) => s.frequency.setTargetAtTime(f * hum.mul[i], t, 0.03));
      hum.lp.frequency.setTargetAtTime(400 + 2600 * power, t, 0.03);
      const p = hum.gain.gain;
      p.cancelScheduledValues(t);
      p.setTargetAtTime(level, t, 0.04);
      p.setTargetAtTime(0, t + 0.35, 0.06); // fades by itself if the charge events stop
    } catch (e) {}
  }

  function stopAll() {
    if (!ac) return;
    humStop();
    voices.forEach(kill);
    voices = [];
  }

  function setOn(b) {
    on = !!b;
    try {
      if (!ac) return;
      if (!on) stopAll();
      master.gain.setTargetAtTime(on ? vol : 0, ac.currentTime, 0.02);
    } catch (e) {}
  }
  function setVol(v) {
    vol = clamp01(v);
    try { if (ac && on) master.gain.setTargetAtTime(vol, ac.currentTime, 0.02); } catch (e) {}
  }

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
      humStop();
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
    listen('candleout', () => play('puff'));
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

  try {
    if (G.addEventListener) ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(n => G.addEventListener(n, unlock, { capture: true, passive: true }));
    if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', () => {
      try {
        if (!ac) return;
        if (hidden()) { stopAll(); if (ac.suspend) quiet(ac.suspend()); }
        else if (ac.resume) quiet(ac.resume());
      } catch (e) {}
    });
  } catch (e) {}

  return {
    setOn, setVol, play, unlock,
    voices() { if (!ac) return 0; const t = ac.currentTime; return voices.filter(v => v.end > t).length; },
    resize() {},
    update() { if (hum && ac && ac.currentTime - lastCharge > 0.5) humStop(); }
  };
}
