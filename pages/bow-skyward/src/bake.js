// Faster load (owner: E engine). The heavy, always-the-same shapes and textures are built once, on spare cores, then kept on the phone.
//   start()             called first thing by main.js: looks in the store, sends what is missing to the workers
//   take(key, make)     -> the ready thing; make() builds it here when the store and the workers have no answer
// The store name holds a fingerprint of the files that make the shapes: change one and everything is built again. Nothing to bump by hand.
// ?nobake turns all of it off (used by the tests to compare).
import * as THREE from '../vendor/three.module.js';

export const FILES = ['layout', 'atmos', 'terrain', 'flora', 'sculpt', 'shapekit', 'dinoshapes', 'shape-horn', 'shape-plate', 'shape-rex', 'shape-spino', 'shape-raptor', 'bake', 'bake-jobs'];
// in the order the game asks for them; the longneck takes longest, so one worker starts on it at once
export const KEYS = ['longneck', 'spino', 'rex', 'isleTex', 'isle0hi', 'isle0uHi', 'isle0lo', 'isle0uLo', 'isle1hi', 'isle1uHi', 'isle1lo', 'isle1uLo', 'small', 'far', 'ruins', 'map0', 'map1', 'leaf', 'trees', 'pebble', 'flyer', 'runner', 'raptor', 'horn', 'plate'];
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
async function readAll(ver) {
  const db = await openStore(), s = db.transaction(STORE).objectStore(STORE), span = IDBKeyRange.bound(ver + '/', ver + '/~');
  const [k, v] = await Promise.all([ask(s.getAllKeys(span)), ask(s.getAll(span))]); db.close();
  return new Map(k.map((n, i) => [n.slice(ver.length + 1), v[i]]));
}
export async function write(ver, key, data) {
  const db = await openStore();
  try { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(data, ver + '/' + key); await new Promise((yes, no) => { t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
}
async function dropOld(ver) { // shapes of earlier game versions
  const db = await openStore();
  try { const s = db.transaction(STORE, 'readwrite').objectStore(STORE); for (const k of await ask(s.getAllKeys())) if (!String(k).startsWith(ver + '/')) s.delete(k); } finally { db.close(); }
}
async function fingerprint() {
  if (typeof __WORLD_HASH__ === 'string') return __WORLD_HASH__; // packed build (tools/bundle_game.mjs): worked out there, no files to fetch
  const parts = await Promise.all(FILES.map(async (f) => { const r = await fetch(new URL(`./${f}.js`, import.meta.url)); if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); }));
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
    const w = new Worker(at, { type: 'module' }); let job = null, guard = 0;
    const end = () => { clearTimeout(guard); w.terminate(); };
    const next = () => { clearTimeout(guard); job = todo.shift(); if (!job) return w.postMessage({ done: true }); guard = setTimeout(bad, 12000); w.postMessage({ key: job, ver }); };
    const bad = (e) => { console.warn('[skyward] worker stopped', job, e?.message || e || 'too slow'); end(); if (job) slot(job).r(undefined); job = null; if (!--live) todo.splice(0).forEach((k) => slot(k).r(undefined)); };
    w.onerror = bad;
    w.onmessage = ({ data }) => { if (data.over) return end(); if (data.ready) return next(); if (data.bad) return bad(data.bad); stats.workers++; slot(data.key).r(data.data); next(); };
    guard = setTimeout(bad, 10000);
  }
}
export async function take(key, make) {
  const o = box.get(key), v = o && await o.p; box.delete(key);
  if (v !== undefined) { try { return unpack(v); } catch (e) { console.warn('[skyward] saved part broken', key, e); } }
  stats.here++; return make();
}
