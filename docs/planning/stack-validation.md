# Etapa 2 — validação técnica da stack e do consumidor TypeScript

Data: **04/11/2026 UTC**. Investigação delegada pelo @architect; **sem implementação da biblioteca**. Nomes e assinatura abaixo são propostas, não API aprovada.

## Conclusão

**A investigação está concluída; o gate G3 de compatibilidade estrita está bloqueado.** NestJS `12.3.3` passou nos probes delimitados de compilação e bootstrap. Drizzle ORM `0.45.4` com `pg@8.23.1`, sem Postgres.js, **não compila com `strict:true` e `skipLibCheck:false`**, nem no TypeScript `7.0.2` nem no `6.0.3`. Até o import público mínimo do adapter reproduz **70 diagnósticos upstream**.

Separar drivers elimina a falha específica `TransactionSql`/`Sql` de P8, mas **não** elimina declarações cross-dialect nem inconsistências nas próprias declarações PostgreSQL. Não foi demonstrado um contorno aceitável dentro das restrições. Isso impede declarar suporte/compatibilidade ou aprovar distribuição, **não impede concluir o documento de planejamento** com o blocker explícito.

Recomendação ao @architect: manter **`pg` como único candidato inicial**, **ESM-only** como direção de distribuição e a API transacional explícita em avaliação. Não instalar outros bancos, retroceder Drizzle, adotar RC ou relaxar a checagem como correção.

## 1. Ambiente, aquisição e preservação

- Sandbox novo: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/stack-20261104-YqgNnS`.
- Todos os processos de validação foram iniciados por `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; observado `v26.13.0`, `darwin`, `arm64`, npm `11.20.0`. TS7 utiliza seu binário opcional de plataforma; não foi confundido com o compilador JS TS6.
- Janela dos comandos S01–S34: `2026-11-04T15:20:18.561Z`–`2026-11-04T15:30:21.360Z`. Consultas finais de dist-tags têm seu UTC próprio em `stack-dist-tags.json`.
- npm recebeu ambiente explicitamente permitido, `HOME`/`TMPDIR` no sandbox, cache local e **dois arquivos vazios distintos**: `empty-user-config` e `empty-global-config`. Paths foram passados por `npm_config_userconfig` e `npm_config_globalconfig`; não se utilizou `/dev/null` para ambos. Sem herdar variáveis npm, tokens ou configurações pessoais.
- Install com `--engine-strict --ignore-scripts --no-audit --no-fund`, exit **0**, 126 pacotes. **Limite:** lifecycle scripts não executados; não é auditoria de vulnerabilidades, licenças, assinaturas ou supply chain. O sucesso de engines não equivale a suíte de compatibilidade.
- Nenhum `.env`, `.npmrc` de usuário ou credencial foi lido. Nenhum DB foi acessado. `Pool` foi construído e encerrado com `totalCount:0`, sem `connect()`/query. Nenhum `listen()` foi chamado.
- Nenhuma dependência do alvo foi instalada/alterada. Somente este relatório e `docs/planning/evidence/stack-*` são artefatos desta delegação. Fontes/configs foram editadas com patch no sandbox; logs, snapshots e índices são saídas geradas da instrumentação.
- O alvo não contém `.git` (`git status --short`: exit 128), README raiz ou `package.json` raiz. Não se executaram quality gates do website como substitutos dos da biblioteca. `AGENTS.md`, Constitution, arquitetura e P8 foram lidos; `RTK.md` no caminho herdado não existe.

### Evidências duráveis

Todos os links abaixo são relativos a este relatório:

