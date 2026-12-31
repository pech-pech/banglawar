import test from 'node:test';
import assert from 'node:assert/strict';
import { createChoreo } from '../src/choreo.js';
import { createStage } from '../src/stage.js';

const cfg = { swapEvery1: 3.4, swapEvery2: 2.2, swapEvery3: 1.3, swapSec1: 2.4, swapSec2: 1.7, swapSec3: 1.0, weaveAmp: .1, weaveHz: .35 };
const HOVER = [.1, -.25, .3];
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const make = (ramp, seed, c = cfg) => createChoreo({ rnd: seeded(seed), cfg: c, ramp });
const SEEDS = Array.from({ length: 40 }, (_, i) => 11 + i * 7919);
const SECS = 20;
const PAIRS = [[0, 1], [0, 2], [1, 2]];

function run(ramp, seed, dt = 1 / 60, c = cfg) {
  const ch = make(ramp, seed, c), frames = [ch.slots.map(s => ({ ...s }))];
  let firstSwap = null;
  for (let i = 1; i <= Math.round(SECS / dt); i++) {
    ch.update(dt);
    if (firstSwap === null && ch.swaps) firstSwap = i * dt;
    frames.push(ch.slots.map(s => ({ ...s })));
  }
  return { ch, frames, firstSwap };
}
const travel = frames => frames.slice(1).reduce((sum, f, i) => sum + f.reduce((s, p, k) => s + Math.hypot(p.u - frames[i][k].u, p.v - frames[i][k].v), 0), 0);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

test('three slots start left, middle, right at their own heights', () => {
  assert.deepEqual(make(1, 3).slots, [{ u: -1, v: .1 }, { u: 0, v: -.25 }, { u: 1, v: .3 }]);
});

test('same seed gives the same path, different seeds differ', () => {
  for (const ramp of [1, 2, 3]) {
    assert.deepEqual(run(ramp, 5).frames, run(ramp, 5).frames);
    assert.notDeepEqual(run(ramp, 5).frames, run(ramp, 6).frames);
  }
});

test('no jumps and always in bounds', () => {
  for (const ramp of [1, 2, 3]) for (const seed of SEEDS) for (const dt of [1 / 60, 1 / 30]) {
    const { frames } = run(ramp, seed, dt);
    for (let i = 0; i < frames.length; i++) for (let k = 0; k < 3; k++) {
      const p = frames[i][k];
      assert.ok(Math.abs(p.u) <= 1.05 + 1e-9 && Math.abs(p.v) <= 1 + 1e-9, `bounds r${ramp} ${p.u} ${p.v}`);
      if (i) assert.ok(Math.hypot(p.u - frames[i - 1][k].u, p.v - frames[i - 1][k].v) <= .12 * dt * 60 + 1e-9, `jump r${ramp} seed ${seed}`);
    }
  }
});

// reads the swaps off the path (weave off): who left their place, and between which places
test('one swap at a time: one over, one under; neighbours only before ramp 3', () => {
  for (const ramp of [1, 2, 3]) {
    let far = 0;
    for (const seed of SEEDS) {
      const ch = make(ramp, seed, { ...cfg, weaveAmp: 0 });
      let home = [0, 1, 2], busy = false, lo, hi, prev = '';
      for (let i = 0; i < 60 * SECS; i++) {
        ch.update(1 / 60);
        const still = ch.slots.every(s => [-1, 0, 1].some(u => Math.abs(s.u - u) < 1e-9 && Math.abs(s.v - HOVER[u + 1]) < 1e-9));
        if (!still) {
          if (!busy) { busy = true; lo = [9, 9, 9]; hi = [-9, -9, -9]; }
          ch.slots.forEach((s, k) => { lo[k] = Math.min(lo[k], s.v); hi[k] = Math.max(hi[k], s.v); });
        } else if (busy) {
          busy = false;
          const now = ch.slots.map(s => Math.round(s.u) + 1), moved = [0, 1, 2].filter(k => now[k] !== home[k]);
          assert.equal(moved.length, 2, `r${ramp} seed ${seed}: ${home} -> ${now}`);
          const [a, b] = moved;
          assert.deepEqual([now[a], now[b]], [home[b], home[a]]);
          assert.ok((lo[a] < -.999 && hi[b] > .999) || (lo[b] < -.999 && hi[a] > .999), 'one over, one under');
          if (Math.abs(home[a] - home[b]) === 2) far++;
          assert.notEqual(moved.join(), prev, 'same pair twice');
          prev = moved.join(); home = now;
        }
      }
    }
    if (ramp < 3) assert.equal(far, 0); else assert.ok(far > 50, `far swaps ${far}`);
  }
});

test('every ramp swaps, starting within 0.6 s; faster up the ramp', () => {
  const stat = ramp => SEEDS.map(s => run(ramp, s));
  const all = [stat(1), stat(2), stat(3)];
  all.forEach((x, i) => x.forEach(r => {
    assert.ok(r.firstSwap <= .6, `first swap ${r.firstSwap}`);
    assert.ok(r.ch.swaps >= [5, 8, 13][i], `r${i + 1} swaps ${r.ch.swaps}`);
  }));
  const [a, b, c] = all.map(x => mean(x.map(r => travel(r.frames))));
  assert.ok(c > a * 2 && c > b * 1.2 && b > a, `travel ${a} ${b} ${c}`);
});

test('the two that trade places never overlap each other\'s chest board', () => {
  for (const [w, h] of [[475, 638], [344, 882]]) {
    const s = createStage(); s.resize(w, h); s.setTop(130);
    for (const ramp of [1, 2, 3]) for (const seed of SEEDS) {
      const { frames } = run(ramp, seed, 1 / 60, { ...cfg, weaveAmp: 0 });
      for (const f of frames) for (const [a, b] of PAIRS) {
        const swapping = [a, b].every(k => Math.abs(Math.abs(f[k].v) - Math.abs(HOVER[Math.round(f[k].u) + 1])) > 1e-9);
        if (!swapping) continue;
        const p = s.demPx(f[a].u, f[a].v), q = s.demPx(f[b].u, f[b].v);
        const other = 3 - a - b, resting = Math.abs(f[other].u - Math.round(f[other].u)) < 1e-9 && Math.abs(f[other].v - HOVER[Math.round(f[other].u) + 1]) < 1e-9;
        if (resting) assert.ok(Math.abs(p.x - q.x) >= s.boardW || Math.abs(p.y - q.y) >= s.boardH, `${w} r${ramp} seed ${seed}: boards ${p.x - q.x},${p.y - q.y}`);
      }
    }
  }
});

test('odd tweak values never stop the swaps', () => {
  for (const ramp of [1, 2, 3]) for (const s of [.4, 5]) {
    const c = { ...cfg, ['swapSec' + ramp]: s, weaveAmp: .3 };
    const { ch, frames } = run(ramp, 77, 1 / 60, c);
    assert.ok(ch.swaps >= 2, `r${ramp} ${s}`);
    assert.ok(frames.every(f => f.every(p => Math.abs(p.u) <= 1.05 + 1e-9 && Math.abs(p.v) <= 1 + 1e-9)));
  }
});
