// Where the two fighters want to be, at every moment of the fight, and how to steer them there. No three, runs in node. Owner: RULES.
// The whole fight is one line s = 0..4 (a beat each). A pair is: meeting point, axis angle, centre distance, and each one's turn away from facing the foe.
// Each of these is its own key track with eased segments, so nothing jumps and the distance between the two is exactly what the track says.
import { mulberry32, clamp, lerp, smooth, TAU } from '../layout.js';
import { BEATS } from './rules.js';

// Measured on the models at scale 1, metres from the root: nose ahead, tail behind, weapon reach, where a blow from the front lands, half width. turn rad/s, v m/s.
const K = {
  longneck: { nose: 7.3, tail: 12.7, reach: 7.3, front: 3.5, side: 1.6, turn: 0.35, v: 2 },
  rex: { nose: 4.9, tail: 6, reach: 4.9, front: 2.6, side: 1.3, turn: 0.9, v: 3.2 },
  spino: { nose: 5.4, tail: 6.6, reach: 5.4, front: 2.8, side: 1.2, turn: 0.9, v: 3 },
  horn: { nose: 3.3, tail: 3.6, reach: 3.3, front: 2.2, side: 1.2, turn: 1.1, v: 3.5 },
  plate: { nose: 3.6, tail: 5.2, reach: 3.9, front: 2.2, side: 1.3, turn: 1.1, v: 3, flank: 1.5 }, // fights with its tail: stands side-on
  raptor: { nose: 1.35, tail: 2.1, reach: 1.5, front: 0.7, side: 0.4, turn: 5, v: 8 },
  runner: { nose: 1, tail: 1.9, reach: 1.1, front: 0.5, side: 0.3, turn: 5, v: 8 },
  flyer: { nose: 3.2, tail: 2, reach: 3.2, front: 1.4, side: 1.6, turn: 3, v: 9 },
};
const STYLE = { big: K.rex, quad: K.horn, small: K.raptor, air: K.flyer };
const NOMINAL = [0.9, 1.7, 2.4, 1]; // beat seconds that speeds are reckoned with
const wrap = (a) => a - TAU * Math.round(a / TAU);
const spec = (f) => K[f.kind] || STYLE[f.style] || K.horn;
/** Turn limit of one fighter, rad/s. */
export const turnRate = (f) => spec(f).turn;

function side(f) {
  const k = spec(f), len = f.len || k.nose + k.tail, m = clamp(len / (k.nose + k.tail), 0.5, 1.6), p = f.pos || f;
  return { x: f.x ?? p.x, z: f.z ?? p.z, y: f.y ?? f.pos?.y ?? 0, yaw: f.yaw || 0, body: f.body || k.side * m, height: f.height || 2 * m, len,
    reach: k.reach * m, nose: k.nose * m, front: (k.flank ? k.side : k.front) * m, turn: k.turn, v: k.v, flank: k.flank || 0 };
}
// key track: [s0, v0, s1, v1, ...] with rising s; eased between keys, held outside
function val(k, s) {
  let i = 0; const n = k.length;
  if (s <= k[0]) return k[1];
  while (i + 2 < n && k[i + 2] <= s) i += 2;
  if (i + 2 >= n) return k[n - 1];
  return lerp(k[i + 1], k[i + 3], smooth(k[i], k[i + 2], s));
}
function pos(P, s, i, o) {
  const th = val(P.th, s), D = val(P.D, s), m = i ? D * (1 - P.w) : -D * P.w;
  o.x = val(P.X, s) + Math.sin(th) * m; o.z = val(P.Z, s) + Math.cos(th) * m;
  return o;
}
const p0 = { x: 0, z: 0 }, p1 = { x: 0, z: 0 };

