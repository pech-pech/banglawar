// Skyward sculptor (maker C). Creatures as signed distance fields -> skinned meshes, plus the living skin material.
// sculpt(spec)               -> { geometry, bones }
// makeCreature(shape, ctx, o) -> { root, mesh, bones, mat, height, blink(0..1), eyes, dispose() }
// Bone rest rotations are all identity, spec bone.pos is in model space. +X = the animal's LEFT, +Z = forward.
import * as THREE from 'three';
import { mulberry32, clamp, smooth } from './layout.js';

let atmos = (m) => m;
try { const a = await import('./atmos.js'); if (a.atmos) atmos = a.atmos; } catch (e) { /* plain fog-free skin */ }

// ---------------------------------------------------------------- distance field
const ROUND = 0, ELL = 1;
function compile(prims, boneIx) {
  return prims.map((p) => {
    const [ax, ay, az] = p.a, k = p.k ?? 0.1, bone = boneIx[p.bone] ?? 0, sub = !!p.sub;
    const o = { t: ROUND, ax, ay, az, k: Math.max(k, 1e-4), bone, sub, col: p.color || [0.5, 0.5, 0.5], mark: p.mark ?? 0, u0: 0, u1: 0,
      bx: 0, by: 0, bz: 0, r1: 0, r2: 0, l2: 1, rr: 0, a2: 1, il2: 1, sx: p.sx ?? 1, m: null, R: null, w: 1, reach: 0 };
    if (Array.isArray(p.u)) { o.u0 = p.u[0]; o.u1 = p.u[1]; } else o.u0 = o.u1 = p.u ?? 0.5;
    if (p.type === 'ellipsoid') {
      o.t = ELL;
      if (p.b) { // long axis a -> b (tips at a and b), r1 = side radius, r2 = depth radius
        let dx = p.b[0] - ax, dy = p.b[1] - ay, dz = p.b[2] - az; const L = Math.hypot(dx, dy, dz) || 1e-6; dx /= L; dy /= L; dz /= L;
        let sx = 1 - dx * dx, sy = -dx * dy, sz = -dx * dz, q = Math.hypot(sx, sy, sz);
        if (q < 0.05) { sx = 0; sy = 0; sz = 1; q = 1; } sx /= q; sy /= q; sz /= q;
        const ex = dy * sz - dz * sy, ey = dz * sx - dx * sz, ez = dx * sy - dy * sx;
        o.ax = (ax + p.b[0]) / 2; o.ay = (ay + p.b[1]) / 2; o.az = (az + p.b[2]) / 2;
        o.m = [sx, sy, sz, dx, dy, dz, ex, ey, ez]; o.R = [p.r1, L / 2, p.r2 ?? p.r1];
      } else { o.m = [1, 0, 0, 0, 1, 0, 0, 0, 1]; o.R = p.r || [p.r1, p.r1, p.r1]; }
      o.reach = Math.max(...o.R); o.w = p.w ?? 0.8 * (o.R[0] + o.R[2]) / 2; o.minR = Math.min(...o.R);
    } else { // capsule and cone are both round cones
      const b = p.b || [ax, ay + 1e-3, az];
      o.bx = b[0] - ax; o.by = b[1] - ay; o.bz = b[2] - az; o.r1 = p.r1; o.r2 = p.r2 ?? (p.type === 'cone' ? 0.004 : p.r1);
      o.l2 = Math.max(o.bx ** 2 + o.by ** 2 + o.bz ** 2, 1e-9); o.rr = o.r1 - o.r2; o.a2 = Math.max(o.l2 - o.rr * o.rr, 1e-9); o.il2 = 1 / o.l2;
      o.reach = Math.sqrt(o.l2) + Math.max(o.r1, o.r2); o.w = p.w ?? 0.8 * (o.r1 + o.r2) / 2;
    }
    return o;
  });
}
function primD(o, x, y, z) {
  let px = x - o.ax; const py = y - o.ay, pz = z - o.az;
  if (o.t === ELL) {
    const m = o.m, R = o.R, a = (m[0] * px + m[1] * py + m[2] * pz) / R[0], b = (m[3] * px + m[4] * py + m[5] * pz) / R[1], c = (m[6] * px + m[7] * py + m[8] * pz) / R[2];
    const k0 = Math.sqrt(a * a + b * b + c * c); if (k0 < 1e-4) return -o.minR;
    const a1 = a / R[0], b1 = b / R[1], c1 = c / R[2];
    return k0 * (k0 - 1) / Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1);
  }
  const s = o.sx; if (s !== 1) px /= s;
  const l2 = o.l2, yy = px * o.bx + py * o.by + pz * o.bz, zz = yy - l2;
  let x2 = l2 * (l2 * (px * px + py * py + pz * pz) - yy * yy); if (x2 < 0) x2 = 0;
  const y2 = yy * yy * l2, z2 = zz * zz * l2, k = (o.rr < 0 ? -1 : 1) * o.rr * o.rr * x2;
  let d;
  if ((zz < 0 ? -1 : 1) * o.a2 * z2 > k) d = Math.sqrt(x2 + z2) * o.il2 - o.r2;
  else if ((yy < 0 ? -1 : 1) * o.a2 * y2 < k) d = Math.sqrt(x2 + y2) * o.il2 - o.r1;
  else d = (Math.sqrt(x2 * o.a2 * o.il2) + yy * o.rr) * o.il2 - o.r1;
  return s < 1 ? d * (0.5 + 0.5 * s) : d;
}
function reachD(o, x, y, z) { // safe lower bound on distance, for culling (the ellipsoid formula overshoots far away)
  if (o.t !== ELL) return primD(o, x, y, z) * (o.sx > 1 ? 1 / o.sx : 1);
  const m = o.m, R = o.R, px = x - o.ax, py = y - o.ay, pz = z - o.az;
  return Math.hypot(Math.max(0, Math.abs(m[0] * px + m[1] * py + m[2] * pz) - R[0]), Math.max(0, Math.abs(m[3] * px + m[4] * py + m[5] * pz) - R[1]), Math.max(0, Math.abs(m[6] * px + m[7] * py + m[8] * pz) - R[2]));
}
function field(list, floor, x, y, z) {
  let d = 1e3;
  for (let i = 0; i < list.length; i++) {
    const o = list[i], e = primD(o, x, y, z), k = o.k;
    if (o.sub) { const h = k - Math.abs(d + e); d = Math.max(d, -e); if (h > 0) d += h * h / (4 * k); }
    else { const h = k - Math.abs(d - e); if (e < d) d = e; if (h > 0) d -= h * h / (4 * k); }
  }
  if (floor !== null) { const e = floor - y, k = 0.04, h = k - Math.abs(d - e); d = Math.max(d, e); if (h > 0) d += h * h / (4 * k); }
  return d;
}

