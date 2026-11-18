# 022 — Contratos executáveis mínimos B0–B5

## 1. Resultado, precedência e limites

**Precedência atual:** §13 reconcilia exclusivamente F022-R4-01 (conclusão do
corpus SQL versus G4 global); §12 delimita o ajuste de exports do build; §11
registra o FAIL B3-T e o patch mínimo autorizado. As exceções pontuais prevalecem
sobre proibições anteriores incompatíveis; demais contratos/histórico permanecem.

Desenho Architect de 07/11/2026, associado à story022 Draft e ao ADR0014.
**Contratos definidos; freeze bloqueado por B3-T pendente e conflito estrutural
concreto nas declarations RC.5/postgres4.1.0.** Não há afirmação de native PASS,
isolamento postgres.js ou aprovação da composição. A decisão funcional é mínima,
não mais uma proposta de macroarquitetura.

- Preparar uma única fronteira explícita de autorização não SQL para a biblioteca.
- Compor as correções018/019 reais, preservando020/021 e015–017.
- Preparar montagem Nest privada e distribuição enumerada, sem kernel SQL genérico.
- Não implementar transports/cache/search/OTel, nem adapter postgres.js completo.
- Manter pins, strict/EOPT/skipfalse, negativos, pg e ownership consumer-owned.
- Não há requisito novo de throughput/escala/SLA; nenhuma alegação de eficiência.
- Nenhum cancelamento/revogação universal, exactly-once ou retry de COMMIT incerto.

O usuário já confirmou a abordagem mínima. Não há nova escolha funcional a
perguntar ao Dev; há um bloqueador técnico a verificar e, se confirmado, devolver
consolidado ao usuário. PO decide admissão/transições; coordenador mantém ledger;
autor não aprova QA. Esta missão escreve apenas esta página e ADR0014.

## 2. Fontes efetivas e B0

Paths abaixo relativos ao root, salvo indicação contrária. Leitura local verificou:

| Fonte | Contrato reaproveitado / delta permitido |
| --- | --- |
| `src/context/context-scope.ts:25–100` | Único engine AuthorizationScope; captura antes do authorizer awaited; frame authorizing/active/closed; ContextScope usa captureResolution |
| `src/context/tenant-scope.ts:12–69` | Adapter legado; authorizer error preservado; exceção de getter escalar da resolução legado, chamado uma vez |
| `src/context/config.ts:8–79,95–164` | Captura estrutural por descriptors, arrays densos, método authorizer bound; definição/budgets015 |
| `src/context/values.ts:33–94` | Canonicalização, required/allowed/empty, cópia de arrays e metadata frozen; settings permanecem privados |
| `src/drizzle/executor.ts:294–452` | Factories pg capturam config, criam seus próprios scopes e engine; não mudar |
| `src/drizzle/lease.ts:13–24,38–167`; `transaction.ts:9–27,50–259` | Helpers privados já genéricos; observe conserva falhas; nenhum refactor pg para reúso |
| `src/nest/module.ts` local | Registry antigo claim/assertClaim, capability no DI e funções em data properties: deve receber somente correção018/019 |
| `tests/support/installed-consumer.ts:412–469,2247–2282` | Quatro subpaths fixos, root runtime exato2, closure root e varredura física de opcionais |
| `scripts/type-diagnostics.mjs:101–117,163–194` | Snapshot global inclui fonte/test/script/config/lock/deps e checker src+tests inteiros; preservar |

Os paths `src/`, `tests/`, `scripts/` nesta tabela são de `packages/tenancy/`.
Fontes main018/019 read-only: `/workspace/operator/dev/rls-drizzle/`:

- `packages/tenancy/src/nest/module.ts`, SHA256 aprovado
  `155c110daa2e665cc4325d5a59f769288d6fb279511c91830f38cb07dbe6f5a4`.
  Linhas49–137: closures e um registry, binding emitido somente dentro da factory;
  139–160: delegates concretos e accessors;162–257: reserva eager e montagem
  genérica sync/async;259–286: quatro static entrypoints existentes.
- `packages/tenancy/tests/nest-module.test.ts`, SHA256 aprovado
  `2078682daab463a0598022ee51b1e42f9b009f50bf26224b8e1759b7818c3dac`.
  Inclui proxy de métodos, controle negativo frozen-data, identidade de Promise,
  sync throw, reflexão por metadata pública Nest, gates e aplicações independentes.

Hashes foram verificados pelo coordenador antes do despacho; esta missão leu
ambas as fontes. Antes da cópia, conferir que continuam iguais; mudança é motivo
de reconciliação, não autorização para copiar outra árvore. Incorporar esses dois
deltas, depois fazer a extração B2. Não copiar histórico/docs da main como status
local, não renumerar019/021, não mergear e não sobrescrever WIP CLI020/021.

## 3. B1 — API pública fechada

Novo subpath **`@rls-drizzle/tenancy-internal/context`**. Exports runtime exatos:
`assertContextScopeEqual`, `createContextRuntime`, `createTenantRuntime`.
Tipos abaixo vêm dos contratos existentes, sem duplicá-los no root:

```ts
interface ContextRuntimeOptions<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}
interface ContextRuntime<D extends ContextDimensions, P extends ContextProfiles<D>> {
  run<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (metadata: ContextMetadata<D, P, K>) => Promise<TResult>,
  ): Promise<TResult>;
}
interface TenantRuntimeOptions {
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
}
interface TenantRuntime {
  run<TResult>(
    access: TenantAccessRequest,
    work: (metadata: Readonly<TenantMetadata>) => Promise<TResult>,
  ): Promise<TResult>;
}
function createContextRuntime<const D extends ContextDimensions, const P extends ContextProfiles<D>>(
  options: ContextRuntimeOptions<D, P>,
): ContextRuntime<D, P>;
function createTenantRuntime(options: TenantRuntimeOptions): TenantRuntime;
function assertContextScopeEqual<
  D extends ContextDimensions, P extends ContextProfiles<D>,
  Expected extends keyof P & string, Actual extends keyof P & string,
>(
  context: RlsContextDefinition<D, P>,
  expected: ContextMetadata<D, P, Expected>,
  actual: ContextMetadata<D, P, Actual>,
): void;
```

Exportar somente esses quatro novos tipos de `/context`. Usar os contratos
existentes de `src/contracts.ts`; não duplicá-los. Os nomes já públicos continuam
no root. `TenantIdType`, hoje apenas no arquivo de contratos, pode aparecer como
import relativo na declaration, sem novo reexport no root ou em `/context`.
Sem overload ambient,
callback sync, settings, DB, principal no metadata, setter, bypass, close global,
current, resolved-token ou factory Nest pública arbitrária.

Factories fazem captura síncrona dos campos exatos com `captureRecord`; recursos
authorizer são opacos e métodos capturados pelos helpers existentes. ContextScope
já valida/copia a definição; TenantScope já captura suas opções. O runtime apenas
encaminha `run` a `scope.execute`, suprime o segundo argumento settings no callback
contextual e devolve objeto frozen com função estável em accessor readonly `run`.
Não criar outro ALS, codec de autorização, validador de valores ou registry global.
`RlsContextDefinition` é a configuração comum existente: contém settingKey por
compatibilidade, mas `/context` não configura SQL nem devolve `ContextSetting[]`.
O custo da captura/serialização interna existente não é eliminado neste recorte.

### Lifetime e erros, sem promessa adicional

| Situação | Comportamento obrigatório |
| --- | --- |
| Config factory inválida/extra/getter | throw síncrono CONTEXT_CONFIG_INVALID ou TENANT_CONFIG_INVALID |
| run com access inválido/missing principal/profile | Promise rejeita CONTEXT_ACCESS_REQUIRED ou TENANT_ACCESS_REQUIRED; efeito0 |
| authorizer resolve null | CONTEXT_ACCESS_DENIED ou TENANT_ACCESS_DENIED; efeito0 |
| authorizer contextual throws/rejects | CONTEXT_AUTHORIZATION_FAILED sem causa privada; legado preserva identidade original |
| resolução inválida/required/empty | Códigos existentes CONTEXT_RESOLUTION_INVALID/CONTEXT_REQUIRED_MISSING/CONTEXT_EMPTY_DENIED ou TENANT_RESOLUTION_INVALID |
| callback inválido | Erro de config existente via scope; não inventar conversão de sync throw em sucesso |
| reentry mesma instância durante authorizing/active | TENANT_TRANSACTION_REENTRY antes de novo authorizer/efeito, inclusive tenant igual |
| tarefa descendente chama a mesma instância depois do finally | TENANT_SCOPE_CLOSED; authorizer0/efeito0 para essa chamada |
| nova chamada fora da ancestry fechada | Permitida e novamente autorizada; runtime não é single-use |
| callback throws/rejects, inclusive undefined | Identidade da razão preservada e frame fechado no finally |

`run` devolve Promise, inclusive quando o callback lança síncrono. Não promete
identidade com a Promise do callback; wrappers de `run` não devem substituir a
Promise devolvida por `run`. A precedência reentry/closed do AuthorizationScope
é preservada inclusive frente a input inválido; não pré-validar work no wrapper.

Instâncias independentes podem compor: runtime de recurso→DB é permitido porque
o DB possui scope independente e reautoriza. Não é permitido reentrar o **mesmo**
runtime trocando tenant para simular child scope. Não há propagação implícita entre
instâncias. O callback recebe snapshots, não uma capability que expire. Trabalho
desanexado que já reteve dados/handles pode continuar: a biblioteca só recusa nova
entrada na mesma ancestry fechada; não cancela timers, IO, promises ou upstream hot.
Adapters futuros devem abrir `run` onde o efeito ocorre ou recusar modos não
suportados, sem relaxar esse contrato.

Capturas estruturais rejeitam own accessors, símbolos, extras, non-enumerables e
protótipos não plain/null. Arrays devem ser densos, sem extras/getters, prototype
Array.prototype, até128 UUIDs canônicos distintos. Reutilizar limites16 dimensões,
32 perfis, texto1024 bytes, setting63 bytes, valores8192/resolução32768 existentes.
Não trimar, case-foldar UUID ou ordenar arrays. A exceção legado para getter own
escalar da **resolução** permanece apenas em TenantScope; não estendê-la a config,
access ou contexto. Reflexão em Proxy pode disparar traps: não prometer sandbox de
Proxy; falhas dessas traps são sanitizadas pelos capture helpers existentes.
Principal/candidates são referências opacas, não deep-cloned/frozen pelo core;
autenticação, membership e estabilidade dos dados lidos pelo authorizer pertencem
à aplicação. Após resolução capturada, mutar objetos/arrays originais não muda o
metadata frozen. Nada autoriza inferir identidade a partir de shape.

### Igualdade canônica recurso→DB

