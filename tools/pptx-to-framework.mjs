import { mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join, posix, resolve } from 'node:path';
import { defaultRoot, runCli } from './lib/cli.mjs';
import { addCopies, InputError, installDirectory, isInside, json, lookPath, plannedFiles, readIndex, stat, withLock, writePlan } from './lib/files.mjs';
import { brandHtml, firstBrandName } from './lib/html.mjs';
import { escapeText } from './lib/markup.mjs';
import { readPresentation } from './lib/presentation.mjs';
import { deriveSlots, replaceThemeSlots } from './lib/theme.mjs';
import { readZip } from './lib/zip.mjs';

export const help = 'Usage: node tools/pptx-to-framework.mjs <file.pptx|.potx> --name "Acme Health" [--slug acme-health] [--from boncom] [--root <repo root>] [--force] [--dry-run] [--json]\n\n' +
  'Create a draft look from a PowerPoint theme.\n\n' +
  '  --name <name>   Display name for the draft look (required)\n' +
  '  --slug <slug>   Lowercase ID suffix using a–z, 0–9 and hyphens (default: derived from the name)\n' +
  '  --from <look>   Look to use as the base (default: boncom)\n' +
  '  --root <dir>    Framework root (default: parent of tools/)\n' +
  '  --force         Replace an existing client look\n' +
  '  --dry-run       Show the proposed changes without writing files\n' +
  '  --json          Print the result as JSON\n' +
  '  -h, --help      Show this help';

function slugFor(name, slug) {
  const derived = slug ?? name.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!/^[a-z0-9-]+$/.test(derived)) {
    throw new InputError('Invalid slug. Use lowercase a–z, 0–9 and hyphens.');
  }
  return derived;
}

function commentText(text) {
  return text.replaceAll('*/', '* /').replace(/[\x00-\x1F\x7F]/g, ' ');
}

function wordmark(name, color) {
  const count = [...name].length;
  const width = Math.max(160, count * 34 + 48);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' 96">\n' +
    '  <text x="24" y="64" fill="' + color + '" font-family="system-ui, sans-serif" font-size="38" font-weight="600">' +
    escapeText(name) + '</text>\n</svg>\n';
}

const imageExtensions = new Set(['.bmp', '.emf', '.gif', '.heic', '.heif', '.ico', '.jpeg', '.jpg',
  '.png', '.svg', '.tif', '.tiff', '.webp', '.wmf', '.avif', '.jxl', '.eps', '.wdp', '.jxr']);

function addCandidates(plan, archive, images) {
  const used = new Set();
  return images.map(image => {
    const name = posix.basename(image).replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[.-]+|[.-]+$/g, '');
    const suffix = posix.extname(name);
    const stem = (suffix ? name.slice(0, -suffix.length) : name).slice(0, 100) || 'image';
    const extension = imageExtensions.has(suffix.toLowerCase()) ? suffix : '.bin';
    let candidate = stem + extension;
    for (let count = 2; used.has(candidate.toLowerCase()); count++) candidate = stem + '-' + count + extension;
    used.add(candidate.toLowerCase());
    const path = 'logos/from-pptx/' + candidate;
    plan.set(path, archive.get(image));
    return path;
  });
}

