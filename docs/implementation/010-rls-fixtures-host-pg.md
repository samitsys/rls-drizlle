# 010 — Autoria offline das fixtures RLS / host pg

Data: 2026-11-04. Executor: **Dara / @data-engineer**.
Estado: **Review — fase C aplicou controladamente os dois candidatos executados,
com identidade de bytes/hashes confirmada; QA independente pendente**.
Não é PASS do executor, G3/G4/G5 ou compatibilidade integrada. A fase A abaixo é
histórica; a fase B preserva o estado então não aplicado. A aplicação e associação
atual à entrega estão em **Fase C**, sem reexecução de testes.

## Escopo e boundary

Reutiliza `packages/tenancy/tests/support/postgres-harness.ts`, não uma segunda
implementação de ownership/endpoint. Mantém imagem, daemon local, mounts, rede,
labels, endpoint e validação antes de SQL/removal da lane 004. O módulo base
continua sem imports `pg`, Drizzle ou Nest; a lane 004 e seu smoke não foram
convertidos em RLS nem substituídos.

Extensão fechada na **infraestrutura privada de testes**, sem exports do pacote:

- `PostgresFixture.setupRls()`: carrega somente os dois arquivos SQL fixos,
  cria a role runtime e instala seis tabelas em uma transação administrativa.
- `oracleRls(expected?)`: SELECT administrativo fixo sobre todas as tabelas e
  comparação exata de tuplas; argumento opcional contém **dados esperados**, nunca
  SQL, nome de objeto, target ou credencial. `rlsBaseline(run)` define independentemente
  os 18 sentinelas. Expectativa vazia/incompleta por perfil/tenant/categoria é recusada.
- `counterproofRls('dataset' | 'missing-row' | 'policy')`: apenas três mutações
  próprias fixas, detecção esperada e restauração em `finally`, seguida de oracle.
- `cancellationSignal`: compartilha o sinal com o helper; não cria outro lifecycle.

Admin password/query permanecem privados. Nenhuma credencial administrativa,
DSN externo, `.env`, callback administrativo ou executor de SQL arbitrário é
exposto. O run usado no SQL é imutável e privado; não se lê `evidence.run` mutável
para gerar DDL/restauração. A comparação de catálogo detecta drift em relação ao
setup fechado e validado; **não é um reconhecedor genérico de equivalência de policies**.
O perfil reconhecível do doctor continua responsabilidade de 013.

## Contratos consumíveis por 011+

`tests/support/rls-fixture.ts` exporta privadamente:

- `executeRlsFixture(fixture, async ({ pool, fixture, signal }) => ...)`:
  faz preflight/acquire/ready/setup/oracle, obtém somente `fixture.endpoint()`,
  abre Pool TCP **como `fixture_app`**, verifica role/grants e aguarda o callback.
  O pool runtime pode ser fornecido ao executor futuro. Callback deve aguardar
  seu trabalho e liberar os clients emprestados. Não fechar o pool no callback.
- `RLS_PROFILES`, `RLS_TENANTS`, `rlsBaseline`, tipos `RlsProfile`/`RlsRow` e
  `HOST_LIMITS`. Nenhuma dessas APIs pertence ao artefato distribuído.
- `RlsRunResult`: distingue `primary`, `poolCleanupError`, `cleanupError`,
  evidência do harness e evidência host. Não serializa erro externo, SQL ou segredo.

Inventário físico explícito, não derivado de nomes TypeScript:

| Perfil | Schema / tabelas | Colunas especiais | Tipo / chave |
| --- | --- | --- | --- |
| text | `"Fixture Text".parents`, `.children` | `tenant_id`, `value`, `parent_id` | TEXT / `app.tenant_id` |
| uuid | `"Fixture UUID"."Parent Records"`, `."Child Records"` | `"Tenant ID"`, `"Value"`, `"Parent ID"` | UUID / `app.tenant_id` |
| override | `"Fixture Override".parents`, `.children` | `tenant_id`, `value`, `parent_id` | TEXT / `app.fixture_tenant` |

Cada perfil tem A/B/C distintos, três pais e três filhos; IDs dos pais 1/2/3 e
dos filhos 11/12/13, valores com run ID. PK e unique de valor são tenant-scoped;
FK de filho é composta `(tenant, parent_id)`. Tenant NOT NULL, ENABLE/FORCE RLS,
policy `tenant_isolation` com USING e WITH CHECK. Sem default/injeção de tenant.

