# 011 — Remediação do comparador de listeners

**HANDOFF_ORACLE_FIX_FROZEN_PENDING_QA_RUNTIME.** Remediação autorada do único
MEDIUM `TEST011-HANDOFF-01`, **sem fechamento pelo autor**. Não demonstra defeito
de produção; revisão delta e primeira execução nativa continuam pendentes.

## Proveniência e recorte

- Parent FINAL: `evidence/011-active-client-handoff-test.json`, SHA
  `09106df588abbb3a248144c174227087c35198942a54b27508692d579489d191`, manifest
  `ec970420af2b84ab06ebb43c0fcd76d1d836e01a2765bcd4b89bf656d2d8a958`.
- QA: `../qa/011-active-client-handoff-validation.md` e JSON SHA
  `49088c156dac4a53f7a510f66036331dde72cb61b8e38c0fd34c545cc302530a`.
  QA parou antes de TSC/DB/runtime; nenhuma primeira execução é presumida.
- Target futuro exclusivo: `packages/tenancy/tests/sql-executor.integration.ts`,
  somente em TMP próprio; baseline root **ausente / SHA null**, sem apply.

| Objeto | SHA-256 |
| --- | --- |
| Parent, 61.901 bytes / 932 linhas | `d2e6272cc93b9621900adcc9dcae0638789fe9b759f50de7b414809bef995f7e` |
| Novo, 62.074 bytes / 939 linhas | `69b00c1d8f69e40a7f6597ee95647a207b0906697a2b88ffe9becbc1d2252cf9` |
| Diff exclusivo do comparador | `6ed52526af5e91e98a103266c6ceaec880a20daef5518461a5035dac08040b34` |
| Manifest de um target | `583c2f86eda3cbfa02b079d6de57447d9126e0dc3bdd42bc0b7d693ed21136c1` |

## Mudança única — linhas637–646

`sameListenerRefs` conserva a assinatura readonly. Primeiro verifica comprimentos,
cria uma cópia própria de expected e, para cada ref em actual, encontra e consome
**uma ocorrência** dessa identidade na cópia. Ausência retorna false; ao final,
exige cópia vazia. Não usa Set, não exige unicidade nem ordem e não muda qualquer
dos argumentos. Sem casts/any ou novo helper/framework.

Invariante estático: a cópia contém as ocorrências esperadas ainda não consumidas.
Cada ref atual precisa retirar exatamente uma ocorrência idêntica. Assim, uma
ref esperada ausente não pode ser substituída por repetição de outra ref.

| Expected / actual simbólicos | Caminho lógico, **não executado** |
| --- | --- |
| `[H,C,I]` / `[C,I,I]` | Consome C e I; resta H. Segundo I não existe: false. |
| `[H,C,I]` / `[I,C,H]` | Consome I, C e H; resta vazio: true. |
| `[H,H,C]` / `[C,H,H]` | Consome C e cada ocorrência de H separadamente: true. Duplicatas legítimas são aceitas. |
| `[H,H,C]` / `[H,C,C]` | Após H e C resta H; segundo C ausente: false. |
| `[]` / `[]` | Nenhuma ocorrência restante: true. |

H/C/I representam identidades de funções, não strings usadas no comparador real.
Nenhum candidato, mutante, teste ou simulação executável foi rodado para produzir
esses exemplos; a justificativa é dedução do código.

## Preservação e linhas deslocadas

Prefixo anterior à função e sufixo posterior são **byte-idênticos** ao parent;
seus hashes/bytes estão no JSON. Só as3 linhas do comparador viraram10. Todo o
restante do delta anterior de274 linhas, os vinte corpos SQL e os seletores,
lifetimes/reports/assertions e oracles permanecem inalterados. O mapa anterior foi deslocado **+7 após639** e
conferido contra o texto original de cada linha, sem reavaliar os outros bodies.

Calls existentes, com os mesmos argumentos:

- **736:** baseline end no preparo;
- **824–825:** baseline error + idle e baseline end ao voltar idle;
- **826:** baseline release, ausência do dispatcher;
- **850:** baseline release após remover somente handlers próprios.

As três classes de baseline agora usam o mesmo multiconjunto exato. Caller/idle
não ganham requisitos de unicidade e não podem compensar multiplicidade alheia.
Schema/types/child, helper010/pipeline, produção NEW5 e todos os FINALs anteriores
permanecem intactos. Units26/TEST011-OBS-01 fechados não foram reabertos ou executados.

## Evidência, execução e cleanup

Somente este relatório e
[`evidence/011-active-client-handoff-oracle-fix.json`](evidence/011-active-client-handoff-oracle-fix.json)
foram escritos no checkout. JSON contém parent/novo UTF-8 integrais, diff, manifest,
baseline, hashes dos blocos, QA/refs herdadas, source line map e oracles estáticos.

| Execução | Motivo / resultado |
| --- | --- |
| Inputs/materialização | Finding consolidado; hashes FINAL/QA/produção e baseline conferidos, um TMP próprio. |
| Autoria | Substituir somente o comparador, sem tocar calls ou outras superfícies. |
| Conferência textual | Prefixo/sufixo/calls byte-idênticos, mapas +7 e hashes; não parser TS, checker ou teste. |
| Selagem/cleanup | Preservar bytes antes de remover apenas TMP/aux próprios e conferir ausência. |

Sem falhas próprias de instrumentação ou repetição de testes/checker nesta frente.
**npm/install/TSC/noEmit/JS/emissão/runtime/DB/units26/SQL antigo = zero.** Sem MCP
midtask, subagente, supervisor, monitor ou polling; nenhum processo nativo/background
criado e nenhum PID/PGID foreground inventado. Nenhum WIP de outra frente foi lido.

Este record não autoriza apply/execução nem fecha o finding. QA original fará o
delta e eventual admissão/primeira execução dos dois healthy cases sob as regras
existentes. G3 exact7/native1 não é tsc PASS; HIGH, AC3 oculto não aceito e G4/G5
continuam pendentes. Nenhuma configuração, compatibilidade ou política foi alterada.

Memória consultada: **sim — prompt e FINALs reaproveitados; sem novo MCP**.
