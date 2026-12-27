// ball.js: match ball (own panel design), spin, strike squash, ribbon trail, wet spray, dotted aim arc.
import * as THREE from 'three';
import { uv, vec3, uniform, positionLocal, mx_noise_float, mix, float, normalView, positionViewDirection } from 'three/tsl';
import { rng } from './rng.js';

const R = 0.11;
const TRAIL = { curl: 0x19c3b1, banana: 0xf2b84b, dip: 0xe0465a, knuckle: 0xb79cff, driver: 0xff7a2a,
  teal: 0x19c3b1, gold: 0xf2b84b, crimson: 0xe0465a, cream: 0xf2ead8, violet: 0xb79cff, orange: 0xff7a2a };

// ---- panel design: 12 panels (dodecahedron cells), each with a swept three-point dart, teal and crimson ----
const PHI = (1 + Math.sqrt(5)) / 2;
const SEEDS = [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1]]
  .map((v, i) => {
    const l = Math.hypot(...v), n = v.map(c => c / l);
    const a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let t = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]];
    const tl = Math.hypot(...t); t = t.map(c => c / tl);
    const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    return { n, t, b, turn: i * 2.39996, teal: [0, 3, 5, 6, 9, 10].includes(i) };
  });
const CREAM = [242, 234, 216], TEAL = [18, 160, 148], RED = [196, 48, 74], SEAM = [44, 42, 44], GOLD = [232, 170, 60];

let hitN = 0, hitD = 0; // nearest panel and angular distance to the seam (rad)
function cell(x, y, z) {
  let a = -2, c = -2;
  for (let i = 0; i < 12; i++) {
    const n = SEEDS[i].n, d = x * n[0] + y * n[1] + z * n[2];
    if (d > a) { c = a; a = d; hitN = i; } else if (d > c) c = d;
  }
  hitD = (Math.acos(Math.min(1, c)) - Math.acos(Math.min(1, a))) * 0.5;
}
const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const blend = (col, to, k) => { for (let i = 0; i < 3; i++) col[i] += (to[i] - col[i]) * k; };

