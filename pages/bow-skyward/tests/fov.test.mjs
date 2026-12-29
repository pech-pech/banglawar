// Wider view (Tweak fovWide): lens numbers, archer place in the picture, fly chase lens.   node --test tests/fov.test.mjs
import test from 'node:test';
import assert from 'node:assert';
import { framing, aimPose, setWide, createCamera } from '../src/camera.js';
import { chasePose, createFlyCam, FLY_FOV } from '../src/fly/flycam.js';
import { ISLANDS } from '../src/layout.js';

const ASPECTS = [344 / 882, 475 / 638, 1, 638 / 475, 882 / 344];
// archer's horizontal place, 0 = middle, -1 = left edge
const archerX = (P, aspect) => {
  const st = ISLANDS[0].station, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), dx = st.x - P.pos.x, dz = st.z - P.pos.z;
  return (dz * fx - dx * fz) / ((dx * fx + dz * fz) * Math.tan(P.fov * Math.PI / 360) * aspect);
};
const aim = (aspect, power = 0) => aimPose(0, ISLANDS[0].station.yaw, 0, power, aspect);

test('default adds 10 degrees; Tweak range is honoured; aim zoom still takes 10 at full draw', () => {
  for (const a of ASPECTS) {
    setWide(0); const base = framing(a).fov;
    setWide(undefined); assert.ok(Math.abs(framing(a).fov - base - 10) < 1e-9);
    assert.ok(Math.abs(aim(a, 1).fov - (base + 0)) < 1e-9);
    setWide(30); assert.ok(Math.abs(framing(a).fov - base - 30) < 1e-9);
    setWide(99); assert.ok(Math.abs(framing(a).fov - base - 30) < 1e-9);
  }
  setWide(10); assert.ok(Math.abs(framing(475 / 638).fov - 72) < 0.05);
});

test('archer stays where they were across the screen, in the left third on tall screens', () => {
  for (const a of ASPECTS) for (const p of [0, 1]) {
    setWide(0); const was = archerX(aim(a, p), a);
    for (const w of [10, 30]) {
      setWide(w); const now = archerX(aim(a, p), a);
      assert.ok(now < -0.3 && now <= was + 0.06, `aspect ${a.toFixed(2)} wide ${w}: ${now.toFixed(3)} was ${was.toFixed(3)}`);
    }
  }
  setWide(10);
});

test('the rigs read the Tweak: aim camera and fly chase', () => {
  let v = 20;
  const cam = { aspect: 475 / 638, fov: 0, position: { set() {} }, rotation: { set() {} } };
  const ctx = { camera: cam, station: 0, tw: (k) => (k === 'fovWide' ? v : undefined), rt: 0 };
  const rig = createCamera(ctx); rig.set('aim', { cut: true }); rig.update(0.016);
  assert.ok(Math.abs(cam.fov - 82) < 0.05, 'aim ' + cam.fov);
  assert.strictEqual(chasePose(0, 16, 0.7, {}, {}).fov, FLY_FOV + 10);
  assert.strictEqual(chasePose(0, 16, 0.7, { wide: 0 }, {}).fov, FLY_FOV);
  const fly = createFlyCam({ ...ctx, fly: { x: 0, y: 16 } }); fly.update(0.016);
  assert.ok(Math.abs(cam.fov - 82) < 0.05, 'fly ' + cam.fov);
  setWide(10);
});