// ---------------------------------------------------------------- surface nets on a sparse block grid
const B = 8;
function polygonise(all, floor, h, region, holes, out) {
  // bounds
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  if (region) { [x0, y0, z0] = region.c.map((v) => v - region.r - h); [x1, y1, z1] = region.c.map((v) => v + region.r + h); }
  else for (const o of all) if (!o.sub) {
    const ex = o.t === ELL ? 0 : o.bx, ey = o.t === ELL ? 0 : o.by, ez = o.t === ELL ? 0 : o.bz, r = o.t === ELL ? o.reach : Math.max(o.r1, o.r2), rx = r * Math.max(1, o.sx);
    x0 = Math.min(x0, o.ax - rx, o.ax + ex - rx); x1 = Math.max(x1, o.ax + rx, o.ax + ex + rx);
    y0 = Math.min(y0, o.ay - r, o.ay + ey - r); y1 = Math.max(y1, o.ay + r, o.ay + ey + r);
    z0 = Math.min(z0, o.az - r, o.az + ez - r); z1 = Math.max(z1, o.az + r, o.az + ez + r);
  }
  if (floor !== null) y0 = Math.max(y0, floor);
  const pad = 2 * h; // x grid is symmetric about 0 so both sides mesh alike
  const hx = Math.max(-x0, x1) + pad; if (!region || Math.abs(region.c[0]) < 1e-6) { x0 = -Math.ceil(hx / h) * h; x1 = -x0; } else { x0 -= pad; x1 += pad; }
  y0 -= pad; z0 -= pad; y1 += pad; z1 += pad;
  const bx = Math.ceil((x1 - x0) / h / B) + 1, by = Math.ceil((y1 - y0) / h / B) + 1, bz = Math.ceil((z1 - z0) / h / B) + 1;
  const nx = bx * B, ny = by * B, nz = bz * B, sy = nx, sz = nx * ny;
  const F = new Float32Array(nx * ny * nz), cellV = new Int32Array(nx * ny * nz).fill(-1);
  const half = h * B / 2, rad = half * 1.7321, band = rad * 1.35 + h * 2.5, blocks = [];
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const cx = x0 + i * B * h + half, cy = y0 + j * B * h + half, cz = z0 + k * B * h + half;
    let live = null, val = 1e3;
    const inReg = !region || Math.hypot(cx - region.c[0], cy - region.c[1], cz - region.c[2]) < region.r + rad + h;
    if (inReg) {
      const ds = all.map((o) => reachD(o, cx, cy, cz));
      const d = field(all, null, cx, cy, cz); val = d;
      if (Math.abs(d) < band || (floor !== null && d < band && Math.abs(cy - floor) < band)) live = all.filter((o, q) => ds[q] < rad * 1.2 + h * 2 + Math.max(o.k, o.sub ? 0 : o.w)); // only what can touch the surface here
    }
    const ox = i * B, oy = j * B, oz = k * B;
    if (!live) { const v = val < 0 ? -1e3 : 1e3; for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) F.fill(v, ox + (oy + b) * sy + (oz + c) * sz, ox + B + (oy + b) * sy + (oz + c) * sz); continue; }
    blocks.push({ ox, oy, oz, live });
    for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++)
      F[ox + a + (oy + b) * sy + (oz + c) * sz] = field(live, floor, x0 + (ox + a) * h, y0 + (oy + b) * h, z0 + (oz + c) * h);
  }
  const cIx = new Int32Array(8), cv = new Float64Array(8);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const e2 = h * 0.35, g = [0, 0, 0];
  const grad = (live, x, y, z) => { // tetrahedron gradient
    const a = field(live, floor, x + e2, y - e2, z - e2), b = field(live, floor, x - e2, y - e2, z + e2), c = field(live, floor, x - e2, y + e2, z - e2), d = field(live, floor, x + e2, y + e2, z + e2);
    g[0] = (a - b - c + d) / (4 * e2); g[1] = (-a - b + c + d) / (4 * e2); g[2] = (-a + b - c + d) / (4 * e2); return (a + b + c + d) / 4;
  };
  for (const bl of blocks) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
    const X = bl.ox + a, Y = bl.oy + b, Z = bl.oz + c; if (X + 1 >= nx || Y + 1 >= ny || Z + 1 >= nz) continue;
    const id = X + Y * sy + Z * sz; let mask = 0;
    for (let q = 0; q < 8; q++) { cIx[q] = id + (q & 1) + ((q >> 1) & 1) * sy + (q >> 2) * sz; cv[q] = F[cIx[q]]; if (cv[q] < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    const mx = x0 + (X + 0.5) * h, my = y0 + (Y + 0.5) * h, mz = z0 + (Z + 0.5) * h;
    if (region && Math.hypot(mx - region.c[0], my - region.c[1], mz - region.c[2]) > region.r) continue;
    let skip = false; for (const H of holes) if (Math.hypot(mx - H.c[0], my - H.c[1], mz - H.c[2]) < H.r - 2.6 * h) { skip = true; break; } if (skip) continue;
    let n = 0, vx = 0, vy = 0, vz = 0;
    for (const [p, q] of E) if ((cv[p] < 0) !== (cv[q] < 0)) {
      const t = cv[p] / (cv[p] - cv[q]); n++;
      vx += (p & 1) + t * ((q & 1) - (p & 1)); vy += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1)); vz += (p >> 2) + t * ((q >> 2) - (p >> 2));
    }
    vx = x0 + (X + vx / n) * h; vy = y0 + (Y + vy / n) * h; vz = z0 + (Z + vz / n) * h;
    for (let it = 0; it < 2; it++) { // slide onto the true surface (second step reuses the slope)
      const d = it ? field(bl.live, floor, vx, vy, vz) : grad(bl.live, vx, vy, vz), l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]; if (l2 < 0.05) break;
      const s = clamp(d / l2, -h * 0.45, h * 0.45); vx -= g[0] * s; vy -= g[1] * s; vz -= g[2] * s;
    }
    grad(bl.live, vx, vy, vz); const L = Math.hypot(g[0], g[1], g[2]) || 1;
    cellV[id] = out.vert(vx, vy, vz, g[0] / L, g[1] / L, g[2] / L, bl.live, h);
  }
  const P = out.pos;
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { const t = b; b = d; d = t; }
    const D = (i, j) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2;
    if (D(a, c) <= D(b, d)) out.idx.push(a, b, c, a, c, d); else out.idx.push(b, c, d, b, d, a);
  };
  for (const bl of blocks) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
    const X = bl.ox + a, Y = bl.oy + b, Z = bl.oz + c; if (!X || !Y || !Z || X + 1 >= nx || Y + 1 >= ny || Z + 1 >= nz) continue;
    const id = X + Y * sy + Z * sz, s = F[id] < 0;
    if (s !== F[id + 1] < 0) quad(cellV[id - sy - sz], cellV[id - sz], cellV[id], cellV[id - sy], !s);
    if (s !== F[id + sy] < 0) quad(cellV[id - 1 - sz], cellV[id - 1], cellV[id], cellV[id - sz], !s);
    if (s !== F[id + sz] < 0) quad(cellV[id - 1 - sy], cellV[id - sy], cellV[id], cellV[id - 1], !s);
  }
}

