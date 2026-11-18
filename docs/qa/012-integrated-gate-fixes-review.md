# 012 — QA independente das duas correções e nova rodada de gates

**GATE_FIXES_ACCEPTED_SCOPED / GATES_DI_VALIDATED_PENDING_HTTP.**
Os dois findings foram resolvidos no recorte revisado. **530/530 testes**, incluindo
os29 casos Nest/cleanup; lint sem warnings. Receipt fresco009 **retido no root**,
válido para verificação pelo próximo executor. **HTTP não executado.**

## Cronologia e admissão

- QA anterior `c8999ec3145a62bf130b9ba7c5edb8054f9850dd17fc61b2606dc8ce9f3e64d5`
  permanece imutável:529/530, dois findings e receipt revogado. Não foi convertido
  retroativamente em PASS.
- Correções do coordenador, não deste QA:
  `docs/implementation/evidence/012-integrated-gate-fixes.json`, SHA-256
  `459ecc005a285e71f74f2b05b58f3d13d44065c3ea80a4ecf72b2bb584ddc76a`.
  Autor executou zero gates/runtime/install. Transferência estreita de ownership
  da linha da fixture009 registrada na story antes da edição.
- Despacho `nest-integrated-gate-fixes-review` e decisão
  `qa012-after-two-integrated-gate-fixes` informados pelo coordenador antes desta
  QA. **Motivo novo: findings abertos e código novo**, não retry sem mudança.
- Bases UTF-8, hashes before/after, substituição única e unified diff dos dois
  targets foram reconstruídos independentemente e conferidos com os arquivos reais.
- Dos74 inputs anteriores, **somente dois mudaram**,72 iguais. Inventário físico
  **9810 entradas** recalculado com o coletor validado anterior, idêntico.

| Binding | SHA-256 |
| --- | --- |
| Sources74 atuais | `f2129a714721d46fb9206e31b525adf083ede22a77e693673ec7be9845d5ce03` |
| Dependências físicas9810 | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |
| **Freeze combinado** | **`2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4`** |

Freeze igual antes/depois da QA. Fontes de produto,011/013, helpers010, manifest/
lock/exports/pins, negativos e verifiers/classificador/preparer/runner009 intactos.
O QA não escreveu source, story, ledger, plano ou status.

## Disposição dos findings

| Finding | Revisão e evidência nova | Disposição |
| --- | --- | --- |
| **F012-GDI-01**, helper249 | Apenas `Promise.allSettled([...this.active])` → `Promise.allSettled(this.active)`. Set real consumido pelo mesmo await/bounded/loop; tracking/settlement/error boundary preservados. After `7825a36c27a43a814c9ed9f2f5e3d6df90c81312fe38d4160bb48ab254c9b19b`. Lint agora0 warnings/0 errors. | **RESOLVED_SCOPED**, AC6; nenhum waiver de warning. |
| **F012-GDI-02**, fixture23 | Uma cópia recursiva de **fontes reais** `src/nest`, ao lado da cópia de `src/drizzle`. After `94738fb944372a16d67c7fedbaeedd5671d733daa9e0e1bc38fb8b7a7c4ad136`. Manifest/export, checks de completude e todos os corpos/oracles preservados. O teste de regressão antes falho agora `✔`, sem Missing build export. | **RESOLVED_SCOPED**, AC1/6; regressão de integração da fixture, não defeito RLS. |

O teste de regressão concluiu seu corpo original: stale/rename, zero runtime tests,
completude/remoção dos quatro artefatos de build, symlinks/sentinela e cleanup.
O wrapper só publica stdout interno em falha; no sucesso a evidência observável
é seu resultado `✔` e os asserts preservados, não um log interno inventado.
Nenhum artefato fictício, export removido ou verificação afrouxada. **Zero findings novos.**

## Única rodada serial no root

