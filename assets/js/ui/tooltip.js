// Tooltips: a small box above an element after a short hover (or keyboard focus):
// page-coloured, a thin border and a soft shadow, fading and growing in.
// Used by the place and the clock on the map. Touch screens don't show them.

const DELAY_MS = 700; // how long to hover before it shows
const SKIP_MS = 300; // moving straight on to another tooltip shows it at once

let box = null;
let timer = 0;
let current = null;
let lastHidden = 0;

function getBox() {
  if (!box) {
    box = document.createElement('div');
    box.className = 'tip';
    box.id = 'tip';
    box.setAttribute('role', 'tooltip');
    box.hidden = true;
    document.body.append(box);
  }
  return box;
}

function textOf(target) {
  const text = target._tip;
  return typeof text === 'function' ? text() : text;
}

function show(target) {
  const text = textOf(target);
  if (!text || !target.isConnected) return;
  const tip = getBox();
  tip.textContent = text;
  tip.classList.remove('is-open');
  tip.hidden = false;
  // above the element, or below it when there's no room; always inside the screen
  const r = target.getBoundingClientRect();
  const gap = 6;
  let side = 'top';
  let top = r.top - tip.offsetHeight - gap;
  if (top < 8) {
    side = 'bottom';
    top = r.bottom + gap;
  }
  const left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
  tip.dataset.side = side;
  void tip.offsetWidth; // start the animation from its first frame
  tip.classList.add('is-open');
  target.setAttribute('aria-describedby', 'tip');
  current = target;
}

function hide() {
  clearTimeout(timer);
  if (!box || box.hidden) return;
  box.classList.remove('is-open');
  box.hidden = true;
  current?.removeAttribute('aria-describedby');
  current = null;
  lastHidden = performance.now();
}

/** Show `text` (a string, or a function that returns one) when `target` is hovered or focused. */
export function addTooltip(target, text) {
  if (!target) return;
  target._tip = text;
  const soon = () => {
    clearTimeout(timer);
    const wait = performance.now() - lastHidden < SKIP_MS ? 0 : DELAY_MS;
    timer = setTimeout(() => show(target), wait);
  };
  target.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && soon());
  target.addEventListener('pointerleave', hide);
  target.addEventListener('focus', () => target.matches(':focus-visible') && soon());
  target.addEventListener('blur', hide);
  target.addEventListener('pointerdown', hide);
}

/** Refresh the text of the tooltip that is showing (for text that changes, like a time difference). */
export function refreshTooltip() {
  if (current && box && !box.hidden) box.textContent = textOf(current) || '';
}

window.addEventListener('scroll', hide, { passive: true });
document.addEventListener('keydown', (e) => e.key === 'Escape' && hide());
