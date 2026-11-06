# QA14 — F11 Express/report concluído; residual Drizzle requer decisão humana

**Veredito: BLOCKED exclusivamente pelo residual funcional G5 Nest.**
**QA13-G5-01/Express: CLOSED_SCOPED_NEST_INSTALLED_BASELINE.**
**QA13-REPORT-01: CLOSED_SCOPED_VALIDATED_ENTRY_REPORT.**
Restam **exatamente sete diagnósticos Drizzle instalados**, native1, sem waiver G5.
Nenhum finding local novo. Rodada encerrada: não repetir instalação inalterada
para contar os mesmos sete. Coordenador precisa de decisão humana de compatibilidade.
Data local05/11/2026; execução06/11/2026 UTC,01:54–02:01.

## Input, versões e comandos

Execução somente em
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.
Autoridade `qa017-consumer-types-report-input-manifest.json`, SHA-256
`69719b9752b3c1728a37f213c372af5b455d795009589b6838f7912419b2aaf7`.
812 inputs, quatro overlays F11 exatos sobre os mesmos paths QA13;9807 deps físicas
e três symlinks internos conferidos antes/depois. Nenhum transitivo excluído.
Report F11 fechado lido/arquivado, SHA
`37399e46a6e703546c2f0fca0d54de2d2e5a8a681b14c5080bd21c5cdc192bbf`.
Reports/instrumentos QA13 reaproveitados. Sem origem, handoff ou outra frente.

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, PATH pinado;
Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5. strict/EOPT/noUncheckedIndexedAccess/
noEmitOnError:true, skipLibCheck:false, grafo comum72 entradas/1189 arquivos.
Nenhuma alteração de base/pin/driver/shim/classifier/waiver pelo QA.

| Comando/etapa | Exit | Observação |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1/exatas7 aceitas/zero locais; **não TSC/G3 PASS** |
| `npm test` | **0** | **962/962**, fail/cancelled/skipped/todo0 |
| `npm run build` | **0** | Full1/target1/emitter2/wrapper0,58 arquivos/nomaps/bin0755 |
| `npm run test:consumer` | **1** | `R014_ENTRY_NON_SUCCESS`; entry validou report BLOCKED_EXPERIMENTAL |
| `node packages/tenancy/scripts/clean-output.mjs test` / `build` | 0 / 0 | Após arquivo/revogação próprios |

Preparações test67/build58 mantiveram16 removed+16 repaired native1/oracles esperados
em cada alvo. Emissão local condicionada ADR0006/0007, **não compilação estrita
verde**. Nenhum receipt foi escrito/carimbado manualmente ou reaproveitado de QA13.
F11 offline passou: contagem runtime-only sem perder commands e forced/signal
não-runtime permanecendo unsafe. Suíte integral observada962/pass962,
duração55371,554834ms; não uma estimativa962 nem substituição por testes focais.

| Receipt | Token | SHA-256 |
| --- | --- | --- |
| test | `395166ca-1051-4d8b-80b4-5fc0a0e113dc` | `b64c69410dae0f5a03e117449ffb2c2a330b7e0d7b7e27a848d9f89f6a726f3d` |
| build | `a946a8b0-f0f7-4e0e-bff0-bf7c93d57235` | `eb1b6c00e9be4ff84739059f81211e8b72d8c0f33b58622877fcec54371cf160` |

## Express e materialização — resultado observado

`@types/express:5.0.6` exato é a única adição nos dois manifests autorizados.
Freeze017 físico Nest `2b93f684e3209c4ccc33b5143aed51f95e6eb8e260493f96d50a7151be425123`;
example `d71f9af2a9ff81c2dc2f2db51db650a4ec88cfd16107c8c20ca798d16da1121d`.
Archive014 permaneceu `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`.
Não foi reescrito/revivido como byte authority do delta.

O materializador real, com O_NOFOLLOW/identidade/hash/freeze e placeholder reversível,
chegou a INSTALL9 e CI10 Nest, ambos native0/engine-strict. A baseline TYPES11
executou depois e teve **zero TS7016**: não se infere a correção apenas do manifest.
O caminho executado passou pelos guards do manifest F11; os bytes materializados
transientes não foram retidos separadamente. Example tem freeze correto estático,
mas **não foi instalado/executado**. Fechamento Express limita-se ao Nest observado.

## Report — contadores reais agora correlacionados

Core-only: spawned/closed **1/1**, runtime ROOT_SMOKE ordinal8, commands globais
incluindo INSTALL/CI/TYPES/BUILD/AUDIT mantidos. Nest/CLI: runtime children0/0;
todos12 commands reais preservados/closed. Nada foi omitido para aparentar teardown.
Fatos G5 e gates bloqueados não foram promovidos a PASS.

