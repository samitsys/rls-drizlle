# Desenho015 — Contexto tipado F1/F3

Data: **05/11/2026**. Estado: **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**, conforme [ADR0009](../decisions/0009-typed-rls-context.md). Não é QA/runtime PASS. Implementação depende da validação PO das stories015–017.

## 1. Baseline e fluxo

Worktree exclusiva: `/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`. HEAD observado detached `e60e6e5`; README modificado e snapshot untracked não descartável. Proveniência recebida:2076 arquivos, manifest `739e1234cd1eb716db267a749f5a5d34ddc669ba130c46dc66dc474302a19dae`. 011/012/013 Done;014 copiada incompleta, sem importar alterações da origem. Fontes lidas: contratos/core/executor/transaction/Nest, inventory/catalog/profile/doctor/output, harness/fixtures/consumer e plano/stories/ADR0008.

Hoje `TenantScope` autoriza antes de acquire; `executor.ts` configura uma chave; manager fixa `TenantMetadata`/`set-tenant`; Nest captura somente opções legadas; V1/profile013 reconhecem três capturas Alpine exatas. Nenhum probe011 é reaberto.

```text
rota/job confiável -> perfil bootstrap + principal autenticado + candidatos
 -> ContextScope/adapter TenantScope -> authorizer -> snapshot canônico validado
 -> único engine/lease -> BEGIN -> preflight todas keys -> setters LOCAL
 -> manager<TDb,TMetadata> -> tx.db nativo / savepoints próprios -> cleanup
Inventory JSON -> parser V1|V2 -> catálogo read-only -> guards -> deparse -> matcher fechado
```

Root permanece sem imports Drizzle/Nest/pg; `/drizzle` integra DB; `/nest` integra DI. CLI não importa configuração TS da aplicação. Nenhuma query protegida entre autorização e setup completo.

## 2. Contratos públicos congelados

Nomes abaixo são novos contratos, não APIs já implementadas. `D` preserva literais das dimensões; `P` dos perfis; `R extends AnyRelations` mantém as relações nativas RC.5. `N<D> = Extract<keyof D, string>` e `K<P> = Extract<keyof P, string>`.

```ts
type ContextValueType = 'text' | 'uuid' | 'uuid[]';
interface ContextDimension { readonly settingKey: string; readonly type: ContextValueType }
type ContextDimensions = Readonly<Record<string, ContextDimension>>;
type ContextValue<T extends ContextValueType> = T extends 'uuid[]' ? readonly string[] : string;
type ArrayNames<D extends ContextDimensions> = {
  [N in keyof D]: D[N]['type'] extends 'uuid[]' ? N : never
}[keyof D] & string;
interface ContextProfile<D extends ContextDimensions> {
  readonly allowed: readonly (keyof D & string)[];
  readonly required: readonly (keyof D & string)[];
  readonly empty: Readonly<Partial<Record<ArrayNames<D>, 'deny' | 'allow'>>>;
}
type ContextProfiles<D extends ContextDimensions> = Readonly<Record<string, ContextProfile<D>>>;
interface RlsContextDefinition<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly dimensions: D; readonly profiles: P;
}
declare function defineRlsContext<const D extends ContextDimensions, const P extends ContextProfiles<D>>(
  definition: RlsContextDefinition<D, P>,
): RlsContextDefinition<D, P>;
```

`Allowed<D,P,K> = Extract<P[K]['allowed'][number], N<D>>`; `Required<D,P,K>` é a mesma extração de `required`. `ContextValues<D,P,K>` é `Readonly<{ [N in Required]: ContextValue<D[N]['type']> } & { [N in Exclude<Allowed,Required>]?: ContextValue<D[N]['type']> }>`; nada usa index signature permissiva no resultado inferido. Preservar `readonly` também nas arrays. Exportar esses aliases com os parâmetros/bounds acima no root.

`ContextAccessRequest<K extends string>` tem exatamente `readonly profile: K`, `readonly principal: unknown`, `readonly candidates?: unknown`. Principal deve ser não null/undefined; a biblioteca não o autentica. Candidates são dados opacos, não configuração/valores efetivos. Capturar sua referência uma vez, sem congelar objetos do consumidor; o authorizer é responsável por interpretar/verificar esses dados. Não transportar candidates/principal para metadata/SQL/logs.

`ContextMetadata<D,P,K>` tem exatamente `{ readonly profile: K; readonly values: ContextValues<D,P,K> }`. `ContextResolution<D,P>` é a união discriminada `{ [K in K<P>]: ContextMetadata<D,P,K> }[K<P>]`. `ContextAuthorizer<D,P>.authorize(request: ContextAccessRequest<K<P>>): Promise<ContextResolution<D,P> | null>` é a única fonte canônica; não exige implementar método genérico impossível de estreitar por perfil. Result.profile deve ser idêntico ao solicitado. Não inferir perfil dos campos retornados.

