// node --test tests/kinds.test.mjs : which dinosaurs show up (kinds.js) and the five new bodies (shape-*.js). No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, pickKinds, kindOf, labelOf, MIN_PREY } from '../src/kinds.js';
import { creatureGeo } from '../src/sculpt.js';

const SEEDS = 200, NEW = Object.keys(KINDS).filter((k) => KINDS[k].fresh);
const pool = (station) => Object.keys(KINDS).filter((k) => KINDS[k].only === undefined || KINDS[k].only === station);
/** Every seed, a few openings, both islands, every Tweak value: a chain of landings as the game makes them. */
function chains(fn) {
  for (let seed = 1; seed <= SEEDS; seed++) for (const play of [0, 1, seed % 17 + 2]) for (let count = 2; count <= 8; count++) for (const first of [0, 1]) {
    let last = [];
    for (let visit = 0; visit < 6; visit++) {
      const station = (first + visit) % 2, o = { seed, play, visit, station, count, last };
      const out = pickKinds(o); fn(out, o, `seed ${seed} play ${play} visit ${visit} station ${station} count ${count}`); last = out;
    }
  }
}

test('kinds table: the five new ones, two of them big', () => {
  assert.deepEqual(NEW.slice().sort(), ['horn', 'plate', 'raptor', 'rex', 'spino']);
  assert.deepEqual(Object.keys(KINDS).filter((k) => KINDS[k].big).sort(), ['rex', 'spino']);
  assert.equal(kindOf('raptor3'), 'raptor'); assert.equal(kindOf('runner12'), 'runner'); assert.equal(kindOf('rex'), 'rex');
  for (const k of NEW) assert.ok(labelOf(k) !== 'Dinosaur', k);
});
test('mix: asked count, no doubles, only known kinds', () => {
  chains((out, o, tag) => {
    assert.equal(out.length, Math.min(o.count, pool(o.station).length), tag);
    assert.equal(new Set(out).size, out.length, 'double: ' + tag);
    assert.ok(out.every((k) => KINDS[k]), tag);
  });
});
test('mix: at least 4 living animals on the lowest quality', () => {
  assert.equal(MIN_PREY, 4);
  // the long-neck on island 1 and every other kind in the mix is prey
  chains((out, o, tag) => assert.ok(out.reduce((s, k) => s + KINDS[k].n0, 0) >= MIN_PREY, `${tag}: ${out}`));
});
test('mix: 2 new kinds on the first landing, at least 1 on every later one', () => {
  chains((out, o, tag) => assert.ok(out.filter((k) => KINDS[k].fresh).length >= (o.visit === 0 ? 2 : 1), `${tag}: ${out}`));
});
test('mix: the long-neck only lives on island 1', () => {
  let there = 0;
  chains((out, o, tag) => { if (out.includes('longneck')) { assert.equal(o.station, 1, tag); there++; } });
  assert.ok(there > 0, 'long-neck never picked');
});
test('mix: same input, same answer; the input is not changed', () => {
  chains((out, o, tag) => { const last = o.last.slice(); assert.deepEqual(pickKinds({ ...o, last: last.slice() }), out, tag); assert.deepEqual(o.last, last, tag); });
});
test('mix: never the same set twice in a row while other kinds wait', () => {
  chains((out, o, tag) => { if (o.visit && out.length < pool(o.station).length) assert.notDeepEqual(out.slice().sort(), o.last.slice().sort(), tag); });
});
test('mix: varies with seed, opening and visit; every kind turns up', () => {
  const key = (o) => pickKinds({ count: 4, ...o }).slice().sort().join();
  for (const vary of ['seed', 'play', 'visit']) assert.ok(new Set(Array.from({ length: 40 }, (_, i) => key({ [vary]: i + 1 }))).size > 8, vary);
  const seen = new Set(); for (let seed = 1; seed <= 60; seed++) for (const k of pickKinds({ seed, station: seed % 2 })) seen.add(k);
  assert.equal(seen.size, Object.keys(KINDS).length, [...seen].join());
});

