# Story023 / X02-01 — QA independente R1

**PASS no recorte source-only pg direto, local experimental. `deliveryApproved: true`.**
**24/24 records únicos P01–P08 × text/uuid/override; T01 PASS/CLEAN; zero findings.**
Cinco gates frescos native0, cleanup confirmado. Não é ALL-01, suporte instalado,
PgBouncer, postgres.js, retry transparente, LRU ou aprovação G4 global.
Story e ledger não alterados pela QA; fechamento pertence ao coordenador.

Evidências: [`evidence/023-pg-prepared/r1/`](evidence/023-pg-prepared/r1/),
denominadas **R1/** abaixo. Workdir de todas as execuções:
`/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Main, cópia Symphony, produto, testes, scripts, configurações e dependências não
foram editados por esta revisão. Sem commit, push, PR, merge ou publicação.

## Freeze e identidade

Hashes **iguais antes/depois**, conferidos contra o despacho, não aprendidos do run:

| Input sob `packages/tenancy/` | SHA256 |
| --- | --- |
| `tests/support/pg-prepared-cases.ts` | `cdda44db5efdd1b5323697332f8f7c98a8406e9418d447a40f055687f355ee62` |
| `tests/sql-executor.integration.ts` | `7dc725a649146b5392c96eb18bda53d97ece4405796bf655a99670b9f1a25a1e` |
| `tests/pg-prepared.types.ts` | `6c72f2d6e078c53d79ea7ac338666612f4baff9d679697ab214a4b4e9b5c7d74` |

- Core022: **21/21** iguais à closure; digest
  `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
- Inventário global fonte/scripts/config/manifests/lock/fixtures: **158 paths**,
  digest antes/depois `cbee32156d5c27a11e278fa2c2ce27e9071223b5f8987cf7e0191f6d146963f4`.
  Somente os três paths autorizados diferem do inventário156 R6.
- **10012 arquivos de dependências** iguais à R6 e entre antes/depois; digest
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
- Checker global: **10158 inputs /1263 arquivos no grafo**, sem excluir helpers,
  probes ou dependências. `strict:true`, EOPT true, `skipLibCheck:false`,
  `noEmitOnError:true`, NodeNext; negativos anteriores preservados.
- Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**, Drizzle **1.0.0-rc.5**,
  pg/@types/pg **8.23.1**, Nest **12.3.3** físicos. Patches020/022 preexistentes
  inspecionados pelos receipts; **CLEAN/native0**, sem aplicação QA ou fallback waiver.
- Prepared executado em PostgreSQL **18.6**, `postgres:18.6-alpine`, linux/arm64,
  Docker **29.6.1**, digest
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
  Context matrix original também percorreu suas imagens existentes, sem mudar pin.

Provas: `before-freeze.json`, `after-freeze.json`, `*-dependencies.json`,
`dependencies-preserved.json`, `physical-versions.json`, `impact-and-retention.json`.
Os dois arquivos freeze têm SHA256 idêntico
`1a1b29724e37c72f54a9feeaccf384a7e68cdf0b2623c914ab228cb92e9f4900`.
Seal R6 anterior preservado integralmente.

## Execuções — uma rodada, sem replay de produto

Todos os comandos npm usam o executável absoluto
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/npm`, PATH pinado, HOME/cache/npmrc
owned, sem `.env`/DSN/PGPASSWORD herdado. Reutilizados coletor022 R6 e sua cadeia
selada, `superviseRuntime`, budgets900000ms e scratch sob TMPDIR aprovado.
Execução longa background com notificação, timeout externo0, sem polling/sinais.

| Execução | Motivo | UTC em 2026-11-08 | Native exit / resultado | PID=PGID externo |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade do runtime |02:30:12.176–12.469 |0/v26.13.0 |57478 |
| `npm --version` | Identidade do npm |02:30:12.471–12.757 |0/11.20.0 |57480 |
| `npm run lint` | Código023 novo |02:30:16.925–17.641 |0; zero warnings/errors |57999 |
| `npm run typecheck` | Tipagem global/T01 no freeze novo |02:30:17.700–20.883 |0/CLEAN |58340 |
| `npm test` | Regressões no freeze novo |02:30:20.924–02:31:51.553 |0; **2187/2187**, fail0 |58814 |
| `npm run build` | Artefatos/exports no mesmo freeze |02:31:51.597–02:32:00.645 |0/CLEAN |62849 |
| `npm run test:sql` | Novas testemunhas prepared na lane obrigatória existente |02:32:00.683–02:33:35.002 |0; **24 prepared +47 records históricos** |63131 |
| `node R1/verify-absence.mjs` | Consultas readonly dos dez IDs owned, não rerun SQL |02:34:11.990–12.497 |0; dez ausências |88186 |

`pretest`, build e `test:sql` fazem suas preparações normais previstas nos scripts;
emissão test94/build80, full/target/emitter/wrapper native0. Os negativos normais
continuam removed native1/16 diagnósticos e repaired native1/16 TS2578. Não houve
invocação manual duplicada, instalação, pack, consumer, HTTP, B3 focal ou tooling
standalone. Literal de tipos novo não modifica helpers de tooling.

Demais execuções: preflight, revisão estática, redução do delta do runner à R6,
extração de JSON, leitor independente, snapshots finais e seal, sem executar produto.
**Uma falha própria de instrumentação corrigida:** ausência do staging foi inicialmente
verificada com `outDir` relativo à raiz; o leitor foi reforçado para resolver contra
`packages/tenancy`, usando os mesmos receipts/brutos. Três paths corretos ausentes,
nenhum teste repetido. Consulta inicial ao arquivo herdado `/Users/satanare/RTK.md`
retornou ausente, sem efeito sobre gates. Sem finding/retrabalho de prompt/delegação.

Argv/env/UTC/exit/scratch completos: `execution-summary.json`, `*-launch.json`,
`*-invocation.json`, `*-supervisor.json`; stdout/stderr integrais preservados.

## ACs — decisão independente por caso

O leitor QA fixa **seu próprio literal 8×3** e compara multiconjunto exato, não
deriva sucesso do catálogo do helper. Cada par aparece uma vez; todos completed,
oracles antes/depois true, leases equilibrados e cleanup local associado ao outer.

| AC / caso | text | uuid | override | Prova/limite conferido |
| --- | --- | --- | --- | --- |
| AC1/P01 ABA-NAMED |PASS|PASS|PASS| A/B/A, SQL/nome constantes, catálogo session-local e mesmo client/PID; rows1/2/1 e crossTenant vazio. GUC correto dentro/null fora. |
| AC2/P02 PLACEHOLDERS |PASS|PASS|PASS|12 execuções/perfil; ordem lo/hi/pick/pick, binds independentes, valores distintos/repetidos e vazio cruzado; mesmo SQL/session/PID, sem tenant literal. |
| AC3/P03 AUTH-NO-ACQUIRE |PASS|PASS|PASS|Missing/spoof negados por códigos específicos; acquire0/callback0. Authorizer pendente com barreira causal0/0 antes de liberar; execução autorizada posterior. |
| AC4/P04 WORK-ERROR-ROLLBACK |PASS|PASS|PASS|INSERT923 seguido de erro22012 real, cause preservada, oracle18 sem escrita; release(true)/remove/end uma vez, backend antigo ausente e B em novo client/PID. Não healthy reuse. |
| AC5/P05 HEALTHY-REUSE |PASS|PASS|PASS|Commit do executor + testemunha SQL BEGIN/set_config LOCAL/prepared/ROLLBACK; GUC null no mesmo PID saudável e próximo tenant B correto. |
| AC6/P06 RECONNECT-REPREPARE |PASS|PASS|PASS|Checkout/release(true) explícito em finally, remove/end, PID antigo ausente, client/PID novo, catálogo vazio antes/presente depois, mesmo nome/SQL. Não fault network. |
| AC7/P07 DISCARD-PLANS |PASS|PASS|PASS|SQL DISCARD PLANS real; nome/texto mantidos, mesmo PID, B→A correto. Registra contadores públicos; não mede contagem de replan nem chama isso de deallocation. |
| AC8/P08 DEALLOCATE-CLIENT-STATE |PASS|PASS|PASS|DEALLOCATE nominal remove servidor; mesmo client/nome/texto falha26000 previsto antes do run. Cause nativa, sem retry/internals; descarte e reprepare explícito em nova sessão. |
| AC9/T01 TYPES |PASS|—|—|Compile-only: resultado exato `{ id:number }[]`, negativo number→string efetivo. RC.5 expõe `Record<string,unknown> \| undefined`; não promete rejeição estática de placeholder ausente/tipo incorreto. |
| AC10 ORACLE-CLEANUP |PASS|PASS|PASS|Dataset canônico externo à query,18 rows oracle privilegiado; role restrita/policies/grants preservados,24 records únicos, outer pool e recursos ausentes. |

PIDs das gerações (clientIDs públicos próprios1→2→3→4 por perfil):

| Perfil | P01/P02/P03 e P04 antes | P04 replacement /P05 | P06 replacement /P07 /P08 antes | P08 replacement |
| --- | ---: | ---: | ---: | ---: |
| text |458|570|629|687|
| uuid |1016|1128|1186|1243|
| override |1573|1685|1742|1799|

O reader compara SQL/binds/rows, inventários, GUC, eventos e transições nas ações
brutas. `sql-report.json` SHA256
`5bd4fcc20a2f8546fcd07e0e01b7a9836f3e09702c010013c95190bed53deff8`;
`sql.stdout.log` SHA256
`fe2bff9ce0091f2043290b1440395c187542533942415598f96e9fbdbe006db1`.
Resumo dos24: `prepared-summary.json`; checker/flags: `common-summary.json`;
outer/context/security/scan: `additional-verification.json`.

## Revisão crítica e preservação022

- Todas as oito chamadas `perform` são aguardadas; `pgPreparedCases` é awaited
  dentro de `reuseAndLimits` max1, chamado pelo loop dos três perfis. Assertions
  propagam falhas ao owner, sem catch best-effort ou exit0 com caso incompleto.
- Retirar somente o delta023 do runner em memória reproduziu o hash R6
  `621d8356f8866511e2ca12540a0aba24f0dd2a829d754c4df6c7e94bc7f7139f`.
  Classifier/seletores/harness/fixtures não foram modificados. Helper apenas usa
  APIs públicas e observação de clients por eventos, sem bookkeeping privado.
- Prepared/builder é reconstruído dentro de cada tx; nenhum handle fechado é
  executado. Listener cleanup em finally; authorizer/barreiras fecham pendências;
  descarte e ausência têm deadlines existentes, sem sleeps como única causalidade.
- Runtime `fixture_app`, superuser/bypass/ownership false; policies FORCE, grants
  e role conferidos pela fixture original. Oracle segregado não executa trabalho
  protegido. Credenciais plaintext ausentes dos padrões de logs/env examinados.
- **47 records e21 selectedCases exatamente iguais aos R5**, comparação integral,
  sem adicionar prepared ao corpus022. Os três blocked objects originais e
  `nativeObligationsExecutedHere:[]` permanecem iguais. `fullSqlCorpusCompleted:true`
  significa scoped corpus; **`complete:false` e `fullG4Approved:false` intactos**.
- Context matrix original: quatro fixtures,16 markers, oracles íntegros e pools
  fechados no SQL fresco. Não se atribui execução nova aos native011 históricos.

**Findings: nenhum; sem IDs de remediação abertos.** Limites de tipos/lifecycle
estão explicitados, não corrigidos artificialmente ou convertidos em suporte geral.

## Reuse histórico por impacto

Memória e QA022 R6 foram reaproveitadas para ambiente, guards, supervisor, inputs e
cleanup; documentação da tarefa reutilizada do coordenador: node-postgres queries
(pg8.23.1), Drizzle perf-queries (RC.5), PostgreSQL18 DEALLOCATE/DISCARD. Nenhuma API
externa implementada nesta QA; docs rolling não substituem prova do pin local.

R6 tooling29/units2187/installed156 continuam **históricos**, não PASS023 instalado.
HTTP R5/B3 e obrigações nativas retidas na closure022 não foram reexecutados nem
promovidos. Produto/export/deps/scripts inalterados justificam não refazer consumer,
HTTP ou B3. SQL foi reexecutado apenas pela aresta comprovada de prepared novo na
lane existente, sem criar selector para contornar o corpus.

## Cleanup — mesma execução, ownership explícito

`cleanup-runtime.json`, `independent-resource-absence.json`, invocations e relatório
SQL comprovam **dez grupos externos/inner ausentes**, oito scratches de launcher
ausentes, três staging dirs ausentes e leases workspace/patch ausentes. Sem
timeout/escalation/resíduo. Pools/leases/listeners/sockets aguardados antes de
Docker teardown; sessão/backend some com os containers owned ausentes.
Cada lane reuse: **created7=removed7, acquire67=release67, poolEnded:true**;
demais cinco subpools também equilibrados, host runtime fechado/leases0,
`unconfirmedOwnedPools:0`. Context pools com created=removed/acquired=released,
errors0/ended true, quatro fixtures com oracle/ausência confirmados.

IDs completos independentemente consultados (native0/saída vazia, somente owned):

| Recurso | Container | Network |
| --- | --- | --- |
| Context1 |`0e1fe3482a7c925c70d570ac89b950565541bb2fa43ab3f39b871743674c9cf0`|`e17c628d2ba8c5a903256a049edcc9e82d49ce29a74a6fb6798a2616d2dc021b`|
| Context2 |`4bd7c99edff7180008de4e882e45faf0c870a33709e22505182b0efc3a218e93`|`01ebfc0a5eb1975527113574ccbd9957cf5c8af5173e64067d658d7d09e0a0ad`|
| Context3 |`dcd68a708fc7aca24795f890edd50d734d7c870384f561c4ff63862beeb8fffd`|`02ad3ecdbcc5333185dd23a3d92fcb12260ddec9ed62e9daeba43dc18f227a75`|
| Context4 |`07aec81bebfbf3b13b6a3c5003cec6275ce34c8c58cca993c7b51265f217c9bd`|`e0134a19a52a11b1b3cec20bb9ad7b36ee878520aabd16d132506cf3dac5012b`|
| PG-D |`fed49fb42735b0168e1e58a278cdde93d972532e68345aa7a000877e7a8fd532`|`7b1f5f6216ed21c50415ec8a668c3baeec2d892cb516f5d1688f54d018549000`|

Paths/IDs de scratches e PGIDs completos em `execution-summary.json` e
`cleanup-runtime.json`; old-backend absence em cada P04/P06/P08. O harness removeu
seus recursos após close ACK; a QA apenas confirmou por IDs, sem cleanup por prefixo
ou intervenção em recurso desconhecido. Outputs normais dist/.test-dist/receipts,
dependências e patches autorizados permanecem intencionais.

**STOP:** entrega apta ao fechamento pelo coordenador, sem autorizar X02-04,
novos recursos, rodada extra ou composição instalada ALL-01.

**Memória consultada: sim.** Briefing/handoff/query no escopo session-aware
Nortrez/rls-drizzle; reaproveitados022/R6/freeze e retenção informada no despacho,
confrontados com arquivos atuais. Nenhum handoff de outra frente consumido.
