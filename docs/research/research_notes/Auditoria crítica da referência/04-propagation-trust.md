# P4 — Propagação HTTP/Kafka/Bull/BullMQ/gRPC, Redis e fronteiras de confiança

## 1. O que é implementado e onde termina a confiança da referência?

### Takeaway

A referência fornece **codecs de carrier e restauração de ALS**, não autenticação de producers nem autorização de membership para RPC. Mensagens sem tenant continuam por padrão; um ID com formato válido não prova origem ou permissão. A própria implementação delega essa fronteira à aplicação. Fontes: [contrato RPC][I-contract], [fluxo de consumo][I-consume], [reprodução de carrier fabricado][N].

### Cited Findings

#### Baseline e escopo verificáveis

- Snapshot consultado somente para leitura: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-baseline-20261104-ue5xdf6d/reference`. `git log -1 --format='%H%n%s'` retornou `81f97585b706289709ed51a68e242cc78e1c02fe` / `fix: prepare tenancy 0.16.3 release`; `git status --porcelain=v1` retornou vazio. Conferência posterior, `2026-11-04T13:13:16.276Z`, usou `git rev-parse HEAD` e `git status --porcelain=v1 --untracked-files=all`: mesmo SHA e status `""`. `package.json` foi lido integralmente e declara **0.16.3**. Fontes: [manifesto fixado][PKG], registro dos comandos na seção 2 e [ledger P4][L].
- **Todos os links de código/teste desta nota estão fixados nesse SHA**, inclusive quando a tabela usa rótulo curto. Ownership concluído: **16/16 paths, 88.031 bytes, 2.545 linhas**; sete arquivos `src`, oito arquivos de teste e um runner. Foram lidos ainda 14 arquivos de apoio da referência, 1.054 linhas; total de referência efetivamente lida por P4: **30 arquivos / 3.599 linhas**, sem contar notas/instruções locais. O teste de 1.152 linhas foi lido em `1–400`, `401–800`, `801–1152`, cobrindo EOF sem lacunas. Fontes: [partição][PART], [ledger com ranges][L].
- Foram lidos primeiro o `researcher.md` delegado, depois `AGENTS.md` local e a Constitution; a raiz não tem README nem Git, e o README existente do website foi lido. Não há `docs/architecture.md` ou `docs/decisions/` no estado conferido. `/Users/satanare/RTK.md` retornou `File not found`. Nenhum conteúdo de `.env`/segredos foi aberto. Fontes: [regras locais][LOCAL], [baseline de reconhecimento][BASE], [README do website][WEBREADME].

#### Outbound: helpers explícitos, não interceptação automática de producers

| Transporte | Carrier e contrato efetivo | Sem contexto / bypass | Mutação e conflito | Evidência |
| --- | --- | --- | --- | --- |
| HTTP | `HttpTenantPropagator.getHeaders()` ou `propagateTenantHeaders()` retorna `{ 'X-Tenant-Id': id }`; nome configurável; o segundo lê ALS estático | Retorna `{}`; não rejeita nem remove header prévio de um objeto que a aplicação depois combine | Objeto novo; a aplicação define ordem do spread e destino da chamada. Não instala interceptor axios/fetch ou autenticação S2S | [classe][H], [helper][P], [testes de objetos][HT] e [PT] |
| Bull/BullMQ | `inject(jobData)` / `extract(jobData)`; key default `__tenantId`, configurável | Retorna **o mesmo jobData**, inclusive se já tem tenant; diagnóstico opcional pode interromper com `throw` | Com ALS, clone raso; conflito entre campo existente e tenant atual lança; valor igual é permitido | [fonte][B], [unit][BT], N03/N04/N10 [executados][N] |
| Kafka | `inject(message)` / `extract(message)` e `getHeaders()`; key default **exata** `X-Tenant-Id`; string ou Buffer UTF-8 | Retorna **a mesma mensagem** com headers antigos quando não há contexto; `getHeaders()` retorna `{}`; diagnóstico opcional | Com ALS, clones rasos de mensagem/headers; sobrescreve silenciosamente o header tenant existente | [fonte][K], [unit][KT], N03/N04 [executados][N] |
| gRPC | `inject(metadata)` / `extract(metadata)` por tipo estrutural `set/get`; key default `x-tenant-id`; string ou Buffer | Devolve **a mesma metadata**, preservando valores prévios; diagnóstico opcional | `set` modifica o objeto original e sobrescreve. Na extração, **só o primeiro valor** conta; primeiro vazio não procura um segundo válido | [fonte][G], [mock Map e testes][GT], N03–N05 [executados][N] |

- `inject` não faz validação de formato em nenhum desses carriers; extrair string não vazia também não valida origem, membership ou vínculo com conteúdo do payload. A interface de carrier documenta expressamente o retorno inalterado sem contexto. Fontes: [contrato][CARRIER], [Bull][B], [Kafka][K], [gRPC][G].
- **Reuso sem contexto:** N03 confirmou `old-a` preservado em Bull/Kafka/gRPC fora de ALS e dentro de `runWithoutTenant()`. Um objeto HTTP `{ 'X-Tenant-Id': 'old-a', ...propagateTenantHeaders() }` também manteve `old-a`. Portanto, “não propagar quando não há contexto” não significa higienizar um carrier já marcado. Não houve envio em rede nesse teste. Fontes: [N03][N], [branches sem contexto][B] / [K] / [G] / [P].
- **Reuso mutável:** N04 confirmou que duas referências à mesma metadata, injetadas em A e depois B, passam a extrair B. Isso demonstra aliasing local, não como um cliente gRPC real serializa metadata em chamadas concorrentes. Kafka clona/overwrite; Bull rejeita conflito. Fontes: [N04][N], [G], [K], [B].
- Não existe seleção de serviço de destino confiável, credencial, assinatura, TLS, ACL ou identidade de producer nessas APIs. Os exemplos chamam explicitamente `queue.add`, `producer.send` e `.inject`; o helper não impede que a aplicação use um producer cru e pule a injeção. Fontes: [Bull exemplo e implementação][B-all], [Kafka exemplo e implementação][K-all], [gRPC][G-all], [HTTP][H].

#### Inbound RPC: configuração, ausência, formato e precedência

- O interceptor processa somente `ExecutionContext.getType() === 'rpc'`. Para HTTP retorna diretamente `next.handle()`, preservando a responsabilidade do middleware/guard HTTP; tipos não RPC, como `ws`, também passam sem enforcement por esse interceptor. Fontes: [código][I-extract], [testes HTTP][IT-http], [teste `ws`][IT-shape].
- Com `transport` explícito, Kafka lê `ctx.getMessage().headers[key]`; gRPC lê `ctx.get(key)`; Bull lê **`rpc.getData()` diretamente**, não `job.data` automaticamente. Sem `transport`, a precedência é **Kafka `getMessage()` → gRPC `get/set()` → Bull quando a key existe no data**. Não há comparação entre carriers concorrentes nem fallback para outra fonte após reconhecer uma forma sem valor. Fontes: [extração/detecção][I-extract], [testes de shape][IT-shape], N05 [executado][N].
- Keys de Kafka/Bull são acessos de propriedade exatos. N05 confirmou `x-tenant-id` não reconhecido pelo Kafka configurado para `X-Tenant-Id`, primeiro gRPC prevalecendo, prioridade Kafka anulando valores Bull/gRPC da forma ambígua e `TypeError` síncrono ao aplicar modo Kafka a um contexto sem `getMessage`. Isso é configuração/shape mockado; não houve tentativa de pacote malformado em broker real. Fontes: [constants][CONST], [I-extract], [N05][N].
- `undefined`, `''`, Buffer vazio e valores de tipo incompatível viram ausência; strings com whitespace permanecem não vazias. N02 confirmou, nos três transports, handler chamado com tenant `null` e validador **não chamado** para `undefined`, `''` e `42`; whitespace foi aceito sem validador. Fontes: [I-extract], [IT-val], [IT-shape], [N02][N].
- `validateTenantId` é **opt-in** em RPC durante 0.x. Quando informado, é executado em contexto vazio, aceita boolean/Promise e só depois estabelece o tenant: `false` produz `BadRequestException('Invalid tenant ID format')`; throw/rejected Promise original é propagado, sem handler. Diagnóstico inválido não inclui o ID. Validador recebe apenas `tenantId`, não principal, carrier, contexto de autenticação ou recurso. Fontes: [contrato do callback][VALIDATOR], [I-contract], [I-validate], [IT-val], N09 [executado][N].
- A opção de validação não torna ausência obrigatória: o branch sem tenant ocorre antes dela. O padrão também não é `missingContext: throw`: diagnósticos são opcionais e a policy default é `ignore`. `warn` observa e continua; `throw` interrompe. Em consumo ausente com transport reconhecido, `throw` acontece **sincronamente em `intercept()`**, antes de criar/subscrever o Observable; validação falsa/rejeição ocorre no stream. Fontes: [I-consume], [DIAG], [IT-explicit], N02/N10 [executados][N].
- **Armadilha do fallback:** mesmo fornecendo diagnóstico com `policy: 'throw'`, RPC sem shape classificável continua em contexto vazio, sem reportar. N12 reproduziu payload Bull-like sem `__tenantId`, sem transport explícito: `handlerRan: true`, `reports: 0`, tenant `null`. O diagnóstico não recebe transport porque a detecção precisa da própria key ausente. Fontes: [I-consume], [I-extract], [N12][N].

#### Autenticação da origem, autorização e ownership

- O comentário do interceptor declara que extração/validação de formato **não autentica producer nem autoriza o tenant**. A implementação não contém callback `authorize`/membership; `TenancyGuard` retorna `true` para RPC. N01 mostrou carrier fabricado para Kafka/Bull/gRPC chegando ao handler inclusive com validator de formato aceitando um UUID-like. A reprodução prova ausência desse gate nos componentes isolados, **não acesso indevido a PostgreSQL nem invasão de Kafka/gRPC/Redis configurados por uma aplicação**. Fontes: [I-contract], [GUARD], [I-validate], [N01][N].
- HTTP tem capacidades distintas: `onTenantResolved(tenantId, request)` é awaited antes de `next()`, dentro de ALS, e pode fazer membership/abortar com erro; `crossCheck` compara uma segunda fonte, mas é opcional, `required` default `false`, e pode usar `onFailed: 'log'`. Igualdade de dois IDs não verifica a autenticidade das fontes. O guard HTTP só exige presença. Esses hooks HTTP não são invocados pelo interceptor RPC. Fontes: [opções HTTP][OPTIONS], [middleware][MW], [GUARD], [I-consume].
- `TenantContextDiagnostics.onMissing` é **observacional**, não callback de autorização: erros/rejeições são observados e contidos, sem aguardar conclusão para decidir policy. N08 confirmou que uma rejeição `not-authorized` em hook com `warn` foi logada e o handler rodou sem tenant. Não transportar uma regra de membership para esse hook esperando bloqueio. Fontes: [DIAG], [N08][N].
- Ownership requerido na adaptação: autenticar principal/origem e autorizar a alegação de tenant é responsabilidade de uma fronteira explícita da aplicação ou integração, antes de trabalho protegido. Para RPC, a referência oferece aviso documental, mas não contrato executável integrado de proveniência/membership. Confiar apenas em ALS ou em ACL de tópico/queue como se provassem membership de cada tenant seria inferência adicional, não capacidade demonstrada pela referência. Fontes: [I-contract], [I-consume], [LOCAL].

### Inferences

- Uma aplicação que aceite producers não confiáveis ou reutilize envelopes sem gate próprio **pode** transformar alegações em ALS. A necessidade de estabelecer esse gate é comprovada; explorabilidade de uma aplicação específica depende de credenciais, ACLs, processamento e queries que P4 não recebeu/não executou. Fontes: [N01/N03][N], [I-contract].
- O transporte deve ser explicitamente escolhido numa adaptação fail-closed: o fallback reconhece formas, não confiança, e pode impedir até o diagnóstico de ausência. Isso é recomendação preliminar, não decisão arquitetural aprovada. Fontes: [N05/N12][N], [I-extract].
- RLS não autentica producer nem corrige um tenant falso já escolhido. A adaptação Drizzle precisa de tenant autorizado e **transação/conexão explícita** para o contexto SQL; nenhum carrier ou interceptor P4 estabelece isso. Fontes: [I-consume], [B], [K], [G], [requisitos de segurança locais][LOCAL].

### Gaps

- Não há nesta partição prova de autenticação Kafka/gRPC, ACL Redis por producer, membership por mensagem ou rejeição de um producer credenciado mas não autorizado para outro tenant. O teste Redis só rejeita job **sem** ID, não job com ID falso; o RPC unit usa objetos sem identidade de origem. Fontes: [RTEST], [IT-shape], [N01][N].
- O comentário/exemplo de “Bull processor + `@UseInterceptors`” não é prova de que `@nestjs/bull`/`@nestjs/bullmq` atravesse esse pipeline. A fonte espera shape RPC e o único Worker real desta partição usa `extract` + `context.run` manual. A efetiva ligação Nest queues/interceptor permanece **não demonstrada**, não foi declarada defeito reproduzido de Nest. Fontes: [I-contract], [I-extract], [RTEST].

## 2. O que está testado, o que foi executado e quais são os limites assíncronos?

### Takeaway

Há boa cobertura unitária de ALS/RxJS com mocks e uma integração BullMQ/Redis presente, mas ela não prova binding Nest nem Kafka/gRPC real. P4 executou **12 probes nativos** em Node **v26.13.0**, sem serviço externo: confirmaram restauração de contexto para fontes cold, mas também um limite reproduzível para emissões hot externas. Fontes: [unit do interceptor][IT-als], [integração presente][RTEST], [resultado nativo completo][N].

### Cited Findings

#### Inventário dos testes presentes, não executados por P4

| Arquivo / ranges integrais | O que o corpo realmente testa | Classificação e limite |
| --- | --- | --- |
| [test/bull-tenant-propagator.spec.ts 1–130][BT] | Keys, clone, ausência/bypass, diagnóstico, conflito/igualdade, string não vazia | Unit com ALS/objetos, não fila/worker real |
| [test/kafka-tenant-propagator.spec.ts 1–157][KT] | Headers/string/Buffer, clone, configuração, missing throw | Unit, nenhum producer/consumer Kafka de rede |
| [test/grpc-tenant-propagator.spec.ts 1–140][GT] | Metadata Map mockada; key, Buffer, primeiro valor, vazio, missing | Unit, não `@grpc/grpc-js`, canal ou servidor real |
| [test/http-tenant-propagator.spec.ts 1–50][HT] e [test/propagate-tenant-headers.spec.ts 1–48][PT] | Objetos/spread, ALS, custom header, bypass | Unit, não executa fetch/axios nem dois serviços HTTP |
| [test/tenant-context-interceptor.spec.ts 1–1152][IT] | Contexts/call handlers fabricados; validação sync/async, faltante, concorrência de timers, erro, teardown/cancelamento, shapes e pass-through | Unit com RxJS real; não Nest app, microservice server ou broker |
| [test/cli/redis-e2e-runner.spec.ts 1–27][RUNTEST] | Define default de URL e preserva URL explícita | Unit do ambiente, não inicia/valida Redis nem cleanup |
| [test/e2e/redis/bullmq-redis.e2e-spec.ts 1–134][RTEST] | Queue/Worker/QueueEvents e SET/GET/MGET em Redis real; tenants A/B, producer sem contexto com throw e job cru sem tenant rejeitado | Integração Redis presente, **não executada por P4**; Worker manual sem Nest/interceptor; não PostgreSQL/RLS |

- No unit do interceptor, os timers criados dentro da subscrição verificam A/B paralelos e restauração do ambient; testes cobrem handler sync throw, erro do Observable, teardown, bypass externo neutralizado e cancelamento enquanto validação aguarda. Esses testes justificam o contrato verificado para aquelas fontes/callbacks, não para toda forma de Observable. Fontes: [IT-val], [IT-als], [IT-life].
- No código, o contexto engloba `next.handle().subscribe(innerSubscriber)` e `unsubscribe`; porém `next/error/complete` do `innerSubscriber` apenas encaminham callbacks, sem rebind por emissão. N07 exercitou o caso não coberto pelo unit upstream: Subject compartilhado que emite fora da subscrição. Fontes: [I-subscribe], [N07][N].

#### Reproduções nativas executadas — N01 a N12

Ambiente novo criado por `mktemp -d '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-XXXXXX'`: **`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG`**. O script próprio foi criado com `patch`; não modificou fonte da referência. Fontes: [script exato][NS], [resultado][N].

```text
Comando inicial:
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe.cjs
→ exit 0, 2026-11-04T13:13:16.991Z, N01–N11: 11 PASS

