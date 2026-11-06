# 013 — Autoria dos testes externos do doctor

Data: 2026-11-04. Executor de testes: Quinn. **Atual: 37 casos reais CLI/PG conformes
aos oracles no snapshot ORIGINAL, verificação focal estrita limpa; findings/lacunas abertos.**

**Coordenação superveniente:** o original também tem o known MEDIUM
`SEC013-DEPARSE-01`, informado por QA final em `docs/qa/013-doctor-static-review.md`.
O owner separado está remediando produção e `doctor-deparse.test.ts`. Não os li,
copiei ou executei após essa comunicação, não investiguei/reproduzi esse finding e
não criei custom-output probes. Os37 runs abaixo já estavam concluídos sobre os
hashes originais; seus recursos/TMP removidos. Seus resultados **não aprovam o
original nem validam o fix novo**; não houve troca de produção midrun ou rerun37.
Não é revisão final, PASS, aprovação de AC/G6, transição de story ou liberação014.
O coordenador autorizou esta partição paralela; não foram criados outros agentes.

**Atualização — autoria2 (histórico):** os 37 casos Data FINAL estão ligados ao runner; nenhum
foi executado pelo autor013. Compilação, CLI e PG continuam **BLOCKED** por
`SEC010-HOST-01` (high; referido no despacho como HIGHSEC010-HOST-01) e pelo freeze
Prod013 pendente. Não li `rls-fixture.ts` em remediação nem os cinco sources Prod WIP.
O histórico abaixo permanece fase1; a continuação e o grafo futuro estão na seção
“Autoria2 — consumo do handoff Data FINAL”. Não reutilizar comandos antigos sem os
novos pré-requisitos. Não há unit de profile até sua assinatura real ser entregue.

## Ownership e estado — histórico fase1

Criados somente:

- `packages/tenancy/tests/doctor.integration.ts`
- `packages/tenancy/tests/fixtures/doctor-inventory.json`
- `docs/implementation/013-doctor-tests.md`
- `docs/implementation/evidence/013-doctor-tests.json`

`packages/tenancy/tests/doctor-profile.test.ts` **não foi criado**: falta o handoff
da assinatura pura real de produção. Não há stub verde, import presumido, `any`,
shim, acesso privado, skip/todo para disfarçar contraprova bloqueada ou API inventada.
O cast de JSON externo no teste ocorre somente após validação da forma pública;
não acessa nem simula uma interface de produção.

Nenhum arquivo de produção013, story, registro principal013, helper010, manifesto,
lock, script, config ou output compartilhado foi alterado. Não foram lidos helpers
ou produção conectada em escrita; somente os cinco inputs offline congelados e
documentos/fontes SQL já estáveis foram consumidos read-only.

## Contrato externo usado

- Entry ESM esperado: `src/cli/main.ts`, emitido com `#!/usr/bin/env node`.
- `inventory --inventory PATH [--json]`.
- `doctor --inventory PATH --connection-env NAME [--json]`.
- Help textual/exit0, inclusive `--json --help`; flags estritas antes/depois do comando.
- JSON v1 com exatamente `schemaVersion`, `command`, `status`, `scope`,
  `checksExecuted`, `findings`, `limitations`, `summary`; objeto minimizado por
  `tableIndex`, não nomes físicos, role ou erros brutos.
- Exits 0 conformant, 1 findings, 2 usage-error, 3 execution-error,
  4 unsupported/inconclusive, 5 cancelled. **Nunca 6** na superfície read-only.
- Perfil declarado exato: **`pg18-rls-v1`**. A declaração não reconhece a policy.
- O inventário estático contém as duas tabelas TEXT de `"Fixture Text"`, role
  `fixture_app`, key `app.tenant_id`, NOT NULL e FORCE requeridos. Não mistura as
seis tabelas em um contrato incoerente: UUID e override exigem inventários próprios
  na futura lane, porque tipo/key são globais por inventário.

Fontes: [story013, partição conectada](../stories/013-readonly-inventory-doctor.md),
[contrato CLI v1](../planning/cli-contract.md),
[desenho do perfil](013-doctor-profile-design.md), `argv.ts`, `inventory.ts`,
`output.ts` e testes offline congelados. Não houve nova decisão de arquitetura.

## Autoria disponível agora

O arquivo `.integration.ts` é um runner explícito `node:test`, sem import dos
internals CLI, pg, Drizzle ou Nest. Não foi transformado em `.test.ts` automático.
Executa o main **emitido no snapshot** com `process.execPath`, argv reais,
`shell:false`, cwd temporário próprio e env sintético fechado. Não herda DB,
HOME, NODE_OPTIONS, preload ou credenciais do usuário. Os valores DATABASE_URL/DOCTOR013_UNUSABLE
usados nesta baseline são canários propositalmente malformados, não endpoints.

| Grupo escrito | Assert principal | AC |
| --- | --- | --- |
| Help por comando/ordem/JSON | Texto `Usage:`, stderr vazio, exit0; arquivo inexistente não impede help | 2 |
| Shebang emitido | Primeira linha Node preservada no JS | 2/6 parcial |
| Inventário válido JSON/texto | Shape v1, counts e checks fixos, sem alegação de catálogo/isolamento | 1/2 |
| Argv inválido/omitido/ambíguo | Exit2, `ARGV_INVALID`, nenhum check; DSN inclusive antes de help | 2/5 |
| Unknown/duplicates/missing values | Duplicatas mesmo idênticas, `--json=true`, `--dry-run=false`, aliases não previstos recusados | 2 |
| Inventário inválido nos dois comandos | JSON inválido, versão/campo desconhecido, duplicatas, conflito de vazio/schema/key, erro nested e config executável: exit2 sanitizado | 1/2/5 |
| Vazio intencional | `emptyIntent:true`, zero tables e somente `inventory-v1` | 1 |
| Multischema/quoted | Identidades físicas literais, sem split de ponto/quotes ou execução de SQL | 1 |
| Identidades-canário válidas | Contagens sem ecoar role, schema, table ou coluna | 5 |
| Erro textual | Mesma sanitização/exit2 do JSON | 2/5 |
| Config discovery | `drizzle.config.ts/.mjs` com marcador e `.env` não executados | 1/2 parcial |

Limite explícito: exit2/ausência de checks **não provam por si ausência de tentativa
de conexão**. A futura lane deve observar conexões reais pelo harness owned; esta
baseline não abre listener nem usa endpoint artificial para alegar essa prova.
Erros nested escritos são entrada inválida, não erro real nested do driver; este
último continua pendente. Não testar caminho inexistente como exit3 antes de Dev
congelar a classificação de falha de leitura/seleção env.

O helper local de subprocesso tem deadline10s, limite agregado1MiB, kill do próprio
child em falha e aguarda `close` (processo + pipes) antes de retornar. Isso não é
teste de SIGINT/SIGTERM do produto. Todo resultado observa que exit6 é vedado;
os exits realmente exercitáveis na baseline são somente **0 e 2**.
O futuro cleanup remove só o diretório de `mkdtemp`, confirma ENOENT e preserva
erro primário junto de erro de cleanup. **Nada disso foi executado nesta autoria.**

## Matriz conectada pendente — desenho §6

IDs abaixo são **rastreamento documental local**, não literais de
`DoctorFixtureCase`. Não serão usados em imports/chamadas até o handoff Data.
Cada mutação será em recurso próprio novo; a única conexão runtime virá de
`fixture.endpoint()`. Admin query/credenciais continuam privados; nenhum SET ROLE
administrativo ou SQL genérico será introduzido no teste para desbloquear casos.

