/** Synthetic bytes/ports only: no Sql, sockets, secrets or PostgreSQL. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackendFrameGate, createPostgresJsWireWitness } from './support/postgres-js-wire-witness.js';
function frame(tag: number, payload = Buffer.alloc(0)) {
  const result = Buffer.alloc(5 + payload.length); result[0] = tag; result.writeInt32BE(payload.length + 4, 1); payload.copy(result, 5); return result;
}
const commit = frame(67, Buffer.from('COMMIT\0')), rollback = frame(67, Buffer.from('ROLLBACK\0')), ready = frame(90, Buffer.from('I'));
function fixture() {
  const output: Buffer[] = [], held: { frameBytes: number; targetForwardedBytes: 0; heldSuffixBytes: number }[] = [];
  let failures = 0, pauses = 0, resumes = 0, writable = true, queued = 0;
  const gate = createBackendFrameGate({ forward: bytes => { output.push(Buffer.from(bytes)); return writable; }, queuedBytes: () => queued,
    pause: () => { pauses++; }, resume: () => { resumes++; }, held: value => held.push(value), fail: () => { failures++; } });
  return { gate, output, held, get failures() { return failures; }, get pauses() { return pauses; }, get resumes() { return resumes; },
    block: () => { writable = false; }, unblock: () => { writable = true; }, queue: (n: number) => { queued = n; } };
}
for (const [tag, packet, size] of [['COMMIT', commit, 12], ['ROLLBACK', rollback, 14]] as const) {
  test(`PJ04 protocol ${tag}: every split retains whole C, including tag/length, before event`, () => {
    for (let split = 0; split <= packet.length; split++) {
      const f = fixture(); f.gate.arm(tag);
      f.gate.push(packet.subarray(0, split));
      assert.equal(Buffer.concat(f.output).length, 0); assert.equal(f.held.length, split === packet.length ? 1 : 0);
      f.gate.push(packet.subarray(split));
      assert.equal(Buffer.concat(f.output).length, 0); assert.equal(f.held.length, 1);
      assert.deepEqual(f.held[0], { frameBytes: size, targetForwardedBytes: 0, heldSuffixBytes: 0 });
      f.gate.push(ready); assert.equal(Buffer.concat(f.output).length, 0); assert.equal(f.gate.snapshot().heldSuffixBytes, ready.length);
      f.gate.close(); f.gate.close(); assert.equal(f.failures, 0); assert.equal(f.gate.snapshot().bufferedBytes, 0);
    }
  });
  test(`PJ04 protocol ${tag}: bytewise, coalesced prefix/C/Z and opaque canary privacy`, () => {
    const prefix = Buffer.concat([frame(82, Buffer.from('synthetic-auth-canary')), frame(68, Buffer.from('COMMIT\0opaque-canary'))]);
    for (const fragmented of [false, true]) {
      const f = fixture(); f.gate.arm(tag); const all = Buffer.concat([prefix, packet, ready]);
      if (fragmented) for (const byte of all) f.gate.push(Buffer.from([byte])); else f.gate.push(all);
      assert.deepEqual(Buffer.concat(f.output), prefix); assert.equal(f.held.length, 1); assert.equal(f.failures, 0);
      assert.equal(f.gate.snapshot().heldSuffixBytes, ready.length); assert(f.pauses > 0);
      assert(!JSON.stringify({ held: f.held, snapshot: f.gate.snapshot() }).includes('canary'));
      f.gate.close();
    }
  });
}
test('PJ04 protocol: non-target C byte-identical, no arming from opaque payload; duplicate/closed arm rejected', () => {
  const f = fixture(); f.gate.arm('COMMIT'); f.gate.push(rollback); f.gate.push(frame(68, Buffer.from('COMMIT\0')));
  assert.deepEqual(Buffer.concat(f.output), Buffer.concat([rollback, frame(68, Buffer.from('COMMIT\0'))])); assert.equal(f.held.length, 0);
  assert.throws(() => f.gate.arm('ROLLBACK'), { message: 'PJ04_WIRE_ARM_INVALID' });
  f.gate.close(); assert.throws(() => f.gate.arm('COMMIT'), { message: 'PJ04_WIRE_ARM_INVALID' });
});
test('PJ04 protocol: header bounds/minimum/non-C maximum streamed without full-frame allocation', () => {
  for (const length of [0, 1, 2, 3, -1, 1048576, 2147483647]) {
    const f = fixture(), header = Buffer.alloc(5); header[0] = 68; header.writeInt32BE(length, 1); f.gate.push(header);
    assert.equal(f.failures, 1); assert.equal(f.output.length, 0); f.gate.eof(); assert.equal(f.failures, 1);
  }
  const f = fixture(); f.gate.push(frame(90)); assert.equal(f.failures, 0);
  const header = Buffer.alloc(5); header[0] = 68; header.writeInt32BE(1048575, 1); f.gate.push(header);
  let remaining = 1048571;
  while (remaining) { const n = Math.min(remaining, 65536); f.gate.push(Buffer.alloc(n)); remaining -= n; }
  f.gate.eof(); assert.equal(f.failures, 0); assert.equal(Buffer.concat(f.output).length, 1048581);
});
test('PJ04 protocol: malformed C/cstring/oversized candidate never forwards header/payload', () => {
  for (const payload of [Buffer.alloc(0), Buffer.alloc(65, 65), Buffer.from('COMMIT'), Buffer.from('COM\0MIT\0')]) {
    const f = fixture(); f.gate.arm('COMMIT'); f.gate.push(frame(67, payload)); assert.equal(f.failures, 1); assert.equal(f.output.length, 0);
  }
  const f = fixture(); f.gate.push(frame(67, Buffer.concat([Buffer.alloc(63, 65), Buffer.from([0])]))); assert.equal(f.failures, 0);
});
test('PJ04 protocol: partial EOF/queues/frames/held suffix/backpressure/watchdog fail closed', () => {
  for (const n of [1, 4, 5, 9]) {
    const f = fixture(); f.gate.arm('COMMIT'); f.gate.push(commit.subarray(0, n)); f.gate.eof(); assert.equal(f.failures, 1); assert.equal(f.output.length, 0);
  }
  const large = fixture(); large.gate.push(Buffer.alloc(262145)); assert.equal(large.failures, 1);
  const many = fixture(); many.gate.push(Buffer.concat(Array.from({ length: 4097 }, () => frame(90)))); assert.equal(many.failures, 1);
  const held = fixture(); held.gate.arm('COMMIT'); held.gate.push(commit); held.gate.push(Buffer.alloc(262144)); assert.equal(held.failures, 1);
  const blocked = fixture(); blocked.block(); const opaque = frame(68, Buffer.from('synthetic-backpressure'));
  blocked.gate.push(opaque); assert.equal(Buffer.concat(blocked.output).length, 5); assert(blocked.pauses > 0);
  blocked.unblock(); blocked.gate.drain(); assert.deepEqual(Buffer.concat(blocked.output), opaque); assert.equal(blocked.resumes, 1);
  blocked.queue(262144); blocked.gate.push(Buffer.from([90])); assert.equal(blocked.failures, 1);
  const timeout = fixture(); timeout.gate.arm('COMMIT'); timeout.gate.expire(); timeout.gate.expire(); timeout.gate.close();
  assert.equal(timeout.failures, 1); assert.equal(timeout.held.length, 0); assert.equal(timeout.gate.snapshot().bufferedBytes, 0);
});
test('PJ04 protocol: invalid/non-loopback destinations reject before listener construction, fixed private message', async () => {
  for (const port of [0, -1, 65536, 1.5, NaN, Infinity]) {
    await assert.rejects(createPostgresJsWireWitness({ host: '127.0.0.1', port }, createBackendFrameGate), { message: 'PJ04_WIRE_DESTINATION_INVALID' });
  }
  await assert.rejects(createPostgresJsWireWitness({ host: 'synthetic-host-canary' as '127.0.0.1', port: 1 }, createBackendFrameGate), { message: 'PJ04_WIRE_DESTINATION_INVALID' });
});
