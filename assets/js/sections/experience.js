// EXPERIENCE: a timeline (content/5-experience.md)
//
// A line runs down the left with each organization's logo on it. Under the
// organization come its roles, each with its dates on the right.
// Order is automatic: ongoing ("Present") first, then newest first; entries
// with exactly the same dates are sorted A to Z. Consecutive roles at the same
// organization share one logo on the line.

import { html, raw, icon, safeUrl, resolveAsset, visibleItems, isDraft, draftLabel, logoTile, wireImageFallbacks, emptyState } from './shared.js';
import { toUrl } from '../core/parse.js';
import { renderMarkdown } from '../core/markdown.js';
import { linkAttrs } from '../core/html.js';
import { resolveDates, compareExperience, formatRange } from '../core/dates.js';
import { isLocalPreview } from '../core/env.js';

const orgKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function toEntry(item) {
  const f = item.fields;
  const { start, end } = resolveDates(f);
  if (isLocalPreview && (f.from || f.date) && !start) {
    console.warn(`[portfolio] Experience "${item.title}": couldn't read the date "${f.from || f.date}". Try "Jan 2024".`);
  }
  return {
    item,
    title: item.title,
    organization: f.organization || '',
    type: f.type || '',
    start,
    end,
    logo: f.logo ? safeUrl(resolveAsset(f.logo)) : '',
    link: f.link ? safeUrl(toUrl(f.link)) : '',
    body: item.body,
    links: item.links,
    draft: isDraft(item),
  };
}

function roleHtml(e, showTitle, showDraftTag) {
  const title = [e.title, e.type ? `(${e.type})` : ''].filter(Boolean).join(' ');
  const range = formatRange(e.start, e.end);
  return html`
    <li class="tl-role">
      <div class="tl-role-head">
        ${showTitle ? html`<p class="tl-role-title">${title}${showDraftTag ? html` <span class="tag">Draft</span>` : ''}</p>` : html`<span></span>`}
        ${range ? html`<time class="tl-date">${range}</time>` : ''}
      </div>
      ${e.body ? html`<div class="tl-desc prose">${raw(renderMarkdown(e.body))}</div>` : ''}
      ${e.links.length
        ? html`<div class="tl-links">${e.links.map(
            (l) => html`<a href="${safeUrl(l.url)}" ${linkAttrs(l.url)}>${raw(icon('globe'))}${l.label}</a>`
          )}</div>`
        : ''}
    </li>`;
}

function itemHtml(entries, i) {
  const first = entries[0];
  const org = first.organization;
  const logo = entries.find((e) => e.logo)?.logo || '';
  const link = entries.find((e) => e.link)?.link || '';
  const allDraft = entries.every((e) => e.draft);
  const name = org || first.title;
  const tile = logoTile({ src: logo, name, className: 'tl-logo' });
  // With no organization, the role title is the heading and isn't repeated below it.
  const showTitle = Boolean(org);

  return html`
    <li class="tl-item ${allDraft ? 'is-draft' : ''}" data-reveal style="--d:${Math.min(i, 3)}">
      ${link ? html`<a class="tl-logo-link" href="${link}" ${linkAttrs(link)} tabindex="-1" aria-hidden="true">${tile}</a>` : tile}
      <div class="tl-body">
        <h3 class="tl-org">${link && org ? html`<a href="${link}" ${linkAttrs(link)}>${name}</a>` : name}${allDraft ? draftLabel(first.item) : ''}</h3>
        <ol class="tl-roles">${entries.map((e) => roleHtml(e, showTitle, e.draft && !allDraft))}</ol>
      </div>
    </li>`;
}

export function renderExperience(el, doc) {
  const entries = visibleItems(doc.items).map(toEntry);
  if (!entries.length) {
    el.innerHTML = emptyState('Experience coming soon.', ' Add your first role in <code>content/5-experience.md</code>.').__html;
    return;
  }

  entries.sort((a, b) => compareExperience(a, b));

  // Consecutive roles at the same organization share one place on the timeline
  const groups = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && e.organization && orgKey(last[0].organization) === orgKey(e.organization)) last.push(e);
    else groups.push([e]);
  }

  el.innerHTML = html`<div class="card tl"><ol class="tl-list">${groups.map((g, i) => itemHtml(g, i))}</ol></div>`.__html;
  wireImageFallbacks(el);
}
