import type { ContextDimensions, ContextMetadata, ContextProfiles, RlsContextDefinition } from '../contracts.js';
import { TenancyError } from '../errors.js';
import { captureArray, captureRecord } from './config.js';

export const canonicalUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface ContextSetting {
  readonly settingKey: string;
  readonly value: string;
}

/** Fixed column names of the grouped context statements; never derived from keys or values. */
export function contextColumn(index: number): string {
  return `c${index}`;
}

export interface CapturedResolution<TMetadata extends object> {
  readonly metadata: TMetadata;
  readonly settings: readonly ContextSetting[];
}

/** Independent budget helper also covers compound ceilings masked by tighter limits. */
export function assertContextBudget(serializedBytes: number, resolutionBytes: number): void {
  if (!Number.isSafeInteger(serializedBytes) || serializedBytes < 0 || serializedBytes > 8192
    || !Number.isSafeInteger(resolutionBytes) || resolutionBytes < 0 || resolutionBytes > 32768) {
    throw new TenancyError('CONTEXT_RESOLUTION_INVALID');
  }
}

export function isLegacyTenantId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value && !value.includes('\0');
}

export function isCanonicalUuid(value: unknown): value is string {
  return typeof value === 'string' && canonicalUuid.exec(value)?.[0] === value;
}

export function captureResolution<D extends ContextDimensions, P extends ContextProfiles<D>, K extends keyof P & string>(
  definition: RlsContextDefinition<D, P>, profileName: K, resolution: unknown,
): CapturedResolution<ContextMetadata<D, P, K>> {
  const code = 'CONTEXT_RESOLUTION_INVALID';
  const root = captureRecord(resolution, code, ['profile', 'values'], ['profile', 'values']);
  if (root.profile !== profileName) throw new TenancyError(code);
  const profile = definition.profiles[profileName]!;
  const values = captureRecord(root.values, code, profile.allowed);
  const captured: Record<string, string | readonly string[]> = {};
  const settings: ContextSetting[] = [];
  let resolutionBytes = 0;
  for (const name of Object.keys(definition.dimensions).sort()) {
    if (!Object.hasOwn(values, name)) continue;
    const dimension = definition.dimensions[name]!;
    const value = values[name];
    let canonical: string | readonly string[];
    let serialized: string;
    switch (dimension.type) {
      case 'text':
        if (!isLegacyTenantId(value) || !value.isWellFormed() || Buffer.byteLength(value, 'utf8') > 1024) {
          throw new TenancyError(code);
        }
        canonical = value;
        serialized = value;
        break;
      case 'uuid':
        if (!isCanonicalUuid(value)) throw new TenancyError(code);
        canonical = value;
        serialized = value;
        break;
      case 'uuid[]': {
        const array = captureArray(value, code, 128);
        const uuids: string[] = [];
        const seen = new Set<string>();
        for (const item of array) {
          if (!isCanonicalUuid(item) || seen.has(item)) throw new TenancyError(code);
          seen.add(item);
          uuids.push(item);
        }
        if (uuids.length === 0 && profile.empty[name as keyof typeof profile.empty] === 'deny') {
          throw new TenancyError('CONTEXT_EMPTY_DENIED');
        }
        canonical = Object.freeze(uuids);
        serialized = `{${uuids.join(',')}}`;
        break;
      }
    }
    const bytes = Buffer.byteLength(serialized, 'utf8');
    resolutionBytes += Buffer.byteLength(name, 'utf8') + bytes;
    assertContextBudget(bytes, resolutionBytes);
    captured[name] = canonical;
    settings.push(Object.freeze({ settingKey: dimension.settingKey, value: serialized }));
  }
  if (profile.required.some(name => !Object.hasOwn(captured, name))) {
    throw new TenancyError('CONTEXT_REQUIRED_MISSING');
  }
  // Runtime validation above proves the required/allowed/profile-specific mapping.
  const metadata = Object.freeze({
    profile: profileName, values: Object.freeze(captured),
  }) as unknown as ContextMetadata<D, P, K>;
  return Object.freeze({ metadata, settings: Object.freeze(settings) });
}
