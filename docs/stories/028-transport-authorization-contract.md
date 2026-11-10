---
story_id: "028"
depends_on: ["009"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["fail-closed-dispatch", "reauthorization-matrix", "strict-type-admission"]
---

# 028 — Contrato de autorização para adapters de transporte

## Status

Done

**InReview → Done — 09/11/2026, QA independente:** reexecutei `npm run lint`
(exit0), `node scripts/run-tests.mjs` (**1106/1106 PASS**), `npm run build`
(exit0, confirmei `dist/transport/{contracts,dispatch,index}.{js,d.ts}`
emitidos e ausentes de `package.json#exports`, conforme decisão registrada).
Conferi manualmente que `deliverWithAuthorization` nunca chama `handle` sem
`extractContext` bem-sucedido e `authorize()` não-nulo (AC2), e que reusa
exatamente `TenantAuthorizer.authorize()` existente sem API nova (AC3).
Mutation test real: tornei `extractContext`/`injectContext` obrigatórios em
`contracts.ts` e recompilei — `consumerOnly`, `producerOnly` e `neither` em
`transport-contract.types.ts` passaram a falhar com TS2741/TS2739 exatamente
como esperado, provando que os testes de tipo dependem de fato da
opcionalidade do contrato, não de coincidência. Contrato restaurado e
recompilado limpo (`unexpected=0`) em seguida. Nenhum finding aberto.
**Verdict: PASS.** Typecheck sob G3
EXACT_FOUR_WAIVER é risco aceito, não concern. Sem commit/push/PR.

InReview

**InProgress → InReview — 09/11/2026, coordenador/@dev:** AC1–6 implementados
e verificados nesta sessão. `TenantTransportAdapter` com ambos os métodos
opcionais (`src/transport/contracts.ts`); `deliverWithAuthorization` +
`TenantTransportError` (`src/transport/dispatch.ts`) reusando
`TenantAuthorizer.authorize()` existente, sem API nova. Suite completa
`node scripts/run-tests.mjs`: **1106/1106 PASS** (9 novos unitários em
`transport-dispatch.test.ts`, incluindo reautorização por entrega com
principal revogado entre extração e entrega). Tipos: `transport-contract.types.ts`
cobre adapter só-extractor, só-injector, ambos, nenhum, e três negativos
(`@ts-expect-error`: chamada não guardada de método opcional, envelope de
tipo errado, propriedade desconhecida no adapter). `npm run build` emite
`dist/transport/{contracts,dispatch,index}.{js,d.ts}` sem erro; módulo
**não** está em `package.json#exports` (nenhum adapter real o consome ainda
— decisão deliberada, não pendência). `npm run lint`/`typecheck` idem ao
waiver conhecido (G3 EXACT_FOUR_WAIVER, ADR0010). Sem commit/push/PR. QA
independente pendente.

**Draft → Ready → InProgress — 09/11/2026, coordenador:** GO do usuário
("implemente, se não tiver impedimento") equivale a validação PO sem
impedimento real (dependência 009 Done, escopo fechado, sem adapter real
no caminho crítico).

**Draft — 09/11/2026, coordenador:** story aberta sob GO do usuário no
[ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md),
decisão 1 (P4-M7). Nenhuma implementação executada nesta preparação.

## Story / Executor Assignment

Como mantenedor, quero um contrato público mínimo e uma função de despacho
central que reautorize via `TenantAuthorizer` existente antes de qualquer
entrega de mensagem por transporte assíncrono, para que nenhum adapter futuro
(Kafka/Bull/gRPC) possa esquecer a reautorização nem processar com
autorização revogada. Executor `@dev`; QA de segurança independente.

**Isto não implementa nenhum adapter de transporte real.** Define só o
contrato `TenantTransportAdapter` e a função `deliverWithAuthorization` que
todo futuro adapter deve atravessar — adapters concretos (Kafka, Bull, gRPC)
exigem demanda e story própria, conforme X03 em
`docs/planning/scope-and-sequencing.md`.

## Contexto e fontes

- [ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md),
  Decisão 1 e seção "Padrão geral para futuras integrações": interface
  segregada/opcional por adapter (`extractContext`/`injectContext`), guarda
  de segurança centralizada fora do adapter, reuso do `TenantAuthorizer`
  existente — sem API de autorização nova.
- `packages/tenancy/src/contracts.ts:1-12` — `TenantAccessRequest`,
  `TenantResolution`, `TenantAuthorizer.authorize()` já públicos e estáveis
  (Done desde a 009); este contrato é reusado, não substituído.
- [docs/stories/011-tenant-sql-executor.md](011-tenant-sql-executor.md) —
  precedente do padrão "guard único no núcleo" (`TenantScope.execute`), que
  este contrato replica para transporte em vez de SQL.
- [docs/security.md](../security.md), "Isolamento além do banco": contexto em
  filas/RPC exige fronteira de confiança própria; RLS não protege esses
  meios — por isso a reautorização é obrigatória e centralizada, não
  delegada ao adapter.
- [docs/research/05-recommended-improvements.md#p4-m7](../research/05-recommended-improvements.md),
  linhas 672–686: recomendação de deferir mecanismo genérico de
  exactly-once/idempotência; esta story não implementa isso, só o contrato
  de reautorização.

## Acceptance Criteria

1. **Interface segregada e opcional.** `TenantTransportAdapter<TEnvelope>`
   com `extractContext?` e `injectContext?` ambos opcionais; nenhum adapter é
   obrigado a implementar o que sua direção de uso não precisa. Tipos
   públicos exportados de um módulo próprio (não `src/contracts.ts` direto,
   para não acoplar transporte ao núcleo de contratos SQL/contexto).
2. **Guard único, fail closed.** `deliverWithAuthorization(adapter,
   authorizer, envelope, handle)`: sem `extractContext` ou contexto ausente
   → falha closed, nunca chama `handle`. `authorizer.authorize()` retornando
   `null` → falha closed, nunca chama `handle`. Nenhum adapter concreto pode
   contornar esta função para chamar `handle` diretamente — ela é o único
   ponto de entrada documentado/testado para entrega.
3. **Reuso real do `TenantAuthorizer`.** Nenhuma API de autorização nova;
   `deliverWithAuthorization` chama exatamente o `authorize(access):
   Promise<TenantResolution | null>` existente. Testes provam que uma
   autorização revogada entre a extração do contexto e a entrega é
   detectada (reautorização por entrega, não cache da primeira autorização).
4. **Erros tipados e sem vazamento.** `TenantTransportError` com códigos
   próprios (`TENANT_TRANSPORT_CONTEXT_MISSING`,
   `TENANT_TRANSPORT_UNAUTHORIZED`) seguindo o padrão de `src/errors.ts`;
   envelope/payload da mensagem não vaza em mensagens de erro.
5. **Tipos estritos e limpos.** `strict`/`skipLibCheck:false` preservados;
   sem `any`/cast para contornar a opcionalidade dos métodos do adapter.
   Testes de tipos cobrindo adapter só-extractor, só-injector e ambos.
6. **Zero regressão.** Novo módulo não altera `contracts.ts`, `errors.ts`
   existente (só adiciona), exports do núcleo SQL/HTTP/CLI ou qualquer
   contrato já Done.

## Tasks / Subtasks

- [x] Conferir ADR0018 e fechar pré-requisito documental de Ready.
- [x] Implementar `TenantTransportAdapter` e módulo de tipos (AC1, AC5).
- [x] Implementar `deliverWithAuthorization` e `TenantTransportError` (AC2–4).
- [x] Testes: ausência de contexto, autorização revogada entre extração e
  entrega, adapter parcial (só extractor/só injector), regressão de
  contratos existentes (AC2–6).
- [x] Registrar evidência, atualizar File List, enviar a QA.

## Fora de escopo

Qualquer adapter real de transporte (Kafka/Bull/gRPC), mecanismo genérico de
retry/idempotência/exactly-once, namespace automático de idempotency key.

## File List

Criados nesta implementação:
- `packages/tenancy/src/transport/contracts.ts` — `TenantTransportAdapter`.
- `packages/tenancy/src/transport/dispatch.ts` — `deliverWithAuthorization`, `TenantTransportError`.
- `packages/tenancy/src/transport/index.ts` — barrel interno (não exportado em `package.json`).
- `packages/tenancy/tests/transport-dispatch.test.ts` — 9 unitários.
- `packages/tenancy/tests/transport-contract.types.ts` — testes de tipos.

## Dev Agent Record

@dev / coordenador na mesma sessão do GO. Decisão de escopo: módulo não foi
adicionado a `package.json#exports` nesta story — nenhum adapter real
(Kafka/Bull/gRPC) existe para consumi-lo publicamente ainda, e X03 permanece
"demanda e aceite" story a story. Adicionar um subpath público exige sua
própria validação de build/consumer (como feito na 009/014) e cabe à story
do primeiro adapter real, não a este contrato isolado.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-09 | 1.0.0 | Criação Draft sob GO do usuário no ADR0018 (decisão 1). | @sm |
| 2026-11-09 | 1.1.0 | Draft → Ready → InProgress → InReview; contrato e dispatcher implementados e testados (unitários + tipos). | @dev |
| 2026-11-09 | 1.2.0 | QA Gate PASS — Status: InReview → Done; AC1–6 reverificados, mutation test do contrato confirma dependência real dos negativos de tipo. | @qa |
