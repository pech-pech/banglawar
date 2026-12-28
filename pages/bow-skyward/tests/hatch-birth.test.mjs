// The swap after a birth: the full body and the crowd body are never drawn together, and never both missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { createBirth } from '../src/hatch/birth.js';

function rig() {
  let user = null;
  const bodies = {
    take() { const holder = new THREE.Group(); holder.visible = false; return (user = { holder, c: { bones: {} }, lost: false, place() { holder.visible = true; }, paint() {}, setGlow() {}, animate() {} }); },
    give(b) { b.holder.visible = false; b.lost = true; },
  };
  const items = [], drawn = new Set();
  const crowd = {
    add(kind, air = false) { const it = { id: items.length + 1, who: kind + items.length, kind, paint: kind, look: 0, air, x: 4, y: air ? -46 : 1, z: -8, yaw: 0, pitch: 0, roll: 0, phase: 0, walk: 0, idle: 0, sc: 1, h: 2, r: 2, shown: false, fade: 0, glowK: 0, m: {} }; items.push(it); return it; },
    byWho: (who) => items.find((i) => i.who === who) || null,
    show(it) { it.shown = true; it.fade = 0; },
    update(dt) { // as crowd.js: a land-born flyer takes off once m.go (flock: 4 s stand, 1 s run); then everybody shown is drawn
      drawn.clear();
      for (const it of items) {
        if (it.kind === 'flyer' && !it.air && (it.shown || it.m.go)) { it.m.wait = (it.m.wait || 0) + dt; if (it.m.wait >= 4) { it.m.run = (it.m.run || 0) + dt; if (it.m.run >= 1) it.air = true; } }
        if (it.shown) { it.fade = Math.min(1, it.fade + dt / 0.25); if (it.fade > 0) drawn.add(it); }
      }
    },
  };
  const birth = createBirth({ seed: 1 }, { bodies, crowd });
  let seen = false;
  const frame = (it) => { // hatch.js order: crowd, then birth, then the picture
    crowd.update(1 / 60); birth.update(1 / 60);
    const full = !!user && !user.lost && user.holder.visible, light = drawn.has(it);
    assert.ok(!(full && light), it.who + ': both bodies drawn');
    if (seen) assert.ok(full || light, it.who + ': no body drawn');
    seen ||= full || light;
    return { full, light };
  };
  const fresh = () => { seen = false; };
  const lose = () => { user.lost = true; user.holder.visible = false; };
  return { birth, crowd, frame, fresh, lose };
}
const run = (r, it, n) => { let last; for (let i = 0; i < n; i++) last = r.frame(it); return last; };

for (const [kind, air] of [['horn', false], ['rex', false], ['longneck', false], ['flyer', true], ['flyer', false]]) {
  test(`one body on every frame: ${kind}${air ? ' in the air' : ' on land'}`, () => {
    const r = rig(), it = r.crowd.add(kind, air);
    r.birth[air ? 'air' : 'land'](it);
    const last = run(r, it, 900);
    assert.deepEqual(last, { full: false, light: true });
    assert.equal(r.birth.busy, false);
    if (kind === 'flyer') assert.equal(it.air, true);
  });
}

test('a land-born flyer cut short lifts at once', () => {
  const r = rig(), it = r.crowd.add('flyer');
  r.birth.land(it); run(r, it, 180);
  assert.equal(it.air, false);
  r.birth.land(r.crowd.add('horn'));
  r.fresh();
  assert.equal(r.frame(it).light, true);
  assert.equal(it.air, true);
});

test('a newcomer can be hit while its full body stands', async () => {
  const { createCrowd } = await import('../src/hatch/crowd.js');
  const geo = new THREE.BoxGeometry(2, 2, 4).translate(0, 1, 0), K = { geoNear: geo, geoFar: geo, modelH: 2, chest: [0, 1, 0] };
  const attr = () => new THREE.InstancedBufferAttribute(new Float32Array(400), 4);
  const baked = { kinds: { horn: K, flyer: K }, makeMesh: (k, far, cap) => ({ mesh: new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), cap), aAnim: attr(), aTint: attr(), aGlow: attr() }), paintOf: () => null };
  const crowd = await createCrowd({}, baked);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), hit = (o) => !!crowd.hitTest(a.set(o.x, o.y + 1, o.z - 20), b.set(o.x, o.y + 1, o.z + 20));
  for (const kind of ['horn', 'flyer']) {
    crowd.clear();
    const o = crowd.add({ kind, x: 4, y: 1, z: -8 });
    const birth = createBirth({ seed: 1 }, { bodies: { take: () => ({ holder: new THREE.Group(), c: { bones: {} }, place() {}, paint() {}, setGlow() {}, animate() {} }), give() {} }, crowd });
    birth.land(o);
    assert.equal(hit(o), false, kind + ': only an orb yet');
    for (let i = 0; i < 60; i++) birth.update(1 / 60);
    assert.equal(o.shown, false);
    assert.equal(hit(o), true, kind + ': full body stands');
    for (let i = 0; i < 40 && kind === 'horn'; i++) birth.update(1 / 60);
    if (kind === 'horn') assert.deepEqual([o.shown, o.solid], [true, false]);
    crowd.drop(o.id);
    assert.equal(hit(o), false);
  }
});

test('growing another dinosaur ends the running birth and keeps the newborn whole', () => {
  const r = rig(), old = r.crowd.add('horn'); old.shown = true;
  const f = r.crowd.add('flyer');
  r.birth.land(f); run(r, f, 180);
  r.birth.grow(old, 'rex');
  r.fresh();
  assert.equal(r.frame(f).light, true);
  assert.equal(f.air, true);
  assert.equal(r.birth.busy, false);
});

test('a flyer whose full body is lost to the mini lifts at once', () => {
  const r = rig(), f = r.crowd.add('flyer');
  r.birth.land(f); run(r, f, 60);
  r.lose(); r.fresh();
  run(r, f, 40);
  assert.equal(f.shown, true);
  assert.equal(f.air, true);
});
