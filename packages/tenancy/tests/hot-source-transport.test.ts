import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { setImmediate as turn } from 'node:timers/promises';
import { test } from 'node:test';
import { map, Subject } from 'rxjs';
import { withTenantAuthorizationEmitter, withTenantAuthorizationObservable } from '../src/transport/hot-source.js';
import type { TenantEnvelope } from '../src/transport/hot-source.js';
import type { TenantAuthorizer } from '../src/contracts.js';

test('Subject: two subscribers to the same hot source get independent authorization, no cross-talk', async () => {
  const source = new Subject<TenantEnvelope<string>>();
  const receivedA: string[] = [];
  const receivedB: string[] = [];
  const authorizerA: TenantAuthorizer = { authorize: async access => access.tenantId === 'A' ? { tenantId: 'A' } : null };
  const authorizerB: TenantAuthorizer = { authorize: async access => access.tenantId === 'B' ? { tenantId: 'B' } : null };
  const subA = withTenantAuthorizationObservable(source, authorizerA).subscribe(({ payload }) => receivedA.push(payload));
  const subB = withTenantAuthorizationObservable(source, authorizerB).subscribe(({ payload }) => receivedB.push(payload));

  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'for-A' });
  source.next({ access: { tenantId: 'B', principal: {} }, payload: 'for-B' });
  await turn();

  assert.deepEqual(receivedA, ['for-A']); // for-B denied by A's authorizer, dropped for A only
  assert.deepEqual(receivedB, ['for-B']); // for-A denied by B's authorizer, dropped for B only
  subA.unsubscribe(); subB.unsubscribe();
});

test('Subject: revocation mid-stream denies only the next emission, not retroactively', async () => {
  const source = new Subject<TenantEnvelope<string>>();
  let authorized = true;
  const authorizer: TenantAuthorizer = { authorize: async access => authorized ? { tenantId: access.tenantId } : null };
  const received: string[] = [];
  const sub = withTenantAuthorizationObservable(source, authorizer).subscribe(({ payload }) => received.push(payload));

  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'first' });
  await turn();
  authorized = false;
  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'second-denied' });
  await turn();
  authorized = true;
  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'third' });
  await turn();

  assert.deepEqual(received, ['first', 'third']);
  sub.unsubscribe();
});

test('Subject: error from the source propagates unchanged', () => {
  const source = new Subject<TenantEnvelope<string>>();
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  let captured: unknown;
  withTenantAuthorizationObservable(source, authorizer).subscribe({ error: error => { captured = error; } });
  source.error(new Error('boom'));
  assert.ok(captured instanceof Error && captured.message === 'boom');
});

test('Subject: complete from the source propagates unchanged', () => {
  const source = new Subject<TenantEnvelope<string>>();
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  let completed = false;
  withTenantAuthorizationObservable(source, authorizer).subscribe({ complete: () => { completed = true; } });
  source.complete();
  assert.equal(completed, true);
});

test('Subject: unsubscribing stops future authorization work (finalize/cancel honored)', async () => {
  const source = new Subject<TenantEnvelope<string>>();
  let calls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => { calls++; return { tenantId: access.tenantId }; } };
  const sub = withTenantAuthorizationObservable(source, authorizer).subscribe(() => {});

  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'x' });
  await turn();
  assert.equal(calls, 1);
  sub.unsubscribe();
  source.next({ access: { tenantId: 'A', principal: {} }, payload: 'y' });
  await turn();
  assert.equal(calls, 1);
});

test('Subject: standard rxjs operators compose normally on top of the wrapped observable', async () => {
  const source = new Subject<TenantEnvelope<number>>();
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const doubled: number[] = [];
  const sub = withTenantAuthorizationObservable(source, authorizer).pipe(map(({ payload }) => payload * 2)).subscribe(v => doubled.push(v));
  source.next({ access: { tenantId: 'A', principal: {} }, payload: 5 });
  await turn();
  assert.deepEqual(doubled, [10]);
  sub.unsubscribe();
});

test('EventEmitter: two listeners on the same event get independent authorization, no cross-talk', async () => {
  const emitter = new EventEmitter();
  const receivedA: string[] = [];
  const receivedB: string[] = [];
  const authorizerA: TenantAuthorizer = { authorize: async access => access.tenantId === 'A' ? { tenantId: 'A' } : null };
  const authorizerB: TenantAuthorizer = { authorize: async access => access.tenantId === 'B' ? { tenantId: 'B' } : null };
  const stopA = withTenantAuthorizationEmitter<string>(emitter, 'probe', authorizerA, payload => receivedA.push(payload));
  const stopB = withTenantAuthorizationEmitter<string>(emitter, 'probe', authorizerB, payload => receivedB.push(payload));

  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'for-A' });
  emitter.emit('probe', { access: { tenantId: 'B', principal: {} }, payload: 'for-B' });
  await turn();

  assert.deepEqual(receivedA, ['for-A']);
  assert.deepEqual(receivedB, ['for-B']);
  stopA(); stopB();
});

test('EventEmitter: teardown stops future authorization work', async () => {
  const emitter = new EventEmitter();
  let calls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => { calls++; return { tenantId: access.tenantId }; } };
  const stop = withTenantAuthorizationEmitter<string>(emitter, 'probe', authorizer, () => {});

  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'x' });
  await turn();
  assert.equal(calls, 1);
  stop();
  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'y' });
  await turn();
  assert.equal(calls, 1);
});

test('EventEmitter: denied emission is dropped for that listener, authorizer still reauthorizes per event', async () => {
  const emitter = new EventEmitter();
  let authorized = true;
  const authorizer: TenantAuthorizer = { authorize: async access => authorized ? { tenantId: access.tenantId } : null };
  const received: string[] = [];
  const stop = withTenantAuthorizationEmitter<string>(emitter, 'probe', authorizer, payload => received.push(payload));

  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'first' });
  await turn();
  authorized = false;
  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'second-denied' });
  await turn();
  authorized = true;
  emitter.emit('probe', { access: { tenantId: 'A', principal: {} }, payload: 'third' });
  await turn();

  assert.deepEqual(received, ['first', 'third']);
  stop();
});
