// Small UI effects: scroll-reveal, number count-up, toast messages, haptics, clipboard.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Scroll reveal ----------
let revealObserver = null;

function getRevealObserver() {
  if (revealObserver || !('IntersectionObserver' in window)) return revealObserver;
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  return revealObserver;
}

/** Fade/slide in every [data-reveal] element inside `root` when it scrolls into view. */
export function observeReveals(root = document) {
  const io = getRevealObserver();
  root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => {
    if (!io || reduceMotion.matches) el.classList.add('is-in');
    else io.observe(el);
  });
}

// ---------- Count-up numbers ----------
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Animate an element's number from 0 to `to` once it scrolls into view. */
export function countUp(el, to, { duration = 1400 } = {}) {
  if (!el) return;
  const target = Number(to);
  const format = (n) => Math.round(n).toLocaleString('en-US');
  if (!Number.isFinite(target) || reduceMotion.matches) {
    el.textContent = Number.isFinite(target) ? format(target) : String(to ?? '');
    return;
  }
  // The real number stays in place until the animation starts, so print-outs
  // and browsers that never fire the observer still show the right value.
  el.textContent = format(target);
  const run = () => {
    const start = performance.now();
    el.textContent = format(0);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = format(target * easeOutExpo(t));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!('IntersectionObserver' in window)) {
    run();
    return;
  }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      run();
    }
  });
  io.observe(el);
}

// ---------- Toast ----------
let toastTimer = null;
export function toast(message) {
  const el = document.querySelector('[data-toast]');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2200);
}

/** Copy text to the clipboard (with a fallback for older browsers). */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}
