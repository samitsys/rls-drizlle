# Desenho019 — CLI expandida X01

Data:06/11/2026. **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**, não implementação/QA.
Decisão: [ADR0012](../decisions/0012-cli-expansion-x01.md). Entendimento e opção1
já confirmados pelo usuário segundo a delegação. PO ainda valida os ACs019.

## 1. Baseline, fronteiras e fluxo

`argv.ts → index.ts → inventory[-v2].ts → doctor.ts → catalog.ts → output.ts`;
`main.ts` é o bin com SIGINT/SIGTERM, streams e exitCode. Doctor tem cliente/socket
dedicados, READ ONLY/repeatable-read, guards pré-deparse e cleanup. Perfis/identidades
em `policy-profile.ts`, `context-policy-profile.ts`, `policy-template.ts` e
`policy-identities.ts` são allowlists, não gramática universal. Reutilizá-los.

Novo fluxo: argv estrito → leitura/validação integral JSON → plano fechado →
renderer/FS offline **ou** sessão read-only → projeção sanitizada única → shutdown.
Batch agenda esse mesmo fluxo por target; não chama subprocessos nem outro core.
Root/Drizzle/Nest e engine contextual015–017 não mudam. `pg` segue import dinâmico
somente no caminho conectado. Nada conecta ao importar `/cli` ou pedir help.

Baseline informada: candidato cf8d848c experimental;988 testes/88 instalados e16 PG
do artefato08d00b5a… são evidências anteriores, não PASS herdado de X01. Preservar
V1/V2, códigos, checks, limitações e bytes dos relatórios antigos; help global
ganha linhas aditivas, help específico antigo preserva seu conteúdo atual.

## 2. Comandos e validação antes de efeitos

```text
tenancy-internal init --inventory PATH --out-dir DIR [--dry-run] [--overwrite] [--json]
tenancy-internal check --inventory PATH --artifacts-dir DIR [--json]
tenancy-internal probe --inventory PATH --probe-plan PATH --connection-env NAME [--json]
tenancy-internal indexes --inventory PATH --connection-env NAME [--json]
tenancy-internal batch --batch PATH [--json]
tenancy-internal help [inventory|doctor|init|check|probe|indexes|batch]
```

`--help` funciona com cada comando e `--json --help` produz texto/exit0. Preservar
ordem livre de flags, detecção de DSN e rejeição de desconhecidas/duplicadas,
valor ausente, caracteres de controle, `--flag=value`, extras posicionais e flags
de outro comando, inclusive junto de help. Nenhum prompt, stdin ou confirmação
implícita; `--overwrite` é a confirmação não interativa. Não adicionar aliases.
`--dry-run` existe só em init e nunca cria diretórios, staging, filhos ou conexão.

Novos comandos reconhecidos selecionam schema3 inclusive em erro de entrada;
argv sem comando reconhecido conserva erro schema1. Erros de `inventory`/`doctor`
seguem exatamente a seleção histórica1/2, não são migrados por este desenho.
Somente nomes ENV explícitos (`[A-Za-z_][A-Za-z0-9_]*`) selecionam credenciais.
Reusar parser URI restrito do doctor: sem DSN em argv/JSON, `.env`, PG*, .pgpass,
defaults herdados ou query options livres. Nenhuma chave ENV é ecoada no output.

## 3. Schemas declarativos fechados

Todos os objetos abaixo têm **somente** as chaves listadas; opcionais são indicados
explicitamente. Versão/tipo desconhecido, campos extras, membros JSON duplicados
(inclusive escaped), prototypes especiais e referências inconsistentes são erro2.
Reusar sem relaxar parsers V1/V2 e seu leitor limitado/non-symlink/UTF-8 fatal.
Novos JSONs têm limite2MiB por arquivo; batch carrega no máximo16MiB de entradas
referenciadas antes de conectar. Paths relativos resolvem contra o arquivo que
os contém; não contra cwd implícito. Nunca interpretar strings como código.

### 3.1 Par init: `rls.sql` + `rls.manifest.json`

```json
{"version":1,"profile":"x01-security-v1","inventoryVersion":2,"inventory":{},"inventorySha256":"<64 lowercase hex>","sql":{"file":"rls.sql","sha256":"<64 lowercase hex>"},"defaults":"none","grants":"protected-crud"}
```

