# Story024 / X02-04 — QA independente R11

**Achado novo e confirmado por reprodução real: `F024-R11-01`, regressão de
units causada pela própria remediação F024-R10-01 (achado 2, coordenador).**
Manifest candidato R12 verificado independentemente (34/34 hashes +
agregado `e6d1d5c1e47097f115458adbb893f1c1b53cb7e4705e84cbbce5538a41e01424`
batem). **Os dois achados de F024-R10-01 (substring do Dev em R11-Dev e
catálogo TS do coordenador) realmente resolvem `R014_ENTRY_REJECTED`** —
`consumer` e, pela primeira vez em toda a história da story024, `example`
**passam** (`R014_ENTRY_CHECKED_NOT_QA_APPROVED`, exit 0,
`outcome: LOCAL_CANDIDATE_READY_FOR_QA` nos dois). Mas a suíte de units,
rodada do zero nesta rodada por mandato (código de teste mudou desde R10),
**regrediu para 2194/2224 pass, 30 fail** — os mesmos 30 testes caindo em
cascata a partir de um único ponto: o catálogo `postgresJsNegativeCodes024`
mudou (`TS2740`→`TS2322` em 2 entradas), mas o array `codes` independente e
hardcoded em `package-content.test.ts:960` (dado sintético usado pela
fixture compartilhada `fullReportFixture`, nunca chama tsc de verdade)
**não foi atualizado em conjunto**. Story continua **Review**; nenhum
status/ledger alterado por esta QA.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r11/`](evidence/024-postgres-js-adapter/r11/).
Motivo da rodada: remediação F024-R10-01 corrigida em dois achados (achado1
pelo Dev em `installed-consumer.integration.ts`, achado2 pelo coordenador em
`postgres-js-adapter-installed.ts`), não rerun do mesmo código. Sessão QA
nova. R1-R10 preservados e selados.

## Manifesto candidato R12 — verificação independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R12 — 34 inputs
após F024-R10-01 (achado 2)" (delivery024) via script Node efêmero (TMPDIR
fora do repositório; script preservado em
[`verify-manifest-r12.mjs`](evidence/024-postgres-js-adapter/r11/verify-manifest-r12.mjs)).
**Todos os 34 hashes e o agregado bateram exatamente**:

- `aggregate`: `e6d1d5c1e47097f115458adbb893f1c1b53cb7e4705e84cbbce5538a41e01424`
  (confere com o manifesto candidato R12 do delivery024).
- Único delta contra R11 confirmado: `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`
  (hash muda de `039f1b3b598e9e3676d53d7d316128428666c24d792525bff0e84ab812a88901`
  em R11 para `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20`
  em R12). Nenhum outro path do manifesto mudou. Confirmado por leitura
  direta do arquivo: linha 18, `pj024-reserved` e `pj024-native-sql` agora
  registram `TS2322` (antes `TS2740`), consistente com a descrição do
  coordenador no delivery024.

## Confirmação dos dois achados de F024-R10-01

### Achado 1 (Dev, `installed-consumer.integration.ts`) — confirmado por leitura

`checkRetainedPostgresJsPatch024` (linha ~1426) agora checa
`patch.sanitizedArgv.some(arg => arg.endsWith('/drizzle-rc5-postgres-js-types.mjs'))`
— sem o segmento `/compat/` removido incorretamente antes. Confirmado por
leitura direta do arquivo nesta sessão.

### Achado 2 (coordenador, `postgres-js-adapter-installed.ts`) — confirmado por reprodução real, não só pela leitura

O catálogo `postgresJsNegativeCodes024` (linha 14-20) registra
`['pj024-reserved', 'TS2322']` e `['pj024-native-sql', 'TS2322']` (antes
`TS2740`). **Não aceitei apenas a reprodução do Dev relatada no delivery**:
rodei eu mesma a suíte `test:postgres-js-adapter` (lane fonte real, tsc
`7.0.2` pinado) neste candidato exato — ver seção "F02" abaixo — e ela
exercita exatamente esse catálogo contra o compilador real. **Resultado:
`failed:false`, 4/4 witnesses corretos**, confirmando que `TS2322` é de
fato o código real emitido pelo tsc `7.0.2` pinado para esses dois casos
negativos (atribuição de `ReservedSql`/`TransactionSql` a uma opção tipada
`Sql`), não apenas a palavra do Dev.

## Item 1 do mandato — `R014_ENTRY_REJECTED` realmente resolvido, por execução real em ambiente saneado do zero

`npm run test:consumer` rodado do zero neste candidato exato (Node
`26.13.0`/npm `11.20.0` pinados, `env -i`, `HOME`/`TMPDIR` efêmeros fora do
repositório, `npm_config_userconfig`/`globalconfig`/`cache`/`registry`
redirecionados para arquivos separados — mesma técnica de R10/R11-Dev):
**exit 0, `R014_ENTRY_CHECKED_NOT_QA_APPROVED`** — a primeira vez em toda a
história da story024 que a lane `consumer` passa. `R014_ENTRY_REJECTED`
não ocorre mais.

Inspeção do `consumer-result.json` retido (runRoot `014-run-75teqO`,
copiado para
[`consumer-result.json`](evidence/024-postgres-js-adapter/r11/consumer-result.json)
antes do cleanup):

- `outcome: "LOCAL_CANDIDATE_READY_FOR_QA"`, `cleanup.primaryPresent:
  false`, `cleanup.uncertain: false`.
- `gates.installedG5`: 4/4 entradas `status: "PASS"`.
- `gates.libraryG3`: `admission: "CLEAN"`, `matchedTupleIds: []` (zero
  waivers usados nesta checagem).
- Artefato: `sha256 405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea`
  (`rls-drizzle-tenancy-internal-0.0.0.tgz`, 95175 bytes).
- Todas as 4 lanes (`core-only`, `nest-esm`, `cli`, `postgres-js-esm`) com
  **todos os `caseResults` em `PASS`**, incluindo `PJ04-INSTALLED: PASS` na
  lane `postgres-js-esm` (o caso que falhava em R10/R11-Dev).
- `retainedArtifacts`: 143 entradas, incluindo
  `retained/postgres-js-esm-protocol-program024.json` — presente
  (ausência desse arquivo era o sintoma observado pela QA10).

## Item 2 do mandato — lane `example`, alcançável pela primeira vez de verdade

Com `consumer` aprovado, o wrapper retém `runRoot`/`retained/` em
`TMP` fixo do script (`/private/.../T/opencode/014-run-<id>`, constante
hardcoded em `run-consumer.mjs`, distinto do `$TMPDIR` desta sessão QA —
localizado e identificado por timestamp de criação, não por suposição).
`npm run test:example` sem `--artifact` continua falhando
(`INSTALLED_WRAPPER_FAILED`, esperado: `example` exige o artefato — ver
`docs/implementation/014-local-candidate-execution-design.md:69`). Rodado
`node scripts/run-example.mjs --artifact <tgz-retido-do-consumer-desta-sessão>`
(mesmo ambiente saneado): **exit 0, `R014_ENTRY_CHECKED_NOT_QA_APPROVED`**
— primeira vez na história da story024 em que `example` é tecnicamente
alcançado e passa.

Inspeção do `example-result.json` retido (runRoot `014-run-4pyPlp`, copiado
para
[`example-result.json`](evidence/024-postgres-js-adapter/r11/example-result.json)):

- `outcome: "LOCAL_CANDIDATE_READY_FOR_QA"`, `cleanup.uncertain: false`,
  `cleanup.primaryPresent: false`.
- `cleanup.fixtureResources`: 5 entradas, todas com `containerAbsent:true`/
  `networkAbsent:true`, `oracleVerified:true`, `ownershipChecked:true`.
- `gates.installedG5`: 2/2 entradas (`scope: example`, `scope: example`
  laneId `example`/`cli`) `status: "PASS"`, `emission.admission: "CLEAN"`,
  `typecheck.diagnostics: []`.
- `gates.libraryG3`: `admission: "CLEAN"`, `matchedTupleIds: []`.
- `artifactIdentity.value.artifact.sha256`:
  `405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea` —
  **idêntico** ao sha256 do tgz produzido e verificado pelo `consumer`
  nesta mesma sessão (dev/ino/hash/SRI consistentes; SRI
  `sha512-ZyGIt082wwjT53CyhCC2j++wulzkkilvypPL6FnnyX3SovTzd/Dv3tG82d3Znq8NzxqfJ7rqJWcsKx9dt/V8Bg==`).
- `retainedArtifacts`: 68 entradas.

`assertInstalledReport`/`checkRetainedEmissions` (AC16/AC18) passaram
dentro do próprio wrapper (sem isso o processo teria terminado em
`FAILED`/exit 1, não em `LOCAL_CANDIDATE_READY_FOR_QA`/exit 0).

## F024-R11-01 — regressão de units causada pela remediação do achado 2 (novo, confirmado por reprodução)

**Alta — bloqueador, não é o mesmo achado histórico F024-R9-01 apesar da
contagem idêntica (2194/2224 pass, 30 fail).** Owner: coordenador (autoria
da remediação F024-R10-01/achado2).

### Causa raiz isolada

`npm test` (lane units completa, rodada do zero neste candidato, env
saneado) resultou em **2194/2224 pass, 30 fail**, todas as 30 falhas com
`Error: R014_REPORT_REJECTED` originadas em `requireFact` dentro de
`checkPassedCase`/`assertInstalledCase`
(`installed-consumer.integration.ts`, bloco `case 'PJ04-INSTALLED'`), linha:

```
removed.forEach((item, index) => requireFact(item.code === postgresJsNegativeCodes024[index]![1]
  && item.location.kind === 'file' && ...));
