# 011 — Validação do delta diagnóstico e primeira captura focal

**Delta aceito estaticamente; focal executado com falha de expectativa do teste.**
A captura identificou **SQLSTATE42602 na causa nativa do setter**. A primeira
assertion que falhou foi a comparação de `DrizzleQueryError.params`, não o código
SQLSTATE. `focalCaseCompleted:false`; nenhuma correção ou repetição foi feita.

## Delta revisto, sem refazer o review dos corpos

Input FINAL: `011-setter-diagnostic-fixes.json`, SHA-256
`76adece3c34bc92eaeaba9b5ef6559a3655459aa9668e5d6bb934e1f2cd2c204`.
Manifest `eaa730c2977b3caa403845fd0bf4b184d3574d2aad52b1351ff819518e3929de`;
source integração, 908 linhas:
`d0dfa906af0253e79631c469a5f81369a7fc8e3a857454ccdf013389579c1a6b`.

**STATIC_DELTA_ACCEPTED_BY_HASH**, sem findings estáticos novos:

- `TEST011-FOCAL-DIAG-01`: **CLOSED_STATIC_BY_HASH**. code/operator/query/errors/
  cause têm snapshot único unknown; só o mesmo primitive validado é armazenado.
- `TEST011-FOCAL-DIAG-02`: **CLOSED_STATIC_BY_HASH**. Aggregate errors/length são
  validados; loop próprio de no máximo oito índices numéricos, sem slice/entries/
  iterator do valor observado. Forma inválida/truncamento ficam explícitos.
- Throw do coletor continua guardado; não se promete abortar getter que não retorna.
- Os90 sites correspondem ao source e deslocamento+15. Fora de capture/map, bytes
  idênticos ao diagnóstico5418; o review anterior4a076 foi reutilizado, não refeito.
  Logo permanecem41+4 assertions, quatro oracles, selector, counters e propagação.

Isso resolve somente os dois findings estáticos nesse hash; não afirma teste
adversarial de getters/iterators ou aprovação runtime de toda a story.

## Snapshot e admissão fresca

Frente/repetição foram registradas **antes do despacho** pelo coordenador;
`sql-setter-diagnostic-delta-validation` e `setter-diagnostic-after-two-static-findings`
foram somente lidos. Motivo novo: corrigidos os dois impedimentos do coletor, e a
primeira captura focal ainda não tinha ocorrido. Nenhuma matriz foi repetida.

Snapshot físico completo dos src/tests/scripts/configs/manifests/lock/fixtures/
dependências atuais, com produção NEW5 `b1d00b5d…875d6ab` conferida contra o checkout,
TestV4 `68f070…c4face` e somente a integração substituída por d0dfa906. Nenhum
observer/child/parent/Nest staged consumido, `.env`, instalação ou output raiz.
**41 TS**, 5.715 arquivos físicos de dependências e três links internos; nenhum
source/import/include/negativo foi omitido. Source bytes/inventários no JSON.

Node26.13.0/TS7.0.2/Drizzle1.0.0-rc.5/pg-types8.23.1, pipeline009 **inalterado**:

| Fase | Resultado |
| --- | --- |
| Full checker, grafo660/41 TS | native1, exatamente7 tuplas, zero novas |
| Target checker, grafo657/38 TS | native1, exatamente7 tuplas, zero novas |
| Negativos009 removed/repaired | native1/1, 16 esperados em cada modo |
| Emissor condicionado | native2, mesmas7, 38 outputs |
| Wrapper de preparação | 0 / WAIVER_APPLIED, **não tsc PASS** |

Os21 negativos de implementação estão no full checker; strict/EOPT/skipLibCheck:false
e flags originais foram preservados. Foram verificados **5.776 inputs e38 outputs**
antes/depois. Não houve lint, build, unit suite, PG19 ou gate raiz duplicado.

## Única execução focal e resultado real

Adapter MJS original externo ao pacote usou somente os exports existentes
`leaseAsync`, `verifyReceipt` e `superviseRuntime`. Sinais instalados antes da
lease/fixture; grupo/deadlines pertencem ao supervisor009, sem novo monitor.
Artefato fresco executado com **`--case SQL01-SETTER-FAULT`**, e nenhum outro ID.
Fonte/hash/argv/cwd/UTC do adapter estão preservados no JSON.

Recibo antes/depois idêntico, inclusive após child exit1:
`f27f6a8df93bf5d2e4c23f2452d75cf73ac1ee0d8aff94096d6f5f0223fe5f74`.
O adapter terminou normalmente, verificou o recibo depois e soltou a lease.
Child exit1/wrapper1 foram preservados: esse1 também ocorreria em sucesso focal
parcial; **a falha é demonstrada pelas assertions/flags abaixo, não pelo exit isolado**.