// ---------------------------------------------------------------- sculpt
/* spec: { bones, prims, res, floor?, lod?:[{c,r,res}], parts?:{name:{res}}, paint?(v), sheets?:[...], bits?:[...] }
   prims may carry part:'jaw' (own watertight mesh), sx (side squash), u (0 tail .. 1 head, number or [at a, at b]), w (skin falloff m).
   sheets: { nu, nv, at(u,v,out{x,y,z,color,mark,body,skin:[[bone,w]..]}), kind: 1 membrane | 0.5 feather | 0 plain skin tube }
   bits: { a, b, r, bone, color, bend?:[x,y,z], round?, u? } claws and nails. */
export function sculpt(spec) {
  const boneIx = {}; spec.bones.forEach((b, i) => { boneIx[b.name] = i; });
  const nb = spec.bones.length, bw = new Float64Array(nb);
  const pos = [], nor = [], col = [], mark = [], body = [], aux = [], sI = [], sW = [], idx = [];
  let part = 'main';
  const v = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, r: 0, g: 0, b: 0, mark: 0, u: 0, ao: 1, bone: '', part };
  const pushSkin = () => {
    const top = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < nb; i++) { const w = bw[i]; if (w <= top[4][1]) continue; let q = 4; while (q > 0 && top[q - 1][1] < w) { top[q] = top[q - 1]; q--; } top[q] = [i, w]; }
    let s = 0; const cut = top[4][1]; for (let q = 0; q < 4; q++) s += top[q][1] -= cut;
    if (s <= 0) { top[0][1] = 1; s = 1; }
    for (let q = 0; q < 4; q++) { sI.push(top[q][0]); sW.push(top[q][1] / s); }
    return top[0][0];
  };
  const out = { pos, idx, vert(x, y, z, nx, ny, nz, live, h) {
    bw.fill(0); let dm = 1e9; const ds = live.map((o) => { if (o.sub) return 1e9; const d = primD(o, x, y, z); if (d < dm) dm = d; return d; });
    let W = 0, r = 0, g = 0, b = 0, mk = 0, u = 0;
    for (let i = 0; i < live.length; i++) {
      const o = live[i]; if (o.sub) continue; const t = 1 - (ds[i] - dm) / o.w; if (t <= 0) continue; const w = t * t;
      if (w > bw[o.bone]) bw[o.bone] = w;
      const f = o.t === ELL ? 0 : clamp(((x - o.ax) * o.bx + (y - o.ay) * o.by + (z - o.az) * o.bz) * o.il2, 0, 1), c = o.col, wc = w * w;
      W += wc; r += c[0] * wc; g += c[1] * wc; b += c[2] * wc; mk += o.mark * wc; u += (o.u0 + (o.u1 - o.u0) * f) * wc;
    }
    let ao = 0; for (let q = 1; q <= 2; q++) { const e = (q === 1 ? 0.4 : 1.4) * (spec.ao ?? 0.12); ao += Math.max(0, e - field(live, null, x + nx * e, y + ny * e, z + nz * e)) / e * 0.8; }
    v.x = x; v.y = y; v.z = z; v.nx = nx; v.ny = ny; v.nz = nz; v.r = r / W; v.g = g / W; v.b = b / W; v.mark = mk / W; v.u = u / W; v.ao = clamp(1 - ao * 0.55, 0.25, 1); v.part = part;
    v.bone = spec.bones[pushSkin()].name;
    if (spec.paint) spec.paint(v);
    pos.push(x, y, z); nor.push(nx, ny, nz); col.push(v.r, v.g, v.b); mark.push(clamp(v.mark, 0, 1)); body.push(v.u); aux.push(0, 0, 0, v.ao);
    return pos.length / 3 - 1;
  } };
  const groups = {}; for (const p of spec.prims) (groups[p.part || 'main'] ||= []).push(p);
  for (const name in groups) {
    part = name; const list = compile(groups[name], boneIx), main = name === 'main', fl = main ? spec.floor ?? null : null;
    const lod = main ? spec.lod || [] : [];
    polygonise(list, fl, spec.parts?.[name]?.res || spec.res, null, lod, out);
    lod.forEach((L) => polygonise(list, fl, L.res, L, [], out));
  }
  for (const s of spec.sheets || []) {
    const base = pos.length / 3, o = { x: 0, y: 0, z: 0, color: null, mark: 0, body: 0, skin: null }, q = [];
    for (let j = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++) {
      const U = i / s.nu, V = j / s.nv, e = 1e-3; s.at(U, V, o); const P = [o.x, o.y, o.z], c = o.color ? o.color.slice() : [0, 0, 0], bd = o.body; let mk = o.mark;
      bw.fill(0); for (const [n, w] of o.skin) bw[boneIx[n]] += Math.max(0, w); pushSkin();
      const sk = sI[sI.length - 4];
      const du = U > 0.5 ? -e : e, dv = V > 0.5 ? -e : e;
      s.at(U + du, V, o); const a = [(o.x - P[0]) / du, (o.y - P[1]) / du, (o.z - P[2]) / du]; s.at(U, V + dv, o); const b = [(o.x - P[0]) / dv, (o.y - P[1]) / dv, (o.z - P[2]) / dv];
      let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const L = Math.hypot(...n); n = L > 1e-9 ? n.map((t) => t / L) : [0, 0, 0]; q.push(L > 1e-9);
      if (s.paint) { v.x = P[0]; v.y = P[1]; v.z = P[2]; v.nx = n[0]; v.ny = n[1]; v.nz = n[2]; v.u = bd; v.part = 'main'; v.bone = spec.bones[sk].name; v.mark = 0; spec.paint(v); c[0] = v.r; c[1] = v.g; c[2] = v.b; mk = clamp(v.mark, 0, 1); }
      pos.push(...P); nor.push(...n); col.push(...c); mark.push(mk); body.push(bd); aux.push(s.kind, U, V, 1);
    }
    q.forEach((ok, i) => { // collapsed tips borrow a neighbour's normal
      if (ok) return; const i0 = i % (s.nu + 1), j0 = (i / (s.nu + 1)) | 0, n = base + (j0 * (s.nu + 1)) + clamp(i0 + (i0 ? -1 : 1), 0, s.nu);
      for (let c = 0; c < 3; c++) nor[(base + i) * 3 + c] = nor[n * 3 + c] || (c === 1 ? 1 : 0);
    });
    for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const a = base + j * (s.nu + 1) + i, c = a + s.nu + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
  }
  for (const b of spec.bits || []) {
    const S = b.sides || 6, R = b.rings || 4, base = pos.length / 3, d = b.b.map((t, i) => t - b.a[i]), L = Math.hypot(...d), dn = d.map((t) => t / L), bend = b.bend || [0, 0, 0];
    let s = Math.abs(dn[1]) < 0.9 ? [dn[2], 0, -dn[0]] : [1, 0, 0]; const sl = Math.hypot(...s); s = s.map((t) => t / sl);
    const e = [dn[1] * s[2] - dn[2] * s[1], dn[2] * s[0] - dn[0] * s[2], dn[0] * s[1] - dn[1] * s[0]];
    for (let j = 0; j <= R; j++) { const t = j / R, r = b.r * (b.round ? Math.sqrt(Math.max(0, 1 - t * t)) : (1 - t) ** 0.75), f = t * t;
      for (let i = 0; i < S; i++) { const A = i / S * Math.PI * 2, ca = Math.cos(A), sa = Math.sin(A), n = [0, 1, 2].map((c) => s[c] * ca + e[c] * sa * (b.flat ?? 1) + dn[c] * (b.round ? t : 0.25));
        const nl = Math.hypot(...n), k = 0.75 + 0.25 * t;
        for (let c = 0; c < 3; c++) { pos.push(b.a[c] + d[c] * t + bend[c] * f + (s[c] * ca + e[c] * sa * (b.flat ?? 1)) * r); nor.push(n[c] / nl); col.push(b.color[c] * k); }
        mark.push(0); body.push(b.u ?? 0.5); aux.push(0, 0, 0, 1); sI.push(boneIx[b.bone], 0, 0, 0); sW.push(1, 0, 0, 0); } }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * S + i, c = base + j * S + (i + 1) % S; idx.push(a, c, a + S); if (j < R - 1) idx.push(c, c + S, a + S); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geometry.setAttribute('mark', new THREE.Float32BufferAttribute(mark, 1));
  geometry.setAttribute('body', new THREE.Float32BufferAttribute(body, 1)); geometry.setAttribute('skAux', new THREE.Float32BufferAttribute(aux, 4));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sI, 4)); geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  geometry.setIndex(idx); geometry.computeBoundingSphere(); geometry.computeBoundingBox();
  return { geometry, bones: spec.bones };
}

