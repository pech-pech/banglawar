// anim-keeper.js — keeper clips + driveKeeper (owner: maker `animkeeper`). Clip format: top of anim.js.
// No three / anim.js import: plain tables, only player + animator methods are used.
// _l / _r = the KEEPER's own left / right. The keeper faces +z (the ball), so keeper's right = world -x.
// The clips only SHAPE the body. Where it is (chest x / lift / tilt) comes from the brain state, so it matches the colliders.

// ---------------------------------------------------------------- pose helpers
const key = (t, base, over, e) => ({ ...base, ...over, t, ...(e ? { e } : {}) });

// ready crouch: weight on the balls of the feet, hands out in front at waist height
const READY = {
  hips: [0, -0.17, 0], pitch: 7, roll: 0, yaw: 0,
  footL: [-0.29, 0, 0.02, 0, 9], footR: [0.29, 0, 0.02, 0, -9],
  hipL: [44, 14, 4], hipR: [44, 14, 4], kneeL: 62, kneeR: 62, ankleL: 22, ankleR: 22,
  shoulderL: [34, 24, 8], shoulderR: [34, 24, 8], elbowL: 58, elbowR: 58, spine: [16, 0, 0], neck: [-18, 0, 0],
};
// same stance with leg angles only (dive / ground clips)
const { footL: _fl, footR: _fr, ...READY_FK } = READY;

const set = {
  dur: 1.1, loop: true, fade: 0.22, breathe: 1,
  keys: [
    key(0, READY), key(0.3, READY, { hips: [0.015, -0.19, 0], elbowL: 62, elbowR: 62 }),
    key(0.6, READY, { hips: [0, -0.16, 0] }), key(0.85, READY, { hips: [-0.015, -0.19, 0], elbowL: 55, elbowR: 55 }), key(1.1, READY),
  ],
};

// Side steps. Clip time follows DISTANCE travelled (SHUFFLE_D metres per loop), so the planted foot
// moves back exactly as fast as the body moves over it: no slide.
export const SHUFFLE_D = 0.56;
function shuffle(dir) { // dir +1 = toward keeper's right (clip +x)
  const n = 0.29, s = SHUFFLE_D / 4; // neutral half stance width, quarter cycle travel
  // lead = the foot on the side we move to. x values are distances out from the body centre toward `dir`.
  const lead = dir > 0 ? 'footR' : 'footL', trail = dir > 0 ? 'footL' : 'footR';
  const foot = (name, x, h) => ({ [name]: [dir * x, h, 0.02, h * 90, name === 'footL' ? 9 : -9] });
  const k = (t, lx, lh, tx, th, hy) => key(t, READY, { hips: [0, hy, 0], ...foot(lead, lx, lh), ...foot(trail, tx, th) }, 'lin');
  // first half: trail planted (drifts back), lead swings out. second half: lead planted, trail gathers.
  return {
    dur: 1, loop: true, fade: 0.14, breathe: 0.3,
    keys: [
      k(0, n - s, 0, -n + s, 0, -0.18), k(0.25, n, 0.085, -n, 0, -0.165), k(0.5, n + s, 0, -n - s, 0, -0.18),
      k(0.75, n, 0, -n, 0.085, -0.165), k(1, n - s, 0, -n + s, 0, -0.18),
    ],
  };
}

const WALLPOSE = {
  ...READY, hips: [0, -0.06, 0], pitch: 2, spine: [6, 0, 6], neck: [-4, 0, -12],
  kneeL: 24, kneeR: 24, hipL: [14, 10, 4], hipR: [14, 10, 4], ankleL: 8, ankleR: 8,
};
const POINT_A = { shoulderR: [88, 18, 0], elbowR: 12, shoulderL: [20, 30, 0], elbowL: 70 };
const POINT_B = { shoulderR: [80, 46, 0], elbowR: 48, shoulderL: [20, 32, 0], elbowL: 72 };
const direct_wall = { // organising the wall: pointing and waving it across
  dur: 1.4, loop: true, fade: 0.25,
  keys: [
    key(0, WALLPOSE, POINT_A), key(0.35, WALLPOSE, POINT_B),
    key(0.7, WALLPOSE, { ...POINT_A, shoulderR: [90, 12, 0], elbowR: 8, neck: [-4, 0, -18] }),
    key(1.05, WALLPOSE, POINT_B), key(1.4, WALLPOSE, POINT_A),
  ],
};

