import test from 'node:test';
import assert from 'node:assert/strict';
import { createStage, D_BACK, D_BOARD } from '../src/stage.js';

const SIZES = [[344, 882], [475, 638], [384, 824], [704, 823], [882, 704], [816, 568], [1366, 768]];
const TOPS = [95, 120, 145, 170];

function each(fn) {
  const s = createStage();
  for (const [w, h] of SIZES) for (const top of TOPS) {
    s.resize(w, h); s.setTop(top);
    fn(s, `${w}x${h} top ${top}`);
  }
}
const rect = b => ({ l: b.x - b.w / 2, r: b.x + b.w / 2, t: b.y - b.h / 2, b: b.y + b.h / 2 });

test('boards never overlap', () => each((s, id) => {
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = rect(s.boards[i]), b = rect(s.boards[j]);
    assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `${id}: ${i} overlaps ${j}`);
  }
}));

test('boards stay at least 4 px inside the screen', () => each((s, id) => {
  for (const b of s.boards) {
    const r = rect(b);
    assert.ok(r.l >= 4 && r.r <= s.w - 4 && r.t >= 4 && r.b <= s.h - 4, `${id}: ${JSON.stringify(r)}`);
  }
}));

test('boards keep 70 px below the Dementor row', () => each((s, id) => {
  for (const b of s.boards) {
    const gap = rect(b).t - (s.demY + s.demH / 2);
    assert.ok(gap >= 70 - 1e-6, `${id}: gap ${gap}`);
  }
}));

test('cord ties are on the board and never behind an upper board', () => each((s, id) => {
  s.boards.forEach((b, i) => {
    const r = rect(b);
    assert.ok(b.ax >= r.l && b.ax <= r.r, `${id}: ax ${i}`);
    if (s.w < 420 && i % 2) for (const k of [0, 2]) {
      const u = rect(s.boards[k]);
      assert.ok(b.ax < u.l || b.ax > u.r, `${id}: cord ${i} behind ${k}`);
    }
  });
}));

test('Dementor row is on screen and under the question panel', () => each((s, id) => {
  assert.ok(s.demH > 0 && s.demH <= 150);
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const p = s.demPx(u, v);
    assert.ok(p.x - 0.3 * s.demH >= 0 && p.x + 0.3 * s.demH <= s.w, `${id}: x ${p.x}`);
  }
  assert.ok(s.demPx(0, -1).y - s.demH / 2 >= s.top + 4, `${id}: hood under the panel`);
}));

test('at and toPx round-trip', () => each((s) => {
  for (const d of [D_BOARD, D_BACK]) {
    const out = { x: 0, y: 0, z: 0 };
    assert.equal(s.at(17, 333, d, out), out);
    const p = s.toPx(out.x, out.y, out.z);
    assert.ok(Math.abs(p.x - 17) < 1e-9 && Math.abs(p.y - 333) < 1e-9);
  }
}));

test('candles never sit on a board or in the Dementor row', async () => {
  const { candleSpots } = await import('../src/candles.js');
  each((s, id) => {
    for (const c of candleSpots(s)) {
      assert.ok(c.s > 0.3, `${id}: candle shrunk to ${c.s}`);
      const u = s.ppu(c.d) * c.s, l = c.px - 0.065 * u, r = c.px + 0.065 * u, t = c.py - 0.42 * u, b = c.py + 0.21 * u;
      assert.ok(t >= s.demY + 0.82 * s.demH, `${id}: in Dementor row ${t}`);
      assert.ok(b <= s.h, `${id}: below screen`);
      for (const bd of s.boards) {
        const o = rect(bd);
        assert.ok(r <= o.l || l >= o.r || b <= o.t || t >= o.b, `${id}: behind board ${JSON.stringify(c)}`);
      }
    }
  });
});
