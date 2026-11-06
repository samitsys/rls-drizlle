# 012 — Correção mínima dos dois findings de gates

**GATE_FIXES_READY_FOR_INDEPENDENT_QA.** Autoria pelo coordenador sob a regra de
ajustes pequenos: dois locais, uma linha substituída e uma acrescentada. Sem QA
próprio, gates, instalação, runtime ou alteração de produto/segurança.

## Findings e delta

- **F012-GDI-01:** `tests/support/nest-http-app.ts:249` usa
  `Promise.allSettled(this.active)` em vez do spread redundante. `allSettled`
  consome o iterable Set; continuam o mesmo await, loop, timeout e boundary de
  drain, sem apagar rejeições ou alterar tracking.
- **F012-GDI-02:** `scripts/checked-tooling.test.mjs:23` passa a copiar `src/nest`
  para a fixture reduzida, assim como já copia `src/drizzle`. O manifest e seus
  exports reais continuam intactos. Não se remove o check de export, produz um
  arquivo fictício ou relaxa a compilação. Todos os oracles/negativos/stale-output/
  symlink e demais corpos da fixture permanecem byte-idênticos.

Ownership009 foi transferido pelo coordenador **somente para a linha de cópia
na fixture()**, em adendo da story012 antes da edição. Classificador, preparer,
verifiers e runtime runner continuam congelados; não há mudança de política009.

## Reconstrução e freeze

O [JSON](evidence/012-integrated-gate-fixes.json) contém receita de reconstrução com
bases UTF-8 duráveis, substituições únicas e diffs exatos; não depende de TMP.
Baselines conferidos antes de aplicar via patch:

| Path sob packages/tenancy | Before | After |
| --- | --- | --- |
| tests/support/nest-http-app.ts | `720daf58…953cf9` | `7825a36c…4c9b19b` |
| scripts/checked-tooling.test.mjs | `168bcac8…d4a701` | `94738fb9…4ad136` |

Dos74 inputs da integração `fe97d4fc…fcba5e`, somente esses dois mudaram;
72 permanecem iguais. Source digest novo:
`f2129a714721d46fb9206e31b525adf083ede22a77e693673ec7be9845d5ce03`.
Dependências continuam no digest declarado da instalação `fccf2a3c…cbf4ab3`;
serão conferidas independentemente pelo QA, não houve nova instalação.
Freeze composto:
`2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4`.

## Execuções e próximo passo

1. Leitura do QA `c8999ec3…3e64d5`, fontes e bases: motivo são dois findings novos.
2. Patch em dois locais: nenhum comando/gate de produto executado pelo autor.
3. Conferência textual de hashes/diffs e preservação dos74 inputs; records novos.

Nenhum TMP, processo gerenciado, Pool, app ou DB criado; resíduos próprios zero.
O resultado anterior529/530 e DI29/29 permanece histórico, **não vira PASS** com
esta autoria. Receipt anterior revogado continua inválido. QA independente deve
revisar somente os dois deltas e executar uma rodada de lint/typecheck/test sobre
esse código novo, preservando o receipt legítimo somente se a suite passar.
HTTP vem depois dessa admissão; não repetir SQL011/probes/instalação.

G3 continua exatas7/native1, não tsc PASS; sem waiver de G4/G5 ou autoDone.
**Memória consultada: sim** — busca sobre tooling/Nest, QA e FINALs reaproveitados.
