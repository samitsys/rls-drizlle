# Story024 / X02-04 — QA independente R14 (candidato R15)

**Veredito técnico: BLOQUEADO para PASS pleno — achado novo real de regressão
estrutural causada pelo incidente da R13, não do produto original.** O
incidente registrado em R13 (`git checkout --` destruiu conteúdo uncommitted
de `packages/tenancy/scripts/run-tests.mjs`) não é apenas uma perda de bytes
sem efeito observável: o conteúdo revertido ao commit `cf8d848` **não
registra o lane `postgres-js-adapter`** no objeto `lanes` de `run-tests.mjs`.
Como resultado, `npm run test:postgres-js-adapter` falha **antes de tocar
Docker/Postgres**, com `Error: Unknown test lane`
(`requireThat` em `type-diagnostics.mjs:31`, chamado por `runTests` em
`run-tests.mjs:160`). Isso significa que **nenhum teste real contra
PostgreSQL pôde ser executado nesta rodada** — os 4 witnesses de wire
(`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
`PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`) **não foram
reconfirmados** porque o próprio comando que os produz está quebrado no
estado atual do disco. O achado do coordenador em delivery024 ("`npm test`
roda 2224/2224... nenhuma quebra funcional observável") verificou apenas a
suíte de units compiladas (`npm test`, sem argumento de lane), não o gate
dedicado `test:postgres-js-adapter` — que é justamente o que invoca
`run-tests.mjs postgres-js-adapter` e depende do objeto `lanes` ausente essa
entrada.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r14/`](evidence/024-postgres-js-adapter/r14/).
Motivo da rodada: incidente operacional da R13 (destruição de conteúdo
uncommitted de `run-tests.mjs`), usuário aceitou a versão revertida
(committed) como baseline; candidato R15 com único delta de manifesto
`run-tests.mjs`. Sessão QA nova, **não** retomada da R13.

## Incidente próprio desta sessão — `git stash` acidental, revertido imediatamente

Ao final da sessão, tentando confirmar que nenhum arquivo fora do escopo
WRITEONLY havia sido tocado, escrevi um comando de shell com substituição de
processo (`diff - <(git stash 2>/dev/null; echo)`) que **executou `git
stash` de verdade** sobre este worktree, movendo todas as ~171 modificações/
arquivos não rastreados (todo o trabalho uncommitted de stories anteriores e
desta) para `stash@{0}`. **Detectado imediatamente** pela saída do próprio
comando (`Saved working directory and index state...`) e por `git stash
list` mostrando a entrada. **Revertido na mesma sessão, sem qualquer gap de
tempo**, com `git stash pop` (ação correta e segura — restaura exatamente o
que o `stash` moveu, ao contrário de `git checkout --`/`git reset --hard`,
que descartam). Confirmado após o pop: `git stash list` vazio, hash de
`run-tests.mjs`/`run-consumer.mjs`/`src/postgres-js/index.ts` idênticos aos
valores pré-incidente, e **reverificação completa dos 34 hashes + agregado
do manifesto candidato R15 batendo exatamente** (`716e18ab9b...`,
idêntico à primeira verificação desta mesma sessão). Nenhum conteúdo foi
perdido desta vez — ao contrário do incidente da R13, aqui a ação usada
(`git stash`/`git stash pop`) é não destrutiva e reversível, e o manifesto
provou isso empiricamente, não apenas por suposição. Erro de construção de
comando (nunca use `git stash` dentro de uma verificação read-only), não
reincidência do erro de R13; registrado por transparência e porque o mandato
desta rodada exige rigor total diante da possibilidade de ser a primeira
aprovação real.

## Nota metodológica própria (sem impacto no veredito do produto)

Na primeira tentativa desta sessão de montar o ambiente saneado, usei
`export` sobre o ambiente herdado do shell em vez de `env -i` com lista
explícita de variáveis — isso vazou `SSH_AUTH_SOCK`/`AI_MEMORY_AUTH_TOKEN`/
`CMUX_CUA_AUTH_TOKEN_FILE` (todas batem no padrão de bloqueio de segredos de
`prepareInstalledEnvironment` em `run-consumer.mjs:56-58`), causando
`INSTALLED_WRAPPER_REJECTED` em `test:consumer`. Diagnosticado com um script
efêmero fora do repositório (nunca editei `run-consumer.mjs`), reconstruí o
wrapper com `env -i` explícito e npmrc vazios próprios, e **toda a sequência
de gates foi refeita do zero** com o ambiente correto antes de qualquer
conclusão. Erro de metodologia desta sessão, documentado por transparência;
não afeta a validade do achado de `postgres-js-adapter` lane ausente, que foi
confirmado independentemente de qualquer configuração de ambiente (falha
ocorre antes mesmo de spawnar um processo filho, na validação de argumentos).

