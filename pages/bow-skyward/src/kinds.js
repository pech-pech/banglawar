// Which dinosaurs show up. Pure data and maths (no three, runs in node). Owner: lead.
import { mulberry32, WORLD, K } from './layout.js';

// n = how many animals of the kind (n0 on the lowest quality). big = needs tw('bigHits') hits. fresh = new in slice 4. only = lives on that island only.
export const KINDS = {
  longneck: { label: 'Long-neck', n: 1, n0: 1, big: false, only: 1 },
  flyer: { label: 'Flyer', n: 1, n0: 1, big: false },
  runner: { label: 'Runner', n: 7, n0: 4, big: false },
  horn: { label: 'Horn-face', n: 1, n0: 1, big: false, fresh: true },
  plate: { label: 'Plate-back', n: 1, n0: 1, big: false, fresh: true },
  rex: { label: 'Big hunter', n: 1, n0: 1, big: true, fresh: true },
  raptor: { label: 'Raptor', n: 5, n0: 3, big: false, fresh: true },
  spino: { label: 'Spinosaurus', n: 1, n0: 1, big: true, fresh: true },
};
export const kindOf = (who) => String(who || '').replace(/\d+$/, '');
export const labelOf = (kind) => KINDS[kind]?.label || 'Dinosaur';
export const MIN_PREY = 4; // living animals to shoot on every landing, at every quality

/** The mix of one landing. Same input, same answer. o = { seed, play (how often the game was opened), visit (0 = first landing), station, count (Tweak kindsPerVisit), last (kinds of the landing before) } */
export function pickKinds({ seed = 1, play = 0, visit = 0, station = 0, count = 4, last = [] }) {
  const r = mulberry32((Math.imul(seed | 0, 73856093) ^ Math.imul(play + 1, 19349663) ^ Math.imul(visit + 1, 83492791) ^ (station ? 0x5bd1e995 * station : 0)) >>> 0); r(); r();
  const pool = Object.keys(KINDS).filter((k) => KINDS[k].only === undefined || KINDS[k].only === station), bag = pool.slice();
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const n = Math.min(pool.length, Math.max(2, Math.round(count)));
  // Runners and raptors take turns: two packs at once crowd the lawn and break the 420K triangle limit. A Tweak that asks for nearly every kind still gets both. // admin default
  if (n < pool.length - 1) bag.splice(n < 3 && visit === 0 ? bag.indexOf('runner') : Math.max(bag.indexOf('runner'), bag.indexOf('raptor')), 1); // two kinds, both new, enough prey: only raptors can do that
  const out = bag.slice(0, n), rest = bag.slice(n);
  const swap = (bad, good) => { const i = out.findLastIndex(bad), j = rest.findIndex(good); if (i < 0 || j < 0) return false; [out[i], rest[j]] = [rest[j], out[i]]; return true; };
  const fresh = (k) => KINDS[k].fresh;
  while (out.filter(fresh).length < (visit === 0 ? 2 : 1) && swap((k) => !fresh(k), fresh)); // the first landing after opening shows at least 2 of the new ones, later ones at least 1
  if (last.length && out.every((k) => last.includes(k))) swap((k) => !fresh(k) || out.filter(fresh).length > 2, (k) => !last.includes(k)) || swap(() => true, (k) => !last.includes(k)); // never the same faces twice in a row while others wait
  if (out.reduce((s, k) => s + KINDS[k].n0, 0) < MIN_PREY) swap((k) => KINDS[k].n0 < 2, (k) => k === 'raptor') || swap((k) => KINDS[k].n0 < 2, (k) => k === 'runner');
  // The swap for enough prey may have brought back the faces of the landing before: then take the first single change that keeps every rule.
  const fine = (o) => o.filter(fresh).length >= (visit === 0 ? 2 : 1) && o.reduce((s, k) => s + KINDS[k].n0, 0) >= MIN_PREY && !(last.length && o.every((k) => last.includes(k)));
  if (!fine(out)) for (let i = n - 1; i >= 0; i--) for (const k of rest) { const o = out.slice(); o[i] = k; if (fine(o)) return o; }
  return out;
}

// Where each kind likes to stand: [x, z, r] per spot. A new world brings its own table (land size 1); the one below is Sky Meadows. The animal looks for a fair place close to it (kit.spot).
// Island 1, left to right as the archer (who looks along +z) sees the lawn: rex, plate, raptors, horn. The tall ones stay off the line to the other beacon (x about 2 there) and off the middle of the lake view.
const MEADOWS = {
  horn: [[13, -4, 6], [-9, -236, 5]],
  plate: [[-13, -8, 6], [16, -236, 5]],
  rex: [[4, -20, 10], [28, -237, 7]],
  spino: [[22, -8, 9], [10, -223, 9]], // island 1: in the lake, near shore
  raptor: [[-13, 6, 6], [1, -236, 5]],
};
export const SPOTS = WORLD.kinds ? Object.fromEntries(Object.entries(WORLD.kinds).map(([k, l]) => [k, l.map(([x, z, r]) => [x * K, z * K, r * K])])) : MEADOWS;
