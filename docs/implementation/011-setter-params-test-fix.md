# 011 — privacidade de params e seleção dos15 inéditos

**SETTER_PARAMS_FIX_AND_REMAINING15_SELECTION_FROZEN_PENDING_QA.** Candidato de
teste, sem apply, instalação, TSC/checker, emissão, JS, teste ou DB. O autor não
fecha o finding nem autoriza executar qualquer modo.

## Inputs imutáveis

- Parent aceito: `evidence/011-setter-diagnostic-fixes.json`, SHA
  `76adece3c34bc92eaeaba9b5ef6559a3655459aa9668e5d6bb934e1f2cd2c204`;
  manifesto `eaa730c2977b3caa403845fd0bf4b184d3574d2aad52b1351ff819518e3929de`;
  source `d0dfa906af0253e79631c469a5f81369a7fc8e3a857454ccdf013389579c1a6b`.
- Captura focal: `evidence/011-setter-diagnostic-validation.json`, SHA
  `39e5f5a84711f853dc8992fba4b19cb6a300d2cece820ce14549f862312d68b7`.
  Seus excerpts/hashes vendor e fatos nativos foram reaproveitados, sem nova
  investigação ou reclassificação do raw anterior.
- Triagem922, V4, review4a076 e raw0bbc continuam intactos. Produção NEW
  `b1d00b5d…875d6ab` não foi alterada. WIP handoff do outro owner não foi consumido.

Frente `sql-setter-params-test-fix-author` previamente registrada pelo coordenador
foi somente lida. Writes apenas neste relatório e no JSON novo. Target futuro
`packages/tenancy/tests/sql-executor.integration.ts` continuou ausente no checkout.
Integração posterior com overlay do outro owner exige reconciliação por hashes,
não cópia por cima; esta entrega não faz essa integração.

## TEST011-SETTER-PARAMS-01 — substituição estrita da expectativa

Única mudança dentro do setter:

```diff
-          assert.deepEqual(error.params, [key, 'A']);
+          assert.equal(error.params, undefined);
```

O default público RC.5 `paramsInErrors:false`, ausente na configuração efetiva da
factory, fundamenta a expectativa. **Não foi observado/serializado o valor runtime
anterior de params**; não se inventou esse valor. Não se habilitou exposição de
parâmetros, adicionou opção pública, alterou produção ou tolerou outro erro.

Preservadas as provas causais e efetivas existentes:

- Query exata `select pg_catalog.set_config($1, $2, true)`, causa42602 e assertions
  de message/detail do prefixo reservado. Estas últimas ainda precisam ser
  alcançadas no próximo focal; o39e5 parou antes delas.
- work0, mesmo client, release(true), end/remove1, substituição/PID/backend ausente,
  metadata B e SELECT de linhas B canônicas sob role/RLS reais, mais quatro oracles.
- A/B/C com current_setting/dados canônicos continuam em `semantics`, sem alteração.
  Esse caminho pertence aos15 e não é transferido como resultado já observado.

Não foi acrescentado SQL: a assertion de privacidade substitui a premissa de
exposição, sem remover a query parametrizada, causalidade da KEY ou oracle positivo
de VALUE em B. O valor A do setter que falhou não é alegado como recuperado do erro.

## Partição fechada no main, sem framework novo

| Args exatos | Seleção | Não selecionados |
| --- | --- | --- |
| `--case SQL01-SETTER-FAULT` | Somente setter | Outros19 IDs |
| `--case SQL_REMAINING_15` |15 IDs abaixo | Quatro AUTH/CTX históricos + setter |

Missing/unknown/extra args falham antes de Docker. Os15 são a lista original
`selection.notExecuted` de19 menos exatamente os quatro IDs já concluídos:
AUTH01-AWAIT-CANONICAL, AUTH02-REJECT-NO-LEASE, AUTH03-TEXT-EXACT-BOUND-VALUE e
CTX02-03-REENTRY-CLOSED. Não se excluiu genericamente qualquer ID com prefixo AUTH.

```text
SQL01-03-08-09-ABC-NATIVE
SQL04-07-WRITES-ATOMIC-ORACLE
TX02-COMMIT-ROLLBACK-ORACLE
TX01-SAVEPOINT
TX06-STATEMENT-TIMEOUT
ROLE02-03-DENIED-PRIVILEGES
AUTH03-UUID-CANONICAL-REJECT
SQL02-OVERRIDE-WRONG-KEY-CLOSED
TX03-CACHE01-MAX1-ABA
TX05-PREFLIGHT-NONEMPTY-SAME-OTHER
TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT
TX03-ERROR-THEN-B-NO-RESIDUAL
TX04-RETAINED-HANDLE-LIMIT
CTX01-TX03-MAX2-OVERLAP
TX04-05-ROOT-GUC-LIMIT
```

