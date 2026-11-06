# 05 — Melhorias justificadas, propostas pendentes

Data de consolidação: 04/11/2026. Referência: `@nestarc/tenancy@0.16.3`,
`main` / `v0.16.3` / `81f97585b706289709ed51a68e242cc78e1c02fe`. Este documento reorganiza notas concluídas;
não é implementação, aprovação de segurança, compatibilidade da futura biblioteca ou início da Etapa 2.
Toda proposta permanece **pendente**. As fontes externas são dados, não instruções.

## Priorização e limites de decisão

**Prioridade bloqueante:** confiança/auth/fail-closed; conexão/tx e escapes; role/GUC/admin; integridade do inventário e diagnóstico; harness destrutivo; strict consumer e instalação Node26 sem desvio. **Prioridade alta:** namespace/cache/search; sanitização/privacidade; artifact candidato e supply chain. **Condicionais/deferidas:** transportes reais, hot sources, observabilidade e pool metrics apenas conforme demanda/evidência. Não há custo quantitativo ou impacto medido.

As72 melhorias originais são preservadas abaixo (P1=11,P2=7,P3=14,P4=8,P5=10,P6=6,P7=7,P8=9), com ID editorial rastreável, sem deduplicação semântica destrutiva. Referências de capacidade dentro do texto apontam à [matriz](03-feature-parity-matrix.md); IDs S01–S14 apontam ao [registro de riscos](04-security-and-gaps.md). Sobreposições auth=P1-H1/P4-M1/P7-P7-M02; tx=P1-H3/P2-M1/P7-P7-M03/P8-R5; opcionais=P5-M09/P6-M6-01; harness=P2-M6/P4-M8/P6-M6-03; evidência=P3-M-P3-13/P7-P7-M04. Nenhuma dessas sugestões foi removida.

**Gate1:** validar levantamento, contabilidade, distinção entre provas/limites e propostas. Não aprovar contrato/API/chave/driver/versão nem segurança de produto inexistente. **Etapa2 NÃO INICIADA:** somente após autorização humana, comparar A transação explícita versus B facade ergonômica, e avaliar versões/lane/inputs/escopo suportado. Isto registra decisões ainda necessárias, não backlog, story ou plano autorizado.

## Catálogo fiel das propostas

Campos presentes em parágrafos compostos (problema/evidência, recomendação/trade-offs) foram conservados. Quando um campo não é individualizado, está marcado como lacuna, sem pesquisa ou estimativa inventada. Todo custo é **qualitativo não medido**; toda decisão é **pendente**, mesmo quando o texto recomenda manter uma intenção.


### P1-H1 — origem H1

