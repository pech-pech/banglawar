// props.js: training ground props: hoop, crossbar tape, mannequins, sliding target board, and the hit or miss flash.
// Unlit, baked floodlight shading, one drill at a time: five draws at most. Nothing is allocated after createProps.
import * as THREE from 'three';
import { attribute, uniform, uv, float, vec3, varying, length, abs, max, min, mix, smoothstep, fract, fwidth } from 'three/tsl';
import { targetX } from './drills.js';
import { kickFrame } from './physics.js';

const TEAL = new THREE.Color(0x19c3b1), GOLD = new THREE.Color(0xf2b84b), CREAM = new THREE.Color(0xf2ead8), RED = new THREE.Color(0xe0465a), INK = new THREE.Color(0x0b1626);
const HALF = 3.72, BAR_Y = 2.5, MOUTH = 3.66, MEN = 6, STICKS = 5; // post and bar centres, as in physics.js
const FLASH = 1.1; // seconds
const KIND = { hit: 1, half: 0.5, miss: 0, goal: 1 };

/** Position, normal and colour lists joined by hand: parts of one prop make one draw. */
function join(parts) {
  const pos = [], nor = [], col = [], idx = [];
  for (const { g, paint } of parts) {
    const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const c = paint(p.getX(i), p.getY(i), p.getZ(i));
      const lit = 0.62 + 0.26 * Math.max(0, n.getY(i)) + 0.2 * Math.max(0, n.getZ(i)) - 0.16 * Math.max(0, -n.getY(i)); // lights above, a little from behind the ball
      col.push(c.r * lit, c.g * lit, c.b * lit);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx);
  return out;
}