`inventory` é o **documento V1/V2 completo validado**, não `{}` no uso real.
`inventoryVersion` coincide com ele. O documento externo `--inventory` continua
obrigatório em check: manifesto não escolhe sozinho a intenção a validar.
Serialização canônica própria: ordenar chaves de objetos por code unit; arrays
mantêm ordem, sem normalizar nomes/TEXT/predicados; JSON indent2+LF final. Hash
SHA256 sobre esses bytes canônicos; SQL hash sobre bytes SQL exatos. Sem timestamp,
paths absolutos, credenciais, tenant/contexto real ou dependência do catálogo-alvo.
Perfil desconhecido de manifesto bem formado resulta unsupported4, não fallback.

### 3.2 ProbePlanV1

```json
{"version":1,"cases":[{"tableIndex":0,"contextA":{"tenant":"A"},"contextB":{"tenant":"B"},"expectedA":[["A"]],"expectedB":[["B"]]}]}
```

Caso tem exatamente `tableIndex,contextA,contextB,expectedA,expectedB`;1–16 casos,
uma entrada por tabela protected/tenant, nunca shared. V1 usa dimensão lógica
privada `tenant`; V2 usa os nomes de dimensões dos bindings daquela tabela.
Cada contexto contém exatamente as dimensões usadas nessa tabela, sem extras.
Tipos: text não vazio até256bytes; uuid canônico; uuid[] com1–100 UUIDs distintos.
UUID aceita gramática canônica e compara lowercase; TEXT é byte/case-sensitive.
Arrays UUID são conjuntos para verificar A≠B; ordem não fabrica distinção.
Contextos A/B canonicamente iguais são erro2. Não há perfil de negócio/callback.

Projeção é fixa: coluna tenant em V1; em V2, colunas dos bindings na ordem das
folhas USING. Sem `projection`, WHERE, view, expressão ou SQL fornecido pelo plano.
Expected é multiconjunto de tuplas nessa ordem; valores string text/uuid físicos,
sem null; cada tupla tem a aridade exata. Arrays só existem nos contextos, não em
colunas projetadas. Até100 tuplas/lado, valores até256bytes. Oráculo vazio ou lados
sem conteúdo distinto/disjunto → inconclusive4 **antes** de ler tabelas; não PASS
vazio. Shape/tipo inválido →2. Duplicatas de tuplas preservam multiplicidade.
Arquivo de probe é fornecido conscientemente pelo operador, não gerado pela CLI;
em POSIX exigir arquivo privado sem bits group/other e não hardlinked. A CLI não
copia esse segredo para relatórios, temporários ou hashes de proveniência.

### 3.3 BatchPlanV1

```json
{"version":1,"concurrency":2,"deadlineMs":30000,"targets":[{"command":"doctor","inventoryPath":"inventory.json","connectionEnv":"TARGET_A"},{"command":"probe","inventoryPath":"inventory.json","connectionEnv":"TARGET_B","probePlanPath":"private-probe.json"}]}
```

Root exato: `version,concurrency,deadlineMs,targets`.1–16 targets, concurrency1–4,
deadlineMs1000–120000 inteiro; exemplo30s é budget escolhido, não SLA/default novo.
Target doctor/indexes tem exatamente `command,inventoryPath,connectionEnv`; probe
acrescenta obrigatoriamente `probePlanPath`. Sem init/check/batch recursivo, DSN,
SQL, callback, target alias ou ENV não selecionado. Targets com mesmo comando,
paths resolvidos e ENV são duplicados inválidos; distintos ENVs podem apontar
ao mesmo DB sem descoberta/colapso implícito. Validar todos os documentos e URIs
antes de abrir qualquer sessão. Um inválido →2 global, zero targets executados.

## 4. Init/check: renderização e filesystem

