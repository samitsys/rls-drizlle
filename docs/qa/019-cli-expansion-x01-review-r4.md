# QA019/X01 — rodada independente R4

Data: **06/11/2026**. **Veredito: FAIL — execução instalada interrompida por colisão
de fixture no harness.** Não se confirmou defeito funcional de RLS no produto.
Gates/source/PG passaram no recorte experimental; isso não substitui os comandos
X01 obrigatórios no bin instalado. Consumidor retornou **FAILED**, não apenas
`BLOCKED_EXPERIMENTAL` por duas lacunas conhecidas. Sem aprovação/transição de story.

## Freeze, mudança e proveniência

- WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- Motivo da R4: **finding real X01-REC1-01 + código de teste novo**, não recuperação
  da omissão de env antiga, nem retry de coleta.
- Freeze31, conferido antes/depois:
  `24c49ea8930745860564aaafb6df09b7f073e027fc62cd3ce9b77b0495ecd8cc`.
  Array ordenado `{path,sha256}`, JSON compacto UTF-8 sem LF.30 arquivos R3
  idênticos, acrescentando somente o delta de `tests/doctor.integration.ts`.
- SHA do teste: `ce642ef9e13d72f445bf1da85b09a6965213174a2dd5d35df81dfa76f4e4cad3`;
  HEAD anterior `4a0fca0d59f957eea910145e8fac3506f3a7c0dd6263614b00a09de5836e4f4c`.
  Diff retido em `r4/doctor-test-delta.patch`: somente separação de `init/check`
  do loop inválido legado e duas assertivas fechadas schema3. Validator V1/V2 e
 61 casos conectados preservados. Registro do coordenador lido integralmente.
- **116 arquivos históricos** R1/R2/R3/recovery1 conferidos intactos;24 paths
  protegidos de config/root/drizzle/nest/context iguais. Sem escrita QA em produto,
  teste, configuração/pin, story/ledger, parent018/consumidor externo ou recurso externo existente.
- Evidência principal: `docs/qa/evidence/019-cli-expansion-x01-r4.json`.
  Brutos/receipts/manifestos/tgz: `docs/qa/evidence/019-cli-expansion-x01/r4/`.

## Gates e lanes executados — uma vez cada

Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**, pg/@types/pg **8.23.1**,
Nest **12.3.3**, Drizzle **1.0.0-rc.5**, mysql2dev **3.24.6**. PG real **18.6**;
doctor exercitou Alpine/Debian nas lanes existentes. Sem instalação/reinstalação WT.

Mesmos coletores/supervisor009, cwd ROOT explícito, env fechado e temporários próprios.
Doctor recebeu somente os dois handoffs reconciliados pelo coordenador em seu env:
`main=5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692`,
`host=0feba459ce720692e3debb95ce4429a8ef52b4d8e8d01e465cd5ca6d3ea51988`.
Nenhum bypass/novo forwarding argv/lane/interlock; runner normal completo doctor
foi necessário porque `run-tests.mjs` não encaminha `--offline-only` ao entrypoint.

| Execução | Native exit | Resultado R4, não recontagem histórica |
| --- | --- | --- |
| `npm run lint` | **0** | Zero warnings/errors |
| `npm run typecheck` | **1** | Exatos quatro TS2420 admitidos, unexpected0, `WAIVER_APPLIED` |
| `npm test` | **0** | **1043/1043**, fail0/cancel0/skip0 |
| `npm run build` | **0 wrapper** | Full1/target1/emitter2 condicionados |
| `node packages/tenancy/scripts/run-tests.mjs doctor` | **0** | **162/162**; novas assertivas `init/check` e37 V1/24 V2 conectados passaram |
| `node packages/tenancy/scripts/run-tests.mjs cli-x01` | **0** | **53/53**; positivos/faults/source PG/processos/cleanup passaram |
| `npm run test:consumer` | **1** | Report real **FAILED**, primary `WORK_FAILED`, sem falha de cleanup |
| Exemplo pelo mesmo novo tgz | **NOT_RUN** | Parada por falha real do consumidor, não somente pelas duas lacunas BLOCKED |

