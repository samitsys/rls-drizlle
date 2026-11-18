# 014 — Dev3: lote de correções nativas e estáticas

**AUTHOR_PENDING_QA — 05/11/2026.** Mesma frente registrada
`local-candidate-runners-gate-fixes`: **10 grupos / 11 IDs**, incluindo
GATE-04 no grupo RUN-02. Nenhum finding fechado ou gate aprovado pelo autor.

O lote foi ampliado pelo coordenador por findings concretos novos, não por
redesenho. O JSON inicial de gates era draft sem MD/par FINAL emitido; estes mesmos
dois records incorporam o lote completo. Os fixes GATE-02/03/04 já autorados foram
reutilizados. Nenhum FINAL anterior foi reescrito.

## Entradas preservadas e freeze próprio

| Evidência | SHA-256 |
| --- | --- |
| Dev3 FINAL imutável01570 | `01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507` |
| QA nativo integrado8438 | `8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed` |
| QA estático FINAL407190 | `407190ce74c40b0e49719437ebd99e177ea902d0b0036d557c5e700a3eb41d63` |

Baseline do suporte9f9e e do wrapper2b287 foi conferido antes de cada primeiro patch,
contra o `sourceUtf8` de01570, com arquivo regular/nlink1 e sem symlinks nos parents.
O review407190 refere-se àquela versão imutável, não ao WIP corrigido.

O [JSON autocontido](evidence/014-runners-gate-fixes.json) contém os dois fontes
integrais antes/depois, diffs forward/reverse, critérios por ID, raw nativo próprio
reutilizado, proveniência documental, retenção projetada e limites.

SHA-256 do JSON:
`83aef181721c32578d098128a7711794ea0dc9717cd612f0ecd3fcad6eab5507`.

| Fonte alterado | Before | After |
| --- | --- | --- |
| `packages/tenancy/tests/support/installed-consumer.ts` | `9f9e47d8d9ac2da7565f0abe53afeb744b2cb09aee25e672f3f9a08e7f191f7b` | `0d9da752a39a5184b40a81699ebcd3cf326137ac03a831d4bf7385818810fd44` |
| `packages/tenancy/scripts/run-consumer.mjs` | `2b287d01b70e8617a7a9f1ba4f533b16f030dcc4b5e119453052cc2ce31846a0` | `1bd39be8d5c0baeb0b6ca0a131acb64602c1443aa37b746f9bf660a51b1bb3b6` |

Manifesto canônico próprio2:
`67f376a3c74e540152ad276b247d6dc73f7a6f9843c1fac2171f7dd6386f1a00`.
Não é freeze combinado de Test2 ou do grafo.

## Correções autoradas — todas pendentes de QA

| Grupo / IDs | Mudança e critério preservado |
| --- | --- |
| **GATE-02 HIGH** | `pendingCases` constrói cada variante após narrowing do `CaseId`, em41 branches literais com exaustividade `never`. Preserva reason recebido e NOT_RUN/not-observed, sem cast amplo, supressão ou fabricação de facts. Compilação futura deve confirmar ausência do TS2322 local. |
| **GATE-03 MEDIUM**, só parcela Dev3 | Trim TAR percorre o ASCII original: remove somente NUL/espaço finais e espaços iniciais. Mantém regex de dígitos octais, rejeição de vazio e checks de integer/checksum/TAR. Nenhuma regra desativada ou proteção removida. |
| **RUN-01 HIGH** | Worker consulta `current_setting('app.tenant_id',true)` na conexão transacional após cada SELECT/RELATION/RAW A/B e publica a comparação realmente medida. Parent exige true nos seis cenários e null apenas em MISSING_SETTING; não atribui true por fiat. |
| **RUN-02 HIGH + GATE-04 MEDIUM** | Work é registrado por presença/identidade antes de aguardar close, conservando código do estágio/cancelamento. Drain entra no bucket cleanup separado; ambos os antigos finally foram removidos dessas composições. CLI só avança sem nenhuma falha. O close tentado não é repetido pelo cleanup externo. |
| **RUN-03 HIGH** | Todo comando finito permanece não detached no grupo original009. Após child/pipes fechados, a observação bounded do grupo exige ausência de outros membros, excluindo somente o entry vivo e o PID real do observer já aguardado. Falta de prova/descendente restante retém recursos e lease; não exige o impossível groupEmpty do entry vivo. |
| **RUN-04 MEDIUM** | CLI compartilha types/build/install ordinals reais de seu scope, mas `negatives` é NOT_APPLICABLE; Nest preserva checked23. Outras lanes não-Nest também mantêm NA. Sem outro checker/install. |
| **RUN-05 MEDIUM** | Inspector percorre somente a closure runtime/declarations do root usando os imports já extraídos. Recusa dependência opcional direta/transitiva no root; permite peers legítimos de Nest/CLI. Sem ban global de Nest, novo parser/framework, peer ou API pública. |
| **RUN-06 MEDIUM** | Decode/observação/validação/argv/recheck posteriores a `createLaunch` estão no tratamento owned. Antes de lançar entry, rollback usa somente capturas independentes ainda verificadas; incerteza retém lease/controles e registra recursos concretos, sem adotar paths do request rejeitado. |
| **RUN-07 MEDIUM** | Lista npm exige paths seguros únicos e bijeção exata com arquivos TAR reais, além de count/size/mode. Duplicar p e omitir q não admite. PackAuthority independente continua sendo a autoridade de conteúdo. |
| **RUN-08 MEDIUM** | Locks/grafos/versões/engines e stdout JSON de audit sanitizado passam a ter preimages duráveis antes do cleanup, identificados por artifacts existentes e vinculados a hashes/comandos reais. Erros/advisories não recebem aceitação automática. |

