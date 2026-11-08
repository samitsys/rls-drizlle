# Implementação019 — produto CLI X01

Data: **06/11/2026**. Entrega Dev **product-only**, aguardando reunião das frentes
de testes e QA independente. Não é PASS, aprovação dos ACs, validação PostgreSQL,
artefato instalado ou anúncio de suporte. ADR0012 e desenho019 permanecem intactos.

## Escopo e ownership

Implementação no WT `/Users/satanare/.local/share/opencode/worktree/a98b0a/x01-cli`.
Mesmo pacote/bin: `@rls-drizzle/tenancy-internal` / `tenancy-internal`.
Nenhuma alteração em runtime/root/drizzle/nest,018, ADR0011, manifests, pins,
lockfiles, configs rigorosas, website, parent ou recursos externos.

Esta sessão escreveu somente os paths CLI autorizados e esta documentação/evidência.
`main.ts` não precisou mudar: já propaga `CliOutput.exitCode` para `process.exitCode`.
Não há novo export de pacote, flag de fault, import executável de configuração,
driver injetável ou descoberta de ENV/DSN.

O checkpoint intermediário preservou `argv.ts`/`output.ts` WIP. Após o pedido humano
de ampliar paralelismo, o coordenador redistribuiu units/FS, PG e instalado.
Esta mesma sessão foi retomada para produto; não leu nem alterou o WIP dessas três
frentes. Ajuste registrado como **redispatch por solicitação nova do usuário**, não
finding de produto ou falha do prompt original. Não houve replay de testes/código.

No fan-in posterior, o coordenador liberou leitura dos **finais** Unit/FS e fixou
os bytes dos dois goldens independentes. Foram lidos sem alterações; adotados o
header aprovado e sua formatação SQL. Hashes informados/conferidos desses oráculos:
V1 `9c4e1df8dc24a094463525be37682e002f8656072788692a4a9b54315de92803`;
V2 `f417eaae6f5c0b84ea172bbd907c633ed8f330a2aca09b5a49b314763c98b2a6`.
Isso é integração estática de entrega nova, não captura de output do produto,
autoaprovação dos goldens, execução de testes ou revisão de WIP.

## Comandos implementados

```text
init --inventory PATH --out-dir DIR [--dry-run] [--overwrite] [--json]
check --inventory PATH --artifacts-dir DIR [--json]
probe --inventory PATH --probe-plan PATH --connection-env NAME [--json]
indexes --inventory PATH --connection-env NAME [--json]
batch --batch PATH [--json]
```

Help global aditivo; help específico antigo preservado. Parser legado separado.
Novos comandos recebem schema3, inclusive erro de argv; inventory/doctor conservam
schemas1/2. `partial` não foi acrescentado ao `CliStatus` legado. O bin não aplica
SQL, cria tabelas/roles/índices, provisiona dados, autentica principals ou faz SET ROLE.

### Init/check

- `artifacts.ts`: renderer fonte distinto dos templates de deparse; subset V1
  literal observado e V2 eq-text/eq-uuid/memberOf-uuid/allOf2–3 espelhado, com os
  slots já suportados. Shared-only/empty4, custom/allOf4/slot desconhecido4.
- Objetos JSON: chaves ordenadas por code unit, indent2 e LF final; arrays mantêm
  ordem. Nomes quoted separadamente de literais GUC. Policy name usa24 hex do SHA256
  desses bytes canônicos de `[schema,name]`; colisão recusa antes de escrever.
- Header SQL fixo: `-- X01 security scaffold; review before external application.`
  Seguem BEGIN, SET LOCAL search_path/standard_conforming_strings, grants USAGE,
  NOT NULL solicitado, ENABLE/FORCE solicitado, policy ALL permissive espelhada,
  grants CRUD e COMMIT. Nenhum DDL/grant para shared; nenhuma criação/default/seed.
- O par fixo é `rls.sql` e `rls.manifest.json`. Manifesto contém inventário completo,
  hashes canônicos, defaults none e grants protected-crud; sem timestamp/paths reais.
- `check` exige intenção externa, valida o manifesto e compara bytes regenerados
  **de ambos**. SQL adulterado com hash atualizado não ganha conformidade. Não há
  parser SQL, normalização de CRLF, aceitação de trailer ou equivalência semântica.
- SQL é comparado como bytes, inclusive UTF-8 inválido; manifesto/input JSON usam
  decoder UTF-8 fatal. Perfil desconhecido bem formado4; mismatch/missing1;
  JSON inválido2; falha de IO/close3.

### Filesystem

`artifact-files.ts` usa lstat em todos os ancestrais, O_NOFOLLOW/O_NONBLOCK em reads,
arquivos regulares, limites e closes explícitos. ProbePlan exige nlink1 e nenhum
bit group/other em POSIX. Plataformas sem flags efetivas recebem unsupported4.
Destinos hardlinked, symlinks, especiais ou coincidentes com path/inode de input
são recusados. DIR deve preexistir; preview não mkdir/chmod/stage/escreve.