// ---------------------------------------------------------------- skin material
let pebble = null;
function pebbleTex() { // tileable pebbled hide: RG = slope, B = height, A = broad mottling
  if (pebble) return pebble;
  const N = 256, G = 20, rnd = mulberry32(90125), px = [], H = new Float32Array(N * N), data = new Uint8Array(N * N * 4);
  for (let i = 0; i < G * G; i++) px.push(rnd() * 0.8 + 0.1, rnd() * 0.8 + 0.1, 0.75 + rnd() * 0.5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = x / N * G, gy = y / N * G, ix = Math.floor(gx), iy = Math.floor(gy); let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = (((iy + j + G) % G) * G + (ix + i + G) % G) * 3, d = Math.hypot(ix + i + px[c] - gx, iy + j + px[c + 1] - gy) * px[c + 2]; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    H[y * N + x] = smooth(0, 0.42, b - a) * (0.75 + 0.25 * (1 - a));
  }
  const M = 8, lat = Array.from({ length: M * M }, rnd), nz = (x, y, f) => { const u = x * f, w = y * f, i = Math.floor(u), j = Math.floor(w), a = smooth(0, 1, u - i), b = smooth(0, 1, w - j), g = (p, q) => lat[(((q % f) + f) % f) % M * M + (((p % f) + f) % f) % M]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, w = (a) => (a + N) % N;
    data[o] = clamp(128 + (H[y * N + w(x + 1)] - H[y * N + w(x - 1)]) * 260, 0, 255); data[o + 1] = clamp(128 + (H[w(y + 1) * N + x] - H[w(y - 1) * N + x]) * 260, 0, 255);
    data[o + 2] = H[y * N + x] * 255; data[o + 3] = (nz(x / N, y / N, 4) * 0.6 + nz(x / N, y / N, 8) * 0.4) * 255; }
  pebble = new THREE.DataTexture(data, N, N); pebble.wrapS = pebble.wrapT = THREE.RepeatWrapping; pebble.minFilter = THREE.LinearMipmapLinearFilter; pebble.magFilter = THREE.LinearFilter; pebble.generateMipmaps = true; pebble.anisotropy = 4; pebble.needsUpdate = true;
  return pebble;
}
const dummyU = { uSunDir: { value: new THREE.Vector3(0.3, 0.5, 0.8).normalize() }, uSunCol: { value: new THREE.Color(3, 2.6, 2) }, uSkyHor: { value: new THREE.Color(0.5, 0.6, 0.8) }, uDusk: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 } };

