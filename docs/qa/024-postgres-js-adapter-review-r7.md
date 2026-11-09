# Story024 / X02-04 — QA independente R7

**FAIL — `deliveryApproved: false`.** Lint/typecheck/tooling/units/build native0;
**2224/2224 units**, build CLEAN. Source real (`test:postgres-js-adapter`)
**native1 novamente**, agora com um blocker **diferente** de F024-R6-01:
**F024-R7-01**, uma falha sincrona na construcao do adapter (`CONTEXT_CONFIG_INVALID`),
anterior ao `assert.rejects` que a correcao F024-R6-01 pretendia validar. Consumer/
example **NOT_RUN** (parada no primeiro blocker real, antes desse gate na ordem
admitida). Quatro witnesses F02 nao alcancados nesta execucao. Story continua
**Review**; nenhum status/ledger alterado por esta QA.

Workdir exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Evidencias: [`evidence/024-postgres-js-adapter/r7/`](evidence/024-postgres-js-adapter/r7/).
Motivo da rodada: remediacao bounded F024-R6-01 (1 arquivo: `postgres-js-adapter-cases.ts`),
nao rerun do mesmo codigo. Sessao QA nova (as duas tentativas anteriores retomaram
sessao antiga com cota esgotada; esta e a primeira tentativa fresca). R1-R6
preservados e selados: 37/49/76/73/111/109 arquivos.

## Manifesto R7 — verificacao independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R7 — 34 inputs apos
F024-R6-01" (delivery024) via script Node efemero (tmpdir, sem tocar o repositorio).
**Todos os 34 hashes e o agregado bateram exatamente**, incluindo o unico delta:

- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` →
  `149af0319ef5d8f44783d4d4ea4d40f7ff51037fcc4b9d3f88bbb17cbd11e131` (confere).
- Agregado: `f76caa8cd9349c289ab57c45c95ee275b491f49e32130b5cf06c395ebc8a1ff9` (confere).

Os outros 33 arquivos batem byte a byte com os hashes do "Manifest candidato R6".
Nenhuma edicao fora da alegada (linhas 594/599/602 do helper) foi detectada.

## F024-R7-01 — a correcao de F024-R6-01 move a falha para a validacao propria do adapter, nao para o SQLSTATE 42704 do PostgreSQL

**Alta, blocker de validacao runtime; nao e breach de isolamento demonstrado.**
Local: `packages/tenancy/tests/support/postgres-js-adapter-cases.ts:594-599`,
caso `faulty=0` (primeiro dos tres indices do loop native-setter), mesmo ponto
do finding anterior.

### O que a evidencia real mostra

Execucao `npm run test:postgres-js-adapter` contra Docker/Postgres real
(`postgres:18.6-alpine`, mesma digest de R6), fixture run `79dc81409f459f616ab9a5653487f218`:

- `failed:true`, `result:null`.
- `failure.stage = "construction"`, `failure.caseId = "PJ04-SETUP"`, `step 200`
  (nao mais `step 201`/stage `"transaction"` como em R6).
- `failures[0]`: `role:"body"`, `category:"OPAQUE_OBJECT"`, `code:"UNKNOWN"`,
  **sem** `assertion.operator` reconhecido (`"UNKNOWN"`) — ao contrario de R6,
  onde `failures[0]` era `category:"ASSERTION"`/`operator:"rejects"`. Ou seja,
  **o teste nem chegou a `assert.rejects` desta vez**: algo lancou de forma
  sincrona durante a construcao do `db` (linha 595), antes da linha 599 rodar.
- `failures[1]` (role `lane`, `root-stats`/step218) tem a mesma `identity:1` —
  mesma causa unica propagada, nao duas falhas independentes (mesmo padrao do R6).
- Nove `roots` com `end:"FULFILLED"` e `stats` zerado (steps 202-218), igual ao
  padrao de cleanup do R6.

### Causa raiz confirmada por leitura + probe real contra o artefato buildado

`packages/tenancy/src/context/config.ts:82-91` define:

```
const settingName = /^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/;
export function isSettingKey(value, contextual) {
  return typeof value === 'string' && settingName.exec(value)?.[0] === value
    && (!contextual || Buffer.byteLength(value, 'utf8') <= 63);
}
```

`isSettingKey` **exige exatamente um ponto** (formato `namespace.chave`). Para o
path de contexto (`createPostgresJsContextDatabase`), `captureContextOptions`
(`src/postgres-js/capture.ts:49`) chama `defineRlsContext(fields.context...)`,
que em `src/context/config.ts:113` executa `isSettingKey(settingKey, true)` **por
dimensao**, e lanca `TenancyError('CONTEXT_CONFIG_INVALID')` sincronamente se
qualquer `settingKey` nao casar o regex — **antes** de `engine()`/`claimSql()`
serem alcancados, portanto muito antes de qualquer `set_config`/SQLSTATE.

Probe isolado, read-only, contra o artefato ja buildado (`dist/context/config.js`,
sem alterar produto/fonte):

```
with-dot (R6 original pg.adapter024_invalid): true
without-dot (R7 candidate adapter024_invalid): false
```

(`docs/qa/evidence/024-postgres-js-adapter/r7/probe-isSettingKey.mjs` e
`probe-isSettingKey.stdout.log`.)

**Conclusao:** a correcao F024-R6-01 trocou `settingKey` de `'pg.adapter024_invalid'`
(com ponto, passa `isSettingKey`) para `'adapter024_invalid'` (sem ponto, **falha**
`isSettingKey`). Isso faz `adapter.createPostgresJsContextDatabase({...})` (linha 595)
lancar `TenancyError('CONTEXT_CONFIG_INVALID')` de forma **sincrona**, fora de
qualquer `try/catch` do teste e antes da linha 599 (`assert.rejects(db.transaction(...),
reason => nativeState(reason) === '42704')`) sequer executar. O validador
`nativeState(reason) === '42704'` nunca e exercitado: nao ha SQLSTATE nenhum
envolvido, porque a chamada nunca chega ao PostgreSQL. Isso e exatamente o
cenario **(b)** que a propria delivery024 previu como risco nao descartado:
*"se o driver bloquear nomes sem ponto antes de alcancar o PostgreSQL, e outro
achado a reportar"* — confirmado aqui, so que o bloqueio e da biblioteca
(`isSettingKey`), nao do driver `postgres`.

A hipotese original de F024-R6-01 (PostgreSQL aceita nomes com ponto como custom
parameter sem validar catalogo, rejeitando com `42704` apenas nomes sem ponto)
**pode ainda ser verdadeira ao nivel do protocolo PostgreSQL** — isso nao foi
refutado aqui — mas e **inatingivel pela API publica da biblioteca** com uma
unica dimension, porque `isSettingKey` rejeita o valor antes de qualquer SQL ser
emitido. O caso de teste nunca testa o comportamento nativo do Postgres; testa
(incorretamente) a validacao sincrona da propria lib.

**Nao concluir** que isso prova ou refuta a causa de F024-R6-01 no nivel do
protocolo PostgreSQL; nao foi reaberto nenhum experimento alem deste caso.
**Nao alterar produto** (`isSettingKey`/`defineRlsContext`) a partir deste achado:
a validacao em si parece correta e intencional (API publica exige
`namespace.chave`); o problema e a escolha do valor de fixture no teste, que
precisa satisfazer `isSettingKey` **e** ainda assim ser rejeitado nativamente
pelo PostgreSQL como GUC desconhecido — por exemplo algo como
`app.adapter024_invalid_unknown_guc` (com ponto, para passar `isSettingKey`,
mas sem corresponder a nenhum GUC real nem custom parameter com namespace
registrado) precisa ser revalidado experimentalmente; **nao assumir que esse
exemplo funciona sem confirmar via oracle real**, dado que PostgreSQL aceita
*qualquer* `namespace.chave` como custom parameter sem registro previo (essa e
precisamente a causa original de F024-R6-01). Resolver esse requisito e
responsabilidade do autor, nao desta QA.

Classificacao: mismatch real entre fixture do teste e contrato de validacao da
propria biblioteca. Nao e falha de coletor/parser/compiler; nao e regressao em
`isSettingKey` (comportamento documentado/intencional do regex, inalterado
nesta rodada — hash de `src/context/config.ts` nao mudou e nao faz parte do
manifest 34 porque nao foi tocado por nenhuma remediacao R1-R7).

Provas: `docs/qa/evidence/024-postgres-js-adapter/r7/source-lane.stdout.log`
(SHA256 `97878139a38881d4cd098198734c31b924f2b8df47025347b1ac0c0589820b83`),
`probe-isSettingKey.mjs`/`probe-isSettingKey.stdout.log`.

## F024-R6-01 — superado por F024-R7-01, nao reaberto

A alteracao de linha 594 (`settingKey` sem ponto) e a adicao do validador
`nativeState(reason)==='42704'` na linha 599 continuam presentes e inalteradas
em relacao ao delivery; o `assert.rejects` em si nunca foi exercitado nesta
rodada porque a construcao falha antes dele. Nao ha evidencia nesta execucao
de que o `nativeState(reason)==='42704'` funcione ou nao contra um GUC
desconhecido real — isso continua **nao testado**. F024-R6-01 no sentido
original (primeira expectativa de rejeicao nao satisfeita) nao se repete
porque o fluxo e outro agora; nao classificar como "resolvido", apenas como
substituido por um blocker anterior na mesma linha de codigo.

## F02 e findings anteriores

F024-R1-02 continua **OPEN/NOT_DEMONSTRATED**. Corpus falhou antes do bloco wire
(agora ainda mais cedo que em R6); `protocolWitnesses`/`events`/`wires`/`rejections`
vazios. Nenhum dos quatro witnesses reais foi alcancado:
`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
`PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`.
24 facts parciais identicos ao padrao de R6 (ids/ordinais, sem variants/PIDs
completos). F02 permanece **NOT_DEMONSTRATED** nesta rodada tambem — o objetivo
de "prosseguir ate os 4 witnesses F02 serem alcancados" nao pode ser cumprido
porque o blocker ocorre antes do bloco wire do corpus, na mesma posicao de R6.

