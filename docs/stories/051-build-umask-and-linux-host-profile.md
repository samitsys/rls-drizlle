# Story051 — Build independente do umask e perfil de host Linux para a suíte

## Status, objetivo e autoridade

**Draft → Ready → InProgress → Review → Done (19/11/2026), QA independente PASS.**

Pedido direto do usuário, em três etapas na mesma sessão:

1. "investigue Erro atual, que impede o dev [...] Isso precisa ser resolvido no rls-drizzle";
2. "pode seguir com as duas mudanças e o teste" (umask + rótulo da sonda negativa + teste de regressão);
3. "corrija os testes" (falhas do `npm test`/`test:tooling` neste host Linux), com a
   decisão explícita "Sucessor explícito" para o hash do parent 014 (ver AC5).

Nada commitado. Código de produto (`src/`) não foi alterado.

## Problema

### P1 — Build do consumidor quebrava com `umask 002`

O consumidor externo (`rls:dev`) copia a lib para um snapshot e roda
`node scripts/compile-checked.mjs build`. Com `umask 002` no processo chamador, o `tsc`
grava os artefatos como `0o666 & ~umask = 664`, e `finalizeBuildBin`
(`compile-checked.mjs`) só admite bin inicial `644`/`755`:
`Error: Unsafe initial bin owner/mode/size`. Reproduzido idêntico (umask 002 → exit 1;
umask 022 → exit 0) em snapshot montado com a mesma regra de `capture()` do consumidor.

### P2 — Saída esperada da sonda negativa parecia falha

`negativeChecks` compila `tests/executor-contract.types.ts` com as diretivas removidas
e reparadas e imprime a saída nativa do `tsc` (TS2339/TS2578 "Unused '@ts-expect-error'"
etc.) sem rótulo. As mesmas 32 linhas aparecem no build verde; o dev as interpretou como
"mudança de tipos do Drizzle". Não houve mudança de tipos.

### P3 — Suíte presa a um host macOS específico

Nove arquivos fixavam `/private/var/folders/s7/.../T/opencode` (temp) e
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; o launcher só admitia
`process.platform === 'darwin'` e o entry instalado exigia `__CF_USER_TEXT_ENCODING`
(injetado só pelo macOS). Em Linux: `npm test` 16 falhas, `test:tooling` 18 falhas
(ENOENT em `mkdtemp`, "only admits the observed Darwin profile", "Unsafe patch parent"
por `/tmp` com sticky bit).

### P4 — Cadeia de hash 014 quebrada pelo commit 01964e3 (pré-existente, mascarada)

O commit `01964e3` ("docs: anonymize external consumer evidence") alterou duas strings
de metadados de `docs/implementation/evidence/014-pg-owned-consumer-templates.json`
(`taskScope` e o nome de uma chave booleana). O hash antigo `fe84b369…` continuava
fixado em `tests/support/installed-consumer.ts` (copiador de templates) e em
`T014-TPL01`. Isso derrubava `T014-TPL01` e `PJ04-PACK` (escondidos pelo ENOENT de P3)
e impede o `copyConsumerTemplate` de qualquer plataforma.

## Critérios de aceite

- **AC1 (P1):** `compile-checked.mjs` fixa `process.umask(0o022)` antes de `prepare()`;
  build sob umask 002 sai 0, bin final `0755`, demais artefatos `0644`. O guard
  `Unsafe initial bin owner/mode/size` permanece inalterado.
- **AC2 (P2):** cada modo da sonda (`removed`, `repaired`) é delimitado por
  `NEGATIVE PROBE (<mode>): expected diagnostics follow, not a failure; ...` e
  `NEGATIVE PROBE (<mode>): end`. Falha real da sonda continua lançando
  `Negative <mode>: unexpected diagnostics`.
- **AC3 (P1/P2):** teste de regressão `caller umask regression` em
  `checked-tooling.test.mjs`, comprovadamente vermelho antes da correção
  (`Unsafe initial bin owner/mode/size`) e verde depois.
