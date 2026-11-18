# 014 — Test014: autoria completa dos dois fontes

**TWO_SOURCES_AUTHORED_NOT_RUN**, 05/11/2026. Frente já despachada
`local-candidate-installed-tests-completion`, mesmo owner Test014, independente de
Dev3. Não é QA, aprovação de código, G5 ou candidato. Critério de parada: dois
fontes completos gravados e vinculados por hash + estes dois records + cleanup0.

## Continuidade e contrato

B014 foi **RESOLVED_CONTRACT_SCOPED pelo QA independente**, não por este autor:
JSON `61369785fd67179b1dd5d6d3c6b4e39ccf25b722b742cedce48235c070534d34`.
O stop anterior permanece imutável: MD `e91364f4…7034a4f`, JSON
`b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f`;
seu fato histórico zero fontes/gates não foi reescrito.

Conferido o novo JSON `ba81ce5264604036474e2ad592ba22bdf9456166e772060e6e7cfa6a98b88a97`
e o novo MD284 `cce211feb4f86fc69fa95f8eaf1e1f15f133f996f94e759aad19a140e2856607`.
Reconstrução em RAM sobre base4297/delta6c27:10 overrides+1 campo, hash997d; depois
4 overrides com precondições estruturais+2 campos antes ausentes, hash efetivo
`2470b3754ec9b4452e64eeaafbd63e4e6bff3cf370de8cbf202ca03c4574e832`.
Canonicalização recursivamente ordenada, arrays preservados, UTF8 compacto sem LF.
Os tipos65 linhas/15.546 bytes conferem SHA
`2e9c3730f07e9891ba060051236b39a94f70d860ce62b4dbef6265c39306a2ca`.
Não foi escrito effective file nem módulo de tipos copiado. DESIGN01/02/03 já
fechados pelo QAe388 são reutilizados, não reabertos.

## Fontes reais e diff completo contra ausência

Prefixo dos dois targets: `packages/tenancy/`. Ambos estavam ausentes por
`lexists:false`, inclusive symlinks; ancestrais sem symlink conferidos antes do
primeiro patch. Mesmo exame feito para os dois reports novos. Nenhum overwrite.
O UTF8 completo está **nos próprios dois arquivos novos**, não somente neste record,
em template ou stub. O JSON vincula esses bytes completos e a operação ADD; não
embute outra cópia divergente do código. Contra baseline ausente, o diff integral
é cada linha do respectivo fonte adicionada, zero linhas removidas.

| Fonte | Bytes / linhas adicionadas | SHA-256 |
| --- | --- | --- |
| `tests/package-content.test.ts` | 49.265 /584 | `02aa05e52a2bd860fedfae3bdb8047217cd0f4f393faff639b2495f9de59eed2` |
| `tests/installed-consumer.integration.ts` | 51.608 /593 | `eefa7899c7fa5346d0941e5d35019c37407efd4c5bb24978fcbb8984e4c77c8d` |

Freeze é **somente dos dois fontes deste owner**. Não é freeze combinado, dos
manifests, do helper Dev3, dos outputs009 ou de um tgz. Compiler/runtime continuam
PENDING. Nenhuma edição de fonte depois desse freeze é parte desta entrega.

## 1. Suíte offline automática —29 grupos autorados, NOT_RUN

Importa funções reais de `tests/support/installed-consumer.ts`; nenhum stub,
ambient module, `any`, cast de credibilidade ou modelo alternativo de lifecycle.
Os únicos casts são literais `as const`. Os encoders TAR/GZIP e fixtures de
observações criam **dados**, não parser/guard/runtime falso. Não criam arquivo,
processo, pool, aplicação, transação ou conexão. Memória de bytes de fixtures e
ports de contagem são o único suporte sintético usado.

