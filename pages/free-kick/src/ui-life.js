// ui-life.js: map, life deck, perk, shop and rest screens + deck overlay. Pure views: (vm, ctx) -> element.
import { el, btn, svgIcon, fmtMoney, SUIT } from './ui-kit.js';
import { cardById } from './cards.js';
import { rankBadge } from './ui-rank.js';

const SUITS = ['Money', 'Body', 'Mind', 'Fame', 'Trouble'];
const HUE = { Money: '#f2b84b', Body: '#5fd07a', Mind: '#6fb4ff', Fame: '#ff8ac4', Trouble: '#e0465a' };
const hue = (s) => SUIT?.[s]?.colour || HUE[s] || '#f2ead8';
// Own suit emblems (64x64, stroke = suit colour).
const EMBLEM = {
  Money: '<ellipse cx="32" cy="18" rx="18" ry="7"/><path d="M14 18v10c0 4 8 7 18 7s18-3 18-7V18M14 28v10c0 4 8 7 18 7s18-3 18-7V28M14 38v9c0 4 8 7 18 7s18-3 18-7v-9"/>',
  Body: '<path d="M32 54C17 44 8 35 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 11-9 20-24 30z"/><path d="M12 32h11l5-9 7 17 5-8h12"/>',
  Mind: '<path d="M6 32s10-17 26-17 26 17 26 17-10 17-26 17S6 32 6 32z"/><circle cx="32" cy="32" r="9"/><path d="M32 4v5M32 55v5M13 9l4 5M51 9l-4 5"/>',
  Fame: '<path d="M32 7l7 15 16 2-12 11 3 17-14-8-14 8 3-17L9 24l16-2z"/><path d="M7 49l6-3M57 49l-6-3M32 55v5"/>',
  Trouble: '<path d="M32 7l27 48H5z"/><path d="M35 22l-9 15h7l-4 12 11-17h-7z"/>',
};
const TONE = { good: ['check', 'Upside'], bad: ['minus', 'Downside'], mixed: ['bolt', 'Mixed'] };
const RARITY = { common: { word: 'Common', colour: '#9fb4c8', pips: 1 }, rare: { word: 'Rare', colour: '#19c3b1', pips: 2 }, wild: { word: 'Wild', colour: '#f2b84b', pips: 3 } };
const NODE_COLOUR = '#19c3b1';