// ---------------------------------------------------------------- dives (authored to the keeper's RIGHT)
// clip times (s): 0 ready, .12 load, .26 push, .46 full stretch, .62 carry, .78 impact, 1.0 slid
export const DIVE_KEYS = { load: 0.12, push: 0.26, full: 0.46, carry: 0.62, land: 0.78, end: 1.0 };
const LINE_T = 0.55; // clip time when the brain's diveT reaches 1 (ball at the line)
const LAND_Y = -0.76;
function diveR({ loadY, pushY, fullY, carryY, roll, arm }) {
  const B = READY_FK;
  return {
    dur: 1.0, fade: 0.12, breathe: 0,
    keys: [
      key(0, B),
      // weight drops onto the near (right) leg, it steps out
      key(0.12, B, {
        hips: [0, loadY, 0], roll: roll * 0.12, pitch: 10, spine: [24, 8, 0],
        hipR: [56, 30, 12], kneeR: 82, ankleR: 28, hipL: [44, 8, 0], kneeL: 70, ankleL: 30,
        shoulderL: [30, 26, 0], shoulderR: [24, 40, 0], elbowL: 70, elbowR: 60,
      }),
      // drive off the right leg, far knee and both arms swing up through
      key(0.26, B, {
        hips: [0, pushY, 0], roll: roll * 0.48, pitch: 7, spine: [10, 4, 0], neck: [-12, 8, -10],
        hipR: [8, 16, 6], kneeR: 16, ankleR: -30, hipL: [52, 12, 0], kneeL: 82, ankleL: 0,
        shoulderL: [50, 112, 10], shoulderR: [30, 122, 10], elbowL: 46, elbowR: 38,
      }),
      // full side-on stretch: top (left) arm reaching, body one long line, top leg trailing
      key(0.46, B, {
        hips: [0, fullY, 0], roll, pitch: 2, spine: [-5, -9, 0], neck: [-6, 6, -18],
        hipR: [-6, 0, 0], kneeR: 9, ankleR: -34, hipL: [20, 16, 0], kneeL: 42, ankleL: -20,
        shoulderL: [14, arm, 20], shoulderR: [30, arm - 12, 10], elbowL: 6, elbowR: 14,
      }),
      key(0.62, B, {
        hips: [0, carryY, 0], roll: Math.min(90, roll + 7), pitch: 0, spine: [-2, -6, 0], neck: [-2, -8, -14],
        hipR: [2, 2, 0], kneeR: 18, ankleR: -28, hipL: [28, 14, 0], kneeL: 52, ankleL: -16,
        shoulderL: [20, arm - 3, 14], shoulderR: [34, arm - 14, 10], elbowL: 10, elbowR: 20,
      }),
      // lands on the side: hip and shoulder take it, head held off the turf
      key(0.78, B, {
        hips: [0, LAND_Y, 0], roll: 87, pitch: 0, spine: [8, -12, 0], neck: [6, -24, -8],
        hipR: [18, 4, 0], kneeR: 34, ankleR: -18, hipL: [40, 12, 0], kneeL: 66, ankleL: -8,
        shoulderL: [46, 150, 0], shoulderR: [58, 142, 0], elbowL: 28, elbowR: 32,
      }, 'in'),
      key(1.0, B, {
        hips: [0, LAND_Y - 0.02, 0], roll: 91, pitch: 0, spine: [14, -10, 0], neck: [10, -26, -6],
        hipR: [32, 4, 0], kneeR: 52, ankleR: -10, hipL: [56, 10, 0], kneeL: 86, ankleL: 0,
        shoulderL: [62, 130, 0], shoulderR: [66, 136, 0], elbowL: 48, elbowR: 44,
      }, 'out'),
    ],
  };
}
const dive_low_r = diveR({ loadY: -0.36, pushY: -0.40, fullY: -0.56, carryY: -0.68, roll: 80, arm: 156 });
const dive_mid_r = diveR({ loadY: -0.33, pushY: -0.18, fullY: -0.08, carryY: -0.24, roll: 83, arm: 168 });
const dive_high_r = diveR({ loadY: -0.31, pushY: 0.02, fullY: 0.36, carryY: 0.14, roll: 64, arm: 172 });

