# Framework tools

Use Node.js 22 or later. Both tools work without installing dependencies.

## Make a draft look from PowerPoint

    node tools/pptx-to-framework.mjs client.potx --name "Acme Health" --dry-run
    node tools/pptx-to-framework.mjs client.potx --name "Acme Health"

The first command shows what the import would do without writing files. The second creates `client-acme-health/` and adds it to `index.json`. Open the draft's `GUIDE.md` to review its colours, font fallbacks, placeholder logos and any logo candidates from the slide master and layouts. The draft uses system fonts until you add licensed web fonts.

Use `--json` for the theme values, contrast adjustments, warnings and file list. Use `--from` to choose a starting look, `--slug` to set the name after `client-` and `--force` to replace an existing draft. Keep a copy of any edits you want to save before replacing a draft.

## Start a page or site

    node tools/new-page.mjs --look client-acme-health --template report --out ../acme-report --title "Quarterly report"
    node tools/new-page.mjs --look boncom --template site --out ../acme-site

Choose an output folder outside the framework checkout. Open `index.html` there, or upload the entire folder to a static host. Available templates are `dashboard`, `report`, `one-pager` and `site`. The output includes the look files, such as the styles and scripts, and any sample assets. Use `--title` to replace the page title and first heading on each copied page. With `--force`, the tool replaces the generated HTML and the `look/` and `assets/` folders. It preserves other files and merges the framework metadata into `.folio.json`.

Both tools accept `--root` to point to a different framework checkout. Run either tool with `--help` for all options.

## Keep a look in step with Boncom

    node tools/sync-look.mjs visible-hand --check
    node tools/sync-look.mjs visible-hand

The Visible Hand look starts its `base.css` and `components.css` with an exact copy of Boncom's, then adds its own rules after a `/* ══ Visible Hand look layer ══ */` line. After changing Boncom's CSS or scripts, run the second command: it rebuilds both files from the current Boncom copy plus the look's own layer, and copies `charts.js` and `ui.js`. `--check` changes nothing and exits with 1 if the look is out of step.

## Run the tests

    npm test

You can also run `node --test tools/test/tools.test.mjs`.

Set `BONCOM_PPTX` to the path of a local PowerPoint file to enable an additional import test. The test writes the resulting draft to a temporary directory.

### Testing in a browser

The optional Playwright suite opens the galleries and generated pages from disk at 320, 390 and 1440 pixels. It checks chart rendering, label contrast, hover and touch interaction, keyboard controls, filters, print layout and phone navigation without scripts. It creates pages in a temporary directory and removes them after the run.

    npm install --no-save --package-lock=false playwright
    npx playwright install chromium
    npm run test:browser

To run the same checks in WebKit, install that browser and set `BONCOM_BROWSER`.

    npx playwright install webkit
    BONCOM_BROWSER=webkit npm run test:browser

Playwright is only needed for these checks. The templates, command-line tools and `npm test` still work without installing packages.
