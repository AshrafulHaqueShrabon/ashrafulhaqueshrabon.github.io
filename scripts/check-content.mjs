#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Content checker, finds common mistakes in the files in /content
// -----------------------------------------------------------------------------
//  Run it on your computer:   node scripts/check-content.mjs
//  It also runs on GitHub every time you change something in /content
//  (.github/workflows/check-content.yml) and tells you what to fix.
//
//  ✗ error   = something visitors will see broken (missing image, unreadable date),
//              or something private you probably didn't mean to publish
//              (a photo that still holds the GPS location where it was taken)
//  ⚠ warning = probably not what you meant (placeholder email, unknown judge...)
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBlocks, SCHEMAS, parseSkillList, toBool, findCardBlock, looksLikeUrl } from '../assets/js/core/parse.js';
import { parseMonthYear, parseRange, resolveDates, monthIndex } from '../assets/js/core/dates.js';
import { resolveJudgeId, JUDGES } from '../assets/js/data/judges.js';
import { readMapLine, isTimeZone } from '../assets/js/core/geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inCI = !!process.env.GITHUB_ACTIONS;
const problems = [];

function report(level, file, line, message) {
  problems.push({ level, file, line, message });
}

function lineOf(text, needle, from = 0) {
  const idx = text.indexOf(needle, from);
  return idx < 0 ? 1 : text.slice(0, idx).split('\n').length;
}

function fileExists(value, folder) {
  const v = String(value || '').trim();
  if (!v || /^(https?:|data:)/i.test(v)) return true;
  const rel = v.includes('/') ? v.replace(/^\.?\//, '') : `content/${folder}/${v}`;
  return fs.existsSync(path.join(ROOT, rel));
}

function load(name, schema) {
  const file = `content/${name}`;
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) {
    report('error', file, 1, 'File is missing. The section will show an error.');
    return null;
  }
  const text = fs.readFileSync(full, 'utf8');
  return { file, text, doc: parseBlocks(text, schema) };
}

// -- Site settings (optional file) --
const site = fs.existsSync(path.join(ROOT, 'content/0-site.md')) ? load('0-site.md', SCHEMAS.site) : null;
if (site) {
  const icon = (site.doc.fields.icon || '').trim();
  const line = lineOf(site.text, 'Icon:', site.text.lastIndexOf('-->'));
  if (/\.(png|jpe?g|gif|webp|avif|svg|ico)$/i.test(icon)) {
    if (!fileExists(icon, 'images')) report('warning', site.file, line, `Icon "${icon}" isn't in content/images/ yet, so the tab shows a letter instead.`);
  } else if ([...icon].length > 2) {
    report('warning', site.file, line, 'Icon: write one or two letters (for example AB) or a picture name (for example icon.png).');
  }
  const description = site.doc.fields.description || '';
  if (description.length > 200)
    report('warning', site.file, lineOf(site.text, 'Description:', site.text.lastIndexOf('-->')), `Description is ${description.length} characters long; Google shows only about 160.`);
}