Após acrescentar N12, comando final efetivo:
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe.cjs > /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json
→ exit 0, 2026-11-04T13:15:24.119Z, N01–N12: 12 PASS / 0 FAIL
```

O harness transpilou **o texto exato de 11 módulos locais** em memória usando TypeScript **6.0.3** já instalado em `website/node_modules/typescript`; usou AsyncLocalStorage nativo e RxJS **7.8.2** já instalado em `.aiox-core/node_modules/rxjs`. Não instalou dependências. Nest foi **stub explícito** somente para `Injectable`, `BadRequestException` e `Logger`; `ExecutionContext`/`CallHandler` foram mocks. A saída registra SHA-256 dos 11 textos carregados. Portanto, não é Jest upstream, typecheck/build, Nest DI, instalação consumidora ou compatibilidade oficial com Node 26. Fontes: [harness][NS], [runtime/deps/hashes e limitações][N], [engines oficiais sem Node26][PKG].

| Probe | Resultado observado com assertions | Significado delimitado |
| --- | --- | --- |
| N01 | Kafka/Bull/gRPC consumiram `aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa` fabricado, mesmo com regex de formato | Ausência de autenticação/membership no componente isolado; não exploração de broker/DB |
| N02 | `undefined`, vazio e `42`: handler tenant `null`, validador 0 chamadas; whitespace aceito sem validator | Missing não passa por validator nem falha por default |
| N03 | Carriers pré-marcados mantiveram `old-a` por referência sem ALS e sob bypass; spread HTTP também preservou | Reuso stale comprovado em memória; rede não exercitada |
| N04 | Bull reject; Kafka clone/overwrite; gRPC mutate/overwrite; refs da mesma metadata terminaram B/B | Política de conflito inconsistente e aliasing local |
| N05 | Kafka lowercase ausente; gRPC primeiro vence; primeiro vazio → null; fallback ambíguo → null; modo Kafka em shape Bull → TypeError; HTTP teve duas keys com casing diferente | Seleção/configuração, não canonicalização ou interoperabilidade de rede |
| N06 | Timers cold A/B observaram A/B; missing executou `[null,false]`; outer restaurado | Caso positivo de concorrência/neutralização |
| N07 | Subscrições A/B de Subject externo observaram `emitter-c` em operador do handler e observer | Limite de contexto hot/externo reproduzido, não apenas hipótese |
| N08 | `onMissing` async rejeitou, foi logado; warn permitiu handler sem tenant | Hook diagnóstico não autoriza |
| N09 | Rejeição original de validator impediu handler; diagnóstico inválido não revelou `private-value` | Falha de validator bloqueia ID presente e mantém redaction |
| N10 | Missing `throw` com transport explícito bloqueou producer pré-marcado; consume lançou síncrono; handler 0 | Policy explícita útil, com error surface distinto |
| N11 | Teardown executou tenant A; outer preservado; unsubscribe na validação impediu handler; `take(1)` parou produção síncrona | Casos positivos de cancelamento e lifecycle cold |
| N12 | Sem transport explícito e sem shape classificável: mesmo policy throw, handler executado, 0 reports | Diagnóstico de ausência não é enforcement universal de RPC |

Fonte de **todos os resultados da tabela**: [JSON nativo completo][N]; o significado é restrito ao [harness documentado][NS], não a uma execução de aplicação Nest/broker.

Reprodução essencial de N07, após carregar as classes da fonte no harness:

```typescript
const subject = new Subject();
const seen = [];
const interceptor = new TenantContextInterceptor(context, { transport: 'kafka' });
for (const id of ['a', 'b']) {
  interceptor.intercept(rpc('kafka', { 'X-Tenant-Id': id }), {
    handle: () => subject.pipe(map(() => context.getTenantId())),
  }).subscribe(value => seen.push([id, value, context.getTenantId()]));
}
context.run('emitter-c', () => subject.next('tick'));
subject.complete();
// [['a','emitter-c','emitter-c'], ['b','emitter-c','emitter-c']]
```

Isso não significa que toda chamada Nest sofra cross-talk: a reprodução exige uma fonte hot/callback emitida em contexto externo, diferente dos timers cold testados. Também não basta envolver o encaminhamento de `subscriber.next` em ALS para corrigir operadores **upstream do handler**, que já terão executado; a fronteira precisa estar onde o trabalho efetivamente ocorre, ou o suporte deve ser limitado/documentado. Fontes: [N06/N07][N], [I-subscribe], [IT-als].

#### Redis: integração existente e por que não foi rodada

- O runner aplica default `redis://127.0.0.1:6380`, mas **preserva `REDIS_URL` explícita**; sobe `docker compose --profile redis up -d --wait redis` e faz `down` no `finally`, sem nome de projeto/container exclusivamente criado para esta auditoria. Não prova que a URL efetiva aponta para o Redis recém-criado. Fontes: [runner integral][RUN], [unit do runner][RUNTEST].
- O E2E executa **`redis.flushdb()` em cada `beforeEach`**, além de `queue.drain(true)`. É um impedimento real para invocar o runner em ambiente potencialmente compartilhado; P4 não o invocou, nem abriu conexão Redis. A proteção precisa estar no harness, não numa suposição sobre porta local. Fontes: [RTEST 63–68][R-clean], [RUN].
- O Worker real extrai ID e faz `context.run` manual; o resultado testa namespacing de chaves (`tenant:8:tenant-a:...` versus B), não autenticação Redis por tenant, boundary Nest, concorrência entre workers, autorização de producer nem RLS. Nenhum `attempts`, backoff, batch, flow, repeat ou idempotency key é exercitado nesse corpo. Fontes: [RTEST], [R-worker].
- A conexão do Queue/Worker usa só hostname/port/password derivados da URL; a conexão ioredis de resultado recebe a URL inteira. Username, TLS e seleção de DB da URL não são transpostos para o objeto do Queue/Worker. Trata-se de limite estático do fixture; divergência efetiva de conexões com URLs alternativas **não foi testada**. Fonte: [RTEST 9–15][R-url].

