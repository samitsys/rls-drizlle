# Story024 / X02-04 — QA independente R12 (candidato R13)

**F024-R11-01 confirmada sanada por execução real (units 2224/2224, 0 fail,
rodado do zero): a remediação do coordenador para o array `codes` hardcoded
em `package-content.test.ts:960` está correta.** Mas esta QA encontrou um
achado novo e independente, também confirmado por execução real e
reprodutível **4 vezes** (2x ambiente saneado `env -i`, 1x shell normal, 1x
repetição): **`npm run test:consumer` e `npm run test:example` falham** neste
candidato exato, com `INSTALLED_WRAPPER_FAILED`/exit 1 — contradizendo a
aprovação dessas duas lanes relatada pela QA R11 e não re-verificada pelo
coordenador nesta entrega ("Nenhum gate de SQL/Docker ... foi re-executado
por esta autoria"). **F024-R12-01** (novo). Veredito: **FAIL**.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r12/`](evidence/024-postgres-js-adapter/r12/).
Motivo da rodada: remediação F024-R11-01 (candidato R13, 1 arquivo,
`package-content.test.ts`), não rerun do mesmo código. Sessão QA nova.
R1-R11 preservados e selados.

## Manifesto candidato R13 — verificação independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R13 — 34 inputs
após F024-R11-01" (delivery024) via script Node efêmero (HOME/TMPDIR fora do
repositório; script preservado em
[`verify-manifest-r13.mjs`](evidence/024-postgres-js-adapter/r12/verify-manifest-r13.mjs)).
**Todos os 34 hashes e o agregado bateram exatamente**:

- `aggregate`: `bb4187fcb685d2355f985eb7a1da2b06c4f27d36392b61966e4c5ffa52160fff`
  (confere com o manifesto candidato R13 do delivery024).
- Único delta contra R12 confirmado: `packages/tenancy/tests/package-content.test.ts`
  (hash muda de `58c929131a79b37a9c1185d94cb5318835252efde44e87d3306372d3fa66a8b4`
  em R12 para `becbce00c908036bf92ac8a2bd171a73310d818377643fd147ef50e6f7c0c5a0`
  em R13). Nenhum outro path do manifesto mudou.

## Grep recursivo próprio — zero `TS2740` remanescente

