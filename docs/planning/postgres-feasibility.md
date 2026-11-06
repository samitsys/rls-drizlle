# Viabilidade Drizzle + PostgreSQL — execução da Etapa 2

Data: 04/11/2026. Resultado: **22/22 casos upstream passaram, zero falhas**.
Isso NÃO é teste, aprovação de segurança ou suporte da biblioteca ainda inexistente.
Dezenove casos verificam comportamento funcional; três são controles que confirmam
limites da solução e não devem ser anunciados como proteção adicional.

## Ambiente e reprodução

- Node.js `v26.13.0`, darwin/arm64, caminho absoluto registrado.
- npm `11.20.0` do mesmo runtime; nenhuma atualização global aplicada.
- Drizzle ORM `0.45.4`; `pg` `8.23.1`; versões diretas exatas e lock preservado.
- PostgreSQL **18.6**, aarch64, imagem `postgres:18.6-alpine`, digest
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
- Container e bridge exclusivos novos, porta efêmera em `127.0.0.1`, dados em
  tmpfs, sem mounts do host. Login direto como `stage2_app`, não como admin
  executando apenas `SET ROLE`.
- Role runtime `NOSUPERUSER NOBYPASSRLS`, não owner; role owner separada e sem login.
  Policies reais `USING` e `WITH CHECK`, ENABLE/FORCE RLS, grants só de CRUD.
- Fixtures TEXT A/B, duas linhas por tenant e uma nota por tenant; FK e PK
  compostas incluem `tenant_id`.

Comandos principais, executados a partir da raiz:

```bash
docker pull postgres:18.6-alpine
python3 docs/planning/evidence/run-postgres-feasibility.py
```

O runner gera o endpoint exclusivamente a partir de seu container; não aceita URL
externa nem lê `.env`. Instalações npm ocorreram somente no sandbox, com configs
user/global vazios e distintos, cache próprio e
`--engine-strict --ignore-scripts --no-audit --no-fund`.
O uso de `--ignore-scripts` é limite explícito desta instalação experimental.

## Resultado observado

| Casos | Resultado |
| --- | --- |
| Role runtime direta sem superuser/bypass/ownership | PASS |
| Sem GUC: SELECT vazio e INSERT recusado | PASS |
| SELECT por transações A e B com fixtures não vazias | PASS |
| CRUD próprio/RETURNING | PASS |
| INSERT cruzado, UPDATE/DELETE cruzados e troca de tenant_id | PASS |
| SQL bruto e builder no mesmo backend e tenant | PASS |
| Relações pai/filho dentro da transação | PASS |
| Prepared nomeado A→B→A, mesma conexão | PASS |
| Savepoint rollback mantendo identidade externa | PASS |
| Rollback externo desfazendo escrita/contexto LOCAL | PASS |
| Bulk misto atômico e upsert próprio | PASS |
| Pool max1 com 20 tarefas e max2 com sobreposição de dois backends | PASS |
| statement_timeout, rollback e pool reuse posterior | PASS |
| Controle: SQL confiável troca GUC A→B e passa a ver B | Limite confirmado |
| Controle: GUC de sessão anterior B reaparece após LOCAL A | Limite confirmado |
| Controle: builder de cliente base em outra conexão não usa o tx ativo | Limite confirmado |

Saída real do processo Node, preservada no log:

```json
{"total":22,"passed":22,"failed":0}
```

### Falha preparatória preservada

A primeira execução criou uma rede com `--internal`. Neste Docker Desktop, o
binding publicado ficou vazio e o runner falhou antes de executar os casos Node
(`IndexError` ao extrair a porta). O container e a rede dessa tentativa foram
removidos pelo cleanup restrito aos próprios IDs/labels.

A segunda execução usou uma bridge exclusiva sem `--internal`, publicação em
loopback e a mesma fixture. Passou integralmente. Não houve falha de teste de
isolamento escondida ou retry contra um banco existente.

