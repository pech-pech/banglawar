// world.js: joins every 3D module into one scene and poses it from plain data. INTEGRATOR.
import * as THREE from 'three';
import { uv, float, vec3, attribute, length, smoothstep } from 'three/tsl';
import { createStadium } from './stadium.js';
import { createWeather } from './weather.js';
import { createBall } from './ball.js';
import { createFx } from './fx.js';
import { createCam } from './cam.js';
import { createPlayer } from './rig.js';
import { createAids } from './aids.js';
import { createProps } from './props.js';
import { createAnimator, driveKeeper, driveWall, kickTimeline } from './anim.js';

const KEEPERS = 2, WALL = 6;
const DEF_KITS = { kicker: ['#19c3b1', '#f2ead8'], keeper: ['#f2b84b', '#1a2030'], wall: ['#e0465a', '#23262e'] };

export async function createWorld(eng, { T, quality = 'med', seed = 7, pause = async () => {}, onProgress = () => {} }) {
  const { scene } = eng;
  const total = 8 + 1 + KEEPERS + WALL;
  let n = 0;
  const part = async (label, make) => {
    onProgress(n++ / total, label);
    await pause();
    const made = make();
    if (made && made.group && !made.group.parent) scene.add(made.group);
    if (made && made.mesh && !made.mesh.parent) scene.add(made.mesh);
    return made;
  };

  const stadium = await part('Lighting the ground', () => createStadium(eng, { quality, seed }));
  const weather = await part('Calling the rain', () => createWeather(eng, { quality, seed }));
  const ball = await part('Inflating the ball', () => createBall(eng, { quality }));
  const fx = await part('Rigging effects', () => createFx(eng, { quality }));
  const cam = await part('Placing cameras', () => createCam(eng, T));

  const aids = await part('Chalking the lines', () => createAids(eng));
  const props = await part('Putting the cones out', () => createProps(eng));
  // Both stay visible, under the ground, until the first frame: the warm-up draw then builds their shaders too.
  let parked = true;
  aids.group.position.y = props.group.position.y = -60;
  function unpark() { parked = false; aids.group.position.y = props.group.position.y = 0; aids.hide(); props.hide(); }

  // ---- players -------------------------------------------------------------------------------------------------------
  // A slot owns one player and its animator, and is rebuilt only when its kit changes.
  const slot = (role, i) => ({ role, i, key: '', player: null, anim: null });
  const kicker = slot('kicker', 0);
  const keepers = Array.from({ length: KEEPERS }, (_, i) => slot('keeper', i));
  const wall = Array.from({ length: WALL }, (_, i) => slot('wall', i));
  const slots = [kicker, ...keepers, ...wall];
  let onContact = null;

  function fill(s, kit, height) {
    const key = kit.join();
    if (s.key === key) return false;
    if (s.player) { scene.remove(s.player.group); s.player.dispose?.(); }
    s.player = createPlayer(eng, {
      role: s.role, kit, number: s.role === 'kicker' ? 10 : s.role === 'keeper' ? (s.i ? 13 : 1) : 2 + s.i, height, seed: seed * 31 + s.i * 7 + s.role.length, quality,
    });
    if (!s.player.group.parent) scene.add(s.player.group);
    s.anim = createAnimator(s.player);
    if (s.role === 'kicker') s.anim.on?.('contact', () => onContact && onContact());
    s.key = key;
    return true;
  }
  const heightOf = (s) => (s.role === 'kicker' ? 1.82 : s.role === 'keeper' ? 1.92 - s.i * 0.03 : 1.78 + ((s.i * 37) % 11) / 100);
  for (const s of slots) await part('Teams out of the tunnel', () => { fill(s, DEF_KITS[s.role], heightOf(s)); s.player.group.visible = false; return null; });
  onProgress(1, 'Ready');

  // ---- soft contact shadows: one instanced draw, feet and hips of every player (the ball has its own) ------------------------------------
  const BLOBS = slots.length * 3;
  const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(BLOBS), 1); fade.setUsage(THREE.DynamicDrawUsage);
  blobGeo.setAttribute('aFade', fade);
  const blobMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  blobMat.colorNode = vec3(0.004, 0.012, 0.008);
  blobMat.opacityNode = float(1).sub(smoothstep(0.0, 1.0, length(uv().sub(0.5).mul(2)))).pow(1.4).mul(attribute('aFade', 'float'));
  blobMat.polygonOffset = true; blobMat.polygonOffsetFactor = -2; blobMat.polygonOffsetUnits = -2;
  const blobs = new THREE.InstancedMesh(blobGeo, blobMat, BLOBS);
  blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);
  const bm = new THREE.Matrix4(), bp = new THREE.Vector3();
  function blob(i, x, y, z, w, d, top, k) {
    const a = Math.max(0, 1 - Math.max(0, y) / top);
    bm.makeScale(w * (1.5 - a * 0.5), 1, d * (1.5 - a * 0.5)); bm.setPosition(x, 0.012, z);
    blobs.setMatrixAt(i, bm); fade.array[i] = k * a * a;
  }
  function updateBlobs() {
    let i = 0;
    for (const s of slots) {
      const on = s.player.group.visible, b = s.player.bones;
      for (const f of [b.footL, b.footR]) {
        if (on) { f.getWorldPosition(bp); blob(i, bp.x, bp.y - 0.09, bp.z, 0.42, 0.42, 0.6, 0.7); } else fade.array[i] = 0;
        i++;
      }
      if (on) { b.hips.getWorldPosition(bp); blob(i, bp.x, bp.y - 0.15, bp.z, 1.25, 1.0, 2.2, 0.8); } else fade.array[i] = 0;
      i++;
    }
    blobs.instanceMatrix.needsUpdate = true; fade.needsUpdate = true;
  }

  // ---- one kick ------------------------------------------------------------------------------------------------------
  let node = null, faceYaw = 0, wet = 0;
  const goalYaw = (nd) => Math.atan2(0 - nd.ball.x, nd.ball.z); // + = toward +x, from the ball to the goal centre

  async function setKick(setup) {
    if (parked) unpark();
    node = setup.node;
    const kits = { ...DEF_KITS, ...(setup.kits || {}) };
    for (const s of slots) if (fill(s, kits[s.role] || DEF_KITS[s.role], heightOf(s))) { s.player.group.visible = false; await pause(); }
    wet = node.wet ?? 0;
    stadium.setWet?.(Math.max(0.25, wet)); // admin default: the pitch is always a little wet, for the floodlight reflections
    weather.setRain(Math.min(1, (node.rain ?? 0) * T.rainMul));
    weather.setWind((node.wind?.x || 0) * T.windMul, (node.wind?.z || 0) * T.windMul);
    for (const s of slots) s.player.setWet?.(Math.max(0.2, wet));
    faceYaw = goalYaw(node);
    const g = kicker.player.group;
    g.visible = true;
    g.position.set(node.ball.x, 0, node.ball.z);
    g.rotation.y = -faceYaw;
    for (const x of slots) x.anim.reset?.(); // no carried root motion from the last kick
    kicker.anim.play('idle_ready', { fade: 0 });
    resetBall();
    stadium.setBallSpot?.(node.ball.x, node.ball.z);
    cam.setAnchors({ ball: [node.ball.x, 0.11, node.ball.z], keeper: node.keeper && node.type !== 'train' ? [node.keeper.startX || 0, 1.2, 0.5] : null });
  }
  const hip = new eng.THREE.Vector3(), hipOut = [0, 1, 24];
  /** Where the kicker's hips are now (the celebration camera orbits this). */
  function kickerPos() { kicker.player.bones.hips.getWorldPosition(hip); hipOut[0] = hip.x; hipOut[1] = hip.y; hipOut[2] = hip.z; return hipOut; }
  function resetBall() {
    ball.reset([node.ball.x, 0.11, node.ball.z]);
    ball.trail?.clear?.();
    ball.spray?.(false);
  }
  /** Turn the run-up so the strike goes along the aimed line. */
  const setKickYaw = (yaw) => { kicker.player.group.rotation.y = -(faceYaw + yaw); };

  function poseKeepers(states, dt) {
    for (let i = 0; i < keepers.length; i++) {
      const s = keepers[i], st = states[i];
      s.player.group.visible = !!st;
      if (st) driveKeeper(s.player, s.anim, st, dt);
    }
  }
  function poseWall(players, dt, ballPos) {
    const dummies = node?.drill?.id === 'wall'; // props.js draws mannequins there
    for (let i = 0; i < wall.length; i++) {
      const s = wall[i], st = players[i];
      s.player.group.visible = !!st && !dummies;
      if (st && !dummies) { st.i ??= i; driveWall(s.player, s.anim, st, dt, ballPos); } // same man, same habits, live and in the replay
    }
  }
  /** Everything that lives without the game: crowd, rain, breathing. playerDt = 0 holds the kicker (hit-stop). */
  function update(dt, t, playerDt = dt) {
    stadium.update(dt, t, eng.camera);
    weather.update(dt, t, eng.camera);
    fx.update?.(dt, t);
    if (parked) unpark();
    aids.update(dt);
    if (node) { if (playerDt > 0) kicker.anim.update(playerDt); updateBlobs(); } // the animator also poses the player
  }
  const dispose = () => { for (const m of [stadium, weather, ball, fx, cam, aids, props]) m.dispose?.(); for (const s of slots) s.player.dispose?.(); scene.remove(blobs); blobGeo.dispose(); blobMat.dispose(); blobs.dispose(); };

  return { stadium, weather, ball, fx, cam, aids, props, kicker, keepers, wall, setKick, setKickYaw, kickerPos, resetBall, poseKeepers, poseWall, update, kickTimeline, dispose,
    set onContact(fn) { onContact = fn; }, get node() { return node; }, get faceYaw() { return faceYaw; } };
}
