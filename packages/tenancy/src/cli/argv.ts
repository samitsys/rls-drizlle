export type X01Command = 'init' | 'check' | 'probe' | 'indexes' | 'batch';
export type CliCommand = 'inventory' | 'doctor' | X01Command;
export const x01Commands: readonly X01Command[] = ['init', 'check', 'probe', 'indexes', 'batch'];
export function isX01Command(value: unknown): value is X01Command {
  return x01Commands.some(command => command === value);
}

export type CliArguments =
  | { readonly command: 'inventory'; readonly inventoryPath: string; readonly json: boolean }
  | { readonly command: 'doctor'; readonly inventoryPath: string; readonly json: boolean;
      readonly connectionEnv: string }
  | { readonly command: 'init'; readonly inventoryPath: string; readonly outDir: string;
      readonly dryRun: boolean; readonly overwrite: boolean; readonly json: boolean }
  | { readonly command: 'check'; readonly inventoryPath: string; readonly artifactsDir: string; readonly json: boolean }
  | { readonly command: 'probe'; readonly inventoryPath: string; readonly probePlanPath: string;
      readonly connectionEnv: string; readonly json: boolean }
  | { readonly command: 'indexes'; readonly inventoryPath: string; readonly connectionEnv: string; readonly json: boolean }
  | { readonly command: 'batch'; readonly batchPath: string; readonly json: boolean };

export type ArgvErrorCode =
  | 'ARGV_COMMAND_INVALID'
  | 'ARGV_FLAG_UNKNOWN'
  | 'ARGV_FLAG_DUPLICATE'
  | 'ARGV_VALUE_INVALID'
  | 'ARGV_INVENTORY_REQUIRED'
  | 'ARGV_CONNECTION_ENV_REQUIRED'
  | 'ARGV_CONNECTION_ENV_FORBIDDEN'
  | 'ARGV_DSN_FORBIDDEN';

export type ArgvParseResult =
  | { readonly ok: true; readonly kind: 'command'; readonly args: CliArguments }
  | { readonly ok: true; readonly kind: 'help'; readonly command: CliCommand | undefined }
  | { readonly ok: false; readonly code: ArgvErrorCode; readonly json: boolean };

function dsn(value: string): boolean {
  return /[a-z][a-z0-9+.-]*:\/\//i.test(value)
    || /(?:^|\s)(?:host|hostaddr|port|user|password|dbname|service)\s*=/i.test(value);
}

/** argv excludes executable/script. No env/file lookup, logging or connection. */
export function parseCliArgv(argv: readonly string[]): ArgvParseResult {
  if (recognizedX01Command(argv) !== undefined) return parseX01Argv(argv);
  return parseLegacyArgv(argv);
}

function parseLegacyArgv(argv: readonly string[]): ArgvParseResult {
  // Detect JSON intent without consuming values or trusting it to relax validation.
  const json = argv.includes('--json');
  const fail = (code: ArgvErrorCode): ArgvParseResult => ({ ok: false, code, json });
  if (argv.some(dsn)) return fail('ARGV_DSN_FORBIDDEN');
  let command: 'inventory' | 'doctor' | undefined;
  let help = false;
  let helpCommand = false;
  let inventoryPath: string | undefined;
  let connectionEnv: string | undefined;
  const flags = new Set<string>();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === undefined) return fail('ARGV_VALUE_INVALID');
    if (arg.startsWith('-')) {
      if (!['--help', '--json', '--inventory', '--connection-env'].includes(arg)) {
        return fail('ARGV_FLAG_UNKNOWN');
      }
      if (flags.has(arg)) return fail('ARGV_FLAG_DUPLICATE');
      flags.add(arg);
      if (arg === '--help') help = true;
      else if (arg !== '--json') {
        const value = argv[++index];
        if (value === undefined || value.length === 0 || value.startsWith('-')
          || value.trim() !== value || [...value].some(character => {
            const code = character.charCodeAt(0);
            return code <= 31 || code === 127;
          })) {
          return fail('ARGV_VALUE_INVALID');
        }
        if (arg === '--inventory') inventoryPath = value;
        else {
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) return fail('ARGV_VALUE_INVALID');
          connectionEnv = value;
        }
      }
    } else if (arg === 'help' && !helpCommand && command === undefined) {
      helpCommand = true;
      help = true;
    } else if ((arg === 'inventory' || arg === 'doctor') && command === undefined) {
      command = arg;
    } else return fail('ARGV_COMMAND_INVALID');
  }
  if (connectionEnv !== undefined && command !== 'doctor') return fail('ARGV_CONNECTION_ENV_FORBIDDEN');
  if (help) return { ok: true, kind: 'help', command };
  if (command === undefined) return fail('ARGV_COMMAND_INVALID');
  if (inventoryPath === undefined) return fail('ARGV_INVENTORY_REQUIRED');
  if (command === 'doctor') {
    if (connectionEnv === undefined) return fail('ARGV_CONNECTION_ENV_REQUIRED');
    return { ok: true, kind: 'command', args: { command, inventoryPath, connectionEnv, json } };
  }
  return { ok: true, kind: 'command', args: { command, inventoryPath, json } };
}

