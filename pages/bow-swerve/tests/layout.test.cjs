'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'sw-layout.js'), 'utf8');
const win = {};
vm.runInNewContext(src, { window: win, Math: Object.assign(Object.create(Math), { random() { throw new Error('Math.random'); } }) });
const L = win.BOW.SW_layout;
assert(!/Math\.random\s*\(/.test(src));

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pass = m => console.log('PASS ' + m);
const flat = o => JSON.stringify(o);

const q = []; for (let s = 1; s <= 12; s++) q.push(L.quota(s));
assert.strictEqual(q.join(' '), '25 23 25 27 29 31 33 35 37 39 41 43');
pass('quota ' + q.join(' '));
assert.strictEqual(flat([1, 2, 3, 4, 5, 6, 7, 12].map(s => L.par(s))), '[8.3,6.8,6.7,6.9,6.9,6.7,6.7,6.7]');
pass('par');

// layout audit
let total = 0, n = 0, worst = 0, minD = 1e9, maxD = 0;
const sides = {};
for (let stage = 1; stage <= 8; stage++) {
  for (let seed = 1; seed <= 200; seed++) {
    const t0 = process.hrtime.bigint();
    const lay = L.build(stage, mulberry32(seed * 100 + stage));
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    total += ms; n++; worst = Math.max(worst, ms);
    const s = Math.min(stage, 6), R = L.RAD[s - 1], id = `stage ${stage} seed ${seed}`;
    assert.strictEqual(lay.R, R, id);
    assert.strictEqual(lay.targets.length, L.KINDS[s - 1].length, id + ' fell back');
    const norm = k => k.replace('B', 'A');
    assert.strictEqual(lay.targets.map(t => norm(t.kind)).sort().join(), L.KINDS[s - 1].map(norm).sort().join(), id);
    lay.targets.forEach((t, i) => {
      assert.strictEqual(t.id, i);
      assert(t.x - R >= 0 && t.x + R <= L.FW && t.y - R * L.SQ >= 0 && t.y + R * L.SQ <= L.BOW.y, id + ' off field');
      const d = Math.hypot(t.x - 172, t.y - 440);
      minD = Math.min(minD, d); maxD = Math.max(maxD, d);
      assert(d >= (t.kind === 'open' ? 150 : 220) - 1e-9 && d <= 340 + 1e-9, id + ' distance ' + d);
      for (let j = 0; j < i; j++) assert(L.gd(t, lay.targets[j]) >= 2 * R + 10, id + ' overlap');
      lay.stumps.forEach(p => assert(L.gd(p, t) >= R + p.r - 1, id + ' stump on face'));
      assert(t.clean.length, id + ' no clean bend');
      for (const o of t.clean) {
        const r = L.fly(lay, t, o);
        assert(r.ring === 10 && r.tid === t.id && !r.stump, id + ' clean bend fails');
      }
      assert.strictEqual(!!t.mark, t.kind === 'two', id);
      if (t.mark) {
        const v = t.clean.map(o => L.fly(lay, t, o).tight);
        assert(v.includes(true) && v.includes(false), id + ' two routes');
      }
      if (t.kind === 'A' || t.kind === 'B') sides[stage + t.kind] = 1;
    });
    if (stage === 1) assert(lay.targets.length === 1 && lay.targets[0].kind === 'open' && !lay.stumps.length, id);
    if (stage === 3) lay.targets.forEach(t => assert(!t.clean.includes(0), id + ' wing lets straight in'));
  }
}
assert(total / n < 50, 'avg ms ' + total / n);
pass(`1600 layouts: on field, no overlap, distances ${minD.toFixed(0)}-${maxD.toFixed(0)}, clean bends, two routes`);
pass(`build ms avg ${(total / n).toFixed(2)} worst ${worst.toFixed(1)}`);

for (let stage = 1; stage <= 8; stage++)
  assert.strictEqual(flat(L.build(stage, mulberry32(7))), flat(L.build(stage, mulberry32(7))));
assert.notStrictEqual(flat(L.build(4, mulberry32(7))), flat(L.build(4, mulberry32(8))));
pass('same seed same layout');

// tweak range stays fast and legal
for (const scale of [0.6, 0.8, 1.2, 1.4, 1.6]) {
  let ms = 0, fell = 0, m = 0;
  for (let stage = 1; stage <= 6; stage++) for (let seed = 1; seed <= 4; seed++) {
    const t0 = Date.now();
    const lay = L.build(stage, mulberry32(seed + 999), { radiusScale: scale });
    ms = Math.max(ms, Date.now() - t0); m++;
    assert(lay.R >= 48);
    if (lay.targets.length < L.KINDS[stage - 1].length) fell++;
    lay.targets.forEach(t => assert(t.x - t.R >= 0 && t.x + t.R <= 344 && t.y - t.R * 0.85 >= 0));
  }
  console.log(`PASS radiusScale ${scale}: worst ${ms} ms, ${fell}/${m} fell back to one open target`);
}

// flight
const one = L.build(1, mulberry32(3)), T = one.targets[0];
let r = L.fly(one, T, 0);
assert(r.ring === 10 && r.tid === 0 && r.d < 1e-9 && r.path.length === 90);
assert.strictEqual(L.missText(r, 0, one), 'gold');
pass('straight onto open centre = ring 10');

const blockedLay = Object.assign({}, one, { stumps: [{ x: 172, y: (440 + T.y) / 2, r: 7, tid: 0 }],
  targets: [Object.assign({}, T, { clean: [-30, 30] })] });
r = L.fly(blockedLay, T, 0);
assert(r.ring === 0 && r.stump && r.stuckAt && r.stump.index > 0 && !r.tight);
assert(/^bend (left|right) \d+$/.test(L.missText(r, 0, blockedLay)), L.missText(r, 0, blockedLay));
const b = L.fly(blockedLay, T, 0, { passStumps: 1 });
assert(b.ring === 10 && b.passed === 1 && !b.stump);
pass('stump on the line = 0 (' + L.missText(r, 0, blockedLay) + '); Bodkin passes it');

const a = L.path(T, 60), late = L.path(T, 60, true);
const peak = p => p.reduce((m, pt, i) => Math.abs(pt.x - (172 + (T.x - 172) * i / 89)) > m.v ? { v: Math.abs(pt.x - 172), i } : m, { v: 0, i: 0 }).i;
assert(flat(a) !== flat(late) && peak(late) > 60 && Math.abs(peak(a) - 44) <= 2, peak(a) + ' ' + peak(late));
assert(a[45].x > 172, 'positive Bf bends right');
pass('latePeak path differs (peak sample ' + peak(a) + ' -> ' + peak(late) + '), +Bf bends right');

r = L.fly(one, { x: T.x - 6, y: T.y + 14 * 0.85 }, 0);
assert.strictEqual(L.missText(r, 0, one), 'low 14, left 6');
r = L.fly(one, { x: T.x + 3, y: T.y - 9 * 0.85 }, 0);
assert.strictEqual(L.missText(r, 0, one), 'high 9, right 3');
r = L.fly(one, { x: T.x, y: T.y - 90 * 0.85 }, 0);
assert(r.tid === null && r.ring === 0);
assert.strictEqual(L.missText(r, 0, one), 'missed: high 90');
pass('landing miss text');

// post on the line: short and far bends
const p = L.build(2, mulberry32(11)), pt = p.targets.find(t => t.kind === 'post');
const m = L.fly(p, pt, 6);
assert(m.stump, 'bend 6 should clip the post');
assert(/^bend (short|right|left) \d+$/.test(L.missText(m, 6, p)), L.missText(m, 6, p));
const lay3 = L.build(3, mulberry32(5));
for (const t of lay3.targets) {
  const sgn = Math.sign(t.clean[t.clean.length >> 1]);
  const s0 = L.fly(lay3, t, 0), o = L.fly(lay3, t, -sgn * 40);
  assert(s0.stump && o.stump);
  const want = sgn > 0 ? 'right' : 'left';
  assert(L.missText(s0, 0, lay3).startsWith('bend ' + want), L.missText(s0, 0, lay3));
  assert(L.missText(o, -sgn * 40, lay3).startsWith('bend ' + want), L.missText(o, -sgn * 40, lay3));
  const near = t.clean.reduce((x, y) => Math.abs(y) < Math.abs(x) ? y : x);
  for (let f = 0.9; f > 0.1; f -= 0.1) {
    const h = L.fly(lay3, t, near * f);
    if (h.stump) { assert(L.missText(h, near * f, lay3).startsWith('bend short '), L.missText(h, near * f, lay3)); break; }
  }
}
pass('stump miss text names side / short');
console.log('ALL PASS layout');
