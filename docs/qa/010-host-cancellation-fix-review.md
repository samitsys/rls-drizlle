# QA010 — revisão independente do fix de cancelamento host

## Adendo — consolidação das evidências supervenientes

**`COMPONENT_FIX_ACCEPTED`. SEC010-HOST-01 resolvido somente no boundary host
congelado** do helper
`58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`.
A condição de regressão independente foi satisfeita; não é010Done/G4/G5.

- Regressão de autor distinto: evidência **251968 bytes**, SHA-256
  `9ce60f59c42dcadd6dc81d4ddf6bf2e85f00c2cb5e5ac64ca24ab390d91b609c`;
  lane `host-cancellation.integration.ts`:
  `1ab38f0e3cf7ea6d68e42a6c6dc7b1a1044b622dbcaf705c8a0e2c89cac15f16`.
  Conferidos sete snapshots, cinco instrumentos, logs/exits,216 hashes do grafo
  pg-only, oracles/IPC/NOTICE e traces: **11/11**, tsc nativo0 sem waiver,
  cinco57014, zero uncaught/unhandled/streams/resgates pelo parent;11 Pools fechados
  antes do teardown,11 pares de IDs e11 PIDs/groups/TMP ausentes nos registros.
- O negativo com query pendente preserva **PG_POOL_RESIDUAL/lease1 no início do
  close**, não falso sucesso. Erros work/cleanup permanecem separados; os sinais
  têm child exit0 próprio da lane, não claim de CLI130/143.
- **LOW010-CANCEL-PRECEDENCE-01: CLOSED_DOCS.** Texto `010-host-cancellation-fix.md:48–55`
  agora coincide com a prova VM já existente, sem mudar helper/testes. Documento:
  `fd3a739676f98d898360f7fc7c58b129143100e3e7320c246592e09df733353d`.
- Apenas novo record11 e correção documental foram consolidados; **não repetidos
  os14 runs anteriores nem os11 novos**. Auditor `QA010host-regression-audit.mjs`
  e fechamento documental: exit0. Zero DB/gates/TMP/filhos novos. Harness/cases013
  são somente inputs desse grafo; não se aprovam todos37 casos ou produção013.

Evidência QA atual: `docs/qa/evidence/010-host-cancellation-fix-review.json`, SHA-256
`0304825add2824abad4f96069f79433e27e9a694aaf6be74090c0a099aebfda5`.
Gates globais continuam pendentes;009runner não foi revisado nem fechado aqui.
Sem transição de story. Memória reaproveitada, sem MCP midtask.

## Histórico — revisão estática anterior preservada

As condições pendentes e o LOW descritos abaixo registram o estado anterior;
o adendo acima é a conclusão vigente. O parecer original do HIGH não foi alterado.

**SEC010-HOST-01: `STATIC_FIX_ACCEPTED_PENDING_INDEPENDENT_REGRESSION`.**
A causa do double release foi removida no código congelado. **Não é fechamento
definitivo do HIGH, PASS/Done da010 ou QA global.** Aguardar a regressão runtime
independente e o fan-in. Revisor distinto do autor do fix e da regressão010.

Existe um finding **LOW de precedência diagnóstica/documentação**, abaixo; não
reintroduz double release nem torna o resultado `ok:true`.

## Identidade auditada

Evidência autoral: `docs/implementation/evidence/010-host-cancellation-fix.json`,
**179629 bytes**, SHA-256
`b25a755e231f80c326c3116b3b23e8e6f35ca43e67e6e8ec59780fbde215c171`.
Bytes de cada source embutido coincidem com seu hash e com o arquivo atual:

| Arquivo em `packages/tenancy/tests/` | SHA-256 |
| --- | --- |
| `support/rls-fixture.ts` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |
| `rls-fixtures.test.ts` | `ad1dbd703c4adb7ad29f439e06d242a125592a65550499716fbd7928bb07c07f` |
| `rls-fixtures.integration.ts` | `a1bcbeb7fc4b49086a03d4ef0df1eda7f1c71f5213a56590d9c7234dc277f41a` |

Conferidos também dois SQL inalterados, onze snapshots sealed010, seis hashes
de fontes/manifests pg, hash do supervisor preservado e proveniência dos relatórios
original010 e QA do finding. Nenhum script autoral recuperado foi executado.

## Análise do fix

