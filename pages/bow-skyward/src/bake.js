// Faster load (owner: E engine). The heavy, always-the-same shapes and textures are built once, on spare cores, then kept on the phone.
//   start()             called first thing by main.js: looks in the store, sends what is missing to the workers
//   take(key, make)     -> the ready thing; make() builds it here when the store and the workers have no answer
// The store name holds a fingerprint of the files that make the shapes: change one and everything is built again. Nothing to bump by hand.
// ?nobake turns all of it off (used by the tests to compare).
import * as THREE from '../vendor/three.module.js';
import { WORLD, BIG, K } from './layout.js';

export const FILES = ['layout', 'worlds/num', 'worlds/pick', 'worlds/sky', 'worlds/redrock', 'worlds/ember', 'worlds/frost', 'worlds/land', 'worlds/bigflora', 'worlds/redrock-art', 'worlds/ember-art', 'worlds/frost-art',
  'atmos', 'terrain', 'flora', 'sculpt', 'shapekit', 'dinoshapes', 'shape-horn', 'shape-plate', 'shape-rex', 'shape-spino', 'shape-raptor', 'bake', 'bake-jobs'];
// Dinosaurs (and the noise pictures of the ground) are the same in every world: saved once. The rest belongs to the world that runs (and its land size).
const SHARED = ['longneck', 'spino', 'rex', 'isleTex', 'pebble', 'flyer', 'runner', 'raptor', 'horn', 'plate'];
const LAND = BIG // names: LAND_KEYS of worlds/land.js, FLORA_KEYS of worlds/bigflora.js (both loaded only where the job runs)
  ? ['land:ground', 'land:under', 'land:small', 'land:far', 'land:props', 'land:arch', 'flora:plants', 'flora:spread', 'flora:gmap']
  : ['isle0hi', 'isle0uHi', 'isle0lo', 'isle0uLo', 'isle1hi', 'isle1uHi', 'isle1lo', 'isle1uLo', 'small', 'far', 'ruins', 'map0', 'map1', 'leaf', 'trees'];
// in the order the game asks for them; the longneck takes longest, so one worker starts on it at once
export const KEYS = ['longneck', 'spino', 'rex', 'isleTex', ...LAND, 'pebble', 'flyer', 'runner', 'raptor', 'horn', 'plate'];
const HOME = K === 1 ? WORLD.id : `${WORLD.id}@${K}`; // this world's folder in the store
const storeName = (ver, key) => `${ver}/${SHARED.includes(key) ? '_' : HOME}/${key}`;
const DB = 'skyward-world', STORE = 'parts';
export const stats = { stored: 0, workers: 0, here: 0 };

/* ---- geometry <-> plain data that can travel and be stored. Things used twice stay shared. */
export function pack(x, seen = new Map()) {
  if (x === null || typeof x !== 'object' || ArrayBuffer.isView(x)) return x;
  if (seen.has(x)) return seen.get(x);
  let o;
  if (x.isBufferGeometry) {
    seen.set(x, o = { $: x.isInstancedBufferGeometry ? 'ig' : 'g' });
    o.at = {}; for (const k in x.attributes) o.at[k] = pack(x.attributes[k], seen);
    o.ix = pack(x.index, seen); o.ud = pack(x.userData, seen); o.bs = pack(x.boundingSphere, seen); o.bb = pack(x.boundingBox, seen);
  } else if (x.isBufferAttribute) seen.set(x, o = { $: 'a', d: x.array, n: x.itemSize, z: x.normalized });
  else if (x.isSphere) seen.set(x, o = { $: 's', c: x.center.toArray(), r: x.radius });
  else if (x.isBox3) seen.set(x, o = { $: 'b', a: x.min.toArray(), b: x.max.toArray() });
  else if (Array.isArray(x)) { seen.set(x, o = []); for (const v of x) o.push(pack(v, seen)); }
  else { seen.set(x, o = {}); for (const k in x) o[k] = pack(x[k], seen); }
  return o;
}
export function unpack(o, seen = new Map()) {
  if (o === null || typeof o !== 'object' || ArrayBuffer.isView(o)) return o;
  if (seen.has(o)) return seen.get(o);
  let x;
  if (o.$ === 'g' || o.$ === 'ig') {
    seen.set(o, x = o.$ === 'g' ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry());
    for (const k in o.at) x.setAttribute(k, unpack(o.at[k], seen));
    if (o.ix) x.setIndex(unpack(o.ix, seen)); x.userData = unpack(o.ud, seen); x.boundingSphere = unpack(o.bs, seen); x.boundingBox = unpack(o.bb, seen);
  } else if (o.$ === 'a') seen.set(o, x = new THREE.BufferAttribute(o.d, o.n, o.z));
  else if (o.$ === 's') seen.set(o, x = new THREE.Sphere(new THREE.Vector3(...o.c), o.r));
  else if (o.$ === 'b') seen.set(o, x = new THREE.Box3(new THREE.Vector3(...o.a), new THREE.Vector3(...o.b)));
  else if (Array.isArray(o)) { seen.set(o, x = []); for (const v of o) x.push(unpack(v, seen)); }
  else { seen.set(o, x = {}); for (const k in o) x[k] = unpack(o[k], seen); }
  return x;
}

