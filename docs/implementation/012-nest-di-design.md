# Dev012 — Registro Nest por aplicação e factory async tipada

**Supersessão pontual — 06/11/2026:** [ADR0011](../decisions/0011-private-nest-registration.md)
e [story018](../stories/018-private-nest-registration.md) substituem o transporte de
claim no DI por reserva eager primitiva e capacidade local ao factory do executor;
registry usa closure/arrows para instrumentação transparente. O restante deste
documento permanece histórico, inclusive seus resultados e versões de waiver.

Data: **04/11/2026**. Aria (@architect), chamada manual. **Parecer favorável ao
desenho abaixo, condicionado aos probes públicos e à implementação/revisão futuras.**
Não é runtime provado, QA, promoção da [story 012](../stories/012-nest-http-integration.md)
ou autorização para iniciá-la antes de 011 Done. Story observada **Draft**.
Recorte: AC2/3 e [arquitetura, §6](../architecture.md#6-integração-nestjs-e-separação-operacional).
Não redesenha executor, emissão, doctor ou demais etapas; não requer novo ADR.

## 1. Fontes e nível de evidência

- [Contratos 009 congelados](../../packages/tenancy/src/drizzle/contracts.ts):
  `TenantDatabase<TRelations>`, `TenantDatabaseOptions<TRelations>`, Pool dedicado,
  `relations`, authorizer, `tenantIdType`, `settingKey`. A factory011 **ainda não
  existe nesta inspeção**; não criar stub nem usar contrato type-only como runtime.
- [Stack, Nest DI](../planning/stack-validation.md#nest-di-factory-e-token-tipados-sem-promessa-de-generics-de-decorators):
  os probes históricos verificam provider/token anotados, não este registry.
  `InjectionToken<T>` com symbol não vincula nominalmente token e valor.
- APIs públicas oficiais, consultadas em 04/11/2026: [modules/shared modules](https://docs.nestjs.com/modules),
  [dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules),
  [async providers](https://docs.nestjs.com/fundamentals/async-providers) e
  [lifecycle events](https://docs.nestjs.com/fundamentals/lifecycle-events).
  Conteúdo lido nos arquivos `content/modules.md`,
  `content/fundamentals/dynamic-modules.md`, `async-components.md` e
  `lifecycle-events.md` do repositório oficial `nestjs/docs.nestjs.com`, branch
  `master`. Documentação viva, não snapshot versionado nem prova de Nest12.

Alvo informado pelo coordenador, registry reconfirmado **20:14Z de 04/11/2026**:
Nest **12.3.3** estável; Node **26.13.0**, TS **7.0.2**, reflect-metadata **0.2.2**,
rxjs **7.8.2**. Não houve nova consulta ao registry/instalação. Os sete diagnósticos
aceitos seguem AGENTS/ADR0007; nada aqui amplia waiver, tipos ou suporte Nest/G5.

## 2. Decisão: registry privado compartilhado, sem estado global

Um `RegistryModule` **estático e privado**, definido uma vez nesta cópia do pacote,
declara um provider `RegistrationRegistry` em `Scope.DEFAULT` por factory que cria
uma instância nova. Exporta esse provider **somente para os módulos internos que o
importam**; não o reexporta no entrypoint/barrel ou módulo público.

Cada `TenancyModule.forRoot/forRootAsync` retorna `DynamicModule` com:

- `module: TenancyModule`, preservando o padrão de reexportar a classe do módulo;
- import do mesmo `RegistryModule` estático, além dos imports da configuração;
- marcador privado, novo por chamada, por exemplo `randomUUID()` em provider
  `useValue`; o valor fica explicitamente na metadata dinâmica retornada;
- claim privado dependente do registry e marcador, seguido dos providers de
  configuração validada e executor; somente o token tenant-aware é exportado.

O marcador é identidade de registro, **não credencial, namespace de DB ou estado
global**. Não usar contador global, `Symbol.for`, WeakMap de aplicações, storage
estático, `@Global`, comparação de JSON de config ou hash caseiro do container.
Um symbol local constante pode identificar provider: não armazena instâncias.

O módulo estático é compartilhado pelo container segundo a API pública Nest.
Dois application contexts constroem **dois registries**, executores e ALS. Nenhuma
instância, Promise de configuração ou executor é criada/cacheada no método estático
`forRoot*`; somente definições de providers e marcador imutável são capturados.
Mesmo se o mesmo objeto DynamicModule for reutilizado em dois contexts, o estado
de execução deve ser construído novamente por providers em cada container.

O marcador explícito evita depender de igualdade estrutural de duas configurações
iguais para detectar duas chamadas. **A distinção/deduplicação efetiva precisa ser
observada no Nest12**, não inferida de algoritmo interno de module tokens.

### Claim, configuração e ativação

Estado privado por registry: não registrado → claimed → configured → active → closed;
erro de claim/configuração torna o estado failed, sem reset/retry automático.

1. `claim(id)` é síncrono, sem `await`/I/O. Primeiro ID reserva; ID diferente marca
   failed e lança erro claro/sanitizado de configuração duplicada. Não há first/last
   config wins. Mesmo ID pode recuperar o mesmo claim, mas não criar segundo binding.
2. Provider de opções depende do claim. No async, recebe dependências posicionais,
   aguarda `useFactory` **uma vez**, valida o retorno e captura snapshot próprio.
   Falha torna o registry failed. Não congelar Pool/relations/authorizer do consumidor;
   copiar somente configuração própria, preservando tipos e referências necessárias.
3. Provider tenant-aware depende das opções válidas e claim, constrói o executor011
   **inerte quanto a I/O** e faz bind único. Segunda conclusão/bind, mesmo ID em duas
   instâncias realmente distintas, falha: nunca admitir dois executores silenciosamente.
4. O provider público é um **delegador tipado com gate de lifecycle**, não um DB
   base nem nova facade de queries. `transaction` verifica registry active antes
   de delegar à mesma instância011; conserva integralmente a assinatura genérica
   de `TenantDatabase<TRelations>['transaction']`. Não expõe o delegate/Pool/ALS.
5. O registry implementa `OnApplicationBootstrap`: exige exatamente um claim/bind
   configurado, sem falha, e então ativa. Todas as dependências de bootstrap já
   devem estar resolvidas; duplicação eager impede chegar a esse hook com sucesso.
   Configuração que borbulhou para request scope e não produziu binding falha aqui.
6. Chamada antes de active **falha imediatamente**, sem esperar uma Promise de
   bootstrap: esperar de dentro de construtor/`onModuleInit` poderia causar deadlock.
   Duplicata ou config falha nunca permite chegar ao Pool pelo delegador.
7. `onModuleDestroy` fecha o gate, sem `pool.end()` ou cancelamento SQL. Trabalho já
   iniciado não é revogado. Aplicação interrompe ingressos, aguarda requests/unidades
   pendentes e encerra seu Pool uma vez; biblioteca não assume esse ownership.

`OnApplicationBootstrap` é por módulo, não um callback público “app.init retornou”.
Depois de active, um hook posterior da aplicação pode operar ou falhar; não prometer
atomicidade de todo bootstrap. O uso anunciado ao consumidor começa após `init`/
`listen` resolvido. Grafo lazy alterado após inicialização fica fora deste boundary.

**Limite importante de ordenação:** pôr claim primeiro em `inject` não serializa a
instanciação dos demais providers Nest. Uma factory/dependência da aplicação pode
ter efeitos próprios antes da recusa de outro registro. A garantia é **zero chamadas
da biblioteca a Pool.connect/query/end e zero criação de Pool pela biblioteca** no
bootstrap duplicado. Não é sandbox contra I/O arbitrário de providers externos.
O gate impede também que um consumidor eager provoque SQL via executor ainda não
ativado. Se a factory011 fizer I/O na construção, este desenho não se aplica até
alinhar esse contrato; não mascarar com stub.

### Boundary real de duplicação

| Situação | Resultado requerido |
| --- | --- |
| Duas chamadas `forRoot`, mesmo objeto de opções ou valores idênticos | Dois marcadores; bootstrap falha por duplicata detectável. |
| `forRoot` + `forRootAsync`, ou duas factories async | Mesma regra; sem eleição de vencedor. |
| Dois módulos consumidores importam/reexportam **o mesmo DynamicModule já criado** | Se Nest deduplicar o objeto, um registro lógico e executor único. Testar identidade, não apenas equivalência de resultados. |
| Dois contexts distintos, inclusive reutilizando o objeto DynamicModule | Registries/executores/ALS/snapshots próprios. Pool/authorizer/relations explicitamente compartilhados pelo consumidor não são magicamente clonados. |
| Duas cópias físicas do pacote ou classes/module definitions duplicadas pelo loader | Fora do suporte: não prometer detecção/coordenação entre registries independentes. |
| Mutação/clonagem da metadata retornada, override de providers internos, lazy loading, multibanco/namespaces | Fora do boundary inicial; sem promessa de coordenação ou prevenção de uso hostil do container. |

Recomendação de uso: configurar uma vez em módulo de infraestrutura e reexportar
`TenancyModule`; demais módulos importam essa infraestrutura, **não chamam forRoot
novamente**. Não adicionar `forFeature`, options `isGlobal` ou múltiplos tokens/DBs.

## 3. Assinatura async candidata: tuple explícita sem erasure

**Especificação type-only, não compilada nesta entrega.** Nomes propostos para
Dev012; import paths relativos indicam módulos a implementar, não exports existentes.

```typescript
import type { DynamicModule, InjectionToken, ModuleMetadata } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { TenantDatabaseOptions } from '../drizzle/contracts.js';

type DependencyTokens<TDependencies extends unknown[]> = {
  readonly [K in keyof TDependencies]: InjectionToken<TDependencies[K]>;
};

interface AsyncTenancyOptions<
  TRelations extends AnyRelations,
  TDependencies extends unknown[],
> {
  readonly imports?: NonNullable<ModuleMetadata['imports']>;
  readonly inject: NoInfer<DependencyTokens<TDependencies>>;
  readonly useFactory: (...dependencies: TDependencies) =>
    TenantDatabaseOptions<TRelations> | Promise<TenantDatabaseOptions<TRelations>>;
  readonly useClass?: never;
  readonly useExisting?: never;
}

export declare class TenancyModule {
  static forRoot<TRelations extends AnyRelations>(
    options: TenantDatabaseOptions<TRelations>,
  ): DynamicModule;

  static forRootAsync<TRelations extends AnyRelations, TDependencies extends unknown[]>(
    options: AsyncTenancyOptions<TRelations, TDependencies>,
  ): DynamicModule;
}
```

Tuple é inferida dos parâmetros **anotados** da callback; `NoInfer` impede símbolos
fracos de alargarem essa inferência. `inject` é obrigatório, inclusive `[]`, com
aridade/ordem declarada; dependências opcionais não entram no subset inicial.
Retorno mantém `TRelations` concreto; não substituir por `TenantDatabase<AnyRelations>`.
Adapter Nest privado pode retornar `FactoryProvider<TenantDatabase<TRelations>>`
com callback tipada `(claim: RegistrationClaim, ...dependencies: TDependencies)`
e `inject: [CLAIM_TOKEN, ...options.inject]`, sem `any`, assertion/cast ou acesso
a internals. Factory de opções fica igualmente tipada; não usar `unknown[]` para
apagar a tuple no adapter. A compatibilidade desse adapter deve ser compilada
contra as declarations reais Nest12, preservando as sete tuplas aceitas separadas.

Exemplo **não executado**, assumindo `relations`, `InfrastructureModule`, tokens
de Pool/authorizer e contratos já definidos pela aplicação:

```typescript
type AppDb = TenantDatabase<typeof relations>;

const configured = TenancyModule.forRootAsync({
  imports: [InfrastructureModule],
  inject: [APP_POOL, APP_AUTHORIZER],
  useFactory: async (
    pool: Pool,
    authorizer: TenantAuthorizer,
  ): Promise<TenantDatabaseOptions<typeof relations>> => ({
    pool,
    authorizer,
    relations,
    tenantIdType: 'text',
    settingKey: 'app.tenant_id',
  }),
});

// Provider de aplicação: callback anotada preserva AppDb no consumidor.
const consumer = {
  provide: DocumentService,
  inject: [TENANT_DATABASE],
  useFactory: (db: AppDb) => new DocumentService(db),
};
```

`TENANT_DATABASE` é o token público intencional único de `/nest`, symbol local
com identidade de módulo, não `Symbol.for`. Consumer com `@Inject` também precisa
anotar `AppDb`. **Nest não reifica relations/generics**: symbol e `InjectionToken<T>`
não provam que APP_POOL foi ligado a Pool nem que dois symbols foram ordenados
corretamente. A tuple verifica aridade/tipos declarados da callback, não o grafo
runtime dos tokens. Não inventar token nominal com casts para alegar essa garantia.
Config validada em runtime rejeita valores incompatíveis; compatibilidade real de
relations/driver ainda depende de 011 e dos consumers. Factory tipada que retorna
objeto incompatível precisa ser rejeitada estaticamente nos negativos.

## 4. Validação e superfície pública

- `forRoot`: somente opções concretas válidas; authorizer obrigatório. Validar
  entrada e revalidar/capturar snapshot no provider, antes do executor. Nenhum
  seletor async ou DB/client/factory custom do ORM é aceito nesse caminho.
- `forRootAsync`: exatamente `useFactory`, callable, e `inject` explícito/consistente;
  zero seletor, presença de `useClass/useExisting` (mesmo undefined em JS), selector
  adicional desconhecido, null/undefined/retorno inválido são erro claro. Não criar
  precedência silenciosa. Throw/reject é erro, nunca fallback para default permissivo.
- Dependência ausente falha por resolução Nest; promise de factory precisa resolver
  antes de validar/bind/ativar e de injetar qualquer consumer dependente. Request-scoped
  authorizer não é suportado: bootstrap sem binding eager falha, não inicia contexto
  permissivo. Não afirmar detectar toda implementação que esconda estado de request
  num objeto singleton fornecido pela aplicação.
- Provider do executor/opções/registry tem `Scope.DEFAULT`; evitar dependencia de
  metadata inferida para wiring: factory providers e `inject` explícitos são API
  pública. Aplicação de `Module(metadata)(Class)` também é pública quando for
  necessário declarar módulos sem alterar flags TS; não modificar config base aqui.
- Nest exports somente módulo/token/contratos deliberados. Pool, client, config,
  registry/claim/marker, delegate, `run`, ALS/base DB e bypass não são exports.
  Provider interno não é sandbox contra aplicação confiável que inspeciona/override
  o próprio container. Nenhum Nest import vaza para o root independente.
- Biblioteca emite erros próprios de configuração sanitizados, sem serializar config,
  DSN, tokens, principal ou causa externa arbitrária. Falha de provider externo antes
  da callback pode ser logada pelo próprio Nest: logger/error boundary da aplicação
  precisa de política própria. Não alegar sanitização de todos os logs do framework.
- AuthGuard continua **da aplicação**; controller/service fornece access explícito.
  Nada instala middleware autenticador, JWT decoder, tenant de header confiável ou
  transação automática por request. HTTP abort não implica cancelamento SQL.

## 5. Alternativas e prova mínima antes de ratificar runtime

| Alternativa | Disposição |
| --- | --- |
| Registry singleton **por container**, claim eager, marcador privado e gate de lifecycle | Escolhida: shared modules/factory providers/hooks públicos, estado por aplicação e nenhum SQL no bootstrap inválido. |
| ModuleRef público usado apenas para buscar token | Não enumera/concilia sozinho dois registros. Não usar lookup ambíguo como prova de unicidade nem introduzir service locator para resolver generic. |
| Inspecionar container/module tokens privados, global WeakMap ou Symbol.for | Rejeitada: acoplamento interno/estado cross-app, contraria o boundary. |
| Recusar somente no construtor ou onModuleInit de cada módulo | Insuficiente para impedir uso eager do primeiro executor antes da segunda recusa; gate anterior ao Pool é necessário. |
| Aguardar barreira do bootstrap dentro de async provider | Rejeitada: pode impedir a própria conclusão de bootstrap/lifecycle e deadlockar. |

**Sem instalação/probe novo nesta entrega.** Não há blocker humano novo; o parecer
depende de evidência técnica pública ainda ausente. Primeiro probe mínimo, quando
a story puder iniciar: Nest12 real, providers de configuração/registry e sentinelas
sem DB para provar deduplicação, claim/ativação e lifecycle. Isso prova apenas DI;
não substituir factory011 por um stub para alegar integração/executor/HTTP.

Se Nest deduplicar dois registros com marcadores distintos, não compartilhar o
registry estático, não chamar o hook no valor produzido por factory, ou se o
adapter de tuple exigir erasure/casts, **parar com blocker e resultado preciso**.
Não ler container privado nem instalar global hack; rever somente esse mecanismo
antes de runtime012. Documentação pública sustenta a proposta, não o resultado
dessas combinações específicas no runtime-alvo.

| Matriz obrigatória futura | Oracle/limite |
| --- | --- |
| DI sync/async válida, Promise retida por barreira | Consumer só recebe executor após opções; mesma instância entre dois providers/módulos que compartilham o registro. |
| Duplicata sync/sync, sync/async, async/async; configs iguais/diferentes; branches em ordem invertida | Bootstrap recusa com erro claro, zero chamadas library Pool.connect/query/end; nenhum primeiro executor utilizável antecipadamente. |
| Mesmo DynamicModule em dois imports/reexports; mesmo objeto em dois application contexts | Um registro por container se deduplicado; dois registries/ALS/executores entre contexts, sem cache estático. |
| Uso eager em constructor/onModuleInit; config request-scoped sem binding eager | Recusa sem I/O e sem deadlock; não abrir HTTP permissivo. |
| Zero/múltiplos seletores, missing dep, factory throw/reject/null, authorizer ausente | Falha antes de operação; sem default, erro sanitizado próprio. Registrar separadamente erros Nest externos. |
| Tipos positivos e negativos | Relations concretas, tx/resultado/metadata preservados; inject com aridade errada, callback/retorno incompatíveis, useClass/useExisting e access inválido rejeitados; symbols trocados não recebem garantia estática fictícia. |
| Duas cópias físicas; lazy/request-scoped/multibanco | Fora do suporte, não contar como detecção de duplicata ou coordenação comprovada. |
| Lifecycle/shutdown/falha parcial | Biblioteca nunca fecha Pool; owner drena e fecha uma vez, app.close/init/claims não deixam recursos/handlers próprios. |
| HTTP + PostgreSQL011 real | AuthGuard → authorizer → acquire/SQL; A/B não vazios, spoofing/ausência de auth/rota pública, erro/rollback/concurrency/reuse/canários, conforme AC4–6. Não substituir por metadata ou teste do registry. |

## 6. Preservação e entrega

Criado somente este documento. Story continua Draft; não houve source, manifests,
lock/config, 009/013 WIP, instalação, gates, DB, child, TMP ou recursos próprios.
Não há cleanup a executar. Memória consultada Nortrez/rls-drizzle, query breve do
novo subsystem: conversa coordenadora, sem mecanismo DI anterior adicional.
Nenhum handoff ativo consumido, spawn, repetição de emissão/doctor ou auto-QA.

SHA-256 dos inputs congelados relevantes:

- `src/drizzle/contracts.ts`: `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3`.
- story012: `703b6f2ca24902a735c3cccfdf0ecbf8f32c9f4a5de206aea6ff9f67412c7b16`.

Hash do último gate histórico verde consultado nesta sessão documental:
`008-gates.json`, `499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`.
Não o reutiliza para a implementação atual, DI012, RC integrada ou suporte Nest.
Verificação desta entrega limita-se a links/anchors, fences, whitespace e
preservação dos dois inputs acima; verdict de QA e G3/G4/G5 permanecem separados.