export function skinMaterial(look = {}, ctx) {
  const U = { ...dummyU, ...(ctx && ctx.U) }, L = { scale: 1, bump: 1, stripes: 20, width: 0.35, spots: 0, rough: 0.72, glow: [0.2, 1, 0.9], fill: 0.2, ink: [0.05, 0.12, 0.16], sss: [1, 0.35, 0.15], ...look };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: L.rough, metalness: 0, side: L.sheets ? THREE.DoubleSide : THREE.FrontSide });
  mat.defines.SKYWARD_SKIN = 1;
  const ud = mat.userData; ud.glow = { value: 0 }; ud.pulse = { value: 0 }; ud.low = { value: 0 }; ud.tint = { value: new THREE.Color(1, 1, 1) };
  const uni = { skTex: { value: pebbleTex() }, skGlow: ud.glow, skPulse: ud.pulse, skLow: ud.low, skFill: { value: L.fill }, skTint: ud.tint, skSun: U.uSunDir, skSunC: U.uSunCol, skHor: U.uSkyHor, skDusk: U.uDusk, skNight: U.uNight, skTime: U.uTime,
    skPat: { value: new THREE.Vector4(L.stripes, L.width, L.spots, L.scale) }, skBump: { value: L.bump }, skGlowC: { value: new THREE.Color(...L.glow) }, skInk: { value: new THREE.Color(...L.ink) }, skSss: { value: new THREE.Color(...L.sss) } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float mark; attribute float body; attribute vec4 skAux;
varying highp vec3 skP; varying vec3 skN; varying vec2 skM; varying vec4 skA;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
skP = position; skN = normal; skM = vec2(mark, body); skA = skAux;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D skTex; uniform float skGlow, skPulse, skLow, skFill, skDusk, skNight, skTime, skBump; uniform vec4 skPat; uniform vec3 skTint, skSun, skSunC, skHor, skGlowC, skInk, skSss;
varying highp vec3 skP; varying vec3 skN; varying vec2 skM; varying vec4 skA;
vec3 skSlope; float skH, skMot, skMk, skRib, skCore;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 w = pow(abs(normalize(skN + 1e-4)), vec3(4.0)); w /= w.x + w.y + w.z;
  highp vec3 q = skP * skPat.w;
  bool lo = skLow > 0.5; vec4 tx = vec4(0.5), ty = tx, tz = tx; // phones on low or mid: one mottling lookup, no pebbles
  if (!lo) { tx = texture2D(skTex, q.zy); ty = texture2D(skTex, q.xz); tz = texture2D(skTex, q.xy); }
  float hide = 1.0 - step(0.25, skA.x);
  skH = dot(w, vec3(tx.b, ty.b, tz.b));
  skSlope = (vec3(0.0, tx.g - 0.5, tx.r - 0.5) * w.x + vec3(ty.r - 0.5, 0.0, ty.g - 0.5) * w.y + vec3(tz.r - 0.5, tz.g - 0.5, 0.0) * w.z) * hide;
  highp vec3 q2 = skP * skPat.w * 0.09;
  float m2;
  if (lo) { vec4 m0 = texture2D(skTex, q2.zy); skMot = m0.a; m2 = texture2D(skTex, q2.zy * 2.7 + 0.4).a; }
  else {
  skMot = dot(w, vec3(texture2D(skTex, q2.zy).a, texture2D(skTex, q2.xz).a, texture2D(skTex, q2.xy).a));
  m2 = dot(w, vec3(texture2D(skTex, q2.zy * 2.7 + 0.4).a, texture2D(skTex, q2.xz * 2.7 + 0.4).a, texture2D(skTex, q2.xy * 2.7 + 0.4).a)); }
  // markings: broken bands across the body, melting into spots
  float ph = skM.y * skPat.x + (skMot - 0.5) * 1.5;
  float tri = abs(fract(ph) - 0.5) * 2.0;
  float band = smoothstep(1.0 - skPat.y - 0.12, 1.0 - skPat.y + 0.12, tri + (m2 - 0.5) * 0.5);
  float gate = smoothstep(0.08, 0.6, skM.x + (m2 - 0.5) * 0.35) * hide;
  float spot = smoothstep(0.62, 0.7, m2) * (1.0 - smoothstep(0.3, 0.7, tri));
  skMk = max(band, spot * skPat.z) * gate;
  skCore = max(smoothstep(1.0 - skPat.y, 1.0, tri + (m2 - 0.5) * 0.5), spot * skPat.z * 0.7) * gate * (0.35 + 0.95 * skH); // light seeps out between scales, hottest mid-stripe
  skRib = 0.0;
  if (skA.x > 0.75) { // wing membrane: fine fibres and glowing trailing beads
    float fib = abs(fract(skA.y * 34.0 + skA.z * 1.2) - 0.5) * 2.0;
    skRib = smoothstep(0.72, 1.0, fib) * smoothstep(0.02, 0.2, skA.z);
    diffuseColor.rgb *= 1.0 - 0.28 * skRib; diffuseColor.rgb *= 0.86 + 0.28 * m2;
    vec2 c = vec2(fract(skA.y * 17.0) - 0.5, (skA.z - 0.8 + 0.04 * sin(skA.y * 40.0)) * 7.0);
    skMk = (1.0 - smoothstep(0.1, 0.24, length(c * vec2(0.8, 1.0)))) * smoothstep(0.1, 0.25, skA.y) * smoothstep(0.98, 0.9, skA.y);
    float c2 = abs(skA.z - 0.42 - 0.1 * sin(skA.y * 5.0)) ;
    skMk = max(skMk, (1.0 - smoothstep(0.012, 0.03, c2)) * step(0.45, fract(skA.y * 17.0)) * 0.8);
    skMk *= skM.x;
  } else if (skA.x > 0.25) { // feather: shaft and barbs
    float e = abs(skA.z - 0.5) * 2.0;
    diffuseColor.rgb *= 0.82 + 0.18 * sin((skA.y * 26.0 - e * 5.0) * 3.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.8 + 0.03, 1.0 - smoothstep(0.05, 0.16, e));
    skMk = skM.x * smoothstep(0.62, 0.7, skA.y) * smoothstep(0.93, 0.86, skA.y) * smoothstep(0.75, 0.55, e);
  }
  if (hide < 0.5) skCore = skMk;
  diffuseColor.rgb *= skTint;
  diffuseColor.rgb *= mix(1.0, (0.68 + 0.42 * skH) * (0.78 + 0.44 * skMot), hide);
  diffuseColor.rgb = mix(diffuseColor.rgb, skInk, skMk * 0.75);
  diffuseColor.rgb *= mix(vec3(0.36, 0.33, 0.42), vec3(1.0), skA.w);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + 0.18 * (0.5 - skH), 0.2, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (skLow < 0.5) { // pebble slope is known in rest space; carry it to the posed surface through screen derivatives
  highp vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); highp vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); highp float det = dot(sx, r1);
  highp float hx = dot(skSlope, dFdx(skP)), hy = dot(skSlope, dFdy(skP));
  highp vec3 gr = sign(det) * (hx * r1 + hy * r2) / max(abs(det), 1e-9);
  float gl = length(gr); gr *= min(1.0, 0.8 / max(gl, 1e-4));
  normal = normalize(normal - gr * skBump);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 V = normalize(vViewPosition), Ls = normalize((viewMatrix * vec4(skSun, 0.0)).xyz), upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float nv = clamp(dot(normal, V), 0.0, 1.0), nl = dot(normal, Ls), fr = pow(1.0 - nv, 3.0);
  float back = pow(clamp(dot(-V, Ls) * 0.5 + 0.5, 0.0, 1.0), 3.0), sheet = step(0.25, skA.x);
  vec3 sun = skSunC * 0.32;
  // cool sky rim, warm sun creeping round the edges
  totalEmissiveRadiance += skHor * fr * (0.35 + 0.35 * dot(normal, upV)) * 0.55 * skA.w;
  totalEmissiveRadiance += sun * (diffuseColor.rgb * 0.6 + skSss * 0.12) * fr * back * 2.2 * skA.w * (1.0 - sheet);
  totalEmissiveRadiance += sun * diffuseColor.rgb * skSss * clamp(nl + 0.45, 0.0, 1.0) * clamp(0.55 - nl, 0.0, 1.0) * 0.45 * (1.0 - sheet);
  totalEmissiveRadiance += diffuseColor.rgb * mix(skHor, vec3(dot(skHor, vec3(0.333))), 0.5) * skFill * skA.w * (1.0 - 0.55 * skNight); // sky bounce keeps the shaded side readable
  // light through thin skin
  totalEmissiveRadiance += sun * diffuseColor.rgb * mix(vec3(1.0), skSss * 1.6, 0.55) * clamp(-nl, 0.0, 1.0) * (0.55 + 0.7 * back) * sheet * (1.0 - 0.45 * skRib);
  float on = skGlow + 0.55 * skDusk + 0.8 * skNight, dp = (skM.y - skPulse) / 0.075;
  float pul = exp(-dp * dp) * smoothstep(0.0, 0.04, skPulse) * smoothstep(1.0, 0.96, skPulse);
  float br = 0.85 + 0.15 * sin(skTime * 1.3 - skM.y * 14.0);
  totalEmissiveRadiance += skGlowC * (skCore * (on * br * 1.7 + pul * 4.0) + skMk * on * 0.12);
  totalEmissiveRadiance += skGlowC * diffuseColor.rgb * pul * 0.9;
}`);
  };
  mat.customProgramCacheKey = () => 'skyward-skin';
  mat.fog = false;
  return atmos(mat) || mat;
}

// ---------------------------------------------------------------- eyes: ball + lids in one small mesh
function buildEyes(e, ctx) {
  const U = { ...dummyU, ...(ctx && ctx.U) }, pos = [], nor = [], col = [], idx = [], lids = [], matte = [], v = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((t) => t / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (const s of [1, -1]) {
    const c = [e.pos[0] * s, e.pos[1], e.pos[2]], f = nrm([e.dir[0] * s, e.dir[1], e.dir[2]]), hi = nrm(X([0, 1, 0], f)), up = X(f, hi), glint = nrm([f[0] + up[0] * 0.42 + s * hi[0] * -0.3, f[1] + up[1] * 0.42, f[2] + up[2] * 0.42 + 0.18]);
    const N = 18, M = 12, base = pos.length / 3; // polar grid around the gaze axis, dense at the iris
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
      const th = (j / M) ** 1.25 * 1.9 , A = i / N * Math.PI * 2, d = [0, 1, 2].map((q) => f[q] * Math.cos(th) + (hi[q] * Math.cos(A) + up[q] * Math.sin(A)) * Math.sin(th));
      pos.push(...c.map((t, q) => t + d[q] * e.r)); nor.push(...d);
      let k = th < 0.42 ? [0.004, 0.004, 0.006] : th < 0.95 ? e.iris.map((t) => t * (0.55 + 0.9 * smooth(0.42, 0.9, th)) * (1 - 0.35 * Math.sin(A))) : [0.015, 0.012, 0.012];
      if (v(d, glint) > 0.968) k = [2.6, 2.6, 2.5];
      col.push(...k); matte.push(0);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = base + j * N + i, b = base + j * N + (i + 1) % N; idx.push(a, b + N, b, a, a + N, b + N); }
    for (const top of [1, 0]) { // lids: bands of a slightly bigger sphere, hinged along `hi`
      const b0 = pos.length / 3, P = 10, Q = 5; lids.push({ b0, P, Q, c, f, up, hi, top });
      for (let j = 0; j <= Q; j++) for (let i = 0; i <= P; i++) { pos.push(0, 0, 0); nor.push(0, 1, 0); const k = j === Q ? 0.35 : 1; col.push(...e.lid.map((t) => t * k)); matte.push(1); }
      for (let j = 0; j < Q; j++) for (let i = 0; i < P; i++) { const a = b0 + j * (P + 1) + i; if (top) idx.push(a, a + P + 2, a + 1, a, a + P + 1, a + P + 2); else idx.push(a, a + 1, a + P + 2, a, a + P + 2, a + P + 1); }
    }
  }
  const g = new THREE.BufferGeometry(), pa = new THREE.Float32BufferAttribute(pos, 3), na = new THREE.Float32BufferAttribute(nor, 3);
  g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('matte', new THREE.Float32BufferAttribute(matte, 1)); g.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, side: THREE.DoubleSide }); mat.defines.SKYWARD_EYE = 1; mat.fog = false;
  mat.onBeforeCompile = (s) => { s.uniforms.skNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float matte; varying float skMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nskMat = matte;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float skNight; varying float skMat;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, skMat);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.06 + 0.5 * skNight, 0.0, skMat);'); };
  mat.customProgramCacheKey = () => 'skyward-eye';
  let last = -1;
  const blink = (t) => {
    t = clamp(t, 0, 1); if (Math.abs(t - last) < 0.004) return; last = t;
    for (const L of lids) { const R = e.r * (L.top ? 1.09 : 1.07), from = L.top ? -0.75 : Math.PI + 0.6, open = L.top ? e.lidOpen ?? 0.62 : 2.62, shut = L.top ? 2.0 : 1.95, end = open + (shut - open) * t;
      for (let j = 0; j <= L.Q; j++) for (let i = 0; i <= L.P; i++) { const a = (i / L.P - 0.5) * 3.1, ph = from + (end - from) * j / L.Q, ca = Math.cos(a), sa = Math.sin(a), q = L.b0 + j * (L.P + 1) + i;
        const w = [0, 1, 2].map((c) => ca * (L.up[c] * Math.cos(ph) + L.f[c] * Math.sin(ph)) + sa * L.hi[c]);
        pa.setXYZ(q, L.c[0] + w[0] * R, L.c[1] + w[1] * R, L.c[2] + w[2] * R); na.setXYZ(q, w[0], w[1], w[2]); } }
    pa.needsUpdate = na.needsUpdate = true;
  };
  blink(0); g.computeBoundingSphere();
  return { mesh: new THREE.Mesh(g, atmos(mat) || mat), blink };
}

// ---------------------------------------------------------------- creature
const cache = new WeakMap();
export function makeCreature(shape, ctx, opts = {}) {
  let sc = cache.get(shape); // herd shares one geometry
  if (!sc) { // full and light mesh live in the same buffers, so a mesh can switch (and cast its shadow) by index alone
    sc = sculpt(shape); const lo = sculpt({ ...shape, res: shape.res * 2.1, lod: [], parts: Object.fromEntries(Object.entries(shape.parts || {}).map(([k, p]) => [k, { ...p, res: (p.res || shape.res) * 1.8 }])) }).geometry;
    const g = sc.geometry, n = g.attributes.position.count, full = new THREE.BufferGeometry(), light = new THREE.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k], b = lo.attributes[k], d = new a.array.constructor(a.array.length + b.array.length); d.set(a.array); d.set(b.array, a.array.length); const at2 = new THREE.BufferAttribute(d, a.itemSize); full.setAttribute(k, at2); light.setAttribute(k, at2); }
    full.setIndex(g.index); light.setIndex(Array.from(lo.index.array, (i) => i + n)); full.boundingSphere = light.boundingSphere = g.boundingSphere; full.boundingBox = light.boundingBox = g.boundingBox;
    sc = { geometry: full, light, bones: sc.bones }; cache.set(shape, sc);
  }
  const root = new THREE.Group(), bones = {}, list = [], at = {};
  for (const b of sc.bones) {
    const o = new THREE.Bone(); o.name = b.name; at[b.name] = b.pos; bones[b.name] = o; list.push(o);
    const p = b.parent ? at[b.parent] : [0, 0, 0]; o.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]);
    (b.parent ? bones[b.parent] : root).add(o);
  }
  root.updateMatrixWorld(true);
  const mat = skinMaterial(shape.look, ctx); if (opts.tint) mat.userData.tint.value.set(opts.tint);
  const mesh = new THREE.SkinnedMesh(sc.geometry, mat); mesh.name = shape.name || 'creature'; mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh); mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());
  mesh.boundingSphere = sc.geometry.boundingSphere.clone(); mesh.boundingSphere.radius *= 1.3; // roomy: poses never pop out, no per-vertex recompute
  let keep = null; const tIx = sc.light.index;
  mesh.onBeforeShadow = (r, o, c, s, geo) => { keep = geo.index; geo.setIndex(tIx); }; mesh.onAfterShadow = (r, o, c, s, geo) => { geo.setIndex(keep); };
  let back = null; mesh.onBeforeRender = (r, s, cam, geo) => { if (cam !== ctx.camera && ctx.tier < 3) { back = geo.index; geo.setIndex(tIx); } }; mesh.onAfterRender = (r, s, cam, geo) => { if (back) { geo.setIndex(back); back = null; } }; // the small lake mirror gets the light twin
  const eyes = buildEyes(shape.eye, ctx); bones.head.add(eyes.mesh);
  return { root, mesh, bones, mat, height: shape.height, blink: eyes.blink, setLight(on, eyesOn = !on) { const g = on ? sc.light : sc.geometry; if (mesh.geometry !== g) mesh.geometry = g; eyes.mesh.visible = eyesOn; }, eyes: eyes.mesh, eyePos: shape.eye.pos,
    dispose() { root.removeFromParent(); mat.dispose(); eyes.mesh.geometry.dispose(); eyes.mesh.material.dispose(); mesh.skeleton.dispose(); } };
}
