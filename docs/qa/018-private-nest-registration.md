# QA018 — Registro Nest privado, freeze D1

## Veredito

**CONCERNS** — 06/11/2026, QA independente, rodada Q1. A correção elimina o claim
do DI e os gates executados não encontraram regressão no recorte exercitado.
Permanecem lacunas nas regressões obrigatórias A2/AC6 e uma divergência documental
de código de erro. Não há finding demonstrando bypass ou falha SQL/RLS. Não atesto
todos os ACs como completos; devolver os findings em lote ao coordenador.
Story permanece **Review**; nenhum produto, teste, configuração ou story foi editado.

## Findings

### Q1-F1 — MEDIUM — Matriz obrigatória request-scoped incompleta

- **Path/linhas:** `packages/tenancy/tests/nest-module.test.ts:305–324`, sobretudo
  `:316`. Requisito: `docs/decisions/0011-private-nest-registration.md:216–230`.
- O companion DEFAULT é somente `legacy-sync` para `legacy-async` REQUEST, ou
  `context-sync` para `context-async` REQUEST. O companion REQUEST reutiliza o mesmo
  modo. Portanto não foram exercitados REQUEST legacy/context contra **cada um dos
  quatro entrypoints DEFAULT**, nem REQUEST legacy + REQUEST context, nas duas
  ordens/com e sem proxy. A matriz regular de duplicados não substitui estes casos:
  suas dependências não sofrem scope bubbling.
- **Reprodução por inspeção/log existente:** `13-summary.json`, lista `di`: há 24
  casos `018 eager presence`, dos quais apenas oito com `request + default` e oito
  com `request + request`; os nomes não discriminam outro modo de companion porque
  ele não varia no source. Nenhum teste adicional foi executado pela QA.
- **Risco:** regressão de presença eager/duplicação em combinação mista ou async
  não é detectada pela suíte específica do finding A2. Não é prova de que essa
  combinação falha na implementação atual.
- **Ação:** completar a matriz descrita no ADR, mantendo oracles de erro exato,
  zero factory REQUEST/authorizer/callback/acquire e cleanup. AC2/AC5 parciais quanto
  a essa exigência de evidência.

### Q1-F2 — MEDIUM — Negativos não exercitam a fase de reserva/emissão

- **Path/linhas:** `packages/tenancy/tests/nest-module.test.ts:263–280`; contrato
  de evidência em `docs/decisions/0011-private-nest-registration.md:208–213`.
- Todos os quatro candidatos (`same-marker`, `different-marker`, `shape`,
  `forwarder`) são enviados a `register` **depois de bootstrap ativo**. Em
  `packages/tenancy/src/nest/module.ts:69–73,86–91`, `assertPending` recusa antes
  de examinar o candidato. São bons testes de invalidação do executor ativo, mas
  não discriminam aceitação indevida durante a fase ainda pendente.
- **Reprodução por controle de fluxo:** `app = await context(...)` em `:267`
  precede todas as chamadas negativas em `:274`. A inspeção da suíte também não
  encontrou `register` sem reserva, emissão repetida **antes de bind**, ou reserva
  idempotente do mesmo marker preservando o binding. O caso pendente novo cobre
  somente reserva de marker estrangeiro ou fechamento.
- **Risco:** um defeito futuro na emissão única/idempotência passaria por estes
  negativos ativos. A inspeção atual confirma comparação estrita e closure privada;
  não foi demonstrada concessão indevida atual.
- **Ação:** exercitar essas transições observando as definições privadas via
  metadata pública, sem novo export/testhook, sem admitir claims estruturais e sem
  mudar a confiança no container. AC6 tem evidência parcial.

### Q1-C1 — LOW — ADR descreve estado/código distintos do source

- **Paths/linhas:** `docs/decisions/0011-private-nest-registration.md:82–109,116`
  versus `packages/tenancy/src/nest/module.ts:49,83,86–91`.
