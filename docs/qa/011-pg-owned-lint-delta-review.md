# QA011 — delta de lint e primeira suite pg-owned

**CHANGES_REQUIRED — dois findings novos na primeira suite.** Os três findings de
lint anteriores estão **fechados neste delta** (`DELTA_FIX_ACCEPTED_SCOPED`). Isso
não aprova o conjunto: `npm test` terminou1, **501 testes / 499 PASS / 2 FAIL**.
SQL não foi executado; esse exit1 é falha unitária real, não o parcial SQL previsto.

## Findings novos consolidados

### TEST011-PGOWNED-ORDER-01 — MEDIUM — Test011 — AC3/6

`packages/tenancy/tests/sql-executor.test.ts:342`, caso **O09**.

- **Observado:** falha real na comparação ordenada `Object.is`, em
  `.test-dist/tests/sql-executor.test.js:385` / helper235.
- **Causa estática:** o mesmo objeto `transaction` também está em `observedErrors`
  na linha340 e cleanup na336. O oracle herdado exige `[primary, transaction,
  observer, ...]`. O desenho§7:449–453 manda deixar fallback já representado em sua
  categoria. `lease.ts:149–161` portanto preserva `[primary, observer, transaction,
  ...]`; PGC04 passou cobrindo essa regra.
- **Impacto:** oracle legado inconsistente com o contrato pg-owned, não perda de
  causa de produção demonstrada. As refs completas não foram serializadas no raw;
  a explicação da ordem vem do fluxo estático, sem replay de teste.
- **Critério de correção:** conciliar a ordem de O09 com as categorias documentadas,
  preservando comparação ordenada por identidade e as11 causas
  `[primary, observer, transaction, undefined, null, -0, 0, NaN, late, release, close]`,
  dedupe e release-once. Não reduzir a set/count-only nem alterar produção para
  antecipar um motivo já classificado. Correção pertence ao autor/coordenador.

### DEV011-PGOWNED-ABORT-01 — MEDIUM — Dev011 — AC3/5/6

`packages/tenancy/src/drizzle/transaction.ts:235`, relacionado à149 e
`packages/tenancy/tests/transaction.test.ts:104`, caso **M06**.

- **Observado:** `identities` falhou com **2 !== 1** no snapshot `callbackReasons`,
  em `.test-dist/tests/transaction.test.js:121` / helper22. As comparações anteriores
  de identidade estável do abort não falharam.
- **Causa estática:** `rollback()` root registra o abort na149; após o callback
  capturá-lo e retornar, `run` detecta `root.abort` na232 e o catch235 registra a
  mesma ref outra vez. `observe()` copia `[abort, abort]`; M06 exige `[abort]`.
- **Impacto:** divergência no snapshot privado e no seu contrato executável. Não
  demonstra COMMIT indevido, perda de estabilidade ou duplicação do erro público:
  o collector final aplica `Object.is`. Não classificar como bypass/RLS quebrado.
- **Critério de correção:** evitar o duplo registro desse abort no snapshot,
  mantendo erro estável, abort persistente, causas distintas em ordem, rollback
  único/no COMMIT e collector final. Não neutralizar M06 ou permitir sucesso por
  capturar o abort. Dev/Test reconciliam antes de nova rodada central.

**Reprodução dos dois:** uma única `npm test` integral neste freeze, sem filtro,
autofix, rerun isolado ou SQL. São descobertas da primeira execução, não mudanças
causadas pelas três correções de lint. O preparo passou sob waiver; a suite falhou.

## Disposição dos findings anteriores e review delta

| Finding anterior | Disposição | Delta conferido |
| --- | --- | --- |
| TEST011-PGOWNED-LINT-01 | CLOSED scoped | RHS independente de tipo exato em `executor-implementation.types.ts:159`; readonly permanece o alvo negativo |
| TEST011-PGOWNED-LINT-02 | CLOSED scoped | Bloco de close AC3 movido byte a byte para helper116–132; await308 continua antes de END |
| TEST011-PGOWNED-LINT-03 | CLOSED scoped | Bloco de close availability movido byte a byte para helper68–85; await181 continua depois de callback drain |

