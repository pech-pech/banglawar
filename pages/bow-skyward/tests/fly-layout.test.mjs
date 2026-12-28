// node tests/fly-layout.test.mjs : the rules of CONTRACT-FLY.md (LAY) over 20 seeds x 20 km.
import assert from 'node:assert/strict';
import { FLY_Z, PIECE, VIEW, RIDE_Y, TALL_T, toWorld, piece, rideY, push, KIND_FLY } from '../src/fly/flylayout.js';
import { KINDS } from '../src/kinds.js';

assert.deepEqual([FLY_Z, PIECE, VIEW, RIDE_Y], [-2000, 120, 420, 16]);
assert.deepEqual(toWorld({ tx: 3, ty: 4, d: 150 }, 100, {}), { x: 3, y: 4, z: -2050 });
assert.deepEqual(Object.keys(KIND_FLY).sort(), Object.keys(KINDS).sort());
for (const [k, f] of Object.entries(KIND_FLY)) {
  const px = f.h * 638 / (2 * 120 * Math.tan(31 * Math.PI / 180));
  assert.ok(px >= 16 && px <= 24, `${k} ${px} px`);
  assert.ok(f.r > 0 && f.ring >= 0.8 && f.ring <= 1.25 && f.big === !!KINDS[k].big);
}

const LEN = 20000, N = Math.ceil(LEN / PIECE);
for (let seed = 1; seed <= 20; seed++) {
  const isles = [], arches = [], spawns = [];
  for (let k = -1; k < N + 4; k++) {
    const p = piece(seed, k);
    assert.equal(piece(seed, k), p); // cached
    assert.equal(p.d0, k * PIECE);
    for (const o of [...p.isles, ...p.arches, ...p.spawns]) assert.ok(o.d >= p.d0 && o.d < p.d0 + PIECE);
    isles.push(...p.isles); arches.push(...p.arches); spawns.push(...p.spawns);
  }
  // same input, same answer, also after the cache dropped it
  const a = JSON.stringify(piece(seed, 7)); for (let k = 20; k < 40; k++) piece(seed, k);
  assert.equal(JSON.stringify(piece(seed, 7)), a);
  spawns.sort((x, y) => x.d - y.d);

  for (const o of isles) {
    assert.ok(Number.isInteger(o.t) && o.t >= 0 && o.t <= 11 && o.sc >= 0.7 && o.sc <= 2.6);
    assert.equal(o.tall, TALL_T.includes(o.t));
    if (o.tall) assert.ok(o.ty <= 38 && Math.abs(o.tx) - 14 * o.sc > 30, 'tall off the lane');
    else assert.ok(o.ty >= -16 && o.ty <= 8, `top ${o.ty}`);
  }

  // groups
  const groups = spawns.filter((s) => s.i === 0);
  assert.ok(groups[0].d <= 60 && spawns[0].d === groups[0].d);
  for (let i = 1; i < groups.length; i++) { const g = groups[i].d - groups[i - 1].d; assert.ok(g >= 60 && g <= 90, `gap ${g}`); }
  for (let i = 1; i < spawns.length; i++) assert.notEqual(spawns[i].kind, spawns[i - 1].kind);
  let a0 = 0, a1 = 0;
  for (let s = 0; s < LEN; s += 1) { // tappable 40..220 m ahead: always some, 4..7
    while (a0 < spawns.length && spawns[a0].d < s + 40) a0++;
    while (a1 < spawns.length && spawns[a1].d <= s + 220) a1++;
    assert.ok(a1 - a0 >= 4 && a1 - a0 <= 7, `seed ${seed} s ${s}: ${a1 - a0} in view`);
  }
  for (let s = 0, i = 0; s < LEN; s += 25) {
    while (spawns[i].d < s) i++;
    const seen = new Set(); for (let j = i; j < spawns.length && spawns[j].d < s + 900; j++) seen.add(spawns[j].kind);
    assert.equal(seen.size, 8, `seed ${seed} at ${s}`);
  }

  // standing, size, visibility
  for (const s of spawns) {
    if (s.d > LEN) continue;
    assert.ok(Math.abs(s.tx) < 60);
    const near = isles.filter((o) => Math.abs(o.d - s.d) < 260);
    let home = null;
    if (s.kind === 'flyer') assert.ok(s.ty >= 12 && s.ty <= 28 && Math.abs(s.tx) - s.r > 26);
    else {
      home = near.find((o) => o.ty === s.ty && Math.hypot(s.tx - o.tx, s.d - o.d) + s.r <= 0.75 * 14 * o.sc);
      assert.ok(home, `seed ${seed}: ${s.kind} at ${s.d} is not on a flat top`);
      if (KINDS[s.kind].big) assert.ok(home.sc >= 1.8, 'big one on a big island');
      assert.ok(s.ty + s.h < rideY(seed, s.d) - 2, 'under the rider');
    }
    for (const back of [40, 80, 120, 220]) for (const x of [-25, 0, 25]) { // sight line from the lane to the chest
      const ex = x, ey = rideY(seed, s.d - back), ed = s.d - back, cy = s.ty + s.h * 0.6;
      for (let t = 0.05; t < 0.98; t += 0.03) {
        const px = ex + (s.tx - ex) * t, py = ey + (cy - ey) * t, pd = ed + (s.d - ed) * t;
        const hit = near.find((o) => o !== home && py < o.ty && Math.hypot(px - o.tx, pd - o.d) < 0.9 * 14 * o.sc);
        assert.ok(!hit, `seed ${seed}: ${s.kind} at ${s.d.toFixed(0)} hidden from x ${x}, ${back} m back`);
      }
    }
  }

  // arches
  for (let i = 0; i < arches.length; i++) {
    const h = arches[i];
    assert.equal(h.tx, 0);
    assert.ok(13 * h.sc >= 25 && h.ty + 20 * h.sc <= 38 && h.ty + 20 * h.sc > rideY(seed, h.d) + 8);
    if (i) { const g = h.d - arches[i - 1].d; assert.ok(g >= 400 && g <= 600, `arch gap ${g}`); }
  }
  assert.ok(arches[0].d < 600);

  // lane clear: nothing solid reaches the rider inside |x| <= 25, and the push keeps the arch legs away
  for (let d = 0; d < LEN; d += 4) {
    const y = rideY(seed, d);
    assert.ok(y >= 13 && y <= 19 && Math.abs(rideY(seed, d + 4) - y) < 0.3);
    for (let x = -25; x <= 25; x += 5) {
      const f = +push(seed, d, x);
      assert.ok(Number.isFinite(f) && Math.abs(f) <= 14);
    }
  }
  for (const o of isles) if (o.ty > RIDE_Y - 6) assert.ok(Math.abs(o.tx) - 14 * o.sc > 26, 'island in the lane');
  for (const h of arches) for (const side of [-1, 1]) {
    let x = side * 25;
    for (let d = h.d - 40; d <= h.d; d += 18 / 60) x += push(seed, d, x) * (1 / 60);
    assert.ok(Math.abs(x) <= 13 * h.sc - 2.5, `arch leg ${x}`);
    assert.ok(push(seed, h.d - 5, side * 25).x * side < 0 && push(seed, h.d - 5, 0).force === 0);
  }
}
console.log('fly-layout: all rules hold, 20 seeds x 20 km');