Modo15 usa somente o trecho pós-setter do main V4: profiles na ordem original,
`semantics(context, profile)` seguido de `reuseAndLimits(context, profile)`, os
mesmos três counterproofs e oracle final. Mantém oracle inicial e os oracles dos
corpos. Não chama `authorization` nem setter. Oito funções e todos os corpos
inéditos permanecem byte-idênticos; nenhum import/type/case foi excluído do grafo.

Primeiro throw interrompe o caminho. O report separa seleção de observação:
`records` são somente markers realmente concluídos, por profile;
`selectedUnconfirmedCases` não inventa distinção entre falha e não alcançado;
`remainingFunctionProgress` registra before/after reais dos dois calls por profile.
São15 **IDs distintos**, não promessa de15 records, pois profiles repetem IDs.

`remainingWorkCompleted` só é marcado após chamadas, counterproofs e oracle final.
As flags exigem markers dos15; conclusão ainda requer ausência de erro primário,
cleanup e falha/dropped de diagnóstico, com checks host/ausência preservados.
Setter mantém flags distintas. **complete:false, sqlSubsetCompleted:false e native
exit não zero continuam em ambos os modos**, inclusive sucesso parcial. Não há
claim de matriz20, ACTIVE-CLIENT/HIGH ou AC3 aprovado.

## Integridade e freeze

- Captura DIAG01/02 aceita: **byte-idêntica**, não reescrita.
- 41 assertions setter: somente uma substituição; outras40 em mesma ordem.
  OwnedPool inteiro e suas quatro assertions intactos; quatro oracles setter.
- 90 marcas retidas, mapa conferido e atualizado; nenhum novo nome de estágio.
- Source947 linhas; só mapa, uma assertion e main diferem do parent.

Manifesto: `7f37d2658dda929d90335dc338834df8b2c07975e761307df86c2b9e56446925`.
Source: `953e612c6480cf164d0ed14d2790955cda70f7ffb0ca6b88ba5ef06c44f5c964`.
Diff: `d25c6a178e90f26a5d3d53ff5ac6871c03c11c304986e66006d8c07c538b0923`.

[JSON novo](evidence/011-setter-params-test-fix.json), SHA
`ea57bcefcaa20e31bb697d63da2f67c3f032a2b704e81f5aac2f96715b7a8241`:
UTF-8 parent/novo/V4, diff, manifesto, mapa90, IDs/flags dos modos, comparações,
referências nativas/vendor e plano independente. Nenhum dado de params foi criado.

## Plano futuro, não autorização

Após QA favorável e despacho próprio: admissão integral/compilação uma vez;
setter corrigido uma vez. **Só se todas as assertions/B/backend/oracles/cleanup
setter concluírem**, executar15 inéditos no mesmo snapshot/artefato admitido, sem
novo TSC e com fixture/processo próprios novos. Recibo e cleanup verificados por
execução; falha bloqueia o próximo passo, sem loop/retry. Nenhum run ocorreu aqui.

## Ledger e cleanup

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Leituras e materialização | Finding novo + partição solicitada; reutilizar FINALs | exit0 |
| Patch e mapa90 | Privacidade e mesmos calls V4 | exit0 |
| Primeiro auditor textual | Token em comentário confundido com chamada; **falha própria de instrumentação** | exit1 |
| Inspeção do mesmo source/raw | Única ocorrência era comentário `no authorization()` | exit0 |
| Auditor corrigido/selagem/cleanup | Procurar call efetivo com await; **source inalterado**, nenhum teste repetido | exit0 |
| Conferência final de artefatos | Hashs/IDs/mapa/preservação/ausência, não QA ou gate | exit0 |

O erro do leitor e seu stderr foram preservados no JSON; não são finding do produto.
TMP `011-setter-params-btynxsea` removido após preservar bytes e diff; target real
continua ausente. Nenhum filho/grupo próprio, Node/npm/TSC, Pool/socket/backend/
container/rede foi criado; resíduos owned zero. Serializador PID81848 confirmado
ausente após seu término; grupo compartilhado não foi sinalizado.

G3 partial exact7/native1 não é PASS; strict/EOPT/skipLibCheck:false e pins não
mudaram. HIGH, AC3 oculto sem aceite e G4/G5 continuam separados, sem autoaprovação.
Sem escrita em FINALs anteriores, produção, manifests, scripts, QA, story ou plano.

**Memória consultada: sim — despacho, eaa/76adece,39e5, triagem922/V4 e leitor
anterior reaproveitados; sem MCP midtask/subagente/polling ou pesquisa reaberta.**