| ID local | Caso/oracle independente exigido | Resultado exigido | Bloqueio atual |
| --- | --- | --- | --- |
| B01 | TEXT, UUID quoted e key override; versão18.6/build/NAMEDATALEN/collation; duas sessões runtime independentes | Só permitir exit0 após capturas de deparse/dependências e contraprovas completas; antes disso4, nunca sucesso fabricado | Handoff Prod/Data e captura real |
| B02 | Inventory runtimeRole diferente de session/current role; LOGIN/atributos conhecidos | Finding1; não concluir healthy a partir do DSN | Handoff do runner/harness |
| B03 | Drift isolado de key, coluna, cast/tipo, missing_ok e USING/WITH CHECK ausente | Drift comprovado1 ou expressão desconhecida4; nunca0 | Union fechada Data |
| B04 | USING(true), OR true e equivalente fora das alternativas observadas | Não conformant; desconhecido4 não rotulado automaticamente como leak | Union fechada Data |
| B05 | Shadow function/operator/cast; built-ins/OIDs esperados definidos antes da captura | Não reconhecer só pelo texto deparse; 1/4 conforme fato demonstrável | Union fechada + observação de dependências |
| B06 | Collation custom/não determinística ou não observada | Unsupported/inconclusive4 | Union fechada + metadata suficiente |
| B07 | PUBLIC ou role policy diferente | Finding1, sem confundir FOR ALL com PUBLIC | Union fechada Data |
| B08 | Permissive extra aplicável | Finding1 mesmo aparentemente redundante; não alegar vazamento provado | Union fechada Data |
| B09 | Restrictive extra, policy extra não aplicável e policies por comando | Unsupported4, não ignorar nem resolver SQL arbitrário | Union fechada Data |
| B10 | ENABLE/FORCE/NOT NULL divergentes | Finding1 para requisito efetivamente exigido | Union fechada Data |
| B11 | Grant ausente/por coluna; TRUNCATE disponível | Sem grant: acesso limitado, não prova de isolamento; TRUNCATE: finding1 sem executá-lo | Union fechada Data |
| B12 | Owner mesmo FORCE; BYPASS/superuser/createdb/createrole/replication | Finding1 para atributo/ownership conhecido | Union fechada Data; login exclusivamente runtime |
| B13 | Membership SET/inherit/admin_option/perigosa/benigna e aresta reversa | Capacidade perigosa demonstrada1; outra membership4; direção reversa não é capability runtime | Union fechada Data + oracle independente de arestas |
| B14 | Admin-login seguido de redução de role | Nunca conformant com session_user divergente | Boundary atual não expõe admin e não será contornado; depender de contraprova fechada do owner |
| B15 | Herança/partition/view/foreign/materialized/temp/unlogged e domain/citext | Unsupported4, não aplicar matcher de tabela regular | Union fechada Data; casos não construíveis continuam bloqueados |
| B16 | Tabela ausente/não classificada em universo completo | Finding1; vazio/inacessível não serve como prova negativa | Union fechada Data |
| B17 | Metadata explicitamente negada vs erro operacional genérico | Negada classificada4; connect/query/cleanup operacional3, nunca catch verde | Union fechada e classificação real Prod |
| B18 | Inventário inválido/help/unknown/duplicate com endpoint owned selecionado | 0/2 respectivos e **zero conexões** por observação independente | Observador fechado/handshake Data, não disponível nesta autoria |
| B19 | Login/parse/query/rollback/end failure com DSN/password/tenant/principal/SQL/params/nested canários | JSON íntegro e diagnósticos allowlisted, 2/3/4 conforme classe, nenhum segredo | Falhas reais/injeção segura dependem do handoff; não inventar hook de produção |
| B20 | SIGINT e SIGTERM durante connect/query comprovadamente ativos; deadline | Exit5 sem completed/conformant falso após cleanup, sem hang; operacional/cleanup falho não completed | Readiness/barreira finita closed-harness + Prod congelados |
| B21 | Allowlist de queries reais do child | READ ONLY repeatable read, search_path fixo, binds separados, zero business reads/DDL/DML/probes/funções arbitrárias | Observação independente fechada de queries, não acesso admin genérico |
| B22 | Saída concorrente com finding concreto e superfície unsupported | Preservar finding/exit1 e limitação de cobertura incompleta | Union fechada/precedência implementada Prod |
| B23 | Conclusão/falha/cancelamento | Aguardar child/client/tx e pool fechado **antes** do teardown Docker; confirmar ausência de IDs owned | `executeRlsFixture`/lifecycle Data congelado + execução real |

Reconhecimento positivo não terá expected derivado da expressão recebida nem
reaproveitará oracle de drift do setup010 como matcher semântico. Capturas preservarão
bytes/hashes sem credenciais/segredos. Outra versão de servidor não ganha suporte
por analogia. Imagem/requisito ausente é falha, não skip.

## Handoffs mínimos para continuar

1. Dev013: lista/hashes congelados de `main.ts`, `doctor.ts`, `index.ts`,
   `catalog.ts`, `policy-profile.ts`; assinatura pura final do profile (inputs,
   outputs e política de evidência de reconhecimento). Até isso não há unit novo.
2. Data010: lista/hashes congelados, declaração **literal** dos casos efetivamente
   suportados por `configureDoctorCase(kind: DoctorFixtureCase): Promise<void>`,
   pré/pós-condições/combinações e descrição dos bloqueados. Somente após esse
   handoff ler os novos helpers e ligar chamadas. Nenhum poll de WIP.
3. Readiness/observação de conexão, encerramento e controle de atraso para sinais
   precisam existir por boundary fechado e owned. Sem isso, B18/B20/B21 ficam
   bloqueados; não usar timer cego como prova de cancelamento durante query.
4. Coordenador: autorizar snapshot físico completo e lane real, sem mutação
   concorrente de dependências. Nova leitura dos hashes deve preceder a cópia.

## Próxima fase — comandos previstos, NÃO executados

