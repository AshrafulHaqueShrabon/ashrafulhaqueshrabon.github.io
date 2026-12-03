// Tiny, dependency-free helpers for building HTML safely.
//
//   html`<p>${userText}</p>`   -> userText is escaped automatically
//   html`<div>${raw(trusted)}</div>` -> trusted HTML is inserted as-is
//
// Everything a visitor sees comes from the files in /content, so every value
// is escaped unless a renderer explicitly marks it as raw (e.g. Markdown that
// was already escaped by core/markdown.js).

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

export function raw(value) {
  return { __html: value == null ? '' : String(value) };
}

function renderValue(value) {
  if (value == null || value === false || value === true) return '';
  if (Array.isArray(value)) return value.map(renderValue).join('');
  if (typeof value === 'object' && '__html' in value) return value.__html;
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += renderValue(values[i]) + strings[i + 1];
  return raw(out);
}

/**
 * Only allow safe link targets: http(s), mailto, tel, in-page anchors and
 * relative paths. Anything else (e.g. `javascript:`) becomes "#".
 */
export function safeUrl(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^www\./i.test(value)) return `https://${value}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return '#'; // any other scheme
  return value; // relative path or #anchor
}

/** True when a link points to another website (opens in a new tab). */
export function isExternal(url) {
  const origin = typeof location !== 'undefined' ? location.origin : '';
  return /^https?:\/\//i.test(url || '') && !(origin && String(url).startsWith(origin));
}

/** Attributes for an <a> that opens external links in a new tab. */
export function linkAttrs(url) {
  return isExternal(url) ? raw(' target="_blank" rel="noopener noreferrer"') : raw('');
}

/**
 * Resolve a file name written in a content file.
 *   "photo.jpg"                -> "content/images/photo.jpg"
 *   "content/images/photo.jpg" -> unchanged
 *   "https://..."                -> unchanged
 */
export function resolveAsset(value, folder = 'images') {
  const v = String(value || '').trim().replace(/^<|>$/g, '');
  if (!v) return '';
  if (/^(https?:|data:)/i.test(v) || v.startsWith('/') || v.startsWith('./') || v.startsWith('../')) return v;
  if (v.includes('/')) return v; // already a path inside the repo
  return `content/${folder}/${v}`;
}

/** Stable small hash -> used to pick a colour for monogram placeholders. */
export function hashString(str) {
  let h = 2166136261;
  for (const ch of String(str)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** "Machine Learning" -> "ML", "Ada Byron Lovelace" -> "AL", "Python" -> "Py" */
export function initials(name, max = 2) {
  const words = String(name || '').replace(/[^\p{L}\p{N}+#\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, max).replace(/^./, (c) => c.toUpperCase());
  // first and last word, like a monogram
  return [words[0], words[words.length - 1]].slice(0, max).map((w) => w[0].toUpperCase()).join('');
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatNumber(n) {
  const num = Number(n);
  return Number.isFinite(num) ? num.toLocaleString('en-US') : String(n ?? '');
}
