# QA-A — revisão integrada009/010

**CONCERNS — entrega integrada ainda não liberada: lint com três warnings não
aceitos.** Validação independente no checkout real, entre 04/11 e 05/11/2026 UTC;
sem autoria de source/testes009/010/013 e sem transição de lifecycle.

| Recorte | Verdict |
| --- | --- |
| 009 — bootstrap/contrato/tooling | **CONCERNS**, pelo gate lint obrigatório |
| 010 — fixtures/harness/host privado | **PASS_ENTREGA_CONDICIONADA_AO_WAIVER**, AC1–6 atendidos no recorte; não libera a entrega integrada com lint vermelho |
| G3 | **PARTIAL_WAIVER_EXACT7**, native1; **não tsc PASS** |
| G4/G5/G6, executor011, Nest012, consumidor instalado | **Não aprovados**; sem waiver adicional ou aplicação de candidatos |

## QA-A-LINT-01 — MEDIUM, OPEN

`npm run lint` executou `oxlint src tests scripts --deny-warnings`: **exit1,
3 warnings `eslint(no-unsafe-finally)`, zero errors**. ADR0007 não aceita warnings.

| Owner da remediação | Local | SHA-256 do arquivo |
| --- | --- | --- |
| Dev013 | `packages/tenancy/src/cli/index.ts:42:13` | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |
| Autor independente Test009 | `packages/tenancy/scripts/runner-signals.test.mjs:534:32,547:26` | `38049d8d080b92f4ebc0e793d1fdd3674040dae80c465a1ea3bb25c3b097576b` |

Throws explícitos nos finally podem substituir falhas primárias. O achado é o
gate obrigatório efetivamente vermelho e o controle de fluxo apontado pelo lint,
**não** uma nova reprodução de falha de cleanup nem tenant escape. Remediar nos
owners preservando falha primária e de cleanup; não desabilitar regra, aceitar
warning por inércia ou mudar expectativa para obter verde. QA não corrigiu source.
Signals009 continuam aceitos nos hashes anteriores; remediação futura exige
revisão do delta e avaliação do que realmente mudou, não repetição gratuita.

## Freeze, ambiente e grafo integral

