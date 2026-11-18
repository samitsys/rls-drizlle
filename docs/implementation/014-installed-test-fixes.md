# 014 — Remediação em lote dos cinco findings Test2

**TEST2_FIVE_FIXES_READY_FOR_DELTA_QA**, 05/11/2026. Frente já despachada
`local-candidate-installed-test-fixes`; repetição motivada por cinco findings
estáticos reais. Todos **AUTHORED_PENDING_QA**, não fechados pelo autor.
Código/testes não executados. Nenhum novo round de contratos foi aberto.

## Inputs e limites

Lido por inteiro QA MD198 e JSON
`f81e3a37c0e904a70080fd5f40eb7db059f6a235b3840c70e35606a4ae2a5278`.
Antes do primeiro patch, os dois fontes e seus ancestrais não eram symlinks e
conferiam com FINALc682: unit `02aa05e5…59eed2`, entry `eefa7899…77c8d`.
Reports novos ausentes inclusive symlinks; nenhum overwrite de trabalho alheio.
FINALc682, stopb270, QA f81, contratos2470/ba81/QA613/e388 e pass records anteriores
permanecem imutáveis. Sem leitura de Dev3/helper/runners/manifests WIP ou outputs/
leases/receipts vivos. Só os dois fontes Test2 e estes dois novos records escritos.

Referências somente como dados: `scripts/type-diagnostics.mjs`, SHA
`74a312cc74bf5b832ef42e94e75948af475ae9754349fe9d1069dbb5d4ac5ae1`,
allowedDiagnostics§20–30; ADR0005/0007. Não importado/executado/clonado o parser,
classifier, verifier ou emissor009. FINALfe84/aplicaçãob763 conferidos por SHA; os
bytes `contracts.types.ts` dentro do record imutável conferem7.160 bytes/SHA08b68.
Não foram lidos/reautorados os23 statements ou templates de trabalho em disco.

## F014-T2-01 — HIGH — tuplas G3 completas

Oracle fixa **dados de projeção** das sete tuplas já autorizadas: tupleId, código,
path label completo, linha, coluna e SHA256 da mensagem literal completa (incluindo
indentação/newlines). `dependency/drizzle-orm/` é a projeção relativa fechada da
raiz Drizzle verificada; não se admite basename, suffix, raiz arbitrária ou busca
em filesystem. Paths relativos exatos vêm de allowedDiagnostics/ADR, não de TAR
ou declaração de sucesso do produtor.

Cada Diagnostic precisa coincidir integralmente com uma dessas projeções. Os IDs
assim derivados precisam ser únicos e formar exatamente o conjunto anunciado de
sete IDs; ordem de apresentação não muda o multiconjunto. Count3/4 isolado não é
mais a autorização. CLEAN continua separado, native0/zero diagnósticos; exact7
continua native1 e **não TSC PASS**. Nenhuma aceitação G5 foi acrescentada.

T014-F01 chama **assertInstalledReport** com reports integrais consumer/example
legítimos como dados de teste; mensagens da fixture são literais dos ADRs hashadas
independentemente das constantes do entry. Mutações isoladas: location global,
linha, coluna, filename, prefixo estrangeiro com mesmo suffix, message digest,
tupla repetida, troca de códigos preservando totais e IDs repetidos/desalinhados.
Inclui CLEAN0 positivo e tentativa de chamá-lo waiver sem as sete tuplas.
**Esperado**, não observado: legítimos admitem; cada mutação recusa.

## F014-T2-02 — MEDIUM — identidade do fonte dos negativos

Ambos `expectedSourceSha256` e `restoredSourceSha256` precisam ser exatamente
`08b68ff3f344b43ba62f9c574fd4749fab2dc6c7d73126f62993e0ed6bd7976f`,
FINAL014 imutável. A substituição do tgz em package.json não muda esse fonte.
Mantidos baseline0, removed23 códigos/statement lines, repaired23 TS2578/directive
lines, source/process bindings, flags rigorosas e exit nativo.

