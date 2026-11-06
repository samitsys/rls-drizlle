# 011 — Setter corrigido e primeira seleção15

**SCOPED_SQL_SELECTIONS_COMPLETED — não G4/G5 PASS.** Setter concluído; depois,
seleção15 concluída no mesmo artefato admitido: **1 + 41 markers reais**, sendo
15 IDs distintos no segundo modo. Nenhum finding novo. AC3 oculto/HIGH/Done
continuam fora desta entrega.

## Review exclusivo do delta

FINAL `011-setter-params-test-fix.json`:
`ea57bcefcaa20e31bb697d63da2f67c3f032a2b704e81f5aac2f96715b7a8241`;
manifest `7f37d2658dda929d90335dc338834df8b2c07975e761307df86c2b9e56446925`;
integração, 947 linhas:
`953e612c6480cf164d0ed14d2790955cda70f7ffb0ca6b88ba5ef06c44f5c964`.

**STATIC_DELTA_ACCEPTED_BY_HASH**, sem reabrir capture/corpos já revistos:

- Setter troca só a premissa de params por `assert.equal(error.params, undefined)`;
  outras40 assertions, quatro oracles e cleanup permanecem. Default false do pin
  fundamenta a expectativa, sem habilitar paramsInErrors na produção.
- Capture aceito é byte-idêntico;90 marcas/linhas conferem. Fora de mapa/main e da
  única assertion, bytes iguais ao parent d0dfa906.
- Selector aceita somente os dois modos exatos; inválidos/ausentes/extras falham
  antes de Docker. A lista15 é V4 menos **exatamente** quatro IDs AUTH/CTX históricos
  e setter; mantém AUTH03-UUID-CANONICAL-REJECT.
- Modo15 preserva ordem/argumentos de semantics/reuseAndLimits nos três profiles,
  três counterproofs e oracle final. Flags distinguem seleção, markers e conclusão;
  complete/sqlSubsetCompleted false e exit não zero em ambos os modos.
- Prova causal da KEY permanece; VALUE continua exigido no controle B e nos casos
  A/B/C reais. Não se afirma recuperar os params A do erro privado.

Front/repeatDecision previamente registrados pelo coordenador, somente lidos:
`sql-setter-and-remaining15-validation` / `setter-params-fix-then-first15`.
Repetição do setter justificada pelo finding real, não por formato/metadados.

## Freeze/admissão única

Snapshot físico completo, **41 TS**, configs/scripts/fixtures/deps reais, produção
NEW5 `b1d00b5d…875d6ab`, TestV4 `68f070…c4face` e só integração953e substituída.
5.715 arquivos físicos de dependências, três links internos; sem WIP/staged alheio,
.env, instalação, fonte/import/negativo omitido ou outputs raiz.

Node26.13.0/TS7.0.2/Drizzle1.0.0-rc.5/pg-types8.23.1; pipeline009 inalterado:

| Fase, uma preparação | Resultado |
| --- | --- |
| Full, 41 TS/grafo660 | native1, exatamente7 tuplas, zero novas |
| Target, 38 TS/grafo657 | native1, mesmas7, zero novas |
| Negativos009 removed/repaired | native1/1,16 erros esperados em cada |
| Emissor condicionado | native2, mesmas7,38 outputs |
| Wrapper | 0 / WAIVER_APPLIED, **não tsc PASS/G3 integral** |

Os21 negativos de implementação e flags strict/EOPT/skipLibCheck:false permanecem.
**5.776 inputs/38 outputs** conferidos antes/depois de cada modo. Um recibo/artefato,
nenhum novo TSC/prep entre os modos:
`e4abaf2bae8fbd362eb3d47ffeb27a0398ddb622057298e520d2150208d88b9e`.

Adapters reutilizam exatamente o controle previamente validado, mudando somente
literal fechado do modo e nome do record próprio. Usam leaseAsync/verifyReceipt/
superviseRuntime009 existentes, sinais antes da lease e grupo/deadlines originais.
Cada modo tem child/grupo e fixture próprios. Sources/argv/cwd/UTC/receipts/raw no
[JSON](evidence/011-setter-and-remaining15-validation.json).

## Setter: resultado realmente concluído

`--case SQL01-SETTER-FAULT`, uma vez:

- focalAssertionsCompleted/focalCaseCompleted **true**; selectedUnconfirmedCases vazio.
- Assertion de **params ausentes validada em runtime**, sem serializar seu conteúdo.
  Query do setter, causa42602/message/detail e todas as assertions subsequentes
  concluíram; erro esperado não foi transformado em finding.
- authorize1/work0/acquire1/release1/discardTrue1, mesmo client preparado,
  end1/remove1. P0 **163**, substituto **164**; pg_stat_activity confirmou P0 ausente.
