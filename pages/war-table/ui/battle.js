// Battle playback. Display only: nothing here changes the outcome.
// The DOM is built once per render and then patched in place, so transitions stay smooth.
import { h, header, meander, zigzag, btn, tagIcon, linkIcon } from './common.js';
import { figure, lordFigure } from './figures.js';

// 6 a row; one more fits the row too, so a single relic never sits alone on a second line
const perRow = (n) => (n % 6 === 1 && n > 1 ? 7 : 6);
let speed = 1;              // kept between battles
let idx = 0;                // number of steps applied
let key = null, keyRun = null;
let timer = 0;
let pendingSeek = null;
let cur = null;             // live view: {app, log, screen, sides, ...}

export function render(root, app) {
  stop();
  const bv = app.view.battleView(app.run);
  const log = bv.log;
  const sig = [bv.round, bv.foe.seat, log.steps.length, log.hpA, log.hpB, log.winner].join('|');
  if (keyRun !== app.run || key !== sig) { keyRun = app.run; key = sig; idx = 0; }
  if (pendingSeek !== null) { idx = clampIdx(log, pendingSeek + 1); pendingSeek = null; }

  const max = { a: 1, b: 1 };
  if (log.steps.length) { max.a = Math.max(1, log.steps[0].hpA); max.b = Math.max(1, log.steps[0].hpB); }

  const foe = buildSide('b', log.b, bv.foe.name, bv.foe.lordId);
  const you = buildSide('a', log.a, 'You', null);
  const now = h('p', { class: 'bt-now', 'aria-live': 'polite' });
  const prev = h('p', { class: 'bt-prev', 'aria-hidden': 'true' });
  const beat = h('span', { class: 'bt-beat' });
  const link = h('span', { class: 'bt-link', 'aria-hidden': 'true', html: linkIcon(16) });
  const speedBtn = btn(speedLabel(), () => {
    speed = speed === 1 ? 2 : 1;
    speedBtn.textContent = speedLabel();
    schedule();
  }, { id: 'battle-speed', ghost: true });
  const skip = btn('Skip', () => seek(Infinity), { id: 'battle-skip' });
  const next = btn('See result', () => app.act.endBattle(), { id: 'battle-next' });

  const screen = h('div', { class: 'screen battle' },
    header(app, `Round ${bv.round} battle`, `vs ${bv.foe.name}`),
    h('div', { class: 'bt-body' },
      foe.hud, foe.field,
      h('div', { class: 'bt-mid' },
        meander(8),
        h('div', { class: 'bt-log' }, h('div', { class: 'bt-tab' }, link, beat), h('div', { class: 'bt-lines' }, now, prev)),
        zigzag()),
      you.field, you.hud,
      h('div', { class: 'bt-controls' }, speedBtn, skip, next)));

  root.innerHTML = '';
  root.append(screen);
  cur = { app, log, screen, max, sides: { a: you, b: foe }, now, prev, beat, skip, next };
  rebuild();
  schedule();
}

export function leave() {
  stop();
  cur = null;
}

// stepIndex = last step shown; -1 = line-up only. Used by Skip and the test hook.
export function seek(stepIndex) {
  if (!cur) { pendingSeek = stepIndex; return; }
  idx = clampIdx(cur.log, stepIndex + 1);
  rebuild();
  schedule();
}

function clampIdx(log, n) { return Math.max(0, Math.min(log.steps.length, n)); }
function speedLabel() { return `Speed ${speed}×`; }
function stop() { clearTimeout(timer); timer = 0; }
function beatMs() { return Math.max(100, (cur.app.cfg.beatMs || 1600) / speed); }

