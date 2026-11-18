# Story024 / X02-04 — QA independente R9

**FAIL — `deliveryApproved: false`.** Manifest candidato R9 verificado
independentemente (34/34 hashes + agregado `13cb8020ad30e701389c8689033b4a3e3547b921c27e48365a5e79a6676c0aa1`
batem). O patch de F024-R8-01 em
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts:168-169`
está correto e **resolve o blocker de R8**: `npm run test:postgres-js-adapter`
(`source real`, Docker/Postgres real) agora roda **com `failed:false`**, os
quatro witnesses F02 (`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
`PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`) continuam
corretos, e o oracle `assertPostgresJsResult024` aceita os 36 facts sem lançar
`POSTGRES_JS_024_RESULT_INVALID`. **Mas um blocker novo e real foi encontrado
nesta rodada**: o patch de 1 arquivo autorizado deixou destravado um segundo
arquivo com a mesma referência ao nome antigo de variant —
`packages/tenancy/tests/package-content.test.ts:977-978` — que é validado pelo
**mesmo `assertPostgresJsResult024` compartilhado**, e a suíte de units
(`npm test`) agora **regride de 2224/2224 (R8) para 2194/2224 pass, 30 fail**
(`F024-R9-01`, novo). Story continua **Review**; nenhum status/ledger alterado
por esta QA.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r9/`](evidence/024-postgres-js-adapter/r9/).
Motivo da rodada: remediação F024-R8-01 (coordenador, 1 arquivo autorizado:
`postgres-js-adapter-installed.ts`, linhas 168-169), não rerun do mesmo código.
Sessão QA nova. R1-R8 preservados e selados.

## Manifesto R9 — verificação independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R9 — 34 inputs
após F024-R8-01" (delivery024) via script Node efêmero (tmpdir, sem tocar o
repositório; script preservado em
[`verify-manifest-r9.mjs`](evidence/024-postgres-js-adapter/r9/verify-manifest-r9.mjs)).
**Todos os 34 hashes e o agregado bateram exatamente**:

- `aggregate`: `13cb8020ad30e701389c8689033b4a3e3547b921c27e48365a5e79a6676c0aa1`
  (confere com o manifesto candidato R9 do delivery024).
- Único delta contra R8 confirmado por leitura byte a byte:
  `packages/tenancy/tests/support/postgres-js-adapter-installed.ts:168-169`
  — as 3 entradas `expected` do fact `PJ04-SETUP` trocadas de
  `context/native-setter-failure-N-of-3` para
  `context/invalid-setting-key-rejected-at-construction-N-of-3`, byte a byte
  idêntico ao que `postgres-js-adapter-cases.ts` produz. Nenhuma outra entrada
  da lista `expected`, nenhuma outra validação (`statsAfterFault`/`events`/
  `secondary`) e nenhum outro arquivo do manifesto foram tocados.

## Item 1 da validação adversarial — grep global por `native-setter-failure` (achado real, novo)

Busca recursiva por `native-setter-failure` em todo o repositório (excluindo
`node_modules/` e `.git/`) encontrou, além das referências históricas
esperadas em `docs/qa/024-postgres-js-adapter-review-r8.md` e
`docs/implementation/024-postgres-js-adapter-delivery.md` (documentação de
rodadas passadas, não código executável):

- `packages/tenancy/tests/package-content.test.ts:977-978` — **referência não
  atualizada, fora do delta de 1 arquivo autorizado para F024-R8-01**:

  ```
  { id: 'PJ04-SETUP', variant: 'context/native-setter-failure-1-of-3', pids: [] },
  { id: 'PJ04-SETUP', variant: 'context/native-setter-failure-2-of-3', pids: [] },
  { id: 'PJ04-SETUP', variant: 'context/native-setter-failure-3-of-3', pids: [] },
  ```

- `packages/tenancy/.test-dist/tests/package-content.test.js:1210` e
  `packages/tenancy/.test-dist/tests/support/postgres-js-adapter-installed.js:183`
  — artefatos de build compilados (refletem fielmente o estado pré-R9 de seus
  fontes correspondentes no momento da checagem; não são fonte, apenas
  emissão).

O comentário em `package-content.test.ts:959` (`// REPORT DATA ONLY:
independent literals, never executed database evidence.`) sugeriu
inicialmente que esses literais seriam dados sintéticos decorativos, isolados
do runtime real do adapter — **essa leitura inicial estava incompleta**. Por
import real (`package-content.test.ts:17`,
`import { inspectDriverAbsence024, postgresJsTemplates024 } from
'./support/postgres-js-adapter-installed.js'`) e, mais relevante, pela cadeia
de chamada observada na falha real (ver F024-R9-01 abaixo), os `facts`
sintéticos deste arquivo **são validados pelo mesmo `assertPostgresJsResult024`
exportado de `postgres-js-adapter-installed.ts`** via o helper
`assertInstalledCase`/`caseShape` em `installed-consumer.integration.ts`. O
comentário "REPORT DATA ONLY" descreve corretamente que os dados são
independentes de uma execução real contra o banco (não são medidos ao vivo),
mas isso não os isola do oracle de validação de nomes — eles continuam
precisando bater com a lista `expected` de `postgres-js-adapter-installed.ts`.

**Conclusão do item 1: o mismatch NÃO estava limitado às 3 strings do delta de
R8.** Havia uma quarta ocorrência não coberta, em um terceiro arquivo, que o
escopo de 1 arquivo autorizado para F024-R8-01 não previa e que agora causa
uma regressão real (ver F024-R9-01).

## F024-R9-01 — regressão em `package-content.test.ts`: 30 units novos falhando (novo, blocker)

**Alta, blocker de regressão em units; introduzido pelo próprio patch de
F024-R8-01 (efeito colateral não intencional de um fix pontual), não uma
reabertura de F024-R8-01 em si.**

### Evidência

`npm test` (lane units completa) nesta rodada: **2194/2224 pass, 30 fail**
(R8 tinha 2224/2224 pass). Todas as 30 falhas lançam o mesmo erro, com a mesma
stack:

```
Error: POSTGRES_JS_024_RESULT_INVALID
    at fail (.../tests/support/postgres-js-adapter-installed.js:91:32)
    at assertPostgresJsResult024 (.../tests/support/postgres-js-adapter-installed.js:193:20)
    at result (.../tests/installed-consumer.integration.js:351:110)
    ...
    at assertInstalledCase (.../tests/installed-consumer.integration.js:678:5)