Input inventário não vazio deve conter ao menos uma tabela protegida; shared-only
ou emptyIntent é inconclusive4 sem writes. V1 admite somente os slots já observados
em `policy-profile.ts`; V2 somente folhas eq-text/eq-uuid/memberOf-uuid e allOf2/3
ordenado, USING/WITH CHECK espelhados e slots aceitos por `policy-template.ts`.
Outros inventários válidos permanecem unsupported4; não ampliar matcher por gerar
SQL. Nomes de schema/tabela/role usam identificadores quoted, `"` duplicado, até63
bytes UTF-8, nunca truncados. Colunas/GUCs precisam pertencer ao subset acima.
Policy name por tabela: `rls_x01_` + primeiros24hex de SHA256 do JSON canônico
`[schema,name]`; detectar colisão antes de escrever, sem fallback numérico.

Renderer fonte é distinto dos templates de **deparse**. Emite header fixo, BEGIN,
SET LOCAL search_path=pg_catalog e standard_conforming_strings=on; por schema
protegido GRANT USAGE à runtimeRole; por tabela protegida ALTER COLUMN SET NOT
NULL quando requerido, ENABLE RLS, FORCE somente quando declarado, CREATE POLICY
AS PERMISSIVE FOR ALL TO role com USING/WITH CHECK, e GRANT SELECT/INSERT/UPDATE/
DELETE. Final COMMIT. Ordem segue schemas/tables declarados. Sem DROP/IF EXISTS,
CREATE ROLE/TABLE/FUNCTION/INDEX, seed, defaults de tenant, grants em shared,
TRUNCATE, ALL PRIVILEGES, alterações de grants herdados/default privileges.

Folhas fonte usam coluna quoted, operador `OPERATOR(pg_catalog.=)`,
`NULLIF(pg_catalog.current_setting(<literal>::pg_catalog.text,true),''::pg_catalog.text)`
e casts pg_catalog.uuid/uuid[] quando necessários; memberOf usa ANY; allOf usa AND
na ordem declarada. Literal GUC usa encoder separado, nunca identifier encoder.
Tabelas/roles/colunas devem preexistir; SQL exige revisão e execução administrativa
externa em ambiente apropriado. Não é migration idempotente, criação de negócio,
revogação completa de privilégios nem garantia de aplicação sem erro. Mesmo com
FORCE=false o manifesto é intenção, não atestado de segurança contra owner.

Planejar/renderizar ambos em RAM e validar limites antes de qualquer write:
SQL≤2MiB, manifesto≤4MiB (check usa esse limite específico); excesso →4. DIR deve preexistir,
ser diretório real local confiável/escrevível; nenhum mkdir automático. Recusar
symlinks em destinos/ancestrais, sockets/FIFOs/devices, hardlinks existentes e
colisão de inode/path com qualquer input. Plataforma sem primitivas necessárias
→unsupported4, sem fallback que siga links. Diretório sem escritores concorrentes
é pré-condição: rechecks não são CAS contra atacante ou compartilhamento hostil.

Default: qualquer destino existente recusa o **par** antes do staging (erro2).
Overwrite permite substituir somente regulares previamente inspecionados;
conteúdo já idêntico fica unchanged. Dry-run faz as mesmas validações/planejamento,
retorna planned/unchanged e nenhuma mutação, inclusive staging/chmod/utimes.
Não testar permissões escrevendo durante preview; falha posterior continua possível.

Write: mkdtemp privado0700 dentro de DIR, arquivos0600 via open exclusivo+NOFOLLOW;
write completo, sync e close explícitos. Default promove por hardlink para nome
final (falha se surgiu destino), não rename que sobrescreve; overwrite usa rename
após revalidar regular/inode. SQL primeiro, manifesto segundo. Não editar conteúdo
in-place, não seguir symlink, não rollback apagando saída já publicada. Close/remove
apenas staging/nomes owned; preservar saída e conteúdo preexistentes em falhas.
Falha/cancelamento após qualquer publicação incompleta →partial6, lista de estados
honesta; sem publicação →3 operacional ou5 cancelado. Cleanup falho após publicação
também6, mesmo se ambos os arquivos estão escritos; não afirmar ausência de resíduos.
Não prometer atomicidade do par, crash consistency/power-loss ou rollback do overwrite.

