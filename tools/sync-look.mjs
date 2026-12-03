#!/usr/bin/env node
// Keep a look that builds on another look in step with it.
//
// A look such as visible-hand/ starts its base.css and components.css with an
// exact copy of the Boncom files, then adds its own rules after a marker line:
//
//   /* ══ Visible Hand look layer ══ */
//
// After the Boncom files change, this tool rebuilds each file as the current
// Boncom copy plus the look's own layer (everything from the marker down), and
// copies charts.js and ui.js. --check only reports whether the look is in step.

import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defaultRoot, runCli } from './lib/cli.mjs';
import { InputError, lookPath, readIndex } from './lib/files.mjs';

const help = `Usage: node tools/sync-look.mjs <look id> [--from <look id>] [--check] [--root <repo root>]

Rebuild a look's base.css and components.css from the source look (default:
boncom) plus the look's own layer below its "look layer" marker, and copy
charts.js and ui.js from the source look.

  --from <id>   Look to copy from (default: boncom)
  --check       Report files that are out of step and exit 1; change nothing
  --root <dir>  Framework root (default: parent of tools/)
  -h, --help    Show this help`;

const layered = ['base.css', 'components.css'];
const copied = ['charts.js', 'ui.js'];
const marker = /^\/\* ══ .+ look layer ══ \*\/[ \t]*$/m;

function pathFor(root, id) {
  const entry = readIndex(root).find(item => item.id === id);
  return lookPath(root, id, entry?.path ?? id);
}

export function buildLayered(source, current, name) {
  const match = marker.exec(current);
  if (!match) throw new InputError(name + ' has no "/* ══ … look layer ══ */" marker line.');
  const base = source.endsWith('\n') ? source : source + '\n';
  return base + '\n' + current.slice(match.index);
}

export function syncLook(root, id, { from = 'boncom', check = false } = {}) {
  if (id === from) throw new InputError('A look cannot sync from itself.');
  root = realpathSync(root);
  const sourceDir = pathFor(root, from);
  const lookDir = pathFor(root, id);
  const changed = [];
  for (const file of [...layered, ...copied]) {
    const source = readFileSync(join(sourceDir, file), 'utf8');
    const target = join(lookDir, file);
    const current = readFileSync(target, 'utf8');
    const next = layered.includes(file) ? buildLayered(source, current, id + '/' + file) : source;
    if (next === current) continue;
    changed.push(file);
    if (!check) writeFileSync(target, next);
  }
  return changed;
}

runCli(import.meta.url, help, {
  from: { type: 'string' },
  check: { type: 'boolean' },
  root: { type: 'string' },
}, true, (values, positionals) => {
  if (positionals.length !== 1) throw new InputError('Give one look ID. Run with --help for usage.');
  const [id] = positionals;
  const from = values.from ?? 'boncom';
  const changed = syncLook(values.root ?? defaultRoot, id, { from, check: values.check });
  if (!changed.length) console.log(id + ' is in step with ' + from + '.');
  else if (values.check) {
    console.log(id + ' is out of step with ' + from + ': ' + changed.join(', '));
    process.exitCode = 1;
  } else console.log('Updated ' + id + ': ' + changed.join(', '));
});
