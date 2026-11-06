# QA independente — Story 006

**Verdict: PASS da investigação delimitada.** AC1–6 atendidos; nenhum finding
acionável. **InReview → Done**. Revisor: **Quinn (@qa), GPT-6.1 Sol**, execução
independente do autor do probe. Data: **04/11/2026 UTC**.

Não é PASS de compilação Drizzle, G3 integral, G4/G5, biblioteca integrada, suporte
ou RLS. A story permite concluir uma investigação tecnicamente falha e fielmente
documentada. Não é necessário waiver de QA para aprovar esse recorte investigativo.

## AC por AC

| AC | Resultado | Evidência auditada |
| --- | --- | --- |
| 1 — Descoberta | Atendido | Registry oficial preservado antes do install, URLs/UTC/dist-tags/metadata integral da versão, publicação, exports e integridades. Doze pins conferem com manifest, lock e manifests instalados. Drizzle RC.5 exata; latest estável 0.45.4 apenas descoberta. Demais latest estáveis iguais a 003. Não houve refetch nesta revisão. |
| 2 — Sandbox/install | Atendido | Sandbox próprio fora do workspace; Node absoluto v26.13.0, darwin/arm64, npm11.20.0. Env allowlist, HOME/cache/TMP e configs user/global vazios distintos. Fornecido/observado separados; extra `__CF_USER_TEXT_ENCODING` sem atribuição. Install e ci normais exit0, engines estritos/scripts habilitados; manifests/locks antes/depois íntegros. |
| 3 — Mínimos estritos | Atendido | 20 showConfig estritos NodeNext, skipLibCheck=false/noEmit; 25 registros de compiles/grafos integrais, incluindo cinco traces. Root/node-postgres/driver exit1, três upstream/zero locais. Nest isolado exit0. Root adicional, sem comparação histórica inventada. |
| 4 — Candidata/negativos | Atendido | 20 fontes/configs003 byte a byte, candidata access+metadata preservada. Baseline nativa/candidata falha com 11/19 locais; três TS2578 originais não ignorados. Adaptação pública RQB v2 documentada, diffs/snapshots/correções próprios preservados. Asserts e 6/9 directives conservados; cópias negativas retiram somente directives. Rejeições finais 6/1/9 locais, readonly TS2540; import inválido TS2307 local. |
| 5 — Oracle/proveniência | Atendido | 68 registros completos conferidos com índice/hashes; todos os diagnósticos dos 25 compiles reextraídos, incluindo mensagens multilinha, origem/posição/código. 640 conteúdos SHA256/bytes e 1.164 inputs de grafos atuais conferidos. Comparações equivalentes 003 e cadeias SingleStore auditadas, sem executar instrumentação preservada. |
| 6 — Conclusão por superfície | Atendido | Relatório separa aquisição, compile original/adaptado, Nest e runtime. `R34-runtime-v2` exit0 somente importa APIs/gera SQL com mock, sem Pool construído/conectado ou query; oracle anterior exit1 preservado. Não afirma compatibilidade, DB/RLS, consumer do produto ou benchmark. |

## Resultados técnicos preservados

| Superfície | Exit nativo | Upstream / locais |
| --- | ---: | --- |
| Install / ci normais | 0 / 0 | Não são compilação |
| Root, node-postgres, driver mínimos | 1 | 3 / 0 |
| Nest isolado | 0 | 0 / 0 |
| Consumidor original / candidata original | 1 / 1 | 3 / 11 e 3 / 19 |
| Nativo / candidata `adapted-v2` | 1 / 1 | 3 / 0 |
| Negativos nativo / metadata / candidata | 1 | 3 / 6, 3 / 1, 3 / 9 |
| Import público inválido | 1 | 0 / 1 |
| Runtime final: import/geração SQL sem DB | 0 | Não é compilação ou execução SQL |

Os três diagnósticos positivos finais, relativos a `node_modules/drizzle-orm/`:

| Path:linha:coluna | Código | Mensagem literal |
| --- | --- | --- |
| `singlestore/driver.d.ts:8:47` | TS2307 | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts:9:60` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts:9:79` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

