// moves.js: the two moves you play by hand. Thunderbolt: a toggle by the thumb, armed before the kick.
// Late dip: in flight the whole screen is the button, once. Pure view: set() every frame, writes only what changed.
import { el, svgIcon } from './ui-kit.js';

/** createMoves({ root, onThunder(on), onDip() -> bool }) -> { set({ mode, thunder, armed, dip, left }), el } */
export function createMoves({ root, onThunder = () => {}, onDip = () => {} }) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const now = { mode: 'hidden', thunder: false, armed: false, dip: false, left: false };
  let tapped = false; // one dip per flight, whatever the sim says next frame

  const word = el('small', { text: 'Tap to arm' });
  const bolt = el('button', { class: 'fkv-bolt', attrs: { type: 'button', id: 'fkThunder', 'aria-pressed': 'false', 'aria-label': 'Thunderbolt, once per season' } },
    svgIcon('bolt', 26), el('span', { class: 'fkv-bolt-t' }, el('b', { text: 'Thunder' }), word));
  const note = el('div', { class: 'fkv-note' }, svgIcon('curl', 16), el('span', { text: 'Late dip: tap in flight' }));
  const side = el('div', { class: 'fkv-side' }, note, bolt);
  const pill = el('span', { class: 'fkv-pill' }, svgIcon('curl', 22), el('b', { text: 'Tap: late dip' }));
  const dip = el('button', { class: 'fkv-dip', attrs: { type: 'button', id: 'fkDip', 'aria-label': 'Late dip' } }, pill);
  const box = el('div', { class: 'fkv', attrs: { id: 'fkMoves' } }, side, dip);
  root.append(box);

  function doDip() {
    if (tapped || now.mode !== 'flight' || !now.dip) return;
    if (onDip() === false) return; // too early or too late: the button stays
    tapped = true;
    paint();
  }
  bolt.addEventListener('click', (e) => {
    if (now.mode !== 'aim') return;
    onThunder(!now.armed);
    if (e.detail) bolt.blur(); // after a touch or a click, Space goes back to the kick
  });
  bolt.addEventListener('pointerdown', (e) => e.stopPropagation()); // never starts a pull
  // The flight lasts about a second: fire on the press, not on the release.
  dip.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); e.stopPropagation(); doDip(); });
  dip.addEventListener('click', (e) => { if (e.detail === 0) doDip(); });
  win.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || e.defaultPrevented || now.mode !== 'flight' || !now.dip) return;
    e.preventDefault(); doDip();
  });
  for (const n of ['contextmenu', 'selectstart', 'dragstart']) box.addEventListener(n, (e) => e.preventDefault());

  function paint() {
    const aim = now.mode === 'aim', fly = now.mode === 'flight';
    bolt.hidden = !(aim && now.thunder);
    note.hidden = !(aim && now.dip);
    dip.hidden = !(fly && now.dip && !tapped);
    box.hidden = bolt.hidden && note.hidden && dip.hidden;
    bolt.setAttribute('aria-pressed', String(now.armed));
    word.textContent = now.armed ? 'Armed' : 'Tap to arm';
    box.classList.toggle('fkv-left', now.left);
  }
  function set(s = {}) {
    let changed = false;
    for (const k in now) {
      const v = k === 'mode' ? s.mode || 'hidden' : !!s[k];
      if (now[k] !== v) { if (k === 'mode') tapped = false; now[k] = v; changed = true; }
    }
    if (changed) paint();
  }
  paint();
  return { set, el: box };
}
