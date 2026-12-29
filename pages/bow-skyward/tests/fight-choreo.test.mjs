// node --test tests/fight-choreo.test.mjs : every pair, both orders, both winners, 20 seeds. No browser, no three.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, TAU } from '../src/layout.js';
import { BEATS, canFight } from '../src/fight/rules.js';
import { plan, at, contacts, steer, place, turnRate } from '../src/fight/choreo.js';

const KIN = { longneck: [19.9, 11, 3.5, 'quad'], rex: [10.9, 5.2, 2.8, 'big'], spino: [12, 6.2, 3, 'big'], horn: [6.9, 2.9, 2.3, 'quad'], plate: [8.8, 4.3, 2.5, 'quad'], raptor: [3.45, 1.75, 0.75, 'small'], runner: [2.9, 1.9, 0.7, 'small'], flyer: [5.2, 1.4, 1.5, 'air'] };
const PAIRS = [];
for (const a in KIN) for (const b in KIN) if (canFight({ kind: a, air: a === 'flyer' }, { kind: b, air: b === 'flyer' })) PAIRS.push([a, b]);
const make = (kind, x, z, yaw, y = 0) => { const [len, height, body, style] = KIN[kind]; return { kind, len, height, body, style, air: style === 'air', x, y, z, yaw }; };
const DUR = [0.9, 1.7, 2.4, 1], DT = 1 / 60, W = () => ({ x: 0, z: 0, yaw: 0, v: 0, lookX: 0, lookY: 0, lookZ: 0 });
const wrap = (a) => a - TAU * Math.round(a / TAU);
function each(fn) {
  for (const [ka, kb] of PAIRS) for (let winner = 0; winner < 2; winner++) for (let seed = 1; seed <= 20; seed++) {
    const r = mulberry32(seed * 977), min = KIN[ka][2] + KIN[kb][2], D = min + 0.1 + r() * 6, th = r() * TAU, air = ka === 'flyer';
    const A = make(ka, 3, -4, r() * TAU, air ? 30 : 0), B = make(kb, 3 + Math.sin(th) * D, -4 + Math.cos(th) * D, r() * TAU, air ? 36 : 0);
    fn(plan(A, B, winner, seed), A, B, `${ka}/${kb} winner ${winner} seed ${seed}`, winner);
  }
}
test('pairs: every kind with every other, flyers only with flyers', () => assert.equal(PAIRS.length, 7 * 6 + 1));
test('starts where they stand, never jumps, never overlaps', () => each((P, A, B, tag) => {
  const w = [W(), W()], last = [W(), W()];
  [A, B].forEach((f, i) => { at(P, 'notice', 0, i, w[i]); assert.ok(Math.hypot(w[i].x - f.x, w[i].z - f.z) < 1e-6 && Math.abs(wrap(w[i].yaw - f.yaw)) < 1e-6, tag); });
  let first = true;
  for (let n = 0; n < 4; n++) for (let t = 0; t <= DUR[n] + 1e-9; t += DT) {
    for (let i = 0; i < 2; i++) {
      at(P, BEATS[n], t / DUR[n], i, w[i]);
      for (const k in w[i]) assert.ok(Number.isFinite(w[i][k]), tag + ' ' + k);
      if (!first) assert.ok(Math.hypot(w[i].x - last[i].x, w[i].z - last[i].z) <= 0.15, `${tag} jump ${BEATS[n]} ${t}`);
      Object.assign(last[i], w[i]);
    }
    assert.ok(Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z) >= A.body + B.body - 1e-6, `${tag} overlap ${BEATS[n]} ${t}`);
    first = false;
  }
}));
test('three blows, the last by the winner, weapon in reach', () => each((P, A, B, tag, winner) => {
  const c = contacts(P), w = [W(), W()];
  assert.equal(c.length, 3, tag); assert.equal(c[2].by, winner, tag); assert.equal(c[2].big, 1);
  for (let k = 0; k < 3; k++) {
    assert.ok(c[k].t > (k ? c[k - 1].t : 0) && c[k].t < 1, tag);
    for (let i = 0; i < 2; i++) at(P, 'clash', c[k].t, i, w[i]);
    const me = P.S[c[k].by], foe = P.S[1 - c[k].by], d = Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z);
    assert.ok(d >= A.body + B.body - 0.4 && d < Math.max(me.reach + foe.front, A.body + B.body) + 0.6, `${tag} distance ${d}`);
  }
}));
/** A stand-in beast: turns at once, picks up speed like a giant does, takes the shove as given. */
const body = (f) => ({ ...f, pos: { x: f.x, z: f.z }, speed: 0, drive: { v: 0, turn: 0, sx: 0, sz: 0 } });
test('followed by steer() at 60 Hz: turn limits kept, blows met, no overlap', () => each((P, A, B, tag) => {
  const F = [body(A), body(B)], w = W(), c = contacts(P); let k = 0;
  for (let n = 0; n < 4; n++) for (let t = DT; t <= DUR[n] + 1e-9; t += DT) {
    for (let i = 0; i < 2; i++) {
      const f = F[i], d = f.drive; steer(f, at(P, n, t / DUR[n], i, w), DT);
      assert.ok(Math.abs(d.turn) <= turnRate(f) + 1e-9 && d.v >= -1 && Number.isFinite(d.sx + d.sz), tag);
      f.speed += (d.v - f.speed) * (1 - Math.exp(-1.6 * DT)); f.yaw += d.turn * DT;
      const x = f.pos.x, z = f.pos.z; f.pos.x += (Math.sin(f.yaw) * f.speed + d.sx) * DT; f.pos.z += (Math.cos(f.yaw) * f.speed + d.sz) * DT;
      assert.ok(Math.hypot(f.pos.x - x, f.pos.z - z) < 0.3, tag + ' too fast');
    }
    const dist = Math.hypot(F[0].pos.x - F[1].pos.x, F[0].pos.z - F[1].pos.z);
    assert.ok(dist > A.body + B.body - 0.4, `${tag} overlap ${dist} ${BEATS[n]} ${t}`);
    if (n === 2 && k < 3 && t / DUR[2] >= c[k].t) { for (let i = 0; i < 2; i++) { at(P, 2, c[k].t, i, w); const e = Math.hypot(F[i].pos.x - w.x, F[i].pos.z - w.z); assert.ok(e < 0.5, `${tag} blow ${k} side ${i} off by ${e}`); } k++; }
  }
}));
test('place: stays when free, shifts off a wall, gives up with no ground', () => {
  const A = make('rex', 0, 0, 0), B = make('horn', 8, 0, 0), P = plan(A, B, 0, 3), cx = P.cx;
  assert.equal(place(P, () => true), P); assert.equal(P.cx, cx);
  assert.equal(place(P, () => false), null);
  const w = W(); let low = Infinity; for (let s = 1; s <= 4; s += 0.05) for (let i = 0; i < 2; i++) low = Math.min(low, at(P, Math.min(3, s | 0), s - Math.min(3, s | 0), i, w).z);
  const wall = low + 1; assert.equal(place(P, (x, z) => z >= wall), P);
  for (let n = 1; n < 4; n++) for (let u = 0; u <= 1; u += 0.05) for (let i = 0; i < 2; i++) assert.ok(at(P, n, u, i, w).z >= wall - 0.05);
  at(P, 0, 0, 0, w); assert.ok(Math.hypot(w.x, w.z) < 1e-6, 'start unchanged');
});
test('flyers: height too, without jumps', () => {
  const P = plan(make('flyer', 0, 0, 0, 30), make('flyer', 7, 0, 0, 36), 1, 5), w = W(); let y = 30;
  for (let n = 0; n < 4; n++) for (let t = 0; t <= DUR[n]; t += DT) { at(P, n, t / DUR[n], 0, w); assert.ok(Math.abs(w.y - y) <= 0.15); y = w.y; }
});