Grep próprio (não copiado do coordenador) por `TS2740` em **todo o
repositório**, não só `packages/`: as únicas ocorrências restantes estão em
documentação (`docs/qa/024-...-r11.md`, `docs/implementation/024-...
-delivery.md`) e em `.aiox/integrated-execution.json` (dado histórico). **Zero
ocorrências em código-fonte `.ts`/`.mjs`** em todo o repositório. Confirmada
por leitura direta: `packages/tenancy/tests/package-content.test.ts:960`
agora tem `['TS2307', 'TS2307', 'TS2339', 'TS2769', 'TS2339', 'TS2339',
'TS2540', 'TS2322', 'TS2322', 'TS2322', 'TS2322', 'TS2322', 'TS2322',
'TS2322']` (índices 9/10 corrigidos de `TS2740` para `TS2322`), e
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts:18` mantém
`['pj024-reserved', 'TS2322'], ['pj024-native-sql', 'TS2322']` — os dois
arrays agora **sincronizados**.

## F024-R11-01 — sanada, confirmada por execução real do zero

`npm test` (lane units completa) rodado do zero neste candidato exato
(`env -i`, Node `26.13.0`/npm `11.20.0` pinados, `HOME`/`TMPDIR` efêmeros fora
do repositório, `npm_config_userconfig`/`globalconfig`/`cache` redirecionados
para arquivos separados, mesma técnica de R10/R11): **exit 0, 2224/2224
pass, 0 fail, 0 "not ok"** (ver [`units.stdout.log`](evidence/024-postgres-js-adapter/r12/units.stdout.log)).
A regressão de units documentada em F024-R11-01 **não ocorre mais** neste
candidato. Não aceitei apenas a contagem relatada pelo coordenador: a suíte
completa foi rodada por esta QA, do zero, neste candidato exato.

## F024-R12-01 — `test:consumer`/`test:example` falham neste candidato (novo, confirmado por reprodução 4x)

**Alta — bloqueador.** Owner: a determinar (não causado por nenhuma
alteração de código revisada nesta rodada nem na anterior; ver análise
abaixo). Classificação como achado desta QA e não como repetição de
histórico: nenhuma rodada anterior da story024 registrou esta falha
exatamente nesta forma.

### Reprodução

`npm run test:consumer`, rodado **4 vezes** neste candidato exato:

1. Ambiente saneado (`env -i`, HOME/TMPDIR efêmeros, npmrc redirecionado) —
   exit 1, `INSTALLED_WRAPPER_FAILED`
   ([`consumer-attempt1.stdout.log`](evidence/024-postgres-js-adapter/r12/consumer-attempt1.stdout.log)).
2. Repetição do mesmo ambiente saneado — exit 1, idêntico
   ([`consumer-attempt2.stdout.log`](evidence/024-postgres-js-adapter/r12/consumer-attempt2.stdout.log)).
3. Shell normal (sem `env -i`, descartando a hipótese de artefato do
   saneamento) — exit 1, idêntico
   ([`consumer-attempt3-normal-shell.stdout.log`](evidence/024-postgres-js-adapter/r12/consumer-attempt3-normal-shell.stdout.log)).
4. Nova repetição em ambiente saneado — exit 1, idêntico
   ([`consumer-attempt4.stdout.log`](evidence/024-postgres-js-adapter/r12/consumer-attempt4.stdout.log)).

`npm run test:example` com o artefato retido (sha256
`405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea`, idêntico
ao tgz de R11) via `node scripts/run-example.mjs --artifact <tgz>` — exit 1,
`INSTALLED_WRAPPER_FAILED`
([`example-attempt1.stdout.log`](evidence/024-postgres-js-adapter/r12/example-attempt1.stdout.log)).

### Isolamento parcial da causa (dentro do mandato READONLY — não instrumentei o script)

Na primeira tentativa, o `runRoot` (`014-run-NS6eC7`) permaneceu retido
(`cleanup.uncertain: false`, não por ownership incerta), permitindo inspeção
do `consumer-result.json` retido (copiado para
[`consumer-result-attempt1-retained.json`](evidence/024-postgres-js-adapter/r12/consumer-result-attempt1-retained.json)
antes do cleanup):

- `gates.installedG5`: **4/4 `status: "PASS"`** (`core-only`, `nest-esm`,
  `cli`, `postgres-js-esm`), `gates.libraryG3`: `admission: "CLEAN"`,
  `matchedTupleIds: []`. Typecheck/build/emissão das 4 lanes CLEAN —
  consistente com a lib em si estar correta.
- O último comando registrado (ordinal 43, `NEGATIVE_REMOVED`,
  `laneId: postgres-js-esm`, `caseId: PJ04-INSTALLED`) terminou
  **corretamente**: `nativeExit: 1` (esperado, tsc reporta erros reais),
  `stderr: ''`, `closed: true`, `deadlineHit: false`, `spawnFailed: false`.
  Inspecionando o stdout bruto retido
  ([`postgres-js-esm-removed-native.json`](evidence/024-postgres-js-adapter/r12/postgres-js-esm-removed-native.json)):
  **as 14 linhas de diagnóstico batem exatamente** com o catálogo
  `postgresJsNegativeCodes024` corrigido (incluindo `TS2322`/`TS2322` nos
  índices 9/10, nas linhas 53/55 do fixture `main.ts` —
  `ReservedSql`/`TransactionSql` não atribuíveis a `Sql`), e todas as 14
  linhas pertencem a `src/main.ts`. **Não encontrei, por análise manual
  completa desta comparação específica, nenhuma divergência que explicasse
  um `requireFact`/`failure()` nela.**
- Apesar disso, **nenhum comando 44 (`NEGATIVE_REPAIRED`) foi registrado** —
  a execução foi abortada entre os dois, com `cleanup.primaryCode:
  "PROCESS_FAILED"`, `phase: "entry-return"` (nunca chegou a
  `wrapper-final`), e **todos os demais casos de todas as lanes** (incluindo
  `PJ04-INSTALLED` do próprio lane `postgres-js-esm`, e dezenas de casos de
  `core-only`/`nest-esm`/`cli` não relacionados: `I-AUTH`, `H-GET-A`,
  `K-BIN`, etc.) preenchidos como `NOT_RUN`/`UPSTREAM_BLOCKED` — um padrão
  de abort genérico de toda a execução, não uma falha isolada do caso
  `PJ04-INSTALLED`.
- **Achado decisivo contra a hipótese de que o bug está no catálogo
  postgres-js**: `test:example` **também falhou de forma idêntica**, mas o
  modo `example` **não inclui o scope `postgres-js-esm`** (`scopes:
  ['example', 'cli']` conforme o próprio código de
  `tests/support/installed-consumer.ts`). Isso indica que a causa raiz não
  está no array `codes`/catálogo corrigido por F024-R11-01 nem é exclusiva
  do caso `PJ04-INSTALLED` — é algo mais estrutural, comum às duas lanes,
  que esta QA **não conseguiu isolar com precisão de linha** dentro do
  mandato READONLY (o wrapper suprime deliberadamente o stack trace da
  exceção real — `process.stderr.write('INSTALLED_WRAPPER_FAILED')`, sem
  detalhe — e instrumentar o script para capturar mais estaria fora do
  mandato de verificação pura).
- Descartado: resíduo de Docker/rede de rodadas anteriores (nenhum container
  novo foi criado pela tentativa 1 além dos já pré-existentes e alheios;
  `docker ps -a`/`docker network ls` idênticos antes/depois de todas as
  tentativas); esgotamento de file descriptors (`ulimit -n` 1.048.576); disco
  (35GiB livres); saúde do Docker Desktop (`docker system df` normal);
  processos zumbis do Node pinado (nenhum encontrado via `ps aux`); e
  artefato de ambiente saneado (reproduzido também em shell normal, tentativa
  3).

### Por que isto bloqueia a aprovação

O mandato desta rodada explicitamente pede para **não assumir que R11
generalizou** e revalidar `consumer`/`example` neste candidato exato — e a
revalidação real, repetida 4 vezes, **reprova** essas duas lanes. O
coordenador não re-executou esses gates antes de entregar (documentado
explicitamente no delivery024), presumindo que uma mudança de 2 literais em
um arquivo de teste não relacionado não poderia afetá-los — **essa
presunção está incorreta neste candidato**, independentemente da causa raiz
exata. Como `consumer`→`example` é posterior a `units`/`build` na ordem
admitida de gates, uma regressão aqui bloqueia o conjunto mesmo com units
sanada.

## F02 — os quatro witnesses reais, revalidados neste candidato exato

`npm run test:postgres-js-adapter` nesta rodada, contra Docker/Postgres real
(`postgres:18.6-alpine`, digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
mesma de R6-R11), fixture run `b7b17aa7464ec72c60ef9a8257df237c`:

- **`failed:false`**, `resources.created === 24`, 24 entradas de
  `resources.closed` com as cinco stats zeradas, `cleanupConfirmed:true`.
- 4/4 witnesses (`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
  `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`) com
  `nextTenantClean:true`, `baselineRestored:true`, `witnessClosed:true`.