```

Essa asserção compara o código de diagnóstico de um item **sintético**
(não produzido por tsc real) contra o catálogo `postgresJsNegativeCodes024`
**pelo mesmo índice**. O dado sintético vem de `package-content.test.ts:960`,
um array `codes` **independente e hardcoded**, comentado no próprio arquivo
como `// REPORT DATA ONLY: independent literals, never executed database
evidence.`:

```
const codes = ['TS2307', 'TS2307', 'TS2339', 'TS2769', 'TS2339', 'TS2339', 'TS2540', 'TS2322', 'TS2322', 'TS2740', 'TS2740', 'TS2322', 'TS2322', 'TS2322'] as const;
```

Índices 9 e 10 (`pj024-reserved`/`pj024-native-sql`) permanecem `TS2740`
neste array **independente**, enquanto o catálogo que a asserção usa para
comparar (`postgres-js-adapter-installed.ts`) foi corrigido pelo
coordenador para `TS2322` nesses mesmos índices. A asserção na índice 9/10
agora compara `'TS2740' === 'TS2322'` → `false` → `requireFact` lança
`R014_REPORT_REJECTED`. Essa fixture sintética compartilhada
(`fullReportFixture` em `package-content.test.ts`) é consumida por **30
testes distintos** em `package-content.test.ts` (nomes T019-I\*, T014-F\*,
T017-I2\*, F11, PJ04-INSTALLED/locality, X01-R7-01\*, ADR0010\*, 020\*,
PJ04 retained022, CLI report oracles — todos listados em
[`units.stdout.log`](evidence/024-postgres-js-adapter/r11/units.stdout.log)),
explicando por que uma única linha desatualizada derruba 30 testes
aparentemente não relacionados: todos constroem o mesmo relatório sintético
antes de fazer suas próprias asserções específicas.

### Por que isso não é o mesmo achado de F024-R9-01

A contagem (2194/2224, 30 fail) é **coincidentemente idêntica** à
regressão F024-R9-01 (resolvida em R10), mas a causa raiz é completamente
diferente: F024-R9-01 era `native-setter-failure` desatualizado em um
oracle de nome; F024-R11-01 é um array de códigos TS sintéticos
desatualizado após uma correção de catálogo legítima e correta
(confirmada por reprodução real do tsc nesta própria sessão — ver seção
anterior). A causa deste achado está isolada com precisão de linha
(`package-content.test.ts:960`, índices 9-10 do array `codes`), **mas não
corrigida por esta QA** (fora do mandato READONLY: alterar
`package-content.test.ts` não está autorizado para este round, que é
estritamente de verificação).

### Por que isso é um achado real e não um artefato do ambiente desta QA

A suíte de units não depende de Docker, rede, tsc real ou qualquer recurso
externo nesta parte do código — é comparação de literais estáticos dentro
do próprio processo de teste, determinística. Rodada do zero, resultado
reprodutível (2194/2224, mesma contagem, mesmos 30 nomes de teste, mesmo
stack trace em `R014_REPORT_REJECTED`/`requireFact` em todas as 30).
Nenhuma hipótese de generalização indevida: é comparação direta de bytes
entre dois arrays, confirmada por leitura dos dois arquivos nesta sessão.

### Classificação

Novo achado (`F024-R11-01`), consequência direta e não intencional da
remediação F024-R10-01/achado2. O coordenador documentou explicitamente
"Nenhum gate executado por esta autoria" ao aplicar o patch — rodar `npm
test` após a mudança teria revelado esta regressão antes da entrega para
QA. **Não corrigido por esta QA** (fora do ALLOWWRITE/mandato READONLY).

## F02 — os quatro witnesses reais, revalidados neste candidato exato

`npm run test:postgres-js-adapter` nesta rodada, contra Docker/Postgres
real (`postgres:18.6-alpine`, digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
mesma de R6-R10), fixture run `fde4784affc67ee8ddd84924ef09f446`:

- **`failed:false`**, `resources.created === 24`, `resources.closed` com
  24 entradas (stats zeradas), `cleanupConfirmed:true`.
- 4/4 witnesses (`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
  `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`) com
  `nextTenantClean:true`, `baselineRestored:true`, `witnessClosed:true`.