const h = (tag, props, ...kids) => el(tag, props, ...kids.flat(3).filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
const money = (n) => (fmtMoney ? fmtMoney(n) : String(n));
// card chips arrive as "+1200 cash": show them as money
const cashText = (s) => String(s).replace(/([+-])(\d+) cash\b/g, (_, sign, n) => sign + money(+n));

function icon(name, size = 20) {
  const box = h('span', { class: 'lf-ic', attrs: { 'aria-hidden': 'true' } });
  const v = svgIcon(name, size);
  if (typeof v === 'string') box.innerHTML = v; else if (v) box.append(v);
  return box;
}
function emblem(suit, size = 48) {
  return h('span', {
    class: 'lf-emblem', attrs: { 'aria-hidden': 'true' },
    html: `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${EMBLEM[suit] || EMBLEM.Mind}</svg>`,
  });
}
function reduced(ctx) {
  return !!ctx?.save?.get?.('settings', {})?.reducedMotion;
}
function screen(name, ctx, ...kids) {
  return h('div', { class: `screen lf lf-${name}${reduced(ctx) ? ' lf-still' : ''}` }, ...kids);
}
function head(kicker, title, sub, ...extra) {
  return h('header', { class: 'lf-head' },
    h('div', { class: 'lf-headtext' },
      kicker && h('p', { class: 'lf-tab' }, h('span', {}, kicker)),
      h('h1', {}, title),
      sub && h('p', { class: 'lf-sub' }, sub)),
    ...extra);
}
const scroll = (...kids) => h('div', { class: 'scroll' }, ...kids);
const foot = (...kids) => h('div', { class: 'foot' }, ...kids);
// Taps lock after the first one so a double tap cannot act twice.
function once(node, fn) {
  return () => {
    const root = node.closest?.('.lf') || node;
    if (root.dataset.busy) return;
    root.dataset.busy = '1';
    setTimeout(() => delete root.dataset.busy, 350);
    fn();
  };
}
function tap(props, fn, ...kids) {
  const b = h('button', { ...props, attrs: { type: 'button', ...(props.attrs || {}) } }, ...kids);
  b.addEventListener('click', once(b, fn));
  return b;
}

/* ---------- map ---------- */
const ROW_H = 112, PAD_TOP = 20, NODE_C = 30; // px
const TRIAL_C = 36, TRIAL_EXTRA = 34; // the trial node is bigger and needs more air above the boss
const SVG_NS = 'http://www.w3.org/2000/svg';

function pips(danger) {
  const n = Math.max(0, Math.min(5, Math.round(danger || 0)));
  return h('span', { class: 'lf-pips', attrs: { 'aria-hidden': 'true' } },
    [0, 1, 2, 3, 4].map((i) => h('i', { class: i < n ? 'on' : '' })));
}

// "Goals 2 of 3", or what stands in for it once there are none left to chase.
function rankLine(k) {
  if (k.last || k.n >= 6) return 'Farewell season';
  if (k.ready) return 'Trial ready';
  return `Goals ${Math.min(k.met ?? 0, k.need ?? 3)} of ${k.need ?? 3}`;
}
// Compact rank button in the map head. Opens the rank card.
function rankBar(k, ctx) {
  return tap({ class: `lf-rankbar${k.ready && !k.last ? ' ready' : ''}`, attrs: { id: 'lf-rank', 'aria-label': `Rank card. ${k.name}. ${rankLine(k)}` } },
    () => ctx.ui('openRank'),
    h('span', { class: 'lf-rankbadge', attrs: { 'aria-hidden': 'true' } }, rankBadge(k.n, 34)),
    h('span', { class: 'lf-ranktext' }, h('b', {}, k.name), h('span', {}, rankLine(k))));
}

function map(vm, ctx) {
  const rows = vm.rows || [];
  const count = rows.length;
  const at = new Map();
  const hasTrial = !!rows[count - 1]?.some((n) => n.type === 'trial');
  const extra = hasTrial ? TRIAL_EXTRA : 0;
  const rank = vm.rank || null;
  rows.forEach((row, r) => {
    const sorted = [...row].sort((a, b) => a.col - b.col);
    sorted.forEach((n, i) => at.set(n.id, {
      n, r, x: ((i + 0.5) / sorted.length) * 100,
      y: n.type === 'trial' ? PAD_TOP + TRIAL_C : PAD_TOP + (count - 1 - r) * ROW_H + NODE_C + extra,
    }));
  });
  const reach = new Set(vm.reachable || []);
  const height = PAD_TOP * 2 + count * ROW_H + extra + (vm.pos ? 0 : 56);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'lf-links');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', height);
  svg.setAttribute('aria-hidden', 'true');
  const line = (x1, y1, x2, y2, cls) => {
    const l = document.createElementNS(SVG_NS, 'line');
    l.setAttribute('x1', `${x1}%`); l.setAttribute('y1', y1);
    l.setAttribute('x2', `${x2}%`); l.setAttribute('y2', y2);
    l.setAttribute('class', cls);
    svg.append(l);
  };
  for (const a of at.values()) {
    for (const id of a.n.next || []) {
      const b = at.get(id);
      if (!b) continue;
      const open = a.n.id === vm.pos && reach.has(id);
      const walked = a.n.done && (b.n.done || id === vm.pos);
      line(a.x, a.y, b.x, b.y, open ? 'open' : walked ? 'walked' : '');
    }
  }
  const startY = PAD_TOP + count * ROW_H + extra + 24;
  if (!vm.pos) for (const id of reach) { const b = at.get(id); if (b) line(50, startY, b.x, b.y, 'open'); }

  const canvas = h('div', { class: 'lf-canvas', attrs: { style: `height:${height}px` } });
  canvas.append(svg);
  for (const { n, x, y } of at.values()) {
    if (n.type === 'trial') { canvas.append(trialNode(n, x, y, { can: reach.has(n.id), here: n.id === vm.pos, rank, ctx })); continue; }
    const can = reach.has(n.id);
    const here = n.id === vm.pos;
    const cls = `lf-node lf-t-${n.type}${can ? ' can' : ''}${here ? ' here' : ''}${n.done && !here ? ' done' : ''}`;
    const word = n.name || n.type;
    const label = `${word}${n.danger > 0 ? `, danger ${n.danger} of 5` : ''}${here ? ', you are here' : ''}${can ? ', open' : n.done ? ', done' : ''}`;
    const kids = [
      h('span', { class: 'lf-disc' }, icon(n.done && !here ? 'check' : n.icon || 'ball', 26)),
      h('span', { class: 'lf-word' }, word),
      n.danger > 0 ? pips(n.danger) : null,
      here ? h('span', { class: 'lf-you' }, 'You') : null,
    ];
    const props = { class: cls, attrs: { style: `left:${x}%;top:${y - NODE_C}px;--c:${n.colour || NODE_COLOUR}`, 'data-id': n.id, 'aria-label': label, title: n.sub || word } };
    canvas.append(can ? tap(props, () => ctx.act('go', { id: n.id }), kids) : h('div', props, kids));
  }
  if (!vm.pos) canvas.append(h('div', { class: 'lf-start', attrs: { style: `top:${startY - 18}px` } }, 'Kick off'));

  const scroller = scroll(canvas);
  // Put the current spot low in the view so the choices above it are on screen. Runs once, when laid out.
  const focusY = at.get(vm.pos)?.y ?? startY;
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      if (!scroller.clientHeight) return;
      scroller.scrollTop = Math.max(0, focusY - scroller.clientHeight * 0.68);
      ro.disconnect();
    });
    ro.observe(scroller);
  }
  // The kicker already says the season, so the title drops it to make room for the rank button.
  const title = String(vm.title || 'The road');
  return screen('map', ctx,
    head(`Season ${vm.season}`, rank ? title.replace(/, season \d+$/i, '') : title,
      rank ? 'Diamonds show danger.' : 'Pick a lit stop. Diamonds show danger.',
      rank ? rankBar(rank, ctx) : null),
    scroller,
    foot(
      btn({ label: 'Deck', icon: 'deck', kind: 'ghost', id: 'lf-deck', onClick: () => ctx.ui('openDeck') }),
      btn({ label: 'Profile', icon: 'star', kind: 'ghost', id: 'lf-profile', onClick: () => ctx.ui('openProfile') }),
      btn({ label: 'Settings', icon: 'gear', kind: 'ghost', id: 'lf-settings', onClick: () => ctx.ui('openSettings') })));
}

