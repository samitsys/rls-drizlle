# QA011 — delta do oracle e primeira execução nativa de handoff

**PASS_SCOPED_NATIVE_HANDOFF2 — TEST011-HANDOFF-01 fechado neste manifest.**

## Review delta

Revisada somente sameListenerRefs637–646 e mapas/calls: cópia própria, uma ocorrência consumida por identidade, false se ausente, resto vazio. Isso rejeita [H,C,I]/[C,I,I] e aceita permutações/duplicatas legítimas por dedução, sem executar contracaminhos. Prefixo/sufixo e todos os demais bodies/lifetimes/seleção byte-idênticos ao parent; review49088 reutilizado, sem re-review274linhas/20cases/child/26units.

Input57f9beaeceeb0802367e9ae15470fca6cdbd3d0c70510ea84b3a8386cc3b8596; manifest583c2f86eda3cbfa02b079d6de57447d9126e0dc3bdd42bc0b7d693ed21136c1; integration69b00c1d8f69e40a7f6597ee95647a207b0906697a2b88ffe9becbc1d2252cf9. Produção NEW5 b1d00, unit26 3e5ec995/e3829d68 e QA49088 permanecem imutáveis.

## Admissão e execução focal

Snapshot físico integral dos src/tests/scripts/configs/fixtures/deps atuais e cinco overlays autorizados; sem Nest/params/parent WIP, install ou exclusão nova. Scripts009 comparados ao QA-A FINAL e inalterados. Full/target/emitter/wrapper: {"full":1,"target":1,"emitter":2,"wrapper":0,"notTscPass":true}; 42 fontes/661 grafo integral; 39 artefatos. Negativos009 originais16 removidos/16 reparados sob o preparer; sem mutation loop novo. Strict/EOPT/skipLibCheck:false/base noEmitOnError:true intactos; controle noEmitOnError:false somente no emissor autorizado. Native1 não é tsc PASS.

Único entrypoint de cenário: node <ownpkg>/.test-dist/tests/sql-executor.integration.js --case ACTIVE-CLIENT-HANDOFF, sob leaseAsync/verifyReceipt/superviseRuntime originais, sinais antes de lease/spawn, grupos owned e deadlines finitos. Runtime exit=1; complete=false, sqlSubsetCompleted=false, handoffSubsetCompleted=true. Exit1 é parcial intencional, não falha isolada. Recibos/inputs/outputs antes/depois preservados inclusive nesse exit.

Casos efetivamente reportados: [{"id":"ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT","profile":"text","observed":"assertions-completed"},{"id":"ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER","profile":"text","observed":"assertions-completed"}]. Flags/contagens por caso no JSON: quatro flags de max1 são false/não aplicáveis em max2, não se exigiu todo boolean true. MAX1 exige fila1 antes de A retornar, mesmo client/PID, release A antes acquire B com aSettled=false, refs A ausentes e B novas. MAX2 exige clients/PIDs distintos, overlap2, um dispatcher por factory e B preservado após release A. Identidades/PIDs de cada caso ficam em RAM, sem serializar refs.

Oracle18/catálogo fixos foram aguardados antes/depois de cada subcaso no source admitido; records COMPLETE atestam que essas assertions terminaram. Evidence final oracleRows=18. Não há wiretrace/tuplas cruas independentes de cada query retidas; não se inventam. Há dados A/B positivos e GUC canônico nas assertions executadas. Nenhum dos20 casos SQL anteriores, setter/AUTH/CTX, units26 ou child CUT/OLD foi despachado.

Dois casos healthy passaram; warnings/stderr inesperados foram critérios de falha e não foram desabilitados.

| Observação efetiva | MAX1 | MAX2 |
| --- | --- | --- |
| Stage / failedStage | COMPLETE / null | COMPLETE / null |
| Acquire/release das unidades | 2/2 | 2/2 |
| Leituras positivas / autorizações | 3/2 | 3/2 |
| Clients criados/removidos no subpool | 1/1 | 2/2 |
| Acquire/release totais do subpool, incluindo preparo | 4/4 | 5/5 |
| Flags específicas de fila/ordering de MAX1 | quatro true | quatro false/não aplicáveis |
| Caller errors/ends prematuros e activeWork final | 0/0/0 | 0/0/0 |

PostgreSQL observado18.6; oracle final18, role fixture_app verificada sem superuser/BYPASSRLS. Dois subpools e o Pool host encerrados antes do teardown. Host com leases0 e client removido antes de docker-cleanup-start. Stderr nativo0 bytes. Esses fatos não certificam outros perfis/pins ou o HIGH fatal.

## Recursos e limites

Cleanup: {"ownedRoot":"/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/QA011handoff-delta-X3wFVW","rootAbsent":true,"copiedNodeModulesAbsent":true,"leaseAbsent":true,"auxiliaryRuntimeTmpRemoved":true,"nativeResourceAbsence":{"containerAbsent":true,"networkAbsent":true},"exactIdChecks":[{"kind":"container","id":"f62f14c3711cde10afea9c73cfe3200c620b5c700b9fd9226f03fe618db15d07","args":["container","ls","--no-trunc","--all","--filter","id=f62f14c3711cde10afea9c73cfe3200c620b5c700b9fd9226f03fe618db15d07","--format","{{.ID}}"],"exit":0,"stdout":""},{"kind":"network","id":"b47ccf7a3ec6eddd7fe451fc68e4f82bee66ddeb842419cd9cb6fea239c2b588","args":["network","ls","--no-trunc","--filter","id=b47ccf7a3ec6eddd7fe451fc68e4f82bee66ddeb842419cd9cb6fea239c2b588","--format","{{.ID}}"],"exit":0,"stdout":""}],"remainingProcessResources":[],"sameExecution":true}. [{"pgid":58919,"absent":true},{"pgid":59130,"absent":true}]. Pools/end/remove e saldo leases são conferidos pelo helper antes do oracle/Docker; container/rede ausentes por IDs exatos, porta checada read-only por lsof. Confirmação de container ausente também encerra seus backends; não é dump pg_stat_activity anterior ao teardown nem query admin genérica nova. Helper localDocker compilado usado apenas para a conferência posterior por IDs, sem nova fixture/Pool. Source/dep inventories e FINALs antes/depois preservados. Auxiliares exatos próprios removidos após serialização; nenhum recurso alheio adotado/removido.

R1 review função/diff; R2 integridade/maps/tools; R3 preparer original e única execução focal; R4 leitura dos resultados/raw/recursos já retidos; R5 selagem somente de metadados. Todos exit0 no adapter/leitores; o child focal preserva seu exit1 intencional. Nenhum teste/checker foi repetido para o relatório, falha própria ou retrabalho de prompt nesta frente. Nenhum novo supervisor/monitor/subagente/MCP. Somente os dois novos reports QA foram escritos; Root/candidatos/helpers/configs/stories/gates/coordJSON não foram alterados.

Aceite scoped do oracle e handoff healthy neste freeze/pin, não instância exata do retorno de client.release, crash fatal OLD/NEW HIGH, G4RLS geral, G5 ou AC3 hidden rollback. G3 exact7/native1 continua não PASS; G4/G5 sem waiver; sem apply/Done/compatibilidade nova.

Memória consultada: sim — FINALs/QA49088/e382 e padrão009 reaproveitados.