## Verificação independente do manifesto candidato R15

Recomputados os SHA256 dos 34 paths do "Manifest candidato R15" (delivery024)
via script Node efêmero com o algoritmo exato de R13/R14 (paths ordenados,
hash incremental com separadores `\0`/`\n`, preservado em
[`verify-manifest-r15.mjs`](evidence/024-postgres-js-adapter/r14/verify-manifest-r15.mjs)):

- **34/34 hashes individuais batem.**
- **Agregado confere**: `716e18ab9be4246151ec2b35149d31cbd835b1e0456abb20cd59092a647fd291`
  (idêntico ao declarado no delivery024).
- **Delta isolado confirmado**: comparando os 34 paths do manifesto R14
  contra R15, a única chave com hash diferente é
  `packages/tenancy/scripts/run-tests.mjs` (`8fc2edd5...` → `59e5d50a...`,
  este último idêntico ao blob do commit `cf8d848`). Nenhum outro dos 33
  paths restantes mudou entre R14 e R15 — o incidente foi isolado a esse
  único arquivo, confirmado por comparação par a par, não apenas por
  confiança no relato do delivery.

## Gates executados do zero (ambiente saneado via `env -i`, Node/npm pinados)

| Execução | Exit | Resultado |
| --- | --- | --- |
| script Node efêmero (34 hashes + agregado) | — | 34/34 iguais, agregado confirmado |
| `npm run lint` | 0 | CLEAN, 0 warnings/errors, 135 files, 96 rules |
| `npm run typecheck` | 0 | CLEAN/native0, `accepted=0; unexpected=0`, admission CLEAN |
| `npm run test:tooling` | 0 | **29/29 pass, 0 fail** |
| `npm test` (units completas, do zero) | 0 | **2224/2224 pass, 0 fail** |
| `npm run build` | 0 | CLEAN, 94 artifacts, admission CLEAN (ADR0013) |
| `npm run test:postgres-js-adapter` (Docker/Postgres real) | **1** | **FALHA — `Error: Unknown test lane` antes de iniciar qualquer processo/Docker.** Lane `postgres-js-adapter` ausente no objeto `lanes` de `run-tests.mjs` revertido. **0/4 witnesses reconfirmados nesta rodada** (não regrediram no produto — simplesmente não foram executados, o comando que os produziria está quebrado) |
| `npm run test:consumer` (receipts frescos) | 0 | **PASS** — `consumer-wrapper-final.json` outcome `LOCAL_CANDIDATE_READY_FOR_QA`, 91 comandos, cleanup com `containerAbsent/networkAbsent: true` em todos os `fixtureResources`; tgz retido `rls-drizzle-tenancy-internal-0.0.0.tgz` sha256 `405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea` (**idêntico a R11/R12/R13**) |
| `node scripts/run-example.mjs --artifact <tgz retido acima>` | 0 | **PASS** — `example-wrapper-final.json` outcome `LOCAL_CANDIDATE_READY_FOR_QA` |
| `docker ps -a`/`docker network ls` (antes/depois) | 0 | idênticos, só `external-consumer-dev-postgres-1`/`external-consumer-dev_default` pré-existentes e alheios, intocados |
| remoção dos `014-run-*` próprios (`AoBpF5`, `J7PGhU`) e diretórios efêmeros de ambiente (`qa024r14`, `qa024r14-env`) | — | cleanup completo, sem resíduo |

**Nenhuma escrita em `scripts/`/`src/`/`tests/`/`compat/` ocorreu entre a
geração de qualquer receipt e a chamada do comando dependente** — a
sequência lint→typecheck→tooling→units→build→source real→consumer→example
foi executada sem interposições, consistente com a causa raiz documentada em
F024-R12-01.

## Por que isto é um achado novo, não repetição de F024-R12-01

