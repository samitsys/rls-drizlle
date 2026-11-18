# 022 — B3-T mínimo isolado: FAILED dependency

**Resultado medido: FAILED dependency / native exit1.** Um único diagnóstico
**TS2344** em `node_modules/drizzle-orm/postgres-js/session.d.ts:34:30`, alcançado
pelos imports públicos. Nenhum erro em `probe.ts`; nenhum TS2420 antigo.
**STOP antes de produção, SQL/B3-R, corpus completo ou gates globais.**
Não é conclusão do core, freeze, parecer QA ou falha runtime comprovada.

## Execução e escopo

- Story022 InProgress, admissão PO somente B3-T mínimo isolado; desenho022 §5 e
  ADR0014 lidos. A instrução focal do coordenador autorizou este relatório pelo
  executor e o uso direto do helper020 original, sem cópia ou edição dele.
- Uma execução nova, motivo: medir a incompatibilidade até então prevista por
  leitura. RunId **`022-b3-qCb46Q`**, 07/11/2026, `21:02:18–21:02:32 UTC`.
- Sandbox owned, já removido:
  `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/022-b3-qCb46Q`.
- Evidência intencionalmente retida em
  [`evidence/022-b3-types/`](evidence/022-b3-types/): fontes/configs próprias,
  manifest/lock, declarations upstream relevantes, stdout/stderr completos,
  comandos/exit/timeouts, inventários/hashes, resultado bruto e análise.
- Sem alteração de fontes, manifests, lock, configs, deps ou helper da worktree;
  sem escrita em ADR/design/story/ledger/main/consumidor externo, commit ou recurso remoto.

## Diagnóstico completo e causa observada

```text
node_modules/drizzle-orm/postgres-js/session.d.ts(34,30): error TS2344: Type 'TransactionSql' does not satisfy the constraint 'Sql'.
  Type 'TransactionSql<{}>' is missing the following properties from type 'Sql<{}>': CLOSE, END, PostgresError, options, and 9 more.
```

Contagem: **1 total = 1 dependency novo + 0 locais**, antigos TS2420 **0**.
`tsc-native.stderr.log` vazio. `tsc-native.stdout.log` preserva o diagnóstico
e os **648 arquivos** do grafo na mesma execução, sem filtro de erros. As visões
`tsc-diagnostics.log` e `tsc-files.log` foram separadas dos mesmos bytes, sem rerun.

Trechos da declaration Drizzle efetivamente instalada:

```ts
// postgres-js/session.d.ts:18
declare class PostgresJsSession<TSQL extends Sql, TRelations extends AnyRelations>
// postgres-js/session.d.ts:34 — argumento genérico incompatível
  session: PostgresJsSession<TransactionSql, TRelations>, relations: TRelations, nestedIndex?: number);
```

Postgres4.1.0 declara `Sql extends ISql` em `types/index.d.ts:881` e
`TransactionSql extends ISql` em `:924`, não `extends Sql`.
O import público `drizzle-orm/postgres-js` chega ao conflito mesmo construindo o
DB com o `Sql` root correto e inferindo `tx` pelo callback público. Não houve
deep import artificial de session ou tentativa de passar ReservedSql ao Drizzle.

| Declaration retida | SHA256 dos bytes compilados |
| --- | --- |
| `drizzle-orm/postgres-js/session.d.ts` | `a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b` |
| `drizzle-orm/postgres-js/driver.d.ts` | `1b826d5c9bb15f9c838bea59019192c32ce1a1e85ba439c2313131f4d7c88ab6` |
| `postgres/types/index.d.ts` | `bfedddbe7c1d11d5a50c258d70b6317640da71292fc42de0f8bdc83b0b8d2023` |

As cópias são evidência textual em `declarations/node_modules/`, não uma nova
instalação. Snippet com localização e hash também consta de `result.json`.

## Instalação, versões e patch020

Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**, Drizzle
**1.0.0-rc.5**, postgres **4.1.0**, mysql2 **3.24.6**, @types/node **26.6.6**;
pg/@types/pg **8.23.1** também instalados entre os opcionais permitidos. O grafo
mínimo não alcançou declarations pg/@types/pg; não se afirma que eram necessários.
Sem Nest, troca de versão ou medição alternativa.

Instalação npm normal, exit0, sem `--ignore-scripts`. Manifest private/type:module,
engines exatos, sete pins diretos exatos; lock retido com resolved/integrity.
SRI postgres4.1.0 conferido exatamente:

```text
sha512-s+0WH67YAyLdBQUb6XczbziBhY+C9uiQsg9S8R5RHdZhk6sdyK6202E+T2tXpiInSEEjDLRSJ3OpYBe3PN6MsQ==
```

Ambiente allowlisted, sem herdar env/DSN/authority: HOME/cache/npmrc user/global/
TMPDIR exclusivos no sandbox, registry público, PATH somente Nodebin e
`/usr/bin:/bin:/usr/local/bin`. Não foram lidos configs pessoais ou `.env`.
O aviso npm sobre12.2.2 foi apenas retido, sem atualização.

