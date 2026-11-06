# QA011 — delta O09/M06 e primeira SQL full pg-owned

**SCOPED_GATES_AND_SQL_SUBSET_VALIDATED_PENDING_NATIVE.**
**DELTA_FIX_ACCEPTED_SCOPED:** ORDER-01 e ABORT-01 fechados neste freeze; nenhum
finding novo. Suite integral **501/501 PASS**. SQL full **21 IDs / 47 markers**
concluídos, com **exit1 parcial, `complete:false` e `sqlSubsetCompleted:true`**.
Não é G3 PASS, AC3 nativo integral, HIGH, sinais, G4 global/G5/Done ou suporte novo.

## Review e disposições

| Finding | Delta / critério verificado | Resultado atual |
| --- | --- | --- |
| DEV011-PGOWNED-ABORT-01 | `transaction.ts:235`: append condicional por `Object.is`. Promoção imediata149, abort persistente, taint, drain e comandos intactos. Sem inspeção de unknown, flatten, Set/SameValueZero ou apagar causas distintas. | M06 PASS: snapshot `[abort]`, mesma identidade, rollback1/COMMIT0; demais regressões da suite passaram. CLOSED scoped. |
| TEST011-PGOWNED-ORDER-01 | `sql-executor.test.ts:342`: só troca observer/transaction no expected. Mesmas11 refs, entradas duplicadas, `orderedReasons`/Object.is e release-once mantidos; fallback já no client continua na categoria do desenho§7. | O09 PASS. Outros25 controles e9 PGC byte-idênticos; M06 não foi modificado. CLOSED scoped. |

`Object.is` mantém NaN reconhecido, -0/0 distintos e objetos diferentes separados,
sem ler propriedades/causes. Não se alegou duplicação pública de erro ou RLS bypass
no finding do snapshot. As duas mudanças foram reconstruídas como substituições
exatas de uma linha cada; prefixos/sufixos e helpers preservados.

Lidos integralmente os dois MDs/JSONs FINAL e o parecer QA762 de176 linhas.
Review do restante12/AC1–6 reaproveitado por hash; não houve nova revisão integral14
nem leitura/execução de parent WIP. Children66d44916/ab01f992 continuam inalterados.

## Freeze e fontes

- Abort JSON: `4896f7961d296799a12ad106bc6334fd6d7a9457a156368e9b13a4d45bcbc119`;
  source after `a72ff526876dc1d259b3ac0ac1073e5d62fde94c7908f33de2be5edfc5c28420`.
- O09 JSON: `cfe8553d93fcefd25bebb5b177610ce05ed8516293475e6af6a69b68771494f1`;
  source after `07c7fa4c07e1002c8775c18f39c9df433b262baf08f09047902d5d80b600061d`.
- Novo root14: `0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
  Receita: Dev6 original +abort overlay; Test8 original +lint3 +O09; pares
  `[path,afterHash]` lexicalmente ordenados, JSON UTF-8 compacto sem newline.
  Outros12 fontes byte-iguais ao freeze3844;5778 outros inputs tracked iguais.
- QA762 `762eea00c663eaf90598b62029cde9b259868ce67f5ba1d55df5ab80d1be06bd`,
  QA6cec, Dev6/Test8/lint FINALs e ADR0008/desenho9237 preservados.
- Sources14, novos records completos, argv/cwd/UTC/raw/exits, flags/grafos/tuplas,
  42 JS emitidos, inventários e receipts brutos disponíveis no JSON novo.

## Gates efetivos — uma execução cada

Node `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, npm CLI absoluto do
mesmo Node, cwd `/Users/satanare/dev/rls-drizzle`. `execute`009 original; ambiente
fechado. `/usr/bin/env` acrescentou somente HOME/TMPDIR own; configs user/global
vazios distintos/cache own, sem `.env`, credenciais ou NODE_OPTIONS herdados.

