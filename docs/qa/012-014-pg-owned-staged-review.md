# 012 + 014 — QA independente do delta staged pg-owned

**STATIC_NO_NEW_FINDING_SCOPED.** Revisão estática em lote concluída nos sete
targets alterados. Nenhum finding novo acionável nesse recorte. Não é aprovação
de candidato, inferência, compilação, DI, HTTP, DB, pacote ou entrega das stories.

## Inputs admitidos e método

| Origem congelada | SHA-256 do record | Manifest |
| --- | --- | --- |
| `docs/implementation/evidence/012-pg-owned-staged-migration.json` | `2fe5732e8f5acc26999ea5a5129680e82fdd2eebbd447c122098e404dd904a1a` | `b8477d67a87be11bea4d8015c143afedf24e7de983011ebb9e8952a24c09c058` |
| `docs/implementation/evidence/014-pg-owned-consumer-templates.json` | `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e` | `11fa2ca725d7123fb7bc2726d9be598edcdc7c71ea3c93dc65f1c565f2b1d47b` |

Contrato: ADR0008 `5135e5af…846c4d`, desenho011 `92376456…72cf08` e
produção011 manifest `f425510d…f40f3fe`, record `578b0192…681126`.
O record011 contém **metadata `files/afterSha256`, não sourceUtf8**. Foram usados
somente os seis snapshots011 dos novos JSONs: bytes iguais entre ambos os records
e SHA-256 correspondente ao FINAL. Sem leitura de root produção011 ou Test011 WIP,
sem repetir review do executor.

Schemas inspecionados antes de acessar campos. UTF-8/bytes/hashes, ordem/receita
dos manifests, parent sources e os 19 diffs desde ausência foram recalculados em
RAM com Python stdlib/difflib. Os sete diffs de migração coincidem com os archives;
os outros 12 são vazios. Todos os 19 targets continuam ausentes inclusive symlinks,
com ancestrais existentes sem symlink. TMPs dos dois autores continuam ausentes.

Frente `nest-consumer-pg-owned-static-review` observada `dispatched` antes da
revisão. Coordenador é o único writer de registro/story/plano; nenhum desses
arquivos foi editado por esta frente. Skill QA aplicada ao review solicitado,
sem acionar workflows de runtime, autofix ou transição de lifecycle.

## Sete deltas revisados

Linhas abaixo são dos `sourceUtf8` staged, não de arquivos aplicados.

| Target | Linhas / resultado estático |
| --- | --- |
| `packages/tenancy/src/nest/module.ts` | 5–7, 148–168: `TenantDatabase<R>['transaction']` substitui assinatura manual de NodePgTransaction. Arrow não async mantém `assertActive` síncrono antes da delegação; access/work/options são encaminhados sem cast, `Parameters`/`ReturnType` ou erasure explícita. Contextual generic/TResult exigem checker futuro. Restante de registry/config/lifecycle/token byte-preservado. |
| `packages/tenancy/tests/nest-contract.types.ts` | 42–60, 98–105: positivos próprios `TenantTransaction`/`TenantQueryDatabase`; SELECT/RQB/RETURNING/raw/NotAny/Equal/TResult mantidos. Callback negativo usa `({ db: tx })`: os 21 IDs, annotations e statements seguintes permanecem byte-idênticos e na mesma ordem, sem novo expect-error genérico. |
| `packages/tenancy/tests/support/nest-http-app.ts` | 319–382: exatamente sete acessos `tx.db` e um `native.db`. Reverter só essas oito inserções recupera integralmente o helper leaf `a48ff4fc…dc359`, inclusive `Promise.resolve(adapter.close())` em490. Oracles42501/22012/57014, auth/membership, canonização, requests, closed-pool e cleanup não foram alterados. `native` é nome local do contexto peer, não transação ORM fabricada. |
| `fixtures/consumers/nest-esm/src/main.ts` | 130–144: somente três caminhos select/query/insert passam a `tx.db`. AuthGuard/membership DEMO, retorno, writes por metadata canônica, schema, recursos, erros e shutdown byte-preservados. |
| `examples/nest-http/src/main.ts` | 130–144: mesmo delta e corpo completo byte-idêntico ao main do consumer; continuam cópias físicas autossuficientes. |
| `fixtures/consumers/nest-esm/src/contracts.types.ts` | 32–62, 70–123: positivos de contexto/view exatos, NotAny, três membros, child metadata/TResult e rollback `() => never`. Bloco NotAny/Equal original e resultado root intactos. Preservados16 negativos, migrando só o access path em três statements; sete novos específicos, total23 autorados, não checados. |
| `examples/nest-http/README.md` | 57–71, 95–101, 116–118: somente inserções. Explicita query view, savepoint serial próprio, rollback com TenancyError próprio, abort persistente, aliases não revogáveis, ausência de sandbox, COMMIT incerto sem retry/rollback presumido e privacidade das causas. Nenhum runtime claim transferido. |

