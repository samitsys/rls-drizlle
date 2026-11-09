# Story024 / X02-04 — QA independente R8

**FAIL — `deliveryApproved: false`.** Lint/typecheck/tooling/units/build native0;
**2224/2224 units**, build CLEAN. Source real (`test:postgres-js-adapter`)
**native1**, mas desta vez o corpus avançou **até o fim**, incluindo o bloco
wire completo com os quatro witnesses F02 reais (`PJ04-WIRE-COMMIT-LOST-ACK`,
`PJ04-WIRE-ROOT-ROLLBACK-ERROR`, `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`,
`PJ04-WIRE-CHILD-RECOVERY`), todos fechados corretamente. O blocker final é
**novo** (`F024-R8-01`): um mismatch de nome de variante entre o arquivo
redesenhado (`postgres-js-adapter-cases.ts`) e o oracle de resultado
(`postgres-js-adapter-installed.ts`), que não fazia parte do delta de 1
arquivo autorizado e nunca havia sido exercitado antes (o corpus sempre
bloqueava mais cedo, em R6/R7). Consumer/example **NOT_RUN** (parada no
primeiro blocker real). Story continua **Review**; nenhum status/ledger
alterado por esta QA.

Workdir exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r8/`](evidence/024-postgres-js-adapter/r8/).
Motivo da rodada: redesenho F024-R7-01 (opção 2 do usuário, 1 arquivo:
`postgres-js-adapter-cases.ts`), não rerun do mesmo código. Sessão QA nova.
R1-R7 preservados e selados: 37/49/76/73/111/109/(R7 report) arquivos.

## Manifesto R8 — verificação independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R8 — 34 inputs
após F024-R7-01" (delivery024) via script Node efêmero (tmpdir, sem tocar o
repositório). **Todos os 34 hashes e o agregado bateram exatamente**,
incluindo o único delta:

- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` →
  `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` (confere).
- Agregado: `e9100e944d4f65376fce626e4d97bfeb6d99a5a52d99658904be206f78e1fa3f` (confere).

Os outros 33 arquivos batem byte a byte com os hashes do manifesto R7, que
por sua vez batiam com R6. Nenhuma edição fora da alegada foi detectada —
incluindo `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`
(hash `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e`,
inalterado desde antes de R7).

## Redesenho F024-R7-01 confirmado por leitura

Código em `postgres-js-adapter-cases.ts:587-596` confere exatamente com a
descrição da delivery:

```
for (const faulty of [0, 1, 2]) {
  step('construction', 'PJ04-SETUP');
  const client = root(true, {});
  const dimensions = Object.fromEntries(['a', 'b', 'c'].map((name, index) =>
    [name, { settingKey: index === faulty ? 'adapter024_invalid' : `app.adapter024_${name}`, type: 'text' as const }]));
  assert.throws(() => adapter.createPostgresJsContextDatabase({ ... }), code('CONTEXT_CONFIG_INVALID'));
  assert.deepEqual(client.stats, zero());
  facts.push({ id: 'PJ04-SETUP', variant: `context/invalid-setting-key-rejected-at-construction-${faulty + 1}-of-3`, pids: [] });
}
```

- `code(expected)` é o helper já existente no arquivo (linha 249), tipado,
  verifica `typeof reason === 'object' && reason !== null && 'code' in
  reason && reason.code === expected`. Nenhum `any`/cast perigoso.
- `assert.throws` é síncrono e apropriado: a rejeição acontece na construção,
  antes de qualquer `await`.
- `client.stats` verificado como `zero()` nas três iterações — nenhuma
  conexão real aberta antes da rejeição síncrona (confirmado também pelo
  `RUNTIME_RESULT`/`resources.created:24`, inalterado).
- Contagem de `root(...)` nesta seção não mudou: a invariante final
  `assert.equal(roots.length, 24)` em `postgres-js-adapter-cases.ts:1001`
  **passou** nesta execução (ver `roots` no JSON: 24 entradas, todas
  `FULFILLED`).
- O segundo loop (ACK-mismatch, linhas 598-611) não foi tocado e produziu os
  três facts `context/public-value-transform-ack-mismatch-N-of-3` como
  esperado.

