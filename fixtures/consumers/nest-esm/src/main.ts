import 'reflect-metadata';
import { Body, Catch, Controller, ForbiddenException, Get, HttpException, Inject,
  Module, Post, Req, ServiceUnavailableException, UnauthorizedException, UseGuards,
  BadRequestException } from '@nestjs/common';
import type { ArgumentsHost, CanActivate, ExceptionFilter, ExecutionContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineRelations } from 'drizzle-orm';
import { foreignKey, integer, pgSchema, primaryKey, text, unique, uuid } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import { defineRlsContext, TenancyError } from '@rls-drizzle/tenancy-internal';
import type { TenantAccessRequest, TenantAuthorizer } from '@rls-drizzle/tenancy-internal';
import type { TenantDatabase, TenantDatabaseOptions } from '@rls-drizzle/tenancy-internal/drizzle';
import { CONTEXT_DATABASE, TENANT_DATABASE, TenancyModule } from '@rls-drizzle/tenancy-internal/nest';
import type { ContextAccessRequest, ContextAuthorizer } from '@rls-drizzle/tenancy-internal';
import type { ContextDatabase, ContextDatabaseOptions } from '@rls-drizzle/tenancy-internal/drizzle';

// Metadata for the closed Fixture Text schema. No DDL/migration/seed is executed.
const schema = pgSchema('Fixture Text');
export const parents = schema.table('parents', {
  tenantId: text('tenant_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.tenantId, table.id] }), unique().on(table.tenantId, table.value)]);
export const children = schema.table('children', {
  tenantId: text('tenant_id').notNull(), id: integer('id').notNull(),
  parentId: integer('parent_id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.tenantId, table.id] }), foreignKey({
  columns: [table.tenantId, table.parentId], foreignColumns: [parents.tenantId, parents.id],
})]);
export const relations = defineRelations({ parents, children }, r => ({
  parents: { children: r.many.children({ from: [r.parents.tenantId, r.parents.id], to: [r.children.tenantId, r.children.parentId] }) },
  children: { parent: r.one.parents({ from: [r.children.tenantId, r.children.parentId], to: [r.parents.tenantId, r.parents.id], optional: false }) },
}));
export type AppDb = TenantDatabase<typeof relations>;

interface FixtureInput {
  readonly host: '127.0.0.1'; readonly port: number; readonly database: string;
  readonly user: 'fixture_app'; readonly password: string; readonly tarballSha256: string;
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function fixtureInput(value: unknown): FixtureInput {
  if (!record(value) || Object.keys(value).length !== 6
    || Object.keys(value).some(key => !['host', 'port', 'database', 'user', 'password', 'tarballSha256'].includes(key))
    || value.host !== '127.0.0.1' || value.user !== 'fixture_app'
    || typeof value.port !== 'number' || !Number.isInteger(value.port) || value.port < 1 || value.port > 65535
    || typeof value.database !== 'string' || value.database.length === 0 || value.database.length > 63 || value.database.includes('\0')
    || typeof value.password !== 'string' || value.password.length === 0 || value.password.length > 1024 || value.password.includes('\0')
    || typeof value.tarballSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.tarballSha256)) {
    throw new Error('FIXTURE_INPUT_INVALID');
  }
  return { host: value.host, port: value.port, database: value.database, user: value.user,
    password: value.password, tarballSha256: value.tarballSha256 };
}
function writeInput(body: unknown): { id: number; value: string } {
  if (!record(body) || Object.keys(body).length !== 2 || !Object.hasOwn(body, 'id') || !Object.hasOwn(body, 'value')
    || typeof body.id !== 'number' || !Number.isInteger(body.id) || body.id < 1 || body.id > 2147483647
    || typeof body.value !== 'string' || !body.value.isWellFormed() || body.value.length === 0
    || Buffer.byteLength(body.value, 'utf8') > 256) throw new BadRequestException('BODY_INVALID');
  return { id: body.id, value: body.value };
}
interface DemoRequest extends IncomingMessage { readonly body?: unknown }

/** DEMONSTRATION ONLY. Parent runner must own/verify the fixture and tgz digest. */
export async function startFixtureConsumer(untrustedInput: unknown) {
  const input = fixtureInput(untrustedInput);
  const pool = new Pool({ host: input.host, port: input.port, database: input.database, user: input.user,
    password: async () => input.password, ssl: false, max: 4, connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 1000, application_name: 'rls014-consumer', options: '-c search_path=pg_catalog' });
  let stopping = false, poolBroken = false;
  const onPoolError = (): void => { poolBroken = true; }; // Idle-client errors: no raw logging/throw.
  pool.on('error', onPoolError);
  const inFlight = new Set<Promise<unknown>>();
  function track<TResult>(work: Promise<TResult>): Promise<TResult> {
    inFlight.add(work);
    void work.then(() => inFlight.delete(work), () => inFlight.delete(work));
    return work;
  }
  let app: NestExpressApplication | undefined;
  let closing: Promise<void> | undefined;
  function close(): Promise<void> {
    if (closing === undefined) {
      stopping = true;
      closing = (async () => {
        const failures: unknown[] = [];
        if (app !== undefined) { try { await app.close(); } catch (reason: unknown) { failures.push(reason); } }
        await Promise.allSettled([...inFlight]); // No cancellation/revocation promise.
        try { await pool.end(); pool.removeListener('error', onPoolError); }
        catch (reason: unknown) { failures.push(reason); }
        if (failures.length > 0) throw new AggregateError(failures, 'FIXTURE_CLEANUP_FAILED');
      })();
    }
    return closing;
  }

  try {
    // Opaque fixed tokens are a fixture authenticator, NOT production credentials/auth.
    const principalA = Object.freeze({ subject: 'demo-a' });
    const principalB = Object.freeze({ subject: 'demo-b' });
    const credentials = new Map<string, object>([['demo-token-a', principalA], ['demo-token-b', principalB]]);
    const memberships = new Map<object, string>([[principalA, 'A'], [principalB, 'B']]);
    const accesses = new WeakMap<object, TenantAccessRequest>();
    const authorizer: TenantAuthorizer = { async authorize(access) {
      if (typeof access.principal !== 'object' || access.principal === null) return null;
      const tenantId = memberships.get(access.principal);
      return tenantId !== undefined && tenantId === access.tenantId ? { tenantId } : null;
    } };
    class DemoAuthGuard implements CanActivate {
      canActivate(context: ExecutionContext): boolean {
        if (stopping || poolBroken) throw new ServiceUnavailableException('NOT_ACCEPTING');
        const request = context.switchToHttp().getRequest<DemoRequest>();
        const bearer = request.headers.authorization;
        if (typeof bearer !== 'string' || !bearer.startsWith('Bearer ')) throw new UnauthorizedException('AUTH_REQUIRED');
        const principal = credentials.get(bearer.slice(7));
        if (principal === undefined) throw new UnauthorizedException('AUTH_REQUIRED');
        const claim = request.headers['x-tenant-id'];
        if (typeof claim !== 'string' || (claim !== 'A' && claim !== 'B')) throw new BadRequestException('TENANT_CLAIM_INVALID');
        if (memberships.get(principal) !== claim) throw new ForbiddenException('TENANT_DENIED');
        accesses.set(request, Object.freeze({ tenantId: claim, principal }));
        return true;
      }
    }
    function accessFor(request: DemoRequest): TenantAccessRequest {
      const access = accesses.get(request);
      if (access === undefined) throw new UnauthorizedException('AUTH_REQUIRED');
      return access;
    }
    class RecordsService {
      constructor(private readonly db: AppDb) {}
      list(access: TenantAccessRequest) {
        if (stopping || poolBroken) throw new ServiceUnavailableException('NOT_ACCEPTING');
        return track(this.db.transaction(access, async (tx, tenant) => {
          const rows = await tx.db.select().from(parents);
          const related = await tx.db.query.parents.findMany({ with: { children: true } });
          return { tenantId: tenant.tenantId, rows, related };
        }));
      }
      insert(access: TenantAccessRequest, body: { id: number; value: string }) {
        if (stopping || poolBroken) throw new ServiceUnavailableException('NOT_ACCEPTING');
        return track(this.db.transaction(access, async (tx, tenant) => {
          // Explicit write uses canonical metadata, never a tenant supplied in body.
          return tx.db.insert(parents).values({ tenantId: tenant.tenantId, id: body.id, value: body.value })
            .returning({ id: parents.id, tenantId: parents.tenantId, value: parents.value });
        }));
      }
    }
    class RecordsController {
      constructor(private readonly service: RecordsService) {}
      list(request: DemoRequest) { return this.service.list(accessFor(request)); }
      insert(request: DemoRequest, body: unknown) { return this.service.insert(accessFor(request), writeInput(body)); }
    }
    Controller('parents')(RecordsController);
    UseGuards(DemoAuthGuard)(RecordsController);
    Inject(RecordsService)(RecordsController, undefined, 0);
    const listDescriptor = Object.getOwnPropertyDescriptor(RecordsController.prototype, 'list');
    const insertDescriptor = Object.getOwnPropertyDescriptor(RecordsController.prototype, 'insert');
    if (listDescriptor === undefined || insertDescriptor === undefined) throw new Error('DEMO_ROUTE_INVALID');
    Get()(RecordsController.prototype, 'list', listDescriptor);
    Req()(RecordsController.prototype, 'list', 0);
    Post()(RecordsController.prototype, 'insert', insertDescriptor);
    Req()(RecordsController.prototype, 'insert', 0);
    Body()(RecordsController.prototype, 'insert', 1);

    class SafeErrors implements ExceptionFilter {
      catch(reason: unknown, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<ServerResponse>();
        const requested = reason instanceof HttpException ? reason.getStatus()
          : reason instanceof TenancyError && reason.code === 'TENANT_ACCESS_DENIED' ? 403 : 500;
        const status = [400, 401, 403, 413, 503].includes(requested) ? requested : 500;
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ error: status === 500 ? 'REQUEST_FAILED' : 'REQUEST_REJECTED' }));
      }
    }
    Catch()(SafeErrors);
    const APP_POOL = Symbol('APP_POOL'), APP_AUTHORIZER = Symbol('APP_AUTHORIZER');
    class InfrastructureModule {}
    Module({ providers: [{ provide: APP_POOL, useValue: pool }, { provide: APP_AUTHORIZER, useValue: authorizer }],
      exports: [APP_POOL, APP_AUTHORIZER] })(InfrastructureModule);
    const configured = TenancyModule.forRootAsync<typeof relations, [Pool, TenantAuthorizer]>({
      imports: [InfrastructureModule], inject: [APP_POOL, APP_AUTHORIZER],
      useFactory: (ownedPool: Pool, policy: TenantAuthorizer): TenantDatabaseOptions<typeof relations> => ({
        pool: ownedPool, relations, authorizer: policy, tenantIdType: 'text', settingKey: 'app.tenant_id',
      }),
    });
    class ConsumerModule {}
    Module({ imports: [configured], controllers: [RecordsController], providers: [
      { provide: DemoAuthGuard, useFactory: () => new DemoAuthGuard() },
      { provide: RecordsService, inject: [TENANT_DATABASE], useFactory: (db: AppDb) => new RecordsService(db) },
    ] })(ConsumerModule);

    app = await NestFactory.create<NestExpressApplication>(ConsumerModule, new ExpressAdapter(), {
      logger: false, abortOnError: false, bodyParser: false,
    });
    app.useBodyParser('json', { limit: '2kb', strict: true });
    app.useGlobalFilters(new SafeErrors());
    await app.listen(0, '127.0.0.1');
    return { url: await app.getUrl(), expectedTarballSha256: input.tarballSha256, close };
  } catch (primary: unknown) {
    try { await close(); }
    catch (cleanup: unknown) { throw new AggregateError([primary, cleanup], 'FIXTURE_START_FAILED'); }
    throw primary;
  }
}

