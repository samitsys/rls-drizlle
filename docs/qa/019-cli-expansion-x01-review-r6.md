# QA019/X01 — rodada independente R6

Data: **06/11/2026**. **Veredito: FAIL. `deliveryApproved=false`.**
O consumidor executou os32 casos X01: **31 PASS e1 FAIL**. Os dois faults foram
realmente aplicados e o cleanup físico terminou; `K-X01-CLEANUP` falhou na
expectativa do target doctor interrompido (**esperado3, observado5/CANCELLED**).
Não se demonstrou falha funcional de RLS ou resíduo de cleanup final do harness.
Isso não autoriza trocar o resultado do caso por PASS.

**Exemplo NOT_RUN**, conforme safe stop após novo FAIL real. Não há correlação
R6 consumidor/exemplo executada nem quatro provas de faults em dois modos.
Sem retries/fixes QA; story permanece **Review**, sem transição ou waiver novo.
R5 continua o snapshot histórico CONCERNS/BLOCKED_EXPERIMENTAL/native1 original.

## Autorização, freeze e isolamento da rodada

- Autorização humana atual **“autorizo completar”**, não aceitar lacunas.
  Plano `docs/implementation/019-installed-fault-completion-plan.md`, story atual
  e parecer R5 lidos integralmente. Plano não redefine API/policy/pins/guards.
- WT único: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- Freeze31 **`b12e4509c42f603f1c798d892465dd20492bdabd8c282ce78a81aaeab7b6b559`**,
  conferido antes/depois, mesmo array ordenado path/SHA/JSON compacto da R5.
- Seis deltas exatamente iguais aos hashes autorizados: `rls-fixture.ts`,
  `cli-x01-fixture-cases.ts`, `cli-x01-installed.ts`, `installed-consumer.ts`,
  `installed-consumer.integration.ts` e `package-content.test.ts`.25/31 intactos,
  incluindo11 fontes de produto, SQL/fixtures existentes e entrypoints source PG.
- **415 arquivos históricos** R1–R5 e **596 arquivos do checkout** registrados
  antes da execução permaneceram byte-idênticos. Oito provas R4 reutilizadas
  têm hashes atuais conferidos. Sem alteração de story/ledger/docs anteriores,
  configs/pins/deps/templates, parent018/consumidor externo ou origem.
- QA escreveu somente os dois finais R6 e arquivos em `evidence/.../r6/`.
  Outputs/receipts ignorados foram produzidos pelo pipeline normal, sem restauração.

Evidência principal: `docs/qa/evidence/019-cli-expansion-x01-r6.json`.
Brutos/receipts/manifestações/snapshots/tgz:
`docs/qa/evidence/019-cli-expansion-x01/r6/`.

## Gates e execução — uma vez cada

Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**, Nest **12.3.3**,
Drizzle **1.0.0-rc.5**, pg/@types/pg **8.23.1**, mysql2dev **3.24.6**, PG **18.6**.
Sem instalação/reinstalação WT, atualização de ferramenta ou dependência.

| Execução R6 | Native exit / resultado | Motivo |
| --- | --- | --- |
| `npm run lint` | **0**, zero warnings/errors | Seis deltas de código de teste |
| `npm run typecheck` | **1**, exatos quatro TS2420, unexpected0 | Mesmo delta, flags rigorosas |
| `npm test` | **0;1044/1044**, fail/cancel/skip0 | Inclui novo validator/mutantes T019-I9 |
| `npm run build` | **0 wrapper; full1/target1/emitter2** | Emissão condicionada e receipts atuais |
| `npm run test:consumer` | **1; FAILED** | Faults executados pelo bin real externo |
| Exemplo com mesmo candidato | **NOT_RUN** | Safe stop em K-X01-CLEANUP FAIL |

**Cinco execuções**, coletores validados/supervisor009, env fechado e roots próprios.
Checker novo inesperado teria interrompido a rodada; não ocorreu. Todos os grafos
mantiveram `strict:true`, EOPTtrue e skipLibCheckfalse. Só os quatro TS2420 exatos
admitidos por ADR0010; **não é TSC/G3 strict PASS**, nem waiver novo de G4/G5.

16 negativos locais preservados no pipeline; consumidor Nest executou **23 legados
+11 contextuais**, removed/repaired com diagnósticos e source hash restaurado.
Core-only instalado checker/emitter0; Nest checker1/emitter2 com exatos quatro.
CLI usa esse gate, não conta uma segunda execução dos negativos. Units/mutantes
sintéticos não foram apresentados como execução dos faults PG instalados.