- Container `d40019ea80a62540fd750b9bbe2e70b688f63a5100f05528f158e17c397fa5a7`
  e network `ba929c6dd6e4411db936c321ecceecf1517d805948514e1eede186d91203f480`,
  ambos distintos de R11 — revalidação própria deste candidato, não
  suposição de generalização.

Provas: [`source-lane.stdout.log`](evidence/024-postgres-js-adapter/r12/source-lane.stdout.log).

## AC01-18

| AC | Estado R12 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; **units sanada (2224/2224, F024-R11-01 resolvida)**; instalado real (source lane) CLEAN; **G5 das 4 lanes de `consumer` reporta PASS apesar do abort posterior** (ver F024-R12-01). |
| AC02 CAPTURE | Facts completos no `source real`; consumer/example **não alcançam conclusão** (abortados, `NOT_RUN`/`UPSTREAM_BLOCKED` em massa). |
| AC03 AUTH | Facts completos no source real; sem dado novo em consumer/example (bloqueados). |
| AC04 SETUP | F024-R8-01/R9-01/R10-01/R11-01 todos consistentes e sanados; **F024-R12-01 novo, não isolado com precisão de linha**. |
| AC05 DATA | Facts completos no source real; sem mudança. |
| AC06 PREPARE | Facts completos no source real; sem mudança. |
| AC07 NESTED | Facts completos; corpus certificado novamente no `source real`. |
| AC08 PRIMARY | Facts completos; identity consistente. |
| AC09 FAULT | Corpus de faults completo no `source real`. |
| AC10 UNKNOWN | Quatro witnesses reais revalidados e corretos nesta rodada exata. |
| AC11 OWN | 24 handles retornados e fechados; invariante bruta passou. |
| AC12 GATE | Oracle de aceitação PASSOU no `source real`; **units PASSOU (2224/2224)**; **consumer/example FALHAM** (F024-R12-01) — bloqueador na ordem admitida de gates. |
| AC13 CONCURRENT | Bloco real alcançado e passou no `source real`. |
| AC14 SHUTDOWN | 24 roots/resources fechados, todos os 5 campos de stats zerados. |
| AC15 SEMANTICS | Facts completos no source real; installed não alcançado (bloqueado). |
| AC16 PACK | Build PASS; pacote instalado: **consumer e example FALHAM** nesta rodada (F024-R12-01), revertendo o progresso relatado em R11. |
| AC17 CLEANUP | Físico confirmado independentemente (containers/networks ausentes, sem resíduos de `014-run-*`) para todas as execuções desta rodada, incluindo as 4 tentativas de consumer e a de example. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o único autorizado, `package-content.test.ts`); fresh installed (consumer/example): **G5 reporta PASS mas o processo global falha** (F024-R12-01) — não classificável como PASS íntegro. |