Em `/drizzle`: `ContextDatabaseOptions<R,D,P>` tem **somente** `pool: Pool`, `relations: R`, `context: RlsContextDefinition<D,P>`, `authorizer: ContextAuthorizer<D,P>`, todos readonly. `createContextDatabase<R,D,P>(options: ContextDatabaseOptions<R,D,P>): ContextDatabase<R,D,P>` preserva os três parâmetros inferidos, sem broadening para `AnyRelations`/Record no retorno.

```ts
// Com R/D/P limitados como acima; TResult não é apagado.
interface ContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  transaction<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (tx: ContextTransaction<R, ContextMetadata<D,P,K>>, context: ContextMetadata<D,P,K>) => Promise<TResult>,
    options?: TenantTransactionOptions,
  ): Promise<TResult>;
}
```

Generalizar `TenantTransaction<R, TMetadata extends object = Readonly<TenantMetadata>>`; seu nested `transaction` recebe o mesmo `TMetadata`. `ContextTransaction<R,M>` é alias dessa superfície, **não** transação Drizzle fabricada. `TenantQueryDatabase<R>`/Pick existente permanece; `ContextQueryDatabase<R>` é alias. Não adicionar `client`, base DB, setter, native transaction ou opções nested.

Legados `TenantAccessRequest`, `TenantResolution`, `TenantAuthorizer`, `TenantMetadata`, `TenantDatabase<R>`, `TenantDatabaseOptions<R>` e assinatura `createTenantDatabase` permanecem. TenantDatabase continua access/metadata singulares; não se torna union com contexto. Adapter monta internamente dimensão `tenant`, perfil `legacy`, GUC/tipo explícitos e projeta `{tenantId}` sem expor `profile/values`; **não** autoriza tenant com fallback dos candidatos. O novo factory nunca aceita `settingKey/tenantIdType` no topo; o legado nunca aceita `context`.

Exemplo de configuração TS (nomes lógicos são configuração, não regras de negócio):

```ts
const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    identity_optional_accounts: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
  },
});
```

`transaction({profile:'identity', principal}, ...)` infere `values.subject: string` e recusa acesso `values.organization`. Perfil accounts infere accounts readonly obrigatório e subject opcional. `[]` num perfil independente não habilita executar operações dependentes de contas: rota/job escolhe perfil fixo apropriado e authorizer verifica permissão para aquele perfil/operação. Organização+contas deve vir de autorização correlacionada na aplicação, com contraprova cross-org.

## 3. Bootstrap, captura, limites e erros

Validar/capturar tanto `defineRlsContext` quanto factory/Nest; não confiar em cast TS ou em marca externa. Registros estruturais aceitam somente prototype `Object.prototype` ou null, own data descriptors enumeráveis e campos exatos; rejeitar accessors, symbol keys, campos herdados/extra (mesmo undefined). Usar `Reflect.ownKeys` + `Object.getOwnPropertyDescriptors`, sem ler getters. Arrays densas de prototype Array.prototype, somente length/índices próprios de dados; rejeitar holes/accessors/extras. Exceção capturada de trap/proxy vira erro privado estável; isso não promete sandbox de Proxy hostil.

Pool/relations/principal/candidates/authorizer são referências opacas do consumidor, não registros clonados recursivamente. Capturar método authorize por busca de data descriptor no objeto/prototype da instância, sem invocar accessor, bind uma vez; classes de authorizer continuam possíveis. Capturar config e resolução sem await intermediário; copiar mapas/listas/arrays, congelar profundamente apenas os próprios snapshots. Mutação posterior do retorno não muda SQL, metadata nem flags. Nunca expor raw resolução como cause.

Exceção **somente legada**, evidenciada por `tenant-scope.test.ts` (getter lido exatamente uma vez): o adapter aceita own getter de `resolution.tenantId`, invoca uma vez dentro do frame privado após authorize e valida/copia o resultado escalar. Não percorre prototype nem o consulta novamente no SQL/metadata. Preservar esse teste positivo e a identidade de rejeição legada; não convertê-los em negativos para facilitar o refactor. No factory contextual, getters de resolução continuam inválidos, sem invocação. É adaptação explícita de contrato antigo, não uma alternativa permissiva diante de erro contextual.