- Container `636e05af5ab98253f5e6b8dfd982357772ef1e10222aeb5701670c0445733db9`
  e network `2092ca4f337208bfe89c3ec97b3c0b198599455bcfdcfd4cd332c507c3a0cdc8`,
  ambos distintos de R10 — revalidação própria deste candidato R12, não
  suposição de generalização.

Provas: [`source-lane.stdout.log`](evidence/024-postgres-js-adapter/r11/source-lane.stdout.log).

## Por que a aprovação formal não ocorre nesta rodada

Os dois achados de F024-R10-01 estão **confirmados resolvidos com rigor
completo**: consumer passa, example (alcançado pela primeira vez na
história da story024) também passa, 4/4 witnesses revalidados, build e
typecheck CLEAN. **Esta seria genuinamente a primeira aprovação real de
toda a história da story024/X02-04** se não fosse por um bloqueador novo
e independente: a remediação não verificada do achado 2 quebrou 30 testes
de unidade por um array sintético desatualizado em um arquivo diferente
(`package-content.test.ts`). Tratado com o mesmo rigor que qualquer outro
achado: progresso genuíno em consumer/example não compensa uma regressão
confirmada na lane units, que é gate anterior na ordem admitida
(lint→typecheck→tooling→**test(units)**→build→source real→consumer→example).

