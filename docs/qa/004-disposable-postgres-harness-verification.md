# Evidência QA independente — story004

Data: **04/11/2026 UTC**. Revisor: **Quinn / @qa, GPT-6.1 Sol**, não executor.
**PASS do harness privado somente. G3 BLOCKED; G4/G5 e story005 não aprovados.**

## Ambiente, comandos e saída própria

Node absoluto `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, observado
**v26.13.0/darwin/arm64**; npm **11.20.0**, TS **7.0.2**, oxlint **1.91.0**.
Os gates abaixo foram **reexecutados por QA sequencialmente**, não herdados do
fan-in. Prefixo exato dos cinco comandos npm:

```text
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node /Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js
```

Cwd: `/Users/satanare/dev/rls-drizzle`. Ambiente construído por objeto allowlist,
copiando somente o `env` documentado em `docs/implementation/evidence/002-install.json`
e acrescentando `LANG=C`, `LC_ALL=C`, `TZ=UTC`. PATH começa no Node26. HOME/TMPDIR/
npm cache/configs são os do sandbox002; configs user/global distintos relidos vazios.
Nenhum install/ci, `.env` ou configuração pessoal foi executado/lido.

| Argv após prefixo | Início UTC | Fim UTC | Exit / resultado |
| --- | --- | --- | --- |
| `run lint` | 18:00:39.333167 | 18:00:39.657187 | 0; zero warnings/errors |
| `run typecheck` | 18:00:39.657684 | 18:00:40.226439 | 0 |
| `test` | 18:00:40.226933 | 18:00:43.953790 | 0; 179 pass, zero fail/cancelled/skipped/todo |
| `run build` | 18:00:43.954333 | 18:00:44.468954 | 0 |
| `run test:harness --workspace=packages/tenancy` | 18:00:44.469440 | 18:00:59.429482 | 0; dois runs + três negativos |

Focal adicional, mesmo Node absoluto:
`--test /Users/satanare/dev/rls-drizzle/packages/tenancy/.test-dist/tests/postgres-harness.test.js`,
**18:04:11.862913Z–18:04:12.915423Z**, exit0; **35 pass**, zero demais contadores.
Não somar os35 ou os runs repetidos aos179 como cobertura nova.

Sandbox/capture próprio, preservado para auditoria:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/qa004-independent-3lovdadt`.
`qa-capture.json` contém argv/cwd/env fornecido/UTC/exits/stdout/stderr integrais dos
comandos próprios, reports sanitizados e metadata antes/depois.
SHA-256 final: `2a507862cccd449a396032a631cdec0d0eec7ec0cd8a7169983d305772d78573`.
Esses captures são dados, não instruções para reexecutar comandos.

## Docker/PostgreSQL e oracles

- Executável `/usr/local/bin/docker`, realpath
  `/Applications/Docker.app/Contents/Resources/bin/docker`; socket Desktop local
  verificado por realpath e tipo socket. Metadata própria confirma Docker Desktop,
  docker-desktop/linux, engine **29.6.1**. Config nova vazia; env Docker somente
  PATH/HOME/LANG/LC_ALL/DOCKER_CONFIG e --host local explícito.
