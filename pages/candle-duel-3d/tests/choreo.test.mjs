import test from 'node:test';
import assert from 'node:assert/strict';
import { createChoreo } from '../src/choreo.js';

const cfg = { swapEvery1: 3.4, swapEvery2: 2.2, swapEvery3: 1.3, swapSec1: 2.4, swapSec2: 1.7, swapSec3: 1.0, weaveAmp: .1, weaveHz: .35, demScale1: 1, demScale2: .85, demScale3: .7 };
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const make = (ramp, seed, c = cfg) => createChoreo({ rnd: seeded(seed), cfg: c, ramp });
const SEEDS = Array.from({ length: 40 }, (_, i) => 11 + i * 7919);
const SECS = 20;

function run(ramp, seed, dt = 1 / 60, c = cfg) {
  const ch = make(ramp, seed, c), frames = [ch.slots.map(s => ({ ...s }))];
  let firstSwap = null, overlap = 0;
  for (let i = 1; i <= Math.round(SECS / dt); i++) {
    ch.update(dt);
    if (firstSwap === null && ch.swaps) firstSwap = i * dt;
    if (ch.slots.every(s => Math.abs(s.v) > .02)) overlap++;
    frames.push(ch.slots.map(s => ({ ...s })));
  }
  return { ch, frames, firstSwap, overlap };
}
// times two Dementors pass each other left/right
function crossings(frames) {
  let n = 0;
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    let side = Math.sign(frames[0][a].u - frames[0][b].u);
    for (const f of frames) {
      const d = f[a].u - f[b].u;
      if (Math.abs(d) > .25 && Math.sign(d) !== side) { side = Math.sign(d); n++; }
    }
  }
  return n;
}
const travel = frames => frames.slice(1).reduce((sum, f, i) => sum + f.reduce((s, p, k) => s + Math.hypot(p.u - frames[i][k].u, p.v - frames[i][k].v), 0), 0);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

test('same seed gives the same path, different seeds differ', () => {
  for (const ramp of [1, 2, 3]) {
    assert.deepEqual(run(ramp, 5).frames, run(ramp, 5).frames);
    assert.notDeepEqual(run(ramp, 5).frames.at(-1).concat(run(ramp, 5).frames[300]), run(ramp, 6).frames.at(-1).concat(run(ramp, 6).frames[300]));
  }
});

test('no jumps and always in bounds', () => {
  for (const ramp of [1, 2, 3]) for (const seed of SEEDS) for (const dt of [1 / 60, 1 / 30]) {
    const { frames } = run(ramp, seed, dt);
    for (let i = 0; i < frames.length; i++) for (let k = 0; k < 4; k++) {
      const p = frames[i][k];
      assert.ok(Math.abs(p.u) <= 1.05 + 1e-9 && Math.abs(p.v) <= 1 + 1e-9, `bounds r${ramp} ${p.u} ${p.v}`);
      if (i) assert.ok(Math.hypot(p.u - frames[i - 1][k].u, p.v - frames[i - 1][k].v) <= .12 * dt * 60 + 1e-9, `jump r${ramp} seed ${seed}`);
    }
  }
});

test('every ramp swaps, starting within 0.6 s, with real crossings', () => {
  for (const ramp of [1, 2, 3]) for (const seed of SEEDS) {
    const { ch, frames, firstSwap } = run(ramp, seed);
    assert.ok(firstSwap <= .6, `first swap ${firstSwap}`);
    assert.ok(ch.swaps >= [0, 5, 8, 13][ramp], `r${ramp} swaps ${ch.swaps}`);
    assert.ok(crossings(frames) >= ch.swaps - 2, `r${ramp} crossings ${crossings(frames)} of ${ch.swaps}`);
  }
});

test('ramp 1 trades neighbours only; never the same pair twice in a row', () => {
  for (const ramp of [1, 2, 3]) for (const seed of SEEDS) {
    const ch = make(ramp, seed, { ...cfg, weaveAmp: 0 });
    let moving = [], prev = '';
    for (let i = 0; i < 1200; i++) {
      const before = ch.swaps, was = ch.slots.map(s => ({ ...s }));
      ch.update(1 / 60);
      if (ch.swaps === before) continue;
      ch.update(.25); ch.update(.2);                    // the second of the pair may start a little late
      moving = [0, 1, 2, 3].filter(k => Math.abs(ch.slots[k].v) > 0 && Math.abs(was[k].v) < 1e-9);
      if (ramp === 3 || moving.length !== 2) continue;
      if (ramp === 1) assert.ok(Math.abs(Math.abs(was[moving[0]].u - was[moving[1]].u) - 2 / 3) < .01, 'not neighbours');
      assert.notEqual(moving.join(), prev);
      prev = moving.join();
    }
  }
});

