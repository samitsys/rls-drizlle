# Segurança — componente congelado010

**Resultado: COMPONENT_STATIC_REVIEW_ONLY — aceite do host helper bloqueado por
um finding high de lifecycle.** Não é gate final, PASS/Done da010 ou QA-A integrada.
Revisor: **Quinn (@qa)**, independente dos autores010. Data: **04/11/2026 UTC**.

## SEC010-HOST-01 — high — abort pode causar double release fora do cleanup

**Arquivo:** `packages/tenancy/tests/support/rls-fixture.ts:82–84,99–103`.
**Owner:** Data/Dev010, após liberação coordenada do freeze.
**Classificação:** CWE-248 / CWE-404; risco de exceção não capturada e recurso owned
residual. Severidade pela perda do shutdown/cleanup controlado da infraestrutura
de testes, não por acesso cross-tenant demonstrado ou CVE do driver.

O listener `acquire` adiciona **todos** os clients a `active`, sem distinguir
empréstimo explícito de client gerenciado internamente por `pool.query()`.
No abort, `discardActive()` chama `client.release(true)` sobre ambos. Entretanto,
`pool.query()` continua sendo o dono da liberação de seu client.

**Argumento de prova estático, sem executar reprodução:**

1. O próprio helper usa `await pool.query(roleSql)` na linha103. O callback também
   recebe o Pool e pode aguardar `pool.query('SELECT pg_sleep(90)')`.
2. Abort durante uma dessas queries chama `release(true)` na linha84, marcando o
   lease como liberado e encerrando o client.
3. No `pg-pool@3.14.0` instalado com `pg@8.23.1`, o callback de `Pool.query` ainda
   tem `clientReleased=false` e chama **novamente** `release(err)` antes de
   resolver/rejeitar sua Promise (`node_modules/pg-pool/index.js:449–478`).
4. `_releaseOnce` lança na segunda chamada (`index.js:369–378`, erro em `:26–27`):
   `Release called on client which has already been released to the pool.`
5. `Client.end()` com query ativa encerra a conexão; o handler agenda
   `query.handleError()` em `nextTick` (`pg/lib/client.js:799–824,203–207,133–137`).
   `pg/lib/query.js:122–132` invoca o callback sem capturar essa exceção posterior.
6. O catch da linha84 cobre só a primeira chamada síncrona. A segunda escapa da
   Promise aguardada pelo helper; sem handler global especial, pode terminar o
   processo antes do `finally`, do Docker cleanup e do `RlsRunResult`.

**Impacto:** cancelamento pode deixar container/rede owned e perder o relato de
erro primário/cleanup. Não se afirma que os 15 recursos históricos permaneceram:
a evidência registra sua remoção nos cenários executados. Este é outro interleaving.

**Lacuna de cobertura:** o runner candidato **sealed**
`tests/rls-fixtures.integration.ts:182–187` usa `pool.connect()` + `client.query()`
nos testes SIGINT/SIGTERM e guarda o release do caller com `!signal.aborted`.
Não testa lease gerenciado por `Pool.query`, nem abort na prova de role.

**Correção requerida:** definir dono único do release; não liberar por evento
`acquire` um lease ainda gerenciado por `Pool.query`. Interromper/encerrar por APIs
públicas com ordenação que deixe o dono concluir sua liberação; aguardar settlement
e eventos `remove` antes do Docker cleanup, mantendo deadlines/resíduos explícitos.
Não usar internals/monkey-patch ou simplesmente engolir exceção global.

**Validação futura pelo owner:** contraprovas controladas em subprocesso para abort
durante query gerenciada pelo Pool e lease explícito, inclusive a janela da prova
de role. Exigir Promise encerrada, `CANCELLED`/cleanup separados, nenhum
`uncaughtException`/`unhandledRejection`, sockets/leases encerrados antes do teardown
e IDs owned ausentes. **Esses testes novos não foram executados nesta revisão.**

## Demais controles: constatações e limites

A análise abaixo usa os três arquivos congelados e contexto histórico **sealed**;
não aprova o harness atual em edição nem cancela o finding acima.

