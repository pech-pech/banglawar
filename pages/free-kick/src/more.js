// The "More" sheet: Drag / 3 taps, camera, left hand. See CONTRACT-fk2.md.
// createMore({ root, onUi, T, get }) -> { el, open(), close(), toggle(), isOpen }; get() -> { scheme, left }.

const SVG = {
  drag: '<circle cx="12" cy="6" r="3"/><path d="M12 9v11M7 16l5 5 5-5"/>',
  taps: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const icon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SVG[id]}</svg>`;

export function createMore({ root, onUi = () => {}, get = () => ({}) } = {}) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const el = doc.createElement('div');
  el.className = 'fkm';
  el.hidden = true;
  el.innerHTML = `<div class="fkm-sheet" id="fkMoreSheet" role="dialog" aria-modal="true" aria-labelledby="fkMoreTitle" tabindex="-1">
<div class="fkm-head"><h2 id="fkMoreTitle">More</h2><button type="button" class="fkm-btn fkm-close">${icon('close')}<span>Close</span></button></div>
<div class="fkm-pair" role="group" aria-label="Kick controls">
<button type="button" class="fkm-btn" data-scheme="drag">${icon('drag')}<span>Drag</span></button>
<button type="button" class="fkm-btn" data-scheme="taps">${icon('taps')}<span>3 taps</span></button>
</div>
<button type="button" class="fkm-btn fkm-row" id="fkCamera" aria-label="Camera settings">${icon('camera')}<span>Camera</span></button>
<button type="button" class="fkm-btn fkm-row" id="fkHand" role="switch" aria-checked="false"><span>Left hand</span><span class="fkm-state" aria-hidden="true"></span><i class="fkm-switch" aria-hidden="true"></i></button>
</div>`;
  root.append(el);

  const sheet = el.firstElementChild;
  const schemes = [...el.querySelectorAll('[data-scheme]')];
  const hand = el.querySelector('#fkHand');
  let open = false, opener = null, downOutside = false, scheme = 'drag', left = false;

  function paint() {
    for (const b of schemes) b.setAttribute('aria-pressed', String(b.dataset.scheme === scheme));
    hand.setAttribute('aria-checked', String(left));
    hand.querySelector('.fkm-state').textContent = left ? 'On' : 'Off';
    el.classList.toggle('fkm-left', left);
  }

  // Window capture: while open, keys never reach the kick controls (Space) or the screen Escape handler.
  function onKey(e) {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const list = [...sheet.querySelectorAll('button')];
    const i = list.indexOf(doc.activeElement);
    e.preventDefault();
    list[i < 0 ? 0 : (i + (e.shiftKey ? list.length - 1 : 1)) % list.length].focus();
  }

  function show() {
    if (open) return;
    const s = get() || {};
    scheme = s.scheme === 'taps' ? 'taps' : 'drag';
    left = !!s.left;
    paint();
    opener = doc.activeElement;
    open = true;
    downOutside = false;
    el.hidden = false;
    win.addEventListener('keydown', onKey, true);
    (schemes.find((b) => b.dataset.scheme === scheme) || sheet).focus({ preventScroll: true });
  }

  function close() {
    if (!open) return;
    open = false;
    el.hidden = true;
    win.removeEventListener('keydown', onKey, true);
    if (opener?.isConnected && opener !== doc.body) opener.focus({ preventScroll: true });
    opener = null;
  }

  // Nothing pressed here may start a pull underneath.
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); downOutside = e.target === el; });
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    // The press must start outside too, so the tap that opened the sheet cannot close it.
    if (e.target === el) { if (downOutside) close(); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.scheme) {
      scheme = b.dataset.scheme;
      paint();
      onUi('setControl', { scheme });
    } else if (b === hand) {
      left = !left;
      paint();
      onUi('setSetting', { key: 'hand', value: left ? 'left' : 'right' });
    } else {
      close();
      if (b.id === 'fkCamera') onUi('openSettings');
    }
  });

  return { el, open: show, close, toggle() { if (open) close(); else show(); }, get isOpen() { return open; } };
}