- ADR distingue `reserved -> claimed`; source representa ambos como `claimed` e
  distingue emissão por `issued`. Isso pode ser equivalente, mas não está explicado.
  ADR também promete `TENANT_NEST_DUPLICATE_REGISTRATION` em `register` com marker
  diferente; source sempre retorna `TENANT_NEST_BINDING_INVALID` nessa via.
- **Reprodução estática:** `register` não contém lançamento de DUPLICATE; somente
  `reserve` contém. Registro DI legítimo distinto passa por `reserve`, portanto a
  matriz real de duplicados continua com o código correto.
- **Risco/ação:** precisão de contrato privado/documentação, sem falha funcional
  observada. Reconciliar intencionalmente desenho e implementação; não exigir
  alteração de produto apenas para renomear um estado equivalente.

## ACs e revisão do delta

| AC | Avaliação Q1 | Evidência/limite |
| --- | --- | --- |
| AC1 | Satisfeito no recorte | `module.ts:51–112,156–177,180–245`: binding criado na invocação do factory DB; não é output/injeção/export Nest. Registry guarda apenas estado/marker/issued, sem Pool/delegate/options. Arrows independem de receiver/identidade. RESERVATION é string DEFAULT e depende somente de REGISTRY/MARKER. Executor retorna apenas `transaction`. |
| AC2 | Parcial | Matriz regular ordered legacy/context × sync/async e configs iguais/diferentes recusada; reexport deduplicado e async aguardado uma vez/context. Falta a expansão request-scoped Q1-F1. Sem estado global ou `Symbol.for`. |
| AC3 | Satisfeito nos casos executados | Constructor/onModuleInit recusam sincronamente antes do delegate; pending failure/close não faz bind; factory throw/reject/invalid e incompleto têm erro exato; após close, CLOSED. Pool permanece consumer-owned. Não há atomicidade geral dos hooks. |
| AC4 | Satisfeito no recorte DI | Quatro entrypoints, mesmo DynamicModule em dois contexts, registry/executor distintos; invalidar e fechar A não invalida B. Em B, `transaction` chega à negação do authorizer, sem acquire. Não é prova SQL/ALS. |
| AC5 | Parcial | Proxies reais incluem registry e DB; métodos/hooks não precisam rebind, Promises só envolvidas após resolução. Duplicação, eager/closed, reexport e independência executados instrumentados. Baseline vermelha reaproveitada do principal, sem repetição. Matriz A2 ainda parcial. |
| AC6 | Parcial | Nenhuma API aceita claim externo; forwarding genuíno atua na closure original, mesmo com receiver B. Failed/closed preservados. Negativos ativos passam; falta discriminar emissão/reserva antes do bind, Q1-F2. |
| AC7 | Satisfeito para a rodada, ressalvados findings | Logs íntegros, freeze e cleanup abaixo; docs delimitam proxies confiáveis, sem promessa de sandbox, RLS ou artefato instalado novo. |

Fixture `instrumentation()` usa `Reflector.get` sobre metadata pública de módulos,
não `container`, `InstanceWrapper`, `ModuleRef` privado ou internals Nest. Modifica
somente `useFactory` relevante e restaura em `finally`, inclusive bootstrap rejeitado.
Execução serial no arquivo preserva o módulo estático compartilhado/deduplicação.
Registry e executor têm identidade nova (`new Proxy(value,{})`), com assertion de
own keys; reservation é observada como string. Recursos opacos não são proxied.
Não houve relaxamento de assertions antigas nem cast de inferência no delta.
Os casts de captura de configuração preservam o padrão anterior; gate de transação
mantém a assinatura concreta `TenantDatabase<R>`/`ContextDatabase<R,D,P>`.

## Comandos e resultados

Uma execução de cada gate, nesta ordem, em
`/Users/satanare/dev/rls-drizzle`, com PATH iniciado por
`/Users/satanare/.nvm/versions/node/v26.13.0/bin`. Todos sem signal/spawn error.
Raws JSON guardam **argv, cwd, UTC start/end, exit, stdout e stderr completos**.

