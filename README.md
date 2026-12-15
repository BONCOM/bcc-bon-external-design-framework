# Boncom design framework

Ready-made looks for web pages that Boncom people make with AI tools: dashboards, reports, one-pagers and small sites. Pick a look, and the page comes out in that brand's colours, fonts, logo and layout, already checked for readability on phones and for people with low vision or colour blindness.

The pages are plain HTML files that work anywhere, including Boncom Folio, with nothing to install.

## Which look?

| Look | Use it for | Status |
|---|---|---|
| **Boncom** ([`boncom/`](boncom/)) | Anything made by or for Boncom: client reports, dashboards, pitches, one-pagers and small sites under the Boncom name | Ready |
| **The Visible Hand** ([`visible-hand/`](visible-hand/)) | Pages for The Visible Hand, Andrew Bagley's behaviour-change course | Ready |

Client looks made from a client's PowerPoint template will be added as `client-<name>/` folders.

## Using it with an AI tool (two minutes)

1. Ask your AI tool for the page you want, for example "a dashboard of our Q3 campaign results".
2. It will ask **"Which look: Boncom or The Visible Hand?"** Pick one.
3. It starts from one of the templates, fills in your content and checks the result.
4. Send the folder to Folio. Later versions of the same page keep the same look unless you ask to change it.

AI tools find their instructions in [AGENTS.md](AGENTS.md).

## See what's in each look

Open these in a browser:

- [`boncom/components.html`](boncom/components.html): every building block with its code
- [`boncom/templates/`](boncom/templates/): a dashboard, a report, a one-pager and a three-page site, filled with **sample** content
- [`boncom/examples/`](boncom/examples/): screenshots of each template on a laptop (1440px) and a phone (390px)
- [`boncom/GUIDE.md`](boncom/GUIDE.md): the brand rules in plain words, each with its source

The Visible Hand folder has the same parts.

## Rules every page follows

- Colours, fonts and logos come only from the look. Nothing is invented.
- Text passes WCAG AA contrast. Status is never shown by colour alone.
- Pages work at 390px wide without sideways scrolling, and with "reduce motion" turned on.
- Every chart keeps its numbers in a table that screen readers can read.
- Sample content is labelled "Sample" until it is replaced.

---

## Technical details

### What's in a look folder

```
<look>/
  tokens.css        colours, type, spacing, motion (the only place values are set)
  base.css          reset, type, layout helpers, surfaces
  components.css    every component
  charts.js         draws charts from HTML tables (no libraries)
  ui.js             phone menu, tabs, filters, reveal, print button
  components.html   gallery of every component with its markup
  fonts/            open-licence web fonts, each with its licence file
  logos/            logo-on-light.svg and logo-on-dark.svg (+ marks)
  templates/        dashboard.html, report.html, one-pager.html, site/
  examples/         screenshots at 1440 and 390
  GUIDE.md          brand rules with sources
```

[`index.json`](index.json) lists the looks with an `id`, `name`, `status`, `useWhen` and `path`.

### Start a page from the command line

Node.js 22 or later; no dependencies.

```sh
node tools/new-page.mjs --look boncom --template dashboard --out ../q3-dashboard --title "Q3 results"
node tools/new-page.mjs --look boncom --template site --out ../lab-site
```

The output folder is self-contained: `index.html` (or one HTML file per site page), a `look/` folder with the styles, scripts, fonts and logos, an `assets/` folder with sample images, and `.folio.json`:

```json
{ "pack": "boncom", "framework": "boncom-design-framework@0.1.0" }
```

`pack` records the look so later versions keep it. All paths are relative, so the folder works from disk, from Folio's content host or from any static host. Zip the folder's contents to upload it.

### Make a draft look from a PowerPoint template

```sh
node tools/pptx-to-framework.mjs client.potx --name "Acme Health" --dry-run
node tools/pptx-to-framework.mjs client.potx --name "Acme Health"
```

This reads the theme colours and fonts from the template, adjusts colours that fail contrast, and creates `client-acme-health/` with a draft `GUIDE.md` that lists every adjustment and warning. Only the block between `/* @theme-slots:start */` and `/* @theme-slots:end */` in `tokens.css` is replaced. The draft uses system fonts until licensed web fonts are added. See [tools/README.md](tools/README.md).

### Charts

Put a table inside `<figure class="chart" data-chart="line">`. Types: `column`, `stacked-column`, `bar`, `stacked-bar`, `line`, `area`, `segmented`. Options: `data-format` (`number`, `percent`, `currency`, `compact`), `data-unit`, `data-y-min`, `data-y-max`. Sparklines: `<span class="spark" data-values="3,5,4,8">`. Without JavaScript the table still shows.

Use `bar` or `stacked-bar` for gains and losses. Bars start at zero, with losses on the left and gains on the right. Use `segmented` for positive parts of a whole.

Hover over a chart or tap it to read values. Tap outside to dismiss the tooltip. With a keyboard, focus the chart and use the arrow keys to read values, Home or End to jump to the first or last value, and Escape to dismiss the tooltip.

### Tests

```sh
npm test
```

Set `BONCOM_PPTX` to a local PowerPoint file to also run the real-deck import test.
For the optional browser checks, see [Testing in a browser](tools/README.md#testing-in-a-browser).

## Licences

- **Code** (CSS, JavaScript, HTML templates, tools): [MIT](LICENSE).
- **Fonts**: SIL Open Font License 1.1. Each font folder holds its licence file.
- **Boncom logos and brand artwork**: © Boncom, for Boncom work only. Not covered by the MIT licence.
- **The Visible Hand logos and brand artwork**: © The Visible Hand (Andrew Bagley), for Boncom's work with The Visible Hand. Not covered by the MIT licence.

See [NOTICE.md](NOTICE.md) and [SOURCES.md](SOURCES.md) for every source and licence.
