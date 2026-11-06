# 017 — F11: tipos Express e contagem de children do report

Estado: **AUTHORED_PENDING_QA**. Owner I/@dev. Data local:05/11/2026.
Lote foreground por **QA13-G5-01, somente parte Express**, e **QA13-REPORT-01**.
Zero agentes/gates/testes/compile/install/pack/PG/runtime nesta autoria.

## Evidência e limites

Lido integralmente `docs/qa/017-context-build-pack-review.md`, SHA-256
`d4895083f7b77ea5ec621e9808337548d218b7b75fd30366d8b47ef7b0ec538b`.
Contexto I/F10 e busca dirigida na memória reaproveitados, sem reabrir pack ou
bootstraps, importar origem/patch de outra frente ou consumir handoff.

QA13 observou PACK admitido/bin0755/nomaps, core-only TYPES0/BUILD0/root-smoke0 e
Nest TYPES ordinal11/native1, dez diagnósticos reais:3 TS7016 Express,4 TS2420 e
3 TS2307 Drizzle. Os sete Drizzle foram **observados instalados**, não inferidos
do G3, e seus hashes de mensagem coincidiram com o record comum daquela rodada.
Isso continua erro funcional de compilação estrita, não cosmética ou G5 PASS.
Nenhum waiver instalado foi autorizado/implementado. O tgz histórico admitido
`1d389bf499027f498c07674670f2ede54a684c847dc78cef9350d71df816a514`
não foi executado ou adotado como autoridade para o delta novo.

## Matriz de remediação — autoria, não resultados novos

| Parte | Mudança F11 | Resultado futuro esperado, ainda não observado |
| --- | --- | --- |
| 3 TS7016 Express | Adicionar somente devDependency `@types/express: "5.0.6"` nos manifests Nest e example autorizados | Fornecer declarations Express ao conjunto instalado. Nenhuma alegação10→7 antes de QA14 executar; outros diagnósticos podem aparecer. |
| 7 Drizzle instalados | Nenhuma mudança de pin/driver/shim/flags/classifier/waiver | Continuam bloqueadores G5 conhecidos; não se prova ausência de impacto por coincidência com G3. |
| Report core children6 versus ROOT_SMOKE1 | Contar spawned/closed somente WORKER/CLI/ROOT_SMOKE; preservar comandos e todos os fatos de falha | Report bloqueado por Nest native1 pode ser validado sem rejeição espúria6≠1. Não promove status a PASS. |
| Example | Mesmo devDependency Express e freeze exato do seu manifest | Autoria somente; example não foi instalado/executado fora de admissão G5. |

## Manifests e freeze explícito

Escrita nos dois manifests limitada à adição de `@types/express: "5.0.6"` em
devDependencies. Demais deps/pins/engines/scripts/placeholder permanecem byte a
byte nas mesmas linhas. Não houve root/library manifest, lock, config, mysql2,
outro driver ou versão nova. É o pin concreto já autorizado no despacho.

`templateFreeze017` foi estendido explicitamente de cinco para **sete paths**:

- `fixtures/consumers/nest-esm/package.json` →
  `2b93f684e3209c4ccc33b5143aed51f95e6eb8e260493f96d50a7151be425123`;
- `examples/nest-http/package.json` →
  `d71f9af2a9ff81c2dc2f2db51db650a4ec88cfd16107c8c20ca798d16da1121d`.

Hashes calculados dos bytes físicos após a alteração autorizada, não de JSON
normalizado ou manifesto histórico. Não havia guard executável de count5 a mudar;
o comentário de manifests/configs idênticos014 foi reconciliado para as exceções
explícitas017/F11. Não se abriu wildcard ou personalização de deps/configs.

Archive014/producedSha/sourceUtf8 e seu hash permanecem intactos:
`fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`.
Materialização ainda valida source histórico, captura current via regular/
O_NOFOLLOW/identidade/hash, exige freeze exato e preserva a verificação reversível
do placeholder tgz. Hash/posições/fatos dos23+11 contratos TS não foram alterados.

## Contabilidade runtime-only, falhas continuam globais

O bloco de contadores de `runtimeCommand` agora chama o pequeno recorder privado
`recordCapturedCommandChildren`, também usado nas regressões offline. Ele limita
**apenas spawned/closed** a WORKER/CLI/ROOT_SMOKE com PID observado.

- INSTALL/CI/TYPES/BUILD/AUDIT/PACK e perturbations continuam todos no array
  commands com os mesmos ordinals, native exits, flags e hashes de saída.
- `forcedTermination` da lane continua considerando todos os comandos capturados
  daquela lane, inclusive não-runtime. `unsafeChildren` global continua incluindo
  forced/signal de **todos**, inclusive library. Nenhuma falha fica verde pela
  exclusão dos counts; um comando normal posterior não limpa incerteza.