function markdown(value) {
  return String(value ?? '—').replace(/[\r\n]+/g, ' ').replace(/[\\\x60*_\[\]|]/g, '\\$&')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function guide(name, source, info, theme, candidates) {
  const slotRows = theme.slots.map(slot => '| --theme-' + slot.name + ' | ' + markdown(slot.original) + ' | ' +
    markdown(slot.value) + ' | ' + (slot.ratio === null ? '—' : slot.ratio.toFixed(2) + ':1') +
    ' | ' + (slot.adjusted ? 'Yes' : 'No') + ' |');
  const fonts = theme.slots.filter(slot => slot.fallback)
    .map(slot => '- ' + (slot.name === 'font-heading' ? 'Heading' : 'Body') + ' font — ' +
      markdown(slot.original ?? 'No Latin family specified') + ' (licence to check). Fallback stack ' +
      markdown(slot.fallback) + '.');
  const list = items => items.map(item => '- ' + markdown(item)).join('\n');
  return [
    '# ' + markdown(name),
    '',
    'Status **Draft**',
    '',
    'Source file ' + markdown(source),
    '',
    '## Theme slots',
    '',
    'Chart 8 starts with an equal mix of dark 1 and light 1. Each on-accent colour is compared with its accent fill. ' +
      'Light 1 is compared with dark 1. The other colours are compared with light 1.',
    '',
    '| Slot | Theme value or starting colour | Value used | Contrast | Adjusted |',
    '| --- | --- | --- | --- | --- |',
    ...slotRows,
    ...(theme.adjustments.length ? [
      '', '### Contrast adjustments', '',
      '| Slot | From | To | Before | After |',
      '| --- | --- | --- | --- | --- |',
      ...theme.adjustments.map(({ slot, from, to, ratioBefore, ratioAfter }) =>
        '| --theme-' + slot + ' | ' + from + ' | ' + to + ' | ' +
        ratioBefore.toFixed(2) + ':1 | ' + ratioAfter.toFixed(2) + ':1 |'),
    ] : []),
    ...(theme.warnings.length ? ['', '### Colour and font warnings', '', list(theme.warnings)] : []),
    '',
    '## Fonts',
    '',
    ...fonts,
    '',
    '## Slide size and layouts',
    '',
    info.slideSize ? 'Slide size ' + info.slideSize.cx + ' × ' + info.slideSize.cy + ' EMU.' : 'Slide size unavailable.',
    '',
    info.layouts.length ? list(info.layouts) : 'No slide layouts found for the first master.',
    '',
    '## Logo candidates',
    '',
    'The light and dark wordmarks are placeholders.',
    '',
    candidates.length ? list(candidates) : 'No images found on the first master or its layouts.',
    '',
    '## TODO',
    '',
    '- [ ] Add the real logo files and check their clear space.',
    '- [ ] Confirm colours with the client.',
    '- [ ] Check font licences and add licensed web fonts.',
    '- [ ] Choose imagery.',
    '- [ ] Define the tone of voice.',
    '- [ ] Check the templates in a browser.',
    '',
    '## Not included',
    '',
    'Licensed web font files, approved logos, guidance for imagery and tone of voice, source-look icons and examples, and slide content.',
    '',
  ].join('\n');
}

export function createDraft({ file, name, slug, from = 'boncom', root = defaultRoot, force = false, dryRun = false }) {
  name = name?.trim();
  if (!name || /[\x00-\x1F\x7F]/.test(name)) throw new InputError('Provide a display name with --name.');
  if (!file || !['.pptx', '.potx'].includes(extname(file).toLowerCase())) {
    throw new InputError('Provide one PowerPoint file ending in .pptx or .potx.');
  }
  if (!stat(root)?.isDirectory() && !stat(root)?.isSymbolicLink()) {
    throw new InputError('Framework root does not exist: ' + root);
  }
  root = realpathSync(root);
  const input = stat(file);
  if (!input) throw new InputError('PowerPoint file does not exist: ' + file);
  const sourceFile = realpathSync(file);
  if (!stat(sourceFile)?.isFile()) throw new InputError('PowerPoint input must be a file.');
  const id = 'client-' + slugFor(name, slug);
  const output = resolve(root, id);
  if (!isInside(root, output)) throw new InputError('The slug would put the draft outside the framework root.');
  const sourceLook = lookPath(root, from);
  if (sourceLook === output || isInside(output, sourceLook) || isInside(output, sourceFile)) {
    throw new InputError('Choose a slug whose output folder is separate from the source look and PowerPoint file.');
  }

  function validateOutput() {
    const existing = stat(output);
    if (existing && !force) throw new InputError(output + ' already exists. Use --force to replace it.');
    if (existing && !existing.isDirectory()) throw new InputError('Draft output must be a regular directory: ' + output);
  }
  validateOutput();
  const archive = readZip(readFileSync(file));
  const info = readPresentation(archive);
  const theme = deriveSlots(info);
  const source = basename(file);
  const header = '/* ' + commentText(name) + ' | ' + commentText(source) + ' | ' +
    new Date().toISOString().slice(0, 10) + ' | draft: check GUIDE.md */';
  const baseTokens = readFileSync(join(sourceLook, 'tokens.css'), 'utf8');
  const plan = new Map([
    ['tokens.css', header + (baseTokens.includes('\r\n') ? '\r\n' : '\n') + replaceThemeSlots(baseTokens, theme.slots)],
    ['fonts/fonts.css', '/* No font files are bundled. Heading family: ' +
      commentText(info.fonts.heading ?? 'unspecified') + '. Body family: ' +
      commentText(info.fonts.body ?? 'unspecified') + '. Add licensed web fonts here. */\n'],
    ['logos/logo-on-light.svg', wordmark(name, info.colors.dk1)],
    ['logos/logo-on-dark.svg', wordmark(name, info.colors.lt1)],
  ]);
  for (const asset of ['base.css', 'components.css', 'charts.js', 'ui.js', 'templates', 'components.html']) {
    addCopies(plan, sourceLook, join(sourceLook, asset));
  }
  const html = [...plan].filter(([path, file]) => file.source && /\.html$/i.test(path))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, file]) => [path, readFileSync(file.source, 'utf8')]);
  let sourceBrand;
  for (const [, markup] of html) {
    sourceBrand = firstBrandName(markup);
    if (sourceBrand) break;
  }
  for (const [path, markup] of html) plan.set(path, brandHtml(markup, sourceBrand ?? 'Boncom', name));
  const candidates = addCandidates(plan, archive, info.images);
  plan.set('GUIDE.md', guide(name, source, info, theme, candidates));

  function updatedIndex() {
    const index = readIndex(root);
    const item = {
      id, name: name + ' (draft)', status: 'draft',
      useWhen: 'Pages for ' + name + '. Draft made from their PowerPoint template; check GUIDE.md first.',
      path: id + '/',
    };
    const existing = index.findIndex(entry => entry.id === id);
    if (existing < 0) index.push(item);
    else index[existing] = item;
    return json(index);
  }
  if (dryRun) {
    updatedIndex();
  } else {
    withLock(join(root, '.look-index.lock'), () => {
      validateOutput();
      const index = updatedIndex();
      const work = mkdtempSync(join(root, '.look-build-'));
      const staging = join(work, 'look');
      let installed = false;
      try {
        writePlan(staging, plan);
        mkdirSync(join(staging, 'logos/from-pptx'), { recursive: true });
        const nextIndex = join(work, 'index.json');
        writeFileSync(nextIndex, index);
        installDirectory(staging, output, work, () => renameSync(nextIndex, join(root, 'index.json')));
        installed = true;
      } finally {
        // A failed rollback leaves the previous directory available for recovery.
        if (installed || !stat(join(work, 'previous'))) {
          rmSync(work, { force: true, recursive: true });
        }
      }
    });
  }

  return { id, name, source, from, output, dryRun, themePart: info.themePart, slideSize: info.slideSize,
    layouts: info.layouts, logoCandidates: candidates, files: plannedFiles(plan), ...theme };
}

const options = {
  name: { type: 'string' },
  slug: { type: 'string' },
  from: { type: 'string' },
  root: { type: 'string' },
  force: { type: 'boolean' },
  'dry-run': { type: 'boolean' },
  json: { type: 'boolean' },
};

runCli(import.meta.url, help, options, true, (args, positionals) => {
  if (positionals.length !== 1) throw new InputError('Provide one PowerPoint file. Use --help for usage.');
  const summary = createDraft({ ...args, file: positionals[0], dryRun: args['dry-run'] });
  if (args.json) {
    console.log(json(summary).trimEnd());
    return;
  }
  const action = summary.dryRun ? 'Would create' : 'Created';
  console.log(action + ' draft look ' + summary.id + ' from ' + summary.source + '.');
  console.log(summary.output + ' (' + summary.files.length + ' files, ' + summary.adjustments.length +
    ' contrast adjustments, ' + summary.logoCandidates.length + ' logo candidates)');
  console.log(summary.dryRun ? 'Would update index.json.' : 'Updated index.json. Review GUIDE.md before using the look.');
  for (const warning of summary.warnings) console.log('Warning: ' + warning);
});