- **AC4 (P3):** fonte única `tests/support/host-profile.ts` para raiz temporária
  privada, Node/npm fixados, `PATH` fechado e cerca de text-encoding:
  - valores Darwin idênticos aos anteriores (raiz `opencode` literal; Node
    `<home passwd>/.nvm/versions/node/v26.13.0/bin/node`, igual ao literal anterior
    para a conta original);
  - Linux: raiz `<home passwd>/.cache/rls-drizzle-tenancy-tmp` (0700, do uid, sem
    sticky/setid/escrita de grupo/outros, sem `node_modules` em ancestrais);
  - derivação por `os.userInfo().homedir` (passwd), nunca `HOME`/`TMPDIR`/`execPath`;
  - entry instalado em Linux exige `__CF_USER_TEXT_ENCODING` **ausente**; qualquer
    valor presente (inclusive o exato do Darwin) é rejeitado; Darwin mantém a regra exata;
  - plataformas fora de darwin/linux falham fechado (`HOST_PROFILE_UNSUPPORTED_PLATFORM`).
  Nenhum guard afrouxado, nenhum teste pulado.
- **AC5 (P4), decisão do usuário "Sucessor explícito":** o arquivo em disco é fixado no
  hash anonimizado `680c7ed447862919fd549c6f5f0b47d88e08f5a2aa67ec7258ef4b196965936c`
  (`TEMPLATE_PARENT_SHA256`); o amendment inalterado continua exigindo
  `parentSha256 === fe84b369…` (`TEMPLATE_PARENT_ORIGINAL_SHA256`). Arquivos de
  evidência de amendments e docs históricos não foram reescritos.
- **AC6:** gates `lint`, `typecheck`, `npm test` e `test:tooling` verdes neste host;
  cleanup verificado (raiz temporária vazia, sem lease/staging residual).

## Fora de escopo (não alterado, não validado)

- Harnesses Docker com `check(process.platform === 'darwin', 'UNSUPPORTED_LOCAL_DAEMON')`
  (`postgres-`, `redis-`, `kafka-`, `nats-harness.ts`): não estavam entre as falhas.
- Execução de `runner-signals.test.mjs` (exige hashes do coordenador) e do fluxo
  `test:consumer`/G5 (`createLaunch`) — editados para usar o perfil, **não executados**.
- Execução em Darwin: nenhuma. Mudanças comportamentais lá: `fixture()` do
  `checked-tooling` passa de `realpath(tmpdir())` para a raiz `opencode`, e a raiz agora
  precisa estar sem escrita de grupo/outros.
- Declaração de suporte Linux: não; apenas execução neste host.
- Lock órfão em `askawai-ia/apps/api/node_modules/.rls-drizzle-dev.lock` (repo externo).

## Limitação conhecida

