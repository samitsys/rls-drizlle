# Story024 / X02-04 — QA independente R5

**FAIL — `deliveryApproved: false`.** Cinco gates comuns frescos **native0**:
lint, typecheck CLEAN, tooling29/29, units2220/2220 e build CLEAN. A primeira lane
real `test:postgres-js-adapter` falhou **native1**, com `failed:true,result:null`.
Consumer/example interrompidos antes de iniciar. Não existe aprovação integral,
F02 medido ou suporte instalado024. Story permanece **Review**; ledger/status intocados.

Workdir exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Provas: [`evidence/024-postgres-js-adapter/r5/`](evidence/024-postgres-js-adapter/r5/).
Motivo novo: F024-R4-01 e dois deltas de código; não rerun do mesmo código.
R1–R4 selados preservados:37/49/76/73 arquivos, sem reclassificação histórica.

## F024-R5-01 — lane real falha e descarta a evidência causal/parcial

**Prioridade alta, blocker runtime/evidência.** Não é falha do compiler, supervisor
ou parser QA: pretest CLEAN/native0, processo real entrou na fixture PostgreSQL,
encerrou com native1, sem signal/timeout/escalation. stderr contém apenas
`POSTGRES_JS_ADAPTER_FAILED` e lifecycle npm. Raw preservado integralmente.

Observado:
- PostgreSQL **18.6**, Docker29.6.1, `postgres:18.6-alpine`, linux/arm64, image digest
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
- Fixture owned/run `fba3818aed254117df8f34e62e707cd9`, oracleRows10 registrado,
  cleanup container/network true. Isso evidencia baseline da fixture, **não** oracle
  final, role efetiva do trabalho ou isolamento do adapter.
- `result:null`: nenhum facts/protocolWitnesses/resources completo sobreviveu no
  report. Não há prova de quantos Sqls foram criados, quais casos/witnesses foram
  tentados, estatísticas finais ou razão primária. **Não assumir0 nem24 roots**.

**Causa original da falha SQL/setup/work: não determinada pelos brutos disponíveis.**
Não atribuir a lost-ACK, child race, codec, role ou driver sem observação. Uma
execução parcial pode ter ocorrido; NOT_DEMONSTRATED não significa “nenhum caso
tentado”. Não foi feito replay para descobrir a razão.

Gap estático que impede diagnóstico/conclusão:
`packages/tenancy/tests/postgres-js-adapter.integration.ts:23` só atribui resultado
após fulfillment integral do helper;`:27` captura razões sem projection saneada;
`:38–40` publica somente result-or-null, fixture e mensagem fixa. Assim, falha
antes da atribuição perde case/stage e snapshots parciais, inclusive de cleanup.
Não expor SQL/params/DSN/payload/auth ou erro bruto é correto; apagar toda a
proveniência causal **não** permite fechar a matriz de segurança.

Remediação bounded pelo autor/coordenador, **não aplicada pela QA**:
`packages/tenancy/tests/postgres-js-adapter.integration.ts` e
`tests/support/postgres-js-adapter-cases.ts` sob `packages/tenancy/`; eventual witness
privado/schema de evidência024 só com reconciliação de allowlist. Preservar em falha
stage/caseId fechado, categoria/código allowlisted, flags de identidade/ordem dos
reasons no processo e inventário owned parcial (roots/settlement/stats/pairs/listener).
Reter progresso também se falhar setup/oracle antes do corpus. Conservar primário
inclusive undefined e todos os teardowns. Investigar então a razão efetiva sem
afrouxar assertion, ordenar erros artificialmente, falsificar completed ou
reinterpretar failure como limite aceito. **Não reabrir produção7/core21 por
suposição** nem logar secrets. Novo runtime precisa de motivo/candidato corrigido,
não replay idêntico autorizado por este parecer.

Provas: `source-lane-report.json`, `source-finding-analysis.json`,
`postgres-js-adapter.stdout.log` SHA256
`1bb4635cfcde99280cdf000b6efaf4cac6151fab831e59abd483698803bf0170`,
stderr SHA256 `6a9beebc895f66d08217a91de75875fb275424b4d0320bde0b063b723bec534e`.

## Findings anteriores e limites

- **F024-R4-01 CLOSED no escopo reportado:** positivo retained022 passou antes
  das mutações. JSON+umLF, Unicode escape válido e whitespace>8192 positivos;
  framing/controles/prefix/suffix/JSON/schema/driver/hash/cleanup/snapshot/ordem
  adversos efetivamente testados, digest de stdout mutado recalculado. Bound8MiB
  local e `text` global preservado. Não é receipt instalado real.
- **F024-R3-01** permanece resolvido com positivo completo e contraprovas de
  locality exata,14 negativos024 e contracts legados23/11; nenhum prefixo amplo.
- **F024-R2-01** permanece resolvido: zero diagnósticos/CLEAN/native0; F01/lint e
  unidades de presença/identity/ports continuam passando.
