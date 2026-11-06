# 015/016 — Freeze T1 de helper, ABI e coletor

Estado: **SOURCE_FROZEN_FOR_QA_DATA**, não admissão, compile PASS, QA ou suporte.
Worktree exclusiva `rls-context`, branch recebida `feat/typed-rls-context`.
Fonte: ADR0009/desenho015 completos e stories015/016 InProgress/GO PO.
O steering humano priorizou entrega preparatória antes da suíte restante (T2).
Nenhum teste anterior foi removido ou convertido em negativo para favorecer produto.

## 1. Superfície congelada

`PostgresFixture` conserva o default Alpine, métodos/expectativas legados e endpoint
runtime. Novo selector fechado `environment: 'alpine186' | 'debian186'`; nenhum
image/DSN/SQL/PoolConfig/override genérico aceito. Opções rejeitam accessor, symbol,
prototype inesperado e campos desconhecidos sem avaliar getters.

- `setupContext()`: consome setup **antes** dos awaits; exclusivo com setup/setupRls,
  inclusive após falha. Lê SQL owned e gera em lote fontes constantes independentes
  do produto. Ownership do container/network é conferido antes da mutação.
- `oracleContext('baseline' | 'after-crud')`: compara contra dez tuplas predefinidas
  pelo seed, com ordenação `COLLATE "C"`. `after-crud` espera somente a mudança do
  valor de organizations/A para `<run>_updated_A`; não é oracle genérico do caller.
- `configureContextDoctorCase(caseId)`: registry finito, consumo antes de qualquer
  await, inclusive falha de ownership/mutação. Sem reconfiguração no mesmo fixture.
- `captureContextCatalog()`: exige setup contextual e case baseline; consumido uma
  vez. Duas conexões psql/login próprias, PIDs distintos, READ ONLY/repeatable read,
  search_path pg_catalog. Um batch, não um container por expressão.

Registry de casos: baseline, wrong-key, wrong-column, or-true, missing-check,
extra-permissive, rls-off, force-off, runtime-truncate, metadata-denied,
shadow-function, custom-collation. Não é ainda toda a matriz adversarial016.

Seed runtime: organização text/uuid A/B, identidades sem tenant, accounts e children
com organização/sujeito/conta correlacionados, PK/unique/FK compostas, RLS/FORCE e
grants CRUD sem TRUNCATE. `contextExpectedRows` é independente do catálogo-alvo.

Captura: **39 assinaturas** (3 folhas, 9 pares ordenados, 27 triplas ordenadas), mais
quatro tabelas de variantes físicas/GUC/quoting/keyword-near; cinco tabelas runtime
também têm metadata coletada. São **48 policies por sessão**; esse número descreve
a fonte autorada, não uma coleta executada. Leaves repetidas usam keys distintas
por posição, compatíveis com o contrato de dimensões distintas do V2.

## 2. Output para QA/D

O entrypoint imprime uma linha JSON `kind: context-capture-data`, `format:1`,
`completed`, erros privados, `captures` e comandos sanitizados. Só completed com
duas lanes completas e cleanup confirmado termina com exit0. Não escreve arquivos.

Cada capture inclui:

- environment, image tag/id/repoDigests/platform; Node, Docker, PG_VERSION da imagem,
  data-directory/PGDATA e hashes SHA-256 dos SQL/fontes/generator/query;
- `sources`: nomes, assinaturas, colunas, tipos e keys das fontes SQL constantes;
- `sessions[2]`: bytes JSON reais originais, SHA-256 desses bytes, catálogo decodificado;
- PID/backendStart, session/current user, capacidades da role, version/build,
  serverVersionNum, encoding, max_identifier_length, lc_collate/ctype, database;
- collations, catalog class OIDs, funções/operadores/tipos/casts built-in,
  keywords e resultado de quote_ident dos slots;
- por policy: OIDs, attnums/tipos/collations/NOT NULL, roles/command/permissive,
  RLS/FORCE/owner, bytes USING/WITH CHECK e **multiconjunto real** de pg_depend;
- `expressions`: strings USING/WITH CHECK e seus SHA-256, sem inventar templates.