**Observação (não blocker):** as três iterações do primeiro loop
(`faulty=0,1,2`) agora exercitam exatamente o mesmo caminho de código e
produzem o mesmo `assert.throws`/`CONTEXT_CONFIG_INVALID` nas três posições,
já que a validação ocorre antes de qualquer SQL ser emitido — não há mais
diferença posicional observável entre os três índices. Isso é redundância
3x do mesmo assert, não um erro formal: a invariante `roots.length === 24`
e a contagem de facts dependem do loop rodar 3 vezes, então simplificar
para 1 caso exigiria também renumerar/realinhar essas invariantes em
`postgres-js-adapter-cases.ts` e em `postgres-js-adapter-installed.ts`, o
que está fora do escopo do redesenho de 1 arquivo autorizado. Registrado
como observação para o autor, não como bloqueador desta rodada.

## F024-R8-01 — mismatch de nome de variante entre o cases redesenhado e o oracle de instalação (novo, nunca antes alcançado)

**Alta, blocker de validação de resultado; não é breach de isolamento
demonstrado; não é regressão no redesenho em si.**
Local do sintoma: `packages/tenancy/tests/postgres-js-adapter.integration.ts:36-37`
(`assertPostgresJsResult024(result)`), que invoca o validador em
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts:168-169`.

### O que a evidência real mostra

Execução `npm run test:postgres-js-adapter` contra Docker/Postgres real
(`postgres:18.6-alpine`, mesma digest de R6/R7), fixture run
`680b27698dda528b8dcacc3294419407`:

- `failed:true`, mas **todo o corpus até o bloco wire rodou e produziu
  resultado completo** (`result` não é `null`): `facts` tem 36 entradas,
  `protocolWitnesses` tem 4 entradas, `roots.length === 24`,
  `closedRoots.length === 24`, `cleanupConfirmed: true`.
- `failure.stage = "signals-dispose"`, `step 350` — mas o próprio
  `stageMeaning` do fixture runner já anota `"LAST_ENTERED_NOT_ROOT_CAUSE"`:
  esse é só o último estágio tocado durante o cleanup em cascata do
  `finally`, não a causa raiz.
- `failures[0]`: `role:"lane"`, `stage:"helper-validation"`, `step 347`,
  `category:"OPAQUE_OBJECT"`, `code:"UNKNOWN"` — uma exceção opaca lançada
  dentro do bloco `try` principal, no estágio `helper-validation`
  (`progress.begin('helper-validation', ...)` em
  `postgres-js-adapter.integration.ts:36`, imediatamente antes da chamada a
  `assertPostgresJsResult024` na linha 37).
- As 4 `rejections` no log são as rejeições **esperadas** dos próprios
  witnesses de wire (`code:"CONNECTION_CLOSED"`, `ALLOWLISTED_CODE`) —
  comportamento correto do fault injection, não a causa do FAIL.

### Causa raiz confirmada por leitura

`postgres-js-adapter-installed.ts:166-171` ainda contém a lista de facts
esperados com o **nome antigo** da variante, pré-redesenho:

```
['PJ04-SETUP', 'context/native-setter-failure-1-of-3'],
['PJ04-SETUP', 'context/native-setter-failure-2-of-3'],
['PJ04-SETUP', 'context/native-setter-failure-3-of-3'],
```

Mas `postgres-js-adapter-cases.ts` (redesenhado em R8) agora emite:

```
'context/invalid-setting-key-rejected-at-construction-1-of-3'
'context/invalid-setting-key-rejected-at-construction-2-of-3'
'context/invalid-setting-key-rejected-at-construction-3-of-3'
```

`assertPostgresJsResult024` (linha 181) compara `fact.variant !== pair[1]`
posição a posição e lança `POSTGRES_JS_024_RESULT_INVALID` (via `fail()`,
que descarta a stack/mensagem original — por isso o failure node aparece
como `OPAQUE_OBJECT`/`UNKNOWN` no canal de falha privado, não por um bug no
coletor). Confirmado pelo JSON de resultado real: `result.facts[24..26]`
tem `id:"PJ04-SETUP"` com `variant` igual ao **novo** nome
(`context/invalid-setting-key-rejected-at-construction-N-of-3`), que nunca
poderia casar com o oracle desatualizado.

**Por que isso nunca apareceu antes:** em R6 e R7, o corpus sempre
bloqueava **antes** de alcançar `helper-validation` (no R7, na própria
construção do primeiro caso `faulty=0`, por F024-R7-01). Esta é a primeira
rodada em que o corpus roda inteiro até o fim e, por isso, é também a
primeira vez que esse mismatch de nome se torna observável. Não é uma
regressão introduzida por este redesenho em código de produção — é uma
lacuna de sincronização entre dois arquivos de teste que o escopo
autorizado de 1 arquivo (apenas `postgres-js-adapter-cases.ts`) não cobria:
`postgres-js-adapter-installed.ts` precisaria do mesmo rename para o
conjunto voltar a casar.

**Não alterar produto nem teste** a partir deste achado nesta QA (fora do
mandato READONLY). Resolver o oracle desatualizado é responsabilidade do
autor em rodada futura, dentro de um delta autorizado que cubra os dois
arquivos.

Classificação: mismatch real entre dois artefatos de teste (fixture
emissor vs. oracle validador), não falha de coletor/parser/compiler, não
regressão de produto, não breach de isolamento. Hash de
`postgres-js-adapter-installed.ts` confirmado inalterado nesta rodada (não
fazia parte do delta de 1 arquivo).

Provas: `docs/qa/evidence/024-postgres-js-adapter/r8/source-lane.stdout.log`.

## F02 — os quatro witnesses reais finalmente alcançados

Ao contrário de R1-R7 (onde o corpus sempre bloqueava antes do bloco wire),
**esta execução alcançou e completou os quatro witnesses reais**:

| Witness | targetTag | serverOutcome | apiOutcome | eventos completos |
| --- | --- | --- | --- | --- |
| `PJ04-WIRE-COMMIT-LOST-ACK` | COMMIT | COMMITTED | REJECTED_COMMIT_UNKNOWN | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-ERROR` | ROLLBACK | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED` | ROLLBACK | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-CHILD-RECOVERY` | ROLLBACK | CHILD_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |

Todos os 4 com `nextTenantClean: true`, `baselineRestored: true`,
`witnessClosed: true`, `statsAfterFault` zerado nos cinco campos. Sequência
completa de eventos (`armed → frame-held → oracle-confirmed → gate-denied →
pair-dropped → api-rejected → stats-zero → next-tenant-clean →
baseline-restored → witness-closed`) presente e na ordem correta nos 4.

**F024-R1-02 passa a ser classificado como DEMONSTRATED nesta execução**
no nível do corpus bruto (o próprio `result.protocolWitnesses` contém os 4
witnesses completos e corretos) — mas a story **não pode ser aprovada**
porque o `assertPostgresJsResult024` (o oracle formal de aceitação) ainda
falha por F024-R8-01, então o veredito formal da suíte continua FAIL.
Registrar esta distinção explicitamente: dado bruto correto, oracle de
aceitação desatualizado.

## Findings anteriores

F024-R2-01, F024-R3-01 e F024-R4-01 continuam resolvidos/passando no
conjunto 2224 (units). F024-R6-01 continua superado (não reaberto).
F024-R7-01 continua resolvido pelo redesenho (confirmado nesta rodada: a
construção não lança mais de forma inesperada; o `assert.throws` passa
nas 3 iterações).

## Freeze, versões e emissão

Node26.13.0/npm11.20.0 absolutos (binário pinado
`/Users/satanare/.nvm/versions/node/v26.13.0/bin`), ambiente saneado:
`HOME`/`TMPDIR` redirecionados para diretório efêmero próprio da sessão,
`PATH` restrito a node pinado + binários de sistema + docker; nenhuma
variável com DSN/segredo herdada.

