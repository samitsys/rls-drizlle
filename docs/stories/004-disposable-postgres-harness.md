---
story_id: "004"
depends_on: ["002"]
---

# 004 — Harness PostgreSQL descartável e privado

## Status

Done

ADR 0003 lido e compatível com este recorte privado; parecer técnico
favorável condicionado à implementação/QA. Não equivale a prova DB nem G3/G4 PASS.

## Solicitação / Story

Como mantenedor, quero um harness privado operável por CLI que crie e destrua apenas
seus recursos, para viabilizar testes PostgreSQL futuros sem atingir bancos alheios.

Executor: `@dev`. Recorte validado tecnicamente no ADR 0003. QA de segurança
operacional independente do executor; especialista DB pode apoiar sem autoaprovação.

## Contexto, fontes e dependências

- Solicitação direta: U02 em paralelo a U01 diagnóstico/U10 corpus, não executor RLS.
- `docs/planning/scope-and-sequencing.md`, F12/U02/PO-2: ownership, dois runs e oracle
  antes de qualquer teste destrutivo; não é CLI pública `doctor/init/check`.
- `docs/planning/verification-strategy.md`, §§1/2/5/6: endpoint próprio, login direto,
  roles segregadas, cleanup com falha propagada, PostgreSQL18 e evidência por lane.
- `docs/stories/002-library-foundation.md`: Done/QA PASS do core sem DB; ADR 0002,
  decisão 2: um workspace, um lock, website isolado e tooling fora do runtime.
- `docs/decisions/0003-independent-verification-wave.md`, §§2/4/6/7: runner
  Docker/psql sem driver JS, criação local, unitários e lanes reais de falha/sinais.
  Os paths exatos desta story refinam as sugestões do ADR sem mudar sua semântica.

Docker ativo e imagem local `postgres:18.6-alpine` foram informados na delegação:
reconfirmar na execução. Isso não autoriza reutilizar containers, redes ou volumes.
Depende apenas de 002 Done, contratos e ADR 0003; não de U01 integral ou 003/005.
Não importar Drizzle/Nest/pg, inclusive tipos/transitivos, no harness ou runtime.

## Acceptance Criteria

1. **Tooling privado, compilado e sem deps novas.** Harness em TypeScript sob testes,
   ESM/NodeNext, strict e `skipLibCheck:false`; CLI privada e testes `node:test` com
   ferramentas já declaradas e Docker CLI. Nada em `src/`, exports, runtime deps,
   novos workspaces ou framework monorepo. Conexão TCP por cliente CLI nativo da
   imagem: `psql -X`, `ON_ERROR_STOP`, argv explícito, SQL fechado por stdin e parsing
   estrito. Subprocessos assíncronos, `shell:false`, executável conhecido, saída e
   duração limitadas; não bloquear handlers com execução síncrona. Sem driver/deps.
2. **Ownership por run.** Criar sandbox, container e network **novos**, IDs e labels
   de ownership com identificador aleatório forte por run. Imagem PostgreSQL18
   fixada ao content ID/digest SHA-256 local observado, versão/plataforma e RepoDigest
   quando disponível registrados sem inventar digest remoto. Sem pull implícito;
   imagem ausente falha. Dados em tmpfs no diretório efetivo PG18; sem host mounts, volumes
   persistentes ou sockets montados. Porta publicada apenas em loopback, dinâmica.
3. **Destino não configurável.** Endpoint é derivado exclusivamente de inspect dos
   recursos que este run criou. Não aceitar URL/env/argv de target externo, recurso
   existente, `.env`, credencial herdada ou fallback. Filtrar ambiente entregue a
   subprocessos por allowlist; env host não pode redirecionar libpq/DB, Docker remoto
   ou Node/preload silenciosamente. Fixar/verificar daemon/context local antes de
   criar recurso. Conferir
   IDs/labels, rede, imagem, mounts e bindings antes de DDL/seed/conexão; inconsistência
   recusa antes de SQL. Não inspecionar dados nem executar contraprova em alvo alheio.
   Fixture deve disponibilizar privadamente o endpoint runtime recém-criado para
   futuros testes consumidores durante seu lifetime, sem aceitar endpoint de entrada
   nem publicar helper/API de produto; ownership continua validado pelo harness.