/** Future runner calls explicitly with its private allowlisted env, never on import. */
export function startFromEnvironment(environment: NodeJS.ProcessEnv) {
  const source = environment['RLS014_FIXTURE_JSON'];
  if (environment['RLS014_ENABLE_FIXTURE'] !== '1' || typeof source !== 'string'
    || Buffer.byteLength(source, 'utf8') > 16384) throw new Error('FIXTURE_INPUT_REQUIRED');
  let input: unknown;
  try { input = JSON.parse(source); }
  catch { throw new Error('FIXTURE_INPUT_INVALID'); }
  return startFixtureConsumer(input);
}

// 017 contextual fixture: separate owned database/setupContext, never run against
// the legacy setupRls resource. Names/columns mirror T's closed rls-context.sql.
const contextual = pgSchema('context_fixture');
export const identities = contextual.table('identities', { userId: uuid('user_id').notNull(), id: integer('id').primaryKey(), value: text('value').notNull() });
export const organizations = contextual.table('organizations', { organizationId: uuid('organization_id').notNull(), id: integer('id').notNull(), value: text('value').notNull() });
export const accountRecords = contextual.table('accounts', { organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(), id: integer('id').notNull(), value: text('value').notNull() });
export const accountChildren = contextual.table('children', { organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(), id: integer('id').notNull(), parentId: integer('parent_id').notNull(), value: text('value').notNull() });
export const contextRelations = defineRelations({ identities, organizations, accountRecords, accountChildren }, r => ({
  accountRecords: { children: r.many.accountChildren({ from: [r.accountRecords.organizationId, r.accountRecords.accountId, r.accountRecords.subjectId, r.accountRecords.id], to: [r.accountChildren.organizationId, r.accountChildren.accountId, r.accountChildren.subjectId, r.accountChildren.parentId] }) },
}));
export const contextDefinition = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
    organization_text: { settingKey: 'app.organization_text', type: 'text' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    organization_text: { allowed: ['organization_text'], required: ['organization_text'], empty: {} },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    identity_optional_accounts: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
  },
});
export type ContextDb = ContextDatabase<typeof contextRelations, typeof contextDefinition.dimensions, typeof contextDefinition.profiles>;
type ContextOptions = ContextDatabaseOptions<typeof contextRelations, typeof contextDefinition.dimensions, typeof contextDefinition.profiles>;
type AppAuthorizer = ContextAuthorizer<typeof contextDefinition.dimensions, typeof contextDefinition.profiles>;
type AppAccess = ContextAccessRequest<keyof typeof contextDefinition.profiles>;
export const demoContextIds = Object.freeze({
  organizationA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', organizationB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  subjectA: '11111111-1111-4111-8111-111111111111', subjectB: '22222222-2222-4222-8222-222222222222',
  accountA: '33333333-3333-4333-8333-333333333333', accountB: '44444444-4444-4444-8444-444444444444',
});