`assertContextScopeEqual` é síncrona e **não é um type guard/capability**. Algoritmo:

Os dois parâmetros de perfil são independentes: aceitar comparação de dois
perfis tipados distintos para negá-la em runtime. Não substituir as assinaturas
por `ContextMetadata<D,P,keyof P & string>`: os mapped types atuais uniriam
dimensões required de perfis diferentes e recusariam metadata válida de um perfil
estreito. Provar chamada inferida com perfil identity/subject-only e comparação
identity versus organization; sem exigir que ambos tenham todas as dimensões.

1. Capturar definição com `defineRlsContext`. Capturar roots `profile,values` com
   `captureRecord`, sem invocar getter; validar ambos os perfis como own names da
   definição. Config inválida conserva CONTEXT_CONFIG_INVALID.
2. Reutilizar `captureResolution` para cada entrada com seu próprio perfil validado.
   Não criar segundo parser/normalizador; inputs malformados conservam os códigos
   resolution/required/empty existentes, mesmo que seus tipos TS aparentem válidos.
3. Sobre os snapshots, comparar profile literal e o conjunto exato de keys own em
   values (ordem das keys de objeto é irrelevante). Comparar strings exatamente;
   arrays por comprimento e elemento na mesma posição. Nenhum JSON stringify,
   leitura repetida de getters, coerção, sort de arrays ou comparação por tenant
   isolado. Duas estruturas válidas diferentes lançam TenancyError com novo código
   **CONTEXT_SCOPE_MISMATCH**, mensagem fixa **`RLS context scopes do not match.`**,
   sem payload/cause com valores. Incluir esse único código em `src/errors.ts`.

Ausência opcional difere de presença `[]`; `undefined`/`null` presentes são
inválidos, não ausência. `[]` permitido equivale somente a outro `[]` permitido.
Arrays `[a,b]` e `[b,a]` **não** são iguais: negação conservadora, sem afirmar que
ordem altera RLS ANY. Campos extras, inclusive em ambos os lados, são inválidos,
não campos a ignorar. Perfil diferente com mesmos valores continua divergente.
Função não compara settingKey nem autenticação entre sistemas; aplicação usa a
**mesma definição/configuração confiável** em recurso e DB, com namespace por
aplicação/recurso. Não usar como prova de igualdade entre schemas não relacionados.

Composição obrigatória, sem alterar o executor:

```ts
const result = await resourceRuntime.run(access, async resourceScope => {
  return database.transaction(access, async (tx, databaseScope) => {
    assertContextScopeEqual(context, resourceScope, databaseScope);
    // Só agora obter/usar tx.db e executar queries protegidas.
    return tx.db.select().from(records);
  });
});
```

O authorizer do recurso e o do DB são ambos awaited. DB pode adquirir, BEGIN e
configurar LOCAL antes do callback; a igualdade bloqueia **query protegida**, não
essa preparação SQL. Divergência lança, rollback normal do DB; não capturar e
continuar a query, nem persistir resultado sob escopo anterior. Testar revogação e
mudança A→B entre awaits. Metadata falsificado pode passar igualdade de dados e
isso **não autoriza nada**; nenhum método aceita metadata em lugar de access.
Legado mantém TenantMetadata/TenantScope, sem novo codec ou ponte automática de
tenantId para perfil/dimensões. Sua composição compara tenantId canônico dentro
do callback reautorizado; não usa o helper contextual com objeto legado.

## 4. B2 — Seam Nest privado final

Extrair do module aprovado, sem substituir seu mecanismo:

```ts
// src/nest/registration.ts — exports privados, fora de todos os barrels públicos.
interface RegistrationBinding {
  readonly assertPending: () => void;
  readonly bind: () => void;
  readonly fail: () => void;
  readonly assertActive: () => void;
}
function syncRegistration<O, DB extends object>(
  module: Type<unknown>, options: O, capture: (input: O) => O,
  create: (options: O, binding: RegistrationBinding) => DB, token: symbol,
): DynamicModule;
function asyncRegistration<O, Deps extends unknown[], DB extends object>(
  module: Type<unknown>, options: unknown, capture: (input: O) => O,
  create: (options: O, binding: RegistrationBinding) => DB, token: symbol,
): DynamicModule;
```

Type vem de `@nestjs/common`; a montagem devolve `module` recebido, não importa
TenancyModule e não cria ciclo. Extração inclui NestTenancyError/messages,
RegistrationState/Registry/RegistryModule e os únicos símbolos
REGISTRY/MARKER/RESERVATION de018. Exportar privadamente NestTenancyError para os
capture adapters pg. O helper não importa Drizzle, pg, postgres.js ou suas opções.
Os delegates `tenantDatabase<R>` e `contextDatabase<R,D,P>` ficam no module pg;
preservar a anotação exata de transaction e accessor019, passando TenancyModule
como primeiro argumento da montagem. `forRoot`, `forRootAsync`, `forContext` e
`forContextAsync`, tokens e reexports públicos não mudam.

Não armazenar delegate, Promise ou configuração no registry. Preserve a sequência
sync `capture(template)` → reserva eager → register(binding local) → recapture →
create → bind e a async reserva eager independente do scope de dependências →
register → await user factory → assertPending → capture → create → bind.
Erros/gates continuam os sete TENANT_NEST_* de018; erros de factory são sanitizados.
`binding.assertActive` ocorre antes de chamar delegate e lança **sincronamente**
NOT_ACTIVE/CLOSED. Não inserir await bootstrap ou fazer factory create async.
O retorno DB da private create é síncrono e concreto; a única Promise de factory
de configuração é a user factory async já suportada. Não usar `any`, DB universal,
union pg/postgres ou casts de delegate.

Um único RegistryModule por container compartilha unicidade entre módulos/tokens
e drivers distintos. Reexportar uma mesma configuração não é novo registro;
dois registros distintos, até iguais de conteúdo ou com dependency request-scoped,
falham eager. Aplicações Nest independentes possuem registries independentes.
Public Async*Options preservam tupla NoInfer, imports/inject/useFactory e `never`
para useClass/useExisting; símbolos continuam fracos, não prometer checagem nominal.
Capability register/binding não entra em provider DI ou exports. Registry e DB
possuem accessors frozen, funções estáveis e sem setter para instrumentação por
proxy de métodos. Não oferecer binding ao usuário da API pública.

Provar extensão agora com módulo **somente de teste**, outro token symbol e
factory DB pequena concretamente tipada, chamando as mesmas funções privadas.
Misturá-lo com as quatro configurações pg, sync/async e scopes request/transient,
testando duplicata/eager/closed e duas apps. Não importar postgres nesse teste nem
publicar FakeDriverModule. Futuro driver implementado poderá chamar a mesma seam
com sua classe/factory/capture/tipos, sem editar registration.ts.

## 5. B3 — Pin, conflito e probe focal condicionado

Pin selecionado: `postgres@4.1.0`, só `packages/tenancy` devDependency e lock raiz.
Registry consultado pelo coordenador: estável, engines>=18; SRI a corroborar no lock:
`sha512-s+0WH67YAyLdBQUb6XczbziBhY+C9uiQsg9S8R5RHdZhk6sdyK6202E+T2tXpiInSEEjDLRSJ3OpYBe3PN6MsQ==`.
Não adicionar peers, exports ou pin de outro driver. Nest12.3.3 fica preservado,
embora12.4.0 tenha sido observado. Não confundir pin de prova com suporte.

Docs grounded-docs reaproveitadas desta tarefa: postgres4.1.0 exato
`https://raw.githubusercontent.com/porsager/postgres/v4.1.0/README.md` e
`https://raw.githubusercontent.com/porsager/postgres/v4.1.0/types/index.d.ts`;
esta missão releu types pelo MCP e Drizzle transactions rolling
`https://orm.drizzle.team/docs/transactions`. Nest custom providers/lifecycle
rolling foram consultadas pelo coordenador; não são documentação versionada12.3.3.
Código/declarations RC.5 são o retentor de comportamento exato:

- `node_modules/drizzle-orm/postgres-js/driver.js:13–27` muda parsers/serializers
  OIDs1184/1082/1083/1114 no root `client.options`;46–54 constrói usando esse client.
- `driver.d.ts:11–18` exige full Sql; `session.js:29–35` usa root.begin e cria
  internamente sessão do TransactionSql;45–49 usa savepoint público.
- `session.js:21–25` passa `{prepare: name !== false}` explicitamente a unsafe.
  Opção global `prepare:false` sozinha não é prova do comportamento Drizzle.
- `session.d.ts:18,34`: PostgresJsSession exige `TSQL extends Sql`, mas recebe
  TransactionSql. Em4.1.0 este estende ISql, não Sql. **Conflito estrutural real**;
  TS2344 é diagnóstico esperado, não resultado executado. Pode haver outros erros.

ReservedSql4.1.0 só oferece release e ISql, não begin/options/end/close de pool.
**Abordagem drizzle(reserved) é unsupported** neste contrato; não decorar função,
copiar options, monkey-patch, mudar declarations ou impersonar full Sql. A rota
pública alternativa é drizzle(root Sql) uma vez, depois db.transaction e tx.execute
para setup e queries. Ela evita a passagem falsa de client, mas **não elimina** o
conflito da declaration transitiva; por isso B3-T é o primeiro STOP.

### B3-T — primeiro check, antes de alterar produção ou criar PostgreSQL

Após PO admitir o passo focal, Dev prepara apenas pin e
`tests/postgres-js-feasibility.types.ts`, `tsconfig.postgres-js-probe.json`.
Config nova estende `../../tsconfig.base.json`, mantém todas as flags, noEmit:true,
inclui somente esse arquivo; não modifica checker/config base e não é gate global.
O arquivo importa `postgres`, drizzle público postgres-js, sql e schema/relations
da fixture existente. Instancia root Sql, constrói DB e infere tx de callback
público; positivos de select/insert/raw/relations/result com Assert<Equal>/NotAny.
Negativos anotados específicos: wrong-column, wrong-insert, wrong-result,
readonly-metadata, e `ReservedSql`/`TransactionSql` não atribuíveis a Sql.
Nenhum ts-ignore, cast de client/tx, augmentation, shim, any novo ou waiver.

Comando exato a executar futuramente do root, com Node26.13.0 no PATH:

```sh
node node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.postgres-js-probe.json --noEmit --pretty false --locale en
```

Preservar stdout/stderr/exit nativos e showConfig/listFiles do check para provar
flags e grafo alcançado. Reaplicar somente020 após instalação se necessário e
registrar PATCHED explicitamente. Diagnóstico novo confirmado → **STOP**, devolver
paths/linhas/códigos/mensagens brutos ao coordenador/usuário. Não executar SQL,
composição ou todos os gates para redescobrir o mesmo erro. Não alegar que020
consertou postgres-js. Uma falha aqui não desfaz nem reclassifica os PASS020 antigos.

