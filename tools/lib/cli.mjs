import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { InputError } from './files.mjs';

export const defaultRoot = fileURLToPath(new URL('../../', import.meta.url));

export function runCli(moduleUrl, help, options, allowPositionals, run) {
  if (!process.argv[1] || realpathSync(process.argv[1]) !== fileURLToPath(moduleUrl)) return;
  try {
    let args;
    try {
      args = parseArgs({ options: { ...options, help: { type: 'boolean', short: 'h' } }, allowPositionals });
    } catch (error) {
      throw new InputError(error.message);
    }
    if (args.values.help) console.log(help);
    else run(args.values, args.positionals);
  } catch (error) {
    console.error(error.message);
    process.exitCode = error instanceof InputError ? 1 : 2;
  }
}
