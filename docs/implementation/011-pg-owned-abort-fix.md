# Dev011 — delta do abort root

**PG_OWNED_ABORT_FIX_READY_FOR_DELTA_QA** — entrega do autor, não fechamento QA.

Finding real `DEV011-PGOWNED-ABORT-01` (MEDIUM), da primeira suite do
[QA762](../qa/011-pg-owned-lint-delta-review.md), lido integralmente. M06 atual e
desenho congelado§§6–7 consultados; nenhum teste executado ou alterado.

## Correção mínima

Em `packages/tenancy/src/drizzle/transaction.ts:235`, o catch root agora acrescenta
`reason` somente se nenhuma causa já registrada satisfizer `Object.is(existing,
reason)`. Uma linha substituída; nenhuma alteração de contrato/lifecycle.

`rollback()` continua registrando imediatamente o abort root na149. Se o callback
o capturar e retornar, o check232 relança a mesma referência, mas o catch não a
registra novamente. Causas distintas mantêm ordem de primeira inserção: objetos
diferentes não colapsam por mensagem; Object.is distingue -0/0 e reconhece NaN.
Não se inspecionam propriedades de unknown nem AggregateError externo.

Abort estável/persistente, taint monotone, snapshots puros/congelados, recovery child,
drain, comandos e collector final permanecem textualmente iguais fora dessa linha.
Não houve prova de COMMIT indevido, perda de identidade ou bypass/RLS no finding.

## Freeze local, sem incorporar O09 WIP

- Before: `4559126c0c0eaa89ad34a17ad950fc6207d084033679b282b6c4ba300c893fdc`.
- After: `a72ff526876dc1d259b3ac0ac1073e5d62fde94c7908f33de2be5edfc5c28420`.
- Diff: `17e679c9a7f82a58bf065b42481d4620340d8308936a29a5bf727298ebaf929f`.
- Manifest **single-source**: `1c0725394516eb2e6a55f21abca4e8546a9064115e86753bb128ff4503a0cf8e`.
- [JSON autocontido](evidence/011-pg-owned-abort-fix.json): before/after UTF-8 completos,
  hashes/diff, parent, cinco fontes imutáveis, ledger e critérios pendentes.

Baseline, QA JSON762, desenho9237 e Dev JSON578b conferidos; dois records novos
ausentes antes de escrita. Cinco outros fontes Dev conferiram com o parent. Dev6
original e FINALs preservados; somente um fonte e estes dois records escritos por
patch. Registro/story/plano somente do coordenador; despacho existente
`sql-pg-owned-abort-fix` lido. Sem ler O09 WIP nem calcular freeze14 sobre ele.

## Validação pendente e execuções

M06 deve observar `[abort]` por identidade, mesma rejeição estável, comandos
`begin/preflight/set-tenant/rollback`, rollback1/COMMIT0. Causas distintas, falsy,
NaN/-0/0, Aggregate opaco, child recovery e collector exigem regressões independentes.
**Critérios, não resultados novos.** QA decide fechamento após fan-in dos dois FINALs.

E1 leitura/hash pré-write (finding novo); E2 patch de uma linha (remediação);
E3 stdlib Python hash/diff/texto (freeze local); E4 patch de records e conferência
de consistência (entrega). Nenhum rerun de gate para relatório, falha de coleta,
subagente, supervisor, polling ou MCP midtask. Raw está no transcript dos tools.

Zero lint/TSC/noEmit/test/build/runtime/DB/npm/install/probe/pack/audit. Receipt
anterior revogado: nenhum JS stale utilizado. Sem TMP, child de produto ou recurso
Pool/client/socket/fixture/lease adquirido; nenhum resíduo próprio a remover.

Node26.13/TS7/RC.5 exata/strict/EOPT/skipLibCheck:false intactos. G3 exige
native1/exact7, não TSC PASS. AC3 integral e G4/G5 permanecem pendentes.

Memória consultada: **sim**, contexto FINAL, QA762 e desenho reaproveitados;
sem nova consulta MCP ou investigação do problema ORM antigo.
