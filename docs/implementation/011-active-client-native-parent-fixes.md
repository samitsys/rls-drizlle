# 011 — Delta do parent: witnesses, primary e teardown

**NATIVE_PARENT_FIXES_FROZEN_PENDING_INDEPENDENT_REVIEW.** Autoria da remediação
em lote de NATIVE-PARENT-01/HIGH e NATIVE-PARENT-02/MEDIUM. Não é aprovação,
fechamento dos findings ou prova nativa. Frente `sql-native-parent-fix-author`
registrada antes pelo coordenador; este autor não escreveu no registro.

## Outputs e proveniência imutável

Somente este documento e
[`evidence/011-active-client-native-parent-fixes.json`](evidence/011-active-client-native-parent-fixes.json)
foram criados no checkout. SHA-256 do JSON:
`d7b189edb649d0f8ebb6e8a311b55d0945270fd6c4d11b1eff52734ccd8a2304`.

| Objeto | Identidade |
| --- | --- |
| Parent FINAL anterior, preservado | Record `1669b1812b9e179252674200be5f75d7e745794a84902d51e70c78e98934c4b5`; source `382e107667178412ef062f362b81e73c27239f08107369634d44d53f3e7a14e9`, 551 linhas/43897 bytes. |
| QA independente que motivou esta execução | [`011-active-client-native-validation.md`](../qa/011-active-client-native-validation.md), JSON `7fe5bb632f01713c2021344a3775cc4c031b9b999b045fd31e0552a12e3f50d4`. Parou antes de snapshots/TSC/DB. |
| Novo source privado reconstruível | `4b7ab7d35e4cd4ae239e8031e11a463202669d077ba7ae4794387308a25c7c95`, **715 linhas/53903 bytes**, `artifacts[0].sourceUtf8`, `futurePath:null`. |
| Diff unificado contra old551 | `ff45408dab199b2143f64ef8a185c6b34d33431a2533fe9383999767758a6630`, `diff.unifiedUtf8`; opcodes e offsets também arquivados. |

O JSON contém **old UTF-8 integral**, novo UTF-8, diff, hashes, matriz linha/oracle,
traces estáticos, correção por finding e conferência de nove records congelados.
Não houve apply em produção, child, manifest, lock, config, story ou scripts009/010.

## NATIVE-PARENT-01 — barreira por caso iniciado

Cada caso registra estado privado antes de construir/listen do proxy ou spawn:
disposição de child/grupo, transporte e witnesses **backend e oracle separados**.
Admissão/file-check anterior sem criar caso não produz witness N/A fictício.

1. O finally do caso tenta reap e proxy.close separadamente, conservando falhas.
2. Só com child/grupo e transporte comprovadamente encerrados tenta os witnesses.
   Falha de backend **não pula** o oracle18/policies, nem vice-versa.
3. Após o rescue externo há **uma oportunidade final**, por caso, de completar os
   witnesses pendentes. Cada witness tem no máximo duas tentativas, sem novo loop
   de controle, supervisor, variante, fixture ou sequência nativa.
4. O metadata Pool original continua vivo até a disposição final desses witnesses.
   Só depois há `Pool.end()`. Disposição final `UNCERTAIN` pode encerrar esse Pool
   para não deixá-lo vivo indefinidamente, mas **não libera destruir o fixture**.
5. `fixture.cleanup()` exige todas as confirmações por caso, além de Pool encerrado
   e mapas de children/proxies vazios. O resultado final também exige esse gate.

`NOT_APPLICABLE` do backend só surge com prova positiva de **listen nunca tentado
e nenhum spawn**, ou **listen concluído, proxy selado/fechado, zero conexões aceitas
e child/grupo disposed**. PID ausente, conexão aceita sem PID confiável, múltiplas
conexões ou identidade ambígua não viram N/A. Não há nova SQL/admin API para buscar
PID desconhecido. Oracle18 continua obrigatório para cada caso iniciado.

Incerteza final mantém status falho e registra `retainedFixture` com referência a
`/fixture`: os mesmos IDs/ownership do PostgresFixture efetivamente criado pelo pai,
nunca IDs adotados do child. O Docker home exato criado também fica explicitamente
retido se o teardown for bloqueado/falhar. Não há destruição para produzir o witness,
prune, waiver ou afirmação de ausência de recursos retidos. O executor futuro deve
preservar esse staging owned para a disposição, não apagá-lo para forçar green.

Se uma primeira tentativa falhar e uma confirmação real posterior tiver sucesso,
essa confirmação pode liberar o teardown seguro, mas **a falha original permanece
no ledger** e impede completed. Deadline sozinho nunca é oracle.

## NATIVE-PARENT-02 — primary e cleanup sem overwrite

