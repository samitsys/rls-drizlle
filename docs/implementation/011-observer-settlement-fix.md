# 011 — Oracle de settlement da transaction

**SETTLEMENT_ORACLE_CANDIDATE_FROZEN_PENDING_QA_RUNTIME.** Remediação autorada de
`TEST011-OBS-01 / MEDIUM`, **sem fechamento pelo autor**. Acrescenta somente O12
ao candidato unitário: **26 grupos, nenhum executado nesta tarefa**. Não é bug
novo de produção, prova nativa ou autorização de apply/runtime.

## Proveniência congelada

- Parent: [`011-observer-test-candidate.json`](evidence/011-observer-test-candidate.json),
  SHA `efbd33fac9913e8fe75bcd55565fe059b7935f0150699d8fa03aacbdd8554667`, manifest
  `6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`, inalterado.
- QA independente: [`011-observer-tests-review.md`](../qa/011-observer-tests-review.md),
  JSON SHA `a2f9d8ddbec51795ee0239165e01cd0a638805b5d93c92991246c520ed2e7034`.
  Finding: falta distinguir callback já concluído de transaction ainda pendente.
- Design FINAL: `011-active-client-error-design.md:83–95`, SHA
  `85155a1dc38e275be90a79885fc22708900ff8a3029a6b598aff7d4af42c8aa5`.
  Produção NEW `b1d00b5…` já aguarda ambos; seus cinco hashes no root foram
  conferidos e preservados. Nenhuma mudança de contrato/configuração pública.

## Delta exclusivo: O12

Target futuro: `packages/tenancy/tests/sql-executor.test.ts`, baseline **ausente /
SHA null**. Materializado somente em TMP próprio, não aplicado no checkout.

| Objeto | SHA-256 |
| --- | --- |
| Parent unit, 20.382 bytes / 369 linhas | `cfa39c7ab3325a0a1ba20642211bdf9e384507b4b2d95473ff43d981fd35a5c9` |
| Novo unit, 22.758 bytes / 426 linhas | `3e5ec995fd362ad3ddaedd8cd68ce258f652b67a4b2b0080874ede146b0f9862` |
| Diff append-only, O12 em 371–426 | `14567d080fff3217a041c729e9f385870df0b5d33b96c1167f91f079d2d7550f` |
| Manifest dos cinco targets | `1c2563b7ec103a35dc174fb1577914de7c479d96534446db789a4b993d48a09b` |

Todo o parent unit é prefixo byte-idêntico: os **14 grupos / 11.096 bytes / 214
linhas** e O01–O11 permanecem intactos. Os outros quatro targets são herdados do
record parent por hash: integration, types, schema e child188
`955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949`.
O JSON novo contém parent e novo unit UTF-8 integrais, diff, manifest, referências
dos sources herdados, baseline, inputs e mapa dos oracles.

### Oracle autorado — linhas do novo unit

| Linhas | Contrato exigido pelo teste |
| --- | --- |
| 380–382 | `await run(tx)` termina; sinaliza inspeção; barreira independente retém a transaction. |
| 387–390 | Handlers locais observam settlement da Promise real do controle, antes de devolvê-la ao helper; só então `transactionSettled` fica true. |
| 394–397 | Release conta a tentativa e exige explicitamente `workSettled` **e** `transactionSettled`, antes da release do rig. |
| 400–408 | Work marca seu finally; Promise da unidade recebe imediatamente handlers de sucesso/rejeição, com resultado discriminado por `ok`, sem truthiness do motivo. |
| 410–414 | Na janela: work true, transaction false, tentativas/release0 e unidade pendente. |
| 415–420 | Abre barreira; exige resultado por identidade, ambas as flags true e exatamente uma release normal. |
| 421–425 | `finally` abre a barreira mesmo se uma assertion falhar e aguarda unidade e transaction observadas. |

Os sinais de fallback em finally/outcome também despertam a inspeção em falhas
precoces; **não substituem a prova de callback concluído**, pois as flags de work,
transaction e unidade continuam sob assertions independentes. Handlers locais
não rejeitam por assertions; estas ficam no teste/release, e o cleanup pode drenar
as Promises mesmo se a release falhar. Sem sleep, timer, Promise.race, casts, any,
handlers globais ou evento tardio adicional.

**Mutante conceitual:** tentar release no fim do callback enquanto a transaction
continua atrás da barreira contraria `assert.equal(transactionSettled, true)` na
linha396. O contador de tentativas também acusa uma chamada precoce, mesmo antes
da release do rig. **Nenhum mutation test foi executado.** A constatação é do
oracle explícito no texto, não resultado experimental de um mutante.

## Execuções, preservação e limites

| Execução | Motivo / resultado |
| --- | --- |
| Inputs e materialização | Finding único pertinente; hashes parent/QA/design/produção conferidos, um TMP owned e baseline ausente. |
| Autoria O12 | Acrescentar a janela oposta à de O08; nenhuma alteração dos 25 grupos anteriores. |
| Preparação de metadados | Conferência textual de prefixo, grupos, barreira/assertions/linhas, hashes e manifest; não parser TS ou teste. |
| Selagem e cleanup | Persistir bytes/diff antes de remover somente TMP próprio; conferir ausência e imutabilidade dos inputs. |

Sem repetição de teste/checker, falha própria de instrumentação ou retrabalho de
prompt nesta frente. **TSC/noEmit/install/JS/emissão/runtime/DB/root gates/mutation
tests = zero.** Nenhum recurso nativo, subagente, supervisor, monitor ou MCP novo.
TMP próprio removido; nenhum processo nativo/background foi criado. Não se
inventou captura individual de PID/PGID dos comandos foreground de metadados.

Somente os dois novos records desta remediação foram escritos no checkout.
Triagem setter FINAL `922db546…` / candidato `5418…`, V4, produção, QA, stories,
plano, pipelines e registro do coordenador não foram alterados; setter não foi
repetido. Nenhum WIP do parent/proxy foi consultado ou protocolo modificado.

Node26.13.0/TS7/RC.5/pg8.23.1, strict/EOPT/skipLibCheck:false permanecem inalterados,
**não novamente validados**. Finding aguarda revisão delta independente e runtime;
não há aprovação própria, G3 integral/tsc PASS ou G4/G5. AC3 hidden rollback segue
não aceito; HIGH continua runtime unproven. Estes controles genéricos do helper
real **não são NodePgTransaction/driver/SQL/RLS ou contraprova OLD/NEW nativa**.
Handoff/recheckout/listeners continuam fora do escopo desta remediação.

Memória consultada: **sim — prompt e FINALs reaproveitados; sem novo MCP**.
