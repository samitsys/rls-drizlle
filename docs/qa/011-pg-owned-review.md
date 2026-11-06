# QA011 — revisão independente do freeze pg-owned

**CHANGES_REQUIRED — lint bloqueador; runtime não executado.** Revisão estática
integral dos 14 fontes e AC1–6 concluída. Três findings MEDIUM, todos Test011;
nenhum outro defeito de produção confirmado. Não é aprovação dos AC nem G4/G5/Done.

## Findings consolidados

| ID | Severidade / owner | Path e posição | AC | Evidência |
| --- | --- | --- | --- | --- |
| TEST011-PGOWNED-LINT-01 | MEDIUM / Test011 | `packages/tenancy/tests/executor-implementation.types.ts:158:11` | 6 | `tx.db = tx.db;` dispara `eslint(no-self-assign)` |
| TEST011-PGOWNED-LINT-02 | MEDIUM / Test011 | `packages/tenancy/tests/support/pg-owned-transaction-fault.ts:297:49` | 3/6 | `throw new Error('PG_OWNED_CLOSE_INCOMPLETE')` no cleanup dispara `eslint(no-unsafe-finally)` |
| TEST011-PGOWNED-LINT-03 | MEDIUM / Test011 | `packages/tenancy/tests/support/active-client-fault.ts:170:44` | 3/6 | `throw new Error('FAULT_CLOSE_INCOMPLETE')` no cleanup dispara `eslint(no-unsafe-finally)` |

**Reprodução efetiva dos três:** única execução de `npm run lint`, exit1,
`oxlint src tests scripts --deny-warnings`: **3 warnings / 0 errors, 53 files**.
Impacto: viola zero-warnings e impede preparo, suite e SQL neste freeze. Warnings
não estão no waiver de tipos. Raw completo, argv, cwd, UTC, exits e hashes no JSON.

**Critérios de correção, sem autofix por QA:**

1. Preservar o negativo `pg-owned-readonly-view` com RHS independente e corretamente
   tipado, sem self-assignment. A falha esperada deve continuar demonstrando readonly,
   não um erro de tipo artificial; sem supressão nem relaxamento de lint/types.
2. Reestruturar a espera/resultado de fechamento do child AC3 sem controle `throw`
   lexicamente no `finally`; manter deadline, end/remove/leases, `END.ok=false` em
   falha e resgate por ownership. Não transformar cleanup inconclusivo em sucesso.
3. Mesmo critério para o child availability, preservando drain do callback e **sem
   acrescentar handler externo `client.error`** que masque o cenário fatal.

Os dois throws têm `catch` interno que marca falha. O finding de lint **não prova**
sobrescrita do primário, falha de cleanup ou indisponibilidade runtime. Nenhum desses
children foi executado. Correção/nova rodada dependem de código novo e despacho central.

## Freeze e revisão

- Dev6 JSON: `578b01922176af8057f7dc29418d26efbf48ff7684a4b0d1b28fc2e109681126`;
  manifest `f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`.
- Test8 JSON: `6ba69fdf76696781aae72b180c3f41c454e938509615211f758e031b3461bdeb`;
  manifest `da3b8a035f7678d15f87bc4c14a90d71983c76cbfa2af483862eb812b8723d0c`.
- Combinado14 antes, após gates e na selagem:
  `c185d79391d4561b054f1cb3ae7ca8efd2a093922ed74621e0747546c95177b4`.
  Receita: pares `[targetPath,afterHash]` lexicalmente ordenados, JSON UTF-8 compacto,
  sem espaços/newline. Dev usa `files[].afterSha256`, não fontes UTF-8 inexistentes.
- MDs Dev/Test, ADR0008 e desenho732 linhas lidos integralmente. ADR SHA
  `5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`;
  desenho `9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`.
- Fontes14 UTF-8/hashes capturados em `freeze.sources`; Test8 parents/diffs
  reconstruídos e manifests conferidos. Observer e acquire/dispatcher byte-idênticos
  ao parent; isso preserva proveniência, **não transfere PASS antigo ao novo manager**.
- 26 corpos de controles preservados +9 collector +21 manager = **56 grupos
  autorados/revisados, zero executados nesta rodada**. Lidos todos os14 arquivos,
  inclusive integration1–1021 e os dois children; mapa de ranges no JSON.

### Rastreabilidade AC1–6