O Node recusa type stripping sob `node_modules`
(`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, verificado). Os `.mjs` que importam
`host-profile.ts` não podem ser executados de dentro do snapshot do consumidor
(que fica em `apps/api/node_modules/...`). Hoje o consumidor só roda `compile-checked.mjs
build` + `verifyReceipt`, que não importam o perfil (grep nos três scripts
`rls-drizzle-{dev,update,local}.mjs` sem ocorrência).

## File List

| Arquivo | Mudança |
| --- | --- |
| `packages/tenancy/scripts/compile-checked.mjs` | `process.umask(0o022)`; rótulos `NEGATIVE PROBE` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | teste `caller umask regression`; `fixture()`/async-lease usam a raiz privada |
| `packages/tenancy/tests/support/host-profile.ts` | **novo** — fonte única do perfil de host |
| `packages/tenancy/tests/host-profile.test.ts` | **novo** — 4 testes do perfil |
| `packages/tenancy/scripts/run-consumer.mjs` | `TMP`/`NODE`/`CHILD_PATH` do perfil; `ensurePrivateTemporaryRoot()` em `createLaunch` |
| `packages/tenancy/scripts/installed-launcher.test.mjs` | perfil; Darwin/Linux; contraprovas Linux da cerca `__CF` |
| `packages/tenancy/scripts/drizzle-rc5-types-patch.test.mjs` | raiz privada |
| `packages/tenancy/scripts/drizzle-rc5-postgres-js-types-patch.test.mjs` | raiz privada |
| `packages/tenancy/scripts/temporal-1.25.0-types-patch.test.mjs` | raiz privada |
| `packages/tenancy/scripts/runner-signals.test.mjs` | raiz privada (não executado) |
| `packages/tenancy/tests/installed-consumer.integration.ts` | guard do entry usa o perfil; re-exporta `isInstalledDarwinTextEncoding`/`isInstalledHostTextProfile` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `PINNED_NODE/NPM` do perfil; sucessor explícito do parent 014 |
| `packages/tenancy/tests/package-content.test.ts` | perfil; chaves do filho por plataforma (B01); pin sucessor + checagem do `parentSha256` original (TPL01) |
| `docs/stories/051-build-umask-and-linux-host-profile.md` | esta story |

Não pertencem a esta story: `README.md` e `package-lock.json` (já modificados antes).

## Checklist

- [x] P1 reproduzido antes da correção (snapshot umask 002 → exit 1) e verde depois (exit 0, `755`/`644`)
- [x] AC3 vermelho antes / verde depois
- [x] P2 confirmado como ruído (mesmas 32 linhas no build verde)
- [x] Nenhum literal `/Users/satanare` ou `/private/var/folders` fora de `host-profile.ts`
- [x] Outros arquivos anonimizados em `01964e3` sem hash antigo fixado no código (só o parent 014)
- [x] Gates verdes (abaixo); cleanup verificado
- [x] QA independente (PASS, `docs/qa/gates/051-build-umask-and-linux-host-profile.yml`)

## Evidências (autor) — Node v26.13.0, npm 11.20.0, Linux 7.0.0-43-generic, umask da sessão 022

| Gate | Resultado |
| --- | --- |
| `npm run lint` | exit 0 |
| `npm run typecheck` | exit 0, `TYPECHECK: CLEAN; nativeExit=0; accepted=0; unexpected=0; admission=CLEAN` |
| `npm test` | exit 0, `tests 2336 / pass 2336 / fail 0` (antes: 16 falhas) |
| `npm run test:tooling` (sem `TMPDIR` especial) | exit 0, `tests 38 / pass 38 / fail 0` (antes: 18 falhas) |
| Snapshot do consumidor, umask 002 | exit 0, `dist/cli/main.js` 755, `dist/index.js` 644, rótulos presentes |

Pós-execução: `~/.cache/rls-drizzle-tenancy-tmp` existe e está vazio (por desenho);
sem `.checked-lease`/`.checked-staging-*` em `packages/tenancy`.

## QA Results

**Revisora:** Quinn (QA independente, não autora). **Data:** 19/11/2026.
**Revisão:** `pre-commit: 01964e3895d2dda6a58d2cf713fb71afb194cfd2+working-tree`.
**Gate:** **PASS** — ver `docs/qa/gates/051-build-umask-and-linux-host-profile.yml`.

| AC | Evidência independente | Resultado |
| --- | --- | --- |
| AC1 | `git diff compile-checked.mjs`: só adições (0 linhas removidas); guard `Unsafe initial bin owner/mode/size` (l. 296) intacto; `process.umask(0o022)` (l. 493) antes de `prepare()` (l. 494); `prepare()` só é chamado pelo bloco CLI | PASS |
| AC2 | Rótulos `NEGATIVE PROBE (${mode}): ...`/`end` em volta de `printRecord`; `requireThat(... 'Negative ${mode}: unexpected diagnostics')` e oráculos por caso inalterados | PASS |
| AC3 | Prova adversarial: removida só a linha do umask (sha `7382600…` → `0927961…`), teste `caller umask regression` → exit 1, `Error: Unsafe initial bin owner/mode/size`, 0/1; restaurado (sha `7382600…` idêntico) → exit 0, 1/1 | PASS |
| AC4 | `grep -rn` de `/Users/satanare` e `/private/var/folders` em `scripts,tests,src,compat`: só `host-profile.ts` e a asserção Darwin de `host-profile.test.ts`; Darwin = literais antigos (raiz `opencode`, Node via `os.userInfo().homedir`); chaves B01 Darwin ordenadas = string antiga (`node -e` → `true`); pin Node independente de `execPath`/`HOME` (teste sobrescreve `HOME`); cerca Linux `__CF` = `value === undefined`, contraprovas `nativeEncoding`/`''`/`'C'` rejeitadas no unitário e no entry real; plataformas fora de darwin/linux lançam `HOST_PROFILE_UNSUPPORTED_PLATFORM`; nenhum `skip` | PASS (ressalva F051-QA-01) |
| AC5 | sha256 atual do 014 = `680c7ed4…` = `TEMPLATE_PARENT_SHA256`; `git show 01964e3^:` = `fe84b369…` = `TEMPLATE_PARENT_ORIGINAL_SHA256`; `reconcileTemplateInventory` exige o original no amendment; copiador exige o sucessor nos bytes; diff de `01964e3` no arquivo muda só `taskScope` e o nome de uma chave booleana, `candidates` iguais (comparação JSON); nenhum `docs/` rastreado alterado; nenhum outro hash antigo de arquivo tocado por `01964e3` fixado no código | PASS |
| AC6 | Gates reexecutados uma vez (umask 022, sem `TMPDIR`): lint exit 0; typecheck exit 0 `CLEAN; nativeExit=0`; `npm test` exit 0 2336/2336; `test:tooling` exit 0 38/38 (inclui host profile, B01, TPL01, PJ04-PACK, launcher, umask regression) | PASS |

**Findings (nenhum bloqueante):**

- **F051-QA-01 (low, novo):** `tests/support/host-profile.ts:58-59` — `ensurePrivateTemporaryRoot()` checa `(mode & 0o7022) === 0`, aceitando raiz pré-existente `0755`, e não verifica `node_modules` em ancestrais; o AC4 descreve "0700" e "sem `node_modules` em ancestrais". Sem exposição observada neste host (`~` 750, `~/.cache` 700, raiz 700; criação com 0700) e os guards de patch/lease/consumidor mantêm suas próprias checagens de ancestrais. Divergência entre prosa e implementação; sugerido alinhar o texto ou endurecer para `(mode & 0o077) === 0`.
- **F051-QA-02 (low, informativo):** `scripts/compile-checked.mjs:493` — `umask(0o022)` também afrouxa umask mais restritivo do chamador (ex.: 077 → artefatos 644). Antes, umask 077 já falhava no guard; artefatos de `dist` são conteúdo público do pacote. Sem impacto de segurança.
- **F051-QA-03 (low, cosmético):** o rótulo "not a failure" é impresso antes da validação; numa falha real da sonda ele precede o `Error: Negative <mode>: unexpected diagnostics`. O erro continua lançado e com exit não zero.

**Fora de escopo, sem reauditoria:** execução em Darwin, `runner-signals.test.mjs`, `test:consumer`/G5 e harnesses Docker (como declarado). A limitação de type stripping sob `node_modules` foi confirmada como não afetando o consumidor atual: `compile-checked.mjs`/`type-diagnostics.mjs` não importam `host-profile.ts`, e os scripts `rls-drizzle-{dev,update}.mjs` do consumidor só executam `compile-checked.mjs build` + `verifyReceipt`.

**Cleanup:** `~/.cache/rls-drizzle-tenancy-tmp` vazio; nenhum `.checked-lease`/`.checked-staging-*` em `packages/tenancy`; `git diff -- packages` sha256 `4291cd6b…` idêntico ao início da revisão; `compile-checked.mjs` restaurado byte a byte (`7382600…`). Logs brutos em `/tmp/claude-1002/-home-marllon-dev-rls-drizzle/3e159344-7a52-4103-b772-9ed398e271a3/scratchpad/qa051/`.
