# TestAuthor012 — overlay de correções HTTP

**STAGED_ONLY_HARNESS_REUSE_AUTHORED_NOT_QA.** Wiring HTTP autorado com um único
owner real e o harness004/010 existente. Os quatro findings, incluindo o HIGH,
**aguardam revisão independente consolidada**. Não é TESTS PASS, fechamento de
finding, apply ou autorização de runtime. NoEmit continua PENDING.

## Proveniência e ownership

- Lote completo: [QA estático](../qa/012-staged-http-tests-static-review.md), JSON
  SHA-256 `db9e61c0ce71bf4fc6d7df45b3d2fb7d4196f4aa9de367ec4ed48d2c3a72fec0`.
- Parent v2 imutável: `evidence/012-staged-http-tests.json`, SHA-256
  `7201cad8af04a113df4632fdd6d5de807da4aa9c56446dc4392a691dc7dfe699`;
  manifesto `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`.
- Escritas no checkout somente neste relatório e em
  [evidence/012-http-test-fixes.json](evidence/012-http-test-fixes.json).
  Os registros v2 usados pela execução DI independente não foram alterados.
- Produção011/012, helpers010, stories, plano, gates e arquivos de outros owners
  não foram modificados. Sem novo rebase de produção: não houve checker/SQL
  integrado. Um futuro checker deve usar a NEWBASE011 do observer FINAL completa.
- Continuação registrada previamente pelo coordenador em
  `.aiox/integrated-execution.json#coordination.fronts/nest-http-harness-reuse`:
  execução anterior `3f9bad68`, HIGH aberto, insuficiência e critério de parada
  conferidos. Este autor **não escreveu no registro de coordenação**.
- O overlay parcial `3f9bad68…` e seu relatório anterior foram preservados
  **integralmente** em `history.partialOverlay`, com UTF-8, hashes e histórico
  original. Suas exigências de supervisor/bridge descrevem a abordagem substituída.

## Correções candidatas — ainda sem revisão independente

### TEST-012-01 — causa SQLSTATE

`nativeState` aceita `pg.DatabaseError` público e atravessa apenas
`DrizzleQueryError.cause` público. Limite de cinco nós, proteção contra ciclos e
`AggregateError`/causas estrangeiras opacos. Não lê mensagens como evidência,
não aceita objetos apenas com `code` nem trata rejeição de transporte como SQLSTATE.
Abort/close continuam exigindo **57014 exato** depois da unidade SQL real.

### TEST-012-02 — witnesses por request e rota

Ticket de uso único da fixture associa action e `IncomingMessage` a um witness
privado. Falha anterior à etapa anunciada não satisfaz o witness:

- **cross:** etapa de tentativa de insert B sob acesso A e causa **42501**;
- **rollback:** insert/returning conferido contra a tupla literal
  `{ tenantId: 'A', id: 41, value: run + '_http_temp' }` antes do throw;
- **sql-error:** mesmo write confirmado antes da divisão e causa **22012**;
- **reject:** mesmo write antes de rejeição em microtask explicitamente aguardada.

Callback, rejeição da transação e filter HTTP precisam observar o **mesmo objeto
de erro**. Rollback/reject também exigem identidade do sentinel privado, não apenas
mensagem. Witnesses/erros não entram na resposta ou IPC; assertions do witness
usam booleanos e mensagens fixas. O caso de reject com B concorrente também foi
atualizado. Permanecem necessários500 redigido, dados A/B fixos e oracle fechado18.

### TEST-012-03 — transporte e fechamento públicos

Abort exige signal inicialmente não abortado, abort deliberado após a barreira
NOTICE/SQL-active e signal confirmado, com erro público Node
`name === 'AbortError'`/`code === 'ABORT_ERR'`. Reset/deadline/erro genérico falham.
Rejeições são observadas imediatamente; o helper HTTP só liquida após o evento
público `ClientRequest.close`.

Depois de `app.close()` aguardado, a prova usa o servidor público retornado por
`getHttpServer()`, recebido como `unknown` e validado por `instanceof node:http.Server`:
evento `close`, `listening === false` e `address() === null`. A antiga aceitação de
qualquer rejeição de request foi removida. O cleanup de cada app também exige essa
evidência. Sem inspeção de container/socket privado, cast ou patch de driver.