O primary usa `{present, value}` privado, inclusive para `throw undefined`, `null`
ou `false`. Cada erro distinto de cleanup conserva identidade/ordem via `Object.is`;
repetir a mesma identidade acrescenta occurrence, não elimina o fato anterior.
Erros diferentes com classificação igual continuam fatos diferentes.

A captura do primary antecede o finally. Reap, proxy.close, witnesses e verificação
posterior retêm seus erros separadamente. Não há `throw rescueFailure` no finally
nem `??=` descartando o erro de proxy. Depois do finally, um `AggregateError` nativo
transporta `[primary, ...cleanup]`, ou apenas cleanup se primary ausente. O catch
externo reconhece esse grupo privado e referencia o caso, sem substituir os fatos
por um wrapper opaco. Falhas do rescue externo também entram no ledger.

Somente IDs, classificações e occurrences fechadas entram no resultado JSON.
Os valores originais ficam privados/em memória. A classificação lê **uma vez um
WeakMap privado** e usa whitelist literal; não consulta getter, prototype,
`instanceof`, `message`, `stack`, `cause` ou `code` do valor desconhecido. Nenhuma
causa vendor é fabricada. A limitação `reasonKind` do child não foi alterada.

## Matriz para review somente do delta

Linhas referem-se aos sources UTF-8 arquivados, não a este documento.

| Finding / oracle estático | old551 | Novo715 |
| --- | --- | --- |
| 01: estados e confirmações independentes | 441–452 | 338–398, 432–438, 566–576 |
| 01: rescue externo antes de witnesses/Pool.end | 508–531 | 644–672 |
| 01: gate efetivo e owner retido | 529–531 | 680–688, 691–706 |
| 02: classificação e ledger por identidade | 64, 443–447 | 61–92, 321–337 |
| 02: primary discriminado e agregação posterior | 361–447 | 562–585 |
| 02: catch externo sem apagar fatos do caso | 506–507 | 639–641 |

Preservados **byte a byte**, com hashes no JSON: imports/bindings congelados,
framer/transporte/proxy.close completos, `bounded`, `backendAbsent`, admissão,
leitores de paths/grafo, schemas/END, IPC/corpo de observação e ordem dos quatro
controles. **Nenhuma mudança nas closures de backendAbsent/oracleRls**, SQL ou API
admin: somente estados, agendamento, captura e gates no parent.

Child source `955eead9…0949`, manifest6f5a68, OLDadaafd8/NEWb1d00 e pins originais
continuam vinculados aos mesmos FINALs. Não foi consumido WIP/handoff de outro owner.

## Validação da autoria, execuções e cleanup

- **18 guards textuais**: igualdade das partes aceitas, captura/identidade,
  independência dos witnesses, ordem rescue → witnesses → Pool.end → teardown,
  gate de completed/destruição, N/A com prova e saída sem objetos de erro brutos.
- **11 traces declarativos de interleaving e 5 oracles de identidade**: falha de
  backend/oracle, rescue recuperado ou incerto, PID desconhecido, prova zero-accept,
  primary falsy e mesmo erro reaparecendo em outra fase. São análise de branches
  sobre hipóteses, **não execução de funções JS, testes PostgreSQL ou prova runtime**.
- **Um `Node26.13 --check`** do source congelado: exit0, stdout/stderr vazios;
  sem import/funções. PID/PGID observados **90925/90925**, reaped e ausentes.
- TMP de autoria removido depois de arquivar ambos os sources/diff; resíduos próprios
  **0**. Nenhum recurso PG/Pool/socket/proxy/Docker/child nativo foi criado.
- **Zero TSC, emissão, instalação, unidades, quatro controles ou spike**. Nove
  records congelados conferidos intactos. Nenhum gate foi repetido para relatório.

Ledger de motivos: leitura/autoria/guards decorrem dos **dois findings reais**;
syntax-check decorre do source novo e ocorreu uma vez. Houve uma **falha própria de
coleta**: lookup inicial do front presumiu dict e retornou null; corrigida por leitura
do `id` na lista real, sem nova execução de checker/teste ou escrita no registro.
Os paths opcionais RTK/devLoadAlwaysFiles/fallback consultados não existem; nenhuma
regra foi inventada ou arquivo criado para substituí-los.

**Parada:** delta congelado para QA independente, sem autoaprovação/fechamento de
NATIVE-PARENT-01/02. Depois de review favorável e admissão real pelo pipeline existente,
caberá ao executor independente a primeira sequência fixa OLD healthy → NEW healthy
→ OLD fault → NEW fault. Esta autoria não concede essa admissão.

G3 continua **exact7/native1, não TypeScript PASS**; AC3 hidden rollback não aceito;
HIGH de produção não comprovado; G4/G5 sem waiver. Sem novo agente, MCP midtask,
supervisor, monitor, polling, commit ou escrita na coordenação.

Memória consultada: **sim — prompt/checkpoint e FINALs reaproveitados**, sem repetir
pesquisa ou spike.
