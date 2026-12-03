// Helpers shared by several sections.

import { html, raw, escapeHtml, safeUrl, resolveAsset, hashString, initials } from '../core/html.js';
import { toBool } from '../core/parse.js';
import { isLocalPreview } from '../core/env.js';
import { icon } from '../ui/icons.js';

/** Hue (0-359) derived from a name. */
export const hueFor = (name) => hashString(name) % 360;

/** Is this item a draft? Drafts are only rendered in local preview. */
export function isDraft(item) {
  return toBool(item?.fields?.draft) || toBool(item?.fields?.hidden);
}

/** Filter drafts out on the live site; keep them (marked) in local preview. */
export function visibleItems(items) {
  return (items || []).filter((item) => !isDraft(item) || isLocalPreview);
}

export function draftLabel(item) {
  return isDraft(item)
    ? html`<span class="draft-label" title="Only visible on your computer. Delete the 'Draft: yes' line to publish it.">Draft</span>`
    : '';
}

/**
 * A logo inside a white rounded tile. Falls back to initials if there's no
 * image or it fails to load.
 */
export function logoTile({ src, name, className = '', wide = false }) {
  const mono = initials(name, 2);
  if (!src) return html`<span class="logo-tile is-mono ${className}" aria-hidden="true">${mono}</span>`;
  return html`<span class="logo-tile ${wide ? 'is-wide' : ''} ${className}" aria-hidden="true"><img src="${src}" alt="" loading="lazy" decoding="async" data-fallback-mono="${mono}"></span>`;
}

/** Swap broken images inside `root` for initials (call after rendering). */
export function wireImageFallbacks(root) {
  root.querySelectorAll('img[data-fallback-mono]').forEach((img) => {
    const fail = () => {
      const tile = img.closest('.logo-tile');
      if (!tile) return;
      tile.classList.add('is-mono');
      tile.classList.remove('is-wide');
      tile.textContent = img.dataset.fallbackMono;
    };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
    else img.addEventListener('error', fail, { once: true });
  });
}

export function emptyState(title, hint) {
  return html`<div class="empty-state" data-reveal><strong>${title}</strong>${isLocalPreview && hint ? raw(hint) : ''}</div>`;
}

export function loadError(what, error) {
  console.error(`[portfolio] Couldn't load ${what}:`, error);
  return html`<div class="load-error"><strong>Couldn't load ${what}.</strong> ${
    isLocalPreview ? `(${String(error?.message || error)})` : 'Please refresh the page.'
  }</div>`;
}

// ---------- Contact links (used by About and Contact) ----------

const SOCIAL = {
  email: { label: 'Email', icon: 'mail' },
  linkedin: { label: 'LinkedIn', icon: 'brandLinkedin' },
  github: { label: 'GitHub', icon: 'brandGithub' },
};

const KNOWN_LINK_ICONS = [
  [/x\.com|twitter/i, 'brandX'],
  [/github/i, 'brandGithub'],
  [/linkedin/i, 'brandLinkedin'],
  [/mailto:/i, 'mail'],
];

function cleanEmail(value) {
  return String(value || '').replace(/^mailto:/i, '').trim();
}

function linkedinUrl(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/linkedin\.com/i.test(v)) return `https://${v.replace(/^\/+/, '')}`;
  return `https://www.linkedin.com/in/${v.replace(/^@/, '')}`;
}

function githubUrl(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/github\.com/i.test(v)) return `https://${v.replace(/^\/+/, '')}`;
  return `https://github.com/${v.replace(/^@/, '')}`;
}

function prettyUrl(url) {
  return String(url || '')
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
}

/** Email, LinkedIn, GitHub (in that order), then any extra "Label: link" lines. */
export function contactLinks(contact) {
  const f = contact?.fields || {};
  const out = [];
  const email = cleanEmail(f.email);
  if (email) out.push({ key: 'email', ...SOCIAL.email, href: `mailto:${email}`, display: email, value: email });
  const li = linkedinUrl(f.linkedin);
  if (li) out.push({ key: 'linkedin', ...SOCIAL.linkedin, href: li, display: prettyUrl(li).replace(/^linkedin\.com\//i, '') });
  const gh = githubUrl(f.github);
  if (gh) out.push({ key: 'github', ...SOCIAL.github, href: gh, display: '@' + prettyUrl(gh).replace(/^github\.com\//i, '') });
  for (const link of contact?.links || []) {
    const known = KNOWN_LINK_ICONS.find(([re]) => re.test(link.url));
    out.push({ key: link.label.toLowerCase(), label: link.label, icon: known ? known[1] : 'link', href: link.url, display: prettyUrl(link.url) });
  }
  return out;
}

export { html, raw, icon, safeUrl, resolveAsset, escapeHtml };