| AC | Revisão estática / limite atual |
| --- | --- |
| 1 | Factory/barrel reais, `TenantTransaction{db,transaction,rollback}`, query Pick e inferência no grafo atual. Sem tx nativa falsa, ORM lifecycle/internals/novo driver. Sem aceite runtime/consumer. |
| 2 | Validação/options → scope/authorizer → acquire → BEGIN/preflight/setter parametrizados → callback; mesmo client para queries/comandos. Sem limpar sessão silenciosamente. Ordem SQL real ainda não executada. |
| 3 | Reserva síncrona/stack/taint/drain e recuperação antes de reutilizar parent. Collector único após cleanup, leitores independentes, ordem/categorias/Object.is/falsy/Aggregate externo opaco. ACK de COMMIT exige COMMIT; falha após tentativa não inventa retry/ROLLBACK. AC3 nativo integral PENDING. |
| 4 | Full seleciona **21 IDs**: 20 originais +ROOTOPTIONS; handoff2 não integra full. Schema/fixtures/oracle18 preservados. **SQL executado: 0 IDs / 0 markers**; nenhuma prova nova de RLS/role/PG. |
| 5 | API serial/leaf/closed/abort e root options revisadas; getter não revoga aliases, SQL hostil/GUC/cache externo não viram sandbox. Concorrência/handoff/timeouts/sinais do novo freeze ainda por executar. |
| 6 | 16 directives009/linhas/statements/colunas/oracles intactos;36 negativos011 e positivos no noEmit atual, zero TS2578 novo. Contraprovas removed/repaired não executadas; três warnings bloqueiam o gate. G5 não aprovado. |

### Child AC3 — somente análise estática

`pg-owned-transaction-fault.ts` SHA
`540dd5ce033aa12575eb09317ccaa320839997dc9297aa6aca0bc3894740bbd7`:
dez cenários root rollback healthy/fault, savepoint recovery, RTO fault, RELEASE
fault com/sem P, combo child/root, COMMIT healthy/unknown/tag ROLLBACK revisados.
**Zero cenários executados; nenhum aceite geral para essa lane.** Parent WIP não lido.

Protocolo `pg-owned-v1`: CONFIG/RESUME fechados por nonce/fase/keys, gates e proof
sem serializar causas/SQL/params/credenciais. Forma localhost não prova ownership:
o parent deve verificá-lo antes de enviar CONFIG. P e secundários são refs reais
comparadas em RAM; `deliveredOrderStable` prova estabilidade da entrega, não
causalidade wire sozinho. `nonEventSecondaryCount` exige separação dos eventos,
mas só frames/ACKs, fase/PID/socket e witnesses independentes do parent podem
certificar as falhas SQL. `END.ok` ou contagem isolada não bastam.

Esse child instala witness regular `client.error` **apenas na lane AC3**; não
substitui availability/HIGH do `active-client-fault.ts`, que permanece sem handler
externo. Limites010: conexão2s/query4s/statement3s/close6s; idle-in-transaction24s
apenas nesse Pool de teste. Gate timeout/sinal invalida, não é secundário SQL aceito.
O parent continua obrigado a provar backends/oracles18/19 antes dos ACKs de verificação,
oracle18 antes de Pool.end e ausência de todos os backends antes de Docker. Cleanup
inconclusivo não autoriza destruir a fixture para esconder resíduo. Sinais instalados
não equivalem a provas de sinais executadas.

## Gates efetivos — uma execução cada

