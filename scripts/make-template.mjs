#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Make a clean copy of this portfolio that anyone can use as their own:
//      node scripts/make-template.mjs                 (makes ../portfolio-template)
//      node scripts/make-template.mjs some/folder     (or choose the folder)
//
//  The copy gets all the code, but none of your content: its content/ folder has the
//  same instructions with blank starter text (Your Name, an example project...), and no
//  pictures, no CV and no stats. Afterwards it searches every file of the copy for your
//  name, email, links and handles, and tells you if it finds any.
//
//  Put the copy in a NEW GitHub repository, so its history starts clean. Never share
//  this repository itself: its history keeps every version of your details.
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseBlocks, SCHEMAS, findCardBlock } from '../assets/js/core/parse.js';
import { updatePreview } from './update-preview.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '..', 'portfolio-template'));

// Never copied: git history, your content, editor and system clutter
const SKIP = new Set(['.git', 'content', 'node_modules', '.claude', '.vscode', '.idea', '.DS_Store', 'Thumbs.db', 'desktop.ini']);
const SKIP_FILE = /(\.log|^\.env(\..*)?)$/;
const TEXT = /\.(md|html|js|mjs|css|json|ya?ml|svg|txt)$|^\.[a-z]+$/i;

// Starter text for each content file, placed under that file's own instructions
const STARTER = {
  '0-site.md': `Title:
Description:
Icon:
`,
  '1-about.md': `Name: Your Name
Greeting: Hi, I'm Your Name
Photo: profile.jpg
CV: cv.pdf
Map:
Place:
Map zoom:

---

Write a few sentences about yourself here: what you study or work on, what you care about, and what you are doing now. *Italic* and [links](https://example.com) work.
`,
  '2-skills.md': `# Skills

## Languages
- Python
- JavaScript
- C++

## Tools & Platforms
- Git
- GitHub
- VS Code
- Linux

## Fields & Interests
- Machine Learning
- Web Development
`,
  '3-problem-solving.md': `# Problem Solving

## Codeforces
Handle:

## CodeChef
Handle:

## AtCoder
Handle:

## LeetCode
Handle:

## HackerRank
Handle:

## Beecrowd
<!-- Handle is the number at the end of your profile link. For judge.beecrowd.com/en/profile/123456 it is 123456. -->
Handle:
Solved:

## CSES
<!-- Handle is the number at the end of your profile link. For cses.fi/user/123456 it is 123456. -->
Handle:
Solved:

## VJudge
Handle:
`,
  '4-projects.md': `# Projects
View more:

## Example project
Draft: yes
Kind: Research
Link: https://github.com/
Tags: Python, Machine Learning
Date: Mar 2025

An example showing how a project looks. Because it says \`Draft: yes\`, it only appears on your computer, never on the live site. Replace the text, add a thumbnail, and delete the Draft line to publish it.
`,
  '5-experience.md': `# Experience

## Undergraduate Research Assistant
Draft: yes
Organization: Example AI Lab
Type: Part-time
From: Jan 2025
To: Present

- Example entry: replace it with your real experience.
- Training and evaluating models for an applied research problem.

## Teaching Assistant
Draft: yes
Organization: Example University
Type: Part-time
From: Sep 2024
To: Dec 2024

- Helped students with labs and assignments in an introductory programming course.

## Software Engineering Intern
Draft: yes
Organization: Example Startup
Type: Internship
Date: Jun 2024 - Aug 2024

- Built small features end to end and learned how real software gets shipped.
`,
  '6-contact.md': `# Contact
I'm always happy to connect. Whether you have a project to discuss, an opportunity to share, or just want to exchange ideas, get in touch.

Email: you@example.com
LinkedIn: https://www.linkedin.com/
GitHub: https://github.com/

## Business card
PDF: business-card.pdf
Name: Your Name
Title: Your field or role
Organization: Your university or company
Website:

A short line for the back of the card.
`,
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ---------- 1. where to put the copy ----------

if (OUT === ROOT || OUT.startsWith(ROOT + path.sep)) fail('Choose a folder outside this project, for example ../portfolio-template');
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) {
  fail(`${OUT} already exists and isn't empty.\nDelete it first, or choose another folder:   node scripts/make-template.mjs ../another-folder`);
}

// ---------- 2. copy the code ----------

let copied = 0;
function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || SKIP_FILE.test(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dest);
    else if (entry.isFile()) {
      fs.copyFileSync(src, dest);
      copied++;
    }
  }
}
copyTree(ROOT, OUT);

// ---------- 3. starter content: your instructions, blank details ----------

