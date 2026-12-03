// Background particles: 50 tiny dots that drift slowly, fade out near the edges of the screen and
// lean a little toward the mouse. Black in light mode, white in dark mode.
// Hidden on phones (narrower than 640px), and kept still for visitors who prefer reduced motion.

const COUNT = 50;

// How fast the dots drift. 2 is this site's pace (the owner tried 10 and found it too fast).
// Raise it for faster dots, lower it for slower ones.
const SPEED = 2;

const EDGE_PX = 20; // dots fade out within this distance of the screen's edges
const FADE_IN = 0.08; // how much brighter a new dot gets each frame, until it reaches its own brightness
const MAX_LEAN = 0.055; // the most a dot follows the mouse: 5.5% of the mouse's distance from the centre
const LEAN_EASE = 0.044; // how quickly the dots catch up with the mouse (share of the way each frame)

const wideScreen = matchMedia('(min-width: 640px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function initParticles(canvas, { isDark, onThemeChange }) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) return;

  const view = { w: 0, h: 0, scale: 1 };
  const pointer = { x: 0, y: 0 }; // the mouse, measured from the middle of the screen
  let dots = [];
  let colour = '0, 0, 0';
  let raf = 0;

  /** A new dot somewhere on the screen, invisible at first. */
  function spawn() {
    return {
      x: Math.random() * view.w,
      y: Math.random() * view.h,
      vx: (Math.random() - 0.5) * 0.2 * SPEED, // pixels per frame
      vy: (Math.random() - 0.5) * 0.2 * SPEED,
      r: Math.random() < 0.5 ? 0.25 : 1.25,
      peak: 0.1 + Math.random() * 0.6, // its own brightness
      opacity: 0,
      lean: 0.001 + Math.random() * (MAX_LEAN - 0.001),
      ox: 0, // where the mouse has pulled it, added to x and y
      oy: 0,
    };
  }

  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
    for (const d of dots) {
      ctx.fillStyle = `rgba(${colour}, ${d.opacity})`;
      ctx.beginPath();
      ctx.arc(d.x + d.ox, d.y + d.oy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function advance(d) {
    d.x += d.vx;
    d.y += d.vy;
    d.ox += (pointer.x * d.lean - d.ox) * LEAN_EASE;
    d.oy += (pointer.y * d.lean - d.oy) * LEAN_EASE;
    const px = d.x + d.ox;
    const py = d.y + d.oy;
    const room = Math.min(px, view.w - px, py, view.h - py) - d.r; // distance to the nearest edge
    d.opacity = room < EDGE_PX ? (d.peak * Math.max(room, 0)) / EDGE_PX : Math.min(d.peak, d.opacity + FADE_IN);
  }

  function tick() {
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      advance(d);
      const gone = d.x < -d.r || d.y < -d.r || d.x > view.w + d.r || d.y > view.h + d.r;
      if (gone) dots[i] = spawn();
    }
    paint();
    raf = requestAnimationFrame(tick);
  }

  function restart() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!wideScreen.matches) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    view.scale = window.devicePixelRatio || 1;
    view.w = canvas.clientWidth || window.innerWidth;
    view.h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(view.w * view.scale);
    canvas.height = Math.round(view.h * view.scale);
    colour = isDark() ? '255, 255, 255' : '0, 0, 0';
    dots = Array.from({ length: COUNT }, spawn);
    if (reduceMotion.matches) {
      for (const d of dots) d.opacity = d.peak; // shown at once, standing still
      paint();
    } else {
      raf = requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'mousemove',
    (e) => {
      pointer.x = e.clientX - view.w / 2;
      pointer.y = e.clientY - view.h / 2;
    },
    { passive: true }
  );

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(restart, 150);
  });
  for (const query of [wideScreen, reduceMotion]) {
    if (query.addEventListener) query.addEventListener('change', restart);
    else query.addListener?.(restart); // older Safari
  }
  onThemeChange(restart);

  restart();
}