As variáveis abaixo serão paths absolutos do run próprio atribuídos pelo coordenador:
`NODE26` é `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, `SNAPSHOT` é a cópia
física completa pg-only com dependências/transitivos/tooling pinados; config focal
`$SNAPSHOT/doctor013.tsconfig.json` e saída
`$SNAPSHOT/packages/tenancy/.test-dist` serão criadas **só após os handoffs**.
`DOCTOR013_TMP` é subdiretório exclusivo do run sob o TMP aprovado do OpenCode.

```sh
"$NODE26" --version
"$NODE26" "$SNAPSHOT/node_modules/typescript/bin/tsc" --version
"$NODE26" "$SNAPSHOT/node_modules/typescript/bin/tsc" -p "$SNAPSHOT/doctor013.tsconfig.json" --showConfig
"$NODE26" "$SNAPSHOT/node_modules/typescript/bin/tsc" -p "$SNAPSHOT/doctor013.tsconfig.json" --pretty false --listFiles
```

Config focal herda **todo** `tsconfig.base.json` e mantém strict/EOPT/noUnchecked/
noEmitOnError true e skipLibCheck false. Snapshot contém a topologia física das
fontes, fixtures, helpers, manifests e o grafo pg-only real completo, sem remover
imports/erros de arquivos para obter verde. Só tsc **nativo0/zero diagnósticos**
autoriza os comandos seguintes; o waiver G3 de sete tuplas não se aplica aqui.
Não executar por `npm test`, `pretest` ou pipeline009 com waiver.

```sh
TMPDIR="$DOCTOR013_TMP" "$NODE26" --test "$SNAPSHOT/packages/tenancy/.test-dist/tests/inventory.test.js" "$SNAPSHOT/packages/tenancy/.test-dist/tests/cli-contract.test.js"
TMPDIR="$DOCTOR013_TMP" "$NODE26" --test "$SNAPSHOT/packages/tenancy/.test-dist/tests/doctor-profile.test.js"
TMPDIR="$DOCTOR013_TMP" "$NODE26" "$SNAPSHOT/packages/tenancy/.test-dist/src/cli/main.js" --json --help
TMPDIR="$DOCTOR013_TMP" "$NODE26" --test "$SNAPSHOT/packages/tenancy/.test-dist/tests/doctor.integration.js"
```

`doctor-profile.test.js` só será listado após autoria da interface real; sua ausência
é bloqueio, não arquivo vazio ou condição silenciosa para executar menos testes.
O último runner ainda é **baseline**, não lanePG completa até B01–B23 serem ligados
ou individualmente registrados como bloqueados. Antes de executar PG: conferir
pins Node26.13.0/TS7.0.2/pg8.23.1, imagem18.6 aprovada, fixture localDocker/signalScope,
endpoint runtime owned e `executeRlsFixture` real. Driver/env não selecionam DB
externo. Todos os processos/pools precisam terminar antes do cleanup Docker; depois
verificar containers/redes/diretórios pelos IDs específicos do run, nunca por prune.
Comandos finais/hashes/saídas/exits/casos e ausência de resíduos serão registrados
na execução, não antecipados como evidência nesta autoria.

## Verificação desta chamada e memória

- Somente leituras/edições e verificações estáticas de paths/JSON/hash. **Zero**
  tsc, lint, node:test, processo CLI, Docker, pg, servidor/listener, install ou gate raiz.
- Uma chamada shell de consulta Git retornou128 (`not a git repository`); redundante
  com o ambiente já informado, classificada **falha própria de inspeção**, não falha
  de produto nem pretexto para inicializar Git. Sem repetição de teste/gate.
- Zero recursos transitórios/processos de produto adquiridos; cleanup de runtime
  não aplicável. Não confundir ausência de recursos nesta autoria com prova B23.
- Briefing/handoff_list/query MCP de `Nortrez/rls-drizzle` consultados read-only;
  nenhum handoff consumido/criado. As sessões concorrentes são os writers ativos,
  não uma interrupção a recuperar. Resumo do coordenador reaproveitado: 006Done,
  009pipeline/G3 parcial com waiver exato, 010Review com lane focal
  anterior41 unitários, RLS/004 exit0 e quinze pares limpos; offline01330/30/tsc0.
  Esses resultados são históricos fornecidos, não reexecutados/validados aqui.
- Memória consultada: **sim**. Query trouxe somente a conversa coordenadora;
  esta partição não requer redescoberta global de decisões nem handoff MCP midtask.

Parada: autoria disponível, interfaces/cases pendentes; sem alteração de lifecycle,
aprovação final, emissão para pack ou dispensa das dependências009/010/014.

## Autoria2 — consumo do handoff Data FINAL

Motivo **novo**: API finita Data entregue, não falha própria ou retrabalho de prompt.
Antes de alterar o teste, uma inspeção read-only conferiu seu hash histórico
`b0578f5d0fa39f2232481ea9edb02798d9cab0d41f6060ed044c8e8d8df397fa` e os dois inputs
Data congelados. As três identidades fase1, sua matriz e execuções anteriores ficam
preservadas na evidência. O corpo dos testes baseline não foi reescrito/reexecutado;
o helper de child agora admite somente endpoint owned e o gate de handoffs.

Consumidos read-only:

- [Handoff Data FINAL](013-doctor-fixture-handoff.md), §§boundary/casos/captura/limites.
- [Evidência Data](evidence/013-fixtures.json), `capture` e hashes finais. Sua captura
  e os 37 runs históricos são **insumo de testes**, não conformance do produto.
- `tests/support/doctor-fixture-cases.ts`:
  `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4`.
- `tests/support/postgres-harness.ts` FINAL:
  `3d79b73d132a358dee3fd26d1c703a54b2bba32e82c6e6fb83e85058e6860a17`.
- [Finding high](../qa/010-frozen-fixture-security-review.md) lido; não houve leitura
  do host atual, de seus testes em correção, ou tentativa de revalidar o finding.

### Ligação efetiva da API — ainda só source

`CLOSED_EXPECTATIONS satisfies Record<DoctorFixtureCase,...>` cobre todos os 37
nomes reais, sem default verde. O runner exige igualdade exata com a lista Data e
uma fixture nova por nome. Chama `configureDoctorCase(kind)` **uma vez**, dentro do
work de `executeRlsFixture`, depois do setup/login baseline do host, e só depois
obtém `fixture.endpoint()`. Não usa oracle baseline como se uma mutação fosse saúde.
Não introduz SQL admin, DDL/DML ou novos mutators; o switch continua de ownership Data.

Inventários por perfil foram ligados com constantes independentes de schema,
table, coluna, tipo e key. O JSON estático anterior foi revisto e **não alterado**:
a lane compara o inventário TEXT produzido pelo teste com esse JSON inteiro.
UUID usa nomes quoted e tipo uuid; override usa `app.fixture_tenant`. Somente
`policy-wrong-cast` precisa mirar UUID entre os negativos. O baseline positivo
testa os três perfis em CLI real, sem afirmar empacotamento/bin instalado.

| Referência original | Casos reais ligados | Expectativa independente |
| --- | --- | --- |
| B01 | `baseline` | Captura própria de duas sessões antes do child; três perfis exigem0 como alvo positivo, não waiver se produto só souber4 |
| B03/B04 | `policy-true`, `policy-wrong-key`, `policy-wrong-column`, `policy-wrong-cast`, `policy-missing-ok-false`, `policy-or-true` |4, expressão fora das alternativas reconhecidas; desconhecido não significa vazamento demonstrado |
| B03 | `policy-missing-with-check` |1, cláusula explicitamente exigida ausente |
| B07 | `policy-public`, `policy-other-role` |1, role do contrato divergente |
| B08 | `policy-permissive-extra` |1, superfície permissive extra aplicável |
| B09 | `policy-restrictive-extra` |4, sem ignorar policy ou provar conjunção arbitrária |
| B09 | `policy-command-select` |1: a policy única é SELECT, não ALL, e WITH CHECK está NULL. Não é o caso de múltiplas policies completas por comando, que não foi fornecido |
| B10 | `rls-off`, `force-off`, `nullable-tenant` |1, ENABLE/FORCE/NOT NULL requeridos divergentes |
| B11/B12 | `runtime-truncate`, `runtime-bypass`, `runtime-owner` |1, capacidade/ownership observável; sem executar TRUNCATE/SET ROLE |
| B13 | `membership-set`, `membership-inherit-owner`, `membership-admin` |1, capacidade perigosa conhecida, preservando flags/direção; não chamar BYPASS de atributo herdado |
| B13 | `membership-benign` |4; membership direta fora do subset, não risco perigoso inventado |
| B13 | `membership-reverse` |0 como alvo: só observer recebe a role runtime; não confundir direção. Depende do reconhecimento dos demais checks |
| B15 | `view`, `partition`, `inheritance` |4; todos os objetos extras são explicitamente classificados shared para não mascarar unsupported como mera omissão de cobertura |
| B15/B22 | `domain`, `citext`, `custom-collation` |1 **com razão unsupported preservada**: extras são tenant text declarado, mas tipo/collation não é suportado e o SQL fechado não habilita RLS/policy. Não esperar4 isolado nem aceitar0 |
| B16 | `unclassified-table`, `missing-table` |1; extra regular omitida ou children declarado ausente |
| B17 | `catalog-policy-denied`, `catalog-dependency-denied` |4 pela permissão negada classificada, não3 genérico nem sucesso por catálogo vazio |
| B05/B06 | `shadow-function`, `shadow-operator`, `shadow-cast` |4; identidade custom não vira template válido. O cast é TEXT→integer, não contraprova de redefinir cast pinned TEXT→UUID |

Esta classificação é escrita antes de executar o doctor e deriva do contrato do
Architect + efeito SQL fechado, **não do resultado recebido**. Para exit4 aceita-se
somente `unsupported` ou `inconclusive`; para findings exige-se1/`CATALOG_DRIFT`.
Outros resultados serão registrados como divergências/finding a esclarecer; não
editar os negativos nem ampliar healthy para acomodar o resultado. Reconhecimento
mais específico de drift de expressão pode justificar revisar uma expectativa4,
mas só por evidência/contrato, nunca convertê-la em0. Nenhuma escolha nessa tabela
é parecer QA final ou prova de equivalência SQL.

Além dos 37 mutators (sem contá-los como novos casos Data):

- B19: autenticação com senha-canário errada, **mesmo target e user runtime owned**,
  sem mudar a fixture nem obter acesso admin. `runCli` tem somente essa variante
  finita de credencial; URL não é argumento e não é aceita de env externo. Espera3,
  `EXECUTION_FAILED`, nenhum check de catálogo e nenhuma exposição da senha/DSN.
  Não simula erro de query/rollback/end nem erro nested real do driver.
- B01/B17: referência `unobserved-profile` em inventário válido exige4. Não acrescenta
  o perfil ao matcher para fazer o teste passar.
- Exits0/1/2/3/4 têm autoria de assertions; **exit5/sinais não está ligado** por falta
  do controle seguro descrito abaixo. Nenhum desses exits foi observado nesta fase.

### Captura positiva e fechamento

Antes de qualquer query do teste, `EXPECTED_PROFILES` fixa seis identidades físicas,
coluna/key/tipo, expressões deparse18.6 exatas e três hashes do handoff; não renderiza
expected a partir da string recebida. As identidades built-in também são assertions
literais: TEXT25, UUID2950, texteq67, uuid_eq2956, current_setting(text,boolean)3294,
operadores98/2972 e suas funções. O overload2077 não é aceito como alternativa.
O teste exige build aarch64 observado, versão180006, max_identifier_length63,
encoding6, en_US.utf8 e collation TEXT default100/provider d/determinística.
Outro ambiente falha este oracle; não vira suporte automático.

O baseline fará duas sessões runtime próprias, READ ONLY/repeatable read,
search_path pg_catalog, queries de catálogo fechadas e schema bind separado.
Compara as seis policies e suas dependências: uma aresta automática de relação e
duas de coluna tenant por policy observadas no PG18.6. Não inventa arestas dos
built-ins pinned nem usa pg_depend como AST. PIDs distintos são exigidos, demais
bytes de catálogo devem coincidir. Capturas serão registradas pelo runner sem
DSN/senha/erro externo; elas não aprovam o matcher sem a matriz negativa do produto.

O observer é `pg.Client` runtime dedicado, nunca `pool.query`/admin. Aguarda `end`
e seu evento público com deadline6s; falha não decrementa contador de sessão como
se tivesse fechado. Cada child possui deadline10s/limite1MiB, aguarda `close` e tem
cancelamento propagado do signalScope. O wrapper de Docker **recusa remoção** se
child/observer estiver aberto ou se o Pool runtime ainda tiver clients/waiters.
O resultado deve demonstrar `pool-close-confirmed` antes de `docker-cleanup-start`,
leases0/poolEnded e containers/redes ausentes; uma segunda consulta somente aos
dois IDs owned confirma a ausência. TMP do caso e Docker config próprio têm
cleanup separado, preservando falhas primária/de cleanup. Isso é **autoria**, não
alegação de fechamento real novo ou correção do double-release no host vulnerável.

### Capacidades ausentes — não ligadas, não skips

| Parte | Fato limitante atual / condição para continuar |
| --- | --- |
| B18 — zero conexão antes de validation | API de37 mutações não fornece histórico completo de conexões do child. Exit2 e ausência de checks não substituem essa observação |
| B20 — SIGINT/SIGTERM/exit5 durante connect/query | Nenhum caso segura query do **doctor** em barreira observável. `waitForCancellation()` segura outra conexão/admin e não serve. Não enviar sinal por timer cego ou contar signal enviado antes de handlers como cancelamento bem-sucedido |
| B21 — SQL do produto read-only/allowlist | `OBSERVATION_SQL` prova só a allowlist do observer de teste. Não é trace do child. Não usar amostra pg_stat_activity como histórico completo nem proxy apontando CLI a endpoint não fornecido pelo harness |
| B19 — query/rollback/end/nested failures | A API finita não injeta essas falhas no client do produto. Auth negativa cobre só login3. Não monkey-patchar pg, ler private ou criar hook de produção presumido |
| B14 / variantes B05/B06/B11/B12/B15 | Admin-login reduzido, redefinição de cast pinned, collation ICU/não determinística, grants ausentes/por coluna, superuser/createdb/createrole/replication e foreign/materialized/temp/unlogged não constam dos37 casos. Não contá-los como executados |
| Unit profile | Interface pura Prod ainda WIP; arquivo continua ausente |

Pedido mínimo ao coordenador, se essas partes forem exigidas nesta lane: capability
fechada e owned de observação completa/hold do child e falhas finitas, por owner
competente, com novo handoff. Não pedir SQL admin genérico, creds admin, wrapper de
driver ou acesso livre a DB. Sem isso, AC correspondentes permanecem pendentes.

### Grafo futuro e comandos revisados — nenhum executado

Grafo authored nesta fase, **não um `--listFiles` executado**:

```text
doctor.integration.ts
  -> node:{assert,child_process,crypto,fs,os,path,test,url}
  -> pg + tipos/transitivos reais pinados
  -> support/doctor-fixture-cases.ts [FINAL Data]
  -> support/postgres-harness.ts [FINAL Data]
       -> support/doctor-fixture-cases.ts + built-ins Node
  -> support/rls-fixture.ts [import contratado; FIX FREEZE PENDENTE]
       -> postgres-harness.ts + pg + transitivos reais
  -> child: src/cli/main.js [artefato fresco de Prod; FREEZE PENDENTE]
       -> grafo CLI completo a conferir no handoff/listFiles, sem excluir arquivos
  -> fixtures/doctor-inventory.json + fixtures SQL010 físicos para o harness
