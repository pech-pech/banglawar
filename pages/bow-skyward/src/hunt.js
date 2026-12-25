// Skyward hunt (owner: lead). The goal of the game: shoot dinosaurs, each one turns into a ghost, enough ghosts open the beacon.
import { ISLANDS } from './layout.js';

export function createHunt(ctx) {
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const need = () => Math.max(1, Math.round(tw('dinosUp', 3)));
  const out = { kind: 'dino', id: null, who: null, pos: null, r: 1, left: 0 };
  let hits = 0, cur = null;
  const prey = () => ctx.api.dinos?.prey?.() || [];
  const left = () => Math.max(0, need() - hits);
  const beacon = () => ctx.api.targets?.beacon?.(ctx.station ? 0 : 1);
  const count = () => { hits++; }; // targets.js sees `open`, raises the stones once you look and emits 'beaconopen'
  const api = {
    get hits() { return hits; }, get need() { return need(); }, get left() { return left(); },
    get open() { return !left(); },
    visit(st) { hits = 0; cur = null; ctx.api.dinos?.visit?.(st ? 1 : 0); },
    reseed() { hits = 0; cur = null; },
    hit(who, pos, dist = 0) { // true when a living dinosaur was turned
      const d = prey().find((q) => q.who === who && !q.ghost); if (!d) return false;
      const e = { who, kind: d.kind, pos, r: d.r, left: Math.max(0, left() - 1), dist };
      if (!ctx.api.dinos.ghost(who, pos)) return false;
      if (cur === who) cur = null;
      ctx.bus.emit('ghost', e); count(); return true;
    },
    round() { if (tw('roundTargets', 0) >= 1.5) count(); }, // round targets that count (Tweak)
    // What to shoot next: the closest living dinosaur, then the beacon. Sticks to one until another is clearly closer.
    goal() {
      out.left = left(); const S = ISLANDS[ctx.station ? 1 : 0].station;
      if (out.left) {
        let best = null, bd = 1e9;
        for (const q of prey()) if (!q.ghost) {
          const x = q.pos.x - S.x, y = q.pos.y - S.y - 1.5, z = q.pos.z - S.z, f = Math.hypot(x, z) || 1, side = (-Math.sin(S.yaw) * x - Math.cos(S.yaw) * z) / f; // 1 = straight ahead
          const d = Math.hypot(f, y) * (q.who === cur ? 0.75 : 1) * (side < 0.35 || y > f * 0.6 ? 5 : 1); if (d < bd) { bd = d; best = q; }
        }
        if (!best) return null;
        cur = best.who; out.kind = 'dino'; out.id = out.who = best.who; out.pos = best.pos; out.r = best.r; return out;
      }
      const B = beacon(); if (!B) return null;
      out.kind = out.id = 'beacon'; out.who = null; out.pos = B.pos; out.r = B.r; return out;
    },
  };
  return api;
}
