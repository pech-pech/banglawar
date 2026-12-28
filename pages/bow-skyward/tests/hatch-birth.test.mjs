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
  return { birth, crowd, frame, fresh };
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