doctor-profile.test.ts [NÃO CRIADO: assinatura pura pendente]
```

Não copiar nem compilar snapshot completo enquanto host/Prod estiverem em escrita.
Na execução futura, herdar base inteira (strict/EOPT/noEmitOnError true, skip false),
conferir Node26.13.0/TS7.0.2/pg8.23.1 e exigir tsc nativo0/zero diagnósticos antes
de qualquer CLI/PG. Sem waiver focal, install ou outputs compartilhados. Os comandos
de tsc da fase1 continuam válidos somente depois desses handoffs; sua saída deverá
incluir todos os imports acima, os cinco sources Prod e os cinco inputs offline.

O runner agora tem um interlock de hashes: o coordenador deve obter os valores do
**handoff real**, não usar `sha256sum` de um WIP como se fosse aprovação. Host antigo
`9fbb9...` é recusado explicitamente. O gate compara os dois sources no snapshot;
um hash novo sozinho não prova remediação, nem dispensa revisão/tsc/grafo completo.

```sh
DOCTOR013_HOST_FIX_SHA256="$HOST_FIX_FROZEN_SHA256" DOCTOR013_PROD_MAIN_SHA256="$PROD_MAIN_FROZEN_SHA256" TMPDIR="$DOCTOR013_TMP" "$NODE26" --test "$SNAPSHOT/packages/tenancy/.test-dist/tests/doctor.integration.js"
```

Não executar sequer essa linha antes dos handoffs Fix/Prod e tsc limpo. Ausência de
handoff/imagem/requisito é falha bloqueadora, nunca skip. As lacunas B18/B19/B20/B21
acima não são supridas pela execução bem-sucedida dos37 casos.

### Verificação desta continuação

Somente leitura/edição própria e inspeções Python de JSON, strings, paths e hashes;
nenhum import de TypeScript/pg, compilação, CLI, Node test, SQL, Docker, listener ou
recurso transitório. Comandos/hashes novos estão em `phase2` na evidência. Nenhuma
investigação ou teste histórico foi repetido. Mudanças limitadas ao teste e aos
dois registros próprios; inventário JSON e demais ownerships preservados.

Memória consultada: **sim, contexto já consultado reaproveitado**, conforme despacho.
Sem nova recuperação, spawn, handoff MCP ou polling de Fix/Prod. Parada em autoria2,
**BLOCKED_FOR_EXECUTION**, sem aprovação/alteração de story ou emissão para pack.

## Fase3 — API pura FINAL e CLI explicitamente offline

**Resultado delimitado:** tsc nativo **exit0/zero diagnósticos**, profile **118/119,
exit1**, CLI **98/98, exit0** somente em `--offline-only`. Estado
**SCOPED_OFFLINE_ONLY_FULL_DOCTOR_PENDING, com finding aberto**. Não é PASS global,
QA-C, G6, Review/Done ou reconhecimento conectado aprovado. Os37 casos PG continuam
sem execução013; o candidato host não encerra o high antes do fan-in independente.

### Inputs e mudanças autorizadas

Novo handoff Prod conferido pelos cinco hashes finais do relatório, incluindo
`policy-profile.ts=4a7034ad0441706a0af715754776cc5b058ffb8569d494d7b5e806ff12491124`.
Agora lida a API real `recognizePolicyProfile(PolicyProfileInput)` e seus tipos,
incluindo `catalogIdentity?` com build, collate/ctype, quatro funções e dois operadores.
Não foi presumida assinatura nem removida a necessidade de identidade verdadeira.

Host candidato FINAL lido somente após a liberação:
`rls-fixture.ts=58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`;
evidência do autor `010-host-cancellation-fix.json` conferida com hash
`b25a755e231f80c326c3116b3b23e8e6f35ca43e67e6e8ec59780fbde215c171`.
Suas42 units/PG/14 pares são históricos do autor, não executados aqui nem aceite
do high. **Não li `host-cancellation.integration.ts` WIP**, que não é transitivo.

Ownership escrito nesta fase:

- `tests/doctor-profile.test.ts`: novo unit puro, sem pg/DB/Docker/socket.
- `tests/doctor.integration.ts`: modo privado estrito `--offline-only`, casos de
  arquivo/env antes de efeitos, alinhamento da futura URI owned com
  `?sslmode=disable` exigido pelo contrato Prod FINAL, e correção própria TS2488.
- Estes dois registros próprios. JSON fixture permanece byte-idêntico ao anterior.

Nenhuma edição de produção, helpers, legacy offline, story, QA, manifest/lock/script/
config/base ou output compartilhado. As matrizes/autorias1 e2 e seus hashes anteriores
permanecem históricas na evidência; não foram reautorizados ou reexecutados os37 casos.

### O que os unitários realmente exercitaram

`doctor-profile.test.ts` lê **como dados** o JSON Data FINAL copiado fisicamente,
verifica seu SHA e não executa scripts/SQL nele armazenados. Dois snapshots × seis
tabelas fornecem12 positivos. Expectations de coluna/key/tipo/deparse/build/locale/
built-ins são constantes independentes da saída do matcher, fixadas antes das calls.
RuntimeRoleOid é testemunhado na policy UUID child não alterada, não na policy
alvo possivelmente PUBLIC/outra role. As dependências usam OIDs/subIds realmente
capturados; nenhuma aresta de built-in pinned foi fabricada.

A captura representa `oprcode` como regproc textual. O adaptador resolve somente
`texteq`/`uuid_eq` dentro do conjunto de funções pg_catalog efetivamente observado,
e os dois OIDs/signatures/tipos/resultados são comparados às constantes independentes.
Não é um resolvedor genérico nem alegação de AST/identidade para slots incompletos.

Casos puros executados,119 testes sem skip/todo/cancel:

-12 positivos de duas sessões e15 contraprovas Data de policies/roles/cláusulas/
  permissive/restrictive/SELECT-only/shadow function/operator/cast.
- Identidade ausente → inconclusive; label/versão desconhecidos, build/locale alterados,
  cada campo de quatro funções e dois operadores, ausência/duplicatas/extras recusados.
- Bytes SQL com whitespace, casts, case, parentheses, qualificação ou OR/true não
  normalizados; USING e WITH CHECK devem corresponder ao mesmo template.
- Slots não observados inconclusivos; multiconjunto de dependências faltante/extra/
  relação/coluna/custom recusado; ordem de linhas aceita sem normalizar SQL.
- Ausência de policy/cláusula, PUBLIC/múltiplas roles e restrictive isolada classificados.
- Pureza do input conferida; nenhuma mutação do objeto é permitida.
- Decomposição por comandos distintos tem contraprova sintética específica: **falhou**,
  registrada abaixo, sem adaptar expected ao comportamento incorreto de produção.

### Finding F013-PROFILE-01 — classificação de policies por comando

**Owner: Dev013 / produção `src/cli/policy-profile.ts:126–130`. Severidade proposta:
medium, correção de diagnóstico/contrato; não houve reconhecimento unsafe ou leak
demonstrado.** Teste: `tests/doctor-profile.test.ts:248`, único red, exit1 preservado.

Input: baseline capturado com duas policies permissive da mesma role, uma
`command:'r'` (SELECT, USING explícito, CHECK null), outra `command:'a'` (INSERT,
USING null, CHECK explícito). O contrato Architect §5 trata decomposição em várias
policies por comando como unsupported, sem tentar provar equivalência SQL.

```text
expected: { status: 'unsupported', reason: 'POLICY_DECOMPOSITION_UNSUPPORTED' }
actual:   { status: 'finding', reason: 'POLICY_EXTRA_PERMISSIVE' }
```

O predicate conta policies permissive para role/PUBLIC sem considerar `command`,
classificando as duas policies de comandos distintos como extra permissive. Na
integração atual isso produziria finding1, não unsupported4; **essa consequência é
inferência do código, não exit de CLI/PG executado**. Solicitação ao owner: alinhar
essa classificação ao contrato e preservar a contraprova. Nenhuma correção fora da
allowlist foi feita e o teste **continua vermelho**, sem waiver/skip/normalização.

### CLI offline realmente executado

Chamada explícita do runner emitido com `--offline-only`. Nesse modo somente o
grupo offline é registrado; o grupo PG não é executado nem substituído por testes
vazios. O output identifica `SCOPED_OFFLINE_ONLY_FULL_DOCTOR_PENDING`. O gate compara
o main com o hash Prod congelado; não exige nem concede aceite do host para offline.

Resultado **98 testes,98 pass,0 fail/skipped/todo/cancelled, exit0**. São97 subtests
mais o parent;95 subtests invocam/aguardam main em processo filho e dois conferem
shebang/config marker por filesystem. Distribuição derivada desses casos aprovados:
15 invocações main exit0 e80 exit2. Nenhum main exit1/3/4/5 foi exercitado nesta fase.
O reporter default de execução direta foi `spec` (`ℹ tests 98`), não TAP; os counts
foram decodificados do log existente, **sem rerun só para trocar reporter**.

Casos: help textual/JSON-help, argv unknown/duplicate/missing/DSN recusado, inventário
válido/vazio/multischema/quoted, JSON/field/version/type/duplicatas inválidos, canários
DSN/password/tenant/principal/SQL/params/nested input, erros textuais, identidade
minimizada, UTF-8 inválido, >2MiB, arquivo ausente/diretório/symlink e env selecionado
ausente/URI malformada. `.env`/configs executáveis não acionaram marcador. Child env
é fechado e **nenhuma URI válida foi fornecida**. Auth negativa3 permanece no grupo
PG; erro nested real de driver, sinais5, metadata e trace completo continuam pendentes.
Ausência de checks/exit2 não passa a ser prova independente de zero conexões (B18).

### Snapshots físicos, rigor, comandos e resultados

Dois leases exclusivos sob TMP OpenCode: `qa013-offline-wkvsp6mg` e, após corrigir
erro próprio, `qa013-offline-fixed-4jn4gz5g`. Fontes/base/manifests/lock/JSON/SQL foram
copiados fisicamente com hashes antes/depois.19 pacotes de tooling/pg/types e seus
transitivos foram **vendorados fisicamente**, versões conferidas com lock; nenhum
symlink runtime para node_modules compartilhado ou website, nenhum install.

Config só no sandbox: extends `./tsconfig.base.json`, override apenas
`rootDir:./packages/tenancy` e `outDir:./packages/tenancy/.test-dist`;15 inputs TS
explícitos e seu grafo integral. **227 arquivos no programa nativo**: oito CLI,
quatro testes, três helpers e declarações/libs reais. Sem Drizzle/Nest/website nem
o teste WIP não transitivo. Nenhum diagnóstico/import foi excluído para obter verde.

Flags herdados: `strict:true`, `exactOptionalPropertyTypes:true`,
`noUncheckedIndexedAccess:true`, `skipLibCheck:false`, `noEmitOnError:true`,
`noImplicitOverride:true`, `noFallthroughCasesInSwitch:true`, `verbatimModuleSyntax:true`,
`forceConsistentCasingInFileNames:true`, target ES2024, module/resolution NodeNext,
types node. Node **26.13.0**, TS **7.0.2**, pg/@types **8.23.1**, types/node26.6.6.
Nenhum waiver, shim, supressão, noCheck ou transpile-only.

Para cada snapshot (`$S`), com Node26 absoluto, env mínimo e `TMPDIR=$S/tmp`:

```sh
"$NODE26" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --showConfig
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --pretty false --listFiles
# Somente no segundo snapshot, após native0/zero diagnósticos:
"$NODE26" --test --test-reporter=tap "$S/packages/tenancy/.test-dist/tests/doctor-profile.test.js"
DOCTOR013_PROD_MAIN_SHA256=5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692 "$NODE26" "$S/packages/tenancy/.test-dist/tests/doctor.integration.js" --offline-only
```

| Execução | Motivo / resultado |
| --- | --- |
| Python read-only pré-edição | Novos handoffs/hashes e pins, exit0 |
| Python read-only estrutura de captura | Localizar somente snapshots como dados, exit0 |
| Primeiro snapshot: versões/config0; native1 | **Falha própria** TS2488 em spread `baseline.tables` dentro de callback;0 units/CLI executados, emissão vedada |
| Segundo snapshot: versões/config0; native0/zero | Mesmo grafo/base/vendor, mudança própria de duas linhas: binding `readonly unknown[]` após Array.isArray; sem cast/relaxamento |
| Unit profile1 | Primeira execução runtime:118/119; finding F013-PROFILE-01, não inversão de exit nem blanket negative |
| CLI scoped0 | Primeira execução CLI desta tarefa:98/98, somente0/2; não repetiu matrizPG nem legacy30 units |
| Python read-only logs/paths | Decodificar counts spec, hashes e confirmação adicional dos dois TMPs ausentes; exit0, sem rerun de código |

Tsc stdout final SHA `3be8beff00df6218f9af20d73d911bac4bb74b33d800801112af40fb5067ab26`;
TAP profile `d1f845b737ec62c1748625dc1644147e6c1850d65c287945fc92b97cda6e1227`;
CLI spec `9c4cc0d2fb62d176a309d918a706fb287b3ff147c615f9b6616cf662eef7707a`.
Stderr de todos os10 comandos supervisionados vazio. Supervisores mantiveram exit1
pela falha própria inicial e pelo finding final; não houve aprovação global por exit0
parcial. Comandos/flags/sha/pids e contexto dos reports estão na evidência própria.

### Cleanup e limite da entrega

Os10 processos supervisionados foram aguardados; todos os process groups próprios
ausentes após wait, inclusive os descendentes CLI não detached. Nenhum kill de
remediação foi necessário. O runner aguarda cada `close` antes de terminar e o seu
TMP confirma ENOENT. Ambos os snapshots/vendor/outputs/configs/fixtures temporários
foram removidos em finally, com ausência reconferida nesta execução. Nada de DB,
pool, Docker/container/rede, listener, `.env` pessoal ou output compartilhado.

**Não aguardar/pollar outro executor.** Entregar F013-PROFILE-01 ao owner Prod e
manter o high em fan-in independente como pré-requisito de PG. Depois de eventuais
correções/handoffs, novo snapshot/grafo completo/tsc nativo limpo será necessário
antes de testar conectado. Nenhuma alteração de status/QA final ou emissão para pack.
Memória consultada: **sim — contexto e handoffs anteriores reaproveitados**, sem
spawn de agente, consulta/repetição histórica ou handoff MCP midtask.

## Fase4 — execução real CLI/PG após fechamento independente do high host

**Escopo: `SCOPED_PG_CONTRACT_ONLY_NOT_PACK_HTTP_EXECUTOR`.** O adendo do QA010 em
`docs/qa/010-host-cancellation-fix-review.md` e seu JSON SHA
`0304825add2824abad4f96069f79433e27e9a694aaf6be74090c0a099aebfda5` foram conferidos:
`COMPONENT_FIX_ACCEPTED` para host58f878, SEC010-HOST-01 fechado nesse boundary.
Os11 runs independentes foram reaproveitados, não repetidos. Isso não encerra010,
não resolve HIGH009runner e não libera gates globais/G4/G5. A liberação operacional
do coordenador autorizou especificamente esta lane direta, sem `run-tests.mjs`.

### Novo snapshot e execução

Novo lease físico exclusivo: `qa013-pg-1y1vn4m3` sob TMP aprovado OpenCode. Mesmo
grafo completo15 TS/227 arquivos, oito CLI finais e helpers/SQL/JSON físicos;19
vendors físicos tiveram novamente seus hashes de árvore conferidos com a cópia
anterior. Nenhum script009/root runner, import ORM/Nest, arquivo WIP não transitivo,
symlink de node_modules, install ou output compartilhado. Todos os flags da fase3
permanecem herdados, inclusive **strict/EOPT/noEmitOnError true, skip false**.
Node26.13.0/TS7.0.2/pg8.23.1, zero waiver. **Tsc nativo exit0/zero diagnósticos**
precedeu cada processo CLI/PG; nenhum diagnóstico foi classificado/ocultado.

Mudança própria necessária à nova autorização: modo privado `--connected-only`
registra só o grupo PG, sem repetir o offline nem criar skips. Adicionado registro
de PID/hashes/metadata pública dos children e flag do evento público host `end`.
O guard de Docker exige agora esse evento, children/observers0 e Pool sem clients/
waiters **antes** de permitir removal. Abort do runner impede novos casos após o
cleanup. Primeiro conformant inesperado em negativo pararia a lane após cleanup;
isso **não ocorreu**. Não se mudou nenhum expected de policy ou source de produção.

Comandos efetivos, `$S` é o lease acima e `$NODE26` o executável absoluto já registrado:

```sh
"$NODE26" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --showConfig
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --pretty false --listFiles
DOCTOR013_HOST_FIX_SHA256=58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae DOCTOR013_PROD_MAIN_SHA256=5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692 "$NODE26" "$S/packages/tenancy/.test-dist/tests/doctor.integration.js" --connected-only
```

Os cinco comandos saíram0, stderr vazio, sem deadline acionado. A rodada é motivada
por **novo handoff/liberação/código de escopo**, não repetição do gate global.
Unit profile119 (118 pass/1 finding, source2557) e offline98 (source84eae) da fase3
foram reaproveitados **nesses hashes**, não reatribuídos ao novo runner4791 nem
reexecutados. O grafo final ainda os compilou integralmente.

### Resultados observados —37 fixtures,41 invocações CLI

**38 testes contando o parent;38 pass,0 fail/skip/todo/cancelled, exit0 delimitado.**
Todos os37 casos Data foram preparados uma vez em recurso novo e executados contra
main real em child Node; **os19 finding1 e16 não conclusivos4 do oracle original
foram observados sem refinamento/widening**. Baseline TEXT/UUID/override e membership
reversa deram0. Nenhum negativo recebeu conformant; nenhum exit6 foi emitido.

| Invocações main | Exit observado | Conteúdo limitado |
| --- | ---: | --- |
|4 |0 | Três perfis baseline + membership reversa, todos os checks anunciados presentes e sem finding/limitação de reconhecimento pendente |
|19 |1 | Drift concreto dos casos previamente definidos; domain/citext/custom collation preservam também EVIDENCE_INSUFFICIENT/SURFACE_UNSUPPORTED |
|16 |4 | Negativos de expressão/identidade/policy, membership benigna, objetos unsupported e metadata negada conforme mapa anterior |
|1 |3 | Login com senha-canário errada no mesmo endpoint/user owned; EXECUTION_FAILED, nenhum check de catálogo |
|1 |4 | Perfil desconhecido, sem concessão de suporte pelo label |

Cada child teve JSON v1 de uma linha, stdout sem prefixos, stderr estritamente
allowlisted, índices/contagens válidos, limitações de catálogo/escopo/isolamento e
canários de DSN/senha/tenant/principal/SQL/params/nested não ecoados. Tokens privados
reais da fixture, incluindo password/URI fornecidos ao child, foram conferidos sem
ser serializados. Corpo bruto/erro do driver não entrou no relatório. Exits0/2 e
canários de inputs offline permanecem a prova histórica98 da fase3; exit5 não foi
executado aqui. A autenticação3 real não é mock nem falha de TLS: URI owned exige
explicitamente `sslmode=disable` somente no loopback e o login usa a senha errada.

### Evidência positiva própria e limites de consultas

No run baseline `f4744eaf8cdde4ece72f9adf02270583`, duas sessões runtime próprias
**PIDs PG132/133**, `session_user=current_user=fixture_app`, READ ONLY/repeatable-read
e pg_catalog. Ambas passaram o oracle independente antes do primeiro child.
Versão180006/build aarch64-Alpine exato, encoding6/identificador63/en_US.utf8,
TEXT25/UUID2950, collation TEXT100/default determinística, funções67/2956/3294,
operadores98/2972 com implementations67/2956, seis policies e18 dependências foram
observados. Os três deparses/hashes coincidiram literalmente com Data; nenhum
expected foi gerado do SQL recebido. Demais bytes das sessões iguais exceto PID.
O overload2077 vem da captura Data/consulta do produto, não foi falsamente incluído
como função ou dependência observada na query do observer próprio desta fase.

As queries do **observer do teste** são a allowlist estática de catálogo/controle
READ ONLY e binds separados. O produto foi exercitado realmente, inclusive suas
queries de metadata nos37 estados, mas isso **não é trace completo de SQL do child**.
`configureDoctorCase` foi a única capacidade administrativa de mutação consumida;
nenhum SQL genérico, private cast, SET ROLE admin, DDL/DML ou business read novo.

### Fechamento físico e auditoria

- **37 Pools** com `end` público observado, leases/clients0, `pool-close-confirmed`
  anterior a `docker-cleanup-start`; guard recusaria remoção com recursos vivos.
- **41 PIDs CLI** aguardados por `close` antes do retorno do work; os dois observers
  aguardaram `end`/evento. Auditoria read-only posterior confirmou os41 PIDs ausentes.
- **37 containers e37 redes únicos**, todos removidos por ownership e confirmados
  ausentes pelo harness **e** consulta independente aos IDs exatos no próprio runner.
  Primary/poolCleanup/cleanup null nos37; nenhum resgate/prune/pull/global cleanup.
- Os cinco process groups do supervisor, incluindo descendentes não detached,
  ficaram ausentes. `TMPDIR` de child sem entradas residuais; snapshot/vendor/config/
  cópias/saídas removidos no finally e path ausente reconferido nesta execução.
- Imagem local fixa `postgres:18.6-alpine`, digest
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`;
  nenhum target externo ou `.env` herdado. Fontes/manifests/lock do checkout intactos.

