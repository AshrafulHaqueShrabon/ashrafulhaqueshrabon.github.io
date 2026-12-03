#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Link previews: copies your name, description and photo into the top of index.html
//  (between the "preview:start" and "preview:end" lines), so LinkedIn, WhatsApp, Messenger,
//  Discord and Google show them when someone shares your link.
//
//  Everything comes from content/0-site.md and content/1-about.md. A GitHub robot runs this
//  after every change to those (.github/workflows/update-preview.yml), so you never need to.
//  To run it yourself:   node scripts/update-preview.mjs
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseBlocks, SCHEMAS } from '../assets/js/core/parse.js';
import { siteInfo } from '../assets/js/core/site-info.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BLOCK = /<!-- preview:start -->[\s\S]*?<!-- preview:end -->/;
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The site's web address: your own domain (a CNAME file), or https://<account>.github.io/<repository>/ */
export function siteAddress(root) {
  try {
    const domain = fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim();
    if (domain) return `https://${domain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}/`;
  } catch {
    /* no custom domain */
  }
  let repo = process.env.GITHUB_REPOSITORY || ''; // set when the GitHub robot runs this
  if (!repo) {
    try {
      const remote = execFileSync('git', ['config', '--get', 'remote.origin.url'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      repo = (remote.match(/github\.com[:/]([^/]+\/[^/\s]+?)(?:\.git)?\s*$/i) || [])[1] || '';
    } catch {
      /* not a git folder */
    }
  }
  const [owner, name] = repo.split('/');
  if (!owner || !name) return '';
  const host = `${owner.toLowerCase()}.github.io`;
  return name.toLowerCase() === host ? `https://${host}/` : `https://${host}/${name}/`;
}

/**
 * Rewrite the preview block of <root>/index.html from <root>/content.
 * Pass { address: '' } to leave the web address (and so the photo) out.
 */
export function updatePreview(root = ROOT, { address = siteAddress(root) } = {}) {
  const read = (name) => {
    try {
      return fs.readFileSync(path.join(root, 'content', name), 'utf8');
    } catch {
      return '';
    }
  };
  const info = siteInfo(parseBlocks(read('0-site.md'), SCHEMAS.site), parseBlocks(read('1-about.md'), SCHEMAS.about));

  let image = '';
  if (/^https?:\/\//i.test(info.photo)) image = info.photo;
  else if (info.photo && address && fs.existsSync(path.join(root, 'content/images', info.photo))) {
    image = `${address}content/images/${encodeURIComponent(info.photo)}`;
  }

  const lines = [
    '<!-- preview:start -->',
    `<title>${attr(info.title || 'Portfolio')}</title>`,
    info.description && `<meta name="description" content="${attr(info.description)}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${attr(info.title || 'Portfolio')}">`,
    info.description && `<meta property="og:description" content="${attr(info.description)}">`,
    address && `<meta property="og:url" content="${attr(address)}">`,
    image && `<meta property="og:image" content="${attr(image)}">`,
    image && `<meta property="og:image:alt" content="${attr(`Photo of ${info.name || info.title}`)}">`,
    `<meta name="twitter:card" content="summary">`,
    '<!-- preview:end -->',
  ].filter(Boolean);

  const file = path.join(root, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  if (!BLOCK.test(html)) throw new Error('index.html has no "preview:start" ... "preview:end" lines.');
  const indent = (html.match(/^([ \t]*)<!-- preview:start -->/m) || [])[1] ?? '  ';
  const next = html.replace(BLOCK, () => lines.join(`\n${indent}`)); // a function, so a "$" in your text stays as typed
  const changed = next !== html;
  if (changed) fs.writeFileSync(file, next);
  return { changed, info, address, image };
}

// Run directly (not imported by another script)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { changed, info, address, image } = updatePreview();
  console.log(`Link preview: "${info.title || 'Portfolio'}"`);
  console.log(`  description: ${info.description || '(none yet: write your About text)'}`);
  console.log(`  address:     ${address || '(unknown)'}`);
  console.log(`  photo:       ${image || '(none yet: add Photo: in content/1-about.md and upload it)'}`);
  console.log(changed ? 'index.html updated.' : 'index.html was already up to date.');
}
