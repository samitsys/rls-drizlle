# QA019/X01 — recuperação autorizada R3/recovery1

Data: **06/11/2026**. **CONCERNS — BLOCKED_TEST_CONTRACT; entrega não aprovada.**
A omissão QA-INSTR-R3-01 foi recuperada com os handoffs reconciliados, mas doctor
agora encontrou dois testes legados incompatíveis com o contrato X01 congelado.
Não se confirmou novo defeito funcional de RLS/CLI. A suíte falhou e revogou o
receipt; faltam positivos PG X01/bin instalado, portanto não há aceite experimental.

## Escopo e proveniência

- **Recuperação explícita da falha própria de instrumentação**, não rodada geral,
  mudança de produto, novo freeze ou repetição autorizada dos quatro gates.
- WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- Mesmo freeze30 R3, conferido antes/depois:
  `495c92fc5cdefe8cba5a1d85a30644d4d81823e433f6e76b237618e39f294312`.
  Mesmo array `{path,sha256}` ordenado por path, JSON compacto UTF-8 sem LF.
- **95 arquivos históricos R1/R2/R3** conferidos intactos.24 paths protegidos de
  config/root/drizzle/nest/context também inalterados. Nenhuma edição de fonte,
  testes, manifests, pins, story/ledger ou parent018/consumidor externo; nenhum subagente.
- Handoffs reconciliados pelo coordenador e conferidos antes da invocação:
  - `DOCTOR013_PROD_MAIN_SHA256=5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692`;
    `src/cli/main.ts` byte-idêntico ao HEADbaseline autorizado.
  - `DOCTOR013_HOST_FIX_SHA256=0feba459ce720692e3debb95ce4429a8ef52b4d8e8d01e465cd5ca6d3ea51988`;
    `tests/support/rls-fixture.ts`, final PG remediado do freeze R3.
  Prefixo `packages/tenancy/` nos dois paths. Digests não são segredos nem aprovação
  autoemitida pela QA; foram fornecidos/reconciliados explicitamente pelo coordenador.

Antes de compiler/runtime foram completadas as leituras dos entrypoints/runners:
`compile-checked.mjs`, `run-tests.mjs`, `run-consumer.mjs`, `run-example.mjs`,
`doctor.integration.ts`, `cli-x01.integration.ts`, `installed-consumer.integration.ts`;
partes já lidas nesta sessão foram reutilizadas, inclusive contrato de ambiente
fechado, autoridade/pack/copier/fixtures, readiness e guards de cleanup.
No suporte instalado, examinados também os caminhos de materialização hash-pinned,
install/ci/emissão, execução do bin real, resultados parciais e teardown.

Finais desta recuperação:
`docs/qa/evidence/019-cli-expansion-x01-r3-recovery1.json` e esta revisão.
Brutos/receipts/manifestos/coletores focais em
`docs/qa/evidence/019-cli-expansion-x01/r3-recovery1/`.

## Gates R3 reutilizados — nenhum reexecutado

Os hashes de cada log/receipt reutilizado estão em `freeze-before.json.reusedR3Gates`.
R3 foi executada sobre exatamente os mesmos bytes e permanece evidência corrente:

| Gate R3 reutilizado | Native exit / fato preservado |
| --- | --- |
| `npm run lint` | **0**, zero warnings/errors |
| `npm run typecheck` | **1**, exatos quatro TS2420 admitidos, unexpected0 |
| `npm test` | **0,1043/1043**, fail0/cancel0/skip0 |
| `npm run build` | **0 wrapper**, checker1/emitter2 condicionados |

**Não houve rerun de lint, typecheck, npm test, build ou da suíte1043** nesta
recuperação. Não é TSC/G3/G4/G5 strict PASS. Node26.13.0/npm11.20.0/TS7.0.2,
pg8.23.1, Nest12.3.3, Drizzle1.0.0-rc.5 e mysql2dev3.24.6 preservados.

## Execuções novas, estritamente delimitadas

| Operação | Native exit / evidência |
| --- | --- |
| `verifyReceipt(undefined,'build')` via tooling existente — leitura/freshness/identidade de compilador/outputs | **0**; receipt válido e SHA idêntico ao build R3. Não compila projeto nem regenera build; `build-receipt-verification.json` |
| `node packages/tenancy/scripts/compile-checked.mjs test` — única preparação inevitável expressamente autorizada | **0 wrapper**, full1/target1/emitter2; somente quatro TS2420, unexpected0, `WAIVER_APPLIED`; `prepare.log`/`prepare-checked-test-last.json` |
| `node packages/tenancy/scripts/run-tests.mjs doctor` com os dois hashes no env controlado — recuperação do run anterior sem produto/DB | **1**, **159/162**, fail3/cancel0/skip0; `doctor.log` |

