# Story020 — QA independente R2

**Veredito: PASS. `deliveryApproved=true`, exclusivamente no recorte local
PATCHED/CLEAN do ADR0013. Finding020-R1-01 resolvido; nenhum finding novo.**

Não é declaração de suporte geral, upstream RC.5 sem patch, CJS da biblioteca,
outro SO/runtime ou publicação. QA não altera story/ledger: story020 continua
`Review`, fechamento/transições pertencem ao coordenador. R1 continua FAIL;
R8 continua PASS local experimental/native1/quatro TS2420/emitter2.

## Mudança que justifica R2 e freeze

Única mudança de código desde R1: remoção dos dois LF finais dos templates de
`packages/tenancy/scripts/drizzle-rc5-types-patch.test.mjs`, linhas49/68.
Recolocar exatamente os dois LF reproduz o SHA R1
`6e2538d9acf78b8cf4092c3ef53f743939ab2d9250f57b69da4a353a3a04f0b2`.
Teste atual: `67e6da93c22b5ab754e8a9c34e7b69f116c6ccf9d2567107c8492745ae548c4d`.
Assertions/helper/receita/parser/pins/flags/validators/`ownFields` não mudaram.

- Freeze38 R2: `1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.
- **37/38 inputs iguais a R1**; baseline e final conferidos sem aprender drift.
- Helper: `5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`.
- Recipe: `4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`.
- Reutilizada a aplicação R1, vinculada ao manifest de92 arquivos
  `23f421dd8e738bcd19406be4d56de69a48dfc6a9bc8e81c01c9567f7e3f18905`:
  quatro ações helper0,30 edições/oito declarações,7874→8234 bytes,
  idempotência de bytes/inodes/timestamps, demais4871 arquivos e controles/SRI
  inalterados. **Zero chamadas helper contra o workspace na R2**, sem despatch.
- Snapshot físico independente R2 antes/final:4879 arquivos, todos iguais ao
  PATCHED final R1; oito postimages normativos, witnesses JS/CJS/maps preservados,
  leases ausentes. Helper é aplicado somente nas fixtures owned dos testes e
  nas duas instalações Nest/example pelo pipeline explícito normal.

## Execuções reais — uma por gate/modo

WT/cwd: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x01-cli`.
Executáveis absolutos de `/Users/satanare/.nvm/versions/node/v26.13.0/bin/`.
Ambiente fechado HOME/TMPDIR/cache/configs owned sob o diretório aprovado,
sem NODE_OPTIONS/NODE_PATH/PG/secrets herdados. Supervisor009 e budgets originais
preservados: gates900000ms; modos1000000ms; sem aumento de timeout.

| # | Comando efetivo | Motivo | Native/child exit | PID/PGID | groupEmpty |
| ---: | --- | --- | ---: | ---: | --- |
|1 | `npm run lint` | Finding remediado, novo código/freeze |0 |42488 | true |
|2 | `npm run typecheck` | Snapshot fresco G3 PATCHED/CLEAN |0 |42762 | true |
|3 | `npm run test:tooling` | Contraprova/faults anteriormente bloqueados |0 |43128 | true |
|4 | `npm test` | Units e pretest automático, sem pretest manual |0 |46885 | true |
|5 | `npm run build` | Emissão principal CLEAN atual |0 |49751 | true |
|6 | `npm run test:consumer` | Primeira instalação020, novo pacote |0 |53439 | true |
|7 | `node packages/tenancy/scripts/run-example.mjs --artifact <tgz-original>` | Exemplo pelo mesmo arquivo físico, sem segundo pack |0 |59125 | true |

O argumento real `<tgz-original>` foi
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/014-run-M3M46C/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
O root permaneceu até o exemplo concluir; a cópia retida e a remoção owned
ocorreram depois. Argv/timestamps/ownership pré-wait em `*-launch.json` e
`*-invocation.json`. Todos os sete grupos sem signal/spawn error/stopReason/
escalada. Guards, leases e finalizadores normais não foram contornados.

## Finding020-R1-01: resolução causal, não apenas contagem

