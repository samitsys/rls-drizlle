# QA014 — emenda validada; bloqueio na authority do artefato reutilizado

**BLOCKED_EXISTING_ARTIFACT_AUTHORITY_LINEAGE — F014-TPL-01 HIGH.**
Review restrito aceito; focal **44/44**, full **574/574**, build44/bin0755 frescos.
Os45 arquivos publicados coincidem byte a byte com o tarball124a6 anterior.
O consumidor real `--artifact` falhou em admissão de identity/authority antes de
qualquer INSTALL/TYPES. **G5 NOT_RUN;10→7 não comprovado.** Sem candidato aprovado.

## Delta8ece/2f1c revisado
- Dois sources9fad/f94a conferidos; inversão/direção dos edits recompõem exatamente
  os hashes0d9/2d5 e os bytes novos. Demais77 inputs do freeze79 preservados.
- Parentfe84 intacto e emenda2f1c fixados literalmente antes de parse/reconciliação.
  Exatamente dois manifests recebem apenas devDependency `@types/express5.0.6`;
  os outros9 candidatos permanecem byte-idênticos. Sem fallback ou override de hash.
- Copier real verifica todos11 antes do destino; FD bounded/O_NOFOLLOW/nlink1,
  metadados FD/named e parents checados. Schema/count/dup/targets/linhagem/delta
  semântico e bytes correntes rejeitados quando divergentes. Substituição/reversão
  original de `file:TGZ` preservada; helpers privados, não API pública do pacote.
- TPL01/02/03 executados no focal e full: reconciler/copier reais para três templates,
  delta semântico adversarial com hashes coerentes, arquivos/links/limites/11 inputs
  adulterados e rejeição antes de escrever. Cleanup das fixtures no próprio finally.
  Sem reabrir ENV/bin/maps/contratos/SQL/Nest/rootaudit; cosméticos não viraram gates.

## Execuções únicas — exits e tempos externos em segundos

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` |0|0,105524|26.13.0 |
| npm absoluto `--version` |0|0,284611|11.20.0 |
| Original009 prepare test |0|6,848984| Fonte mudou: preparação fresca obrigatória |
| Focal original package-content |0|4,779956|44/44,0 skipped/fail; runtime3,907s |
| `npm run lint` |0|0,373780| Uma vez após focal |
| `npm run typecheck` |**1**|3,003730| Exatas7, nenhuma inesperada |
| `npm test`, pretest original |0|41,102078|574/574; runtime32,825s |
| `npm run build` original009 |0|6,092167|44 outputs frescos |
| `verifyReceipt` test/build sob lease original |0|0,749250|52/44 admitidos |
| `npm run test:consumer --workspace=packages/tenancy -- --artifact ABS_TGZ` |**1**|3,654856| IDENTITY_MISMATCH; zero commands |

Focal é arquivo exato sob lease/receipt/cancellation/superviseRuntime originais,
não execução TS direta nem substituto do full.44 e574 são contagens observadas.
Fullgraph/strict/EOPT/skipLibCheck:false e16 negativos009 preservados nas admissões;
checker/full native1, emitter2. **Não TSC PASS nem G3 integral PASS.**23 negativos
instalados intactos, NOT_RUN. Sem receipt stale/manual ou chmod QA.

## Mesmo artefato publicado, authority diferente

22 JS +22 d.ts, zero mapas/danglingSourceMappingURL, exports ligados ao receipt.
Bin real0755/shebang e bytes preservados; demais outputs sem execute bits.
Comparação de todos45 membros TAR contra disco e build44 fresco passou; sem PACK.
Tgz33054 bytes/SHA-256 original:
`124a6b53057ac744340feb78ace70c255c880fdf8475142ca947ba4ad48e9205`.

**F014-TPL-01:** `artifactFor`, em
`packages/tenancy/tests/support/installed-consumer.ts:1405–1407`, exige igualdade
integral da `candidate-authority.json` histórica com a authority fresca do launcher.
`scripts/run-consumer.mjs:130–132` vincula a authority aos inputs e ao receipt inteiro.
Os dois campos divergentes são:

| Campo | Histórico | Fresco |
| --- | --- | --- |
| inputsSha256 | `feccfc6d…7dda1` | `de703966…279ad` |
| buildReceiptSha256 | `ba31b9c3…cbf35` | `40112859…69932` |

Somente unit/support diferem nos inputs; buildFiles44/compilerIdentity/package.json
permanecem iguais. A projeção read-only dos dois campos produz exatamente o digest
de authority do report nativo `57351b24…39461`; não é uma authority/admissão nova.
Hashes completos no [witness](evidence/014-template-provenance-authority-mismatch.json).
Wrapper-final FAILED/IDENTITY_MISMATCH, artifactIdentity não observada; **zero commands**.
Não alegar nova admissão pelo inspector nem compilação/diagnósticos Nest desta rodada.

**Decisão necessária:** autorizar como reconciliar o contrato existente de linhagem
integral da authority com inputs privados novos e TAR publicado idêntico. Isso é
proof admission, explicitamente fora da permissão de ignorar cosméticos/bookkeeping.
Não sobrescrever authority/identity/receipt históricos, fabricar prova ou fazer bypass.
Não foi inferida necessidade de novo digest apenas por records/documentação.

Core-only/Nest INSTALL/CI/TYPES/BUILD/runtime, CLI/PG/HTTP/oracles/exemplo: NOT_RUN.
Core0 anterior é histórico, não observação nova ou G5 global. Sem audit automático
nesta chamada nem audit manual/rootredo. Decisão de pin/G5 não foi isolada; G5zero
continua obrigatório. Preimages stdout/stderr TYPES não são retidos pelo runner:
projeções/message hashes anteriores preservados, sem texto inventado/segundo TYPES.

## Cleanup e rastreabilidade
-12 grupos collector/focal/full ausentes; supervisor confirma entry96970 vazio,
  sem escalation/deadline. TMP/HOME/cache/configs/control/transient/marker/lease/staging
  ausentes na mesma coleta; nenhuma fixture unit nova residual, uncertain:false,
  **resíduos temporários próprios0**. Dois reports retidos em `014-run-MgG7a7/retained/`.
- Collector executado uma vez. **Falha própria pré-execução:** inspeção de metadata
  buscou artifactIdentity na projeção errada; corrigida usando wrapper-final hashado.
  Analyzer corrigido reutilizado, enriquecido com comparação de digests do mesmo raw;
  Validador confundiu receipt histórico com estado atual; corrigido, sem rerun de
  produto. Sem autofix/retry/subagentes/source/status/ledger edits.
- [JSON](evidence/014-template-provenance-validation.json), SHA-256:
  `d56928e780262de2dd31afdceefe8889b99af931ae009daeba4190392de4aa99`.
  Raw único/hashado `014-template-provenance-*`; sem inventários antigos duplicados.
- Memória consultada: **sim**;8ece/2f1c/7c14/a2c94/74a6/594b/1386/3a322/9148.
  Docs reutilizadas Node26 fs/test/child_process, npm11, TypeScript7.0.2 e
  Nest12.3.3/@typesexpress5.0.6; execução26.13.0/11.20.0. DrizzleRC.5 intacto.
  Sem pins/waivers/flags novos, consumidor externo/remotos/push/PR/publicação.
