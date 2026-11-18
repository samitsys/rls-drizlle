# QA014 — Cinco deltas Test2 e primeira rodada integrada

**FAIL_INTEGRATED_GATES_BLOCKED — 05/11/2026.** Quatro findings Test2 resolvidos
somente no recorte estático; **F014-T2-03 permanece pendente** porque sua nova
correlação não compila. Quatro findings novos de gates, em lote. **Nenhum teste
runtime executado; nenhum candidato, build, pack ou G5 aprovado.**

Evidência autocontida, incluindo raw stdout/stderr, argv, tempos, identities,
diagnósticos integrais, diffs e cleanup:
[`evidence/014-test-delta-integrated-gates.json`](evidence/014-test-delta-integrated-gates.json),
SHA-256 `8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed`.

## Freeze e reuso

Frente `local-candidate-test-delta-integrated-gates`, revisão independente dos
autores Test2/Dev3. Sem subagentes, autofix, retry ou edição de fonte/config/story/
ledger/plano. Revisão estática integral de Dev3 pertence ao outro QA; nesta frente,
somente os locais apontados pelos gates foram examinados.

| Binding | SHA-256 |
| --- | --- |
| Fixes Test2, JSON | `23f8c1e0de36ab08cf840f80cfa4789a5b2b6ca6e73b8af8b93587de0a6a5b50` |
| QA estático anterior, reutilizado fora dos cinco deltas | `f81e3a37c0e904a70080fd5f40eb7db059f6a235b3840c70e35606a4ae2a5278` |
| Dev3 FINAL, JSON | `01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507` |
| `tests/package-content.test.ts` | `b39619c79a5233b807f57bc57a75e7075512f912e5cbc8e3610d38f61d668f16` |
| `tests/installed-consumer.integration.ts` | `dd0d9d501568f87b78bc7bb91927b5b48f8dd8f0de0a8e19d4be18dfdfc6274d` |
| Sources79 | `4c6b419e34f3f17a50f33608d47aab5227e744823b6eb0bcc407aa27e82dc70f` |
| Dependências físicas9810 | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |
| **Freeze combinado** | **`7a85d179bc1685d3c50e7edcd6ea45ecce757305a5c590d4f7a0f1156f81d429`** |

Receita inversa reconstruída em RAM: ambos os fontes recuperam exatamente os hashes
de FINALc682; unified diffs integrais conferem com os dois digests anunciados.
Proteção70, manifesto próprio7 e templates11 conferidos independentemente antes
dos comandos. Sources79, templates11, identidade do package root e inventário
físico permaneceram idênticos depois. As9810 entradas são iguais às do QA012;
nenhuma instalação nova. Contratos2470/QA613/e388 e demais blocos do QA anterior
reutilizados, não redesenhados. QA012 não foi promovido a QA014.

## Disposição dos cinco findings

Todos partiram de `AUTHORED_PENDING_QA`. **RESOLVED_SCOPED abaixo é estático, não
teste PASS:** os positivos e mutantes integrais foram lidos, mas não executados.
Paths da tabela relativos a `packages/tenancy/`.

| Finding | Evidência do delta | Disposição |
| --- | --- | --- |
| **F014-T2-01 HIGH**, AC6 | Entry98–112/443–452: path completo/linha/coluna/código/hash da mensagem integral correspondem às sete tuplas autorizadas; conjunto único derivado, CLEAN0 separado. Projeção comparada aos dados completos do QA012/009. T014-F01/F05 têm reports integrais e mutações isoladas. | **RESOLVED_SCOPED** |
| **F014-T2-02 MEDIUM**, AC2/6 | Entry487: ambos os digests vinculados ao FINAL real `08b68ff3…d7976f`, não apenas entre si. T014-F02 altera somente os dois hashes para o mesmo digest estrangeiro. | **RESOLVED_SCOPED** |
| **F014-T2-03 HIGH**, AC3/4/6/7 | Entry377–407/522 agora correlaciona counts, PIDs únicos, WORKER e cada CLI/ROOT_SMOKE. T014-F03/F05 cobrem reports íntegros, zero/inflado, worker ausente, PID divergente/duplicado e bloqueio honesto. Porém a branch nova403:52 produz **TS2345**. | **AUTHORED_PENDING_QA**, bloqueado por F014-GATE-01; não fechar fix tipado inválido |
| **F014-T2-04 MEDIUM**, AC1/3/4/6 | Entry437/632 compara candidate receipt à PackAuthority já validada, passada pelo main real. T014-F04 muda apenas esse campo. | **RESOLVED_SCOPED** |
| **F014-T2-05 MEDIUM**, AC1/3/6/7 | Unit183–209/315–335: INIT inválido primeiro em control novo, positivo no mesmo estado, replay separado. Typeflag do primeiro membro anunciado com checksum refeito; checksum inválido no próprio byte153, sem mudar nome/inventário/payload. npm metadata/SRI recalculados. | **RESOLVED_SCOPED** |

