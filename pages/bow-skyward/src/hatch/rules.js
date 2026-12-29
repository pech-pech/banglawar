// Skyward hatch rules (owner RULES). Pure data and maths: no three, no DOM, runs in node.
import { ISLANDS, ISLETS, LAKE, RIVER, FALLS, clamp, smooth, mulberry32, noise2, edgeT, groundY, islandAt, rimZ, BIG, poolAt, noGo, inArch } from './../layout.js';

export const KINDS8 = ['longneck', 'runner', 'flyer', 'horn', 'plate', 'rex', 'raptor', 'spino'];
const art = (base, mark, glow, marks, call, born) => ({ base, mark, glow, marks, call, born });
// glow is linear rgb. call = the mini's voice, born = the call of the full dinosaur.
export const ART = {
  longneck: art('#5fa8a0', '#1d4f5c', [0.12, 1.05, 0.95], 'rings', 'song', 'song'),
  runner: art('#e9a25a', '#5a2a1c', [1.3, 0.62, 0.14], 'dashes', 'trill', 'trill'),
  flyer: art('#b58ae0', '#3a1f5e', [1.0, 0.28, 1.1], 'feather', 'caw', 'caw'),
  horn: art('#b9c25a', '#3c4a1c', [0.85, 1.1, 0.16], 'spots', 'bellow', 'bellow'),
  plate: art('#d98a4a', '#5a2430', [1.0, 0.52, 0.05], 'diamonds', 'rumble', 'rumble'),
  rex: art('#c9573f', '#3f1418', [1.5, 0.42, 0.08], 'claws', 'roar', 'roar'),
  raptor: art('#5ed0b8', '#0c2438', [1.5, 0.5, 0.08], 'stripes', 'screech', 'screech'),
  spino: art('#4f7fd0', '#14224f', [0.04, 0.36, 1.35], 'waves', 'hiss', 'hiss'),
};

/* ---------- eggs ---------- */
// Eggs come in bags of 8. A kind may sit at most 4 places later than in the bag before, so it is never more
// than 12 eggs away from its last turn; the first of a bag is never the last of the bag before.
const chains = new Map();
function chainOf(seed, n) {
  let c = chains.get(seed);
  if (!c) { if (chains.size > 64) chains.clear(); chains.set(seed, c = { r: mulberry32((Math.imul(seed | 0, 73856093) ^ 0x6e67) >>> 0), list: [] }); }
  while (c.list.length <= n) {
    const prev = c.list.length ? c.list.slice(-8) : null, rest = prev ? prev.slice() : KINDS8.slice();
    for (let q = 0; q < 8; q++) {
      let k = prev && q >= 4 ? rest.indexOf(prev[q - 4]) : -1; // its last chance
      if (k < 0) do k = Math.floor(c.r() * rest.length); while (q === 0 && (prev ? rest[k] === prev[7] : rest[k] === 'flyer')); // the very first egg is a walker: the first shot at the lawn shows one standing there
      c.list.push(rest.splice(k, 1)[0]);
    }
  }
  return c.list;
}
export function eggKind(seed, n) { const i = Math.max(0, n | 0); return chainOf(seed | 0, i)[i]; }
export function eggLook(seed, n) { return Math.floor(mulberry32((Math.imul(seed | 0, 19349663) ^ Math.imul((n | 0) + 1, 83492791)) >>> 0)() * 3); }

export function sizeScale(size, step = 1.35) {
  if (!(size >= 1)) return 1;
  if (size < 2) return step;
  return Math.abs(step - 1.35) < 1e-6 ? 1.8 : step * step;
}
export function capFor(tier, tweak = 0) { return tweak > 0 ? Math.round(tweak) : tier >= 2 ? 40 : tier >= 1 ? 24 : 12; }