- **F024-R1-02 OPEN / NOT_DEMONSTRATED**:9 parser units sintéticos passaram, mas
  a lane real não produziu os quatro records completos. Nenhum PASS F02, source ou
  instalado. Individual public ACKs continua NOT_EXPOSED; caller de lost COMMIT ACK
  não pode receber garantia de rollback, mesmo se um oracle futuro provar commit.

Expectativas independentes R2 reaproveitadas, SHA256
`63802e1b9117eb75da5057ddcfc1af7e613f4069b0f13a367b0da5249e794b84`:
quatro PJ04-WIRE-COMMIT-LOST-ACK/ROOT-ROLLBACK-ERROR/ROOT-ROLLBACK-UNDEFINED/
CHILD-RECOVERY, C12/14 bytes integral retido antes de0 forward e suffix contido,
pending→oracle→gate→drop causal, commit1 ou rollback0+samePK probe, primário
Object.is/undefined index0 presente +secondary distinto, child taint não capturável,
drain/close/stats0→novoPID/tenant limpo e sequência§12 completa. Esperado24 roots
por lane completa, **quantidade real desta falha não exposta**. Sem waiver ou nova
pergunta de ownership. Unit/probe/tipo não substitui nenhuma dessas provas.

## Freeze, deps, grafo e emissão

- Manifest exato **“Manifest candidato R5 — 34 inputs após F024-R4-01”**:
  34/34 iguais antes/depois, agregado
  `aac38f4cd2cc0e4e943601f57018d8de0bb98c2312f525fea20040e65f1d79b6`.
