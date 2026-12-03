// SKILLS: the tactile, Steam-Deck-style grid (content/2-skills.md)
//
// Hover (or focus with the keyboard) and a tile lifts, tilts toward the
// pointer, catches a glare, gets a glowing focus ring and shows its name.
// On phones a tap does the same and gives a light haptic tick (ui/haptics.js)
// where the phone supports it. Arrow keys move between tiles like a D-pad.

import { html, raw, icon, resolveAsset, hueFor, visibleItems, draftLabel, isDraft, emptyState } from './shared.js';
import { parseSkillList } from '../core/parse.js';
import { initials } from '../core/html.js';
import { resolveSkillIcon, categoryIcon } from '../data/skills.js';
import { addTapHaptics } from '../ui/haptics.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function tileHtml(skill) {
  const info = resolveSkillIcon(skill.name, skill.icon, resolveAsset);
  const brand = info.color || `hsl(${hueFor(skill.name)} 60% 55%)`;
  let art;
  if (info.emoji) art = html`<span class="tile-emoji" aria-hidden="true">${info.emoji}</span>`;
  else if (info.sources.length) {
    const [first, ...rest] = info.sources;
    const cors = /^https?:/i.test(first) ? raw(' crossorigin="anonymous"') : '';
    art = html`<span class="tile-art"><img src="${first}" alt="" loading="lazy" decoding="async"${cors}
      class="${info.dark ? 'icon-is-dark' : info.dim ? 'icon-is-dim' : ''}" data-fallbacks="${rest.join('|')}" data-mono="${initials(skill.name, 2)}"
      ${info.color ? raw('data-has-brand') : ''}></span>`;
  } else art = html`<span class="tile-mono">${initials(skill.name, 2)}</span>`;

  return html`<li><button class="tile" type="button" data-tile tabindex="-1" style="--brand:${brand}" aria-label="${skill.name}">
      ${art}<span class="tile-label" aria-hidden="true">${skill.name}</span>
    </button></li>`;
}

export function renderSkills(el, doc) {
  const groups = visibleItems(doc.items)
    .map((g) => ({ group: g, skills: parseSkillList(g.body) }))
    .filter((g) => g.skills.length);

  if (!groups.length) {
    el.innerHTML = emptyState('Skills coming soon.', ' Add some in <code>content/2-skills.md</code>.').__html;
    return;
  }

  el.innerHTML = html`
    <div class="deck" data-deck>
      ${groups.map(
        ({ group, skills }, i) => html`
        <div class="deck-row ${isDraft(group) ? 'is-draft' : ''}" data-reveal style="--d:${i}">
          ${draftLabel(group)}
          <div class="deck-label">
            <span class="deck-label-icon" aria-hidden="true">${raw(icon(categoryIcon(group.title)))}</span>
            <h3>${group.title}</h3>
          </div>
          <ul class="deck-tiles" aria-label="${group.title}">${skills.map(tileHtml)}</ul>
        </div>`
      )}
      <div class="deck-hints" aria-hidden="true">
        <span><span class="key">←</span><span class="key">↑</span><span class="key">↓</span><span class="key">→</span> Browse</span>
        <span><span class="key">Tab</span> Leave</span>
      </div>
    </div>`.__html;

  wireIcons(el);
  wireDeck(el.querySelector('[data-deck]'));
}

// ---------- logos: fallbacks, dark-logo detection, brand glow ----------

function analyzeIcon(img) {
  try {
    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const d = ctx.getImageData(0, 0, size, size).data;
    let lum = 0;
    let n = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    let colored = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) continue;
      const [R, G, B] = [d[i], d[i + 1], d[i + 2]];
      lum += 0.2126 * R + 0.7152 * G + 0.0722 * B;
      n++;
      if (Math.max(R, G, B) - Math.min(R, G, B) > 50) {
        r += R;
        g += G;
        b += B;
        colored++;
      }
    }
    if (!n) return;
    // Mostly black logo (GitHub, Rust...): invert it in dark mode
    if (lum / n < 55) img.classList.add('icon-is-dark');
    // No known brand colour: glow with the logo's own average colour
    if (!img.hasAttribute('data-has-brand') && colored > n * 0.2) {
      img.closest('.tile')?.style.setProperty('--brand', `rgb(${Math.round(r / colored)} ${Math.round(g / colored)} ${Math.round(b / colored)})`);
    }
  } catch {
    /* cross-origin image without CORS: skip the analysis */
  }
}

