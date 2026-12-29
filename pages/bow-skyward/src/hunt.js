// Skyward hunt (owner: lead). The goal of the game: shoot dinosaurs, each one turns into a ghost, enough ghosts open the beacon. Big ones take more than one hit.
import { ISLANDS, clamp, nextStation } from './layout.js';

export function createHunt(ctx) {
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const need = () => Math.max(1, Math.round(tw('dinosUp', 3)));
  const out = { kind: 'dino', id: null, who: null, pos: null, r: 1, left: 0, prey: null, hp: 0, max: 1 };
  let hits = 0, cur = null, hurt = null; // hurt: the big one we have started on
  const prey = () => ctx.api.dinos?.prey?.() || [];
  const left = () => Math.max(0, need() - hits);
  const beacon = () => ctx.api.targets?.beacon?.(nextStation(ctx.station || 0));
  const count = () => { hits++; }; // targets.js sees `open`, raises the stones once you look and emits 'beaconopen'
  const api = {
    get hits() { return hits; }, get need() { return need(); }, get left() { return left(); },
    get open() { return !left(); },
    visit(st) { hits = 0; cur = hurt = null; ctx.api.dinos?.visit?.(clamp(st | 0, 0, ISLANDS.length - 1)); },
    reseed() { hits = 0; cur = hurt = null; },
    hit(who, pos, dist = 0) { // true when a living dinosaur was turned
      const d = prey().find((q) => q.who === who && !q.ghost); if (!d) return false;
      if (d.big) pos = ctx.api.dinos.skinPoint?.(who, pos) || pos; // the hit balls of a big one stand off its skin: the burst belongs on the skin
      const more = ctx.api.dinos.hurt?.(who, pos) || 0; // hits this one still needs after this arrow
      if (more > 0) { hurt = cur = who; ctx.bus.emit('dinohurt', { who, kind: d.kind, pos, r: d.r, left: more, max: d.max || more + 1, dist }); return false; }
      const e = { who, kind: d.kind, pos, r: d.r, left: Math.max(0, left() - 1), dist };
      if (!ctx.api.dinos.ghost(who, pos)) return false;
      if (cur === who) cur = null;
      if (hurt === who) hurt = null;
      ctx.bus.emit('ghost', e); count(); return true;
    },
    round() { if (tw('roundTargets', 0) >= 1.5) count(); }, // round targets that count (Tweak)
    // What to shoot next: the closest living dinosaur, then the beacon. Sticks to one until another is clearly closer, and to a hurt one as long as it lives.
    goal() {
      out.left = left(); const S = ISLANDS[ctx.station | 0].station;
      if (out.left) {
        let best = null, bd = 1e9;
        const F = ctx.api.dinos?.fightHost?.fighters?.(); // one in the pterosaur's claws is not a goal (flung away it leaves prey() and counts for nothing)
        for (const q of prey()) if (!q.ghost && !F?.some((f) => f.who === q.who && f.drive?.carried)) {
          if (q.who === hurt) { best = q; break; }
          const x = q.pos.x - S.x, y = q.pos.y - S.y - 1.5, z = q.pos.z - S.z, f = Math.hypot(x, z) || 1, side = (-Math.sin(S.yaw) * x - Math.cos(S.yaw) * z) / f; // 1 = straight ahead
          const d = Math.hypot(f, y) * (q.who === cur ? 0.75 : 1) * (side < 0.35 || y > f * 0.6 ? 5 : 1); if (d < bd) { bd = d; best = q; }
        }
        if (!best) return null;
        cur = best.who; out.prey = best.kind; out.max = best.max || 1; out.hp = best.hp || out.max; out.kind = 'dino'; out.id = out.who = best.who; out.pos = best.pos; out.r = best.r; return out;
      }
      const B = beacon(); if (!B) return null;
      out.kind = out.id = 'beacon'; out.who = out.prey = null; out.hp = 0; out.max = 1; out.pos = B.pos; out.r = B.r; return out;
    },
  };
  return api;
}