Node absoluto `/workspace/operator/.nvm/versions/node/v26.13.0/bin/node`, npm do mesmo
PATH11.20.0. TS/native7.0.2/typesNode26.6.6, Drizzle **1.0.0-rc.5 exato**, pg/types
8.23.1; Nest common/core/platform-express12.3.3, reflect0.2.2, rxjs7.8.2,
typesExpress5.0.6. Pins/lock/SRI/instalação anteriores reutilizados por igualdade de
bytes/inventário físico; **nenhum install/ci/registry/audit novo**.
Cwd `/workspace/operator/dev/rls-drizzle`, UTC05/11/2026.

| Comando | UTC início → fim | PID/PGID | Resultado |
| --- | --- | --- | --- |
| `npm run lint` | 17:12:57.056 → 17:12:57.446 | 87498 | **exit0**,0 warnings/0 errors |
| `npm run typecheck` | 17:12:57.469 → 17:13:00.334 | 87581 | **native1**, accepted7/unexpected0, `WAIVER_APPLIED` |
| `npm test` | 17:13:00.368 → 17:13:58.655 | 87677 | **exit0**, pretest original + suíte integral |

Spec original: **530 tests,0 suites,530 pass,0 fail,0 cancelled,0 skipped,0 todo**;
runtime49576.027792ms. PID/PGID runtime88026, exit0, groupEmpty:true, sem sinal,
timeout ou escalation. Inclui29 novos e501 existentes por descoberta integral.
Sem DI focal separado, tooling gate extra, SQL011/native/signals ou build do root.
O build interno da fixture é parte do teste original, não valida PACK/G5.

### Tipos, grafo e negativos

- Native checker1; full pretest1; target1; emissor2; wrapper0. Em cada fase,
  multiconjunto **exato7**, três TS2307/quatro TS2420, **zero novos/TS2578**.
  Comparação independente dos diagnósticos brutos com as tuplas autorizadas.
- Full1170 entradas/53 fontes; target/emissor1166/49 fontes. Full inclui os quatro
  `.types.ts`:21 negativos012,36 implementação011,16 oracles009 e8 core.
- Os16 controles009 removed/repaired foram executados pelo pretest:16 rejeições
  esperadas e16 TS2578 esperados, respectivamente, native1/exatas7 upstream.
  Não houve nova mutação focal dos21 negativos012.