/* ---- the store on the phone */
const ask = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = r.onblocked = () => no(r.error || new Error('store busy')); });
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('store too slow')), ms))]);
export function openStore() { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); return ask(r); }
async function readAll(ver) { // only the shared parts and those of this world
  const db = await openStore(), s = db.transaction(STORE).objectStore(STORE);
  const found = await Promise.all(['_', HOME].map(async (dir) => {
    const at = `${ver}/${dir}/`, span = IDBKeyRange.bound(at, at + '~');
    const [k, v] = await Promise.all([ask(s.getAllKeys(span)), ask(s.getAll(span))]);
    return k.map((n, i) => [n.slice(at.length), v[i]]);
  }));
  db.close();
  return new Map(found.flat());
}
export async function write(ver, key, data) {
  const db = await openStore();
  try { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(data, storeName(ver, key)); await new Promise((yes, no) => { t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
}
// Shapes of earlier game versions and of this world's other land sizes go. Other worlds stay, at any size.
const stale = (name, ver) => { const [v, dir = ''] = name.split('/'); return v !== ver || (dir !== HOME && dir.split('@')[0] === WORLD.id); };
async function dropOld(ver) {
  const db = await openStore();
  try { const s = db.transaction(STORE, 'readwrite').objectStore(STORE); for (const k of await ask(s.getAllKeys())) if (stale(String(k), ver)) s.delete(k); } finally { db.close(); }
}
async function fingerprint() {
  if (typeof __WORLD_HASH__ === 'string') return __WORLD_HASH__; // packed build (tools/bundle_game.mjs): worked out there, no files to fetch
  const parts = await Promise.all(FILES.map(async (f) => { const r = await fetch(new URL(`./${f}.js`, import.meta.url)); if (!r.ok && !(r.status === 404 && f.startsWith('worlds/'))) throw new Error(f + ' ' + r.status); return r.ok ? r.text() : ''; })); // a world file not written yet counts as empty
  let a = 2166136261, b = 5381; const s = THREE.REVISION + parts.join('\n');
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/* ---- jobs */
const box = new Map(); let begun = false; export const baking = () => begun; // false: every take() builds right here, on the main thread
const slot = (key) => { let o = box.get(key); if (!o) { o = {}; o.p = new Promise((r) => { o.r = r; }); box.set(key, o); } return o; };
export function start() {
  if (begun || new URLSearchParams(location.search).has('nobake')) return; begun = true;
  KEYS.forEach(slot);
  run().catch((e) => { console.warn('[skyward] building here:', e); KEYS.forEach((k) => slot(k).r(undefined)); });
}
async function run() {
  let ver = null, have = new Map();
  try { ver = await soon(fingerprint(), 3000); have = await soon(readAll(ver), 4000); } catch (e) { console.warn('[skyward] no saved world:', e); }
  for (const [k, v] of have) if (box.has(k)) { stats.stored++; slot(k).r(v); }
  const todo = KEYS.filter((k) => !have.has(k));
  if (!todo.length) return;
  if (typeof Worker !== 'function') return todo.forEach((k) => slot(k).r(undefined));
  if (ver) dropOld(ver).catch(() => {});
  const n = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 3) - 1), todo.length);
  let live = n;
  for (let i = 0; i < n; i++) {
    const at = new URL('./bake-worker.js', import.meta.url); at.search = new URL(import.meta.url).search; // same ?v= as the game file
    const w = new Worker(at, { type: 'module', name: `${WORLD.id}@${K}` }); let job = null, guard = 0; // the name says which world to build (bake-name.js)
    const end = () => { clearTimeout(guard); w.terminate(); };
    const next = () => { clearTimeout(guard); job = todo.shift(); if (!job) return w.postMessage({ done: true }); guard = setTimeout(bad, 12000); w.postMessage({ key: job, ver }); };
    const bad = (e) => { console.warn('[skyward] worker stopped', job, e?.message || e || 'too slow'); end(); if (job) slot(job).r(undefined); job = null; if (!--live) todo.splice(0).forEach((k) => slot(k).r(undefined)); };
    w.onerror = bad;
    w.onmessage = ({ data }) => { if (data.over) return end(); if (data.ready) return next(); if (data.bad) return bad(data.bad); if (data.data === undefined) console.warn('[skyward] building here:', data.why); else stats.workers++; slot(data.key).r(data.data); next(); };
    guard = setTimeout(bad, 10000);
  }
}
export async function take(key, make) {
  const o = box.get(key), v = o && await o.p; box.delete(key);
  if (v !== undefined) { try { return unpack(v); } catch (e) { console.warn('[skyward] saved part broken', key, e); } }
  stats.here++; return make();
}
