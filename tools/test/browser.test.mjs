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

async function openPage(t, url, width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width <= 390 ? 844 : 900 }, reducedMotion: 'reduce', ...options,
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

  for (const width of [320, 390, 1440]) {
    test(look + ' gallery and generated pages at ' + width + 'px', async t => {
      for (const [name, url] of pages) {
        await t.test(name, async t => {
          const page = await openPage(t, url, width);
          assert.equal(await page.locator('h1').count(), 1);
          await page.keyboard.press(tabKey);
          assert.ok(await page.locator('.skip-link:focus-visible').isVisible());
          // Page overflow alone misses text clipped inside a header or tab strip.
          const clipped = await page.locator('.brand__name, .tabs__list, .cta .btn').evaluateAll(nodes =>
            nodes.filter(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().left < -1 ||
              el.getBoundingClientRect().right > innerWidth + 1).map(el => el.textContent));
          assert.deepEqual(clipped, []);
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

  test(look + ' phone menus in the gallery are clickable and dismiss on outside clicks', async t => {
    const page = await openPage(t, pages.get('gallery'), 390);
    const nav = page.locator('.demo [data-nav]').first();
    const menu = nav.locator('.menu-toggle');
    await menu.click();
    await nav.locator('a').last().click({ timeout: 3000 });
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await menu.click();
    await page.locator('#header-h').click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  });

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

    const table = page.locator('.table-wrap');
    assert.ok(await table.evaluate(el => {
      const label = el.querySelector('tbody th[scope="row"]');
      const left = label.getBoundingClientRect().left;
      el.scrollLeft = el.scrollWidth;
      return el.scrollLeft > 0 && Math.abs(label.getBoundingClientRect().left - left) <= 1;
    }), 'The row label should stay visible beside the last column');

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

  test(look + ' chart values stay readable on hover and tap', async t => {
    const page = await openPage(t, pages.get('dashboard/index.html'), 390, { hasTouch: true });
    const chart = page.locator('[data-chart="line"]');
    const plot = chart.locator('.chart-plot');
    const tip = chart.locator('.chart-tooltip');
    const patterns = loc => loc.evaluateAll(lines => lines.map(line => getComputedStyle(line).strokeDasharray));
    const strokes = await patterns(plot.locator('.chart-line'));
    assert.equal(new Set(strokes).size, 2);
    assert.deepEqual(await patterns(chart.locator('.chart-key .chart-line')), strokes);
    await plot.hover();
    const value = await tip.textContent();
    await tip.hover();
    assert.equal(await tip.textContent(), value);
    await page.keyboard.press('Escape');
    assert.ok(await tip.isHidden());
    await plot.tap();
    assert.ok(await tip.isVisible());
    await chart.locator('.chart-title').tap();
    assert.ok(await tip.isHidden());
  });

  test(look + ' filters keep their position and keyboard focus on reset', async t => {
    for (const name of ['dashboard/index.html', 'site/work.html']) {
      const page = await openPage(t, pages.get(name), 390);
      const chips = page.locator('.chip');
      const positions = () => chips.evaluateAll(nodes => nodes.map(el => [el.offsetLeft, el.offsetTop]));
      const before = await positions();
      await chips.nth(1).press('Space');
      await chips.nth(2).press('Space');
      assert.deepEqual(await positions(), before);
      await page.getByRole('searchbox').fill('no such item');
      assert.ok(await page.locator('.empty').isVisible());
      await page.keyboard.press(tabKey);
      await page.keyboard.press('Enter');
      await page.locator('.empty').waitFor({ state: 'hidden' });
      assert.ok(await page.locator('button[type=reset]:focus').isVisible());
      assert.equal(await page.locator('[data-filter-item][hidden]').count(), 0);
      await page.keyboard.press(tabKey);
      assert.ok(await page.locator('.table-wrap:focus, .card__link:focus').isVisible());
    }
  });

  test(look + ' phone dashboard without scripts', async t => {
    const page = await openPage(t, pages.get('dashboard/index.html'), 390, { javaScriptEnabled: false });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.locator('.site-nav__list').isVisible());
    assert.ok(await page.locator('.filters').isHidden());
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