- Dois deltas autorizados contraR4; produção7/core21 intactos. Core digest
  `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
- Snapshot184 inputs/docs atuais antes/depois iguais:
  `be9bff28141084f0298b470685638afe67cb75da4154090f0214f4bdad2b6bc2`.
- Dependências10012 arquivos iguais:
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Recipes020/022 apenas inspecionadas PATCHED→PATCHED no workspace; sem upgrade,
  install/repatch físico, supressão/waiver ou modificação de config.
- Checker10173 inputs/1278 arquivos de grafo, strict/EOPT/noEmitOnError true,
  skipLibCheck false, NodeNext, accepted/unexpected0. Node26.13.0/npm11.20.0 medidos;
  TS7.0.2/Drizzle1.0.0-rc.5/postgres4.1.0/pg e types8.23.1/Nest12.3.3/mysql2@3.24.6
  físicos preservados. MySQL é dev-only, não nova dependência runtime ou conexão.
- Pretest units108/build94/pretest source108 outputs com hashes atuais conferidos.
  Cada full/target/emitter/wrapper CLEAN/native0; negativos source removed16/native1
  e repaired16×TS2578/native1 mantidos. Source pretest recompila protocolarmente,
  não é rerun da lane. Build bin/exports passou guard normal; **pacote instalado e
  ausência física de peers nas lanes ainda não medidos**.
- Receipt test revogado pelo runner após source1, staging/leases ausentes. Build
  é novo nesta R5, não receipt antigo promovido. Nenhum .test-dist test executado
  diretamente; o leitor de ausência importou somente harness readonly já emitido,
  sem SQL/lane, como no leitor023 selado.

Provas: before/after-freeze/dependencies, `scope-analysis.json`,
`typecheck-analysis.json`, `preparations-analysis.json`. Históricos não substituídos.

## Execuções e exits — uma sequência por código novo

Node/npm absolutos em `/Users/satanare/.nvm/versions/node/v26.13.0/bin/`, PATH
pinado, HOME/TMPDIR/cache/npmrc owned e saneados, sem DSN/secrets herdados.
Coletores/supervisor/leitores selados anteriores reutilizados, budgets900000ms,
outer timeout0/background notificado, sem polling. Sem timeout/escalation/signals.

| Comando | Motivo | UTC08/11/2026 | Native/child | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade |06:39:55.252–55.565|0/0|40963|
| `npm --version` | Identidade |06:39:55.567–55.812|0/0|40965|
| `npm run lint` | Candidato remediado |06:40:01.800–02.397|0/0|41073|
| `npm run typecheck` | Tipos globais |06:40:02.440–04.808|0/0 CLEAN|41121|
| `npm run test:tooling` | Guards/recipes |06:40:04.842–06:41:34.378|0/0;29/29|41179|
| `npm test` | Positivo/contraprovas F4 +regressões |06:41:34.455–06:42:35.889|0/0;2220/2220|42177|
| `npm run build` | Primeira emissão build024 admitida |06:42:35.935–42.454|0/0 CLEAN|43125|
| `npm run test:postgres-js-adapter` | Primeira lane real024 admitida |06:42:42.489–54.534|**1/1**|43241|
| `node R5/verify-absence.mjs` | Apenas Docker ls dos dois IDs owned |06:44:48.873–49.250|0/0;ausentes|44458|

Inner units42315 native0; source43342 native1; ambos groupEmpty, signal/spawnError/
stopReason null. Argv/env/UTC/native exits/raw hashes em execution-summary e
launch/invocation/supervisor JSONs. Stdout/stderr íntegros preservados.

**NOT_RUN:** consumer/example. Nenhum tgz R5/path/dev/ino/SRI novo, instalação,
assertInstalledReport/checkRetainedEmissions real ou sentinela pg instalada a
aprovar. Adaptadores de monitor/validator instalados foram preparados na evidência,
**não executados**. Sem fullSQL023/HTTP/B3 replay. Nenhum rerun para diagnosticar
source1; leitura/análise de raws e checagem de ausência não são reruns de produto.
Sem falha própria de instrumentação ou retrabalho de prompt nesta R5.

## AC01–AC18

| AC | Estado independente R5 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos efetivos; instalado pendente. |
| AC02 CAPTURE | Units passaram; corpus real não produziu evidência por caso. |
| AC03 AUTH | Units passed; acquire0/composição/reentry reais não demonstrados. |
| AC04 SETUP | Unit ACK passou; setup/resíduo/setters reais sem report completo. |
| AC05 DATA | **Lane real FAIL/inconclusiva por caso**; só baseline fixture10 confirmado. |
| AC06 PREPARE | Não demonstrado por registros reais; não herdar023. |
| AC07 NESTED | Não demonstrado: nesting/orphan/drain causal sem registros. |
| AC08 PRIMARY | Units identity/undefined passaram; F02/recovery real não demonstrado. |
| AC09 FAULT | Não demonstrado por caso/outcome/cleanup real. |
| AC10 UNKNOWN | **NOT_DEMONSTRATED**: quatro records ausentes; tentativas parciais desconhecidas. |
| AC11 OWN | Units passaram; faults/contadores reais não expostos na falha. |
| AC12 GATE | Unit ports passaram; callback/native race/gate real não comprovado. |
| AC13 CONCURRENT | Victim/witness real não demonstrado; sem contagem presumida. |
| AC14 SHUTDOWN | Units passed; lifecycle SQL/end separado não comprovado pelo report. |
| AC15 SEMANTICS | Codecs/OIDs reais não demonstrados por registros desta falha. |
| AC16 PACK | Build/guards/unit validators PASS; instalado bloqueado, não AC completo. |
| AC17 CLEANUP | **Infra física ausente; drain/close/stats0 do adapter UNCONFIRMED.** |
| AC18 PG-SENTINEL | Core21 igual; installed fresh não executado. |

## Cleanup — físico confirmado, sem certificar cleanup do adapter

**Mesma execução:** nove grupos externos40963,40965,41073,41121,41179,42177,43125,
43241,44458 +inner42315/43342, todos vazios pelo supervisor e independentemente
ausentes por readonly kill(-PGID,0)=ESRCH. Nove launcher scratches/dev/ino/árvores
efêmeras, três stagings de emissão, leases workspace/patch ausentes. Scratch do
leitor Docker descartado em finally, dispose confirmado. Sem resíduo owned aberto.

Fixture run `fba3818aed254117df8f34e62e707cd9`, **um container e uma network**
criados/removidos pelo harness e independentemente consultados por IDs completos:

- Container `9725f895f2a149c7e118d566ae31c861ebe3b6b7c655ee5a0a87ab3de8f5b183`.
- Network `c1a235513047d03e85a3afba73e59cbf9728ec70beb3cd17f9b03e7cbfcb857b`.

Ambos `ls --filter id=<ID>` native0/saída vazia. Nenhuma limpeza adicional Docker,
prefix prune, recurso desconhecido ou banco externo tocado. Desaparecimento do
container/grupos elimina backends/sockets físicos desses owners; **não comprova
que callbacks/children drenaram ou Sql.close/stats0 foram confirmados antes do
teardown da fixture**. Source root/pair/listener counts são UNKNOWN, não zero/24.
Units anteriores criaram sete Sql lazy sem acquire com end awaited; instalação0.
Outputs normais/receipts permitidos/evidências persistem intencionalmente.

Provas: `cleanup-runtime.json`, `cleanup-processes.json`,
`independent-resource-absence.json`, `source-lane-report.json`. Cleanup físico QA
satisfeito, produto/AC17 não aprovado; falha e outcome SQL não apagados pelo teardown.

HISTORY_RETAINED/NOT_REEXECUTED: R1–R4 FAIL,022/R6 scoped,023 prepared source,
recipes020/022. **Memória consultada: sim**, briefing/query/contexto do coordenador/
QAs e oracle independenteR2 reutilizados; sem handoff antigo ou redescoberta B3.
Docs reaproveitadas: PostgreSQL18 protocol formats/flow, README postgres4.1.0
versionado e Node net via grounded-docs do coordenador, contratos locais/pins
DrizzleRC.5. Sem API externa de produto implementada nem consulta própria nova
alegada; readers reaproveitam mecanismos já validados.

**STOP:** FAIL independente e cleanup físico satisfeito; findingF024-R5-01 e
limitações causais devolvidos ao coordenador. Nenhum fixer/subagente/DevOps,
source fix, alteração story/ledger, commit/push/merge/PR/publicação ou autoaprovação.