function wireIcons(root) {
  root.querySelectorAll('.tile img').forEach((img) => {
    const onError = () => {
      const queue = (img.dataset.fallbacks || '').split('|').filter(Boolean);
      if (queue.length) {
        img.dataset.fallbacks = queue.slice(1).join('|');
        img.src = queue[0];
        return;
      }
      const mono = document.createElement('span');
      mono.className = 'tile-mono';
      mono.textContent = img.dataset.mono || '?';
      img.closest('.tile-art').replaceWith(mono);
    };
    img.addEventListener('load', () => analyzeIcon(img));
    img.addEventListener('error', onError);
    if (img.complete) {
      if (img.naturalWidth) analyzeIcon(img);
      else if (img.getAttribute('src')) onError();
    }
  });
}

// ---------- the tactile part ----------

function wireDeck(deck) {
  if (!deck) return;
  const tiles = [...deck.querySelectorAll('[data-tile]')];
  if (!tiles.length) return;
  tiles[0].tabIndex = 0; // roving tabindex: one Tab stop for the whole grid

  let trackTimer = null;

  function deactivate(tile) {
    tile.classList.remove('is-active', 'is-tracking', 'is-pressed');
    tile.style.setProperty('--rx', '0deg');
    tile.style.setProperty('--ry', '0deg');
    if (!deck.querySelector('.tile.is-active')) deck.classList.remove('has-active');
  }

  const activate = (tile) => {
    tiles.forEach((t) => t !== tile && deactivate(t));
    if (!tile.classList.contains('is-active')) {
      tile.classList.add('is-active');
      clearTimeout(trackTimer);
      trackTimer = setTimeout(() => tile.classList.contains('is-active') && tile.classList.add('is-tracking'), 320);
    }
    deck.classList.add('has-active');
  };

  const tilt = (tile, e) => {
    if (reduceMotion.matches) return;
    const r = tile.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    tile.style.setProperty('--ry', `${((px - 0.5) * 24).toFixed(2)}deg`);
    tile.style.setProperty('--rx', `${((0.5 - py) * 24).toFixed(2)}deg`);
    tile.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    tile.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  for (const tile of tiles) {
    addTapHaptics(tile);
    tile.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      activate(tile);
    });
    tile.addEventListener('pointermove', (e) => {
      if (tile.classList.contains('is-active')) tilt(tile, e);
    });
    tile.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return; // on touch, keep the name visible until tapping elsewhere
      deactivate(tile);
      if (document.activeElement === tile) tile.blur();
    });
    tile.addEventListener('pointerdown', (e) => {
      activate(tile);
      tilt(tile, e);
      tile.classList.add('is-pressed');
    });
    const release = () => tile.classList.remove('is-pressed');
    tile.addEventListener('pointerup', release);
    tile.addEventListener('pointercancel', release);
    tile.addEventListener('focus', () => {
      tiles.forEach((t) => (t.tabIndex = t === tile ? 0 : -1));
      activate(tile);
    });
    tile.addEventListener('blur', () => deactivate(tile));
  }

  // D-pad style keyboard navigation
  deck.addEventListener('keydown', (e) => {
    const current = e.target.closest('[data-tile]');
    if (!current) return;
    const i = tiles.indexOf(current);
    let next = null;
    if (e.key === 'ArrowRight') next = tiles[Math.min(tiles.length - 1, i + 1)];
    else if (e.key === 'ArrowLeft') next = tiles[Math.max(0, i - 1)];
    else if (e.key === 'Home') next = tiles[0];
    else if (e.key === 'End') next = tiles[tiles.length - 1];
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const box = current.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const down = e.key === 'ArrowDown';
      const candidates = tiles
        .map((t) => ({ t, r: t.getBoundingClientRect() }))
        .filter(({ r }) => (down ? r.top > box.bottom - 4 : r.bottom < box.top + 4));
      if (candidates.length) {
        const rowY = down ? Math.min(...candidates.map((c) => c.r.top)) : Math.max(...candidates.map((c) => c.r.top));
        const row = candidates.filter((c) => Math.abs(c.r.top - rowY) < 8);
        row.sort((a, b) => Math.abs(a.r.left + a.r.width / 2 - cx) - Math.abs(b.r.left + b.r.width / 2 - cx));
        next = row[0].t;
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      current.classList.add('is-pressed');
      setTimeout(() => current.classList.remove('is-pressed'), 140);
      return;
    } else return;
    e.preventDefault();
    if (next && next !== current) {
      tiles.forEach((t) => (t.tabIndex = t === next ? 0 : -1));
      next.focus();
    }
  });

  // Tap outside: release the active tile on touch screens
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-tile]')) tiles.forEach((t) => t.classList.contains('is-active') && deactivate(t));
  });
}
