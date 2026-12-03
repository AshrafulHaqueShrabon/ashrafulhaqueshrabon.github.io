# content/images: all your pictures

Every picture on your site lives in this folder. A content file then points to it by its
file name, for example `Photo: profile.jpg`.

| Picture | Name it | Full path | Then write (in which file) |
|---|---|---|---|
| Your photo (square, about 600 x 600) | `profile.jpg` | `content/images/profile.jpg` | `Photo: profile.jpg` in `content/1-about.md` |
| A project thumbnail (landscape, about 1200 x 750) | `project-<name>.jpg` | `content/images/project-plant-doctor.jpg` | `Image: project-plant-doctor.jpg` under that project in `content/4-projects.md` |
| An organization's logo (square) | `logo-<organization>.png` | `content/images/logo-example-university.png` | `Logo: logo-example-university.png` under that role in `content/5-experience.md` |
| A skill icon, only if no logo is found (square) | `skill-<name>.png` | `content/images/skill-overleaf.png` | `- Overleaf (icon: skill-overleaf.png)` in `content/2-skills.md` |
| Browser-tab icon, optional (square) | `icon.png` | `content/images/icon.png` | `Icon: icon.png` in `content/0-site.md` |

## Naming rules

- Lowercase letters, numbers and dashes only: `project-plant-doctor.jpg`, not `Plant Doctor FINAL (2).JPG`.
- Keep the right ending: `.jpg`, `.png`, `.webp` or `.svg`. iPhone photos (`.heic`) don't show in most
  browsers: save them as JPG first.
- The name you write in the content file must match the file **exactly**.
- Keep pictures under about 500 KB. [squoosh.app](https://squoosh.app) shrinks them for free.
- Remove the location from photos first: see chapter 9 of `content/README.md`.

## How to upload

**On GitHub:** open your repository, click `content`, then `images`, then **Add file > Upload files**.
Drop the picture in (already named as above) and click **Commit changes**. Uploading a file with the
same name replaces the old one.

**On your computer:** copy the picture into the `images` folder inside the `content` folder of your
portfolio project (the folder that also contains `index.html`), then publish as usual.