| Comando | UTC em05/11/2026 | Resultado |
| --- | --- | --- |
| `npm run lint` | 14:31:11.689Z–14:31:12.427Z | exit0, warnings0/errors0,53 files |
| `npm run typecheck` | 14:31:12.428Z–14:31:14.352Z | native1/exatas7/novas0, WAIVER_APPLIED; **não tsc PASS** |
| `npm test` | 14:32:53.682Z–14:33:50.529Z | exit0;501 PASS, fail/cancelled/skipped/todo0 |
| `node packages/tenancy/scripts/run-tests.mjs sql` | 14:37:13.909Z–14:37:41.949Z | exit1 parcial previsto;21 IDs/47 markers, nenhum caso selecionado não confirmado |

Pins instalados/lock: Node26.13.0, TS7.0.2, Drizzle**1.0.0-rc.5 exato**,
pg/@types/pg8.23.1. `strict:true`, EOPT true, skipLibCheck false, noCheck
ausente/default false; noEmitOnError base true. Nenhum pin/config/supressão novo.

Preparo único009: **full1 / target1 / emitter2 / wrapper0**, WAIVER_APPLIED.
Full45 fontes/664 grafo; target/emitter42/661;42 artefatos. Emissor condicionado
ADR0006/7 usa noEmit/noEmitOnError false sem mudar base/strict/includes.
As sete tuplas completas/path/posição/código/mensagem permanecem arquivadas;
não foram substituídas por aprovação de tipos ou suporte upstream.

**16 contraprovas removed +16 repaired009** executadas pelo preparer original:
native1 em ambos os modos,16 diagnósticos locais/códigos/colunas/messageHash exatos
por modo e sete conhecidos. Os16 TS2578 de repaired são intencionais; zero TS2578
novo na compilação normal. Os36 negativos011 e positivos/inferência intactos.
Sem alteração de scripts/oracles, shim/driver novo, noCheck ou filtro de suite.

Reporter **spec original**, não TAP fabricado:501 testes reais em48.292724917s.
56 grupos:26 controles +9 collector +21 manager, todos PASS, incluindo O09/M06;
demais445 testes PASS. Lanes/tooling internos originais não foram removidos.

## SQL full — resultado scoped

PG**18.6**, imagem `postgres:18.6-alpine`, ID
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
linux/arm64, Docker29.6.1. Role direta `fixture_app` verificada: sem superuser,
BYPASSRLS, memberships ou ownership. Factory/queries/comandos reais da revisão0f400.

- **21 IDs:**20 originais +PG-OWNED-ROOT-OPTIONS; lista/resultado por perfil no JSON.
- **47 markers assertions-completed:**text19, uuid14, override14. Não são47 TAP tests.
- AUTH/CTX, queries/writes/rollback/savepoints, TEXT/UUID/override, max1 A→B→A,
  overlap max2, timeout de statement versus acquire, preflight, retained-handle/GUC
  limits e ROOTOPTIONS foram alcançados pelas assertions nativas originais.
- `result.ok:true`, `sqlSubsetCompleted:true`; primary/cleanup ausentes,
  selectedUnconfirmedCases vazio, stderr SQL0 bytes. `complete:false`/native1
  mantidos; os blockers nativos do próprio report continuam explícitos.
- Oracle administrativo fechado18 e catálogo íntegros. Contraprovas originais
  dataset/missing-row/policy foram aguardadas/restauradas antes do oracle final;
  flag público `counterproofDetected:true`, sem inventar dump wire/tuplas por caso.
- Setter42602: work0, release(true)/remove/end1; **PID221 ausente**, substituto222,
  verificação `pg_stat_activity` e oracle anteriores ao fechamento do seu subpool.
- Nove outros witnesses de descarte têm release(true)/remove/end1 e replacement
  diferente. **Não são nove snapshots independentes de pg_stat_activity.**
  PIDs de reuse/overlap e counters reais estão preservados no report original.

O oracle final é aguardado antes do host Pool.end/Docker. Todos os8 subpools
atingiram terminal created=removed/acquire=release; host fechou com clients0/
leases0 antes de docker-cleanup-start. **Nove Pools fechados ao todo.** Não se usa
destruição do container como prova retrospectiva de um snapshot backend não coletado.