Check abre somente os dois nomes fixos com NOFOLLOW, valida o manifesto e compara
intenção externa com inventory embutido, hash calculado e **bytes regenerados de
ambos**. SQL alterado + hash atualizado continua mismatch1; modificar manifesto
para outra intenção também1. Missing/mismatch1; erro de IO/close3; input JSON
malformado2; perfil desconhecido4. Não ignorar trailers/comentários extras, CRLF,
markers ou regiões não reconhecidas; nenhuma equivalência SQL por regex/parser.
Extras no diretório não são analisados nem declarados seguros. Check nunca conecta.

## 5. Sessões, probe e índices

Extrair somente seam privado de sessão do doctor, preservando seus resultados:
connect5s, statement5s, lock2s, idle-in-transaction5s, query6s, deadline15s e cleanup
2s, como hoje. Cada target possui novo Client/socket e listener error; sem pool da
app, SET ROLE, PG* fallback, pipeline, cliente injetável ou internals do driver.
AbortSignal governa scheduling/guards; não assumir `client.query({signal})` ou
cancelamento SQL automático. Ao interromper, destruir socket owned e chamar end
uma vez; aguardar close/end e observar promessas pendentes antes de reportar.

BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY; conferir ACK/readonly/isolation,
search_path pg_catalog e current_user=session_user=runtimeRole. Reusar inspeção
de roles/memberships/ownership/grants, relações, colunas, identities e policies.
Metadado/deps elegíveis **antes** de pg_get_expr; reconhecimento literal completo
antes de qualquer leitura protegida. Unknown/extra-policy/drift/inconclusive →
nenhum probe, sem seed, deparse inseguro ou pedido de admin. Exigir identidade
contextual completa também para V1 ativo, incluindo I/O de tipos/set_config;
evidência legada reduzida não autoriza função/coluna desconhecida em SELECT.

READ ONLY não impede efeitos externos de funções custom em policy/index/type I/O.
Permitir somente tabelas base permanentes declaradas, sem partition/inheritance,
views/FDW/domains/custom types/casts/operators/collations. Antes do gate de leitura,
validar também heap AM builtin e bindings não generated (`attgenerated=''`).
Metadados privados de índices devem recusar partial/expressão e AM/opclasses/
families custom antes do probe: o planner também pode alcançar funções custom.
Usar somente catálogo, sem deparse nem invocar handlers para essa validação;
falta de identidade/evidência suficiente →4, sem leitura. Indexes continua capaz
de **observar** esses índices sem executar suas expressões. Não relaxar guards antigos.
Antes de congelar a inspeção e executar a primeira leitura de cada caso,
adquirir LOCK TABLE ONLY quoted-table IN ACCESS SHARE MODE e verificar relação
resolvida/metadata; não executar SELECT para adquirir lock. Isso estabiliza a
relação contra drop/rename, **não** congela policies/roles/builtins. Exigir operação
sem DDL/alterações administrativas concorrentes; registrar essa limitação sempre.
Não prometer segurança contra administrador hostil nem “snapshot de auth”.

Probe executa casos seriais na mesma sessão/transação. Preflight de **todas** as
chaves declaradas (V1 settingKey; V2 dimensions) antes de setters: apenas NULL/''
é ausência; qualquer valor, inclusive '{}', impede execução. Não RESET/sanitize.
Consultar ausência →SAVEPOINT interno fixo →setters LOCAL parametrizados por
dimensão, ACK exato →leitura A →ROLLBACK TO →conferir ausência →setters B →leitura
B →ROLLBACK TO →conferir ausência e leitura missing-after →RELEASE. Qualquer erro
de setup/ACK/lifecycle encerra o caso e impede próximos; ROLLBACK root no finally.
Leituras missing antes/depois devem devolver zero linhas, nunca erro por falta
de SELECT contado como prova de isolamento. Sem commit, retries ou testes de escrita.

SELECT ONLY quoted-schema.quoted-table com colunas fixas e LIMIT101, sem filtros
por tenant (mascarariam vazamento), joins, ORDER BY, SELECT*, funções ou expressão
do plano. Comparar em RAM multiconjuntos exatos, multiplicidade e conteúdo, com
UUID canônico/TEXT intacto. Retorno de lado oposto ou linha em missing →finding1;
divergência restante/zero inesperado/oráculo obsoleto/101 linhas/valor>256bytes →4.
Role insegura/drift →1. Falha de conexão/SQL/lifecycle/ACK/cleanup →3. Negativo
de permissão não substitui positivo A/B. Limite de linhas não limita bytes recebidos
pelo driver: não é hard cap de memória para TEXT arbitrariamente grande.