Tsc stdout SHA `ce1b1a2e0ca909b8a20be2b2b4a77b1ea0f36d753db48cf90f9a7121a4501f5f`;
runtime stdout `4a8d2d0f292092552f0d640c8f024fdb81dae59c681c7bb278250b3e934d1584`;
report supervisor completo `c5f0047ffce9babf5e84c9382941ed438eb4b84f26db7ada8881310f8ae6b268`.
Auditoria Python posterior conferiu37 nomes/expectations,41 exits, ordem de close,
IDs/PIDs/TMP/canários e hashes atuais: exit0; **não reexecutou testes/DB**.

### Parada congelada, finding e evidência ainda faltante

Runner final executado:
`4791c50c907f9ed322e03ba3106f0edca7a7be6d3f85555426ff243e16b0d6ec`.
Unit profile permanece2557 e **F013-PROFILE-01 OPEN (Dev013)**: policies SELECT/INSERT
disjuntas classificadas como extra-permissive. Os37 casos reais não incluem essa
decomposição; passar essa matriz não corrige/dispensa seu unit vermelho.

**Não executados/não declarados completos:** sinais SIGINT/SIGTERM/exit5 durante
query do doctor, histórico completo de conexões antes da validação, trace completo
de queries/binds do child, faults de query/rollback/end/nested driver e variantes
fora dos37 casos. O seam host acquire/release/end observa **Pool do harness**, não
o client do produto. `waitForCancellation` segura outra sessão e pg_stat_activity
amostrado não substitui histórico completo. Nenhuma prova foi fabricada por timer,
monkey-patch, proxy de endpoint ou novo mutator não autorizado.

