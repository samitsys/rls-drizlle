/** Private test protocol only. Neither function depends on lexical runtime imports:
 * the installed worker materializes these exact functions with explicit ports. */
export interface FramePorts {
  forward(bytes: Buffer): boolean;
  queuedBytes(): number;
  pause(): void;
  resume(): void;
  held(value: { frameBytes: number; targetForwardedBytes: 0; heldSuffixBytes: number }): void;
  fail(): void;
}
export function createBackendFrameGate(ports: FramePorts) {
  const limit = 262144;
  let header = Buffer.alloc(5), used = 0, remaining = 0, candidate: Buffer | undefined, candidateUsed = 0;
  let expected: 'COMMIT' | 'ROLLBACK' | undefined, armed = false, held = false, closed = false, blocked = false;
  let queue: Buffer[] = [], buffered = 0, frames = 0, forwarded = 0, targetBytes = 0, suffixBytes = 0;
  const fail = (): void => { if (!closed) { closed = true; queue = []; buffered = 0; candidate = undefined; ports.pause(); ports.fail(); } };
  const reserved = () => buffered + used + candidateUsed + targetBytes + ports.queuedBytes();
  const write = (bytes: Buffer) => {
    forwarded += bytes.length;
    try { if (!ports.forward(bytes)) { blocked = true; ports.pause(); } }
    catch { fail(); return; }
    if (reserved() > limit) fail();
  };
  function consume(bytes: Buffer): void {
    let offset = 0;
    while (offset < bytes.length && !closed) {
      if (held) {
        const n = bytes.length - offset;
        if (reserved() + n > limit) { fail(); return; }
        queue.push(Buffer.from(bytes.subarray(offset))); buffered += n; suffixBytes += n; return;
      }
      if (blocked) {
        const n = bytes.length - offset;
        if (reserved() + n > limit) { fail(); return; }
        queue.push(Buffer.from(bytes.subarray(offset))); buffered += n; return;
      }
      if (remaining === 0 && candidate === undefined) {
        const n = Math.min(5 - used, bytes.length - offset);
        bytes.copy(header, used, offset, offset + n); used += n; offset += n;
        if (used < 5) continue;
        const length = header.readInt32BE(1);
        if (length < 4 || length + 1 > 1048576 || ++frames > 4096) { fail(); return; }
        remaining = length - 4;
        if (header[0] === 67) {
          if (remaining < 1 || remaining > 64) { fail(); return; }
          candidate = Buffer.alloc(remaining + 5); header.copy(candidate); candidateUsed = 5; used = 0;
        } else {
          used = 0; write(Buffer.from(header));
          if (remaining === 0) continue;
        }
      }
      if (blocked || closed) continue;
      const n = Math.min(remaining, bytes.length - offset);
      if (candidate !== undefined) {
        bytes.copy(candidate, candidateUsed, offset, offset + n); candidateUsed += n;
      } else if (n > 0) write(bytes.subarray(offset, offset + n));
      offset += n; remaining -= n;
      if (remaining === 0 && candidate !== undefined) {
        const packet = candidate; candidate = undefined; candidateUsed = 0;
        const payload = packet.subarray(5);
        if (payload[payload.length - 1] !== 0 || payload.subarray(0, -1).includes(0)) { fail(); return; }
        const target = expected === 'COMMIT' ? Buffer.from('COMMIT\0') : Buffer.from('ROLLBACK\0');
        if (expected !== undefined && payload.equals(target)) {
          held = true; targetBytes = packet.length; ports.pause();
          const suffix = bytes.length - offset;
          if (reserved() + suffix > limit) { fail(); return; }
          if (suffix) { queue.push(Buffer.from(bytes.subarray(offset))); buffered += suffix; suffixBytes += suffix; }
          ports.held({ frameBytes: packet.length, targetForwardedBytes: 0, heldSuffixBytes: suffixBytes }); return;
        }
        write(packet);
      }
    }
  }
  return Object.freeze({
    arm(target: 'COMMIT' | 'ROLLBACK') {
      if (closed || armed || (target !== 'COMMIT' && target !== 'ROLLBACK')) throw new Error('PJ04_WIRE_ARM_INVALID');
      armed = true; expected = target;
    },
    push(bytes: Buffer) {
      if (closed) return;
      if (bytes.length > limit || reserved() + bytes.length > limit) { fail(); return; }
      consume(bytes);
    },
    drain() {
      if (closed || held) return;
      blocked = false;
      const pending = queue; queue = []; buffered = 0;
      for (const bytes of pending) consume(bytes);
      if (!blocked && !held && !closed) ports.resume();
    },
    eof() { if (used || remaining || candidate !== undefined || blocked || held) fail(); },
    expire() { fail(); }, // Pure watchdog port for test-only terminal counterproofs.
    close() { closed = true; queue = []; buffered = 0; used = 0; remaining = 0; candidate = undefined; candidateUsed = 0; targetBytes = 0; },
    snapshot() { return { frames, forwardedBytes: forwarded, bufferedBytes: reserved(), held, closed, heldSuffixBytes: suffixBytes }; },
  });
}
export type FrameGateFactory = typeof createBackendFrameGate;
export type WireFactory = typeof createPostgresJsWireWitness;