// The season-end trial kick: a gold trophy above the boss, locked until enough goals are met.
function trialNode(n, x, y, { can, here, rank, ctx }) {
  const locked = !!n.locked && !here && !n.done;
  const waiting = locked && !!rank?.ready; // goals are in, only the boss is left
  const need = rank ? `${Math.min(rank.met ?? 0, rank.need ?? 3)} of ${rank.need ?? 3} goals` : '';
  const sub = locked ? (n.sub || (waiting ? 'Open after the boss' : need) || 'Locked') : n.done ? 'Taken' : (n.sub || 'Open. Take the kick');
  const word = n.name || 'Trial Kick';
  const cls = `lf-node lf-t-trial${waiting ? ' waiting' : locked ? ' locked' : ' lit'}${can ? ' can' : ''}${here ? ' here' : ''}`;
  const kids = [
    h('span', { class: 'lf-disc' }, icon('trophy', 40), locked && !waiting ? h('span', { class: 'lf-lock' }, icon('lock', 18)) : null),
    h('span', { class: 'lf-word' }, word),
    h('span', { class: 'lf-trialsub' }, sub),
    here ? h('span', { class: 'lf-you' }, 'You') : null,
  ];
  const props = { class: cls, attrs: { style: `left:${x}%;top:${y - TRIAL_C}px;--c:#f2b84b`, 'data-id': n.id, 'aria-label': `${word}, ${locked && !waiting ? `locked, ${sub}` : sub}` } };
  return can && !locked ? tap(props, () => ctx.act('go', { id: n.id }), kids) : h('div', props, kids);
}