/** Authenticated principal identities are private object references. The sole
 * authorizer derives correlated organization/accounts/subject, never merges claims. */
export function createDemoContextAuthority() {
  const a = Object.freeze({ demo: 'a' }), b = Object.freeze({ demo: 'b' }), empty = Object.freeze({ demo: 'empty' });
  const i = demoContextIds;
  const identities = new Map<string, object>([['demo-token-a', a], ['demo-token-b', b], ['demo-token-empty', empty]]);
  const memberships = new Map<object, Readonly<{ organization: string; subject: string; accounts: readonly string[]; alias: string }>>([
    [a, { organization: i.organizationA, subject: i.subjectA, accounts: [i.accountA], alias: 'alias-A' }],
    [b, { organization: i.organizationB, subject: i.subjectB, accounts: [i.accountB], alias: 'alias-B' }],
    [empty, { organization: i.organizationA, subject: i.subjectA, accounts: [], alias: 'alias-A' }],
  ]);
  const authorizer: AppAuthorizer = { async authorize(request) {
    if (typeof request.principal !== 'object' || request.principal === null) return null;
    const membership = memberships.get(request.principal); if (!membership) return null;
    const candidates = request.candidates;
    if (candidates !== undefined && (!record(candidates) || Object.keys(candidates).some(key => !['organization', 'accounts'].includes(key)))) return null;
    if (record(candidates)) {
      if (candidates.organization !== undefined && candidates.organization !== membership.organization && candidates.organization !== membership.alias) return null;
      if (candidates.accounts !== undefined && (!Array.isArray(candidates.accounts) || candidates.accounts.some(value => typeof value !== 'string' || !membership.accounts.includes(value)))) return null;
    }
    switch (request.profile) {
      case 'identity': return { profile: 'identity', values: { subject: membership.subject } };
      case 'organization': return { profile: 'organization', values: { organization: membership.organization } };
      case 'organization_text': return { profile: 'organization_text', values: { organization_text: membership.alias === 'alias-A' ? 'org_A' : 'org_B' } };
      case 'accounts_subject': return { profile: 'accounts_subject', values: { organization: membership.organization, accounts: [...membership.accounts], subject: membership.subject } };
      case 'identity_optional_accounts': return { profile: 'identity_optional_accounts', values: { subject: membership.subject, accounts: [] } };
    }
  } };
  return { authorizer, authenticate: (token: string) => identities.get(token) };
}

