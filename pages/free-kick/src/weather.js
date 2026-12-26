// Rain streaks, ripple rings, splash pool, floodlight shafts, mist sheets, wind sock.
// Rain and ripples are moved fully in the vertex node; update() only advances uniforms.
import * as THREE from 'three';
import { float, vec2, vec3, attribute, uniform, positionGeometry, positionWorld, normalWorld, cameraPosition, instanceIndex, uv, varying, normalize, cross, length, hash, floor, fract, mod, max, abs, sin, dot, smoothstep, mx_noise_float } from 'three/tsl';
import { rng } from './rng.js';
import { makePool, DOT, FLAT_RING } from './fx.js';

const COUNTS = {
  low: { rain: 1200, ripple: 90, splash: 90, mist: 2 },
  med: { rain: 4000, ripple: 220, splash: 160, mist: 3 },
  high: { rain: 6400, ripple: 420, splash: 280, mist: 5 },
};
// Floodlight mast heads (same positions as `banks` in stands.js)
const BANKS = [[-19, 36.5, -30], [19, 36.5, -30], [-34, 33, 30], [34, 33, 30]];
const BOX = [28, 14, 30]; // rain volume around the camera

function quad(count) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = count;
  return g;
}
const additive = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });

export function createWeather(eng, { quality = 'med', seed = 11 } = {}) {
  const n = COUNTS[quality] || COUNTS.med;
  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'weather';
  const disposables = [];
  const add = (mesh) => { group.add(mesh); disposables.push(mesh.geometry, mesh.material); return mesh; };

  const uTime = uniform(0), uRain = uniform(1), uDrift = uniform(new THREE.Vector3()), uDir = uniform(new THREE.Vector3(0, -1, 0));
  const uCentre = uniform(new THREE.Vector3(0, BOX[1] / 2, 18)), uWind = uniform(new THREE.Vector2());
  const box = vec3(...BOX);

  // ---- rain streaks ----
  const rainGeo = quad(n.rain);
  const seeds = new Float32Array(n.rain * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = r();
  rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  const rainMat = additive();
  {
    const s = attribute('aSeed', 'vec4');
    // speed factor is a multiple of 0.05 so that the drift can wrap at 20 boxes without a jump
    const factor = floor(s.w.mul(9)).mul(0.05).add(0.8);
    const lo = uCentre.sub(box.mul(0.5));
    const p = mod(s.xyz.mul(box).add(uDrift.mul(factor)).sub(lo), box).add(lo);
    const toCam = cameraPosition.sub(p);
    const d = length(toCam);
    const side = normalize(cross(uDir, toCam));
    const width = d.mul(0.0012).clamp(0.005, 0.032);
    rainMat.positionNode = p.add(side.mul(positionGeometry.x).mul(width)).add(uDir.mul(positionGeometry.y).mul(factor.mul(0.5)));
    const fade = smoothstep(2.0, 7.0, d).mul(smoothstep(14.0, 34.0, d).mul(0.72).oneMinus()).mul(smoothstep(0.0, 0.5, p.y));
    const vFade = varying(fade.mul(s.w.mul(0.6).add(0.55)));
    const along = varying(positionGeometry.y.add(0.5));
    rainMat.colorNode = vec3(0.6, 0.74, 1.0);
    rainMat.opacityNode = vFade.mul(along.mul(along.oneMinus()).mul(4)).mul(uRain).mul(0.3);
  }
  const rain = add(new THREE.Mesh(rainGeo, rainMat));
  rain.frustumCulled = false;
  rain.renderOrder = 10;

  // ---- ripple rings on the wet ground ----
  const ripGeo = quad(n.ripple);
  const ripMat = additive();
  {
    const id = float(instanceIndex);
    const rate = hash(instanceIndex).mul(0.8).add(1.4);
    const clock = uTime.mul(rate).add(hash(instanceIndex.add(7919)));
    const cycle = floor(clock), k = fract(clock);
    const key = id.add(mod(cycle, 512).mul(n.ripple));
    const w = vec2(22, 26);
    const lo = vec2(uCentre.x, uCentre.z).sub(w.mul(0.5));
    const at = mod(vec2(hash(key), hash(key.add(100003))).mul(w).sub(lo), w).add(lo);
    const size = k.mul(0.26).add(0.04);
    ripMat.positionNode = vec3(at.x.add(positionGeometry.x.mul(size)), 0.018, at.y.add(positionGeometry.y.mul(size)));
    const vK = varying(k), q = varying(positionGeometry.xy.mul(2));
    const ring = smoothstep(0.0, 0.22, abs(length(q).sub(0.75))).oneMinus();
    ripMat.colorNode = vec3(0.55, 0.7, 0.95);
    ripMat.opacityNode = ring.mul(vK.oneMinus().mul(vK.oneMinus())).mul(uRain).mul(0.35);
  }
  const ripples = add(new THREE.Mesh(ripGeo, ripMat));
  ripples.frustumCulled = false;

  // ---- splash pool ----
  const pool = makePool(n.splash, false);
  group.add(pool.mesh);

  // ---- floodlight shafts ----
  const shaftMat = additive();
  shaftMat.side = THREE.FrontSide;
  {
    const view = normalize(cameraPosition.sub(positionWorld));
    const edge = abs(dot(normalize(normalWorld), view)).pow(3);
    const h = uv().y; // 1 at the lamp, 0 at the far end
    const dust = mx_noise_float(positionWorld.mul(0.22).add(vec3(uWind.x, -0.6, uWind.y).mul(uTime.mul(0.12)))).mul(0.35).add(0.75);
    shaftMat.colorNode = vec3(0.66, 0.78, 1.0);
    shaftMat.opacityNode = edge.mul(smoothstep(0.0, 0.55, h)).mul(h.mul(0.6).add(0.4)).mul(dust).mul(uRain.mul(0.5).add(0.5)).mul(0.15);
  }
  const up = new THREE.Vector3(0, 1, 0), from = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3();
  for (const [x, y, z] of BANKS) {
    from.set(x, y, z);
    to.set(x * 0.12, 0, z < 0 ? 4 : 20);
    dir.subVectors(from, to);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(1.1, 6.5, len, 24, 1, true);
    const mesh = add(new THREE.Mesh(geo, shaftMat));
    mesh.position.addVectors(from, to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    mesh.renderOrder = 8;
  }

  // ---- mist sheets (behind the goal and along the far sides, never in front of the goal) ----
  const SHEETS = [[0, 2.2, -5.5, 44, 6, 0], [-22, 2.5, 10, 36, 7, Math.PI / 2], [22, 2.5, 10, 36, 7, Math.PI / 2], [0, 4, -11, 60, 11, 0], [0, 6, -17, 70, 15, 0]];
  for (let i = 0; i < n.mist; i++) {
    const [x, y, z, w, h, ry] = SHEETS[i];
    const mat = additive();
    const p = positionWorld.mul(vec3(0.14, 0.42, 0.14)).add(vec3(uWind.x, 0, uWind.y).mul(uTime.mul(-0.03))).add(vec3(uTime.mul(0.04), i * 7.3, 0));
    const puff = smoothstep(-0.2, 0.7, mx_noise_float(p).add(mx_noise_float(p.mul(2.3)).mul(0.5)));
    const q = uv();
    const edge = smoothstep(0.0, 0.25, q.x).mul(smoothstep(0.75, 1.0, q.x).oneMinus()).mul(smoothstep(0.3, 1.0, q.y).oneMinus()).mul(smoothstep(0.0, 0.12, q.y));
    mat.colorNode = vec3(0.45, 0.56, 0.78);
    mat.opacityNode = puff.mul(edge).mul(smoothstep(0.0, 1.4, positionWorld.y)).mul(uRain.mul(0.5).add(0.5)).mul(0.14);
    const mesh = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.renderOrder = 7;
  }

  // ---- wind sock behind the goal line, left of the net ----
  const sock = new THREE.Group();
  sock.position.set(-6.1, 0, -2.0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 3, 8), new THREE.MeshStandardNodeMaterial({ color: 0xc9ced8, roughness: 0.4, metalness: 0.5 }));
  pole.position.y = 1.5;
  sock.add(pole);
  disposables.push(pole.geometry, pole.material);
  const uDroop = uniform(-1.3);
  const cloth = new THREE.CylinderGeometry(0.07, 0.19, 1.15, 14, 10, true);
  cloth.rotateZ(-Math.PI / 2); // narrow end toward +x
  cloth.translate(0.575, 0, 0);
  const sockMat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75 });
  {
    const x = positionGeometry.x, s = x.div(1.15);
    const flutter = sin(uTime.mul(11).sub(s.mul(7))).mul(s).mul(0.07).mul(uDroop.add(1.4).clamp(0, 1));
    const ang = uDroop.mul(s.mul(0.45).add(0.65));
    const yy = positionGeometry.y;
    sockMat.positionNode = vec3(
      x.mul(ang.cos()).sub(yy.mul(ang.sin())),
      x.mul(ang.sin()).add(yy.mul(ang.cos())).add(flutter),
      positionGeometry.z.add(flutter),
    );
    const stripe = varying(floor(s.mul(4.999)).mod(2));
    const col = stripe.lessThan(0.5).select(vec3(0.75, 0.05, 0.09), vec3(0.85, 0.8, 0.68));
    sockMat.colorNode = col;
    sockMat.emissiveNode = col.mul(0.18);
  }
  const clothMesh = new THREE.Mesh(cloth, sockMat);
  clothMesh.position.y = 2.95;
  clothMesh.frustumCulled = false;
  sock.add(clothMesh);
  disposables.push(cloth, sockMat);
  group.add(sock);

  eng.scene.add(group);

  // ---- state ----
  let rainLevel = 1, windX = 0, windZ = 0, time = 0;
  const fwd = new THREE.Vector3(), want = new THREE.Vector3();
  const drift = uDrift.value;
  const wrap = [BOX[0] * 20, BOX[1] * 20, BOX[2] * 20];

  function applyRain() {
    const level = Math.min(1.5, Math.max(0, rainLevel));
    const count = Math.round(n.rain * Math.min(1, level));
    rain.geometry.instanceCount = Math.max(1, count);
    ripples.geometry.instanceCount = Math.max(1, Math.round(n.ripple * Math.min(1, level)));
    rain.visible = ripples.visible = count > 0;
    uRain.value = Math.min(1.25, 0.45 + level * 0.55) * (level > 0 ? 1 : 0);
  }
  applyRain();

  const X = (p) => (p.x !== undefined ? p.x : p[0]);
  const Z = (p) => (p.z !== undefined ? p.z : p[2]);

  return {
    group,
    // 0..1 (caller already applies T.rainMul)
    setRain(v) { rainLevel = +v || 0; applyRain(); },
    // metres per second: setWind({x,z}) or setWind(x, z)
    setWind(w, z) {
      if (typeof w === 'number') { windX = w; windZ = z || 0; } else { windX = w?.x ?? 0; windZ = w?.z ?? 0; }
    },
    update(dt, t, camera = eng.camera) {
      time += dt;
      uTime.value = time;
      const vx = windX * 0.7, vy = -11, vz = windZ * 0.7;
      drift.x = (drift.x + vx * dt + wrap[0]) % wrap[0];
      drift.y = (drift.y + vy * dt + wrap[1]) % wrap[1];
      drift.z = (drift.z + vz * dt + wrap[2]) % wrap[2];
      uDir.value.set(vx, vy, vz).normalize();
      uWind.value.set(windX, windZ);
      // rain box sits ahead of the camera
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      fwd.normalize();
      want.copy(camera.position).addScaledVector(fwd, 12);
      uCentre.value.set(want.x, BOX[1] / 2, want.z);
      // wind sock: droops when calm, stands out at 8 m/s and up
      const speed = Math.hypot(windX, windZ);
      uDroop.value = -1.3 + 1.22 * Math.min(1, speed / 8);
      if (speed > 0.05) sock.children[1].rotation.y = Math.atan2(-windZ, windX);
      pool.update(dt);
    },
    // water splash on the ground (ball bounce, studs, landing). strength 0..1+
    splash(p, strength = 0.6) {
      const x = X(p), z = Z(p), s = Math.min(1.5, Math.max(0.1, strength));
      pool.emit(x, 0.02, z, 0, 0, 0, 0.45, 0.3, 0.4, 0.55, 0.3 + s * 0.55, 0, 1, 0, FLAT_RING);
      for (let i = 0, num = Math.round(8 + 16 * s); i < num; i++) {
        const a = r() * Math.PI * 2, h = (0.4 + r()) * (0.5 + s);
        pool.emit(x, 0.04, z, Math.cos(a) * h, (1 + r() * 2) * (0.5 + s * 0.6), Math.sin(a) * h,
          0.25 + r() * 0.35, 0.6, 0.72, 0.9, 0.018 + r() * 0.022, 9.8, 1, 0.02, DOT);
      }
    },
    dispose() {
      group.removeFromParent();
      for (const d of disposables) d.dispose();
      pool.dispose();
    },
  };
}
