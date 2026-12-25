# @rls-drizzle/tenancy

Multitenancy library for NestJS with native **Drizzle ORM** integration and
data isolation through **PostgreSQL Row-Level Security (RLS)**.

Functional reference: [`@nestarc/tenancy`](https://github.com/nestarc/nestjs-tenancy)
(Prisma). This library is an independent implementation for Drizzle, not a fork.

## Installation

Requires **Node.js >= 26**. The package is ESM-only.

```bash
npm install @rls-drizzle/tenancy drizzle-orm@1.0.0-rc.5 pg@8.23.1
npm install --save-dev @types/pg@8.23.1
```

Peer dependencies are pinned to exact versions. `drizzle-orm` is the only
required one; all others are optional, so install only what you use:

| To use | Also install |
|---|---|
| `./drizzle` | `pg@8.23.1`, `@types/pg@8.23.1` |
| `./nest` | the `pg` packages above, plus `@nestjs/common@12.3.3`, `@nestjs/core@12.3.3`, `reflect-metadata@0.2.2`, `rxjs@7.8.2` |
| `./postgres-js` | `postgres@4.1.0` |
| `./postgres-js/nest` | `postgres@4.1.0` and the NestJS packages above |
| `./cache/ioredis` | `ioredis@6.0.0` |
| `./transport/bullmq` | `bullmq@6.7.4` |
| `./transport/bull-classic` | `bull@4.16.5` ([read this first](#bull-classic-dependencies-with-security-advisories)) |
| `./transport/kafka` | `kafkajs@2.2.4` |
| `./transport/nats` | `@nats-io/jetstream@3.4.0`, `@nats-io/nats-core@3.4.0` |
| `./transport/grpc` | `@grpc/grpc-js@1.14.7` |
| `./transport/hot-source` | `rxjs@7.8.2` |

The remaining subpaths need no additional packages: `.` (core contracts),
`./context` (authorization runtime without a database), `./cli`
(inventory/doctor), `./cache`, `./search` and `./transport` (common contract
and Temporal).

### TypeScript settings

With `skipLibCheck: true`, no extra steps are needed. With
`skipLibCheck: false`, the `drizzle-orm@1.0.0-rc.5` declarations require:

- `mysql2` as a dev dependency, because Drizzle's own types import it;
- if you also enable `exactOptionalPropertyTypes`, a patch to Drizzle's
  declarations. It is never applied automatically and must be reapplied after
  every install:

  ```bash
  node node_modules/@rls-drizzle/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"
  ```

## Security model: read before use

1. **Fail closed.** Any operation without an authorized context fails. It
   never runs unfiltered.
2. **Authentication and authorization are external.** A `tenantId` received
   in a header or JWT is only a claim; your `authorizer` decides whether the
   principal may access it.
3. **Context is per transaction, not per session.** Each `set_config(key,
   value, true)` is local to the transaction, on the SAME connection leased
   from the pool. It is never a persisted session variable. Since 0.1.2, the
   check for leftover context and the write take one statement each, whatever
   the number of dimensions: an empty transaction is 4 statements (`BEGIN`,
   check, write, `COMMIT`).
4. **The application role must not be a superuser or have `BYPASSRLS`.**

The library does not create your RLS policies. Isolation depends on the
policies and roles configured in your database. Full details:
[security model](https://github.com/samitsys/rls-drizlle/blob/main/docs/security.md)
(in Portuguese).

## Quickstart: `TenantDatabase` (a single tenant dimension)

For the simplest case, where a single `tenantId` defines isolation:

```ts
import { Pool } from 'pg';
import { defineRelations } from 'drizzle-orm';
import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createTenantDatabase } from '@rls-drizzle/tenancy/drizzle';
import type { TenantAuthorizer } from '@rls-drizzle/tenancy';

const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey(),
  tenantId: uuid('tenant_id').notNull(),
  total: text('total').notNull(),
});
const relations = defineRelations({ invoices }, () => ({}));

const authorizer: TenantAuthorizer = {
  // Never trust the incoming tenantId without checking that the principal may access it.
  async authorize({ tenantId, principal }) {
    const allowed = await myAuthService.canAccessTenant(principal, tenantId);
    return allowed ? { tenantId } : null; // null = denied, fail closed
  },
};

const db = createTenantDatabase({
  pool: new Pool({ /* ... */ }),
  relations,
  authorizer,
  tenantIdType: 'uuid',        // or 'text'
  settingKey: 'app.tenant_id', // the GUC used by your RLS policies
});

const rows = await db.transaction(
  { tenantId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', principal: currentUser },
  async (tx) => tx.db.select().from(invoices), // filtered by your RLS policies
);
```

## Quickstart: `ContextDatabase` (multiple dimensions and profiles)

For scenarios with more than one isolation dimension (organization, user,
specific accounts) and more than one access mode (profile), use
`defineRlsContext` with `createContextDatabase`.

```ts
import { defineRlsContext } from '@rls-drizzle/tenancy';
import { createContextDatabase } from '@rls-drizzle/tenancy/drizzle';
import type { ContextAuthorizer } from '@rls-drizzle/tenancy';

const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    // "Who am I": only the authenticated user's identity.
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    // Organization-wide view (administrative operations).
    organization: { allowed: ['organization', 'subject'], required: ['organization'], empty: {} },
    // Access restricted to specific accounts within an organization.
    accounts: {
      allowed: ['organization', 'subject', 'accounts'],
      required: ['organization', 'accounts'],
      empty: { accounts: 'deny' }, // an empty account array is always denied, never "no filter"
    },
  },
});

const authorizer: ContextAuthorizer<typeof context.dimensions, typeof context.profiles> = {
  async authorize(request) {
    // request.profile is one of the profiles above; request.principal is what
    // YOU passed to db.transaction(...). Resolve it against your own
    // authorization service. Never echo values back without validating them.
    const resolved = await myAuthService.resolve(request.principal, request.profile);
    if (!resolved) return null; // fail closed
    return resolved; // { profile: request.profile, values: { organization, subject, accounts? } }
  },
};

const db = createContextDatabase({ pool, relations, context, authorizer });

await db.transaction(
  { profile: 'accounts', principal: currentUser },
  async (tx, metadata) => {
    // metadata.values.organization / .subject / .accounts are resolved and typed
    return tx.db.select().from(accountBalances);
  },
);
```

## Nested transactions (same profile): real savepoints

`tx.transaction(work)` opens a real `SAVEPOINT` on the same connection, with
the SAME profile and metadata as the parent (it never switches context):

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  await tx.db.insert(ledger).values({ /* ... */ });
  try {
    await tx.transaction(async (child) => {
      await child.db.update(balances).set({ /* ... */ });
      throw new Error('some business rule failed');
    });
  } catch {
    // the child's savepoint was rolled back (ROLLBACK TO); the parent is still healthy and can continue.
  }
  await tx.db.insert(auditLog).values({ /* ... */ }); // still runs, still commits
});
```

## Child context with another profile: `withContext`

Use `tx.withContext(...)` when a unit of work needs to narrow (never widen)
to a different profile **within the same transaction and connection**. For
example, an operation authorized by `accounts` may internally need an
`organization`-only or `identity`-only view. This method exists only on
`ContextTransaction`, not on the legacy `TenantTransaction`.

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx, parent) => {
  // parent.values: { organization, accounts: ['acc-1'] }

  await tx.withContext(
    { profile: 'organization', principal }, // genuinely reauthorized, by the same authorizer
    async (child, metadata) => {
      // metadata.values.organization === parent.values.organization (verified)
      // In here, the accounts GUC (`app.account_scope`) keeps the parent's
      // value: withContext never WIDENS what the child profile did not request.
      return child.db.select().from(organizationWideReport);
    },
  );

  // Back here, the parent's `accounts` scope has been explicitly restored
  // (RELEASE SAVEPOINT does not undo set_config by itself; the library handles it).
  await tx.db.select().from(accountBalances); // still sees only the parent's accounts
});
```

### No-escalation rule (fail closed by construction)

A child context can only **narrow or repeat** what the parent has already
resolved, never widen it, even if the `authorizer` returns something broader:

1. Every **required** dimension of the child profile must already be
   **present** in the parent's `values`. For example, `identity` and
   `organization` can be opened from an `accounts` parent that has resolved
   `subject` and `organization`. The reverse, an `identity` parent opening
   `accounts`, is never possible, because that parent never resolved
   `organization` or `accounts`.
2. Every dimension present in **both** must be equal (scalar dimensions), or
   the child must be a **subset** of the parent (array dimensions).

Any violation throws `CONTEXT_ESCALATION_DENIED` **before** a savepoint is
opened (no SQL is executed for a denied attempt).

```ts
await db.transaction({ profile: 'organization', principal }, async (tx) => {
  await tx.withContext({ profile: 'accounts', principal }, async () => { /* ... */ });
  // -> throws CONTEXT_ESCALATION_DENIED: the `organization` parent never resolved `accounts`.
});
```

## Automatic join via `AsyncLocalStorage`

Calling `db.transaction(...)` again **inside** a running `work` callback
**of the same `ContextDatabase` instance** does not throw
`TENANT_TRANSACTION_REENTRY`. The call automatically joins the active
transaction through `withContext`, and is reauthorized and checked against
the no-escalation rule like any other. You do not need custom helpers to
detect whether a transaction is already open.

```ts
async function chargeAccount(principal: unknown, accountId: string) {
  // Works both standalone and from within another unit of work already open
  // on the SAME `db` instance. The same no-escalation rule applies when joining.
  return db.transaction({ profile: 'accounts', principal }, async (tx) => {
    await tx.db.update(accounts).set({ /* ... */ }).where(/* ... */);
  });
}
```

Different `createContextDatabase` instances **never** see each other, even
when they share a pool: each has its own `AsyncLocalStorage`. There is no
join across instances.

## Concurrency: queued, never racing

If two `tx.transaction(...)`/`tx.withContext(...)` calls are started "at the
same time" under the same parent (for example, through `Promise.all`), they
**never** run concurrent SQL on the same connection. The second one enters an
internal queue and starts only after the first has fully finished (savepoint
released or rolled back). By contrast, `tx.db` and `tx.rollback()` need the
connection to be free immediately and cannot be queued, so they are rejected
with `TENANT_TRANSACTION_BUSY`:

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  // Safe: never two queries on the same connection at once, even with
  // different profiles or N calls started together.
  const [a, b] = await Promise.all([
    tx.withContext({ profile: 'organization', principal }, (child) => child.db.select().from(x)),
    tx.withContext({ profile: 'identity', principal }, (child) => child.db.select().from(y)),
  ]);
});
```

## Raw SQL on the active context's connection

Always use `` tx.db.execute(sql`...`) `` to run raw SQL inside a transaction,
including calls to `SECURITY DEFINER` functions. Never use `pool.query(...)`
there: it takes **another connection** from the pool, outside the current
context and transaction, losing the GUCs your RLS policies rely on.

```ts
import { sql } from 'drizzle-orm';

