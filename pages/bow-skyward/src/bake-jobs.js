// What the workers can build: key -> function without inputs, always the same result. Keep the keys in step with KEYS in bake.js.
import { islandGeo, buildSmall, buildFar, buildRuins, isleTexData } from './terrain.js';
import { groundData, leafData, treeGeos } from './flora.js';
import { creatureGeo, pebbleData } from './sculpt.js';
import { LONGNECK, RUNNER, FLYER } from './dinoshapes.js';
import { HORN } from './shape-horn.js';
import { PLATE } from './shape-plate.js';
import { REX } from './shape-rex.js';
import { SPINO } from './shape-spino.js';
import { RAPTOR } from './shape-raptor.js';

export const JOBS = {
  longneck: () => creatureGeo(LONGNECK), runner: () => creatureGeo(RUNNER), flyer: () => creatureGeo(FLYER), pebble: pebbleData,
  horn: () => creatureGeo(HORN), plate: () => creatureGeo(PLATE), rex: () => creatureGeo(REX), spino: () => creatureGeo(SPINO), raptor: () => creatureGeo(RAPTOR),
  trees: treeGeos, leaf: leafData, map0: () => groundData(0), map1: () => groundData(1),
  isleTex: isleTexData, small: buildSmall, far: buildFar, ruins: buildRuins,
};
for (const i of [0, 1]) for (const k of ['hi', 'uHi', 'lo', 'uLo']) JOBS[`isle${i}${k}`] = () => islandGeo(i, k);
