---
story_id: "012"
depends_on: ["011"]
readiness_scope: "GO_INTEGRATED_PG_OWNED_NEST"
staged_requires: ["coordinator-dispatch", "FINAL012-design-and-probe", "frozen011-candidate-manifest-hashes"]
execution_readiness_scope: "DI_ONLY_CANDIDATES_SNAPSHOT"
di_only_requires: ["distinct-executor-dispatch", "frozen012-prod-and-test-v2", "immutable011-parent", "unchanged009-pipeline-admission-and-receipt", "inert-owned-unix-pool"]
research_readiness: "CLEAN-FINAL-probe-do-not-rerun"
research_requires: ["012-nest-di-design", "owned-tmp-install", "native-strict-tsc0-before-js"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["real-nest-di", "http-postgres-e2e", "public-export-types"]
---

# 012 — Integração NestJS DI e HTTP real

## Status

Done

**Review → Done pelo coordenador (05/11/2026):**
[`QA-C final`](../qa/012-integrated-nest-review.md), JSON SHA-256
`907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf`,
consolidou AC1–6 com `HTTP_SCOPED_26_CASES_VALIDATED / PASS_SCOPED_QA_C`.
Nenhum finding aberto. O fechamento usa a aprovação independente, não aprovação do
autor; checklist/File List reconciliados sem repetir gates. Freeze74/deps9810
`2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4`
conferido antes/depois pelo QA e74 fontes reconferidos pelo coordenador.

Instalação normal0, lint0, suite530/530 com DI29 e HTTP original exit0/26 cenários
derivados das assertions concluídas. Cleanup original confirmado e consulta externa
do container identificado; sem inventar eventos individuais, PIDs backend ou ID da
rede não exportados. CLI013 mínimo consolidado por hashes, sem replay. Receipt
`bc1cf696-8e51-4074-bced-4549bec650e6` preservado. G3 segue native1/exatas7, não
tsc PASS; G5/build/pack/consumer/core-only instalado e compatibilidade geral não
aprovados. Auth de fixture é DEMO e abort HTTP não implica cancelamento SQL.
As notas de fases/PENDING abaixo são histórico; este é o estado vigente.

**InProgress → Review (05/11/2026):** integrador entregou
[`012-integrated-nest.md`](../implementation/012-integrated-nest.md), JSON
`fe97d4fcd5941af5c252d7adccb409e6e6d6c8f18b2a0144d99f445128fcba5e`.
Oito fontes aplicados, única instalação normal exit0/104 pacotes adicionados,
`/nest` e peers opcionais. Nenhum gate executado pelo autor. Freeze combinado
`6965b40721caaac5e112c661023932277fe42e882d66844814c6868c255471ed`;
74 inputs source/manifests/configs e 9810 entradas físicas de dependências.
QA independente recebe os gates/DI e preserva receipt para HTTP posterior com
lease serial009; sem repetir preparo ou runtime SQL011 imutável.

**Findings de integração recebidos:** QA `c8999ec3…3e64d5` encontrou warning
`F012-GDI-01` no drain do helper e `F012-GDI-02` na fixture009 que copia o manifest
com `/nest`, mas não seus fontes. Suite529/530, DI29/29, native1/exatas7/zero novas;
receipt revogado, HTTP não admitido. Review mantido durante remediação.

**Transferência serial estreita de ownership009 ao coordenador:** autorizada somente
a cópia de `src/nest` na função `fixture()` de
`packages/tenancy/scripts/checked-tooling.test.mjs`, para reconciliar fontes/exports
reais. Nenhum outro corpo/negativo/oracle/completude/lease/classificador é alterável;
`compile-checked.mjs`/`run-tests.mjs` continuam read-only. Junto à remoção do spread
redundante no helper, são dois ajustes pequenos sem mudança de produto ou segurança,
executados pelo principal conforme regra <=20 linhas. QA independente revalida o
delta e os gates uma vez; principal não executa gates nem aprova a própria entrega.

**Revalidação dos fixes recebida:**
[`012-integrated-gate-fixes-review.md`](../qa/012-integrated-gate-fixes-review.md),
JSON `a7e4430f…3864f`, fechou F012-GDI-01/02 sem finding novo: lint0,
native1/exatas7/zero novos (não tsc PASS), suite530/530 incluindo DI29. Freeze
`2f15b257…566e1e4` e receipt fresco `bc1cf696-8e51-4074-bced-4549bec650e6`
preservados no root para a primeira lane HTTP26, sem nova preparação.
GO HTTP sob despacho: encaminhar flag `--012-http-runtime-authorized` com os
originais009 `leaseAsync`, `verifyReceipt`, `superviseRuntime`; não alterar runner,
fontes/fixtures/outputs ou criar supervisor. QA-C final ainda pendente; Review mantido.

### Prontidão e transições vigentes — 05/11/2026

**Draft → Ready → InProgress**, nesta ordem, pelo coordenador. Dependência011
conferida Done após `PASS_SCOPED_QA_B` (JSON `69888c85…fd72a4`), freeze14
`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
AC1–6, desenho DI e boundary de duplicação existentes são suficientes; nenhuma
decisão arquitetural nova nem probe repetido. As restrições de fases staged abaixo
são histórico, substituídas **apenas para a integração agora despachada**.

GO de apply para o integrador único: oito candidatos FINAL
`012-pg-owned-staged-migration.json`, SHA
`2fe5732e8f5acc26999ea5a5129680e82fdd2eebbd447c122098e404dd904a1a`,
manifest `b8477d67a87be11bea4d8015c143afedf24e7de983011ebb9e8952a24c09c058`,
e review estático independente `55b75c78…91de8e6`. Reconferir ausência real incluindo
symlinks/ancestrais antes de escrever. Produção011 é a **atual** validada no freeze
final, não o snapshot antigo embutido nesses records. Os21 negativos012 e os16
negativos009 permanecem intactos. Divergência de baseline exige parar, não overwrite.

Integrador pode editar somente oito targets listados, `package.json`,
`package-lock.json`, `packages/tenancy/package.json` e seus dois records novos
`012-integrated-nest.md/json`. Nest common/core/platform-express12.3.3, reflect0.2.2,
rxjs7.8.2 e typesExpress5.0.6 são a receita concreta existente, sujeita à reconferência
latest estável/engines no registry. Preservar root/core sem imports Nest e tornar
`/nest` opcional. Instalação normal engine-strict/scripts normais, sem force,
ignore-scripts, overrides, driver extra ou relaxamento de flags.

Autor aplica/instala e entrega freeze com hashes/comandos/lock/integrities; **não
executa gates de produto para duplicar o QA**. Depois do freeze e despacho próprio,
QA independente executa uma rodada lint/typecheck/test e DI/HTTP/PG reais sobre
emissão009 admitida. Sem alterar pipeline009, fixtures010, CLI013 ou fontes011.
G3 permanece exceção exata native1, não tsc PASS; G4/G5 sem novo waiver. consumidor NestJS externo
continua somente leitura; pack/consumer014 não liberados até012 Done.

**Draft mantido; GO somente de autoria staged em TMP próprio, após despacho.**
`depends_on:["011"]` continua exigindo 011 Done para a integração da biblioteca.
Metadata de fases é informativa, não promoção Ready nem alteração do DAG de entrega.
Probe anterior concluído não deve ser repetido por inércia. Apply012 continua
bloqueado por 011 Done/QA-B/Ready/autorização/hashes; nada é executado nesta preparação.
Exceção específica de execução: DI-only das candidatas reais, conforme seção abaixo,
sem execução HTTP/SQL, apply no root, promoção de status ou conclusão de integração.

## Story / Executor Assignment

Como consumidor NestJS, quero configurar/injetar o executor tipado e chamá-lo após
autenticação, para proteger trabalho SQL real sem middleware/transação global de
request. Executor `@dev`, QA independente; etapas 6–7, U06/U09 HTTP, F01/F02/F03/F15.
Aguarda 011 Done; 013 pode continuar em arquivos disjuntos, sem tocar manifests.
Exceção de pesquisa independente: microprobe em TMP próprio, conforme fase abaixo,
sem source/runtime Nest da biblioteca e sem executor placeholder.

## Contexto e fontes

- [Arquitetura, §6](../architecture.md): sync/async factory, singleton com principal
  explícito, Pool pertence ao consumidor, token genérico anotado, registro por app.
- [Verificação, DI/HTTP/AUTH/CTX](../planning/verification-strategy.md) e
  [plano](../planning/integrated-execution-waves.md), §§3–6: G5 parcial e integração serial.
- [011](011-tenant-sql-executor.md): API SQL real/G4; helpers RLS 010 reutilizados,
  core privado não recebe imports Nest. Autorização da aplicação não vem do header.
- [Desenho DI012](../implementation/012-nest-di-design.md), §§2–5: registry por
  container, markers, claim/gate, dedup/hooks e tuple async.
- [Probe FINAL012](../implementation/012-nest-di-probe.md): 28/28 cenários no grafo
  experimental clean e sete negativos; não comprova ORM/HTTP/DI do produto.

### Reconciliação operacional — candidatas, não integração entregue

- [Execução DI-only](../implementation/012-di-only-execution.md): 29/29 no snapshot
  antigo explicitamente ligado ao parent011; não transferir resultado ao grafo novo.
- [Overlay HTTP FINAL](../implementation/012-http-test-fixes.md), manifest
  `2583bb33…bb19e8`, usa `PostgresFixture`/`executeRlsFixture` com único owner,
  sem novo supervisor, bridge ou IPC de aquisição.
- [QA independente do delta](../qa/012-http-test-fixes-review.md), JSON
  `9ca7aed503abbbb911aa837a0444d54f43f0710767c03427637276d1cf4d10f8`:
  quatro findings fechados somente estaticamente; sem novo finding acionável.
- A primeira checagem da closure nova encontrou três TS7016 de Express e um TS2345
  do helper; [delta mínimo](../implementation/012-http-type-fixes.md), manifest
  `a48ff4fc…dc359`, corrigiu uma linha e acrescentou `@types/express@5.0.6` somente
  à receita TMP. [Validação independente](../implementation/012-http-types-delta-validation.md),
  JSON `1497e8145c577b9c66675bdc0dddee2b4a944bef2900300bd7dc100d236b40b3`:
  instalação0, único noEmit native1/exatas7/zero novos ou TS2578, cleanup confirmado.
  Dois findings resolvidos **somente para tipos desse manifest**, sem tsc PASS.
  Nenhuma emissão, execução HTTP/SQL, apply ou promoção de status é autorizada.

Story continua Draft; 011 Done/QA-B e gates de integração continuam obrigatórios.

## Readiness staged — autoria futura, sem integração

**GO após despacho do coordenador**, com desenho/probe012 finais e inputs011 por
handoff fechado/read-only. Manifests dos JSONs staged011:
`adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df` (produção) e
`32469e18d29066c29a69f8e92c942cb84353d13ee70a561d7f000018f34bf0b3` (testes).
São candidatos futuros, **não factory/pacote instalado**. `createTenantDatabase`,
`settingKey` REQUIRED e generics são o contrato estável para autoria; não inferir
API nova nem ler TMP/WIP/Test013/CLI em revisão.

Perda do erro secundário011 reproduzida; proposta de ajuste AC3 **ainda sem aceite
humano**. Pedido de explicação não é aceite. 011 segue Draft/sem apply, AC3 intacto.
Isso não altera a API pública consumida pela DI. Se ocorrer mudança real de contrato,
parar/reconciliar os candidatos afetados antes de continuar, sem presumir aceite.

### Dev — produção candidata somente no TMP

- `packages/tenancy/src/nest/module.ts`
- `packages/tenancy/src/nest/contracts.ts`
- `packages/tenancy/src/nest/tokens.ts`
- `packages/tenancy/src/nest/index.ts`

### Test — testes candidatos somente em outro TMP

- `packages/tenancy/tests/nest-module.test.ts`
- `packages/tenancy/tests/nest-http.integration.ts`
- `packages/tenancy/tests/nest-contract.types.ts`
- `packages/tenancy/tests/support/nest-http-app.ts`

Owners distintos/disjuntos; uma vaga permite iniciar Dev sem exigir Test simultâneo.
Produção escreve DI real futuro conforme desenho: registry privado por container,
módulo estático/markers/claim/gate, sync/async factory e validação de opções. Classes
privadas cabem em `module.ts`, sem novos paths. Test consome interfaces estáveis e
controle DI, nunca executor/NodePgTransaction fake, stub de import ou casts que
fabriquem inferência. Autoria HTTP não inicia listener nem promete runtime. Sem
transportes/cache/tracing/novos tokens ou naming de pacote; sem editar targets reais.

**Feedback de tipos opcional, não pré-requisito para escrever:** somente com deps
reais disponíveis em snapshot próprio, todo grafo candidato/transitivos e todos os
flags base intactos, Node26.13.0/TS7.0.2/DrizzleRC.5 exato, checker **`--noEmit`**.
Preservar raw/argv/config/exits. Native1 com multiconjunto exato7 ADR0007/zero novos
é classificação, não tsc PASS/G3/gate; se limpo, exit0/zero diagnósticos. Novo erro,
TS2578, dependência ausente ou feedback adiado ficam bloqueados/pendentes, nunca
suprimidos, resolvidos com stub ou substituídos por tipos frouxos.

FINAL012 registra TMP removido; o JSON retém fontes/configs/manifest/lock/integrities,
não demonstra instalação Nest ou archives de pacotes retidos. Não presumir deps
disponíveis por existir receita reconstruível. Preferir cópia física pinada conferida;
não repetir os28 cenários. Se necessária aquisição **só para feedback opcional**, GO
em TMP owned com manifests/lock/HOME/cache/npm configs vazios próprios, env allowlist
sem tokens/.env/preload; install/ci normais engine-strict/scripts normais, sem writes
no root, force/ignore-scripts/override. Registrar necessidade/pins/lock/integrities/
comandos/proveniência. Pins: common/core12.3.3, reflect0.2.2, rxjs7.8.2, TS7.0.2,
tipos Node26.6.6; DrizzleRC.5 e pg/types8.23.1 dos inputs011. platform-express12.3.3
só se o grafo dos testes HTTP já planejados exigir esse peer; sem runtime/listener.

**NO-GO geral de emissão/runtime/suite/DB/HTTP/apply**, salvo a exceção DI-only abaixo:
nenhum checkout src/tests/exports/
manifests/lock/config/root/output compartilhado alterado. Candidatos não entram no
programa atual nem justificam excluir inputs do checker completo src/tests.
QA009 runner já COMPONENT_ACCEPTED_BY_HASH9/9: finding fechado, não reabrir. QA-A
global aguarda freeze Test013/review harness013; aceite de componente não a substitui.
Apply012 exige 011 Done + QA-B, Draft → Ready e autorização/ownership explícitos,
baseline hash/ausência atual conferidos e hunks contextuais. Divergência = parar/
revisar, nunca sobrescrever user work. G4/G5/QA-C/consumer mantêm gates próprios.

Cada autor conserva source bytes UTF-8, targetPath, baseline/ausência, hash/diff do
candidato, manifests011/design/probe usados e comandos/limites em seus registros
próprios. Sem Git, não inventar commits. Antes de remover só TMP owned, persistir
material reconstruível, aguardar filhos do checker/aquisição e confirmar ausência de
processos/temporários na mesma execução; falha de cleanup preserva erro primário.

## Exceção executável — DI-only das candidatas reais012

**GO condicionado ao despacho de executor distinto dos autores produção/Test012.**
Substitui o NO-GO anterior de emissão/execução **somente** para esta lane no TMP,
não para o restante da story. Rodar as candidatas reais, não repetir probe28, trocar
factory por stub, fabricar NodePgTransaction ou modificar source/verifier para passar.

Inputs finais obrigatórios, reconstruídos dos JSONs/sourcebytes com hashes conferidos:

- Produção012 manifest `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`.
- Test012 **v2** manifest `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`;
  quatro targets ausentes no checkout,21 negativos preservados, feedback anterior
  native1/exato7/zero novos/TS2578 não é admissão de emissão nem resultado runtime.
- Produção011 **PARENT imutável** manifest
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
  Não consumir observer/HIGH active-client em WIP. Seu ramo SQL não é exercitado
  com conexões zero; declarar esse binding antigo, não afirmar correção do HIGH.
  Quando observer FINAL chegar, rebase/revalidação são obrigatórios para entrega
  SQL/integrada; DI-only anterior continua evidência limitada dessa revisão/API.

**Snapshot inteiro real:** todos os quatro Test012 (inclusive HTTP/helper/tipos),
produção011/012/core, fixtures positivas/negativas009 e configs/scripts/transitivos
reais necessários, com deps pinadas/lock íntegro. Todos os arquivos src/tests presentes
entram no checker integral;21 negativos não são afrouxados. Não reduzir programa,
omitir HTTP do type graph, criar alias/export fake ou excluir erro para esconder as
sete tuplas. Config alvo/emissor é a do pipeline009; negativas ficam no checker,
não viram artefato runtime. Manter TODOS os flags base e inventories/hashes.

**Emissão somente pelo pipeline009 congelado/testado e sem alterações**, em cópia
própria: full checker **1**, target checker **1**, emissor **2**, wrapper **0**,
multiconjunto exato7 com paths/posições/mensagens completas e zero novos em todas
as fases pertinentes. Preservar raw de cada subprocesso, negativos obrigatórios
do pipeline, graph/config/inputs, staging/completude e recibo atual. `WAIVER_APPLIED`
não é tsc PASS/G3 integral. Verificar recibo/inventário/identidade imediatamente
antes de consumo e após a execução, sem bypass direto de output/staging obsoleto.
Se pins/engines/deps extras/negativos/grafo/recibo não forem aceitos pelo pipeline
inalterado, **BLOCKED com erro exato**, sem editar verifier/allowlist, remover fonte
ou emitir por outro caminho. Sem noCheck/type-strip/transpile/skipLibCheck/relaxamento.

Somente após admissão segura: `node --test` com o path único do **nest-module.test.js
emitido nesse snapshot**. Não usar descoberta geral de suites. HTTP/SQL entram
apenas na checagem: não executar `nest-http.integration.js`, abrir listener/request,
invocar transação ativa, iniciar PG ou criar supervisor HTTP/recursos010. **29 unitários
são previstos, não resultados.** Resultado é runtime focal experimental de candidata,
não QA-C/G5, integração do pacote/root ou compatibilidade Nest final.
Falha unitária retorna finding aos owners com evidência; não editar candidatas ou
verificador durante esse run para obter sucesso. Nova revisão exige novo handoff.

Pool é o **pg.Pool real inerte** da candidata, com Unix socket em diretório TMP owned
sem listener/socket existente, config explícita e env por allowlist sem PG*/DSN
herdados. Factory real011 apenas construída, não conectada. Qualquer tentativa
observada de conexão/SQL, connect/acquire/error inesperado, fila/client/socket ativo,
ENOENT/deadline em lugar do erro de gate esperado é **FAIL**, não sucesso offline.
Não patchar métodos/driver para contagem; registrar a limitação: eventos zero não
provam universalmente ausência de toda chamada de método. Guard de destino offline,
oracles literais e contadores/estado públicos permanecem obrigatórios. Só o owner
encerra Pool; close de módulo não deve fechá-lo.

Deps só em TMP próprio, por reconstrução das instalações/manifest/lock/integrities
finais ou aquisição normal engine-strict/scripts normais em ambiente npm/HOME/configs/
cache vazios e sem tokens, nunca no root. Pins Node26.13.0/TS7.0.2/common-core12.3.3/
reflect0.2.2/rxjs7.8.2/RC.5/pg-types8.23.1/typesNode26.6.6, sem nova escolha latest.
Não é preciso platform-express para a lane DI; se o pipeline/grafo exigir algo
ausente, reportar pré-condição concreta, sem simular dependência.

Executor preserva manifests/hashes/configs/recibo/output, argv/cwd/UTC/raw/exits,
test results reais e guard/counters/limites nos registros exclusivos abaixo. Pool,
contexts retornados, filhos/PIDs/PGIDs conhecidos, Unix paths e TMP são encerrados/
aguardados/removidos por ownership na mesma execução, inclusive falha/sinal; processos
parciais ficam contidos em filhos delimitados, não se inventa app.close que não ocorreu.
Confirmar ausência e persistir evidência reconstruível antes do cleanup; falha não
recebe completed. Sem mudança compartilhada ou apply dos oito targets candidatos.
AC3 humano continua não aceito; nenhuma concessão de waiver adicional/G4/G5.

## Pesquisa anterior — histórico, não repetir o probe

**Motivo novo:** Architect concluiu o desenho DI012, mas faltam provas específicas
das APIs públicas Nest12 para esse registry/marker/lifecycle/tuple. Os probes antigos
da Etapa2 eram de provider/token básico, não testaram esse mecanismo; não repeti-los
nem executar antecipadamente a story integrada. Há cinco frentes de código ativas
informadas pelo coordenador; esta pesquisa cabe como sexta sob o limite autorizado,
sem criar story, subdelegar ou ocupar slots artificiais.

### Escopo e matriz do microprobe

Criar somente código **experimental em TMP próprio**, identificado como sentinelas
DI, não como `TenancyModule`/executor implementado da biblioteca. Aplicar o desenho
com registry privado por container, módulo estático/shared, factory providers em
scope default, marcador novo por chamada, claim/binding e gate de lifecycle. Somente
APIs públicas; sem container/module tokens privados, globals de estado, `Symbol.for`,
WeakMap global ou I/O em métodos estáticos. `Module(metadata)(Class)` permite usar
APIs públicas sem alterar flags base para decorators.

Verificar com oracles/identidades/contadores explícitos:

- Configuração sync/async válida; Promise async retida por barreira, factory chamada
  uma vez e consumer dependente não disponível antes de sua resolução/validação.
- Duplicatas forRoot/forRoot, forRoot/async e async/async, opções iguais/diferentes,
  branches em ordem invertida: marcadores distintos, falha clara de bootstrap e
  nenhum gate utilizável prematuramente. Reusar **o mesmo DynamicModule** em imports/
  reexports deve provar a dedup/identidade real observada, não só resultados iguais.
- Dois application contexts, inclusive reusando o mesmo objeto DynamicModule:
  registry/claim/binding/estado e snapshots próprios por container, sem cache global.
  Os hooks no objeto produzido por factory devem ser realmente chamados pelo Nest.
- Uso eager em constructor/onModuleInit é recusado imediatamente antes de active,
  sem esperar uma Promise que deadlocke bootstrap. Fechamento bloqueia novas chamadas;
  hook posterior falho não recebe promessa de atomicidade de todo bootstrap.
- Zero/múltiplos seletores, missing dep, factory throw/reject/null/retorno inválido
  e scope sem binding eager: falha, sem fallback permissivo. Error boundary próprio
  sanitizado e logs do Nest distinguidos; nenhuma credencial/config pessoal no log.
- Sentinelas de acesso registram criação/chamadas de Pool-like/connect/query/end e
  delegate calls: zero acesso pela camada experimental no bootstrap inválido e
  zero close de recurso do consumidor. **Nenhum Pool real, pg, SQL ou Drizzle** é
  instalado/usado. Esses contadores provam só a fronteira DI experimental; não provam
  que a futura factory011 é inerte nem substituem o teste da biblioteca real.

Compilar a adaptação a `FactoryProvider`/`inject` tuple contra declarations Nest
reais usando tipos próprios sentinela concretos, rotulados como limite. Positivos e
negativos verificam aridade/callback/retorno/seletores; sem `any`, casts/assertions
ou erasure da tuple para fabricar compatibilidade. Symbols/tokens trocados não
ganham garantia nominal inexistente no Nest. A assinatura real `TRelations`,
`TenantDatabase`, tx/metadata/resultados e bridge Drizzle **permanece PENDING009/011**.
Não instalar/importar Drizzle nem implementar stub do executor para parecer integrada.

### Ambiente e instalação autorizados somente no TMP

- Sandbox novo sob TMP aprovado, HOME/cache/npm user/global configs vazios próprios,
  manifests/lock/node_modules próprios fora do workspace. Ambiente por allowlist,
  sem tokens, `.env`, configs pessoais, NODE_OPTIONS/preload herdado ou root installs.
  Instalação normal, scripts normais e `engine-strict`; lock e `npm ci --engine-strict`
  próprios para reprodutibilidade, sem ignore-scripts/force/audit fix/override.
- Pins: `@nestjs/common@12.3.3`, `@nestjs/core@12.3.3`,
  `reflect-metadata@0.2.2`, `rxjs@7.8.2`, `typescript@7.0.2`, Node **26.13.0**.
  Tipos Node exigidos por `types:["node"]`: manter o pin já adotado pelo projeto
  (`@types/node@26.6.6`) no tooling próprio. Transitivos identificados no lock.
  Registry já reconfirmado pelo coordenador às **20:14Z**, sem nova seleção `latest`.
  Usar application contexts sem HTTP; platform-express12.3.3 somente se uma
  necessidade DI concreta for demonstrada/registrada, nunca para abrir HTTP aqui.
- Copiar `tsconfig.base.json` e herdar **todos** os flags, sem mudar o original:
  strict, EOPT, `skipLibCheck:false`, `noEmitOnError:true` e demais opções preservadas.
  Não habilitar noCheck/transpile-only ou supressão de dependência. Grafo integral
  do microprobe/sentinelas no sandbox; nenhuma exclusão para esconder diagnóstico.
- **tsc nativo exit0/zero diagnósticos antes de qualquer JS do microprobe.** Negativos
  de tipos devem demonstrar rejeição esperada sem apagar inferência/erro de dependência;
  o conjunto admitido para runtime deve estar estritamente limpo. Waiver G3 de sete
  tuplas não se aplica a esse probe Nest-only; G4/G5 continuam sem waiver.

### Saída, segurança e parada

Executar cenários de falha em filhos delimitados quando necessário; usar opções
públicas de bootstrap que permitam observar rejeição/cleanup, deadlines finitos,
barreiras em vez de sleep como oracle, abort/sinais sem completed falso. Guardar
referências quando disponíveis e aguardar `app.close()`, filhos e listeners; não
deixar contexto/processo pendente no erro de bootstrap parcial. Nenhum listener
HTTP, socket DB, Docker ou outro recurso externo é autorizado.

Entregar relatório e JSON raw próprios nos dois paths de registro abaixo: argv/cwd/
UTC/exits/stdout/stderr sanitizados, versões/pins/lock/integrities, config efetiva,
hashes de inputs/código experimental, matriz esperado/observado por cenário,
identidades dos contexts/registries/markers, ordem de lifecycle/contadores, negativos
de tipos e limites. Conservar evidência reconstruível (fontes experimentais no JSON
ou hash + conteúdo durável), não só path de TMP removido. Não importar logs de
ambiente pessoal nem gravar tokens. Diferenciar falha esperada do cenário e falha do
runner; fechar/aguardar filhos e confirmar remoção somente do sandbox owned e ausência
de processos/listeners próprios **na mesma execução**, inclusive erro/cancelamento.

Parar como blocker se Nest não compartilhar registry estático, deduplicar indevidamente
marcadores distintos, não executar hooks de factory, deadlockar ou exigir erasure/cast
para tuple. Registrar evidência precisa; não contornar por internals/global hack ou
chamar novo gate humano artificial. Novo pin/dependência/arquivo fora desse recorte
exige devolver lacuna concreta, não instalar no root. Este probe não comprova DI012
do pacote, executor, HTTP, suporte Nest, G3 integral/G4/G5 ou QA.

## Autoria paralela vigente — migração pg-owned (05/11/2026)

Sob novo despacho do coordenador, autorizado pelo usuário a abrir frentes autônomas,
reconciliar **somente candidatos staged** com o ADR0008 e o desenho
`docs/implementation/011-pg-owned-transaction-design.md`. Produção011 entregue no
manifest `f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`:
callback `TenantTransaction{db,transaction,rollback}`, queries em `tx.db` e nesting
próprio. Não é autorização de apply, instalação, checker, DI/HTTP/SQL ou gates012.
Draft/dependência011 Done/QA-B e AC1–6 permanecem intactos.

Owner único desta migração: reconstruir em TMP próprio os quatro candidatos
`src/nest/{module,contracts,tokens,index}.ts` e quatro candidatos Test012 já listados,
sob `packages/tenancy/`, a partir dos FINALs; migrar somente usos afetados. Produção
Nest inalterada pode ser conservada por hash, sem reimplementação. Base Test é o
overlay FINAL `012-http-type-fixes.json` (`a48ff4fc…dc359`), preservando correções e
21 negativos. Não consultar Test011 em WIP, editar targets reais ou FINALs antigos.

Outputs exclusivos novos: `docs/implementation/012-pg-owned-staged-migration.md` e
`docs/implementation/evidence/012-pg-owned-staged-migration.json`, acrescidos à File
List por este adendo. Conservar UTF-8/diffs/before-after hashes/manifest e protocolo
de reconstrução completo; limpar e confirmar ausência do TMP próprio na mesma
execução. Zero gates/instalação/runtime; revisão independente em lote após FINAL.
Mudança futura na superfície011 exige reconciliar apenas o delta real, não repetir
probes ou transferir PASS histórico ao código novo. consumidor NestJS externo permanece somente leitura.

## Acceptance Criteria

Nota de preparação (05/11/2026): migração staged pg-owned entregue no manifest
`b8477d67…c09c058`; revisão independente consolidada
[`012-014-pg-owned-staged-review.md`](../qa/012-014-pg-owned-staged-review.md), JSON
`55b75c78…91de8e6`, concluiu **STATIC_NO_NEW_FINDING_SCOPED**. Oito candidatos
continuam sem apply/compiler/runtime; não conclui ACs ou libera integração.

1. **Instalação e entrypoint opcionais.** Integrador único reconfirma latest Nest
   estável (12.3.3 foi observado, não assumir atual) e fixa versões concretas de
   common/core/platform-express e peers necessários por engines/types no Node26.13.0.
   Registrar lock/integridade e install/ci normal engine-strict. Runtime Nest em
   `/nest`, sem imports transitivos no root independente nem no tooling. Não
   instalar adapters/transportes adicionais, Nest CLI ou relaxar TS para compilar.
2. **DI real, não só metadata.** Implementar `TenancyModule.forRoot` e
   `forRootAsync` com factory/inject aguardada, config validada e authorizer obrigatório.
   Zero/múltiplos seletores/throw/reject/ausência de dependência falham antes de uso.
   Token explícito entrega o mesmo executor/contexto a providers de módulo consumidor;
   factory pública preserva `TenantDatabase<typeof relations>` sem casts que apaguem
   inferência. Exports Nest reais não incluem Pool/client/run/bypass. Root DB não
   é token tenant-aware. `useClass/useExisting` não são prometidos inicialmente.
3. **Instâncias e lifetime.** Dois registros detectáveis no boundary suportado
   falham claramente; dois application contexts independentes não compartilham
   ALS/config/tenant. Não usar singleton global/Symbol.for para simular coordenação.
   Documentar limite de duas cópias físicas independentes/request-scoped authorizer;
   não anunciar coordenação não provada. Module shutdown não fecha Pool do consumidor;
   fixture/aplicação dona fecha Pool uma vez depois de aguardar trabalho pendente.
4. **HTTP real + PostgreSQL.** Subir Nest com listener loopback/porta efêmera e
   AuthGuard de aplicação, principal autenticado por credencial sintética e membership.
   Controller/service passa access explícito ao executor real e retorna dados do
   tx; não mockar DB/authorizer como prova E2E. Confirmar auth → authorizer → acquire/
   SQL, canonização e A/B não vazios. Credencial ausente/falsa/expirada, principal A
   alegando B, header ausente/vazio/duplicado, manipulação Host/path e rota pública
   sem autorização não chegam ao callback/SQL protegido. Test fixture pode usar
   credencial opaca controlada, sem chamar decoder JWT de autenticação.
5. **Erro/concorrência/cancelamento.** Requests A/B com barreira real, erro/reject/
   SQL abortado/rollback e reuso de Pool não herdam contexto. Encerrar response ou
   abortar HTTP não implica cancelamento SQL; handler aguarda a unidade e fixture
   observa seu resultado final/oracle antes de teardown. Testar descendente fechado
   e ausência de bypass em rota pública; sem hang/unhandled rejection. Error boundary
   da aplicação redige authorizer/Drizzle/AggregateError, tokens/principal/DSN/SQL;
   canários em resposta/stdout/stderr verificam todos os ramos de erro.
6. **Entrega verificável.** Fixtures types testam DI/uso async e resultado sem perder
   inferência; engine e diagnósticos obedecem 009/ADR0005, sem ampliar waiver de G5.
   Registrar app/adapter/runtime/deps/role/run/casos/PIDs/exits/cleanup com oracles
   independentes. Fechar servidores/sockets, aguardar requests/transactions, pools
   e recursos próprios antes de reportar; sinais/falha de setup não deixam resíduo.
   QA-C revisa 012+013 consolidado; HTTP do monorepo não substitui PACK do mesmo tgz.

## Tasks / Subtasks

- [x] Pesquisa isolada: executar matriz registry/dedup/hooks/tuple com sentinelas
  próprias no TMP rigoroso e registrar resultados/cleanup; não conclui AC de produto.
- [x] Após despacho, escrever candidatos staged Dev/Test em TMP disjuntos e registrar
  bytes/diffs/hashes; feedback noEmit opcional, nenhuma execução/apply de produto.
- [x] Exceção DI-only: executor distinto admite snapshot integral pelo pipeline009,
  verifica recibo e executa somente nest-module.test emitido, com Pool inerte/cleanup;
  não conclui AC de integração nem libera HTTP/SQL/apply.
- [x] Conferir 011 Done e ratificar boundary duplicado/token se houver decisão nova (AC2/3).
- [x] Integrador instala Nest pinado e adiciona `/nest` serialmente (AC1).
- [x] Implementar módulo/config/token/factory e testar DI real (AC2/3).
- [x] Criar app de fixture HTTP autenticado com SQL/oracle e negativos (AC4/5).
- [x] Executar tipos/lane, provar shutdown/cleanup e entregar QA-C (AC6).

## Dev Notes / Testing

O primeiro fluxo é AuthGuard da aplicação → controller/service → transaction
explícita. Não instalar middleware autenticador nem interceptor de transação por
request. A biblioteca não fornece IdP/JWT verifier; extratores avançados/transportes
ficam fora. Nenhuma autorização pelo simples ALS ou por dados de header.

Orientação histórica do probe já concluído, não repetir: instalação/ci
engine-strict próprios, `tsc -p` da config que herda a base copiada, e só após tsc0
`node` nos cenários emitidos próprios. Sem npm/scripts/gates de produto no checkout.

Comandos **da integração futura após011 Done**; gates comuns uma vez por fan-in QA congelado:

```sh
npm ci --engine-strict
npm run lint
npm run typecheck
npm test
npm run build
npm run test:http --workspace=packages/tenancy
node packages/tenancy/.test-dist/tests/nest-http.integration.js
```

Direto apenas sobre emissão fresca aprovada; registrar tsc não zero separadamente.
013 não instala nem compila concorrentemente. QA-C pode reutilizar conclusão QA-B
para inputs SQL inalterados, mas deve provar o caminho HTTP novo.

## File List

**Integração vigente:** oito targets `src/nest/{module,contracts,tokens,index}.ts`,
`tests/{nest-module.test,nest-http.integration,nest-contract.types}.ts` e
`tests/support/nest-http-app.ts`, sob `packages/tenancy/`; manifests/lock exclusivos
do integrador conforme prontidão acima. Records novos:
- `docs/implementation/012-integrated-nest.md`
- `docs/implementation/evidence/012-integrated-nest.json`
- `docs/qa/012-integrated-nest-review.md`
- `docs/qa/evidence/012-integrated-nest-review.json`
- `docs/qa/012-integrated-gates-di-review.md`
- `docs/qa/evidence/012-integrated-gates-di-review.json`
- `packages/tenancy/scripts/checked-tooling.test.mjs` — somente fixture(), F012-GDI-02
- `docs/implementation/012-integrated-gate-fixes.md`
- `docs/implementation/evidence/012-integrated-gate-fixes.json`
- `docs/qa/012-integrated-gate-fixes-review.md`
- `docs/qa/evidence/012-integrated-gate-fixes-review.json`

Efetivamente criado nesta preparação: `docs/stories/012-nest-http-integration.md`.
Nesta retomada PO, só esta story/plano são editados; nenhuma execução adicional do probe.

**Registros novos futuros de autoria staged, não criados nesta preparação:**

- `docs/implementation/012-staged-nest.md`
- `docs/implementation/evidence/012-staged-nest.json`
- `docs/implementation/012-staged-http-tests.md`
- `docs/implementation/evidence/012-staged-http-tests.json`

**Registros novos exclusivos da execução DI-only, não criados por PO:**

- `docs/implementation/012-di-only-execution.md`
- `docs/implementation/evidence/012-di-only-execution.json`

**Records de remediação recebidos e feedback novo autorizado, sem apply:**

- `docs/implementation/012-http-test-fixes.md`
- `docs/implementation/evidence/012-http-test-fixes.json`
- `docs/implementation/012-http-overlay-type-admission.md`
- `docs/implementation/evidence/012-http-overlay-type-admission.json`
- `docs/implementation/012-http-type-fixes.md`
- `docs/implementation/evidence/012-http-type-fixes.json`
- `docs/implementation/012-http-types-delta-validation.md`
- `docs/implementation/evidence/012-http-types-delta-validation.json`

QA independente recebido em `docs/qa/012-http-test-fixes-review.md` e
`docs/qa/evidence/012-http-test-fixes-review.json`; não é resultado runtime.

Dev é owner do primeiro par; Test separado do segundo. Targets de produto listados
abaixo só podem receber candidatos no TMP nesta fase; nenhum apply é liberado.

**Registros futuros autorizados para a pesquisa isolada** (não criados por SM/PO):

- `docs/implementation/012-nest-di-probe.md`
- `docs/implementation/evidence/012-nest-di-probe.json`

Código experimental, configs/manifests/lock/outputs próprios só no TMP owned, com
evidência preservada nos registros e cleanup. **Nenhum path de source/pacote abaixo
é liberado pelo GO de pesquisa.** Allowlist de produto **planejada** após Ready:

- `package.json`
- `package-lock.json`
- `packages/tenancy/package.json`
- `packages/tenancy/src/nest/module.ts`
- `packages/tenancy/src/nest/contracts.ts`
- `packages/tenancy/src/nest/tokens.ts`
- `packages/tenancy/src/nest/index.ts`
- `packages/tenancy/tests/nest-module.test.ts`
- `packages/tenancy/tests/nest-http.integration.ts`
- `packages/tenancy/tests/nest-contract.types.ts`
- `packages/tenancy/tests/support/nest-http-app.ts`
- `docs/implementation/012-nest-http-integration.md`
- `docs/implementation/evidence/012-nest-http.json`

Manifests/lock são editados exclusivamente pelo integrador @dev, após handoff009;
não pelo autor CLI013. Configs/scripts009 e helpers010/011 são read-only. Se Nest
precisar de mudança TS adicional, coordenar com integrador/SM antes de ampliar lista;
strict/skipLibCheck não mudam. Sem core/root index/QA/006.

## CodeRabbit Integration

**Disabled / não executado:** sem Git e habilitação não declarada.
QA manual independente de DI/auth/HTTP/cleanup; não registrar PASS por boilerplate.

## Validação de preparação — SM / PO

- SM (2026-11-04): AC1–6, comandos e boundary consumidor claros.
- PO (2026-11-04): recorte revisado, 9/10, confiança alta; **NO-GO de início** até
  011 Done. Draft mantido; reconferir latest estável e contrato real entregue na
  promoção. Nenhum QA/G5 ou suporte Nest foi concedido nesta preparação.

### Refinamento PO novo — pesquisa pública Nest12 isolada

- Motivo novo: desenho012 concluído com lacunas específicas de registry/dedup/hooks/
  FactoryProvider tuple; não são os probes básicos da Etapa2. Fonte técnica suficiente
  para pesquisar sem antecipar implementação, sem novo Architect ou QA documental.
- **GO para pesquisa/probe somente**, sob autorização vigente1–11/até seis frentes,
  pins/isolamento/strict nativo0 e sentinelas rotuladas. Nenhum problema de segurança
  identificado exige NO-GO geral desse experimento sem DB/ORM/HTTP.
- Estado conferido **Draft**, mantido. `depends_on:["011"]`/011 Done continua
  bloqueando source/integração de produto, Ready integrado, QA-C e entrega/candidato.
  Probe não atende AC2/3 integral nem resolve tipos TRelations reais de009/011.
- Nesta chamada: só readiness e documentos, sem instalação/probe/DB/spawn ou QA.
  Memória consultada: conversa/desenho/evidências fornecidos, sem reinvestigação rotineira.

### Refinamento PO novo — slot útil para autoria staged012

**GO condicionado ao despacho**, por API011 estável + desenho012 FINAL + probe28/28
já executado; sem repetir pesquisa ou convocar Architect por padrão. Partição quatro
targets Dev/quatro Test disjuntos, contratos011 read-only e sourcebytes/diff/hashs
próprios. 012 **Draft**/depends011 preservados, AC1–6 intactos; nenhuma concessão de
QA, Ready integrado, G4/G5 ou aceite AC3. HIGH009 já fechado não é barreira pendente;
QA-A global e decisão humana AC3 continuam separados. Autoria útil não requer
feedback de tipos nem nova aquisição; se feita, só preparação privada pinada e
noEmit, sem runtime. Memória da conversa/FINALs reaproveitada; só readiness documental.

### Refinamento PO novo — exceção mínima DI-only executável

**GO condicionado** aos manifests finais, snapshot real integral, admissão/recibo
inalterados009 e Pool Unix inerte, por executor independente dos autores012.
É validação focal da candidata real, não novo probe sentinela ou G5/QA-C. 012 Draft,
depends011/AC1–6 e bloqueios de apply/HTTP/SQL preservados. Runner009 aceito não é
finding reaberto; rejeição do snapshot exige blocker exato, não mudança do verificador.
PARENT011 é imutável; observer HIGH fica fora desta lane, rebase obrigatório quando
FINAL para entrega SQL. Decisão humana AC3 permanece pendente. Nenhum gate, emissão
ou runtime é executado por PO nesta chamada documental; memória fornecida reaproveitada.

## Dev Agent Record / QA Results

Não iniciada. Instalação Nest/DI/HTTP e revisão pendentes.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft de Nest DI/HTTP real | @sm |
| 2026-11-04 | 1.0.1 | Validação PO registrada; Draft mantido por 011 | @po |
| 2026-11-04 | 1.1.0 | PO GO somente para pesquisa DI Nest12 em TMP com sentinelas, registros próprios e tsc nativo0; Draft/dependência011/AC de produto preservados | @po |
| 2026-11-04 | 1.2.0 | GO de autoria staged DI/HTTP em TMP, produção/testes disjuntos e feedback noEmit opcional; Draft/depends011/AC/apply bloqueados preservados | @po |
| 2026-11-04 | 1.3.0 | GO focal DI-only real em snapshot, pipeline009 integral/recibo e Pool inerte; somente nest-module.test, sem HTTP/SQL/apply ou QA-C | @po |
