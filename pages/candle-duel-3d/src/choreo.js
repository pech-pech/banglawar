// Pure Dementor motion (contract section 4). No three.js, no DOM.
// slots[i].u is -1..1 across the row, slots[i].v is -1..1 (-1 = up).
// Every swap is planned: its whole path is played ahead first, and a swap that would bunch three
// Dementors together or hold two on top of each other for too long is never started.
const HOME = [-1, -1 / 3, 1 / 3, 1];
const STEP = 1 / 120, LOOK = 1 / 60;
const BODY = 0.48;               // one body width in u at scale 1, on the narrowest screens (widest case)
const CLUMP = 0.86;              // three bodies always span at least this many body widths
const CLOSE = [9, 9, 0.32, 0.23]; // longest time (s) two centres may sit within half a body, per ramp
const SKEW = 0.22, DODGE = 0.15;
// smootherstep: speed and acceleration are zero at both ends, so swaps start and stop softly
const ease = p => p * p * p * (p * (p * 6 - 15) + 10);

export function createChoreo({ rnd, cfg, ramp = 1 }) {
  const r = ramp >= 3 ? 3 : ramp <= 1 ? 1 : 2;
  const sec = Math.max(0.4, cfg['swapSec' + r]);
  const every = Math.max(0.3, cfg['swapEvery' + r]);
  const body = BODY * (cfg['demScale' + r] || 1);
  const amp = r === 2 ? Math.min(0.5, Math.max(0, cfg.weaveAmp)) : 0;
  const hz = cfg.weaveHz;
  const squeeze = 1 - Math.max(0, amp - 0.05); // keeps |u| <= 1.05 with the weave on top
  const slots = HOME.map(u => ({ u: u * squeeze, v: 0 }));
  const place = [0, 1, 2, 3];                       // place[i] = home index slot i is in (or heading to)
  const phase = [0, 1, 2, 3].map(() => rnd() * Math.PI * 2);
  // t0 = start time, len = travel time
  const move = [0, 1, 2, 3].map(() => ({ on: false, from: 0, to: 0, t0: 0, len: 1, dir: 0 }));
  // side steps that make room for a crossing: slot i leans by off and comes back
  const dodge = [0, 1, 2, 3].map(() => ({ t0: 0, len: 0, off: 0 }));
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const open = new Int8Array(6), run = new Float32Array(6), U = new Float64Array(4);
  const saveM = move.map(m => ({ ...m })), saveD = dodge.map(d => ({ ...d }));
  let time = 0, next = 0.15 + rnd() * 0.35, late = 0, last = -1, swaps = 0;

  function uAt(i, at) {
    const m = move[i], d = dodge[i];
    let u = HOME[place[i]];
    if (m.on) u = HOME[m.from] + (HOME[m.to] - HOME[m.from]) * ease(Math.max(0, Math.min(1, (at - m.t0) / m.len)));
    if (at > d.t0 && at < d.t0 + d.len) { const s = Math.sin(Math.PI * (at - d.t0) / d.len); u += d.off * s * s; }
    return u * squeeze + (amp ? amp * ease(Math.min(1, at / 0.8)) * Math.sin(at * hz * Math.PI * 2 + phase[i]) : 0);
  }
  function vAt(i, at) {
    const m = move[i];
    if (!m.on) return 0;
    const s = Math.sin(Math.PI * Math.max(0, Math.min(1, (at - m.t0) / m.len)));
    return m.dir * s * s;
  }

  // plays the current plan ahead: does it stay readable to its end?
  function readable(strict) {
    let end = time;
    for (const m of move) if (m.on) end = Math.max(end, m.t0 + m.len);
    run.fill(0);
    for (let at = time; at <= end + 0.1; at += LOOK) {
      for (let i = 0; i < 4; i++) U[i] = uAt(i, at);
      for (let i = 0; i < 4; i++) {                 // leave one out: span of the other three
        let lo = 9, hi = -9;
        for (let j = 0; j < 4; j++) if (j !== i) { lo = Math.min(lo, U[j]); hi = Math.max(hi, U[j]); }
        if (hi - lo < CLUMP * body) return false;
      }
      if (strict) for (let k = 0; k < 6; k++) {
        run[k] = Math.abs(U[pairs[k][0]] - U[pairs[k][1]]) < body / 2 ? run[k] + LOOK : 0;
        if (run[k] > CLOSE[r]) return false;
      }
    }
    return true;
  }

  function plan(k, over, side) {
    const [a, b] = pairs[k], pa = place[a], pb = place[b], far = Math.abs(pa - pb);
    // a two-home swap would meet exactly on top of the Dementor between them: start one a little late
    const skew = far === 2 ? SKEW : 0;
    const total = sec * (r === 2 && far === 1 ? 0.75 : 1), len = total * (1 - skew), gap = total - len;
    Object.assign(move[a], { on: true, from: pa, to: pb, t0: time + (side > 0 ? gap : 0), len, dir: over });
    Object.assign(move[b], { on: true, from: pb, to: pa, t0: time + (side > 0 ? 0 : gap), len, dir: -over });
    if (far > 1) {
      const lead = side > 0 ? pb : pa, mid = (pa + pb) / 2; // the early one is past the middle when they meet
      const meet = far === 2 ? mid + (mid - lead) * 0.5 : mid;
      for (let i = 0; i < 4; i++) if (i !== a && i !== b && Math.abs(place[i] - meet) < 1)
        Object.assign(dodge[i], { t0: time, len: total, off: Math.sign(place[i] - meet) * DODGE });
    }
    place[a] = pb; place[b] = pa;
  }

  function startSwap() {
    let busy = 0;
    for (let i = 0; i < 4; i++) if (move[i].on) busy++;
    if (busy > (r === 3 ? 2 : 0)) return false;     // only ramp 3 overlaps two swaps
    let n = 0;
    for (let k = 0; k < 6; k++) {
      const [a, b] = pairs[k];
      if (k === last || move[a].on || move[b].on) continue;
      if (r === 1 && Math.abs(place[a] - place[b]) !== 1) continue;
      open[n++] = k;
    }
    if (!n) return false;
    const over = rnd() < 0.5 ? -1 : 1, side = rnd() < 0.5 ? -1 : 1; // over -1 = a goes over, b under
    const first = Math.min(n - 1, Math.floor(rnd() * n)), strict = late < 12;
    for (let i = 0; i < 4; i++) { Object.assign(saveM[i], move[i]); Object.assign(saveD[i], dodge[i]); }
    for (let c = 0; c < n * 2; c++) {
      const k = open[(first + (c >> 1)) % n], [a, b] = pairs[k], pa = place[a], pb = place[b];
      plan(k, over, c & 1 ? -side : side);
      if (readable(strict)) { last = k; swaps++; late = 0; return true; }
      place[a] = pa; place[b] = pb;
      for (let i = 0; i < 4; i++) { Object.assign(move[i], saveM[i]); Object.assign(dodge[i], saveD[i]); }
    }
    late++;                                         // odd tweak values: after a while only the bunching rule holds
    return false;
  }

  function step(h) {
    time += h;
    // ramp 3 jitters its gap below the swap length, so two swaps sometimes overlap
    if (time >= next) next = time + (startSwap() ? every * (r === 3 ? 0.5 + rnd() * 0.45 : 1) : 0.05);
    for (let i = 0; i < 4; i++) {
      const m = move[i], s = slots[i];
      s.u = uAt(i, time); s.v = vAt(i, time);
      if (m.on && time >= m.t0 + m.len) m.on = false;
    }
  }

  return {
    slots,
    get swaps() { return swaps; },
    update(dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.25);                      // a stalled tab must not teleport them
      const n = Math.ceil(dt / STEP - 1e-6) || 1;
      for (let i = 0; i < n; i++) step(dt / n);
    },
  };
}
