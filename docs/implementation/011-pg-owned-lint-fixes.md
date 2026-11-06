# 011 — Delta dos três findings de lint

**PG_OWNED_LINT_FIXES_READY_FOR_DELTA_QA.** Autoria, não aprovação/fechamento dos
findings. Parecer QA lido integralmente: `docs/qa/011-pg-owned-review.md`; evidence
SHA `6cec0fce41cab5a6ba842299d2b6379882ede83bf44e09bd9b22e376fc295161`.

## Alterações mínimas

| Finding | Delta aplicado | Posição before → after (linha:coluna) |
| --- | --- | --- |
| TEST011-PGOWNED-LINT-01 | `tx.db = replacementQueryView`, com `declare const replacementQueryView: TenantQueryDatabase<typeof schema.relations>` independente; annotation/negative ID readonly preservados. Sem cast, any ou erro de tipo artificial. | `158:11` → `159:11` (RHS) |
| TEST011-PGOWNED-LINT-02 | Fechamento AC3 extraído para `closePool` local antes do `try`; no ponto original do `finally`, `await closePool()`. | `297:49` → `123:49` (throw fora do finally) |
| TEST011-PGOWNED-LINT-03 | Mesma extração no availability child; chamada continua **depois do drain** de `callbackDone`. | `170:44` → `76:44` (throw fora do finally) |

Os bodies de fechamento foram **movidos byte a byte**, incluindo `catch` que marca
`failed`/`failure`, `clearTimeout`, deadline `HOST_LIMITS.closeMs` (6s), loops,
awaiters, `Pool.end`, contadores, leases e waiting/totalCount. Não se apagou falha
nem se alterou `END.ok`. Lint anterior não demonstrou falha runtime de cleanup ou
sobrescrita do primário; este delta não alega corrigir tais defeitos.

### Byte-identidade dos children (ranges inclusivos before → after)

- AC3: prefix/config/Proof/IPC/gates/signals `1–115 → 1–115`;
  corpo/scenarios/resources/finally-prefix `116–290 → 133–307`;
  fechamento `291–305 → 117–131`; final proof/END/dispose `306–323 → 309–326`.
- Availability: prefix/config/IPC/signals `1–67 → 1–67`;
  corpo/resources/work/drain/finally-prefix `68–162 → 86–180`;
  fechamento `163–178 → 69–84`; report/END/dispose `179–195 → 182–198`.

Hashes de cada bloco no JSON. O protocolo `pg-owned-v1`, schemas de Proof/CONFIG/
RESUME/IPC/END, endpoint/nonce, gates, dez cenários e barreiras permanecem exatos.
**Nenhum `client.error` externo adicionado ao availability child**; witness AC3
permanece exclusivamente na sua lane. Parent MJS/WIP/transporte não foi lido ou
alterado. Autoria não prova comportamento runtime nem causalidade wire.

## Hashes e rebind obrigatório

| Source | SHA-256 before | SHA-256 after |
| --- | --- | --- |
| `packages/tenancy/tests/executor-implementation.types.ts` | `7d06dbe0d6b7873ee0bd52dddc8541ce00b6cf31ea813a8d075498ceaea99457` | `006783e05c343ccf0ac60eef3067b5a239dc84bed6813608a0673f3a5521998e` |
| `packages/tenancy/tests/support/pg-owned-transaction-fault.ts` | `540dd5ce033aa12575eb09317ccaa320839997dc9297aa6aca0bc3894740bbd7` | `66d449161fa4abcdce20b2690e5d1191990ef58ed54f865cd85330c39db25b8f` |
| `packages/tenancy/tests/support/active-client-fault.ts` | `3e022e8168f5e3c893b5805ad3c680626211b36d0839ba2e4623d6cea62e47eb` | `ab01f9928549f71c907ab793541ed5e429668403f29492b3f7805794818e319c` |

O owner do parent deve rebindar **os dois children** aos hashes after e readmitir
artefatos do novo freeze; binding antigo não serve. Não há mudança de protocolo
para coordenar. Nada foi executado/alterado no instrumento do owner.

## Receita do próximo freeze

O [JSON autocontido](evidence/011-pg-owned-lint-fixes.json) contém overlay3 com
before/after UTF-8 integrais, diffs, posições, blocos preservados e **todos os oito
after hashes explícitos**. Test8 parent permanece imutável:
`6ba69fdf76696781aae72b180c3f41c454e938509615211f758e031b3461bdeb`.

1. Reusar Test8 parent e substituir somente os três sources/`producedSha256` pelo
   overlay; conferir os outros cinco por hash, sem reautoria/revisão integral.
2. Preservar ordem/shape do `manifest` Test8; JSON UTF-8 compacto sem newline.
   Novo manifest Test8: `9001fa8a39a59c82f8b27116ce39870ff27b64abcbedc872de7e03deb896ca88`.
3. Dev6 record imutável SHA `578b01922176af8057f7dc29418d26efbf48ff7684a4b0d1b28fc2e109681126`,
   manifest `f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`.
   Combinar `files[].targetPath/afterSha256` Dev6 com Test8 rebase em pares
   `[targetPath,afterHash]`, ordenar lexicalmente por path e hashear JSON UTF-8
   compacto sem espaços/newline: `384436b4aac5cf0b37dcb0d40a3ed0ce7fc2f39d69517631c187719c160a69a0`.
   É **receita derivada dos records**, não nova admissão dos seis sources Dev.
4. QA independente confere checkout/freeze e roda delta/gates uma vez sobre código
   novo. Não consumir receipt/artefatos antigos como se pertencessem ao novo freeze.

## Execuções, limites e parada

- R1: parecer completo, baselines3/ausência dos records/FINALs e hashes Test8.
- W1: patch mínimo das três fontes; motivo novo: findings reais do QA.
- R2: stdlib Python somente texto/hash/diff: reconstrução exata das transformações,
  blocos byte-idênticos, manifest/rebind; sem parser, lint, TSC ou runtime.
- W2/R3: records/evidência textual e conferência final de hashes/escopo. Nova coleta
  é selagem de metadata, não repetição de gate/teste. Falha própria de metadata:
  posição after do finding03 transcrita como77 no MD; contagem textual comprovou76,
  corrigida sem mudar fonte/gates. Valores anteriores preservados no JSON. Sem
  retrabalho de prompt; nenhum novo finding/rodada de QA foi autoaprovado.

**Gates do autor: zero**, incluindo lint/typecheck/TSC/noEmit/test/build/npm/install/
JS/DB/probe/pack/audit/registry. Sem TMP, recursos de produto, novos subagentes,
supervisor, polling ou MCP midtask; cleanup não aplicável, nenhum recurso criado
para remover. Não se inventaram PIDs nem se apagaram recursos alheios.

Outros cinco Test paths e 16 oracles009 intactos; produção/core/helpers010/scripts009/
pins/config/FINALs/story/QA/plano/coordenação não escritos. Story continua Review;
somente coordenador altera status/ledger. Node26.13/TS7/DrizzleRC.5 exato e flags
strict/EOPT/skipLibCheck:false inalterados. G3 native1/exact7 anterior **não é PASS**;
AC3 integral, HIGH, G4/G5 e demais provas permanecem pendentes.

Memória consultada: **sim — contexto/FINALs/QA6cec reaproveitados; sem novo MCP**.
