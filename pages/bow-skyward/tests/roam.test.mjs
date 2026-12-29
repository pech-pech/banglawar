// Roaming places (src/worlds/roam.js): seeded, always on fair ground, data restored. One world per child process (layout.js picks its world once).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const src = new URL('../src/', import.meta.url).href;
const run = (world) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
  globalThis.__SKY_WORLD = '${world}';
  const L = await import('${src}layout.js'), { SPOTS } = await import('${src}kinds.js'), M = await import('${src}worlds/roam.js');
  const before = JSON.stringify(SPOTS), out = { bad: [], runs: [], far: 0 };
  for (const st of [0, 1, 2].slice(0, L.ISLANDS.length)) {
    const go = () => { const marks = L.HOMES[st].marks.map(([x, z, r]) => ({ x, z, r })); const ctx = { seed: 7, station: st, state: 'aim', tw: () => 1, api: { dinos: { _dbg: { homes: { [st]: { marks } }, world: {} } } } }; const R = M.createRoam(ctx); R.reset(st);
      const last = new Map(); for (let i = 0; i < 60 * 180; i++) { R.update(1 / 60); if (i % 60) continue; for (const p of R.places) { const q = last.get(p); if (q) { const d = Math.hypot(p.x - q[0], p.z - q[1]); out.far = Math.max(out.far, Math.hypot(p.x - q[2], p.z - q[3])); if (d > 1.05) out.bad.push(['speed', d]); if (d > 0 && L.noGo(p.x, p.z)) out.bad.push(['noGo', st, p.kind]); if (d > 0 && (p.z - L.ISLANDS[st].station.z) * (Math.cos(L.ISLANDS[st].station.yaw) > 0 ? -1 : 1) < 11) out.bad.push(['near', st, p.kind]); } last.set(p, [p.x, p.z, q ? q[2] : p.x, q ? q[3] : p.z]); } }
      const res = JSON.stringify(R.places.map((p) => [p.x.toFixed(3), p.z.toFixed(3)])); ctx.tw = () => 0; R.update(1); if (JSON.stringify(SPOTS) !== before) out.bad.push(['not restored', st]); return res; };
    out.runs.push([go(), go()]);
  }
  out.same = JSON.stringify(SPOTS) === before; console.log(JSON.stringify(out));
`]).toString());

for (const world of ['redrock', 'ember', 'frost']) test(`${world}: places wander far, stay fair, same seed same way`, () => {
  const o = run(world);
  assert.deepEqual(o.bad.slice(0, 5), []);
  for (const [a, b] of o.runs) assert.equal(a, b);
  assert.ok(o.far > 20, `went ${o.far} m`);
  assert.ok(o.same);
});

test('Sky Meadows: nothing moves', () => {
  const o = run('sky');
  assert.ok(o.same);
  assert.equal(o.far, 0);
});
