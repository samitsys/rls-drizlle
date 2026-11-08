# X02-02/session + X02-03/transaction — desenho025–026

Data: 2026-11-08. **GO_CONDITIONAL documental; runtime BLOCKED pelos preflights
pendentes.** Não cria stories, não altera status e não declara suporte. Decisão,
pins e fontes: [ADR0016](../decisions/0016-pgbouncer-validation.md). A numeração025/026
e os paths foram conferidos livres nesta autoria; reconferir antes de SM/PO criar.

## 1. Arquitetura e fluxo físico

```text
run-tests.mjs: lease + receipt válido + process-group supervisor
  └─ nova lane pg-bouncer-session OU pg-bouncer-transaction
      └─ PoolerFixture (privado; lifecycle e ownership independentes)
          ├─ PostgresFixture existente → setupRls + oracle + counterproof
          ├─ companion PgBouncer → rede owned já existente, porta host loopback
          ├─ pg frontend fixture_app → PgBouncer → PostgreSQL/RLS
          └─ controle PgBouncer próprio + witness app direto owned
```

Reutilizar somente a API pública de teste `preflight`, `acquire`, `ready`,
`setupRls`, `counterproofRls`, `endpoint`, `oracleRls`, `cleanup`, `cancelled` e
`cancellationSignal`, além de `NativeDocker`/contrato `Docker`. `evidence` é output,
não autoridade para operar recursos: IDs obtidos dela precisam de inspect e prova
de correlação com o recurso privado adquirido na mesma execução.

### Limite importante do harness existente

`PostgresFixture.verifyNetwork` aceita somente seu container; `verifyContainer`
exige uma única rede. Não enfraquecer esses invariantes, nem conectar segunda rede
ao PostgreSQL. O wrapper segue fases fechadas:

1. Criar fixture PG com API existente; ready/setupRls/oracle e counterproofs
   dataset/missing-row/policy **antes** de anexar PgBouncer. Obter endpoint app.
2. Inspecionar e correlacionar ID do container, rede, labels e membership único;
   guardar snapshot privado imutável. Criar companion nessa mesma rede com labels
   e token privados próprios; mapping usa endereço/alias interno verificado do PG,
   nunca a porta loopback do host vista de dentro do container.
3. Durante companion ativo, **não chamar métodos do PostgresFixture que inspecionam
   a rede**, incluindo `endpoint` novamente, queries/oracles e cleanup. Wrapper
   verifica membership exato de dois IDs, imagem, labels, mounts e endpoints antes
   das próprias ações. Queries app diretas usam endpoint já validado, com inspeção
   do wrapper antes; nenhuma query admin arbitrária ao PostgreSQL é exposta.
4. Fechar frontends/controle/witness; remover companion e provar ausência e
   membership PG-only; só então `oracleRls` e `PostgresFixture.cleanup` original.
   Cleanup independente de sinal abortado. Falha ao remover companion impede
   alegar cleanup PG bem-sucedido; registrar resíduos owned, não remover rede com
   terceiro membro nem destruir recursos desconhecidos.

Não modificar `postgres-harness.ts`, fixtures SQL existentes ou helpers023/024.
Testar a sequência por Docker fake e as falhas entre todas as aquisições. Se a
API atual não bastar, registrar finding e voltar ao desenho antes de ampliar paths.
Nenhum lifecycle deste wrapper entra em `src` ou no pacote publicado.

## 2. Configuração fechada

Gerar dois INIs distintos a partir de defaults abaixo; armazenar o hash e versão
do template no report, não o segredo. Os valores são **propostos para teste**, não
configuração executada. Não introduzir novo formato YAML/dependência de parsing:
o formato nativo documentado é INI e os templates privados são dados de teste.

