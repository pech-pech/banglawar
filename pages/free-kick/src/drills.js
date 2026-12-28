// PURE. Training ground drills: the kick nodes, the judge, medals, xp and the bot that aims them.
// No DOM, no three, seeded rng only. World frame as in physics.js: goal line z = 0, ball at z > 0.
import { predict, launch, kickFrame } from './physics.js';
import { rng, hash32 } from './rng.js';

export const KICKS = 5;

// Every number that sets difficulty. A pair is [first kick, last kick] and ramps in between. // admin default
export const BALANCE = {
  dist: { hoops: [18, 21], bar: [10, 12.5], wall: [19, 22], target: [18, 20], wet: [19, 23] },
  ballX: { hoops: 5, bar: 4, wall: 5, target: 4, wet: 5 },
  bar: { band: 0.35 }, // half score this far above or below the bar's centre line, m; props draws it
  hoop: { r: [0.62, 0.37], at: [0.55, 0.65], off: 1.6, y: [1.2, 2.2] },
  wall: { count: 5, tall: [2.15, 2.45] },
  target: { r: [0.9, 0.68], amp: [1.5, 2.3], period: [5, 3.2], y: [0.9, 1.6] },
  wet: { skill: [0.4, 0.62], wind: [4, 8], count: 3, offset: 0.5 },
  medal: { bronze: 2, silver: 3, gold: 4 },
  xp: { none: 3, bronze: 7, silver: 12, gold: 24 },
  repeat: 0.5,
};

export const DRILLS = [
  { id: 'hoops', name: 'Hoops', text: 'A ring on a pole. The ball goes through it, in theory.', task: 'Put it through the hoop', feeds: ['artist'], icon: 'curl' },
  { id: 'bar', name: 'Crossbar', text: 'Hit the one part of the goal you usually curse.', task: 'Hit the bar. Tape or post counts half', feeds: ['cannon'], icon: 'fire' },
  { id: 'wall', name: 'Tall Wall', text: 'Five dummies, all taller than your agent.', task: 'Score past the tall wall', feeds: ['artist'], icon: 'ghost' },
  { id: 'target', name: 'Moving Target', text: 'A board slides along the goal and declines to wait.', task: 'Hit the moving target', feeds: ['ice'], icon: 'target' },
  { id: 'wet', name: 'Wet Night', text: 'Rain, wind and a keeper who also wants to go home.', task: 'Score in the rain', feeds: ['ice', 'cannon'], icon: 'wind' },
];
export const drillById = (id) => DRILLS.find((d) => d.id === id) || null;

export const MEDALS = ['bronze', 'silver', 'gold'];

const R = 0.11, HALF = 3.66, BAR = 2.44, POST_R = 0.06, WALL_DIST = 9.15, SPACING = 0.5, PLAYER_R = 0.25;
const TAU = Math.PI * 2, STEP = 2 / 120; // predict() keeps every 2nd tick
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d) => (Number.isFinite(v) ? v : d);
const cm = (v) => Math.round(v * 100) / 100;
const lerp = (pair, k) => pair[0] + (pair[1] - pair[0]) * k;

