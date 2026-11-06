# Story 006 — Validação isolada de Drizzle 1.0.0-rc.5

Executor: `@dev`, GPT-6.1 Sol. Data: **04/11/2026 UTC**. Entrega para QA
independente, sem verdict próprio. Exceção autorizada somente para esta RC no sandbox.

## Resultado por superfície

**A RC melhora o diagnóstico, mas não remove o obstáculo de compilação estrita.**
Os três mínimos públicos e os consumidores adaptados ainda terminam com **exit 1,
3 diagnósticos upstream / zero locais**. Não há adoção, suporte ou G3 aprovado.

| Superfície / comando no JSONL | Exit | Upstream | Local | Conclusão |
| --- | ---: | ---: | ---: | --- |
| `R04-install` / `R05-ci` | 0 / 0 | — | — | Instalação normal verificada, 125 pacotes em cada execução |
| `original-root` | 1 | 3 | 0 | Mínimo `drizzle-orm` falha; probe adicional sem equivalente 003 |
| `original-minimal` | 1 | 3 | 0 | Mínimo público `node-postgres` falha |
| `original-driver` | 1 | 3 | 0 | Mínimo público `node-postgres/driver` falha |
| `original-nest` | 0 | 0 | 0 | Compilação Nest isolada verificada, sem bootstrap/HTTP |
| `original-native` | 1 | 3 | 11 | Fonte 003 intacta: quebra de API e efeitos em inferência |
| `original-candidate` | 1 | 3 | 19 | Fonte access + metadata intacta; inclui 3 TS2578, resultado inválido |
| `adapted-v2-native` | 1 | 3 | 0 | Inferência local sem diagnóstico; compilação integral continua falhando |
| `adapted-v2-candidate` | 1 | 3 | 0 | Asserts locais preservados; compilação integral continua falhando |
| `adapted-v2-native-negative` | 1 | 3 | 6 | Seis rejeições locais reais |
| `adapted-v2-metadata-negative` | 1 | 3 | 1 | Mutation readonly rejeitada por TS2540 |
| `adapted-v2-candidate-negative` | 1 | 3 | 9 | Nove rejeições locais reais |
| `original-invalid-import` | 1 | 0 | 1 | Import público inexistente rejeitado por TS2307 local |
| `R32-runtime` | 1 | — | — | Oracle próprio incorreto para `$client`; falha preservada |
| `R34-runtime-v2` | 0 | — | — | Imports e geração de SQL select/insert/relação verificados, sem DB |

As contagens não representam testes da biblioteca. **G3 da estável permanece
BLOCKED**; segurança RLS/G4, G5, consumidor instalado do produto, benchmark e
integração Nest/Drizzle não foram verificados.

## 1. Ambiente e instalação

- Sandbox novo: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/006-rc5-B5Bl5x`.
- Node absoluto: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`.
  `R01-runtime` exige e observa **v26.13.0**, `darwin/arm64`; npm **11.20.0**,
  TypeScript estável **7.0.2**, compilador local distribuído pelo próprio TypeScript.
  Wrapper, resolver, executáveis e hashes estão no snapshot; não houve outro TS.