O entry emitiu **`R014_ENTRY_NON_SUCCESS`**, não `R014_ENTRY_REJECTED`: o validator
independente aceitou o report **BLOCKED_EXPERIMENTAL** e os reasons **G5_BLOCKED**.
Report entry/wrapper-final/runId/bindings/candidate e hashes foram correlacionados.
Isso fecha QA13-REPORT-01 no escopo dos counts/validação instalados observados.

**Rótulo externo preservado:** o wrapper preexistente remapeia qualquer childExit
não zero para wrapper-final **FAILED/PROCESS_FAILED**, mesmo com entry report válido
BLOCKED_EXPERIMENTAL. Não foi reescrito/ocultado: os sete diagnósticos e G5_BLOCKED
permanecem no envelope. É granularidade de status existente, não novo mismatch de
counts, rejeição do validator ou motivo adicional de parada. Nenhum bloqueio cosmético.

## G5 instalado — fatos suficientes para encerrar o loop

| Ordinal | Comando/lane | PID | Native exit |
| ---: | --- | ---: | ---: |
| 1 / 2 | library PACK / AUDIT | 25601 / 25605 | 0 / 0 |
| 3 / 4 | core INSTALL / CI | 25609 / 25924 | 0 / 0 |
| 5 / 6 | core TYPES / BUILD | 25982 / 25986 | **0 / 0** |
| 7 / 8 | core AUDIT / ROOT_SMOKE | 25987 / 26042 | 0 / 0 |
| 9 / 10 | Nest INSTALL / CI | 26043 / 26310 | 0 / 0 |
| 11 | Nest TYPES | **26369** | **1** |
| 12 | Nest AUDIT | 26430 | 0 |

TYPES argv sanitizado real:
`node <owned>/tsc -p tsconfig.json --noEmit --pretty false --listFiles`.
BUILD core omite `--noEmit`. Core baseline/build diagnosticsComplete:true/zero
diagnósticos, root smoke0/optional closure ausente: dois casos core PASS.
Os43 demais casos NOT_RUN. G5 Nest diagnosticsComplete:true/closed/signalnull,
sem timeout/truncamento/spawn error, native1 e **sete**, não dez, diagnósticos.
CLI é alias da **mesma** compilação ordinal11, não outros sete erros.

### Residual QA13-G5-01/Drizzle — HIGH, funcional, decisão humana pendente

Owner: coordenador/compatibilidade de dependências; fora de autorfix local QA.
Expected: native0/zero diagnósticos sob o contrato G5. Actual: **4 TS2420+3 TS2307**.
O multiconjunto **path/linha/coluna/código/messageSha256** coincide exatamente com
o subconjunto Drizzle QA13 e com a projeção do record G3 nativo atual. Coincidência
com G3 não concede waiver instalado.

| Código | Path instalado relativo a `node_modules`:linha:coluna | messageSha256 |
| --- | --- | --- |
| TS2420 | `drizzle-orm/cockroach-core/policies.d.ts:14:15` | `a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95` |
| TS2420 | `drizzle-orm/cockroach-core/roles.d.ts:7:15` | `d2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6` |
| TS2420 | `drizzle-orm/pg-core/policies.d.ts:14:15` | `70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0` |
| TS2420 | `drizzle-orm/pg-core/roles.d.ts:8:15` | `ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631` |
| TS2307 | `drizzle-orm/singlestore/driver.d.ts:8:47` | `8084da837236ecc3bd0b31c6b59151302effe5969aa9332f5230a613aee24dea` |
| TS2307 | `drizzle-orm/singlestore/driver.d.ts:9:60` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |
| TS2307 | `drizzle-orm/singlestore/session.d.ts:9:79` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |

Mensagens resolvidas por hash exato no raw: classes Policy/Role incompatíveis com
seus interfaces em propriedades opcionais `as`/`createDb`, e módulos `mysql2`/
`mysql2/promise` ausentes no grafo SingleStore. O transcript instalado integral não
é retido pelo runner; provenance da resolução é o record G3 desta rodada, não
stdout instalado inventado. Essa limitação já conhecida é ressalva não bloqueante.

**Impacto:** compilação estrita instalada realmente não passa. Não é estético e
não prova por si falha SQL/isolamento runtime, mas bloqueia a entrega TypeScript
autorizada. **Parada obrigatória:** sem nova instalação idêntica, waiver G5, troca
de pin, driver/mysql2, shim, supressão ou base flags. Próximo passo pertence à
decisão humana sobre compatibilidade/contrato, não a mais uma rodada QA sem delta.