Conferidos nas saídas brutas e nas posições dos imports das declarações. `mysql2`
é peer opcional. O root alcança column-builder → singlestore-core → driver/session;
driver pg alcança a mesma cadeia. Não há necessidade runtime de outro driver
demonstrada. Exports da RC usam `.` e wildcard público `./*`, incluindo os subpaths
testados; não se exige inexistente chave explícita por driver.

A documentação preservada cita RC.5, remoção de RQB v1 dos drivers, `defineRelations`,
`relations` e generics `AnyRelations`. As fontes públicas e declarações instaladas
sustentam as adaptações. Diffs mantêm o corpo dos asserts; não introduzem `any`,
cast de escape, patch, shim ou supressão nova. A interface proposta continua
compile-only, não executor implementado. SQL raw/prepared/nesting tipados não
demonstram sua proteção em runtime.

Comparação própria com os equivalentes S11/S12/S14/S15 de 003: conjuntos completos
de 70 tuplas upstream antigas versus três atuais, zero tuplas idênticas. Os deltas
de grafo por superfície constam da evidência QA; não se afirma “67 bugs corrigidos”.
O root não tem equivalente 003. As falhas próprias `adapted/` e do primeiro oracle
runtime não foram apagadas nem atribuídas a Drizzle.

## Histórico versus política vigente / dependências reais

- O corpo 006 descreve a autorização histórica probe-only, não a política atual.
  **ADR 0004** posteriormente autoriza **`drizzle-orm@1.0.0-rc.5` exato** como alvo de
  desenvolvimento/integração; não pede nova autorização para esse pin.
- **ADR 0005** aceita somente as três tuplas exatas acima nesse pin. Remove esse
  impedimento ao avanço integrado, **não** converte exit1 em tsc PASS. Outro
  diagnóstico/local/posição/mensagem bloqueia normalmente; 70 erros da 0.45.4,
  TS2578 e quebras locais originais não são aceitos.
- Não há dependência real de corrigir esses três imports upstream antes de iniciar
  a implementação autorizada. Há dependência real de story de integração própria,
  contratos e validação de inferência/negativos, engines, build/declarations/exports,
  biblioteca integrada e pacote instalado em consumidor. **G3 restante PENDING e
  obrigatório; G4/G5 sem waiver**. PostgreSQL real/role efetiva e Nest/HTTP/consumer
  não podem ser substituídos por estes probes ou pelos testes do core.

## Preservação e gates reutilizados

Os 36 paths históricos têm mapas before/after/final idênticos na janela do probe.
Hoje 34 continuam iguais; AGENTS/README mudaram por política/documentação posterior
e regras de coordenação atuais. Essas mudanças não foram revertidas nem atribuídas
ao executor 006. Relatório/evidências006 e baseline003 mantêm seus hashes. Não há
afirmação de rastreamento de toda a árvore sem Git.

O fan-in `003-005-wave-fan-in.json` permanece **não reutilizável**: o input
`verification-corpus.test.ts` diverge de sua baseline. Não foi apresentado como verde
atual. A pendência então descrita em 006 foi atendida por execução posterior do core
em cópia isolada, preservada em `008-gates.json`, sem reescrever o histórico006.

Reutilização QA: quatro logs integrais em `008-docs-ifTpeC/gates-full.json`, digest
**`2eaa64ae1c88cb7b780249612ab8e1aa49f206cd397503648547292a16e3d859`**,
11 registros com argv/cwd/UTC/exits/stdout/stderr e hashes conferidos. **32 inputs
pertinentes** ainda coincidem com checkout e cópia. Execução histórica de
**18:50:16.449660Z–18:50:21.945454Z**, Node26.13.0: lint/typecheck/test/build exit0;
**179 tests, 179 pass, zero fail/cancelled/skipped/todo**. Reutiliza-se também a
auditoria independente008 da atribuição da cópia/tooling; não se repete essa investigação.

