// Floodlight Free Kick: DOM kit shared by every screen. Owner: ui.

const SVGNS = 'http://www.w3.org/2000/svg';

/** el('div', {class,text,html,on:{click},data:{},attrs:{},style:{}|string}, ...kids) */
export function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  const p = props || {};
  for (const k in p) {
    const v = p[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v; // own svg only
    else if (k === 'on') for (const ev in v) { if (v[ev]) n.addEventListener(ev, v[ev]); }
    else if (k === 'data') for (const d in v) n.dataset[d] = v[d];
    else if (k === 'attrs') for (const a in v) { if (v[a] !== undefined && v[a] !== null && v[a] !== false) n.setAttribute(a, v[a] === true ? '' : v[a]); }
    else if (k === 'style') {
      if (typeof v === 'string') n.style.cssText = v;
      else for (const s in v) { if (s.startsWith('--')) n.style.setProperty(s, v[s]); else n.style[s] = v[s]; }
    } else n.setAttribute(k, v === true ? '' : v);
  }
  add(n, kids);
  return n;
}
function add(n, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(n, k);
    else n.append(k.nodeType ? k : String(k));
  }
}

// 24x24 stroke icons. 'F' prefix on a path = filled.
const ICONS = {
  goal: ['M3 19V5h18v14', 'M3 9h18M8 5v14M16 5v14M3 14h18'],
  ball: ['M12 3a9 9 0 1 0 .01 0Z', 'FM12 8l3.6 2.6-1.4 4.2H9.800L8.400 10.6Z', 'M12 8V3.2M15.6 10.600l4.800-1.600M14.2 14.800l3 4M9.800 14.800l-3 4M8.400 10.600L3.600 9'],
  glove: ['M8 21v-4l-3.500-5a1.600 1.600 0 0 1 2.600-1.800L9 12V5a1.400 1.400 0 0 1 2.800 0v5V4a1.400 1.400 0 0 1 2.8 0v6V5.500a1.400 1.400 0 0 1 2.800 0V11V8a1.3 1.3 0 0 1 2.600 0v6c0 3-1.500 4-2 7Z'],
  storm: ['M7 15a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17 15', 'M13 11l-3 5h4l-3 5'],
  long: ['M3 20C7 6 15 4 21 8', 'M16 7.500L21 8l-1.500 4.500', 'M3 20h18'],
  crown: ['M3 18L4 7l5 5 3-7 3 7 5-5 1 11Z', 'M4 21h16'],
  dumbbell: ['M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12'],
  heart: ['M12 20S3.500 15 3.500 9a4.300 4.300 0 0 1 8.500-1 4.300 4.300 0 0 1 8.500 1c0 6-8.500 11-8.500 11Z'],
  talk: ['M4 4h16v12H11l-5 4v-4H4Z', 'M8 9h8M8 12h5'],
  bag: ['M5 8h14l1 13H4Z', 'M9 10V6a3 3 0 0 1 6 0v4'],
  bed: ['M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6', 'M7 9.500a1.800 1.800 0 1 0 .01 0Z'],
  coin: ['M12 3a9 9 0 1 0 .01 0Z', 'M12 6.500a5.500 5.500 0 1 0 .01 0Z', 'M12 9v6'],
  star: ['M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8Z'],
  fire: ['M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6 1.500 1 2 2 2 3.500C12.500 10 13 7 12 3Z'],
  brain: ['M12 5a3 3 0 0 0-5.500 1.500A3.200 3.200 0 0 0 5 12a3.200 3.200 0 0 0 2 5.500A3 3 0 0 0 12 19Z', 'M12 5a3 3 0 0 1 5.500 1.500A3.200 3.200 0 0 1 19 12a3.200 3.200 0 0 1-2 5.500A3 3 0 0 1 12 19'],
  body: ['M12 3a2.300 2.300 0 1 0 .01 0Z', 'M4 9l5 1h6l5-1M9 10l1 5-2 6M15 10l-1 5 2 6M10 15h4'],
  camera: ['M3 7h4l2-3h6l2 3h4v13H3Z', 'M12 9.500a4 4 0 1 0 .01 0Z'],
  bolt: ['M13 2L5 14h6l-1 8 9-13h-6Z'],
  ghost: ['M5 21V10a7 7 0 0 1 14 0v11l-2.500-2-2 2-2.500-2-2.500 2-2-2Z', 'M9 10v1.500M15 10v1.500'],
  curl: ['M5 20C3 10 9 3 19 5', 'M15 2l4.500 3-3 4.500', 'M5 20a1.500 1.500 0 1 0 .01 0Z'],
  target: ['M12 3a9 9 0 1 0 .01 0Z', 'M12 7.500a4.500 4.500 0 1 0 .01 0Z', 'FM12 10.500a1.500 1.500 0 1 0 .01 0Z'],
  lock: ['M5 11h14v10H5Z', 'M8 11V8a4 4 0 0 1 8 0v3M12 15v2.500'],
  gear: ['M12 8.500a3.500 3.500 0 1 0 .01 0Z', 'M10.300 2h3.400l.5 2.800 1.800.8 2.400-1.700 2.400 2.400-1.700 2.400.8 1.800 2.800.5v3.400l-2.800.5-.8 1.800 1.700 2.400-2.400 2.400-2.400-1.700-1.800.8-.5 2.800h-3.400l-.5-2.800-1.800-.8-2.400 1.700-2.400-2.400 1.700-2.400-.8-1.800-2.800-.5V11l2.800-.5.8-1.800-1.700-2.400 2.400-2.400 2.400 1.700 1.800-.8Z'],
  back: ['M14 5l-7 7 7 7'],
  deck: ['M8 7h12v14H8Z', 'M5 18V4h12', 'M14 11l2.500 3-2.500 3-2.500-3Z'],
  close: ['M6 6l12 12M18 6L6 18'],
  flag: ['M5 22V3', 'M5 4h13l-3 4.500 3 4.500H5'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  check: ['M4 12.500l5 5L20 6.500'],
  trophy: ['M7 4h10v5a5 5 0 0 1-10 0Z', 'M7 6H4c0 3.500 1.500 5 3.500 5M17 6h3c0 3.500-1.500 5-3.500 5M12 14v4M8 21h8M9.500 18h5v3h-5Z'],
  wind: ['M3 8h11a2.500 2.500 0 1 0-2.500-2.500', 'M3 12h15a2.500 2.500 0 1 1-2.500 2.500', 'M3 16h7a2 2 0 1 1-2 2'],
  rain: ['M7 13a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.6 1.300A3.400 3.400 0 0 1 17 13Z', 'M8 16l-1.500 4M13 16l-1.500 4M18 16l-1.500 4'],
};

export function svgIcon(name, size = 24) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', size);
  s.setAttribute('height', size);
  s.setAttribute('class', 'icon icon-' + name);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  for (let d of ICONS[name] || ICONS.ball) {
    const fill = d[0] === 'F';
    if (fill) d = d.slice(1);
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', fill ? 'currentColor' : 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.7');
    p.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('stroke-linecap', 'round');
    s.append(p);
  }
  return s;
}