T014-F02: report integral positivo com o FINAL correto e alteração isolada dos
**dois** campos para o mesmo digest estrangeiro; recusa esperada. Nenhum compiler
rodou. Divergência futura de número/posição deve ser confrontada ao raw pelo QA
como possível falha de instrumentação, não aceita genericamente ou chamada RLS bug.

## F014-T2-03 — HIGH — processos/counters coerentes

Em lane PASS, `assertLaneProcesses` correlaciona processos dos comandos runtime
próprios `WORKER`, `CLI`, `ROOT_SMOKE`: PIDs positivos únicos na lane, processo
fechado/native exit presente/sem sinal ou falha/deadline/output limit, contadores
spawned/closed iguais à quantidade de comandos runtime iniciados. Conservados
activeAtEnd0/streamsOpenAtEnd0/forced=false do predicado anterior.

Nest/exemplo exige exatamente um WORKER próprio, caseId null, native0/closed.
Cada caso CLI exige exatamente um comando CLI da própria lane com mesmo caseId e
**mesmo ProcessObservation**; root import usa seu ROOT_SMOKE. KCANCEL conserva a
correlação adicional de entrega de sinal/afterSpawn/targetPid/native5 tratado.

ChildCounts aqui é o lifetime runtime, não novo contador de install/ci/checkers:
estes continuam nas evidências Command/G5. CLI copia gates do installationScope,
sem contar os comandos daquele scope como filhos CLI ou como novos spawns.
Bloqueio G5 antes de runtime permanece representável com zero runtime children.
Nenhuma prova impossível do encerramento futuro do grupo foi imposta ao entry.

T014-F03: reports integrais consumer/example positivos; mutações por lane de0/0,
counts inflados, WORKER ausente (também com counts ajustados para0, isolando sua
presença obrigatória), CLI command ausente, PID do comando divergente do caso,
PID repetido com caso/comando ainda coerentes entre si e ordinal repetido.
T014-F05 mantém um report integral BLOCKED_EXPERIMENTAL honesto com as sete falhas
instaladas, sem build/runtime, casos NOT_RUN/G5_BLOCKED e zero runtime children;
promovê-lo a READY precisa recusar. São fixtures de dados, não PG/execuções falsas.

## F014-T2-04 — MEDIUM — receipt do candidato vinculado

Assert privado Test2 agora recebe `(unknownReport, expectedAuthority: PackAuthority)`.
Main passa a **mesma autoridade disponível após validateLaneRequest**; não há novo
input público, helper Dev3, API de suporte, leitor de receipt ou verifier.
`CandidateIdentity.buildReceiptSha256` é comparado a
`expectedAuthority.buildReceiptSha256`, independentemente do hash do tgz.
T014-F04 admite report completo legítimo e muda apenas esse campo da identidade;
recusa esperada sem alterar tgz/run/authority/SRI ou demais dados.

## F014-T2-05 — MEDIUM — vetores sem mascaramento

- **G02:** cada INIT inválido é agora o **primeiro** pacote de control novo,
  AUTHORITY true/IDLE. Para cada arranjo há positivo válido no mesmo estado em
  outra instância. Replay de INIT(sequence1 ou2) tem arranjo separado; não serve
  mais como causa concorrente que encobre host/shape/size/sequence/run inválidos.
- **P06:** typeflag proibido é alterado no primeiro **membro anunciado válido**,
  mantendo path/modo/size/payload e autoridade/lista npm originais. Header checksum
  é recalculado para esse ataque; gzip e metadata npm/SRI/size são recalculados dos
  bytes novos. Não há arquivo extra `unsafe` que sozinho explique a recusa.
- **P07:** ataque checksum altera somente byte153, dentro do campo148–155, mantendo
  dígito octal válido mas valor errado. Nome/inventário/payload/modo/tamanho intactos;
  gzip/SRI/npm record refeitos. Positivo do archive anunciado é chamado antes.

As decisões continuam nas funções **reais** inspectCandidateArchive e
createExecutionControl. Os encoders apenas produzem dados; não há parser, modelo
de estado ou mutator framework paralelo. Contrafactuais são de arranjo estático,
não resultados observados de mutation testing ou testes executados.

## Freeze OWN2 e reconstrução byte-exata