| Budget contextual fixo, sem override por request/config | Valor / razão de engenharia |
| --- | --- |
| Dimensões / perfis por instância | 16 / 32; tamanho controlado de preflight/config |
| Nome lógico/perfil | `[a-z][a-z0-9_]{0,47}`, full match; negar constructor/prototype; mapas próprios seguros |
| GUC | gramática atual de dois componentes lowercase, full match, até63 bytes UTF-8; duplicada proibida |
| text | 1–1024 bytes UTF-8, well-formed, sem NUL ou trim implícito; bordas em whitespace inválidas |
| uuid | exatamente regex lowercase canônica atual; sem coerção/version restriction nova |
| uuid[] | 0–128 UUIDs canônicos distintos, ordem preservada; sem sort/dedupe/conversão |
| Valor serializado / resolução | até8192 bytes /32768 bytes, esta última soma UTF-8 de keys+valores presentes |
| Binding/AST V2 | até16 bindings/tabela; até16 folhas/cláusula; profundidade2 (raiz allOf + folhas) |
| Documento V2 | 2MiB UTF-8; até64 schemas/1024 tables; justificativa shared até1024 bytes |

Budgets são conservadores, não limites medidos/SLO. Testar cada teto e teto+1; quando um teto composto é inalcançável por outro mais estrito, testar o helper de budget e a precedência pública. Nenhuma configuração de limite é aceita e ignorada. **Compatibilidade legada:** manter validação original de tenant text sem novo teto de bytes e GUC com gramática original; budgets novos pertencem ao factory contextual/V2. É modo privado explícito do adapter, não fallback invocável no factory novo; não ampliar tipos/valores legados. Harden own-descriptor capture em ambos com a exceção escalar testada acima. Documentar essa diferença na migração.

allowed é não vazio, sem duplicatas e subset de dimensões; required é não vazio, sem duplicatas e subset de allowed. empty tem exatamente as dimensões uuid[] permitidas, nenhuma escalar/fora do perfil; requerida exige `'deny'`, opcional exige `'allow'` ou `'deny'` explícito. Dimensões declaradas devem ser usadas por algum perfil. Não há perfil sem requisitos/admin implícito. Perfil não pode ser criado/alterado pela chamada.

| Estado contextual | Resultado antes de acquire/callback |
| --- | --- |
| access/perfil/principal inválido | `CONTEXT_ACCESS_REQUIRED` |
| authorizer retorna null / lança ou rejeita | `CONTEXT_ACCESS_DENIED` / `CONTEXT_AUTHORIZATION_FAILED` |
| resolução/values inexistentes, null, shape/accessor/extra/tipo/limite inválidos, perfil diferente | `CONTEXT_RESOLUTION_INVALID` |
| dimensão requerida omitida | `CONTEXT_REQUIRED_MISSING` |
| array permitido presente `[]` com empty deny | `CONTEXT_EMPTY_DENIED`, inclusive opcional com deny |
| opcional omitida / presente null ou undefined | ausência real / resolução inválida |
| config/perfis incoerentes | `CONTEXT_CONFIG_INVALID` |

Strings e arrays vazios não representam ausência. `{values:{}}` é uma resolução capturada sem dimensões e falha required; `'{}'` em dimensão array é tipo inválido; `[]` aceito serializa como `'{}'`, não null. Guardar mensagens estáticas em `TenancyError`, sem valores. Erros de lifecycle existentes `TENANT_TRANSACTION_*`/`TENANT_SCOPE_CLOSED`/`TENANT_SESSION_CONTEXT_PRESENT` continuam compartilhados, nomes históricos sem tenant fictício. Adapter legado preserva códigos TENANT e propagação original de rejeição do authorizer; não serializar/logar causas arbitrárias. Common lease continua conservando primário/secundários reais, não os sanitizar/substituir.

## 4. Engine único e Nest

Extrair captura contextual/codec em `context/config.ts` e `context/values.ts`; `context/context-scope.ts` contém o único ALS/authorization frame genérico. `tenant-scope.ts` vira adapter fino desse frame com a validação/metadata legadas. Engine privado em executor recebe scope/metadata e plano SQL capturado; factory legado e contextual somente fornecem adapters. Nada duplica acquire/observer/lease/manager.

Generalizar `ManagedTransaction`, `ManagedTransactionControl`, `ManagedTransactionRunner`, `createManagedTransaction` para `<TDb,TMetadata extends object = Readonly<TenantMetadata>>`. Metadata é a mesma referência frozen em root/descendentes. Conservar union `TransactionCommand` e nome privado `set-tenant` por compatibilidade dos seams/testes011: significa **apply captured context**, sem campo tenant no comando. `preflight` percorre todas keys; `set-tenant` percorre somente valores presentes. Assim manager e testes antigos mantêm ordem BEGIN/preflight/set-tenant/work; não há segundo runner nem renomeação em cascata.

No command port, ordem determinística é lexicográfica dos nomes lógicos capturados. Preflight faz consultas parametrizadas individuais com o SELECT/alias `tenant_context` existente, **todas** antes do primeiro setter. `NULLIF(current_setting($1,true),'')` aceita null/placeholder vazio legado; whitespace, `'{}'` ou outro residual significativo negam, inclusive key não usada no perfil. Omissões ficam ausentes/vazias, não recebem default/candidato/valor persistente. Caracterizar isso em PG real, não limpar resíduos com RESET.