Runtime usado: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`;
cwd `/Users/satanare/dev/rls-drizzle`. npm CLI absoluto do mesmo Node, configs
user/global vazios distintos e cache em TMP owned, ambiente fechado pelo `execute`
original009; sem `.env`, credenciais ou `NODE_OPTIONS` herdados.

| Comando | UTC início → fim em 05/11/2026 | Exit / resultado |
| --- | --- | --- |
| `npm run lint` | 13:24:01.257Z → 13:24:01.987Z | 1;3 warnings,0 errors; FAIL |
| `npm run typecheck` | 13:24:01.988Z → 13:24:04.569Z | 1; sete tuplas exatas aceitas, inesperadas0; WAIVER_APPLIED, **não tsc PASS** |
| `npm test` | não executado | NOT_EXECUTED_BLOCKED_BY_LINT |
| `node packages/tenancy/scripts/run-tests.mjs sql` | não executado | NOT_EXECUTED_BLOCKED_BY_LINT |

O typecheck foi coletado apesar do lint falho, conforme solicitado, sem retry.
Compiler noEmit nativo1 entre13:24:03.331Z–13:24:04.379Z;45 fontes efetivos/664
entradas no grafo, incluindo14 novos. As sete tuplas completas estão preservadas
em `typecheckGeneratedEvidence.record.classification.diagnostics`: quatro TS2420
e três TS2307 em Drizzle. Nenhum novo TS2578. Flags efetivos: `strict:true`,
`exactOptionalPropertyTypes:true`, `skipLibCheck:false`, `noEmit:true`,
`noEmitOnError:true`; `noCheck` ausente/default false. Pins instalados/lock:
TS7.0.2, Drizzle**1.0.0-rc.5 exato**, pg/@types/pg8.23.1. Nenhum relaxamento.

Pipeline009 `compile-checked.mjs` inalterado SHA
`bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588`.
Os16 oracles originais code/column/messageSha256 foram conservados no JSON;
preservação textual não afirma que removed/repaired passaram. **Preparer0,
removed0/repaired0, full/target/emitter/wrapper não executados.** Não houve emissão
nem receipt fresco: before/after não aplicáveis, nenhum receipt consumido/revogado.
Outputs/receipts preexistentes não foram usados nem apagados. Build/pack/install0.

Raw SHA-256:
- lint stdout `c06538545547d142e21c135a48150dbd57e7206913c0b2ef101aac9fccd16a63`;
  stderr `1daff73c7fbb6985656282bca80727f7a926fe2483aee9ef632f0d62db14bfc7`.
- typecheck stdout `5a2d88761e0874ea207dd160b351a309e1c5d3adf31fe5cb8c7b5e42348a02d6`;
  stderr `6ef754901de4784590a57ddbf6407bdef43eb22f1c6e12edffa827aeb2ef95b2`.
- output original `.checked-typecheck.json`
  `7972a178b993b167608d0f3c69c18bc9dd5d1863a5cf0a6804f593b8ae00cd0f`, copiado
  integralmente no JSON QA e mantido no path gerado permitido.

## Execuções, cleanup e parada

Registro detalhado em `executions` no JSON:

1. R1/R2: leituras Node26 de shapes/manifests e freeze14, antes dos gates.
2. G1/G2: lint e typecheck reais, uma execução cada, pelo `execute` original009.
   Version/showConfig internos do gate são registrados no output original, não
   compilações extras disparadas pelo QA.
3. R3/R4: leitura de metadata/raw reteve grafos/paths demais na apresentação.
   **Falha própria de instrumentação**, não finding do produto.
4. R5: apresentação dirigida dos mesmos dados para corrigir essa falha; R6:
   receitas/diffs/identidades dos inputs. Sem reexecutar compilador/teste.
5. R7: audit estático dos14, UTF-8/diffs,26 corpos,56 grupos,16/36 negativos,
   pins/flags e5780 hashes de inputs. R8: único snapshot read-only `ps` de cleanup.
6. R9: leitura do tail do próprio JSON para patch seguro; selagem final somente
   por leitura/hash, sem novos gates. Leituras/editor não são cenários runtime.

Nenhuma repetição de gate/teste, retrabalho de prompt ou autofix. TMP
`QA011pg-gates-tEMYQ9` removido e ausência confirmada na própria coleta; ausência
reconfirmada e census de comandos com esse ownership token vazio. Sinais outer
registrados antes dos gates, nenhum recebido; timeout120s e grupo tratado pelo
helper original. **Limite de metadados:** `execute` usa spawnSync/reap e SIGKILL
do pgid exato, mas não retorna PID/PGID; não há prova retrospectiva de ESRCH por ID
numérico no raw. IDs não foram inventados nem motivaram rerun/novo supervisor.

Nenhum Pool/client/fixture/container/rede/proxy/child de produto criado. Portanto
ausência de backend/container/porta não é um teste SQL executado; é não aplicável.
Nenhum resíduo owned identificado; root lease ausente;5780 hashes tracked intactos
e14 arquivos regulares conferidos. Recursos/outputs desconhecidos não foram apagados.

Escritas QA somente neste MD e `evidence/011-pg-owned-review.json`; saída typecheck
original permitida à parte. Fontes/configs/helpers/pins/FINALs/story/plano/registro
do coordenador não alterados. Sem subagente/MCP midtask/novo supervisor/polling.

**Parada:** lote completo devolvido ao autor/coordenador; lint exige remediação.
AC3 nativo integral, HIGH novo, handoff/sinais do novo freeze, G4 global, artefato,
consumer/G5 e Done continuam **PENDING**. Não foi concedido suporte novo.

Memória consultada: **sim — prompt, ADR/desenho e FINALs anteriores reaproveitados
somente como oracles/mecanismos; não como PASS deste freeze**.