- [Comandos integrais](evidence/stack-commands.log): JSONL, cada entrada com UTC inicial/final, cwd, runtime absoluto, argv exato, ambiente permitido, exit, stdout e stderr **sem filtrar diagnósticos**.
- [Índice de comandos](evidence/stack-command-index.json): comandos shell reproduzíveis, resultados, contagens e separação diagnóstica de erros da fixture/upstream. Separar erros **não** transforma compilação falha em sucesso.
- [Registry latest](evidence/stack-registry.json) e [dist-tags](evidence/stack-dist-tags.json): URL, UTC, versão, formatos, engines, dependencies, peers, optional peers, exports e integridade informada pelo npm. Integridade não foi verificada independentemente nesta delegação.
- [Fixtures/configs/lock/scripts em JSON](evidence/stack-fixtures.json) e [texto](evidence/stack-fixtures.txt): conteúdo completo e SHA-256 de cada arquivo; arquivos temporários não são implementação no alvo.
- [Diagnósticos TS6](evidence/stack-diagnostics.json) e [assinatura candidata](evidence/stack-diagnostics-candidate.json): saída estruturada da API do compilador, incluindo **todos** os 70 diagnósticos.
- [Artefatos upstream](evidence/stack-upstream-artifacts.json): manifests instalados, declarações, trechos JS completos selecionados e caminhos de import resolvidos. Foram lidos os contratos relevantes; o snapshot não significa auditoria integral de todos os arquivos.

## 2. Versões concretas reconfirmadas

Consultas `GET https://registry.npmjs.org/<nome-encoded>/latest` entre `15:20:18Z` e `15:20:19Z`, com dist-tags reconferidos após os probes. Os números `latest` abaixo não têm sufixo prerelease. Nenhuma linha RC/beta foi instalada.

| Pacote | `latest` observado | Instalado neste probe |
| --- | --- | --- |
| `@nestjs/common`, `@nestjs/core`, `@nestjs/testing`, `@nestjs/platform-express` | `12.3.3` em todos | Sim, mesmos majors/versões |
| `drizzle-orm` | `0.45.4` | Sim |
| `drizzle-kit` | `0.31.11` | **Não**; tooling fora da necessidade do teste consumidor |
| `pg`, `@types/pg` | `8.23.1` em ambos | Sim |
| `typescript` | `7.0.2` | Sim |
| Segundo compilador: `typescript` | `6.0.3` concreto, **não latest** | Alias isolado `ts6@npm:typescript@6.0.3` |
| `@types/node` | `26.6.6` | Sim |
| `@types/express` | `5.0.6` | Sim, para checar a superfície Express de Nest |
| `reflect-metadata` | `0.2.2` | Sim |
| `rxjs` | `7.8.2` | Sim |

`core` declara Node `>=20`, `pg` `>=16.0.0`, TS7 `>=16.20.0`; Node 26 satisfaz esses ranges. Drizzle não declara engine Node. Manifests integrais relevantes estão preservados; ausência de engine não vira promessa de teste. `postgres`, `gel`, `mysql2`, Prisma e `@prisma/client` estão ausentes no sandbox.

## 3. Comandos e resultados

