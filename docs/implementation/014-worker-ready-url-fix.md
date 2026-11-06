# 014 — READY URL e rejeição assíncrona do sender

**AUTHOR_PENDING_QA** — `local-candidate-worker-ready-url-fix`, F014-NC-01.

- Produtor real agora usa `canonicalWorkerReadyUrl(app.url)`: helper privado
  autocontido, injetado via `.toString`, que serializa com `new URL(raw).href`.
  Aceita somente HTTP127.0.0.1, porta válida e raiz; rejeita aliases, hosts externos,
  paths, userinfo/query/hash e whitespace. O **guard original continua intacto**,
  exigindo a barra. Porta80 perde a porta no href WHATWG e não satisfaz esse
  contrato original; não foi criada exceção. Portas Nest observadas não são afetadas.
- `send` do worker String.raw tornou-se `async`; guard, sequência e Promise/callback
  `process.send` originais mantidos. Throws passam a rejections para os `.catch`
  existentes. Sem novos eventos, ACK fake, supressão de falha ou sucesso incerto.
- Duas regressões usam **helper e guards reais**: URLs Nest sem barra, idempotência,
  limites de porta, fases worker/parent, rejeição da raw sem barra e adversários.
  **NOT_RUN**. Nenhum shadow sender foi criado; IPC completo continua para QA.

Os dois baselines foram recuperados com SHA exato por inversão textual. M4,
23+11 negativos, oracles corrigidos, quatro upstream, flags/pins e fixes anteriores
preservados. Nenhum outro source, fixture, validator, config ou arquivo histórico
foi alterado. Hashes before/after e edits reversíveis:
[JSON](014-worker-ready-url-fix.json).

Compiler/gates/testes/build/pack/install/worker/HTTP/TCP/DB e imports Node de produto:
**NOT_RUN nesta autoria**. O microdiagnóstico9f2471ec usou transporte modelado;
não foi reinterpretado como worker completo PASS. Histórico UNCERTAIN e48
evidências preservados, sem repetir recuperação owned ou rever aceites.

Execuções: S1 leitura da causa/baselines; A1 delta integrado; S2 revisão textual,
inversão/hash/serialização/readback. Zero repetição de produto ou subagentes.
Recursos próprios adquiridos0; resíduos próprios0, sem alegação de cleanup global.

Docs Node26 URL.href/WHATWG já consultadas pelo principal foram reutilizadas,
assim como fs/child_process/test da tarefa; nenhuma outra API externa nova.
Próximo responsável: principal+QA independente, gates e consumer/exemplo reais
para comprovar IPC/READY/STOP/CLOSED e candidato. Sem autoaprovação, push/PR/publicação.

Memória consultada: sim — QA5bdf/c1d7/ADR0010/M4/6125 e probe URL.
