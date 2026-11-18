# ADR 0011 — Registro Nest com capacidade local ao factory

## Adendo019 — accessors instrumentáveis, aprovado em 06/11/2026

Após o finding real [Observe/consumidor externo F1](../qa/018-external-consumer-validation.md),
o usuário aprovou “aplique”: manter os objetos frozen, mas expor `reserve`,
`register`, hooks e `transaction` legacy/context por getters sem setter. Cada
getter retorna a mesma função capturada em closure; não criar funções por leitura,
depender de `this` ou colocar binding no DI. Substitui somente a representação
desses métodos como data properties congeladas no desenho abaixo.

Um get trap não pode substituir o valor de uma data property não configurável e
não gravável; accessors com getter definido não têm essa restrição de identidade
do retorno. Assim, Observe pode devolver seu wrapper sem permitir substituir o
método original. Superfície, tipos, freeze e máquina de estados não mudam.
Não é unwrap, novo bypass, WeakSet ou exclusão do tracing.

Regressão019 deve usar wrappers reais no get, conferir descritores/estabilidade,
preservar throws síncronos e retorno/Promise, e exercitar os gates018. O aceite
Q2 anterior permanece histórico. Compatibilidade do consumidor exige bootstrap
Observe0.3.22 sem workaround e HTTP/RLS no artefato novo; não inferi-la do desenho.

**Evidência posterior do adendo:** [QA019](../qa/019-observe-method-accessors.md)
aprovou1085 testes da lib e o consumidor real, incluindo bootstrap sem workaround
e transaction instrumentada em HTTP A/B/A200;84 integrações+3 variante. Sync local
conferiu58 outputs idênticos ao artefato QA. Limites de confiança e type waiver
permanecem; não é suporte universal a proxies, TSC strict PASS ou publicação.

## Desenho018 e histórico

Data: **06/11/2026**. **GO Architect para implementação da story018**, condicionado
à validação independente; não é evidência runtime, QA ou transição de status.
Substitui somente o transporte/validação de claim e o armazenamento do registry
do [desenho012, §2](../implementation/012-nest-di-design.md). Preserva seus demais
limites, a evolução015–017 e o [ADR0010](0010-mysql2-and-undefined-type-admission.md).

## Contexto e fontes

