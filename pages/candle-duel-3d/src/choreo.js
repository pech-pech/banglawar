// Pure Dementor motion (contract section 4 + cd3d-2). No three.js, no DOM.
// slots[i].u is -1..1 across the row, slots[i].v is -1..1 (-1 = up).
// Three Dementors trade places two at a time, never two swaps at once: one goes over, one under.
// They first part up/down, then cross, so their chest boards pass clear of each other.
const HOME = [-1, 0, 1];
const HOVER = [0.1, -0.25, 0.3];   // resting height of each home place
const PAIRS = [[0, 1], [0, 2], [1, 2]];
const STEP = 1 / 120;
const SIDE = 0.15, RISE = 0.4;     // share of a swap: sideways starts late / ends early; time to part up and down
const MIN_SEC = 0.9;               // shorter swaps would look like jumps (admin default)
const clamp01 = x => Math.max(0, Math.min(1, x));
// smootherstep: speed and acceleration are zero at both ends, so swaps start and stop softly
const ease = p => p * p * p * (p * (p * 6 - 15) + 10);

export function createChoreo({ rnd, cfg, ramp = 1 }) {
  const r = ramp >= 3 ? 3 : ramp <= 1 ? 1 : 2;
  const sec = cfg['swapSec' + r];
  const every = Math.max(0.3, cfg['swapEvery' + r]);
  const amp = r === 2 ? Math.min(0.5, Math.max(0, cfg.weaveAmp)) : 0;
  const hz = cfg.weaveHz;
  const squeeze = 1 - Math.max(0, amp - 0.05); // keeps |u| <= 1.05 with the weave on top
  const slots = HOME.map((u, i) => ({ u: u * squeeze, v: HOVER[i] }));
  const place = [0, 1, 2];                     // place[i] = home index slot i is in (or heading to)
  const from = [0, 1, 2];                      // home index slot i left in the running swap
  const dir = [0, 0, 0];                       // -1 over, +1 under, 0 not swapping
  const phase = HOME.map(() => rnd() * Math.PI * 2);
  let time = 0, next = 0.15 + rnd() * 0.35, t0 = 0, len = 1, moving = false, last = -1, swaps = 0;

  function startSwap() {
    const open = [];
    for (let k = 0; k < 3; k++) {
      const [a, b] = PAIRS[k];
      if (k === last || (r < 3 && Math.abs(place[a] - place[b]) !== 1)) continue;
      open.push(k);
    }
    last = open[Math.min(open.length - 1, Math.floor(rnd() * open.length))];
    const [a, b] = PAIRS[last], over = rnd() < 0.5 ? -1 : 1;
    from[a] = place[a]; from[b] = place[b];
    place[a] = from[b]; place[b] = from[a];
    dir[a] = over; dir[b] = -over;
    // the weave ramp trades neighbours a bit quicker
    len = Math.max(MIN_SEC, sec * (r === 2 ? 0.75 : 1));
    t0 = time; moving = true; swaps++;
  }

  function step(h) {
    time += h;
    if (!moving && time >= next) {
      startSwap();
      next = time + every * (r === 3 ? 0.85 + rnd() * 0.3 : 1);
    }
    const p = moving ? clamp01((time - t0) / len) : 1;
    const side = ease(clamp01((p - SIDE) / (1 - 2 * SIDE)));
    const part = ease(clamp01(p / RISE)) * ease(clamp01((1 - p) / RISE));
    for (let i = 0; i < 3; i++) {
      const s = slots[i], to = place[i];
      let u = HOME[to], v = HOVER[to];
      if (dir[i]) {
        u = HOME[from[i]] + (HOME[to] - HOME[from[i]]) * side;
        v = HOVER[from[i]] + (HOVER[to] - HOVER[from[i]]) * ease(p);
        v += (dir[i] - v) * part;
      }
      s.u = u * squeeze + (amp ? amp * ease(clamp01(time / 0.8)) * Math.sin(time * hz * Math.PI * 2 + phase[i]) : 0);
      s.v = v;
    }
    if (moving && p >= 1) { moving = false; dir.fill(0); }
  }

  return {
    slots,
    get swaps() { return swaps; },
    update(dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.25);                 // a stalled tab must not teleport them
      const n = Math.ceil(dt / STEP - 1e-6) || 1;
      for (let i = 0; i < n; i++) step(dt / n);
    },
  };
}
