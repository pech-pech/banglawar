// Skyward fights, the pose engine (maker MOVES-BIG). A style file fills a zeroed target pose P, this adds what every beast shares
// (loser topples and lies dizzy, winner rears and roars, looks up at the shadow, ducks), then springs carry f.drive there:
// hips first, neck, jaw and tail late, so there is anticipation, overshoot and settle without keyframes.
// A beat this file does not know ('up', say) has an empty target: calling set with it gets a fighter home softly. clear() is at once.
// +x nose down (a tail goes up), +y turn left (a tail tip goes right), +z left side up.
import { clamp, smooth } from '../layout.js';
import { big } from './moves-big.js';
import { quad } from './moves-quad.js';
import { small } from './moves-small.js';
import { air } from './moves-air.js';

const STYLE = { rex: 'big', spino: 'big', horn: 'quad', plate: 'quad', longneck: 'quad', runner: 'small', raptor: 'small', flyer: 'air' };
export const styleOf = (kind) => STYLE[kind] || 'small';
const FILL = { big, quad, small, air };

const LEAD = 0.05; // the springs' delay: styles are shown the contact this much early, so the blow arrives at 0
// How each kind lies on its side, measured on its mesh so that flank, head and tail rest on the ground and the legs stick out from the belly:
// roll, how far the hips sink and slide (shares of hip height), neck [pitch, turn, tilt], head, tail [pitch, curve], upper and under leg [up, forward].
// Turns, tilts and the slide are for a beast on its left side; the other side is the mirror.
export const LIE = {
  rex: { roll: 1.05, slide: 0.66, drop: 0.73, neck: [0.1, 0.24, -0.01], head: [0.05, 0.11, 0.5], tail: [-0.09, -0.05], up: [0.41, 0.08], under: [0.11, 0.49] },
  spino: { roll: 1.28, slide: 0.8, drop: 0.68, neck: [0.05, 0.24, -0.01], head: [0, 0.22, 0.5], tail: [-0.07, -0.04], up: [0.45, 0.27], under: [0.08, -0.1] },
  horn: { roll: 1.05, slide: 0.85, drop: 0.59, neck: [-0.30, 0, 0], head: [-0.20, -0.01, 0.5], tail: [-0.02, -0.08], up: [0.26, -0.15], under: [0.11, -0.05] },
  plate: { roll: 1.12, slide: 0.74, drop: 0.65, neck: [0, 0.01, 0], head: [0, 0.01, 0.5], tail: [-0.02, -0.04], up: [0.27, 0.5], under: [0.13, 0.11] },
  raptor: { roll: 1.06, slide: 0.49, drop: 0.66, neck: [0.38, 0.27, -0.05], head: [0.06, 0.21, 0.5], tail: [-0.04, -0.08], up: [0.36, 0.5], under: [0.03, -0.14] },
  runner: { roll: 1.35, slide: 0.57, drop: 0.81, neck: [0.12, 0.29, -0.08], head: [0, 0.04, 0.5], tail: [-0.02, -0.02], up: [0.52, -0.04], under: [0.08, 0.22] },
  longneck: { roll: 1.3, slide: 0.69, drop: 0.72, neck: [0.06, 0.62, -0.15], head: [-0.02, 0.07, 0.5], tail: [-0.03, -0.01], up: [0.36, 0.44], under: [0.13, -0.4] },
};

/** Adds the lying pose to P: p = how far down (0..1), d = +1 onto its left side, -1 onto its right. */
export function lying(P, kind, H, necks, tails, d, p) {
  const L = LIE[kind] || LIE.rex, nn = necks.length;
  add(P, 'hips', 0, 0, -d * L.roll * p);
  P.hx += d * H * L.slide * p; P.hy -= H * L.drop * p;
  for (const n of necks) add(P, n, L.neck[0] * p / nn, d * L.neck[1] * p / nn, d * L.neck[2] * p / nn);
  add(P, 'head', L.head[0] * p, d * L.head[1] * p, d * L.head[2] * p);
  for (let i = 0; i < tails.length; i++) add(P, tails[i], L.tail[0] * p, d * L.tail[1] * p);
  for (const n of LEGS) {
    const l = (n[1] === 'L') !== (d > 0) ? L.up : L.under;
    foot(P, n, H * l[0] * p, H * (l[1] + (n[0] === 'F' ? 0.1 : 0)) * p);
  }
}
const BONES = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6', 'head', 'jaw', 'crest', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5',
  ...['L', 'R'].flatMap((n) => [1, 2, 3].map((i) => 'wing' + n + i)), ...['BL', 'BR'].flatMap((n) => [n + 'Up', n + 'Lo', n + 'Ft'])];
