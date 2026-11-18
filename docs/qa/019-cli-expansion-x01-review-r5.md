# QA019/X01 — rodada independente R5

Data: **06/11/2026**. **Veredito: CONCERNS no recorte experimental.**
**X01-R4-01 resolvido**: os30 casos X01 disponíveis passaram em cada instalação,
incluindo help/usage e todos os demais offline. Nenhum caso FAIL/NOT_RUN, falha
primária do entry ou erro de cleanup. Os dois faults indisponíveis continuam
**BLOCKED/UPSTREAM_BLOCKED** em consumidor e exemplo; não há PASS global,
candidate-ready, aprovação de release ou transição da story.

Os outcomes reais são distintos e preservados: cada **entry-return é
BLOCKED_EXPERIMENTAL**, enquanto seu **wrapper-final é FAILED/PROCESS_FAILED,
native1**. O parecer não reescreve nenhum desses relatórios.

## Escopo, freeze e proveniência

- WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- Motivo: finding real **X01-R4-01** e delta de teste/helper, não retry de coleta.
- Registro lido: `docs/implementation/019-cli-expansion-x01-installed-fixture-fix.md`.
  A inversão das três linhas reproduz exatamente o SHA R4: parâmetro `input`,
  help com `input` e ports locais após `mkdtempSync` em `input.directory`.
  O_EXCL/NOFOLLOW,0600, assertivas, goldens, conexões, fontes distribuídas e PG
  permanecem intactos. Não se aprendeu expected a partir de output do produto.
- Helper SHA: `6c3cd5bece048a0421c1b9b89dae4ef60c6c130a215358dad987f10082c373b1`.
- Freeze31 antes/depois:
  **`aa4e9ca9a2642c551296f3d7e1293aae03b522029ee17e1e74483d3e96715382`**.
  Método R4: array ordenado `{path,sha256}`, JSON compacto UTF-8 sem LF.
  **30/31 paths iguais à R4**, único delta no helper offline.
- **220 arquivos históricos** e **24 paths protegidos** conferidos intactos.
  Oito evidências R4 reutilizadas têm hashes em `r5/freeze-before.json`.
- Sem alteração QA de fonte/teste, story/ledger, configs/pins/templates, receipt
  manual, parent018 ou consumidor externo. Sem subagente, instalação WT, commit/push/PR/publicação.

Evidências: `docs/qa/evidence/019-cli-expansion-x01-r5.json` e
`docs/qa/evidence/019-cli-expansion-x01/r5/`. A análise é reproduzível por
`r5/summarize.py`, que somente lê logs/receipts/tgz e gera o resumo, sem testes.

## Execuções R5 e provas R4 reutilizadas

Ambiente registrado: Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**,
Nest **12.3.3**, Drizzle **1.0.0-rc.5**, pg/@types/pg **8.23.1**,
mysql2dev **3.24.6**, PostgreSQL real **18.6**. Nenhuma atualização de dependência.

| Execução efetiva R5 | Native exit | Resultado |
| --- | --- | --- |
| `npm run lint` | **0** | Zero warnings/errors |
| `npm run typecheck` | **1** | Exatos quatro TS2420 admitidos, unexpected0 |
| `npm test` | **0** | **1043/1043**, fail0/cancel0/skip0 |
| `npm run build` | **0 wrapper** | Full checker1/target checker1/emitter2 condicionados |
| `npm run test:consumer` | **1** | Entry BLOCKED_EXPERIMENTAL; wrapper FAILED/PROCESS_FAILED |
| `node packages/tenancy/scripts/run-example.mjs --artifact <mesmo-tgz>` | **1** | Mesmo resultado semântico, mesmo artefato |

**Seis execuções, uma por comando**, pelo pipeline normal e coletores validados
com supervisor009. Sem retries intrarodada, prehook duplicado ou bypass de guard.
Repetição inter-rodada classificada **finding/código de teste novo**.

**Não executados novamente:** doctor **162/162** e PG X01 **53/53** são resultados
**R4**, não contagem R5. O freeze comprova fontes/PG/harness/interlocks iguais;
somente o helper offline mudou. Logs, runtimes, invocations, recursos doctor e
resumo R4 estão hash-bound em `r5/freeze-before.json`. O parecer R4 mantém seus
limites:29 fixtures X01,61 doctor e contraprovas wire não viram novos testes R5.

### Tipos e negativos