/** The full kick node for kick i (0..4) of a drill. */
export function drillNode(id, i = 0, seed = 1, T = {}, rank = 1) {
  const def = drillById(id) || DRILLS[0];
  id = def.id;
  i = clamp(i | 0, 0, KICKS - 1);
  const k = i / (KICKS - 1);
  const ease = clamp(num(T?.drillEase, 1), 0.5, 2);
  const nodeSeed = hash32('drill', seed, id, i);
  const r = rng(nodeSeed);
  const d = lerp(BALANCE.dist[id], k) + r.range(-0.5, 0.5);
  const x = cm(r.range(-BALANCE.ballX[id], BALANCE.ballX[id]));
  const ball = { x, z: cm(Math.sqrt(d * d - x * x)) };
  const node = {
    id: `drill${i}`, row: 0, col: 0, next: [], type: 'train', danger: 1, seed: nodeSeed,
    bossName: null, bossId: null, opponent: 'Training ground', zone: null,
    ball,
    wall: { count: 0, jump: false, shift: 0, offset: 0 },
    keeper: { skill: 0, reach: 0.9, react: 0.45, reads: 0, twin: false, startX: 0 },
    wind: { x: cm(r.range(-1, 1)), z: 0 },
    rain: 0, wet: 0, kicks: 1, reward: { coins: 0, rarity: 0 },
    drill: { id, i, feeds: [...def.feeds], task: def.task },
  };

  if (id === 'bar') {
    node.bar = { band: cm(BALANCE.bar.band * ease) };
  } else if (id === 'hoops') {
    const H = BALANCE.hoop;
    const at = r.range(H.at[0], H.at[1]);
    const off = r.range(-H.off, H.off);
    const { r: right } = kickFrame(ball);
    node.hoop = {
      x: cm(ball.x * (1 - at) + right[0] * off),
      y: cm(r.range(H.y[0], H.y[1])),
      z: cm(ball.z * (1 - at) + right[1] * off),
      r: cm(lerp(H.r, k) * ease),
    };
  } else if (id === 'wall') {
    node.wall = { ...node.wall, count: BALANCE.wall.count, tall: cm(lerp(BALANCE.wall.tall, k)) };
  } else if (id === 'target') {
    const G = BALANCE.target;
    node.target = {
      r: cm(lerp(G.r, k) * ease), y: cm(r.range(G.y[0], G.y[1])),
      amp: cm(lerp(G.amp, k)), period: cm(lerp(G.period, k)), phase: cm(r.range(0, TAU)),
    };
  } else if (id === 'wet') {
    const W = BALANCE.wet;
    const skill = lerp(W.skill, k) / ease;
    node.type = 'storm';
    node.wall = { count: W.count, jump: false, shift: 0, offset: (x < 0 ? -1 : 1) * W.offset };
    node.keeper = {
      skill: cm(skill), reach: cm(clamp(0.95 + 0.25 * skill, 0.9, 1.35)), react: cm(clamp(0.38 - 0.2 * skill, 0.12, 0.45)),
      reads: cm(clamp(skill - 0.2, 0, 0.8)), twin: false, startX: cm(r.range(-0.6, 0.6)),
    };
    node.wind = { x: cm((r.chance(0.5) ? -1 : 1) * r.range(W.wind[0], W.wind[1])), z: cm(r.range(-1, 1)) };
    node.rain = 1;
    node.wet = 1;
  }
  return node;
}

/** Where the moving target is, `clock` seconds after the player started aiming. */
export function targetX(node, clock = 0) {
  const t = node?.target;
  return t ? t.amp * Math.sin(TAU * clock / t.period + t.phase) : 0;
}

// ---------- judge ----------

const SAY = {
  hoops: { 1: 'Through the hoop. The pole is impressed.', 0: 'Past the hoop. It did not move, for the record.' },
  bar: { 1: 'Bar. On purpose, this time.', 0.5: 'Post. Half marks for woodwork.', near: 'Through the tape. Half marks for nearly.', 0: 'Nowhere near the bar. It sends thanks.' },
  wall: { 1: 'Over, round and in. The dummies say nothing.', 0: 'Not in. The dummies take the credit.' },
  target: { 1: 'Target hit. It had it coming.', 0: 'Missed the target. It slid on, unbothered.' },
  wet: { 1: 'In, rain and all.', 0: 'Not in. Blame the weather, quietly.' },
};

/** First point where the path goes from the positive side of dist() to the other. -> { p, t } | null */
function crossing(points, dist) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const da = dist(a.p), db = dist(b.p);
    if (da > 0 && db <= 0) {
      const u = da / (da - db);
      return { p: [0, 1, 2].map((j) => a.p[j] + (b.p[j] - a.p[j]) * u), t: a.t + (b.t - a.t) * u };
    }
  }
  return null;
}