4. **Roles reais separadas.** Setup/seed/oracle pela conexão administrativa da fixture;
   runtime conecta por TCP/login direto como role própria não owner, não superuser,
   `NOBYPASSRLS`, grants mínimos e sem membership recuperável privilegiada. Registrar
   `session_user`/`current_user` e atributos efetivos. `SET ROLE` de admin não comprova
   login runtime. Credenciais sintéticas por run, nunca reutilizadas externamente.
   `psql` interno prova TCP do servidor, não conexão de driver no host; porta host
   loopback é inspecionada/registrada e fica disponível para consumidores futuros.
5. **Lifecycle e cleanup fail closed.** Readiness exige query real bem-sucedida,
   não apenas `pg_isready`/processo vivo. Tem deadline finito e configurável
   sem target override; timeout é falha. `finally` cobre criação parcial/setup-failure,
   sucesso/erro e cancelamento SIGINT/SIGTERM, incluindo conexão/processo pendente.
   Cancelamento não retorna sucesso. Cleanup revalida ownership e remove somente IDs
   criados pelo run, nunca por prefixo, prune ou busca ampla. Falha de cleanup implica
   exit não zero, preserva erro primário e informa resíduo sanitizado. Não prometer
   cleanup sob SIGKILL/crash do daemon; documentar limite e IDs próprios residuais.
   Handlers são instalados antes de criar recursos; encerrar/aguardar filhos e
   teardown antes de finalizar, confirmar ausência dos IDs e remover handlers.
6. **Oracle independente e dois runs.** Executar dois runs com sobreposição provada
   por barreira/evento (sem sleep como oracle), recursos,
   endpoints, credenciais e datasets exclusivos A/B/C não vazios; confirmar que um
   teardown não interfere no outro. Oracle administrativo usa conexão separada e
   expectativa fixa independente do resultado runtime, compara conjuntos/valores
   exatos, rejeitando saída vazia/truncada/malformada. Contraprova altera deliberadamente
   dataset próprio mantendo expectativa independente fixa:
   oracle detecta divergência, lane negativa esperada registra a falha, nunca vacuidade
   RLS/contagem zero. Ambos os runs terminam sem recursos próprios residuais.
7. **Regressões persistentes e logs.** Unitários com adapter Docker/processos controlado
   provam recusa de ownership/endpoint/mount/rede alheios com zero mutações/SQL/remove;
   falhas em cada estágio de setup, deadline, erro de trabalho, SIGINT/SIGTERM e cleanup
   falho preservam resultado e ownership. Canários de token/principal/URL/password e
   SQL privado não aparecem em stdout/stderr/relatório, inclusive erros de subprocesso.
   Não registrar inspect bruto com env/credenciais. Logs reais e testes de redação
   separados; mocks não contam como PostgreSQL executado.
   Lane Docker real também executa falha de setup após aquisição e cancelamentos
   SIGINT e SIGTERM em subprocessos distintos com recursos próprios já criados;
   cada caso verifica exit não zero e ausência real de container/rede após cleanup.
8. **Integração mínima dos gates.** Único owner de manifest nesta wave:
   `packages/tenancy/package.json`, somente scripts privados `test:harness` e ajustes
   necessários de lint/test. Invocação da raiz:
   `npm run test:harness --workspace=packages/tenancy`. Unitários sem Docker entram em
   `npm test`; lane PostgreSQL é explícita e **falha**, sem skip/todo/sucesso artificial,
   se Docker/imagem/pré-requisito estiver ausente. Root manifest/lock/deps/exports
   inalterados. Lint/typecheck/test/build reais continuam validando core e tooling.

## Checklist / Tasks

- [x] Conferir ADR 0003 e fechar pré-requisito documental de desenvolvimento/Ready.
- [x] Implementar recursos/ownership/endpoint estrito e login TCP segregado (AC 1–4).
- [x] Implementar deadlines, finalização parcial, sinais e cleanup restrito (AC 5).
- [x] Executar dois runs reais e contraprova do oracle independente (AC 6).
- [x] Adicionar unitários negativos/redação e lanes Docker reais de setup-failure,
  SIGINT e SIGTERM com cleanup confirmado (AC 7).