/* ---------- where the arrow lands ---------- */
// Water depth a full-grown body of this kind stands in without going over its knees, metres. // admin default
export const KNEE = { longneck: 1.4, runner: 0.35, flyer: 0.3, horn: 0.5, plate: 0.45, rex: 0.8, raptor: 0.3, spino: 0.9 };
export const KEEP_STATION = 5, KEEP_BEACON = 4;
const LIP = rimZ();
const inRiver = (x, z) => z > RIVER.z0 - 4 && Math.abs(x - RIVER.x) < RIVER.half + 1.4;
export function waterDepth(x, z, g = groundY(x, z)) { // same water as play.solidAt
  if (BIG) { const p = g == null ? null : poolAt(x, z); return p && p.kind !== 'ice' ? 99 : 0; } // ice carries; river and lava are no place to land
  const I = islandAt(x, z); if (!I || I.id !== 1 || g == null) return 0;
  if (g < LAKE.y && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return LAKE.y - g;
  return g < FALLS.topY && inRiver(x, z) ? FALLS.topY - g : 0;
}
// New lands: room for a whole body, not only its middle point: no drop beside it, no arch foot through it.
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
export function cramped(x, z, g = groundY(x, z)) {
  if (g === null) return true;
  for (const [c, s] of AROUND) { const h = groundY(x + c * 1.8, z + s * 1.8); if (h === null || g - h > 1.2) return true; } // a ledge within reach of its feet
  for (let k = -1; k < 8; k += 2) { const px = k < 0 ? x : x + AROUND[k][0] * 1.5, pz = k < 0 ? z : z + AROUND[k][1] * 1.5; if (inArch(px, g + 0.6, pz) || inArch(px, g + 1.8, pz) || inArch(px, g + 3, pz)) return true; }
  return false;
}
/** flat-ish top of a small floating rock (same maths as terrain.isletY, which node cannot load) */
export function isletTop(i, x, z) { const I = ISLETS[i], d = Math.hypot(x - I.x, z - I.z) / I.r; return I.y + 0.35 * noise2(x * 0.3 + 5, z * 0.3) * smooth(0.12, 0.5, d) - 1.6 * smooth(0.6, 1.1, d) ** 2; }

const miss = pos => ({ land: false, x: pos.x, y: pos.y, z: pos.z, islet: -1, wade: false });
function fits(I, x, z, knee, rim) {
  if (islandAt(x, z) !== I || edgeT(I, x, z) > rim) return false;
  for (const S of ISLANDS) if (S.land === I.land && (Math.hypot(x - S.station.x, z - S.station.z) < KEEP_STATION || Math.hypot(x - S.beacon.x, z - S.beacon.z) < KEEP_BEACON)) return false; // every spot and beacon on this land
  return waterDepth(x, z) <= knee && !(BIG && (noGo(x, z) || cramped(x, z)));
}
// The nearest point to (x, z) that fits: rings of 0.5 m, the first hit on a ring, then slid back towards the start.
function nearest(I, x, z, knee, rim) {
  if (fits(I, x, z, knee, rim)) return { x, z };
  for (let r = 0.5; r <= 70; r += 0.5) {
    const n = Math.min(128, Math.max(16, Math.ceil(r * 8)));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      if (!fits(I, x + c * r, z + s * r, knee, rim)) continue;
      let q = r; while (q > r - 0.45 && fits(I, x + c * (q - 0.05), z + s * (q - 0.05), knee, rim)) q -= 0.05;
      return { x: x + c * q, z: z + s * q };
    }
  }
  return null;
}
const TOP = 1.0; // a hit this far under the top surface came from the side or from below
export function landing(surface, pos, kind) {
  if (surface !== 'ground' && surface !== 'water' && surface !== 'rock' && surface !== 'ice' && surface !== 'lava') return miss(pos);
  const I = islandAt(pos.x, pos.z);
  if (I) {
    const g = groundY(pos.x, pos.z), wet = surface === 'water';
    if (g - pos.y > TOP || (wet && !BIG && pos.z > LIP)) return miss(pos); // cliff, underside, the falls
    const p = nearest(I, pos.x, pos.z, KNEE[kind] ?? 0.4, surface === 'ground' || surface === 'ice' ? 0.93 : 0.92); // admin default: never on the sagging lip
    if (!p) return miss(pos);
    const y = groundY(p.x, p.z);
    return { land: true, x: p.x, y, z: p.z, islet: -1, wade: waterDepth(p.x, p.z, y) > 0.05 };
  }
  for (let i = 0; i < ISLETS.length; i++) {
    const s = ISLETS[i], d = Math.hypot(pos.x - s.x, pos.z - s.z);
    if (d > s.r || pos.y > s.y + 0.5 || pos.y < isletTop(i, pos.x, pos.z) - TOP || s.y - pos.y > TOP) continue;
    const q = d > 0 ? Math.min(1, s.r * 0.72 / d) : 1, x = s.x + (pos.x - s.x) * q, z = s.z + (pos.z - s.z) * q;
    return { land: true, x, y: isletTop(i, x, z), z, islet: i, wade: false };
  }
  return miss(pos);
}

