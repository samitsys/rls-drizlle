# 014 — Dev3: freeze parcial no contrato superveniente de relatório

**PARTIAL_AUTHOR_FREEZE_BLOCKED_REPORT_CONTRACT. Não AUTHOR_COMPLETE, não pronto
para QA/runtime e não candidato aprovado.** Três novos arquivos autorados,
75.000 bytes/993 linhas, mais os deltas de integração autorizados. Não compilados
nem executados. `runInstalledCandidate` e a orquestração instalada **não foram
substituídos por stub/no-op/resultado fabricado**: permanecem não implementados na
fronteira contratual descrita abaixo. `tgzDigest:null`.

## Contratos e prontidão usados

Frente `local-candidate-runners-implementation` recebida já dispatched;014
InProgress/012013 Done. Skill Dev ativa. Desenho completo e QA de desenho existentes
reutilizados, sem novo Architect/ADR/gate humano ou redesenho da biblioteca.

| FINAL | SHA-256 |
| --- | --- |
| Base `014-local-candidate-execution-design.json` | `4297f243d7a377f7b2f0cf79a44dac8ea940d2072aeb573cd61f56891735161d` |
| Delta `014-execution-contract-fixes.json` | `6c27ad025853613ca086c207088445aefe625aee356d976f46fa988b094e44b9` |
| QA `014-execution-contract-fixes-review.json` | `e388a449c34ffbf7a189c19c096c3fb1c6ecac5c23dda0103f7fcb2e3b19043f` |
| Test2 FINAL superveniente `014-installed-tests.json` | `b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f` |

Todos os JSONs acima ficam em `evidence/` dos seus respectivos diretórios
implementation/qa. Lidos base MD511, delta MD328 e QA; schemas inspecionados antes
dos campos. Reconstrução em RAM: deepcopy da base, dez overrides com precondições
`before`, um addedField antes ausente; JSON UTF-8 compacto com chaves recursivamente
ordenadas/arrays preservados/sem newline:
**`997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1`**.
Nenhum effective file/desenho/QA antigo foi alterado.

## Motivo objetivo da parada: B014-TEST-CONTRACT-01

O aviso do coordenador chegou durante a autoria. O FINAL Test2,
[`014-installed-tests.md:23–67`](014-installed-tests.md), registra que o relatório
fechado não transporta os fatos exigidos para asserts independentes: trace de
PIDs A→B→A, PIDs/barreira concorrente, oracle18/20 e resultados HTTP/CLI por caso.
`gates`, elementos de `diagnostics`/`caseIds` e valores de lane IDs também não têm
shapes compartilhados. `additionalProperties:false` impede inventar novas keys.
O PROBES_DONE anterior não equivale a essas observações nem ao retorno do suporte.

**Finding superveniente de contrato**, não falha de prompt, finding de produto ou
reabertura dos três DESIGN findings já fechados. Não foram inventados payloads em
gates/diagnostics/caseIds, contagens PASS, PIDs ou fatos de oracle. Null/não observado
não foi convertido em zero/PASS.

A autoria avançou nas partes separáveis e chegou ao ponto em que
`runInstalledCandidate` precisa produzir exatamente essa projeção, e o worker/entry
precisam compartilhá-la. Parada conforme orientação explícita do coordenador;
nenhuma leitura de WIP, espera ou polling do Architect/Test2.

### Handoff por arquivo/linha

| Arquivo | Autoria presente, sem prova executada | Fronteira pendente |
| --- | --- | --- |
| `scripts/run-consumer.mjs:70–156` | Captura independente de PackAuthority sob originais009; captura exclusiva de launch/marker/autoridade/IDs e bootstrap vinculado | Reconciliar com o suporte final antes de admissão |
| `scripts/run-consumer.mjs:157–251` | Wrapper com uma lease original, recibos antes de import, supervisor original900s/grace30s, cancellation antes de spawn e pós-checks de identidade | Leitura do report em216 e outcome em233 são **draft**, dependentes da projeção FINAL; não selar esses checks como completos |
| `scripts/run-example.mjs:1–7` | Delegação mínima ao mesmo wrapper, sem segundo pack ou build/pretest | Não executar enquanto suporte/entry/report não estiverem completos |
| `tests/support/installed-consumer.ts:82–297` | Decoders, comparação expected×observed, binder local e inspector TAR/gzip bounded contra autoridade independente, npm metadata/exports/bin/closure | Nenhum vetor offline executado; validade/inferência ainda não comprovadas |
| `tests/support/installed-consumer.ts:298–541` | Tipos/closure de control e reserva única de cleanup; presence/Object.is/settle; schemas do protocolo anterior | `ProtocolMessageV1` em300 e PROBES_DONE em360/393 continuam **draft/NOT_FINAL**. Precisam do delta de observações, não são uma API fechada final entregue |
| `tests/support/installed-consumer.ts:543–735` | Captura bounded de comandos e preparação interna materialização/install+ci/strict/23 negativos/build fail-closed | Observações ficam internas e sem projeção; função privada não está ligada a uma orquestração instalada completa |

