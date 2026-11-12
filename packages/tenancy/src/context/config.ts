import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimension, ContextDimensions, ContextProfile, ContextProfiles, RlsContextDefinition,
} from '../contracts.js';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';

/** Structural input only. Opaque resources must never be passed through this copier. */
export function captureRecord(
  value: unknown,
  code: TenancyErrorCode,
  allowed?: readonly string[],
  required: readonly string[] = [],
): Readonly<Record<string, unknown>> {
  try {
    if (typeof value !== 'object' || value === null) throw new Error();
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new Error();
    const descriptors: Record<string, PropertyDescriptor> = Object.getOwnPropertyDescriptors(value);
    const entries: [string, unknown][] = [];
    for (const key of Reflect.ownKeys(descriptors)) {
      if (typeof key !== 'string' || (allowed !== undefined && !allowed.includes(key))) throw new Error();
      const descriptor = descriptors[key];
      if (descriptor === undefined || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) throw new Error();
      const item: unknown = descriptor.value;
      entries.push([key, item]);
    }
    const result: Record<string, unknown> = Object.fromEntries(entries);
    Object.setPrototypeOf(result, null);
    if (required.some(key => !Object.hasOwn(result, key))) throw new Error();
    return Object.freeze(result);
  } catch {
    throw new TenancyError(code);
  }
}

export function captureArray(value: unknown, code: TenancyErrorCode, maximum = Number.MAX_SAFE_INTEGER): readonly unknown[] {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) throw new Error();
    const descriptors: Record<string, PropertyDescriptor> = Object.getOwnPropertyDescriptors(value as object);
    const length: unknown = descriptors.length?.value;
    if (typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0 || length > maximum
      || Reflect.ownKeys(descriptors).length !== length + 1) throw new Error();
    const result: unknown[] = [];
    for (let index = 0; index < length; index++) {
      const descriptor = descriptors[String(index)];
      if (descriptor === undefined || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) throw new Error();
      const item: unknown = descriptor.value;
      result.push(item);
    }
    return Object.freeze(result);
  } catch {
    throw new TenancyError(code);
  }
}

/** Captures a data method on an instance/prototype, never invokes an accessor. */
export function captureMethod<TArgs extends unknown[], TResult>(
  instance: unknown, name: string, code: TenancyErrorCode,
): (...args: TArgs) => TResult {
  try {
    if ((typeof instance !== 'object' && typeof instance !== 'function') || instance === null) throw new Error();
    const visited = new Set<object>();
    let current: object | null = instance;
    while (current !== null) {
      if (visited.has(current)) throw new Error();
      visited.add(current);
      const descriptor = Object.getOwnPropertyDescriptor(current, name);
      if (descriptor !== undefined) {
        const method: unknown = descriptor.value;
        if (!Object.hasOwn(descriptor, 'value') || typeof method !== 'function') throw new Error();
        // The runtime signature is validated by the caller's result codec.
        return Function.prototype.bind.call(method, instance) as (...args: TArgs) => TResult;
      }
      current = Object.getPrototypeOf(current) as object | null;
    }
    throw new Error();
  } catch {
    throw new TenancyError(code);
  }
}

const logicalName = /^[a-z][a-z0-9_]{0,47}$/;
const settingName = /^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/;

function validName(value: string): boolean {
  return value !== 'constructor' && value !== 'prototype' && logicalName.exec(value)?.[0] === value;
}

export function isSettingKey(value: unknown, contextual: boolean): value is string {
  return typeof value === 'string' && settingName.exec(value)?.[0] === value
    && (!contextual || Buffer.byteLength(value, 'utf8') <= 63);
}