/* ---------- oldest first ---------- */
export function createQueue({ cap = 40 } = {}) {
  const ids = []; let max = Math.max(1, cap | 0);
  const trim = () => (ids.length > max ? ids.splice(0, ids.length - max) : []);
  return {
    add(id) { if (!ids.includes(id)) ids.push(id); return trim(); },
    remove(id) { const i = ids.indexOf(id); if (i >= 0) ids.splice(i, 1); return i >= 0; },
    setCap(n, room = Infinity) { max = Math.max(1, n | 0, ids.length - Math.max(0, room)); return trim(); }, // room: at most so many leave now, ask again for the rest
    get count() { return ids.length; },
    oldest() { return ids.length ? ids[0] : null; },
  };
}

// Feed it real frame times. True = take one dinosaur out now. Slow = more than half of the frames of the last 2 s are over the limit (the median): a hitch never counts.
// watch() is what the game calls: picture quality goes down first, dinosaurs only when that is not enough (lowest rung of the governor) or the player set the quality by hand.
export function slowMeter({ limit = 20, hold = 2000, every = 400, floor = 6, settle = 4000 } = {}) {
  const N = 2048, ring = new Float32Array(N); let head = 0, len = 0, sum = 0, slow = 0, wait = 0, max = limit, quiet = 0, rung = -2, tier = -1;
  const reset = () => { head = len = 0; sum = slow = wait = 0; quiet = settle; };
  const shift = () => { const o = ring[head]; sum -= o; if (o > max) slow--; head = (head + 1) % N; len--; };
  const setLimit = (ms) => { if (ms === max) return; max = ms; slow = 0; for (let i = 0; i < len; i++) if (ring[(head + i) % N] > max) slow++; };
  function tick(ms, count) {
    if (!(ms > 0)) return false;
    if (len === N) shift();
    const at = (head + len) % N; ring[at] = clamp(ms, 0, 250); len++; sum += ring[at]; if (ring[at] > max) slow++;
    while (len > 1 && sum - ring[head] >= hold) shift();
    if (sum < hold || slow * 2 <= len) { wait = 0; return false; }
    wait -= ring[at];
    if (wait > 0 || !(count > floor)) return false;
    wait = every; return true;
  }
  return {
    reset, setLimit, tick,
    /** gov = the engine's quality governor { auto, i, targetMs }. Starts over after a pause, a hidden tab or any change of quality; the governor then needs up to 3.5 s to see a 30 fps screen for what it is. */
    watch(ms, count, gov, t) {
      const i = gov && gov.auto ? gov.i : -1;
      if (i !== rung || t !== tier) { rung = i; tier = t; reset(); }
      if (!(ms > 0)) return false;
      if (ms > 1000) { reset(); return false; }
      if (i > 0) return false;
      if (quiet > 0) { quiet -= ms; return false; }
      setLimit(Math.max(i < 0 ? 35 : 20, ((gov && gov.targetMs) || 0) * 1.25)); // by hand nobody looks for a 30 fps screen: a steady 30 is fine there // admin default
      return tick(ms, count);
    },
  };
}
