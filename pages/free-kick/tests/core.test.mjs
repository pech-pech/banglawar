import test from 'node:test';
import assert from 'node:assert/strict';
import { C, TWEAKS, DEFAULTS, tweaks, isDev } from '../src/config.js';
import { rng, hash32 } from '../src/rng.js';
import { save } from '../src/save.js';
import { buildReport } from '../src/report.js';

const KEYS = 'gravity drag magnus maxSpeed minSpeed spinMax knuckle bounce wetSlow inputError aimPreview dragSens tapSpeed sweet sweetLeague tapDanger dragEase dragDead keeperSkill keeperReact keeperReach keeperRead wallJump wallCountAdd windMul rainMul form rows payMul xpMul rareOdds shopPrice askOdds clauseEase troubleMul seasons camDist camHeight camSide camFov camTilt hitStop punch vibrate kickLean keeperTell wallLife netBulge crowdWave flightWide pushIn lowCam replaySlow replayOn timeScale showFps'.split(' ');

test('tweaks: exact keys, defaults in range, live singleton', () => {
  assert.deepEqual(TWEAKS.map((t) => t.key), KEYS);
  for (const t of TWEAKS) {
    assert.ok(t.min <= t.def && t.def <= t.max && t.step > 0 && t.label && t.group, t.key);
    const n = (t.def - t.min) / t.step;
    assert.ok(Math.abs(n - Math.round(n)) < 1e-6, `${t.key} default off the slider grid`);
    assert.equal(!!t.player, t.key.startsWith('cam'));
    assert.equal(DEFAULTS[t.key], t.def);
  }
  assert.equal(tweaks(), tweaks());
  assert.equal(C.WALL_DIST, 9.15);
});

test('isDev ignores camera sliders', () => {
  const T = { ...DEFAULTS, camDist: 12, camTilt: 3 };
  assert.equal(isDev(T), false);
  T.gravity = 5;
  assert.equal(isDev(T), true);
});

test('rng: deterministic, ranges, fork', () => {
  const a = rng(42), b = rng(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  assert.equal(a.seed, 42);
  const r = rng('x'), seen = new Set();
  for (let i = 0; i < 500; i++) {
    const v = r(), n = r.int(1, 3), f = r.range(-2, 2);
    assert.ok(v >= 0 && v < 1 && f >= -2 && f < 2);
    seen.add(n);
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3]);
  assert.equal(r.chance(0), false);
  assert.equal(r.chance(1), true);
  assert.equal(rng(7).fork('k')(), rng(7).fork('k')());
  assert.notEqual(rng(7).fork('k')(), rng(7).fork('j')());
  assert.notEqual(hash32(1, 2), hash32(1, 3));
  assert.equal(hash32(1, 2), hash32(1, 2) >>> 0);
});

test('save: round trip without storage, never throws', () => {
  save.set('a', { x: 1 });
  assert.deepEqual(save.get('a', null), { x: 1 });
  save.del('a');
  assert.equal(save.get('a', 5), 5);
  const loop = {}; loop.self = loop;
  assert.equal(save.set('b', loop), false);
});

test('save: fk1 prefix, broken storage is survived', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  assert.equal(save.set('meta', { stars: 2 }), true);
  assert.ok(data.has('fk1:meta'));
  data.set('fk1:bad', '{nope');
  assert.equal(save.get('bad', 'd'), 'd');
  globalThis.localStorage = { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('no'); } };
  assert.equal(save.set('q', 1), false);
  assert.equal(save.get('q', 0), 1);
  save.del('q');
  assert.equal(save.get('q', 0), 0);
  delete globalThis.localStorage;
});

test('report: at most 60 lines, holds tweaks and kicks', () => {
  const T = Object.fromEntries(TWEAKS.map((t) => [t.key, t.max]));
  const kicks = Array.from({ length: 20 }, () => ({ result: { outcome: 'goal', zone: 'top-left', dist: 20, topSpeed: 101.4, bendM: 1.234 }, input: { shot: 'curl', power: 0.8 } }));
  const out = buildReport({ build: 'b1', seed: 9, viewport: { w: 344, h: 882, dpr: 2 }, backend: 'webgl2', quality: 'low', fps: { fps: 60, p95: 18 }, T, career: Array(80).fill('line'), kicks });
  const lines = out.split('\n');
  assert.ok(lines.length <= 60, String(lines.length));
  assert.match(out, /gravity=15 \(9\.81\)/);
  assert.match(out, /KICKS \(last 12\)/);
  assert.match(out, /12\. goal top-left curl/);
  assert.match(out, /344x882 @2/);
  assert.ok(buildReport().includes('all default'));
});