// ---------------------------------------------------------------- mirror
const PAIR = { hipL: 'hipR', kneeL: 'kneeR', ankleL: 'ankleR', shoulderL: 'shoulderR', elbowL: 'elbowR', footL: 'footR' };
for (const [a, b] of Object.entries(PAIR)) PAIR[b] = a;
function mirrorClip(c) {
  return {
    ...c,
    keys: c.keys.map((k) => {
      const o = {};
      for (const [n, v] of Object.entries(k)) {
        const m = PAIR[n] || n;
        if (n === 'hips') o[m] = [-v[0], v[1], v[2]];
        else if (n === 'yaw' || n === 'roll') o[m] = -v;
        else if (n === 'spine' || n === 'neck') o[m] = [v[0], -v[1], -v[2]];
        else if (n === 'footL' || n === 'footR') o[m] = [-v[0], v[1], v[2], v[3], -v[4]];
        else o[m] = v;
      }
      return o;
    }),
  };
}

// ---------------------------------------------------------------- on the ground and back up (right side; mirrored)
const lay = { ...dive_mid_r.keys[6] }; // where every dive ends
const KNEEL = {
  ...READY_FK, hips: [0, -0.5, 0], roll: 12, pitch: 14, spine: [20, 0, 0], neck: [-18, 0, 0],
  hipR: [4, 12, 0], kneeR: 98, ankleR: -40, hipL: [88, 14, 0], kneeL: 96, ankleL: 8,
  shoulderL: [36, 14, 0], elbowL: 50, shoulderR: [30, 30, 0], elbowR: 30,
};
const land_roll_r = { // off the side onto the hands and a knee, push up, reset
  dur: 1.35, fade: 0.2, breathe: 0.2,
  keys: [
    key(0, lay),
    key(0.3, lay, { hips: [0, -0.72, 0], roll: 66, pitch: 20, spine: [22, 0, 14], neck: [-6, -16, 0], shoulderL: [70, 24, 0], elbowL: 50, shoulderR: [40, 74, 0], elbowR: 60, hipL: [70, 12, 0], kneeL: 100, hipR: [20, 8, 0], kneeR: 70 }),
    key(0.62, KNEEL, { hips: [0, -0.56, 0], roll: 30, pitch: 26, shoulderR: [52, 34, 0], elbowR: 20 }),
    key(0.9, KNEEL),
    key(1.35, READY_FK),
  ],
};
const HUG = { shoulderL: [46, 6, -30], shoulderR: [52, 8, -30], elbowL: 112, elbowR: 118 };
const catch_fall_r = { // held it: curl round the ball, stay down a beat, up with it
  dur: 1.8, fade: 0.2, breathe: 0.3,
  keys: [
    key(0, lay),
    key(0.3, lay, { ...HUG, spine: [30, -8, 0], neck: [22, -20, 0], hipL: [78, 10, 0], kneeL: 104, hipR: [50, 4, 0], kneeR: 82 }),
    key(0.85, lay, { ...HUG, spine: [30, -8, 0], neck: [6, -26, -10], hipL: [72, 10, 0], kneeL: 100, hipR: [44, 4, 0], kneeR: 76 }),
    key(1.3, KNEEL, { ...HUG, neck: [-8, 0, 0] }),
    key(1.8, READY_FK, { ...HUG, neck: [-6, 0, 0], spine: [8, 0, 0] }),
  ],
};
const SAT = { // both knees down, sitting back
  ...KNEEL, hips: [0, -0.56, 0], roll: 0, pitch: 0, hipL: [42, 14, 0], hipR: [42, 14, 0], kneeL: 128, kneeR: 128, ankleL: -42, ankleR: -42,
  spine: [6, 0, 0], neck: [-12, 0, 0], shoulderL: [26, 16, 0], shoulderR: [26, 16, 0], elbowL: 40, elbowR: 40,
};
const beaten_down_r = { // on the floor, sees it go in: pushes up, swivels on the knees to face the net, head drops
  dur: 2.8, fade: 0.3, breathe: 0.8,
  keys: [
    key(0, lay),
    key(0.45, lay, { hips: [0, -0.72, 0], roll: 60, yaw: -24, pitch: 6, spine: [6, -6, -24], neck: [-4, -6, -44], shoulderR: [30, 56, 0], elbowR: 30, shoulderL: [44, 16, 0], elbowL: 50, hipL: [56, 8, 0], kneeL: 88, hipR: [26, 4, 0], kneeR: 56 }),
    key(1.05, KNEEL, { yaw: -90, pitch: 16, neck: [-12, 0, -40], spine: [14, 0, -18] }),
    key(1.6, SAT, { yaw: -165, neck: [-16, 0, -6] }),
    key(2.1, SAT, { yaw: -170, neck: [-14, 0, 0] }),
    key(2.8, SAT, { yaw: -170, spine: [30, 0, 0], neck: [34, 0, 0], shoulderL: [34, 8, 0], shoulderR: [34, 8, 0], elbowL: 30, elbowR: 30 }),
  ],
};