#### Outros comandos e verificações reais

- `git ls-files` listou carriers, interceptor e testes selecionados; duas buscas direcionadas em `src/**/*.ts` e `test/**/*.ts` por `@nestjs/(microservices|bull|bullmq)`, `createMicroservice`, `ClientKafka`, `Transport.KAFKA/GRPC`, `kafkajs`, `@grpc/grpc-js` retornaram apenas cinco comentários de tipos estruturais em `src` e zero matches em `test`. Isso corrobora **ausência de integração de rede identificada**, não uma leitura integral de testes fora de ownership. Fontes: [K], [G], [ledger exato do que foi lido][L].
- A checagem Node com `fs.existsSync` confirmou ausência de README/arquitetura/decisions/`.ai-memory.toml`; `require.resolve` achou TypeScript no website e RxJS no AIOX, mas não `@nestjs/common` em nenhum deles. Foi a razão explícita para os stubs; não houve tentativa de instalar Nest. Fontes: [harness][NS], [runtime e limitações][N], [BASE].
- Foram feitas consultas read-only de memória por `"tenancy" "propagation"` no escopo corrente e, após miss, por `"nestjs-tenancy" propagation` com `global=true`: ambas retornaram `hits: []`. Não foram tratadas como evidência de inexistência de decisões fora do checkout; nenhuma memória foi escrita. Fonte primária das conclusões continua o [código fixado][I] e o [ledger][L].
- Validação final dos artefatos em `2026-11-04T13:24:49.061Z`, com `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node` via heredoc de assertions: **PASS** para ownership exato dos 16 paths, contagens de linhas de todos os 30 arquivos, ranges contíguos até EOF, 50 referências resolvidas/ranges válidos, três seções principais, 16 capacidades e oito melhorias. Os 11 SHA-256 do probe ainda coincidiam com a fonte; resultado nativo continuava `12 PASS / 0 FAIL`; snapshot continuava no SHA esperado e status vazio. Isso valida integridade/rastreabilidade documental, **não segurança global do pacote**. Fontes dos objetos validados: [ledger][L], [partição][PART], [JSON com hashes/resultados][N].