- `startWorker` foi conferido: já conta spawn/close manualmente, além de active,
  streams, closeAck e descendant checks. Não passa pelo recorder e não foi editado;
  portanto não há dupla contagem. O ID WORKER continua no contrato runtime-only.
- Promise de captura só resolve no close; spawn/error/timeout, diagnostics,
  redaction, command recording e condições de emissão/G5 continuam inalterados.
  Validator do entry e schema do report não foram escritos/enfraquecidos.

## Regressões autoradas, não executadas

`package-content.test.ts` mantém todos os casos existentes e acrescenta testes
offline da função real, sem subprocessos/instalações simuladas como execução:

1. Baseline integral aceita pelo validator, depois baseline com AUDIT core e seus
   ordinals/fatos. Recorder recebe todos os commands: seis comandos core, mas um
   runtime child. Novo report com counts derivados deve ser aceito, conservando
   o array de commands byte a byte, sem apagar install/ci/compilers/audit.
2. Contraprovas após baseline: counts0/6, ROOT_SMOKE removido, forcedTermination
   e spawnFailed não podem ser mascarados como sucesso de lane/runtime.
3. Todos os IDs não-runtime têm baseline normal sem inflação de spawned/closed;
   forced e SIGTERM mantêm flag da lane/global unsafe, inclusive library global.
   PID ausente não cria child fictício; falha permanece unsafe.
4. Caso existente F05 estendido: report DATA com G5 Nest1/sete diagnósticos, core
   positivo, Nest/CLI sem runtime. Counts vêm do recorder real; validator deve
   aceitar o report **BLOCKED_EXPERIMENTAL**, rejeitar core6 e rejeitar promoção
   a LOCAL_CANDIDATE_READY_FOR_QA. Gates/commands/diagnósticos não são modificados
   pela projeção dos counts.

São fixtures DATA declaradas, não novos reports de execução instalada nem prova
de que o pacote compila. Nenhum teste rodou nesta autoria; native1/10 permanece a
última observação Nest até QA14. O objetivo é preservar a evidência do bloqueio,
não esconder seus diagnósticos ou emprestar ordinal/receipt.

## Proveniência dos cinco paths escritos

| Path | SHA-256 antes F11 | SHA-256 depois F11 |
| --- | --- | --- |
| fixtures/consumers/nest-esm/package.json | 9692be696ca5e1791c7c611438b9b5d5bd013567a6b54730322f3dfdd472ad96 | 2b93f684e3209c4ccc33b5143aed51f95e6eb8e260493f96d50a7151be425123 |
| examples/nest-http/package.json | 2874e9556d970c91355962ce821f641ca6e2c43c1984c3340a5d661a29a7522c | d71f9af2a9ff81c2dc2f2db51db650a4ec88cfd16107c8c20ca798d16da1121d |
| packages/tenancy/tests/support/installed-consumer.ts | dbc20c4bd815d2e8123b1b078bb7708d5d7241eb424447590509e7cca88e68e5 | aff905c769e8f7da6a1d668c30ee507019790052e9145659e5557558f159d96e |
| packages/tenancy/tests/package-content.test.ts | 1de9aaa976a12cccc7f5a635c647b1fda1da92cbf8d6cdd38bab5b5b11c0fb07 | 196a7a300a03599bb1baea7d8e2c22efcd879f71a3ab69e3118143c36fe20600 |
| docs/implementation/017-context-consumer-types-report-fix.md | ausente; novo | informado externamente ao próprio texto |

Somente allowlist F11 escrita. Source R/D, entry validator, scripts/pipeline,
root/library manifests/locks, base TS/tsconfigs/pins Drizzle, receipt/schema,
stories/registro e reports históricos intactos. Strict/EOPT/noUnchecked/
noEmitOnError/skipLibCheck:false e G5 native0/zero diagnósticos antes de emissão/
runtime continuam obrigatórios. Nenhuma classificação de erro como cosmético foi
usada para aprovar compilação não zero.

## Execução e parada

Uma autoria por dois findings reais/delta F11: leitura, memória dirigida, patch e
hashes. Zero agentes/gates/testes/compiler/build/install/pack/PG/runtime e nenhum
status loop. Lote local Express/report **autoradamente concluído**, não aprovado.
QA14 observará a tipagem instalada após a mudança; não se antecipa sete, zero ou
qualquer count novo. **G5 Nest permanece BLOCKED**, sem waiver. Setter segundo/
último instalado e doctor trace/cancel continuam lacunas I2 explícitas.

Critério de parada atingido. **AUTHORED_PENDING_QA**, sem fechar finding/story,
allDone, suporte geral ou publicação. Coordenador mantém stories/registro.

Memória consultada: **sim** — I/F10 e busca dirigida QA13; evidência local atual
reaproveitada, sem handoff alheio ou escrita de memória durável.