| Chave `[pgbouncer]` | session | transaction |
| --- | --- | --- |
| `pool_mode` | `session` | `transaction` |
| `listen_addr` / `listen_port` | `0.0.0.0` / `6432` dentro da rede isolada | igual |
| `auth_type` | `scram-sha-256` | igual |
| `auth_file` | path interno verificado no preflight da imagem | igual |
| `admin_users` | usuário controle gerado owned, distinto de fixture_app | igual |
| `stats_users` | vazio | igual |
| `default_pool_size` / `min_pool_size` | `2` / `0` | igual |
| `reserve_pool_size` / `reserve_pool_timeout` | `0` / `5` | igual |
| `max_client_conn` | `8` | igual |
| `max_db_connections` / `max_user_connections` | `2` / `2` | igual |
| `max_prepared_statements` | `2` explícito, sem inferir rewriting session | `2` |
| `server_reset_query` | `DISCARD ALL` | `DISCARD ALL`, não usado normalmente |
| `server_reset_query_always` | `0` | `0` |
| `server_round_robin` | `0` | `0` |
| `server_lifetime` / `server_idle_timeout` | `3600` / `600` segundos | igual |
| `server_connect_timeout` / `server_login_retry` | `5` / `1` segundos | igual |
| `query_wait_timeout` / `query_timeout` | `10` / `0` segundos | igual |
| `client_idle_timeout` / `idle_transaction_timeout` | `0` / `15` segundos | igual |
| `max_packet_size` | `1048576` bytes | igual |
| `track_extra_parameters` / `ignore_startup_parameters` | vazios | igual |
| `client_tls_sslmode` / `server_tls_sslmode` | `disable` / `disable`, somente fixture local | igual |
| `log_connections` / `log_disconnections` / `log_pooler_errors` | `0` / `0` / `0` | igual |

`query_timeout=0` não deixa casos ilimitados: pg/wrapper aplicam deadline10s por
ação,45s readiness,20s cleanup e300s por lane; barreiras falham por prazo, sem sleep
como oracle. Timeout de statement em caso nominal usa somente `SET LOCAL
statement_timeout` parametrizado/fechado na transação do próprio caso; não muda
default global nem simula cancelamento de protocolo.

`[databases]` contém **um** alias `x02_<hex>` gerado internamente, host interno
verificado, port5432, dbname `fixture`, sem wildcard ou fallback. Não forçar
`user=fixture_app`: cada login usa seu próprio usuário, evitando que usuário de
controle vire runtime DB por mapping. `[users]` contém apenas `fixture_app` com
`pool_size=2`, `reserve_pool_size=0`. O arquivo auth contém fixture_app e controle,
passwords aleatórias de alta entropia; plaintext temporário é aceito pelo mecanismo
SCRAM documentado e permite login upstream. O usuário controle não existe como
role PostgreSQL; somente console `pgbouncer`, sem credencial fixture_admin.
Testar que fixture_app não executa comandos admin e controle não acessa o DB-alias.

Paths internos, UID/GID, entrypoint e meios de provisionar auth/config são
**BLOCKED até fonte versionada/inspect verificáveis**. Não inventar paths nem
invocar entrypoint third-party com credenciais em argv/env. Config temporária
0600, diretório0700, sem symlink, `.env`, home pessoal ou volume persistente;
usar stdin/cópia controlada para scratch/tmpfs com ownership verificado, somente
após confirmar permissões do binário. Não ampliar ACL para fazê-lo funcionar.
Porta publicada **somente `127.0.0.1::6432/tcp`**; `0.0.0.0` no container não
autoriza bind público no host. Nenhum serviço externo, rede host ou privileged.

Variante nominal única adicional prevista: transaction `max_prepared_statements=0`
como **counterproof unsupported**, INI/hash próprios. Não pode produzir PASS de
suporte prepared nem substituir a base positiva. Session não precisa dessa variante.

## 3. Preflight e oracles, antes dos casos

1. Verificar runtime Node26.13.0, pins atuais e receipt válido; não instalar nada
   por esta lane. Imagens preprovisionadas por etapa autorizada; `--pull=never`.
2. Correlacionar identidades do ADR0016, versão binária1.26.1, plataforma arm64,
   receita operacional/UID e configuração efetiva. Executar preflight mínimo
   somente depois de confirmar provenance; mismatch bloqueia antes de workload.
3. Console owned consulta `SHOW CONFIG`, versão, databases/users/pools e verifica
   chaves/configurabilidade contra template esperado. Retenção só de campos
   allowlisted: não persistir auth_file/password/conninfo ou stdout cru. `SHOW
   CONFIG` não comprova por si LOCAL, RLS, backend binding ou prepared corretos.
4. Via frontend runtime, verificar session_user=current_user=fixture_app,
   NOSUPERUSER/NOBYPASSRLS, sem memberships/ownership indevidos, policies e FORCE
   RLS das tabelas reais. Comparar catálogo com baseline capturado, não mero texto
   de sucesso. Auth inválida deve falhar sem callback/protected query.
