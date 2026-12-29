// Skyward fights, flyers: dive, wings thrown wide, buffet, tumble apart. Fills the zeroed target pose P; moves.js springs it.
// Talons and beak are at their peak at info.contact = 0. Legs of a flyer are plain bones (no ground, no lift).
import { TAU, smooth } from '../layout.js';

const bone = (P, n, x, y = 0, z = 0) => { const b = P.bones[n] || (P.bones[n] = [0, 0, 0]); b[0] += x; b[1] += y; b[2] += z; };
// wings in mirror: up raises the tips, back sweeps them, lead lifts the leading edge; tip = how much the outer joints add
const wings = (P, up, back = 0, lead = 0, tip = 0.4) => { for (let i = 1; i <= 3; i++) { const k = i === 1 ? 1 : tip * (i === 2 ? 1 : 1.25); bone(P, 'wingL' + NUM[i], -lead * k, back * k, up * k); bone(P, 'wingR' + NUM[i], -lead * k, -back * k, -up * k); } };
const NUM = ['', '1', '2', '3'];
const talons = (P, k) => { for (const s of LEGS) { bone(P, s[0], -1.7 * k); bone(P, s[1], 0.35 * k); bone(P, s[2], -0.45 * k); } };
const LEGS = [['BLUp', 'BLLo', 'BLFt'], ['BRUp', 'BRLo', 'BRFt']];
const neck = (P, p, y = 0, head = 0) => { bone(P, 'neck1', p, y); bone(P, 'neck2', p, y); bone(P, 'head', head, y); };
const tail = (P, p, y) => { bone(P, 'tail1', p, y); bone(P, 'tail2', p * 0.7, y * 1.2); bone(P, 'tail3', p * 0.5, y * 1.4); };
const hop = (u, a, b) => { const x = (u - (a + b) / 2) / ((b - a) / 2); return Math.max(0, 1 - x * x); };

export function air(f, beat, u, info, P) {
  const t = info.t || 0, side = info.side ? -1 : 1, e = smooth(0, 0.15, u) * (1 - smooth(0.85, 1, u));
  if (beat === 'notice') { // checks in mid air: body up, head on the foe
    wings(P, 0.3 * e + 0.15 * Math.sin(t * 9) * e, -0.1 * e, 0.2 * e); bone(P, 'hips', -0.25 * e); neck(P, 0.1 * e, 0, 0.1 * e); bone(P, 'jaw', 0.35 * hop(u, 0.4, 0.9));
  } else if (beat === 'bluff') { // shows its whole span and screams, two hard buffets
    const show = hop(u, 0.05, 0.95), beatW = Math.sin(u * TAU * 2) * e;
    wings(P, 0.45 * show + 0.4 * beatW, -0.3 * show, 0.3 * show); bone(P, 'hips', -0.5 * show); P.hy += 0.12 * beatW;
    neck(P, -0.12 * show, 0, 0.45 * show); bone(P, 'jaw', 0.7 * show); talons(P, 0.3 * show); tail(P, -0.15 * show, 0);
  } else if (beat === 'clash') {
    const c = Number.isFinite(info.contact) ? info.contact : 9, x = -c, n = info.n | 0, last = n >= 2;
    const buf = Math.sin(t * 13 + side) * (1 - smooth(0.5, 0.9, Math.abs(c))); // short wing blows while they are close
    if (info.byMe) {
      const dive = smooth(0.75, 0.45, c) * smooth(0.04, 0.24, c);
      const hit = c > 0 ? 1 - smooth(0.02, 0.24, c) : 1 - smooth(0.04, 0.34, x);
      const after = x > 0 ? smooth(0.1, 0.3, x) * (1 - smooth(0.5, 0.9, x)) : 0;
      // the stoop: folded and nose down; then everything opens at once
      wings(P, 0.35 * dive + 0.75 * hit + 0.35 * buf * after, 0.75 * dive - 0.35 * hit, -0.15 * dive + 0.45 * hit, 0.55);
      bone(P, 'hips', 0.42 * dive - 0.65 * hit); P.hz += 0.35 * hit - 0.1 * dive; P.hy += 0.15 * dive - 0.08 * hit;
      talons(P, hit); neck(P, -0.2 * dive + 0.22 * hit, 0, 0.15 * dive + 0.2 * hit); bone(P, 'jaw', 0.8 * hit); tail(P, 0.15 * dive - 0.3 * hit, 0);
    } else { // wings up as a shield, then knocked head over tail
      const brace = smooth(0.5, 0.22, c) * smooth(-0.05, 0.02, c);
      const ow = x > 0 ? smooth(0, 0.07, x) * (1 - smooth(0.2, last ? 1.1 : 0.65, x)) : 0, w = last ? 1.4 : 1, k = side * (n & 1 ? -1 : 1);
      const wob = x > 0 ? Math.sin(x * TAU * 2.6) * Math.exp(-2.5 * x) * smooth(0, 0.08, x) : 0;
      wings(P, 0.55 * brace - 0.2 * ow, -0.3 * brace + 0.4 * ow, 0.35 * brace, 0.6); bone(P, 'wingL1', 0, 0, 0.7 * k * ow * w); bone(P, 'wingR1', 0, 0, 0.7 * k * ow * w); // one up, one down: out of balance
      bone(P, 'hips', -0.35 * brace - 0.6 * ow * w, 0.35 * k * ow, 0.8 * k * ow * w + 0.3 * k * wob); P.hz -= 0.35 * ow * w; P.hy -= 0.2 * ow * w; P.squash -= 0.08 * ow;
      neck(P, -0.25 * ow, 0.3 * k * ow, -0.3 * ow + 0.25 * wob); talons(P, 0.4 * brace + 0.3 * wob); bone(P, 'jaw', 0.3 * brace + 0.7 * ow); tail(P, 0.3 * wob, -0.4 * k * ow);
    }
  } else if (beat === 'end') { // apart: the loser flails and sags, the winner spreads wide and screams
    if (info.winner) { const s = hop(u, 0.15, 0.85); wings(P, 0.5 * s + 0.2 * Math.sin(t * 8) * s, -0.25 * s, 0.2 * s); bone(P, 'hips', -0.45 * s); neck(P, -0.15 * s, 0, 0.35 * s); bone(P, 'jaw', 0.7 * s); }
    else { // admin default: moves.js lays the loser over; this only keeps the wings loose and uneven
      const k = smooth(0, 0.2, u), w = Math.sin(t * 11) * (1 - 0.6 * u);
      bone(P, 'wingL1', 0, 0.3 * k, (0.35 + 0.45 * w) * k); bone(P, 'wingR1', 0, -0.3 * k, (0.2 + 0.45 * w) * k); bone(P, 'wingL2', 0, 0, -0.3 * w * k); bone(P, 'wingR2', 0, 0, -0.3 * w * k);
      bone(P, 'hips', 0.25 * k, 0, 0.3 * side * Math.sin(t * 5) * k); neck(P, 0.18 * k, 0, 0.2 * k); talons(P, 0.25 * w * k); tail(P, 0.2 * w * k, 0);
    }
  }
}
