import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CFG_DEFS, defaultCfg, isDev, diffCfg, cleanCfg, encodePreset, decodePreset } from '../js/config.js';
import { makeStore } from '../js/save.js';
import { TRACK, MODIFIERS, unlockedFrom, awardRun } from '../js/unlocks.js';
import { buildReport } from '../js/report.js';
import { newTable } from '../js/league.js';
import { dealRound } from '../js/draft.js';
import { CARDS, STARTER_IDS } from '../js/cards.js';
import { makeRng } from '../js/rng.js';

function mem(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}
const boom = () => { throw new Error('nope'); };
const broken = { getItem: boom, setItem: boom, removeItem: boom };

// Seat 0 wins `wins` of 3 battles; title sets the table so seat 0 is first.
function fakeRun(wins, { title = false, seedText = 'ABC123', ...rest } = {}) {
  const table = newTable();
  table[title ? 0 : 1].pts = 9;
  const battles = [0, 1, 2].map(r => [
    { a: 0, b: 1, log: { winner: r < wins ? 'a' : 'b', beats: 4, hpA: 3, hpB: 0 } },
    { a: 2, b: 3, log: { winner: 'draw', beats: 12, hpA: 1, hpB: 1 } },
  ]);
  return {
    v: 1, seedText, seed: 7, replay: false, cfg: defaultCfg(), modifierId: null, phase: 'end', round: 3, pickNo: 6,
    lords: ['You', 'Hatshepsut', 'Genghis Khan', 'Queen Medb'].map((name, seat) => ({ seat, name })),
    history: [{ round: 1, pickNo: 1, takes: [{ seat: 0, cardId: 'thor' }, { seat: 1, cardId: 'troy' }] }],
    battles, table, ...rest,
  };
}

test('cfg defs: unique keys, defaults in range and on step', () => {
  assert.equal(new Set(CFG_DEFS.map(d => d.key)).size, CFG_DEFS.length);
  for (const d of CFG_DEFS) assert.ok(d.def >= d.min && d.def <= d.max && d.label, d.key);
  assert.deepEqual(cleanCfg(defaultCfg()), defaultCfg());
  assert.equal(isDev(defaultCfg()), false);
  assert.deepEqual(diffCfg({ ...defaultCfg(), strikers: 5 }), { strikers: 5 });
});

test('preset round trip, non-ASCII name, clamping, junk', () => {
  const cfg = { ...defaultCfg(), botNoise: 2.5, beatMs: 800 };
  const name = 'বাংলা ⚔️ Łódź';
  const code = encodePreset(name, cfg);
  assert.match(code, /^WT1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodePreset(` ${code}\n`), { name, cfg });
  const raw = 'WT1.' + Buffer.from(JSON.stringify({ n: 'x', d: { towerEvery: 0, picks: 99, nope: 1, strikers: '9' } })).toString('base64url');
  const { cfg: got } = decodePreset(raw);
  assert.equal(got.towerEvery, 1);
  assert.equal(got.picks, 6);
  assert.equal(got.strikers, 3);
  assert.ok(!('nope' in got));
  for (const bad of ['', 'WT1.', 'WT1.!!!', 'WT2.abc', 'WT1.' + Buffer.from('[1]').toString('base64url'), null]) {
    assert.equal(decodePreset(bad), null);
  }
});

test('extreme draft settings still deal', () => {
  for (const edge of ['min', 'max']) {
    const cfg = { ...defaultCfg() };
    for (const d of CFG_DEFS.filter(d => d.group === 'Draft')) cfg[d.key] = d[edge];
    for (const mod of [null, 'siege']) {
      let used = {};
      for (const round of [1, 2, 3]) {
        const out = dealRound(STARTER_IDS, used, round, cfg, makeRng(round), mod);
        used = out.usedCounts;
        for (const pack of out.packs) {
          assert.equal(pack.length, cfg.packSize);
          assert.equal(new Set(pack).size, pack.length);
          assert.ok(pack.every(id => CARDS.some(c => c.id === id)));
        }
      }
    }
  }
});

test('store: round trips, defaults, throwing storage', () => {
  const s = makeStore(mem());
  assert.equal(s.marks, 0);
  s.addMarks(2);
  s.saveRun({ v: 1, phase: 'draft' });
  s.setCfg({ ...defaultCfg(), strikers: 4 });
  s.savePreset('a', defaultCfg());
  s.savePreset('a', { ...defaultCfg(), picks: 3 });
  s.setPrefs({ sound: false });
  s.addRecord({ place: 1 });
  assert.equal(s.marks, 2);
  assert.equal(s.loadRun().phase, 'draft');
  assert.equal(s.cfg().strikers, 4);
  assert.deepEqual(s.presets().map(p => [p.name, p.cfg.picks]), [['a', 3]]);
  assert.deepEqual(s.prefs(), { sound: false, motion: true, seenHelp: false });
  assert.deepEqual(s.records(), [{ place: 1 }]);
  s.deletePreset('a');
  s.clearRun();
  assert.deepEqual(s.presets(), []);
  assert.equal(s.loadRun(), null);
  for (const t of [makeStore(broken), makeStore(null)]) {
    assert.equal(t.marks, 0);
    assert.equal(t.loadRun(), null);
    assert.deepEqual(t.cfg(), defaultCfg());
    assert.equal(t.saveRun({ v: 1 }), false);
    t.clearRun(); t.addMarks(1); t.setPrefs({}); t.savePreset('a', {}); t.deletePreset('a'); t.addRecord({});
  }
});