As closures leem por referência `pool`, flags, sets e notificações já declarados;
declaração não executa fechamento. Captura local de `currentPool`, catch que marca
`failed`/`failure`, timer6s/clearTimeout, end/remove/leases/waiting, `END.ok=false`
em falha e ordem de drain foram preservados. A fronteira async adicional não muda
ownership nem permite sucesso antecipado. Sem handler externo `client.error` novo
na availability; witness AC3 continua segregado. Proof/IPC/gates/CONFIG/RESUME e
`pg-owned-v1` byte-idênticos. Os dois children foram emitidos, **não executados**.

Foram revisados apenas esses deltas e interações necessárias, não a árvore14 inteira.
A análise AC1–6 anterior foi reaproveitada por hash. As leituras adicionais de O09,
M06, lease/manager/desenho são investigação dos dois findings reais da primeira suite.
Nenhum parent WIP foi lido ou executado.

## Freeze / proveniência

- Overlay JSON `140823cd2f1d18ae8c981ce5f1bdf0d5c9ae37951d675e74029739116a440e9b`,
  MD91 linhas lido completo; JSON before/after/diffs e blocos conferidos.
- QA parent FINAL `6cec0fce41cab5a6ba842299d2b6379882ede83bf44e09bd9b22e376fc295161`
  preservado; Dev6 JSON578b0192/manifestf425510d e Test8 parent6ba69fdf intactos.
- Test8 rebase `9001fa8a39a59c82f8b27116ce39870ff27b64abcbedc872de7e03deb896ca88`.
- Freeze14 `384436b4aac5cf0b37dcb0d40a3ed0ce7fc2f39d69517631c187719c160a69a0`
  conferido antes/depois: pares `[path,afterHash]` lexicalmente ordenados,
  JSON UTF-8 compacto sem espaços/newline. Outros11 hashes e5777 inputs antigos
  permaneceram iguais;16 oracles009 e36 negativos011 preservados.
- Sources14 e overlay autocontido, raw/argv/UTC/exits/flags/tuplas, preparo e42 JS
  emitidos com inventários/hashes estão no JSON novo, sem depender de TMP removido.

## Gates efetivos — uma execução por comando