/** A, B: {x, z, yaw, body, len, height, kind, style} (or pos instead of x, z; y for flyers). winner 0|1. */
export function plan(A, B, winner, seed) {
  const r = mulberry32(seed >>> 0), S = [side(A), side(B)], [a, b] = S, win = winner ? 1 : 0, air = A.style === 'air' || !!A.air;
  const dx = b.x - a.x, dz = b.z - a.z, D0 = Math.hypot(dx, dz), th0 = D0 > 0.01 ? Math.atan2(dx, dz) : a.yaw;
  // mixed sizes: the big one stays and turns, the nimble small one does the running; otherwise both move, the longer one less
  const small = a.len < b.len ? 0 : 1, mixed = S[1 - small].len > 1.8 * S[small].len && S[small].v > 5;
  const w = mixed ? (small ? 0 : 1) : clamp(b.len * b.len / (a.len * a.len + b.len * b.len), 0.3, 0.7); // share of the distance that side 0 covers
  const bodies = a.body + b.body + 0.05, far = [0, 1].map((i) => Math.max(S[i].reach + S[1 - i].front, bodies));
  const touch = far.map((d) => Math.min(d, Math.min(far[0], far[1]) + 1.4)); // a long weapon also lands closer in, so the other one has no great way to run between blows
  const stand = clamp(a.nose + b.nose + 0.3, Math.max(touch[0], touch[1]) + 1, Math.max(touch[0], touch[1]) + 2.2); // noses apart where that leaves a short charge
  const slow = Math.min(a.turn, b.turn), runner = mixed ? S[small] : a.v < b.v ? a : b, radius = stand * (mixed ? 1 : Math.max(w, 1 - w));
  const dir = r() < 0.5 ? -1 : 1, circle = dir * Math.min(Math.PI, runner.v * 0.55 * NOMINAL[1] / radius, slow * NOMINAL[1] * 0.8);
  const first = r() < 0.5 ? win : 1 - win, by = [first, 1 - first, win]; // the last blow decides
  const tc = [0.25 + r() * 0.02, 0.57 + r() * 0.02, 0.89 + r() * 0.02];
  const D = [0, D0, 1, D0 + clamp(stand - D0, -2, 2), 1.6, stand], th = [0, th0, 1, th0, 2, th0 + circle];
  let ang = th0 + circle;
  const back = (k) => (S[by[k]].len < 5 ? 0.9 : 0.7); // room for the charge
  D.push(2 + tc[0] - 0.15, touch[by[0]] + back(0), 2 + tc[0], touch[by[0]]);
  for (let k = 0; k < 2; k++) { // apart, then in for the next blow: each way gets time by how far it is
    const d = touch[by[k]], next = touch[by[k + 1]], out = Math.max(d, next) + back(k + 1), share = clamp((out - d) / (2 * out - d - next), 0.35, 0.65);
    D.push(2 + tc[k] + (tc[k + 1] - tc[k]) * share, out, 2 + tc[k + 1], next);
    const hop = mixed ? Math.min(1.2, slow * 0.7, runner.v * 0.25 / radius) : Math.min(0.2, slow * 0.3); // dart round, or give a little ground
    th.push(2 + tc[k] + 0.04, ang, 2 + tc[k + 1] - 0.04, ang += dir * hop);
  }
  const last = touch[by[2]];
  D.push(3, last, 3.6, last + 1.2);
  const offs = S.map((q, i) => {
    const from = wrap(q.yaw - (th0 + i * Math.PI)), hold = q.flank ? dir * q.flank : dir * (mixed ? 0 : 0.25);
    const off = [0, from, 1, q.flank ? hold * 0.5 : 0, 2, hold, 2.15, q.flank ? hold : 0, 3, q.flank ? hold : 0];
    off.push(3.7, i === win ? 0 : off[off.length - 1]);
    return off;
  });
  const cx = a.x + dx * w, cz = a.z + dz * w, cy = (a.y + b.y) / 2;
  const P = { winner: win, air, w, S, D, th, off: offs, by, tc, touch, cx, cz, cy, x0: cx, z0: cz, X: [0, cx, 1, cx, 2, cx], Z: [0, cz, 1, cz, 2, cz], Y: null, list: [] };
  if (air) P.Y = S.map((q, i) => {
    const y = [0, q.y, 1, lerp(q.y, cy, 0.6), 2, cy];
    for (let k = 0; k < 3; k++) { const hi = by[k] === i; y.push(2 + tc[k] - 0.15, cy + (hi ? 1.2 : -0.2), 2 + tc[k], cy + (hi ? 0.5 : 0)); }
    y.push(3, cy, 4, cy + (i === win ? 2 : -3));
    return y;
  });
  for (let k = 0; k < 3; k++) P.list.push({ t: tc[k], by: by[k], x: 0, y: 0, z: 0, big: k === 2 ? 1 : 0.4 + r() * 0.3 });
  blows(P);
  return P;
}
// where each blow lands: from the attacker towards the target, as far as the weapon reaches
function blows(P) {
  for (const c of P.list) {
    const s = 2 + c.t, i = c.by, me = P.S[i], foe = P.S[1 - i]; pos(P, s, i, p0); pos(P, s, 1 - i, p1);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, d = Math.hypot(dx, dz) || 1, m = Math.max(0, Math.min(me.reach, d - 0.5 * foe.front)) / d;
    c.x = p0.x + dx * m - P.cx; c.z = p0.z + dz * m - P.cz; c.y = P.air ? val(P.Y[1 - i], s) - P.cy : foe.height * 0.55;
  }
}
export const contacts = (P) => P.list;

