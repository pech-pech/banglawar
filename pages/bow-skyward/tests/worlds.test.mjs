// The new worlds in maths (owner: maker TESTS). CONTRACT-WORLDS.md is the rule book.
//   node --test tests/worlds.test.mjs          (under 25 s)
//   SKY_CHILD=redrock@0.8 node tests/worlds.test.mjs     one world on its own, prints its findings as JSON
// One child process per world and land size: layout.js picks its world once, at load (globalThis.__SKY_WORLD).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from '../vendor/three.module.js';

const SIZES = [...['redrock', 'ember', 'frost'].flatMap((w) => [`${w}@1`, `${w}@0.8`, `${w}@1.25`]), 'sky@1'];
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const FAIR_MIN = 0.25; // share of the points within reach where an animal may stand (Sky Meadows prints its own for comparison) // admin default
const PREP = 'prepare';

// Sky Meadows as it was: numbers from `git show 0dbc755:pages/bow-skyward/src/layout.js`
const OLD = {"ground":[[0,0,0.12948394424629517],[0,27,1],[-34,-12,1],[-32,6,9.176945075831988],[31,16,5.37752915604614],[24,-26,3.88793110851376],[12,12,-0.10927305421769185],[-20,-30,-0.40958694529783335],[44,0,null],[0,-46,-0.419716607374121],[6,-254,11.4],[-18,-170,11.4],[14,-205,5],[30,-205,6.6384],[14,-165,7.9],[14,-150,7.898356200006796],[-30,-222,25.549275823351202],[52,-232,22.210315607295712],[42,-182,14.047236955033844],[10,-240,10.231240608466862],[-40,-200,11.020123873088902],[70,-215,10.041569471459763],[10,-275,9.760666790050992],[2.5,-3.5,0.35906055817134463],[-7,5,0.16271217950403172]],"sweep":[3317,23617.535716104212,1169498.8507346173],"spots":[[[-9,-4,1.1,2.2,-1,0.059702239144098,2.259702239144098],[12,-14,1.1,2.2,-1,0.07406870695897827,2.2740687069589782],[-24,-18,1.2,2.6,-1,-0.29493224738994317,2.305067752610057],[3,-36,1.3,2.2,-1,-0.09397069478735887,2.1060293052126413],[-30,-72,1.8,2.6,0,6,8.6],[34,-88,1.9,2.6,1,14,16.6],[-8,-98,1.9,2.6,2,-7,-4.4],[-46,-118,2.3,3,3,19,22],[58,-124,2.3,3,4,3,6]],[[-14,-232,1.1,2.2,-1,13.75917987048344,15.959179870483439],[32,-230,1.1,2.2,-1,10.3326164896771,12.5326164896771],[-10,-196,1.3,2.8,-1,9.284051202987621,12.08405120298762],[40,-196,1.4,2.8,-1,9.519086845000583,12.319086845000584],[4,-166,1.5,3,-1,10.017322532833624,13.017322532833624],[-62,-172,2.1,3,5,28,31],[88,-196,2.1,3,6,24,27],[58,-124,2.4,3,4,3,6],[-46,-118,2.4,3,3,19,22]]],"stations":[[0,1,27,0,-34,1,-12,7],[6,11.4,-254,3.141592653589793,-18,11.4,-170,17.4]],"homes":[{"px":0,"pz":2,"reach":30,"rim":0.86,"marks":[[4.5,12.5,2.6],[-7,5,3.4],[2,11,2.4],[9,1,3.6],[-5,-7,4],[-2.5,13,2],[8,-11,4]],"ruins":[[-19,14,3.5],[24,-20,5]],"lap":{"cx":4,"cy":18,"cz":-44,"rx":36,"rz":34},"dream":{"cx":1,"cy":13,"cz":-13,"rx":15,"rz":10},"skim":24,"lake":false,"ln":false},{"px":9,"pz":-237,"reach":29,"rim":0.86,"marks":[[9.5,-239.5,2.6],[20,-235,2.8],[7,-238,2.4],[-8.5,-231,3.4],[30,-229,3],[1,-238,2.4],[-9.5,-223,2.8]],"ruins":[[-21,-207,6]],"lap":{"cx":6,"cy":29,"cz":-186,"rx":36,"rz":34},"dream":{"cx":5,"cy":27,"cz":-213,"rx":16,"rz":10},"skim":33,"lake":true,"ln":true}],"rides":[{"via":[[-26,15,-3],[-9,20,9],[17,24,5],[36,26,-20],[35,25,-54],[13,22,-78],[-13,20,-66],[-19,17,-34],[-10,11,-4],[-2.5,5.5,15]],"view":[[0,170,-4],[0.07,200,-14],[0.16,290,-15],[0.25,352,-11],[0.34,366,-7],[0.46,364,-5],[0.6,354,-4],[0.76,340,-5],[0.9,356,-5],[1,360,-4]]},{"via":[[-27,27,-192],[-43,32,-186],[-51,33,-156],[-61,31,-122],[-46,25,-92],[-18,15,-84],[5,8,-92],[13,9,-114],[14,15,-140],[11,17.5,-168],[2,16.5,-200],[2,15.5,-230]],"view":[[0,5,-4],[0.1,0,-12],[0.24,-22,-14],[0.4,-30,-8],[0.52,-10,3],[0.66,-2,1],[0.75,-30,-6],[0.87,-115,-5],[0.96,-172,-4],[1,-180,-4]]}]};