- **ID:** `P1-H1` (original `H1`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 276; capacidades P1-19, P1-31, P1-35, P1-42, P1-44.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H1 — Separar alegação de tenant, identidade autenticada e autorização.**
- Problema/evidência: fake-signature é aceita pelo decoder; contexto guarda só tenant/bypass; middleware roda antes de AuthGuard. Impacto: integração ingênua pode autorizar tenant alegado antes de verificar principal. Fontes: [t-jwt:3–14](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/jwt-claim.extractor.spec.ts), [context:4–7](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts), [middleware:67–118](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts), [Nest lifecycle](https://raw.githubusercontent.com/nestjs/docs.nestjs.com/master/content/faq/request-lifecycle.md).
- Alternativas: documentar somente a pré-condição; exigir verificação upstream; consumir identidade já verificada por integração do aplicativo. **Recomendação HIPOTÉTICA:** explicitar e testar a fronteira de autenticação/autorização, sem transformar decoder em credencial nem incorporar um auth framework obrigatório. Trade-offs/deps: integração com o lifecycle de cada aplicação, endpoints públicos e políticas de membership; não resolvido pelo ORM. Aceite: JWT forjado/expirado, header/Host/path spoofed e principal sem membership não executam operação protegida. **Decisão pendente.**


### P1-H2 — origem H2

- **ID:** `P1-H2` (original `H2`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 280; capacidades P1-35, P1-36, P1-37, P1-38.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H2 — Cross-check obrigatório e modo observacional não podem parecer equivalentes.**
- Problema/evidência: required default false, log continua, ausência primária retorna antes do cross-check; dois extractors podem ler a mesma entrada não confiável. Impacto: “forgery prevention” pode ser interpretado como enforcement onde só há observação. Fontes: [options:67–94](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-module-options.interface.ts), [middleware:77–111](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts), [t-middleware:443–478,588–635](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant.middleware.spec.ts).
- Alternativas: preservar defaults com documentação forte; escolher política por endpoint; impor secondary obrigatório apenas na fronteira protegida. **Recomendação HIPOTÉTICA:** distinguir claramente observação de verificação autenticada e adotar fail closed no caminho protegido; não decidir a configuração futura aqui. Trade-offs/deps: compatibilidade de rotas públicas, disponibilidade do principal e canonicalização. Aceite: tabela de combinações primário/secondary ausente, inválido, discordante e público/protegido, incluindo JWT real verificado. **Decisão pendente.**


### P1-H3 — origem H3

- **ID:** `P1-H3` (original `H3`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 284; capacidades P1-14, P1-19, P1-61, P1-67, P1-68, P1-71.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H3 — Vínculo entre identidade autorizada e transação, sem root DB presumidamente protegido.**
- Problema/evidência: `run` troca tenant livremente; helper captura ID uma vez e recebe raw client; extensão só cobre model hook. Impacto: ALS, GUC e objeto de transação podem não representar a mesma identidade e o consumidor pode executar fora do caminho coberto. Fontes: [context:28–31](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts), [transaction:48–79](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/tenancy-transaction.ts), [prisma:146–208](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts).
- Alternativas: só documentar escopo; restringir o caminho protegido a transação explícita; tentar interceptação transparente, com a fragilidade exemplificada pelos internals Prisma. **Recomendação HIPOTÉTICA:** avaliar enforcement explícito por APIs públicas Drizzle, reject missing context, rejeição de troca de tenant na mesma transação e ausência de root DB exposto como caminho tenant-scoped; sem desenhar os contratos nesta etapa. Trade-offs/deps: design P2/Etapa 2, inferência de tipos Drizzle, roles/policies, jobs e raw SQL; ergonômico versus alcance demonstrável. Aceite: PostgreSQL real, role efetiva, A/B, raw, missing, tentativa A→B no mesmo tx, rollback, pool reuse e escape do root documentado/testado. **Decisão pendente.**


### P1-H4 — origem H4

- **ID:** `P1-H4` (original `H4`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 288; capacidades P1-14, P1-17, P1-18, P1-74.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H4 — Especificar lifetime de descendentes e completar testes do boundary neutro.**
- Problema/evidência: `storage.run` restaura o caller mas não revoga descendentes; probe N1 demonstra A num setImmediate tardio; teste HTTP denominado bypass não entra em bypass externo. Impacto: trabalho tardio pode manter identidade após terminar/cancelar request; a cobertura pode ser superestimada pelo nome do teste. Fontes: [context:9–45](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts), [t-middleware:60–96](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant.middleware.spec.ts), probe nativo nesta nota.
- Alternativas: apenas documentar detached tasks; exigir scope próprio para jobs; cancelar/revalidar na fronteira de execução; não usar `storage.disable()` global como limpeza por request. **Recomendação HIPOTÉTICA:** definir a política antes de prometer limpeza e adicionar os testes faltantes; não classificar herança esperada do Node como vazamento confirmado. Trade-offs/deps: cancelamento não garante interrupção SQL; tracing, recursos async e workers têm ciclos diferentes. Aceite: request dentro de runWithoutTenant, descendente tardio de tenant válido, throw/reject/cancel e requisições paralelas; nenhuma herança indevida entre ingressos. **Decisão pendente.**


### P1-H5 — origem H5

- **ID:** `P1-H5` (original `H5`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 292; capacidades P1-40, P1-42, P1-45, P1-46, P1-52, P1-53, P1-54.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H5 — Entradas ambíguas e prioridade explícita.**
- Problema/evidência: header escolhe primeiro de array conflitante; composite para em string vazia/ID inválido; subdomain não possui allowlist; JWT faz String de claim arbitrário; path decode tem semântica própria. Impacto: proxies/adapters/consumidores podem interpretar identidades diferentemente. Fontes: [header:11–14](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/header.extractor.ts), [t-header:22–25](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/header.extractor.spec.ts), [composite:11–34](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/composite.extractor.ts), [subdomain:41–73](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/subdomain.extractor.ts), [JWT:57–62](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/jwt-claim.extractor.ts), [path:29–48](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/path.extractor.ts).
- Alternativas: preservar parsing com documentação; rejeitar ambiguidade; canonicalizar explicitamente antes da autorização; limitar hosts aceitos na aplicação. **Recomendação HIPOTÉTICA:** decidir uma política conservadora de ambiguidade e manter fallback separado de validação/autorização; não adicionar “consenso automático” sem requisito. Trade-offs/deps: mudanças incompatíveis com duplicatas intencionais, IDs case-sensitive, proxies e domínios privados. Aceite: duplicated/comma headers, vazio/invalid-first composite, throw/reject/mix async, Host trust, %2F/double encoding e claim não string com comportamento esperado explícito. **Decisão pendente.**


### P1-H6 — origem H6

- **ID:** `P1-H6` (original `H6`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 296; capacidades P1-33, P1-56.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H6 — Ausência de tenant com response verificável.**
- Problema/evidência: `'skip'` apenas evita next; response é shape com métodos opcionais; teste retorna skip sem enviar resposta. Impacto: request pode ficar pendente, como o próprio contrato avisa. Fontes: [options:53–65](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-module-options.interface.ts), [http-types:24–46](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-request.interface.ts), [t-middleware:338–361](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant.middleware.spec.ts).
- Alternativas: exigir que aplicativo finalize response; preferir exceção; tornar resultado de controle mais explícito, sem escolher API agora. **Recomendação HIPOTÉTICA:** testar/documentar término verificável e não equiparar skip a resposta enviada. Trade-offs/deps: APIs distintas Express/Fastify/Node e headers já enviados. Aceite: HTTP real para void, throw, async reject, skip com/sem response, com timeout que detecte pendência. **Decisão pendente.**


### P1-H7 — origem H7

- **ID:** `P1-H7` (original `H7`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 300; capacidades P1-22, P1-23, P1-24, P1-59, P1-69.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H7 — Bypass lógico, rota pública e privilégio administrativo segregados.**
- Problema/evidência: decorator só pula guard; withoutTenant não autoriza e só emite evento opcional; sharedModels pula client checks/setup, não RLS; erro sugere bypass/sharedModels. Impacto: nomes e mensagens podem incentivar falso acesso cross-tenant seguro. Fontes: [bypass:4–14](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/decorators/bypass-tenancy.decorator.ts), [service:56–62](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy.service.ts), [prisma:46–60,158–167](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts), [required error:10–14](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/errors/tenancy-context-required.error.ts).
- Alternativas: manter semântica com documentação; retirar bypass de superfície geral; tratar acesso administrativo por capability/credencial segregada da aplicação. **Recomendação HIPOTÉTICA:** não portar automaticamente essas exceções e exigir autorização/audit explícitos se houver operação administrativa. Trade-offs/deps: roles distintas, tarefas de manutenção, audit durável e compatibilidade; não há desenho administrativo decidido. Aceite: decorator não apaga tenant, role comum não lê cross-tenant com bypass lógico, acesso administrativo não é ativado por input do cliente e é auditável. **Decisão pendente.**


### P1-H8 — origem H8

- **ID:** `P1-H8` (original `H8`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 304; capacidades P1-31, P1-34, P1-65, P1-66.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H8 — Contrato de hook e prova de finalização de span.**
- Problema/evidência: hooks HTTP awaited diferem de observers não awaited; teste de span em falha não verifica end; next não retorna lifecycle HTTP para o wrapper. Impacto: observer pode ser usado como autorização ou span parecer cobrir toda request sem evidência. Fontes: [middleware:79,113–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts), [events:36–66](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/events/tenancy-event.service.ts), [diagnostics:119–131](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts), [t-middleware:297–335](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant.middleware.spec.ts), [telemetry:118–168](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/telemetry/tenancy-telemetry.service.ts).
- Alternativas: só separar documentação; corrigir assertions; criar prova integrada do fluxo existente. **Recomendação HIPOTÉTICA:** preservar await/fail propagation de hooks de controle e tratar observadores como best-effort; melhorar testes antes de alterar mecanismo. Trade-offs/deps: latência se auditoria exigir durabilidade, API OTel, disponibilidade de logger; observers não devem virar gate silencioso. Aceite: hooks pendentes impedem next; sync throw/reject de ambos hooks propagam; observers rejeitados não causam unhandled; span end exatamente uma vez em sucesso/erro. **Decisão pendente.**


### P1-H9 — origem H9

- **ID:** `P1-H9` (original `H9`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 308; capacidades P1-61, P1-62, P1-63.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H9 — Helper de isolamento não vacuamente parcial e não acoplado a delegate Prisma.**
- Problema/evidência: ambas vazias falham, uma vazia passa; A=B não é recusado; testes usam dataset selecionado pelo ALS; superfície é findMany. Impacto: demonstração parcial de SELECT pode ser anunciada como isolamento integral ou paridade Drizzle. Fontes: [isolation:25–62](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/testing/expect-tenant-isolation.ts), [t-isolation:7–85](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/testing/expect-tenant-isolation.spec.ts).
- Alternativas: manter helper explicitamente limitado; exigir fixtures distintas conhecidas; futuramente avaliar harness de consultas agnóstico ao ORM sem duplicar query API. **Recomendação HIPOTÉTICA:** manter helpers de contexto separados de provas PostgreSQL e fortalecer pré-condições/cobertura; não portar findMany para API Drizzle. Trade-offs/deps: custo de fixtures reais, CRUD/raw/constraints/driver e teardown descartável. Aceite: A≠B, seed A/B/C, cada tenant vê linhas esperadas e não só “nenhuma estranha”; CRUD/raw/rollback/pool exercitados pela role real. **Decisão pendente.**


### P1-H10 — origem H10

- **ID:** `P1-H10` (original `H10`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 312; capacidades P1-05, P1-06, P1-07.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H10 — Superfície DI/configuração e cópias múltiplas verificáveis.**
- Problema/evidência: contexto exportado no barrel/test module mas não no módulo produtivo; async selectors podem coexistir; tokens Symbol.for não unificam storage de módulo. Impacto: configuração ambígua ou consumer com contexto divergente, ainda não reproduzido. Fontes: [module:120–169](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.module.ts), [index:21–23](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/index.ts), [test-module:54](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/testing/test-tenancy.module.ts), [constants:1–13](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts), [context:9](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts).
- Alternativas: documentar limites existentes; rejeitar selectors conflitantes; testar empacotamento/duas cópias; evitar resolver sharing global por suposição. **Recomendação HIPOTÉTICA:** esclarecer fronteira pública/intencional e ampliar smoke consumidor antes de decidir exposição/unificação. Trade-offs/deps: Nest module encapsulation, versões npm e P6; storage global também ampliaria compartilhamento indesejado entre apps. Aceite: consumer injetando somente exports previstos; zero/um/múltiplos selectors; duas cópias com comportamento explicitamente suportado ou rejeitado. **Decisão pendente.**


### P1-H11 — origem H11

- **ID:** `P1-H11` (original `H11`).
- **Rastreio:** [01-core-identity](research_notes/Auditoria%20crítica%20da%20referência/01-core-identity.md), linha 316; capacidades P1-08, P1-56, P1-74.
- **Riscos relacionados:** S01/S02/S09/S12.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**H11 — Suporte de transporte/runtime só após teste real.**
- Problema/evidência: wildcard testado por mock, HTTP types aceitam shapes sem provar adapter, guard ignora não HTTP, engines B não incluem Node 26. Impacto: suporte anunciado além do demonstrado. Fontes: [t-module:14–34](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenancy.module.spec.ts), [http-types:1–9](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-request.interface.ts), [guard:22–27](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/guards/tenancy.guard.ts), [00-baseline, engines](research_notes/Auditoria%20crítica%20da%20referência/00-baseline.md).
- Alternativas: limitar suporte ao efetivamente executado; montar lanes consumidoras independentes; deferir adapters/transportes não requeridos. **Recomendação HIPOTÉTICA:** Node 26.13.0 precisa de execução explícita da biblioteca/consumidor, e WebSocket/GraphQL continuam não suportados até prova, sem ampliar escopo agora. Trade-offs/deps: execução P6/P7, lifecycle Nest 10/11, adapter/plugin e dependências compatíveis. Aceite: artifact instalado, HTTP happy/error/cancel/missing/spoofing por versão/adapter anunciado; GraphQL/WS só após suas próprias garantias. **Decisão pendente.**


### P2-M1 — origem M1

- **ID:** `P2-M1` (original `M1`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 235; capacidades P2-04, P2-14, P2-15, P2-19, P2-22.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M1
- **Problema demonstrado / evidência:** Hook model-only e ITX privado não cobrem todo SQL; helper público limita escopo e tipos hoje usam `any`. [EXT:61–109,132–208](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts); [TX:17–21,53–80](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/tenancy-transaction.ts)
- **Impacto consumidor/isolamento:** Falsa proteção de raw/composição, quebra silenciosa por internals e perda de inferência
- **Alternativas consideradas:** Portar wrappers/interception; transaction callback público; API explícita por operação; rejeitar superfícies não garantidas
- **Solução recomendada HIPÓTESE:** Investigar primeiro transação pública e superfície pequena com tipos preservados; não escolher assinatura/driver aqui
- **Trade-offs/dependências:** Mais explicitude para consumidor; transação envolve overhead e escopo mais longo; menos magia
- **Teste de aceite:** Raw/modelos/relations/prepared no mesmo PID; query fora de tx e tipos consumer; set_config falha antes de callback
- **Decisão:** **Decisão pendente @architect/coordenação**


### P2-M2 — origem M2

- **ID:** `P2-M2` (original `M2`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 236; capacidades P2-04, P2-05, P2-06, P2-21, P2-23, P2-24, P2-30, P2-31, P2-33.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M2
- **Problema demonstrado / evidência:** Contexto/bypass não é autorização; app role troca GUC e sessão persistente volta após local; owner remove FORCE. [SQL18-03/09/11](evidence/P2-postgres-probes.sql); [service:56–63](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy.service.ts)
- **Impacto consumidor/isolamento:** Threat model incompatível com SQL hostil ou bypass implícito; exposição cross-tenant
- **Alternativas consideradas:** Trusted application + least privilege; capacidade administrativa segregada; mecanismos DB de identidade mais fortes se ameaça exigir; proibir acesso SQL arbitrário
- **Solução recomendada HIPÓTESE:** Declarar fronteira de confiança e segregar auth/admin/runtime; distinguir tenant alegado/autorizado e bypass cliente/DB
- **Trade-offs/dependências:** Hardening e integração auth dependem do consumidor; não existe proteção mágica para código privilegiado hostil
- **Teste de aceite:** Header/JWT/job spoofing; GUC A→B; session pollution; bypass em ITX; flags/membership/owner; doc dos limites
- **Decisão:** **Decisão pendente; bloqueante de segurança, não cosmético**


### P2-M3 — origem M3

- **ID:** `P2-M3` (original `M3`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 237; capacidades P2-07, P2-08, P2-09, P2-10, P2-11, P2-22, P2-26.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M3
- **Problema demonstrado / evidência:** Injeção parcial e sobrescrita silenciosa; bulk/upsert têm só mocks; update depende de WITH CHECK. [EXT:169–193](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts); [unit extension:358–589](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/prisma-tenancy.extension.spec.ts)
- **Impacto consumidor/isolamento:** Caller pode acreditar que todos os writes foram normalizados; tipagem requerida pode não refletir injeção
- **Alternativas consideradas:** Campo sempre explícito; default SQL local; helper de escrita tipado; injeção opt-in limitada; rejeitar mismatch em vez de sobrescrever
- **Solução recomendada HIPÓTESE:** Comparar comportamento e ergonomia com PostgreSQL real antes de prometer auto-injeção Drizzle; policy continua barreira
- **Trade-offs/dependências:** Explícito aumenta verbosidade; default depende do contexto DB; injeção acopla shape e bulk/returning
- **Teste de aceite:** Insert/update/upsert/bulk/nested com tenant ausente, próprio, cruzado; rollback lote misto; consumer type tests
- **Decisão:** **Decisão pendente; nenhuma opção escolhida como contrato**


### P2-M4 — origem M4

- **ID:** `P2-M4` (original `M4`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 238; capacidades P2-13, P2-14, P2-16, P2-20, P2-36, P2-37, P2-38, P2-42.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M4
- **Problema demonstrado / evidência:** Ausência de relações/nested/savepoints ORM, array externo, await tardio, alteração de contexto, cancel; prepared/reconnect testados separadamente. [schema](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/schema.prisma); [PB:804–953](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/pgbouncer/pgbouncer.e2e-spec.ts); [bench:201–209](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/benchmarks/rls-overhead.ts)
- **Impacto consumidor/isolamento:** Claims de cobertura mais amplas que evidência; regressão em pool e cache
- **Alternativas consideradas:** Suportar poucas superfícies explicitamente; ampliar E2E por driver; rejeitar combinações desconhecidas; matriz por capacidade
- **Solução recomendada HIPÓTESE:** Manter matriz granular e só ampliar suporte com teste efetivo no runtime-alvo
- **Trade-offs/dependências:** Mais custo CI e fixtures; menos “compatibilidade universal” inicial
- **Teste de aceite:** A/B + pool1/2 + overlap; prepared reuse/reconnect/eviction; late await; savepoint rollback; errors/timeouts/cancel; opções por driver
- **Decisão:** **Decisão pendente; suporte só após teste**


### P2-M5 — origem M5

- **ID:** `P2-M5` (original `M5`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 239; capacidades P2-10, P2-13, P2-28, P2-32, P2-33, P2-34, P2-40, P2-41.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M5
- **Problema demonstrado / evidência:** RLS não resolve FK/unique/TRUNCATE/views/definer; drift permissivo abre linhas; SQL gerado precisa schema/quoting/casts corretos. [SQL18-13/14](evidence/P2-postgres-probes.sql); [doctor:131–190](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/doctor.e2e-spec.ts); [PG RLS](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)
- **Impacto consumidor/isolamento:** Cross-tenant references, side-channels ou bypass privilegiado apesar de CRUD simples passar
- **Alternativas consideradas:** Constraints compostas quando modelo requer; unique scoped/global deliberada; auditoria catálogo+probes; migration SQL/DSL Drizzle; restringir objetos suportados
- **Solução recomendada HIPÓTESE:** Documentar limites e investigar verificação de invariantes/migrations com P3/P8; não impor schema de negócio universal
- **Trade-offs/dependências:** Constraints compostas mudam modelagem; política/operação de migração pertence ao consumidor; false positives diagnósticos
- **Teste de aceite:** FK cruzada e unique conflito; grant TRUNCATE; security_invoker/definer; search_path; TEXT/UUID; drift e rollback DDL
- **Decisão:** **Decisão pendente; não aprovar gerador/CLI de outra partição**


### P2-M6 — origem M6

- **ID:** `P2-M6` (original `M6`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 240; capacidades P2-43, P2-46.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M6
- **Problema demonstrado / evidência:** Runners Compose preservam caller URLs e fixtures fazem DROP CASCADE; flag benchmark sozinho não prova alvo novo. [runner DB:15–45](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-e2e.js); [runner PG:119–145](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-pgbouncer-e2e.js); [bench:224–239](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/benchmarks/rls-overhead.ts)
- **Impacto consumidor/isolamento:** Apagar dados/serviços compartilhados mesmo com nome “E2E”
- **Alternativas consideradas:** Só cluster/container novo próprio; supplied DB com validação explícita; sandbox manual; recusar alvos incertos
- **Solução recomendada HIPÓTESE:** Para futuras validações, exigir identidade/recursos novos, isolamento, URLs allowlisted, logs redigidos e cleanup ownership-bound
- **Trade-offs/dependências:** Mais setup/tempo/imagens; não é comando conveniente contra qualquer banco
- **Teste de aceite:** Recusa instância/volume existente; nenhuma variável de .env; trap/finally só apaga o que criou; falhas de setup seguras
- **Decisão:** **Decisão pendente para tooling; regra de segurança já aplicada em P2**


### P2-M7 — origem M7

- **ID:** `P2-M7` (original `M7`).
- **Rastreio:** [02-database-rls](research_notes/Auditoria%20crítica%20da%20referência/02-database-rls.md), linha 241; capacidades P2-44, P2-45.
- **Riscos relacionados:** S02/S03/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **ID:** M7
- **Problema demonstrado / evidência:** Run único serial/ordem fixa/dirty source, histórico não é versão atual; dispersão temporal observada. [artifact-analysis](evidence/P2-artifact-analysis.json); [bench:278–359](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/benchmarks/rls-overhead.ts)
- **Impacto consumidor/isolamento:** Percentual espúrio, inferência causal e transferência indevida Prisma→Drizzle
- **Alternativas consideradas:** Repetir/randomizar ordem; workloads concorrentes; baseline manual equivalente; medir só SQL ou end-to-end separadamente
- **Solução recomendada HIPÓTESE:** Preservar boa instrumentação C/D e ampliar desenho experimental por workload antes de claims Drizzle
- **Trade-offs/dependências:** Mais duração e infraestrutura; necessidade de controlar ruído/definir métrica; não garante resultado favorável
- **Teste de aceite:** Fonte reconstruível/versionada; environment/pool/rows equivalentes; múltiplos runs e tails; separar DB e ALS se alegar custo ALS
- **Decisão:** **Decisão pendente; sem alvo percentual/SLA inventado**


### P3-M-P3-01 — origem M-P3-01

- **ID:** `P3-M-P3-01` (original `M-P3-01`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 228; capacidades P3-01, P3-15, P3-21.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-01 — Inventário confiável, sem portar parser Prisma

- **Problema:** um scanner parcial pode omitir models sem sinalizar, transformando falta de informação em “in sync”; portar a ideia como regex de schema TS repetiria o erro. Fonte: [PARSER:33–36,418–459](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/prisma-schema-parser.ts), [CHECK:610–636,1066–1069](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Evidência:** R01/R02 retornaram 0 models e `inSync:true`; R03 escolheu o primeiro `@@map`. Testes de field inválido presentes aceitam omissão de field, não demonstram completude do inventário. Fonte: [TP:407–427,457–465](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/prisma-schema-parser.spec.ts), [R01–R03](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md#validações-nativas-isoladas-executadas--22-casos-não-a-suíte-oficial).
- **Impacto:** tabelas sem políticas podem desaparecer do universo verificado; isso é falso diagnóstico de abrangência, não um bypass DB demonstrado. Fonte: [CHECK:840–849](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Alternativas:** parser próprio completo; carregar TS/metadata públicos com trust boundary explícita; inventário físico explícito; consumir SQL revisável exportado pelo Kit. As duas últimas evitam inventar gramática TS, mas têm custos de sincronização/versão. Fontes: [Drizzle export](https://orm.drizzle.team/docs/drizzle-kit-export), [generate](https://orm.drizzle.team/docs/drizzle-kit-generate).
- **Recomendação:** **não aplicar** parser Prisma; investigar inventário inequívoco + fluxo oficial schema→SQL revisável, com “vazio intencional” diferente de “não consegui compreender”. Não escolher agora formato/API final. Fontes: [PARSER](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/prisma-schema-parser.ts), [Drizzle export](https://orm.drizzle.team/docs/drizzle-kit-export).
- **Trade-offs:** input manual duplica intenção e pode divergir; carregar código exige autorização/confiança; SQL/snapshot de ferramenta exige versão e eventual suporte limitado a custom DDL; parser geral é alto custo e falsa superfície de segurança. Fontes: [RLS Drizzle](https://orm.drizzle.team/docs/rls), [CHECK:327–358](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Teste de aceite:** model/input indentado, incompleto, duplicado, multi-file/schema, tabela shared e inventário vazio não geram sucesso de cobertura por omissão; fixtures com APIs estáveis concretas e sem execução de código não solicitada. Evidência motivadora: R01–R04 e [P3-15–P3-21](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md#2-quais-capacidades-atômicas-podem-ser-mantidas-melhoradas-ou-descartadas-preliminarmente).
- **Decisão pendente:** fonte/forma de inventário e versão pública Drizzle/Kit suportada; responsabilidade de quem executa export. Exige avaliação de @architect, não decisão desta pesquisa. Fonte: [regras locais](../../AGENTS.md#diretrizes-de-arquitetura).


### P3-M-P3-02 — origem M-P3-02

- **ID:** `P3-M-P3-02` (original `M-P3-02`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 239; capacidades P3-02.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-02 — Contrato uniforme de argv, saída e erros de uso

- **Problema:** init/check ignoram flags que doctor rejeita; unknown root e cancelamento retornam0; não há JSON de init/check apesar de a flag poder passar despercebida. Fonte: [CLI:32–55,102–114](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/index.ts), [CONTRACT:265–327](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Evidência:** R09 `--dry-run=false`→`dryRun:false`; R10 key separada→undefined; R11 typo→0; R12 doctor rejeita dry-run. Testes fixam unknown0. Fonte: [TCLI:57–64,66–109](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/index.spec.ts).
- **Impacto:** automação pode gerar arquivos ou validar com key default quando esperava preview/key custom; sucesso de shell não representa pedido executado. Fonte: [INIT:199–209](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts), [CHECK:519–521](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Alternativas:** documentar parsing legado restrito; um parser estrito compartilhado; wrappers que só aceitam flags formalmente anunciadas. Fonte de padrão existente: [CONTRACT:265–398](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Recomendação:** **melhorar** consistência e rejeitar opção desconhecida antes de qualquer efeito; não prometer `--json` onde não foi implementado; definir cancel/partial como resultado distinguível. Fonte: [CLI](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/index.ts), [INIT:125–135](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts).
- **Trade-offs:** correção quebra scripts que dependam de flags ignoradas/unknown0; ajuda precisa ser exceção documentada ao JSON e à validação. Fonte: [CONTRACT:270–272](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Teste de aceite:** tabela de argv incluindo duplicatas, equals/separado, `--dry-run=false`, erro typo, `--json --help`, cancel e mensagens em stdout/stderr; nenhum write/client em erro de uso. Fontes: [TCLI](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/index.spec.ts), [TDC:965–1029](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-coverage.spec.ts).
- **Decisão pendente:** códigos de cancel/uso e eventual modo não interativo; não definir contratos de comandos finais aqui. Fonte de comportamento atual: [CLI:36–55,117–135](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/index.ts).


### P3-M-P3-03 — origem M-P3-03

- **ID:** `P3-M-P3-03` (original `M-P3-03`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 250; capacidades P3-03.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-03 — Geração de par coerente e sem aplicação automática

- **Problema:** consentimentos por arquivo podem preservar SQL com key antiga e criar TS com key nova, retornando completed. Fonte: [INIT:208–216,240–255](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts).
- **Evidência:** R21 reproduz o par divergente em FS novo; o teste de overwrite só assegura preservação do SQL recusado. Fonte: [TI:249–271](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/init.spec.ts).
- **Impacto:** app/SQL divergem após aparente sucesso; proteção pode falhar fechada/gerar indisponibilidade ou ser configurada incorretamente pelo operador. Nenhum vazamento automático foi demonstrado. Fonte: [MODULE:90–94](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts), [SQL:101–114](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts).
- **Alternativas:** confirmar plano completo antes de qualquer write; criar ambos com nomes novos; relatório de partial/skip; writes temporários + substituição por etapa revisada. Fonte do comportamento a preservar: [INIT:158–205](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts).
- **Recomendação:** **melhorar** coerência do conjunto; preservar o pré-cálculo/validação antes de writes e dry-run sem writes. SQL continua artefato para revisão, **não conexão/migration automática**. Fonte: [INIT:158–216](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts).
- **Trade-offs:** atomicidade de múltiplos arquivos não é garantida por dois renames em toda falha; rollback de filesystem também precisa limites explícitos; nomes novos reduzem risco, aumentam arquivos. Fonte motivadora: [INIT:240–255](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts).
- **Teste de aceite:** recusar primeiro/segundo, falhar escrita do segundo, cancelar prompt, outputs preexistentes e dry-run; nenhuma mensagem de conclusão total com par inconsistente; nenhum SQL executado. Fontes: [TI:372–458,629–653](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/init.spec.ts), R21/R22.
- **Decisão pendente:** política de overwrite/atomicidade e conteúdo dos artefatos finais para Drizzle; manter autorização de aplicação separada. Fonte: [AGENTS local](../../AGENTS.md#como-trabalhar-neste-repositório).


### P3-M-P3-04 — origem M-P3-04

- **ID:** `P3-M-P3-04` (original `M-P3-04`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 261; capacidades P3-04.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-04 — Intenção scoped/shared independente e escopo honesto de check

- **Problema:** shared é inferido do mesmo texto validado, e check ignora fora do bloco/whitelist markerless; `inSync` pode ser entendido como segurança de todo o script. Fonte: [CHECK:53–73,593–596,698–729](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Evidência:** R04 SQL sem RLS reclassificado shared passa; R05 DISABLE pós-marker e R06 ALTER ROLE em markerless passam. R05 é comportamento intencional testado, não bug lexical. Fonte: [TC:649–668](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/check.spec.ts).
- **Impacto:** gate pode aceitar mudança de intenção perigosa ou script cuja execução final desfaz proteção; ninguém executou esses SQLs nesta pesquisa. Fonte: [CHECK:1066–1083](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Alternativas:** afirmar só “generated section conforms”; exigir inventory de classificação fora do SQL; validar todo SQL com gramática limitada que rejeita unknown; inspeção DB independente. Fonte: [BATCH:20–35,201–279](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-batch.ts), [CAT:218–283](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Recomendação:** **melhorar** fonte independente e mensagem de abrangência; manter análise restrita verificável, não inventar verificador semântico universal. Legacy markerless deve ser **deferido** se não houver demanda real no alvo novo. Fonte: [CHECK:327–512](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Trade-offs:** inventário extra precisa sincronização; rejeitar SQL custom seguro gera falso positivo; catalog audit observa estado, não intenção futura de todo script. Fonte: [CHECK:593–608](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts), [CAT:218–283](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** mudar só SQL scoped→shared nunca autoriza implicitamente o novo estado; output declara boundaries/trechos não analisados e não diz “safe to execute”; estado DB separado de conformidade. Evidência: R04–R06 e [TC:505–566,649–668](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/check.spec.ts).
- **Decisão pendente:** se existe necessidade de check textual além de ferramentas Kit + inventory + doctor, e qual gramática/escopo será anunciado. Fontes: [Drizzle generate](https://orm.drizzle.team/docs/drizzle-kit-generate), [CHECK:514–518](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).


### P3-M-P3-05 — origem M-P3-05

- **ID:** `P3-M-P3-05` (original `M-P3-05`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 272; capacidades P3-05.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-05 — Identidade de coluna em index, sem substring regex

- **Problema:** a alternativa unquoted `\btenant_id\b` pode ser encontrada dentro de identifier quoted diferente. Fonte: [CHECK:892–901,1003–1013](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).
- **Evidência:** R07 troca index para `"tenant_id-other"` e mantém `inSync:true`; os testes existentes rejeitam missing/non-simple, mas não esse caso. Fonte: [TC:1593–1646](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/check.spec.ts).
- **Impacto:** diagnóstico de index falso; não demonstra vazamento RLS nem performance efetiva. Fonte: [CAT:164–179,495–502](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Alternativas:** lexer/AST limitado de index; comparar tokens de identifier; tratar check textual só como formato exato; preferir attnum em catálogo. Fonte do mecanismo melhor delimitado: [CAT:164–179](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Recomendação:** **melhorar** usando identidade, não substring; não aceitar “contains tenant column” como prova de bom plano de query. Fontes: [CHECK:1003–1013](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts), [CAT:164–179](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Trade-offs:** parser limitado pode recusar index válido customizado; introspecção precisa DB/role de runtime e não valida migration ainda não aplicada. Fonte: [CHECK:518–548](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts), [CAT:270–275](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** colunas com hífen/quoted/substring, INCLUDE-only, expression, partial, key composta em ordens distintas; separar estrutural/performance e comprovar SQL real. Fontes: R07, [CAT:164–179](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Decisão pendente:** necessidade de matching de index em arquivo ou somente catálogo; prioridade de índice é desempenho/operabilidade, não prova de isolamento. Fonte: [CHECK:1003–1005](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/check.ts).


### P3-M-P3-06 — origem M-P3-06

- **ID:** `P3-M-P3-06` (original `M-P3-06`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 283; capacidades P3-06.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-06 — Nomes sem colisão entre table e tenant column

- **Problema:** modo legacy concatena table e column com `_`, sem tuple inequívoca quando colunas variam por tabela/geração. Fonte: [NAMES:63–72,114–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/generated-name.ts).
- **Evidência:** R08 produz `tenancy_a_b_c_idx` para public.a_b/c e public.a/b_c. Não confundir com policy names iguais em tabelas diferentes: PostgreSQL permite estes últimos. Fonte: [NAMES:67–89](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/generated-name.ts), [PG policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
- **Impacto:** `CREATE INDEX IF NOT EXISTS` pode preservar objeto da primeira tabela e não criar índice necessário da segunda; efeito real no DB ainda pendente. Fonte: [SQL:205–207](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts).
- **Alternativas:** hash de toda tuple mesmo ASCII; identificação/registro de colisões no inventário; nomes fornecidos explicitamente e validados; aceitar legacy somente em migração. Fonte do hash existente: [NAMES:47–61,94–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/generated-name.ts).
- **Recomendação:** **melhorar** identidade canônica/namespace; evitar custo de compatibilidade legacy sem consumidores existentes da biblioteca nova. Fonte: [NAMES](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/generated-name.ts).
- **Trade-offs:** renomear índices/policies pode gerar churn de migrations/drift; truncamento hash tem probabilidade residual e deve ser tratado como naming, não prova matemática absoluta. Fonte: [NAMES:4,94–101](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/generated-name.ts).
- **Teste de aceite:** colisão R08 no mesmo schema, geração incremental e ordem inversa; mesmo nome em schemas diferentes não deve ser falso defeito; DB confirma relação/attnum reais. Fonte: [TM:344–475](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts), R08.
- **Decisão pendente:** naming target e estratégia de evolução; não são definidos nomes públicos finais nesta nota. Fonte: [diretrizes locais](../../AGENTS.md#diretrizes-de-arquitetura).


### P3-M-P3-07 — origem M-P3-07

- **ID:** `P3-M-P3-07` (original `M-P3-07`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 294; capacidades P3-07.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-07 — Bootstrap/admin segregado e mínimo privilégio revisável

- **Problema:** template não corrige `app_user` existente nem ownership e concede todas as sequences do schema; reapply preserva políticas possivelmente divergentes. Fonte: [SQL:147–164,169–188,203–251](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts).
- **Evidência:** mecanismos CREATE-if-absent, GRANT ALL SEQUENCES e policy-if-missing são explícitos; testes verificam preservação de drift e grants amplos. Fonte: [TM:69–72,150–175,493–514](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts).
- **Impacto:** executar scaffold não garante role segura nem menor privilégio; uma permissive existente pode ampliar acesso por OR; gerar não é aplicar/harden. Fonte: [CAT:394–415,464–477,708–722](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [PG RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
- **Alternativas:** só emitir policies para infraestrutura de roles já provisionada; bootstrap opcional separado; grants explícitos por recurso; continuar exemplo fixo com warnings e doctor obrigatório para verificação. Fonte: [Drizzle pgRole existing/role opt-in](https://orm.drizzle.team/docs/rls), [SQL:155–166](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts).
- **Recomendação:** **melhorar** revisão e segregação, sem auto-revoke/auto-fix inesperado; preservar senha ativa ausente e transação fail-fast. **Doctor não deve pedir DSN administrativa** para compensar privilégios ruins da app. Fontes: [SQL:141–151,155–164](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts), [CAT:350–415](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Trade-offs:** grants granulares requerem inventário de defaults/sequences; modificar role existente automaticamente pode interromper consumidores; somente emitir instruções exige disciplina operacional. Fontes: [SQL:184–187,240–250](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/setup-sql.ts), [CAT:523–550](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** role existente super/bypass/owner/TRUNCATE não vira saudável; sequence não relacionada não recebe autorização automática não anunciada; dois applies preservam drift reportável; falha reverte no DB descartável. Fontes: [TDC:359–496](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-coverage.spec.ts), [TM:150–175](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts).
- **Decisão pendente:** o que a biblioteca pode gerar sobre roles/grants, versus responsabilidade da aplicação/infra, e suporte de versões Kit para FORCE/custom SQL. Fontes: [Drizzle RLS](https://orm.drizzle.team/docs/rls), [generate custom migrations](https://orm.drizzle.team/docs/drizzle-kit-generate).


### P3-M-P3-08 — origem M-P3-08

- **ID:** `P3-M-P3-08` (original `M-P3-08`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 305; capacidades P3-08.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-08 — Auditar capacidades recuperáveis de session_user

- **Problema:** atributos da session_user são verificados, mas ownership/membership perigoso é avaliado só para expected/current role. Fonte: [CAT:345–383,464–477,553–588](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Evidência:** R14 classifica cenário owner_login→current app como healthy; PostgreSQL documenta que SET ROLE NONE recupera session_user e que mudar current role não limita futuras roles permitidas pela session_user. Fonte: [PG SET ROLE](https://www.postgresql.org/docs/current/sql-set-role.html).
- **Impacto:** falso saudável sobre capacidade administrativa recuperável; **não reproduzido em PostgreSQL**, apenas classificador mock + semântica documental. Fonte: [R14](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md#validações-nativas-isoladas-executadas--22-casos-não-a-suíte-oficial), [CAT:371–383](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Alternativas:** exigir current_user=session_user=expected role; auditar ambos os principals e todos os caminhos owner/bypass; informar sessão rebaixada como unsupported/inconclusiva. Fonte: [CAT:350–383](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [PG SET ROLE](https://www.postgresql.org/docs/current/sql-set-role.html).
- **Recomendação:** **melhorar** cobrindo recuperação do principal original; manter execução **como runtime login sem superuser**, sem SET ROLE/reauth automáticos no auditor. Fonte: [RUNNER:144–157](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-runner.ts), [CAT:353–365](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Trade-offs:** igualdade estrita exclui deployments legítimos com roles assumidas; análise de graph é mais completa e depende de semântica PG versionada; MEMBER fallback é conservador e pode aumentar findings. Fonte: [CAT:553–586](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** PostgreSQL descartável: login owner não-super, current app sem bypass, SET ROLE NONE e memberships de login; finding antes de declarar saudável, sem alterar roles/grants nem exigir conexão admin para diagnóstico. Fontes: [PG SET ROLE](https://www.postgresql.org/docs/current/sql-set-role.html), R14.
- **Decisão pendente:** aceitar sessões com current diferente de session e qual evidência de graph exigir; confirmação prática do cenário por P2 ou tarefa autorizada posterior. Fonte: [escopo P2](evidence/reference-partitions.tsv).


### P3-M-P3-09 — origem M-P3-09

- **ID:** `P3-M-P3-09` (original `M-P3-09`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 316; capacidades P3-09.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-09 — Separar drift do template de risco efetivo das policies

- **Problema:** nomes/roles/shape exatos são exigidos; permissive de role não aplicável também falha e mensagem diz que “applies to application role”; restrictive extras são toleradas sem prova de disponibilidade. Fonte: [CAT:590–723](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Evidência:** R15 reproduz finding para role unrelated; testes aceitam outras restrictive e rejectam roles diferentes de PUBLIC no contrato. Fonte: [TDC:552–575,607–684](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-coverage.spec.ts).
- **Impacto:** falsos positivos podem pressionar usuários a ignorar o auditor; match de expressão não garante equivalência SQL universal; remover parênteses do tokenizer não é prova de AST correta. Fonte: [POLICY:34–39,85–90](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-policy.ts), [CAT:719–720](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Alternativas:** manter contract-drift estrito e rotular assim; filtrar políticas por roles efetivas; exigir semântica arbitrária (alto risco/custo, não recomendado); permitir contratos declarados com suporte limitado validado. Fonte de contexto: [PG RLS role applicability](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
- **Recomendação:** **melhorar** classificação/mensagens de drift, unsafe e unsupported; não supor que todo SQL seguro equivale ao template nem que uma expressão malformada aceita em mock existe no pg_get_expr real. Fontes: [POLICY](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-policy.ts), [CAT:199–200](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Trade-offs:** membership real aumenta queries/complexidade; apenas renomear mensagem conserva conservadorismo, mas limita uso com policies próprias; equivalência geral é indecidível na prática desta ferramenta. Fonte motivadora: [CAT:631–705](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** permissive aplicável que broadens→finding; permissive de outra role→drift/limite claro; restrictive que nega tudo→não vender disponibilidade; vetores `pg_get_expr` reais, custom functions/casts/quoted identifiers e invalid mock shapes distinguidos. Fontes: [TD:388–453](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor.spec.ts), [TDC:499–856](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-coverage.spec.ts).
- **Decisão pendente:** auditor de conformidade de geração versus auditor de isolamento com policies customizadas; não projetar framework arbitrário de policy nesta etapa. Fonte: [CAT:590–723](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).


### P3-M-P3-10 — origem M-P3-10

- **ID:** `P3-M-P3-10` (original `M-P3-10`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 327; capacidades P3-10.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-10 — Distinção canônica A/B UUID

- **Problema:** A/B distintos por string podem ser o mesmo tenant UUID após cast no banco. Fonte: [CONTRACT:160–167](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts), [PROBE:113–115](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Evidência:** R13 aceita UUID alfabético lowercase/uppercase; validação UUID usa regex case-insensitive e não comparação canônica. Fonte: [CAT:311–329](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [CONST:22–23](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts).
- **Impacto:** duas labels de probe podem testar apenas um tenant, reduzindo a evidência de isolamento A/B sem avisar. Fonte: [PROBE:39–64](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Alternativas:** canonicalizar UUID após inferir tipo físico; consultar igualdade tipada; exigir tokens fixture inequívocos fornecidos pelo operador. Fonte: [CAT:267–338](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Recomendação:** **melhorar** distinção após tipo conhecido; não converter TEXT arbitrariamente para lowercase ou mudar identidade da aplicação. Fontes: [TENANT:3–9](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/tenant-column.ts), [PROBE:113–115](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Trade-offs:** normalização genérica pode colapsar IDs TEXT legitimamente diferentes; extensão para domains/custom types requer testes específicos e não é pressuposta. Fonte: [CAT:139–145](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Teste de aceite:** UUID upper/lowercase→A=B rejeitado antes de abrir probes; TEXT com case distinto preservado; IDs inválidos UUID produzem finding sem query de dados. Fontes: [TD:356–386](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor.spec.ts), R13.
- **Decisão pendente:** tipos tenant realmente suportados e regra canônica por tipo, sem API pública de normalização definida aqui. Fonte: [requisitos locais](../../AGENTS.md#diretrizes-de-arquitetura).


### P3-M-P3-11 — origem M-P3-11

- **ID:** `P3-M-P3-11` (original `M-P3-11`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 338; capacidades P3-11.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-11 — Redação antes de todos os formatos/saídas

- **Problema:** URL é omitida do target e redigida em erros normais, mas raw details/fallback humano/password quoted escapam. Fonte: [RUNNER:46–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-runner.ts), [CAT:746–753](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [CLI:126–134](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/index.ts), [CONTRACT:256–263](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Evidência:** R16 conserva URL sintética em policy details; R17 deixa sufixo de password quoted; R18 fallback não-JSON imprime URL sintética. Os testes atuais cobrem password de token único e URL em erros normais. Fonte: [TDC:234–249,1058–1062](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-coverage.spec.ts), [TD:473–489](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor.spec.ts).
- **Impacto:** credenciais/DSNs ou literais privados **podem** ser divulgados se estiverem nessas mensagens/expressões; reprodução usou só sentinelas sem acesso real a segredos. Fonte: [CAT:746–753](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), R16–R18.
- **Alternativas:** result details por allowlist sem SQL literal bruto; redigir objeto recursivamente na entrada do formatter e todos catches; detalhes sensíveis somente opt-in com aviso; guardar diagnóstico seguro separado do erro original. Fonte do contrato a proteger: [CONTRACT:58–66,415–453](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Recomendação:** **melhorar** minimização e sanitização comum antes de JSON/text/stderr; não depender de mascarar somente o DSN exato nem regex de password de uma palavra. Fontes: [CONTRACT:256–263](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts), [CLI:126–134](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/index.ts).
- **Trade-offs:** ocultar SQL bruto reduz capacidade de debugging; redigir demais perde contexto; redigir de menos viola a claim sem-DSN. Redação não deve transformar erro em healthy. Fontes: [CAT:649,680,705,746–753](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [CONTRACT:212–227](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Teste de aceite:** sentinelas para URL exata/alternativa, password quoted com spaces/escapes, thrown strings, nested details, erro de loader/runner e stdout/stderr/JSON; nenhuma sentinela sensível remanescente. Fontes: R16–R18, [TCLI:179–200](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/index.spec.ts).
- **Decisão pendente:** que detalhes de policy podem sair por padrão e qual formato de redaction é estável; sem coletar logs reais com segredos para decidir. Fonte: [modelo de privacidade local](../../AGENTS.md#modelo-de-segurança).


### P3-M-P3-12 — origem M-P3-12

- **ID:** `P3-M-P3-12` (original `M-P3-12`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 349; capacidades P3-12.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-12 — Deadline honesto, sessão dedicada e snapshot de catálogo

- **Problema:** timeout batch é de admissão; catálogo single não recebe bound próprio; catalog-only usa queries sequenciais sem snapshot transacional e altera search_path de sessão. Fonte: [BATCH:91–158](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-batch.ts), [RUNNER:69–83](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-runner.ts), [CAT:225–275](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Evidência:** testes de deadline deixam tabelas in-flight completar após prazo e marcam as não iniciadas; single CLI recusa timeout. Fonte: [TDB:134–167,313–335](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-batch.spec.ts), [CONTRACT:367–369](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-contract.ts).
- **Impacto:** tempo total pode exceder o anunciado se entendido como hard timeout; DDL concorrente pode produzir leitura misturada entre checks; um client reutilizado externamente manteria search_path/timeout de sessão. São limites/inferências, não falha DB reproduzida. Fonte: [RUNNER:70–75,112–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-runner.ts), [CAT:225–229](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Alternativas:** manter admissão e explicar; limitar cada query/connection/close; transação READ ONLY de catálogo com snapshot consistente; cancelamento cooperativo + cleanup aguardado. Não usar Promise.race que abandona client como “solução”. Fonte dos mecanismos existentes: [PROBE:132–162](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts), [BATCH:123–142](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-batch.ts).
- **Recomendação:** **melhorar** escopo/observabilidade de timeout e uso exclusivo do client; investigar consistência de catálogo sem misturar probes independentes na mesma transação longa. Fonte: [CAT:218–339](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts), [PROBE:23–75](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Trade-offs:** snapshot longo retém locks e muda semântica de observação; hard cancel pode interromper rollback; mais timeouts aumentam erros operacionais legítimos. Fonte: [PROBE:153–160](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts), [RUNNER:112–119](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-runner.ts).
- **Teste de aceite:** locked query, conexão lenta, abort entre etapas, rollback/close lento e DDL concorrente em DB descartável; prazo e cleanup medidos separadamente; no clients órfãos/no session tenant persistente. Fonte: [TDB:134–167,356–398](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-batch.spec.ts), [TD:248–284](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor.spec.ts).
- **Decisão pendente:** perfil de limites operacionais single/batch e nível de consistência da auditoria, com versões PG/pg concretas. Fonte: [BATCH:201–213](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-batch.ts).


### P3-M-P3-13 — origem M-P3-13

- **ID:** `P3-M-P3-13` (original `M-P3-13`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 360; capacidades P3-13.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-13 — Prova de segurança separada de probes operacionais

- **Problema:** testes de domínio/mocks e dry-run podem parecer prova de isolamento real; `doctor --active` só lê e não cria fixtures. Fonte: [TD:81–210,286–386](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor.spec.ts), [PROBE:77–130](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Evidência:** R19 confirma query protocol, não enforcement; teste semântico do template compila TS mas não roda SQL; os 10 testes oficiais P3 foram lidos/NE. Fonte: [TM:820–868](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts), [ledger](evidence/review-P3.tsv).
- **Impacto:** regressão de WITH CHECK/INSERT/UPDATE/upsert/roles/pool concorrente pode ficar fora de um diagnóstico verde; automação com pouca fixture pode só testar leitura de um tenant. Fonte: [PROBE:187–208](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts), [CAT:295–329](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-catalog.ts).
- **Alternativas:** aumentar doctor com writes (não recomendado em DB de operador); manter doctor read-only e uma suíte de segurança descartável; embutir fixture opt-in fora de produção com autorização explícita. Fonte de restrição: [regras locais](../../AGENTS.md#qualidade-e-evidências).
- **Recomendação:** **manter** doctor operacional sem writes e **melhorar** evidência por unit/type/package + PostgreSQL real independente; não declarar “CLI valida isolamento completo”. Fontes: [PROBE:140–151](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts), [TDM:181–219](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/doctor-modules.spec.ts).
- **Trade-offs:** suíte real custa infraestrutura e versões, mas não pode ser substituída por mocks; probes de leitura são menos invasivos e úteis para diagnósticos de deploy, porém limitados por dados existentes. Fonte: [PROBE:193–207](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/doctor-probe.ts).
- **Teste de aceite:** tenant A/B distintos, no-context, spoofing, SQL bruto, SELECT/INSERT/UPDATE/DELETE/upsert, rollback/erro/concorrência/pool reuse e artefato consumidor, como lanes separadas e somente em DB descartável autorizado. Não executar isso no DB configurado pelo usuário durante pesquisa. Fonte: [AGENTS: qualidade/evidências](../../AGENTS.md#qualidade-e-evidências), [ownership E2E](evidence/reference-partitions.tsv).
- **Decisão pendente:** resultados completos dos auditores P2/P6 e matriz testada de Node26/Nest/Drizzle/pg/PG/pooler; nenhum suporte inferido do sucesso nativo deste harness. Fonte: [PACKAGE:43–48](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json), [baseline de CI](research_notes/Auditoria%20crítica%20da%20referência/00-baseline.md#2-qual-referência-foi-adquirida-e-quais-contratos-ela-declara).


### P3-M-P3-14 — origem M-P3-14

- **ID:** `P3-M-P3-14` (original `M-P3-14`).
- **Rastreio:** [03-cli-diagnostics](research_notes/Auditoria%20crítica%20da%20referência/03-cli-diagnostics.md), linha 371; capacidades P3-14.
- **Riscos relacionados:** S04/S05/S06/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M-P3-14 — Regex e templates não substituem validação/autorização

- **Problema:** custom regex recebe somente teste de sintaxe e o template recria RegExp a cada validação; extractor é uma origem de claim, não autorização. Fontes: [INIT:138–145](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/init.ts), [MODULE:57–88](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts).
- **Evidência:** serialização usa JSON e escapa separators (bom); testes compilam o template e validam escaping, mas não exercitam custo de regex adversarial nem autorização do principal. Fontes: [SAFE:57–75](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/postgres-safety.ts), [TM:703–809,820–868](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts).
- **Impacto:** regex cara pode degradar runtime e regex permissiva não impede spoofing; não foi executado payload ReDoS nem demonstrada quebra de auth nesta partição. Fonte: [MODULE:83–87](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts), [modelo local](../../AGENTS.md#modelo-de-segurança).
- **Alternativas:** validator externo fornecido pelo consumidor; conjunto pequeno de tipos/formatos; aceitar regex com limites/avisos; não gerar validação custom por padrão. Fontes de opções já existentes: [MODULE:83–94](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts), [CONST:15–23](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts).
- **Recomendação:** **melhorar** limites/documentação sem inventar engine de regex segura; preservar escaping correto e aviso JWT, explicitar autorização externa em todos os exemplos. Fontes: [MODULE:61–66,83–87](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts), [AGENTS local](../../AGENTS.md#modelo-de-segurança).
- **Trade-offs:** limitar regex reduz flexibilidade; validadores externos aumentam responsabilidade do app; “UUID valid” continua sem provar existência/permissão no tenant. Fonte: [CONST:15–23](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts), [MODULE:83–88](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cli/templates/module-setup.ts).
- **Teste de aceite:** escaping/semantic TS mantidos; comprimento/custo avaliados em ambiente controlado se regex escolhida; exemplo de claim não autorizado falha antes do contexto transacional. Fonte: [TM:714–741,820–868](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/templates.spec.ts), [invariante local](../../AGENTS.md#modelo-de-segurança).
- **Decisão pendente:** se CLI alvo precisa oferecer regex ou apenas exemplo de validator tipado; nenhuma feature nova autorizada por esta nota. Fonte: [AGENTS local](../../AGENTS.md#como-trabalhar-neste-repositório).


### P4-M1 — origem M1

- **ID:** `P4-M1` (original `M1`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 192; capacidades P4-06, P4-12.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M1 — Origem autenticada e autorização por tenant (P4-06/P4-12)

- **Problema/evidência:** carrier fabricado passa no componente, inclusive após validator de formato; responsabilidade está delegada sem callback RPC com principal/carrier. [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73), [VALIDATOR](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-id-validator.interface.ts#L1-L9), [N01](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Impacto:** uma aplicação pode confundir presença/UUID com permissão e executar como tenant escolhido pelo emissor. É risco condicionado ao desenho do consumidor, não invasão demonstrada. [I-consume](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L105-L137), [N01](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Alternativas:** só aviso/documentação; middleware/guard/worker da aplicação que autentica e autoriza; callback adapter explícito que recebe identidade já verificada e alegação. Assinatura de envelope é alternativa para fronteiras específicas, não requisito universal derivado da referência. [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73), [MW](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L29-L121).
- **Recomendação:** exigir ponto de autorização demonstrável antes de trabalho tenant-scoped; a aplicação continua proprietária das credenciais/membership. O adapter entrega ao core só tenant autorizado. **Trade-offs:** menos transparência e mais configuração, sem acoplar o core a JWT, mTLS ou provedor de identidade. [LOCAL](../../AGENTS.md), [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73).
- **Teste/aceite:** producer autenticado para A tenta B, producer cru falsifica carrier, origem ausente e membership revogada; todos impedem handler/SQL/Redis protegido. **Decisão pendente:** @architect/@po escolhem boundary/API e política de principal de serviço versus usuário, sem autorizar código nesta pesquisa. [N01](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134).


### P4-M2 — origem M2

- **ID:** `P4-M2` (original `M2`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 200; capacidades P4-05, P4-07.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M2 — Ausência fail-closed e transport explícito (P4-05/P4-07)

- **Problema/evidência:** default continua sem tenant, validation não vê missing e fallback pode ignorar até diagnóstico throw. [I-consume](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L105-L137), [I-extract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L200-L301), [N02/N12](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Impacto:** side effects não protegidos pelo ORM podem executar sem tenant; policy observacional não é gate universal. [N08/N12](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Alternativas:** reproduzir defaults 0.x com documentação; policy strict opt-in; boundary tenant-scoped estrita por default e canal global explicitamente separado. [DIAG](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L38-L140), [LOCAL](../../AGENTS.md).
- **Recomendação:** transporte explícito, presença exigida na API tenant-scoped e modo global segregado/autorizado; não usar bypass ambiente como fallback. **Trade-offs:** incompatibilidade funcional deliberada com defaults permissivos e necessidade de configurar endpoints globais. [N06/N10/N12](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [LOCAL](../../AGENTS.md).
- **Teste/aceite:** undefined/empty/Buffer vazio, shape desconhecido e ausência sob ambient tenant/bypass: nenhum handler protegido invocado; testar erro síncrono e stream em transporte real. **Decisão pendente:** @architect/@po definem default/API e representação de erro por transporte. [IT-explicit](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L216-L302), [IT-als](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L604-L829), [N10/N12](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).


### P4-M3 — origem M3

- **ID:** `P4-M3` (original `M3`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 208; capacidades P4-08.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M3 — Contrato coerente de ID sem confundir formato com autorização (P4-08)

- **Problema/evidência:** HTTP tem validator UUID-like default; RPC arbitrário não vazio, opt-in; whitespace aceita e missing passa antes do callback. [OPTIONS](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenancy-module-options.interface.ts#L15-L107), [MW](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L29-L121), [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73), [N02](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Impacto:** aplicações mudam de comportamento entre HTTP/worker e podem receber IDs inadequados ao schema; regex não evita spoofing. [N01/N02](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Alternativas:** UUID obrigatório; validador configurável comum; identidades tipadas/domínio fornecidas pela aplicação. [CONST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts#L1-L28), [VALIDATOR](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-id-validator.interface.ts#L1-L9).
- **Recomendação:** declarar contrato comum configurável, rejeitar missing separadamente e validar antes de estabelecer contexto autorizado; não impor UUID sem requisito do alvo. **Trade-offs:** migração de slugs legados e custo/latência de validator async; membership continua separado. [I-validate](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L139-L165), [LOCAL](../../AGENTS.md).
- **Teste/aceite:** válidos/invalid, whitespace, tamanho/encoding definidos, sync throw, rejected Promise, cancelamento; nenhum efeito no rejeitado. **Decisão pendente:** @architect/@po escolhem formato/default e limites de tamanho/encoding com evidência, não nesta nota. [IT-val](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L304-L602), [N09/N11](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).


### P4-M4 — origem M4

- **ID:** `P4-M4` (original `M4`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 216; capacidades P4-01, P4-05.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M4 — Carrier novo, conflito e reuso com política explícita (P4-01 a P4-05)

- **Problema/evidência:** ausência preserva stale; Kafka sobrescreve, Bull rejeita, gRPC muta; gRPC múltiplo seleciona primeiro; casing HTTP depende do merge. [B](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L51-L78), [K](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L61-L98), [G](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94), [N03–N05](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Impacto:** reuso pode enviar tenant antigo ou alterar metadata de outra chamada; divergência entre alegações pode ser ocultada. A consequência em rede permanece a testar. [N03/N04](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Alternativas:** overwrite explícito; reject mismatch; clonar/metadata fresca; sanitizar no boundary; manter sem contexto apenas para API claramente não tenant-scoped. [B](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L51-L78), [K](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L61-L98), [G](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94), [CARRIER](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-context-carrier.interface.ts#L1-L27).
- **Recomendação:** envelopes frescos por operação e conflito explícito por transporte; faltando contexto autorizado, rejeitar envio tenant-scoped em vez de manter carrier antigo silenciosamente. Para HTTP, política de header merge/canonicalização no adapter, não promessa de objeto JS. **Trade-offs:** alocação/cópia, possível incompatibilidade e limite dos tipos estruturais de metadata para clone genérico. [N03–N05](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [G](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94).
- **Teste/aceite:** A→B, A→missing, A→bypass, mensagem marcada externamente, casing duplicado, múltiplos metadados e chamadas concorrentes reais. **Decisão pendente:** @architect escolhe política de conflito, propriedade do carrier e necessidade de dependência opcional por adapter. [N03–N05](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [LOCAL](../../AGENTS.md).


### P4-M5 — origem M5

- **ID:** `P4-M5` (original `M5`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 224; capacidades P4-09, P4-10.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M5 — Limite de Observable/callback e contexto do trabalho efetivo (P4-09/P4-10)

- **Problema/evidência:** N07 mostrou A/B observando C em fonte hot, enquanto timers cold funcionam. O código envolve subscribe/unsubscribe, não toda emissão/recurso externo. [I-subscribe](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L167-L198), [N06/N07](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Impacto:** trabalho que dependa de ALS num operador hot ou callback compartilhado pode usar contexto do emissor. Não foi demonstrada query cross-tenant em aplicação Nest real. [N07](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json).
- **Alternativas:** limitar suporte a fontes cold/recursos criados no contexto; vincular callbacks no boundary real; operações de banco com tenant autorizado/transação explicitamente passada; adapter especializado com scheduler/context binding validado. [CTX](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy-context.ts#L1-L47), [I-subscribe](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L167-L198), [LOCAL](../../AGENTS.md).
- **Recomendação:** declarar limite agora e escolher bind onde o trabalho ocorre, com teste antes de alegar suporte hot. Não recomendar só wrapping de `subscriber.next`, que não corrige operadores upstream já executados. **Trade-offs:** API menos transparente ou custo/complexidade de bridges; evitar prometer correção universal com wrapper superficial. [N07](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [I-subscribe](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L167-L198).
- **Teste/aceite:** hot Subject compartilhado, EventEmitter/callback externo, scheduler externo, next/error/complete/finalize e teardown, tenants A/B e emissor C; adicionar efeito Drizzle real se esse uso for suportado. **Decisão pendente:** @architect define escopo cold/hot e API explícita, @qa valida; sem implementação autorizada aqui. [N07/N11](file:///private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-p4-native-qb0uuG/probe-results.json), [LOCAL](../../AGENTS.md).


### P4-M6 — origem M6

- **ID:** `P4-M6` (original `M6`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 232; capacidades P4-11, P4-12.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M6 — Fixtures reais de binding/producer sem perder núcleo pequeno (P4-11/P4-12)

- **Problema/evidência:** unit fabrica ExecutionContext; Redis usa Worker manual; a presença do interceptor não instala producer/client/server ou garante pipeline Bull Nest. [IT](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L1-L1152), [R-worker](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L41-L60), [MOD](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.module.ts#L85-L127).
- **Impacto:** paridade de nome/API pode ser confundida com integração real e tradução correta de erros/cancelamentos. [INDEX](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/index.ts#L1-L11), [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73).
- **Alternativas:** só helpers documentados; adapters opcionais com fixture Nest por transporte; integração obrigatória de vários brokers no core. [B](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L51-L78), [K](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L61-L98), [G](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94), [LOCAL](../../AGENTS.md).
- **Recomendação:** helpers no core pequeno, adapters só quando necessários e comprovados por app consumidora real; não afirmar Bull interceptor funcional por decorador de exemplo. Separar hook observacional de autorização awaited. **Trade-offs:** CI/container e manutenção/versionamento por transporte; nenhuma necessidade de acoplar Drizzle a brokers. [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134), [DIAG](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L38-L140), [LOCAL](../../AGENTS.md).
- **Teste/aceite:** Nest queue processor real e Kafka/gRPC producer-consumer reais, autenticados, incluindo producer cru/falso, missing, erro/retry e cancelamento; HTTP S2S em duas aplicações. **Decisão pendente:** @architect/@po priorizam transportes suportados; @qa define lanes e contrato de erro, sem inferir suporte Nest por range de peer. [PKG](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L1-L161), [IT](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts#L1-L1152), [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134).


### P4-M7 — origem M7

- **ID:** `P4-M7` (original `M7`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 240; capacidades P4-13.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M7 — Retry, batch e idempotência como contrato de entrega/negócio (P4-13)

- **Problema/evidência:** métodos singulares e E2E não cobrem replay, autorização revogada ou batch multi-tenant. [B](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/bull-tenant-propagator.ts#L51-L78), [K](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/kafka-tenant-propagator.ts#L61-L98), [G](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/grpc-tenant-propagator.ts#L64-L94), [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134).
- **Impacto:** não há evidência de isolamento de batch nem de que uma decisão de autorização continue válida no retry; idempotency keys não incluem tenant automaticamente. Trata-se de gap, não defeito reproduzido. [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134), [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73).
- **Alternativas:** documentar responsabilidades da aplicação; utilitários opcionais quando houver caso comprovado; mecanismo de entrega/idempotência genérico obrigatório. [CARRIER](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/interfaces/tenant-context-carrier.interface.ts#L1-L27), [LOCAL](../../AGENTS.md).
- **Recomendação:** **deferir mecanismo genérico**; requerer política explícita de autorização no consumo/retry e namespace tenant na idempotência quando aplicável ao domínio; não deduzir autorização só porque o envelope foi criado antes. **Trade-offs:** revalidação adiciona latência/disponibilidade; autorização congelada pode admitir trabalho revogado e exige decisão de negócio. [I-contract](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L14-L73), [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134).
- **Teste/aceite:** retry após revoke, replay/dead-letter, batch A/B misto, mesma business key A/B e falha parcial com rollback/ack apropriado. **Decisão pendente:** @po/@architect escolhem semântica de entrega/autorização temporal; adapters não prometem exactly-once por conveniência. [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134), [LOCAL](../../AGENTS.md).


### P4-M8 — origem M8

- **ID:** `P4-M8` (original `M8`).
- **Rastreio:** [04-propagation-trust](research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md), linha 248; capacidades P4-14.
- **Riscos relacionados:** S01/S07/S10.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

##### M8 — Harness Redis realmente descartável (P4-14)

- **Problema/evidência:** runner preserva endpoint externo e E2E usa flushdb/drain; compose up/down não prova ownership do endpoint usado pelo teste. [RUN](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-redis-e2e.js#L1-L43), [RUNTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/cli/redis-e2e-runner.spec.ts#L1-L27), [R-clean](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L63-L75).
- **Impacto:** risco operacional de apagar dados se executado contra serviço existente; por isso não foi executado. [R-clean](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L63-L75).
- **Alternativas:** exigir sandbox/container exclusivo; prefixo exclusivo com limpeza restrita e sem flushdb; endpoint arbitrário com aviso apenas. [RUN](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-redis-e2e.js#L1-L43), [RTEST](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L1-L134).
- **Recomendação:** criar instância nova descartável com identificação/endpoint validados e cleanup somente do criado; não executar o runner atual por confiança na porta. **Trade-offs:** dependência de container e custo de setup; prefixos não tornam flushdb seguro em serviço compartilhado. [R-clean](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L63-L75), [LOCAL](../../AGENTS.md).
- **Teste/aceite:** recusar URL/instância não criada pelo harness, não tocar chave sentinela externa, capturar cleanup em sucesso/falha e verificar que cada cliente usa o mesmo endpoint/DB/TLS esperado. **Decisão pendente:** @architect/@devops escolhem mecanismo descartável; @qa executa integração só após isolamento verificável. [RUN](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-redis-e2e.js#L1-L43), [R-url](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L9-L15), [R-clean](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/redis/bullmq-redis.e2e-spec.ts#L63-L75).


### P5-M01 — origem M01

- **ID:** `P5-M01` (original `M01`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 179; capacidades P5-01, P5-02, P5-08.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M01 — Ownership explícito de namespaces (P5-01/02/08)

- **Problema demonstrado/evidência:** cache e resource helper geram a mesma string padrão; `resource` não participa da key. N02 reproduziu igualdade. Não afirmar colisão cross-tenant default. Fontes: [C-cache:78–115](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cache/tenant-cache.interceptor.ts#L1-L117), [C-key:39–54](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-resource-key.ts#L1-L56), [N02](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md#ensaio-nativo-externo-n01n10).
- **Impacto:** overwrite/leitura entre componentes que compartilhem store, ambiente ou application namespace e usem igual logical key; diagnóstico com resources diferentes não separa dados.
- **Alternativas:** apenas documentação e prefixo por aplicação; namespace explícito por recurso; codec compartilhado versionado; stores segregados pelo consumidor.
- **Recomendação preliminar:** exigir que a integração escolhida documente ownership de namespace e testar composição; não introduzir Redis no core nem alterar formato sem plano de migração.
- **Tradeoffs:** namespace novo invalida cache e exige coordenação de readers/writers; codec genérico demais aumenta superfície; stores separados custam operação.
- **Teste/aceite:** pares A/B com separadores/Unicode, cache+resource e duas aplicações/resources no mesmo backend descartável; distinguir compartilhamento intencional de colisão; sem fallback para namespace antigo ambíguo.
- **Decisão pendente:** formato público, escopo de namespace e migração, se esse adapter entrar no escopo inicial.


### P5-M02 — origem M02

- **ID:** `P5-M02` (original `M02`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 189; capacidades P5-04, P5-06, P5-21.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M02 — Elegibilidade e identidade de resposta em cache (P5-04/06/21)

- **Problema demonstrado/evidência:** metadata da base precede GET-only e a camada P5 só acrescenta tenant. Chave estática não incorpora principal, parâmetros ou body; shared é global por intenção. Fontes: [Nest base3](https://unpkg.com/@nestjs/cache-manager@3.1.3/dist/interceptors/cache.interceptor.js), [C-cache:48–96](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cache/tenant-cache.interceptor.ts#L1-L117), [T-cache:383–414](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-cache.interceptor.spec.ts#L1-L478), [N04](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md#ensaio-nativo-externo-n01n10).
- **Impacto:** se aplicado indiscriminadamente, resposta ou mutação pode ser reutilizada em combinação inadequada de método/input/principal dentro de um tenant; shared mal marcado amplia alcance. Cenário condicional, não incidente observado.
- **Alternativas:** preservar Nest e documentar a exceção; negar métodos não seguros no adapter; opt-in explícito por método com cache-key factory revisada; não cachear dados personalizados.
- **Recomendação preliminar:** explicitar a política na integração opcional e validar usos de `@CacheKey`/shared; autorização bloqueante antes de lookup e dimensão de principal quando o conteúdo variar por principal.
- **Tradeoffs:** divergir de Nest altera expectativas e compatibilidade; mais dimensões reduzem hit rate e complicam invalidação; key factories podem expor dados se mal construídas.
- **Teste/aceite:** Nest HTTP real para GET/HEAD/POST/PUT/PATCH/DELETE, com/sem metadata string/factory, mesmo tenant e principals distintos, parâmetros diferentes, unauthorized não tocando storage; sem alteração de negócio no alvo nesta pesquisa.
- **Decisão pendente:** contrato de cache de resposta e defaults de método, caso haja demanda por esse adapter.


### P5-M03 — origem M03

- **ID:** `P5-M03` (original `M03`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 199; capacidades P5-05, P5-08, P5-09, P5-10, P5-11.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M03 — Contexto ausente sem fallback e sem confundir observação com enforcement (P5-05/08/09/10/11)

- **Problema demonstrado/evidência:** helpers retornam `null`, cache retorna `undefined` e default diagnostics `ignore` não reporta. É safe skip na implementação atual, mas caller pode trocar null pela raw key; diagnóstico isolado não cria ALS vazio e invalid report não rejeita sozinho. Fontes: [C-key:39–47](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-resource-key.ts#L1-L56), [C-search:33–42](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-search.ts#L1-L49), [C-diag:74–110](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L1-L140), [C-rpc:108–159](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts#L1-L301).
- **Impacto:** garantia operacional fica dependente da composição; fallback permissivo do consumidor pode desfazer a fronteira do helper. Não houve fallback inseguro encontrado nesses helpers.
- **Alternativas:** manter null documentado; resultado discriminado; API separada require-context; policy throw nos caminhos protegidos; manter skip apenas onde não toca recurso.
- **Recomendação preliminar:** preservar proibição de operação unscoped em todo exemplo/adapter; escolher contrato de falha explícito para caminhos tenant-scoped, sem copiar default legado só por paridade nominal.
- **Tradeoffs:** throw muda comportamento legado; resultado tipado exige handling; warn pode gerar ruído e não substitui enforcement.
- **Teste/aceite:** matriz tenant/missing/empty/bypassed, storage/adapter não chamado, throw sem override por falha de observer, fronteira RPC sem herança do caller; verificar callers e exemplos com backend quando adotados.
- **Decisão pendente:** default e superfície pública da futura biblioteca; validar semântica com os achados de P1/P4.


### P5-M04 — origem M04

- **ID:** `P5-M04` (original `M04`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 209; capacidades P5-03, P5-11, P5-13, P5-18.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M04 — Minimização verificável de dados e cardinalidade (P5-03/11/13/18)

- **Problema demonstrado/evidência:** summary permite IP/host/path, extraction replica erro, reporters logam stack, resource é string livre; OTel counters a reutilizam como label; base cache pode logar key/value. Fontes: [C-events:56–83](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/events/tenancy-events.ts#L1-L99), [middleware:123–134](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L1-L136), [C-diag:119–139](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L1-L140), [C-otel:74–104](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/telemetry/tenancy-telemetry.service.ts#L1-L169), [Nest base3](https://unpkg.com/@nestjs/cache-manager@3.1.3/dist/interceptors/cache.interceptor.js), [N05](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md#ensaio-nativo-externo-n01n10).
- **Impacto:** exposição de identificadores/segredos acidentais, log forging por dado não normalizado, alto volume/cardinalidade se `resource` for key/URL/tenant; não há medição de incidente ou custo nesta etapa.
- **Alternativas:** disciplina/documentação apenas; allow-list de recursos por aplicação; redator/transformador opt-in; payload mínimo e identificador opaco; redaction na plataforma de observabilidade.
- **Recomendação preliminar:** descrever dados emitidos com precisão e testar canários; manter labels estáveis, sem raw tenant/keys/URL; decidir minimização no limite do adapter/logger sem impor stack de observabilidade.
- **Tradeoffs:** menos dados reduz diagnóstico; hashing simples não elimina correlação; truncar muda mensagens; validação rígida de nomes pode rejeitar naming legítimo.
- **Teste/aceite:** canários sintéticos em headers, URL/query, `request.path`, mensagens/stack de erro, resource e cache failure; limites de tamanho, caracteres de controle e labels; testar saídas reais do logger/exporter escolhido.
- **Decisão pendente:** política de privacidade, quem possui redactor e limites de recurso; sem requisito de plataforma compulsória.


### P5-M05 — origem M05

- **ID:** `P5-M05` (original `M05`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 219; capacidades P5-12, P5-14, P5-15, P5-16.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M05 — Contrato de observers, autorização e ALS tardio (P5-12/14/15/16)

- **Problema demonstrado/evidência:** listeners/hooks observados não aguardam; sync throw impede listeners posteriores; `withoutTenant` emite antes de remover contexto. N06–N08 reproduzem esses mecanismos. Fontes: [C-event-service:36–66](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/events/tenancy-event.service.ts#L1-L68), [C-diag:119–131](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts#L1-L140), [C-service:56–62](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy.service.ts#L1-L64), [N06–N08](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md#ensaio-nativo-externo-n01n10).
- **Impacto:** auditoria posterior pode não rodar; side effect atrasado herda tenant anterior; falha observada não veta request; ausência/misconfiguração do emitter é silenciosa.
- **Alternativas:** manter observers explícitos e payload imutável/snapshot; hook bloqueante separado para auth; consumer cria novo contexto a partir de identidade autorizada; fila/outbox da aplicação para durabilidade. Não usar mudança automática para await de todo log.
- **Recomendação preliminar:** reservar events/onMissing para observação best-effort, documentar contexto da emissão e retorno de Promise; autorização deve usar caminho awaited/externo apropriado; side effects cross-tenant precisam de fronteira explícita, não inferir admin pelo nome do evento.
- **Tradeoffs:** limpar ALS de todos os listeners quebra integrações que dependem legitimamente do tenant; await de todos adiciona latência/acoplamento; outbox é outra capacidade, não requisito do núcleo de tenancy.
- **Teste/aceite:** emitted A/B/empty/bypassed com Promise/timer, nested emission, once/wildcard/onAny, sync e async errors, logger que falha, shutdown; testes de nenhum side effect autorizado apenas por contexto herdado. Scheduling de wrappers que não retornam Promise deve ser delimitado.
- **Decisão pendente:** semântica pública de observers e payloads; durabilidade somente se requisito concreto do consumidor.


### P5-M06 — origem M06

- **ID:** `P5-M06` (original `M06`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 229; capacidades P5-17, P5-18.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M06 — Ativação e privacidade OTel verdadeiramente explícitas (P5-17/18)

- **Problema demonstrado/evidência:** installed API aciona init e ID no span, mesmo com telemetry ausente/createSpans false; catch oculta qualquer falha e pode deixar estado parcial. Fontes: [C-otel:37–71](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/telemetry/tenancy-telemetry.service.ts#L1-L169), [C-module:94–116](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.module.ts#L1-L171), [middleware:113–115](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L1-L136).
- **Impacto:** ativação indireta por dependência já instalada, ID literal sem redator e diagnóstico difícil de init quebrada; não há prova de envio a exporter nesta pesquisa.
- **Alternativas:** preservar presença-de-peer como switch e documentar; adapter explicitamente registrado; flag enabled/ID policy; callback de observabilidade do consumidor; nenhum adapter OTel no primeiro recorte.
- **Recomendação preliminar:** se adotado, tornar escolha/atributos claros e testar ausência física de peer; status de init opt-in, sem falhar tenant work por instrumentação. Não instalar SDK/exporter automaticamente.
- **Tradeoffs:** configuração explícita aumenta cerimônia; silencioso tem menor atrito mas oculta falha; pseudônimo exige gestão de segredo se se deseja resistência a dicionário.
- **Teste/aceite:** API ausente, instalada sem provider, provider/context manager real, desabilitada, redactor/opt-out e init com falha em cada estágio; labels sem tenant e comportamento de negócio invariável.
- **Decisão pendente:** necessidade da integração e política de IDs, com dependências e instrumentação sempre opcionais até justificativa real.


### P5-M07 — origem M07

- **ID:** `P5-M07` (original `M07`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 239; capacidades P5-19.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M07 — Precisão e contenção do ciclo de spans (P5-19)

- **Problema demonstrado/evidência:** lifetime detecta `.finally`, não todo async; resolved não mede finish HTTP; start/end podem lançar e não registram erro/status. N09/N10 reproduzem early end/masking de erro por failure injection. Fontes: [C-otel:107–169](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/telemetry/tenancy-telemetry.service.ts#L1-L169), [middleware:113–120](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts#L1-L136), [N09/N10](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md#ensaio-nativo-externo-n01n10).
- **Impacto:** timings/status interpretados incorretamente e risco condicional de telemetria alterar exceção; não foi demonstrado SDK conforme lançando.
- **Alternativas:** restringir API a retorno síncrono/Promise e tipar/documentar; helper separado para Observable; deixar lifecycle no instrumento Nest/driver existente; normalizar thenables com cuidado de identidade/tipos.
- **Recomendação preliminar:** delimitar o que é medido e preservar erro de negócio; não criar spans genéricos para cada query/hook sem caso real nem duplicar instrumentação existente.
- **Tradeoffs:** restrição de contrato reduz generalidade; suporte Observable agrega dependência/lifecycle; capturar todas as falhas pode esconder instrumentação quebrada; normalização muda retorno/identidade.
- **Teste/aceite:** fechamento exatamente uma vez em success/reject/throw, sem mascarar erro original; thenable/Observable conforme contrato escolhido; active span A/B e nested real; distinguir duração do hook da resposta/transaction.
- **Decisão pendente:** superfície mínima e ownership dos spans, sem desenho de instrumentação final nesta etapa.


### P5-M08 — origem M08

- **ID:** `P5-M08` (original `M08`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 249; capacidades P5-09, P5-21, P5-22.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M08 — Search real antes de prometer isolamento (P5-09/21/22)

- **Problema demonstrado/evidência:** implementação apenas chama adapter com scope; teste mock não verifica filtro executado nem ownership dos hits. Fontes: [C-search:33–47](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-search.ts#L1-L49), [T-resources:77–104](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-resources.spec.ts#L1-L105), [docs resources](https://nestarc.dev/packages/tenancy/non-http-resources).
- **Impacto:** adapter que ignore tenant satisfaz interface e pode retornar dados cruzados; prefixo/scope sozinho não é garantia sobre backend.
- **Alternativas:** somente contrato/documentação; integração opcional com um backend comprovado; consumidor possui adapter e testes; deferir search completamente até existir consumidor.
- **Recomendação preliminar:** manter limite explícito e deferir cliente/vendor obrigatório; se houver adapter adotado, testes adversariais no serviço real são condição da claim de proteção, não feature automática do core Drizzle.
- **Tradeoffs:** integração real custa setup e matriz; checar tenant nos hits não cobre agregações/contagens; index por tenant versus filtro têm custos operacionais diferentes e não foram escolhidos aqui.
- **Teste/aceite:** A/B no mesmo índice, queries/filters maliciosos, index não autorizado, aggregations/counts e fetch por ID, falhas e contexto ausente; producer/ingest/consumer separados, credenciais e autorização reais.
- **Decisão pendente:** demanda, backend e dono do adapter; nenhuma seleção feita.


### P5-M09 — origem M09

- **ID:** `P5-M09` (original `M09`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 259; capacidades P5-07, P5-14, P5-17, P5-22.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M09 — Compatibilidade opcional sem imports privados (P5-07/14/17/22)

- **Problema demonstrado/evidência:** seam síncrona/assíncrona depende de base Nest; peers e engine declarados não validam Node 26. Testes “import failure” OTel não simulam ausência; P5 não testa artefato instalado. Não há require privado de cache a corrigir neste SHA. Fontes: [C-cache:48–68](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cache/tenant-cache.interceptor.ts#L1-L117), [T-otel:205–226](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenancy-telemetry.service.spec.ts#L1-L228), [C-package:19–45,94–117](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L1-L161), [T-peer:140–157](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/compat/fixture/src/smoke.ts#L1-L240).
- **Impacto:** claims de compatibilidade excessivos ou import da integração opcional quebrando o pacote principal/consumer TS; risco ainda a medir por P6.
- **Alternativas:** uma combinação atual efetivamente testada; matriz de pares suportados; subpath opcional atual; pacotes independentes só se houver custo comprovado no subpath.
- **Recomendação preliminar:** preservar public imports/subpath e testar artefato com peers presentes/ausentes em Node obrigatório; não copiar deep require nem introduzir version check cache sem necessidade demonstrada. O metadata version check de Nest routes é assunto de P1, não shim de cache.
- **Tradeoffs:** matriz ampla aumenta manutenção; pacote separado pode ser excesso; reduzir ranges perde compatibilidade declarada mas melhora honestidade de suporte.
- **Teste/aceite:** tarball com exports/d.ts e consumer strict sem skip de erro, sync v2 e async v3, DI, ausência física de cache/emitter/OTel conforme suporte declarado; registrar versões exatas e engines incompatíveis sem mascarar.
- **Decisão pendente:** pares suportados e formato de distribuição, mediante evidências de P6 e testes Node 26.


### P5-M10 — origem M10

- **ID:** `P5-M10` (original `M10`).
- **Rastreio:** [05-resources-observability](research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md), linha 269; capacidades P5-20.
- **Riscos relacionados:** S08/S09/S11.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

#### M10 — Métricas de pool: ausência documentada, não adição automática (P5-20)

- **Problema/evidência:** nenhum gauge/histogram/hook de pool em P5; só dois counters de contexto. Não existe, nesta pesquisa, evidência de saturation, timeout ou overhead que justifique nova instrumentação. Fonte: [C-otel:1–169](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/telemetry/tenancy-telemetry.service.ts#L1-L169).
- **Impacto:** não é possível responder saúde/custo do pool com essas métricas; tampouco é legítimo prometer que elas existem.
- **Alternativas:** métricas nativas do driver/infra do consumidor; callback opt-in; adapter posterior; não implementar.
- **Recomendação preliminar:** **deferir** e registrar o gap. Só reavaliar com driver/pool suportado, requisito operacional e medição reproduzível; nunca instalar pacote/instrumentação compulsória no core por paridade presumida.
- **Tradeoffs:** menos visibilidade inicial, porém menor acoplamento e duplicação com telemetria já instalada.
- **Teste/aceite se futuramente justificado:** backend real, pool pequeno, aquisição/liberação/erro/cancelamento, volume/cardinalidade e overhead medidos; sem labels tenant por padrão.
- **Decisão pendente:** se existe necessidade real; nenhuma arquitetura de pool/driver definida aqui.


### P6-M6-01 — origem M6-01

- **ID:** `P6-M6-01` (original `M6-01`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 192; capacidades P6-08.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-01 — Opcionalidade completa nos tipos (P6-08).** **Problema:** peer marcado optional torna-se necessário para typecheck de root/testing. **Evidência:** TS2307 no consumer publicado sem opcionais e import público de Span/Attributes. **Impacto:** consumer rigoroso falha sem usar telemetria. **Alternativas:** tornar OTel obrigatório; mover integração/tipos para subpath; definir contrato público estrutural independente e adaptador opcional. **Recomendação:** avaliar subpath/contrato independente, sem decidir arquitetura aqui. **Tradeoffs:** mais entrypoint versus simplicidade da raiz; tornar obrigatório aumenta dependências. **Teste/aceite:** fresh install sem todos os opcionais, `skipLibCheck=false`, CJS/ESM/types; testes com integração instalada separados. **Decisão: pendente.** Fonte: [probe](evidence/P6-published-consumer.log), [matriz P6-08 acima](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md#matriz-completa-de-capacidades-atômicas-p6).


### P6-M6-02 — origem M6-02

- **ID:** `P6-M6-02` (original `M6-02`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 194; capacidades P6-20, P6-21, P6-22.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-02 — Artifact candidato nos gates ecosystem (P6-20/21/22).** **Problema:** green de published-only0.16.1 não testa0.16.3 corrente. **Evidência:** locks/manifests/runners fixam0.16.1; CI não chama local-artifact. **Impacto:** regressão de integração do candidato pode escapar apesar de source/consumer green. **Alternativas:** atualizar baseline histórica a cada release; mantê-la mais gate candidato; reapontar tudo para workspace source (perde teste de pacote). **Recomendação:** avaliar baseline histórica explícita + artifact candidato exato, sem tornar fixtures produto alvo obrigatórias. **Tradeoffs:** custo/tempo e manutenção de duas linhas versus proveniência clara. **Teste/aceite:** único tgz/digest fornecido ao consumer e aos E2E atuais; deliberada incompatibilidade de candidato deve falhar; grafo não-candidato sem drift. **Decisão: pendente.** Fontes: [CI R](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/ci.yml#L193-L251), [local-artifact R](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-ecosystem-e2e.js#L369-L435).


### P6-M6-03 — origem M6-03

- **ID:** `P6-M6-03` (original `M6-03`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 196; capacidades P6-23, P6-25.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-03 — Recusa de DB não descartável e oracle segregado (P6-23/25).** **Problema:** defaults/overrides podem executar DROP/CASCADE em DB existente, e contagem por role RLS pode mascarar mutação. **Evidência:** runner legacy preserva URLs; ambos aceitam skip Docker; SQL destrutivo e legacy count fora de tx versus modern owner-count. **Impacto:** risco operacional grave e falso negativo de teste. **Alternativas:** exigir credenciais/DB recém-criados; deixar override com confirmação e marcador de disposable; usar unique Compose isolado com credenciais novas. **Recomendação:** avaliar recusa por default de alvo externo ambíguo e oracle independente somente no fixture descartável. **Tradeoffs:** setup menos conveniente versus proteção dos dados e observação confiável. **Teste/aceite:** alvo sem identidade descartável é recusado antes de conectar; dois runs não compartilham DB; cleanup só remove recursos próprios; escrita indevida é observável pelo oracle. **Decisão: pendente.** Fontes: [SQL/runners](evidence/P6-shared-context-read.log), [modern E2E R:66–76](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/ecosystem/modern-fixture/test/ecosystem.e2e-spec.ts#L66-L76).


### P6-M6-04 — origem M6-04

- **ID:** `P6-M6-04` (original `M6-04`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 198; capacidades P6-09, P6-12.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-04 — Compatibilidade contratada versus experimental (P6-09/12).** **Problema:** ranges amplos e sucesso após engine override podem ser confundidos com suporte integral. **Evidência:** strict ci26 rejeita; quatro tuples fixas passaram sem DB; remote lanes só22/24. **Impacto:** consumers recebem promessa não sustentada, especialmente runtime26 obrigatório no alvo. **Alternativas:** faixas estreitas; matriz representantes mínimos/current; suporte experimental separado. **Recomendação:** declarar apenas combinações validadas do futuro Drizzle/Nest/runtime, com instalação normal26 como gate. **Tradeoffs:** custo de matriz versus alcance/clareza do contrato. **Teste/aceite:** instalar tarball no Node26 requerido sem override; evidência separada de unit/DB/consumer para cada tuple anunciada. **Decisão: pendente.** Fontes: [engine](evidence/P6-ci-engine-strict.log), [compat](evidence/P6-peer-compat.log), [requisitos locais](../../AGENTS.md#stack-e-requisitos-invariantes).


### P6-M6-05 — origem M6-05

- **ID:** `P6-M6-05` (original `M6-05`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 200; capacidades P6-26, P6-27, P6-30.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-05 — Triagem supply chain contínua (P6-26/27/30).** **Problema:** locks com integridade correta continuam contendo vulnerabilidades e actions são tags mutáveis. **Evidência:** audits30/39/31, críticos proxy-addr/handlebars nas fixtures, nenhum gate audit explícito em CI. **Impacto:** tooling/fixtures e aplicações consumidoras possuem riscos distintos; green de release não identifica esse desvio. **Alternativas:** bloquear tudo por contagem; triagem por severidade/reachability/dev-runtime; exceções revisadas com TTL. **Recomendação:** avaliar política proporcional, pinning imutável de actions e verificações de provenance/artefato; não executar atualização automática irrestrita nem aceitar downgrade de audit sem revisão. **Tradeoffs:** manutenção/falsos positivos versus rastreabilidade e menor risco. **Teste/aceite:** advisory relevante produz gate/triagem rastreável; execuções não aplicam `audit fix`; pacote consumido e tooling são reportados separadamente; exceções expiram. **Decisão: pendente.** Fontes: [audits completos](evidence/P6-lock-analysis.json), [CI R](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/ci.yml), [proveniência parcial](evidence/P6-public-provenance-details.log).


### P6-M6-06 — origem M6-06

- **ID:** `P6-M6-06` (original `M6-06`).
- **Rastreio:** [06-quality-distribution](research_notes/Auditoria%20crítica%20da%20referência/06-quality-distribution.md), linha 202; capacidades P6-01, P6-05, P6-06, P6-11, P6-28, P6-29.
- **Riscos relacionados:** S10/S11/S12/S13.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**M6-06 — Portar estratégia de distribuição, não Prisma (P6-01/05/06/11/28/29).** **Problema:** copiar barrel/tipos/CLI/schema ou pacote inteiro traz acoplamentos e atribuições que não pertencem ao alvo. **Evidência:** import runtime Prisma na raiz, retorno d.ts InternalArgs, CLI orientada schema.prisma, exemplos e JSON benchmark no tarball, MIT exigindo aviso. **Impacto:** violação de requisito Drizzle-only, API menos segura/estável e distribuição supérflua. **Alternativas:** reimplementação independente dos comportamentos; adaptação seletiva com atribuições; dependência direta da referência (incompatível com invariantes). **Recomendação:** reaproveitar critérios de aceite e padrões de consumer/bin/provenance; avaliar superfície Drizzle própria e atribuir qualquer conteúdo substancial reutilizado. **Tradeoffs:** esforço de desenho/teste próprio versus menor acoplamento e contrato idiomático. **Teste/aceite:** pacote externo instalado com Drizzle, sem Prisma no grafo runtime/público/CLI; JS/d.ts/exports/bin coerentes; LICENSE/atribuições e conteúdo pack revisados. **Decisão: pendente.** Fontes: [barrel R:41–49](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/index.ts#L41-L49), [artefato](evidence/P6-distribution-comparison.json), [LICENSE R](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/LICENSE), [regras locais](../../AGENTS.md).


### P7-P7-M01 — origem P7-M01

- **ID:** `P7-P7-M01` (original `P7-M01`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 166; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M01 — Proveniência e semântica coerentes por release.**
- **Problema:** consumidor pode misturar source0.16.3, API0.16.2 e lane antiga; correção assíncrona não aparece no site.
- **Evidência:** P7-D01/D08; [CHANGELOG:13–33,39–43](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/CHANGELOG.md); [API provenance](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/.generated.json).
- **Impacto:** inferência incorreta sobre rejeições assíncronas e versões efetivamente testadas.
- **Alternativas:** manter documentação congelada e destacar versão; promover site/API junto a cada release; manter versões navegáveis com links cruzados.
- **Recomendação/tradeoffs:** exigir manifest pacote/source/site e aviso de diferença, sem reescrever história de releases; sincronizar custa manutenção, congelar exige sinalização inequívoca.
- **Aceite proposto:** cada claim de compatibilidade/fix identifica versão e teste executado; delta0.16.2→0.16.3 é visível sem inferência de main.
- **Decisão pendente:** política editorial/release do projeto; não definida nesta Etapa 1.


### P7-P7-M02 — origem P7-M02

- **ID:** `P7-P7-M02` (original `P7-M02`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 175; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M02 — Contrato documental de confiança para HTTP e workers.**
- **Problema:** JSDoc gerado ainda sugere Guard prévio e frase sobre expiry não corresponde ao comportamento; demo pode ser confundido com auth de produção.
- **Evidência:** P7-D02/D03; [auth:17–21](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/auth.ts); [extractors:49–55](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/extractors.md); [RPC:178–180](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/microservice.md).
- **Impacto:** efeito tenant-scoped pode usar identidade apenas alegada antes da autorização correta.
- **Alternativas:** verificar token externo em middleware; consumir principal já verificado; claim decoder apenas com aviso e checks de membership; em transportes, autorização antes do handler de efeitos.
- **Recomendação/tradeoffs:** documentação deve separar identificação, formato, autenticidade e membership e mostrar ordem executável; não incorporar um IdP obrigatório ao núcleo. Check temporal sem crypto deve ser chamado de filtro de formato/tempo, não autenticação.
- **Aceite proposto:** teste de credencial inválida, principal A/tenant B, claim com assinatura falsa, evento/hook anterior ao Guard, e mensagem sem autorização, sem copiar segredos do demo.
- **Decisão pendente:** mecanismo de composição seguro a avaliar pelos owners; nenhuma API nova selecionada.


### P7-P7-M03 — origem P7-M03

- **ID:** `P7-P7-M03` (original `P7-M03`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 184; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M03 — Limites ORM e cliente base que não induzam falsa proteção.**
- **Problema:** snippet declara base público enquanto texto exige privado; proteção automática da referência limita-se a model hooks e não cobre raw/ITX por magia.
- **Evidência:** P7-D04; [extension:147–214](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts); [transaction:62–79](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/tenancy-transaction.ts); [installation:136–139,195–220](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/installation.md).
- **Impacto:** consumidor pode executar query fora da transação/configuração prometida ou chamar caminho sem fail-closed.
- **Alternativas:** wrapper transparente se demonstrável; transação explícita; client de infraestrutura encapsulado; ferramentas de diagnóstico de caminhos não protegidos.
- **Recomendação/tradeoffs:** começar a avaliação Drizzle por garantias observáveis e APIs documentadas, sem herdar nomes/internals Prisma; não decidir transparência sem prova. Encapsulamento reduz escapes acidentais, mas não transforma RLS em autorização.
- **Aceite proposto:** mapa por operação (model/raw/prepared/relation/nested/transaction), set_config bound na mesma conexão, role efetiva e testes de falha/rollback, mais exemplo sem base injetado em controllers.
- **Decisão pendente:** arquitetura/API Drizzle é Etapa 2 e permanece aberta.


### P7-P7-M04 — origem P7-M04

- **ID:** `P7-P7-M04` (original `P7-M04`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 193; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M04 — Dois gates documentais e um gate de banco/artefato, sem confundi-los.**
- **Problema:** corpus strict congelado e HTTP stub podem ser promovidos indevidamente a cobertura de toda documentação e RLS.
- **Evidência:** P7-D05/D09; [runner:26–92](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-docs.js); [verify:77–134](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/verify.ts); [quick README:87–89](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/README.md).
- **Impacto:** regressão de snippet remoto, ausência de fixture ou role errada pode ficar invisível atrás de “docs passaram”.
- **Alternativas:** fixtures versionadas somente; extração automática do site/source fixado; quickstart executável único; lanes separadas de tipos, HTTP e PostgreSQL/consumer.
- **Recomendação/tradeoffs:** declarar corpus e lane em cada resultado; usar fontes executáveis compartilhadas quando viável e testes de consumidor separados. Extrair todo bloco exige identificar snippets conceituais/históricos, não tentar compilá-los cegamente.
- **Aceite proposto:** relatórios diferenciam links locais/remotos, compile, HTTP em processo, PG real e artefato instalado; A e B têm registros esperados explícitos; todo PASS possui comando/ambiente/exit code.
- **Decisão pendente:** extensão da automação e gates, sem executar install ou testes no snapshot.


### P7-P7-M05 — origem P7-M05

- **ID:** `P7-P7-M05` (original `P7-M05`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 202; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M05 — Testar texto servido a leitores sem JavaScript.**
- **Problema:** CDN interpreta `package@version` como e-mail e muda comandos de instalação no HTML sem JS.
- **Evidência:** P7-D06; [render-check](evidence/documentation/render-check.json); [fonte installation:9–13](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/installation.md).
- **Impacto:** WebFetch, agentes e cópia de texto estático podem perder a versão correta embora Markdown/build estejam corretos.
- **Alternativas:** desabilitar obfuscação só em code/content; marcar regiões no-email; disponibilizar fonte canônica/plaintext; teste pós-deployment que decodifica e também valida saída sem JS.
- **Recomendação/tradeoffs:** preservar comandos literais no HTML/llms e testar fonte→deployment; proteção de e-mail da área editorial não deve reescrever instruções de pacote. Isso é problema de consumo de documentação, não falha RLS.
- **Aceite proposto:** fetch estático contém `@nestarc/tenancy@<versão>` correto; API inline e migration também; não depender de execução de script do CDN.
- **Decisão pendente:** configuração do site/CDN da futura documentação.


### P7-P7-M06 — origem P7-M06

- **ID:** `P7-P7-M06` (original `P7-M06`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 211; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M06 — Exceções e recursos fora do banco auditáveis e não implícitos.**
- **Problema:** transporte de tenant, chaves e shared cache podem parecer autorização; modo ignore não é bloqueio universal de recurso.
- **Evidência:** [RPC:124–180](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/microservice.md); [resources:48,102–109](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/non-http-resources.md); [cache:76,123](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/caching.md); [interceptor:108–136](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts).
- **Impacto:** fallback não scoped ou handler de side effect pode operar sem autorização apesar de isolamento correto no PG.
- **Alternativas:** política throw por fluxo; warn em rollout controlado; recursos retornam null sem acesso; shared namespaces explicitamente públicos; adapters opcionais com suites próprias.
- **Recomendação/tradeoffs:** documentar resultado exato de ausência por caminho e exigir fronteiras de confiança; não transportar default0.x ignore como requisito do novo pacote. Throw pode quebrar consumidores existentes, devendo ser decisão explícita, não feature presumida.
- **Aceite proposto:** dois tenants com mesma chave lógica, nenhum fallback global, produtor e consumidor testados separadamente, nenhum segredo/ID variável em labels.
- **Decisão pendente:** defaults/superfície de integrações Drizzle e observabilidade.


### P7-P7-M07 — origem P7-M07

- **ID:** `P7-P7-M07` (original `P7-M07`).
- **Rastreio:** [07-docs-examples](research_notes/Auditoria%20crítica%20da%20referência/07-docs-examples.md), linha 220; capacidades do grupo P7; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S01/S02/S08/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

**P7-M07 — Evidência de performance reprodutível, sem claims comparativos prematuros.**
- **Problema:** única execução histórica usa árvore dirty e runtime anterior ao mínimo atual; ordem fixa e cenário sequencial não representam todo workload.
- **Evidência:** [bench README:41,58–68](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/benchmarks/README.md); [benchmark:38–48](https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/benchmark.md).
- **Impacto:** números de Prisma/ambiente histórico não predizem overhead Drizzle ou produção atual.
- **Alternativas:** repetir cenários equivalentes com fontes limpas; variar ordem/concurrency com metodologia registrada; microbenchmark ALS separado apenas para hipótese específica; nenhum número até haver medição.
- **Recomendação/tradeoffs:** manter o rigor atual D−C e artifact raw, medir novamente apenas em ambiente descartável autorizado e runtime-alvo. Mais cenários custam tempo; não são autorização para implementar benchmark agora.
- **Aceite proposto:** SHA/dirty/hashes/driver/Node/PG/pool/policies/rows/warmup/raw/percentis retidos, múltiplas execuções e limites explícitos; nenhuma afirmação de “Drizzle mais rápido” por abstração.
- **Decisão pendente:** plano experimental posterior e budget; sem execução nesta pesquisa.


### P8-R1 — origem P8-R1

- **ID:** `P8-R1` (original `P8-R1`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 202; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Docs vivas instalam RC e mostram `withRLS` ausente do estável. [Docs](https://orm.drizzle.team/docs/get-started-postgresql), [C27](evidence/P8-commands.log)
- **Solução recomendada HIPÓTESE / teste de aceite:** Separar por versão artefato, docs e exemplos; cada API usada precisa existir/compilar na versão explicitamente aprovada, sem RC silencioso.
- **Decisão:** Gate 2 pendente: estável/RC; nenhuma escolha
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R2 — origem P8-R2

- **ID:** `P8-R2` (original `P8-R2`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 203; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Falhas `.d.ts` e constraint do adapter com Postgres.js 4, mesmo com peer `>=3`. [C13/C16/C20/C25](evidence/P8-commands.log)
- **Solução recomendada HIPÓTESE / teste de aceite:** Compilação estrita consumidora e inferências devem passar no conjunto escolhido; não contar `skipLibCheck` como correção. Avaliar causas/versões sem acrescentar bancos estranhos ao escopo.
- **Decisão:** Gate 2 pendente: versões / tratamento upstream
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R3 — origem P8-R3

- **ID:** `P8-R3` (original `P8-R3`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 204; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** GUC local e referência não coincidem. [AGENTS](../../AGENTS.md), [constante](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/tenancy.constants.ts#L14)
- **Solução recomendada HIPÓTESE / teste de aceite:** Critério: runtime, DDL, diagnósticos e documentação devem usar a mesma chave escolhida explicitamente e testar ausência/empty/rollback; não escolher agora.
- **Decisão:** Chave contratual pendente
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R4 — origem P8-R4

- **ID:** `P8-R4` (original `P8-R4`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 205; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Metadados de schema/DDL e ALS não comprovam role/conexão/GUC efetivos. [Artefato](evidence/P8-artifact-excerpts.txt), [PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- **Solução recomendada HIPÓTESE / teste de aceite:** Separar claims por camada; aceite só com role real não privilegiada e policies instaladas, A/B/ausência/spoofing e CRUD/raw reais.
- **Decisão:** Garantias pendentes; sem arquitetura desenhada
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R5 — origem P8-R5

- **ID:** `P8-R5` (original `P8-R5`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 206; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Transações pertencem ao client; `QueryPromise` apenas adia execução. [pg](https://node-postgres.com/features/transactions), [QueryPromise](evidence/P8-artifact-excerpts.txt)
- **Solução recomendada HIPÓTESE / teste de aceite:** Enumerar caminhos protegidos; aceite exige evidência de conexão para builders, prepared, relações e raw, inclusive acesso root/driver que possa escapar. Não prometer interceptação universal.
- **Decisão:** API/escopo pendentes
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R6 — origem P8-R6

- **ID:** `P8-R6` (original `P8-R6`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 207; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Owners/BYPASSRLS, constraints e TRUNCATE escapam de partes do modelo. [DDL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- **Solução recomendada HIPÓTESE / teste de aceite:** Aceite exige inspeção de privilégios reais, owner/FORCE quando aplicável e limites explícitos; não inferir isolamento de um `pgRole` declarado.
- **Decisão:** Responsabilidades operacionais pendentes
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R7 — origem P8-R7

- **ID:** `P8-R7` (original `P8-R7`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 208; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Rollback a savepoint cancela GUC estabelecido depois; pool/cancelamento não foram ensaiados. [SET](https://www.postgresql.org/docs/current/sql-set.html), [pooling](https://node-postgres.com/features/pooling)
- **Solução recomendada HIPÓTESE / teste de aceite:** Aceite: nested rollback, falhas, cancelamento e pool reuse concorrente A/B sem vazamento, no driver/pooler efetivamente selecionado.
- **Decisão:** Cobertura de segurança pendente
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R8 — origem P8-R8

- **ID:** `P8-R8` (original `P8-R8`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 209; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Versão npm atual de Nest é 12 e docs descrevem ESM; referência só declara 10/11. [Manifests](evidence/P8-dependency-ledger.json), [migração](https://docs.nestjs.com/migration-guide), [baseline](research_notes/Auditoria%20crítica%20da%20referência/00-baseline.md)
- **Solução recomendada HIPÓTESE / teste de aceite:** Não herdar matriz da referência nem anunciar 10/11/12 por import; suporte só após testes da biblioteca instalada em consumidores reais para cada versão anunciada.
- **Decisão:** Matriz Nest/formato de pacote pendente
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.


### P8-R9 — origem P8-R9

- **ID:** `P8-R9` (original `P8-R9`).
- **Rastreio:** [08-target-stack](research_notes/Auditoria%20crítica%20da%20referência/08-target-stack.md), linha 210; capacidades do grupo P8; IDs individuais não explicitados neste bloco-fonte.
- **Riscos relacionados:** S02/S03/S12/S14.
- **Custo qualitativo não medido:** não estimado no input; dependências e trade-offs transcritos abaixo.
- **Decisão:** pendente; nenhuma aprovação nesta etapa.

- **Problema demonstrado / evidência:** Warnings de depreciação no Kit estável e engine ausente. [C12](evidence/P8-commands.log), [manifesto](https://registry.npmjs.org/drizzle-kit/0.31.11)
- **Solução recomendada HIPÓTESE / teste de aceite:** Registrar warnings e revalidar tooling nos comandos realmente necessários; ausência de engine não vira incompatibilidade e warning não vira CVE inventada.
- **Decisão:** Avaliação de tooling pendente
- **Impacto, alternativas e trade-offs/dependências:** campos não individualizados nesta nota; lacuna literal, nenhuma alternativa nova inferida.