## Reuso justificado de doctor/PG R4

Antes de compilar, foram preservados os JS R5 de `rls-fixture` e
`cli-x01-fixture-cases`, com hashes iguais ao receipt R5 atual e ao receipt retido
R5. **Não executados como código stale.** Após compilação normal R6:

1. Limits/role SQL/verifyRuntimeRole/executeRlsFixture: **corpo byte-idêntico**.
2. Inventory/seed/SQL cases/canonical security contract: **byte-idênticos**.
3. Todos os modos, parser de protocolo e `openCliX01Wire`: **byte-idênticos**.

O único import adicional do host é o `cliX01ProbePlan` já existente, usado pelos
novos cenários instalados. Diffs emitidos e hashes por seção estão em
`r6/source-reuse-verification.json` e `*.compiled-r5-r6.patch`.

Logo **doctor162/162 e source PG X0153/53 continuam provas R4**, não novas contagens
R6. Sem rerun por metadados. Host instalado mudou e recebeu runtime novo nesta R6:
os oito cenários executaram, incluindo os dois novos faults. O coletor R6 contém
os handoffs doctor atuais autorizados, mas essa lane não foi necessária/invocada.

## Candidato atual, fresh pack e resultado instalado

- Fresh pack R6 normal: `@rls-drizzle/tenancy-internal@0.0.0`, private/UNLICENSED,
  **78612 bytes,71 membros/70 outputs**, bin0755. Todos os hashes/modos conferidos.
- SHA256 **`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`**.
- Build receipt atual:
  `0f51eb168df38eadfb237f8f431258ecc8b8d0cf483546a9bd78bec3b74d08cb`.
- Pack authority atual:
  `078567e733c937819576f76118fe8ef6a3bc1c0bb89b23878c519c2b22ecf063`.
- Input freeze atual:
  `f0d471525d0239d13e50dab3239039046e7c3426a4c60112624ea00130eda6e2`.
- Content manifest:
  `2dac39be1fc9c6a2c77ad18559bdfa34c40b5552a249929a0a328f7e41cf900e`.

