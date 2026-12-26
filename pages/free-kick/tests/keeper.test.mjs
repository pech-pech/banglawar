import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createKeepers, createWall } from '../src/keeper.js';

const T = { keeperSkill: 1, keeperReact: 1, keeperReach: 1, keeperRead: 1, wallJump: 0.55, wallCountAdd: 0 };
function mkr(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const nodeOf = (over = {}, extra = {}) => ({ type: 'league', ball: { x: 0, z: 22 }, wall: { count: 4, jump: true, shift: 0, offset: 0 },
  keeper: { skill: 0.6, reach: 1.15, react: 0.25, reads: 0.5, twin: false, startX: 0, ...over }, bossId: null, ...extra });

// Constant acceleration ball aimed to cross the goal line at (tx, ty).
function ballTo(tx, ty, speed, { curl = 0, dip = 0, shot = 'driver', from = [0, 0.11, 22] } = {}) {
  const d = Math.hypot(tx - from[0], from[2]), dur = d / speed, a = [curl, -9.81 - dip, 0];
  const v = [0, 1, 2].map((i) => ([tx, ty, 0][i] - from[i] - 0.5 * a[i] * dur * dur) / dur);
  return { p: from.slice(), v, w: [0, 0, 0], a, t: 0, shot, alive: true };
}
function move(ball, dt) {
  for (let i = 0; i < 3; i++) { ball.v[i] += ball.a[i] * dt; ball.p[i] += ball.v[i] * dt; }
  if (ball.p[1] < 0.11) { ball.p[1] = 0.11; ball.v[1] = Math.abs(ball.v[1]) * 0.55; }
}
function segDist(p, a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const u = l ? Math.max(0, Math.min(1, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l)) : 0;
  return Math.hypot(w[0] - u * d[0], w[1] - u * d[1], w[2] - u * d[2]);
}
function simulate(node, ball, seed, { dt = 1 / 120, mods, each, pre = 1 } = {}) {
  const ks = createKeepers(node, T, mkr(seed), mods);
  for (let t = 0; t < pre; t += dt) for (const k of ks) { k.preKick(dt); each?.(k); }
  for (const k of ks) k.onStrike(ball);
  let saved = false;
  for (let t = 0; t < 4; t += dt) {
    for (const k of ks) { k.update(dt, ball); each?.(k); }
    move(ball, dt);
    if (ball.p[2] > -0.1) for (const k of ks) for (const c of k.colliders()) if (segDist(ball.p, c.a, c.b) < c.r + 0.11) saved = true;
    if (saved || ball.p[2] < -1) {
      if (each) {   // keep animating after the outcome
        ball.a = [0, -9.81, 0]; ball.v = saved ? [ball.v[0] * 0.3, 3, 6] : [0, 0, 0];
        for (let u = 0; u < 2.5; u += dt) { for (const k of ks) { k.update(dt, ball); each(k); } move(ball, dt); }
      }
      break;
    }
  }
  return { saved, ks };
}
function rate(node, shot, n = 120) {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const r = mkr(1000 + i), side = i % 2 ? 1 : -1;
    const [x, y, speed, opts] = shot(r, side);
    s += simulate(node, ballTo(x, y, speed, opts), i + 1).saved ? 1 : 0;
  }
  return s / n;
}
const pct = (v) => `${Math.round(v * 100)}%`.padStart(4);
const corner = (gap, speed, opts) => (r, side) => [side * (3.66 - gap), r() < 0.5 ? 0.4 : 1.9, speed, typeof opts === 'function' ? opts(side) : opts];

test('save rates by ball speed and corner distance', () => {
  const gaps = [0.3, 0.8, 1.5, 2.3, 3.2], speeds = [18, 22, 26, 30];
  const table = {};
  console.log('straight shots, skill 0.6. columns: metres inside the post ' + gaps.join(' / '));
  for (const s of speeds) {
    table[s] = gaps.map((g) => rate(nodeOf(), corner(g, s)));
    console.log(`  ${s} m/s ${table[s].map(pct).join(' ')}`);
  }
  for (const skill of [0.2, 1]) console.log(`  skill ${skill} at 24: ` + gaps.map((g) => pct(rate(nodeOf({ skill }), corner(g, 24)))).join(' '));
  for (const [label, opts] of [['curl 7', (side) => ({ curl: side * 7, shot: 'curl' })], ['dip 8', { dip: 8, shot: 'dip' }]]) {
    console.log(`  ${label}, gap 0.6: ` + speeds.map((s) => `${s}:${pct(rate(nodeOf(), corner(0.6, s, opts)))}`).join(' '));
  }
  assert.ok(table[26][0] < 0.25, 'fast corners beat the keeper');
  assert.ok(table[22][4] > 0.9, 'central shots are saved');
  assert.ok(table[30][0] <= table[18][0] + 0.05);
});

test('lazy centre balls are saved nearly always', () => {
  for (const skill of [0.2, 0.6, 1]) {
    const v = rate(nodeOf({ skill }), (r) => [r() * 2 - 1, 0.3 + r() * 1.5, 15 + r() * 3], 200);
    console.log(`  lazy centre skill ${skill}: ${pct(v)}`);
    assert.ok(v >= 0.95);
  }
});

test('a bend the keeper cannot read beats him more', () => {
  const node = nodeOf({ reads: 0.2 });
  const straight = rate(node, corner(0.9, 23));
  const curl = rate(node, corner(0.9, 23, (side) => ({ curl: -side * 8, shot: 'curl' })));
  console.log(`  low reads: straight ${pct(straight)} bending ${pct(curl)}`);
  assert.ok(curl <= straight + 0.05);
});