Nunca serializar contexto, tuplas, SQL/params, erros brutos/nested, mensagens do
servidor ou hashes desses valores. Notices não vão a logs. Relatar índices de
caso/tabela e códigos apenas. Plan trusted do operador não prova auth/membership
da aplicação; ensaio de leituras conhecidas não atesta INSERT/UPDATE/DELETE.

Indexes reutiliza sessão/gates; lê somente pg_index+pg_class+pg_am+pg_attribute
com OIDs/attnums bound (opclass/family só metadata). Limitar a4096 índices/alvo;
consultar no máximo4097, excesso →4 sem recomendação. Não usar deparse/EXPLAIN ANALYZE.
Inspecionar indisvalid/indisready/indislive, AM, indnkeyatts, indkey, flags
`indpred IS NOT NULL`/`indexprs IS NOT NULL`; INCLUDE não conta como leading key.
Candidate por binding: btree live/valid/ready, sem partial/expressão e primeiro
attnum de key igual à coluna. Demais métodos/custom opclasses não provam benefício;
advisory só sugere revisar índice quando nenhum candidato estrutural existe.
Sem CREATE INDEX nem recomendação SQL executável; não alterar status RLS por
ausência de índice. Metadado inacessível →4, não ausência inventada ou otimização.

## 6. Batch, saídas e precedências

Deadline agregado inicia após validação completa; não aumenta os15s de cada alvo.
Fila FIFO, até concurrency clientes; cada cliente só consulta serialmente. Sem
fail-fast por finding4/1 ou erro operacional isolado; continuar outros alvos dentro
do budget. Deadline/cancelamento param fila, interrompem ativos e aguardam todos
os cleanups. Limites são budgets cooperativos, não hard wall-clock/SLA de DNS/OS.
SIGINT/SIGTERM tratados só pelo main e propagados; sem supervisor adicional.

Schema3 root exato: `schemaVersion:3,command,status,scope,checksExecuted,findings,
limitations,summary,details`. Scope mantém `schemas,tables`; batch soma por target
validado (sem dedupe cross-DB). Findings: `{code,tableIndex?,caseIndex?,targetIndex?}`,
somente índices válidos. Códigos antigos preservados; novos: `ARTIFACT_MISMATCH`,
`DESTINATION_CONFLICT`, `PROBE_LEAK`, `PROBE_ORACLE_MISMATCH`, `CONTEXT_PREEXISTING`,
`ACK_INVALID`, `DEADLINE_EXCEEDED`, `CLEANUP_FAILED`, `PARTIAL_WRITE`.
Checks adicionais fechados: `artifact-plan`, `artifact-write`, `artifact-check`,
`probe-preflight`, `probe-missing`, `probe-a`, `probe-b`, `probe-missing-after`,
`catalog-indexes`, `batch-dispatch`; listar somente ações realmente executadas.
Limitações antigas permanecem; schema3 acrescenta `OFFLINE_ARTIFACTS_ONLY`,
`KNOWN_ROWS_READ_ONLY`, `OPERATOR_AUTH_NOT_VERIFIED`, `INDEX_ADVISORY_ONLY`,
`NO_CONCURRENT_ADMIN_CHANGES`, `NON_ATOMIC_FILE_PAIR` conforme comando.

Details tem exatamente a variante do comando:
- init: `{mode:'dry-run'|'write',files:[{artifact:'sql'|'manifest',state:'planned'|'unchanged'|'written'|'failed'|'not-attempted'}],cleanup:'complete'|'failed'}`; sempre dois arquivos na ordem.
- check: `{artifacts:[{artifact:'sql'|'manifest',state:'match'|'missing'|'mismatch'}]}`.
- probe: `{cases:[{caseIndex,tableIndex,status,checksExecuted,findings}]}`; sem dados/oracle.
- indexes: `{observations:[{tableIndex,bindingIndex,indexOrdinal,valid,ready,live,method:'btree'|'other',leading,partial,expression}],recommendations:[{tableIndex,bindingIndex,code:'REVIEW_LEADING_INDEX'}]}`; ordinal por OID ordenado, sem nomes/OIDs.
- batch: `{targets:[{targetIndex,command,state:'completed'|'interrupted'|'not-started',exitCode,report}],stopReason:'none'|'deadline'|'cancelled',cleanup:'complete'|'failed'}`; ordem de entrada, nunca completion order.