23 legados+11 contextuais removal/repaired, emissão Nest, DI/HTTP/SQL/CLI2 e example
**NOT_RUN/G5_BLOCKED**. Fonte SQL/HTTP015, Q7 PG e capturaQ3 não repetidos.
Lacuna I2 segundo/último setter instalado permanece aberta: sem AC4 integral/Done.

## Artefato e bindings reais

PACK fresco/ordinal1, não tgz/receipt histórico: o conteúdo distribuído não mudou,
portanto os bytes coincidem com QA13, mas receipt/authority/runId são novos.
59 membros/nomaps/bin0755 admitidos pelo inspector inalterado.

- Tgz54311 bytes, SHA256 `1d389bf499027f498c07674670f2ede54a684c847dc78cef9350d71df816a514`.
- SHA512 `9d851f234788d071d41d885dca5fe5e6109f63b4fb4c85df56d03ae4e515df0ac183f58b048b3d3284fcf9868e4bf45ce13b71bef50259d1113ba034a82ea9f3`.
- SRI `sha512-nYUfI0eI0HHUHYhdyl/l5hCfY7T7TIXfVtA65OUV3wrBg/WLBIs9MoT8+YaOS/Rc4TtxvvUCWdERO6A0qC6p8w==`.
- RunId `abf6b8d0a3e4ac37604d1c0dde39e99f`, PackAuthority
  `5e7075e7eac2c8c92b5a43d970c307b15cea53e3fd2901ade18c90ecf30a3e88`.

| Binding | Core-only | Nest/alias CLI |
| --- | --- | --- |
| lock SHA256 | `b40681f1eef8ce720ae3a2bfb49f37a5660110f0b51a52ad81f4bea035920c1b` | `63db052a9381a94183646ace19bd1913fc5a79aa59f6cd88baff70fae36c7217` |
| npm graph SHA256 | `37035f9b3b61b4cd8b314d0f90e752bc7e8bceb95376be36e038524c187b3eb3` | `03731d02e723f7d69a1df13b894ba81dec9d05f84ebe8888faec267e7350df4b` |
| compiler input graph SHA256 | `221561e6f5f5bc2e297444deb26da35c8cfdd4a4f4788b39bc159c27d65a2bec` | `34b93f0b1b84a09372995355084420ea76fc63f592d48a5caacddd3a2346b80c` |

Lock/listFiles bytes são removidos com transient; os digests/fatos reais são
retidos. Nenhum replay para recuperar saída faltante ou instalar versão diferente.

## Cleanup e conclusão causal

Wrapper: cleanupCodes:[], uncertain:false, groupEmpty:true, transientRemoved:true,
fixtureResources:[]. Units PID/PGID21537 childExit0; entry25600 childExit1; todos12
commands closed, sem escalation/deadline/signal. Nenhum dos cinco slots PG/Pool/
listener adquirido. `ps` final exit0/sem paths owned ativos; sem Docker probe/prune,
kill por regex, adoção de prefixo ou diferença de diretórios como ownership.

Reports/candidate/tgz/audits/receipts/outputs arquivados antes da revogação própria;
clean-output test/build0. Sem `.checked*`, lease, dist/test-dist no snapshot.
HOME/cache/config/tmp privados removidos por dev/ino conhecido. Sandboxes exatos
`tenancy-009-negatives-EOG6Td` e `tenancy-009-negatives-J7sW16` ausentes. Wrapper removeu
control/marker/transient e liberou lease; nenhuma recuperação manual/autoridade falsa.
812 inputs/9807 deps/três symlinks e34 reports históricos/controle intactos após.

Retidos explicitamente **sem autoridade de runtime**: snapshot;
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-qa14-1ovduxrl`
com logs/cópias; root `014-run-bcwkaT/retained` no mesmo TMP, dev16777233/ino110221699,
com evidência real. Root não deletado pelo QA; arquivos/identidades/hashes estáveis.
Não se afirma zero temporários nem suporte instalado Nest.

Uma rodada F11: input/versões → lint/types → full suite → build → consumer público
→ análise dos mesmos raws/fingerprints → arquivo/cleanup/integridade. Zero retry,
autofix, subagente, falha própria ou retrabalho de prompt. Nenhum finding local novo;
Express/report concluídos no escopo observado; residual Drizzle precisa decisão
humana. Sem story lifecycle/publicação/G3 PASS/G4 full/falsa conclusão017.

**Memória consultada: sim** — QA13/F11 e coletores existentes reaproveitados;
nenhum handoff consumido ou investigação de outra frente.