Nenhuma promessa de mutation testing observado. Os34 grupos014 continuam
**autorados, NOT_RUN**, assim como os41 IDs instalados.

## Única rodada serial — resultados nativos

Cwd `/workspace/operator/dev/rls-drizzle`. Node absoluto
`/workspace/operator/.nvm/versions/node/v26.13.0/bin/node`, npm do mesmo PATH,
**11.20.0**. TS7.0.2 e native binary hash conferidos pelo009 original;
Drizzle **1.0.0-rc.5** e instalação/pins anteriores conservados.

| Comando, exatamente uma vez | UTC início → fim | PID/PGID | Resultado |
| --- | --- | --- | --- |
| `npm run lint` |20:35:26.469433 →20:35:26.791295 |95255 | **exit1**,4 warnings/0 errors; deny-warnings |
| `npm run typecheck` |20:35:26.814112 →20:35:28.956790 |95287 | **native1**,7 aceitos +2 locais; **BLOCKED** |
| `npm test` |20:35:28.991475 →20:35:30.938130 |95394 | **exit1**, pretest original bloqueou full checker |

Os dois checkers efetivamente executados — native e full do pretest — produziram
o mesmo conjunto de **9 diagnósticos**. Comparação das tuplas completas com as
sete previamente autorizadas: **3 TS2307 +4 TS2420 exatamente iguais**, incluindo
path físico/posição/mensagem integral. As nove mensagens completas também foram
confrontadas com o raw de cada subprocesso; não houve reexecução para metadata.

**Não é exact7-only nem WAIVER_APPLIED nesta rodada, muito menos TSC PASS:** os
dois erros locais tornam a admissão **BLOCKED**. Graph1173 inclui56 fontes e os
quatro arquivos `.types.ts`; strict/EOPT/noUncheckedIndexedAccess/noEmitOnError
true, skipLibCheck false, noCheck não habilitado, NodeNext e noEmit true.
Inferências/negativos permanecem no grafo. Os controles009 removed/repaired,
target checker e emissor **não foram alcançados**; não lhes atribuir resultado.

**Suíte runtime: NOT_RUN, contagem real indisponível**, não0/0 PASS, não530/530 e
não falha de um caso unitário. Ausentes RUNTIME_RESULT e resumo de testes. O pipeline
recusou antes do runner, conforme o contrato. Sem pretest extra nem testes focais.

## Novos findings consolidados

| ID / severity | Fonte e evidência nativa | Critério de correção |
| --- | --- | --- |
| **F014-GATE-01 HIGH**, Test2 | `tests/installed-consumer.integration.ts:403:52`, TS2345: `observed(result.observations)` recebe union BinFacts/CliFacts, mas a inferência exige Observation de BinFacts. Repete no pretest. | Narrowing discriminado válido, preservando cada correlação/process/count e API frozen; sem cast de credibilidade/supressão/relaxamento. Remover diagnóstico e executar positivos/mutantes em rodada futura autorizada. F03 continua aberto. |
| **F014-GATE-02 HIGH**, Dev3 | `tests/support/installed-consumer.ts:1023:3`, TS2322: `pendingCases` constrói array com CaseId amplo, sem preservar correlação da union CaseResult. Repete no pretest. | Construir variantes NOT_RUN honestas com discriminação válida e reasons preservados; sem cast amplo, novo contrato ou supressão. |
| **F014-GATE-03 MEDIUM**, Test2/Dev3 | `tests/installed-consumer.integration.ts:43:110` e `tests/support/installed-consumer.ts:285:75`:2 warnings `eslint(no-control-regex)`. | Preservar rejeição de controles/privacy e trim NUL/espaço TAR, eliminando warnings sem desativar regra nem remover proteção. |
| **F014-GATE-04 MEDIUM**, Dev3 | `tests/support/installed-consumer.ts:1641:104,1837:103`:2 warnings `eslint(no-unsafe-finally)`, throws em finally. | Composição explícita de falha primária/cleanup sem sobrescrever identidade, inclusive falsy; preservar drain/UNCERTAIN/ownership. Sem ignorar drain ou desativar lint. |