| IDs | AC | Entradas / oracle independente |
| --- | --- | --- |
| T014-P01/P02 | 1/3/4/6 | TAR/npm A versus autoridade independente A/B; hashes/tamanhos/modos/metadata/receipt shape/bijeção/missing/extra; A+A aceita, divergência recusa |
| T014-P03 | 1/4/6 | README requerido/opcional pré-declarado versus ausente/alterado/não anunciado; só opcional ausente ou bytes esperados aceita |
| T014-P04 | 1/3/6 | exports/bin/shebang/executable/Prisma/driver extra/root optional leak/import e declaration closure/private map/docs/secret paths; rejeição antes de install |
| T014-P05 | 1/3/4/6 | tgz final SHA/SRI/npm list/size/mode/count/unpackedSize e gzip mutado; npm não se torna autoridade de si mesmo |
| T014-P06/P07 | 1/3/6 | traversal absoluto/prefix/backslash/NUL/UTF8, link/PAX/GNU/sparse/devices/duplicata; checksum/USTAR/version/octal/special mode/terminators/truncation/member/count/compressed/expanded bounds |
| T014-L01/L02 | 3/7 | proof esperado da criação A contra observações A/B, inode/hash/marker/lease/path/cancel/argv extra; decisão no validator real, sem effects/ports/runtime |
| T014-G01/G02/G03 | 1/2/3/6/7 | autoridade inválida, INIT replay/shape/size/run/sequence/direction e snapshot destacado de unknown mutável; sem segundo START_APP |
| T014-G04/G05 | 3/7 | STOP antes INIT e CANCEL em START_PENDING; startup resolve sem READY tardio, CLOSED só após work/app, START_FAILED não fabrica ACK |
| T014-G06/G07/G12/G13 | 3/6/7 | sem CLOSED ACK/deadline; natural/streams/descendants/oracle incompletos; READY replay/URL estrangeira/ACK falso; unbound e STOP repetido não autorizam remoção |
| T014-G08/G09/G15 | 6/7 | cleanup real compartilhado: reserva antes de await, fixture1 depois transient1, fresh ownership false/throw/late invalidation; oracle falho preserva primário e permite só cleanup drenado |
| T014-G10/G14 | 6/7 | undefined/null/false/0/empty-string, identidade de objeto, Aggregate externo opaco, signed zeros/NaN; Object.is, ordem primário→cleanup e settle memoizado |
| T014-G11 | 1/2/3/6/7 | PROBES_DONE novo com seis casos tipados; recusa aliases antigos, duplicata/missing/extra/nested shape/PID0/direção incorreta |
| T014-R01/R02/R03/R04/R05 | 2/3/4/6/7 | usa o validator real do entry contra dados de relatório: PID0/igualdade/barreira/ordem falsa, ausência/getters/toJSON, auth/SQLSTATE, HTTP/oracle18≠20 e CLI exit143≠5/checks/scope/redaction |

Não há `sleep`, pack, instalação, rede, Docker ou PG nessa suíte. Os ports são
apenas os três enumerados de `performCleanupStep`; não entram no request da lane.
Fixtures de caso/relatório são contraprovas do validator, **não execução de CLI,
HTTP ou E2E**. Rejeições são assertadas por booleans/mensagens fixas, sem diff de
payload, senha, DSN, SQL, row ou Error privado.

## 2. Entry instalado explícito —41 IDs especificados, NOT_RUN

`installed-consumer.integration.ts` não corresponde a `*.test.ts`. Tem main guard
por `import.meta.url`; importado pela suíte apenas para seus dois asserts privados,
não chama main ou `runInstalledCandidate`, não lê env/FS e não abre recursos.
Os asserts privados `assertInstalledCase`/`assertInstalledReport` são do Test2 no
próprio entry; não acrescentam API de suporte/biblioteca ou arquivo auxiliar.

- Parse fechado de authorized/mode/run-dir/artifact/launch-proof; duplicatas,
  flags extras, relative paths ou example sem artifact recusados. Proof limitado,
  Base64url canônico e JSON canônico; sem endpoint/env/SQL/PID/callback do caller.
- Binder local lê as identidades **observadas** separadamente das esperadas do
  proof: ancestrais/lstat/realpath, O_NOFOLLOW, file nlink, bounded read, fstat antes/
  depois, inode/hash e nomes derivados. Confere roots0700/authority e marker0400.
  A shape check local de authority é apenas leitura de dado; a autorização final
  continua na função real `validateLaneRequest`, não em adoção autoatestada do path.
- Listeners de sinais antes das leituras/efeitos e cancelamento rechecado antes do
  runner. Exige Node26.13.0 e recusa vars herdadas de credencial/preload/PG. Confia
  no wrapper interno/launch admitido e executor com env limpo, conforme o modelo;
  não oferece autenticação contra atacante local capaz de forjar todo o bootstrap.
- Após `runInstalledCandidate(validated)`, schema unknown é fechado em todas as
  variantes, objetos/arrays/getters/keys/enums/tamanhos, antes de tipos/semântica.
  Só então compara IDs únicos exatos, facts observados, digests, processos e gates.
- I-REUSE usa frames A/B/A em ordem observada,3 PIDs positivos iguais; I-CONCURRENT
  usa7 eventos já cronológicos, ambos PIDs antes do mesmo release, settle depois e
  PIDs distintos/consistentes nos dois resultados. Não reordena o trace nem aceita
  PASS/contagem como prova. Semântica privada de rows/causas chega somente como
  flags/contagens admitidas pelo contrato; o entry não exige nem publica os dados.
- HTTP confere métodos/status/route, completion/body-match/redaction e contagens;
  oito GETs paralelos, abort/request/socket/followup e nenhuma promessa SQL cancel.
  Oracle baseline/pós-probes18/final20 e três contraprovas distintas restauradas.
- CLI confere bin contido/shebang/executable e nome/versão do artefato, native exits
  e JSON/checks/scope/findings/redaction. Cancel requer comando correlato com entrega
  real após spawn ao PID observado, exit5 tratado e signal de término null;143 não
  passa. Usage permite reportCommand null da CLI real para argv inválido.
