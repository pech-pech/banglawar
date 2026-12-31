// Spell screen (home): points bank, 12 spell tiles, unlock carousel, start. DOM only, lives in #home.
import { RIVALS, TOPICS, GENERAL } from './bank.js';
import { unlockCost, lockedIds, canUnlock, rollUnlock, applyUnlock, hopTimes } from './spellbank.js';

const GEAR = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10.3 2.8h3.4l.5 2.6 1.7.9 2.5-.9 1.7 3-2 1.7v2l2 1.7-1.7 3-2.5-.9-1.7.9-.5 2.6h-3.4l-.5-2.6-1.7-.9-2.5.9-1.7-3 2-1.7v-2l-2-1.7 1.7-3 2.5.9 1.7-.9z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const LOCK = '<svg class="lock" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor"/></svg>';
const STILL_T = 0.9;          // frame shown on a greyed tile
const FRAME_MS = 1000 / 30;

export function createHome(ctx) {
  const root = document.getElementById('home');
  const spells = ctx.spells, ids = spells.map((s) => s.id), byId = new Map(spells.map((s) => [s.id, s]));
  const tiles = new Map();    // id -> { el, cv, g, w, h, t0 }
  let shown = false, raf = 0, lastFrame = 0, spinning = null, lockUntil = 0, shownBank = null, bankRaf = 0;

  root.hidden = true;
  root.innerHTML = `
    <div class="home-col">
      <header class="home-head">
        <h1>Candle Duel</h1>
        <div class="bank-line"><b id="bank">0</b><span>points</span></div>
        <div class="home-spell"><i></i><span></span></div>
        <button type="button" id="btn-settings" class="btn ghost" aria-label="Settings">${GEAR}</button>
      </header>
      <div class="tiles-wrap"><div class="tiles"></div><div class="ring" hidden></div></div>
      <div class="home-chips">
        <button type="button" class="chip" data-chip="topic"><small>Topic</small><b></b></button>
        <button type="button" class="chip" data-chip="rival"><small>Rival</small><b></b></button>
        <button type="button" class="chip" data-chip="mode"><small>Source</small><b></b></button>
      </div>
      <button type="button" id="btn-unlock" class="btn"><span>Unlock another effect</span><small></small></button>
      <button type="button" id="btn-start" class="btn pri">Start duel</button>
    </div>
    <div class="home-fx" aria-hidden="true"></div>
    <div class="won" role="status" hidden><small>New spell unlocked</small><b></b></div>`;

  const $ = (s) => root.querySelector(s);
  const col = $('.home-col'), grid = $('.tiles'), wrap = $('.tiles-wrap'), ring = $('.ring'), fx = $('.home-fx'), won = $('.won');
  const bankEl = $('#bank'), unlockBtn = $('#btn-unlock'), startBtn = $('#btn-start');

  for (const s of spells) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tile';
    el.dataset.spell = s.id;
    el.style.setProperty('--sc', s.color);
    el.style.setProperty('--sc2', s.color2);
    el.innerHTML = `<canvas></canvas>${LOCK}<span class="name">${s.name}</span>`;
    grid.appendChild(el);
    const cv = el.querySelector('canvas');
    tiles.set(s.id, { el, cv, g: cv.getContext('2d'), w: 0, h: 0, t0: ids.indexOf(s.id) * 0.37 });
  }

  const emit = (name, data = {}) => ctx.bus.emit(name, data);
  const reduced = () => !!ctx.reduced;
  const busy = () => !!spinning || performance.now() < lockUntil;
  // While the carousel runs, the winner is already saved but must still look locked.
  const isOpen = (id) => ctx.save.unlocked.includes(id) && !(spinning && spinning.roll.id === id);
  const chosen = () => (spinning ? spinning.prevSpell : ctx.save.spell);

  // ---- previews ----
  function draw(id, t) {
    const o = tiles.get(id), s = byId.get(id), { g } = o;
    if (!o.w) return;
    const dpr = o.cv.width / o.w;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, o.w, o.h);
    g.save();
    try { s.preview(g, o.w, o.h, t); } catch (e) { if (!o.err) { o.err = true; console.error('preview ' + id, e); } }
    g.restore();
  }
  function sizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const [id, o] of tiles) {
      o.w = o.cv.clientWidth; o.h = o.cv.clientHeight;
      if (!o.w || !o.h) { o.w = 0; continue; }
      o.cv.width = Math.round(o.w * dpr); o.cv.height = Math.round(o.h * dpr);
      draw(id, isOpen(id) ? performance.now() / 1000 - o.t0 : STILL_T);
    }
  }
  function loop(now) {
    raf = 0;
    if (!shown || document.hidden) return;
    raf = requestAnimationFrame(loop);
    if (now - lastFrame < FRAME_MS - 4) return;
    lastFrame = now;
    const t = now / 1000;
    for (const id of ids) if (isOpen(id)) draw(id, Math.max(0, t - tiles.get(id).t0));
  }
  function run() { if (shown && !raf && !document.hidden) raf = requestAnimationFrame(loop); }

  // ---- state ----
  function setBank(v) {
    cancelAnimationFrame(bankRaf);
    const from = shownBank === null ? v : shownBank;
    shownBank = v;
    if (from === v || reduced()) { bankEl.textContent = v; return; }
    const start = performance.now();
    let cur = from;
    const step = (now) => {
      const p = Math.min(1, (now - start) / 800);
      cur = Math.round(from + (v - from) * (1 - Math.pow(1 - p, 3)));
      bankEl.textContent = cur;
      if (p < 1) bankRaf = requestAnimationFrame(step);
    };
    bankEl.textContent = from;
    bankRaf = requestAnimationFrame(step);
  }

  function chipText(kind) {
    const s = ctx.save;
    if (kind === 'mode') return s.mode === 'book' ? 'Book' : 'Movie';
    if (kind === 'rival') { const r = RIVALS[rivalIndex()]; return r ? r.name : ''; }
    const t = TOPICS.find((x) => x.id === s.topic);
    return t ? t.label : GENERAL.label;
  }
  const rivalIndex = () => Math.max(1, Math.min(RIVALS.length, ctx.save.rivalStep || 1)) - 1;

  function refresh() {
    const save = ctx.save;
    if (!shown) return;
    setBank(save.bank);
    const cur = byId.get(chosen()) || spells[0];
    const line = $('.home-spell');
    line.style.setProperty('--sc', cur.color);
    line.lastElementChild.textContent = 'Spell: ' + cur.name;
    for (const [id, o] of tiles) {
      const open = isOpen(id), on = id === cur.id, was = !o.el.classList.contains('locked');
      o.el.classList.toggle('locked', !open);
      o.el.classList.toggle('on', on);
      o.el.setAttribute('aria-pressed', on);
      o.el.setAttribute('aria-label', byId.get(id).name + (open ? (on ? ', chosen' : '') : ', locked'));
      if (was && !open) draw(id, STILL_T);
    }
    for (const b of root.querySelectorAll('[data-chip]')) b.querySelector('b').textContent = chipText(b.dataset.chip);
    const left = lockedIds(save, ids).length, cost = unlockCost(save, ctx.cfg);
    const hot = !spinning && canUnlock(save, ctx.cfg, ids), all = !left && !spinning;
    unlockBtn.classList.toggle('hot', hot);
    unlockBtn.classList.toggle('dim', !hot && !spinning);
    unlockBtn.classList.toggle('all', all);
    unlockBtn.setAttribute('aria-disabled', !hot);
    unlockBtn.firstElementChild.textContent = all ? 'All spells open' : spinning ? 'Choosing…' : 'Unlock another effect';
    unlockBtn.lastElementChild.textContent = all ? '12 of 12' : spinning ? 'tap to skip' : hot ? cost + ' points' : 'need ' + (cost - save.bank) + ' more';
    startBtn.disabled = !!spinning;
  }

  // ---- carousel ----
  function place(el, box) {
    el.style.transform = `translate(${box.offsetLeft}px,${box.offsetTop}px)`;
    el.style.width = box.offsetWidth + 'px';
    el.style.height = box.offsetHeight + 'px';
  }
  function hop(i) {
    const sp = spinning, id = sp.roll.order[i], o = tiles.get(id), color = byId.get(id).color;
    if (sp.at && !reduced()) {                              // glow trail where the outline just was
      wrap.querySelector('.trail')?.remove();               // one afterimage at a time
      const ghost = document.createElement('div');
      ghost.className = 'trail';
      place(ghost, sp.at.el);
      ghost.style.setProperty('--sc', sp.color);
      wrap.appendChild(ghost);
      setTimeout(() => ghost.remove(), 520);
    }
    if (sp.at) sp.at.el.classList.remove('hop');
    sp.at = o; sp.color = color; sp.i = i;
    o.el.classList.add('hop');
    ring.hidden = false;
    ring.style.setProperty('--sc', color);
    place(ring, o.el);
    ring.classList.remove('beat'); void ring.offsetWidth; ring.classList.add('beat');
    emit('tick');
  }
  function tickSpin() {
    const sp = spinning;
    if (!sp) return;
    const next = sp.i + 1;
    if (next >= sp.roll.order.length) { sp.timer = setTimeout(land, 420); return; }   // the held breath
    sp.timer = setTimeout(() => { hop(next); tickSpin(); }, Math.max(0, sp.start + sp.times[next] * 1000 - performance.now()));
  }

  function el(cls, x, y, style) {
    const d = document.createElement('i');
    d.className = cls;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    for (const k in style) d.style.setProperty(k, style[k]);
    fx.appendChild(d);
    return d;
  }
  function celebrate(id) {
    const o = tiles.get(id), s = byId.get(id);
    o.el.classList.add('win');
    won.style.setProperty('--sc', s.color);
    won.querySelector('b').textContent = s.name;
    won.hidden = false;
    const base = root.getBoundingClientRect(), r = o.el.getBoundingClientRect();
    const x = r.left - base.left + r.width / 2, y = r.top - base.top + r.height / 2;
    // banner sits on the far half of the screen so the winning tile stays in view
    won.style.top = (y < base.height / 2 ? Math.min(base.height - 90, y + r.height) : Math.max(8, y - r.height - 72)) + 'px';
    if (reduced()) return;
    const flood = document.createElement('i');
    flood.className = 'flood';
    o.el.appendChild(flood);
    el('wash', 0, 0, { '--x': x + 'px', '--y': y + 'px', '--sc': s.color });
    el('rays', x, y, { '--sc': s.color });
    for (let k = 0; k < 3; k++) el('wave', x, y, { '--sc': k === 1 ? s.color2 : s.color, '--d': k * 0.14 + 's' });
    for (let k = 0; k < 36; k++) {
      const a = ctx.fxRnd() * Math.PI * 2, d = 60 + ctx.fxRnd() * 200;
      el('spark', x, y, {
        '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px',
        '--sc': k % 3 ? s.color : s.color2, '--s': 4 + ctx.fxRnd() * 7 + 'px', '--t': 0.7 + ctx.fxRnd() * 0.8 + 's',
      });
    }
  }
  function clearWin() {
    clearTimeout(clearWin.timer);
    fx.textContent = '';
    won.hidden = true;
    for (const o of tiles.values()) { o.el.classList.remove('win', 'hop'); o.el.querySelector('.flood')?.remove(); }
  }

  function land() {
    const sp = spinning;
    if (!sp) return;
    clearTimeout(sp.timer);
    spinning = null;
    const id = sp.roll.id;
    if (sp.at) sp.at.el.classList.remove('hop');
    ring.hidden = true;
    wrap.querySelectorAll('.trail').forEach((n) => n.remove());
    col.classList.remove('spinning');
    tiles.get(id).t0 = performance.now() / 1000;            // its effect plays from the first frame
    refresh();
    if (shown) {
      celebrate(id);
      clearWin.timer = setTimeout(clearWin, 2600);
    }
    emit('unlock', { id });
    sp.done(id);
  }

  function spin() {
    if (spinning) return spinning.promise;
    const save = ctx.save;
    // spinN shifts the draw so a reload does not repeat the same winner
    const rnd = () => (ctx.rnd() + (save.spinN || 0) * 0.6180339887) % 1;
    const roll = rollUnlock(save, rnd, ids, ctx.cfg);
    if (!roll) return Promise.resolve(null);
    clearWin();
    const prevSpell = save.spell;
    applyUnlock(save, roll);                                 // saved at the press: closing loses nothing
    ctx.persist();
    let done;
    const promise = new Promise((res) => { done = res; });
    spinning = { roll, prevSpell, promise, done, i: 0, at: null, start: performance.now(), times: hopTimes(roll.order.length, ctx.cfg.carouselSec ?? 3.6) };
    col.classList.add('spinning');
    refresh();
    hop(0);
    tickSpin();
    return promise;
  }

  // ---- input ----
  root.addEventListener('pointerdown', (e) => {
    if (!spinning) { if (!won.hidden) clearWin(); return; }
    e.preventDefault();
    lockUntil = performance.now() + 450;                     // the skipping tap must not press anything
    land();
  }, true);

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || busy()) return;
    const save = ctx.save;
    if (b.dataset.spell) {
      if (isOpen(b.dataset.spell)) {
        save.spell = b.dataset.spell;
        ctx.persist();
        tiles.get(save.spell).t0 = performance.now() / 1000;
        emit('choose', { id: save.spell });
      } else {
        emit('tap');
        b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
      }
      refresh();
      return;
    }
    emit('tap');
    if (b.dataset.chip) {                                    // admin default: tap = next value
      if (b.dataset.chip === 'mode') save.mode = save.mode === 'book' ? 'movie' : 'book';
      else if (b.dataset.chip === 'rival') save.rivalStep = (rivalIndex() + 1) % RIVALS.length + 1;
      else {
        const list = [GENERAL.id, ...TOPICS.map((t) => t.id)];
        save.topic = list[(list.indexOf(save.topic) + 1) % list.length];
      }
      ctx.persist();
      refresh();
    } else if (b === unlockBtn) {
      if (canUnlock(save, ctx.cfg, ids)) spin();
      else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }
    } else if (b === startBtn) {
      api.hide();
      if (ctx.onStart) ctx.onStart();                        // main.js seeds the duel and shows the HUD
      else ctx.duel.start();
    } else if (b.id === 'btn-settings') ctx.settings.open();
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) land(); else run(); });

  function resize() {
    if (!shown) return;
    sizeCanvases();
    if (spinning && spinning.at) place(ring, spinning.at.el);
  }
  new ResizeObserver(resize).observe(grid);

  const api = {
    show({ fromWin = false } = {}) {
      shown = false;
      land();                                                // never carry an old carousel over
      clearWin();
      shown = true;
      root.hidden = false;
      root.classList.toggle('from-win', fromWin);
      refresh();
      sizeCanvases();
      run();
    },
    hide() {
      shown = false;
      land();                                                // a running carousel settles at once
      clearWin();
      cancelAnimationFrame(raf); raf = 0;
      root.hidden = true;
    },
    refresh,
    spin,
    resize,
    update() {},                                             // previews run on their own 30 fps loop
  };
  return api;
}