O helper original
`packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs` foi chamado
**explicitamente com `--apply --project-root <sandbox>`**: exit0,
**PRISTINE → PATCHED**, receita
`4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`,
helper SHA256 `5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`.
Inventários físicos Drizzle antes/depois: **4879 arquivos**, somente as oito
declarations autorizadas mudaram; nenhum JS/CJS/mapa ou patch adicional.
O patch020 não cobre `postgres-js/session.d.ts` e não elimina este conflito.

## Configuração e comandos efetivos

A config standalone copiou os valores da `tsconfig.base.json` real: target
**ES2024**, module/moduleResolution **NodeNext**, strict/EOPT **true**,
skipLibCheck **false**, noEmit/noEmitOnError **true**,
noUncheckedIndexedAccess/noImplicitOverride/noFallthroughCasesInSwitch/
verbatimModuleSyntax/forceConsistentCasingInFileNames **true**, types `["node"]`.
`--showConfig` confirmou esses valores e somente `./probe.ts` como input direto.
Seu corpo infere `tx` em ``db.transaction(async tx => tx.execute(sql`select 1`))``;
o arquivo **nunca foi executado**, nem emitido como JS. Dummy endpoint
127.0.0.1:1/never-connect é apenas texto compilado.

Com Node e compiler absolutos registrados em `commands.json`, no cwd sandbox:

```sh
node node_modules/typescript/bin/tsc -p tsconfig.json --showConfig
node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit --pretty false --locale en --listFiles
```

| Subprocesso da única execução | Motivo | Exit | Timeout |
| --- | --- | --- | --- |
| `node --version` | Identidade runtime | 0 | 60s |
| `node <npm-cli.js> --version` | Identidade installer | 0 | 60s |
| `node <npm-cli.js> install --registry=https://registry.npmjs.org/ --no-audit --no-fund --save-exact --fetch-timeout=30000 --fetch-retries=1` | Instalação exata isolada | 0 | 180s |
| `node <helper020> --apply --project-root <sandbox>` | Opt-in autorizado | 0 | 60s |
| `node <tsc> --version` | Identidade compiler | 0 | 60s |
| `node <tsc> -p tsconfig.json --showConfig` | Flags/input efetivos | 0 | 60s |
| `node <tsc> -p tsconfig.json --noEmit --pretty false --locale en --listFiles` | Único check semântico focal | **1** | 90s |

Nenhum timeout/sinal/retry. O exit0 do coletor significa coleta/cleanup concluídos,
**não** compiler PASS. Brutos mantêm native1. Sem negativos decorativos,
waiver/supressão/cast/shim/augmentation/noCheck ou relaxamento de flags.

## Preservação e cleanup

- Snapshot antes/depois de **10122 entradas protegidas**: fontes/tests/scripts/
  compat/fixtures/manifests/lock/configs e dependências físicas da worktree,
  incluindo os4879 arquivos Drizzle. Mesmo agregado SHA256:
  `de978864fa4008e0fe83c9452e20a4c978ff2801b84e46d6799087abd293eb62`.
  Diff vazio. Documentação/evidência e ledger do coordenador não integram esse
  snapshot de código/deps; não se promete imutabilidade desses paths de autoria.
- Oito postimages020 da worktree conferidos com a receita antes e depois:
  **PATCHED 8/8 inalterados**. Root node_modules intencional permaneceu intacto.
- Sandbox removido na mesma execução, após verificar dev/ino/uid e token próprio;
  ausência do path exato comprovada no cleanup e novamente na análise dos brutos.
  HOME/cache/configs/install/tmp/outputs transitórios estavam todos sob esse path.
- Sete grupos owned terminaram normalmente e foram verificados ausentes antes
  do relato; nenhum processo persistente, PostgreSQL, Docker ou SQL criado/usado.
  Evidência intencional retida, sem remoção de recurso desconhecido.

## Limites, análise e encerramento da frente

O resultado confirma a incompatibilidade de tipos **deste par de pins** sob as
flags preservadas. Não demonstra falha runtime, não invalida QA020 histórica e
não avalia postgres3.4.9. Não executar B3-R, mudar pin, ampliar patch ou implementar
core a partir deste resultado: devolver o bloqueio à decisão humana/coordenador.
Corpus completo, inferência/negativos finais, SQL, composição, QA e freeze pendentes.

Sem repetição de install/check semântico. Falhas próprias: três leituras de paths
ausentes corrigidas por navegação; briefing sem escopo útil (`scratch`, vazio),
não utilizado como evidência do projeto; consulta global também vazia. O campo
bruto `installedPackageCount:50` foi rotulado imprecisamente: são **50 entradas do
lock**, incluindo opcionais de plataforma; npm reportou **31 packages added**.
`analysis.json` corrige a interpretação sem alterar brutos ou rerodar produto.
Nenhuma dessas ocorrências é finding do produto ou retrabalho de prompt.

Memória consultada: **sim** — resumo do coordenador reaproveitado (pg preservado,
sem kernel, patch020 strict, medir antes de produzir); consultas adicionais sem
hits úteis, sem escrita de memória ou consumo de handoff.
Documentação: postgres4.1.0 README/types versionados e Drizzle transactions rolling
reutilizados da mesma tarefa; types4.1.0 relidos via grounded-docs. Drizzle RC.5 e
TypeScript7.0.2 confirmados nos artefatos locais instalados. Nenhuma nova API Nest,
pg ou mysql2 implementada; versões instaladas não significam suporte geral.