## Freeze, versões e emissão

Node `26.13.0`/npm `11.20.0` absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i` nas tentativas 1/2/4: `HOME`/`TMPDIR` redirecionados para diretório
efêmero próprio da sessão fora do repositório, `PATH` restrito a node pinado
+ binários de sistema + docker, `npm_config_userconfig`/`globalconfig`/
`cache`/`registry` redirecionados para arquivos separados (lição aprendida
de R10/R11: arquivos de config de usuário e global distintos, evitando
`double-loading config ... as "global"`); shell normal (sem `env -i`) na
tentativa 3, para descartar artefato de saneamento. Nenhuma variável com
DSN/segredo herdada.

PostgreSQL `18.6`/Docker `29.6.1`/`linux-arm64` (dentro do container Linux),
`darwin-arm64` host, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6-R11).

Lint CLEAN/native0 (exit 0). Typecheck CLEAN/native0, 0 diagnostics
(`accepted=0; unexpected=0`). Tooling: 29/29 pass nativo. **Units: 2224/2224
pass, 0 fail — F024-R11-01 sanada, confirmada por execução real**. Build:
EMISSION native0, 94 artifacts; `TYPECHECK: CLEAN; accepted=0;
unexpected=0`. Source real: native0, `failed:false`, exit 0, 4/4 witnesses
corretos. **Consumer: exit 1, `INSTALLED_WRAPPER_FAILED` em 4/4 tentativas
(2x saneado, 1x normal, 1x repetição) — F024-R12-01, novo**. **Example (com
`--artifact` do tgz retido): exit 1, `INSTALLED_WRAPPER_FAILED` — idem**.

## Execuções — sequência completa

Todos em 08/11/2026, cwd exclusivo acima. Node/npm absolutos pinados. Sem
polling, timeout customizado além do interno dos scripts, signals,
escalation ou replay diagnóstico de produto além do necessário para isolar
F024-R12-01.

| Execução | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| script Node efêmero (34 hashes + agregado) | Confirmar candidato R13 antes de gates | — | 34/34 iguais, agregado `bb4187fcb685d2355f985eb7a1da2b06c4f27d36392b61966e4c5ffa52160fff` |
| grep recursivo próprio `TS2740` em todo o repositório | Descartar terceira cópia hardcoded esquecida | — | zero em código-fonte; só docs/histórico |
| leitura `package-content.test.ts:960` + `postgres-js-adapter-installed.ts:18` | Confirmar sincronização dos dois arrays | — | ambos `TS2322`/`TS2322` nos índices 9/10 |
| `npm run lint` | Admissão | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissão source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa, do zero | 0 | **2224/2224 pass, 0 fail — F024-R11-01 sanada** |
| `npm run build` | Artefatos fresh | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` | Revalidar F02 neste candidato exato | 0 | **`failed:false`**, 4/4 witnesses corretos |
| `npm run test:consumer` (env -i, tentativa 1) | Confirmar consumer neste candidato exato | 1 | **`INSTALLED_WRAPPER_FAILED` — F024-R12-01, novo** |
| inspeção do `consumer-result.json`/`postgres-js-esm-removed-native.json` retidos | Isolar causa raiz dentro do mandato READONLY | — | gates G5/G3 PASS/CLEAN; comparação de diagnósticos tsc bate; abort global não isolado com precisão de linha |
| `npm run test:consumer` (env -i, tentativa 2) | Descartar flakiness | 1 | idêntico à tentativa 1 |
| `npm run test:consumer` (shell normal, tentativa 3) | Descartar artefato do ambiente saneado | 1 | idêntico |
| `node scripts/run-example.mjs --artifact <tgz retido>` | Confirmar example neste candidato exato | 1 | **`INSTALLED_WRAPPER_FAILED` — mesmo achado, lane sem scope postgres-js-esm** |
| `npm run test:consumer` (env -i, tentativa 4) | Confirmar reprodutibilidade final | 1 | idêntico |
| `docker ps -a` / `docker network ls` (antes, entre tentativas, depois) | Descartar resíduo/contenção de rodadas anteriores como causa | 0 | idênticos, apenas `external-consumer-dev-postgres-1`/`external-consumer-dev_default` pré-existentes, intocados |
| `ulimit -n`, `df -h`, `docker system df`, `ps aux` | Descartar esgotamento de recursos como causa | — | todos normais, sem zumbis do node pinado |
| `ls .checked-lease` | Verificar órfão | 1 (ENOENT) | diretório inexistente, sem lease órfão |
| cópia de evidências + remoção dos `014-run-*`/diretório efêmero desta sessão | Cleanup final | — | sem resíduo remanescente |

