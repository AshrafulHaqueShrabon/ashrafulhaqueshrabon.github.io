// ABOUT: the first screen (content/1-about.md). The map of where you're based (ui/map.js),
// a small round photo, the greeting, your About text, and four boxes of the same size:
// Download CV, Email, LinkedIn, GitHub.

import { html, raw, icon, safeUrl, resolveAsset, contactLinks, escapeHtml } from './shared.js';
import { renderMarkdown, renderInline } from '../core/markdown.js';
import { initials, linkAttrs } from '../core/html.js';
import { isLocalPreview } from '../core/env.js';
import { mapSettings, mapHtml, initMap } from '../ui/map.js';

function cvButton(fields, name) {
  if (!fields.cv) return '';
  const href = safeUrl(resolveAsset(fields.cv, 'files'));
  const isFile = !/^https?:/i.test(href);
  const label = fields['cv label'] || (isFile ? 'Download CV' : 'View CV');
  const fileName = `${(name || 'CV').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_')}_CV.pdf`;
  return html`<a class="btn about-btn" data-cv href="${href}" ${isFile ? raw(`download="${fileName}"`) : linkAttrs(href)}>${raw(
    icon('fileUser')
  )}<span>${label}</span></a>`;
}

/** Keep the four boxes the same size even when one of them is missing. */
function setCount(row) {
  row?.style.setProperty('--count', String(row.children.length || 1));
}

export function renderAbout(el, { about, contact, savedMap }) {
  const f = about.fields;
  const map = mapSettings(about, savedMap);
  const name = f.name || 'Your Name';
  const greeting = f.greeting || `Hi, I'm ${name}`;
  const photo = f.photo ? safeUrl(resolveAsset(f.photo)) : '';
  const mono = initials(name, 2);

  const socials = contactLinks(contact)
    .filter((l) => ['email', 'linkedin', 'github'].includes(l.key))
    .map((l) => html`<a class="btn about-btn" href="${l.href}" ${linkAttrs(l.href)}>${raw(icon(l.icon))}<span>${l.label}</span></a>`);

  el.innerHTML = html`
    ${map ? raw(mapHtml(map)) : ''}
    <div class="about-avatar" data-reveal>
      <span class="avatar-orbit" aria-hidden="true"></span>
      <div class="avatar-frame">
        ${photo
          ? html`<img src="${photo}" alt="Photo of ${name}" width="320" height="320" fetchpriority="high" data-avatar>`
          : html`<span class="avatar-initials" role="img" aria-label="${name}">${mono}</span>`}
      </div>
    </div>
    <h1 class="about-title" data-reveal style="--d:1">${raw(renderInline(greeting))}</h1>
    ${about.body ? html`<div class="about-bio" data-reveal style="--d:2">${raw(renderMarkdown(about.body))}</div>` : ''}
    <div class="about-actions" data-reveal style="--d:3" data-actions>${cvButton(f, name)}${socials}</div>`.__html;

  initMap(el.querySelector('[data-map]'), map);

  const actions = el.querySelector('[data-actions]');
  setCount(actions);
  if (actions && !actions.children.length) actions.remove();

  // Photo missing? Show initials instead of a broken image.
  const img = el.querySelector('[data-avatar]');
  img?.addEventListener(
    'error',
    () => {
      img.outerHTML = `<span class="avatar-initials" role="img" aria-label="${escapeHtml(name)}">${escapeHtml(mono)}</span>`;
      if (isLocalPreview) console.warn(`[portfolio] Photo "${f.photo}" not found. Put it in content/images/`);
    },
    { once: true }
  );

  // CV not uploaded yet? Hide the box on the live site (and warn on your computer).
  const cv = el.querySelector('[data-cv]');
  const cvHref = cv?.getAttribute('href');
  if (cv && cvHref && !/^https?:/i.test(cvHref)) {
    fetch(cvHref, { method: 'HEAD', cache: 'no-cache' })
      .then((res) => {
        if (res.ok) return;
        if (isLocalPreview) {
          cv.title = `${f.cv} not found. Upload it to content/files/`;
          cv.style.opacity = '0.55';
          console.warn(`[portfolio] CV "${f.cv}" not found. Upload it to content/files/`);
        } else {
          cv.remove();
          setCount(actions);
        }
      })
      .catch(() => {});
  }
}