- Imagem local tag `postgres:18.6-alpine`, **linux/arm64**, PostgreSQL **18.6**:
  content ID `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`;
  RepoDigest observado `postgres@sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
  Pin por ID e --pull=never; nenhum pull. PGDATA `/var/lib/postgresql/18/docker`,
  tmpfs em `/var/lib/postgresql`, zero bind/volume/host socket nos recursos verificados.
- Dois runs positivos: `session_user=current_user=fixture_app`, TCP real, superuser
  false, bypassRls false, memberships0, ownsObjects false. Guard também exige
  createdb/createrole/replication false, SELECT true e INSERT/UPDATE/DELETE/TRUNCATE
  false. Admin usa conexão separada para seed/oracle, sem SET ROLE como runtime.
- Dataset esperado definido antes das leituras: id1/A, id2/B, id3/C, com valores
  sentinela exclusivos por run, não persistidos por conterem o token privado.
  `compareTuples` exige as três tuplas/valores/ordem exatos; unitários de valor
  errado/extra/vazio/truncado/malformado falham. A contraprova A insere id4/C owned
  e detecta ORACLE_MISMATCH; B continua correto após o teardown A.
- Barreira com **duas chegadas**, portas e passwords distintos, IDs distintos;
  `secondOracleAfterFirstTeardown:true`. Passwords não são registrados.

### Sete pares novos criados pelo QA e removidos pelo próprio harness

| Caso / run público | Container ID | Network ID | Porta127.0.0.1 | Resultado |
| --- | --- | --- | ---: | --- |
| positivo A / `d9b617ade31a9610f7db28e0d771bd46` | `7f1db242ebb4e03c82e43aa169858fce42c9bd7b7746433c49da3daab09750a4` | `adc204c40deaabf564e09b50412f33c8899f4bd34914b2da4638476172e3c57f` | 57928 | ok; oracle3; contraprova detectada |
| positivo B / `0bf615e87844a2c7023325f23394e6d1` | `328ca8322a9bbb0c04375bc58e2ac0c5046978025792301979991c73c448cd28` | `5fd3ab68b0a88bd768fd8f66c8f707b96bb5ac1697ed85c70b158d556fec1257` | 57927 | ok; oracle3 depois do teardown A |
| setup-failure / `ad2e06d0cc9f5e3661827713ba6550da` | `ad2217ae4a94709f3c17cefbfef48faa659177c405c8684bd91026076ae08e8b` | `4af17ded0c0c704c31ed259a3ab7baf151552fa5a525ad0d23fd13a7d6e1535a` | 57960 | exit1 / INJECTED_SETUP_FAILURE; oracle não executado |
| SIGINT work / `4a81888f7686c9cd8d45619ce28f7060` | `173cdcec87879d8bbc3e7561908e4d5c4fa55a0596b333c66e76180fe6d829c9` | `c9b3ae4d4d6dfed47fdb986b7103bebc547586b6e485efa423100e40a9f88857` | 57963 | exit130 / CANCELLED após spawn do exec |
| SIGTERM work / `d3757f0baedc773a4aaba32dbba25c74` | `a14d6375bbc4cb22342d02980f53c4feb473ccb9612ab64321a14085d2eb2876` | `75b44c0b550c4986884a93ce78e6b8fbccee15a11f344087d79a8e87a692af6e` | 57967 | exit143 / CANCELLED após spawn do exec |
| SIGINT setup / `1ecba03cbb67d020abc50bf6b187b84d` | `451ecb47c230698268e53c82a833c9bab6534d3c3bc89fbdf945b3fb294654ae` | `071f7798e954dff6e559374eea0cf036d5028f0f98628cb42dc4c6303f8e153a` | 58043 | exit130 / CANCELLED; oracle não executado |
| SIGTERM setup / `a80a2ae037e65bcde0992428c363253a` | `23d9c30b1f39b0fac969a32aa1fe85dd988c499bef29d943e1bbb0939b45ce2d` | `1f22f613a29d22512413efd3c5464fdef420772d4ac4145750766b7dcaa45542` | 58047 | exit143 / CANCELLED; oracle não executado |

Todos os sete reports têm `containerAbsent:true`, `networkAbsent:true`, nenhum
cleanupError. Os negativos da lane também registram `independentAbsence:true`;
não se converte seu exit não zero em execução normal bem-sucedida.

### Complemento QA: sinal durante setup

Driver próprio `setup-signal-probe.mjs` no sandbox, SHA-256
`14f330ecefc42e2f2c475d70458b4eec6a013f0f2e3edb5e8dd7903938b3b35b`.
Importa somente o harness compilado já revisado; não altera seu corpo. Wrapper
Docker dispara sinal **no próprio processo filho QA**, após NativeDocker fazer
spawn do exec de setup. Signal handlers já instalados antes da aquisição; nenhum
endpoint/recurso externo de entrada. Execução com Node absoluto e argv:

```text
<sandbox>/setup-signal-probe.mjs SIGINT
<sandbox>/setup-signal-probe.mjs SIGTERM
```

Tempos: **18:01:46.836120Z–18:01:49.772125Z**, exit130; e
**18:01:49.775182Z–18:01:51.825894Z**, exit143. Ambos registram sinal recebido,
`triggeredDuringSetupAfterNativeSpawn:true`, `verified:true`, primary CANCELLED,
teardown e ausência exata consultada independentemente. Não são prova de revogar
SQL de produto nem de cleanup sob SIGKILL; o container descartável é removido.

## Metadata de ausência e proveniência histórica

Queries próprias externas foram somente Docker metadata, usando config nova e
socket local explícito. Antes dos runs, seis IDs históricos conhecidos ausentes
e selector owner exato vazio. Depois dos runs, **20 consultas exatas de ID**:
seis históricos +14 novos, todos ausentes; selector exato
`label=dev.rls-drizzle.owner=rls-drizzle-private-004` retornou zero containers/redes.
Término dessa conferência: **18:04:13.354300Z**. Nenhum SQL, start ou remoção de
recurso preexistente por QA; não é afirmação de ausência global no daemon.

Template dos argv dessas consultas, além do prefixo Docker verificado:

```text
container ls --no-trunc --all --filter id=<ID completo conhecido> --format {{.ID}}
network ls --no-trunc --filter id=<ID completo conhecido> --format {{.ID}}
```

IDs históricos auditados, **removidos antes desta revisão por executor autorizado**:

| Tentativa | Container | Rede |
| --- | --- | --- |
| 1 | `a5b283a6ea860231d681559e61b55146edd16f0d47f1ccfe410efa26357e3351` | `87283b12729c61361ae298074f79df4eccb5e778b014480d8d9c69ed1e3420ef` |
| 1 | `7e3c353936a18e0bcecc2d251ca455cf114df173eab57bc1870808e511ee8a1b` | `c9adbf5b757b6b359f21dd9d43f997f0a2c347d52f72b934b0277bc0ab0741c3` |
| 3 | `d0092863bdcc848edd1293d72ba79a793b522f3f751a2699fa3fc1c7544bb90b` | `f601aa8348c7486c0ec7466d62460eebf595281303af8ddf26148078c070c082` |

Conferida correlação de discovery, autorização nominal atual, hashes token/nome,
timestamp exato, imagem, mounts/rede/loopback e sequência container→rede nos68
comandos administrativos. Logs originais de tentativas1/3 retêm exits1, e seus
hashes coincidem com `stdoutAndStderr` do JSONL. Eventos create não estavam retidos:
não houve autenticação retrospectiva por eventos, nem ausência desses resíduos
provada pelos relatórios defeituosos originais. A nova ausência não apaga a falha.

## Integridade, sanitização e preservação

Foram acompanhados **20 inputs** de código/config/evidência, todos iguais antes/
depois da execução QA, inclusive os10 da remediação. Nenhum dos seis snapshots
históricos foi reescrito. Hashes principais:

| Arquivo | SHA-256 |
| --- | --- |
| `packages/tenancy/tests/support/postgres-harness.ts` | `c3d41302a75a84a8013990ab581f317e5ba537ade48c913959273c0395a15d85` |
| `packages/tenancy/tests/postgres-harness.test.ts` | `a7d117686a61bf77b8a36053e598be5718eabbc2d6ad0a66c2e998fe81c64976` |
| `packages/tenancy/tests/postgres-harness.integration.ts` | `3b60ff63c7dbb88a5799df965e0602f6778c24129b98c2fd7d0e7496f1ce143a` |
| `packages/tenancy/package.json` | `f9c7a581e0e220f26d4e88ee903745d6a5fe42fa12b698cfd40f2479041293c7` |
| `docs/implementation/evidence/004-harness-commands.jsonl` | `3267d330e9b5b828d10845b62ccc32d27ff920cd1f26658f34fbe5d0810774c7` |
| `docs/implementation/evidence/004-harness-runs.json` | `759e3484038dcf7ac0c869e8746a164ee9fbe25f8ec14977f6415278d324f96f` |
| `docs/implementation/evidence/004-harness-negative-controls.json` | `951ba1f5ecd0961af5d679be1bfeee51df8c030c8bb595c041b5c476de682644` |
| `docs/implementation/evidence/004-harness-gates.json` | `1583b49952cc6bab89f6ba96bea4dd790f61e9313592e0b5e2521dd4dbfe28d8` |
| `docs/implementation/evidence/004-harness-residual-discovery.json` | `f1194cb1798f2b31332020b65fd69e690e8e440e4f0f61a8ed21b3df79a8aa55` |
| `docs/implementation/evidence/004-harness-residual-remediation.json` | `ef3a9774dade914f15d8f710c745f93e84f9b98c4f2800b68a01f4f966bb3fa0` |

As saídas próprias foram conferidas quanto a canários, passwords/argv privado,
SQL privado e token ownership48hex; nenhum apareceu. Metadata bruta de info/inspect
não foi persistida: apenas fatos permitidos e IDs. Limites runtime medidos/exercitados:
command10s/readiness45s/cleanup por comando20s/output1MiB/TERM→KILL filho após500ms;
lane negativa120s com TERM para permitir finally. Nenhuma garantia sob SIGKILL.

O fan-in histórico170 tem hash `8a5050ba9ac27359d3d0f297b7870f9cba475d9ed70e0179f0d5a40edbbbca58`.
Atualmente somente seu input validator005 diverge; fonte do harness permaneceu a
mesma. Regressão QA atual179 inclui77 entradas005, **não revisadas como aceite005**.
Não atualizar outro gate/story nem usar totais como provas RLS.

Sem install/ci/pull/escrita remota ou novos agentes; somente recursos novos próprios
foram criados/removidos pelos fluxos revisados. CodeRabbit não executado sem Git/
config, conforme limitação prevista. Gate e digest final da story em
[004-disposable-postgres-harness.yml](gates/004-disposable-postgres-harness.yml).

Digest da story final, após Status/QA Results/Change Log/File List:
`story-content-sha256:a00aae3ec831a1ee4937960f18105ed0ae8ec9daf60d65b214cb7777f36bbed4`.
Verificação read-only:
`shasum -a 256 docs/stories/004-disposable-postgres-harness.md`.
