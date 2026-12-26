// hud.js: broadcast overlay for one kick (score bug, shot chips, scheme switch, result panel).
// controls.js draws inside hud.meters and listens on hud.pad; the lift strip and spin dial zones are never covered.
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

export function createHud(root, { onUi = () => {}, T = {} } = {}) {
  const reduced = () => !!(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.classList.contains('reduced')); // admin default: app may set html.reduced
  let raf = 0, flashTimer = 0, scheme = 'drag', shot = 'curl', mode = 'hidden';

  const pad = el('div', { class: 'fkh-pad', attrs: { 'aria-hidden': 'true' } });
  const meters = el('div', { class: 'fkh-meters' });

  // score bug
  const oppName = txt('fkh-opp', ''), title = txt('fkh-title', '');
  const dist = txt('fkh-val', ''), tries = box('fkh-pips'), triesText = txt('fkh-key', 'Try');
  const arrow = el('span', { class: 'fkh-arrow', html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2 20 12h-5v10H9V12H4z" fill="currentColor"/></svg>' });
  const windText = txt('fkh-val', '');
  const bug = box('fkh-bug',
    box('fkh-bug-top', oppName, title),
    box('fkh-bug-row',
      box('fkh-cell', txt('fkh-key', 'Distance'), dist),
      box('fkh-cell', triesText, tries),
      box('fkh-cell', txt('fkh-key', 'Wind'), box('fkh-wind', arrow, windText))));

  // tools
  const schemeBtns = [['drag', 'Drag'], ['taps', '3 taps']].map(([id, label]) => {
    const b = button('fkh-seg', label, () => { setScheme(id); onUi('setControl', { scheme: id }); });
    b.dataset.scheme = id;
    return b;
  });
  const dev = button('fkh-dev', 'DEV', () => onUi('openTweaks', {}), { id: 'devBadge', 'aria-label': 'Tweaks are on. Open tweak menu' });
  dev.hidden = true;
  const cam = button('fkh-cam', null, () => onUi('openSettings', {}), { 'aria-label': 'Camera settings' });
  cam.append(icon('camera', 26));
  const fps = el('div', { class: 'fkh-fps', attrs: { id: 'fps' } });
  fps.hidden = true;
  const tools = box('fkh-tools', box('fkh-switch', ...schemeBtns), dev, cam);
  const top = box('fkh-top', bug, tools);

  const shots = el('div', { class: 'fkh-shots', attrs: { role: 'group', 'aria-label': 'Shot type' } });
  const flash = el('div', { class: 'fkh-flash', attrs: { 'aria-live': 'polite' } });
  const replayTag = box('fkh-replaytag', 'Replay');
  const skip = button('fkh-skip', 'Skip', () => onUi('skip', {}));
  const result = box('fkh-result');
  result.hidden = true;

  const hudEl = box('fkh', pad, meters, top, fps, shots, flash, replayTag, skip, result);
  root.append(hudEl);

  function setScheme(s) {
    scheme = s === 'taps' ? 'taps' : 'drag';
    for (const b of schemeBtns) b.setAttribute('aria-pressed', String(b.dataset.scheme === scheme));
  }
  function setShot(id) {
    shot = id;
    for (const b of shots.children) b.setAttribute('aria-pressed', String(b.dataset.shot === shot));
  }
  function setWind(w) {
    const x = w?.x || 0, z = w?.z || 0, v = Math.hypot(x, z);
    arrow.hidden = v < 0.3;
    // screen right = +x, toward goal (-z) = up
    arrow.style.transform = `rotate(${Math.round(Math.atan2(x, -z) * 180 / Math.PI)}deg)`;
    windText.textContent = v < 0.3 ? 'Calm' : `${v.toFixed(1)} m/s`;
  }
  function setDev(on) { dev.hidden = !on; }
  function setFps(text) {
    fps.hidden = text == null || text === '';
    fps.textContent = fps.hidden ? '' : String(text);
  }
  function setMode(m) {
    mode = m;
    hudEl.dataset.mode = m;
    hideResult(); // main sets the mode before showResult, never after
  }
  function hideResult() {
    cancelAnimationFrame(raf);
    result.hidden = true;
    result.replaceChildren();
    delete hudEl.dataset.result;
  }

  function setKick(vm = {}, opts = {}) {
    const node = vm.node || {};
    oppName.textContent = node.bossName || node.opponent || vm.opponent || '';
    title.textContent = vm.title || '';
    const d = vm.dist ?? (node.ball ? Math.hypot(node.ball.x, node.ball.z) : null);
    dist.textContent = d == null ? '' : `${Math.round(d)} m`;
    const total = vm.tries || node.kicks || 1, no = vm.tryNo || 1;
    tries.replaceChildren(...Array.from({ length: total }, (_, i) =>
      el('i', { class: i + 1 < no ? 'used' : i + 1 === no ? 'now' : 'left' })));
    tries.setAttribute('role', 'img');
    tries.setAttribute('aria-label', `Try ${no} of ${total}`);
    triesText.textContent = `Try ${no} of ${total}`;
    setWind(node.wind);
    const owned = (vm.shots || [{ id: 'curl', name: 'Curl', owned: true }]).filter(s => s.owned !== false);
    shots.replaceChildren(...owned.map(s => {
      const b = button('fkh-shot', s.name || s.id, () => { setShot(s.id); onUi('setShot', { id: s.id }); });
      b.dataset.shot = s.id;
      return b;
    }));
    const want = opts.shot || shot;
    setShot(owned.some(s => s.id === want) ? want : owned[0]?.id);
    setScheme(opts.scheme || scheme);
    hudEl.classList.toggle('fkh-left', !!opts.left); // admin default: mirrors chips when controls mirror for left hand
    setDev(isDev({ ...T })); // any non-player tweak off default
    hideResult();
  }
  function flashText(text, kind = 'info') {
    clearTimeout(flashTimer);
    flash.textContent = text || '';
    flash.dataset.kind = kind;
    flash.classList.toggle('on', !!text);
    if (text) flashTimer = setTimeout(() => { flash.classList.remove('on'); flash.textContent = ''; }, 1400);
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

    const cont = btn({ label: vm.label || 'Continue', kind: 'main', id: 'resultContinue',
      onClick: () => { if (cont.disabled) return; cont.disabled = true; hideResult(); onContinue?.(); } });
    cont.classList.add('fkh-continue');

    const good = vm.outcome === 'goal';
    result.dataset.tone = good ? 'good' : 'bad';
    result.setAttribute('role', 'dialog');
    result.setAttribute('aria-label', 'Kick result');
    const words = { goal: 'Goal', saved: 'Saved', wall: 'Wall', post: 'Post', wide: 'Wide', over: 'Over', short: 'Short' };
    add(result,
      box('fkh-result-head',
        box('fkh-word', words[vm.outcome] || vm.title || ''),
        box('fkh-sub', [String(vm.title || '').toLowerCase() === String(words[vm.outcome]).toLowerCase() ? '' : vm.title, vm.sub].filter(Boolean).join('. ').replace(/([.!?])\./g, '$1'))),
      box('fkh-result-body scroll', stats,
        xp.length ? box('fkh-list', ...xp) : null,
        clauses.length ? box('fkh-list', ...clauses) : null,
        (vm.lines || []).length ? box('fkh-list', ...vm.lines.map(l => el('p', { class: 'fkh-line', text: l }))) : null),
      box('fkh-result-foot', cont));
    result.hidden = false;
    hudEl.dataset.result = '1';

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
  return { el: hudEl, meters, pad, setKick, setMode, showResult, setScheme, setDev, setFps, setWind, flashText,
    get mode() { return mode; } };
}
