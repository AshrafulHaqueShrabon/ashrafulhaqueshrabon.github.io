// MAP: the map at the top of the About section: a map of your country with a pulsing dot on your
// city and a passing plane, a soft fade at the bottom, your local time on the top left and your
// place on the top right (click it to open Google Maps). Your photo sits on its lower edge like a
// profile picture on a cover photo. It's a picture, not something to drag around.
//
// Everything follows the "Map:" line in content/1-about.md, a Google Maps link to a place anywhere
// in the world (or coordinates):
//   - your country fits on the map, without its far-away islands or territories; a very big country
//     shows the part around your city (drawn with MapLibre, assets/vendor/maplibre; the map pictures
//     come from OpenFreeMap, free and without an account, using OpenStreetMap data);
//   - the spot, the part of the country to show, the place name and the time zone come from
//     content/map.json, which a GitHub robot and the local preview fill in (scripts/update-map.mjs),
//     because only they can open a short Google Maps link. For coordinates or a full link that
//     content/map.json doesn't know yet, the page looks them up itself and remembers the answer;
//   - the map appears once it's completely drawn, with a soft fade, so nothing pops in piece by piece;
//   - clicking the place opens your own link; "Place:", "Map zoom:" and "Time zone:" lines win.

import { escapeHtml } from '../core/html.js';
import { readMapLine, formatCoordinates, googleMapsUrl, findPlace, isTimeZone } from '../core/geo.js';
import { icon } from './icons.js';
import { currentTheme, onThemeChange } from './theme.js';
import { addTooltip, refreshTooltip } from './tooltip.js';

const DEFAULT_ZOOM = 11; // when nothing else is known yet: 2 shows the world, 11 a city, 15 streets
// Your country fits above your photo, which covers the bottom middle...
const FIT_PADDING = { top: 8, right: 8, bottom: 56, left: 8 };
// ...but never further out than this (a very big country, such as the US or Russia, shows the part
// around your city, about 5,000 km across on a computer) or closer than a city view (Singapore)
const MIN_ZOOM = 3;
const MAX_ZOOM = 10;
// Room kept around your city's dot, in pixels (clear of the labels at the top and of your photo);
// at the sides a share of the map's width, so the dot never hides in a corner
const DOT_ROOM = { top: 60, bottom: 80, side: 0.22 };
const LOOKUP_WAIT_MS = 3000; // how long the map waits for the page's own look-up before appearing
const SHOW_ANYWAY_MS = 4000; // a slow connection: show what's drawn after this long
const LIBRARY = '../../vendor/maplibre/maplibre-gl.mjs'; // relative to this file
const LIBRARY_CSS = new URL('../../vendor/maplibre/maplibre-gl.css', import.meta.url).href;
const STYLE_URL = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};
// A few colours changed (blue water, green parks), and the country borders a little stronger so
// your country's shape shows
const RECOLOUR = {
  light: {
    boundary_2: ['line-color', 'hsl(0, 0%, 50%)'],
    water: ['fill-color', 'rgb(170, 205, 238)'],
    waterway: ['line-color', 'rgb(170, 205, 238)'],
    park: ['fill-color', 'rgb(214, 234, 204)'],
    landcover_wood: ['fill-color', 'rgb(205, 228, 196)'],
  },
  dark: {
    'boundary_country_z0-4': ['line-color', 'hsl(0, 0%, 45%)'],
    'boundary_country_z5-': ['line-color', 'hsl(0, 0%, 45%)'],
    water: ['fill-color', 'rgb(22, 32, 46)'],
    waterway: ['line-color', 'rgb(22, 32, 46)'],
    landuse_park: ['fill-color', 'rgb(22, 30, 24)'],
  },
};
// Place names in English (or the Latin alphabet), one per place
const ENGLISH_NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
// A small plane seen from above, nose up
const PLANE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6c.8 0 1.35.95 1.35 2.3v5.15l8.15 4.65v2.05l-8.15-2.5v4.85l2.35 1.7v1.65L12 20.5l-3.7 1v-1.65l2.35-1.7v-4.85L2.5 15.8v-2.05l8.15-4.65V3.9c0-1.35.55-2.3 1.35-2.3z"/></svg>';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** A saved [west, south, east, north] box, or null. */
function areaOf(box) {
  return Array.isArray(box) && box.length === 4 && box.every(Number.isFinite) && box[2] > box[0] && box[3] > box[1] ? box : null;
}

