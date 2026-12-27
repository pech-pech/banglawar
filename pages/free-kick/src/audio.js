// audio.js: all game sound is synthesised here with WebAudio. No files. Nothing is created before unlock().
//
// createAudio(settings, opts?) -> { unlock, setRain(0..1), setCrowd(0..1), sfx(name, opts), swell(kind, opts),
//                                   mute(bool), update(dt), dispose, unlocked, context }
//
// sfx names (opts: { power:0..1, gain, pan:-1..1, dist:metres, at:seconds from now }):
//   boot      boot on ball, weight, low thump and snap follow opts.power; opts.wet (true or 0..1) adds spray
//   post      post / bar ping
//   net       heavy thud into the net, then the swish (opts.power)
//   glove     keeper glove slap
//   wall      ball into the wall, dull thud
//   whistle   referee whistle (opts.long)
//   step      footstep on wet turf
//   thunder   far off thunder
//   ui        ui tap
//   coin      coin
//   deal      card deal
//   keep      card keep
//   level     level up
//   setBonus  suit set bonus
//   curse     suit set curse
//   sign      sign contract
//   roar      crowd, goal        (also swell('goal'))
//   groan     crowd, miss        (also swell('miss'))
//   gasp      crowd, post        (also swell('post'))
//   hush      crowd drops before the kick (also swell('hush'); opts.dur seconds, ends early on roar/groan/gasp)
// swell('calm') ends a hush. Aliases (bar, save, footstep, cheer, ...) are in ALIAS below.
// opts.context (second argument of createAudio) takes a ready context, e.g. an OfflineAudioContext.

export const SFX = ['boot', 'post', 'net', 'glove', 'wall', 'whistle', 'step', 'thunder', 'ui', 'coin', 'deal', 'keep',
  'level', 'setBonus', 'curse', 'sign', 'roar', 'groan', 'gasp', 'hush'];

const ALIAS = {
  kick: 'boot', strike: 'boot', bar: 'post', ping: 'post', swish: 'net', save: 'glove', keeper: 'glove', parry: 'glove', thud: 'wall',
  footstep: 'step', tap: 'ui', click: 'ui', card: 'deal', cardDeal: 'deal', cardKeep: 'keep', levelUp: 'level', levelup: 'level',
  setbonus: 'setBonus', set: 'setBonus', setCurse: 'curse', setcurse: 'curse', contract: 'sign', cheer: 'roar', goal: 'roar',
  miss: 'groan', saved: 'groan', wide: 'groan', over: 'groan', short: 'groan', ooh: 'gasp', calm: 'calm',
};

