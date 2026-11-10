---
story_id: "027"
depends_on: ["002"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["ownership-negative-tests", "sigint-sigterm-cleanup", "no-external-endpoint"]
---

# 027 — Harness Redis descartável e privado

## Status

Done

**InReview → Done — 09/11/2026, QA independente:** reexecutei gates e lane
real nesta sessão (não apenas reaproveitei o relato do autor): `npm run lint`
exit0, `node scripts/run-tests.mjs` **1106/1106 PASS**, `npm run build` exit0,
`npm run test:redis-harness` exit0 real (dois runs sobrepostos, três
negativos, cleanup confirmado). Confirmado por `docker ps`/`docker network ls`
filtrados por label `dev.rls-drizzle.owner-020`: **zero resíduo**. AC1–7
verificados contra o código, não apenas contra a alegação do Dev Agent
Record. Nenhum finding aberto. **Verdict: PASS.** Typecheck sob G3
EXACT_FOUR_WAIVER (ADR0010) é risco aceito, não concern. Sem
commit/push/PR nesta sessão.

InReview

**InProgress → InReview — 09/11/2026, coordenador/@dev:** AC1–7 implementados
e verificados nesta sessão. Suite completa `node scripts/run-tests.mjs`:
1097/1097 PASS (12 novos unitários com Docker fake, zero mutação real). Lane
real `npm run test:redis-harness` (Docker Desktop 29.6.1, imagem
`redis:8.2-alpine`/digest `sha256:fe9daae3…2a81c041`, arm64): **exit 0**, dois
runs sobrepostos (`barrierArrivals:2`), `secondOracleAfterFirstTeardown:true`,
três negativos (setup-failure/SIGINT/SIGTERM) com cleanup e ausência
independente confirmados, zero resíduo. `npm run lint`/`typecheck` exit
conforme waiver conhecido (G3 EXACT_FOUR_WAIVER, ADR0010 — não é regressão).
Self-label do artefato: `"claim":"private-redis-harness-only-test-infra-not-cache-adapter"`.
Sem commit/push/PR. QA independente pendente.

**Draft → Ready → InProgress — 09/11/2026, coordenador:** GO do usuário
("implemente, se não tiver impedimento") equivale a validação PO sem
impedimento real (dependência 002 Done, escopo fechado). Transições
consolidadas numa só sessão sob autorização explícita.

**Draft — 09/11/2026, coordenador:** story aberta sob GO do usuário no
[ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md),
decisão 2 (P4-M8). Nenhuma implementação, Docker, dependência ou gate
executado nesta preparação.

## Story / Executor Assignment

Como mantenedor, quero um harness Redis privado e descartável, operável por
CLI, que crie e destrua apenas seus próprios recursos, para viabilizar testes
futuros de qualquer adapter que use Redis (ex.: BullMQ) sem risco de atingir
uma instância real/compartilhada. Executor `@dev`; QA de segurança
operacional independente do executor.

Este harness **não é** um adapter de cache para a biblioteca — é
infraestrutura de teste only, igual ao harness PostgreSQL da story 004. Não
cria dependência de runtime nova nem API pública.

## Contexto e fontes

- [ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md),
  Decisão 2: reaproveitar o desenho do harness PostgreSQL, adaptado para Redis.
- [docs/stories/004-disposable-postgres-harness.md](004-disposable-postgres-harness.md)
  e [ADR0003](../decisions/0003-independent-verification-wave.md): padrão de
  ownership por run, container/rede novos, digest pinado, sem host mounts,
  porta loopback dinâmica, cleanup por ownership, dois runs sobrepostos com
  oracle independente. Este harness **adapta** esse padrão; não o reinventa.
- [docs/research/05-recommended-improvements.md#p4-m8](../research/05-recommended-improvements.md),
  linhas 689–703: risco original de `FLUSHDB` contra Redis real/compartilhado
  na referência `nestjs-tenancy`, por isso não executado lá.
- [docs/planning/improvement-disposition.tsv](../planning/improvement-disposition.tsv),
  linha 41 (P4-M8): "sem Redis necessário no primeiro artifact" — confirma que
  isto é só infraestrutura de teste, não uma capacidade nova da lib.

## Acceptance Criteria

1. **Tooling privado, compilado, sem deps novas.** Harness em TypeScript sob
   `tests/`, ESM/NodeNext, strict/`skipLibCheck:false`; testes `node:test` e
   Docker CLI já disponíveis. Nada em `src/`, exports, runtime deps ou novo
   workspace. Nenhum driver Redis (`ioredis`/`redis`) como dependência nova —
   se o harness precisar falar com o Redis, via CLI nativa da imagem
   (`redis-cli`) ou subprocess equivalente, mesmo padrão TCP/CLI do harness
   PostgreSQL (não driver JS).
2. **Ownership por run.** Container e rede **novos**, IDs/labels de ownership
   com identificador aleatório forte por run. Imagem Redis fixada por digest
   SHA-256 local observado; sem pull implícito, imagem ausente falha. Sem
   host mounts/volumes persistentes — dados efêmeros no próprio container.
   Porta publicada só em loopback, dinâmica.
3. **Destino não configurável.** Endpoint derivado exclusivamente do
   `inspect` dos recursos criados neste run. Não aceitar URL/env/argv de
   target externo, recurso existente, `.env` ou credencial herdada. Recusar
   qualquer `FLUSHDB`/`FLUSHALL`/comando destrutivo contra endpoint não
   confirmado como criado por este harness.
4. **Lifecycle e cleanup fail closed.** Readiness por comando real
   (`PING`/`SET`+`GET` de canário próprio), não só processo vivo. Deadline
   finito sem override externo. `finally` cobre criação parcial, sucesso,
   erro e SIGINT/SIGTERM. Cleanup revalida ownership e remove só os IDs
   criados por este run — nunca por prefixo/prune/busca ampla. Falha de
   cleanup é exit não zero com resíduo sanitizado reportado.
5. **Oracle independente e dois runs.** Dois runs sobrepostos por
   barreira/evento real (sem sleep como oracle), com containers/redes/
   endpoints exclusivos; confirmar que o teardown de um não afeta o outro.
6. **Regressões e redação.** Unitários com Docker/processo controlado provam
   recusa de ownership/endpoint alheio com zero comandos destrutivos
   executados. Falha de setup e SIGINT/SIGTERM em subprocessos reais
   preservam resultado e cleanup. Sem credenciais/URLs/comandos privados em
   stdout/stderr/relatório.
7. **Integração mínima dos gates.** Único script novo:
   `test:redis-harness` (mesmo padrão de `test:harness` da 004). Unitários
   sem Docker entram em `npm test`; lane Redis é explícita e falha sem
   skip/todo se Docker/imagem ausente. Manifests/lock/exports inalterados
   fora desse script.

## Tasks / Subtasks

- [x] Conferir ADR0018 e fechar pré-requisito documental de Ready.
- [x] Implementar ownership/endpoint estrito e readiness real (AC1–4).
- [x] Implementar dois runs reais e oracle independente (AC5).
- [x] Adicionar unitários negativos e lanes Docker reais de sinais (AC6).
- [x] Integrar script privado e gates (AC7).
- [x] Registrar imagem/exits/cleanup, atualizar File List, enviar a QA.

## Fora de escopo

Qualquer adapter de cache/transporte Redis real (BullMQ, etc.), API pública,
policy RLS/GUC, PgBouncer, benchmark, release/push/PR.

## File List

Criados/alterados nesta implementação:
- `packages/tenancy/tests/support/redis-harness.ts` — harness privado (novo).
- `packages/tenancy/tests/redis-harness.test.ts` — 12 unitários, Docker fake.
- `packages/tenancy/tests/redis-harness.integration.ts` — lane real Docker.
- `packages/tenancy/scripts/run-tests.mjs` — lane `redis-harness` adicionada.
- `packages/tenancy/package.json` — script `test:redis-harness` adicionado.

## Dev Agent Record

@dev / coordenador na mesma sessão do GO. Imagem pinada após pull explícito
(`docker pull redis:8.2-alpine`, não implícito no harness — AC2 respeitado:
o harness falha se a imagem estiver ausente, nunca puxa sozinho) e inspect
local: `Id=sha256:fe9daae3…2a81c041`, `linux/arm64`, único volume `/data`,
`REDIS_VERSION=8.2.11`. Container roda `redis-server --requirepass <random>
--save "" --appendonly no` sobre `--tmpfs /data` (sem volume persistente),
porta publicada só em `127.0.0.1` dinâmica. `redis-cli` é invocado só via
`docker exec` dentro do container (sem driver JS no host/runtime).

Bug corrigido durante a implementação: o Docker fake dos unitários não
limpava `network.Containers` após `container-remove`, causando
`FOREIGN_NETWORK_MEMBER` falso-positivo no cleanup — corrigido mirrando o
mesmo comportamento já usado pelo fake da story 004.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-09 | 1.0.0 | Criação Draft sob GO do usuário no ADR0018 (decisão 2). | @sm |
| 2026-11-09 | 1.1.0 | Draft → Ready → InProgress → InReview; harness implementado e validado (unitários + lane Docker real). | @dev |
| 2026-11-09 | 1.2.0 | QA Gate PASS — Status: InReview → Done; AC1–7 reverificados, gates e lane real reexecutados, zero resíduo confirmado. | @qa |