```

Os 30 testes falhos pertencem todos a `package-content.test.ts` (confirmado
pelo prefixo `test at .test-dist/tests/package-content.test.js:*` em cada
bloco de falha) e cobrem casos nominalmente não relacionados ao adapter
(`T019-I1..I9`, `T014-F01..F05`, `T017-I2*`, `F11 report`, `PJ04-INSTALLED`,
`PJ04 locality`, `X01-R7-01*`, `ADR0010 admission/reports`, `020 pack
authority`/`020 retained proof`, `PJ04 retained022`, `022 installed reports`,
`CLI report oracles`) — todos consomem o mesmo objeto de relatório construído
uma única vez no topo do arquivo (função que monta `caseResults` para o lane
`postgres-js-esm`, linhas ~958-1015), cujo `result.facts` sintético inclui as
3 entradas ainda com o nome antigo (linhas 977-978). Quando esse objeto de
relatório falha a validar, todos os testes que dependem dele (direta ou
indiretamente, por comparação estrutural do relatório completo) falham em
cascata — não são 30 bugs distintos, é 1 causa raiz com 30 sintomas.

### Causa raiz confirmada por leitura cruzada

Antes do patch de R8 (R1-R8), `postgres-js-adapter-installed.ts` tinha a lista
`expected` com o nome antigo (`context/native-setter-failure-N-of-3`), que
**coincidia** com o que `package-content.test.ts` já continha como dado
sintético — por isso a suíte de units nunca acusou esse mismatch em nenhuma
rodada R1-R8: os dois arquivos concordavam (ambos desatualizados em relação a
`postgres-js-adapter-cases.ts`, que já havia sido renomeado em R7). O patch de
F024-R8-01 corrigiu `postgres-js-adapter-installed.ts` para bater com
`postgres-js-adapter-cases.ts` (nome novo) — **resolvendo corretamente o
blocker real de R8** — mas, por não cobrir `package-content.test.ts` (fora do
delta de 1 arquivo autorizado), quebrou a concordância que existia
acidentalmente entre o oracle e o fixture sintético de units. O resultado:
`postgres-js-adapter-installed.ts` (novo nome) × `package-content.test.ts`
(nome antigo, nunca tocado) agora divergem, e é exatamente essa divergência
que `assertPostgresJsResult024` detecta e rejeita.

### Classificação

Mismatch mecânico de string, mesma natureza de F024-R8-01, porém em um par de
arquivos diferente (`postgres-js-adapter-installed.ts` ×
`package-content.test.ts`, em vez de `postgres-js-adapter-installed.ts` ×
`postgres-js-adapter-cases.ts`). Não é regressão de produto, não é breach de
isolamento, não é falha de coletor/parser/compiler. É uma segunda lacuna de
sincronização de nomes de variant entre arquivos de teste, desta vez
descoberta porque o delta de R8 alterou um dos dois lados do par que antes
coincidia por acaso.

**Não alterado produto nem teste a partir deste achado nesta QA** (fora do
mandato READONLY). Resolver exige um delta que cubra `package-content.test.ts`
(as mesmas 3 strings, linhas 977-978) em conjunto com o estado atual de
`postgres-js-adapter-installed.ts`, em uma rodada futura.

Provas: [`units.stdout.log`](evidence/024-postgres-js-adapter/r9/units.stdout.log).

## F02 — os quatro witnesses reais, revalidados neste candidato exato (não generalização de R8)

`npm run test:postgres-js-adapter` nesta rodada, contra Docker/Postgres real
(`postgres:18.6-alpine`, digest `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
mesma de R6-R8), fixture run `35e6bc4064ba5ae01bcf5033492425b6`:

- **`failed:false`**, exit 0. `result.facts.length === 36`,
  `result.resources.created === 24`, `result.resources.closed.length === 24`
  (todos os 5 campos de stats zerados nos 24), `cleanupConfirmed:true`.
- `result.protocolWitnesses` com os 4 IDs esperados, todos com
  `nextTenantClean:true`, `baselineRestored:true`, `witnessClosed:true` e
  sequência completa de 10 eventos
  (`armed → frame-held → oracle-confirmed → gate-denied → pair-dropped →
  api-rejected → stats-zero → next-tenant-clean → baseline-restored →
  witness-closed`) cada um:

| Witness | serverOutcome | apiOutcome | eventos |
| --- | --- | --- | --- |
| `PJ04-WIRE-COMMIT-LOST-ACK` | COMMITTED | REJECTED_COMMIT_UNKNOWN | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-ERROR` | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED` | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-CHILD-RECOVERY` | CHILD_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |

- As 3 entradas `PJ04-SETUP` do primeiro loop agora aparecem no JSON real com
  o **novo nome** (`context/invalid-setting-key-rejected-at-construction-N-of-3`),
  batendo com o oracle corrigido — `assertPostgresJsResult024` não lançou
  `POSTGRES_JS_024_RESULT_INVALID` nesta execução contra o fixture real (ao
  contrário da execução de units, que usa o fixture sintético desatualizado de
  `package-content.test.ts`).
- `fixture.cleanup`: `{"containerAbsent":true,"networkAbsent":true}`.

**Esta é uma revalidação própria deste candidato R9**, não uma suposição de
generalização de R8: o fixture real rodou do zero contra um container Postgres
novo (`c0c37bc18845424f175a90243564b55b5e3d04828a475d38a4c502b2c61b4687`,
`network 54c873b413aaef87bff519981662b41ded3cb3e5d74e6c09440fd5f2522c27f8`,
distintos dos IDs de R8) e produziu o mesmo resultado correto de forma
independente.

**F024-R1-02 permanece DEMONSTRATED** nesta execução, tanto no corpus bruto
quanto agora no oracle formal do lane `source real` — mas **a story continua
não aprovável** porque a suíte de units (gate anterior na ordem admitida)
regrediu por F024-R9-01.

Provas: [`source-lane.stdout.log`](evidence/024-postgres-js-adapter/r9/source-lane.stdout.log).

## Por que a aprovação formal (item 3 do mandato) não ocorre nesta rodada

A pergunta do mandato ("se tudo passar até aqui, isso seria a primeira
aprovação REAL") não se aplica: **nem tudo passou**. O gate de units, que
precede `test:postgres-js-adapter` na ordem admitida
(lint→typecheck→tooling→**test**→build→source real→consumer/example), falhou
com 30 regressões novas. Mesmo com o `source real` e o `build` executados
nesta rodada com sucesso (para fornecer ao coordenador o diagnóstico mais
completo possível, incluindo a confirmação independente dos 4 witnesses), o
veredito formal da suíte continua **FAIL** porque um gate anterior na
sequência não passou. Tratado com o mesmo rigor de qualquer outro veredito:
o fato de o `source real` ter finalmente funcionado não compensa uma
regressão nova introduzida no caminho.

## Consumer/example

**NOT_RUN.** A ordem admitida coloca consumer/example após `test` (units) na
sequência de gates; como `test` falhou nesta rodada (F024-R9-01), a mesma
convenção de parada usada em R1-R8 (nunca prosseguir além do primeiro blocker
real confirmado) se aplica aqui, mesmo que `build` e `source real` tenham sido
executados nesta rodada para completar o diagnóstico solicitado pelo mandato.
Consumer/example continua nunca alcançado em nenhuma rodada da história da
story024.

## Findings anteriores

F024-R2-01, F024-R3-01, F024-R4-01 e F024-R7-01 continuam resolvidos/passando
(confirmado pelo `source real` desta rodada: `assert.throws` nas 3 iterações
do primeiro loop, invariante `roots` preservada). F024-R6-01 continua
superado. **F024-R8-01 está resolvido** pelo patch do coordenador (confirmado
pelo `source real` desta rodada: o oracle aceita os novos nomes sem lançar
`POSTGRES_JS_024_RESULT_INVALID`). F024-R9-01 é um achado novo desta rodada,
não uma reabertura de F024-R8-01.

## Freeze, versões e emissão

Node26.13.0/npm11.20.0 absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado:
`HOME`/`TMPDIR` redirecionados para diretório efêmero próprio da sessão fora
do repositório, `PATH` restrito a node pinado + binários de sistema + docker;
nenhuma variável com DSN/segredo herdada (confirmado por varredura `env | grep
-i dsn` vazia antes dos gates).

PostgreSQL18.6/Docker29.6.1/linux-arm64, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6-R8). `package-lock.json`/`package.json` batem byte a byte
com R8 pelo manifesto (nenhuma reinstalação de dependências realizada por esta
QA).

Lint CLEAN/native0 (exit 0). Typecheck CLEAN/native0, 0 diagnostics
(`accepted=0; unexpected=0`), admissão CLEAN com patch ADR0013. Tooling:
29/29 pass nativo. **Units: 2194/2224 pass, 30 fail (F024-R9-01, novo
blocker)**. Build: EMISSION native0, 94 artifacts (108 em R8 — mesma
observação de R8: a diferença reflete apenas a emissão desta execução de
build, não alteração de produto fora do manifesto); PREPARE wrapperExit0.
Source real (`test:postgres-js-adapter`): **native0, `failed:false`**, exit 0
— oracle corrigido aceito, 4/4 witnesses corretos.

## Execuções — sequência completa (não parada antecipada, para diagnóstico completo)

Todos em 08/11/2026, cwd exclusivo acima. Node/npm absolutos pinados. Sem
polling, timeout customizado além do interno dos scripts, signals, escalation
ou replay diagnóstico de produto.

| Execução | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| `node --version` / `npm --version` | Identidade | 0 | v26.13.0 / 11.20.0 |
| verificação manifesto (34 hashes + agregado, script Node efêmero) | Confirmar candidato R9 antes de gates | — | 34/34 iguais, agregado igual |
| grep recursivo `native-setter-failure` em todo o repo | Item 1 do mandato adversarial | — | achado novo: `package-content.test.ts:977-978` não coberto pelo delta |
| `npm run lint` | Código novo (admissão) | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissão source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa | **1** | **2194/2224 pass, 30 fail — F024-R9-01 (novo)** |
| `npm run build` | Artefatos fresh (continuado para diagnóstico completo do mandato) | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` | Diagnóstico causal R9 (revalidar F024-R8-01 e os 4 witnesses F02 neste candidato exato) | 0 | **`failed:false`**, 4/4 witnesses corretos, oracle aceito |
| `docker ps -a` / `docker network ls` (filtros por ID + varredura ampla) | Verificação independente de cleanup | 0 | ambos vazios — sem resíduo |