// ====================================================================================== child: one world
async function examine(spec) {
  globalThis.__SKY_WORLD = spec;
  const out = { checks: {}, info: {} };
  let cur = PREP;
  const open = (name) => { cur = name; out.checks[name] = []; };
  const bad = (msg) => out.checks[cur].push(msg);
  const ok = (cond, msg) => { if (!cond) bad(msg); return cond; };
  const guard = async (name, fn) => { open(name); try { await fn(); } catch (e) { bad('threw: ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
  open(PREP);
  const L = await import('../src/layout.js'), P = await import('../src/play.js'), C = await import('../src/camera.js');
  const { ISLANDS, LANDS, ISLETS, TARGET_SPOTS, HOMES, RIDES, POOLS, ARCHES, WORLD, BIG, K, HERD_HOME, HERD_STAGE, LONGNECK_HOME, groundY, noGo, inArch, poolAt, edgeT, rimR, islandAt, nextStation, prevStation, mulberry32, fbm2 } = L;
  const [id] = spec.split('@');
  assert.equal(WORLD.id, id, 'world not picked');
  const n = ISLANDS.length, S = (i) => ISLANDS[i].station;
  const f1 = (v) => (v === null || v === undefined ? String(v) : (+v).toFixed(1)), at = (x, z) => `(${f1(x)}, ${f1(z)})`;
  const slope = (x, z) => { const y = groundY(x, z), a = groundY(x + 1.2, z), b = groundY(x, z + 1.2); return y === null || a === null || b === null ? 99 : Math.hypot(a - y, b - y) / 1.2; };
  const fwd = (i, x, z) => (z - S(i).z) * (Math.cos(S(i).yaw) > 0 ? -1 : 1); // metres in front of the archer of spot i
  const offYaw = (i, x, z) => C.wrap(Math.atan2(-(x - S(i).x), -(z - S(i).z)) - S(i).yaw) * R2D;
  const blocked = (a, b, stop = 1) => { // first solid thing on the straight line a -> b
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    for (let s = 1; s < d - stop; s += 0.5) { const t = s / d, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, w = P.solidAt(x, y, z) || (inArch(x, y, z) ? 'arch' : null); if (w) return `${w} at ${f1(x)},${f1(y)},${f1(z)}`; }
    return null;
  };
  const eye = (i) => ({ x: S(i).x, y: S(i).y + 1.6, z: S(i).z });
  /** A spot where something stands: on ground, not banned, slope under max, no pool but ice. */
  const standing = (name, x, z, max) => {
    const y = groundY(x, z);
    if (!ok(y !== null, `${name} ${at(x, z)}: off the land`)) return false;
    const q = poolAt(x, z);
    ok(!q || q.kind === 'ice', `${name} ${at(x, z)}: in a ${q?.kind} pool`);
    ok(!noGo(x, z), `${name} ${at(x, z)}: noGo (slope ${slope(x, z).toFixed(2)})`);
    ok(slope(x, z) <= max, `${name} ${at(x, z)}: slope ${slope(x, z).toFixed(2)} over ${max}`);
    return true;
  };

  if (BIG) {
    if (id === 'ember') await guard('trunks keep off the stages and out of the crater', async () => { // bigflora.js asks place() in land-size-1 metres
    const { plants } = await import('../src/worlds/ember-art.js'), solid = plants.filter((p) => p.r > 0), c = WORLD.crater || { x: 24, z: 8 };
    ok(solid.length > 0, 'no plant with a trunk');
    for (const p of solid) for (let i = 0; i < n; i++) for (let f = 2; f < 44; f += 3) for (let sd = -15; sd <= 15; sd += 3) {
      const dir = Math.cos(S(i).yaw) > 0 ? -1 : 1, x = S(i).x + sd, z = S(i).z + f * dir;
      ok(!(p.place(x / K, z / K) > 0), `${p.name} may grow on the stage of spot ${i} at ${at(x, z)}`);
    }
    for (const p of solid) for (let a = 0; a < 6.28; a += 0.2) for (let r = 0; r < 33; r += 4) ok(!(p.place(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r) > 0), `${p.name} may grow in the crater, ${r} m from its middle`);
  });
  await guard('one land about 120 m, 3 spots, facing 0 or PI', () => {
      ok(n === 3, `${n} spots`); ok(LANDS.length === 1, `${LANDS.length} lands (stations must share one c array)`);
      ok(Math.abs(ISLANDS[0].R - 120 * K) < 1e-6, `R ${ISLANDS[0].R}, want ${120 * K}`);
      ok(ISLANDS[0].depth >= 70 && ISLANDS[0].depth <= 95, `depth ${ISLANDS[0].depth}`);
      ISLANDS.forEach((I, i) => ok(I.station.yaw === 0 || I.station.yaw === Math.PI, `spot ${i}: yaw ${I.station.yaw}`));
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) ok(Math.hypot(S(i).x - S(j).x, S(i).z - S(j).z) > 30 * K, `spots ${i} and ${j} are close`);
      ok(HOMES.length === 3 && TARGET_SPOTS.length === 3 && RIDES.length === 3, `homes ${HOMES.length}, target lists ${TARGET_SPOTS.length}, rides ${RIDES.length}`);
      HOMES.forEach((h, i) => ok(!!h.ln === (i === 1), `home ${i}: ln ${h.ln}`));
      ok(ISLETS.length >= 4 && ISLETS.length <= 7, `${ISLETS.length} islets`);
      const c = ISLANDS[0].c;
      ISLETS.forEach((s, i) => ok(Math.hypot(s.x - c[0], s.z - c[2]) > rimR(ISLANDS[0], Math.atan2(s.z - c[2], s.x - c[0])) + s.r * 0.5, `islet ${i} ${at(s.x, s.z)} r ${f1(s.r)} is inside the rim`));
      let lo = 1e9, hi = -1e9, lp, hp;
      for (let x = -140 * K; x <= 140 * K; x += 3) for (let z = -140 * K; z <= 140 * K; z += 3) { const I = islandAt(x, z); if (!I || edgeT(I, x, z) > 0.9) continue; const y = groundY(x, z) - c[1]; if (!Number.isFinite(y)) { bad(`ground ${y} at ${at(x, z)}`); return; } if (y < lo) { lo = y; lp = at(x, z); } if (y > hi) { hi = y; hp = at(x, z); } }
      out.info.ground = `${f1(lo)}..${f1(hi)} m`;
      ok(lo >= -23 && hi <= 46, `ground ${f1(lo)} at ${lp} .. ${f1(hi)} at ${hp}, allowed -22..45`);
    });

    await guard('spots, beacons, homes and herd places stand on good ground', () => {
      for (let i = 0; i < n; i++) {
        standing(`spot ${i} (station)`, S(i).x, S(i).z, 0.35);
        const B = ISLANDS[i].beacon; standing(`beacon ${i}`, B.x, B.z, 0.35);
        const h = HOMES[i];
        ok(h.reach >= 38 * K - 1e-6 && h.reach <= 50 * K + 1e-6, `home ${i}: reach ${f1(h.reach)}`);
        h.marks.forEach((m, k) => {
          standing(`home ${i} mark ${k}`, m[0], m[1], 0.5);
          ok(fwd(i, m[0], m[1]) >= 11, `home ${i} mark ${k} ${at(m[0], m[1])}: ${f1(fwd(i, m[0], m[1]))} m in front of spot ${i}, need 11`);
          for (const r of h.ruins) ok(Math.hypot(m[0] - r[0], m[1] - r[1]) > r[2], `home ${i} mark ${k} ${at(m[0], m[1])}: inside ruin ${at(r[0], r[1])} r ${f1(r[2])}`);
        });
        for (const [name, o] of [['lap', h.lap], ['dream', h.dream]]) for (let a = 0; a < 48; a++) {
          const x = o.cx + Math.cos(a / 48 * 2 * Math.PI) * o.rx, z = o.cz + Math.sin(a / 48 * 2 * Math.PI) * o.rz, g = groundY(x, z);
          if (!ok(!(g !== null && o.cy < g + 2) && !inArch(x, o.cy, z), `home ${i} ${name}: flyer at ${at(x, z)} y ${o.cy} meets ${g !== null && o.cy < g + 2 ? 'ground ' + f1(g) : 'an arch'}`)) break;
        }
      }
      for (const [name, o] of [['herdHome', HERD_HOME], ['herdStage', HERD_STAGE]]) standing(name, o.x, o.z, 0.5);
      ok(fwd(0, HERD_STAGE.x, HERD_STAGE.z) >= 11, `herdStage ${at(HERD_STAGE.x, HERD_STAGE.z)}: ${f1(fwd(0, HERD_STAGE.x, HERD_STAGE.z))} m in front of spot 0, need 11`);
    });

    await guard('long-neck home: open ground, seen from spot 1', () => {
      const { x, z } = LONGNECK_HOME; if (!standing('longneck', x, z, 0.5)) return;
      ok(fwd(1, x, z) >= 11 && Math.abs(offYaw(1, x, z)) <= 40, `longneck ${at(x, z)}: ${f1(fwd(1, x, z))} m in front of spot 1, ${f1(offYaw(1, x, z))} deg off`);
      let free = 0, N = 0, first = null;
      for (let r = 3; r <= 15; r += 3) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 2 * Math.PI) * r * K, pz = z + Math.sin(a / 16 * 2 * Math.PI) * r * K; N++; if (groundY(px, pz) !== null && !noGo(px, pz)) free++; else first ??= at(px, pz); }
      ok(free / N >= 0.85, `longneck ${at(x, z)}: only ${Math.round(100 * free / N)}% of r 15 open, e.g. banned at ${first}`);
      const b = blocked(eye(1), { x, y: groundY(x, z) + 6, z }, 3); ok(!b, `longneck ${at(x, z)} hidden from spot 1 by ${b}`);
    });

    await guard('kind spots: in front, apart, on good ground', () => {
      const all = WORLD.kinds; if (!ok(!!all, 'the world has no kinds')) return;
      for (const kind of ['horn', 'plate', 'rex', 'spino', 'raptor']) ok(all[kind]?.length === 3, `kinds.${kind}: ${all[kind]?.length} entries, want 3`);
      for (let i = 0; i < n; i++) {
        const here = Object.entries(all).filter(([, l]) => l[i]).map(([k, l]) => [k, l[i][0] * K, l[i][1] * K, l[i][2] * K]);
        for (const [k, x, z] of here) {
          if (!standing(`kind ${k} spot ${i}`, x, z, 0.6)) continue;
          const d = fwd(i, x, z);
          ok(d >= Math.max(11, 14 * K) - 0.5 && d <= 45 * K + 0.5, `kind ${k} spot ${i} ${at(x, z)}: ${f1(d)} m in front, want ${f1(Math.max(11, 14 * K))}..${f1(45 * K)}`);
        }
        for (let a = 0; a < here.length; a++) for (let b = a + 1; b < here.length; b++) ok(Math.hypot(here[a][1] - here[b][1], here[a][2] - here[b][2]) >= 5 * K, `spot ${i}: ${here[a][0]} and ${here[b][0]} stand on each other ${at(here[a][1], here[a][2])}`);
      }
    });

    await guard('pools lie under their surface, arches are closed chains', () => {
      POOLS.forEach((p, k) => {
        const pts = [];
        if (p.pts) for (let i = 1; i < p.pts.length; i++) for (let t = 0; t <= 1; t += 0.25) pts.push([p.pts[i - 1][0] + (p.pts[i][0] - p.pts[i - 1][0]) * t, p.pts[i - 1][1] + (p.pts[i][1] - p.pts[i - 1][1]) * t]);
        else for (const q of [0, 0.3, 0.6]) for (let a = 0; a < 8; a++) pts.push([p.x + Math.cos(a * Math.PI / 4) * p.r * q, p.z + Math.sin(a * Math.PI / 4) * p.r * q]);
        for (const [x, z] of pts) { const g = groundY(x, z); if (g === null) continue; if (!ok(p.kind === 'ice' ? Math.abs(g - p.y) < 0.1 : g <= p.y - 0.45, `pool ${k} (${p.kind}, y ${p.y}) ${at(x, z)}: ground ${f1(g)}`)) break; }
      });
      ARCHES.forEach((A, k) => { for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (!ok(d <= Math.min(a[3], b[3]) * 1.05 + 0.01, `arch ${k} balls ${i - 1}-${i} ${at(a[0], a[2])}: ${f1(d)} m apart, r ${f1(Math.min(a[3], b[3]))}`)) break; } });
      for (let i = 0; i < n; i++) for (const [name, p] of [['spot', S(i)], ['beacon', ISLANDS[i].beacon]]) ok(![0.5, 1.6, 3].some((h) => inArch(p.x, p.y + h, p.z)), `${name} ${i} ${at(p.x, p.z)} is inside an arch`);
    });
  }

  await guard('rimR of an island made on the spot (no seed) is a finite number', () => {
    for (const I of LANDS) for (let k = 0; k < 24; k++) {
      const a = k / 24 * 2 * Math.PI, r = rimR({ id: I.id, c: I.c, R: I.R }, a);
      if (!ok(Number.isFinite(r) && r > 0, `rimR({ id: ${I.id}, c: [${I.c}], R: ${I.R} }, ${a.toFixed(2)}) = ${r}`)) break;
    }
  });

  if (spec.endsWith('@1')) await guard('every ground, plant and prop geometry has only finite numbers', async () => {
    // what the workers bake (ground, plants, props, arches, spread; the animals are not land), and every plant and prop of the world's art file
    const { JOBS } = await import('../src/bake-jobs.js');
    const animals = ['longneck', 'runner', 'flyer', 'raptor', 'horn', 'plate', 'rex', 'spino'], seen = new Set();
    let arrays = 0, geos = 0;
    const walk = (v, name) => {
      if (typeof v === 'number') { if (!Number.isFinite(v)) bad(`${name} = ${v}`); return; }
      if (!v || typeof v !== 'object' || seen.has(v)) return;
      seen.add(v);
      if (v.isBufferGeometry) { geos++; for (const [k, a] of Object.entries(v.attributes)) walk(a.array, `${name}.${k}`); if (v.index) walk(v.index.array, `${name}.index`); return; }
      if (ArrayBuffer.isView(v)) { arrays++; let n = 0, first = -1; for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) { n++; if (first < 0) first = i; } if (n) bad(`${name}: ${n} of ${v.length} numbers not finite, first at ${first}`); return; }
      if (Array.isArray(v)) v.forEach((q, i) => walk(q, `${name}[${i}]`)); else for (const k in v) walk(v[k], `${name}.${k}`);
    };
    const build = async (name, make) => { try { const v = await make(); if (v === undefined) bad(`${name}: built nothing`); else walk(v, name); } catch (e) { bad(`${name} threw: ${String(e.stack || e).split('\n').slice(0, 2).join(' | ')}`); } };
    for (const [key, make] of Object.entries(JOBS)) if (!animals.includes(key)) await build(key, make);
    if (BIG) {
      const art = await import(`../src/worlds/${id}-art.js`);
      await build('props()', art.props);
      for (const q of art.plants) { await build(`plant ${q.name} geo()`, q.geo); await build(`plant ${q.name} lite()`, q.lite); }
    }
    out.info.built = `${geos} geometries, ${arrays} arrays`;
  });

  // ---- shooting with the real arrow
  const speed = P.DEF.powerMax;
  const archFree = (from, yaw, pitch, v, time, beacon) => {
    if (!ARCHES.length) return true;
    const p = { ...from }, d = C.dirOf(yaw, pitch), vel = { x: d.x * v, y: d.y * v, z: d.z * v }, env = { g: P.DEF.gravity, beacon: beacon?.pos };
    for (let t = 0; t < time; t += P.STEP) { P.stepArrow(p, vel, P.STEP, env); if (inArch(p.x, p.y, p.z)) return false; }
    return true;
  };
  /** Any yaw, pitch and power within the bow that meets the disc. -> { yaw (deg off the spot), pitch, power } or { why } */
  function canHit(st, disc, isBeacon) {
    const from = P.muzzleOf(st), targets = isBeacon ? [] : [{ id: 0, pos: disc.pos, r: disc.r, normal: disc.normal }], beacon = isBeacon ? disc : null;
    let why = 'no solution';
    const tryOne = (yaw, pitch, power) => {
      if (pitch < -20 * D2R || pitch > 60 * D2R) return null;
      const r = P.simulate({ from, yaw, pitch, speed: speed * power, targets, beacon });
      if (r.kind !== (isBeacon ? 'beacon' : 'target')) { if (r.pos) why = `arrow ends on ${r.surface} at ${f1(r.pos.x)},${f1(r.pos.y)},${f1(r.pos.z)}`; return null; }
      if (!archFree(from, yaw, pitch, speed * power, r.time - 0.02, beacon)) { why = 'an arch is in the way'; return null; }
      return { yaw: C.wrap(yaw - S(st).yaw) * R2D, pitch: pitch * R2D, power };
    };
    for (const power of [1, 0.8, 0.6, 0.45]) for (const up of [0, 0.5, -0.35, 0.8]) {
      const s = P.solveShot({ from, to: { x: disc.pos.x, y: disc.pos.y + up * disc.r, z: disc.pos.z }, speed: speed * power }); if (!s) continue;
      const h = tryOne(s.yaw, s.pitch, power); if (h) return h;
    }
    const yaw = Math.atan2(-(disc.pos.x - from.x), -(disc.pos.z - from.z)); // lofted shots
    for (const power of [1, 0.65]) for (let deg = -10; deg <= 60; deg += 1) { const h = tryOne(yaw, deg * D2R, power); if (h) return h; }
    return { why };
  }
  const discAt = (pos, r, fromSt) => { const x = S(fromSt).x - pos.x, z = S(fromSt).z - pos.z, l = Math.hypot(x, z) || 1; return { pos, r, normal: { x: x / l, y: 0, z: z / l } }; };

  await guard('every target ring is in front, in sight and can be hit', () => {
    for (let i = 0; i < n; i++) {
      if (BIG) ok(TARGET_SPOTS[i].length >= 6 && TARGET_SPOTS[i].length <= 9, `spot ${i}: ${TARGET_SPOTS[i].length} targets`);
      TARGET_SPOTS[i].forEach((t, k) => {
        const name = `spot ${i} target ${k} ${at(t.x, t.z)} y ${f1(t.cy)}`;
        if (!ok(t.y !== null && Number.isFinite(t.cy), `${name}: no ground under it`)) return;
        if (BIG) {
          const d = Math.hypot(t.x - S(i).x, t.z - S(i).z);
          ok(fwd(i, t.x, t.z) > 0 && d >= 12 * K - 0.5 && d <= 110 * K + 0.5, `${name}: ${f1(d)} m away, ${f1(fwd(i, t.x, t.z))} m in front; want 12..110`);
          if (t.islet >= 0) { const s = ISLETS[t.islet]; ok(!!s && Math.hypot(t.x - s.x, t.z - s.z) <= s.r, `${name}: not on islet ${t.islet}`); }
          else ok(!poolAt(t.x, t.z) || poolAt(t.x, t.z).kind === 'ice', `${name}: post in a pool`);
          const b = blocked(eye(i), { x: t.x, y: t.cy, z: t.z }, t.r + 0.6); ok(!b, `${name}: line of sight meets ${b}`);
        }
        const h = canHit(i, discAt({ x: t.x, y: t.cy, z: t.z }, t.r, i), false);
        if (ok(!h.why, `${name}: cannot be hit (${h.why})`)) ok(Math.abs(h.yaw) <= 80, `${name}: needs ${f1(h.yaw)} deg of turn`);
      });
    }
  });

  await guard('every beacon is where the contract says, in sight and can be hit', () => {
    for (let to = 0; to < n; to++) {
      const from = BIG ? prevStation(to) : 1 - to, B = ISLANDS[to].beacon, name = `beacon ${to} ${at(B.x, B.z)} seen from spot ${from}`;
      if (!ok(B.y !== null, `${name}: off the land`)) continue;
      const d = Math.hypot(B.x - S(from).x, B.z - S(from).z), a = offYaw(from, B.x, B.z), pos = { x: B.x, y: B.cy, z: B.z };
      out.info['beacon ' + to] = `${f1(d)} m, ${f1(a)} deg`;
      if (BIG) {
        ok(d >= 60 * K - 0.5 && d <= 130 * K + 0.5, `${name}: ${f1(d)} m, want ${f1(60 * K)}..${f1(130 * K)}`);
        ok(Math.abs(a) <= 24, `${name}: ${f1(a)} deg off the view, max 24`);
        const b = blocked(eye(from), pos, 1); ok(!b, `${name}: line of sight meets ${b}`);
      }
      const h = canHit(from, discAt(pos, P.BEACON_R, from), true); ok(!h.why, `${name}: cannot be hit (${h.why})`);
    }
  });

  await guard('each home has enough fair ground to roam', () => {
    HOMES.forEach((h, i) => {
      const I = ISLANDS[i], posts = [...TARGET_SPOTS[i].filter((s) => s.islet < 0).map((s) => [s.x, s.z, 1.7]), [I.beacon.x, I.beacon.z, 5], [S(i).x, S(i).z, 8], ...h.ruins];
      const R = mulberry32(11 + i), N = 1500, why = { behind: 0, off: 0, banned: 0, post: 0 }; let fair = 0;
      for (let k = 0; k < N; k++) {
        const r = Math.sqrt(R()) * h.reach, a = R() * 2 * Math.PI, x = h.px + Math.cos(a) * r, z = h.pz + Math.sin(a) * r;
        if (fwd(i, x, z) < 11) why.behind++;
        else if (!islandAt(x, z) || edgeT(I, x, z) > h.rim) why.off++;
        else if (noGo(x, z) || (h.lake && Math.hypot(x - L.LAKE.x, z - L.LAKE.z) <= L.LAKE.r + 0.4)) why.banned++;
        else if (posts.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2] + 0.6)) why.post++;
        else fair++;
      }
      out.info['home ' + i] = +(fair / N).toFixed(2);
      ok(fair / N >= FAIR_MIN, `home ${i} ${at(h.px, h.pz)} reach ${f1(h.reach)}: ${Math.round(100 * fair / N)}% fair (behind ${why.behind}, off land ${why.off}, banned ${why.banned}, posts ${why.post} of ${N})`);
    });
  });

  await guard('rides: clear of ground and arches, end at the spot facing its way', () => {
    let fastest = 0;
    for (let to = 0; to < n; to++) {
      const from = BIG ? prevStation(to) : 1 - to, B = ISLANDS[to].beacon;
      const dx = B.x - S(from).x, dz = B.z - S(from).z, d = Math.hypot(dx, dz);
      const R = C.buildRide(to, { x: B.x, y: B.cy, z: B.z }, { x: dx / d * 0.995, y: -0.1, z: dz / d * 0.995 }), p = {}, v = {};
      let low = 99, where = null, arch = null;
      for (let s = 0; s < R.len; s += 1) {
        R.at(s, p);
        if (s < R.len - 14) { const c = p.y - C.floorY(p.x, p.z); if (c < low) { low = c; where = `${at(p.x, p.z)} y ${f1(p.y)} at ${Math.round(s)} of ${Math.round(R.len)} m`; } }
        for (const A of ARCHES) for (const q of A) if (!arch && Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) < q[3] + 0.8) arch = `${at(p.x, p.z)} y ${f1(p.y)} at ${Math.round(s)} m`;
      }
      ok(low > 2.4, `ride ${from}>${to}: ${f1(low)} m over the ground at ${where}`);
      ok(!arch, `ride ${from}>${to}: through an arch at ${arch}`);
      R.at(R.len, p); ok(Math.hypot(p.x - S(to).x, p.z - S(to).z) < 1.5 && Math.abs(p.y - S(to).y - 1.6) < 1.5, `ride ${from}>${to}: ends at ${at(p.x, p.z)} y ${f1(p.y)}, spot ${to} is ${at(S(to).x, S(to).z)}`);
      R.view(R.len, v); ok(Math.abs(C.wrap(v.yaw - S(to).yaw)) * R2D < 2, `ride ${from}>${to}: view ends ${f1(C.wrap(v.yaw - S(to).yaw) * R2D)} deg off the spot`);
      let prev = null;
      for (let f = 0; f <= 360; f++) { const q = R.view(R.sAt(f / 360), {}); if (prev) fastest = Math.max(fastest, Math.hypot(C.wrap(q.yaw - prev.yaw), q.pitch - prev.pitch) * R2D * 60); prev = q; }
      out.info['ride ' + to] = `${Math.round(R.len)} m, low ${f1(low)}`;
    }
    out.info.turn = +fastest.toFixed(1);
  });

  // ---- the real play + camera on a fake page: the beacon of each spot takes you to the next
  await guard('play: the beacon carries 0>1>2>0, the camera stays clear and calm', () => {
    const ev = {}, el = { clientWidth: 475, clientHeight: 638, style: {}, addEventListener() {}, removeEventListener() {}, setPointerCapture() {} };
    const ctx = { renderer: { domElement: el }, camera: new THREE.PerspectiveCamera(60, 475 / 638, 0.15, 1400), time: 0, rt: 0, timeScale: 1, state: 'menu', station: 0, focus: new THREE.Vector3(), U: { uWind: { value: new THREE.Vector3(9, 0, -9) } }, api: {},
      bus: { on: (k, f) => (ev[k] ||= []).push(f), emit: (k, d) => (ev[k] || []).forEach((f) => f(d)) } };
    const play = ctx.api.play = P.createPlay(ctx); ctx.api.cam = C.createCamera(ctx);
    let scale = 1, spin = 0, low = 99, lowAt = '', arch = '', prevQ = null;
    const step = (watch) => {
      const r = 1 / 60; ctx.rt += r; scale += (ctx.timeScale - scale) * 0.2; const dt = r * scale; ctx.time += dt; play.update(dt); ctx.api.cam.update(dt);
      const c = ctx.camera.position, q = ctx.camera.quaternion;
      if (watch) {
        if (prevQ) spin = Math.max(spin, prevQ.angleTo(q) * R2D * 60); prevQ = q.clone();
        const h = c.y - C.floorY(c.x, c.z); if (h < low) { low = h; lowAt = `${at(c.x, c.z)} y ${f1(c.y)}`; }
        if (!arch && inArch(c.x, c.y, c.z)) arch = `${at(c.x, c.z)} y ${f1(c.y)}`;
      }
    };
    play.start(0); for (let i = 0; i < 90; i++) step();
    for (let k = 0; k < n; k++) {
      const st = ctx.station, want = BIG ? nextStation(st) : 1 - st, s = play.solve('beacon');
      if (!ok(!!s, `spot ${st}: play.solve('beacon') finds nothing`)) return;
      play.fire(s.yaw * R2D, s.pitch * R2D, 1);
      for (let i = 0; i < 900 && ctx.state === 'flight'; i++) step();
      if (!ok(ctx.state === 'ride', `spot ${st}: beacon shot did not start a ride (${ctx.state}, ${play.shots.at(-1)?.res})`)) return;
      prevQ = null; for (let i = 0; i < 600 && ctx.state === 'ride'; i++) step(true);
      if (!ok(ctx.state === 'aim' && ctx.station === want, `beacon at spot ${st} carried to ${ctx.station}, want ${want} (${ctx.state})`)) return;
      for (let i = 0; i < 60; i++) step();
      const A = C.aimPose(ctx.station, play.aim.yaw, play.aim.pitch, 0, 475 / 638), d = ctx.camera.position.distanceTo(new THREE.Vector3(A.pos.x, A.pos.y, A.pos.z));
      ok(d < 0.3, `after the ride to ${want} the camera is ${f1(d)} m from the aim pose`);
    }
    out.info.spin = Math.round(spin);
    ok(low >= 0.6, `ride camera ${low.toFixed(2)} m over the floor at ${lowAt}`);
    ok(!arch, `ride camera inside an arch at ${arch}`);
    ok(spin < 190, `ride camera turns ${Math.round(spin)} deg/s (old rides stay under 190)`);
  });

  if (!BIG) {
    await guard('Sky Meadows is exactly as it was (ground, targets, homes, rides)', () => {
      const near = (a, b, name) => {
        if (b === null || typeof b !== 'object') { if (typeof b === 'number' ? !(Math.abs(a - b) <= 1e-9) : a !== b) bad(`${name}: ${a}, was ${b}`); return; }
        if (!a || typeof a !== 'object') { bad(`${name}: ${a}`); return; }
        if (Array.isArray(b) && a.length !== b.length) bad(`${name}: length ${a.length}, was ${b.length}`);
        for (const k of Object.keys(b)) near(a[k], b[k], `${name}.${k}`);
      };
      for (const [x, z, y] of OLD.ground) near(groundY(x, z), y, `groundY(${x}, ${z})`);
      let c = 0, s = 0, w = 0; for (let x = -70; x <= 85; x += 2.5) for (let z = -290; z <= 60; z += 2.5) { const y = groundY(x, z); if (y === null) continue; c++; s += y; w += y * ((c % 97) + 1); }
      near([c, s, w], OLD.sweep, 'groundY sweep [points, sum, weighted sum]');
      near(TARGET_SPOTS.map((l) => l.map((t) => [t.x, t.z, t.r, t.up, t.islet, t.y, t.cy])), OLD.spots, 'spots');
      near(ISLANDS.map((I) => [I.station.x, I.station.y, I.station.z, I.station.yaw, I.beacon.x, I.beacon.y, I.beacon.z, I.beacon.cy]), OLD.stations, 'stations');
      near(HOMES, OLD.homes, 'homes'); near(RIDES, OLD.rides, 'rides');
    });
  }
  return out;
}

