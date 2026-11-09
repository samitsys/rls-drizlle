// Compile-only concrete seam022: alternative module is a fixture, not an export.
import { Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { asyncRegistration, syncRegistration } from '../src/nest/registration.js';
import type { RegistrationBinding } from '../src/nest/registration.js';
import * as publicNest from '../src/nest/index.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
interface Options { readonly resource: { readonly label: string }; }
interface Concrete { run<T>(work: (label: string) => Promise<T>): Promise<T>; }
class AlternativeModule {} Module({})(AlternativeModule);
const token = Symbol('022_TYPES_ONLY');
const capture = (o: Options): Options => o;
const create = (options: Options, binding: RegistrationBinding): Concrete => {
  const run: Concrete['run'] = work => { binding.assertActive(); return work(options.resource.label); };
  return Object.freeze({ get run() { return run; } });
};
const options = { resource: { label: 'concrete' } };
const synchronous: DynamicModule = syncRegistration(AlternativeModule, options, capture, create, token);
const asynchronous: DynamicModule = asyncRegistration<Options, [Options['resource'], number], Concrete>(AlternativeModule,
  { inject: [Symbol('resource'), Symbol('count')], useFactory: (resource: Options['resource'], _count: number) => ({ resource }) }, capture, create, token);
declare const binding: RegistrationBinding;
const concrete = create(options, binding);
const result = concrete.run(async label => ({ label, count: label.length }));
const exact: [Assert<Equal<typeof result, Promise<{ label: string; count: number }>>>, Assert<NotAny<Awaited<typeof result>>>] = [true, true];
const exports: Assert<Equal<keyof typeof publicNest, 'TenancyModule' | 'TENANT_DATABASE' | 'CONTEXT_DATABASE'>> = true;
void [synchronous, asynchronous, exact, exports];
// @ts-expect-error negative=registration022-concrete-result
concrete.run<string>(async () => 1);
// @ts-expect-error negative=registration022-promise-callback
concrete.run(() => 'sync');
// @ts-expect-error negative=registration022-no-erased-options
syncRegistration(AlternativeModule, { resource: 1 }, capture, create, token);
// @ts-expect-error negative=registration022-module-constructor
syncRegistration({}, options, capture, create, token);
// @ts-expect-error negative=registration022-private-helper-not-public
void publicNest.syncRegistration;
// @ts-expect-error negative=registration022-private-capability-not-public
void publicNest.RegistrationBinding;