### B3-R — somente se B3-T for CLEAN/native0 sem nova exceção

Adicionar lane `postgres-js-feasibility` ao supervisor existente, apontando a
`postgres-js-feasibility.integration.js`. Novo script de package/root wiring:
`test:postgres-js-feasibility` = `node scripts/compile-checked.mjs test && node scripts/run-tests.mjs postgres-js-feasibility`
no package; root encaminha ao workspace. É comando **a implementar**, não existente.
Pode-se consumir receipt fresco com `node scripts/run-tests.mjs postgres-js-feasibility`
no cwd do package, evitando recompilar o mesmo snapshot. Não alterar supervisão.

Probe usa PostgresFixture/localDocker/endpoint owned existentes, imagem18.6-alpine
e digest já fixados; setupRls, role fixture_app efetiva e oracle admin segregado.
Criar root postgres real com campos explícitos do endpoint, search_path seguro,
max1 inicialmente e limites finitos de query/connect/queue da fixture. Não receber
DSN/env ou aproveitar DB/consumidor externo. Novo suporte local não modifica fixture pg.

| Caso | Evidência independente exigida |
| --- | --- |
| Auth/setup | Reusar ContextScope; denied/invalid/empty não entram em db.transaction. Authorizer awaited antes da aquisição protegida |
| Binding/LOCAL | Dentro do callback DB, preflight current_setting de **todas** as dimensões; qualquer resíduo não vazio nega antes de query. Setters parametrizados `set_config(key,value,true)`, um por vez awaited; validar linha/valor/command SELECT onde RowList público oferece; comparar pg_backend_pid no setup/CRUD/raw/prepared |
| Isolamento | A/B, principal ausente, spoof/cross-tenant, CRUD+raw mínimo com role real; oracle conhece dataset e tentativas não autorizadas. Optional omitted e empty preservados |
| Prepare | Pool prepare true/false, query Drizzle comum e prepare explícito suportado pelo RC.5. Registrar statement.name/pg_prepared_statements na mesma conexão e comportamento observado, não só config/debug. Nome da API Drizzle não promete nome wire igual. Sem claim PgBouncer |
| Types/runtime | Inference strict anterior; documentar mutações dos quatro OIDs causadas **pelo Drizzle**, testar date/timestamp selecionados; lib/probe não escreve options. Root dedicado não compartilha custom parsers entre consumidores |
| Savepoints | tx.transaction público serial, child rollback e parent válido, dois níveis; same PID/settings; rejeição/caught SQL não pode virar resultado de sucesso indevido |
| Reuse/rollback | max1 A→erro→B→sem contexto; sucesso e callback throw; GUCs sem resíduo fora da transação, oracle de dados committed/rolled back e backend id |
| Falhas | Erro SQL/preflight/setter (inclusive último), desconexão owned durante work e erro de COMMIT diferido por constraint de fixture; callback não recebe sucesso em falha de lifecycle. Não fazer replay/retry |
| COMMIT incerto | Fault focal com conexão owned interrompida na janela COMMIT, oracle após reconnect classifica committed/rolled-back/unknown; cliente rejeita, sem promessa de rollback. Usar transport fault owned/servidor somente se necessário, não patch de driver. Sem sincronização suficiente, reportar janela não provada, não contar como caso PASS |
| Cleanup | Aguardar callbacks/drain e root.end no finally; close/end são do pool, não reserved. Verificar stats públicas e sessões owned no oracle; tirar recursos SQL/container/sockets/grupos por ownership, confirmar ausência. Falha/resíduo bloqueia |

BEGIN/COMMIT/ROLLBACK geridos por root.begin via Drizzle não devolvem seus RowLists
ao callback público. Registrar **ACK individual opaco**, não “BEGIN/COMMIT ACK
inspecionado”. Callback após begin, estado SQL na conexão e settlement+oracle são
as evidências públicas distintas. Capturar ACK dos SELECT/setters acessíveis.
Não exigir parity com ActiveClientObserver pg ou inventar release(discard) para
ReservedSql. Provar falha→conexão encerrada/reconexão saudável no driver. Root.close
fecha pool inteiro, não é descarte de lease concorrente; pode ser usado pelo
**dono do probe** dedicado, não anunciado como estratégia de adapter compartilhado.

Se a rota pública não permitir isolamento, negação de sucesso indevido após erro
capturado, nesting serial ou cleanup confiável, STOP antes de freeze. Registrar a
lacuna concreta e o que seria necessário decidir, sem impor internals pg como
requisito novo. Probe não entrega todos os métodos X02 nem promete suporte futuro.

## 6. B4 — Distribuição independente e lanes mínimas

Criar `tests/support/supported-subpaths.ts`, descriptor literal **independente do
manifest candidato/authority/tgz**, importado pelo inspector e testes. Entradas
obrigatórias exatas; cada uma fixa targets, nomes runtime e allowed bare deps de
closure JS **e** d.ts. Tipo privado não tem index signature ou wildcard permissivo.

| key | import / types (prefixo ./dist/) | runtime exports exatos | allowed bare dependencies / lane |
| --- | --- | --- | --- |
| . | index.js / index.d.ts | TenancyError, defineRlsContext | nenhum; core-only |
| ./context | context/index.js / context/index.d.ts | assertContextScopeEqual, createContextRuntime, createTenantRuntime | nenhum; core-only |
| ./drizzle | drizzle/index.js / drizzle/index.d.ts | createContextDatabase, createTenantDatabase | drizzle-orm, pg, @types/pg; nest-esm/example |
| ./nest | nest/index.js / nest/index.d.ts | CONTEXT_DATABASE, TENANT_DATABASE, TenancyModule | @nestjs/common, reflect-metadata, drizzle-orm, pg, @types/pg; nest-esm/example |
| ./cli | cli/index.js / cli/index.d.ts | runCli | pg, @types/pg; cli |

Node builtins permitidos, nenhuma outra bare dependency. Lista permite ausência
de uma dependência não usada, não autoriza imports futuros. Não acrescentar
postgres.js entrypoints, deps de brokers/resources/OTel ou placeholders. Verificar
targets exatos, não apenas extensão e existência. Registry Nest privado não deve
aparecer no barrel ou root export; import `package/dist/nest/registration.js`,
`package/context/context-scope` e qualquer interno tem de falhar
ERR_PACKAGE_PATH_NOT_EXPORTED. Descriptor está nos testes, não distribuído como
API pública. Mudança futura requer autorização+nova entrada literal+casos+QA.

Expandir o loop de closure existente para cada entry, sem substituir parser de
archive, pack authority/expectedMembers, checks de SRI/hash/modo, receita020 ou
source snapshot. Adicionar contraprovas: export desconhecido, wildcard,
`./context` apontando a alvo errado, JS/d.ts ausente, Nest/postgres import transitivo
em context/root, export privado extra, fixture com manifest autoaprovador. Falha
de closure mesmo quando candidato e authority concordam. Importar cada entry
implementado nas lanes apropriadas e conferir Object.keys runtime exatos.

Reusar lane **core-only** para `/context`, sem nova instalação/cross-product:

- Atualizar somente `fixtures/consumers/core-only/src/main.ts`: preservar
  inspectInstalledRoot e seus dois nomes; adicionar inspectInstalledContext async,
  com run legado/contextual, denied/empty, cópia/closed e igualdade/divergência.
- Criar dez negativos instalados prefixados `context022-`: missing-access,
  unknown-profile, disallowed-dimension, scalar-array, readonly-values,
  readonly-array, sync-callback, result, no-settings, no-current. Função type-only
  nunca chamada no smoke; individualmente retirar cada expect-error e exigir seu
  erro local adicional, sem aceitar erro de dependência como negativo positivo.
- IDs novos `C-CONTEXT-RUNTIME`, `C-CONTEXT-TYPES`, `C-CONTEXT-CLOSURE`,
  `C-EXPORT-BOUNDARY`; fatos mínimos identificam processo, nomes, cenários/counters,
  casos negativos+diagnósticos locais e physicalInventorySha256. Acrescentar esses
  IDs/schema/validators **em pontos delimitados** de014, não mudar resultados antigos.
- Novo `tests/support/context-runtime-installed.ts` concentra corpus/IDs/decoder
  estreitos de022, recebendo ports do runner para comandos/evidência já existentes.
  Não cria supervisor/installer/authority próprios. Na integração source, também
  provar igualdade recurso→pg dentro da lane sql/contextual existente; na instalação
  Nest, acrescentar caso contextual de divergência antes de query no harness atual.
- Atualizar hash/proveniência **do único template alterado**, input inventories e
  contraprovas correspondentes; não regenerar ou apagar hashes de templates antigos
  não alterados. Fixtures main/README de Nest/exemplo preservadas, salvo o corpus
  gerado pelo próprio harness que já possui source integrado de testes017.