As funções de reconhecimento SQLSTATE, witnesses, corpo do controller, helper
HTTP de transporte e **todos os corpos dos cenários** permanecem byte a byte
iguais ao overlay parcial. A continuação mudou o wiring e as guardas de lifetime,
não reabriu os três MEDIUM.

## TEST-012-04 — reuso do harness, candidato à revisão

Não há novo supervisor, child de aquisição, monitor, bridge ou IPC. O `main`
autorado exige Node26.13.0 e `--012-http-runtime-authorized`, usa `signalScope` e
`localDocker`, constrói a fixture real **antes** da aquisição e chama:

```ts
const fixture = new HttpFixture(local.docker, scope.signal);
const result = await executeRlsFixture(fixture, async context => {
  const records = await runHttpMatrix(context.fixture, owners);
  // Assertions exigem os26 cenários e encerramento de todos os owners.
});
```

`HttpFixture` é uma instância real de `PostgresFixture`: a única extensão é uma
guarda no método público `cleanup()`, que recusa teardown se algum app owner não
tiver encerramento confirmado. **Não sobrescreve acquire nem reimplementa
ownership.** O mesmo objeto conserva as intenções privadas antes de create e é
limpo pelo `finally` original, inclusive em falha parcial anterior ao callback.
Não há IDs recebidos de outro processo como autorização de remoção.

Contratos read-only reutilizados e hashados:

- `postgres-harness.ts:236–251,545–568`: intenções antes de create e reconciliação
  exata, com validação de ownership/labels/topologia, sem adoção de IDs arbitrários;
- `rls-fixture.ts:89–116,150–155`: setup e callback com a mesma fixture; `finally`
  fecha o Pool de controle e só então chama `fixture.cleanup()`;
- `localDocker`, `signalScope`, `endpoint()` e oracle fechado18 permanecem os reais.

### Lifetime HTTP dentro do callback

Cada cenário mantém Pools próprios max1/max2 criados do endpoint validado. O Pool
de controle010 **não** é injetado como Pool da biblioteca. O cleanup desbloca e
aguarda trabalho, encerra app/listener, aguarda clientes HTTP e fecha o Pool próprio
exatamente uma vez, incluindo eventos `remove`, contagens e waiters zerados.
`owner.closed` só é marcado depois de **todas** essas confirmações, não apenas
`pool.end()`. Falha de cleanup mantém o owner não confirmado e bloqueia a remoção
Docker pelo `finally` original. Não transforma residual em sucesso.

O adapter é explicitamente `new ExpressAdapter()`, com import estático de
**`@nestjs/platform-express@12.3.3`** e `abortOnError:false`. Missing module falha
antes do corpo da lane/adquirir Docker, sem o default loader fatal. Nenhum manifest
ou lock raiz foi alterado; instalação pinada e tipos desse peer ficam para admissão
futura, não foram simulados.

A referência pública ao adapter é retida também se `create()` rejeitar antes de
retornar o app. Setup parcial usa fechamento/estado público do servidor. Uma
continuação `listen()` ainda pendente após deadline permanece residual: `bounded`
não cancela a operação e não autoriza declarar quiescência. `local.dispose()` e
`scope.dispose()` ficam nos cleanups aguardados; cancelamento tardio ainda falha.

O bloqueio `SUPERVISOR_PENDING` foi substituído pelo wiring real acima. A matriz
continua com26 cenários esperados, sem skip/todo/export de bypass. Falha produz
somente `HTTP012_FAILED` e exitCode1, sem SQL/credenciais/erros/IDs serializados.
Scripts009, seleção da lane pelo runner e helpers010 não foram modificados.

**Limite mantido:** trabalho/soft signals e cleanup limitado do harness existente.
Não se promete recuperar Docker após SIGKILL/crash do próprio owner, nem cancelar
hooks/Promises não cooperativos. Residual impede teardown e falha a execução.
O runner009 existente continua responsável pelo grupo da lane; nenhum novo
process-group manager foi criado. O quinto target `support/nest-http-supervisor.ts`
continua ausente. A revisão independente, não o autor, decide o fechamento do HIGH.