function ballTexture(W, H) {
  const data = new Uint8Array(W * H * 4), col = [0, 0, 0], px = Math.PI / H;
  for (let j = 0; j < H; j++) {
    const th = (1 - (j + 0.5) / H) * Math.PI, st = Math.sin(th), y = Math.cos(th);
    for (let i = 0; i < W; i++) {
      const ph = (i + 0.5) / W * Math.PI * 2, x = -Math.cos(ph) * st, z = Math.sin(ph) * st;
      cell(x, y, z);
      const s = SEEDS[hitN], u = x * s.t[0] + y * s.t[1] + z * s.t[2], v = x * s.b[0] + y * s.b[1] + z * s.b[2];
      const r = Math.hypot(u, v);
      const ang = Math.atan2(v, u) + s.turn + r * 3.4; // swirl sweeps the points
      const star = 0.085 + 0.3 * Math.pow(Math.abs(Math.cos(ang * 1.5)), 9); // three points
      col[0] = CREAM[0]; col[1] = CREAM[1]; col[2] = CREAM[2];
      blend(col, s.teal ? TEAL : RED, sm(px, -px, r - star));
      blend(col, GOLD, sm(px, -px, Math.abs(r - 0.052) - 0.007));
      blend(col, s.teal ? RED : TEAL, sm(px, -px, r - 0.022));
      blend(col, SEAM, sm(0.019 + px, 0.019 - px, hitD) * 0.92);
      const k = (j * W + i) * 4;
      data[k] = col[0]; data[k + 1] = col[1]; data[k + 2] = col[2]; data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, W, H);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// sphere with pressed-in seams; normals from the height field so the texture wrap has no lighting seam
function ballGeometry(ws, hs) {
  const g = new THREE.SphereGeometry(R, ws, hs), p = g.attributes.position, nm = g.attributes.normal;
  const height = (x, y, z) => { const l = Math.hypot(x, y, z); cell(x / l, y / l, z / l); return R * (1 - 0.028 * (1 - sm(0, 0.075, hitD))); };
  const d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), e = 0.02;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    a.set(0, 1, 0); if (Math.abs(d.y) > 0.9) a.set(1, 0, 0);
    a.cross(d).normalize(); b.crossVectors(d, a);
    const h = height(d.x, d.y, d.z);
    const ha = height(d.x + a.x * e, d.y + a.y * e, d.z + a.z * e) - height(d.x - a.x * e, d.y - a.y * e, d.z - a.z * e);
    const hb = height(d.x + b.x * e, d.y + b.y * e, d.z + b.z * e) - height(d.x - b.x * e, d.y - b.y * e, d.z - b.z * e);
    n.copy(d).addScaledVector(a, -ha / (2 * e * h)).addScaledVector(b, -hb / (2 * e * h)).normalize();
    p.setXYZ(i, d.x * h, d.y * h, d.z * h); nm.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

function get3(v, out) {
  if (!v) return out;
  if (v.x !== undefined) return out.set(v.x, v.y, v.z);
  return out.set(v[0], v[1], v[2]);
}

export function createBall(eng, { quality = 'high' } = {}) {
  const q = quality === 'low' ? 0 : quality === 'med' ? 1 : 2;
  const rand = rng(0x5ba11);
  const root = new THREE.Group(); root.name = 'ball-root';
  const mesh = new THREE.Group(); mesh.name = 'ball';
  const squashG = new THREE.Group(), unG = new THREE.Group();
  const tex = ballTexture([384, 768, 1024][q], [192, 384, 512][q]);
  const geo = ballGeometry([48, 72, 112][q], [32, 48, 72][q]);
  const glow = uniform(0), glowCol = uniform(new THREE.Color(0x19c3b1));
  const mat = new THREE.MeshPhysicalNodeMaterial({ map: tex, roughness: 0.34, metalness: 0, clearcoat: 1 });
  // rain film: glossy coat broken by duller patches and beads
  const wet = mx_noise_float(positionLocal.mul(70));
  mat.clearcoatRoughnessNode = mix(float(0.03), float(0.28), wet.smoothstep(0.05, 0.6));
  mat.roughnessNode = mix(float(0.26), float(0.46), mx_noise_float(positionLocal.mul(210)).smoothstep(-0.2, 0.5));
  // glow = rim light in the shot colour (also lifts the ball off a dark pitch)
  const rim = float(1).sub(normalView.dot(positionViewDirection).clamp(0, 1)).pow(3);
  mat.emissiveNode = glowCol.mul(rim.mul(glow.mul(2.5).add(0.12)));
  const ball = new THREE.Mesh(geo, mat);
  ball.castShadow = true; ball.receiveShadow = false;
  unG.add(ball); squashG.add(unG); mesh.add(squashG); root.add(mesh);

  // soft contact shadow so the ball sits on the grass at every quality
  const shGeo = new THREE.PlaneGeometry(0.46, 0.46).rotateX(-Math.PI / 2);
  const shData = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
    const r = Math.hypot(i - 31.5, j - 31.5) / 32, a = Math.max(0, 1 - r) ** 1.6;
    shData.set([255, 255, 255, a * 255], (j * 64 + i) * 4);
  }
  const shTex = new THREE.DataTexture(shData, 64, 64); shTex.magFilter = shTex.minFilter = THREE.LinearFilter; shTex.needsUpdate = true;
  const shMat = new THREE.MeshBasicNodeMaterial({ map: shTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.6 });
  const shadow = new THREE.Mesh(shGeo, shMat); shadow.position.y = 0.012; shadow.renderOrder = 1; root.add(shadow);

  // ---- ribbon trail ----
  const N = [32, 48, 72][q], LIFE = 0.6;
  const hist = new Float32Array(N * 3), born = new Float32Array(N);
  const tPos = new Float32Array(N * 3 * 3), tCol = new Float32Array(N * 3 * 3), idx = [];
  for (let i = 0; i < N - 1; i++) for (let s = 0; s < 2; s++) {
    const a = i * 3 + s, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setIndex(idx);
  const tPA = new THREE.BufferAttribute(tPos, 3), tCA = new THREE.BufferAttribute(tCol, 3);
  tPA.setUsage(THREE.DynamicDrawUsage); tCA.setUsage(THREE.DynamicDrawUsage);
  tGeo.setAttribute('position', tPA); tGeo.setAttribute('color', tCA);
  const tMat = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const ribbon = new THREE.Mesh(tGeo, tMat); ribbon.frustumCulled = false; ribbon.visible = false; ribbon.renderOrder = 3; root.add(ribbon);
  // halo: keeps the flying ball easy to find against the crowd
  const hMat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const hr = uv().sub(0.5).length().mul(2).clamp(0, 1);
  hMat.colorNode = mix(glowCol, vec3(1, 0.97, 0.9), hr.oneMinus().pow(3).mul(0.7)).mul(hr.oneMinus().pow(2.2)).mul(0.75);
  const halo = new THREE.Sprite(hMat); halo.visible = false; halo.renderOrder = 3; root.add(halo);
  const tColor = new THREE.Color(TRAIL.curl);
  let count = 0, head = 0, clock = 0, emitting = false;

  // ---- spray ----
  const M = [50, 110, 200][q];
  const dGeo = new THREE.OctahedronGeometry(0.0042, 0);
  const dMat = new THREE.MeshBasicNodeMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const drops = new THREE.InstancedMesh(dGeo, dMat, M);
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); drops.frustumCulled = false; root.add(drops);
  const dp = new Float32Array(M * 3), dv = new Float32Array(M * 3), dl = new Float32Array(M);
  let dNext = 0, dLive = 0, spraying = false, acc = 0;

  // ---- aim arc ----
  const G = 44;
  const gGeo = new THREE.IcosahedronGeometry(1, 1);
  const gMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0.92 });
  const dots = new THREE.InstancedMesh(gGeo, gMat, G);
  dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dots.frustumCulled = false; dots.renderOrder = 4; dots.count = 0; root.add(dots);
  const c0 = new THREE.Color(0xfff6dc), c1 = new THREE.Color(0x19c3b1), ctmp = new THREE.Color();
  for (let i = 0; i < G; i++) dots.setColorAt(i, ctmp.copy(c0).lerp(c1, i / G));
  let gPts = null, gN = 0, march = 0, gLen = 0;
  const gCum = new Float32Array(512);

  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const pos = new THREE.Vector3(0, R, 0), prev = new THREE.Vector3(0, R, 0), vel = new THREE.Vector3(), pVel = new THREE.Vector3();
  const spin = new THREE.Vector3(), axis = new THREE.Vector3(), sqAxis = new THREE.Vector3(0, 1, 0), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  let sqT = 1, sqAmp = 0, fed = false;
  // strike squash: its own clock on ball time, so a hit-stop holds the squashed shape on screen
  const ST_SQUASH = 0.075, ST_END = 0.125;
  let stT = 1, stAmp = 0, idle = 0;

  const still = () => !!(typeof eng.reduced === 'function' ? eng.reduced() : eng.reduced);

  function emit(n, speed, carry) {
    for (let k = 0; k < n; k++) {
      const i = dNext; dNext = (dNext + 1) % M;
      // random direction on the surface, flung along w x r
      v1.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(R);
      v2.crossVectors(spin, v1).multiplyScalar(0.35).addScaledVector(v1, speed / R).addScaledVector(vel, carry);
      dp[i * 3] = pos.x + v1.x; dp[i * 3 + 1] = pos.y + v1.y; dp[i * 3 + 2] = pos.z + v1.z;
      dv[i * 3] = v2.x; dv[i * 3 + 1] = v2.y + rand() * 0.8; dv[i * 3 + 2] = v2.z;
      dl[i] = 0.2 + rand() * 0.25; dLive = M;
    }
  }
  function updateDrops(dt) {
    if (!dLive) return;
    let alive = 0;
    for (let i = 0; i < M; i++) {
      let s = 0;
      if (dl[i] > 0) {
        dl[i] -= dt; alive++;
        dv[i * 3 + 1] -= 9.81 * dt;
        for (let a = 0; a < 3; a++) dp[i * 3 + a] += dv[i * 3 + a] * dt;
        s = dl[i] > 0 ? Math.min(1, dl[i] * 6) : 0;
      }
      v1.set(dp[i * 3], dp[i * 3 + 1], dp[i * 3 + 2]);
      v2.set(dv[i * 3], dv[i * 3 + 1], dv[i * 3 + 2]);
      const sp = v2.length();
      qt.setFromUnitVectors(UP, sp > 0.01 ? v2.divideScalar(sp) : UP);
      v3.set(s, s * (1 + Math.min(6, sp * 0.8)), s); // streak along travel
      m4.compose(v1, qt, v3); drops.setMatrixAt(i, m4);
    }
    drops.instanceMatrix.needsUpdate = true; dLive = alive;
  }

  function drawTrail() {
    while (count && clock - born[(head - count + 1 + N) % N] > LIFE) count--;
    ribbon.visible = count > 1;
    if (!ribbon.visible) return;
    const cam = eng.camera.position;
    for (let k = 0; k < N; k++) {
      const age = Math.min(k, count - 1), i = (head - age + N) % N, o = (head - Math.max(0, age - 1) + N) % N, p = (head - Math.min(count - 1, age + 1) + N) % N;
      v1.set(hist[i * 3], hist[i * 3 + 1], hist[i * 3 + 2]);
      v2.set(hist[o * 3] - hist[p * 3], hist[o * 3 + 1] - hist[p * 3 + 1], hist[o * 3 + 2] - hist[p * 3 + 2]); // tangent
      v3.copy(cam).sub(v1); v2.cross(v3).normalize();
      const fade = Math.max(0, 1 - (clock - born[i]) / LIFE) * (1 - age / Math.max(1, count - 1));
      const w = R * 0.95 * (0.2 + 0.8 * fade) * Math.min(2.2, Math.max(1, v3.length() / 9)); // never thinner than a few pixels far away
      const nose = Math.min(1, age / 3); // keep the ball itself clean
      for (let s = 0; s < 3; s++) {
        const j = (k * 3 + s) * 3, off = (s - 1) * w;
        tPos[j] = v1.x + v2.x * off; tPos[j + 1] = v1.y + v2.y * off; tPos[j + 2] = v1.z + v2.z * off;
        const b = (s === 1 ? 2.2 : 0) * fade * nose, white = s === 1 ? fade * fade * 0.25 * nose : 0;
        tCol[j] = tColor.r * b + white; tCol[j + 1] = tColor.g * b + white; tCol[j + 2] = tColor.b * b + white;
      }
    }
    tPA.needsUpdate = true; tCA.needsUpdate = true;
  }

  function push() {
    head = (head + 1) % N; count = Math.min(N, count + 1);
    hist[head * 3] = pos.x; hist[head * 3 + 1] = pos.y; hist[head * 3 + 2] = pos.z; born[head] = clock;
  }

  function place() {
    mesh.position.copy(pos);
    halo.visible = emitting && mesh.visible;
    if (halo.visible) { halo.position.copy(pos); halo.scale.setScalar(Math.min(1.5, Math.max(0.45, eng.camera.position.distanceTo(pos) * 0.05))); }
    shadow.position.set(pos.x, 0.012, pos.z);
    const h = Math.max(0, pos.y - R);
    shadow.scale.setScalar(1 + h * 0.7);
    shMat.opacity = 0.65 / (1 + h * 1.6);
    shadow.visible = mesh.visible && pos.z > -2.2;
  }

  function strikeK() {
    if (stT >= ST_END) return 0;
    if (stT < ST_SQUASH) { const u = stT / ST_SQUASH; return stAmp * (1 - u * u); }
    return -0.22 * stAmp * Math.sin(Math.PI * (stT - ST_SQUASH) / (ST_END - ST_SQUASH)); // small stretch on the way out
  }

  function squash(dt) {
    sqT += dt; stT += dt;
    const k = stT < ST_END ? strikeK() : sqT < 0.2 ? sqAmp * Math.cos(sqT * 34) * Math.exp(-sqT * 18) : 0;
    qt.setFromUnitVectors(UP, sqAxis);
    squashG.quaternion.copy(qt); unG.quaternion.copy(qt).invert();
    if (k) squashG.scale.set(1 + k * 0.55, 1 - k, 1 + k * 0.55); else squashG.scale.copy(ONE);
  }

  function drawGhost(dt) {
    if (!gN) return;
    if (!still()) march = (march + dt * 0.9) % 1;
    const cam = eng.camera.position, lensK = Math.tan((eng.camera.fov || 60) * Math.PI / 360) / 0.6; // same size through any lens
    const n = Math.min(G, Math.max(2, Math.floor(gLen / 0.55))), step = gLen / n;
    let seg = 1;
    for (let i = 0; i < n; i++) {
      const d = 0.4 + (i + march) * step;
      if (d > gLen) { m4.makeScale(0, 0, 0); dots.setMatrixAt(i, m4); continue; }
      while (seg < gN - 1 && gCum[seg] < d) seg++;
      const span = gCum[seg] - gCum[seg - 1] || 1, f = Math.min(1, Math.max(0, (d - gCum[seg - 1]) / span)), a = (seg - 1) * 3;
      v1.set(gPts[a] + (gPts[a + 3] - gPts[a]) * f, gPts[a + 1] + (gPts[a + 4] - gPts[a + 1]) * f, gPts[a + 2] + (gPts[a + 5] - gPts[a + 2]) * f);
      // near-constant screen size, tapering towards the end (the arc is a hint, not the full answer)
      const s = Math.min(0.075, v1.distanceTo(cam) * 0.0052 * lensK) * (1 - 0.6 * d / gLen);
      v3.setScalar(s); qt.identity(); m4.compose(v1, qt, v3); dots.setMatrixAt(i, m4);
    }
    dots.count = n; dots.instanceMatrix.needsUpdate = true;
  }

  // runs every engine frame: particles and arc; the trail ages here only when nobody is feeding the ball
  const onUpdate = dt => {
    // a strike nobody feeds afterwards still lets go (longer than the largest hit-stop)
    idle = fed ? 0 : idle + dt;
    if (stT < ST_END && idle > 0.25) squash(dt);
    if (!fed) { clock += dt; drawTrail(); }
    fed = false;
    if (spraying && !still()) { acc += dt * M * 1.6; const n = acc | 0; acc -= n; if (n) emit(n, 0.6, 0.25); }
    updateDrops(dt); drawGhost(dt);
  };
  const off = eng.onUpdate ? eng.onUpdate(onUpdate) : null;
  let dead = false;

  const api = {
    mesh, group: root,
    setState(s, dt = 1 / 60) {
      if (!s) return;
      prev.copy(pos); get3(s.p, pos);
      const jumped = prev.distanceToSquared(pos) > 16; // teleport (replay restart)
      if (jumped) { count = 0; pVel.set(0, 0, 0); }
      if (s.v) get3(s.v, vel); else if (dt > 1e-5 && !jumped) vel.copy(pos).sub(prev).divideScalar(dt); else if (jumped) vel.set(0, 0, 0);
      if (s.w) get3(s.w, spin); else spin.set(0, 0, 0);
      const wl = spin.length();
      if (wl > 1e-3 && dt > 0 && (vel.lengthSq() > 0.04 || pos.y > R + 0.02)) {
        qt.setFromAxisAngle(axis.copy(spin).divideScalar(wl), wl * dt);
        ball.quaternion.premultiply(qt).normalize();
      }
      // a sudden change of velocity is a strike or an impact: squash along it
      v1.copy(vel).sub(pVel);
      const dvl = v1.length();
      if (!jumped && dvl > 3.5 && dt > 0) {
        sqAxis.copy(v1).divideScalar(dvl);
        if (stT >= ST_END) { sqT = 0; sqAmp = Math.min(0.3, dvl * 0.011) * (still() ? 0.3 : 1); } // the strike squash owns its window
        if (!still()) emit(Math.min(M >> 1, dvl * 3 | 0), 1.6, 0.15);
      }
      pVel.copy(vel);
      if (dt > 0) { clock += dt; squash(dt); }
      if (emitting && !jumped && dt > 0) {
        // fill gaps so fast kicks still draw a smooth curve
        const d = prev.distanceTo(pos);
        if (d > 0.04) {
          if (d > 0.5) { v3.copy(pos); pos.lerpVectors(prev, v3, 0.5); push(); pos.copy(v3); }
          push();
        }
      }
      place(); drawTrail(); fed = true;
    },
    reset(p) {
      get3(p, pos); if (pos.y < R) pos.y = R;
      prev.copy(pos); vel.set(0, 0, 0); pVel.set(0, 0, 0); spin.set(0, 0, 0);
      count = 0; emitting = false; spraying = false; ribbon.visible = false;
      dl.fill(0); dLive = M; updateDrops(0); sqT = 1; stT = 1; squash(0);
      ball.quaternion.identity(); glow.value = 0; mesh.visible = true; place();
    },
    trail: {
      start(name = 'curl') {
        tColor.set(TRAIL[name] ?? name); glowCol.value.copy(tColor);
        emitting = true; count = 0; glow.value = 0.6; push();
      },
      stop() { emitting = false; glow.value = 0; },
      clear() { emitting = false; halo.visible = false; glow.value = 0; count = 0; ribbon.visible = false; }
    },
    spray(on) { spraying = !!on; },
    // boot contact: flatten along the kick at once. dir is optional; default is the ball velocity, else towards goal.
    strike(power = 0.75, dir) {
      const p = Math.min(1, Math.max(0, Number.isFinite(power) ? power : 0.75));
      if (dir) get3(dir, sqAxis); else if (vel.lengthSq() > 1) sqAxis.copy(vel); else sqAxis.set(-pos.x, 0, -pos.z);
      if (sqAxis.lengthSq() < 1e-6) sqAxis.set(0, 0, -1);
      sqAxis.normalize();
      stT = 0; sqT = 1; idle = 0; stAmp = (0.2 + 0.18 * p) * (still() ? 0.3 : 1);
      squash(0);
    },
    setGlow(v) { glow.value = v === true ? 1 : +v || 0; },
    ghost: {
      // points: Float32Array xyz; count = number of points
      show(points, n) {
        gN = Math.min(512, n ?? (points.length / 3 | 0), points.length / 3 | 0);
        if (gN < 2) { api.ghost.hide(); return; }
        gPts = points; gCum[0] = 0;
        for (let i = 1; i < gN; i++) {
          const a = i * 3;
          gCum[i] = gCum[i - 1] + Math.hypot(points[a] - points[a - 3], points[a + 1] - points[a - 2], points[a + 2] - points[a - 1]);
        }
        gLen = gCum[gN - 1]; dots.visible = true; drawGhost(0);
      },
      hide() { gN = 0; dots.count = 0; dots.visible = false; }
    },
    dispose() {
      if (dead) return; dead = true;
      if (typeof off === 'function') off();
      root.removeFromParent();
      for (const o of [geo, mat, tex, shGeo, shMat, shTex, tGeo, tMat, hMat, dGeo, dMat, gGeo, gMat, drops, dots]) o.dispose();
    }
  };
  eng.scene?.add(root);
  api.reset([0, R, 24]);
  return api;
}
