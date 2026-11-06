# QA014 — proveniência dos templates bloqueia Nest antes de G5

**BLOCKED_TEMPLATE_PROVENANCE_BEFORE_NEST_G5 — F014-EXPRESS-01 HIGH.**
Os dois devDependencies foram aceitos no review restrito; receipts originais válidos
e mesmo tarball admitido reutilizado. O runner rejeitou o manifest Nest atualizado
contra o archive imutável anterior, **antes de INSTALL/CI/TYPES Nest**.
**10 → NOT_RUN**, não10→7; remoção dos3 TS7016 não comprovada nesta rodada.
Não há aprovação global nem candidato privado completo.

## Delta e evidência reutilizada

- Somente `"@types/express": "5.0.6"` em devDependencies de
  `fixtures/consumers/nest-esm/package.json` e `examples/nest-http/package.json`.
  Remover literalmente essa entrada recompõe os dois SHA anteriores autorizados;
  dependencies/runtime/peers/driver/pin ORM, flags e negativos não mudaram.
- Freeze de biblioteca/scripts/config/package/lock/dependências físicas estável
  antes/depois; templates fora do snapshot dos receipts, mas sujeitos ao archive.
- QA anterior `a2c94c79d1032bcda7772bb08b689f3e17ba906dd83b361beafcc363f60a9da9`:
  focal2/2, full571/571, lint0 e build44/bin0755 **reutilizados**, não reexecutados.
- `verifyReceipt` original, sob `leaseAsync` original: test52/build44 admitidos;
  inputDigest `feccfc6deb1b78814849725b82176203970d59c1db192cfda876286b6337dda1`.
  G3 exact7/native1 e emitter2 preservados: **não TSC PASS nem G3 integral PASS**.
- Tgz original33054 bytes, identity observada e SHA-256 inalterado:
  `124a6b53057ac744340feb78ace70c255c880fdf8475142ca947ba4ad48e9205`.
  Original em `…/T/opencode/014-run-C6CQ8j/retained/`; sem PACK ou rebuild oculto.

## Execuções — uma chamada de produto

| Execução | Exit | Segundos | Motivo |
| --- | ---: | ---: | --- |
| Node absoluto `--version` |0|0,113168| Identidade26.13.0 |
| npm absoluto `--version` |0|0,283511| Identidade11.20.0 |
| `verifyReceipt` test/build sob lease original |0|0,841969| Revalidar receipts sem gates |
| `npm run test:consumer --workspace=packages/tenancy -- --artifact ABS_TGZ` |**1**|17,213784| Novo devDependency, mesmo artefato |

ENV fechado; HOME/cache/configs/TMP próprios. Node/npm absolutos em
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/`. Supervisor e launcher originais.
Sem prepare/lint/typecheck/test/build/focal/repack redundantes.

| Scope instalado | Observação desta rodada |
| --- | --- |
| core-only | INSTALL/CI/TYPES/BUILD/ROOT_SMOKE0; zero diagnósticos completos |
| nest-esm | INSTALL/CI/TYPES NOT_RUN; preparação rejeitada por hash |
| cli | Mesmo scope Nest bloqueado; sem emissão/runtime |

AUDIT original automático somente core-only/ordinal5, exit0; sem audit manual extra
ou retriagem651f/67eee. Core observado não aprova o pacote/entry/G5 integral.

## F014-EXPRESS-01 — decisão necessária sobre proveniência

`packages/tenancy/tests/support/installed-consumer.ts:822–844` fixa o archive
`docs/implementation/evidence/014-pg-owned-consumer-templates.json`, SHA-256
`fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`.
O guard833 exige que os bytes atuais coincidam com `candidate.producedSha256`.
Ambos os manifests no archive são anteriores ao novo devDependency; hashes antigos
e atuais estão no [witness](evidence/014-express-types-template-provenance.json).
A divergência do exemplo também foi constatada por leitura; ele não foi executado.

Wrapper-final FAILED, `primaryCode: COMPILER_FAILED`: esse rótulo marca a operação
de preparação; **não prova execução do compilador Nest**. Há apenas6 commands,
todos core-only. `R014_ENTRY_REJECTED` preservado; frames posteriores não investigados.

**Para continuar:** autorizar a reconciliação da versão/proveniência dos templates
com a admissão do runner, preservando fe84 como evidência histórica e a validação
fail-closed. Não sobrescrever o archive, fabricar authority/receipt ou contornar o
guard. Se inputs admitidos do runner mudarem, exigir a linhagem original fresca.
Isso está fora do escopo read-only desta QA; nenhuma correção foi aplicada.

A decisão nova de pin/compatibilidade **não foi isolada nesta rodada**. Os10
diagnósticos de a2c94 continuam históricos. G5 exige zero, sem waiver herdado;
Nest/CLI/PG/HTTP/oracles/exemplo e23 negativos instalados não executados.
Runner original não retém preimages stdout/stderr de TYPES: preservar projeções,
codes/paths/message hashes existentes; nenhum texto inventado ou segundo TYPES.

## Cleanup, análise e rastreabilidade

- Cleanup na mesma coleta:4 grupos collector ausentes; supervisor do entry28872
  confirma grupo vazio, sem escalation/deadline.6 commands fechados. TMP próprio,
  transient/control/marker/lease/staging ausentes; uncertain:false, resíduos0.
  `014-run-mGdb9j/retained/` mantém intencionalmente13 evidências, arquivadas/hashadas.
- Collector executado uma vez. **Falha própria:** primeiro analyzer gerou
  `KeyError: 'deltaReview'`; loader corrigido e mesmo raw reanalisado. Ajuste final
  só de metadados históricos reanalisado. Validador final também confundiu path
  virtual TAR com arquivo físico; filtro corrigido. Nenhum produto/gate repetido.
- [JSON](evidence/014-express-types-validation.json), SHA-256:
  `7c14e6c0c8b8d1c8bf617cf41c05cdfc377cfabe8cd0c9f0686a81cc1f2f157b`.
  Raw único sob `014-express-types-*`; nenhum inventário antigo duplicado.
- Memória consultada: **sim**; a2c94/74a6/594b/5e8f/1a52/1386/3a322/2d23/9148.
  Docs reutilizadas: Nest12.3.3/controllers, @types/express5.0.6, Node26/npm11 e
  TSConfig; versões executadas26.13.0/11.20.0, TypeScript7.0.2, Drizzle RC.5 intacto.
- Sem subagentes/autofix/retry de produto, edits de código/config/manifests/lock/
  receipts/AGENTS/story/ledger, alteração de pin/waiver, remotos/push/PR/publicação.
