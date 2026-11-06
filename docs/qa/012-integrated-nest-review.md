# 012 — HTTP real e consolidação independente QA-C012+013

**HTTP_SCOPED_26_CASES_VALIDATED — PASS_SCOPED_QA_C.** A primeira execução HTTP
original concluiu seus26 cenários e assertions de segurança/cleanup, exit0.
Consolidada com instalação/tipos/DI atuais e CLI013 por hashes. **Sem finding novo.**
Não é G3 PASS, G5, pacote instalado, compatibilidade geral, paridade integral ou
autenticação de produção. Status/fechamento continuam exclusivos do coordenador.

## Admissão e execução única

Input QA de gates/DI: `012-integrated-gate-fixes-review.json`, SHA-256
`a7e4430f93a9907f1e254fd27273559cc95b659663f4ce739f990a8f4be3864f`:
lint0,530/530 incluindo29 Nest/cleanup, native1/exatas7/zero novos; dois findings
resolvidos. Nenhum desses gates foi repetido aqui. QA c899 anterior permanece
histórico NONPASS; não se adotou seu receipt revogado.

Freeze atual conferido antes/depois com o coletor validado: **74 inputs/9810
entradas físicas**, combinado
`2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4`.
Sources `f2129a71…d5ce03`; deps `fccf2a3c…cbf4ab3`. Nenhum input/output foi alterado.

Instrumento I/O apenas no TMP importa os **originais** `leaseAsync`,
`verifyReceipt`, `fixedPaths` e `superviseRuntime`. Supervisor não copiado nem
modificado; revoker privado tem corpo exatamente igual ao runner congelado.
Sinais instalados antes da lease/spawn; lease mantida até groupEmpty.
`verifyReceipt` original validou antes e depois; sua confirmação interna de
`tsc --version` é identidade, **não checker, emissão, preparo ou gate novo**.

Comando original efetivamente supervisionado:

```text
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node /Users/satanare/dev/rls-drizzle/packages/tenancy/.test-dist/tests/nest-http.integration.js --012-http-runtime-authorized
cwd: /Users/satanare/dev/rls-drizzle/packages/tenancy
```

| Observação | Resultado |
| --- | --- |
| Instrumento I/O, PID/PGID17158 | UTC05/11/2026 17:26:54.325 →17:27:13.687; exit0, awaited |
| Runtime original, PID/PGID17225 | exit0, groupEmpty:true, sem signal/timeout/escalation/spawnError |
| stdout / stderr herdados do HTTP | **0 bytes /0 bytes**, ambos SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| Supervisor | Default original300000ms; containment, não oracle causal |
| Final main | records.length26; todos owners closed/endCalls1; result.ok; host.poolEnded; containerAbsent/networkAbsent; scope não abortado |

**Não houve26 eventos PASS no stdout.** Cada PASS é derivado da fonte congelada:
`scenario()` só acrescenta o record depois de work, cleanup da aplicação e oracle
admin independente; `main()` só retorna0 após26 records e todos os asserts finais.
JSON conserva essa distinção e os26 IDs expandidos. Não inventados resultados
individuais publicados, valores de backendPID, portas HTTP ou metadata privada.

## Matriz HTTP observada por execução completa

Todos os grupos abaixo concluídos com as assertions originais;26 cenários totais.
Fonte HTTP SHA-256 `44ff9585f30e145b45ed53c75257462e925ce99bde3e4068c70c057abdc399f0`.

| IDs / quantidade | Oracle que terminou sem falha |
| --- | --- |
| `HTTP-01.order-and-canonical-A-B` /1 | Barreira no authorizer: acquire/work0 antes de autorizar; ordem auth→authorize→acquire→work, canonização alpha→A e A/B não vazios. |
| `AUTH-01/04.{missing,malformed,forged,expired}-credential` /4 |401, sem authorizer/acquire/work. |
| `AUTH-04.membership-spoofing` /1 | Principal A alegando B recusado403, sem acquire/work. |
| `AUTH-04.{missing,empty,duplicate,comma}-tenant-header` /4 |400 antes de authorizer/acquire/work. |
| `AUTH-04.host-and-path-not-authority` e `HTTP-02.public-route-no-bypass` /2 | Host/path não autorizam; rota pública não abre bypass; nenhum SQL protegido. |
| `HTTP-01.write-own-and-erase` /1 | Write tenant-aware real, B inalterado, erase restaura A; oracle independente após teardown. |
| `HTTP-02.{cross,rollback,sql-error,reject}-redacted-rollback` /4 | Falhas reais/esperadas, resposta500 fixa, SQLSTATE42501/22012 nos casos correspondentes, rollback e A/B íntegros depois. |
| `AUTH-02.{throw,aggregate}-redaction` /2 | Erros opacos do authorizer/CANARY não vazam;500 sem acquire/work. |
| `CTX-01/TX-03.sequential-A-B-A-real-reuse` /1 | Mesmo backendPID afirmado nas três unidades, dados/contexto corretos. Valores PID não publicados. |
| `CTX-01/HTTP-02.concurrent-A-B-barriers` e `failure-A-while-B-active` /2 | Duas transações reais simultâneas por barreiras, PIDs distintos, falha A não corrompe B; sem sleep como evidência. |
| `DI-02/CTX-01.two-HTTP-contexts-independent` /1 | DBs/principals distintos, tenant/contexto de peer preservados, fechar A não fecha B, identidade A recusada em B antes de acquire. |
| `CTX-02.closed-descendant-refuses-new-transaction` /1 | `TENANT_SCOPE_CLOSED`, nenhum acquire/work novo. |
| `HTTP-02.client-abort-does-not-cancel-started-SQL-unit` /1 | NOTICE real precede abort HTTP; unidade continua ativa, drain aguarda57014 de statement timeout; B continua íntegro. |
| `HTTP-02.close-gate-no-revocation-of-started-work` /1 | Hooks de destroy observados, novas chamadas recusadas, trabalho já iniciado não revogado;57014 aguardado e listener realmente fechado. |

