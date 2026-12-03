# Portfolio

A fast, single-page portfolio built from plain-text files: a black-hole intro, Steam Deck style skill
tiles, competitive-programming stats that refresh every day, an experience timeline, a 3D business card
over liquid glass, and smooth light and dark modes.

## Everything personal lives in one folder

All the details (name, text, links, pictures, CV, business card, judge stats) live in
[`content/`](content/). The code holds no names or links of its own: it reads that folder when the page
loads, and a robot copies the title, description and photo into the top of `index.html` for link
previews. To make the site yours, you only change files in `content/`.

**Read the guide book: [`content/README.md`](content/README.md).** It covers editing, pictures,
previewing, publishing, privacy, and sharing the project as a template.

## Quick start

1. Edit the files in `content/`, starting with `1-about.md`.
2. Preview on your computer: `node scripts/preview.mjs`, then open http://localhost:8000.
3. Push to GitHub and turn on Pages: **Settings > Pages > Deploy from a branch > `main` / root**.

## How it works

- **No build step, no frameworks, nothing to install.** Plain HTML, CSS and JavaScript, served as is
  by GitHub Pages. `assets/js/main.js` reads `content/` in the browser and builds the page;
  `assets/js/ui/site.js` fills in the tab title, description and icon.
- **Judge stats** are fetched every day by a GitHub Action
  ([`update-cp-stats.yml`](.github/workflows/update-cp-stats.yml), running
  [`scripts/fetch-cp-stats.mjs`](scripts/fetch-cp-stats.mjs)) and saved in `content/cp-stats.json`.
- **Content check:** every change to `content/` is checked for mistakes, including photos that still
  hold a GPS location ([`check-content.yml`](.github/workflows/check-content.yml),
  [`scripts/check-content.mjs`](scripts/check-content.mjs)).
- **Link previews:** [`update-preview.yml`](.github/workflows/update-preview.yml) runs
  [`scripts/update-preview.mjs`](scripts/update-preview.mjs) after each change to the site settings,
  About file or pictures.
- **Map:** the map in About is drawn with MapLibre GL, kept on the site itself in
  `assets/vendor/maplibre/`. A robot ([`scripts/update-map.mjs`](scripts/update-map.mjs), run by
  `update-preview.yml`) reads the Google Maps link in `content/1-about.md` and saves the place, time
  zone and the part of the country to show in `content/map.json`.
- **Business card:** your own 2-page PDF (`content/files/business-card.pdf`) is drawn as a 3D card with
  PDF.js, kept on the site itself in `assets/vendor/pdfjs/`.
- **Template copy:** [`scripts/make-template.mjs`](scripts/make-template.mjs) makes a clean copy with
  blank starter content and checks it for the owner's details.

## Credits

Fonts: the visitor's own system fonts. Logos: [Devicon](https://devicon.dev) (MIT),
[Simple Icons](https://simpleicons.org) (CC0) and [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT).
Icons: [Phosphor](https://phosphoricons.com) (MIT) in the navigation and [Lucide](https://lucide.dev) (ISC) elsewhere.
Theme-switch sound: [Kenney](https://kenney.nl) "UI Audio" (CC0).
PDF reader for the business card: [PDF.js](https://mozilla.github.io/pdf.js/) by Mozilla (Apache-2.0).
Map: [MapLibre GL JS](https://maplibre.org) (BSD-3-Clause), map pictures by [OpenFreeMap](https://openfreemap.org)
and [OpenMapTiles](https://openmaptiles.org), data © [OpenStreetMap](https://www.openstreetmap.org/copyright)
contributors; place names from [Nominatim](https://nominatim.org), time zones from [Open-Meteo](https://open-meteo.com).
Online-judge names and logos belong to their owners.