- Cwd real: `/Users/satanare/dev/rls-drizzle`. Git ausente, não inicializado.
- Node **26.13.0** por binário absoluto
  `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; npm **11.20.0** pelo
  `npm-cli.js` dessa instalação, Node26 primeiro no PATH. Env allowlisted sem
  NODE_OPTIONS/preload, DB externa, .env ou config npm pessoal. HOME/TMP/cache
  exclusivos; Docker do sistema usa socket local verificado e config vazia própria.
- **5790 inputs** hashados antes e depois, byte-idênticos: todos os src/tests/scripts,
  fixtures, configs, manifests raiz/workspace, lock, dependências instaladas,
  corpus005, fontes/joins e evidências consumidas. Freeze digest e mapa completo
  estão no JSON. Não se retirou nenhum TS atual para obter admissão.
- Ressalva de instrumentação: três referências externas do corpus
  (`scope-and-sequencing.md`, `002-qa-rereview.json`, gate002) foram acrescentadas
  em inventário suplementar durante a rodada e reconferidas ao final; **não** são
  apresentadas como hashadas no timestamp inicial. Corpus/testes/fontes canônicas
  já estavam no freeze; o próprio validator exige identidade do teste core com002.
- Checker integral: **33 arquivos do projeto, grafo652**. Target test:
  **31 arquivos/grafo650**, excluindo apenas fixtures `.types.ts` da emissão, não
  do checker integral. Build: **14 sources/grafo633**. `--listFiles`, `--showConfig`,
  flags completos e argv/streams de cada checker/emissor preservados no JSON.
- `strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`, demais
  flags da base e `noEmitOnError:true` intactos. Somente o subprocesso emissor
  autorizado usa `noEmitOnError:false`, com diagnósticos novamente classificados.
- `src/drizzle` contém só contracts/index type-only; `src/nest` ausente. Nenhum
  JSON/staged/TMP011/012 foi aplicado, importado ou contado como implementação.

## Gates — uma invocação raiz por freeze

Cada comando foi individual e serializado, com stdout/stderr integrais, hashes,
cwd/env, PID/PGID, exits e observação de descendentes no JSON. A coluna exit
representa o resultado real do comando, não uma classificação transformada.

| Execução real | Exit | Resultado |
| --- | ---: | --- |
| npm11 `--version` | 0 | `11.20.0` |
| `npm run lint` | **1** | Três warnings não aceitos; finding acima |
| `npm run typecheck` | **1** | Exatamente sete tuplas autorizadas; zero novos |
| `npm test` | **0 operacional** | pretest condicionado + **415/415**, zero fail/skip/cancelled/todo |
| `npm run build` | **0 operacional** | Emissão condicionada fresca, **56 artifacts** |
| `node --test --test-name-pattern='^(?!output regression)' packages/tenancy/scripts/checked-tooling.test.mjs` | 0 | Resultado observado **11/11**, incluindo output regression; erro de seleção descrito abaixo |
| `node packages/tenancy/scripts/run-tests.mjs rls-fixtures` | 0 | Nova lane010 real: 14 pares de recursos |
| `node packages/tenancy/scripts/run-tests.mjs harness` | 0 | Nova regressão004 real: 5 pares de recursos |
| `node docs/qa/QA009010-smoke.mjs` | 0 | Imports ESM/exports do build local fresco |

Os dois últimos runners de integração usam o **mesmo recibo test novo**, auditado
antes do runtime e verificado pelo runner antes/depois de cada lane. Build não
altera inputs/outputs test. Substituem conscientemente os aliases npm que fariam
preparação idêntica outra vez; não são uso de output vencido nem redução do grafo.

### Tipos, inferência e emissão

Oracle QA independente transcrito dos ADR0005/0007 comparou o **multiconjunto
completo** path/linha/coluna/código/mensagem/multiplicidade. Três TS2307 SingleStore
e quatro TS2420 pg/cockroach são exatamente os sete autorizados; não somente
mesma contagem. Versão/resolução/integridade RC.5 e seis declarations conferidas.

| Preparação nova | Checker integral | Checker alvo | Emissor | Wrapper |
| --- | ---: | ---: | ---: | ---: |
| test | **1** | **1** | **2** | **0 sob waiver** |
| build | **1** | **1** | **2** | **0 sob waiver** |

Cada saída dessas passagens contém exatamente as sete tuplas; qualquer novo
diagnóstico teria bloqueado runtime/artefatos. Sem noCheck, shim, mysql2, relaxamento
da base ou import de candidato. O typecheck não passou, G3 não ficou integralmente verde.

Quatorze inputs009 de contratos/fixtures/configs/classifier ainda coincidem com a
revisão independente anterior. Inferências select/insert/returning, raw, RQBv2,
prepared/nested, metadata e resultado genérico estão no grafo real. As duas
preparações mandatórias executaram seus controles: **16 directives removidas +
16 reparadas/TS2578 por target**. QA confrontou cada linha/coluna/código/hash da
mensagem com o oracle independente anterior. Sem campanha extra de32 oracles.

Bootstrap cobre classifier/tuplas/truncamento, identidade/config/graph, lease,
symlinks, inventário, cleanup incerto, pipeline real, erro local e regressões de
outputs obsoletos/renames/zero suites/quatro artifacts/sentinelas/lease assíncrono.
Não se apresenta o pequeno snapshot interno desses testes de tooling como grafo
do produto; **o gate raiz acima usou o checkout completo**.

### Dependências, engines e build/exports — AC009

Reutilizado009A: install normal e ci limpo **engine-strict, scripts normais**, sem
force/overrides/ignore-engines. Comando/raw/config, lock e manifests instalados
foram auditados; não houve npmci/install nem alteração de node_modules nesta rodada.
Lock inalterado:
`09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.

Drizzle peer/dev **1.0.0-rc.5 exato**; pg/@typespg **8.23.1 exatos**; TS**7.0.2**,
@typesnode**26.6.6**. Engines locais Node26.13.0 mantidos; root/workspace privados,
website fora do workspace, sem Nest/mysql2/pg-native/outro driver instalado.

Inventário dist fresco contém **14 JS +14 declarations +28 maps**, incluindo os
sourcesCLI reais não exportados no manifest. Entrypoints types/import de `.` e
`./drizzle` existem e correspondem ao inventário/recibo. Imports ESM pelo nome do
pacote resolvem para esse dist: root expõe **somente TenancyError**, `/drizzle`
expõe **zero valores runtime**, como exige009. Nenhuma factory/run/bypass/pool/Nest/
CLI ou bin indevido no export map. Não é pacote instalado em consumidor, G5 ou
compatibilidade Nest. Não houve pack/publish, nem alegação de executor funcional.

## Runtime e fechamento focal013

Root: **415/415**, incluindo34 subtestes core indentados;381 linhas top-level não
devem ser confundidas com o total nativo. Os **119 nomes históricos profile**,
**37 deparse** e **86 harness/host** foram cruzados com o output atual, sem rerun
focal adicional. Core/corpus e demais suítes atuais permanecem descobertos pelo
runner; corpus válido não promove cenários planned a segurança executada.

**F013-PROFILE-01: CLOSED_BY_HASH_ALGORITHM_UNIT_ONLY.** Inspeção mínima confirma:

- Apenas o predicate de policies múltiplas mudou. Conta sobreposição por comando
  conhecido r/a/w/d ou wildcard, preservando permissive e runtime-role/PUBLIC.
  r+a disjuntos continuam unsupported; pares conhecidos sobrepostos continuam
  finding. Nenhuma policy múltipla ganha caminho eligible/deparse.
- Apenas a reason de policy-true e comentário mudaram no unit. A captura Data
  tem uma dependência própria/subId0 e nenhuma aresta tenant-column: parar em
  dependencies antes da expressão é o contrato remediado, não neutralização de
  status. O mutant SQL-byte true com dependências baseline mantém oracle expression.
- Reversão em memória desses hunks recupera os hashes anteriores inteiros. Os
  outros sete sourcesCLI e deparse-test permanecem byte-idênticos; ordem deparse/
  single-policy/shared reaproveitada da revisão independente, agora37 novamente
  incluídos no teste raiz. O raw antigo117/119 continua histórico, sem reescrita.

Hashes finais:

| Arquivo | SHA-256 |
| --- | --- |
| `src/cli/policy-profile.ts` | `761e502e7e4308ebb00b3da3ebb3653a582af4f766925e5cccdb539bf46a0d9b` |
| `tests/doctor-profile.test.ts` | `7a01586415f3f8491a6c8dbc781e4d50c7ccf4bd86323cf825f968b70e087210` |
| `scripts/run-tests.mjs` | `3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496` |
| `scripts/compile-checked.mjs` | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` |
| `tests/support/rls-fixture.ts` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |
| `tests/support/postgres-harness.ts` | `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a` |
| `tests/postgres-harness.test.ts` | `20aa41222623381141c07de3a358c9a24177ba79961e07c634dfa0e87c4cf7e0` |

Paths da tabela relativos a `packages/tenancy/`. Não é fechamento da story013:
B18/B19/B20/B21 pós-fix conectados, matrizCLI PG e G6 continuam fora deste aceite.

## PostgreSQL real — AC010 e regressão004

**19 pares novos**:010 com2 runs sobrepostos +12 filhos negativos;004 com2 runs
sobrepostos +3 filhos negativos. PostgreSQL**18.6**, Docker Desktop**29.6.1**,
linux/arm64, imagem local pinada
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Sem pull/prune, alvo externo ou repetição dos37 casos doctor.

- Login host direto fixture_app, session_user=current_user, não super/BYPASSRLS/
  owner/membership. Admin separado, recurso owned, endpoint127.0.0.1 validado;
  boundary004 de daemon/imagem/mounts/SQL fechado preservado por source/hash.
- TEXT/UUID/override: **28 grupos nomeados**, **36 SQLSTATEs exatos**: A/B/C e
  pais/filhos não vazios, missing/empty/invalid UUID, CRUD/returning, cross writes,
  tenant update, rollback/commit, bulk atômico, upsert, unique/FK tenant-scoped,
  chave errada e reset LOCAL. GUC adulterável por SQL confiável continua limite
  explícito; não se promete sandbox.
- Oracle admin fixo independente compara dados antes/depois; contraprovas dataset,
  missing-row e policy detectadas, sem expectativa vacuamente vazia. Overlap por
  barreira e segundo oracle após teardown do primeiro comprovados em010 e004.
- Filhos010: setup/work failure, SIGINT/SIGTERM, abort em acquire/release/pooled/
  lease e observer acquire/release/end. Primários/exits1/130/143 preservados,
  zero stream/canário e nenhuma falha de cleanup. **13 Pools** confirmados fechados,
  clients/leases0 **antes** de Docker cleanup; setup-failure não abre Pool.
-004: smoke/oracle/contraprova/overlap e setup/SIGINT/SIGTERM atuais preservados.
  Não duplica a regressão independente host11 nem os signals009 já selados.

Cada run ID, container, network, endpoint, role e trace está no JSON. Auditoria
final externa fez **38 queries Docker read-only por IDs exatos**: todos ausentes.
Tmpfs desaparecem com os containers; nenhuma remoção global ou rescue foi usado.

## Reuso por hash e alcance dos ACs

| Evidência | Reuso |
| --- | --- |
| QA009 runner `fc6c00e3...` | 9/9 independentes, SEC009-RUNNER-SIGNAL-01 e REG009-STALE-RECEIPT-01 resolvidos no runner atual; **não reexecutados** |
| QA010 host `0304825a...` | SEC010-HOST-01 aceito,11 independentes e LOW fechado documentalmente; sem rerun11 |
| QA010 race `67aef60d...` | F010-DOCTOR-CASE-RACE-01 fechado por hash; atuais86 reexecutados somente pelo teste raiz |
| Data013 `0da47022...` |37 casos sequenciais e duas capturas como dados históricos, não novo CLI PG claim |
| QA013 deparse `467d8bd3...` | Boundary estático inalterado fora do predicate; raw37 novo incluído no root test |

009: AC1–5/7 verificados nos limites descritos; **AC6/qualidade raiz com CONCERNS
por lint**.010: AC1–6 verificados no recorte privado; nenhum finding010 aberto
neste freeze. Ausência de executor/Nest é esperada nesse escopo e não foi usada
para inventar gate de011/012/014. Não há G4/G5 waiver, suporte ou localcandidate final.

## Execuções auxiliares e falhas próprias

Além das nove execuções principais acima, todas feitas via
`QA009010-integrated.mjs run <nome>`, houve:

| Execução auxiliar | Motivo/classificação | Exit |
| --- | --- | ---: |
| `QA009010-integrated.mjs init` | Congelar inputs/refs/pins e criar TMP próprio | 0 |
| `QA009010-integrated.mjs inspect` | Inspecionar lint/shape dos records, sem rerun | 0 |
| Node inline: install/profile/runner/lint | Conferir proveniência e locais completos dos warnings | 0 |
| Node inline: corpus suplementar/ci/oracles | Capturar três referências omitidas; **falha própria de inventário**, sem timestamp retroativo | 0 |
| Node inline: tails test/build e contrato/profile | Ler resultados e hunk mínimo | 0 |
| Node inline: shape JSON Test13 | Localizar somente archive119 histórico | 0 |
| Node inline: archive/summary bootstrap/inventário | Conferir recorte e descobrir duplicação do output regression | 0 |
| Node inline: archive sparse repair/relatório RLS | Conferir formato de dados e casos novos | 0 |
| `QA009010-references.mjs`, primeira tentativa | **Falha própria**: stdout arquivado é objeto, não string | 1 |
| Node inline: shape streams históricos | Diagnosticar leitura, não executar archive | 0 |
| `QA009010-references.mjs`, segunda tentativa | **Falha própria**: contou381 passes top-level, omitindo34 subtestes indentados | 1 |
| Node inline: prefixes/indentação spec | Diagnosticar contagem nos mesmos bytes | 0 |
| `QA009010-references.mjs`, final | Auditoria dos mesmos bytes corrigida;119/37/86/oracles/deltas | 0 |
| Node inline: runsPG/contagens/grafos | Preparar selagem sem nova lane | 0 |
| `QA009010-integrated.mjs finalize`, primeira tentativa |38 queries ausência passaram; **falha própria**: allowlist TMP não previa node-compile-cache do npm | 1 |
| `QA009010-integrated.mjs finalize`, final | Reusar38 records; conferir origem cache, remover TMP e selar | 0 |
| Node inline: selagem documental final | Hashes, before/after, saídas, grupos/TMP e arquivos próprios | 0 |

**Uma repetição real de teste, por falha própria:** filtro negativo não excluiu
`output regression`; ele rodou dentro do npmtest e novamente no bootstrap11.
Não houve terceira execução, rerun de gate raiz, signals009, host11 ou PG37.
Parser/finalizer foram corrigidos somente em auxiliaresQA; não houve novo compiler/
runtime para corrigir a análise. Nenhum retrabalho de prompt ou subagente.

## Cleanup, artefatos e decisão final

**381 PIDs e148 PGIDs conhecidos ausentes**, monitorados por descendência/grupo e
reconferidos ao final; não são total de todos os processos efêmeros. Cada supervisor
também confirmou seu grupo runtime vazio.38 recursos ausentes,13 Pools fechados,
lease e staging compartilhados ausentes. TMP exclusivo `QA009010-IZKNXI` removido
e ausência verificada na mesma rodada, inclusive caches npm/Node. Sem recuperação
de emergência. Dist/.test-dist/recibos ficam como **artefatos locais admitidos sob
waiver**, não resíduos temporários nem pacote publicado.

Entregas:
- `docs/qa/evidence/009-010-integrated-review.json` — raw completo, inventories,
  before/after, configurações, diagnósticos, recursos e cleanup.
- `docs/qa/gates/009-integrated-bootstrap-types.yml` — CONCERNS.
- `docs/qa/gates/010-rls-fixtures-host-pg.yml` — PASS delimitado/condicionado ao waiver.
- Auxiliares próprios `docs/qa/QA009010*` — coletor, smoke, auditor/finalizer e dados
  suplementares; sem alterações em código/config/manifests/locks/ADRs/stories.

**Parada: QA-A concluído com CONCERNS, não entrega global aprovada.** Próxima ação
é remediar QA-A-LINT-01 e revisar o delta, reutilizando provas cujos inputs não
mudarem. Nenhum Status/Done, PR, commit, publish ou push foi realizado.

**Memória consultada: sim — resumo, handoffs e evidências seladas reaproveitados;
nenhuma consulta MCP midtask.**