Roles não compartilham ownership; runtime recebe CONNECT/USAGE/DML, sem
superuser/BYPASSRLS/membership/CREATE/TEMP/TRUNCATE/TRIGGER/REFERENCES.
Host confere `session_user = current_user = fixture_app`, TCP, DB e grants reais;
não usa `SET ROLE` como prova. O teste `SET ROLE fixture_admin` é somente negativo.

Config pg explícita impede overrides PG de target/sessão. Deadlines privados:
connect 2s, statement 3s, query 4s, pool close 6s. Handlers de erro só incrementam
contadores seguros. Abort descarta leases ativos por API pública; `pool.end()` é
aguardado antes de Docker cleanup, inclusive erro de setup/trabalho e sinais.
  Lease esquecido é falha, não sucesso reparado silenciosamente. Close não confirmado
bloqueia remoção e reporta IDs/resíduo; não finge cleanup ou remove recurso incerto.
`localDocker.dispose()` agora também verifica ENOENT da sua pasta própria.

Finding estático de lifecycle: `node_modules/pg-pool/index.js:127–186` retira os
clients da contagem antes dos callbacks de `Client.end` emitirem `remove`; portanto
o retorno de `Pool.end()` isoladamente não foi tratado como fechamento dos sockets.
O helper aguarda também os eventos **públicos** `remove` dos clients conhecidos,
no mesmo deadline, sem acessar campos privados do driver. Correção de autoria,
não resultado de teste real nem nova decisão arquitetural.

## Autoria dos testes — histórico da fase A, antes da execução

- Unitários 004 preservados e estendidos: endpoints/ownership adulterados recusam
  também setup RLS e obtenção de endpoint, antes de SQL/remove. Contraprovas de
  catálogo/dados e canário em evidence mutável, sem cast para private/monkey patch.
- Unitários novos: oracle não vazio/exato, perfil ausente, valores alterados,
  role/grants inseguros, inventário imutável, import boundary e CLI sem target externo.
- Runner explícito `rls-fixtures.integration.ts`, **não `.test.ts`**: pg manual
  parametrizado LOCAL; SELECT A/B/C pai/filho, missing/empty/UUID inválido, próprias
  e cruzadas, tenant ausente, UPDATE tenant, DELETE/returning, bulk misto atômico,
  upsert/unique/FK, commit e rollback com oracle separado, DDL/TRUNCATE recusados,
  override coerente e SQL confiável adulterando GUC como limite explícito.
- Dois runs sobrepostos por barreira: portas/run IDs/sentinelas distintos;
  segundo oracle após teardown do primeiro. Subprocessos de setup-failure,
  work-failure com canários, SIGINT e SIGTERM após login/acquisition. Evidência de
  cleanup por IDs e temporários verificados na mesma execução, sem prune/prefixo.

RLS não protege contra SQL confiável capaz de alterar GUC. FK/unique continuam
responsabilidade de modelagem e não são tornadas tenant-aware automaticamente.
Esses testes de fixture não validam o executor Drizzle ou o corpus inteiro de G4.

## Verificações da fase A — histórico somente offline

Somente leituras e lint **focal** de cinco arquivos próprios, sem emissão/DB:

1. Detecção de ambiente: `node --version` → `v24.21.0`, exit 0.
   `/usr/local/bin/node --version` → bad CPU type, exit 127.
   `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node --version` → `v26.13.0`, exit 0.
   O binário NVM exato foi usado no lint, não o default do shell.
2. Primeiro lint focal: exit 1, dois warnings próprios (`no-useless-spread`,
   `no-unsafe-finally`), corrigidos. Repetição classificada **falha própria**.
3. Mesmo lint focal após correção: exit 0, sem output. Não é gate raiz/QA.
4. Após o finding estático de fechamento, lint focal só de `rls-fixture.ts`:
   exit 0. Nova execução classificada **finding**, por mudança efetiva nesse arquivo.
5. Leitura/hash com Python: exit 0, sete hashes de source; uma tentativa anterior
   de checagem foi interrompida pelo tool sem exit/resultado, sem declarar sucesso.
   Checagem read-only de consistência: exit 0 antes do ajuste de fechamento;
   hash do helper atualizado após esse ajuste. Sem compilação ou testes.

