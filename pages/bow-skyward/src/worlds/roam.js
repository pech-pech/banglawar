// The new worlds only: the places the dinosaurs like (kinds.js SPOTS, the runners' marks) wander over the whole home, so the animals roam the land.
// dinos.js and beast-*.js read those [x, z, r] every step; this file only moves the numbers. Sky Meadows is never touched.
// A place drifts no faster than a walk towards a seeded goal on fair ground, new goal every 20 to 45 s, mostly where the archer can see it and nobody was lately.
import { BIG, ISLANDS, HOMES, TARGET_SPOTS, groundY, edgeT, noGo, inArch, mulberry32 } from '../layout.js';
import { SPOTS } from '../kinds.js';

const PACE = { horn: 0.7, plate: 0.6, rex: 0.85, spino: 0.8, raptor: 1, runner: 1 }; // m/s
const TICK = 0.25, CELL = 4, TRIES = 90;

/** Can the archer at spot `st` see an animal standing here? Ground and arches in the way, 1.5 m above the ground there. */
export function visible(st, x, z) {
  const S = ISLANDS[st].station, g = groundY(x, z); if (g === null) return false;
  const y0 = S.y + 1.6, dx = x - S.x, dy = g + 1.5 - y0, dz = z - S.z, n = Math.ceil(Math.hypot(dx, dz) / 2);
  for (let i = 1; i < n; i++) { const k = i / n, px = S.x + dx * k, py = y0 + dy * k, pz = S.z + dz * k, q = groundY(px, pz); if ((q !== null && py < q) || inArch(px, py, pz)) return false; }
  return true;
}
/** May a place be here? In front of the archer, inside the home, open ground, clear of targets, beacon and big props. */
export function fair(st, x, z) {
  const h = HOMES[st], I = ISLANDS[st], S = I.station;
  if ((z - S.z) * (Math.cos(S.yaw) > 0 ? -1 : 1) < 13 || Math.hypot(x - h.px, z - h.pz) > h.reach - 3 || edgeT(I, x, z) > h.rim - 0.03) return false;
  if (Math.hypot(x - I.beacon.x, z - I.beacon.z) < 8) return false;
  for (const q of TARGET_SPOTS[st]) if (q.islet < 0 && Math.hypot(x - q.x, z - q.z) < 3.5) return false;
  for (const q of h.ruins) if (Math.hypot(x - q[0], z - q[1]) < q[2] + 2) return false;
  return !(noGo(x, z) || noGo(x + 2.5, z) || noGo(x - 2.5, z) || noGo(x, z + 2.5) || noGo(x, z - 2.5));
}
// Straight walk: no forbidden ground, and not past a big prop (dinos.js steers round those so widely that a herd gets caught behind them).
const openPath = (st, x0, z0, x1, z1) => {
  const ux = x1 - x0, uz = z1 - z0, ll = ux * ux + uz * uz || 1, n = Math.ceil(Math.sqrt(ll) / 2);
  for (const q of HOMES[st].ruins) { const k = Math.max(0, Math.min(1, ((q[0] - x0) * ux + (q[1] - z0) * uz) / ll)); if (k > 0.05 && Math.hypot(x0 + ux * k - q[0], z0 + uz * k - q[1]) < q[2] + 3.5) return false; }
  for (let i = 1; i <= n; i++) if (noGo(x0 + ux * i / n, z0 + uz * i / n)) return false;
  return true;
};

