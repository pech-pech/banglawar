import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DRILLS, KICKS, MEDALS, drillNode, targetX, judge, medalFor, drillXp, drillVM, autoDrill } from '../src/drills.js';
import { createKickSim } from '../src/kicksim.js';
import { createKeepers, createWall } from '../src/keeper.js';
import { rng } from '../src/rng.js';
import { DEFAULTS } from '../src/config.js';
import { newMods } from '../src/perks.js';

const T = { ...DEFAULTS };
const ids = DRILLS.map((d) => d.id);

function kick(id, i, seed, skill) {
  const node = drillNode(id, i, seed, T, 1), mods = newMods(), r = rng(seed * 31 + i);
  const input = autoDrill(node, mods, T, r.fork('aim'), skill);
  const sim = createKickSim({ node, input, mods, T, r: r.fork('sim'), keepers: createKeepers(node, T, r.fork('k'), mods), wall: createWall(node, T, r.fork('w'), mods) });
  let early = 0;
  while (!sim.done) {
    sim.step();
    const h = judge(node, { frames: sim.frames, events: sim.events, clock: input.clock || 0 }).hit;
    assert.ok(h >= early, `${id}: a hit must not vanish mid flight`);
    early = h;
  }
  const res = sim.result();
  return { node, input, res, early, v: judge(node, { frames: sim.frames, events: sim.events, outcome: res.outcome, clock: input.clock || 0 }) };
}

test('drill list and order', () => {
  assert.deepEqual(ids, ['hoops', 'bar', 'wall', 'target', 'wet']);
  assert.deepEqual(DRILLS.map((d) => d.feeds), [['artist'], ['cannon'], ['artist'], ['ice'], ['ice', 'cannon']]);
  assert.equal(KICKS, 5);
});

test('drillNode shape, ramps and determinism', () => {
  for (const id of ids) {
    for (let i = 0; i < 5; i++) {
      const n = drillNode(id, i, 77, T, 1);
      assert.deepEqual(n, drillNode(id, i, 77, T, 1));
      assert.equal(n.id, `drill${i}`);
      assert.equal(n.type, id === 'wet' ? 'storm' : 'train');
      assert.equal(n.drill.id, id);
      assert.equal(n.drill.i, i);
      assert.equal(n.kicks, 1);
      assert.equal(n.danger, 1);
      assert.equal(n.zone, null);
      assert.equal(n.opponent, 'Training ground');
      assert.deepEqual(n.reward, { coins: 0, rarity: 0 });
    }
  }
  const h0 = drillNode('hoops', 0, 5, T), h4 = drillNode('hoops', 4, 5, T);
  assert.ok(h0.hoop.r > h4.hoop.r);
  assert.equal(drillNode('wall', 0, 5, T).wall.tall, 2.15);
  assert.equal(drillNode('wall', 4, 5, T).wall.tall, 2.45);
  assert.ok(drillNode('hoops', 0, 5, { drillEase: 2 }).hoop.r > h0.hoop.r);
  const w = drillNode('wet', 2, 5, T);
  assert.ok(Math.abs(w.wind.x) >= 4 && Math.abs(w.wind.x) <= 8 && w.wet === 1 && w.rain === 1);
  assert.ok(drillNode('wet', 2, 5, { drillEase: 2 }).keeper.skill < w.keeper.skill);
});

