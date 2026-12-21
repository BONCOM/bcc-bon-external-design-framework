# Changelog

## Unreleased

- Use the website’s display weight and keep punctuation where it belongs in the copy. An illustrated sprinkler test replaces the placeholder photo in the Boncom case study. The gallery includes its responsive diagram and optional motion.

### Added

- An optional browser test suite generates every template in both looks and checks the pages and component galleries at 320, 390 and 1440 pixels. It also covers keyboard navigation, filters, chart labels, touch, printing and dashboards with JavaScript turned off.
- `npm test` checks that The Visible Hand includes Boncom's latest shared styles and scripts.

### Fixed

- Line and area charts leave gaps for missing values. Column charts shorten long category names when space allows instead of skipping them.

- On phones, header labels and action buttons fit the screen, menus close on outside clicks and all three dashboard tabs are visible. The gallery menus also open clear of their frames.
- Dashboard figures line up even when labels wrap. Sparklines have more contrast, and wide tables keep row names in view as you scroll.
- Line and area charts use matching stroke patterns in the plot and legend. Chart values stay open after a tap, accept pointer hover and dismiss with Escape.
- Selecting a filter keeps adjacent controls in place. Clear filters stays beside the result count so resetting a search preserves keyboard focus.
- Horizontal bars now show negative values to the left of zero and positive values to the right. Stacked bars total each side separately. Single-series bars label zero values.
- Chart labels stay inside the plot, percentages use contrasting text, and wider data tables scroll inside the chart. Charts remain visible when you return to a tab.
- Dashboard PDFs include every tab with its heading. Both sample dashboards fit their status column on Letter paper.
- Section links clear the sticky header. Phone menus close when keyboard focus leaves, and links wrap when scripts are off.
- The Boncom gallery has one main heading. Both looks disable transitions for print and reduced motion.
- **Boncom:** between about 900 and 1280 pixels wide, page header text (the lede and the details row) ran over the gradient bars. The text column now stops where the bars begin.
- **The Visible Hand:** big figures in two-up stat rows scale down sooner, so "72%" no longer spills out of its column at 900 pixels wide.

## 0.1.0 · 3 December 2026

First release.

### Looks

- **Boncom** (ready): colours, type and logo rules from the Boncom Brand Hub and Style Guide 2026, layout patterns from boncom.com, and table, process, team and quote layouts from the Brand Hub Example Deck.
  - Open fonts: Mona Sans (variable, 75–125% width), Oswald and Playfair 144pt.
  - Black and white logo and "b" brand mark as SVG.
  - Twelve colour surfaces and a gradient that keep text, links, buttons, focus rings and charts readable.
  - Every component shown in `components.html` with its markup: header, hero, page header, cards, stats, tables, charts, callouts, buttons, tags, tabs, filters, timeline, steps, people, quotes, media and footer.
  - Templates: dashboard, report, one-pager and a three-page site, with sample content.
  - `GUIDE.md` with every rule traced to its source.
- **The Visible Hand** (ready): colours and layout from thevisiblehand.co and the Radical Influence course cards, with Archivo standing in for the cards' commercial Pragmatica and Open Sans for body text. Same components and templates as Boncom, plus poster shapes, label boxes and a yellow highlighter.

### Charts and interaction

- `charts.js` draws column, stacked column, bar, stacked bar, line, area and segmented charts and sparklines from HTML tables. No libraries. Chart colours are checked for colour-blind readers and contrast, with a separate set for dark backgrounds.
- `ui.js` adds the phone menu, tabs, filters with an empty state, reveal on scroll, a print button and the current year. Everything works without it.

### Tools

- `tools/new-page.mjs` starts a self-contained page or site from a template and records the look in `.folio.json`.
- `tools/pptx-to-framework.mjs` makes a draft client look from a PowerPoint theme, fixing colours that fail contrast and listing every change.
- `tools/sync-look.mjs` keeps the Visible Hand look's copied Boncom CSS and scripts in step after Boncom changes.
- Tests run with `npm test` (Node.js 22 or later).

### Checks

- Every template and gallery checked in Chromium at 1440px and 390px: no sideways scrolling, no console errors, every chart drawn, every text colour pair passing WCAG AA.
