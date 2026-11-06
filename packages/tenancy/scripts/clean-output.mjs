import { existsSync, lstatSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const targets = new Map([
  ['test', new URL('../.test-dist', import.meta.url)],
  ['build', new URL('../dist', import.meta.url)],
]);
const target = targets.get(process.argv[2]);
if (process.argv.length !== 3 || target === undefined) {
  throw new Error('Expected exactly one output target: test or build.');
}
const output = fileURLToPath(target);
// Never follow user-provided symlinks or accept arbitrary cleanup paths.
// lstat also detects dangling symlinks, unlike existsSync alone.
let metadata;
try {
  metadata = lstatSync(output);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (metadata?.isSymbolicLink() || (metadata !== undefined && !metadata.isDirectory())) {
  throw new Error('Refusing to clean an output path that is not a regular directory.');
}
if (metadata !== undefined && existsSync(output)) rmSync(output, { recursive: true });
