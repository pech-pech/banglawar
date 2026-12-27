// Rank up screens (contract section 5): rankUp, wallTrait, signature. Built only from their view models.
import * as kit from './ui-kit.js';
import { rankBadge, goalList } from './ui-rank.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const list = (v) => (Array.isArray(v) ? v : []);
const h = (tag, cls, ...kids) => kit.el(tag, cls ? { class: cls } : {}, ...kids.flat().filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
const t = (tag, cls, text) => kit.el(tag, { class: cls, text: String(text ?? '') });

const reduced = (ctx) => !!ctx?.save?.get?.('settings', {})?.reducedMotion;
const screen = (name, ctx, ...kids) => h('section', `screen ru ru-${name}${reduced(ctx) ? ' reduced' : ''}`, ...kids);
const scroll = (...kids) => h('div', 'scroll ru-scroll', h('div', 'ru-body', ...kids));
const head = (kicker, title, sub) => h('header', 'ru-head',
  kicker ? h('p', 'ru-tab', t('span', '', kicker)) : null,
  t('h1', 'ru-title', title),
  sub ? t('p', 'ru-sub', sub) : null);
function tap(cls, onClick, ...kids) {
  const b = h('button', cls, ...kids);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
// one act per screen: a double tap cannot pick twice
function once(fn) {
  let at = 0;
  return () => { const now = Date.now(); if (now - at < 500) return; at = now; fn(); };
}

/* ---------- drawing ---------- */
function svg(tag, attrs, ...kids) {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  for (const c of kids.flat()) if (c) n.append(c);
  return n;
}
const art = (cls, w, hgt, ...kids) => svg('svg', { viewBox: `0 0 ${w} ${hgt}`, class: cls, 'aria-hidden': 'true', focusable: 'false' }, ...kids);
const line = (d, cls) => svg('path', { d, class: cls });
// one wall player: head and body, feet at y
const man = (x, y, cls = 'ru-man') => svg('g', { class: cls },
  svg('circle', { cx: x, cy: y - 25, r: 4.5 }),
  svg('path', { d: `M${x - 6} ${y - 19}h12l-1.5 11h-2l-.5 8h-2.5l-.5-6-.5 6h-2.5l-.5-8h-2Z` }));

function wallPicture(id) {
  const parts = [line('M14 58V8h92v50', 'ru-post'), line('M4 58h112', 'ru-ground')];
  if (id === 'short') {
    parts.push(man(34, 58), man(49, 58), man(64, 58), man(84, 58, 'ru-man ru-ghost'), line('M94 24l10 10M104 24l-10 10', 'ru-mark'));
  } else if (id === 'nervous') {
    for (const x of [38, 53, 68, 83]) parts.push(man(x, 58), line(`M${x - 7} 60h14`, 'ru-mark'));
    parts.push(line('M29 24q-4 6 0 8q4-2 0-8M94 22q-4 6 0 8q4-2 0-8', 'ru-mark'));
  } else {
    // gossips: the whole wall has drifted, leaving the near post open
    parts.push(svg('rect', { x: 16, y: 10, width: 28, height: 47, class: 'ru-gap' }),
      man(58, 58), man(72, 58), man(86, 58), man(100, 58),
      line('M62 8h30v11H80l-4 6v-6H62Z', 'ru-bubble'), line('M69 13.5h2M76 13.5h2M83 13.5h2', 'ru-mark'));
  }
  return art('ru-wallpic', 120, 64, parts);
}

// flight path seen from behind the ball; each trait bends the same curve
function flightD(traits) {
  const has = (x) => traits.includes(x);
  let side = 18, loft = 24, peak = 1, shake = 0;
  if (has('bend')) side += 62;
  if (has('dive')) { loft += 26; peak = 1.9; }
  if (has('wobble')) shake = 9;
  if (has('rocket')) { side *= 0.45; loft *= 0.35; }
  if (has('feather')) { loft += 24; side += 8; }
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const arch = Math.max(0, Math.sin(Math.PI * Math.pow(u, peak)));
    // swings out to the left, round the wall, then back in
    const x = 46 + (236 - 46) * u - side * Math.sin(Math.PI * u) + shake * Math.sin(u * Math.PI * 7) * Math.min(1, u * 3) * (1 - u * 0.3);
    const y = 128 + (40 - 128) * u - loft * arch;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return 'M' + pts.join('L');
}
function preview() {
  const trail = line('', 'ru-flight');
  trail.setAttribute('pathLength', '1');
  const speed = line('M70 134l24-9M62 120l20-8M92 140l18-7', 'ru-speed');
  const node = art('ru-preview', 320, 150,
    line('M168 62V22h112v40', 'ru-post'), line('M168 34h112M196 22v40M224 22v40M252 22v40', 'ru-net'), line('M8 142h304', 'ru-ground'),
    [128, 143, 158, 173].map((x) => man(x, 98)),
    speed, trail,
    svg('circle', { cx: 46, cy: 128, r: 8, class: 'ru-ball' }), svg('circle', { cx: 236, cy: 40, r: 5.5, class: 'ru-ball' }));
  node.setAttribute('viewBox', '0 -20 320 170'); // headroom for the high shots
  let last = null;
  const draw = (traits) => {
    const d = flightD(traits);
    if (d === last) return;
    last = d;
    trail.setAttribute('d', d);
    speed.style.display = traits.includes('rocket') ? '' : 'none';
    // restart the CSS draw-in
    trail.classList.remove('go');
    void node.getBoundingClientRect();
    trail.classList.add('go');
  };
  return { node, draw };
}

/* ---------- rank up ---------- */
const RARITY = { common: 'Common', rare: 'Rare', wild: 'Wild' };
function rankUp(vm, ctx) {
  const from = vm.from || {}, to = vm.to || {};
  const cards = list(vm.cards), goals = list(vm.goals), opens = list(vm.opens);
  const hero = h('div', 'ru-hero',
    h('div', 'ru-change',
      h('div', 'ru-old', rankBadge(from.n, 44), t('span', '', from.name)),
      t('span', 'ru-to', 'to'),
      h('div', 'ru-new', rankBadge(to.n, 104))),
    h('p', 'ru-tab', t('span', '', vm.headline || 'New rank')),
    t('h1', 'ru-slam', to.name),
    to.where ? t('p', 'ru-where', to.where) : null,
    vm.sub ? t('p', 'ru-sub', vm.sub) : null);
  const opened = opens.length ? h('section', 'ru-panel ru-opens', t('h2', 'ru-h2', 'Now open'), h('ul', '', opens.map((o) => t('li', '', o)))) : null;
  const rewards = cards.length ? h('section', 'ru-rewards',
    t('h2', 'ru-h2', 'Pick 1 reward'),
    t('p', 'ru-note', 'Yours for the rest of this career.'),
    h('div', 'ru-cards', cards.map((p, i) => {
      const b = tap('ru-card ' + (p.rarity || 'rare'), once(() => ctx.act('pick', { id: p.id })),
        h('span', 'ru-card-art', kit.svgIcon(p.icon || 'star', 36)),
        h('span', 'ru-card-main',
          t('span', 'ru-card-kind', RARITY[p.rarity] || 'Rare'),
          t('span', 'ru-card-name', p.name),
          t('span', 'ru-card-text', p.text)),
        t('span', 'ru-take', 'Take'));
      b.style.setProperty('--i', i);
      b.dataset.id = p.id;
      return b;
    }))) : null;
  const next = goals.length ? h('section', 'ru-panel ru-goals', t('h2', 'ru-h2', 'New goals'), goalList(goals)) : null;
  const foot = cards.length ? null : h('div', 'foot ru-foot', kit.btn({ label: 'Continue', kind: 'main', onClick: once(() => ctx.act('continue')) }));
  return screen('rankup', ctx, scroll(hero, opened, rewards, next), foot);
}

/* ---------- wall trait ---------- */
function wallTrait(vm, ctx) {
  return screen('wall', ctx, scroll(
    head('New edge', vm.title || 'Read the wall', vm.text),
    h('div', 'ru-walls', list(vm.options).map((o, i) => {
      const b = tap('ru-wall', once(() => ctx.act('choose', { id: o.id })),
        h('span', 'ru-wall-art', wallPicture(o.id)),
        h('span', 'ru-wall-main',
          h('span', 'ru-card-name', kit.svgIcon(o.icon || 'target', 22), t('span', '', o.name)),
          t('span', 'ru-card-text', o.text)),
        t('span', 'ru-take', 'Choose'));
      b.style.setProperty('--i', i);
      b.dataset.id = o.id;
      return b;
    }))));
}

/* ---------- signature ---------- */
// kept outside the screen so a host redraw does not lose what was typed or picked
let draft = null;
function signature(vm, ctx) {
  const max = vm.nameMax || 16;
  const def = String(vm.defaultName || 'The Floodlight');
  if (!draft || draft.def !== def) draft = { def, name: def, picks: [] };
  const d = draft;
  const traits = list(vm.traits);
  d.picks = d.picks.filter((id) => traits.some((x) => x.id === id));

  const input = kit.el('input', { class: 'ru-input', attrs: { type: 'text', id: 'ru-name', maxlength: max, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' } });
  input.value = d.name;
  const view = preview();
  const count = t('p', 'ru-note ru-count', '');
  count.setAttribute('aria-live', 'polite');
  const build = kit.btn({ label: 'Build', kind: 'main', id: 'ru-build' });
  const chips = traits.map((x) => {
    const b = tap('ru-trait', () => {
      const at = d.picks.indexOf(x.id);
      if (at >= 0) d.picks.splice(at, 1);
      else { d.picks.push(x.id); if (d.picks.length > 2) d.picks.shift(); } // admin default: a third pick replaces the oldest
      update();
    },
      h('span', 'ru-trait-top', kit.svgIcon(x.icon || 'ball', 22), t('span', 'ru-trait-name', x.name), h('span', 'ru-tick', kit.svgIcon('check', 16))),
      t('span', 'ru-card-text', x.text));
    b.dataset.id = x.id;
    return b;
  });
  function update() {
    for (const b of chips) {
      const on = d.picks.includes(b.dataset.id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    view.draw(d.picks);
    count.textContent = `${d.picks.length} of 2 traits picked`;
    build.disabled = d.picks.length !== 2;
  }
  let built = false;
  build.addEventListener('click', () => {
    if (built || d.picks.length !== 2) return;
    built = true;
    setTimeout(() => { built = false; }, 500);
    const out = { traits: d.picks.slice(), name: input.value.trim() || def };
    draft = null;
    ctx.act('build', out);
  });

  const sc = scroll(
    head('Legend shot', vm.title || 'Build your shot', vm.text),
    h('div', 'ru-namebox', kit.el('label', { class: 'ru-label', attrs: { for: 'ru-name' }, text: 'Shot name' }), input),
    view.node,
    count,
    h('div', 'ru-traits', chips));

  // phone keyboard: pad the scroller by the covered height and keep the field in view
  const vv = window.visualViewport;
  const fit = () => {
    if (!input.isConnected) return unfit();
    const covered = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    sc.style.paddingBottom = covered > 60 ? covered + 'px' : '';
    input.scrollIntoView({ block: 'nearest' });
  };
  const unfit = () => { vv?.removeEventListener('resize', fit); sc.style.paddingBottom = ''; };
  input.addEventListener('focus', () => { if (input.value === def) input.select(); vv?.addEventListener('resize', fit); setTimeout(fit, 300); });
  input.addEventListener('blur', unfit);
  input.addEventListener('input', () => { d.name = input.value; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); input.blur(); } });

  update();
  return screen('sig', ctx, sc, h('div', 'foot ru-foot', build));
}

export const rankupScreens = { rankUp, wallTrait, signature };