### Inferences

- Reutilização de mensagem e producer falso são gaps de **fronteira de aplicação**: sem gate próprio, nem a origem nem o ID merecem confiança. Não se pode substituir autorização por `policy: 'throw'`, porque a policy trata ausência, e ID fabricado está presente. Fontes: [N01/N03/N10/N12][N], [DIAG], [I-contract].
- N07 exige tratar explicitamente cold/hot, schedulers, callbacks e recursos assíncronos compartilhados no contrato da futura biblioteca; “seguro por ALS” seria promessa maior que os casos realmente testados. Fontes: [N06/N07/N11][N], [I-subscribe].

### Gaps

- Não executados por P4: suíte Jest upstream (há outro auditor designado), qualquer runner Redis/Docker, Kafka/gRPC real, HTTP S2S real, Bull clássico, worker Nest, PostgreSQL, pool, build/typecheck/lint ou pacote npm instalado. O alvo não recebeu dependências ou Prisma; a pesquisa não implementou biblioteca. Fontes: [escopo/limitações dos probes][N], [PKG], [LOCAL].
- Mensagens manipuladas com ID não vazio em Redis real, autorização revogada antes de retry, dead-letter/replay, batch de tenants diferentes, idempotência cross-tenant e relação de credencial de producer com tenant continuam sem teste nesta partição. São hipóteses/requisitos de aceite, não falhas de produção demonstradas. Fontes: [RTEST], [B], [K], [G], [I-contract].
- Hooks HTTP e o ciclo de guard/interceptor de uma aplicação Nest completa foram somente inspecionados por fonte; os testes P1 correspondentes não foram auditados por P4. Não extrapolar o harness com stubs para a resolução DI, ordenação de middleware ou tradução de exceções por transporte. Fontes: [MW], [GUARD], [MOD], [N].
- O script/JSON nativos estão no temporário aprovado, com paths completos acima: retenção futura não é garantida. Esta nota preserva comandos, versões, resultados e caso mínimo; o coordenador pode ler/copiar esses dois artefatos antes de limpeza do temporário. Fontes: [NS], [N].

