// PURE: the one kick loop used by play.js, bots and tests.
import { launch, step, classify, envFor, kickFrame } from './physics.js';
import { kickReason, copyStrike } from './reason.js';
import { armThunder } from './perks.js';
import { judge } from './drills.js';

const DT = 1 / 120, MAX_FRAMES = 900, AFTER_GOAL = 1.2;
const THUNDER_DELAY = 0.25;                 // s a keeper loses to a Thunderbolt
const DIP_FROM = 0.9, DIP_TO = 1.5;         // late dip: from 90% of the start distance down to 1.5 m out
const ZONE_X = 2.6, ZONE_Y = { top: 1.85, low: 0.55 };

const copy = v => Array.isArray(v) ? v.map(copy)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;

export function createKickSim({ node, input, mods, T, r, keepers = [], wall = null }) {
  const thunder = !!(input.thunder && mods?.thunder);
  if (thunder) mods = { ...mods, ...armThunder(mods) }; // pass the plain mods: arming happens here, once; shotDefs stay
  const ball = launch(input, node, mods, T, r);
  const env = envFor(node, mods);
  const speed0 = Math.hypot(...ball.v);
  const hl = Math.hypot(ball.v[0], ball.v[2]) || 1;
  const dir = [ball.v[0] / hl, ball.v[2] / hl], start = [...ball.p];
  const events = [], frames = [];
  let ticks = 0, bend = 0, bending = true, goalT = null;
  // read only, for the miss reason
  const strike = copyStrike(ball), keeperXs = keepers.map(k => k.state.x);
  let wallHit = null, reason, dipped = false;

  /** The wall player the ball struck: where, how high, and -1 / 1 if it was the left / right end man. */
  function struckPlayer(p) {
    const q = wall?.players || [];
    let best = -1, near = 9;
    q.forEach((m, i) => { const g = Math.hypot(m.x - p[0], m.z - p[2]); if (g < near) { near = g; best = i; } });
    if (best < 0) return null;
    const m = q[best];
    return { x: m.x, z: m.z, jumpY: m.jumpY, top: m.jumpY + m.h, end: best === 0 ? -1 : best === q.length - 1 ? 1 : 0 };
  }

  for (const k of keepers) k.onStrike?.(ball, { delay: thunder ? THUNDER_DELAY : 0 });
  wall?.onStrike?.();

  function record() {
    if (frames.length >= MAX_FRAMES) return;
    frames.push({
      t: ball.t, p: [...ball.p], w: [...ball.w],
      k: keepers.map(k => copy(k.state)),
      wall: (wall?.players || []).map(q => ({ x: q.x, z: q.z, h: q.h, jumpY: q.jumpY, lean: q.lean })),
    });
  }
  record();

  const sim = {
    ball, events, frames, done: false, t: 0,
    /** True while a tap would still make the ball drop. */
    get dipReady() {
      return !!mods?.lateDip && !dipped && !sim.done && ball.alive && !ball.touched && !ball.inGoal
        && ball.p[2] >= DIP_TO && ball.p[2] <= start[2] * DIP_FROM;
    },
    dip() {
      if (!sim.dipReady) return false;
      dipped = ball.dipNow = true;
      strike.dipAt = ball.t;
      return true;
    },
    step() {
      if (sim.done) return [];
      for (const k of keepers) k.update?.(DT, ball);
      wall?.update?.(DT, sim.t);
      env.colliders.wall = wall?.colliders?.() || [];
      env.colliders.keeper = keepers.flatMap(k => k.colliders?.() || []);
      // a scored ball stays alive so it can drop in the net
      if (goalT !== null) ball.alive = true;
      const out = step(ball, DT, env, T);
      // after a goal the clock and ball run on even if it has come to rest
      sim.t = goalT !== null ? sim.t + DT : ball.t;
      const ev = goalT !== null ? out.filter(e => e.type !== 'stop') : out;
      events.push(...ev);
      for (const e of ev) if (e.type === 'wall' && !wallHit) wallHit = struckPlayer(e.p);
      ticks++;
      if (bending) {
        const stop = ev.find(e => e.type !== 'ground');
        const p = stop ? stop.p : ball.p;
        bend = Math.max(bend, Math.abs((p[0] - start[0]) * dir[1] - (p[2] - start[2]) * dir[0]));
        if (stop) bending = false;
      }
      if (goalT === null && ev.some(e => e.type === 'goal')) goalT = sim.t;
      if (ticks % 2 === 0) record();
      sim.done = goalT !== null ? sim.t - goalT >= AFTER_GOAL - 1e-9 : !ball.alive || sim.t > 6;
      return ev;
    },
    result() {
      const { outcome, zone, offPost } = classify(events, ball);
      const decisive = events.find(e => e.type !== 'ground' && e.type !== 'net');
      let targetHit = false;
      if (node.zone) {
        const line = events.find(e => e.type === 'goal' || e.type === 'out');
        const [v, h] = node.zone.split('-');
        targetHit = zone === node.zone ||
          (!!line && Math.hypot(line.p[0] - (h === 'left' ? -ZONE_X : ZONE_X), line.p[1] - ZONE_Y[v], line.p[2]) <= 0.6);
      }
      // map.js train nodes used to carry a skill name here; a drill is an object
      const drill = node.drill && typeof node.drill === 'object'
        ? judge(node, { frames, events, outcome, clock: input.clock || 0 }) : null;
      if (reason === undefined) {
        const save = events.find(e => e.type === 'keeper');
        const keeperX = save ? keeperXs.reduce((a, x) => Math.abs(x - save.p[0]) < Math.abs(a - save.p[0]) ? x : a, keeperXs[0] ?? null) : null;
        reason = kickReason({ node, input, mods: mods || {}, T, outcome, events, targetHit, offPost, strike, keeperX, wallHit, ball, keepers, wall, drill });
      }
      return {
        reason: reason && { ...reason },
        outcome, events: events.slice(), flightTime: decisive ? decisive.t : sim.t,
        topSpeed: speed0 * 3.6, bendM: bend, zone, offPost,
        shot: ball.shot, quality: input.quality ?? 1, power: input.power, side: input.side ?? 0, top: input.top ?? 0,
        dist: kickFrame(node.ball).d, targetHit,
        used: { dip: dipped, thunder }, ...(drill && { drill }),
      };
    },
  };
  return sim;
}

export { autoInput } from './physics.js';