await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  const rows = await tx.db.execute<{ total: number }>(
    sql`SELECT compute_total_for_account(${accountId})`, // SECURITY DEFINER function
  );
});
```

### `query()`: for adapters without an explicit `tx`

`tx.db.execute` is only available to code that received `tx` from the
callback. An adapter that only has the top-level `ContextDatabase` injected
(for example, through `CONTEXT_DATABASE` in Nest) should use `db.query()`
instead of `pool.query()`. It runs on the connection and transaction of the
frame **already active in the calling branch** (through `AsyncLocalStorage`)
and never opens its own connection:

```ts
// Inside a transaction already opened somewhere up the call stack:
const { rows, rowCount } = await db.query<{ user_id: string; role: string }>(
  'SELECT user_id, role FROM work_item_people($1, $2, $3::uuid[])',
  [userId, workspaceId, refs],
);
```

- **No automatic savepoint.** It inherits the semantics of the active frame.
- **No fallback to the pool.** It rejects with `CONTEXT_NOT_ACTIVE` when there
  is no active context and `TENANT_SCOPE_CLOSED` when the frame is closed. It
  never acquires another connection.
- **`text` is trusted application SQL.** Always pass untrusted values through
  `params` (`$1`/`$2`), never by interpolation. Transaction/session control
  commands (`BEGIN`/`COMMIT`/`ROLLBACK`/`SAVEPOINT`/`RELEASE`/`SET`/`RESET`/
  `DISCARD`/`START`/`PREPARE` and synonyms) and multiple statements are
  rejected before being sent, with `CONTEXT_QUERY_COMMAND_REJECTED`. This is a
  necessary defense, **not** a SQL sandbox. See "`query()` trust boundary" in
  the [security model](https://github.com/samitsys/rls-drizlle/blob/main/docs/security.md).
- **`rowCount` comes from the driver** (`result.rowCount` in `pg`), never from
  `rows.length`, preserving the distinction between `0` and `null`.
- It uses the same FIFO/BUSY mechanism as `tx.transaction()` and
  `tx.withContext()`: it never overlaps on the same connection.

## NestJS integration

```ts
import { Module } from '@nestjs/common';
import { TenancyModule } from '@rls-drizzle/tenancy/nest';