const LEGS = ['FL', 'FR', 'BL', 'BR'], FAST = 30, SLOW = 13; // rad/s (or m/s) a channel may move, in a blow and otherwise
// stiffness per bone: what is far from the hips follows later
const omega = (n) => n === 'hips' ? 12 : n === 'jaw' ? 18 : n === 'head' ? 8.5 : n.startsWith('tail') ? 7.5 - 0.6 * +n[4] : n.startsWith('neck') ? 10.5 - 0.5 * +n[4] : n.startsWith('wing') ? 14 : 10;

const add = (P, n, x, y = 0, z = 0) => { const b = P.bones[n]; if (b) { b[0] += x; b[1] += y; b[2] += z; } };
const foot = (P, n, up, fwd) => { const l = P.lift[n]; l[0] += up; l[1] += fwd; };

// one spring step of the first n numbers in x, their speed capped as a whole
function springs(x, v, to, n, w, cap, dt) {
  const sub = Math.ceil(dt * w / 0.4) || 1, h = dt / sub;
  for (let s = 0; s < sub; s++) {
    let m = 0;
    for (let i = 0; i < n; i++) { v[i] += (w * w * (to[i] - x[i]) - 1.4 * w * v[i]) * h; m += v[i] * v[i]; }
    const k = m > cap * cap ? cap / Math.sqrt(m) : 1;
    for (let i = 0; i < n; i++) { v[i] *= k; x[i] += v[i] * h; }
  }
}