Comandos completos e hashes em [010-rls-fixtures.json](evidence/010-rls-fixtures.json).
Na fase A, nenhum `npm test`, typecheck, build, emissão compartilhada, pg runtime,
Docker, psql, SQL, SIGINT/SIGTERM real ou aquisição de recurso foi executado.
Sem evidência de cleanup real novo: **zero recursos adquiridos nesta chamada**.

## Handoff registrado ao fim da fase A — histórico

1. Receber explicitamente o handoff 009: instalação, pins de pg/types e mecanismo
   aprovado de emissão fresca, sem ocultar exit nativo/waiver. Snapshot lido do
   manifest declara `pg`/`@types/pg` 8.23.1; **não** é handoff nem compatibilidade.
2. Sob lease serial de outputs, executar unitários e lane real do SQL, sinais e
   overlap no Node26.13.0; preservar JSON real em substituição à evidência offline.
   Corrigir findings nos arquivos owned sem alterar scripts/lock/config por conta própria.
3. Preservar/regredir lane 004. QA-A independente fará os gates comuns uma vez no
   fan-in congelado e decidirá o aceite; não houve autoaprovação.

Comandos planejados, **não executados**: `npm run test:rls-fixtures --workspace=packages/tenancy`,
`npm run test:harness --workspace=packages/tenancy` e invocação direta do runner
somente com emissão fresca aprovada e identificada. Scripts pertencem a 009.

Nenhuma mudança de decisão arquitetural ou abertura do boundary público necessária
na autoria. Sem subagentes adicionais. `/Users/satanare/RTK.md` não encontrado;
não foi inferido. Git ausente conforme ambiente; nenhum `git init` executado.

Memória consultada: sim — briefing/listagem/query de `Nortrez/rls-drizzle` e resumo
delegado da conversa. Handoff aberto de outra sessão não foi consumido; trabalho
paralelo não é interrupção a retomar nem autorização para iniciar pg/DB.

## Fase B — execução focal independente, snapshot não aplicado

Autorização: seção **Liberação focal independente** da story e despacho explícito
do coordenador. Não se repetiu a autoria offline. 009A entregou pg/types 8.23.1 e
Drizzle RC.5 no lock SHA-256
`09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
009B permanece bloqueada por sete diagnósticos (três TS2307 previamente aceitos e
quatro TS2420 novos, sem waiver). Não foi compilado o produto nem ampliada a exceção.

### Snapshot, flags e fronteira de execução

Diretório exclusivo utilizado:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/story010-pgonly-y4rxm66z`.
Cópias físicas dos seis arquivos TS focais, dois SQL, `tsconfig.base.json` e dos
dois manifests, mantendo a topologia. Um único link `node_modules` para a árvore
congelada do checkout, permitido **somente para este teste interno**, não consumer PACK.
Nenhuma instalação, edição de source compartilhado, `.test-dist`/`dist` raiz ou gate raiz.

