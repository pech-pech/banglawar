import { h, header, tagIcon, meander, zigzag } from './common.js';
import { cardGrid } from './card.js';
import { longPress, showInfo, closeInfo } from './info.js';

const ARM_MS = 300;
let sel = null;      // selected card.index
let selAt = 0;
let key = '';        // resets the selection on a new round/pick
let host = null;
let theApp = null;

const packKey = (app, v) => `${app.run.seed}:${v.round}:${v.pickNo}:${v.cards.map((c) => c.id).join(',')}`;

export function select(index) {
  sel = index; selAt = Date.now();
  if (theApp) key = packKey(theApp, theApp.view.draftView(theApp.run));
  if (host && host.querySelector('#draft-cards')) render(host, theApp);
}

export function leave() { closeInfo(); sel = null; key = ''; host = null; theApp = null; }

function tap(index) {
  if (sel !== index) { sel = index; selAt = Date.now(); render(host, theApp); return; }
  if (Date.now() - selAt >= ARM_MS) take(index);
}

function take(index) { sel = null; theApp.act.pick(index); }

export function render(root, app) {
  host = root; theApp = app;
  closeInfo();
  const v = app.view.draftView(app.run);
  const k = packKey(app, v);
  if (k !== key) { key = k; sel = null; }

  const screen = h('div', { class: 'screen draft' },
    header(app, `Round ${v.round} · Pick ${v.pickNo}/${v.picks}`, `pass → ${v.passTo.name}`),
    v.modifier ? h('div', { class: 'modline', title: v.modifier.text }, `${v.modifier.name}: ${v.modifier.text}`) : null,
    rivals(app, v),
    meander(12),
    cardGrid(v.cards, sel, tap, take),
    zigzag(),
    strip(app, v));

  root.innerHTML = '';
  root.append(screen);

  // a double tap must not fall straight onto the TAKE button that just appeared
  const btn = screen.querySelector('#take');
  const wait = ARM_MS - (Date.now() - selAt);
  if (btn && wait > 0) {
    btn.style.pointerEvents = 'none';
    setTimeout(() => { btn.style.pointerEvents = ''; }, wait);
  }
}

function rivals(app, v) {
  const line = (r) => h('button', {
    class: `rival${r.isNextFoe ? ' foe' : ''}`, type: 'button', 'data-seat': r.seat,
    onclick: () => app.act.open('kingdom', r.seat),
  },
  h('span', { class: 'rv-who' }, r.name),
  h('span', { class: 'rv-what' },
    r.lastCard ? `took ${r.lastCard.name}` : 'has not picked yet',
    r.lastCard ? h('span', { class: 'rv-tags', html: r.lastCard.tags.map((t) => tagIcon(t, 12)).join('') }) : null),
  r.isNextFoe ? h('span', { class: 'rv-next' }, 'NEXT FOE') : null);
  return h('div', { id: 'rivals' }, v.rivals.map((r) => {
    const el = line(r);
    // held with no card yet: nothing happens, and the sheet stays shut
    longPress(el, () => { if (r.lastCard) showInfo(r.lastCard); });
    return el;
  }));
}

function strip(app, v) {
  const pre = sel === null ? null : app.view.previewPick(app.run, sel);
  const { count, max } = v.kingdom;
  return h('button', {
    id: 'kingdom-strip', class: 'king', type: 'button',
    onclick: () => app.act.open('kingdom', 0),
  },
  h('span', { class: 'ks-title' }, h('span', {}, 'MY KINGDOM'),
    h('b', {}, pre ? `${count}→${count + 1}/${max}` : `${count}/${max}`)),
  v.kingdom.tags.map((t) => {
    const ch = pre && pre.tags.find((p) => p.tag === t.tag);
    const next = ch ? ch.next : t.next;
    const n = ch ? `${ch.from}→${ch.to}` : `${t.n}`;
    return h('span', { class: `ks-tag${ch ? ' chg' : ''}`, 'data-tag': t.tag },
      h('span', { class: 'ks-n' }, h('span', { class: 'ks-ic', html: tagIcon(t.tag, 12) }), next ? `${n}/${next}` : n),
      h('span', { class: 'ks-name' }, t.tag));
  }));
}