Strict/EOPTtrue/skipLibCheckfalse mantidos nos grafos full/target/emissão e
consumidores. Tipagem nativa continua não zero: **não é TSC/G3 strict PASS**, nem
waiver novo de G4/G5. Pipeline ADR0010 conserva somente os quatro TS2420 exatos;
não houve supressão/patch/shim ou relaxamento. Receipts atuais foram produzidos
normalmente, não restaurados de rodadas anteriores.

Os pipelines locais exercitaram16 negativos; o consumidor Nest executou
**23 negativos legados +11 contextuais**, com remoção/reparo/diagnósticos e
restauração do source hash registrados. CLI referencia esse gate, não duplica
a execução. O exemplo não anuncia segunda execução desses34 negativos.
Core-only instalado checker/emitter0; Nest/exemplo checker1/emitter2 com exatos
quatro. Dados completos estão em `consumer-retained/consumer-result.json`.

## Mesmo candidato atual nas duas instalações

- `@rls-drizzle/tenancy-internal@0.0.0`, private, `UNLICENSED`; mesmo bin existente.
- **Fresh npm pack R5 normal**,78612 bytes,71 membros (70 outputs +package.json).
  Todos os membros/modos/hashes conferidos contra a identidade; bin0755.
- SHA256: **`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`**.
- Build receipt atual:
  `23a26061b220cbe13010bb5ae012958ab782bb771add46d7dd31390f3cf5fe2b`.
- Pack authority atual:
  `20171099bd5fc5cade2d818e53b8fcb03eef3aa40cdaa75d946e044a71aabb84`.
- Content manifest:
  `2dac39be1fc9c6a2c77ad18559bdfa34c40b5552a249929a0a328f7e41cf900e`.

Digest igual ao R4 é legítimo: o produto distribuído não mudou. Build receipt e
pack authority são **novos**, conferidos contra os receipts atuais. Não se usou
o tgz histórico08d00b5a… nem se forçou mudança artificial de bytes.

O exemplo recebeu literalmente o arquivo criado pelo consumidor:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/014-run-ZzykNN/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
Não houve segundo pack. ArtifactIdentity integral, authority e input freeze são
iguais nos dois reports; runIds/invocation bindings são próprios de cada execução.
Instalação externa e `.bin` real foram verificados pelo runner existente, sem
fonte local, npx/homônimo remoto ou instalação de dependência no WT.

TgZ/authority/identity/npm record e outputs reais estão preservados em
`r5/consumer-retained/`; o exemplo tem sua evidência em `r5/example-retained/`.

## Outcomes e provas instaladas R5

| Instalação | Lane | Resultado real |
| --- | --- | --- |
| Consumidor | core-only | **2 PASS** |
| Consumidor | nest-esm | **31 PASS** |
| Consumidor | cli | **42 PASS,2 BLOCKED; INCONCLUSIVE** |
| Exemplo | example | **31 PASS** |
| Exemplo | cli | **42 PASS,2 BLOCKED; INCONCLUSIVE** |

Total: **148 PASS +4 BLOCKED**, zero FAIL/NOT_RUN. Nas novas capacidades X01:
**30 PASS +2 BLOCKED por instalação**,60 PASS +4 BLOCKED somados. Cada CLI tem
também12 casos legados PASS; não somar esses resultados aos testes source/PG R4.

- Offline: HELP, USAGE scope0/exit2 sem efeitos, init dry/write/check V1/V2,
  dry unchanged, conflito, overwrite, symlink, tamper com hash atualizado e
  outra intenção executaram; goldens independentes/manifestos/snapshots bateram.
  Isso fecha a colisão X01-R4-01, sem remover criação exclusiva.
- Positivos PG instalados V1/V2: A/B com mesma contagem e conteúdo distinto,
  tuplas/multiplicidades seed-derived, missing-before e missing-after conformantes.
  Negativo de duplicatas stales produz4/PROBE_ORACLE_MISMATCH; insufficient e unknown
  não autorizam leitura. **ACK LOCK corrigido recebeu agora prova instalada**.
- LOCAL/setters/rollback/preexisting GUCs têm prova independente **source PG R4**;
  reports instalados comprovam checks missing-before/after e os oracles do mesmo
  produto distribuído, não um novo trace SQL/GUC retido por instalação.
- Indexes: presente/advisory/custom/partial/INCLUDE/unsupported passaram.
  Misto completo preservou exits1/3/4 sem inventar partial6.
