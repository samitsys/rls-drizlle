# 014 — Dev3: conclusão autoral dos runners instalados

**AUTHOR_COMPLETE_READY_FOR_QA — 05/11/2026.**

Frente existente `local-candidate-runners-completion`, mesmo owner Dev3. Os três
fontes próprios estão completos para revisão independente. Este freeze **não é
aprovação de QA, compilação bem-sucedida, execução dos casos ou candidato validado**.
Nenhum status de story, ledger ou plano foi alterado pelo autor.

## Proveniência e fronteira

- Parcial imutável: `014-runners-implementation.md/json`, preservado integralmente.
  JSON: `43b1ca4c9c80f9af8a0ecd1531d49e02fba25d79169efe23f89e695b0de43f2c`.
- Contrato FINAL: `014-installed-report-contract.json`,
  `ba81ce5264604036474e2ad592ba22bdf9456166e772060e6e7cfa6a98b88a97`.
- QA contratual independente:
  `61369785fd67179b1dd5d6d3c6b4e39ccf25b722b742cedce48235c070534d34`;
  B014 permanece **RESOLVED_CONTRACT_SCOPED**, não reaberto.
- Reconstrução anterior `997d7263…` e efeito FINAL
  `2470b3754ec9b4452e64eeaafbd63e4e6bff3cf370de8cbf202ca03c4574e832`
  reutilizados, sem novo desenho ou mudança de API.
- Tipos FINAL conferidos byte a byte: 65 linhas, 15.546 bytes,
  `2e9c3730f07e9891ba060051236b39a94f70d860ce62b4dbef6265c39306a2ca`.
- Test2b270 preservado:
  `b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f`.
  O aviso superveniente dos cinco findings de Test2 não mudou o contrato nem
  comprovou finding de Dev3. Nenhum dos dois fontes paralelos de Test2 foi lido
  ou alterado; sua correção/revisão continua com os respectivos owners.

## Freeze próprio

O [JSON completo](evidence/014-runners-completion.json) contém os três fontes UTF-8
integrais, os sete baselines capturados antes da retomada, diffs desde43b1,
manifesto próprio, assinaturas privadas, proteção70+11, comandos futuros NOT_RUN e
registro de instrumentação. Não é freeze combinado do grafo enquanto Test2 escreve.

SHA-256 do JSON:
`01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507`.

Manifesto próprio dos sete arquivos, SHA-256 canônico:
`6381d1a443b2a7d5f8135003f25bfccfa672de11c10007d7ba7df6d669402a86`.

| Arquivo autorizado | SHA-256 final | Delta nesta retomada |
| --- | --- | --- |
| `packages/tenancy/scripts/run-consumer.mjs` | `2b287d01b70e8617a7a9f1ba4f533b16f030dcc4b5e119453052cc2ce31846a0` | Implementação concluída |
| `packages/tenancy/scripts/run-example.mjs` | `12311a6aa679e9bf12c73485e1a37204f38768bd36e9f40e5c6f68ae0bbc1478` | Delegação existente preservada |
| `packages/tenancy/tests/support/installed-consumer.ts` | `9f9e47d8d9ac2da7565f0abe53afeb744b2cb09aee25e672f3f9a08e7f191f7b` | Implementação concluída |
| `package.json` | `e86e731de67509cb4a6e9293e90fa73d6970618cc5d59a5a60750c95fcd4f3c1` | Sem novo delta |
| `package-lock.json` | `9d6fc2add05cb14ecfa91003de637ede54e39669e23a8b1571a34c80535d05a3` | Sem novo delta |
| `packages/tenancy/package.json` | `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a` | Sem novo delta |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `c96e5f3b4add27de69c6b2d01330b370d82a8a0ac79672fb7c4856c830fd28c1` | Única linha já autorizada preservada |

Os 70 hashes protegidos e os 11 templates coincidiram antes e depois da autoria.
O fonte de negativos instalado permanece
`08b68ff3f344b43ba62f9c574fd4749fab2dc6c7d73126f62993e0ed6bd7976f`.
Nenhum fonte011/012/013, harness010, verifier/classifier/preparer009 ou configuração
foi alterado. Metadata privada/0.0.0/UNLICENSED, pins, SRI e dependências preservados.

## Implementação entregue, ainda não executada

- Wrapper mantém `leaseAsync`, `verifyReceipt(test/build)` e `superviseRuntime`
  originais. Prepara `wrapper-final` dentro da lease e sela após conhecer sua
  liberação/retenção. `LEASE_FAILED` não substitui uma falha primária existente;
  incerteza real retém controles/lease, enquanto erro de relatório após drain
  comprovado não inventa recursos vivos.
- `runInstalledCandidate` implementa pack/reuso vinculados à PackAuthority real,
  inspeção TAR limitada, instalação externa normal+ci, lock/integridade/resolução
  física e rehash do pacote instalado antes dos imports e após probes/CLI/lane.
