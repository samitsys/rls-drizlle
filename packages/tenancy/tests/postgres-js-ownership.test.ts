import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwnership } from '../src/postgres-js/ownership.js';
import { claimSql } from '../src/postgres-js/ownership.js';
import postgres from 'postgres';
import { PostgresJsAdapterError } from '../src/postgres-js/index.js';

const zero = () => ({ connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
const code = (expected: string) => (reason: unknown) => reason instanceof PostgresJsAdapterError && reason.code === expected;

test('PJ04-SHUTDOWN ready/closed and active refusal do not call driver ports', async () => {
  let calls = 0;
  const owner = createOwnership({ state: 'constructing', token: undefined }, {
    close: async () => { calls++; }, stats: () => { calls++; return zero(); },
  });
  owner.constructed();
  const token = owner.admit();
  assert.throws(() => owner.admit(), code('POSTGRES_JS_BUSY'));
  await assert.rejects(owner.shutdown(), code('POSTGRES_JS_BUSY'));
  owner.success(token);
  await owner.shutdown(); await owner.shutdown();
  assert.throws(() => owner.admit(), code('POSTGRES_JS_CLOSED'));
  assert.equal(calls, 0);
});

test('PJ04-GATE quarantine stays closed until close settlement and stats0', async () => {
  const close = Promise.withResolvers<void>();
  let closes = 0, reads = 0;
  const owner = createOwnership({ state: 'constructing', token: undefined }, {
    close: () => { closes++; return close.promise; }, stats: () => { reads++; return zero(); },
  });
  owner.constructed(); const token = owner.admit(); owner.quarantine(token);
  assert.throws(() => owner.assertActive(token), { code: 'TENANT_SCOPE_CLOSED' });
  const pending = owner.cleanup(token);
  await assert.rejects(owner.shutdown(), code('POSTGRES_JS_QUARANTINING'));
  assert.throws(() => owner.admit(), code('POSTGRES_JS_QUARANTINING'));
  assert.equal(closes, 1); assert.equal(reads, 0);
  close.resolve(); assert.deepEqual(await pending, []);
  assert.equal(reads, 1);
  owner.success(owner.admit()); await owner.shutdown();
});

for (const [name, stats] of [
  ['nonzero', () => ({ ...zero(), leased: 1 })],
  ['missing', () => ({ connections: 0 })],
  ['extra', () => ({ ...zero(), extra: 0 })],
  ['invalid', () => ({ ...zero(), opening: '0' })],
  ['throws', () => { throw undefined; }],
  ['getter-throws', () => Object.defineProperty(zero(), 'idle', { enumerable: true, get() { throw new Error('owned-stats-getter'); } })],
] as const) test(`PJ04-GATE ${name} stats is terminal, not end-repaired`, async () => {
  const owner = createOwnership({ state: 'constructing', token: undefined }, { close: async () => {}, stats });
  owner.constructed(); const token = owner.admit(); owner.quarantine(token);
  const failures = await owner.cleanup(token);
  assert(failures.some(code('POSTGRES_JS_CLEANUP_UNCONFIRMED')));
  if (name === 'throws') assert.equal(failures[0], undefined);
  assert.throws(() => owner.admit(), code('POSTGRES_JS_FAULTED'));
  await assert.rejects(owner.shutdown(), code('POSTGRES_JS_FAULTED'));
});

test('PJ04-PRIMARY close rejection preserves undefined and faults even with stats0', async () => {
  const owner = createOwnership({ state: 'constructing', token: undefined }, {
    close: async () => { throw undefined; }, stats: zero,
  });
  owner.constructed(); const token = owner.admit(); owner.quarantine(token);
  assert.deepEqual(await owner.cleanup(token), [undefined]);
  assert.throws(() => owner.admit(), code('POSTGRES_JS_FAULTED'));
});

test('PJ04-OWN nonfresh stats do not claim a real Sql, while a claim is permanent across construction failure', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 }); let calls = 0;
  try {
    assert.throws(() => claimSql(sql, { close: async () => { calls++; }, stats: () => ({ ...zero(), waiting: 1 }) }, 'TENANT_CONFIG_INVALID'), { code: 'TENANT_CONFIG_INVALID' });
    const owner = claimSql(sql, { close: async () => { calls++; }, stats: zero }, 'TENANT_CONFIG_INVALID');
    owner.constructionFailed();
    assert.throws(() => claimSql(sql, { close: async () => { calls++; }, stats: () => { calls++; return zero(); } }, 'TENANT_CONFIG_INVALID'), code('POSTGRES_JS_SQL_ALREADY_CLAIMED'));
    assert.equal(calls, 0); assert.deepEqual(sql.stats, zero());
  } finally { await sql.end(); }
});
