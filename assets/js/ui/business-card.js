// BUSINESS CARD: the "Card" button in Contact (content/6-contact.md, the "## Business card" block).
//
// Clicking it lifts a small 3D business card out of the button. The card floats in the middle of
// the screen over "liquid glass": the whole page behind turns into a thick sheet of glass, blurred,
// brightened and lit, and in Chrome and Edge it also bends near the screen edges, the way the rim
// of a glass slab bends what is behind it (other browsers show the glass without the bending).
//
//   - Click or tap the card, or press Enter, to flip it over. Dragging never flips it.
//   - The card leans a little toward the pointer (or a finger) so it feels three-dimensional.
//   - Escape, the close button or a click on the glass puts the card back.
//
// The card is a thin slab drawn with CSS 3D transforms: two faces and four edges.
// Its faces are, in order of preference:
//   1. your own card as a PDF (content/files/business-card.pdf): page 1 is the front, page 2 the back,
//      drawn with PDF.js (assets/vendor/pdfjs, loaded only when someone opens the card);
//   2. pictures of each side (Front: / Back: in the Business card block of content/6-contact.md);
//   3. a simple built-in design from the Name, Title, Organization and Website lines.

import { escapeHtml } from '../core/html.js';
import { icon } from './icons.js';
import { addTapHaptics } from './haptics.js';

const TILT = 10; // how far the card leans toward the pointer, in degrees
const OPEN_MS = 760;
const CLOSE_MS = 440;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchOnly = matchMedia('(hover: none)');
// Only Chromium-based browsers (Chrome, Edge, Opera, Samsung Internet) can bend the page behind
// with an SVG filter; the others get the same glass without the bending.
const canBend = Boolean(navigator.userAgentData) || /\bChrome\/\d/.test(navigator.userAgent);

const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const linear = (t) => t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;

let view = null; // the dialog, built the first time the card is opened
let parts = null;
let raf = 0;
let resizeTimer = 0;
let inerted = [];
let bentFor = '';

const S = {
  open: false,
  appear: 0, // 0 = tucked into the button, 1 = floating in the middle
  tween: null,
  origin: { x: 0, y: 0, s: 0.3 },
  flip: 0,
  flipV: 0,
  flipTo: 0,
  rx: 0,
  ry: 0,
  rxTo: 0,
  ryTo: 0,
  t0: 0,
  last: 0,
  down: null,
  dragged: false,
  downOnGlass: false,
  returnFocus: null,
};

// ---------- your own card as a PDF ----------

const PDFJS = '../../vendor/pdfjs/pdf.min.mjs'; // relative to this file
const PDFJS_WORKER = new URL('../../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const CARD_MAX = 460; // the card's largest width on screen, in CSS pixels (see .bcv in style.css)
const pdfCache = new Map();

/** The average colour along the left and right edges of a drawn page, for the card's thin edges. */
function edgeColour(canvas) {
  try {
    const ctx = canvas.getContext('2d');
    const h = canvas.height;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (const x of [1, canvas.width - 2]) {
      const d = ctx.getImageData(x, 0, 1, h).data;
      for (let i = 0; i < d.length; i += 16) {
        r += d[i];
        g += d[i + 1];
        b += d[i + 2];
        n++;
      }
    }
    // a little darker than the paper, like the cut edge of a real card
    return n ? `rgb(${Math.round((r / n) * 0.82)} ${Math.round((g / n) * 0.82)} ${Math.round((b / n) * 0.82)})` : '';
  } catch {
    return '';
  }
}

async function drawPdf(url) {
  // No PDF uploaded yet? Don't load the PDF reader at all.
  const head = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
  if (!head.ok) return null;
  const pdfjs = await import(PDFJS);
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const task = pdfjs.getDocument({ url, enableXfa: false });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let n = 1; n <= Math.min(2, pdf.numPages); n++) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      // sharp enough for high-density screens, even when the card lifts toward you
      const width = Math.min(2400, Math.round(CARD_MAX * Math.max(2, window.devicePixelRatio || 1) * 1.3));
      const viewport = page.getViewport({ scale: width / base.width });
      const canvas = document.createElement('canvas');
      canvas.className = 'bc-art';
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport }).promise;
      const text = (await page.getTextContent()).items
        .map((item) => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      pages.push({ canvas, ratio: base.width / base.height, text, edge: n === 1 ? edgeColour(canvas) : '' });
      page.cleanup();
    }
    return pages.length ? pages : null;
  } finally {
    task.destroy();
  }
}