test('bosses, twins, train', () => {
  const shot = corner(0.7, 24);
  const base = rate(nodeOf(), shot), oct = rate(nodeOf({}, { bossId: 'octopus' }), shot);
  const tw = nodeOf({ twin: true }, { bossId: 'twins' }), rd = nodeOf({}, { bossId: 'reader' });
  const twins = createKeepers(tw, T, mkr(1));
  console.log(`  gap 0.7 at 24: league ${pct(base)} octopus ${pct(oct)} twins ${pct(rate(tw, shot))}`);
  console.log(`  reader gap 0.9: curl ${pct(rate(rd, corner(0.9, 23, (side) => ({ curl: side * 7, shot: 'curl' }))))} dip ${pct(rate(rd, corner(0.9, 23, { dip: 9, shot: 'dip' })))}`);
  assert.ok(oct > base);
  assert.equal(twins.length, 2);
  assert.ok(twins[0].state.x < 0 && twins[1].state.x > 0);
  assert.ok(createKeepers(rd, T, mkr(1))[0].reads >= 0.95);
  assert.equal(createKeepers(nodeOf({}, { type: 'train' }), T, mkr(1)).length, 0);
});

test('state is continuous, speeds capped, side never flips', () => {
  const max = new Array(7).fill(0);
  for (const dt of [1 / 120, 1 / 60]) {
    for (let i = 0; i < 80; i++) {
      const r = mkr(i + 7), side = new Map(), prev = new Map();
      const node = nodeOf({ skill: r(), twin: i % 8 === 0 });
      const b = ballTo(r() * 7 - 3.5, 0.15 + r() * 2.2, 15 + r() * 17, { curl: r() * 14 - 7, dip: r() * 8 });
      simulate(node, b, i, { dt, each(k) {
        const s = k.state, cur = [s.x, s.y, s.bodyTilt, ...s.hands, s.lean], p = prev.get(k);
        assert.ok(cur.every(Number.isFinite));
        if (p) cur.forEach((v, j) => { max[j] = Math.max(max[j], Math.abs(v - p[j]) / dt); });
        prev.set(k, cur);
        if (s.commit) { if (!side.has(k)) side.set(k, s.diveSide); assert.equal(s.diveSide, side.get(k)); }
      } });
    }
  }
  const names = ['x', 'y', 'tilt', 'handX', 'handY', 'handZ', 'lean'], lim = [7.5, 5, 8, 15, 14, 1, 7];
  console.log('  max rate /s: ' + names.map((n, j) => `${n} ${max[j].toFixed(1)}`).join(', '));
  max.forEach((v, j) => assert.ok(v <= lim[j], `${names[j]} rate ${v}`));
});

test('phases read like a person, and reaction time is respected', () => {
  const seen = [];
  let committedAt = null, n = 0;
  simulate(nodeOf({ react: 0.3 }), ballTo(3, 1, 24), 3, { each(k) {
    const s = k.state;
    if (seen.at(-1) !== s.phase) seen.push(s.phase);
    n += 1;
    if (s.commit && committedAt === null) committedAt = (n - 120) / 120;
  } });
  console.log('  phases:', seen.join(' > '), '| commit at', committedAt.toFixed(2), 's');
  for (const p of ['set', 'read', 'dive', 'land', 'recover']) assert.ok(seen.includes(p), p);
  assert.ok(committedAt >= 0.3);
});

test('wrong-footed keeper is beaten', () => {
  let beaten = false;
  const b = ballTo(1.6, 1, 22);
  const [k] = createKeepers(nodeOf(), T, mkr(2));
  k.onStrike(b);
  for (let i = 0; i < 200; i++) {
    if (k.state.commit && b.v[0] > 0) b.v[0] = -14;
    k.update(1 / 120, b);
    move(b, 1 / 120);
    if (k.state.phase === 'beaten') beaten = true;
  }
  assert.ok(beaten);
});

test('wall: position, jump, freeze, shift', () => {
  const run = (node, mods) => {
    const w = createWall(node, T, mkr(5), mods);
    let top = 0;
    for (let i = 0; i < 60; i++) w.update(1 / 120);
    w.onStrike();
    for (let i = 0; i < 180; i++) { w.update(1 / 120); top = Math.max(top, ...w.players.map((p) => p.jumpY)); }
    return { w, top };
  };
  const a = run(nodeOf());
  assert.equal(a.w.players.length, 4);
  assert.ok(Math.abs(a.w.players.reduce((s, p) => s + p.z, 0) / 4 - (22 - 9.15)) < 1e-9);
  assert.ok(a.top > 0.4 && a.top < 0.65);
  assert.equal(a.w.colliders().length, 4);
  assert.equal(run(nodeOf(), { wallFreeze: true }).top, 0);
  const m = createWall(nodeOf({}, { wall: { count: 3, jump: false, shift: 1, offset: 0.4 } }), T, mkr(1));
  const before = m.players[0].x;
  let last = before, lean = 0;
  for (let i = 0; i < 240; i++) {
    if (i === 120) m.onStrike();
    m.update(1 / 120);
    assert.ok(Math.abs(m.players[0].x - last) < 0.02);
    assert.ok(Math.abs(m.players[0].lean - lean) < 0.01);
    last = m.players[0].x; lean = m.players[0].lean;
  }
  assert.notEqual(last, before);
  assert.equal(createWall(nodeOf({}, { wall: { count: 0 } }), T, mkr(1)).players.length, 0);
});