@Module({
  imports: [TenancyModule.forContext({ pool, relations, context, authorizer })],
})
export class AppModule {}
```

Inject the `CONTEXT_DATABASE` token (or `TENANT_DATABASE` when using
`TenancyModule.forRoot`) wherever you need the `ContextDatabase` or
`TenantDatabase`.

For asynchronous configuration (see the `AsyncContextTenancyOptions` and
`AsyncTenancyOptions` types):

```ts
TenancyModule.forContextAsync({
  inject: [POOL_TOKEN, AUTHORIZER_TOKEN],
  useFactory: async (pool: Pool, authorizer: ContextAuthorizer<D, P>) => ({ pool, relations, context, authorizer }),
});
// Legacy equivalent: TenancyModule.forRootAsync({ inject, useFactory }).
```

## Error codes (`TenancyError.code`)

| Code | When |
|---|---|
| `CONTEXT_CONFIG_INVALID` | `createContextDatabase`/`defineRlsContext` received a malformed configuration. |
| `CONTEXT_ACCESS_REQUIRED` | The access request passed to `db.transaction`/`withContext` is malformed (unknown profile, missing `principal`). |
| `CONTEXT_ACCESS_DENIED` | `authorizer.authorize(...)` returned `null`. |
| `CONTEXT_AUTHORIZATION_FAILED` | `authorizer.authorize(...)` threw an exception. |
| `CONTEXT_RESOLUTION_INVALID` | The `authorizer` returned a resolution that does not match the declared profile/dimensions. |
| `CONTEXT_REQUIRED_MISSING` | The resolution did not include a dimension required by the profile. |
| `CONTEXT_EMPTY_DENIED` | An array dimension (`uuid[]`) resolved to empty in a profile that forbids it (`empty: 'deny'`). |
| `CONTEXT_SCOPE_MISMATCH` | `assertContextScopeEqual` found two diverging resolutions (resource vs. database). |
| `CONTEXT_ESCALATION_DENIED` | A `withContext` call or automatic join tried to widen the parent's scope. |
| `CONTEXT_NOT_ACTIVE` | `query()` was called with no active context. |
| `CONTEXT_QUERY_COMMAND_REJECTED` | The `query()` text contains a transaction/session control command or multiple statements. |
| `TENANT_CONFIG_INVALID` | `createTenantDatabase` received a malformed configuration. |
| `TENANT_ACCESS_REQUIRED` | Malformed `tenantId`/`principal` in `db.transaction(...)`. |
| `TENANT_ACCESS_DENIED` | `authorizer.authorize(...)` returned `null` (legacy path). |
| `TENANT_RESOLUTION_INVALID` | The legacy `authorizer` returned an invalid `tenantId`. |
| `TENANT_TRANSACTION_REENTRY` | `db.transaction(...)` was called inside another one on an instance without join support (such as the legacy `TenantDatabase`). |
| `TENANT_SCOPE_CLOSED` | A retained `tx` was used outside its own `work` callback. |
| `TENANT_SESSION_CONTEXT_PRESENT` | The connection already had a tenant GUC set before the preflight check (leak from an earlier session). |
| `TENANT_TRANSACTION_ROLLBACK` | `tx.rollback()` was called explicitly. |
| `TENANT_TRANSACTION_BUSY` | `tx.db`/`tx.rollback()` was called while a child was using the connection. |
| `TENANT_TRANSACTION_INCOMPLETE` | A `work` callback returned with a child still active or queued, never awaited. |
| `TENANT_TRANSACTION_LIMIT` | The transaction's savepoint limit was reached (`Number.MAX_SAFE_INTEGER`). |
| `TENANT_TRANSACTION_COMMAND_UNCONFIRMED` | The driver acknowledged a SQL command (`BEGIN`/`COMMIT`/savepoint/`set_config`) with an unexpected response. |

Each subsystem has its own error class and codes, **never** mixed with
`TenancyError`:

| Class | Area | Codes |
|---|---|---|
| `TenantTransportError` | Transports | `TENANT_TRANSPORT_CONTEXT_MISSING`, `TENANT_TRANSPORT_UNAUTHORIZED` |
| `TenantCacheError` | Cache adapter | `TENANT_CACHE_UNAUTHORIZED`, `TENANT_CACHE_BACKEND_FAILURE` |
| `CacheSqlCompositionError` | Cache + SQL composition | `TENANT_CACHE_SQL_UNAUTHORIZED`, `TENANT_CACHE_SQL_SCOPE_DIVERGENCE` |
| `ResourceKeyError` | Cache keys | `EMPTY_DIMENSION` |
| `PostgresJsAdapterError` | `postgres-js` adapter | `POSTGRES_JS_SQL_ALREADY_CLAIMED`, `POSTGRES_JS_BUSY`, `POSTGRES_JS_QUARANTINING`, `POSTGRES_JS_FAULTED`, `POSTGRES_JS_CLOSED`, `POSTGRES_JS_CLEANUP_UNCONFIRMED` |
| `NestTenancyError` | NestJS modules | `TENANT_NEST_CONFIG_INVALID`, `TENANT_NEST_FACTORY_FAILED`, `TENANT_NEST_DUPLICATE_REGISTRATION`, `TENANT_NEST_BINDING_INVALID`, `TENANT_NEST_BOOTSTRAP_INCOMPLETE`, `TENANT_NEST_NOT_ACTIVE`, `TENANT_NEST_CLOSED` |

## Transports

Each adapter extracts a `TenantAccessRequest` from the message or job envelope
and passes it through `deliverWithAuthorization`, the single point every
delivery goes through. Each delivery, including every retry or redelivery,
gets a **fresh** `authorizer.authorize()` call. No adapter implements retries,
backoff or idempotency; those remain the responsibility of the broker and
your application.

There is one subpath per adapter, because most export a function named
`withTenantAuthorization` with a transport-specific signature.

| Transport | Where the context travels | Function | Subpath |
|---|---|---|---|
| BullMQ | `job.data.access` (structured job data) | `withTenantAuthorization` | `./transport/bullmq` |
| Bull classic | `job.data.access` | `withTenantAuthorization` | `./transport/bull-classic` |
| Kafka | `x-tenant-access` header | `withTenantAuthorization` | `./transport/kafka` |
| NATS/JetStream | `x-tenant-access` header (`MsgHdrs`) | `withTenantAuthorization` | `./transport/nats` |
| Unary gRPC | `x-tenant-access` metadata | `withTenantAuthorization` | `./transport/grpc` |
| Temporal | Activity `{access, payload}` envelope | `withTenantAuthorization` | `./transport` |
| Hot sources (EventEmitter/RxJS) | `{access, payload}` envelope per emission | `withTenantAuthorizationEmitter`/`withTenantAuthorizationObservable` | `./transport/hot-source` |

Queue example (BullMQ; Bull classic and Temporal follow the same structured
envelope pattern):

```ts
import { Worker } from 'bullmq';
import { tenantJobData, withTenantAuthorization } from '@rls-drizzle/tenancy/transport/bullmq';

