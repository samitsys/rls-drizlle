# Dev012 — Probe DI Nest isolado, com sentinelas

**04/11/2026 · Resultado de pesquisa: CLEAN no grafo experimental final.**
Não é QA, implementação da biblioteca, suporte Nest, G4/G5 ou conclusão de AC de
produto. A [story012](../stories/012-nest-http-integration.md) permanece **Draft**;
integração exige **011 Done**. O [desenho012](012-nest-di-design.md) foi somente lido.

## Ambiente e evidência

Execução própria entre **22:44:02Z e 22:52:26Z**, em sandbox novo
`012-nest-di-owned.ZTAC765n` sob o TMP aprovado; removido ao final.

| Componente | Pin efetivamente instalado/usado |
| --- | --- |
| Node / npm | `26.13.0` / `11.20.0` |
| `@nestjs/common` / `@nestjs/core` | `12.3.3` / `12.3.3` |
| `reflect-metadata` / `rxjs` | `0.2.2` / `7.8.2` |
| `typescript` / `@types/node` | `7.0.2` / `26.6.6` |

Manifest, lock, `node_modules`, HOME, cache e npm user/global configs eram próprios.
Ambiente por allowlist equivalente a `env -i`, PATH com Node26 absoluto; sem `.env`,
tokens, preload ou configs pessoais. `npm install --engine-strict` e
`npm ci --engine-strict` normais, ambos **exit0**, scripts habilitados. O aviso de
nova versão do npm foi preservado, não seguido. Sem instalação de
`platform-express`: application contexts públicos bastaram. Sem Drizzle, pg, SQL,
DB, HTTP, Docker ou dependências do checkout no grafo experimental.

O JSON [evidence/012-nest-di-probe.json](evidence/012-nest-di-probe.json) preserva:

- 29 comandos nativos com argv, ambiente, cwd, UTC, PID, stdout/stderr, exit e reap;
- fontes experimentais, fixtures positivas/negativas, JS/declarations emitidos,
  configs, manifest, lock com transitivos/integrities e tooling reconstruível;
- config efetiva, SHA-256 de fontes/inputs, versões instaladas, esperado/observado,
  identidades de registries/markers, traces, contadores e verificações de cleanup;
- falhas próprias e execuções anteriores, sem converter exit de erro em sucesso.

SHA-256 do JSON: `c238491f8252dcaf80c228c50c93f774fa2944a1e2a629b017b7b3e40499cdb6`.

## Compilação e adapter tipado