## 3. Qual matriz preliminar e quais melhorias merecem decisão para Drizzle?

### Takeaway

Preservar os codecs leves e os casos ALS comprovados; não transportar defaults permissivos como garantia fail-closed. Autorização por origem/tenant, mensagem reaproveitada, fonte hot e binding de transporte real exigem decisões e aceites próprios antes de afirmar paridade segura. Fontes: [I-contract], [N], [regras do alvo][LOCAL].

### Cited Findings

#### Matriz preliminar P4-xx

Legenda: **U** = unit upstream presente/lido integralmente, **não executado por P4**; **R** = teste real Redis presente/lido, **não executado**; **Nxx** = probe próprio executado, com stubs Nest e sem rede. Criticidade é risco para uma adaptação que prometa isolamento, não classificação de CVE da referência. Cada link contém path/range/SHA; todos fixam `81f97585b706289709ed51a68e242cc78e1c02fe`. Fontes gerais: [ledger][L], [resultados][N].

| ID / capacidade | Fonte path/linhas/SHA e implementação | Teste presente / executado | Criticidade e risco | Adaptação Drizzle e destino preliminar | Aceite proposto, ainda não satisfeito |
| --- | --- | --- | --- | --- | --- |
| P4-01 HTTP outbound | [http-tenant-propagator.ts 23–38][H], [propagate-tenant-headers.ts 34–40][P]: helpers de objeto | U: [HT]/[PT]; N03/N05 | Alta: header não é credencial; spread pode preservar stale/duplicar casing | **Manter + melhorar** contrato de merge/destino, sem acoplamento ORM | Dois serviços reais: permitido A, recusado B sem membership, header stale/duplicado recusado |
| P4-02 Bull/BullMQ carrier | [bull-tenant-propagator.ts 51–78][B]: inject/extract, clone e conflito | U: [BT]; R: [RTEST]; N01/N03/N04/N10 | Alta: bypass/no-context preserva ID prévio; produtor cru pode contornar helper | **Manter + melhorar** fronteira de job; worker entra em transação Drizzle explícita após autorizar | Producer falso, reuso A→B e missing recusados no worker real antes de efeito |
| P4-03 Kafka carrier | [kafka-tenant-propagator.ts 61–98][K]: string/Buffer, clone/overwrite | U: [KT]; N01/N03–N05; sem Kafka real | Alta: ID fabricado/overwrite e casing exato | **Manter + melhorar**, adapter opcional, não envolver todo ORM | Producer/consumer Kafka reais: ACL+membership, conflito, missing, Buffer e redelivery |
| P4-04 gRPC metadata | [grpc-tenant-propagator.ts 64–94][G]: objeto mutável, primeiro valor | U: [GT]; N01/N03–N05; sem gRPC real | Alta: aliasing local, múltiplos IDs/primeiro inválido, identidade ausente | **Manter + melhorar** política por chamada e metadata fresca/clone compatível | Duas chamadas concorrentes reais sem compartilhar tenant; identidade e claims conflitantes rejeitados |
| P4-05 key/shape/precedência | [tenant-context.interceptor.ts 215–299][I-extract], [constants 25–28][CONST] | U: [IT-explicit]/[IT-shape]; N05/N12 | Alta: fallback classifica forma, conflita/omite diagnóstico; wrong shape lança | **Melhorar**: transport/key explícitos e erro controlado | Shapes ambíguos ou errados recusados sem invocar handler e sem fallback silencioso |
| P4-06 origem + membership RPC | [interceptor.ts 57–59][I-contract], [guard.ts 22–27][GUARD]: delegados, não implementados por RPC | Nenhum teste de origem autenticada/membership em P4; N01 aceita alegação | **Crítica** se alegação for promovida a autoridade | **Melhorar contrato**, aplicação mantém identidade/membership; não criar auth provider obrigatório no core | Producer válido para A não pode alegar B; credencial ausente/revogada falha antes de trabalho protegido |
| P4-07 missing-context | [interceptor.ts 105–137][I-consume], [diagnostics.ts 63–94][DIAG]: default permissivo; throw opcional | U: [IT-explicit]/[IT-als]; N02/N10/N12 | **Crítica** para fail-closed; diagnóstico não universal em fallback | **Melhorar** enforcement explícito; canal global segregado, não bypass herdado | Missing/empty/unclassified não executam tenant-scoped handler por padrão |
| P4-08 validação ID RPC | [interceptor.ts 139–165][I-validate], [validator 7–9][VALIDATOR]: opt-in sync/async | U: [IT-val]; N01/N02/N09/N11 | Alta: formato válido não autentica; missing evita callback | **Manter callback + melhorar default/contrato** sem presumir UUID obrigatório do domínio | Missing separado de invalid; ID válido/negado e rejection não têm efeitos; política HTTP/RPC declarada |
| P4-09 ALS inbound cold | [interceptor.ts 167–198][I-subscribe], [context.ts 16–45][CTX]: run/empty/teardown | U: [IT-als]/[IT-life]; N06/N11 | Alta: preservar limpeza/bypass e outer é essencial | **Manter** padrão comprovado; Drizzle recebe tenant autorizado explicitamente | Concorrência A/B, missing, nested, throw, cancel e pool reuse sem herança alheia; DB é teste separado |
| P4-10 hot Observable/callback externo | [interceptor.ts 168–193][I-subscribe]: callbacks forward sem rebind por emissão | U não cobre hot externo; **N07 reproduziu emissor C em A/B** | **Crítica condicionada ao uso** de fonte compartilhada com trabalho tenant-scoped | **Melhorar ou restringir suporte**, não prometer proteção universal de callback | Reproduzir N07 com trabalho real: cada handler executa sob seu tenant, ou API recusa/documenta caso não suportado |
| P4-11 erro, hooks e cancelamento | [I-validate], [I-subscribe], [diagnostics.ts 112–131][DIAG], HTTP [MW] | U: [IT-val]/[IT-life]; N08–N11 | Alta: hook diagnóstico não bloqueia; surfaces sync/stream diferem | **Manter contenção observacional**, separar authorization awaited, documentar erro por transporte | Hook rejeitado sem unhandled rejection; autorizer negado impede efeitos; unsubscribe/finalização não herda ambient |
| P4-12 binding Nest/producer real | [module.ts 85–127][MOD], [propagation/index.ts 1–11][INDEX], [R-worker] | U mock; R worker manual; nenhuma execução Nest/rede por P4 | Alta: helpers não configuram producer/server/processor | **Deferir claims** até fixture executável; adapters opcionais justificados | App Nest consumidora real de cada transporte, producer não-wrapper incluído no teste negativo |
| P4-13 retries/batch/idempotência | APIs singulares [B]/[K]/[G], três testes [RTEST]: sem contrato específico | Nenhum caso específico em P4; não executado | Alta: replay após revogação e chave idempotente cross-tenant permanecem desconhecidos | **Deferir mecanismo genérico**; manter política de entrega no domínio, documentar tenant em escopo | Retry após revogação, mixed-tenant batch e mesma business key A/B sem efeito duplicado/cross-tenant |
| P4-14 Redis fixture/runner | [scripts/test-redis-e2e.js 8–32][RUN], [E2E 63–75][R-clean]: Redis real + flushdb | R presente, não executado; U [RUNTEST] só URL | **Crítica operacional** se apontar a Redis compartilhado | **Melhorar harness antes de executar**; Redis não vira requisito do core Drizzle | Instância nova e descartável, verificação inequívoca de ownership/endpoint, cleanup só do criado |
| P4-15 contexto SQL/RLS | [interceptor.ts 167–198][I-subscribe]: estabelece ALS, não SQL/transação | Nenhum PostgreSQL/RLS nesta partição | **Crítica** se ALS for apresentado como isolamento de banco | **Não aplicar** mecanismo Prisma ao alvo; usar API pública Drizzle transacional, a decidir fora de P4 | PostgreSQL real com role efetiva, A/B, spoofing, raw SQL, pool reuse, rollback, worker e cancelamento |
| P4-16 transportes não implementados | [interceptor.ts 200–213][I-extract], [teste ws 1132–1152][IT-shape]: pass-through, não adapter | U ws apenas retorno; sem outros testes P4 | Média/alta: promessa indevida de WebSockets/GraphQL/cron/Rabbit/etc. | **Não aplicar por conveniência**; deferir até requisito/evidência próprios | Documentação enumera limites; nenhuma claim de suporte/enforcement sem implementação e teste correspondente |

