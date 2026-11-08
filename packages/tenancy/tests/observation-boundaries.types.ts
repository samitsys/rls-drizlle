// Type-only test-double proof, not a public tracing API or polymorphic type erasure.
import { observeCall } from './observation-boundaries.test.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
interface Receiver { readonly count: number; }
const work = function (this: Receiver, input: { readonly id: number }, flag: boolean): Promise<{ id: number; flag: boolean }> {
  return Promise.resolve({ id: input.id + this.count, flag });
};
const observed = observeCall(work, { start: () => {}, end: () => {}, logger: () => {} });
const result = observed.call({ count: 1 }, { id: 2 }, true);
const proofs: [Assert<Equal<typeof observed, typeof work>>, Assert<Equal<typeof result, Promise<{ id: number; flag: boolean }>>>,
  Assert<NotAny<Awaited<typeof result>>>] = [true, true, true]; void proofs;
// @ts-expect-error negative=observation022-argument
observed.call({ count: 1 }, { id: 'wrong' }, true);
// @ts-expect-error negative=observation022-receiver
observed.call({ count: 'wrong' }, { id: 1 }, true);
// @ts-expect-error negative=observation022-result
const wrong: Promise<string> = result;
void wrong;