Preparação e repetição de doctor são classificadas **FALHA PRÓPRIA DE
INSTRUMENTAÇÃO QA-INSTR-R3-01**, não finding/código novo. Não foi copiado receipt
antigo. A preparação normal produziu um novo receipt com strict/EOPTtrue,
skipLibCheckfalse, checker native1/emitter2 e16 negativos locais perturbados/reparados.
Units runtime não foram executados de novo. **23+11 negativos instalados
preservados, ainda não executados**.

Supervisor009 e coletor R1 reutilizados em cópia focal; ambiente fechado, cwd ROOT
absoluto, Node26/PATH fixos e HOME/TMPDIR/cache/npmrc próprios. Os dois nomes
DOCTOR013 foram adicionados **apenas ao env de doctor**, com confronto dos digests
fornecidos contra arquivos reais. Sem .env, DSN/PG*/segredos herdados, alteração do
interlock, offline-only, known-bad host ou bypass de autoridade.

## Resultado doctor e finding consolidado

**159/162** inclui **dois testes folha reprovados + seu pai**, não três bugs.
As matrizes conectadas passaram integralmente:

- **37/37 casos V1**, incluindo baseline text/uuid/override, privilégios, metadata,
  dependências, policies, autenticação e superfícies desconhecidas.
- **24/24 casos V2**,12 casos em cada ambiente18.6 Alpine/Debian, cinco tabelas
  protegidas, baseline e contraprovas fechadas.

### X01-REC1-01 — MEDIUM — teste legado aplica schema1 a novos comandos X01

- **Categoria/owner:** descompasso de contrato do teste de integração; owner de
  `packages/tenancy/tests/doctor.integration.ts`. Path fora da allowlist de escrita
  QA; qualquer ajuste depende do coordenador, não foi aplicado aqui.
- **Path:** `doctor.integration.ts:98–100,321–342`.
- **Esperado pela spec:** desenho019:44–46 exige schema3 inclusive para erro de
  argv de `init`/`check` reconhecidos. `inventory`/`doctor` continuam1/2. Não mudar o
  produto para voltar a tratar `init`/`check` como comandos desconhecidos.
- **Atual no teste:** a lista `invalidArgv` inclui `['init']` e `['check']` (índices2/3),
  acrescenta `--json` e chama `assertJsonReport` legado, cuja raiz fechada proíbe
  `details` e cujo schema default é1. O output novo inclui `details`, conforme
  encaminhamento X01 em `src/cli/index.ts:50–56,106–109`.
- **Prova executada:** `doctor.log:372–429`: duas divergências de chaves com
  **`+ 'details'`**, nos casos invalid argv2/3. O teste falha na raiz antes de chegar
  à assertiva de versão; portanto não se inventou captura numérica do schema que
  o log não reteve. Contrato schema3 confirmado pela spec/fonte e units R3 atuais.
- **Impacto real:** o runner de regressão retorna1 e revoga o receipt, impedindo
  as lanes PG X01 e instalação restantes. Não é falha de coleta, nem regressão
  demonstrada do comportamento CLI; é integração de teste não reconciliada com a
  expansão autorizada. Não deve ser “corrigida” removendo `details`, relaxando
  validators ou reduzindo assertivas de `inventory`/`doctor`.

**Novos defeitos funcionais de produto confirmados:0.** Este finding da suíte é
real e delimitado; ausência de pacote instalado não é convertida em PASS.
Omissão QA-INSTR-R3-01 mitigada: os dois interlocks efetivamente passaram e houve
execução real, não flags usadas para saltar prerequisites.

## Parada obrigatória e findings anteriores

Após a falha de doctor, o runner009 **revogou novamente o receipt de testes**.
Ausência conferida. Não houve retry de doctor, segunda preparação, gate geral,
restauração de receipt ou JS direto. Assim:

| Lane restante | Resultado |
| --- | --- |
| `cli-x01` | **NOT_RUN/BLOCKED**, receipt revogado |
| `test:consumer` | **NOT_RUN/BLOCKED**, autoridade exige receipts atuais |
| Exemplo com mesmo novo tgz | **NOT_RUN/BLOCKED**, nenhum candidato produzido |

**artifactSha256:null.** Nenhum pack/instalação/tgz novo;08d00b5a… não utilizado.
As duas lacunas instaladas `K-X01-MISSING-AFTER`/`K-X01-CLEANUP` continuam
**BLOCKED/UPSTREAM_BLOCKED**, não contadas PASS. Nenhum resultado global instalado
foi produzido nesta recuperação; não inventar `BLOCKED_EXPERIMENTAL` executado.
Elas não causaram esta parada: o runner interrompeu antes de toda a lane instalada.

- `X01-R2-01`: resolução de compilação R3 preservada; nenhuma regressão TS nova.
- `X01-R1-02`: lint R3 verde reutilizado, sem reabrir warnings resolvidos.
- `X01-R1-01`: corrigido em fonte, **ainda pendente de positivo PG X01 e instalado**.
  Doctor é catálogo e não exerce o ACK LOCK/probe A/B.61 fixtures doctor verdes
  não provam multiconjunto/missing-after do comando probe.

## AC1–10 — parecer integrado, distinguindo reuso de execução nova