export function createProps(eng) {
  const group = new THREE.Group(); group.name = 'props';
  const still = () => !!(typeof eng.reduced === 'function' ? eng.reduced() : eng.reduced);
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
  const V = (c, k = 1) => vec3(c.r * k, c.g * k, c.b * k);

  // one paint for every solid part: baked colour, turned to the verdict colour by the flash
  const uTint = uniform(new THREE.Color(0x19c3b1)), uMix = uniform(0), uGain = uniform(1.5);
  const paint = new THREE.MeshBasicNodeMaterial({ fog: false });
  { const c = attribute('color', 'vec3'); paint.colorNode = mix(c.mul(uGain), uTint.mul(max(c.x, c.y).mul(0.6).add(0.75)), uMix); }

  // ---- hoop: striped tube; its radius is written into the points when the drill changes ----
  const RS = 64, TS = 8, TUBE = 0.07;
  const hoopGeo = join([{ g: new THREE.TorusGeometry(1, TUBE, TS, RS), paint: (x, y) => (Math.floor((Math.atan2(y, x) / Math.PI + 1) * 32 + 0.5) % 16 < 4 ? CREAM : GOLD) }]);
  const hoopBase = hoopGeo.attributes.position.array.slice();
  const hoop = add(new THREE.Mesh(hoopGeo, paint));
  function sizeHoop(r) {
    const a = hoopGeo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const x = hoopBase[i], y = hoopBase[i + 1], l = Math.hypot(x, y) || 1, k = (r + TUBE + l - 1) / l; a[i] = x * k; a[i + 1] = y * k; } // clear opening = r
    hoopGeo.attributes.position.needsUpdate = true;
  }

  // ---- goal frame: gold and cream tape on the bar (full marks), plain teal on the posts (half) ----
  const bar = new THREE.CylinderGeometry(0.075, 0.075, HALF * 2 + 0.12, 12, 24); bar.rotateZ(Math.PI / 2); bar.translate(0, BAR_Y, 0);
  const post = (s) => { const g = new THREE.CylinderGeometry(0.07, 0.07, BAR_Y - 0.08, 10, 1); g.translate(s * HALF, (BAR_Y - 0.08) / 2, 0); return g; };
  const frameGeo = join([{ g: bar.toNonIndexed(), paint: () => GOLD }, { g: post(-1), paint: () => TEAL }, { g: post(1), paint: () => TEAL }]);
  bar.dispose();
  { // bands: whole faces, so the stripe edges stay sharp
    const p = frameGeo.attributes.position, c = frameGeo.attributes.color, n = 12 * 24 * 6;
    for (let i = 0; i < n; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; if (Math.floor((x + 3.78) / 0.63) % 4 === 1) for (let j = i; j < i + 3; j++) { const k = c.getX(j) / GOLD.r; c.setXYZ(j, CREAM.r * k, CREAM.g * k, CREAM.b * k); } }
  }
  const frame = add(new THREE.Mesh(frameGeo, paint));

  // ---- mannequins: flat training dummies; the legs stretch, head and chest keep their shape ----
  const TOP = 1.02; // head and chest, metres from the crown down
  const slab = (pts, d) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const mirror = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];
  const head = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; head.push([0.105 * Math.cos(a), -0.135 + 0.135 * Math.sin(a)]); }
  const manGeo = join([
    { g: slab(mirror(head), 0.09), paint: () => GOLD },
    { g: slab(mirror([[0.045, -0.31], [0.045, -0.24]]), 0.06), paint: () => INK },
    { g: slab(mirror([[0.2, -0.56], [0.215, -0.4], [0.17, -0.31], [0.06, -0.285]]), 0.1), paint: () => GOLD },
    { g: slab(mirror([[0.185, -0.7], [0.2, -0.56]]), 0.1), paint: () => CREAM },
    { g: slab(mirror([[0.155, -TOP], [0.185, -0.7]]), 0.1), paint: () => GOLD },
    { g: slab(mirror([[0.11, 0], [0.155, 1]]), 0.07), paint: (x, y) => (y < 0.5 ? TEAL : GOLD) }, // legs, 0..1
    { g: slab(mirror([[0.2, 0], [0.2, 0.05]]), 0.3), paint: () => INK },
  ]);
  const manBase = manGeo.attributes.position.array.slice(), legFrom = manGeo.attributes.position.count - 2 * slabCount(4), footFrom = manGeo.attributes.position.count - slabCount(4);
  function slabCount(corners) { return (corners - 2) * 3 * 2 + corners * 6; } // ExtrudeGeometry is not indexed: two lids and the sides
  let manH = 0;
  function sizeMen(h) {
    if (Math.abs(h - manH) < 1e-4) return;
    manH = h;
    const a = manGeo.attributes.position.array;
    for (let i = 0; i < a.length / 3; i++) { const y = manBase[i * 3 + 1]; a[i * 3 + 1] = i >= footFrom ? y : i >= legFrom ? y * (h - TOP) : h + y; }
    manGeo.attributes.position.needsUpdate = true;
  }
  const men = add(new THREE.InstancedMesh(manGeo, paint, MEN)); men.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // ---- thin rods: hoop stand, target rail and hanger ----
  const stickGeo = join([{ g: new THREE.BoxGeometry(1, 1, 1), paint: () => CREAM }]);
  const sticks = add(new THREE.InstancedMesh(stickGeo, paint, STICKS)); sticks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function stick(i, x0, y0, z0, x1, y1, z1, w) {
    v1.set(x1 - x0, y1 - y0, z1 - z0); const l = v1.length();
    q4.setFromUnitVectors(UP, l > 1e-5 ? v1.divideScalar(l) : UP);
    m4.compose(v2.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q4, v3.set(w, l, w)); sticks.setMatrixAt(i, m4);
    sticks.instanceMatrix.needsUpdate = true;
  }

  // ---- soft shadows on the turf ----
  const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  shMat.colorNode = vec3(0.004, 0.012, 0.008); shMat.opacityNode = smoothstep(0, 1, length(uv().sub(0.5).mul(2))).oneMinus().pow(1.3).mul(0.75);
  const shade = add(new THREE.InstancedMesh(shGeo, shMat, MEN), 1); shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  function shadow(i, x, z, w, d, yaw) { q4.setFromAxisAngle(UP, yaw); m4.compose(v2.set(x, 0.013, z), q4, v3.set(w, 1, d)); shade.setMatrixAt(i, m4); shade.instanceMatrix.needsUpdate = true; }

  // ---- the face: hoop glow (0), target board (1), striped half-mark tape round the bar (2), drawn on one flat card ----
  const cardGeo = new THREE.PlaneGeometry(2, 2);
  const uShape = uniform(0), uBreath = uniform(1), uEdge = uniform(1), uBand = uniform(0.35), uInk = uniform(0.1);
  const faceMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  {
    const p = uv().sub(0.5).mul(2), d = length(p), aa = fwidth(d).mul(0.75).add(0.001), cut = (r) => smoothstep(float(r).sub(aa), float(r).add(aa), d);
    // board: gold rim, dark gap, cream ring, dark gap, big gold middle. Few rings: it is 20 px wide on a phone
    const board = mix(mix(mix(mix(V(GOLD, 1.9), V(INK, 0.7), cut(0.36)), V(CREAM, 1.35), cut(0.46)), V(INK, 0.7), cut(0.72)), V(TEAL, 1.6), cut(0.82));
    const off = abs(d.sub(uEdge)), ring = smoothstep(0, 0.2, off).oneMinus().pow(2).mul(0.6), fill = d.lessThan(uEdge).select(0.07, 0);
    const ink = smoothstep(uInk, uInk.mul(1.25), off).oneMinus().mul(0.9).mul(d.greaterThan(uEdge).select(1, 0)); // dark outer edge: the hoop must not melt into a gold advert, the opening stays clear
    // tape: the card is exactly the scoring band; slanted see-through stripes and a firm line on each edge (all in metres)
    const y = p.y.mul(uBand), s = fract(p.x.mul(MOUTH).add(y).div(0.56)), sa = fwidth(p.x.mul(MOUTH).add(y).div(0.56)).add(0.001);
    const stripe = smoothstep(0, sa, s).mul(smoothstep(0.5, sa.add(0.5), s).oneMinus()), rim = smoothstep(0.035, 0.05, uBand.sub(abs(y))).oneMinus();
    const tape = max(mix(float(0.1), float(0.42), stripe), rim.mul(0.95));
    const isBoard = uShape.greaterThan(0.5).and(uShape.lessThan(1.5)), isBar = uShape.greaterThan(1.5);
    const base = isBoard.select(board, isBar.select(mix(mix(V(INK), V(GOLD, 1.6), stripe), V(CREAM, 1.5), rim), V(GOLD, 1.6))), isHoop = uShape.lessThan(0.5);
    faceMat.colorNode = mix(mix(base, uTint.mul(isBoard.select(max(board.y, 0.35), 1)), uMix), V(INK, 0.6), isHoop.select(ink, 0));
    faceMat.opacityNode = isBoard.select(cut(0.985).oneMinus(), isBar.select(tape, max(ring.add(fill).mul(uBreath), ink)));
  }
  const face = add(new THREE.Mesh(cardGeo, faceMat), 2);

  // ---- the verdict: a ring that opens (hit, half) or a cross (miss) ----
  const uK = uniform(0), uMiss = uniform(0);
  const popMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
  {
    const p = varying(uv()).sub(0.5).mul(2), d = length(p), u = abs(p.x.add(p.y)).mul(0.707), v = abs(p.x.sub(p.y)).mul(0.707);
    const r = uK.oneMinus().pow(3).oneMinus().mul(0.5).add(0.42), ring = smoothstep(0, 0.07, abs(d.sub(r))).oneMinus(), ring2 = smoothstep(0, 0.045, abs(d.sub(r.mul(0.72)))).oneMinus().mul(0.7);
    const x = min(max(u.sub(0.52), v.sub(0.075)), max(v.sub(0.52), u.sub(0.075))), aa = fwidth(p.x).add(0.001), cross = smoothstep(aa.negate(), aa, x).oneMinus(), edge = smoothstep(0.03, float(0.05).add(aa), x).oneMinus();
    const miss = uMiss.greaterThan(0.5);
    popMat.colorNode = miss.select(mix(V(INK, 0.5), uTint, cross), uTint.mul(1.3));
    popMat.opacityNode = miss.select(max(cross, edge.mul(0.7)), max(ring, ring2)).mul(smoothstep(0.45, 1, uK).oneMinus());
  }
  const pop = add(new THREE.Mesh(cardGeo, popMat), 7);

  // ---- state ----
  let id = null, age = 9, verdict = -1, time = 0, heldX = NaN, size = 1;
  const at = new THREE.Vector3(), tint = [RED, CREAM, TEAL], all = [hoop, frame, men, sticks, shade, face, pop];
  const wipe = () => { for (const m of all) m.visible = false; };
  const quiet = () => { age = 9; verdict = -1; heldX = NaN; uMix.value = 0; uK.value = 1; uBreath.value = 1; uGain.value = 1.5; };

  function hide() { wipe(); id = null; quiet(); }

  /** Sets the props of a drill node up; any other node clears them. Safe to call again for each kick. */
  function show(node) {
    hide();
    const d = node?.drill;
    if (!d) return;
    id = d.id;
    if (id === 'hoops' && node.hoop) {
      const h = node.hoop, { f } = kickFrame(node.ball), yaw = Math.atan2(-f[0], -f[1]), rx = Math.cos(yaw), rz = -Math.sin(yaw), low = h.y - h.r - TUBE * 2;
      sizeHoop(h.r); size = h.r;
      hoop.position.set(h.x, h.y, h.z); hoop.rotation.y = yaw; hoop.visible = true; at.copy(hoop.position);
      const foot = Math.max(0.06, Math.min(low, 0.1)), w = 0.05;
      stick(0, h.x, foot, h.z, h.x, Math.max(foot, low + 0.02), h.z, w);
      stick(1, h.x - rx * 0.42, 0.03, h.z - rz * 0.42, h.x + rx * 0.42, 0.03, h.z + rz * 0.42, w);
      stick(2, h.x - Math.sin(yaw) * 0.42, 0.03, h.z - Math.cos(yaw) * 0.42, h.x + Math.sin(yaw) * 0.42, 0.03, h.z + Math.cos(yaw) * 0.42, w);
      stick(3, h.x, foot, h.z, h.x, foot, h.z, 0); stick(4, h.x, foot, h.z, h.x, foot, h.z, 0);
      sticks.visible = low > 0.12;
      shadow(0, h.x, h.z, h.r * 2 + 0.5, 0.75, yaw); shade.count = 1; shade.visible = true;
      uShape.value = 0; uEdge.value = 1 / 1.3; uInk.value = (TUBE * 1.75) / ((h.r + TUBE) * 1.3); face.position.copy(at); face.rotation.y = yaw; face.scale.setScalar((h.r + TUBE) * 1.3); face.visible = true;
    } else if (id === 'bar') {
      size = 0.7; at.set(0, BAR_Y, 0);
      frame.visible = true;
      if (node.bar?.band > 0) { uShape.value = 2; uBand.value = node.bar.band; face.position.set(0, BAR_Y, 0); face.rotation.y = 0; face.scale.set(MOUTH, node.bar.band, 1); face.visible = true; } // the judge's own numbers
    } else if (id === 'target' && node.target) {
      const t = node.target, x1 = t.amp + t.r;
      size = t.r; at.set(targetX(node, 0), t.y, 0.1);
      // a rail under the bar shows how far it slides, the hanger rides on it
      stick(0, -x1, BAR_Y - 0.12, 0.1, x1, BAR_Y - 0.12, 0.1, 0.045); stick(1, -x1, BAR_Y - 0.26, 0.1, -x1, BAR_Y, 0.1, 0.07); stick(2, x1, BAR_Y - 0.26, 0.1, x1, BAR_Y, 0.1, 0.07); stick(4, 0, 0, 0, 0, 0, 0, 0);
      sticks.visible = true;
      uShape.value = 1; face.rotation.y = 0; face.scale.setScalar(t.r / 0.985); face.visible = true;
      slide(at.x, t);
    } else if (id === 'wall') { size = 0.8; at.set(0, 1.25, 0.1); }
    else if (id === 'wet') { size = 0.8; at.set(0, 1.25, 0.1); }
  }
  function slide(x, t) {
    at.x = x; face.position.set(x, t.y, 0.07);
    const top = Math.min(BAR_Y - 0.12, t.y + t.r);
    stick(3, x, top, 0.07, x, BAR_Y - 0.12, 0.07, 0.05);
  }

  function update(node, clock, players, dt) {
    if (!id) return;
    const calm = still();
    time = (time + dt) % 600; age += dt;
    if (id === 'target' && node?.target) slide(Number.isFinite(heldX) ? heldX : targetX(node, clock), node.target);
    if (id === 'wall') {
      const n = players ? Math.min(MEN, players.length) : 0;
      men.visible = shade.visible = n > 0; men.count = shade.count = n;
      if (n) sizeMen(players[0].h || 2.15);
      for (let i = 0; i < n; i++) {
        const p = players[i], yaw = Math.atan2(node.ball.x - p.x, node.ball.z - p.z);
        q4.setFromAxisAngle(UP, yaw); m4.compose(v2.set(p.x, p.jumpY || 0, p.z), q4, v3.set(1, 1, 1)); men.setMatrixAt(i, m4);
        shadow(i, p.x, p.z, 0.8, 0.8, yaw);
      }
      men.instanceMatrix.needsUpdate = true;
    }
    uBreath.value = calm ? 1 : 0.85 + 0.15 * Math.sin(time * 3);
    if (verdict < 0) return;
    // the flash: full at once, then a hit keeps some of its colour until the next kick
    const k = Math.min(1, age / FLASH), keep = verdict > 0 ? 0.55 : 0.25;
    uMix.value = keep + (0.85 - keep) * (1 - k) * (1 - k);
    uGain.value = verdict > 0 ? 1.5 : 1.5 - 0.6 * k;
    uK.value = calm ? 0.3 + k * 0.7 : k;
    pop.visible = k < 1;
    pop.position.copy(at); pop.position.z += 0.02; pop.quaternion.copy(eng.camera.quaternion);
    if ((id === 'wall' || id === 'wet') && verdict > 0) frame.visible = true; // a goal lights the goal
  }

  /** kind: 'hit' | 'half' | 'miss', or the drill's own 1 | .5 | 0. p (optional [x, y, z]): where the ball was; default the prop. */
  function hit(kind, p) {
    if (!id) return;
    const v = typeof kind === 'number' ? kind : KIND[kind] ?? (kind ? 1 : 0);
    verdict = v; age = 0;
    uTint.value.copy(tint[v >= 1 ? 2 : v > 0 ? 1 : 0]).multiplyScalar(v >= 1 ? 1.9 : 1.4);
    uMiss.value = v > 0 ? 0 : 1;
    if (id === 'target') heldX = at.x;
    if (p && p.length > 2) at.set(p[0], p[1], p[2]);
    pop.scale.setScalar(v > 0 ? size * 2.3 : Math.max(0.75, size * 1.25));
  }

  uShape.value = 0;
  return { group, show, update, hit, hide, dispose() { group.removeFromParent(); for (const o of [hoopGeo, frameGeo, manGeo, stickGeo, shGeo, cardGeo, paint, shMat, faceMat, popMat, men, sticks, shade]) o.dispose(); } };
}