`tooling.log`: **21/21 PASS**,13 anteriores +8 novos, fail/cancel/skip/todo0.
A fixture independente passa agora pela identidade PRISTINE e pelas oito
igualdades normativas pre/post; o teste mede30 edições, check read-only e segunda
aplicação sem alteração de stats/inodes. CLI real observa exits
`[0,0,0,0,1,1,1,1]` e estados PRISTINE/PATCHED/PATCHED/PATCHED.

O caso FS percorreu **16 posições de fault staging**, **oito de promoção** e
os cinco estágios `write`, `rollback`, `cleanup`, `foreign-residue`,
`replaced-target`. Assertions específicas exigem `OWNED_STAGING_FAULT`/
`OWNED_PROMOTION_FAULT`, rollback byte-idêntico ou retenção de lease nas falhas
incertas e preservação de target/resíduo alheio. Teste FD exige rejeição por
`FD identity`. Passaram também symlink/hardlink/pais/owner/não regular/oversize/
lease/drift/partial/receita adulterada. Com baseline válida e efeitos específicos
verificados, não é a rejeição genérica precoce/vacuosa observada na R1.

### Mesma fixture física — compiler real

`tooling-compiler-observations.json` extrai **sete records brutos** da única
execução tooling, sem replay. Mesmo cwd físico,1004 arquivos por grafo;
ESM antes/depois iguais entre si, CJS antes/depois iguais entre si. Assertions
do teste completaram a invariância de source/config/compiler e a diferença
limitada às oito declarações Drizzle. Fixtures removidas no finally.

| Label | Native | Diagnósticos |
| --- | ---: | --- |
| `esm-pristine` |1 | Quatro TS2420 nas tuplas normativas ESM |
| `cjs-pristine` |1 | Quatro TS2420 nos quatro `.d.cts` físicos |
| `esm-patched` |0 | Zero |
| `cjs-patched` |0 | Zero |
| `positive-boundaries` |0 | Undefined explícito nos15 campos, com quatro diretivas válidas |
| `negative-boundaries` |1 | Três TS2322 +um TS2375, removendo as diretivas |
| `unused-boundary-directives` |1 | Quatro TS2578, reparando os valores e mantendo diretivas |

Limites boolean/SQL/enum/EOPT não relacionado preservados. Nenhuma execução
reverteu o workspace. CJS acima valida declarations Drizzle type-only/NodeNext,
não `require()` da biblioteca nem suporte Cockroach runtime.

## G3, emissão e negativos

- `lint`: zero warnings; `typecheck`: **CLEAN/native0**, zero diagnostics/
  accepted/unexpected, identidade PATCHED.
- `npm test`: **1049/1049 PASS**, fail/cancel/skip/todo0. Inclui os dois novos
  testes de authority/patch proof re-selado e os oracles lineares `ownFields`
  anteriores, sem alteração dos inputs antigos37/38.
- Prepare `test` e `build`: full checker0, target checker0, emitter0,
  `admission:CLEAN`, wrapper0, nenhum accepted/unexpected/diagnóstico.
- Flags efetivas em todos esses checkers/emitters e instalados:
  `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`,
  **`noEmitOnError:true`**, sem fallback waiver, shim, patch JS ou supressão nova.
- **16 negativos locais**: removed native1/16 diagnósticos; repaired
  native1/16 TS2578, tanto no prepare test quanto build. Não são32 casos novos:
  são os mesmos16 preservados nos dois prepares normais.
- Instalado Nest: **23 legacy +11 contextual**, baseline0/zero diagnósticos;
  removed native1/exatamente23 ou11; repaired native1/exatamente23 ou11 TS2578.
  Hashes de source restaurados. Não27/15, nem soma entre perturbações.

## Pacote único, distribuição e patch instalado