`tsconfig.base.json` copiado **byte a byte**. Todos os flags mantidos, inclusive
`strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
`noUncheckedIndexedAccess:true` e `noEmitOnError:true`. Sem decorators adicionais,
supressão, shim, cast/assertion de tipos, `any`, `noCheck` ou transpile-only.

O grafo completo positivo/runtime compilou com **tsc nativo exit0, stdout/stderr
vazios**, antes de cada execução JS admitida. A última compilação terminou
**22:50:22.969Z**; runtime final iniciou **22:50:28.388Z**. Hashes de fontes conferidos
contra essa compilação antes do runtime. Nenhum waiver G3 foi aplicado.

O adapter experimental usa `FactoryProvider<Config<S>>`, callback
`(claim: Claim, ...dependencies: D)` e `inject:[CLAIM,...options.inject]`;
`NoInfer` preserva a tuple inferida de dependências anotadas. `S`, callback e
resultado são tipos **próprios sentinela**, não Drizzle/`TRelations`/tx real.

Sete negativos separados, todos **exit nativo1 esperado**, um diagnóstico local
cada, nenhum de dependência e nenhuma emissão:

| Fixture | Rejeição observada |
| --- | --- |
| `arity` | TS2322: um token para dois parâmetros |
| `return` | TS2322: retorno sem verifier obrigatório |
| `callback` | TS2322: parâmetro incompatível com a tuple explícita |
| `useClass` / `useExisting` | TS2322: seletor não permitido |
| `shape` | TS2339: campo inexistente no shape concreto |
| `result` | TS2322: resultado `number` não atribuível a `string` |

Controle positivo: **symbols trocados também compilam**. Tokens Nest não oferecem
vínculo nominal token/valor nem garantia estática de ordenação; isso não foi
mascarado. A assinatura real de `TenantDatabase`, relations, tx/metadata/resultados
e bridge009/011 continua **PENDING**.

## Runtime: 28 cenários com oracles satisfeitos

Somente APIs públicas: `Module(metadata)(Class)`, `DynamicModule`, factory providers
com inject explícito, `Scope.DEFAULT`, `NestFactory.createApplicationContext`, hooks,
`app.get` e `app.close`. Registry privado em módulo estático; marcador UUID novo por
registro. Nenhum estado global, `Symbol.for`, container privado ou algoritmo de token.

Uma callback **exclusivamente de instrumentação do probe**, opcional como segundo
argumento de `forRoot*`, permite observar referências de registry durante bootstrap
rejeitado. O Set pertence à fixture; não cria estado por aplicação nem muda claims,
binding ou ativação. Não é API proposta para o produto.

| Casos | Resultado observado |
| --- | --- |
| Sync + lifecycle | Snapshot próprio, um bind; hook no **objeto retornado pela factory do registry** ativou o gate. Após close, `E_GATE_CLOSED` imediato. |
| Async com barreira | Factory invocada uma vez; antes da liberação, zero consumers e acessos. Depois, um consumer e mesma identidade de port. |
| 12 duplicatas | Sync/sync, sync/async, async/async × mesmo objeto/config diferente × ordem invertida: **E_DUPLICATE**, dois markers distintos no mesmo registry, estado failed e gate recusado; todos os contadores de acesso zerados. |
| Mesmo DynamicModule por dois módulos/imports/reexport | Um claim/bind observado, mesmo registry e **mesmo port por identidade** em consumers independentes. |
| Mesmo objeto em dois application contexts | Registries, ports e snapshots distintos; duas invocações da factory, uma por context. Fechar o primeiro não desativou o segundo. O recurso explicitamente compartilhado pelo owner continuou compartilhado. |
| Constructor + onModuleInit eager | Duas recusas síncronas `E_GATE_CONFIGURED`, sem espera por bootstrap e zero acesso antes da ativação; operação após init funcionou. |
| Factory throw/reject e entrada inválida | `E_FACTORY` sanitizado; zero acesso e nenhum canário da causa em stdout/stderr. |
| Missing provider | Rejeição Nest `UnknownDependenciesException`; zero invocações da factory e acessos. |
| Dependência request-scoped sem binding eager | Registry recusou bootstrap com `E_BOOTSTRAP`; zero invocações da factory e acessos. |
| Quatro seletores inválidos | Validator compartilhado com `forRootAsync` recusou ausência de factory, `useClass:undefined`, `useExisting` e chave extra, antes de criar módulo. |
| Hook posterior da aplicação falha | O registry já estava active: um acesso sentinela ocorreu antes de `E_LATER_BOOTSTRAP`. Confirma o **limite de não atomicidade do bootstrap inteiro**, não uma garantia de zero acesso nesse caso. |

Os casos de null/verifier ausente passam pelo decoder `unknown` dentro de uma
factory tipada, que lança antes do retorno; **não são uma callback tipada retornando
literalmente null**. Seletores inválidos em runtime exercitam diretamente o mesmo
validator de entrada; chamadas tipadas ilegais são os negativos separados acima.

`ResourceSentinel` é apenas contagem em memória, não Pool nem executor. Nos bootstraps
inválidos, `libraryCreate/connect/query/end/delegate` ficaram **0**. O fechamento
do módulo manteve `end:0`; somente o owner chamou `ownerEnd()` uma vez. Isso prova
a fronteira do experimento, **não** a inércia/ownership de uma futura factory011.

## Execuções, correções e parada

Numeração corresponde a `commands[].executionIndex` do JSON:

| Execução | Motivo / resultado |
| --- | --- |
| 1–2 | Confirmar Node/npm: exit0. |
| 3–4 | Install e ci normais próprios: exit0. |
| 5–6 | Config efetiva e primeiro tsc: **falha própria**, TS2552 na anotação de retorno do helper Root; zero JS executado. |
| 7–8 | Corrigir o helper usando `Type<unknown>` público; config/tsc0. Repetição: **falha própria**. |
| 9 | Primeiro runtime: **falha própria** de oracle, `Error.name` não era o nome da classe Nest. Exit1 real preservado. |
| 10–12 | Corrigir oracle para `constructor.name`, incluir positivo de tipos e persistência em finally; config/tsc0/runtime0, 28 casos. Repetição: **falha própria**. |
| 13–19 | Negativos `arity`, `return`, `callback`, `useClass`, `useExisting`, `shape`, `result`: sete exits1 esperados. |
| 20–22 | **Finding de evidência:** copiar arrays de trace para evitar mutação pós-close, registrar identidade/markers nas duplicatas e ownerEnd. Novo grafo: config/tsc0/runtime0, 28 casos. |
| 23–29 | Mesmos sete negativos após essa mudança de fonte. Repetição: **finding**. |

Sem retrabalho de prompt, subdelegação, QA ou gates da biblioteca. Parada após a
prova DI/type-adapter experimental; não ampliar o recorte para implementação.

## Cleanup e limites preservados

Todos os contexts **retornados** foram fechados com `await app.close()`, inclusive
finally. Em falha de `createApplicationContext`, a API pública não devolve referência
do context parcial: esses objetos sem I/O próprio ficaram contidos no processo
filho delimitado, que terminou e foi aguardado. Não se afirma `close()` do context
parcial nem atomicidade de bootstrap/shutdown arbitrário de uma aplicação real.

- 29 filhos registrados/reaped; nenhum timeout, listener HTTP ou recurso de DB.
- `ps` confirmou ausência dos PIDs próprios antes e depois da remoção.
- `lsof` confirmou ausência de handles de rede dos filhos próprios antes do cleanup.
- Fontes/lock/resultados preservados **antes** de remover somente o sandbox owned.
- Remoção e ausência do sandbox confirmadas às **22:52:26Z**; zero resíduos próprios.

Duas cópias físicas, loader duplicado, lazy loading, mutação de metadata/overrides e
multibanco não foram testados nem ganham promessa de coordenação. Nenhum ALS,
executor SQL, AuthGuard/HTTP, PostgreSQL/RLS, consumidor do pacote ou suporte Nest
foi provado. AC2/3 de produto, G3 integral/G4/G5 e QA permanecem separados.

Somente estes arquivos foram escritos no checkout:

- `docs/implementation/012-nest-di-probe.md`
- `docs/implementation/evidence/012-nest-di-probe.json`

Inputs lidos (SHA-256 também no JSON): story012
`ac60b0d3307849bf1adae538fdb2ecbe7f6d8b8b5a075765c0cb0f03884dadc5`;
desenho012 `0319069be21c5b81d2b1f98625d259a42c3228072a0a5046ba2bb54cb71a709f`;
contratos009 `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3`.
Nenhum manifest, lock, `node_modules`, source, config, story ou lifecycle compartilhado
foi editado pelo pesquisador. Não há Git neste checkout; não existe diff Git a alegar.

**Memória consultada: sim — contexto reaproveitado do coordenador**, incluindo pins,
registry20:14Z, limite do probe histórico, sete diagnósticos009 e ausência do executor011.
Sem chamadas de memória no meio da tarefa, consumo de handoff ou escrita durável extra.
