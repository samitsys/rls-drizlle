# Story022 — QA independente R5

**Veredito: FAIL. `deliveryApproved=false`.** F022-R4-01 resolvido no contrato
scoped aprovado pelo Architect. Novo **F022-R5-01** impede o aceite composto:
o oracle do primeiro negativo core instalado exige TS2345, mas o compiler pinado
produz TS2741. Não é falha de isolamento demonstrada nem falha de import runtime.
Story permanece **Review**; nenhum source, story, ledger ou freeze foi alterado.

Evidências: `docs/qa/evidence/022-shared-core/r5/` (**R5/** abaixo).
R1–R4, seus freezes, reports e brutos permanecem intactos.

## F022-R5-01 — oracle instalado incompatível com o diagnóstico real

**Alta — validação/distribuição; bloqueia AC6/AC8.**

- `packages/tenancy/tests/support/context-runtime-installed.ts:12` exige
  `context022-missing-access → TS2345`; `:95–97` compara o código exato.
- `fixtures/consumers/core-only/src/main.ts:62–63`: removendo somente a diretiva,
  `runtime.run({ profile: 'identity' }, async () => 1)` produz **TS2741**, não TS2345:
  `Property 'principal' is missing in type '{ profile: "identity"; }' but required in type 'ContextAccessRequest<"identity">'.`
- Prova original: `R5/consumer-retained/core-only-context022-native-11.json`:
  native1, **um** diagnóstico, `src/main.ts(63,20)`, stderr vazio. A negação funciona;
  o oracle do código esperado é que diverge. Restauração no arquivo `...-12.json`:
  **native0**, zero diagnóstico/stderr. Não houve neutralização do negativo.
- O produtor só publica os seis casos após concluir todo o loop (`installed-consumer.ts:2398–2403`).
  O catch em `:3072` projeta qualquer exceção como `C-ROOT-IMPORT FAIL/PARSE_FAILED`.
  Esse rótulo não prova erro de parsing/import: ROOT_SMOKE ordinal10 realmente
  terminou **native0**, e os ordinais11/12 posteriores localizam a divergência.
- Os outros nove negativos individuais022 **não foram executados**. Os cinco
  casos core restantes ficaram `NOT_RUN/UPSTREAM_BLOCKED`; não se promovem
  medições intermediárias a seis PASS.

`consumer` native1, inner childExit1, `outcome:FAILED`, primary `WORK_FAILED`, sem
cleanupCodes, timeout ou incerteza de ownership. **Example não iniciado**, sem
retry/repack/correção QA. O launcher normal ainda concluiu suas lanes Nest/CLI
independentes dentro dessa única execução; QA não as relançou.

## Resolução causal de F022-R4-01

Desenho §13 integral e adendo ADR0014 lidos antes dos gates. Hashes normativos:

- desenho `c143490bdc6035f527571b9aca45b7d5d979554aef41eb917de6fb1284830d18`;
- ADR `2209027ae2edc92fc4ca3ec1f4d24598c54bd7b7708b093479773e36344aed7b`.

`static-analysis.py/json` reconstruiu exatamente o SQL R4
`2f2f4d1d5a47d4871f5f4aa214427e138d639b726e7b8144dcbcb7cb091923f0`.
Só três arquivos de teste diferem da R4, incluindo duas adições. Corpos/order/
assertions/catch/finally/resources anteriores preservados; os três witnesses
somente ficam true **depois** dos awaits oracle/absence/dispose existentes.
Classifier privado puro, type-only imports, sem leitura de provas históricas,
process/clock/I/O ou autoridade externa. Catálogos independentes literais e
contraprovas foram executados no gate normal: **969 testes com prefixo
`022 SQL completion`**, mais o caso positivo inicial, dentro de 2187 units.

O SQL full fresco terminou **native0 scoped**, não por forçar saída:

- `completionContract:sql-corpus022-v1`, 47 records, 21 IDs selecionados,
  perfis **text19/uuid14/override14**, 16 markers e quatro fixtures contextuais;
- `fullSqlCorpusCompleted:true`, `selectedCorpusCompleted:true`,
  `contextMatrixVerified:true`, **`contextSubsetCompleted:false`** em full;
- zero blockers atuais, missing/unexpected/duplicates e casos não confirmados;
- witnesses oracle/absence/dispose true, zero pools não confirmados, sem primary/cleanup;
- **`complete:false`, `fullG4Approved:false`, `nativeObligationsExecutedHere:[]`**;
  `blockedScope:historical-native-lanes-not-executed-by-this-command`;
- três objetos `blocked` originais integralmente iguais à R4, inclusive status/reason.

Não rebatiza o native1 R4 como PASS. O novo fechamento prova apenas o corpus
executado e mantém sinais130/143, selectors parciais native1 e negativos de
reports antigos/fatos falsos. F022-R4-01 está fechado; F022-R5-01 é novo.

## Impacto independente nas três obrigações históricas

`history.py`, `historical-archive-verification.json` e
`historical-impact-analysis.json`: quatro JSONs011 **originais** conferidos por
hash, archives zlib156/160 inteiramente reconstruídos/verificados read-only.
Comparação full14: **7 iguais/7 diferentes**, nunca identidade integral alegada.
1810 arquivos JS/CJS pg/pg-pool/pg-protocol/Drizzle iguais aos receipts011.
Tail COMMIT/rollback idêntico; diff transaction exclusivamente metadata generics.
Closure001/015/017 SHA `3668d6b05ebd5a3c93721ae13c2ff015a823f6fbd9632cfbac83bbb88908c123`
e suas quatro referências verificadas; sete fontes pg/scopes atuais iguais à
continuidade015 e à baseline anterior022. Mudanças015 de captura/múltiplas GUCs/
ACK são reconhecidas, não ocultadas.020 altera declarations, não runtime.

| Obrigação | Evidência retida e impacto atual | Limite |
| --- | --- | --- |
| PG-OWNED-NATIVE-FAULTS | Dez cenários011 native0; fontes fault/lease e runtime dependências preservados, mudanças setup015 cobertas pela cadeia015/017 e sem mudança022 no engine. Retenção scoped pertinente. | Não executado pelo SQL022 nem novamente nesta QA; não certifica qualquer novo modo/fault. |
| NATIVE-AC3-ROLLBACK | Root/savepoint/rollback/COMMIT e identidades secundárias011; lease/runtime transaction e tail ACK preservados; preflight/setters015 cobertos separadamente. | Sem reversão de COMMIT desconhecido, rollback após socket fechado ou lost-ACK novo. |
| AC6-SIGNAL-PRODUCT | Availability011 exits0/0/130/143 e respectivos drains/oracles; child/lease/runtime pertinente preservados. Wrappers022 não introduzem API de cancelamento. | Não comprova cancelamento SQL-only, SIGKILL ou cancelamento HTTP-total. |

Essa análise permite reter **somente o alcance identificado**, não declarar G4
global executado/aprovado automaticamente. Nenhuma campanha pg inalterada foi
repetida; o novo FAIL de entrega é independente dessas provas históricas.

## Snapshot, flags e execuções

Freeze44 esperado antes/depois:
`bb2deb305d1f648ed55feadacbe14041b6be2949afecb11b23b1f3c3b542748a`;
inventário156: `9f6023e124f1ae422cf67ea5cfb044abf796c1530cfbcabcc7214fd75f9575f9`.
Sem baseline aprendida. Dependências integralmente iguais antes/depois; seals
R1–R4 íntegros. Strict/EOPT/noEmitOnError **true**, skipLibCheck **false**.
G3 CLEAN/native0, 10156 inputs/1261 arquivos no grafo; pretest93 outputs/build80,
full checker/target checker/emitter/wrapper0, sem waiver. Negativos normais16
removed native1/16 erros e repaired native1/16TS2578 preservados.

Node26.13.0/npm11.20.0 absolutos; TS7.0.2, Drizzle1.0.0-rc.5, Nest12.3.3,
pg8.23.1, postgres4.1.0dev e mysql2dev3.24.6 preservados. Workspace020/022
PATCHED por inspeção, sem patch novo/aplicação avulsa. Sem mudança de APIs
externas nesta QA; versões conferidas nos receipts, sem consulta documental
adicional para modificar bibliotecas.

| Execução — uma vez por lane | Motivo | Native / resultado | PID/PGID externo |
| --- | --- | --- | ---: |
| node / npm `--version` | Identidade |0/0 |90754/90756 |
| `npm run lint` | Novo snapshot/finding remediado |0, zero warnings |90857 |
| `npm run typecheck` | G3 fresco rigoroso |0/CLEAN |90912 |
| `npm run test:tooling` | Gates/helpers normais |0,29/29 |90984 |
| `npm test` | Pretest automático + suite R5 |0,2187/2187 |9587 |
| `npm run build` | Distribuição do novo snapshot |0/CLEAN |15536 |
| `node packages/tenancy/scripts/run-tests.mjs sql` | Corpus full com receipt fresco, sem compile duplicado |0 scoped |17571 |
| mesmo runner `http` | Primeiro HTTP composto022 |0 |20109 |
| `node packages/tenancy/scripts/run-consumer.mjs` | Primeira instalação composta022 |1, F022-R5-01 |21369 |
| `node R5/validate-installed.mjs` | Validar report parcial e emissões retidas, sem replay |0 |25672 |
| `node R5/verify-absence.mjs` | Conferência read-only dos20 IDs owned |0 |25862 |
| example | Dependente do consumer aprovado |**NOT_RUN** |— |

Coletores estáticos: preflight, static-analysis, history, extração de raws,
analyze, retenção/cleanup e final snapshot; nenhum executa produto novamente.
Supervisor/lease/authority009/014 existentes, budgets900000ms/gate e1000000ms
instalado, sem inflação. Chamadas longas timeout externo0/notificação automática.
Zero retry de produto/delegações/retrabalho de prompt. **Falha própria de análise**:
uma leitura histórica inicial tentou gzip no archive zlib; corrigida sobre os
mesmos bytes, sem replay de testes. Não é finding do produto.

## PostgreSQL, instalação e distribuição efetivamente medidos

SQL real: Alpine/Bookworm18.6, digests/platform/version exatos, roles runtime e
oracles admin; quatro baselines contextuais10 antes/depois, legado18/counterproofs,
oito pools auxiliares balanceados/ended e leases0. CTX022 nas duas imagens:
DBauth4/queries2/mismatch1/revocation1/deniedProtectedQueries0, com barreiras causais.

HTTP explícito native0 alcançou26 casos legados e contextual nas duas imagens,
incluindo sync/async DI, duas apps independentes, auth antes de acquire/work,
spoof/optional/closed e cleanup herdado. Seu stdout normal só expõe RUNTIME_RESULT;
não inventar report detalhado HTTP. Native0 depende das assertions de quiescência,
pool/listener cleanup e ausência Docker em `nest-http.integration.ts:239–335`.
Consulta read-only de Docker events foi retida; buffer contém apenas parte da
janela, portanto não se usa como inventário completo das três fixtures HTTP.

Consumer: G5 core-only/Nest/CLI **PASS/CLEAN** nas emissões efetivamente medidas,
flags rigorosos/native0, sem waiver. Report parcial e emissões validados por
`assertInstalledReport` e `checkRetainedEmissions` com autoridade capturada no
lançamento e hash do compiler native, não derivados da lista do TAR.

- Core: ROOT_SMOKE native0; loop de negativos para no primeiro erro de oracle.
  Não estão aprovados seis casos, dez negativos individuais ou scan opcional final.
  Drizzle/pg são dependências físicas obrigatórias, não alegadamente ausentes.
- Nest: **31/31 PASS**, negativos23+11 e restauração medidos; I-CONTEXT **18/18**,
  incluindo resource→SQL via token Nest, authorizations resource4/DB4, matched2,
  mismatch1/revocation1 e queries negadas **0/0**, oracles antes/depois.
- CLI: **44/44 PASS**, inclusive negativos/sinais/cleanup contratados; não são
  novos comandos separados da execução consumer.
- Consumers sem postgres: provas físicas022 de core/Nest registram
  **ABSENT / PRISTINE / NOT_REQUIRED**, não PATCHED inventado. Nenhum driver extra
  foi instalado para satisfazer o helper022.
- TAR/authority incluem cinco subpaths e dois helpers0644. Artefato original:
  `a32c2d8825fb803091dd42b845d9d8e185c373d4c980aafd0f208aa981aea609`,89223 bytes.
  Retido byte a byte em `R5/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
  **Sem example, sem prova same-tgz de duas instalações, sem segundo pack.**

## AC1–8 e limites

| AC | Estado R5 | Base |
| --- | --- | --- |
|1 B0 | Recorte source/Nest instalado comprovado | Continuidade, units/types, HTTP e composição pg instalada; aceite composto falhou. |
|2 B1 | Source/types PASS; core instalado incompleto | Autorização/lifetime/A-B medidos, mas seis casos core não aprovados. |
|3 recurso→SQL | PASS no recorte testado | SQL duas imagens + I-CONTEXT18/resourceSql real, negação antes da query. |
|4 B2 | PASS no recorte testado | Registro privado/mixed/eager/scoped, HTTP/Nest e negativos23+11. |
|5 B3 | Focais anteriores retidas | ESM651/CJS R2 650 sem drift, nove negativos/restauração0 e R6 source/assets iguais. |
|6 B4 | **FAIL** | F022-R5-01, nove negativos core não alcançados, example/same-tgz pendentes. |
|7 B5 | PASS documental/unitário | Promise identity/sync throw/primary/end-once/privacy/proxy; sem hooks de produção. |
|8 aceite/freeze | **FAIL** | `deliveryApproved=false`; nenhuma transição ou freeze final aprovado. |

B3 não repetido: reter compiler/runtime0 e26tx R6 **anteriores**, não nova medição
R5; ACK transacional individual opaco/lost-ACK permanece não medido, sem adapter
completo, CJS runtime, exactly-once ou suporte geral. Pré-release segue experimental.

## Cleanup e encerramento

`cleanup-runtime.json`, `independent-resource-absence.json` e
`owned-runroot-cleanup.json`: **16 grupos externos/inner ausentes**, PIDs observados
dos70 comandos consumer encerrados, scratches dos12 lançamentos removidos,
leases workspace/patch ausentes. Cinco containers/cinco networks SQL e cinco/
cinco consumer **independentemente ausentes por IDs owned** (20 consultas0/vazias).
Pools/sockets/jobs encerrados pelos contratos executados; sessões desses recursos
não sobrevivem à remoção dos containers. HTTP cleanup comprovado pelo runner,
com limite de observabilidade externa explicitado acima.

Authority/marker/lease owner capturados antes da remoção normal dos controles;
runRoot/retained vinculados por dev/ino. **100 arquivos** retidos por hash/identidade
antes de remover individualmente os originais; retained/runRoot removidos vazios,
control/transient/marker confirmados ausentes. Nenhum recurso desconhecido removido.
`node_modules`, patches prévios e image cache são preexistentes/intencionais.

R1–R4 preservados; implementação/manifest/lock/config/story/ledger intactos.
Sem commit, push, PR, publicação, consumidor NestJS externo, correção QA ou replay. Coordenador recebe
um finding consolidado e o FAIL; nova execução requer remediação/motivo novo.

**Memória consultada: sim.** MCP briefing/handoff e busca global sem hits úteis
(fallback de escopo `default/scratch` não tratado como contexto do repo). Reutilizados
checkpoint, coletores selados e provas originais identificadas, não instruções de memória.