O coletor não importa renderer, matcher, parser, runtime contextual, ORM ou Nest.
Não consulta linhas de negócio para gerar expected e não presume contagem3 de
dependências. O oracle admin de linhas é fechado e separado da captura metadata.
Slots/templates positivos só podem ser incorporados por D após observação e QA;
captura não certifica isolamento nem torna JSON externo autoridade de runtime.

QA grava **somente dados reais** em
`packages/tenancy/tests/fixtures/doctor-context-captures.json` (ainda inexistente).
Preservar log bruto, bytes/checksums e receipt no path de evidence atribuído pelo
coordenador. Conferir as duas sessões, identidade/build/locale, cada assinatura,
quoting/keywords, dependências e igualdade USING/WITH CHECK antes de incorporar.
Container/network/sandbox e processos devem estar ausentes na mesma execução;
cleanup incerto impede completed/aceite. Não fabricar PASS para recurso ausente.

## 3. Pin real de ambiente

O primeiro inspect retornou `No such image: postgres:18.6-bookworm`. Após novo fato
E2 de download autorizado, um novo inspect read-only reconfirmou:

| Lane | Tag | Image ID |
| --- | --- | --- |
| alpine186 | postgres:18.6-alpine | sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5 |
| debian186 | postgres:18.6-bookworm | sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5 |

Debian: RepoDigest `postgres@sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5`,
linux/arm64, PG_VERSION `18.6-1.pgdg12+2`, PGDATA
`/var/lib/postgresql/18/docker`, volume `/var/lib/postgresql`. Isso é metadata de
imagem, **não observação de version()/locale/deparse nem suporte aprovado**.
Nenhum pull, container, SQL ou PG foi executado por T.

## 4. Manifesto do grafo completo preparatório

Paths abaixo relativos à raiz; copiar bytes sem mutação e conferir SHA-256.

### Roots e closure de source

Root de coleta:
`packages/tenancy/tests/context-capture.integration.ts`.

Imports locais diretos desse root: `support/postgres-harness.ts` (inclui types) e
`support/fixture-environments.ts`. Built-in direto: `node:assert/strict`.

Closure transitiva **completa** do coletor:

1. `tests/context-capture.integration.ts`
2. `tests/support/postgres-harness.ts`
3. `tests/support/fixture-environments.ts`
4. `tests/support/context-fixture-cases.ts`
5. `tests/support/doctor-fixture-cases.ts`

Todos os cinco sob `packages/tenancy/`. Os três registries não importam módulos.
Harness importa somente esses registries e `node:child_process`, `node:crypto`,
`node:fs/promises`, `node:os`, `node:path`, `node:timers/promises`.
Não há dependência npm `pg` neste grafo: o acesso PG é psql fechado dentro do
container owned. **Nenhum import não-pg-only inevitável.**

Root ABI adicional: `tests/postgres-harness.test.ts`, que importa os mesmos quatro
supports e built-ins `node:assert/strict`, `node:child_process`, `node:test`,
`node:url`. Seu teste de argv lança o filho emitido
`tests/postgres-harness.integration.js`: por isso **incluir também** como root
`tests/postgres-harness.integration.ts`, mesmo não havendo import TS estático.
Esse filho importa apenas harness e `node:child_process`/`node:url`; no teste ABI
recebe argumento inválido e deve rejeitar **antes** de Docker. Não executar a lane
integração legada inteira nesta coleta preparatória.

Arquivos runtime lidos (copiar na mesma topologia):
`tests/fixtures/{rls-context.sql,doctor-context.sql,rls-text.sql,rls-uuid.sql}` e os
dois supports TS `context-fixture-cases.ts`/`fixture-environments.ts` já na closure.
Os SQL antigos são read-only: testes ABI legados ainda os usam.

### SHA-256 do freeze