/* ---------- cards ---------- */
// The one card face used by draw, choice and result.
function cardFace(c, { tag = 'div', i = 0, cta, fn, size = '' } = {}) {
  const [toneIcon, toneWord] = TONE[c.tone] || TONE.mixed;
  const m = /^(\d+) of (\d+)/.exec(c.setNote || '');
  const kids = [
    h('span', { class: 'lf-cardtop' },
      h('span', { class: 'lf-suit' }, c.suit),
      h('span', { class: `lf-tone ${c.tone || 'mixed'}` }, icon(toneIcon, 14), toneWord)),
    h('span', { class: 'lf-art' }, emblem(c.suit, size === 'small' ? 44 : 56)),
    h('span', { class: 'lf-name' }, c.name),
    h('span', { class: 'lf-text' }, c.text),
    c.setNote ? h('span', { class: 'lf-set' },
      m ? h('span', { class: 'lf-dots', attrs: { 'aria-hidden': 'true' } }, Array.from({ length: +m[2] }, (_, k) => h('i', { class: k < +m[1] ? 'on' : '' }))) : null,
      h('span', {}, c.setNote)) : null,
    cta ? h('span', { class: 'lf-cta' }, cta) : null,
  ];
  const props = { class: `lf-card ${size}`, attrs: { style: `--c:${hue(c.suit)};--i:${i}`, 'data-suit': c.suit, ...(tag === 'button' ? { 'data-i': i } : {}) } };
  return tag === 'button' ? tap(props, fn, kids) : h('div', props, kids);
}

function setRow(kept) {
  return h('div', { class: 'lf-sets', attrs: { role: 'group', 'aria-label': 'Cards kept this season by suit, 3 makes a set' } },
    SUITS.map((s) => {
      const n = Math.min(3, kept?.[s] || 0);
      return h('div', { class: 'lf-setcell', attrs: { style: `--c:${hue(s)}`, 'aria-label': `${s} ${n} of 3` } },
        emblem(s, 22),
        h('span', { class: 'lf-setname' }, s),
        h('span', { class: 'lf-dots', attrs: { 'aria-hidden': 'true' } }, [0, 1, 2].map((k) => h('i', { class: k < n ? 'on' : '' }))));
    }));
}

function life(vm, ctx) {
  const cards = vm.cards || [];
  return screen('life', ctx,
    head('Life', 'Keep one card', `The rest go to the bottom. ${vm.deckCount} in your deck.`),
    scroll(
      setRow(vm.kept),
      h('p', { class: 'lf-guide' }, 'Keep 3 of one suit in a season for a set bonus. 3 Trouble is a curse.'),
      h('div', { class: `lf-hand n${cards.length}` },
        cards.map((c, i) => cardFace(c, { tag: 'button', i, cta: 'Keep', fn: () => ctx.act('keep', { i }) })))),
    foot(btn({ label: 'View deck', icon: 'deck', kind: 'ghost', id: 'lf-deck', onClick: () => ctx.ui('openDeck') })));
}

function lifeChoice(vm, ctx) {
  return screen('choice', ctx,
    head('Life', 'Your move', 'Choices change what you draw later.'),
    scroll(h('div', { class: 'lf-split' },
      cardFace(vm.card, { size: 'small' }),
      h('div', { class: 'lf-options' }, (vm.options || []).map((o, i) =>
        tap({ class: 'lf-option glass', attrs: { 'data-i': i, style: `--i:${i + 1}` } }, () => ctx.act('choose', { i }),
          h('span', { class: 'lf-opttext' }, o.text),
          o.chips?.length ? h('span', { class: 'lf-chips' }, o.chips.map((c) =>
            h('span', { class: `lf-chip ${c.good ? 'good' : 'bad'}` }, icon(c.good ? 'plus' : 'minus', 14), h('span', {}, cashText(c.text))))) : null,
          o.deck?.length ? h('span', { class: 'lf-deckfx' }, o.deck.map((d) =>
            h('span', { class: `lf-deckline ${d.add ? 'add' : 'cut'}` }, icon('deck', 14), h('span', {}, d.text)))) : null))))));
}

