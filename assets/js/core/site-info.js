// The site-wide details: browser-tab title, the description for search engines and link
// previews, the photo for link previews, and the tab icon. They come from content/0-site.md
// (every line optional) and content/1-about.md.
//
// No DOM code here, so the page (ui/site.js) and the link-preview script
// (scripts/update-preview.mjs) work them out the same way.

import { stripMarkdown } from './markdown.js';

/** The name the greeting uses ("Hi, I'm Sam" gives "Sam"), otherwise the first word of the full name. */
export function callName(about) {
  const greeting = stripMarkdown(about?.fields?.greeting || '').trim();
  const match = greeting.match(/\bI(?:['\u2019]|\s+a)?m\s+([^\s.!,]+)/i);
  if (match) return match[1];
  return (about?.fields?.name || '').trim().split(/\s+/)[0] || '';
}

/** The first sentence of the About text (at most about 160 characters, as Google shows). */
export function firstSentence(body) {
  const text = stripMarkdown(body || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const sentence = text.split(/(?<=[.!?])\s/)[0];
  if (sentence.length <= 160) return sentence;
  return `${sentence.slice(0, 157).replace(/\s+\S*$/, '')}...`;
}

export function siteInfo(site, about) {
  const s = site?.fields || {};
  const name = (about?.fields?.name || '').trim();
  return {
    name,
    title: (s.title || name).trim(),
    description: (s.description || firstSentence(about?.body)).trim(),
    photo: (about?.fields?.photo || '').trim(),
    icon: (s.icon || '').trim(),
    initial: callName(about).charAt(0).toUpperCase(),
  };
}