Setters usam `SELECT pg_catalog.set_config($1,$2,true) AS tenant_context`, mesmo client/transação. Serializador uuid[] só produz `{` + UUIDs validados unidos por `,` + `}`; nenhum elemento arbitrário, escaping genérico PG ou interpolação SQL. Conferir command SELECT, exatamente uma linha/campo e valor retornado idêntico; conferir preflight analogamente. Falha no segundo/último setter implica rollback, descarte segundo health/lifecycle atual e zero callback. Uma key omitida preexistente também barra todo setup.

Não alterar `lease.ts`, observer/release handoff, drain/stack/serial savepoints, erro falsy/agregação única ou incerteza de COMMIT. Não adquirir segundo client, usar pool.query, chamar Drizzle.transaction ou fornecer SQL de configuração público. Nested só recebe callback, nunca novo access/opções/perfil. Handles retidos e SQL hostil continuam fora da garantia; namespace/pool dedicado e queries aguardadas são obrigação do consumidor. Snapshot não prova revogação após await/acquire (TOCTOU).

Nest: `TenancyModule.forContext<R,D,P>(options: ContextDatabaseOptions<R,D,P>): DynamicModule`; `forContextAsync<R,D,P,TDependencies extends unknown[]>(options: AsyncContextTenancyOptions<R,D,P,TDependencies>): DynamicModule`. O tipo async replica imports/inject/NoInfer/useFactory e `useClass?:never; useExisting?:never` legados, retornando options contextuais ou Promise. Captura reutiliza config comum, nunca ignora dimensões novas. Registrar `CONTEXT_DATABASE` em `tokens.ts`; token legado só é exportado no modo legado, contextual só no novo. Mesmo RegistrationRegistry veta duplicação/mistura sync/async/legacy/context e preserva bootstrap/close; Pool.end nunca é chamado pelo módulo.

Anotação DI compilável, sem supor token nominal ou apagar generics:

```ts
type Db = ContextDatabase<typeof relations, typeof context.dimensions, typeof context.profiles>;
const token: InjectionToken<Db> = CONTEXT_DATABASE;
const provider: FactoryProvider<{ readonly db: Db }> = {
  provide: 'CONTEXT_SERVICE', inject: [token], useFactory: (db: Db) => ({ db }),
};
// Async: parâmetros da factory e retorno ContextDatabaseOptions<R,D,P> anotados.
```

HTTP não ganha transação/middleware/auth automático; app autentica antes, fixa perfil por handler e usa authorizer. Testar DI sync/async, imports/inject e lifecycle negativo nos dois modos, mistura recusada e root core-only sem Nest.

## 5. InventoryV2 e saída

Manter `inventory.ts`/`parseInventoryJson` V1 intactos. Novo `inventory-v2.ts` exporta `parseInventoryV2Json` e `parseInventoryDocumentJson`; este despacha por version explícita, nunca tenta formatos até algum passar. Preservar scanner anti-duplicatas (inclusive aliases escapados), campos exatos, Unicode/physical identifiers até63 bytes e read bounded/cleanup do CLI. V2 usa estes **campos exatos e obrigatórios**:

| Nó | Campos e domínio |
| --- | --- |
| Root | `version:2, dimensions, runtimeRole, schemas, emptyIntent, tables` |
| dimensions | mapa lógico -> `{settingKey,type}` com mesmos tipos/nomes/budgets contextuais |
| shared table | `schema,name,scope:'shared',justification` (sem bindings/policy) |
| protected table | `schema,name,scope:'protected',bindings,forceRls,policy` |
| bindings | mapa de1–16 nomes lógicos -> `{dimension,column,columnType,requireNotNull}` |
| policy | `{profile:'pg18-context-v2',command:'all',mode:'permissive',roles:[runtimeRole],using,withCheck}` |
| Folha | `{op:'eq',binding}` ou `{op:'memberOf',binding}` |
| Conjunção | `{op:'allOf',terms:[folha,folha,...]}` de2–16 folhas, sem allOf nested |

Binding.dimension referencia dimensions; column é identificador físico, columnType `text|uuid`; eq exige mesmo tipo escalar da dimensão; memberOf exige dimensão uuid[] e coluna uuid. Nenhum SQL/callback/cast string arbitrário. Nomes de binding seguem gramática lógica; colunas e dimensões duplicadas por tabela são rejeitadas. Cada binding ocorre **exatamente uma vez em cada cláusula**, folha ou allOf; usar arrays ordenadas, sem sort/álgebra booleana. `forceRls`/`requireNotNull` são bool explícitos; não mudar significado quando false. Schemas/tables/emptyIntent seguem V1; root V2 não aceita settingKey/tenantIdType globais. Dimensão global não usada em alguma tabela pode existir; binding sem referência/predicado válido não pode.

