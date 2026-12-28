// Skill tree screens (CONTRACT-fk4 section 6): trees overlay and classPick. Built only from their view models.
import * as kit from './ui-kit.js';

const list = (v) => (Array.isArray(v) ? v : []);
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const h = (tag, cls, ...kids) => kit.el(tag, cls ? { class: cls } : {}, ...kids.flat().filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
const t = (tag, cls, text) => kit.el(tag, { class: cls, text: String(text ?? '') });
const pts = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
function tap(cls, onClick, ...kids) {
  const b = h('button', cls, ...kids);
  b.type = 'button';
  if (onClick) b.addEventListener('click', onClick);
  return b;
}
// a double tap cannot buy or pick twice
function once(fn) {
  let at = 0;
  return () => { const now = Date.now(); if (now - at < 400) return; at = now; fn(); };
}

// pictures are a screen matter, so they live here and not in the view model. Admin default.
const ICON = {
  a1: 'curl', a2: 'ball', a3: 'ghost', a4: 'target', a5: 'long', a6: 'rain', a7: 'talk', a8: 'wind', a9: 'star', a10: 'crown',
  c1: 'dumbbell', c2: 'body', c3: 'ball', c4: 'bolt', c5: 'flag', c6: 'long', c7: 'goal', c8: 'plus', c9: 'fire', c10: 'storm',
  i1: 'heart', i2: 'minus', i3: 'glove', i4: 'ball', i5: 'wind', i6: 'star', i7: 'storm', i8: 'ghost', i9: 'trophy', i10: 'crown',
  charm: 'talk', discipline: 'dumbbell', wit: 'brain', cool: 'heart',
};

/* ---------- life: four short branches, also used by the points screen and the profile ---------- */
/** rows of lifeVM. onPlace(id) turns every lane with room into a button. */
export function lifeLanes(rows, { onPlace, left = 0 } = {}) {
  return h('div', 'tr-lanes', list(rows).map((r) => {
    const max = num(r.max, 2), lv = Math.min(num(r.lv), max), full = lv >= max;
    const can = !!onPlace && !full && left > 0 && r.can !== false;
    const steps = [];
    for (let i = 0; i < max; i++) {
      const on = i < lv;
      steps.push(h('i', 'tr-link' + (on ? ' on' : '')), h('span', `tr-step ${on ? 'owned' : i === lv && can ? 'can' : 'locked'}`, on ? kit.svgIcon('check', 18) : i === lv && can ? kit.svgIcon('plus', 18) : t('b', '', i + 1)));
    }
    const track = h('span', 'tr-track', h('span', 'tr-medal' + (lv ? ' owned' : ''), kit.svgIcon(ICON[r.id] || 'heart', 26)), steps);
    track.setAttribute('aria-hidden', 'true');
    const body = [
      h('span', 'tr-lane-top', h('span', 'tr-lane-id', t('b', 'tr-lane-name', r.name), t('span', 'tr-lane-lv', full ? 'Full' : `Step ${lv} of ${max}`)), track),
      lv && r.effect ? t('span', 'tr-lane-text', `Now: ${r.effect}`) : null,
      !full && r.next ? t('span', 'tr-lane-text next', `Next: ${r.next}`) : null,
      can ? h('span', 'tr-lane-go', kit.svgIcon('plus', 18), t('span', '', 'Place a point')) : null,
    ];
    if (!onPlace) return h('div', 'tr-lane', body);
    const b = tap('tr-lane', once(() => onPlace(r.id)), body);
    b.disabled = !can;
    b.dataset.id = r.id;
    return b;
  }));
}

/* ---------- one football tree ---------- */
const nodeStateOf = (n, open) => (n.owned ? 'owned' : n.can ? 'can' : open ? 'short' : 'locked');
const STATE_WORD = { owned: () => 'Owned', can: (n) => `Buy: ${pts(num(n.cost, 1))}`, short: (n) => `Costs ${num(n.cost, 1)}`, locked: () => 'Locked' };
const BADGE = { owned: 'check', can: 'plus', locked: 'lock' };

function classLine(vm, tree) {
  if (tree.mine) return `${tree.name} is your class: open to you`;
  if (vm.cls) return `Only for the ${tree.name} class. You are ${vm.clsName || 'another class'}`;
  return vm.classDue ? 'Pick your class at the training ground' : 'Pick a class at First Team to open';
}

function treeView(vm, tree, state, fresh, onPick) {
  const nodes = list(tree.nodes);
  const have = nodes.filter((n) => n.owned).length;
  // nodes that open together share a row: a pair forks off the trunk, a single one sits on it
  const rows = [];
  for (const n of nodes) {
    const last = rows[rows.length - 1];
    if (last && last.min === num(n.min) && last.upper === !!n.upper && last.nodes.length < 2) last.nodes.push(n);
    else rows.push({ min: num(n.min), upper: !!n.upper, nodes: [n] });
  }
  for (const r of rows) r.open = have >= r.min && (!r.upper || !!tree.mine);
  const root = h('div', 'tr-tree');
  root.style.setProperty('--c', tree.colour || '#19c3b1');
  const buttons = new Map();
  rows.forEach((r, i) => {
    const lit = r.open ? ' lit' : '';
    if (r.upper && !rows[i - 1]?.upper) {
      root.append(h('div', `tr-class${tree.mine ? ' mine' : ''}`, kit.svgIcon(tree.mine ? 'check' : 'lock', 20),
        h('div', '', t('b', '', 'Upper branch'), t('span', '', classLine(vm, tree)))));
    }
    if (r.min > 0 && r.min !== rows[i - 1]?.min) {
      const met = have >= r.min;
      root.append(h('div', 'tr-gate' + lit, h('span', '', kit.svgIcon(met ? 'check' : 'lock', 14),
        t('span', '', met ? `${r.min} bought` : `Needs ${r.min} bought, ${r.min - have} to go`))));
    }
    const row = h('div', `tr-row${r.nodes.length === 1 ? ' solo' : ''}${lit}${rows[i + 1]?.open ? ' on' : ''}${i === 0 ? ' first' : ''}${i === rows.length - 1 ? ' last' : ''}`);
    r.nodes.forEach((n, k) => {
      const st = nodeStateOf(n, r.open);
      const b = tap(`tr-node ${st}${k === 0 && r.nodes.length === 2 ? ' left' : ''}${n.id === fresh ? ' fresh' : ''}`, () => onPick(n.id),
        h('span', 'tr-medal', kit.svgIcon(ICON[n.id] || tree.icon || 'star', 28),
          h('i', 'tr-badge', BADGE[st] ? kit.svgIcon(BADGE[st], 14) : t('b', '', num(n.cost, 1)))),
        h('span', 'tr-name', t('b', '', n.name), t('span', '', (n.move ? 'Move. ' : '') + STATE_WORD[st](n))));
      b.dataset.id = n.id;
      b.dataset.state = st;
      buttons.set(n.id, b);
      row.append(b);
    });
    root.append(row);
  });
  const mark = (id) => { for (const [k, b] of buttons) { b.classList.toggle('sel', k === id); b.setAttribute('aria-pressed', String(k === id)); } };
  mark(state.sel);
  return { root, mark };
}

/* ---------- trees overlay ---------- */
// kept outside the screen: the host rebuilds the overlay after every buy
const memo = { tab: null, sel: {}, top: {}, owned: null };

function trees(vm, ctx) {
  const all = list(vm.trees);
  const points = num(vm.points), respecs = num(vm.respecs);
  const ids = [...all.map((x) => x.id), 'life'];
  if (!ids.includes(memo.tab)) memo.tab = vm.cls || ids[0];
  const ownedNow = new Set(all.flatMap((x) => list(x.nodes).filter((n) => n.owned).map((n) => n.id)));
  // exactly one new node since the last build = it was just bought: let it pop
  const news = memo.owned ? [...ownedNow].filter((id) => !memo.owned.has(id)) : [];
  let fresh = news.length === 1 ? news[0] : null;
  memo.owned = ownedNow;

  const maxed = num(vm.cap) > 0 && num(vm.level, 1) >= vm.cap;
  const xp = h('div', 'tr-xp', h('span', 'tr-bar', h('i', '')), t('span', '', maxed ? 'Top level' : `${Math.floor(num(vm.xp))} of ${num(vm.need)} xp`));
  xp.querySelector('i').style.width = (maxed ? 100 : Math.min(100, (num(vm.xp) / Math.max(1, num(vm.need, 1))) * 100)) + '%';
  const top = h('header', 'tr-top',
    h('div', 'tr-id', t('span', 'tab', `Kicker level ${num(vm.level, 1)}`), t('h1', '', 'Skill trees')),
    h('div', 'tr-points', t('b', ''), t('span', '')),
    xp);
  /** The Life tab has its own points: the chip counts the ones you can use on this tab. */
  function chip(n, life) {
    const c = top.querySelector('.tr-points');
    c.classList.toggle('some', n > 0);
    c.children[0].textContent = n;
    c.classList.toggle('life', life);
    c.children[1].textContent = `${life ? 'life\n' : ''}${n === 1 ? 'point' : 'points'}`; // two short lines: the head keeps its height
  }

  const tabs = kit.el('div', { class: 'tabs tr-tabs', attrs: { role: 'tablist' } });
  const sc = h('div', 'scroll tr-scroll');
  const dock = h('div', 'foot tr-dock');
  const back = () => { const b = kit.btn({ label: 'Back', icon: 'back', onClick: () => ctx.ui('back') }); b.classList.add('tr-back'); return b; };
  sc.addEventListener('scroll', () => { memo.top[memo.tab] = sc.scrollTop; }, { passive: true });

  function detail(tree, id) {
    const n = list(tree.nodes).find((x) => x.id === id);
    if (!n) { dock.replaceChildren(back()); return; }
    const cost = num(n.cost, 1);
    const line = n.owned ? 'Yours. Always on.' : n.can ? `Costs ${pts(cost)}. You have ${points}.` : n.why || `Costs ${pts(cost)}. You have ${points}.`;
    // open, only the points are missing: say how many, no padlock
    const open = list(tree.nodes).filter((x) => x.owned).length >= num(n.min) && (!n.upper || !!tree.mine);
    const gap = !n.owned && !n.can && open ? Math.max(1, cost - points) : 0;
    const buy = kit.btn({ label: n.owned ? 'Owned' : n.can ? `Buy for ${pts(cost)}` : gap ? `Need ${pts(gap)}` : 'Locked', icon: n.owned ? 'check' : n.can ? 'plus' : gap ? undefined : 'lock', kind: n.can && !n.owned ? 'main' : 'ghost', disabled: n.owned || !n.can, onClick: once(() => ctx.ui('buyNode', { id: n.id })) });
    buy.classList.add('tr-buy');
    const say = h('div', 'tr-detail', h('p', 'tr-detail-name', t('b', '', n.name), n.move ? t('span', 'tr-tag', 'Move') : null),
      t('p', '', n.text), t('p', 'tr-why' + (n.can && !n.owned ? ' go' : ''), n.owned && n.move ? 'Yours. You choose when to use it.' : line));
    say.setAttribute('aria-live', 'polite');
    dock.style.setProperty('--c', tree.colour || '#19c3b1');
    dock.replaceChildren(say, back(), buy);
  }

  function lifePage() {
    const lp = num(vm.lifePoints);
    sc.replaceChildren(h('div', 'tr-page',
      t('p', 'tr-say', 'Off the pitch habits. Life points come from events and life cards, not from kicks.'),
      lp ? t('p', 'tr-say gold', `${pts(lp)} waiting. You place them at the next event.`) : null,
      lifeLanes(vm.life)));
    dock.replaceChildren(back());
  }

  function treePage(tree) {
    const nodes = list(tree.nodes);
    if (!nodes.some((n) => n.id === memo.sel[tree.id])) memo.sel[tree.id] = (nodes.find((n) => n.can && !n.owned) || nodes.find((n) => !n.owned) || nodes[0])?.id;
    const st = { sel: memo.sel[tree.id] };
    const view = treeView(vm, tree, st, fresh, (id) => { memo.sel[tree.id] = id; view.mark(id); detail(tree, id); });
    fresh = null;
    const m = tree.mastery;
    const mastery = m ? h('div', 'tr-mastery' + (m.done ? ' done' : ''), kit.svgIcon(m.done ? 'check' : 'trophy', 20),
      h('div', '', h('p', '', t('b', '', 'Mastery'), t('span', '', m.done ? 'Done' : `${Math.floor(num(m.have))} of ${num(m.need)}`)), m.text ? t('p', '', m.text.replace(/^Master(y \d+ of \d+|ed)\.\s*/, '')) : null)) : null;
    let armed = false;
    const spent = ownedNow.size > 0;
    const reset = kit.btn({ label: 'Reset all trees', sub: respecs < 1 ? 'You get 1 reset with every rank up' : !spent ? 'Nothing bought yet' : `Points come back. ${respecs} ${respecs === 1 ? 'reset' : 'resets'} left`, disabled: respecs < 1 || !spent,
      onClick: () => {
        if (!armed) { armed = true; reset.classList.add('btn--danger'); reset.querySelector('.btn-label').textContent = 'Tap again to reset'; return; }
        armed = false; memo.sel = {}; ctx.ui('respec');
      } });
    reset.classList.add('tr-reset');
    sc.replaceChildren(h('div', 'tr-page', t('p', 'tr-say', tree.text || tree.tag), view.root, mastery, reset));
    detail(tree, st.sel);
  }

  function pick(id) {
    memo.tab = id;
    for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.tab === id));
    const tree = all.find((x) => x.id === id);
    chip(tree ? points : num(vm.lifePoints), !tree);
    if (tree) treePage(tree); else lifePage();
    const y = memo.top[id] || 0;
    sc.scrollTop = y;
    requestAnimationFrame(() => { if (memo.tab === id) sc.scrollTop = y; });
  }
  for (const x of [...all, { id: 'life', name: 'Life', icon: 'heart', colour: '#f2ead8' }]) {
    const n = list(x.nodes).filter((k) => k.can && !k.owned).length;
    const b = tap('', () => pick(x.id), kit.svgIcon(x.icon || 'star', 20), t('span', '', x.name));
    b.dataset.tab = x.id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', [x.name, x.mine ? 'your class' : '', n ? `${n} to buy` : ''].filter(Boolean).join(', '));
    b.style.setProperty('--c', x.colour || '#19c3b1');
    if (x.mine) b.classList.add('mine');
    tabs.append(b);
  }
  const root = h('section', 'screen tr tr-trees', top, tabs, sc, dock);
  pick(memo.tab);
  return root;
}

