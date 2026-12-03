// PROJECTS: cards with a thumbnail and links (content/4-projects.md)
// Projects appear in the same order as in the file. The first 8 (two rows) show up front.
// "View more:" at the top of the file adds a "view more" link next to the heading.

import { html, raw, icon, safeUrl, resolveAsset, visibleItems, draftLabel, isDraft, emptyState } from './shared.js';
import { toList, toUrl, toBool } from '../core/parse.js';
import { renderMarkdown } from '../core/markdown.js';
import { linkAttrs, isExternal } from '../core/html.js';
import { formatMonthYear, parseRange, formatRange } from '../core/dates.js';

const SHOW_FIRST = 8;

/** Friendly label for a link, based on where it points. */
function labelForUrl(url) {
  const u = String(url).toLowerCase();
  if (u.includes('github.io')) return 'Website';
  if (u.includes('github.com')) return 'GitHub';
  if (u.includes('gitlab.com')) return 'GitLab';
  if (u.includes('arxiv.org') || u.includes('doi.org') || u.endsWith('.pdf')) return 'Paper';
  if (u.includes('youtube.com') || u.includes('youtu.be') || u.includes('vimeo.com')) return 'Video';
  if (u.includes('colab.research.google.com')) return 'Colab';
  if (u.includes('kaggle.com')) return 'Kaggle';
  if (u.includes('huggingface.co')) return 'Hugging Face';
  if (u.includes('play.google.com')) return 'Play Store';
  if (u.includes('drive.google.com') || u.includes('docs.google.com')) return 'Google Drive';
  return 'Website';
}

/** An icon that fits the project's kind (or its main link), shown when there's no picture. */
function iconFor(kind, mainUrl) {
  const k = String(kind || '').toLowerCase();
  if (/research|paper|thesis|study|experiment/.test(k)) return 'flaskConical';
  if (/\bai\b|machine|learning|model|neural|deep|llm/.test(k)) return 'brainCircuit';
  if (/open.?source|library|package|tool|cli/.test(k)) return 'brandGithub';
  if (/web|site|platform|portfolio/.test(k)) return 'monitor';
  if (/app|mobile|android|ios/.test(k)) return 'smartphone';
  if (/game/.test(k)) return 'gamepad2';
  if (/robot|hardware|iot|arduino|embedded|circuit/.test(k)) return 'cpu';
  if (/data|analysis|analytics|visuali[sz]/.test(k)) return 'chartLine';
  if (/course|class|academic|university|assignment/.test(k)) return 'graduationCap';
  if (/book|blog|writing|article|tutorial/.test(k)) return 'bookOpen';
  if (/github\.com/i.test(mainUrl || '')) return 'brandGithub';
  return 'folderGit2';
}

/** "mar 2024" becomes "Mar 2024"; anything it can't read is shown as typed. */
function prettyDate(value) {
  if (!value) return '';
  const [a, b] = parseRange(value);
  if (a && !a.present && b) return formatRange(a, b);
  if (a && !a.present) return formatMonthYear(a);
  return value;
}

function projectCard(p, i) {
  const f = p.fields;
  const main = f.link ? safeUrl(toUrl(f.link)) : p.links[0] ? safeUrl(p.links[0].url) : '';
  const links = p.links.map((l) => ({ label: l.label, url: safeUrl(l.url) }));
  if (f.link && !links.some((l) => l.url === main)) links.unshift({ label: labelForUrl(main), url: main });

  const tags = toList(f.tags);
  const image = f.image ? safeUrl(resolveAsset(f.image)) : '';
  const badge = f.badge ? (toBool(f.badge) ? 'Featured' : f.badge) : '';
  const meta = [f.kind, prettyDate(f.date)].filter(Boolean).join(' · ');
  const placeholderIcon = icon(iconFor(f.kind, main));

  return html`
    <article class="card project ${isDraft(p) ? 'is-draft' : ''}" data-reveal style="--d:${i % 4}" ${i >= SHOW_FIRST ? raw('data-extra hidden') : ''}>
      ${draftLabel(p)}
      <div class="project-thumb ${image ? '' : 'is-placeholder'}">
        ${badge ? html`<span class="project-badge">${raw(icon('star'))}${badge}</span>` : ''}
        <span class="project-thumb-icon" aria-hidden="true">${raw(placeholderIcon)}</span>
        ${image ? html`<img src="${image}" alt="" loading="lazy" decoding="async" data-thumb>` : ''}
      </div>
      <div class="project-body">
        ${meta ? html`<div class="project-meta">${meta}</div>` : ''}
        <h3 class="project-title">${main ? html`<a href="${main}" ${linkAttrs(main)}>${p.title}</a>` : p.title}</h3>
        ${p.body ? html`<div class="project-desc prose clamp-3" data-clamp>${raw(renderMarkdown(p.body))}</div>` : ''}
        ${tags.length ? html`<ul class="project-tags" aria-label="Built with">${tags.map((t) => html`<li class="tag">${t}</li>`)}</ul>` : ''}
        ${links.length
          ? html`<div class="project-links"><div class="project-links-inner">${links.map(
              (l) => html`<a href="${l.url}" ${linkAttrs(l.url)}>${l.label}${raw(icon(/github\.com/i.test(l.url) ? 'brandGithub' : 'arrowUpRight'))}</a>`
            )}</div></div>`
          : ''}
      </div>
    </article>`;
}

/** The "view more" link next to the Projects heading, shown only when "View more:" has a link. */
function setViewMore(doc) {
  const link = document.querySelector('[data-view-more]');
  if (!link) return;
  const url = doc.fields?.more ? safeUrl(toUrl(doc.fields.more)) : '';
  link.hidden = !url || url === '#';
  if (link.hidden) return;
  link.href = url;
  if (isExternal(url)) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
}

export function renderProjects(el, doc) {
  setViewMore(doc);
  const items = visibleItems(doc.items);
  if (!items.length) {
    el.innerHTML = emptyState('Projects coming soon.', ' Add one in <code>content/4-projects.md</code>.').__html;
    return;
  }

  el.innerHTML = html`
    <div class="projects-grid">${items.map(projectCard)}</div>
    ${items.length > SHOW_FIRST
      ? html`<div class="more-row"><button class="btn" type="button" data-more aria-expanded="false">${raw(icon('layoutGrid'))}<span>Show all ${items.length} projects</span></button></div>`
      : ''}`.__html;

  // A thumbnail that can't load reveals the neutral placeholder underneath.
  el.querySelectorAll('img[data-thumb]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        img.closest('.project-thumb')?.classList.add('is-placeholder');
        img.remove();
      },
      { once: true }
    );
  });

  // "Read more" for descriptions longer than three lines
  el.querySelectorAll('[data-clamp]').forEach((desc) => {
    if (desc.scrollHeight <= desc.clientHeight + 2) {
      desc.classList.remove('clamp-3');
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'read-more';
    btn.textContent = 'Read more';
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const open = desc.classList.toggle('clamp-3') === false;
      btn.textContent = open ? 'Show less' : 'Read more';
      btn.setAttribute('aria-expanded', String(open));
    });
    desc.after(btn);
  });

  const more = el.querySelector('[data-more]');
  more?.addEventListener('click', () => {
    const open = more.getAttribute('aria-expanded') === 'true';
    el.querySelectorAll('[data-extra]').forEach((card) => {
      card.hidden = open;
      if (!open) card.classList.add('is-in');
    });
    more.setAttribute('aria-expanded', String(!open));
    more.querySelector('span').textContent = open ? `Show all ${items.length} projects` : 'Show fewer';
  });
}