Uma policy ALL permissive para a única runtimeRole é o único formato suportado agora; roles/command/mode distintos não são adivinhados. RLS/FORCE, tipos/NOT NULL, ownership, memberships, grants CRUD/TRUNCATE, shared e tabelas não classificadas preservam checks013. Policies extras não somem nem são colapsadas. Identidade sem tenant é protected com binding subject/coluna user_id; nunca reclassificar shared para emitir sucesso.

`InventoryDocument = InventoryV1 | InventoryV2`; runDoctor aceita ambos por overload e discriminação de version, compartilhando sessão/checks comuns. `catalogPolicies` ganha overload contextual com bindings/predicados/identidades tipados, preservando chamada V1. Não afrouxar o gate antigo para aproveitar contexto ausente.

Relatório V1 segue schemaVersion1 e bytes/enum antigos. `CliReportInput.reportVersion?:1|2` é interno (default1); V2 válido usa2 e check `inventory-v2`, mesma estrutura/códigos/privacidade, sem dados dos bindings. Validar inventory-v2 somente na versão2. Erro anterior a um inventário válido continua schema1. Exits0/1/2/3/4/5 e precedências013 preservados: finding > unsupported > inconclusive no diagnóstico; falha de cleanup impede sucesso e cancelamento mantém seu caminho existente. Inventory-only conformant não é reconhecimento de policy; limitações explícitas permanecem.

Coerência é verificada em teste/exemplo por helper **privado** `assertContextInventoryCoherence(definition, inventory, tableProfiles)`: comparar GUC/tipo por nome e exigir que todas as dimensões consumidas nos bindings pertençam a required do perfil da tabela/operação mapeado estaticamente pela aplicação (logo também a allowed); arrays consumidas exigem empty deny. Dimensões extras permitidas pelo perfil não viram automaticamente predicados. Teste negativo para key/type/profile incompatível e binding dependente opcional; usar accounts_subject onde a policy consome sujeito. Não importar TS no CLI, selecionar perfil a partir do JSON ou tratar esse check de intenção como prova de runtime/authorizer.

## 6. Doctor: capacidades observadas, não SQL universal

Identidade por lane é exata: PG18.6/version/build/arquitetura/encoding/max_identifier_length/locale/ctype/collation e built-ins/operadores/tipos/casts usados. Registry fechado em `policy-identities.ts`, compartilhado pelos perfis, conserva Alpine observado013. Debian18.6/gnu só entra com **identidade realmente coletada**, duas sessões independentes e QA; não derivar identidade de texto do usuário nem wildcard de distro/arquitetura. Cada arquitetura/build diferente continua unsupported até sua própria lane.

F1 conserva profile `pg18-rls-v1` e acrescenta capturas organization_id text/uuid com keys efetivamente testadas; não transforma tenantColumn declarado em prova. Lacuna principal-only no V1 é informada até F3, sem esconder universo. F3 `pg18-context-v2` reconhece três folhas tipadas (`eq text`, `eq uuid`, `memberOf uuid[]`) e allOf ordenado de2/3 folhas dessas espécies. Gramática de2/3 gera9+27 assinaturas de tipos; capturá-las em lote nas mesmas duas sessões/lane, não39 containers/probes. allOf4–16 é válido no parser, porém explicitamente unsupported pelo matcher inicial.

SQL-fonte canônico a capturar, **não expected deparse já observado**: eq usa `column = NULLIF(pg_catalog.current_setting('key',true),'')` com `::uuid` somente para uuid; memberOf usa `column = ANY(NULLIF(pg_catalog.current_setting('key',true),'')::uuid[])`; allOf usa conjunção dessas folhas na ordem declarada, sem OR/funções/subqueries extras. Capturas congelam bytes reais de USING/WITH CHECK, builtin identities e **multiconjunto real** pg_depend por assinatura/lane; nunca copiar a contagem3 da igualdade para ANY/allOf ou inventar dependências de built-ins pinados ausentes no pg_depend.

`policy-template.ts` rende somente slots de templates capturados; `context-policy-profile.ts` faz comparação de bytes após eligibility. Slots: GUC já validado, literal SQL escapado separadamente; identificador físico somente uma das classes provadas: bare `[a-z][a-z0-9_]*_id` ou `ctx_[a-z0-9_]+`, ou nome ASCII iniciado em uppercase contendo letras/dígitos/espaço/underscore/aspas duplas (até63 bytes), que exige quoting/duplicação de aspas. Na captura confirmar contra keywords PG18 que as classes bare não intersectam keywords e provar quoting/metacaracteres. Identificadores válidos fora dessas classes são unsupported, não aceitos por regex de equivalência. Nomes lógicos/GUCs configuráveis não exigem whitelist por domínio: os slots e gramáticas são parametrizados; novas classes de deparse exigem evidência, não uma lista infinita de nomes.