Seis funções privadas previstas possuem corpos autorados:
`decodePackAuthority`, `decodeLaunchProof`, `inspectCandidateArchive`,
`validateLaneRequest`, `createExecutionControl`, `performCleanupStep`.
**`runInstalledCandidate` ainda não está exportado/implementado**. Não foi criada
ambient declaration ou promessa que retorna um relatório falso para preencher esse
nome. O tipo de request retém proof interno para rechecks; sua forma final e a união
fechada das mensagens precisam ser reconciliadas antes de qualquer freeze completo.

Também pendentes: worker ESM instalado, hash da função **emitida** usada por toString,
binding dessa cópia e hash do worker; pack/reuso orquestrado, fixtures reais,
programáticos I-*, HTTP, CLI, oracle e audit do mesmo digest. Nenhum trecho desses
foi marcado implementado, executado, N/A ou PASS. Hash do texto TS do guard está
arquivado, mas **não é** hash de função emitida/worker/receipt.

## Deltas de integração aplicados

Baselines dos três paths novos eram ausentes, inclusive symlinks; ancestrais
conferidos antes do primeiro patch. Os quatro arquivos existentes coincidiram com
os hashes exatos do despacho. Toda edição de código/manifest/fixture usou
`functions.patch`; JSON próprio foi serializado por Python stdlib.

- Pacote: bin privado provisório `tenancy-internal → ./dist/cli/main.js`, export
  `./cli` para `./dist/cli/index.{d.ts,js}`, scripts `test:consumer` e `test:example`.
- Root: somente dois delegates correspondentes.
- Lock: **somente** metadata `packages/tenancy.bin`, no formato normalizado
  `dist/cli/main.js`. Zero entradas/versões/resolved/integrities/deps modificados.
  Não foi executado npm install/lock-only.
- Fixture009: **uma linha** condicional a `./cli`, copiando `src/cli` real ao lado
  de drizzle/nest. Todo o restante da fixture permanece byte-idêntico. Verifier,
  classificador, preparer, supervisor e run-tests009 não foram editados.
- Nome/version/private/UNLICENSED, engines, `files:['dist']`, deps, peers e
  `peerDependenciesMeta` intactos. Exports `.`/`./drizzle`/`./nest` preservados;
  fonte/shebang/algoritmos CLI não foram alterados, sem comandos públicos novos.

