# Story 003 — Revalidação isolada de U01

Data: **04/11/2026 UTC**. Executor: `@dev`, GPT-6.1 Sol. Investigação de
compatibilidade TypeScript/NestJS/Drizzle, sem implementação de produto ou QA próprio.

## Resultado

**Investigação executada; G3 BLOCKED / STACK-B1 permanece.** As últimas estáveis
reconfirmadas continuam NestJS **12.3.3**, Drizzle **0.45.4**, pg **8.23.1** e
TypeScript **7.0.2**. A instalação normal e o `npm ci` passaram com engines estritos
e scripts habilitados. O import público mínimo e a candidata atual reproduziram
**70 diagnósticos upstream, zero locais e exit 1**. O conjunto de
arquivo/linha/coluna/código/mensagem coincide exatamente com a baseline TS7 S35,
não apenas sua contagem. **Não foi encontrada correção estável neste run.**

Nest isolado compilou com exit 0. Os controles negativos acrescentaram os erros
locais esperados, sem alterar ou esconder os 70 upstream. Isso verifica os probes,
não aprova a compilação integral, a API candidata ou a integração da biblioteca.

## 1. Ambiente e limites

- Sandbox novo: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/003-stack-20261104-JbyslT`.
- Node absoluto: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`;
  observado **v26.13.0**, **darwin/arm64**, npm **11.20.0**, TS **7.0.2**.
  TS7 usa seu compilador de plataforma distribuído pelo pacote; não se instalou
  outro compilador, alias TS6 ou versão antiga. npm informou atualização disponível
  para 12.2.1; o aviso foi preservado e nenhuma atualização foi feita.
- Comandos S01–S19: `2026-11-04T17:27:19.114Z`–`17:27:55.111Z`.
  S20 contém UTC próprio da autoverificação posterior.
- O launcher usa `env -i`; o ambiente **fornecido aos subprocessos** usa objeto
  allowlist literal, sem spread de
  `process.env`, `NODE_OPTIONS`, tokens, variáveis PG/DB ou proxies pessoais.
  `HOME=.../home`, `TMPDIR=.../tmp`, cache `.../cache`. Configs distintos
  `.../config/user.npmrc` e `.../config/global.npmrc`, ambos vazios, SHA-256
  `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
  S01 distingue `env` fornecido de `JSON.parse(stdout).env` **observado pelo runtime**;
  S07 registra npm config. Não existe `.npmrc` ou `.env` no sandbox nem `home/.npmrc`.
- Ressalva documental **DOC-003-01**, do
  [review preliminar](../qa/003-stack-revalidation-review.md): em S01-runtime,
  todas as chaves fornecidas coincidem com as observadas, mas somente o ambiente
  observado contém `__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47`. Essa é a única
  diferença conferida; a chave não integra `S01.env` nem a allowlist em
  `003-stack-fixtures.json.env`. Não é credencial nem override DB/Node nessa
  diferença. A origem da chave e eventual impacto nos resultados não foram
  demonstrados, portanto não se presume origem, contaminação ou impacto.
  Resolução do executor: explicitar a distinção, sem alegar igualdade exata dos
  ambientes. Snapshots e comandos históricos permanecem intactos; não houve
  reinstalação ou nova execução dos probes/gates nesta correção documental.
- Não se leu `.env` ou configuração pessoal. Não houve DB, conexão de Pool,
  SQL executado, servidor/cliente HTTP de aplicação, Docker ou import/execução
  do runtime da biblioteca. Rede utilizada: registry npm HTTPS read-only e aquisição
  de pacotes pelo npm; nenhum recurso remoto foi escrito. Os arquivos `.ts` foram
  somente compilados com `noEmit:true`, inclusive os que contêm `drizzle.mock()`.
- `AGENTS.md`, Constitution, README, ADR 0002/0003, story, planejamento e tarefa
  develop foram lidos. Git: `git status --short`, exit 128, sem repositório;
  `/Users/satanare/RTK.md` ausente. Memória consultada sem resultado pertinente.
- Nenhum gate raiz foi executado por este worker: o coordenador os executará
  serialmente, evitando limpar outputs de workers paralelos. Este documento não
  concede seus resultados nem QA PASS. CodeRabbit não executado, conforme story.

## 2. Descoberta e aquisição

[Registry preservado](evidence/003-stack-registry.json): `GET` de
`https://registry.npmjs.org/<encodeURIComponent(nome)>`, metadata oficial completa
da versão `latest`, dist-tags, lista de versões estáveis, UTC, headers HTTP,
publicação, engines, dependencies, peers/optional peers, exports e `dist.integrity`.
Campos ausentes no manifest permanecem ausentes; não significam suporte implícito.
Consultas iniciadas em `17:27:19Z`, concluídas entre `17:27:19.610Z` e
`17:27:23.174Z`. Para cada seleção foram exigidos `latest === versão escolhida`,
ausência de prerelease e igualdade com a maior versão estável publicada.

