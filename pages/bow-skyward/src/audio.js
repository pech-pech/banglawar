// Skyward audio: everything is synthesised here (WebAudio), driven by ctx + bus events. No THREE, no assets.
// Not heard by ear: levels and timbres are checked by numbers only, until M listens.
import { mulberry32, clamp, lerp, smooth, FALLS, HERD_HOME, ISLANDS, rimZ } from './layout.js';

export const VOICE_CAP = 20;          // beds + one-shots
const BEDS = 5;                       // wind, falls, insects, arrow whoosh (old), arrow flight
const SHOTS = VOICE_CAP - BEDS;
// How full the one-shot pool may be before a sound of this priority has to steal or drop.
// 0 music, 1 small world sounds, 2 player foley, 3 shot + hit, 4 bullseye / beacon / roar / ride
const LIMIT = [7, 11, 13, 15, SHOTS];

const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
// D major pentatonic (day); the same notes rooted on B at night.
const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const DAY_CHORDS = [[50, 57, 64, 66], [47, 54, 62, 69], [43, 50, 59, 66], [45, 52, 59, 64]];
const NIGHT_CHORDS = [[47, 54, 57, 62], [43, 50, 54, 59], [40, 47, 54, 57], [42, 49, 52, 57]];
const DENSITY = { menu: 0.6, aim: 0.34, draw: 0.14, flight: 0.08, impact: 0.2, ride: 0.55 };

// Soft ceiling: linear to 0.6, never above 0.88 whatever comes in.
function ceilingCurve() {
  const n = 2049, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.6 ? a : 0.6 + 0.28 * Math.tanh((a - 0.6) / 0.28));
  }
  return c;
}

// Sound choices (Tweak menu: arrowSfx, hitSfx). 0 = the first version, kept to compare.
export const ARROW_SFX = ['Old hiss', 'Feather', 'Soft wind', 'Whistle', 'Star hum'];
export const HIT_SFX = ['Old bells', 'Wood thunk', 'Big drum', 'Crystal break', 'Marimba'];

