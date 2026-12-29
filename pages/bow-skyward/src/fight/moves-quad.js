// Fight moves of the four-legged ones (maker MOVES-QUAD): horn-face charge and lock, plate-back tail swing, long-neck neck swing and stomp.
// Fills the zeroed target pose P only; moves.js runs the springs. Everything hangs on info.contact, so the blow lands at 0 exactly.
// +x nose down (a tail goes up), +y turn left (a tail tip goes right), +z left side up.
import { clamp, smooth } from '../layout.js';

const WIND = 0.95, COCK = 0.3, HIT = 0.26; // admin default: wind-up starts, is full, and lets go this many seconds before contact
const NECK = ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6'], HIPH = { horn: 1.95, plate: 2.2, longneck: 4.35 };
// envelopes of the moment, reused: w wound up, s strike (1 at contact), after = shove/follow-through, br braced, rc recoil, k weight of the blow
const E = { w: 0, s: 0, after: 0, br: 0, rc: 0, k: 1, t: 0 };

function add(P, n, x, y = 0, z = 0) { const b = P.bones[n] || (P.bones[n] = [0, 0, 0]); b[0] += x; b[1] += y; b[2] += z; }
function foot(P, n, up, fwd) { const l = P.lift[n] || (P.lift[n] = [0, 0]); l[0] += up; l[1] += fwd; } // contract: lift = leg -> [up, forward]

export function quad(f, beat, u, info, P) {
  if (beat !== 'notice' && beat !== 'bluff' && beat !== 'clash' && beat !== 'end') return; // the grab is shared (moves.js)
  const c = Number.isFinite(info.contact) ? info.contact : 9, me = !!info.byMe, H = f.rig?.rest?.BLUp?.y || HIPH[f.kind] || 2;
  const live = beat === 'clash' || beat === 'bluff' && c > 0 || beat === 'end' && c <= 0; // the wind-up may begin in the circling, the echo may run into the end
  E.w = E.s = E.after = E.br = E.rc = 0; E.t = info.t || 0; E.k = (info.n || 0) >= 2 ? 1.2 : 1; // the last blow decides
  if (live && c >= 0) {
    if (me) { const p = clamp(1 - c / HIT, 0, 1); E.s = p * p; E.w = c > HIT ? smooth(WIND, COCK, c) : 1 - E.s; } // accelerates into the blow
    else E.br = smooth(WIND, 0.2, c);
  } else if (live) {
    if (me) { E.s = f.kind === 'horn' ? 1 - smooth(0, 0.2, -c) : 1 - smooth(0.02, 0.4, -c); E.after = smooth(0, 0.12, -c) * (1 - smooth(0.45, 0.8, -c)); } // the horns hand over to the shove at once
    else { E.br = 1 - smooth(0, 0.08, -c); E.rc = smooth(0, 0.07, -c) * (1 - smooth(0.14, 0.65, -c)) * E.k; }
  }
  if (f.kind === 'plate') plate(f, beat, u, info, P, H);
  else if (f.kind === 'longneck') longneck(f, beat, u, info, P, H);
  else horn(f, beat, u, info, P, H);
}

