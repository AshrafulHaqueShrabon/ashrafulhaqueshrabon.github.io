// SITE: the browser-tab title, the description for search engines, the browser-tab icon and
// the name in the footer, from content/0-site.md (every line optional) and content/1-about.md.
// (The same details are also written into the top of index.html for link previews, by
// scripts/update-preview.mjs. This keeps the page right even before that has run.)

import { resolveAsset, safeUrl } from '../core/html.js';
import { siteInfo } from '../core/site-info.js';

const PICTURE = /\.(png|jpe?g|gif|webp|avif|svg|ico)$/i;
const ICON_COLOUR = '#202a48'; // the rounded square behind the letters
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function setMeta(attr, key, value) {
  if (!value) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setIcon(href, type) {
  let link = document.head.querySelector('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (type) link.type = type;
  else link.removeAttribute('type');
  link.href = href;
}

/** A rounded square with one or two letters on it, like an app icon. */
function letterIcon(letters) {
  const text = [...letters].slice(0, 2).join('');
  const two = [...text].length > 1;
  const safe = text.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${ICON_COLOUR}"/>` +
    `<text x="32" y="${two ? 42 : 44}" text-anchor="middle" font-family="Montserrat, 'Segoe UI', Arial, sans-serif" ` +
    `font-weight="600" font-size="${two ? 27 : 34}" fill="#ffffff">${safe}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function applySite(site, about) {
  const info = siteInfo(site, about);

  if (info.title) document.title = info.title;
  setMeta('name', 'description', info.description);
  setMeta('property', 'og:title', info.title);
  setMeta('property', 'og:description', info.description);
  document.querySelectorAll('[data-bind="name"]').forEach((el) => (el.textContent = info.name));

  // Tab icon: your own picture, the letters you chose, or the first letter of the name you go by.
  const useLetters = (letters) => letters && setIcon(letterIcon(letters), 'image/svg+xml');
  if (PICTURE.test(info.icon)) {
    const href = safeUrl(resolveAsset(info.icon));
    const probe = new Image();
    probe.onload = () => setIcon(href, /\.svg$/i.test(info.icon) ? 'image/svg+xml' : '');
    probe.onerror = () => useLetters(info.initial); // picture not uploaded yet
    probe.src = href;
    return;
  }
  useLetters(info.icon || info.initial);
}