Produto inalterado explica digest igual à R5; receipt/authority são novos e atuais.
Não se usou o antigo08d0…, não houve segundo pack ou digest artificial.
Instalação externa e `.bin` real verificados pelo runner, sem fonte local/npx/remoto.
TgZ retido em `r6/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
**Exemplo não instalado nesta R6**: não se alega prova de mesmo arquivo em dois modos.

| Lane consumidor R6 | Resultado |
| --- | --- |
| core-only | **2 PASS** |
| nest-esm | **31 PASS** |
| cli | **43 PASS,1 FAIL**, total44;12 legados PASS |
| novos X01 | **31 PASS,1 FAIL**, total32; zero BLOCKED/NOT_RUN |
| total consumidor | **76 PASS,1 FAIL** |

Entry-return **FAILED**, primaryCode null, primaryPresentfalse: falha está no caso,
não em exceção primária do entry. Wrapper-final **FAILED/PROCESS_FAILED**, childExit1,
groupEmptytrue. Diferente da R5, aqui há efetivamente **um caso FAIL**, portanto
não se aplica prosseguir por mero mapeamento administrativo de BLOCKED.

## Dois faults — witnesses reais e limites

| Modo/caso | Resultado/exit | faultKind/applied | ROOT attempts / protectedReads | Auth / sessões ausentes / cleanup real |
| --- | --- | --- | --- | --- |
| Consumer MISSING-AFTER | **PASS/1** | missing-after / true | **1 /4** | true /true /true |
| Consumer CLEANUP | **FAIL/3** | rollback-root-fail /true | **2 /4** | true /true /true |
| Example MISSING-AFTER | **NOT_RUN** | Não observado | Não observado | Não observado |
| Example CLEANUP | **NOT_RUN** | Não observado | Não observado | Não observado |

**Missing-after:** DB baseline owned, reads físicos `[0,2,2,0]`, constrainedReads4,
READ ONLY/repeatable read/search_path, setters LOCAL2, rollback-to2 e ordem dos
frames/root foram exigidos pelo host antes de retornar. BackendPID autenticado
observado em RAM. Wire reteve DataRow A real e a injetou na quarta leitura;
produto reportou **PROBE_LEAK/findings/exit1** e `probe-missing-after`. Fault não
aplicado não teria retornado witness válido. Oracle físico e customCalls0 verificados.
**É reação a fault de transporte/integridade do cliente, não policy DB vazando.**

**Cleanup:** batch serial/deadline5000ms e quatro targets executaram:
`doctor completed1 → probe completed3 → doctor interrupted5 → indexes not-started`.
Finding CATALOG_DRIFT anterior e report probe3/CLEANUP_FAILED foram preservados;
global3/CLEANUP_FAILED, stopReason deadline e report.cleanup failed corretos.
Wire rollback-root-fail realmente aplicado após quatro reads físicos positivos,
root erro de protocolo/SQL e contra-checagens em RAM. Session counts `[1,1,1,0]`,
held auth wire2 e fault wire1 exigidos pelo host; zero customCalls.
ROOT2 é o agregado observado dos wires, não duas falhas injetadas.
**`host.cleanupComplete=true` é o teardown físico final, distinto do
`report.details.cleanup=failed` referente ao rollback do produto.**

Os seis cenários restantes reportaram none/false, protectedReads0 e ROOT1 medido;
todos PASS. Cancel autenticado teve signalDeliveredtrue; os outrosfalse. Frames,
SQL/params/rows, PID do backend e contagens detalhadas ficam privados em RAM;
report retém somente os nove campos host fechados, não dumps de protocolo.
Hosts retornam somente depois de oracle/ausência e final cleanup. Não se inventam
snapshots físicos adicionais, cancelamento de SQL já executando ou falha de remoção.

## Finding consolidado — X01-R6-01

**HIGH — expectativa instalada incompatível com exit do target interrompido.**
Owner: autor instalado/coordenador. Categoria: helper/validator/fixture de teste,
não novo defeito funcional de RLS demonstrado. Bloqueia a entrega pedida.

- `tests/support/cli-x01-installed.ts:431` exige held.exitCode3;
  `tests/installed-consumer.integration.ts:489` repete a exigência independente;
  `tests/package-content.test.ts:970` modela o sintético `[1,3,3,null]`.
- Runtime real retido tem `[1,3,5,null]`: única assertiva false é `batch-cleanup`;
  authenticated-stop/wire-fault/sessions-absent são true. Target2 é doctor,
  state interrupted, status cancelled, finding CANCELLED, exit5.
- O plano exige target2 interrompido, não conversão da falha global3 para seu
  resultado individual. Produto inalterado conserva esse resultado: batch
  `stop('deadline')` aborta o controller (`src/cli/batch.ts:89–109`); doctor trata
  AbortSignal como cancelled (`doctor.ts:120,146,169–170`). CleanupFailed do probe
  mantém prioridade global3 (`batch.ts:129`), sem reescrever exit do held target.
- Todos os demais elementos exigidos do fault ocorreram. Não falta fault aplicado,
  autenticação, leitura, ordem, oracle ou teardown. O teste deve permanecer **FAIL**
  até reconciliação autoral do contrato/expectativa; units1044 não a substituem.
- Encaminhamento: reconciliar helper, validator e fixture sintética com o resultado
  individual correto, preservando global3/CLEANUP_FAILED, probe3, finding anterior,
  witnesses e ausência real. Não alterar o produto para forçar3, neutralizar
  assertivas, marcar FAIL como PASS ou aceitar BLOCKED. QA não fez fix.

## AC1–10 — integração sem reclassificar histórico

| AC | R6 / prova reutilizada / limite |
| --- | --- |
| **1** | Verificado no recorte: units1044 R6, doctor162 R4 e12 legados CLI R6/mesmo bin. Produto/root/drizzle/nest intactos. |
| **2** | Verificado no recorte: units R6, usage scope0/exit2/sem efeitos instalado e pré-validação/zero sessões R4; inputs declarativos/redaction mantidos. |
| **3** | Verificado: init dry/write/check V1/V2 R6 e goldens/manifests independentes; aplicação do SQL somente pelo harness na prova R4. |
| **4** | Recorte source/FS+instalado verificado: units R6 e provas R4 faults/partial/links; conflito/overwrite/symlink R6 reais. Sem alegar todos faults FS no bin. |
| **5** | Verificado no recorte: check R6 positivo/tamper+hash atualizado/outra intenção, source/FS R4; não equivalência SQL arbitrária. |
| **6** | Avanço real: positivo A/B/multisets/duplicatas/unknown/insufficient R6 +R4 LOCAL/rollback/guards; novo missing-after PASS no consumer por fault wire real. Exemplo fault não executado. |
| **7** | **FAIL na validação instalada** X01-R6-01: mistos/deadline/cancel anteriores PASS; cleanup fault real/global3/subset correto mas held5 recusado pela expectativa3. Prova exemplo pendente. |
| **8** | Verificado no recorte: seis casos instalados R6 e12 subcasos source PG R4. Advisory, sem DDL/garantia performance. |
| **9** | Cleanup/redaction reais completos, fault de rollback observado e reportado3; **FAIL do contrato de teste** held5 e prova exemplo pendente. Não confundir cleanup falho do produto com teardown físico. |
| **10** | **FAIL / deliveryApprovedfalse.** Fresh candidato/consumer/23+11 negativos comprovados; um caso FAIL, exemplo não executado. Não há matriz completa dos dois modos nem aceite por inércia da R5. |

## Cleanup e preservação concluídos

- **Cinco grupos externos vazios**, sem escalation/spawnError/timeout/sinal de
  supervisor.44 subprocessos CLI fechados, zero ativos/streams. Grupos internos
  dos gates/consumer também encerrados. Lease ausente; receipts atuais preservados.
- Cinco fixtures registradas consumer têm container/network IDs completos,
  ownership/oracle e ausência observados no wrapper-final. Oito cenários adicionais
  checaram sessões/backend sockets/wires, oracle, cleanup e ausência independente
  pelos IDs capturados. IDs dos cenários não serializados: limitação de retenção,
  não novo motivo para executar DB novamente.
- Cada host encerrou listeners/timers/scope/promises, removeu root próprio e
  checou ENOENT antes de devolver cleanupComplete. Namespace offline é filho do
  transient central; wrapper confirmou remoção integral/ENOENT. Nomes concretos
  dos sandboxes não retidos, sem alegar monitoramento extra.
- **92 arquivos** copiados para `r6/consumer-retained/`, hashes/bytes conferidos.
  Só os arquivos regulares capturados no root bound à invocação foram removidos,
  após revalidar dev/inode/hash; root014-run-wbK0w5 ausente. TgZ deliberadamente retido.
- **Oito ausências locais** conferidas: staging/negativos, roots de gates/lane,
  root retido transferido e lease. cleanupCodes[], uncertainfalse,
  closeAcknowledged/transientRemoved/groupEmptytrue. Nada desconhecido removido.
- Freeze31/415 históricos/596 checkout e oito provas R4 intactos ao encerrar.
  Sem escrita externa/preexistente, parent018/consumidor externo, commit/push/PR/publicação.

## Prestação de contas, memória e documentação

Cinco execuções, motivadas pela autorização de completar e seis deltas reais.
Uma transferência de retenção; análise offline não conta como runtime.
**0 retries de gate/runtime,0 delegações,0 retrabalho de prompt.**
**Duas falhas próprias de instrumentação/análise**: a primeira comparação esperava
igualdade do prefixo incluindo imports, mas havia novo import instalado-only.
Conferido explicitamente e comparados os corpos reais; reaproveitados os bytes
já capturados, sem novo teste. Registrado em source-reuse-verification.json;
não é finding do produto nem justificativa de rerun. Na verificação final, a
comparação dos totais usou chaves raw `PASS/FAIL` contra `pass/fail` do relatório
sem normalizá-las; corrigida somente a comparação, sem alterar contagens/evidência
ou executar novamente gate/runtime.

**Memória consultada: sim**, contexto da mesma tarefa reaproveitado:013/014,
015–017, ADR0010, R4/R5. Autorização vem do usuário atual, não da memória.
Docs grounded válidas da mesma tarefa reutilizadas: Node26.13.0, pg8.23.1,
PostgreSQL18/runtime18.6 e protocolo; nenhuma API/biblioteca nova implementada.

Findings anteriores continuam resolvidos com seus alcances; novo X01-R6-01 volta
em lote ao coordenador. Limites gerais permanecem: READ ONLY não é sandbox,
oracle stale/admin/FS concorrentes fora do contrato, sem auth/write-isolation/
performance universal ou suporte geral/release. Rodada encerrada no FAIL real,
sem converter witnesses corretos em aprovação integral do caso/entrega.
