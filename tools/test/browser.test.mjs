// Optional local browser checks. See tools/README.md for setup.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';
import { contrast } from '../lib/theme.mjs';
import { createPage } from '../new-page.mjs';

const engine = process.env.BONCOM_BROWSER === 'webkit' ? webkit : chromium;
// On macOS, WebKit uses Option+Tab to include links in the focus order.
const tabKey = engine === webkit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
const root = mkdtempSync(join(tmpdir(), 'framework-browser-'));
let browser;
before(async () => { browser = await engine.launch(); });
after(async () => {
  await browser?.close();
  rmSync(root, { recursive: true, force: true });
});

async function openPage(t, url, width, javaScriptEnabled = true) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: 'reduce', javaScriptEnabled,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('requestfailed', request => errors.push(request.url()));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(url.href);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function checkCharts(page) {
  const charts = page.locator('figure[data-chart]');
  assert.equal(await charts.locator('.chart-svg').count(), await charts.count());
  const overflow = await charts.locator('.chart-svg text').evaluateAll(labels => labels.filter(label => {
    const box = label.getBoundingClientRect();
    const plot = label.ownerSVGElement.getBoundingClientRect();
    return box.left < plot.left - 1 || box.right > plot.right + 1;
  }).map(label => label.textContent));
  assert.deepEqual(overflow, [], 'Labels outside the chart');
  const fills = await charts.locator('.chart-inset-text').evaluateAll(labels => {
    const hex = el => '#' + getComputedStyle(el).fill.match(/\d+/g)
      .map(channel => Number(channel).toString(16).padStart(2, '0')).join('');
    return labels.map(label => [hex(label), hex(label.previousElementSibling)]);
  });
  if (await page.locator('[data-chart="segmented"]').count()) assert.ok(fills.length);
  for (const [text, fill] of fills) assert.ok(contrast(text, fill) >= 4.5, text + ' on ' + fill);
  for (const button of await charts.locator('.chart-toggle').all()) await button.click();
  assert.ok(await charts.locator('.chart-table').evaluateAll(tables => tables.every(table =>
    table.clientWidth >= table.scrollWidth || getComputedStyle(table).overflowX === 'auto')));
}

