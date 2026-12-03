// Entry point: load the content files, render every section, start the UI.
//
// Everything personal lives in the content/ folder and is read when the page loads:
//   content/0-site.md (optional settings), 1-about.md, 2-skills.md, 3-problem-solving.md,
//   4-projects.md, 5-experience.md, 6-contact.md, the pictures and files next to them,
//   content/cp-stats.json (written daily by .github/workflows/update-cp-stats.yml) and
//   content/map.json (the map's place name and time zone, written by scripts/update-map.mjs).
// The code itself holds no names, links or text about the owner.

import { parseBlocks, SCHEMAS } from './core/parse.js';
import { renderMarkdown, stripMarkdown } from './core/markdown.js';
import { isFileProtocol } from './core/env.js';
import { icon } from './ui/icons.js';
import { initTheme, currentTheme, onThemeChange } from './ui/theme.js';
import { initNav, refreshNav } from './ui/nav.js';
import { observeReveals } from './ui/effects.js';
import { initParticles } from './ui/particles.js';
import { showLastUpdated } from './ui/last-updated.js';
import { startIntro } from './ui/intro.js';
import { applySite } from './ui/site.js';
import { contactLinks, loadError } from './sections/shared.js';
import { renderAbout } from './sections/about.js';
import { renderSkills } from './sections/skills.js';
import { renderProblemSolving } from './sections/problem-solving.js';
import { renderProjects } from './sections/projects.js';
import { renderExperience } from './sections/experience.js';
import { renderContact } from './sections/contact.js';

const FILES = {
  site: ['content/0-site.md', SCHEMAS.site], // optional: nothing breaks if it's missing
  about: ['content/1-about.md', SCHEMAS.about],
  skills: ['content/2-skills.md', SCHEMAS.skills],
  problemSolving: ['content/3-problem-solving.md', SCHEMAS.problemSolving],
  projects: ['content/4-projects.md', SCHEMAS.projects],
  experience: ['content/5-experience.md', SCHEMAS.experience],
  contact: ['content/6-contact.md', SCHEMAS.contact],
};
const STATS_FILE = 'content/cp-stats.json';
const MAP_FILE = 'content/map.json';

document.documentElement.classList.add('js');

// Fill in the little icons that live in index.html
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
document.querySelectorAll('[data-bind="year"]').forEach((el) => (el.textContent = new Date().getFullYear()));

const introContentReady = startIntro();
initTheme();
initNav();
observeReveals();
initParticles(document.querySelector('[data-particles]'), { isDark: () => currentTheme() === 'dark', onThemeChange });

if (isFileProtocol) showPreviewHelp();