| Fonte sob `packages/tenancy/tests/` | Antes (bytes/linhas/SHA) | Depois (bytes/linhas/SHA) |
| --- | --- | --- |
| `package-content.test.ts` |49.265/584/`02aa05e5…59eed2`|76.529/795/`b39619c79a5233b807f57bc57a75e7075512f912e5cbc8e3610d38f61d668f16`|
| `installed-consumer.integration.ts` |51.608/593/`eefa7899…77c8d`|56.584/650/`dd0d9d501568f87b78bc7bb91927b5b48f8dd8f0de0a8e19d4be18dfdfc6274d`|

O UTF8 completo depois está nos dois fontes reais congelados. O JSON fornece
receita **completa e reversível** dos edits, identificando a base imutável c682 e
os dois hashes antes/depois. Aplicada em RAM ao UTF8 depois, reconstruiu ambos os
baselines originais com igualdade exata de SHA. Gerar unified diff UTF8 com
`difflib.unified_diff(before.splitlines(keepends=True), after.splitlines(keepends=True),
fromfile='a/'+path,tofile='b/'+path,n=3)` recompõe **todos** os hunks, inclusive toda
a fixture adicionada; não depende de Git untracked, mtime ou fonte Dev3.

Digests dos diffs integrais: unit32.654 bytes
`7d6363a085a1724c732fcf0deb65ba6859c23bc3bf7e555d9729aee1d23c1a96`;
entry11.143 bytes `a9e9afb08f7b02c35b5f0d85c3fa3de04d0e40283a0ffc3e43bf0c145bef583d`.
Readback documental interpreta somente edits de texto e JSON, nunca TS/JS.

29 grupos anteriores preservados (três corrigidos),5 grupos integrais novos:
**34 autorados,0 executados**;41 IDs de cenário instalado preservados. Shape geral,
unknown/getter/privacy, binder/argv/main guard, sinais, relatório outer-active,
programáticos/HTTP/oracle por caso e sete APIs Dev3 congeladas permanecem. Única
mudança de assinatura é o assert privado do próprio Test2, dentro do mesmo entry.

## Execuções, proteção e parada

1. **finding:** QA completo, baselines/ancestrais/novas ausências e dados exatos
   readonly009/ADR/FINAL, para corrigir os cinco critérios sem nova revisão de desenho.
2. **finding:** patches somente dos dois fontes, fixtures integrais e mutações
   discriminantes. Inspeção textual, sem feedback de compiler ou teste.
3. **finding:** serialização/hash/inversão dos edits em RAM; baselines reconstruídos
   e diffs integrais vinculados. Não é gate de código, execução de fixture ou QA.
4. **finding:** estes dois records e readback documental/selos; nenhuma próxima
   rodada despachada pelo autor. Sem falha de coleta/hunk/retrabalho de prompt.

Templates11/23 negativos em disco, scripts009/harness010, produção011/012/013,
manifests/lock/config/AGENTS/README e story/plano/ledger/status/QA antigos não
editados. Dev3 WIP não lido. Nenhum shim/driver/mysql2/classifier novo, mudança
de flags, supressão, `any` ou cast de credibilidade. Só `as const` literal e tipos
privados importados, sem novo arquivo auxiliar ou contrato de runtime.

Zero Node/JS import/--check/npm/TSC/noEmit/lint/type/test/build/pretest/pack/install/
ci/audit/registry/rede/HTTP/PG/Docker; zero subagente/supervisor/polling/publicação/
push/PR/consumidor externo write. **G3 exact7/native1 não TSC PASS; G5 zero obrigatório, NOT_RUN.**
Zero TMP/produto child/Pool/socket/HTTP/PG/container/rede: **cleanup0 por não alocação**,
sem varrer ou inspecionar recursos alheios. Só os quatro arquivos de entrega.

**Memória consultada: sim, por reuso** de f81/c682/contrato2470/QA613/FINAL08b68 e
contexto anterior, sem nova página/handoff. Parada: cinco fixes autorados pendentes
de QA independente; nenhuma autoaprovação, teste PASS ou candidato aprovado.
