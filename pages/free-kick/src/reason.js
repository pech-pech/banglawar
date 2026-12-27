// PURE. Why a kick did not go in: { code, text, dir, amount } or null. See CONTRACT-fk2.md.
// Every claim is checked against the real strike flown again (no wall, no keeper) with one thing changed:
// no wind, sweet power, no side spin, a clean strike. Left and right are the player's (right = +x). No rng.
import { launch, step, envFor, kickFrame } from './physics.js';

const R = 0.11, HALF = 3.66, BAR = 2.44, DT = 1 / 120;
const POWER_OFF = 0.08;      // power this far from the sweet pull is worth naming
const PUSH_MIN = 0.2;        // m: a smaller wind or curl push is not named
// same as refPower in controls.js (kept here so this file does not load the input module)
const sweetPower = d => Math.max(0.6, Math.min(0.8, 0.66 + (d - 22) * 0.008));

/** Copy of a launched ball, so it can be flown again. */
// `dipAt` (s) on a strike = when the late dip was tapped, so the copy dips at the same moment.
export const copyStrike = b => ({ ...b, p: [...b.p], v: [...b.v], w: [...b.w], ph: [...b.ph], cool: {} });

/** Flies a strike to the goal line, woodwork ignored: { x, y, short, left (m from the line) }. */
function cross(strike, node, mods, T, { calm = false, speed = 1, straight = false, dip = true } = {}) {
  const s = copyStrike(strike), env = envFor(node, mods);
  if (calm) env.wind = [0, 0, 0];
  if (speed !== 1) for (let i = 0; i < 3; i++) s.v[i] *= speed;
  if (straight) s.w[1] = 0;
  for (let i = 0; i < 800 && s.alive; i++) {
    if (dip && s.t >= s.dipAt - 1e-9) s.dipNow = true;
    const ev = step(s, DT, env, T);
    if (s.p[2] <= 0.5 && s.v[2] < 0) {
      const t = Math.max(0, s.p[2]) / -s.v[2];
      return { x: s.p[0] + s.v[0] * t, y: Math.max(R, s.p[1] + s.v[1] * t - 0.5 * T.gravity * t * t), short: false, left: 0 };
    }
    const out = ev.find(e => e.type === 'out' && e.p[2] <= 0.5);
    if (out) return { x: out.p[0], y: out.p[1], short: false, left: 0 };
  }
  return { x: s.p[0], y: s.p[1], short: true, left: Math.max(0, s.p[2]) };
}

const onTarget = c => !c.short && Math.abs(c.x) < HALF - R && c.y < BAR - R;
const side = v => v < 0 ? 'left' : 'right';
const cm = v => Math.round(v * 100) / 100;
const far = m => m < 0.995 ? `${Math.max(1, Math.round(m * 100))} cm` : `${m.toFixed(1)} m`;
const JUST = 0.05;            // m: under this a distance reads "just", never "1 cm"
const why = (code, text, dir, amount) => ({ code, text, dir, amount: cm(amount) });

// Drills where the goal is not the task: only misses that mean the same thing there get a reason, the drill's own text says the rest.
const DRILL_SAYS = { hoops: [], bar: ['over', 'short'], target: ['wide', 'over', 'short'],
  wall: ['wall', 'post', 'wide', 'over', 'short'], wet: ['wall', 'saved', 'post', 'wide', 'over', 'short'] };

