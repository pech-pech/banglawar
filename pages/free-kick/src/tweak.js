// tweak.js: tweak menu. Grouped sliders, named presets, FK1: preset codes, Copy report.
import { el, btn } from './ui-kit.js';
import { TWEAKS, DEFAULTS, isDev } from './config.js';

const PREFIX = 'FK1:';
const byKey = Object.fromEntries(TWEAKS.map(t => [t.key, t]));
const add = (node, ...kids) => { for (const k of kids) if (k != null && k !== false) node.append(k); return node; };
const box = (cls, ...kids) => add(el('div', { class: cls }), ...kids);
const decimals = step => (String(step).split('.')[1] || '').length;

// only values that differ from default
const diff = T => Object.fromEntries(TWEAKS.filter(t => T[t.key] !== DEFAULTS[t.key]).map(t => [t.key, T[t.key]]));
const encode = values => PREFIX + btoa(JSON.stringify(values));
function decode(code) {
  const s = String(code).trim();
  if (!s.startsWith(PREFIX)) return null;
  try {
    const o = JSON.parse(atob(s.slice(PREFIX.length).replace(/\s+/g, '')));
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}

export function createTweakPanel(container, { T, save, onChange = () => {}, getReport = () => '' }) {
  const rows = new Map();
  const say = el('p', { class: 'fkt-say', attrs: { role: 'status' } });
  const status = el('span', { class: 'fkt-state' });

  const persist = () => save.set('tweaks', diff(T));
  const note = () => { const d = isDev(T); status.textContent = d ? 'DEV: rules changed' : 'Match rules: standard'; status.dataset.dev = d ? '1' : ''; };

  function paint(key) {
    const t = byKey[key], r = rows.get(key);
    r.input.value = T[key];
    r.out.textContent = Number(T[key]).toFixed(decimals(t.step));
    r.reset.disabled = T[key] === DEFAULTS[key];
    r.row.classList.toggle('changed', T[key] !== DEFAULTS[key]);
  }
  function set(key, value) {
    const t = byKey[key];
    let v = Math.min(t.max, Math.max(t.min, Number(value)));
    if (!Number.isFinite(v)) return;
    v = +v.toFixed(Math.max(decimals(t.step), decimals(t.def)));
    if (T[key] === v) return paint(key);
    T[key] = v;
    paint(key);
    onChange(key, v);
  }
  // a preset is the whole setup: keys it does not name go back to default
  function apply(values) {
    for (const t of TWEAKS) set(t.key, Object.hasOwn(values, t.key) ? values[t.key] : DEFAULTS[t.key]);
    persist(); note();
  }

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      manual.hidden = true;
      say.textContent = done;
    } catch {
      manual.hidden = false;
      manual.value = text;
      manual.focus(); manual.select();
      say.textContent = 'Copy blocked. The text is selected below: copy it by hand.';
    }
  }

  const manual = el('textarea', { class: 'fkt-text', attrs: { readonly: '', rows: '6', 'aria-label': 'Text to copy' } });
  manual.hidden = true;
  const name = el('input', { class: 'fkt-input', attrs: { type: 'text', maxlength: '24', placeholder: 'Preset name', 'aria-label': 'Preset name' } });
  const code = el('input', { class: 'fkt-input', attrs: { type: 'text', placeholder: 'Paste FK1: code', 'aria-label': 'Preset code', autocomplete: 'off', spellcheck: 'false' } });
  const slots = box('fkt-slots');
  const presets = () => save.get('presets', {}) || {};

  function listPresets() {
    const all = presets(), names = Object.keys(all);
    slots.replaceChildren();
    if (!names.length) return void slots.append(el('p', { class: 'fkt-empty', text: 'No saved presets yet.' }));
    for (const n of names) {
      let armed = false;
      const del = btn({ label: 'Delete', kind: 'ghost', onClick: () => {
        if (!armed) { armed = true; del.textContent = 'Sure?'; return; }
        const p = presets(); delete p[n]; save.set('presets', p); listPresets(); say.textContent = `Deleted ${n}.`;
      } });
      slots.append(box('fkt-slot', el('span', { class: 'fkt-slot-name', text: n }),
        btn({ label: 'Load', kind: 'ghost', onClick: () => { apply(all[n]); name.value = n; say.textContent = `Loaded ${n}.`; } }), del));
    }
  }

  const tools = box('fkt-tools',
    box('fkt-head', status, say),
    name,
    box('fkt-pair',
      btn({ label: 'Save preset', kind: 'main', onClick: () => {
        const n = name.value.trim() || `Preset ${Object.keys(presets()).length + 1}`;
        const p = presets(); p[n] = diff(T); save.set('presets', p); name.value = n; listPresets(); say.textContent = `Saved ${n}.`;
      } }),
      btn({ label: 'Copy report', kind: 'ghost', onClick: async () => copy(String(await getReport()), 'Report copied.') })),
    manual,
    slots,
    box('fkt-pair',
      btn({ label: 'Copy code', kind: 'ghost', onClick: () => copy(encode(diff(T)), 'Preset code copied.') }),
      btn({ label: 'Reset all', kind: 'danger', onClick: () => { apply({}); say.textContent = 'All tweaks back to default.'; } })),
    code,
    btn({ label: 'Apply code', kind: 'ghost', onClick: () => {
      const values = decode(code.value);
      if (!values) return void (say.textContent = 'That is not a valid FK1: code.');
      apply(values); code.value = ''; say.textContent = 'Code applied.';
    } }));

  const groups = [...new Set(TWEAKS.map(t => t.group))].map((g, i) => {
    const det = el('details', { class: 'fkt-group' }, el('summary', { text: g }));
    det.open = i === 0;
    for (const t of TWEAKS.filter(t => t.group === g)) {
      const id = `tw-${t.key}`;
      const out = el('output', { class: 'fkt-out', attrs: { for: id } });
      const input = el('input', { attrs: { id, type: 'range', min: String(t.min), max: String(t.max), step: String(t.step), 'data-key': t.key },
        on: { input: () => { set(t.key, input.value); note(); }, change: persist } });
      const reset = el('button', { class: 'fkt-reset', text: 'Reset', attrs: { type: 'button', 'aria-label': `Reset ${t.label}` },
        on: { click: () => { set(t.key, DEFAULTS[t.key]); persist(); note(); } } });
      const row = box('fkt-row', el('label', { class: 'fkt-label', text: t.label, attrs: { for: id } }), out, input, reset);
      rows.set(t.key, { row, input, out, reset });
      det.append(row);
    }
    return det;
  });

  const rootEl = box('fkt', box('fkt-body scroll', tools, ...groups));
  container.append(rootEl);

  function refresh() {
    for (const t of TWEAKS) paint(t.key);
    listPresets(); note();
  }
  refresh();
  return { refresh, isDev: () => isDev(T) };
}