/** The cast restores only the literals whose full runtime structure was copied below. */
export function defineRlsContext<const D extends ContextDimensions, const P extends ContextProfiles<D>>(
  definition: RlsContextDefinition<D, P>,
): RlsContextDefinition<D, P> {
  const code = 'CONTEXT_CONFIG_INVALID';
  const root = captureRecord(definition, code, ['dimensions', 'profiles'], ['dimensions', 'profiles']);
  const dimensions = captureRecord(root.dimensions, code);
  const profiles = captureRecord(root.profiles, code);
  const names = Object.keys(dimensions);
  const profileNames = Object.keys(profiles);
  if (names.length < 1 || names.length > 16 || profileNames.length < 1 || profileNames.length > 32) {
    throw new TenancyError(code);
  }
  const keys = new Set<string>();
  const capturedDimensions: Record<string, ContextDimension> = {};
  for (const name of names) {
    if (!validName(name)) throw new TenancyError(code);
    const dimension = captureRecord(dimensions[name], code, ['settingKey', 'type'], ['settingKey', 'type']);
    const { settingKey, type } = dimension;
    if (!isSettingKey(settingKey, true) || keys.has(settingKey)
      || (type !== 'text' && type !== 'uuid' && type !== 'uuid[]')) throw new TenancyError(code);
    keys.add(settingKey);
    capturedDimensions[name] = Object.freeze({ settingKey, type });
  }
  const used = new Set<string>();
  const capturedProfiles: Record<string, ContextProfile<ContextDimensions>> = {};
  for (const name of profileNames) {
    if (!validName(name)) throw new TenancyError(code);
    const profile = captureRecord(profiles[name], code, ['allowed', 'required', 'empty'], ['allowed', 'required', 'empty']);
    const captureNames = (input: unknown): readonly string[] => {
      const list = captureArray(input, code, 16);
      const result: string[] = [];
      for (const item of list) {
        if (typeof item !== 'string' || !Object.hasOwn(capturedDimensions, item) || result.includes(item)) {
          throw new TenancyError(code);
        }
        result.push(item);
      }
      if (result.length === 0) throw new TenancyError(code);
      return Object.freeze(result);
    };
    const allowed = captureNames(profile.allowed);
    const required = captureNames(profile.required);
    if (required.some(item => !allowed.includes(item))) throw new TenancyError(code);
    const arrays = allowed.filter(item => capturedDimensions[item]!.type === 'uuid[]');
    const empty = captureRecord(profile.empty, code, arrays, arrays);
    const capturedEmpty: Record<string, 'allow' | 'deny'> = {};
    for (const item of arrays) {
      const intent = empty[item];
      if ((intent !== 'allow' && intent !== 'deny') || (required.includes(item) && intent !== 'deny')) {
        throw new TenancyError(code);
      }
      capturedEmpty[item] = intent;
    }
    for (const item of allowed) used.add(item);
    capturedProfiles[name] = Object.freeze({ allowed, required, empty: Object.freeze(capturedEmpty) });
  }
  if (used.size !== names.length) throw new TenancyError(code);
  return Object.freeze({
    dimensions: Object.freeze(capturedDimensions), profiles: Object.freeze(capturedProfiles),
  }) as unknown as RlsContextDefinition<D, P>;
}

/** Shared request capture, reused by the root scope and by child-context switches. */
export function captureContextAccess<D extends ContextDimensions, P extends ContextProfiles<D>>(
  context: RlsContextDefinition<D, P>, access: unknown,
): ContextAccessRequest<keyof P & string> {
  const fields = captureRecord(access, 'CONTEXT_ACCESS_REQUIRED', ['profile', 'principal', 'candidates'], ['profile', 'principal']);
  const { profile, principal, candidates } = fields;
  if (typeof profile !== 'string' || !Object.hasOwn(context.profiles, profile) || principal === null || principal === undefined) {
    throw new TenancyError('CONTEXT_ACCESS_REQUIRED');
  }
  return Object.freeze({ profile: profile as keyof P & string, principal,
    ...(Object.hasOwn(fields, 'candidates') ? { candidates } : {}) });
}

export function captureContextAuthorizer<D extends ContextDimensions, P extends ContextProfiles<D>>(
  authorizer: ContextAuthorizer<D, P>,
): ContextAuthorizer<D, P> {
  const authorize = captureMethod<Parameters<ContextAuthorizer<D, P>['authorize']>, ReturnType<ContextAuthorizer<D, P>['authorize']>>(
    authorizer, 'authorize', 'CONTEXT_CONFIG_INVALID',
  );
  return Object.freeze({ authorize });
}