Core-only já instala peers obrigatórios herdados Drizzle/pg; não mudar esse
contrato para anunciar pacote global sem eles. A closure `/context` JS/d.ts não
importa esses peers, mas sua **ausência física** não é alegada nesta lane.
Opcionais pertinentes devem estar fisicamente ausentes: todo @nestjs/*,
reflect-metadata, rxjs, postgres, mysql2, OTel, cache e brokers. Usar varredura de
package.json real no node_modules inclusive cópias aninhadas + resolução a partir
do sandbox; lock ou MODULE_NOT_FOUND isolados não bastam. Corpus `/context` roda
nessa instalação, não na árvore dev onde os peers estão presentes. Nest/exemplo
provam a integração com peers próprios, mantendo postgres ausente nelas.

O snapshot global atual continua obrigatório e naturalmente muda ao adicionar
fonte/tests/scripts/config/lock/deps. Não excluir o probe/checker, particionar ou
copiar receipts. Supervisor, lease, pack authority, autorização de lançamento,
retenção de lock/grafo, emissão e cleanup014 continuam fonte de evidência.

## 7. B5 — Regiões observáveis, sem hooks de produção

| Nome documental (não novo sinal emitido) | Região / payload máximo por default |
| --- | --- |
| public.context.run | Entrada até settlement de run; auth+callback+fechamento. operation, outcome, duration, code allowlisted |
| public.database.transaction | Chamada pública até settlement; auth+fila/aquisição+setup+work+drain+commit/rollback+cleanup conforme executor. Não SQL-only |
| public.database.work | Somente callback fornecido pela aplicação; não inclui aquisição/commit. Não usar para latência total da transação |
| public.nest.registration | Chamada de configuração/bootstrap observada em sua própria borda; não duração de request |
| public.http.handler | Somente região real instrumentada pela aplicação; transaction duration não é HTTP-total |

Não emitir por default tenant/profile/dimensões/principal/candidates/SQL/params,
resource key, DSN ou erro bruto. Código de falha externo não é label livre. Nenhum
collector/counter/trace provider/shutdown novo entra no core. Métricas públicas
de pool pertencem ao dono/adapter, sem zero inventado para sinal indisponível.

Prova B5 em `tests/observation-boundaries.test.ts`, somente test double: wrapper
não async preserva argumentos, this quando pertinente, retorno e identidade da
Promise; registra settlement com observer separado, não devolve promise do then.
Sync throw permanece síncrono, inclusive throw undefined; rejeição mantém razão,
resultado não muda. Start/end/logger que throws/rejects não mascaram primary nem
produzem unhandled rejection. Disabled wrapper não observa; end uma vez. Testar
o accessor019 e proxy de métodos, não instalar observador na lib. Inferência da
função concreta checada em types, sem any ou union apagar TResult. Limitações de
thenables/streams fora da Promise pública testada são explícitas, não universalizar.
Não substituir lease.observedErrors/transactionErrors/runner.observe: seus erros
taintam e podem impedir COMMIT por contrato de integridade.

## 8. Allowlist de implementação — fechada e condicionada

**Passo focal antes de qualquer produção:**

- `packages/tenancy/package.json` e `package-lock.json`: somente pin dev postgres4.1.0
  neste primeiro passo, sem pins adicionais/peer/export; patch020 explícito local.
- `packages/tenancy/tsconfig.postgres-js-probe.json` (novo).
- `packages/tenancy/tests/postgres-js-feasibility.types.ts` (novo).
- Evidência B3 bruta/relatório no runDir owned; coordenador lista no ledger/story.

**Passo focal B3-R, somente se B3-T CLEAN e admitido prosseguir:**

- `packages/tenancy/tests/postgres-js-feasibility.integration.ts` e
  `packages/tenancy/tests/support/postgres-js-feasibility.ts` (novos).
- `packages/tenancy/package.json`: somente script focal;
  `package.json` root: somente encaminhamento desse script ao workspace;
  `packages/tenancy/scripts/run-tests.mjs`: somente entrada da lane focal.
- Evidência B3-R bruta/relatório no runDir owned, sem mudar suporte pg existente.

**Somente se B3-T/B3-R viáveis e admitido prosseguir com o composto:**

- `packages/tenancy/src/context/index.ts`, `runtime-contracts.ts`, `runtime.ts`,
  `scope-equality.ts` (novos); `src/errors.ts` (somente código mismatch).
- `packages/tenancy/src/nest/module.ts`, `registration.ts` (novo); composição fonte
  main descrita acima, sem novo barrel/tokens públicos.
- `packages/tenancy/tests/nest-module.test.ts`, `nest-contract.types.ts`,
  `context-public-runtime.test.ts` (novo), `context-public-runtime.types.ts` (novo),
  `context-scope-equality.test.ts` (novo), `nest-registration.test.ts` (novo),
  `nest-registration.types.ts` (novo), `observation-boundaries.test.ts` (novo),
  `observation-boundaries.types.ts` (novo).
- `packages/tenancy/tests/sql-executor.integration.ts`
  (só caso recurso→pg e chamada do suporte novo, não refactor do corpus legado).
- `packages/tenancy/tests/support/supported-subpaths.ts` e
  `context-runtime-installed.ts` (novos); `tests/support/installed-consumer.ts`,
  `tests/installed-consumer.integration.ts`, `tests/package-content.test.ts`:
  mudanças estritas de descriptor, casos/fatos022 e proveniência correspondente.
- `fixtures/consumers/core-only/src/main.ts`: casos e negativos022 delimitados.
- `packages/tenancy/package.json`: export ./context explícito e script focal;
  `package.json` root: somente script que encaminha lane focal ao workspace;
  `packages/tenancy/scripts/run-tests.mjs`: somente entrada da lane focal.
- `README.md`, `docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`,
  `docs/implementation/022-shared-core-delivery.md` (novo),
  `docs/qa/022-shared-core-review.md` (novo), story022/ledger: cada proprietário
  registra somente entrega/evidência reais; escritor de ledger é coordenador.

Paths abreviados da allowlist após `packages/tenancy/` continuam relativos a esse
package quando no mesmo bullet. Qualquer novo arquivo fora dessa lista exige
reconciliação de escopo pelo coordenador antes de escrever. Não editar
src/drizzle/executor.ts, lease.ts, transaction.ts, scopes/config/values antigos,
CLI, tsconfig base/checker, snapshot, compile-checked, run-consumer/run-example,
compat020, suporte pg/harness existente, manifests dos templates Nest/exemplo ou
fontes da main. Se necessário, registrar finding em vez de workaround silencioso.

## 9. AC → oracles e única QA do composto

| AC | Aceite e negativos/type oracle |
| --- | --- |
| AC1/B0 | Hash/origem main018019, diff só binding/accessors/testes; DI/proxy e HTTP/RLS instalados próprios; preservar020/021. QA das partes não soma PASS |
| AC2/B1 | Authorizer deferred bloqueia efeito; denied/invalid/missing callback0; A/B metadata canônica frozen, sem DB/import peer; tipos literais e TResult NotAny; negatives readonly/disallowed/unknown/no-global/no-settings |
| AC3/B1 | Reentry durante authorizing/active, closed em descendente tardio, nova ancestry válida, duas instâncias e concorrência A/B, erro/falsy, mutação após resolução; optional omitted/empty e hostile descriptors; divergência entre awaits DB authorizer executou e contador query protegida0/oracle sem alteração |
| AC4/B2 | Quatro modos pg + fake extensão privada; duplicatas mixed/eager request/transient, duas apps, reexports; bindings fora DI, sync NOT_ACTIVE/CLOSED, accessors/proxies, tuple/generic negativos sem any |
| AC5/B3 | Primeiro B3-T, native0 strict/negativos; depois B3-R owned real com roteiro §5. Conflito declaration ou limite público de integridade/cleanup real bloqueia, não vira waived/support |
| AC6/B4 | Cinco entradas exatas independentes, JS/d.ts closures e runtime nomes; unknown/wildcard/internal import negados, root2, same tgz novo em ambas instalações; opcionais fisicamente ausentes na core-only, receita020 e receipt global atuais |
| AC7/B5 | Test double+accessor/proxy: resultado/Promise/sync throw/erro primário/end-once; falha de observer contida, privacy; não confundir integrity observe com hook público |
| AC8 | Candidato identificado e sem writers durante QA; matriz completa, brutos/cleanup/limites, aceite independente; somente então freeze e transições pelo coordenador |

Sequência econômica: B3-T focal antes de produzir composição; se CLEAN, preparar
e executar B3-R focal. Falha real → parar essa frente. Não executar gates completos
no autor. Se viável, Dev entrega o composto e QA executa **uma vez por snapshot**:
`npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`,
`npm run build`, depois lanes pg `test:sql`/contextual e `test:http`, e
`test:consumer` + `test:example -- --artifact <mesmo-tgz-novo>` conforme runners.
Consumidor cria/identifica tgz; exemplo recebe aquele path/digest, não repack.
Usar scripts root/workspace existentes, ambiente sanitizado/launcher autorizado
dos guias014/020; não passar env externo a runner que o recusa. Probe focal
anterior só é retido se fonte/deps/pin/config/corpus e grafo relevantes continuam
iguais e QA registrar análise; se houve mudança pertinente, rodar lane focal no
snapshot final. Nunca renomear probe antigo como execução nova.

Evidência por lane: capacidade/casos, fontes e hashes, runId/cwd/Node/npm/pins,
flags, PATCHED/receita e native exit real, logs brutos, receipt/snapshot fresco,
artifact SHA/SRI quando instalado, role/oracle quando SQL, resultado e limites,
recursos owned, drain/cleanup e verificação de ausência. Não copiar receipts.
Reusar histórico QA020 R2/freeze38 somente como retentor anterior identificado,
não como validação022. Não repetir probes da referência/consumidor externo. Falha de parser
é instrumentação: analisar brutos antes de repetir produto. Nova QA apenas por
finding aberto ou código mudado; não multiplicar rodadas por arquivo.

Após QA aprovada, congelam contratos/config/values/scopes/errors/root,
runtime022, registry/montagem privada e executor pg/lease/manager preservados.
Extensions futuras autorizadas podem adicionar adapters, descriptors, manifest,
lock, fixtures e evidência, sem editar esses contratos por conveniência. Finding
de segurança ou incompatibilidade comprovada reabre explicitamente a região,
com impacto e teste; freeze não é promessa de bytes eternamente imutáveis.

## 10. Registro desta missão

Uma execução Architect, motivo novo: fechar os contratos pendentes da Draft022.
Escritas restritas aos dois documentos autorizados; nenhum install/compiler,
gate/probe, banco, fonte, story, ledger ou subagente. Sem recursos criados;
cleanup não aplicável. Leituras de RTK e paths presumidos ausentes foram falhas
próprias de navegação, corrigidas por descoberta, não findings de produto.
Nenhuma busca repetida por persona ausente. Memória consultada: **sim, pelo
coordenador e repassada**, sem consumir handoff ou gravar memória. Bibliotecas
consultadas: postgres4.1.0 exato (README/types da tarefa; types relido nesta missão),
Drizzle RC.5 código/declarations locais e transactions rolling, Nest12.3.3 código
local/main e custom providers/lifecycle rolling reaproveitados. Documento não
certifica suporte de versão nem registra PASS que não foi executado.

## 11. Adendo vigente — finding B3-T e patch mínimo autorizado

### 11.1. Evidência nova, autorização e colisão resolvida

[Relatório medido](022-b3-type-probe.md): run022-b3-qCb46Q, native1, **somente
TS2344 session.d.ts:34:30**, zero locais e zero TS2420,020 PATCHED, sandbox/grupos
owned removidos,10122 entradas baseline inalteradas. Os36 arquivos em
`evidence/022-b3-types/` permanecem FAIL original, sem edição ou novo rótulo PASS.
Não é falha runtime demonstrada. O usuário autorizou depois **“Autorizar patch
mínimo”**, restrito ao generic das duas declarations abaixo. Esse fato substitui
a vedação de patch adicional de §5/§8 **apenas nesse recorte**.

Finding de desenho **F022-NAME resolvido**: glob read-only confirmou
`packages/tenancy/tests/context-runtime.test.ts`; leitura identificou corpus015,
SHA256 `5d214db76278617264a216507b4d646bdfc23d8ba8da7d97db6c62a67ecbde9e`.
Glob não encontrou `context*public*`, e o glob de tipos encontrou somente
`context-contract.types.ts`. Novos nomes022 definitivos:
**`context-public-runtime.test.ts` e `context-public-runtime.types.ts`**,
corrigidos em §8. Preservar o teste015, sem sobrescrita nem alteração necessária
para022. Reconciliar se esses destinos passarem a existir por outra execução.

### 11.2. Receita exata — pós-imagens calculadas, ainda não aplicadas

Coleta read-only nesta continuação: `shasum`, `wc` e transformação `sed` em stdout,
sem escrita/execução de código da biblioteca ou helper. Hash/bytes de pós-imagem
são cálculo textual determinístico, **não evidência PATCHED ou native0**.
Prefixo dos paths da receita: `node_modules/drizzle-orm/`.

```diff
-declare class PostgresJsSession<TSQL extends Sql, TRelations extends AnyRelations> extends PgAsyncSession<PostgresJsQueryResultHKT, TRelations> {
+declare class PostgresJsSession<TSQL extends Sql | TransactionSql, TRelations extends AnyRelations> extends PgAsyncSession<PostgresJsQueryResultHKT, TRelations> {
```

Somente `TSQL extends Sql,` → `TSQL extends Sql | TransactionSql,`, uma ocorrência
na linha18 de cada arquivo. Não formatar, mudar LF/encoding/imports/sourceMappingURL
ou outros bytes. Aumento exato17 bytes por arquivo.

| path | beforeBytes | beforeSha256 | afterBytes | afterSha256 |
| --- | ---: | --- | ---: | --- |
| postgres-js/session.d.ts | 2528 | a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b | 2545 | 985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1 |
| postgres-js/session.d.cts | 2539 | 33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f | 2556 | a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164 |

Witnesses obrigatórios inalterados, **nesta ordem** na receita:

| path | bytes | sha256 |
| --- | ---: | --- |
| postgres-js/session.js | 2371 | 2ffe55bf21e4facaa2b791455794bbbd7bc0aefc9eb70cbe0ccd8e748954103a |
| postgres-js/session.cjs | 2617 | fcc1c2ad2f0e6aa49662af49d30bcb463a45332813ce67c75ff07e2f6a64ca8f |
| postgres-js/session.js.map | 6113 | be531f5e2f6a40fc4cec1f40ecc7e2f8c6af2420e94239fdf84dc8acbfe005f2 |
| postgres-js/session.cjs.map | 6266 | 54e9d186223093545dfb7e5d09de2173d4bba8b205cd0ff996e668f24d8f681c |
| postgres-js/driver.js | 2268 | f5748cd94ff0ca50400cb7abacb2eff71d2392e47b16fc825865c2a48289fffc |
| postgres-js/driver.cjs | 2793 | 389de1b32d755da4215fd7b5d43c82d6e3fb3c1249ca7d2679307791f1dbca5c |
| postgres-js/driver.js.map | 5503 | 25248cced6f8bae56ccb3cf14220b47cbf1317412bfe7442427aac53adab5a0d |
| postgres-js/driver.cjs.map | 5751 | 59bbf9a2e2c0d7fb88cf1697cb861b685d1a3d4702269c5610ffcf10d74434d9 |

Helper **novo** `packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs`.
Schema de `recipeData` entre `/* RECIPE-BEGIN */`/`/* RECIPE-END */`, sem extras:

- `format:1`, `id:"drizzle-rc5-postgres-js-session-v1"`,
  `packageName:"drizzle-orm"`, `version:"1.0.0-rc.5"`;
- `resolved:"https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz"`,
  `integrity:"sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw=="`;
- `files`: dois objetos com **exatamente** as cinco colunas da tabela, nessa ordem
  de arquivos; `runtimeWitnesses`: oito objetos com exatamente as três colunas;
- `transform:{from:"TSQL extends Sql,",line:18,occurrencesPerFile:1,
  to:"TSQL extends Sql | TransactionSql,"}`.

Canonicalização: JSON de primitivos, arrays preservados, keys de objetos em sort
lexicográfico, sem whitespace/newline. SHA256 esperado desse payload:
**`de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`**.
Congelar esse literal no helper e no oracle independente de teste/inspector;
não obter o hash esperado calculando a própria receita candidata e aceitá-la.
Capturar pre/postimages completos em evidência da futura aplicação; a receita
autoriza apenas os dois hashes completos, não substituição em arquivo desconhecido.

**020 intocável:** helper atual21186 bytes, SHA256
`5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`;
recipeSha256 `4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`.
Nenhuma edição de seus bytes/schema/receita/testes originais. Os oito arquivos020
e todos os demais arquivos Drizzle são controles de não alteração pelo helper novo.

### 11.3. Helper standalone, aplicação explícita e integridade

API privada do novo arquivo: `recipe`, `recipeSha256`, `canonical`, `inspect`,
`apply`, `parseArguments`, com disciplina standalone020; não importar/executar o
helper020, Drizzle ou postgres para aplicar. Imports estáticos permitidos exatos:
`node:fs`, `node:path`, `node:crypto`, `node:url`. CLI exata:

```sh
node packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs --check --project-root <absolute-project-root>
node packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs --apply --project-root <absolute-project-root>
```

Sem postinstall/autoapply. Verificar identidade RC.5 por manifest instalado,
lockv3/URL/SRI e instalação física única, sem resolver/executar JS da dependência.
`apply` exige postgres4.1.0 real instalado, pin/lock/URL/SRI exatos de §5, sem
duplicata física/link; instalação sem driver não é alvo de apply. `inspect`
admite driver ausente e reporta presença `ABSENT` ou `EXACT`; driver diferente ou
identidade ambígua falham, não são considerados equivalentes a ausência.

Classificar os dois targets somente em **PRISTINE** (ambos before) ou **PATCHED**
(ambos after), sempre verificando os oito witnesses. Mixed/partial/unknown →
recusa sem escrever; `--check` nunca aplica nem aprova compilação. Idempotência
`already-patched` só após todas as verificações. Não aceitar ISql universal ou
ReservedSql por essa união; o driver root ainda exige Sql.

Reusar a **mesma lease física `.drizzle-rc5-eopt-lease`** como exclusão mútua
compatível com020 imutável: os helpers rodam sequencialmente, nunca nested. Novo
helper também recusa lease existente, sem reclamar/remover lease alheia ou stale.
Owner próprio inclui token/recipeId; criar diretório exclusivo, validar parents,
owner/mode/dev/ino, leitura FD O_NOFOLLOW, nlink1/size bound e recheck de bytes/
identidade antes de promover. Staging/backup e dois renames, **não transação atômica**;
rollback somente de inodes próprios, preservar primário+secundários. Cleanup só de
arquivos próprios conhecidos, sem recursive-delete; identidade desconhecida ou
rollback incompleto mantém resíduo identificável e falha. Sem seguir symlink,
hardlink ou trocar arquivos desconhecidos. Testar disputa com020 sem editar020.

Receipt próprio, não substituir `typesPatch`020: format/recipeId/recipeSha256,
helperSha256, identidade Drizzle, presença/identidade do driver, stateBefore/After,
action, dois files com hashes/bytes efetivamente lidos, witnesses e
cleanupComplete. Nenhum campo representa native0. `inspect` read-only antes/depois
é retido separadamente de logs native. Inventário completo antes/depois prova
que só os dois targets mudaram e que020 permaneceu PATCHED com mesmos hashes.

### 11.4. Empacotar agora, sem autoaprovação ou aplicação universal

Decisão fechada: `package.files` atual passa a ser exatamente
`["dist","compat/drizzle-rc5-exact-optional-types.mjs",
"compat/drizzle-rc5-postgres-js-types.mjs"]`. Ambos helpers são membros required
modo0644, `origin:{kind:"package-input",source:<path-literal>}`. Private0.0.0,
bin e root runtime2 permanecem; não criar export para compat nem driver opcional.

- `run-consumer.mjs:137–143`: substituir hardcode de um helper por **dois paths
  literais independentes**, comparar metadata.files com a lista fechada acima e
  capturar cada membro/hash no snapshot/pack authority. Não aprender paths do
  manifest nem deixar arquivo arbitrário passar como compat.
- `type-diagnostics.mjs`: incluir o helper novo explicitamente em snapshot;
  inspecionar estado físico022 por helper novo. Com postgres4.1.0 presente no
  workspace, exigir022 PATCHED além de020 PATCHED; sem driver, permitir PRISTINE
  e registrar NOT_REQUIRED/presença ABSENT, não chamar isso PATCHED. Preservar
  captura de todas as deps/fontes/configs, flags, compiler identity e requisito
  CLEAN/native0. `allowedDiagnostics`/receita020 não mudam; TS2344 nunca é waived.
- `compile-checked.mjs` não precisa mudar: installation valida presença/estado022
  a cada uso, attempt.identity pode carregar receipt022 próprio e snapshot global
  já vincula os dois targets e helper. Receipt.patch020 mantém formato/semântica;
  a evidência022 separada é checada por QA contra os mesmos inputs. Nada dispensa
  verifyReceipt ou permite receipt antigo por hash de core inalterado.
- `checked-tooling.test.mjs`: na fixture owned que hoje copia Drizzle e faz links
  dos demais pacotes, copiar também postgres físico quando presente, para não
  fabricar link recusado pelo novo check. Não enfraquecer a checagem para acomodar
  o fixture. Presença/necessidade do patch e seu estado físico são eixos distintos:
  NOT_REQUIRED nunca significa que houve aplicação nem substitui hash de arquivo.
- `decodePackAuthority`/installed inspector: acrescentar **somente** discriminante
  predeclarado de dois helpers; conservar históricos reconhecidos de zero/um
  helper como históricos, não como produtor do candidato novo. Verificar a receita
  nova por schema/tabelas/hash independentes e os imports estáticos permitidos,
  sem eval/import do código do tgz. Preservar branch/recipeHash020 literalmente.
  `tests/support/postgres-js-types-recipe.ts` novo guarda esse oracle independente.
- Consumidores core/Nest/exemplo atuais **sem postgres** continuam com020 aplicado
  onde já necessário,022 PRISTINE/NOT_REQUIRED se medido assim. Empacotar o helper
  não significa executá-lo ou alterar Drizzle de todo consumidor. A nova receita
  deve ser validada como membro em ambos os installs do mesmo tgz, mesmo não usada.
  Dev/probe com driver4 aplica020 e depois022 explicitamente; somente lá registrar
  dois PATCHED após inspeção real. Não adicionar postgres aos consumidores para
  forçar demonstração artificial nem publicar suporte CJS runtime.

Contraprovas delimitadas: novo helper ausente/trocado/wrong mode, manifest com
compat arbitrário mesmo com authority concordante, receita nova com um hash/token/
target/witness alterado,022 usado para mascarar alteração020, closure/import proibido,
snapshot sem helper novo ou target alterado depois de receipt. Falha fecha o gate;
não generalizar parser014, não reduzir independência ou enfraquecer authority.

### 11.5. B3-T pós-patch e B3-R mínimo real

**GO condicionado para implementar o helper e provas**, sem presumir resultado.
Motivo de nova execução B3-T: finding confirmado **+ patch novo autorizado**.
Reaproveitar instalador/coletor saneado e brutos originais; não repetir pesquisa,
baseline FAIL ou instalar versões alternativas. Mesmo Node26.13.0/TS7.0.2,
RC.5/postgres4.1.0 e strict/EOPT/skipfalse/noEmit/noEmitOnError/NodeNext de §5.

ESM: corpus `postgres-js-feasibility.types.ts`/config de §5. CJS: adicionar
`postgres-js-feasibility.types.cts` e `tsconfig.postgres-js-probe-cjs.json`, que
estende a mesma base e inclui só esse input, sem mudar flags. CJS usa
`import driver = require('drizzle-orm/postgres-js')` para alcançar .d.cts; fixture
compile-only pode declarar `client: import('postgres').Sql` e construir schema/
relations pelo módulo CJS tipado. Não usar import ESM incompatível com verbatim,
cast para simular client ou execução desse arquivo; native CJS de tipos **não**
é promessa de distribuição/execução CommonJS do nosso pacote ESM.

Repetir o check semântico de §5 para ESM e seu equivalente com
`tsconfig.postgres-js-probe-cjs.json`, `--listFiles`, showConfig separado; exigir
native0/zero diagnósticos em **ambos**. Grafo ESM contém session.d.ts e grafo CJS
session.d.cts, cada qual no afterHash autorizado. Positivos: generic público
`PostgresJsSession<Sql,R>` e `<TransactionSql,R>`; select/insert/raw/relations e
TResult com Equal/NotAny. Usar exports públicos de `drizzle-orm/postgres-js`.

Nove negativos identificados por módulo: `session-isql`, `session-object`,
`session-reserved`, `driver-reserved`, `driver-transaction`, `wrong-column`,
`wrong-insert`, `wrong-result`, `readonly-metadata`. Os três primeiros rejeitam
respectivamente `PostgresJsSession<ISql,R>`, `<object,R>`, `<ReservedSql,R>`;
os dois seguintes rejeitam esses clients não root no factory Drizzle. Retirar
individualmente cada expect-error deve produzir seu diagnóstico **local** novo,
com retorno a native0 após restaurar, sem erro de dependency substituí-lo. Novos
negativos não substituem/enfraquecem os corpora existentes015–020. Falha → STOP,
sem ampliar patch/flags/pins. Registrar native e wrapper exit separadamente.

B3-R só depois dos dois CLEAN. O mínimo de §5 permanece, com esta precisão de
aceite para não exigir protocolo opaco/exatamente-once como novo produto:

1. Role real/oracle owned, authorizer antes da transação; preflight de todas as
   GUCs e setters parametrizados LOCAL awaited, retorno/ACK SELECT inspecionado;
   PID único no setup/CRUD/raw/prepared. A/B, spoof/ausente/empty e divergência
   canônica não executam query protegida, com oracle de dados.
2. max1 A→callback/SQL error→B→missing, cleanup de LOCAL e reuse/reconexão saudável;
   savepoints seriais com dois níveis/child rollback; falha SQL capturada não pode
   virar commit/sucesso indevido. Prepare global true/false versus chamadas efetivas
   Drizzle e efeito dos quatro parsers/serializers observados, sem mutação pelo probe.
3. Falhas de preflight/setter último, perda de conexão owned durante work e COMMIT
   rejeitado por constraint diferida de fixture; callback não retorna sucesso,
   contador de invocação1, sem retry/replay. Registrar estado do oracle independentemente
   do retorno do cliente. Erro de COMMIT não promete desfazimento posterior.
4. ACK individual BEGIN/COMMIT/ROLLBACK **opaco** continua explicitamente opaco;
   settlement do begin/transaction, estado SQL e oracle são provas distintas.
   Não construir proxy/campanha nova só para fabricar perda de ACK. A janela de
   lost-ACK não sincronizada fica **não medida**, não PASS, com outcome incerto no
   contrato; não bloqueia por si a preparação mínima nem autoriza claim de recuperação,
   exactly-once ou adapter completo. Falha real de isolamento/integridade/cleanup bloqueia.
5. Drain/finally/root.end e sessões/grupos/container próprios ausentes, sem tomar
   ownership de recursos externos ou usar close do pool como descarte concorrente.

Essa precisão substitui somente a exigência implícita de induzir deterministicamente
um ACK invisível na linha COMMIT incerto da tabela §5; demais oracles permanecem.
Não fingir parity com internals pg e não tornar a observação opaca em isolamento
dispensável. Se a rota pública não satisfizer os pontos de integridade, voltar com
finding consolidado, sem adapter/kernel novo para ocultá-lo.

### 11.6. Allowlist adicional e gates finais

Além de §8, permitir **nesta ordem**, por ownership do coordenador:

- Antes de B3-T pós-patch: helper novo em `packages/tenancy/compat/`, teste
  `packages/tenancy/scripts/drizzle-rc5-postgres-js-types-patch.test.mjs`, os dois
  inputs B3-T e configs ESM/CJS acima; evidência/delivery em runDir owned.
- `packages/tenancy/package.json`: package.files3 e inclusão explícita do novo
  teste em test:tooling, além do pin dev já escolhido. `package-lock.json` só
  identidade correspondente ao manifest/pin, sem upgrade incidental.
- `packages/tenancy/scripts/type-diagnostics.mjs`, `run-consumer.mjs`,
  `checked-tooling.test.mjs`: apenas novos inputs/checks/pack-members delimitados;
  nenhum relaxamento, selector ou rewrite. Compile-checked/run-example intocados.
- `packages/tenancy/tests/support/postgres-js-types-recipe.ts` novo;
  `tests/support/installed-consumer.ts`, `tests/installed-consumer.integration.ts`,
  `tests/package-content.test.ts`: branch de membro/receita022 e suas contraprovas,
  preservando020 e formatos históricos. Paths abreviados nesse bullet são do package.
- Aplicação física futura somente aos dois targets `node_modules/drizzle-orm/`
  listados, mediante execução explícita do novo helper; não edição manual. Config/
  source JS/CJS/maps, helper020 e suas oito pós-imagens são regiões preservadas.
- Após B3-T CLEAN, B3-R e composto seguem as allowlists já fechadas. Os dois novos
  testes de runtime022 têm nomes corrigidos §11.1, sem permissão de overwrite015.

Testes focais do helper antes do probe: pre→post/idempotência/check read-only;
wrong version/URL/SRI/driver ausente ou diferente, estado parcial/tamper, counts,
runtime witness alterado, symlink/hardlink/duplicatas, write/rename fault e rollback,
lease/recheck/conflito020, primário+cleanup e zero resíduos owned. Inventário
confirma somente2 mudanças; original020 e dados alheios não alterados. Esse é
trabalho focal necessário ao finding, **não rodada extra dos gates globais**.
As fixtures completas pre/post das duas declarations ficam como literais
independentes no novo teste, com hashes/bytes desta tabela: não chamar o transform
do helper nem importar sua receita para produzir os bytes esperados pelo oracle.

Depois da entrega do composto congelado, **uma QA independente** por snapshot:
lint, typecheck, test:tooling (incluindo novo helper), units e build, além de
SQL legado/contextual/HTTP e consumidor+exemplo com o mesmo tgz novo, conforme §9.
Checker/build/emissão requerem CLEAN/native0 real; patch022 físico e recipeHash
independentes entram nas evidências, sem trocar recipeHash020 nem copiar receipts.
B3-T ESM/CJS/B3-R podem ser retidos somente com análise de inputs/deps/receita/corpus
não afetados por QA; mudança pertinente exige nova focal, não repetir tudo.
Autor não executa o conjunto global antes da QA. Native pós-patch ainda **pendente**.

Uma continuação Architect por **finding real + autorização nova**, não nova pesquisa
ou rodada QA. Somente ADR0014/este desenho alterados; coleta estática read-only
dos hashes/bytes e colisão. Sem helper aplicado, compiler, install, probe, fonte,
story, ledger, banco ou recurso de teste; cleanup não aplicável. Memória consultada:
sim, resumo do coordenador e evidência B3-T reaproveitados. Documentação externa
da mesma tarefa reutilizada, sem API/dependência/pin novo nesta continuação.

## 12. Reconciliação de allowlist — finding F022-R2-01

QA independente R2 comprovou que `finalizeBuildBin` em
`packages/tenancy/scripts/compile-checked.mjs:249–256` ainda fixa quatro exports
e recusa `./context`, já aprovado em §6. Não há nova decisão de arquitetura ou
API: o coordenador admite **somente uma entrada literal** `./context` com targets
`./dist/context/index.d.ts` e `./dist/context/index.js`, na igualdade existente.
Essa admissão substitui pontualmente “compile-checked intocado” de §§8/11.6;
o restante do arquivo/pipeline permanece protegido, incluindo flags, snapshots,
receipts, emissão condicionada, finalização de bin, bytes, modos e ownership.
Não importar descriptor de testes, aprender exports do manifest, aceitar wildcard
ou contornar a finalização. `checked-tooling.test.mjs` pode acrescentar contraprovas
de `/context` ausente/alvo errado e de export extra/wildcard ao loop existente,
mantendo recusa antes de chmod. Nenhuma API externa, pin, helper ou produção muda.
Novo snapshot e QA independente são obrigatórios por **finding + correção**;
R1/R2 permanecem FAIL históricos e nenhum gate é antecipado pelo autor.

## 13. F022-R4-01 — fechamento do corpus SQL, não aprovação G4 global

### 13.1. Decisão e fundamento dentro da preparação autorizada

**Decisão fechada:** reconciliar o resultado do comando existente `sql` com seu
corpus efetivamente executado: legado completo **e** matriz contextual015/022.
Native0 desse comando significará somente **conclusão íntegra desse corpus**.
`complete:false` global permanece; não há aprovação automática de G4, das lanes
nativas separadas, das stories ou da entrega022. Nenhum novo selector/CLI/gate.
Esta é correção do contrato privado de teste exigido por AC8, não waiver de G4.

[QA R4](../qa/022-shared-core-review-r4.md) mediu native1 mesmo após as assertions
do corpus, porque o único predicado de exit0 exige `mode==='context015'`.
O comentário inicial do runner já limita seu alcance, e `full` seleciona21 IDs
SQL, não handoff nem os children nativos. Portanto `full` é seleção integral
**deste corpus**, não execução integral de todas as provas G4. Preservar essa
distinção corrige a interface sem retirar uma assertion, caso, role ou oracle.

Alternativas rejeitadas: (a) trocar o ternário por0/apagar pendências ou aceitar
somente contagem de IDs: pode ocultar execução incompleta/cleanup; (b) declarar
`complete:true`/G4 PASS pela soma de relatórios antigos: transfere aprovação entre
snapshots; (c) repetir toda a campanha nativa011 no pg não alterado por022 sem
finding de impacto: não corrige a ambiguidade e desconsidera a continuidade já
aceita015–020. Uma lacuna real identificada pela análise de preservação exige
prova focal pertinente e STOP da conclusão dependente, nunca aceitação por texto.

Não se exige nova escolha funcional humana para esse fechamento limitado. Se a
implementação precisar excluir caso obrigatório, dispensar oracle/cleanup ou
declarar G4 atual aprovado sem vínculo de evidência, **isso não está autorizado**:
devolver exatamente a obrigação/lacuna, sem expandir esta decisão.

### 13.2. Reconciliação histórica verificável, sem transferência de PASS

Os JSONs011 não estão presentes em `docs/qa/evidence/` desta worktree. Foram lidos
**read-only na origem** `/workspace/operator/dev/rls-drizzle/docs/qa/evidence/`:

| Arquivo nessa origem | SHA256 conferido | Alcance histórico |
| --- | --- | --- |
| `011-pg-owned-unit-delta-review.json` | `ad2ee0a47b87aaf3d3cab9931702a81528ab8fa7e0b50c057d9525311ee10381` | SQL21/47 markers, exit1/complete:false preservados |
| `011-pg-owned-handoff-validation.json` | `18ec640171324adf5fb5c1797b8ffebef074997633acfb449784fb421cb807f0` | Dois handoffs COMPLETE, inner exit1 parcial, não execução no full |
| `011-pg-owned-native-layout-delta-validation.json` | `b74293c946907f5051ced91a391519ca0d1f6d54bbecad93fd725d6350b97543` | Dez cenários nativos, cada native0, com wire/identidades/oracles/cleanup |
| `011-pg-owned-availability-signals-validation.json` | `69888c85156c61616414c835a1fc43bbb2994c59b948a8cddd19cae16cfd72a4` | Healthy/fault0, SIGINT130/SIGTERM143; decisão independente PASS_SCOPED_QA_B |

O último JSON vincula freeze14
`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
Seu `finalStoryVerdict.g4` aprova **a composição011 naquele freeze**, sem waiver,
explicitamente sem transformar os exits parciais em execução full completa.
Os dez cenários são root-rollback-healthy/fault, savepoint-recovery-healthy,
rollback-to-fault, release-fault, release-after-rollback-fault,
child-root-rollback-combo, commit-healthy, commit-unknown e commit-tag-rollback.
Availability prova corte TCP ativo sem fabricar erro no callback. Sinais provam
drain do processo privado, com COMMIT real; não prometem rollback/cancelamento SQL.