## Overlay reconstruível

Manifesto: `2583bb339a410d9a7fb7f59e4adad361d0f56af66e17675fc663e19e79bb19e8`.

| Target futuro em `packages/tenancy/tests/` | SHA-256 |
| --- | --- |
| `nest-module.test.ts` — inalterado | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` |
| `nest-http.integration.ts` | `44ff9585f30e145b45ed53c75257462e925ce99bde3e4068c70c057abdc399f0` |
| `nest-contract.types.ts` — inalterado | `802daf18893d2f80cbb0647a722439e3cec8809cd92480076d37bf1169c93fd1` |
| `support/nest-http-app.ts` | `cc7be50a89564a67bd023673107ed2b5318fad3b7a55b30598864c12485b17f8` |

JSON SHA-256: `79b1867fdee2dec34f68d21e72b25939dbe4d3e13c58b2af20ff01b34783e5b8`.
Contém fontes UTF-8, baselines ausentes, diffs desde `/dev/null`, parent v2 e overlay
parcial anterior, manifesto e histórico integral. A evidência parcial original de
SHA `0a74cfe4…66a426` e seu relatório completo estão preservados por hash; a v2
imutável conserva seus logs de tipos/v1. Nenhum log antigo foi reatribuído à fonte nova.

## Verificações, ledger e cleanup

**NoEmit do overlay: PENDING, deliberadamente adiado.** O resultado histórico
native1/exact7 da v2 não é resultado destas fontes alteradas. Nenhuma instalação,
JS, emissão, DI, HTTP, PostgreSQL, Docker, teste ou gate raiz foi executado.
Node26.13.0/TS7.0.2/RC5/pg8.23.1/Nest12.3.3 continuam alvos, não provas desta fase.

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Python de materialização | HIGH04 ainda aberto; preservar overlay/relatório integrais e reconstruir quatro fontes | exit0 |
| Leituras/patches em TMP | Reusar harness e adapter público, sem novo nível de supervisão; `finding` | Somente dois corpos alterados |
| Lookup opcional de declaration local | Path de `node_modules/@nestjs/core` ausente; evidência local indisponível, não finding do produto | Sem instalação/reteste |
| Python de selagem | Mesmo leitor SHA/UTF-8/difflib; conservar fontes e cleanup próprio, sem subprocesso/monitor | exit0 |
| Python de conferência final | Hashs/diffs/histórico integral/21 negativos/hunks MEDIUM/helpers/TMP/PID/targets; não gate | exit0 |

Não houve repetição de teste/checker/gate por instrumentação ou retrabalho de prompt.
O ledger anterior está no histórico, sem rerun. Unitários e tipos byte a byte;
**21 negativos preservados**, sem nova alegação de consumo/TS2578 ou nominalidade.
Reuso dos29 DI depende de qualificar o grafo: o helper e o peer estático mudaram,
embora o corpo DI esteja intacto. Não se transfere o PASS de inputs anteriores.

TMP novo `012-http-reuse-61hdki3q` removido **depois** de serializar fontes, diffs
e histórico; ausência verificada na mesma execução. Nenhum subprocesso de código,
Node/npm/TSC/teste, PGID próprio, listener, Pool ou Docker/DB foi criado.
O serializador Python PID76405 terminou e sua ausência foi conferida; não foi
criado `ps`/monitor novo. O PGID compartilhado do harness é só metadata, não grupo
owned ou alvo de sinal/claim de ausência. Quatro targets reais e supervisor ainda
ausentes. V2, QA e helpers conferidos intactos; coordenação somente lida.

Story012 sem transição por este autor; AC3 sem aceite, findings aguardam QA,
runtime HTTP ainda NO-GO até segurança/admissão/aplicação autorizadas.
G3 parcial7 **não é PASS**; G4/G5 sem waiver. Nenhuma autoaprovação.

**Memória consultada: sim — contexto/checkpoint, v2 e lote QA completo
reaproveitados;009/010 não reexecutados. Sem MCP midtask ou subagentes.**
