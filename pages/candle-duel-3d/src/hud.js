// In-duel DOM: scores, question, timer bar, spell chip, result panel, frost, wager and end overlays.
const GENERAL = { id: 'general', label: 'General' };
const TAP_GUARD = 400, END_GUARD = 500;
const Q_FONT = 22, Q_FLOOR = 18, Q_LINE = 1.25; // Q_LINE = line-height of .hud-qt in hud.css

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
function button(cls, parent, text, onClick) {
  const b = el('button', cls, parent, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
const shortName = (n) => (n ? (n.startsWith('Professor ') ? n.slice(10) : n.split(' ')[0]) : 'Rival');

// one frost corner: a few feathered ice needles
function frostSvg() {
  let d = '';
  for (const [ang, len] of [[4, 92], [24, 62], [45, 78], [66, 55], [86, 96]]) {
    const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    d += `M0 0L${(c * len).toFixed(1)} ${(s * len).toFixed(1)}`;
    for (let r = 14; r < len - 6; r += 11) {
      for (const side of [-0.75, 0.75]) {
        const l = (len - r) * 0.24;
        d += `M${(c * r).toFixed(1)} ${(s * r).toFixed(1)}l${(Math.cos(a + side) * l).toFixed(1)} ${(Math.sin(a + side) * l).toFixed(1)}`;
      }
    }
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
}

export function createHud(ctx) {
  const root = document.getElementById('hud');
  const over = document.getElementById('over');
  root.textContent = '';

  const frostEl = el('div', 'hud-frost', root);
  frostEl.innerHTML = '<div></div>' + frostSvg().repeat(4);

  const top = el('div', 'hud-top', root);
  function medal(cls, av, name) {
    const p = el('div', 'hud-pl ' + cls, top);
    el('span', 'hud-av', p, av);
    const box = el('span', '', p);
    const label = el('small', '', box, name);
    const line = el('span', '', box);
    return { label, line };
  }
  const me = medal('', 'ME', 'You');
  const youScore = el('b', '', me.line, '0');
  const leave = button('btn hud-leave', top, null, () => { tapSound(); ctx.onQuit && ctx.onQuit(); });
  leave.setAttribute('aria-label', 'Leave the duel');
  leave.innerHTML = '<svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg>';
  const them = medal('r', 'RV', 'Rival');
  const rivalState = el('em', '', them.line);
  const rivalScore = el('b', '', them.line, '0');

  const qPanel = el('div', 'glass hud-q', root);
  const qNum = el('small', '', qPanel);
  const qText = el('div', 'hud-qt', qPanel);
  const bar = el('span', 'hud-bar', qPanel);
  const fill = el('i', '', bar);

  const hintEl = el('div', 'glass hud-hint', root);
  hintEl.hidden = true;
  const foot = el('div', 'hud-foot', root);
  const fpsEl = el('span', 'hud-fps', foot);
  fpsEl.hidden = true;
  // #dev-badge is in index.html (styled in sheet.css, toggled by main/settings); made here only if missing
  if (!document.getElementById('dev-badge')) {
    const dev = el('div', '', document.getElementById('ui'), 'DEV');
    dev.id = 'dev-badge';
    dev.hidden = true;
  }
  const spellChip = el('div', 'glass hud-spell', foot);
  const spellDot = el('s', '', spellChip);
  const spellName = el('span', '', spellChip);
  spellChip.hidden = true;

  let res = null;      // { node, at, onNext, done }
  let overlay = null;  // wager or end node
  let countRaf = 0, lastTop = 136, lastFill = -1;
  let fpsFrames = 0, fpsFrom = 0;
  let qWant = 0;       // question size the text was last fitted for
  root.hidden = true;

  function tapSound() { ctx.bus && ctx.bus.emit('tap', {}); }

  /* ---- question text ---- */
  const wantedFont = () => ctx.cfg?.questionFontPx ?? Q_FONT;
  // up to 3 lines at the tweaked size; smaller (never under 18) only if it would need a 4th
  function fitQuestion() {
    qWant = wantedFont();
    let size = qWant;
    qText.style.fontSize = size + 'px';
    while (size > Q_FLOOR && Math.round(qText.offsetHeight / (size * Q_LINE)) > 3) qText.style.fontSize = --size + 'px';
  }

  /* ---- result panel ---- */
  let downOk = false;
  function next() {
    if (!res || performance.now() - res.at < TAP_GUARD) return;
    tapSound();
    res.onNext && res.onNext(); // the duel calls closeResult() when it accepts
  }
  // a tap anywhere goes on, but only if the finger also went down after the guard (not the end of a pull)
  const inPlay = (e) => !(e.target.closest && e.target.closest('.hud-leave,#sheet,#home,#over'));
  window.addEventListener('pointerdown', (e) => { downOk = !!res && performance.now() - res.at >= TAP_GUARD && inPlay(e); });
  window.addEventListener('pointerup', (e) => { if (downOk && inPlay(e)) next(); downOk = false; });
  window.addEventListener('keydown', (e) => { if (res && (e.key === 'Enter' || e.key === ' ') && !overlay) { e.preventDefault(); next(); } });

  // keep the panel under the lowest board; shrink type if the fact is long
  function fitResult() {
    if (!res) return;
    const h = root.clientHeight;
    if (!h) return;
    let low = 0;
    for (let k = 0; k < 3 && ctx.boards?.box; k++) {
      const b = ctx.boards.box(k, {});
      if (b && b.h > 0) low = Math.max(low, b.y + b.h / 2);
    }
    if (!low) low = h * 0.73; // admin default
    const room = Math.max(110, h - low - 14);
    const n = res.node;
    n.style.maxHeight = room + 'px';
    let size = 14;
    n.style.fontSize = size + 'px';
    while (size > 12 && n.scrollHeight > n.clientHeight + 1) n.style.fontSize = (size -= 0.5) + 'px';
    // tiny screens: at 12 px it may still need more room than the boards leave
    if (n.scrollHeight > n.clientHeight + 1) n.style.maxHeight = (n.scrollHeight + 2) + 'px';
  }

  function result({ right, timeout, pts = 0, answer, fact, rivalRight, rivalPts = 0, onNext }) {
    closeResult();
    hint(null);
    const n = el('div', 'glass hud-res ' + (right ? 'ok' : 'no'), root);
    n.setAttribute('role', 'button');
    n.tabIndex = 0;
    const h = el('h2', '', n, right ? 'Right!' : timeout ? 'Out of time' : 'Wrong');
    el('b', '', h, (pts > 0 ? '+' : '') + pts);
    if (answer != null) {
      const a = el('div', 'ans', n);
      el('span', '', a, right ? 'Answer' : 'Right answer');
      a.append(String(answer));
    }
    if (fact) el('div', 'fact', n, fact);
    const who = them.label.textContent;
    el('div', 'riv', n, rivalRight ? `${who} got it: +${rivalPts}` : `${who} missed it${rivalPts ? `: ${rivalPts}` : ''}`);
    el('div', 'go', n, 'Tap to go on');
    res = { node: n, at: performance.now(), onNext };
    foot.hidden = true;
    fitResult();
  }
  function closeResult() {
    if (res) res.node.remove();
    res = null;
    downOk = false;
    foot.hidden = false;
  }

  /* ---- overlays ---- */
  function closeOverlay() {
    cancelAnimationFrame(countRaf);
    if (overlay) overlay.remove();
    overlay = null;
  }
  function openOverlay(cls) {
    closeResult();
    closeOverlay();
    hint(null);
    overlay = el('div', 'ov ' + cls, over);
    return el('div', 'glass ov-card', overlay);
  }

  function wager({ you = 0, rival = 0, topics = [], topic = 'general', mult = 2, missCost = 50, onGo }) {
    const card = openOverlay('wager');
    el('h2', '', card, 'Last question');
    el('p', '', card, `It is a hard one. You ${you}, ${them.label.textContent} ${rival}.`);
    let pickMult = 1, pickTopic = topic;
    const born = performance.now();

    el('div', 'lbl', card, 'Your wager');
    const mrow = el('div', 'wg-mult', card);
    const risk = el('p', 'wg-risk', card);
    const mbtns = [1, mult].map((m, i) => {
      const b = button('btn', mrow, 'x' + m, () => { pickMult = m; tapSound(); paint(); });
      el('small', '', b, i ? 'Take the risk' : 'Play safe');
      b.dataset.mult = m;
      return b;
    });
    el('div', 'lbl', card, 'Pick a topic');
    const grid = el('div', 'wg-topics', card);
    const list = topics.map((t) => (typeof t === 'string' ? { id: t, label: t[0].toUpperCase() + t.slice(1) } : t));
    if (!list.some((t) => t.id === 'general')) list.push(GENERAL);
    if (!list.some((t) => t.id === pickTopic)) pickTopic = 'general';
    const tbtns = list.map((t) => {
      const b = button('btn', grid, t.label, () => { pickTopic = t.id; tapSound(); paint(); });
      b.dataset.topic = t.id;
      return b;
    });
    const go = button('btn pri', card, 'Go', () => {
      if (performance.now() - born < TAP_GUARD) return;
      tapSound();
      onGo && onGo({ mult: pickMult, topic: pickTopic });
    });
    go.id = 'btn-wager-go';

    function paint() {
      for (const b of mbtns) { const on = +b.dataset.mult === pickMult; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
      for (const b of tbtns) { const on = b.dataset.topic === pickTopic; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
      risk.textContent = pickMult === 1
        ? 'Right: normal points. Wrong or too slow: you lose nothing.'
        : `Right: points x${mult}. Wrong or too slow: you lose ${missCost} points.`;
    }
    paint();
  }

  function end({ result: outcome, you = 0, rival = 0, right = 0, log, gain = 0, bank = 0, onSpells, onAgain }) {
    const lost = outcome === 'loss' || outcome === 'lose';
    const card = openOverlay(outcome === 'win' ? 'end win' : lost ? 'end lose' : 'end draw');
    const born = performance.now();
    el('h2', '', card, outcome === 'win' ? 'You win!' : lost ? 'You lose' : 'A draw');
    const sc = el('div', 'end-sc', card);
    for (const [name, v] of [['YOU', you], [them.label.textContent.toUpperCase(), rival]]) el('b', '', el('div', '', sc, name), v);
    el('p', '', card, `${right} of ${(log && log.length) || 7} right`);
    const bk = el('div', 'end-bank', card);
    el('div', 'lbl', bk, gain > 0 ? `+${gain} put in the bank` : 'No points put in the bank');
    const num = el('b', '', bk, Math.round(bank - gain));
    el('p', '', bk, 'points in your bank');
    const main = button('btn pri', card, outcome === 'win' ? 'Spells' : 'Play again', () => {
      if (performance.now() - born < END_GUARD) return;
      tapSound();
      const fn = outcome === 'win' ? onSpells : onAgain;
      fn && fn();
    });
    main.id = 'btn-end';
    const start = born + 350, dur = ctx.reduced || gain <= 0 ? 0 : 1100;
    (function count() {
      const p = dur ? Math.max(0, Math.min(1, (performance.now() - start) / dur)) : 1;
      num.textContent = Math.round(bank - gain * (1 - p * (2 - p)));
      if (p < 1) countRaf = requestAnimationFrame(count);
    })();
  }

  /* ---- small things ---- */
  function hint(text) {
    hintEl.hidden = !text;
    if (text) hintEl.textContent = text;
  }

  return {
    show() { root.hidden = false; },
    hide() { root.hidden = true; closeResult(); closeOverlay(); frostEl.classList.remove('on'); hint(null); },
    question({ n, total = 7, text, mult = 1 }) {
      closeResult();
      closeOverlay();
      frostEl.classList.remove('on');
      qNum.textContent = `Q${n} / ${total}`;
      if (mult > 1) el('i', '', qNum, `wager x${mult}`);
      qText.textContent = text;
      fitQuestion();
    },
    time(frac) {
      const f = Math.max(0, Math.min(1, frac));
      if (Math.abs(f - lastFill) < 0.002 && f !== 0 && f !== 1) return;
      lastFill = f;
      fill.style.transform = `scaleX(${f.toFixed(3)})`;
      bar.classList.toggle('low', f < 0.25);
    },
    scores(you, rival) { youScore.textContent = you; rivalScore.textContent = rival; },
    rival({ name, state } = {}) {
      if (name) them.label.textContent = shortName(name);
      if (state != null) {
        rivalState.textContent = state;
        rivalState.classList.toggle('done', state === 'done');
      }
    },
    spell({ name, color }) {
      spellName.textContent = name;
      spellDot.style.color = color;
      spellChip.hidden = false;
    },
    result, closeResult,
    frost(on) { frostEl.classList.toggle('on', !!on); },
    wager, end, hint,
    topPx() {
      const r = qPanel.getBoundingClientRect();
      if (r.height) lastTop = Math.ceil(r.bottom);
      return lastTop;
    },
    resize() { fitQuestion(); fitResult(); },
    update() {
      if (qWant && wantedFont() !== qWant && !root.hidden) fitQuestion(); // tweak moved mid-duel
      const show = !!(ctx.cfg && ctx.cfg.showFps);
      if (fpsEl.hidden === show) { fpsEl.hidden = !show; fpsFrames = 0; fpsFrom = 0; }
      if (!show) return;
      const now = performance.now();
      if (!fpsFrom) fpsFrom = now;
      else if (++fpsFrames && now - fpsFrom >= 500) {
        fpsEl.textContent = Math.round(fpsFrames * 1000 / (now - fpsFrom)) + ' fps';
        fpsFrames = 0;
        fpsFrom = now;
      }
    },
  };
}