5. Baseline fonte pg direto023 é reutilizado como pré-condição e controle
   histórico; os witnesses atuais são exclusivos da execução através do pooler.

## 4. Matriz obrigatória pg source-first

Cada linha deve ter ID estável `PB-S-*` ou `PB-T-*`, perfil `text/uuid/override`
quando pertinente, config hash, resultado por assert e ações efetuadas. Não fixar
total antes de SM/PO fechar catálogo; não substituir casos por contagem de logs.

| Caso | Session: ação → oracle | Transaction: ação → oracle |
| --- | --- | --- |
| AUTH | Missing/unauthorized/spoof no boundary → zero acquire/callback/setter/protected query | Igual; contar boundary antes de efeitos, não confundir conexão de preflight com acquire do caso |
| ROLE/CRUD | Role efetiva + SELECT/INSERT/UPDATE/DELETE cross-tenant e SQL raw → linhas esperadas A/B, rejeição WITH CHECK, catálogo intacto | Igual, tudo protegido entre BEGIN/LOCAL/COMMIT do mesmo PID |
| ABA | Mesmo frontend saudável A/B/A, placeholder com prepared Drizzle → mesmo PID durante lifespan, valores do tenant correto | Mesmo frontend A/B/A → PID constante dentro de cada transação; entre transações livre, LOCAL sem vazamento |
| RAW/MISSING | Probe nativo sem LOCAL fora da transação → nenhuma linha tenant-scoped; tentativa write negada; GUC vazio/null normalizado | Igual; registrar PID do probe para distinguir backend limpo de backend substituído |
| ROLLBACK | Erro intencional após write e rollback → write ausente; próximo B íntegro, GUC limpo | Igual, incluindo release de backend e próximo tenant |
| OVERLAP | Dois frontends/duas transações com barreiras → dois PIDs distintos e A/B simultaneamente isolados | Igual; ALS/contextos de cada callback + dados/PID como witnesses independentes |
| REUSE | Desconectar frontend após contaminante GUC de teste e prepared; novo frontend → mesmo backend se retido e reset DISCARD ALL comprovado | Release normal sem reset; nova transação no mesmo backend → LOCAL limpo; não aceitar DISCARD como explicação |
| CHURN | RECONNECT owned entre leases → frontend novo, backend velho ausente, prepare novo e B correto | Schedule abaixo força mesmo frontend a migrar backend; named prepared funciona por rewriting |
| LRU | Não alegar LRU PgBouncer session; registrar inventário/reuse pg separado | Cap2, pelo menos3 SQL distintos no mesmo backend; observar eviction e reprepare real antes de executar novamente o primeiro |
| SQL-PREPARE | Apenas diagnóstico nativo, separado de Drizzle protocol; não amplia garantia herdada023 | Negative control em backend forçadamente diferente → EXECUTE ausente/erro esperado; SQL PREPARE segue unsupported |
| RESET-TRACK | DISCARD ALL/DEALLOCATE ALL fora de tx: inventário vazio; usar frontend/handle novo | Verificar reset tracking documentado com comando de protocolo novo; handle pg antigo não recebe retry fictício |
| LEASE | Handle preparado escapado do callback não ganha API nova nem proteção extra; boundary fechado rejeita uso conforme contrato existente | Igual; não prometer interceptar toda query de objeto externo |
| RECONNECT | Comando console `RECONNECT <alias-owned>` após terminar transações, observar backend antigo fechar e novo PID | Igual; prepared novo, tenant novo, sem replay da transação nem promessa de transparência lost-ACK |

### Scheduling determinístico transaction

Pool de dois backends. F1 abre transação/prepare em P1; F2 abre e segura P2.
F3 fica aguardando backend. F1 commit libera P1; esperar ACK de F3 já transacionando
em P1. F2 commit libera P2; F1 (mesmo frontend e nome prepared) abre nova transação
e executa em P2. Verificar PIDs observados e estado/callback/barreiras, não apenas
sucesso. Se filas/ordem não produzirem os witnesses exigidos, é falha do schedule,
não prova de churn. Encerrar todos os holds em finally mesmo no timeout.

