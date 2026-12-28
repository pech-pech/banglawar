// Moving barriers (maker M, slice 7): sliding wall, spinning paddle, gate, and their aim ghosts.
// Everything is boxes: one InstancedMesh per material shared by all movers (body, trim, dark, glow) + one for the ghosts.
// A stage lays the boxes out once; each frame only the moving ones get a new matrix (no allocation).
// Poses come from barriers.js, looks from barrier-skins.js (its noise works in each box's own metres, so nothing swims).
import * as THREE from 'three';
import { BOW, BIG } from './layout.js';
import { poseOf, BAR_H, BAR_COLOR } from './barriers.js';
import { boxy, FLOOR_LIFT } from './barrier-skins.js';

const TAU = Math.PI * 2, MOVERS = ['slide', 'paddle', 'gate'];
const SINK = BAR_H + 0.04;                       // gate leaf travel: fully under the floor when open
const KICK_T = 0.3, KICK = 0.07, RISE_T = 0.7;   // admin default: hit jolt s and m, entry rise s
const FL = 0.02;                                 // height of the floor marks (FLOOR_LIFT is added over a cloud floor)
const CAP = 0.55, BAND = 0.5, MARK = 0.4;        // admin default: brightness of the matte top, face bands, floor marks (x the type tint)
const BLINK = 6;                                 // admin default: gate lamp blinks per s while warning

