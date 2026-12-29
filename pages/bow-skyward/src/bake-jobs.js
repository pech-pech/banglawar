// What the workers can build: key -> function without inputs, always the same result. Keep the keys in step with KEYS in bake.js.
import { BIG } from './layout.js';
import { islandGeo, buildSmall, buildFar, buildRuins, isleTexData } from './terrain.js';
import { groundData, leafData, treeGeos } from './flora.js';
import { creatureGeo, pebbleData } from './sculpt.js';
import { LONGNECK, RUNNER, FLYER } from './dinoshapes.js';
import { HORN } from './shape-horn.js';
import { PLATE } from './shape-plate.js';
import { REX } from './shape-rex.js';
import { SPINO } from './shape-spino.js';
import { RAPTOR } from './shape-raptor.js';

const shared = {
  longneck: () => creatureGeo(LONGNECK), runner: () => creatureGeo(RUNNER), flyer: () => creatureGeo(FLYER), pebble: pebbleData,
  horn: () => creatureGeo(HORN), plate: () => creatureGeo(PLATE), rex: () => creatureGeo(REX), spino: () => creatureGeo(SPINO), raptor: () => creatureGeo(RAPTOR),
  isleTex: isleTexData, // both the old isles (terrain.js) and the big lands (worlds/land.js) use it
};
const isles = () => {
  const jobs = { trees: treeGeos, leaf: leafData, map0: () => groundData(0), map1: () => groundData(1), small: buildSmall, far: buildFar, ruins: buildRuins };
  for (const i of [0, 1]) for (const k of ['hi', 'uHi', 'lo', 'uLo']) jobs[`isle${i}${k}`] = () => islandGeo(i, k);
  return jobs;
};
// The big worlds: their code is asked for only when one of them runs. These jobs answer with a promise.
const lands = () => {
  const jobs = {};
  for (const n of ['ground', 'under', 'small', 'far', 'props', 'arch']) jobs[`land:${n}`] = () => import('./worlds/land.js').then((m) => m.landPart(n));
  for (const n of ['plants', 'spread', 'gmap']) jobs[`flora:${n}`] = () => import('./worlds/bigflora.js').then((m) => m.floraPart(n));
  return jobs;
};
export const JOBS = { ...shared, ...(BIG ? lands() : isles()) };
