# 014 — Correção pontual dos códigos negativos e cleanup

**AUTHOR_PENDING_QA** — frente `local-candidate-negative-codes-cleanup-fix`.

- Alinhados somente os índices8/13 das três arrays23: `TS2551` para
  `pg-owned-no-setTransaction`92:13 e `TS2741` para `access-shape`104:18.
  O mesmo raw9ed3957d comprova as23 rejeições locais+4 upstream/native1;
  nenhum produto foi reexecutado. Tokens, posições, repaired/restoration e11
  negativos contextuais preservados; sem alternativa vaga de códigos.
- Cleanup da emissão captura o primário e acumula falhas via o helper existente
  `throwInstalledFailures`. Sem throw direto no finally ou supressão de lint;
  ownership, remoção própria, ausência verificada e promoção fail-closed mantidos.
  `accepted=true` continua sem executar cleanup.
- Uma regressão pequena chama o helper real para identidade do primário opaco,
  ordem/deduplicação dos erros e casos sem primário/mútuos. **NOT_RUN**.

Os três baselines foram recuperados por inversão textual com SHA exato, incluindo
o unit93325e com os dois fixes aceitos do principal. Nenhuma nova política,
alteração de src/config/pins/manifests/templates/archives/story/ledger/AGENTS.

Gates, compiler, testes, build, pack, install, runtime, DB e imports Node de produto:
**NOT_RUN nesta frente**. Os57/976 testes e build58 são da QA anteriorf3b0,
não validação deste delta nem aprovação do candidato instalado.

Hashes before/after, evidência e edits reversíveis:
[JSON](014-negative-codes-cleanup-fix.json).
Execuções: S1 preflight; S1a **falha própria de coleta** (path do JSON corrigido
para `docs/qa/evidence/`); A1 autoria única; S2 readback/inversão/hash/serialização.
Zero repetição de produto, subagentes ou autoaprovação. Recursos próprios
adquiridos0; resíduos próprios0, sem alegação de cleanup global.

Docs Node26/npm11.20/TS7.0.2 já consultadas foram reutilizadas; nenhuma API externa
nova. Próximo responsável: principal+QA independente, uma rodada integrada
gates/consumer/exemplo. Sem commit, push, PR ou publicação.

Memória consultada: sim — f3b0/b62f/ADR0010/M4/6125/da6b.