test('newer data is never written over', () => {
  const newer = { marks: '{"v":2,"d":{"marks":9,"extra":1}}', cfg: '{"v":2,"d":{"strikers":5}}', run: '{"v":1,"d":{"v":2,"phase":"draft"}}' };
  const st = mem(Object.fromEntries(Object.entries(newer).map(([k, v]) => ['wt.' + k, v])));
  const s = makeStore(st);
  assert.equal(s.marks, 9);
  assert.equal(s.loadRun(), null);
  s.addMarks(1); s.setCfg(defaultCfg()); s.saveRun({ v: 1, phase: 'draft' }); s.clearRun();
  awardRun(s, fakeRun(2));
  for (const [k, v] of Object.entries(newer)) assert.equal(st.m.get('wt.' + k), v);
});

test('older data is read; corrupt data is backed up before being replaced', () => {
  const st = mem({ 'wt.marks': '4', 'wt.presets': '{oops' });
  const s = makeStore(st);
  assert.equal(s.marks, 4);
  s.addMarks(1);
  assert.equal(s.marks, 5);
  assert.deepEqual(s.presets(), []);
  s.savePreset('new', defaultCfg());
  assert.equal(st.m.get('wt.bak.presets.1'), '{oops');
  assert.equal(s.presets().length, 1);
});

test('keys from another build survive a settings rewrite', () => {
  const st = mem({ 'wt.cfg': '{"v":1,"d":{"future":3,"strikers":5}}' });
  makeStore(st).setCfg(defaultCfg());
  assert.deepEqual(JSON.parse(st.m.get('wt.cfg')).d, { future: 3 });
});

test('unlock track', () => {
  const cfg = defaultCfg();
  assert.deepEqual(unlockedFrom(0, cfg), { cards: [], lords: [], modifiers: [] });
  assert.deepEqual(unlockedFrom(3, cfg), { cards: ['fenrir'], lords: ['boudica'], modifiers: [] });
  assert.deepEqual(unlockedFrom(0, { ...cfg, unlockAll: 1 }).modifiers, ['siege']);
  assert.equal(MODIFIERS.siege.name, 'Siege Season');
  assert.equal(TRACK.length, 3);
});

test('awardRun pays once, also after a reload', () => {
  const st = mem();
  const run = fakeRun(2, { title: true });
  const s = makeStore(st);
  const first = awardRun(s, run);
  assert.equal(first.marksEarned, 4);
  assert.deepEqual(first.unlocked.map(u => u.id), ['fenrir', 'boudica']);
  assert.deepEqual(first.next, { type: 'modifier', id: 'siege', name: 'Siege Season', need: 1 });
  assert.deepEqual(awardRun(s, run), first);
  const reloaded = makeStore(st);
  assert.deepEqual(awardRun(reloaded, JSON.parse(JSON.stringify(run))), first);
  assert.equal(reloaded.marks, 4);
  awardRun(reloaded, fakeRun(1, { seedText: 'OTHER1' }));
  assert.equal(reloaded.marks, 5);
});

test('awardRun pays nothing for replay, unlockAll, no wins, unfinished', () => {
  const s = makeStore(mem());
  for (const run of [
    fakeRun(3, { replay: true }),
    fakeRun(3, { cfg: { ...defaultCfg(), unlockAll: 1 } }),
    fakeRun(0, { title: true }),
    fakeRun(3, { phase: 'result' }),
    null,
  ]) assert.equal(awardRun(s, run).marksEarned, 0);
  assert.equal(s.marks, 0);
});

test('awardRun with unwritable storage still pays only once per session', () => {
  const s = makeStore(broken);
  const run = fakeRun(1);
  assert.deepEqual(awardRun(s, run), awardRun(s, run));
});

test('report', () => {
  const text = buildReport(fakeRun(2, { cfg: { ...defaultCfg(), strikers: 4 } }), { build: 'b1', store: makeStore(mem()) });
  for (const bit of ['b1', 'ABC123', 'strikers=4', 'You: Thor', 'Walls of Troy', 'R1 You vs Hatshepsut: You won', 'Standings']) {
    assert.ok(text.includes(bit), bit);
  }
  assert.ok(buildReport(null).includes('No war yet'));
});
