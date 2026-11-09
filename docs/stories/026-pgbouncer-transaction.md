# Story026 — X02-03: PgBouncer transaction

## Status, objetivo e autoridade

**Ready. Readiness de proveniência/entrypoint/UID-GID fechada; runtime ainda BLOCKED
por preflight/falhas/cleanup a implementar.**

Draft → Ready — coordenador, 09/11/2026: ownership024 liberado (story024/X02-04
Done, QA R15 PASS pleno, mergeada em main `3fb2883`). Mesmos quatro sub-itens de
readiness fechados documentados em Story025 e
[`docs/planning/pgbouncer-source-selection.json`](../planning/pgbouncer-source-selection.json)
(proveniência por correlação de commit `f0b69975ff`, aceita explicitamente pelo
usuário em 09/11/2026 — não é atestação assinada/SBOM; comportamento do
`entrypoint.sh`; UID/GID 70/70 do usuário `postgres`, rastreado até
`postgresql-common.pre-install` do Alpine3.24; implicação de permissões 0600/0700
para credenciais montadas). Aplicam-se igualmente aqui por compartilharem a
mesma imagem/fixture.

**Isto NÃO é GO para runtime.** Implementação real de preflight/falhas/cleanup
(código) e aprovação formal da etapa após essa implementação continuam abertas.
Ready libera o Dev **integrador único** (ver allowlist/DAG abaixo) para escrever
somente os arquivos fechados desta story e de025; não libera runtime/pull/SQL/
Docker sem o preflight codificado e nova aprovação explícita do coordenador/
usuário para execução real.

**Draft (histórico) — PO GO_CONDITIONAL documental; runtime BLOCKED por preflight de imagem.**
ID026 reconferido livre. Nenhum AC de produto concluído ou suporte/QA presumido.
Como mantenedor, quero provar transações tenant-aware pg/Drizzle através de
PgBouncer transaction, incluindo churn causal e prepared protocol-level/LRU,
para garantir vínculo BEGIN/LOCAL/work no mesmo backend sem alterar core/executor.

Worktree exclusiva `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
X02 em etapas já autorizado; pré-condições administrativas locais owned não
exigem pedir autorização humana redundante. Nesta preparação só se escrevem
stories025/026 novas: sem runtime/pull/npm/install/compilers/gates/SQL/recursos ou
subagentes. Snapshot024 QA2/34 inputs intocado; sem main/Symphony. Coordenador é
único escritor ledger/status/seleção de fontes; sequência futura
`Draft → Ready → InProgress → Review → Done`, nenhuma Ready unilateral.

## Fontes, dependências e preflight bloqueante

AGENTS local, ADR0016 e desenho025–026 lidos integralmente; hashes reconferidos:

| Fonte | SHA256 |
| --- | --- |
| `docs/decisions/0016-pgbouncer-validation.md` | `1584289d2fa541a9cd512f50f1cd094ad57ba91d1b3addd4371786f71b74e5ba` |
| `docs/implementation/025-026-pgbouncer-design.md` | `459dae4723a6576133893e06febe23b0e150fcc3d4ac2d8f134f5e2e99826f76` |

Fonte funcional: desenho §§1–7, coluna transaction e scheduling§4. Seleção
`docs/planning/pgbouncer-source-selection.json` somente leitura. Depende023/X02-01
Done pg source24/T01; isso não prova pooler. 025 não precisa encerrar para026:
ambas compartilham fixture/QA, mas resultados são independentes. 024 ainda QA2,
não aprovada: variantes postgres.js **CONDITIONAL/NOT_MEASURED** dependem04 aprovada
e prova transaction própria; não bloqueiam planejamento/lane pg nem herdam claims.
Core022/21 fontes frozen, pg executor, patches020/022 e pins Node26.13.0,
pg8.23.1, Drizzle1.0.0-rc.5, TypeScript7.0.2/flags rigorosos preservados.

Candidata PgBouncer1.26.1, third-party **não oficial**
`edoburu/pgbouncer:v1.26.1-p0`, index
`sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624`,
linux/arm64 manifest
`sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`.
PG existente `postgres:18.6-alpine`, image/config ID
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Index/manifest/config/image ID são identidades distintas; PgBouncer local config
ID/binário/entrypoint/UID/GID/permissões ainda **não comprovados**.

Grounded-docs reutilizado da consulta do coordenador: PgBouncer config/features/
changelog rolling e
`https://raw.githubusercontent.com/pgbouncer/pgbouncer/pgbouncer_1_26_1/doc/config.md`.
1.26.1 observada e três security fixes justificam seleção, não teste do produto.
URLs versionadas da imagem edoburu vieram vazias; não inventar paths/bootstrap.
Legacy CVEs não são findings runtime desta biblioteca. Nenhuma nova consulta/probe.

