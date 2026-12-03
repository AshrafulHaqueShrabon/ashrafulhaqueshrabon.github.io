// CONTACT: Card, Email, LinkedIn, GitHub (content/6-contact.md).
// Buttons side by side. Card shows the 3D business card (ui/business-card.js); Email opens up to
// offer Send and Copy; LinkedIn and GitHub (and any extra links) simply open the profile.
// The addresses are never shown as text.

import { html, raw, icon, contactLinks, isDraft, resolveAsset, safeUrl } from './shared.js';
import { renderMarkdown, renderInline, stripMarkdown } from '../core/markdown.js';
import { linkAttrs } from '../core/html.js';
import { isLocalPreview } from '../core/env.js';
import { findCardBlock } from '../core/parse.js';
import { copyText, toast } from '../ui/effects.js';
import { openBusinessCard, preparePdf } from '../ui/business-card.js';

const PDF_WAIT_MS = 8000; // longest wait for the card PDF before showing the simple card instead

/** The "## Business card" block of 6-contact.md, or null when there isn't one (then there's no Card button). */
function businessCard(doc, about) {
  if (!doc || (isDraft(doc) && !isLocalPreview)) return null;
  const f = doc.fields;
  // No Website line? Use this site's own address.
  const site = f.website || location.origin + location.pathname.replace(/index\.html$/, '');
  const tagline = (doc.body || '').replace(/\s*\n\s*/g, ' ').trim();
  return {
    pdf: f.pdf ? safeUrl(resolveAsset(f.pdf, 'files')) : '',
    name: f.name || about?.fields?.name || '',
    title: f.title || '',
    organization: f.organization || '',
    tagline: tagline ? renderInline(tagline) : '',
    taglineText: tagline ? stripMarkdown(tagline) : '',
    site: site.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, ''),
    front: resolveAsset(f.front),
    back: resolveAsset(f.back),
  };
}

const cardButton = () => html`
  <li class="cl">
    <button class="cl-toggle" type="button" aria-haspopup="dialog" data-card-open>
      ${raw(icon('idCard'))}<span class="cl-name">Card</span>
    </button>
  </li>`;

function itemHtml(l, i) {
  if (l.key === 'email') {
    return html`
      <li class="cl" data-cl>
        <button class="cl-toggle" type="button" aria-expanded="false" aria-controls="contact-actions-${i}">
          ${raw(icon(l.icon))}<span class="cl-name">${l.label}</span>
        </button>
        <span class="cl-actions" id="contact-actions-${i}">
          <a class="cl-action" href="${l.href}">${raw(icon('send'))}<span>Send</span></a>
          <button class="cl-action" type="button" data-copy="${l.value}">${raw(icon('copy'))}<span>Copy</span></button>
        </span>
      </li>`;
  }
  return html`
    <li class="cl">
      <a class="cl-toggle" href="${l.href}" ${linkAttrs(l.href)}>${raw(icon(l.icon))}<span class="cl-name">${l.label}</span></a>
    </li>`;
}

export function renderContact(el, doc, about) {
  const links = contactLinks(doc);
  const card = businessCard(findCardBlock(doc), about);
  const title = doc.title || 'Contact';

  el.innerHTML = html`
    <div class="contact-intro" data-reveal>
      <h2 class="section-title" id="contact-title">${title}</h2>
      ${doc.body ? html`<div class="section-sub prose">${raw(renderMarkdown(doc.body))}</div>` : ''}
    </div>
    ${links.length || card
      ? html`<ul class="contact-links" data-reveal style="--d:1" data-contact-links>
          ${card ? cardButton() : ''}${links.map(itemHtml)}
        </ul>`
      : ''}`.__html;

  const list = el.querySelector('[data-contact-links]');
  if (!list) return;
  const items = [...list.querySelectorAll('[data-cl]')];

  const cardBtn = list.querySelector('[data-card-open]');
  if (cardBtn) {
    // Start reading the card PDF as soon as someone points at or touches the button,
    // so it's usually ready by the time they click.
    const warmUp = () => card.pdf && preparePdf(card.pdf);
    for (const type of ['pointerenter', 'pointerdown', 'focus']) cardBtn.addEventListener(type, warmUp, { passive: true });
    cardBtn.addEventListener('click', async () => {
      setOpen(null);
      if (card.pdf && !card.pages) {
        cardBtn.classList.add('is-busy');
        cardBtn.setAttribute('aria-busy', 'true');
        const late = new Promise((done) => setTimeout(() => done(undefined), PDF_WAIT_MS));
        const pages = await Promise.race([preparePdf(card.pdf), late]);
        cardBtn.classList.remove('is-busy');
        cardBtn.removeAttribute('aria-busy');
        if (pages !== undefined) card.pages = pages; // null: no PDF, so the simple card is drawn
      }
      openBusinessCard(card, cardBtn);
    });
  }

  const setOpen = (item) => {
    for (const it of items) {
      const open = it === item;
      it.classList.toggle('is-open', open);
      it.querySelector('.cl-toggle').setAttribute('aria-expanded', String(open));
    }
    list.classList.toggle('has-open', Boolean(item));
  };

  for (const item of items) {
    item.querySelector('.cl-toggle').addEventListener('click', () => setOpen(item.classList.contains('is-open') ? null : item));
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !list.classList.contains('has-open')) return;
    const open = list.querySelector('.cl.is-open .cl-toggle');
    setOpen(null);
    open?.focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (list.classList.contains('has-open') && !e.target.closest('[data-contact-links]')) setOpen(null);
  });

  list.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await copyText(btn.dataset.copy);
      toast(ok ? 'Email address copied' : 'Copy failed. Use Send instead.');
      if (!ok) return;
      btn.classList.add('is-done');
      btn.innerHTML = `${icon('check')}<span>Copied</span>`;
      setTimeout(() => {
        btn.classList.remove('is-done');
        btn.innerHTML = `${icon('copy')}<span>Copy</span>`;
      }, 1800);
    });
  });
}