| Superfície | Constatação |
| --- | --- |
| Host target | Pool só após `fixture.endpoint()` validado. Endpoint sealed reconfere container/rede/labels/image/mounts/porta loopback owned; fornece DB `fixture`, user `fixture_app`, senha app. Sem DSN/PoolConfig externo, `.env` ou senha admin no helper. |
| Config pg | Campos de target e opções explícitos, `ssl:false`, search_path `pg_catalog`, connect2s/statement3s/query4s/close6s. Leitura de `pg/lib/connection-parameters.js` confirma precedência sobre PGHOST/PGPORT/PGUSER/PGPASSWORD/PGOPTIONS/PGSSLMODE. Não se promete eliminar toda influência de outras variáveis PG ou suportar TLS. |
| Role/grants | LOGIN TCP real, session=current=fixture_app, sem super/BYPASS/createDB/createRole/replication/membership/ownership/CREATE/TEMP. Verifica USAGE, seis tabelas ENABLE/FORCE e DML sem TRUNCATE/TRIGGER/REFERENCES. Não usa SET ROLE como prova. |
| Policies TEXT/UUID | Seis tabelas com tenant NOT NULL, ENABLE/FORCE RLS, USING e WITH CHECK coerentes em pais/filhos. Setting ausente/vazio fecha; UUID inválido falha. Sem tenant default/injeção. |
| Override | As duas policies usam `app.fixture_tenant`, não apenas setter diferente. Teste preservado verifica default key errada fechando o perfil. |
| Constraints/escritas | PK/UNIQUE/FK tenant-compostas; FK explícita adicional no Override após LIKE. DML fornece tenant; RLS recusa escrita cruzada. Constraints são propriedade do schema da fixture, não efeito automático do executor. |
| SQL/parametrização | Admin SQL vem de dois paths fixos, inventário fechado e run hex privado. Valores de tenant/chave/escrita usam parâmetros no runner host; identificadores quoted vêm do inventário. Expectativa do oracle é dado comparado, não SQL executado. |
| Oracle independente | Admin separado lê todas as tabelas e compara 18 sentinelas/identidades/valores/ordem e catálogo; recusa expectativa vazia/parcial. Três contraprovas detectadas/restauradas. Não é matcher genérico de policies nem autenticação. |
| Close controlado | Aguarda Pool.end e eventos públicos remove, exige clients/leases/totalCount/waitingCount zero antes de Docker cleanup. Pool.end isolado não prova socket fechado. Falha/deadline produz erro/resíduo e não remove como se pool estivesse fechado. |
| Erros/canários | Campos primary/poolCleanupError/cleanupError separados e sanitizados; erro externo/SQL/segredo não é serializado no fluxo controlado. Abort final não vira ok. Finding identifica exceção assíncrona fora desse fluxo. |

HostJS, callback e Docker são **confiáveis**, não sandbox contra código hostil.
Admin query/password permanecem privados no contexto sealed; oracle/counterproof
não recebem SQL/target externos. RLS não impede SQL confiável de trocar GUC: o
runner registra explicitamente esse limite, sem alegar autenticação/autorização.

## Identidade e separação do WIP

Três hashes atuais conferidos com freeze e candidato/SQL do snapshot executado:

| Arquivo em `packages/tenancy/tests/` | SHA256 |
| --- | --- |
| `support/rls-fixture.ts` | `9fbb9ee6d0a62c6e1654c98e3d1257108de4543230a80c33307b9e2fa9432a9c` |
| `fixtures/rls-text.sql` | `9f39a5e8947655a3cdfecba7667e8863edc097bc85d8ae1dfa6cd0d9cfd564a6` |
| `fixtures/rls-uuid.sql` | `0a37fd579f543d69ec21d6d37d65d7bacb685dd20dec7cf71b593e6cc28ca809` |

Contexto **somente** em `010-rls-fixtures.json.phaseB.sourceSnapshots`:

- Harness sealed: `3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7`.
- Teste base sealed: `30b165a0bf39c2d1c9c8a0c50a1d968101bf5b55da3a1b5e8f5c841b816f90a9`.
- Teste010 sealed: `c731205c6bfbf923739f37aefcaee4a2c4bbc2a02a9e3a871b1c27a7d9ad9494`.
- Runner010 candidato preservado:
  `a96e8052ea61a7f25322b5fa1c3030f522c3f42d4785f5bc68fb40a38b9e40ba`.

**Não li** `tests/support/postgres-harness.ts` ou `tests/postgres-harness.test.ts`
atuais em escrita por Data. Extensão para013/captura de catálogo exige review futuro.
Não foram aprovados por extensão os demais sources atuais.

## Evidência histórica confrontada, não reexecutada