function lifeResult(vm, ctx) {
  const list = (title, cls, names) => (names?.length ? h('div', { class: `lf-moved ${cls}` },
    h('h2', {}, title), h('ul', {}, names.map((n) => h('li', {}, icon(cls === 'add' ? 'plus' : 'minus', 14), h('span', {}, n))))) : null);
  const set = vm.set;
  return screen('result', ctx,
    head('Life', 'What happened'),
    scroll(h('div', { class: 'lf-split' },
      cardFace(vm.card, { size: 'small' }),
      h('div', { class: 'lf-options' },
        set ? h('div', { class: `lf-setbanner ${set.good ? 'good' : 'bad'}`, attrs: { style: `--c:${hue(set.suit)}` } },
          emblem(set.suit, 52),
          h('div', {}, h('p', { class: 'lf-setkind' }, set.good ? `${set.suit} set bonus` : `${set.suit} set curse`), h('h2', {}, set.name), h('p', {}, set.text))) : null,
        h('div', { class: 'lf-outcome glass' }, (vm.lines || []).map((t) => h('p', {}, t))),
        list('Into your deck', 'add', vm.added),
        list('Out of your deck', 'cut', vm.removed)))),
    foot(btn({ label: 'Continue', kind: 'main', id: 'lf-continue', onClick: () => ctx.act('continue') })));
}

/* ---------- perk ---------- */
function perk(vm, ctx) {
  return screen('perk', ctx,
    head('Reward', 'Pick a perk', 'Lasts until the season ends.'),
    scroll(h('div', { class: 'lf-hand n3' }, (vm.cards || []).map((p, i) => {
      const r = RARITY[p.rarity] || RARITY.common;
      return tap({ class: `lf-card lf-perkcard ${p.rarity}`, attrs: { style: `--c:${r.colour};--i:${i}`, 'data-id': p.id } }, () => ctx.act('pick', { id: p.id }),
        h('span', { class: 'lf-cardtop' },
          h('span', { class: 'lf-suit' }, r.word, h('span', { class: 'lf-gems', attrs: { 'aria-hidden': 'true' } }, Array.from({ length: r.pips }, () => h('i', {})))),
          h('span', { class: 'lf-tone' }, p.kind === 'shot' ? 'New shot' : p.kind === 'wild' ? 'Rule breaker' : 'Stat boost')),
        h('span', { class: 'lf-art' }, icon(p.icon || 'ball', 44)),
        h('span', { class: 'lf-name' }, p.name),
        h('span', { class: 'lf-text' }, p.text),
        h('span', { class: 'lf-cta' }, 'Take'));
    }))),
    foot(
      vm.reroll ? btn({ label: 'Reroll', sub: money(vm.reroll.price), icon: 'coin', kind: 'ghost', id: 'lf-reroll', disabled: !vm.reroll.can, onClick: () => ctx.act('reroll') }) : null,
      vm.skip ? btn({ label: 'Skip', sub: `Take ${money(vm.skip.money)}`, kind: 'ghost', id: 'lf-skip', onClick: () => ctx.act('skip') }) : null));
}

/* ---------- shop ---------- */
const KIND_ICON = { perk: 'bolt', form: 'heart', cut: 'close', trouble: 'close' };
function shop(vm, ctx) {
  return screen('shop', ctx,
    head('Shop', 'The kit room', 'Cash only. No refunds, no sympathy.',
      h('div', { class: 'lf-wallet', attrs: { 'aria-label': `Money ${money(vm.money)}` } }, icon('coin', 20), h('b', {}, money(vm.money)))),
    scroll(h('div', { class: 'lf-shelf' }, (vm.items || []).map((it, i) => {
      const off = it.sold || !it.can;
      const b = tap({ class: `lf-item glass${it.sold ? ' sold' : off ? ' poor' : ''}`, attrs: { 'data-id': it.id, style: `--i:${i}`, ...(off ? { disabled: '' } : {}) } }, () => ctx.act('buy', { id: it.id }),
        h('span', { class: 'lf-itemicon' }, icon(KIND_ICON[it.kind] || 'bag', 26)),
        h('span', { class: 'lf-itembody' }, h('span', { class: 'lf-name' }, it.name), h('span', { class: 'lf-text' }, it.text)),
        h('span', { class: 'lf-price' }, h('b', {}, it.sold ? 'Sold' : money(it.price)), h('span', {}, it.sold ? 'Yours' : it.can ? 'Buy' : 'Too dear')));
      return b;
    }))),
    foot(btn({ label: 'Leave shop', kind: 'main', id: 'lf-leave', onClick: () => ctx.act('leave') })));
}

