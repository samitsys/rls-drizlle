# QA012 — revisão independente do overlay HTTP FINAL

**StaticFixAcceptedByHashPendingRuntime.** Os quatro findings TEST-012-01…04
estão **fechados somente estaticamente para o manifest abaixo**. Nenhum novo
finding acionável no delta dos dois corpos/lifetime arms revisados integralmente.
Não é NATIVE_PROVEN, autorização de execução/aplicação, QA-C/G4/G5 ou Done.

## Objeto selado e limites da retomada

- Manifest: `2583bb339a410d9a7fb7f59e4adad361d0f56af66e17675fc663e19e79bb19e8`.
- JSON FINAL autor:
  `79b1867fdee2dec34f68d21e72b25939dbe4d3e13c58b2af20ff01b34783e5b8`.
- Relatório FINAL lido:
  `4697e71b479765fcf7eefa1f09b108a5a6ed2135f06014071d476adf4cddc220`.
- Parent v2 `7201cad8…dfe699`/manifest `bc7b842a…73e19a` e os dois arquivos do QA
  anterior conferidos intactos por seus hashes integrais. A revisão anterior foi
  completa; este trabalho tem causa nova: dois sources alterados para os quatro
  findings e remoção do modelo de aquisição delegada, conforme despacho registrado
  pelo coordenador. Registro de coordenação não foi lido/alterado pelo QA.
- Nenhuma inspeção do candidato011 em escrita ou re-review de produção011/012,
  DI29, corpos estáveis, runner009 ou helpers completos.

Os quatro sources UTF-8 foram verificados **em memória**, com tamanhos, linhas,
hashs, manifest compacto, diffs `/dev/null` com prefixo `b/`, diffs v2→overlay e
parcial→atual. Baselines continuam ausentes, inclusive symlinks. Nenhum source foi
materializado. **70.693 bytes / 1.194 linhas** no manifest:

| Target em `packages/tenancy/tests/` | Estado | SHA-256 |
| --- | --- | --- |
| `nest-module.test.ts` | Igual ao v2; corpo não re-revisado | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` |
| `nest-http.integration.ts` | 281 linhas revisadas | `44ff9585f30e145b45ed53c75257462e925ce99bde3e4068c70c057abdc399f0` |
| `nest-contract.types.ts` | Igual ao v2;21 negativos reutilizados | `802daf18893d2f80cbb0647a722439e3cec8809cd92480076d37bf1169c93fd1` |
| `support/nest-http-app.ts` | 545 linhas revisadas | `cc7be50a89564a67bd023673107ed2b5318fad3b7a55b30598864c12485b17f8` |

`history.partialOverlay.evidenceUtf8` reconstrói exatamente
`0a74cfe421670c4233fe90fc7f884606ebbd77c3f68fed342b1626406e66a426`, manifest
`3f9bad68d7be7fe84c5e764ab26e3ea42ea46d45763ac821cffa0608e99ef10c`.
Seu relatório integral confere com
`792e463b63081ce5fb41f60199a8381861b473b8415a6af611c9b3e516094ea5`.
Snapshots parent v2 correspondem aos originais; seu record imutável mantém v1 e
raws. A abordagem supervisor/bridge do parcial é histórica, não requisito atual.

## Disposição por finding — números de linha do sourceUtf8 atual

### TEST-012-01 — fechamento estático aceito

`support/nest-http-app.ts:43–57,356–363`:

- `nativeState` reconhece `pg.DatabaseError` público e atravessa somente
  `DrizzleQueryError.cause` público, em até cinco nós, com Set anticiclo.
- Objetos apenas com `code`, Error estrangeiro e AggregateError permanecem opacos;
  não há busca em mensagens/árvores arbitrárias nem aceitação de timeout de rede.
- A unidade slow só registra sucesso do oracle para **57014 exato**. Os casos
  `nest-http.integration.ts:203–231` continuam exigindo esse valor após a unidade.

Resolve o nível errado do código SQLSTATE; a compatibilidade real das imports e
da classificação aguarda checker/runtime do novo grafo, não foi simulada.

### TEST-012-02 — fechamento estático aceito

`support/nest-http-app.ts:123–185,287–300,314–354,392–394` e integração
`:29–33,131–136,164–172`:

- Ticket privado é associado uma vez à action e ao IncomingMessage; request ou
  rota diferente não satisfaz o witness. O ticket é removido após as assertions.
- Cross exige estágio de insert B e42501. SQL-error exige RETURNING literal
  confirmado antes da divisão e22012. Rollback/reject exigem write confirmado
  antes do primário privado; reject também comprova a rejeição em microtask aguardada.
- Callback, rejeição da transação e filter devem observar o mesmo objeto de erro.
  Primário substituído, erro antecipado, fault errado ou500 isolado não satisfazem
  esses predicados. Identity/preflight que falhe antes da região instrumentada
  deixa o witness incompleto e falha, em vez de gerar prova falsa.
- Witness/erro não são serializados. Permanecem500 redigido, dados A/B literais e
  oracle independente18 após cada cenário; não se substituiu G4 por esses marcadores.

Sem novo hook/API de produção ou fake SQL. A fronteira de causa agora está nas
assertions do teste; não significa contraprova ou rollback nativo executado.

### TEST-012-03 — fechamento estático aceito

Integração `:203–231`; helper `:465–479,504–527`:

- Abort exige signal inicialmente não abortado, decisão deliberada depois de NOTICE
  e erro público Node `AbortError`/`ABORT_ERR`. Rejeição anterior/reset/deadline não
  satisfazem o predicate; `client` tem handler imediato, mas o resultado é exigido.
- A Promise HTTP só resolve/rejeita no evento público `ClientRequest.close`, com
  outcome discriminado; response end/error não são confundidos com socket drenado.
- Listener vem de `getHttpServer()` como unknown validado por `instanceof Server`.
  Após close aguardado, exige evento `close`, `listening === false` e `address() === null`.
  Não se usa mais uma rejeição de request como prova de servidor ausente.
- Casos conservam unblock/await dos ramos. Cleanup normal drena work, aguarda close,
  confirma listener e clientes HTTP antes de marcar o owner fechado.

### TEST-012-04 HIGH — causa removida, fechamento somente estático

Integração `:35–71,236–281`; helper `:427–502`:

- Não há `process.send`, listener IPC, child adquirente, ACK tardio, novo supervisor
  ou bridge no source atual. `HttpFixture` é a fixture real, com **somente cleanup
  override**; não sobrescreve acquire nem simula private IDs/ownership.
- A mesma instância é construída antes de `executeRlsFixture`; a identidade do
  contexto é conferida. Intenções/reconciliação de aquisição parcial ficam no objeto
  real e no finally já existente, sem transferência de ownership por mensagem.
- Conferência focal nos snapshots imutáveis do parent012: harness
  `773ad2ac…6dba9a`, linhas236–251 e545–568; host helper `58f87875…24aae`,
  linhas89–116 e150–155. Eles mantêm intenção antes de create, reconciliação exata
  e validação privada de ownership/topologia; Pool de controle fecha antes de
  `fixture.cleanup()`. Não se reabriu sua implementação.
- `owner.closed` é marcado somente se não houver erro de cleanup, trabalho ativo
  ou HTTP não quiescente, e após Pool.end único, remove events/contagens/waiters
  zerados. Erro de drain/close/remove mantém a guarda e recusa teardown Docker.
- Import estático de ExpressAdapter faz ausência do peer falhar antes do main/
  aquisição; `NestFactory.create` recebe o adapter explícito e `abortOnError:false`.
  Adapter permanece referenciado para inspecionar/fechar servidor público quando
  create rejeita antes de devolver app. Listen ainda pendente após deadline é
  residual, mesmo se o servidor parecer fechado naquele instante.
- `usingCleanup` mantém primário e cleanup distintos/agregados, inclusive motivos
  primitivos; finally não substitui tudo por um novo erro. O catch de topo apenas
  redige a saída e define exit1. `local.dispose()` é aguardado, scope é removido em
  finally e cancelamento tardio não recebe sucesso.
- Matriz permanece com26 cenários obrigatórios antes do retorno ao helper. Pool de
  controle não vira Pool da biblioteca. O antigo quinto target supervisor está ausente.

A causa do HIGH era a janela sem ownership recuperável **no processo que seguia
vivo para supervisionar outro child adquirente**. Esse modelo deixou de existir.
Não se exige novo supervisor por inércia nem recuperação universal de SIGKILL/crash
do próprio owner, que não é prometida pelo baseline004/010. Limites de hooks e
Promises não cooperativos permanecem: deadline não cancela; residual falha e bloqueia
teardown. Isso não demonstra limpeza de sinais/runtime nativo, não altera runner009
e não resolve por implicação o HIGH/fix011 de outro owner.

## Pendências que o aceite estático não remove

1. **NoEmit do overlay PENDING**, explicitamente não executado. A v2 histórica teve
   native1/exact7/zero novos/zeroTS2578; não é resultado das novas fontes nem PASS.
2. `@nestjs/platform-express@12.3.3` exato é novo peer real na closure do helper.
   Aquisição/admissão, tipos e runtime continuam por validar. DI/type bodies iguais
   não tornam o programa igual: **não transferir automaticamente o resultado29 DI
   informado pelo coordenador**, nem21 negativos, para essa closure nova.
3. Rebase na NEWBASE011 FINAL completa, segurança SQL e permissões de runtime/apply
   continuam a cargo dos owners/coordenador. O primeiro G4 interrompido por
   instrumentação do setter não foi investigado nem usado como finding deste delta.
4. HTTP/PG26, transporte, listener/Pool close, setup parcial/sinais e oracles reais
   precisam de execução futura autorizada. QA-C/G4/G5 seguem próprios; AC3 sem aceite.

## Execuções e cleanup

- Leitura do relatório FINAL e extração do corpo integração: `python3 -`, exit0.
- Extração do helper incluiu metadata com snapshots aninhados e foi truncada pelo
  tool. **Falha própria de instrumentação**, não finding: corrigida a seleção do
  mesmo raw para duas faixas do helper, ambas exit0, sem reexecutar código/testes.
- Leitor validado SHA/UTF-8/difflib, com prefixos já conhecidos: exit0; quatro sources,
  três espécies de diff, manifest, archives e quatro inputs v2/QA intactos. Targets
  reais/symlinks e TMP autor ausentes. Nenhum parser TypeScript/JS ou compilador.
- Comparação textual de regiões preservadas contra o parcial: exit0; nativeState,
  witnesses, controller, transporte e todos26 corpos de casos iguais ao parcial
  fechado. Eles foram revisados agora contra os findings v2, não presumidos aprovados
  pela existência do parcial. Tipos/unit bodies não re-revisados.
- Validação final dos dois artefatos QA: parse/formato/hashes apenas; não gate.

Motivo da execução: **finding**, com delta registrado antes do despacho. Não há
retrabalho de prompt nesta retomada. Escrita só neste relatório e no
[JSON próprio](evidence/012-http-test-fixes-review.json); coordenação, QA anterior,
autor, stories, manifests, helpers e outputs compartilhados não foram alterados.

TMP/test children/apps/Pools/listeners/DB criados pelo QA: **0**. Comandos readonly
aguardados; TMP autor confirmado ausente. Sem PID scan/monitor, resgate ou limpeza
de recursos alheios; resíduos próprios: **0**.

**Memória consultada: sim — resumo coordenador, sessão e FINALs reaproveitados.**
Sem MCP/subagentes, install, DI/HTTP/DB/TSC, emissão ou apply nesta revisão.
