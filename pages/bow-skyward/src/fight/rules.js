// Who may fight whom, who wins, how long it takes. Pure data and maths (no three, runs in node). Owner: RULES.
export const BEATS = ['notice', 'bluff', 'clash', 'end'];
const DEF = { notice: 0.9, bluff: 1.7, clash: 2.4, end: 1 }, TW = { notice: 'tNotice', bluff: 'tBluff', clash: 'tClash', end: 'tEnd' };

export const sizeOf = (f) => f.height;
/** Chance that the first one wins: size to the power k (k = 0 is a coin toss). */
export const chance = (sizeA, sizeB, k) => { const r = (sizeB / sizeA) ** k; return 1 / (1 + r); };
export const pickWinner = (sizeA, sizeB, k, r01) => (r01 < chance(sizeA, sizeB, k) ? 0 : 1);

/** Centre distance within both bodies plus the range; two flyers measure in 3D. */
export function inRange(a, b, range) {
  const p = a.pos, q = b.pos, dy = a.air && b.air ? p.y - q.y : 0, dx = p.x - q.x, dz = p.z - q.z, r = a.body + b.body + range;
  return dx * dx + dy * dy + dz * dz <= r * r;
}
const busy = (f) => !!(f.ghost || f.rig?.ghost || f.drive?.on || f.drive?.carried || f.alive?.() === false || f.free?.() === false);
/** Different kinds (no fight inside a pack; flyers may), air with air only, and both of them idle. */
export function canFight(a, b) {
  if (a === b || !!a.air !== !!b.air || (a.kind === b.kind && !a.air)) return false;
  return !busy(a) && !busy(b);
}

/** Beat lengths in seconds. tw = the Tweak reader (name -> value); a missing one takes the default. */
export function beatTimes(tw, out = {}) {
  const get = (n, d) => { const v = typeof tw === 'function' ? tw(n) : tw?.[n]; return Number.isFinite(v) && v > 0 ? v : d; }, pace = get('fightPace', 1);
  out.total = 0;
  for (const b of BEATS) out.total += out[b] = get(TW[b], DEF[b]) * pace;
  return out;
}

/** One seed for one fight: the same game, visit and count give the same fight. */
export function fightSeed(seed, visit, n) {
  let h = Math.imul((seed | 0) ^ 0x46a9, 73856093) ^ Math.imul((visit | 0) + 1, 19349663) ^ Math.imul((n | 0) + 1, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}