- [x] Integrar scripts privados; executar quatro gates e lane DB explícita (AC 8).
- [x] Registrar imagem/runtime/roles/exits/cleanup, atualizar File List e enviar a QA.
- [x] Remediar administrativamente somente os três pares residuais autorizados,
  revalidando ownership/configuração e comprovando ausência por IDs; falhas preservadas.

## Testing / Dev Notes

Node **26.13.0** obrigatório. Registrar comandos completos sanitizados, npm/tooling,
Docker, versão PG/digest, IDs de run, deadline, exits, testes e resíduos. Testes de
cancelamento executam processo filho real e sinais, verificando cleanup; unitários
de ownership usam fakes e não mutam nenhum recurso Docker alheio. Arquivos de testes
unitários no nível já descoberto pelo runner; CLI DB não roda automaticamente como
teste unitário. Mecanismo injetado de processos/Docker é permitido para falhas,
mas fakes não contam como PostgreSQL real. Não compartilhar arquivos com 003/005.
Valores finitos de readiness/subprocesso/cleanup e limite de saída devem ser
explícitos no runner e evidência; parâmetros não permitem target externo. O smoke
usa tabela/grants próprios sem policy RLS/GUC de produto, conforme ADR §4.4.
Compilação/limpeza de `.test-dist` e gates raiz são serializados com 003/005;
somente runs já compilados usam sobreposição de recursos próprios.

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build` são regressão; lane
DB separada é obrigatória para concluir esta story. Concluir o harness não demonstra
policies RLS, executor, G3/G4 ou segurança do pacote. Se requisitos exigirem nova
dependência/alteração root, parar e revisar recorte, não ampliar silenciosamente.

## Fora de escopo

Executor Nest/Drizzle, policies de produto/migrations públicas, API `/testing`, CLI
pública, banco existente, `.env`, reutilização de volume, PgBouncer, transportes,
novas capacidades X, benchmark, release/push/PR/publicação ou escrita remota.

## CodeRabbit Integration

Indisponível/não executado: sem Git e habilitação não declarada em core-config.
Revisão independente `@qa`/apoio `@architect` cobre ownership antes de SQL/cleanup,
login efetivo, oracle não vacuamente verde, falhas e redação. Não simular PASS.

## Validação de preparação — SM

- [x] AC, limites, testes negativos, lane explícita e ownership de arquivos claros.
- [x] Dependência arquitetural registrada sem falsificar aceite humano/técnico.
- [x] ADR 0003 conferido; Draft → Ready apenas na preparação documental, sem QA PASS.

## File List

Criados/alterados nesta preparação e implementação:
- `docs/stories/004-disposable-postgres-harness.md`
- `packages/tenancy/tests/support/postgres-harness.ts` — implementação privada.
- `packages/tenancy/tests/postgres-harness.test.ts` — unitários descobertos pelo runner atual.
- `packages/tenancy/tests/postgres-harness.integration.ts` — CLI/lane PostgreSQL explícita.
- `packages/tenancy/package.json` — somente scripts permitidos no AC 8.
- `docs/implementation/004-disposable-postgres-harness.md`
- `docs/implementation/evidence/004-harness-commands.jsonl`
- `docs/implementation/evidence/004-harness-runs.json`
- `docs/implementation/evidence/004-harness-negative-controls.json`
- `docs/implementation/evidence/004-harness-gates.json`
- `docs/implementation/evidence/004-harness-residual-discovery.json` — criado pelo coordenador, read-only.
- `docs/implementation/evidence/004-harness-residual-remediation.json` — nova evidência administrativa do executor.

Artefatos QA efetivamente criados pelo revisor independente, não pelo executor:
- `docs/qa/004-disposable-postgres-harness-review.md`
- `docs/qa/gates/004-disposable-postgres-harness.yml`
- `docs/qa/004-disposable-postgres-harness-verification.md`

## Dev Agent Record / QA Results

### Executor / modelo

@dev / Dex — GPT-6.1 Sol (`openai/gpt-6.1-sol`). Ready → InProgress → InReview.
Sem agentes filhos, commit, dependências novas ou alterações em src/exports/root lock.
Os arquivos configurados em devLoadAlwaysFiles e seus fallbacks não existem; não
foram criados por esta story. `/Users/satanare/RTK.md` ausente; memória sem resultado útil.

### Implementação e validação

Harness TypeScript estrito privado, Docker Desktop local com config vazia/env
permitido explicitamente, rede/container novos, imagem por SHA-256 sem pull, tmpfs
PG18, ownership antes de query/remove, endpoint derivado de inspect, login app TCP
segregado, oracle de tuplas A/B/C e contraprova own. Subprocessos assíncronos com
limites, cancelamento e finally. Único script adicionado: `test:harness` do pacote.

Última validação em Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**,
oxlint **1.91.0**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
exit **0**. Suíte integrada atual: **170/170**, incluindo arquivos paralelos de 005;
harness isolado **35/35**, zero skip/todo. Lane real explícita exit **0**:
Docker **29.6.1**, PG **18.6**, `linux/arm64`, digest reconfirmado no relatório.
Dois runs sobrepostos por barreira, oracle pós-teardown do primeiro; negativos
setup/SIGINT/SIGTERM em filhos reais com exits **1/130/143** e ausência própria
independentemente confirmada por IDs. Esses sinais ocorrem com subprocesso Docker
exec já iniciado. Não há promessa de cleanup sob SIGKILL do harness/host/daemon.

Evidências integrais sanitizadas e falhas anteriores:
`docs/implementation/004-disposable-postgres-harness.md` e os quatro arquivos
`docs/implementation/evidence/004-harness-*` listados acima. Logs não contêm canários,
senhas, ownership token, URLs, SQL privado ou inspect/env bruto.

### Incidente operacional histórico / QA pendente

**Na entrega inicial, AC5 ficou aberto.** Primeiras tentativas recusaram NetworkID vazio no estado
`created` e a espera por sinal sem handle ativo encerrou prematuramente um filho.
Foram corrigidas, com regressões e lanes reais posteriores verdes. Dois pares da
segunda tentativa foram revalidados/removidos por IDs exatos com ausência provada.
Entretanto, o primeiro relatório e o filho da terceira tentativa não preservaram
todos os IDs: **naquele momento, possíveis resíduos próprios sem ausência comprovada**.
Não foi feita busca ampla/por prefixo nem adoção de recursos por labels para
contornar a fronteira de ownership. Identificação/remediação exige autorização
explícita do coordenador. Resultados posteriores de testes não apagaram esse bloqueador.

DoD histórico da entrega inicial: **FAIL por cleanup histórico então pendente**,
não um gate de QA. Falhas anteriores e seus relatórios permanecem preservados.
CodeRabbit não executado (sem Git/habilitação).
QA independente pendente; **G3/G4/G5 continuam não aprovados**.

### Remediação administrativa autorizada dos resíduos conhecidos

O coordenador identificou três pares por discovery read-only com label exato e
autorizou nominalmente somente esses IDs. Executor revalidou todos os pares antes
de cada remoção e não realizou descoberta/adoção global. Execução de **17:50:48.604Z
a 17:50:50.947Z**, 04/11/2026, Docker Desktop local **29.6.1**, imagem SHA-256 fixa,
config/env próprios, `shell:false`: **68 comandos, todos exit 0**, zero SQL/queries
de dados e zero novos recursos Docker. Conferidos IDs, labels, token forte/par/nome
por hash, timestamps exatos, imagem, tmpfs sem mounts persistentes, rede exclusiva,
bindings loopback e não privileged. Container removido antes da rede; ausência
novamente comprovada pelos seis IDs após finalizar os três pares.

Logs originais/mtime das tentativas 1/3 conferidos; seis consultas de eventos somente
dos IDs/janelas autorizados retornaram sem eventos `create` retidos. A proveniência
é delimitada pela autorização atual, discovery e correlação de logs/timestamps/hashes,
não por IDs que os relatórios originais defeituosos não tinham preservado.

**Bloqueador específico dos resíduos conhecidos resolvido; AC5 marcado como
implementado pelo executor**, sujeito à revisão independente. Não foram observados
IDs adicionais nas redes/discovery autorizados; não se declara ausência global.
Não houve gates/DB lane/instalação nesta continuação; código/testes/config inalterados
(hashes conferidos na evidência). Fan-in serializado e parecer de QA ficam com o
coordenador/QA. Mantido **InReview**, sem novo veredito de aprovação ou Done.

Provas: `004-harness-residual-discovery.json` e novo
`004-harness-residual-remediation.json` na File List. Evidências anteriores de
falhas/flags históricos não foram reescritas. Nenhuma extensão do algoritmo do
harness para adoção de órfãos foi implementada.

### QA final independente — 2026-11-04

- Revisor: Quinn / `@qa`, GPT-6.1 Sol, não autor nem executor da remediação.
- AC1–8 conferidos em código, unitários, CLI e seis snapshots históricos. Falhas
  iniciais NetworkID/filho sem handle e reports sem IDs permanecem registradas como
  falhas; remediação administrativa autorizada dos três pares conhecida e auditada,
  com eventos create não retidos explicitamente limitados. Não houve limpeza de
  recursos preexistentes por QA nem prova retrospectiva inventada.
- Quatro gates raiz repetidos **sequencialmente** por QA no Node26.13.0 absoluto e
  env npm isolado002: lint/typecheck/test/build exit0, **179 pass**, zero falhas/
  cancelados/skips/todo. Harness focal **35/35**; a diferença frente ao fan-in170
  inclui alterações005, não mudança do harness nem nova aprovação daquela story.
- Lane real `npm run test:harness --workspace=packages/tenancy` exit0: dois runs
  com barreira, role TCP app segregada, oracle admin e contraprova próprios;
  negativos de setup/SIGINT/SIGTERM com exits1/130/143 e ausência. Probes QA extras
  de SIGINT/SIGTERM durante setup também retornam130/143 após teardown.
- Sete pares novos QA:14IDs ausentes por metadata independente; seis IDs históricos
  conhecidos igualmente ausentes, selector owner exato vazio. Vinte inputs de
  fonte/config/evidência permaneceram iguais. Sem alteração de implementação,
  testes, dependências ou outras stories, sem install/ci/pull/escrita remota.
- Sem findings acionáveis abertos no recorte privado. CodeRabbit não executado
  sem Git/config, não declarado limpo. **G3 BLOCKED; G4/G5, RLS/executor/consumer
  de produto e story005 não aprovados por este gate**.
- Parecer/evidência em `docs/qa/004-disposable-postgres-harness-review.md` e
  `docs/qa/004-disposable-postgres-harness-verification.md`. Status aplicado por QA:
  InReview → Done; digest dos bytes completos finais em `reviewed_revision` no gate.
  Os registros de QA/fan-in pendentes do executor acima são históricos e foram
  superados por esta verificação posterior, sem editar seu Dev Record/checklist.

Gate: PASS → docs/qa/gates/004-disposable-postgres-harness.yml

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Preparação U02; Draft aguardando pré-requisito ADR 0003. | @sm |
| 2026-11-04 | 1.0.1 | Metadata/paths disjuntos e endpoint privado reutilizável por futuros testes próprios. | @sm |
| 2026-11-04 | 1.0.2 | ADR 0003 conferido; Ready documental, lanes reais de setup/sinais e barreira explícitas. | @sm |
| 2026-11-04 | 1.1.0 | Harness/testes/CLI privados; 35 unitários, gates e lane real; InReview com bloqueador de resíduos históricos sem IDs. | @dev |
| 2026-11-04 | 1.1.1 | Remediação administrativa explicitamente autorizada dos três pares exatos; ausência comprovada, histórico preservado, InReview e QA/fan-in pendentes. | @dev |
| 2026-11-04 | 1.1.2 | QA Gate PASS — Status: InReview → Done; AC1–8 privados verificados, gates e lane repetidos, sete pares novos e seis IDs históricos ausentes; falhas históricas preservadas, G3/G4/G5 não aprovados. | @qa |
