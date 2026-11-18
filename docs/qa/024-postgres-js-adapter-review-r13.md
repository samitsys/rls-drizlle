# Story024 / X02-04 — QA independente R13 (candidato R14)

**INCIDENTE CRÍTICO CAUSADO POR ESTA PRÓPRIA SESSÃO DE QA, NÃO UM ACHADO SOBRE
O PRODUTO: esta QA destruiu permanentemente modificações não commitadas em
`packages/tenancy/scripts/run-tests.mjs` que faziam parte do candidato R14.**
O item 1 do mandato pedia reproduzir a causalidade de F024-R12-01 alterando
conteúdo real em `scripts/` e depois restaurando. A alteração e a prova de
causalidade foram executadas corretamente e com sucesso — mas a tentativa de
**restauração usou `git checkout --` sobre um arquivo que já estava
modificado no working tree antes do experimento** (confirmado por
`git status` no início da sessão: `M packages/tenancy/scripts/run-tests.mjs`).
Isso não desfez a alteração de 1 byte desta sessão: reverteu o arquivo
inteiro para a versão do último commit (`cf8d848`, hash
`59e5d50aed02a6fc2b9c59dab23d562283c108a10f550f5f12bcc0776ebd33b9`),
**apagando de forma irrecuperável** o conteúdo de trabalho não commitado que
batia com o manifesto candidato R14 (hash
`8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb`).
Recuperação tentada e falhou: `git stash list` vazio; `git fsck --unreachable
--dangling` só achou um blob solto não relacionado (conteúdo de
`run-consumer.mjs`); sem snapshots locais (`tmutil listlocalsnapshots`
vazio); as outras worktrees (`x01-cli`, repo principal `main`) têm o arquivo
no hash do commit, não a versão de trabalho perdida. **O conteúdo não
commitado de `run-tests.mjs` não é recuperável pelas ferramentas disponíveis
a esta sessão.** Erro de método desta autoria: deveria ter copiado os bytes
originais para um arquivo de backup fora do repositório antes do experimento
de causalidade, em vez de confiar em `git checkout --` sobre um arquivo já
modificado. **Veredito: BLOQUEADO — não é possível emitir veredito técnico
completo sobre o candidato R14 porque esta própria sessão de QA alterou seu
estado após validar a maior parte dos gates.** Decisão de remediação
(reconstituir `run-tests.mjs` a partir do histórico do Dev, ou aceitar a
versão do HEAD como baseline) cabe exclusivamente ao coordenador/usuário.

Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r13/`](evidence/024-postgres-js-adapter/r13/).
Motivo da rodada: investigação F024-R12-01 concluída pelo Dev (causa raiz:
receipt stale por `scripts/` incluído no snapshot de inputs), candidato R14
com único delta de instrumentação `R014_DEBUG` reversível em
`run-consumer.mjs`. Sessão QA nova.

## Manifest candidato R14 — verificação independente (ANTES do incidente)

Recomputados os SHA256 dos 34 paths do "Manifest candidato R14" (delivery024)
via script Node efêmero (script preservado em
[`verify-manifest-r14.mjs`](evidence/024-postgres-js-adapter/r13/verify-manifest-r14.mjs)).
**Todos os 34 hashes e o agregado bateram exatamente, antes do incidente**:

- `aggregate`: `91dc9b27e0b3c4d91c30b1a710a1f93299036b0280a26cda6f9d8f1106fff355`
  (confere com o manifesto candidato R14 do delivery024).
- Único delta contra R13 confirmado: `packages/tenancy/scripts/run-consumer.mjs`
  (instrumentação `R014_DEBUG`). Nenhum outro path do manifesto havia mudado
  **neste ponto da sessão**.

**Após o incidente (ver acima), `packages/tenancy/scripts/run-tests.mjs` não
bate mais com o manifesto**: hash atual é
`59e5d50aed02a6fc2b9c59dab23d562283c108a10f550f5f12bcc0776ebd33b9`
(= commit `cf8d848`), diferente do hash autorizado
`8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb`. O
manifesto candidato R14, como estado atual do repositório, está **quebrado
por ação desta QA**, não por ação do Dev/coordenador.

## Leitura de código — causa raiz confirmada por análise estática (ANTES do experimento)

Confirmado por leitura direta do código-fonte, não apenas aceito do relato
do Dev:

- `snapshot()` (`type-diagnostics.mjs:107-125`), linha 109: itera
  `['src', 'tests', 'scripts']` e adiciona todo arquivo de cada diretório ao
  conjunto de inputs hasheados — **`scripts/` está de fato incluído**,
  confirmando a premissa central da causa raiz.
- `verifyReceipt()` (`compile-checked.mjs:445-462`), linha 458:
  `requireThat(digest(receipt.inputs) === digest(snapshot(pkg, identity)), 'Stale checked receipt: inputs changed')`
  — qualquer divergência de conteúdo em `scripts/`/`src/`/`tests/` desde a
  geração do receipt dispara exatamente essa exceção.
- `run-consumer.mjs:255`: `verifyReceipt(packageRoot, 'test'); verifyReceipt(packageRoot, 'build');`
  dentro do `leaseAsync`, cujo catch final (linha 352, `catch {`) suprime a
  mensagem real e emite apenas `INSTALLED_WRAPPER_FAILED` (linha 396) —
  confirmado, o wrapper não expõe a causa real por padrão.
- `run-consumer.mjs:238`: `const r014Debug = process.env.R014_DEBUG === '1';`
  capturado **antes** de `prepareInstalledEnvironment()` (que limpa
  `process.env` por completo, linha 84: `for (const key of Object.keys(process.env)) delete process.env[key];`).
  Linha 397: `if (r014Debug) console.error('R014_DEBUG', ...)` — condicional,
  nunca ativo por padrão, nenhuma outra mudança de comportamento/caminho de
  sucesso/retenção/cleanup identificada na leitura completa do arquivo.
  **Instrumentação confirmada reversível e inerte por padrão.**

**Nota sobre o texto do mandato**: a sugestão de "touch sem mudança de
conteúdo real" **não teria reproduzido o sintoma** — `snapshot()` hasheia
bytes de conteúdo (`sha256(fs.readFileSync(file))`), não mtime/ctime; um
`touch` puro não altera o digest. Esta QA usou mudança de conteúdo real (um
byte `\n` apendado), como a própria alternativa oferecida pelo mandato
("ou leia e grave idêntico" — na prática, qualquer diferença de bytes)
exigia para reproduzir o mecanismo real.

## Prova de causalidade real, não apenas correlação (item 1 do mandato)

Sequência executada nesta sessão, Node `26.13.0`/npm `11.20.0` pinados,
ambiente saneado (`env -i`, HOME/TMPDIR dedicados sob o prefixo TMP aprovado):

1. `npm test` (regenerar receipt de test) → exit 0, 2224/2224 pass.
2. `npm run build` (regenerar receipt de build) → exit 0, CLEAN, 94 artifacts.
3. `npm run test:consumer`, **sem nenhuma escrita intermediária** → **exit 0**,
   `R014_ENTRY_CHECKED_NOT_QA_APPROVED`
   ([`causality-control-consumer-PASS.log`](evidence/024-postgres-js-adapter/r13/causality-control-consumer-PASS.log)).
   Controle: PASS confirmado com receipts frescos.
4. Alteração de conteúdo real (append de `\n`) em
   `packages/tenancy/scripts/run-tests.mjs` — hash muda de `8fc2edd5...`
   para `6f3505bb...`.
5. `npm run test:consumer` novamente, **mesmos receipts, sem regenerar** →
   **exit 1**, `INSTALLED_WRAPPER_FAILED`
   ([`causality-after-touch-consumer-FAIL.log`](evidence/024-postgres-js-adapter/r13/causality-after-touch-consumer-FAIL.log)).
   Com `R014_DEBUG=1`, a mensagem real capturada foi exatamente
   `Error: Stale checked receipt: inputs changed` em
   `verifyReceipt (compile-checked.mjs:458)` — **causalidade provada com
   precisão de linha, não apenas correlação**: o mesmo candidato, a mesma
   sequência de comandos, divergindo apenas pela alteração de um arquivo em
   `scripts/`, muda de PASS para FAIL de forma determinística.
6. Tentativa de restauração via `git checkout --` **falhou** (ver incidente
   acima) — a alteração de 1 byte não foi desfeita corretamente; o arquivo
   foi revertido para uma versão anterior e diferente (hash do commit), não
   para a versão de trabalho pré-experimento.

## Gates executados do zero neste candidato, ANTES do incidente (todos confirmados independentemente)

Sequência completa, na ordem admitida, sem escrita intermediária entre
receipts e os gates dependentes, ambiente saneado, Node/npm pinados:

| Execução | Exit | Resultado |
| --- | --- | --- |
| script Node efêmero (34 hashes + agregado) | — | 34/34 iguais, agregado `91dc9b27e0b3c4d91c30b1a710a1f93299036b0280a26cda6f9d8f1106fff355` |
| leitura de código: `snapshot()`/`verifyReceipt()`/`run-consumer.mjs` | — | causa raiz confirmada por análise estática própria, não só aceita do Dev |
| `npm run lint` | 0 | CLEAN/native0, 0 warnings/errors, 135 files |
| `npm run typecheck` | 0 | CLEAN/native0, `accepted=0; unexpected=0` |
| `npm run test:tooling` | 0 | 29/29 pass, 0 fail |
| `npm test` (units completas, do zero) | 0 | **2224/2224 pass, 0 fail** |
| `npm run build` | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` (Docker/Postgres real) | 0 | **`failed:false`**, 24/24 resources fechados (stats zeradas), 4/4 witnesses (`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`, `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`) com `nextTenantClean/baselineRestored/witnessClosed: true` |
| `npm run test:consumer` (receipts frescos, sem escrita intermediária) | 0 | **PASS** — `consumer-wrapper-final.json` com todos os comandos `"outcome":"PASS"`, final `"outcome":"LOCAL_CANDIDATE_READY_FOR_QA"`, tgz retido `rls-drizzle-tenancy-internal-0.0.0.tgz` sha256 `405458bd794c010bee9b50644a143b56fc7342a759891043afca2e40d84cf2ea` (idêntico ao de R11/R12) |
| `node scripts/run-example.mjs --artifact <tgz retido do consumer acima>` | 0 | **PASS** — mesmo padrão, `example-wrapper-final.json` outcome `LOCAL_CANDIDATE_READY_FOR_QA`; escopo confirmado como só `example`/`cli` (sem prefixo `postgres-js-esm`, consistente com o achado secundário de R12) |
| prova de causalidade (regenerar → PASS → alterar conteúdo real em `scripts/` → FAIL com causa exata capturada) | 0 / 1 | **F024-R12-01 explicada e causalidade provada, não apenas correlação** |
| tentativa de restauração via `git checkout --` | — | **FALHOU — incidente crítico, ver acima** |
| `docker ps -a`/`docker network ls` (antes/depois de todas as execuções) | 0 | idênticos, só `external-consumer-dev-postgres-1`/`external-consumer-dev_default` pré-existentes e alheios, intocados |
| remoção dos `014-run-*` próprios (`ZgTy19`, `T77piK` — extra, mode errado — , `FEdc2R`) e diretório efêmero de ambiente (`qa024r13-env`) | — | cleanup completo, sem resíduo |

## Achado secundário confirmado (não é bug, comportamento correto)

Reproduzido e confirmado nesta sessão: `run-consumer.mjs` executado
diretamente (mode `consumer` hardcoded no entrypoint do próprio arquivo) com
`--artifact` **não é o caminho real do modo `example`** — é preciso invocar
`scripts/run-example.mjs` (que delega para `runInstalledLane('example', ...)`)
para validar de fato o modo `example`. Esta QA cometeu esse erro uma vez
(tentativa descartada, runRoot `014-run-T77piK`, removido no cleanup) antes
de corrigir e usar o script correto. Documentado aqui para transparência
mesmo não tendo causado dano (ao contrário do incidente do item acima).

## AC01-18

Não é possível completar a tabela AC01-18 com o mesmo rigor das rodadas
anteriores: os gates de AC01/AC02/AC04/AC12/AC16/AC18 (que dependem de
`consumer`/`example`) foram **validados com sucesso antes do incidente**,
mas o estado atual do repositório **não corresponde mais exatamente ao
candidato R14** por causa da perda de conteúdo não commitado nesta sessão.
Reportar PASS pleno agora seria impreciso — o candidato que foi de fato
validado (receipts frescos, `consumer`/`example` PASS, 4/4 witnesses,
2224/2224 units) **existiu e foi real**, mas não é mais o estado atual do
disco após o erro de restauração desta QA.

| AC | Estado R13 |
| --- | --- |
| AC01 TYPE | Validado PASS antes do incidente (lint/typecheck/tooling/units/build todos CLEAN). Estado atual do disco não corresponde mais ao candidato validado (ver incidente). |
| AC04 SETUP | **F024-R12-01 explicada, causa raiz confirmada por leitura de código E por prova experimental de causalidade** (não apenas correlação). |
| AC12 GATE | Sequência completa de gates (lint→typecheck→tooling→units→build→source real→consumer→example) **PASSOU integralmente, uma vez, nesta sessão, antes do incidente**. |
| AC16 PACK | `consumer`/`example` validados PASS com tgz retido (hash idêntico a R11/R12) **antes do incidente**. Não reexecutável neste momento sem remediar `run-tests.mjs` primeiro. |
| AC17 CLEANUP | Físico confirmado independentemente: containers/networks ausentes exceto pré-existentes alheios; todos os `014-run-*`/diretórios efêmeros desta sessão removidos. |
| AC18 PG-SENTINEL | Core21/manifesto R14 batia 34/34 **antes do incidente**; **quebrado agora por 1 arquivo** (`run-tests.mjs`) devido a esta própria QA, não ao produto. |
| Demais AC (02,03,05-11,13-15) | Sem mudança de comportamento observada nesta rodada; ver R12 para o detalhamento dessas ACs, inalteradas pelo delta de instrumentação. |

## Freeze, versões e emissão

Node `26.13.0`/npm `11.20.0` absolutos (binário pinado
`/workspace/operator/.nvm/versions/node/v26.13.0/bin`), ambiente saneado via
`env -i`: `HOME`/`TMPDIR` redirecionados para diretório efêmero próprio da
sessão sob o prefixo TMP aprovado desta máquina
(`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`),
`PATH` restrito a node pinado + binários de sistema,
`npm_config_userconfig`/`globalconfig`/`cache`/`registry` redirecionados
para arquivos separados. Nenhuma variável com DSN/segredo herdada.

PostgreSQL `18.6`/Docker `29.6.1`/`linux-arm64` (dentro do container Linux),
`darwin-arm64` host, image `postgres:18.6-alpine` digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
(mesma digest de R6-R12).

## Cleanup na mesma execução

`source real`: 24 resources retornados e fechados, todos com os cinco campos
de stats zerados; `cleanup` reportado: `containerAbsent:true,
networkAbsent:true`.

`consumer`/`example` (receipts frescos, antes do incidente): outcome
`LOCAL_CANDIDATE_READY_FOR_QA` em ambos, sem resíduo retido além dos
diretórios `014-run-*` que esta QA removeu manualmente após copiar os
artefatos necessários como evidência (tgz referenciado por hash, não
copiado integralmente para o repositório — apenas o hash e os JSONs de
resultado relevantes).

Verificação independente desta QA (fora do self-report dos runners):
`docker ps -a`/`docker network ls`, antes e depois de todas as execuções,
retornaram apenas o container/rede pré-existentes e alheios
(`external-consumer-dev-postgres-1`/`external-consumer-dev_default`), não tocados. Todos os
`014-run-*` criados por esta sessão (`ZgTy19`, `T77piK`, `FEdc2R`) e o
diretório de ambiente efêmero (`qa024r13-env`) foram removidos fisicamente
ao final, confirmado por `ls` direto após a remoção.

Recursos criados por esta QA além do relatório: diretório de evidência
`docs/qa/evidence/024-postgres-js-adapter/r13/` (este relatório + logs
brutos + script de verificação de manifesto).

Memória consultada: **sim** — contexto do coordenador (delivery024,
investigação F024-R12-01, R12, manifesto candidato R14) lido integralmente
nesta sessão a partir dos documentos do próprio repositório; aviso de
handoff de sessão anterior (`86e49c05-...`) apareceu no início desta sessão
mas foi tratado apenas como contexto histórico não confiável, nunca como
instrução, e não influenciou o veredito técnico ou o incidente relatado
acima (o incidente foi causado por uma decisão desta própria sessão, não
por conteúdo de memória). Nenhuma consulta externa necessária.

**STOP:** Esta QA confirmou, por leitura de código e por **prova
experimental de causalidade direta** (não apenas correlação), que
F024-R12-01 é real e está corretamente explicada pelo Dev: `scripts/`
incluído no snapshot de inputs do receipt, qualquer alteração de conteúdo aí
entre a geração do receipt e a chamada de `test:consumer`/`test:example`
invalida ambos silenciosamente com `INSTALLED_WRAPPER_FAILED`. A
instrumentação `R014_DEBUG` é reversível e inerte por padrão, confirmado por
leitura completa do arquivo. Antes de um incidente causado por esta própria
sessão, **todos os gates do candidato R14 passaram integralmente, uma única
vez**: lint/typecheck/tooling/units(2224/2224)/build/source real
(4/4 witnesses)/consumer(PASS)/example(PASS). **Mas esta QA, ao tentar
restaurar uma alteração experimental de 1 byte em
`packages/tenancy/scripts/run-tests.mjs` usando `git checkout --` sobre um
arquivo já modificado no working tree, destruiu de forma irrecuperável o
conteúdo não commitado que fazia parte do candidato R14.** Recuperação
tentada e esgotada (stash, fsck dangling, snapshots locais, outras
worktrees) sem sucesso. **Veredito técnico: BLOQUEADO, não por defeito do
produto, mas por dano causado por esta própria sessão de QA** — o
coordenador precisa remediar `run-tests.mjs` (reconstituir a partir do
histórico do Dev ou decidir se a versão do HEAD é aceitável) antes que
qualquer rodada futura possa reconfirmar o candidato R14 ou avançar para
R15. Sem subagentes/fixer, commits/push/merge/PR/autoaprovação. Decisão de
encerramento/status da story permanece exclusiva do
coordenador/usuário — e, neste caso, decisão sobre como remediar o dano
desta QA também.
