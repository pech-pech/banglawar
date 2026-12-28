// hud.js: top line, tag row and clause pill for one kick, plus the result card. The thumb deck is deck.js.
// controls.js draws inside hud.meters and listens on hud.pad.
import { el, btn, svgIcon } from './ui-kit.js';
import { isDev } from './config.js';

const icon = (name, size = 22) => {
  const i = svgIcon(name, size);
  if (typeof i !== 'string') return i;
  return el('span', { class: 'fkh-ico', html: i });
};
const add = (node, ...kids) => { for (const k of kids) if (k != null && k !== false) node.append(k); return node; };
const box = (cls, ...kids) => add(el('div', { class: cls }), ...kids);
const txt = (cls, text) => el('span', { class: cls, text: String(text) });
const button = (cls, label, onClick, attrs = {}) =>
  el('button', { class: cls, attrs: { type: 'button', ...attrs }, on: { click: onClick } }, ...(label ? [label] : []));

export function createHud(root, { onUi = () => {}, T = {}, onMore } = {}) {
  const reduced = () => !!(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.classList.contains('reduced')); // admin default: app may set html.reduced
  let raf = 0, flashTimer = 0, scheme = 'drag', mode = 'hidden', kickNo = null, resizes = null;

  const pad = el('div', { class: 'fkh-pad', attrs: { 'aria-hidden': 'true' } });
  const meters = el('div', { class: 'fkh-meters' });

  const arrowSvg = (size) => `<svg viewBox="0 0 30 30" width="${size}" height="${size}" aria-hidden="true"><path d="M2 11h14V4l12 11-12 11v-7H2z" fill="currentColor"/></svg>`;

  // top line
  const oppName = txt('fkh-opp-name', '');
  const dist = txt('fkh-num-t', ''), wallText = txt('fkh-cap', '');
  const tries = box('fkh-pips');
  const windArrow = el('span', { class: 'fkh-arrow', html: arrowSvg(23) });
  const windNum = el('b'), windWord = txt('fkh-wind-word', '');
  const bar = box('fkh-bar-top',
    box('fkh-cell fkh-opp', oppName),
    box('fkh-cell fkh-dist', dist, wallText),
    box('fkh-cell fkh-kick', tries, txt('fkh-cap', 'Kick')),
    box('fkh-wind', windArrow, box('fkh-wind-text', windNum, windWord)));

  // tag row + clause pills
  const nodeTag = txt('fkh-tag fkh-node', ''), formTag = txt('fkh-tag', '');
  const dev = button('fkh-dev', null, () => onUi('openTweaks', {}), { id: 'devBadge', 'aria-label': 'Tweaks are on. Open tweak menu' });
  dev.append(txt('fkh-tag', 'DEV'));
  dev.hidden = true;
  const task = box('fkh-clause-pill fkh-task'); // a drill's task: beside the name, on a narrow phone below it
  task.hidden = true;
  const tags = box('fkh-tags', box('fkh-tags-l', nodeTag, formTag, task), dev);
  const live = box('fkh-live');
  const fps = el('div', { class: 'fkh-fps', attrs: { id: 'fps' } });
  fps.hidden = true;
  const top = box('fkh-top', bar, tags, live, fps);
  top.hidden = true;

  const flash = el('div', { class: 'fkh-flash', attrs: { 'aria-live': 'polite' } });
  const replayTag = box('fkh-replaytag', 'Replay');
  const skip = button('fkh-skip', 'Skip', () => onUi('skip', {}));
  const result = box('fkh-result');
  result.hidden = true;

  const hudEl = box('fkh', pad, meters, top, flash, replayTag, skip, result);
  root.append(hudEl);

  function setScheme(s) { scheme = s === 'taps' ? 'taps' : 'drag'; } // the switch lives in the More sheet
  function setWind(w) {
    const x = w?.x || 0, z = w?.z || 0, v = Math.hypot(x, z), calm = v < 0.3;
    windArrow.hidden = calm;
    // screen right = +x, toward goal (-z) = up; the drawn arrow points right
    windArrow.style.transform = `rotate(${Math.round(Math.atan2(z, x) * 180 / Math.PI)}deg)`;
    windNum.textContent = calm ? 'Calm' : `${v.toFixed(1)} m/s`;
    windWord.textContent = calm ? 'no wind' : Math.abs(x) >= Math.abs(z) ? (x > 0 ? 'cross, L to R' : 'cross, R to L') : z < 0 ? 'tail' : 'head';
  }
  function setDev(on) { dev.hidden = !on; }
  function setFps(text) {
    fps.hidden = text == null || text === '';
    fps.textContent = fps.hidden ? '' : String(text);
  }
  function setMode(m) {
    mode = m;
    if (m === 'flight') clearFlash();
    hudEl.dataset.mode = m;
    hideResult(); // main sets the mode before showResult, never after
  }
  function hideResult() {
    cancelAnimationFrame(raf);
    resizes?.disconnect();
    result.hidden = true;
    result.replaceChildren();
    delete hudEl.dataset.result;
  }

  function setKick(vm = {}, opts = {}) {
    const node = vm.node || {};
    const opp = node.bossName || node.opponent || vm.opponent || '';
    oppName.textContent = opp;
    // a boss kick is titled with the boss name, already shown on the line above
    nodeTag.textContent = node.type === 'boss' && vm.title === opp ? 'Season Boss' : vm.title || '';
    nodeTag.hidden = !nodeTag.textContent;
    const drill = vm.drill || null;
    if (drill) { oppName.textContent = 'Drill'; nodeTag.textContent = drill.name; nodeTag.hidden = false; }
    formTag.textContent = vm.form != null ? `Form ${vm.form}` : '';
    formTag.hidden = vm.form == null || !!drill;
    const d = vm.dist ?? (node.ball ? Math.hypot(node.ball.x, node.ball.z) : null);
    dist.textContent = d == null ? '' : `${Math.round(d)} m`;
    wallText.textContent = node.wall?.count ? `Wall ${node.wall.count}` : 'No wall';
    const total = drill ? drill.of || 5 : vm.tries || node.kicks || 1, no = drill ? (drill.i || 0) + 1 : vm.tryNo || 1;
    kickNo = { no, total };
    const hits = drill?.hits || [];
    tries.classList.toggle('fkh-drill', !!drill);
    tries.replaceChildren(...pips(total, i => (i + 1 === no ? 'n' : i + 1 > no ? '' : drill ? hitClass(hits[i]) : 'u')));
    tries.setAttribute('role', 'img');
    tries.setAttribute('aria-label', `Kick ${no} of ${total}${hits.length ? `, score ${hits.reduce((a, b) => a + (b || 0), 0)}` : ''}`);
    task.hidden = !drill?.task;
    if (drill) { task.replaceChildren(el('i'), el('span', { text: drill.task || '' })); live.replaceChildren(); }
    else live.replaceChildren(...(vm.live || []).slice(0, 2).map(c => box('fkh-clause-pill', el('i'),
      el('span', {}, `Clause: ${c.text} `, el('em', { text: `(${c.progress ?? 0} / ${c.target ?? 1})` })))));
    setWind(node.wind);
    setScheme(opts.scheme || scheme);
    hudEl.classList.toggle('fkh-left', !!opts.left);
    setDev(isDev({ ...T })); // any non-player tweak off default
    top.hidden = false;
    hideResult();
  }
  const pips = (total, cls) => Array.from({ length: total }, (_, i) => el('i', { class: cls(i) }));
  const hitClass = (h) => (h >= 1 ? 'full' : h > 0 ? 'half' : 'miss');
  /** Drill verdict on the pip of the ball just hit. */
  function drillHit(hit) { const p = tries.querySelector('.n'); if (p) p.className = hitClass(hit); }
  function clearFlash() { clearTimeout(flashTimer); flash.classList.remove('on'); flash.textContent = ''; }
  function flashText(text, kind = 'info') {
    clearTimeout(flashTimer);
    // a verdict with a joke behind it: the first sentence large, the rest small, and it may run on into the next kick
    const cut = String(text || '').match(/^(.+?[.!?])\s+(.+)$/);
    if (cut) flash.replaceChildren(cut[1].replace(/\.$/, ''), el('small', { text: cut[2] })); else flash.textContent = text || '';
    flash.dataset.kind = kind;
    flash.classList.toggle('on', !!text);
    if (text) flashTimer = setTimeout(() => { flash.classList.remove('on'); flash.textContent = ''; }, cut ? 1800 : 1400);
  }

  function showResult(vm = {}, onContinue) {
    hideResult();
    clearTimeout(flashTimer);
    flash.classList.remove('on');
    flash.textContent = '';
    const counts = []; // {node, to, fmt, bar, from}
    const count = (cls, to, fmt) => { const n = txt(cls, fmt(to)); counts.push({ n, to, fmt }); return n; };
    const stat = (label, value, fmt) => box('fkh-stat', txt('fkh-key', label), count('fkh-num', value, fmt));
    const speed = vm.speed ?? vm.topSpeed ?? vm.result?.topSpeed;
    const bend = vm.bendM ?? vm.bend ?? vm.result?.bendM;

    const stats = box('fkh-stats',
      Number.isFinite(speed) ? stat('Speed', speed, v => `${Math.round(v)} km/h`) : null,
      Number.isFinite(bend) ? stat('Bend', Math.abs(bend), v => `${v.toFixed(1)} m`) : null,
      vm.money ? stat('Money', vm.money, v => `${v < 0 ? '-' : '+'}£${Math.round(Math.abs(v)).toLocaleString('en-GB')}`) : null,
      vm.fame ? stat('Fame', vm.fame, v => `${v < 0 ? '' : '+'}${Math.round(v)}`) : null,
      vm.form != null ? box('fkh-stat', txt('fkh-key', 'Form'), txt('fkh-num', vm.form)) : null);

    const xp = (vm.xp || []).map((x, i) => {
      const row = box('fkh-xp', icon(x.up ? 'star' : 'plus', 16), txt('fkh-grow', x.name || x.skill),
        count('fkh-num-s', x.gain || 0, v => `+${Math.round(v)} xp`),
        x.up ? txt('fkh-up', `Level ${x.lv}`) : txt('fkh-lv', `Lv ${x.lv ?? 0}`));
      row.style.animationDelay = `${120 + i * 90}ms`;
      return row;
    });
    const clauses = (vm.clauses || []).map(c => {
      const bar = el('i', { class: 'fkh-fill' });
      const to = Math.min(1, (c.progress || 0) / (c.target || 1));
      bar.style.width = `${to * 100}%`;
      if (c.just) counts.push({ bar, to });
      return box(`fkh-clause${c.done ? ' done' : ''}${c.just ? ' just' : ''}`,
        box('fkh-clause-line', c.done ? icon('check', 16) : null, txt('fkh-grow', c.text),
          txt('fkh-num-s', `${c.progress ?? 0}/${c.target ?? 1}`)),
        box('fkh-bar', bar));
    });

    const cont = btn({ label: vm.label || 'Next kick', kind: 'main', id: 'resultContinue',
      onClick: () => { if (cont.disabled) return; cont.disabled = true; hideResult(); onContinue?.(); } });
    cont.classList.add('fkh-continue');

    const more = button('fkh-more', null, () => (onMore ? onMore() : onUi('openMore', {})), { 'aria-label': 'More' });
    more.append(el('span', { class: 'fkh-ico', html: '<svg viewBox="0 3 24 18" width="26" height="18" aria-hidden="true"><g fill="currentColor"><circle cx="5" cy="12" r="2.4"/><circle cx="12" cy="12" r="2.4"/><circle cx="19" cy="12" r="2.4"/></g></svg>' }), 'More');

    const good = vm.outcome === 'goal';
    result.dataset.tone = good ? 'good' : 'bad';
    result.setAttribute('role', 'dialog');
    result.setAttribute('aria-label', 'Kick result');
    const words = { goal: 'Goal', saved: 'Saved', wall: 'Wall', post: 'Post', wide: 'Wide', over: 'Over', short: 'Short' };
    const word = words[vm.outcome] || vm.title || '';
    const no = vm.tryNo ?? kickNo?.no, total = vm.tries ?? kickNo?.total;
    const reason = good ? null : vm.reason;
    const turn = { right: 0, down: 90, left: 180, up: -90 }[reason?.dir];
    const why = reason?.text || vm.sub || '';
    const whyArrow = turn == null ? null : el('span', { class: 'fkh-why-arrow', html: arrowSvg(34), data: { dir: reason.dir }, style: { transform: `rotate(${turn}deg)` } });
    // the title and the joke go under the buttons when the reason line took their place
    const note = [String(vm.title || '').toLowerCase() === word.toLowerCase() ? '' : vm.title, reason?.text ? vm.sub : '']
      .filter(Boolean).join('. ').replace(/([.!?])\./g, '$1');
    add(result,
      box('fkh-result-head',
        box('fkh-word', word),
        no && total ? box('fkh-kickno', box('fkh-pips', ...pips(total, i => (i < no ? 'u' : ''))), txt('fkh-cap', `Kick ${no} of ${total}`)) : null),
      why ? box('fkh-why', whyArrow, txt('fkh-grow', why)) : null,
      box('fkh-result-foot', cont, more),
      box('fkh-result-body scroll', note ? el('p', { class: 'fkh-line fkh-note', text: note }) : null, stats,
        xp.length ? box('fkh-list', ...xp) : null,
        clauses.length ? box('fkh-list', ...clauses) : null,
        (vm.lines || []).length ? box('fkh-list', ...vm.lines.map(l => el('p', { class: 'fkh-line', text: l }))) : null));
    result.hidden = false;
    hudEl.dataset.result = '1';
    // fade the last line while there is more to scroll to
    const body = result.querySelector('.fkh-result-body');
    const cue = () => body.classList.toggle('more', body.scrollHeight - body.scrollTop - body.clientHeight > 2);
    body.addEventListener('scroll', cue, { passive: true });
    resizes?.disconnect();
    resizes = globalThis.ResizeObserver ? new ResizeObserver(cue) : null;
    resizes?.observe(body);
    cue();

    if (!reduced()) {
      let t0 = 0;
      const tick = now => {
        t0 ||= now;
        const k = Math.min(1, (now - t0) / 700), e = 1 - (1 - k) ** 3;
        for (const c of counts) {
          if (c.bar) c.bar.style.width = `${c.to * e * 100}%`;
          else c.n.textContent = c.fmt(c.to * e);
        }
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      tick(performance.now());
      raf = requestAnimationFrame(tick);
    }
    cont.focus?.({ preventScroll: true });
  }

  setScheme('drag');
  setMode('hidden');
  return { el: hudEl, meters, pad, setKick, setMode, showResult, setScheme, setDev, setFps, setWind, flashText, drillHit,
    get mode() { return mode; } };
}
