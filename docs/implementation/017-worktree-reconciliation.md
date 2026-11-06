# M2 — Seis conflitos conciliados, sem commit

Estado atual: **MERGED_UNVALIDATED — 6/6 arquivos compostos no target**.
G5 estrito preservado; implementação ADR0009 e QA integrada independente pendentes.
A opção2 foi autorizada pelo coordenador. Nenhum gate foi executado nesta tarefa.

## Histórico STOP — primeira passagem, não estado atual

# M2 — Conciliação file-level sem commit: bloqueio de input

Estado: **BLOCKED_INPUT_CONTRACT**. Seis arquivos de código **não reconciliados**.
Única escrita desta execução: este relatório. Target em branch `main` confirmado.
Sem Git checkout/reset/stash/add/commit/push, sem remoção de worktree ou snapshots.

## Autoridade e identidade

Lidos integralmente AGENTS.md do target e ADR0009. Preservada a decisão humana de
avanço experimental com sete tuplas exatas/native1, sem TSC/G5 PASS; nenhum erro
local passa a ser aceito. O ADR distingue autorização de implementação/QA.

Backup fechado:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-merge-6cp40fvl`.
Manifesto `merge-plan.json`, SHA-256 confirmado:
`35a6dcff95803a2d8c7bd31eccda798706c712f55073fcce40aa9753cfaae2cd`.
Os seis backups main/worktree conferem com seus hashes no plano. Target conferido
contra targetSha256 antes da análise e novamente antes desta única escrita:
**zero mudanças concorrentes nos seis paths**. Nenhum código foi sobrescrito.
Origem/worktree e backups permaneceram read-only.

## M2-BLOCKED-01 — implementação experimental descrita não está no backup

O despacho descreve código MAIN com G5 experimental/exact7, emissor condicionado,
ledger e outcome experimental já implementados. Os bytes fechados main, que também
coincidem com os seis arquivos atuais do target, contêm o contrato estrito anterior:

| Evidência no backup main | Contrato efetivamente presente |
| --- | --- |
| tests/support/installed-consumer.ts:50 | G5LaneGate.status só PASS/FAIL/BLOCKED/NOT_RUN; nenhum EXACT_SEVEN_WAIVER instalado. |
| Mesmo helper:967–981 | Baseline native diferente de0 ou qualquer diagnóstico retorna emitted:false/G5_BLOCKED. Comentário explícito: os sete upstream não são waived aqui. |
| tests/installed-consumer.integration.ts:174 | Schema instalado só PASS/FAIL/BLOCKED/NOT_RUN e sem EXPERIMENTAL_READY_FOR_QA. EXACT_SEVEN_WAIVER existente é apenas libraryG3. |
| scripts/run-consumer.mjs:323 | Sucesso operacional só para LOCAL_CANDIDATE_READY_FOR_QA; nenhum ramo experimental. |
| tests/package-content.test.ts:780 | Caso T014-F05 ainda exige G5 com erros bloqueado/sem waiver consumidor. Não há os novos casos de emissão experimental descritos no despacho. |
| ADR0009:3,94 | Registra decisão/desenho e implementação/QA pendentes; não prova implementação. |

Não é diagnóstico de compilação ou reprovação da política: **nenhum gate rodou**.
É divergência verificável entre o input fechado e uma premissa obrigatória da
conciliação. Criar o emissor/ledger/waiver agora seria implementação nova, não
preservação de código dos backups, contrariando o limite de não inventar waiver.
Também não se escolheu silenciosamente ignorar o ADR e entregar como completo.

### Decisão necessária para continuar

Fornecer backup/manifesto fechado atualizado contendo a implementação experimental
que deve ser preservada; **ou** corrigir explicitamente a premissa de M2 e autorizar
conciliar somente o código existente, deixando a implementação ADR0009 pendente.
Não se pede novo aceite das sete tuplas: esse aceite já existe. Nenhuma dessas
alternativas autoriza aceitar erros locais ou declarar strict PASS.

## Proveniência dos seis conflitos — SHA-256

`after` é igual a `before main` em todas as linhas: não houve patch de código.

| Path relativo ao target | Before main = after | Ours fechado |
| --- | --- | --- |
| packages/tenancy/scripts/checked-tooling.test.mjs | 7fa32f42f6129afa04a509ae413be04b25bca11828a1be063a9de02a3c742b1c | 13fa20d6709dc5b860e4a348de989affe117cd18444d6873217b59b4c1000f4a |
| packages/tenancy/scripts/compile-checked.mjs | c7de69b4ecd4ceecf602304c3292191e293a083c44663bffb48787b52b8b19b1 | 1915d97f2c0cea9edf46627d15c09ecb4825c4395d361d58c4a8e7fe5f2c0420 |
| packages/tenancy/scripts/run-consumer.mjs | f4967203bf42f3945a82485f04ab74a235df366ff42ac0bcf5a5f1be2f20be13 | 5d8145882d7279c1ba549feb23e89222367ff25f2a5a81a76a0d4197e48ec487 |
| packages/tenancy/tests/installed-consumer.integration.ts | 43dbfa02106fa32f92d7df23f4997c0c2191138e428488cd3af49ebea4500c82 | 53837be0d2e5c1acb53644fb526690784925ca678a5ecc642ac09255e9384e99 |
| packages/tenancy/tests/package-content.test.ts | f94a0f01451f82c32fcda179bedbc30dc57d4764fbe685c08dd87ab120769c40 | 196a7a300a03599bb1baea7d8e2c22efcd879f71a3ab69e3118143c36fe20600 |
| packages/tenancy/tests/support/installed-consumer.ts | 9fad6e05c8cfd6ef436eb0bcc8d4198f527151dba69033e8cf4fff0dabf05371 | aff905c769e8f7da6a1d668c30ee507019790052e9145659e5557558f159d96e |

## Preservação e ponto de retomada

- compile-checked: finalizeBuildBin main/contraprovas e verifyBuildBin/ownership
  ours permanecem integralmente em seus inputs, ainda não compostos; sem doublechmod.
- checked-tooling: dois testes standalone adicionais main e regressões/context
  copier ours preservados; nenhum teste/ID foi removido ou movido por M2.
- run-consumer: captureBuildArtifact, rollbackCapturedLaunch/recordRetainedLaunch,
  entryLaunched e validação NODE main preservados; safe env ours preservado na origem.
- integration/support: contratos reais main de evidência/ownership e todo contexto
  ours/23+11/CLI2/resources/Darwin/counts permanecem intactos em cada versão.
- package-content: casos main de bin/env/bootstrap e casos contextuais ours intactos.
  Não foram neutralizadas contraprovas para esconder a ausência de implementação.

Não se afirma união de todos os testes num candidato merged: **não há candidato
de código escrito**. A cópia paralela dos131 paths sem conflito e dos dois docs
pertence ao coordenador e não foi inspecionada, revertida ou alterada aqui.
README/compatibility/AGENTS/ADRs/stories/registro intocados por esta execução.

Uma execução M2 por solicitação local de integração: leituras/hashs/diffs dos
backups, confirmação read-only de branch e este relatório. Zero agentes/gates/
compiler/npm/tests/pack/install/PG/runtime. O exit1 de diff significa diferenças,
não gate executado. Nenhum resultado histórico foi promovido a QA novo, stories
ou release. Setter instalado segundo/último e demais pendências não foram resolvidos.

Critério de parada: conflito real de input/escopo documentado, sem overwrite
concorrente. QA integrada independente deve aguardar a resolução e a conciliação
completa; não há validação nova ou aprovação parcial alegada.

Memória consultada: **sim** — busca dirigida; plano fornecido e comparação dos
bytes fechados prevaleceram. Não houve consumo de handoff ou escrita de memória.

## Resolução autorizada — opção2 concluída

O coordenador corrigiu a premissa política/implementação e autorizou conciliar
somente o código realmente existente. Registrou a orientação incorreta como
**RETRABALHO DE PROMPT**. Não houve novo waiver, enum experimental, emissor,
admission ou ADR. A ausência da implementação ADR0009 não bloqueia esta entrega.
O STOP acima está preservado; seus `after=main` descrevem a primeira passagem.

### Proveniência final — SHA-256

Paths relativos a `/Users/satanare/dev/rls-drizzle/packages/tenancy/`.

| Path | Before main | Ours fechado | After composto |
| --- | --- | --- | --- |
| scripts/checked-tooling.test.mjs | 7fa32f42f6129afa04a509ae413be04b25bca11828a1be063a9de02a3c742b1c | 13fa20d6709dc5b860e4a348de989affe117cd18444d6873217b59b4c1000f4a | d7e38ef5f5a9cb341890e972c3784fcfe50da33f4a25378124bc45ecfa0c15bb |
| scripts/compile-checked.mjs | c7de69b4ecd4ceecf602304c3292191e293a083c44663bffb48787b52b8b19b1 | 1915d97f2c0cea9edf46627d15c09ecb4825c4395d361d58c4a8e7fe5f2c0420 | ff64cd00dee51a593566fbb765cdf79433600713e469c68648bf792af3a6b4a6 |
| scripts/run-consumer.mjs | f4967203bf42f3945a82485f04ab74a235df366ff42ac0bcf5a5f1be2f20be13 | 5d8145882d7279c1ba549feb23e89222367ff25f2a5a81a76a0d4197e48ec487 | 0371d668447ed6ebe5a61202340dbae6eca44ab04b3da3992b0664bcd92682af |
| tests/installed-consumer.integration.ts | 43dbfa02106fa32f92d7df23f4997c0c2191138e428488cd3af49ebea4500c82 | 53837be0d2e5c1acb53644fb526690784925ca678a5ecc642ac09255e9384e99 | 7c0cbe4f5b2aadee7ff54053ab502dad8c3684505e2c95d1722e91c0f1d07f0b |
| tests/package-content.test.ts | f94a0f01451f82c32fcda179bedbc30dc57d4764fbe685c08dd87ab120769c40 | 196a7a300a03599bb1baea7d8e2c22efcd879f71a3ab69e3118143c36fe20600 | 4a75096af4ffb4f6f5e063ddd83a1f3847b6feab7ca566b10c03341d30324f3d |
| tests/support/installed-consumer.ts | 9fad6e05c8cfd6ef436eb0bcc8d4198f527151dba69033e8cf4fff0dabf05371 | aff905c769e8f7da6a1d668c30ee507019790052e9145659e5557558f159d96e | aee70797db79c0f91711a4386d4f9847e8a29387b4052523b4da05f1916f425d |

### Preservações e ajustes

- **compile-checked.mjs:** `finalizeBuildBin` main integral, manifest/inventory,
  ownership e chmod único mantidos. Freshness `verifyBuildBin` ours read-only com
  FD/identidade/mode/shebang/links, antes/depois da promoção e na receipt. Ownership
  de staging/cleanup ours composto. `withBuildBin` privado absorvido nessas duas
  responsabilidades, sem segundo chmod nem reparo em freshness.
- **checked-tooling.test.mjs:** imports main de SHA/inventory/finalizer/capture e
  seus dois testes standalone finais mantidos. Copiador `src/context` completo,
  regressões de nomaps/modes/metadata/links/shebang ours adicionados.
- **run-consumer.mjs:** `captureBuildArtifact`, packMode observado, rollback,
  retenção, `entryLaunched` e ownership main mantidos. `cleanEnvironment` tornou-se
  `prepareInstalledEnvironment`, com seis chaves ours e validação main do hint
  externo `NODE`, sem encaminhá-lo. Configs npm são verificadas e descartadas.
- **installed-consumer.integration.ts:** validator/correlação/SQL-setting main e
  G5 zero-error preservados. ContextFacts, I-CONTEXT, CLI2, negatives11 e resources5
  ours integrados aos schemas/oracles. Guard Darwin exato ours mantido; export main
  `assertEntryEnvironment` delega incondicionalmente ao guard novo, sem bypass.
- **installed-consumer.ts:** evidência retida, locks/graphs/audit preimages,
  bindings/rechecks, inspector closure/imports, bijeção npm, captura e drenagem de
  descendants main mantidos. Counters runtime-only ours não retiram evidência de
  comandos nem guards de group.empty/unsafe. Worker conserva SQL-setting após
  SELECT/RELATION/RAW main e recebe contexto/reuse/rollback/residual/concurrency/HTTP,
  coherence e CLI2 ours. `workerCloseAttempted` main impede close repetido. Cleanup
  continua usando o helper fechado, não os resource IDs observados.
  Reconciler histórico main continua exigindo11 candidates e exatamente2 amendments
  Express com parent/amendment SHA fixos. Copier verifica todos11 antes de escrever,
  aceita somente os sete overrides017 ours e copia bytes atuais verificados. Os
  sete hashes conferem com freeze017, inclusive os dois manifests Express.
- **package-content.test.ts:** todos os casos main/ours preservados, com fixtures
  contextuais, PackAuthority/positive baselines, resources, CLI2, negativos11 e
  accounting. Tail main A01–03/B01–02/E01–02/TPL01–03 mantido. Nenhum teste/ID
  apagado, nenhum negativo convertido em aprovação.

Inventário textual: checked-tooling main15/ours13 → composto15; package-content
main44/ours43 → composto53. União dos IDs presente e sem duplicatas. É contagem de
declarações, **não resultado de testes ou prova de compilação**.

T014-E01 conserva o ID, com título/expectations de validar e descartar selectors,
em vez de encaminhá-los. E02 conserva contraprovas de configs/links/nonempty/secrets.
B01 mantém PATH lifecycle/untrusted absoluto positivo; relativo/vazio/não normalizado
é negativo conforme ours. B02 mantém rejeição do hint NODE divergente antes da
reconstrução. Probes usam HOME/TMPDIR owned, seis chaves parent, sete no child Darwin,
sem NODE encaminhado. TPL01 mantém prova histórica9+2 do reconciler e compara a cópia
com bytes017 atuais. TPL02/TPL03 mantêm todas as mutações e ausência de destino no
reject. F05 segue bloqueando G5 native1/sete erros sem children Nest/CLI nem promoção,
acrescentando a contraprova dos counters. Fixtures novas continuam dados sintéticos,
nunca evidências de runtime.

### Identidade, execuções e pendências

Manifesto e backups reconferidos. Os scripts já editados foram reconhecidos como
progresso próprio pelos patches/hashes, não como writer concorrente. Os três TS
partiram dos hashes main conferidos antes das primeiras escritas. Somente os seis
paths e este relatório receberam patches. Source/backups/archives/ADRs e outputs
do coordenador não foram escritos ou revertidos.

Execuções e motivos:
1. Primeira passagem M2: inspeção/hash/diff e STOP por premissa errada do despacho;
   classificação do coordenador: **retrabalho de prompt**.
2. Continuação autorizada M2: composição6, inventário textual de símbolos/IDs,
   ausência de conflict markers, conferência de hashes/freeze017. Nenhum agente novo.
3. Duas tentativas de patch falharam atomicamente por anchors (suporte/relatório),
   sem escrita nessas tentativas; uma leitura excedeu o EOF. **Falhas próprias de
   edição/coleta**, corrigidas sem repetir gates. A chamada interrompida no transporte
   não reiniciou nem sobrescreveu o progresso existente.

**Zero gates/compiler/npm/tests/pack/install/PG/runtime executados nesta tarefa**;
nenhum Git mutante, commit/push ou remoção de worktree/snapshot. Nenhum recurso de
teste criado. Python foi usado somente para texto/hashes/inventários, sem carregar
os módulos conciliados. Não há autoaprovação ou novo PASS alegado.

Pendências: QA integrada independente do conjunto; futura implementação/QA da
admissão experimental ADR0009; provas instaladas/contextuais, inclusive setter
segundo/último, não são herdadas de014 nem produzidas por este merge. Nenhuma story
foi promovida ou publicação/suporte autorizado. Critério M2 atingido: seis conflitos
compostos sem commit; essas pendências não reabrem o bloqueio de input.

Memória consultada: **sim** — reaproveitados contexto M2/STOP, opção2 e findings
históricos fornecidos. Briefing/lista read-only não substituíram o despacho atual.
