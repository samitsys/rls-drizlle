import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimensions, ContextProfiles, ContextResolution, RlsContextDefinition,
} from '../contracts.js';
import { TenancyError } from '../errors.js';
import { captureContextAccess, captureContextAuthorizer } from './config.js';
import { captureResolution } from './values.js';
import type { ContextSetting } from './values.js';

type Values = Readonly<Record<string, string | readonly string[]>>;

/** Full dimension-key -> current GUC value map (unset dimensions default to ''), opaque to transaction.ts. */
export function buildScopeMap(keys: readonly string[], settings: readonly ContextSetting[]): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const key of keys) map.set(key, '');
  for (const setting of settings) map.set(setting.settingKey, setting.value);
  return map;
}

/**
 * Non-escalation rule: a child context may only narrow or repeat what the
 * parent already resolved, never widen it.
 * - Every dimension the child's profile REQUIRES must already be present
 *   (resolved) in the parent's values — a profile whose required dimensions
 *   the parent never resolved can never be reached from this parent.
 * - Every dimension present in BOTH parent and child must match: equal for
 *   scalar (text/uuid) dimensions, a subset for array (uuid[]) dimensions.
 */
function assertNoEscalation<D extends ContextDimensions, P extends ContextProfiles<D>>(
  context: RlsContextDefinition<D, P>, parentValues: Values, childProfile: keyof P & string, childValues: Values,
): void {
  const profile = context.profiles[childProfile]!;
  for (const name of profile.required) {
    if (!Object.hasOwn(parentValues, name)) throw new TenancyError('CONTEXT_ESCALATION_DENIED');
  }
  for (const name of Object.keys(childValues)) {
    if (!Object.hasOwn(parentValues, name)) continue;
    const childValue = childValues[name]!, parentValue = parentValues[name]!;
    if (Array.isArray(childValue)) {
      if (!Array.isArray(parentValue) || !childValue.every(item => (parentValue as readonly string[]).includes(item))) {
        throw new TenancyError('CONTEXT_ESCALATION_DENIED');
      }
    } else if (childValue !== parentValue) {
      throw new TenancyError('CONTEXT_ESCALATION_DENIED');
    }
  }
}

export interface ChildContextParent<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly metadata: ContextResolution<D, P>;
  readonly scope: ReadonlyMap<string, string>;
}

export interface ChildContextResolution<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly metadata: ContextResolution<D, P>;
  readonly scope: ReadonlyMap<string, string>;
  readonly apply: readonly ContextSetting[];
  readonly restore: readonly ContextSetting[];
}

/**
 * Pure (no SQL) child-context resolver: re-runs the SAME authorizer for the
 * child request, captures its resolution, and enforces non-escalation
 * against the parent's already-resolved scope. The caller (executor.ts)
 * turns `apply`/`restore` into real `set_config` round-trips on the exact
 * connection of the already-open parent transaction.
 */
export function createChildContextResolver<D extends ContextDimensions, P extends ContextProfiles<D>>(
  context: RlsContextDefinition<D, P>, authorizer: ContextAuthorizer<D, P>,
) {
  const { authorize } = captureContextAuthorizer(authorizer);
  return async function resolve(
    request: unknown, parent: ChildContextParent<D, P>,
  ): Promise<ChildContextResolution<D, P>> {
    const access = captureContextAccess(context, request) as ContextAccessRequest<keyof P & string>;
    let resolution: unknown;
    try { resolution = await authorize(access); }
    catch { throw new TenancyError('CONTEXT_AUTHORIZATION_FAILED'); }
    if (resolution === null) throw new TenancyError('CONTEXT_ACCESS_DENIED');
    const captured = captureResolution(context, access.profile, resolution);
    assertNoEscalation(context, parent.metadata.values as Values, captured.metadata.profile, captured.metadata.values as Values);
    const restore: ContextSetting[] = captured.settings.map(setting =>
      Object.freeze({ settingKey: setting.settingKey, value: parent.scope.get(setting.settingKey) ?? '' }));
    const scope = new Map(parent.scope);
    for (const setting of captured.settings) scope.set(setting.settingKey, setting.value);
    return { metadata: captured.metadata, scope, apply: captured.settings, restore: Object.freeze(restore) };
  };
}