Não normalizar casts/parênteses/whitespace, trocar ordem de AND ou reconhecer SQL com regex. Testes do renderer usam goldens independentes dele: identificadores distintos, uppercase/aspas, nomes próximos de keywords, keys diferentes e sintaxe adversarial. Expected do matcher vem da captura **owned**, não da expressão do banco-alvo nem do inventário; fixture captura não importa renderer/matcher do produto.

Eligibility antes de qualquer pg_get_expr: contexto completo, relação/attnums/tipos/collations/builtins conhecidos, shape/role/command/permissive/clauses da policy e multiconjunto de dependências instanciado com OIDs/attnums da tabela real. Verificar todos os bindings e rejeitar função/operador/type/cast/collation custom ou shadow; identidades de input/output/typelem de uuid[] e funções de deparse necessárias entram na coleta fechada. Só depois consultar pg_get_expr para OIDs bound na mesma sessão READ ONLY/repeatable read/search_path pg_catalog. Metadata ausente -> inconclusive; identidade/desconhecida -> unsupported; drift comprovado -> finding. Não executar policy, função custom, consulta de negócio ou probe no doctor. Negativos de metadata devem demonstrar **zero chamadas de deparse**, não apenas status final.

## 7. Fixtures e pré-requisitos de entrega

Helper atual `PostgresFixture` fixa Alpine IMAGE/IMAGE_ID, setupRls seis tabelas e oracle18/20; não suporta Debian/contexto por configuração arbitrária. Extensão mínima: registry privado `fixture-environments.ts` com seletores fechados `alpine186|debian186` e tags/digests/data-directory observados; ausência de pin Debian é BLOCKED, nunca placeholder executável. Default antigo permanece. Não aceitar image/DSN/SQL/PoolConfig fornecidos pelo chamador.

Adicionar métodos fechados `setupContext()`, `oracleContext(stage)`, `configureContextDoctorCase(caseId)`, `captureContextCatalog()`; nenhum query/admin client público. SetupRls/setupContext são exclusivos e setup/case são consumidos uma vez antes de awaits relevantes. Verificar ownership antes de DDL/captura/cleanup. Context case IDs vêm de registry constante, SQL de arquivos próprios, substituições apenas run hex/segredos gerados, não objetos mutáveis de evidence. Captura metadata é allowlist fixa, sem argumento SQL. ABI testa reentry/duplo setup, case inválido, target/troca de ownership, overrides indevidos e modos antigos.

`context-fixture.ts` constrói pool runtime a partir de endpoint owned e oferece só lane `serial` (max1) ou `parallel` (max3); role verification própria, sem enfraquecer verifyRuntimeRole antigo. Fixtures incluem organização text/uuid com A/B, identidade sem coluna tenant, organização+accounts+subject e pais/filhos/FK compostas. Oracle independente contém seed esperado fechado e alterações esperadas por stage, nunca consulta actual para gerar expected. Contraprovas alteram linha/policy owned e restauram em finally; confirmação de ausência/vazio é negação de leitura/escrita (SELECT pode retornar0, não precisa throw).

Reuse saudável: PID antes/dentro/depois idêntico max1, A->B->principal-only->opcional omitida, contexto limpo fora. Lane separada em client runtime explicitamente adquirido faz BEGIN/LOCAL/ROLLBACK e lê todas keys no **mesmo PID**; isso prova LOCAL sem mudar política atual de descarte do executor. Outra lane provoca erro/discard e comprova PID replacement. Não chamar replacement de prova de limpeza por rollback. Concorrência max3 usa barreira causal e datasets/dimensões independentes.

017 reconcilia wrappers/receipts/fixtures014 locais, especialmente enums de exports/core-only, metadata readonly, protocolos/fatos por caso e CLI schema2. Não assumir que baseline014 já executa, que annotations de Db restauram tipos perdidos ou que receipt antigo autoriza novo tgz. Corrigir somente findings locais demonstrados; não reescrever runners amplamente por este desenho. G5 bloqueado impede runtime instalado. Mesmo tgz/digest em core-only, Nest, DI/HTTP/SQL/CLI/exemplo, F1 e F3; nenhum publish.

### Coleta preparatória independente, antes do freeze de produto

Não há ciclo circular “implementar expected antes de observar”. T primeiro entrega somente helper/ABI e `context-capture.integration.ts`, sem imports das APIs contextuais ainda inexistentes. QA executa **uma coleta data**, após freeze desses arquivos, com duas sessões por lane e cleanup; não é gate integrado nem aprovação de produto. Com receipt test fresco, comandos na raiz: `node packages/tenancy/scripts/compile-checked.mjs test` e `node packages/tenancy/scripts/run-tests.mjs context-capture`. Mudança mínima justificada em run-tests: adicionar exclusivamente a entrada fechada `context-capture: context-capture.integration.js`; sem argumentos SQL/target/env genéricos, alteração de supervisor ou pipeline009. Se a preparação014 local impedir emissão, corrigir o finding antes, não executar sem admissão.