export function createRoam(ctx) {
  let cur = -1, places = [], R = null, acc = 0, moved = false;
  const heat = new Map(), key = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL);
  const warm = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(x + i * CELL, z + j * CELL); heat.set(k, (heat.get(k) || 0) + 1); } };
  // What the data says, kept to put back: SPOTS of every spot, the runners' marks of the herd in play.
  const data = BIG ? Object.values(SPOTS).flat().map((a) => [a, a.slice()]) : [];
  let marks = [];
  const restore = () => { for (const [a, v] of data) for (let i = 0; i < 3; i++) a[i] = v[i]; for (const [m, v] of marks) { m.x = v[0]; m.z = v[1]; } moved = false; };
  const clear = (p, x, z) => { for (const q of places) if (q !== p && Math.hypot(q.gx - x, q.gz - z) < (p.big && q.big ? p.r + q.r : 10)) return false; return true; };

  function aim(p) { // a new goal: the least visited of a handful of fair ones
    p.t = 20 + R() * 25;
    const h = HOMES[cur], seen = !!p.twin || p.kind === 'raptor' || R() < (p.big ? 0.8 : 0.6), far = R() < 0.12; let best = 1e9, bx = p.x, bz = p.z, found = 0;
    for (let k = 0; k < TRIES && found < 16; k++) {
      const an = R() * Math.PI * 2, d = (h.reach - 3) * Math.sqrt(R()), x = h.px + Math.cos(an) * d, z = h.pz + Math.sin(an) * d;
      if (!fair(cur, x, z) || !openPath(cur, p.x, p.z, x, z) || (k < TRIES / 2 && !clear(p, x, z)) || (seen && !(visible(cur, x, z) && visible(cur, x - 4, z) && visible(cur, x + 4, z) && visible(cur, (x + p.x) / 2, (z + p.z) / 2)))) continue;
      found++;
      const S = ISLANDS[cur].station, away = Math.hypot(x - S.x, z - S.z), score = (heat.get(key(x, z)) || 0) + R() - (far ? away * 0.5 : 0);
      if (score < best) { best = score; bx = x; bz = z; }
    }
    p.gx = bx; p.gz = bz;
  }
  // Horn and plate read the second spot's entry as their home on every later spot (beast-quads.js, mark): it follows along.
  const mirror = (p) => { if (cur > 1 && p.twin) { p.twin[0] = p.x; p.twin[1] = p.z; p.twin[2] = p.r; } };
  const put = (p) => { if (p.spot) { p.spot[0] = p.x; p.spot[1] = p.z; p.spot[2] = p.r; mirror(p); } else { p.mark.x = p.x; p.mark.z = p.z; } moved = true; };

  function reset(st) {
    if (!BIG) return;
    restore(); cur = st | 0; R = mulberry32(((ctx.seed | 0) * 31 + cur + 1) >>> 0); heat.clear(); places = []; acc = 0;
    for (const kind of Object.keys(SPOTS)) {
      const a = SPOTS[kind][cur]; if (!a) continue;
      places.push({ kind, spot: a, twin: kind === 'horn' || kind === 'plate' ? SPOTS[kind][1] : null, x: a[0], z: a[1], r: a[2] <= 8 ? Math.min(10, a[2] + 4) : a[2], big: true, gx: a[0], gz: a[1], t: visible(cur, a[0], a[1]) && visible(cur, a[0] - 4, a[1]) && visible(cur, a[0] + 4, a[1]) ? R() * 8 : 0, v: PACE[kind] || 0.7 });
    }
    const ms = ctx.api?.dinos?._dbg?.homes?.[cur]?.marks || [];
    marks = ms.map((m) => [m, [m.x, m.z]]);
    const runners = ctx.api?.dinos?._dbg?.runners;
    for (const [i, m] of ms.entries()) places.push({ kind: 'runner', runner: runners?.[i], wait: R() * 6, mark: m, x: m.x, z: m.z, r: m.r, big: false, gx: m.x, gz: m.z, t: R() * 8, v: PACE.runner });
  }
  function update(dt) {
    if (!BIG || !(dt > 0)) return;
    const st = ctx.station | 0; if (st !== cur) reset(st);
    const amount = ctx.tw?.('roaming') ?? 1; if (!(amount > 0)) { if (moved) reset(st); return; }
    const w = ctx.api?.dinos?._dbg?.world; if (w && (w.arrowOn || w.riding)) return; // nothing shifts under a flying arrow
    if (ctx.state === 'fly' || ctx.state === 'hatch') return;
    acc += Math.min(dt, 0.1); if (acc < TICK) return; acc -= TICK;
    for (const p of places) {
      p.t -= TICK * amount; if (p.t <= 0) aim(p);
      const dx = p.gx - p.x, dz = p.gz - p.z, d = Math.hypot(dx, dz);
      if (d > 0.3) { const s = Math.min(d, Math.min(1, p.v * amount) * TICK), x = p.x + dx / d * s, z = p.z + dz / d * s; if (noGo(x, z)) { p.gx = p.x; p.gz = p.z; p.t = 0; } else { p.x = x; p.z = z; put(p); } }
      // Runners think of walking only now and then: one that is resting far behind its place is sent after it.
      const r = p.runner; if (r && r.calm?.() && r.state !== 'walk' && (p.wait -= TICK) < 0 && Math.hypot(r.a.x - p.x, r.a.z - p.z) > 7) { p.wait = 4 + R() * 6; r.force('walk', 9, p.x, p.z); }
      warm(p.x, p.z);
    }
  }
  return { update, reset, get places() { return places; } };
}
