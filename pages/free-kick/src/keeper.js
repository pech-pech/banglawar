// Goalkeeper and defensive wall brains. PURE: no three, no DOM, all randomness from the given rng.
//
// State conventions (for anim-keeper.js and IK). World frame, the keeper faces +z.
//   x         chest/hips lateral position, m
//   y         chest lift over the standing height CHEST_Y, m (negative = crouch or on the ground)
//   z         keeper line, constant KEEPER_Z
//   lean      -1..1 weight shift, + = toward +x
//   bodyTilt  roll in rad, + = head toward +x (0 upright, about 1.45 lying flat)
//   diveSide  -1 toward -x, +1 toward +x, 0 central (screen sides, not the keeper's own left/right)
//   diveT     0 until commit, then one ramp to 1 over the expected flight; stays 1 through land/recover
//   hands     point between the gloves, world
// Look only (nothing in the sim reads them back):
//   since     seconds since the strike, 0 before it
//   tell      0..1 weight loaded to one side before take-off;  tellX = the same, signed toward +x
//   push      0..1 leg drive: rises at commit, gone once airborne
// Every continuous field is integrated from a velocity, so nothing jumps between steps.

export const CHEST_Y = 1.2;
export const KEEPER_Z = 0.5;
const HALF_W = 3.66, G = 9.81, SUB = 1 / 120;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const num = (v, d) => (Number.isFinite(v) ? v : d);

// Second order follower with acceleration and speed limits. s = {p, v}.
function drive(s, target, dt, accel, vmax, w) {
  const a = clamp((target - s.p) * w * w - 2 * w * s.v, -accel, accel);
  s.v = clamp(s.v + a * dt, -vmax, vmax);
  s.p += s.v * dt;
}

