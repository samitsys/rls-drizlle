# QA018 — consumidor Askawai

## Veredito

**FAIL — não sincronizar o pacote018 no Askawai.** QA independente em
06/11/2026; classe A, validação moderada, sem implementação ou transição de story.
O bootstrap real com `NestFactory.create(AppModule, { instrument: ObserveInstrument })`
falha **com e sem o predicado de workaround**. A falha concreta está na combinação
do registry congelado018 com o proxy de métodos do Observe0.3.22; não é falha SQL,
de migration ou de autenticação do WIP.

**82/84 casos de integração concluídos com sucesso; os dois de bootstrap não
concluíram.** Não reportar84/84 nem confiar isoladamente em `success:true` do JSON
Vitest: o exit nativo foi1 nas duas invocações com bootstrap. A variante sem
workaround concluiu **0/2**, também exit1. Não houve workaround adicional,
supressão, alteração de SQL/policies ou correção de produto pela QA.

## Finding bloqueante F1 — instrumentação de métodos congelados

- **Origem:** `packages/tenancy/src/nest/module.ts:75–112` retorna o registry por
  `Object.freeze`; `:166` acessa `registry.reserve(marker)` pelo objeto injetado.
  O JS instalado falhou em `dist/nest/module.js:138:52`.
- **Observe real:** `@nestjs/observe@0.3.22`,
  `dist/instrument/create-instance-decorator.instrument.js:256–327`: o `get`
  retorna uma função de tracing nova, com `proxyFn.bind(undefined)`.
- **Erro exato, início:**

  ```text
  TypeError: 'get' on proxy: property 'reserve' is a read-only and non-configurable data property on the proxy target but the proxy did not return its actual value
  ```

- **Impacto:** o grafo Nest não termina de subir; nenhuma asserção HTTP do
  arquivo de bootstrap é alcançada. O predicado `isRlsClaim` existente não
  reconhece o novo registry e não evita essa incompatibilidade.
- **Reprodução:** raws `attempt-2/32-api-integration.json` e
  `attempt-2/34-bootstrap-no-workaround.json`. Mesmos AppModule, ObserveInstrument,
  dependências e snapshot; a variante troca **somente**
  `skipInstrumentation: isRlsClaim` por `skipInstrumentation: () => false`.
- **Limite da atribuição:** a incompatibilidade018 + Observe está comprovada;
  não foi executada comparação com vendor08d00b5a, portanto não se reivindica
  uma medição diferencial nova contra esse vendor. Não foi necessário atribuir
  falhas ambíguas de negócio ao WIP: o stack e os descritores congelados identificam
  diretamente a fronteira quebrada. Encerrado após a rodada e a variante autorizadas.
- **Q2 não é invalidado retrospectivamente:** seus1080 casos continuam sendo
  evidência do recorte DI/unidades descrito naquele relatório. Os proxies em
  `packages/tenancy/tests/nest-module.test.ts:62,292` usam `new Proxy(value, {})`;
  isso não exercita a substituição de métodos feita pelo Observe instalado.
  Q2 não demonstrava compatibilidade real com este consumidor/instrumentador.

## Artefato e instalação

- `verifyReceipt(packageRoot, 'build')`, dos scripts originais
  `packages/tenancy/scripts/compile-checked.mjs` e `type-diagnostics.mjs`, passou
  antes do pack e depois da execução. **Sem rebuild/gates da biblioteca.**
  Receipt permanece com checker1/emitter2, admissão experimental; não TSC PASS.
- Source module congelado:
  `9d5a6d526122510dc2748e6d29dd7de3615ffdead86797601f8d2ec591437ce8`.
  Teste Nest:
  `a7986fec0028d6c37ccdfa99558dc1657c3381dce5bc988cf12507e9b13b6187`.
- `npm pack --json --pack-destination <owned>` normal, manifest sem prepack;
  nenhuma publicação. Tarball preservado em
  [`evidence/018-askawai-consumer-validation/attempt-2/rls-drizzle-tenancy-internal-018-7ccb62f7.tgz`](evidence/018-askawai-consumer-validation/attempt-2/rls-drizzle-tenancy-internal-018-7ccb62f7.tgz).
