# QA018 — Q2, freeze D2

## Veredito

**PASS — restrito à story018 e ao recorte DI/unidades revisado**, 06/11/2026,
QA independente. **Q1-F1, Q1-F2 e Q1-C1 fechados; nenhum finding novo aberto.**
Os gates desta rodada exercitaram a mudança real de testes, sem alteração de source
runtime desde Q1. Não é TSC strict PASS, suporte geral a proxies, validação SQL/RLS,
pacote instalado ou tarball. Story mantida em **Review**, sem edição pela QA.
O relatório [Q1](018-private-nest-registration.md) e seus raws permanecem históricos,
sem reescrita; o presente parecer sucede suas ressalvas de cobertura/documentação.

## Fechamento dos findings

| Finding | Evidência D2 | Resultado |
| --- | --- | --- |
| **Q1-F1 — matriz A2 incompleta** | `packages/tenancy/tests/nest-module.test.ts:362–387`: REQUEST legacy/context × none + quatro DEFAULT + dois REQUEST × ambas as ordens × proxy on/off. Raw confirma **56/56**:8 isolados,32 com DEFAULT,16 com REQUEST;28 proxied/28 não proxied. | **Fechado.** INCOMPLETE somente isolado; duplicatas exigem DUPLICATE exato. Factory REQUEST/authorizer permanecem zero, Pool inerte e cleanup preservados. |
| **Q1-F2 — negativos somente após ativação** | `packages/tenancy/tests/nest-module.test.ts:282–337`:11 negativos em unreserved/reserved/issued, mais um positivo de idempotência antes/depois da emissão/bind/ativação e closed absorvente, inclusive após fail. Os quatro negativos ativos anteriores em `:263–280` continuam presentes. | **Fechado.** Sem reserva, marker estrangeiro/shape/forwarder e reemissão pré-bind são recusados. Binding emitido antes da falha não faz bind/ativa depois; bootstrap e nova reserva também recusam. Reserva legítima repetida preserva binding, sem reabrir closed. |
| **Q1-C1 — estados/código do ADR** | `docs/decisions/0011-private-nest-registration.md:82–122` explica `claimed/issued:false` como reserva lógica e `issued:true` como emissão; register inválido sempre BINDING_INVALID e duplicação DI via reserve é DUPLICATE. | **Fechado documentalmente.** Corresponde ao source runtime intocado, sem mudar comportamento para acomodar o texto. |

`privateRegistry` obtém **o factory real** pela metadata pública (`Reflector.get`),
invoca-o localmente e envolve o registry real em Proxy. Não substitui o registry por
implementação permissiva, não adiciona export/testhook, não usa internals do container
e não faz uma capacidade trafegar no grafo DI. São testes diretos da máquina de
estados, distintos dos testes com bootstrap Nest real. Não precisam alterar metadata.
O instrumentador Nest existente continua restaurando factories em `finally`.

Não identifiquei weakening: os negativos ativos, gates eager/closed, duplicados
regulares, reexport, contexts independentes e assertions de recursos anteriores
foram preservados. A matriz anterior foi expandida, não substituída por erro genérico;
os asserts exigem código/mensagem exatos. Nenhum cast para apagar inferência, supressão,
mudança de contrato público ou relaxamento da configuração foi introduzido em D2.

## AC1–7 — avaliação consolidada

| AC | Resultado no escopo |
| --- | --- |
| AC1 | Capacidade local ao factory/closure, reservation primitiva e ausência de claim no DI preservadas. Inspeção Q1 reutilizada; source com hash idêntico. |
| AC2 | Unicidade, matriz regular e matriz A2 completa exercitadas; reexport deduplicado e factory async uma vez/context preservados. |
| AC3 | Eager recusa sincronamente antes de authorizer/callback/acquire; async inválida/incompleta e interrupções failed/closed continuam fail closed, Pool consumer-owned. |
| AC4 | Quatro entrypoints reutilizam o mesmo DynamicModule em dois contexts independentes; falhar/fechar A não invalida B, cuja transaction chega à negação de autorização. |
| AC5 | Proxies de identidade nova incluem registry e DB, sem receiver rebinding; invariantes e A2 executados com instrumentação. Evidência vermelha da baseline permanece a do principal/Q1, sem rerun. |
| AC6 | Negativos ativos e pré-bind, idempotência da reserva, emissão única, forwarding/receiver e estados absorventes cobertos, sem ampliar confiança no container. |
| AC7 | Gates, classificações exatas, freeze, cleanup e limites registrados nesta rodada; ADR reconciliado. Não emprestada evidência instalada anterior ao novo output. |