for (const look of ['boncom', 'visible-hand']) {
  const pages = new Map([['gallery', new URL('../../' + look + '/components.html', import.meta.url)]]);
  for (const template of ['dashboard', 'report', 'one-pager', 'site']) {
    const out = join(root, look, template);
    const { files, warnings } = createPage({ look, template, out });
    assert.deepEqual(warnings, []);
    for (const file of files.filter(name => name.endsWith('.html'))) {
      pages.set(template + '/' + file, pathToFileURL(join(out, file)));
    }
  }

  for (const width of [390, 1440]) {
    test(look + ' gallery and generated pages at ' + width + 'px', async t => {
      for (const [name, url] of pages) {
        await t.test(name, async t => {
          const page = await openPage(t, url, width);
          assert.equal(await page.locator('h1').count(), 1);
          await page.keyboard.press(tabKey);
          assert.ok(await page.locator('.skip-link:focus-visible').isVisible());
          await checkCharts(page);
          if (name === 'report/index.html') {
            const columns = page.locator('[data-chart="column"]');
            assert.equal(await columns.locator('.chart-x text').count(), await columns.locator('tbody tr').count());
            const ticks = await columns.locator('.chart-grid text').allTextContents();
            if (look === 'boncom') assert.ok(ticks.every(tick => tick.endsWith('%')));
            else assert.equal(ticks.at(-1), await columns.getAttribute('data-y-max'));
          }
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        });
      }
    });
  }

  test(look + ' navigation, chart keyboard controls and print', async t => {
    const page = await openPage(t, pages.get('dashboard/index.html'), 390);
    const menu = page.locator('.menu-toggle');
    await menu.press('Enter');
    await page.keyboard.press(tabKey);
    await page.keyboard.press('Escape');
    assert.ok(await menu.evaluate(el => el === document.activeElement));
    await menu.press('Enter');
    await page.locator('.site-nav__list a').first().click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.ok(await page.evaluate(() => document.querySelector(':target h2').getBoundingClientRect().top >=
      document.querySelector('.site-header').getBoundingClientRect().bottom));

    const segmented = page.locator('[data-chart="segmented"]');
    await segmented.locator('.chart-plot').press('End');
    assert.equal(await segmented.locator('.chart-tooltip-head').textContent(),
      await segmented.locator('tbody th').last().textContent());
    await page.keyboard.press('Escape');
    assert.ok(await segmented.locator('.chart-tooltip').isHidden());

    const tabs = page.getByRole('tab');
    await tabs.first().press('End');
    assert.equal(await tabs.last().getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('.tabs__panel:visible').count(), 1);
    await page.setViewportSize({ width: 700, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await page.locator('.tabs__list').waitFor({ state: 'hidden' });
    assert.ok(await page.locator('.table-wrap').evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.ok(await page.locator('.tabs__panel-title').evaluateAll(titles =>
      titles.every(title => title.getBoundingClientRect().height > 1)));
    await page.emulateMedia({ media: 'screen' });
    await page.locator('.tabs__list').waitFor({ state: 'visible' });
    assert.equal(await tabs.last().getAttribute('aria-selected'), 'true');
  });

  test(look + ' phone dashboard without scripts', async t => {
    const page = await openPage(t, pages.get('dashboard/index.html'), 390, false);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.locator('.site-nav__list').isVisible());
    assert.equal(await page.locator('.chart table:visible').count(), await page.locator('.chart').count());
  });
}

test('signed bars share a zero line and survive a tab switch', async t => {
  const page = await openPage(t, pathToFileURL(join(root, 'boncom/dashboard/index.html')), 390);
  const panel = page.locator('.tabs__panel').first();
  await panel.evaluate(panel => {
    panel.innerHTML = `
      <h3 class="tabs__panel-title">Sample changes</h3>
      <figure class="chart" data-chart="bar">
        <figcaption>Sample change</figcaption>
        <table>
          <thead><tr><th>Period</th><th>Change</th></tr></thead>
          <tbody>
            <tr><th>First</th><td>−10</td></tr>
            <tr><th>Second</th><td>0</td></tr>
            <tr><th>Third</th><td>20</td></tr>
          </tbody>
        </table>
      </figure>
      <figure class="chart" data-chart="stacked-bar">
        <figcaption>Sample changes by group</figcaption>
        <table>
          <thead><tr><th>Period</th><th>A</th><th>B</th><th>C</th><th>D</th></tr></thead>
          <tbody><tr><th>First</th><td>-10</td><td>12</td><td>-5</td><td>3</td></tr></tbody>
        </table>
      </figure>`;
    window.BoncomCharts.init(panel);
  });
  const [single, stacked] = await panel.locator('figure').evaluateAll(figures => figures.map(fig => ({
    zero: Number(fig.querySelector('.chart-baseline').getAttribute('x1')),
    bars: [...fig.querySelectorAll('.chart-mark')].map(mark => {
      const { x, width } = mark.getBBox();
      return [Math.round(x), Math.round(x + width)];
    }),
  })));
  assert.deepEqual(await panel.locator('.chart-value-text').allTextContents(), ['-10', '0', '20']);
  const [[left, end], [start, right]] = single.bars;
  assert.equal(end, Math.round(single.zero));
  assert.equal(start, end);
  assert.ok(left < end && Math.abs((right - start) - 2 * (end - left)) <= 2);
  const [a, b, c, d] = stacked.bars;
  assert.equal(a[1], Math.round(stacked.zero));
  assert.equal(b[0], a[1]);
  assert.ok(c[1] < a[0] && d[0] > b[1]);

  const tabs = page.getByRole('tab');
  await tabs.last().click();
  await panel.evaluate(el => el.querySelectorAll('figure').forEach(window.BoncomCharts.draw));
  await tabs.first().click();
  assert.equal(await panel.locator('.chart-svg:visible').count(), 2);
});
