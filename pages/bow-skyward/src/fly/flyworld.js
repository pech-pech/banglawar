// Fly mode world: endless chain of sky islands in the rider frame. One InstancedMesh per template / deco item (full + light),
// fixed capacity. Matrices are written only when a piece enters, leaves or changes level of detail; between those the group slides by z.
import * as THREE from '../../vendor/three.module.js';

const NEAR = 150, FADE = 90, REBASE = 960, SLOTS = 8, PIECE_ISLES = 32, PIECE_DECO = 900, PIECE_ARCH = 6;
const PREP = 3; // isles scattered per frame when a piece arrives
const TRIS = [62000, 125000, 185000, 190000], CALLS = [30, 38, 38, 40]; // per tier; admin default
const CAP_ISLE = 40, CAP_ARCH = 16, CAP_DECO = 700;
const SMALL = /grass|flower|tuft|mushroom|bush|shroom/i;

const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function createWorld(ctx, lay, isles, deco) {
  const PIECE = lay.PIECE || 120, VIEW = lay.VIEW || 420, FLY_Z = lay.FLY_Z ?? -2000;
  const group = new THREE.Group(); group.name = 'flyworld';
  const stats = { instances: 0, tris: 0, calls: 0, pieces: 0, commits: 0, dropped: 0, capacity: 0 };
  const types = [], meshes = [], byName = new Map();

  function makeMesh(geo, material, cap, name) {
    const g = new THREE.BufferGeometry(); // shares the vertex data, owns its aFade
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(geo.index); g.morphAttributes = geo.morphAttributes;
    const fade = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); fade.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aFade', fade);
    const m = new THREE.InstancedMesh(g, material, cap);
    m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); stats.capacity += cap;
    const slot = { mesh: m, fade, d: new Float64Array(cap), cap, tri: triCount(g), maxD: -Infinity };
    meshes.push(slot); return slot;
  }
  function addType(name, geo, light, material, cap, kind) {
    const full = makeMesh(geo, material, cap, name);
    const lite = light && light !== geo ? makeMesh(light, material, cap, name + '-light') : null;
    const t = { name, full, lite, kind, small: kind === 'deco' && SMALL.test(name), n0: 0, n1: 0, merge: false, drop: false };
    types.push(t); return t;
  }
  const tpl = (isles?.templates || []).map((t, i) => t?.geo ? addType('isle' + i, t.geo, t.light, isles.material, CAP_ISLE, 'isle') : null);
  for (const name in deco?.items || {}) {
    const it = deco.items[name]; if (!it?.geo) continue;
    const arch = /arch/i.test(name);
    byName.set(name, addType(name, it.geo, it.light, it.material, arch ? CAP_ARCH : CAP_DECO, arch ? 'arch' : 'deco'));
  }
  types.forEach((t, i) => { t.i = i; });
  const archType = types.find(t => t.kind === 'arch') || null;

  // piece records: a fixed ring, matrices kept relative to the piece start d0
  const recs = [];
  for (let i = 0; i < SLOTS; i++) recs.push({
    k: null, ready: false, near: false, data: null, next: 0, nI: 0, nD: 0,
    iM: new Float32Array(PIECE_ISLES * 16), iD: new Float64Array(PIECE_ISLES), iT: new Uint8Array(PIECE_ISLES),
    dM: new Float32Array((PIECE_DECO + PIECE_ARCH) * 16), dD: new Float64Array(PIECE_DECO + PIECE_ARCH), dT: new Uint16Array(PIECE_DECO + PIECE_ARCH),
  });
  const recOf = k => recs[((k % SLOTS) + SLOTS) % SLOTS];

  let seed = null, tier = 2, base = 0, kmin = 0, kmax = -1, lastS = null, dirty = false;
  const list = []; // scatter output, reused

  function write(arr, o, x, y, z, rot, sc) { // column-major T * Ry * S
    const c = Math.cos(rot) * sc, s = Math.sin(rot) * sc;
    arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -s; arr[o + 3] = 0;
    arr[o + 4] = 0; arr[o + 5] = sc; arr[o + 6] = 0; arr[o + 7] = 0;
    arr[o + 8] = s; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0;
    arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
  }
  function addDeco(rec, type, x, y, d, rot, sc) {
    if (rec.nD >= PIECE_DECO + PIECE_ARCH) { stats.dropped++; return; }
    const d0 = rec.k * PIECE, n = rec.nD++;
    write(rec.dM, n * 16, x, y, -(d - d0), rot, sc); rec.dD[n] = d; rec.dT[n] = type.i;
  }

  function begin(rec, k) {
    rec.k = k; rec.ready = false; rec.next = 0; rec.nI = 0; rec.nD = 0;
    rec.data = lay.piece(seed, k);
    const arches = rec.data.arches;
    if (archType && arches) for (let i = 0; i < arches.length && i < PIECE_ARCH; i++) {
      const a = arches[i]; addDeco(rec, archType, a.tx, a.ty, a.d, a.rot || 0, a.sc || 1);
    }
  }
  /** The zoom camera looks at a dinosaur from the rider's side: nothing taller than grass may stand in that wedge. */
  function inView(k, x, d) {
    for (let q = k; q <= k + 1; q++) {
      const l = lay.piece(seed, q).spawns; if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const t = l[i], back = t.d - d; if (t.kind === 'flyer' || back < -1 || back > 30) continue;
        const to = t.tx - t.tx * Math.min(1, back / 40), w = 5; // near tap: steep line to the lane, far tap: almost straight
        if (x > Math.min(t.tx, to) - w && x < Math.max(t.tx, to) + w) return true;
      }
    }
    return false;
  }
  /** Prepares up to n isles of the record; returns what is left of n. */
  function step(rec, n) {
    const src = rec.data.isles, d0 = rec.k * PIECE;
    while (rec.next < src.length && n > 0) {
      const I = src[rec.next++]; n--;
      if (rec.nI >= PIECE_ISLES) { stats.dropped++; continue; }
      const sc = I.sc ?? 1, rot = I.rot || 0, i = rec.nI++;
      write(rec.iM, i * 16, I.tx, I.ty, -(I.d - d0), rot, sc); rec.iD[i] = I.d; rec.iT[i] = I.t;
      if (!deco?.scatter) continue;
      list.length = 0;
      const out = deco.scatter(seed, I, list) || list;
      const c = Math.cos(rot), s = Math.sin(rot);
      for (let j = 0; j < out.length; j++) {
        const e = out[j], type = byName.get(e.name); if (!type) continue;
        const lx = e.x * sc, lz = e.z * sc; // isle-local is template units
        const wx = I.tx + lx * c + lz * s, wd = I.d + lx * s - lz * c;
        if (!/pond|fall|grass|flower|tuft/i.test(e.name) && inView(rec.k, wx, wd)) continue;
        addDeco(rec, type, wx, I.ty + e.y * sc, wd, rot + (e.rot || 0), sc * (e.sc ?? 1));
      }
    }
    if (rec.next >= src.length) { rec.ready = true; rec.data = null; dirty = true; }
    return n;
  }

  /* ---------- commit: count, fit the budget, fill ---------- */
  const lodOf = (rec, type) => type.lite && (!rec.near || (tier === 0 && type.kind === 'isle')) ? 1 : 0;
  let decoEnd = 0; // last piece that carries deco (pulled in when over budget: the far end goes first, in the haze)
  let skipSmall = false; // far pieces never carry small deco; tier 0 thins it as well
  function count() {
    for (const t of types) { t.n0 = 0; t.n1 = 0; t.merge = false; t.drop = false; }
    for (let k = kmin; k <= kmax; k++) {
      const r = recOf(k); if (r.k !== k || !r.ready) continue;
      for (let i = 0; i < r.nI; i++) { const t = tpl[r.iT[i]]; if (t) t[lodOf(r, t) ? 'n1' : 'n0']++; }
      for (let i = 0; i < r.nD; i++) {
        const t = types[r.dT[i]]; if (t.kind === 'deco' && (k > decoEnd || (t.small && !r.near))) continue;
        t[lodOf(r, t) ? 'n1' : 'n0']++;
      }
    }
  }
  const stride = () => tier === 0 ? 3 : 1;
  const shown = (t, n) => Math.min(t.full.cap, t.small ? Math.ceil(n / (skipSmall ? stride() * 2 : stride())) : n);
  const trisOf = t => t.drop ? 0 : t.merge ? shown(t, t.n0 + t.n1) * t.full.tri : shown(t, t.n0) * t.full.tri + (t.lite ? shown(t, t.n1) * t.lite.tri : 0);
  const callsOf = t => t.drop ? 0 : t.merge ? (t.n0 + t.n1 ? 1 : 0) : (t.n0 ? 1 : 0) + (t.n1 ? 1 : 0);
  function total(f) { let v = 0; for (let i = 0; i < types.length; i++) v += f(types[i]); return v; }

  function fit() {
    const maxT = TRIS[tier], maxC = CALLS[tier];
    skipSmall = false; decoEnd = kmax; count();
    let tris = total(trisOf);
    if (tris > maxT) { skipSmall = true; tris = total(trisOf); }
    while (tris > maxT && decoEnd > kmin + 2) { decoEnd--; count(); tris = total(trisOf); }
    // then drop the costliest deco (small first) until inside the triangle budget; isles and arches stay
    while (tris > maxT) {
      let best = null, score = 0;
      for (const t of types) { if (t.kind !== 'deco' || t.drop) continue; const v = trisOf(t) * (t.small ? 4 : 1); if (v > score) { score = v; best = t; } }
      if (!best) break;
      tris -= trisOf(best); best.drop = true;
    }
    let calls = total(callsOf);
    while (calls > maxC) {
      let best = null, extra = Infinity;
      for (const t of types) { // one mesh instead of two, cheapest first
        if (t.drop || t.merge || !t.n0 || !t.n1 || !t.lite) continue;
        const e = shown(t, t.n0 + t.n1) * t.full.tri - trisOf(t); if (e < extra) { extra = e; best = t; }
      }
      if (best && tris + extra <= maxT) { best.merge = true; tris += extra; calls--; continue; }
      let low = null, v = Infinity;
      for (const t of types) { if (t.kind !== 'deco' || !callsOf(t)) continue; const u = t.n0 + t.n1 + (t.small ? 0 : 1e6); if (u < v) { v = u; low = t; } }
      if (!low) break;
      calls -= callsOf(low); tris -= trisOf(low); low.drop = true;
    }
  }

  function put(t, rec, src, o, d) {
    const slot = !t.merge && lodOf(rec, t) ? t.lite : t.full, m = slot.mesh, n = m.count;
    if (n >= slot.cap) { stats.dropped++; return; }
    const a = m.instanceMatrix.array, p = n * 16;
    for (let j = 0; j < 16; j++) a[p + j] = src[o + j];
    a[p + 14] -= rec.k * PIECE - base;
    slot.d[n] = d; if (d > slot.maxD) slot.maxD = d;
    m.count = n + 1;
  }
  const seen = new Uint32Array(types.length); // running index per type, for thinning

  function commit(s) {
    dirty = false; stats.commits++; base = Math.floor(s / REBASE) * REBASE;
    fit(); seen.fill(0);
    for (const sl of meshes) { sl.mesh.count = 0; sl.maxD = -Infinity; }
    stats.pieces = 0;
    for (let k = kmin; k <= kmax; k++) {
      const r = recOf(k); if (r.k !== k || !r.ready) continue;
      stats.pieces++;
      for (let i = 0; i < r.nI; i++) { const t = tpl[r.iT[i]]; if (t && !t.drop) put(t, r, r.iM, i * 16, r.iD[i]); }
      for (let i = 0; i < r.nD; i++) {
        const t = types[r.dT[i]]; if (t.drop || (t.kind === 'deco' && (k > decoEnd || (t.small && !r.near)))) continue;
        if (t.small && seen[t.i]++ % (skipSmall ? stride() * 2 : stride())) continue;
        put(t, r, r.dM, i * 16, r.dD[i]);
      }
    }
    let inst = 0, tris = 0, calls = 0;
    for (const sl of meshes) {
      const m = sl.mesh, n = m.count; m.visible = n > 0;
      if (!n) continue;
      inst += n; tris += n * sl.tri; calls++;
      m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true;
      const f = sl.fade.array;
      for (let i = 0; i < n; i++) f[i] = fadeAt(sl.d[i], s);
      sl.fade.needsUpdate = true;
    }
    stats.instances = inst; stats.tris = tris; stats.calls = calls;
  }
  const fadeAt = (d, s) => { const f = (VIEW - (d - s)) / FADE; return f <= 0 ? 0 : f >= 1 ? 1 : f; };

  function fades(s) { // only the far meshes, only values that moved
    for (let m = 0; m < meshes.length; m++) {
      const sl = meshes[m], n = sl.mesh.count;
      if (!n || sl.maxD - s < VIEW - FADE - 40) continue;
      const f = sl.fade.array; let changed = false;
      for (let i = 0; i < n; i++) {
        const v = fadeAt(sl.d[i], s);
        if (f[i] !== v && (v === 1 || v === 0 || Math.abs(v - f[i]) > 0.012)) { f[i] = v; changed = true; }
      }
      if (changed) sl.fade.needsUpdate = true;
    }
  }

  function advance(s, all) {
    const lo = Math.floor((s - 60) / PIECE), hi = Math.floor((s + VIEW) / PIECE);
    if (lo !== kmin) dirty = true;
    kmin = lo; kmax = hi;
    let budget = all ? 1e9 : PREP;
    for (let k = lo; k <= hi; k++) {
      const r = recOf(k);
      if (r.k !== k) { begin(r, k); if (!all) budget = 0; } // lay.piece alone is enough for one frame
      if (!r.ready && budget > 0) budget = step(r, budget);
      const near = k * PIECE - s < (tier === 0 ? 40 : NEAR);
      if (near !== r.near) { r.near = near; if (r.ready) dirty = true; }
    }
    if (dirty || Math.floor(s / REBASE) * REBASE !== base) commit(s);
    else fades(s);
    group.position.z = FLY_Z + (s - base);
  }

  function reset(newSeed) {
    seed = newSeed ?? ctx.fly?.seed ?? 1;
    for (const r of recs) { r.k = null; r.ready = false; r.near = false; r.data = null; }
    const s = ctx.fly?.s || 0;
    lastS = s; stats.dropped = 0; dirty = true;
    advance(s, true);
  }

  function update(dt) {
    const s = ctx.fly?.s || 0;
    if (lastS === null || Math.abs(s - lastS) > 100) reset(seed ?? ctx.fly?.seed);
    else { lastS = s; advance(s, false); }
    deco?.update?.(dt);
  }

  function setTier(t) {
    t = Math.max(0, Math.min(3, t | 0));
    if (t === tier) return;
    tier = t;
    if (lastS !== null) { dirty = true; advance(lastS, false); }
  }

  ctx.scene?.add(group);
  return { update, setTier, reset, group, stats };
}