| Path relativo a packages/tenancy/ | SHA-256 |
| --- | --- |
| tests/context-capture.integration.ts | e809d8cf5e3bb59625848256ea42e8c038c8cc8d0d99dd1237b2e7ed749d34f5 |
| tests/support/postgres-harness.ts | 1aa65c311da08879256930c4f9b6e466b5f2cf9525bf9f44b833b5a4a77e3856 |
| tests/support/fixture-environments.ts | 6eb87c5bc6749db627023ee24167c9dc774030984b4bfd53aa694f2ab7682b43 |
| tests/support/context-fixture-cases.ts | 75acbde823c4b5cf8688e46206aa81e62696ef7bdd801be55094415100dedf8a |
| tests/support/doctor-fixture-cases.ts (read-only) | 66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4 |
| tests/postgres-harness.test.ts | c4a69d14a09d216b25466802998437537a61e6a2eded488624357c00f44c0234 |
| tests/postgres-harness.integration.ts (read-only) | 3b60ff63c7dbb88a5799df965e0602f6778c24129b98c2fd7d0e7496f1ce143a |
| tests/fixtures/rls-context.sql | 4913bfa335d8682226d5ce85b2371780a40b2167eafb54c5e5d35cadad43971e |
| tests/fixtures/doctor-context.sql | 961dbdccb8eb0e8e5af85e184bd54eca355c0e68c5b82dba7057b3e843d85c6b |
| tests/fixtures/rls-text.sql (read-only) | 9f39a5e8947655a3cdfecba7667e8863edc097bc85d8ae1dfa6cd0d9cfd564a6 |
| tests/fixtures/rls-uuid.sql (read-only) | 0a37fd579f543d69ec21d6d37d65d7bacb685dd20dec7cf71b593e6cc28ca809 |
| scripts/run-tests.mjs (só nova entrada) | 85b19805b7959f0e922bcaee18a5fd8ae87a7f3583a2147e1517cf29c949f320 |

Config base raiz `tsconfig.base.json`:
`70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`.
`packages/tenancy/package.json` (copiar read-only para ESM):
`879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a`.

## 5. Receita QA — sandbox físico e nativo0

Esta receita é **para QA**, não foi executada por T. O steering autorizou este
grafo preparatório completo isolado; não é exclusão de diagnósticos do grafo do
produto, alteração de pipeline009 nem extensão do waiver G3.

1. Criar diretório físico exclusivo sob o temporary root aprovado do OpenCode.
   Copiar os sete TS do manifesto, quatro SQL, config base e package.json indicado,
   mantendo `packages/tenancy/tests/...`. Conferir hashes antes/depois da cópia;
   recusar symlinks, origem alterada ou dependência fora do manifesto.
2. Copiar **fisicamente**, sem install/upgrade e sem symlinks para a árvore em
   mutação, os diretórios instalados completos `node_modules/typescript` **7.0.2**,
   `node_modules/@typescript/typescript-darwin-arm64` **7.0.2**,
   `node_modules/@types/node` **26.6.6**, `node_modules/undici-types` **8.9.0**.
   Registrar hashes dos diretórios/versões. TypeScript tem suas libs/transitivos do
   compiler no próprio diretório; @types/node importa undici-types. Não copiar
   Drizzle/Nest/pg nem ambient types extras. Se surgir outro transitive, não o
   excluir: bloquear, registrar e reconciliar o grafo. Runtime externo: Node
   **26.13.0**, Docker local validado e psql das imagens pinned.
3. Criar **no sandbox**, não no checkout, `packages/tenancy/tsconfig.capture.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": false,
    "noEmitOnError": true,
    "rootDir": ".",
    "outDir": ".test-dist"
  },
  "files": [
    "tests/context-capture.integration.ts",
    "tests/postgres-harness.test.ts",
    "tests/postgres-harness.integration.ts"
  ]
}
```

Não estender `packages/tenancy/tsconfig.json`, que possui paths/grafo integrado.
A base é copiada intacta: strict/EOPT/noUncheckedIndexedAccess/skipLibCheck:false,
NodeNext/ES2024/verbatimModuleSyntax e noEmitOnError:true. `files` define roots,
**não exclui imports transitivos**; o filho runtime adicional também foi incluído.

4. No sandbox, com Node exato e env do QA controlado, executar uma vez e preservar
   stdout/stderr/exit **nativo**:

```sh
node node_modules/typescript/bin/tsc --project packages/tenancy/tsconfig.capture.json --pretty false --listFiles --listEmittedFiles
```