F024-R2-01, F024-R3-01 e F024-R4-01 continuam resolvidos/passando no conjunto
2224 (units). Seus paths nao mudaram vs R6. R1-R6 mantem seus verdicts.

## Freeze, versoes e emissao

Node26.13.0/npm11.20.0 absolutos (binario pinado `/Users/satanare/.nvm/versions/node/v26.13.0/bin`),
ambiente saneado: `HOME`/`TMPDIR` redirecionados para diretorio efemero proprio da
sessao, `PATH` restrito a node pinado + binarios de sistema + docker; nenhuma
variavel com DSN/segredo herdada (conferido via `env | grep -i dsn`, vazio).

PostgreSQL18.6/Docker29.6.1/linux-arm64, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6). Node/npm/TypeScript/Drizzle/postgres/pg/@types/Nest/mysql2
nao foram reinstalados nem alterados; `package-lock.json`/`package.json` batem
byte a byte com R6 pelo manifesto.

Lint CLEAN/native0. Typecheck CLEAN/native0, 0 diagnostics, ADMISSION CLEAN com
patch ADR0013. Build: EMISSION native0, 94 artifacts; PREPARE wrapperExit0.
Tooling: 29/29 pass nativo. Units: 2224/2224 pass nativo (gate "npm test" roda
apenas lanes `.test.js`; nao exercita `postgres-js-adapter-cases.ts`, que so
e consumido pela integration `postgres-js-adapter.integration.ts` via lane
dedicada `test:postgres-js-adapter` — confirmado por leitura de
`packages/tenancy/scripts/run-tests.mjs:153-177`).

## Execucoes — sequencia unica e STOP no blocker

Todos em 08/11/2026 UTC, cwd exclusivo acima. Node/npm absolutos pinados.
Sem polling, timeout customizado alem do interno dos scripts, signals,
escalation ou replay diagnostico de produto.