O [índice](evidence/stack-command-index.json) é a lista exata executada, não uma receita aproximada. Exemplos centrais, todos no cwd do sandbox:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs install
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S04-ts7-full node_modules/typescript/bin/tsc -p tsconfig.json --noEmit --pretty false
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S05-ts6-full node_modules/ts6/bin/tsc -p tsconfig.json --noEmit --pretty false
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S09-ts7-minimal-driver node_modules/typescript/bin/tsc -p tsconfig.minimal-driver.json --pretty false
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S19-ts6-minimal-driver node_modules/ts6/bin/tsc -p tsconfig.minimal-driver.json --pretty false
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S30-ts7-access node_modules/typescript/bin/tsc -p tsconfig.candidate.json --pretty false
```

`run.mjs` contém e registra o comando real de install: Node absoluto + `npm-cli.js install --save-exact --engine-strict --ignore-scripts --no-audit --no-fund` + todas as versões diretas exatas da seção 2, exceto Kit, mais o alias TS6. O runner não usa `npx` nem compiladores globais. A preservação final foi executada por `node-absoluto preserve.mjs`, no mesmo cwd; código e snapshots desse coletor também estão preservados.

| IDs | Probe | Resultado |
| --- | --- | --- |
| S01/S02/S21/S22 | Ambiente e versões executadas | Node `26.13.0`, npm `11.20.0`, TS `7.0.2`/`6.0.3`; exit 0 |
| S03 | Instalação estrita com configs vazios distintos | exit 0; scripts ignorados |
| S04/S05 | Consumidor pg completo, ESM/NodeNext, TS7/TS6 | **exit 1/2**, respectivamente; 70 diagnósticos em cada; nenhum diagnóstico da fixture |
| S06 | Somente `drizzle-orm/node-postgres`, TS7, `--listFiles` | **exit 1**, mesmos 70; graph cross-dialect registrado |
| S09/S19 | Somente `drizzle-orm/node-postgres/driver`, TS7/TS6 | **exit 1/2**, mesmos 70; subpath público mais estreito não resolve |
| S07/S14 | Nest12 isolado ESM, TS7/TS6, emissão sem ignorar erros | **exit 0** nos dois |
| S11/S25 | JS Nest emitido por TS7/TS6 | **exit 0**: DI com metadata, application context, TestingModule, Express init/close sem listen |
| S10/S15 | Consumidor Nest `.cts`/NodeNext e JS `.cjs` em Node26 | **exit 0**: compilação e context/DI via `require(ESM)` |
| S08/S12/S23 | API do TS6: todas as declarações + análise das fixtures | Coletor exit 0; **compilação analisada continua com 70 erros**, zero na fixture |
| S13/S20/S24 | Etapas anteriores da assinatura candidata, antes do alinhamento `access` | **exit 1/2/1**, mesmos 70 erros upstream, zero erros da fixture ou directives não utilizadas |
| S17/S28 | Controle negativo nativo: remover só `@ts-expect-error` | **76** diagnósticos: 70 upstream + **6 rejeições esperadas**, nos dois compiladores |
| S18/S27/S29 | Controle negativo candidato anterior ao alinhamento `access` | **76** diagnósticos: 70 upstream + **6 rejeições esperadas**, TS7 e TS6 |
| S16 | Import runtime pg/Drizzle e geração de SQL | exit 0; `$1` + parâmetro separado; pool com zero conexões; callback transacional não executado |
| S26 | Identidade ESM/CJS | Nest `Module` tem identidade igual no bridge Node26; Drizzle `NodePgTransaction` tem **identidades diferentes** nos entrypoints `.js` e `.cjs` |
| S30/S31/S32 | **Assinatura final com `access`**, TS7/TS6 e análise integral TS6 | Compilação **exit 1/2**, mesmos 70 erros upstream, zero erros locais ou directives não utilizadas; coletor exit 0, não aprovação |
| S33/S34 | Controle negativo **final com `access`**, TS7/TS6 | **78** diagnósticos: 70 upstream + **8 rejeições esperadas**, incluindo string no lugar de access e ausência de access |

Os snapshots finais dessa rodada das fixtures candidatas correspondem a S30–S34. O refinamento com metadata S35–S40 na seção 5 os sucede como assinatura candidata vigente; comandos e snapshots anteriores permanecem por proveniência, não como contrato atual.

Todos os tsconfigs de validação têm `strict:true`, `skipLibCheck:false`, `NodeNext`, target `ES2022`, tipos Node, decorators legados e `emitDecoratorMetadata`. ESM usa `type:module` + `verbatimModuleSyntax:true`. O probe `.cts` altera somente `verbatimModuleSyntax:false` e o outDir. **Não houve uma execução com `skipLibCheck:true`, `@ts-ignore`, shim ambient, patch de node_modules, `paths` para ocultar tipos ou instalação de drivers fora do escopo.**

## 4. Diagnóstico das falhas P8

### 4.1 Misturar drivers não era a única causa

P8 importava os adapters node-postgres e postgres-js. A combinação Drizzle estável + `postgres@4.0.0` produzia `TS2344: TransactionSql does not satisfy Sql`. Essa falha **não aparece** no sandbox pg-only, onde Postgres.js sequer está instalado. A diferença entre os 71 diagnósticos de P8 após adicionar os tipos Express e os 70 atuais é coerente com a remoção desse diagnóstico específico; não se reexecutou Postgres.js nem se declarou sua transação funcional.

Os `TS7016` de Express de P8 são ausência de `@types/express` no consumidor daquele probe. Aqui `@types/express@5.0.6` está instalado para testar `platform-express`, e Nest isolado passa. Isso não corrige Drizzle nem exige que a futura biblioteca dependa obrigatoriamente de Express.

### 4.2 Imports públicos isolados ainda alcançam outros dialects

Mesmo esta fixture mínima falha, sem importar root, pg-core, schema ou Nest diretamente:

```ts
import { drizzle } from 'drizzle-orm/node-postgres/driver';
export const db = drizzle.mock();
```

Uma rota concreta, resolvida e preservada com linhas:

```text
node-postgres/driver.d.ts:2 -> cache/core/cache.d.ts
cache/core/cache.d.ts:2 -> index.d.ts
index.d.ts:2 -> column-builder.d.ts
column-builder.d.ts:3 -> gel-core/index.d.ts
gel-core/index.d.ts:3 -> columns/index.d.ts
columns/index.d.ts:7 -> date-duration.d.ts:1 -> import type de 'gel'
```

`column-builder.d.ts` também referencia os barrels MySQL/PostgreSQL/SingleStore/SQLite. O grafo contém rotas para `mysql-core/db.d.ts`, `singlestore/session.d.ts` e queries SQLite. **Import type também integra a checagem de declarações.** npm marcar um driver como peer opcional não torna suas referências `.d.ts` opcionais para o compilador.

Os 70 diagnósticos são: `TS2307` ×11, `TS2344` ×18, `TS2416` ×1, `TS2420` ×5, `TS2515` ×33, `TS2559` ×2. São diagnósticos, não 70 causas independentes.

### 4.3 Não é apenas instalar optional peers

Além de `gel`/`mysql2` não resolvidos, existem inconsistências nas declarações: builders com constraints sobre `session`/`config`, membros abstratos ausentes e incompatibilidade `generatedAlwaysAs` em SingleStore. **No próprio PostgreSQL**:

- `pg-core/query-builders/query.d.ts:23`: `PgRelationalQuery` declara `implements SQLWrapper`, mas não declara `getSQL` exigido pela interface. O JS distribuído contém esse método; runtime presente não corrige a declaração consumida.
- `pg-core/roles.d.ts:7`: `PgRole implements PgRoleConfig`, mas a declaração de classe não tem propriedade pública coincidente com a interface de opções, causando `TS2559`.

Não se atribuiu automaticamente tudo a uma única opção de build upstream nem se inventou patch. Instalar bancos não relacionados não demonstraria correção dessas inconsistências e violaria o escopo.

### 4.4 Formato de módulo e compilador

Nest12 distribuído é **ESM**: manifests instalados têm `type:module`, `main:./index.js` e exports sem grafo CJS separado. O consumidor ESM/NodeNext e ambos os bootstraps passaram. CJS/NodeNext também passou no runtime requerido por `require(ESM)` moderno; portanto **ESM-only upstream não significa que todo consumidor CJS falha em Node26**.

Nenhum dos 70 diagnósticos da fixture ESM é erro de incompatibilidade ESM/CJS. Os compiladores `7.0.2` e `6.0.3` reproduzem o conjunto, eliminando a hipótese de ser exclusivamente regressão do TS7. Isso não prova igualdade interna dos compiladores nem avalia todas as versões TypeScript. Não há evidência para recomendar downgrade do compilador como solução.

## 5. Superfície pública, inferência e assinatura candidata

Os imports abaixo existem nos exports do pacote distribuído e foram resolvidos pelo consumidor, sem subpaths privados ou leitura de campos internos para formular a assinatura:

```ts
import type { ExtractTablesWithRelations } from 'drizzle-orm';
import type { NodePgTransaction } from 'drizzle-orm/node-postgres';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';