| Pacote | Estável descoberta e instalada |
| --- | --- |
| `@nestjs/common`, `@nestjs/core`, `@nestjs/testing`, `@nestjs/platform-express` | `12.3.3` |
| `drizzle-orm` | `0.45.4` |
| `pg`, `@types/pg` | `8.23.1` |
| `typescript` | `7.0.2` |
| `@types/node` | `26.6.6` |
| `@types/express` | `5.0.6` |
| `reflect-metadata` | `0.2.2` |
| `rxjs` | `7.8.2` |

São 12 dependências diretas exatas, sem ranges no manifest do sandbox. Types Express
são necessários à fixture que importa `platform-express`; Node types, metadata e
rxjs sustentam as superfícies compiladas. **Drizzle Kit não é necessário**: não há
schema tooling, migrations ou acesso ao banco neste probe, logo não foi instalado
nem consultado como requisito. Não se usaram instalações do website.

`core` declara Node `>= 20`, `pg` `>= 16.0.0`, TS `>=16.20.0`; Node26 satisfaz
esses ranges. A ausência de engines Drizzle não comprova compatibilidade.

Instalação S04: `added 125 packages in 17s`, exit **0**. Reinstalação S05:
`added 125 packages in 2s`, exit **0**. Ambos com
`--engine-strict --ignore-scripts=false --no-audit --no-fund --foreground-scripts`.
`--ignore-scripts=false` **habilita**, não ignora, lifecycle scripts. S07 confirma
`engine-strict:true`, `ignore-scripts:false`. A inspeção dos 125 manifests instalados
encontrou **zero scripts preinstall/install/postinstall**; portanto este run prova
instalação normal sem desativação, não execução de um lifecycle inexistente.
Não é auditoria de vulnerabilidades, assinaturas ou supply chain.

Manifest do sandbox SHA-256:
`32fc7783b41ed3e793c01a4aed965837e2a332d8a829c72fda22cb3b99f866e3`.
Lock após install, após ci e final: **idênticos**, SHA-256
`ca71ca8359bdd2bd2f43c8bb87f1f6d15eb3a3485329988f6135fce685ee2a00`.
Todos os instalados têm versão estável; versões/integridades diretas no lock
coincidem com o registry. Isso não é verificação independente dos tarballs além
do fluxo normal de integridade do npm. `postgres`, `gel`, `mysql2`, Prisma,
`@libsql/client`, `better-sqlite3` e `sqlite3` não foram instalados.

## 3. Fixtures e comandos efetivamente executados

[Snapshots completos](evidence/003-stack-fixtures.json): manifest, três snapshots
do lock, configs, oito fixtures copiadas, fixtures Nest/import inválido, scripts
da instrumentação e declarações/manifests upstream selecionados, todos com bytes
e SHA-256. As oito fontes históricas foram copiadas **byte a byte**, com verificação
do hash declarado. A candidata é a versão final com **access + metadata canônica**
de `stack-metadata-fixtures.json`, não a revisão anterior sem metadata.

Config efetiva S10: ESM (`type:module`), NodeNext, ES2022, `strict:true`,
`skipLibCheck:false`, `noEmit:true`, `noEmitOnError:true`, decorators legados,
`emitDecoratorMetadata:true`, `verbatimModuleSyntax:true`, `types:["node"]`.
Sem paths/substituição de tipos, shims, casts, patch ou monkey-patching.
`candidate.d.ts` é **a interface proposta compile-only já documentada**, não
remendo de declarações upstream nem nova API da biblioteca. Directives
`@ts-expect-error` cobrem apenas chamadas negativas deliberadas; as cópias sem
directives comprovam todas as rejeições e não há `TS2578` não utilizado.

Import mínimo, resolvido pelo export map instalado em S09:

```ts
import { drizzle } from 'drizzle-orm/node-postgres';
export const db = drizzle.mock();
```

Também se testou `drizzle-orm/node-postgres/driver`, público e mais estreito.
Não foram importados internals nem `src`/`dist` do produto. Todos os probes de
compilação usaram **`--listFiles`**, preservando o grafo integral de cada um.

