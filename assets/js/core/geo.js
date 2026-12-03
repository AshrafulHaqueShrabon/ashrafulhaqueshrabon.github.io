// Small helpers for the map in the About section (no DOM code here, so the page and the
// GitHub robot in scripts/update-map.mjs share them).

/**
 * Read "latitude, longitude" the way people paste it:
 *   38.7223, -9.1393      38.7223 -9.1393      38.7223° N, 9.1393° W      38.72N 9.14W
 * Returns { lat, lon }, or null when it can't be read or is off the globe.
 */
export function parseCoordinates(text) {
  const parts = String(text || '')
    .replace(/[°º]/g, ' ')
    .toUpperCase()
    .match(/[-+]?\d+(?:\.\d+)?\s*[NSEW]?/g);
  if (!parts || parts.length !== 2) return null;
  const read = (part) => {
    const value = parseFloat(part);
    return /[SW]/.test(part) ? -Math.abs(value) : value;
  };
  let [lat, lon] = parts.map(read);
  // "9.14 W, 38.72 N" (longitude first) is also fine when the letters say so
  if (/[EW]/.test(parts[0]) && /[NS]/.test(parts[1])) [lat, lon] = [lon, lat];
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

const GOOGLE_MAPS = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|share\.google|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i;
const SHORT_LINK = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|share\.google)\//i;

/** True for a Google Maps link, including the short ones from its Share button (maps.app.goo.gl). */
export function isGoogleMapsLink(text) {
  return GOOGLE_MAPS.test(String(text || '').trim());
}

/** True for a short link (maps.app.goo.gl): only the robot and the preview can open those. */
export function isShortLink(text) {
  return SHORT_LINK.test(String(text || '').trim());
}

/** The point inside a full Google Maps link: its pin (!3d...!4d...), else the view (@lat,lon), else ?q=lat,lon. */
export function pointFromGoogleUrl(url) {
  const u = String(url || '');
  const pins = [...u.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
  if (pins.length) return parseCoordinates(`${pins[pins.length - 1][1]}, ${pins[pins.length - 1][2]}`);
  const view = u.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (view) return parseCoordinates(`${view[1]}, ${view[2]}`);
  const query = u.match(/[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  return query ? parseCoordinates(`${query[1]}, ${query[2]}`) : null;
}

/**
 * The place a Google Maps link names, as text: "Lisbon, Portugal" in .../maps/place/Lisbon,+Portugal/...,
 * or the q= of a link shared from the phone app (maps.google.com/?q=...). '' when there's none.
 */
export function nameFromGoogleUrl(url) {
  let u;
  try {
    u = new URL(String(url || '').trim());
  } catch {
    return '';
  }
  const inPath = u.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/);
  const raw = inPath ? inPath[1] : ['q', 'query', 'destination', 'daddr'].map((key) => u.searchParams.get(key)).find(Boolean) || '';
  let text = raw;
  try {
    text = inPath ? decodeURIComponent(raw.replace(/\+/g, ' ')) : raw;
  } catch {
    /* keep it as it is */
  }
  text = text.replace(/\s+/g, ' ').trim();
  // coordinates or a plus code are no name
  return !text || parseCoordinates(text) || /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}\b/i.test(text) || /\d+°/.test(text) ? '' : text;
}

/**
 * Read the "Map:" line: a Google Maps link or coordinates.
 * Returns { point, link, name, short }: `point` is null when the link has to be opened first or
 * only names a place (only the robot and the preview can do that); `link` is the Google Maps link
 * to open, if any; `name` is the place the link names, if any.
 */
export function readMapLine(text) {
  const value = String(text || '').trim();
  if (!value) return null;
  if (isGoogleMapsLink(value)) {
    const short = isShortLink(value);
    return { point: short ? null : pointFromGoogleUrl(value), link: value, name: short ? '' : nameFromGoogleUrl(value), short };
  }
  const point = parseCoordinates(value);
  return point ? { point, link: '', name: '', short: false } : null;
}

/** 38.7223, -9.1393 -> "38.72° N, 9.14° W" */
export function formatCoordinates({ lat, lon }) {
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
}

/** The Google Maps page for a point (opens the app on phones). */
export function googleMapsUrl({ lat, lon }) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

/** OpenStreetMap's box [south, north, west, east] as the map's [west, south, east, north], or null. */
export function boundsFromBox(box) {
  if (!Array.isArray(box) || box.length !== 4) return null;
  const [s, n, w, e] = box.map(Number);
  return [s, n, w, e].every(Number.isFinite) && n > s && e > w ? [w, s, e, n] : null;
}

/** True when the browser or Node knows this time zone name (for example Europe/Lisbon). */
export function isTimeZone(name) {
  if (!name) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

// ---------- the place's name ----------

/** "Special Capital Region of Jakarta" -> "Jakarta", "Lagos State" -> "Lagos", "Greater London" -> "London". */
export function shortPlaceName(name) {
  const short = String(name || '')
    .trim()
    .replace(/^(Special Capital Region of|Special Region of|Metropolitan City of|Municipality of|City of|Greater)\s+/i, '')
    .replace(/\s+(State|Prefecture|Province|Metropolis|Division|Governorate|Oblast|County|District)$/i, '');
  return short || String(name || '').trim();
}

/** "City, Country" from an OpenStreetMap (Nominatim) address, or just "Singapore" when they're the same. */
export function placeFromAddress(address = {}, town = '') {
  const city =
    town || address.city || address.town || address.village || address.municipality || address.hamlet || address.suburb ||
    address.county || address.state_district || address.state || address.province;
  const name = shortPlaceName(city);
  const country = String(address.country || '').trim();
  return name && country && name.toLowerCase() !== country.toLowerCase() ? `${name}, ${country}` : name || country;
}

// ---------- the part of the country to show ----------

const KM_PER_DEGREE = 111.2;
const toRad = (deg) => (deg * Math.PI) / 180;

/** Distance in km from point p to the line from a to b (all [lon, lat]), on a map flattened around p. */
function segmentKm(p, a, b) {
  const k = Math.cos(toRad(p[1]));
  const x1 = (a[0] - p[0]) * k;
  const y1 = a[1] - p[1];
  const dx = (b[0] - a[0]) * k;
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / len)) : 0;
  return Math.hypot(x1 + t * dx, y1 + t * dy) * KM_PER_DEGREE;
}