## AC01-18

| AC | Estado R11 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; **units regrediu para 2194/2224 (F024-R11-01, novo)**; instalado real (source lane) CLEAN. |
| AC02 CAPTURE | Facts completos no `source real` (sem mudança); consumer/example também com facts completos agora. |
| AC03 AUTH | Facts completos; sem mudança. |
| AC04 SETUP | F024-R8-01/R9-01/R10-01(achado1) consistentes; achado2 confirmado correto por reprodução real do tsc, mas introduziu F024-R11-01 em arquivo irmão. |
| AC05 DATA | Facts completos; sem mudança. |
| AC06 PREPARE | Facts completos; sem mudança. |
| AC07 NESTED | Facts completos; corpus certificado novamente no `source real`. |
| AC08 PRIMARY | Facts completos; identity consistente. |
| AC09 FAULT | Corpus de faults completo no `source real`. |
| AC10 UNKNOWN | Quatro witnesses reais revalidados e corretos nesta rodada exata. |
| AC11 OWN | 24 handles retornados e fechados; invariante bruta passou. |
| AC12 GATE | Oracle de aceitação PASSOU no `source real`; **nas units, 30/2224 falham por F024-R11-01** — os dois lados do par voltam a divergir. |
| AC13 CONCURRENT | Bloco real alcançado e passou. |
| AC14 SHUTDOWN | 24 roots/resources fechados, todos os 5 campos de stats zerados. |
| AC15 SEMANTICS | Facts completos; sem resultado installed novo além do já coberto. |
| AC16 PACK | Build PASS; pacote instalado: **consumer PASSOU pela primeira vez** (`LOCAL_CANDIDATE_READY_FOR_QA`); **example PASSOU pela primeira vez** (mesma saída). Cobertura real alcançada, mas bloqueada por F024-R11-01 em units. |
| AC17 CLEANUP | Físico confirmado independentemente (containers/networks ausentes) para source real, consumer e example desta rodada; sem resíduos de rodadas anteriores. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o único autorizado); fresh installed (consumer/example): **PASS pela primeira vez** nos dois, com G5 PASS/G3 CLEAN em ambos. |