/** Button, always >= 56 px. kind: 'main' | 'ghost' | 'danger' */
export function btn({ label, sub, kind = 'ghost', icon, onClick, disabled, id } = {}) {
  const b = el('button', { class: ['btn', 'btn--' + kind, sub && 'btn--sub', !label && 'btn--icon'], attrs: { type: 'button', id } },
    icon ? svgIcon(icon, 24) : null,
    label ? el('span', { class: 'btn-text' }, el('span', { class: 'btn-label', text: label }), sub ? el('span', { class: 'btn-sub', text: sub }) : null) : null);
  if (disabled) b.disabled = true;
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

export function panel(title, ...kids) {
  return el('section', { class: 'panel glass' }, title ? el('h2', { class: 'panel-title' }, el('span', { text: title })) : null, ...kids);
}

export function chip(text, { good, colour, icon } = {}) {
  return el('span', { class: ['chip', good === true && 'good', good === false && 'bad'], style: colour ? { '--chip': colour } : null },
    icon ? svgIcon(icon, 16) : null, el('span', { text }));
}

export function meter(v, max, { label, colour } = {}) {
  const f = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0;
  return el('div', { class: 'meter', style: colour ? { '--meter': colour } : null, attrs: { role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': v, 'aria-label': label || 'progress' } },
    label ? el('div', { class: 'meter-head' }, el('span', { text: label }), el('b', { class: 'num', text: `${fmtNum(v)} / ${fmtNum(max)}` })) : null,
    el('div', { class: 'meter-bar' }, el('i', { style: { width: (f * 100).toFixed(1) + '%' } })));
}
const fmtNum = (n) => (Number.isInteger(n) ? String(n) : (+n).toFixed(1));

export function fmtMoney(n) {
  const v = Math.round(+n || 0), a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e6) return `${s}£${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}m`;
  return `${s}£${String(a).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

export const SUIT = {
  Money: { colour: '#f2b84b', icon: 'coin' },
  Body: { colour: '#5fd07a', icon: 'body' },
  Mind: { colour: '#6fb4ff', icon: 'brain' },
  Fame: { colour: '#ff8ac4', icon: 'star' },
  Trouble: { colour: '#e0465a', icon: 'fire' },
};
