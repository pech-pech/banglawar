import assert from 'node:assert/strict';
import { BUILD, TWEAKS, DEFAULTS, makeCfg, diffs, applyCfg, clampTweak, isDev } from '../src/config.js';
import { KEY, data, load, persist, repair, defaults } from '../src/save.js';

// every default survives its own clamp/snap, keys unique
assert.equal(new Set(TWEAKS.map((t) => t.key)).size, TWEAKS.length);
for (const t of TWEAKS) assert.equal(clampTweak(t.key, t.def), t.def, t.key);
const cfg = makeCfg({ timerSec: 999, nope: 1, acc1: 'x' });
assert.equal(cfg.timerSec, 60);
assert.equal(cfg.acc1, DEFAULTS.acc1);
assert.deepEqual(diffs(cfg), { timerSec: 60 });
cfg.rivalStep = 3;
assert.deepEqual(diffs(applyCfg(cfg, {})), {});
assert.equal(cfg.rivalStep, 3);
assert.equal(isDev(cfg), false);
assert.equal(clampTweak('timerSec', ''), undefined);
assert.equal(BUILD, 'cd3d-2');
assert.deepEqual([DEFAULTS.questionFontPx, DEFAULTS.loopGlow, 'cordGlow' in DEFAULTS], [22, 1, false]);
assert.deepEqual([clampTweak('questionFontPx', 3), clampTweak('questionFontPx', 99)], [16, 30]);
assert.deepEqual(diffs(makeCfg({ cordGlow: 2 })), {}); // an old save's cord tweak is ignored
assert.ok(!TWEAKS.some((t) => /cord|4 (boards|answers|dementors)|four/i.test(t.label)));

// no localStorage, broken JSON, throwing storage: never throws
assert.deepEqual(load(), defaults());
persist();
globalThis.localStorage = { getItem: () => '{oops', setItem: () => { throw new Error('full'); } };
assert.deepEqual(load(), defaults());
persist();

// field by field repair
const bad = repair({ v: 3, bank: -5, unlocked: ['starpin', 'fake', 'starpin'], spell: 'moonwisp', mode: 'x', readUpTo: 9, vol: 7,
  wins: 2, tweaks: { gravity: 3, a: 'b' }, presets: { a: { gravity: 2 }, b: 4 }, memory: 5, extra: 'kept' });
assert.equal(bad.v, 3);
assert.equal(bad.bank, 0);
assert.deepEqual(bad.unlocked, ['tidelash', 'starpin']);
assert.equal(bad.spell, 'tidelash');
assert.equal(bad.mode, 'movie');
assert.equal(bad.readUpTo, 7);
assert.equal(bad.vol, 1);
assert.equal(bad.wins, 2);
assert.deepEqual(bad.tweaks, { gravity: 3 });
assert.deepEqual(bad.presets, { a: { gravity: 2 } });
assert.deepEqual(bad.memory, { seen: {}, missed: {} });
assert.equal(bad.extra, 'kept');

// round trip keeps the same object
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const ref = load();
data.bank = 750; data.unlocked.push('emberlance'); data.spell = 'emberlance';
persist();
assert.ok(store[KEY]);
data.bank = 0;
assert.equal(load(), ref);
assert.equal(ref.bank, 750);
assert.equal(ref.spell, 'emberlance');
console.log('save.test ok');