Conferidos sem executar fontes: hashes compressed/uncompressed e bytes/hashes de
**156 entradas** do archive availability (`9163de2a079ffed8898dc638ee29fdaf97461093be9f23943f44cf2b7ef08cca`
comprimido) e **160 entradas** do archive native-layout
(`c659e3d0ada526bb74c83e27689336929cb88416ab422714a4f6ba3be9e971f7`
comprimido). Não restaurar staging, receipts ou código arquivado para lançamento.

Comparação efetiva de `full14` com o checkout: **7 iguais/7 diferentes**. Iguais:
`src/drizzle/lease.ts`, dois `tests/executor-*.types.ts`, `tests/sql-executor.test.ts`,
`tests/support/active-client-fault.ts`, `pg-owned-transaction-fault.ts` e
`sql-test-schema.ts` (todos sob `packages/tenancy/`). Diferentes: contracts,
executor, index Drizzle, transaction, errors, sql-executor.integration e
transaction.test. **Não alegar que os14 bytes continuam iguais.** A leitura do
diff arquivado confirmou transaction com generalização type-only de metadata;
executor já evoluiu para captura/contexto/múltiplas GUCs/ACK estrito em015–017,
portanto sua prova antiga não certifica essas mudanças automaticamente.

A continuidade aprovada é explicitada em
`docs/qa/001-015-017-closure-review.md` (SHA256
`3668d6b05ebd5a3c93721ae13c2ff015a823f6fbd9632cfbac83bbb88908c123`),
especialmente lifecycle015 com alcance011 retido e testes contextuais/instalados
próprios; não é full native replay. Comparados agora com `files` de
`docs/implementation/evidence/022-before-code.json` (SHA256
`e7427c6ed111555db053b770f652add757f94b58799c23bffe3babf0f7ba1eae`),
os sete arquivos executor/lease/transaction/context-scope/tenant-scope/config/values
permanecem **7/7 iguais** à baseline anterior ao código022. Retentores principais:

| Path sob `packages/tenancy/` | SHA256 corrente/anterior022 |
| --- | --- |
| `src/drizzle/executor.ts` | `4c623abe8cb17de1f865c2735eb16ca1bc6d3a6e81c48ac55bb58d1d3f3f1e08` |
| `src/drizzle/lease.ts` | `cf5f4576e02ca40c91d1554ce6e13403466654b975920a1036521e14764c6189` |
| `src/drizzle/transaction.ts` | `a7d934f838e1e254bbfbd2b13cb332b191a38f85969a6b5948eb9e0794a57ebe` |

**Obrigação da próxima QA:** conferir essa cadeia com os bytes atuais, as fontes
de fechamento015–020 e o delta022, registrar análise de impacto para cada uma das
três obrigações históricas e reter somente a prova cujo alcance continua válido.
Fonte/arquivo ausente, hash divergente ou mudança pertinente sem prova suficiente
é lacuna explícita; não preencher com placeholder ou novo status PASS. O comando
SQL não lê esses documentos nem decide o reaproveitamento. O aceite final composto
continua independente; native0 scoped sozinho não fecha AC8/G4/G5.

### 13.3. Catálogo fechado e multiplicidades, não apenas `some(id)`

Classifier privado puro deve conferir **multiconjuntos exatos** de `(id,profile)`
e `observed==='assertions-completed'`. Catálogo esperado literal independente dos
records/selectedCases recebidos; nenhuma extração do próprio report candidato.
As listas de seleção existentes continuam byte-equivalentes em conteúdo.

