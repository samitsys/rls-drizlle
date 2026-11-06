# QA011 — delta do binding e primeira admissão nativa

**DELTA_PARENT_FIX_ACCEPTED_SCOPED / FINDINGS_CONSOLIDATED_BLOCKED.**
`PG-PARENT-BIND-01` fechado estaticamente neste freeze. A única admissão fresca
terminou com **exit1 antes do DB**. Execução nativa **NOT_RUN: 0/10 cenários**.
Não houve retry, autofix ou alteração do instrumento.

## Delta aceito e proveniência

| Input | SHA-256 |
| --- | --- |
| Binding fix FINAL JSON | `86ad24b0a4f112f7b8ece008db916311e23adc4f847830ff4f89106ce55b6beb` |
| QA independente anterior, preservado | `a19c8aceaa97da88487a89fea82262d5a73ce0a98c9df0b0c4b48538fbf316a2` |
| QA produto FINAL | `ad2ee0a47b87aaf3d3cab9931702a81528ab8fa7e0b50c057d9525311ee10381` |
| Full14 corrente do snapshot | `0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299` |
| `/reboundRecord`, JSON compacto UTF-8 sem newline | `91c549c6c99dd82f885a3f0c3b6a02e448197d6852f9e0be0ebf9b7e462c3d18` |
| Parent final, 911 linhas | `a0bc6798e02171145668338dfc6695f24652a41381e4d5251f0db486b4ea1198` |

O parser preservou os pares antes de construir mapas. Intermediário key-only
`522cc5c3…` e final têm **14 chaves únicas**, com igualdade completa de paths/hashes
ao full14 respectivo e `frozenBindings.new`; não apenas igualdade de contagem.
As cinco fontes FINAL, seus before/after e os deltas de artifacts conferem. O scalar
child é `66d44916…`; o rebind do provision altera somente o literal full14.

Reaproveitado o review I/O anterior: prefixo anterior ao `EXPECTED`, sufixo de
**64272 bytes**, SHA `f1dd816f997c17fafa55cd1c69c640ae562825e2846dc9feb59c6718dc6a86f0`,
e os dois LF finais são idênticos. `binding.mjs`, `launch.py`, `absence.py` e
`archive-and-clean.py` não mudaram. Não se reabriu transporte/IPC/casos/rescue.
O QA produto confirma O09/M06 fechados e 501/501 PASS, mas seu receipt root revogado
e SQL parcial **não foram adotados**. Toda preparação abaixo pertence ao TMP próprio.

## Execuções autorizadas e resultado real

| Execução | Motivo | Resultado |
| --- | --- | --- |
| `provision.py`, uma vez | Materializar record rebindado e dependências físicas conferidas | exit0; new66/shared24; 5715 dependências por árvore; sem install/symlink |
| `launch.py admit`, uma vez | Preparação009 e admissão fresh snapshot-bound | exit1; Node PID/PGID28265; 8141ms; grupo ausente registrado pelo launcher |
| `launch.py run` | Condicional à admissão integral | **NOT_RUN**, condição não satisfeita |

Node absoluto `v26.13.0`; TypeScript `7.0.2`; Drizzle `1.0.0-rc.5`;
`pg` e `@types/pg` `8.23.1`. HOME/TMP próprios e ambiente allowlisted, sem
credenciais/PG*/DATABASE_URL/NODE_OPTIONS. Logs, argv, configs efetivas, grafos,
classificações, diagnósticos e receipt estão no archive do JSON.

Árvore `new`: full1/target1/emitter2/wrapper0; **sete diagnósticos autorizados e
zero inesperados** em cada estágio. Negative controls: 16 removed e 16 repaired,
ambos native1 com 16 diagnósticos locais. A verificação009 original registrou
`verified:true`, `fullGraph:true`, `allBaseFlagsPreserved:true` e exact multiset.
`strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`, sem noCheck.
Base/checkers mantêm `noEmitOnError:true`; só o emissor condicionado009 usa
`noEmitOnError:false`, conforme pipeline já autorizado, sem alterar a config base.
**WAIVER_APPLIED não é TSC PASS nem admissão global.**

Receipt novo: token `9de9682a-d95b-4247-9d5b-b69de55bb127`. Proof original conserva
inputDigest `f34f141a185abc7c33a4207c333c04fc220616e7c30577066ea468c820d4cb14`,
outputDigest `08bbc6937b1f6ad52c720eea0b8c9aefe33869a99328ec57a51ca2d0051b162a`
e receiptDigest `1474918c4d2fa52d640b29a975e493fef69043c3193cd490730c37e833d1dbe7`.
Não existem seal `admissions.json`, shared receipt ou receipts before/after por caso.

## PG-NATIVE-ADMIT-LAYOUT-01 — MEDIUM, blocker do instrumento