- Separa library G3 CLEAN0 ou exact7/native1 de installed G5 strict0. G5 exige
  install/ci reais com engine-strict/scripts normais, types/build/negativos vinculados
  aos processos/ordinals correspondentes e flags rigorosas. Os23 negativos não são
  reescritos: baseline clean, removed23 códigos/linhas conhecidos, repaired23 TS2578
  nas directives, hash restaurado. Diferença prevista de posição/código precisa ser
  confrontada ao raw pelo QA como possível instrumentação, nunca aceite genérico.
- Lanes consumer=core-only/nest-esm/cli, example=example/cli. CLI copia instalação/
  lock/graph/types/build reais do scope owner. Core-only valida root TenancyError e
  nove categorias opcionais fisicamente ausentes. Sem fabricar PG N/A como PASS.
- Erro G5 impede emissão/runtime dependentes, exige NOT_RUN/G5_BLOCKED e outcome
  bloqueado; ausência observada não vira false/zero limpo. Report parcial válido
  não recebe exit0. Childs próprios precisam estar drenados; entry-return exige
  supervisor/groupEmpty **not-observed/OUTER_RUNTIME_ACTIVE**, não saída futura falsa.
  Wrapper-final é validado separadamente com fatos reais do supervisor original.
- Compara bindings run/invocation/PackAuthority e reabre tgz real no path autorizado
  retido/reutilizado para hash/size/SHA512/SRI após a lane. Não usa digest ecoado
  pelo main como observação. Main só escreve códigos fixos e exit não zero em falha;
  não serializa relatório privado, argv, autoridade, erros ou payloads.

Todos41 IDs e seus conjuntos exatos estão no JSON de conclusão. Fonte de verdade
E2E será o relatório do suporte com **pacote instalado, Nest, pools e PG reais**,
não as fixtures offline. Não foi observado nenhum desses resultados nesta autoria.

## APIs consumidas e proteção de ownership

As sete funções privadas permanecem exatamente as congeladas: decodePackAuthority,
decodeLaunchProof, inspectCandidateArchive, validateLaneRequest, runInstalledCandidate,
createExecutionControl e performCleanupStep. Tipos importados com `import type`,
incluindo RuntimeReport/CaseResult/CompilerCheck/Observation e autoridades/controle.
Nenhum export do pacote, schema de ORM, módulo fake ou configuração foi introduzido.

Dev3 runners/support/manifests/lock/CLI-copy WIP **não lidos** e não editados.
Nenhum output/lease/receipt WIP lido. Única leitura adicional de implementação:
API original `compile-checked.mjs`§245–329 e inventory§89–91, para confirmar que
buildFiles é relativo ao output dist; sem importar/executar/clonar verifier009.
Templates11 fe84/manifest11fa2ca7/aplicaçãob763 e QA-C012907c78 reutilizados,
23 negativos e produção011/012/013, scripts009/helpers010/AGENTS/README preservados.
Ledger/story/plano/status e QA antigos continuam exclusivos dos respectivos owners.

## Execuções e parada

1. **finding:** nova remediação B014 aceita justifica retomar; leitura MD284/JSON
   ba81/QA118, hashes, reconstrução10+1 depois4+2 e quatro ausências/ancestrais.
2. **finding:** patches dos dois fontes completos, consumindo somente contratos
   finais; inspeção textual própria e referência original009 delimitada. Sem
   feedback de compiler, import JS, autofix em outro owner ou teste executado.
3. **finding:** leitura/hash UTF8 dos próprios dois fontes, inventário textual29 IDs
   e preservação dos records antigos/contrato/QA; freeze apenas OWN2.
4. **finding:** estes dois novos reports e conferência documental de hashes/JSON/
   readback. Não é quality gate nem revisão independente.

Nenhuma falha de instrumentação/hunk nesta retomada; zero repetição de gates,
falha própria ou retrabalho de prompt. Zero TMP, child de produto, Pool/socket/
HTTP/PG/container/rede criado: **cleanup0 por não alocação**, sem inspecionar
recursos do outro executor. Apenas processos finitos de leitura/hash documental.

**Gates e runtime NOT_RUN**: nenhum Node/JS import/--check, TSC/noEmit/lint/typecheck/
test/build/pretest/pack/install/ci/audit/registry/rede/HTTP/PG/Docker/probe. G3
exatas7/native1 não TSC PASS; G5 NOT_RUN/strict0 obrigatório, sem waiver ou fallback.
Nenhum subagente, supervisor novo, polling, publicação/push/PR ou consumidor NestJS externo write.

**Memória consultada: sim, por reuso** nesta mesma sessão: base997d/ba81/QA613,
DESIGN closures,530/DI+26HTTP/QA-C907c78 e templates11 já fornecidos. Sem nova página
ou handoff. Parar aqui: **dois fontes autorados, não testados**, à disposição do
coordenador para freeze combinado após Dev3 FINAL e uma rodada independente de QA.
