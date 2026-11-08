# 022 — preparação do ambiente, sem gates de produto

## Execução coordenadora

- Worktree exclusiva: `opencode/x02`; não houve commit, merge ou sync de consumidor.
- Node executado: `v26.13.0`; npm da instalação pinada `11.20.0`.
- `npm ci --engine-strict --no-audit --no-fund`: exit0,135 packages. HOME, cache,
  npmrc e TMPDIR novos e próprios, registry público; sem `.env` ou configurações
  pessoais. Os hashes dos manifests e lock permaneceram iguais.
- Receita020 aplicada conscientemente por `--apply --project-root` nesta
  worktree: PRISTINE→PATCHED, somente oito declarations e testemunhas runtime
  inalteradas. Não é typecheck/build aprovado; nenhum receipt antigo foi copiado.
- Instalação de desenvolvimento é intencional e permanece local. O scratch de
  instalação identificado no JSON foi removido por ownership exato; ausência
  verificada. Nenhum outro recurso foi removido.

## Identidade e pré-condições verificadas

- 110 arquivos de fontes/tests/scripts/compat capturados antes de código022:
  `docs/implementation/evidence/022-before-code.json`.
- Dois hashes Nest019 da main coincidem com o parecer independente019:
  `src/nest/module.ts` e `tests/nest-module.test.ts`. Somente leitura, sem cópia.
- Docker Desktop29.6.1 e socket local validado por identidade; images arm64
  `postgres:18.6-alpine` e `postgres:18.6-bookworm` coincidem com os IDs pinados do
  harness. Nenhum container, network, volume ou banco foi criado nesta conferência.
- JSONs locais/ignorados: `022-base-install.json`, stdout/stderr correspondentes e
  `022-local-prerequisites.json`, em `docs/implementation/evidence/`.

## Documentação e registry

Consultas read-only em07/11/2026:

- Registry: `postgres@4.1.0`, engines `>=18`, candidato exato para o probe. SRI:
  `sha512-s+0WH67YAyLdBQUb6XczbziBhY+C9uiQsg9S8R5RHdZhk6sdyK6202E+T2tXpiInSEEjDLRSJ3OpYBe3PN6MsQ==`.
  A consulta não instala nem comprova integração.
- Registry Nest latest12.4.0 observado. Esta preparação preserva o pin12.3.3 da
  base aceita e não declara suporte à nova versão nem o atualiza silenciosamente.
- Grounded-docs: README e typings do tag postgres `v4.1.0`, Nest custom providers
  e lifecycle rolling; configuração real instalada12.3.3 continua por testar.
  A análise RC.5 usa também declarations/JS reais instalados, não só docs rolling.

## Limites

Nenhum lint/typecheck/unit/build/PG/HTTP/consumer/probe executado nesta preparação.
Não declarar CLEAN de compilação por o helper reportar PATCHED. Nenhuma dependência
nova postgres foi instalada por esta execução de baseline; pin definitivo e probe
ficam sujeitos ao desenho022. O coordenador mantém o ledger único e registra o
cleanup do scratch e a passagem para a execução de código separadamente.