// ---------------------------------------------------------------- horn-face: head low, paws, horns meet, shoves and twists
function horn(f, beat, u, info, P, H) {
  const { w, s, after, br, rc, k, t } = E, side = info.side ? 1 : -1;
  const guard = beat === 'notice' ? smooth(0, 0.6, u) : beat === 'bluff' ? 1 : beat === 'clash' ? 1 - 0.6 * Math.max(w, s) : 0;
  add(P, 'neck1', 0.2 * guard); add(P, 'neck2', 0.22 * guard); add(P, 'head', 0.16 * guard); P.hy -= 0.04 * H * guard; add(P, 'tail1', 0.15 * guard);
  // one front foot scrapes the ground while it stands
  const paw = (beat === 'notice' ? smooth(0.1, 0.3, u) * (1 - smooth(0.85, 1, u)) : beat === 'bluff' ? smooth(0, 0.15, u) * (1 - smooth(0.45, 0.6, u)) * (1 - smooth(0.15, 0.5, Math.abs(f.drive?.v || 0))) : 0);
  if (paw > 0) { const a = t * 11; foot(P, info.side ? 'FR' : 'FL', H * (0.04 + 0.15 * Math.max(0, Math.sin(a))) * paw, H * (0.04 + 0.2 * Math.cos(a)) * paw); add(P, 'hips', 0.04 * paw, 0, -0.03 * side * paw); }
  // wind-up: weight back on the haunches, chin tucked
  P.hz -= 0.14 * H * w; P.hy -= 0.09 * H * w; add(P, 'hips', -0.06 * w); add(P, 'neck1', 0.18 * w); add(P, 'neck2', 0.2 * w); add(P, 'head', 0.3 * w); P.squash -= 0.05 * w;
  // strike: whole body behind the horns, they come in low and hook upward
  P.hz += 0.2 * H * s * k; P.hy -= 0.05 * H * s; add(P, 'hips', 0.08 * s); add(P, 'chest', 0.08 * s); add(P, 'neck1', 0.24 * s); add(P, 'neck2', 0.12 * s); add(P, 'head', -0.12 * s * k); add(P, 'tail1', 0.25 * s); add(P, 'tail2', 0.15 * s);
  // lock: shoves and wrenches the foe's frill about
  const tw = Math.sin(t * 9) * after;
  P.hz += 0.07 * H * after; P.hy -= 0.07 * H * after; add(P, 'neck1', 0.24 * after, 0.1 * tw, 0.12 * tw); add(P, 'neck2', 0.15 * after, 0.14 * tw, 0.16 * tw); add(P, 'head', 0.1 * after, 0.22 * tw, 0.42 * tw); add(P, 'spine2', 0, -0.07 * tw, -0.05 * tw);
  foot(P, 'BL', 0.08 * H * Math.max(0, tw), 0); foot(P, 'BR', 0.08 * H * Math.max(0, -tw), 0); // digging in
  // braced: horns down to meet it
  add(P, 'neck1', 0.16 * br); add(P, 'neck2', 0.14 * br); add(P, 'head', 0.2 * br); P.hy -= 0.08 * H * br; P.hz += 0.04 * H * br;
  // hit: head knocked up and aside, shoved back on its heels
  P.hz -= 0.2 * H * rc; P.hy -= 0.05 * H * rc; P.hx -= 0.05 * H * side * rc; P.squash -= 0.09 * rc; add(P, 'hips', -0.1 * rc, 0, 0.1 * side * rc); add(P, 'neck1', -0.22 * rc, 0.18 * side * rc); add(P, 'neck2', -0.18 * rc, 0.22 * side * rc); add(P, 'head', -0.28 * rc, 0.25 * side * rc, 0.35 * side * rc); add(P, 'jaw', 0.3 * rc); foot(P, info.side ? 'FL' : 'FR', 0.14 * H * rc, -0.1 * H * rc);
  if (beat === 'end' && info.winner) { const toss = Math.sin(clamp((u - 0.4) / 0.5, 0, 1) * Math.PI); add(P, 'neck2', -0.18 * toss); add(P, 'head', -0.22 * toss, 0, 0.2 * side * toss); add(P, 'jaw', 0.2 * toss); }
}

// ---------------------------------------------------------------- plate-back: side on, winds the tail up, spikes arrive at contact
function plate(f, beat, u, info, P, H) {
  const { w, s, br, rc, k, t } = E, foe = info.foe?.pos;
  let side = info.side ? -1 : 1; // +1 = the foe is on its left
  if (foe && f.pos) { const l = (foe.x - f.pos.x) * Math.cos(f.yaw) - (foe.z - f.pos.z) * Math.sin(f.yaw); if (Math.abs(l) > 0.4) side = Math.sign(l); }
  const guard = beat === 'notice' ? smooth(0, 0.7, u) : beat === 'bluff' || beat === 'clash' ? 1 : 0, lash = guard * (beat === 'clash' ? 1 - Math.max(w, s) : 1); // the raised tail sways until it is needed
  P.hy -= 0.05 * H * guard; add(P, 'neck1', 0.12 * guard); add(P, 'neck2', 0.08 * guard); add(P, 'head', -0.05 * guard, 0.3 * side * guard); add(P, 'neck1', 0, 0.2 * side * guard); // watches over its shoulder
  for (let i = 1; i <= 4; i++) add(P, 'tail' + i, (i < 3 ? 0.1 : 0.03) * guard, 0.1 * Math.sin(t * 5.5 - i * 0.7) * lash);
  // tail y: toward the foe is -side. Wound to the far side, then whipped right through
  const tail = (w * 0.34 - s * 0.44 * k) * side;
  for (let i = 1; i <= 4; i++) add(P, 'tail' + i, (i < 3 ? 0.07 : 0.02) * (w + s), tail * (0.75 + 0.12 * i), -0.05 * side * s);
  add(P, 'hips', 0, (0.14 * w - 0.24 * s) * side, (0.05 * w - 0.08 * s) * side); add(P, 'spine2', 0, (-0.07 * w + 0.13 * s) * side); add(P, 'chest', 0, (-0.05 * w + 0.09 * s) * side); add(P, 'neck2', 0, (0.14 * w + 0.1 * s) * side);
  P.hx += (-0.08 * w + 0.12 * s * k) * H * side; P.hy -= 0.08 * H * w; P.squash += -0.05 * w + 0.03 * s; add(P, 'jaw', 0.18 * s);
  // braced and hit
  P.hy -= 0.09 * H * br; add(P, 'neck1', 0.12 * br); add(P, 'tail1', 0.12 * br);
  P.hx -= 0.13 * H * side * rc; P.hy -= 0.07 * H * rc; P.squash -= 0.09 * rc; add(P, 'hips', 0.04 * rc, 0, -0.14 * side * rc); add(P, 'neck1', -0.2 * rc, -0.2 * side * rc); add(P, 'head', -0.25 * rc, -0.2 * side * rc, -0.3 * side * rc); add(P, 'jaw', 0.3 * rc);
  for (let i = 1; i <= 4; i++) add(P, 'tail' + i, -0.07 * rc, 0.1 * side * rc);
  foot(P, side > 0 ? 'FR' : 'FL', 0.12 * H * rc, 0); // the far foot comes up as it reels
  if (beat === 'end' && info.winner) { const q = smooth(0.1, 0.5, u); for (let i = 1; i <= 4; i++) add(P, 'tail' + i, (i < 3 ? 0.14 : 0.05) * q, 0.18 * Math.sin(t * 4 - i * 0.8) * q); }
}

