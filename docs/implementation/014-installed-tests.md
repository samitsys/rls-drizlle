# 014 — Test014: bloqueio de contrato antes do código

**BLOCKED_CONTRACT_BEFORE_CODE**, 05/11/2026. Frente já despachada
`local-candidate-installed-tests`; autoria independente do Dev3, não QA.
Critério de parada utilizado: **hard contract ambiguity precisa**. Os dois fontes
continuam ausentes; não são entrega completa, testes autorados ou testes passando.

## Contrato conferido

Lidos integralmente base MD511, delta MD328 e QA independente do delta. Hashes dos
JSONs conferidos antes da reconstrução: base `4297f243…735161d`, delta
`6c27ad02…b094e44b9`, QA `e388a449…b19043f`. Aplicadas em RAM as dez substituições,
com igualdade estrutural de cada `before`, e o único campo antes ausente.
Canonicalização recursivamente ordenada, UTF8 compacto, sem LF:
`997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1`.
Onze blocos herdados preservados. Nenhum effective file foi escrito.

A aceitação dos três findings de desenho é reaproveitada, não revogada nem
reavaliada por este autor. O bloqueio abaixo é de executabilidade da autoria
solicitada contra a projeção de resultado congelada; não comprova defeito de
produto, RLS, compilação ou implementação do Dev3.

## B014-TEST-CONTRACT-01 — evidência necessária não tem contrato de saída

O despacho exige que o entry faça **asserts independentes sobre o relatório real**
de `runInstalledCandidate`, incluindo PIDs positivos/iguais/distintos, barreiras
reais, outcomes dos casos programáticos/HTTP/CLI e oracle final20. IDs ou contagem
de casos declarados não bastam. Não pode inventar keys, modelos privados duplicados,
nova API de suporte ou ler o WIP do outro owner.

No desenho efetivo, `/runtimeReportContract/laneFields` contém exatamente:

```text
id artifactSha256 artifactSha512 sri installedContentManifestSha256
packageName packageVersion lockSha256 graphSha256 compilerExit
diagnostics caseIds status
```

Não há shape de resultados por caso, observações de PID/barreira, contagens de
oracle nem resultados/status/exits por caso CLI. `/runtimeReportContract` fecha
`additionalProperties:false`. Também não define o shape de `gates`, elementos de
`diagnostics`, tipo/estrutura de `caseIds` ou o valor de cada lane `id`.
O override de `requiredKeys` do delta acrescenta somente **duas** keys:
`invocationBindingSha256` e `packAuthoritySha256`. Nenhum override acrescenta
evidência por caso.

O protocolo privado fornece `PROBES_DONE.cases`, `reusePid` e `concurrentPids`
(base JSON:218), mas isso **não** é o retorno público privado congelado do suporte:
o entry recebe somente a Promise do relatório, sem handle/callback IPC. Mesmo esse
pacote não transporta o trace A→B→A nem as observações da barreira; são checks do
worker, não valores disponíveis para os asserts independentes pedidos ao entry.

Contraprova lógica, sem executar ou criar modelo: dois runs podem projetar os
mesmos `caseIds`/`status`/digests no relatório descrito, um com PIDs corretos e outro
com PIDs inválidos. Um assert que recebe somente essa projeção não distingue os
dois. Confiar no `status` reintroduz a autoatestação explicitamente proibida.
Guardar dados inventados em `gates`, `diagnostics` ou objetos dentro de `caseIds`
seria escolher unilateralmente o contrato que Dev3 também precisa consumir.

### Limite e condição objetiva de retomada

Necessário um shape compartilhado explícito, fechado e sanitizado para os valores
de saída que o entry deve verificar: resultados por caso, evidência de reuse e
concorrência/barreira, oracle, HTTP/CLI e distinção G3/G5. Esse shape precisa dizer
quais verificações pertencem ao worker e quais fatos chegam ao entry; não solicitar
rows, SQL, credenciais ou erro bruto. Pode ser esclarecimento do contrato pelo
coordenador; não é pedido de waiver, decisão de release ou novo gate humano.