### Identidade de falhas e drain

- `Presence<unknown>`, não truthiness: `undefined/null/false/0/''` continuam sendo
  falhas presentes quando efetivamente lançadas.
- Work entra primeiro no bucket primário; close/oracle de cleanup entram separados.
  O guard existente compõe na ordem primário→cleanup com `Object.is`, sem abrir
  `.errors/.cause` de um `AggregateError` externo. Guard/permissions permanecem
  byte-idênticos; cada owner faz sua composição após cleanup.
- O código não sobrescreve `operation` com DRAIN_FAILED antes de registrar work.
  Drain isolado continua falha; drain incerto conserva `unsafeChildren`, ownership
  e UNCERTAIN. Não há retry de work nem `throw` em finally substituindo primário.
- A confirmação dos descendentes usa o grupo criado pelo **supervisor009 original**,
  cuja liderança do entry é verificada no snapshot. Os comandos não escapam desse
  containment por novo detached/group. Mesmo em término abrupto do entry, o009
  continua responsável por esse grupo.
- O entry registra **ausência de descendentes**, não groupEmpty do grupo inteiro.
  Snapshot falho/truncado ou peers restantes bloqueiam remoção. PIDs/PGID vêm de
  observação/spawn próprios, nunca de parâmetro arbitrário do caller. Isto não é
  sandbox contra processos hostis que deliberadamente escapem do grupo/sessão.
- Bootstrap não autorizado não cria RuntimeReport fictício: se rollback não for
  seguro, registra identities capturadas em diretório owned verificado ou em saída
  sanitizada de código fechado, mantendo `retainLease` mesmo se o registro falhar.

## Preimages duráveis projetados

**São produtores autorados para execução futura, não dados de runtime observados
nesta autoria.** Nenhum lock instalado/audit foi inventado ou consultado pelo autor.

| Artefato privado futuro | Conteúdo verificável após cleanup |
| --- | --- |
| `command-<ordinal>-drain.json` | PID do comando, PGID/entry original, peers observados, ausência de descendentes/falha/tempo, native exit/forced e vínculo ao command ordinal/invocation/authority/input. |
| `<scope>-install-lock.json` | UTF8 exato do lock observado antes de ci, SHA e receita do graph, scope/artefato e ordinal real INSTALL. |
| `<scope>-graph-<sha>.json` | Lock efetivo, receita `JSON.parse(utf8).packages` e SHA canônico, metadata física name/version/engines/package-json SHA, observações Node/npm e ordinals INSTALL/CI existentes. |
| `audit-<graphSha>-observation.json` | Stdout JSON/texto e stderr UTF8 sanitizados realmente observados, parse/truncation/native outcome, graph/artefato/autoridade/input e ordinal/hash do comando AUDIT. |
| `014-bootstrap-retained-<runId>.json` | Capturas originais path/dev/inode/SHA e lease-directory owned, sem conteúdo de LaunchAuthority ou token do owner; somente se rollback pré-entry for incerto. |

Limites: lock8MiB/UTF8 válido, captura de comando8MiB e arquivo retido32MiB.
Lock aceita URLs registry sem credenciais e a referência ao tgz owned real; não
serializa configs/env. Audit guarda preimage sanitizado, não objeto Error/causas.
Dados inseguros/sem prova/bounded retention falha impedem cleanup, não autorizam
apagar a evidência única e depois exigir reinstall/audit para redescobri-la.

