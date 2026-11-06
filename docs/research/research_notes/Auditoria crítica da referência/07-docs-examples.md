# P7 — Quickstart, documentação oficial e confronto documental

## 1. Qual foi o universo revisado e qual é sua proveniência?

### Takeaway

Foram lidos integralmente os **12 paths P7, 1.010 linhas**, os conteúdos das **17 páginas públicas de tenancy/API, 5.519 linhas extraídas**, e os **19 arquivos-fonte de toda essa seção, 6.928 linhas**, incluindo a introdução coreana e os metadados da API. O snapshot é **0.16.3**, mas o site consultado documenta predominantemente **0.16.2**; não são o mesmo artefato nem a mesma revisão. [Inventário](../../evidence/reference-partitions.tsv); [ledger P7](../../evidence/review-P7.tsv); [ledger por URL](../../evidence/documentation/review-web-P7.tsv); [proveniência da API][d-generated]; [package.json][r-package].

### Cited Findings

- **Snapshot confirmado:** `git -C <snapshot> rev-parse HEAD` retornou `81f97585b706289709ed51a68e242cc78e1c02fe`; `git -C <snapshot> status --porcelain=v1` retornou vazio. Consultas somente leitura. `package.json:1–4,43–45` declara `@nestarc/tenancy` 0.16.3 e Node `^22.23.4 || ^24.22.1`. Nenhum install, build, script do pacote ou acesso a banco foi executado por P7. [Package][r-package]; [ledger](../../evidence/review-P7.tsv).
- **Site público separado:** identificado `nestarc/nestarc.dev`, `main` consultada em 2026-11-04, commit `957041a7b79d0c54868f93f71ec1c0406c951cca`. Todos os 22 arquivos adquiridos desse repositório usam esse SHA na URL raw. Os 19 arquivos dentro de `packages/tenancy/`, `ko/packages/tenancy/` e `api/tenancy/` foram lidos completos; os três extras são `.vitepress/config.mts` (ranges de navegação/exclusão), `public/llms.txt` (seção tenancy) e `typedoc.base.json` (completo). [Árvore fixada][site-tree]; [manifest local](../../evidence/documentation/acquisition-manifest.json); [ledger de metadados/contexto](../../evidence/documentation/review-source-extra-P7.tsv).
- **Descoberta, não lista presumida:** a navegação declara 12 guias; a configuração acrescenta API Reference a pacotes com API gerada; a API lista core/cache/testing; sitemap e hyperlinks internos convergem para **12 guias em inglês + 1 introdução coreana + 4 páginas API**. O sitemap contém essas rotas e `robots.txt` o anuncia. `api/tenancy/README.md` existe como fonte, mas é explicitamente excluído da geração pública; não foi contado como página indisponível. [Navegação, linhas 102–118,383–405,437–460][d-config]; [sitemap](https://nestarc.dev/sitemap.xml); [robots](https://nestarc.dev/robots.txt); [módulos][d-modules].
- **Disponibilidade:** as 17 páginas retornaram **HTTP 200** entre `2026-11-04T13:15:41.610571Z` e `2026-11-04T13:15:42.045426Z`. URL, título, versão expressamente declarada — ou ausência dessa declaração —, ranges e SHA-256 estão no ledger. HTML bruto sanitizado, artigo extraído e fontes sanitizadas foram preservados; o manifest mantém hash original e hash após redação, sem guardar credenciais de exemplo nos espelhos. [Ledger web](../../evidence/documentation/review-web-P7.tsv); [manifest](../../evidence/documentation/acquisition-manifest.json).
- **API existe:** `.generated.json:1–8` fixa `version=0.16.2`, tag `v0.16.2`, source commit **`ba295fd49c9dc0f406986385b583f5325611c782`**. Os links gerados apontam para esse SHA, não para o snapshot 0.16.3. Nenhuma ausência de API foi presumida. [Proveniência][d-generated]; [API README:1–5][d-api-readme]; [API pública](https://nestarc.dev/api/tenancy/).
- **Raiz como contexto, não autoridade:** README 0.16.3, SECURITY, llms, AGENTS e trecho 0.16.3 do CHANGELOG foram consultados além da leitura B. `AGENTS.md:9,22` registra que `docs/` passou a ser ignorado e que o site é outro repositório; o CHANGELOG 0.16.3 descreve mudanças assíncronas que o site 0.16.2 ainda não cobre. [README][r-readme]; [SECURITY][r-security]; [llms][r-llms]; [AGENTS][r-agents]; [CHANGELOG:9–64][r-changelog].

#### Catálogo completo das páginas

As fontes abaixo estão no SHA do site indicado acima; números são ranges integrais da fonte. Os ranges completos da versão HTTP estão no ledger web.

| URL pública | Fonte versionada lida integralmente | Assunto e versão |
|---|---|---|
| https://nestarc.dev/packages/tenancy/ | [index.md:1–66][d-intro] | Introdução; mostra 0.16.2 |
| https://nestarc.dev/packages/tenancy/installation | [installation.md:1–248][d-install] | Instalação, roles, RLS, ORM, transações, pooler; 0.16.2 |
| https://nestarc.dev/packages/tenancy/agent-guide | [agent-guide.md:1–55][d-agent] | Sequência de integração e limites; 0.16.2 |
| https://nestarc.dev/packages/tenancy/extractors | [extractors.md:1–169][d-extractors] | Identificação, autenticação prévia, JWT, path e fallback |
| https://nestarc.dev/packages/tenancy/lifecycle-hooks | [lifecycle-hooks.md:1–111][d-hooks] | Hooks, respostas, cross-check e eventos |
| https://nestarc.dev/packages/tenancy/microservice | [microservice.md:1–180][d-rpc] | HTTP/Bull/Kafka/gRPC, restauração e validação opt-in |
| https://nestarc.dev/packages/tenancy/non-http-resources | [non-http-resources.md:1–111][d-resources] | Redis, busca, política de ausência e migração de chaves |
| https://nestarc.dev/packages/tenancy/caching | [caching.md:1–125][d-cache] | Response cache, shared opt-in, TTL e peers opcionais |
| https://nestarc.dev/packages/tenancy/cli | [cli.md:1–73][d-cli] | init/check/doctor; estático versus live |
| https://nestarc.dev/packages/tenancy/testing | [testing.md:1–81][d-testing] | Helpers, eventos e OTel |
| https://nestarc.dev/packages/tenancy/migration | [migration.md:1–534][d-migration] | 0.11.x a 0.16.2, deployment, rollback e deprecações |
| https://nestarc.dev/packages/tenancy/benchmark | [benchmark.md:1–48][d-bench] | Procedimento, comparabilidade e limites de performance |
| https://nestarc.dev/ko/packages/tenancy/ | [ko/index.md:1–35][d-ko] | Resumo coreano 0.16.2, não tradução de todos os guias |
| https://nestarc.dev/api/tenancy/ | [api/index.md:1–4648][d-api] | Classes, interfaces, aliases, variáveis e funções core |
| https://nestarc.dev/api/tenancy/modules | [modules.md:1–17][d-modules] | Entrypoints e versão 0.16.2 |
| https://nestarc.dev/api/tenancy/cache | [cache.md:1–219][d-api-cache] | Cache interceptor, opções, token e decorator |
| https://nestarc.dev/api/tenancy/testing | [testing.md:1–195][d-api-testing] | Test module, isolamento e withTenant |

#### O que foi realmente executado

| Atividade | Execução P7 | O que isso prova |
|---|---|---|
| Git SHA/status do snapshot | Executado, leitura | Identidade e checkout limpo na consulta |
| GET público, sitemap, robots, árvore GitHub e fontes raw fixadas | Executado | Disponibilidade, conteúdo adquirido e proveniência consultada |
| Extração HTML, hashes, contagem de fixtures e comparação dos code blocks | Executado por scripts de aquisição próprios fora do snapshot | Integridade do espelho; **não** TypeScript, Nest ou PostgreSQL |
| `npm run test:docs` | **Não executado** | Existe runner e assertions, não resultado reproduzido |
| `npm run test:docs:e2e`, Jest, package consumer, PgBouncer e bench | **Não executados** | Tipos de teste identificados; sem PASS, cobertura ou tempo medido por P7 |
| Lint/typecheck/test do alvo | Não aplicável à alteração somente de pesquisa; nenhum install realizado | Não foi implementada biblioteca nem escolhido contrato da Etapa 2 |

O cotejo do HTML identifica os **mesmos 348 code blocks** das fontes após normalizar whitespace e decodificar, apenas para comparação, a ofuscação de e-mail do CDN. Não é execução dos blocos. A comparação é por inclusão dos blocos, não prova de igualdade byte a byte de toda a página. [Resultado reproduzível](../../evidence/documentation/render-check.json).

### Inferences

- Uma conclusão sobre 0.16.3 precisa citar código/testes do snapshot. Página com proveniência 0.16.2 continua válida para o release que declara, mas não comprova a novidade assíncrona de 0.16.3. [Proveniência][d-generated]; [CHANGELOG][r-changelog].
- O conjunto das 17 rotas está fechado por navegação, sitemap, hyperlinks internos e árvore pública fixada. Isso não afirma ter auditado todo `nestarc.dev`, todos os blogs, repositórios de exemplo separados ou todos os históricos de releases. [Navegação][d-config]; [árvore][site-tree].

### Gaps

- **Zero páginas essenciais indisponíveis na seção encontrada.** Uma tentativa inicial de aquisição falhou em resolução de URL; a aquisição completa posterior terminou com os 17 HTTP 200 registrados. Não se converteu essa falha operacional transitória em ausência documental. [Manifest](../../evidence/documentation/acquisition-manifest.json).
- O SHA de `main` do site é proveniência da fonte consultada, **não atestado criptográfico do deployment**. HTML adquirido separadamente + cotejo de conteúdo sustentam a comparação, sem presumir que o servidor publicou aquele commit integralmente. [Manifest](../../evidence/documentation/acquisition-manifest.json); [cotejo](../../evidence/documentation/render-check.json).
- Os links históricos raw de `docs/integrations.md` e `docs/operations.md` no SHA `ba295fd49c9dc0f406986385b583f5325611c782` responderam 200 em `2026-11-04T13:12:52.261Z`; a árvore desse SHA inclui `docs/`. Foram sondados como proveniência de links, não contados como leitura integral de todo o arquivo histórico. A ausência atual de `docs/` em 0.16.3 não torna retroativamente inválidos esses links. [Integrações históricas](https://raw.githubusercontent.com/nestarc/nestjs-tenancy/ba295fd49c9dc0f406986385b583f5325611c782/docs/integrations.md); [operações históricas](https://raw.githubusercontent.com/nestarc/nestjs-tenancy/ba295fd49c9dc0f406986385b583f5325611c782/docs/operations.md).

## 2. Quais capacidades a documentação sustenta quando confrontada com código e testes?

### Takeaway

O quickstart contém aplicação Nest Express, comparação efetiva de memberships dentro do demo e separação SQL entre runtime e administração. Entretanto, suas credenciais são fixtures públicas e o runner documental sem `--e2e` substitui a leitura do service: **nem autenticação de produção nem isolamento PostgreSQL podem ser declarados provados por compilação/snippets**. [auth.ts:17–63][r-auth]; [app.ts:15–77][r-app]; [setup.sql:1–39][r-sql]; [verify.ts:74–134][r-verify].

### Cited Findings

#### Matriz P7 completa

Convenções: **I** = implementação corroborada por leitura; **T** = definição/assertions de teste lidas; **P** = ponto para consolidação pelo owner do domínio, sem alegar revisão completa adicional. **Todos os testes da matriz estão NÃO EXECUTADOS por P7.** Criticidade: **C** segurança bloqueadora; **A** alta; **M** média. A coluna Drizzle é avaliação preliminar de pertinência e evidência a exigir, **não decisão de API futura**.

| ID | Capacidade / claim documental e fonte | Implementado no snapshot | Teste: tipo, escopo e execução | Crit. | Adaptação Drizzle preliminar / risco | Proposta de aceite documental ou de evidência |
|---|---|---|---|---|---|---|
| P7-01 | Versão e canais separados: [agent:7–20][d-agent], [API provenance:1–8][d-generated] | I: [package:1–4][r-package] = 0.16.3; [llms:5][r-llms] idem; site/API = 0.16.2 | Metadados/GET executados; nenhum teste de pacote | A | Preservar rastreabilidade por pacote/source/site; risco de importar claim de versão errada | Cada garantia deve indicar artefato, SHA, versão e execução |
| P7-02 | Node 22/24, Nest 10/11, Prisma 6/7; Node 26 não declarado: [install:7–19][d-install] | I: [package:43–45,94–117][r-package] confirma engines/peers; [CHANGELOG:39–43][r-changelog] atualiza lanes Prisma 7 para 7.10.1 | Declaração e scripts, não compatibilidade executada P7; P6 consolida matriz | C | Não transportar peer Prisma; Node 26.13.0 do alvo exige validação própria | Separar declarado, compilado, executado e não suportado |
| P7-03 | Quickstart executável de checkout: [README:5–24,80–91][r-quick-readme] | I: [quickstart runner:18–53][r-quick-run] faz build/generate/tsc/Compose/db push/SQL/seed; [main:1–13][r-main] abre listener loopback | Runner inspecionado, não executado | A | Manter caminho reproduzível para consumidor Nest, sem exigir codegen Prisma | Checkout e pacote instalado devem ter comandos/pré-requisitos distintos |
| P7-04 | Identificação não autoriza; autenticar e verificar membership: [extractors:17,49–90][d-extractors] | I: [auth:17–40,43–63][r-auth] mapeia duas credenciais fixas para principal e compara membership; não valida JWT/IdP externo | T: [verify:83–95][r-verify], integração HTTP em processo, nega 401/403 e não alcança service; não executada | C | Separar claim, identidade confiável e autorização; não copiar credenciais/demo como auth real | Descrever demo explicitamente; suíte com principal A/tenant B rejeitado antes da operação |
| P7-05 | Auth antes de init/listen; import order/Guard não resolvem: [extractors:51–68][d-extractors] | I: [app:70–77][r-app] registra `app.use` antes de init; [middleware:55–57,113–120][r-middleware] abre contexto e aguarda hook | T: [verify:74–95][r-verify], HTTP real em processo + contexto limpo no caller; não executada | C | Pertinente a Nest independentemente do ORM; contexto ALS não é SQL | Provar ordem e ausência de herança de contexto na pipeline efetiva |
| P7-06 | Campo tenant obrigatório e writes explícitos: [install:27,187][d-install] | I: [schema:12–19][r-schema] UUID requerido/index; [app:32–36,53–59][r-app] só usa name do body e tenant do contexto; [seed:1–5][r-seed] fornece fixtures A/B | T: [verify:109–113][r-verify], HTTP/Prisma/PG quando habilitado; não executada | C | Tipos/constraints do Drizzle não podem depender de injeção mágica; risco de body spoofing e nested writes | Testar insert/update/upsert, tenant explícito e spoofing com role runtime |
| P7-07 | Roles separadas + FORCE + guard não vazio: [install:25–59][d-install] | I: [database:1–5][r-database] URLs separadas; [SQL:7–19,21–37][r-sql] flags/grants/UUID/RLS/restrictive guard | T: [verify:115–132][r-verify] rolsuper/bypass, no-context SELECT, cross UPDATE/INSERT; doctor active no runner [125–137][r-doc-run]; não executados | C | Preservar sem privilégio implícito; FORCE não neutraliza superuser/BYPASSRLS | Verificar role efetiva, ownership, grants e todas as tabelas no PG real |
| P7-08 | Model fail-closed default; não substitui RLS: [agent:35][d-agent], [API:2763–2784][d-api] | I: [extension:125–128,147–166][r-extension] só `$allModels/$allOperations`; falta de contexto lança, salvo exceções explícitas | T: [verify:74–75][r-verify] checa erro antes de DB; [PG extension:75–119][r-e2e-extension] contém A/B/concorrência; não executados | C | Não inferir interceptor transparente Drizzle; classificar operação por mecanismo real | Falta de contexto deve falhar na superfície prometida; SQL real testa isolamento |
| P7-09 | Raw fora do hook, transação explícita: [install:165,195–218][d-install], [SECURITY:60–64][r-security] | I: [extension:147–214][r-extension] não instala hook raw; [transaction:62–79][r-transaction] configura e chama callback na tx | T: [PG extension:319–349][r-e2e-extension] usa helper para modelos; P2 cobre raw específico; **P7 não prova execução raw pela fixture de compilação** | C | Pertinência central; risco de ALS dar aparência de SQL scoped fora da tx | Exigir query/raw e set_config parametrizado na mesma conexão, incluindo falhas/rollback |
| P7-10 | Helper público e forwarding; transparente deprecated: [install:197–238][d-install], [migration:480][d-migration] | I: [transaction:65–79][r-transaction] fail antes da tx + maxWait/timeout/isolation; [extension:138–143,195–208][r-extension] depende de `_createItxClient`/metadata no modo opt-in | T: [PG extension:300–411][r-e2e-extension] distingue helper e modo interno; não executado; ressalva Prisma6 adapter/maxWait é documental | C | Não reproduzir internals Prisma; preservar requisito transacional via API pública comprovada do driver/ORM | Relatar exata lane; não prometer timeout/admission que só foi encaminhado |
| P7-11 | `withoutTenant`/`sharedModels` não desabilitam RLS: [agent:36–37][d-agent], [install:193][d-install] | I: [service:56–63][r-service] limpa ALS; [extension:158–166][r-extension] passa query sem set_config/injeção/check | T: [PG extension:100–108][r-e2e-extension] espera 0 rows sem tenant; [285–297][r-e2e-extension] shared Country lê; não executado | C | Exceção client-side não é capacidade administrativa; conexões privilegiadas precisam fronteira própria | Demonstrar DB RLS continua ativa e auditar qualquer administração autorizada |
| P7-12 | Auto-inject top-level, não altera tipos nem nested: [install:181–187][d-install] | I: [extension:169–192,218–229][r-extension] overwrite create/createMany/createManyAndReturn/upsert.create; remove campo de upsert.update | T: [PG extension:274–283][r-e2e-extension] create via `any`; não é prova de ergonomia strict; [fixture:202–329][r-fixtures] não cobre todo write | C | Reavaliar pertinência, não portar mutação ORM por equivalência de nomes | Tipos strict + runtime real para cada operação/invariante; documentar nested separadamente |
| P7-13 | Cinco extractors, slug validator e primeiro não nulo: [extractors:7–169][d-extractors] | I parcial corroborada: [middleware:36–47,67–90][r-middleware] extrai depois valida; fixtures preservam os cinco [8–75][r-fixtures]; P1 revisa cada extractor | T: [verify:67–69][r-verify] raw URL fallback; 21 snippets strict no runner [56–92][r-doc-run]; não executados | A | Núcleo de identificação pode independer do ORM; risco de validar slug como UUID ou fallback após resultado inválido | Explicar formato e regra de precedência; testar raw URL e fonte inválida |
| P7-14 | JWT decoder não autentica: [extractors:35–55][d-extractors] | I: [JWT:9–25,46–65][r-jwt] Bearer case-insensitive/whitespace, 3 partes, payload JSON, exp/nbf numéricos, String(claim), sem verificação criptográfica | T: [JWT spec:3–69,109–120][r-jwt-test] usa assinatura falsa, relógio mockado e coação; unitário, não executado | C | Preservar fronteira externa de auth; não chamar decoder de verificador | Corrigir literal sobre expiry e instrução AuthGuard; provar upstream e membership |
| P7-15 | Cross-check `required=false` default, reject/log: [hooks:84–104][d-hooks] | I: [middleware:44–51,92–109][r-middleware] null pode passar; log continua; igualdade não verifica assinatura/membership | T: fixture compila shape [187–199][r-fixtures]; comportamento profundo P1; não executado | C | Não tratar comparação de duas alegações como autenticação | Casos match/mismatch/missing secundário e bypass de auth devem ser explícitos |
| P7-16 | Hooks awaited e skip exige resposta: [hooks:9–82][d-hooks] | I: [middleware:77–83,113–120][r-middleware] aguarda hooks; skip não chama next; [guard:42–45][r-guard] exige tenant depois | T: fixtures [132–184][r-fixtures] compilam formas Express/Node, não as executam; HTTP demo não testa todo hook | A | Não confundir hook de autorização aguardado com evento observacional não aguardado | Status/response por adapter e fechamento da requisição testados em runtime |
| P7-17 | Bypass decorator só afasta Guard: [agent:39][d-agent], [API:4469–4486][d-api] | I: [guard:22–44][r-guard] só HTTP; bypass não limpa contexto nem policies | T: fixture health [299–312][r-fixtures] apenas compilação; P1 testa decorator/guard | C | Preservar distinção rota pública/contexto/SQL/autoridade | Request com tenant continua scoped; decorator nunca é autorização cross-tenant |
| P7-18 | HTTP/Bull/Kafka/gRPC propagam identidade sem transporte obrigatório: [rpc:7–98][d-rpc] | P4 dono da implementação; API tipa carriers estruturais [API:7–647,3745–3814][d-api]; não é assinatura de mensagem nem ACL | Testes unitários de carriers e lane Redis são de P4; P7 não os executou | C | Integrações opcionais pertinentes; header/job/metadata continua não confiável na entrada | Cada transporte precisa round-trip, ausência e fronteira de autorização separada |
| P7-19 | Restauração RPC + validator explícito no 0.x: [rpc:100–180][d-rpc] | I: [interceptor:16–39,105–165,167–299][r-interceptor] opt-in; sem validator aceita string não vazia; restaura contexto no subscribe/teardown | T: [interceptor spec:545–601,607–715][r-interceptor-test] diagnóstico redigido, legacy string e contexto vazio; unitário, não executado | C | Não herdar confiança de carrier; não inferir auth automática para workers | Validar produtor/principal antes do efeito; false validator nunca chama handler |
| P7-20 | Missing-context ignore/warn/throw e reporters isolados: [rpc:124–157][d-rpc] | I: [diagnostics:38–48,63–94,119–132][r-diagnostics] default ignore; callbacks retornados são observados sem esperar em 0.16.3 | T: [diagnostics spec:99–164,243–269][r-diagnostics-test] promises rejeitadas não substituem policy; unitário não executado | C | Distinguir política por recurso: recursos podem retornar null, carriers passar adiante e cache pular; nada equivale a RLS | Exemplificar safe handling de null/throw e rejeição assíncrona com versão correta |
| P7-21 | Cache tenant-prefixed, shared explícito, TTL ms: [caching:33–76,112–125][d-cache] | I: [cache interceptor:70–116][r-cache] usa length prefix; shared separado; sem tenant retorna undefined ou diagnostics throw | Implementação lida; suite cache P5 e consumer/P6; exemplo com TTL 60_000; não executado | C | RLS não protege cache, chave não autoriza principal; separator externo não remove colon do length prefix | A/B mesma rota/chave não compartilham; shared intencional; ausência nunca usa chave sem namespace |
| P7-22 | ResourceKey collision-safe, separator não vazio/não só dígitos: [resources:25–67][d-resources] | I: [resource key:26–54][r-key] valida constructor e gera prefixo com comprimento | Testes de keys [tenant-resources:13–75][r-resource-test] são unitários; nenhum Redis real executado P7 | C | Pertinente fora do banco, sem adotar API futura; risco de migração inferir dono por chave ambígua | Válidos mantêm formato; inválidos falham mesmo ignore/warn; sem fallback não scoped |
| P7-23 | Search só invoca adapter com tenant/index: [resources:69–109][d-resources] | I: [search:33–47][r-search] passa scope ou retorna null; não implementa filtro do vendor | Unitários de adapter [tenant-resources:77–105][r-resource-test]; não testam serviço de busca real; não executados | C | Scope explícito não prova enforcement no backend de busca | Aceite por vendor só depois de integração que verifica mapeamento e A/B |
| P7-24 | Eventos/OTel opcionais e versão assíncrona: [testing:31–81][d-testing], [API:1225–1300,3820–3858][d-api] | I: [events:6–68][r-events] e [diagnostics:119–132][r-diagnostics] contêm throws/promises retornadas 0.16.3; site usa 0.16.2 | T: [event spec:68–86][r-event-test] rejeição; diagnostics spec acima; não executados | A | Audit crítico não pode depender de evento não aguardado; privacidade/cardinalidade próprias | Separar hooks awaited, observabilidade best-effort e mudança 0.16.3; não logar carrier/segredos |
| P7-25 | CLI init/check/doctor e active read-only: [cli:7–73][d-cli] | P3/P2 validam internals; I P7: [runner:125–137][r-doc-run] exige doctor healthy para demo | Doc-e2e contém doctor live; sem execução P7. Check estático não equivale a live RLS | C | Adaptar leitura de schema Drizzle somente em estudo posterior; não portar parser Prisma | Distinguir drift, catálogo e active probe; ausência de fixtures é inconclusivo |
| P7-26 | Test module/withTenant/isolation helper: [testing:7–29][d-testing] | I: [helper:25–62][r-isolation] faz reads concorrentes, erro se ambos vazios, valida tenant de cada linha; contexto não autentica | Unit spec possui empties/third-party leak; P1 dono; não executado P7 | C | Preservar qualidade do oracle sem acoplar delegate Prisma; um tenant vazio ainda não prova fixture correta | Esperar registros de A e B separadamente e testar third-party leaks |
| P7-27 | test:docs strict snippets + links: [quick README:87][r-quick-readme] | I: [runner:26–53,56–92][r-doc-run] segue links locais, ignora HTTP; cria arquivos TS virtuais e redefine imports bootstrap | **21 fixtures** [JSON:1–332][r-fixtures], 13 HTTP + 8 API, source0.16.2; compilação não executada e não é crawl do site | A | Um exemplo compilável é pré-condição, não garantia RLS; risco de drift live/frozen | Declarar corpus/versão exatos e não dizer "todos snippets do site testados" |
| P7-28 | Teste HTTP sem listener: [quick README:87][r-quick-readme] | I: [verify:14–60,77–95][r-verify] emite request real no servidor Nest/Express; substitui `projects.list` por probe | Integração HTTP em processo, autenticação/ordem/body/context/fail-closed; não rede/compressão/DB; não executada | C | Separar testes middleware e banco; remover stub só na lane específica | Resultado precisa informar `QUICKSTART_VERIFY_DATABASE` e modo, não só "E2E" |
| P7-29 | test:docs:e2e PG/HTTP real: [quick README:89][r-quick-readme] | I: [runner:99–149][r-doc-run] Compose único, porta loopback dinâmica, doctor active, cleanup em finally | T: [verify:97–134][r-verify] reads concorrentes A/B, create com body spoofado, SELECT sem contexto, UPDATE e INSERT cross-tenant, cleanup DELETE; não executado | C | Boa evidência a reproduzir com Drizzle e role real; não cobre sozinho toda superfície | Exigir logs ambiente/versões e complementar rollback/cancelamento/reuse/DML conforme superfície suportada |
| P7-30 | Distribuição utilizável fora do repo: [agent:44][d-agent], [README:87–100][r-readme] | I: [package:7–40,49–72][r-package] separa exports e empacota example, mas exclui client gerado; não inclui scripts de repo | P6 valida pack/install/consumer. P7 não fez instalação nem smoke consumer | A | Quickstart com root lockfile não prova pacote Drizzle consumível | Build/declarations/exports + instalação tarball em Nest externo precisam evidência própria |
| P7-31 | PgBouncer e matriz exata, managed/Data Proxy fora: [install:234–238][d-install], [SECURITY:77–81][r-security] | Declaração do site Prisma7.10.0; [CHANGELOG:39–43][r-changelog] informa lanes atuais7.10.1; P2 implementa testes pooler | Site enumera commit/rollback/timeout/contention/reuse; sem execução P7 | C | Não transportar suporte de pooler/driver do Prisma para Drizzle | Testar versão/config/driver exatos; generalização managed segue pendente |
| P7-32 | Sem timing guarantee/zero ALS overhead: [benchmark:7–48][d-bench] | I contextual: [bench README:3–13,39–68][r-bench-readme] baseline D−C, warmup50/500, ordem fixa, artifact histórico dirty; P2 revisa dados completos | Cotejo documental; nenhum benchmark P7 e nenhum recálculo das 2.500 amostras nesta partição | A | Não afirmar Drizzle mais rápido; comparar mesmas roles/policies/linhas; risco de ruído/order effect | Guardar raw/environment/SHA e limitar inferência ao cenário medido |
| P7-33 | Migration/rollback requer runtime/parsers/keys e SQL 0.16: [migration:469–534][d-migration] | I: schema/RLS/config/defaults e separator corroborados acima; [CHANGELOG:13–17][r-changelog] patch0.16.3 sem migração, ausente no site | Procedimentos documentais não foram executados; versão histórica não significa suporte atual | C | Registro de mudanças compatíveis/incompatíveis necessário ao futuro pacote; sem adotar política de release agora | Rollback não pode remover proteção nem depender de pacote antigo + lockfile novo |
| P7-34 | Tipos HTTP neutros não provam todos adapters: [install:246–248][d-install], [API:3482–3571][d-api] | Quickstart é Express; fixtures incluem casts Response/ServerResponse [156–184][r-fixtures]; path raw test isolado [verify:67–69][r-verify] | Estrutural/type-level + Express em processo; Fastify real não executado/provado P7 | A | Não anunciar compatibilidade Fastify/WS por shape de tipos | Lane de adapter real com ordem, cookies, path, resposta e erros antes de declarar suporte |

#### Leitura específica dos 12 paths atribuídos

`README.md`, `app.ts`, `auth.ts`, `database.ts`, `main.ts`, `schema.prisma`, `seed.sql`, `setup.sql`, `verify.ts`, `scripts/quickstart.js`, `scripts/test-docs.js` e `test/fixtures/http-api-snippets.json` estão todos no [ledger P7](../../evidence/review-P7.tsv), com range contínuo integral e hash original. Não foi transferida responsabilidade primária por paths de outro owner. Leituras adicionais de implementação/testes foram somente corroboração de claims desta matriz, não declaração de cobertura completa de seus domínios.

### Inferences

- O demo contém autorização real **no sentido limitado de executar comparação principal→membership antes da operação**; seria incorreto descrevê-lo como “só extrai header sem autorizar”. Seria igualmente incorreto promovê-lo a sistema de autenticação de produção: o principal vem de mapa estático com credenciais públicas, sem IdP, assinatura, revogação ou store de memberships. [auth:17–63][r-auth].
- A ausência de tenant filter no `findMany` do demo torna o teste DB útil para isolar a contribuição de RLS, mas apenas quando a role/policies e `QUICKSTART_VERIFY_DATABASE=1` forem de fato usadas. A branch de teste sem DB retorna probe sintético. [app:27–29][r-app]; [verify:77–107][r-verify].
- O guard SQL não vazio é defesa contra contexto ausente/resetado; ele **não autentica o tenant nem torna segura uma policy permissiva adicional que autorize tenants indevidos**. O próprio setup alerta para revisão das policies adicionais. [SQL:31–37][r-sql].

### Gaps

- Gate de **leitura documental P7 concluído**; gate de **execução/garantias de isolamento não concluído por P7**. Não há logs de execução de `test:docs`/`test:docs:e2e` nesta partição. Resultados dos outros owners só devem entrar na síntese com seu ambiente, comandos, exit codes e limitações.
- Quickstart não afirma cobrir todos os writes, raw, prepared statements, relações/nested, rollback de callback, pool reuse prolongado, cancelamento HTTP, jobs, Kafka/gRPC reais ou qualquer autenticação externa. Essas garantias não podem ser derivadas de seus 21 snippets nem de `verify.ts` isoladamente. [Corpus fixtures][r-fixtures]; [verify completo][r-verify].
- As roles do setup são criadas se ausentes; não há `ALTER ROLE` normalizando uma role já existente. O uso previsto é container descartável novo; reusar infraestrutura preexistente exige checar a role real, não tratar o comentário como prova de flags atuais. [SQL:5–10][r-sql]; [quick README:24,78,89][r-quick-readme].

## 3. Quais divergências, hipóteses falsificadas e melhorias merecem decisão posterior?

### Takeaway

As divergências substantivas são de **proveniência, ordem de autenticação, precisão do decoder JWT, exposição do cliente base no snippet, alcance dos testes documentais e legibilidade do HTML servido sem JavaScript**. A referência já documenta corretamente vários limites críticos — raw, bypass client-side, validação RPC opt-in e baseline de performance —; não há evidência para acusá-la de prometer isolamento universal ou overhead zero na documentação atual. [Agent][d-agent]; [installation][d-install]; [JWT source][r-jwt]; [API][d-api]; [benchmark][d-bench].

### Cited Findings

#### Divergências documentado × implementado × testado

| ID | Divergência / evidência | Classificação e consequência |
|---|---|---|
| P7-D01 | Site/agent/API mostram0.16.2; snapshot/README/llms são0.16.3. API `onMissing` é `(diagnostic)=>void` em [API:3820–3846][d-api]; source0.16.3 explicita promises observadas sem await em [diagnostics:38–48,119–132][r-diagnostics], com testes [99–164,243–269][r-diagnostics-test] | Drift temporal demonstrado, não assinatura falsa da API0.16.2. O site não explica a correção/limitação nova; não projetar resultado0.16.3 no release antigo |
| P7-D02 | [API:451–458][d-api] e [JWT JSDoc:30–35][r-jwt] citam `@nestjs/passport AuthGuard` como auth prévia; [extractors:51–55][d-extractors] alerta que Guard roda depois da extração | Contradição de orientação de segurança. A instrução “já validado antes” é correta, mas o exemplo de mecanismo Guard é inadequado ao middleware padrão |
| P7-D03 | [extractors:49][d-extractors] diz que não verifica expiry; [JWT:16–25,59][r-jwt] rejeita exp/nbf numéricos; [unit:45–69][r-jwt-test] prevê esses dois casos | Literal documental inexato. A rejeição temporal superficial não verifica assinatura/issuer/audience, nem transforma claim em identidade confiável |
| P7-D04 | [installation:117][d-install] declara `public readonly base`, mas [136–139][d-install] exige base privado; demo [app:17–24][r-app] de fato é private | Snippet contradiz o encapsulamento recomendado. Risco de serviço/controlador alcançar client sem extensão; RLS continua sendo a barreira, mas fail-closed client-side pode ser contornado |
| P7-D05 | [quick README:87][r-quick-readme] corretamente fala em fixtures0.16.2; runner [26–53][r-doc-run] só verifica links locais e ignora HTTP, e [56–92][r-doc-run] compila corpus congelado, não os guias atuais do site | “test:docs testa toda documentação oficial” seria conclusão falsa. São 21 blocos de http.md/api.md históricos, não todos os blocos site/API/SQL |
| P7-D06 | HTML público contém `__cf_email__` e `data-cfemail` para `tenancy@0.16.x`; leitura sem JS mostra `npm install @nestarc/[email protected]`. Afeta installation/migration e exemplo inline de modules; fonte fixada preserva comandos corretos | Diferença fonte→CDN/consumo por agentes. Não se demonstrou falha em navegador após email-decode.js; o defeito observado é no HTML/text fetch sem JavaScript. [Espelho](../../evidence/documentation/public/packages__tenancy__installation.txt), linhas3–7; [migration](../../evidence/documentation/public/packages__tenancy__migration.txt), linhas84,141,244,253,364,466,484,518; [modules](../../evidence/documentation/public/api__tenancy__modules.txt), linha7; [cotejo/decodificação](../../evidence/documentation/render-check.json) |
| P7-D07 | API [4327–4358][d-api] imprime interseção com `TenantContextInterceptorDiagnosticOptions`, mas não expande sua declaração/props; source [16–24][r-interceptor] contém `validateTenantId`, `diagnostics`, `resource` | API gerada existe, mas é incompleta nesse ponto de descoberta. Guia RPC [159–180][d-rpc] supre o exemplo. Não é ausência de implementação |
| P7-D08 | Installation ainda descreve lane Prisma7.10.0 [218,238][d-install]; CHANGELOG0.16.3 avança lanes para7.10.1 [39–43][r-changelog] | Compatibilidade versionada deve distinguir documentação de0.16.2, execução histórica e lanes atuais; não copiar números como matriz universal |
| P7-D09 | [helper:38–43][r-isolation] só rejeita se **ambos** vazios; [testing:29][d-testing] manda afirmar fixtures A/B separadamente | Limite já explicado pelo guia, não bug documental novo. Sem oracle adicional, um tenant vazio não garante setup/visibilidade correta |

#### Hipóteses falsificadas pela evidência

1. **“Não existe API Reference.”** Falso: quatro páginas públicas, módulos core/cache/testing e source release imutável demonstrados. [Módulos][d-modules]; [proveniência][d-generated].
2. **“O site é a documentação 0.16.3 porque main do pacote é0.16.3.”** Falso: versão pública/API0.16.2 e SHA do site separado. [Agent:7][d-agent]; [package:3][r-package].
3. **“O quickstart não faz autorização nenhuma.”** Falso: existe comparação de membership; o que falta é auth/lookup de produção fora do demo. [auth:17–63][r-auth].
4. **“Bearer/JWT extraído já é autenticação.”** Falso: testes aceitam assinatura sintética; implementação decodifica sem crypto. [JWT unit:3–22][r-jwt-test]; [JWT:46–65][r-jwt].
5. **“JWT só decodifica e ignora qualquer janela temporal.”** Falso literal: exp/nbf numéricos são checados, ainda sem confiança criptográfica. [JWT:16–25][r-jwt]; [unit:45–69][r-jwt-test].
6. **“test:docs prova RLS real.”** Falso: branch sem DB substitui list e termina antes das queries PG; a branch DB e doctor são explicitamente separadas. [verify:77–98][r-verify]; [runner:99–138][r-doc-run].
7. **“withoutTenant/sharedModels desligam RLS, raw é protegido automaticamente ou RPC valida UUID por padrão.”** Falso nos três casos; docs atuais e implementação concordam com limites. [agent:35–40][d-agent]; [extension:147–166][r-extension]; [interceptor:128–136,274–299][r-interceptor].
8. **“A referência atual promete overhead zero/Drizzle será mais rápido.”** Não sustentado: guia atual nega timing guarantee e baseline errado; não há comparação Drizzle nesta evidência. [benchmark:7–48][d-bench]; [bench README:3–13,60–68][r-bench-readme].

#### Melhorias candidatas — sem selecionar API pública futura

**P7-M01 — Proveniência e semântica coerentes por release.**
- **Problema:** consumidor pode misturar source0.16.3, API0.16.2 e lane antiga; correção assíncrona não aparece no site.
- **Evidência:** P7-D01/D08; [CHANGELOG:13–33,39–43][r-changelog]; [API provenance][d-generated].
- **Impacto:** inferência incorreta sobre rejeições assíncronas e versões efetivamente testadas.
- **Alternativas:** manter documentação congelada e destacar versão; promover site/API junto a cada release; manter versões navegáveis com links cruzados.
- **Recomendação/tradeoffs:** exigir manifest pacote/source/site e aviso de diferença, sem reescrever história de releases; sincronizar custa manutenção, congelar exige sinalização inequívoca.
- **Aceite proposto:** cada claim de compatibilidade/fix identifica versão e teste executado; delta0.16.2→0.16.3 é visível sem inferência de main.
- **Decisão pendente:** política editorial/release do projeto; não definida nesta Etapa 1.

**P7-M02 — Contrato documental de confiança para HTTP e workers.**
- **Problema:** JSDoc gerado ainda sugere Guard prévio e frase sobre expiry não corresponde ao comportamento; demo pode ser confundido com auth de produção.
- **Evidência:** P7-D02/D03; [auth:17–21][r-auth]; [extractors:49–55][d-extractors]; [RPC:178–180][d-rpc].
- **Impacto:** efeito tenant-scoped pode usar identidade apenas alegada antes da autorização correta.
- **Alternativas:** verificar token externo em middleware; consumir principal já verificado; claim decoder apenas com aviso e checks de membership; em transportes, autorização antes do handler de efeitos.
- **Recomendação/tradeoffs:** documentação deve separar identificação, formato, autenticidade e membership e mostrar ordem executável; não incorporar um IdP obrigatório ao núcleo. Check temporal sem crypto deve ser chamado de filtro de formato/tempo, não autenticação.
- **Aceite proposto:** teste de credencial inválida, principal A/tenant B, claim com assinatura falsa, evento/hook anterior ao Guard, e mensagem sem autorização, sem copiar segredos do demo.
- **Decisão pendente:** mecanismo de composição seguro a avaliar pelos owners; nenhuma API nova selecionada.

**P7-M03 — Limites ORM e cliente base que não induzam falsa proteção.**
- **Problema:** snippet declara base público enquanto texto exige privado; proteção automática da referência limita-se a model hooks e não cobre raw/ITX por magia.
- **Evidência:** P7-D04; [extension:147–214][r-extension]; [transaction:62–79][r-transaction]; [installation:136–139,195–220][d-install].
- **Impacto:** consumidor pode executar query fora da transação/configuração prometida ou chamar caminho sem fail-closed.
- **Alternativas:** wrapper transparente se demonstrável; transação explícita; client de infraestrutura encapsulado; ferramentas de diagnóstico de caminhos não protegidos.
- **Recomendação/tradeoffs:** começar a avaliação Drizzle por garantias observáveis e APIs documentadas, sem herdar nomes/internals Prisma; não decidir transparência sem prova. Encapsulamento reduz escapes acidentais, mas não transforma RLS em autorização.
- **Aceite proposto:** mapa por operação (model/raw/prepared/relation/nested/transaction), set_config bound na mesma conexão, role efetiva e testes de falha/rollback, mais exemplo sem base injetado em controllers.
- **Decisão pendente:** arquitetura/API Drizzle é Etapa 2 e permanece aberta.

**P7-M04 — Dois gates documentais e um gate de banco/artefato, sem confundi-los.**
- **Problema:** corpus strict congelado e HTTP stub podem ser promovidos indevidamente a cobertura de toda documentação e RLS.
- **Evidência:** P7-D05/D09; [runner:26–92][r-doc-run]; [verify:77–134][r-verify]; [quick README:87–89][r-quick-readme].
- **Impacto:** regressão de snippet remoto, ausência de fixture ou role errada pode ficar invisível atrás de “docs passaram”.
- **Alternativas:** fixtures versionadas somente; extração automática do site/source fixado; quickstart executável único; lanes separadas de tipos, HTTP e PostgreSQL/consumer.
- **Recomendação/tradeoffs:** declarar corpus e lane em cada resultado; usar fontes executáveis compartilhadas quando viável e testes de consumidor separados. Extrair todo bloco exige identificar snippets conceituais/históricos, não tentar compilá-los cegamente.
- **Aceite proposto:** relatórios diferenciam links locais/remotos, compile, HTTP em processo, PG real e artefato instalado; A e B têm registros esperados explícitos; todo PASS possui comando/ambiente/exit code.
- **Decisão pendente:** extensão da automação e gates, sem executar install ou testes no snapshot.

**P7-M05 — Testar texto servido a leitores sem JavaScript.**
- **Problema:** CDN interpreta `package@version` como e-mail e muda comandos de instalação no HTML sem JS.
- **Evidência:** P7-D06; [render-check](../../evidence/documentation/render-check.json); [fonte installation:9–13][d-install].
- **Impacto:** WebFetch, agentes e cópia de texto estático podem perder a versão correta embora Markdown/build estejam corretos.
- **Alternativas:** desabilitar obfuscação só em code/content; marcar regiões no-email; disponibilizar fonte canônica/plaintext; teste pós-deployment que decodifica e também valida saída sem JS.
- **Recomendação/tradeoffs:** preservar comandos literais no HTML/llms e testar fonte→deployment; proteção de e-mail da área editorial não deve reescrever instruções de pacote. Isso é problema de consumo de documentação, não falha RLS.
- **Aceite proposto:** fetch estático contém `@nestarc/tenancy@<versão>` correto; API inline e migration também; não depender de execução de script do CDN.
- **Decisão pendente:** configuração do site/CDN da futura documentação.

**P7-M06 — Exceções e recursos fora do banco auditáveis e não implícitos.**
- **Problema:** transporte de tenant, chaves e shared cache podem parecer autorização; modo ignore não é bloqueio universal de recurso.
- **Evidência:** [RPC:124–180][d-rpc]; [resources:48,102–109][d-resources]; [cache:76,123][d-cache]; [interceptor:108–136][r-interceptor].
- **Impacto:** fallback não scoped ou handler de side effect pode operar sem autorização apesar de isolamento correto no PG.
- **Alternativas:** política throw por fluxo; warn em rollout controlado; recursos retornam null sem acesso; shared namespaces explicitamente públicos; adapters opcionais com suites próprias.
- **Recomendação/tradeoffs:** documentar resultado exato de ausência por caminho e exigir fronteiras de confiança; não transportar default0.x ignore como requisito do novo pacote. Throw pode quebrar consumidores existentes, devendo ser decisão explícita, não feature presumida.
- **Aceite proposto:** dois tenants com mesma chave lógica, nenhum fallback global, produtor e consumidor testados separadamente, nenhum segredo/ID variável em labels.
- **Decisão pendente:** defaults/superfície de integrações Drizzle e observabilidade.

**P7-M07 — Evidência de performance reprodutível, sem claims comparativos prematuros.**
- **Problema:** única execução histórica usa árvore dirty e runtime anterior ao mínimo atual; ordem fixa e cenário sequencial não representam todo workload.
- **Evidência:** [bench README:41,58–68][r-bench-readme]; [benchmark:38–48][d-bench].
- **Impacto:** números de Prisma/ambiente histórico não predizem overhead Drizzle ou produção atual.
- **Alternativas:** repetir cenários equivalentes com fontes limpas; variar ordem/concurrency com metodologia registrada; microbenchmark ALS separado apenas para hipótese específica; nenhum número até haver medição.
- **Recomendação/tradeoffs:** manter o rigor atual D−C e artifact raw, medir novamente apenas em ambiente descartável autorizado e runtime-alvo. Mais cenários custam tempo; não são autorização para implementar benchmark agora.
- **Aceite proposto:** SHA/dirty/hashes/driver/Node/PG/pool/policies/rows/warmup/raw/percentis retidos, múltiplas execuções e limites explícitos; nenhuma afirmação de “Drizzle mais rápido” por abstração.
- **Decisão pendente:** plano experimental posterior e budget; sem execução nesta pesquisa.

### Inferences

- A maior melhoria reaproveitável não é cosmética: é manter **o caminho demonstrado de confiança→contexto→transação→RLS** e separar isso dos canais best-effort e da compilação de exemplos. [README:102–149][r-readme]; [verify][r-verify].
- A documentação atual já corrigiu claims históricos de shared models “bypass RLS entirely” e performance sem raw provenance; o CHANGELOG antigo é histórico, não contrato atual. Não duplicar recomendações de correções já feitas como se fossem lacunas abertas. [Agent:35–42][d-agent]; [benchmark:36–40][d-bench]; [CHANGELOG][r-changelog].

### Gaps

- Nenhuma melhoria acima foi aprovada como requisito/contrato da futura biblioteca. A síntese deve pedir decisão a partir de problema/evidência, sem escolher API pública nesta etapa.
- Não há comprovação P7 de suporte Node26.13.0, Drizzle, autenticador externo, Fastify real, managed pooler, performance atual, cobertura numérica de testes ou aprovação de gate funcional. Leitura integral e aquisição de URLs não substituem esses resultados.
- Scripts auxiliares de aquisição/análise foram criados fora do snapshot em `T/opencode/p7-acquire-docs.py` e `T/opencode/p7-inspect-docs.py`; espelhos e manifests são evidências. O alvo recebeu somente pesquisa/ledgers, não Prisma instalado, implementação, contratos da Etapa 2 ou relatório final.

[site-tree]: https://api.github.com/repos/nestarc/nestarc.dev/git/trees/957041a7b79d0c54868f93f71ec1c0406c951cca?recursive=1
[d-config]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/.vitepress/config.mts
[d-generated]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/.generated.json
[d-api-readme]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/README.md
[d-intro]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/index.md
[d-install]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/installation.md
[d-agent]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/agent-guide.md
[d-extractors]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/extractors.md
[d-hooks]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/lifecycle-hooks.md
[d-rpc]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/microservice.md
[d-resources]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/non-http-resources.md
[d-cache]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/caching.md
[d-cli]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/cli.md
[d-testing]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/testing.md
[d-migration]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/migration.md
[d-bench]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/packages/tenancy/benchmark.md
[d-ko]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/ko/packages/tenancy/index.md
[d-api]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/index.md
[d-api-cache]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/cache.md
[d-api-testing]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/testing.md
[d-modules]: https://github.com/nestarc/nestarc.dev/blob/957041a7b79d0c54868f93f71ec1c0406c951cca/api/tenancy/modules.md
[r-package]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/package.json
[r-readme]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/README.md
[r-security]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/SECURITY.md
[r-llms]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/llms.txt
[r-agents]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/AGENTS.md
[r-changelog]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/CHANGELOG.md
[r-quick-readme]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/README.md
[r-app]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/app.ts
[r-auth]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/auth.ts
[r-database]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/database.ts
[r-main]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/main.ts
[r-schema]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/schema.prisma
[r-seed]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/seed.sql
[r-sql]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/setup.sql
[r-verify]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/examples/quickstart/verify.ts
[r-quick-run]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/quickstart.js
[r-doc-run]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/scripts/test-docs.js
[r-fixtures]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/fixtures/http-api-snippets.json
[r-extension]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/prisma-tenancy.extension.ts
[r-transaction]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/prisma/tenancy-transaction.ts
[r-service]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/services/tenancy.service.ts
[r-jwt]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/extractors/jwt-claim.extractor.ts
[r-jwt-test]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/jwt-claim.extractor.spec.ts
[r-middleware]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/middleware/tenant.middleware.ts
[r-guard]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/guards/tenancy.guard.ts
[r-interceptor]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/propagation/tenant-context.interceptor.ts
[r-interceptor-test]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-interceptor.spec.ts
[r-diagnostics]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/diagnostics/tenant-context-diagnostics.ts
[r-diagnostics-test]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-context-diagnostics.spec.ts
[r-events]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/events/tenancy-event.service.ts
[r-event-test]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenancy-event.service.spec.ts
[r-cache]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/cache/tenant-cache.interceptor.ts
[r-key]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-resource-key.ts
[r-search]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/resources/tenant-search.ts
[r-resource-test]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/tenant-resources.spec.ts
[r-isolation]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/src/testing/expect-tenant-isolation.ts
[r-e2e-extension]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/test/e2e/prisma-extension.e2e-spec.ts
[r-bench-readme]: https://github.com/nestarc/nestjs-tenancy/blob/81f97585b706289709ed51a68e242cc78e1c02fe/benchmarks/README.md