Emissão condicionada não é **TSC/G3/G4/G5 strict PASS**. Strict/EOPTtrue,
skipLibCheckfalse, exatos quatro e16 negativos locais foram preservados/exercitados
pelos pipelines. Negativos instalados **23+11 efetivamente perturbados/reparados**
no consumidor Nest, não só lidos como fixtures. Core-only instalado types/build0;
Nest instalado checker1/emitter2/exatos quatro; CLI compartilha seu gate, não é
segunda execução independente dos negativos.

## Candidato novo e resultado instalado exato

- Pacote privado `@rls-drizzle/tenancy-internal@0.0.0`, licença `UNLICENSED`.
- TgZ novo: **78612 bytes,71 membros**,70 outputs +package.json, bin `0755`.
- SHA256: **`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`**.
- Retido em
  `r4/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`, com autoridade,
  identidade, npm pack record, relatórios, emissões nativas e demais preimages.
- Build receipt SHA `541888a5df47412821ddecc0b5075cc4f116993bc2c8ff6edcdac1d747e3802b`;
  content manifest SHA `2dac39be1fc9c6a2c77ad18559bdfa34c40b5552a249929a0a328f7e41cf900e`.
  Runner verificou pack/exports/instalação normal externa/identidade de conteúdos
  e `.bin` real, sem homônimo remoto, npx ou fonte local.08d00b5a… não utilizado.

| Lane instalada consumidor | Status real / contagem |
| --- | --- |
| core-only | **PASS:2** |
| nest-esm | **PASS:31**, incluindo7 programas/20 HTTP/4 oracles |
| cli | **INCONCLUSIVE:9 PASS,33 NOT_RUN,2 BLOCKED** |
| global | **FAILED**, não candidate-ready/BLOCKED_EXPERIMENTAL |

Dos9 PASS CLI,8 são legados e **somente1 X01 (`K-X01-HELP`)**. Os29 X01 wired
restantes ficaram NOT_RUN, além dos2 faults conhecidos BLOCKED. Nenhum positivo
probe instalado A/B/missing-before-after foi executado.42 casos totais PASS no
consumidor não equivalem ao pacote X01 aprovado.

## Finding novo consolidado

### X01-R4-01 — HIGH — colisão determinística de fixture interrompe CLI instalada

- **Owner/categoria:** frente instalado; defeito do wiring/harness de teste,
  com impacto real na entrega/validação, não vazamento RLS demonstrado.
- **Paths:** `packages/tenancy/tests/support/installed-consumer.ts:2498–2503`
  cria `cli-data/invalid.json` para os negativos legados. Depois
  `tests/support/cli-x01-installed.ts:218` tenta criar o **mesmo path**;
  `write` em83–85 usa corretamente `O_CREAT|O_EXCL|O_NOFOLLOW`.
- **Esperado:** fixture inválida própria de X01 sem colidir com a preexistente
  legada; preservar criação exclusiva/nofollow e os negativos legados; executar
  os30 casos X01 wired e manter apenas os2 faults declarados BLOCKED.
- **Atual:** helper X01 passa no help e falha ao criar a fixture antes de invocar
  `K-X01-USAGE`. O segundo open exclusivo do mesmo arquivo necessariamente recusa
  com EEXIST. A causa é demonstrada pelo fonte e ordem de execução; **erro bruto
  não é retido/exposto**: relatório sanitizado registra somente `WORK_FAILED`.
- **Prova runtime:** `consumer-wrapper-final.json`: último comando CLI
  `K-X01-HELP`, nenhum comando `K-X01-USAGE`;9 filhos CLI fechados; report global
  FAILED, primary WORK_FAILED, cleanup sem erro. O `finally` preencheu33 NOT_RUN
  e preservou2 BLOCKED. Isso não prova falha de uso do comando init instalado,
  porque tal subprocesso sequer foi iniciado.
