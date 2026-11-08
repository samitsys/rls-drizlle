# Story024 / X02-04 — QA independente R1

**FAIL — `deliveryApproved: false`.** Primeiro gate `npm run lint`: native exit **1**,
dois warnings bloqueantes com `--deny-warnings`. Sequência interrompida sem rerun,
correção ou bypass. **Nenhuma aprovação de tipos, instalação, isolamento ou runtime024.**
Story permanece **Review**; QA não editou story/ledger nem autorizou Done.

Worktree exclusiva de todas as execuções:
`/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r1/`](evidence/024-postgres-js-adapter/r1/).
Sem escrita main/Symphony, subagente, commit, push, PR, merge ou publicação.

## Findings e remediação delimitada

### F024-R1-01 — gate inicial bloqueado por `no-unsafe-finally`

**Prioridade alta para admissão da entrega; não é vulnerabilidade SQL demonstrada.**
`packages/tenancy/tests/support/postgres-js-adapter-cases.ts:433` lança
`transportFailure.reason` dentro do finally do transporte; `:510` lança
`AggregateError` dentro do finally externo dos Sqls. Oxlint reportou dois
`eslint(no-unsafe-finally)`, zero errors, **exit1** porque o comando exige zero
warnings. stderr confirma lifecycle `lint` falhou, não falha do coletor/supervisor.

Além do gate, esses throws podem substituir uma razão já propagada pelo corpo.
O segundo aggregate contém só falhas de cleanup, não necessariamente o primário
original. A análise é estática; o caminho de falha não foi executado nesta R1.

Remediação pelo autor, **somente nesse helper e eventual contraprova em teste024
admitido**: preservar presença/identidade do primário inclusive `undefined`, observar
e drenar todos os recursos owned, acumular erros de cleanup sem sobrescrever o
primário e decidir o lançamento fora do finally. Não desativar a regra, alterar
flags/guards ou neutralizar teste para passar. QA não aplicou correção.

Brutos: `lint.stdout.log` SHA256
`970917ea4bb7c302638494c96efe2be42fa4518b5b35c38cac5b3091dc61d003`;
`lint.stderr.log` SHA256
`a873564f12cd6127602f81f34a32fd3bcbd9c0e432e4e8f6be94192450082f5c`.

### F024-R1-02 — requisitos de falha ainda sem prova/aceite integral

**Lacuna conhecida de evidência, não defeito runtime medido nesta rodada.**
Delivery024 atual §“Limites conhecidos” e story024 AC08/09/10 declaram:

- COMMIT lost-ACK **NOT_MEASURED**; nenhum experimento sincronizado/outcome dessa
  janela foi executado, nem aceite humano específico desse limite foi fornecido.
- ACKs individuais BEGIN/COMMIT/ROLLBACK/SAVEPOINT/RELEASE **NOT_EXPOSED** na rota
  pública escolhida; injeção focal rollback/recovery com razão diferente não coberta.
- Corte TCP opaco durante setup não substitui essas provas. Probes/types/B3 tampouco.

Remediação: coordenador reconciliar explicitamente o limite AC10 conforme o próprio
AC; autor fornecer prova autorizada e focal dos requisitos restantes, ou devolver
o ponto para decisão explícita de contrato. **Não pedir novamente a escolha já
aceita de Sql exclusivo**, nem presumir que ela waiveou segurança ou essas provas.
Paths delimitados: docs da story/design/delivery pelo responsável e testes/helper024
admitidos se houver mecanismo autorizado. Esta QA não autoriza novos patches,
monkeypatch de driver, fake Sql, relaxamento ou edição do core congelado.
Mesmo após corrigir F01, F02 impede um PASS integral silencioso.

## Freeze, grafo e dependências

- Manifest **atual**, entre “Manifest de inputs atuais” e “Histórico”, conferido
  independentemente: **32/32 paths**, agregado exato
  `06bda4808dd2726b742c82504e7254812da0a964d42b4536dbdd856ed55a50e6`.
  Algoritmo `path + NUL + sha256(bytes) + LF`, paths ordenados. Sem drift antes/depois.