/** Works on a part-finished sim too: a hit only ever appears, it never goes away. */
export function judge(node, { frames = [], events = [], outcome = null, clock = 0 } = {}) {
  const id = node?.drill?.id;
  let hit = 0, near = false;
  if (id === 'bar') {
    if (events.some((e) => e.type === 'bar')) hit = 1;
    else if (events.some((e) => e.type === 'post')) hit = 0.5;
    else if (node.bar && events.some((e) => (e.type === 'goal' || e.type === 'out') && Math.abs(e.p[2]) < 0.05
      && Math.abs(e.p[0]) <= HALF && Math.abs(e.p[1] - BAR - POST_R) <= node.bar.band)) { hit = 0.5; near = true; }
  } else if (id === 'wall' || id === 'wet') {
    hit = outcome === 'goal' || events.some((e) => e.type === 'goal') ? 1 : 0;
  } else if (id === 'hoops' && node.hoop) {
    const h = node.hoop, { f, r } = kickFrame(node.ball);
    const at = crossing(frames, (p) => (h.x - p[0]) * f[0] + (h.z - p[2]) * f[1]);
    if (at && Math.hypot((at.p[0] - h.x) * r[0] + (at.p[2] - h.z) * r[1], at.p[1] - h.y) <= h.r) hit = 1;
  } else if (id === 'target' && node.target) {
    // the goal and out events carry the exact point on the line, frames only every 2nd tick
    const line = events.find((e) => (e.type === 'goal' || e.type === 'out') && Math.abs(e.p[2]) < 0.05);
    const at = line || crossing(frames, (p) => p[2]);
    const t = node.target;
    if (at && Math.hypot(at.p[0] - targetX(node, num(clock, 0) + at.t), at.p[1] - t.y) <= t.r) hit = 1;
  }
  return { hit, text: (SAY[id] || SAY.wet)[near ? 'near' : hit] };
}

// ---------- medals and xp ----------

export function medalFor(score, T = {}) {
  let got = null;
  for (const m of MEDALS) {
    if (score >= num(T?.[`drill${m[0].toUpperCase()}${m.slice(1)}`], BALANCE.medal[m])) got = m;
  }
  return got;
}

export function drillXp(medal, repeat, T = {}) {
  const base = BALANCE.xp[medal || 'none'] ?? BALANCE.xp.none;
  return Math.round(base * num(T?.drillXp, 1) * (repeat ? num(T?.drillRepeat, BALANCE.repeat) : 1));
}

/** Rows for the hub list. best = { id: medal }, last = the drill played last. */
export function drillVM(best = {}, last = null, T = {}) {
  return DRILLS.map((d) => ({
    id: d.id, name: d.name, text: d.text, task: d.task, icon: d.icon,
    feeds: d.feeds.map((f) => f[0].toUpperCase() + f.slice(1)),
    best: best?.[d.id] || null, last: last === d.id,
    xp: Object.fromEntries(MEDALS.map((m) => [m, drillXp(m, last === d.id, T)])),
  }));
}

// ---------- the bot ----------

// kicks a person would try, all with the plain curl shot; `solve` is what gets adjusted for height
const BASES = [];
for (const [power, pitch, solve, sides] of [
  [0.4, 0.32, 'pitch', [-0.7, -0.3, 0.3, 0.7]], [0.62, 0.21, 'pitch', [-0.6, 0.6]], [0.4, 0.42, 'power', [-0.5, 0.5]],
]) {
  for (const side of sides) BASES.push({ shot: 'curl', side, top: 0.3, power, pitch, solve });
}