#### Melhorias propostas — nenhuma decisão de implementação tomada

##### M1 — Origem autenticada e autorização por tenant (P4-06/P4-12)

- **Problema/evidência:** carrier fabricado passa no componente, inclusive após validator de formato; responsabilidade está delegada sem callback RPC com principal/carrier. [I-contract], [VALIDATOR], [N01][N].
- **Impacto:** uma aplicação pode confundir presença/UUID com permissão e executar como tenant escolhido pelo emissor. É risco condicionado ao desenho do consumidor, não invasão demonstrada. [I-consume], [N01][N].
- **Alternativas:** só aviso/documentação; middleware/guard/worker da aplicação que autentica e autoriza; callback adapter explícito que recebe identidade já verificada e alegação. Assinatura de envelope é alternativa para fronteiras específicas, não requisito universal derivado da referência. [I-contract], [MW].
- **Recomendação:** exigir ponto de autorização demonstrável antes de trabalho tenant-scoped; a aplicação continua proprietária das credenciais/membership. O adapter entrega ao core só tenant autorizado. **Trade-offs:** menos transparência e mais configuração, sem acoplar o core a JWT, mTLS ou provedor de identidade. [LOCAL], [I-contract].
- **Teste/aceite:** producer autenticado para A tenta B, producer cru falsifica carrier, origem ausente e membership revogada; todos impedem handler/SQL/Redis protegido. **Decisão pendente:** @architect/@po escolhem boundary/API e política de principal de serviço versus usuário, sem autorizar código nesta pesquisa. [N01][N], [RTEST].

##### M2 — Ausência fail-closed e transport explícito (P4-05/P4-07)