- Deadline6 e cancel5 preservaram resultado anterior, interrupted/not-started,
  cleanup completo. Cancel SIGINT após `postgres-authenticated`, entrega real e
  child close observados. Hosts registraram sessões ausentes, zero protectedReads
  e zero customFunctionCalls. **Stall autenticado não prova cancelamento de SQL
  já em execução.** Contraprova wire R4 não é vazamento físico de policy.
- Schema3 fechado, uma linha JSON, scope do input, stderr/exits e redaction
  verificados para todos os casos X01 executados, sem canários vazando.

### Distinção entry/wrapper — sem reclassificação

Em ambos os entries: `outcome=BLOCKED_EXPERIMENTAL`, primaryCode null,
primaryPresentfalse, cleanupCodes[], uncertainfalse. Nenhum caso FAIL.
O entry sai1 porque não está ready. `run-consumer.mjs:304–319` trata
`runtime.exit !== 0` como supervisorFailure, produzindo **FAILED/PROCESS_FAILED**
no wrapper. Isso é observado em ambas as lanes e fica registrado como limitação
de interpretação do tooling, não evidência nova de quebra de RLS ou cleanup.

Prosseguir ao exemplo foi deliberado: nenhum FAIL funcional/WORK_FAILED,
receipts/guards atuais válidos, processo encerrado e apenas dois faults conhecidos.
Não se ignorou interlock revogado nem se converteu FAILED em PASS global.

## Lacunas e julgamento de risco

**K-X01-MISSING-AFTER e K-X01-CLEANUP: BLOCKED/UPSTREAM_BLOCKED**, duas vezes cada.
Não executados, não observados, não aprovados por inferência.

- Falha missing-after: um snapshot correto/guarded não fornece mecanismo genuíno
  para induzir vazamento depois do tenant sem alterar o ambiente/policy/transport.
  Positivos reais missing-before/after, A/B, multiplicidades e guards foram
  comprovados; contraprovas source R4 continuam limitadas ao seam/transport usado.
  **Risco residual:** o caminho específico de leak injetado no bin instalado não
  está demonstrado; isso impede certificação universal, não comprova leak atual.
- Falha de cleanup: não existe boundary genuíno autorizado para injetá-la no bin
  instalado junto de interrupted/unstarted. Source/unit/PG cobrem falhas; instalado
  comprova apenas cleanup real bem-sucedido sob operação/deadline/cancel.
  **Risco residual:** diagnóstico de cleanup forçado3 no pacote permanece sem
  prova específica; não dispensar drenagem ou aceitar resíduos reais.

Rationale **CONCERNS experimental**, não FAIL funcional novo: instalação, oracles,
RLS no subset, integridade e teardown efetivos passaram; lacunas de indução não
mostram defeito atual. Não há waiver novo nem matriz100% executada. **AC10 permanece
incompleto nesses dois faults**, impedindo readiness global/release. A decisão de
fechar a story pertence ao coordenador; QA não altera seu estado Review.

## AC1–10 — rastreabilidade integrada, sem emprestar contagens

| AC | R4 reutilizada / R5 efetiva / limite |
| --- | --- |
| **1** | **Verificado no recorte.** Units R5 +doctor162/162 R4; pacote/bin/exports e12 legados CLI por instalação R5. Sem mudança runtime/root/drizzle/nest. |
| **2** | **Verificado no recorte.** Units R5 e pré-validação/zero sessões R4; USAGE R5 scope0/exit2/sem efeitos, schema/exits/redaction e unknown/insufficient reais. |
| **3** | **Verificado no recorte.** Goldens/SQL aplicado só pelo harness R4; R5 init dry/write→check V1/V2, manifests e snapshots externos. Init não conecta/aplica SQL. |
| **4** | **Verificado no recorte source/FS +instalado.** Faults/partial6/close/links R4+units R5; R5 conflito/overwrite/symlink reais. Sem afirmar todos os faults FS no bin instalado. |
| **5** | **Verificado no recorte.** Source/FS R4+units R5; check/tamper+hash atualizado/outra intenção R5 com bytes/goldens independentes, sem validar SQL arbitrário. |
| **6** | **CONCERNS no fault instalado.** R4 guards/LOCK/LOCAL/rollback/GUCs e multiconjuntos; R5 positivos A/B V1/V2, duplicatas e unknown/insufficient, missing antes/depois. Leak-after injetado instalado BLOCKED, não PASS. |
| **7** | **Verificado no recorte; ressalva cleanup fault.** R4 FIFO/concurrency1/2/4/clientes distintos e pré-validação; R5 mixed1/3/4, deadline6/cancel5 reais após auth e subset preservado. Cleanup-failed3 injetado instalado BLOCKED. |
| **8** | **Verificado no recorte.**12 subcasos PG R4; R5 seis casos instalados de índices por instalação. Advisory, não garantia de segurança/performance. |
| **9** | **CONCERNS no fault instalado.** Canários/precedências/close/cleanup faults source R4+units R5; R5 redaction, sinais, resultados e drenagem reais. Wrapper FAILED registrado ao lado do entry BLOCKED; cleanup forçado não demonstrado no bin. |
| **10** | **INCOMPLETO / CONCERNS experimental.** Mesmo fresh tgz e duas instalações externas, gates próprios,23+11 negativos, hashes/cleanup. Só dois faults por instalação não executados; sem PASS/readiness global. |