- **SHA256:** `7ccb62f74bf3ff0bc25f3c53f73ba0648f5240a8ca1ab77ae24c1515def0a3f5`;
  54401 bytes,59 membros (manifest +58 outputs), bin executável. Inventário completo
  no raw `02-tar-inventory.json`; hashes ligados ao receipt em `03-artifact.json`.
- Extração física no `node_modules/@rls-drizzle/tenancy-internal` **do snapshot**;
  os58 JS/declarations foram comparados byte a byte por SHA256 com o receipt Q2.
  `nest/module.js`: `d719afca2308500263244260e3e6c238af344aadbde397451f403b83f0b887f7`.
  Nenhum fonte TS da biblioteca no runtime.
- Peers resolvidos por links absolutos para a instalação física **do Askawai**:
  Nest common/core12.3.3, Drizzle1.0.0-rc.5, pg/@types8.23.1,
  reflect-metadata0.2.2 e rxjs7.8.2. Observe0.3.22, testing12.3.3,
  Vitest4.1.12 e Vite8.2.2 também são os do consumidor. Realpaths completos em
  `06-dependencies-before.json`/`09-install-proof.json`.
- `@repo/contracts` e configs workspace apontaram para **cópias**; seu `dist`
  foi compilado a partir do WIP copiado, não emprestado do checkout real.
  Sem `pnpm`, corepack, downloads, install ou sync no consumidor.

## Gates executados uma vez

Runtime absoluto: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`.
Ferramentas acionadas diretamente pelos respectivos CLI instalados, com PATH/env
por allowlist; argv físicos completos, cwd, UTC, stdout/stderr e native exits
estão em cada raw e em `attempt-2/49-executions.json`.

Cwd base do snapshot:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/consumer018-1oIYYT/askawai`.
`API` abaixo significa `apps/api`; `contracts`, `packages/contracts`.
Horários UTC de06/11/2026:

| Escopo/comando equivalente ao script real | Início → fim | Native exit | Resultado |
| --- | --- | ---: | --- |
| contracts `tsc --noEmit -p tsconfig.json` |19:41:18.280 →18.437|0|Sem diagnósticos, TS7.0.2.|
| contracts `tsc -p tsconfig.json` |19:41:18.437 →18.524|0|Build necessário aos exports do consumidor.|
| API `tsc --noEmit -p tsconfig.json` |19:41:18.524 →23.539|0|Sem diagnósticos, TS6.0.3 efetivo.|
| contracts `node --no-strip-types --test test/runtime.test.mjs` |19:41:23.540 →23.681|0|1/1, sem skips.|
| API `vitest run --config ./vitest.config.ts` + reporter JSON |19:41:23.681 →24.819|0|180/180 em18 arquivos, sem skips.|
| contracts `eslint index.ts src/` |19:41:24.819 →25.716|0|Sem findings.|
| API `oxlint --type-aware src/ test/` |19:41:25.716 →25.787|1|**NOT_VERIFIED:** falha própria de ambiente, abaixo.|
| API `nest build` |19:41:25.788 →30.966|0|Build consumidor concluído.|
| API integração focada, uma invocação |19:41:36.228 →40.554|**1**|82 aprovados; bootstrap interrompido, dois pendentes.|
| API bootstrap sem workaround, cenário novo |19:41:40.555 →41.457|**1**|0/2 concluídos, mesmo F1.|

Flags da API preservadas: `strict:true`, `skipLibCheck:false`, sem waiver ou
supressão introduzidos. Seu `exactOptionalPropertyTypes` não era habilitado;
exit0 do consumidor **não** transforma o typecheck nativo1 da lib em PASS.
`contracts` já herda `skipLibCheck:true` de seu base; foi preservado, não alterado
para afirmar uma verificação mais rigorosa que a real.

### Contagens da integração

| Arquivo `.integration-spec.ts` | Concluídos/aprovados | Não concluídos |
| --- | ---: | ---: |
| `app-bootstrap` |0|2|
| `identity-me` |13|0|
| `rls-context` |10|0|
| `rls-isolation` |20|0|
| `rls-meta` |12|0|
| `tenancy-adapters` |10|0|
| `tenancy-members` |17|0|