- **Problema/evidência:** default continua sem tenant, validation não vê missing e fallback pode ignorar até diagnóstico throw. [I-consume], [I-extract], [N02/N12][N].
- **Impacto:** side effects não protegidos pelo ORM podem executar sem tenant; policy observacional não é gate universal. [N08/N12][N].
- **Alternativas:** reproduzir defaults 0.x com documentação; policy strict opt-in; boundary tenant-scoped estrita por default e canal global explicitamente separado. [DIAG], [LOCAL].
- **Recomendação:** transporte explícito, presença exigida na API tenant-scoped e modo global segregado/autorizado; não usar bypass ambiente como fallback. **Trade-offs:** incompatibilidade funcional deliberada com defaults permissivos e necessidade de configurar endpoints globais. [N06/N10/N12][N], [LOCAL].
- **Teste/aceite:** undefined/empty/Buffer vazio, shape desconhecido e ausência sob ambient tenant/bypass: nenhum handler protegido invocado; testar erro síncrono e stream em transporte real. **Decisão pendente:** @architect/@po definem default/API e representação de erro por transporte. [IT-explicit], [IT-als], [N10/N12][N].

##### M3 — Contrato coerente de ID sem confundir formato com autorização (P4-08)

- **Problema/evidência:** HTTP tem validator UUID-like default; RPC arbitrário não vazio, opt-in; whitespace aceita e missing passa antes do callback. [OPTIONS], [MW], [I-contract], [N02][N].
- **Impacto:** aplicações mudam de comportamento entre HTTP/worker e podem receber IDs inadequados ao schema; regex não evita spoofing. [N01/N02][N].
- **Alternativas:** UUID obrigatório; validador configurável comum; identidades tipadas/domínio fornecidas pela aplicação. [CONST], [VALIDATOR].
- **Recomendação:** declarar contrato comum configurável, rejeitar missing separadamente e validar antes de estabelecer contexto autorizado; não impor UUID sem requisito do alvo. **Trade-offs:** migração de slugs legados e custo/latência de validator async; membership continua separado. [I-validate], [LOCAL].
- **Teste/aceite:** válidos/invalid, whitespace, tamanho/encoding definidos, sync throw, rejected Promise, cancelamento; nenhum efeito no rejeitado. **Decisão pendente:** @architect/@po escolhem formato/default e limites de tamanho/encoding com evidência, não nesta nota. [IT-val], [N09/N11][N].

##### M4 — Carrier novo, conflito e reuso com política explícita (P4-01 a P4-05)

- **Problema/evidência:** ausência preserva stale; Kafka sobrescreve, Bull rejeita, gRPC muta; gRPC múltiplo seleciona primeiro; casing HTTP depende do merge. [B], [K], [G], [N03–N05][N].
- **Impacto:** reuso pode enviar tenant antigo ou alterar metadata de outra chamada; divergência entre alegações pode ser ocultada. A consequência em rede permanece a testar. [N03/N04][N].
- **Alternativas:** overwrite explícito; reject mismatch; clonar/metadata fresca; sanitizar no boundary; manter sem contexto apenas para API claramente não tenant-scoped. [B], [K], [G], [CARRIER].
- **Recomendação:** envelopes frescos por operação e conflito explícito por transporte; faltando contexto autorizado, rejeitar envio tenant-scoped em vez de manter carrier antigo silenciosamente. Para HTTP, política de header merge/canonicalização no adapter, não promessa de objeto JS. **Trade-offs:** alocação/cópia, possível incompatibilidade e limite dos tipos estruturais de metadata para clone genérico. [N03–N05][N], [G].
- **Teste/aceite:** A→B, A→missing, A→bypass, mensagem marcada externamente, casing duplicado, múltiplos metadados e chamadas concorrentes reais. **Decisão pendente:** @architect escolhe política de conflito, propriedade do carrier e necessidade de dependência opcional por adapter. [N03–N05][N], [LOCAL].

##### M5 — Limite de Observable/callback e contexto do trabalho efetivo (P4-09/P4-10)

- **Problema/evidência:** N07 mostrou A/B observando C em fonte hot, enquanto timers cold funcionam. O código envolve subscribe/unsubscribe, não toda emissão/recurso externo. [I-subscribe], [N06/N07][N].
- **Impacto:** trabalho que dependa de ALS num operador hot ou callback compartilhado pode usar contexto do emissor. Não foi demonstrada query cross-tenant em aplicação Nest real. [N07][N].
- **Alternativas:** limitar suporte a fontes cold/recursos criados no contexto; vincular callbacks no boundary real; operações de banco com tenant autorizado/transação explicitamente passada; adapter especializado com scheduler/context binding validado. [CTX], [I-subscribe], [LOCAL].
- **Recomendação:** declarar limite agora e escolher bind onde o trabalho ocorre, com teste antes de alegar suporte hot. Não recomendar só wrapping de `subscriber.next`, que não corrige operadores upstream já executados. **Trade-offs:** API menos transparente ou custo/complexidade de bridges; evitar prometer correção universal com wrapper superficial. [N07][N], [I-subscribe].
- **Teste/aceite:** hot Subject compartilhado, EventEmitter/callback externo, scheduler externo, next/error/complete/finalize e teardown, tenants A/B e emissor C; adicionar efeito Drizzle real se esse uso for suportado. **Decisão pendente:** @architect define escopo cold/hot e API explícita, @qa valida; sem implementação autorizada aqui. [N07/N11][N], [LOCAL].

##### M6 — Fixtures reais de binding/producer sem perder núcleo pequeno (P4-11/P4-12)

- **Problema/evidência:** unit fabrica ExecutionContext; Redis usa Worker manual; a presença do interceptor não instala producer/client/server ou garante pipeline Bull Nest. [IT], [R-worker], [MOD].
- **Impacto:** paridade de nome/API pode ser confundida com integração real e tradução correta de erros/cancelamentos. [INDEX], [I-contract].
- **Alternativas:** só helpers documentados; adapters opcionais com fixture Nest por transporte; integração obrigatória de vários brokers no core. [B], [K], [G], [LOCAL].
- **Recomendação:** helpers no core pequeno, adapters só quando necessários e comprovados por app consumidora real; não afirmar Bull interceptor funcional por decorador de exemplo. Separar hook observacional de autorização awaited. **Trade-offs:** CI/container e manutenção/versionamento por transporte; nenhuma necessidade de acoplar Drizzle a brokers. [RTEST], [DIAG], [LOCAL].
- **Teste/aceite:** Nest queue processor real e Kafka/gRPC producer-consumer reais, autenticados, incluindo producer cru/falso, missing, erro/retry e cancelamento; HTTP S2S em duas aplicações. **Decisão pendente:** @architect/@po priorizam transportes suportados; @qa define lanes e contrato de erro, sem inferir suporte Nest por range de peer. [PKG], [IT], [RTEST].