/** Wanted place and heading of one side. beat = name or 0..3, u = 0..1. out = {x, z, yaw, v, lookX, lookY, lookZ} (+ y for flyers). */
export function at(P, beat, u, sideNo, out) {
  const n = typeof beat === 'number' ? beat : BEATS.indexOf(beat), s = n + clamp(u, 0, 1), i = sideNo ? 1 : 0, foe = P.S[1 - i];
  pos(P, s, i, out);
  out.yaw = wrap(val(P.th, s) + i * Math.PI + val(P.off[i], s));
  const s0 = Math.max(0, s - 0.004), s1 = Math.min(4, s + 0.004); pos(P, s0, i, p0); pos(P, s1, i, p1);
  out.v = ((p1.x - p0.x) * Math.sin(out.yaw) + (p1.z - p0.z) * Math.cos(out.yaw)) / ((s1 - s0) * NOMINAL[Math.min(n, 3)]);
  pos(P, s, 1 - i, p1); out.lookX = p1.x; out.lookZ = p1.z;
  if (P.air) out.y = val(P.Y[i], s);
  out.lookY = (P.air ? val(P.Y[1 - i], s) : foe.y) + foe.height * 0.7;
  return out;
}

const seen = new WeakMap(); // the last wish of each fighter: its own motion is fed forward, so the beast does not trail behind
/** Writes drive.v / turn / sx / sz so that f (live pos, yaw) goes where `want` says, inside what its size can do. */
export function steer(f, want, dt) {
  const d = f.drive, k = spec(f);
  if (!(dt > 0)) { d.v = d.turn = d.sx = d.sz = 0; return; }
  let m = seen.get(f); if (!m) seen.set(f, m = { x: Infinity, z: Infinity, yaw: 0, px: 0, pz: 0, sx: 0, sz: 0 });
  const fresh = !(Math.hypot(want.x - m.x, want.z - m.z) < 0.6); // first step of a fight
  const vx = (fresh ? 0 : (want.x - m.x) / dt) + 4 * (want.x - f.pos.x), vz = (fresh ? 0 : (want.z - m.z) / dt) + 4 * (want.z - f.pos.z);
  const top = k.v * 1.6, q = Math.min(1, top / (Math.hypot(vx, vz) || 1)), hx = Math.sin(f.yaw), hz = Math.cos(f.yaw);
  d.v = clamp((vx * hx + vz * hz) * q, -1, top); // what forward walking cannot do, the shove does (quick side steps)
  // the beast picks up speed in its own time: the shove makes up what it has not reached yet, read from how it really moved
  const got = fresh ? d.v : clamp(((f.pos.x - m.px) / dt - m.sx) * hx + ((f.pos.z - m.pz) / dt - m.sz) * hz, -1, top);
  d.sx = vx * q - hx * got; d.sz = vz * q - hz * got; m.px = f.pos.x; m.pz = f.pos.z; m.sx = d.sx; m.sz = d.sz;
  d.turn = clamp((fresh ? 0 : wrap(want.yaw - m.yaw) / dt) + 4 * wrap(want.yaw - f.yaw), -k.turn, k.turn);
  m.x = want.x; m.z = want.z; m.yaw = want.yaw;
}

const tmp = { x: 0, z: 0 };
function moveTo(P, dx, dz) {
  P.cx = P.x0 + dx; P.cz = P.z0 + dz;
  P.X[3] = P.x0 + 0.4 * dx; P.X[5] = P.cx; P.Z[3] = P.z0 + 0.4 * dz; P.Z[5] = P.cz;
}
function fits(P, stand) {
  for (let n = 20; n <= 80; n++) for (let i = 0; i < 2; i++) { pos(P, n / 20, i, tmp); if (!stand(tmp.x, tmp.z, i)) return false; } // from the end of notice on: the start is where they already are
  return true;
}
/** Shifts the meeting point (6 m at most) until both may stand everywhere they will go. Returns the plan, or null = no fight here. */
export function place(P, stand) {
  for (let ring = 0; ring <= 4; ring++) for (let j = 0; j < (ring ? 12 : 1); j++) {
    const a = j / 12 * TAU, r = ring * 1.5; moveTo(P, Math.sin(a) * r, Math.cos(a) * r);
    if (fits(P, stand)) { blows(P); return P; }
  }
  moveTo(P, 0, 0);
  return null;
}