function makeKeeper(node, T, r, mods, cfg) {
  const nk = node.keeper || {};
  const boss = node.bossId || null;
  const skill = clamp(num(nk.skill, 0.5) * num(T.keeperSkill, 1), 0, 1.3);
  let reach = num(nk.reach, 1.15);
  if (boss === 'octopus') reach = Math.max(reach, 1.5);
  if (cfg.home !== null) reach *= 0.72;   // each twin is slighter than a lone keeper
  reach = clamp(reach * 0.95 * num(T.keeperReach, 1), 0.5, 2.2);   // 0.95: the dive arc covers more, so slightly shorter arms keep goal rates level
  const baseReads = boss === 'reader' ? 0.95 : num(nk.reads, 0.4);
  const reads = clamp(baseReads * num(T.keeperRead, 1), 0, 1);
  let react = clamp((num(nk.react, 0.25) + (cfg.home !== null ? 0.07 : 0)) * num(T.keeperReact, 1) + num(mods && mods.keeperReactAdd, 0), 0.05, 1.2);
  const ballX = num(node.ball && node.ball.x, 0), ballZ = num(node.ball && node.ball.z, 22);

  // Cover a little of the near side, as keepers do.
  const home = cfg.home !== null ? cfg.home : clamp(num(nk.startX, clamp(ballX * 0.07, -0.8, 0.8)), -2.5, 2.5);

  const bx = { p: home, v: 0 }, by = { p: 0, v: 0 }, tilt = { p: 0, v: 0 };
  const hx = { p: 0, v: 0 }, hy = { p: -0.12, v: 0 };   // hands relative to the chest
  const state = {
    x: home, y: 0, z: KEEPER_Z, lean: 0, phase: 'set', diveSide: 0, diveHeight: 0.45, diveT: 0,
    hands: [home, CHEST_Y - 0.12, KEEPER_Z + 0.25], bodyTilt: 0, lookAt: [ballX, 0.11, ballZ], commit: false,
    since: 0, tell: 0, tellX: 0, push: 0,
  };

  let struck = false, t = 0, shuffleIn = 0.3 + r() * 0.6, shuffleX = 0, clock = 0;
  let errX = 0, errY = 0, readDelay = 0.1, prevV = null, acc = null, tx = home, ty = CHEST_Y, tLeft = 9;
  let commitAt = 0, diveDur = 0.5, deflected = false, passed = false, passedAt = 0, wrong = false, footed = 0;
  let layout = 0, startY = 0;   // widest stretch so far, and chest lift at commit

  const k = {
    state, reach, react, reads, outcomeHint: null,

    preKick(dt, aimHint) {
      if (struck) return;
      let left = Math.min(num(dt, 0), 0.25);
      while (left > 1e-9) { const h = Math.min(SUB, left); left -= h; stepSet(h, aimHint); }
    },

    /** delay: extra seconds before he reacts (Thunderbolt). */
    onStrike(ball, { delay = 0 } = {}) {
      if (struck) return;
      if (delay > 0) { react += delay; k.react = react; }
      struck = true; t = 0;
      const sp = ball ? Math.hypot(ball.v[0], ball.v[1], ball.v[2]) : 25;
      // Judging error: bigger for weaker keepers and harder shots.
      // From long range the flight is harder to read: the guess spreads with every metre past 23.
      const range = 1 + 0.38 * Math.max(0, Math.hypot(ballX, ballZ) - 23);
      const spread = (0.12 + 0.55 * Math.max(0, 1 - skill)) * clamp((sp - 14) / 16, 0.15, 1.3) * range;
      errX = (r() + r() - 1) * spread * 1.6;
      errY = (r() + r() - 1) * spread;
      readDelay = lerp(0.14, 0.06, clamp(skill, 0, 1)) + r() * 0.04;
      if (boss === 'reader' && ball && ball.late) readDelay += 0.16;
      footed = state.lean;               // where the weight was at strike
      prevV = ball ? ball.v.slice() : null;
    },

    update(dt, ball) {
      let left = Math.min(num(dt, 0), 0.25);
      if (!struck) { this.preKick(left); return; }
      observe(left, ball);
      while (left > 1e-9) { const h = Math.min(SUB, left); left -= h; stepLive(h, ball); }
    },

    colliders() {
      const s = state, u = Math.sin(s.bodyTilt), c = Math.cos(s.bodyTilt), cy = CHEST_Y + s.y;
      const at = (d, rad) => [s.x + u * d, Math.max(rad, cy + c * d), KEEPER_Z];
      const h = [s.hands[0], Math.max(0.12, s.hands[1]), s.hands[2]];
      return [
        { a: at(-0.3, 0.24), b: at(0.25, 0.24), r: 0.24, hands: false },   // trunk
        { a: at(0.48, 0.13), b: at(0.55, 0.13), r: 0.13, hands: false },   // head
        { a: at(-1.08, 0.14), b: at(-0.3, 0.14), r: 0.16, hands: false },  // legs
        { a: at(0.2, 0.1), b: h, r: 0.11, hands: true },                   // arms
        { a: h.slice(), b: h.slice(), r: 0.19, hands: true },              // gloves
      ];
    },
  };

  function hintX(a) {
    if (typeof a === 'number') return a;
    if (!a) return null;
    if (Number.isFinite(a.x)) return a.x;
    if (Number.isFinite(a.yaw)) return ballX + Math.tan(a.yaw - Math.atan2(ballX, ballZ)) * ballZ;
    return null;
  }

  function stepSet(h, aimHint) {
    clock += h; shuffleIn -= h;
    if (shuffleIn <= 0) { shuffleIn = 0.55 + r() * 0.9; shuffleX = (r() - 0.5) * 0.5; }
    const ax = hintX(aimHint);
    const bias = ax === null ? 0 : clamp(ax - home, -3, 3) * 0.1 * reads;
    const want = clamp(home + shuffleX + bias, cfg.min, cfg.max);
    drive(bx, want, h, 6, 1.4, 6);
    drive(by, -0.06 + 0.018 * Math.sin(clock * 7), h, 8, 1, 10);
    drive(tilt, clamp(bx.v * 0.05, -0.08, 0.08), h, 6, 1, 9);
    drive(hx, 0, h, 12, 2, 10);
    drive(hy, -0.12, h, 12, 2, 10);
    state.lean += clamp(clamp(bx.v * 0.7 + (want - bx.p) * 0.4, -1, 1) - state.lean, -5 * h, 5 * h);
    state.phase = Math.abs(bx.v) > 0.2 ? 'shuffle' : 'set';
    publish();
  }

  // Watch how the ball really bends; spin is only known from what has been seen.
  function observe(dt, ball) {
    if (!ball || dt <= 0) return;
    if (prevV) {
      const a = [(ball.v[0] - prevV[0]) / dt, (ball.v[1] - prevV[1]) / dt, (ball.v[2] - prevV[2]) / dt];
      const mag = Math.hypot(a[0], a[1], a[2]);
      if (t > 0.01 && (mag > 80 || ball.v[2] > 0.5)) { deflected = true; acc = null; }   // bounce or block
      else if (mag <= 80) {
        acc = acc ? acc.map((v, i) => lerp(v, a[i], 0.25)) : a;
        if (deflected && ball.v[2] < -3) deflected = false;                              // a bounce, still coming
      }
    }
    prevV = ball.v.slice();
  }

  function predict(ball) {
    const [px, py, pz] = ball.p, [vx, vy, vz] = ball.v;
    if (vz > -1) return null;
    const know = reads * smooth((t - react * 0.5) / 0.4);
    const knowY = boss === 'reader' && ball.late ? know * 0.25 : know;
    const az = acc ? clamp(acc[2], -5, 20) : 0;
    let tl = (KEEPER_Z - pz) / vz;
    const disc = vz * vz + 2 * az * (KEEPER_Z - pz);
    if (Math.abs(az) > 0.1 && disc > 0) tl = 2 * (KEEPER_Z - pz) / (vz - Math.sqrt(disc));
    if (!(tl >= 0)) return null;
    const ax = acc ? acc[0] * know : 0;
    const ay = -G + (acc ? (acc[1] + G) * knowY : 0);
    let y = py + vy * tl + 0.5 * ay * tl * tl;
    if (y < 0.11) y = Math.min(0.5, 0.11 + (0.11 - y) * 0.3);
    return { x: px + vx * tl + 0.5 * ax * tl * tl, y, t: tl };
  }

  function stepLive(h, ball) {
    t += h;
    const est = ball && !deflected ? predict(ball) : null;
    if (ball) {
      state.lookAt[0] = ball.p[0]; state.lookAt[1] = ball.p[1]; state.lookAt[2] = ball.p[2];
      if (!passed && (ball.p[2] < KEEPER_Z - 0.15 || (deflected && ball.v[2] > 0))) { passed = true; passedAt = t; }
    }
    const reacted = t >= react;
    let gx = tx, gy = ty;
    if (est) {
      tLeft = est.t;
      const fade = clamp(est.t / 0.7, 0.25, 1);
      gx = est.x + errX * fade; gy = clamp(est.y + errY * fade, 0.15, 2.7);
    } else tLeft = Math.max(0, tLeft - h);

    // Twins: each only goes for its own half (with a small overlap).
    if (gx < cfg.lo || gx > cfg.hi) gx = clamp(gx, cfg.min, cfg.max);

    if (reacted && !state.commit && est && !passed) {
      tx = gx; ty = gy;
      // Commit as late as the trip allows.
      const need = Math.max(0, Math.abs(tx - bx.p) - reach * 0.75);
      const tNeed = 0.2 + Math.sqrt(2 * need / accelMax()) + Math.abs(ty - CHEST_Y) * 0.08;
      if (t >= react + readDelay && est.t <= tNeed + 0.06) commit();
    } else if (state.commit && est && !passed) {
      // Hands may still correct, the body cannot change side.
      const side = state.diveSide;
      if (side !== 0 && (gx - bx.p) * side < -0.55) wrong = true;
      const nx = side > 0 ? Math.max(gx, bx.p - 0.25) : side < 0 ? Math.min(gx, bx.p + 0.25) : clamp(gx, bx.p - 0.8, bx.p + 0.8);
      const rate = (1.2 + 3 * skill) * h;
      tx += clamp(nx - tx, -rate, rate); ty += clamp(gy - ty, -rate, rate);
    }

    if (!reacted) holdSet(h);
    else if (!state.commit) readStep(h);
    else diveStep(h);
    look(h, reacted);
    publish();
  }

  function accelMax() { return (5.6 + 2.8 * Math.min(skill, 1.2)) * (cfg.home !== null ? 0.6 : boss === 'octopus' ? 0.85 : 1); }

  function commit() {
    state.commit = true;
    commitAt = t;
    startY = by.p;
    const d = tx - bx.p;
    state.diveSide = Math.abs(d) < 0.55 ? 0 : Math.sign(d);
    state.diveHeight = clamp(ty / 2.44, 0, 1);
    diveDur = clamp(tLeft, 0.22, 0.8);
  }

  // Split step between strike and reaction: sink and keep drifting.
  function holdSet(h) {
    bx.v *= Math.exp(-3 * h); bx.p += bx.v * h;
    drive(by, -0.17, h, 14, 1.6, 14);
    drive(tilt, clamp(bx.v * 0.05, -0.08, 0.08), h, 6, 1, 9);
    drive(hx, 0, h, 12, 2, 10);
    drive(hy, -0.1, h, 12, 2, 10);
    state.phase = 'set';
  }

  function readStep(h) {
    state.phase = 'read';
    const want = clamp(bx.p + clamp(tx - bx.p, -0.3, 0.3), cfg.min, cfg.max);
    drive(bx, want, h, 5, 1.2, 8);
    const d = clamp((tx - bx.p) / 2, -1, 1);
    state.lean += clamp(d - state.lean, -5 * h, 5 * h);
    drive(by, -0.12, h, 10, 1.4, 10);
    drive(tilt, d * 0.14, h, 10, 2, 10);
    drive(hx, d * 0.25, h, 20, 3, 11);
    drive(hy, clamp((ty - CHEST_Y) * 0.25, -0.3, 0.3), h, 20, 3, 11);
  }

  function diveStep(h) {
    const age = t - commitAt, side = state.diveSide;
    state.diveT = clamp(age / diveDur, 0, 1);
    const down = (passed && t - passedAt > 0.12) || age > diveDur + 0.3;
    // Weight on the wrong foot at strike costs push-off.
    const foot = side !== 0 && footed * side < 0 ? 1 - 0.35 * Math.min(1, Math.abs(footed)) : 1;
    const push = accelMax() * foot * (0.35 + 0.65 * smooth(age / 0.12));
    // Only ever grows: the body closing on the target must not stand the keeper back up.
    if (side !== 0 && !down) layout = Math.max(layout, smooth((Math.abs(tx - bx.p) - 0.3) / 1.2));
    const stretch = layout;

    if (!down) {
      const bodyX = side === 0 ? tx : tx - side * reach * 0.8;
      const goX = side > 0 ? Math.max(bodyX, bx.p) : side < 0 ? Math.min(bodyX, bx.p) : bodyX;
      drive(bx, clamp(goX, -HALF_W, HALF_W), h, push, (3.1 + 0.8 * Math.min(skill, 1.2)) * (cfg.home !== null ? 0.8 : 1), 14);
      const wantY = clamp(ty - (side === 0 ? 0 : reach * 0.45 * (1 - stretch * 0.6)), 0.4, 1.75) - CHEST_Y;
      // A side dive is an arc: push up off the near foot, then come down onto the line of the ball.
      const u = state.diveT;
      const arcY = side === 0 ? wantY : lerp(startY, wantY, smooth(u)) + 0.4 * stretch * Math.sin(Math.PI * u);
      drive(by, arcY, h, 22, 3.8, 12);
      // Low balls lay the body flat, high ones keep it more upright.
      const flat = side === 0 ? 0 : side * stretch * lerp(1.5, 0.85, clamp((ty - 0.2) / 2.1, 0, 1));
      drive(tilt, flat * smooth(0.15 + u), h, 38, 7, 13);   // flat only as the ball arrives
      const rx = tx - bx.p, ry = ty - (CHEST_Y + by.p), m = Math.hypot(rx, ry), sc = m > reach ? reach / m : 1;
      drive(hx, rx * sc, h, 30 + 20 * skill, 6, 14);
      drive(hy, ry * sc, h, 30 + 20 * skill, 6, 14);
      state.phase = wrong ? 'beaten' : age < 0.2 || side === 0 ? 'dive' : 'air';
    } else {
      // Fall, slide to a stop, then get up.
      const landed = by.p <= (side === 0 ? -0.1 : 0.45 - CHEST_Y);
      if (passed && t - passedAt > 1.1) {
        bx.v *= Math.exp(-6 * h); bx.p += bx.v * h;
        drive(by, 0, h, 8, 1.3, 5);
        drive(tilt, 0, h, 8, 2, 5);
        drive(hx, 0, h, 12, 2.5, 7);
        drive(hy, -0.12, h, 12, 2.5, 7);
        state.phase = 'recover';
      } else {
        bx.v *= Math.exp((side !== 0 && landed ? -9 : -1.5) * h); bx.p += bx.v * h;
        const floor = Math.min(by.p, (side === 0 ? CHEST_Y - 0.1 : 0.3) - CHEST_Y);   // never snaps upward
        by.v = clamp(by.v - G * h, -4.5, 4); by.p += by.v * h;
        if (by.p < floor) { by.p = floor; by.v = 0; }
        drive(tilt, side * Math.max(1.45, Math.abs(tilt.p)), h, 30, 5, 10);
        drive(hx, side * reach * 0.8, h, 25, 4, 9);
        drive(hy, side === 0 ? 0 : 0.05, h, 25, 4, 9);
        state.phase = wrong ? 'beaten' : passed && side === 0 ? 'recover' : 'land';
      }
    }
    state.lean += clamp(side - state.lean, -6 * h, 6 * h);
  }

  // Extra fields for the picture. Reads the brain, never writes to it.
  function look(h, reacted) {
    const age = state.commit ? t - commitAt : -1, side = state.diveSide;
    const want = !reacted ? 0 : age < 0 ? clamp((tx - bx.p) / 0.9, -1, 1) : age < 0.12 ? side : 0;
    state.since = t;
    state.tellX += clamp(want - state.tellX, -9 * h, 9 * h);
    state.tell = Math.abs(state.tellX);
    state.push = age < 0 ? 0 : smooth(age / 0.12) * (1 - smooth((age - 0.24) / 0.14));
  }

  function publish() {
    state.x = bx.p; state.y = by.p; state.bodyTilt = tilt.p;
    state.hands[0] = bx.p + hx.p;
    state.hands[1] = Math.max(0.1, CHEST_Y + by.p + hy.p);
    state.hands[2] = KEEPER_Z + 0.25;
    if (!struck) k.outcomeHint = null;
    else if (state.commit) {
      const d = Math.abs(tx - state.x);
      k.outcomeHint = wrong || d > reach + 0.5 ? 'beaten' : d > reach * 0.85 ? 'stretch' : 'reach';
    }
  }

  return k;
}