// -- About --
const about = load('1-about.md', SCHEMAS.about);
if (about) {
  const f = about.doc.fields;
  if (!f.name) report('warning', about.file, 1, 'No "Name:" line, so your name shows as "Your Name".');
  if (f.photo && !fileExists(f.photo, 'images'))
    report('warning', about.file, lineOf(about.text, 'Photo:'), `Photo "${f.photo}" isn't in content/images/ yet. Your initials are shown instead.`);
  if (f.cv && !fileExists(f.cv, 'files'))
    report('warning', about.file, lineOf(about.text, 'CV:'), `CV "${f.cv}" isn't in content/files/ yet. The Download CV button stays hidden until you upload it.`);
  if (!about.doc.body) report('warning', about.file, 1, 'No About text yet. Write a few sentences at the bottom of the file.');
  // the map above the photo
  const fromHere = about.text.lastIndexOf('-->');
  const mapLine = String(f.map || '').trim();
  if (mapLine && !readMapLine(mapLine)) {
    report('warning', about.file, lineOf(about.text, 'Map:', fromHere), `Map: "${mapLine}" isn't a Google Maps link or coordinates, so there's no map. In Google Maps, search for your city, press Share, then Copy link, and paste it here.`);
  } else if (mapLine && !inCI) {
    // On GitHub the robot looks it up at the same moment, so this only matters on your computer
    let saved = null;
    try {
      saved = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/map.json'), 'utf8'));
    } catch {
      /* not made yet */
    }
    if (saved?.source !== mapLine)
      report('warning', about.file, lineOf(about.text, 'Map:', fromHere), 'The map hasn\'t looked up this link yet. Start the preview (node scripts/preview.mjs) or run node scripts/update-map.mjs; on GitHub the robot does it by itself.');
  }
  if (f.zoom && !(Number(f.zoom) >= 2 && Number(f.zoom) <= 17))
    report('warning', about.file, lineOf(about.text, 'Map zoom:', fromHere), 'Map zoom: use a number from 2 (the whole world) to 17 (single streets); 11 shows a city.');
  if (f['time zone'] && !isTimeZone(f['time zone']))
    report('warning', about.file, lineOf(about.text, 'Time zone:', fromHere), `Time zone "${f['time zone']}" isn't a time zone name. Leave it empty (it's found automatically) or write one like Europe/Lisbon.`);
  for (const key of ['headline', 'status', 'logo']) {
    if (f[key]) {
      const label = key[0].toUpperCase() + key.slice(1);
      report('warning', about.file, lineOf(about.text, `${label}:`), `"${label}:" isn't shown in the current design. Put that text in your About paragraph instead.`);
    }
  }
}

// -- Skills --
const skills = load('2-skills.md', SCHEMAS.skills);
if (skills) {
  for (const group of skills.doc.items) {
    const list = parseSkillList(group.body);
    if (!list.length) report('warning', skills.file, group.line, `Group "${group.title}" has no skills (write them as "- Python").`);
    for (const s of list) {
      if (s.icon && /[./]/.test(s.icon) && !fileExists(s.icon, 'images'))
        report('warning', skills.file, lineOf(skills.text, s.icon), `Icon "${s.icon}" for ${s.name} isn't in content/images/ yet, so two letters are shown. Upload it with exactly this name.`);
    }
  }
}

// -- Problem solving --
const ps = load('3-problem-solving.md', SCHEMAS.problemSolving);
if (ps) {
  for (const item of ps.doc.items) {
    const id = resolveJudgeId(item.title);
    const f = item.fields;
    if (!id) report('warning', ps.file, item.line, `"${item.title}" isn't a judge the site knows. That's fine, but add Link and your numbers (e.g. "Solved: 50") yourself.`);
    if (id && JUDGES[id].handleHint && f.handle && !/^\d+$/.test(f.handle))
      report('warning', ps.file, item.line, `${JUDGES[id].name}: the Handle should be ${JUDGES[id].handleHint} (a number), not "${f.handle}".`);
    for (const key of ['peak rating', 'rating', 'solved', 'contests', 'global rank']) {
      if (f[key] && !/^[\d,\s+]+$/.test(f[key])) report('warning', ps.file, item.line, `${item.title}: "${key}" should be a number, got "${f[key]}".`);
    }
  }
  if (!ps.doc.items.some((i) => i.fields.handle && !toBool(i.fields.hidden)))
    report('warning', ps.file, 1, 'No handles yet, so the Problem Solving section shows "coming soon".');
}

// -- Projects --
const projects = load('4-projects.md', SCHEMAS.projects);
if (projects) {
  const more = projects.doc.fields.more;
  if (more && !looksLikeUrl(more)) report('warning', projects.file, lineOf(projects.text, 'View more:', projects.text.lastIndexOf('-->')), `View more: "${more}" doesn't look like a web address. Write a full link, for example https://github.com/your-account/my-projects`);
  for (const p of projects.doc.items) {
    if (p.fields.image && !fileExists(p.fields.image, 'images'))
      report('warning', projects.file, p.line, `Project "${p.title}": thumbnail "${p.fields.image}" isn't in content/images/ yet, so a placeholder is shown. Upload it with exactly this name (check the .png/.jpg ending).`);
    if (p.fields.date && !parseRange(p.fields.date)[0])
      report('warning', projects.file, p.line, `Project "${p.title}": couldn't read the date "${p.fields.date}" (it's shown as typed). Try "Mar 2025".`);
    if (!p.body) report('warning', projects.file, p.line, `Project "${p.title}" has no description.`);
  }
}

