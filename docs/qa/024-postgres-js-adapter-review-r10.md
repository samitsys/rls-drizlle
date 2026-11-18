# Story024 / X02-04 — QA independente R10

**F024-R9-01 CONFIRMADO RESOLVIDO** — `deliveryApproved: false` (novo
achado, não reabertura). Manifest candidato R10 verificado
independentemente (34/34 hashes + agregado
`32355fd9d384c06c25c71b3e24fe5a96e51634155b98f21bf96a586608f7836c` batem).
Grep recursivo próprio (todo o repositório, não só `packages/`) por
`native-setter-failure` confirma **zero ocorrências em código executável**
(as únicas remanescentes estão em `docs/` — relatórios históricos R8/R9 e
`.aiox/integrated-execution.json`, nenhum deles lido por teste algum).

Suíte completa rodada do zero nesta rodada: lint → typecheck → tooling →
test(units) → build → source real (`test:postgres-js-adapter`) → consumer
→ example. **Units: 2224/2224 pass, 0 fail** — a regressão F024-R9-01 está
**resolvida**. Source real revalidado neste candidato exato: `failed:false`,
4/4 witnesses F02 corretos. **Mas consumer/example, alcançáveis pela
primeira vez em toda a história da story024 (nenhum gate anterior bloqueou),
foram executados e o lane `consumer` falhou** (`F024-R10-01`, novo,
independente de F024-R9-01). Story continua **Review**; nenhum
status/ledger alterado por esta QA.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r10/`](evidence/024-postgres-js-adapter/r10/).
Motivo da rodada: remediação F024-R9-01 (coordenador, 1 arquivo autorizado:
`package-content.test.ts`, linhas 977-978), não rerun do mesmo código.
Sessão QA nova. R1-R9 preservados e selados.

## Manifesto R10 — verificação independente

Recomputados os SHA256 dos 34 paths do "Manifest candidato R10 — 34 inputs
após F024-R9-01" (delivery024) via script Node efêmero (TMPDIR fora do
repositório, sem tocar o worktree; script preservado em
[`verify-manifest-r10.mjs`](evidence/024-postgres-js-adapter/r10/verify-manifest-r10.mjs)).
**Todos os 34 hashes e o agregado bateram exatamente**:

- `aggregate`: `32355fd9d384c06c25c71b3e24fe5a96e51634155b98f21bf96a586608f7836c`
  (confere com o manifesto candidato R10 do delivery024).
- Único delta contra R9 confirmado: `packages/tenancy/tests/package-content.test.ts`
  (hash muda de `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92`
  em R9 para `58c929131a79b37a9c1185d94cb5318835252efde44e87d3306372d3fa66a8b4`
  em R10). Nenhum outro path do manifesto mudou.

## Item 1 do mandato — grep global próprio por `native-setter-failure`

Busca recursiva própria (não reaproveitando o grep do coordenador) por
`native-setter-failure` em **todo o repositório** (sem excluir `docs/`,
excluindo apenas `node_modules/`/`.git/` implicitamente por não existirem
ocorrências lá) encontrou apenas:

- `.aiox/integrated-execution.json:47,49,50` — metadados de execução
  integrada (histórico), não lido por nenhum teste (`grep -r` em
  `packages/` por `integrated-execution` não retornou nenhum consumidor).
- `docs/implementation/024-postgres-js-adapter-delivery.md:1164,1245,1336` —
  narrativa de rodadas passadas.
- `docs/qa/024-postgres-js-adapter-review-r8.md` e
  `docs/qa/024-postgres-js-adapter-review-r9.md` — relatórios selados de
  rodadas anteriores (achado original e remediação).

**Nenhuma ocorrência em `packages/tenancy/src/`, `packages/tenancy/tests/`
ou qualquer arquivo executável pelos runners.** Confirmado por leitura
direta de `package-content.test.ts:977-978`,
`postgres-js-adapter-installed.ts:168-169` e
`postgres-js-adapter-cases.ts:595`: os três arquivos agora usam,
consistentemente, `context/invalid-setting-key-rejected-at-construction-N-of-3`.
O patch de F024-R9-01 está correto e completo.

## F024-R9-01 — confirmado RESOLVIDO

`npm test` (lane units completa) nesta rodada: **2224/2224 pass, 0 fail**
(contra 2194/2224 pass, 30 fail em R9). A regressão introduzida
colateralmente pelo patch de F024-R8-01 está sanada pelo patch de 1 arquivo
de F024-R9-01, sem efeitos colaterais observados em nenhum dos 2224 testes.

Provas: [`units.stdout.log`](evidence/024-postgres-js-adapter/r10/units.stdout.log).

## F02 — os quatro witnesses reais, revalidados neste candidato exato

`npm run test:postgres-js-adapter` nesta rodada, contra Docker/Postgres real
(`postgres:18.6-alpine`, digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
mesma de R6-R9), fixture run `17c9a032dfa7e685e32850f5309dba80`:

- **`failed:false`**. `result.facts.length === 36`,
  `result.resources.created === 24`, `result.resources.closed.length === 24`
  (todos os 5 campos de stats zerados nos 24), `cleanupConfirmed:true`.
- `result.protocolWitnesses` com os 4 IDs esperados, todos com
  `nextTenantClean:true`, `baselineRestored:true`, `witnessClosed:true`,
  10/10 eventos:

| Witness | serverOutcome | apiOutcome | eventos |
| --- | --- | --- | --- |
| `PJ04-WIRE-COMMIT-LOST-ACK` | COMMITTED | REJECTED_COMMIT_UNKNOWN | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-ERROR` | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED` | ROOT_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |
| `PJ04-WIRE-CHILD-RECOVERY` | CHILD_ROLLED_BACK | REJECTED_PRIMARY_AND_SECONDARY | 10/10 |

Container `331268e9a403042f364ca5e64a69d3bf89b1e1cc9effc35d6654b2517b8a29a3`
e network `a83ef5a17fa2290aac1a86c9a62a38c6bb4f46888aea36811ff285895eb77d2c`
— ambos distintos de R9, fixture rodou do zero. `fixture.cleanup`:
`{"containerAbsent":true,"networkAbsent":true}`. **Esta é uma revalidação
própria deste candidato R10**, não suposição de generalização de R9.

Provas: [`source-lane.stdout.log`](evidence/024-postgres-js-adapter/r10/source-lane.stdout.log).

## F024-R10-01 — lane `consumer` falha na primeira vez em que é alcançável (novo, independente de F024-R9-01)

**Média/Alta — gap de cobertura, não regressão de produto já validado.**
Owner: integração runner instalado (mesma área de `QA10-RUNNER-01` de
017, mas comportamento e sintoma diferentes; não é reabertura daquele
achado).

### Contexto

Em R1-R9, consumer/example nunca foram alcançados porque sempre havia um
blocker anterior na ordem admitida (lint→typecheck→tooling→test→build→source
real→consumer→example). **Esta é a primeira rodada em que todos os gates
anteriores passam**, tornando consumer/example alcançáveis pela primeira
vez em toda a história da story024. Executados por mandato explícito desta
rodada.

### Observação 1 — falha inicial era instrumentação própria desta QA, não produto

Primeira tentativa (`npm run test:consumer` com `HOME`/`TMPDIR` redirecionados
via `export`, mas sem `env -i`) falhou com `INSTALLED_WRAPPER_FAILED`.
Diagnóstico isolado (chamando `prepareInstalledEnvironment()` diretamente,
[`diagnose-consumer.mjs`](evidence/024-postgres-js-adapter/r10/diagnose-consumer.mjs))
revelou a causa exata: `requireClosed` na checagem de padrões proibidos
(`token|password|secret|credential|authorization|_auth`) rejeitou variáveis
de ambiente **herdadas da própria sessão do harness** (`AI_MEMORY_AUTH_TOKEN`,
`CMUX_CUA_AUTH_TOKEN_FILE`, `SSH_AUTH_SOCK`), não removidas por `export`
isolado sobre um shell com ambiente completo herdado. **Comportamento
fail-closed correto do produto**, não um bug — rejeitar presença de
segredo/token herdado é exatamente o guard de segurança documentado no
próprio wrapper. Corrigido nesta QA usando `env -i` (ambiente completamente
limpo) para as tentativas seguintes; evidência em
[`consumer-retry-leaked-secrets.stdout.log`](evidence/024-postgres-js-adapter/r10/consumer-retry-leaked-secrets.stdout.log).

### Observação 2 — falha real, isolada e não atribuível ao ambiente desta QA

Com `env -i` e `npm_config_userconfig`/`npm_config_globalconfig`/
`npm_config_cache`/`npm_config_registry` explicitamente redirecionados para
dentro do TMP aprovado (arquivos separados para userconfig/globalconfig —
usar o mesmo arquivo para ambos causa
`double-loading config ... as "global", previously loaded as "user"`, ver
[`consumer-retry2-doubleload-npmrc.stdout.log`](evidence/024-postgres-js-adapter/r10/consumer-retry2-doubleload-npmrc.stdout.log)),
`npm run test:consumer` avança além do wrapper e falha dentro do **entry**
(`packages/tenancy/tests/installed-consumer.integration.ts`), com
`R014_ENTRY_REJECTED` — mensagem catch-all por design (`main()` nunca
vaza o erro real, proof, autoridade ou argv, conforme comentário do
próprio código-fonte).

Isolada a hipótese mais provável (o guard de alocação de chaves de ambiente
do entry, `assertInstalledEntryEnvironment`, linha 1227 de
`installed-consumer.integration.ts`, que permite só
`PATH/HOME/TMPDIR/LANG/LC_ALL/TZ/__CF_USER_TEXT_ENCODING`): **não é a
causa**. Reproduzido via import direto do módulo compilado
([`diagnose-entry-env.mjs`](evidence/024-postgres-js-adapter/r10/diagnose-entry-env.mjs))
sob o mesmo ambiente exato que o wrapper produziria para o child (confirmado
por [`dump-child-env.mjs`](evidence/024-postgres-js-adapter/r10/dump-child-env.mjs),
que mostra que `spawn(...)` sem opção `env` herda corretamente só as 7
chaves permitidas, incluindo `__CF_USER_TEXT_ENCODING` injetado
automaticamente pelo macOS com o valor exato esperado
`0x{uid-hex}:0x0:0x47` para uid=501): `assertInstalledEntryEnvironment()`
**passa limpo** nesse ambiente reproduzido isoladamente.

Isso localiza a falha real em algum ponto **depois** da checagem de
ambiente dentro de `main()` — em `parseEntry`, `validateLaneRequest`,
`runInstalledCandidate`, `assertInstalledReport` ou
`checkRetainedEmissions` — nenhum dos quais é exportado pelo módulo
compilado, impedindo isolamento adicional sem (a) alterar/instrumentar o
fonte (proibido pelo mandato READONLY desta QA) ou (b) reconstruir
manualmente todo o protocolo interno de lease/LaunchProof/autoridade fora
do runner oficial, desproporcional para esta rodada.

**Sanity check independente**: `npm pack --dry-run` em
`packages/tenancy/` (fora do sandbox estrito do entry, ambiente normal)
produz o tarball esperado sem erro (97 arquivos, 95.2kB), confirmando que o
artefato de pacote em si não está quebrado — a falha está isolada ao
protocolo de verificação G5/entry instalado, não à empacotabilidade básica
da biblioteca.

### Classificação

Novo achado (`F024-R10-01`), **não reabertura de `QA10-RUNNER-01` (story
017)** — aquele descrevia rejeição por mera presença de
`npm_config_userconfig`/`npm_config_globalconfig` herdados sem `env`
próprio no supervisor; esta QA confirmou que o guard de ambiente do entry
passa corretamente sob reprodução isolada idêntica, então a causa de
`R014_ENTRY_REJECTED` está em outra camada do protocolo, ainda não
localizada. Não é regressão (consumer/example nunca passaram em nenhuma
rodada anterior da story024); é a primeira vez que a cobertura real de
AC16 (PACK)/AC18 (PG-SENTINEL) via pacote instalado é tecnicamente
alcançável e, ao ser tentada, falha.

**Não alterado produto/teste a partir deste achado nesta QA** (fora do
mandato READONLY).

### Lane `example`

Executado por completude: falha em `INSTALLED_WRAPPER_FAILED` (wrapper,
não entry) por falta de artefato `--artifact <tgz>` (dependência normal de
`consumer` ter produzido um tgz antes; não é um achado independente, é
consequência esperada do blocker em `consumer`).

Provas: [`consumer.stdout.log`](evidence/024-postgres-js-adapter/r10/consumer.stdout.log),
[`example.stdout.log`](evidence/024-postgres-js-adapter/r10/example.stdout.log).

## Por que a aprovação formal não ocorre nesta rodada

F024-R9-01 (o único blocker explícito desta rodada) está **confirmado
resolvido** com todo o rigor do mandato: manifesto, grep próprio, units
2224/2224, 4/4 witnesses revalidados neste candidato exato. Mas a ordem
admitida de gates inclui consumer/example após source real, e, alcançados
pela primeira vez em toda a história da story024, consumer falhou
(F024-R10-01). Tratado com o mesmo rigor de qualquer outro gate: alcançar
e reprovar um gate antes nunca testado não é menos bloqueador que reabrir
um já testado.

## AC01-18

| AC | Estado R10 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; units 2224/2224 (F024-R9-01 resolvido); instalado real (source lane) CLEAN. |
| AC02 CAPTURE | Facts completos no `source real` (36 entradas); units não regride mais. |
| AC03 AUTH | Facts completos no `source real`; sem mudança. |
| AC04 SETUP | **F024-R8-01 e F024-R9-01 ambos resolvidos**, confirmados consistentes nos 3 arquivos (`-cases.ts`, `-installed.ts`, `package-content.test.ts`). |
| AC05 DATA | Facts completos no `source real`; sem mudança. |
| AC06 PREPARE | Facts completos; sem mudança. |
| AC07 NESTED | Facts completos; corpus certificado nesta rodada no `source real`. |
| AC08 PRIMARY | Facts completos; identity consistente. |
| AC09 FAULT | Corpus de faults completo no `source real`. |
| AC10 UNKNOWN | **Quatro witnesses reais revalidados e corretos nesta rodada exata**. |
| AC11 OWN | 24 handles retornados e fechados; invariante bruta passou. |
| AC12 GATE | Oracle de aceitação PASSOU no `source real` **e** nas units (ambos os lados do par agora concordam). |
| AC13 CONCURRENT | Bloco real alcançado e passou. |
| AC14 SHUTDOWN | 24 roots/resources fechados, todos os 5 campos de stats zerados. |
| AC15 SEMANTICS | Facts completos; sem resultado installed novo. |
| AC16 PACK | Build PASS; **unit validators agora 0 regressões**; pacote instalado (consumer/example): **alcançado pela primeira vez, FALHA (F024-R10-01)** — cobertura ainda incompleta. |
| AC17 CLEANUP | Físico confirmado independentemente (container/network ausentes) para esta rodada e ausência de resíduos de rodadas anteriores. |
| AC18 PG-SENTINEL | Core21 retido (hash sem drift nos 34 paths exceto o único autorizado); fresh installed (consumer/example): **tentado pela primeira vez, FALHA (F024-R10-01)** — cobertura ainda incompleta. |

## Freeze, versões e emissão

Node26.13.0/npm11.20.0 absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i` (não apenas `export` sobre shell herdado — ver F024-R10-01,
Observação 1, para o motivo exato dessa escolha mais estrita):
`HOME`/`TMPDIR` redirecionados para diretório efêmero próprio da sessão
fora do repositório, `PATH` restrito a node pinado + binários de sistema +
docker, nenhuma variável com DSN/segredo herdada (confirmado por varredura
explícita que identificou e removeu `AI_MEMORY_AUTH_TOKEN`/
`CMUX_CUA_AUTH_TOKEN_FILE`/`SSH_AUTH_SOCK` herdados da sessão do harness).