`tsconfig.focal.json` estende a base integral; só acrescenta `rootDir`, `outDir`
isolado `.focal-dist` e lista explícita dos seis arquivos. `--showConfig` comprova
`strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
`noEmitOnError:true`, `noUncheckedIndexedAccess:true`, `noImplicitOverride:true` e
demais opções da base. `--listFilesOnly` confirma ausência de Drizzle/Nest e de
`packages/tenancy/src`. Emissão nativa de **seis JS**, sem maps (não habilitados na
base). As três compilações tiveram exit **0**, stdout/stderr vazios e zero diagnósticos.

Binário de **todas** as execuções Node:
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, também primeiro no PATH.
TSC: `/Users/satanare/dev/rls-drizzle/node_modules/typescript/bin/tsc`, versão 7.0.2.
Os argv/cwd/PIDs/exits, logs integrais, hashes dos inputs e dos seis outputs,
config efetiva e scripts de instrumentação estão em `phaseB` da evidência JSON.

### Execuções e motivos

As abreviações abaixo representam argv completos preservados na evidência, sempre
no cwd exclusivo acima; nenhuma linha é um gate de produto.

| Execução / PID | Comando focal | Exit / resultado | Motivo |
| --- | --- | --- | --- |
| compile-baseline / 7836 | Node absoluto + TSC absoluto `-p packages/tenancy/tsconfig.focal.json` | 0; zero diagnósticos | Primeiro compile nativo limpo |
| units-baseline / 8079 | Node `--test` nos JS `postgres-harness.test` e `rls-fixtures.test` | 0; 41/41, zero skips/todo | Unitários do baseline |
| rls-baseline / 8362 | Node `packages/tenancy/.focal-dist/tests/rls-fixtures.integration.js` | 1; `RLS_EXPECTED_ERROR` | Primeira execução DB; red preservado |
| compile-diagnostic / 10239 | Mesmo TSC focal | 0; zero diagnósticos | **finding**: SQLSTATE sintético seguro |
| rls-diagnostic / 10451 | Mesmo runner 010 | 1; esperado 23502, observado 42501 | **finding**: reproduzir a causa exata, sem mudar expectativa |
| compile-candidate1 / 12565 | Mesmo TSC focal | 0; zero diagnósticos | **finding**: correção e evidência de lifecycle/PID |
| rls-candidate1 / 15618 | Mesmo runner 010 | 0; suíte real completa | **finding**: green do snapshot corrigido |
| units-candidate1 / 17295 | Mesmos dois unitários | 0; 41/41, zero skips/todo | **finding**: regressão após mudança real de código |
| harness004-regression / 17296 | Node `packages/tenancy/.focal-dist/tests/postgres-harness.integration.js` | 0 | Regressão 004 real, runner inalterado |
| effective-config / 19594 | TSC focal `--showConfig` | 0 | Provar flags herdadas |
| pgonly-program-files / 19593 | TSC focal `--listFilesOnly` | 0 | Provar o recorte sem ORM/produto |
| final-audit / 23055 | Node `audit.mjs` | 0 | Read-only: IDs próprios, PIDs, ordem de fechamento, canários |

Execuções repetidas foram motivadas pelo finding real, não por inércia. Não houve
retrabalho de prompt nem novo subagente. A geração/validação da evidência é um
passo administrativo adicional, não repetição de testes ou QA.

### Finding real e proposta de aplicação controlada

**F010-01:** INSERT sem tenant na fixture PG18.6 retorna **42501** da policy RLS,
antes de alcançar a violação NOT NULL que o teste presumiu como 23502. O red com
diagnóstico registrou ordinal 2, esperado 23502, observado 42501; o primeiro erro
cruzado já havia retornado 42501 corretamente. Não houve vazamento/fallback aberto.
A correção muda **uma expectativa exata** para 42501; não aceita múltiplos códigos,
não remove NOT NULL, policy, FK, grants ou oracle. Na versão corrigida, os 36 erros
esperados correspondem exatamente aos observados: 29×42501, 3×23505, 3×23503, 1×22P02.

Foram acrescentados somente diagnósticos sintéticos de SQLSTATE, PID dos filhos,
`pg_backend_pid()` read-only e eventos de lifecycle com contagens, sem payload de
erro, SQL privado, password, DSN ou token de ownership. Isso permite auditar que
`pool-close-confirmed` precede `docker-cleanup-start`, com clients/leases zero.

**Executado em snapshot / não aplicado ao checkout.** Proposta contém exatamente:

| Arquivo | SHA-256 baseline do checkout | SHA-256 candidato executado |
| --- | --- | --- |
| `tests/support/rls-fixture.ts` | `b744bc788a9f374d59b1e6d9c3debb1c06ebdd0bb96970280eba9e93113d2fe3` | `9fbb9ee6d0a62c6e1654c98e3d1257108de4543230a80c33307b9e2fa9432a9c` |
| `tests/rls-fixtures.integration.ts` | `170b3d07292966592976d1517e0db797a015580a91e918ed981a276c5b88c0fd` | `a96e8052ea61a7f25322b5fa1c3030f522c3f42d4785f5bc68fb40a38b9e40ba` |

Caminhos relativos a `packages/tenancy/`. Diff unificado integral em
`phaseB.unifiedDiff`, SHA-256
`77c2138000212a9510c8267557c61c2bbf75447821a08f43e696936350e29e23`.
Bytes candidatos em `phaseB.candidateChangedFiles`; todos os inputs baseline em
`phaseB.sourceSnapshots`. O empacotamento verificou os onze inputs do checkout
contra o baseline: **nenhum alterado por esta chamada**. Coordenador deve conferir
os hashes antes de aplicar/mesclar somente esses dois arquivos, após o freeze do QA.
O resultado verde do snapshot **não se aplica automaticamente ao checkout**.

### Resultados reais de PostgreSQL e lifecycle

Ambiente observado: Node26.13.0, pg/@types 8.23.1, PostgreSQL **18.6**, Docker
**29.6.1**, `linux/arm64`, imagem local `postgres:18.6-alpine` com image ID e RepoDigest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Sem pull ou DB externo. Login host TCP `fixture_app`, `session_user = current_user`,
sem superuser/BYPASSRLS/ownership/membership e com grants efetivos conferidos.

- TEXT, UUID quoted e override: **28 grupos de casos**, incluindo A/B/C e filhos,
  missing/empty/UUID inválido, escritas próprias/cruzadas/sem tenant, tenant UPDATE,
  DELETE/returning, bulk atômico, upsert, unique/FK, commit/rollback com oracle admin
  exato, DDL/TRUNCATE recusados e limite de GUC adulterável por SQL confiável.
- Oracle independente não vazio: 18 sentinelas, comparação de conjuntos/valores
  antes/depois de rollback e commit. As três contraprovas de valor, row ausente e
  policy foram detectadas e restauradas; policy drift não substitui prova de auth.
- Overlap 010: runs `7880fff16df570c1410d948c8d6e200c` e
  `2287a2189becaf1f68c9fb168ea16d01`, portas 56474/56475, duas chegadas na barreira,
  segundo oracle após teardown do primeiro. Backend PIDs 132/130 em containers distintos.
- Filhos 010: setup-failure PID16142/exit1; work-failure com canários PID16253/exit1;
  SIGINT PID16368/exit130; SIGTERM PID16480/exit143. Sinais após acquisition/login;
  stdout/stderr dos filhos com zero bytes. Primários esperados preservados, sem erro
  de pool cleanup/Docker cleanup. Setup-failure não chegou a abrir Pool.
- Cinco sessões host auditadas, backend PIDs 132/130/124/125/123: `poolEnded:true`,
  zero clients/leases no fechamento confirmado, depois início do cleanup Docker.
  No work-failure: close-start 1503ms, client-remove 1505ms, confirmação 1505ms,
  Docker-cleanup 1505ms, nessa ordem de eventos. Filhos/processos conhecidos ausentes.
- Lane004 real: overlap/barreira, oracle e contraprova, setup-failure, SIGINT e
  SIGTERM completados; exit0. Isso prova regressão do harness, não executor RLS.

O red baseline e o red diagnóstico também encerraram os pools e limparam seus
recursos. Somando ambos, candidato 010 e lane004: **15 containers + 15 redes**,
todos próprios, removidos e posteriormente conferidos por IDs exatos em auditoria
read-only. Não houve prune, remoção por prefixo, adoção ou mutação de alvo alheio.
Config dirs temporários do harness foram removidos e verificados ausentes. A
evidência inclui os quinze pares de IDs, run IDs, logs/exits e a verificação final;
não se afirma ausência global de recursos de terceiros.

Após persistir logs, snapshots, scripts, hashes e diff no JSON próprio, o TMP
exclusivo também foi removido na mesma execução: `cleanup-snapshot.py` exit0,
ausência do diretório confirmada. O link `node_modules` foi removido antes do
teardown do snapshot; seu target compartilhado foi preservado. Todos os hashes
persistidos de stdout/stderr, candidatos e outputs foram reconferidos; checkout
e lock permaneceram nos hashes baseline. A evidência é autossuficiente para
inspeção/reconstrução: não depende de manter o TMP como resíduo.

### Handoff atual e captura 013

O handoff do design `docs/implementation/013-doctor-profile-design.md` chegou
**depois** de fechadas todas as conexões 010. A captura real read-only de
`pg_get_expr`, catálogo, collations e dependências ficou **PENDING** para a futura
lane 013. Não houve run extra por esse motivo nem tentativa de acessar admin/private.
Não há PASS de matcher 013 nem uso do deparse como oracle de autorização.

Próximos passos: aplicar proposta sob controle do coordenador quando o freeze
terminar; conferir que os bytes entregues correspondem aos hashes candidatos;
submeter ao QA-A independente no checkout correto. Story fica **InProgress**, sem
Review/Done e sem gate integrado. Bloqueio 009B permanece fora desta lane.

Memória consultada: **sim**, contexto já fornecido/reaproveitado de
`Nortrez/rls-drizzle`; sem handoff MCP no meio da tarefa.

## Fase C — aplicação controlada e entrega em Review

Coordenador liberou o source freeze após a captura QA009 e autorizou aplicar os
dois candidatos da fase B. Conferência read-only **C1_PREAPPLY**, Node26.13.0,
exit0: ambos os hashes atuais eram exatamente os baselines da tabela acima;
diff/candidatos íntegros, nove outros inputs copiados, flags, SQL, versões instaladas
e lock idênticos. Não houve divergência ou overwrite de trabalho concorrente.

`functions.patch` aplicou somente hunks contextuais nos dois arquivos owned.
Conferência read-only **C2_POSTAPPLY**, mesmo Node, exit0: SHA-256 e bytes UTF-8
integrais iguais aos candidatos preservados em `phaseB.candidateChangedFiles`:

| Arquivo em `packages/tenancy/` | SHA-256 novo do checkout = candidato executado |
| --- | --- |
| `tests/support/rls-fixture.ts` | `9fbb9ee6d0a62c6e1654c98e3d1257108de4543230a80c33307b9e2fa9432a9c` |
| `tests/rls-fixtures.integration.ts` | `a96e8052ea61a7f25322b5fa1c3030f522c3f42d4785f5bc68fb40a38b9e40ba` |

Baselines continuam registrados na tabela da fase B e em `phaseC.files` do JSON;
patch aplicado corresponde ao diff SHA-256
`77c2138000212a9510c8267557c61c2bbf75447821a08f43e696936350e29e23`.
Fases A/B preservadas sem reescrever logs ou estados históricos; hashes canônicos
dessas duas árvores também foram conferidos. A associação snapshot→checkout é
**identidade dos inputs testados**, não alegação de teste novo no checkout.

Reaproveitados: compilação focal nativa zero erros, 41 unitários, lane010 e
regressão004 exit0, cleanup verificado de 15 containers/15 redes e remoção do TMP.
Nenhuma instalação, compilação, gate, DB, recurso ou repetição de teste nesta fase.
Snapshot segue ausente. C1/C2 usaram apenas leitura/hash/parse/asserts nativos com:
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node --input-type=module` e stdin JS
descrito na evidência. Checagem final read-only confirma também a associação e os
artefatos documentais, sem executar a biblioteca ou abrir conexões.