- [Story018](../stories/018-private-nest-registration.md), AC1–7;
  [module.ts](../../packages/tenancy/src/nest/module.ts), especialmente claim,
  options/database providers e lifecycle;
  [testes reais Nest](../../packages/tenancy/tests/nest-module.test.ts);
  [arquitetura, §6](../architecture.md#6-integração-nestjs-e-separação-operacional).
- A baseline anterior a D1 retornava `RegistrationClaim` como provider `CLAIM`.
  Proxies alteram sua identidade e invalidam `assertClaim`/`assertActive`. O registry
  produzido por factory usava `#private fields`: um proxy simples altera o receiver dos
  métodos e causa erro de private brand antes da comparação do claim.
- **Finding A2 durante D1:** fundir options/database sem presença eager independente
  deixa um registro async request-scoped invisível ao registry: seu factory pode
  nunca executar. Outro registro DEFAULT pode então configurar/ativar o registry,
  ocultando a duplicação. A reserva eager abaixo corrige essa lacuna do desenho A1;
  não é retrabalho de prompt nem falha de coleta. Source D1 pertence ao coordenador.
- Documentação grounded-docs **reaproveitada da tarefa coordenadora**, sem repetir
  pesquisa: [custom providers](https://docs.nestjs.com/fundamentals/custom-providers)
  (factory, ordem de `inject`, singleton padrão) e
  [lifecycle](https://docs.nestjs.com/fundamentals/lifecycle-events)
  (hooks em providers, ausência em request scope, `app.close`). Manifest conferido:
  `@nestjs/common`/`core` **12.3.3**; alvo Node **26.13.0**. Documentação viva não
  comprova estas combinações no runtime. Nenhuma API Drizzle será alterada.

## Decisão e grafo

**Fundir configuração e construção do executor no mesmo factory provider público.**
Eliminar `CLAIM`, `OPTIONS` e os respectivos providers; não transferir a capacidade
para outro token, objeto de opções, propriedade, getter ou export. **Preservar
presença eager de cada registro por um provider independente `RESERVATION`.**

```text
RegistryModule estático privado
  REGISTRY: factory DEFAULT -> createRegistrationRegistry()
                             [estado em closure, métodos arrow]
       | reserve(marker), sem capacidade       +-> hooks bootstrap/destroy
       v
RESERVATION: factory DEFAULT, inject [REGISTRY, MARKER]
  reserva presença -> retorna somente marker primitivo (string)
       v
TENANT_DATABASE ou CONTEXT_DATABASE: factory DEFAULT
  inject [REGISTRY, RESERVATION, ...dependências async]
  registry.register(marker) -> capacidade local -> configuração capturada
  -> delegate tipado -> bind único
       |
       +-> retorna somente { transaction: (...args) => gate(); delegate(...) }
```

Manter `RegistryModule` estático, importado pelos quatro caminhos de registro e
compartilhado **por container**, não global. Seu factory cria estado novo a cada
application context. O provider retornado expõe somente `reserve(marker)`,
`register(marker)` e os hooks; todos são arrows que fecham sobre variáveis locais. Nenhum método usa
`this`, private brand ou identidade do objeto/receiver injetado. Não guardar DB,
Pool, Promise, opções ou delegate generic-erased no registry.

Cada chamada `forRoot*`/`forContext*` mantém `MARKER` primitivo `randomUUID()` na
metadata, como hoje. É discriminador de chamadas para deduplicação Nest, **não
credencial**. Não criar estado mutável, capacidade, executor ou Promise no método
estático ou na closure compartilhada da definição de provider. Isso preserva o
mesmo DynamicModule utilizável em dois containers independentes.

`RESERVATION` é `FactoryProvider<string>` em `Scope.DEFAULT`, com dependências
**somente** `[REGISTRY, MARKER]`, ambas DEFAULT. Seu factory chama
`registry.reserve(marker)` e retorna o próprio marker primitivo; nunca capacidade,
opções ou executor. Não depende do database, de configuração async ou de qualquer
dependência do consumidor. Assim, não sofre scope bubbling das dependências async
e sua instanciação eager deve registrar presença mesmo se o factory DB não rodar.
O database depender de `RESERVATION` garante sua própria reserva antes da emissão;
a detecção dos demais registros depende da instanciação eager de seus providers
DEFAULT pelo Nest, a ser testada. Não confiar apenas no scope declarado do DB.

### Capacidade: emissão única, sem protocolo estrutural de entrada

`reserve(marker)` reserva sincronamente a presença, sem emitir capacidade. A
primeira reserva muda `unregistered -> claimed` com `issued:false` (fase lógica
`reserved`); mesmo marker é idempotente e
não altera estado, não emite/reemite capacidade nem desfaz binding. Marker distinto
invalida o registro e lança `TENANT_NEST_DUPLICATE_REGISTRATION`, inclusive se o
primeiro já estiver claimed/configured/active. Failed/closed recusam com
`TENANT_NEST_BINDING_INVALID`, sem reabertura ou nova emissão.

`register(marker)` exige reserva prévia correspondente em estado `claimed` com
`issued:false` e
emite **uma única vez** um objeto local com
arrows `assertPending()`, `bind()`, `fail()` e `assertActive()`. Essas operações
capturam o estado do registry emissor; não recebem claim, registry, marker ou
receiver para autenticar. O objeto fica em variável local **da execução do factory
do database**, inclusive durante seu `await`; depois somente a closure de
`transaction` retém o gate necessário. Nunca é resultado de provider Nest nem
argumento da factory de configuração fornecida pelo consumidor.

Não existe `bind(candidate)`, `assertClaim(candidate)` ou caminho que aceite um
objeto externo por shape, campos, marca, prototype, symbol ou identidade. Assim,
um objeto parecido não pode se apresentar como capacidade. Copiar/encaminhar uma
função genuína apenas chama a mesma closure e os mesmos gates; não cria autoridade
nova, troca de registry, reset ou direito a segundo binding. Não adicionar unwrap.

**Somente a reserva é idempotente; emissão não é:** uma segunda chamada `register`
com qualquer marker falha com `TENANT_NEST_BINDING_INVALID` e invalida o registro;
marker diferente nessa via também é binding inválido. Duplicação de registros DI
distintos é detectada antes, por `reserve`, como `TENANT_NEST_DUPLICATE_REGISTRATION`. O reexport
legítimo depende da deduplicação do provider pelo Nest, não de recuperar capacidade
antiga. Em failed/closed, `register` recusa com `TENANT_NEST_BINDING_INVALID`, sem emitir nada.
`register` sem reserva falha com `TENANT_NEST_BINDING_INVALID` e torna failed;
não cria reserva implicitamente. Nenhum campo copiado concede direito a segundo
binding: o marker apenas correlaciona presença e emissão no registry confiável,
não autentica o chamador. Substituir/reexecutar o grafo permanece fora do suporte.

### Estados e fluxo sync/async/context

Representação implementada: `unregistered -> claimed -> configured -> active -> closed`;
`issued:false/true` distingue reserva e emissão dentro de `claimed`. O fluxo lógico
`reserved -> claimed` do desenho não requer um estado enumerado adicional.
erro torna `failed` absorvente até shutdown. `closed` nunca é reaberto, inclusive por `fail`.

1. **Presença eager:** cada registro, sync ou async, declara seu `RESERVATION`
   independente. Duas reservas com markers distintos falham como duplicata mesmo
   que nenhum factory DB execute. Um registro request-scoped isolado deixa apenas
    `claimed/issued:false`, portanto bootstrap incompleto; request-scoped + DEFAULT válido e
   request-scoped + request-scoped falham por duplicata, em ambas as ordens.
2. **Sync:** preservar a captura/validação de opções na chamada estática. O factory
   recebe registry/marker via `[REGISTRY, RESERVATION]`, chama `register`,
   revalida/captura o template, constrói `createTenantDatabase` ou
   `createContextDatabase`, faz `bind` e retorna o gate
   tipado. Construção permanece inerte quanto a I/O.
3. **Async:** validar/capturar `imports`, `inject` e `useFactory` como hoje. O factory
   injeta `[REGISTRY, RESERVATION, ...inject]`, emite a capacidade antes de chamar
   a configuração, aguarda-a uma vez por context, verifica `assertPending` após o await,
   captura a saída, constrói o delegate e faz `bind`. Não chamar código do consumidor
   se a reserva já falhou. Factory throw/reject continua sanitizado como
   `TENANT_NEST_FACTORY_FAILED`; configuração inválida mantém seu código próprio.
4. **Binding:** `assertPending`/`bind` exigem `claimed`, ainda não consumido. Só o
   primeiro bind muda para `configured`. Falha ou fechamento durante await impede
   construção/bind/ativação posteriores; não há retry ou retorno de executor útil.
5. **Bootstrap:** hook do registry exige exatamente um binding `configured`, então
   ativa. Sem execução eager (ex.: dependência request-scoped), ou após falha,
   lança `TENANT_NEST_BOOTSTRAP_INCOMPLETE`. Preservar sanitização dos erros atuais.
6. **Uso:** `transaction` é arrow com assinatura exata
   `TenantDatabase<R>['transaction']` ou `ContextDatabase<R,D,P>['transaction']`.
   `assertActive` lança sincronamente `TENANT_NEST_NOT_ACTIVE` antes do delegate,
   authorizer, callback ou acquire; em closed, lança `TENANT_NEST_CLOSED`.
7. **Shutdown:** `onModuleDestroy` fecha o gate; não chama `pool.end`, não cancela
   trabalho iniciado e não promete atomicidade dos hooks de toda a aplicação.

Helpers privados podem montar definições de providers e compartilhar controle de
estado, mas devem manter `TOptions`, tuple `TDependencies`, relations/dimensions/
profiles concretos. Construção e gate legacy/context continuam tipados; não usar
`TenantDatabase<AnyRelations>`, `any`, delegate `unknown` ou cast para unificá-los.
Não introduzir barreira que espere bootstrap dentro de `transaction`.
`inject` não serializa a criação de providers externos: dependências/factories do
consumidor podem ter efeitos próprios antes de outra reserva recusar a duplicata.
A garantia continua sendo nenhum authorizer/callback/acquire pelo executor da lib,
não ausência de todo I/O arbitrário da aplicação durante um bootstrap inválido.

## Proxy suportado e fronteira de confiança

O cenário exigido é envolver **valores resolvidos de factories** em `new Proxy`
com identidade nova e forwarding sem alteração semântica: leitura/reflection de
propriedades preservada, métodos e hooks invocados exatamente como originais,
mesmos argumentos, retornos, throws e Promises. Incluir registry e executor público;
não excluir o registry da instrumentação. No registry, receiver pode ser o proxy:
arrows não dependem dele. No executor congelado, respeitar invariantes de Proxy
para propriedades não configuráveis; forwarding simples preserva `transaction`.
`RESERVATION` resolve para string primitiva: a fixture deve observá-la e preservá-la
como primitiva, sem boxed String/proxy ou transformação de valor. Ela não transporta
capacidade e não precisa ter identidade preservada como objeto.
Não envolver uma Promise de modo que seu `then` perca o receiver; envolver o valor
após resolução. Não alterar Pool/relations/authorizer opacos do consumidor.

Isso não certifica qualquer proxy. Substituição do registry, supressão/reordenação
de hooks, alteração de resultado, replay de factories, coleta/interceptação da
capacidade em `register`, overrides ou clonagem hostil da metadata estão fora do
suporte. O container e seu instrumentador são confiáveis. Um registry falso que
imita todo o protocolo é indistinguível de um forwarder pela sua forma: prometer
detectar isso sem autenticação de proveniência seria falso e conflitante com a
transparência pretendida. AC6 significa **ausência de caminho de admissão de claims
fabricados e ausência de ampliação por forwarding**, não sandbox contra quem
substitui o grafo. Um forwarder genuíno sempre atua no registry original, jamais
torna uma capacidade de A válida em B. Não há coordenação entre cópias do pacote,
lazy loading, múltiplos bancos ou suporte request-scoped novo.

## Alternativas

| Alternativa | Decisão / trade-off |
| --- | --- |
| `WeakSet`/`WeakMap` de claims | Rejeitada: proxy muda a chave; mantém capacidade trafegando no DI. |
| Comparar campos, marker, brand público ou aceitar cópia estrutural | Rejeitada: trata discriminador copiável como credencial. |
| Bind de receiver/unwrap para manter registry com private fields | Não basta: corrige somente private brand, não identidade do claim; exige cooperação extra do instrumentador. |
| Cache mutável no DynamicModule ou coordenação global | Rejeitada: mistura contexts, retenção e lifecycle. |
| Factory único sem presença eager independente (A1) | Substituída por A2: scope bubbling pode ocultar registro e permitir ativação de outro. Verificar só um binding no bootstrap é insuficiente. |
| Reserva eager primitiva + factory único + capacidade local + registry closure | Escolhida em A2: registra presença sem depender de async/request scope, remove a travessia da capacidade, conserva generics e APIs públicas. Custo: um provider interno DEFAULT por registro. |

Não há ganho de performance medido ou alegado. Não adicionar configuração YAML,
novo token público ou nova abstração SQL para esta correção interna.

## Plano de evidência e impacto

Implementação restrita a `packages/tenancy/src/nest/module.ts`, regressões em
`packages/tenancy/tests/nest-module.test.ts` e atualização dos limites em
`docs/architecture.md`/desenho012. Root/core, executor SQL, contratos públicos,
dependências e configuração de tipos permanecem inalterados.

| AC | Evidência requerida na implementação/QA |
| --- | --- |
| 1 | Inspecionar definições/resultados de providers: nenhum CLAIM/OPTIONS/capacidade; RESERVATION é FactoryProvider<string>/DEFAULT, depende somente de REGISTRY/MARKER e retorna marker primitivo; executor somente transaction, sem propriedades de acesso ao registro. |
| 2 | Matriz ordenada legacy/context × sync/async sob instrumentação, inclusive configurações iguais e ordens invertidas; duplicatas recusadas, sem authorizer/callback/acquire. Acrescentar request-scoped + DEFAULT válido e request-scoped + request-scoped conforme A2 abaixo. Reexport do mesmo DynamicModule continua com um executor por context. |
| 3 | Constructor/onModuleInit recusam sincronamente; async pendente aguardado uma vez; factory throw/reject/saída inválida, request scope incompleto e close preservam os códigos/gates, sem end do Pool pela lib. |
| 4 | Mesmo DynamicModule em dois contexts para os quatro entrypoints; fechar/falhar A não altera B. Em B chamar transaction e observar authorizer negar antes do acquire (não basta app.get ainda retornar objeto). |
| 5 | Fixture Nest real envolvendo todos os resultados relevantes, incluindo registry, com contagem/assertion de mudança de identidade. Verificar bootstrap, duplicação, reexport, eager/close e independência, não só caminho feliz. |
| 6 | Sem exports de teste: fixture pode observar definições privadas. reserve repetido com mesmo marker não emite nem reseta; diferente recusa duplicata. register sem reserva, repetido ou com marker diferente recusa; shape/campos/marker copiados não concedem segundo binding. Encaminhar chamadas genuínas preserva failed/closed e não permite mudar o context emissor. Ausência de API que receba claim externo deve ser conferida, não simulada com um registry permissivo. |
| 7 | Guardar raw da reprodução focada na baseline: proxy simples evidencia private brand; forwarding com receiver correto apenas no registry isola a falha de identidade do claim. Reutilizar o teste focado na correção, sem repetir gates completos para obter vermelho. |

**Regressão nova obrigatória A2, Nest real, com e sem instrumentação:**

- Um `forRootAsync`/`forContextAsync` cuja dependência é `Scope.REQUEST`, isolado:
  factory de configuração não chamada; presença reservada, erro
  `TENANT_NEST_BOOTSTRAP_INCOMPLETE`.
- Cada variante request-scoped legacy/context combinada com registro DEFAULT
  válido nos quatro entrypoints, ambas as ordens: erro
  `TENANT_NEST_DUPLICATE_REGISTRATION`, nunca bootstrap bem-sucedido. Não exigir
  que a factory DEFAULT nunca execute; exigir zero chamadas de configuração dos
  registros request-scoped e zero authorizer/callback/acquire da biblioteca.
- Dois registros async request-scoped, combinações legacy/context e ordens:
  duplicata mesmo com zero factories de configuração executadas; não aceitar
  apenas `TENANT_NEST_BOOTSTRAP_INCOMPLETE` como resultado equivalente.
- Reexport do mesmo DynamicModule não se torna duplicata; reutilização nos dois
  application contexts mantém reserva/capacidade/fechamento independentes.
- Contraprova focada na versão D1 anterior à reserva deve evidenciar o bootstrap
  indevido do caso request-scoped + válido. Preservar raw e aplicar o mesmo oracle
  à correção, sem executar gates completos para reproduzir o finding.

A fixture não deve usar internals do container Nest. Se precisar instrumentar
metadata do módulo estático compartilhado, fazê-lo em seção serializada, restaurar
as definições em `finally` e preservar identidade/deduplicação dos módulos. Não
criar um RegistryModule novo por registro para facilitar a instrumentação.

QA independente executa gates uma vez no freeze de código e verifica cleanup dos
contexts, Pools e diretórios próprios na mesma execução. Preservar strict/EOPT e
`skipLibCheck:false`; somente os quatro TS2420 exatos do ADR0010 são admitidos,
com exit nativo não zero, nunca TSC PASS. Testes DI não provam SQL/RLS/ALS nem
validam automaticamente o tarball anterior para um novo artefato.

## Parecer e execução desta entrega

**GO de desenho**, sem bloqueio arquitetural adicional. Pontos a provar: manutenção
da deduplicação no Nest12, hooks no registry instrumentado e invariantes negativos
da matriz, incluindo presença eager apesar de scope bubbling (A2). Se exigirem
capacidade no DI, igualdade estrutural de claim ou estado cross-context, parar e
devolver o finding; não enfraquecer o contrato.

Execução A1: uma leitura/desenho Architect, motivada pelo finding novo de proxies;
somente este ADR foi criado. Sem gates, instalação, runtime, banco, subdelegação,
recursos temporários ou transição de story. Duas leituras tiveram path inexistente
(`tests/nest-module.test.ts` do pedido e `RTK.md` referenciado); falhas próprias de
coleta corrigidas por leitura do path real do teste e busca sem resultado de RTK,
sem reexecutar produto. Registro de execução permanece exclusivo do coordenador.

**Execução A2 — finding real do desenho A1, identificado durante D1:** reconciliar
presença eager por `RESERVATION` primitiva independente das dependências async e
emissão única local por `register`. Não é retrabalho de prompt, falha própria de
coleta nem repetição sem motivo novo. Somente este ADR foi atualizado; source D1,
story e registro do coordenador não foram alterados. Sem gates, runtime, banco,
instalação, recursos próprios ou nova pesquisa externa. GO de desenho revisado;
implementação e prova dos testes A2 permanecem pendentes.

Memória consultada: **sim** — resumo coordenador012/015–017/ADR0010, briefing,
listagem read-only e busca registry/claim; nenhum handoff de outra frente consumido.
Bibliotecas/documentação reaproveitadas: NestJS common/core12.3.3, custom providers
e lifecycle via grounded-docs da tarefa atual; nenhuma nova consulta externa.

## Nota de divergência doc/código — 09/11/2026, coordenador

A linha anterior ("implementação e prova dos testes A2 permanecem pendentes") está
**desatualizada frente ao código atual**: `packages/tenancy/src/nest/module.ts`
(símbolo `RESERVATION`, linhas ~121–236) já implementa a reserva eager independente
das dependências async, e `packages/tenancy/tests/nest-module.test.ts` já cobre o
cenário (casos `018 eager presence ...:reverse=...:proxied=...`, varrendo os sete
companions de scope × reverse × proxied). Reexecução local confirmou
**1085/1085 testes passando** (`node scripts/run-tests.mjs`, exit 0) e o fixture
RLS real via Docker (`npm run test:rls-fixtures`) também fechou com exit 0 — este
último se autodeclara `"claim":"private-rls-fixtures-only-not-executor-or-G4"`,
ou seja, não é evidência de G4.

Isso **não é um novo waiver, QA PASS nem transição de status de story**: nenhuma
story própria para A2 foi aberta, e QA independente ainda não revisou este delta
especificamente. Apenas corrige o texto para refletir o estado real verificado,
por `git status`/`node scripts/run-tests.mjs` desta sessão, não por suposição.
