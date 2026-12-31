import test from 'node:test';
import assert from 'node:assert/strict';
import { createStage, D_BACK, D_BOARD } from '../src/stage.js';
import { candleSpots } from '../src/candles.js';

const SIZES = [[344, 882], [475, 638], [384, 824], [704, 823], [882, 704], [816, 568], [1366, 768]];
const TOPS = [95, 120, 145, 170];

function each(fn) {
  const s = createStage();
  for (const [w, h] of SIZES) for (const top of TOPS) {
    s.resize(w, h); s.setTop(top);
    fn(s, `${w}x${h} top ${top}`);
  }
}
const rows = [-1, 0, 1];

test('sizes follow the contract', () => {
  const s = createStage(); s.resize(475, 638); s.setTop(130);
  assert.ok(Math.abs(s.demH - 294.5) < 1e-9);
  assert.equal(s.boardW, 0.275 * 475);
  assert.equal(s.boardH, Math.round(s.boardW * 0.52));
  assert.ok(Math.abs(s.demY - (130 + 0.5 * s.demH + s.vAmp + 4)) < 1e-9);
  assert.equal(s.boards, undefined);
});

test('three boards at home never overlap and stay inside the screen, even at |u| 1.05', () => each((s, id) => {
  assert.ok(s.demPx(0, 0).x - s.demPx(-1, 0).x >= s.boardW + 8, `${id}: boards touch`);
  for (const u of [-1.05, 1.05]) {
    const x = s.demPx(u, 0).x;
    assert.ok(x - s.boardW / 2 >= 4 && x + s.boardW / 2 <= s.w - 4, `${id}: board off screen ${x}`);
  }
}));

test('Dementor row is under the question panel and on screen', () => each((s, id) => {
  assert.ok(s.demH > 0 && s.demH <= 460 && s.vAmp >= 46);
  for (const u of rows) assert.ok(s.demPx(u, -1).y - s.demH / 2 >= s.top + 4 - 1e-9, `${id}: hood under the panel`);
  assert.ok(s.demPx(0, 1).y + 0.47 * s.demH <= s.h, `${id}: hem below the screen`);
}));

test('at and toPx round-trip', () => each((s) => {
  for (const d of [D_BOARD, D_BACK]) {
    const out = { x: 0, y: 0, z: 0 };
    assert.equal(s.at(17, 333, d, out), out);
    const p = s.toPx(out.x, out.y, out.z);
    assert.ok(Math.abs(p.x - 17) < 1e-9 && Math.abs(p.y - 333) < 1e-9);
  }
}));

const wax = (s, c) => {
  const u = s.ppu(c.d) * c.s;
  return { l: c.px - 0.065 * u, r: c.px + 0.065 * u, t: c.py - 0.42 * u, b: c.py + 0.21 * u };
};
function clear(s, c, id) {
  const o = wax(s, c), reach = 0.33 * 1.05 * s.w + 0.3 * s.demH;
  const beside = o.l > s.w / 2 + reach || o.r < s.w / 2 - reach;
  if (!beside) assert.ok(o.t >= s.demY + s.vAmp + 0.47 * s.demH, `${id}: behind the row ${JSON.stringify(c)}`);
  assert.ok(o.b <= s.h, `${id}: below screen`);
}

test('candles never sit behind a Dementor or its board, on any size', () => each((s, id) => {
  for (const c of candleSpots(s)) if (c.s > 0) clear(s, c, id);
}));

test('all 12 candles stay visible on the Fold cover and the narrow phone', () => {
  const s = createStage();
  for (const [w, h] of [[475, 638], [344, 882]]) for (const top of [95, 120, 145]) {
    s.resize(w, h); s.setTop(top);
    const spots = candleSpots(s);
    assert.equal(spots.length, 12);
    for (const c of spots) assert.ok(c.s > 0.3, `${w}x${h} top ${top}: candle shrunk to ${c.s}`);
  }
});
