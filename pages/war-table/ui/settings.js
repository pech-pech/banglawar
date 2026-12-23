// Settings sheet (drawn into #overlay). Tweak numbers, presets, preset codes, sound/motion.
import { h, btn } from './common.js';

// main.js re-renders after every act, so UI state lives here.
let scrollTop = 0, name = '', paste = '', code = '', msg = '', copied = false;
let box = null; // the root we last drew into

export function leave() { scrollTop = 0; name = paste = code = msg = ''; copied = false; }

const decimals = (n) => (String(n).split('.')[1] || '').length;
const nudge = (d, v, dir) => Math.min(d.max, Math.max(d.min, +(v + dir * d.step).toFixed(decimals(d.step))));

// Act calls may re-render before they return, so messages are patched into the live DOM.
function say(text) {
  msg = text;
  const el = box && box.querySelector('.st-msg');
  if (el) el.textContent = text;
}

function small(label, onclick, attrs = {}) {
  return h('button', { type: 'button', class: 'st-btn', onclick, ...attrs }, label);
}

function row(app, d) {
  const v = app.cfg[d.key] ?? d.def;
  const changed = v !== d.def;
  const step = (dir, sign, word) => small(sign, () => app.act.setCfg(d.key, nudge(d, v, dir)), {
    'aria-label': `${word} ${d.label}`, 'data-f': `${d.key}${sign}`,
    disabled: (dir < 0 ? v <= d.min : v >= d.max) ? '' : null,
  });
  return h('div', { class: changed ? 'st-row chg' : 'st-row', 'data-key': d.key },
    h('div', { class: 'st-label' }, d.label,
      changed && h('small', {}, `◆ changed · default ${d.def}`)),
    step(-1, '−', 'Lower'),
    h('output', { class: 'st-val' }, String(v)),
    step(1, '+', 'Raise'));
}

function tweak(app) {
  const groups = new Map();
  for (const d of app.defs) {
    if (!groups.has(d.group)) groups.set(d.group, []);
    groups.get(d.group).push(d);
  }
  return h('section', {},
    h('h2', {}, 'Tweak'),
    h('p', { class: 'st-note' }, 'A change applies to the next war. Beat ms applies now.'),
    ...[...groups].map(([g, defs]) => h('div', { class: 'st-group' },
      h('h3', {}, g), ...defs.map((d) => row(app, d)))));
}

function presets(app) {
  const list = app.store.presets() || [];
  const save = () => {
    const n = name.trim() || `preset ${list.length + 1}`; // admin default: unnamed gets a number
    name = '';
    app.act.savePreset(n);
    const input = box.querySelector('#preset-name');
    if (input) input.value = '';
    say(`Saved “${n}”`);
  };
  const report = () => {
    Promise.resolve(app.act.copyReport()).catch(() => false).then((ok) => {
      copied = ok !== false;
      const b = box.querySelector('#copy-report');
      if (b) b.textContent = copied ? 'Copied' : 'Copy report';
      if (!copied) say('Could not copy the report');
    });
  };
  const copyCode = () => {
    Promise.resolve(app.act.presetCode()).then(async (c) => {
      code = typeof c === 'string' ? c : '';
      let ok = false;
      try { await navigator.clipboard.writeText(code); ok = !!code; } catch { /* shown below for manual copy */ }
      const out = box.querySelector('#preset-code');
      if (out) { out.value = code; out.hidden = !code; }
      say(ok ? 'Preset code copied' : code ? 'Select the code and copy it' : 'No code made');
    });
  };
  const load = () => {
    const c = paste.trim();
    if (!c) return say('Paste a code first');
    const ok = app.act.importPreset(c);
    if (ok) {
      paste = '';
      const t = box.querySelector('#preset-paste');
      if (t) t.value = '';
    }
    say(ok ? 'Preset imported' : 'That code is not valid');
  };

  return h('section', {},
    h('h2', {}, 'Presets'),
    h('input', { id: 'preset-name', class: 'st-field', type: 'text', maxlength: 24, value: name,
      placeholder: 'Preset name', 'aria-label': 'Preset name', oninput: (e) => { name = e.target.value; } }),
    h('div', { class: 'st-pair' },
      btn('Save preset', save, { id: 'save-preset' }),
      btn(copied ? 'Copied' : 'Copy report', report, { id: 'copy-report', ghost: true })),
    h('p', { class: 'st-msg', role: 'status' }, msg),
    list.length
      ? h('ul', { class: 'st-list' }, ...list.map((p) => h('li', {},
        h('span', {}, p.name),
        small('Load', () => { app.act.loadPreset(p.name); say(`Loaded “${p.name}”`); }, { 'aria-label': `Load ${p.name}` }),
        small('Delete', () => { app.act.deletePreset(p.name); say(`Deleted “${p.name}”`); }, { 'aria-label': `Delete ${p.name}` }))))
      : h('p', { class: 'st-note' }, 'No saved presets.'),
    small('Copy preset code', copyCode, { id: 'preset-copy', class: 'st-btn wide' }),
    h('textarea', { id: 'preset-code', class: 'st-field', rows: 3, readonly: '', hidden: code ? null : '',
      'aria-label': 'Preset code', onfocus: (e) => e.target.select() }, code),
    h('textarea', { id: 'preset-paste', class: 'st-field', rows: 2, placeholder: 'Paste a preset code here',
      'aria-label': 'Paste a preset code', oninput: (e) => { paste = e.target.value; } }, paste),
    small('Import code', load, { id: 'preset-import', class: 'st-btn wide' }),
    small('Reset all numbers to default', () => { app.act.resetCfg(); say('Numbers reset'); },
      { id: 'reset-cfg', class: 'st-btn wide' }));
}

function toggles(app) {
  const prefs = app.store.prefs() || {};
  const toggle = (key, label) => {
    const on = prefs[key] !== false;
    return small(`${label}: ${on ? 'On' : 'Off'}`, () => app.act.setPref(key, !on),
      { id: `pref-${key}`, 'data-f': `pref-${key}`, class: on ? 'st-btn on' : 'st-btn', 'aria-pressed': String(on) });
  };
  return h('section', {},
    h('h2', {}, 'Sound and motion'),
    h('div', { class: 'st-pair' }, toggle('sound', 'Sound'), toggle('motion', 'Motion')));
}

export function render(root, app) {
  const focus = root.contains(document.activeElement) ? document.activeElement.getAttribute('data-f') : null;
  box = root;
  const scroll = h('div', { class: 'scroll st-scroll' },
    h('div', { class: 'st-col' }, tweak(app), presets(app), toggles(app)));
  root.innerHTML = '';
  root.append(h('div', { class: 'sheet settings', role: 'dialog', 'aria-label': 'Settings' },
    h('div', { class: 'head' },
      h('h1', {}, 'Settings'),
      small('✕', () => { leave(); app.act.close(); }, { class: 'st-close', 'aria-label': 'Close settings' })),
    scroll));
  scroll.scrollTop = scrollTop;
  scroll.addEventListener('scroll', () => { scrollTop = scroll.scrollTop; }, { passive: true });
  if (focus) root.querySelector(`[data-f="${focus}"]`)?.focus({ preventScroll: true });
}