### Rastreio de AC e parada

| AC | Evidência própria entregue para QA |
| --- | --- |
| 1 | Harness privado preservado, SQL fechado, sem imports ORM/Nest/pg na base; negativos de ownership/endpoint |
| 2 | SQL TEXT/UUID/override, A/B/C pai-filho, roles/grants/constraints e login real conferidos |
| 3 | Host pg runtime-only; cinco sessões com fechamento confirmado antes de teardown, falhas e sinais |
| 4 | 28 grupos reais, 36 SQLSTATEs exatos, oracles antes/depois, limites de GUC/FK/unique explícitos |
| 5 | Oracle admin independente não vazio, três contraprovas e overlap com segundo oracle após teardown do primeiro |
| 6 | 41 unitários, regressão004 real, versões/IDs/logs/hashes e cleanup; checkout agora igual ao candidato executado |

Entrega submetida como **Review**, não Done ou QA PASS. Fontes 010 ficam
**congeladas para QA-A independente**; qualquer nova mudança exige motivo/revisão.
Captura real de catálogo/deparse 013 continua pendente e não justifica run extra.

Política vigente lida no ADR0007: aceite humano de quatro TS2420 adicionais às três
TS2307, somente tuplas exatas. A fase C não modifica types/waiver/scripts e a lane
pg-only não depende desse waiver. O texto de bloqueio 009B na fase B é histórico;
o pipeline009 será retomado separadamente. G3 restante, G4 executor e G5 não são
concluídos por esta entrega.

Memória consultada: **sim**, contexto `Nortrez/rls-drizzle` já reaproveitado; sem
novo agente ou MCP no meio da aplicação.