Handoff2, child AC3/availability, parent, sinais de produto, build/pack/install,
Nest/consumer/G5: **não executados**. Esta lane não prova as falhas SQL secundárias
nativas nem disponibilidade HIGH/sinais; também não certifica prepared/poolers,
SQL hostil, cache externo ou revogação de handles retidos.

## Receipt e integridade

Token único `e70ff7f0-36a8-4ecb-8dac-ff252466981c`. Runner original verificou receipt
antes/depois das units; QA chamou verifyReceipt após units e antes de SQL.
Bytes brutos **após units e antes de SQL iguais**, SHA
`600ee848da60055e6c3ecb2b0485e41dd478c1cc4f0a3682fbb9c12bbb9c0614`.
Mesmo preparo/inputs/42 outputs; nenhum segundo preparer ou JS stale.

Limite: collector externo não interceptou bytes anteriores ao runtime unitário,
pois `npm test` detém pretest+runtime sem hook. Não se adicionou watcher/split.
Os bytes capturados antes da SQL são reais, não reconstrução do receipt.

Após SQLexit1, o runner original **revogou o receipt**. Ausência conferida;
inventários42 e5780 hashes de inputs continuaram idênticos. Não se alega verifyReceipt
exit0 depois da revogação nem autorização para outra seleção sem nova admissão.
Output gerado permanece no path original, não foi apagado/adotado como recurso alheio.

## Cleanup e registro de execução

Sinais outer antes dos recursos; nenhum recebido. Runtime unit pid/pgid**39416**,
exit0; SQL**51190**, exit1. Ambos groupEmpty true, sem timeout/escalation/signal,
ESRCH confirmado. PID dos wrappers npm/compiladores não é exportado por execute009;
limite preservado sem inventar IDs ou repetir compilador para metadados.

Harness/full lane confirmaram ausência por IDs; conferência metadata-only original010
adicional (sem fixture/Pool) confirmou:
- container `3d1d9caaca723a662c6c6d88591a191a91074b63fc237c7100a003f2a9eca069` ausente;
- network `87edf7fcba01b5362c74030f0ae7271614109fe72651f30ed07c5f26022c835a` ausente;
- porta owned `127.0.0.1:63281` sem listener (`lsof`1, stdout/stderr vazios).

Helper010 metadata carregado sob receipt válido antes de SQL, utilizado somente
para essas leituras de IDs no cleanup; nenhum worker/proxy/admin SQL novo.
TMPs de gates/unit/SQL, incluindo node-compile-cache own, arquivados por
bytes/hashes e removidos **na mesma execução** com inode/dev/realpath e sem symlinks.
Sandbox negativo/staging/lease ausentes. Nenhum resíduo owned identificado;
nenhum recurso desconhecido apagado, prune ou global kill.

Execuções: R1 dois FINALs/metadata; R2 reconstrução das duas linhas/preservações e
freeze; G1/G2 gates novos por **finding** e código alterado; G3 preparo+suite única;
G4 primeira full SQL pelo mesmo receipt; R3 leitura dos resultados/witness scope;
selagem somente por raw/hashes. Compilações full/target/emitter/negatives e helpers
internos exigidos009 não foram removidos como dedupe. Nenhum retry/autofix,
falha própria nova de coleta, retrabalho de prompt, subagente/MCP midtask/novo
supervisor/polling ou reexecução OLD/probe/QA012014.

A primeira escrita destes reports foi cancelada por `environment_location_shutdown`
depois do SQL/cleanup. Evidência nativa estava íntegra; retomada apenas de escrita/
selagem, sem novo gate/teste. Não é finding do produto nem falha própria de parser.

Escritas QA somente neste MD e `evidence/011-pg-owned-unit-delta-review.json`, além
dos outputs nativos permitidos. FINALs antigos/source14/scripts/helpers/configs/pins/
story/plano/ledger não alterados. Parent nativo requer binding/admissão do freeze0f400
em frente própria, mesmo com child source inalterado. **Parada após entrega scoped;
AC3 nativo integral, HIGH, sinais, G4 global/G5 e Done permanecem PENDING.**

Memória consultada: **sim — QA762/QA6cec, dois FINALs e desenho reaproveitados;
resultados acima são novos, não PASS herdado dos históricos**.
