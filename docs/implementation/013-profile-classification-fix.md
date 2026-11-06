# Dev013 — F013-PROFILE-01: candidate estático, não aplicado

Data: **2026-11-04**. Status: **CANDIDATE_AUTHORED_STATIC_ONLY_NOT_APPLIED**.
**Produção ROOTWRITE NO-GO.** Story013 segue InProgress; nenhum QA/PASS/Review/Done.

## Evidência e conclusão estática

Lidos somente os trechos finais solicitados de
[`013-doctor-tests.md:459–480,742–797`](013-doctor-tests.md), o
[desenho §5](013-doctor-profile-design.md#5-policy-reconhecida-igualdade-estrita-não-parser-de-sql)
e o target FINAL `packages/tenancy/src/cli/policy-profile.ts`.
Não foi lido/pollado relatório QA em escrita nem o delta119 de outro executor.

Baseline conferida:
`3c717b421eed7676546ce219504f2272e5cc5fc4274a38fde27a3124d29ce609`.
Em `metadataEligibility:150–154`, o predicate ainda conta policies permissive
aplicáveis à role/PUBLIC **sem consultar command**. Duas dessas policies com
`r`/SELECT e `a`/INSERT satisfazem a contagem >1 e retornam
`finding/POLICY_EXTRA_PERMISSIVE` antes de examinar suas cláusulas/dependências.
O helper comum, portanto, **não eliminou estaticamente a classificação reportada**.
Isso é argumento do source FINAL, **não reprodução runtime do finding no FINAL**.
O resultado OLD permanece exclusivamente a evidência runtime do TestExecutor.

## Candidate mínimo

Alterado **somente no TMP owned** o predicate do ramo `policies.length > 1`:

```typescript
const applicable = input.policies.filter(policy => policy.permissive
  && policy.roleOids.some(oid => oid === 0 || oid === input.runtimeRoleOid));
const extraPermissive = ['r', 'a', 'w', 'd'].some(command => applicable.filter(policy =>
  policy.command === '*' || policy.command === command).length > 1);
```

Considera sobreposição da superfície de comandos conhecidos: SELECT `r`, INSERT
`a`, UPDATE `w`, DELETE `d`; `*` cobre os quatro. Preserva a aplicabilidade por
OID runtime ou **PUBLIC=0**, contando cada policy uma vez. Não infere memberships
nem interpreta USING/WITH CHECK ou semântica de uma query.

Consequências **por leitura estática, não testes executados**:

| Entrada permissive aplicável | Ramo proposto |
| --- | --- |
| `r + a`, mesma role | unsupported / POLICY_DECOMPOSITION_UNSUPPORTED |
| `* + *`, mesma role | finding / POLICY_EXTRA_PERMISSIVE |
| `* + r`, incluindo PUBLIC | finding / POLICY_EXTRA_PERMISSIVE |
| `r + r`, incluindo PUBLIC; analogamente `a`, `w`, `d` | finding / POLICY_EXTRA_PERMISSIVE |
| `r PUBLIC + a runtime` | unsupported / POLICY_DECOMPOSITION_UNSUPPORTED |
| unknown command sem par conhecido sobreposto | unsupported, nunca healthy/eligible |
| uma única policy `*` baseline | caminho original integralmente inalterado |

Policies múltiplas continuam retornando **antes de qualquer elegibilidade de
deparse**: finding se há sobreposição conhecida, unsupported nos demais casos.
Um command desconhecido isolado mantém o ramo original POLICY_COMMAND_DRIFT.
Se houver um par conhecido sobreposto além de outra policy unknown, o finding
permanece; não há rebaixamento geral de sobreposições para unsupported.

Um único hunk contextual, duas linhas líquidas adicionais. Prefixo/sufixo fora
desse hunk conferidos byte a byte contra o original: APIs, três literais Data,
gate de tipos/OIDs/collation, dependências fechadas/unknown, identidades e
single-policy recognizer inalterados. `catalog.ts`/`doctor.ts` e shared não foram
modificados. Não se abre deparse por falta de evidência.

## Bytes e freeze da proposta

Candidate UTF-8, **12552 bytes**, SHA-256:
`761e502e7e4308ebb00b3da3ebb3653a582af4f766925e5cccdb539bf46a0d9b`.

[Evidência nova](evidence/013-profile-classification-fix.json) contém:

- `original.sourceUtf8` e hash original exato;
- `candidate.sourceUtf8`, byte count/hash e diff contextual;
- hashes dos **oito sources FINAL antes/depois**, iguais;
- raciocínio estático, limites, execução e cleanup.

SHA-256 do JSON:
`969a3bbda48571fc68d118d7d9d9ce67fbe62de295f242e1f104b0e9229c77ec`.
Após cleanup, os bytes do candidate estão serializados somente nesse documento;
**nenhum `.ts` candidate foi escrito no repositório**.

## Execuções, limites e cleanup

1. Leitura dirigida: conferir finding/contrato/source FINAL; **finding**, estática.
2. `python3 -`: conferir oito hashes e copiar original/candidate para TMP exclusivo;
   **finding**, exit0, sem compiler/runtime.
3. Patch exclusivamente no candidate TMP: autoria mínima; **finding**.
4. `python3 .../serialize-candidate.py`: conferir hunk/UTF-8/hashes de produção,
   serializar bytes/diff e remover TMP na mesma execução; **finding**, exit0.
5. Conferência documental final `python3 -`: integridade dos registros/candidate e
   produção ainda intacta; não executa TypeScript/testes.

Sem falhas próprias ou retrabalho de prompt. **Nenhum tsc/typefeedback, emissão,
Node runtime, testes119/37, PG, driver callback ou mock executado.** Não há claim
de compilação, correção runtime, suporte ou QA. Não foi necessário construir
grafo focal; se houver typecheck futuro, não usar stubs nem harness WIP misturado.
Node26.13.0/TS7/pg8.23.1 e rigor vigente não foram alterados nem revalidados aqui.

TMP `dev013-profile-candidate-cy5bia1h` removido após serialização dos bytes e
ausência conferida. Zero filhos compiler/runtime, processos persistentes,
clients/pools/DB resources criados ou remanescentes. Nenhum teste/oracle
`2557ec...`, source de produção, story, registro de outro autor, QA, manifesto,
lock, script ou registro congelado do fix deparse foi editado.

## APPLY futuro obrigatório e condicionado

**Não aplicar agora.** São pré-condições cumulativas:

1. QA13 independente atual do deparse concluir.
2. Delta119 de outro executor confirmar o finding no FINAL.
3. Coordenador despachar **APPLY serial explícito**.
4. Na aplicação, rehash imediato do target deve coincidir com a baseline exata
   `3c717b...`; se divergir, parar. Validar também o hash dos bytes UTF-8 propostos.

Validação pós-APPLY pertence à fase futura autorizada. Este candidate trata
diagnóstico por comando, não demonstra leak nem equivalência SQL. A aplicabilidade
por role mantém o subset atual; não introduz análise de roles herdadas.

**Memória consultada: sim**, conversa/coordenador reaproveitados; sem MCP,
subagentes, gates, instalação, remotes ou polling.

## APPLY v1 — APPLIED_PENDING_QA_A

**Estado atual, 2026-11-04: APPLIED_PENDING_QA_A.** Esta seção sucede a fase
candidate acima, preservada integralmente como histórico. Seu NO-GO anterior foi
substituído **somente** pela autorização serial explícita desta chamada; não é
autorização para outros hunks, writers ou execução de gates pelo autor.

### Pré-condições cumpridas e rehash antes do patch

- Coordenador informou QA deparse **COMPONENT_FIX_ACCEPTED**, native0/37 pass.
  JSON final `docs/qa/evidence/013-deparse-fix-review.json` conferido por SHA-256
  `467d8bd3dc1554238670aeb29d8d55bb0de4cd18f8f61f9f0d230905118673c7`.
  Resultado independente anterior, não executado novamente nem ampliado aqui.
- Lido TestExecutor FINAL [`013-doctor-tests.md:799–910`](013-doctor-tests.md):
  F013 confirmado no FINAL3c717b, grafo16 native0 e119 testes/117 pass/2 fail.
  Relatório/raw OLD e FINAL continuam intactos no registro de seu owner.
- Oito sources CLI rehashados antes: todos iguais à baseline congelada. Target
  `policy-profile.ts` **3c717b...** e unit **2557ec...** conferidos integralmente.
- Candidate UTF-8 e hash **761e502...** conferidos antes do patch. Nenhuma
  divergência, cópia por cima ou reconstrução de grafo/harness foi necessária.

### Mudança aplicada e hashes atuais

Aplicado via **patch contextual** exclusivamente o hunk serializado no JSON
candidate, em `packages/tenancy/src/cli/policy-profile.ts`. Os bytes resultantes
são exatamente `candidate.sourceUtf8`, SHA-256:

`761e502e7e4308ebb00b3da3ebb3653a582af4f766925e5cccdb539bf46a0d9b`.

Entre os oito sources CLI, **somente esse target mudou**. `catalog.ts` a7b463...,
`doctor.ts` a651fe..., `main.ts`, `index.ts` e os três parsers/outputs continuam
nos hashes anteriores. Teste deparse **1e0e202...** também intacto. Gate de tipos/
dependências/identidades antes de deparse, shared e literais Data não mudaram;
as várias policies continuam sem caminho `eligible`, só finding/unsupported.

Transferência excepcional de ownership limitada a **ONE expectation** no unit:

```diff
 const negativeCaptures = [
-  ['policy-true', 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED'],
+  // Metadata precedes expression comparison; this capture lacks tenant-column edges.
+  ['policy-true', 'unsupported', 'POLICY_DEPENDENCIES_UNSUPPORTED'],
```

`packages/tenancy/tests/doctor-profile.test.ts`:

- Antes: `2557ec8868111459b4c49e82946b5face193e69c4dd964184d5d37da699b9b6d`.
- Agora: `7a01586415f3f8491a6c8dbc781e4d50c7ccf4bd86323cf825f968b70e087210`.

Reverter somente a reason e o comentário recupera o hash original inteiro: nenhum
outro byte/oracle/expectation foi alterado. Decomposição `r+a` continua esperando
unsupported; positivos Data, FOR ALL extra e demais razões permanecem intactos.

### Por que essa única reason muda — não neutralização genérica

Derivação independente do output do teste: o contrato remediado manda validar
metadata/dependências **antes** de deparse/comparação SQL. A captura Data imutável
`policy-true`, `Fixture Text.parents`, contém USING/CHECK `true` e **uma única**
aresta `pg_class`/OID16387/subId0/deptype `a`, sem as duas arestas da coluna tenant.
Ela não satisfaz o multiconjunto fechado exigido (relação1 + coluna2); portanto
deve parar em `POLICY_DEPENDENCIES_UNSUPPORTED`. **Status permanece unsupported.**

Contrafactual preservado: o mutant sintético SQL-byte `'true'` que mantém as três
arestas da baseline pode chegar ao comparador de expressão e continua esperando
`POLICY_EXPRESSION_UNRECOGNIZED`. Esse oracle e os demais negativos SQL-byte não
foram tocados. Não se ampliou conjunto de razões aceitas, não se removeu assert,
nem se modificou produção fora do candidate para imitar o resultado119.

### Execuções e handoff de freeze

| Execução | Motivo/classificação | Resultado |
| --- | --- | --- |
| Leitura dirigida dos registros finais e unit transferido | finding: confirmar scope e precondições | sem execução dos sources lidos |
| `python3 -` read-only precheck | finding: hashes source8/unit/candidate/QA/Data e dependências reais da captura | exit0, SERIAL_APPLY_PRECHECK_OK |
| Patch contextual source + ONE expectation/comment | finding: autorização serial explícita | aplicado, nenhum outro source/test editado |
| `python3 -` read-only postcheck | finding: igualdade com candidate, source8 e reversão exata do unit | exit0, SERIAL_APPLY_STATIC_INTEGRITY_OK |
| `python3 -` read-only documental final | finding: histórico candidate/append APPLY, hashes e cleanup | sem runtime ou gate |

O JSON ganhou somente `currentStatus` e `applyV1`, sem sobrescrever os campos
candidate. Removendo esses dois campos e serializando no formato original,
recupera-se seu SHA histórico **969a3b...**. `applyV1` registra source8 antes/depois,
unit antes/depois, diff da expectation, proveniência e validação pendente.

**Nenhum lint, tsc/typecheck, pretest/test, build, runtime119/37, CLI ou PG executado
nesta chamada.** Sem resultados PASS autorais; tudo pós-APPLY fica **PENDING QA-A**.
G3 continua parcial, não TS PASS; G4/G5 sem novas exceções. Este APPLY não concede
aceite humano AC3 de011 nem fecha finding/story. Story013 segue **InProgress**.

Nenhum TMP/filho compiler-runtime/processo persistente/client/pool/DB resource
criado; TMP histórico continua ausente. Sem alteração de helpers/harness atual,
configs, manifests, locks, scripts, QA, story ou registros de outro owner.

**Freeze ALL TS sources/tests/scripts para despacho serial QA-A pelo coordenador.**
Este owner encerrou edição dos dois arquivos; **zero root writers próprios
remanescentes**. Ausência de outros writers e Nest/code11 somente staged/TMP são
estado informado pelo coordenador, não inspeção ou promoção desses candidatos.
O próximo owner independente executará os gates ROOT lint/typecheck/test/build;
não remover inputs reais para obter verde. Provas PG futuras exigem native0 focal
antes do runtime, sem substituir o gate raiz ou autorizar sua execução nesta lane.

**Memória consultada: sim**, autorização atual e handoffs finais reaproveitados;
sem MCP/subagentes/npm/install/DB/remotes. Sem falhas próprias ou retrabalho de prompt.
