# 011 — Client emprestado: erro de conexão durante callback

**QA independente, foco novo. Finding estático; [Runtime NÃO REPRODUZIDO].**
Revisão concluída em 05/11/2026 UTC (04/11 local). Owner: **Dev011**.

## Finding QA011-ACTIVE-CLIENT-01 — HIGH, disponibilidade/lifecycle

O candidato não instala listener `error` no PoolClient que adquire. Para o client
JS padrão do pg, o pool remove seu listener idle antes de entregar o lease; a
RC.5 também não instala seu listener quando recebe esse client já emprestado.
Uma desconexão enquanto work aguarda I/O entre queries pode, portanto, emitir
`client.error` sem handler e encerrar o processo, em vez de rejeitar a unidade e
chegar ao cleanup. **Não é alegação de vazamento entre tenants ou reprodução real.**

Finding restrito ao candidato congelado; executor/lease ainda ausentes no checkout.
Não bloqueia os gates ativos da base009/010 nem constitui veredito de produção.
Requer tratamento por Dev011 antes de considerar esse candidato apto a apply/QA
integrada. Não altera story, AC3, arquitetura ou candidatos nesta revisão.

## Input e cadeia verificável

JSON: `docs/implementation/evidence/011-staged-executor.json`, SHA-256
`daf5a85376092b8ad6d56fd7d1cea0e540dc809dbfc7636765497b35cf80eb8b`.
Manifest FINAL: `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
Os cinco sources UTF-8 e o hash do manifesto foram recalculados sem executar código.
Linhas candidatas abaixo referem-se a `sourceUtf8`, **não a arquivo aplicado**.

| Fonte | Constatação relevante |
| --- | --- |
| Candidato `executor.ts:69–77,92` | `pool.connect()` → `drizzle({client,relations}).transaction(...)`; nenhum listener do client. |
| Candidato `lease.ts:20–37,39–45` | Captura rejeições de transaction/work e só então libera; não transforma evento assíncrono do client em rejeição. |
| `pg/package.json:21–26`; `pg/esm/index.mjs:1–7,20`; `pg/lib/index.js:13–25,37–50` | Import ESM usa a mesma implementação JS; Pool padrão cria `Client`, não outro Pool. |
| `pg-pool/index.js:240–270,335–357` | Instala idleListener ao conectar; emite connect/acquire, remove **apenas esse** listener em344 e entrega client em357. Listeners próprios do consumidor, se existirem, permanecem. |
| `pg-pool/index.js:51–63,384–389` | Forward para `pool.error` é do idleListener; ele só retorna no release. `pool.on('error')` não equivale a `client.on('error')` durante checkout. |
| `drizzle-orm/node-postgres/driver.js:13–35`; `session.js:52–66` | Factory conserva o client fornecido. Para `Client` padrão, `poolClient` fica undefined; `poolClient?.on('error',...)` não instala handler. |
| `pg/lib/client.js:373–395` | ReadyForQuery limpa activeQuery e resolve a query. É possível work permanecer pendente sem query em voo. |
| `pg/lib/stream.js:20–24`; `connection.js:54–65` | Socket real Node: erro de stream vira connection.error; close vira connection.end. |
| `pg/lib/client.js:203–228,249–261,416–422` | End inesperado chama `_handleErrorEvent`; marca não queryable, notifica queries e emite **client.error**. |
| `pg/lib/client.js:133–150` | Sem queries pendentes, `_errorAllQueries` não rejeita a Promise de I/O que work aguarda. |

Esses métodos privados foram **somente lidos**, não chamados ou propostos como API.
Pins conferidos: **pg8.23.1 / pg-pool3.14.0 / Drizzle1.0.0-rc.5**.

## Sequência que demonstra o caminho estático

1. Consumidor fornece Pool dedicado padrão, sem custom Client/native mode, com
   somente `pool.on('error', handler)`; não instala listener nos clients por connect,
   acquire ou onConnect. Não há supressão global de uncaughtException/domain.
2. Executor obtém o lease. BEGIN/setup e uma query awaited de work completam;
   ReadyForQuery **T** foi processado. Work confiável aguarda I/O finito externo,
   sem query pendente. Nenhum dos três owners instala handler no client ativo.
3. O peer/socket fecha inesperadamente antes de work terminar. O pg emite
   `client.error`; seu EventEmitter não tem listener regular. Pela semântica
   documentada do Node, o erro é lançado no dispatch de I/O e o processo termina
   por padrão. Isso não é rejeição da Promise aguardada por `lease.ts:25`.
4. O catch de transaction e o finally do TenantScope não são error boundaries
   globais de eventos de socket; não garantem rejeição/release nesse cenário fatal.
   Esperado por AC3: falha da unidade e cleanup release-once/discard, não exit fatal.

Fonte normativa: [Node v26.13.0, Error events](https://nodejs.org/api/events.html#errorevents),
consultada read-only; confirma throw/exit sem listener regular. Também corroborada
por `@types/node/events.d.ts:501–508`. Não foi executado `emit('error')` artificial.

## Refutações consideradas e limites

- O README instalado `pg-pool:224–239` documenta `pool.error` para clients **idle**.
  O wrapper `pool.query` instala listener temporário (`index.js:449–469`), mas o
  candidato usa `pool.connect` + `client.query` via Drizzle, não esse wrapper.
- Se o consumidor instala handler regular nos clients, a condição de emissão sem
  listener é refutada naquele ambiente; não se afirma crash universal. Os contratos
  examinados não exigem esse handler do consumidor: `contracts.ts:19–26`, story011
  AC3 e arquitetura280–314/392–416 atribuem lease/erros ao executor e shutdown ao consumer.
  O tx exposto é nativo, não uma opção pública que exija client handler.
- Uma **query futura** pode rejeitar normalmente: pg marca `_queryable=false`
  (`client.js:765–769`), inclusive no COMMIT depois de work resolver. Isso não
  impede o evento fatal **anterior**, sem handler. Não há finding de obrigação de
  cancelar work hostil, interromper await arbitrário ou fazer release concorrente.
- `rls-fixture.ts:98–100` instala listener em cada client do **Pool host010**. Ele
  poderia mascarar o crash se um teste usasse esse Pool, mas não protege Pools de
  consumidores. Testes staged011/012 não foram lidos; não se afirma que os testes
  atuais efetivamente usem esse caminho ou falhem/passem.
- Este evento `error` ativo é distinto do secundário de rollback oculto já auditado.
  Não reabre esse probe nem depende de aceitar o ajuste diagnóstico de AC3.
  Não se atribui defeito a pg/Drizzle por seguirem seu comportamento nativo.

## Encaminhamento limitado, sem implementação

Dev011 deve fechar a lacuna de ownership dos eventos públicos do client ativo e
preservar rejeição/cleanup release-once e listeners alheios. Não basta logger,
errorMonitor, handler de Pool ou catch da Promise. Nenhum observer/adapter novo
foi implementado ou ratificado aqui; não liberar o client enquanto work o utiliza.

Regressão futura, **somente após autorização de runtime**: child Node26.13.0 com
Pool próprio e apenas handler de Pool; proxy TCP owned contra fixture descartável.
Usar controle sem corte e caso com corte físico após BEGIN/query/Ready T e barreira
`work-paused`, sem query pendente. Pai corta a conexão e retoma work por IPC/barreira
bounded; work termina normalmente e a unidade deve rejeitar/descartar sem exit
fatal, retry, double release ou resíduos. Observar exit/stdout/stderr e ownership
dos listeners sem instalar no client um handler de teste que esconda a lacuna.
Não usar sleeps como ordering, fake emit, monkeypatch ou internals no produto.
Capturar/limpar child, Pool/proxy/sockets/backends/fixture na mesma execução.
**Esse cenário não foi executado**, e não é novo requisito de cancelamento.

## Evidência e escopo

[JSON QA](evidence/011-active-client-error-review.json) registra hashes, trechos,
pré-condições e quatro comandos Python read-only exit0. Uma consulta HTTP oficial
somente de leitura; nenhum runtime Node, compiler, gate, DB, Docker ou teste.
Verificação final apenas de formato/hashes/links. Nenhuma repetição do probe anterior.
Zero TMP, Pool/proxy/container, filho persistente, subagente ou MCP midtask criado.
G3 parcial7 não é PASS; G4/G5 sem waiver, não aprovados. Memória consultada: **sim —
resumo/contexto fornecido reaproveitado, sem nova consulta MCP**.