function boxOf(ring) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lon, lat] of ring) {
    box[0] = Math.min(box[0], lon);
    box[1] = Math.min(box[1], lat);
    box[2] = Math.max(box[2], lon);
    box[3] = Math.max(box[3], lat);
  }
  return box;
}

/** How far apart two boxes are at least, in km (a quick check before measuring the shapes). */
function boxGapKm(a, b) {
  const dLat = Math.max(0, a[1] - b[3], b[1] - a[3]);
  const dLon = Math.max(0, a[0] - b[2], b[0] - a[2]);
  const k = Math.cos(toRad(Math.min(89, Math.max(Math.abs(a[1]), Math.abs(a[3]), Math.abs(b[1]), Math.abs(b[3])))));
  return Math.hypot(dLon * k, dLat) * KM_PER_DEGREE;
}

function ringGapKm(a, b) {
  let best = Infinity;
  for (const [from, to] of [[a, b], [b, a]]) {
    for (const p of from) {
      for (let i = 1; i < to.length; i++) best = Math.min(best, segmentKm(p, to[i - 1], to[i]));
    }
  }
  return best;
}

function inside([x, y], ring) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}

/**
 * The part of a country worth showing around a point, from the country's shape (GeoJSON from
 * OpenStreetMap): the land the point is on, plus every other piece of the country within
 * reachKm of it (one after another), so nearby islands count and far-away territories don't
 * (Alaska and Hawaii for New York, the Azores for Lisbon, French Guiana for Paris).
 * Returns [west, south, east, north], or null. East can pass 180 when the area crosses the date line.
 */
export function mainArea(shape, point, reachKm = 250) {
  const polygons = shape?.type === 'Polygon' ? [shape.coordinates] : shape?.type === 'MultiPolygon' ? shape.coordinates : [];
  const parts = [];
  for (const polygon of polygons) {
    const ring = [];
    for (const [lon, lat] of polygon?.[0] || []) {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      const prev = ring[ring.length - 1];
      ring.push([prev ? lon + 360 * Math.round((prev[0] - lon) / 360) : lon, lat]); // in one piece across the date line
    }
    if (ring.length < 3) continue;
    // the copy of the piece nearest the point (Chukotka sits east of Moscow, not west)
    const box = boxOf(ring);
    const shift = 360 * Math.round((point.lon - (box[0] + box[2]) / 2) / 360);
    parts.push({ ring: shift ? ring.map(([x, y]) => [x + shift, y]) : ring, box: shift ? [box[0] + shift, box[1], box[2] + shift, box[3]] : box });
  }
  if (!parts.length) return null;
  const p = [point.lon, point.lat];
  const distance = (part) => (inside(p, part.ring) ? 0 : Math.min(...part.ring.slice(1).map((b, i) => segmentKm(p, part.ring[i], b))));
  const home = parts.reduce((best, part) => {
    const d = distance(part);
    return d < best.d ? { part, d } : best;
  }, { part: null, d: Infinity }).part;
  const chosen = [home];
  let rest = parts.filter((part) => part !== home);
  for (let grew = true; grew; ) {
    grew = false;
    for (const part of rest) {
      if (chosen.some((c) => boxGapKm(c.box, part.box) <= reachKm && ringGapKm(c.ring, part.ring) <= reachKm)) {
        chosen.push(part);
        grew = true;
      }
    }
    rest = rest.filter((part) => !chosen.includes(part));
  }
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const box = boxOf(chosen.flatMap((c) => [[c.box[0], c.box[1]], [c.box[2], c.box[3]]]));
  return box.map(round);
}

