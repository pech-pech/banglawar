/* Maker self-test MA: plain node + vm, fake LD and fake ctx. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');

function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let game;
const LD = {
  pal: new Proxy({}, { get: () => '#000' }),
  mulberry32,
  ringScore: (d, r) => (d > r ? 0 : Math.max(1, 10 - Math.floor((d / r) * 10))),
  drawTarget() {}, drawArrow() {}, pop() {},
  registerGame(g) { game = g; },
};
let clock = 0; // fake ms clock
vm.runInNewContext(src, { window: { LD, performance: { now: () => clock } }, Math, console });

const fakeG = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : fakeG),
  set: () => true,
  apply: () => fakeG,
});

function mkCtx(seed, stage, opts = {}) {
  const tw = Object.fromEntries(game.tweaks.map((t) => [t.key, t.def]));
  Object.assign(tw, opts.tw);
  return {
    g: fakeG, W: opts.W || 475, H: opts.H || 582, rng: mulberry32(seed), stage,
    arrows: 5, paused: false, fired: 0, shots: [],
    perk: (id) => (opts.perks || {})[id] || 0,
    tw: (k) => tw[k],
    canFire() { return this.arrows > 0 && !this.paused; },
    fire() { if (!this.canFire()) return false; this.arrows--; this.fired++; return true; },
    shot(points, info) { this.shots.push({ points, info }); },
  };
}

function step(c, n) {
  for (let i = 0; i < n; i++) { clock += 1000 / 60; game.frame(1 / 60, c); }
}
// finger position for a launch at screen angle ang (rad, up positive) and power 0..1, drag starting at 250,300
function finger(c, ang, power) {
  const len = power * 0.32 * Math.min(c.W, c.H);
  return [250 - Math.cos(ang) * len, 300 + Math.sin(ang) * len];
}
// fly: frames to run after release (600 = stop early once the arrow has reported)
function loose(c, ang, power, fly = 600) {
  const [ex, ey] = finger(c, ang, power);
  game.down(250, 300, c); game.move(ex, ey, c); step(c, 6); game.up(ex, ey, c);
  const before = c.shots.length;
  for (let i = 0; i < fly; i++) {
    step(c, 1);
    if (fly === 600 && c.shots.length > before && i > 30) break;
  }
}

function tryShot(seed, stage, ang, power, opts) {
  const c = mkCtx(seed, stage, opts);
  game.stage(c);
  loose(c, ang, power);
  assert.strictEqual(c.shots.length, c.fired, 'one shot per fire');
  assert.strictEqual(c.fired, 1);
  return c.shots[0];
}

const deg = Math.PI / 180;

// 40 drags: 24 coarse, 16 refining around the best. Returns the best aim.
function search(seed, stage, rnd) {
  let best = { score: -Infinity };
  const tryAim = (ang, power) => {
    const s = tryShot(seed, stage, ang, power);
    const near = s.info.dy === null ? 99 : Math.abs(s.info.dy);
    const score = s.points * 100 - near;
    if (score > best.score) best = { score, ang, power, points: s.points };
  };
  for (const a of [-5, 8, 20, 32, 45, 58]) for (const p of [0.45, 0.6, 0.75, 0.9]) tryAim(a * deg, p);
  for (let i = 0; i < 16; i++) {
    const k = i < 8 ? 1 : 0.35;
    tryAim(best.ang + (rnd() - 0.5) * 12 * deg * k, Math.min(1, best.power + (rnd() - 0.5) * 0.12 * k));
  }
  return best;
}

// bot = best of 40 (perfect memory). careful = same aim with a human hand wobble (1 deg, 1.2% power).
function measure(stage, seeds = 40) {
  const rnd = mulberry32(99 + stage);
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  let bot = 0, careful = 0, n = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const best = search(seed, stage, rnd);
    bot += best.points;
    for (let i = 0; i < 12; i++, n++) {
      careful += tryShot(seed, stage, best.ang + gauss() * 1.0 * deg, Math.min(1, best.power + gauss() * 0.012)).points;
    }
  }
  return { bot: bot / seeds, careful: careful / n };
}

let fails = 0;
function test(name, fn) {
  try { fn(); console.log('PASS', name); } catch (e) { fails++; console.log('FAIL', name, e.stack); }
}

test('5 perks, exact ids', () => {
  assert.strictEqual(game.perks.map((p) => p.id).join(), 'heavy,split,sight,fletch,bullseye');
  assert.strictEqual(game.perks.map((p) => p.max).join(), '3,1,2,2,2');
  for (const p of game.perks) assert(p.desc.length <= 48, p.desc);
  assert.strictEqual(game.how.length, 3);
});
test('7 tweaks, defaults in range', () => {
  assert.strictEqual(game.tweaks.map((t) => t.key).join(), 'gravity,powerMax,windMax,previewLen,targetR,distMin,distGrow');
  for (const t of game.tweaks) assert(t.def >= t.min && t.def <= t.max && t.step > 0, t.key);
});
test('no Math.random', () => assert(!src.includes('Math.random')));
for (const stage of [1, 3, 6, 10]) {
  test('stage ' + stage + ': one shot per fire, finite points (475x582 and 344x826)', () => {
    for (const [W, H] of [[475, 582], [344, 826]]) {
      const c = mkCtx(7, stage, { W, H });
      game.stage(c);
      for (const [a, p] of [[10, 0.6], [30, 0.7], [70, 1], [-20, 0.5], [2, 0.45]]) loose(c, a * deg, p, 601);
      assert.strictEqual(c.fired, 5);
      assert.strictEqual(c.shots.length, 5);
      for (const s of c.shots) assert(Number.isFinite(s.points) && s.points >= 0, String(s.points));
    }
  });
}
test('cancel() drops the drag: no fire', () => {
  const c = mkCtx(3, 1);
  game.stage(c);
  const [x, y] = finger(c, 0.3, 0.8);
  game.down(250, 300, c); game.move(x, y, c); step(c, 6);
  game.cancel(c);
  game.up(x, y, c); step(c, 200);
  assert.strictEqual(c.fired, 0);
  assert.strictEqual(c.shots.length, 0);
});
test('short pull (< 40 px) and backward pull: no fire', () => {
  const c = mkCtx(3, 1);
  game.stage(c);
  game.down(250, 300, c); game.move(250 - 39, 300, c); step(c, 6); game.up(250 - 39, 300, c);
  loose(c, Math.PI, 0.6, 5);
  assert.strictEqual(c.fired, 0);
  game.down(250, 300, c); game.move(250 - 41, 300, c); step(c, 6); game.up(250 - 41, 300, c);
  assert.strictEqual(c.fired, 1);
});
test('lift jitter ignored; returning to the cancel zone still cancels', () => {
  const run = (jitter) => {
    const c = mkCtx(3, 1);
    game.stage(c);
    const [x, y] = finger(c, 8 * deg, 0.75);
    game.down(250, 300, c); game.move(x, y, c); step(c, 12);
    if (jitter) { game.move(x + 9, y - 14, c); step(c, 1); game.up(x + 11, y - 18, c); } else game.up(x, y, c);
    step(c, 600);
    return JSON.stringify(c.shots);
  };
  assert.strictEqual(run(true), run(false));
  const c = mkCtx(3, 1);
  game.stage(c);
  const [x, y] = finger(c, 8 * deg, 0.75);
  game.down(250, 300, c); game.move(x, y, c); step(c, 12);
  game.move(250, 302, c); game.up(250, 302, c);
  assert.strictEqual(c.fired, 0);
});
test('paused does not move arrows', () => {
  const c = mkCtx(3, 1);
  game.stage(c);
  loose(c, 0.3, 0.6, 2);
  c.paused = true;
  step(c, 600);
  assert.strictEqual(c.shots.length, 0);
  c.paused = false;
  step(c, 600);
  assert.strictEqual(c.shots.length, 1);
});
test('arrows in flight together all report', () => {
  const c = mkCtx(5, 6);
  game.stage(c);
  for (let i = 0; i < 5; i++) loose(c, (10 + i * 8) * deg, 0.7, 3);
  step(c, 600);
  assert.strictEqual(c.shots.length, 5);
});
test('same seed, same points', () => {
  const run = () => {
    const c = mkCtx(42, 6);
    game.stage(c);
    for (let i = 0; i < 5; i++) loose(c, (8 + i * 6) * deg, 0.65 + i * 0.05);
    return JSON.stringify(c.shots);
  };
  assert.strictEqual(run(), run());
});
test('split perk: one shot per fire, points summed', () => {
  const best = search(11, 1, mulberry32(1));
  const one = tryShot(11, 1, best.ang, best.power).points;
  const tri = tryShot(11, 1, best.ang, best.power, { perks: { split: 1 } });
  assert(tri.points >= one && one > 0, tri.points + ' vs ' + one);
  const c = mkCtx(11, 6, { perks: { split: 1, heavy: 3, fletch: 2, sight: 2, bullseye: 2 } });
  game.stage(c);
  for (let i = 0; i < 5; i++) loose(c, (10 + i * 7) * deg, 0.7);
  assert.strictEqual(c.fired, 5);
  assert.strictEqual(c.shots.length, 5);
});

const res = {};
for (const s of [1, 3, 6, 10]) {
  res[s] = measure(s);
  console.log(`bot stage ${s}: best-of-40 ${res[s].bot.toFixed(2)}, careful hand ${res[s].careful.toFixed(2)}, par ${game.par(s).toFixed(2)}`);
}
test('bot avg >= par on stage 1', () => assert(res[1].bot >= game.par(1)));
test('careful hand beats par on stages 1 and 3', () => { for (const s of [1, 3]) assert(res[s].careful >= game.par(s), 'stage ' + s); });
test('careful hand roughly meets par on stage 6', () => assert(Math.abs(res[6].careful - game.par(6)) < 0.8));
process.exit(fails ? 1 : 0);