Os paths acima são relativos a `packages/tenancy/`. São findings de implementação/
gates; não falhas da instrumentação nem defeitos RLS demonstrados. O bloqueio
subsequente de emissão/runtime é consequência dos mesmos erros, não outro finding.

## Artefatos e cleanup

- Receipt test anterior `d07e739d…a5f5`, token
  `a6186fbf-5e66-4967-8132-5305bec191ca`: observado somente para proveniência,
  **não consumido como admissão014**. Revogado pelo pretest original.
- Tentativa atual009 `4eefd55d-4847-4767-8d58-81b23b0131a6`, full native1,
  wrapper1/BLOCKED. **Receipt fresco ausente; `.test-dist` ausente**.
- `.checked-typecheck.json` e `.checked-test-last.json` atuais retidos como evidência
  de bloqueio, não autorização. `dist/`60 arquivos preexistentes intactos e não
  consumidos. Build receipt preexistente stale, com inputs de manifests divergentes,
  intacto/não consumido; nenhum build foi executado. Lease/staging ausentes.
- Ambiente allowlist do coletor012, sem herdar `.env`, PG*, DATABASE_URL,
  NODE_OPTIONS ou tokens. HOME/cache/TMP/npm configs próprios no approvedTMP;
  stdin DEVNULL. Limitação original009 preservada: checker usa allowlist própria
  PATH/LANG/TZ e não expõe PID/PGID interno. Não inventados metadados retrospectivos.
- Cinco grupos identificados do coletor ausentes após wait; **zero sinais de cleanup**.
  Raw e npm logs arquivados no JSON antes de remover exclusivamente
  `QA014-test-delta-po_ztzs8`, dev16777233/ino109885391. TMP continha apenas cache
  Node no nível runtime. Ownership e ausência após remoção verificados na mesma
  execução. **Resíduos temporários próprios0; DBs/HTTP/Docker próprios0**.

Coletor e analisador preservados, prefixo014:
`evidence/014-test-delta-integrated-gates-collector.py` e
`evidence/014-test-delta-integrated-gates-analysis.py`; hashes no JSON. Não são
parser/classifier/verifier009 novos nem fontes usados pelos gates.

## Execuções, limites e parada

1. **finding/código novo:** regras, memória, records pinados, reconstrução dos deltas
   e reuso do reviewf81 fora deles; sem review Dev3 integral.
2. **finding/primeira rodada014:** freeze fresco e coletor012, identities Node/npm,
   três gates seriais uma vez cada, raw e cleanup na mesma invocação.
3. **finding/análise:** raw original, nove tuplas, locais apontados, artefatos e lote
   de findings; nenhum comando de produto repetido.
4. **falha própria:** leitura inicial do JSON omitiu `evidence/`; preview amplo de
   metadata truncou. Corrigidas apenas leituras, sem repetir gate ou classificar
   isso como defeito do produto. `/workspace/operator/RTK.md` ausente, sem substituto.
5. **finding/entrega:** dois records QA e fontes do coletor/analisador, sem escrever
   lifecycle/story/ledger/plano. Sem retrabalho de prompt, autofix ou subagentes.

**STOP:** não avançar a build/pack/G5 com este grafo bloqueado. Coordenador consolida
com o outro QA; nova rodada exige remediação e novo freeze/despacho. Não foram
executados SQL/HTTP/consumer/example014/install/ci/audit/rede/Docker, nem simulados
G5/candidato, publish/push/PR ou escrita consumidor externo. G4/G5 continuam sem waiver.

Memória consultada: **sim** — briefing/handoffs/query, QA012/coletor, QAf81,
FINAL23f8/01570 e limites exact7 reutilizados. Handoffs de sessões ativas alheias
não foram consumidos; nenhuma página/handoff novo foi criado.