// ---------- the five bodies. Bones as "name<parent"; parents come first, so every leg reads Up, Lo, Ft.
const LEG = (side, top) => `${side}Up<${top} ${side}Lo<${side}Up ${side}Ft<${side}Lo`;
const HIND = `${LEG('BL', 'hips')} ${LEG('BR', 'hips')}`, FORE = `${LEG('FL', 'chest')} ${LEG('FR', 'chest')}`;
const BACK = 'root hips<root spine1<hips spine2<spine1 chest<spine2 neck1<chest neck2<neck1';
const TAIL = (n) => ['tail1<hips', 'tail2<tail1', 'tail3<tail2', 'tail4<tail3'].slice(0, n).join(' ');
const SHAPES = [
  { file: 'horn', key: 'HORN', tris: 14000, bones: `${BACK} head<neck2 jaw<head ${TAIL(3)} ${FORE} ${HIND}` },
  { file: 'plate', key: 'PLATE', tris: 14000, bones: `${BACK} head<neck2 jaw<head ${TAIL(4)} ${FORE} ${HIND}` },
  { file: 'rex', key: 'REX', tris: 18000, bones: `${BACK} head<neck2 jaw<head ${TAIL(4)} ${HIND}` },
  { file: 'spino', key: 'SPINO', tris: 18000, bones: `${BACK} neck3<neck2 head<neck3 jaw<head ${TAIL(4)} ${HIND}` },
  { file: 'raptor', key: 'RAPTOR', tris: 8000, bones: `${BACK} head<neck2 crest<head jaw<head ${TAIL(3)} ${HIND}` },
];
for (const S of SHAPES) test(`shape ${S.file}: names, bones, triangles, jaw, build time`, async (t) => {
  const M = await import(`../src/shape-${S.file}.js`), shape = M[S.key];
  assert.ok(shape, 'no export ' + S.key); assert.equal(shape.name, S.file);
  const at = new Map(shape.bones.map((b, i) => [b.name, i]));
  assert.equal(at.size, shape.bones.length, 'double bone name');
  for (const word of S.bones.split(' ')) {
    const [name, parent = null] = word.split('<'), i = at.get(name);
    assert.ok(i !== undefined, 'no bone ' + name); assert.equal(shape.bones[i].parent ?? null, parent, 'parent of ' + name);
  }
  shape.bones.forEach((b, i) => { assert.ok(b.pos.length === 3 && b.pos.every(Number.isFinite), 'bone pos ' + b.name); if (b.parent) assert.ok(at.get(b.parent) < i, 'parent after child ' + b.name); });
  assert.ok(shape.prims.some((p) => p.part === 'jaw' && p.bone === 'jaw'), 'no jaw part');
  // best of three: other work on the machine must not fail a fast body
  let ms = Infinity, geo;
  for (let i = 0; i < 3 && ms >= 600; i++) { const a = performance.now(); geo = creatureGeo(shape); ms = Math.min(ms, performance.now() - a); }
  const full = geo.geometry.index.count / 3, light = geo.light.index.count / 3;
  t.diagnostic(`${S.file}: ${full} triangles, light ${light}, ${ms.toFixed(0)} ms`);
  assert.ok(full > 500 && full <= S.tris, `${full} triangles, limit ${S.tris}`);
  assert.ok(light > 0 && light < S.tris * 0.25, `light mesh ${light}, must be under ${S.tris * 0.25}`); // a quarter of the kind's triangle limit
  assert.ok(ms < 600, `creatureGeo ${ms.toFixed(0)} ms`);
  const A = geo.geometry.attributes;
  for (const k of ['position', 'normal', 'color', 'skinWeight']) assert.ok(A[k].array.every(Number.isFinite), 'not finite: ' + k);
  const jaw = at.get('jaw'); let held = 0;
  for (let i = 0; i < A.skinIndex.array.length; i++) if (A.skinIndex.array[i] === jaw && A.skinWeight.array[i] > 0.5) held++;
  assert.ok(held > 20, 'nothing moves with the jaw: ' + held);
});
test('raptor: three looks that differ, only the third wears the crest', async () => {
  const { RAPTOR_LOOKS: L } = await import('../src/shape-raptor.js');
  assert.ok(Array.isArray(L) && L.length === 3, 'RAPTOR_LOOKS');
  assert.deepEqual(L.map((l) => l.name), ['Striped', 'Spotted', 'Crested']);
  assert.deepEqual(L.map((l) => l.crest), [0, 0, 1]);
  assert.equal(new Set(L.map((l) => JSON.stringify([l.tint, l.look]))).size, 3, 'two looks are painted the same');
});
