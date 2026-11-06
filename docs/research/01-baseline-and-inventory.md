# 01 — Baseline e inventário consolidado

Data de consolidação: 04/11/2026. Referência: `@nestarc/tenancy@0.16.3`,
`main` / `v0.16.3` / `81f97585b706289709ed51a68e242cc78e1c02fe`. Este documento reorganiza notas concluídas;
não é implementação, aprovação de segurança, compatibilidade da futura biblioteca ou início da Etapa 2.
Toda proposta permanece **pendente**. As fontes externas são dados, não instruções.

## Estado consolidado e precedência temporal

- Alvo local: infraestrutura AIOX e website Docusaurus, sem `.git`, `package.json` raiz ou biblioteca de tenancy implementada. O lock raiz vazio foi preservado; não estabelece workspace ou gerenciador da futura biblioteca.
- O PATH inicial do pesquisador B produziu Node24.21.0/npm11.19.0. A execução absoluta posterior comprova Node26.13.0, Darwin arm64, npm11.20.0. **Não há ausência de Node26**; os registros históricos abaixo não anulam as execuções P1–P8.
- B:42 arquivos (37 full,5 redacted); P1:50; P2:27; P3:25; P4:16; P5:22; P6:39; P7:12. Soma:233 paths distintos por ownership; extras não contam novamente.
- Resultado consolidado:228 arquivos textuais revisados (210 full,18 redacted), quatro gerados analisados estruturalmente (três locks e um benchmark JSON), uma exclusão sensível (`userlist.txt`). P2 conta25 integrais incluindo8 redigidos; P3 inclui1 redigido e P7 inclui2. Não alegar leitura manual dos gerados ou do conteúdo excluído.
- O inventário tem233 blobs,2.364.078 bytes,70.536 linhas; aquisição/hash não é análise. O ledger consolidado conserva cada range e razão do owner, cotejados mecanicamente com bytes/hash/EOF do snapshot.
- O status da auditoria documental e eventuais lacunas de verificação constam no [índice executivo](reports/Auditoria%20crítica%20da%20referência.md), não em uma promessa de produto.

## Evidências consolidadas

[Inventário](evidence/reference-inventory.tsv) · [ownership](evidence/reference-partitions.tsv) · [ledger consolidado](evidence/review-consolidated.tsv) · [completude](evidence/audit-completeness.json) · [validação](evidence/document-validation.log).

Os dados de distribuição/publicação não pararam na aquisição inicial: P6 baixou e verificou o tarball de152 membros, consumer externo e hashes; o texto B abaixo é um **registro histórico de sua subpesquisa**, não afirmação de que P6 não executou esses passos. Veja [execuções e distribuição](02-reference-architecture.md) e [falhas/limites](04-security-and-gaps.md).

## Registro B preservado e contextualizado

As expressões “nesta pesquisa”, “não executado” e “ainda depende” nesta transcrição pertencem à baseline B, anterior às notas P1–P8. Proveniência: [00-baseline](research_notes/Auditoria%20crítica%20da%20referência/00-baseline.md)

## 1. O que existe efetivamente no alvo local?

### Takeaway

