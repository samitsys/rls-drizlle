# QA011 — primeira execução handoff2 pg-owned

**PASS_SCOPED_PG_OWNED_HANDOFF2**. Dois casos healthy em uma única seleção do novo
executor, sem aprovação global de produção, AC3/HIGH/G4/G5/Done.

## Inputs e motivo

QA pré-requisito ad2ee0a47b87aaf3d3cab9931702a81528ab8fa7e0b50c057d9525311ee10381, freeze14 **0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299**. Dev6 +abort; Test8 +lint3 +O09 reconstruídos por hashes e comparados aos UTF-8 arquivados e ao root. Demais inputs reais/deps conferidos contra QAad2ee. Git já existente, sem init/commit.

Coletor1c20a394 original reutilizado, adaptação restrita a snapshot14/I-O de metadata/schema público atual/env/arquivo de evidência. O PASS antigo era Drizzle-ownedb1d00 e não foi transferido. Comparator multiset não foi reaberto. Nenhum parent/proxy/AC3/child/CUT/SQLfull21/501/root gate/Nest/consumer executado.

## Admissão privada

Um preparo009 original: {"full":1,"target":1,"emitter":2,"wrapper":0,"notTscPass":true}; full 45 fontes/664 transitivos, alvo/emissor42 fontes/661 transitivos;42 outputs. Sete tuplas completas aceitas e zero novas; negativos00916 removed+16 repaired originais preservados. Os36 negativos de implementação permanecem no checker integral, sem TS2578 novo. Native1 não é tsc PASS; base strict/EOPT/noEmitOnError true e skipLibCheck:false intacta. Sem instalação/flags/driver/patch novo.

Token privado novo `ef02f556-9d59-48a3-a359-6dac8146c2ad`:5780 inputs/42 outputs.
Preparo iniciado15:08:33.522Z; seleção15:08:40.719Z–15:08:45.235Z em05/11/2026.

Root receipt observado presente=true, mas **não usado, copiado ou alterado**. Revogação histórica de QAad2ee não é autorização para consumir output atual. O recibo novo é exclusivo do snapshot físico próprio, não reconstruído a partir do root.

## Runtime e casos

Único entrypoint: node <ownpkg>/.test-dist/tests/sql-executor.integration.js --case ACTIVE-CLIENT-HANDOFF. LeaseAsync/verifyReceipt/superviseRuntime009 originais, sinais antes de lease/spawn. Native exit **1**, complete=false, sqlSubsetCompleted=false, handoffSubsetCompleted=true. Exit1 parcial preservado, não global PASS. Recibos RAW e inventories antes/depois idênticos, inclusive native1.

Casos observados: [{"id":"ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT","profile":"text","observed":"assertions-completed"},{"id":"ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER","profile":"text","observed":"assertions-completed"}].

| Campo | MAX1 RECHECKOUT | MAX2 DISPATCHER |
| --- | --- | --- |
| Stage/failedStage | COMPLETE/null | COMPLETE/null |
| Autorizações/leituras/acquire/release | [2,3,2,2] | [2,3,2,2] |
| Created/remove do subpool | 1/1 | 2/2 |
| Acquire/release totais, incluindo preparo | 4/4 | 5/5 |
| Caller errors/ends e activeWork final | 0/0/0 | 0/0/0 |
| Quatro flags exclusivas MAX1 | true | false/N/A |

MAX1 exige queued1, mesmo client/PID, releaseA antes de acquireB com aSettled=false, refs A ausentes e B novas. MAX2 exige clients/PIDs distintos/overlap2, dispatcher único e B preservado; quatro flags exclusivas MAX1 devem permanecer false/N/A em MAX2. As identidades são assertions RAM da fixture, não referências fabricadas ou inferidas entre processos. Flags/contagens literais nos reports JSON.

A/B positivos/GUC canônico e oracles18+catálogo antes/depois são aguardados nos casos atuais com tx.db/queries nativas. Não há dump wire ou pg_stat_activity por client; ausência de container após encerramento não vira snapshot backend anterior. Warnings/stderr0, sem falha nova.

PG18.6/Docker29.6.1, imagem pinada `sha256:10a5c69a…2edadfb5` linux/arm64.
Login direto `fixture_app`, sem superuser/BYPASSRLS/memberships/ownership.
Host Pool e os dois subpools encerrados; host clients0/leases0 confirmado antes de
docker-cleanup-start. Porta própria50093 sem listener após o fechamento.

## Cleanup e limites

Cleanup: {"ownedRoot":"/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/QA011pg-owned-handoff-j6um1I","rootAbsent":true,"copiedNodeModulesAbsent":true,"leaseAbsent":true,"auxiliaryRuntimeTmpRemoved":true,"nativeResourceAbsence":{"containerAbsent":true,"networkAbsent":true},"exactIdChecks":[{"kind":"container","id":"d3bdca8892171d905ee1b00885864574f1ed1adbf6778323a354bb5c151481c9","args":["container","ls","--no-trunc","--all","--filter","id=d3bdca8892171d905ee1b00885864574f1ed1adbf6778323a354bb5c151481c9","--format","{{.ID}}"],"exit":0,"stdout":""},{"kind":"network","id":"a2bf155c51fb268a3774f7d054bc6966114fefee93c53ef1325cc33188d8bb0e","args":["network","ls","--no-trunc","--filter","id=a2bf155c51fb268a3774f7d054bc6966114fefee93c53ef1325cc33188d8bb0e","--format","{{.ID}}"],"exit":0,"stdout":""}],"remainingProcessResources":[],"sameExecution":true}. Grupos conhecidos: [{"pgid":23229,"absent":true},{"pgid":23504,"absent":true}]. Pools/end/remove/leases0 e clients0 antes de Docker; leituras de ausência por IDs exatos e porta own sem listener retidas no JSON. Nenhum recurso alheio/prune/global kill. Payload/snapshot/artefatos/recibos/instrument arquivados antes de remover TMP por inode/dev/realpath; HOME/cache/node-compile-cache own removidos na mesma execução. PIDs individuais de todos os compilers/Docker CLIs não são exportados pelo instrumento009; limite declarado, sem rerun.

Escritas somente neste MD e no JSON próprio. Fonte14/deps/config/scripts/helpers/QA
antigos conferidos por hash antes/depois; story/plano/coord não escritos e outputs
root não usados/escritos. Um preparer e um runtime por mudança real; nenhuma
reexecução para metadados, nenhuma suite501 ou SQL21 duplicada. Futuro native-parent/
AC3/HIGH/sinais/QA-B/G4 global/G5/Done dependem de frentes próprias.

Memória consultada: sim — resumo delegado, FINALs e coletores1c20/QAad2ee reaproveitados; sem MCP midtask/subagente/monitor novo.
