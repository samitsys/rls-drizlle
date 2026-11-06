export interface TenantAccessRequest {
  readonly tenantId: string;
  readonly principal: unknown;
}

export interface TenantResolution {
  readonly tenantId: string;
}

export interface TenantAuthorizer {
  authorize(access: TenantAccessRequest): Promise<TenantResolution | null>;
}

export interface TenantMetadata {
  readonly tenantId: string;
}

export type TenantIdType = 'text' | 'uuid';

export type ContextValueType = 'text' | 'uuid' | 'uuid[]';

export interface ContextDimension {
  readonly settingKey: string;
  readonly type: ContextValueType;
}

export type ContextDimensions = Readonly<Record<string, ContextDimension>>;
export type ContextValue<T extends ContextValueType> = T extends 'uuid[]' ? readonly string[] : string;
export type ArrayNames<D extends ContextDimensions> = {
  [N in keyof D]: D[N]['type'] extends 'uuid[]' ? N : never
}[keyof D] & string;

export interface ContextProfile<D extends ContextDimensions> {
  readonly allowed: readonly (keyof D & string)[];
  readonly required: readonly (keyof D & string)[];
  readonly empty: Readonly<Partial<Record<ArrayNames<D>, 'deny' | 'allow'>>>;
}

export type ContextProfiles<D extends ContextDimensions> = Readonly<Record<string, ContextProfile<D>>>;
export interface RlsContextDefinition<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly dimensions: D;
  readonly profiles: P;
}

export type Allowed<D extends ContextDimensions, P extends ContextProfiles<D>, K extends keyof P & string> =
  Extract<P[K]['allowed'][number], Extract<keyof D, string>>;
export type Required<D extends ContextDimensions, P extends ContextProfiles<D>, K extends keyof P & string> =
  Extract<P[K]['required'][number], Extract<keyof D, string>>;
export type ContextValues<D extends ContextDimensions, P extends ContextProfiles<D>, K extends keyof P & string> =
  Readonly<{ [N in Required<D, P, K>]: ContextValue<D[N]['type']> }
    & { [N in Exclude<Allowed<D, P, K>, Required<D, P, K>>]?: ContextValue<D[N]['type']> }>;

export interface ContextAccessRequest<K extends string> {
  readonly profile: K;
  readonly principal: unknown;
  readonly candidates?: unknown;
}

export interface ContextMetadata<D extends ContextDimensions, P extends ContextProfiles<D>, K extends keyof P & string> {
  readonly profile: K;
  readonly values: ContextValues<D, P, K>;
}

export type ContextResolution<D extends ContextDimensions, P extends ContextProfiles<D>> = {
  [K in keyof P & string]: ContextMetadata<D, P, K>
}[keyof P & string];

export interface ContextAuthorizer<D extends ContextDimensions, P extends ContextProfiles<D>> {
  authorize(request: ContextAccessRequest<keyof P & string>): Promise<ContextResolution<D, P> | null>;
}