/**
 * Read the card PDF once and keep the drawn pages. Resolves to the pages, or to null when
 * there's no PDF (or it can't be read), in which case the card uses its other designs.
 */
export function preparePdf(url) {
  if (!url) return Promise.resolve(null);
  if (!pdfCache.has(url)) {
    pdfCache.set(
      url,
      drawPdf(url).catch((err) => {
        if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) console.warn(`[portfolio] Couldn't read the business card PDF (${url}):`, err);
        return null;
      })
    );
  }
  return pdfCache.get(url);
}

// ---------- the card's two faces ----------

const GLARE = '<span class="bc-glare" aria-hidden="true"></span>';

// A small copy of the black hole from the intro, used as the card's emblem.
const hole = (cls) =>
  `<span class="bh ${cls}" aria-hidden="true"><span class="bh-glow"></span><span class="bh-disk"><i></i></span>` +
  '<span class="bh-lens"></span><span class="bh-horizon"></span><span class="bh-disk bh-disk-front"><i></i></span></span>';

function frontDesign(c) {
  const lines = [c.title, c.organization]
    .filter(Boolean)
    .map((t) => `<span class="bc-line">${escapeHtml(t)}</span>`)
    .join('');
  return (
    `<span class="bc-orbits" aria-hidden="true"></span>${hole('bc-mark')}` +
    `<span class="bc-id"><span class="bc-name">${escapeHtml(c.name)}</span>${lines}</span>`
  );
}

function backDesign(c) {
  const words =
    (c.tagline ? `<span class="bc-tagline">${c.tagline}</span>` : '') + // already escaped Markdown
    (c.site ? `<span class="bc-site">${escapeHtml(c.site)}</span>` : '');
  return `<span class="bc-orbits" aria-hidden="true"></span>${hole('bc-hole')}${words ? `<span class="bc-words">${words}</span>` : ''}`;
}

function fillFace(face, c, side) {
  const design = side === 'front' ? frontDesign(c) : backDesign(c);
  const page = c.pages?.[side === 'front' ? 0 : 1];
  if (page) {
    // Your PDF: the drawn page, its words for screen readers, and the glare on top.
    const words = document.createElement('span');
    words.className = 'sr-only';
    words.textContent = page.text || (side === 'front' ? c.name : '');
    face.replaceChildren(page.canvas, words);
    face.insertAdjacentHTML('beforeend', GLARE);
    return;
  }
  const image = side === 'front' ? c.front : c.back;
  if (!image) {
    face.innerHTML = design + GLARE;
    return;
  }
  // The owner's own design: a picture of that side of the card, with its words for screen readers.
  const words = side === 'front' ? [c.name, c.title, c.organization] : [c.taglineText, c.site];
  face.innerHTML =
    `<img class="bc-art" src="${escapeHtml(image)}" alt="" decoding="async">` +
    `<span class="sr-only">${escapeHtml(words.filter(Boolean).join(', '))}</span>${GLARE}`;
  face.querySelector('img').addEventListener('error', () => (face.innerHTML = design + GLARE), { once: true });
}

// ---------- building the dialog ----------

function build() {
  view = document.createElement('div');
  view.className = 'bcv';
  view.hidden = true;
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', 'Business card');
  view.innerHTML = `
    <div class="bcv-glass" aria-hidden="true"><span class="bcv-light"></span><span class="bcv-shine"></span></div>
    <button class="bcv-close" type="button" aria-label="Close the business card">${icon('x')}</button>
    <div class="bcv-fly">
      <span class="bcv-shadow" aria-hidden="true"></span>
      <div class="bcv-stage">
        <button class="bc-hit" type="button" aria-label="Flip the card over"></button>
        <div class="bc">
          <div class="bc-face bc-front"></div>
          <div class="bc-face bc-back" aria-hidden="true"></div>
          <span class="bc-edge bc-edge-l"></span><span class="bc-edge bc-edge-r"></span>
          <span class="bc-edge bc-edge-t"></span><span class="bc-edge bc-edge-b"></span>
        </div>
      </div>
    </div>
    <p class="bcv-hint" aria-hidden="true">${touchOnly.matches ? 'Tap' : 'Click'} the card to flip it</p>
    <svg class="bcv-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="bcv-bend" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="4" edgeMode="duplicate" result="soft"/>
        <feImage result="map" x="0" y="0" width="1" height="1" preserveAspectRatio="none"/>
        <feDisplacementMap in="soft" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>`;
  document.body.append(view);

  const $ = (sel) => view.querySelector(sel);
  parts = {
    glass: $('.bcv-glass'),
    close: $('.bcv-close'),
    fly: $('.bcv-fly'),
    shadow: $('.bcv-shadow'),
    hit: $('.bc-hit'),
    card: $('.bc'),
    front: $('.bc-front'),
    back: $('.bc-back'),
    map: $('feImage'),
    displace: $('feDisplacementMap'),
  };
  addTapHaptics(parts.hit); // a light tick on phones with each flip
  wire();
}