Default recusa o par se qualquer destino existir. Overwrite explícito aceita só
regulares revalidados; conteúdo idêntico permanece unchanged. Staging privado0700,
arquivos0600/EXCL/NOFOLLOW, write+sync+close antes da promoção. SQL primeiro e
manifesto depois: link sem overwrite; rename consentido após recheck no overwrite.
Cleanup remove somente os nomes staging criados nesta operação e seu diretório.
Saída já publicada nunca é removida para simular rollback.

Sem publicação: erro3/cancel5; publicação incompleta ou cleanup falho pós-publicação6.
Par completo+cleanup completo seguido de cancelamento5 preserva estados written.
Não há atomicidade multi-arquivo, CAS/openat portável, garantia de power-loss ou
proteção contra troca hostil concorrente dos ancestrais. Paths com ancestrais que
são aliases symlink do SO também são recusados; sandboxes devem usar path físico.

### Sessão, probe e índices

`session.ts` cria Client/socket próprios, import pg dinâmico, credenciais explícitas
derivadas do parser URI restrito legado e sem PG*/.pgpass/.env. Budgets preservados:
connect5s, statement5s, lock2s, idle-in-transaction5s, query6s, target15s, cleanup2s.
Interrupção destrói socket próprio, chama end uma vez e observa close/end/promessas
pendentes. AbortSignal não é passado como suposta API de query pg.

BEGIN REPEATABLE READ READ ONLY e SET search_path têm ACK; catálogo confere readonly,
isolation, search_path, role efetiva/login, ownership/memberships/grants e identidade
contextual **completa inclusive V1 ativo**, antes de autorizar leitura. O seam
`inspectCatalog(..., fullContextIdentity=false)` preserva o doctor antigo por padrão.
Policies continuam no gate pré-deparse existente, sem ampliar reconhecimento.

Antes do SELECT protegido: elegibilidade de relação permanente/base/heap builtin,
sem herança/partição, sem colunas generated/custom/domain ou collation custom; todos
os índices potencialmente alcançáveis são inspecionados por catálogo. Partial,
expression, AM/opclass/family/funções/operator implementations custom bloqueiam
probe. Não há deparse de índice nem execução de seus handlers. LOCK TABLE ONLY
ACCESS SHARE e recheck de catálogo/identidade física antecedem o primeiro read do caso.

ProbePlan é JSON fechado com1–16 casos, contextos exatamente conforme bindings,
UUID lowercase e arrays UUID tratados como conjuntos para A≠B. Oracle exige tuplas
não vazias e disjuntas; insuficiente4 sem conectar. Projeção fixa é tenant V1 ou
bindings na ordem USING V2. Expected preserva multiplicidade, aridade e TEXT exato.

Preflight verifica **todas** as GUCs declaradas: só NULL/'' significam ausência;
não há RESET para sanitizar preexisting. Por caso: missing, SAVEPOINT, setters LOCAL
parametrizados com ACK exato, A, ROLLBACK TO+ausência, B, ROLLBACK TO+ausência,
missing-after, RELEASE; finally faz root ROLLBACK. Falha de setup/ACK/SQL encerra
casos seguintes. Queries são SELECT de colunas quoted, FROM ONLY e LIMIT101, sem
WHERE de tenant, joins ou expressões do plano. Tuplas ficam somente em RAM.

Multiconjuntos exatos A/B distinguem conteúdo com a mesma contagem e duplicatas.
Linha em missing ou tupla do lado oposto1; divergência restante/101 linhas/valor
fora do limite4. Findings observados antes de erro posterior são preservados.
Negativo de SELECT não é prova de isolamento. Contexto/oracle/rows/params/SQL/erros
nested e hashes desses valores nunca são projetados nos relatórios.

Indexes usa a sessão/gates mas lê apenas metadata. Consulta4097 para detectar
excesso do limite4096; excesso4 sem recomendação. Ordinal segue index OID ordenado,
sem expor nomes/OIDs. Candidato exige btree builtin live/valid/ready, sem partial/
expression e primeira key da coluna; INCLUDE não é leading. Ausência só produz
REVIEW_LEADING_INDEX, não muda RLS, não emite SQL ou promete ganho de performance.

### Batch/relatórios

JSON fechado:1–16 targets, concurrency1–4, deadline1000–120000ms. Paths relativos
ao arquivo batch; até16MiB de documentos referenciados. Todos os documentos são
validados antes dos lookups ENV; todas as URIs são validadas antes da primeira
conexão. Um inválido gera2 global com targets vazios. Sem recursão/descoberta/alias.

Fila FIFO, sessões separadas, queries seriais por client, sem fail-fast de um alvo.
Deadline inicia depois da validação. Cancel/deadline interrompem ativos, param fila,
aguardam cleanup e preservam reports individuais; não iniciados têm exit/report null.
Doctor recebe observação privada de cleanup, sem mudar seus bytes de relatório.

