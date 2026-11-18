# Story024 / X02-04 — QA independente R15 (candidato R16)

**Veredito técnico: PASS pleno.** Esta é, pela primeira vez na história da
story024/X02-04, uma aprovação técnica independente completa: todos os gates
(lint, typecheck, tooling, units, build, gate de source real
`test:postgres-js-adapter` contra Docker/PostgreSQL, `consumer`, `example`)
passaram do zero, nesta sessão, neste candidato exato (agregado de manifesto
`889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`), e os
18 ACs foram percorridos individualmente com rigor total.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r15/`](evidence/024-postgres-js-adapter/r15/).
Motivo da rodada: remediação F024-R14-01 (lane `postgres-js-adapter`
recomposto em `packages/tenancy/scripts/run-tests.mjs`), aplicada pelo
coordenador e descrita em `docs/implementation/024-postgres-js-adapter-delivery.md`
("Remediação F024-R14-01 — candidato R16"). Sessão QA nova, não retomada de
R14. R1-R15 históricos tratados como selados e imutáveis.

## Verificação independente do manifesto candidato R16

Recomputados os SHA256 dos 34 paths via script Node efêmero próprio
([`verify-manifest-r16.mjs`](evidence/024-postgres-js-adapter/r15/verify-manifest-r16.mjs)),
algoritmo idêntico ao usado em R13/R14 (paths ordenados, agregado com
`path\0hashHex\n` por entrada):

- **34/34 hashes individuais batem** com os valores declarados no delivery.
- **Agregado confere**: `889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`.
- **Delta isolado contra R15 confirmado por `diff` direto** entre o conteúdo
  atual de `packages/tenancy/scripts/run-tests.mjs` e o blob do commit
  `cf8d848`: a única linha adicionada é
  `'postgres-js-adapter': 'postgres-js-adapter.integration.js',` no objeto
  `lanes`, sem nenhuma outra alteração de sintaxe, duplicação ou remoção de
  entrada existente. `grep` confirma ocorrência única da string
  `postgres-js-adapter` no objeto `lanes`.

## Gates executados do zero (ambiente saneado via `env -i`, Node/npm pinados)

Ambiente montado com `env -i` e lista explícita de variáveis desde o início
(sem a falha de metodologia da R14): `HOME`/`TMPDIR` redirecionados para
diretório próprio sob o prefixo TMP aprovado
(`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`),
`PATH` restrito a Node `26.13.0` pinado (binário
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`) + binários de sistema,
`npm_config_userconfig`/`globalconfig`/`cache`/`registry` redirecionados para
arquivos/diretórios próprios vazios e distintos (userconfig ≠ globalconfig,
evitando double-loading). Confirmado por `env | sort` que nenhuma variável
com segredo (`SSH_AUTH_SOCK`, `AI_MEMORY_AUTH_TOKEN`,
`CMUX_CUA_AUTH_TOKEN_FILE` ou qualquer padrão de
token/password/secret/credential/authorization) foi herdada.