São42 casos nos três arquivos RLS,10 de adapters,30 nos dois recortes
Identity/Membership. Destes últimos,20 exercitam HTTP (11 Identity +9 Membership);
os demais verificam resolução de escopo/SQL. O caso HTTP do AppModule não rodou.
Os resultados aprovados incluem autenticação A/B, três GUCs, negação de writes,
pool reuse/rollback e memberships reais. Não significam que a app inteira com
Observe iniciou, nem que todos esses casos rodaram sem workaround.

O JSON bruto do Vitest declara `success:true`, arquivos `passed` e
`numPendingTests:0`, apesar das duas assertions `status:'pending'` e native1.
O leitor conserva os raws e dá precedência ao exit nativo/assertions; nenhum
teste foi reexecutado para corrigir essa interpretação. Totais aprovados distintos:
**181 unitários/contrato +82 integração =263**; a variante não adicionou aprovação.

## Snapshot, WIP e integridade

HEAD de proveniência: `9ea82f4035e9415ad7e95dfce910bb953dd45516`.
Captura de159 arquivos estabilizada na primeira cópia, hashes antes = copiados =
depois, incluindo auth/Identity/contracts WIP e migration
`20261106192327_auth_tokens`. Proveniência Git separada do conteúdo não commitado.
Não foram copiados `.env`, `.git`, credentials, caches, dist ou node_modules.

- Digest do snapshot: `0e85ddc073cdc741b53dce9193fdc565ff51fe5e12535b0f5c2aab4a55d20797`.
- Digest do universo real ao final:
  `1607f2437626cce07e9499b6ef0d0e8aad39a1837601003dabdf9e47d82cdc88`.
- **Todos os159 arquivos capturados preservaram seus bytes.** A diferença foi a
  criação externa concorrente de `apps/api/test/two-factor.integration-spec.ts`;
  não estava no snapshot testado e não é atribuída à QA.
- Manifests, lock e mapa de dependências/realpaths permaneceram idênticos.
  A evidência de node_modules compara links e manifests físicos das dependências
  diretas, não afirma um hash integral de cada arquivo transitivo do store.
- Únicas mudanças de source no sandbox: três endpoints do harness e o predicado
  da variante, restaurado após o comando. Nenhuma edição no checkout real.

## PostgreSQL, telemetria e cleanup

- Docker Desktop, contexto `desktop-linux`; imagem existente, `--pull=never`,
  `postgres:18.6-alpine`, ID
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
  `SELECT version()`: PostgreSQL18.6, aarch64 Linux musl/Alpine.
- Token privado de ownership conferido na execução; omitido do relatório compartilhável.
  Container `7ae6ed36d7afda20ad71cafec618745127c0a883020fa687de19cdf3b0ffda42`;
  rede `a0f948e6c8258cd0f00a54f54d990589d4c7a5aff4418ea7b6e995ea81c7a777`.
  Porta própria `127.0.0.1:51279`; tmpfs `/var/lib/postgresql`, nenhum bind/volume.
  Nenhuma conexão ao PostgreSQL compartilhado55433 ou a DSN real.
- Harness: exatamente três substituições de `127.0.0.1:55433` pelo endpoint
  próprio, diff preservado. SHA original
  `c007e0fee6a939d9a09d262cba07edb51b6f446c647f38e5e1263fcb23574e0f`;
  SHA privado `60e75fadee0ec5aca3b2c35aa0217dca837b824a498f666b855b6cd139a9ff31`.
  Bootstrap/migrations existentes foram executados somente nesse servidor.
  As migrations versionadas usaram a conexão explícita `askawai_migrator` do
  harness; não houve coleta adicional do catálogo de owners das tabelas.
- Role `askawai_app`: `rolsuper:false`, `rolbypassrls:false`, `rolcreatedb:false`;
  migrator também false nesses atributos. Testes reais verificaram FORCE/RLS.