Antes de código operacional dependente da imagem: fechar fontes/proveniência,
entrypoint/permissões e estratégia de config/auth verificáveis. Após024 liberar
ownership/coordenador admitir etapa, preprovisionar imagem exata local owned;
runtime preflight correlaciona index→platform manifest→config digest→inspect,
versão binária1.26.1/plataforma, receita/mounts antes de workload. Lane usa
`--pull=never`. Mismatch/lacuna bloqueia, sem latest, tag alternativa, ACL relaxada,
build próprio ou banco externo; mudança de escopo/pin exige decisão nova, não a
simples execução do preflight já autorizado. Readiness operacional não é PASS.

## Configuração transaction fechada

`T-BASE`: INI privado distinto, `pool_mode=transaction`, listen0.0.0.0:6432 só
container; host bind somente `127.0.0.1::6432/tcp`. SCRAM-SHA-256, auth_file path
verificado, admin_users=controle gerado, stats_users vazio.

| Parâmetros | Valores base |
| --- | --- |
| default_pool_size/min_pool_size/reserve_pool_size/reserve_pool_timeout | 2 / 0 / 0 / 5s |
| max_client_conn/max_db_connections/max_user_connections | 8 / 2 / 2 |
| max_prepared_statements/server_round_robin | 2 / 0 |
| server_reset_query/server_reset_query_always | DISCARD ALL / 0; não resetar normalmente por tx |
| server_lifetime/server_idle_timeout | 3600s / 600s |
| server_connect_timeout/server_login_retry | 5s / 1s |
| query_wait_timeout/query_timeout | 10s / 0 |
| client_idle_timeout/idle_transaction_timeout | 0 / 15s |
| max_packet_size | 1048576 bytes |
| track_extra_parameters/ignore_startup_parameters | vazios |
| client_tls_sslmode/server_tls_sslmode | disable / disable, somente fixture local |
| log_connections/log_disconnections/log_pooler_errors | 0 / 0 / 0 |

Um alias owned `x02_<hex>`/host interno verificado/5432/dbname fixture, sem
wildcard/fallback/user forçado. `[users] fixture_app pool_size2/reserve0`. Auth
somente fixture_app e controle com passwords aleatórias; controle só console
pgbouncer, não role PostgreSQL nem fixture_admin. Config/auth0600, dir0700 owned,
stdin/cópia controlada após confirmar UID/permissões; sem secrets argv/env/log,
symlink/volume persistente, rede host, privileged ou promessa TLS de produção.

Variante adicional nominal **`T-CAP0`**: somente max_prepared_statements0, INI/hash
próprio, counterproof unsupported. Não substituir base positiva nem declarar
prepared suportado por sucesso acidental. Não aplicar variante session reuse1
ao churn transaction. Release normal não depende de server_reset_query.
Budgets:10s/ação,45s readiness,20s cleanup,300s/lane; holds/barreiras com deadline,
sem sleep-oracle. Statement timeout nominal somente LOCAL na própria tx; não
cancelamento de protocolo/universal nem novo default. Sem promessa CPU/performance.

## ACs nominais transaction

Catálogo pg fechado abaixo. AUTH, ROLE-CRUD, ABA, RAW-MISSING, ROLLBACK, OVERLAP
e LEASE: text/uuid/override. Demais runtime: text. T-BASE exceto CAP0. Identidade
caseId+perfil+config; todas as variantes aplicáveis enumeradas antes do freeze,
sem catálogo aprendido de observações. postgres.js fica condicional separado, não
contado como PASS ou eliminado silenciosamente. Todos os ACs permanecem pendentes.

