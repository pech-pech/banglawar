import test from 'node:test';
import assert from 'node:assert/strict';
import { pullToAim, strokeGain, arcTo, arcPoint } from '../src/aim.js';
import { createStage, D_BACK } from '../src/stage.js';

const cfg = { pullMax: 170, pullMin: 0.25, aimSensX: 1.4, boltSpeed: 30, gravity: 6 };
const SIZES = [[475, 638], [344, 882]];
function stageFor(w, h) { const s = createStage(); s.resize(w, h); s.setTop(100); return s; }
const aim = (s, startX, startY, dx, dy) => pullToAim({ dx, dy, startX, startY, w: s.w, h: s.h }, cfg, s);

test('the arc lands on the target within 1 cm', () => {
  for (const [w, h] of SIZES) {
    const s = stageFor(w, h), from = s.at(w - 100, h - 150, 2);
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
      const p = s.demPx(u, v), to = s.at(p.x, p.y, D_BACK);
      const a = arcTo(from, to, cfg.boltSpeed, cfg.gravity);
      const end = arcPoint(from, a, cfg.gravity, a.T, {});
      assert.ok(Math.hypot(end.x - to.x, end.y - to.y, end.z - to.z) < 0.01);
      // crossing of the back plane, as flight.js computes it
      const hit = arcPoint(from, a, cfg.gravity, (-D_BACK - from.z) / a.vz, {});
      assert.ok(Math.hypot(hit.x - to.x, hit.y - to.y) < 0.01);
    }
  }
});

test('a stroke started low still reaches full power above the bottom edge', () => {
  for (const [w, h] of SIZES) {
    const s = stageFor(w, h);
    for (let startY = h - 30; startY > h * 0.3; startY -= 7) {
      assert.equal(aim(s, w / 2, startY, 0, h - 4 - startY).power, 1, `startY ${startY}`);
      const g = strokeGain(startY, h, cfg.pullMax);
      assert.ok(g >= 1);
      if (startY <= h - 110) assert.ok(g <= 1.7, `too twitchy from ${startY}: ${g}`);
    }
  }
});

test('every Dementor slot is reachable from any start point with room', () => {
  for (const [w, h] of SIZES) {
    const s = stageFor(w, h);
    for (let startX = 8; startX <= w - 8; startX += (w - 16) / 8) for (let startY = 110; startY <= h - 76; startY += 40) {
      for (const u of [-1.05, -1, 0, 1, 1.05]) for (const v of [-1, 0, 1]) {
        const p = s.demPx(u, v), dx = (p.x - startX) / cfg.aimSensX;
        let lo = 0, hi = h - 4 - startY;                        // py falls as the pull grows
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (aim(s, startX, startY, dx, m).py > p.y) lo = m; else hi = m; }
        const r = aim(s, startX, startY, dx, hi);
        assert.ok(Math.abs(r.px - p.x) < 0.5 && Math.abs(r.py - p.y) < 0.5, `${w}x${h} from ${startX},${startY} to ${u},${v}: ${r.px},${r.py}`);
        assert.ok(r.ready);
        assert.ok(startX + dx >= 0 && startX + dx <= w && startY + hi <= h, 'the finger stays on screen');
      }
    }
  }
});

test('release under pullMin cancels, and power and height run one way', () => {
  const s = stageFor(475, 638), need = cfg.pullMin * cfg.pullMax;
  assert.equal(aim(s, 200, 300, 0, 0).ready, false);
  assert.equal(aim(s, 200, 300, 0, -80).power, 0);
  assert.equal(aim(s, 200, 300, 50, need - 1).ready, false);
  assert.equal(aim(s, 200, 300, 50, need + 1).ready, true);
  let last = Infinity;
  for (let dy = 0; dy <= 170; dy += 2) { const r = aim(s, 200, 300, 0, dy); assert.ok(r.py <= last); last = r.py; }
  assert.ok(Math.abs(last - (s.demY - 0.6 * s.demH)) < 0.5);
});

test('the height knots: under the chest, the body band, over the hoods', () => {
  const s = stageFor(475, 638);
  const at = power => (aim(s, 200, 300, 0, power * cfg.pullMax).py - s.demY) / s.demH;
  for (const [power, y] of [[cfg.pullMin, 0.55], [0.55, 0.3], [0.92, -0.3], [1, -0.6]]) assert.ok(Math.abs(at(power) - y) < 1e-6, `${power}: ${at(power)}`);
});