## AC01-AC18

| AC | Estado R9 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; units regrediu (F024-R9-01); instalado real (source lane) CLEAN. |
| AC02 CAPTURE | Facts completos no `source real` (36 entradas, corretos); units regrediu no fixture sintético. |
| AC03 AUTH | Facts completos no `source real`; sem mudança. |
| AC04 SETUP | **F024-R8-01 resolvido** no `source real` (oracle aceita os novos nomes); mesma família de mismatch reaberta em `package-content.test.ts` (F024-R9-01). |
| AC05 DATA | Facts completos no `source real`; sem mudança. |
| AC06 PREPARE | Facts completos; sem mudança. |
| AC07 NESTED | Facts completos; corpus certificou todos os casos/drain nesta rodada no `source real`. |
| AC08 PRIMARY | Facts completos; identity consistente com adapter primary. |
| AC09 FAULT | Corpus de faults completo no `source real`. |
| AC10 UNKNOWN | **Quatro witnesses reais revalidados e corretos nesta rodada exata** (não generalização de R8); oracle formal agora aceita no `source real`. |
| AC11 OWN | 24 handles retornados e fechados; invariante bruta passou no `source real`. |
| AC12 GATE | Oracle de aceitação (`assertPostgresJsResult024`) PASSOU no `source real`; **mas gate de units anterior (F024-R9-01) FAIL**, então o veredito formal da suíte continua FAIL. |
| AC13 CONCURRENT | Bloco real alcançado e passou. |
| AC14 SHUTDOWN | 24 roots/resources fechados, todos os 5 campos de stats zerados. |
| AC15 SEMANTICS | Facts completos; sem resultado installed novo. |
| AC16 PACK | Build/unit validators: build PASS; unit validators com 30 regressões (F024-R9-01); pacote instalado (consumer/example) NOT_RUN. |
| AC17 CLEANUP | Físico confirmado independentemente (container/network ausentes) tanto para o `source real` desta rodada quanto para ausência de resíduos de rodadas anteriores. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o único autorizado); fresh installed (consumer/example) NOT_RUN. |