// ---------------------------------------------------------------- standing reactions
const UPRIGHT = {
  ...READY, hips: [0, -0.03, 0], pitch: 0, spine: [4, 0, 0], neck: [0, 0, 0], kneeL: 8, kneeR: 8,
  shoulderL: [4, 12, 0], shoulderR: [4, 12, 0], elbowL: 16, elbowR: 16,
};
const HANDS_HEAD = { shoulderL: [118, 40, 20], shoulderR: [118, 40, 20], elbowL: 132, elbowR: 132 };
const TURNED = { footR: [-0.2, 0, -0.1, 0, -172], footL: [0.2, 0, 0.12, 0, -158] };
const beaten = { // turns (stepping) to look into the net, hands go to the head, slumps
  dur: 2.2, fade: 0.3, breathe: 1,
  keys: [
    key(0, READY, { neck: [-14, 0, -50], spine: [10, 0, -20] }),
    key(0.3, UPRIGHT, { hips: [0.02, -0.08, 0], yaw: -40, neck: [-4, 0, -48], spine: [6, 0, -24], footR: [0.22, 0.09, -0.16, 10, -60], footL: [-0.29, 0, 0.02, 0, 0] }),
    key(0.62, UPRIGHT, { yaw: -110, neck: [-4, 0, -26], spine: [4, 0, -12], footR: [0.02, 0, -0.27, 0, -120], footL: [-0.2, 0.08, 0.16, 10, -60] }),
    key(1.0, UPRIGHT, { ...TURNED, yaw: -165, neck: [-8, 0, 0] }),
    key(1.5, UPRIGHT, { ...TURNED, ...HANDS_HEAD, yaw: -170, neck: [-10, 0, 0], spine: [-4, 0, 0] }),
    key(2.2, UPRIGHT, { ...TURNED, ...HANDS_HEAD, hips: [0, -0.06, 0], yaw: -170, neck: [30, 0, 0], spine: [16, 0, 0] }),
  ],
};
const PUMP_UP = { shoulderL: [62, 46, 10], shoulderR: [62, 46, 10], elbowL: 118, elbowR: 118 };
const PUMP_DN = { shoulderL: [20, 30, 0], shoulderR: [20, 30, 0], elbowL: 100, elbowR: 100 };
const ROAR = { ...UPRIGHT, footL: [-0.34, 0, 0.06, 0, 16], footR: [0.34, 0, -0.04, 0, -16] };
const save_roar = {
  dur: 1.8, fade: 0.3, breathe: 0.6,
  keys: [
    key(0, READY),
    key(0.3, ROAR, { ...PUMP_UP, hips: [0, -0.1, 0], spine: [-10, 0, 0], neck: [-18, 0, 0] }),
    key(0.55, ROAR, { ...PUMP_DN, hips: [0, -0.24, 0], spine: [24, 0, 0], neck: [-22, 0, 0], pitch: 8 }),
    key(0.8, ROAR, { ...PUMP_UP, hips: [0, -0.1, 0], spine: [-8, 0, 0], neck: [-16, 0, 0] }),
    key(1.05, ROAR, { ...PUMP_DN, hips: [0, -0.22, 0], spine: [22, 0, 0], neck: [-20, 0, 0], pitch: 6 }),
    key(1.8, UPRIGHT),
  ],
};
const parry = { // shot near the body: spring up, one strong hand (keeper's right) pushes it over
  dur: 1.0, fade: 0.1, breathe: 0,
  keys: [
    key(0, READY_FK),
    key(0.14, READY_FK, { hips: [0, -0.3, 0], kneeL: 88, kneeR: 88, hipL: [56, 14, 0], hipR: [56, 14, 0], ankleL: 30, ankleR: 30, shoulderL: [10, 30, 0], shoulderR: [-10, 30, 0] }),
    key(0.34, READY_FK, { hips: [0, 0.24, 0], pitch: -4, spine: [-10, 6, 0], neck: [-26, 0, 0], hipL: [32, 8, 0], kneeL: 52, hipR: [-4, 6, 0], kneeR: 10, ankleL: -20, ankleR: -34, shoulderR: [168, 8, 0], elbowR: 8, shoulderL: [70, 44, 0], elbowL: 50 }),
    key(0.56, READY_FK, { hips: [0, 0.14, 0], spine: [-6, 4, 0], neck: [-24, 0, 0], hipL: [30, 10, 0], kneeL: 44, hipR: [14, 10, 0], kneeR: 26, ankleL: -16, ankleR: -20, shoulderR: [150, 24, 0], elbowR: 22, shoulderL: [50, 40, 0], elbowL: 50 }),
    key(0.76, READY_FK, { hips: [0, -0.26, 0], kneeL: 80, kneeR: 80, hipL: [52, 14, 0], hipR: [52, 14, 0] }),
    key(1.0, READY_FK),
  ],
};