## Freeze, versões e emissão

Node `26.13.0`/npm `11.20.0` absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i`: `HOME`/`TMPDIR` redirecionados para diretório efêmero próprio da
sessão fora do repositório, `PATH` restrito a node pinado + binários de
sistema + docker, `npm_config_userconfig`/`globalconfig`/`cache`/`registry`
redirecionados para arquivos separados (evitando o
`double-loading config ... as "global"` observado em R10), nenhuma
variável com DSN/segredo herdada.

PostgreSQL `18.6`/Docker `29.6.1`/`linux-arm64` (dentro do container
Linux), `darwin-arm64` host, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6-R10).

Lint CLEAN/native0 (exit 0). Typecheck CLEAN/native0, 0 diagnostics
(`accepted=0; unexpected=0`). Tooling: 29/29 pass nativo. **Units:
2194/2224 pass, 30 fail (F024-R11-01, novo)**. Build: EMISSION native0, 94
artifacts; `TYPECHECK: CLEAN; accepted=0; unexpected=0`. Source real:
native0, `failed:false`, exit 0, 4/4 witnesses corretos. Consumer:
native0, `R014_ENTRY_CHECKED_NOT_QA_APPROVED` (**primeira aprovação da lane
em toda a história da story024**). Example (com `--artifact` do tgz retido
do consumer): native0, `R014_ENTRY_CHECKED_NOT_QA_APPROVED` (**idem,
primeira aprovação**).

## Execuções — sequência completa

Todos em 08/11/2026, cwd exclusivo acima. Node/npm absolutos pinados. Sem
polling, timeout customizado além do interno dos scripts, signals,
escalation ou replay diagnóstico de produto além do necessário.

| Execução | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| script Node efêmero (34 hashes + agregado) | Confirmar candidato R12 antes de gates | — | 34/34 iguais, agregado `e6d1d5c1e47097f115458adbb893f1c1b53cb7e4705e84cbbce5538a41e01424` |
| leitura `installed-consumer.integration.ts` (Achado 1) | Confirmar correção do Dev | — | substring correta, sem `/compat/` |
| leitura `postgres-js-adapter-installed.ts` (Achado 2) | Confirmar correção do coordenador | — | `TS2322` nos índices 9/10 |
| `npm run lint` | Admissão | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissão source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa, do zero | 1 | **2194/2224 pass, 30 fail — F024-R11-01, novo** |
| `npm run build` | Artefatos fresh | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` | Revalidar F02 neste candidato exato | 0 | **`failed:false`**, 4/4 witnesses corretos |
| `npm run test:consumer` (env -i, npmrc redirecionado, mesma técnica de R10/R11-Dev) | Confirmar resolução real de `R014_ENTRY_REJECTED` | 0 | **`R014_ENTRY_CHECKED_NOT_QA_APPROVED` — primeira aprovação da história** |
| localização do `runRoot`/tgz retido (`TMP` fixo do script) | Encontrar artefato para `example` | — | `014-run-75teqO/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`, sha256 `405458bd...` |
| `npm run test:example` (sem `--artifact`) | Confirmar dependência documentada | 1 | `INSTALLED_WRAPPER_FAILED` — esperado, `example` exige `--artifact` |
| `node scripts/run-example.mjs --artifact <tgz>` | Alcançar `example` pela 1ª vez com artefato real | 0 | **`R014_ENTRY_CHECKED_NOT_QA_APPROVED` — primeira aprovação da história** |
| isolamento de causa raiz de F024-R11-01 (leitura cruzada `installed-consumer.integration.ts`/`package-content.test.ts`) | Confirmar causa exata da regressão de units | — | array `codes` independente em `package-content.test.ts:960`, índices 9/10 ainda `TS2740` |
| `docker ps -a` / `docker network ls` (antes e depois) | Verificação independente de cleanup | 0 | ambos vazios além do pré-existente `external-consumer-dev-postgres-1`/`external-consumer-dev_default`, intocados |
| `ls .checked-lease` | Verificar órfão | 1 (ENOENT) | diretório inexistente, sem lease órfão |
| cópia de evidências + remoção dos `014-run-*`/diretórios efêmeros desta sessão | Cleanup final | — | sem resíduo remanescente |

