# 014 — Readiness do CLI e oracles privados

**AUTHOR_PENDING_QA** — `local-candidate-cli-readiness-oracles-fix`.

- **A:** K-CANCEL executa o bin instalado real contra endpoint TCP loopback inerte
  exclusivo, com URI/password dummy privados. SIGINT só após StartupMessage pg3
  completo/canônico, bounded1024 bytes, validado pelo helper real. Sem auth/SQL,
  wrapper/preload, sleep ou setImmediate como witness. Gate vincula um PID/uma
  entrega e é invalidado por exit/abort/deadline. `afterReadiness` e kind explícitos
  são obrigatórios no validator, junto com native5/signal:null/cancelled/CANCELLED.
  Listener/sockets são fechados e aguardados, erros primário/cleanup preservados.
- **B:** doctor baseline/context exigem **inventory-v1/v2+quatro checks de catálogo**,
  exatamente5; inventory continua1. Scopes/uniqueness preservados.
- **C:** K-DRIFT usa o profile fechado `force-off`, com mismatch de cleanup apenas
  para configured+force-off+`RLS_CATALOG_MISMATCH`. Continua exit1/findings/
  CATALOG_DRIFT; unsupported/exit4 não é sucesso. Core doctor/Harness010 intactos.

Cinco grupos de contraprovas usam parser/witness/gate reais e validator independente:
framing fragmentado/invalid/overflow, loopback/onePID, multiple/no-signal,
no-late delivery e witnesses/checks/unsupported inválidos. **NOT_RUN**. Frames e
PIDs unitários não são prova de execução nativa. O witness comprova progresso até
startup/handlers do bin, não autenticação/SQL/RLS nem defesa contra host local hostil.

Os três baselines foram reconstruídos com SHA exato por inversão textual. READY,
pool drain,23+11/códigos/flags, G3/G5 four e signalsafety preservados. Só três sources
autorizados e estes reports foram escritos. Hashes/deltas e fontes independentes:
[JSON](014-cli-readiness-oracles-fix.json).

**Compiler/gates/testes/build/pack/install/runtime/DB/TCP e imports Node de produto:
NOT_RUN nesta autoria.**983/64/lint0/build58 e worker IPC são resultados anteriores
da QA98e5, não validação deste delta ou candidato PASS.

Execuções: S1 QA/baselines/contratos; A1 lote integrado; A1a falha própria de patch
(ordem de hunks, rejeitado sem delta parcial); S2 inversão/hash/serialização/readback.
Sem rerun de produto/subagentes. Recursos próprios adquiridos0; resíduos próprios0.

Docs MCP Node26 net/signals/child_process/fs e pg8.23.1/pg-pool3.14.0 reutilizadas;
startup conferido no client pg e serializer pg-protocol1.16.1 instalados, sem imports.
Próximo responsável: principal+QA independente, rodada integrada consumer/exemplo
até cancelamento tratado, oracles finais e cleanup. Sem autoaprovação ou remotos.

Memória consultada: sim —98e5/98f2/19072/2cca/ADR0010/M4/6125.
