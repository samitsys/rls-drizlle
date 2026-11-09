export type PostgresJsAdapterErrorCode =
  | 'POSTGRES_JS_SQL_ALREADY_CLAIMED' | 'POSTGRES_JS_BUSY'
  | 'POSTGRES_JS_QUARANTINING' | 'POSTGRES_JS_FAULTED'
  | 'POSTGRES_JS_CLOSED' | 'POSTGRES_JS_CLEANUP_UNCONFIRMED';

const messages: Readonly<Record<PostgresJsAdapterErrorCode, string>> = Object.freeze({
  POSTGRES_JS_SQL_ALREADY_CLAIMED: 'Postgres.js Sql is already claimed.',
  POSTGRES_JS_BUSY: 'Postgres.js adapter has an active operation.',
  POSTGRES_JS_QUARANTINING: 'Postgres.js adapter cleanup is pending.',
  POSTGRES_JS_FAULTED: 'Postgres.js adapter is permanently faulted.',
  POSTGRES_JS_CLOSED: 'Postgres.js adapter is closed.',
  POSTGRES_JS_CLEANUP_UNCONFIRMED: 'Postgres.js adapter cleanup was not confirmed.',
});

export class PostgresJsAdapterError extends Error {
  readonly code: PostgresJsAdapterErrorCode;
  constructor(code: PostgresJsAdapterErrorCode) {
    super(messages[code]);
    this.name = 'PostgresJsAdapterError';
    this.code = code;
  }
}

/** Presence is represented by membership, including a thrown undefined. */
export function addReason(reasons: unknown[], reason: unknown): void {
  if (!reasons.some(existing => Object.is(existing, reason))) reasons.push(reason);
}

export function lifecycleReason(reasons: readonly unknown[]): unknown {
  return reasons.length === 1 ? reasons[0]
    : new AggregateError(reasons, 'Tenant transaction lifecycle failed.');
}