| caseId | Ação → witness/oracle exigido |
| --- | --- |
| PB-T-PREFLIGHT | Cadeia real imagem/binário/permissões/config; SHOW CONFIG/versão/databases/users/pools campos allowlisted coincidem template. App não admin, controle não acessa alias, auth inválida sem protected callback; SHOW CONFIG não prova RLS |
| PB-T-AUTH | Missing/unauthorized/spoof no boundary, principal externo validado → acquire0/callback0/setter0/protectedQuery0; separar conexões de preflight; RLS não autentica |
| PB-T-ROLE-CRUD | Role fixture_app efetiva sem superuser/BYPASSRLS/membership/ownership, RLS/FORCE/grants e catálogo íntegro; A/B CRUD/raw/cross-write WITH CHECK negado; BEGIN/setup LOCAL/work/commit no mesmo PID |
| PB-T-ABA | Mesmo frontend A/B/A e prepared/placeholder dentro de cada lease → PID estável por tx, tenant/rows corretos; entre tx PID pode variar, não exigir churn aleatório ou usar sucesso para inferi-lo |
| PB-T-RAW-MISSING | Nativo sem LOCAL fora da tx → zero rows scoped/write negada/GUC null-vazio, PID registrado. Probe isolado não substitui witness de cleanup same-backend |
| PB-T-ROLLBACK | Write seguida erro/rollback → oracle independente sem write, próximo tenant/contexto corretos após backend release; substituição não prova limpeza LOCAL |
| PB-T-OVERLAP | Dois frontends/tx em barreiras determinísticas → PIDs distintos/dados A/B isolados e contextos de callback corretos simultaneamente |
| PB-T-REUSE | Release normal sem reset e nova tx no mesmo PID comprovado → LOCAL ausente/próximo tenant íntegro; não aceitar DISCARD ALL como explicação do cleanup transaction |
| PB-T-CHURN | Schedule causal F1/F2/F3 abaixo força mesmo frontend migrar P1→P2; mesmo prepared frontend funciona por tracking/rewrite, rows/PID corroborados, não mera reconexão de frontend |
| PB-T-LRU | Cap2, três SQL estruturalmente distintos no mesmo backend/tx → primeiro presente→evicted→presente após reexecução, rows tenant corretas. Inventário não preparado/filtrado por SQL próprio; nome backend PGBOUNCER_N não é nome frontend |
| PB-T-SQL-PREPARE | PREPARE/EXECUTE/DEALLOCATE nominal não reescritos: controle negativo força backend diferente, EXECUTE ausente/erro esperado. Sucesso acidental não vira suporte; limpar statements/conexões antes do próximo caso |
| PB-T-RESET-TRACK | DISCARD ALL/DEALLOCATE ALL fora de tx, tracking/inventário observado na sessão/backend correto; novo comando protocolo/handle para recuperação. Handle pg antigo não recebe retry fictício |
| PB-T-LEASE | Boundary fechado conforme API existente, não executar handles preparados/builder escapados após lease; nenhuma nova API/revogação ou interceptação transparente de objeto retido |
| PB-T-RECONNECT | Console RECONNECT alias owned entre tx terminadas → backend antigo fecha/PID novo/prepared+tenant novo; não replay nem conclusão sobre lost-ACK |
| PB-T-CAP0 | T-CAP0 força backend diferente com protocolo nomeado; classificar falha/sucesso acidental corretamente como counterproof unsupported, não PASS de suporte ou substituto do T-BASE |
| PB-T-TIMEOUT | statement_timeout LOCAL fechado → erro/rollback/próximo tenant/oracle dados e contexto/identidades; holds liberados em prazo, sem atribuir timeout query a cancelamento protocolo |
| PB-T-CONTROLS | Contraprovas dataset/missing-row/policy antes companion, restauradas. Unitários rejeitam PID ausente/igual no churn, inventário preparado inexistente, catálogo/config/role errados e IDs missing/duplicate/unknown; Docker fake cobre aquisição parcial e teardown |
| PB-T-CLEANUP | SIGINT/SIGTERM antes/depois acquire/readiness failure/query failure/companion interrompido, finally independe sinal; todos recursos owned ausentes, primário+cleanup conservados; zero exit0 com resíduos/incerteza |