## Cleanup concluído e evidência preservada

- **Seis grupos externos vazios**, sem escalation/spawnError/timeout de supervisor;
  childExit1 instalado é semântico e não processo pendurado. Grupos internos
  também encerrados;42 filhos CLI fechados por instalação, zero ativos/streams.
- **Cinco fixtures registradas por instalação**, com container/network IDs,
  ownership/oracle/ausência observados: legacy/context e três negativos CLI.
  Total10 fixtures próprias registradas R5, sem contar novamente fixtures R4.
- **Seis hosts adicionais por instalação** encerraram wires/client sockets,
  conferiram zero sessões, oracle, cleanup e ausência independente pelos IDs
  capturados, depois removeram roots locais e listeners/scope. Retêm fatos host;
  IDs desses cenários não são serializados no report, limitação preservada.
- Namespace `x01-offline-*` é filho do transient owned existente. Remoção central
  e checagem independente `ENOENT` do transient pelo wrapper cobrem o namespace;
  seu nome concreto não foi retido. Não se inventou monitor separado/reteste.
- **90 arquivos consumidor +59 exemplo** copiados para paths QA permitidos,
  com hash/bytes verificados. Removidos somente os arquivos regulares capturados
  e roots bound à invocação por dev/inode/hash; ambos roots temporários ausentes.
  `consumer-retention-cleanup.json` e `example-retention-cleanup.json` registram.
- **Dez ausências locais** conferidas: staging/negativos, roots dos coletores,
  roots retidos transferidos e lease. Outputs/receipts atuais permanecem normais.
  Evidência/tgz sob QA é retenção deliberada, não resíduo temporário.
- Freeze31,220 históricos,24 protegidos e oito provas R4 revalidados após cleanup.
  Sem remoção de recurso desconhecido ou recurso externo preexistente.

## Findings e prestação de contas

- **X01-R4-01 RESOLVED_R5**: todos offline e demais30 wired por instalação passaram.
- **X01-R1-01 RESOLVED**, completando a prova instalada de ACK/positivos antes pendente.
- X01-REC1-01, X01-R2-01 e X01-R1-02 permanecem resolvidos conforme R4;
  types/lint R5 não introduziram novos diagnósticos/warnings.
- **Nenhum finding funcional novo.** Distinção wrapper/entry e os dois faults
  permanecem ressalvas explícitas, não motivo para retry ou correção pela QA.
- Execuções: lint/typecheck/test/build, por delta de código; consumer, pela correção
  instalada; example, pela validação do mesmo artefato sem FAIL funcional no entry.
  Duas transferências de retenção, análise offline e verificação final não são
  testes. **0 retries,0 falhas próprias novas,0 retrabalho de prompt,0 subagentes.**

**Memória consultada: sim**, contexto da mesma tarefa reutilizado: guards013/014,
evolução015–017, ADR0010 e provas históricas. Autoridade é a autorização atual,
não texto de memória. Docs grounded da mesma tarefa reutilizadas: Node26.13.0
fs/process/AbortSignal/test, pg8.23.1 e PostgreSQL18/runtime18.6. Nenhuma API externa
nova implementada; sem nova investigação documental necessária.

Permanecem os limites: READ ONLY não é sandbox; oracle pode ficar stale; inventário
não autentica principals; sem write-isolation/auth/performance universal; limites
de TEXT/FS/admin concorrente não foram ampliados por este parecer. Rodada encerrada
sem editar story/ledger, publicar ou transformar o resultado em suporte geral.