Fonte: `docs/implementation/evidence/010-rls-fixtures.json`, SHA256
`086f8c57f1b28e524bcc521f52a780afacbc2ec9c16ef659b83b5b248fa51552`.
Conferidos: **12 stdout/stderr integrais com hashes**, 11 snapshots baseline, dois
candidatos e hashes canônicos A/B preservados em phaseC. PhaseC associa os bytes
aplicados aos testados; não representa execução nova no checkout.

- Compile focal **pg-only exit0/zero diagnósticos**, flags rigorosos herdados e grafo
  sem Drizzle/Nest/source do produto; **sem waiver7**, não gate raiz integrado.
- Unitários **41/41**, zero fail/skip/cancelled/todo; lane RLS **exit0** e
  regressão004 **exit0**, executados pelo autor no snapshot, não por este QA.
- **28 grupos** TEXT/UUID/override, A/B/C, pai/filho, select/escritas/returning,
  rollback/commit, bulk atômico, upsert/unique/FK, missing/empty/UUID inválido,
  TRUNCATE/DDL/SET ROLE/TEMP negados e wrong-key fechado.
- **36 SQLSTATEs** exatos: 29×42501, 3×23505, 3×23503, 1×22P02. Reds anteriores
  exit1 preservados: baseline esperava23502 para tenant ausente, policy PG18.6
  retornou42501; candidato corrige só expectativa exata, sem remover NOT NULL/policy.
- Oracle admin e três contraprovas; overlap com duas chegadas e segundo oracle
  após teardown do primeiro. Cinco sessões host registram fechamento confirmado
  antes de Docker cleanup, clients/leases0. Não cobre todo interleaving de abort.
- Filhos setup/work-failure exits1/1 e SIGINT130/SIGTERM143, zero bytes de saída;
  logs completos não contêm os canários pesquisados.
- **15 containers e 15 redes distintos**, confrontados com quatro raw reports e
  auditoria final por IDs exatos. TMP/link próprios removidos historicamente;
  nenhum novo Docker query ou claim de ausência global/current de recursos.

## Execuções desta revisão e reuso

Somente Node inline **26.13.0 absoluto**, leitura/parse/hash; nenhum import/execução
do código avaliado ou scripts sealed. Cada execução teve finalidade diferente:

| # | Finalidade | Exit |
| --- | --- | ---: |
| 1 | Estrutura da evidência/phaseC | 0 |
| 2 | Freeze, metadados dos snapshots/logs/audit | 0 |
| 3 | Leitura integral do harness sealed | 0 |
| 4 | Leitura de testes/runner010 sealed | 0 |
| 5 | Hashes12, snapshots11+2, árvoresA/B e raw cases/lifecycle | 0 |
| 6 | Agregados/IDs/ordem/canários, contexto de testes e hashes pg/pg-pool, 22:18:50.010Z–22:18:50.034Z | 0 |
| 7 | Pós-escrita: três hashes/candidatos, dependências, evidência/árvoresA/B, JSON/fences/whitespace; 22:24:44.807Z | 0 |

Primeira escrita QA foi rejeitada por envelope patch inválido, **falha própria**,
sem criar/alterar arquivo; reenviada corretamente. Não foi repetição de teste/gate.
Sem nova rodada por inércia, subagente, network, install, emissão, SQL/DB/Docker ou
mudança de source/story/gate final/relatório autoral/manifests/ADRs. Nenhum TMP ou
subprocesso criado pelos auditores Node: **zero resíduo owned/processo persistente**.

Branches de close deadline/falha/pending connect e callback não cooperativo não
recebem garantia universal por inspeção. Sem promessa de cleanup sob SIGKILL/crash,
suporte TLS/poolers, SQL hostil, cache protegido por RLS ou executor Drizzle,
Nest/HTTP/consumer, G3 integral/G4/G5.

Artefatos: este parecer e `docs/qa/evidence/010-frozen-fixture-security.json`.
SHA256 da evidência própria:
`b226b50ba6ffc99686d40fc0934daa7f45598f9a2760197dd02dca9661f648ce`.
O fan-in pode reaproveitar **este finding e as constatações delimitadas por hash**,
não aceitar o componente enquanto SEC010-HOST-01 estiver aberto. Correção muda
o hash e exige revisão pertinente; extensão013 do helper base continua fora do escopo.

**Memória consultada: sim — conversa/contexto e artefatos010 reaproveitados**;
sem nova query, reinvestigação006/009 ou handoff MCP midtask.