### Schedule obrigatório: churn e LRU

Preaquecer por ações observáveis, não sleep: F1 abre tx/prepared em P1; F2 abre e
segura P2; F3 aguarda backend. F1 commit libera P1; esperar ACK/witness F3 já em
tx em P1. F2 commit libera P2; F1, **mesmo frontend/nome**, inicia tx e executa
em P2. Registrar ordem/barreiras/PIDs/holds; se witnesses não acontecerem, schedule
falhou, não classificar churn concluído. Não aumentar pools ou mudar config para
obter PASS. Finally libera todos holds mesmo no timeout.

LRU: uma tx/backend, cap2, três SQL diferentes com marcadores fechados. Consultar
`pg_prepared_statements` por query **não preparada**, mesmo PID, filtrando SQL
próprio. Não comparar frontend name com `PGBOUNCER_{unique_id}` nem contar setters/
statements alheios. Primeiro deve estar presente antes de eviction, ausente depois,
presente após reexecução. Stats console só corroboram; nenhum contador inventado.
SQL PREPARE segue unsupported transaction e statement pooling está excluído porque
o contrato é multistatement; schema qualificado, sem depender de search_path.

## Oracle, lifecycle físico e relatório

Wrapper privado sem alterar harness existente: antes do companion, usar API pública
PG preflight/acquire/ready/setupRls/oracle/counterproofs/endpoint. Correlacionar
container/rede/labels/membership único por inspect, snapshot privado; companion na
mesma rede, host PG interno verificado. Com companion ativo, wrapper verifica dois
IDs exatos/mounts/imagens/labels/endpoints antes de cada ação; **não** chamar métodos
PostgresFixture que revalidam rede, incluindo endpoint/oracle/cleanup. Witness app
direto usa endpoint já capturado, sem admin SQL arbitrário. Evidence é output, não
autoridade para destruir recursos. Nenhuma segunda rede no PG.

Expected dataset canônico/erros independentes do executor; SQL protegido role real,
auth/principal fora de RLS. Oracle segregado antes/depois valida persistência e
catálogo, sem rodar trabalho protegido como admin. Contexto LOCAL é medido no mesmo
backend saudável antes/depois; PID novo não prova limpeza. Inventário prepared
é sessão/backend-local, não usar console/admin conectado em outro backend como oracle.

Intent de recurso antes create, IDs depois; lost response só reconciliado por
nome único+labels+inspect. Teardown finally: liberar barreiras → rollback/fechar
frontends → controle/witness → remover companion com ownership/ausência comprovados
→ membership PG-only → oracle PG original → cleanup original → verificar ambos IDs/
rede/process groups/pools/scratches/leases ausentes. Cleanup deadline independente
do sinal abortado; sem prune/remoção ampla ou membro estrangeiro. Oracle bloqueado
não dispensa cleanup seguro; erro combinado preserva primário e cleanup.

Report versionado fechado: run/source/pins/config-template hashes/imagens/perfil/
caseId/ações/PIDs/identidades frontend opacas/fases BEGIN-LOCAL-query-COMMIT-ROLLBACK,
contadores causais/SQLSTATE allowlisted/inventário próprio/catálogo antes-depois/
exits/cancelamento/cleanup. Reject unknown/missing/duplicate IDs/configs; completefalse
até todos witnesses aplicáveis. Sanitizar antes de persistir: nenhum segredo/DSN/
auth_file/conninfo/raw Docker-config/SQL livre/params/env/error livre. Contagem de
logs ou config textual não comprova capability. Fonte023 não conta como execução026.

## Allowlist futura exata, ownership e sequência

Só após024 encerrar QA/liberar ownership e coordenador admitir etapa; nenhuma
edição desses paths agora. Um Dev comum025/026 escreve arquivos compartilhados:

- `packages/tenancy/tests/support/pgbouncer-fixture.ts`
- `packages/tenancy/tests/support/pgbouncer-cases.ts`
- `packages/tenancy/tests/support/pgbouncer-report.ts`
- `packages/tenancy/tests/pgbouncer-fixture.test.ts`
- `packages/tenancy/tests/pgbouncer-report.test.ts`
- Próprio026: `packages/tenancy/tests/pgbouncer-transaction.integration.ts`.
- Próprio025, não editável por026 por inércia:
  `packages/tenancy/tests/pgbouncer-session.integration.ts`.
- Integrador único: `packages/tenancy/scripts/run-tests.mjs` somente adicionar
  `pg-bouncer-session`→`pgbouncer-session.integration.js` e
  `pg-bouncer-transaction`→`pgbouncer-transaction.integration.js` ao mapa lanes;
  `packages/tenancy/scripts/checked-tooling.test.mjs` só assert dessas duas entradas
  se necessário; preservar supervisão/lease/receipt/RUNTIME_RESULT.

Sem manifest/lock/dependency/npm script/export novo; INI é dado privado gerado em
helper permitido, não arquivo config adicional. Não alterar core21/src/pg executor/
compile-checked/harness/SQL fixtures/probes/helpers023/024/README/compatibility.
Coordenador mantém story/ledger/seleção. Evidência QA futura em
`docs/qa/evidence/026-pgbouncer-transaction/`. Leitura do mapa runner/tsconfig glob
não mostrou gap extra de path; isso não garante implementação. Se API/harness
insuficiente, parar e reconciliar **antes** de qualquer ampliação.

DAG: fontes/entrypoint/permissões comprováveis → liberação ownership024/admissão
coordenador → implementação fixtures/casos/contraprovas e integração serial →
preprovisionamento exato/preflight local → freeze coerente025/026 → rodada QA
independente agrupada → pareceres por modo/cleanup. Gates comuns uma vez por
snapshot, sem autoretest autor/principal. Session025 não autoriza transaction026
por analogia; mesmo freeze não significa mesmo resultado.

Comandos existentes futuros (workdir x02 explícito, runtime pinado e ambiente owned):
`npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`,
`npm run build`. Comando **PROPOSTO, lane inexistente hoje**, somente após checked
compile normal e receipt válido, não invocação direta de `.test-dist`:

```sh
node packages/tenancy/scripts/run-tests.mjs pg-bouncer-transaction
```

Sem novo wrapper/pack authority/dependência Node, sem bootstrap/pull argv inventado.
Reaproveitar020/022/023 por impacto, não replay sem motivo. Rerun só por finding,
código ou schedule corrigido e motivo registrado; parser/metadata é falha própria,
usar brutos saneados se suficientes. ALL01 futuro prova composição instalada pelo
mesmo artefato; estas lanes source não provam Nest/pooler, postgres.js ou installed.

## Checklist, parecer e parada

- [x] Coordenador vincular aceites/hash, liberar ownership024 e admitir Ready.
- [x] Resolver proveniência/entrypoint/permissões/identidades reais antes workload.
- [ ] Implementar allowlist sem mudar frozen e fechar catálogo/configs/freeze.
- [ ] QA independente executar ACs, contraprovas e cleanup, sem waiver segurança.
- [ ] Coordenador fechar com limites e status corretos; sem autoaprovação.

**PO GO_CONDITIONAL documental mantido para RUNTIME; Ready liberada para autoria
test-only** pelos preflights de código/aprovação de etapa ainda declarados.
Pg-only não depende da aprovação funcional04, mas respeita freeze/QA024 ativa antes
de tocar compartilhados. Não é entrega pooler por docs, tag ou source pg histórico.
Novos paths/pins/infra não são inferidos deste parecer.

File List desta missão: somente esta story e025. Execução1 SM/PO conjunta, motivo
novo: preparar session/transaction pelo desenho0016, sem replay023/024 ou gates,
compilers/npm/install/pull/Docker/SQL/recursos/subagentes. Memória consultada:
**sim, via resumo do coordenador**, scope X02/closure022/023/024 QA2. Fontes externas
reutilizadas: PgBouncer1.26.1 config versionada+docs rolling, sem alegar runtime.
Stop: Drafts+pareceres+paths/hashes; nenhuma Ready unilateral ou aprovação produto.