| Campo realmente observado | Resultado |
| --- | --- |
| selectionAccepted / focalStarted | true / true |
| selectedCases | somente SQL01-SETTER-FAULT |
| focalAssertionsCompleted / focalCaseCompleted | false / false |
| complete / sqlSubsetCompleted | false / false |
| records / outros IDs selecionados | 0 / 0;19 explicitamente não executados |
| Primeiro erro da transaction | DrizzleQueryError, queryIsSetter:true, queryIsPreflight:false |
| Hash da query pública | `ff6875051c6b64d6a5945fe7501463e266997040707217a603d6760fad15a923` |
| Causa pública, route[-1] | DatabaseError, **SQLSTATE42602** |
| Primeira falha de validação | rejection-params, sourceLine482, AssertionError/deepStrictEqual |
| Coletor | 51 marcas,7 capturas, captureErrors0/dropped:false; nenhum truncamento |

sourceLine482 é a marca; a assertion subsequente compara `error.params` com os
parâmetros esperados. Os **valores reais de params/actual/expected não foram
serializados**. Não houve leitura adicional do erro para contornar a privacidade.
O último estágio é cleanup; ele não foi confundido com a primeira falha retida.

### Finding TEST011-SETTER-PARAMS-01 — MEDIUM, owner TestAuthor011

**Classificação: expectativa de teste incompatível com o default real do pin.**

Evidência runtime: query do setter e causa42602 corretas, seguidas de
AssertionError/deepStrictEqual na assertion de params. Evidência estática do
mesmo vendor físico, por hashes/excertos no JSON:

- `drizzle-orm/utils.d.ts:60–64` documenta a opção pública `paramsInErrors`,
  **default false**.
- A factory NEW chama drizzle com client/relations, sem habilitar essa opção.
- `node-postgres/driver.js:22–25` e `session.js:40–50` encaminham o valor ausente.
- `pg-core/async/session.js:48` constrói o erro com params somente se a opção for
  truthy, senão undefined; `errors.js:22–26` armazena esse argumento em `.params`.

Assim, a assertion de array em `error.params` pressupõe uma exposição que a
configuração realmente usada não oferece. **Não é bug de bind/produção ou SQLSTATE
incorreto demonstrado.** O raw não contém o valor runtime de `.params`; a conclusão
de default/undefined vem da cadeia estática explícita do pin, não de valor inventado.

Encaminhar ao TestAuthor011 para corrigir a premissa de observabilidade do teste
mantendo provas reais de tenant/binds e demais obrigações. Não habilitar exposição
de params na produção só para passar, não tolerar outro SQLSTATE nem reduzir
oracle/cleanup. Nada foi editado aqui; outro run não está autorizado por este record.

## Evidência parcial que permanece parcial

Counters diretamente retidos: authorize1/work0/acquire1/release1/discardTrue1,
mesmo client preparado, end1/remove1. São observações públicas, **não conclusão de
todas as assertions seguintes**. O campo de counters `sqlstate` ainda vazio é
inicialização do teste: sua atribuição ocorre depois da assertion falha; não
contradiz o42602 capturado diretamente nos facts da causa.

Substituição, query de ausência de P0, controle B e oracles posteriores não foram
alcançados. Flags iniciais false/zero desses campos não são resultados negativos
do banco. Oracle fechado confirmou18 tuplas antes da unidade falha; nenhum
counterproof de mutação foi executado. Histórico4 IDs completos/15 não alcançados
da primeira matriz não foi reclassificado nem repetido.

## Cleanup e ledger

PG18.6/Docker29.6.1, imagem pinada original e role fixture_app sem superuser/
BYPASSRLS/membership/ownership. Subpool setter created1/acquire3/release3/remove1,
poolEnded:true; host Pool terminou com leases0, clients0, errors0; nenhum Pool
não confirmado. PIDs PG registrados: host138/preparado167; a verificação específica
pg_stat_activity de P0 não foi alcançada. Remoção do container elimina os backends;
não se inventou consulta PG posterior.

Driver PID46753 e child PID=PGID46758 ausentes; groupEmpty:true, sem timeout,
signal ou escalation. Não se reivindica grupo próprio para o driver nem IDs
individuais de cada compiler/Docker process; nenhuma repetição para metadados.

Container `e44e91feacb47dcf277a1f2338f901ce016f0446f77998491043a4ae53f2b14a`
e rede `6492d40d1ae959f41e6d3064f8cfa9f32f09ebce8b4f0c01812c5966f067b6ae`
ausentes por conferência independente exata; porta56336 sem listener por lsof.
TMP/deps/adapter/recibo próprios removidos após arquivamento, com ausência conferida
na mesma execução. Nenhum rescue converteu erro em sucesso.

[JSON](evidence/011-setter-diagnostic-validation.json) registra cada comando/motivo:
metadados/delta/captura física exit0; prepare0; auditoria pré-runtime0; **uma execução
focal1**; leitura do raw0; verificação independente/inventários0; arquivo e cleanup
final0. Nenhuma falha própria nova, rerun, instalação ou escrita fora dos dois
records autorizados. Parent/triagem/review4a076/raw0bbc continuam imutáveis.

HIGH OLD/NEW, AC3 oculto não aceito, G4/G5 e Done **não aprovados**. Memória
consultada: **sim — FINALs/review anterior e contexto coordenador reaproveitados;
sem MCP midtask/subagente**.