PostgreSQL18.6/Docker29.6.1/linux-arm64 (dentro do container Linux),
darwin-arm64 host, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6-R9).

Lint CLEAN/native0 (exit 0). Typecheck CLEAN/native0, 0 diagnostics
(`accepted=0; unexpected=0`). Tooling: 29/29 pass nativo. **Units:
2224/2224 pass, 0 fail (F024-R9-01 resolvido)**. Build: EMISSION native0,
94 artifacts (lane build isolada) / 108 artifacts (lane source real,
emissão própria dessa execução — mesma observação não-significativa de
R8/R9). Source real: native0, `failed:false`, exit 0, 4/4 witnesses
corretos. Consumer: native1, `R014_ENTRY_REJECTED` (F024-R10-01). Example:
native1, dependência de artefato não satisfeita (consequência de
consumer).

## Execuções — sequência completa

Todos em 08/11/2026, cwd exclusivo acima. Node/npm absolutos pinados. Sem
polling, timeout customizado além do interno dos scripts, signals,
escalation ou replay diagnóstico de produto além do necessário para
isolar F024-R10-01.

| Execução | Motivo | Exit | Resultado |
| --- | --- | --- | --- |
| `node --version` / `npm --version` | Identidade | 0 | v26.13.0 / 11.20.0 |
| verificação manifesto (34 hashes + agregado, script Node efêmero) | Confirmar candidato R10 antes de gates | — | 34/34 iguais, agregado igual |
| grep recursivo `native-setter-failure` em todo o repo (sem exclusão de `docs/`) | Item 1 do mandato adversarial | — | zero em código executável; 3 ocorrências históricas em docs, nenhuma lida por teste |
| `npm run lint` | Código novo (admissão) | 0 | CLEAN/native0 |
| `npm run typecheck` | Admissão source | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | Guards/recipes | 0 | 29/29 pass |
| `npm test` | Unit lane completa | 0 | **2224/2224 pass, 0 fail — F024-R9-01 resolvido** |
| `npm run build` | Artefatos fresh | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` | Revalidar F024-R8-01/R9-01 e os 4 witnesses F02 neste candidato exato | 0 | **`failed:false`**, 4/4 witnesses corretos |
| `npm run test:consumer` (1ª tentativa, `export` sobre shell herdado) | Alcançável pela 1ª vez | 1 | `INSTALLED_WRAPPER_FAILED` — segredos de sessão herdados (instrumentação própria) |
| diagnóstico `prepareInstalledEnvironment()` isolado | Localizar causa da 1ª falha | — | `INSTALLED_WRAPPER_REJECTED`, chave `AI_MEMORY_AUTH_TOKEN` |
| `npm run test:consumer` (2ª tentativa, `env -i` limpo, npmrc redirecionado) | Corrigir ambiente, retestar | 1 | `R014_ENTRY_REJECTED` — **F024-R10-01, novo** |
| diagnóstico `assertInstalledEntryEnvironment()` isolado via módulo compilado | Descartar hipótese de env-guard do entry | — | passa limpo; causa está em outra camada |
| `npm pack --dry-run` | Sanity check do artefato fora do sandbox estrito | 0 | tarball OK, 97 arquivos, 95.2kB |
| `npm run test:example` | Completude do diagnóstico | 1 | `INSTALLED_WRAPPER_FAILED` — dependência de artefato de consumer não satisfeita |
| `docker ps -a` / `docker network ls` (filtros por ID + varredura ampla) | Verificação independente de cleanup | 0 | ambos vazios — sem resíduo (apenas `external-consumer-dev-postgres-1` pré-existente, intocado) |

## Cleanup na mesma execução

`source real`: 24 resources retornados e fechados, todos com os cinco
campos de stats zerados. `cleanup` reportado pelo próprio fixture-runner:
`containerAbsent:true, networkAbsent:true` para o container
`331268e9a403042f364ca5e64a69d3bf89b1e1cc9effc35d6654b2517b8a29a3` e a
network `a83ef5a17fa2290aac1a86c9a62a38c6bb4f46888aea36811ff285895eb77d2c`
desta rodada.

Verificação **independente** desta QA: `docker ps -a --filter
"name=331268e9a403042f364ca5e64a69d3bf89b1e1cc9effc35d6654b2517b8a29a3"` e
`docker network ls --filter
"id=a83ef5a17fa2290aac1a86c9a62a38c6bb4f46888aea36811ff285895eb77d2c"`
retornaram vazios; varredura ampla também vazia (único container
pré-existente observado no host, `external-consumer-dev-postgres-1`, não pertence a
esta QA e não foi tocado). As tentativas de consumer/example (ambas
falhadas) não criaram nenhum diretório `014-run-*`/`014-control-*`
residual — confirmado por varredura em `$TMPDIR` após cada tentativa
(rollback próprio do wrapper em falha pré-`entryLaunched`, e nenhum
arquivo retido de `recordRetainedLaunch` encontrado em
`.checked-lease/` nem em `retained/`). `npm pack --dry-run` não deixou
`.tgz` residual (confirmado).

Sem resíduos físicos observados desta execução. Recursos criados por esta
QA além do relatório: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r10/` (este relatório + logs
brutos + scripts de verificação/diagnóstico), e diretórios `HOME`/`TMPDIR`/
cache npm efêmeros fora do repositório, que não fazem parte do produto nem
precisam de cleanup no repositório.