| Comando | UTC início → fim | Exit | Resultado | Raw |
| --- | --- | ---: | --- | --- |
| `node --version` | Conforme raw | 0 | `v26.13.0` | `01-target-node-version.json` |
| `npm --version` | Conforme raw | 0 | `11.20.0` | `02-target-npm-version.json` |
| Leitura de manifests físicos | 19:10:59.823Z | — | common/core12.3.3; TS7.0.2; DrizzleRC.5; pg/@types8.23.1; mysql2 3.24.6; reflect-metadata0.2.2; rxjs7.8.2; oxlint1.91.0 | `03-physical-packages.json` |
| `npm run lint` | 19:11:57.079Z → 19:11:57.514Z | 0 | Sem warnings/erros; deny-warnings preservado | `06-lint.json` |
| `npm run typecheck` | 19:11:57.515Z → 19:12:00.125Z | **1** | **Native1, WAIVER_APPLIED; quatro exatos, zero inesperados. Não é TSC PASS.** | `07-typecheck.json`, `08-type-classification.json` |
| `npm test` | 19:12:00.130Z → 19:13:22.040Z | 0 | **1036/1036**, fail/cancelled/skipped/todo0; compile-checked original + node:test | `09-test.json` |
| `npm run build` | 19:13:22.049Z → 19:13:32.003Z | 0 | Wrapper0; checker1, emitter**2**, WAIVER_APPLIED; 58 outputs. Não é TSC PASS. | `10-build.json` |

Raws em [`evidence/018-private-nest-registration/`](evidence/018-private-nest-registration/).
Esse diretório é ignorado pelo Git atual (`git check-ignore` confirmou); os raws
estão preservados localmente, sem staging forçado ou mudança de ignore pela QA.
`13-summary.json` extrai resultados e hashes de streams, sem reexecutar produto.
Typecheck usa o classificador existente, por tupla física/posição/código/mensagem,
com multiplicidade1: Cockroach policies14:15/roles7:15 e Pg policies14:15/roles8:15,
todos TS2420. Strict/EOPT true, skipLibCheck false, sem noCheck/transpile/type stripping.
Preparações test/build mantiveram checker1/emitter2 e quatro diagnósticos exatos.
Os 16 negativos do executor foram removidos/reparados pelo pipeline original:
16 rejeições locais exatas por tentativa e quatro upstream; native1, ambas as lanes.
As fixtures de tipos Nest/context e demais negativos permaneceram byte-idênticos,
incluídos no checker completo, sem TS2578 novo. **Não** reexecutado smoke instalado
23+11 de stories anteriores, nem atribuída essa evidência instalada ao novo output.

### Contagem DI/proxy

- **96 testes do arquivo Nest DI**, todos aprovados, dentro dos1036; não houve rerun DI.
- **79 caminhos de teste com instrumentação instalada**, incluindo caminhos de falha;
  outros12 explicitamente sem proxy, quatro selectors pré-DI e um harness de cleanup.
  Essa contagem não é número de instâncias Proxy.
- **Quatro testes focais de proxy real**, um por entrypoint: cada um exige registry e
  executor proxied em dois contexts, contagens1+1 por context e identidades distintas.
  São **16 objetos proxied explicitamente contabilizados** nesses quatro testes,
  além das reservas primitivas e dos proxies produzidos no restante da suíte.
- Proxies simples sem traps, forwarding padrão e sem rebinding; hooks registry
  executados através deles. Não se certifica proxy hostil, Promise proxied,
  supressão de hooks, replay de factory ou manipulação do grafo.

## Freeze e cleanup

Snapshots completos antes/depois de **10093 inputs**: src/tests/scripts, manifests,
lock/configs rigorosas e arquivos físicos das dependências/compilador. Digest igual:
`f0879af3688fc0ce8903c65e1e7632626612e814156cc438eda9e2ad7fc044a6`.
Manifestos em `04-freeze-before.json` e `11-freeze-after.json`; `unchanged:true`.