LRU usa uma única transação/backend, queries preparadas estruturalmente distintas
e identificáveis por marcador fechado; inventário `pg_prepared_statements` via
query **não preparada** no mesmo backend, filtrado pelo SQL próprio. Não comparar
nomes frontend com `PGBOUNCER_N` nem contar statements alheios/setter. Provar
primeiro presente→evicted→presente após reexecução e resultado tenant correto.
Estatísticas console apenas corroboram; nenhum contador de hits/evictions inventado.

Para reset/session reuse, variante nominal `default_pool_size=1`,
`max_db_connections=1`, `max_user_connections=1` e `[users] fixture_app pool_size=1`
permite witness inequívoco de
reutilização; hash distinto e sem sobreposição. Defaults-base continuam2.
Se backend for fechado em vez de reutilizado, registrar replacement e executar
o caso de reuse novamente somente com motivo/instrumentação corrigida no ledger;
replacement não satisfaz cleanup same-backend. Session usa contaminante custom
GUC fechado de teste, nunca search_path de segurança. Transaction não usa SET
de sessão como caminho suportado; eventual contaminante é counterproof isolado.

Reconnection usa somente console PgBouncer owned e alias validado. Não usar
`pg_terminate_backend` em PIDs não comprovados nem matar PG compartilhado.
SQL-PREPARE negativo deve limpar statements de teste/conexões antes do próximo
caso, sem assumir que o pooler rastreia DEALLOCATE nominal.

## 5. Contraprovas e relatórios

- Antes do companion: contraprovas existentes dataset/missing-row/policy devem
  falhar no oracle correspondente e restaurar baseline. Depois do companion:
  testes unitários do coletor rejeitam catálogo alterado, PID ausente/igual no
  churn, roles inseguras, config diferente e evidência preparada inexistente.
- Counterproof transaction cap0 força backend diferente: erro/sucesso acidental
  deve ser classificado corretamente; nunca promover o caso ao contrato suportado.
- Mutações só em fixture owned, sempre restauradas. Não desligar RLS no workload
  para fazer um teste passar. Falha de parser/coletor é **falha própria de
  instrumentação**, não finding do produto nem motivo automático de rerun completo.
- Catálogo fechado esperado por caso; reject unknown/duplicate/missing IDs e
  enumerações/modos/configs. `complete:false` até todas as obrigações aplicáveis
  terem witness. postgres.js condicional não desaparece do catálogo como PASS.
- Report versionado: run, source hashes, pins efetivos, identities de imagens,
  config/template hash, perfis, callbacks/setters/protected queries/acquires por
  caso, frontends opacos, PIDs, fases BEGIN/LOCAL/query/COMMIT/ROLLBACK, SQLSTATE
  allowlisted, inventário prepared filtrado, catálogo RLS antes/depois, exits
  nativos, cancelamento e cleanup. Não registrar DSN, segredo, SQL/params livres,
  erro bruto, conninfo, env ou output Docker/config sem redaction.
- Retenção permitida em `docs/qa/evidence/025-pgbouncer-session/` e
  `docs/qa/evidence/026-pgbouncer-transaction/`, escritos pelo QA/coordenador futuro.
  Não duplicar snapshots023 como se fossem execução025/026.

## 6. Ownership, cancelamento e cleanup

Recursos por run: dois containers (PG e PgBouncer), uma rede owned, scratches
auth/config e Docker HOME isolado, frontends pg, controle, witness, subprocessos
e leases. Registrar intent **antes** de criar e IDs após create; resposta perdida
é reconciliada somente por nome único+labels+inspect, nunca por prefixo amplo.

O supervisor `run-tests.mjs` existente mantém receipt/lease e process group; o
novo wrapper tem AbortSignal e finally próprio, com deadlines de cleanup não
cancelados pelo mesmo sinal. Ensaiar SIGINT/SIGTERM antes/depois da aquisição,
readiness failure, query failure e término inesperado do companion. Não copiar
receipt, rodar `.test-dist` diretamente ou soltar lease com child vivo.

Ordem: liberar barreiras → rollback/fechar frontends → fechar controle/witness →
remover companion validado → provar ausência container/arquivos/peers → oracle
PG original → cleanup PG original → verificar ausência dos dois IDs e rede,
process groups vazios, pools zerados, scratches removidos e leases liberadas.
Bloqueio do oracle não dispensa tentativa de cleanup PG quando membership seguro;
falhas combinadas preservam o erro original e o cleanup error. Exit0 exige ambos.
Não usar prune, remoção por nomes genéricos ou destruir membro estrangeiro.