export function createKeepers(node, T, r, mods) {
  if (!node || node.type === 'train' || !node.keeper) return [];
  if (node.keeper.twin || node.bossId === 'twins') {
    return [
      makeKeeper(node, T, r, mods, { home: -1.15, min: -3.66, max: -0.45, lo: -9, hi: 0.35 }),
      makeKeeper(node, T, r, mods, { home: 1.15, min: 0.45, max: 3.66, lo: -0.35, hi: 9 }),
    ];
  }
  return [makeKeeper(node, T, r, mods, { home: null, min: -3.2, max: 3.2, lo: -99, hi: 99 })];
}

const WALL_DIST = 9.15, SPACING = 0.5, PLAYER_R = 0.25;

export function createWall(node, T, r, mods) {
  const nw = (node && node.wall) || {};
  const frozen = !!(mods && mods.wallFreeze);
  const base = nw.count | 0;
  const count = base > 0 ? clamp(base + Math.round(num(T.wallCountAdd, 0)), 0, 6) : 0;   // admin default: no wall stays no wall
  const bx = num(node && node.ball && node.ball.x, 0), bz = num(node && node.ball && node.ball.z, 22);
  const len = Math.hypot(bx, bz) || 1, ux = -bx / len, uz = -bz / len, nx = -uz, nz = ux;
  const off = num(nw.offset, 0), shift = frozen ? 0 : Math.abs(num(nw.shift, 0));
  const cx = bx + ux * WALL_DIST, cz = bz + uz * WALL_DIST;
  const tall = num(nw.tall, 0);   // fixed total height of every man (training mannequins), never jumps
  const jumps = !!nw.jump && !frozen && !(tall > 0);
  const height = num(T.wallJump, 0.55) * num(mods && mods.wallJumpMul, 1);

  const players = [], info = [];
  for (let i = 0; i < count; i++) {
    const s = off + (i - (count - 1) / 2) * SPACING;
    const p = { x: cx + nx * s, z: cz + nz * s, h: 1.76 + r() * 0.14, jumpY: 0, lean: 0, jumps: false };
    if (tall > 0) p.h = tall;
    players.push(p);
    const H = Math.max(0, height * (0.85 + r() * 0.25));
    p.jumps = jumps && H > 0;
    info.push({ x: p.x, z: p.z, delay: 0.14 + r() * 0.08, H, dur: 2 * Math.sqrt(2 * H / G), lean: (r() - 0.5) * 0.12 });
  }

  const AMP = 0.6;
  let t = 0, since = -1, phase = 0, slide = 0, vel = 0;
  return {
    players,
    onStrike() { if (since < 0) since = 0; },
    update(dt) {
      dt = clamp(num(dt, 0), 0, 0.25);
      t += dt;
      if (since >= 0) since += dt;
      if (shift > 0 && dt > 0) {
        if (since < 0) { phase += dt * shift / AMP; const s = AMP * Math.sin(phase); vel = (s - slide) / dt; slide = s; }
        else { vel *= Math.exp(-14 * dt); slide += vel * dt; }
      }
      for (let i = 0; i < players.length; i++) {
        const p = players[i], q = info[i];
        p.x = q.x + nx * slide; p.z = q.z + nz * slide;
        const u = jumps && since >= 0 && q.dur > 0 ? (since - q.delay) / q.dur : -1;
        p.jumpY = u > 0 && u < 1 ? 4 * q.H * u * (1 - u) : 0;
        // Sway before the kick fades into a fixed turn of the shoulders.
        p.lean = frozen ? 0 : since < 0 ? q.lean * Math.sin(t * 1.7 + i) * 0.3
          : lerp(q.lean * Math.sin((t - since) * 1.7 + i) * 0.3, q.lean, smooth(since / 0.3));
      }
    },
    colliders() {
      return players.map((p) => ({ x: p.x, z: p.z, y0: p.jumpY, y1: p.jumpY + p.h, r: PLAYER_R }));
    },
  };
}