// Producer: when enqueuing, wrap the payload with the already authenticated claim.
await queue.add('charge-account', tenantJobData({ tenantId, principal }, { accountId, amount }));

// Consumer: never runs without reauthorizing this specific attempt,
// including on every BullMQ retry.
new Worker('charge-account', withTenantAuthorization(authorizer, async (payload: { accountId: string; amount: number }, resolution, job) => {
  // payload: { accountId, amount }; resolution.tenantId was reauthorized for THIS attempt.
  await chargeAccount(resolution.tenantId, payload.accountId, payload.amount);
}), { connection });
```

Header-based messaging example (Kafka; NATS/JetStream follows the same header
pattern, using `MsgHdrs`):

```ts
import { tenantProducerRecord, withTenantAuthorization } from '@rls-drizzle/tenancy/transport/kafka';

// Producer
await producer.send(tenantProducerRecord('charges', { tenantId, principal }, JSON.stringify(payload)));

// Consumer: one reauthorization per message, not per consumer group connection/session.
await consumer.run({ eachMessage: withTenantAuthorization(authorizer, async (value, resolution) => {
  await handle(resolution.tenantId, JSON.parse(value?.toString() ?? '{}'));
}) });
```

Unary gRPC example (the metadata carries the claim):

```ts
import { withTenantAuthorization } from '@rls-drizzle/tenancy/transport/grpc';

