// Fly mode HUD (owner: HUD). DOM + SVG over the canvas; only reads ctx. Only its two buttons take touches.
import * as config from '../config.js';

const HINT_KEY = 'bow-skyward-fly-hint';
const NS = 'http://www.w3.org/2000/svg';
const GEAR = '<svg class="sk-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>';
const GHOST = '<svg class="sk-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11a7 7 0 0 1 14 0v9l-2.4-2-2.3 2-2.3-2-2.3 2-2.3-2z"/><path d="M9.6 10.6v1.2M14.4 10.6v1.2"/></svg>';
const BOW = '<svg class="sk-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3c9 2 13 7 15 15M6 3l15 15M3 21l11-11M3 21v-4M3 21h4"/></svg>';
const WORDS = { perfect: 'Perfect', good: 'Good', wide: 'Wide' };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createFlyHud(ctx) {
  const ui = document.getElementById('ui') || document.body;
  const div = (cls, html) => { const n = document.createElement('div'); n.className = cls; if (html) n.innerHTML = html; return n; };
  const svg = (tag, cls, parent) => { const n = document.createElementNS(NS, tag); if (cls) n.setAttribute('class', cls); parent?.appendChild(n); return n; };
  // setters that touch the DOM only on a change
  const attr = (n, k, v) => { const c = n._a || (n._a = {}); if (c[k] !== v) { c[k] = v; n.setAttribute(k, v); } };
  const text = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const vis = (n, on) => { if (n._on !== on) { n._on = on; n.style.display = on ? '' : 'none'; } };

  document.getElementById('fly-hud')?.remove();
  const root = div('');
  root.id = 'fly-hud';
  root.hidden = true;

  /* ---------- top bar ---------- */
  const top = div('fh-top');
  const ghosts = div('sk-chip fh-ghosts', `<span class="sk-hunt-ic">${GHOST}</span><b>0</b>`);
  ghosts.setAttribute('role', 'img');
  ghosts.setAttribute('aria-label', 'Ghosts');
  const ghostN = ghosts.querySelector('b');
  const focus = div('fh-focus', '<span>Focus</span><i><b></b></i>');
  focus.setAttribute('role', 'meter');
  focus.setAttribute('aria-label', 'Focus');
  const focusFill = focus.querySelector('b');
  const right = div('fh-right', `<button type="button" class="sk-gear" id="fh-gear" aria-label="Settings">${GEAR}</button>`);
  const dev = div('sk-dev');
  dev.textContent = 'DEV';
  right.querySelector('button').addEventListener('click', () => ctx.api.ui?.show?.('settings'));
  top.append(ghosts, focus, right, dev);

  /* ---------- weapon: opens the same drawer as in the hunt ---------- */
  const weapon = document.createElement('button');
  weapon.type = 'button'; weapon.id = 'fh-weapon'; weapon.className = 'sk-weapon';
  function drawWeapon() {
    const a = ctx.api.armory;
    if (!a) return;
    const f = ctx.api.ui?.weaponFace?.();
    if (f && f.tagName === 'IMG') weapon.replaceChildren(f); else weapon.innerHTML = BOW; // no picture yet: a bow
    weapon.setAttribute('aria-label', 'Change weapon. Now: ' + a.def.name);
  }
  weapon.addEventListener('click', () => {
    ctx.api.armory?.pick(true);
  });

  /* ---------- ring, marks, draw arc ---------- */
  const art = svg('svg', 'fh-svg');
  art.setAttribute('aria-hidden', 'true');
  const marks = [0, 1].map(() => {
    const g = svg('g', 'fh-mark', art);
    const under = svg('circle', 'fh-under', g), over = svg('circle', 'fh-over', g);
    for (const c of [under, over]) c.setAttribute('pathLength', '100'), c.setAttribute('stroke-dasharray', '13 12');
    return { g, under, over };
  });
  const ring = svg('g', 'fh-ring fh-idle', art);
  const fill = svg('circle', 'fh-fill', ring), glow = svg('circle', 'fh-glow', ring);
  const fixedU = svg('circle', 'fh-under fh-fixed-u', ring), fixed = svg('circle', 'fh-fixed', ring);
  const breathU = svg('circle', 'fh-b fh-under fh-breath-u', ring), breath = svg('circle', 'fh-b fh-breath', ring);
  const ticks = svg('g', 'fh-marks', ring); // four arrow heads that close on the circle at the tight moment
  const tickU = svg('path', 'fh-under', ticks), tickO = svg('path', 'fh-over', ticks);
  const pipBox = svg('g', 'fh-pips', art), pips = [];
  const arc = svg('g', 'fh-draw', art);
  const arcPaths = ['fh-under fh-draw-u', 'fh-draw-bg', 'fh-draw-on'].map((c) => { const p = svg('path', c, arc); p.setAttribute('pathLength', '100'); return p; });
  const arcOn = arcPaths[2];

  const word = div('fh-word');
  word.setAttribute('role', 'status');
  const hint = div('fh-hint');
  root.append(art, top, weapon, word, hint);
  ui.insertBefore(root, ui.querySelector('.sk-picker') || ui.querySelector('.sk-overlay'));

  /* ---------- state ---------- */
  let hinted = false;
  try { hinted = !!localStorage.getItem(HINT_KEY); } catch { /* private mode */ }
  let cruiseT = 0, tapped = false, shaken = 0, faceT = 0;
  let cx = 0, cy = 0, r0 = 50, wordG = null, wordW = 0, tickR = 0, arcKey = 0;
  const P = { x: 0, y: 0, r: 0 };

  const refreshDev = () => vis(dev, Object.keys(config.diff?.() || {}).length > 0);
  refreshDev();
  config.onChange?.(refreshDev);
  ctx.bus?.on('flyfocus', () => { focus.classList.remove('fh-shake'); void focus.offsetWidth; focus.classList.add('fh-shake'); shaken = 0.5; });
  ctx.bus?.on('flybullet', (e) => { if (e?.on) tapped = true; });
  ctx.bus?.on('weapon', () => { if (!root.hidden) drawWeapon(); });

  /** World point + radius in metres -> P in CSS px. false when behind the camera. */
  function project(pos, rad, W, H) {
    const cam = ctx.camera;
    if (!cam || !pos) return false;
    const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
    const x = v[0] * pos.x + v[4] * pos.y + v[8] * pos.z + v[12];
    const y = v[1] * pos.x + v[5] * pos.y + v[9] * pos.z + v[13];
    const z = v[2] * pos.x + v[6] * pos.y + v[10] * pos.z + v[14];
    const w = p[3] * x + p[7] * y + p[11] * z + p[15];
    if (w <= 0.01) return false;
    P.x = ((p[0] * x + p[4] * y + p[8] * z + p[12]) / w * 0.5 + 0.5) * W;
    P.y = (0.5 - (p[1] * x + p[5] * y + p[9] * z + p[13]) / w * 0.5) * H;
    P.r = rad * p[5] / w * H * 0.5;
    return true;
  }
  function circle(n, x, y, r) { attr(n, 'cx', x); attr(n, 'cy', y); attr(n, 'r', r); }

  function drawMarks(F, W, H) {
    let a = null, b = null, da = 1e9, db = 1e9;
    const list = F.phase === 'cruise' && cruiseT < 20 && ctx.api.fly?.parts?.herd?.list;
    if (list) for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!d || d.ghost) continue;
      const ahead = d.d - F.s;
      if (ahead <= 14 || ahead > 220 || ahead >= db) continue;
      if (!project(d.pos, d.r, W, H) || P.x < 24 || P.x > W - 24 || P.y < 96 || P.y > H - 80) continue;
      if (ahead < da) { b = a; db = da; a = d; da = ahead; } else { b = d; db = ahead; }
    }
    for (let i = 0; i < 2; i++) {
      const d = i ? b : a, m = marks[i];
      vis(m.g, !!d);
      if (!d) continue;
      project(d.pos, d.r, W, H);
      const r = Math.round(clamp(P.r * 1.5, 18, 46)), x = Math.round(P.x), y = Math.round(P.y);
      circle(m.under, x, y, r); circle(m.over, x, y, r);
    }
  }

  function drawRing(F, W, H) {
    const t = F.target, R = F.ring, bullet = F.phase === 'zoom' || F.phase === 'aim' || F.phase === 'flight' || F.phase === 'hit';
    const seen = bullet && t && project(t.pos, t.r, W, H);
    if (seen) {
      r0 = Math.round(clamp(P.r * 1.1, 34, Math.min(W, H) * 0.23));
      cx = Math.round(P.x); cy = Math.round(P.y);
    }
    const live = !!(seen && R?.on), idle = !!(seen && !R?.on && (F.phase === 'zoom' || F.phase === 'aim'));
    vis(ring, live || idle);
    if (live || idle) {
      const band = live ? R.band : 'idle';
      attr(ring, 'class', 'fh-ring fh-' + band);
      circle(fixed, cx, cy, r0); circle(fixedU, cx, cy, r0);
      if (live) {
        const rr = Math.round(r0 * (1 + clamp(R.k, 0, 1) * 1.1));
        circle(breath, cx, cy, rr); circle(breathU, cx, cy, rr);
        if (band === 'perfect') {
          circle(fill, cx, cy, r0); circle(glow, cx, cy, rr);
          const key = cx * 1e8 + cy * 1e4 + r0;
          if (key !== tickR) {
            tickR = key;
            const a = r0 + 14, e = r0 + 34, s = 13;
            const d = `M${cx - s} ${cy - e}L${cx} ${cy - a}L${cx + s} ${cy - e}M${cx - s} ${cy + e}L${cx} ${cy + a}L${cx + s} ${cy + e}`
              + `M${cx - e} ${cy - s}L${cx - a} ${cy}L${cx - e} ${cy + s}M${cx + e} ${cy - s}L${cx + a} ${cy}L${cx + e} ${cy + s}`;
            tickU.setAttribute('d', d); tickO.setAttribute('d', d);
          }
        }
      }
    }
    // pips: hits left on a big one
    const n = bullet && t && t.max > 1 && t.pos ? Math.min(8, t.max) : 0;
    vis(pipBox, !!n);
    if (n) {
      while (pips.length < n) pips.push(svg('path', 'fh-pip', pipBox));
      const y = Math.round(Math.min(H - 190, cy + r0 + 48));
      for (let i = 0; i < pips.length; i++) {
        vis(pips[i], i < n);
        if (i >= n) continue;
        attr(pips[i], 'class', i < t.hp ? 'fh-pip' : 'fh-pip fh-gone');
        const x = Math.round(clamp(cx, 90, W - 90) + (i - (n - 1) / 2) * 30);
        if (pips[i]._x !== x || pips[i]._y !== y) { pips[i]._x = x; pips[i]._y = y; pips[i].setAttribute('d', `M${x} ${y - 12}L${x + 11} ${y}L${x} ${y + 12}L${x - 11} ${y}Z`); }
      }
    }
    // the word for the last shot
    const g = F.grade && F.gradeT < 1.1 ? F.grade : null;
    vis(word, !!g);
    if (g) {
      if (g !== wordG) { wordG = g; word.textContent = WORDS[g] || g; word.className = 'fh-word fh-w-' + g; wordW = word.offsetWidth; }
      const ax = cx || W / 2, ay = cy || H * 0.4;
      const y = Math.round(clamp(ay - r0 - 56, 74, H - 220)); // above the tight circle, under the top bar
      const x = Math.round(clamp(ax - wordW / 2, 8, W - wordW - (y < 142 ? 80 : 8))); // beside the weapon button
      const key = x * 1e4 + y;
      if (word._p !== key) { word._p = key; word.style.transform = `translate(${x}px,${y}px)`; }
    } else wordG = null;
  }

  function drawArc(F, W, H) {
    const on = !!F.drawing && F.draw > 0.02;
    vis(arc, on);
    if (!on) return;
    const x = Math.round(W / 2), y = Math.round(Math.min(H * 0.82, H - 108)), r = 40;
    const key = x * 1e4 + y;
    if (key !== arcKey) {
      arcKey = key;
      const dx = +(r * 0.866).toFixed(1), d = `M${x - dx} ${y + r / 2}A${r} ${r} 0 1 1 ${x + dx} ${y + r / 2}`;
      for (const p of arcPaths) p.setAttribute('d', d);
    }
    attr(arcOn, 'stroke-dasharray', Math.round(clamp(F.draw, 0, 1) * 100) + ' 200');
    attr(arc, 'class', F.draw >= 0.999 ? 'fh-draw fh-full' : 'fh-draw');
  }

  const api = {
    update(rdt = 0) {
      const F = ctx.fly;
      if (root.hidden || !F) return;
      const W = innerWidth, H = innerHeight, cruise = F.phase === 'cruise';
      if (cruise) cruiseT += rdt;
      if (!cruise) tapped = true;
      text(ghostN, String(F.ghosts | 0));
      const useFocus = config.get ? (ctx.tw ? ctx.tw('focusOn') : config.get('focusOn')) !== 0 : true;
      vis(focus, useFocus);
      const f = Math.round(clamp(F.focus ?? 1, 0, 1) * 200) / 200;
      if (focusFill._f !== f) {
        focusFill._f = f;
        focusFill.style.transform = `scaleX(${f})`;
        focus.classList.toggle('fh-low', f < 0.2);
        focus.setAttribute('aria-valuenow', String(Math.round(f * 100)));
      }
      if (shaken > 0 && (shaken -= rdt) <= 0) focus.classList.remove('fh-shake');
      const armed = cruise && !!ctx.api.armory && !ctx.api.armory.picking;
      if (armed && (!weapon._on || (!weapon.querySelector('img') && (faceT -= rdt) <= 0))) { drawWeapon(); faceT = 0.6; }
      vis(weapon, armed);
      drawRing(F, W, H);
      drawMarks(F, W, H);
      drawArc(F, W, H);
      if (!hinted && F.grade) { hinted = true; try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode */ } }
      let h = '';
      if (!hinted && !ctx.api.armory?.picking) h = cruise ? (tapped ? '' : 'Tap a dinosaur') : F.phase === 'zoom' || F.phase === 'aim' ? 'Drag, let go when tight' : '';
      vis(hint, !!h);
      if (h) text(hint, h);
    },
    show(b) {
      root.hidden = !b;
      if (b) { refreshDev(); weapon._on = undefined; api.update(0); }
    },
    reset() {
      cruiseT = 0; tapped = false; cx = cy = 0; r0 = 50; wordG = null; shaken = 0;
      focus.classList.remove('fh-shake', 'fh-low'); focusFill._f = undefined;
      vis(word, false); vis(ring, false); vis(arc, false); vis(pipBox, false); marks.forEach((m) => vis(m.g, false));
    },
  };
  api.reset();
  return api;
}