- **Impacto:** impede quase toda a nova superfície instalada, inclusive positivos
  A/B/rollback/missing-after e o exemplo. AC10 não atendido; não é só badge
  administrativo nem uma das duas lacunas de fault sem mecanismo genuíno.
- **Encaminhamento:** usar identidade/path de fixture X01 não conflitante conforme
  ownership; não contornar removendo `O_EXCL`, sobrescrevendo o negativo legado ou
  neutralizando assertivas. Nenhuma correção realizada pela QA.

**Parada:** consumidor falhou de fato. Os receipts test/build continuam presentes
e a lease foi liberada — **não se alega revogação inexistente**. Exemplo não rodou
porque a autorização manda parar em novo FAIL real, não porque duas lacunas
conhecidas ou um guard inexistente o impediriam. Não repetir a mesma colisão em
outra instalação para produzir mais um FAIL idêntico.

## Findings anteriores

- **X01-REC1-01: RESOLVED_R4.** Doctor162/162; novos casos init/check schema3 e
  legado V1/V2 mantidos, sem relaxamento. Contagem total continua162 porque dois
  casos foram separados, não apagados.
- **X01-R1-01: RESOLVED_SOURCE_PG_R4.** Positivos V1/V2 da lane X01 comprovaram
  `[0,2,2,0]`, conteúdo distinto com mesma contagem, multiplicidades, setters LOCAL,
  rollback/ausência e missing-after. ACK exato LOCK/guards/recheck exercitados.
  **Prova instalada continua pendente**, explicitamente separada da resolução da
  causa de source/PG. Faults wire não são vazamento físico de policy.
- **X01-R2-01: RESOLVED_COMPILER_R4**, unexpected0 nos grafos reais.
- **X01-R1-02: RESOLVED_LINT_R4**, zero warnings.
- **QA-INSTR-R3-01:** handoffs corretos preservados e interlocks passaram; nenhuma
  nova falha de instrumentação ou autoautorização por hashes.

`K-X01-MISSING-AFTER` e `K-X01-CLEANUP` permanecem **BLOCKED/UPSTREAM_BLOCKED**,
sem PASS sintético. Rationale de ressalva versus bloqueio universal não é usado
para esconder o FAILED atual: os positivos instalados obrigatórios nem rodaram.

## AC1–10 — rastreabilidade integrada R4

| AC | Provas R4 / limite de aceite |
| --- | --- |
| **1** | **Parcial.** Units +doctor162/162 +regressão V1/V2 source PG passaram; pacote/bin/exports instalados reais e8 legados CLI passaram. Restante legado/new CLI instalado interrompido pelo harness; sem afirmar regressão funcional do produto. |
| **2** | **Source/PG verificados; instalado parcial.** Units argv/JSON/limites e batch inválido zero sessões passaram. Caso novo instalado de usage não iniciou por colisão de fixture. |
| **3** | **Source/FS/PG verificados; instalado pendente.** Goldens independentes V1/V2, quoting/limites/preview e aplicação do SQL somente pelo harness owned passaram. Init instalado não executou. |
| **4** | **Source/FS verificados; instalado pendente.** Conflito/overwrite/symlink/ancestor/hardlink/FIFO/inode/close/partial6/cleanup faults passaram. Sem alegar prova desses modos no pacote instalado. |
| **5** | **Source/FS verificados; instalado pendente.** Tamper+hash atualizado/intenção externa/CRLF/trailer/missing/links passaram; nenhum check X01 instalado foi chamado. |
| **6** | **Source PG comprovado no subset; instalado obrigatório pendente.** A/B igual count/conteúdo distinto/multiconjuntos, missing antes/depois, GUC LOCAL/preexisting e guard custom/unknown sem SELECT/trap passaram. Probes instalados não executados. RLS-off físico é finding pré-read; contraprovas de transporte não são SELECT vazando fisicamente. |
| **7** | **Source PG/processos comprovados; instalado pendente.** FIFO/concurrency1/2/4, clientes distintos, pré-validação, deadline6/subset/misto/cancel e precedências passaram. Stall após auth não prova cancelamento de SQL já em execução. |
| **8** | **Source PG comprovado; instalado pendente.**12 subcasos indexes, leading/INCLUDE/partial/expression/custom/flags/4096–4097 passaram. Advisory não certifica RLS ou ganho de performance. |
| **9** | **Source PG e runtime Nest instalado parciais.** Canários/sinais/rollback/drain source passaram; Nest instalado31 PASS com cleanup completo. Nova CLI instalada só help, sem prova dos outros fluxos/lifecycle. Cleanup real desta execução completo, abaixo. |
| **10** | **FAIL.** Gates/novo tgz/instalação/Nest/23+11 negativos próprios comprovados; quase todos os comandos X01 instalados e exemplo faltam por X01-R4-01. Sem candidato pronto, strict PASS ou publicação. |