function wire() {
  const { hit, close } = parts;

  view.addEventListener('pointerdown', (e) => {
    S.down = { x: e.clientX, y: e.clientY };
    S.dragged = false;
    S.downOnGlass = !e.target.closest('.bc-hit, .bcv-close');
    if (e.pointerType !== 'mouse') lean(e);
  });
  view.addEventListener('pointermove', (e) => {
    if (S.down && Math.hypot(e.clientX - S.down.x, e.clientY - S.down.y) > 8) S.dragged = true;
    if (e.pointerType === 'mouse' || S.down) lean(e);
  });
  const release = (e) => {
    S.down = null;
    if (e.pointerType !== 'mouse') S.rxTo = S.ryTo = 0; // a finger let go: settle back
  };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'mouse' && !e.relatedTarget) S.rxTo = S.ryTo = 0; // the mouse left the window
  });

  hit.addEventListener('click', () => {
    if (S.dragged) return; // dragging only leans the card, it never flips it
    flip();
  });
  close.addEventListener('click', closeBusinessCard);
  view.addEventListener('click', (e) => {
    if (e.target.closest('.bc-hit, .bcv-close')) return;
    if (S.downOnGlass && !S.dragged) closeBusinessCard();
  });
  view.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeBusinessCard();
    } else if (e.key === 'Tab') {
      // keep the keyboard inside the dialog: the close button and the card
      e.preventDefault();
      (document.activeElement === hit ? close : hit).focus();
    }
  });
}

function lean(e) {
  if (!S.open) return;
  const nx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
  const ny = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
  const tilt = reduceMotion.matches ? 0 : TILT;
  S.ryTo = nx * tilt; // the card turns its face toward the pointer
  S.rxTo = -ny * tilt;
  parts.glass.style.setProperty('--px', `${e.clientX}px`);
  parts.glass.style.setProperty('--py', `${e.clientY}px`);
  wake();
}

function flip() {
  if (!S.open) return;
  S.flipTo += 180;
  if (reduceMotion.matches) {
    S.flip = S.flipTo;
    S.flipV = 0;
  }
  const front = (S.flipTo / 180) % 2 === 0;
  parts.front.setAttribute('aria-hidden', String(!front));
  parts.back.setAttribute('aria-hidden', String(front));
  view.classList.add('has-flipped');
  wake();
}

// ---------- liquid glass: the bend near the screen edges (Chromium only) ----------

// A displacement map: each pixel says how far to shift what's behind the glass.
//   - Near the edges the page is pulled in from further inside, so the rim looks thick and
//     magnifying, like the edge of a glass slab.
//   - Everywhere, gentle ripples bend it a little, as if the glass were still liquid. The moving
//     dots behind it shimmer through them.
const RIPPLE = 9; // how far the ripples shift things, in pixels
const WAVES = [
  // [along x, along y, phase, share], for the sideways shift and then the up-down shift
  [[0.017, 0.006, 1.3, 0.6], [0.009, -0.013, 4.1, 0.4]],
  [[-0.005, 0.016, 2.2, 0.6], [0.012, 0.008, 0.4, 0.4]],
];