/* ---------- rest ---------- */
const REST_ICON = ['heart', 'deck', 'fire']; // admin default: order of the contract (form, deck, double xp)
function rest(vm, ctx) {
  return screen('rest', ctx,
    head('Rest day', 'Pick one', 'Feet up, but only for one of these.'),
    scroll(h('div', { class: 'lf-restlist' }, (vm.options || []).map((o, i) =>
      tap({ class: 'lf-restopt glass', attrs: { 'data-i': i, style: `--i:${i}` } }, () => ctx.act('choose', { i }),
        h('span', { class: 'lf-itemicon' }, icon(o.icon || REST_ICON[i] || 'bed', 30)),
        h('span', { class: 'lf-itembody' }, h('span', { class: 'lf-name' }, o.title), h('span', { class: 'lf-text' }, o.text)))))));
}

/* ---------- deck overlay ---------- */
function deck(vm, ctx) {
  // kept: cards ({suit}), card ids, suit names, or a {Suit: n} map
  const kept = {};
  if (Array.isArray(vm.kept)) for (const k of vm.kept) { const s = k?.suit || cardById(k)?.suit || k; kept[s] = (kept[s] || 0) + 1; }
  else Object.assign(kept, vm.kept);
  const close = () => ctx.ui('back');
  return screen('deck', ctx,
    head('Luck deck', `${vm.total} cards`, 'The order stays hidden.'),
    scroll(
      h('div', { class: 'lf-odds glass' },
        h('p', { class: 'lf-note' }, 'Chance for the next card. Keep 3 of a suit in one season to fire its set.'),
        SUITS.map((s) => {
          const n = Math.min(3, kept[s] || 0);
          const pct = vm.odds?.[s] || '0%';
          return h('div', { class: 'lf-oddrow', attrs: { style: `--c:${hue(s)}` } },
            emblem(s, 24),
            h('span', { class: 'lf-oddname' }, h('b', {}, s), h('small', {}, s === 'Trouble' ? 'curse' : 'bonus')),
            h('span', { class: 'lf-bar', attrs: { 'aria-hidden': 'true' } }, h('i', { attrs: { style: `width:${parseFloat(pct) || 0}%` } })),
            h('span', { class: 'lf-pct' }, pct),
            h('span', { class: 'lf-prog', attrs: { 'aria-label': `${n} of 3 kept` } },
              h('span', { class: 'lf-dots', attrs: { 'aria-hidden': 'true' } }, [0, 1, 2].map((k) => h('i', { class: k < n ? 'on' : '' }))),
              h('small', {}, `${n}/3`)));
        })),
      SUITS.map((s) => {
        const list = (vm.cards || []).filter((c) => c.suit === s);
        if (!list.length) return null;
        const total = list.reduce((a, c) => a + (c.count || 1), 0);
        return h('section', { class: 'lf-group', attrs: { style: `--c:${hue(s)}` } },
          h('h2', {}, emblem(s, 22), h('span', {}, `${s}, ${total}`)),
          h('div', { class: 'lf-minis' }, list.map((c) => {
            const [toneIcon, toneWord] = TONE[c.tone] || TONE.mixed;
            return h('div', { class: 'lf-mini' },
              h('p', { class: 'lf-minitop' }, h('b', {}, c.name), c.count > 1 ? h('span', { class: 'lf-count' }, `x${c.count}`) : null),
              h('p', { class: 'lf-text' }, c.text),
              h('p', { class: `lf-tone ${c.tone || 'mixed'}` }, icon(toneIcon, 14), h('span', {}, toneWord)));
          })));
      })),
    foot(btn({ label: 'Close', kind: 'main', id: 'lf-close', onClick: close })));
}

export const lifeScreens = { map, life, lifeChoice, lifeResult, perk, shop, rest, deck };
