# Story022 — QA independente R6

**Veredito: PASS no recorte local experimental B0–B5. `deliveryApproved=true`.**
**F022-R5-01 resolvido; nenhum finding novo.** Cinco gates comuns frescos native0,
consumer **81/81** e example **75/75**, ambos native0, pelo **mesmo tgz físico novo**.
SQL/HTTP R5 são evidências **anteriores retidas por impacto**, não execuções R6.
Elegível ao fechamento/congelamento pelo coordenador; QA não alterou story/ledger.
Story permanece **Review**. Não é publicação, suporte geral ou G4 global automatizado.

Evidências: `docs/qa/evidence/022-shared-core/r6/` (**R6/** abaixo).
R1–R5 freezes/reports/brutos preservados, inclusive seus FAIL/BLOCKED/native1.

## Resolução causal de F022-R5-01

`impact-source.json`/`impact-emitted.json` comprovam **somente duas substituições
literais, uma linha por arquivo** desde o freeze R5:

| Arquivo sob `packages/tenancy/tests/` | Alteração e SHA256 atual |
| --- | --- |
| `support/context-runtime-installed.ts:12` | Primeiro código `context022-missing-access`: TS2345→**TS2741**; `37eebd27b07b7a90cf19ef22dc3a4f85f852c6f5f3eb8665480382c217aa4153` |
| `installed-consumer.integration.ts:157` | Primeiro elemento do oracle independente `context022Codes`: mesma troca; `3e7a5bf9be3b2813b47ac17fa803e522d42b6432996bedcd32ccc8c467966f33` |

Reverter só esses dois literais em memória reproduz os hashes R5 respectivos
`9885ff870e7d355f2bb7c7eb16fe2501ca71e7b4a74c80f9ac864dd05ff6b8e7` e
`62ebc2bce5d990d01c7089a93941960383fb96c845fd1193ba90155608e9115b`.
Fixture `fixtures/consumers/core-only/src/main.ts:62–63`, diretiva/statement,
demais nove IDs/códigos e os validators estritos permanecem. Sem alternativa
permissiva, wildcard de códigos, remoção de negativos ou mudança de produto.

R5 `core-only-context022-native-11.json` continua native1/um TS2741 referente a
`principal` ausente, e `...-12.json` continua restauração native0. Em **R6**:

- seis casos core PASS, incluindo runtime, tipos, closures/ausências e boundaries;
- **dez compilações individuais**, uma diretiva removida por vez: native1,
  exatamente um diagnóstico no statement correspondente;
- códigos medidos: **TS2741, TS2322, TS2339, TS2322, TS2540, TS2339, TS2322,
  TS2322, TS2345, TS2339**; primeiro continua negando `principal` ausente;
- baseline e restauração **native0**, fonte restaurada byte a byte/hash igual.

Provas em `consumer-retained/core-only-context022-native-11.json` até `...-21.json`
e `installed-summary.json`. Não inferir resultado pelo catch genérico
`C-ROOT-IMPORT/PARSE_FAILED` da R5: aqui os raws e todos os dez resultados foram
conferidos, sem retry ou alteração QA no produto.

## Candidato, rigor e preservação

Desenho §9/§13 e adendo ADR0014 relidos. Hashes normativos inalterados:
desenho `c143490bdc6035f527571b9aca45b7d5d979554aef41eb917de6fb1284830d18`;
ADR `2209027ae2edc92fc4ca3ec1f4d24598c54bd7b7708b093479773e36344aed7b`.

- Base41 R1 conferida: `4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`.
  Oito overrides existentes + três additionalFiles literais → **44 inputs**.
- Freeze44 antes/depois: `f109c5b6eaa7dc5cabf649211f61b2a4bcbb8dc8ebe6ac3a880e9e05e9b4f886`.
- Inventário156: `b504a9ff010f9289f8d2a9c72c5b9dc37d62bff5a37992574b45df2701ce2e62`.
  Só os dois arquivos acima diferem da R5; nada aprendido como baseline permissiva.
- **10156 inputs globais/1261 arquivos no grafo**, sem particionar checker para
  excluir probes/helpers/dependências. Emissão fresca test93/build80; full checker,
  target checker, emitter e wrapper **0/CLEAN**, sem waiver/receipt antigo ativado.
- `strict:true`, `exactOptionalPropertyTypes:true`, `noEmitOnError:true`,
  `skipLibCheck:false`, NodeNext e negativos preservados. Prepares normais mantêm
  os16 locais removed native1/16 diagnósticos e repaired native1/16TS2578.
- Node**26.13.0**, npm**11.20.0**, TS**7.0.2**, Drizzle**1.0.0-rc.5**,
  Nest**12.3.3**, pg/@types/pg**8.23.1**, postgres**4.1.0dev**, mysql2**3.24.6dev**.
  Sem upgrade, shim, relaxamento, novo patch ou pin.
- Workspace020/022 **PATCHED por inspeção**, sem nova aplicação. **10012 arquivos
  de dependências** iguais à R5 e iguais antes/depois R6. Runtime/Nest/executor SQL,
  classifier/harness/scripts/packaging/helpers/configs/fixtures preservados.

Nenhuma API externa implementada/alterada nesta QA; bibliotecas/versões acima
conferidas nos artefatos locais e receipts. Grounded-docs adicional dispensado
para análise de literais/oracles internos, não substituído por API presumida.

## SQL e HTTP — PREVIOUS R5, não novos PASS

Retenção expressamente autorizada para este delta. Os dois literais alterados
pertencem à validação **instalada**, fora das closures de execução SQL/HTTP.
`impact-emitted.json` reconstrói recursivamente **24 arquivos emitidos por lane**:
todos iguais ao receipt histórico R5 **e** aos bytes da emissão fresca R6; nenhum
dos dois arquivos alterados integra essas closures. Fontes/assets nos156 paths,
scripts, pins/configs e todas as10012 dependências também conferidos.
Token de receipt fresco diferente, sem copiar/revalidar receipt antigo para uso.

| Prova anterior mantida | Identidade/proveniência | Alcance retido |
| --- | --- | --- |
| SQL full R5 native0 | `r5/sql-report.json` SHA `8e05abcb56640684fd6701b2471b00887acef75b9df049a5b378417b19ae41a8`; stdout `802be280d7adaacb9a0ae8107447315bfa60f541b7f60b7b919340d87e49b2c8` |47 records/text19-uuid14-override14,21 IDs,16 markers/quatro fixtures contextuais e uma legada; roles/oracles/ausências/pools comprovados naquele run. |
| HTTP R5 native0 | `r5/http.stdout.log` SHA `a9505d0fb6884716091b7869b24ba91cab8741c16e88a0b28bac5df8d56720f9`; invocation/streams sealed em `impact-emitted.json` |26 casos legados, contextual nas duas imagens, auth/DI/apps/closed/cleanup. Saída normal limitada a RUNTIME_RESULT, sem report detalhado inventado. |

SQL mantém `completionContract:sql-corpus022-v1`, conclusão íntegra **scoped**,
`contextSubsetCompleted:false` em full, **`complete:false`, `fullG4Approved:false`,
`nativeObligationsExecutedHere:[]`** e os três objetos blocked originais intactos.
Não executar SQL/HTTP novamente apenas por alteração do mapa global de inputs.
Nenhum recurso SQL/HTTP novo foi criado por QA R6; ausências anteriores têm seus
raws/receipts de cleanup preservados, não novas medições R6.

## Três obrigações nativas históricas e B3

Análise independente R5 retida, SHA
`13f948cb18ddd3548a4b1a843f4ea8d9ecc709e809fc06b0e3dfcdda876d03b6`.
Nesta R6 foram reconferidos os quatro JSONs011 originais na origem, fontes14 atuais,
sete retentores anteriores022 e referências de continuidade. **7/14 iguais e7
diferentes de011**; não se afirma identidade integral. Archives156/160 já verificados
integralmente na R5 permanecem sealed; sem extrair/executar staging histórico.
Closure001/015/017 SHA `3668d6b05ebd5a3c93721ae13c2ff015a823f6fbd9632cfbac83bbb88908c123`
e cadeia015–020 pertinentes preservadas. Nenhuma mudança R6 no runtime correspondente.

| Obrigação | Decisão de retenção atual | Limite preservado |
| --- | --- | --- |
| PG-OWNED-NATIVE-FAULTS | Reter dez cenários011 e disponibilidade no alcance do lifecycle/lease/engine inalterado, com a cadeia setup/contexto015–017 explicitamente própria. | Não foram executados por SQL022/R6; não certifica todo modo/fault novo. |
| NATIVE-AC3-ROLLBACK | Reter root/savepoint/rollback/COMMIT e identidades secundárias; transaction runtime/tail ACK preservados, generalização metadata type-only; setters contextuais têm prova015/017 e instalada. | Não reverte COMMIT desconhecido nem comprova rollback após socket fechado/lost ACK. |
| AC6-SIGNAL-PRODUCT | Reter availability011 exits0/0/130/143, drains/oracles e child pertinente inalterado. | Não promete cancelamento SQL-only, HTTP-total ou SIGKILL; não é execução nativa nova. |

Não há lacuna nova pertinente identificada nesses caminhos pelo delta de dois
oracles. O aceite composto abaixo considera seu alcance explicitamente, **não**
aprova G4 por um exit0 SQL ou por soma automática de hashes/status antigos.

B3: ESM**651** e CJS R2**650** inputs pertinentes sem drift; nove negativos e
restauração0 CJS **anteriores** retidos. Source/assets do **B3-R R6 histórico**
inalterados, compiler0/runtime0/26tx/cleanup prévios retidos. Isso não é nova focal
da QA R6. Helpers executados somente pelo tooling normal. ACK transacional
individual opaco/lost-ACK não medido permanece limite; sem adapter postgres.js
completo, runtime CJS geral ou suporte experimental promovido a estável.

## Distribuição instalada e mesmo artefato físico

Consumer: **6 core +31 Nest +44 CLI =81/81 PASS**.
Example: **31 aplicação +44 CLI =75/75 PASS**. Total **156/156** casos instalados.
G5 core/Nest/CLI/example medidos **PASS/CLEAN/native0**, flags rigorosos, sem waiver.
Negativos Nest**23+11** executados no consumer; exemplo corretamente
`NOT_APPLICABLE` para esse corpus de tipos, sem alegar outra execução dos negativos.

Em ambos, I-CONTEXT **18 cenários** e9 HTTP, incluindo `resource-sql-equality` via
token Nest real: authorizations **resource4/DB4**, matched queries**2**, mismatch**1**,
revocation**1**, queries mismatch/revoked **0/0**, barreiras causais e admin oracle
antes/depois. CRUD/raw/prepared/reuse/nested/concurrency/auth/rollback/HTTP e
counterproofs requeridos passaram nos respectivos workers instalados.

Core-only percorreu package.json físicos e resolução: todas categorias `@nestjs/*`,
reflect-metadata, rxjs, OTel, cache, brokers e extra drivers (incluindo postgres/
mysql2) com count0/resolve false. Hash do inventário físico
`c57ec4aa14391413ba993c235da76dbc509070d1428c197f8b5ca30352708819`.
**Drizzle e pg obrigatórios fisicamente presentes**, não incluídos na alegação de
ausência: instalação/locks/receipts e prova física022 preservados.

Cinco subpaths exatos conferidos por descriptor independente: root**2**,
context**3**, Drizzle**2**, Nest**3**, CLI**1** exports runtime; closures JS/d.ts
reais e boundaries privados com `ERR_PACKAGE_PATH_NOT_EXPORTED`. Sem wildcard
ou export interno novo. Ambos helpers obrigatórios no TAR e instalações,
modo**0644**, por autoridade pre-pack e oracles independentes, não pelo próprio TAR.

Provas físicas022 de core/Nest/example: **postgres ABSENT, declarations PRISTINE,
NOT_REQUIRED**, não PATCHED inventado. Receita020 executada conscientemente pelo
runner nas instalações que a requerem; emissão CLEAN e provas mantidas.

`assertInstalledReport` e `checkRetainedEmissions` executados independentemente
nos dois reports finais, com PackAuthority capturada durante o lançamento,
runId/lease/marker/dev/ino e compiler native pinado. Reports canônicos, inputs
antes/depois, flags/graphs e recibos físicos validados. Sem source alias.

- **Um PACK** no consumer, **zero PACK** no example.
- Original: `.../014-run-6qdBg7/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`;
  dev**16777233**, ino**117280984**, **89223 bytes**.
- SHA256 `a32c2d8825fb803091dd42b845d9d8e185c373d4c980aafd0f208aa981aea609`;
  SHA512/SRI em `same-physical-artifact.json`/reports.
- Example recebeu **exatamente esse path**. Identidade física/hash antes e depois
  iguais; original mantido até concluir ambos. Digest igual ao conteúdo R5 porque
  os deltas são testes não distribuídos; **não é reuse de TAR R5**: original R5
  já removido/ino117150350, novo PACK/original/authority R6 comprovados.
- Artefato e seus records retidos em `consumer-retained/` e `example-retained/`;
  originais owned removidos somente após retenção/validação de ambos.

## Execuções, motivos e economia

| Execução efetiva R6, uma vez | Motivo | Native / casos | PID/PGID externo |
| --- | --- | --- | ---: |
| node / npm `--version` | Identidade |0/0 |30713/30717 |
| `npm run lint` | Finding F022-R5-01 remediado/novo snapshot |0,zero warnings |32296 |
| `npm run typecheck` | Snapshot global fresco rigoroso |0/CLEAN |32348 |
| `npm run test:tooling` | Helpers/gates normais no candidato |0,29/29 |32422 |
| `npm test` | Pretest automático + suite completa |0,2187/2187 |34268 |
| `npm run build` | Build/exports novos receipts |0/CLEAN |35196 |
| `node packages/tenancy/scripts/run-consumer.mjs` | Dez negativos antes inalcançáveis + composição instalada R6 |0,81/81 |35391 |
| `node R6/validate-installed.mjs consumer` | Report/emissões independentes; sem produto replay |0 |37732 |
| `node packages/tenancy/scripts/run-example.mjs --artifact <original>` | Primeiro example022, mesmo original R6 |0,75/75 |37736 |
| `node R6/validate-installed.mjs example` | Report/emissões/same-physical independentes |0 |39667 |
| `node R6/verify-absence.mjs` | Somente consultas dos20 IDs owned, read-only |0 |40128 |
| SQL/HTTP/B3 focais | Retenção de evidência anterior justificada acima |**NOT_RUN R6** |— |

Supervisores/leases/authority existentes reutilizados. Budgets originais
900000ms/gate e1000000ms/modo, sem inflação; chamadas longas com timeout externo0,
background/notificação automática e sem polling. Todos os exits OS/child/wrapper
e streams brutos preservados. Sem subprocesso de QA adicional de produto,
retry, delegação, patch QA, retrabalho de prompt ou intervenção por sinal/timeout.

Execuções estáticas: preflight, análise de delta/closures antes/depois da emissão,
leitura/resumo dos raws, retenção/cleanup, snapshot final e seal. **Uma falha
própria de parser**: primeira execução de `analyze.py` supôs `caseIds` de negativos
também no example; o schema real é `not-run/NOT_APPLICABLE`. Corrigido o leitor e
reanalisados os mesmos brutos, sem rerun de produto. Não é finding nem waiver.

## AC1–8 — aceite independente delimitado

| AC | Decisão R6 | Evidência |
| --- | --- | --- |
|1 B0 | **PASS no recorte** | Proveniência018/019 preservada, units/types, HTTP R5 pertinente e pacote Nest instalado próprio em ambos os modos. |
|2 B1 | **PASS** | Autorização/snapshots/lifetime/callback0/hostile inputs, tipos/inferência, core6/dez negativos individuais e optional closure reais. |
|3 recurso→SQL | **PASS no recorte** | SQL duas imagens anterior retido + I-CONTEXT18 em ambas instalações novas, resource4/DB4/query2 e negações0/0. |
|4 B2 | **PASS** | Registro privado/mixed/eager/scoped/closed/accessors/proxies e negativos Nest23+11, DI/HTTP instalado. |
|5 B3 | **PASS focal retido, com limites** | ESM/CJS tipos e B3-R históricos vinculados a inputs atuais iguais; não adapter completo/suporte geral. |
|6 B4 | **PASS** | Cinco entradas/closures/barrels/private denials, core6, helpers0644, ausências físicas, G5 CLEAN e mesmo tgz original novo em ambos. |
|7 B5 | **PASS no recorte** | Promise identity/sync throw/primary/end-once/privacy/proxy e observer falho contido; não hook público ou cancelamento SQL prometido. |
|8 aceite/freeze | **PASS; elegível ao coordenador** | Snapshot fechado, writers parados,156/156 instalados, matriz/retentores atuais, raws e cleanup. QA não transiciona/congela story. |

## Cleanup e parada

`cleanup-runtime.json`, `independent-resource-absence.json`,
`owned-runroot-cleanup.json`: **15 grupos externos/inner ausentes**, **133 PIDs
observados dos comandos instalados ausentes**,12 scratches de launcher removidos;
leases workspace e patches ausentes. Pools/work/listeners/sockets drenados com
close ACK; dez containers/dez networks instalados **independentemente ausentes**
por IDs owned (20 consultas native0/saída vazia), implicando ausência de suas
sessões. Cada fixture tem ownership/admin oracle/cleanup confirmado. SQL/HTTP
anterior não criou recursos nesta R6; seus comprovantes de ausência foram retidos.

Authority/owner marker/lease owner capturados e correlacionados ao PID/PGID
externo. **118 arquivos consumer +64 example =182** retidos por bytes/hash/dev/ino;
removidos individualmente os originais vinculados, depois retained/runRoot vazios.
Control/transient/markers confirmados ausentes. Nenhum recurso desconhecido
removido. `node_modules`, patches prévios e image cache continuam intencionais.

Freeze44/inventário156, dependências e seals R1–R5 conferidos antes/depois; somente
report R6/evidência R6 escritos além dos outputs normais autorizados. Sem mudança
de implementação/story/ledger/manifest/lock/config/pins, commit/merge/push/PR,
publicação ou consumidor externo. **STOP:** nenhuma execução adicional autorizada por este
PASS; fechamento/congelamento pertence ao coordenador.

**Memória consultada: sim.** Briefing/handoff/query explícitos Nortrez/rls-drizzle;
históricos de fechamento/identidades confrontados com fontes. Nenhum handoff de
outra frente consumido. Checkpoint, coletores selados e análises R5 reaproveitados;
memória não autorizou comandos nem substituiu os bytes/testes atuais.