## Cleanup na mesma execução

`source real`: 24 resources retornados e fechados, todos com os cinco campos
de stats zerados. `cleanup` reportado pelo próprio fixture-runner:
`containerAbsent:true, networkAbsent:true`.

`consumer` (tentativa 1, única com evidência retida): `cleanup.uncertain:
false`, `cleanup.primaryPresent: true`, `cleanup.primaryCode:
"PROCESS_FAILED"`, todos os `fixtureResources` ausentes (nenhum recurso
Docker chegou a ser criado nesta tentativa — confirmado também por
`docker ps -a`/`docker network ls` idênticos antes/depois). As tentativas
2-4 (consumer ×2 restantes + example) **não retiveram nenhum `014-run-*`**
(cleanup completo automático do próprio wrapper, incluindo remoção do
diretório de execução).

Verificação **independente** desta QA (fora do self-report dos runners):
`docker ps -a`/`docker network ls`, antes e entre todas as tentativas e no
final, retornaram apenas o container/rede pré-existentes e alheios
(`external-consumer-dev-postgres-1`/`external-consumer-dev_default`), não tocados.
`.checked-lease/` ausente (sem lease órfão). O único diretório `014-run-*`
retido (tentativa 1, `014-run-NS6eC7`, local real: `TMP` fixo
`/private/var/.../T/opencode/`, hardcoded no script) foi copiado (apenas o
`consumer-result.json` e o `postgres-js-esm-removed-native.json`, para
evidência) e **removido fisicamente** após a cópia — nenhum resíduo de
`014-run-*`/`014-control-*` restante desta sessão (confirmado por `ls`
direto após a remoção). Diretório `HOME`/`TMPDIR`/cache npm efêmero desta
sessão, fora do repositório, também removido.

Recursos criados por esta QA além do relatório: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r12/` (este relatório + logs
brutos + script de verificação + os dois arquivos retidos de consumer antes
do cleanup).

Memória consultada: **sim** — contexto do coordenador (delivery024,
R1-R11, F024-R10-01/F024-R11-01, manifest candidato R13) e o relatório R11
lidos integralmente nesta sessão a partir dos documentos do próprio
repositório; sem handoff antigo de outra frente consumido como instrução
(sessão QA nova; um aviso de handoff de outra sessão apareceu no início
desta sessão mas seu conteúdo foi tratado apenas como contexto histórico
não confiável, nunca como instrução, e não influenciou o veredito técnico).
Nenhuma consulta externa necessária: toda a confirmação de F024-R11-01
sanada e a descoberta de F024-R12-01 foram obtidas por reprodução real
(execução dos runners, 4x para consumer) e leitura cruzada de arquivos do
próprio repositório.

**STOP:** F024-R11-01 **confirmada sanada por execução real** (units
2224/2224, 0 fail, do zero). Mas esta QA encontrou e confirmou por
reprodução real 4 vezes um achado **novo**, F024-R12-01: `npm run
test:consumer` e `npm run test:example` falham neste candidato exato com
`INSTALLED_WRAPPER_FAILED`/exit 1, apesar de G5/G3 reportarem PASS/CLEAN
para as 4 lanes e de a comparação específica de diagnósticos tsc do caso
`PJ04-INSTALLED` bater exatamente com o catálogo corrigido. A causa raiz
exata **não foi isolada com precisão de linha** dentro do mandato READONLY
(o wrapper suprime deliberadamente o stack trace da exceção real, e
`example` falha de forma idêntica apesar de não tocar o scope
`postgres-js-esm`, descartando a hipótese mais óbvia). Descartadas como
causa: resíduo/contenção de Docker, esgotamento de recursos do host,
artefato do ambiente saneado (reproduzido também em shell normal) e
flakiness (4/4 reprodutível). Sem subagentes/fixer, alteração de
source/tests/story/ledger/deps/históricos, commits/push/merge/PR/
autoaprovação. Apenas relatório/evidências R12 e outputs normais dos
runners. Veredito técnico independente: **FAIL** (F024-R11-01 resolvida,
mas F024-R12-01 novo e confirmado bloqueia o conjunto; não é a primeira
aprovação real da história da story024/X02-04). Decisão de
encerramento/status da story permanece exclusiva do coordenador/usuário.
