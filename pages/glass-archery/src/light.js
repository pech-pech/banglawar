// Sun, sky light and the live light uniforms (owner L). The only two lights of the scene.
import * as THREE from 'three';
import { BIG, SUN, YARD, WALL_H, BLOCK_H, OUTDOOR, NEW_WORLD, WORLD, mulberry32, clamp } from './layout.js';

export function createLight(ctx) {
  const { scene, U } = ctx;
  const base = { sun: U.uSunCol.value.clone(), sky: U.uSkyCol.value.clone(), gnd: U.uGndCol.value.clone() };
  const dir = new THREE.Vector3(...SUN), DIST = BIG ? 70 : 24;                 // Big: the lamp stands clear of the far hall

  // intensity PI: then lit colour = albedo * uSunCol * NdotL, the same rule every custom shader uses
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI);
  sun.name = 'sun'; sun.castShadow = true;
  const centre = new THREE.Vector3((YARD.x0 + YARD.x1) / 2, 0, (YARD.z0 + YARD.z1) / 2);
  sun.target.position.copy(centre);
  sun.position.copy(centre).addScaledVector(dir, DIST);
  scene.add(sun, sun.target);

  // Static frustum round the yard + 2 m. Near plane sits just before the far wall: its windows are uWinTex's job.
  const sc = sun.shadow.camera;
  sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const view = new THREE.Matrix4().lookAt(sun.position, centre, sc.up).setPosition(sun.position).invert();
  const box = new THREE.Box3(), p = new THREE.Vector3(), m = 2;
  for (const x of [YARD.x0 - m, YARD.x1 + m]) for (const z of [YARD.z0 - m, YARD.z1 + m]) for (const y of [0, Math.max(WALL_H, BLOCK_H) + 0.3])
    box.expandByPoint(p.set(x, y, z).applyMatrix4(view));
  sc.left = box.min.x; sc.right = box.max.x; sc.bottom = box.min.y; sc.top = box.max.y;
  sc.near = BIG ? 0.5 : Math.max(0.5, Math.min(-box.max.z, 24 - 9.4)); sc.far = -box.min.z + 0.5;
  sc.updateProjectionMatrix();
  sun.shadow.bias = BIG ? -0.0003 : -0.0006; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2.2;

  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, Math.PI);
  hemi.name = 'skylight';
  scene.add(hemi);

  const rnd = mulberry32((ctx.seed ^ 0x51a7) >>> 0), ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  const mipped = new WeakSet();
  const thin = NEW_WORLD ? 0.01 + 0.07 * WORLD.gap : 0.06;   // no clouds, no flicker
  let mapSize = 0;

  // soft window edges and disc edges read lower mips of the two light pictures
  function ensureMips(t) {
    if (!t || mipped.has(t)) return;
    mipped.add(t);
    if (t.isRenderTargetTexture || t.isCompressedTexture || (t.generateMipmaps && t.minFilter === THREE.LinearMipmapLinearFilter)) return;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.dispose(); t.needsUpdate = true;                  // dispose: storage must be re-made with room for mips
  }

  function update() {
    ensureMips(U.uWinTex.value); ensureMips(U.uGlassTex.value);
    const t = ctx.time;
    // thin clouds drifting past the sun, +-6 % (new worlds: by gap)
    const s = clamp(Math.sin(t * 0.23 + ph[0]) * 0.5 + Math.sin(t * 0.41 + ph[1]) * 0.3 + Math.sin(t * 0.97 + ph[2]) * 0.2, -1, 1);
    const k = 1 + thin * s;
    U.uSunCol.value.setRGB(base.sun.r * k, base.sun.g * (k + 0.012 * s), base.sun.b * (k + 0.03 * s));
    const h = 1 - 0.02 * s;
    U.uSkyCol.value.copy(base.sky).multiplyScalar(h);
    U.uGndCol.value.copy(base.gnd).multiplyScalar(1 + 0.04 * s);
    U.uSunDir.value.copy(dir);
    sun.color.copy(U.uSunCol.value);
    hemi.color.copy(U.uSkyCol.value); hemi.groundColor.copy(U.uGndCol.value);
  }

  function setTier(tier) {
    // fields: grass and ground shade themselves in closed form (field-land.js), only stones and discs read the map
    const size = (BIG ? [1536, 1536, 2048, 2048] : OUTDOOR ? [512, 1024, 1024, 1536] : [1024, 1024, 1536, 2048])[clamp(tier | 0, 0, 3)];
    if (size === mapSize) return;
    mapSize = size;
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.depthTexture?.dispose(); sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.needsUpdate = true;
  }

  setTier(ctx.tier ?? 2); update();
  return { update, setTier, sun, hemi, dir };
}
