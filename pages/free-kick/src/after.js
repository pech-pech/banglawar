// after.js: PURE, for the picture only. The sim ends when the outcome is fixed (ball over the line, or at rest); this carries the
// scene on from there: the ball flies past the goal and drops, the keeper lands and gets up, the wall comes down.
// Works on a copy of the ball. Result, frames, events and the kick's dice are never touched.
import { C } from './config.js';

const R = C.BALL_R, GX = C.GOAL_W / 2 + 0.06, GY = C.GOAL_H + 0.06, GZ = -2; // outside of the net
const BOARD_Z = -7.3, STAND_Z = -8, BOARD_H = 1.1, SIDE_X = 24.3;            // admin default: matches the bowl in stands.js
const standY = (z) => 1.2 + (STAND_Z - z) * 0.565;                           // slope of the lower tier

export function createAfter({ ball, keepers = [], wall = null, T, wet = 0 }) {
  const b = { ...ball, p: [...ball.p], v: [...ball.v], w: [...ball.w], alive: true }, prev = [...b.p];
  const { p, v, w } = b;
  // a ball that died in front of him never passes his line, and he would lie there for good: soon tell him it is over
  const over = { ...b, p: [0, 0, -0.2], v: [0, 0, 0] };
  let acc = 0, age = 0;

  function fly(h) {
    const x0 = p[0], y0 = p[1], z0 = p[2], drag = 1 - Math.min(0.5, T.drag * 0.06 * Math.hypot(v[0], v[1], v[2]) * h);
    v[1] -= T.gravity * h;
    for (let i = 0; i < 3; i++) { v[i] *= drag; p[i] += v[i] * h; w[i] *= 1 - 0.25 * h; }
    b.t += h;
    if (p[1] < R) {
      p[1] = R;
      if (v[1] < -0.9) { v[1] *= -T.bounce * (1 - 0.3 * wet); v[0] *= 0.84; v[2] *= 0.84; for (let i = 0; i < 3; i++) w[i] *= 0.5; } else {
        v[1] = 0;
        const s = Math.hypot(v[0], v[2]), k = s > 0 ? Math.max(0, s * (1 - h * (0.8 + T.wetSlow * wet)) - 1.6 * h) / s : 0;
        v[0] *= k; v[2] *= k;
        for (let i = 0; i < 3; i++) w[i] *= 0.9;
      }
    }
    if (b.inGoal) { // it stays in the net
      if (Math.abs(p[0]) > 3.66 - R) { p[0] = Math.sign(p[0]) * (3.66 - R); v[0] *= -0.08; }
      if (p[1] > C.GOAL_H - R) { p[1] = C.GOAL_H - R; v[1] = Math.min(0, v[1]); }
      if (p[2] < GZ + R) { p[2] = GZ + R; v[2] = Math.abs(v[2]) * 0.08; }
      if (p[2] > -R) { p[2] = -R; v[2] = Math.min(0, v[2]); }
      return;
    }
    if (Math.abs(p[0]) < GX + R && p[1] < GY + R && p[2] > GZ - R && p[2] < 0 && z0 <= 0) { // a miss never ends up inside: the net turns it away
      if (y0 >= GY + R) { p[1] = GY + R; v[1] = Math.abs(v[1]) * 0.2; v[0] *= 0.6; v[2] = Math.min(v[2] * 0.5, -1.2); } // rolls off the back of the roof
      else if (z0 <= GZ - R) { p[2] = GZ - R; v[2] = -Math.abs(v[2]) * 0.2; } else { p[0] = (Math.sign(x0) || 1) * (GX + R); v[0] = Math.sign(p[0]) * Math.abs(v[0]) * 0.15; }
    }
    if (p[2] < BOARD_Z && z0 >= BOARD_Z && p[1] < BOARD_H + R) { p[2] = BOARD_Z; v[2] = Math.abs(v[2]) * 0.35; } // the boards
    else if (p[2] < BOARD_Z && p[1] < Math.max(BOARD_H, standY(p[2])) + R) { // somebody in the crowd throws it back
      p[1] = Math.max(BOARD_H, standY(p[2])) + R; v[0] *= 0.2; v[1] = 2.2; v[2] = 3.4;
    }
    if (Math.abs(p[0]) > SIDE_X) { p[0] = Math.sign(p[0]) * SIDE_X; v[0] *= -0.3; }
  }

  return {
    ball: b,
    /** Moves the scene on by dt; out.p/v/w get the drawn ball. */
    step(dt, out) {
      acc += Math.min(dt, 0.5);
      while (acc >= C.DT) {
        acc -= C.DT;
        for (let i = 0; i < 3; i++) prev[i] = p[i];
        fly(C.DT);
        age += C.DT;
        const told = age > 0.3 && p[2] > 0.3;
        over.p[0] = p[0]; over.p[1] = p[1];
        for (const k of keepers) { k.update(C.DT, told ? over : b); k.state.lookAt[2] = p[2]; }
        wall?.update(C.DT);
      }
      const k = acc / C.DT;
      for (let i = 0; i < 3; i++) { out.p[i] = prev[i] + (p[i] - prev[i]) * k; out.v[i] = v[i]; out.w[i] = w[i]; }
    },
  };
}