server.addService(definition, {
  charge: withTenantAuthorization(authorizer, async (request, resolution, call) => { /* ... */ }),
});
```

Hot source example (EventEmitter, reauthorized per emission and per
subscriber):

```ts
import { withTenantAuthorizationEmitter } from '@rls-drizzle/tenancy/transport/hot-source';

const stop = withTenantAuthorizationEmitter(emitter, 'charge-event', authorizer, (payload, resolution) => {
  // reauthorized for this specific emission; each subscriber uses its own authorizer.
});
```

### Bull classic: dependencies with security advisories

`bull` is an optional peer, so this only affects you if you install it.
`bull@4.16.5` brings in two transitive dependencies with known moderate
vulnerabilities:

- **`uuid@8.3.2`** ([GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)):
  `bull` only calls `uuid.v4()`, which is not affected. To use the patched
  version, add this to your application's root `package.json` (npm ignores
  `overrides` declared by dependencies):

  ```json
  { "overrides": { "bull": { "uuid": "11.1.1" } } }
  ```

- **`cron-parser@4.9.0`** ([GHSA-r9w7-75q6-r884](https://github.com/advisories/GHSA-r9w7-75q6-r884)):
  a malicious cron expression can exhaust the process's memory. `bull` parses
  it for repeatable jobs (`repeat.cron`), so never accept that expression from
  untrusted users. Do not force `cron-parser@5` through an override: `bull`
  depends on `parseExpression`, which is part of the v4 API.

For new projects, prefer BullMQ (`./transport/bullmq`).

## Cache

**Key composition**: deterministic, with no content-based collisions
(netstring-style framing):

```ts
import { resourceKey } from '@rls-drizzle/tenancy/cache';

