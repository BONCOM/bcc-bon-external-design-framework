import {
  copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync,
  renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export class InputError extends Error {}

export function stat(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

export function isInside(parent, path) {
  const remainder = relative(parent, path);
  return Boolean(remainder) && remainder !== '..' && !remainder.startsWith('..' + sep) && !isAbsolute(remainder);
}

export function realLocation(path) {
  if (stat(path)) return realpathSync(path);
  return join(realLocation(dirname(path)), relative(dirname(path), path));
}

export function lookPath(root, id, indexedPath = id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(id)) {
    throw new InputError('Invalid look ID: ' + id);
  }
  if (typeof indexedPath !== 'string' || !indexedPath || isAbsolute(indexedPath)) {
    throw new InputError('Invalid path for look ' + id + '.');
  }
  const path = resolve(root, indexedPath);
  if (!isInside(root, path) || !isInside(root, realLocation(path))) {
    throw new InputError('Look ' + id + ' must be inside the framework root.');
  }
  if (!stat(path)?.isDirectory()) throw new InputError('Look folder does not exist: ' + id);
  return realpathSync(path);
}

export function readIndex(root) {
  const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'));
  if (!Array.isArray(index) || index.some(entry => !entry || typeof entry.id !== 'string')) {
    throw new Error('index.json must contain an array of look entries with IDs.');
  }
  return index;
}

export function addCopies(plan, base, path, output = '') {
  const info = stat(path);
  if (!info) return;
  const target = join(output, relative(base, path));
  if (info.isFile()) {
    plan.set(target, { source: path });
  } else if (info.isDirectory()) {
    const names = readdirSync(path).sort();
    if (!names.length) plan.set(target, { directory: true });
    for (const name of names) addCopies(plan, base, join(path, name), output);
  } else {
    throw new Error('Expected a regular file or directory: ' + path);
  }
}

export function plannedFiles(plan) {
  return [...plan].filter(([, file]) => !file.directory).map(([path]) => path).sort();
}

export function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

export function writePlan(destination, plan) {
  mkdirSync(destination, { recursive: true });
  for (const [path, file] of plan) {
    const target = join(destination, path);
    if (file.directory) {
      mkdirSync(target, { recursive: true });
    } else {
      mkdirSync(dirname(target), { recursive: true });
      if (file.source) copyFileSync(file.source, target);
      else writeFileSync(target, file);
    }
  }
}

// Keep the old directory available until the replacement and any metadata update succeed.
export function installDirectory(staging, destination, work, finish = () => {}) {
  const previous = stat(destination) ? join(work, 'previous') : null;
  if (previous) renameSync(destination, previous);
  let installed = false;
  try {
    renameSync(staging, destination);
    installed = true;
    finish();
  } catch (error) {
    if (installed) renameSync(destination, staging);
    if (previous) renameSync(previous, destination);
    throw error;
  }
}

export function withLock(lock, run) {
  try {
    mkdirSync(lock);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Error('Another operation holds ' + lock + '. Try again when it finishes.');
  }
  try {
    return run();
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
}
