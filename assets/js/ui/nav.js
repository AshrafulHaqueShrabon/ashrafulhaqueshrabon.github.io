// The section bar: smooth scrolling and the gliding "you are here" pill.
// On phones the bar shows icons only, so it never needs a separate menu.

const indicator = document.querySelector('[data-nav-indicator]');
const links = [...document.querySelectorAll('[data-nav]')];

let activeId = null;

function moveIndicator(link) {
  if (!indicator) return;
  if (!link || getComputedStyle(indicator).display === 'none') {
    indicator.classList.remove('is-visible');
    return;
  }
  const navBox = indicator.parentElement.getBoundingClientRect();
  const box = link.getBoundingClientRect();
  indicator.style.width = `${box.width}px`;
  indicator.style.transform = `translate(${box.left - navBox.left - indicator.parentElement.clientLeft}px, -50%)`;
  indicator.classList.add('is-visible');
}

function setActive(id) {
  if (id === activeId) return;
  activeId = id;
  let activeLink = null;
  for (const link of links) {
    if (link.dataset.nav === id) {
      link.setAttribute('aria-current', 'true');
      activeLink = link;
    } else link.removeAttribute('aria-current');
  }
  moveIndicator(activeLink);
}

/**
 * Which section is "here"? The topmost one that starts on screen above the reading line (40% down
 * the screen); if none does, the one the reading line is in. So a short section stays lit while its
 * start is on screen, and clicking it in the bar never lights up the section after it.
 */
function updateActive() {
  const sections = links.map((l) => document.getElementById(l.dataset.nav)).filter(Boolean);
  if (!sections.length) return;
  const line = window.innerHeight * 0.4;
  let current = sections[0].id;
  let startsOnScreen = null;
  for (const s of sections) {
    const top = s.getBoundingClientRect().top;
    if (top > line) break;
    current = s.id;
    if (!startsOnScreen && top >= 24) startsOnScreen = s.id;
  }
  if (startsOnScreen) current = startsOnScreen;
  // At the very top the first section wins (on tall screens the next one can already be
  // above the line), and at the very bottom the last one does.
  if (window.scrollY < 8) current = sections[0].id;
  else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    current = sections[sections.length - 1].id;
  }
  setActive(current);
}

const currentLink = () => links.find((l) => l.dataset.nav === activeId);

export function initNav() {
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        updateActive();
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', () => moveIndicator(currentLink()));

  // Keep the address clean (no "#projects" after clicking a section), so a refresh always
  // starts at the top instead of jumping back to the last section.
  window.addEventListener('hashchange', () => {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  });

  // Fonts change label widths, so measure the pill again once they're ready.
  document.fonts?.ready.then(() => moveIndicator(currentLink()));

  updateActive();
}

/** Call after content renders (section heights change). */
export function refreshNav() {
  updateActive();
  moveIndicator(currentLink());
}