/**
 * The map's settings from content/1-about.md (and content/map.json), or null when there are
 * no usable coordinates (then there's no map).
 */
export function mapSettings(about, saved) {
  const f = about?.fields || {};
  const source = String(f.map || '').trim();
  const line = readMapLine(source);
  if (!line) return null;
  const savedPoint = Array.isArray(saved?.point) ? { lat: saved.point[0], lon: saved.point[1] } : null;
  // content/map.json describes this very line; or the line can't be read here (a short link, or a
  // link that only names a place) and the robot hasn't done it yet: then the last saved map is the
  // best there is for a minute
  const match = saved?.source === source || !line.point ? saved : null;
  const point = (match && savedPoint) || line.point;
  if (!point) return null;
  const zoom = parseFloat(f.zoom);
  const fixedZoom = Number.isFinite(zoom);
  return {
    point,
    name: line.name,
    link: line.link || googleMapsUrl(point),
    zoom: fixedZoom ? clamp(zoom, 2, 17) : DEFAULT_ZOOM,
    area: fixedZoom ? null : areaOf(match?.area),
    wantArea: !fixedZoom,
    place: (f.place || '').trim() || match?.place || '',
    timeZone: isTimeZone(f['time zone']) ? f['time zone'].trim() : isTimeZone(match?.timeZone) ? match.timeZone : '',
  };
}

export function mapHtml(m) {
  const place = m.place || formatCoordinates(m.point);
  return `
    <div class="about-map" data-map data-reveal>
      <div class="map-canvas" data-map-canvas aria-hidden="true"></div>
      <span class="map-dot map-dot-still" aria-hidden="true"><span class="map-dot-ping"></span><span class="map-dot-core"></span></span>
      <div class="map-fade" aria-hidden="true"></div>
      <div class="map-sky" aria-hidden="true">
        <span class="map-plane">${PLANE}</span><span class="map-plane map-plane-shadow">${PLANE}</span>
      </div>
      <div class="map-bar">
        <button class="map-chip map-time" type="button" data-map-time hidden></button>
        <a class="map-chip map-place" data-map-place href="${escapeHtml(m.link)}" target="_blank" rel="noopener noreferrer">${icon('mapPin')}<span data-map-place-name>${escapeHtml(place)}</span></a>
      </div>
    </div>`;
}

// ---------- local time ----------

/** "02:00 AM GMT+1" in that time zone, with a blinking colon. */
function clockHtml(timeZone, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hour12: true, timeZoneName: 'short' }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return `<span>${get('hour')}<span class="map-colon">:</span>${get('minute')} ${get('dayPeriod')} ${escapeHtml(get('timeZoneName'))}</span>`;
}

