# 001 — Instalar Docusaurus

## Status

Done

**Review → Done — 06/11/2026:** coordenador registrou o PASS independente abaixo,
checklist/File List conferidos. Sem novo gate, instalação, deploy ou publicação.

**Fechamento independente — 06/11/2026:** [QA conjunta](../qa/001-015-017-closure-review.md),
veredito PASS/AC1–4. Site atual validado em cópia física:6/6 testes, typecheck0,
build0 e HTML pt-BR sem blog/tutorial. Audit0 permanece histórico de04/11; warning
experimental de localStorage preservado, sem falha. Cleanup completo.
O coordenador normalizou `Ready for Review → Review` antes do fechamento,
sem repetir gates ou alterar código do site. Registros abaixo são históricos.

## Solicitação

Instalar Docusaurus para a documentação do projeto, sem funcionalidades adicionais.

## Acceptance Criteria

- Site independente em `website/`, com configuração TypeScript e idioma `pt-BR`.
- Página inicial descreve o projeto sem afirmar APIs ou garantias ainda não implementadas.
- Sem blog, tutoriais ou páginas de demonstração.
- Dependências instaladas, typecheck e build executados, com comandos de uso documentados.

## Checklist

- [x] Instalar e configurar Docusaurus.
- [x] Adicionar introdução e instruções de uso.
- [x] Validar e registrar os resultados.
- [x] Corrigir os alertas de dependências e validar novamente, conforme solicitação adicional do usuário.

## File List

- `docs/stories/001-docusaurus.md`
- `docs/qa/001-015-017-closure-review.md`
- `docs/qa/evidence/001-015-017-closure-review.json`
- `docs/qa/evidence/001-015-017-closure-review.mjs`
- `website/.gitignore`
- `website/.npmrc`
- `website/README.md`
- `website/docusaurus.config.ts`
- `website/docs/intro.mdx`
- `website/package.json`
- `website/package-lock.json`
- `website/sidebars.ts`
- `website/static/.nojekyll`
- `website/tsconfig.json`
- `website/tests/dependencies.test.cjs`
- `website/vendor/minimatch-compat/index.cjs`
- `website/vendor/minimatch-compat/package.json`

## Dev Agent Record

Instalação solicitada diretamente pelo usuário. O diretório inicial não contém biblioteca implementada, README, package.json ou repositório Git.

Scaffold oficial `create-docusaurus@3.10.2`, template `classic` com TypeScript. Removidos os arquivos de demonstração, imagens, homepage e blog gerados pelo template. Site independente, sem alterar a configuração do framework AIOX ou definir a estrutura da futura biblioteca.

### Validação inicial — 04/11/2026

Ambiente: macOS, Node.js `v26.13.0`, npm `11.20.0`; Docusaurus `3.10.2`, React `19.3.1`, TypeScript `6.0.3`.

- `npm install --no-fund` em `website/`: concluído, lockfile gerado.
- `npm run typecheck` em `website/`: passou.
- `npm run build` em `website/`: passou, artefato em `website/build/`. Emitiu `ExperimentalWarning` sobre `localStorage` no Node.js, sem impedir o build.
- Smoke check do HTML gerado via `node --input-type=module`: passou; verificou `lang="pt-BR"`, título, conteúdo inicial e ausência das rotas de blog e tutoriais.
- `npm ls --depth=0` em `website/`: passou, sem dependências inválidas.
- `npm run lint` e `npm test` em `website/`: não executam validações; o template não fornece os scripts `lint` e `test`. Não foram adicionados scripts artificiais para simular aprovação.
- `npm audit`: reportou 27 alertas na árvore de dependências (3 low, 8 moderate, 1 high, 15 critical), incluindo propagação de advisories transitivos para os pacotes Docusaurus. A sugestão automática envolvia downgrade para `3.7.0` com `--force`; não aplicada. Pendência tratada na correção abaixo.
- CodeRabbit/revisão de Git não executados: diretório sem repositório Git. Nenhum deploy ou publicação realizado.

Fonte de instalação: <https://docusaurus.io/pt-BR/docs/installation>; versão estável confirmada por `npm view @docusaurus/core@latest version engines peerDependencies --json`.

### Correção das dependências — 04/11/2026

Escopo autorizado: corrigir os alertas do site de documentação. Nenhuma alteração à futura biblioteca, banco de dados, configuração global do npm ou recurso remoto.

As 27 entradas iniciais provinham de cinco dependências vulneráveis, com severidades propagadas para os pacotes consumidores:

| Dependência | Severidade inicial | Correção | Advisory |
| --- | --- | --- | --- |
| `tinypool` | Critical | `1.1.1` → `2.2.0`, override restrito ao Docusaurus | GHSA-5gmw-xhrv-c9v3; GHSA-85c8-ppgw-ccpr |
| `serialize-javascript` | High | `6.0.2` → `7.1.4` | GHSA-5c6j-r48x-rmvq; GHSA-qj8w-gfj5-8c6v; GHSA-m5mm-p8h7-m29v |
| `minimatch` | Moderate | `3.1.5` → versão oficial `11.0.4`, por adapter privado que preserva o export callable esperado pelo `serve-handler` | GHSA-g3hv-75wg-m249 |
| `uuid` | Moderate | `8.3.2` → `11.1.1`, restrito a `sockjs`, preservando CommonJS | GHSA-w5hq-g745-h8pq |
| `deepmerge` | Low | Removida a cadeia SVG não utilizada; não realizado downgrade para versões antigas sem a mesma proteção | GHSA-gcqx-w48m-w2h4 |

Mantido Docusaurus `3.10.2`, ainda a versão estável publicada. Substituído `preset-classic` pelos plugins oficiais de documentação e sitemap e pelo tema clássico. Blog permanece desabilitado; a cadeia SVG e a integração Algolia do preset foram removidas da instalação. `@docusaurus/theme-common` é dependência direta de desenvolvimento para o tipo público `UserThemeConfig`.

O adapter apenas reexporta a função oficial de `minimatch` 11. O lockfile identifica o adapter pelo nome privado real e a dependência pelo nome oficial `minimatch`; nenhum advisory foi ignorado ou mascarado. `.npmrc` usa `install-links=true` para instalação reproduzível do pacote local. O lockfile foi regenerado a partir de uma árvore limpa após verificar que a atualização incremental mantinha a dependência antiga. Dependências e lockfile anteriores foram preservados em diretório temporário, sem descartar código do usuário.

#### Resultados após a correção

Ambiente: macOS, Node.js `v26.13.0`, npm `11.20.0`.

- `npm --prefix website ci --no-fund`, executado da raiz: passou, reinstalação reproduzível a partir do lockfile.
- `npm --prefix website audit`: **0 vulnerabilidades**, após a reinstalação e novamente após os smoke tests. Sem `--force`, redução de nível de auditoria ou exclusão de dependências de desenvolvimento.
- `npm --prefix website run typecheck`: passou.
- `npm --prefix website test`: **6 testes passaram**, cobrindo lockfile, versões efetivamente resolvidas, assinatura e opções do matcher, escaping do serializer, API CommonJS de UUID, concorrência de workers e servidor HTTP com assets, headers por glob, clean URLs, redirects e 404.
- `npm --prefix website run build`: passou, com HTML em `pt-BR` e conteúdo do projeto.
- Build adicional com dois workers SSG: passou usando configuração temporária com `future.faster.ssgWorkerThreads=true`, seu pré-requisito `future.v4.removeLegacyPostBuildHeadAttribute=true` e `DOCUSAURUS_SSG_WORKER_THREADS=2`. Duas tentativas preparatórias falharam antes da execução dos workers por ausência do pré-requisito e por resolução de plugins fora da árvore do site; o teste final corrigiu apenas a configuração temporária. Nenhum future flag foi habilitado na configuração permanente.
- Smoke tests reais de `docusaurus serve` e `docusaurus start`, via HTTP em `127.0.0.1`: passaram, verificando página em `pt-BR`, título e assets. Processos encerrados após o teste.
- `npm ls --all --json`: árvore sem problemas reportados; versões corrigidas confirmadas também por `npm ls tinypool serialize-javascript minimatch minimatch-modern uuid deepmerge --all`.
- `node --check` nos dois arquivos CommonJS: passou.
- `npm run lint`: continua indisponível, pois não há linter configurado. Não foi adicionado script vazio nem tratado como aprovação; isso está explícito no README.

Limitações: o build ainda emite o aviso experimental de `localStorage` do Node.js 26, sem falha. Auditoria sem alertas é evidência sobre a árvore de dependências e os advisories disponíveis na data, não garantia geral de segurança. CodeRabbit/QA formal não executados; nenhum commit, push ou deploy realizado.

Fontes: metadados e exports publicados no npm para as versões fixadas; `npm audit --json`; <https://github.com/advisories/GHSA-gcqx-w48m-w2h4> confirma ausência de versão corrigida de `deepmerge` na data. Os demais advisories podem ser consultados em `https://github.com/advisories/<GHSA-ID>`.
