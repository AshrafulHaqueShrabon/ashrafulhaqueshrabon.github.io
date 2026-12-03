#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Map: reads the "Map:" line in content/1-about.md (a Google Maps link to a place, anywhere
//  in the world, or coordinates) and saves what the map needs in content/map.json:
//    - the spot (the link is opened to see where it points),
//    - the part of your country to show (your country, without far-away islands or territories),
//    - the place name ("City, Country") and the time zone for the clock.
//
//  It runs by itself: a GitHub robot runs it whenever content/1-about.md changes
//  (.github/workflows/update-preview.yml), and so does the preview on your computer
//  (node scripts/preview.mjs). To run it by hand:   node scripts/update-map.mjs
//
//  The place, the country and the time zone come from OpenStreetMap (Nominatim) and Open-Meteo:
//  both free and without an account. "Place:" or "Time zone:" lines win over them.
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBlocks, SCHEMAS } from '../assets/js/core/parse.js';
import { readMapLine, isGoogleMapsLink, isShortLink, pointFromGoogleUrl, nameFromGoogleUrl, pointFromName, findPlace, isTimeZone } from '../assets/js/core/geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AGENT = 'portfolio-map/1.0 (personal portfolio site)'; // OpenStreetMap asks every program to name itself
const FORMAT = 2; // bump when content/map.json gains or loses a field, so old files are redone

async function getJson(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/**
 * Where a short Google Maps link (maps.app.goo.gl) leads: the full link, read from each
 * redirect without opening Google's pages (a cookie notice in between is skipped).
 */
async function openShortLink(link) {
  let url = link;
  for (let hops = 0; hops < 6; hops++) {
    const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(20000) });
    const next = res.headers.get('location');
    if (!next) break;
    url = new URL(next, url).href;
    const consent = new URL(url);
    if (/^consent\./.test(consent.hostname) && consent.searchParams.get('continue')) url = consent.searchParams.get('continue');
    if (!isShortLink(url)) return url;
  }
  if (url !== link && !isShortLink(url)) return url;
  throw new Error(`the link ${link} doesn't lead anywhere. Copy it again from Google Maps.`);
}

export async function updateMap(root = ROOT) {
  const file = path.join(root, 'content/map.json');
  let about = '';
  try {
    about = fs.readFileSync(path.join(root, 'content/1-about.md'), 'utf8');
  } catch {
    return { changed: false, note: 'content/1-about.md is missing.' };
  }
  const source = String(parseBlocks(about, SCHEMAS.about).fields.map || '').trim();
  const line = readMapLine(source);
  if (!line) return { changed: false, note: source ? `The "Map:" line can't be read: ${source}` : 'No "Map:" line in content/1-about.md, so there is no map.' };

  let saved = null;
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    /* not made yet */
  }
  if (saved?.format === FORMAT && saved.source === source && saved.point && saved.place && isTimeZone(saved.timeZone) && saved.area) return { changed: false, data: saved };

  // the full link (a short one is opened first), then the spot it points to
  const full = line.short ? await openShortLink(line.link) : line.link;
  const name = full ? nameFromGoogleUrl(full) : '';
  let point = line.point || pointFromGoogleUrl(full);
  // a link without coordinates (often from the phone app) only names the place: find it on the map
  const searched = !point && !!name;
  if (searched) point = await pointFromName(name, getJson);
  if (!point) {
    const what = isGoogleMapsLink(full) ? full : line.link;
    throw new Error(`couldn't find a place in ${what}. In Google Maps, search for your city, press Share and copy the link again.`);
  }
  if (searched) await new Promise((done) => setTimeout(done, 1100)); // OpenStreetMap: one question per second

  const found = await findPlace(point, { name, getJson });
  // half an answer is not saved: the site keeps the last map, and the next run tries again
  if (!found.complete) throw new Error('OpenStreetMap or Open-Meteo did not answer. It is tried again the next time.');
  const data = {
    format: FORMAT,
    source,
    point: [point.lat, point.lon],
    place: found.place,
    timeZone: found.timeZone,
    area: found.area, // [west, south, east, north]: the part of the country the map shows
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2).replace(/\[\n\s+([^\]]+?)\n\s+\]/g, (all, inner) => `[${inner.split(/,\s*\n\s*/).join(', ')}]`)}\n`);
  return { changed: true, data };
}

// Run directly (not imported by another script)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  updateMap()
    .then(({ changed, data, note }) => {
      if (note) console.log(note);
      if (data) console.log(`Map: ${data.place || '(no place name found)'}, time zone ${data.timeZone || '(not found)'}`);
      console.log(changed ? 'content/map.json updated.' : 'content/map.json was already up to date.');
    })
    .catch((err) => {
      // Not fatal: the site keeps the last map it had.
      console.log(`Couldn't update the map right now: ${err.message}`);
    });
}