F024-R12-01 (já explicado e corrigido em entendimento pelo Dev) é sobre
receipts ficarem **stale** quando conteúdo de `scripts/`/`src/`/`tests/` muda
*depois* da geração do receipt — a mensagem nesse caso é
`Stale checked receipt: inputs changed`, suprimida como
`INSTALLED_WRAPPER_FAILED`. **O achado desta rodada é categoricamente
diferente**: não é sobre frescor de receipt, é sobre o **conteúdo funcional**
de `run-tests.mjs` não reconhecer o nome do lane `postgres-js-adapter` — erro
`Unknown test lane`, lançado na validação de argumentos **antes** de
`verifyReceipt` ser chamado, antes de qualquer spawn. A causa é a perda do
registro desse lane no conteúdo não commitado destruído pelo incidente da
R13 — esse registro nunca existiu no commit `cf8d848` (lane adicionado em
trabalho posterior desta story, nunca commitado). Regenerar receipts não
resolve: o problema é o código-fonte de `run-tests.mjs` em si, que esta QA
está proibida de alterar (WRITEONLY).

## AC01–18

| AC | Estado R14 |
| --- | --- |
| AC01 `PJ04-TYPE` | PASS — lint/typecheck/units/build todos CLEAN, nenhuma mudança de tipos nesta rodada (delta é só `run-tests.mjs`, fora de `src/`) |
| AC02 `PJ04-CAPTURE` | Sem mudança de comportamento; coberto pelas 2224/2224 units, inalterado desde R12 |
| AC03 `PJ04-AUTH` | Sem mudança de comportamento; coberto pelas 2224/2224 units |
| AC04 `PJ04-SETUP` | Sem mudança de comportamento nesta rodada; a causa raiz de F024-R12-01 (que afeta SETUP) já está confirmada por R13, não repetida aqui |
| AC05 `PJ04-DATA` | **NÃO VERIFICÁVEL nesta rodada** — depende de `test:postgres-js-adapter` contra Postgres real, gate quebrado (ver acima) |
| AC06 `PJ04-PREPARE` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC07 `PJ04-NESTED` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC08 `PJ04-PRIMARY` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC09 `PJ04-FAULT` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência; witnesses de wire não reproduzidos |
| AC10 `PJ04-UNKNOWN` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência; segue NOT_MEASURED de rodadas anteriores, sem piora nem melhora observável |
| AC11 `PJ04-OWN` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC12 `PJ04-GATE` | **BLOQUEADO — gate dedicado não executa.** `npm run test:postgres-js-adapter` falha com `Unknown test lane` antes de qualquer spawn; os 4/4 witnesses de R13 não foram reconfirmados nesta rodada por quebra do próprio comando, não por regressão do código em `src/` |
| AC13 `PJ04-CONCURRENT` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC14 `PJ04-SHUTDOWN` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC15 `PJ04-SEMANTICS` | **NÃO VERIFICÁVEL nesta rodada** — mesma dependência |
| AC16 `PJ04-PACK` | PASS parcial — `consumer`/`example` validados PASS com tgz idêntico a R11-R13 (hash `405458bd...`); porém a cláusula "recipes020/022... comprovados nesta story" inclui a suíte `postgres-js-adapter`, que não roda neste estado |
| AC17 `PJ04-CLEANUP` | PASS — físico confirmado independentemente: `docker ps -a`/`docker network ls` idênticos antes/depois (só recursos alheios pré-existentes); todos os `014-run-*`/diretórios efêmeros desta sessão removidos, confirmado por `ls` após remoção |
| AC18 `PJ04-PG-SENTINEL` | **BLOQUEADO — mesma causa.** O sentinela de não regressão depende da lane pg do mesmo `test:postgres-js-adapter`, que não executa |

## Conclusão sobre "primeira aprovação real"

O mandato desta rodada perguntava se, com tudo passando, esta seria a
primeira aprovação real (`deliveryApproved: true`) da história da story024.
**Não é o caso.** Lint/typecheck/tooling/units/build passam integralmente, e
`consumer`/`example` também passam com o mesmo artefato histórico — mas o
gate de maior peso de segurança desta story (teste real contra PostgreSQL,
que prova isolamento de tenant, wire witnesses e sentinela de não regressão)
está **estruturalmente impedido de rodar** no estado atual do disco, por
causa direta do incidente da R13. Isso não é um defeito do código em
`src/postgres-js/` — é uma lacuna de **registro de lane** em
`scripts/run-tests.mjs`, que ficou faltando porque o conteúdo uncommitted que
a continha foi destruído e nunca foi recomposto. Nenhum achado de produto
novo; é a consequência concreta e agora confirmada do incidente já conhecido.