- Core022 **21/21** preservado contra `022-core-closure.json`, digest
  `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
- Inventário global **178 inputs**, antes/depois idênticos, digest
  `c8b4fee87392b90120910ec895dc8650afd2691c60694725d7598a3796af44bf`.
  Delta contra023 restrito aos32 inputs; nenhum adicional inexplicado.
- Dependências físicas **10012 arquivos**, antes/depois idênticos, digest
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Patches020/022 preexistentes não foram reaplicados; nenhum install/upgrade.
- Seal histórico023 com seus **99 arquivos no diretório** preservado; seu manifest
  foi usado para validar o coletor e os arquivos nele selados, não como receipt024.
- Pins físicos: postgres4.1.0, Drizzle1.0.0-rc.5, pg/@typespg8.23.1,
  TypeScript7.0.2, Nest core12.3.3, mysql2@3.24.6. Node26.13.0/npm11.20.0 medidos.
  MySQL dev-only da fixture nova está reconciliado; **não alego ausência física**
  de mysql2 nela. Ausências de drivers nas lanes não foram medidas pois não instaladas.

Provas: `before/after-freeze.json`, `before/after-dependencies.json`,
`dependencies-preserved.json`, `physical-versions.json`, `static-review.json`.
Nenhum novo compiler graph/receipt/tgz produzido. Os `.checked-*` copiados como
`lint-checked-*` são **históricos preexistentes**, não resultados frescos024.

## Execuções e exits

Reutilizado o coletor023/R1 e cadeia selada022/R6; `superviseRuntime` existente,
budgets900000ms, PATH pinado, HOME/TMPDIR/cache/npmrc owned, ambiente sem DSN/secrets
herdados. Timeout externo0/background com notificação, sem polling de conclusão.
Executáveis absolutos sob `/Users/satanare/.nvm/versions/node/v26.13.0/bin/`.

| Execução | Motivo | UTC em 08/11/2026 | Native / child exit | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade do runtime |04:49:15.743–16.039|0/0; v26.13.0|71005|
| `npm --version` | Identidade do npm |04:49:16.041–16.276|0/0; 11.20.0|71007|
| `npm run lint` | Primeiro gate do código024 novo |04:49:23.416–24.083|**1/1**, dois warnings|71108|

**Não executados por early stop:** `npm run typecheck`, `npm run test:tooling`,
`npm test`, `npm run build`, `npm run test:postgres-js-adapter`,
`npm run test:consumer` e `npm run test:example --workspace=packages/tenancy -- --artifact …`.
Sem compilação manual para contornar gate; sem SQL completo023, B3 ou HTTP replay.
Não existem artifact absoluto novo, identidade dev/ino/SRI de tgz024, instalação
fresh, `assertInstalledReport` ou `checkRetainedEmissions` novos a aprovar.

Argv, UTC, env saneado, native exits e hashes de stdout/stderr estão em
`execution-summary.json`, `*-launch.json`, `*-invocation.json`, `*-supervisor.json`.
Preflight/snapshots, revisão estática, análise/cleanup e seal são execuções de
instrumentação, não reruns de produto. **Uma rodada; zero repetições de produto.**
Leituras iniciais de `/Users/satanare/RTK.md` ausente e path da evidência023 com
nome incorreto foram falhas próprias de navegação, corrigidas sem replay. Correção
do literal de lease no leitor QA antes de executá-lo: instrumentação, não finding
do produto. Nenhum retrabalho de prompt ou delegação.

## AC01–AC18 — nenhum PASS de produto nesta R1

`BLOCKED` abaixo significa **não executado por gate anterior**, não falha runtime
presumida nem ausência de autoria. Leitura de fonte não substitui as provas.

| AC | Estado independente | Evidência/pendência |
| --- | --- | --- |
| AC01 TYPE | BLOCKED | Sem tsc/source ou negativos14 instalados removed/repaired novos. |
| AC02 CAPTURE | BLOCKED | Capture/descriptors lidos; mutação/budgets não executados. |
| AC03 AUTH | BLOCKED | Scope antes de owner.admit lido; acquire0 e races não medidos. |
| AC04 SETUP | BLOCKED | Preflight completo e RowList guard lidos; faults/ACK reais não executados. |
| AC05 DATA | BLOCKED | Sem PostgreSQL024/role/policies/oracle/CRUD source ou instalado. |
| AC06 PREPARE | BLOCKED | Sem preparetrue/false, catálogo, wire, rollback/reconnect024 medidos. |
| AC07 NESTED | BLOCKED | Drain/frames lidos; serial/orphan/transitivo não executados. |
| AC08 PRIMARY | BLOCKED + GAP | Identidade/undefined/cleanup não testados; recovery focal ausente F02. |
| AC09 FAULT | BLOCKED + GAP | Nenhum transporte/timeout/cancel/COMMIT024 executado; F02. |
| AC10 UNKNOWN | NOT_MEASURED | Sem janela lost-ACK sincronizada e sem aceite explícito do limite. |
| AC11 OWN | BLOCKED | WeakMap compartilhado/tombstone lidos; recursos e ports não exercitados. |
| AC12 GATE | BLOCKED | Algoritmo lido; callback/native race, close/stats0/FAULTED não testados. |
| AC13 CONCURRENT | BLOCKED | Sem duas instâncias Sql024 sobrepostas e witness real. |
| AC14 SHUTDOWN | BLOCKED | Máquina de estados lida; shutdown busy/auth tardia não executados. |
| AC15 SEMANTICS | BLOCKED | Sem medição codecs/OIDs/proxies/raw/schema/timezone024. |
| AC16 PACK | BLOCKED | Export manifest lido; sem tooling, build, closures físicas ou consumidor fresh. |
| AC17 CLEANUP | BLOCKED produto | Cleanup desta execução QA confirmado; não prova drain/close do adapter. |
| AC18 PG-SENTINEL | BLOCKED | Core21 preservado; sentinela014/023 instalada no novo candidato não executada. |

## Retenção histórica e documentação

**HISTORY_RETAINED, NOT_REEXECUTED:**022/R6 fundação scoped,023/R1 prepared source e
patches020/022. O motivo do freeze024 exige consumer/exemplo e sentinela pg fresh
quando gates permitirem; PASS023 não satisfaz essa obrigação. Não reabri B3,
fullSQL ou HTTP sem aresta que justificasse. Não há PASS limitado novo nesta R1.

**Memória consultada: sim.** Briefing, handoff-list e query session-aware
Nortrez/rls-drizzle; reaproveitados o resumo do coordenador, freeze022, encerramento023
e autoria024. Nenhum handoff de outra frente consumido. A tarefa não é retomada de
sessão interrompida; sessões ativas do coordenador/autor não foram reexecutadas.
Documentação reaproveitada da tarefa: README versionado postgres4.1.0 via
grounded-docs do coordenador e contratos locais DrizzleRC.5; não houve implementação
de API externa nem consulta própria nova de docs. Inspeção local confrontou pins
de postgres/Drizzle/TypeScript e contratos do runner Node; não certifica suporte.

## Cleanup e parada

**Confirmado na mesma execução:** três grupos owned **71005,71007,71108** vazios
pelo supervisor e novamente ausentes por `kill(-PGID,0)` readonly com ESRCH;
três scratches de launcher ausentes por paths e identidades dev/ino capturadas.
Paths completos em `cleanup-runtime.json`; leases `.checked-lease` e
`node_modules/drizzle-orm/.drizzle-rc5-eopt-lease` ausentes, staging residue0.

Criados nesta R1: **Sql pools0, sockets0, TCP proxies0, listeners0, containers0,
networks0, install roots0, workspace leases0**. Nenhum ID externo novo a consultar
ou limpar; não houve cleanup por prefixo nem ação sobre recurso alheio. Outputs
e receipts antigos intencionalmente persistentes não foram apagados/reclassificados.
Cleanup desta QA não apaga F01 nem demonstra isolamento/cleanup do produto.

**STOP:** FAIL independente entregue com cleanup satisfeito. Coordenador/autor
recebem findings; nenhum fixer despachado, autoaprovação ou fechamento da story.
