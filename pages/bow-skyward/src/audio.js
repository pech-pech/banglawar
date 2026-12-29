// Skyward audio: everything is synthesised here (WebAudio), driven by ctx + bus events. No THREE, no assets.
// Not heard by ear: levels and timbres are checked by numbers only, until M listens.
import { mulberry32, clamp, lerp, smooth, FALLS, rimZ, BIG, WORLD, POOLS } from './layout.js';
import { kindOf as baseName } from './kinds.js';

export const VOICE_CAP = 20;          // beds + one-shots
const BEDS = 4;                       // falls, insects, arrow whoosh (old), arrow flight
const SHOTS = VOICE_CAP - BEDS;
// How full the one-shot pool may be before a sound of this priority has to steal or drop.
// 0 music, 1 small world sounds + dinosaur calls, 2 player foley, 3 shot + hit, 4 ghost change / bullseye / beacon / roar / ride
const LIMIT = [7, 11, 13, 15, SHOTS];
const DINO_MAX = 4;                   // animals calling at the same time

const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
// D major pentatonic (day); the same notes rooted on B at night.
const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const DAY_CHORDS = [[50, 57, 64, 66], [47, 54, 62, 69], [43, 50, 59, 66], [45, 52, 59, 64]];
const NIGHT_CHORDS = [[47, 54, 57, 62], [43, 50, 54, 59], [40, 47, 54, 57], [42, 49, 52, 57]];
const DENSITY = { menu: 0.6, aim: 0.34, draw: 0.14, flight: 0.08, impact: 0.2, ride: 0.55, grab: 0.05 };

// Soft ceiling: linear to 0.6, never above 0.88 whatever comes in.
function ceilingCurve() {
  const n = 2049, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.6 ? a : 0.6 + 0.28 * Math.tanh((a - 0.6) / 0.28));
  }
  return c;
}

