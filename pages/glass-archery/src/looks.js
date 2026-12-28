// Projectile looks (owner I): which look is on the bow, S (what a look needs to know each frame), and when looks swap.
// 'classic' has no look object: bow.js and fx.js draw the old arrow. A look that is missing or throws falls back to it.
import { BOW, AH } from './layout.js';
import { LOOKS, nextLook, cleanLook } from './look-list.js';
import { save } from './save.js';

const FILES = {   // literal paths, so tools/bundle_game.mjs packs them all
  wasps: () => import('./looks/wasps.js'), fire: () => import('./looks/fire.js'), water: () => import('./looks/water.js'),
  butterflies: () => import('./looks/butterflies.js'), snowflake: () => import('./looks/snowflake.js'),
};
const END_S = 0.5, LINGER = 6;        // LINGER: s that a swapped-out look still draws its trail and bursts  // admin default
const yawOf = (dx, dz) => Math.atan2(-dx, -dz);

export async function createLooks(ctx) {
  const V3 = ctx.focus.constructor;   // THREE.Vector3 without importing THREE, so node can load this file
  const { bus, scene } = ctx, bow = () => ctx.api.bow;

  function makeS() {
    const S = {
      mode: 'idle', k: 0, pull: 0, pos: new V3(BOW.x, AH, BOW.z), dir: new V3(0, 0, -1), yaw: 0, s: 0, t: 0, speed: 0,
      path: null, burn: false, hold: 0, third: ctx.view === 'third' ? 1 : 0, calm: !!ctx.reduced, seed: 0,
      /** d metres behind the tip: along the flown path, straight back from the bow before its start. d < 0 looks ahead.
          o.jump = portals passed up to that point: two points with different counts must not be joined. Give `side` (such a
          count) to stay on that side of a portal: the line of its segment runs on straight into, or out of, the mouth. */
      at(d, o = {}, side) {
        const segs = S.path?.segs;
        if (!segs?.length) {
          o.x = S.pos.x - S.dir.x * d; o.y = S.pos.y; o.z = S.pos.z - S.dir.z * d; o.dx = S.dir.x; o.dz = S.dir.z; o.jump = 0; return o;
        }
        const u = Math.min(S.s - d, S.path.len); let j = segs.length - 1;
        while (j > 0 && segs[j].s0 > u) j--;
        let n = 0;
        if (S.path.jumps) {
          for (let i = 1; i <= j; i++) if (segs[i].jump) n++;
          if (side !== undefined) {
            while (n > side) if (segs[j--].jump) n--;
            while (n < side && j + 1 < segs.length) if (segs[++j].jump) n++;
          }
        }
        o.jump = n;
        const g = segs[j], q = u - g.s0;
        o.x = g.x + g.dx * q; o.y = AH; o.z = g.z + g.dz * q; o.dx = g.dx; o.dz = g.dz; return o;
      },
    };
    return S;
  }
  const entries = {};                 // state: '' | 'building' | 'ready' | 'broken' ; busy = s that old trail may still show
  for (const { id, color } of LOOKS) entries[id] = { id, color, S: makeS(), look: null, state: id === 'classic' ? 'ready' : '', busy: 0 };
  let picked = cleanLook(save.get('look')), cur = entries.classic, up = false, kit = null, kitWait = null;
  let flight = null, shots = 0, lastRt = ctx.rt || 0, lastTime = ctx.time, building = Promise.resolve();
  const spot = {};

  /* ---- build, once per look, at its first use ---- */
  function fail(e, err) {
    if (e.state === 'broken') return;
    e.state = 'broken'; e.busy = 0;
    console.error(`[glass] look ${e.id} failed`, err);
    if (e.look?.root) e.look.root.visible = false;
    if (cur !== e) return;            // else the old arrow takes over right where this one was
    const a = e.S, b = entries.classic.S; cur = entries.classic;
    b.pos.copy(a.pos); b.dir.copy(a.dir);
    for (const k of ['mode', 'k', 'pull', 'yaw', 's', 't', 'speed', 'path', 'burn', 'hold', 'third', 'calm', 'seed']) b[k] = a[k];
  }
  const call = (e, fn, ...a) => {
    if (e.state !== 'ready' || !e.look?.[fn]) return;
    try { e.look[fn](...a); } catch (err) { fail(e, err); }
  };
  /** Everything a maker function adds to the scene stays hidden until its programs are compiled (at boot the engine compiles all). */
  async function hidden(make) {
    const old = new Set(scene.children), made = await make(), fresh = scene.children.filter((o) => !old.has(o)), was = fresh.map((o) => o.visible);
    if (up && ctx.precompile) {
      for (const o of fresh) o.visible = false;
      for (const o of fresh) await ctx.precompile(o);
      fresh.forEach((o, i) => { o.visible = was[i]; });
    }
    return made;
  }
  async function build(e) {
    if (e.state || picked !== e.id) return;                       // tapped past it while another one was built
    e.state = 'building';
    try {
      const m = await FILES[e.id]();
      kit = await (kitWait ??= import('./look-kit.js').then((k) => hidden(() => k.makeKit(ctx))));
      const look = await hidden(async () => { const l = await m.createLook(ctx, kit); l.root.visible = false; scene.add(l.root); return l; });
      look.root.visible = false;
      look.setTier?.(ctx.tier);
      e.look = look; e.state = 'ready';
    } catch (err) { fail(e, err); }
  }
  const ensure = (e) => (building = building.then(() => build(e)).then(settle));

  /* ---- the switch ---- */
  /** The picked look takes the bow, unless a shot is still going on or the look is not built yet. */
  function settle() {
    const p = entries[picked], e = p.state === 'broken' ? entries.classic : p.state === 'ready' ? p : null;
    if (!e || e === cur || cur.S.mode === 'fly' || cur.S.mode === 'end') return;
    const a = cur.S; cur = e;
    const S = e.S; S.hold = a.hold; S.third = a.third;
    S.mode = 'idle'; toNock(S);
    a.mode = 'idle'; a.k = a.t = a.speed = a.pull = 0;
  }
  function pick(id) {
    id = cleanLook(id);
    if (id === picked) return id;
    picked = id; save.set('look', id);
    if (!entries[id].state) ensure(entries[id]); else settle();
    bus.emit('look', { id });
    return id;
  }

  /* ---- S ---- */
  const seedOf = (n) => { let h = Math.imul((ctx.stage?.seed ?? ctx.seed ?? 0) ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(n + 1, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
  function aim(S) {                   // tip, heading and pull from the bow
    const b = bow(), a = b?.arrow; if (!a) return;
    S.pos.copy(a.pos); S.dir.copy(a.dir); S.yaw = a.yaw ?? yawOf(a.dir.x, a.dir.z); S.pull = b.pull ?? ctx.aim?.pull ?? 0;
  }
  function toNock(S) {
    S.path = null; S.burn = false; S.s = S.speed = 0;
    aim(S);
    const m = bow()?.arrow?.visible && ctx.state !== 'end' ? 'nock' : 'idle';
    if (m !== S.mode) { S.mode = m; S.k = S.t = 0; }
    S.seed = seedOf(shots);           // the look of the coming shot, so nothing changes colour at the release
  }
  function sync(S, f) {               // on the path; s = the tip, which leaves the string a little ahead of f.s
    S.s = Number.isFinite(f.s) ? bow()?.tipS?.(f) ?? f.s : S.s; S.speed = f.speed || 0; S.burn = !!f.burn;
    S.at(0, spot); S.pos.set(spot.x, AH, spot.z); S.dir.set(spot.dx, 0, spot.dz);
  }
  function begin(f) {
    if (cur.S.mode === 'end') { cur.S.mode = 'idle'; settle(); }  // shot again at once: a new pick counts from here
    const S = cur.S; flight = f;
    S.mode = 'fly'; S.k = 1; S.t = 0; S.path = f.path; S.seed = seedOf(shots++);
    sync(S, f); S.yaw = yawOf(S.dir.x, S.dir.z); call(cur, 'start', S);
  }
  function finish(e) {
    const S = cur.S; S.mode = 'end'; S.k = S.t = 0; S.pull = 0;
    if (e?.pos) { S.pos.copy(e.pos); if (S.path) S.s = S.path.len; call(cur, 'end', e, S); }
    S.speed = 0;
  }

  const live = () => !!ctx.flight?.path && ctx.flight === flight && cur.S.mode === 'fly';
  const pass = (name, fn) => bus.on(name, (e) => { if (!live()) return; sync(cur.S, ctx.flight); call(cur, fn, e, cur.S); });
  bus.on('release', () => { if (ctx.flight?.path) begin(ctx.flight); });
  pass('bounce', 'bounce'); pass('break', 'hit'); pass('cover', 'cover');
  bus.on('arrowend', (e) => { if (cur.S.mode === 'fly') finish(e); });
  bus.on('stage', () => {             // also in the middle of a flight, then without 'arrowend'
    const S = cur.S; shots = 0; S.mode = 'idle'; toNock(S); settle();
  });

  function common(S, dt, real) {
    S.hold += ((ctx.hold && ctx.flight ? 1 : 0) - S.hold) * Math.min(1, real * 8);     // real time: the hold slows the game clock
    S.third += ((ctx.view === 'third' ? 1 : 0) - S.third) * (1 - Math.exp(-6 * dt));
    S.calm = !!ctx.reduced;
  }
  function update(dt) {
    const real = Math.min(0.1, Math.max(0, (ctx.rt || 0) - lastRt)) || dt, jump = Math.abs(ctx.time - lastTime) > 5;
    lastRt = ctx.rt || 0; lastTime = ctx.time;
    const f = ctx.flight;
    if (f?.path && f !== flight) begin(f);                        // a flight nobody announced
    else if (cur.S.mode === 'fly' && f !== flight) finish();      // gone without 'arrowend' (menu)
    if (cur.S.mode === 'end' && cur.S.t + dt >= END_S) cur.S.mode = 'idle';
    settle();
    const S = cur.S;
    common(S, dt, real); S.t += dt;
    if (S.mode === 'fly') { sync(S, f); S.pull = 0; S.yaw = bow()?.arrow?.yaw ?? yawOf(S.dir.x, S.dir.z); cur.busy = LINGER; }   // the bow swings the tail round after a bounce
    else if (S.mode === 'end') { S.k = Math.min(1, S.t / END_S); cur.busy = LINGER; }
    else {
      toNock(S);
      if (S.mode === 'nock') S.k = Math.min(1, S.k + dt * (ctx.aim ? 9 : 2.4));       // as fast as the bow nocks
    }
    if (kit && (cur.look || LOOKS.some(old))) try { kit.update(dt, S); } catch (err) { kit = null; for (const id in entries) if (entries[id].look) fail(entries[id], err); }
    for (const id in entries) {
      const e = entries[id]; if (!e.look || e.state !== 'ready') continue;
      if (jump) e.busy = 0; else if (e.S.mode !== 'fly' && e.S.mode !== 'end') e.busy = Math.max(0, e.busy - dt);
      if (e !== cur) { if (e.busy > 0) { common(e.S, dt, real); e.S.t += dt; } else { e.look.root.visible = false; continue; } }
      e.look.root.visible = e.S.mode !== 'idle' || e.busy > 0;
      call(e, 'update', dt, e.S);
    }
  }
  const old = ({ id }) => entries[id].look && entries[id].busy > 0;

  await ensure(entries[picked]);      // only the picked look exists when a world is built
  up = true; lastTime = ctx.time;
  update(1 / 60);
  return {
    update, pick, next: () => pick(nextLook(picked)),
    setTier(t) { kit?.setTier?.(t); for (const id in entries) call(entries[id], 'setTier', t); },
    get id() { return picked; }, get shot() { return cur.id; }, get color() { return cur.color; },
    /** Resolves when the picked look has been built (tests). */
    get ready() { return building; }, get S() { return cur.S; },
    get stats() { return { id: picked, shot: cur.id, mode: cur.S.mode, built: Object.values(entries).filter((e) => e.look).map((e) => e.id), broken: Object.values(entries).filter((e) => e.state === 'broken').map((e) => e.id) }; },
  };
}
