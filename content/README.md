# The guide book

**This folder, `content`, is everything about you.** Your name, words, links, pictures, CV and
business card all live here and nowhere else. The rest of the project is the code: it reads this
folder and builds your site from it.

So to change your portfolio, you only ever change things in this folder: edit the text files, and
upload pictures and PDFs with the exact names below. You can't break the code from here. The worst a
typo can do is hide one item, and the checker (chapter 8) tells you which line to fix.

---

## Contents

1. [What's in this folder](#1-whats-in-this-folder)
2. [The basics: three kinds of lines](#2-the-basics-three-kinds-of-lines)
3. [Writing text](#3-writing-text)
4. [Each file, step by step](#4-each-file-step-by-step)
5. [Uploading pictures and files: exact names and places](#5-uploading-pictures-and-files-exact-names-and-places)
6. [Seeing your changes](#6-seeing-your-changes)
7. [Publishing](#7-publishing)
8. [Checking for mistakes](#8-checking-for-mistakes)
9. [Privacy and safety](#9-privacy-and-safety)
10. [Sharing your portfolio as a template](#10-sharing-your-portfolio-as-a-template)
11. [Changing the look (optional)](#11-changing-the-look-optional)
12. [Something's not right?](#12-somethings-not-right)
13. [Asking an AI assistant](#13-asking-an-ai-assistant)

---

## 1. What's in this folder

```text
content/
  0-site.md               browser-tab title, Google description, tab icon (all optional)
  1-about.md              name, greeting, photo, CV, the map, About text
  2-skills.md             skills, in groups
  3-problem-solving.md    online-judge usernames
  4-projects.md           projects
  5-experience.md         jobs, research, teaching, volunteering
  6-contact.md            contact text, email, LinkedIn, GitHub, business card
  images/                 every picture: photo, thumbnails, logos, icons
  files/                  your documents: cv.pdf and business-card.pdf
  cp-stats.json           judge ratings, filled in automatically every day (don't edit)
  map.json                your map's place, time zone and area, filled in automatically (don't edit)
  README.md               this guide
```

The numbers follow the page from top to bottom. Every text file starts with a short how-to note
between `<!--` and `-->`. The website ignores those notes; they're only there for you.

**Keep the file and folder names exactly as they are** (`1-about.md`, not `About.md`). The site looks
for them by name.

---

## 2. The basics: three kinds of lines

Every text file is made of three kinds of lines. That's the whole system.

```markdown
## Plant Doctor                       <- 1. a heading with ## starts a new item
Image: project-plant-doctor.jpg       <- 2. a "Label: value" line sets something
Link: https://github.com/your-account/plant-doctor

It tells you what's wrong with a plant from one photo.    <- 3. anything else is normal text
```

**1. `## Heading` starts a new item:** a project, a job, a skill group, a judge. Everything under it,
down to the next `##`, belongs to it. A single `#` at the top of a file, like `# Projects`, is that
section's heading on the page.

**2. `Label: value` lines set things** like a date, a link or a picture.
- Leave the value empty (`Photo:`) to hide that thing.
- Capitals don't matter (`image:` works like `Image:`), and common alternatives work too:
  `Company:` means `Organization:`, `Thumbnail:` means `Image:`, `Start:` means `From:`.
- **Any `Label: https://link` line becomes a button** with that label: `Paper: https://arxiv.org/abs/1234`
  shows a **Paper** button.

**3. Everything else is normal text**, written the way you'd write an email (chapter 3 shows the extras).

Two more things you'll use:
- **Notes to yourself:** anything between `<!--` and `-->` never appears on the site.
- **Drafts:** add `Draft: yes` to a project or a job and it only shows on your own computer (chapter 6),
  never on the live site. Delete the line to publish it.

---

## 3. Writing text

| You write | You get |
|---|---|
| `*italic*` | *italic* |
| `**bold**` | **bold** (but never in the About text, on purpose) |
| `[my paper](https://example.com)` | a link called "my paper" |
| `- something` at the start of a line | a bullet point |
| an empty line | a new paragraph |
| `:rocket:` or any emoji | an emoji |

Plain sentences are always fine.

---

## 4. Each file, step by step

### `content/0-site.md`: browser tab, Google and link previews

```markdown
Title: Sam Lee | Portfolio
Description: Computer science student who builds machine-learning tools.
Icon: SL
```

All three lines are optional; empty ones use a sensible default.
- **Title:** the name in the browser tab, in Google and in link previews. Empty: your Name from `1-about.md`.
- **Description:** one sentence for Google and link previews. Empty: the first sentence of your About text.
- **Icon:** the little picture in the browser tab. One or two letters (`Icon: SL`), or a square picture
  uploaded as `content/images/icon.png` (then write `Icon: icon.png`). Empty: the first letter of the
  name in your greeting.

When you share your link on LinkedIn, WhatsApp, Messenger or Discord, the preview shows your Title,
Description and photo. A robot on GitHub copies them into the site a minute after you change this
file, `1-about.md` or your photo, so you don't have to do anything.

### `content/1-about.md`: the first screen

```markdown
Name: Sam Lee
Greeting: Hi, I'm Sam
Photo: profile.jpg
CV: cv.pdf
Map: https://maps.app.goo.gl/your-link
Place:
Map zoom:

---

A few sentences about you, in plain English. *Italic* works.

A blank line starts a new paragraph.
```

- **Name:** your full name (browser tab, footer, link previews).
- **Greeting:** the big line above your About text.
- **Photo:** upload your photo as `content/images/profile.jpg` (square). Until it's there, your initials show.
- **CV:** upload your CV as `content/files/cv.pdf`. The Download CV box appears as soon as the file is
  there. A link works too: `CV: https://drive.google.com/...`
- **Your About text** goes under the `---` line.
- The Email, LinkedIn and GitHub boxes under your text come from `6-contact.md`.

**The map** sits above your photo like a cover photo, with your photo on its lower edge: a map of your
country with a pulsing dot on your city, a plane passing now and then, your local time on the top left
and the city's name on the top right. It's a picture: it doesn't move when dragged. Everything on it follows one line, `Map:`:
- **Paste a Google Maps link to your city**, wherever it is in the world. Open
  [Google Maps](https://maps.google.com), search for your city, press **Share**, then **Copy link**, and
  paste it after `Map:`. The city and the country are worked out from the link by themselves. Your
  country fits on the map without its far-away islands and territories (Paris shows France, not French
  Guiana), and a very big country such as the US, Canada or Russia shows the part around your city.
  A link to any place in your city works too, and so do coordinates, for example `Map: 38.7223, -9.1393`.
- The **place name** (top right) is found automatically, for example "Lisbon, Portugal". Clicking it opens
  your link in Google Maps; hovering shows "Click to open in maps". To show your own wording, write it
  after `Place:`.
- The **local time** (top left) is your city's time, also found automatically. Hovering shows how far
  ahead or behind the visitor is. If it's ever wrong, add a line such as `Time zone: Europe/Lisbon`.
- **Map zoom:** leave it empty so your country fits, or write a number to choose yourself: `5`
  shows a country, `8` a region, `11` a city.
- **No map?** Leave `Map:` empty.

Your link is opened once to see where it points, and the result (the spot, the city's name, the time
zone and the part of your country to show) is saved in `content/map.json`. A robot on GitHub does this
within a minute of a change, and the preview on your computer (chapter 6) does it as soon as you save
the file. Until then, the map shows the last place it knew.

### `content/2-skills.md`: skill tiles

```markdown
## Languages
- Python
- C++

## Tools & Platforms
- Git
- Docker

## Fields & Interests
- Machine Learning
```

- **Add a skill:** a new line like `- Rust`. Logos are found automatically for about 150 technologies
  (Rust, Go, TypeScript, PyTorch, TensorFlow, Docker, Linux, LaTeX, Figma, React, MySQL, Arduino and
  more), and fields such as Machine Learning, Robotics or Cybersecurity have icons too.
- **No logo found?** The tile shows two tidy letters. Or use your own picture: upload it as
  `content/images/skill-overleaf.png` and write `- Overleaf (icon: skill-overleaf.png)`.
- **New group:** another `## Group name` with skills under it. Groups show in the order of the file.

### `content/3-problem-solving.md`: online judges

```markdown
## Codeforces
Handle: your_username
```

- **Just write your username after `Handle:`.** Your peak rating, current rating, solved count and
  rating graph are fetched automatically every day.
- A judge with an empty Handle is hidden. The order of the blocks is the order of the buttons.
- **Beecrowd and CSES** can't be read automatically, so type your numbers. Their Handle is the number
  at the end of your profile link (`judge.beecrowd.com/en/profile/123456` gives `123456`):

  ```markdown
  ## Beecrowd
  Handle: 123456
  Solved: 250
  ```
- **Set any number yourself** and it always wins over the automatic one: `Peak rating: 1650`,
  `Rating: 1500`, `Solved: 420`, `Contests: 35`, `Rank: Specialist`, `Global rank: 1234`
- **Hide a judge for a while:** add `Hidden: yes`.
- **Another judge** (Toph, LightOJ, SPOJ, Kattis...): add a block with `Handle:`, `Link:` and your numbers.
- **Update right now** instead of waiting a day: on GitHub, open **Actions > Update problem-solving
  stats > Run workflow**. If your repository has no activity for 60 days, GitHub pauses this robot and
  emails you; click **Enable workflow** there to turn it back on.

### `content/4-projects.md`: project cards

**The "view more" link** sits on the right of the Projects heading and takes visitors to a page with
all your projects, for example a GitHub repository that lists them. Put its address on the
`View more:` line, right under `# Projects` at the top of the file:

```markdown
# Projects
View more: https://github.com/your-account/my-projects
```

It opens in a new tab. Leave the line empty to hide the link.

**To add a project**, copy this block, paste it into the file, and fill it in:

```markdown
## Plant Doctor
Kind: Research
Image: project-plant-doctor.jpg
Link: https://github.com/your-account/plant-doctor
Tags: Python, PyTorch
Date: Mar 2025

One or two sentences about what it does and why it matters.
```

- **Image:** your own thumbnail (a screenshot, a diagram, a photo). Upload it as
  `content/images/project-plant-doctor.jpg` (landscape, about 1200 x 750), then write its name as above.
  Until it's uploaded, a plain placeholder with an icon shows in its place.
- **Kind** (optional): the small label above the title, such as Research, Open source or Web app.
- **Link:** where the card goes when clicked. More buttons: any `Label: https://link` line, such as
  `Demo:`, `Paper:`, `Slides:` or `Video:`.
- **Badge** (optional): a small ribbon on the thumbnail, such as `Badge: Best Paper Award`.
- **Order:** the same as in the file, so put your best project first.

### `content/5-experience.md`: the timeline

Copy this block, paste it into the file, and fill it in:

```markdown
## Research Assistant
Organization: Example University
Type: Part-time
From: Jan 2025
To: Present
Logo: logo-example-university.png
Link: https://www.example.edu

- What you did, one point per line
- Another thing you're proud of
```

- **Logo:** your own picture of the organization's logo. Upload it as
  `content/images/logo-example-university.png` (square), then write its name as above. Until it's
  uploaded, the organization's initials show.
- **Dates** are month and year: `Jan 2025`, `January 2025`, `01/2025` and `2025-01` all work.
  `To: Present` (or no `To:` line) means you still do it. One line works too: `Date: Jan 2024 - Aug 2024`.
- **The order is automatic**, so add entries anywhere: current roles first, then the newest.
- **Several roles at one place** that sit next to each other share one logo on the timeline.
- **Optional:** `Type` shows in brackets after the role; `Link` makes the organization clickable; any
  `Label: https://link` line becomes a small button, such as `Certificate: https://...`
- **Keep it short:** two or three bullet points per role read best.

### `content/6-contact.md`: contact buttons

```markdown
# Contact
A short intro, shown under the heading.

Email: you@example.com
LinkedIn: your-linkedin-name
GitHub: your-github-name
```

- The buttons show side by side: **Card, Email, LinkedIn, GitHub**. LinkedIn and GitHub take a full
  link or just your username. On phones they show just their icons, so all four fit.
- **Email** opens up to offer Send and Copy. Your addresses are never written out on the page.
- **More buttons:** any `Label: https://link` line, for example `Facebook: https://facebook.com/your-account`.
  Put these above the `## Business card` line.

**Your business card** is the `## Business card` block at the bottom of the same file. The **Card** button opens your business card in 3D, floating over a glassy background. Visitors can
tilt it and click or tap it to flip it over.

**To use your own card design:**
1. Save your card as a PDF with **2 pages**: **page 1 is the front, page 2 is the back.** Make it
   horizontal (a normal card is 3.5 x 2 inches, or 85 x 55 mm) and leave out crop marks and bleed.
   The card on the site takes the exact shape of your PDF.
2. Name the file exactly **`business-card.pdf`**.
3. Upload it into **`content/files/`**, so its full path is **`content/files/business-card.pdf`**
   (chapter 5 shows how, click by click).

That's all: the block already says `PDF: business-card.pdf`. To change your card later, upload a new
`business-card.pdf` the same way; it replaces the old one.

**Until your PDF is uploaded**, a simple card is drawn from the other lines of the block:

```markdown
## Business card
PDF: business-card.pdf
Name: Sam Lee
Title: Computer Science & Engineering
Organization: Example University
Website: sam.example

A short line for the back of the card.
```

Name, Title and Organization go on the front; the sentence at the bottom and the Website go on the
back (empty Website: your site's own address). **No card at all?** Delete the whole block.

---

## 5. Uploading pictures and files: exact names and places

**Pictures go in `content/images/`. Documents go in `content/files/`.** Then you write the file's
name (just the name, not the folder) in the matching text file. Every picture is yours to make: the
site never creates thumbnails or logos for you. Until you upload one, a plain placeholder (projects)
or initials (photo, experience) show in its place.

| What | Name it | Full path | Then write | In |
|---|---|---|---|---|
| Your photo (square, about 600 x 600) | `profile.jpg` | `content/images/profile.jpg` | `Photo: profile.jpg` (already there) | `1-about.md` |
| Your CV | `cv.pdf` | `content/files/cv.pdf` | `CV: cv.pdf` (already there) | `1-about.md` |
| Your business card (2 pages) | `business-card.pdf` | `content/files/business-card.pdf` | `PDF: business-card.pdf` (already there) | `6-contact.md` |
| A project thumbnail (landscape, about 1200 x 750) | `project-<name>.jpg` | `content/images/project-plant-doctor.jpg` | `Image: project-plant-doctor.jpg` | `4-projects.md` |
| An organization's logo (square) | `logo-<organization>.png` | `content/images/logo-example-university.png` | `Logo: logo-example-university.png` | `5-experience.md` |
| A skill icon, if no logo is found | `skill-<name>.png` | `content/images/skill-overleaf.png` | `- Overleaf (icon: skill-overleaf.png)` | `2-skills.md` |
| Browser-tab icon (optional, square) | `icon.png` | `content/images/icon.png` | `Icon: icon.png` | `0-site.md` |

**Naming rules**
- Use lowercase letters, numbers and dashes only: `project-plant-doctor.jpg`, not `Plant Doctor FINAL (2).JPG`.
- Keep the right ending: `.jpg`, `.png`, `.webp` or `.svg` for pictures, `.pdf` for documents.
- The name you write must match the file **exactly**, letter for letter.
- iPhone photos (`.heic`) don't show in most browsers: save them as JPG first.
- Keep pictures under about 500 KB so the site stays fast ([squoosh.app](https://squoosh.app) shrinks them).
- Remove the location from photos first (chapter 9).

**How to upload on the GitHub website**
1. Open your repository on GitHub: `https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY`
2. Click the **`content`** folder, then **`images`** (for pictures) or **`files`** (for PDFs).
   The address now ends in `/tree/main/content/images` or `/tree/main/content/files`.
3. Click **Add file** (top right), then **Upload files**.
4. Drag your file in. It must already have the right name.
5. Click **Commit changes**.

Uploading a file with the same name replaces the old one. Your site updates about a minute later.

**How to add it on your computer**
1. Rename the file (for example to `business-card.pdf`).
2. Open your portfolio project folder (the one that contains `index.html`), then **`content`**, then
   **`images`** or **`files`**, and copy the file in.
3. Check it in the preview (chapter 6), then publish (chapter 7).

---

## 6. Seeing your changes

**On the live site:** after you publish (chapter 7), wait about a minute, then refresh.

**On your computer, before publishing** (drafts show here too). Open a terminal in the portfolio
project folder and run:

```bash
node scripts/preview.mjs
```

then open **http://localhost:8000**. Leave it running while you work: save a file, refresh the page,
and the change is there. Stop it with `Ctrl + C`. It needs [Node.js](https://nodejs.org).

Double-clicking `index.html` doesn't work: browsers don't let a page opened that way read this folder.

---

## 7. Publishing

Your site is published from your GitHub repository: whatever is in its `main` branch is what the
world sees.

**Option A, on the GitHub website (nothing to install):** open a file in `content`, click the
**pencil** icon, make your change, then **Commit changes**. To upload pictures and PDFs, see chapter 5.

**Option B, from your computer:** in a terminal in the portfolio project folder:

```bash
git pull
git add content
git commit -m "Update my projects"
git push
```

`git pull` first collects what the robots saved in the meantime (your daily judge ratings and link
previews). GitHub Desktop does the same with buttons: **Fetch origin** and **Pull**, then write a
summary, **Commit to main**, and **Push origin**.

After each change, GitHub publishes the site in about a minute, and the robots run by themselves:
one checks your content for mistakes (chapter 8), one refreshes your judge ratings every day, and one
keeps your link previews up to date.

---

## 8. Checking for mistakes

Run this in the portfolio project folder:

```bash
node scripts/check-content.mjs
```

It lists problems by file and line: a picture name that doesn't match, a date it can't read, a photo
that still holds its location, a missing business-card PDF, a placeholder email. Lines starting with
`✗` are real problems; lines starting with `⚠` are reminders. The same check runs on GitHub after every
change to this folder. If it finds a real problem, GitHub emails you ("Run failed: Check content") and
says exactly what to fix. Your live site keeps working either way.

---

## 9. Privacy and safety

**What's public:** everything in your repository, this folder included (drafts too), can be read by
anyone, and the website shows it to every visitor. That's how a portfolio works. So only put here
what you're happy for the world to see.

**Never put these here:** passwords, keys or tokens, your phone number, home address, ID or passport
numbers, or private documents.

**Your map:** the `Map:` line in `1-about.md` is public, so link to your city, not your home or a
specific building.

**Your email:** the site never writes your address on the page, which stops simple robots. Anyone can
still read it in `6-contact.md`, so use an address you're happy to have public.

**Photos carry hidden location data.** Phone cameras usually save the exact place a photo was taken
(GPS) inside the file, and anyone who downloads the picture can read it. Remove it before uploading:
- **Windows:** right-click the photo > **Properties** > **Details** > **Remove Properties and Personal
  Information** > **Create a copy with all possible properties removed**, then upload the copy.
- **Mac:** open the photo in **Preview** > **Tools** > **Show Inspector** > the **GPS** tab >
  **Remove Location Info**, then save.
- **Phone:** turn off location for the camera (iPhone: **Settings > Privacy & Security > Location
  Services > Camera > Never**; Android: the camera app's settings, **Location tags** off).

The checker (chapter 8) flags any picture in `content/images/` that still holds a location.

**Your commits** record a name and an email, and both are public. Keep the email private: in a terminal,
`git config user.email` should end with `@users.noreply.github.com`, and on GitHub, **Settings > Emails**
should have **Keep my email addresses private** ticked.

---

## 10. Sharing your portfolio as a template

To give this portfolio to a friend, or publish it for anyone to use, run:

```bash
node scripts/make-template.mjs
```

It makes a clean copy next to your project (in a folder called `portfolio-template`): all the code,
the same instructions, and blank starter content ("Your Name", an example project), with no pictures,
no CV, no card and no stats. It then searches every file of the copy for your name, email, links and
handles, and tells you if any are left. Then:

1. Create a **new** repository on GitHub, for example `portfolio-template`.
2. Put the copy in it (the script prints the exact steps for GitHub Desktop and for git).
3. In the new repository's **Settings**, tick **Template repository**, so others can press
   **Use this template**.

---

## 11. Changing the look (optional)

These live in the code, outside this folder. They're safe to change, one number at a time.

- **Colours:** the "Design tokens" at the top of `assets/css/style.css`: `:root` for light mode and
  `[data-theme='dark']` for dark mode (`--bg` is the page, `--text` the text, `--border` the lines).
- **Size of the lower sections:** `--section-scale: 0.9` in the same place (`1` is full size).
- **Background dots:** `assets/js/ui/particles.js`. `COUNT` is how many, `SPEED` how fast.
- **Theme-switch sound:** `SWITCH_VOLUME` at the top of `assets/js/ui/sound.js` (`0` turns it off).
- **Vibration on the skill tiles (phones):** `assets/js/ui/haptics.js`. `TICK_MS` is the length,
  `HAPTICS = false` turns it off.
- **Black-hole intro** (plays the first time someone opens your site in a tab): change `var INTRO = true`
  to `false` near the top of `index.html` to turn it off.
- **Rainbow glow at the top:** the `top-glow` line near the top of `index.html`; delete it to remove it.
- **Fonts** are each visitor's own system font, so there are no font files to change.

---

## 12. Something's not right?

| Problem | What to do |
|---|---|
| My change doesn't show | Wait a minute and refresh. Still old? Hard refresh: `Ctrl + Shift + R` (`Cmd + Shift + R` on a Mac). On GitHub, the **Actions** tab shows "pages build and deployment"; wait for its green tick. |
| A picture doesn't show | Is it in `content/images/`? Does the name match exactly, including `.jpg` or `.png` and capitals? |
| My business card still shows the simple design | Is the PDF at exactly `content/files/business-card.pdf`? Run the checker (chapter 8). |
| The back of my card is the simple design | Your PDF has only one page. Page 2 is the back. |
| A link preview shows old details | LinkedIn and others remember previews for a while. On LinkedIn, paste your link into the Post Inspector (linkedin.com/post-inspector) to refresh it. |
| An item is missing | Does it start with `## `? Does it have `Draft: yes` or `Hidden: yes`? |
| "view more" doesn't show | The `View more:` line in `4-projects.md` needs a full link, starting with `https://`. |
| A section says "Couldn't load" | A file in this folder was renamed or deleted. The names must stay exactly as in chapter 1. |
| A date looks wrong | Use month and year: `Jan 2025`. |
| The map shows the wrong place | Copy the link again from Google Maps (Share, then Copy link). With coordinates, latitude comes first. Run the checker (chapter 8). |
| The map still shows my old city | On your computer, keep the preview running (it updates the map when you save); on GitHub, wait a minute for the robot. |
| The map's clock shows the wrong time | Add a line like `Time zone: Europe/Lisbon` in `1-about.md`. |
| Judge numbers aren't updating | Open **Actions > Update problem-solving stats**, look at the latest run, and check the spelling of your handle. You can always type numbers yourself. |
| `git push` is rejected | A robot saved something first. Run `git pull`, then `git push` again. |
| An email "Run failed: Check content" | Open it: it names the file, the line, and what to fix. |
| I want to undo a change | On GitHub, open the file, click **History**, open the version before your change and copy its text back. |

---

## 13. Asking an AI assistant

You can ask an AI coding assistant (such as Claude Code, opened in your portfolio project) to make
changes for you, in plain words:

- *"Add a project called Plant Doctor, link https://github.com/your-account/plant-doctor, tags Python and
  TensorFlow, with project-plant-doctor.jpg as the thumbnail."*
- *"Add my new role: Teaching Assistant at Example University since Feb 2026, part-time."*
- *"My Codeforces handle is my_handle. Add it."*
- *"Remove the location data from content/images/profile.jpg."*
- *"Make the background dots a little slower."*

It edits the right file in the right format; then you check it in the preview and publish.

---

<sub>How it works, for the curious: `index.html` loads `assets/js/main.js`, which reads the files in
this folder and builds the page from them. `scripts/update-preview.mjs` copies your title,
description and photo into the top of `index.html` for link previews, `scripts/update-map.mjs` saves
your map's place and time zone in `map.json`, and the robots in `.github/workflows/` run them, the
checker and the judge-rating update. There are no frameworks and no
build step; your business card PDF is drawn by PDF.js (`assets/vendor/pdfjs/`) and the map by MapLibre
(`assets/vendor/maplibre/`), with map pictures from OpenFreeMap and OpenStreetMap data.</sub>