- Launcher `env -i`; subprocessos usam objeto allowlist literal, sem spread do
  ambiente pessoal. `HOME=.../home`, `TMPDIR=.../tmp`, cache `.../cache`;
  configs npm `.../config/user.npmrc` e `.../config/global.npmrc` vazios, distintos
  e próprios. SHA-256 de ambos:
  `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
- `envSupplied` e `envObserved` são separados. Todas as chaves fornecidas coincidem;
  o observado acrescenta **`__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47`**. Origem e
  impacto não foram demonstrados; nenhuma atribuição de origem ou impacto é feita.
  Não foram fornecidos tokens, proxies, `NODE_OPTIONS`, variáveis DB ou `.env`.
- `R07-npm-config` comprova `engine-strict:true`, `ignore-scripts:false` e os dois
  configs efetivos. Install e ci usaram `--engine-strict --ignore-scripts=false
  --no-audit --no-fund --foreground-scripts`: scripts **habilitados**. Os 125
  manifests instalados não têm preinstall/install/postinstall; não se alega
  execução de lifecycle inexistente. Aviso npm 12.2.1 preservado, sem atualização.
- Manifest antes/depois idêntico, SHA-256
  `9ca9f2e8d7f96704440174cd4d12d3a56c53b0828c49255ad243cd1c2ea1fbf8`.
  Lock após install/ci/final idêntico, SHA-256
  `4bb06da5033d5f2a2f34a038bf40eee779eae97f0a43ef3ec6896a2344faf082`.
  Versões/integridades diretas instaladas conferem com registry e lock. Isso usa a
  validação de integridade normal do npm, não auditoria independente de tarballs.

## 2. Registry e pins

Consultas oficiais: **18:08:10.237Z–18:08:17.309Z**. Cada pacote foi consultado em
`https://registry.npmjs.org/<encodeURIComponent(nome)>`; URLs exatas, UTC, headers,
dist-tags completos, publicação, metadata integral da versão, engines, peers,
opcionais, exports, tarball e integridade estão em
[`006-rc5-registry.json`](evidence/006-rc5-registry.json).

| Pacote | Descoberto / instalado |
| --- | --- |
| `drizzle-orm` | `latest=0.45.4`, **`rc=1.0.0-rc.5`**; instalado somente `1.0.0-rc.5` |
| `@nestjs/common`, `@nestjs/core`, `@nestjs/testing`, `@nestjs/platform-express` | `12.3.3` |
| `pg`, `@types/pg` | `8.23.1` |
| `typescript` | `7.0.2` |
| `@types/node` | `26.6.6` |
| `@types/express` | `5.0.6` |
| `reflect-metadata`, `rxjs` | `0.2.2`, `7.8.2` |

São 12 pins exatos. Todas as seleções não Drizzle são `latest`, sem prerelease,
coincidentes com a maior estável publicada. Nenhuma mudou frente a 003. A estável
Drizzle foi descoberta, **não instalada**. A RC foi publicada no npm em
**2026-10-21T17:59:58.381Z**, integridade
`sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==`.
`rc5` aponta para outra versão com sufixo; esse dist-tag **não foi usado**.
Campos ausentes não são promessa de compatibilidade. Kit e drivers de outros
bancos não foram instalados; nenhuma dependência foi adicionada ao produto.

## 3. Fontes originais, mudança documentada e correções próprias

Antes do install, copiaram-se **20 arquivos** de `003-stack-fixtures.json`: dez
fontes, incluindo candidata final **access + metadata**, e dez configs. Conteúdo,
bytes e hashes declarados/copied foram conferidos. Não se executou instrumentação
histórica. Originais ficam na raiz do sandbox, intactos até a auditoria final.

Todas as compilações: ESM/NodeNext, `strict:true`, `skipLibCheck:false`, `noEmit:true`,
libs completas, tooling local. Os 20 `--showConfig` e 25 compiles `--listFiles`
(incluindo cinco traces) estão integrais. Não houve patch, shim, casts de escape,
supressão nova, exclusão de diagnóstico ou instalação de driver para contornar tipos.

Documentação adquirida em **18:09:43.979Z–18:09:45.894Z**, com HTML/respostas integrais,
URLs finais, UTC e SHA-256 preservados em `documentation[]`:

- [Migração RQB v1→v2](https://orm.drizzle.team/docs/relations-v1-v2): menciona
  explicitamente RC.5, remoção de RQB v1 nos drivers, `defineRelations`, configuração
  `relations` e novas assinaturas públicas de database/session/transaction.
- [Relações](https://orm.drizzle.team/docs/relations),
  [upgrade](https://orm.drizzle.team/docs/upgrade-v1),
  [transactions](https://orm.drizzle.team/docs/transactions) e
  [PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql).
- [Release RC.5](https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5),
  API GitHub da release e fontes `node-postgres/driver.ts` / `session.ts` no tag
  `v1.0.0-rc.5`. Tag/documentação são referências mutáveis: bytes usados estão salvos;
  o manifest npm não forneceu `gitHead`. Não se presume identidade commit/tarball.

Adaptação final em `adapted-v2/`: mantém tabelas, inferências e asserts; substitui
`relations` legado por `defineRelations(schema, ...)`, fornece `{relations}` a
`drizzle.mock`, parametriza `NodePgDatabase`/`NodePgTransaction` pelas relações e
`TenantDatabase<TRelations extends AnyRelations>`. Este último continua somente
contrato compile-only proposto, **não implementação ou API aprovada**. Asserts de
select/insert/relação/raw/prepared/nesting/resultado/metadata/acesso permanecem.
São seis directives nativas e nove candidatas, iguais às originais. Diffs unificados
reais: comandos `diff-0`–`diff-4` (exit 1 significa diferença, não compilação).

Dois erros **próprios** não foram atribuídos ao upstream:

1. `adapted/` inicialmente deixou uma referência genérica antiga em `candidate.d.ts`
   por substituição incompleta. Seus oito diagnósticos locais/TS2578 e controles
   ficam preservados. `adapted-v2/` corrige somente essa referência pública;
   originais e primeira revisão não foram sobrescritos.
2. `R32-runtime` interpretou o sentinel da declaração de `$client` como valor runtime.
   A fonte RC de `drizzle.mock()` passa `{}`; `runtime-v2.mjs` corrige o valor
   esperado do assert, sem removê-lo. Falha, snapshots e diff anteriores preservados.

TS2578 das fontes antigas/adaptação incompleta é **falha**, nunca ignorado. Na
revisão final, positivos e negativos não têm TS2578. As cópias negativas removem
somente as directives respectivas, conferidas byte a byte: inserts sem campos/tipos
válidos, tabela ausente e atribuições de select/relação/raw produzem seis erros;
candidata rejeita tabela/insert/resultado, mutation readonly, callback síncrono,
isolation inválido, factory inválida e access ausente/string, nove erros reais.
Não há lacuna de assert removido para obter verde; ainda não há exit 0 integral.

## 4. Diagnósticos e grafo versus 003

Os três erros finais, todos **TS2307**, são:

- `node_modules/drizzle-orm/singlestore/driver.d.ts:8:47` — `mysql2` ausente;
- `node_modules/drizzle-orm/singlestore/driver.d.ts:9:60` — `mysql2/promise` ausente;
- `node_modules/drizzle-orm/singlestore/session.d.ts:9:79` — `mysql2/promise` ausente.

São reproduzíveis até no import mínimo root, sem candidata ou relações locais.
`mysql2` é peer opcional; o erro é participação transitiva de suas declarações na
checagem pg-only. Não é uma necessidade de instalar outro driver autorizada aqui.

`--traceResolution` comprova, por exemplo:

```text
minimal-root.ts → index.d.ts → column-builder.d.ts
  → singlestore-core/index.d.ts → singlestore-core/db.d.ts
  → singlestore/driver.d.ts → singlestore/session.d.ts
minimal-driver.ts → node-postgres/driver.d.ts → pg-core/async/db.d.ts
  → pg-core/columns/common.d.ts → column-builder.d.ts → mesma cadeia SingleStore
```

Em 003, driver/cache/root/column-builder alcançavam outros dialects, inclusive Gel,
e havia erros estruturais PgRelationalQuery/PgRole. As declarações históricas usadas
estão preservadas como `baselineRelevantArtifacts`. A comparação estruturada de
path/linha/coluna/código/mensagem completa não tem diagnósticos idênticos: **70 antigos
ausentes e 3 novos**, não a alegação aritmética de “67 bugs corrigidos”. Mudanças de
arquivos, generics e organização exigem essa distinção. Grafos antigos normalizados,
novos, deltas e cadeias resolvidas estão no JSON diagnóstico. Não se reexecutou 003.

## 5. Evidência, reprodução e preservação

Os cinco arquivos `evidence/006-rc5-*` contêm registry; snapshots/inputs; JSONL de
comandos; diagnósticos/grafos; preservação. Há **68 registros de subprocessos**, com
executável/argv/cwd/env fornecido/UTC/exit/signal/stdout/stderr integrais. Existem
comandos-pai e filhos, não 68 testes independentes. A aquisição/probes e auditorias
ocorreram de **18:08:10.023Z a 18:16:38.471Z**; validação documental final, se
acrescida, possui UTC próprio. `R38-final-documentary-validation` terminou com exit 0:
hashes/snapshots, asserts/directives preservados, status e documentação conferidos.
Também refinou o comparador dos grafos adaptados para usar os consumidores 003
correspondentes S14/S15, preservando os valores anteriores; nenhum output do tsc
foi alterado. Exit 0 de runner/auditor não substitui exit 1 do tsc.

Snapshots: **81 arquivos de sandbox**, 125 manifests instalados, 411 artefatos
upstream selecionados e hashes de **1.164 inputs dos grafos**. O lock reconstrói a
instalação. `commandIndex`, diffs e `commandGraph` documentam a instrumentação; não
são claim de tracing de cada processo interno do npm/compilador.

Para reproduzir, extrair `files[].content` para **outro sandbox novo**, validar cada
SHA-256, ajustar somente os paths administrativos de sandbox/env, executar install/ci
e argv de compilação explicitamente revisados. Não rodar `initial.mjs` no sandbox
existente: recusa transcript anterior. Instrumentação é desta investigação, não CLI
genérica. Launcher efetivamente usado, no cwd do sandbox, para `initial.mjs`,
`get-docs.mjs`, `second.mjs`, `third.mjs`, `collect.mjs`, `collect-final.mjs`:

```sh
/usr/bin/env -i PATH=/Users/satanare/.nvm/versions/node/v26.13.0/bin:/usr/bin:/bin HOME=/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/006-rc5-B5Bl5x/home TMPDIR=/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/006-rc5-B5Bl5x/tmp LANG=en_US.UTF-8 TZ=UTC /Users/satanare/.nvm/versions/node/v26.13.0/bin/node initial.mjs
```

Hashes antes/depois dos 36 paths protegidos registrados (incluindo ausência
registrada) não mudaram na janela auditada: manifests/locks, src/configs/exports,
fontes003 e ADR usados. Não se escreveu src, manifests/locks, README, ADR, outras
stories, outputs `dist/.test-dist` ou website. Não houve Git, DB/Docker/HTTP de
aplicação, queries, Pool construído/conectado, SQL executado, import do produto,
pack, remotos de escrita, publicação ou agentes adicionais. Rede somente aquisição
npm e documentação pública read-only. RTK e devLoadAlwaysFiles/fallback ausentes;
fontes canônicas solicitadas foram lidas. Memória não trouxe contexto pertinente.

**Fan-in raiz não reutilizado.** Conferidos os 17 hashes declarados e 13 protegidos
de `003-005-wave-fan-in.json`: diverge
`packages/tenancy/tests/verification-corpus.test.ts` (esperado `e19b65e0…`, observado
`b802f73b…`; hashes completos na evidência). Não se atribui origem por suposição.
Os resultados históricos não cobrem essa revisão. Coordenador deve executar gates
serialmente após liberação de QA/remediação; este worker não executou gates/cleanup.

## DoD do executor — não é QA

- [x] Investigação AC1–6, instalações, compiles, negativos, runtime limitado e evidências.
- [x] Ownership, arquivos/checklist/Dev Record e limites conferidos.
- [x] Autocrítica: seleção de tag errada, transitive optional peer e substituição
  incompleta tratados; erros próprios e oracle runtime corrigidos sem apagar histórico.
- [ ] Compilação integral da stack: falha upstream, não promovida a sucesso.
- [ ] Gates raiz vigentes: pendentes do coordenador; fan-in inválido para reuse.
- [ ] QA independente: pendente; CodeRabbit indisponível/sem Git, não declarado limpo.
- [N/A] Unidade/E2E/cobertura, API pública, RLS e suporte de produto não alterados.

Entrega **InReview**. Próxima decisão cabe a QA/arquitetura: a RC reduz diagnósticos,
mas não satisfaz a compilação estrita pg-only exigida, nem autoriza adoção.