// opts (tests and sample page): context = an OfflineAudioContext, noLimit = bypass compressor + ceiling, quiet = no music, no nature beds.
export function createAudio(ctx, opts = {}) {
  const seed = (num(ctx.seed, 1) ^ 0x5a0d10) >>> 0;
  const rnd = mulberry32(seed);              // effects
  const mrnd = mulberry32(seed ^ 0x3c6ef372); // music, so effects never shift the tune
  const rr = (a, b) => a + rnd() * (b - a);

  let ac = null, master = null, dry = null, music = null, wet = null, verb = null;
  let noise = null, pink = null, muted = false, volume = 0.8, tier = 2, disposed = false;
  let state = ctx.state || 'menu';
  const voices = [], plucks = new Map(), last = Object.create(null), offs = [];
  const stats = { voices: 0, maxVoices: 0, played: 0, dropped: 0, stolen: 0 };
  let beds = null, nextBeat = 0, beat = 0, bar = 0, degree = 4, bedT = -1, moveT = -1, drawPrev = 0, chirpAt = 0;
  let prevDist = -1, prevMoveT = -1, ride = null, sparkAt = 0;

  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const live = () => !!ac && !muted && !disposed && !hidden() && (!!opts.context || ac.state === 'running');

  // ---------------------------------------------------------------- graph
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };

  function noiseBuffer(sec, isPink) {
    const len = (ac.sampleRate * sec) | 0, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = rnd() * 2 - 1;
      if (isPink) { b0 = 0.997 * b0 + 0.029591 * w; b1 = 0.985 * b1 + 0.032534 * w; b2 = 0.95 * b2 + 0.048056 * w; d[i] = clamp((b0 + b1 + b2 + 0.05 * w) * 1.4, -1, 1); }
      else d[i] = w;
    }
    // cross-fade the tail into the head so the loop has no click
    const f = (ac.sampleRate * 0.05) | 0;
    for (let i = 0; i < f; i++) { const k = i / f; d[len - f + i] = d[len - f + i] * (1 - k) + d[i] * k; }
    return buf;
  }

  function impulse(sec) {
    const len = (ac.sampleRate * sec) | 0, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { lp += (rnd() * 2 - 1 - lp) * 0.45; d[i] = lp * (1 - i / len) ** 2.6; }
    }
    return buf;
  }

  function loopSrc(buf, to) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(0, rnd() * buf.duration * 0.9); return s; }

  function build() {
    master = gain(muted ? 0 : volume);
    if (opts.noLimit) master.connect(ac.destination);
    else {
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.22;
      const ceil = ac.createWaveShaper(); ceil.curve = ceilingCurve();
      master.connect(comp); comp.connect(ceil); ceil.connect(ac.destination);
    }
    dry = gain(0.9, master);
    music = filt('lowpass', 4200, 0.4, master);
    verb = ac.createConvolver(); verb.buffer = impulse(1.8);
    const ret = gain(0.5, master); verb.connect(ret);
    wet = gain(tier > 0 ? 1 : 0, verb);
    noise = noiseBuffer(2, false); pink = noiseBuffer(3, true);

    // beds: fixed node sets, only their params move
    const wind = { g: gain(0, dry) }; wind.f = filt('bandpass', 420, 0.7, wind.g); wind.src = loopSrc(pink, wind.f);
    const falls = { g: gain(0, dry) }; falls.p = ac.createStereoPanner(); falls.p.connect(falls.g); falls.f = filt('lowpass', 900, 0.3, falls.p); falls.src = loopSrc(noise, falls.f);
    const bug = { g: gain(0, dry), oscs: [] };
    for (const [f, rate, pan] of [[4310, 17, -0.6], [3820, 13.5, 0.55]]) {
      const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(bug.g);
      const slow = gain(0.5, p), am = gain(0.5, slow);
      const o = ac.createOscillator(); o.frequency.value = f; o.connect(am);
      const l = ac.createOscillator(); l.type = 'square'; l.frequency.value = rate; const ld = gain(0.5, am.gain); l.connect(ld);
      const s = ac.createOscillator(); s.frequency.value = rate / 19; const sd = gain(0.5, slow.gain); s.connect(sd);
      o.start(); l.start(); s.start(); bug.oscs.push(o, l, s);
    }
    const whoosh = { g: gain(0, dry) }; whoosh.f = filt('bandpass', 900, 1.4, whoosh.g); whoosh.src = loopSrc(noise, whoosh.f);
    // arrow flight, one fixed set for every choice: fluttering air, a thin whistle, a two-note hum
    const fly = { air: gain(0, dry), whis: gain(0, dry), hum: gain(0, dry) };
    fly.am = gain(1, fly.air); fly.airF = filt('bandpass', 600, 0.7, fly.am); loopSrc(pink, fly.airF);
    fly.lfo = ac.createOscillator(); fly.lfo.frequency.value = 24; fly.depth = gain(0, fly.am.gain); fly.lfo.connect(fly.depth); fly.lfo.start();
    fly.whisF = filt('bandpass', 1200, 28, fly.whis); loopSrc(noise, fly.whisF);
    fly.humO = [hz(69), hz(76) * 1.002].map((f) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(fly.hum); o.start(); return o; });
    beds = { wind, falls, bug, whoosh, fly }; sparkAt = 0;
    nextBeat = ac.currentTime + 0.1; bedT = -1; chirpAt = ac.currentTime + 3;
  }

  // ---------------------------------------------------------------- voices
  function prune(t) {
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= t) voices.splice(i, 1);
    stats.voices = BEDS + voices.length;
  }

  function kill(v, t, tc = 0.012) {
    v.g.gain.cancelScheduledValues(t);
    v.g.gain.setTargetAtTime(0, t, tc);
    for (const s of v.src) { try { s.stop(t + tc * 6); } catch (e) { /* already stopped */ } }
  }

  // Returns a voice {g, end, src} or null. Sources added with osc()/buf() die with it.
  function voice(pri, dur, level, pan = 0, send = 0, bus = null) {
    if (!live()) return null;
    const t = ac.currentTime;
    prune(t);
    if (voices.length >= LIMIT[pri]) {
      let k = -1;
      for (let i = 0; i < voices.length; i++) if (voices[i].pri <= pri && (k < 0 || voices[i].pri < voices[k].pri)) k = i;
      if (k < 0 || (voices[k].pri === pri && pri < 2)) { stats.dropped++; return null; }
      kill(voices[k], t); voices.splice(k, 1); stats.stolen++;
    }
    const g = ac.createGain(); g.gain.value = clamp(num(level), 0, 1);
    let tail = g;
    if (pan) { tail = ac.createStereoPanner(); tail.pan.value = clamp(num(pan), -1, 1); g.connect(tail); }
    tail.connect(bus || dry);
    let sg = null;
    if (send > 0 && tier > 0) { sg = gain(send, wet); tail.connect(sg); }
    const v = {
      pri, g, t, end: t + dur, src: [], left: 0,
      add(s, at, stop) {
        this.src.push(s); this.left++;
        s.onended = () => { if (--this.left === 0) { g.disconnect(); tail.disconnect(); sg?.disconnect(); } };
        s.start(at); s.stop(Math.min(stop, this.end));
        return s;
      },
    };
    voices.push(v); stats.played++;
    stats.voices = BEDS + voices.length; stats.maxVoices = Math.max(stats.maxVoices, stats.voices);
    return v;
  }

  // attack/decay envelope into `to`
  function env(to, at, a, peak, d) {
    const g = gain(0, to);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + a);
    g.gain.exponentialRampToValueAtTime(0.0005, at + a + d);
    return g;
  }
  function osc(v, type, f0, f1, at, dur, to) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    o.connect(to); return v.add(o, at, at + dur + 0.02);
  }
  function hiss(v, at, dur, to, buf = noise) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to);
    return v.add(s, at, at + dur + 0.02);
  }
  // one noise puff with a sweeping filter
  function puff(v, at, type, f0, f1, q, a, peak, d, buf) {
    const f = filt(type, f0, q, env(v.g, at, a, peak, d));
    f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + a + d);
    hiss(v, at, a + d, f, buf);
  }
  function tone(v, type, f0, f1, at, a, peak, d) { osc(v, type, f0, f1, at, a + d, env(v.g, at, a, peak, d)); }

  // Karplus-Strong string, cached per note: harp for the music, also the bow string.
  function pluckBuf(midi) {
    let b = plucks.get(midi);
    if (b) return b;
    const sr = ac.sampleRate, len = (sr * 1.7) | 0, n = Math.max(2, Math.round(sr / hz(midi))), ring = new Float32Array(n);
    const r = mulberry32(seed + midi);
    let prev = 0;
    for (let i = 0; i < n; i++) { prev += (r() * 2 - 1 - prev) * 0.55; ring[i] = prev; }
    b = ac.createBuffer(1, len, sr);
    const d = b.getChannelData(0);
    let p = 0, peak = 1e-6;
    for (let i = 0; i < len; i++) {
      const q = (p + 1) % n, out = ring[p];
      ring[p] = (out + ring[q]) * 0.4982; p = q;
      d[i] = out * Math.min(1, i / 90) * Math.min(1, (len - i) / 2000);
      const a = Math.abs(d[i]); if (a > peak) peak = a;
    }
    for (let i = 0; i < len; i++) d[i] /= peak;
    plucks.set(midi, b);
    return b;
  }
  function pluck(v, midi, at, level) {
    const s = ac.createBufferSource(); s.buffer = pluckBuf(midi);
    const g = gain(level, v.g); s.connect(g); v.add(s, at, at + 1.7);
  }
  // FM-ish bell: fundamental plus inharmonic partials
  function bell(v, midi, at, level, dur) {
    const f = hz(midi);
    tone(v, 'sine', f, f, at, 0.004, level, dur);
    tone(v, 'sine', f * 2.76, f * 2.76, at, 0.003, level * 0.28, dur * 0.35);
    tone(v, 'sine', f * 5.4, f * 5.4, at, 0.002, level * 0.1, dur * 0.12);
  }

  // ---------------------------------------------------------------- space
  let pan = 0;
  // distance gain for a world position (also sets `pan` from the camera's right vector)
  function at(pos, ref = 30) {
    pan = 0;
    const e = ctx.camera?.matrixWorld?.elements;
    if (!pos || !e || !Number.isFinite(pos.x + pos.y + pos.z)) return 0.7;
    const dx = pos.x - e[12], dy = pos.y - e[13], dz = pos.z - e[14], d = Math.hypot(dx, dy, dz);
    if (!Number.isFinite(d)) return 0.7;
    pan = d > 0.5 ? clamp(((dx * e[0] + dy * e[1] + dz * e[2]) / d) * 0.75, -0.8, 0.8) : 0;
    return ref / (ref + d);
  }
  // true when the same kind of sound played less than `gap` seconds ago
  function tooSoon(key, gap) {
    if (!ac) return true;
    const t = ac.currentTime;
    if (last[key] !== undefined && t - last[key] < gap) return true;
    last[key] = t; return false;
  }

  // ---------------------------------------------------------------- sounds
  function creak(power) {
    const v = voice(2, 0.13, 0.9);
    if (!v) return;
    const t = v.t, f = 240 + power * 620 + rr(-40, 40);
    const bp = filt('bandpass', f, 11, env(v.g, t, 0.01, 1.8, 0.09));
    osc(v, 'sawtooth', 38 + power * 50 + rr(-5, 5), 30 + power * 40, t, 0.11, bp);
    puff(v, t, 'bandpass', f * 2.2, f * 2, 6, 0.008, 0.45, 0.06);
  }
  function twang(power) {
    const v = voice(3, 1.1, 0.8, 0.12, 0.12);
    if (!v) return;
    const t = v.t;
    pluck(v, 43 + Math.round(power * 5), t, 0.42);
    tone(v, 'triangle', 190 + power * 60, 92, t, 0.003, 0.3, 0.16);
    puff(v, t, 'bandpass', 2600, 700, 1.1, 0.008, 0.4 * (0.4 + power), 0.22);
  }
  const choice = (key, list) => clamp(Math.round(num(ctx.tw?.(key), 1)), 0, list.length - 1);
  // 1: arrowhead bites into painted wood, then the shaft quivers
  function woodHit(v, t, score, bull) {
    const k = 1 + score * 0.025;
    puff(v, t, 'bandpass', 2100, 800, 1.2, 0.001, 0.8, 0.035);
    tone(v, 'sine', 230 * k, 95, t, 0.002, 0.5, 0.15);
    for (const [f, l, d] of [[460, 0.4, 0.09], [845, 0.34, 0.06], [1390, 0.2, 0.035]]) tone(v, 'triangle', f * k, f * k * 0.93, t, 0.001, l, d); // wood body, heard on phone speakers
    for (let i = 0; i < 9; i++) tone(v, 'triangle', 330 * k, 300 * k, t + 0.05 + i * 0.034, 0.003, 0.24 * 0.76 ** i, 0.028);
    if (bull) { tone(v, 'sine', 98, 49, t, 0.004, 0.5, 0.5); [50, 57, 62, 66, 69, 74].forEach((m, i) => pluck(v, m, t + 0.13 + i * 0.045, 0.3)); }
  }
  // 2: deep skin drum
  function drumHit(v, t, score, bull) {
    const boom = (at0, l) => {
      tone(v, 'sine', 135 + score * 3, 50, at0, 0.003, 0.65 * l, 0.6);
      tone(v, 'triangle', 390 + score * 6, 200, at0, 0.002, 0.4 * l, 0.22); tone(v, 'triangle', 640, 420, at0, 0.001, 0.18 * l, 0.09); // skin tone, heard on phone speakers
      puff(v, at0, 'lowpass', 1500, 200, 0.6, 0.002, 0.5 * l, 0.09, pink);
    };
    boom(t, 1);
    if (bull) { boom(t + 0.17, 0.7); boom(t + 0.34, 1); puff(v, t + 0.34, 'highpass', 5200, 3800, 0.5, 0.004, 0.09, 1.1); }
  }
  // 3: disc shatters, shards ring as they scatter
  function crystalHit(v, t, score, bull) {
    tone(v, 'sine', 190, 85, t, 0.002, 0.42, 0.11);
    puff(v, t, 'highpass', 3200, 5200, 0.7, 0.001, 0.34, 0.1);
    const n = bull ? 18 : 6 + (score >> 1);
    for (let i = 0; i < n; i++) {
      const f = hz(PENTA[(rnd() * PENTA.length) | 0] + 24) * rr(0.985, 1.015), t0 = t + 0.012 + (bull ? 0.7 : 0.36) * (i / n) ** 1.4 + rr(0, 0.02);
      tone(v, 'sine', f, f, t0, 0.001, rr(0.05, 0.13) * (1 - 0.6 * i / n), rr(0.12, 0.4));
    }
  }
  // 4: wooden bars, higher score = higher note
  function marimbaHit(v, t, score, bull) {
    const bar1 = (m, at0, l) => {
      const f = hz(m);
      tone(v, 'sine', f, f, at0, 0.002, 0.5 * l, 0.42); tone(v, 'sine', f * 3.93, f * 3.93, at0, 0.001, 0.14 * l, 0.07);
      puff(v, at0, 'bandpass', 1500, 900, 1.5, 0.001, 0.2 * l, 0.02);
    };
    if (bull) [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => bar1(m, t + i * 0.07, 0.62 + i * 0.05));
    else { bar1(PENTA[score - 1] - 5, t, 0.8); bar1(PENTA[score - 1], t + 0.08, 0.7); }
  }
  function hit(d) {
    const score = clamp(Math.round(num(d.score, 5)), 1, 10), bull = !!d.bull || score >= 10;
    const g = 0.5 + 0.5 * at(d.pos, 60), p = pan, kind = choice('hitSfx', HIT_SFX);
    const v = voice(bull ? 4 : 3, bull ? 3.4 : 2, g, p * 0.6, [0.45, 0.16, 0.35, 0.4, 0.3][kind]);
    if (!v) return;
    const t = v.t;
    if (kind) return [null, woodHit, drumHit, crystalHit, marimbaHit][kind](v, t, score, bull);
    puff(v, t, 'bandpass', 1500, 500, 1.5, 0.002, 0.34, 0.07);
    tone(v, 'sine', 170, 70, t, 0.003, 0.3, 0.16);
    if (bull) [74, 78, 81, 86, 88].forEach((m, i) => bell(v, m, t + 0.04 + i * 0.085, 0.14, 2.6 - i * 0.2));
    else {
      bell(v, PENTA[score - 1], t + 0.02, 0.26, 0.8 + score * 0.08);
      if (score >= 7) bell(v, PENTA[score - 4], t + 0.09, 0.12, 0.9);
    }
  }
  function miss(d) {
    const s = d.surface, g = 0.3 + 0.7 * at(d.pos, 40), p = pan;
    if (s === 'water') return splash(d.pos, false);
    const v = voice(2, 1, g, p, 0.2);
    if (!v) return;
    const t = v.t;
    if (s === 'cloud') puff(v, t, 'lowpass', 900, 200, 0.5, 0.12, 0.35, 0.6, pink);
    else if (s === 'rock') { tone(v, 'triangle', 900, 520, t, 0.002, 0.22, 0.09); puff(v, t, 'highpass', 2200, 3000, 0.8, 0.002, 0.3, 0.1); }
    else { tone(v, 'sine', 130, 55, t, 0.004, 0.45, 0.18); puff(v, t, 'lowpass', 1400, 300, 0.7, 0.004, 0.3, 0.2); }
  }
  function splash(pos, big) {
    const g = at(pos, big ? 55 : 30), p = pan;
    if (tooSoon('splash', 0.12)) return;
    const v = voice(big ? 2 : 1, 1.2, (big ? 0.9 : 0.55) * (0.25 + g), p, 0.25);
    if (!v) return;
    const t = v.t;
    puff(v, t, 'bandpass', big ? 900 : 1600, big ? 2600 : 3800, 0.7, 0.03, 0.45, big ? 0.7 : 0.35);
    tone(v, 'sine', big ? 180 : 420, big ? 60 : 900, t, 0.005, 0.22, big ? 0.3 : 0.08);
    for (let i = 0; i < 3; i++) tone(v, 'sine', rr(700, 1200), rr(1500, 2300), t + 0.15 + i * 0.13 + rr(0, 0.05), 0.004, 0.07, 0.06);
  }
  function step(d) {
    const big = !!d.big, g = at(d.pos, big ? 45 : 9), p = pan;
    if ((!big && g < 0.12) || tooSoon(big ? 'stepB' : 'step', big ? 0.25 : 0.09)) return;
    const v = voice(1, 0.6, g * (big ? 1 : 0.55), p, big ? 0.2 : 0);
    if (!v) return;
    const t = v.t;
    if (big) { tone(v, 'sine', 72, 34, t, 0.012, 0.75, 0.42); puff(v, t, 'lowpass', 380, 90, 0.6, 0.015, 0.4, 0.3, pink); }
    else puff(v, t, 'lowpass', 900 + rr(-200, 300), 300, 0.8, 0.004, 1, 0.07);
  }
  function flap(d) {
    const g = at(d.pos, 20), p = pan;
    if (g < 0.1 || tooSoon('flap', 0.2)) return;
    const v = voice(1, 0.6, g * 1.2, p, 0.1);
    if (!v) return;
    puff(v, v.t, 'lowpass', 220, 800, 0.9, 0.14, 0.5, 0.26, pink);
  }
  function chirp(pos, pri, level) {
    const g = at(pos, 18), p = pan, v = voice(pri, 0.8, level * (0.2 + g), p, 0.3);
    if (!v) return;
    const base = rr(900, 1350);
    let t = v.t;
    for (let i = 0, n = 2 + ((rnd() * 3) | 0); i < n; i++) {
      const f = base * rr(0.85, 1.35);
      tone(v, 'sine', f, f * rr(1.15, 1.6), t, 0.012, 0.22, 0.07);
      tone(v, 'triangle', f * 2.01, f * 2.6, t, 0.012, 0.05, 0.05);
      t += rr(0.09, 0.15);
    }
  }
  // Formant roar: buzzing throat + breath through three resonances that open and close.
  function roar(d) {
    const who = String(d.who || '').toLowerCase();
    if (who.includes('run') || who.includes('herd')) return chirp(d.pos, 2, 1);
    const fly = who.includes('fly') || who.includes('ptero');
    const g = at(d.pos, fly ? 60 : 110), p = pan;
    if (tooSoon(fly ? 'screech' : 'roar', 0.9)) return;
    const dur = fly ? 1.1 : 2.8;
    const v = voice(4, dur + 0.3, 0.45 + 0.55 * g, p * 0.7, 0.55);
    if (!v) return;
    const t = v.t, out = gain(0, v.g);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(1, t + dur * 0.22);
    out.gain.setValueAtTime(1, t + dur * 0.55);
    out.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const throat = gain(1);
    for (const [a, b, q, lvl] of fly ? [[900, 1500, 6, 0.3], [2100, 2600, 8, 0.16], [3300, 2900, 8, 0.06]] : [[190, 420, 5, 0.9], [520, 880, 7, 0.45], [1900, 1300, 9, 0.12]]) {
      const f = filt('bandpass', a, q, gain(lvl, out)); throat.connect(f);
      f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + dur * 0.4); f.frequency.linearRampToValueAtTime(a, t + dur);
    }
    const f0 = fly ? 420 : 58 + rr(-4, 4);
    const o = osc(v, 'sawtooth', f0, f0 * (fly ? 0.7 : 0.82), t, dur, throat);
    const o2 = osc(v, 'sawtooth', f0 * 1.013, f0 * (fly ? 0.72 : 0.8), t, dur, throat);
    const vib = gain(f0 * 0.05); vib.connect(o.frequency); vib.connect(o2.frequency);
    osc(v, 'sine', fly ? 24 : 9, fly ? 18 : 6, t, dur, vib);
    hiss(v, t, dur, gain(fly ? 0.15 : 0.35, throat), pink);
    if (!fly) tone(v, 'sine', f0, f0 * 0.8, t, dur * 0.25, 0.22, dur * 0.7);
  }
  // soft detuned stack used by the music pad, the beacon swell and the ride choir
  function pad(v, notes, at0, a, hold, rel, level, type, cut) {
    const g = gain(0, v.g);
    g.gain.setValueAtTime(0, at0);
    g.gain.linearRampToValueAtTime(level, at0 + a);
    g.gain.setValueAtTime(level, at0 + a + hold);
    g.gain.linearRampToValueAtTime(0, at0 + a + hold + rel);
    let into = g;
    if (cut) into = filt('lowpass', cut, 0.3, g);
    else { // choir: two vowel resonances
      into = gain(1);
      into.connect(filt('bandpass', 650, 3, g)); into.connect(filt('bandpass', 1150, 5, gain(0.6, g))); into.connect(filt('lowpass', 500, 0.3, gain(0.35, g)));
    }
    const dur = a + hold + rel;
    for (const m of notes) { const f = hz(m); osc(v, type, f * 0.9965, f * 0.9965, at0, dur, into); osc(v, type, f * 1.0035, f * 1.0035, at0, dur, into); }
  }
  function beacon() {
    const v = voice(4, 3.8, 1, 0, 0.6);
    if (!v) return;
    const t = v.t;
    pad(v, [50, 57, 62, 66], t, 2.0, 0.2, 1.4, 0.06, 'sawtooth', 1800);
    puff(v, t, 'bandpass', 300, 3200, 1.8, 2.0, 0.22, 0.8);
    [74, 81, 86, 90].forEach((m, i) => bell(v, m, t + 0.3 + i * 0.32, 0.09, 1.8));
  }
  function rideStart() {
    rideStop();
    const sec = clamp(num(ctx.tw?.('rideSec'), 6), 1, 12);
    const v = voice(4, sec + 2, 0.9, 0, 0.6);
    if (!v) return;
    pad(v, [57, 62, 66, 69], v.t, 1.2, Math.max(0, sec - 1.8), 2, 0.16, 'sawtooth', 0);
    ride = v;
  }
  function rideStop() {
    if (ride && ac && ride.end > ac.currentTime) { kill(ride, ac.currentTime, 0.4); ride.end = ac.currentTime + 2; }
    ride = null;
  }

  // ---------------------------------------------------------------- music + beds
  function musicStep(at0, night) {
    const dens = DENSITY[state] ?? 0.3;
    const step8 = beat % 8;
    if (step8 === 0 && beat % 16 === 0) {
      const ch = (night > 0.5 ? NIGHT_CHORDS : DAY_CHORDS)[bar++ % 4];
      const v = voice(0, 11.3, 0.5, 0, 0.5, music);
      if (v) pad(v, ch, at0, 3, 5, 3, night > 0.5 ? 0.04 : 0.033, night > 0.5 ? 'triangle' : 'sawtooth', night > 0.5 ? 700 : 1100);
    }
    beat++;
    const r = mrnd(), walk = mrnd(), pp = mrnd();
    if (r > dens * (step8 % 2 ? 0.6 : 1.25) * (1 - 0.35 * night)) return;
    degree = clamp(degree + (((walk * 5) | 0) - 2), 0, PENTA.length - 2);
    const v = voice(0, 2, 0.3, (pp - 0.5) * 0.9, 0.55, music);
    if (v) pluck(v, PENTA[degree] - (night > 0.5 ? 12 : 0), at0, step8 === 0 ? 0.55 : 0.4);
  }

  function setParam(p, v, t, tc) { p.setTargetAtTime(num(v), t, tc); }

  function updateBeds(t) {
    const U = ctx.U || {}, w = U.uWind?.value;
    const speed = w ? num(Math.hypot(w.x, w.z)) : 2, gust = clamp(num(U.uGust?.value), 0, 1);
    const night = clamp(num(U.uNight?.value), 0, 1), dusk = clamp(num(U.uDusk?.value), 0, 1);
    const k = clamp(speed / 10, 0, 1), riding = state === 'ride' ? 1 : 0;
    setParam(beds.wind.g.gain, 0.05 + 0.13 * k + 0.1 * gust + 0.14 * riding, t, 0.25);
    setParam(beds.wind.f.frequency, 260 + 420 * k + 380 * gust + 500 * riding, t, 0.3);
    const g = at(fallsPos, 22);
    setParam(beds.falls.g.gain, 0.012 + 0.3 * g * g + 0.05 * g, t, 0.2);
    setParam(beds.falls.f.frequency, 500 + 4200 * g, t, 0.2);
    setParam(beds.falls.p.pan, pan * 0.7, t, 0.1);
    setParam(beds.bug.g.gain, 0.016 * smooth(0.2, 0.85, Math.max(night, dusk * 0.6)), t, 0.8);
    setParam(music.frequency, lerp(4600, 1700, night), t, 1);
    if (moveT < t - 0.12) for (const g of [beds.whoosh.g, beds.fly.air, beds.fly.whis, beds.fly.hum]) setParam(g.gain, 0, t, 0.06);
    if (opts.quiet) for (const g of [beds.wind.g, beds.falls.g, beds.bug.g]) { g.gain.cancelScheduledValues(t); g.gain.value = 0; }
  }
  const fallsPos = { x: FALLS.x, y: FALLS.topY - 8, z: rimZ() };
  const herdPos = { x: HERD_HOME.x, y: ISLANDS[0].c[1] + 1.5, z: HERD_HOME.z };

  function update() {
    if (!live() || !beds) return;
    const t = ac.currentTime, night = clamp(num(ctx.U?.uNight?.value), 0, 1);
    if (ctx.state) state = ctx.state;
    if (t >= bedT) { bedT = t + 0.1; updateBeds(t); prune(t); }
    if (opts.quiet) return;
    if (nextBeat < t - 0.5) nextBeat = t + 0.05; // after a stall: no burst of old notes
    while (nextBeat < t + 0.2) { musicStep(Math.max(t, nextBeat), night); nextBeat += 0.52 + 0.18 * night; }
    if (t >= chirpAt) { chirpAt = t + rr(4, 11); if (night < 0.6) chirp(herdPos, 1, 0.55); }
  }

  function arrowMove(d) {
    if (!beds || !live()) return;
    const t = ac.currentTime;
    if (t - moveT < 0.03) return;
    const v = d?.vel, p = d?.pos;
    const slow = clamp(num(ctx.timeScale, 1), 0.1, 1);
    const speed = v ? num(Math.hypot(v.x, v.y, v.z)) * slow : 30 * slow;
    at(p);
    const e = ctx.camera?.matrixWorld?.elements;
    let radial = 0;
    if (e && p) {
      const dist = num(Math.hypot(p.x - e[12], p.y - e[13], p.z - e[14]));
      if (prevDist >= 0 && t - prevMoveT < 0.2 && t > prevMoveT) radial = clamp((dist - prevDist) / (t - prevMoveT), -60, 60);
      prevDist = dist; prevMoveT = t;
    }
    const doppler = 120 / (120 + radial); // pitch up coming in, down going away
    const kind = choice('arrowSfx', ARROW_SFX), k = clamp(speed / 70, 0, 1), F = beds.fly;
    if (kind === 0) {
      setParam(beds.whoosh.f.frequency, clamp((350 + speed * 24) * doppler, 120, 5000), t, 0.04);
      setParam(beds.whoosh.g.gain, k * 0.34, t, 0.04);
    } else if (kind === 1) { // vanes flutter in the air
      setParam(F.airF.frequency, clamp((420 + k * 620) * doppler, 120, 3000), t, 0.05); setParam(F.airF.Q, 0.8, t, 0.05);
      setParam(F.lfo.frequency, (14 + 16 * k) * doppler, t, 0.08); setParam(F.depth.gain, 0.48, t, 0.05);
      setParam(F.air.gain, k * 0.55, t, 0.07);
    } else if (kind === 2) { // low, round, slow swell
      setParam(F.airF.frequency, clamp((300 + k * 380) * doppler, 120, 1500), t, 0.1); setParam(F.airF.Q, 0.45, t, 0.05);
      setParam(F.lfo.frequency, 2.6, t, 0.1); setParam(F.depth.gain, 0.22, t, 0.05);
      setParam(F.air.gain, k * 0.55, t, 0.18);
    } else if (kind === 3) { // thin whistle over a little air
      setParam(F.whisF.frequency, clamp((760 + k * 620) * doppler, 200, 4000), t, 0.05); setParam(F.whis.gain, k * 0.62, t, 0.09);
      setParam(F.airF.frequency, 700, t, 0.05); setParam(F.airF.Q, 0.6, t, 0.05); setParam(F.depth.gain, 0, t, 0.05); setParam(F.air.gain, k * 0.14, t, 0.09);
    } else { // two soft notes and falling sparks
      F.humO.forEach((o, i) => setParam(o.frequency, hz(i ? 76 : 69) * (i ? 1.002 : 1) * (1 + (doppler - 1) * 0.12), t, 0.06));
      setParam(F.hum.gain, k * 0.05, t, 0.12);
      setParam(F.airF.frequency, 900, t, 0.05); setParam(F.airF.Q, 0.6, t, 0.05); setParam(F.depth.gain, 0, t, 0.05); setParam(F.air.gain, k * 0.1, t, 0.1);
      if (t > sparkAt) { sparkAt = t + rr(0.1, 0.17); const v = voice(1, 0.9, 0.5, rr(-0.4, 0.4), 0.5); if (v) bell(v, PENTA[4 + ((rnd() * 7) | 0)] + 12, v.t, 0.075, 0.6); }
    }
    moveT = t;
  }

  // ---------------------------------------------------------------- bus
  function on(name, fn) {
    const h = (d) => { if (!live()) return; try { fn(d || {}); } catch (e) { console.error('[skyward] audio ' + name, e); } };
    ctx.bus?.on(name, h); offs.push([name, h]);
  }
  on('draw', (d) => {
    const p = clamp(num(d.power), 0, 1);
    if (p < drawPrev - 0.05) drawPrev = p;
    if (p - drawPrev > 0.07 && !tooSoon('creak', 0.075)) { drawPrev = p; creak(p); }
  });
  on('release', (d) => { drawPrev = 0; prevDist = -1; if (!tooSoon('release', 0.08)) twang(clamp(num(d.power, 0.7), 0, 1)); });
  on('cancel', () => { drawPrev = 0; const v = voice(2, 0.3, 0.4); if (v) tone(v, 'triangle', 220, 140, v.t, 0.02, 0.2, 0.2); });
  on('arrowmove', arrowMove);
  on('hit', (d) => { moveT = -1; if (!tooSoon('hit', 0.04)) hit(d); });
  on('miss', (d) => { moveT = -1; if (!tooSoon('miss', 0.1)) miss(d); });
  on('beacon', () => { moveT = -1; if (!tooSoon('beacon', 1)) beacon(); });
  on('ridestart', () => rideStart());
  on('rideend', () => { rideStop(); const v = voice(3, 2, 0.7, 0, 0.5); if (v) { bell(v, 74, v.t, 0.14, 1.6); bell(v, 81, v.t + 0.14, 0.1, 1.5); } });
  on('dinotouch', (d) => {
    moveT = -1;
    if (tooSoon('touch', 0.25)) return;
    const g = 0.4 + 0.6 * at(d.pos, 40), v = voice(3, 2.2, g, pan, 0.6);
    if (v) [81, 86, 88, 93].forEach((m, i) => bell(v, m, v.t + i * 0.07, 0.07, 1.2));
    chirp(d.pos, 3, 1);
  });
  on('roar', roar);
  on('chirp', (d) => { if (!tooSoon('chirp', 0.12)) chirp(d.pos, 2, 1); });
  on('step', step);
  on('splash', (d) => splash(d.pos, !!d.big));
  on('flap', flap);
  on('state', (d) => { if (typeof d.s === 'string') state = d.s; if (d.s !== 'flight') moveT = -1; if (d.s === 'aim' || d.s === 'menu') rideStop(); });
  on('ui', () => { if (tooSoon('ui', 0.06)) return; const v = voice(2, 0.25, 0.5); if (v) tone(v, 'sine', hz(81), hz(86), v.t, 0.004, 0.16, 0.12); });

  // ---------------------------------------------------------------- life cycle
  // Creates the context on the first gesture; safe to call any time.
  function resume() {
    if (disposed) return;
    if (!ac) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC || muted) return;
      try { ac = new AC({ latencyHint: 'interactive' }); build(); } catch (e) { ac = null; console.warn('[skyward] no audio', e); return; }
    }
    if (!opts.context && !muted && !hidden() && ac.state !== 'running') ac.resume().catch(() => {});
  }
  function silence() {
    if (!ac) return;
    const t = ac.currentTime;
    for (const v of voices) kill(v, t);
    voices.length = 0; ride = null; stats.voices = BEDS; moveT = -1;
    if (beds) for (const g of [beds.whoosh.g, beds.fly.air, beds.fly.whis, beds.fly.hum]) g.gain.setValueAtTime(0, t);
  }
  function setMuted(m) {
    muted = !!m;
    if (!ac) { if (!muted && typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive) resume(); return; }
    if (muted) {
      silence(); master.gain.cancelScheduledValues(0); master.gain.value = 0;
      if (!opts.context) ac.suspend().catch(() => {});
    } else { master.gain.value = volume; resume(); }
  }
  function setVolume(v) {
    volume = clamp(num(v, volume), 0, 1);
    if (ac && !muted) master.gain.value = volume;
  }
  function onVisibility() {
    if (!ac || opts.context) return;
    if (hidden()) { silence(); ac.suspend().catch(() => {}); } else resume();
  }

  const UNLOCK = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
  if (opts.context) { ac = opts.context; build(); }
  else if (typeof window !== 'undefined') {
    for (const e of UNLOCK) window.addEventListener(e, resume, true);
    document.addEventListener('visibilitychange', onVisibility);
    // the tap that started the game may have happened while we were still loading
    if (navigator.userActivation?.hasBeenActive) resume();
  }

  return {
    update,
    setTier(t) { tier = num(t, 2); if (wet) wet.gain.value = tier > 0 ? 1 : 0; },
    setVolume, setMuted, resume,
    dispose() {
      silence(); disposed = true;
      for (const [n, h] of offs) ctx.bus?.off?.(n, h);
      if (typeof window !== 'undefined') { for (const e of UNLOCK) window.removeEventListener(e, resume, true); document.removeEventListener('visibilitychange', onVisibility); }
      if (ac && !opts.context) ac.close().catch(() => {});
    },
    // for tests and the report button
    info() { if (ac) prune(ac.currentTime); return { ...stats, state: ac ? ac.state : 'locked', muted, volume }; },
  };
}