| Controle | Constatação estática |
| --- | --- |
| Dono do release | Helper não chama `client.release` em nenhum caminho. Eventos acquire/release somente atualizam sets e notificam observer (`rls-fixture.ts:101–105`). Sem tocar internals pg. |
| Role/abort-first | `await pool.query(roleSql)` precede inspeção de abort e observer failure; work só começa depois (`:105–114`). Abort síncrono no primeiro acquire/release não inicia work. Não há Promise.race que abandone a query de role. |
| Pool.query | `pg-pool/index.js:449–485` continua dono único do release. Em `:340–357`, acquire ocorre antes de instalar release/entregar client: o novo observer não libera nem encerra client nessa janela. |
| Lease explícito | Runner usa `await pool.connect()` e release incondicional do caller em finally, inclusive abortado (`rls-fixtures.integration.ts:202–209`). O helper não tenta compensar release ausente. |
| Work/subwork | Helper aguarda `Promise<void>` do callback. Contrato RlsWork tipa Pool/fixture/signal; comentário explicita obrigação de aguardar subwork e liberar leases. Tipagem não prova cooperação nem impede Promise abandonada pelo caller. Não há garantia para query detached/unawaited. |
| SQL/cancelamento | Abort não é interrupção SQL instantânea. Queries aguardadas drenam com connect2s/statement3s/query4s, sem aumento de limites; callback arbitrário não ganha deadline universal. |
| Observer | Terceiro options privado; fases somente acquire/release/end. Cada payload é novo, congelado e contém só phase (`:74,85–88`). Throw síncrono vira HOST_OBSERVER_FAILED sem escapar do emitter. Observer async/rejection não é o contrato. |
| End confirmado | Pool.end + listener público remove; exige active/connected/totalCount/waitingCount zero. Só então marca poolEnded, registra confirmação e chama observer end, antes de Docker cleanup (`:127–154`). |
| Erros | Listeners públicos contam pool/client errors e retorno não fica ok se contadores forem não zero (`:98–100,115,157`). Erro do observer não serializa mensagem/stack/SQL/segredo. Sem uncaughtException/unhandledRejection globais para converter falha em verde. |
| Deadline/resíduo | Aos6s, fallback faz apenas Client.end, não release. É best-effort, não aguarda confirmação adicional: mantém PG_CLOSE_DEADLINE/resíduo e não remove Docker como se o Pool estivesse fechado. Lease esquecido continua erro, não é “consertado” por força. |
| Ownership | Teardown chama fixture.cleanup somente sem pool ou com fechamento confirmado. Contexto do base helper lido mantém reconciliação/remoção por IDs/labels próprios; nenhuma limpeza global. |

### Por que Pool.end isolado não basta

Dependências físicas e hashes conferidos: pg **8.23.1**, pg-pool **3.14.0**.
`pg-pool/index.js:172–187` retira client da lista antes de `Client.end(callback)`;
remove é emitido no callback. Pool.end pode resolver quando sua lista interna zera
(`:133–143,488–498`). O helper espera **também remove**, não apenas totalCount.
No pin pg, `client.js:799–835` vincula o callback/Promise de end ao término da
conexão; `:203–228` trata seu evento end. Esta é evidência estática do pin, não
garantia universal de sockets/driver em falha.

O supervisor de filhos usa SIGTERM no cancelamento/deadline120s; não há escalada
SIGKILL universal para filho não cooperativo. O fallback de Client.end e callbacks
abandonados estão explicitamente fora da garantia e não foram exercitados nas
provas novas. Os registros observados demonstram encerramento cooperativo; não
demonstram tolerância a hang arbitrário/SIGKILL/crash.

## Provas autorais auditadas — não reexecutadas

Os seis stdout/stderr integrais coincidem com seus SHA-256; argv/cwd/exit/signal
foram conferidos. Todos exit0, signal:null, sem interrupção:

- Lint focal: zero warnings/errors nas três fontes.
- TypeScript **7.0.2** nativo: stdout/stderr vazios, exit0; showConfig com todos
  os flags rigorosos preservados, seis fontes pg-only; grafo sem Drizzle/Nest/src
  do produto. **Sem waiver**, não é typecheck integrado nem G3 PASS.
- Unitários: **42/42**, fail/skip/cancelled/todo0, conferidos no raw output.
- Lane real: exit0; **12 filhos**, incluindo **oito casos novos**, com exits
  esperados1/130/143, terminationSignal:null, failed:false e outputBytes0.
- Casos role acquire/release: workCalls0. Pool.query/lease/sinais: querySettled:true,
  SQLSTATE57014; Pool.query explicitReleases0; borrowers explícitos1. Observer
  acquire/release/end: HOST_OBSERVER_FAILED controlado, sem output/canário.