## Cleanup na mesma execução

`source real`: 24 resources retornados e fechados, todos com os cinco
campos de stats zerados. `cleanup` reportado pelo próprio fixture-runner:
`containerAbsent:true, networkAbsent:true`.

`consumer`/`example`: ambos os `*-result.json` reportam
`cleanup.uncertain:false`, `cleanup.primaryPresent:false`, todos os
`fixtureResources` com `containerAbsent:true`/`networkAbsent:true`.

Verificação **independente** desta QA (fora do self-report dos runners):
`docker ps -a`/`docker network ls`, antes e depois de toda a suíte,
retornaram apenas o container/rede pré-existentes e alheios
(`external-consumer-dev-postgres-1`/`external-consumer-dev_default`), não tocados.
`.checked-lease/` ausente (sem lease órfão). Os dois diretórios `014-run-*`
retidos por `consumer`/`example` (local real: `TMP` fixo
`/private/var/.../T/opencode/`, hardcoded no script, não dentro do
`$TMPDIR` efêmero desta sessão) foram copiados (apenas os `*-result.json`,
para evidência) e **removidos fisicamente** após a cópia — nenhum resíduo
de `014-run-*`/`014-control-*` restante desta sessão (confirmado por
`find` com filtro de tempo antes da remoção). Diretórios `HOME`/`TMPDIR`/
cache npm efêmeros desta sessão, fora do repositório, também removidos.

Recursos criados por esta QA além do relatório: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r11/` (este relatório + logs
brutos + script de verificação + os dois `*-result.json` retidos de
consumer/example).

Memória consultada: **sim** — contexto do coordenador (delivery024, R1-R10,
F024-R10-01 achado1/achado2, manifest candidato R12) e o relatório R10
lidos integralmente nesta sessão a partir dos documentos do próprio
repositório; sem handoff antigo de outra frente consumido (sessão QA
nova). Nenhuma consulta externa necessária: toda a confirmação de
`R014_ENTRY_REJECTED` resolvido e o isolamento de F024-R11-01 foram
obtidos por reprodução real (execução dos runners) e leitura cruzada de
arquivos do próprio repositório.

**STOP:** Os dois achados de F024-R10-01 **confirmados resolvidos por
reprodução real** — `consumer` e `example` passam pela primeira vez em
toda a história da story024/X02-04 (`LOCAL_CANDIDATE_READY_FOR_QA` nos
dois, G5 PASS/G3 CLEAN). Mas a remediação do achado 2 introduziu uma
regressão nova e confirmada na lane units (`F024-R11-01`, 2194/2224 pass,
30 fail, causa raiz isolada com precisão de linha em
`package-content.test.ts:960`). Sem subagentes/fixer, alteração de
source/tests/story/ledger/deps/históricos, commits/push/merge/PR/
autoaprovação. Apenas relatório/evidências R11 e outputs normais dos
runners. Veredito técnico independente: **FAIL** (não é a primeira
aprovação real da história da story024/X02-04 — chegou mais perto que
nunca, com consumer e example genuinamente passando pela primeira vez, mas
uma regressão nova e confirmada em units reprova o conjunto). Decisão de
encerramento/status da story permanece exclusiva do coordenador/usuário.