## Cleanup na mesma execução

`source real`: 24 resources retornados e fechados, todos com os cinco campos
de stats zerados. `cleanup` reportado pelo próprio fixture-runner:
`containerAbsent:true`, `networkAbsent:true`, para o container
`c0c37bc18845424f175a90243564b55b5e3d04828a475d38a4c502b2c61b4687` e a network
`54c873b413aaef87bff519981662b41ded3cb3e5d74e6c09440fd5f2522c27f8` desta
rodada.

Verificação **independente** desta QA: `docker ps -a --filter
"name=c0c37bc18845424f175a90243564b55b5e3d04828a475d38a4c502b2c61b4687"` e
`docker network ls --filter
"id=54c873b413aaef87bff519981662b41ded3cb3e5d74e6c09440fd5f2522c27f8"`
retornaram vazios; varredura ampla por nome (`adapter024`, `postgres-js`) em
`docker ps -a` e `docker network ls` também vazia (único container
pré-existente observado no host, `external-consumer-dev-postgres-1`, não pertence a
esta QA e não foi tocado). Sem resíduos físicos observados desta execução.

Nenhum recurso novo foi criado por esta QA além de: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r9/` (este relatório + logs brutos +
script de verificação de manifesto), este relatório, e diretórios `HOME`/
`TMPDIR` efêmeros fora do repositório, que não fazem parte do produto nem
precisam de cleanup no repositório.

Memória consultada: **sim** — contexto do coordenador (delivery024, R1-R8,
findings F024-R1-01 a F024-R8-01, remediação F024-R8-01, manifest candidato
R9) lido integralmente nesta sessão a partir dos documentos do próprio
repositório; sem handoff antigo de outra frente consumido (sessão QA nova).
Nenhuma consulta externa nova necessária: a causa raiz de F024-R9-01 foi
confirmada por leitura cruzada de dois arquivos de teste do próprio
repositório e pela stack trace real da falha de units.

**STOP:** FAIL independente (F024-R9-01, novo) + F024-R8-01 confirmado
resolvido no `source real` + cleanup físico confirmado (self-report do fixture
e verificação Docker independente desta QA). Sem subagentes/fixer, alteração
de source/tests/story/ledger/deps/históricos, commits/push/merge/PR/
autoaprovação. Apenas relatório/evidências R9 e outputs normais dos runners.