export function createMovers(ctx, skins) {
  const root = new THREE.Group(); root.name = 'barrier-movers'; ctx.scene.add(root);

  /* ---------- one instanced box per material ---------- */
  const rough = boxy(1, 1, 1, 0.035), sharp = new THREE.BoxGeometry(1, 1, 1);   // bevelled for stuff, 12 triangles for strips
  const ghostMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
  const sets = new Map(['body', 'trim', 'dark', 'glow', 'ghost'].map((key) => [key, { key, mesh: null, parts: [], cap: 0, lo: 0, rm: { start: 0, count: 0 } }]));
  let tier = ctx.tier ?? 2;
  function grow(s, n) {
    if (n <= s.cap) return;
    const geo = s.key === 'body' || s.key === 'trim' ? rough : sharp, mat = s.key === 'ghost' ? ghostMat : skins[s.key];
    if (s.mesh) { root.remove(s.mesh); s.mesh.dispose(); }
    s.cap = Math.ceil(n * 1.3);
    const m = s.mesh = new THREE.InstancedMesh(geo, mat, s.cap);
    m.name = 'barrier-' + s.key; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage).onUpload(() => { s.all = false; });
    if (s.key === 'glow' || s.key === 'ghost') m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(s.cap * 3).fill(1), 3);
    if (s.key === 'ghost') m.renderOrder = 6;
    else { m.layers.enable(1); m.receiveShadow = s.key === 'body' || s.key === 'trim'; m.castShadow = s.key === 'body' && tier > 0; }
    root.add(m);
  }

  /* ---------- layout ---------- */
  // A node is a frame on the floor. A part is one box in a node: size w,h,d, at (x,y,z), turned by `a`; `k` scales it (lamps, flash).
  const node = () => ({ x: 0, y: 0, z: 0, c: 1, s: 0 });
  const place = (nd, x, y, z, ang) => { nd.x = x; nd.y = y; nd.z = z; nd.c = Math.cos(ang); nd.s = Math.sin(ang); };
  function add(key, nd, w, h, d, x, y, z, a = 0, live = false, col = null) {
    if (!live && y < 0.05 && key !== 'trim') y += FLOOR_LIFT;   // floor marks lie on top of the cloud sheet
    const p = { nd, w, h, d, x, y, z, a, k: 1, live, col, at: 0 };
    sets.get(key).parts.push(p); return p;
  }
  function write(s, p) {
    const M = s.mesh.instanceMatrix.array, o = p.at * 16, nd = p.nd, ac = Math.cos(p.a), as = Math.sin(p.a), k = p.k;
    const c = nd.c * ac - nd.s * as, sn = nd.s * ac + nd.c * as;   // long side = +x toward +z
    M[o] = c * p.w * k; M[o + 1] = 0; M[o + 2] = sn * p.w * k; M[o + 3] = 0;
    M[o + 4] = 0; M[o + 5] = p.h * k; M[o + 6] = 0; M[o + 7] = 0;
    M[o + 8] = -sn * p.d * k; M[o + 9] = 0; M[o + 10] = c * p.d * k; M[o + 11] = 0;
    M[o + 12] = nd.x + nd.c * p.x - nd.s * p.z; M[o + 13] = nd.y + p.y; M[o + 14] = nd.z + nd.s * p.x + nd.c * p.z; M[o + 15] = 1;
  }
  /** A glowing strip in the type's colour; dim < 1 for the floor marks. */
  const lamp = (it, nd, w, h, d, x, y, z, a = 0, live = false, dim = 1) => add('glow', nd, w, h, d, x, y, z, a, live, dim === 1 ? it.col : it.col.clone().multiplyScalar(dim));

  /** The wall's top, the thing read from above: a solid matte cap in the type colour (not HDR) on a dark rim. */
  function cap(it, m, w, d, y) {
    add('dark', m, w + 0.1, 0.07, d + 0.18, 0, y - 0.02, 0, 0, true);
    lamp(it, m, w, 0.05, d + 0.08, 0, y + 0.035, 0, 0, true, CAP);
    for (const z of [-1, 1]) it.flash.push(lamp(it, m, w + 0.16, 0.05, 0.07, 0, y + 0.05, z * (d / 2 + 0.13), 0, true));   // hit flash, size 0 until struck
  }
  /** The turning or sliding slab: stone body, the coloured cap, a coloured band on both faces. */
  function slab(it, w, d) {
    const m = it.move;
    add('body', m, w, BAR_H - 0.16, d - 0.06, 0, (BAR_H - 0.16) / 2 + 0.08, 0, 0, true);
    add('trim', m, w + 0.03, 0.09, d + 0.02, 0, BAR_H - 0.045, 0, 0, true);
    add('trim', m, w + 0.02, 0.1, d, 0, 0.13, 0, 0, true);
    cap(it, m, w, d, BAR_H);
    for (const z of [-1, 1]) {
      add('dark', m, w - 0.06, 0.22, 0.016, 0, BAR_H - 0.24, z * (d / 2 - 0.024), 0, true);
      lamp(it, m, w - 0.14, 0.11, 0.016, 0, BAR_H - 0.24, z * (d / 2 - 0.012), 0, true, BAND);
    }
    if (BIG) for (let i = 1, n = Math.round(w / 1.05); i < n; i++) for (const z of [-1, 1]) add('trim', m, 0.09, BAR_H - 0.4, 0.05, (i / n - 0.5) * w, (BAR_H - 0.4) / 2 + 0.12, z * (d / 2 - 0.02), 0, true);   // long leaves: a rib per metre
    for (const x of [-1, 1]) add('trim', m, 0.13, BAR_H - 0.06, d + 0.01, x * (w / 2 - 0.05), BAR_H / 2 - 0.02, 0, 0, true);
  }
  /** Arrow head on a flat face: two short strokes meeting at (x,z), pointing along angle a. */
  function chevron(it, nd, x, y, z, a, len, wid, live, key = 'glow') {
    for (const k of [-1, 1]) {
      const b = a + Math.PI + k * 0.68, px = x + Math.cos(b) * len * 0.42, pz = z + Math.sin(b) * len * 0.42;
      if (key === 'glow') lamp(it, nd, len, 0.016, wid, px, y, pz, b, live, MARK * 1.4);
      else add(key, nd, len, 0.016, wid, px, y, pz, b, live);
    }
  }

  const make = {
    slide(it, b) {
      const amp = b.amp ?? 1.3, len = b.w + 2 * amp, f = it.fix;
      const ax = b.ax ?? Math.cos(b.ang), az = b.az ?? Math.sin(b.ang);
      place(f, b.x, 0, b.z, Math.atan2(az, ax));
      add('dark', f, len, 0.02, 0.24, 0, FL, 0);
      const n = Math.max(3, Math.round(len / 0.34));
      for (let i = 0; i < n; i++) lamp(it, f, len / n * 0.56, 0.012, 0.075, -len / 2 + (i + 0.5) * len / n, FL + 0.014, 0, 0, false, MARK);
      for (const e of [-1, 1]) {
        const x = e * (len / 2 + 0.07);
        add('trim', f, 0.14, 0.34, 0.5, x, 0.17, 0);
        add('dark', f, 0.11, 0.012, 0.42, x, 0.346, 0);
        lamp(it, f, 0.07, 0.022, 0.34, x, 0.36, 0, 0, false, CAP);
      }
      slab(it, b.w, b.d);
      for (const e of [-1, 1]) chevron(it, it.move, e * b.w * 0.27, BAR_H + 0.064, 0, e > 0 ? 0 : Math.PI, 0.2, 0.07, true, 'dark');
    },
    paddle(it, b) {
      const f = it.fix, R = Math.hypot(b.w / 2, b.d / 2) + 0.03, way = Math.sign(b.rate ?? 1) || 1;
      place(f, b.x, 0, b.z, 0);
      const n = BIG ? Math.round(TAU * R / 0.33) : 28, seg = TAU * R / n;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R;
        add('dark', f, 0.13, 0.02, seg * 1.04, x, FL, z, a);
        lamp(it, f, 0.055, 0.012, seg * 0.6, x, FL + 0.014, z, a, false, MARK);
      }
      // which way it turns: arrow heads on the circle
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; chevron(it, f, Math.cos(a) * R, FL + 0.026, Math.sin(a) * R, a + way * Math.PI / 2, 0.24, 0.07, false); }
      slab(it, b.w, b.d);
      for (const a of [0, Math.PI / 4]) {   // two squares make an eight-sided hub
        add('trim', f, 0.3, BAR_H + 0.09, 0.3, 0, (BAR_H + 0.09) / 2, 0, a);
        add('dark', f, 0.37, 0.05, 0.37, 0, BAR_H + 0.11, 0, a);
        lamp(it, f, 0.26, 0.04, 0.26, 0, BAR_H + 0.15, 0, a, false, CAP);
      }
      add('dark', f, 0.11, 0.03, 0.11, 0, BAR_H + 0.175, 0, Math.PI / 4);
    },
    gate(it, b) {
      const f = it.fix, m = it.move, w = b.w, d = b.d, jw = 0.35, jd = 0.45;
      place(f, b.x, 0, b.z, b.ang);
      const nd = BIG ? Math.round(w / 0.45) : 6;
      for (let i = 0; i < nd; i++) it.dashes.push(lamp(it, f, w / nd * 0.5, 0.012, 0.06, -w / 2 + (i + 0.5) * w / nd, FL, 0, 0, true, MARK * 0.8));   // all that is left when open: a dim dashed line
      for (const e of [-1, 1]) {
        const x = e * (w / 2 + jw / 2);
        add('body', f, jw, BAR_H - 0.04, jd, x, (BAR_H - 0.04) / 2, 0);
        add('trim', f, jw + 0.06, 0.1, jd + 0.06, x, BAR_H - 0.03, 0);
        add('trim', f, jw + 0.04, 0.12, jd + 0.04, x, 0.06, 0);
        for (const z of [-1, 1]) lamp(it, f, 0.055, 0.8, 0.014, x, 0.62, z * (jd / 2 + 0.004));
        add('dark', f, 0.3, 0.05, 0.3, x, BAR_H + 0.045, 0, Math.PI / 4);
        add('dark', f, 0.16, 0.14, 0.16, x, BAR_H + 0.13, 0, Math.PI / 4);        // unlit bulb
        it.lamps.push(lamp(it, f, 0.22, 0.2, 0.22, x, BAR_H + 0.15, 0, Math.PI / 4, true));
      }
      const lw = w - 0.04, h = BAR_H - 0.07;
      add('body', m, lw, h, d - 0.1, 0, h / 2 + 0.02, 0, 0, true);
      add('trim', m, lw, 0.09, d - 0.02, 0, h - 0.01, 0, 0, true);
      cap(it, m, lw - 0.06, d - 0.02, h + 0.03);
      for (const z of [-1, 1]) {
        const zz = z * (d / 2 - 0.042);
        add('dark', m, lw - 0.06, h - 0.22, 0.016, 0, h / 2, zz, 0, true);
        const nb = BIG ? Math.round(lw / 0.45) : 5;                                   // big gate: bars repeat, a post every two metres
        if (BIG) for (let i = 0, k = Math.round(lw / 2); i <= k; i++) add('trim', m, 0.12, h - 0.06, 0.05, (i / k - 0.5) * (lw - 0.12), h / 2, zz + z * 0.022, 0, true);
        for (let i = 0; i < nb; i++) lamp(it, m, 0.075, h - 0.3, 0.02, (i - (nb - 1) / 2) * lw / (nb + 0.2), h / 2, zz + z * 0.014, 0, true, BAND);
        lamp(it, m, lw - 0.12, 0.05, 0.02, 0, h - 0.14, zz + z * 0.016, 0, true, BAND);
      }
    },
  };

  /* ---------- ghost: a thin dashed footprint on the floor, where each mover will be when the arrow gets there ---------- */
  function ghost(it, b) {
    const g = it.ghostAt, t = 0.05, y = FL + 0.03 + FLOOR_LIFT, col = new THREE.Color(BAR_COLOR[b.type]);
    const dash = (w, d, x, z) => it.ghostParts.push(add('ghost', g, w, 0.012, d, x, y, z, 0, true, col));
    const n = Math.max(3, Math.round(b.w / 0.4));
    for (const e of [-1, 1]) {
      for (let i = 0; i < n; i++) dash(b.w / n * 0.55, t, -b.w / 2 + (i + 0.5) * b.w / n, e * b.d / 2);
      dash(t, b.d * 0.6, e * b.w / 2, 0);
    }
  }

  let items = [], rise = 1;
  const pose = {};

  function build(list = ctx.stage?.barriers) {
    items = [];
    for (const s of sets.values()) s.parts.length = 0;
    (list || []).forEach((b, i) => {
      if (!MOVERS.includes(b.type)) return;
      const it = { b, i, col: skins.tint(b.type), fix: node(), move: node(), ghostAt: node(), lamps: [], dashes: [], flash: [], ghostParts: [], kick: 0, kx: 0, kz: 0 };
      make[b.type](it, b); ghost(it, b);
      for (const p of it.flash) p.k = 0;
      items.push(it);
    });
    for (const it of items) pos(it, ctx.stage?.t || 0, 0);
    for (const s of sets.values()) {
      // still parts first, moving parts together at the end: only that stretch is uploaded per frame
      s.parts.sort((a, b) => a.live - b.live);
      const n = s.parts.length;
      grow(s, n); s.lo = n;
      if (!s.mesh) continue;
      s.mesh.count = n; s.mesh.visible = n > 0 && s.key !== 'ghost';
      s.parts.forEach((p, i) => { p.at = i; if (p.live && s.lo === n) s.lo = i; write(s, p); if (p.col) s.mesh.instanceColor.setXYZ(i, p.col.r, p.col.g, p.col.b); });
      s.all = true; s.mesh.instanceMatrix.updateRanges.length = 0; s.mesh.instanceMatrix.needsUpdate = true;
      if (s.mesh.instanceColor) s.mesh.instanceColor.needsUpdate = true;
    }
    rise = ctx.reduced || !items.length ? 1 : 0; root.position.y = rise ? 0 : -SINK - 0.3;
  }

  /** Set the moving frame (and lamps, flash) of one barrier for time t. */
  function pos(it, t, dt) {
    const b = it.b, q = poseOf(b, t, pose);
    let y = 0;
    if (b.type === 'gate') {
      const k = q.k ?? (q.open ? 0 : 1);
      y = k > 0.001 ? -(1 - k) * SINK : -40;          // fully open: far away, so no floor or mirror can show it
      const on = q.warn ? Math.floor(t * BLINK * 2) % 2 === 0 : !q.open;
      for (const p of it.lamps) p.k = on ? (q.warn ? 1.7 : 1) : 0;       // the blink is bigger than the steady lamp
      for (const p of it.dashes) p.k = q.warn && on ? 2.2 : 1;           // the sill line blinks with it: read from the top lens
    }
    let x = q.x, z = q.z, f = 0;
    if (it.kick > 0) {
      it.kick = Math.max(0, it.kick - dt);
      const u = it.kick / KICK_T; f = u;
      if (!ctx.reduced) { const j = KICK * u * u * Math.sin((1 - u) * 16); x += it.kx * j; z += it.kz * j; }
    }
    for (const p of it.flash) p.k = f > 0 ? 0.9 + 0.1 * f : q.warn && Math.floor(t * BLINK * 2) % 2 === 0 ? 1 : 0;
    place(it.move, x, y, z, q.ang);
  }

  /** Rewrite the boxes from `from` on and upload just that stretch (one range object per mesh, reused). */
  function move(s, from) {
    const a = s.mesh.instanceMatrix, n = s.parts.length;
    if (from >= n) return;
    for (let i = from; i < n; i++) if (s.parts[i].live) write(s, s.parts[i]);
    s.rm.start = from * 16; s.rm.count = (n - from) * 16; a.updateRanges.length = 0; a.needsUpdate = true;
    if (!s.all) a.updateRanges.push(s.rm);                       // a fresh layout goes up whole: several updates may run before the first draw
  }

  function update(dt = 0) {
    if (!items.length) return;
    if (rise < 1) { rise = Math.min(1, rise + dt / RISE_T); const u = 1 - rise; root.position.y = -u * u * (SINK + 0.3); }
    const t = ctx.stage?.t || 0, aim = !!ctx.aim && rise >= 1;
    for (const it of items) {
      pos(it, t, dt);
      if (!aim) continue;
      const b = it.b, eta = Math.hypot(b.x - BOW.x, b.z - BOW.z) / Math.max(1, ctx.tw('speed') || 9);
      const q = poseOf(b, t + eta, pose), shut = b.type !== 'gate' || !q.open;   // a gate that will be open has no ghost
      place(it.ghostAt, q.x, 0, q.z, q.ang);
      for (const p of it.ghostParts) p.k = shut ? 1 : 0;
    }
    for (const s of sets.values()) {
      if (!s.mesh || !s.parts.length) continue;
      if (s.key !== 'ghost') move(s, s.lo);
      else if ((s.mesh.visible = aim)) move(s, 0);
    }
  }

  /** bus 'bounce': the struck wall jolts away from the arrow and its rim flashes. */
  function bounce(e) {
    if (!e || e.bar == null) return;
    const it = items.find((o) => o.i === e.bar); if (!it) return;
    it.kick = KICK_T;
    const n = e.n;                               // face normal, toward the arrow
    it.kx = n ? -n.x : 0; it.kz = n ? -n.z : 0;
  }

  function setTier(t) { tier = t; const m = sets.get('body').mesh; if (m) m.castShadow = t > 0; }

  return { root, build, update, bounce, setTier };
}