Coletor não importa renderer/matcher. Captura duas conexões distintas, IDs de sessão/backend, imagem/build/locale, consultas metadata allowlisted, resultados deparse/deps/builtins e SHA-256 de bytes de fixture/captura. O oracle de dados é predefinido separadamente. T registra `doctor-context-captures.json` somente a partir da coleta real; D incorpora constantes/gramáticas observadas no produto, sem carregar esse JSON externo como autoridade em runtime. Depois R/D/I entregam freeze combinado e QA executa os gates finais **uma vez**; a execução anterior é coleta com motivo novo, não QA repetido ou PASS transferido. Alterações após esse freeze exigem finding/mudança registrada. Não criar um ambiente/container por assinatura.

## 8. Ownership exato e ordem

Paths abaixo são relativos a `packages/tenancy/`, exceto os explicitamente iniciados por docs/, fixtures/, examples/ ou README. `E` edita existente, `N` cria. Um writer por path; coordenador transcreve listas às stories/despachos, não é autorização desta autoria para editar código. Test owner pode atuar nas três stories sem concorrer na autoria source.

| Owner | Arquivos exatos |
| --- | --- |
| **R /015 runtime e Nest** | E `src/contracts.ts`, `src/errors.ts`, `src/index.ts`, `src/context/tenant-scope.ts`, `src/drizzle/contracts.ts`, `src/drizzle/executor.ts`, `src/drizzle/transaction.ts`, `src/drizzle/index.ts`, `src/nest/contracts.ts`, `src/nest/module.ts`, `src/nest/tokens.ts`, `src/nest/index.ts`; N `src/context/config.ts`, `src/context/values.ts`, `src/context/context-scope.ts` |
| **D /016 doctor** | E `src/cli/catalog.ts`, `src/cli/policy-profile.ts`, `src/cli/doctor.ts`, `src/cli/output.ts`, `src/cli/index.ts`; N `src/cli/inventory-v2.ts`, `src/cli/policy-identities.ts`, `src/cli/policy-template.ts`, `src/cli/context-policy-profile.ts` |
| **T /test, fixtures015/016** | E `tests/contracts.types.ts`, `tests/executor-contract.types.ts`, `tests/executor-implementation.types.ts`, `tests/tenant-scope.test.ts`, `tests/sql-executor.test.ts`, `tests/transaction.test.ts`, `tests/sql-executor.integration.ts`, `tests/nest-contract.types.ts`, `tests/nest-module.test.ts`, `tests/nest-http.integration.ts`, `tests/support/nest-http-app.ts`, `tests/doctor-profile.test.ts`, `tests/doctor-deparse.test.ts`, `tests/cli-contract.test.ts`, `tests/doctor.integration.ts`, `tests/support/postgres-harness.ts`, `tests/postgres-harness.test.ts`, `scripts/run-tests.mjs` (somente entrada da lane fechada); N `tests/context-runtime.test.ts`, `tests/context-contract.types.ts`, `tests/inventory-v2.test.ts`, `tests/context-doctor.test.ts`, `tests/context-capture.integration.ts`, `tests/support/context-fixture.ts`, `tests/support/context-fixture-cases.ts`, `tests/support/context-test-schema.ts`, `tests/support/fixture-environments.ts`, `tests/fixtures/rls-context.sql`, `tests/fixtures/doctor-context.sql`, `tests/fixtures/doctor-context-inventory.json`, `tests/fixtures/doctor-context-captures.json` |
| **I /017 integração/distribuição** | E `scripts/run-consumer.mjs`, `scripts/run-example.mjs`, `tests/support/installed-consumer.ts`, `tests/package-content.test.ts`, `tests/installed-consumer.integration.ts`, `fixtures/consumers/core-only/src/main.ts`, `fixtures/consumers/nest-esm/src/main.ts`, `fixtures/consumers/nest-esm/src/contracts.types.ts`, `examples/nest-http/src/main.ts`, `examples/nest-http/README.md`, `README.md`, `docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`, `docs/planning/cli-contract.md`, `docs/testing/verification-corpus.json` |

Os paths fixtures/consumers, examples/, README/docs da linha I são da raiz, **não** packages/tenancy. Capturas JSON novas são slots de evidência inicialmente sem suporte, só preenchidas por observação real do QA, nunca dados fabricados pelo Dev. Não alterar capturas013. Source/tests novos descobertos automaticamente pelos compiladores existentes; usar entrypoints sql/http/doctor atuais e a lane de coleta fechada, sem runner genérico novo. `src/drizzle/lease.ts`, `src/cli/inventory.ts`, argv/main/cleanup, faults011, sql-test-schema legado, SQL010/013 e pipeline009 são read-only; a única exceção em run-tests é a entrada descrita. Manifest/lock/tsconfig não têm mudança estrutural necessária prevista; eventual finding de export/metadata/runner exige delta exato de ownership do coordenador antes de escrita, sem pins/deps novos.