## 7. Allowlist futura e integração serializada

**Esta autoria só escreve este documento e ADR0016.** A lista seguinte é proposta
para stories futuras, não autorização para editar agora:

| Novos arquivos privados propostos | Responsabilidade |
| --- | --- |
| `packages/tenancy/tests/support/pgbouncer-fixture.ts` | Companion, configuração fechada, inspeção e cleanup por fases |
| `packages/tenancy/tests/support/pgbouncer-cases.ts` | Catálogo, barreiras e oracles compartilhados pelos dois modos |
| `packages/tenancy/tests/support/pgbouncer-report.ts` | Report sanitizado/validador fechado |
| `packages/tenancy/tests/pgbouncer-fixture.test.ts` | Docker fake, ownership/config/falhas/cleanup |
| `packages/tenancy/tests/pgbouncer-report.test.ts` | Negativos do coletor/catálogo |
| `packages/tenancy/tests/pgbouncer-session.integration.ts` | Lane source session |
| `packages/tenancy/tests/pgbouncer-transaction.integration.ts` | Lane source transaction |

Mudança compartilhada mínima futura: **somente** duas entradas no mapa `lanes` de
`packages/tenancy/scripts/run-tests.mjs`: `pg-bouncer-session` e
`pg-bouncer-transaction`, apontando aos dois `.integration.js`. Sua supervisão,
lease, receipt e formato `RUNTIME_RESULT` não mudam. Caso a cobertura do tooling
exija ajuste, restringir a `packages/tenancy/scripts/checked-tooling.test.mjs`,
apenas assert das duas lanes; qualquer outro path exige reconciliação prévia.

Comandos **propostos, ainda inexistentes e não executados** após compilação checked
normal do candidato futuro:

```sh
node packages/tenancy/scripts/run-tests.mjs pg-bouncer-session
node packages/tenancy/scripts/run-tests.mjs pg-bouncer-transaction
```

O runner existente verifica existência e inclusão dos arquivos no receipt. Não
adicionar wrapper alternativo que burle essa admissão. Gates comuns serão executados
uma vez por snapshot pelo QA futuro, conforme AGENTS. Esta entrega documental
não os executa; baseline referenciado pelo hash QA022 R6 no ADR0016.

Nenhum manifest/lock/dependência/export novo é necessário para a lane pg.
`postgres@4.1.0` só nas variantes futuras após024 aprovada, sem instalar agora.
Os seis exports do candidato024 não recebem sétimo export pooler. Nem alterações
do harness/fixtures SQL, scripts de emissão, fontes/tests/helpers023/024, core022,
README ou compatibility são autorizadas nesta autoria. Escrita em arquivos
compartilhados, manifests e scripts só após freeze/remediação024, com escritor
único e impacto revisado pelo coordenador; não concorrente com QA.

## 8. Critério de parada e handoff para SM/PO

1. Reconciliar IDs livres e elaborar stories separadas025/session e026/transaction
   após revisão do desenho, sem transição administrativa pelo Architect.
2. Dependência023 para ambas;024 somente para variantes postgres.js. Variante
   não implementada permanece CONDICIONAL/NOT_MEASURED explicitamente, pg avança.
3. Antes de runtime: fechar provenance/entrypoint/permissões da imagem por fontes
   verificadas e preflight; divergência bloqueia, sem pin alternativo automático.
4. Implementar somente allowlist acordada, corpus/contraprovas e cleanup; QA
   independente mede PostgreSQL real. Nenhum teste desta autoria foi executado.
5. ALL-01 depois verifica composição instalada pelo mesmo artefato; não declarar
   integração Nest, postgres.js pooler, batch/pipeline ou suporte geral agora.

Execução desta entrega: uma autoria documental por decisão nova de pooler; sem
replay de QA023/024 ou gates. Leituras ausentes de `.ai-memory.toml` local e
`/Users/satanare/RTK.md`: **falha própria de coleta**, sem efeito no produto;
ai-memory resolveu scope pela sessão. Memória consultada: sim, contexto do
coordenador e consulta read-only; documentos/fontes do ADR0016 reaproveitados.
Nenhum ledger, handoff global, story ou status alterado; retorno ao coordenador
é o handoff desta tarefa delimitada, não encerramento da sessão principal.