/* ---------- class pick ---------- */
let choice = null;
function classPick(vm, ctx) {
  const options = list(vm.options);
  if (!options.some((o) => o.id === choice)) choice = null;
  const go = kit.btn({ label: 'Pick a class', kind: 'main', onClick: once(() => { if (!choice) return; const id = choice; choice = null; ctx.act('choose', { id }); }) });
  const cards = options.map((o) => {
    const b = tap('tr-pick', () => { choice = o.id; update(); b.scrollIntoView({ block: 'nearest' }); },
      h('span', 'tr-pick-top', h('span', 'tr-medal', kit.svgIcon(o.icon || 'star', 30)), h('span', 'tr-pick-id', t('b', '', o.name), t('span', '', o.tag)), h('span', 'tr-radio', kit.svgIcon('check', 18))),
      o.text ? t('span', 'tr-pick-text', o.text) : null,
      o.top ? h('span', 'tr-pick-best', t('span', 'tr-tag', 'Top of the tree'), t('b', '', o.top.name), t('span', '', o.top.text)) : null,
      h('span', 'tr-pick-nodes', list(o.nodes).filter((n) => n.name !== o.top?.name).map((n) => h('span', '', t('b', '', n.name), t('span', '', n.text)))));
    b.dataset.id = o.id;
    b.style.setProperty('--c', o.colour || '#19c3b1');
    return b;
  });
  function update() {
    for (const b of cards) { const on = b.dataset.id === choice; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    const o = options.find((x) => x.id === choice);
    go.disabled = !o;
    go.querySelector('.btn-label').textContent = o ? `Choose ${o.name}` : 'Pick a class';
  }
  update();
  const r = num(vm.respecs);
  return h('section', 'screen tr tr-classpick',
    h('div', 'scroll tr-scroll', h('div', 'tr-page',
      h('header', 'tr-classhead', t('span', 'tab', 'First Team'), t('h1', '', 'What kind of kicker?'),
        t('p', '', `Your class opens the upper branch of one tree. It stays for the whole career.${r > 0 ? ` You can still reset your points ${r === 1 ? 'once' : `${r} times`}.` : ''}`)),
      h('div', 'tr-picks', cards))),
    h('div', 'foot tr-dock', go));
}

export const treeScreens = { trees, classPick };
