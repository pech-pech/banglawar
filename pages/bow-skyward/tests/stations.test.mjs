// Stations by index: every world, its own process (the world is chosen once, when layout.js loads).
// node --test tests/stations.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WORLD = process.env.STATIONS_WORLD;

if (!WORLD) {
  for (const w of ['sky', 'redrock', 'ember', 'frost']) {
    test(`${w}: beacons, target lists, pools and hatch rules by station index`, () => {
      const env = { ...process.env, STATIONS_WORLD: w }; delete env.NODE_TEST_CONTEXT;
      execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { env, stdio: 'pipe' });
    });
  }
} else {
  globalThis.__SKY_WORLD = WORLD;
  await run();
}

async function run() {
  const THREE = await import('../vendor/three.module.js');
  const L = await import('../src/layout.js'), P = await import('../src/play.js'), R = await import('../src/hatch/rules.js');
  const { createTargets } = await import('../src/targets.js'), { createHunt } = await import('../src/hunt.js');
  const { createFlock } = await import('../src/hatch/flock.js'), { createWander } = await import('../src/hatch/wander.js');
  const { ISLANDS, LANDS, POOLS, TARGET_SPOTS, BIG, nextStation, groundY, poolAt, inArch, islandAt, noGo } = L;
  const N = ISLANDS.length;
  assert.equal(N, BIG ? 3 : 2);

  // the beacon you see from spot k takes you to the next one, all the way round
  let at = 0;
  for (let k = 0; k < N; k++) {
    const to = nextStation(at), B = P.beaconDisc(to), from = P.muzzleOf(at);
    let kind = null;
    for (const up of [0, 0.4, 0.75]) {
      const s = P.solveShot({ from, to: { ...B.pos, y: B.pos.y + up * B.r }, speed: 80 });
      if (s && (kind = P.simulate({ from, ...s, speed: 80, beacon: B }).kind) === 'beacon') break;
    }
    assert.equal(kind, 'beacon', `spot ${at} -> ${to}`);
    at = to;
  }
  assert.equal(at, 0);

  // one target list per station, and only the next beacon may rise
  const bus = { emit() {}, on() {} };
  const ctx = { tw: (k) => (k === 'roundTargets' ? 1 : undefined), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), U: new Proxy({}, { get: (o, k) => (o[k] ||= { value: new THREE.Vector3() }) }), bus, state: 'aim', station: 0, api: {} };
  const targets = ctx.api.targets = createTargets(ctx), hunt = createHunt({ ...ctx, tw: () => undefined });
  ctx.api.hunt = { open: true };
  for (let i = 0; i < N; i++) {
    targets.activate(i); targets.update(0.1);
    const list = targets.list();
    assert.deepEqual(list.map((t) => t.id), TARGET_SPOTS[i].map((_, k) => i * 100 + k));
    assert.ok(list.some((t) => t.active));
    for (let j = 0; j < N; j++) assert.equal(targets.beacon(j).active, j === nextStation(i), `spot ${i}: beacon ${j}`);
  }
  assert.ok(hunt); // goal and visit are played through in worlds.test.mjs

  // water, ice and lava answer by name, and the hatch knows what carries
  const names = { river: 'water', ice: 'ice', lava: 'lava' }, seen = new Set();
  for (const p of POOLS) {
    const pts = p.pts ? p.pts.slice(1).map((b, i) => [(b[0] + p.pts[i][0]) / 2, (b[1] + p.pts[i][1]) / 2]) : [0, 0.3, 0.6].flatMap((q) => [0, 1.6, 3.2, 4.8].map((a) => [p.x + Math.cos(a) * p.r * q, p.z + Math.sin(a) * p.r * q]));
    for (const [x, z] of pts) {
      const g = groundY(x, z);
      if (g === null || g > p.y + 0.05 || poolAt(x, z) !== p || inArch(x, p.y - 0.1, z)) continue;
      assert.equal(P.solidAt(x, p.y - 0.1, z), names[p.kind]);
      assert.equal(R.waterDepth(x, z) > 2, p.kind !== 'ice');
      const down = R.landing(names[p.kind], { x, y: p.y, z }, 'horn');
      if (down.land) assert.ok(!noGo(down.x, down.z), `landed in the ${p.kind}`);
      seen.add(p); break;
    }
  }
  assert.equal(seen.size, POOLS.length, 'every pool has a place that answers');

  // a dinosaur never lands on an archer spot or a beacon, whichever spot it was shot from
  for (const S of ISLANDS) for (const q of [S.station, S.beacon]) {
    const l = R.landing('ground', { x: q.x, y: q.y, z: q.z }, 'runner');
    assert.ok(l.land);
    for (const T of ISLANDS) assert.ok(Math.hypot(l.x - T.station.x, l.z - T.station.z) >= R.KEEP_STATION && Math.hypot(l.x - T.beacon.x, l.z - T.beacon.z) >= R.KEEP_BEACON);
  }

  // flyers and walkers from every spot
  for (let i = 0; i < N; i++) {
    const c = { station: i, tw: () => undefined }, flock = createFlock(c), wander = createWander(c), S = ISLANDS[i].station, f = -Math.cos(S.yaw);
    const bird = { kind: 'flyer', air: true, x: S.x, y: S.y + 12, z: S.z + f * 30, yaw: 0, h: 3 };
    flock.start(bird, { x: 0, y: 4, z: f * 20 });
    for (let k = 0; k < 600; k++) flock.step(bird, 1 / 30, [bird]);
    assert.ok([bird.x, bird.y, bird.z].every(Number.isFinite) && LANDS.some((I) => Math.hypot(bird.x - I.c[0], bird.z - I.c[2]) < I.R + 140), `flyer of spot ${i} stays near its land`);
    const l = R.landing('ground', { x: S.x, y: S.y, z: S.z + f * 20 }, 'horn');
    const beast = { id: 1, kind: 'horn', x: l.x, y: l.y, z: l.z, yaw: 0, h: 3, r: 1.3 };
    wander.start(beast);
    for (let k = 0; k < 900; k++) wander.step(beast, 1 / 30, [beast]);
    assert.ok(islandAt(beast.x, beast.z), `walker of spot ${i} is still on the land`);
    assert.ok(!noGo(beast.x, beast.z), `walker of spot ${i} stands somewhere allowed`);
  }
}