| Execucao | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| `node --version` / `npm --version` | Identidade | 0 | v26.13.0 / 11.20.0 |
| verificacao manifesto (34 hashes + agregado) | Confirmar candidato R7 antes de gates | — | 34/34 iguais, agregado igual |
| `npm run lint` | Codigo novo (admissao) | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissao source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa | 0 | 2224/2224 pass |
| `npm run build` | Artefatos fresh | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` | Diagnostico causal R7 (validar F024-R6-01) | **1** | **FAIL — F024-R7-01** |
| probe `isSettingKey` contra `dist/context/config.js` | Confirmar causa raiz, read-only | 0 | confirma regex exige ponto |
| `docker ps -a` / `docker network ls` (filtros por ID) | Verificacao independente de cleanup | 0 | ambos vazios — sem residuo |

Consumer/example **NOT_RUN**: parada no primeiro blocker real (`test:postgres-js-adapter`),
anterior a esses gates na ordem admitida (lint→typecheck→tooling→test→build→
source real→consumer/example). Nao executado nenhum replay/diagnostico alem do
probe read-only acima.

## AC01-AC18

| AC | Estado R7 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; instalado pendente (inalterado vs R6). |
| AC02 CAPTURE | Unit+fact parcial presentes; nao corpus completo/installed (inalterado). |
| AC03 AUTH | Facts parciais; sem variantes/PIDs completos para aprovacao (inalterado). |
| AC04 SETUP | **FAIL** — novo blocker F024-R7-01: construcao do caso native-setter faulty=0 lanca `CONTEXT_CONFIG_INVALID` sincrono antes do `assert.rejects`; demais faults/loop ACK nao alcancados. |
| AC05 DATA | Facts parciais; baseline fixture10, nao oracle final/completude (inalterado). |
| AC06 PREPARE | Facts parciais; nao herdar023 ou aprovar installed (inalterado). |
| AC07 NESTED | Facts parciais; nao certifica todos os casos/drain (inalterado). |
| AC08 PRIMARY | Units/facts parciais; assertion identity nao adapter primary/F02 (inalterado). |
| AC09 FAULT | Restante corpus de faults nao alcancado (bloqueio ocorre antes, no mesmo loop). |
| AC10 UNKNOWN | Quatro witnesses reais nao alcancados; NOT_DEMONSTRATED (inalterado). |
| AC11 OWN | Nove handles retornados; total lane24 nao executado (inalterado). |
| AC12 GATE | Fact parcial/unit; sem conjunto completo real+installed (inalterado). |
| AC13 CONCURRENT | Bloco real posterior ao blocker nao alcancado (inalterado). |
| AC14 SHUTDOWN | End dos nove observado; adapterShutdown UNKNOWN (inalterado). |
| AC15 SEMANTICS | Facts parciais; sem resultado completo+installed (inalterado). |
| AC16 PACK | Build/unit validators PASS, pacote instalado NOT_RUN (inalterado). |
| AC17 CLEANUP | Fisico confirmado independentemente (container/network ausentes via `docker ps -a`/`docker network ls`); work/drain UNKNOWN, nao PASS integral. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o autorizado), fresh installed NOT_RUN. |

## Cleanup na mesma execucao

Nove roots retornados observados, nove `client.end` fulfilled, stats com todos
os cinco campos zero nos mesmos steps relativos ao R6 (202-218). `cleanup`
reportado pelo proprio fixture-runner: `containerAbsent:true`, `networkAbsent:true`.

Verificacao **independente** desta QA (nao apenas confiar no self-report):
`docker ps -a --filter "name=927f264a71e41fc4842500ef37de811b9927f31ea459297912411fb788fa9ec2"`
e `docker network ls --filter "id=f0331dfb1731364040e3f32195dfb24cbb96d4cf5177ac8917197a9a8d8b4b4c"`
retornaram vazios; varredura ampla por nome (`adapter024`, `postgres-js`) em
`docker ps -a` e `docker network ls` tambem vazia. Sem residuos fisicos
observados desta execucao. `workSettlement`/`adapterDrain`/`adapterShutdown`
continuam **UNKNOWN**, como em R6 — nao e um PASS global de cleanup do adapter,
apenas confirmacao de ausencia do container/rede do fixture run atual.

Nenhum recurso novo foi criado por esta QA alem de: diretorio de evidencia
`docs/qa/evidence/024-postgres-js-adapter/r7/` (este relatorio + logs brutos),
este relatorio, e um diretorio `HOME`/`TMPDIR` efemero fora do repositorio
(`/private/var/folders/.../opencode/qa024-r7/`), que nao faz parte do produto
nem precisa de cleanup no repositorio.

Memoria consultada: **sim** — contexto do coordenador (delivery024, R1-R6,
findings F024-R1-01 a F024-R6-01) lido integralmente nesta sessao a partir dos
documentos do proprio repositorio; sem handoff antigo de outra frente consumido
(sessao QA nova, conforme instrucao). Nenhuma consulta externa nova necessaria:
a causa raiz foi confirmada por leitura do codigo-fonte proprio
(`src/context/config.ts`) e por um probe real contra o artefato buildado, nao
por documentacao externa.

**STOP:** FAIL independente + cleanup fisico confirmado (self-report do fixture
e verificacao Docker independente desta QA). Sem subagentes/fixer, alteracao de
source/tests/story/ledger/deps/historicos, commits/push/merge/PR/publicacao ou
autoaprovacao. Apenas relatorio/evidencias R7 e outputs normais dos runners.