## Cleanup e preservação de evidências

- Sete grupos externos dos comandos: **groupEmpty:true**, sem sinal/escalation/
  deadline/spawnError; grupos internos units/doctor/X01/consumer também encerrados.
- **Doctor61 fixtures:** container/network IDs retidos em `r4/doctor-owned-resources.json`,
  ausência conferida pelo harness após teardown e por `assertOwnedAbsent` de cada ID.
- **X01 PG29 fixtures:** todos os `finally`/assertDrained/zero sessões/close wires/
  cleanup/ausência por IDs capturados passaram, inclusive setup-failure e faults.
  IDs não serializados nessa lane continuam uma limitação honesta de retenção;
  não houve rerun por metadata/inventário externo adicional.
- **Consumidor2 fixtures:** IDs legacy/context e ausência/ownership/oracles
  observados em wrapper-final; close acknowledged, transientRemovedtrue,
  uncertainfalse, cleanupCodes[], grupos vazios.33 NOT_RUN não são resíduos DB.
- **57 arquivos retidos** foram copiados com verificação byte/hash para o path QA
  permitido. Depois removidos somente os arquivos regulares capturados do root
  temporário bound à execução, conferindo dev/inode/hash e ausência do root.
  Nenhum recurso desconhecido removido; `consumer-retention-cleanup.json` registra
  a transferência. Evidências/tgz QA são retenção deliberada, não órfãos.
- **10 ausências locais** conferidas: stagings/negativos, raízes temporárias dos
  quatro coletores, root retido transferido e lease. Outputs e receipts normais
  atuais preservados, sem alteração manual/restauração.
- Nenhum registry write/publicação, push/commit/PR, instalação WT, alteração de
  recurso externo existente, permissões globais, parent018 ou consumidor externo.

## Prestação de contas, memória e docs

**Uma rodada R4,7 execuções de validação**, uma por comando. Repetições em relação
às rodadas anteriores: **finding/código de teste novo**. Nenhum retry intrarodada,
correção QA, reteste por parser/metadata ou subagente; sem reabrir bugs resolvidos.
Coletores/handoffs/runner009 reutilizados, sem supervisor genérico novo.

**Memória consultada: sim**, mesma sessão/tarefa: guards013/014, contexto015–017,
ADR0010 e finais históricos. Autoridade da execução veio dos handoffs atuais do
coordenador, não de memória como instrução. Nenhuma sessão paralela reivindicada.

Docs grounded reutilizadas: Node26.13.0 fs/process/AbortSignal/test, pg8.23.1
Client/source tag e PostgreSQL18/runtime18.6 RLS/READ ONLY/GUC/catálogos/locks.
Nenhuma API/biblioteca nova implementada. READ ONLY não é sandbox, oracle pode
ficar stale, FS/admin concorrentes permanecem fora do contrato e LIMIT101 não é
hard cap de TEXT; sem auth/membership/write-isolation/performance universal.

Encerrado no novo bloqueio real do instalado. Coordenador recebe o finding em
lote e controla eventual próxima correção/execução; story não transicionada.