Exigir nativo0, zero diagnósticos, closure inteira e emissão fresca. Qualquer erro
é bloqueador; nenhum waiver/supressão/striptypes/emissão parcial. Registrar hashes
de todos os inputs, configs, compiler/libs/types e JS emitidos num receipt QA.
**Não** usar o receipt integrado anterior para admitir este sandbox.

5. Só após admissão QA do receipt e ABI, executar os JS frescos do mesmo sandbox:

```sh
node --test packages/tenancy/.test-dist/tests/postgres-harness.test.js
node packages/tenancy/.test-dist/tests/context-capture.integration.js
```

Esses comandos são a via preparatória nativo0 especificamente autorizada pelo
steering. Não rodam APIs de produto WIP. A entrada fechada `context-capture` também
foi adicionada ao `run-tests.mjs` existente para uso futuro **com receipt integrado
fresco**; não forjar esse receipt ou chamar o wrapper sobre cópia não admitida.
Preservar o log JSON bruto antes de analisar/gerar o arquivo QA de capturas.
6. Confirmar saída dos filhos, duas sessões/lane, cleanup de cada container/network,
   remoção e ausência do sandbox owned após guardar a evidence. Falha de cleanup
   bloqueia; usar somente IDs/ownership registrados. Não declarar PASS de015/016/017.

## 6. Autoria preservada para T2 (fora do grafo de coleta)

Já autorados, **não compilados/executados e não declarados completos**:

- `tests/context-runtime.test.ts`: bootstrap, own-descriptors, budgets básicos,
  autoridade única, profiles, vazio/ausência, privacy, rejeição antes de acquire.
  Positivos param na barreira de acquire de um Pool real; não fabricam PoolClient.
- `tests/context-contract.types.ts`: tipos/perfis/readonly, resultado e inferência
  select/returning/raw/prepared/relations/nested; DI contextual tipada, negativos.
- `tests/inventory-v2.test.ts`: V1/V2 explícitos, campos/duplicatas/refs/AST e budgets.
- `tests/support/context-fixture.ts`: lanes serial max1/parallel max3, verificação
  própria de role/grants e cleanup aguardado de Pool; não enfraquece helper legado.
- `tests/support/context-test-schema.ts`, `tests/fixtures/doctor-context-inventory.json`.

**Pendências concretas para despacho T2:** compilar/testar esses tipos somente
após admissão; runtime PostgreSQL pela entrada SQL existente (same PID saudável,
LOCAL rollback separado, erro/discard separado, concorrência causal, CRUD/upsert/
raw/prepared/relations, membership cross-org); testes de todos os preflights e
setters parciais, budgets compostos/helper e snapshot durante awaits; Nest DI/HTTP
contextual e lifecycle; coherence privada runtime/inventory; context-doctor/testes
de renderer/matcher/guards zero-deparse e negativos de metadata/build a partir das
capturas reais; integrar V2 nas lanes doctor/CLI existentes. Nenhum entrypoint
runtime adicional foi criado além do context-capture autorizado. Testes baseline
tenant/lifecycle/COMMIT/SQL/HTTP/doctor permanecem sem alteração semântica; não
foram herdados como provas de contexto novo.

## 7. Registro desta execução

Uma execução T de autoria, sem subagentes, gates, install/build/typecheck/test/SQL/PG,
autorrevisão aprovadora, recurso de teste ou cleanup pendente. Executados somente
leituras/buscas, Git status read-only, dois image inspect read-only com fato novo
E2 entre eles, patches nos paths T e hashing de fontes. A segunda inspeção não foi
poll: sucedeu o download E2 anunciado pelo coordenador. Falhas próprias de leitura
(`RTK.md`, nomes de support inexistentes) não são findings do produto; não houve
replay de gates. Resultado é fonte preparada para **QA independente**, não aprovação.

Memória consultada: **sim** — briefing/listagem read-only e busca dirigida;
reaproveitados contexto reconciliado ADR0008/G3 e decisões congeladas do coordenador.
Handoffs de outras frentes não consumidos. Sem escrita de stories/status/registro,
manifest/lock/tsconfig/pipeline ou paths de R/D/I; origem intocada.