/** No DDL/admin boundary. Parent must attest setupContext and the same tarball. */
export async function startContextFixtureConsumer(untrustedInput: unknown) {
  const input = fixtureInput(untrustedInput), authority = createDemoContextAuthority();
  const pool = new Pool({ host: input.host, port: input.port, database: input.database, user: input.user, password: async () => input.password,
    ssl: false, max: 1, connectionTimeoutMillis: 3000, idleTimeoutMillis: 1000, options: '-c search_path=pg_catalog' });
  let app: NestExpressApplication | undefined, stopping = false, broken = false, closing: Promise<void> | undefined;
  const active = new Set<Promise<unknown>>(), onError = () => { broken = true; };
  pool.on('error', onError);
  const close = (): Promise<void> => closing ??= (async () => {
    stopping = true; const errors: unknown[] = [];
    try { await app?.close(); } catch (error) { errors.push(error); }
    await Promise.allSettled([...active]);
    try { await pool.end(); pool.removeListener('error', onError); } catch (error) { errors.push(error); }
    if (errors.length) throw new AggregateError(errors, 'CONTEXT_FIXTURE_CLEANUP_FAILED');
  })();
  try {
    const principals = new WeakMap<object, object>();
    class ContextGuard implements CanActivate {
      canActivate(context: ExecutionContext): boolean {
        if (stopping || broken) throw new ServiceUnavailableException('NOT_ACCEPTING');
        const request = context.switchToHttp().getRequest<DemoRequest>();
        // A caller cannot downgrade the fixed route's profile or inject a principal.
        if (request.headers['x-profile'] !== undefined || request.headers['x-principal'] !== undefined) throw new BadRequestException('CLAIM_INVALID');
        const bearer = request.headers.authorization;
        const principal = typeof bearer === 'string' && bearer.startsWith('Bearer ') ? authority.authenticate(bearer.slice(7)) : undefined;
        if (!principal) throw new UnauthorizedException('AUTH_REQUIRED');
        principals.set(request, principal); return true;
      }
    }
    class ContextService {
      constructor(readonly db: ContextDb) {}
      read(profile: 'identity' | 'organization' | 'accounts_subject' | 'identity_optional_accounts', request: DemoRequest) {
        const principal = principals.get(request); if (!principal) throw new UnauthorizedException('AUTH_REQUIRED');
        const candidates = request.headers['x-organization'];
        if (candidates !== undefined && typeof candidates !== 'string') throw new BadRequestException('CLAIM_INVALID');
        const access: AppAccess = { profile, principal, ...(candidates === undefined ? {} : { candidates: { organization: candidates } }) };
        const work = this.db.transaction(access, async tx => profile === 'organization' ? tx.db.select().from(organizations)
          : profile === 'accounts_subject' ? tx.db.query.accountRecords.findMany({ with: { children: true } }) : tx.db.select().from(identities));
        active.add(work); void work.then(() => active.delete(work), () => active.delete(work)); return work;
      }
    }
    class ContextController {
      constructor(readonly service: ContextService) {}
      identity(request: DemoRequest) { return this.service.read('identity', request); }
      organization(request: DemoRequest) { return this.service.read('organization', request); }
      accounts(request: DemoRequest) { return this.service.read('accounts_subject', request); }
      optional(request: DemoRequest) { return this.service.read('identity_optional_accounts', request); }
    }
    Controller()(ContextController); UseGuards(ContextGuard)(ContextController); Inject(ContextService)(ContextController, undefined, 0);
    for (const [method, route] of [['identity', 'identity'], ['organization', 'organizations'], ['accounts', 'accounts'], ['optional', 'identity-optional-accounts']] as const) {
      const descriptor = Object.getOwnPropertyDescriptor(ContextController.prototype, method); if (!descriptor) throw new Error('CONTEXT_ROUTE_INVALID');
      Get(route)(ContextController.prototype, method, descriptor); Req()(ContextController.prototype, method, 0);
    }
    class ContextErrors implements ExceptionFilter {
      catch(error: unknown, host: ArgumentsHost): void {
        const requested = error instanceof HttpException ? error.getStatus() : error instanceof TenancyError && ['CONTEXT_ACCESS_DENIED', 'CONTEXT_EMPTY_DENIED'].includes(error.code) ? 403 : 500;
        const status = [400, 401, 403, 503].includes(requested) ? requested : 500;
        const response = host.switchToHttp().getResponse<ServerResponse>(); response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify({ error: 'REQUEST_REJECTED' }));
      }
    }
    Catch()(ContextErrors);
    const APP_POOL = Symbol('CONTEXT_POOL'); class Infrastructure {}
    Module({ providers: [{ provide: APP_POOL, useValue: pool }], exports: [APP_POOL] })(Infrastructure);
    const configured = TenancyModule.forContextAsync<typeof contextRelations, typeof contextDefinition.dimensions, typeof contextDefinition.profiles, [Pool]>({
      imports: [Infrastructure], inject: [APP_POOL], useFactory: (owned: Pool): ContextOptions => ({ pool: owned, relations: contextRelations, context: contextDefinition, authorizer: authority.authorizer }),
    });
    class ContextModule {}
    Module({ imports: [configured], controllers: [ContextController], providers: [{ provide: ContextGuard, useFactory: () => new ContextGuard() },
      { provide: ContextService, inject: [CONTEXT_DATABASE], useFactory: (db: ContextDb) => new ContextService(db) }] })(ContextModule);
    app = await NestFactory.create<NestExpressApplication>(ContextModule, new ExpressAdapter(), { logger: false, abortOnError: false });
    app.useGlobalFilters(new ContextErrors()); await app.listen(0, '127.0.0.1');
    return { url: await app.getUrl(), expectedTarballSha256: input.tarballSha256, close };
  } catch (primary: unknown) {
    try { await close(); } catch (cleanup: unknown) { throw new AggregateError([primary, cleanup], 'CONTEXT_FIXTURE_START_FAILED'); }
    throw primary;
  }
}
