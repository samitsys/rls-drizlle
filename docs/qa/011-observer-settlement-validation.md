# QA011 — validação de O12 e primeira execução focal

**PASS_FOCAL26 — TEST011-OBS-01 fechado neste manifest.**

## Delta estático

Revisto apenas O12 (371–426). A transaction real do controle fica retida depois de await run(tx); o release exige workSettled e transactionSettled, a janela exige unidade pendente/releases0 e o resultado mantém identidade. Os fallbacks de erro não satisfazem vacuamente as flags; finally libera a barreira e aguarda ambas as observações sem substituir assertions. Nenhum dos25 grupos/child herdados foi re-revisado.

Input FINAL: d30da0be80087bd7294ba190318372a7a9c3bce7fe674298c6ca55ea66a78f8b. Manifest: 1c2563b7ec103a35dc174fb1577914de7c479d96534446db789a4b993d48a09b. Unit426: 3e5ec995fd362ad3ddaedd8cd68ce258f652b67a4b2b0080874ede146b0f9862. Prefixo anterior cfa39c7a e outros quatro targets byte-idênticos; produção NEW b1d00 intacta. Review anterior a2f9d8dd permanece imutável.

## Execução autorizada

Snapshot físico próprio de todos os src/tests/scripts/configs/fixtures atuais e dependências existentes por hash, mais cinco targets desse manifest. Nenhum Nest/HTTP staged ou WIP foi incluído. Não houve install, poda de includes, shim, alias novo ou consumo de outputs do checkout.

Pipeline009 original inalterado, lease/verifier/classificador/negativos preservados. Native exits: {"full":1,"target":1,"emitter":2,"wrapper":0,"notStrictTscPass":true}. Admissão: WAIVER_APPLIED. Grafo integral: 42 fontes / 661 arquivos. Emissor: 39 artefatos. Controles negativos009: 16 remoções + 16 reparos, conforme raw original; não mutation tests do observer. Strict/EOPT e skipLibCheck:false intactos; noEmitOnError:false somente no subprocesso emissor autorizado pelo ADR0006/7. Native1 não é tsc PASS.

Somente node --test <ownpkg>/.test-dist/tests/sql-executor.test.js foi executado, sob leaseAsync e superviseRuntime existentes, com sinais instalados antes de lease/spawn e timeout/grupo owned. Recibos, inputs e outputs imediatamente antes/depois estão no JSON. Runtime exit: 0; formato: spec; contagens reais: {"tests":26,"suites":0,"pass":26,"fail":0,"cancelled":0,"skipped":0,"todo":0}.

26 IDs e resultados reais confrontados com o raw; O12 passou. Nenhum resultado foi presumido pela contagem esperada.

## Execuções e cleanup

R1 leitura nova do delta; R2 hashes/planejamento físico; R3 reaproveitamento do adapter DI29; R4 preparação original009 + única suite focal; R5 leitura dos resultados/raw/cleanup já retidos; R6 selagem final somente de metadados. Todos exit0; R5/R6 não executam novamente checker ou testes. Comandos, env allowlisted, argv/cwd/UTC, raw, exits, negativos, recibos, inventários e processos conhecidos estão na evidência. Zero repetição de teste/checker por hábito; nenhum gate raiz/lint/build/PG19, child nativo, SQL/DB/Pool/Nest/HTTP, subagente, MCP ou monitor.

Cleanup na mesma execução: {"ownedRoot":"/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/QA011settlement-0AuwRi","rootAbsent":true,"copiedNodeModulesAbsent":true,"ownLeaseAbsent":true,"negativeSandboxesInsideOwnedTmpRemoved":true,"remainingOwnedResources":[],"sameExecution":true}. Grupos conhecidos: [{"pgid":41489,"absent":true},{"pgid":41753,"absent":true}]. O pipeline original não retém PID individual de todo subprocesso efêmero de compiler; isso não foi inventado. Census final read-only por path owned, sem persistir processos alheios. Auxiliares exatos próprios foram removidos após serialização, com ausência confirmada. Root sources/deps e FINALs conferidos antes/depois; ledger/stories/gates/QA014 não foram escritos.

## Limites

Aceite apenas do finding de oracle e suite genérica do helper real. Não é RLS, driver real em erro, crash OLD/NEW ou HIGH PROVEN. Parent nativo/handoff/recheckout/listener alheio continuam em frentes próprias. G3 exact7/native1 não PASS; G4/G5 sem waiver; AC3 rollback oculto sem aceite humano. Sem apply/Ready/Done ou publicação.

Memória consultada: sim — prompt, FINALs, review anterior e adapter DI29 reaproveitados.