- **13 Pools** com poolEnded:true, leases0, clientes0 no trace de confirmação e
  confirmação anterior a docker-cleanup-start. Fases observer balanceadas, end
  único e final nos filhos com Pool.
- **14 containers +14 redes** distintos, IDs cruzados entre14 reports raw e
  finalAudit;28 checks de ausência registrados exit0 e todos absent:true. IDs/PIDs
  correspondem aos filhos;12 PIDs registrados ausentes no audit histórico.
- Preservados28 grupos e36 SQLSTATEs exatos:29×42501,3×23505,3×23503,1×22P02.
  Isto é conferência de não regressão registrada, sem nova investigação RLS.

**Limite da ausência histórica:** os comandos Docker finais preservam phase/exit,
não argv/stdout individuais. IDs/absent vêm dos reports e do resultado do supervisor
cujo source/hash foi auditado. Não consultei Docker agora nem afirmo ausência global
atual. Snapshot autoral está ausente; shared node_modules foi preservado segundo o
registro. O runtime usou **base sealed010**, não valida automaticamente extensão013
atual do harness.

## LOW010-CANCEL-PRECEDENCE-01 — LOW

**Owner:** Dev010. Local `rls-fixture.ts:85–88,147,156`; divergência com
`docs/implementation/010-host-cancellation-fix.md:48–49`.

O documento afirma CANCELLED quando houver cancelamento. Entretanto, se observer
end chama controller.abort() e lança sincronamente, `observe` grava
HOST_OBSERVER_FAILED dentro do finally. A linha156 usa `primary ??= 'CANCELLED'`,
portanto conserva HOST_OBSERVER_FAILED. O abort não atravessa o catch da linha116.

**Prova própria mínima:** avaliação isolada em VM dos fragmentos literais das
linhas85–88/156, removendo apenas a anotação de tipo do parâmetro; resultado
`{ primary: 'HOST_OBSERVER_FAILED', aborted: true }`, exit0. Nenhum import do
helper/pg/harness ou operação DB. Código exato e resultado preservados no JSON QA.

Impacto limitado à classificação/documentação: resultado permanece falho, Pool
confirmado e caminho de cleanup preservados; **não é reincidência do HIGH**.
Documentar a precedência real ou escolher explicitamente/testar prioridade de
CANCELLED nesse ponto. Não adicionar handler global para esconder falhas.

## Execuções e limites desta revisão

Somente Node26 absoluto e ferramentas de leitura. Sem instalação, gates raiz,
emissão, DB/Docker, reprodução15+37, leitura de009WIP ou de
`tests/host-cancellation.integration.ts` em escrita. Não escrevi regressão010;
continuo independente para QA final.

| Execução | Motivo | Exit |
| --- | --- | ---: |
| Node inline: shape/hash evidência e três sources | Conferir freeze recebido | 0 |
| Node inline: metadados/source do supervisor | Auditar derivação de provas e ownership; output de inspeção excessivo, sem falha de teste | 0 |
| Node inline: schema de raw reports/config/trace | Selecionar campos da conferência independente | 0 |
| `node docs/qa/QA010host-audit.mjs` | Hashes/raw logs/oracles/IDs/lifecycle; não executa código autoral | 0 |
| Node inline: fragmentos em VM | Finding novo LOW de precedência; não é rerun do helper | 0 |

Nenhum rerun de gate, retrabalho de prompt, subagente ou MCP midtask. Auditor não
criou TMP, recurso Docker ou subprocesso filho; **zero resíduos próprios**.

Aguardar regressão independente e AC/gates globais após freeze para fechar o HIGH.
Esta conclusão só pode ser reaproveitada para hashes iguais. Sem alterar story,
gates finais ou relatório autoral. **G3 parcial; G4/G5 sem waiver.** O componente
é harness privado, não executor SQL da biblioteca. HIGH009 continua fora desta
revisão e não foi marcado resolvido/Done.

**Memória consultada: sim — contexto da sessão e relatórios010 reaproveitados;
sem nova chamada MCP midtask.**

## Entregas da fase estática — hashes históricos

- `docs/qa/evidence/010-host-cancellation-fix-review.json`, SHA-256
  `5f4f0a1db74b99a023c10a237c022987ed911f9dc054f294aa7b773aa78b0bb2`.
- `docs/qa/QA010host-audit.mjs`, SHA-256
  `419ef27d29ad37a16c2e90f53fb1f56b843c6ea9be205b71d032e340af602d61`.