/** Skip value slots so a path named "probe" does not change legacy dispatch. */
export function recognizedX01Command(argv: readonly string[]): X01Command | undefined {
  const valueFlags = ['--inventory', '--connection-env', '--probe-plan', '--out-dir', '--artifacts-dir', '--batch'];
  for (let index = 0; index < argv.length; index++) {
    const value = argv[index];
    if (valueFlags.includes(value ?? '')) { index++; continue; }
    if (value === 'inventory' || value === 'doctor') return undefined;
    if (isX01Command(value)) return value;
  }
  return undefined;
}

function parseX01Argv(argv: readonly string[]): ArgvParseResult {
  const json = argv.includes('--json');
  const fail = (code: ArgvErrorCode): ArgvParseResult => ({ ok: false, code, json });
  if (argv.some(dsn)) return fail('ARGV_DSN_FORBIDDEN');
  const selected = recognizedX01Command(argv);
  if (selected === undefined) return fail('ARGV_COMMAND_INVALID');
  const allowed: Readonly<Record<X01Command, readonly string[]>> = {
    init: ['--inventory', '--out-dir', '--dry-run', '--overwrite'],
    check: ['--inventory', '--artifacts-dir'], probe: ['--inventory', '--probe-plan', '--connection-env'],
    indexes: ['--inventory', '--connection-env'], batch: ['--batch'],
  };
  const values = new Map<string, string>();
  const flags = new Set<string>();
  let command: X01Command | undefined, help = false, helpCommand = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === undefined) return fail('ARGV_VALUE_INVALID');
    if (arg.startsWith('-')) {
      if (!['--json', '--help', ...allowed[selected]].includes(arg)) return fail('ARGV_FLAG_UNKNOWN');
      if (flags.has(arg)) return fail('ARGV_FLAG_DUPLICATE');
      flags.add(arg);
      if (arg === '--help') help = true;
      if (['--json', '--help', '--dry-run', '--overwrite'].includes(arg)) continue;
      const value = argv[++index];
      if (value === undefined || value.length === 0 || value.startsWith('-') || value.trim() !== value
        || !value.isWellFormed() || /[\p{Cc}]/u.test(value)) return fail('ARGV_VALUE_INVALID');
      if (arg === '--connection-env' && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) return fail('ARGV_VALUE_INVALID');
      values.set(arg, value);
    } else if (arg === 'help' && command === undefined && !helpCommand) { help = true; helpCommand = true; }
    else if (arg === selected && command === undefined) command = selected;
    else return fail('ARGV_COMMAND_INVALID');
  }
  if (help) return { ok: true, kind: 'help', command };
  if (command === undefined) return fail('ARGV_COMMAND_INVALID');
  const inventoryPath = values.get('--inventory');
  if (command !== 'batch' && inventoryPath === undefined) return fail('ARGV_INVENTORY_REQUIRED');
  const connectionEnv = values.get('--connection-env');
  if ((command === 'probe' || command === 'indexes') && connectionEnv === undefined) return fail('ARGV_CONNECTION_ENV_REQUIRED');
  const common = { inventoryPath: inventoryPath ?? '', json };
  if (command === 'batch') {
    const batchPath = values.get('--batch');
    return batchPath === undefined ? fail('ARGV_VALUE_INVALID') : { ok: true, kind: 'command', args: { command, batchPath, json } };
  }
  if (command === 'init') {
    const outDir = values.get('--out-dir');
    return outDir === undefined ? fail('ARGV_VALUE_INVALID') : { ok: true, kind: 'command', args: {
      command, ...common, outDir, dryRun: flags.has('--dry-run'), overwrite: flags.has('--overwrite'),
    } };
  }
  if (command === 'check') {
    const artifactsDir = values.get('--artifacts-dir');
    return artifactsDir === undefined ? fail('ARGV_VALUE_INVALID') : { ok: true, kind: 'command', args: { command, ...common, artifactsDir } };
  }
  if (command === 'probe') {
    const probePlanPath = values.get('--probe-plan');
    return probePlanPath === undefined ? fail('ARGV_VALUE_INVALID') : { ok: true, kind: 'command', args: {
      command, ...common, probePlanPath, connectionEnv: connectionEnv ?? '',
    } };
  }
  return { ok: true, kind: 'command', args: { command, ...common, connectionEnv: connectionEnv ?? '' } };
}