const key = resourceKey({ app: 'billing', environment: 'prod', resource: 'invoice-list', version: 'v1', tenantId, scope: ['locale=en-US'] });
```

**Cache adapter**: reauthorizes on **every** call (`get`/`set`/`delete`), never
just once at construction. If access is revoked after a value has been cached,
the NEXT call is denied, even if the value is still physically in the backend:

```ts
import { createTenantCache } from '@rls-drizzle/tenancy/cache';
import { ioredisBackend } from '@rls-drizzle/tenancy/cache/ioredis';

const cache = createTenantCache(ioredisBackend(redisClient), authorizer);
await cache.set({ tenantId, principal }, key, JSON.stringify(data), 60_000);
const cached = await cache.get({ tenantId, principal }, key);
```

**Cache + SQL composition**: authorizes before checking the cache. On a *miss*,
it reauthorizes immediately before the query and refuses to cache under the
old resolution if the two diverge:

```ts
import { cachedTenantQuery } from '@rls-drizzle/tenancy/cache';

const invoices = await cachedTenantQuery({
  cache, access: { tenantId, principal },
  dimensions: { app: 'billing', environment: 'prod', resource: 'invoices', version: 'v1' },
  ttlMs: 30_000,
  authorize: access => authorizer.authorize(access), // the SAME authorizer used by the database path
  query: resolution => db.transaction({ tenantId: resolution.tenantId, principal }, tx => tx.db.select().from(invoicesTable)),
});
```

**Explicit invalidation**: only the key you compose yourself, never a wildcard
or global reset. The default migration path is to increment `version` (old and
new formats coexist until they expire):

```ts
import { invalidateResourceKey } from '@rls-drizzle/tenancy/cache';