export async function createPostgresJsWireWitness(destination: { host: '127.0.0.1'; port: number }, createGate: FrameGateFactory) {
  const { createServer, connect } = await import('node:net');
  if (Reflect.ownKeys(destination).length !== 2 || destination.host !== '127.0.0.1' || !Number.isSafeInteger(destination.port) || destination.port < 1 || destination.port > 65535) throw new Error('PJ04_WIRE_DESTINATION_INVALID');
  type Pair = { id: number; front: import('node:net').Socket; back: import('node:net').Socket;
    gate: ReturnType<FrameGateFactory>; done: Promise<void>; finish(): void; close(): Promise<void>; dropping: boolean };
  const pairs = new Map<number, Pair>();
  const refused = new Map<import('node:net').Socket, Promise<void>>();
  let retiredFrames = 0;
  let accepted = 0, closed = false, armed = false, failed = false, drops = 0;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let target: { pair: Pair; held: ReturnType<typeof Promise.withResolvers<{ frameBytes: number; targetForwardedBytes: 0; heldSuffixBytes: number }>>; observed: boolean } | undefined;
  let terminal: Promise<void> | undefined;
  const failure = Promise.withResolvers<never>(); void failure.promise.catch(() => undefined);
  const fail = (): void => {
    if (closed || failed) return;
    failed = true; failure.reject(new Error('PJ04_WIRE_FAILED'));
    target?.held.reject(new Error('PJ04_WIRE_HELD_FAILED'));
    for (const pair of pairs.values()) { pair.gate.close(); pair.front.destroy(); pair.back.destroy(); }
  };
  const totalTimer = setTimeout(fail, 12000);
  const server = createServer(front => {
    if (closed || failed || pairs.size >= 2 || accepted >= 4) {
      const done = new Promise<void>(resolve => front.once('close', () => { refused.delete(front); resolve(); }));
      refused.set(front, done); front.on('error', () => {}); front.destroy(); fail(); return;
    }
    const back = connect({ host: destination.host, port: destination.port });
    const id = ++accepted, completion = Promise.withResolvers<void>();
    let ended = 0;
    const gate = createGate({
      forward: bytes => front.write(bytes), queuedBytes: () => front.writableLength,
      pause: () => back.pause(), resume: () => back.resume(), fail,
      held: value => {
        if (target?.pair.id !== id || target.observed) { fail(); return; }
        target.observed = true; holdTimer = setTimeout(fail, 4000); target.held.resolve(value);
      },
    });
    const settle = () => {
      if (++ended === 2) {
        retiredFrames += gate.snapshot().frames; pairs.delete(id);
        front.removeAllListeners(); back.removeAllListeners(); completion.resolve();
      }
    };
    const pair: Pair = { id, front, back, gate, done: completion.promise, finish: settle, dropping: false,
      async close() {
        pair.dropping = true; gate.close(); front.destroy(); back.destroy(); await completion.promise;
        front.removeAllListeners(); back.removeAllListeners();
      } };
    pairs.set(id, pair);
    for (const socket of [front, back]) {
      socket.on('error', () => { if (!pair.dropping) fail(); });
      socket.once('close', () => { if (!pair.dropping && !closed) fail(); settle(); });
    }
    // Frontend/startup/auth are blind, backpressured bytes, never parsed or logged.
    front.on('data', bytes => {
      if (!Buffer.isBuffer(bytes)) { fail(); return; }
      if (bytes.length + back.writableLength > 262144) { fail(); return; }
      try { if (!back.write(bytes)) front.pause(); } catch { fail(); }
    });
    back.on('drain', () => { if (!closed && !failed) front.resume(); });
    back.on('data', bytes => {
      if (!Buffer.isBuffer(bytes)) { fail(); return; }
      gate.push(bytes);
    });
    back.on('end', () => {
      if (pair.dropping) return;
      if (drops === 1 && target?.pair.id !== id) { void pair.close().catch(fail); }
      else { gate.eof(); fail(); }
    });
    front.on('end', () => {
      if (pair.dropping) return;
      if (drops === 1 && target?.pair.id !== id) { void pair.close().catch(fail); }
      else fail();
    });
    front.on('drain', () => gate.drain());
  });
  server.on('error', fail);
  try {
    await Promise.race([failure.promise, new Promise<void>((resolve, reject) => {
      const error = () => reject(new Error('PJ04_WIRE_LISTEN_FAILED'));
      server.once('error', error);
      server.listen({ host: '127.0.0.1', port: 0 }, () => { server.off('error', error); resolve(); });
    })]);
  } catch {
    clearTimeout(totalTimer); server.close(); throw new Error('PJ04_WIRE_LISTEN_FAILED');
  }
  const address = server.address();
  if (address === null || typeof address === 'string') { clearTimeout(totalTimer); server.close(); throw new Error('PJ04_WIRE_ADDRESS_INVALID'); }
  const bounded = async (operation: Promise<void>): Promise<void> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { await Promise.race([operation, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('PJ04_WIRE_CLOSE_TIMEOUT')), 4000); })]); }
    finally { clearTimeout(timer); }
  };
  return Object.freeze({
    port: address.port,
    arm(tag: 'COMMIT' | 'ROLLBACK') {
      if (closed || failed || armed || pairs.size !== 1) throw new Error('PJ04_WIRE_ARM_INVALID');
      const pair = [...pairs.values()][0]!; pair.gate.arm(tag); armed = true;
      const held = Promise.withResolvers<{ frameBytes: number; targetForwardedBytes: 0; heldSuffixBytes: number }>();
      void held.promise.catch(() => undefined); target = { pair, held, observed: false };
      const observed = Promise.race([held.promise, failure.promise]); void observed.catch(() => undefined);
      return Object.freeze({ pairId: pair.id, held: observed,
        async drop() {
          if (closed || failed || !target?.observed || target.pair !== pair || drops !== 0) throw new Error('PJ04_WIRE_DROP_INVALID');
          drops++; clearTimeout(holdTimer); await bounded(pair.close());
        } });
    },
    snapshot() {
      return { acceptedPairs: accepted, livePairs: pairs.size, listenerListening: server.listening, failed, pairDropCount: drops,
        frames: retiredFrames + [...pairs.values()].reduce((sum, pair) => sum + pair.gate.snapshot().frames, 0),
        bufferedBytes: [...pairs.values()].reduce((sum, pair) => sum + pair.gate.snapshot().bufferedBytes + pair.back.writableLength, 0) };
    },
    close(): Promise<void> {
      if (terminal !== undefined) return terminal;
      closed = true; clearTimeout(totalTimer); clearTimeout(holdTimer);
      target?.held.reject(new Error('PJ04_WIRE_CLOSED'));
      terminal = (async () => {
        const steps = await Promise.allSettled([...pairs.values()].map(pair => bounded(pair.close())));
        const rejections = await Promise.allSettled([...refused.entries()].map(async ([socket, done]) => {
          socket.destroy(); await bounded(done); socket.removeAllListeners();
        }));
        let listenerFailure = false;
        try { if (server.listening) await bounded(new Promise<void>((resolve, reject) => server.close(error => error ? reject(new Error('PJ04_WIRE_CLOSE_FAILED')) : resolve()))); }
        catch { listenerFailure = true; }
        if (!listenerFailure && !server.listening) server.removeAllListeners();
        if (failed || listenerFailure || steps.some(step => step.status === 'rejected') || rejections.some(step => step.status === 'rejected') || server.listening || pairs.size || refused.size) throw new Error('PJ04_WIRE_CLEANUP_UNCONFIRMED');
      })();
      void terminal.catch(() => undefined); return terminal;
    },
  });
}