Uma terceira execução repetiu os 22 casos em outro cluster novo e acrescentou a
prova de lease descrita abaixo. O log/resumo canônicos apontam a essa execução
mais recente; o resultado/log/resumo anteriores também foram preservados com
prefixo `postgres-attempt-2-`. Não somar as duas execuções como 44 casos distintos.

### Refinamento AR-01 — posse externa do PoolClient

A revisão independente identificou no snapshot upstream BEGIN fora do finally e
rollback capaz de substituir erro primário. A alternativa D11 usa `pool.connect()`,
factory pública `drizzle(client)` sem result cache e finally externo. Uma fixture
separada executou **5/5 casos**, sem implementar authorizer/executor de tenancy:

- **3 contra PostgreSQL real:** client adquirido + transação scoped bem-sucedida;
  BEGIN deliberadamente inválido com descarte externo e callback não chamado;
  erro de negócio com rollback/descarte conservador e nova conexão sem tenant.
- **2 com driver fake:** BEGIN falho e release externo exatamente uma vez;
  callback + ROLLBACK falhos com captura do primário e AggregateError preservando
  ambos os erros. Isso não simula servidor real nem demonstra perda de COMMIT.

[Fonte](evidence/client-lease-feasibility.mjs) ·
[5 resultados e classificação real/fake](evidence/client-lease-results.json).
O processo e suas saídas estão no log canônico. Essa instrumentação é viabilidade
do lease por APIs públicas, não código do produto ou prova completa de cleanup.
Não houve teste de cache incompatível; construção sem result cache é restrição
do desenho, não certificação de configuração arbitrária do consumidor.

## Evidências preservadas

- [Fonte dos 22 casos](evidence/postgres-feasibility.mjs).
- [Fixture SQL](evidence/postgres-fixture.sql).
- [Runner](evidence/run-postgres-feasibility.py).
- [Comandos, cwd, UTC, stdout/stderr e exit codes](evidence/postgres-feasibility.log).
- [Resultados individuais](evidence/postgres-results.json).
- [Ambiente, cleanup e hashes de preservação](evidence/postgres-run.json).
- [Lock do sandbox](evidence/postgres-probe-lock.json).
- [Primeira tentativa — resumo](evidence/postgres-attempt-1-postgres-run.json) e
  [log](evidence/postgres-attempt-1-postgres-feasibility.log).

## Consequências para a arquitetura

Há evidência executada para iniciar o desenho em torno da API pública de transação
Drizzle com `pg`, sem interceptação global. A identidade precisa ser configurada
antes de savepoints e mantida na mesma conexão. Pool dedicado à execução
tenant-scoped e proibição de contexto persistente são pré-condições operacionais;
não se promete que LOCAL limpa uma sessão já contaminada.

O callback recebe handles nativos: a biblioteca não pode alegar que revoga todo
SQL, impede alteração manual do GUC ou redireciona builders criados em outro
cliente. Essas limitações precisam constar da API, exemplo mínimo e threat model.

## Não executado / não demonstrado

Nenhum código da biblioteca, authorizer, contexto próprio, Nest HTTP, cancelamento
de request, `AbortSignal`, consumidor empacotado, PgBouncer, PostgreSQL16/17,
UUID, reconnect de prepared, perda de conexão/commit/rollback ou benchmark foi
validado por este experimento. O timeout observado é `statement_timeout`, não
cancelamento automático HTTP. Os tempos por caso são instrumentação do probe,
não medição de overhead.

Não se testou RLS contra SQL hostil, autenticação de produção, TLS ou todas as
formas de membership recuperável. O npm install do probe não foi auditoria de
dependências nem verificação completa de supply chain.

Cleanup dos recursos novos: **PASS** nas três execuções. A imagem baixada e os
sandboxes de evidência foram mantidos; não foi aplicado prune ou remoção ampla.
Hashes do lock raiz, configuração/dependências do website, AGENTS e cinco
documentos consolidados da Etapa 1 permaneceram iguais durante as execuções.