- G3 projeta o receipt009 e o raw verificado: sete tuplas exatas com localização
  canônica, posição, código e hash da mensagem integral. **Exact7/native1 nunca é
  tsc PASS.** G5 exige strict0; qualquer diagnóstico ou evidência incompleta bloqueia
  emissão/runtime daquele scope, sem waiver, fallback JS ou relaxamento de flags.
- Os 23 negativos removed/repaired restauram o fonte FINAL. CLI compartilha os
  gates reais do `installationScope`; não ganha checker ou contagem duplicada.
- Worker ESM privado importa pacote realmente instalado e main compilado do
  template. Reutiliza somente a função guard emitida autocontida por `toString`;
  não copia biblioteca/harness nem transporta capacidade administrativa.
- Seis probes programáticos usam APIs públicas, contextos Nest independentes,
  pools max1/max2, trace A→B→A e sete eventos reais da barreira. `PROBES_DONE`
  transporta somente common keys e seis `ProgramCaseResult`; aliases antigos
  `reusePid/concurrentPids/passed` não integram mais esse payload.
- Parent mede os 20 casos HTTP, respostas/datasets privados, redaction e fechamento
  de sockets. Paralelismo aguarda todos os requests com `allSettled`, inclusive
  em falha; casos iniciados não são convertidos em NOT_RUN fictício.
- Oracle/contraprovas usam somente APIs fechadas do harness010. Cardinalidade é
  registrada após await validado: baseline18/pós-probes18/final20, com ordenação
  lexical e dois writes HTTP explícitos.
- Nove casos CLI exercitam bin instalado e comandos reais; erros/JSON/exits são
  projetados sem DSN, credenciais ou causas. Cancelamento só aprova com sinal
  realmente entregue e native5 tratado; caso contrário é INCONCLUSIVE, nunca143 PASS.
- Audit mede os grafos alcançados sem short-circuit por bloqueio anterior. Reuso
  exige cache ligado a artefato/autoridade/input/grafo e aos hashes de arquivo e
  comando do relatório anterior. Advisory/falha de consulta bloqueia readiness;
  nenhum `audit fix`, override ou downgrade é aplicado.
- `performCleanupStep` permanece a única autorização de remoção PG/transient.
  Startup/work/App/pools/streams/close natural/oracle/ownership antecedem cleanup;
  incerteza conserva recursos. `entry-return` não declara sua própria saída futura;
  `wrapper-final` acrescenta fatos reais do supervisor original.

As sete funções privadas concretas estão declaradas e vinculadas em
`privateTypeContracts`. O relatório usa exclusivamente os tipos FINAL.
Há **41 IDs únicos definidos no fonte**, não 41 execuções comprovadas.

## Execuções e limites

| Execução autoral | Motivo | Resultado factual |
| --- | --- | --- |
| Reads/hash de retomada e reconstrução contratual | Reusar43b1/2470/QA613 com ownership correto | Baselines7 e proteção70+11 coincidentes |
| Patches e inspeção textual dos fontes/APIs fechadas | Concluir a frente já despachada | Fontes completos; sem prova de compilação/runtime |
| Python stdlib: hash das mensagens originais009 | Projetar tuplas exatas, não executar checker | Digests documentais incorporados |
| Python stdlib: conferência pré-freeze | Comparar novas versões, tipos e proteção após os patches | Bytes/hashes registrados no JSON |
| Serialização JSON/MD e readback final | Entregar freeze próprio autocontido | Records e manifesto conferíveis por hash |

Falhas próprias de instrumentação, não findings de produto: hunk combinado recusado
e reaplicado após leitura do estado; fronteira de `String.raw` corrigida durante
autoria; read fora do limite624 do harness corrigido com localização direcionada.
O aviso superveniente do usuário não é retrabalho de prompt.

**Zero gates autorais:** nenhum Node/JS, syntax check, npm, TSC, lint, teste,
build, install/ci, pack, audit, rede, HTTP, PostgreSQL, Docker ou sinais executados.
Os comandos futuros de lint/typecheck/test/build/consumer/example estão **NOT_RUN**.
O receipt anterior continua intacto e stale esperado; não foi consumido para
executar outputs antigos. Nenhum suporte, engine, G4/G5 ou runtime foi aprovado.

**Cleanup autoral: 0 recursos criados, 0 resíduos próprios.** Sem temporários de
produto, processos, containers ou networks criados. Sem subagentes, polling,
auto-QA, commit/push/PR/publicação, consumidor NestJS externo write ou nova frente.

Memória consultada: **sim, contexto herdado reutilizado** —2470, QA613,43b1 e
closures009/010; nenhuma nova escrita durável. Parada: freeze Dev3 completo para
QA independente e fan-in do coordenador, sem aprovação autoral de Test2 ou do grafo.