| Execução | Exit | Resultado |
| --- | --- | --- |
| script Node efêmero (34 hashes + agregado) | — | 34/34 iguais, agregado confirmado |
| `diff` run-tests.mjs atual vs commit `cf8d848` | — | única linha adicionada, sem outra alteração |
| `npm run lint` | 0 | CLEAN, 0 warnings/errors, 135 files, 96 rules |
| `npm run typecheck` | 0 | CLEAN/native0, `accepted=0; unexpected=0`, admission CLEAN |
| `npm run test:tooling` | 0 | **29/29 pass, 0 fail** |
| `npm test` (units completas, do zero) | 0 | **2224/2224 pass, 0 fail**, `groupEmpty:true` |
| `npm run build` | 0 | CLEAN, 94 artifacts, admission CLEAN (ADR0013) |
| `npm run test:postgres-js-adapter` (Docker/Postgres real) | **0** | **PASS — lane reconhecida e executada integralmente.** `failed:false`. **4/4 witnesses F02 corretos** (`PJ04-WIRE-COMMIT-LOST-ACK`, `ROOT-ROLLBACK-ERROR`, `ROOT-ROLLBACK-UNDEFINED`, `CHILD-RECOVERY`), todos com `nextTenantClean:true`/`baselineRestored:true`/`witnessClosed:true` e 10/10 eventos cada. 24/24 `resources.closed` com todos os campos (`connections/opening/idle/leased/waiting`) zerados. `cleanupConfirmed:true`. `lostAck: COMMIT_ACK_LOSS_MEASURED` e `individualLifecycleAcks: NOT_EXPOSED` — **idênticos a R12** (verificado por comparação direta do mesmo campo na evidência histórica), sem regressão nem melhora indevidamente alegada |
| `npm run test:consumer` (receipts frescos) | 0 | **PASS** — `consumer-wrapper-final.json` outcome `LOCAL_CANDIDATE_READY_FOR_QA`; 91 comandos; `cleanup.fixtureResources` 5/5 com `containerAbsent`/`networkAbsent:true`; `closeAcknowledged:true`; `uncertain:false`; `processGroupEmpty:true`; tgz retido `rls-drizzle-tenancy-internal-0.0.0.tgz` sha256 `405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea` (**idêntico a R11-R14**), sha512/SRI conferidos |
| `node scripts/run-example.mjs --artifact <tgz retido acima>` | 0 | **PASS** — `example-wrapper-final.json` outcome `LOCAL_CANDIDATE_READY_FOR_QA`; `gates.installedG5` com `status:"PASS"` em ambas as lanes (`example`, `cli`); `cleanup.fixtureResources` 5/5 com `containerAbsent`/`networkAbsent:true` |
| `docker ps -a`/`docker network ls` (antes/depois) | 0 | idênticos, só `external-consumer-dev-postgres-1`/`external-consumer-dev_default` pré-existentes e alheios, intocados |
| remoção dos `014-run-*` próprios (`KyeLoX`, `fFY7S8`) e diretório de ambiente (`qa024r15-env`) | — | cleanup completo, sem resíduo próprio |

**Nenhuma escrita em `scripts/`/`src/`/`tests/`/`compat/` ocorreu entre a
geração de qualquer receipt e a chamada do comando dependente** — a sequência
lint→typecheck→tooling→units→build→source real→consumer→example foi
executada sem interposições, consistente com a causa raiz documentada em
F024-R12-01, que não se repetiu.

### Nota metodológica própria — uso inicial incorreto do `test:example` (sem impacto no veredito do produto)

Na primeira tentativa de rodar `npm run test:example` sem argumentos, a
sessão recebeu `INSTALLED_WRAPPER_FAILED`. Antes de atribuir isso a um
possível achado de produto, habilitei `R014_DEBUG=1` (variável de diagnóstico
legítima já existente no próprio `run-consumer.mjs`, nenhuma alteração de
arquivo) e confirmei via stack trace que a causa é `publicArguments` exigindo
`--artifact <path.tgz>` explicitamente para o modo `example` (ao contrário do
modo `consumer`, que aceita zero argumentos). Reexecutei apontando para o tgz
retido pela própria execução de `test:consumer` desta sessão
(`405458bd794c...`, hash conferido antes de usar) e obtive PASS. Erro de
construção de comando desta sessão (replicando a instrução já explícita do
mandato de R14 — `node scripts/run-example.mjs --artifact <tgz>` — que não
apliquei na primeira tentativa), não um achado de regressão em
`run-consumer.mjs`/`run-example.mjs`.

### Observação de resíduos de sessões anteriores (não remediada, fora de ownership)

