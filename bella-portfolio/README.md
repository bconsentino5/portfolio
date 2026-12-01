# Bella — Portfolio Site

Plain HTML/CSS/JS with no build step, so it can go on any static host (Netlify, GitHub Pages, Cloudflare Pages, or your domain registrar's hosting).

## Folder map
```
index.html          Home (illustrated studio scene + 3 featured projects)
projects.html       All projects grid
about.html          About me
contact.html        Contact
projects/           One HTML page per project
  _template.html    Copy this to start a new project page by hand
studio-desk/       Private project builder (see below)
robots.txt          Keeps search engines out of studio-desk
css/style.css       All styles. Colors and fonts are at the top in :root
js/projects-data.js THE PROJECT LIST: edit this to add/rename/reorder projects
js/main.js          Parallax, animations, menu, project previews
js/studio.js        Draws the turning 3D model on the studio-scene monitor
assets/images/      Your photos (replace the placeholder .svg files)
assets/shapes/      Flowers, sparkle, rainbow, starbursts, peace-sign logo
```

## Current projects
- `projects/wooden-frame.html`: Wooden Frame (walnut, ATLS 3710)
- `projects/wooden-frame-2.html`: temporary copy of Wooden Frame, to be replaced with the second project

## Adding a project — the easy way: Studio Desk
Open `studio-desk/index.html` (double-click it on your computer, or visit `yoursite.com/studio-desk/`).
1. Fill in title, category, year, blurb; drop in a hero photo.
2. Write the story with blocks (section header, text, image, two images, sub-header, quote). The preview on the right updates live.
3. Reorder / feature / hide projects in **Project list**.
4. **Download update (.zip)**, unzip it into your site folder (Replace), and upload.

Big photos are resized to 2000px automatically. Pages made with the desk can be re-opened there to edit ("Edit a desk-made project…").
Your text autosaves in the browser as a draft (images need re-adding if you close the tab).

**Privacy:** the desk isn't linked from the site, is marked `noindex`, and `robots.txt` asks search engines to skip it. It contains nothing secret, but the most private option is simply **not uploading the `studio-desk` folder** and using it from your computer.

## Adding a project — by hand
1. Copy `projects/_template.html` to `projects/my-project.html`.
2. In that file, set `<body data-project="my-project">` and fill in the title, hero image, and blocks.
3. Add an entry to `js/projects-data.js` with `slug: "my-project"`. Set `featured: true` to show it on the home page (the first 3 featured ones appear there).

## Project page blocks
Inside `<div class="prose">`, mix and match:
- `<h2>` section header, `<h3>` sub-header
- `<p>` body text
- `<figure class="media">` image + `<figcaption>` (images are capped at ~440px tall)
- `<div class="media-row">` 2–3 images side by side
- `<figure class="media media--wide">` a larger image (good for the final result)
- `<figure class="media media--tall">` a portrait/tall photo, shown narrower and never cropped
- `<div class="media-row media-row--tall">` portrait phone photos side by side (2 or 3)
- `<dl class="facts">` a quick-facts panel (`<dt>Role</dt><dd>…</dd>`, Timeline, Tools…)
- `<figure class="media media--arch">` arch-shaped image
- `<blockquote class="pullquote">` highlighted quote

## The look
- Calm, cartoon-y 70s: cream paper, the striped blue-wall studio scene, flowers/sparkles/rainbow shapes, wave + zig-zag edges.
- **Matchbook labels:** project cards (home + Projects page) are built in `js/main.js` (`label()`); card colours and tilts are the `CARDS` and `TILTS` lists.
- **Chunky 70s type:** `class="extrude"` gives a heading the solid 3D drop shadow (used on "Projects" headings).
- **Art:** `assets/shapes/flower.svg`, `flower-2.svg`, `sparkle.svg`, `rainbow.svg`, `starburst.svg`, `starburst-gold.svg` (Projects page), `peace.svg` (logo).

## The studio scene (home page)
An illustrated "me at my work table" (`index.html`, inside `<svg class="studio__scene">`).
- **Change what you're working on (text):** edit the `<p class="now">` line under "Read more about me here".
- **Change what you're working on (picture):** everything specific to the current activity (monitor, keyboard, pencil cup) lives in `<g class="activity">`. Swap that group for a new scene, e.g. sanding a board, painting a canvas, a 3D printer running. Ask Claude to draw a new one whenever your project changes.
- The 3D model turning on the monitor is drawn by `js/studio.js` (edit the table dimensions near the top to model something else).
- Gentle motion: a blink every few seconds, slight breathing, the mouse hand moving, typing, and the model slowly rotating.

## Images
Every project image (home, projects page, project pages) is the same rounded rectangle. Change the corner roundness with `--img-radius` at the top of `css/style.css`.

## Motion (kept deliberately calm)
Only these move: the squiggle arrow on the home page, the slowly morphing blue blob behind the studio scene, the little character (blinking, typing, a slowly turning model on screen), the sunbursts turning on scroll, the sunburst that turns as you scroll, shapes that drift slightly on scroll, and a gentle fade-in on project-page images. The peace-sign logo turns once on hover. Nothing spins on its own.

- `data-speed="0.3"` makes an element drift on scroll (higher = more; keep under ~0.4)
- `data-rotate="0.03"` makes an element rotate as you scroll (used only on the sunburst)
- `class="reveal"` fades an element in when it scrolls into view
- Decorative shape: `<span class="float" style="--x:10%;--y:22%;--s:52px" data-speed="0.1" aria-hidden="true"><img src="assets/shapes/starburst.svg" alt=""></span>`
- Available shapes: `flower.svg`, `flower-2.svg`, `sparkle.svg`, `rainbow.svg`, `starburst.svg`, `starburst-gold.svg`. Logo: `peace.svg`

## Before launch
- **Adobe Fonts:** in your Adobe Fonts web project (kit `crs5tgp`), add your domain to the allowed domains, or the fonts won't load on the live site.
- Replace placeholder text, `hello@yourdomain.com`, and the social links on `contact.html`.
- Use .jpg/.webp images around 1600–2000px wide for heroes to keep pages fast.
