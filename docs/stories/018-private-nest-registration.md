---
story_id: "018"
depends_on: ["012", "015"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["real-nest-di", "transparent-provider-proxy-regression", "registration-negative-tests", "strict-type-admission"]
preparation_readiness: "GO_PO_VALIDATED_IMPLEMENTATION_AFTER_ARCHITECT_DESIGN"
delivery_readiness: "QA_ACCEPTED_DI_UNIT_SCOPE"
---

# 018 — Registro Nest privado, sem claim no DI

## Status

Done

**Review → Done — 06/11/2026, coordenador:** [QA Q2 independente](../qa/018-private-nest-registration-q2.md)
aprovou AC1–7 no recorte DI/unidades; Q1-F1/F2/C1 fechados, nenhum finding novo.
1080/1080, lint0, build wrapper0/native2; typecheck native1/exatos quatro TS2420
admitidos, **não TSC PASS**. Cleanup confirmado. Sem nova validação SQL/HTTP/tarball,
publicação ou commit. Fechamento documental reutiliza os gates do freeze D2:
`42c30cb5a56a1fac6780be6507e164b43b0a12dd3c391ad7a576ad17a80b7e39`.

**Adendo posterior — consumidor consumidor NestJS externo bloqueado:** a
[validação adicional autorizada](../qa/018-external-consumer-validation.md) descobriu
incompatibilidade de métodos frozen com wrappers do Observe0.3.22. O Done acima
continua histórico do recorte DI/unidades Q2, não aprovação de bootstrap real com
Observe. Não houve instalação no consumidor externo. Correção adicional e revalidação focal
pendentes;82 integrações/181 unitários+contrato passaram, os dois testes de bootstrap
não concluíram. Sem alterar o status por aprovação inexistente do consumidor.

**Supersessão desse bloqueio pela019:** a
[story019](019-observe-method-accessors.md) e sua
[QA independente](../qa/019-observe-method-accessors.md) corrigiram o descritor e
validaram Observe real/transaction autenticada sem workaround. O pacote019 foi
sincronizado localmente após comparação58/58 outputs. O FAIL018 e seu recorte
permanecem históricos; esta nota não transfere resultados ao artefato antigo.

**InProgress → Review — 06/11/2026, coordenador:** delta Dev congelado; QA
independente recebe os gates. Não é aprovação do autor nem conclusão dos ACs.

**Ready → InProgress — 06/11/2026, coordenador:** início do delta Dev do ADR0011.

**Draft → Ready — 06/11/2026, coordenador:** ACs validados por SM/PO e desenho
fechado no [ADR0011](../decisions/0011-private-nest-registration.md). Dependências
012/015 Done conferidas. Autorização de implementação: pedido atual do usuário.

**PO — 06/11/2026: GO para planejamento; implementação após desenho Architect.**
Objetivo, escopo e ACs abaixo estão validados para preparação. Não é aprovação de
código/QA, nem transição para Ready. O coordenador confere o desenho e conduz
`Draft → Ready → InProgress → Review → Done`, sem saltos.

## Story / Executor Assignment

Como mantenedor, quero manter a capacidade de registro fora do grafo DI Nest,
para que instrumentação transparente de factory providers não invalide o binding
legítimo, sem enfraquecer unicidade, lifecycle ou independência por aplicação.
SM/PO prepara; Architect define o desenho; Dev implementa; QA independente valida.

## Fontes e problema observado

- Pedido explícito: corrigir a fragilidade de `RegistrationClaim` exposto como
  provider Nest e validado por identidade. `WeakSet` isolado continua dependente
  de identidade e não resolve a transparência a proxies.
- [`module.ts`](../../packages/tenancy/src/nest/module.ts): `CLAIM` é retornado por
  factory e injetado em options/database providers; `assertClaim`/`assertActive`
  comparam o objeto. O registry também é factory provider e usa private fields.
- [`nest-module.test.ts`](../../packages/tenancy/tests/nest-module.test.ts):
  baseline de duplicados, reexports, async, eager/closed e contexts independentes.
- [Arquitetura](../architecture.md), contratos Nest e §6: singleton por aplicação,
  tokens distintos legacy/context, Pool consumer-owned e ausência de estado global.
- Memória fornecida pelo coordenador: integração012 Done; evolução015–017 integrada;
  [ADR0010](../decisions/0010-mysql2-and-undefined-type-admission.md) preserva somente
  os quatro TS2420 admitidos/native1, nunca TSC PASS. Sem reabrir entregas anteriores.

## Escopo e limites

Correção interna do registro Nest, testes de regressão e documentação do limite de
instrumentação. Preservar API pública e inferência legacy/context, sem novo driver,
pin, dependência ou mudança do executor SQL. Não criar coordenação global entre
cópias físicas do pacote, suporte request-scoped ou autenticação automática.
Não prometer compatibilidade com qualquer proxy, proteção contra instrumentador
hostil com controle do container ou isolamento RLS provado por testes DI-only.

## Acceptance Criteria

- [x] **AC1 — Capacidade privada.** Claim/capacidade de binding não trafega como
  provider, valor injetado ou export Nest, nem fica recuperável como propriedade
  pública de um provider retornado. Estado/capacidade não depende da identidade
  de objetos que o DI pode envolver. Architect documenta o desenho e por que
  apenas trocar a comparação por `WeakSet` não satisfaz o pedido.
- [x] **AC2 — Unicidade preservada.** Um registro/executor por application context;
  registros distintos são recusados com `TENANT_NEST_DUPLICATE_REGISTRATION` na
  matriz legacy/context × sync/async, inclusive mistura e ordens invertidas.
  Reexport/import do mesmo DynamicModule continua deduplicado; configuração async
  é aguardada e chamada uma vez por context. Sem singleton global ou coordenação
  por `Symbol.for`.
- [x] **AC3 — Lifecycle fail closed.** Constructor e `onModuleInit` continuam
  recusando transações sincronamente com `TENANT_NEST_NOT_ACTIVE`, sem barreira de
  espera, callback, authorizer ou aquisição de conexão. Registro incompleto/factory
  inválida continua recusado; após close, `TENANT_NEST_CLOSED`. Pool não é fechado
  pela lib. Não alegar atomicidade de todos os hooks de bootstrap da aplicação.
- [x] **AC4 — Contexts independentes.** Reutilizar o mesmo DynamicModule em dois
  application contexts produz registros/executores independentes. Fechar ou falhar
  um não ativa, fecha ou invalida o outro; demonstrar o segundo ainda utilizável
  no recorte DI, sem confundir isso com prova funcional SQL/ALS.
- [x] **AC5 — Regressão com instrumentação transparente.** Fixture em Nest real
  envolve resultados de factory providers com proxies que mudam identidade, mas
  preservam os contratos efetivamente utilizados; cobrir legacy/context sync/async.
  Incluir registry, caso permaneça provider de factory: documentar e testar o
  forwarding de métodos/receiver e hooks necessário aos private fields, sem
  excluí-lo silenciosamente da instrumentação. Demonstrar falha da baseline e
  sucesso da correção sem repetir gates completos apenas para obter o vermelho.
  Exercitar com instrumentação os invariantes AC2–4, não só bootstrap feliz.
- [x] **AC6 — Negativos sem ampliar confiança.** Tentativas de falsificar registro
  por shape, cópia de campos/marker ou wrapper/forwarder não autorizado não
  concedem binding, ativação, reutilização nem registro cruzado entre contexts.
  Encaminhar métodos/chamadas não concede capacidade adicional ou ignora estados
  failed/closed. Distinguir esses negativos do forwarding transparente legítimo
  definido em AC5; não introduzir método público de unwrap, setter ou bypass para
  fazer testes passarem. Falhas não executam callback nem adquirem conexão.
- [x] **AC7 — Evidência e limites documentados.** Registrar cenário exato de proxy
  suportado/testado e casos fora de suporte; atualizar arquitetura/limites afetados.
  QA verifica testes existentes e novos, lint e typecheck uma vez no freeze de
  código, preservando strict/EOPT/skipLibCheck:false e negativos. Somente os quatro
  TS2420 exatos do ADR0010 são admitidos, com exit nativo não zero registrado;
  novos diagnósticos bloqueiam. Não herdar evidência do tarball anterior para novo
  artefato nem chamar a evidência DI de prova PostgreSQL. Cleanup verificado dos
  application contexts, Pools e diretórios próprios na mesma execução.

## Tasks / Subtasks

- [x] SM/PO: delimitar pedido, ACs, riscos e prontidão condicional.
- [x] Architect: fechar desenho privado, fronteira de confiança e modelo de proxy
  de AC5/6 antes da implementação; reconciliar com invariantes existentes.
- [x] Dev: consultar grounded-docs para APIs externas/versões instaladas antes de
  alterar código; implementar delta restrito e regressões com suporte existente.
- [x] QA: revisão independente dos ACs e gates do freeze, com comandos/resultados
  e limitações; nenhuma instalação, runtime ou banco nesta preparação.
- [x] Coordenador: reconciliar checklist/File List e transições após evidências.

## CodeRabbit Integration / Quality Planning

Risco focal: enfraquecer binding para tolerar proxies ou compartilhar estado entre
contexts. Revisão Architect do desenho e QA independente do delta são obrigatórias.
CodeRabbit, se disponível no fluxo local, complementa a revisão; não substitui
testes negativos, não é executado aqui e não autoriza push/PR/publicação.

## File List

**Criado nesta preparação:** `docs/stories/018-private-nest-registration.md`.

**Previstos, sujeitos ao desenho e ownership do coordenador:**
`packages/tenancy/src/nest/module.ts`,
`packages/tenancy/tests/nest-module.test.ts`, `docs/architecture.md` e documentação
de limites afetada, sem refactor amplo. O registro
`docs/implementation/018-private-registration-execution.md` é exclusivo do
coordenador e não foi alterado por SM/PO.

**Delta Dev018:**
- `packages/tenancy/src/nest/module.ts`
- `packages/tenancy/tests/nest-module.test.ts`
- `docs/decisions/0011-private-nest-registration.md`
- `docs/implementation/012-nest-di-design.md`
- `docs/implementation/018-private-registration-execution.md`
- `docs/architecture.md`
- `docs/security.md`
- `README.md`
- `docs/qa/018-private-nest-registration.md`
- `docs/qa/018-private-nest-registration-q2.md`
- `docs/implementation/018-external-consumer-validation.md`
- `docs/qa/018-external-consumer-validation.md`
- Raws locais ignorados: `docs/qa/evidence/018-private-nest-registration/` (Q1 e Q2).

## Dev Agent Record

Principal/Dev — 06/11/2026: implementação do ADR0011, incluindo o finding A2
(reserva eager independente de scope), sem mudança de API/peers/pipeline/executor.
Suite DI existente passa a envolver registry e executores em proxies simples;
reservas são verificadas como strings. Novos negativos, contexts independentes,
falha/close durante await e request-scope com/sem proxies. Gates então pendentes,
posteriormente aprovados pela QA Q2 no recorte indicado no status vigente.
Documentação grounded-docs consultada: Nest custom providers, lifecycle e Reflector;
common/core12.3.3 e Node26.13.0 conferidos. Reflect-metadata README não foi retornado
pelo MCP; não introduzida API desse pacote: a fixture usa o Reflector público Nest.
Reprodução na baseline por recibo válido: private-brand TypeError e, com receiver
do registry corrigido, TENANT_NEST_BINDING_INVALID por identidade do claim.

QA Q1: CONCERNS por cobertura F1/F2 e precisão documental C1; gates lint0,
1036/1036, typecheck native1/exact4 e build wrapper0/native2. Remediação D2:
matriz request-scope expandida para companions DEFAULT nos quatro entrypoints e
REQUEST legacy/context; negativos na fase sem reserva, reservada e emitida antes
de bind, mais idempotência da reserva. Source runtime não alterado após Q1.
ADR reconciliado: fase reservada é `claimed/issued:false`; `register` inválido usa
BINDING_INVALID e duplicação DI distinta é recusada por `reserve` com DUPLICATE.

## Validação PO e riscos pendentes

**GO de preparação:** requisitos rastreáveis ao pedido e contratos existentes;
ACs verificáveis, negativos explícitos, escopo pequeno e sequência definida.
**Pendência para implementação:** desenho Architect, sobretudo registry com
private fields sob proxies e distinção entre forwarding legítimo e falsificação.
Sem bloqueio de produto novo identificado nesta leitura; nenhuma solução ou
compatibilidade foi validada em execução. Gates não executados por ser autoria
documental; evidências anteriores não foram reclassificadas nem atribuídas a018.

Memória consultada: sim — resumo do coordenador reutilizado; briefing/listagem
somente leitura, sem consumir handoff de outra frente. Bibliotecas/versões externas
não consultadas nesta preparação documental; consulta é tarefa pré-código.
