// Pure Dementor motion (contract section 4). No three.js, no DOM.
// slots[i].u is -1..1 across the row, slots[i].v is -1..1 (-1 = up).
const HOME = [-1, -1 / 3, 1 / 3, 1];
const STEP = 1 / 120;
// smootherstep: speed and acceleration are zero at both ends, so swaps start and stop softly
const ease = p => p * p * p * (p * (p * 6 - 15) + 10);

export function createChoreo({ rnd, cfg, ramp = 1 }) {
  const r = ramp >= 3 ? 3 : ramp <= 1 ? 1 : 2;
  const sec = Math.max(0.4, cfg['swapSec' + r]);
  const every = Math.max(0.3, cfg['swapEvery' + r]);
  const amp = r === 2 ? Math.min(0.5, Math.max(0, cfg.weaveAmp)) : 0;
  const hz = cfg.weaveHz;
  const squeeze = 1 - Math.max(0, amp - 0.05); // keeps |u| <= 1.05 with the weave on top
  const slots = HOME.map(u => ({ u: u * squeeze, v: 0 }));
  const place = [0, 1, 2, 3];                       // place[i] = home index slot i is in (or heading to)
  const phase = [0, 1, 2, 3].map(() => rnd() * Math.PI * 2);
  const move = [0, 1, 2, 3].map(() => ({ on: false, from: 0, to: 0, t: 0, dir: 0 }));
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const open = new Int8Array(6);
  let time = 0, next = 0.15 + rnd() * 0.35, last = -1, swaps = 0;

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
    const k = open[Math.min(n - 1, Math.floor(rnd() * n))];
    const [a, b] = pairs[k];
    const over = rnd() < 0.5 ? -1 : 1;              // -1 = a goes over, b under
    const pa = place[a], pb = place[b];
    Object.assign(move[a], { on: true, from: pa, to: pb, t: 0, dir: over });
    Object.assign(move[b], { on: true, from: pb, to: pa, t: 0, dir: -over });
    place[a] = pb; place[b] = pa;
    last = k; swaps++;
    return true;
  }

  function step(h) {
    time += h;
    // ramp 3 jitters its gap below the swap length, so two swaps sometimes overlap
    if (time >= next && startSwap()) next = time + every * (r === 3 ? 0.55 + rnd() * 0.45 : 1);
    const fade = ease(Math.min(1, time / 0.8));
    for (let i = 0; i < 4; i++) {
      const m = move[i], s = slots[i];
      let u = HOME[place[i]], v = 0;
      if (m.on) {
        m.t += h;
        const p = Math.min(1, m.t / sec);
        u = HOME[m.from] + (HOME[m.to] - HOME[m.from]) * ease(p);
        const arc = Math.sin(Math.PI * p);
        v = m.dir * arc * arc;
        if (p >= 1) m.on = false;
      }
      s.u = u * squeeze + (amp ? amp * fade * Math.sin(time * hz * Math.PI * 2 + phase[i]) : 0);
      s.v = v;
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