Batch report interno é o relatório sanitizado1/2/3 do alvo, não stdout/stderr/raw
error; unstarted tem exitCode/report null. Findings globais batch usam só targetIndex;
índices table/case ficam no report local. Em erro anterior à fase, coleções vazias
e mode conforme argv; nenhum detalhe falsamente completed. Summary é texto fixo por
status; stdout JSON único+LF, stderr só status/códigos sanitizados. Sem nomes/path,
DSN, ENV, SQL, valores ou arbitrary error serializados; texto aplica mesma privacidade.

Exits0–5 conservam significado;6=`partial`. Single read-only nunca6. Em init,
mutação parcial prevalece sobre cancelamento/falha; se par completo+cleanup completo,
cancelamento observado antes de reportar é5 com estados escritos explícitos.
Single conectado: cleanup/broken/deadline3 > cancel5 > finding1 > unsupported/
inconclusive4 > conformant0; preservar checks anteriores e limitações, nunca falso0.
Batch: entrada inválida2 antes de executar; cleanup falho3 > cancel5 > subset
concluído e demais interrompidos/não iniciados por deadline6 > deadline sem nenhum
concluído3 > todos concluídos com3 >1 >4 >0. Completed com resultados diferentes
não é6. Em batch interrompido, findings1 já observados permanecem nos resultados;
6/5 não significa ausência de findings. Publicação de arquivo não ocorre em batch.

## 7. File List prospectiva e plano de validação

CLI-only: alterar `argv.ts,index.ts,output.ts,doctor.ts,catalog.ts` em
`packages/tenancy/src/cli/`; adicionar módulos privados `artifacts.ts`,
`artifact-files.ts`, `probe.ts`, `batch.ts`, `indexes.ts`, `session.ts` se necessários.
`main.ts` só precisa aceitar o resultado/exit6, sem novo bootstrap. Evitar módulos
genéricos/plugin registry; `inspectCatalog` e sessão são seams internos reutilizados.
Nenhum código/export novo em root/drizzle/nest, nenhuma dependência/config base.
Manter imports `.js`, ESM e declarações compatíveis com scripts existentes.

Testes: novos `packages/tenancy/tests/cli-x01.test.ts`, `cli-x01.integration.ts`,
fixtures JSON/SQL sob `tests/fixtures/`; usar `PostgresFixture`, `localDocker`,
`signalScope`, `executeRlsFixture`/`executeContextFixture`. Se faltar cenário,
adicionar **case fechado privado** aos supports existentes, nunca função pública
que receba SQL/DSN/callback arbitrário. Role runtime própria restrita sem SET ROLE;
admin/seeds/DDL só no harness owned descartável. Reusar runners009 atuais
`run-tests.mjs`, `run-consumer.mjs`, `run-example.mjs` e copier de fixtures existente;
mudanças mínimas apenas para discover/import/copiar novo entrypoint/casos instalados.
Não recapturar hashes antigos ou alterar manifests de pacote por conveniência.

| Camada | Positivos e negativos obrigatórios / oráculo |
| --- | --- |
| Units/argv/JSON | Flags exatas/help JSON/text; doubles/escaped duplicate/unknown/limits; V1/V2 snapshots idênticos; input ruim zero fs mutation/env lookup/connect; canonical UUID A=B e TEXT case distinto. |
| Renderer/check | Golden próprio V1/V2, quoted/63bytes/collision; custom/allOf4→4; shared sem DDL; SQL determinístico; hash adulterado junto com SQL→1; manifesto de outra intenção/extra/trailer/missing/CRLF não vira0. |
| FS real | Preview snapshot sem writes; conflito em qualquer destino recusa par; overwrite consciente; input=output/hardlink/FIFO/symlink/ancestor; falha antes/entre publicações e close/cleanup;6 honesto, sem apagar arquivos do usuário. |
| PG18.6 real | A/B distintos com **mesma contagem** e conteúdo oposto; duplicatas; missing antes/depois; preexisting GUC; setters/ACK/rollback falhos via seams de teste; unknown/custom/extra-policy não executa função nem leitura; readonly/role efetiva conferidos. |
| Batch/indexes | Limite concurrency/ordem e deadline/cancel após auth; cleanup/socket/end observado; matriz precedências; valid/invalid/INCLUDE/leading/partial/expression/método; ausência de índice só advisory. |
| Bin instalado | Novo tgz único/digest corrente nos runners existentes: init→check, tamper, probe positivo/unknown, indexes e batch mixed/cancel; reexecutar V1/V2 antigos. Sem npx remoto, sem CLI homônimo, sem log de secrets. |