Não executei gates do core nem alterei seus outputs. Esses resultados cobrem apenas
o core independente/harness/corpus privados, não tipos ou integração RC. Logs
completos dependem da retenção do TMP identificado; snapshots006 permanecem nos
artefatos versionáveis locais.

## Execuções desta revisão

Todas as chamadas abaixo foram Python read-only, com cwd na raiz. Consultas MCP de
memória e leituras de arquivos não executaram probe ou gate. Os IDs são desta
revisão, distintos dos IDs históricos R/S.

| # | Comando/objetivo | Exit | Motivo/classificação |
| --- | --- | ---: | --- |
| 1 | Python inline: estrutura JSON/índice de comandos/hashes | 0 | Descoberta do formato e proveniência |
| 2 | Python inline: schemas/snapshots/fan-in/gates | 0 | Seleção de evidências pertinentes |
| 3 | Python inline: fontes/instrumentação/diffs/runtime | 0 | Revisão manual dos contratos e efeitos |
| 4 | Python inline: diagnósticos brutos/gates008 | 0 | Preparação do oracle independente |
| 5 | `python3 docs/qa/evidence/006-independent-audit.py` | 1 | **falha própria**: remoção de directive incompleta no verificador QA |
| 6 | Python inline: diff de directives/schema do log008 | 0 | Diagnóstico da falha própria, sem editar inputs |
| 7 | Python inline: campos reais do log008 | 0 | Ajuste de leitura do schema QA |
| 8 | Mesmo auditor próprio | 1 | **falha própria**: presumiu aspas simples nos imports upstream |
| 9 | Python inline: linhas/colunas reais upstream | 0 | Diagnóstico da falha própria |
| 10 | Mesmo auditor próprio | 0 | Validação integral em 19:39:26.623936Z–19:39:28.541228Z |
| 11 | Python inline: comparações/trace/exports | 1 | **falha própria**: presumiu export explícito em vez do wildcard |
| 12 | Python inline: wildcard e assinaturas públicas | 0 | Conferência corrigida; probe intacto |
| 13 | Python inline: comparações equivalentes003 | 0 | Contraprova por tuplas completas e grafos, não só contagens |
| 14 | Python inline: fontes/documentação públicas preservadas | 0 | Proveniência da adaptação, sem rede |
| 15 | Python inline: hashes finais, JSON, fences e reconstrução da story recebida | 0 | Pós-edição QA; preservação exata fora de QA Results/Status/Change Log, às 19:43:22.568443Z |
| 16 | Python inline/PyYAML: schema do gate, referências, digests e status | 0 | Pós-escrita do gate; reviewed_revision e evidence_sha256 conferem |

Não houve nova rodada de QA, retrabalho de prompt, install/ci, rede de aquisição ou
escrita, DB/Docker, SQL executado, pack/consumer, publicação, Git ou CodeRabbit.
CodeRabbit **não executado**, não clean. `/Users/satanare/RTK.md` ausente. Nenhum
recurso de teste adquirido por esta execução; nenhum resíduo novo a limpar.

## Artefatos e revisão identificável

- Review: `docs/qa/006-drizzle-rc5-validation-review.md`.
- Gate: `docs/qa/gates/006-drizzle-rc5-validation.yml`.
- Evidência: `docs/qa/evidence/006-independent-verification.json`.
- Instrumento QA read-only: `docs/qa/evidence/006-independent-audit.py`.
- Story: apenas Status, entrada QA Results e linha de Change Log alterados; ACs,
  checklist concluído, File List e registro do executor preservados.

Hash da story recebida InReview:
`36b75f8e21c2539be4aa880856fec4eb06fc45f1b910625005914c7ef797d713`.
O gate identifica por `reviewed_revision` os bytes finais da story após QA, sem
digest autorreferente nela. Hashes dos demais inputs estão na evidência própria.

**Memória consultada: sim** — briefing/handoff list/query em `Nortrez/rls-drizzle`;
sem handoff pendente, único hit é o registro desta conversa. Reaproveitado o resumo
do coordenador e os artefatos locais; nenhuma redescoberta remota ou nova decisão.