// -- Experience --
const xp = load('5-experience.md', SCHEMAS.experience);
if (xp) {
  for (const item of xp.doc.items) {
    const f = item.fields;
    const where = `Experience "${item.title}"`;
    if (f.from && !parseMonthYear(f.from)) report('error', xp.file, item.line, `${where}: couldn't read From "${f.from}". Use Month Year, e.g. "Jan 2025".`);
    if (f.to && !parseMonthYear(f.to)) report('error', xp.file, item.line, `${where}: couldn't read To "${f.to}". Use Month Year, or "Present".`);
    if (f.date && !parseRange(f.date)[0]) report('error', xp.file, item.line, `${where}: couldn't read Date "${f.date}". Try "Jan 2024 - Aug 2024".`);
    if (!f.from && !f.date) report('warning', xp.file, item.line, `${where}: no dates. Add "From: Jan 2025" and "To: Present".`);
    const { start, end } = resolveDates(f);
    if (start && end && !end.present && monthIndex(end, { end: true }) < monthIndex(start))
      report('error', xp.file, item.line, `${where}: it ends before it starts. Check From and To.`);
    if (f.logo && !fileExists(f.logo, 'images')) report('warning', xp.file, item.line, `${where}: logo "${f.logo}" isn't in content/images/ yet, so initials are shown. Upload it with exactly this name.`);
    if (!f.organization) report('warning', xp.file, item.line, `${where}: no "Organization:" line.`);
    for (const key of ['location', 'mode', 'skills']) {
      if (f[key]) report('warning', xp.file, item.line, `${where}: "${key[0].toUpperCase() + key.slice(1)}:" isn't shown in the timeline. Mention it in the bullet points if it matters.`);
    }
  }
}

// -- Contact --
const contact = load('6-contact.md', SCHEMAS.contact);
if (contact) {
  const email = (contact.doc.fields.email || '').replace(/^mailto:/i, '');
  if (!email) report('warning', contact.file, 1, 'No email, so the Email button is hidden.');
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) report('error', contact.file, lineOf(contact.text, 'Email:'), `"${email}" doesn't look like an email address.`);
  else if (/@example\.(com|org)$/i.test(email)) report('warning', contact.file, lineOf(contact.text, 'Email:'), 'Email is still the placeholder (you@example.com). Put your real address.');

  // Only the "## Business card" block is used; other ## blocks aren't shown.
  for (const item of contact.doc.items) {
    if (!/\bcard\b/i.test(item.title)) {
      report('warning', contact.file, item.line, `"## ${item.title}" isn't shown on the site. Put extra links as "Label: https://..." lines above the Business card block.`);
    }
  }

  // -- The business card block (no block, no Card button) --
  const card = findCardBlock(contact.doc);
  if (card) {
    const f = card.fields;
    const from = contact.text.lastIndexOf(`## ${card.title}`);
    if (f.pdf) {
      const line = lineOf(contact.text, 'PDF:', from);
      if (/^https?:/i.test(f.pdf)) {
        report('warning', contact.file, line, 'PDF: upload your card into content/files/ and write its file name here (a link to another website can\'t be read).');
      } else if (!/\.pdf$/i.test(f.pdf)) {
        report('warning', contact.file, line, `PDF: "${f.pdf}" should be a .pdf file (for example business-card.pdf).`);
      } else if (!fileExists(f.pdf, 'files')) {
        report('warning', contact.file, line, `Your card PDF isn't uploaded yet (content/files/${f.pdf}), so a simple card is drawn from the lines below it. Upload it to use your own design.`);
      } else {
        // Count the pages roughly (only possible when the PDF isn't compressed in a way that hides them)
        const raw = fs.readFileSync(path.join(ROOT, f.pdf.includes('/') ? f.pdf : `content/files/${f.pdf}`)).toString('latin1');
        const pages = (raw.match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;
        if (pages === 1) report('warning', contact.file, line, 'Your card PDF has 1 page. Page 1 is the front and page 2 the back, so the back shows the simple design for now.');
        if (pages > 2) report('warning', contact.file, line, `Your card PDF has ${pages} pages. Only the first two are used: page 1 is the front, page 2 the back.`);
      }
    } else if (!f.name && !about?.doc.fields.name) {
      report('warning', contact.file, card.line, 'Business card: no "PDF:" or "Name:" line, so the card has nothing on its front.');
    }
    for (const side of ['front', 'back']) {
      if (f[side] && !fileExists(f[side], 'images')) {
        const label = side[0].toUpperCase() + side.slice(1);
        report('warning', contact.file, lineOf(contact.text, `${label}:`, from), `Business card: picture "${f[side]}" isn't in content/images/ yet.`);
      }
    }
  }
}