| Grupo | IDs literais | Profiles e multiplicidade no full |
| --- | --- | --- |
| Text-only,6 | `PG-OWNED-ROOT-OPTIONS`, `AUTH01-AWAIT-CANONICAL`, `AUTH02-REJECT-NO-LEASE`, `AUTH03-TEXT-EXACT-BOUND-VALUE`, `CTX02-03-REENTRY-CLOSED`, `SQL01-SETTER-FAULT` | Cada um exatamente uma vez em `text` |
| Comuns,13 | `SQL01-03-08-09-ABC-NATIVE`, `SQL04-07-WRITES-ATOMIC-ORACLE`, `TX02-COMMIT-ROLLBACK-ORACLE`, `TX01-SAVEPOINT`, `TX06-STATEMENT-TIMEOUT`, `ROLE02-03-DENIED-PRIVILEGES`, `TX03-CACHE01-MAX1-ABA`, `TX05-PREFLIGHT-NONEMPTY-SAME-OTHER`, `TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT`, `TX03-ERROR-THEN-B-NO-RESIDUAL`, `TX04-RETAINED-HANDLE-LIMIT`, `CTX01-TX03-MAX2-OVERLAP`, `TX04-05-ROOT-GUC-LIMIT` | Cada um uma vez em **cada** `text`, `uuid`, `override` |
| Condicionais,2 | `AUTH03-UUID-CANONICAL-REJECT`; `SQL02-OVERRIDE-WRONG-KEY-CLOSED` | Primeiro somente `uuid`, segundo somente `override`, uma vez cada |

Full exige21 IDs únicos selecionados e47 records exatos: **text19/uuid14/override14**.
Duplicata não compensa ausência, nem ID em profile errado. `selectedUnconfirmedCases`
continua diagnóstico, mas passa a detectar cobertura por par/multiplicidade; não
é sozinho o predicado de sucesso. Reportar missing/unexpected/duplicate pares.

Seletores privados preservados: `setter` =1 record text; `handoff` =2 IDs text
MAX1-RECHECKOUT/MAX2-DISPATCHER; `remaining15` =15 IDs,41 records
(text13/uuid14/override14). Permanecem **native1 mesmo se completos**, conforme seus
contratos históricos; esta correção não amplia seu aceite. `context015` seleciona
somente markers, zero records legados. Modo inválido continua falhando antes de
Docker. Não adicionar handoffs ao full nem contá-los como executados: `notExecuted`
full conserva exatamente `ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT` e
`ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER`; `handoffEvidence` full deve estar vazio.
Children de faults/AC3/signals também ficam explicitamente não executados aqui.

Contextual obrigatório tanto em `full` quanto em `context015`: **16 markers**,
oito por ambiente, cada par `(environment,id)` exatamente uma vez. Sete seriais:
`CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL`,
`CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH`,
`CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE`, `CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID`,
`CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF`,
`CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER`,
`CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY`; um paralelo:
`CTX015-PARALLEL-CAUSAL-BARRIER`. Não aprender o esperado dos arrays candidatos.

Exigir quatro pares de fixtures/results, na ordem do loop existente:
Alpine serial/parallel e Bookworm serial/parallel. Tags/digests literais de
`fixture-environments.ts` preservados: Alpine
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
Bookworm `sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5`;
`linux/arm64`, PostgreSQL18.6 e repoDigest correspondente. A quinta fixture no
full é a legada Alpine. Match tag apenas, ambiente extra ou troca serial/parallel
não satisfazem a matriz. IDs de container/network válidos, distintos entre todas
as fixtures, vinculados ao respectivo result e aos witnesses de ausência.

As assertions atuais de cada caso permanecem a prova, não são substituídas pelo
classifier. Em cada ambiente, facts022 exigem authorizations4/protectedQueries2/
mismatches1/revocations1/deniedProtectedQueries0/completed true; baseline contextual
10 antes/depois, oracles atuais e comparação antes da query preservados. Não
confundir preparation SQL antes do callback com query protegida.

### 13.4. Saúde, ausência e predicados de saída

O classifier recebe snapshot **interno, tipado e read-only**, sem I/O, imports
runtime de pg/Drizzle/Nest, processos, clock, estado global ou leitura de receipts.
Seu marcador literal `completionContract:'sql-corpus022-v1'` identifica somente
o novo formato; **não é certificado/prova**. Todos os fatos abaixo são obrigatórios:

1. Modo autorizado para sucesso (`full` ou `context015`), Node26.13.0 verificado,
   primary e cleanup **estritamente undefined**, local criado e `dispose` concluído,
   `temporaryAbsent===true`, `signal.aborted===false`, nenhum sinal recebido,
   `unconfirmedOwnedPools===0`. Erro falsy/presente nunca equivale a ausência.