Novo artefato: **85406 bytes**, SHA256
`8af16728e05e94d9fadfec56bf61e3b3fa900c4c47dafdaf429779d59ae33620`.
Retido em `r2/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
Consumer e example têm identidade completa/run bindings compatíveis e usaram o
mesmo arquivo físico original; apenas o consumer realizou PACK.

Arquivo medido: **72 membros =70 dist +manifest +um helper compat**. Todos os70
dist, inclusive declarações/maps e JS root/Drizzle/Nest/CLI, iguais aos membros
R8. Nenhum scripts/src adicional, export/bin/dependência/pin/hook novo.
Helper21186 bytes, modo0644, `origin:package-input`, hash pré-pack independente;
imports fechados em built-ins Node. Authority possui72 membros obrigatórios e
um README opcional ausente no tgz; ausência não foi confundida com membro faltante.

As instalações normais executaram install/ci e **helper do pacote instalado**
antes de capturar os inputs do compiler, não um helper emprestado do checkout:

| Scope | Ordinal patch | Checker | Emitter | Prova física |
| --- | ---: | ---: | ---: | --- |
| `nest-esm` |13 |15 |21 |4879 arquivos before/after; só8 normativos mudaram |
| `example` |3 |5 |7 |4879 arquivos before/after; só8 normativos mudaram |

`typesPatchProof` retém helperUtf8, stdout/stderr/native0, raw UTF-8 das oito
declarações pre/post, controls/lock/manifest UTF-8, oito witnesses e os dois
snapshots completos. Conferidos independentemente contra os preimages R1 e
postimages fechados, helper do tgz, recipe, command ordinal, runId, artifact SHA
e invocation binding; outros4871 bytes-arquivos inalterados, SRI upstream
preservado. Inputs de compiler somente depois do patch e invariantes na emissão.

**Três provas G5 únicas**, sem contar alias CLI duas vezes: core-only5772 inputs,
Nest10052, example10051. Todos checker0/emitter0/CLEAN. Em cada entry normal,
`assertInstalledReport` e `checkRetainedEmissions` concluíram antes do marker
`R014_ENTRY_CHECKED_NOT_QA_APPROVED` e native0; duas chamadas de cada validator,
quatro no total, sem replay QA para substituir a finalização.

**Precisão core-only:** não invoca helper e não usa Drizzle/mysql2 no grafo.
mysql2 ausente. Drizzle está fisicamente presente como peer instalado normal,
**pristine, sem patch**, com4879 hashes iguais aos preimages; esse fato já existia
no R8. `NOT_USED` não significa ausência física de Drizzle. Root import e
closure das nove categorias opcionais passaram sem Nest/cache/broker/drivers
extras. Não se anuncia um teste de instalação sem o peer físico que não ocorreu.

## Runtime instalado, faults e cleanup

**152/152 PASS**: consumer77 (core2 +Nest31 +CLI44), example75 (example31 +CLI44).
**64/64 X01**,32 por modo. Os quatro faults reais, dois por modo, passaram:

| Fault por modo | Resultado medido |
| --- | --- |
| `K-X01-MISSING-AFTER` | native1, `PROBE_LEAK`, `missing-after`, appliedtrue, root rollback1, protectedReads4 |
| `K-X01-CLEANUP` | global3, `rollback-root-fail`, root rollback2, reads4, targets `[1,3,5,null]`, doctor cancelled5, último não iniciado |

Em todos: authenticated/session absence/physical cleanup true. Outros seis hosts
por modo: faultnone/appliedfalse/root1/protectedReads0. Isso é fault de protocolo
controlado, não prova de policy fisicamente vazada nem falha da remoção final de
recursos; não é alegação de cancelamento de SQL já em execução.

Cleanup normal comprovado: sete grupos externos vazios; streams/children dos
lanes encerrados;10 fixtures registradas com ownership/oracle e ausência de
container/network;16 hosts de cenário com ausência de sessões/cleanup true.
155 arquivos copiados por dev/ino/hash,93 consumer +62 example; só depois foram
removidos os dois roots bound.16 paths locais registrados ausentes, inclusive
roots/fixture compiler/stagings/negatives/leases. Workspace permanece PATCHED por
intenção; nenhum recurso desconhecido foi removido. Limitação herdada: IDs de
todos os16 hosts internos não são serializados, diferente dos10 fixtures
registrados; a prova dos hosts está nas observações/finalizadores normais.

## AC1–9

| AC | Veredito | Evidência |
| --- | --- | --- |
|1 | PASS | Receita/identidade/URL/SRI/hashes fechados, aplicação R1 reutilizada e raw instalado R2. |
|2 | PASS | Fixtures normativas,30 edições/CLI/idempotência, bytes desconhecidos bloqueados; sem replay workspace. |
|3 | PASS | Faults específicos staging/promotion/rollback/FD/lease, preservação alheia e snapshots físicos/cleanup. |
|4 | PASS | Novo tgz72, compat0644/input/hash pré-pack, scanner built-ins, instalado pelo path do próprio pacote. |
|5 | PASS | G3 e full/target/emitter locais e G5 únicos CLEAN0 com flags rigorosas; core unpatched não usa Drizzle no grafo. |
|6 | PASS | Mesma fixture ESM4→0/CJS4→0, grafos/invariantes,15 positivos/quatro erros/quatro TS2578. |
|7 | PASS |1049 units;16+23+11 negativos; raw e oracles re-selados; históricos inalterados. |
|8 | PASS | Mesmo novo arquivo físico,152/64/quatro faults; entries e validators normais0; cleanup owned. |
|9 | PASS no recorte QA |35 fontes runtime/70 dist R8 iguais, histórias preservadas e comunicação restrita. Coordenador atualiza status/docs correntes após o parecer. |

## Reuso, limitações e contabilidade

Revalidados **1407 históricos** (1314 anteriores +93 artefatos/finais/manifest R1),
**607 arquivos do checkout**,35 fontes runtime e11 hashes source. Reutilizados
doctor162/162 e PG53/53 R4 pela prova/hash compilado R6; zero reruns DB source.
Não usar native0 novo para editar o passado ou transformar o upstream em CLEAN.

Ambiente medido: Node26.13.0/npm11.20.0/TypeScript7.0.2/Nest12.3.3/
Drizzle1.0.0-rc.5/mysql2dev3.24.6. Sem novo pin/dependência, relaxamento de flags,
QA fix, agente adicional, model override, commit/push/PR/merge/publicação.

- Sete execuções de produto listadas acima, uma cada; cinco gates justificados
  por **finding +código novo**, instalações020 pela primeira vez. Zero retries.
- Dois coletores de retenção, um por modo, motivo: preservar prova antes do cleanup.
- Preflight uma vez. Análise offline `summarize.py` três tentativas, sem replay
  de produto. **Cinco falhas próprias de instrumentação/localização**, não findings:
  (1) chave `checked.classification` inexistente nos negativos locais;
  (2) tamanho do catálogo authority confundido com membros obrigatórios;
  (3) `NOT_USED` confundido com ausência física do peer no core;
  (4) `packages` consultado fora do envelope `lock`;
  (5) leitura de path `tests/consumers/core-only/package.json` inexistente.
  Corrigida somente análise dos mesmos brutos/fontes; nenhum teste reexecutado.
  A única falha própria de parser R1 permanece histórico, não finding/reexecução R2.
- Zero retrabalho de prompt. Verificação final offline sela arquivos e revalida
  hashes/ausência; não amplia scope nem inicia terceira rodada.

Memória consultada: **sim** — query focal020-R1-01/R2 e contexto anterior
ADR0010/019R8/coletores. Documentação da mesma tarefa reutilizada: DrizzleRC.5,
TypeScript7/EOPT, Node26/fs e npm11 files, com proveniência no design/ADR0013;
sem consulta externa nova exigida pelo ajuste EOF/test-only. Não é prova de
compatibilidade geral dessas versões ou plataformas não medidas.

## Entregas e parada

Este parecer, `docs/qa/evidence/020-drizzle-rc5-types-patch-r2.json` e o diretório
`docs/qa/evidence/020-drizzle-rc5-types-patch/r2/`: logs, receipts, freeze,
155 retidos/tgz, extração compiler, snapshots, análise e manifest final.
`derived-summary.json` contém dados completos e faults; `evidence-manifest.json`
sela hashes sem autorreferência. Nenhum histórico R1/R8 foi sobrescrito.

**Critério atingido: rodada autorizada concluída com PASS local PATCHED/CLEAN e
cleanup. Devolver ao coordenador; não alterar story/ledger nem iniciar trabalho
adicional.**
