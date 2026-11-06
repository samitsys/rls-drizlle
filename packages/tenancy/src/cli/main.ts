#!/usr/bin/env node
import { runCli } from './index.js';

const cancellation = new AbortController();
const cancel = (): void => cancellation.abort();
process.on('SIGINT', cancel);
process.on('SIGTERM', cancel);
process.stdout.on('error', () => { process.exitCode = 3; });
process.stderr.on('error', () => { process.exitCode = 3; });

try {
  const output = await runCli(process.argv.slice(2), cancellation.signal);
  process.exitCode = output.exitCode;
  await new Promise<void>((resolve, reject) => {
    process.stdout.write(output.stdout, error => error ? reject(error) : resolve());
  });
  await new Promise<void>((resolve, reject) => {
    process.stderr.write(output.stderr, error => error ? reject(error) : resolve());
  });
} catch {
  // Stream/internal failures are not safe to serialize. No unhandled raw stack.
  process.exitCode = 3;
} finally {
  process.removeListener('SIGINT', cancel);
  process.removeListener('SIGTERM', cancel);
}