/** Aim one base kick at a point: { dist(p) signed distance to the aim plane, lat(p), y, far, yaw }. */
function solveAim(base, aim, node, mods, T, path) {
  const { solve, ...inp } = { ...base, yaw: aim.yaw, quality: 1 };
  const [lo, hi] = solve === 'power' ? [0, 1] : [0.03, 0.55];
  let miss = 99, time = 9, pts = null, last = null;
  for (let it = 0; it < 5; it++) {
    const got = cross(path(inp, node, mods, T), aim);
    pts = got.pts;
    if (!got.at) { // fell short or flew off
      miss = 50;
      inp.power = clamp(inp.power + 0.1, 0, 1);
      last = null;
      continue;
    }
    const ex = -aim.lat(got.at), ey = aim.y - got.at[1];
    miss = Math.hypot(ex, ey);
    time = got.t;
    if (miss < 0.12 || it === 4) break;
    inp.yaw = clamp(inp.yaw + Math.atan2(ex, aim.far), -0.8, 0.8);
    // secant step on the height variable, with a sane first guess
    let gain = solve === 'power' ? aim.far * 0.5 : aim.far;
    if (last && Math.abs(inp[solve] - last.v) > 1e-4) {
      const g = (got.at[1] - last.y) / (inp[solve] - last.v);
      if (Math.abs(g) > 1) gain = g;
    }
    last = { v: inp[solve], y: got.at[1] };
    inp[solve] = clamp(inp[solve] + clamp(ey / gain, -0.08, 0.08), lo, hi);
  }
  return { inp, miss, time, pts };
}

function cross(a, aim) {
  const pts = [];
  for (let i = 0; i < a.length; i += 3) pts.push([a[i], a[i + 1], a[i + 2]]);
  for (let i = 1; i < pts.length; i++) {
    const da = aim.dist(pts[i - 1]), db = aim.dist(pts[i]);
    if (da > 0 && db <= 0) {
      const u = da / (da - db);
      return { pts, at: pts[i - 1].map((v, j) => v + (pts[i][j] - v) * u), t: (i - 1 + u) * STEP };
    }
  }
  return { pts, at: null, t: 9 };
}

/** Smallest room (m) between a path and the standing wall; below 0 = blocked. */
function wallRoom(pts, node) {
  const w = node.wall;
  if (!w?.count) return 1;
  const { f, r } = kickFrame(node.ball);
  const top = num(w.tall, 1.84);
  let room = 1;
  for (let k = 0; k < w.count; k++) {
    const s = num(w.offset, 0) + (k - (w.count - 1) / 2) * SPACING;
    const x = node.ball.x + f[0] * WALL_DIST + r[0] * s, z = node.ball.z + f[1] * WALL_DIST + r[1] * s;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dz = b[2] - a[2];
      const u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const side = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z) - PLAYER_R - R;
      room = Math.min(room, Math.max(side, a[1] + (b[1] - a[1]) * u - R - top));
    }
  }
  return room;
}

const yawTo = (node, x, z) => {
  const { f, r } = kickFrame(node.ball);
  const dx = x - node.ball.x, dz = z - node.ball.z;
  return Math.atan2(dx * r[0] + dz * r[1], dx * f[0] + dz * f[1]);
};
const goalAim = (node, x, y, z = 0) => ({
  y, yaw: yawTo(node, x, z), far: Math.hypot(x - node.ball.x, z - node.ball.z),
  dist: (p) => p[2] - z, lat: (p) => p[0] - x, x,
});

function aimsFor(node) {
  const id = node.drill?.id;
  if (id === 'hoops') {
    const h = node.hoop, { f, r } = kickFrame(node.ball);
    return [{
      y: h.y, yaw: yawTo(node, h.x, h.z), far: Math.hypot(h.x - node.ball.x, h.z - node.ball.z),
      dist: (p) => (h.x - p[0]) * f[0] + (h.z - p[2]) * f[1],
      lat: (p) => (p[0] - h.x) * r[0] + (p[2] - h.z) * r[1],
    }];
  }
  // just in front of the frame, so the solver is not thrown by its own bounce
  if (id === 'bar') return [goalAim(node, ((node.seed % 5) - 2) * 0.5, BAR + POST_R, 0.19)];
  if (id === 'target') return [-1, 1].map((s) => goalAim(node, s * node.target.amp * 0.92, node.target.y));
  const startX = num(node.keeper?.startX, 0);
  const away = Math.abs(startX) > 0.15 ? -Math.sign(startX) : null;
  const out = [];
  for (const sx of [-1, 1]) {
    for (const y of [1.85, 0.75]) out.push({ ...goalAim(node, sx * (HALF - 0.75), y), bonus: sx === away ? 1 : 0 });
  }
  return out;
}