Ordem: PO valida desenho/ACs -> T congela helper/coletor -> QA coleta data -> D incorpora capturas; R pode avançar em paralelo -> T completa testes015/016 e I adapta consumidor/docs -> fan-in/freeze/hashes -> QA independente executa uma rodada combinada. D não espera runtime terminar para autorar V2; Debian desconhecido bloqueia sua aprovação, não o contrato escalar. I não depende da conclusão014 na origem. Coordenador é único writer de stories/status/registro; relatórios/receipts de QA recebem paths no despacho, preservando evidências históricas.

## 9. Matriz test-first e gates futuros

| Frente | Positivos / negativos obrigatórios |
| --- | --- |
| Bootstrap/tipos | cada limite/limite+1; duplicates/unknown keys/own undefined/accessor/prototypes/symbols/holes; mutation durante await; required/allowed/empty; literals de perfil, arrays readonly, resultado e SELECT/RETURNING/raw/prepared/relations negativos sem any |
| Autoridade | principal/candidate spoofing, authorizer canonical diferente do candidate, null/reject/getter/mismatch profile, downgrade pedido pelo cliente; principal-only real; memberships cross-org recusadas no authorizer da fixture |
| Ausência/vazio | missing/null/undefined/string vazia/[]/'{}'; empty deny antes de acquire; empty allow em operação independente; perfil dependente continua negado, inclusive outra operação no mesmo pool |
| Setup/lifecycle | residual em cada key inclusive omitida/fora do perfil; todos preflights antes de setters; segundo/último setter reject/ACK errado; zero callback; nesting mesmo snapshot; root/nested rollback/recovery, primário+rollback+client+release, release-once, reentry/closed/COMMIT incerto |
| PostgreSQL real | A/B organização/sujeito/conta, CRUD/upsert/coluna protegida, raw/prepared/relations no mesmo tx; FK/unique explícitas; max1 mesmo PID saudável e lane LOCAL rollback; discard distinto; concorrência causal sem herança |
| Doctor | duas sessões/lane, eq text/uuid + ANY + assinaturas allOf, escaping slots, V1 bytes intactos/V2 schema2; guards com zero deparse; missing metadata/build/shadows/casts/collations/deps/OR/subquery/extra permissive/roles/grants/TRUNCATE; nenhum negativo conformant |
| Instalado | tgz único fresco/imports públicos/exports/root-only; G5 positivos e negativos; DI sync/async/mistura/shutdown; HTTP autenticado, perfis/canonical/vazio/spoof; SQL/CLI bin/exemplo do mesmo digest, nenhum source alias |
| Privacidade/cleanup | canários principal/valores/arrays/SQL/DSN em erros/logs/tgz; listeners/client/Pool/HTTP/filhos fechados; container/network/sandbox owned ausentes na mesma execução, cleanup incerto impede completed |

QA executa uma vez no freeze combinado: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:sql`, `npm run test:http`, `npm run test:doctor`, `npm run test:consumer`, `npm run test:example`. Scripts SQL/HTTP/doctor atuais podem recompilar internamente; isso é etapa do wrapper, não uma nova rodada de QA por story. Usar receipts frescos/pipeline ADR0006/0007 e lease serial existente; `test:example -- --artifact <tgz>` reutiliza artefato autorizado pelo consumer. Não repetir comandos comuns manualmente por frente. Evidência focal doctor pg-only usa grafo já estabelecido013 com tsc nativo0, sem estreitar o grafo integrado.

G3 integrado mantém nativo1/exatas7; jamais escrever tsc PASS. Novos diagnósticos bloqueiam; G4/G5 zero waiver e flags/pins intactos. Ambiente indisponível é BLOCKED, não skip verde. Nova rodada só por finding/mudança relevante; falha de coleta corrige análise com logs existentes quando suficientes. Registrar comandos/ambiente/digests/casos/saídas/cleanup, não counts sem causalidade.

**Decisões estruturais pendentes: nenhuma para autoria. Observações obrigatórias pendentes:** build/pin/locale Debian reais, deparse/deps/builtins das novas gramáticas, compatibilidade/tipos integrados e instalados, resultados/cleanup de todas as lanes. Nenhuma dessas observações está aprovada por este documento. Uma execução Architect, somente estes dois documentos; memória consultada sim (reuso detalhado no ADR), zero gates/subagentes/recursos. Parada atingida: contrato congelado para PO/implementação, sem auto-QA.
