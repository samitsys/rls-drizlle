const messages = {
  CONTEXT_CONFIG_INVALID: 'RLS context configuration is invalid.',
  CONTEXT_ACCESS_REQUIRED: 'Valid RLS context access is required.',
  CONTEXT_ACCESS_DENIED: 'RLS context access was denied.',
  CONTEXT_AUTHORIZATION_FAILED: 'RLS context authorization failed.',
  CONTEXT_RESOLUTION_INVALID: 'RLS context authorization returned an invalid resolution.',
  CONTEXT_REQUIRED_MISSING: 'A required RLS context dimension is missing.',
  CONTEXT_EMPTY_DENIED: 'An empty RLS context dimension was denied.',
  CONTEXT_SCOPE_MISMATCH: 'RLS context scopes do not match.',
  CONTEXT_ESCALATION_DENIED: 'RLS child context escalates beyond its parent scope.',
  TENANT_CONFIG_INVALID: 'Tenant configuration is invalid.',
  TENANT_ACCESS_REQUIRED: 'Valid tenant access is required.',
  TENANT_ACCESS_DENIED: 'Tenant access was denied.',
  TENANT_RESOLUTION_INVALID: 'Tenant authorization returned an invalid resolution.',
  TENANT_TRANSACTION_REENTRY: 'Tenant execution cannot be nested.',
  TENANT_SCOPE_CLOSED: 'Tenant execution scope is closed.',
  TENANT_SESSION_CONTEXT_PRESENT: 'Tenant session context is already present.',
  TENANT_TRANSACTION_ROLLBACK: 'Tenant transaction rollback was requested.',
  TENANT_TRANSACTION_BUSY: 'Tenant transaction has an active child.',
  TENANT_TRANSACTION_INCOMPLETE: 'Tenant transaction callback ended with an active child.',
  TENANT_TRANSACTION_LIMIT: 'Tenant transaction savepoint limit was reached.',
  TENANT_TRANSACTION_COMMAND_UNCONFIRMED: 'Tenant transaction command was not confirmed.',
  CONTEXT_NOT_ACTIVE: 'No active RLS context for this query.',
  CONTEXT_QUERY_COMMAND_REJECTED: 'query() text contains a transaction/session control command or multiple statements.',
} as const;

export type TenancyErrorCode = keyof typeof messages;

export class TenancyError extends Error {
  readonly code: TenancyErrorCode;

  constructor(code: TenancyErrorCode) {
    super(messages[code]);
    this.name = 'TenancyError';
    this.code = code;
  }
}