Memória consultada: **sim** — contexto do coordenador (delivery024, R1-R9,
findings F024-R1-01 a F024-R9-01, remediação F024-R9-01, manifest
candidato R10) e achado histórico `QA10-RUNNER-01` (docs/qa/017) lidos
integralmente nesta sessão a partir dos documentos do próprio repositório;
sem handoff antigo de outra frente consumido (sessão QA nova). Nenhuma
consulta externa nova necessária: toda a causa raiz de F024-R9-01 (resolvida)
e o isolamento parcial de F024-R10-01 foram confirmados por leitura cruzada
de arquivos do próprio repositório e por reprodução isolada das funções
exportadas do módulo compilado.

**STOP:** F024-R9-01 confirmado RESOLVIDO com rigor completo + F024-R10-01
novo (consumer/example, alcançado pela primeira vez, falha real não
totalmente isolada sem violar o mandato READONLY) + cleanup físico
confirmado (self-report do fixture e verificação Docker independente desta
QA). Sem subagentes/fixer, alteração de source/tests/story/ledger/deps/
históricos, commits/push/merge/PR/autoaprovação. Apenas relatório/
evidências R10 e outputs normais dos runners. Veredito técnico
independente: **FAIL** (não é a primeira aprovação real da história da
story024/X02-04 — chegou mais perto que nunca, mas um gate novo e
nunca antes alcançado reprovou). Decisão de encerramento/status da story
permanece exclusiva do coordenador/usuário.