Capacidade mínima necessária ao owner/coordenador: observação fechada/owned e
correlacionada da conexão/queries reais do child desde startup até disconnect, com
barreira determinística para mantê-lo ativo durante o sinal e falhas finitas; sem
expor creds/admin SQL genérico. Depende de novo handoff coordenado, não alteração
unilateral dos freezes atuais. AC correspondentes/G6 integral continuam pendentes.

Entrega para QA-C: evidência focal independente, não aprovação autoral, lifecycle,
PACK/HTTP/executor ou dispensa009/010Done. Nenhuma edição Prod/QA/story. Memória
consultada: **sim — contexto/handoffs reaproveitados**, sem spawn ou MCP midtask.

### Restrição após SEC013-DEPARSE-01

Registrar como limitação conhecida do snapshot antigo, com owner Dev013 separado,
além do F013-PROFILE-01 já reproduzido aqui. Nenhum dos38 testes PG deste arquivo
é prova contra custom type output do novo finding. O novo freeze e a validação
do delta são trabalho posterior; não ler/capturar produção em escrita nem
`doctor-deparse.test.ts`. O próprio snapshot físico antigo está ausente após o
cleanup, portanto esta entrega não faz nova execução ou recópia. Próxima auditoria
é só documental dos **nossos** registros e reports persistidos, sem rehash de Prod WIP.
Uma tentativa de patch documental teve typo de contexto e falhou sem mudança;
classificada falha própria de edição, corrigida sem repetir compilação/PG.