Artifacts runtime usam `RetainedArtifact.kind='lane-result'` e os campos existentes
pathLabel/SHA/bytes. Suas identities são reconferidas antes do cleanup e após a
remoção do transient. Reuso de audit exige também o preimage anterior e os vínculos
de arquivo/comando, não apenas `clean:true` ou um hash sem conteúdo.

## Documentação reaproveitada e versões

Consultas grounded-docs do coordenador **nesta mesma tarefa** foram reaproveitadas,
sem chamadas redundantes ou pesquisa de novo desenho:

- PostgreSQL18: [functions-admin](https://www.postgresql.org/docs/18/functions-admin.html),
  `current_setting(name,missing_ok)` text/null e `set_config(...,true)` transacional.
  Fixture pin18.6; não há índice próprio18.6 nem certificação de patch pelos docs major.
- Drizzle1.0: resultados connect-neon/connect-cockroach não foram tratados como
  contrato de outro driver. A declaração **RC.5 instalada**
  `node_modules/drizzle-orm/pg-core/async/db.d.ts:308–349` foi lida/reconciliada:
  `execute(query,'objects')` retorna rows[]. SHA
  `27fa98007ea246443f23c7675b7c35c01d1881373b5b4f81787b1672b3b9c4a4`.
  Nenhum driver Neon/Cockroach foi introduzido.
- Node26: [child_process](https://nodejs.org/docs/latest-v26.x/api/child_process.html),
  liderança POSIX quando detached e sobrevivência possível após parent exit.
  O009 original foi conferido somente em leitura para a criação do grupo do entry;
  `close` do child não foi promovido a prova de descendentes encerrados.
- npm CLI11: [npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack),
  JSON/workspace/pack-destination. Bijeção npm/TAR é validação interna.

Raw Node/npm reutilizado: managed tool output indicado pelo coordenador, array2/3
`.value`, com hash/excertos no JSON. Pins previamente identificados por QA8438:
Node26.13.0, npm11.20.0, Drizzle1.0.0-rc.5, pg8.23.1, PostgreSQL18.6 e TS7.0.2.
Docs major **não certificam suporte ao pin**. Narrowing/trim/composição internos
usam a exceção documental do AGENTS, sem alterar APIs externas.

## Preservação, execuções e parada

- FINAL01570/MD,8438,407190, contrato2470 e QA613 intactos. Tipos65 linhas/15.546 bytes
  mantêm SHA `2e9c3730f07e9891ba060051236b39a94f70d860ce62b4dbef6265c39306a2ca`.
- IPC/guard/permissions, bloco23 negativos e sete assinaturas privadas conferidos
  byte a byte. Templates11 e os outros cinco arquivos do manifesto próprio anterior
  mantêm seus hashes. Sem alteração de manifests/lock/pins/009/010/011/012/013.
- Nenhum fonte Test2 em edição foi lido, alterado ou congelado aqui. As contraprovas
  RUN-05/07 permanecem com seu owner. AGENTS/story/plano/ledger/consumidor externo intocados.
- Execuções: baseline/hash+raw8438; patches GATE; correção textual de brace omitida
  (**falha própria**, sem checker); leitura do novo407190 e docs já consultados;
  patches RUN; readback/hash/serialização; reconciliação RUN-03 com containment009.
  Motivo de ampliação: **finding real novo**, não nova frente ou retrabalho de prompt.

**Zero gates autorais:** nenhum Node/JS/import/syntax-check/npm/TSC/lint/test/build/
pack/install/ci/audit/HTTP/DB/Docker/rede de produto ou sinais executados. Os resultados
8438 são históricos: lint1, typecheck1 com7 upstream+2 locais, test1 no pretest e
runtime NOT_RUN. Não foram renomeados para PASS depois dos patches.

**G3 exact7/native1 não é TSC PASS; G5 strict0 continua obrigatório, sem waiver.**
Nenhum suporte/candidato/advisory/licença foi aprovado. Rootaudit651f cleanScoped é
contexto histórico, não aprovação global ou dos grafos instalados futuros.

**Cleanup autoral0 por não alocação:** nenhum recurso de produto/TMP/container/
network próprio criado, zero resíduos próprios. Sem subagentes, polling, auto-QA,
commit/push/PR/publicação ou nova frente.

Memória consultada: **sim** — query anterior e reuso01570/8438/407190/2470/QA613/651f.
Parada neste freeze completo **AUTHOR_PENDING_QA** e nos dois reports. Uma rodada
independente cabe ao coordenador após fan-in dos FINALs; autor não aguarda Test2,
fecha findings ou recomeça contrato/TAR/worker sem finding concreto novo.