await invalidateResourceKey(cache, { tenantId, principal }, { app: 'billing', environment: 'prod', resource: 'invoices', version: 'v1', tenantId });
```

## Search: PostgreSQL full-text

These are **query-shape** helpers with no authorization of their own. Always
run them inside an authorized transaction; isolation comes from RLS, not from
the helpers. They always use PostgreSQL's `english` text search configuration
and compute `to_tsvector` at query time.

```ts
import { and, eq } from 'drizzle-orm';
import { tsMatches, tsRank } from '@rls-drizzle/tenancy/search';

await db.transaction({ tenantId, principal }, async (tx) => tx.db
  .select({ id: invoices.id, rank: tsRank(invoices.description, 'overdue') })
  .from(invoices)
  .where(and(eq(invoices.tenantId, tenantId), tsMatches(invoices.description, 'overdue')))
  .orderBy(/* ... */));
```

## CLI: RLS inventory audit (`tenancy-internal`)

All commands reject any argument that looks like a connection string/DSN. The
real connection only comes from a named environment variable:

```bash
# Checks only the SHAPE of the declared inventory (connects to nothing).
npx tenancy-internal inventory --inventory ./rls-inventory.json

# Connects and checks the inventory against the live Postgres catalog.
# The connection string is never an argument, only the name of the environment variable is.
DATABASE_URL=postgres://... npx tenancy-internal doctor --inventory ./rls-inventory.json --connection-env DATABASE_URL

# Initializes/validates/probes artifacts from the same inventory.
mkdir -p ./rls-artifacts # init requires an existing directory
npx tenancy-internal init --inventory ./rls-inventory.json --out-dir ./rls-artifacts
npx tenancy-internal check --inventory ./rls-inventory.json --artifacts-dir ./rls-artifacts
npx tenancy-internal probe --inventory ./rls-inventory.json --probe-plan ./probe.json --connection-env DATABASE_URL
npx tenancy-internal indexes --inventory ./rls-inventory.json --connection-env DATABASE_URL
npx tenancy-internal batch --batch ./batch-plan.json

