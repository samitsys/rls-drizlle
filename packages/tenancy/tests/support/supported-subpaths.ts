/** Independent022 distribution contract. Never learned from a candidate or authority. */
export const supportedSubpaths = [
  { key: '.', import: './dist/index.js', types: './dist/index.d.ts', runtime: ['TenancyError', 'defineRlsContext'], bare: [], lanes: ['core-only'] },
  { key: './context', import: './dist/context/index.js', types: './dist/context/index.d.ts', runtime: ['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime'], bare: [], lanes: ['core-only'] },
  { key: './drizzle', import: './dist/drizzle/index.js', types: './dist/drizzle/index.d.ts', runtime: ['createContextDatabase', 'createTenantDatabase'], bare: ['drizzle-orm', 'pg', '@types/pg'], lanes: ['nest-esm', 'example'] },
  { key: './nest', import: './dist/nest/index.js', types: './dist/nest/index.d.ts', runtime: ['CONTEXT_DATABASE', 'TENANT_DATABASE', 'TenancyModule'], bare: ['@nestjs/common', 'reflect-metadata', 'drizzle-orm', 'pg', '@types/pg'], lanes: ['nest-esm', 'example'] },
  { key: './cli', import: './dist/cli/index.js', types: './dist/cli/index.d.ts', runtime: ['runCli'], bare: ['pg', '@types/pg'], lanes: ['cli'] },
  { key: './cache', import: './dist/cache/index.js', types: './dist/cache/index.d.ts', runtime: ['CacheSqlCompositionError', 'TenantCacheError', 'cachedTenantQuery', 'createTenantCache', 'invalidateResourceKey', 'resourceKey', 'shortenResourceKey'], bare: [], lanes: [] },
  { key: './cache/ioredis', import: './dist/cache/ioredis-backend.js', types: './dist/cache/ioredis-backend.d.ts', runtime: ['ioredisBackend'], bare: ['ioredis'], lanes: [] },
  { key: './search', import: './dist/search/index.js', types: './dist/search/index.d.ts', runtime: ['tsMatches', 'tsRank'], bare: ['drizzle-orm'], lanes: [] },
  { key: './transport', import: './dist/transport/index.js', types: './dist/transport/index.d.ts', runtime: ['TenantTransportError', 'deliverWithAuthorization', 'temporalWorkflowInput', 'withTenantAuthorization'], bare: [], lanes: [] },
  { key: './transport/grpc', import: './dist/transport/grpc.js', types: './dist/transport/grpc.d.ts', runtime: ['tenantMetadata', 'withTenantAuthorization'], bare: ['@grpc/grpc-js'], lanes: [] },
  { key: './transport/kafka', import: './dist/transport/kafka.js', types: './dist/transport/kafka.d.ts', runtime: ['tenantProducerRecord', 'withTenantAuthorization'], bare: ['kafkajs'], lanes: [] },
  { key: './transport/nats', import: './dist/transport/nats.js', types: './dist/transport/nats.d.ts', runtime: ['tenantPublishHeaders', 'withTenantAuthorization'], bare: [], lanes: [] },
  { key: './transport/bullmq', import: './dist/transport/bullmq.js', types: './dist/transport/bullmq.d.ts', runtime: ['tenantJobData', 'withTenantAuthorization'], bare: ['bullmq'], lanes: [] },
  { key: './transport/bull-classic', import: './dist/transport/bull-classic.js', types: './dist/transport/bull-classic.d.ts', runtime: ['tenantJobData', 'withTenantAuthorization'], bare: ['bull'], lanes: [] },
  { key: './transport/hot-source', import: './dist/transport/hot-source.js', types: './dist/transport/hot-source.d.ts', runtime: ['withTenantAuthorizationEmitter', 'withTenantAuthorizationObservable'], bare: ['rxjs'], lanes: [] },
  { key: './postgres-js', import: './dist/postgres-js/index.js', types: './dist/postgres-js/index.d.ts', runtime: ['PostgresJsAdapterError', 'createPostgresJsContextDatabase', 'createPostgresJsTenantDatabase'], bare: ['drizzle-orm', 'postgres'], lanes: ['postgres-js-esm'] },
  { key: './postgres-js/nest', import: './dist/postgres-js/nest/index.js', types: './dist/postgres-js/nest/index.d.ts', runtime: ['POSTGRES_JS_CONTEXT_DATABASE', 'POSTGRES_JS_TENANT_DATABASE', 'PostgresJsTenancyModule'], bare: ['@nestjs/common', 'reflect-metadata', 'drizzle-orm', 'postgres'], lanes: [] },
] as const;

export const privateSubpaths = [
  '/context/context-scope', '/dist/nest/registration.js', '/dist/context/runtime.js',
  '/compat/drizzle-rc5-exact-optional-types.mjs', '/compat/drizzle-rc5-postgres-js-types.mjs',
] as const;