### Retenção do report bruto — limitação documental

Na conferência final, o arquivo de stdout gerenciado pelo OpenCode apontado em
`phase4.supervisorRecord` já não existia; busca pelo basename exato não o localizou.
Não é um resíduo de DB nem falha/reexecução de teste. Os37 IDs/run IDs,41 PIDs/exits,
hashes individuais stdout/stderr, métricas, fingerprints de captura e a auditoria
`PG013_AUDIT_OK` já haviam sido extraídos enquanto o report estava disponível e
foram preservados no JSON do projeto. **O raw completo das sessões/lifecycles não
está arquivado duravelmente no repositório**; seu path/hash são proveniência
histórica, não promessa de leitura atual. Essa lacuna limita a auditoria posterior;
não substituí o raw por dados inventados nem repeti37 runs para repor o arquivo.
O verificador final valida somente registros próprios, hashes dos nossos arquivos,
consistência interna e ausência dos TMPs, sem ler produção em escrita. A tentativa
de abrir o raw ausente teve exit1; a limitação é explícita, não convertida em PASS.

As41 tuplas de metadata CLI (PID/exit/hashes, **não conteúdo dos streams**) foram
reconstruídas somente dos campos já preservados: seu SHA canônico coincidiu com
`2c293339482aff7ecae3172b9ebffc39d8000226cc26730b22bf49242bd8e250`, calculado do raw
antes de sua perda. Isso confirma a compressão lossless dessa metadata; não recupera
o raw de sessões/lifecycles. Falha própria de retenção: confiar no storage gerenciado
como arquivo durável; causa do desaparecimento não atribuída a outro owner.

## Handoff FINAL superveniente — testes congelados, delta não iniciado

Recebido `docs/implementation/013-deparse-fix.md`; o JSON correspondente foi
validado como JSON e teve SHA-256 conferido:
`de05185cd074c3383fa834d7a900733b8217134cb2fb2a206d233b8f5fd58265`.
Trata-se de evidência autoral do outro owner, **não aprovação independente**.

Hashes FINAL **reportados pelo handoff**, sem recaptura/rehash de produção aqui:

| Source em `packages/tenancy/src/cli/` | SHA-256 reportado |
| --- | --- |
| `catalog.ts` | `a7b4631c33cd4be25ca429f6e668244295c66ddfa18117d49d59d027e5199058` |
| `doctor.ts` | `a651fe8059fec193a676b07c70f8b2c9e193fc4d59782ceabfa11d69bb0acb80` |
| `policy-profile.ts` | `3c717b421eed7676546ce219504f2272e5cc5fc4274a38fde27a3124d29ce609` |
| `main.ts` | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `index.ts` | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |

Interface interna reportada: metadata-only `PolicyMetadata`,
`PolicyDeparseInput`/`policyDeparseEligibility`, `catalogPolicies` retornando
`{policyCount, decision}` e query privada `policyExpressions` após guard/gate,
com binds de relação/policy. Contrato externo CLI/`recognizePolicyProfile`
reportado inalterado. Precedência interna de razões pode mudar; os positivos,
IDs e três literais Data permanecem intactos. Compatibilidade dos nossos testes
com essa nova implementação **não foi compilada nem executada**.

Aplicada a cláusula do coordenador: **OLD já produziu finding concreto; preservar
e encerrar em ponto acionável, aguardando liberação coordenada do delta**.
`F013-PROFILE-01` permanece comprovado somente no OLD: esperado
`unsupported/POLICY_DECOMPOSITION_UNSUPPORTED`, observado
`finding/POLICY_EXTRA_PERMISSIVE`. Seu estado no FINAL é **não verificado**,
não presumido corrigido nem reproduzido. Não houve nova captura, tsc, runtime,
PG, repetição37, root gate ou mudança de lifecycle. Resultados118/119,98/98 e
38/38 acima continuam vinculados exclusivamente aos snapshots/hashes históricos.

Freeze entregue: runner `4791c50c907f9ed322e03ba3106f0edca7a7be6d3f85555426ff243e16b0d6ec`,
profile unit `2557ec8868111459b4c49e82946b5face193e69c4dd964184d5d37da699b9b6d`,
inventory `9bc88a6004275c40a20446444c8c1ae685fdf0b24142432e71ed1d37931ec66d`.
Somente estes dois registros documentais foram atualizados após o recebimento.

O futuro grafo integral contém **16 inputs TS**: os15 de
`phase3.compiler.files` no JSON próprio **mais**
`tests/doctor-deparse.test.ts` (relativos a `packages/tenancy/`). Hash reportado
desse teste de outro owner:
`1e0e202faf404e6950474ab987dec14f83725b9f1042a61c6878677108a6b32d`.
Não foi lido/editado nem executado aqui; não excluir esse input para obter verde.
Não repetir seus37 unitários dedicados; QA-C futuro faz a validação integrada.
Qualquer runtime novo exige snapshot físico completo separado e tsc nativo0/zero
diagnósticos, todos os flags rigorosos e nenhum waiver, antes de executar.