// -- Pictures: hidden location data, and formats browsers can't show --
// Phone cameras usually save the exact place a photo was taken (GPS) inside the file.
// Anyone who downloads the picture from your site can read it.

/** Does the TIFF block (the inside of EXIF data) starting at `t` hold a GPS position? */
function tiffHasGps(buf, t) {
  const order = buf.toString('latin1', t, t + 2);
  if (order !== 'II' && order !== 'MM') return false;
  const le = order === 'II';
  const u16 = (o) => (o >= 0 && o + 2 <= buf.length ? (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o)) : -1);
  const u32 = (o) => (o >= 0 && o + 4 <= buf.length ? (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o)) : -1);
  if (u16(t + 2) !== 42) return false;
  const ifd0 = t + u32(t + 4);
  const count = u16(ifd0);
  for (let i = 0; i < count && i < 512; i++) {
    const entry = ifd0 + 2 + i * 12;
    if (u16(entry) !== 0x8825) continue; // the "GPS info" pointer
    const gps = t + u32(entry + 8);
    const n = u16(gps);
    for (let j = 0; j < n && j < 64; j++) {
      const tag = u16(gps + 2 + j * 12);
      if (tag === 2 || tag === 4) return true; // latitude or longitude
    }
  }
  return false;
}

function hasLocation(buf) {
  // XMP, the text form some photo editors use
  if (buf.includes('GPSLatitude', 0, 'latin1') || buf.includes('GPSLongitude', 0, 'latin1')) return true;
  // JPEG: EXIF sits in an APP1 block before the image data
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 4 <= buf.length && buf[i] === 0xff) {
      const marker = buf[i + 1];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0xe1 && buf.toString('latin1', i + 4, i + 10) === 'Exif\0\0' && tiffHasGps(buf, i + 10)) return true;
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return false;
  }
  // PNG (eXIf chunk) and WebP (EXIF chunk)
  for (const chunk of ['eXIf', 'EXIF']) {
    const at = buf.indexOf(chunk, 0, 'latin1');
    if (at < 0) continue;
    const near = buf.subarray(at, at + 32);
    for (const start of ['II*\0', 'MM\0*']) {
      const k = near.indexOf(start, 0, 'latin1');
      if (k >= 0 && tiffHasGps(buf, at + k)) return true;
    }
  }
  return false;
}

const imageDir = path.join(ROOT, 'content/images');
for (const name of fs.existsSync(imageDir) ? fs.readdirSync(imageDir).sort() : []) {
  const file = `content/images/${name}`;
  const ext = path.extname(name).slice(1).toLowerCase();
  if (['heic', 'heif', 'tif', 'tiff', 'bmp', 'dng', 'raw', 'cr2', 'nef', 'arw'].includes(ext)) {
    report('warning', file, 1, `Most browsers can't show .${ext} pictures. Save it as JPG or PNG and use that instead.`);
  }
  if (!['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'tif', 'tiff'].includes(ext)) continue;
  let buf;
  try {
    buf = fs.readFileSync(path.join(imageDir, name));
  } catch {
    continue;
  }
  if (hasLocation(buf)) {
    report('error', file, 1, 'This picture still holds the GPS location where it was taken, and anyone can read it. Remove the location, then upload it again (see "Privacy and safety" in content/README.md).');
  }
}

// -- Report --
const errors = problems.filter((p) => p.level === 'error');
const warnings = problems.filter((p) => p.level === 'warning');
for (const p of problems) {
  if (inCI) console.log(`::${p.level} file=${p.file},line=${p.line}::${p.message}`);
  else console.log(`${p.level === 'error' ? '✗' : '⚠'} ${p.file}:${p.line}  ${p.message}`);
}
console.log(
  problems.length
    ? `\n${errors.length} error(s), ${warnings.length} warning(s).${errors.length ? ' Fix the errors (✗), the rest are just reminders.' : ''}`
    : '✓ All content looks good!'
);
process.exitCode = errors.length ? 1 : 0;