## Execução única dos gates D2

Motivo de Q2: **finding**, com código de testes novo após Q1. Não é retrabalho de
prompt nem repetição para obter verde. Reutilizados coletor/leitor validados em Q1,
com novos scripts `run-q2.mjs`/`analyze-q2.mjs` e destino separado `q2/`.
Nenhuma falha de coleta nesta rodada; nenhuma repetição de gate ou DI separado.

**Cwd:** `/Users/satanare/dev/rls-drizzle`.
**Runtime:** Node **26.13.0**, executável absoluto instalado e PATH da mesma versão;
npm **11.20.0** e identidades físicas reaproveitadas dos raws Q1. A preflight de
instalação existente e comparação integral dos inputs reconfirmaram as identidades,
sem redescobrir paths/versões nem repetir consultas externas.

| Comando | UTC início → fim, 06/11/2026 | Exit externo | Resultado |
| --- | --- | ---: | --- |
| `npm run lint` | 19:21:01.701Z → 19:21:02.049Z | 0 | Zero warnings/erros, deny-warnings mantido. |
| `npm run typecheck` | 19:21:02.050Z → 19:21:04.610Z | **1** | **Native1, quatro TS2420 exatos, zero inesperados; WAIVER_APPLIED/ADR0010. Não é TSC PASS.** |
| `npm test` | 19:21:04.615Z → 19:22:10.391Z | 0 | **1080/1080**; fail/cancelled/skipped/todo0. Compile-checked original e node:test, sem emissor alternativo. |
| `npm run build` | 19:22:10.394Z → 19:22:17.494Z | 0 | Wrapper0, checker1/emitter**2**,58 outputs; emissão condicionada, **não TSC PASS**. |

Raws novos: [`evidence/018-private-nest-registration/q2/`](evidence/018-private-nest-registration/q2/).
`06-lint.json`, `07-typecheck.json`, `09-test.json` e `10-build.json` preservam argv,
cwd, UTC start/end, exits, stdout e stderr completos. Sem timeout, signal ou spawn
error nos gates. `08-type-classification.json` mantém o resultado do classificador
existente por tupla física/posição/código/mensagem/multiplicidade, sem reparser novo.
`13-summary.json` é análise dos mesmos raws, não nova execução de produto.
O diretório de evidências continua ignorado pelo Git; raws preservados localmente,
sem staging forçado nem alteração de ignore.

As quatro tuplas admitidas são Cockroach policies14:15/roles7:15 e Pg policies14:15/
roles8:15, TS2420, multiplicidade1 e mensagens exatas. `strict:true`, EOPT true,
`skipLibCheck:false`, sem noCheck/transpile/type stripping. Preparações test/build:
checker1 e emitter2, quatro exatos em cada etapa. Negativos do executor no pipeline
original:16 rejeições locais exatas por tentativa removed/repaired, mais quatro
upstream, native1; sandboxes removidos. Tipos Nest/context e demais negativos não
mudaram desde Q1 e permaneceram no checker completo, sem TS2578 novo. Nenhum smoke
instalado23+11 anterior foi reexecutado ou atribuído ao novo output.

### Contagens obtidas do raw

- **1080 testes totais**, não contagem presumida a partir do plano.
- **140 testes no arquivo Nest**:123 com application context Nest real,12 diretos
  de registry real e cinco selectors pré-DI/harness. Todos aprovados.
- Dos123 com context real, **95 caminhos instrumentados** e28 explicitamente sem
  proxy. Os12 diretos também usam Proxy real no registry; não são bootstrap Nest.
- Quatro testes focais legacy/context sync/async mantêm contagens explícitas de um
  registry e um executor por cada um dos dois contexts: **16 objetos proxied** nesses
  quatro testes, além dos proxies dos outros casos. Não confundir caminhos de teste
  com número global de instâncias Proxy.
- Matriz A2: **56 casos**,32 DEFAULT/16 REQUEST/8 isolados; negativos pré-bind11 e
  positivo de idempotência1. O acréscimo de44 em relação a Q1 é32 de matriz +12 diretos.

