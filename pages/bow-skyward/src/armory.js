// Skyward armory (owner: lead). Which weapon the archer uses. Look only: aim, flight and hits never read this.
import { WEAPONS } from './weapons.js';
import * as save from './save.js';

export function createArmory(ctx) {
  const free = () => ctx.state === (ctx.mode === 'fly' ? 'fly' : 'aim'); // the drawer opens only here
  const ok = (i, j) => Number.isInteger(i) && Number.isInteger(j) && !!WEAPONS[i]?.looks[j];
  let i = 0, j = 0, picking = false;
  { const w = save.data.weapon || []; if (ok(w[0], w[1])) { i = w[0]; j = w[1]; } }
  const api = {
    list: WEAPONS,
    get i() { return i; }, get j() { return j; }, get def() { return WEAPONS[i]; }, get look() { return WEAPONS[i].looks[j]; },
    get picking() { return picking; },
    set(a, b = 0) {
      if (!ok(a, b)) return false; if (a === i && b === j) return true;
      i = a; j = b; save.set('weapon', [i, j]); ctx.bus.emit('weapon', { i, j }); return true;
    },
    pick(on) { // open or close the picker view. Only from the aim state, or in flight (the camera stays with the cloud there)
      on = !!on && free(); if (on === picking) return picking;
      picking = on; ctx.bus.emit('picking', { on }); ctx.api.archer?.setPicking?.(on); if (ctx.state === 'aim') ctx.api.cam?.set?.(on ? 'pick' : 'aim'); return picking;
    },
    reset() { if (picking) api.pick(false); },
  };
  ctx.bus.on('state', (e) => { if (picking && !free()) { picking = false; ctx.api.archer?.setPicking?.(false); ctx.bus.emit('picking', { on: false }); } });
  return api;
}