/** Minutes ahead of UTC in that time zone right now. */
function offsetMinutes(timeZone, date = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** "You're +12:00 hours ahead": the visitor's time compared with yours. */
function timeDifference(timeZone) {
  const diff = -new Date().getTimezoneOffset() - offsetMinutes(timeZone);
  if (!diff) return 'Same time zone as you';
  const a = Math.abs(diff);
  const hhmm = `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
  return diff > 0 ? `You're +${hhmm} hours ahead` : `You're -${hhmm} hours behind`;
}

function startClock(button, timeZone) {
  let shown = '';
  const tick = () => {
    const now = clockHtml(timeZone);
    if (now !== shown) {
      button.innerHTML = now;
      shown = now;
      refreshTooltip();
    }
  };
  tick();
  button.hidden = false;
  setInterval(tick, 1000);
}

// ---------- place, time zone and area, when content/map.json doesn't have them yet ----------

async function lookUp(point, name) {
  const key = `map2:${point.lat.toFixed(5)},${point.lon.toFixed(5)}`;
  try {
    const remembered = JSON.parse(localStorage.getItem(key) || 'null');
    if (remembered?.place && isTimeZone(remembered.timeZone) && areaOf(remembered.area)) return remembered;
  } catch {
    /* no storage */
  }
  const getJson = (url) =>
    fetch(url, { signal: AbortSignal.timeout?.(15000) })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);
  const found = await findPlace(point, { name, getJson });
  if (found.complete) {
    try {
      localStorage.setItem(key, JSON.stringify(found));
    } catch {
      /* fine */
    }
  }
  return found;
}

// ---------- the map itself ----------

const styles = new Map();

/** The map style for a theme, with English labels and the colours above. */
function loadStyle(theme) {
  if (!styles.has(theme)) {
    styles.set(
      theme,
      fetch(STYLE_URL[theme])
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`map style: HTTP ${res.status}`))))
        .then((style) => {
          // no highway number signs (they clutter a small map, and these layers trip MapLibre's checks)
          style.layers = (style.layers || []).filter((layer) => !layer.id.startsWith('highway-shield'));
          for (const layer of style.layers) {
            const text = layer.layout?.['text-field'];
            if (layer.type === 'symbol' && text && JSON.stringify(text).includes('name')) layer.layout['text-field'] = ENGLISH_NAME;
            // patterns (the dark style's woods) need pictures the style doesn't include: keep the plain colour
            if (layer.paint?.['fill-pattern']) delete layer.paint['fill-pattern'];
            const change = RECOLOUR[theme][layer.id];
            if (change) layer.paint = { ...layer.paint, [change[0]]: change[1] };
          }
          return style;
        })
    );
  }
  return styles.get(theme).then((style) => structuredClone(style));
}

/**
 * Resolves once the black-hole intro is over (at once when it isn't playing): starting the map
 * library is heavy work, and doing it during the intro's opening would make it stutter.
 */
function afterIntro() {
  const html = document.documentElement;
  if (!html.classList.contains('intro-on')) return Promise.resolve();
  return new Promise((done) => {
    const watch = new MutationObserver(() => {
      if (html.classList.contains('intro-on')) return;
      watch.disconnect();
      done();
    });
    watch.observe(html, { attributes: true, attributeFilter: ['class'] });
  });
}

function addLibraryCss() {
  if (document.querySelector('link[data-maplibre]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = LIBRARY_CSS;
  link.dataset.maplibre = '';
  document.head.append(link);
}

/**
 * Place the map: your country fitted above your photo, within MIN_ZOOM and MAX_ZOOM, with your
 * city's dot kept clear of the edges. With a "Map zoom:" line, your city in the middle instead.
 */
function frame(map, m) {
  if (!m.area) {
    map.jumpTo({ center: [m.point.lon, m.point.lat], zoom: m.zoom });
    return;
  }
  const [w, s, e, n] = m.area;
  const fit = map.cameraForBounds([[w, s], [e, n]], { padding: FIT_PADDING }); // how close
  const middle = map.cameraForBounds([[w, s], [e, n]]); // where
  if (!fit || !middle) return;
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  // the country's middle goes to the middle of the room left above your photo
  map.jumpTo({ center: middle.center, zoom: clamp(fit.zoom, MIN_ZOOM, MAX_ZOOM) });
  const room = { x: (FIT_PADDING.left + width - FIT_PADDING.right) / 2, y: (FIT_PADDING.top + height - FIT_PADDING.bottom) / 2 };
  map.jumpTo({ center: map.unproject([width - room.x, height - room.y]) });
  // then your city's dot, if it's too close to an edge, comes further in
  const centre = map.getCenter();
  const dot = map.project([m.point.lon + 360 * Math.round((centre.lng - m.point.lon) / 360), m.point.lat]);
  const side = Math.max(56, width * DOT_ROOM.side);
  const dx = Math.min(0, dot.x - side) + Math.max(0, dot.x - (width - side));
  const dy = Math.min(0, dot.y - DOT_ROOM.top) + Math.max(0, dot.y - (height - DOT_ROOM.bottom));
  if (dx || dy) map.jumpTo({ center: map.unproject([width / 2 + dx, height / 2 + dy]) });
}

async function drawMap(root, m, placed) {
  const container = root.querySelector('[data-map-canvas]');
  try {
    addLibraryCss();
    // the map library and the map style load side by side, straight away
    const [maplibregl, style] = await Promise.all([import(LIBRARY), loadStyle(currentTheme())]);
    await placed; // when the page looks the place up itself: its area first (a moment)
    const map = new maplibregl.Map({
      container,
      style,
      center: [m.point.lon, m.point.lat],
      zoom: m.zoom,
      attributionControl: false,
      // a picture, not something to drag or zoom: the cursor stays an ordinary arrow
      interactive: false,
    });
    // A picture the style needs but doesn't include (the dark style's town dots): draw a small dot
    // for those, and an empty picture for anything else, instead of a warning in the console.
    map.setMissingStyleImageResolver((id) => {
      if (map.hasImage(id)) return;
      const size = 11;
      const data = new Uint8Array(size * size * 4);
      if (/circle|dot/.test(id)) {
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const d = Math.hypot(x - 5, y - 5);
            const i = (y * size + x) * 4;
            data.set([150, 150, 150, d <= 3 ? 230 : d <= 4 ? 90 : 0], i);
          }
        }
      }
      map.addImage(id, { width: size, height: size, data });
    });
    m.reframe = () => frame(map, m);
    m.reframe();

    const dot = document.createElement('span');
    dot.className = 'map-dot';
    dot.innerHTML = '<span class="map-dot-ping"></span><span class="map-dot-core"></span>';
    new maplibregl.Marker({ element: dot }).setLngLat([m.point.lon, m.point.lat]).addTo(map);

    // Appear once everything is drawn (land, water and names together), never piece by piece
    const show = () => root.classList.add('is-ready');
    map.once('idle', show);
    setTimeout(show, SHOW_ANYWAY_MS);
    // A theme change: the map fades out (0.15 s), takes the new colours out of sight, and fades back
    // in once it's redrawn, instead of repainting piece by piece in front of the visitor
    onThemeChange(() => {
      root.classList.add('is-switching');
      const back = () => root.classList.remove('is-switching');
      Promise.all([loadStyle(currentTheme()), wait(160)])
        .then(([next]) => {
          map.setStyle(next);
          map.once('idle', back);
          setTimeout(back, SHOW_ANYWAY_MS);
        })
        .catch(back);
    });
    new ResizeObserver(() => {
      map.resize();
      m.reframe();
    }).observe(container);
  } catch (err) {
    // No map pictures (offline, or a very old browser): a plain panel with the dot still shows
    root.classList.add('is-ready', 'no-map');
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) console.warn('[portfolio] The map could not be drawn:', err);
  }
}

/** Wire up the map rendered by mapHtml(). */
export function initMap(root, m) {
  if (!root || !m) return;
  const placeLink = root.querySelector('[data-map-place]');
  const placeName = root.querySelector('[data-map-place-name]');
  const clock = root.querySelector('[data-map-time]');
  addTooltip(placeLink, 'Click to open in maps');
  addTooltip(clock, () => (m.timeZone ? timeDifference(m.timeZone) : ''));
  if (m.timeZone) startClock(clock, m.timeZone);

  // answers saved by an older version of this page (they held a big outline)
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('map:')) localStorage.removeItem(key);
  } catch {
    /* no storage */
  }

  let looked = Promise.resolve();
  if (!m.place || !m.timeZone || (m.wantArea && !m.area)) {
    looked = lookUp(m.point, m.name).then((found) => {
      if (m.wantArea && !m.area && found.area) {
        m.area = found.area;
        m.reframe?.(); // only when the map was drawn before the answer came
      }
      if (!m.place && found.place) {
        m.place = found.place;
        placeName.textContent = found.place;
      }
      if (!m.timeZone && found.timeZone) {
        m.timeZone = found.timeZone;
        startClock(clock, m.timeZone);
      }
    });
  }

  // The map starts loading straight away (it appears once it's completely drawn). During the
  // black-hole intro only its style is fetched; the drawing starts the moment the intro is over.
  loadStyle(currentTheme()).catch(() => {});
  const placed = Promise.race([looked, wait(LOOKUP_WAIT_MS)]);
  afterIntro().then(() => drawMap(root, m, placed));
}