// `no-cache` = always check for a newer version, so edits show up right away.
let newestFile = null; // the most recently changed content file (for "Last updated")
async function loadText(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const modified = new Date(res.headers.get('last-modified') || '');
  if (!Number.isNaN(modified.getTime()) && (!newestFile || modified > newestFile)) newestFile = modified;
  return res.text();
}
async function loadJson(path) {
  try {
    const res = await fetch(path, { cache: 'no-cache' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const slot = (name) => document.querySelector(`[data-slot="${name}"]`);

function setHeading(prefix, doc, fallback) {
  const title = document.querySelector(`[data-bind="${prefix}-title"]`);
  const sub = document.querySelector(`[data-bind="${prefix}-sub"]`);
  if (title) title.textContent = doc?.title || fallback;
  if (sub) sub.innerHTML = doc?.body ? renderMarkdown(doc.body) : '';
}

function safely(name, fn) {
  try {
    fn();
  } catch (err) {
    const el = slot(name);
    if (el) el.innerHTML = loadError(`this section`, err).__html;
  }
}

async function main() {
  const keys = Object.keys(FILES);
  // all at once, so the page (and the intro's opening) doesn't wait for a second round
  const [results, [stats, savedMap]] = await Promise.all([
    Promise.allSettled(keys.map((k) => loadText(FILES[k][0]))),
    Promise.all([loadJson(STATS_FILE), loadJson(MAP_FILE)]),
  ]);

  const docs = {};
  const errors = {};
  results.forEach((r, i) => {
    const key = keys[i];
    if (r.status === 'fulfilled') docs[key] = parseBlocks(r.value, FILES[key][1]);
    else errors[key] = r.reason;
  });
  const empty = { title: null, fields: {}, links: [], body: '', items: [] };
  const contact = docs.contact || empty;

  safely('site', () => applySite(docs.site, docs.about));

  safely('about', () => {
    if (errors.about) slot('about').innerHTML = loadError('content/1-about.md', errors.about).__html;
    else renderAbout(slot('about'), { about: docs.about, contact, savedMap });
  });

  safely('skills', () => {
    setHeading('skills', docs.skills, 'Skills');
    if (errors.skills) slot('skills').innerHTML = loadError('content/2-skills.md', errors.skills).__html;
    else renderSkills(slot('skills'), docs.skills);
  });

  safely('problem-solving', () => {
    setHeading('ps', docs.problemSolving, 'Problem Solving');
    if (errors.problemSolving) slot('problem-solving').innerHTML = loadError('content/3-problem-solving.md', errors.problemSolving).__html;
    else renderProblemSolving(slot('problem-solving'), docs.problemSolving, stats);
  });

  safely('projects', () => {
    setHeading('projects', docs.projects, 'Projects');
    if (errors.projects) slot('projects').innerHTML = loadError('content/4-projects.md', errors.projects).__html;
    else renderProjects(slot('projects'), docs.projects);
  });

  safely('experience', () => {
    setHeading('experience', docs.experience, 'Experience');
    if (errors.experience) slot('experience').innerHTML = loadError('content/5-experience.md', errors.experience).__html;
    else renderExperience(slot('experience'), docs.experience);
  });

  safely('contact', () => {
    if (errors.contact) slot('contact').innerHTML = loadError('content/6-contact.md', errors.contact).__html;
    else renderContact(slot('contact'), contact, docs.about);
  });

  addStructuredData(docs.about, contact);
  observeReveals();
  refreshNav();
  showLastUpdated(document.querySelector('[data-last-updated]'), newestFile);
  introContentReady();

  // A refresh always starts at the top. Otherwise, opened with a link like .../#projects?
  // Jump there now that the content exists.
  if (startAtTop) settleTop();
  else if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }
}

// On a refresh the browser may still jump to the section you were last on, even after the
// address is cleaned up (index.html does that), so put the page back at the top until the
// visitor starts scrolling themselves.
const startAtTop = document.documentElement.hasAttribute('data-start-top');
let visitorMoved = false;
function toTop() {
  if (!visitorMoved && window.scrollY !== 0) window.scrollTo({ top: 0, behavior: 'instant' });
}
function settleTop() {
  toTop();
  requestAnimationFrame(() => requestAnimationFrame(toTop));
  setTimeout(toTop, 300);
}
if (startAtTop) {
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    window.addEventListener(type, () => (visitorMoved = true), { once: true, passive: true });
  }
  window.addEventListener('load', settleTop, { once: true });
}

/** Helps Google show your name, photo and profiles in search results. */
function addStructuredData(about, contact) {
  if (!about?.fields?.name) return;
  const sameAs = contactLinks(contact)
    .filter((l) => /^https?:/.test(l.href))
    .map((l) => l.href);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: about.fields.name,
    url: location.origin + location.pathname,
    description: stripMarkdown(about.body || '').split(/(?<=\.)\s/)[0] || '',
    sameAs,
  };
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

function showPreviewHelp() {
  const box = document.createElement('div');
  box.className = 'preview-banner';
  box.innerHTML = `<strong>Almost there!</strong> Browsers can't load the content files when you double-click
    <code>index.html</code>. Preview it with a tiny local server instead: open a terminal in this folder and run
    <code>node scripts/preview.mjs</code>, then visit <code>http://localhost:8000</code>.
    (See "Seeing your changes" in content/README.md.)`;
  document.body.appendChild(box);
}

main();