## Freeze e integridade

`02-q1-input-comparison.json`: dos **10093 inputs**, **somente**
`packages/tenancy/tests/nest-module.test.ts` mudou desde Q1. Os outros **10092**,
incluindo todo src, fixtures de tipos, scripts/pipeline, manifests, lock, configs e
dependências físicas, são byte-idênticos ao snapshot Q1. Documentos não pertencem
ao universo de inputs desse coletor e foram revisados separadamente.

| Input | SHA256 no freeze D2, antes = depois |
| --- | --- |
| `packages/tenancy/src/nest/module.ts` | `9d5a6d526122510dc2748e6d29dd7de3615ffdead86797601f8d2ec591437ce8` — igual a Q1 e ao exigido pelo usuário |
| `packages/tenancy/tests/nest-module.test.ts` | `a7986fec0028d6c37ccdfa99558dc1657c3381dce5bc988cf12507e9b13b6187` |
| `package-lock.json` | `ced76dac9368d030dd8d4e58924743a26047130667516ce59191b8a688a9111f` |
| `tsconfig.base.json` | `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036` |

Digest integral antes/depois:
`42c30cb5a56a1fac6780be6507e164b43b0a12dd3c391ad7a576ad17a80b7e39`.
`04-freeze-before.json`/`11-freeze-after.json` guardam os manifestos completos,
`unchanged:true`. Hash anterior do teste Q1 preservado na comparação, sem sobrescrita.

## Cleanup e limites

- `05-cleanup-before.json`/`12-cleanup-after.json`: nenhum `012-inert-pool-*` ou
  prefixo018 no tmp real do processo; `.checked-lease` ausente antes/depois.
- Apps obtidas são fechadas; Pools inertes encerrados uma vez pelo owner, com
  assertions de ended/diretório ausente e zero connect/acquire. Testes diretos
  destroem seu registry em cleanup; bootstrap recusado não entrega app ao chamador.
- Stagings e negative sandboxes das preparações test/build confirmados ausentes;
  grupo runtime pid/pgid36086 com `groupEmpty:true`, sem escalada/falha.
- Outputs ignorados naturais `.test-dist`, `dist`, receipts e `.checked-*`
  preservados. Nenhum resíduo alheio foi removido.
- Sem baseline/probes históricos, DI separado, instalação, PostgreSQL, Docker,
  servidor HTTP, tarball/consumidor instalado, recurso externo, CodeRabbit, agentes,
  commit/push/PR ou publicação. Sem edição de produto/testes/story/registro do coordenador.
- Garantia restrita ao forwarding transparente definido no ADR0011. Não protege
  contra overrides hostis, captura de capacidades, replay de factories ou hooks
  suprimidos; DI-only não comprova isolamento RLS/SQL/ALS.

## Execuções, memória e documentação reaproveitada

| Execução Q2 | Motivo | Resultado |
| --- | --- | --- |
| Revisão D2 e comparação Q1 | **finding:** F1/F2/C1 + delta real | Fechamentos verificados, sem novo requisito ou autocorreção. |
| Coletor Q2, quatro gates | **finding:** testes alterados exigem gates do novo freeze | Uma vez por comando; runtime e inputs preflight válidos, sem falha própria/retrabalho de prompt nesta rodada. |
| Leitor Q2 e relatório | Reutilizar raws para contagens/classificação/cleanup | Sem reexecutar produto. Critério de parada atingido. |

Conferências finais somente leitura: `git diff --check` exit0 e `git status --short`;
nenhuma transição da story ou alteração fora dos arquivos QA autorizados.

**Memória consultada: sim** — busca018/Q1 e contexto já obtido em Q1, resumo do
coordenador,012/015–017 Done e ADR0010. Nenhum handoff alheio consumido.
**Documentação grounded-docs reaproveitada:** Nest custom-providers, lifecycle-events
e execution-context/Reflector; common/core **12.3.3**, Node **26.13.0**. Drizzle
**1.0.0-rc.5**, TS **7.0.2**, pg/@types **8.23.1**, mysql2 **3.24.6** e demais
dependências mantêm identidades Q1; não houve mudança de API externa ou consulta
redundante. PASS é do recorte experimental018, não uma nova declaração de suporte.