| Input | SHA256 antes = depois |
| --- | --- |
| `packages/tenancy/src/nest/module.ts` | `9d5a6d526122510dc2748e6d29dd7de3615ffdead86797601f8d2ec591437ce8` |
| `packages/tenancy/tests/nest-module.test.ts` | `6a6c17f19de746fdef1f35ded3a4ea772f2f280dd557fa2933291c0f211c768b` |
| `package-lock.json` | `ced76dac9368d030dd8d4e58924743a26047130667516ce59191b8a688a9111f` |
| `tsconfig.base.json` | `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036` |

- `05-cleanup-before.json`/`12-cleanup-after.json`: nenhum diretório `012-inert-pool-*`
  ou prefixo018 no tmp real do processo; `.checked-lease` ausente antes/depois.
- Fixtures encerram apps obtidas em `finally`, Pools inertes uma única vez pelo
  owner e verificam `ended:true`/diretório ausente. Bootstrap rejeitado não entrega
  app ao chamador; nenhum recurso de conexão foi adquirido.
- Stagings/negative sandboxes das duas preparações confirmados ausentes na análise.
  Grupo runtime próprio pid/pgid13720 terminou com `groupEmpty:true`, sem escalada.
- Preservados outputs ignorados naturais `.test-dist`, `dist`, receipts e evidência
  `.checked-*`; não são resíduos de recursos externos. Nenhum resíduo alheio removido.
- Sem instalação, PostgreSQL, Docker, servidor HTTP, recurso remoto, CodeRabbit,
  subdelegação, commit/push/PR ou publicação. Build não valida pacote instalado/tarball.

## Registro das execuções da QA

| Execução | Motivo/classificação | Resultado |
| --- | --- | --- |
| Consulta/leitura e revisão estática | Novo delta D1; reaproveitar memória/documentação e baseline | Sem reexecutar probes históricos; paths inexistentes RTK/primeiro nome ADR foram falhas próprias de coleta, corrigidas pela leitura do ADR real. |
| Coletor inicial | **Falha própria**: PATH24 e manifest Drizzle via subpath não exportado | Parou antes dos gates; versões iniciais/raw de erro preservados. |
| Correção de coleta1 | **Falha própria**: ainda havia subpath não exportado em reflect-metadata | Runtime26 confirmado; parou antes dos gates; raw preservado. |
| Correção de coleta2 | **Falha própria**: timeout1000 na chamada background | Manifests capturados; nenhum gate iniciado/processo próprio restante; raw preservado. |
| Retomada do coletor, Q1 gates | Primeira e única execução de lint/typecheck/test/build no freeze | Reutilizou versões/manifests; raws completos e freeze idêntico. |
| Análise de raws e relatório | Extrair contagens/classificação/cleanup e consolidar findings reais de cobertura | Nenhum gate repetido; sem autocorreção. `git diff --check` também exit0. |

Nenhuma repetição de produto para obter verde. Falhas de instrumentação não foram
tratadas como findings da biblioteca nem ocultadas. Critério de parada atingido:
uma rodada de revisão e gates, com findings encaminhados em lote.

## Proveniência e documentação

**Memória consultada: sim** — briefing, handoff_list e busca018/RegistrationClaim;
reaproveitados resumo do coordenador,012/015–017 Done e limites ADR0010. Handoff de
outra frente não foi consumido. Baseline proxy/private-brand e claim-identity foi
aceita como evidência do principal descrita em
`docs/implementation/018-private-registration-execution.md:33–38`, não reproduzida
pela QA nem promovida a raw independente desta rodada.

**Documentação grounded-docs reaproveitada da tarefa atual:** Nest custom-providers,
lifecycle-events e execution-context/Reflector, common/core **12.3.3**, runtime
**26.13.0**, conferidos fisicamente. Nenhuma nova API externa foi implementada pela QA;
sem consulta redundante ou inferência de suporte geral a partir da documentação viva.