2. Result legado quando full: existe, ok true, primary/poolCleanupError/cleanupError
   undefined; host connected/roleVerified/poolEnded true, poolErrors/clientErrors0,
   leasesAtClose/leasesAfterClose0; lifecycle confirma fechamento com clients/leases0.
   Role efetiva `fixture_app`, sem SU/BYPASSRLS/membership/ownership; baseline final18,
   counterproofDetected true e **as três chamadas** dataset/missing-row/policy e
   oracle final preservadas. Cleanup container/network true e witness independente
   `absent` concluído. Não inferir ausência somente de `Pool.end` ou tag.
3. Pools auxiliares full: multiconjunto exato de oito labels `authorization`,
   `setter-reserved-prefix`, `reuse-text`, `reuse-uuid`, `reuse-override`,
   `overlap-text`, `overlap-uuid`, `overlap-override`.
   Cada um created=removed>0 e acquire=release>0 (inteiros seguros), poolEnded e
   endSettled true, closeDeadline/endRejected false. Nenhuma closure não confirmada.
   Não impor número fixo de gerações por timing; medir/balancear todos os eventos.
4. Contexto: `contextMatrixCompleted` true e catálogo/matriz completos de §13.3;
   cada result ok, sem primary/poolCleanupError/cleanupError, host ended/roleVerified
   true, errors0, created=removed>0/acquired=released>0 inteiros seguros. Em R4:
   seriais28/28 e128/128, paralelos2/2 e3/3 — observações, não novos SLOs. Cada
   fixture tem expectedRows10/baselineBefore/baselineAfter true, oracleRows10, role
   runtime restrita, cleanup e ausência independente container/network true. Para
   contexto, roleVerified vincula o verifier/assertions já executados: não exigir
   `evidence.runtime`, campo que esse host contextual não popula atualmente.
5. Em `context015`, result legado ausente e records/counts/handoffEvidence vazios;
   full/context não aceitam extras inesperados. Assertions role/oracle/PID/ACK e
   todos os finally/drain existentes permanecem. O snapshot só registra witnesses
   depois do respectivo await; flag previamente marcada ou ausência presumida
   não é admitida. Verificação OS/grupos pelo supervisor continua adicional.

Witnesses locais novos têm valores iniciais false: `legacyFullOracleVerified`
só vira true depois do oracle final da branch full (atual1416),
`mainIndependentAbsenceVerified` só depois de `await absent(local,result)`
(atual1420), `localDisposed` só depois de `await local.dispose()` no finally.
Full exige os três; contextual exige localDisposed e nenhum witness legado true.
Não mover essas atribuições para antes do await ou transformar catch em sucesso.
Os witnesses contextuais existentes já são marcados após os respectivos awaits.
Todos entram no snapshot tipado; não preencher um campo ausente a partir de ok.

Predicados, sem atalhos por status histórico:

- `sqlSubsetCompleted`: mode full **e** catálogo SQL exato **e** saúde/cleanup
  legado/auxiliares/local íntegros. Deixa de significar apenas ausência de erro.
- `contextMatrixVerified`: mode full/context015 **e** todos os requisitos
  contextuais/local íntegros, inclusive ausência de markers missing/unexpected/duplicate.
- `contextSubsetCompleted`: mode context015 **e** contextMatrixVerified **e** ausência
  do corpus legado. Continua false no full; não alargar silenciosamente esse nome.
- `fullSqlCorpusCompleted`: mode full **e** sqlSubsetCompleted **e**
  contextMatrixVerified **e** catálogo/seleção/ausências integrais de §13.3.
- `selectedCorpusCompleted`: fullSqlCorpusCompleted ou contextSubsetCompleted;
  **nenhuma relação com aprovação G4 global**.
- Exit: SIGINT recebido →130; SIGTERM recebido →143; sem esses sinais,
  selectedCorpusCompleted estritamente true →0; todo outro estado →1. Abort sem
  sinal, erro/cleanup/resíduo, seleção inválida/parcial ou estado desconhecido não
  viram0. Não mudar precedência dos sinais nem supervisor/timeouts/revocation.

Report preserva todos os fatos brutos e campos diagnósticos existentes. Acrescenta
completionContract, os predicados novos, `fullG4Approved:false`,
`blockedScope:'historical-native-lanes-not-executed-by-this-command'` e
`nativeObligationsExecutedHere:[]`. **Manter os três objetos `blocked` originais,
inclusive status/reason, como snapshot histórico delimitado por blockedScope**;
não são afirmação de pendência atual011 nem resultado das lanes nativas no
candidato022. Acrescentar `selectedCorpusBlockers` com motivos fechados dos
predicados que falharam, sem mensagens/payloads externos. `complete:false` continua
significando que este processo **não aprova G4 global**. No full, claim novo
`executor-sql-full-corpus-scoped-only-not-full-G4`; context e seletores parciais
conservam seus claims limitados. Nenhum campo pode se chamar G4 PASS ou considerar
blocked histórico como executado/resolvido pelo comando.

### 13.5. Allowlist adicional fechada e contraprovas obrigatórias

Exceção pontual à restrição do SQL runner em §§8/11: futura implementação limitada
a estes **três arquivos**, após coordenador atribuir ownership:

- `packages/tenancy/tests/sql-executor.integration.ts`: import privado e comentário
  de escopo; nome/qualificação histórica de blocked em446–450 sem remover objetos;
  fechamento1428–1453 e composição do snapshot/report/exit. Somente witnesses
  adicionais de leitura: declarações locais em main e flags **após** o await do
  oracle final/`absent`/dispose já existentes; nenhuma nova operação SQL/Docker.
  Comentário1343 pode esclarecer seleção full versus G4. Nenhum corpo de caso,
  selector, ordem de execução, assert, catch/finally, budget ou recurso removido.
- `packages/tenancy/tests/support/sql-corpus-completion.ts` (**novo**, privado):
  tipos do snapshot, catálogos literais fechados e classifier puro acima, sem
  kernel genérico/production export. Não importar o integration entrypoint.
- `packages/tenancy/tests/sql-corpus-completion.test.ts` (**novo**): units puras
  na descoberta existente, sem script/config/manifests/deps adicionais. Glob
  read-only `**/sql-corpus-completion*` no package não encontrou colisões nesta missão.

Positivos independentes full47+16/quatro fixtures/cinco recursos e context16/
quatro fixtures devem alcançar0 scoped e manter complete/global false. Oracle
de teste possui dados esperados independentes, não usa o retorno/constantes do
classifier para produzir a fixture correta. Uma mutação por vez deve impedir0:

- ID ausente/extra, profile errado, duplicata que conserva47 e observed incorreto;
  seleção adulterada, handoff contado no full, records legados no contextual;
- cada marker ausente/extra/duplicado (inclusive022 em só uma imagem), troca de
  ambiente/lane/digest, matriz curta/duplicada, vínculo fixture/result/ID incorreto;
- role false/unsafe, oracle/baseline falso ou rows errado, facts022 adulterados,
  primary/cleanup/poolCleanupError/cleanupError presentes (inclusive falsy), ok falso;
- pool não ended, end pendente/rejeitado/deadline, contadores desbalanceados,
  lease/resíduo/unconfirmed>0, ausência de container/network/local falsa ou witness
  não alcançado; contextMatrixCompleted isolado não basta;
- abort sem sinal →1; SIGINT →130 e SIGTERM →143 mesmo sobre snapshot nominalmente
  completo; invalid/setter/handoff/remaining15 não recebem0 nesta reconciliação;
- literal de report antigo com complete:false/blocked/native1 e sem novo contrato
  não é input elegível para reinterpretar o passado. Contraprova mantém1 e não
  reescreve R4 nem os raw SQL/handoff011. Marcar formato novo, zerar blocked ou
  informar hash de prova histórica **não** supre nenhum fato obrigatório ausente.

`run-tests.mjs`, receipt, supervisor, checker/snapshot/emissão e harness/fixtures
permanecem intocados; compile-checked só tem a exceção §12 já realizada. Nenhum
ORM/driver/RLS/pin muda. O restante da allowlist022 anterior não é ampliado por
este finding. Story/ledger/evidência futura continuam com seus proprietários;
esta missão só escreve os dois documentos Architect.

### 13.6. Evidência preservada, QA futura e parada desta missão

Retentores R4 locais em `docs/qa/evidence/022-shared-core/r4/`, hashes conferidos:
`sql-report.json` = `968e22312328d52f59bd26d7dfe650e8770d47615fed0d61d3449ed44ffd027d`;
`sql-summary.json` = `8e6b1fdcdc4ac2f705674f84c357642651a4b168f3f80b4fabb6d0c12dec877c`;
`sql.stdout.log` = `91f26db71c9ec090682c2eee64324c9bda23021dcdd195bd9269c594b0b8b248`.
Runner antes desta correção:
`2f2f4d1d5a47d4871f5f4aa214427e138d639b726e7b8144dcbcb7cb091923f0`.
Continuam native1/BLOCKED; receipt revogado corretamente. HTTP/consumer/example
não executados. Nenhuma recompilação só para recuperar o receipt e pular a falha.

Depois da correção authored, coordenador identifica novo snapshot e QA independente
executa o conjunto comum **uma vez**, incluindo units negativas do classifier;
SQL full fresco deve provar o corpus acima e seu native0 scoped. Não substituir
por sql-context nem recuperar receipts antigos. Só depois continuar HTTP e
consumer/example com o mesmo tgz novo, mais análise de preservação13.2. Fonte
mudada exige novo snapshot global integral; nenhum recorte nos10154 inputs R4.
Focais B3 retidas seguem §9/§11, não são repetidas por este classifier de teste.
Falha real/gap de prova bloqueia a conclusão dependente; resultado final é da QA.

Uma execução Architect por **finding novo F022-R4-01**, sem delegação, gates,
compiler/npm/install/helper/SQL/Docker ou recursos criados. Só leitura/hash/análise
de dados e patch documental; cleanup de recursos não aplicável. Leituras de paths
ausentes, primeira inspeção do archive native com schema inadequado e duas tentativas
de patch com contexto inexato foram **falhas próprias de instrumentação**,
corrigidas sobre os mesmos bytes, sem
rerun de produto. Nenhum retrabalho de prompt. Memória consultada: **sim**, briefing/
handoff-list/query explícitos Nortrez/rls-drizzle e resumo do coordenador (históricos
sqlSubsetCompleted/NATIVE_PROOF_PENDING/PASS_SCOPED_QA_B), confrontados com fontes;
sem consumir handoff de outra sessão ou escrever memória. Grounded-docs dispensada:
nenhuma API externa alterada; somente contrato interno/documentação sobre os pins
já consultados. **STOP após estes dois documentos e seus hashes; sem verdict QA,
status/story/ledger/freeze ou implementação nesta missão.**