function bend() {
  const w = innerWidth;
  const h = innerHeight;
  if (bentFor === `${w}x${h}`) return;
  const step = 4; // the map is drawn at a quarter size and stretched; the bend is smooth anyway
  const W = Math.max(8, Math.round(w / step));
  const H = Math.max(8, Math.round(h / step));
  const rim = clamp(Math.min(w, h) * 0.15, 56, 150); // width of the thick rim, in pixels
  const lens = rim * 0.45; // how far the very edge pulls the page in
  const most = lens + RIPPLE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const fall = (dist) => {
    const u = 1 - dist / rim;
    return u > 0 ? u * u : 0;
  };
  const ripple = (waves, X, Y) => waves.reduce((sum, [kx, ky, p, share]) => sum + share * Math.sin(X * kx + Y * ky + p), 0);
  for (let y = 0; y < H; y++) {
    const Y = (y + 0.5) * step;
    const edgeY = fall(Y) - fall(h - Y);
    for (let x = 0; x < W; x++) {
      const X = (x + 0.5) * step;
      const dx = lens * (fall(X) - fall(w - X)) + RIPPLE * ripple(WAVES[0], X, Y);
      const dy = lens * edgeY + RIPPLE * ripple(WAVES[1], X, Y);
      const i = (y * W + x) * 4;
      d[i] = Math.round(127.5 + (127.5 * dx) / most);
      d[i + 1] = Math.round(127.5 + (127.5 * dy) / most);
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  parts.map.setAttribute('href', canvas.toDataURL());
  parts.map.setAttribute('width', String(w));
  parts.map.setAttribute('height', String(h));
  parts.displace.setAttribute('scale', (most * 2).toFixed(1));
  parts.glass.classList.add('can-bend');
  bentFor = `${w}x${h}`;
}

function onResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => S.open && canBend && bend(), 150);
}

// ---------- animation ----------

function wake() {
  if (raf) return;
  S.last = performance.now();
  raf = requestAnimationFrame(frame);
}

function frame(now) {
  raf = 0;
  paint(now);
  if (S.open || S.tween) raf = requestAnimationFrame(frame);
}

function paint(now) {
  const dt = clamp((now - S.last) / 1000, 0, 0.05);
  S.last = now;
  const still = reduceMotion.matches;

  if (S.tween) {
    const tw = S.tween;
    const p = clamp((now - tw.start) / tw.ms, 0, 1);
    S.appear = tw.from + (tw.to - tw.from) * tw.ease(p);
    if (p >= 1) {
      S.tween = null;
      S.appear = tw.to;
      tw.done?.();
    }
  }

  // flipping: a spring, so quick repeated clicks keep their momentum
  if (!still) {
    S.flipV += (130 * (S.flipTo - S.flip) - 17 * S.flipV) * dt;
    S.flip += S.flipV * dt;
  }
  // leaning toward the pointer, smoothed
  const k = 1 - Math.exp(-dt * 7);
  S.rx += (S.rxTo - S.rx) * k;
  S.ry += (S.ryTo - S.ry) * k;

  const a = S.appear;
  const inv = 1 - a;
  const shown = clamp(a, 0, 1);
  const t = (now - S.t0) / 1000;
  const bob = still ? 0 : Math.sin(t * 1.3) * 5 * shown; // floating up and down
  const sway = still ? 0 : Math.sin(t * 0.8) * 0.7 * shown;
  const lift = still ? 0 : Math.min(70, Math.abs(S.flipV) * 0.035); // rises toward you while it turns
  const { x, y, s } = S.origin;

  const fly = parts.fly.style;
  if (still) {
    fly.transform = '';
    fly.opacity = shown.toFixed(3);
  } else {
    fly.transform = `translate3d(${(x * inv).toFixed(2)}px, ${(y * inv + bob).toFixed(2)}px, 0) scale(${(s + (1 - s) * a).toFixed(4)})`;
    fly.opacity = clamp(a * 6, 0, 1).toFixed(3);
  }
  const card = parts.card.style;
  card.transform =
    `translateZ(${lift.toFixed(2)}px) rotateX(${(S.rx + (still ? 0 : inv * 32)).toFixed(2)}deg) ` +
    `rotateY(${(S.ry + S.flip - (still ? 0 : inv * 180)).toFixed(2)}deg) rotateZ(${sway.toFixed(3)}deg)`;

  // the shadow on the glass: shifts as the card leans, fades as it lifts
  parts.shadow.style.opacity = (shown * (1 - lift / 140)).toFixed(3);
  parts.shadow.style.transform = `translate3d(${(-S.ry * 1.6).toFixed(2)}px, ${(-S.rx * 1.2 + lift * 0.5 - bob * 0.6).toFixed(2)}px, 0) scale(${(1 - lift / 260 - bob / 140).toFixed(4)})`;

  // glare from a light above the card: it slides across each face as that face turns
  const glare = (turn) => clamp(30 - turn * 2.4, -40, 140);
  card.setProperty('--gxf', `${glare(wrap(S.ry + S.flip)).toFixed(1)}%`);
  card.setProperty('--gxb', `${(100 - glare(wrap(S.ry + S.flip - 180))).toFixed(1)}%`);
  card.setProperty('--gy', `${(18 + S.rx * 2.4).toFixed(1)}%`);
}

