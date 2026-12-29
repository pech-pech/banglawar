// Skyward fights, small ones (runner, raptor): quick and bouncy. Fills the zeroed target pose P; moves.js springs it.
// Strikes by exchange: snap, kick, leap and claw. Every strike is at its peak at info.contact = 0.
import { TAU, clamp, smooth } from '../layout.js';

const bone = (P, n, x, y = 0, z = 0) => { const b = P.bones[n] || (P.bones[n] = [0, 0, 0]); b[0] += x; b[1] += y; b[2] += z; };
const foot = (P, n, up, fwd = 0) => { const l = P.lift[n] || (P.lift[n] = [0, 0]); l[0] += up; l[1] += fwd; };
const tail = (P, p, y) => { bone(P, 'tail1', p, y); bone(P, 'tail2', p * 0.7, y * 1.2); bone(P, 'tail3', p * 0.5, y * 1.4); };
const arc = (x) => Math.max(0, 1 - x * x); // a jump: 1 at x = 0, on the ground at -1 and 1
const hop = (u, a, b) => arc((u - (a + b) / 2) / ((b - a) / 2));
// both feet leave the ground with the hips, plus a tuck
const jump = (P, h, tuck = 0.18, fwd = 0) => { P.hy += h; foot(P, 'BL', h + tuck * Math.min(1, h * 3), fwd); foot(P, 'BR', h + tuck * Math.min(1, h * 3), fwd); };
const crouch = (P, k) => { P.hy -= 0.24 * k; P.squash -= 0.07 * k; bone(P, 'hips', 0.14 * k); bone(P, 'neck1', 0.3 * k); bone(P, 'head', -0.38 * k); tail(P, 0.16 * k, 0); };