// ---------------------------------------------------------------- long-neck: slow heavy neck swing, the finisher is a front stomp
function longneck(f, beat, u, info, P, H) {
  const { w, s, br, rc, k, t } = E, side = info.side ? 1 : -1, c = Number.isFinite(info.contact) ? info.contact : 9, stomp = (info.n || 0) >= 2 && !!info.byMe;
  const guard = beat === 'notice' ? smooth(0, 1, u) : beat === 'bluff' || beat === 'clash' ? 1 - Math.max(w, s) : 0;
  for (let i = 0; i < 6; i++) add(P, NECK[i], -0.055 * guard, 0.02 * Math.sin(t * 1.6 - i * 0.5) * guard); // towers
  add(P, 'head', 0.3 * guard);
  if (stomp) { // rears up, hangs, drops: the feet touch at contact and the weight follows
    const up = c >= 0 && (beat === 'clash' || beat === 'bluff') ? smooth(WIND, COCK, c) * smooth(0, 0.22, c) : 0, land = c >= 0 ? s : 1 - smooth(0.05, 0.55, -c);
    add(P, 'hips', -0.34 * up); P.hy -= 0.04 * H * up; P.hz -= 0.1 * H * up; add(P, 'tail1', -0.2 * up);
    foot(P, 'FL', 0.55 * H * up, 0.14 * H * up); foot(P, 'FR', 0.46 * H * up, 0.22 * H * up);
    for (let i = 0; i < 6; i++) add(P, NECK[i], -0.05 * up + 0.13 * land); add(P, 'head', 0.2 * up - 0.3 * land); add(P, 'jaw', 0.35 * up + 0.2 * land);
    P.hy -= 0.11 * H * land * k; P.hz += 0.09 * H * land; add(P, 'hips', 0.09 * land); P.squash -= 0.12 * land * k;
  } else { // the neck goes out to one side, then scythes across, low and level
    const sw = (s * 0.3 * k - w * 0.24) * side; // strike crosses toward +side
    for (let i = 0; i < 6; i++) add(P, NECK[i], -0.07 * w + 0.13 * s, sw * (1.15 - i * 0.09), -0.04 * sw);
    add(P, 'head', 0.15 * w - 0.3 * s, sw * 0.5, 0.5 * sw); add(P, 'chest', 0.06 * s, sw * 0.35); add(P, 'hips', -0.03 * w, sw * 0.18, -0.08 * sw); add(P, 'jaw', 0.25 * s);
    P.hx += 0.08 * H * sw; P.hz += (-0.06 * w + 0.08 * s) * H; P.hy -= (0.05 * w + 0.04 * s) * H;
    for (let i = 1; i <= 5; i++) add(P, 'tail' + i, 0.02 * s, -0.09 * sw * i * 0.6); // tail counterweighs
  }
  // braced: plants itself. Hit: so much weight that only neck and shoulders give
  P.hy -= 0.05 * H * br; for (let i = 0; i < 3; i++) add(P, NECK[i], 0.05 * br);
  P.hz -= 0.08 * H * rc; P.hy -= 0.05 * H * rc; P.hx -= 0.04 * H * side * rc; P.squash -= 0.05 * rc; add(P, 'hips', 0, 0, 0.06 * side * rc); for (let i = 0; i < 6; i++) add(P, NECK[i], -0.075 * rc, 0.09 * side * rc); add(P, 'head', 0.2 * rc, 0.2 * side * rc, 0.3 * side * rc); add(P, 'jaw', 0.35 * rc); foot(P, info.side ? 'FL' : 'FR', 0.08 * H * rc, -0.05 * H * rc);
  if (beat === 'end' && info.winner) { const q = smooth(0.2, 0.7, u); for (let i = 0; i < 6; i++) add(P, NECK[i], -0.05 * q); add(P, 'head', 0.1 * q); add(P, 'jaw', 0.3 * q); }
}