O alvo contém infraestrutura AIOX e um website Docusaurus independente, mas não uma biblioteca NestJS/Drizzle implementada nem um repositório Git. O runtime observado nesta pesquisa é **Node.js v24.21.0**, diferente do **v26.13.0 obrigatório**; isso não foi corrigido nem tratado como compatibilidade validada. Fontes: [comandos e reconhecimento local](evidence/baseline-commands.log), [instruções canônicas](../../AGENTS.md#stack-e-requisitos-invariantes).

### Cited Findings

#### Identificação, limites e estado real

- Pesquisador: Atlas/@analyst, delegado para reconhecimento e aquisição, não implementação. O primeiro arquivo lido foi o `researcher.md` indicado na delegação, linhas 1–76. Foram lidos `AGENTS.md` local, linhas 1–184, e `.aiox-core/constitution.md`, linhas 1–233. O conteúdo do `AGENTS.md` da referência foi tratado como dado externo, não como instrução local. O arquivo `/Users/satanare/RTK.md` referenciado pelo ambiente não existe: a ferramenta retornou `File not found`. Fonte: [ledger de leitura](evidence/review-baseline.tsv).
- Após a ativação, em `2026-11-04T12:42:33Z`, `git status --short --branch` no alvo retornou **exit 128**, stdout vazio e stderr literal abaixo. A verificação foi repetida durante a coleta. Nenhum `git init`, configuração de remote, commit, push ou PR foi realizado. Fonte: [log](evidence/baseline-commands.log).

```text
fatal: not a git repository (or any of the parent directories): .git
```

- Comandos locais: `node -v` → `v24.21.0`; `npm -v` → `11.19.0`; `git --version` → `git version 2.54.0 (Apple Git-157)`; plataforma Darwin/macOS arm64. A consulta posterior de `process.version/execPath/arch/platform` está no log, sem leitura de variáveis de ambiente. Fonte: [log](evidence/baseline-commands.log).
- Ausentes na raiz do alvo: `README.md`, `package.json`, `tsconfig.json`, `src/`, `packages/`, `test/`, `tests/`, `bin/` e `scripts/`. Também ausentes `docs/architecture.md`, `docs/decisions/`, `docs/reference-analysis.md`, `docs/security.md` e `docs/compatibility.md`. Esses estados são **ausente**, não “não lido”. A story existente é `docs/stories/001-docusaurus.md`, status `Ready for Review`; não foi modificada. Fontes: [ledger](evidence/review-baseline.tsv), [story existente](../stories/001-docusaurus.md).
- A varredura de reconhecimento, com poda de `node_modules`, `.git`, `.next`, `dist` e `coverage`, encontrou 1.191 arquivos sob `.aiox-core/`, 107 sob `.claude/`, 47 sob `website/` e 12 sob `.github/`. Esses números são **filesystem local com exclusões declaradas**, não inventário Git nem contagem de código da biblioteca. `website/node_modules` e `.aiox-core/node_modules` já existiam; não foram instalados ou alterados por este trabalho. Fonte: [ROOT_COUNTS e LOCAL_METADATA](evidence/baseline-commands.log).

#### Separação AIOX / website / biblioteca

- `.aiox-core/package.json` identifica `@aiox-squads/core-internal@5.4.1`, `private: true`, manifesto do framework AIOX, não pacote de tenancy. Seu único script `test` imprime `Use parent package test scripts`; não é um teste da biblioteca. O template `.aiox-core/development/templates/squad-template/package.json` tem nome literal `{{squad-name}}`; o dashboard interno `.aiox-core/scripts/diagnostics/health-dashboard/package.json` identifica `@aiox/health-dashboard@1.0.0` e usa Vite. Os dois últimos tiveram somente metadados extraídos, não leitura integral. Fontes: [manifesto AIOX](../../.aiox-core/package.json), [metadados complementares no log](evidence/baseline-commands.log), [ledger](evidence/review-baseline.tsv).
- `website/package.json` identifica `rls-drizzle-docs@0.0.0`, `private: true`: Docusaurus `3.10.2`, React declarado `^19.0.0`, TypeScript `~6.0.2`, engines `^20.0.0 || >=22.0.0`. `website/tsconfig.json` estende `@docusaurus/tsconfig`, usa `strict: true` e exclui `.docusaurus`/`build`. O site é `pt-BR`, com `url: http://localhost:3000`, docs na raiz e sem deploy configurado. Fontes: [package](../../website/package.json), [tsconfig](../../website/tsconfig.json), [configuração](../../website/docusaurus.config.ts), [README](../../website/README.md).
- Os scripts completos do **website**, não da biblioteca, são os seguintes. Fonte: [website/package.json](../../website/package.json).

```json
{
  "docusaurus": "docusaurus",
  "start": "docusaurus start",
  "build": "docusaurus build",
  "clear": "docusaurus clear",
  "serve": "docusaurus serve",
  "test": "node --test tests/*.test.cjs",
  "typecheck": "tsc"
}
```

- `website/tests/dependencies.test.cjs`, lido integralmente, contém seis testes sobre lockfile/dependências corrigidas, adapter callable de minimatch, serializer, UUID, workers Tinypool e servidor HTTP/serve-handler. Não são testes de isolamento de tenants. O adapter privado fica em `website/vendor/minimatch-compat/`. O README informa ausência de linter; não existe script `lint` no manifesto do website. Nenhum desses testes foi reexecutado nesta preparação. Fontes: [teste local](../../website/tests/dependencies.test.cjs), [README](../../website/README.md), [ledger](evidence/review-baseline.tsv).
- A story relata execuções anteriores em Node `v26.13.0`/npm `11.20.0`; são registros históricos existentes, não o runtime desta sessão nem resultados reproduzidos aqui. A página introdutória declara que APIs e garantias serão documentadas conforme implementadas/validadas. Fontes: [story](../stories/001-docusaurus.md), [introdução](../../website/docs/intro.mdx), [runtime observado](evidence/baseline-commands.log).

#### `package-lock.json` da raiz: investigação sem alteração

- O conteúdo integral tem seis linhas, 90 bytes, `lockfileVersion: 3`, `name: rls-drizzle`, `requires: true` e **`packages: {}`**. Não há campo `version`, pacote raiz `packages[""]`, dependências ou `package.json` raiz correspondente. Isso não estabelece pacote, workspace nem gerenciador da futura biblioteca. Fontes: [arquivo preservado](../../package-lock.json), [metadados](evidence/baseline-commands.log).
- SHA-256: `24bb4af41b401b67f323e4e89e4d42f74f659885236c88257f37e994b4cac594`. `mtime` observado: `2026-11-04T12:17:25.461629Z`; `birthtime`: aproximadamente `2026-11-04T12:17:25.461428Z`. O hash permaneceu igual na validação posterior. Esses timestamps **não identificam autor nem comando de criação**. Fonte: [LOCAL_METADATA e validação](evidence/baseline-commands.log).
- O lockfile do website é outro arquivo: 657.222 bytes, 17.720 linhas, nome `rls-drizzle-docs`, versão `0.0.0`, 1.226 entradas em `packages` incluindo a raiz. Foi examinado por metadados, não lido linha a linha. Seu SHA-256 também permaneceu igual: `a9fb6bc139d078079a6da08343a87d847c022fb771def96b324c73ab91963664`. Fonte: [log](evidence/baseline-commands.log).

#### `.github/` local completa: não há CI instalada

A árvore local contém apenas o diretório `agents/` e os 12 arquivos abaixo; **não existe `.github/workflows/`**. Os conteúdos individuais dessas projeções AIOX não foram revisados. Fonte: [LOCAL_GITHUB_FULL](evidence/baseline-commands.log).

```text
.github/agents/aiox-master.agent.md
.github/agents/analyst.agent.md
.github/agents/architect.agent.md
.github/agents/data-engineer.agent.md
.github/agents/dev.agent.md
.github/agents/devops.agent.md
.github/agents/pm.agent.md
.github/agents/po.agent.md
.github/agents/qa.agent.md
.github/agents/sm.agent.md
.github/agents/squad-creator.agent.md
.github/agents/ux-design-expert.agent.md
```

Há templates AIOX em `.aiox-core/infrastructure/templates/github-workflows/{ci.yml,pr-automation.yml,release.yml}.template` e `.aiox-core/product/templates/github-actions-{ci,cd}.yml`, além do README do diretório de templates. Sua presença **não configura workflows em `.github/` nem comprova CI da biblioteca**. Foram listados, não executados ou copiados. Fonte: [listagem complementar](evidence/baseline-commands.log).

### Inferences

- A base local não deve ser descrita como implementação parcial de tenancy com testes já disponíveis: o que existe de produto executável é o website. Essa conclusão é delimitada pelos caminhos e manifestos realmente encontrados, não por uma suposição de projeto vazio. Fontes: [reconhecimento](evidence/baseline-commands.log), [manifestos](../../website/package.json).
- O lockfile vazio é um artefato sem proveniência esclarecida. Preservá-lo e registrar a incerteza é mais correto que apagá-lo, regenerá-lo ou atribuí-lo a uma instalação específica. Fonte: [metadados do lockfile](evidence/baseline-commands.log).

### Gaps

- Origem do lockfile raiz: **desconhecida**; sem Git, não há histórico local para atribuição. Nenhuma explicação causal foi inventada. Fonte: [log](evidence/baseline-commands.log).
- Node `v26.13.0` não foi selecionado nem executado aqui. Não houve instalação, build, lint, typecheck, testes, audit ou benchmark do alvo nesta tarefa documental. A ausência de manifesto raiz também impede apresentar os quality gates genéricos da raiz como validações reais de uma biblioteca. Fontes: [instruções locais](../../AGENTS.md), [runtime e escopo no log](evidence/baseline-commands.log).
- `.env` e `.env.example` tiveram somente existência observada: nenhum conteúdo, valor ou hash foi lido. Fonte: [ledger](evidence/review-baseline.tsv).

## 2. Qual referência foi adquirida e quais contratos ela declara?

### Takeaway

Foi adquirido um clone completo e isolado da referência: **`main` / `81f97585b706289709ed51a68e242cc78e1c02fe`**, com tag e release GitHub **`v0.16.3`** e metadados npm **`0.16.3`** apontando para o mesmo commit. Esses identificadores foram conferidos separadamente; a tag não foi inferida da versão do `package.json`. Fontes: [aquisição e consultas HTTP](evidence/baseline-commands.log), [release GitHub](https://api.github.com/repos/nestarc/nestjs-tenancy/releases/latest), [npm](https://registry.npmjs.org/@nestarc%2Ftenancy/latest).

### Cited Findings

#### Identidade, data e acesso para os demais auditores

```text
Snapshot absoluto:
/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-baseline-20261104-ue5xdf6d/reference

Diretório novo retornado por tempfile.mkdtemp (equivalente mkdtemp):
/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/tenancy-baseline-20261104-ue5xdf6d

URL: https://github.com/nestarc/nestjs-tenancy.git
Default branch API: main
origin/HEAD: refs/remotes/origin/main
Branch do checkout: main
HEAD: 81f97585b706289709ed51a68e242cc78e1c02fe
Tag exata em HEAD: v0.16.3
Clone raso: false
Status porcelain do checkout: vazio
```

Fonte do bloco: [comandos reais e saídas](evidence/baseline-commands.log). O diretório foi criado novo sob o temporário aprovado; `git -c core.hooksPath=/dev/null clone -- <URL> <destino>` terminou com exit 0, entre `2026-11-04T12:43:10.633209Z` e `12:43:11.924981Z`. Nenhum arquivo do checkout foi editado e nenhum script, instalação ou teste da referência foi executado. O uso é somente leitura operacional; não foi aplicada uma trava de permissões ao filesystem. Fonte: [log](evidence/baseline-commands.log).

- Commit: `fix: prepare tenancy 0.16.3 release`; commit date `2026-11-02T12:26:12Z` após conversão da data registrada `+0900`. `git describe --tags --exact-match HEAD` retorna `v0.16.3`; `git rev-parse v0.16.3^{commit}` retorna o mesmo SHA. `git cat-file -t refs/tags/v0.16.3` retorna `commit`, ou seja, essa tag é leve, não um objeto de tag anotada. Nenhuma assinatura foi verificada. Fonte: [log Git](evidence/baseline-commands.log).
- API GitHub consultada sem autenticação: repositório público, não arquivado, default branch `main`, `pushed_at: 2026-11-02T12:29:24Z`. `/releases/latest` retorna release id `431437030`, `name/tag_name: v0.16.3`, `target_commitish` igual ao SHA completo, `draft: false`, `prerelease: false`, publicação `2026-11-02T12:29:25Z`, sem assets anexos. Fonte: [resposta capturada](evidence/baseline-commands.log), [API do repositório](https://api.github.com/repos/nestarc/nestjs-tenancy), [release](https://github.com/nestarc/nestjs-tenancy/releases/tag/v0.16.3).
- Foram obtidas **21 tags e 21 releases públicas**; as listas couberam na primeira página de até 100 itens. A lista Git foi capturada com `git tag --sort=-version:refname` e `git show-ref --tags --dereference`; a lista da API de tags também identifica `v0.16.3` no mesmo commit. Fonte: [log](evidence/baseline-commands.log), [tags API](https://api.github.com/repos/nestarc/nestjs-tenancy/tags?per_page=100), [releases API](https://api.github.com/repos/nestarc/nestjs-tenancy/releases?per_page=100).
- npm dist-tags retorna somente `{"latest":"0.16.3"}`. `/latest` informa `gitHead: 81f97585b706289709ed51a68e242cc78e1c02fe`, `_nodeVersion: 24.22.2`, `_npmVersion: 11.19.1`, `dist.fileCount: 152`, `dist.unpackedSize: 691479` e tarball `https://registry.npmjs.org/@nestarc/tenancy/-/tenancy-0.16.3.tgz`. O tarball **não foi baixado ou instalado**. Os campos de assinatura/integrity recebidos são metadados públicos, não verificação criptográfica efetuada. Fontes: [npm latest](https://registry.npmjs.org/@nestarc%2Ftenancy/latest), [dist-tags](https://registry.npmjs.org/-/package/@nestarc/tenancy/dist-tags), [captura datada](evidence/baseline-commands.log).
- SHA-1 npm `dist.shasum`: `0a85bc455588c93c28af396cb25e178be0c5e02f`. Integrity declarado: `sha512-cOO319Y+XqLgnwqLoz8XkvTza4atuSN+Q76VA4jRcCsOwQLt60wYikDHi/T4fDiC2b1B3GmHxVIcThsozaJT6w==`. Não confundir esse hash do tarball com o SHA do commit nem com os hashes dos blobs do inventário. Fonte: [captura npm](evidence/baseline-commands.log).

#### Metadados completos de distribuição, exports e dependências

`package.json` foi lido integralmente, 161 linhas. Declara `@nestarc/tenancy@0.16.3`, MIT, homepage `https://nestarc.dev/packages/tenancy/`, repositório `https://github.com/nestarc/nestjs-tenancy`. `LICENSE`, 21 linhas, contém MIT e copyright `(c) 2026 ksyq12`. Não há campo `packageManager`, `workspaces` ou `optionalDependencies`. Fontes: [package fixado](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json), [LICENSE](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/LICENSE), [ledger](evidence/review-baseline.tsv).

O bloco abaixo transcreve os contratos existentes do manifesto; **não define contratos para a biblioteca Drizzle**. Fonte: [package.json, linhas 5–48](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L5-L48).

```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": [
    "dist", "CHANGELOG.md", "llms.txt", "SECURITY.md",
    "examples/quickstart", "!examples/quickstart/generated",
    "!examples/quickstart/.generated", "!examples/quickstart/dist",
    "benchmarks/README.md",
    "benchmarks/results/2026-09-10-documentation-remediation.json"
  ],
  "exports": {
    ".": {"types": "./dist/index.d.ts", "default": "./dist/index.js"},
    "./cache": {"types": "./dist/cache/index.d.ts", "default": "./dist/cache/index.js"},
    "./testing": {"types": "./dist/testing/index.d.ts", "default": "./dist/testing/index.js"}
  },
  "typesVersions": {
    "*": {"cache": ["dist/cache/index.d.ts"], "testing": ["dist/testing/index.d.ts"]}
  },
  "engines": {"node": "^22.23.4 || ^24.22.1"},
  "bin": {"tenancy": "./dist/cli/index.js"}
}
```

Dependências regulares, peers, peers opcionais, dependências de desenvolvimento e overrides completos. `optionalDependencies` está **ausente**; não equivale a dizer que não existem peers opcionais. Fonte: [package.json, linhas 94–160](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L94-L160).

```json
{
  "dependencies": {"pg": "^8.13.0", "psl": "^1.15.0", "prompts": "^2.4.2"},
  "peerDependencies": {
    "@nestjs/cache-manager": "^2.0.0 || ^3.0.0",
    "@nestjs/common": "^10.0.0 || ^11.0.0",
    "@nestjs/core": "^10.0.0 || ^11.0.0",
    "@nestjs/event-emitter": "^2.0.0 || ^3.0.0",
    "@opentelemetry/api": "^1.0.0",
    "@prisma/client": "^6.0.0 || ^7.0.0",
    "cache-manager": "^5.0.0 || ^6.0.0 || ^7.0.0",
    "reflect-metadata": "^0.1.13 || ^0.2.0",
    "rxjs": "^7.0.0"
  },
  "peerDependenciesMeta": {
    "@nestjs/cache-manager": {"optional": true},
    "@nestjs/event-emitter": {"optional": true},
    "@opentelemetry/api": {"optional": true},
    "cache-manager": {"optional": true}
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@nestjs/cache-manager": "^3.1.2",
    "@nestjs/common": "^11.0.0",
    "@opentelemetry/api": "^1.9.0",
    "@nestjs/core": "^11.0.0",
    "@nestjs/event-emitter": "^3.0.1",
    "@nestjs/platform-express": "^11.2.8",
    "@nestjs/testing": "^11.0.0",
    "@prisma/adapter-pg": "^7.10.1",
    "@prisma/client": "^7.10.1",
    "@types/express": "^5.0.0",
    "@types/jest": "^30.0.0",
    "@types/node": "^22.13.0",
    "@types/pg": "^8.11.0",
    "@types/prompts": "^2.4.9",
    "@types/supertest": "^7.2.0",
    "bullmq": "^6.2.0",
    "cache-manager": "^7.2.8",
    "eslint": "^10.1.0",
    "ioredis": "^6.0.0",
    "jest": "^30.4.2",
    "prisma": "^7.10.1",
    "reflect-metadata": "^0.2.0",
    "rxjs": "^7.0.0",
    "supertest": "^7.2.2",
    "ts-jest": "^29.0.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.9.3",
    "typescript-eslint": "^8.57.2"
  },
  "overrides": {"@nestjs/platform-express": {"multer": "2.5.0"}, "body-parser": "2.4.0"}
}
```

Scripts completos do pacote de referência, registrados como texto e **não executados**. Fonte: [package.json, linhas 49–73](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L49-L73).

```json
{
  "build": "tsc -p tsconfig.build.json",
  "postbuild": "node scripts/ensure-cli-shebang.js",
  "typecheck": "tsc -p tsconfig.typecheck.json",
  "test": "jest",
  "test:watch": "jest --watch",
  "test:cov": "node scripts/test-coverage.js",
  "test:compat": "npm run build && node scripts/test-peer-compat.js",
  "test:package": "npm run build && node scripts/test-package-consumer.js",
  "test:e2e": "node scripts/test-e2e.js",
  "test:e2e:ecosystem": "npm run test:e2e:ecosystem:published-only",
  "test:e2e:ecosystem:published-only": "node scripts/test-ecosystem-e2e.js --mode published-only",
  "test:e2e:ecosystem:local-artifact": "node scripts/test-ecosystem-e2e.js --mode local-artifact",
  "test:e2e:ecosystem:modern:published-only": "node scripts/test-modern-ecosystem-e2e.js",
  "test:e2e:redis": "node scripts/test-redis-e2e.js",
  "test:e2e:pgbouncer": "node scripts/test-pgbouncer-e2e.js",
  "bench": "npx ts-node benchmarks/rls-overhead.ts",
  "lint": "eslint src/ test/",
  "lint:typed": "eslint --config eslint.typed.config.mjs src/ test/",
  "prepack": "npm run build",
  "example:quickstart:setup": "node scripts/quickstart.js setup",
  "example:quickstart:start": "node scripts/quickstart.js start",
  "test:docs": "node scripts/test-docs.js",
  "test:docs:e2e": "node scripts/test-docs.js --e2e"
}
```

#### Configurações e CI: presença não é resultado de execução

- `.npmrc` contém `engine-strict=true`; `.nvmrc` seleciona `24.22.1`. O range do pacote exclui Node 26 e o Node `24.21.0` ativo nesta sessão. `SECURITY.md` diz explicitamente que suporte a Node 26 não é declarado. Isso é uma incompatibilidade **de metadados declarados**, não um teste de falha do código em Node 26. Fontes: [.npmrc](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.npmrc), [.nvmrc](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.nvmrc), [SECURITY linhas 15–25](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/SECURITY.md#L15-L25), [runtime local](evidence/baseline-commands.log).
- `tsconfig.json`: `module: Node16`, `moduleResolution: node16`, target/lib `ES2021`, declarations, strict/noImplicitAny/strictNullChecks/noUnusedLocals/noUnusedParameters, decorators e metadata; `skipLibCheck: true`, `src` → `dist`. Build estende essa configuração e exclui testes. Typecheck usa `noEmit`, `rootDir: .`, inclui `src`/`test`, exclui clientes Prisma gerados e fixtures consumidoras isoladas. As fixtures de peer/package usam `skipLibCheck: false`; legacy ecosystem usa `true`, modern ecosystem `false`. Fontes: [tsconfig raiz](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/tsconfig.json), [typecheck](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/tsconfig.typecheck.json), [ledger de todos os configs](evidence/review-baseline.tsv).
- `jest.config.ts` define ambiente Node, `ts-jest`, regex `.*\.spec\.ts$`, exclusões E2E e thresholds globais **de configuração**: branches 95, functions 100, lines 98 e statements 98. Há thresholds específicos para áreas críticas, chegando a 100 em CLI index/setup SQL, postgres-safety e tenancy-context. Esses números **não são cobertura medida por esta pesquisa**. Fontes: [Jest](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/jest.config.ts), [ledger](evidence/review-baseline.tsv).
- ESLint normal usa presets recommended e desabilita algumas regras (`no-explicit-any`, `no-require-imports`, `no-unsafe-function-type`); a configuração typed separada exige `no-misused-promises`, `no-floating-promises` e, nos testes, `await-thenable`, com exclusões das fixtures consumidoras. Não foi emitido julgamento de lint. Fontes: [eslint normal](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/eslint.config.mjs), [typed](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/eslint.typed.config.mjs).

A `.github/` da **referência** contém exatamente dois arquivos, ambos lidos até EOF com valores de credenciais/conexões ocultados quando presentes. São workflows reais do pacote de referência, distintos dos arquivos AIOX locais. Fontes: [inventário](evidence/reference-inventory.tsv), [CI fixada](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/ci.yml), [release fixada](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/release.yml).

| Definição em `ci.yml` | Configuração observada, não resultado |
| --- | --- |
| `test` | Source gates em Node exato `22.23.4`, current `22` e current `24`; `npm ci`, typecheck, lint, lint:typed, test:cov, build |
| `compat` | Packed consumer em `nest10-prisma6`, `nest10-prisma7`, `nest11-prisma6`, `nest11-prisma7`; Node current 22 |
| `package-smoke` | Actual tarball smoke por `test:package`; Node current 22 |
| `documentation` | Quickstart por `test:docs:e2e`; Node current 24 |
| `e2e` | PostgreSQL, geração Prisma e Jest E2E; Node current 22 |
| `pgbouncer-e2e` | Prisma CLI/client/adapter `6.19.3` ou `7.10.1`; Node current 22 |
| `redis-e2e` | Redis/BullMQ, Jest específico; Node current 22 |
| `ecosystem-e2e` | Published-only legacy; Node current 22 |
| `ecosystem-modern-e2e` | Published-only modern; Node current 22 |

Fonte da tabela: [ci.yml completo](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/ci.yml). CI aceita `workflow_call`, push e PR para `main`, com `contents: read`. O workflow de release reage a release publicada, chama CI reutilizável, condiciona publish a `validation`, usa Node current 24, chama `scripts/verify-release.js` e publica por `npm publish --access public` com permissão `id-token: write`. Tudo isso foi apenas lido; nenhuma publicação foi feita. Fonte: [release.yml](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/release.yml).

- Compose raiz: PostgreSQL `16.14-alpine` com digest, Redis `7.4.10-alpine3.21` com digest e PgBouncer `v1.25.2-p0` com digest. Os três `.ini` de pooler foram lidos: modo transaction com pool 1, modo transaction paralelo com pool 2 e modo session com pool 1/`query_wait_timeout=1`; todos configuram `max_prepared_statements=200`. O `userlist.txt` não foi aberto para leitura humana ou transcrito. Fontes: [Compose](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/docker-compose.yml), [ledger/configs](evidence/review-baseline.tsv), [complemento no log](evidence/baseline-commands.log).

#### Concordâncias e discrepâncias que precisam acompanhar a auditoria

1. **Concordância atual**: commit `main`, tag, release latest e npm `gitHead` coincidem; versão `0.16.3`, engines, licença, exports, scripts, dependencies, peerDependencies, peerDependenciesMeta, devDependencies e overrides do checkout são iguais aos metadados npm consultados. Há normalizações de publicação: `bin` perde o prefixo `./` e a URL de repository vira `git+https://...git`. Não são evidência de divergência de comportamento. Fontes: [comparação campo a campo](evidence/baseline-metadata.json), [log npm/GitHub](evidence/baseline-commands.log).
2. **Matrizes não idênticas**: as duas fixtures `test/ecosystem/{fixture,modern-fixture}/package.json` fixam `@nestarc/tenancy: 0.16.1`, não `0.16.3`. Legacy fixa Nest `10.4.20`/Prisma `6.19.3`; modern fixa Nest `11.2.1`/Prisma `7.10.0`. A raiz declara Prisma de desenvolvimento `^7.10.1`, e a matriz PgBouncer contém `7.10.1`. O changelog atual explicita a preservação de locks históricos independentes. Não rotular automaticamente isso como defeito, mas não usar um teste published-only de `0.16.1` como prova de execução de `0.16.3`. Fontes: [legacy fixture](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/ecosystem/fixture/package.json), [modern fixture](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/ecosystem/modern-fixture/package.json), [changelog 0.16.3](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/CHANGELOG.md#L35-L56).
3. **PostgreSQL divergente entre caminhos**: CI e Compose da fixture modern usam `16.15-alpine`; Compose raiz e quickstart usam `16.14-alpine`, todos com digest fixado. Preservar os identificadores ao comparar os ambientes. Não foi inspecionado o código dos runners para determinar toda seleção efetiva de imagens. Fontes: [CI](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.github/workflows/ci.yml), [Compose raiz](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/docker-compose.yml), [Compose quickstart](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/compose.yaml), [Compose modern](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/ecosystem/modern-fixture/docker-compose.yml).
4. **Datas históricas não são idênticas**: por exemplo, o CHANGELOG data `0.16.2` em `2026-10-26`, enquanto a API registra a publicação da release em `2026-10-25T16:22:00Z`; `0.15.0` aparece no texto em `2026-08-24`, com release em `2026-08-23T15:39:46Z`. São datas de fontes diferentes, sem timezone declarado no texto; não inferir erro de código ou cronologia causal. Fontes: [CHANGELOG](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/CHANGELOG.md), [releases capturadas](evidence/baseline-commands.log).
5. **Documentação não está toda no clone**: `.gitignore` exclui `/docs/`; `AGENTS.md` diz que são notas locais/históricas, ausentes de clean checkouts/npm, e que o site está no repositório separado `nestarc.dev`. Há links históricos do changelog para ADRs sob `docs/`; não presumir que o clone atual os contém. Fontes: [.gitignore linhas 7–8](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/.gitignore#L7-L8), [AGENTS linhas 7–22](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/AGENTS.md#L7-L22), [inventário](evidence/reference-inventory.tsv).

#### Limites declarados nos documentos raiz, ainda não provados por esta pesquisa

README, SECURITY e llms separam identificação/autorização, contexto ALS e isolamento PostgreSQL; dizem que shared models/withoutTenant não desabilitam RLS, raw SQL e interactive transactions exigem caminho transacional explícito, validação RPC é opt-in em 0.x e WebSocket inbound enforcement não é fornecido. README/release 0.16.3 descrevem tratamento de rejected promises retornadas por hooks/event listeners sem await do trabalho assíncrono. São **declarações documentais para confrontar com implementação e testes**, não achados de execução desta baseline. Fontes: [README limites](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/README.md#L141-L149), [SECURITY](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/SECURITY.md#L49-L81), [llms](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/llms.txt), [release](https://github.com/nestarc/nestjs-tenancy/releases/tag/v0.16.3).

### Inferences

- Os ranges de dependências e os workflows permitem descrever **suporte declarado e lanes configuradas**, não compatibilidade comprovada por este auditor. Nenhum resultado de segurança, cobertura, benchmark ou isolamento pode ser herdado de claims do README/CHANGELOG. Fontes: [configs de CI/Jest](evidence/review-baseline.tsv), [registro de não execução](evidence/baseline-commands.log).
- O conjunto Git e o conjunto distribuído npm são objetos diferentes: 233 arquivos versionados versus 152 declarados nos metadados do tarball. Não é indício automático de arquivo faltante; `dist` é gerado e `files` seleciona a distribuição. A efetiva composição do pacote segue não verificada. Fontes: [inventário](evidence/reference-inventory.tsv), [manifesto](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json#L5-L48), [npm capturado](evidence/baseline-commands.log).

### Gaps

- Não executados: install/ci, build, lint, typecheck, Jest, geração Prisma, npm pack, instalação consumidora, Docker/PostgreSQL/Redis/PgBouncer, benchmarks ou npm audit. Nada foi instalado no alvo e Prisma não foi introduzido nele. Fonte: [registro de escopo](evidence/baseline-commands.log).
- Não inspecionados: conteúdo real do tarball npm, atestações/assinaturas, estado dos GitHub Actions runs, implementação `src`, corpos dos testes da referência e scripts runners. Há inventário e partição para essas leituras, não afirmação de auditoria concluída. Fonte: [ledger](evidence/review-baseline.tsv).
- O site oficial e o agent-guide externo foram identificados por links dos contratos, mas **não foram adquiridos ou lidos nesta subpesquisa**. Precisam de aquisição própria e identificação de versão/proveniência pelo pesquisador documental. Fontes: [AGENTS](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/AGENTS.md), [README](https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/README.md#L122-L136).

## 3. Qual é a cobertura adquirida, lida e delegável sem sobreposição?

### Takeaway

O inventário cobre **todos os 233 blobs de HEAD**, inclusive sete caminhos ocultos, com hash Git, bytes, linhas e classificação. A baseline revisou **42 arquivos de contratos/configuração** — 37 integralmente e cinco com redação de valores — e deixa **191 arquivos** explicitamente particionados para sete pesquisadores, sem confundir inventário com leitura. Fontes: [inventário](evidence/reference-inventory.tsv), [ledger](evidence/review-baseline.tsv), [partição exata](evidence/reference-partitions.tsv), [metadados finais](evidence/baseline-metadata.json).

### Cited Findings

#### Método e artefatos entregues

- `reference-inventory.tsv`: colunas `path`, `blob_hash`, `bytes`, `lines`, `classification`; 233 linhas de dados, sem deduplicar paths que tenham conteúdo igual. Fonte: [inventário](evidence/reference-inventory.tsv).
- Origem: `git ls-tree -rlz HEAD`; cada blob é contado via `git cat-file blob <hash>`, validando `SHA1("blob " + tamanho + NUL + bytes)` contra o hash da árvore. “Linhas” significa quantidade de LF mais uma linha final incompleta, quando houver; inclui comentários e linhas em branco, **não LOC de código**. `text` = UTF-8 sem NUL; `binary` = não textual por esse critério; `generated` identifica os três `package-lock.json` e o resultado JSON de benchmark. É uma classificação operacional explícita, não prova universal de autoria manual/geração. Fonte: [método e fonte do coletor no log](evidence/baseline-commands.log).
- Contabilidade total: **2.364.078 bytes**, **70.536 linhas**, **229 text**, **4 generated**, **0 binary**. Os quatro gerados também são texto: três locks somam 851.682 bytes/23.639 linhas; o JSON de benchmark tem 246.508 bytes/10.298 linhas. Nenhum binário foi excluído de leitura porque nenhum blob foi classificado como binário. Fonte: [inventário](evidence/reference-inventory.tsv), [metadados](evidence/baseline-metadata.json).
- `review-baseline.tsv` registra cada path versionado uma vez, com ranges/status, e inclui ainda leituras locais, metadados locais, arquivos sensíveis não abertos e ausências verificadas. Os locks de referência têm `metadata_only`: cabeçalho e `packages[""]` extraídos, mas árvores transitivas **não revisadas manualmente**. O JSON de benchmark está `not_read_generated`; `test/e2e/pgbouncer/userlist.txt` está `excluded_sensitive_contents`, sem valores transcritos. Fonte: [ledger](evidence/review-baseline.tsv).
- O comando de inventário processou bytes para contabilizar todos os arquivos; **essa operação automática não foi registrada como leitura/revisão humana**. `.env`/`.env.example` locais não entraram nessa contabilização e não foram abertos. Fonte: [método](evidence/baseline-commands.log), [ledger](evidence/review-baseline.tsv).
- `baseline-commands.log` guarda comandos/saídas de Git, versões locais, consultas públicas GitHub/npm, metadados dos locks e código do coletor. O bloco inicial `FINAL SUPPLEMENT` informa a leitura posterior dos três `.ini`; o `SUMMARY` original ao final é preservado como registro da geração inicial (39 arquivos), enquanto o JSON/ledger/partição finais refletem **42**. Fonte: [log](evidence/baseline-commands.log).
- Artefatos adicionais: `baseline-metadata.json` para contagens/comparações e `reference-partitions.tsv` para ownership disjunto por path. Todos foram criados sem sobrescrever documentação preexistente. Notas e complementos foram editados com `patch`; TSVs/log iniciais foram gerados como dados determinísticos por coletor temporário externo ao checkout. Fontes: [metadados](evidence/baseline-metadata.json), [partição](evidence/reference-partitions.tsv), [log de geração](evidence/baseline-commands.log).
- Validação final em `2026-11-04T13:01:28.501666Z`: assertions de consistência passaram para os 233 paths, estados de leitura, contagens de cada partição, totais de bytes/linhas e links relativos desta nota; locks locais continuaram inalterados e o checkout da referência continuou limpo no SHA esperado. Isso valida **os artefatos de evidência**, não a biblioteca. Fonte: [FINAL VALIDATION no log](evidence/baseline-commands.log).

#### Distribuição completa do HEAD

Tabela de grupos exclusivos; soma 233. Fonte: [inventário completo](evidence/reference-inventory.tsv).

| Grupo | Arquivos | Bytes | Linhas |
| --- | ---: | ---: | ---: |
| Raiz, sem subdiretório | 19 | 445.943 | 11.383 |
| `src/` | 67 | 269.445 | 8.071 |
| `test/` | 115 | 1.261.616 | 36.754 |
| `examples/` | 13 | 23.262 | 488 |
| `scripts/` | 12 | 78.147 | 2.583 |
| `benchmarks/` | 5 | 277.718 | 10.961 |
| `.github/` | 2 | 7.947 | 296 |
| **Total** | **233** | **2.364.078** | **70.536** |

Recortes sobrepostos: `test/e2e/` = 20 arquivos/114.725 bytes/3.521 linhas; `test/cli/` = 15/267.261/8.025; `test/ecosystem/` = 24/569.784/16.072. `tests/`, `e2e/` raiz e `docs/` = zero arquivos versionados. Há **34 arquivos de configuração/manifesto/ignore não-CI** pela seleção documentada, 12 deles na raiz, mais os dois workflows CI; esse recorte cruza os grupos acima e não deve ser somado a eles. Fontes: [grupos no log](evidence/baseline-commands.log), [ledger](evidence/review-baseline.tsv).

Subgrupos de `src/`, somente inventariados: `cli` 15; `propagation` 7; `interfaces` 6; `extractors` 5; cinco arquivos diretamente em `src/`; `cache` 4; `testing` 4; `decorators` 3; `events` 3; `resources` 3; `diagnostics` 2; `errors` 2; `prisma` 2; `services` 2; `guards` 1; `middleware` 1; `telemetry` 1; `types` 1. Fonte: [paths do inventário](evidence/reference-inventory.tsv).

Arquivos raiz lidos até EOF: `package.json` 1–161, `README.md` 1–153 (valor de fixture na linha 68 omitido), `AGENTS.md` 1–26, `CHANGELOG.md` 1–749, `SECURITY.md` 1–81, `LICENSE` 1–21, `llms.txt` 1–26, `.gitignore` 1–43, `.npmrc` 1, `.nvmrc` 1, Compose 1–77 com valor na linha 20 omitido, os dois ESLint configs, Jest e Prisma configs e os três tsconfigs. O lock raiz da referência é a única exceção documental de leitura integral na raiz: gerado, somente metadados. Todos os tsconfigs/Jest/package manifests das fixtures e quickstart foram lidos; todos os três `.ini` também. Ranges por arquivo, exclusões/redações e hashes estão no [ledger](evidence/review-baseline.tsv).

| Status final de referência | Quantidade | Significado |
| --- | ---: | --- |
| `read_full` | 37 | Leitura integral até EOF |
| `read_full_redacted` | 5 | Toda estrutura/prosa revisada; ranges de valores omitidos explícitos |
| `not_read` | 186 | Inventariado, sem leitura do conteúdo nesta baseline |
| `metadata_only` | 3 | Lockfiles: somente metadados estruturais selecionados |
| `not_read_generated` | 1 | JSON de resultado de benchmark, sem interpretação |
| `excluded_sensitive_contents` | 1 | Userlist de credenciais de fixture; conteúdo não transcrito |
| **Total** | **233** | Não inclui entradas adicionais de ausências/local/instruções |

Fonte: [ledger final](evidence/review-baseline.tsv), [metadados finais](evidence/baseline-metadata.json). Os cinco arquivos com valores omitidos são README, CI, Compose raiz, Compose quickstart e Compose modern. Os ranges são restrição de confidencialidade, não material faltante por truncamento de ferramenta. Fonte: [redacted_lines](evidence/baseline-metadata.json).

#### Partição recomendada para sete pesquisadores

Esta é uma **partição de leitura da Etapa 1**, não arquitetura, backlog ou plano da Etapa 2. A atribuição primária exata é a coluna `primary_owner` do TSV; descrições abaixo são resumos, não globs alternativos. `B` reserva os 42 arquivos já revisados nesta baseline. Os demais grupos cobrem os **191 restantes**, incluindo as exclusões justificadas. Fonte: [manifesto de partição](evidence/reference-partitions.tsv).

| ID | Escopo principal | Arquivos restantes | Bytes | Linhas brutas |
| --- | --- | ---: | ---: | ---: |
| P1 | Núcleo Nest/HTTP/ALS, API raiz e interfaces, extractors, guards, middleware, services, errors, constants/runtime config, testing helpers e testes correspondentes | 50 | 135.685 | 3.855 |
| P2 | Prisma/transaction/postgres-safety, E2E PostgreSQL/PgBouncer, SQL/schema fixtures, runners DB e benchmarks, inclusive evidência JSON gerada | 27 | 457.529 | 16.384 |
| P3 | CLI init/check/doctor/parser/templates/generated names/tenant column e seus testes de domínio | 25 | 377.718 | 11.506 |
| P4 | Propagação HTTP/Kafka/Bull/gRPC, inbound interceptor, Redis E2E e seu runner/testes | 16 | 88.031 | 2.545 |
| P5 | Cache/resources/search, diagnósticos, eventos, telemetria e testes correspondentes, incluindo async failures | 22 | 76.449 | 2.200 |
| P6 | Distribuição/consumer/peer compatibility/release/coverage runners, fixtures ecosystem e seus locks/verificadores, public API smoke e testes desses runners | 39 | 1.076.719 | 30.844 |
| P7 | Quickstart documental/autorização/exemplos/SQL/verify, test-docs/HTTP snippets; adquirir também docs externas e agent-guide | 12 | 43.908 | 1.010 |
| **Restante** | **Todos os paths não-B** | **191** | **2.256.039** | **68.344** |

Fonte de todos os números e atribuições: [TSV de partição](evidence/reference-partitions.tsv). P2 inclui 10.298 linhas de JSON de benchmark; P6 inclui 23.639 linhas de locks, portanto a carga de análise não é proporcional à contagem bruta. O trabalho externo de P7 não está nos 233 arquivos e não foi contado como já adquirido. Fontes: [inventário](evidence/reference-inventory.tsv), [partição](evidence/reference-partitions.tsv).

- Casos que evitam sobreposição: `test/cli/e2e-runner.spec.ts` pertence a P2; runners ecosystem/modern e shebang sob `test/cli/` pertencem a P6; runner Redis pertence a P4. Não entregar `test/cli/**` inteiro novamente a P3. `test/public-api.spec.ts` pertence a P6, enquanto `src/index.ts` pertence a P1. `shared-tenant-cache.decorator.ts` pertence a P5; demais decorators HTTP pertencem a P1. Interfaces de carrier/propagator permanecem em P1 para ownership, mas podem ser referenciadas pelos demais. Fonte: [atribuição por path](evidence/reference-partitions.tsv).
- Os leitores podem consultar os contratos B como contexto compartilhado, mas devem acrescentar evidência de implementação/teste sob seu ownership, não apresentar a leitura prévia de configuração como resultado executado. O `userlist.txt` de P2 permanece exclusão de conteúdo sensível: cobertura por metadados e referência ao arquivo, sem revelar credenciais. Fonte: [ledger](evidence/review-baseline.tsv).
- Antes de usar o snapshot compartilhado, conferir `git rev-parse HEAD` e `git status --porcelain=v1 --untracked-files=all`; o hash esperado está acima e a saída capturada de status foi vazia. A preparação não autoriza instalação, edição do checkout ou execução de testes por outros pesquisadores. Fonte: [estado adquirido](evidence/baseline-commands.log).

### Inferences

- Uma auditoria completa ainda depende de leitura/revisão dos 191 paths não-B e aquisição das páginas externas, com correspondência explícita entre claims, código e testes. Ter todos os hashes não implica ter compreendido ou testado todos os arquivos. Fontes: [ledger](evidence/review-baseline.tsv), [partição](evidence/reference-partitions.tsv).
- A divisão em sete reduz disputa de ownership e mantém testes junto do código responsável; o manifesto permite ao coordenador redistribuir carga sem deixar arquivos sem dono. Não foram criados subagentes por este pesquisador. Fonte da recomendação: [partição enumerada e validada](evidence/reference-partitions.tsv).

### Gaps

- Snapshot temporário sujeito ao ciclo de vida do diretório temporário; nenhuma cópia permanente da referência foi criada no alvo. Hashes e respostas públicas foram preservados nos artefatos, mas o caminho de acesso não é garantia de retenção futura. Fonte: [caminho e criação](evidence/baseline-commands.log).
- Nenhum teste real comprova isolamento, desempenho, pacote consumidor ou Node 26 nesta baseline. A coleta não inclui páginas web/API gerada externas, caches de documentação ignorados, histórico completo de conteúdo em branches antigas ou auditoria transitiva dos três locks. Fonte: [escopo e ledger](evidence/baseline-commands.log), [status de leitura](evidence/review-baseline.tsv).
- Não foram escritos os cinco relatórios finais, contratos da biblioteca alvo, decisões arquiteturais, plano da Etapa 2 ou código/configuração do projeto. O material entregue é preparação/evidência para os demais auditores e o redator. Fonte: [artefatos de pesquisa](evidence/baseline-metadata.json), [partição restante](evidence/reference-partitions.tsv).

## Atualização de runtime, canais e dependências — P8

## 1. Quais versões existem agora e que evidência há para Node 26.13.0?

### Takeaway

O binário exigido **existe e executou como Node v26.13.0, darwin/arm64**; a observação anterior de `v24.21.0` pelo PATH não demonstra incompatibilidade do alvo. Drizzle estável e RC são linhas distintas, e NestJS `latest` já é **12.3.3**, não 10/11. Nada disso estabelece suporte da futura biblioteca, que ainda não foi implementada. Fontes: [ambiente](evidence/P8-environment.json), [baseline anterior](evidence/baseline-commands.log), [dist-tags/manifests](evidence/P8-registry-metadata.json).

### Cited Findings

#### Runtime: observações diferentes, sem substituir uma pela outra

- A baseline registrou `node -v` → **v24.21.0**, npm **11.19.0**, às `12:42:33Z`; o **mesmo log** contém posteriormente `process.version` → **v26.13.0** e `execPath` absoluto às `12:51:26Z`. A redação inicial de `00-baseline.md` não deve ser usada como prova de que Node 26 está indisponível. Não há evidência suficiente para atribuir a mudança a uma edição específica do shell. Fonte: [baseline, entradas de versões e execução posterior](evidence/baseline-commands.log).
- Nesta subpesquisa, a seleção foi explícita em todos os processos Node: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, com `PATH=/Users/satanare/.nvm/versions/node/v26.13.0/bin:$PATH`. O primeiro mini-comando retornou `v26.13.0`, `arm64`, `darwin`, e o npm desse runtime retornou **11.20.0**. Não se instalou Node globalmente nem se alterou o PATH permanente. Fontes: [C01–C02](evidence/P8-commands.log), [ambiente](evidence/P8-environment.json).
- O índice oficial identifica `v26.13.0`, data **2026-10-28**, npm **11.20.0**, V8 **14.6.202.34**, ABI/modules **147**, LTS **Lithium** e distribuição macOS arm64. O release marca a entrada de 26.x em LTS; o calendário consultado prevê manutenção em `2027-10-20` e fim em `2029-04-30`. São informações de release/calendário, não execução da biblioteca. Fontes: [índice oficial](https://nodejs.org/dist/index.json), [release](https://nodejs.org/en/blog/release/v26.13.0), [calendário](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json), [snapshots](evidence/P8-web/node-index.json).
- Foram capturados os checksums oficiais, mas **não** se comparou o binário instalado com uma distribuição baixada nem se verificou assinatura de release. A licença primária do Node consta no `LICENSE` da tag exata. Fontes: [SHASUMS](https://nodejs.org/dist/v26.13.0/SHASUMS256.txt), [LICENSE v26.13.0](https://raw.githubusercontent.com/nodejs/node/v26.13.0/LICENSE), [ledger de licenças](evidence/P8-license-web-ledger.json).

#### Drizzle: dist-tags, release e commit são identificadores separados

| Pacote/canal consultado | Versão exata | Release GitHub / commit da tag | Evidência |
| --- | --- | --- | --- |
| `drizzle-orm@latest` | **0.45.4** | `0.45.4`, `prerelease:false`, publicado `2026-10-08T10:47:32Z`; `eab8bedbb65d5429c54e612ddbd88aa23091d398` | [npm](https://registry.npmjs.org/drizzle-orm/0.45.4), [tag resolvida](evidence/P8-web/drizzle-ref-orm-stable.json), [release](https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4) |
| `drizzle-kit@latest` | **0.31.11** | `drizzle-kit@0.31.11`, `prerelease:false`, publicado `2026-09-21T10:02:50Z`; `15454dbe49d827c6081f3d0231e2e7985e517295` | [npm](https://registry.npmjs.org/drizzle-kit/0.31.11), [tag resolvida](evidence/P8-web/drizzle-ref-kit-stable.json), [releases](evidence/P8-web/drizzle-releases.json) |
| Ambos `@rc` | **1.0.0-rc.5** | `v1.0.0-rc.5`, `prerelease:true`, publicado `2026-10-21T18:54:47Z`; `5d71fc408add08bd207f4753f4554578ec9e0640` | [ORM](https://registry.npmjs.org/drizzle-orm/1.0.0-rc.5), [Kit](https://registry.npmjs.org/drizzle-kit/1.0.0-rc.5), [tag](evidence/P8-web/drizzle-ref-orm-rc.json) |
| Ambos `@beta` | **1.0.0-beta.22** | `v1.0.0-beta.22`, `prerelease:true`, publicado `2026-04-16T10:24:05Z`; `c98b4215a937b09af587be8f0fb1cc32572f5f4e` | [ORM](https://registry.npmjs.org/drizzle-orm/1.0.0-beta.22), [Kit](https://registry.npmjs.org/drizzle-kit/1.0.0-beta.22), [tag](evidence/P8-web/drizzle-ref-orm-beta.json) |

- Os quatro refs GitHub consultados são objetos `commit`; não se confundiu `target_commitish: main/beta` com SHA. Os manifests npm Drizzle consultados **não trazem `gitHead`**: a ligação de proveniência registrada é versão + release/tag resolvida, não uma atestação criptográfica de que o tarball foi produzido daquele commit. Fontes: [refs](evidence/P8-supplement-web-ledger.json), [metadados](evidence/P8-dependency-ledger.json).
- Os dist-tags completos foram preservados. O tag **`rc5`** aponta para `1.0.0-rc.5-5935859`, diferente de **`rc` → `1.0.0-rc.5`**; nomes de branches/tags experimentais não devem ser normalizados para uma versão estável. Fontes: [tags ORM](https://registry.npmjs.org/-/package/drizzle-orm/dist-tags), [tags Kit](https://registry.npmjs.org/-/package/drizzle-kit/dist-tags), [snapshots](evidence/P8-web/drizzle-orm-tags.json).
- O guia PostgreSQL atual manda instalar **`drizzle-orm@rc` e `drizzle-kit@rc`**. A página RLS atual usa `pgTable.withRLS`, enquanto a página de transações ainda apresenta `{ schema }` em exemplo relacional. A documentação viva mistura superfícies de gerações diferentes; não foi tratada como contrato da versão estável. Fontes: [conexão](https://orm.drizzle.team/docs/get-started-postgresql), [RLS](https://orm.drizzle.team/docs/rls), [transações](https://orm.drizzle.team/docs/transactions), [mudanças v0→v1](https://orm.drizzle.team/docs/v0-v1-changes).

#### Inventário versionado de todas as dependências consideradas

O [ledger Markdown](evidence/P8-dependency-ledger.md) e o [ledger JSON](evidence/P8-dependency-ledger.json) contêm **30 registros de versão/canal**, cada um com **versão exata, engines, peerDependencies, peerDependenciesMeta, optionalDependencies, dependencies, licença, fonte efetivamente consultada e UTC**, sem recortar peers de outros bancos. `null` significa **campo ausente**, não compatibilidade ou incompatibilidade. O snapshot automático das [dependências efetivamente instaladas no sandbox](evidence/P8-sandbox-installed-manifests.json) é adicional, **não auditoria de segurança transitiva**.

| Dependência considerada | Versões exatas levantadas | `engines.node` / licença | Estado delimitado para Node 26 |
| --- | --- | --- | --- |
| `drizzle-orm` | `0.45.4`; `1.0.0-rc.5`; `1.0.0-beta.22` | ausente / Apache-2.0 | Imports nas três; SQL mock estável/RC; falhas de declarações no conjunto estrito. [Metadados](evidence/P8-dependency-ledger.json), [C13/C20/C25/C27/C29](evidence/P8-commands.log) |
| `drizzle-kit` | `0.31.11`; `1.0.0-rc.5`; `1.0.0-beta.22` | ausente / MIT | Somente estável executou `export` offline; Kit RC foi adquirido, não executado. [Metadados](evidence/P8-dependency-ledger.json), [C18/C33](evidence/P8-commands.log) |
| `@nestjs/common` | `10.4.22`; `11.2.8`; `12.3.3` | ausente nas três / MIT | 10: só metadados; 11/12: bootstrap delimitado, não teste da biblioteca. [Manifests](evidence/P8-dependency-ledger.json), [C19/C30](evidence/P8-commands.log) |
| `@nestjs/core` | `10.4.22`; `11.2.8`; `12.3.3` | 10: ausente; 11/12: `>= 20` / MIT | Range inclui 26; não é declaração específica de teste em 26. Bootstrap 11/12 observado. [Manifests](evidence/P8-dependency-ledger.json), [C19/C30](evidence/P8-commands.log) |
| `@nestjs/testing` | `10.4.22`; `11.2.8`; `12.3.3` | ausente nas três / MIT | `TestingModule.compile()` 11/12 observado; nenhuma lane da futura biblioteca. [Manifests](evidence/P8-dependency-ledger.json), [C19/C30](evidence/P8-commands.log) |
| `@nestjs/platform-express` | `10.4.22`; `11.2.8`; `12.3.3` | ausente nas três / MIT | `init()/close()` 11/12 sem `listen`; nenhum E2E HTTP. [Manifests](evidence/P8-dependency-ledger.json), [C19/C30](evidence/P8-commands.log) |
| `typescript` | `5.9.3`; `6.0.3`; `7.0.2` (`latest`) | 5/6: `>=14.17`; 7: `>=16.20.0` / Apache-2.0 | 5: metadados; compiladores 6/7 executados. 7 distribui binários opcionais por plataforma; não foi tratado como o compilador JS da linha 6. [Manifestos/optional deps](evidence/P8-dependency-ledger.json), [C31/C32](evidence/P8-commands.log) |
| `@types/node` | `26.6.6` | ausente / MIT | Definições de tipos, não execução de Node; manifesto informa TypeScript mínimo `5.6`, depende de `undici-types ~8.9.0`. [npm](https://registry.npmjs.org/@types%2Fnode/26.6.6) |
| `@tsconfig/node26` | `26.0.1` | ausente / MIT | Somente manifesto consultado; não instalado nem herdado. Não foi escolhido tsconfig para o produto. [npm](https://registry.npmjs.org/@tsconfig%2Fnode26/26.0.1) |
| `reflect-metadata` | `0.2.2` | ausente / Apache-2.0 | Import e DI com metadata emitida observados. [npm](https://registry.npmjs.org/reflect-metadata/0.2.2), [C19/C30](evidence/P8-commands.log) |
| `rxjs` | `7.8.2` | ausente / Apache-2.0 | Carregado pelo bootstrap Nest; não se executou suíte RxJS. [npm](https://registry.npmjs.org/rxjs/7.8.2), [C19/C30](evidence/P8-commands.log) |
| `pg` | `8.23.1` | `>= 16.0.0` / MIT | Além do range: changelog fixado declara suporte a Node 26 desde `8.21.0`; CI consultada contém lanes Node 26. Nenhuma query DB local. [npm](https://registry.npmjs.org/pg/8.23.1), [changelog fixado](https://raw.githubusercontent.com/brianc/node-postgres/0980cefebe0ae461da8883703be049fe13ca96cf/CHANGELOG.md), [CI fixada](evidence/P8-web/pg-ci.yaml) |
| `@types/pg` | `8.23.1` | ausente / MIT | Definições consumidas na compilação; não suporte runtime por si. [npm](https://registry.npmjs.org/@types%2Fpg/8.23.1) |
| `postgres` (Postgres.js) | `4.0.0` (`latest`); `3.4.9` para comparação | 4: `>=20`; 3: `>=12` / Unlicense | 4 importou, mas adapter Drizzle apresentou erro de tipos `TransactionSql`/`Sql`. 3.4.9: metadados, **não instalado/testado e não recomendado como downgrade**. [Manifests](evidence/P8-dependency-ledger.json), [C20/C25](evidence/P8-commands.log) |
| `@types/express` | `5.0.6` | ausente / MIT | Adicionado somente nos sandboxes após identificar `TS7016` por ausência de tipos Express no probe. Não é decisão de dependência pública da biblioteca. [npm](https://registry.npmjs.org/@types%2Fexpress/5.0.6), [C21/C22/C24/C25/C28](evidence/P8-commands.log) |

- Nest 10/11/12 não podem ser misturados sem considerar seus peers. Os quatro pacotes consultados de cada major exigem peers de seu major; `rxjs ^7.1.0` e `reflect-metadata ^0.1.12 || ^0.2.0` aparecem em common/core. Adaptadores e transportes opcionais estão explicitados em `peerDependenciesMeta`. A tabela acima não substitui esses mapas completos. Fonte: [30 manifests projetados integralmente nos campos solicitados](evidence/P8-dependency-ledger.md).
- A documentação atual de migração Nest é **11→12** e descreve pacotes **ESM-only**; diferencia runtime de aplicação (`20.19+`, ou `22.12+` na linha 22) dos generators (`22.22.3+`, `24.15+` ou `26+`). O range `>=20` de core é menos específico que esses detalhes. Não se instalou CLI global nem se executou scaffold. As páginas HTML de Nest retornaram shell SPA sem conteúdo; a prosa foi adquirida do repositório oficial das docs. Fontes: [guia](https://docs.nestjs.com/migration-guide), [fonte oficial lida, linhas 1–130](evidence/P8-web/nest-migration-raw.md), [primeiros passos, linhas 1–150](evidence/P8-web/nest-first-steps-raw.md).
- `latest` npm Nest retornou **12.3.3**, enquanto a lista das **cinco releases GitHub adquiridas** começa por `v12.3.0` e inclui `v11.2.8`. Não foi inventada uma release GitHub `v12.3.3` nem se confundiu esse recorte de releases com a disponibilidade npm. Fontes: [npm core](https://registry.npmjs.org/@nestjs%2Fcore/12.3.3), [cinco releases capturadas](evidence/P8-web/nest-releases.json).
- Drizzle ORM não declara dependencies regulares nos manifests examinados e tem muitos **peers opcionais**, inclusive drivers; isso não significa que um aplicativo com driver e Kit tenha zero dependências. Kit estável declara `tsx`, `esbuild`, `@drizzle-team/brocli` e `@esbuild-kit/esm-loader`. O install registrou warnings de depreciação de `@esbuild-kit/esm-loader` e `core-utils`; **não** se inferiu CVE desses warnings. Fontes: [metadados completos](evidence/P8-dependency-ledger.md), [install C12](evidence/P8-commands.log).

### Inferences

- A divergência 24/26 é de **seleção/observação de ambiente**, não evidência de runtime-alvo incompatível. O bloqueio atual comprovado é mais estreito: há conjuntos de declarações TypeScript que falham no consumidor ensaiado. Fontes: [observações de runtime](evidence/baseline-commands.log), [C01/C13/C16/C20/C25](evidence/P8-commands.log).
- Comparar estável versus RC, Nest 11 versus 12 e drivers/majors é necessário para o Gate 2; **nenhuma alternativa foi selecionada aqui**. Os ranges permitem instalar combinações que ainda assim falham em tipos ou podem divergir em comportamento. Fontes: [peer/engine ranges](evidence/P8-dependency-ledger.json), [falhas reproduzidas](evidence/P8-commands.log).

### Gaps

- Não há biblioteca alvo para provar suporte a Nest 10, 11 ou 12, consumer package, exports, declaração pública ou compatibilidade de toda a suíte em Node 26. O bootstrap upstream não substitui esses testes. Fontes: [baseline](research_notes/Auditoria%20crítica%20da%20referência/00-baseline.md), [probes sem biblioteca](evidence/P8-probes-source.txt).
- As requisições a dois caminhos supostos de workflows Drizzle/Nest retornaram **404**. Isso **não prova ausência de CI** nem ausência de testes Node 26 nesses projetos; somente esses caminhos não foram obtidos. Fonte: [falhas HTTP preservadas](evidence/P8-additional-web-ledger.json).
- Não foram auditadas assinaturas npm, supply chain, todas as licenças transitivas nem vulnerabilidades. Não se escolheu package manager, bundler, framework de testes, formato ESM/CJS ou pacote de tsconfig do produto. Fontes: [escopo dos probes](evidence/P8-probes-source.txt), [metadados de instalação, não auditoria](evidence/P8-sandbox-installed-manifests.json).
