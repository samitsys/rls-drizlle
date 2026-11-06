# 014 — Drain do pool e close idempotente

**AUTHOR_PENDING_QA** — `local-candidate-worker-pool-drain-fix`, F014-WR-01.

- `ownPool` usa o helper privado real `createWorkerPoolClose`, injetado no worker
  via `.toString`. Connect/remove/error são acompanhados desde a criação; não
  existe latch resolvida por gerações anteriores. Após `end`, o close espera o set
  atual esvaziar; somente remove de client conhecido pode liberar a espera.
- Close retorna uma única Promise cacheada **incluindo rejeição**, antes de chamar
  `end`. Chamadas simultâneas/posteriores não chamam `end` novamente nem convertem
  erro em sucesso. Assertions total/waiting/tracked/errors0 preservadas;
  `pools.delete(resource)` somente após todas passarem. Falha mantém o resource e
  `closeAll` recebe a mesma rejeição. Sem CLOSED fake ou erro engolido.
- Quatro regressões chamam o **mesmo helper** com port pg/EventEmitter determinístico:
  geração A vazia→B reconectado/late remove/outsider, client0, Promise/end único,
  rejeição opaca e assertions/counter-repair/post-close retry. **NOT_RUN**.
  Sem sleeps, timers, polling, shadow worker ou nova abstração genérica.

Os dois baselines foram recuperados por inversão textual com SHA exato. READY,
async sender, primário/cleanup, guard/protocolo,23+11/códigos/flags, Pool options,
cenários SQL e corpo de `closeAll` preservados. Validator deb80031 e todos os
demais arquivos fora da allowlist intactos. Hashes before/after e edits reversíveis:
[JSON](014-worker-pool-drain-fix.json).

Gates/compiler/testes/lint/typecheck/build/pack/install/DB/worker e imports Node de
produto: **NOT_RUN nesta autoria**. Sete CASE_END/zero CASE_FAIL e o erro de drain
pertencem ao diagnóstico2cca;979/60/lint0/build58 pertencem à QA19072. Nenhum desses
resultados foi reapresentado como validação do delta ou RLS/candidato PASS.

Execuções: S1 leitura da causa/baselines; A1 patch integrado+contraprovas; S2
inversão/hash/evidência/serialização/readback. Sem falha de coleta ou repetição de
produto. Recursos próprios adquiridos0; resíduos próprios0; sem cleanup global.

Docs MCP pg8.23.1/pg-pool3.14.0 (`pool.end`/eventos/counters) e Node26
EventEmitter/fs/IPC/test já consultadas foram reutilizadas. Não se presume que
`end` resolvido signifique que todo evento remove já ocorreu.
Próximo responsável: principal+QA independente, regressões/gates e worker real
até PROBES_DONE/CLOSED e consumer/exemplo. Sem autoaprovação ou operação remota.

Memória consultada: sim —2cca/19072/aab2/c1d7/ADR0010/M4/6125.
