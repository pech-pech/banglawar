// Hatch mode HUD (owner: HUD). DOM over the canvas; only reads ctx. Only its buttons take touches.
import * as config from '../config.js';
import * as save from '../save.js';
import { labelOf } from '../kinds.js';

const TAP_KEY = 'bow-skyward-hatch-tap', DRAG_KEY = 'bow-skyward-hatch-drag';
const svg = (d) => `<svg class="sk-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GEAR = svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>');
const BOW = svg('<path d="M6 3c9 2 13 7 15 15M6 3l15 15M3 21l11-11M3 21v-4M3 21h4"/>');
const EGG = svg('<path d="M12 3c-3.600 0-6.500 6-6.500 10.500a6.500 6.500 0 0 0 13 0C18.500 9 15.600 3 12 3z"/><path d="M6 13l3 2 3-2.500 3 2.500 3-2"/>');
const DINO = svg('<path d="M21 6.500c0-2-1.600-3-3.400-3S14.500 5 14.500 7v3.500C9 10.500 6 13 3 19c3-2 4.500-2 6-1.500V21h2.500v-3h2.500v3h2.500v-5c1.500-1.500 1.800-3.500 1.800-7.500H20c.6 0 1-.8 1-2z"/><path d="M17.500 6v.2"/>');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const read = (k) => { try { return !!localStorage.getItem(k); } catch { return false; } };
const write = (k) => { try { localStorage.setItem(k, '1'); } catch { /* private mode */ } };

export function createHatchHud(ctx) {
  const ui = document.getElementById('ui') || document.body;
  const make = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  const button = (cls, id, label, html) => { const b = make('button', cls, html); b.type = 'button'; b.id = id; b.setAttribute('aria-label', label); return b; };
  // setters that touch the DOM only on a change
  const vis = (n, on) => { if (n._on !== on) { n._on = on; n.style.display = on ? '' : 'none'; } };
  const text = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const place = (n, x, y) => { const key = x * 10000 + y; if (n._p !== key) { n._p = key; n.style.transform = `translate(${x}px,${y}px)`; } };

  document.getElementById('hatch-hud')?.remove();
  const root = make('div');
  root.id = 'hatch-hud';
  root.hidden = true;

  const count = make('div', 'sk-chip hh-count', `<span class="sk-hunt-ic">${DINO}</span><b>0</b>`);
  count.id = 'hh-count';
  count.setAttribute('role', 'img');
  const countN = count.querySelector('b');
  const right = make('div', 'hh-right');
  const dev = make('span', 'sk-dev'); dev.textContent = 'DEV';
  const gear = button('sk-gear', 'hh-gear', 'Settings', GEAR);
  gear.addEventListener('click', () => ctx.api.ui?.show?.('settings'));
  right.append(dev, gear);

  // The egg itself is the button: round and unseen, with one pip for each tap left.
  const egg = button('hh-egg', 'hh-egg', 'Crack the egg');
  const pips = make('span', 'hh-pips');
  pips.setAttribute('aria-hidden', 'true');
  egg.append(pips);
  const tap = () => ctx.api.hatch?.tap?.();
  // A drag that begins here stays on this button, so it never draws the bow.
  egg.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button > 0) return; tap(); });
  egg.addEventListener('click', (e) => { if (e.detail === 0) tap(); }); // keyboard and screen readers
  egg.addEventListener('contextmenu', (e) => e.preventDefault());

  const fresh = button('hh-btn', 'hh-new', 'New egg', `${EGG}<span>New egg</span>`);
  fresh.addEventListener('click', () => ctx.api.hatch?.newEgg?.());
  const weapon = button('sk-weapon hh-weapon', 'hh-weapon', 'Change weapon', BOW);
  let fromWeapon = false;
  weapon.addEventListener('click', () => { fromWeapon = !!ctx.api.armory?.pick(true); });

  const hint = make('div', 'hh-hint'); hint.setAttribute('role', 'status');
  const name = make('div', 'hh-name'); name.setAttribute('role', 'status');
  root.append(egg, count, right, fresh, weapon, hint, name);
  ui.insertBefore(root, ui.querySelector('.sk-picker') || ui.querySelector('.sk-overlay'));

  let tapped = read(TAP_KEY), dragged = read(DRAG_KEY);
  let cracked = 0, nameT = 0, faceT = 0, ex = 0, ey = 0, size = 96, W = 0, H = 0;

  function drawWeapon() {
    const a = ctx.api.armory;
    if (!a) return;
    const f = ctx.api.ui?.weaponFace?.();
    if (f && f.tagName === 'IMG') weapon.replaceChildren(f); else weapon.innerHTML = BOW; // no picture yet: a bow
    weapon.setAttribute('aria-label', 'Change weapon. Now: ' + a.def.name);
  }
  function drawPips(taps, left) {
    const key = taps * 10 + left;
    if (pips._k === key) return;
    pips._k = key;
    while (pips.childElementCount < taps) pips.append(make('i'));
    for (let i = 0; i < pips.childElementCount; i++) {
      const p = pips.children[i];
      p.style.display = i < taps ? '' : 'none';
      if (i >= taps) continue;
      const a = (i - (taps - 1) / 2) * 0.36;
      p.style.left = (50 + Math.sin(a) * 50).toFixed(1) + '%';
      p.style.top = (50 - Math.cos(a) * 50).toFixed(1) + '%';
      p.className = i < left ? '' : 'hh-done';
    }
    egg.setAttribute('aria-label', `Crack the egg, ${left} tap${left === 1 ? '' : 's'} left`);
  }

  const refreshDev = () => vis(dev, Object.keys(config.diff?.() || {}).length > 0);
  refreshDev();
  config.onChange?.(refreshDev);
  const on = (type, fn) => ctx.bus?.on?.(type, fn);
  on('weapon', () => { if (!root.hidden) drawWeapon(); });
  on('picking', (e) => {
    if (root.hidden) return;
    api.update(0); // shown again before the focus comes back
    if (!e?.on && fromWeapon) { fromWeapon = false; weapon.focus({ preventScroll: true }); }
  });
  on('hatchegg', () => { cracked = 0; nameT = 0; });
  on('hatchcrack', (e) => {
    cracked++;
    if (save.data.haptics) try { navigator.vibrate?.(cracked >= (e?.of || 3) ? 24 : cracked === 1 ? 10 : 14); } catch { /* not allowed yet */ }
  });
  on('hatchopen', (e) => {
    if (!tapped) { tapped = true; write(TAP_KEY); }
    if (e?.kind) { text(name, labelOf(e.kind)); nameT = 1.6; }
  });
  on('hatchdismiss', () => { nameT = 0; });
  on('hatchglow', () => { nameT = 0; }); // the mini is in the weapon now
  on('release', () => { nameT = 0; if (ctx.mode === 'hatch' && !dragged) { dragged = true; write(DRAG_KEY); } });

  const api = {
    update(rdt = 0) {
      const S = ctx.hatch;
      if (root.hidden || !S) return;
      const picking = !!ctx.api.armory?.picking;
      vis(count, !picking); vis(right, !picking);
      text(countN, String(S.count | 0));
      if (count._n !== (S.count | 0)) { count._n = S.count | 0; count.setAttribute('aria-label', 'Dinosaurs: ' + count._n); }

      if (innerWidth !== W || innerHeight !== H) { W = innerWidth; H = innerHeight; egg._p = hint._p = name._p = undefined; }
      const part = ctx.api.hatch?.parts?.egg, sc = part?.screen;
      const eggTime = !picking && (S.phase === 'drop' || S.phase === 'egg') && (!sc || sc.on !== false);
      if (!sc || sc.on !== false) { // the last place the egg (and so the mini) was seen
        const s = Math.round(clamp((sc?.r || 0) * 2.3, 96, 176));
        if (s !== size || !egg._s) { size = s; egg._s = true; egg.style.width = egg.style.height = s + 'px'; }
        const h = size / 2;
        ex = Math.round(clamp(sc ? sc.x : W * 0.53, h + 4, W - h - 4));
        ey = Math.round(clamp(sc ? sc.y : H * 0.82, h + 84, H - h - 4));
        if (ex - h < 96 || ex + h > W - 96) ey = Math.min(ey, H - 100 - h); // above the corner buttons
      }
      vis(egg, eggTime);
      vis(pips, eggTime && S.phase === 'egg' && (!sc || (sc.x > 0 && sc.x < W && sc.y < H))); // no dots before the egg lies there
      if (eggTime) {
        place(egg, ex - size / 2, ey - size / 2);
        const taps = Math.max(1, S.taps | 0 || 3);
        drawPips(taps, clamp(taps - (S.cracks | 0), 0, taps));
      }

      const free = !picking && ctx.state === 'aim' && !ctx.api.play?.drawing;
      vis(fresh, free && (S.phase === 'egg' || S.phase === 'mini' || S.phase === 'glow'));
      const armed = free && !!ctx.api.armory;
      if (armed && (!weapon._on || (!weapon.querySelector('img') && (faceT -= rdt) <= 0))) { drawWeapon(); faceT = 0.6; }
      vis(weapon, armed);

      const h = !free ? '' : S.phase === 'egg' && !tapped ? 'Tap the egg' : S.phase === 'mini' && !dragged ? 'Drag down, let go' : '';
      vis(hint, !!h);
      if (h) { text(hint, h); if (S.phase === 'egg') place(hint, clamp(ex + 22, 100, W - 100), Math.max(120, ey - size / 2 - 58)); else place(hint, W / 2, Math.max(76, H * 0.42)); } // the pull hint stands over the lawn, clear of the archer and the little one

      if (nameT > 0) nameT -= rdt;
      const chip = nameT > 0 && !picking;
      vis(name, chip);
      if (chip) place(name, clamp(ex, 80, W - 80), Math.min(H - 48, ey + 34));
    },
    show(b) {
      root.hidden = !b;
      if (b) { refreshDev(); weapon._on = undefined; W = 0; api.update(0); }
    },
    reset() {
      cracked = 0; nameT = 0; faceT = 0; fromWeapon = false; W = 0; egg._s = false; size = 96;
      for (const n of [egg, hint, name]) vis(n, false);
    },
  };
  api.reset();
  return api;
}