const readContent = (name) => {
  try {
    return fs.readFileSync(path.join(ROOT, 'content', name), 'utf8');
  } catch {
    return '';
  }
};
const instructions = (text) => (text.replace(/^\uFEFF/, '').match(/^\s*<!--[\s\S]*?-->/) || [''])[0].trim();

const content = path.join(OUT, 'content');
for (const dir of ['images', 'files']) fs.mkdirSync(path.join(content, dir), { recursive: true });
for (const [name, starter] of Object.entries(STARTER)) {
  const header = instructions(readContent(name));
  fs.writeFileSync(path.join(content, name), `${header ? `${header}\n\n` : ''}${starter}`);
}
for (const guide of ['README.md', 'images/README.md', 'files/README.md']) {
  const text = readContent(guide);
  if (text) fs.writeFileSync(path.join(content, guide), text);
}
fs.writeFileSync(path.join(content, 'cp-stats.json'), `${JSON.stringify({ updatedAt: null, judges: {} }, null, 2)}\n`);
// The link-preview lines at the top of index.html: from the starter content, with no web address
updatePreview(OUT, { address: '' });

// ---------- 4. make sure nothing of yours came along ----------

function yourDetails() {
  const words = new Set();
  const add = (value) => {
    const v = String(value || '').trim();
    if (v.length >= 4 && !/example|your name|^you$/i.test(v)) words.add(v);
  };
  const doc = (name, schema) => parseBlocks(readContent(name), schema);
  const site = doc('0-site.md', SCHEMAS.site);
  const about = doc('1-about.md', SCHEMAS.about);
  const contact = doc('6-contact.md', SCHEMAS.contact);
  const ps = doc('3-problem-solving.md', SCHEMAS.problemSolving);

  add(site.fields.title);
  add(about.fields.name);
  add(about.fields.place);
  add(about.fields.map);
  try {
    const saved = JSON.parse(readContent('map.json'));
    add(saved.source);
    add(saved.place);
    for (const part of String(saved.place || '').split(',')) add(part);
  } catch {
    /* no map */
  }
  for (const part of String(about.fields.name || '').split(/\s+/)) add(part);
  add((String(about.fields.greeting || '').match(/\bI(?:['\u2019]|\s+a)?m\s+([^\s.!,*_]+)/i) || [])[1]);
  const email = String(contact.fields.email || '').replace(/^mailto:/i, '');
  if (!/@example\.(com|org)$/i.test(email)) add(email);
  for (const key of ['linkedin', 'github']) add(String(contact.fields[key] || '').replace(/\/+$/, '').split('/').pop().replace(/^@/, ''));
  for (const link of contact.links) add(link.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, ''));
  for (const key of ['name', 'organization', 'website']) add(findCardBlock(contact)?.fields[key]);
  for (const item of ps.items) add(item.fields.handle);
  const git = (...args) => {
    try {
      return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return '';
    }
  };
  add((git('config', '--get', 'remote.origin.url').match(/github\.com[:/]([^/]+)\//i) || [])[1]);
  add(git('config', 'user.name'));
  return [...words];
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const needles = yourDetails().map((w) => ({ w, re: new RegExp(`(^|[^A-Za-z0-9])${escape(w)}($|[^A-Za-z0-9])`, 'i') }));
const found = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(full);
    else if (TEXT.test(entry.name)) {
      fs.readFileSync(full, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          for (const { w, re } of needles) if (re.test(line)) found.push(`  ${path.relative(OUT, full)}:${i + 1}  contains "${w}"`);
        });
    }
  }
}
scan(OUT);

console.log(`\nTemplate made in ${OUT}`);
console.log(`  ${copied} code files copied, plus starter content (no pictures, no CV, no stats).`);
if (found.length) {
  console.log(`\nWait: the copy still contains some of your details. Remove them before sharing:\n${found.slice(0, 40).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`  Checked every file for ${needles.length} of your details (name, email, links, handles): none found.`);
  console.log(`
Next:
  1. Create a NEW repository on GitHub (for example "portfolio-template").
  2. Put this folder in it with GitHub Desktop (File > Add local repository, choose the folder,
     create a repository there, then Publish repository) or with git:
       cd "${OUT}"
       git init -b main && git add . && git commit -m "Portfolio template"
       git remote add origin https://github.com/<your-account>/portfolio-template.git
       git push -u origin main
  3. On GitHub, open the new repository's Settings and tick "Template repository",
     so others can press "Use this template".
Never share this repository itself: its history keeps every version of your details.`);
}