Auditorias desta conclusão: recebimento metadata-only exit0 (hash do handoff,
freeze próprio e TMP OLD ausente), seguido de conferência documental própria.
Motivo: novo handoff FINAL; não é rerun de teste nem nova rodada QA. Cleanup
histórico continua registrado, os três TMPs próprios permanecem ausentes; nenhum
recurso novo foi adquirido. Lacunas de sinais/trace/faults e raw completo perdido
permanecem explícitas. **Memória consultada: sim — contexto anterior reaproveitado,
sem MCP midtask.**

## Fase5 — DELTA FOCAL FINAL: F013-PROFILE-01 confirmado

**`F013-PROFILE-01 CONFIRMED_FINAL`**, sem aprovação CLI/G6. Liberação nova do
coordenador autorizou uma compilação nativa do grafo16 e um único run puro119,
motivados pelo novo source de remediação deparse. O recebimento FINAL anterior
permanece histórico; esta fase é a primeira reprodução sobre os novos hashes.

### Captura qualificada, sem leitura do harness em escrita

Oito sources CLI atuais conferidos contra o handoff deparse JSON
`de05185cd074c3383fa834d7a900733b8217134cb2fb2a206d233b8f5fd58265`.
Os16 inputs são os15 históricos mais `doctor-deparse.test.ts` (`1e0e202…`),
incluído/compilado read-only, **não executado**. Testes próprios runner4791 e
profile2557 permaneceram byte a byte intactos, assim como os oracles Data.

Três helpers foram reconstruídos de bytes arquivados, com hashes conferidos:

| Input | Origem durável | SHA-256 |
| --- | --- | --- |
| `tests/support/postgres-harness.ts` | `013-fixtures.json:sources` | `3d79b73d132a358dee3fd26d1c703a54b2bba32e82c6e6fb83e85058e6860a17` |
| `tests/support/doctor-fixture-cases.ts` | `013-fixtures.json:sources` | `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4` |
| `tests/support/rls-fixture.ts` | `010-host-cancellation-fix.json:ownSources` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |

Paths relativos a `packages/tenancy/`; JSON Data SHA `0da470…` e host SHA `b25a75…`
conferidos integralmente. Base config e SQL também vieram dos bytes Data com hash;
Data foi consumido **somente como dados**, sem executar seus scripts. Nenhuma
leitura/cópia de `postgres-harness.ts` ou `postgres-harness.test.ts` atuais, nem
source WIP/candidato do outro owner. O harness histórico tem race conhecida, não
é declarado atual/globalmente seguro e **não foi importado/executado no run puro**.

Novo snapshot físico `qa013-profile-final-l7g3uhrc`;19 vendors físicos reais, versões
e árvores primárias conferidas com fase3. Node26.13.0/TS7.0.2/pg8.23.1. Grafo16
inteiro, **228 arquivos** no programa. Herdados todos os flags da base, inclusive
strict/EOPT/noEmitOnError true e skipLibCheck false; sem waiver, supressão, stub,
exclusão de input, install, symlink runtime ou scripts/gates raiz.

### Comandos reais e resultado único

`$S` é o snapshot acima; `$NODE26` é
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`.

```sh
"$NODE26" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --showConfig
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --pretty false --listFiles
"$NODE26" --test --test-reporter=tap "$S/packages/tenancy/.test-dist/tests/doctor-profile.test.js"
```

**Tsc nativo exit0/zero diagnósticos antes do runtime.** Os quatro primeiros
comandos saíram0; profile saiu1: **119 testes,117 pass,2 fail,0 skip/todo/cancelled**.
Os12 positivos capturados (duas sessões × três perfis × duas tabelas) passaram.
Não houve runtime CLI/offline/PG, nem execução dos37 unitários deparse.

| Caso | Expected | Actual FINAL |
| --- | --- | --- |
| #118 SELECT/INSERT disjuntos, permissivos, mesma role | `unsupported/POLICY_DECOMPOSITION_UNSUPPORTED` | `finding/POLICY_EXTRA_PERMISSIVE` |
| #13 captura `policy-true` | `unsupported/POLICY_EXPRESSION_UNRECOGNIZED` | `unsupported/POLICY_DEPENDENCIES_UNSUPPORTED` |

Finding conhecido confirmado em `packages/tenancy/src/cli/policy-profile.ts:150–154`,
SHA `3c717b421eed7676546ce219504f2272e5cc5fc4274a38fde27a3124d29ce609`.
`recognizePolicyProfile` (215–220) mapeia as policies para metadata e devolve a
decisão do gate. `metadataEligibility` conta policies permissivas aplicáveis à role
sem distinguir `command:'r'` de `command:'a'`; duas políticas de comandos disjuntos
satisfazem `extraPermissive`. Contraprova permanece em
`packages/tenancy/tests/doctor-profile.test.ts:248–252`, sem edição/waiver.

O segundo vermelho é **diferença de precedência de razão**, compatível com a nova
ordem dependencies-before-expression reportada no handoff (linhas185–190 precedem
comparação223–228). Status continua unsupported; não é conformant indevido nem
prova de nova vulnerabilidade. Registrado separadamente para decisão do owner/
coordenador, **sem corrigir ou ampliar o oracle**. Esta fase não resolve nenhum
finding, não valida CLI/PG e não atribui os37 resultados OLD ao FINAL.

### Execuções e cleanup na mesma execução

| Execução | Classificação/motivo | Resultado |
| --- | --- | --- |
| Inspeção de archives/handoff e captura inicial | finding: reconstruir grafo estável sem WIP | TMP `qa013-profile-final-409opf3j` removido;0 tsc/runtime/children/DB |
| Validação inicial de hash deparse-test | **falha própria** no supervisor: leu mapa `finalTestSha256` como string | hash real correto; falhou antes de compile, exit1; correção apenas na leitura da metadata |
| Captura corrigida + versões/config | falha própria de instrumentação corrigida; nenhum teste tinha sido executado | quatro primeiros comandos0, incluindo native0/zero |
| Profile119 FINAL, uma vez | **finding**: reproduzir contrato sobre source novo | exit1,117/119; F013 confirmado e uma razão divergente reportada |
| Auditoria documental própria | conferir persistência/streams/hashes e ausência dos TMPs, sem rerun | resultado no JSON da fase5 |

PIDs/PGIDs `28344`, `28345`, `28348`, `28349`, `28351` aguardados e confirmados
ausentes; nenhum deadline/resgate. Child TMP vazio antes da remoção; snapshot
físico completo removido no finally e ausência confirmada. **Zero DB clients,
Pools, containers ou redes criados.** Fontes atuais capturadas reconferidas
inalteradas após o run; nenhuma leitura dos dois arquivos WIP proibidos.

Native stdout SHA `a8d5f0e810a7b3207e7771d59ed3f0b3642a933ed0527621b9baf9db5b7317ae`;
TAP SHA `43261316bcf99cf72fb403ce62514595a642490206e765bb0916607843178860`;
stderr vazio nos cinco comandos. Report integral desta fase (91130 bytes), com
stdout/stderr/TAP completos, configs, lista228, source origins/hashes, vendors e
cleanup, arquivado losslessly em gzip+base64 no JSON próprio, SHA descomprimido
`78d7649eff9d65b0ba46ddfa5e03128008f1adb501610e85d94a02f079befc8b`.
Isso não recupera o raw OLD perdido: as duas proveniências continuam separadas.

Na transferência documental do archive omitiram-se três caracteres (**falha
própria de transcrição**); validação base64 estrita bloqueou corretamente a leitura
com exit1. Comparação com o stdout original ainda disponível identificou exatamente
as três inserções. O JSON as preserva em `fullReportArchive.dataInsertions`, offsets
zero-based da string original: aplicar em ordem decrescente antes de decodificar.
Verificado exit0 que o conteúdo corrigido coincide byte a byte com o archive
original e que descompressão/91130 bytes/SHA e todos os streams conferem. O formato
é autocontido e não depende do path gerenciado; nenhum raw foi inventado nem run
repetido para sanar a transcrição. A receita de decode está no próprio JSON.

**Parada após o único run focal autorizado.** Encaminhar F013 confirmado ao owner
Prod; nenhuma mudança de produção, helpers, testes, story/status ou aprovação.
Memória consultada: **sim — resumos/handoffs anteriores reaproveitados; sem MCP
midtask ou subagentes**.