| AC | Evidência e limite atuais |
| --- | --- |
| **1** | **Parcial.** Units R3 legacy/schema/help reutilizados +37 V1/24 V2 doctor conectados novos verdes. Suíte global não verde por `X01-REC1-01`; pacote/bin instalado pendente. Não é regressão dos relatórios reais inventory/doctor demonstrada. |
| **2** | **Source verificado, instalado pendente.** Units R3 de argv/JSON/limites/pré-validação válidos; testes de erro de entrada doctor passaram salvo duas expectativas obsoletas de novos comandos. Sem prova nova de zero sessões batch inválido PG X01. |
| **3** | **Source/FS R3 verificados.** Goldens independentes/render/preview reutilizados. Nenhuma execução nova de SQL gerado em harness X01 ou bin instalado. |
| **4** | **Source/FS R3 verificados, instalado pendente.** Conflitos/overwrite/links/inode/FIFO/partial/close/cleanup sem rerun e sem alteração; nenhum bin instalado exercitado. |
| **5** | **Source/FS R3 verificados, instalado pendente.** Tamper+hash, intenção externa e comparação de bytes reutilizados; não há prova instalada nova. |
| **6** | **PENDING_REQUIRED_POSITIVE_PROOF.** Guards de catálogo doctor V1/V2 passaram, mas não substituem probe A/B de conteúdo distinto/multiset/missing-before/after com GUCs LOCAL reais. ACK corrigido não foi exercitado pela lane X01. |
| **7** | **Parcial.** Units batch R3 válidos; FIFO/concurrency/deadline/cancel/batch positivo com probes atuais não executados. |
| **8** | **Parcial.** Units R3 válidos;12 casos PG indexes da R1 continuam históricos, sem novo bin instalado. |
| **9** | **Parcial.** Canários/privacy doctor novos V1/V2 e cleanup61 fixtures comprovados; units FS R3 reutilizados. Sem sinal conectado/probe/cleanup do pacote instalado; não prometer cancelamento SQL em execução. |
| **10** | **BLOCKED.** Proveniência/gates R3/receipt novo/doctor reais documentados, mas sem lane X01/novo tgz/mesmo digest instalado/23+11 negativos instalados. Não é aceite do candidato. |

## Cleanup — mesma execução, inclusive após testes falhos

- Dois grupos externos próprios (prepare/doctor) e o grupo interno doctor:
  **groupEmpty:true**, sem sinal/escalation/deadline/spawnError.
- **61 fixtures,61 containerIds +61 networkIds retidos** a partir dos logs sanitizados
  existentes, todos com `containerAbsent:true/networkAbsent:true`, primary/pool/
  cleanupErrornull.37 hosts V1 drenados e24 hosts contextuais encerrados,
  leases/clientes devolvidos. `assertOwnedAbsent` executou consultas por cada ID
  capturado após o cleanup (`doctor.integration.ts:737–744,864,1016`).
- Evidência derivada sem replay:
  `r3-recovery1/doctor-owned-resources.json`, ligada às linhas do bruto. Nenhuma
  enumeração externa adicional ou remoção de IDs desconhecidos.
- **7 ausências locais** conferidas: staging/negativos da preparação, raízes
  temporárias prepare/doctor/verify-build, lease e receipt test revogado.
  `dist/.test-dist` e receipt build R3 permanecem outputs normais ignorados; build
  receipt SHA inalterado. Logs antigos/R1 IDs não foram recapturados/reexecutados.
- Sem registry write, publicação, recurso remoto existente, instalação WT,
  commit/push/PR ou alteração de permissões/config global.

## Execuções, memória e documentação

**Reuso:** quatro gates e1043 units R3, hashes e freeze iguais. **Novo:** uma
verificação read-only do receipt build + uma preparação test + uma lane doctor.
As duas repetições inevitáveis são **falha própria de instrumentação**, não
“finding/código novo”. Não houve retry dentro da recuperação; nenhuma falha nova
de coleta/parser, nenhum retrabalho de prompt, nenhum agente extra.

**Memória consultada: sim**, contexto desta mesma sessão: guards013/014,
015–017/ADR0010 e finais históricos. Handoffs desta invocação vieram da reconciliação
explícita atual do coordenador, não de memória tratada como autoridade.
Nenhuma sessão paralela reivindicada.

Docs grounded reutilizadas da mesma tarefa: Node26.13.0, pg8.23.1 Client/fonte da
tag e PostgreSQL18/runtime18.6. Nenhuma biblioteca/API nova implementada ou suporte
ampliado. Interlocks/autoridade/copier foram lidos no código atual, não inventados.
READ ONLY/catalog não é prova de auth/membership, isolamento de writes ou segurança
contra admin/DDL concorrente; wire faults não seriam vazamento físico.

Encerrado no bloqueio real do runner, sem correção QA. Coordenador recebe um
finding consolidado de contrato de teste e controla qualquer autorização seguinte;
esta entrega não autoriza repetir os positivos volumosos já válidos ou fechar a story.