AuthGuard é da aplicação de teste, com credenciais opacas controladas e membership;
header é alegação, não identidade autenticada. Nest/Express abre loopback/porta
efêmera; executor e SQL reais, sem DB/Pool/client/authorizer fake como prova E2E.
Abort HTTP **não** é cancelamento SQL nem nova API AbortSignal da biblioteca.
Query views/aliases não são sandbox; nenhuma alteração nas garantias de COMMIT011.

## PostgreSQL, privacidade e recursos

Fixture010/004 original, `postgres:18.6-alpine`, image pin
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Preflight obrigatório valida Docker Desktop/Linux, image/config/mount/network/
loopback e versão PostgreSQL18.6; build/version strings completos não são publicados
por esse entrypoint. Não foram inventados a partir da tag.

Role efetiva `fixture_app` validada pelo helper010: login real/TCP, sem superuser,
BYPASSRLS, membership, ownership, createdb/createrole/replication, CREATE/TEMP; grants
fechados e tabelas com RLS/FORCE. Controle original verifica role antes da matriz.
Todos os26 cenários terminam com oracleRls independente do dataset/catálogo.
Não houve query administrativa externa, DB alheio ou alteração dos helpers.

Responses têm boundary fixo e canários internos; sucesso confirma seus asserts.
Streams externos vazios, sem canário/DSN. Nenhum SQL/admin argv/input, row value,
credencial ou error unknown/stack foi registrado pelo instrumento.

Cada app aguarda requests/transaction settlement, fecha listener por evento público,
confirma address:null/listening:false e só o owner encerra Pool uma vez, aguardando
remove/client/leases0. Guard impede remover Docker com app/Pool pendente. O controle
010 também aguarda Pool/sockets antes do cleanup004, que verifica ownership privado.

Observer **read-only metadata**, owner-label e ações create/destroy/connect/
disconnect, sem wrappers Docker ou hooks. PID/PGID17157, encerrado com SIGTERM e
await, exit143 esperado; stderr vazio. Observou apenas create/destroy do container
`e1add7b7c3eaff38ee571dda758e2f8bbda23d85128f219138dfeadad76f5d74`.
Consulta final `container ls` por **esse ID**: exit0/output vazio, ausência confirmada.

**Limites de observabilidade:** filtro/tempo do único runtime correlacionam, não
autenticam criptograficamente o criador. Nenhum ownership foi adotado e nenhum
cleanup externo foi feito. Rede não publicou evento/ID nesse observer; sua ausência
é comprovada pelos asserts originais de cleanup/main, não por uma consulta externa
inventada. BackendPIDs/portas e traces per-case internos não foram exportados; não
houve rerun para obtê-los nem varredura de outros recursos/portas.

## Consolidação QA-C — AC1–6 da012 e recorte013