# --json on any command produces structured output instead of text.
```

Inventory format (v2, multiple dimensions; v1, with a single dimension, is
also accepted):

```json
{
  "version": 2,
  "dimensions": { "organization": { "settingKey": "app.tenant_id", "type": "uuid" } },
  "runtimeRole": "fixture_app",
  "schemas": ["billing"],
  "emptyIntent": false,
  "tables": [
    {
      "schema": "billing", "name": "invoices", "scope": "protected", "forceRls": true,
      "bindings": { "organization": { "dimension": "organization", "column": "organization_id", "columnType": "uuid", "requireNotNull": true } },
      "policy": { "profile": "pg18-context-v2", "command": "all", "mode": "permissive", "roles": ["fixture_app"],
        "using": { "op": "eq", "binding": "organization" }, "withCheck": { "op": "eq", "binding": "organization" } }
    },
    { "schema": "billing", "name": "plans", "scope": "shared", "justification": "public catalog, no tenant data" }
  ]
}
```

`doctor` returns a `status` (`conformant`/`findings`/`usage-error`/
`execution-error`/`inconclusive`/`unsupported`/`cancelled`), the list of
`checksExecuted` (`inventory-v1`/`inventory-v2`/`catalog-roles`/
`catalog-tables`/`catalog-policies`/`catalog-grants`) and typed `findings`,
never just "ok"/"not ok".

## `postgres-js` adapter (alternative driver)

Same model as `TenantDatabase`/`ContextDatabase`, but on top of a postgres.js
`Sql` connection opened by YOUR application instead of a `pg.Pool`. The
`ownership: 'exclusive-consumer-owned-close-on-fault'` option is required and
makes connection ownership explicit:

```ts
import postgres from 'postgres';
import { createPostgresJsTenantDatabase } from '@rls-drizzle/tenancy/postgres-js';

const sql = postgres(connectionString);
const db = createPostgresJsTenantDatabase({
  sql, ownership: 'exclusive-consumer-owned-close-on-fault',
  relations, authorizer, tenantIdType: 'uuid', settingKey: 'app.tenant_id',
});
await db.transaction({ tenantId, principal }, async (tx) => tx.db.select().from(invoices));
await db.shutdown(); // the only shutdown point: never close `sql` yourself while a transaction is in flight
```

There is also `createPostgresJsContextDatabase` (the multi-profile equivalent)
and a dedicated Nest module, `PostgresJsTenancyModule`, in
`@rls-drizzle/tenancy/postgres-js/nest` (tokens `POSTGRES_JS_TENANT_DATABASE`
and `POSTGRES_JS_CONTEXT_DATABASE`).

**Note:** `withContext` and automatic join exist only in the `pg` adapter
(`createContextDatabase`), not in this one.

## Authorizing a resource without a database

To validate the SAME context for a non-SQL resource (a queue, a search index,
an external service) without opening a connection, use `createContextRuntime`
or `createTenantRuntime` with the same dimension definition and `authorizer`.
Then use `assertContextScopeEqual` to confirm that the resource and database
resolutions agree before relying on both:

```ts
import { createContextRuntime, assertContextScopeEqual } from '@rls-drizzle/tenancy/context';

const resource = createContextRuntime({ context, authorizer });
await resource.run({ profile: 'organization', principal }, async (resourceScope) => {
  return db.transaction({ profile: 'organization', principal }, async (tx, dbScope) => {
    assertContextScopeEqual(context, resourceScope, dbScope); // throws CONTEXT_SCOPE_MISMATCH if they diverge
    // only now touch the resource AND the database, knowing both resolved the SAME scope
  });
});
```

## PgBouncer

`TenantDatabase` and `ContextDatabase` have been validated against a real
PgBouncer in session and transaction modes. No separate API is needed.

## More documentation

The repository documentation is currently in Portuguese:

- [Architecture](https://github.com/samitsys/rls-drizlle/blob/main/docs/architecture.md):
  technical design and responsibility boundaries.
- [Security](https://github.com/samitsys/rls-drizlle/blob/main/docs/security.md):
  threat model and isolation guarantees.
- [Compatibility](https://github.com/samitsys/rls-drizlle/blob/main/docs/compatibility.md):
  Node.js, NestJS, Drizzle and PostgreSQL versions actually tested.
- [Decisions](https://github.com/samitsys/rls-drizlle/tree/main/docs/decisions):
  architecture decision records.

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) from version 0.1.1
onward. Version 0.1.0 was published under PolyForm Noncommercial 1.0.0.