| Arquivo | SHA-256 após autoria parcial |
| --- | --- |
| `packages/tenancy/scripts/run-consumer.mjs` | `06251ca807db9a4dedbf2a5f6e2df0fab05b653952f62302d378f88bb78ebb1f` |
| `packages/tenancy/scripts/run-example.mjs` | `12311a6aa679e9bf12c73485e1a37204f38768bd36e9f40e5c6f68ae0bbc1478` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `1ab8c9e6c1da13c0b60058428d3e6d1f9914cb9782986dc79a157b80531927cf` |
| `package.json` | `e86e731de67509cb4a6e9293e90fa73d6970618cc5d59a5a60750c95fcd4f3c1` |
| `package-lock.json` | `9d6fc2add05cb14ecfa91003de637ede54e39669e23a8b1571a34c80535d05a3` |
| `packages/tenancy/package.json` | `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `c96e5f3b4add27de69c6b2d01330b370d82a8a0ac79672fb7c4856c830fd28c1` |

Manifesto parcial desses sete targets:
`55f9785bad5a1862e5220446e115787ebed8ae06b09965baf69ddca643249d40`.
Receita: lista ordenada por targetPath de objetos targetPath/baselineSha256/
producedSha256; chaves dos objetos ordenadas recursivamente, JSON UTF8 compacto,
sem LF, SHA-256. **Não é freeze combinado do grafo**, artefato ou novo receipt.

O [JSON](evidence/014-runners-implementation.json) contém os três fontes UTF-8
integrais/bytes/linhas/diffs desde ausência, baselines e after texts completos dos
quatro arquivos existentes, diffs contextuais, checks de preservação e limites.

## Proteção, versões e gates

70 inputs preexistentes fora dos quatro deltas autorizados permaneceram intactos,
assim como os11 templates aplicados pelo recordb763. Negativos01221/01136/00916 e
templates01423 conservados por bytes, não reexecutados. Nenhuma alteração de core,
011/012/013, helpers010, flags/configs ou dados/corpus/docs root/README/AGENTS.
Nenhuma leitura/escrita dos dois testes paralelos ou WIP de outros owners.

Receipt root `cdc83990a9b98ef498a55edfeb7782c525a4a9f51ae975121abe2455e9fe60e7`,
token prefix `bc1cf696`, **intacto**. O novo grafo torna-o stale por construção:
não foi importado JS antigo nem consumido/verificado/apagado/reescrito esse receipt.
Não coletado whole-graph final ou novo digest físico de node_modules concorrente;
`fccf2a3c…cbf4ab3` é somente identidade histórica reutilizada da QA-C012.

Pins/identities existentes reaproveitados: Node26.13.0/npm11.20.0, TS7.0.2,
DrizzleRC.5 exato, pg/types8.23.1, Nest12.3.3, reflect0.2.2/rxjs7.8.2. Nenhum
comando de identity foi repetido. QA-C registra Darwin/Node; versão de kernel não
consta do campo reaproveitado e não foi inventada. Sem suporte novo declarado.

**Zero gates de autoria.** Não Node/JS imports/--check, npm, TSC/noEmit, lint,
typecheck/test/build/pretest, install/ci/pack/audit/registry/rede, DI/HTTP/PG/Docker
ou launch de produto/worker/supervisor. Código de comandos futuros não significa
execução. G3 exact7/native1 não é tsc PASS; G5 continua NOT_RUN/sem waiver.

## Execuções, falhas próprias e cleanup

| Execução | Motivo/classificação |
| --- | --- |
| Leituras/hash base/delta/QA/APIs009/010 | Implementar contrato já decidido, sem probe/rearquitetura |
| Reconstrução JSON em RAM | Confirmar997d; uma falha própria de list-index corrigida, sem produto executado |
| Snapshot baseline/ausências | Proteger70 inputs/11 templates e quatro baselines antes de patch |
| Patches das três fontes | TAR/autoridade/launch/control/wrappers/preparação interna; nenhum placeholder de runtime |
| Patch dos deltas serializados | Três manifests/lock e uma linha de fixture, sem nova dependência |
| Leitura Test2 FINALb270 | Avaliar aviso superveniente, não WIP nem repetição de QA |
| Leitores/hash/serialização/readback | Conservar bytes e linhas afetadas, records e proteção; não gate |

Lookup inicial de `operation-lease.mjs` inexistente foi corrigido para o arquivo real
`compile-checked.mjs`. Primeiro aplicador JSON Pointer usou string para índice de
array (`TypeError`); corrigida somente a instrumentação e conferido997d. Ambos
**falhas próprias**, raw preservado no JSON, não findings do produto nem reruns de
testes. B014 é finding superveniente separado; zero retrabalho de prompt.

Nenhum TMP, child de Node/npm/compiler/produto, grupo gerenciado, Pool/app/socket/
HTTP/PG/container/rede alocado. **Cleanup0 por não alocação**, resíduos owned zero;
nenhum grupo/recurso compartilhado sinalizado/removido. Sem subagente, supervisor,
polling, commit/push/PR/publicação/consumidor externo write. Story/ledger/plano/status intactos.

## Condição de retomada, sem espera ativa

Coordenador entrega o delta **FINAL** revisado do report/IPC e seu QA. Reconciliar
as linhas/DTOs draft acima e implementar runInstalledCandidate/worker/lifecycle/
observações reais antes de freeze completo com Test2. Só então, por despacho
independente, preparar/admitir o novo grafo009 e executar uma rodada QA. Não executar
estes wrappers parciais nem buscar o WIP para antecipar a definição compartilhada.

SHA-256 da evidência:
`43b1ca4c9c80f9af8a0ecd1531d49e02fba25d79169efe23f89e695b0de43f2c`.

**Memória consultada: sim** — FINALs base/delta/QA, template-applyb763, QA-C012,
limites G3/G5 e aviso/Test2 FINALb270 reutilizados; sem consumir handoff alheio,
nova memória rotineira, autopromoção de status ou autoaprovação.