- `strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
  `noUncheckedIndexedAccess:true`, demais flags base intactos; `noCheck` não
  habilitado/default false; `noEmitOnError:true` nos checkers.
- Exceção única009/ADR0006/7: emissor condicionado `noEmit:false` e
  `noEmitOnError:false`, staging/inventário conferidos,49 outputs completos.

**Não é TSC PASS nem G3 PASS**; nenhum waiver novo de G4/G5. Configs efetivas,
argv, raw, graph, tuplas completas e resultados negativos estão no JSON.

## DI e lifetime observados nesta rodada

**29/29**:28 DI +1 cleanup. Sync/export identity; async factory aguardada uma vez
com tuple/imports/barreira;12 duplicatas sync/sync-sync/async-async/async com opções
iguais/diferentes e branches invertidos; dedup do mesmo DynamicModule; dois contexts
com executores distintos/factory duas vezes/gates independentes; eager constructor/
onModuleInit recusados; throw/reject/null/authorizer ausente; missing provider;
request scope sem binding; quatro seletores inválidos; hook posterior falho sem
promessa de atomicidade; identidades de cleanup incluindo `throw undefined`.

Pool `pg.Pool` real inerte em socket Unix de TMP owned; sem stub/handle fabricado.
Asserts: connect/acquire/error0, total/waiting0, recurso não fechado pelo módulo;
owner encerra uma vez. Nenhuma query/DB/HTTP. Contadores não provam toda chamada
interna; independência ALS funcional e SQL ativo entre contexts continuam pendentes
na lane HTTP/PG. Delegação contextual tipada e boundary público anteriores foram
preservados por hash, sem reabrir arquitetura/probe/review011.

## Handoff crítico do receipt — preservar estes arquivos

| Item atual | Valor |
| --- | --- |
| Token fresco009 | `bc1cf696-8e51-4074-bced-4549bec650e6` |
| Receipt SHA-256 | `cdc83990a9b98ef498a55edfeb7782c525a4a9f51ae975121abe2455e9fe60e7` |
| Receipt dev / inode | `16777233 / 109831213` |
| Package root dev / inode | `16777233 / 108840661` |
| Inputs digest / count | `ea9b86cfbb9064b62fa9fb12dd72d60b5a84ed70428329128d0befd7c055c430` /9880 |
| Outputs digest / count | `c294282a4840c1e0d348c47fb388d752505522abbe9545592a7b5c92814f9b95` /49 |
| `.checked-test-last.json` SHA-256 | `b8f03afdf4caccfb7c39ebdd53dbdf132506a2cc653c790ca264f4ec2a2fd92c` |

Originais retidos **sem reescrever/copiar receipt**:
`packages/tenancy/.test-dist/`, `.checked-test-receipt.json`, `.checked-test-last.json`.
Runner original verificou receipt antes e depois do runtime; inventário read-only
final confirma inputs/outputs atuais, hashes e identities. Lease e staging ausentes.
`.checked-typecheck.json` também retido; `dist/` antigo intacto e não consumido.

Executor HTTP deve usar **o mesmo root/identity e receipt**, verificando freshness
novamente; não recompilar só para formatar relatório ou transportar o receipt.
`run-tests.mjs http` não encaminha `--012-http-runtime-authorized`. A próxima lane
precisa instrumento estreito com originais `leaseAsync`, `verifyReceipt` e
`superviseRuntime(process.execPath,[HTTPjs,'--012-http-runtime-authorized'])`,
handlers antes da lease e cleanup do grupo owned. Não foi alterado o runner nem
escrito/executado protocolo HTTP novo nesta QA.

## Cleanup, execuções e limites

Coletor/regras de inventory/env/I/O/cleanup anteriores reutilizados, fonte/hash no
JSON. Ambiente allowlist, stdin vazio, HOME/cache/TMP/npm configs próprios, sem
`.env`/PG*/DATABASE_URL/NODE_OPTIONS/tokens herdados. Raw stdout/stderr arquivados,
sem canários/DSN; subprocessos internos sem PID exposto pelo009 não receberam
metadados inventados nem motivaram rerun.

Seis grupos próprios observados ausentes após wait. Runtime TMP só continha cache
Node, sem inert/negative/fixture residual. Logs/cache/coletor arquivados antes de
remover exclusivamente `QA012-integrated-gate-fixes-4si6ads5`; ausência confirmada
na mesma execução. **Zero resíduos temporários owned, zero DBs.** Outputs root
retidos são handoff intencional, não resíduos.

Execuções: leitura/schema/Git para conferir duas correções; uma coleta reutilizada
com identidades Node/npm e três gates; leitura do raw para análise; selagem final
read-only de hashes/identities. A repetição dos gates é classificada **finding**,
justificada pelos dois deltas; sem falha própria nova, retrabalho de prompt,
autofix, retry adicional, polling operacional ou subagente.

**Não QA-C final, G5, Done ou compatibilidade Nest geral.** AC4/5/HTTP pendentes;
011 Done/QA-B prévio não é reexecutado nem revogado. Nenhum publish/push/PR,
consumidor NestJS externo write, instalação, nova frente ou transição de lifecycle.

Evidência autocontida: [`evidence/012-integrated-gate-fixes-review.json`](evidence/012-integrated-gate-fixes-review.json).

Memória consultada: **sim** — QA c899, FINALs fe97/55b75/69888, desenho DI e fix459e
reutilizados; nenhuma redescoberta vendor/probe nem handoff alheio consumido.
