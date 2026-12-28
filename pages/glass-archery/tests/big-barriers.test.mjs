// Run: node --test tests/big-barriers.test.mjs   Slice 8: the barriers of the Big stage (countBig, placeBig).
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.GA_SIZE = 'big';
const L = await import('../src/layout.js'), B = await import('../src/barriers.js'), R = await import('../src/rules.js');
const { YARD, HALLS, HALL_WALLS, WORLDS, LEVEL_IDS } = L, cfg = B.barrierCfg();
const blocks = HALL_WALLS.map((b) => ({ ...b, kind: 'box', cx: b.x + b.w / 2, cz: b.z + b.h / 2 }));
const EMPTY = { discs: [], blocks };
const hall = (z) => HALLS.findIndex((h) => z >= h.z0 && z <= h.z1);
const types = (l) => l.map((b) => b.type);
const ORDER = ['slide', 'slide', 'gate', 'bumper', 'ring', 'portal', 'paddle', 'bumper', 'bumper', 'paddle', 'ring', 'portal', 'bumper', 'bumper', 'slide'];

test('how many', () => {
  assert.equal(L.BIG, true);
  assert.deepEqual([1, 2, 6, 7, 8, 30].map((n) => B.countBig(n, cfg)), [6, 7, 11, 12, 12, 12]);
  assert.equal(B.countBig(7, { ...cfg, amount: 2 }), 16); assert.equal(B.countBig(7, { ...cfg, amount: 0 }), 0);
  assert.deepEqual(B.placeBig(1, 7, EMPTY, { ...cfg, amount: 0 }), []);
});

test('the doorways first, then the seats in order, never above 16', () => {
  for (let seed = 1; seed <= 500; seed++) {
    for (const n of [1, 4, 7]) {
      const list = B.placeBig(seed, n, EMPTY, cfg);
      assert.deepEqual(types(list), ORDER.slice(0, B.countBig(n, cfg)), `seed ${seed} stage ${n}`);
      assert.deepEqual(list, B.placeBig(seed, n, EMPTY, cfg));
      const [a, b, g] = list;
      assert.deepEqual([a.x, a.z, a.w, a.amp, b.x, b.z, g.x, g.z, g.w, g.ang], [-7, -10, 4, 1.6, 7, -10, 0, -29, 9.3, 0]);
      assert.ok(a.v >= 1.5 && a.v <= 3 && g.ph >= 0 && g.ph < g.shut + g.open);
    }
    const most = B.placeBig(seed, 12, EMPTY, { ...cfg, amount: 2 });
    assert.ok(most.length <= 16 && most.length >= 14);
  }
});

test('seats stay in their hall and keep clear', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const list = B.placeBig(seed, 12, EMPTY, cfg);
    assert.deepEqual(list.filter((b) => b.type === 'portal').map((b) => b.pair), [1, 2]);
    for (const b of list.slice(3)) {
      if (b.type === 'portal') { assert.deepEqual([b.a.x, b.b.x, hall(b.a.z) + hall(b.b.z)], [YARD.x0, YARD.x1, 3]); continue; }
      assert.equal(hall(b.z), b.type === 'bumper' ? 1 : b.type === 'ring' ? hall(b.z) : 2, `${b.type} seed ${seed}`);
      for (const f of B.feetOf(b)) assert.ok(f.x0 > YARD.x0 && f.x1 < YARD.x1 && f.z0 > YARD.z0, `${b.type} in a wall, seed ${seed}`);
    }
    assert.deepEqual(list.filter((b) => b.type === 'ring').map((b) => hall(b.z)), [2, 1]);
  }
});

test('switched-off types are skipped', () => {
  for (const t of B.BAR_TYPES) {
    const list = B.placeBig(5, 12, EMPTY, { ...cfg, on: { ...cfg.on, [t]: false } });
    assert.ok(!types(list).includes(t));
    assert.equal(list.length, Math.min(12, ORDER.filter((q) => q !== t).length), t);
  }
});

test('on real Big stages: the list is placeBig\'s, mostly full', () => {
  let full = 0, all = 0;
  for (const id of LEVEL_IDS) {
    for (let seed = 1; seed <= 10; seed++) {
      const n = 1 + (seed % 9), w = WORLDS[id];
      const st = R.makeStage(seed, { twist: w.twist, cover: w.cover, barriers: cfg, score: { n, big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2, glass: 10, disc: 1 } });
      assert.equal(st.size, 'big', 'rules.js makes no Big stage yet');
      assert.ok(st.barriers.length <= 16);
      for (const bar of st.barriers.slice(0, 3)) for (const f of B.feetOf(bar)) {
        for (const d of st.discs) assert.ok(!(d.x > f.x0 - d.r && d.x < f.x1 + d.r && d.z > f.z0 - d.r && d.z < f.z1 + d.r), `glass in a doorway, ${id} ${seed}`);
      }
      all++; full += st.barriers.length >= B.countBig(n, cfg) ? 1 : 0;
    }
  }
  assert.ok(full / all >= 0.8, `full ${full} of ${all}`);
});