export function createMoves(ctx) {
  const states = new WeakMap(), I = {}, X = [0, 0, 0], T = [0, 0, 0];

  const make = (f) => {
    const names = Object.keys(f.rig.B).filter((n) => n !== 'root'), P = { bones: {}, hx: 0, hy: 0, hz: 0, squash: 0, lift: {}, since: 9, sinceByMe: false, sinceN: 0 };
    for (const n of new Set([...BONES, ...names])) P.bones[n] = [0, 0, 0];
    for (const n of LEGS) P.lift[n] = [0, 0];
    return { P, names, necks: names.filter((n) => n.startsWith('neck')), tails: names.filter((n) => n.startsWith('tail')), H: f.rig.rest.hips?.y || (f.height || 2) / (f.scale || 1) * 0.6,
      v: Object.fromEntries(names.map((n) => [n, [0, 0, 0]])), hv: [0, 0, 0], sv: [0], lv: LEGS.map(() => [0, 0]), eye: f.drive.look?.clone?.() || null,
      t: 0, beat: '', prevC: 9, prevMe: false, prevN: 0, since: 9, hitMe: false, hitN: 0, fall: 0 };
  };

  // the moment of the last blow is kept here, so the recoil does not depend on when the director moves on to the next one
  const clock = (S, info, dt) => {
    const raw = Number.isFinite(info.contact) && (S.beat === 'clash' || S.beat === 'bluff') ? info.contact : 9, c = Math.abs(raw) < 1.2 ? raw - LEAD : raw;
    S.since += dt;
    if (S.prevC > 0 && S.prevC < 9 && (c <= 0 || S.prevC < dt * 2 + 0.02 && c > S.prevC + 0.1)) { S.since = c <= 0 && c > -0.2 ? -c : 0; S.hitMe = S.prevMe; S.hitN = S.prevN; }
    S.prevC = c; S.prevMe = !!info.byMe; S.prevN = info.n | 0;
    return c;
  };

  // ---------------------------------------------------------------- shared: the loser
  function loser(f, S, beat, u, info) {
    const P = S.P, t = S.t, style = styleOf(f.kind);
    if (!S.fall) { // topple away from the foe, decided once: +1 = onto its left side
      const o = info.foe?.pos, l = o && f.pos ? (o.x - f.pos.x) * Math.cos(f.yaw) - (o.z - f.pos.z) * Math.sin(f.yaw) : 0;
      S.fall = Math.abs(l) > 0.3 ? -Math.sign(l) : info.side ? 1 : -1;
    }
    const d = S.fall, end = beat === 'end';
    const reel = end ? smooth(0, 0.12, u) * (1 - smooth(0.22, 0.42, u)) : 0; // one last stagger the wrong way
    const q = end ? smooth(0.2, 0.62, u) : 1, p = q * q * (2 - q); // gravity: slow to start, quick to arrive
    const thud = end ? smooth(0.56, 0.64, u) * (1 - smooth(0.66, 0.84, u)) : 0;
    const dizzy = end ? smooth(0.65, 0.95, u) : 1, br = Math.sin(t * 2.1) * dizzy, roll = Math.sin(t * 1.3) * dizzy;
    const duck = beat === 'grab' ? smooth(0.2, 0.55, u) : 0; // the talons close
    if (style === 'air') { // no ground under it: it just goes limp and rolls
      add(P, 'hips', 0.25 * p, 0, -d * 0.7 * p);
      for (const n of S.necks) add(P, n, 0.6 * p / S.necks.length, d * 0.3 * p / S.necks.length);
      add(P, 'head', 0.35 * p, 0.12 * roll); add(P, 'jaw', 0.3 * p);
      for (const n of S.tails) add(P, n, -0.14 * p, 0.1 * roll);
      return;
    }
    const H = S.H, nn = S.necks.length;
    lying(P, f.kind, H, S.necks, S.tails, d, p);
    // on the way: the stagger, the thud; then dizzy: the chest heaves, the head lolls, a weak kick now and then
    add(P, 'hips', 0, 0, d * (0.2 * reel - 0.08 * thud)); P.hx -= d * H * 0.08 * reel; P.hy -= H * (0.1 * reel - 0.04 * thud);
    P.squash += -0.1 * thud + 0.045 * br;
    add(P, 'chest', 0.04 * br); add(P, 'spine2', 0.025 * br);
    for (const n of S.necks) add(P, n, 0.3 * reel / nn, d * 0.06 * roll / nn);
    add(P, 'head', -0.15 * thud + 0.03 * br, d * 0.08 * roll, 0.07 * Math.sin(t * 2.6) * dizzy);
    add(P, 'jaw', 0.2 * reel + 0.3 * thud + (0.18 + 0.07 * br) * p);
    for (let i = 0; i < S.tails.length; i++) add(P, S.tails[i], 0.1 * thud, d * 0.08 * reel + 0.02 * roll * (i + 1) / 2);
    const k = Math.max(0, Math.sin(t * 3.4)) * Math.max(0, Math.sin(t * 0.9)) * dizzy;
    for (const n of LEGS) if ((n[1] === 'L') !== (d > 0)) foot(P, n, H * 0.07 * k, H * 0.09 * k);
    if (duck) { P.squash -= 0.07 * duck; add(P, 'head', -0.3 * duck); add(P, 'jaw', 0.3 * duck); for (const n of S.necks) add(P, n, -0.3 * duck / nn); }
  }

  // Gets up in steps: head first, a shake, over onto the belly, then the push, forehand first.
  function riser(f, S, u) {
    const P = S.P, L = LIE[f.kind] || LIE.rex, H = S.H, nn = S.necks.length, d = S.fall || 1;
    if (styleOf(f.kind) === 'air') { lying(P, f.kind, 0, S.necks, S.tails, d, 1 - smooth(0, 1, u)); for (const n of LEGS) P.lift[n][0] = P.lift[n][1] = 0; return; }
    const n = 1 - smooth(0, 0.34, u), r = 1 - smooth(0.2, 0.6, u), low = 1 - smooth(0.56, 0.97, u), up = smooth(0.08, 0.34, u) * (1 - smooth(0.7, 1, u)), push = smooth(0.52, 0.72, u) * (1 - smooth(0.78, 1, u)), shake = smooth(0.28, 0.38, u) * (1 - smooth(0.5, 0.6, u)) * Math.sin(S.t * 17);
    add(P, 'hips', -0.13 * push, 0, -d * L.roll * r); P.hx += d * H * L.slide * r; P.hy -= H * (L.drop * r + Math.min(L.drop, 0.6) * (1 - r)) * low;
    for (const k of S.necks) add(P, k, (L.neck[0] * n - 0.25 * up + 0.3 * smooth(0.7, 1, u)) / nn, (d * L.neck[1] * n + 0.16 * shake) / nn, (d * L.neck[2] * n + d * 0.45 * L.roll * r * (1 - n)) / nn);
    add(P, 'head', L.head[0] * n + 0.05 * up, d * L.head[1] * n + 0.2 * shake, d * L.head[2] * n + 0.12 * shake); add(P, 'jaw', 0.16 * n + 0.18 * push);
    for (const k of S.tails) add(P, k, L.tail[0] * r - 0.03 * push, d * L.tail[1] * r);
    for (const k of LEGS) { const l = (k[1] === 'L') !== (d > 0) ? L.up : L.under; foot(P, k, H * l[0] * r, H * l[1] * r); }
  }
  // Walks off beaten: head and tail low, and every second step it goes down on the sore side. info.t = strides walked, u = getting over it.
  function limper(f, S, u, info) {
    const P = S.P, H = S.H, nn = S.necks.length, k = 1 - smooth(0, 1, u), d = S.fall || 1, h = Math.max(0, Math.sin(info.t * Math.PI * 2)) ** 2 * k, quadLow = styleOf(f.kind) === 'quad' && f.kind !== 'longneck' ? 0.2 : 0.42;
    P.hy -= H * (0.03 * k + 0.1 * h); add(P, 'hips', 0.05 * h, 0, -d * 0.13 * h); add(P, 'chest', 0, 0, d * 0.05 * h);
    for (const n of S.necks) add(P, n, (quadLow * k + 0.14 * h) / nn, 0, d * 0.06 * h / nn); add(P, 'head', -0.06 * k + 0.08 * h); add(P, 'jaw', 0.1 * k);
    for (const n of S.tails) add(P, n, -0.05 * k, d * 0.02 * h);
  }

  // ---------------------------------------------------------------- shared: the winner
  function winner(f, S, beat, u, info) {
    const P = S.P, t = S.t, air = styleOf(f.kind) === 'air', H = air ? 0 : S.H, nn = S.necks.length;
    let rear = 0, roar = 0, look = 0, duck = 0, pant = 0;
    if (beat === 'end') { // gathers itself low, then up and roars, settles before the end
      const load = smooth(0, 0.16, u) * (1 - smooth(0.2, 0.34, u));
      P.hy -= 0.1 * H * load; add(P, 'hips', 0.1 * load); for (const n of S.necks) add(P, n, 0.3 * load / nn); add(P, 'head', 0.1 * load);
      rear = smooth(0.2, 0.38, u) * (1 - smooth(0.78, 0.98, u)); roar = smooth(0.28, 0.4, u) * (1 - smooth(0.76, 0.9, u));
    } else if (beat === 'exit') { rear = smooth(0.1, 0.45, u) * (1 - smooth(0.9, 1, u)); roar = smooth(0.25, 0.5, u) * (1 - smooth(0.82, 0.96, u)); }
    else if (beat === 'down') pant = 1;
    else if (beat === 'omen') { look = smooth(0.1, 0.6, u); pant = 1 - look; }
    else if (beat === 'dive') { look = 1 - smooth(0.7, 1, u); duck = 0.7 * smooth(0.75, 1, u); }
    else if (beat === 'grab') duck = 0.7 + 0.3 * smooth(0, 0.3, u);
    else if (beat === 'lift') { duck = 1 - smooth(0.1, 0.45, u); look = 0.8 * smooth(0.25, 0.6, u); }
    else if (beat === 'fling') look = 0.45;
    if (f.kind === 'horn' || f.kind === 'plate') { rear *= 0.25; roar *= 0.4; } // its own flourish adds to this: the nose stays short of the sky
    const shake = roar * Math.sin(t * 27), br = Math.sin(t * 4.2) * pant;
    add(P, 'hips', (f.kind === 'longneck' ? -0.16 : -0.24) * rear, 0.03 * shake);
    P.hy += 0.03 * H * rear; P.hz -= 0.05 * H * rear;
    add(P, 'chest', -0.1 * rear + 0.035 * br);
    for (const n of S.necks) add(P, n, (-0.5 * rear - 0.55 * look + 0.45 * duck) / nn, 0.06 * shake / nn);
    add(P, 'head', -0.32 * roar - 0.4 * look - 0.3 * duck + 0.02 * br, 0.14 * roar * Math.sin(t * 2.4), 0.04 * shake);
    add(P, 'jaw', 0.68 * roar * (1 + 0.06 * shake) + 0.12 * duck + 0.1 * pant * (1 + br));
    for (let i = 0; i < S.tails.length; i++) add(P, S.tails[i], 0.1 * rear - 0.07 * duck, Math.sin(t * 5 - i * 0.8) * (0.05 + 0.03 * i) * roar);
    P.squash += 0.04 * roar - 0.08 * duck + 0.012 * br;
    P.hy -= 0.2 * H * duck; if (!air) add(P, 'hips', 0.08 * duck);
  }

  function gaze(f, S, beat, info, dt) {
    const d = f.drive, foe = info.foe;
    let g = 0;
    if (foe?.pos) {
      const up = beat === 'omen' || beat === 'dive';
      if (beat === 'notice' || beat === 'bluff' || beat === 'clash') g = 0.9;
      else if (beat === 'end') g = info.winner ? 0.3 : 0;
      else if (beat === 'down') g = info.winner ? 0.8 : 0;
      else if (up || beat === 'lift' || beat === 'fling') g = info.winner ? 1 : 0;
      if (g && d.look) {
        const p = !up && foe.bone && S.eye ? foe.bone('head', S.eye) || foe.pos : foe.pos;
        d.look.set(p.x, up ? p.y + 25 : p === foe.pos && !foe.air ? p.y + (foe.height || 2) * 0.6 : p.y, p.z);
      }
    }
    d.gaze += (g - d.gaze) * Math.min(1, dt * 6);
  }

  return {
    set(f, beat, u, info) {
      const d = f.drive; let S = states.get(f); if (!S) states.set(f, S = make(f));
      const P = S.P, dt = Math.min(0.1, info.dt ?? ctx.dt ?? 1 / 60);
      const enter = S.beat !== beat; S.beat = beat; S.t += dt;
      if (enter && (beat === 'notice' || beat === 'bluff')) S.fall = 0;
      for (const n in P.bones) { const b = P.bones[n]; b[0] = b[1] = b[2] = 0; }
      for (const n in P.lift) P.lift[n][0] = P.lift[n][1] = 0;
      P.hx = P.hy = P.hz = P.squash = 0;
      const c = clock(S, info, dt); P.since = S.since; P.sinceByMe = S.hitMe; P.sinceN = S.hitN;
      const carried = !!d.carried; // the pterosaur has it: only let go of everything
      if (!carried) {
        Object.assign(I, info); I.contact = c;
        FILL[styleOf(f.kind)](f, beat, u, I, P);
        if (beat === 'rise') riser(f, S, u); else if (beat === 'limp') limper(f, S, u, info);
        else if (info.winner) winner(f, S, beat, u, info);
        else if (beat === 'end' || beat === 'down' || beat === 'omen' || beat === 'dive' || beat === 'grab' || beat === 'lift' || beat === 'fling') loser(f, S, beat, u, info);
        if (enter && f.rig.startPulse) { // the glow (and a spino's sail) flares
          if (beat === 'bluff') f.rig.startPulse(0.8, 2, 1.6); else if (beat === 'end' && info.winner) f.rig.startPulse(1, 2, 2);
        }
      }
      const blow = Math.abs(c) < 0.28 || S.since < 0.22, cap = blow ? FAST : SLOW;
      for (const n of S.names) springs(d.pose[n] || (d.pose[n] = [0, 0, 0]), S.v[n], P.bones[n], 3, blow || carried ? Math.max(30, omega(n)) : omega(n), cap, dt);
      X[0] = d.hx; X[1] = d.hy; X[2] = d.hz; T[0] = P.hx; T[1] = P.hy; T[2] = P.hz;
      springs(X, S.hv, T, 3, blow ? 32 : carried ? 16 : 11, cap, dt); d.hx = X[0]; d.hy = X[1]; d.hz = X[2];
      X[0] = d.squash; T[0] = clamp(P.squash, -0.2, 0.2); springs(X, S.sv, T, 1, 16, 3, dt); d.squash = clamp(X[0], -0.2, 0.2);
      for (let i = 0; i < 4; i++) {
        const x = d.lift[LEGS[i]] || (d.lift[LEGS[i]] = [0, 0]);
        springs(x, S.lv[i], P.lift[LEGS[i]], 2, blow ? 30 : 13, cap, dt);
        if (x[0] < 0) x[0] = 0; // a foot never goes into the ground
      }
      d.k += (1 - d.k) * Math.min(1, dt * 14);
      gaze(f, S, beat, info, dt);
    },
    clear(f) { // only what set() writes: steering and carrying belong to others
      states.delete(f); const d = f.drive; d.k = d.hx = d.hy = d.hz = d.squash = d.gaze = 0;
      for (const n in d.pose) d.pose[n].fill(0); for (const n in d.lift) d.lift[n].fill(0);
    },
  };
}