**Owner:** autoria do snapshot/provision/binding nativo, não produto/RLS.

- `shared/packages/tenancy/src` não foi materializado: nenhum dos 24 arquivos do
  shared está nesse diretório. `provision.py:16–28` cria somente parents de arquivos.
- `type-diagnostics.mjs:98–100` exige `walk(pkg/src)` incondicional;
  `walk:43–45` chama `fs.readdirSync` sem tolerar diretório ausente.
- `binding.mjs:172–175` solicita esse snapshot antes de preparar/configurar o
  compiler shared. O layout entregue é incompatível com esse contrato original.
- **Observado:** new completou; `admission-progress.json` registra
  `admitted:false / ADMISSION_BLOCKED`; `shared-native-attempt.json` não existe.
- **Limite causal:** stderr real contém somente
  `PRIVATE_ADMISSION_OR_RUNTIME_FAILED\n` (36 bytes). A exceção original foi
  ocultada pelo catch de `binding.mjs:221–223`. A incompatibilidade é comprovada
  estaticamente; não se afirma que ENOENT/stack foi capturado, nem que uma etapa
  específica do shared foi alcançada antes do catch.
- **Critério de correção futura:** o owner deve entregar snapshot/materialização
  coerente com o contrato de diretórios original, com delta explícito e QA próprio.
  Nova admissão exige autorização nova. Este reviewer não criou `src`, não mudou
  helper/guard/erro exposto e não retomou a execução.

## Matriz nativa

Todos **NOT_RUN / ADMISSION_BLOCKED**:

1. `root-rollback-healthy`
2. `root-rollback-fault`
3. `savepoint-recovery-healthy`
4. `rollback-to-fault`
5. `release-fault`
6. `release-after-rollback-fault`
7. `child-root-rollback-combo`
8. `commit-healthy`
9. `commit-unknown`
10. `commit-tag-rollback`

Não há provas RAM de identidades/ordem, gates wire, SQL/oracles18/19, canários,
COMMIT unknown ou witnesses de runtime desta execução. Não foram criados fixture,
DB/container/rede, Pool, proxy ou porta do runtime. Não se executaram units501,
SQL21, OLD/NEW, handoff alheio, sinais ou availability; nenhuma aprovação AC3,
HIGH, G4 global, G5, suporte ou Done.

## Preservação, ausência e fechamento

O [JSON autocontido](evidence/011-pg-owned-native-validation.json) contém archive
`base64(zlib(JSON UTF-8))`: sources de ambas as árvores, seis artifacts originais,
record compacto, configs/grafos, outputs emitidos, raw compiler/launcher, receipt e
ownership. Cada arquivo possui bytes/SHA; decode e comparação aos arquivos foram
feitos **antes de remover o TMP**. `node_modules` não é duplicado no archive, seguindo
o formato original: pins/lock e todos os hashes físicos são preservados. Reconstruir
os arquivos não autoriza executar o record nem usar esse receipt para runtime.

Archive: **149 arquivos**, 8671851 bytes descomprimidos / 1803132 comprimidos;
SHA-256 comprimido `b1ee087cd6587f2e49b81545a780ef7361c007f354d3861bc42ccc1218f677d7`.
Rechecados antes do archive: 5780 inputs e 42 outputs do receipt, todas as fontes
new66/shared24 e as 5715 dependências físicas em cada árvore, sem discrepância.

Os scripts runtime `absence.py`/`archive-and-clean.py` **não foram invocados**:
seus guards exigem `native-result.json`/`run-launch.json`, inexistentes nesta falha
pré-DB. Coleta Python de arquivos e auditoria readonly limitadas ao TMP próprio;
cleanup exclusivamente pelo path/device/inode gravados, após archive verificado.
PIDs28098/28264/28265 e PGID28265 ausentes; `lsof +D` somente no TMP não encontrou
handles/cwd. O helper009 encerra os grupos dos compilers detached, mas não grava
seus PIDs: não há alegação de auditoria individual desses IDs não preservados.
TMP exato removido e ausência confirmada na mesma execução. Nenhum recurso alheio
foi inspecionado, adotado ou removido; nenhum cleanup Docker/SQL foi necessário.

Ledger detalhado no JSON. Leituras de schema/hash/diff e coleta dos raws não
reexecutaram compiler/runtime. Duas coletas imprimiram grafos extensos por erro
de seleção do resumo (**falha própria**); foram analisados os raws salvos, sem novo
gate. Sem retrabalho de prompt, subagente, polling, autofix ou retry. Somente estes
dois reports novos foram escritos no repositório; FINALs anteriores preservados.

Memória consultada: **sim — contexto delegado, FINALs, QAa19/QAad2ee e desenho
9237 reaproveitados; sem MCP midtask**. Escopo encerrado com blocker concreto;
ledger/story/plano permanecem exclusivos do coordenador.
