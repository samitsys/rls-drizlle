# Q5 — Doctor D2/T3 após captura Q3

**Veredito: FAIL.** Admissão focal **nativo0/zero diagnósticos**; units **257 PASS /193 FAIL**, sem skips/cancelamentos. Integração conectada **BLOCKED_BY_UNIT_FAILURE**, não executada. Story016/status/registro permanecem intocados.

QA independente, sem subagentes ou source fixes. Motivo novo: seis fontes D2 e quatro testes T3 congelados após evidência real Q3. Não é repetição de Q1 nem recaptura Q3.

## Finding consolidado

### Q5-TEST-001 — HIGH — projeção T3 de collations não corresponde ao contrato D2

**Owner: T.** Path: `packages/tenancy/tests/context-doctor.test.ts:205–211`; falhas em `:316` e `:441`.

T3 projeta **todas as cinco collations** do catálogo bruto Q3 em `catalogIdentity.collations`. O contrato/query D2 seleciona **somente `pg_catalog/default`**:

- `packages/tenancy/src/cli/catalog.ts:125–131`: `WHERE n.nspname='pg_catalog' AND c.collname='default'`.
- `packages/tenancy/src/cli/doctor.ts:277–283`: projeta as linhas dessa consulta.
- `packages/tenancy/src/cli/policy-identities.ts:176–184`: registry exige exatamente a tupla default/OID100; `:203–225` compara multiconjuntos exatos.
- `packages/tenancy/src/cli/context-policy-profile.ts:161–164`: identidade sem correspondência retorna `unsupported/POLICY_IDENTITIES_UNSUPPORTED` antes de procurar template/deparse.

As quatro sessões Q3 contêm OIDs **100,950,951,962,963** (`default,C,POSIX,ucs_basic,unicode`). A projeção independente da seleção SQL deixa exatamente uma tupla em todas elas:

```json
{"oid":100,"namespace":"pg_catalog","name":"default","provider":"d","encoding":-1,"deterministic":true,"locale":null,"collate":null,"ctype":null,"rules":null,"version":null}
```

Ela coincide com a tupla requerida D2. Os quatro registros suplementares não fazem parte da consulta de produção; `unicode` inclusive tem version diferente entre lanes (`153.136` Alpine /`153.120` Debian). Não se deve ampliar/relaxar o registry para tornar o teste verde.

**Efeito observado:** os192 positivos (48 por sessão ×4) falham na primeira assertion de eligibility, recebendo `unsupported/POLICY_IDENTITIES_UNSUPPORTED` em vez de `eligible/POLICY_DEPARSE_ELIGIBLE`. O teste de reordenação também recebe unsupported em vez de recognized. Nenhum desses192 testes chega à assertion de reconhecimento ou ao witness positivo `catalogPolicies`/deparse.

**Fix mínimo solicitado, não aplicado:** no `capturedIdentity` T3, projetar independentemente da captura a seleção declarada `pg_catalog/default`, checando cardinalidade1 e seus campos. Preservar o catálogo bruto completo e o witness de cinco linhas; não importar constants do produto como expected. Antes dos negativos contextuais, comprovar que o baseline não mutado é elegível/reconhecido. Não alterar source D2, Q3 ou flags para contornar a falha.

**Limite causal:** a divergência de cardinalidade prova uma causa suficiente de rejeição. Não foi aplicado filtro experimental, source fix ou replay para afirmar que essa é a única divergência restante ou que o matcher passará após a correção.

**Contraprovas parcialmente mascaradas:** os testes de identity drift, dependências e bytes SQL partem desse baseline já rejeitado. PASS com zero deparse/unsupported não comprova isoladamente o guard/mutação pretendido, porque a identidade pode barrar o fluxo antes dele. O lote preservado não aprova integralmente os guards contextuais nem ausência de normalização no matcher V2. A regressão V1 abaixo tem evidência própria, separada.

## Resultado por root real emitido

| Root | Testes | PASS | FAIL |
| --- | ---: | ---: | ---: |
| `tests/context-doctor.test.ts` |276|83|193|
| `tests/doctor-deparse.test.ts` |42|42|0|
| `tests/doctor-profile.test.ts` |123|123|0|
| `tests/inventory-v2.test.ts` |9|9|0|
| **Total** |**450**|**257**|**193**|

Executados em uma única invocação Node26 `--test --test-reporter=tap --test-concurrency=1` com os quatro arquivos ESM frescos. Exit nativo dos units **1**, signal null; stdout339933 bytes e stderr vazio. O raw preserva todos os nomes/resultados, mensagens, locais e stacks.

V1:123 testes passaram, incluindo os replays históricos013, bytes exatos e multiconjuntos. O root de deparse passou42 testes, incluindo inspeção dos cinco templates metadata-only D2; isso não é trace do child em PostgreSQL. Parser V2 passou9 testes com múltiplas assertions de limites/shape. allOf4–16 permanece parser-valid/unsupported esperado; esses PASS não habilitam suporte a conjunções4+.

## Snapshot e admissão

- Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; TypeScript/native7.0.2, pg/@types8.23.1, RC.5 exata, @types/node26.6.6.
- Cópia física nova, sem reutilizar source/emissão D1. **29 fontes**:13 CLI completos, quatro roots unitários, `doctor.integration.ts`, runtime childroot predefinido `postgres-harness.integration.ts`, helpers completos e root/core transitivo. Nenhum import Drizzle/Nest foi necessário; nenhum transitivo foi excluído para ocultar diagnósticos.
- **46 inputs**: fontes, configs/manifests/lock, docs frozen, JSON Q3/histórico013 e fixtures JSON/SQL referenciadas. Topologia preservada `packages/tenancy/{tests,.test-dist/tests,.test-dist/src/cli}`; fontes TS de inspeção por URL também copiadas. Q3 mantém1230950 bytes/hash `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8`.
- D2/T3/Q3 reports conferidos nos hashes fornecidos; seis sources D2, quatro T3 e helper F2 `870162f3d9cfacc43ad113fff4e5ebcca05a0fe0c67ccb47eee9c34f725b7e1c` conferidos. Todos46 inputs iguais antes/cópia/depois/runtime/fechamento.
- `node_modules` físico:9807 arquivos, mesmo digest agregado antes/cópia/depois, três symlinks com realpaths internos ao snapshot. Sem install/deps novas/config pessoal.
- Config focal `rootDir:'.'`, `outDir:'.test-dist'`, lista completa de fontes; estende cópia integral de `tsconfig.base.json`. **strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true, skipLibCheck:false, NodeNext/ES2024 intactos. Sem waiver G3.**
- Uma compilação: `node node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.q5.json --pretty false --listFiles --listEmittedFiles`: **exit0, zero diagnósticos,241 arquivos listados,29 JS frescos**. Receipt próprio focal; não receipt009/artefato017.

## Integração e limites de segurança

O grafo conectado completo foi admitido desde a primeira compilação, mas **nenhum runtime conectado foi autorizado após falha nos units**. Zero dos37 casos PG013, zero dos24 casos V2 (12×2lanes), zero baseline de cinco tabelas, zero wrong-password, zero child CLI doctor conectado, zero Docker/SQL/cliente/pool. Nada disso foi contado como skip ou PASS.

Não executados: coleta Q3 novamente,68 offline Q1, common gates em autoria F3, wrappers009, instalado/consumer/build/exports, HTTP/executor015. Os três arquivos F3 ativos não foram lidos. Não foi investigado/alterado o estado Q4/T-F2/I-F3.

Persistem as lacunas T3 de trace integral do SQL do child, execução de função custom e cancelamento conectado determinístico; zero-deparse em seam privado não resolve essas lacunas. **Sem AC7 completo, suporte universal, PASS G3/G4/G5 ou story Done.**

## Execuções, falha própria e cleanup

1. **Preflight de proveniência:** o leitor inicial interpretou uma tabela histórica D2 como paths CLI; parou antes de criar snapshot/compilar. **Falha própria de parser**, não finding de produto. Correção apenas da leitura da seção de hashes, com diagnóstico normalizado preservado. Nenhuma compilação repetida.
2. **Admissão única:** motivo novo D2/T3/F2; nativo0 acima.
3. **Units únicos:** novo matcher/goldens; lote450 completo, exit1. Sem retry, filtro experimental ou loop de correção.
4. **Análise estática do mesmo material:** seleção SQL/default comparada às quatro sessões Q3, sem chamar produto/PG novamente.
5. **Fechamento/arquivo:** hashes finais e29 outputs registrados; supervisor aguardou close/drain e ausência do grupo owned **31753**. Timeout120s, TERM/grace1s/KILL/killWait5s e grupo POSIX detached preservaram as barreiras do supervisor existente. Nenhum timeout, sinal ou escalonamento necessário.

Snapshot/home/tmp e diretório mkdtemp **Q5 inteiro** removidos, com ausência verificada em **2026-11-05T22:56:25.412Z**:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/q5-doctor-FTKy8E`.
Nenhum recurso compartilhado removido; zero recursos Docker criados. Logs/receipts/scripts QA foram arquivados nos três paths permitidos, sem depender de temporários retidos. Históricos Q1/Q3 intocados.

## Evidência e encaminhamento

- Receipt: [016-doctor-captured-review.json](evidence/016-doctor-captured-review.json).
- Raw completo: [016-doctor-captured-raw.json](evidence/016-doctor-captured-raw.json), **614148 bytes**, SHA-256 `4eeebdde47f293012a06ab1440adfa27af308b79c0618ec36b7adc6f8592e0fe`. Inclui compilador, TAP,450 resultados, proof das tuplas, hashes de inputs/outputs, supervisor, cleanup e scripts QA; sem credenciais/DSN de execução.

Parada no primeiro gargalo consolidado. Devolver Q5-TEST-001 ao owner T; eventual revisão exige delta/finding novo, não recaptura Q3 ou relaxamento do produto. D2 reconhecimento positivo e integração conectada continuam pendentes.

Memória consultada: **sim, reaproveitada** do coordenador e Q1 (guard pré-deparse013 e instrumentação de snapshot rigoroso); sem reset de história, nova busca ou consumo de handoff alheio nesta Q5.