// Sound choices (Tweak menu: launchSfx, arrowSfx, hitSfx). 0 = the first version, kept to compare.
export const LAUNCH_SFX = ['Old twang', 'Bow snap', 'Power thump', 'Magic spark', 'Click and zip'];
export const ARROW_SFX = ['Old hiss', 'Feather', 'Soft air', 'Whistle', 'Star hum'];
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
  let beds = null, nextBeat = 0, beat = 0, bar = 0, degree = 4, bedT = -1, moveT = -1, drawPrev = 0;
  let prevDist = -1, prevMoveT = -1, ride = null, sparkAt = 0;
  let releaseT = -9, ghostT = -9, hurtT = -9, touch = null; // touch: a dinotouch waiting to see if a ghost event follows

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
    beds = { falls, bug, whoosh, fly }; sparkAt = 0;
    nextBeat = ac.currentTime + 0.1; bedT = -1;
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
    const g = ac.createGain(); g.gain.value = clamp(num(level), 0, 2);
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
  const choice = (key, list) => clamp(Math.round(num(ctx.tw?.(key), 1)), 0, list.length - 1);
  function twang(power) {
    const v = voice(3, 1.1, 0.8, 0.12, 0.12);
    if (!v) return;
    const t = v.t;
    pluck(v, 43 + Math.round(power * 5), t, 0.42);
    tone(v, 'triangle', 190 + power * 60, 92, t, 0.003, 0.3, 0.16);
    puff(v, t, 'bandpass', 2600, 700, 1.1, 0.008, 0.4 * (0.4 + power), 0.22);
  }
  // All launches are over in about a third of a second, so the flight sound can take over.
  // 1: string cracks against the limbs, a rush of air follows the arrow
  function snapLaunch(v, t, p) {
    puff(v, t, 'bandpass', 2700, 1400, 1.1, 0.001, 0.95, 0.035);
    tone(v, 'triangle', 760 + 160 * p, 300, t, 0.001, 0.5, 0.07);
    tone(v, 'sawtooth', 415, 392, t + 0.004, 0.002, 0.11, 0.13); // string still shaking
    tone(v, 'sine', 240, 110, t, 0.002, 0.3, 0.09);
    puff(v, t + 0.018, 'bandpass', 2300 + 500 * p, 750, 1.6, 0.03, 0.75, 0.2 + 0.1 * p);
  }
  // 2: deep knock you feel, then a wide whoosh
  function thumpLaunch(v, t, p) {
    tone(v, 'sine', 190 + 40 * p, 62, t, 0.002, 0.42, 0.2);
    tone(v, 'triangle', 640, 330, t, 0.001, 0.55, 0.1); tone(v, 'triangle', 1010, 620, t, 0.001, 0.26, 0.05); // the knock, heard on phone speakers
    puff(v, t, 'bandpass', 900, 500, 0.7, 0.001, 0.6, 0.06);
    puff(v, t + 0.02, 'bandpass', 520, 1500 + 500 * p, 0.9, 0.09, 0.8, 0.2 + 0.08 * p);
  }
  // 3: light jumps off the string: a quick rising zing and a spray of small notes
  function sparkLaunch(v, t, p) {
    tone(v, 'sine', 620, 2350 + 500 * p, t, 0.003, 0.4, 0.13);
    tone(v, 'triangle', 310, 1180, t, 0.003, 0.24, 0.11);
    puff(v, t, 'highpass', 2600, 5200, 0.7, 0.002, 0.2, 0.09);
    [81, 86, 90, 93, 98].forEach((m, i) => tone(v, 'sine', hz(m), hz(m), t + 0.035 + i * 0.032, 0.002, 0.24 - i * 0.025, 0.12 + 0.07 * p));
  }
  // 4: catch clicks open, wood claps, the bolt zips off
  function clickLaunch(v, t, p) {
    puff(v, t, 'bandpass', 3600, 3000, 3, 0.0005, 0.9, 0.012);
    tone(v, 'square', 1850, 1500, t, 0.0005, 0.16, 0.012);
    const t1 = t + 0.034;
    tone(v, 'triangle', 1180, 1000, t1, 0.0008, 0.6, 0.045); tone(v, 'triangle', 690, 560, t1, 0.0008, 0.5, 0.06);
    puff(v, t1, 'bandpass', 2100, 1500, 1.4, 0.0008, 0.8, 0.025);
    const f = filt('bandpass', 3400, 2.2, env(v.g, t1 + 0.012, 0.006, 0.55, 0.13 + 0.06 * p));
    f.frequency.setValueAtTime(3400, t1); f.frequency.exponentialRampToValueAtTime(700, t1 + 0.19);
    osc(v, 'sawtooth', 1500 + 500 * p, 260, t1 + 0.012, 0.2, f); hiss(v, t1 + 0.012, 0.2, f);
  }
  function launch(power) {
    releaseT = ac.currentTime;
    const kind = choice('launchSfx', LAUNCH_SFX);
    if (!kind) return twang(power);
    const v = voice(3, 0.75, (0.4 + 0.6 * power) * [0, 1.8, 1.45, 1.05, 1.75][kind], 0.08, [0, 0.1, 0.12, 0.32, 0.07][kind]);
    if (v) [null, snapLaunch, thumpLaunch, sparkLaunch, clickLaunch][kind](v, v.t, power);
  }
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
    const soft = ctx.mode === 'hatch' ? 0.35 : 1; // hatch: the birth must be heard over the landing
    if (s === 'water') return splash(d.pos, false, soft);
    const v = voice(2, 1, g * soft, p, 0.2);
    if (!v) return;
    const t = v.t;
    if (s === 'lava') { puff(v, t, 'highpass', 5200, 2400, 0.6, 0.02, 0.4, 0.7); puff(v, t, 'lowpass', 700, 180, 0.7, 0.004, 0.35, 0.25, pink); tone(v, 'sine', 120, 50, t, 0.004, 0.3, 0.2); } // flare and hiss
    else if (s === 'ice') { tone(v, 'triangle', 1500, 1100, t, 0.001, 0.25, 0.07); tone(v, 'sine', 320, 190, t, 0.002, 0.35, 0.12); puff(v, t + 0.01, 'bandpass', 4200, 3600, 3, 0.001, 0.4, 0.03); puff(v, t + 0.06, 'bandpass', 6000, 5200, 4, 0.001, 0.22, 0.02); } // knock and chip
    else if (s === 'cloud') puff(v, t, 'lowpass', 900, 200, 0.5, 0.12, 0.35, 0.6, pink);
    else if (s === 'rock') { tone(v, 'triangle', 900, 520, t, 0.002, 0.22, 0.09); puff(v, t, 'highpass', 2200, 3000, 0.8, 0.002, 0.3, 0.1); }
    else { tone(v, 'sine', 130, 55, t, 0.004, 0.45, 0.18); puff(v, t, 'lowpass', 1400, 300, 0.7, 0.004, 0.3, 0.2); }
  }
  function splash(pos, big, soft = 1) {
    const g = at(pos, big ? 55 : 30), p = pan;
    if (tooSoon('splash', 0.12)) return;
    const v = voice(big ? 2 : 1, 1.2, (big ? 0.9 : 0.55) * (0.25 + g) * soft, p, 0.25);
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
    if (big) { tone(v, 'sine', 72, 34, t, 0.012, 0.75, 0.42); puff(v, t, 'lowpass', 380, 90, 0.6, 0.015, 0.4, 0.3, pink); puff(v, t, 'bandpass', 900, 480, 0.9, 0.006, 0.45, 0.13); }
    else puff(v, t, 'lowpass', 900 + rr(-200, 300), 300, 0.8, 0.004, 1, 0.07);
  }
  function flap(d) {
    const g = at(d.pos, 20), p = pan;
    if (g < 0.1 || tooSoon('flap', 0.2)) return;
    const v = voice(1, 0.6, g * 1.2, p, 0.1);
    if (!v) return;
    puff(v, v.t, 'lowpass', 220, 800, 0.9, 0.14, 0.5, 0.26, pink);
  }
  function chirp(pos, pri, level, k = 1) {
    if (level <= 0) return;
    const g = at(pos, 18), p = pan, v = voice(pri, 0.8, level * (0.2 + g), p, 0.3);
    if (!v) return;
    const base = rr(1050, 1250) * k;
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
    const own = kindOf(d);
    if (MAIN[own]) return dinoCall({ who: d.who, kind: own, pos: d.pos, big: d.big, call: MAIN[own] });
    const who = String(d.who || '').toLowerCase();
    if (who.includes('run') || who.includes('herd')) return chirp(d.pos, 2, dinoVol(), voiceOf(d.who));
    const fly = who.includes('fly') || who.includes('ptero');
    const g = at(d.pos, fly ? 60 : 110), p = pan;
    if (dinoVol() <= 0 || tooSoon(fly ? 'screech' : 'roar', 0.9)) return;
    const dur = fly ? 1.1 : 2.8;
    const v = voice(4, dur + 0.3, (0.45 + 0.55 * g) * dinoVol(), p * 0.7, 0.55);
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
  // ---------------------------------------------------------------- dinosaur calls
  const dinoVol = () => clamp(num(ctx.tw?.('dinoVol'), 1), 0, 2);
  const SEMI = [0, 4, -3, 6, -5, 2, -1.5, 5]; // eight clearly different sizes of animal
  function voiceOf(who) { // steady pitch factor per animal
    const w = String(who || ''), n = /\d+$/.exec(w);
    let h = n ? +n[0] : 0;
    if (!n) for (let i = 0; i < w.length; i++) h = (h * 31 + w.charCodeAt(i)) & 1023;
    return n ? 2 ** (SEMI[h % 8] / 12) : 1 + ((h % 7) - 3) * 0.01;
  }
  const kindOf = (d) => { const w = String(d.kind || d.who || '').toLowerCase(), b = baseName(w); if (b === 'ptero') return b; /* the grabber has its own two cries */ return Object.hasOwn(MAIN, b) ? b : w.includes('long') ? 'longneck' : w.includes('fly') || w.includes('ptero') ? 'flyer' : 'runner'; };
  const PENT = [62, 64, 66, 69, 71];
  const pent = (deg) => PENT[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5); // D major pentatonic without end
  // One breath of an animal: pitch line `pts` [[0..1, Hz], ...] through resonances `forms` [[from, to, q, level], ...].
  function cry(v, t, dur, pts, forms, level, o = {}) {
    const out = gain(0, v.g), a = o.a || 0.02, throat = forms ? gain(1) : out;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(level, t + a);
    out.gain.setValueAtTime(level, t + Math.max(a, dur * (o.hold ?? 0.5))); out.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    let mouth = out;
    if (o.trem) { mouth = gain(0.55, out); osc(v, 'sine', o.trem, o.trem * (o.tremEnd || 1), t, dur, gain(0.45, mouth.gain)); }
    if (forms) for (const [f0, f1, q, l] of forms) {
      const f = filt('bandpass', f0, q, gain(l, mouth)); throat.connect(f);
      f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur * 0.45); f.frequency.linearRampToValueAtTime(f0, t + dur);
    }
    const s = osc(v, o.type || 'sawtooth', pts[0][1], pts[0][1], t, dur, forms ? throat : mouth);
    for (const [x, f] of pts) if (x > 0) s.frequency.linearRampToValueAtTime(f, t + x * dur);
    if (o.vib) osc(v, 'sine', o.vib[0], o.vib[0], t, dur, gain(pts[0][1] * o.vib[1], s.frequency));
    if (o.breath) hiss(v, t, dur, gain(o.breath, forms ? throat : mouth), pink);
  }
  const line = (k, ...p) => p.map(([x, f]) => [x, f * k]);
  // airy ghost voice: pure tone, soft octave, breath that follows the pitch
  function spook(v, t, dur, k, pts, level) {
    cry(v, t, dur, line(k, ...pts), null, level, { type: 'sine', a: dur * 0.2, hold: 0.45, vib: [5.2, 0.022] });
    cry(v, t, dur, line(k * 2.003, ...pts), null, level * 0.3, { type: 'sine', a: dur * 0.28, hold: 0.4, vib: [4.6, 0.02] });
    const f = pts.map(([, h]) => h * k), m = f[1] ?? f[0];
    puff(v, t, 'bandpass', m * 1.5, f[f.length - 1] * 1.5, 5, dur * 0.3, level * 1.1, dur * 0.7);
  }
  // ---- slice 4 kinds. `len` lets a hurt cry be a shorter cut of the same voice.
  const MAIN = { horn: 'bellow', plate: 'rumble', rex: 'roar', raptor: 'screech', spino: 'bellow' }; // what a 'roar' event or a hurt sounds like
  const hornBellow = (v, t, k, len = 1.5) => {
    const F = [[330, 520, 4, 1], [800, 1050, 5, 0.6], [2200, 1900, 7, 0.15]];
    cry(v, t, len, line(k, [0, 132], [0.3, 208], [0.7, 190], [1, 118]), F, 1.1, { a: len * 0.12, vib: [6, 0.018], breath: 0.3, hold: 0.65 });
    cry(v, t, len, line(k * 1.5, [0, 133], [0.3, 209], [0.7, 191], [1, 119]), F, 0.3, { type: 'triangle', a: len * 0.2, hold: 0.55 });
  };
  // the showpiece: a deep throat that rolls (slowing flutter), a breathy open mouth and a chest note under it
  const rexRoar = (v, t, k, len = 3.4) => {
    const F = [[170, 470, 4, 1], [430, 820, 6, 0.8], [1350, 1000, 7, 0.22]], p = [[0, 50], [0.18, 82], [0.45, 72], [0.7, 66], [1, 40]];
    cry(v, t, len, line(k, ...p), F, 1.25, { a: len * 0.16, trem: 13, tremEnd: 0.55, breath: 0.55, vib: [7, 0.045], hold: 0.62 });
    cry(v, t + len * 0.03, len * 0.97, line(k * 1.018, ...p), F, 0.75, { a: len * 0.2, hold: 0.6 });
    cry(v, t, len * 0.9, line(k, [0, 48], [0.25, 62], [1, 36]), null, 0.3, { type: 'sine', a: len * 0.12, hold: 0.55 });
    puff(v, t + len * 0.05, 'bandpass', 700, 320, 0.8, len * 0.2, 0.3, len * 0.7, pink);
  };
  const spinoBellow = (v, t, k, len = 2.3) => { // crocodile: a pulsing hollow boom, mouth opening late
    const F = [[240, 390, 5, 1], [620, 950, 6, 0.55], [1700, 1500, 8, 0.14]];
    cry(v, t, len, line(k, [0, 88], [0.35, 112], [0.75, 98], [1, 66]), F, 1.3, { a: len * 0.15, trem: 27, tremEnd: 0.45, breath: 0.6, hold: 0.6 });
    cry(v, t, len * 0.85, line(k * 2.01, [0, 90], [0.5, 118], [1, 74]), F, 0.35, { type: 'square', a: len * 0.3, hold: 0.55 });
  };
  const thud = (v, t, f, l) => { tone(v, 'sine', f, f * 0.45, t, 0.004, 0.3 * l, 0.28); tone(v, 'triangle', f * 6, f * 3.6, t, 0.002, 0.42 * l, 0.12); puff(v, t, 'bandpass', f * 11, f * 5, 0.9, 0.003, 0.75 * l, 0.16); };
  const hissing = (v, t, len, f0, f1, level) => { // breath through teeth, with a rattle so it is not just wind
    const out = gain(0.7, v.g); osc(v, 'sine', 34, 22, t, len, gain(0.3, out.gain));
    for (const [m, q, l] of [[1, 2.2, 1], [1.9, 4, 0.5]]) { const f = filt('bandpass', f0 * m, q, env(out, t, len * 0.18, level * l, len * 0.8)); f.frequency.setValueAtTime(f0 * m, t); f.frequency.exponentialRampToValueAtTime(f1 * m, t + len); hiss(v, t, len, f); }
  };
  const NEW_CALLS = {
    horn: {
      snort: [0.6, 0.65, 0.6, 35, 0.15, (v, t, k) => { for (const [d, l] of [[0, 1], [0.2, 0.7]]) { cry(v, t + d, 0.16, line(k, [0, 190], [0.4, 230], [1, 130]), [[480, 700, 2, 1], [1300, 950, 3, 0.6]], 0.8 * l, { a: 0.015, breath: 2.4, hold: 0.4 }); puff(v, t + d, 'bandpass', 1400 * k, 600, 1, 0.012, 0.45 * l, 0.14); } }],
      bellow: [1.7, 0.75, 1.2, 80, 0.4, hornBellow, 2],
      stamp: [0.75, 0.9, 0.3, 45, 0.2, (v, t) => { thud(v, t, 105, 1); thud(v, t + 0.24, 92, 0.75); }],
    },
    plate: {
      rumble: [2.5, 0.8, 1.5, 70, 0.35, (v, t, k) => {
        const F = [[210, 320, 4, 1], [520, 640, 6, 0.6]];
        cry(v, t, 2.3, line(k, [0, 62], [0.4, 78], [1, 55]), F, 1.3, { a: 0.5, trem: 9, tremEnd: 0.8, breath: 0.35, hold: 0.65 });
        cry(v, t, 2.3, line(k * 2.02, [0, 62], [0.4, 78], [1, 55]), F, 0.4, { type: 'triangle', a: 0.7, trem: 9, hold: 0.6 });
      }],
      swish: [0.95, 1.25, 0.5, 40, 0.1, (v, t) => { puff(v, t, 'bandpass', 300, 1250, 1.6, 0.3, 0.85, 0.12); puff(v, t + 0.34, 'bandpass', 1250, 340, 1.6, 0.05, 0.65, 0.36); for (let i = 0; i < 3; i++) tone(v, 'triangle', 1250 - i * 140, 900 - i * 100, t + 0.3 + i * 0.07, 0.001, 0.12, 0.04); }], // spikes click together
      thump: [1.1, 0.95, 0.4, 55, 0.25, (v, t) => { thud(v, t, 78, 1.1); puff(v, t + 0.04, 'lowpass', 700, 120, 0.7, 0.03, 0.4, 0.6, pink); }],
    },
    rex: {
      roar: [3.6, 0.95, 1.5, 130, 0.6, rexRoar, 3],
      growl: [1.6, 0.85, 1, 40, 0.15, (v, t, k) => cry(v, t, 1.45, line(k, [0, 58], [0.5, 70], [1, 50]), [[280, 390, 4, 1], [720, 880, 6, 0.7], [1500, 1300, 7, 0.2]], 1.4, { a: 0.2, trem: 21, tremEnd: 0.7, breath: 0.6, hold: 0.65 })],
      stomp: [1.2, 1, 0.3, 80, 0.3, (v, t) => { thud(v, t, 70, 1.15); for (let i = 0; i < 5; i++) puff(v, t + 0.14 + i * 0.09 + rr(0, 0.04), 'bandpass', rr(800, 1700), 700, 3, 0.002, 0.24 - i * 0.035, 0.04); }],
      sniff: [0.85, 1.3, 0.3, 22, 0, (v, t, k) => { for (const [d, l] of [[0, 0.8], [0.26, 1]]) { puff(v, t + d, 'bandpass', 520 * k, 1250 * k, 1.6, 0.13, 0.9 * l, 0.06); puff(v, t + d, 'bandpass', 210 * k, 320 * k, 3, 0.1, 0.5 * l, 0.08, pink); } }],
      yawn: [2.2, 0.55, 2, 40, 0.3, (v, t, k) => { cry(v, t, 1.75, line(k, [0, 85], [0.35, 190], [0.6, 165], [1, 62]), [[300, 760, 3, 1], [900, 1150, 5, 0.55]], 0.9, { a: 0.45, breath: 0.9, hold: 0.55 }); puff(v, t + 1.75, 'bandpass', 900, 500, 1.5, 0.02, 0.4, 0.1); tone(v, 'triangle', 420 * k, 260 * k, t + 1.76, 0.002, 0.25, 0.06); }],
    },
    raptor: {
      screech: [0.65, 0.85, 0.45, 40, 0.3, (v, t, k) => cry(v, t, 0.5, line(k, [0, 1250], [0.2, 2150], [0.6, 1850], [1, 1050]), [[1900, 2600, 4, 1], [3600, 3100, 6, 0.5]], 0.85, { a: 0.012, trem: 55, tremEnd: 0.7, breath: 0.6, vib: [38, 0.06], hold: 0.55 })],
      click: [0.4, 1, 0.3, 28, 0.15, (v, t, k) => { for (let i = 0, x = t; i < 5; i++) { tone(v, 'triangle', (2300 + (i % 2) * 300) * k, 1700 * k, x, 0.001, 0.38, 0.014); puff(v, x, 'bandpass', 3900, 3200, 3, 0.0008, 0.5, 0.01); x += 0.062 - i * 0.006; } }],
      chatter: [0.75, 1.05, 0.5, 30, 0.18, (v, t, k) => { for (let i = 0; i < 5; i++) cry(v, t + i * 0.115 + rr(0, 0.015), 0.075, line(k * (i % 2 ? 1.18 : 1) * rr(0.96, 1.04), [0, 900], [0.4, 1420], [1, 980]), null, 0.45 - i * 0.04, { type: 'triangle', a: 0.008, hold: 0.45 }); }],
      hiss: [0.9, 1, 0.7, 24, 0.1, (v, t, k) => hissing(v, t, 0.75, 3400 * k, 2300 * k, 0.8)],
    },
    spino: {
      hiss: [1.5, 1, 0.9, 40, 0.2, (v, t, k) => hissing(v, t, 1.35, 1700 * k, 900 * k, 0.85)],
      bellow: [2.5, 0.9, 1.4, 110, 0.55, spinoBellow, 3],
      snap: [0.3, 1, 0.3, 35, 0.15, (v, t, k) => { puff(v, t, 'bandpass', 2400, 1200, 1.2, 0.001, 0.9, 0.03); tone(v, 'triangle', 620 * k, 210 * k, t, 0.001, 0.65, 0.07); tone(v, 'square', 1300 * k, 900 * k, t, 0.001, 0.18, 0.02); tone(v, 'triangle', 430 * k, 250 * k, t + 0.07, 0.001, 0.25, 0.05); }],
      splash: [1.05, 0.8, 0.4, 45, 0.25, (v, t) => { puff(v, t, 'bandpass', 800, 2900, 0.7, 0.04, 0.65, 0.6); puff(v, t, 'lowpass', 600, 200, 0.6, 0.01, 0.4, 0.3, pink); for (let i = 0; i < 4; i++) tone(v, 'sine', rr(600, 1100), rr(1400, 2200), t + 0.25 + i * 0.14 + rr(0, 0.05), 0.004, 0.11, 0.06); }],
    },
  };
  const SONGS = [[0, 4, 3, 6, 5], [2, 5, 3, 4, 0], [3, 2, 5, 7, 5]];
  // call: [seconds, level, gap per animal, distance at half level, echo, fn(v, t, k, big)]
  const CALLS = {
    runner: {
      trill: [0.7, 0.5, 0.5, 30, 0.22, (v, t, k) => cry(v, t, 0.55, line(k, [0, 820], [0.35, 1240], [1, 900]), null, 0.42, { type: 'triangle', trem: 27, tremEnd: 0.8, vib: [27, 0.09], hold: 0.6 })],
      bark: [0.6, 0.75, 0.35, 32, 0.18, (v, t, k) => { for (const [d, l] of [[0, 1], [0.17, 0.7]]) cry(v, t + d, 0.13, line(k, [0, 430], [0.3, 760], [1, 390]), [[900, 1350, 3, 0.9], [2300, 2700, 5, 0.5]], 0.9 * l, { a: 0.006, breath: 0.6, hold: 0.35 }); }],
      growl: [1, 0.8, 0.9, 26, 0.1, (v, t, k) => cry(v, t, 0.85, line(k, [0, 105], [0.4, 128], [1, 88]), [[560, 720, 4, 1], [1250, 1500, 5, 0.7], [2400, 2200, 6, 0.3]], 1.3, { a: 0.09, trem: 24, tremEnd: 0.75, breath: 0.5, hold: 0.6 })],
      chatter: [0.8, 1.2, 0.5, 26, 0.12, (v, t, k) => { for (let i = 0, x = t; i < 7; i++) { tone(v, 'triangle', (880 + (i % 2) * 170) * k, 620 * k, x, 0.002, 0.42 * (1 - i * 0.07), 0.035); puff(v, x, 'bandpass', 2400 * k, 1700 * k, 2, 0.001, 0.4, 0.018); x += rr(0.052, 0.082); } }],
      sniff: [0.6, 1.3, 0.3, 18, 0, (v, t, k) => { for (const [d, l] of [[0, 0.8], [0.15, 1], [0.29, 0.7]]) puff(v, t + d, 'bandpass', 1150 * k, 2300 * k, 1.8, 0.055, 0.8 * l, 0.035); }],
    },
    longneck: {
      song: [3.9, 0.5, 3, 110, 0.7, (v, t) => {
        const n = SONGS[(rnd() * SONGS.length) | 0].map((d) => hz(pent(d) - 12)), xs = [0, 0.22, 0.45, 0.7, 1], q = [];
        n.forEach((f, i) => { if (i) q.push([xs[i] - 0.1, n[i - 1]]); q.push([xs[i], f]); }); // hold, then glide to the next note
        const F = [[430, 640, 3, 1], [900, 1250, 5, 0.55], [2000, 1700, 6, 0.2]];
        cry(v, t, 3.3, q, F, 0.7, { a: 0.4, vib: [4.4, 0.012], breath: 0.12, hold: 0.7 });
        cry(v, t + 0.45, 3.1, q.map(([x, f]) => [x, f * 1.5]), F, 0.24, { a: 0.7, type: 'triangle', vib: [3.7, 0.012], hold: 0.6 });
      }],
      snort: [0.7, 0.6, 0.6, 50, 0.2, (v, t) => { cry(v, t, 0.42, [[0, 120], [0.3, 150], [1, 80]], [[620, 820, 2, 1], [1500, 1100, 3, 0.7]], 0.7, { a: 0.03, trem: 31, tremEnd: 0.6, breath: 2.2, hold: 0.4 }); puff(v, t, 'bandpass', 1700, 700, 0.9, 0.02, 0.35, 0.28); }],
      stomp: [0.9, 1, 0.3, 60, 0.25, (v, t) => { tone(v, 'sine', 95, 40, t, 0.004, 0.24, 0.3); tone(v, 'triangle', 640, 410, t, 0.002, 0.6, 0.17); tone(v, 'triangle', 930, 640, t, 0.002, 0.3, 0.08); puff(v, t, 'bandpass', 1100, 520, 0.9, 0.003, 1, 0.18); for (let i = 0; i < 4; i++) puff(v, t + 0.12 + i * 0.07 + rr(0, 0.03), 'bandpass', rr(1100, 2100), 900, 3, 0.002, 0.2 - i * 0.035, 0.03); }],
      swish: [0.8, 0.75, 0.5, 45, 0.1, (v, t) => { puff(v, t, 'bandpass', 480, 1900, 1.3, 0.24, 0.75, 0.1); puff(v, t + 0.26, 'bandpass', 1900, 600, 1.3, 0.05, 0.6, 0.26); }],
    },
    flyer: {
      caw: [1, 0.9, 0.7, 60, 0.4, (v, t, k) => { for (const [d, l, p] of [[0, 1, 1], [0.36, 0.75, 0.94]]) cry(v, t + d, 0.32, line(k * p, [0, 560], [0.25, 830], [1, 470]), [[1250, 1700, 3, 0.9], [2700, 3000, 5, 0.5]], 0.75 * l, { a: 0.02, trem: 42, breath: 0.7, hold: 0.45 }); }],
      click: [0.5, 1, 0.4, 40, 0.2, (v, t, k) => { for (let i = 0; i < 4; i++) { const x = t + i * 0.075; tone(v, 'triangle', 1650 * k, 1250 * k, x, 0.001, 0.4, 0.022); puff(v, x, 'bandpass', 2900, 2300, 2.5, 0.0008, 0.6, 0.014); } }],
      whoosh: [1, 0.75, 0.8, 45, 0.15, (v, t) => { puff(v, t, 'bandpass', 420, 1700, 1.1, 0.35, 0.8, 0.12); puff(v, t + 0.38, 'bandpass', 1700, 480, 1.1, 0.07, 0.65, 0.35); }],
    },
    ghost: {
      wail: [2.8, 0.27, 1.6, 45, 0.9, (v, t, k) => { const p = [[0, 440], [0.35, 740], [0.6, 660], [1, 494]]; spook(v, t, 1.5, k, p, 0.42); spook(v, t + 0.42, 1.4, k, p, 0.15); spook(v, t + 0.84, 1.3, k, p, 0.06); }],
      giggle: [1.8, 0.45, 1.2, 45, 0.8, (v, t, k) => { [5, 7, 6, 8, 6, 9].forEach((d, i) => { const f = hz(pent(d)) * k; for (const [e, l] of [[0, 1], [0.31, 0.32], [0.62, 0.12]]) cry(v, t + i * 0.105 + e, 0.1, [[0, f * 0.86], [0.35, f * 1.05], [1, f * 0.9]], null, 0.4 * l, { type: 'triangle', a: 0.018, hold: 0.4 }); }); }],
    },
  };
  Object.assign(CALLS, NEW_CALLS);
  // the sky grabber: a torn, two-note shriek that echoes, and a long high cry when it leaves. Distance makes it far or near.
  const shriek = (v, t, k, len, pts, level) => {
    const F = [[1500, 2300, 3, 1], [3100, 2700, 5, 0.55]];
    cry(v, t, len, line(k, ...pts), F, level, { a: 0.03, trem: 47, tremEnd: 0.6, breath: 0.8, vib: [31, 0.05], hold: 0.6 });
    cry(v, t, len * 0.9, line(k * 0.502, ...pts), F, level * 0.45, { type: 'square', a: 0.06, hold: 0.5 });
  };
  CALLS.ptero = {
    screech: [1.7, 1, 0.9, 90, 0.75, (v, t, k) => { shriek(v, t, k, 0.45, [[0, 760], [0.35, 1500], [1, 1150]], 0.8); shriek(v, t + 0.5, k, 1.05, [[0, 1250], [0.18, 1720], [0.7, 1280], [1, 620]], 0.95); }, 4],
    proud: [2.6, 0.9, 1.5, 110, 0.85, (v, t, k) => { shriek(v, t, k, 0.3, [[0, 700], [0.5, 1000], [1, 920]], 0.6); shriek(v, t + 0.34, k, 0.3, [[0, 930], [0.5, 1320], [1, 1200]], 0.7); shriek(v, t + 0.7, k, 1.8, [[0, 1100], [0.2, 1680], [0.6, 1600], [1, 940]], 0.95); }, 4],
  };
  const GHOST_K = { runner: 1.3, longneck: 0.68, flyer: 1, horn: 0.8, plate: 0.72, rex: 0.55, raptor: 1.5, spino: 0.62 }; // small = high
  function dinoCall(d) {
    const kind = kindOf(d), spooky = d.call === 'wail' || d.call === 'giggle', set = CALLS[spooky ? 'ghost' : kind], c = Object.hasOwn(set, d.call) ? set[d.call] : null, vol = dinoVol();
    if (!c || vol <= 0) return;
    const [dur, level, gap, ref, echo, fn, pri = 1] = c, g = at(d.pos, ref), p = pan, t = ac.currentTime;
    if (g < 0.12 || t < (last['hush' + d.who] ?? -1)) return;
    let n = 0;
    for (const x of voices) if (x.dino && x.end > t) n++;
    // the big voices are never lost in the chatter of small ones
    if (tooSoon('dino' + d.who + d.call, gap) || (pri === 1 && (n >= DINO_MAX || tooSoon('dino', 0.06)))) return;
    const v = voice(pri, dur, level * vol * (0.2 + 0.8 * g) * (d.big ? 1.25 : 1), p, echo);
    if (!v) return;
    v.dino = String(d.who);
    last['call' + d.who] = t; drop((x) => x.cue === v.dino, 0.03); // the beast's own call replaces the one the fight scene had ready
    fn(v, v.t, voiceOf(d.who) * (spooky ? GHOST_K[kind] : 1) * (d.big ? 0.94 : 1));
  }
  // cry of a hurt animal: [seconds, level, fn]
  const HURT = {
    horn: [1.2, 0.7, (v, t, k) => hornBellow(v, t, k * 1.12, 0.9)],
    plate: [1.3, 0.8, (v, t, k) => hornBellow(v, t, k * 0.62, 1)],
    rex: [1.8, 0.68, (v, t, k) => rexRoar(v, t, k * 1.08, 1.5)],
    spino: [1.6, 0.9, (v, t, k) => spinoBellow(v, t, k * 1.12, 1.35)],
    raptor: [0.7, 0.55, CALLS.raptor.screech[5]],
  };
  // Hit but not beaten: the arrow's impact, a short dry two-note "up" that starts higher each time, then the animal cries.
  // No bells, run or sigh here: those mean a ghost.
  function hurtSound(d) {
    const who = String(d.who), t0 = ac.currentTime, left = Math.max(0, Math.round(num(d.left, 1)));
    const n = clamp(Math.round(num(d.max, num(ctx.tw?.('bigHits'), 3))) - left, 1, 5); // 1 = first hit
    touch = null; hurtT = t0;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].dino === who) { kill(voices[i], t0, 0.03); voices.splice(i, 1); }
    last['hush' + who] = t0 + 0.9; // its own 'roar' of the same moment would double the cry
    const g = at(d.pos, 60), p = pan, pick = choice('hitSfx', HIT_SFX);
    const v = voice(4, 0.9, 0.55 + 0.45 * g, p * 0.6, 0.15);
    if (v) {
      const t = v.t;
      if (pick) [null, woodHit, drumHit, crystalHit, marimbaHit][pick](v, t, 3, false);
      else puff(v, t, 'bandpass', 1500, 500, 1.5, 0.002, 0.34, 0.07);
      const m = 67 + (n - 1) * 5;
      for (const [dt, semi] of [[0.09, 0], [0.19, 7]]) { const f = hz(m + semi); tone(v, 'square', f, f, t + dt, 0.004, 0.09, 0.09); tone(v, 'triangle', f, f * 1.04, t + dt, 0.004, 0.42, 0.13); }
    }
    const c = HURT[kindOf(d)], vol = dinoVol();
    if (!c || vol <= 0) return;
    const [dur, level, fn] = c, w = voice(3, dur + 0.3, level * vol * (0.5 + 0.5 * g) * (0.85 + 0.12 * n), p, 0.35);
    if (!w) return;
    w.dino = who;
    fn(w, w.t + 0.16, voiceOf(who) * (1 + 0.09 * (n - 1)));
  }
  // dinosaur touched but not turned (no ghost event came with it)
  function touchSound(d) {
    const g = 0.4 + 0.6 * at(d.pos, 40), v = voice(3, 2.2, g, pan, 0.6);
    if (v) [81, 86, 88, 93].forEach((m, i) => bell(v, m, v.t + i * 0.07, 0.07, 1.2));
    chirp(d.pos, 1, dinoVol(), voiceOf(d.who));
  }
  // The reward: impact, notes run up, a friendly ghost sighs. Each of the last three hits starts higher.
  function ghostTurn(d) {
    const kind = kindOf(d), left = Math.round(num(d.left, 2)), pick = choice('hitSfx', HIT_SFX);
    const deg = { runner: 5, raptor: 5, flyer: 3, horn: 2, plate: 1, spino: 1, longneck: 0, rex: 0 }[kind] + (left <= 0 ? 3 : left === 1 ? 2 : left === 2 ? 0 : -1);
    const g = 0.8 + 0.65 * at(d.pos, 60), p = pan, v = voice(4, 2.7, g, p * 0.6, 0.5);
    if (!v) return;
    const t = v.t; ghostT = t; last['hush' + d.who] = t + 2;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].dino === String(d.who)) { kill(voices[i], t, 0.03); voices.splice(i, 1); } // its living voice stops here
    if (pick) [null, woodHit, drumHit, crystalHit, marimbaHit][pick](v, t, 7, false);
    else { puff(v, t, 'bandpass', 1500, 500, 1.5, 0.002, 0.34, 0.07); bell(v, 74, t + 0.02, 0.2, 0.9); }
    [0, 2, 3, 5, 7].forEach((s, i) => bell(v, pent(deg + s), t + 0.12 + i * 0.075, 0.11 - i * 0.008, 0.6));
    puff(v, t + 0.1, 'bandpass', 900, 4200, 2.2, 0.4, 0.16, 0.25);
    const f = hz(pent(deg + 5));
    spook(v, t + 0.5, 1.5, 1, [[0, f * 0.75], [0.22, f], [0.5, f * 0.89], [1, f * 0.56]], 0.1);
  }
  // third ghost: the way on opens. Waits for the ghost sound when both come together.
  function beaconOpen() {
    const late = ac.currentTime - ghostT < 0.6 ? 0.75 : 0, v = voice(4, 3 + late, 0.9, 0, 0.55);
    if (!v) return;
    const t = v.t + late;
    [[50, 57], [62, 66], [69, 74]].forEach((n, i) => pad(v, n, t + i * 0.2, 0.14, 1.05 - i * 0.2, 1, 0.05, 'sawtooth', 2600));
    puff(v, t, 'bandpass', 500, 4200, 1.4, 0.55, 0.2, 0.4);
    [74, 78, 81, 86, 90].forEach((m, i) => bell(v, m, t + 0.1 + i * 0.12, 0.12, 1.2));
    tone(v, 'sine', 147, 73, t + 0.6, 0.01, 0.3, 0.6);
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
    const U = ctx.U || {};
    const night = clamp(num(U.uNight?.value), 0, 1), dusk = clamp(num(U.uDusk?.value), 0, 1);
    const g = at(fallsPos, 22);
    const away = flying(); // the hunt islands are far behind: no falls, no insects
    if (BIG) landBed(t, away);
    else {
      setParam(beds.falls.g.gain, away ? 0 : 0.012 + 0.3 * g * g + 0.05 * g, t, 0.2);
      setParam(beds.falls.f.frequency, 500 + 4200 * g, t, 0.2);
      setParam(beds.falls.p.pan, pan * 0.7, t, 0.1);
    }
    setParam(beds.bug.g.gain, away || WORLD.id === 'frost' ? 0 : 0.016 * smooth(0.2, 0.85, Math.max(night, dusk * 0.6)), t, 0.8);
    const b = bulletK();
    setParam(music.frequency, lerp(lerp(4600, 1700, night), 600, b), t, b > 0 ? 0.15 : 1);
    if (moveT < t - 0.12) for (const g of [beds.whoosh.g, beds.fly.air, beds.fly.whis, beds.fly.hum]) setParam(g.gain, 0, t, 0.06);
    if (opts.quiet) for (const g of [beds.falls.g, beds.bug.g]) { g.gain.cancelScheduledValues(t); g.gain.value = 0; }
  }
  const fallsPos = { x: FALLS.x, y: FALLS.topY - 8, z: rimZ() };

  // The new lands have no falls: the same noise bed is a quiet wind, a river hush by the gorge and a low rumble by lava.
  const spot = { x: 0, y: 0, z: 0 }, best = { x: 0, y: 0, z: 0 };
  function nearPool(kind) { // metres from the lens to the nearest pool of this kind; `best` = that place
    const e = ctx.camera?.matrixWorld?.elements; let m = 1e9;
    if (!e) return m;
    const look = (x, z, y, r) => { const dx = e[12] - x, dz = e[14] - z, d = Math.hypot(Math.max(0, Math.hypot(dx, dz) - r), e[13] - y); if (d < m) { m = d; best.x = x; best.y = y; best.z = z; } };
    for (const p of POOLS) {
      if (p.kind !== kind) continue;
      if (!p.pts) { look(p.x, p.z, p.y, p.r); continue; }
      for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], ux = b[0] - a[0], uz = b[1] - a[1], k = clamp(((e[12] - a[0]) * ux + (e[14] - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); look(a[0] + ux * k, a[1] + uz * k, p.y, lerp(a[2], b[2], k)); }
    }
    return m;
  }
  function landBed(t, away) {
    const river = 1 - smooth(5, 55, nearPool('river')); spot.x = best.x; spot.y = best.y; spot.z = best.z;
    const lava = 1 - smooth(5, 60, nearPool('lava'));
    if (lava > river) { spot.x = best.x; spot.y = best.y; spot.z = best.z; }
    if (river > 0 || lava > 0) at(spot, 22); else pan = 0;
    setParam(beds.falls.g.gain, away ? 0 : 0.014 + 0.012 * clamp(num(ctx.U?.uGust?.value), 0, 1) + 0.06 * river + 0.4 * lava, t, 0.3);
    setParam(beds.falls.f.frequency, lerp(lerp(420, 2100, river), 130, lava), t, 0.3);
    setParam(beds.falls.p.pan, pan * 0.7, t, 0.1);
  }

  function update(dt) {
    if (!live() || !beds) return;
    if (cues.length && flying()) cues = [];
    if (cues.length) sceneStep(clamp(num(dt), 0, 0.1));
    const t = ac.currentTime, night = clamp(num(ctx.U?.uNight?.value), 0, 1);
    if (ctx.state) state = ctx.state;
    if (touch) { const d = touch; touch = null; touchSound(d); }
    if (t >= bedT) { bedT = t + 0.1; updateBeds(t); prune(t); }
    flyUpdate(t);
    if (opts.quiet) return;
    if (nextBeat < t - 0.5) nextBeat = t + 0.05; // after a stall: no burst of old notes
    while (nextBeat < t + 0.2) { musicStep(Math.max(t, nextBeat), night); nextBeat += 0.52 + 0.18 * night; }
  }

  function arrowMove(d) {
    if (!beds || !live()) return;
    const t = ac.currentTime;
    if (t - moveT < 0.03) return;
    const v = d?.vel, p = d?.pos;
    const slow = clamp(num(flying() ? ctx.tw?.('flyArrowSlow') : ctx.timeScale, 1), 0.1, 1);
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
    const kind = choice('arrowSfx', ARROW_SFX), F = beds.fly;
    const k = clamp(speed / 70, 0, 1) * smooth(0.04, 0.3, t - releaseT); // the launch sound speaks first, then the flight sound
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
  on('release', (d) => { drawPrev = 0; prevDist = -1; if (!tooSoon('release', 0.08)) launch(clamp(num(d.power, 0.7), 0, 1)); });
  on('cancel', () => { drawPrev = 0; const v = voice(2, 0.3, 0.4); if (v) tone(v, 'triangle', 220, 140, v.t, 0.02, 0.2, 0.2); });
  on('arrowmove', arrowMove);
  on('hit', (d) => { moveT = -1; if (!tooSoon('hit', 0.04)) hit(d); });
  on('miss', (d) => { moveT = -1; if (!tooSoon('miss', 0.1)) miss(d); });
  on('beacon', () => { moveT = -1; if (!tooSoon('beacon', 1)) beacon(); });
  on('ridestart', () => rideStart());
  on('rideend', () => { rideStop(); const v = voice(3, 2, 0.7, 0, 0.5); if (v) { bell(v, 74, v.t, 0.14, 1.6); bell(v, 81, v.t + 0.14, 0.1, 1.5); } });
  // `ghost` lands in the same frame as `dinotouch` and says more, so it replaces it.
  on('dinotouch', (d) => {
    moveT = -1;
    if (ac.currentTime - ghostT < 0.15 || ac.currentTime - hurtT < 0.15 || tooSoon('touch', 0.25)) return;
    touch = { who: d.who, pos: d.pos && { x: d.pos.x, y: d.pos.y, z: d.pos.z } };
  });
  on('ghost', (d) => { moveT = -1; touch = null; if (!tooSoon('ghost', 0.05)) ghostTurn(d); });
  on('dinohurt', (d) => { moveT = -1; if (!tooSoon('hurt', 0.05)) hurtSound(d); });
  on('beaconopen', () => { if (!tooSoon('beaconopen', 1)) beaconOpen(); });
  on('dinocall', dinoCall);
  on('roar', roar);
  on('chirp', (d) => { if (!tooSoon('chirp', 0.12)) chirp(d.pos, 1, dinoVol(), voiceOf(d.who)); });
  on('step', step);
  on('splash', (d) => splash(d.pos, !!d.big));
  on('flap', flap);
  on('state', (d) => { if (typeof d.s === 'string') state = d.s; if (d.s !== 'flight') moveT = -1; if (d.s === 'aim' || d.s === 'menu') rideStop(); });
  on('ui', () => { if (tooSoon('ui', 0.06)) return; const v = voice(2, 0.25, 0.5); if (v) tone(v, 'sine', hz(81), hz(86), v.t, 0.004, 0.16, 0.12); });

  // ---------------------------------------------------------------- fly mode
  // Built on the first flight only, so the hunt graph stays as it was. Not heard by ear yet.
  let flyBeds = null, ringWas = false;
  const flying = () => ctx.mode === 'fly';
  const bulletK = () => (flying() ? clamp(num(ctx.fly?.bullet), 0, 1) : 0);
  function buildFly() {
    const wind = { g: gain(0, dry) }; wind.p = ac.createStereoPanner(); wind.p.connect(wind.g);
    wind.f = filt('lowpass', 700, 0.5, wind.p); loopSrc(pink, wind.f);
    wind.air = gain(0, wind.p); wind.airF = filt('bandpass', 1800, 0.8, wind.air); loopSrc(noise, wind.airF);
    // the aim ring: its pitch IS the ring, so it can be played with eyes shut
    const ring = { g: gain(0, dry), top: gain(0, dry) };
    ring.o = ac.createOscillator(); ring.o.type = 'triangle'; ring.o.connect(ring.g); ring.o.start();
    ring.o2 = ac.createOscillator(); ring.o2.connect(ring.top); ring.o2.start();
    flyBeds = { wind, ring };
  }
  function flyUpdate(t) {
    const on = flying() && ctx.state !== 'menu';
    if (!flyBeds) { if (!on) return; buildFly(); }
    const F = ctx.fly || {}, W = flyBeds.wind, R = flyBeds.ring, b = bulletK();
    const sp = clamp(num(F.speed, 18) / 30, 0, 1.3), st = clamp(num(F.steer), -1, 1);
    const ringing = on && !!F.ring?.on;
    setParam(W.g.gain, on ? (0.05 + 0.1 * sp + 0.04 * Math.abs(st)) * (1 - 0.75 * b) * (ringing ? 0.55 : 1) : 0, t, 0.15);
    setParam(W.f.frequency, lerp(500 + 900 * sp + 600 * Math.abs(st), 220, b), t, 0.15);
    setParam(W.air.gain, 0.12 * sp * (1 - b), t, 0.15);
    setParam(W.airF.frequency, 1500 + 900 * sp + 500 * Math.abs(st), t, 0.2);
    setParam(W.p.pan, st * 0.45, t, 0.12);
    if (ringing) {
      const p = 1 - clamp(num(F.ring.k, 1), 0, 1), f = 294 * 2 ** (2 * p); // two octaves up to the tight moment
      if (!ringWas) { R.o.frequency.setValueAtTime(f, t); R.o2.frequency.setValueAtTime(f * 2, t); }
      setParam(R.o.frequency, f, t, 0.008); setParam(R.o2.frequency, f * 2, t, 0.008);
      setParam(R.g.gain, 0.04 + 0.1 * p * p, t, 0.012);
      setParam(R.top.gain, 0.05 * smooth(0.82, 1, p), t, 0.008);
    } else { setParam(R.g.gain, 0, t, 0.02); setParam(R.top.gain, 0, t, 0.02); }
    ringWas = ringing;
  }
  function ringTick() {
    const v = voice(4, 0.12, 0.55);
    if (!v) return;
    tone(v, 'sine', 1760, 1560, v.t, 0.001, 0.2, 0.035);
    puff(v, v.t, 'bandpass', 3600, 3200, 4, 0.001, 0.25, 0.015);
  }
  function bulletSound(into) {
    const v = voice(3, 1.3, 0.8, 0, 0.3);
    if (!v) return;
    const t = v.t;
    if (into) { puff(v, t, 'lowpass', 2200, 140, 0.8, 0.12, 0.45, 0.8, pink); tone(v, 'sine', 150, 48, t, 0.05, 0.3, 0.9); }
    else { puff(v, t, 'lowpass', 180, 2600, 0.8, 0.3, 0.4, 0.35, pink); tone(v, 'sine', 55, 130, t, 0.2, 0.18, 0.3); }
  }
  // short and quiet: the arrow's Crystal break comes after and must stay on top
  function gradeChime(grade) {
    const v = voice(3, 0.8, 0.6, 0, 0.25);
    if (!v) return;
    const t = v.t + 0.02;
    if (grade === 'perfect') [86, 93, 98].forEach((m, i) => bell(v, m, t + i * 0.055, 0.12, 0.45));
    else if (grade === 'good') bell(v, 81, t, 0.13, 0.4);
    else { tone(v, 'sine', hz(62), hz(61), t, 0.01, 0.13, 0.14); tone(v, 'sine', hz(57), hz(56), t + 0.12, 0.01, 0.12, 0.2); }
  }
  function focusSigh() {
    const v = voice(3, 1.3, 0.8, 0, 0.35);
    if (!v) return;
    puff(v, v.t, 'bandpass', 1100, 320, 1.4, 0.25, 0.5, 0.8, pink);
    tone(v, 'sine', 392, 220, v.t, 0.12, 0.12, 0.7);
  }
  on('flyring', () => ringTick());
  on('flybullet', (d) => bulletSound(!!d.on));
  on('flygrade', (d) => gradeChime(d.grade));
  on('flyfocus', (d) => { if (d.empty && !tooSoon('sigh', 1)) focusSigh(); });

  // ---------------------------------------------------------------- hatch mode
  // Egg, birth and growth. Not heard by ear yet. admin default: the egg is beside the archer, so it is not placed in space.
  const WEIGHT = { runner: 0.15, raptor: 0.2, flyer: 0.3, horn: 0.6, plate: 0.7, spino: 0.85, rex: 0.9, longneck: 1 }; // 0 small .. 1 huge
  function eggLand() {
    const v = voice(3, 1.2, 0.8, 0, 0.2);
    if (!v) return;
    const t = v.t;
    tone(v, 'sine', 150, 68, t, 0.006, 0.5, 0.2); tone(v, 'triangle', 430, 250, t, 0.003, 0.3, 0.11);
    puff(v, t, 'lowpass', 1100, 240, 0.7, 0.008, 0.35, 0.16, pink);
    bell(v, 81, t + 0.05, 0.11, 0.9); bell(v, 88, t + 0.11, 0.05, 0.7);
  }
  function eggCrack(d) {
    const of = Math.max(1, Math.round(num(d.of, 3))), k = clamp(num(d.i, 1) / of, 0, 1);
    const v = voice(3, 0.5, 0.75 + 0.2 * k, 0, 0.14);
    if (!v) return;
    const t = v.t, f = 440 * 2 ** (1.4 * k); // each tap clearly higher
    puff(v, t, 'bandpass', f * 4, f * 3.4, 2, 0.001, 0.9, 0.028);
    tone(v, 'triangle', f, f * 0.94, t, 0.001, 0.55, 0.1);
    tone(v, 'sine', f * 2.01, f * 2.01, t + 0.008, 0.002, 0.09, 0.07);
    for (let i = 0, n = 2 + Math.round(2 * k); i < n; i++) puff(v, t + 0.035 + i * 0.033, 'bandpass', f * rr(4.5, 6), f * 4, 4, 0.0008, 0.4 - i * 0.06, 0.012); // splinters
  }
  function eggOpen(d) {
    const v = voice(3, 1.3, 0.8, 0, 0.25);
    if (!v) return;
    const t = v.t, k = d.kind ? 2 ** (-0.6 * (WEIGHT[kindOf(d)] ?? 0.3)) : 1; // a big baby chirps lower
    puff(v, t, 'highpass', 2400, 4200, 0.7, 0.001, 0.55, 0.09);
    puff(v, t, 'bandpass', 1300, 500, 0.9, 0.002, 0.6, 0.17);
    tone(v, 'sine', 230, 100, t, 0.003, 0.3, 0.13);
    for (let i = 0; i < 6; i++) puff(v, t + 0.06 + i * 0.045 + rr(0, 0.02), 'bandpass', rr(2600, 5200), 2400, 5, 0.0008, 0.3 - i * 0.035, 0.016); // shell lands
    [[0.2, 1150], [0.33, 1420], [0.5, 1780]].forEach(([at0, f], i) => {
      tone(v, 'sine', f * k, f * k * 1.45, t + at0, 0.012, 0.3, 0.08 + i * 0.02);
      tone(v, 'triangle', f * k * 2, f * k * 2.7, t + at0, 0.012, 0.06, 0.06);
    });
  }
  function eggDismiss() {
    const v = voice(2, 0.8, 0.7, 0, 0.25);
    if (!v) return;
    const t = v.t;
    puff(v, t, 'lowpass', 2200, 300, 0.7, 0.03, 0.55, 0.3, pink);
    [86, 81, 78].forEach((m, i) => tone(v, 'sine', hz(m), hz(m - 1), t + 0.03 + i * 0.07, 0.005, 0.16 - i * 0.03, 0.14));
  }
  function eggGlow() { // the little one turns to light and goes into the weapon
    const v = voice(3, 0.8, 0.7, 0.1, 0.35);
    if (!v) return;
    const t = v.t;
    puff(v, t, 'bandpass', 900, 5200, 2, 0.3, 0.3, 0.12);
    tone(v, 'sine', 440, 1320, t, 0.28, 0.16, 0.14);
    [74, 78, 81, 86, 90, 93].forEach((m, i) => tone(v, 'sine', hz(m), hz(m), t + 0.02 + i * 0.05, 0.004, 0.08 + i * 0.012, 0.16));
  }
  function eggLocked() { // no egg open yet: a soft knock
    const v = voice(2, 0.3, 0.55);
    if (!v) return;
    const t = v.t;
    for (const [at0, l] of [[0, 1], [0.11, 0.6]]) { tone(v, 'sine', 240, 170, t + at0, 0.004, 0.3 * l, 0.08); tone(v, 'triangle', 620, 500, t + at0, 0.002, 0.16 * l, 0.04); }
  }
  function born(d) {
    const air = !!d.air, w = WEIGHT[kindOf(d)] ?? 0.4, g = 0.6 + 0.4 * at(d.pos, 60), p = pan;
    const v = voice(4, 2.4, 0.65 * g, p * 0.6, air ? 0.55 : 0.4);
    if (!v) return;
    const t = v.t, peak = 0.9, f = lerp(196, 65, w); // 1.2 s swell, deeper for a big one
    if (air) { // wind under new wings
      puff(v, t, 'bandpass', 500, 3400, 0.9, peak, 0.55, 0.3);
      for (let i = 0; i < 3; i++) puff(v, t + 0.55 + i * 0.2, 'lowpass', 500, 1500, 0.8, 0.07, 0.3, 0.1, pink);
      tone(v, 'sine', hz(69), hz(81), t, peak, 0.1, 0.3);
    } else {
      puff(v, t, 'lowpass', 150 + 200 * (1 - w), 1500 - 700 * w, 0.8, peak, 0.45, 0.3, pink);
      tone(v, 'sine', f * 0.7, f * 1.4, t, peak, 0.22 + 0.14 * w, 0.3);
      tone(v, 'triangle', f * 2, f * 4, t, peak, 0.2, 0.3); // heard on phone speakers
      if (w > 0.5) tone(v, 'sine', 90, 42, t + peak, 0.006, 0.3 * w, 0.5);
    }
    const deg = air ? 5 : Math.round(lerp(3, -3, w));
    [0, 2, 3, 5].forEach((s, i) => bell(v, pent(deg + s), t + peak - 0.06 + i * 0.07, 0.11, 0.9));
  }
  function grow(d) {
    const w = WEIGHT[kindOf(d)] ?? 0.4, size = clamp(num(d.size, 1), 0, 2), g = 0.6 + 0.4 * at(d.pos, 60), p = pan;
    const v = voice(4, 1.6, 0.7 * g, p * 0.6, 0.35);
    if (!v) return;
    const t = v.t, f = lerp(294, 147, w) / (1 + 0.12 * size);
    tone(v, 'sine', f, f * 2.6, t, 0.55, 0.26, 0.2); tone(v, 'triangle', f * 2.005, f * 5.2, t, 0.55, 0.13, 0.2);
    puff(v, t, 'bandpass', 350, 2600, 1.3, 0.55, 0.35, 0.2);
    [0, 3, 5].forEach((s, i) => bell(v, pent(s + 2 * size), t + 0.58 + i * 0.07, 0.12, 0.7));
  }
  on('hatchegg', () => { if (!tooSoon('hegg', 0.15)) eggLand(); });
  on('hatchcrack', (d) => { if (!tooSoon('hcrack', 0.04)) eggCrack(d); });
  on('hatchopen', (d) => { if (!tooSoon('hopen', 0.3)) eggOpen(d); });
  on('hatchdismiss', () => { if (!tooSoon('hdis', 0.2)) eggDismiss(); });
  on('hatchglow', () => { if (!tooSoon('hglow', 0.3)) eggGlow(); });
  on('hatchlocked', () => { if (!tooSoon('hlock', 0.25)) eggLocked(); });
  on('hatchborn', (d) => { moveT = -1; if (!tooSoon('hborn', 0.1)) born(d); });
  on('hatchgrow', (d) => { moveT = -1; if (!tooSoon('hgrow', 0.1)) grow(d); });

  // ---------------------------------------------------------------- fights and the sky grab
  // Cries here are stand-ins: a 'dinocall' of the same animal, before or after, wins. Scene cues count game time, so slow time stretches them too.
  const CHALLENGE = { runner: 'bark', longneck: 'snort', flyer: 'caw', horn: 'snort', plate: 'rumble', rex: 'growl', raptor: 'hiss', spino: 'hiss' };
  const VICTORY = { runner: 'bark', longneck: 'song', flyer: 'caw', horn: 'bellow', plate: 'rumble', rex: 'roar', raptor: 'screech', spino: 'bellow' };
  const nameOf = (x) => String((x && typeof x === 'object' ? x.who : x) ?? '');
  const sec = (key, d) => { const n = ctx.tw?.(key); return n > 0 ? n : d; };
  const sceneRate = () => (ctx.mode === 'hunt' ? sec('dinoSpeed', 1) : 1);
  const realSec = (s) => s / clamp(num(ctx.timeScaleNow ?? ctx.timeScale, 1) * sceneRate(), 0.2, 3); // scene seconds -> heard seconds
  let cues = []; // {left: scene seconds, fn}
  const later = (left, fn) => cues.push({ left, fn });
  function drop(pred, tc) {
    if (!ac) return;
    for (let i = voices.length - 1; i >= 0; i--) if (pred(voices[i])) { kill(voices[i], ac.currentTime, tc); voices.splice(i, 1); }
  }
  function sceneStep(dt) {
    for (let i = cues.length - 1; i >= 0; i--) if ((cues[i].left -= dt * sceneRate()) <= 0) { const c = cues[i]; cues.splice(i, 1); c.fn(); }
  }
  // one animal's own voice, `wait` seconds from now
  function sceneCry(who, kind, table, pos, wait, level, k = 1) {
    const w = nameOf(who), kd = kindOf({ kind, who: w }), c = CALLS[kd]?.[table[kd]], vol = dinoVol();
    if (!c || vol <= 0 || ac.currentTime - (last['call' + w] ?? -9) < 0.8) return;
    const [dur, lvl, , ref, echo, fn] = c, g = at(pos, ref), v = voice(3, dur + wait, lvl * level * vol * (0.3 + 0.7 * g), pan, echo);
    if (!v) return;
    v.cue = v.dino = w;
    fn(v, v.t + wait, voiceOf(w) * k);
  }
  // body against body, then what the blow was made with
  function clash(d) {
    const big = clamp(num(d.big, 0.5), 0, 1), g = at(d.pos, 45), p = pan;
    if (tooSoon('clash', 0.09)) return;
    const v = voice(3, 0.8, (0.4 + 0.6 * g) * dinoVol(), p, 0.2);
    if (!v) return;
    const t = v.t, f = lerp(130, 62, big) * rr(0.94, 1.06), how = String(d.kind || '').toLowerCase();
    thud(v, t, f, 0.8 + 0.25 * big);
    puff(v, t, 'lowpass', lerp(900, 420, big), 110, 0.7, 0.004, 0.4, 0.16 + 0.2 * big, pink);
    if (/horn|head|butt|shove|charge|lock|neck|stomp/.test(how)) for (const [dt, m] of [[0, 1], [0.075, 0.86]]) { tone(v, 'triangle', 760 * m, 620 * m, t + dt, 0.001, 0.42 * m, 0.05); tone(v, 'triangle', 1230 * m, 1020 * m, t + dt, 0.001, 0.2 * m, 0.03); }
    else if (/tail|spike|plate|swing|sweep|buffet|wing|flyer|long/.test(how)) { puff(v, t, 'bandpass', 420, 1500, 1.6, 0.04, 0.5, 0.18); tone(v, 'triangle', 980, 700, t + 0.04, 0.001, 0.22, 0.04); }
    else { puff(v, t, 'bandpass', 3400, 1100, 2.2, 0.012, 0.6, 0.11); puff(v, t + 0.055, 'bandpass', 2900, 900, 2.2, 0.01, 0.4, 0.1); if (/bite|snap|lunge|rex|spino/.test(how)) tone(v, 'square', 520, 190, t + 0.02, 0.001, 0.14, 0.04); }
  }
  // wing beat: a sub push for the belly, its octaves so a phone still says it, and the air it moves
  function wingbeat(d) {
    const load = clamp(num(d.load), 0, 1), size = clamp(num(d.big, 1), 0, 1), g = at(d.pos, 70), p = pan;
    if (tooSoon('wingbeat', 0.22)) return;
    const v = voice(3, 0.9, (0.35 + 0.65 * g) * (0.8 + 0.2 * load) * dinoVol(), p * 0.6, 0.2);
    if (!v) return;
    v.scene = true;
    const t = v.t;
    tone(v, 'sine', 58 - 8 * size, 28, t, 0.07, 0.6 + 0.1 * load, 0.45);
    tone(v, 'triangle', 128, 62, t, 0.06, 0.26 + 0.1 * load, 0.3);
    puff(v, t, 'lowpass', 180, 620 + 260 * load, 0.9, 0.13, 0.75, 0.3, pink);
    puff(v, t + 0.06, 'bandpass', 700, 300, 0.8, 0.08, 0.16, 0.22);
  }
  function dive(len) {
    const v = voice(4, len + 0.5, 0.85 * dinoVol(), 0, 0.3);
    if (!v) return;
    v.scene = true;
    const t = v.t;
    puff(v, t, 'bandpass', 220, 2900, 1.3, len * 0.9, 0.95, 0.3);
    puff(v, t, 'lowpass', 120, 900, 0.8, len, 0.55, 0.35, pink);
    tone(v, 'sine', 240, 980, t, len * 0.95, 0.09, 0.15); // the thin whistle of folded wings
  }
  function grabbed(d) {
    cues.length = 0; // a skipped or early grab: nothing from the approach may follow it
    const g = at(d.pos, 55), p = pan, vol = dinoVol(), w = nameOf(d.who);
    const v = voice(4, 0.8, 0.5 + 0.5 * g, p * 0.6, 0.2);
    if (v) { v.scene = true; thud(v, v.t, 66, 1.2); puff(v, v.t, 'lowpass', 1300, 140, 0.7, 0.004, 0.55, 0.4, pink); puff(v, v.t + 0.02, 'bandpass', 2600, 1200, 2, 0.002, 0.35, 0.07); }
    const y = vol > 0 && voice(4, 0.85, 0.75 * vol * (0.4 + 0.6 * g), p, 0.35);
    if (!y) return;
    const kd = kindOf({ who: w }), k = voiceOf(w) * ({ runner: 1.15, raptor: 1.3, flyer: 1.1, horn: 0.62, plate: 0.55, rex: 0.45, spino: 0.5, longneck: 0.4 }[kd] ?? 1);
    drop((x) => x !== y && x.dino === w, 0.03);
    y.dino = y.cue = w; y.scene = true; // its own cry of this moment replaces the yelp
    cry(y, y.t + 0.09, 0.42, line(k, [0, 620], [0.22, 1480], [0.55, 1150], [1, 520]), [[1000, 1800, 3, 1], [2600, 2200, 5, 0.5]], 0.9, { a: 0.012, breath: 0.5, vib: [23, 0.05], hold: 0.5 });
  }
  // let go: the cry falls in pitch and fades for as long as the body flies
  function fling(d) {
    const g = at(d.pos, 60), p = pan, vol = dinoVol(), w = nameOf(d.who), len = clamp(realSec(sec('tFling', 1.5) * sec('grabPace', 1)), 0.8, 4);
    const s = voice(3, 0.7, 0.6, p, 0.2);
    if (s) { s.scene = true; puff(s, s.t, 'bandpass', 500, 2200, 1.2, 0.09, 0.8, 0.45); tone(s, 'sine', 90, 45, s.t, 0.01, 0.3, 0.3); }
    const v = vol > 0 && voice(4, len + 0.4, 0.8 * vol * (0.45 + 0.55 * g), p, 0.6);
    if (v) {
      const kd = kindOf({ who: w }), k = voiceOf(w) * ({ horn: 0.65, plate: 0.6, rex: 0.5, spino: 0.55, longneck: 0.45, raptor: 1.2 }[kd] ?? 1);
      v.scene = true; v.dino = w;
      cry(v, v.t + 0.05, len, line(k, [0, 1150], [0.12, 1350], [0.5, 800], [1, 300]), [[1300, 500, 2, 1], [2500, 900, 4, 0.4]], 0.85, { a: 0.04, vib: [8, 0.06], breath: 0.4, hold: 0.15 });
    }
  }
  function poof(d) {
    const g = at(d.pos, 160), p = pan, v = voice(3, 1.6, 0.5 + 0.5 * g, p * 0.7, 0.55);
    if (!v) return;
    const t = v.t;
    puff(v, t, 'lowpass', 1300, 180, 0.6, 0.05, 0.8, 0.75, pink);
    tone(v, 'sine', 150, 62, t, 0.02, 0.22, 0.3);
    [93, 98].forEach((m, i) => tone(v, 'sine', hz(m), hz(m), t + 0.35 + i * 0.09, 0.004, 0.07 - i * 0.02, 0.5)); // the glint
  }
  // the pterosaur's cries are its own 'dinocall'; this only speaks if that never came // admin default
  function ensurePtero(call, level) { // no place given: the level stands for the distance
    if (ac.currentTime - (last.callptero ?? -9) < 2.5) return;
    const vol = dinoVol(), [dur, lvl, , , echo, fn] = CALLS.ptero[call], v = vol > 0 && voice(4, dur, lvl * vol * level, 0, echo);
    if (!v) return;
    v.cue = v.dino = 'ptero'; v.scene = true;
    fn(v, v.t, 1);
  }
  const fighting = (fn) => (d) => { if (!flying()) fn(d); };
  on('fightstart', fighting((d) => {
    if (tooSoon('fstart', 0.3)) return;
    sceneCry(d.a, d.a?.kind, CHALLENGE, d.pos, 0.05, 1);
    sceneCry(d.b, d.b?.kind, CHALLENGE, d.pos, 0.6, 0.95, 1.06);
  }));
  on('fightclash', fighting(clash));
  on('fightend', fighting((d) => {
    const g = at(d.pos, 45), p = pan;
    if (tooSoon('fend', 0.3)) return;
    const v = voice(3, 1.3, (0.4 + 0.6 * g) * dinoVol(), p, 0.2); // the loser goes down
    if (v) { thud(v, v.t + 0.35, 58, 1); puff(v, v.t + 0.36, 'lowpass', 900, 130, 0.6, 0.02, 0.45, 0.55, pink); }
    sceneCry(d.winner, d.kindW, VICTORY, d.pos, 0.3, 1.15);
  }));
  let prey = ''; // the one the pterosaur is after: hit before the grab, it breaks off and the approach goes quiet
  for (const n of ['dinohurt', 'ghost', 'hatchgrow']) on(n, (d) => { if (nameOf(d.who) === prey) cues = []; });
  on('grabstart', fighting((d) => {
    cues = []; prey = nameOf(d.who);
    const pace = sec('grabPace', 1), omen = sec('tDown', 0.8) * pace, start = omen + sec('tOmen', 0.8) * pace;
    later(omen + 0.2, () => ensurePtero('screech', 0.4));
    later(start, () => dive(clamp(realSec(sec('tDive', 1.2) * pace), 0.5, 4)));
  }));
  on('grab', fighting(grabbed));
  on('wingbeat', fighting(wingbeat));
  on('fling', fighting((d) => { fling(d); later((sec('tFling', 1.5) + 0.3) * sec('grabPace', 1), () => ensurePtero('proud', 0.65)); }));
  on('cloudpoof', fighting(poof));
  on('grabend', (d) => { if (d.skipped) { cues = []; drop((x) => x.scene, 0.05); } });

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
    voices.length = 0; cues = []; ride = null; touch = null; stats.voices = BEDS; moveT = -1;
    if (beds) for (const g of [beds.whoosh.g, beds.fly.air, beds.fly.whis, beds.fly.hum]) g.gain.setValueAtTime(0, t);
    if (flyBeds) for (const g of [flyBeds.wind.g, flyBeds.ring.g, flyBeds.ring.top]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); }
    ringWas = false;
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
