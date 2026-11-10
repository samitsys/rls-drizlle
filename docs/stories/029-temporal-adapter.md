---
story_id: "029"
depends_on: ["028"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["real-temporal-sdk-e2e", "strict-type-admission-adr0019"]
---

# 029 — Adapter Temporal (consumer-side) sobre o contrato de transporte

## Status

Done

**Escopo ampliado — 09/11/2026, a pedido do usuário ("1 e 2"):** adicionados
(1) um workflow multi-etapa realista (`multiStepOrderWorkflow`, duas
Activities encadeadas, cada uma reautorizando independentemente pela mesma
`access` original) e (2) cobertura real de `ScheduleClient`. Descoberta no
processo: `TestWorkflowEnvironment.createTimeSkipping()` **não implementa**
`CreateSchedule` (`UNIMPLEMENTED` real do gRPC) — troquei para
`TestWorkflowEnvironment.createLocal()` (servidor completo local, sem
time-skipping, desnecessário aqui pois os triggers são manuais via
`handle.trigger()`). Caso D prova que uma Schedule, cujo `action` embute o
mesmo `TenantAccessRequest` e é **repetido a cada disparo**, ainda reautoriza
de verdade a cada trigger: primeiro disparo autorizado sucede, segundo
(autorização revogada entre os dois) falha fechado com o mesmo
`TenantTransportError`/`ActivityFailure` — exercitando de fato o caminho de
`ScheduleOptionsStartWorkflowAction` que antes só existia como diagnóstico
de tipo nunca executado.

**InReview → Done — 09/11/2026, QA independente:** reexecutei
`npm run lint` (exit0), `npm run build` (exit0, confirmando o fix
target-aware do waiver em `tsconfig.build.json`), `node scripts/run-tests.mjs`
(**1106/1106 PASS**) e `npm run test:temporal` (lane real, exit0, 4 casos:
allow/deny/multi-step/schedule). Log real do Worker Temporal mostra
`TenantTransportError`/`TENANT_TRANSPORT_UNAUTHORIZED` propagado como
`ActivityFailure` nos casos negados (direto e via Schedule), e resultados
corretos nos casos permitidos — SDK real, não mock. Nenhum processo Temporal
residual (`ps aux` filtrado). **Verdict: PASS.** Waiver de tipos (ADR0019,
versão original) é risco aceito, não concern. Sem commit/push/PR.

**Pivô de arquitetura — 10/11/2026, antes do commit:** `origin/main` recebeu
13 commits de outro colaborador que eliminaram a tolerância a waiver do
pipeline real (`compile-checked.mjs`/`type-diagnostics.mjs` passaram a exigir
`admission === 'CLEAN'`, substituindo o waiver Drizzle por patch físico
hash-verificado). Reescrevi a admissão dos 3 TS2344 do Temporal como
**patch físico declaration-only** (`compat/temporal-1.25.0-exact-optional-types.mjs`),
mesmo padrão dos patches Drizzle — ver [ADR0019](../decisions/0019-temporal-sdk-type-admission.md)
(reescrito) para a investigação da causa raiz de cada erro, o teste dedicado
(`scripts/temporal-1.25.0-types-patch.test.mjs`) e os resultados: `lint`,
`typecheck` (CLEAN, 0 diagnósticos), `build`, `pretest`, `test:tooling` (45/45)
e `test:temporal` (lane real, exit0, 4 cenários) todos verdes; `npm test`
2256/2260 (as 4 falhas são `pgbouncer-fixture.test.js`, infraestrutura Docker
pré-existente não relacionada a esta story). ADRs/stories renumerados
0012→0018, 0013→0019, 020→027, 021→028, 022→029 para não colidir com a
numeração já usada por `origin/main`.

**Draft → Ready → InProgress → InReview — 09/11/2026, coordenador:** GO do
usuário ("faça com o temporal") sob o [ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md).
Durante a implementação, surgiram 3 diagnósticos TS2344 novos nos `.d.ts` do
próprio SDK Temporal sob TypeScript7.0.2 — apresentei duas opções ao usuário
(waiver experimental vs. não prosseguir com typecheck estrito); resposta
**"1"** registrada originalmente no [ADR0019](../decisions/0019-temporal-sdk-type-admission.md),
depois substituída pelo patch físico (ver nota do pivô acima).

## Story / Executor Assignment

Como mantenedor, quero um adapter Temporal sobre o contrato
`TenantTransportAdapter`/`deliverWithAuthorization` (story 028), para que
Activities Temporal nunca executem sem reautorização fresca via o
`TenantAuthorizer` existente — inclusive em retries após o Workflow ter
iniciado há muito tempo. Executor `@dev`; QA de segurança independente.

**Isto não implementa Workflows/Activities de produto** — só o adapter
genérico (`TenantActivityEnvelope`, `temporalWorkflowInput`,
`withTenantAuthorization`) e fixtures de teste para prová-lo real.

## Contexto e fontes

- [ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md),
  decisão 1 e "Padrão geral para futuras integrações".
- [ADR0019](../decisions/0019-temporal-sdk-type-admission.md) — instalação,
  correção física de 3 TS2344 upstream (patch declaration-only), escopo e limites.
- [docs/stories/028-transport-authorization-contract.md](028-transport-authorization-contract.md) —
  contrato reusado sem alteração de API.
- [Documentação oficial Temporal TypeScript SDK](https://docs.temporal.io/develop/typescript) —
  Activities, Workflows, Workers, Client, Testing — consultada integralmente
  antes de qualquer código desta story.

## Acceptance Criteria

1. **Envelope e construção canônica.** `TenantActivityEnvelope<TPayload>`
   com `access: TenantAccessRequest` e `payload: TPayload`;
   `temporalWorkflowInput(access, payload)` como único ponto de construção
   usado ao iniciar um Workflow.
2. **Wrapper de Activity fail-closed.** `withTenantAuthorization(authorizer,
   activity)` reusa `deliverWithAuthorization` da story 028 sem duplicar
   lógica de autorização; a Activity de negócio só roda após reautorização
   bem-sucedida desta execução específica — nunca de uma autorização anterior
   cacheada no Workflow.
3. **Prova real, não mockada.** `@temporalio/testing` (`TestWorkflowEnvironment.
   createTimeSkipping()`) sobe o test server oficial; um `Worker` real
   processa um Workflow real ponta a ponta nos dois casos (autorizado/negado).
4. **Zero regressão em 028.** `src/transport/dispatch.ts` e `contracts.ts`
   não foram alterados; `temporal.ts` só consome a API pública já existente.
5. **Instalação e admissão de tipos CLEAN documentadas.** `@temporalio/{client,
   worker,activity,workflow,testing}@1.25.0` exatos, devDependencies apenas
   (sem export público ainda). Os 3 TS2344 upstream foram corrigidos por
   **patch físico declaration-only** hash-verificado
   (`compat/temporal-1.25.0-exact-optional-types.mjs`), não por waiver —
   `admission === 'CLEAN'` real, zero diagnóstico tolerado, integrado a
   `scripts/type-diagnostics.mjs`/`compile-checked.mjs` sem alterar as tuplas
   Drizzle existentes; `checked-tooling.test.mjs` ajustado para copiar
   `@temporalio` fisicamente no fixture (mesmo motivo de `drizzle-orm`/
   `postgres`); teste dedicado
   `scripts/temporal-1.25.0-types-patch.test.mjs` com fixtures pristine reais
   e oráculo independente de bytes/hash.

## Tasks / Subtasks

- [x] Consultar documentação oficial do SDK (Activities/Workflows/Workers/Client/Testing).
- [x] Instalar `@temporalio/*@1.25.0`, confirmar binário nativo local (AC5).
- [x] Implementar `TenantActivityEnvelope`/`temporalWorkflowInput`/`withTenantAuthorization` (AC1–2).
- [x] Fixtures de Workflow/Activity reais e teste e2e com test server oficial (AC3).
- [x] Workflow multi-etapa (duas Activities encadeadas) e cobertura real de
  `ScheduleClient` (escopo ampliado a pedido do usuário).
- [x] Investigar causa raiz dos 3 TS2344 (campos opcionais sem `| undefined`
  vs. constraint `EventMap<T>`/tuple), testar hipóteses empiricamente via
  `tsc --noEmit` antes de patchar (AC5).
- [x] Escrever `compat/temporal-1.25.0-exact-optional-types.mjs` (patch físico
  hash-verificado, 3 pacotes/3 arquivos), integrar em
  `type-diagnostics.mjs`/`compile-checked.mjs` sem alterar tuplas Drizzle
  existentes; ajustar `checked-tooling.test.mjs` (AC5).
- [x] Escrever `scripts/temporal-1.25.0-types-patch.test.mjs` com fixtures
  pristine reais e oráculo independente (AC5).
- [x] Renumerar ADRs/stories (0012→0018, 0013→0019, 020→027, 021→028,
  022→029) para não colidir com `origin/main`.
- [x] Rodar gates completos (lint/typecheck/build/pretest/test:tooling/
  test:temporal/test) + lane real; enviar a QA.

## Fora de escopo

Qualquer outro adapter de transporte (Kafka/Bull/gRPC), export público do
módulo `transport`. (Workflow/Activity multi-etapa e `ScheduleClient` saíram
do fora-de-escopo nesta mesma story, a pedido do usuário — ver nota acima.)

## File List

Criados/alterados nesta implementação:
- `packages/tenancy/src/transport/temporal.ts` — adapter (novo).
- `packages/tenancy/src/transport/index.ts` — exports do adapter.
- `packages/tenancy/src/transport/contracts.ts` / `dispatch.ts` — comentários renumerados (ADR0018).
- `packages/tenancy/tests/support/temporal-fixture-activities.ts` — fixture (novo).
- `packages/tenancy/tests/support/temporal-fixture-workflows.ts` — fixture (novo).
- `packages/tenancy/tests/temporal-transport.integration.ts` — lane real (novo).
- `packages/tenancy/tests/support/redis-harness.ts` — comentário renumerado (ADR0018).
- `packages/tenancy/scripts/run-tests.mjs` — lane `temporal` adicionada.
- `packages/tenancy/compat/temporal-1.25.0-exact-optional-types.mjs` — patch físico declaration-only (novo).
- `packages/tenancy/scripts/temporal-1.25.0-types-patch.test.mjs` — teste dedicado do patch (novo).
- `packages/tenancy/tests/fixtures/temporal-1.25.0/*.d.ts.txt` — fixtures pristine reais commitadas (novo).
- `packages/tenancy/scripts/type-diagnostics.mjs` — `inspectTemporal`/`recipeTemporal` integrados; verificação CLEAN em `assertGraph`.
- `packages/tenancy/scripts/compile-checked.mjs` — sem mudança direta (consome `identity.temporalPatch` via `type-diagnostics.mjs`).
- `packages/tenancy/scripts/checked-tooling.test.mjs` — fixture passa a copiar `@temporalio` fisicamente (patch target, não symlink).
- `packages/tenancy/package.json` — devDependencies Temporal + scripts `test:temporal`/`test:tooling` (novo test incluído).
- `package-lock.json` (raiz) — lockfile atualizado.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-09 | 1.0.0 | Criação sob GO do usuário; ADR0019 registra waiver de 3 TS2344. | @sm |
| 2026-11-09 | 1.1.0 | Draft → Ready → InProgress → InReview; adapter implementado, waiver generalizado, regressão de build corrigida, lane real verde. | @dev |
| 2026-11-09 | 1.2.0 | Escopo ampliado (usuário "1 e 2"): workflow multi-etapa + ScheduleClient real via `createLocal()`. | @dev |
| 2026-11-09 | 1.3.0 | QA Gate PASS — Status: InReview → Done. | @qa |
| 2026-11-10 | 2.0.0 | Pivô: waiver substituído por patch físico declaration-only (`compat/temporal-1.25.0-exact-optional-types.mjs`) para reconciliar com `origin/main` (tolerância a waiver eliminada no pipeline real). ADRs/stories renumerados para não colidir com a numeração já usada. `admission === 'CLEAN'` verificado em lint/typecheck/build/pretest/test:tooling/test:temporal/test. | @dev |
