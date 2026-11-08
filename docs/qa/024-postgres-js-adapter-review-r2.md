# Story024 / X02-04 — QA independente R2

**FAIL — `deliveryApproved: false`.** Lint **native0**, typecheck **native1**:
**145 diagnósticos locais em quatro arquivos de testes/helpers**. Early stop aplicado;
nenhum tooling, teste, build, SQL, witness ou consumidor executado nesta rodada.
Story continua **Review**, sem edição QA de story/ledger e sem Done.

Motivo novo: remediações **F024-R1-01/F024-R1-02** e candidato34 novo, não repetição
da R1 sobre o mesmo código. R1 FAIL e seus37 arquivos selados permanecem intactos.
Workdir exclusivo de todas as execuções:
`/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Provas: [`evidence/024-postgres-js-adapter/r2/`](evidence/024-postgres-js-adapter/r2/).

## Finding novo — F024-R2-01: typecheck bloqueado

**Prioridade alta; blocker de compilação/validação do candidato, não falha SQL
demonstrada.** Um único comando typecheck produziu todos os diagnósticos abaixo.
Agrupamento em lote, sem compiler adicional para investigar/corrigir cada item.

| Grupo / arquivo sob `packages/tenancy/` | Diagnósticos | Evidência e remediação bounded pelo autor |
| --- | ---: | --- |
| `tests/support/postgres-js-adapter-cases.ts` |137|133 TS2775: binding dinâmico `assert` em `:39` sem anotação explícita para assertion functions; mais TS2769`:283`, TS18047/TS2339`:433`, TS18046`:648` por narrowing insuficiente. Declarar tipagem sound e validar narrowing, sem cast que simule prova/relaxar strict. Preservar materialização autocontida do worker. |
| `tests/package-content.test.ts:1941–1950` |6|`validMembers` inexistente (2 TS2304); `authority` recebe metadata onde exige paths opcionais (TS2740/TS2345); `inspectCandidateArchive` recebe PackAuthority em vez de `{authority,npmPackRecord}` (2 TS2739). Reutilizar helpers de fixture/arquivo gzip e contexto de autoridade existentes, sem enfraquecer os negativos. |
| `tests/support/installed-consumer.ts:2410` |1|TS2554: `restoreInstalledNegativeSource(filename,source,sourceSha256)` fornece3 argumentos a função de2 em`:1327`. Reconciliar chamada com contrato existente e preservar restauração/hash; não editar guard/harness ou aceitar fonte não restaurada. |
| `tests/support/postgres-js-wire-witness.ts:158` |1|TS2345: listener `data` pode receber `string \| NonSharedBuffer`, gate exige Buffer. Validar/estreitar bytes reais no limite sem `setEncoding`, forjar Buffer ou alterar declarations/deps. |

Contagem por código: TS2775×133, TS2304×2, TS2739×2, TS2345×2,
TS2740/TS2554/TS2769/TS18047/TS2339/TS18046×1 cada, total145.
Todos são locais aos quatro paths admitidos, nenhum diagnóstico de produção ou
dependência apareceu nesse run. Não se atribui sua introdução à remediaçãoF02 sem
prova: **esta foi a primeira execução typecheck024**, R1 parou antes dele.

Remediação é do autor, nesses quatro arquivos; qualquer ampliação exige coordenação.
QA **não corrigiu** código, não compilou manualmente para contornar o guard e não
aplicou patch/waiver/supressão. Não inferir correção total de todos os diagnósticos
apenas por parecerem cascata do `assert`; novo candidato precisa de validação.

Native compiler **1**, wrapper/npm **1**, signal null, spawn/error null, stderr do
compiler vazio. Guard manteve `Current checker requires CLEAN/native0 (no waiver
fallback)`. Receipt fresco `.checked-typecheck.json` tem **admission PENDING**, não
CLEAN nem waiver. `typecheck-analysis.json` contém todas as tuplas e o record nativo.

## F01/F02 — estado independente

- **F024-R1-01:** sintoma bloqueante de lint **corrigido e validado**, zero warnings/
  errors em135 arquivos. Inspeção estática confirma envelopes de presença inclusive
  undefined, dedupe Object.is e decisão fora do finally nos pontos remediados.
  Isso não prova os caminhos adversos/runtime de cleanup, ainda não executados.
- **F024-R1-02: OPEN / NOT_MEASURED nesta R2.** Design024§12/ADR0015 emendados
  fornecem mecanismo causal test-only, não waiver. Quatro witnesses foram autorados,
  mas nenhum foi executado source ou instalado. Não aprovar por literal novo
  `COMMIT_ACK_LOSS_MEASURED` em source/fixture sintética. A API continua com ACKs
  individuais **NOT_EXPOSED**. Não é impossibilidade medida nem motivo para pedir
  novamente ownership exclusivo; é prova bloqueada pelo gate anterior.

Literal independente fixado em `wire-expectations-independent.json`, derivado
**do contrato§12, não do output/catálogo do candidato**:

| ID exigido source + instalado | Target / bytes / enviados | Oracle durante hold | Primário / gate |
| --- | --- | --- | --- |
| PJ04-WIRE-COMMIT-LOST-ACK |COMMIT /12 /0|committed, count1|sem work-primary; caller rejeita commit-unknown; BUSY|
| PJ04-WIRE-ROOT-ROLLBACK-ERROR |ROLLBACK /14 /0|count0 + INSERT mesmoPK rolled back|Error por identidade primeiro, secundário distinto; QUARANTINING|
| PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED |ROLLBACK /14 /0|count0 + mesmo probe|índice0 presente/undefined, secundário distinto; QUARANTINING|
| PJ04-WIRE-CHILD-RECOVERY |ROLLBACK /14 /0|child rollback + mesmo probe|sentinel primeiro, secundário distinto; parent catch não neutraliza taint; BUSY|

Ordem exigida: armed→frame-held→oracle-confirmed→gate-denied→pair-dropped→
api-rejected→stats-zero→next-tenant-clean→baseline-restored→witness-closed.
Pending confirmado durante hold, zero byte do C completo e suffix retidos,
drain/close/stats0 antes de reuse e novo PID são requisitos, não observações desta QA.
Design fixa **24 roots por lane completa**:19 anteriores +4 victims +1 oracle.
Nesta R2: **0 roots**,0 witnesses medidos. A aresta de precedência child/root de
transaction.ts segue pendente de assert real, sem declarar defect/PASS por leitura.
Contraprovas de fragmentação/bounds/backpressure/terminal/privacidade e schemas
também não rodaram; bytes sintéticos não seriam prova de isolamento mesmo passando.

## Freeze e grafo

- Usada a seção exata **“Manifest novo candidato F02 — 34 inputs, não substitui R1”**
  no final do delivery024. **34/34 iguais antes/depois**, agregado
  `a2372178fd969d39e3ed1e610ea5204f289a6b3ac0a0151505ac537f8162632f`.
  Não foi confundido com freeze32R1 ou parcial12. Algoritmo path+NUL+SHA256+LF ordenado.
- Core022 **21/21 preservado**, digest
  `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`;
  **sete fontes de produção postgres-js iguais à R1**, sem reabertura implícita.
- Snapshot global **184 inputs**, incluindo os quatro docs normativos024:
  `4a3a8c5560dd5ac45a02de0221a41d215202b61798a54a03e996a9f908233ae5`.
  Antes/depois idênticos; deltas de código contraR1 somente inputs34 admitidos.
- **10012 arquivos de dependências preservados**, digest
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Patches020/022 inspecionados **PATCHED→PATCHED/action inspect**, não reaplicados.
- Checker fresco: snapshot **10173 inputs**, **1278 arquivos listados** no grafo.
  strict/EOPT/noEmit/noEmitOnError true, skipLibCheck false, NodeNext preservados.
  Nenhum negativo/flag removido para avançar; removed/repaired instalados não executados.
- Pins físicos: postgres4.1.0, Drizzle1.0.0-rc.5, pg/@typespg8.23.1,
  TypeScript7.0.2, Nest12.3.3, mysql2@3.24.6. Node26.13.0/npm11.20.0 medidos.
  MySQL segue auxiliar dev-only da fixture; nenhuma alegação de ausência física
  nessa fixture. Lanes físicas de ausência não foram instaladas/medidas nesta R2.

Provas: `before/after-freeze.json`, `before/after-dependencies.json`,
`dependencies-preserved.json`, `physical-versions.json`, `typecheck-analysis.json`.
Receipts build/test copiados automaticamente no snapshot de outputs são
**históricos**, não emissões frescas024; somente typecheck tem record novo PENDING.

## Comandos, ambiente e motivos

Reutilizados coletor/leitorR1 e cadeia023/R1–022/R6 selados; supervisor existente,
runtime absoluto `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node` e `npm`,
PATH pinado, HOME/TMPDIR/cache/npmrc owned e saneados, sem DSN/secrets herdados.
Budget900000ms existente, timeout externo0/background notificado, sem polling.

| Execução | Motivo | UTC em08/11/2026 | Native/child exit | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade |05:49:16.199–16.520|0/0; v26.13.0|10189|
| `npm --version` | Identidade |05:49:16.522–16.772|0/0;11.20.0|10191|
| `npm run lint` | Código remediado, verificarF01 |05:49:21.319–22.027|0/0;0 warnings/errors|10282|
| `npm run typecheck` | Primeira tipagem global024 |05:49:22.085–24.321|**1/1**,145 diagnósticos|10328|

Native tsc interno protocolar: `node node_modules/typescript/bin/tsc -p
tsconfig.json --pretty false --locale en --noEmit --listFiles`, cwd pacote,
05:49:22.915–24.110Z, **exit1**. `--showConfig` interno native0 é inspeção, não PASS.

**NOT_RUN após falha:** tooling, npm test, build, test:postgres-js-adapter,
test:consumer, example com artifact. Nenhum tgz novo, identidade dev/ino/hash/SRI,
fresh install, `assertInstalledReport`/`checkRetainedEmissions` executado ou sentinela
pg instalada nova a aprovar. Sem replayB3/fullSQL023/HTTP, install no workspace,
upgrade, edição de deps, subagente, DevOps, commit/push/PR/merge/publicação.

`execution-summary.json` preserva argv/env/UTC/exits/hashes; stdout typecheck SHA256
`9a0e59023ac1c251f4a625d7ed444d52ea7ec07701603d315b92d503233365ed`,
stderr SHA256 `56dfaf726f38d554542a19e14bc4c75ac1b89bbcb4e606933c09fd171b93b3ea`.
Brutos integrais em `typecheck.stdout.log`/`.stderr.log`; aviso de atualização npm
foi ignorado, nenhum upgrade. Supervisor sem timeout/escalation/spawn failure.

Uma rodada R2 por **finding/código novo**; zero rerun dentro da rodada. Leituras,
snapshots, agregação de diagnósticos e cleanup/seal são instrumentação, não testes
repetidos. Nenhuma falha própria de instrumentação ou retrabalho de prompt nesta R2.

## AC01–AC18

| AC | Estado independente R2 |
| --- | --- |
| AC01 TYPE | **FAIL gate global**:145 diagnósticos locais; sem validação instalada. |
| AC02 CAPTURE | BLOCKED; testes de captura não executados. |
| AC03 AUTH | BLOCKED; acquire0/races/reauthorize não medidos. |
| AC04 SETUP | BLOCKED; faults, omitted/preflight e ACK não executados. |
| AC05 DATA | BLOCKED; nenhum PostgreSQL024/role/policy/oracle/CRUD medido. |
| AC06 PREPARE | BLOCKED; true/false/catalog/codecs/reuse não medidos. |
| AC07 NESTED | BLOCKED; transitive orphan/drain não executados. |
| AC08 PRIMARY | BLOCKED; F02 recovery/undefined/secondary sem medição. |
| AC09 FAULT | BLOCKED; transporte/timeout/COMMIT/rollback024 não executados. |
| AC10 UNKNOWN | **NOT_MEASURED R2**; código causal novo não é resultado. |
| AC11 OWN | BLOCKED; claim/tombstone/ports não executados. |
| AC12 GATE | BLOCKED; quarantine/native callback race/close stats não medidos. |
| AC13 CONCURRENT | BLOCKED; Sqls dedicados victim/witness não criados. |
| AC14 SHUTDOWN | BLOCKED; busy/auth tardia/end separado não exercitados. |
| AC15 SEMANTICS | BLOCKED; OIDs/raw/schema/timezone não medidos. |
| AC16 PACK | BLOCKED; export/fixture declarations sem build/instalação/contraprovas. |
| AC17 CLEANUP | BLOCKED produto; cleanup da execução QA confirmado abaixo. |
| AC18 PG-SENTINEL | BLOCKED; core21 preservado não substitui sentinela instalada fresh. |

## Cleanup e retenção

**Cleanup satisfeito nesta execução:** quatro grupos owned **10189,10191,10282,10328**
vazios pelo supervisor e independentemente ausentes por readonly `kill(-PGID,0)`
com ESRCH. Quatro scratches identificados por paths/dev/ino ausentes; detalhes em
`cleanup-runtime.json`. Workspace lease e lease de patch ausentes; staging residue0.

Criados: **Sql pools0, sockets0, TCP proxies0, listeners0, containers0, networks0,
install roots0, workspace leases0**. Zero IDs runtime/DB novos a limpar; nenhum
cleanup por prefixo/unowned. Outputs/receipts normais persistem intencionalmente.
Cleanup QA não é prova de24 closes/stats/sessões do adapter, que não executou.

**HISTORY_RETAINED / NOT_REEXECUTED:** R1 FAIL selada37,022/R6 scoped,023/R1 prepared
source, patches020/022. Nenhum PASS histórico promovido a024 ou ao novo artefato.
Docs consultadas/reaproveitadas da tarefa: PostgreSQL18 protocol formats/flow,
README postgres4.1.0 versionado via grounded-docs do coordenador, Node net e fontes
locais DrizzleRC.5/pins. Nenhuma nova API externa implementada ou consulta própria
de docs alegada. **Memória consultada: sim**, briefing/query já disponíveis e resumo
do coordenador/R1 reutilizados; nenhum handoff de outra frente consumido.

**STOP:** FAIL independente com cleanup confirmado, F02 aberto e F024-R2-01 entregue
ao coordenador para remediação. Não despachar fixer, autoaprovar ou transicionar story.
