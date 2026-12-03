import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { defaultRoot, runCli } from './lib/cli.mjs';
import { addCopies, InputError, installDirectory, isInside, json, lookPath, plannedFiles, readIndex, realLocation, stat, withLock, writePlan } from './lib/files.mjs';
import { preparePageHtml } from './lib/html.mjs';

export const help = 'Usage: node tools/new-page.mjs --look <id> --template <dashboard|report|one-pager|site> --out <dir> [--title "..."] [--root <repo root>] [--force]\n\n' +
  'Create a standalone page or site with local look files and sample assets.\n\n' +
  '  --look <id>        Look ID from index.json (required)\n' +
  '  --template <name>  dashboard, report, one-pager or site (required)\n' +
  '  --out <dir>        Output directory (required)\n' +
  '  --title <text>     Replace the page title and first heading\n' +
  '  --root <dir>       Framework root (default: parent of tools/)\n' +
  '  --force            Write generated files in a non-empty directory\n' +
  '  -h, --help         Show this help';

function templateFiles(source, template) {
  if (template === 'site') {
    const dir = join(source, 'templates/site');
    if (stat(dir)?.isDirectory()) {
      const names = readdirSync(dir, { withFileTypes: true })
        .filter(entry => entry.isFile() && /\.html$/i.test(entry.name)).map(entry => entry.name).sort();
      if (names.includes('index.html')) {
        return [['index.html', join(dir, 'index.html')],
          ...names.filter(name => name !== 'index.html').map(name => [name, join(dir, name)])];
      }
    }
    throw new InputError('The site template needs templates/site/index.html.');
  }
  const path = join(source, 'templates', template + '.html');
  if (!stat(path)?.isFile()) throw new InputError('Template does not exist: ' + template);
  return [['index.html', path]];
}

function folioMetadata(path) {
  const info = stat(path);
  if (!info) return {};
  if (!info.isFile()) throw new InputError('.folio.json must be a regular JSON file.');
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!data || Array.isArray(data) || typeof data !== 'object') {
    throw new InputError('.folio.json must contain an object.');
  }
  return data;
}

export function createPage({ look, template, out, title, root = defaultRoot, force = false }) {
  if (!look || !out?.trim() || !['dashboard', 'report', 'one-pager', 'site'].includes(template)) {
    throw new InputError('Provide --look, --template (dashboard, report, one-pager or site) and --out.');
  }
  root = realpathSync(root);
  const entry = readIndex(root).find(item => item.id === look);
  if (!entry) throw new InputError('Unknown look: ' + look + '. Check index.json.');
  const source = lookPath(root, look, entry.path ?? look);
  const requestedOutput = resolve(out);
  if (stat(requestedOutput)?.isSymbolicLink()) throw new InputError('Output must be a directory: ' + requestedOutput);
  const output = realLocation(requestedOutput);
  if ([root, source].includes(output) || isInside(output, root) || isInside(output, source) || isInside(source, output)) {
    throw new InputError('Choose an output folder separate from the framework root and source look.');
  }
  const pages = templateFiles(source, template);
  const warnings = [];
  const plan = new Map();
  for (const [name, path] of pages) {
    const prepared = preparePageHtml(readFileSync(path, 'utf8'), { site: template === 'site', title });
    plan.set(name, prepared.html);
    for (const warning of prepared.warnings) warnings.push(name + ' still references ' + warning);
  }
  for (const asset of ['tokens.css', 'base.css', 'components.css', 'charts.js', 'ui.js', 'fonts', 'logos', 'icons']) {
    addCopies(plan, source, join(source, asset), 'look');
  }
  const assets = join(source, 'templates/assets');
  addCopies(plan, assets, assets, 'assets');
  const localPackage = join(root, 'package.json');
  const packageFile = stat(localPackage) ? localPackage : join(defaultRoot, 'package.json');
  const { version } = JSON.parse(readFileSync(packageFile, 'utf8'));
  if (typeof version !== 'string' || !version.trim()) throw new Error('package.json must specify a version.');

  function validateOutput() {
    const info = stat(output);
    if (info && !info.isDirectory()) throw new InputError('Output must be a directory: ' + output);
    if (info && !force && readdirSync(output).length) {
      throw new InputError(output + ' is non-empty. Use --force to write generated files there.');
    }
  }
  validateOutput();
  const parent = dirname(output);
  mkdirSync(parent, { recursive: true });
  withLock(join(parent, '.' + basename(output) + '.page.lock'), () => {
    validateOutput();
    const folio = folioMetadata(join(output, '.folio.json'));
    plan.set('.folio.json', json({ ...folio, pack: look, framework: 'boncom-design-framework@' + version }));
    const work = mkdtempSync(join(parent, '.page-build-'));
    const staging = join(work, 'page');
    let installed = false;
    try {
      if (stat(output)) {
        cpSync(output, staging, { recursive: true, verbatimSymlinks: true });
        for (const path of ['look', 'assets', '.folio.json', ...pages.map(([name]) => name)]) {
          rmSync(join(staging, path), { force: true, recursive: true });
        }
      }
      writePlan(staging, plan);
      mkdirSync(join(staging, 'look'), { recursive: true });
      installDirectory(staging, output, work);
      installed = true;
    } finally {
      if (installed || !stat(join(work, 'previous'))) rmSync(work, { force: true, recursive: true });
    }
  });

  const pageNames = pages.map(([name]) => name);
  const files = [...pageNames, ...plannedFiles(plan).filter(path => !pageNames.includes(path))];
  return { look, template, output, files, warnings };
}

const options = {
  look: { type: 'string' },
  template: { type: 'string' },
  out: { type: 'string' },
  title: { type: 'string' },
  root: { type: 'string' },
  force: { type: 'boolean' },
};

runCli(import.meta.url, help, options, false, args => {
  const result = createPage(args);
  console.log('Created ' + result.template + ' in ' + (relative(process.cwd(), result.output) || '.') + '.');
  for (const file of result.files) console.log(file);
  for (const warning of result.warnings) console.log('Warning: ' + warning);
});
