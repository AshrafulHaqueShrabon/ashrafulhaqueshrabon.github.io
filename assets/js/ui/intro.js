// Black-hole intro: the first time the portfolio is opened in a tab, it emerges from a black hole.
//
// index.html decides whether to play it before anything is drawn (a new tab only: not on a
// refresh, not for a link to a #section, not for visitors who prefer reduced motion) and shows the
// black hole straight away. This module opens it once the content is ready, so the intro also
// hides the moment the page spends loading. A click or tap skips it.

const root = document.documentElement;

const FORM_MS = 150; // let the black hole take shape first
const LONGEST_MS = 1200; // never keep anyone waiting longer than this
const OPEN_MS = 450; // length of the opening animation (see "Black-hole intro" in style.css)

/** Starts the intro if index.html switched it on. Returns a function to call when the content is ready. */
export function startIntro() {
  const overlay = document.querySelector('[data-intro]');
  if (!overlay || !root.classList.contains('intro-on')) return () => {};

  let opened = false;
  const open = () => {
    if (opened || !root.classList.contains('intro-on')) return;
    opened = true;
    root.classList.add('intro-reveal');
    setTimeout(() => {
      root.classList.remove('intro-on', 'intro-reveal');
      overlay.remove();
    }, OPEN_MS);
  };

  const failsafe = setTimeout(open, Math.max(0, LONGEST_MS - performance.now()));
  overlay.addEventListener('pointerdown', open, { once: true });

  return function contentReady() {
    clearTimeout(failsafe);
    setTimeout(open, Math.max(0, FORM_MS - performance.now()));
  };
}