Não alterei desenho/QA para resolver isso, não consultei Dev3 e não inventei campos.
Sem essa definição, parar antes de produzir um entry parcial que aparenta cumprir
as provas exigidas. O unit source não foi escrito isoladamente para simular uma
entrega completa dos dois targets.

## Escopo preservado e rastreabilidade pendente

| Grupo reservado | AC | Contraprovas / oracle esperado | Estado |
| --- | --- | --- | --- |
| T014-PACK | 1/3/4/6 | TAR bounded, metadata/bin/closure, A×B, docs opcionais pré-declarados, bytes/modos/SRI/npm record | NOT_AUTHORED_NOT_RUN |
| T014-LAUNCH | 3/7 | expected criação A × observed B, lease/inode/hash/symlink/cancel; zero efeitos | NOT_AUTHORED_NOT_RUN |
| T014-CONTROL | 1/2/3/6/7 | guard real, replay/STOP/start pending/no ACK; reserva única e falsy/identidade | NOT_AUTHORED_NOT_RUN |
| T014-INSTALLED | 2/3/4/6/7 | pacote real; strict0,23 negativos intactos; PG/HTTP/CLI/oracle/PIDs/barreira | BLOCKED_CONTRACT_NOT_RUN |
| T014-SUPPLY | 5 | grafos/audit/licenças conforme owners existentes, não execução desta autoria | NOT_RUN_NOT_CLAIMED |

Os sete nomes privados de funções e seus parâmetros continuam os do desenho
efetivo: `decodePackAuthority`, `decodeLaunchProof`, `inspectCandidateArchive`,
`validateLaneRequest`, `runInstalledCandidate`, `createExecutionControl` e
`performCleanupStep`. Nenhum import de stub, ambient declaration, implementação
fake, cast de credibilidade ou arquivo auxiliar foi criado. Não há N/A de runtime:
core-only poderá usar somente os N/A já autorizados, quando houver implementação.

## Execuções, proteção e cleanup

1. **Autoria inicial:** skill Dev, leitura dos contratos finais/README/Constitution/
   core-config/story e `git status --short`; tudo untracked preservado. `RTK.md`
   ausente, limitação conhecida; não inferidas instruções.
2. **Continuidade:** briefing/handoff-list read-only e query filtrada a decisões;
   sem hit. Handoffs alheios e sessões paralelas não consumidos/lidos. Reuso do
   contexto fornecido QA-C907c78/templates11 e limites G3/G5, sem novo probe.
3. **Vínculo documental:** Python stdlib read/hash/JSON em RAM, cinco hashes,
   dez precondições, um added field e onze blocos. Conferidas as quatro ausências
   com `lexists:false` e ancestrais sem symlink antes de qualquer patch.
4. **Parada contratual:** patch somente destes dois reports e readback/hash textual.
   Nenhum gate ou fonte foi executado. Sem repetição de teste, autofix ou retrabalho
   de prompt; bloqueio de contrato não rotulado como finding de produto.

Nenhuma leitura dos três targets/manifests/lock/fixture009 WIP do Dev3, outputs,
leases ou receipts. Onze templates/23 negativos, produção011/012/013, scripts009,
helpers010 e ledger/story/plano/QA antigos intactos. Freeze limitado ao estado
**ausente** dos próprios dois targets; não existe freeze combinado ou fonte UTF8
para hashear. Valores null no JSON significam ausência, nunca hash inventado.

Zero TMP, child de produto, Pool/socket/HTTP/PG/container/rede alocado: cleanup0
por não alocação; nenhuma inspeção de recursos do outro owner. TSC/lint/test/build/
pack/install/ci/audit/import JS/runtime **NOT_RUN**. G3 exatas7/native1 não TSC PASS;
G5 **NOT_RUN**, sem waiver. Nenhuma publicação/push/PR/consumidor externo write ou subagente.

**Memória consultada: sim.** Reaproveitados desenho/delta/QA e contexto recebido;
nenhuma página durável ou handoff criado. Autor não aprova a própria entrega.