- ObserveInstrument permaneceu real; sem `enabled:false`. Nenhum segredo foi
  herdado; AppModule recebeu os placeholders existentes. `OBSERVE_ENDPOINT`
  apontou por defesa para collector próprio `http://127.0.0.1:51302`.
  Collector: **0 batches/0 bytes**, payloads nunca armazenados. A ausência de
  credenciais impede exportação conforme README0.3.22/documentação já consultada;
  não se afirma uma captura de rede universal. Nenhum serviço remoto habilitado.
- O abort do Nest impediu `afterAll` dos dois bootstraps: antes da remoção ainda
  existiam `askawai_test_57cbb59892df4a4d` e `askawai_test_98f1f585d56045ae`,
  sem sessões client residuais. **Não ocultado como cleanup normal do harness.**
  O `finally` externo removeu o servidor exclusivo/tmpfs, destruindo ambos os DBs,
  e removeu a rede após conferir labels/IDs. Sem prune ou remoção alheia.
- `48-cleanup.json` mantém o fato intermediário `generatedDatabasesAbsent:false`;
  `50-final-resource-verification.json` prova o pós-cleanup: container/rede
  ausentes por ID, nenhum volume owned, sandbox ausente e ambas as portas
  `ECONNREFUSED`. Todos os38 subprocessos da rodada têm `groupEmpty:true`.
  Raws, tarball e scripts permanecem; snapshot/TMP próprios foram removidos.

## Execuções e falhas próprias

| Execução | Motivo | Resultado/classificação |
| --- | --- | --- |
| Preflight/read-only, receipt e instruções | Reutilizar Q2/contexto e delimitar segurança | Sem gates repetidos da lib. |
| Primeiro coletor,19:40:44 UTC | Preparar pack | **Falha própria:** path npm montado em `bin/node_modules`, antes de qualquer teste. Raws na raiz da evidência; cleanup concluído. |
| Coletor corrigido `attempt-2`,19:41:17–42 UTC | **Falha própria:** resolver npm pelo symlink real; nenhuma execução de produto anterior a repetir | Pack e uma rodada de gates/integração; F1 descoberto.38 comandos individuais, todos listados em `49-executions.json`. |
| Variante34 na mesma rodada | Cenário novo exigido: sem `isRlsClaim`, instrumentação real | F1 reproduzido; não é rerun dos82 casos aprovados. |
| API lint17 | Gate autorizado | **Falha própria de montagem:** PATH não incluiu o bin `tsgolint` instalado. `Failed to find tsgolint executable`; não é finding do código/WIP. Gate NOT_VERIFIED, sem retry após F1. |
| Leitor de raws | Reconciliar assertions/exits sem reexecutar testes | `09 actualFiles` usa filtro de snapshot e omite `dist`; inventário correto está no tar e nos58 hashes. Limitação própria de metadados, não arquivo faltante no pacote. |
| Verificação final50,19:43:36 UTC | Confirmar cleanup pós-abort, sem produto | IDs ausentes e sockets fechados; nenhuma nova suíte. |

Sem retrabalho de prompt, subdelegação, CodeRabbit, baseline por inércia,
instalação no Askawai real, commit/push/PR, publicação ou mudança de story.
**Próxima ação:** devolver F1 ao coordenador. Bloquear sync local do018 até
correção e validação focal com o Observe real; preservar a instalação vendor atual.
Lint consumidor continua pendente por falha de instrumentação da QA, separado de F1.

**Memória consultada: sim** — briefing/lista/query018, resumo do coordenador sobre
012/ADR0010 e histórico Askawai; nenhum handoff de outra sessão foi consumido.
**Documentação reaproveitada:** grounded-docs Nest12.3.3 custom providers/lifecycle/
Reflector e SDK Observe (`docs.nestjs.com/observability/sdk`), conferida contra
Observe0.3.22 instalado. Sem nova implementação/API externa ou pesquisa redundante.
Fontes dos coletores e raws em
[`evidence/018-askawai-consumer-validation/`](evidence/018-askawai-consumer-validation/).
Evidências permanecem locais no diretório ignorado, sem staging forçado.
Conferência final `git diff --check`: exit0; `git status --short` mostrou somente
o novo relatório QA além das alterações preexistentes visíveis. Registro do
coordenador e fontes da biblioteca não foram editados por esta QA.
