// Settings sheet with the Tweak menu (owner: shell). DOM only, lives in #sheet.
// Uses from main.js: ctx.forceSeed (set here, read by startDuel), ctx.badge(), ctx.q, ctx.avgFps.
import { BUILD, SPELL_IDS, TWEAKS, applyCfg, clampTweak, diffs, isDev } from './config.js';
import { RIVALS } from './bank.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const btn = (text, fn, cls = '') => {
  const b = el('button', ('btn ' + cls).trim(), text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
};
const say = (b, msg) => {
  b.dataset.label ??= b.textContent;
  b.textContent = msg;
  clearTimeout(b._t);
  b._t = setTimeout(() => { b.textContent = b.dataset.label; }, 1400);
};
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* blocked: try the old way */ }
  try {
    const ta = el('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
const encode = (o) => btoa(JSON.stringify(o));
const decode = (s) => {
  const o = JSON.parse(atob(s.trim()));
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad code');
  return o;
};

export function createSettings(ctx) {
  const root = document.getElementById('sheet');
  const save = () => ctx.save;
  const persist = () => ctx.persist();
  const open_ = new Set(); // tweak groups left open
  let isOpen = false, body = null, lastFocus = null;

  function badge() {
    if (ctx.badge) return ctx.badge();
    const b = document.getElementById('dev-badge');
    if (b) b.hidden = !isDev(ctx.cfg);
  }
  // Candles and quality follow ctx.cfg by themselves (quality.update reads it every frame).
  function changed() {
    save().tweaks = diffs(ctx.cfg);
    persist();
    badge();
  }
  const applyAll = (obj) => { applyCfg(ctx.cfg, obj); changed(); render(); };
  const saveChanged = () => { persist(); ctx.home?.refresh?.(); render(); };

  function report() {
    const s = save(), st = ctx.duel?.state || {}, c = diffs(ctx.cfg);
    const step = st.rivalStep ?? s.rivalStep;
    const fps = ctx.avgFps || ctx.quality?.fps || ctx.fps || 0;
    const lines = [
      'Candle Duel 3D report',
      `Build: ${BUILD}  PGS: ${window.PGS_BUILD || 'dev'}`,
      `Seed: ${st.seed || ctx.forceSeed || 'none'}  Mode: ${st.mode ?? s.mode}  Read up to: ${s.readUpTo}  Topic: ${st.topic ?? s.topic}`,
      `Rival: step ${step} ${RIVALS?.[step - 1]?.name ?? ''}`,
      `Cfg diffs: ${Object.entries(c).map(([k, v]) => `${k}=${v}`).join(', ') || 'none'}`,
    ];
    let rows = [];
    try { rows = ctx.duel?.report?.() || []; } catch (e) { rows = ['rows failed: ' + e.message]; }
    const sec = (v) => (Number.isFinite(v) ? v.toFixed(1) : '-') + 's';
    for (const r of rows) {
      lines.push(`Q${r.n} ${r.id} ${r.tier}/${r.topic} | you ${r.pRight ? 'R' : r.timeout ? 'T' : 'W'} ${sec(r.pT)} ${r.pPts}pts casts ${r.casts} misses ${r.misses}`
        + ` | rival ${r.rRight ? 'R' : 'W'} ${sec(r.rT)} ${r.rPts}pts | x${r.pMult}/x${r.rMult}`);
    }
    lines.push(
      `Scores: you ${st.pScore ?? '-'}, rival ${st.rScore ?? '-'} -> ${st.result || 'not finished'}`,
      `Bank: ${s.bank}  Unlocked: ${s.unlocked.length}/${SPELL_IDS.length}  Spell: ${s.spell}  Won/lost/drawn: ${s.wins}/${s.losses}/${s.draws}`,
      `Quality: ${ctx.q ?? '-'}  Average fps: ${fps ? fps.toFixed(1) : '-'}  Reduced motion: ${!!ctx.reduced}`,
      `UA: ${navigator.userAgent}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}`,
    );
    return lines.join('\n');
  }

  function section(title) {
    const s = el('section', 'sh-sec');
    s.appendChild(el('h3', null, title));
    body.appendChild(s);
    return s;
  }
  function row(parent, ...kids) {
    const r = el('div', 'sh-row');
    r.append(...kids);
    parent.appendChild(r);
    return r;
  }
  function choice(parent, label, options, current, pick) {
    parent.appendChild(el('div', 'sh-label', label));
    const g = el('div', 'sh-seg');
    for (const [value, text] of options) {
      const b = btn(text, () => pick(value), current === value ? 'on' : '');
      b.setAttribute('aria-pressed', String(current === value));
      b.dataset.k = `${label}:${value}`;
      g.appendChild(b);
    }
    parent.appendChild(g);
  }

  function game() {
    const s = save(), sec = section('Game');
    const sound = (id, name, key, volKey, volId, setOn, setVol) => { // mute button + volume slider
      const b = btn(`${name}: ${s[key] ? 'on' : 'off'}`, () => { s[key] = !s[key]; ctx.audio?.[setOn]?.(s[key]); saveChanged(); }, s[key] ? 'on' : '');
      b.id = id;
      const vol = el('input');
      Object.assign(vol, { type: 'range', min: 0, max: 1, step: 0.05, value: s[volKey], id: volId });
      vol.setAttribute('aria-label', name + ' volume');
      vol.addEventListener('input', () => { s[volKey] = +vol.value; ctx.audio?.[setVol]?.(s[volKey]); });
      vol.addEventListener('change', persist);
      row(sec, b, vol);
    };
    sound('set-music', 'Music', 'music', 'musicVol', 'set-music-vol', 'setMusicOn', 'setMusicVol');
    sound('set-sound', 'Sound', 'sound', 'vol', 'set-vol', 'setOn', 'setVol');
    choice(sec, 'Reduced motion', [[null, 'Phone setting'], [true, 'On'], [false, 'Off']], s.reduced, (v) => {
      s.reduced = v;
      saveChanged();
    });
    choice(sec, 'Read up to book (spoiler lock)', [1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), s.readUpTo, (v) => { s.readUpTo = v; saveChanged(); });
    choice(sec, 'Questions from', [['movie', 'Movie'], ['book', 'Book']], s.mode, (v) => { s.mode = v; saveChanged(); });
    choice(sec, `Rival: ${RIVALS?.[s.rivalStep - 1]?.name ?? 'step ' + s.rivalStep}`, [1, 2, 3, 4, 5].map((n) => [n, String(n)]), s.rivalStep, (v) => { s.rivalStep = v; saveChanged(); });
    sec.appendChild(el('div', 'sh-label', 'Seed (empty = random)'));
    const seed = el('input');
    Object.assign(seed, { type: 'number', inputMode: 'numeric', id: 'set-seed', placeholder: 'random', value: ctx.forceSeed ?? '' });
    seed.setAttribute('aria-label', 'Seed');
    seed.addEventListener('input', () => { const n = Math.trunc(+seed.value); ctx.forceSeed = seed.value.trim() && Number.isFinite(n) ? n >>> 0 : null; });
    row(sec, seed);
  }

  function tweakRow(t) {
    const wrap = el('div', 'sh-tweak' + (ctx.cfg[t.key] !== t.def ? ' diff' : ''));
    wrap.dataset.key = t.key;
    wrap.appendChild(el('div', 'sh-label', `${t.label} (default ${t.def})`));
    const range = el('input'), num = el('input');
    Object.assign(range, { type: 'range', min: t.min, max: t.max, step: t.step, value: ctx.cfg[t.key] });
    Object.assign(num, { type: 'number', min: t.min, max: t.max, step: t.step, value: ctx.cfg[t.key], inputMode: t.min < 0 ? 'text' : 'decimal' });
    range.setAttribute('aria-label', t.label);
    num.setAttribute('aria-label', t.label + ' value');
    const set = (raw) => {
      const v = clampTweak(t.key, raw);
      if (v === undefined) return;
      ctx.cfg[t.key] = v;
      wrap.classList.toggle('diff', v !== t.def);
      changed();
    };
    range.addEventListener('input', () => { set(range.value); num.value = ctx.cfg[t.key]; });
    num.addEventListener('change', () => { set(num.value); num.value = range.value = ctx.cfg[t.key]; });
    row(wrap, range, num);
    return wrap;
  }

  function tweaks() {
    const sec = section('Tweak menu');
    sec.id = 'tweak-menu';
    for (const group of [...new Set(TWEAKS.map((t) => t.group))]) {
      const d = el('details');
      d.open = open_.has(group);
      d.appendChild(el('summary', null, group));
      for (const t of TWEAKS) if (t.group === group) d.appendChild(tweakRow(t));
      d.addEventListener('toggle', () => { if (d.open) open_.add(group); else open_.delete(group); });
      sec.appendChild(d);
    }
    const reset = btn('Reset all', () => applyAll({}), 'wide');
    reset.id = 'tw-reset';
    sec.appendChild(reset);

    const name = el('input');
    Object.assign(name, { type: 'text', id: 'tw-name', placeholder: 'Preset name', maxLength: 24 });
    name.setAttribute('aria-label', 'Preset name');
    row(sec, name);
    const savePreset = btn('Save preset', () => {
      const n = name.value.trim();
      if (!n || n === '__proto__') { say(savePreset, 'Name it first'); name.focus(); return; }
      save().presets[n] = diffs(ctx.cfg);
      persist(); render();
    });
    savePreset.id = 'tw-save';
    const out = el('textarea');
    out.readOnly = true; out.hidden = true; out.rows = 8;
    out.setAttribute('aria-label', 'Report text');
    const copy = btn('Copy report', async () => {
      const text = report();
      if (await copyText(text)) say(copy, 'Copied');
      else { out.value = text; out.hidden = false; out.select(); say(copy, 'Select and copy'); }
    });
    copy.id = 'tw-report';
    row(sec, savePreset, copy);
    sec.appendChild(out);

    for (const n of Object.keys(save().presets)) {
      const del = btn('Delete', () => { delete save().presets[n]; persist(); render(); });
      const r = row(sec, el('span', 'sh-slot', n), btn('Load', () => applyAll(save().presets[n])), del);
      r.classList.add('sh-preset');
    }

    const code = el('textarea');
    code.rows = 2; code.placeholder = 'Paste preset code'; code.id = 'tw-code';
    code.setAttribute('aria-label', 'Preset code');
    const cc = btn('Copy preset code', async () => {
      const text = encode(diffs(ctx.cfg));
      if (await copyText(text)) say(cc, 'Copied');
      else { code.value = text; code.select(); say(cc, 'Select and copy'); }
    });
    const apply = btn('Apply code', () => {
      try { applyAll(decode(code.value)); } catch { say(apply, 'Bad code'); }
    });
    row(sec, cc);
    sec.appendChild(code);
    row(sec, apply);
  }

  function dev() {
    const sec = section('Developer');
    let armed = false;
    const reset = btn('Reset spells and points', () => {
      if (!armed) { armed = true; reset.textContent = 'Tap again to reset'; return; }
      Object.assign(save(), { bank: 0, unlocked: ['tidelash'], spell: 'tidelash', spinN: 0 });
      saveChanged();
    });
    row(sec, btn('Add 1000 points', () => { save().bank += 1000; saveChanged(); }), btn('Unlock all', () => { save().unlocked = [...SPELL_IDS]; saveChanged(); }));
    row(sec, reset);
    sec.appendChild(el('div', 'sh-note', `Bank ${save().bank} · spells ${save().unlocked.length}/${SPELL_IDS.length} · ${BUILD}`));
  }

  // Rebuilds the sheet, keeping scroll position and the preset name being typed.
  function render() {
    badge();
    if (!isOpen) return;
    const top = body?.scrollTop || 0, typed = body?.querySelector('#tw-name')?.value || '';
    const key = document.activeElement?.dataset?.k;
    const panel = el('div', 'sh-panel glass');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Settings');
    const head = el('header', 'sh-head');
    const x = btn('Close', close);
    x.id = 'sheet-close';
    head.append(el('h2', null, 'Settings'), x);
    body = el('div', 'sh-body');
    panel.append(head, body);
    game(); tweaks(); dev();
    root.replaceChildren(panel);
    body.scrollTop = top;
    body.querySelector('#tw-name').value = typed;
    if (key) body.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    body = null;
    root.hidden = false;
    render();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.hidden = true;
    root.replaceChildren();
    ctx.home?.refresh?.();
    lastFocus?.focus?.({ preventScroll: true });
  }

  root.hidden = true;
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  badge();

  return {
    open, close, report,
    get isOpen() { return isOpen; },
    resize() {},
    update() {},
  };
}