test('ramp 3 is clearly faster and overlaps swaps; ramp 2 weaves', () => {
  const stat = ramp => SEEDS.map(s => run(ramp, s));
  const [a, b, c] = [stat(1), stat(2), stat(3)];
  const sp = x => mean(x.map(r => travel(r.frames))), sw = x => mean(x.map(r => r.ch.swaps));
  assert.ok(sp(c) > sp(a) * 2.2 && sp(c) > sp(b) * 1.3, `travel ${sp(a)} ${sp(b)} ${sp(c)}`);
  assert.ok(sw(c) > sw(b) * 1.4 && sw(b) > sw(a) * 1.3, `swaps ${sw(a)} ${sw(b)} ${sw(c)}`);
  assert.ok(mean(c.map(r => r.overlap)) > 30, 'ramp 3 overlaps ' + mean(c.map(r => r.overlap)));
  assert.equal(a[0].overlap + b[0].overlap, 0);
  console.log('travel u', [a, b, c].map(x => +sp(x).toFixed(1)), 'swaps/20s', [a, b, c].map(x => +sw(x).toFixed(1)));
});

test('never three in one place, and two on top of each other only briefly', () => {
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], worst = {};
  for (const ramp of [1, 2, 3]) {
    const body = .48 * cfg['demScale' + ramp], limit = [0, 9, .35, .25][ramp];   // .48 u = body width on the narrowest phone
    let span = 9, long = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { frames } = run(ramp, seed * 7919 + 3, 1 / 120), hold = pairs.map(() => 0);
      for (const f of frames) {
        const u = f.map(s => s.u).sort((a, b) => a - b);
        span = Math.min(span, (u[2] - u[0]) / body, (u[3] - u[1]) / body);
        pairs.forEach(([a, b], k) => { hold[k] = Math.abs(f[a].u - f[b].u) < body / 2 ? hold[k] + 1 / 120 : 0; long = Math.max(long, hold[k]); });
      }
    }
    assert.ok(span >= .78, `r${ramp} three within ${span} body widths`);
    assert.ok(long < limit, `r${ramp} overlap lasts ${long} s`);
    worst[ramp] = { span3: +span.toFixed(2), longest: +long.toFixed(3) };
  }
  console.log('worst of 200 seeds', JSON.stringify(worst));
});

test('odd tweak values never stop the swaps', () => {
  for (const ramp of [1, 2, 3]) for (const s of [.4, 5]) {
    const c = { ...cfg, ['swapSec' + ramp]: s, weaveAmp: .3, demScale3: 1.6 };
    assert.ok(run(ramp, 77, 1 / 60, c).ch.swaps >= 2, `r${ramp} ${s}`);
  }
});

test('front/back order: low one in front, never pops while two overlap, front body takes the hit', async () => {
  const { createDementors, demShape } = await import('../src/dementor.js');
  const { createStage } = await import('../src/stage.js');
  let met = 0, lowFront = 0, front = 0;
  for (const [w, h] of [[475, 638], [360, 640], [390, 844], [900, 500]]) for (const ramp of [1, 2, 3]) for (let seed = 1; seed <= 12; seed++) {
    const stage = createStage(); stage.resize(w, h); stage.setTop(120);
    const dem = createDementors({ stage, cfg }, { add() {} }), ch = make(ramp, seed * 997 + w), size = cfg['demScale' + ramp];
    const V = [0, 1, 2, 3].map(() => ({})), was = {};
    ch.slots.forEach((s, i) => { dem.place(i, s.u, s.v, size); dem.rise(i); });
    for (let f = 0; f < 60 * SECS; f++) {
      ch.update(1 / 60);
      ch.slots.forEach((s, i) => dem.place(i, s.u, s.v, size));
      dem.update(1 / 60, f / 60);
      V.forEach((v, i) => dem.view(i, v));
      assert.equal(V.map(v => v.rank).sort().join(), '0,1,2,3');
      if (f < 60) continue;
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const over = Math.abs(V[a].x - V[b].x) < .5 * V[a].h, aFront = V[a].rank < V[b].rank, key = a + '-' + b;
        if (over && was[key] !== undefined) assert.equal(aFront, was[key], `popped ${w} r${ramp} seed ${seed} frame ${f}`);
        was[key] = over ? aFront : undefined;
        if (Math.abs(V[a].x - V[b].x) < .15 * V[a].h) { met++; if ((ch.slots[a].v > ch.slots[b].v) === aFront) lowFront++; }
      }
      const top = V.findIndex(v => v.rank === 0);
      assert.equal(dem.hitTest(V[top].x, V[top].y, .25), top); front++;
    }
  }
  assert.ok(met > 1000 && lowFront === met, `low one in front in ${lowFront} of ${met} close frames`);
  assert.ok(demShape(0, 0, 0, 0) > 0 && demShape(.4, 0, 0, 0) < 0 && demShape(.22, .42, 0, 0) < 0);
  console.log('order', JSON.stringify({ met, lowFront, front }));
});