// ---------- looking a place up ----------

const NOMINATIM = 'https://nominatim.openstreetmap.org';
/** OpenStreetMap allows one question per second, so questions to it are spaced out. */
const pause = (ms = 1100) => new Promise((done) => setTimeout(done, ms));

/** Ask again (after 2 s, then 4 s) when a service doesn't answer: they have busy moments. */
async function ask(getJson, url) {
  for (let tries = 1; ; tries++) {
    const answer = await getJson(url);
    if (answer || tries === 3) return answer;
    await pause(2000 * tries);
  }
}

/** Within about 50 km of the point, or a region the point is in. */
function covers(result, point) {
  const box = boundsFromBox(result?.boundingbox);
  if (box && point.lon >= box[0] && point.lon <= box[2] && point.lat >= box[1] && point.lat <= box[3]) return true;
  const lat = Number(result?.lat);
  const lon = Number(result?.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && segmentKm([point.lon, point.lat], [lon, lat], [lon, lat]) <= 50;
}

/**
 * Where a place name is ("Lisbon, Portugal", or a business and its street address from a link
 * shared from the phone app). Tries the whole text, then without its first part, and so on.
 * getJson(url) returns parsed JSON, or null on any failure. Returns { lat, lon } or null.
 */
export async function pointFromName(name, getJson) {
  let parts = String(name || '').split(',').map((part) => part.trim()).filter(Boolean);
  for (let tries = 0; parts.length && tries < 4; tries++) {
    if (tries) await pause();
    const found = await ask(getJson, `${NOMINATIM}/search?q=${encodeURIComponent(parts.join(', '))}&limit=1&format=jsonv2`);
    const point = Array.isArray(found) && found[0] ? parseCoordinates(`${found[0].lat}, ${found[0].lon}`) : null;
    if (point) return point;
    parts = parts.slice(1);
  }
  return null;
}

/**
 * Everything the map needs to know about a point, from OpenStreetMap (Nominatim) and Open-Meteo,
 * both free and without an account: { place: "City, Country", timeZone, area, complete }.
 *   - area: the part of the country to show (see mainArea), else the city's extent;
 *   - place: the city the point is in. When the Google Maps link names a city or region ("Tokyo"),
 *     that name is used, because a pin can sit in a ward or a borough ("Suginami", "Westminster").
 * `name` is the place the link names, if any. getJson(url) returns parsed JSON, or null on any failure.
 * `complete` is false when a service didn't answer (even after asking again).
 */
export async function findPlace(point, { name = '', getJson }) {
  const at = `lat=${point.lat}&lon=${point.lon}`;
  const [where, zone] = await Promise.all([
    ask(getJson, `${NOMINATIM}/reverse?${at}&zoom=10&addressdetails=1&accept-language=en&format=jsonv2`),
    ask(getJson, `https://api.open-meteo.com/v1/forecast?latitude=${point.lat}&longitude=${point.lon}&timezone=auto&forecast_days=1`),
  ]);
  await pause();
  // the country's shape, simplified to about 10 km (a few KB, up to about 25 KB for Russia)
  const country = await ask(getJson, `${NOMINATIM}/reverse?${at}&zoom=3&accept-language=en&format=jsonv2&polygon_geojson=1&polygon_threshold=0.1`);
  const address = where?.address || {};
  let town = '';
  const asked = String(name || '').split(',')[0].trim();
  if (asked && asked.toLowerCase() !== shortPlaceName(placeFromAddress(address).split(',')[0]).toLowerCase()) {
    await pause();
    const cc = /^[a-z]{2}$/i.test(address.country_code || '') ? `&countrycodes=${address.country_code}` : '';
    const found = await ask(getJson, `${NOMINATIM}/search?q=${encodeURIComponent(name)}${cc}&limit=5&accept-language=en&format=jsonv2`);
    // a city, town or region (not a whole country, not a street or a building) where the pin is
    const city = (Array.isArray(found) ? found : []).find((r) => r.place_rank >= 5 && r.place_rank <= 18 && covers(r, point));
    town = city?.name || '';
  }
  return {
    place: placeFromAddress(address, town),
    timeZone: isTimeZone(zone?.timezone) ? zone.timezone : '',
    area: mainArea(country?.geojson, point) || boundsFromBox(where?.boundingbox),
    complete: !!where && !!zone && !!country,
  };
}