// ---------- opening and closing ----------

function measureOrigin(el) {
  parts.fly.style.transform = 'none';
  const box = parts.fly.getBoundingClientRect();
  const r = el && el.isConnected ? el.getBoundingClientRect() : null;
  if (!r || !r.width) {
    S.origin = { x: 0, y: innerHeight * 0.3, s: 0.25 };
    return;
  }
  S.origin = {
    x: r.left + r.width / 2 - (box.left + box.width / 2),
    y: r.top + r.height / 2 - (box.top + box.height / 2),
    s: clamp(r.width / box.width, 0.12, 0.6),
  };
}

function inertRest(on) {
  if (on) {
    inerted = [...document.body.children].filter((el) => el !== view && !el.inert);
    inerted.forEach((el) => (el.inert = true));
  } else {
    inerted.forEach((el) => (el.inert = false));
    inerted = [];
  }
}

/**
 * Show the business card, flying out of `origin` (the button that was clicked).
 * @param {{name: string, title?: string, organization?: string, tagline?: string, taglineText?: string,
 *          site?: string, front?: string, back?: string}} card
 */
export function openBusinessCard(card, origin) {
  if (!view) build();
  if (S.open || S.tween) return;

  fillFace(parts.front, card, 'front');
  fillFace(parts.back, card, 'back');
  // A PDF card keeps its own shape (width to height) and gets edges in the colour of its paper.
  const first = card.pages?.[0];
  if (first && first.ratio > 0.4 && first.ratio < 3) view.style.setProperty('--ratio', first.ratio.toFixed(4));
  else view.style.removeProperty('--ratio');
  if (first?.edge) parts.card.style.setProperty('--bc-edge', first.edge);
  else parts.card.style.removeProperty('--bc-edge');
  view.setAttribute('aria-label', card.name ? `Business card of ${card.name}` : 'Business card');
  parts.front.removeAttribute('aria-hidden');
  parts.back.setAttribute('aria-hidden', 'true');
  view.classList.remove('has-flipped');

  S.returnFocus = origin || document.activeElement;
  view.hidden = false;
  document.documentElement.classList.add('bcv-open');
  inertRest(true);
  if (canBend) bend();
  measureOrigin(origin);

  S.open = true;
  S.flip = S.flipTo = S.flipV = 0;
  S.rx = S.ry = S.rxTo = S.ryTo = 0;
  S.t0 = S.last = performance.now();
  S.appear = 0;
  S.tween = { from: 0, to: 1, start: S.t0, ms: reduceMotion.matches ? 200 : OPEN_MS, ease: reduceMotion.matches ? linear : easeOutBack };
  paint(S.t0); // the first frame, before anything is drawn

  void view.offsetWidth; // let the glass start from transparent
  view.classList.add('is-open');
  parts.hit.focus({ preventScroll: true });
  window.addEventListener('resize', onResize);
  wake();
}

export function closeBusinessCard() {
  if (!S.open) return;
  S.open = false;
  measureOrigin(S.returnFocus);
  view.classList.remove('is-open');
  S.tween = {
    from: S.appear,
    to: 0,
    start: performance.now(),
    ms: reduceMotion.matches ? 160 : CLOSE_MS,
    ease: reduceMotion.matches ? linear : easeInOutCubic,
    done() {
      view.hidden = true;
      document.documentElement.classList.remove('bcv-open');
      inertRest(false);
      window.removeEventListener('resize', onResize);
      S.returnFocus?.focus?.({ preventScroll: true });
    },
  };
  paint(performance.now());
  wake();
}