Durante a busca pelo diretório de execução do `test:consumer` desta sessão,
constatei a existência de diversos diretórios `014-run-*`/`014-control-*`
residuais sob o prefixo TMP aprovado, com timestamps de **2026-11-05,
2026-11-06 e 2026-11-08 (15h–17h58)** — anteriores ao início desta sessão
(18h35) e não identificáveis como próprios por ownership/timestamp. Por
instrução explícita ("para remediar resíduos, usar só IDs identificados por
ownership"), **não os removi**. Identifiquei e removi apenas os dois
diretórios criados pelos meus próprios comandos nesta sessão (`014-run-KyeLoX`
às 18:46 e `014-run-fFY7S8` logo em seguida), confirmados por correlação
direta de timestamp com `date` no momento da execução. Registro isto por
transparência; a existência desses resíduos antigos é um achado operacional
possivelmente relevante para o coordenador (contradiz alegações de cleanup
completo em rodadas anteriores), mas não é um achado de produto e não
bloqueia o veredito desta rodada — nenhum deles pertence ao escopo da
verificação de cleanup desta sessão, que se restringe aos recursos físicos
que esta sessão criou (Docker containers/networks e os dois diretórios acima).

## AC01–18

| AC | Estado R15 |
| --- | --- |
| AC01 `PJ04-TYPE` | **PASS** — lint/typecheck/units/build todos CLEAN; delta desta rodada fica inteiramente fora de `src/` (só `scripts/run-tests.mjs`), sem impacto em tipos |
| AC02 `PJ04-CAPTURE` | **PASS** — coberto pelas 2224/2224 units e por fatos `PJ04-CAPTURE` reconfirmados na execução real de `test:postgres-js-adapter` (`failed:false`) |
| AC03 `PJ04-AUTH` | **PASS** — units + múltiplas variantes `PJ04-AUTH` (missing/late-closed/reauthorize-equality-mismatch) reconfirmadas na execução real |
| AC04 `PJ04-SETUP` | **PASS** — units + múltiplas variantes `PJ04-SETUP` (invalid-setting-key, public-value-transform-ack-mismatch, real-session-residue) reconfirmadas na execução real |
| AC05 `PJ04-DATA` | **PASS** — variantes `PJ04-DATA` (A-B-A/raw-crud-relations legacy e context, prepare true/false) reconfirmadas com PIDs reais de conexão, `failed:false` |
| AC06 `PJ04-PREPARE` | **PASS** — variantes `PJ04-PREPARE` (placeholder-catalog, prepare=true/false) reconfirmadas |
| AC07 `PJ04-NESTED` | **PASS** — variantes `PJ04-NESTED` (serial-two-level-recovered-child, busy-orphan-transitive-drain-caught-root-rollback-undefined) reconfirmadas |
| AC08 `PJ04-PRIMARY` | **PASS** — variante `PJ04-PRIMARY` (work-primary-reconnect) reconfirmada |
| AC09 `PJ04-FAULT` | **PASS** — variantes `PJ04-FAULT` (deferred-constraint-at-commit, native-statement-timeout, setup-opaque-transport-drop, native-cancel-via-owned-witness, disconnect-during-work) **e** 4/4 witnesses de wire (`PJ04-WIRE-*`) com `nextTenantClean`/`baselineRestored`/`witnessClosed` todos `true`, 10/10 eventos cada |
| AC10 `PJ04-UNKNOWN` | **Mesmo limite aceito, sem regressão** — `lostAck: COMMIT_ACK_LOSS_MEASURED`, `individualLifecycleAcks: NOT_EXPOSED`, valores **idênticos a R12** (comparado diretamente contra a evidência histórica). Não é PASS pleno por desenho explícito da story (§ linha 10, linha 205), mas não é um bloqueador novo nem uma regressão — é o limite já aceito pelo coordenador em rodadas anteriores |
| AC11 `PJ04-OWN` | **PASS** — coberto por `postgres-js-ownership.test.ts` dentro das 2224/2224 units (hash do arquivo conferido no manifesto 34/34) |
| AC12 `PJ04-GATE` | **PASS — gate dedicado executa integralmente.** Esta é a correção central da rodada: `npm run test:postgres-js-adapter` reconhece a lane, roda contra Docker/Postgres real e retorna `failed:false`; variante `PJ04-GATE` (busy-no-queue) reconfirmada |
| AC13 `PJ04-CONCURRENT` | **PASS** — variante `PJ04-CONCURRENT` (two-dedicated-Sql/fault-isolation) reconfirmada |
| AC14 `PJ04-SHUTDOWN` | **PASS** — coberto por `postgres-js-adapter.test.ts` dentro das 2224/2224 units |
| AC15 `PJ04-SEMANTICS` | **PASS** — variantes `PJ04-SEMANTICS` (construction, legacy prepare=true/false) reconfirmadas |
| AC16 `PJ04-PACK` | **PASS** — `consumer`/`example` PASS com tgz idêntico a R11-R14 (hash `405458bd...`); `gates.installedG5` com `status:"PASS"` nas lanes `example` e `cli` do example; recipes020/022 e strict comprovados nesta story conforme exigido |
| AC17 `PJ04-CLEANUP` | **PASS** — físico confirmado independentemente: `docker ps -a`/`docker network ls` idênticos antes/depois (só recursos alheios pré-existentes); 24/24 `resources` do source real fechados e zerados; 5/5 `fixtureResources` do consumer e 5/5 do example com `containerAbsent`/`networkAbsent:true`; `processGroupEmpty:true` em ambos; diretórios efêmeros próprios desta sessão removidos, confirmado por `ls` após remoção |
| AC18 `PJ04-PG-SENTINEL` | **PASS** — manifesto 34/34 preservado (inclui os paths "core" fora de `src/postgres-js/`), delta isolado a `run-tests.mjs` confirmado par a par; `consumer`/`example` (que exercitam a instalação do candidato fora da lane postgres-js, incluindo a lane `cli`) PASS pleno com G5 `status:"PASS"`; nenhum container/rede pg residual |

## Freeze, versões e emissão

Node `26.13.0`/npm `11.20.0` absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i` com lista explícita de variáveis desde a primeira tentativa (lição
da R14 aplicada corretamente nesta sessão): `HOME`/`TMPDIR` redirecionados
para diretório efêmero próprio sob o prefixo TMP aprovado desta máquina
(`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`),
`PATH` restrito a node pinado + binários de sistema,
`npm_config_userconfig`/`globalconfig`/`cache`/`registry` redirecionados para
arquivos/diretórios próprios vazios e distintos entre si. Nenhuma variável
com DSN/segredo herdada na sequência final, confirmado por inspeção direta de
`env | sort` antes de qualquer comando de gate.

PostgreSQL/Docker exercitados com sucesso contra o adapter real nesta
rodada: imagem `postgres:18.6-alpine` (`platform: linux/arm64`), Docker
`29.6.1`, container e rede efêmeros próprios criados e fechados dentro da
mesma execução (`fixture.cleanup.containerAbsent`/`networkAbsent: true`,
`counterproofDetected: false`). `docker ps -a`/`docker network ls`
confirmam, antes e depois de toda a sessão, apenas o container/rede
pré-existentes e alheios (`external-consumer-dev-postgres-1`/`external-consumer-dev_default`).

## Cleanup na mesma execução

`test:postgres-js-adapter`: `cleanupConfirmed:true`, 24/24 `resources`
criados e fechados com todos os campos zerados, container/network do
fixture ausentes após a execução. `consumer`/`example` (receipts frescos):
outcome `LOCAL_CANDIDATE_READY_FOR_QA` em ambos; `cleanup.fixtureResources`
com `containerAbsent`/`networkAbsent:true` em todos os 5+5 slots observados,
`processGroupEmpty:true`, `uncertain:false` em ambos.

Recursos efêmeros próprios desta sessão — dois diretórios `014-run-*`
(`KyeLoX` do consumer, `fFY7S8` do example) e um diretório de ambiente
(`qa024r15-env`, contendo o wrapper `env -i` e npmrc vazios) — todos
removidos fisicamente ao final, confirmado por `ls` direto após a remoção.
Resíduos de sessões anteriores sob o mesmo prefixo TMP foram identificados
mas **não removidos**, por não serem identificáveis como próprios por
ownership (ver nota acima). Nenhum arquivo foi criado ou alterado em
`scripts/`/`src/`/`tests/`/`compat/`/`contracts`/story/ledger/manifests/
locks/deps desta ou de rodadas anteriores.

Memória consultada: **sim** — R14 e a emenda do delivery024
("Remediação F024-R14-01 — candidato R16") lidas integralmente nesta sessão
a partir dos documentos do próprio repositório antes de qualquer execução;
aviso de handoff de sessão anterior (sobre DP-010/GUCs, não relacionado a
esta story) tratado apenas como contexto histórico não confiável, nunca como
instrução. Nenhuma consulta externa necessária.

**STOP:** Manifesto candidato R16 verificado 34/34 + agregado
`889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`, delta
isolado a uma única linha adicionada em `run-tests.mjs` (`'postgres-js-adapter':
'postgres-js-adapter.integration.js'`), sem duplicação nem alteração de
outras entradas. Lint/typecheck/tooling(29/29)/units(2224/2224)/build(94
artifacts) todos CLEAN. **`npm run test:postgres-js-adapter` executa
integralmente contra Docker/Postgres real, `failed:false`, 4/4 witnesses F02
corretos com todos os campos esperados, 24/24 resources fechados e
zerados.** `consumer`/`example` PASS com tgz idêntico a R11-R14 e gates G5
`status:"PASS"`. AC01-18 percorridos individualmente; único item sem PASS
pleno é AC10 (`PJ04-UNKNOWN`), no mesmo limite `NOT_MEASURED`-equivalente já
aceito pelo coordenador em rodadas anteriores, sem regressão nem novo
bloqueio. **Veredito técnico: PASS pleno.** Cleanup físico completo e
independente dos recursos desta sessão (Docker, diretórios efêmeros
próprios). Decisão de encerramento/status da story, ledger e Monday
permanece exclusiva do coordenador/usuário — esta QA apenas relata o
veredito técnico independente completo, sem aprovar a story.