Os sete novos negativos014 atacam separadamente: `tx.select` legado;
`tx.db.transaction`; `tx.db.$client`; `tx.setTransaction`; atribuição a `tx.db`
readonly; segundo argumento/options no nested; `tx.savepoint` inexistente.
São violações concretas da interface FINAL, não controles positivos indevidamente
marcados como erro. **Não se comprovou diagnóstico, coluna, ausência de TS2578 ou
inferência**: nenhum compiler foi executado. Mapeamento de cada um dos21+16+7
negativos, annotations, statements e linhas está no JSON.

## Reuso delimitado dos 12 targets iguais

- 012: `src/nest/{contracts,tokens,index}.ts`, `tests/nest-module.test.ts` e
  `tests/nest-http.integration.ts`; conferidos contra produção1eee e Test leaf a48.
  Reuso do review estático de produção `eb6ad2c3…24cef` e do review HTTP
  `9ca7aed5…d10f8`, com a correção de tipo/close do leaf preservada.
- 014: três `package.json`, três `tsconfig.json` e main core-only, idênticos ao
  parent14b9395c; reuso do review `3810863a…30edc7` somente nesses bytes e nos blocos
  preservados dos deltas. Nenhum closed finding foi reaberto sem fato novo.

DI29, probe28 e feedback1497e814/native1/exact7 pertencem à API antiga e não são
provas dos novos candidatos. A superfície própria tem somente `db`,
`transaction(work)` e `rollback():never`; query view é Pick nativo explícito.
Ocultar lifecycle no tipo **não remove propriedades runtime, revoga aliases/builders
retidos nem impede SQL hostil**. Parent/child são seriais, não nova API concorrente.

## Execuções, preservação e cleanup

Somente leituras dirigidas e nove invocações `python3 -` de inspeção/hash/diff/
serialização documental: oito exit0 e uma exit1 de instrumentação documental.
A última sela os checks before/after, o JSON e o readback final sobre os mesmos
records, sem repetir o review. Ledger completo com motivos está no JSON.
Não foram criados scripts, parser/compilador, TMP, children de produto, processos
gerenciados, Pool/client/socket, instalação, node_modules ou recurso de runtime.
Resíduos owned: **zero por não alocação**, não por varredura global ou sinalização.

`/Users/satanare/RTK.md`, referenciado pela instrução herdada, não foi encontrado:
limitação de leitura de instruções, não finding de produto. A primeira selagem
escreveu o JSON, mas comparou a estrutura Python contendo opcodes em tuplas com o
readback JSON, que contém listas: `AssertionError` no readback, não divergência de
produto. A conferência dos records existentes confirmou hashes e ausências;
corrigida somente a comparação/metadata da selagem, sem nova revisão ou teste.
Raw e classificação `falha própria` estão no JSON. Sem retrabalho de prompt.
As adaptações de leitores registradas pelos autores não foram promovidas a findings.

Pins preservados por bytes/receitas: Node26.13.0, TS7.0.2, RC.5 exato,
Nest12.3.3, pg/types8.23.1; strict/EOPT:true e skipLibCheck:false. Nome privado,
licença, manifests/lock/configs reais e scripts009 não foram modificados.

## Limites e próxima ação

Stories012/014 continuam **Draft**; `tgzDigest:null`. Apply, instalação, compiler,
emissão, DI/HTTP/DB, pack/consumer e gates não foram executados nem autorizados.
011 Done/QA-B/Ready e dependências próprias permanecem obrigatórias para as fases
seguintes. AC3 integral, sem waiver. G3 exact7/native1 não é TSC PASS;
**G4/G5 sem waiver ou aprovação**. Sem candidato aprovado, suporte ou autoDone.

Coordenador pode incorporar este resultado estático delimitado; qualquer execução
futura exige despacho e pré-requisitos próprios. Nenhuma espera por011, frente extra
ou alteração dos candidatos foi iniciada.

Evidência: [`evidence/012-014-pg-owned-staged-review.json`](evidence/012-014-pg-owned-staged-review.json).

Memória consultada: **sim** — contexto fornecido, FINALs, reviews anteriores e
desenho congelado reutilizados; nenhum MCP midtask ou reinvestigação do spike.