const byHeight = (s) => ({ blend: { param: 'height', at: [0.1, 0.45, 0.85], clips: ['dive_low_' + s, 'dive_mid_' + s, 'dive_high_' + s] } });

export const KEEPER_CLIPS = {
  set, shuffle_r: shuffle(1), shuffle_l: shuffle(-1), direct_wall,
  dive_low_r, dive_mid_r, dive_high_r,
  dive_low_l: mirrorClip(dive_low_r), dive_mid_l: mirrorClip(dive_mid_r), dive_high_l: mirrorClip(dive_high_r),
  dive_r: byHeight('r'), dive_l: byHeight('l'),
  parry,
  catch_fall_r, catch_fall: catch_fall_r, catch_fall_l: mirrorClip(catch_fall_r),
  land_roll_r, land_roll: land_roll_r, land_roll_l: mirrorClip(land_roll_r),
  beaten, beaten_down_r, beaten_down_l: mirrorClip(beaten_down_r),
  save_roar,
};

// ---------------------------------------------------------------- driver
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const Z0 = 0.5, CHEST_Y = 1.2; // keeper.js KEEPER_Z / CHEST_Y
// bone name, clearance radius (m): none of these may go under the turf
const GROUND = [['hips', 0.16], ['chest', 0.16], ['head', 0.14], ['upperArmL', 0.11], ['upperArmR', 0.11], ['foreArmL', 0.08], ['foreArmR', 0.08],
  ['handL', 0.09], ['handR', 0.09], ['shinL', 0.09], ['shinR', 0.09], ['footL', 0.07], ['footR', 0.07], ['toeL', 0.035], ['toeR', 0.035]];
const memo = new WeakMap();