| AC012 | Evidência vinculada / conclusão | Limite mantido |
| --- | --- | --- |
|1 — instalação/optional entrypoint | FINAL `fe97d4fc…fcba5e`: única instalação normal engine-strict0/104 additions; pins/lock/registry/SRI. QA `a7e4430f…e3864f` confirmou delta mínimo, root independente, peers opcionais e fixture corrigida. **PASS_SCOPED**. | Não prova pacote core-only/Nest instalado externo;014/G5. |
|2 — DI real/tipos | QA a7e,29/29, sync/async/barreira/tuple/seletores, factory real/token/identity; positivos e negativos no checker atual. HTTP atual usa o mesmo executor. **PASS_SCOPED**. | Symbols não reificam generics nem garantem binding nominal; useClass/useExisting fora. |
|3 — instâncias/lifetime | DI a7e dup12/dedup/context/close + HTTP atual two-contexts/peer/descendant/close. **PASS_SCOPED**. | Duas cópias físicas/lazy/mutação interna fora do boundary; request scope sem binding recusado. |
|4 — HTTP/PG/auth |26 cenários atuais, role/policies reais, ordem/canonização/dados/negativos descritos acima. **PASS_SCOPED**. | Credenciais DEMO controladas não certificam IdP/auth de produção. |
|5 — erro/concorrência/abort/privacy | Casos rollback/42501/22012/57014, barreiras, reuso, contexts e canários; cleanup aguardado. **PASS_SCOPED**. | Sem promessa de cancelamento SQL por abort HTTP, sandbox ou recuperação universal de crash. |
|6 — evidência/tipos/cleanup/QA-C | G3 exatas7/native1 por a7e, emissão009 admitida/receipt validado, runtime0, cleanup original e externo delimitado. Composição012+013 abaixo. **PASS_SCOPED_QA_C**. | Não TSC PASS; G5 build/pack/consumer strict zero sem waiver continua não aprovado. |

CLI013 FINAL: `docs/qa/evidence/013-cli-final-review.json`, SHA-256
`7de9627f3d950a5ea3f00c0f582c0a718a8b3b67ecd00ed6ec937f2021ccbd7c`,
**PASS_SCOPED** de CLI-fonte mínimo/G6 mínimo. Nove sources de produção CLI
conferidos contra FINAL013 e freeze atual; inalterados, assim como testes/helpers.
Dos26 hashes013, só manifest do pacote/lock diferem: delta Nest autorizado e já
validado fe97/a7e, não mudança de código CLI. Nenhuma execução CLI/doctor repetida.
Bin/exports do **mesmo pacote instalado** continuam014; não presumidos existentes.

011 QA-B `69888c85…fd72a4`, full14 `0f400f31…f428299`, reutilizado por hashes,
sem SQL21/handoff2/native10/signals4. Reviews55b75 e correções459e preservados.
Não é aprovação de opcionais013 não testados, TLS ou certificação RLS geral.

## Receipt preservado e cleanup da execução

Mesmo root `/Users/satanare/dev/rls-drizzle/packages/tenancy`, dev16777233/
inode108840661. Receipt dev16777233/inode109831213, token
**`bc1cf696-8e51-4074-bced-4549bec650e6`**, SHA-256
`cdc83990a9b98ef498a55edfeb7782c525a4a9f51ae975121abe2455e9fe60e7`,
iguais antes/depois. Inputs9880 digest `ea9b86cf…55c430`; outputs49 digest
`c294282a…4f9b95`; checked-last `b8f03afd…2fd92c`. JSON conserva valores completos,
inventários e identities. **Não houve revoke, reescrita, transporte ou nova preparação.**

`.test-dist/`, receipt e checked-last originais permanecem intencionalmente no root,
verificáveis pelo executor seguinte; lease/staging ausentes. `dist/` antigo intacto
e não consumido. Ambiente allowlist, HOME/TMP/npm configs próprios, sem `.env`,
PG*/DATABASE_URL/NODE_OPTIONS/tokens herdados. Socket Docker foi validado pelo home
do usuário do OS, não HOME de ambiente; config do observer vazia própria.

Grupos17158/17157/17225 ausentes depois de wait. Runtime TMP vazio: nenhum
`rls004-*` residual. Instrumento/config/raw/metadata arquivados antes de remover
somente `QA012-integrated-http-i163yr56`, por dev/inode exatos; ausência confirmada
na mesma execução. **Zero resíduos temporários owned**; ausência do container por
ID e da rede por oracle original, sem prune/rm externo/kill compartilhado.

Execuções: leitores de schema/hash/protocolo para admissão; **uma HTTP original**
para prova pendente, com observer I/O read-only; uma consulta de ausência por ID;
leitura/consolidação de RAW/013; selagem final read-only. Nenhuma repetição de gate,
runtime, probe ou SQL011; nenhuma falha própria nova, autofix, retry ou subagente.

Coordenador pode incorporar **PASS_SCOPED_QA_C** e decidir fechamento012.
Esta frente encerra aqui, sem alterar lifecycle ou iniciar014/publicação.

Evidência autocontida: [`evidence/012-integrated-nest-review.json`](evidence/012-integrated-nest-review.json).

Memória consultada: **sim** — contexto do coordenador e FINALs a7e/fe97/459e/
55b75/69888/013 reaproveitados; nenhum handoff alheio consumido ou reinvestigação vendor.