test('judge on hand-made paths', () => {
  const node = drillNode('hoops', 0, 3, T), h = node.hoop, b = node.ball;
  const through = (dy) => [0, 2].map((k, i) => ({ t: i, p: [b.x + (h.x - b.x) * k, h.y + dy, b.z + (h.z - b.z) * k] }));
  assert.equal(judge(node, { frames: through(0) }).hit, 1);
  assert.equal(judge(node, { frames: through(h.r + 0.2) }).hit, 0);
  const bar = drillNode('bar', 0, 3, T);
  assert.equal(judge(bar, { events: [{ type: 'post' }] }).hit, 0.5);
  assert.equal(judge(bar, { events: [{ type: 'post' }, { type: 'bar' }] }).hit, 1);
  const line = (type, y, x = 0) => ({ events: [{ type, p: [x, y, 0] }] });
  const mid = 2.5, band = bar.bar.band;
  assert.equal(judge(bar, line('goal', mid - band + 0.01)).hit, 0.5);
  assert.equal(judge(bar, line('out', mid + band - 0.01)).hit, 0.5);
  assert.equal(judge(bar, line('goal', mid - band - 0.05)).hit, 0);
  assert.equal(judge(bar, line('out', mid + band + 0.05)).hit, 0);
  assert.equal(judge(bar, line('out', mid, 4.5)).hit, 0);
  for (const id of ['wall', 'wet']) {
    assert.equal(judge(drillNode(id, 0, 3, T), { outcome: 'goal' }).hit, 1);
    assert.equal(judge(drillNode(id, 0, 3, T), { events: [{ type: 'wall' }], outcome: 'wall' }).hit, 0);
  }
  const tg = drillNode('target', 0, 3, T);
  const at = (dx) => [{ type: 'goal', t: 1, p: [targetX(tg, 3) + dx, tg.target.y, 0] }];
  assert.equal(judge(tg, { events: at(0), clock: 2 }).hit, 1);
  assert.equal(judge(tg, { events: at(tg.target.r + 0.1), clock: 2 }).hit, 0);
  for (const id of ids) {
    const text = judge(drillNode(id, 0, 1, T), {}).text;
    assert.ok(text && !/undefined|NaN|—|->/.test(text));
  }
});

test('medals, xp and list rows', () => {
  assert.deepEqual(MEDALS, ['bronze', 'silver', 'gold']);
  assert.deepEqual([0, 1.5, 2, 2.5, 3, 4, 5].map((s) => medalFor(s, T)), [null, null, 'bronze', 'bronze', 'silver', 'gold', 'gold']);
  assert.equal(medalFor(1.5, { drillBronze: 1.5 }), 'bronze');
  assert.deepEqual([null, 'bronze', 'silver', 'gold'].map((m) => drillXp(m, false, {})), [3, 7, 12, 24]);
  assert.equal(drillXp('gold', true, {}), 12);
  assert.equal(drillXp('gold', false, { drillXp: 2 }), 48);
  const rows = drillVM({ bar: 'silver' }, 'bar', {});
  assert.equal(rows.length, 5);
  assert.deepEqual([rows[1].best, rows[1].last, rows[1].xp.gold, rows[0].xp.gold], ['silver', true, 12, 24]);
});

test('autoDrill: legal, deterministic, quick, and skill pays', () => {
  for (const id of ids) {
    const score = [0.25, 0.95].map((skill) => {
      let n = 0;
      for (let s = 1; s <= 8; s++) for (let i = 0; i < 5; i++) {
        const k = kick(id, i, s, skill);
        assert.ok(k.input.shot === 'curl' && Math.abs(k.input.side) <= 1 && k.input.power <= 1 && k.input.pitch <= 0.55);
        if (id === 'target') assert.ok(k.input.clock > 0);
        n += k.v.hit;
      }
      return n;
    });
    assert.ok(score[1] > score[0], `${id}: ${score}`);
    assert.ok(score[1] >= 12, `${id} must be reachable with the curl shot: ${score}`);
  }
  const node = drillNode('wet', 1, 9, T);
  assert.deepEqual(autoDrill(node, newMods(), T, rng(4), 0.6), autoDrill(node, newMods(), T, rng(4), 0.6));
  const t0 = performance.now();
  for (let s = 0; s < 50; s++) autoDrill(drillNode(ids[s % 5], s % 5, s, T), newMods(), T, rng(s), 0.6);
  assert.ok((performance.now() - t0) / 50 < 40);
});