function mem(player) {
  let m = memo.get(player);
  if (!m) {
    const V = () => player.group.position.clone();
    m = { x: null, phase: 'set', side: 'r', dist: 0, moving: 0, hand: 0, down: false, after: 0, fit: 0, fitX: 0,
      v: V(), w: V(), tl: V(), tr: V(), goal: V(), h: [0, 0, 0], k: null, q: player.group.quaternion.clone() };
    memo.set(player, m);
  }
  return m;
}

// runs after the pose: put the chest where the brain (and its colliders) has it, arms to the ball, stay above the turf
function afterPose(player, m) {
  const b = player.bones, g = player.group, k = m.k;
  if (!k) return;
  g.updateMatrixWorld(true);
  if (m.fit > 0.001 && k.bodyTilt !== undefined) { // lean of the hips->chest line in the x/y plane
    b.hips.getWorldPosition(m.v); b.chest.getWorldPosition(m.w);
    const now = Math.atan2(m.w.x - m.v.x, m.w.y - m.v.y);
    let d = k.bodyTilt - now;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    // group is turned 180 deg, so +angle about its local z tips the head toward world +x
    const a = clamp(d, -0.7, 0.7) * m.fit * 0.8 / 2;
    m.q.set(0, 0, Math.sin(a), Math.cos(a));
    b.hips.quaternion.premultiply(m.q);
    g.updateMatrixWorld(true);
  }
  b.chest.getWorldPosition(m.v);
  g.position.x += (k.x - m.v.x) * m.fitX;
  if (m.fit > 0.001 && k.y !== undefined) g.position.y += (CHEST_Y + k.y - m.v.y) * m.fit;
  g.updateMatrixWorld(true);
  if (m.hand > 0.001 && player.solveArmIK) {
    for (const s of ['L', 'R']) {
      const t = s === 'L' ? m.tl : m.tr;
      b['hand' + s].getWorldPosition(t);
      m.goal.set(m.h[0] + (s === 'L' ? 0.08 : -0.08), Math.max(0.1, m.h[1]), m.h[2]); // hands = midpoint of the gloves
      t.lerp(m.goal, m.hand);
      player.solveArmIK(s, t);
    }
    g.updateMatrixWorld(true);
  }
  let lift = 0;
  for (const [n, r] of GROUND) { const bone = b[n]; if (bone) lift = Math.max(lift, r - bone.getWorldPosition(m.v).y); }
  if (lift > 0) { g.position.y += lift; g.updateMatrixWorld(true); }
}

/**
 * Pose one keeper from the brain state. Calls animator.update(dt) itself.
 * Reads: x, y, z, bodyTilt, phase, diveSide, diveHeight, diveT, hands, lookAt (+ optional saved, caught, directing).
 */
