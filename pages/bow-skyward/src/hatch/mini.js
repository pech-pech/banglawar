// Skyward HATCH mode: the mini dinosaur (maker MINI). The egg's kind as a living baby beside the archer, then a glow orb in the weapon.
// createMini(ctx, bodies) -> { group, update(rdt), show(kind, look), dismiss(), toGlow(), hide() }
// Everything runs on hand time. The body is borrowed from BODY (take/give): it is given back the moment the baby is gone from sight.
import * as THREE from '../../vendor/three.module.js';
import { ISLANDS, groundY, mulberry32, clamp, lerp, smooth } from '../layout.js';
import { STRIDE } from '../fly/flypose.js';
import { ART } from './rules.js';

// size = metres from the lowest to the highest point of the standing body (flyer: on its folded wings), head and neck = baby proportions
const BABY = {
  longneck: { size: 1.25, head: 1.75, neck: 0.62, call: 'song' },
  runner: { size: 0.95, head: 1.35, neck: 0.85, call: 'trill' },
  flyer: { size: 0.9, head: 1.45, neck: 0.85, call: 'caw' },
  horn: { size: 0.86, head: 1.3, neck: 0.95, chin: 0.14, call: 'bellow' },
  plate: { size: 0.95, head: 1.6, neck: 0.95, chin: 0.42, call: 'rumble' },
  rex: { size: 0.94, head: 1.3, neck: 0.9, call: 'roar' },
  raptor: { size: 0.9, head: 1.35, neck: 0.88, call: 'screech' },
  spino: { size: 1.0, head: 1.35, neck: 0.85, call: 'hiss' },
};
const TRICKS = ['cam', 'archer', 'hop', 'tilt', 'sniff', 'wiggle', 'spin', 'cry'];
const DUR = { cam: 2.2, archer: 2.0, hop: 1.1, tilt: 1.8, sniff: 2.0, wiggle: 1.2, spin: 1.3, cry: 1.4 };
const MELT = 0.13, FLY = 0.22, BYE = 0.35, SPARKS = 40;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);