/** The kick a sensible player would pick, with no hand error. -> { inp, time, x } */
function plan(node, mods, T, path) {
  const id = node.drill?.id;
  const m = mods || {};
  const bases = [...BASES];
  if (m.shots?.includes('dip')) bases.push({ shot: 'dip', side: 0, top: 0.5, power: 0.6, pitch: 0.27, solve: 'pitch' });
  const aims = aimsFor(node);
  let top = [];
  for (const aim of aims) {
    for (const base of bases) {
      const s = solveAim(base, aim, node, m, T, path);
      const room = id === 'wall' || id === 'wet' ? wallRoom(s.pts, node) : 1;
      // a player who can see a keeper prefers the far corner and a quick ball
      const score = -Math.min(s.miss, 8) * 6 + Math.min(room, 0.3) * 14 + (aim.bonus || 0) - (id === 'wet' ? s.time * 3 : 0);
      top.push({ ...s, aim, room, score });
    }
  }
  top.sort((a, b) => b.score - a.score);
  top = top.slice(0, 5);
  // of the kicks that work, take the one that forgives a shaky foot
  let best = null;
  for (const c of top) {
    let spread = 0, blocked = 0;
    for (const [key, dv] of [['pitch', 0.02], ['pitch', -0.02], ['power', 0.035], ['power', -0.035], ['side', 0.08], ['side', -0.08]]) {
      const got = cross(path({ ...c.inp, [key]: c.inp[key] + dv }, node, m, T), c.aim);
      spread += got.at ? Math.min(2, Math.hypot(c.aim.lat(got.at), c.aim.y - got.at[1])) : 2;
      if ((id === 'wall' || id === 'wet') && wallRoom(got.pts, node) < 0) blocked++;
    }
    const score = c.score - spread * 0.8 - blocked * 0.7;
    if (!best || score > best.final) best = { ...c, final: score };
  }
  return best;
}

/** Bot kick for a drill: solve a clean kick, then add the same hand error autoInput uses. Uses 7 values of r. */
export function autoDrill(node, mods, T, r, skill = 0.7, launchers = null) {
  const n = [];
  for (let i = 0; i < 7; i++) n.push(r() * 2 - 1);
  const path = launchers?.predict || predict;
  const best = plan(node, mods, T, path);
  const e = 0.18 + 0.55 * (1 - clamp(skill, 0, 1));
  const out = {
    yaw: best.inp.yaw + n[1] * 0.17 * e,
    pitch: clamp(best.inp.pitch + n[2] * 0.11 * e, 0.03, 0.55),
    power: clamp(best.inp.power + n[3] * 0.15 * e, 0, 1),
    side: clamp(best.inp.side + n[4] * 0.35 * e, -1, 1),
    top: clamp(best.inp.top + n[5] * 0.3 * e, -1, 1),
    shot: best.inp.shot,
    quality: clamp(1 - e * 0.95, 0, 1),
  };
  if (node.target) {
    // wait for the board: strike so that it arrives at the aim point with the ball, give or take the timing
    const { amp, period, phase } = node.target;
    const at = (Math.asin(clamp(best.aim.x / amp, -1, 1)) - phase) * period / TAU - best.time;
    out.clock = ((at % period) + period) % period + period + n[6] * 0.25 * e;
  }
  return out;
}