export function small(f, beat, u, info, P) {
  const t = info.t || 0, side = info.side ? -1 : 1, big = info.foe && info.foe.height > f.height * 1.5;
  const e = smooth(0, 0.15, u) * (1 - smooth(0.85, 1, u)), lash = Math.sin(t * 9 + side);
  if (beat === 'notice') { // head cocks, crest up, a startled little bounce, tail lashing
    const h = hop(u, 0.3, 0.62);
    crouch(P, hop(u, 0.05, 0.3) + hop(u, 0.62, 0.85) * 0.6); jump(P, 0.22 * h);
    bone(P, 'neck1', -0.2 * e); bone(P, 'head', 0.06 * e, 0, 0.34 * side * e); bone(P, 'crest', 0.35 * e); tail(P, 0.1 * e, 0.16 * lash * e);
  } else if (beat === 'bluff') { // hop left, hop right, then snap at the air
    const a = hop(u, 0.08, 0.34), b = hop(u, 0.4, 0.66), s = hop(u, 0.68, 0.94);
    jump(P, 0.3 * (a + b)); P.hx += 0.28 * side * (a - b); bone(P, 'hips', -0.1 * (a + b), 0, 0.2 * side * (b - a));
    crouch(P, 0.45 * e * (1 - a - b)); tail(P, 0.12 * e, 0.3 * lash * e);
    P.hz += 0.16 * s; bone(P, 'neck1', 0.3 * s); bone(P, 'neck2', -0.1 * s); bone(P, 'head', -0.3 * s); bone(P, 'jaw', 0.6 * s + 0.2 * (a + b)); bone(P, 'crest', 0.4 * e);
  } else if (beat === 'clash') {
    const c = Number.isFinite(info.contact) ? info.contact : 9, n = (((info.n | 0) % 3) + 3) % 3;
    // on its toes all the time; low and leaning into the turn when it darts round a big one
    const d = f.drive, lean = clamp(((d && d.turn) || 0) * ((d && d.v) || 0) * 0.04, -0.35, 0.35), quiet = smooth(0.35, 0.8, Math.abs(c));
    P.hy += 0.05 * Math.abs(Math.sin(t * 8 + side)) * quiet - (big ? 0.12 : 0.04);
    bone(P, 'hips', big ? 0.08 : 0, 0, -lean); bone(P, 'head', big ? -0.16 : 0, 0, lean * 0.6); tail(P, 0.08, 0.18 * lash * quiet + lean * 0.5);
    if (info.byMe) {
      const wind = smooth(0.65, 0.38, c) * smooth(0.06, 0.24, c); // coil first
      const hit = c > 0 ? 1 - smooth(0.02, 0.2, c) : 1 - smooth(0.04, 0.34, -c);
      if (n === 2) { // leap and claw: the whole body over, both sickle claws out
        const h = arc(c / 0.34), out = 1 - smooth(0.02, 0.26, Math.abs(c));
        crouch(P, 1.2 * wind + 0.9 * smooth(0.28, 0.38, -c) * (1 - smooth(0.42, 0.7, -c)));
        jump(P, 0.8 * h, 0.26 - 0.2 * out, 0.7 * out); P.hz += 0.2 * out; P.squash += 0.1 * h;
        bone(P, 'hips', -0.55 * out); bone(P, 'chest', 0.15 * out); bone(P, 'neck1', 0.28 * out); bone(P, 'head', 0.3 * out); bone(P, 'jaw', 0.75 * out + 0.3 * wind);
        tail(P, -0.3 * out + 0.2 * h, 0); bone(P, 'crest', 0.5 * (h + wind));
      } else if (n === 1) { // kick: rock back on one leg, the other foot drives into the foe
        const leg = side > 0 ? 'BL' : 'BR';
        crouch(P, 0.6 * wind); jump(P, 0.14 * arc(c / 0.22)); foot(P, leg, 0.35 * wind + 0.62 * hit, -0.2 * wind + 0.75 * hit);
        P.hz += 0.12 * hit; bone(P, 'hips', -0.38 * hit, 0.12 * side * hit, -0.14 * side * (hit + wind));
        bone(P, 'neck1', 0.22 * hit); bone(P, 'jaw', 0.5 * hit); tail(P, -0.22 * hit, 0.2 * side * wind);
      } else { // snap: neck drawn back like a heron, then the jaws shoot out and clap shut
        crouch(P, 0.5 * wind); P.hz += 0.32 * hit - 0.14 * wind; jump(P, 0.1 * arc(c / 0.18));
        bone(P, 'neck1', -0.3 * wind + 0.55 * hit); bone(P, 'neck2', -0.25 * wind - 0.1 * hit); bone(P, 'head', 0.25 * wind - 0.42 * hit, -0.2 * side * wind, 0.3 * side * hit);
        bone(P, 'jaw', 0.85 * smooth(0.3, 0.14, c) * smooth(-0.01, 0.07, c) + 0.12 * hit); bone(P, 'hips', 0.14 * hit); tail(P, 0.2 * hit, -0.15 * side * hit);
      }
    } else { // on the receiving end: brace, take it, bounce away sideways
      const brace = smooth(0.45, 0.2, c) * smooth(-0.05, 0.02, c), x = -c;
      const ow = x > 0 ? smooth(0, 0.06, x) * (1 - smooth(0.14, 0.55, x)) : 0, back = hop(x, 0.3, 0.72), wob = x > 0 ? Math.sin(x * TAU * 3) * Math.exp(-4 * x) * smooth(0, 0.08, x) : 0;
      const w = n === 2 ? 1.35 : 1, k = side * (n === 1 ? -1 : 1);
      crouch(P, 0.55 * brace); bone(P, 'jaw', 0.35 * brace + 0.7 * ow);
      P.hz -= 0.3 * w * ow; P.hy -= 0.12 * w * ow; P.squash -= 0.1 * ow - 0.05 * wob;
      bone(P, 'hips', -0.3 * w * ow, 0.16 * k * ow, 0.28 * k * w * ow); bone(P, 'neck1', -0.35 * ow, 0.3 * k * ow); bone(P, 'neck2', -0.2 * ow, 0.3 * k * ow); bone(P, 'head', -0.25 * ow + 0.2 * wob, 0.35 * k * ow, 0.3 * k * wob);
      tail(P, -0.25 * ow, -0.3 * k * ow + 0.3 * wob);
      jump(P, 0.24 * back); P.hx -= 0.22 * k * back;
    }
  } else if (beat === 'end' && info.winner) { // moves.js rears and roars; the small one adds a cocky double hop
    jump(P, 0.2 * (hop(u, 0.66, 0.8) + hop(u, 0.82, 0.96))); bone(P, 'crest', 0.5 * e); tail(P, 0.12 * e, 0.22 * lash * e);
  }
}
