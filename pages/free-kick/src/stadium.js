// stadium.js: joins pitch.js (turf, lines, goal, net) and stands.js (bowl, crowd, lights, sky).
import * as THREE from 'three';
import { createPitch } from './pitch.js';
import { createStands } from './stands.js';

export function createStadium(eng, opts = {}) {
  const o = { quality: eng.quality || 'med', seed: 1, ...opts };
  const stands = createStands(eng, o);
  const pitch = createPitch(eng, o);
  const group = new THREE.Group();
  group.name = 'stadium';
  group.add(pitch.group, stands.group);
  eng.scene.add(group);
  return {
    group,
    update(dt, t, camera) { pitch.update(dt, t, camera); stands.update(dt, t, camera); },
    setWet(v) { pitch.setWet(v); stands.setWet?.(v); },
    setCrowdMood(m) { stands.setCrowdMood(m); },
    cheer(strength) { stands.cheer(strength); },
    groan(strength) { stands.groan?.(strength); },
    setCrowdFill(f) { stands.setCrowdFill?.(f); },
    netImpulse(p, v) { pitch.netImpulse(p, v); },
    netPocket() { return pitch.netPocket(); },
    lightsFlicker(duration) { pitch.lightsFlicker(duration); stands.lightsFlicker(duration); },
    setBallSpot(x, z) { pitch.setBallSpot(x, z); },
    dispose() { pitch.dispose(); stands.dispose(); group.removeFromParent(); },
  };
}
