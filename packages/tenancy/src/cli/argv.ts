export type CliCommand = 'inventory' | 'doctor';

export type CliArguments =
  | { readonly command: 'inventory'; readonly inventoryPath: string; readonly json: boolean }
  | { readonly command: 'doctor'; readonly inventoryPath: string; readonly json: boolean;
      readonly connectionEnv: string };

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
  // Detect JSON intent without consuming values or trusting it to relax validation.
  const json = argv.includes('--json');
  const fail = (code: ArgvErrorCode): ArgvParseResult => ({ ok: false, code, json });
  if (argv.some(dsn)) return fail('ARGV_DSN_FORBIDDEN');
  let command: CliCommand | undefined;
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
