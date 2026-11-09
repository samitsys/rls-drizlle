/** Independent022 distribution contract. Never learned from a candidate or authority. */
export const supportedSubpaths = [
  { key: '.', import: './dist/index.js', types: './dist/index.d.ts', runtime: ['TenancyError', 'defineRlsContext'], bare: [], lanes: ['core-only'] },
  { key: './context', import: './dist/context/index.js', types: './dist/context/index.d.ts', runtime: ['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime'], bare: [], lanes: ['core-only'] },
  { key: './drizzle', import: './dist/drizzle/index.js', types: './dist/drizzle/index.d.ts', runtime: ['createContextDatabase', 'createTenantDatabase'], bare: ['drizzle-orm', 'pg', '@types/pg'], lanes: ['nest-esm', 'example'] },
  { key: './nest', import: './dist/nest/index.js', types: './dist/nest/index.d.ts', runtime: ['CONTEXT_DATABASE', 'TENANT_DATABASE', 'TenancyModule'], bare: ['@nestjs/common', 'reflect-metadata', 'drizzle-orm', 'pg', '@types/pg'], lanes: ['nest-esm', 'example'] },
  { key: './cli', import: './dist/cli/index.js', types: './dist/cli/index.d.ts', runtime: ['runCli'], bare: ['pg', '@types/pg'], lanes: ['cli'] },
  { key: './postgres-js', import: './dist/postgres-js/index.js', types: './dist/postgres-js/index.d.ts', runtime: ['PostgresJsAdapterError', 'createPostgresJsContextDatabase', 'createPostgresJsTenantDatabase'], bare: ['drizzle-orm', 'postgres'], lanes: ['postgres-js-esm'] },
] as const;

export const privateSubpaths = [
  '/context/context-scope', '/dist/nest/registration.js', '/dist/context/runtime.js',
  '/compat/drizzle-rc5-exact-optional-types.mjs', '/compat/drizzle-rc5-postgres-js-types.mjs',
] as const;