// PROPOSTA SOMENTE; nenhum executor foi implementado.
export interface TenantAccessRequest {
  readonly tenantId: string; // candidato, não autorização
  readonly principal: unknown;
}

export interface TenantDatabase<TSchema extends Record<string, unknown>> {
  transaction<TResult>(
    access: TenantAccessRequest,
    work: (
      tx: NodePgTransaction<TSchema, ExtractTablesWithRelations<TSchema>>,
      tenant: Readonly<{tenantId:string}>,
    ) => Promise<TResult>,
    options?: PgTransactionConfig,
  ): Promise<TResult>;
}
```

`access` reúne a alegação de tenant e o principal opaco; os nomes dos campos auxiliares são candidatos da fixture. **Um authorizer obrigatório deve validar o acesso do principal ao tenant antes de qualquer acesso ao DB**, incluindo abrir transação. A autenticação pode ocorrer externamente; a aplicação deve fornecer um principal cuja identidade/origem o authorizer possa verificar, não um JWT apenas decodificado ou header confiado por presença. A forma de tipos não demonstra essa ordem nem torna um principal `unknown` confiável; rejeição/ausência de autorização deve impedir transação e callback no futuro executor. Não há executor/authorizer implementado ou teste de autorização runtime neste probe. A interface proposta não expõe setter de contexto nem `run(string)`.

O refinamento aceito pela revisão security acrescenta **o segundo argumento não opcional no tipo do callback**, `tenant: Readonly<{tenantId:string}>`: ele representa o tenant **canônico, após autorização**, e não a alegação original `access.tenantId`. Writes devem usar `tenant.tenantId`. A fixture demonstra um insert tipado em tabela auxiliar com coluna `tenant_id`, usando exclusivamente essa metadata; ela não implementa normalização, authorizer ou executor. `Readonly` rejeita mutation em TypeScript, mas não faz freeze runtime, não prova a origem canônica e não impede o consumidor de ignorar a metadata ou fornecer writes incorretos. TypeScript permite callbacks que ignoram argumentos; a assinatura garante que o segundo argumento não é opcional para o executor, não obriga todo callback a declarar/usá-lo.

`drizzle(...,{schema})` preserva `NodePgDatabase<TSchema>`. A declaração nativa pública `transaction<T>` entrega `NodePgTransaction<TFullSchema, TSchemaRelacional>` e retorna `Promise<T>`. A fixture também deriva o tx por `Parameters<Parameters<Db['transaction']>[0]>[0]` e verifica sua igualdade com a forma explícita acima para o schema concreto.

### O que a fixture demonstra, sem transformar FAIL em PASS

Os 70 erros permanecem exclusivamente nas declarações upstream. Nos arquivos consumidores, TS7/TS6 não reportam erro nas asserções de igualdade, inferência ou `@ts-expect-error` não utilizado. Controles negativos removendo somente essas directives geram os erros esperados. É evidência delimitada de que **a forma candidata retém os tipos observados**, não aprovação do consumidor integral.

- `tx.select(...)`: seleção de colunas e tipos `number`/`string` preservados.
- `tx.query.users.findMany({columns,with:{posts:...}})`: relações e projeções preservadas, sem widening para schema genérico ou `any`.
- `tx.execute<{id:number}>(sql\`...\`)`: mantém `QueryResult<{id:number}>`. **O shape vem da anotação explícita; não se infere/valida o resultado SQL real**, nem o servidor o valida contra TypeScript.
- Callback/result de `transaction`, transação nativa aninhada e execução tipada de prepared statement: tipos preservados nas asserções.
- Rejeições nativas: campo obrigatório ausente, integer com string, tabela inexistente, atribuições erradas em select/relação/raw. Rejeições candidatas: tabela ausente, insert incompleto, tipo de resultado errado, callback síncrono, isolation level inexistente, factory incompatível, string no lugar de access, ausência de access e mutation de `tenant.tenantId`. A chamada positiva usa `db.transaction(access, async (tx, tenant) => ...)` e preserva os mesmos tipos de schema/relações/resultado, incluindo `canonicalTenantId:string` no retorno. A igualdade do tipo da metadata com `Readonly<{tenantId:string}>` também é verificada estaticamente.
- Nenhuma transação da fixture foi executada; mock/Pool sem conexão não demonstra begin, commit, rollback, savepoints, RLS ou lifecycle de prepared statements.

### Revalidação do refinamento security — S35–S40

Execuções em `2026-11-04T15:34:46.558Z`–`2026-11-04T15:34:52.481Z`, no mesmo sandbox e Node absoluto `v26.13.0`, com TS `7.0.2`/`6.0.3`, `strict:true`, `skipLibCheck:false`, sem reinstalar dependências. Os registros S01–S34 foram preservados integralmente; S35–S40 foram **acrescentados** ao log. Os snapshots anteriores não foram sobrescritos: a assinatura/fixtures vigentes deste refinamento estão em [stack-metadata-fixtures.json](evidence/stack-metadata-fixtures.json) e [texto](evidence/stack-metadata-fixtures.txt). Isso sucede a assinatura sem metadata de S30–S34, mantida nas evidências históricas e na seção 3.

| IDs | Verificação em TS7 / TS6 | Diagnósticos em cada compilador |
| --- | --- | --- |
| S35 / S36 | Fixture atual com assertions e directives legítimas | **70 upstream**, **0 locais**, zero `@ts-expect-error` não utilizado; exit **1 / 2** |
| S37 / S38 | Remover **somente** a directive da tentativa de mutation | **71 totais = 70 upstream + 1 local**: `TS2540: Cannot assign to 'tenantId' because it is a read-only property`; exit **1 / 2** |
| S39 / S40 | Remover todas as directives de rejeição candidata | **79 totais = 70 upstream + 9 rejeições locais esperadas**, incluindo mutation; exit **1 / 2** |

Comandos reais, cwd, UTC e contagens estão no [índice cumulativo](evidence/stack-metadata-command-index.json), stdout/stderr integrais no [log preservado](evidence/stack-commands.log), e verificação de preservação no [resultado](evidence/stack-metadata-results.json). O controle exclusivo de metadata usa `tsconfig.metadata-negative.json`; o controle completo usa `tsconfig.metadata-all-negative.json`, ambos estendendo a configuração strict existente. Exemplo executado: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node run.mjs command S37-ts7-metadata-negative node_modules/typescript/bin/tsc -p tsconfig.metadata-negative.json --pretty false`.

**O programa integral continua reprovado; G3 continua bloqueado.** O controle confirma a rejeição estática da mutation e a ausência de regressão local observada na inferência, não uma aprovação da compilação integral ou garantia de canonicalização/autorização runtime. Somente assinatura, fixtures/evidências correspondentes e esta seção foram atualizadas; nenhum executor foi implementado.

### Nest DI: factory e token tipados, sem promessa de generics de decorators

`candidate-consumer.ts` contém `AppDb = TenantDatabase<typeof schema>`, `TENANT_DB: InjectionToken<AppDb>` e factory declarada `() => AppDb`, retornada como `FactoryProvider<AppDb>`. O serviço anota explicitamente o parâmetro `@Inject(TENANT_DB) db: AppDb`. As inferências do retorno do serviço são comparadas às do callback; factory com objeto incompatível é rejeitada no controle negativo.

**Limite importante:** `InjectionToken<T>` aceita `symbol` e não liga nominalmente esse símbolo ao tipo `T`. `FactoryProvider<T>.provide` também não garante essa associação; `inject`/parâmetros da factory não são um contrato genérico seguro automaticamente. `@Inject()` não descobre nem valida `TSchema`. `ModuleRef.get<AppDb>(TENANT_DB)` na fixture usa tipo explícito, não inferência garantida pelo token. O provider/registro real precisará de teste próprio; esta fixture não implementa um módulo/executor de tenancy nem dá segurança runtime ao símbolo.

### Callback nativo: exposição e lifetime

Entregar `NodePgTransaction` expõe deliberadamente `select`, `query`, SQL bruto (`execute` aceita também string), `.transaction()`, `.rollback()` e `.setTransaction()`. Aceitar a assinatura não significa aprovar automaticamente todas essas operações na política do produto.

A fixture `mayEscape()` retorna `{tx,builder}` no resultado do callback e **não recebe diagnóstico local**: não existe revogação estática do tx. Prepared statements, builders, referências e tarefas assíncronas podem escapar. O tipo também não impede SQL confiável de mudar o GUC ou configurar transação. Isso exige decisões explícitas de contrato/lifetime/nesting e testes com PostgreSQL; não pode ser anunciado como sandbox contra código hostil. Não se propôs proxy, monkey-patch ou garantia de revogação inexistente.

## 6. Recomendação concreta de formato

**Proposta ao @architect: distribuir somente ESM**, compilado com NodeNext, imports relativos com extensão `.js`, decorators legados e metadata onde necessários ao Nest. Um grafo runtime e um grafo de declarações por entrypoint; dependências Nest/Drizzle/pg externas, não embutidas no bundle.

Exemplo **meramente documental** de direção para exports, sem criar manifesto do produto:

```json
{
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  }
}
```

Não oferecer um segundo build `require:./dist/index.cjs`, nem duplicar providers, tokens, classes ou estado ALS entre builds ESM/CJS. O desenho import-only explícito evita prometer um contrato CJS; consumidores CJS podem avaliar `import()` em smoke test futuro, sem afirmar suporte agora. Suporte direto a `require` seria decisão separada, usando eventualmente o **mesmo artefato ESM**, não dois grafos.

Há evidência concreta para cautela: S26 carrega os entrypoints públicos de Drizzle por import e require; `NodePgTransaction` tem identidades **diferentes**. Isso demonstra identidade dual upstream, não um bug de tenancy ou falha de toda operação Drizzle. Nest12, ESM-only, mantém a identidade de `Module` no bridge Node26. Evitar o segundo build desta biblioteca reduz o hazard que ela própria criaria; não elimina cópias duplicadas ou uso misto das dependências pelo consumidor.

A proposta precisa futuramente de build/declaration emit, pack, instalação e smoke test do **artefato real**. Não se escolheu bundler ou declarou suporte por essas recomendações.

## 7. Blockers e próximo aceite

| ID | Estado verificável | Consequência / condição de saída |
| --- | --- | --- |
| STACK-B1 / G3 | Drizzle estável pg-only falha estritamente, 70 diagnósticos, TS7/TS6 | **G3 bloqueado; blocker de compatibilidade/distribuição**. Reexecutar fixtures quando houver solução upstream estável ou mudança explicitamente aprovada; exigir exit 0 integral sem mascaramento. Nenhum fix local foi encontrado/proposto como comprovado. |
| STACK-L1 | API candidata retém tipos nas verificações locais, mas programa integral falha | Não chamar a assinatura de compatibilidade aprovada. Revalidar todo o consumidor após B1. |
| STACK-L2 | API nativa expõe raw/nesting/config e permite escape de referências | Planejar política e testar PostgreSQL real, sem promessa de revogação por tipos/ALS. Não é defeito que um type alias possa corrigir. |
| STACK-L3 | Não existe biblioteca empacotada para consumo externo | Suporte final exige biblioteca instalada em consumidor externo, exports/declarations reais e runtime requerido. |
| STACK-L4 | Instalação usou `--ignore-scripts`; nenhum DB/E2E de isolamento | Scripts, integrações PostgreSQL, privilégio efetivo, concorrência, rollback, pooling, cancelamento e RLS continuam não verificados. |

Esses achados **não impedem encerrar o planejamento** com direção ESM/pg e assinatura candidata documentadas. Impedem converter a direção em promessa de suporte ou segurança antes dos respectivos aceites. Não se neutralizou teste, mudou versão estável, instalou DB, implementou executor, publicou pacote, fez push/PR ou alterou `docs/architecture.md`.