function motionOn() {
  return cur.app.store.prefs().motion !== false &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function schedule() {
  stop();
  if (!cur || idx >= cur.log.steps.length) return;
  timer = setTimeout(tick, beatMs());
}

function tick() {
  if (!cur || !cur.screen.isConnected) return;
  // Paused while a sheet (settings, kingdom) is open.
  if (!cur.app.overlay && !document.hidden) {
    const step = cur.log.steps[idx++];
    const fx = apply(step);
    paint();
    if (motionOn()) animate(step, fx);
  }
  schedule();
}

/* ---------- build ---------- */

function buildSide(side, data, name, lordId) {
  const cells = new Map();
  const field = h('div', { class: `bt-field bt-${side}`, 'aria-label': `${name} kingdom` });
  const cols = perRow(data.units.length);
  field.style.setProperty('--cols', String(cols));
  field.style.setProperty('--rows', String(Math.max(1, Math.ceil(data.units.length / cols))));
  for (const u of data.units) {
    const relic = u.row === 'relic';
    const atk = h('b', { class: 'bt-atk' });
    const sep = h('i', {}, '/');
    const hp = h('b', { class: 'bt-hp' });
    const nums = h('span', { class: 'bt-num' }, ...(relic ? ['relic'] : [atk, sep, hp]));
    const art = h('span', { class: 'bt-art', html: figure(u.cardId) });
    const flash = h('span', { class: 'bt-flash' });
    const body = h('div', { class: 'bt-body-in' }, art, nums, flash);
    const cell = h('div', { class: `bt-cell bt-${u.row}`, 'data-unit': `${side}${u.i}`, title: u.name, 'aria-label': u.name }, body);
    field.append(cell);
    cells.set(u.i, { u, cell, body, atk, hp, nums, flash, s: null });
  }

  const fill = h('span', { class: 'bt-fill' });
  const lag = h('span', { class: 'bt-lag' });
  const total = h('b', { class: 'bt-total' });
  const tags = h('span', { class: 'bt-tags' });
  for (const [tag, v] of Object.entries(data.tags || {})) {
    if (!v || !v.tier) continue;
    tags.append(h('span', { class: 'bt-tag', title: `${tag} tier ${v.tier}`, html: tagIcon(tag, 12) + `<b>${v.tier}</b>` }));
  }
  const hud = h('div', { class: `bt-hud bt-hud-${side}` },
    lordId ? h('span', { class: 'bt-lord', html: lordFigure(lordId) }) : false,
    h('span', { class: 'bt-who' }, name),
    h('span', { class: 'bt-bar' }, lag, fill),
    total, tags);
  return { side, field, hud, cells, fill, lag, total };
}

/* ---------- state ---------- */

function rebuild() {
  for (const side of ['a', 'b']) {
    for (const c of cur.sides[side].cells.values()) {
      c.s = { atk: c.u.atk, hp: c.u.hp, fell: false, spent: false };
      for (const el of [c.body, c.flash]) el.getAnimations?.().forEach(a => a.cancel());
      c.body.querySelectorAll('.bt-float').forEach(f => f.remove());
    }
  }
  cur.screen.classList.add('still'); // jumping: no transitions
  for (let n = 0; n < idx; n++) apply(cur.log.steps[n]);
  paint();
  void cur.screen.offsetWidth;
  if (motionOn()) cur.screen.classList.remove('still');
}

// Applies one step to unit state and returns what changed, per cell.
function apply(step) {
  const fx = new Map();
  const note = c => {
    if (!fx.has(c)) fx.set(c, { dmg: 0, hit: false, atk: 0, hp: 0, buff: false, fell: false, act: false });
    return fx.get(c);
  };
  for (const act of step.acts || []) {
    for (const i of act.src || []) {
      const c = cur.sides[act.side].cells.get(i);
      if (!c) continue;
      note(c).act = true;
      if (c.u.row === 'relic') c.s.spent = true;
    }
    for (const t of act.hits || []) {
      const c = cur.sides[t.side].cells.get(t.i);
      if (!c) continue;
      const f = note(c);
      f.hit = true;
      f.dmg += t.amt;
      c.s.hp = t.hp;
      if (t.fell && !c.s.fell) { c.s.fell = true; f.fell = true; }
    }
    for (const t of act.buffs || []) {
      const c = cur.sides[t.side].cells.get(t.i);
      if (!c) continue;
      const f = note(c);
      f.buff = true;
      f.atk += t.atk - c.s.atk;
      f.hp += t.hp - c.s.hp;
      c.s.atk = t.atk;
      c.s.hp = t.hp;
    }
  }
  return fx;
}

function paint() {
  const { log, max } = cur;
  const done = idx >= log.steps.length;
  const step = idx ? log.steps[idx - 1] : null;
  for (const side of ['a', 'b']) {
    const s = cur.sides[side];
    let front = null;
    for (const c of s.cells.values()) {
      if (!front && c.u.row === 'troop' && !c.s.fell) front = c;
      c.atk.textContent = c.s.atk;
      c.hp.textContent = Math.max(0, c.s.hp);
      c.cell.classList.toggle('fell', c.s.fell);
      c.cell.classList.toggle('spent', c.s.spent);
      c.cell.classList.toggle('up', c.s.atk > c.u.atk);
      c.cell.classList.toggle('hurt', c.s.hp < c.u.hp);
    }
    for (const c of s.cells.values()) c.cell.classList.toggle('front', c === front);
    const first = log.steps[0];
    const hp = step ? (side === 'a' ? step.hpA : step.hpB) : first ? (side === 'a' ? first.hpA : first.hpB) : 0;
    const k = `scaleX(${Math.max(0, Math.min(1, hp / max[side]))})`;
    s.fill.style.transform = k;
    s.lag.style.transform = k;
    s.total.textContent = Math.max(0, hp);
  }
  cur.now.textContent = step ? step.text : 'The lines are drawn.';
  cur.prev.textContent = idx > 1 ? log.steps[idx - 2].text : '';
  cur.beat.textContent = done
    ? ({ a: 'Won', b: 'Lost', draw: 'Draw' }[log.winner])
    : step && step.beat ? `Beat ${step.beat}` : step && step.kind === 'pair' ? 'Pair' : 'Muster';
  // the pair step: linked badge, inverted log and a dashed ring on the cards it buffs
  const pairing = !done && step?.kind === 'pair';
  cur.screen.classList.toggle('pairing', pairing);
  const linked = new Set();
  if (pairing) {
    for (const act of step.acts || []) {
      for (const t of act.buffs || []) linked.add(cur.sides[t.side].cells.get(t.i));
    }
  }
  for (const side of ['a', 'b']) {
    for (const c of cur.sides[side].cells.values()) c.cell.classList.toggle('linked', linked.has(c));
  }
  cur.screen.classList.toggle('done', done);
  cur.skip.hidden = done;
  cur.next.hidden = !done;
}

/* ---------- motion (transform and opacity only) ---------- */

function animate(step, fx) {
  const dur = Math.min(600, beatMs() * 0.75);
  cur.screen.style.setProperty('--bt-dur', `${Math.round(dur)}ms`);
  cur.now.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
    { duration: dur * 0.4, easing: 'ease-out' });
  for (const [c, f] of fx) {
    const toFoe = cur.sides.a.cells.get(c.u.i) === c ? -1 : 1;
    if (f.act) {
      c.body.animate([
        { transform: 'none' },
        { transform: `translateY(${-3 * toFoe}px) scale(1.02)`, offset: 0.15 },
        { transform: `translateY(${11 * toFoe}px) scale(1.12)`, offset: 0.4 },
        { transform: 'none' },
      ], { duration: dur, easing: 'cubic-bezier(.3,.7,.3,1)' });
    }
    if (f.hit) {
      const delay = dur * 0.3; // lands as the lunge arrives
      c.cell.animate([
        { transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' },
        { transform: 'translateX(-2px)' }, { transform: 'none' },
      ], { duration: dur * 0.5, delay });
      c.flash.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.2 }, { opacity: 0 }],
        { duration: dur * 0.6, delay });
      float(c, `−${f.dmg}`, 'dmg', dur, delay);
    }
    if (f.buff && (f.atk || f.hp)) {
      const sign = n => (n > 0 ? `+${n}` : `−${-n}`);
      const txt = [f.atk ? `${sign(f.atk)}⚔` : '', f.hp ? `${sign(f.hp)}♥` : ''].filter(Boolean).join(' ');
      if (!f.act) {
        c.body.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }],
          { duration: dur * 0.8, easing: 'ease-in-out' });
      }
      float(c, txt, 'buff', dur, 0);
    }
    if (f.hit || f.buff) {
      c.nums.animate([{ transform: 'none' }, { transform: 'scale(1.3)' }, { transform: 'none' }],
        { duration: dur * 0.5, delay: f.hit ? dur * 0.3 : 0 });
    }
  }
}

function float(c, text, kind, dur, delay) {
  const el = h('span', { class: `bt-float bt-${kind}` }, text);
  c.cell.append(el);
  const a = el.animate([
    { opacity: 0, transform: 'translate(-50%, 6px) scale(.8)' },
    { opacity: 1, transform: 'translate(-50%, -4px) scale(1.1)', offset: 0.25 },
    { opacity: 1, transform: 'translate(-50%, -10px) scale(1)', offset: 0.7 },
    { opacity: 0, transform: 'translate(-50%, -18px) scale(1)' },
  ], { duration: dur * 1.1, delay, fill: 'both', easing: 'ease-out' });
  a.onfinish = a.oncancel = () => el.remove();
}
