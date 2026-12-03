# CLAUDE.md: notes for AI assistants working on this repo

A personal portfolio, hosted on **GitHub Pages** (branch `main`, repo root, "Deploy from a branch").
The owner is a CS researcher, not a web developer, so **content must stay editable as plain text**, and
`content/README.md` (the "guide book") is their manual. Keep it in sync with any behaviour you change.
The owner also wants to share the code as a template, so **nothing personal may live outside `content/`**
(see Hard constraints).

## What the owner wants (read before changing the design)

- **Every part of the design was chosen by the owner, piece by piece.** Don't "harmonise" a part toward a
  different style unless asked. The pieces:
  - Colours: a neutral palette (light `#fafafa` / text `#0a0a0a`, dark `#0a0a0a` / text `#fafafa`, greys
    `#737373`, `#a3a3a3`, borders `#e5e5e5` / `#262626`; no brand accent).
  - Screen fit: About, Experience and Contact in a narrow centred column (`--narrow`).
  - The sun/moon toggle at the top right that scrolls away with the page, with a soft switch click: Kenney's
    CC0 `switch32` (UI Audio pack), slowed to 0.85 and given +10 dB of low end, saved as
    `assets/sounds/switch.wav` and played at volume 0.05. An earlier synthesized click was rejected.
  - The "Last updated" footer line.
  - The Experience timeline (vertical line with logos, organization, roles with the dates on the right). The
    timeline and the dates on the side are the parts the owner cares most about.
  - The centred floating section bar with Phosphor icons and labels (icons only on phones; the labels in the
    system font at regular weight), the Steam Deck style skill tiles with a light haptic tick when tapped on a
    phone, the black-hole intro, the map above the photo in About, the 3D business card in Contact (flies out
    of its button, flips on click, leans toward the pointer, over a full-screen "liquid glass" backdrop), and
    four equal boxes under the About text (Download CV, Email, LinkedIn, GitHub).
- **No other people's sites in the repo.** The owner asked (2026-12-03) that nothing from other portfolios
  shows anywhere in the project: no names of or links to them, no screenshots, no copied code or files, in
  code, comments, docs or content. Describe design choices on their own terms.
- **Keep the existing dynamics and feel.** The owner rejected a redesign that removed animations. Keep: the
  gliding nav indicator and the labels brightening on hover (the owner removed the up-and-down text roll), the theme change that rises from the bottom (`theme-rise`, View
  Transitions with a cross-fade fallback), the Steam Deck skill tiles (lift, tilt, glare, light sweep, brand-colour
  glow, dimming of other tiles, D-pad arrow keys, haptic tick), expanding judge tabs, count-up numbers, chart draw-in, card
  hover lifts, the contact buttons' hover and opening animations, the avatar's slowly turning dashed ring (the
  owner removed its two orbiting dots), and scroll reveals.
- **Typography** (the owner chose it element by element): the system font stack (`--font` = `--font-system`)
  everywhere and the system monospace (`--font-mono`) for keyboard keys and code. Section headings are bordered
  label chips (`.section-title`, 17px; the owner found 13px too small), and every section box (Skills deck, cards, timeline, contact buttons) shares the chip's corner, `--radius`; small labels are 12px
  medium in normal case (no uppercase eyebrows); card titles are medium weight; links such as "View all stats"
  stay semi-bold; dates use tabular figures. Nothing in the About section is bold (the owner tried a semi-bold greeting
  and reverted it); its paragraph is justified (italics stay). No web fonts are loaded.
- **Size:** everything from Skills down to the footer is drawn at 90% (`zoom: var(--section-scale)`). Container
  gutters are divided by the scale so edges still line up, and the Experience column is compensated so it stays
  exactly as wide as About (verified to the pixel from 320 to 1920px).