const CEIL = 0.92; // hard output ceiling of the final shaper
const VOWEL = { a: [730, 1090], o: [480, 850], u: [340, 720], e: [530, 1750] };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d) => (Number.isFinite(v) ? v : d);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAudio(settings = {}, opts = {}) {
  let ctx = null, offline = false, muted = settings.sound === false, disposed = false;
  let rainLevel = 0.6, crowdLevel = 0.5; // admin default
  let master, sfxBus, uiBus, rainGain, rainDuck, crowdGain, crowdDuck, crowdMood, chantGain, white, pink, brown;
  let chantIn = 6, hushUntil = 0, sleepTimer = 0;
  const bed = [];
  const rnd = mulberry32(0x5f1d17);
  const range = (a, b) => a + rnd() * (b - a);

  // ---------- graph helpers ----------
  const gain = (v = 1, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q = 0.707, to) => {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b;
  };
  const panner = (p, to) => {
    if (!ctx.createStereoPanner) return to;
    const s = ctx.createStereoPanner(); s.pan.value = clamp(p, -1, 1); s.connect(to); return s;
  };
  function hold(param, t) {
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
    else { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); }
  }
  function glide(param, v, tc = 0.3, t = ctx.currentTime) { hold(param, t); param.setTargetAtTime(v, t, tc); }

  function noiseBuffer(kind, seconds) {
    const sr = ctx.sampleRate, n = Math.floor(sr * seconds), fade = Math.floor(sr * 0.05);
    const raw = new Float32Array(n + fade);
    let b0 = 0, b1 = 0, b2 = 0, br = 0, peak = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = rnd() * 2 - 1;
      let v = w;
      if (kind === 'pink') {
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        v = b0 + b1 + b2 + w * 0.1848;
      } else if (kind === 'brown') { br = (br + 0.02 * w) / 1.02; v = br; }
      raw[i] = v;
    }
    const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    d.set(raw.subarray(0, n));
    for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); } // seamless loop
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] *= 0.9 / peak;
    return buf;
  }

  function dropletBuffer(seconds) { // sparse rain drops close to the listener
    const sr = ctx.sampleRate, n = Math.floor(sr * seconds), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let k = 0; k < seconds * 140; k++) {
      const at = Math.floor(rnd() * n), f = range(1400, 6000), amp = Math.pow(rnd(), 3) * 0.7, len = Math.floor(sr * 0.012);
      for (let i = 0; i < len; i++) {
        d[(at + i) % n] += amp * Math.sin((2 * Math.PI * f * i) / sr) * Math.exp((-6 * i) / len) * Math.min(1, i / 20);
      }
    }
    return buf;
  }

  const loop = (buf, rate, to) => {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
    s.connect(to); s.start(0, rnd() * buf.duration); bed.push(s); return s;
  };
  const lfo = (freq, depth, param, type = 'sine') => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    o.connect(gain(depth, param)); o.start(); bed.push(o); return o;
  };

  // ---------- beds ----------
  function buildGraph() {
    white = noiseBuffer('white', 3); pink = noiseBuffer('pink', 5); brown = noiseBuffer('brown', 5);

    // master -> limiter -> trim (undoes the compressor's auto make-up) -> soft ceiling
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(2049), knee = 0.7;
    for (let i = 0; i < curve.length; i++) {
      const x = i / 1024 - 1, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= knee ? a : knee + (CEIL - knee) * Math.tanh((a - knee) / (CEIL - knee)));
    }
    shaper.curve = curve; shaper.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 16; comp.attack.value = 0.002; comp.release.value = 0.22;
    comp.connect(gain(0.66, shaper));
    master = gain(muted ? 0 : 1, comp);
    sfxBus = gain(0.9, master);
    uiBus = gain(0.6, master);

    // rain: hiss + drops + low wash
    rainDuck = gain(1, master);
    rainGain = gain(0, rainDuck);
    loop(pink, 1, filter('highpass', 500, 0.5, filter('lowpass', 8500, 0.5, gain(0.16, rainGain))));
    loop(dropletBuffer(4), 1, gain(0.17, rainGain));
    loop(brown, 0.8, filter('lowpass', 320, 0.5, gain(0.12, rainGain)));

    // crowd: distance filter <- mood (hush / lift) <- duck <- level
    const far = filter('lowpass', 3200, 0.5, gain(1, master));
    crowdMood = gain(1, far);
    crowdDuck = gain(1, crowdMood);
    crowdGain = gain(0, crowdDuck);
    const groups = [0, 1, 2].map((i) => {
      const g = gain(1, crowdGain);
      lfo(0.047 + 0.031 * i, 0.28, g.gain); // slow swell, each stand on its own clock
      return g;
    });
    loop(brown, 1, filter('lowpass', 500, 0.6, gain(0.22, crowdGain))); // body of the stadium
    const vowels = Object.values(VOWEL);
    for (let i = 0; i < 26; i++) {
      const [f1, f2] = vowels[i % vowels.length], scale = range(0.8, 1.3);
      const voice = gain(0.3, panner(range(-0.9, 0.9), groups[i % 3]));
      const a = filter('bandpass', f1 * scale, range(5, 9), voice);
      const b = filter('bandpass', f2 * scale, range(7, 11), gain(0.6, voice));
      const src = loop(i % 2 ? pink : white, range(0.6, 1.1), a);
      src.connect(b);
      lfo(range(0.15, 1.3), 0.17, voice.gain);
      lfo(range(0.08, 0.5), f1 * 0.12, a.frequency);
    }

    // chant voices: held tones through vowel formants, silent until update() sings a phrase
    chantGain = gain(0, crowdGain);
    const oh1 = filter('bandpass', VOWEL.o[0], 4, chantGain), oh2 = filter('bandpass', VOWEL.o[1], 6, gain(0.6, chantGain));
    for (let i = 0; i < 10; i++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.value = (i < 7 ? 147 : 220) * range(0.975, 1.025);
      const g = gain(0.2); o.connect(g); g.connect(oh1); g.connect(oh2); o.start(); bed.push(o);
      lfo(range(3.5, 6), o.frequency.value * 0.012, o.frequency);
    }
    loop(white, 0.9, filter('bandpass', 700, 1.5, gain(0.35, chantGain)));

    applyLevels(1.2);
  }

  function applyLevels(tc) {
    glide(rainGain.gain, rainLevel, tc);
    glide(crowdGain.gain, crowdLevel * 0.75, tc);
  }

  function chant(t) { // "oh, oh oh, ohhh" three times over
    const beat = range(0.42, 0.5), pattern = [[0, 0.8], [1, 0.4], [1.5, 0.4], [2, 1.6]];
    hold(chantGain.gain, t);
    for (let bar = 0; bar < 3; bar++) {
      for (const [at, len] of pattern) {
        const s = t + (bar * 4 + at) * beat, level = 0.55 + 0.22 * bar;
        chantGain.gain.setTargetAtTime(level, s, 0.05);
        chantGain.gain.setTargetAtTime(level * 0.12, s + len * beat * 0.8, 0.06);
      }
    }
    chantGain.gain.setTargetAtTime(0, t + 12 * beat, 0.4);
  }

  // ---------- one-shots ----------
  // Every voice starts and ends at exact zero gain, so nothing clicks.
  function env(to, t, peak, attack, dur, sustain = 0) {
    const g = gain(0, to), p = g.gain, a = Math.max(0.002, attack);
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    if (sustain) p.setValueAtTime(peak, t + a + sustain);
    p.exponentialRampToValueAtTime(Math.max(1e-5, peak * 0.002), t + dur);
    p.linearRampToValueAtTime(0, t + dur + 0.012);
    return g;
  }
  function run(src, t, dur, tail, offset) {
    src.onended = () => { src.disconnect(); tail.disconnect(); };
    if (offset === undefined) src.start(t); else src.start(t, offset);
    src.stop(t + dur + 0.03);
  }
  function tone(out, t, { f, to, type = 'sine', peak = 0.3, attack = 0.003, dur = 0.2, sustain = 0, glideT }) {
    const o = ctx.createOscillator(), g = env(out, t, peak, attack, dur, sustain);
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + (glideT || dur));
    o.connect(g); run(o, t, dur, g);
    return o;
  }
  function noise(out, t, { buf = white, type = 'bandpass', f = 1000, to, q = 1, peak = 0.3, attack = 0.002, dur = 0.1, sustain = 0 }) {
    const s = ctx.createBufferSource(), g = env(out, t, peak, attack, dur, sustain), b = filter(type, f, q, g);
    s.buffer = buf; s.loop = true;
    if (to) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); }
    s.connect(b); run(s, t, dur, g, rnd() * buf.duration);
    return s;
  }

  function duck(t, depth, dur, targets) {
    for (const node of targets) {
      hold(node.gain, t);
      node.gain.linearRampToValueAtTime(depth, t + 0.04);
      node.gain.setTargetAtTime(1, t + 0.04 + dur, 0.35);
    }
  }
  function mood(t, v, rise, holdFor, fall = 0.9) {
    hold(crowdMood.gain, t);
    crowdMood.gain.linearRampToValueAtTime(v, t + rise);
    crowdMood.gain.setTargetAtTime(1, t + rise + holdFor, fall);
  }
  function react(t) { // any crowd reaction ends a hush and stops the chant
    hushUntil = 0;
    glide(chantGain.gain, 0, 0.1, t);
    chantIn = Math.max(chantIn, 9);
  }

  // many short-lived formant voices: the crowd reacting as people rather than as one hiss
  function crowdVoices(out, t, { count, f1, f2, endMul, dur, attack, spread, peak, sustain = 0 }) {
    for (let i = 0; i < count; i++) {
      const scale = range(0.82, 1.28), s = t + rnd() * spread, d = dur * range(0.75, 1), pan = panner(range(-0.85, 0.85), out);
      for (const [f, q, k] of [[f1, 6, 1], [f2, 8, 0.65]]) {
        noise(pan, s, { buf: i % 2 ? pink : white, f: f * scale, to: f * scale * endMul, q, peak: peak * k, attack: attack * range(0.7, 1.4), dur: d, sustain: d * sustain });
      }
      if (i % 3 === 0) { // a few real voices inside the noise
        const form = filter('bandpass', f1 * scale * 1.2, 2.5, pan), base = range(130, 290);
        tone(form, s, { f: base, to: base * endMul, type: 'sawtooth', peak: peak * 0.22, attack, dur: d, sustain: d * sustain });
      }
    }
  }

  const PLAY = {
    boot(out, t, o) {
      const p = clamp(num(o.power, 0.6), 0, 1);
      tone(out, t, { f: 130 + 90 * p, to: 46, peak: 0.45 + 0.4 * p, dur: 0.16 + 0.12 * p, glideT: 0.11 });
      noise(out, t, { type: 'lowpass', f: 900 + 3200 * p, q: 0.8, peak: 0.3 + 0.5 * p, dur: 0.07 + 0.03 * p });
      noise(out, t, { f: 2600, q: 2.5, peak: 0.1 + 0.35 * p, attack: 0.002, dur: 0.028 });
      tone(out, t, { f: 92 + 16 * p, to: 48, peak: 0.25 + 0.55 * p, attack: 0.006, dur: 0.18 + 0.16 * p }); // low thump, felt more than heard
      const wet = clamp(Number(o.wet) || 0, 0, 1);
      if (wet > 0.05) noise(out, t + 0.008, { f: 4200, to: 1700, q: 1.1, peak: (0.08 + 0.2 * p) * wet, attack: 0.008, dur: 0.14 });
      duck(t, 0.55, 0.25, [crowdDuck]);
    },
    post(out, t) {
      for (const [f, peak, dur] of [[523, 0.34, 1.3], [531, 0.2, 1.1], [1391, 0.22, 0.85], [2268, 0.12, 0.5], [3417, 0.07, 0.3]]) tone(out, t, { f, peak, dur, attack: 0.002 });
      noise(out, t, { type: 'highpass', f: 2500, peak: 0.25, dur: 0.02 });
      duck(t, 0.45, 0.4, [crowdDuck, rainDuck]);
    },
    net(out, t, o) {
      const p = clamp(num(o.power, 0.7), 0, 1);
      tone(out, t, { f: 98, to: 44, peak: 0.4 + 0.35 * p, attack: 0.006, dur: 0.26 + 0.1 * p }); // the ball's weight in the net
      noise(out, t, { buf: pink, type: 'lowpass', f: 380, peak: 0.45 + 0.3 * p, attack: 0.005, dur: 0.2 });
      noise(out, t, { f: 5200, to: 1500, q: 0.9, peak: 0.45, attack: 0.025, dur: 0.55 });
      noise(out, t, { type: 'highpass', f: 3500, peak: 0.12, attack: 0.03, dur: 0.35 });
      for (let i = 0; i < 6; i++) noise(out, t + 0.04 + i * 0.045, { f: range(2200, 5000), q: 3, peak: 0.28 * (1 - i / 7), attack: 0.006, dur: 0.045 });
    },
    glove(out, t) {
      noise(out, t, { f: 1500, q: 0.9, peak: 0.9, dur: 0.075 });
      noise(out, t + 0.012, { type: 'highpass', f: 3000, peak: 0.3, dur: 0.045 });
      tone(out, t, { f: 260, to: 110, peak: 0.4, dur: 0.1 });
      duck(t, 0.6, 0.2, [crowdDuck]);
    },
    wall(out, t) {
      tone(out, t, { f: 105, to: 52, peak: 0.6, dur: 0.22 });
      noise(out, t, { buf: pink, type: 'lowpass', f: 480, peak: 0.75, attack: 0.004, dur: 0.16 });
    },
    whistle(out, t, o) {
      const d = o.long ? 1.1 : 0.45, trill = gain(0.75, out), l = ctx.createOscillator(), depth = gain(0.25, trill.gain);
      l.frequency.value = 34; l.connect(depth); run(l, t, d, depth);
      for (const [f, peak] of [[2350, 0.2], [2440, 0.16], [4750, 0.035]]) tone(trill, t, { f: f * 0.96, to: f, glideT: 0.05, peak, attack: 0.015, sustain: d - 0.08, dur: d });
      noise(trill, t, { f: 2400, q: 4, peak: 0.09, attack: 0.01, sustain: d - 0.08, dur: d });
      duck(t, 0.5, d, [crowdDuck, rainDuck]);
    },
    step(out, t) {
      const k = range(0.85, 1.15);
      noise(out, t, { buf: brown, type: 'lowpass', f: 420 * k, peak: 0.6, attack: 0.004, dur: 0.09 });
      noise(out, t + 0.012, { f: 3100 * k, to: 1300 * k, q: 1.4, peak: 0.2, attack: 0.012, dur: 0.11 });
    },
    thunder(out, t) {
      const low = filter('lowpass', 260, 0.6, out);
      for (const [at, peak, dur] of [[0, 0.5, 2.2], [0.45, 0.8, 2.6], [1.3, 0.55, 2.4], [2.2, 0.3, 2.0]]) {
        noise(low, t + at, { buf: brown, type: 'lowpass', f: range(110, 320), peak, attack: range(0.12, 0.35), dur });
      }
    },
    ui(out, t) {
      tone(out, t, { f: 920, to: 1240, peak: 0.22, attack: 0.004, dur: 0.055 });
    },
    coin(out, t) {
      for (const [at, f] of [[0, 1976], [0.085, 2637]]) {
        tone(out, t + at, { f, peak: 0.2, dur: at ? 0.45 : 0.12 });
        tone(out, t + at, { f: f * 2.76, peak: 0.06, dur: 0.14 });
      }
    },
    deal(out, t) {
      noise(out, t, { f: 2200, to: 6500, q: 1.2, peak: 0.35, attack: 0.03, dur: 0.11 });
      noise(out, t + 0.1, { f: 1800, q: 2, peak: 0.22, dur: 0.03 });
    },
    keep(out, t) {
      noise(out, t, { f: 3000, q: 1.5, peak: 0.25, dur: 0.035 });
      tone(out, t + 0.02, { f: 587, type: 'triangle', peak: 0.3, dur: 0.18 });
      tone(out, t + 0.11, { f: 880, type: 'triangle', peak: 0.28, dur: 0.35 });
    },
    level(out, t) {
      [523, 659, 784, 1047].forEach((f, i) => {
        tone(out, t + i * 0.085, { f, type: 'triangle', peak: 0.26, attack: 0.008, dur: i === 3 ? 0.7 : 0.22 });
        tone(out, t + i * 0.085, { f: f * 2, peak: 0.07, dur: 0.2 });
      });
    },
    setBonus(out, t) {
      for (const f of [392, 494, 587, 784]) tone(out, t, { f, type: 'triangle', peak: 0.17, attack: 0.05, sustain: 0.35, dur: 1.4 });
      for (let i = 0; i < 8; i++) tone(out, t + 0.1 + i * 0.07, { f: [1568, 1976, 2349, 3136][i % 4], peak: 0.07, dur: 0.3 });
      duck(t, 0.55, 0.9, [crowdDuck, rainDuck]);
    },
    curse(out, t) {
      const low = filter('lowpass', 900, 3, out);
      low.frequency.setValueAtTime(1100, t); low.frequency.exponentialRampToValueAtTime(160, t + 1.5);
      for (const f of [110, 112.3, 155.6]) tone(low, t, { f, to: f * 0.62, type: 'sawtooth', peak: 0.26, attack: 0.04, sustain: 0.5, dur: 1.6 });
      tone(out, t, { f: 70, to: 38, peak: 0.35, dur: 1.2 });
      duck(t, 0.45, 1.1, [crowdDuck, rainDuck]);
    },
    sign(out, t) {
      [0, 0.11, 0.2, 0.33].forEach((at, i) => noise(out, t + at, { f: range(2800, 4800), to: range(2200, 5200), q: 2.2, peak: 0.24, attack: 0.02, dur: i === 3 ? 0.18 : 0.08 }));
      tone(out, t + 0.6, { f: 120, to: 55, peak: 0.55, dur: 0.18 }); // stamp
      noise(out, t + 0.6, { type: 'lowpass', f: 900, peak: 0.4, dur: 0.05 });
      for (const f of [440, 660]) tone(out, t + 0.72, { f, type: 'triangle', peak: 0.17, attack: 0.01, dur: 0.8 });
    },
    roar(out, t) {
      react(t);
      mood(t, 2.1, 0.35, 3, 1.4);
      duck(t, 0.55, 2.2, [rainDuck]);
      crowdVoices(out, t, { count: 22, f1: VOWEL.a[0], f2: VOWEL.a[1], endMul: 1.08, dur: 4.2, attack: 0.28, spread: 0.3, peak: 0.34, sustain: 0.3 });
      noise(out, t, { buf: pink, f: 900, to: 1400, q: 0.5, peak: 0.45, attack: 0.3, sustain: 1.4, dur: 4 });
    },
    groan(out, t) {
      react(t);
      mood(t, 0.5, 0.25, 1.4);
      crowdVoices(out, t, { count: 16, f1: VOWEL.o[0] * 1.15, f2: VOWEL.o[1] * 1.1, endMul: 0.62, dur: 2.1, attack: 0.16, spread: 0.18, peak: 0.34 });
    },
    gasp(out, t) {
      react(t);
      mood(t, 0.4, 0.06, 0.8, 0.5);
      crowdVoices(out, t, { count: 16, f1: VOWEL.e[0], f2: VOWEL.e[1], endMul: 1.3, dur: 0.75, attack: 0.09, spread: 0.05, peak: 0.4 });
      noise(out, t, { type: 'highpass', f: 1800, peak: 0.12, attack: 0.12, dur: 0.55 }); // the intake of breath
    },
    hush(out, t, o) {
      const dur = num(o.dur, 6);
      hushUntil = t + dur;
      glide(chantGain.gain, 0, 0.15, t);
      mood(t, 0.18, 0.9, dur, 0.8);
    },
    calm(out, t) {
      hushUntil = 0;
      glide(crowdMood.gain, 1, 0.5, t);
    },
  };

  // per-sound trim so the one-shots sit together
  const TRIM = { glove: 1.15, step: 0.8, thunder: 0.9, ui: 0.8, roar: 1.9, groan: 2, gasp: 1.8, deal: 1.1, net: 1.1 };
  const DIST = { thunder: 45 }; // metres used when the caller gives none
  const IS_UI = new Set(['ui', 'coin', 'deal', 'keep', 'level', 'setBonus', 'curse', 'sign']);

  function sfx(name, o = {}) {
    if (!ctx || muted || disposed || (!offline && ctx.state !== 'running' && ctx.state !== 'suspended')) return;
    if (!offline && typeof document !== 'undefined' && document.hidden) return; // do not queue sounds for later
    const key = Object.hasOwn(PLAY, name) ? name : ALIAS[name];
    if (!key) return;
    const t = ctx.currentTime + 0.005 + Math.max(0, num(o.at, 0));
    const crowd = key === 'roar' || key === 'groan' || key === 'gasp';
    let out = IS_UI.has(key) ? uiBus : sfxBus;
    const g = num(o.gain, 1) * (TRIM[key] || 1), dist = Math.max(0, num(o.dist, DIST[key] || 0));
    const trim = gain(clamp(g, 0, 4) / (1 + dist / 70), out);
    out = trim;
    if (dist > 2) out = filter('lowpass', clamp(19000 / (1 + Math.pow(dist / 18, 1.4)), 250, 19000), 0.5, out);
    if (!crowd && o.pan) out = panner(o.pan, out);
    PLAY[key](out, t, o);
  }

  // ---------- lifecycle ----------
  function wake() {
    if (ctx && !offline && !muted && ctx.state !== 'closed' && ctx.state !== 'running' && !(typeof document !== 'undefined' && document.hidden)) {
      ctx.resume().catch(() => {});
    }
  }
  function unlock() {
    if (disposed) return false;
    if (!ctx) {
      try {
        const Ctor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        ctx = opts.context || (Ctor ? new Ctor({ latencyHint: 'interactive' }) : null);
        if (!ctx) return false;
        offline = typeof ctx.startRendering === 'function';
        buildGraph();
      } catch { ctx = null; return false; }
    }
    wake();
    return true;
  }
  function onVisible() {
    if (!ctx || offline || ctx.state === 'closed') return;
    if (document.hidden) ctx.suspend().catch(() => {}); else wake();
  }
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
  if (typeof document !== 'undefined' && !opts.context) {
    for (const e of GESTURES) document.addEventListener(e, unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisible);
  }

  return {
    unlock,
    sfx,
    swell(kind, o) { sfx(kind, o); },
    setRain(v) { rainLevel = clamp(num(v, rainLevel), 0, 1.5); if (ctx) glide(rainGain.gain, rainLevel, 0.5); },
    setCrowd(v) { crowdLevel = clamp(num(v, crowdLevel), 0, 1.5); if (ctx) glide(crowdGain.gain, crowdLevel * 0.75, 0.6); },
    mute(v = true) {
      muted = !!v;
      if (!ctx) return;
      glide(master.gain, muted ? 0 : 1, 0.03);
      clearTimeout(sleepTimer);
      if (offline) return;
      if (muted) sleepTimer = setTimeout(() => { if (muted && ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 400);
      else wake();
    },
    update(dt) {
      if (!ctx || muted || crowdLevel < 0.15 || (!offline && ctx.state !== 'running')) return;
      chantIn -= Math.min(num(dt, 0), 0.25);
      if (chantIn <= 0 && ctx.currentTime >= hushUntil) { chant(ctx.currentTime + 0.05); chantIn = range(14, 26); }
    },
    dispose() {
      disposed = true;
      clearTimeout(sleepTimer);
      if (typeof document !== 'undefined') {
        for (const e of GESTURES) document.removeEventListener(e, unlock, { capture: true });
        document.removeEventListener('visibilitychange', onVisible);
      }
      for (const s of bed) { try { s.stop(); } catch { /* already stopped */ } }
      bed.length = 0;
      if (ctx && !offline) ctx.close().catch(() => {});
      ctx = null;
    },
    get unlocked() { return !!ctx; },
    get context() { return ctx; },
  };
}