Node absoluto `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, npm CLI do
mesmo Node, cwd `/Users/satanare/dev/rls-drizzle`. `execute`009 original, ambiente
fechado, configs user/global vazios e cache own. Para `npm test`, `/usr/bin/env`
acrescentou somente `TMPDIR` approved/owned, sem flags de skip/config relaxada ou
`NODE_OPTIONS`/credenciais. Sinais outer antes do spawn; nenhum recebido.

| Comando / fase | UTC em05/11/2026 | Resultado |
| --- | --- | --- |
| `npm run lint` | 14:00:59.960Z–14:01:00.536Z | exit0, warnings0/errors0,53 files |
| `npm run typecheck` | 14:01:00.536Z–14:01:02.181Z | native1, exatas7, novas0; WAIVER_APPLIED, **não tsc PASS** |
| `npm test` | 14:02:53.112Z–14:03:27.618Z | exit1; preparo único0, suite501/499/2 |
| SQL full21 | não executado | BLOCKED_BY_UNIT_FAILURE |

Preparo original009: **full1 / target1 / emitter2 / wrapper0**, WAIVER_APPLIED.
Full45 fontes/664 grafo; target/emitter42/661;42 artefatos. Strict/EOPT true,
skipLibCheck false, noCheck ausente/default false; base noEmitOnError true.
`noEmit:false/noEmitOnError:false` somente no emissor condicionado ADR0006/7, sem
mudar base/includes. TS7.0.2 / Drizzle1.0.0-rc.5 exato / pg e types8.23.1.

**Contraprovas009 efetivas:**16 directives removed e16 repaired, native1 em ambas,
16 diagnósticos locais por modo com code/posição/messageHash originais, mais as
sete tuplas conhecidas. Sandboxes originais removidos; nenhum TS2578 novo inesperado.
Não foram novas remoções/reparos ad hoc dos36 negativos011.

Reporter original foi **spec, não TAP**; raw preservado sem impor novo formato.
Totais reais:501 testes,499 PASS,2 FAIL, cancelled/skipped/todo0,28.064474s.

| Parte da suite original | PASS | FAIL |
| --- | --- | --- |
| 26 controles preservados | 25 | 1 (O09) |
| 9 collector novos | 9 | 0 |
| 21 manager novos | 20 | 1 (M06) |
| Demais445 testes | 445 | 0 |

Não confundir os56 grupos executados (54/2) com56 PASS, nem os501 testes com
cenários PostgreSQL. Suites/tooling internos originais não foram filtrados.

## Receipt, SQL e limites

Token do preparo `496b1055-81fc-4c90-b9e8-542bd96f7879`. O runner original verificou
receipt/inputs/outputs **antes** do runtime; isso precede seu spawn registrado.
Com unit exit1, revogou o receipt e soltou o lease, sem alcançar verificação de
sucesso pós-suite. QA conferiu receipt ausente,42 outputs iguais ao preparo e5780
inputs íntegros. Não houve segundo preparo nem uso de JS sem receipt para SQL.

**Limite da captura:** bytes brutos do receipt antes do runtime não foram copiados
pelo collector externo; os campos derivados do preparo são rotulados como derivados,
não captura raw. A verificação prévia é a do runner original congelado. Após falha,
o receipt já estava revogado; não se inventou verificação pós-suite exit0.

SQL21:0 invocações/0 IDs/0 markers; handoff2, availability/AC3 children, parent,
sinais nativos, build/pack/install/Nest/consumer:0. AC3 integral, HIGH, G4 global,
G5/artefato e Done continuam PENDING. A emissão dos children não autoriza execução:
seus novos hashes exigem rebind/admissão pelo owner do parent em fase própria.

## Cleanup, execução e parada

Runtime original retornou pid/pgid**70763**, childExit1, groupEmpty true, sem signal,
timeout, escalation ou spawnError; ESRCH do grupo reconfirmado. `execute` não expõe
PID dos processos npm/compilador; limite registrado, sem inventar IDs/rerun.
Nenhum Pool/DB/container/rede/proxy foi criado: witnesses PG/portas são não aplicáveis.

TMP dos gates removido na própria coleta. O collector de unit reteve inicialmente
scratch por encontrar `node-compile-cache`: **falha própria de instrumentação**,
não resíduo de Pool. Cleanup compensatório no mesmo task conferiu TMPDIR exato no
argv, configs vazios, paths regulares,408 hashes de arquivos próprios e census sem
processos; arquivou antes de remover a raiz exata. TMPs agora ausentes. Não se alega
que essa remoção já tinha ocorrido na primeira invocação. Nenhum output desconhecido
apagado; `.test-dist` e evidência gerada permanecem sob controle do pipeline original.

Execuções/motivos em `executions`: R1 inputs; R2 transformação/freeze; G1/G2 gates
novos por **finding** e código alterado; G3 primeira suite/preparo; R3 raw da falha;
R4 análise/cleanup e correção de metadata (**falha própria**: leitor esperava TAP,
mas recebeu spec; contagens corrigidas no mesmo raw); R5 metadata de fases/bindings;
selagem final apenas por hashes. Nenhum retry de produto/gate, retrabalho de prompt,
subagente/MCP midtask/novo supervisor/polling ou autofix.

Uma aplicação de patch dos metadados do relatório foi recusada por hunks fora de
ordem; reordenada sem alteração de fonte/gate/teste. **Falha própria**, não finding.

Escritas QA exclusivamente neste MD e `evidence/011-pg-owned-lint-delta-review.json`,
além de outputs nativos permitidos. QA parent, código, scripts/helpers/configs/pins,
story/plano/registro central não alterados. **Parada por dois findings reais; lote
devolvido ao coordenador/autores, sem SQL nem tentativa de contornar o runner.**

Memória consultada: **sim — QA6cec/FINALs e contratos anteriores reaproveitados;
nenhum resultado antigo foi usado como PASS do novo freeze**.
