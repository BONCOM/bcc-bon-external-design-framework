import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { brand, createFixture, deckEntries, escapedBrand, write, zip } from './helpers/fixtures.mjs';

function fixture(t) {
  const fx = createFixture();
  t.after(() => rmSync(fx.root, { force: true, recursive: true }));
  return fx;
}

function cli(tool, args) {
  const file = fileURLToPath(new URL(`../${tool}.mjs`, import.meta.url));
  return spawnSync(process.execPath, [file, ...args], { encoding: 'utf8' });
}

function run(tool, args) {
  const result = cli(tool, args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function draft(fx, ...args) {
  return [fx.deck, '--name', brand, '--root', fx.root, ...args];
}

function page(fx, template, ...args) {
  return ['--look', 'boncom', '--template', template, '--root', fx.root, '--out', join(fx.root, 'out'), ...args];
}

function read(root, path) {
  return readFileSync(join(root, path), 'utf8');
}

function files(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(item => item.isFile())
    .map(item => join(item.parentPath, item.name).slice(root.length + 1))
    .sort();
}

test('reads stored and deflated parts and follows the first presentation master', async () => {
  const { readZip } = await import('../lib/zip.mjs');
  const { readPresentation } = await import('../lib/presentation.mjs');
  const entries = deckEntries();
  const archive = readZip(zip(entries));
  assert.equal(archive.get('ppt/presentation.xml').toString(), entries['ppt/presentation.xml']);
  assert.equal(archive.get('ppt/_rels/presentation.xml.rels').toString(), entries['ppt/_rels/presentation.xml.rels']);
  const info = readPresentation(archive);
  assert.equal(info.themePart, 'ppt/theme/theme2.xml');
  assert.equal(info.colors.dk1, '#000000');
  assert.equal(info.colors.lt1, '#FFFFFF');
  assert.equal(info.colors.dk2, '#8C8C8C');
  assert.equal(info.colors.lt2, '#FFEEDD');
  assert.deepEqual(info.fonts, { heading: 'Playfair Display', body: 'Studio & Sans' });
  assert.deepEqual(info.slideSize, { cx: 12192000, cy: 6858000 });
  assert.deepEqual(info.layouts, ['Title & content']);
  assert.deepEqual(info.images, ['ppt/media/sample logo.svg', 'ppt/media/layout.png']);
});

test('falls back to theme1 if the master relationship has no readable theme', async () => {
  const { readZip } = await import('../lib/zip.mjs');
  const { readPresentation } = await import('../lib/presentation.mjs');
  const entries = deckEntries();
  delete entries['ppt/theme/theme2.xml'];
  const info = readPresentation(readZip(zip(entries)));
  assert.equal(info.themePart, 'ppt/theme/theme1.xml');
  assert.equal(info.colors.lt1, '#000000');
});

for (const dark of [false, true]) {
  test(`adjusts link and chart contrast on a ${dark ? 'dark' : 'light'} background`, async () => {
    const { readZip } = await import('../lib/zip.mjs');
    const { readPresentation } = await import('../lib/presentation.mjs');
    const { deriveSlots, contrast } = await import('../lib/theme.mjs');
    assert.equal(contrast('#000000', '#FFFFFF'), 21);
    assert.ok(contrast('#777777', '#FFFFFF') < 4.5);
    assert.ok(contrast('#767676', '#FFFFFF') >= 4.5);
    const info = readPresentation(readZip(zip(deckEntries(dark))));
    const { slots, adjustments, warnings } = deriveSlots(info);
    const values = Object.fromEntries(slots.map(slot => [slot.name, slot.value]));
    for (const link of ['link', 'link-visited']) {
      assert.ok(contrast(values[link], values['light-1']) >= 4.5, link);
      const adjustment = adjustments.find(item => item.slot === link);
      assert.ok(adjustment.ratioBefore < 4.5 && adjustment.ratioAfter >= 4.5);
      assert.equal(adjustment.to, values[link]);
    }
    for (let index = 1; index <= 8; index++) {
      assert.ok(contrast(values[`chart-${index}`], values['light-1']) >= 3, `chart ${index}`);
    }
    assert.equal(values['on-accent-1'], dark ? '#FFFFFF' : '#000000');
    assert.equal(values['on-accent-2'], '#FFFFFF');
    assert.match(values['font-heading'], /^"Playfair Display", Georgia, "Times New Roman", serif$/);
    assert.match(values['font-body'], /^"Studio & Sans", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif$/);
    assert.ok(warnings.some(warning => /chart-3.*chart-4/.test(warning)));
    if (dark) assert.ok(warnings.some(warning => /on-accent-1.*4\.5/.test(warning)));
  });
}

test('replaces theme slots in place and preserves surrounding CSS', async () => {
  const { replaceThemeSlots } = await import('../lib/theme.mjs');
  for (const newline of ['\n', '\r\n']) {
    const original = [
      ':root {',
      '  /* @theme-slots:start */',
      '    --theme-dark-1: #123456;',
      '  /* @theme-slots:end */',
      '  --text: var(--theme-dark-1);',
      '}',
      '',
    ].join(newline);
    assert.equal(
      replaceThemeSlots(original, [{ name: 'dark-1', value: '#000000' }]),
      original.replace('#123456', '#000000'),
    );
  }
});

test('generates the draft, brands the HTML and updates the index', t => {
  const fx = fixture(t);
  mkdirSync(join(fx.root, 'boncom/templates/assets/empty'));
  const result = JSON.parse(run('pptx-to-framework', draft(fx, '--slug', 'studio', '--json')));
  assert.equal(result.id, 'client-studio');
  assert.equal(result.themePart, 'ppt/theme/theme2.xml');
  const look = join(fx.root, 'client-studio');
  assert.deepEqual(files(look), [
    'GUIDE.md', 'base.css', 'charts.js', 'components.css', 'components.html', 'fonts/fonts.css',
    'logos/from-pptx/layout.png', 'logos/from-pptx/sample-logo.svg', 'logos/logo-on-dark.svg',
    'logos/logo-on-light.svg', 'templates/assets/photo.txt', 'templates/dashboard.html',
    'templates/one-pager.html', 'templates/report.html', 'templates/site/about.html',
    'templates/site/index.html', 'tokens.css', 'ui.js',
  ]);
  const tokens = read(look, 'tokens.css');
  assert.match(tokens, /^\/\*.*fixture\.pptx.*draft: check GUIDE\.md/m);
  assert.match(tokens, /  \/\* @theme-slots:start \*\/\n    --theme-dark-1: #000000;/);
  assert.match(tokens, /  \/\* @theme-slots:end \*\/\n  --text: var\(--theme-dark-1\);/);
  assert.match(read(look, 'fonts/fonts.css'), /Playfair Display.*Studio & Sans/s);
  assert.match(read(look, 'logos/logo-on-light.svg'), new RegExp(escapedBrand));
  assert.match(read(look, 'logos/logo-on-dark.svg'), /fill="#FFFFFF"/);
  assert.match(read(look, 'GUIDE.md'), /Draft.*fixture\.pptx.*licence to check.*12192000.*Title &amp; content.*sample-logo\.svg.*Not included/s);
  const html = read(look, 'templates/site/index.html');
  assert.ok(html.includes(`<title>Report · ${escapedBrand}</title>`));
  assert.match(html, /rel="icon" href="\.\.\/\.\.\/logos\/logo-on-light\.svg"/);
  assert.ok(html.includes(`data-brand-name>${escapedBrand}</span>`));
  assert.ok(html.includes(`alt="${escapedBrand}"/>`));
  assert.equal(html.split(`alt="${escapedBrand}"`).length, 3);
  assert.ok(html.includes('<!-- <title>Example</title><span data-brand-name>Example</span> -->'));
  assert.equal(read(look, 'components.html'), `<p data-brand-name>${escapedBrand}</p>`);
  assert.equal(read(look, 'base.css'), read(fx.root, 'boncom/base.css'));
  assert.equal(read(look, 'ui.js'), read(fx.root, 'boncom/ui.js'));
  assert.equal(read(look, 'templates/assets/photo.txt'), 'placeholder photo');
  assert.ok(existsSync(join(look, 'templates/assets/empty')));
  assert.match(read(look, 'GUIDE.md'), /contrast adjustments.*before.*after.*--theme-link/is);
  const index = JSON.parse(read(fx.root, 'index.json'));
  assert.deepEqual(index.map(entry => entry.id), ['other', 'boncom', 'client-studio']);
  assert.deepEqual(index[2], {
    id: 'client-studio', name: `${brand} (draft)`, status: 'draft',
    useWhen: `Pages for ${brand}. Draft made from their PowerPoint template; check GUIDE.md first.`,
    path: 'client-studio/',
  });
});

test('refuses to overwrite and force replaces the look and its index entry in place', t => {
  const fx = fixture(t);
  run('pptx-to-framework', draft(fx, '--slug', 'studio'));
  write(fx.root, 'client-studio/stale.txt', 'old');
  const index = JSON.parse(read(fx.root, 'index.json'));
  index.push({ id: 'last' });
  write(fx.root, 'index.json', JSON.stringify(index));
  const args = [fx.deck, '--name', 'Revised', '--root', fx.root, '--slug', 'studio'];
  const refusal = cli('pptx-to-framework', args);
  assert.equal(refusal.status, 1);
  assert.match(refusal.stderr, /exists.*--force/i);
  assert.ok(existsSync(join(fx.root, 'client-studio/stale.txt')));
  run('pptx-to-framework', [...args, '--force']);
  assert.ok(!existsSync(join(fx.root, 'client-studio/stale.txt')));
  const updated = JSON.parse(read(fx.root, 'index.json'));
  assert.deepEqual(updated.map(entry => entry.id), ['other', 'boncom', 'client-studio', 'last']);
  assert.equal(updated[2].name, 'Revised (draft)');
  assert.equal(read(fx.root, 'index.json'), JSON.stringify(updated, null, 2) + '\n');
});

test('dry run derives a slug and writes nothing', t => {
  const fx = fixture(t);
  const before = files(fx.root);
  const index = read(fx.root, 'index.json');
  const result = JSON.parse(run('pptx-to-framework', draft(fx, '--dry-run', '--json')));
  assert.equal(result.id, 'client-north-south-studio');
  assert.equal(result.dryRun, true);
  assert.deepEqual(files(fx.root), before);
  assert.equal(read(fx.root, 'index.json'), index);
});

test('rejects path traversal, invalid explicit slugs and empty derived slugs', t => {
  const fx = fixture(t);
  for (const slug of ['../oops', '..', '', 'ABC', 'a/b', 'a\\b']) {
    const result = cli('pptx-to-framework', draft(fx, '--slug', slug));
    assert.equal(result.status, 1, slug);
    assert.match(result.stderr, /slug/i);
  }
  assert.equal(cli('pptx-to-framework', [fx.deck, '--root', fx.root, '--name', '???']).status, 1);
  assert.equal(cli('pptx-to-framework', draft(fx, '--from', '../boncom')).status, 1);
});

test('invalid ZIP reports a clear failure and leaves the root alone', t => {
  const fx = fixture(t);
  const broken = write(fx.root, 'broken.potx', 'not a ZIP');
  const result = cli('pptx-to-framework', draft({ ...fx, deck: broken }));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /corrupt ZIP.*central directory/i);
  assert.ok(!existsSync(join(fx.root, 'client-north-south-studio')));
});

test('detects ZIP encryption, ZIP64 and damaged stored bytes', async () => {
  const { readZip } = await import('../lib/zip.mjs');
  const encrypted = zip({ part: 'abc' });
  encrypted.writeUInt16LE(0x801, 30 + 4 + 3 + 8);
  assert.throws(() => readZip(encrypted), /encrypted ZIP/i);
  const zip64 = zip({ part: 'abc' });
  zip64.writeUInt32LE(0xFFFFFFFF, zip64.length - 22 + 16);
  assert.throws(() => readZip(zip64), /ZIP64/i);
  const corrupt = zip({ part: 'abc' });
  corrupt[34] = 0;
  assert.throws(() => readZip(corrupt), /corrupt ZIP.*checksum/i);
});

test('creates a standalone page with local assets and an escaped title', t => {
  const fx = fixture(t);
  const stdout = run('new-page', page(fx, 'dashboard', '--title', brand));
  const out = join(fx.root, 'out');
  const html = read(out, 'index.html');
  assert.match(html, /href="look\/tokens\.css\?v=1"/);
  assert.match(html, /href=look\/base\.css/);
  assert.match(html, /src="look\/ui\.js" defer/);
  assert.match(html, /url\('look\/logos\/logo-on-dark\.svg'\)/);
  assert.match(html, /src="assets\/photo\.txt"/);
  assert.match(html, /href="\.\.\/unmapped\.html"/);
  assert.match(html, /href="\.\.\/tokens\.css\.backup"/);
  assert.match(html, /<p data-href="\.\.\/tokens\.css">/);
  assert.ok(html.includes(`<title>${escapedBrand}</title>`));
  assert.ok(html.includes(`<h1>${escapedBrand}</h1><h1>Keep this heading</h1>`));
  for (const file of ['look/tokens.css', 'look/base.css', 'look/components.css', 'look/charts.js',
    'look/fonts/source.woff2', 'look/logos/logo-on-light.svg', 'look/icons/icon.svg', 'assets/photo.txt']) {
    assert.ok(existsSync(join(out, file)), file);
  }
  assert.equal(read(out, 'look/ui.js'), read(fx.root, 'boncom/ui.js'));
  assert.match(stdout, /Warning:.*\.\.\/unmapped\.html/);
  assert.match(stdout, /look\/fonts\/source\.woff2/);
  assert.deepEqual(JSON.parse(read(out, '.folio.json')), { pack: 'boncom', framework: 'boncom-design-framework@1.2.3' });
});

test('site starts with index, rewrites shared assets and merges existing Folio metadata on force', t => {
  const fx = fixture(t);
  mkdirSync(join(fx.root, 'boncom/fonts/empty'));
  write(fx.root, 'out/.folio.json', '{"pack":"old","theme":{"spacing":3}}\n');
  write(fx.root, 'out/notes.txt', 'preserve');
  const refusal = cli('new-page', page(fx, 'site'));
  assert.equal(refusal.status, 1);
  assert.match(refusal.stderr, /non-empty.*--force/i);
  const stdout = run('new-page', page(fx, 'site', '--force'));
  assert.ok(stdout.indexOf('\nindex.html') < stdout.indexOf('\nabout.html'));
  for (const name of ['index.html', 'about.html']) {
    const html = read(fx.root, `out/${name}`);
    assert.match(html, /href="look\/tokens\.css\?v=1"/);
    assert.match(html, /href='look\/fonts\/fonts\.css'/);
    assert.match(html, /src="look\/charts\.js"/);
    assert.match(html, /src="look\/ui\.js" defer/);
    assert.match(html, /url\(assets\/photo\.txt\)/);
    assert.match(html, /src="assets\/photo\.txt"/);
    assert.match(html, /<script>const example = '<img src="\.\.\/\.\.\/logos\/test\.svg">';<\/script>/);
  }
  assert.deepEqual(JSON.parse(read(fx.root, 'out/.folio.json')), {
    pack: 'boncom', theme: { spacing: 3 }, framework: 'boncom-design-framework@1.2.3',
  });
  assert.equal(read(fx.root, 'out/notes.txt'), 'preserve');
  assert.ok(existsSync(join(fx.root, 'out/look/fonts/empty')));
  assert.equal(read(fx.root, 'out/look/ui.js'), read(fx.root, 'boncom/ui.js'));
});

test('validates look ids, honors indexed look paths, and checks for missing templates', t => {
  const fx = fixture(t);
  assert.equal(cli('new-page', [...page(fx, 'site'), '--look', 'absent']).status, 1);
  rmSync(join(fx.root, 'boncom/templates/report.html'));
  assert.equal(cli('new-page', page(fx, 'report')).status, 1);
  write(fx.root, 'index.json', '[{"id":"alias","path":"boncom/"}]');
  run('new-page', [...page(fx, 'one-pager'), '--look', 'alias']);
  assert.equal(JSON.parse(read(fx.root, 'out/.folio.json')).pack, 'alias');
});

test('can create a page from a generated look', t => {
  const fx = fixture(t);
  run('pptx-to-framework', draft(fx, '--slug', 'studio'));
  run('new-page', [...page(fx, 'report'), '--look', 'client-studio']);
  assert.match(read(fx.root, 'out/index.html'), /src="look\/logos\/logo-on-light\.svg"/);
  assert.match(read(fx.root, 'out/index.html'), /rel="icon" href="look\/logos\/logo-on-light\.svg"/);
  assert.match(read(fx.root, 'out/look/tokens.css'), /--theme-dark-1: #000000/);
});

test('imports the optional real PPTX into a temporary root', { skip: !process.env.BONCOM_PPTX }, t => {
  const fx = fixture(t);
  const deck = process.env.BONCOM_PPTX;
  const result = JSON.parse(run('pptx-to-framework', draft({ ...fx, deck }, '--json')));
  assert.equal(result.source, basename(deck));
  assert.ok(existsSync(join(fx.root, result.id, 'tokens.css')));
});

test('the shipped Visible Hand look includes the current shared styles and scripts', () => {
  run('sync-look', ['visible-hand', '--check']);
});

test('sync-look rebuilds layered CSS from the source look and keeps the layer', t => {
  const fx = fixture(t);
  const layer = '/* ══ Other look layer ══ */\n.other { color: red; }\n';
  for (const file of ['base.css', 'components.css']) write(fx.root, `other/${file}`, '/* stale copy */\n\n' + layer);
  for (const file of ['charts.js', 'ui.js']) write(fx.root, `other/${file}`, '// stale\n');

  const check = cli('sync-look', ['other', '--check', '--root', fx.root]);
  assert.equal(check.status, 1);
  assert.match(check.stdout, /out of step with boncom: base\.css, components\.css, charts\.js, ui\.js/);
  assert.equal(readFileSync(join(fx.root, 'other/base.css'), 'utf8'), '/* stale copy */\n\n' + layer);

  assert.match(run('sync-look', ['other', '--root', fx.root]), /Updated other/);
  for (const file of ['base.css', 'components.css']) {
    assert.equal(readFileSync(join(fx.root, `other/${file}`), 'utf8'), `/* ${file} */\n\n` + layer);
  }
  for (const file of ['charts.js', 'ui.js']) {
    assert.equal(readFileSync(join(fx.root, `other/${file}`), 'utf8'), `/* ${file} */\n`);
  }
  assert.match(run('sync-look', ['other', '--check', '--root', fx.root]), /in step/);
});

test('sync-look refuses a look without a layer marker', t => {
  const fx = fixture(t);
  for (const file of ['base.css', 'components.css', 'charts.js', 'ui.js']) write(fx.root, `other/${file}`, '/* no marker */\n');
  const result = cli('sync-look', ['other', '--root', fx.root]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no .*look layer.* marker/);
  assert.equal(readFileSync(join(fx.root, 'other/base.css'), 'utf8'), '/* no marker */\n');
});
