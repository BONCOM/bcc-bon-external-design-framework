# Instructions for AI tools

You are helping someone at Boncom make a static web page: a dashboard, report, one-pager or small site. This repository holds the looks those pages use. Follow these steps in order.

## 1. Pick the look

- If the page's folder already has a `.folio.json` with a `pack`, **keep that look**. Don't ask again. Change it only if the person asks.
- Otherwise ask exactly: **"Which look: Boncom or The Visible Hand?"** If [`index.json`](index.json) lists more looks (for example `client-acme`), offer those too, using each entry's `name` and `useWhen`.
- If the chosen look has `"status": "draft"`, say so in one line: "This look is a draft until its owner confirms it."

## 2. Read the look's guide

Read `<look>/GUIDE.md` before designing anything. It has the colours, type, logo rules, components and what each is for. Open `<look>/components.html` to see every component and copy its markup.

## 3. Start from a template

```sh
node tools/new-page.mjs --look <id> --template <dashboard|report|one-pager|site> --out <folder> --title "<title>"
```

This copies the look's styles, scripts, fonts and logos into `<folder>/look/`, sample images into `<folder>/assets/`, and writes `.folio.json` with `pack` set. If you cannot run Node, do the same by hand: copy `tokens.css`, `base.css`, `components.css`, `charts.js`, `ui.js`, `fonts/` and `logos/` into `look/`, copy `templates/assets/` into `assets/`, rewrite the template's `../` (or `../../` for site pages) links to `look/`, and write the `.folio.json` yourself:

```json
{ "pack": "<look id>", "framework": "boncom-design-framework@0.1.0" }
```

Pick the template closest to the request, then replace its sample content. Delete sections that don't fit rather than leaving sample text behind.

## 4. Build with what the look gives you

- **Use the components.** Copy markup from `components.html`. Most pages need no new CSS.
- **Colour bands:** put a surface class (`surface-black`, `surface-deep-plum`, `surface-gray`, `surface-teal`, `surface-teal-tint`, `surface-pink`, `surface-pink-tint`, `surface-red`, `surface-forest`, ...) on a section, panel or card. Text, links, buttons, focus rings and chart colours inside adjust themselves. Never set text colours by hand.
- **Never invent colours or fonts.** If you need a little custom CSS, put it in a `<style>` in the page and use only the look's variables (`var(--bc-plum)`, `var(--space-5)`, `var(--fs-h3)` and so on from `tokens.css`).
- **Logo:** `<img data-brand-logo src="look/logos/logo-on-light.svg" alt="Boncom">` on light backgrounds, `logo-on-dark.svg` on dark ones. Don't recolour, stretch or crop it.
- **Charts:** put the data in a `<table>` inside `<figure class="chart" data-chart="column|stacked-column|bar|stacked-bar|line|area|segmented">` with a `<figcaption>`. `charts.js` draws it and keeps the table for screen readers. Use `data-format="number|percent|currency|compact"` and `data-unit` for units. One value axis per chart; two measures with different scales get two charts.
- **Interactive bits** (`ui.js`): phone menu `[data-nav]`, tabs `[data-tabs]`, filters `[data-filters="#list"]` over items with `data-filter-item`, print button `[data-print]`, current year `[data-current-year]`.
- **Status:** use `.badge` or `.delta`, which carry a shape and a word as well as a colour. Never colour alone.
- **Images:** every `<img>` gets alt text that says what it shows, plus `width` and `height`. Use initials in `.avatar` until there is an approved photo. Don't add photos of real people unless the person gives you an approved one.
- **Sample content:** anything not real yet keeps a `<span class="sample-tag">Sample</span>` label.

## 5. Keep the page self-contained

The page is uploaded to Boncom Folio as a folder (or a zip) and shown in a sandboxed frame.

- `index.html` at the top of the folder.
- **Relative paths only** (`look/base.css`, `assets/chart.png`). Never start a path with `/`.
- No CDNs, web fonts from other sites, trackers or remote scripts. Everything the page needs is in the folder.
- Keep it small: under 30 MB zipped and under 2,000 files.
- Keep `.folio.json` in the folder.

## 6. Check it before you hand it over

Open the page in a real browser and look at it at **1440px** and **390px** wide.

- No sideways scrolling at 390px.
- No console errors. Every chart draws.
- Text passes WCAG AA contrast (4.5:1, or 3:1 for large text). The surfaces handle this; check anything custom.
- One `<h1>`, headings in order, a skip link, visible focus rings when you press Tab, labelled form fields.
- Works with "reduce motion" on.
- Sample content replaced or labelled.

Tell the person what you made, which look it uses and anything you could not check.

## Working on the framework itself

- `tokens.css` holds every value. The block between `/* @theme-slots:start */` and `/* @theme-slots:end */` is the theme that `tools/pptx-to-framework.mjs` replaces; keep that contract.
- Each brand rule in a `GUIDE.md` names its source. Add a source to [SOURCES.md](SOURCES.md) when you add an asset.
- This repository is public. Commit only open-licence fonts with their licence files, and nothing internal: no client lists, contacts, pricing, staff photos, internal links or the brand's PowerPoint files.
- After changing Boncom's `base.css`, `components.css`, `charts.js` or `ui.js`, run `node tools/sync-look.mjs visible-hand` so the Visible Hand look keeps the change. Put Visible Hand-only rules below its look-layer marker.
- Run `npm test` after changing `tools/`.
