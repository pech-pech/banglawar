// Skyward fights, the two giants (maker MOVES-BIG): head shove, tail sweep (rex) or claw swipe (spino), and the deciding bite.
// Fills the zeroed target pose P only; moves.js runs the springs. info.contact is already given early by the springs' delay.
// Neither has arm bones: a swipe is the whole forequarter rearing and coming down across.
import { smooth } from '../layout.js';

const TAILS = ['tail1', 'tail2', 'tail3', 'tail4'];
function add(P, n, x, y = 0, z = 0) { const b = P.bones[n]; if (b) { b[0] += x; b[1] += y; b[2] += z; } }
const tail = (P, x, y, grow = 0.2) => { for (let i = 0; i < 4; i++) add(P, TAILS[i], x * (i ? 0.6 : 1), y * (0.7 + grow * i)); };
const foot = (P, n, up, fwd = 0) => { const l = P.lift[n]; l[0] += up; l[1] += fwd; };

export function big(f, beat, u, info, P) {
  const H = f.rig.rest.hips.y, t = info.t || 0, side = info.side ? -1 : 1, spino = f.kind === 'spino', nk = f.rig.B.neck3 ? 3 : 2;
  const neck = (x, y = 0, z = 0) => { for (let i = 1; i <= nk; i++) add(P, i === 1 ? 'neck1' : i === 2 ? 'neck2' : 'neck3', x / nk, y / nk, z / nk); };
  if (beat === 'notice') { // stops, draws itself up to full height and calls
    const up = smooth(0.05, 0.45, u) * (1 - smooth(0.8, 1, u)), call = smooth(0.4, 0.55, u) * (1 - smooth(0.75, 0.92, u)), start = smooth(0, 0.12, u) * (1 - smooth(0.12, 0.3, u));
    P.hy += H * (0.03 * up - 0.07 * start); add(P, 'hips', -0.16 * up + 0.08 * start); add(P, 'chest', -0.06 * up);
    neck(-0.36 * up + 0.2 * start, 0, 0.1 * side * up); add(P, 'head', 0.08 * up - 0.18 * call, 0, 0.16 * side * up * (1 - call)); add(P, 'jaw', 0.55 * call); tail(P, 0.1 * up, 0.08 * Math.sin(t * 5) * up);
    return;
  }
  const c = Number.isFinite(info.contact) ? info.contact : 9;
  if (beat === 'bluff' || beat === 'clash') { // fighting stance: low, head out, weight rolling from foot to foot
    const g = beat === 'bluff' ? smooth(0, 0.22, u) : 1, hiss = beat === 'bluff' ? smooth(0.2, 0.35, u) * (1 - smooth(0.55, 0.65, u)) + smooth(0.7, 0.82, u) : 0;
    const sway = Math.sin(t * 4.2 + side), quiet = smooth(0.3, 0.7, Math.abs(c)); // still only round a blow
    P.hy -= H * 0.075 * g; P.hx += H * 0.035 * sway * g * quiet; add(P, 'hips', 0.08 * g, 0, -0.05 * sway * g * quiet); add(P, 'chest', 0.05 * g);
    neck(0.3 * g, 0.12 * side * g * quiet); add(P, 'head', -0.3 * g - 0.08 * hiss, -0.14 * side * g * quiet, 0.12 * sway * g * quiet);
    add(P, 'jaw', (0.14 + 0.34 * hiss * (1 + 0.12 * Math.sin(t * 24))) * g);
    tail(P, 0.12 * g, 0.2 * Math.sin(t * 5.3) * g * quiet, 0.35); add(P, 'tail3', 0, 0.12 * Math.sin(t * 5.3 - 1.4) * g * quiet); add(P, 'tail4', 0, 0.18 * Math.sin(t * 5.3 - 2.2) * g * quiet);
  }
  // ---- my blow: coil before it, drive through it; its echo is timed from the last contact
  const mine = info.byMe && c > 0 && c < 9, gave = P.sinceByMe && P.since < 0.7;
  const A = mine ? smooth(0.68, 0.36, c) * smooth(0.05, 0.22, c) : 0;
  const S = Math.max(mine ? 1 - smooth(0, 0.19, c) : 0, gave ? 1 - smooth(0.07, 0.42, P.since) : 0);
  const n = ((mine ? info.n | 0 : gave ? P.sinceN : 0) % 3 + 3) % 3, w = n === 2 ? 1.2 : 1;
  if (n === 0) { // head shove: sinks on its haunches, then rams with the whole body and throws the head up through the foe
    const toss = gave ? smooth(0.04, 0.16, P.since) * (1 - smooth(0.22, 0.55, P.since)) : 0;
    P.hz += H * (-0.13 * A + 0.25 * S); P.hy -= H * (0.08 * A + 0.07 * S); P.squash -= 0.06 * A - 0.03 * S;
    add(P, 'hips', -0.1 * A + 0.12 * S - 0.14 * toss); add(P, 'chest', 0.08 * S - 0.1 * toss);
    neck(-0.2 * A + 0.3 * S - 0.45 * toss); add(P, 'head', 0.34 * A + 0.08 * S - 0.4 * toss); add(P, 'jaw', 0.25 * toss); tail(P, 0.14 * A + 0.1 * S, 0);
    if (!gave) foot(P, side > 0 ? 'BR' : 'BL', H * 0.09 * S, H * 0.14 * S);
  } else if (n === 1 && spino) { // claws: rears with the sail high, then the forequarters come down and across
    P.hy += H * (0.05 * A - 0.13 * S); P.hz += H * (-0.1 * A + 0.2 * S); P.squash += 0.05 * A - 0.06 * S;
    add(P, 'hips', -0.34 * A + 0.14 * S, (0.2 * A - 0.3 * S) * side, (0.12 * A - 0.16 * S) * side); add(P, 'spine2', -0.12 * A + 0.08 * S, (0.1 * A - 0.18 * S) * side);
    add(P, 'chest', -0.22 * A + 0.24 * S, (0.24 * A - 0.42 * S) * side, (0.2 * A - 0.28 * S) * side);
    neck(-0.1 * A + 0.14 * S, (-0.2 * A + 0.34 * S) * side); add(P, 'head', -0.15 * A - 0.1 * S, 0, 0.2 * S * side); add(P, 'jaw', 0.55 * A + 0.3 * S);
    tail(P, 0.16 * A - 0.08 * S, (-0.14 * A + 0.3 * S) * side);
  } else if (n === 1) { // tail sweep: looks over its shoulder, then the hips whip round and the tail comes through
    const at = mine ? -c : gave ? P.since : -9, q = smooth(-0.15, 0.13, at), fall = 1 - smooth(0.25, 0.65, at); // q = how far the swing is: half way at contact
    const wound = (mine ? smooth(0.68, 0.36, c) : gave ? 1 : 0) * (1 - q), y = (q * fall - wound) * side; // + = the tail has swung over to its right
    P.hy -= H * (0.09 * A + 0.06 * S); P.hx += H * 0.1 * y * -1;
    add(P, 'hips', 0.04 * A, 0.36 * y, -0.08 * y); add(P, 'spine1', 0, -0.1 * S * side); add(P, 'chest', 0, -0.2 * y);
    neck(0.05 * A, -0.45 * y); add(P, 'head', 0, -0.25 * y); add(P, 'jaw', 0.2 * A + 0.3 * S);
    tail(P, 0.05 * A + 0.02 * S, 0.32 * y, 0.22);
    foot(P, side > 0 ? 'BL' : 'BR', H * 0.1 * S * (gave ? 1 - smooth(0, 0.2, P.since) : 1), -H * 0.12 * S);
  } else { // bite: the neck draws back and the jaws open wide, then the whole animal goes in behind the teeth and shuts them
    const wide = mine ? smooth(0.55, 0.3, c) * smooth(0.02, 0.09, c) : 0; // shut exactly at contact
    const worry = gave && P.since < 0.6 ? Math.sin(P.since * 21) * smooth(0.06, 0.16, P.since) * (1 - smooth(0.3, 0.6, P.since)) : 0; // shakes what it holds
    P.hz += H * w * (-0.14 * A + 0.28 * S); P.hy += H * (-0.03 * A - 0.09 * S); P.squash += -0.05 * A + 0.06 * S * (gave ? smooth(0, 0.2, P.since) : 1);
    add(P, 'hips', -0.14 * A + 0.14 * S * w, 0.06 * worry); add(P, 'chest', -0.08 * A + 0.1 * S, 0.08 * worry);
    neck(-0.6 * A + 0.3 * S * w, 0.45 * worry, 0.2 * worry); add(P, 'head', 0.3 * A - 0.16 * S, 0.3 * worry, (0.4 * S + 0.3 * worry) * side);
    add(P, 'jaw', 0.72 * wide); tail(P, 0.2 * A - 0.06 * S, -0.2 * worry);
    foot(P, side > 0 ? 'BL' : 'BR', H * 0.14 * (mine ? smooth(0.32, 0.18, c) * smooth(0, 0.14, c) : 0), H * 0.16 * S);
  }
  // ---- taking one: braces, is knocked back and round, catches itself with a step
  const brace = !info.byMe && c > 0 && c < 9 ? smooth(0.45, 0.16, c) : 0;
  P.hy -= H * 0.06 * brace; neck(0.16 * brace); add(P, 'head', -0.12 * brace);
  if (!P.sinceByMe && P.since < 0.9) {
    const s = P.since, last = P.sinceN % 3 === 2, m = last ? 1.35 : 1, k = side * (P.sinceN % 3 === 1 ? -1 : 1);
    const r = smooth(0, 0.08, s) * (1 - smooth(0.16, 0.62, s)), late = smooth(0.06, 0.2, s) * (1 - smooth(0.3, 0.85, s)), step = smooth(0.08, 0.2, s) * (1 - smooth(0.24, 0.42, s));
    P.hz -= H * 0.2 * m * r; P.hx -= H * 0.07 * k * m * r; P.hy -= H * 0.08 * r; P.squash -= 0.1 * r;
    add(P, 'hips', -0.14 * m * r, 0.16 * k * r, 0.17 * k * m * r); add(P, 'chest', -0.1 * r, 0.12 * k * r);
    neck(-0.45 * m * r, 0.55 * k * m * r); add(P, 'head', -0.3 * r + 0.2 * (late - r), 0.35 * k * late, 0.4 * k * late); add(P, 'jaw', 0.5 * r + 0.15 * late);
    tail(P, -0.12 * r + 0.14 * late, -0.3 * k * late, 0.3);
    foot(P, k > 0 ? 'BL' : 'BR', H * 0.11 * step, -H * 0.2 * step);
  }
}