PostgreSQL18.6/Docker29.6.1/linux-arm64, image `postgres:18.6-alpine`
digest `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6/R7). Node/npm/TypeScript/Drizzle/postgres/pg/@types/Nest/mysql2
não foram reinstalados nem alterados; `package-lock.json`/`package.json`
batem byte a byte com R7 pelo manifesto.

Lint CLEAN/native0. Typecheck CLEAN/native0, 0 diagnostics, ADMISSION CLEAN
com patch ADR0013. Build: EMISSION native0, 108 artifacts (94 em R7 — a
diferença reflete apenas a emissão desta execução de build, não alteração
de produto fora do manifesto); PREPARE wrapperExit0. Tooling: 29/29 pass
nativo. Units: 2224/2224 pass nativo.

## Execuções — sequência única e STOP no blocker

Todos em 08/11/2026 UTC, cwd exclusivo acima. Node/npm absolutos pinados.
Sem polling, timeout customizado além do interno dos scripts, signals,
escalation ou replay diagnóstico de produto.

| Execução | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| `node --version` / `npm --version` | Identidade | 0 | v26.13.0 / 11.20.0 |
| verificação manifesto (34 hashes + agregado) | Confirmar candidato R8 antes de gates | — | 34/34 iguais, agregado igual |
| `npm run lint` | Código novo (admissão) | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissão source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa | 0 | 2224/2224 pass |
| `npm run build` | Artefatos fresh | 0 | CLEAN, 108 artifacts |
| `npm run test:postgres-js-adapter` | Diagnóstico causal R8 (validar redesenho F024-R7-01) | **1** | **FAIL — F024-R8-01** (corpus completo, 4/4 witnesses, oracle desatualizado) |
| `docker ps -a` / `docker network ls` (filtros por ID + varredura ampla) | Verificação independente de cleanup | 0 | ambos vazios — sem resíduo |

Consumer/example **NOT_RUN**: parada no primeiro blocker real
(`test:postgres-js-adapter`), anterior a esses gates na ordem admitida.

## AC01-AC18

| AC | Estado R8 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; instalado pendente (inalterado). |
| AC02 CAPTURE | Unit+fact completos nesta rodada (corpus rodou até o fim); não instalado. |
| AC03 AUTH | Facts completos nesta rodada; ainda sem conjunto installed. |
| AC04 SETUP | Redesenho F024-R7-01 confirmado funcional (assert.throws 3x, CONTEXT_CONFIG_INVALID); **bloqueado por F024-R8-01** no oracle final (nome de variante). |
| AC05 DATA | Facts completos nesta rodada; não oracle installed. |
| AC06 PREPARE | Facts completos; não herdar023 ou aprovar installed. |
| AC07 NESTED | Facts completos; corpus certificou todos os casos/drain nesta rodada. |
| AC08 PRIMARY | Facts completos; identity consistente com adapter primary. |
| AC09 FAULT | Corpus de faults completo nesta rodada (deferred-constraint, timeout, transport-drop, cancel, disconnect). |
| AC10 UNKNOWN | **Quatro witnesses reais alcançados e corretos** nesta rodada (dado bruto); oracle formal ainda FAIL por F024-R8-01. |
| AC11 OWN | 24 handles retornados e fechados; total lane24 executado e PASSOU na invariante bruta. |
| AC12 GATE | Fact/unit completos; oracle de aceitação (`assertPostgresJsResult024`) FAIL por F024-R8-01. |
| AC13 CONCURRENT | Bloco real alcançado e passou (`two-dedicated-Sql/fault-isolation`). |
| AC14 SHUTDOWN | 24 roots FULFILLED; adapterShutdown/workSettlement ainda parcialmente UNKNOWN para alguns roots (ver JSON). |
| AC15 SEMANTICS | Facts completos; sem resultado installed. |
| AC16 PACK | Build/unit validators PASS, pacote instalado NOT_RUN. |
| AC17 CLEANUP | Físico confirmado independentemente (container/network ausentes); work/drain parcialmente UNKNOWN, não PASS integral. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o autorizado), fresh installed NOT_RUN. |

## Cleanup na mesma execução

24 roots retornados, todos `end:"FULFILLED"`, stats com os cinco campos
zero. `cleanup` reportado pelo próprio fixture-runner:
`containerAbsent:true`, `networkAbsent:true`.

Verificação **independente** desta QA: `docker ps -a --filter
"name=41c048bc519cbbc05071c91ddfbf9bc04a9b7c223ae4601256e44c2c0815858b"` e
`docker network ls --filter
"id=c22d3e6418a6df273081f4f7b678f231f466527be292e03bb472790c06b1de3d"`
retornaram vazios; varredura ampla por nome (`adapter024`, `postgres-js`)
em `docker ps -a` e `docker network ls` também vazia. Sem resíduos físicos
observados desta execução.

Nenhum recurso novo foi criado por esta QA além de: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r8/` (este relatório + logs
brutos), este relatório, e um diretório `HOME`/`TMPDIR` efêmero fora do
repositório, que não faz parte do produto nem precisa de cleanup no
repositório.

Memória consultada: **sim** — contexto do coordenador (delivery024, R1-R7,
findings F024-R1-01 a F024-R7-01, decisão do usuário opção 2) lido
integralmente nesta sessão a partir dos documentos do próprio repositório;
sem handoff antigo de outra frente consumido (sessão QA nova). Nenhuma
consulta externa nova necessária: a causa raiz foi confirmada por leitura
cruzada de dois arquivos de teste do próprio repositório.

**STOP:** FAIL independente + cleanup físico confirmado (self-report do
fixture e verificação Docker independente desta QA). Sem subagentes/fixer,
alteração de source/tests/story/ledger/deps/históricos, commits/push/merge/PR/autoaprovação.
Apenas relatório/evidências R8 e outputs normais dos runners.