- **Widths:** Skills, Problem Solving and Projects use `--wide` (1120px, so 1008px on screen at 90%; the owner
  asked twice for them a little narrower than the old 1240px); the footer and the light/dark toggle's row keep
  `--container` (1240px). About, Experience and Contact use the narrow one (`--narrow`). Phones get the full width.
- **Section subtitles:** only Contact has one. The other sections have none on purpose (the code still renders
  an intro line if one is added to a content file).
- The only background effects are the particles and the soft colour glow at the very top (`.top-glow` in
  style.css, markup in index.html: a slowly turning colour wheel seen through a wash and three diagonal beams;
  50% opacity in light mode, 30% in dark). No other colour blobs or gradient placeholders.
- Particles (`assets/js/ui/particles.js`): 50 dots, hidden under 640px, still under reduced motion, renewed on
  a theme change. Each frame a dot moves by its own speed (up to 0.1 x `SPEED` px per frame on each axis;
  `SPEED = 2` is about 9 px/s on average at 60 Hz), fades in by 0.08, fades out within 20px of the screen's
  edges and leans toward the mouse (up to 5.5% of the mouse's distance from the centre). The owner tried
  `SPEED = 10` (about 45 px/s), found it too fast and asked to go back to 2.
- **Black-hole intro** (`assets/js/ui/intro.js`, "Black-hole intro" in style.css, decision in the inline script in
  index.html): plays only on a fresh navigation in a new tab (sessionStorage `introSeen`), never on reload,
  back/forward, `#section` links, hidden tabs or reduced motion. The black hole is pure CSS so it shows on the
  first paint; the page grows out of it once `main.js` has rendered the content (at least 0.15 s, at most
  1.2 s, opening 0.45 s; the owner asked twice for it faster: measured gone 0.73 s after the page starts
  loading, was 1.37 s), scrolling is blocked meanwhile, a click skips it, and a 4 s failsafe removes it if
  scripts fail. `main` gets `will-change` while it's on, and the map library only starts once it's over
  (`afterIntro()` in map.js): starting MapLibre during the opening made it stutter. Colours are layered gradients (white-hot, gold, orange, rose, violet over a
  violet and blue nebula); the owner found flat colours too solid. `var INTRO = true` in index.html switches
  it off.
- **No "AI giveaways"** in anything a person reads: no em or en dashes (use commas, colons, full stops, or a plain
  hyphen in date ranges such as "Jan 2025 - Present"), no emoji in copy or docs, no typographic quotes or ellipsis
  characters, no decorative arrows or box-drawing banners in comments.
- Navigation icons come from **Phosphor** (regular weight); other UI icons are Lucide. Both are generated into
  `assets/js/ui/icons.js`.
- Projects: four cards per row on desktop, full 16:10 thumbnails. Thumbnails and experience logos are always the
  owner's own pictures (never generate or add them); a missing one shows the placeholder or initials, and the
  checker only warns. `View more:` at the top of `4-projects.md` (doc-level field `more`) shows a "view more"
  link with an arrow on the right of the Projects heading (light weight, 8px gap, 20px Lucide arrow-right,
  muted grey that turns to the text colour on hover over 0.15s, no underline); it opens in a new tab and
  hides when the line is empty.

## Hard constraints

- **No personal data outside `content/`.** The owner asked for this explicitly. Code, docs, comments,
  workflows and examples must not contain the owner's name, aliases, links, handles, email, university,
  location or site address. The one exception is generated: the link-preview block in `index.html`
  between `<!-- preview:start -->` and `<!-- preview:end -->` (title, description, `og:` tags, photo),
  written from `content/0-site.md` and `content/1-about.md` by `scripts/update-preview.mjs`, which
  `.github/workflows/update-preview.yml` runs on every relevant push (the owner wants LinkedIn/WhatsApp
  previews to show their details; crawlers don't run JS). Never hand-edit that block. At runtime
  `assets/js/ui/site.js` also sets the title, description, footer name and tab icon. Use placeholders
  (Your Name, Sam Lee, Example University, `logo-example-university.png`, `github.com/your-account/...`,
  `you@example.com`) in examples.
  `node scripts/make-template.mjs <folder>` builds a template copy (regenerating the preview block from
  starter content) and scans it for the owner's details; it exits 1 if any are found.
- **Uploads use fixed names and folders** (documented in every content file header, `content/images/README.md`,
  `content/files/README.md` and chapter 5 of the guide): `content/images/profile.jpg`, `content/files/cv.pdf`,
  `content/files/business-card.pdf`, `content/images/project-<name>.jpg`, `content/images/logo-<organization>.png`,
  `content/images/skill-<name>.png`, `content/images/icon.png`. Lowercase, dashes, no spaces. The owner asked
  for exact full paths in every instruction, never a vague "put it here".
- **No build step, no frameworks, no npm dependencies.** Vanilla ES modules and one CSS file. Node is only used by
  the scripts in `scripts/` (built-in modules only, Node 20 or newer).
- The site is served from a **sub-path** (`/portfolio/`): every URL in HTML, CSS and JS must be **relative**
  (`assets/...`, `content/...`). Never start one with `/`.
- `.nojekyll` must stay (GitHub Pages must serve files as they are).
- Single page with sections in this fixed order: About, Skills, Problem Solving, Projects, Experience, Contact.

## Where things live

| Path | Purpose |
|---|---|
| `content/0-site.md` to `6-contact.md` | **All user-editable content** (the only files the owner edits). `0-site.md` (Title, Description, Icon) is optional |
| `content/images/`, `content/files/` | Uploaded pictures and the CV. Bare file names in content files resolve here |
| `content/cp-stats.json` | Judge stats written by the daily workflow (not edited by hand) |
| `content/README.md` | The owner's guide book (rendered by GitHub under the folder listing) |
| `assets/js/core/parse.js` | The content-format parser and **field schemas/aliases** (`SCHEMAS`), shared with Node |
| `assets/js/core/dates.js` | Month-Year parsing, date ranges, experience sort order, shared with Node |
| `assets/js/core/markdown.js` | Small safe Markdown renderer (escapes everything first) |
| `assets/js/data/judges.js` | Online-judge registry: names, aliases, profile URLs, rating tiers and colours |
| `assets/js/data/skills.js` | Skill name to logo and brand colour (with a Devicon CDN fallback) |
| `assets/js/sections/*.js` | One renderer per section |
| `assets/js/ui/*.js` | Theme toggle, navigation, particles, switch sound, haptics, business card, site title/description/icon (`site.js`), "Last updated", effects, generated icon set |
| `scripts/fetch-cp-stats.mjs` | Fetches CP stats into `content/cp-stats.json` (run daily by `.github/workflows/update-cp-stats.yml`) |
| `scripts/check-content.mjs` | Validates content files (run on push by `.github/workflows/check-content.yml`); photos with GPS data are errors |
| `scripts/preview.mjs` | Local preview server (127.0.0.1 only, `Cache-Control: no-store`, sends `Last-Modified`, refuses dot paths) |
| `scripts/make-template.mjs` | Copies the code with blank starter content to a folder outside the repo and scans it for the owner's details |
| `scripts/update-preview.mjs` | Writes the link-preview block of `index.html` from content (run by `.github/workflows/update-preview.yml`) |
| `assets/vendor/pdfjs/` | PDF.js 6.5.438 legacy build (Apache-2.0), verified against the npm sha512, self-hosted; lazy-loaded only for the card PDF |
| `assets/vendor/maplibre/` | MapLibre GL 6.19.0 ESM build + worker + CSS (BSD-3-Clause), verified, self-hosted; draws the About map |
| `scripts/update-map.mjs` | Writes `content/map.json` (the map link's spot, "City, Country", time zone and the part of the country to show); run by `update-preview.yml` |

## The content format ("simple blocks")

```
# Section title          (optional)
Intro text               (optional, Markdown)

## Item title            (starts an item)
Key: value               (a field, only if the key is in SCHEMAS for that file or the value is a URL)
Body text...             (Markdown)
```

- `<!-- comments -->` are stripped (line breaks kept, so line numbers stay correct).
- Unknown `Label: https://...` lines become links labelled `Label`.
- `Draft: yes` makes an item render only in local preview (`localhost`, `127.0.0.1`, `file:`, or `?drafts`).
- Projects have an optional `Kind:` (label above the title; it also picks the placeholder icon when there's no image).
- To add a new field: add it (and its aliases) to `SCHEMAS` in `parse.js`, use it in the section renderer,
  validate it in `check-content.mjs`, and document it in `content/README.md` and in the content file's comment
  header (and in the starter text in `scripts/make-template.mjs` if the template should show it).

## Behaviour the owner explicitly asked for

- Skills: logos only, name on hover, tactile Steam Deck style grid with small tiles (icon fills about 80%) in a
  compact panel (the owner found the spacing too loose), no item counts. Groups: Languages, Tools & Platforms,
  Fields & Interests. No sound: the owner replaced the keyboard "thock" with a light haptic tick on phones
  (`ui/haptics.js`, nothing on computers). Android uses `navigator.vibrate`; iPhones have no Vibration API, so
  each tile gets an invisible `<label>` on top tied to a hidden `<input type="checkbox" switch>`, whose toggle
  Safari answers with a tick. Since iOS 26.5 a switch flipped by code no longer ticks, so the visitor's own tap
  must land on that label. The tick comes with the completed tap (click), never on touch-down, so a scroll that
  starts on a tile doesn't buzz.
- Problem Solving: peak rating and a toggle between judges (Codeforces, CodeChef, AtCoder, LeetCode, HackerRank,
  Beecrowd, CSES, VJudge). Beecrowd and CSES can't be scraped (bot wall, login), so their numbers are typed into the
  content file. Typed numbers always override fetched ones. Fetched stats are ignored if the handle in the content
  file changed.
- Experience: Month-Year dates only; the timeline is kept short (no durations, locations, modes or
  skill chips); sort order is ongoing first, then end date descending, start date descending, then
  **alphabetical** for identical dates; consecutive roles at the same organization share one logo on the line.
- Contact uses the narrow column (like About and Experience): title, justified description, then the buttons
  side by side. LinkedIn and GitHub are plain links that open directly (the owner didn't want an extra step).
  Email opens up (flex-grow animation, the others shrink to icons) to show Send and Copy; Escape or a click
  elsewhere closes it. With four or more buttons, a column under 500px shows icons only (container query).
- Contact order: Card, Email, LinkedIn, GitHub (the owner put Card first). Addresses and handles are never shown
  as text. The About boxes stay Download CV, Email, LinkedIn, GitHub (no Card there).
- Business card (`ui/business-card.js`, styles under "Business card" in style.css, data from the
  `## Business card` block at the bottom of `content/6-contact.md` (`findCardBlock()`, fields in
  `SCHEMAS.contact.itemFields`; the owner wants it there, not in a separate file; no block, no Card button). The owner designs their own card and uploads it as a
  2-page PDF (page 1 front, page 2 back) at `content/files/business-card.pdf`; `preparePdf()` HEAD-checks it
  (no PDF: PDF.js is never loaded), renders both pages with PDF.js into canvases (warm-up on hover/focus/
  pointerdown of the Card button; the button pulses `is-busy` while waiting, max 8 s), sets `--ratio` on
  `.bcv` to the PDF's shape, samples the paper colour for `--bc-edge`, and puts the page text in `sr-only`
  spans. Fallbacks: `Front:`/`Back:` pictures, then the built-in design from Name/Title/Organization/Website
  and the body text (a 1-page PDF uses the built-in back). Default shape 1.75:1, built as a CSS 3D slab
  (two faces, four edges). It flies out of the Card button, floats (bob and
  sway), leans up to 10 degrees toward the pointer or a held finger, and flips on click, tap, Enter or Space
  (a spring, so repeated clicks keep momentum). A drag never flips it, as the owner asked. The overlay is
  appended to `body` (not inside the zoomed section), makes the rest of the page `inert`, locks scrolling
  (`overflow: hidden` plus `scrollbar-gutter: stable`, so nothing shifts), traps Tab between card and close,
  and returns focus to the button. Background: "liquid glass" over the whole screen: backdrop blur, tint, rim
  light, faint prism edge and drifting light; Chromium also gets `backdrop-filter: url(#bcv-bend)`, an SVG
  displacement map drawn on a canvas (thick magnifying rim plus gentle ripples). Fade only `.bcv-glass`
  itself: an opacity or filter on any ancestor would cut the page out of its backdrop. Card colours invert
  with the theme; the emblem is a small copy of the intro's black hole. Optional `Front:`/`Back:` pictures
  replace the designed faces (falling back if missing). Reduced motion: fade in, instant flip, no lean.
- "Last updated" in the footer comes from the GitHub API (newest non-robot commit, cached an hour); local preview
  uses the newest content file's Last-Modified header.
- Section bar highlight (`nav.js`): the topmost section that starts on screen above a line 40% down the
  screen, else the section that line is in (top of page: About; bottom: Contact). A short section (such as
  Problem Solving with no handles) stays lit after it is clicked.
- A refresh always starts at the top (About). `index.html` sets `scrollRestoration` to manual on reloads and drops
  any `#section` from the address; the section bar doesn't add `#section` to the address when clicked (nav.js
  strips it on `hashchange`); `main.js` scrolls back to the top after rendering because Chrome remembers the old
  target. Shared links like `.../#projects` still open at that section on a fresh visit.
- Map above the photo (`ui/map.js`, "Map above the photo" in style.css): 192px tall,
  full column width, rounded top 12px, 28px under the section bar (`.hero:has(.about-map)`, 20px to 28px
  by width; the owner found the old 76px too big); MapLibre GL 6.19.0 (self-hosted, verified, loaded
  at once, or right after the intro) with keyless OpenFreeMap styles: `positron` (water and parks recoloured
  blue and green) in light mode, `dark` in dark mode; labels forced to English;
  highway-shield layers and fill patterns removed (they warn in MapLibre 6). Details: sky-blue
  10px dot with a 3s ping, 64px bottom fade (transparent to the page colour; dark: through a 45% dark tint),
  a plane every 30s (own SVG art; it stays visible on hover; the owner removed an earlier cloud effect),
  monospace chips (`bg/80`, 4px radius, 6px 8px, 14px, muted, tabular) at 8px: clock top left and place top
  right (the owner swapped them; MapPin, opens Google Maps, tooltip "Click to open in maps"), clock ("02:00 PM GMT+1",
  blinking colon, tooltip "You're +12:00 hours ahead"). Tooltips (`ui/tooltip.js`): 700ms
  delay, page-coloured box, border, 6px radius, shadow, fade and zoom from 95%. The map is `interactive: false`
  (no dragging, normal cursor: the owner found the grab cursor misleading). No (i) button on the map and no credit line in the footer: the owner removed both (2026-12-03),
  knowing OpenStreetMap's and OpenMapTiles' licences ask for visible credit. The photo overlaps the map's bottom edge like a profile picture on a cover photo
  (`.about-map + .about-avatar`: margin-top -56px, -48px on phones; the dashed orbit circle filled with
  `--bg` cuts the notch). Appearing: the canvas stays hidden until MapLibre's `idle` (everything drawn,
  labels included; 4 s fallback), then fades in (0.7 s) while settling from scale 1.06 (1.2 s); the owner
  found the old fade at `load` clunky (tiles popped in). A theme change fades it out (0.15 s, `is-switching`),
  sets the new style once faded, and fades it back in at `idle` (it used to repaint piece by piece).
  View ("any country", the owner's request): the country's main area is fitted with padding {8, 8, 56, 8}
  so it sits above the photo, zoom kept within 3 to 10; the city's dot is then kept at least 60px from
  the top, 80px from the bottom and 22% of the width from the sides. Main area (`mainArea()` in
  `core/geo.js`): from the Nominatim country polygon (zoom=3, simplified 0.1, at most about 25 KB), the
  part containing the point plus parts chained within 250 km, kept whole across the date line (Paris:
  France without French Guiana; New York: no Alaska or Hawaii; Lisbon: no Azores; Fiji in one piece).
  No blue outline: the owner asked to remove it (country borders in the styles are still darkened).
  Place name ("City, Country", or just "Singapore"): Nominatim reverse zoom=10, cleaned by
  `shortPlaceName()` ("Special Capital Region of Jakarta" to Jakarta, "Lagos State" to Lagos, "Greater
  London" to London); when the Google link names a place, a Nominatim search for that name (same country,
  place_rank 5 to 18, covering the pin) wins, since pins sit in wards (Tokyo's pin is in Suginami).
  Data: `Map:` in `1-about.md` (the owner's choice: a Google Maps share link to their city, such as
  maps.app.goo.gl/...; coordinates or a full google.com/maps link also work; `Coordinates:` is an alias),
  plus optional `Place:`, `Map zoom:` (empty means fit the country) and `Time zone:`; `core/geo.js` reads
  them. A short link can't be expanded in a browser (no CORS), so `scripts/update-map.mjs` opens it
  (redirect: manual, up to 6 Location hops, a consent.google.com `continue=` is followed; Google's pages
  are never fetched), takes the pin (`!3d..!4d..`, else `@lat,lon`, else `q=lat,lon`); a link with no
  coordinates (phone-app links are `maps.google.com/?q=Name,+Address&ftid=...`) is found by a Nominatim
  search, dropping leading parts until something matches. It saves `content/map.json` {format: 2,
  source, point, place, timeZone, area, updatedAt} (about 300 bytes); `findPlace()` in `core/geo.js` does
  the look-ups for both the robot and the page (Nominatim calls 1.1 s apart, as its policy allows one per
  second; failed calls are retried after 2 s and 4 s; the robot never saves a half answer). It runs from
  `update-preview.yml` and from `scripts/preview.mjs` (at start and when `1-about.md` is saved).
  The page uses map.json when its `source` equals the Map line; for coordinates or a full link with
  coordinates it looks things up itself (cached in localStorage as `map2:lat,lon`; old `map:` keys are
  removed) and waits up to 3 s for that before drawing; for a short link or a link without coordinates
  not yet looked up it shows the last saved map.
  The dark style's missing town icons are drawn via `map.setMissingStyleImageResolver` (MapLibre 6 API).
  No Map line, no map. Link to a city, never a home (public).
- Deferred by the owner: an "AI version of me" chat.

## Checking your work

```bash
node scripts/preview.mjs              # then open http://localhost:8000 (drafts are visible locally; no stale cache)
node scripts/check-content.mjs        # content lint (exits with 1 on errors)
node scripts/fetch-cp-stats.mjs       # refresh content/cp-stats.json (CP_CONTENT / CP_OUT env vars override paths)
node scripts/make-template.mjs /tmp/x # template copy + personal-data scan (folder must be outside the repo)
```

There are no automated tests in the repo. After changing JS or CSS, load the page in light and dark mode at desktop
width and at about 390px and 320px (the phone section bar must not touch the theme toggle), and check the browser
console. Respect `prefers-reduced-motion` (particles stay still, animations stop).

## Don'ts

- Don't commit secrets or tokens. Don't add analytics or trackers without asking.
- Don't put the owner's personal details anywhere they didn't provide them.
- Don't rename the content files: `main.js` loads them by name (the `FILES` map).