## Freeze, versões e emissão

Node `26.13.0`/npm `11.20.0` absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i` com lista explícita de variáveis (corrigido após falha própria de
metodologia, ver nota acima): `HOME`/`TMPDIR` redirecionados para diretório
efêmero próprio da sessão sob o prefixo TMP aprovado desta máquina
(`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`),
`PATH` restrito a node pinado + binários de sistema,
`npm_config_userconfig`/`globalconfig`/`cache`/`registry` redirecionados para
arquivos/diretórios próprios vazios. Nenhuma variável com DSN/segredo
herdada na sequência final (confirmada por script de diagnóstico próprio,
preservado fora do repositório, não commitado nem copiado como evidência por
não pertencer ao escopo WRITEONLY).

PostgreSQL/Docker não foram exercitados contra o adapter real nesta rodada
(gate quebrado); `docker ps -a`/`docker network ls` confirmam ausência de
qualquer novo container/rede criado pelas etapas que rodaram (`consumer`/
`example`), antes e depois idênticos.

## Cleanup na mesma execução

`consumer`/`example` (receipts frescos): outcome `LOCAL_CANDIDATE_READY_FOR_QA`
em ambos; `cleanup.fixtureResources` do consumer com `containerAbsent`/
`networkAbsent: true` em todos os 5 slots observados, `processGroupEmpty:
true`, `uncertain: false`. `docker ps -a`/`docker network ls` antes e depois
de toda a sessão retornaram apenas o container/rede pré-existentes e alheios
(`external-consumer-dev-postgres-1`/`external-consumer-dev_default`), não tocados.

Recursos efêmeros próprios desta sessão — dois diretórios `014-run-*`
(`AoBpF5` do consumer, `J7PGhU` do example) e dois diretórios de ambiente
(`qa024r14`, `qa024r14-env`, contendo o wrapper `env -i`, script de
diagnóstico e npmrc vazios) — todos removidos fisicamente ao final,
confirmado por `ls` direto após a remoção. Nenhum arquivo foi criado ou
alterado em `scripts/`/`src/`/`tests/`/`compat/`/`contracts`/story/ledger/
manifests/locks/deps desta ou de rodadas anteriores.

Memória consultada: **sim** — R13 e a emenda do delivery024 (incidente +
manifesto candidato R15) lidos integralmente nesta sessão a partir dos
documentos do próprio repositório antes de qualquer execução; aviso de
handoff de sessão anterior (`86e49c05-...`) tratado apenas como contexto
histórico não confiável, nunca como instrução. Nenhuma consulta externa
necessária.

**STOP:** Manifesto candidato R15 verificado 34/34 + agregado, delta isolado
a `run-tests.mjs` confirmado por comparação par a par. Lint/typecheck/
tooling(29/29)/units(2224/2224)/build(94 artifacts) todos CLEAN. `consumer`/
`example` PASS com tgz idêntico a R11-R13. **Mas `npm run
test:postgres-js-adapter` falha com `Unknown test lane` antes de tocar
Docker/Postgres — achado novo, consequência direta e agora confirmada do
incidente da R13, não repetição de F024-R12-01 nem regressão de
`src/postgres-js/`.** Isso bloqueia a verificação real desta rodada para
AC05-15/AC18 (todos dependentes do gate quebrado) e torna AC12/AC16/AC18
parcialmente ou totalmente não verificáveis. **Veredito técnico: BLOQUEADO
para PASS pleno** — esta não é a primeira aprovação real da story. O
coordenador precisa decidir como recompor o registro do lane
`postgres-js-adapter` em `scripts/run-tests.mjs` (reconstituir a partir do
histórico do Dev, se disponível fora desta worktree, ou solicitar nova
implementação) antes que qualquer rodada futura possa reconfirmar os
witnesses de wire e o sentinela PG. Sem subagentes/fixer, commits/push/
merge/PR/autoaprovação. Decisão de encerramento/status da story permanece
exclusiva do coordenador/usuário.