function dot(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of stops) r.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// the bit of eggshell the baby wears out of the egg: a jagged cup in the shell's base colour with the mark colour in dabs
function shellCap() {
  const SEG = 18, RING = 5, pos = [], col = [], idx = [];
  for (let r = 0; r <= RING; r++) for (let s = 0; s <= SEG; s++) {
    const u = (s % SEG) / SEG * Math.PI * 2, tooth = (s % 2 ? 0.28 : -0.12);
    const v = (r / RING) * (Math.PI * 0.46 + (r === RING ? tooth : 0));
    pos.push(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
    col.push(0, 0, 0);
  }
  for (let r = 0; r < RING; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s, b = a + SEG + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.paint = (base, mark) => {
    const c = g.attributes.color;
    for (let r = 0; r <= RING; r++) for (let s = 0; s <= SEG; s++) {
      const m = (r === 2 || r === 3) && (s % SEG) % 6 < 2;
      const k = m ? mark : base; c.setXYZ(r * (SEG + 1) + s, k.r, k.g, k.b);
    }
    c.needsUpdate = true;
  };
  return g;
}

export function createMini(ctx, bodies) {
  const group = new THREE.Group(); group.name = 'hatch-mini';
  const rnd = mulberry32(((ctx.seed | 0) ^ 0x6d17) >>> 0);

  /* ---- glow, sparks, contact shadow, shell cap */
  const soft = dot([[0, 1], [0.25, 0.7], [0.6, 0.2], [1, 0]]), hard = dot([[0, 1], [0.45, 0.95], [0.7, 0.25], [1, 0]]);
  const sprite = (map, blending, order) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending, fog: false, toneMapped: false }));
    s.renderOrder = order; s.visible = false; group.add(s); return s;
  };
  const halo = sprite(soft, THREE.NormalBlending, 7), core = sprite(soft, THREE.AdditiveBlending, 8);
  const sPos = new Float32Array(SPARKS * 3).fill(-999), sCol = new Float32Array(SPARKS * 4), sVel = new Float32Array(SPARKS * 3), sLife = new Float32Array(SPARKS);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage));
  sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 4).setUsage(THREE.DynamicDrawUsage));
  const sparks = new THREE.Points(sGeo, new THREE.PointsMaterial({ map: hard, size: 0.09, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sparks.frustumCulled = false; sparks.visible = false; sparks.renderOrder = 8; group.add(sparks);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: soft, color: 0x141230, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  shade.renderOrder = 3; shade.visible = false; group.add(shade);
  const capGeo = shellCap(), cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: 0x000000 }));
  cap.visible = false; cap.castShadow = true;

  const col = new THREE.Color(), pale = new THREE.Color(), cBase = new THREE.Color(), cMark = new THREE.Color();
  const pos = new THREE.Vector3(), mid = new THREE.Vector3(), from = new THREE.Vector3(), ctrl = new THREE.Vector3(), orb = new THREE.Vector3();
  const wp = new THREE.Vector3(), v = new THREE.Vector3(), camP = new THREE.Vector3(), q = new THREE.Quaternion(), capV = new THREE.Vector3(), capS = new THREE.Vector3();
  const opts = { walk: 0, phase: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0, ground: true };
  const call = { who: '', kind: '', call: '', pos: new THREE.Vector3(), big: false, water: false };

  let body = null, baby = BABY.raptor, mode = 'off', t = 0, scale = 1, long = 1, tall = 0.6;
  let yaw = 0, phase = 0, walk = 0, trick = '', tt = 0, ti = 0, next = 3, cry = 9, sparkI = 0, emit = 0, alpha = 0, flown = false, capState = 0, capT = 0;

  /* ---- sparks */
  function spark(at, spread, speed, up, life) {
    const i = (sparkI = (sparkI + 1) % SPARKS), a = rnd() * Math.PI * 2, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y);
    const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    sPos[i * 3] = at.x + dx * spread; sPos[i * 3 + 1] = at.y + y * spread; sPos[i * 3 + 2] = at.z + dz * spread;
    sVel[i * 3] = dx * speed; sVel[i * 3 + 1] = y * speed + up; sVel[i * 3 + 2] = dz * speed;
    sLife[i] = life * (0.6 + 0.4 * rnd());
    const c = i % 3 ? col : pale; sCol[i * 4] = c.r; sCol[i * 4 + 1] = c.g; sCol[i * 4 + 2] = c.b;
    sparks.visible = true;
  }
  const burst = (at, n, spread, speed, up, life) => { for (let i = 0; i < n; i++) spark(at, spread, speed, up, life); };
  function stepSparks(dt) {
    if (!sparks.visible) return;
    let live = 0;
    for (let i = 0; i < SPARKS; i++) {
      if (sLife[i] <= 0) { sCol[i * 4 + 3] = 0; continue; }
      sLife[i] -= dt; live++;
      for (let k = 0; k < 3; k++) { sPos[i * 3 + k] += sVel[i * 3 + k] * dt; sVel[i * 3 + k] *= 1 - Math.min(1, 3 * dt); }
      sCol[i * 4 + 3] = clamp(sLife[i] * 3, 0, 1);
    }
    sGeo.attributes.position.needsUpdate = sGeo.attributes.color.needsUpdate = true;
    if (!live) sparks.visible = false;
  }

  function glowAt(p, size, a) {
    halo.position.copy(p); core.position.copy(p);
    halo.scale.setScalar(size); core.scale.setScalar(size * 0.42);
    halo.material.opacity = 0.9 * a; core.material.opacity = a;
    halo.visible = core.visible = a > 0.01;
  }
  const glowOff = () => { halo.visible = core.visible = false; alpha = 0; halo.material.depthTest = core.material.depthTest = true; };

  /* ---- where the weapon shines: a thrown weapon near its head, the bow on its upper limb, else the muzzle */
  // admin default: archer.js has no "weapon position", so its own meshes are read. Its bones are flat children of the root; the 20th is high on the upper bow limb.
  let bowRoot = null, bow = null;
  function weaponPos(out) {
    const root = ctx.api.archer?.root, kids = root?.children;
    if (kids) for (let i = 0; i < kids.length; i++) {
      const o = kids[i];
      if (!o.isMesh || o.isSkinnedMesh || !o.visible || o.name === 'nocked') continue;
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!g.boundingBox) g.computeBoundingBox();
      const rad = g.boundingSphere.radius;
      if (rad < 0.12 || rad > 2.5 || o.scale.x < 0.5) continue;
      o.updateWorldMatrix(true, false);
      out.copy(g.boundingSphere.center); out.y = lerp(out.y, g.boundingBox.max.y, 0.7);
      return out.applyMatrix4(o.matrixWorld);
    }
    if (kids && root !== bowRoot) { bowRoot = root; bow = kids.filter((o) => o.isBone)[19] || null; }
    if (bow && bow.scale.x > 0.5) { bow.updateWorldMatrix(true, false); return out.setFromMatrixPosition(bow.matrixWorld); }
    if (ctx.api.archer?.muzzle) return ctx.api.archer.muzzle(out);
    const s = ISLANDS[ctx.station || 0].station; return out.set(s.x, (groundY(s.x, s.z) ?? 0) + 1.4, s.z);
  }
  // in the hand the glow shines through: the archer's back must not hide it
  const onTop = (b) => { halo.material.depthTest = core.material.depthTest = !b; };
  // a little toward the camera, so the body or the bow does not cut the glow
  const toCam = (p, d) => { camP.copy(ctx.camera.position).sub(p); return p.addScaledVector(camP.normalize(), d); };

  /* ---- the body */
  function say() {
    call.who = body.kind + '-mini'; call.kind = body.kind; call.call = ART?.[body.kind]?.call || baby.call; call.pos.copy(pos);
    ctx.bus?.emit('dinocall', call);
    cry = 0;
  }
  const bones = () => body.c.bones;
  function proportions(head, neck) {
    const B = bones();
    if (B.neck1) B.neck1.scale.setScalar(neck);
    if (B.head) B.head.scale.setScalar(head / neck);
  }
  function release() { // give the body back exactly as it came
    if (!body) return;
    if (cap.parent) cap.removeFromParent();
    cap.visible = false; capState = 0; shade.visible = false;
    if (!body.lost) {
      proportions(1, 1);
      body.holder.rotation.z = 0;
      bodies.give(body); // BODY resets glow, paint and place
    }
    body = null;
  }

  function measure() { // BODY keeps the feet at the holder's origin, so only the size is ours
    const g = body.c.mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, flyer = body.kind === 'flyer';
    scale = baby.size * (ctx.tw?.('hatchMini') ?? 0.7) / Math.max(0.1, flyer ? body.height : b.max.y - b.min.y);
    long = flyer ? 3 * scale : (b.max.z - b.min.z) * scale;
    tall = (flyer ? body.height : b.max.y - b.min.y) * scale;
  }

  function wearCap() {
    const B = bones(), e = body.c.eyePos;
    if (!B.head || !e) return;
    const art = ART?.[body.kind] || {};
    capGeo.userData.paint(cBase.set(art.base || '#d9c9a0'), cMark.set(art.mark || '#5a4020'));
    cap.material.emissive.copy(cBase).multiplyScalar(0.18);
    const r = Math.max(Math.abs(e[0]) * 2.5, body.c.height * 0.055) * (body.kind === 'flyer' ? 0.75 : 1);
    cap.scale.setScalar(r); cap.position.set(0, e[1] + r * 0.34, e[2] * 0.35); cap.rotation.set(-0.22, 0, 0.26);
    B.head.add(cap); cap.visible = true; capState = 1; capT = 0;
  }
  function dropCap() {
    if (capState !== 1) return;
    cap.updateWorldMatrix(true, false); cap.matrixWorld.decompose(cap.position, cap.quaternion, capS); cap.scale.copy(capS);
    group.add(cap); capState = 2; capT = 0;
    capV.set(Math.cos(yaw) * 0.7, 1.5, -Math.sin(yaw) * 0.7);
  }
  function stepCap(dt) {
    if (capState !== 2) return;
    capT += dt;
    capV.y -= 6 * dt; cap.position.addScaledVector(capV, dt);
    const floor = (groundY(cap.position.x, cap.position.z) ?? pos.y) + capS.y * 0.55;
    if (cap.position.y < floor) { cap.position.y = floor; capV.set(0, 0, 0); } else { cap.rotation.z += 7 * dt; cap.rotation.x += 3 * dt; }
    if (capT > 1.1) cap.scale.copy(capS).multiplyScalar(Math.max(0.001, 1 - (capT - 1.1) / 0.4));
    if (capT > 1.5) { cap.visible = false; capState = 0; cap.removeFromParent(); }
  }

  /* ---- place: the spot on the ground, never inside the archer */
  function target(out) {
    out.copy(ctx.hatch?.spot || pos);
    const s = ISLANDS[ctx.station || 0].station, dx = out.x - s.x, dz = out.z - s.z, d = Math.hypot(dx, dz) || 1e-3, keep = 0.8 + Math.min(0.5, long * 0.35);
    if (d < keep) { out.x = s.x + dx / d * keep; out.z = s.z + dz / d * keep; }
    out.y = groundY(out.x, out.z) ?? out.y;
    return out;
  }
  const yawTo = (x, z) => Math.atan2(x - pos.x, z - pos.z);
  const camYaw = () => yawTo(ctx.camera.position.x, ctx.camera.position.z);
  const archYaw = () => { const s = ISLANDS[ctx.station || 0].station; return yawTo(s.x, s.z); };
  const restYaw = () => { const c = camYaw(); return c + (wrap(archYaw() - c) > 0 ? 1.15 : -1.15); }; // three quarters: face and silhouette

  function lookAt(x, y, z, faceYaw, k, dt) {
    const dy = y - (pos.y + tall * 0.7), d = Math.hypot(x - pos.x, z - pos.z);
    opts.look.yaw = damp(opts.look.yaw, clamp(wrap(yawTo(x, z) - faceYaw), -1.2, 1.2), k, dt);
    opts.look.pitch = damp(opts.look.pitch, clamp(-Math.atan2(dy, d), -0.55, 0.5), k, dt);
  }

  // one frame of the living baby; lift, sx/sy (squash and stretch), turn and roll come from what it is doing
  function live(dt, lift, sx, sy, turn, roll, k, tilt) {
    cry += dt;
    opts.walk = walk;
    if (walk > 0.02) phase += dt * walk * 1.5 / Math.max(0.05, (STRIDE[body.kind] || 1) * scale);
    opts.phase = phase; opts.roar = bump(cry, 0, 0.8);
    body.animate(dt, opts);
    proportions(baby.head, baby.neck);
    if (baby.chin && bones().neck1) bones().neck1.rotateX(-baby.chin); // the low-headed ones lift their face to you
    if (tilt && bones().head) bones().head.rotateZ(tilt);
    const s = scale * k;
    body.place(pos.x, pos.y + lift, pos.z, yaw + turn, s);
    body.holder.scale.x *= sx; body.holder.scale.y *= sy; body.holder.scale.z *= sx;
    body.holder.rotation.z = roll;
    body.holder.visible = true;
    shade.position.set(pos.x, pos.y + 0.025, pos.z);
    const w = Math.min(1.25, long * 0.8 + 0.25) * k * (1 - clamp(lift, 0, 0.6) * 0.6);
    shade.rotation.y = yaw + turn; shade.scale.set(w * 0.75, 1, w); shade.visible = true;
    mid.set(pos.x, pos.y + lift + tall * 0.45 * k, pos.z);
  }

  function born(dt) {
    const calm = ctx.reduced ? 0.4 : 1;
    target(v); pos.lerp(v, 1 - Math.exp(-6 * dt));
    const p = clamp(t / 0.62, 0, 1), grow = p < 1 ? 0.3 + 0.7 * (1 + 2.6 * (p - 1) ** 3 + 1.6 * (p - 1) ** 2) : 1;
    const lift = (bump(t, 0, 0.62) * 0.5 + bump(t, 2.55, 2.95) * 0.22) * calm;
    const stretch = bump(t, 0.02, 0.4) * 0.3 - bump(t, 0.6, 0.86) * 0.24 + bump(t, 0.86, 1.05) * 0.09 - bump(t, 2.95, 3.12) * 0.14;
    const sh = t > 0.95 && t < 1.55 ? (1 - (t - 0.95) / 0.6) * calm : 0;
    if (t > 1.05 && capState === 1) dropCap();
    const atArcher = t > 1.55 && t < 2.45, want = t < 1.55 ? camYaw() + 0.35 : atArcher ? lerp(restYaw(), archYaw(), 0.45) : restYaw();
    yaw += wrap(want - yaw) * (1 - Math.exp(-7 * dt));
    if (atArcher) { const s = ISLANDS[ctx.station || 0].station; lookAt(s.x, pos.y + 1.5, s.z, yaw, 8, dt); }
    else lookAt(ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z, yaw, 8, dt);
    walk = 0;
    live(dt, lift, 1 - stretch * 0.6, 1 + stretch, Math.sin(t * 34) * 0.3 * sh, Math.sin(t * 34 + 1.6) * 0.17 * sh, grow, bump(t, 2.6, 3.6) * 0.3);
    if (t >= 0.62 && t - dt < 0.62) burst(pos, 8, 0.25, 0.9, 0.5, 0.5);
    if (t >= 2.55 && t - dt < 2.55) say();
    if (t > 3.6) { mode = 'idle'; trick = ''; next = 0.9; }
  }

  function idle(dt) {
    const calm = ctx.reduced ? 0.4 : 1;
    target(v);
    const dx = v.x - pos.x, dz = v.z - pos.z, d = Math.hypot(dx, dz);
    let face = restYaw();
    if (d > (walk > 0.05 ? 0.05 : 0.22)) { // trot along with the spot
      const sp = Math.min(2.6, 0.3 + d * 3.2), step = Math.min(d, sp * dt);
      pos.x += dx / d * step; pos.z += dz / d * step;
      walk = damp(walk, 1, 12, dt); face = Math.atan2(dx, dz); trick = ''; next = Math.max(next, 0.8);
      if (d > 6) pos.copy(v);
    } else walk = damp(walk, 0, 9, dt);
    pos.y = damp(pos.y, groundY(pos.x, pos.z) ?? pos.y, 14, dt);
    if (capState === 1) dropCap();

    if (!trick && walk < 0.1) {
      next -= dt;
      if (next <= 0) { trick = TRICKS[ti++ % TRICKS.length]; if (ti % TRICKS.length === 0) ti = (rnd() * 3) | 0; tt = 0; if (trick === 'cry' || trick === 'hop') say(); }
    }
    let lift = 0, sq = 0, turn = 0, roll = 0, tilt = 0, lookWho = 0;
    // chirps every 4 to 7 s
    if (cry > 4 + ((ti * 1.7) % 3) && walk < 0.1) say();
    if (trick) {
      tt += dt;
      const u = tt / DUR[trick];
      if (trick === 'archer') { face = lerp(face, archYaw(), 0.6); lookWho = 1; }
      else if (trick === 'cam') face = lerp(face, camYaw(), 0.5);
      else if (trick === 'hop') { const a = bump(u, 0, 0.45), b = bump(u, 0.5, 0.95); lift = (a * 0.24 + b * 0.3) * calm; sq = a * 0.12 + b * 0.15 - bump(u, 0.42, 0.55) * 0.14 - bump(u, 0.92, 1) * 0.16; face = camYaw(); }
      else if (trick === 'tilt') { face = lerp(face, camYaw(), 0.5); tilt = (u < 0.5 ? bump(u, 0, 0.55) : -bump(u, 0.45, 1)) * 0.5; }
      else if (trick === 'sniff') { lookWho = 2; sq = -bump(u, 0, 1) * 0.05; }
      else if (trick === 'wiggle') { turn = Math.sin(tt * 16) * 0.28 * bump(u, 0, 1) * calm; roll = Math.sin(tt * 16 + 1.5) * 0.1 * bump(u, 0, 1) * calm; }
      else if (trick === 'spin') { turn = smooth(0, 0.85, u) * Math.PI * 2 * (ctx.reduced ? 0 : 1); lift = bump(u, 0, 0.85) * 0.14 * calm; }
      else if (trick === 'cry') { face = lerp(face, camYaw(), 0.4); sq = bump(u, 0, 0.3) * -0.1 + bump(u, 0.3, 0.8) * 0.08; }
      if (u >= 1) { trick = ''; next = 0.5 + rnd() * 1.3; }
    }
    yaw += wrap(face - yaw) * (1 - Math.exp(-(walk > 0.1 ? 12 : 6) * dt));
    const s = ISLANDS[ctx.station || 0].station, cam = ctx.camera.position;
    if (lookWho === 1) lookAt(s.x, pos.y + 1.5, s.z, yaw, 6, dt);
    else if (lookWho === 2) { opts.look.yaw = damp(opts.look.yaw, Math.sin(tt * 3.4) * 0.45, 6, dt); opts.look.pitch = damp(opts.look.pitch, 0.5, 6, dt); }
    else if (walk > 0.3) { opts.look.yaw = damp(opts.look.yaw, 0, 6, dt); opts.look.pitch = damp(opts.look.pitch, -0.1, 6, dt); }
    else lookAt(cam.x, cam.y, cam.z, yaw, 5, dt);
    live(dt, lift + walk * Math.abs(Math.sin(phase * Math.PI * 2)) * 0.05, 1 - sq * 0.6, 1 + sq, turn, roll, 1, tilt);
  }

  function bye(dt) {
    const u = clamp(t / BYE, 0, 1), k = 1 - smooth(0.3, 1, u) * 0.94;
    body.setGlow(smooth(0.2, 1, u));
    live(dt, bump(u, 0, 1) * 0.3, 1, 1, smooth(0, 0.8, u) * Math.PI * 2, 0, k, 0);
    shade.material.opacity = 0.5 * (1 - u);
    glowAt(toCam(wp.copy(mid), long * 0.5), 0.15 + tall * 0.85 * bump(u, 0.35, 1.15), smooth(0.4, 0.9, u) * 0.9);
    if (u >= 1) { burst(mid, 16, 0.08, 1.6, 0.4, 0.45); release(); glowOff(); shade.material.opacity = 0.5; mode = 'off'; }
  }

  function melt(dt) {
    const u = clamp(t / MELT, 0, 1);
    body.setGlow(u);
    const k = 1 - smooth(0.25, 1, u) * 0.85;
    live(dt, smooth(0, 1, u) * 0.18, 1 - u * 0.25, 1 + u * 0.3, 0, 0, k, 0);
    orb.copy(mid);
    glowAt(toCam(wp.copy(orb), 0.3 + long * 0.3 * (1 - u)), lerp(tall * 1.5, 0.55, u), smooth(0, 0.6, u));
    if (u >= 1) { from.copy(orb); burst(orb, 8, 0.12, 0.8, 0.3, 0.4); release(); mode = 'fly'; t = 0; }
  }

  function orbFly(dt) {
    const u = clamp(t / FLY, 0, 1), k = u * u * (3 - 2 * u);
    weaponPos(wp);
    ctrl.copy(from).lerp(wp, 0.5); ctrl.y = Math.max(from.y, wp.y) + 0.7;
    orb.set(0, 0, 0).addScaledVector(from, (1 - k) * (1 - k)).addScaledVector(ctrl, 2 * k * (1 - k)).addScaledVector(wp, k * k);
    spark(orb, 0.05, 0.25, 0, 0.35); spark(orb, 0.03, 0.15, 0, 0.3);
    glowAt(toCam(v.copy(orb), 0.25), 0.55 - 0.1 * u, 1);
    if (u >= 1) { mode = 'weapon'; t = 0; onTop(true); flown = false; alpha = 1; burst(orb, 12, 0.05, 0.9, 0.1, 0.4); }
  }

  function weapon(dt) {
    const arrow = ctx.api.play?.arrow, flying = !!arrow?.live;
    if (flying) flown = true;
    if (flown && !flying) { alpha -= dt * 5; if (alpha <= 0) { glowOff(); mode = 'off'; return; } glowAt(wp, halo.scale.x, alpha); return; }
    alpha = 1;
    emit -= dt;
    let size;
    onTop(!flying);
    if (flying) {
      wp.copy(arrow.pos); v.copy(arrow.vel); if (v.lengthSq() > 1e-4) wp.addScaledVector(v.normalize(), -0.35);
      size = Math.max(0.95, wp.distanceTo(ctx.camera.position) * 0.075);
      if (emit <= 0) { emit = 0.025; spark(wp, size * 0.08, 0.3, 0, 0.45); }
    } else {
      weaponPos(wp);
      const pick = ctx.api.armory?.picking;
      size = (pick ? 0.55 : 0.46) * (1 + 0.09 * Math.sin(t * 6) + 0.3 * Math.max(0, 1 - t / 0.25));
      if (emit <= 0) { emit = 0.11; spark(wp, 0.17, 0.08, 0.3, 0.6); }
    }
    if (flying) toCam(wp, 0.25);
    glowAt(wp, size, alpha * 0.92);
  }

  /* ---- api */
  function show(kind, look = 0) {
    release(); glowOff();
    if (!BABY[kind]) return;
    body = bodies.take(kind, look);
    if (!body) return;
    baby = BABY[kind];
    const glow = ART?.[kind]?.glow || [1, 0.7, 0.2], m = Math.max(1, glow[0], glow[1], glow[2]);
    col.setRGB(glow[0] / m, glow[1] / m, glow[2] / m); pale.copy(col).lerp(cBase.setRGB(1, 0.98, 0.9), 0.4);
    halo.material.color.copy(col); core.material.color.copy(pale);
    body.paint?.(null); body.setGlow(0);
    measure();
    target(pos); mode = 'pop'; t = 0; phase = 0; walk = 0; trick = ''; ti = 0; cry = 9;
    yaw = camYaw() - 0.6; opts.look.yaw = opts.look.pitch = 0; shade.material.opacity = 0.5;
    live(0, 0, 1, 1, 0, 0, 0.3, 0);
    wearCap();
    burst(pos, 14, 0.2, 1.4, 1.1, 0.6);
  }

  function dismiss() {
    if (mode === 'pop' || mode === 'idle') { dropCap(); if (body) say(); mode = 'bye'; t = 0; }
    else if (mode === 'melt') { release(); glowOff(); mode = 'off'; }
    else if (mode === 'fly' || mode === 'weapon') { burst(wp, 14, 0.08, 1.2, 0.3, 0.4); glowOff(); mode = 'off'; }
  }

  function toGlow() {
    if (!body || (mode !== 'pop' && mode !== 'idle')) return;
    dropCap(); mode = 'melt'; t = 0; walk = 0;
  }

  function hide() {
    release(); glowOff(); mode = 'off';
    sLife.fill(0); sCol.fill(0); sparks.visible = false;
  }

  function update(rdt) {
    const dt = clamp(rdt ?? ctx.rdt ?? 0, 0, 0.05);
    if (body?.lost) { if (cap.parent) cap.removeFromParent(); cap.visible = false; capState = 0; body = null; shade.visible = false; if (mode !== 'weapon' && mode !== 'fly') { mode = 'off'; glowOff(); } } // birth took this kind
    stepSparks(dt); stepCap(dt);
    if (mode === 'off') return;
    t += dt;
    if (mode === 'pop') born(dt);
    else if (mode === 'idle') idle(dt);
    else if (mode === 'bye') bye(dt);
    else if (mode === 'melt') melt(dt);
    else if (mode === 'fly') orbFly(dt);
    else weapon(dt);
  }

  return { group, update, show, dismiss, toGlow, hide };
}