export function driveKeeper(player, animator, k, dt) {
  const m = mem(player), g = player.group;
  const x = k.x ?? 0;
  const vx = m.x === null || dt <= 0 ? 0 : (x - m.x) / dt;
  const phase = k.phase || 'set';
  const early = phase === 'set' || phase === 'shuffle' || phase === 'read';
  // new kick or replay seek
  const reset = m.x !== null && (Math.abs(x - m.x) > 1.2 || (early && !['set', 'shuffle', 'read'].includes(m.phase) && (k.diveT ?? 0) === 0));
  if (reset) { animator.reset?.(); m.hand = m.fit = m.fitX = 0; m.down = false; m.moving = 0; }
  m.x = x; m.k = k;
  if (m.animator !== animator) { m.animator = animator; animator.drive((p) => afterPose(p, m)); }

  g.position.set(x, 0, k.z ?? Z0);
  g.rotation.y = Math.PI; // face the ball

  if (phase !== m.phase) { m.phase = phase; m.after = 0; }
  m.after += dt;
  if (k.diveSide) m.side = k.diveSide > 0 ? 'l' : 'r'; // world +x is the keeper's left
  const height = clamp(k.diveHeight ?? 0.5, 0, 1);
  animator.setParam('height', height);

  const was = animator.clip || '', sfx = m.side === 'l' ? '_l' : '';
  const inDive = was === 'dive_l' || was === 'dive_r';
  const diving = phase === 'dive' || phase === 'air' || phase === 'land' || phase === 'recover';
  const T = clamp(k.diveT ?? 0, 0, 1);
  let clip = 'set', want = null, fade, speed = 1, handW = 0, lookW = 0.8, fit = 0, fitX = 0;

  if (k.diveSide && (diving || (phase === 'beaten' && inDive && animator.time < DIVE_KEYS.end - 0.02))) {
    // the whole fall is one clip: brain clock up to the line, then it carries on by itself (also when beaten mid-air)
    const air = phase === 'dive' || phase === 'air';
    const next = /^(land_roll|catch_fall)/.test(was) || (phase === 'recover' && inDive && animator.time >= DIVE_KEYS.end - 0.02);
    m.down = m.down || (inDive && animator.time > DIVE_KEYS.carry);
    if (next) {
      clip = (k.caught ? 'catch_fall' : 'land_roll') + (m.side === 'l' ? '_l' : '_r');
      lookW = 0.4; fitX = 1;
    } else {
      clip = 'dive_' + m.side;
      want = air ? T * LINE_T : Math.min(DIVE_KEYS.end, (inDive ? animator.time : T * LINE_T) + dt * (phase === 'recover' ? 1.4 : 1));
      handW = smooth(DIVE_KEYS.load, 0.4, want) * (1 - 0.6 * smooth(DIVE_KEYS.carry, DIVE_KEYS.end, want));
      if (phase === 'beaten') handW *= 0.3;
      fit = smooth(0.08, 0.34, want) * (1 - smooth(DIVE_KEYS.land, DIVE_KEYS.end, want));
      fitX = smooth(0, 0.3, want);
      lookW = 0.5;
    }
  } else if (diving) { // straight at him
    clip = 'parry'; want = T * KEEPER_CLIPS.parry.dur;
    handW = smooth(0.1, 0.34, want) * (1 - smooth(0.6, 0.95, want));
    fitX = 1;
    m.down = false;
  } else if (phase === 'beaten') {
    clip = m.down ? 'beaten_down_' + m.side : 'beaten';
    lookW = m.down || m.after < 0.4 ? 0.8 : 0.3;
    if (m.down) fitX = 1;
  } else if (k.saved) {
    clip = m.down ? 'land_roll' + sfx : 'save_roar'; lookW = 0.2;
  } else {
    m.down = false;
    m.moving += ((Math.abs(vx) > 0.25 ? 1 : 0) - m.moving) * Math.min(1, dt * 14);
    if (k.directing) clip = 'direct_wall';
    else if (m.moving > 0.5 && !reset) {
      clip = vx < 0 ? 'shuffle_r' : 'shuffle_l';
      m.dist = was === clip ? m.dist + Math.abs(vx) * dt : 0;
      want = (m.dist / SHUFFLE_D) % 1;
    }
    if (/^(land_roll|catch_fall)/.test(was)) fade = 0.35;
  }

  if (animator.clip !== clip) animator.play(clip, { fade: animator.clip ? fade : 0, speed: 0, at: want ?? 0 });
  if (want !== null && dt > 0) {
    let d = want - animator.time;
    if (clip.startsWith('shuffle') && d < -0.5) d += 1; // loop wrap
    speed = d / dt;
  }
  animator.play(clip, { speed }); // same clip: only sets the speed

  // smoothed weights, so nothing snaps
  const rate = Math.min(1, dt * 16);
  m.hand += (handW - m.hand) * rate;
  m.fit += (fit - m.fit) * rate;
  // x correction: held while down / getting up, released only once back on the feet
  if (fitX > 0 || /^dive_/.test(clip)) m.fitX += (fitX - m.fitX) * rate; else m.fitX *= Math.exp(-dt * 1.5);
  if (k.hands) for (let i = 0; i < 3; i++) m.h[i] = m.hand < 0.02 ? k.hands[i] : m.h[i] + (k.hands[i] - m.h[i]) * Math.min(1, dt * 30);
  else m.hand = 0;

  animator.setParam('look', k.lookAt || null);
  animator.setParam('lookW', lookW);
  animator.update(dt);
}