Precedência batch: cleanup falho3 > cancel5 > subset concluído em deadline6 >
deadline sem concluído3 > todos concluídos com3 >1 >4 >0. Misto completo não é6.
Exits6 apenas no subset batch interrompido ou publicação init parcial delimitados.
Schema3 projeta somente códigos, índices, states e observações booleanas fechadas;
reports internos passam novamente pela projeção, não são stdout bruto de processo.
JSON é único+LF; texto inclui detalhes sanitizados; stderr só status/códigos.

## Contratos privados disponíveis às frentes de teste

Interface externa estável: `runCli(argv: readonly string[], signal?: AbortSignal):
Promise<CliOutput>`, `parseCliArgv`, helpers/tipos output do checkpoint. Testes
black-box devem usar essa interface e oráculos independentes do renderer.

Exports entre módulos internos, **não exports novos do pacote**:

| Módulo | Contrato interno |
| --- | --- |
| artifacts | `canonicalJson`, `strictJson`, `renderArtifacts(inventory): ArtifactPlan`, `tableBindings`, `runInit`, `runCheck`; renderer não deve gerar o oracle de teste |
| artifact-files | `readLocalDocument`, `readArtifact`, `inspectAncestors`, `publishArtifacts`; IO usa `node:fs/promises`, sem callback/ENV de fault |
| probe | `parseProbePlan(source, inventory): ProbePlan`, `runProbe(inventory, plan, uri, json, signal?)`; plano contém `sufficient` privado, nunca é report |
| indexes | `readIndexCatalog`, `activeReadEligible`, `runIndexes` |
| batch | `prepareBatch(path, signal?): Promise<PreparedBatch>`, `runBatch(batch, json, signal?)` |
| session | `readOnlySession<T>(inventory, uri, signal, work): Promise<SessionResult<T>>`; `ReadOnlySession` possui client próprio, guard/operation/metadata/ack/inspect; `work` é somente seam interno de composição, nunca configuração do operador ou client injetável |
| doctor | `connectionTarget`, `inspectCatalog(..., fullContextIdentity=false)`; `runDoctor(..., signal?, lifecycle?: DoctorLifecycle)` com `DoctorLifecycle {cleanupFailed:boolean}` é somente observação de lifecycle para precedência batch |

Não foi introduzido fault seam adicional público. Faults FS podem interceptar APIs
Node; casos PG/instalados e counter/trace privados pertencem aos owners dos testes.
Todos os módulos usam imports `.js`; descoberta/emissão existente cobre fontes novas.

## Proveniência e validação pendente

Documentação reutilizada do desenho019 §8: Node26.13.0 fs/AbortSignal/node:test,
pg8.23.1 Client+source e PostgreSQL18/runtime-alvo18.6 RLS/READ ONLY/GUC/catalog/lock/
opclass. Complemento grounded-docs nesta autoria para os metadados de suporte:

- https://www.postgresql.org/docs/18/catalog-pg-amproc.html
- https://www.postgresql.org/docs/18/catalog-pg-amop.html
- https://raw.githubusercontent.com/postgres/postgres/REL_18_6/src/include/catalog/pg_am.dat
- https://raw.githubusercontent.com/postgres/postgres/REL_18_6/src/include/catalog/pg_proc.dat

As fontes confirmaram relações family→proc/operator e heap2/handler3,
btree403/handler330. Consulta/source não substitui teste nem adiciona suporte a
outro build. Nenhum novo contrato Drizzle/Nest; pins e ADR0010 preservados:
native1/exatos quatro TS2420, emissão condicionada/native2, negativos e G4 sem waiver.

**Nenhum gate/compiler/teste/produto/PG/Docker/consumidor foi executado pelo Dev.**
Nenhum recurso de teste foi criado; não há recurso desta autoria a limpar.
Falhas próprias de localização: leituras iniciais de core-config.yaml e json.ts
inexistentes; não são findings ou justificativa para replay.

QA após finais das quatro frentes e freeze agregado: lint, typecheck nativo, test,
build; lane privada cli-x01, regressão test:doctor e lanes test:consumer/test:example
com o mesmo novo tgz/digest. Os owners de testes devem fornecer invocações exatas
do wiring que autoraram; esta sessão não o leu nem executou.

Limites aceitos continuam explícitos: FS confiável sem writer concorrente,
nenhum administrador/DDL concorrente, oracle stale leva4, LIMIT101 não limita
bytes TEXT recebidos pelo driver, budgets cooperativos não são SLA DNS/OS,
READ ONLY não é sandbox, sem prova de auth/membership ou isolamento de writes.
Há implementação de todos os caminhos de produto; **correção, instalação,
isolamento e teardown permanecem não comprovados até QA**. Sem autoaprovação.

Memória consultada: **sim** — briefing, handoffs apenas listados e query CLI013/014;
reaproveitados guard pré-deparse, baseline015–017 e limites ADR0010. Handoffs de
outras frentes não reivindicados. Evidência e hashes próprios em
`docs/implementation/evidence/019-cli-expansion-x01.json`; fan-in completo é do coordenador.