// ====================================================================================== parent
if (process.env.SKY_CHILD) {
  const out = await examine(process.env.SKY_CHILD).catch((e) => ({ checks: { [PREP]: [String(e.stack || e).split('\n').slice(0, 6).join(' | ')] }, info: {} }));
  process.stdout.write('\n@@' + JSON.stringify(out) + '\n', () => process.exit(0));
} else {
  const run = (spec) => new Promise((done) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, SKY_CHILD: spec, NODE_TEST_CONTEXT: '' } }); let out = '', err = '';
    const kill = setTimeout(() => c.kill('SIGKILL'), 60000);
    c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (err += d));
    c.on('close', (code) => { clearTimeout(kill); const line = out.split('\n').find((l) => l.startsWith('@@')); done(line ? JSON.parse(line.slice(2)) : { checks: { [PREP]: [`no answer (exit ${code}): ${err.slice(-600)}`] }, info: {} }); });
  });
  const results = await Promise.all(SIZES.map(run));
  const sky = results[SIZES.indexOf('sky@1')];
  SIZES.forEach((spec, k) => {
    const R = results[k];
    for (const [name, errs] of Object.entries(R.checks)) {
      if (name === PREP && !errs.length) continue;
      test(`${spec}: ${name}`, () => { if (errs.length) assert.fail(`${errs.length} finding(s)\n` + errs.slice(0, 40).map((e) => `  ${spec}: ${e}`).join('\n')); });
    }
    if (spec !== 'sky@1') test(`${spec}: the ride view turns no faster than the old rides`, () => {
      assert.ok(Number.isFinite(R.info.turn) && Number.isFinite(sky.info.turn), `${spec}: not measured`);
      assert.ok(R.info.turn <= sky.info.turn * 1.02, `${spec}: view turns ${R.info.turn} deg/s, old rides ${sky.info.turn}`);
    });
    test(`${spec}: numbers`, (t) => t.diagnostic(`${spec} ${JSON.stringify(R.info)}`));
  });
}