- Controle B com metadata/tupla exata, quatro oracles18 e fechamento confirmados.
- TEST011-SETTER-PARAMS-01: **CLOSED_BY_SCOPED_RUNTIME_AND_HASH953e612c**.
  A produção não foi modificada para expor parâmetros.

Subpool setter: created2/acquire5/release5/remove2, end confirmado. Só após verificar
flags, ausência de recursos, grupo encerrado e recibo intacto, o segundo modo foi
iniciado. Sem erro de captura/truncamento/dropped.

## Primeira seleção15: resultado por profile

`--case SQL_REMAINING_15`, uma vez, sem executar setter/authorization novamente:

| Profile | Markers realmente concluídos |
| --- | ---: |
| TEXT | 13 |
| UUID | 14 |
| override | 14 |
| **Total** | **41 markers / 15 IDs distintos** |

remainingStarted/remainingWorkCompleted/remainingAssertionsCompleted/
remainingCaseCompleted **true**; selectedUnconfirmedCases vazio. As12 entradas
before/after comprovam os seis calls nos profiles em ordem. Nove witnesses reais
de descarte (dirty-same/dirty-other/work, cada profile), cada um com acquire/release/
discard/end/remove1 e substituição distinta.

Concluídos os IDs de SELECT/RQB/raw/A-B-C, writes/upsert/bulk/atomicidade, rollback,
savepoint106/107/RETURNING, timeouts, privilégios, UUID/override, max1 A→B→A,
preflight sujo, work falho→B, max2 overlap e limites de handles/root/GUC, conforme
as assertions congeladas. Os testes de SQL/GUC confiável demonstram **limites**,
não proteção automática contra callback hostil/handles retidos.

O loop fonte fechado de **dataset/missing-row/policy** retornou das três chamadas
awaited, depois do qual o oracle final18 concluiu e remainingWorkCompleted foi
marcado. Raw fornece counterproofDetected:true, não um contador por mutação;
essa contagem3 deriva do fluxo imutável concluído, não de trace SQL inventado.

Em ambos os modos: **child1/adapter1 preservados**, complete:false e
sqlSubsetCompleted:false por escopo parcial. Não são falhas adicionais nem foram
normalizados para zero. Os quatro AUTH/CTX históricos de0bbc não rodaram agora;
mantêm proveniência separada para eventual agregação QA por hash.

## Cleanup por modo e fechamento

PG18.6/Docker29.6.1, imagem pinada original; login direto fixture_app não privilegiado,
sem BYPASSRLS/membership/ownership. Pools host/subpools com end confirmado, leases0,
clients0, erros0, nenhum Pool não confirmado. No modo15, seis subpools:
created/remove **21/21**, acquire/release **78/78**, sem deadline/rejeição de end.

| Modo | Driver PID | Child PID=PGID | Porta, sem listener |
| --- | ---: | ---: | ---: |
| setter | 924 | 934 | 59226 |
| remaining15 | 3478 | 3544 | 59319 |

Conhecidos PIDs/grupos ausentes, sem timeout/sinal/escalation. Não se afirma ownership
do grupo dos drivers nem PID individual de todos os compilers/Docker processes;
subprocessos foram aguardados pelos instrumentos existentes, sem rerun de metadados.
Container/rede de cada fixture ausentes, também conferidos por filtros exatos:

- Setter: container `824935da3ba010fff74ec6b8aa0c30669694862a1887c268b132323c796a9a99`;
  rede `95a9325a61dde53b14dc9107e875a0dd9e3d8e9758a27f7785674146bd0efd7b`.
- Remaining15: container `953c2646c656dfae051862826c04f77c23fd51df0d2d94375e9ee070e6264917`;
  rede `a907056a12473f603553979103a6e3a0a66d36322776b643d3fe98036fc30354`.

TMP/deps/adapters/recibo/outputs privados arquivados e removidos com confirmação
de ausência na mesma execução. Nenhum rescue, recurso de outro owner ou output
raiz usado. Nenhuma fonte/candidate/record antigo/story/config/manifest/coord editado.

Ledger no JSON: review/dados/snapshot0; prepare0; auditoria0; setter1; verificação
condicional0; remaining15_1; leitura/verificação0; arquivo/cleanup0. Uma admissão,
dois modos no máximo, nenhum retry/falha própria nova. Sem suites26/445/PG19/gates
raiz, instalação, MCP midtask, subagente ou novo supervisor.

**HIGH OLD/NEW, AC3 secundário oculto não aceito, G4/G5 e Done não aprovados.**
Memória consultada: **sim — FINALs e resultados/reviews anteriores reaproveitados**.