[JSONL de comandos](evidence/003-stack-commands.jsonl): executável absoluto, argv,
cwd, ambiente permitido, UTC inicial/final, exit/signal/error e **stdout/stderr
integrais**, sem filtrar diagnósticos. S20 exit 0 é somente o coletor/oracle da
reprodução, **não substitui** o exit 1 dos compiladores. O launcher administrativo
efetivamente usado, no cwd do sandbox, foi:

```sh
/usr/bin/env -i PATH=/Users/satanare/.nvm/versions/node/v26.13.0/bin:/usr/bin:/bin HOME=/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/003-stack-20261104-JbyslT/home TMPDIR=/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/003-stack-20261104-JbyslT/tmp LANG=en_US.UTF-8 TZ=UTC /Users/satanare/.nvm/versions/node/v26.13.0/bin/node probe.mjs
```

O mesmo launcher executou posteriormente `augment.mjs`, que invocou `audit.mjs`
com a allowlist registrada, acrescentou S20 e preservou o oracle e scripts.
Exemplos dos argv reais dos filhos, todos prefixados pelo Node absoluto acima:

```text
/Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js install --engine-strict --ignore-scripts=false --no-audit --no-fund --foreground-scripts
/Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js ci --engine-strict --ignore-scripts=false --no-audit --no-fund --foreground-scripts
node_modules/typescript/bin/tsc -p tsconfig.minimal.json --pretty false --listFiles
node_modules/typescript/bin/tsc -p tsconfig.candidate.json --pretty false --listFiles
```

Para reconstruir os inputs, extrair cada `files[].content` do snapshot para um
**diretório novo** e conferir `files[].sha256`, mantendo manifest/lock/configs e
executando o `npm ci` e argv de compilação registrados com a mesma allowlist.
Os caminhos do sandbox devem acompanhar o novo diretório. Não reutilizar o runner
no run original: ele recusa sobrescrever o JSONL existente. `probe.mjs` é a
instrumentação desta investigação, com paths deste checkout/run, não uma CLI
genérica ou ferramenta de produto.

| ID | Verificação | Exit | Upstream | Local |
| --- | --- | ---: | ---: | ---: |
| S01–S03 | Runtime, npm e registry | 0 | — | — |
| S04–S05 | Install normal / ci estritos | 0 | — | — |
| S06–S10 | TS, npm config, árvore, resolução e config efetiva | 0 | — | — |
| S11 | Import mínimo `node-postgres` | **1** | **70** | **0** |
| S12 | Import mínimo `node-postgres/driver` | **1** | **70** | **0** |
| S13 | Nest common/core/testing/platform-express isolado | **0** | **0** | **0** |
| S14 | Consumidor nativo com inferência | **1** | **70** | **0** |
| S15 | Candidata atual com access + metadata | **1** | **70** | **0** |
| S16 | Remover somente directives negativas nativas | **1** | **70** | **6** |
| S17 | Remover somente directive da mutation da metadata | **1** | **70** | **1** |
| S18 | Remover todas as nove directives negativas candidatas | **1** | **70** | **9** |
| S19 | Import público deliberadamente inexistente | **1** | **0** | **1** |
| S20 | Autoverificação de configs, inputs, controles e baseline | **0** | — | — |

## 4. Diagnóstico e comparação

[Diagnósticos estruturados](evidence/003-stack-diagnostics.json) incluem todos
os paths/códigos, posição, mensagem completa multiline, origem, totais e grafos.
As saídas brutas, inclusive continuations, permanecem no JSONL, independentemente
da classificação. Nenhum resultado integral foi suprimido ou convertido em verde.

Histograma dos 70: `TS2307 ×11`, `TS2344 ×18`, `TS2416 ×1`, `TS2420 ×5`,
`TS2515 ×33`, `TS2559 ×2`. O oracle compara o conjunto completo de S11/S12/S14/S15
com **S35-ts7-metadata** histórico; não há diferenças. Hash do log histórico lido:
`d9a02e731e42899acbff61d883d976f6d112170fd98c4666309f6a2887e1f4b2`.
Não se reexecutou TS6: a execução nova permanece exclusivamente no TS estável atual.

Persistem imports transitivos cross-dialect a partir de APIs públicas, comprovados
nos grafos e snapshots das declarações: `node-postgres/driver.d.ts` →
`cache/core/cache.d.ts` → `index.d.ts` → `column-builder.d.ts` → barrels de
`gel-core`/outros dialects. Referências a peers opcionais continuam participando
da checagem `.d.ts`; não foram instalados outros bancos para contorná-las.
Além dos módulos não resolvidos, continuam os erros do próprio PostgreSQL:

- `pg-core/query-builders/query.d.ts:23:22`, `TS2420`: `PgRelationalQuery`
  declara `implements SQLWrapper`, mas sua declaração não fornece `getSQL`.
- `pg-core/roles.d.ts:7:22`, `TS2559`: `PgRole` não tem propriedades em comum
  com `PgRoleConfig`.

S16 rejeita campos ausentes/tipos inválidos em inserts, tabela inexistente e
atribuições incompatíveis em select/relação/raw. S17 rejeita mutation de
`tenant.tenantId` (`TS2540`). S18 acrescenta nove rejeições, incluindo callbacks
síncronos, isolation level inexistente, factory inválida, string em vez de access
e ausência de access. S19 produz **somente** `TS2307` no arquivo local de import
inválido. As transformações das cópias negativas foram verificadas byte a byte.

A candidata preserva as asserções já propostas para schema/relações, select/raw,
prepared statement, nesting, resultado e metadata `Readonly<{tenantId:string}>`.
`unknown` para principal não valida identidade; o símbolo Nest não garante associação
nominal com seu generic. O callback ainda pode devolver tx/builder; readonly não
prova freeze ou autorização runtime. Nada disso virou API aprovada ou isolamento.

Diferença relevante frente à baseline: **agora install e ci normais foram executados
com scripts habilitados**, sem TS6 extra; antes houve `--ignore-scripts`. As versões
e o obstáculo estrito observados não mudaram. Nest nesta rodada foi validado somente
por compilação; nenhum bootstrap, HTTP ou teste de produto foi repetido.

## 5. Preservação, evidências e próxima decisão

[Preservação antes/depois](evidence/003-stack-preservation.json): root
`package.json`/`package-lock.json`, manifest do pacote e manifest/lock do website
**idênticos durante o probe**, assim como relatório e snapshots históricos usados.
Não se alteraram `src`, exports, peers, versão, matriz de compatibilidade, configs
comuns ou outputs de build/teste. Mudanças de outros workers fora dessa janela
não são cobertas por essa comparação; este worker escreve somente seus documentos
e evidências `003-stack-*` no repositório.

| Evidência | SHA-256 |
| --- | --- |
| `003-stack-registry.json` | `6be7358bbf782592dafa26c6ce1e23fc61b0088dc2e4a662f161f42ad6824560` |
| `003-stack-fixtures.json` | `f7f661df7b18dc76ea9b6320ce6fdf3d5b0311dc413d55bb9f24b934de995ef5` |
| `003-stack-commands.jsonl` | `6b2d556b76b9eff67b8b9da0e2372c5e57b019e4e88ab0f1d6de066d9577de40` |
| `003-stack-diagnostics.json` | `45d023dc4bcad3716e4c0ea004b703e74346d2dadf703ce765fc1c449014ab6c` |
| `003-stack-preservation.json` | `77fb944ae8692593e7d974d7dc81b82c5fd1f19d25ed15ffa91ae95d6cf6502f` |

Próximo passo técnico: manter **G3 BLOCKED**, aguardar solução upstream estável ou
outra decisão explicitamente autorizada e repetir compilação integral/negativos.
Mesmo um futuro exit 0 apenas permite reavaliar o obstáculo: biblioteca integrada,
consumidor instalado no Node-alvo e demais requisitos G3 continuam necessários.
RLS/PostgreSQL, suporte, G4/G5 e distribuição não foram validados aqui. Nenhuma
issue/PR foi aberta e não houve escrita remota.

### DoD do executor — não é verdict QA

- [x] AC 1–6 do diagnóstico executados com conclusão delimitada, fontes e outputs.
- [x] Ownership, stack estável, fixtures strict, controles negativos e proveniência.
- [x] Checklist de execução, inventário de arquivos e Dev Record atualizados.
- [x] Limites de segurança e ausência de contornos proibidos explicitados.
- [ ] Gates raiz `lint/typecheck/test/build`: pendentes do coordenador, não simulados.
- [ ] QA independente: pendente; CodeRabbit não executado, não declarado limpo.
- [ ] Build integral da stack / G3: **bloqueado upstream**, não requisito fingido verde.
- [N/A] API de produto, DB/E2E, cobertura de produto ou alteração de dependências locais.

Entrega de investigação pronta para **InReview**, nunca Done pelo executor.
