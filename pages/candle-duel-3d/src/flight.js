// One bolt in the air: rides the arc, tests the Dementors where it crosses the back plane, else flies on into the dark.
import * as THREE from '../vendor/three.module.js';
import { D_BACK } from './stage.js';
import { arcTo, arcPoint } from './aim.js';
import { lift } from './fxkit.js';

const TAIL = 0.45; // s of flight after a miss

export function createFlight(ctx, scene) {
  const made = new Map(), warmed = new Set(), from = new THREE.Vector3(), p = new THREE.Vector3(), dir = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0, -1);
  const arc = {}, hitAt = new THREE.Vector3();
  let inst = null, id = '', t = 0, tb = 0, g = 0, active = false, tail = false;

  function spellNow() {
    const list = ctx.spells || [];
    return list.find(s => s && s.id === ctx.save?.spell) || list[0] || null;
  }
  function instance(mod) {
    let s = made.get(mod.id);
    if (!s) { s = mod.create(ctx.fx); s.root.visible = false; scene.add(lift(s.root)); made.set(mod.id, s); }
    return s;
  }
  const setK = k => { if (ctx.fx) ctx.fx.k = k; };
  function place(dt, time, fade) {
    const k = Math.min(1, Math.max(0.1, -p.z / D_BACK));
    setK(k);
    inst.root.position.copy(p);
    inst.root.scale.setScalar(k * fade);
    dir.set(arc.vx, arc.vy - g * t, arc.vz).normalize();
    inst.root.quaternion.setFromUnitVectors(fwd, dir);
    inst.update?.(dt, time);
    inst.trail?.(p.x, p.y, p.z, dt, time);
    setK(1);
  }
  function stop() {
    active = tail = false;
    if (inst) inst.root.visible = false;
  }
  function arrive() {
    arcPoint(from, arc, g, tb, hitAt);
    const i = ctx.dementors ? ctx.dementors.hitTest(hitAt.x, hitAt.y, ctx.cfg.aimAssist) : -1;
    active = false;
    if (i >= 0) {
      const st = ctx.duel?.state;
      let right = st?.owner ? st.owner[st.correctPos] === i : true;
      stop(); // before onHit, which may call clear() or cast()
      const hitSpell = inst, hitId = id;
      const said = api.onHit?.(i, hitAt);
      if (typeof said === 'boolean') right = said;
      setK(1);
      hitSpell.burst?.(hitAt.x, hitAt.y, hitAt.z, right);
      ctx.bus?.emit('hit', { i, right, spell: hitId });
    } else {
      tail = true;
      api.onMiss?.();
      ctx.bus?.emit('miss', {});
    }
  }

  const api = {
    onHit: null, onMiss: null,
    get active() { return active; },
    // false while a bolt is still on its way to the back plane
    cast(src, target, power = 1) {
      if (active) return false;
      const mod = spellNow();
      if (!mod) return false;
      stop();
      if (id && id !== mod.id) inst?.reset?.(); // hands its trail strips back to the pool
      inst = instance(mod); id = mod.id;
      inst.reset?.();
      from.copy(src); p.copy(src);
      g = ctx.cfg.gravity;
      arcTo(from, target, ctx.cfg.boltSpeed, g, arc);
      // z is linear in time, so the back-plane crossing is exact
      tb = arc.vz < -1e-3 ? (-D_BACK - from.z) / arc.vz : arc.T;
      t = 0; active = true;
      api.power = power;
      inst.root.visible = true;
      place(0, 0, 1);
      return true;
    },
    /** Compile the chosen spell's shaders before the first cast (called at duel start). */
    warm() {
      const mod = spellNow(), r = ctx.renderer;
      if (!mod || !r || warmed.has(mod.id)) return;
      warmed.add(mod.id);
      const s = instance(mod);
      s.root.visible = true;
      ctx.fx.warm(() => { s.burst?.(0, -60, -D_BACK, true); s.burst?.(0, -60, -D_BACK, false); });
      r.compile(scene, ctx.camera);
      s.root.visible = false;
      s.reset?.(); ctx.fx.clear();
    },
    clear() { stop(); inst?.reset?.(); },
    resize() {},
    update(dt, time = 0) {
      if (!active && !tail) return;
      t += dt;
      if (active && t >= tb) {
        const tNow = t;
        t = tb; arcPoint(from, arc, g, tb, p); place(dt, time, 1);
        arrive();
        t = tNow;
        return;
      }
      const over = tail ? (t - tb) / TAIL : 0;
      if (over >= 1) { stop(); return; }
      arcPoint(from, arc, g, t, p);
      place(dt, time, 1 - over * over);
    },
  };
  return api;
}