QA independente executa gates uma vez após freeze de código: lint, typecheck nativo,
test/build e lanes necessárias. Preservar quatro TS2420/native1, emissão condicionada
native2 e todos os negativos; compilação pg-only isolada deve native0. Sem alegar
TSC strict PASS do pacote. Exercitar cada novo contrato anunciado no bin instalado;
test doubles não provam isolamento PG nem cancelamento conectado.
Cleanup obrigatório na mesma execução: fechar filhos/clients/listeners/timers,
containers e diretórios próprios; conferir ausência pelos IDs owned. Fixture de
função hostil usa contador/trace privado de harness sem executar a função na CLI;
nenhum novo supervisor/relatório genérico de source ou replay para corrigir parser.

## 8. Documentação consultada e critério de parada

Grounded-docs,06/11/2026; APIs usadas compatíveis com fontes atuais e pins declarados:
- Node26.13.0: https://nodejs.org/docs/v26.13.0/api/fs.html — open/NOFOLLOW/EXCL,
  lstat/stat, link, rename, mkdtemp, FileHandle.sync/close e limites por plataforma.
- https://nodejs.org/docs/v26.13.0/api/globals.html — AbortSignal/events/any/timeout;
  não constitui suporte a signal na query pg. https://nodejs.org/docs/v26.13.0/api/test.html
  — node:test/mocks/hooks; manter o runner instalado existente.
- pg8.23.1: https://node-postgres.com/apis/client — connect/query/end/error,
  timeouts e defaults ENV; documentação sem pin, conferida com
  https://raw.githubusercontent.com/brianc/node-postgres/pg%408.23.1/packages/pg/lib/client.js .
  Sem usar activeQuery, queue, connection privada ou API nova presumida.
- PostgreSQL18, runtime-alvo18.6: https://www.postgresql.org/docs/18/ddl-rowsecurity.html ,
  https://www.postgresql.org/docs/18/sql-set-transaction.html e
  https://www.postgresql.org/docs/18/functions-admin.html#FUNCTIONS-ADMIN-SET —
  policy executada em SELECT, READ ONLY não é sandbox e set_config LOCAL.
- https://www.postgresql.org/docs/18/catalog-pg-index.html e
  https://www.postgresql.org/docs/18/catalog-pg-depend.html — fatos de catálogo;
  https://www.postgresql.org/docs/18/sql-lock.html — ACCESS SHARE e limites;
  `sql-createpolicy.html`, `sql-grant.html`, `sql-savepoint.html`, `sql-rollback-to.html`,
  `catalog-pg-am.html`, `catalog-pg-opclass.html`, `catalog-pg-attribute.html`
  no mesmo prefixo18 consultados para SQL fechado/lifecycle.

Busca indexada Node retornou versões16–20; URLs exatas26.13.0 foram lidas para
resolver o mismatch. Docs PostgreSQL18 não são teste em18.6; tag/source pg não é
validação runtime. Drizzle/Nest não recebem contratos novos aqui. Riscos residuais:
FS concorrente, admin/DDL concorrente, oráculo stale e resposta TEXT grande;
limites explícitos acima, sem segurança/performance universal prometida.
Parar nesta autoria após estes dois documentos: sem story/ledger/code/gates/DB,
sem QA autoral ou publicação. Memória consultada: **sim**, guard013/014 e contexto
experimental reaproveitados; handoffs de outras frentes apenas listados.