export function kickReason({ node, input, mods = {}, T, outcome, events = [], targetHit = false,
  strike = null, keeperX = null, wallHit = null, drill = null }) {
  if (drill && (drill.hit > 0 || !(DRILL_SAYS[node.drill?.id] || []).includes(outcome))) return null;
  if (outcome === 'goal' || (node.type === 'train' && targetHit) || (outcome === 'post' && (mods?.postCounts || strike?.rat))) return null;
  const m = mods || {};
  const s0 = strike || launch({ ...input, quality: 1 }, node, m, T, null);
  const fly = opts => cross(s0, node, m, T, opts);
  const real = fly();
  const first = events.find(e => e.type === 'wall' || e.type === 'keeper' || e.type === 'post' || e.type === 'bar');
  const out = events.find(e => e.type === 'out');
  const { d } = kickFrame(node.ball);
  const power = Number.isFinite(input.power) ? input.power : 0.6;
  const over = power - sweetPower(d), pct = Math.round(Math.abs(over) * 100);

  // wind: it would have been on target in still air, and the push went the way of the miss
  // `axis` is the outcome's own: a WIDE card never speaks of height, an OVER card never of side
  const windy = axis => {
    if (onTarget(real)) return null;
    const calm = fly({ calm: true });
    if (!onTarget(calm)) return null;
    const dx = real.x - calm.x, dy = real.y - calm.y;
    if (real.short) return why('wind', `Wind held it up, ${real.left < JUST ? 'just' : far(real.left)} short`, null, real.left);
    if (axis !== 'over' && Math.abs(dx) >= PUSH_MIN && Math.abs(real.x) >= HALF - R && Math.sign(dx) === Math.sign(real.x)) {
      return why('wind', `Wind pushed it ${far(Math.abs(dx))} ${side(dx)}`, side(dx), Math.abs(dx));
    }
    if (axis !== 'wide' && dy >= PUSH_MIN && real.y >= BAR - R) return why('wind', `Wind lifted it ${far(dy)} too high`, 'up', dy);
    return null;
  };

  // the late dip was tapped, and the same ball without it was going in
  const dipped = s0.dipAt >= 0 && onTarget(fly({ dip: false }));

  if (first?.type === 'wall') {
    if (s0.dipAt < first.t && wallHit) { // without the dip, was it over this man at that moment?
      const s = copyStrike(s0), env = envFor(node, m);
      while (s.alive && s.t < first.t - 1e-9) step(s, DT, env, T);
      if (s.p[1] > wallHit.top + R) return why('height', 'Dipped too soon, into the wall', 'down', s.p[1] - first.p[1]);
    }
    const calm = fly({ calm: true });
    const { r } = kickFrame(node.ball);
    const lat = p => (p[0] - node.ball.x) * r[0] + (p[2] - node.ball.z) * r[1];
    const under = wallHit ? Math.max(0, wallHit.top + R - first.p[1]) : 0;
    // past the outer man of the wall, and less far to go round than over
    let edge = 0, dir = null;
    if (wallHit?.end) {
      const off = lat(first.p) - lat([wallHit.x, 0, wallHit.z]);
      if (off * wallHit.end > 0) { edge = Math.max(0, 0.36 - Math.abs(off)); dir = wallHit.end < 0 ? 'right' : 'left'; }
    }
    // the wind is only blamed when still air would have taken the ball well clear of where it was hit
    const push = real.x - calm.x;
    if (dir && edge < under) {
      if (Math.abs(push) >= 1 && onTarget(calm) && side(push) === dir) {
        return why('wind', `Wind pushed it ${dir} into the wall`, dir, Math.abs(push));
      }
      return why('wall', edge < JUST ? `Just clipped the wall, too far ${dir}` : `Clipped the wall, ${far(edge)} too far ${dir}`, dir, edge);
    }
    if (over <= -0.15 && under > 0.25) return why('power', `Too soft to clear the wall, ${pct}% under`, 'down', pct);
    if (!wallHit) return why('wall', 'Blocked by the wall', null, 0);
    if (under < 0.06) return why('wall', 'Too low, clipped the top of the wall', 'down', under);
    const jumped = wallHit.jumpY > 0.12;
    return why('wall', `${jumped ? 'Wall jumped' : 'Into the wall'}, ${far(under)} too low`, 'down', under);
  }

  if (first?.type === 'keeper') {
    if (!real.short && !onTarget(real)) {
      const wide = Math.abs(real.x) - HALF, high = real.y - BAR;
      if (wide > 0) return why('aim', `Saved, but going ${wide < JUST ? 'just' : far(wide)} wide ${side(real.x)}`, side(real.x), wide);
      if (high > 0) return why('height', `Saved, but going ${high < JUST ? 'just' : far(high)} too high`, 'up', high);
    }
    const x = first.p[0], inside = Math.max(0, HALF - Math.abs(x));
    const gap = keeperX == null ? 9 : Math.abs(x - keeperX);
    if (over <= -0.12) return why('power', `Too soft, ${pct}% under: keeper got it`, null, pct);
    if (gap < 1.2) return why('keeper', gap < JUST ? 'Right at the keeper' : `Too near the keeper, only ${far(gap)} off`, null, gap);
    if (first.p[1] < 1.8 && inside > 1.2) return why('keeper', `Keeper got it, ${far(inside)} inside the post`, null, inside);
    return why('keeper', `Keeper stretched ${far(gap)} to stop it`, null, gap);
  }

  if (first?.type === 'post' || first?.type === 'bar') {
    const w = windy();
    if (w) return w;
    if (first.type === 'bar') {
      const high = Math.max(0.01, real.y - (BAR - R));
      return why('post', high < JUST ? 'Just too high, off the bar' : `Off the bar, ${far(high)} too high`, 'up', high);
    }
    const x = first.p[0], wide = Math.max(0.01, Math.abs(real.x) - (HALF - R));
    return why('post', wide < JUST ? `Just too wide, off the ${side(x)} post` : `Off the ${side(x)} post, ${far(wide)} too wide`, side(x), wide);
  }

  if (real.short || (!out && outcome === 'short')) {
    if (dipped) return why('height', real.left < JUST ? 'Dipped too soon, just short' : `Dipped too soon, ${far(real.left)} short`, 'down', real.left);
    const w = windy();
    if (w) return w;
    const left = real.short ? real.left : Math.max(0, events.at(-1)?.p?.[2] ?? 0);
    return why('power', left < JUST ? 'Too soft, just short' : `Too soft, ${far(left)} short`, null, left);
  }

  // wide or over: the same axis as the outcome title (classify: over only when inside the posts)
  const at = out?.p || [real.x, real.y, 0];
  const isWide = outcome !== 'over';
  const miss = Math.max(0, isWide ? Math.abs(at[0]) - HALF : at[1] - BAR);
  const dir = isWide ? side(at[0]) : 'up';
  const tail = miss < JUST ? (isWide ? `just wide ${dir}` : 'just over')
    : isWide ? `${far(miss)} wide ${dir}` : `${far(miss)} over`;
  const w = windy(isWide ? 'wide' : 'over');
  if (w) return w;

  if (Math.abs(over) > POWER_OFF) {
    const speed = v => T.minSpeed + (T.maxSpeed - T.minSpeed) * v;
    if (onTarget(fly({ speed: speed(sweetPower(d)) / speed(power) }))) {
      return why('power', `${over > 0 ? 'Overhit' : 'Underhit'} by ${pct}%: ${tail}`, dir, pct);
    }
  }
  if (isWide) {
    const straight = fly({ straight: true });
    const bent = real.x - straight.x;
    if (!straight.short && Math.abs(straight.x) < HALF - R && Math.abs(bent) >= PUSH_MIN && Math.sign(bent) === Math.sign(at[0])) {
      return why('spin', `Too much curl, bent ${far(Math.abs(bent))} ${dir}`, dir, Math.abs(bent));
    }
  }
  if (strike && (input.quality ?? 1) < 0.85 && onTarget(cross({ ...launch({ ...input, quality: 1 }, node, m, T, null), dipAt: s0.dipAt }, node, m, T))) {
    return why('aim', `Scuffed strike: ${tail}`, dir, miss);
  }
  if (isWide) return why('aim', miss < JUST ? `Just wide of the ${dir} post` : `${far(miss)} wide of the ${dir} post`, dir, miss);
  return why('height', miss < JUST ? 'Just over the bar' : `Too much lift: ${far(miss)} over the bar`, 'up', miss);
}
