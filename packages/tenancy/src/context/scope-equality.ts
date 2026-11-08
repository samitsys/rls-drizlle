import type { ContextDimensions, ContextMetadata, ContextProfiles, RlsContextDefinition } from '../contracts.js';
import { TenancyError } from '../errors.js';
import { captureRecord, defineRlsContext } from './config.js';
import { captureResolution } from './values.js';

/** Data equality only, never a credential, type guard, authorization or lifetime proof. */
export function assertContextScopeEqual<
  D extends ContextDimensions, P extends ContextProfiles<D>,
  Expected extends keyof P & string, Actual extends keyof P & string,
>(
  definition: RlsContextDefinition<D, P>,
  expected: ContextMetadata<D, P, Expected>,
  actual: ContextMetadata<D, P, Actual>,
): void {
  const context = defineRlsContext(definition);
  const snapshot = (input: unknown) => {
    const root = captureRecord(input, 'CONTEXT_RESOLUTION_INVALID', ['profile', 'values'], ['profile', 'values']);
    if (typeof root.profile !== 'string' || !Object.hasOwn(context.profiles, root.profile)) {
      throw new TenancyError('CONTEXT_RESOLUTION_INVALID');
    }
    // Own profile membership checked above; the existing resolution codec validates all values.
    return captureResolution(context, root.profile as keyof P & string, root).metadata;
  };
  const left = snapshot(expected), right = snapshot(actual);
  const mismatch = (): never => { throw new TenancyError('CONTEXT_SCOPE_MISMATCH'); };
  const entries: [string, unknown][] = Object.entries(left.values);
  const otherEntries: [string, unknown][] = Object.entries(right.values);
  const other = new Map(otherEntries);
  if (left.profile !== right.profile || entries.length !== other.size) mismatch();
  for (const [key, value] of entries) {
    if (!other.has(key)) mismatch();
    const candidate = other.get(key);
    if (Array.isArray(value)) {
      if (!Array.isArray(candidate) || value.length !== candidate.length || value.some((item, i) => item !== candidate[i])) mismatch();
    } else if (value !== candidate) mismatch();
  }
}