##### M7 — Retry, batch e idempotência como contrato de entrega/negócio (P4-13)

- **Problema/evidência:** métodos singulares e E2E não cobrem replay, autorização revogada ou batch multi-tenant. [B], [K], [G], [RTEST].
- **Impacto:** não há evidência de isolamento de batch nem de que uma decisão de autorização continue válida no retry; idempotency keys não incluem tenant automaticamente. Trata-se de gap, não defeito reproduzido. [RTEST], [I-contract].
- **Alternativas:** documentar responsabilidades da aplicação; utilitários opcionais quando houver caso comprovado; mecanismo de entrega/idempotência genérico obrigatório. [CARRIER], [LOCAL].
- **Recomendação:** **deferir mecanismo genérico**; requerer política explícita de autorização no consumo/retry e namespace tenant na idempotência quando aplicável ao domínio; não deduzir autorização só porque o envelope foi criado antes. **Trade-offs:** revalidação adiciona latência/disponibilidade; autorização congelada pode admitir trabalho revogado e exige decisão de negócio. [I-contract], [RTEST].
- **Teste/aceite:** retry após revoke, replay/dead-letter, batch A/B misto, mesma business key A/B e falha parcial com rollback/ack apropriado. **Decisão pendente:** @po/@architect escolhem semântica de entrega/autorização temporal; adapters não prometem exactly-once por conveniência. [RTEST], [LOCAL].

##### M8 — Harness Redis realmente descartável (P4-14)

- **Problema/evidência:** runner preserva endpoint externo e E2E usa flushdb/drain; compose up/down não prova ownership do endpoint usado pelo teste. [RUN], [RUNTEST], [R-clean].
- **Impacto:** risco operacional de apagar dados se executado contra serviço existente; por isso não foi executado. [R-clean].
- **Alternativas:** exigir sandbox/container exclusivo; prefixo exclusivo com limpeza restrita e sem flushdb; endpoint arbitrário com aviso apenas. [RUN], [RTEST].
- **Recomendação:** criar instância nova descartável com identificação/endpoint validados e cleanup somente do criado; não executar o runner atual por confiança na porta. **Trade-offs:** dependência de container e custo de setup; prefixos não tornam flushdb seguro em serviço compartilhado. [R-clean], [LOCAL].
- **Teste/aceite:** recusar URL/instância não criada pelo harness, não tocar chave sentinela externa, capturar cleanup em sucesso/falha e verificar que cada cliente usa o mesmo endpoint/DB/TLS esperado. **Decisão pendente:** @architect/@devops escolhem mecanismo descartável; @qa executa integração só após isolamento verificável. [RUN], [R-url], [R-clean].

### Inferences

- Para paridade crítica, os bloqueadores demonstrados são **ausência de gate integrado de origem/membership**, defaults missing/stale incompatíveis com o fail-closed do alvo e **limite hot reproduzido** para o contrato amplo de contexto. A existência deles não autoriza classificar o pacote como explorável em qualquer deployment. Redis flushdb é bloqueador de execução do harness em ambiente não comprovadamente descartável. Fontes: [N01/N03/N07/N12][N], [R-clean], [LOCAL].
- Não há justificativa em P4 para levar Prisma ao alvo, adicionar transporte inexistente, construir auth provider completo ou implementar entrega exactly-once. As sugestões são decisões pendentes, rastreadas a problema/alternativa/aceite, não autorização de trabalho além da pesquisa. Fontes: [LOCAL], [I-contract], [CARRIER], [RTEST].

### Gaps

- Antes de fechar arquitetura/garantias: juntar resultado da suíte unit completa do outro auditor, integração de transporte efetivo, contrato de autorização aprovado e PostgreSQL/Drizzle real com role/policy efetiva. P4 não emite QA PASS global, decisão arquitetural final ou promessa de proteção de SQL. Fontes: [LOCAL], [L], [N].
- As recomendações de auth temporal, encoding/tamanho, mixed-tenant batch, hot streams e adapters opcionais ainda carecem de decisão de produto/arquitetura; as não reproduzidas permanecem explicitamente hipóteses ou aceites futuros. Fontes: [RTEST], [N], [LOCAL].

[L]: ../../evidence/review-P4.tsv
[PART]: ../../evidence/reference-partitions.tsv
[BASE]: ./00-baseline.md
[LOCAL]: ../../../../AGENTS.md
[WEBREADME]: ../../../../website/README.md
[N]: file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json
[NS]: file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe.cjs
[PKG]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L1-L161
[B]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L51-L78
[B-all]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L1-L79
[K]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L61-L98
[K-all]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L1-L100
[G]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94
[G-all]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L1-L95
[H]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/http-tenant-propagator.ts#L23-L38
[P]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/propagate-tenant-headers.ts#L34-L40
[INDEX]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/index.ts#L1-L11
[I]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L1-L301
[I-contract]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73
[I-consume]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L105-L137
[I-validate]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L139-L165
[I-subscribe]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L167-L198
[I-extract]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L200-L301
[BT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/bull-tenant-propagator.spec.ts#L1-L130
[KT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/kafka-tenant-propagator.spec.ts#L1-L157
[GT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/grpc-tenant-propagator.spec.ts#L1-L140
[HT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/http-tenant-propagator.spec.ts#L1-L50
[PT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/propagate-tenant-headers.spec.ts#L1-L48
[IT]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L1-L1152
[IT-http]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L92-L146
[IT-explicit]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L216-L302
[IT-val]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L304-L602
[IT-als]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L604-L829
[IT-life]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L831-L893
[IT-shape]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L895-L1152
[RUN]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-redis-e2e.js#L1-L43
[RUNTEST]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/redis-e2e-runner.spec.ts#L1-L27
[RTEST]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134
[R-url]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L9-L15
[R-worker]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L41-L60
[R-clean]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L63-L75
[CTX]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts#L1-L47
[CONST]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts#L1-L28
[CARRIER]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-context-carrier.interface.ts#L1-L27
[VALIDATOR]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-id-validator.interface.ts#L1-L9
[OPTIONS]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-module-options.interface.ts#L15-L107
[MW]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L29-L121
[GUARD]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/guards/tenancy.guard.ts#L22-L48
[MOD]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.module.ts#L85-L127
[DIAG]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L38-L140
