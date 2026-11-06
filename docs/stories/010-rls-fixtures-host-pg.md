---
story_id: "010"
depends_on: ["002", "004", "005"]
execution_depends_on: ["009:installation-handoff"]
executor: "@data-engineer"
quality_gate: "@qa"
quality_gate_tools: ["real-postgres-runtime-role", "independent-oracle", "ownership-cleanup-negatives"]
---

# 010 — Fixtures RLS e integração host pg no harness seguro

## Status

Done

**Fechamento pelo coordenador após QA-A delta independente PASS condicionado ao
waiver exato de tipos**, em
[`009-010-lint-delta-review.md`](../qa/009-010-lint-delta-review.md).
AC1–6 aceitos no recorte privado: root445 inclui86 do harness/host;19 paresPG e13
Pools do QA-A anterior reutilizados por identidade integral dos inputs, sem rerun.
Lint integrado0 e cleanup auditados; evidência delta
`5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
Não é executor/G4/G5 ou suporte Nest. Nenhum gate/DB repetido nesta transição.
Os parágrafos abaixo preservam o histórico anterior ao fechamento.

Retorno a Review pelo coordenador após remediação entregue e revisão independente
**COMPONENT_FIX_ACCEPTED**, sem aprovação final da story. SEC010-HOST-01 resolvido
no boundary host congelado; LOW010-CANCEL-PRECEDENCE-01 fechado documentalmente.
Regressão independente 11/11, compilação pg-only nativa0 e cleanup auditados em
[`010-host-cancellation-fix-review.md`](../qa/010-host-cancellation-fix-review.md).
Hashes do helper, regressão e evidência QA reconferidos pelo coordenador; nenhum
gate ou DB repetido por esta transição. **QA-A integrado continua pendente.**

Review atual também inclui a remediação autoral de
**F010-DOCTOR-CASE-RACE-01 (MEDIUM)**, encontrado na extensão de casos013:
guard de exclusividade após a verificação assíncrona de ownership. Fontes finais
e evidências em [`010-doctor-case-race-fix.md`](../implementation/010-doctor-case-race-fix.md),
com RED/86 unitários GREEN pg-only; revisão independente do delta pendente.
Não houve repetição dos37 casos PostgreSQL sequenciais, nem nova aprovação da story.

**Atualização:** o adendo independente em
[`010-doctor-extension-review.md`](../qa/010-doctor-extension-review.md) fechou
F010-DOCTOR-CASE-RACE-01 por hash (`773ad2ac…` / `20aa4122…`). O primeiro QA-A
validou010 no recorte com14 paresPG010 e5 pares004 novos, todos removidos; a entrega
integrada continua aguardando o delta dos três warnings de lint de009/CLI.

### Histórico da reabertura

Reaberta pelo coordenador após finding independente **SEC010-HOST-01 (high)**:
abort pode liberar client gerenciado por `pool.query()` antes do callback interno,
causando double release assíncrono e ameaçando cleanup. Entrega Review anterior e
seus resultados permanecem históricos; sem aprovação ou execução DB nova sobre
esse helper até remediação e contraprovas. Relatório:
`docs/qa/010-frozen-fixture-security-review.md`.

Handoff de remediação exclusivo: outro executor Data/Dev010 pode alterar somente
`tests/support/rls-fixture.ts`, `tests/rls-fixtures.test.ts` e
`tests/rls-fixtures.integration.ts`, além de
`docs/implementation/010-host-cancellation-fix.md` e evidência própria
`docs/implementation/evidence/010-host-cancellation-fix.json`. O owner dos casos
doctor013 continua restrito ao harness base/casos fechados, sem escrever nesses
arquivos. Sem writers concorrentes no mesmo arquivo, instalação ou outputs comuns.

Executor de regressão distinto fica exclusivamente com
`tests/host-cancellation.integration.ts`,
`docs/implementation/010-host-cancellation-tests.md` e evidência
`docs/implementation/evidence/010-host-cancellation-tests.json`. O revisor final
deve ser distinto dos autores do fix e dessa regressão.
Para teste determinístico, é permitido um observer privado opcional como terceiro
argumento de `executeRlsFixture`: `{ observe?: (event: { readonly phase:
'acquire' | 'release' | 'end' }) => void }`. Sem client/pool/SQL/segredo no payload;
compatibilidade das chamadas atuais de dois argumentos mantida. Observer deve
ser chamado nos eventos públicos correspondentes e sua falha não pode escapar
como exceção assíncrona nem pular cleanup. Esse seam não é API do pacote.

## Story / Executor Assignment

Como mantenedor, quero fixtures SQL RLS e login pg no host sobre recursos novos do
harness existente, para provar o banco/role que o executor futuro vai usar.
Executor `@data-engineer`; QA independente consolidado com 009. Etapa 3; U02/U04,
F05/F06/F12. Ready permite autoria offline paralela a 009; **execução pg/DB só após
handoff de instalação**, sem editar manifest/lock/config para se desbloquear.

## Contexto e fontes

- [Plano](../planning/integrated-execution-waves.md), §§3–6: disjunção e barreiras.
- [004](004-disposable-postgres-harness.md): Docker local, imagem PG18 por digest,
  ownership antes de SQL, endpoint derivado do run e cleanup. Hoje prova psql TCP
  interno e tabela SELECT sem RLS, não driver host ou policies da biblioteca.
- [Arquitetura, §7](../architecture.md): TEXT/UUID explícitos, USING/WITH CHECK,
  chave `app.tenant_id`, grants/constraints e oracle admin segregado.
- [Verificação, §§2–3](../planning/verification-strategy.md): SQL/ROLE/TX e corpus 005.

## Acceptance Criteria

1. **Reusar harness, não duplicar confiança.** Estender apenas boundary privado
   estreito de setup/oracle de `PostgresFixture`; conservar lane 004, pin da imagem,
   validações de daemon/ownership/endpoint/ambiente/mounts e cleanup. Admin SQL é
   fechado/revisável, sem endpoint/admin credential exportados, `.env`, DSN externo
   ou input SQL de usuário. `pg` fica no helper host, não nova dependência do harness
   base/runtime. Se precisar abrir boundary público ou remover validação, parar.
2. **DDL/seed concretos.** Fixtures TEXT e UUID com A/B/C distintos e não vazios,
   tabelas pai/filho, schema/coluna quoted para teste de identidade física, tenant
   NOT NULL, FK/unique tenant-scoped quando necessário, USING + WITH CHECK e ENABLE/
   FORCE pertinentes. Aplicar DDL só por admin em recurso próprio confirmado.
   Runtime login separado sem ownership/superuser/BYPASSRLS/memberships recuperáveis
   e sem TRUNCATE/DDL; conferir session_user/current_user e grants efetivos.
3. **Host pg real.** Obter endpoint runtime somente de `fixture.endpoint()` validado;
   abrir Pool direto TCP do host com pins 009, sem `SET ROLE` como prova de login.
   Fechar/end pools antes de remover container/rede, inclusive setup-failure,
   trabalho com erro e SIGINT/SIGTERM. Deadlines e tratamento de eventos/error não
   deixam socket/handle/processo pendente. Nenhum log inclui password/DSN/SQL privado.
4. **Semântica RLS verificada.** Sem GUC, vazio e UUID inválido resultam em zero rows
   ou erro conforme policy, nunca fallback aberto. Transação manual pg com setter
   parametrizado LOCAL mostra A/B exatos e escrita própria/cruzada/sem tenant,
   UPDATE tenant_id, DELETE/returning, bulk misto atômico e upsert/constraints.
   Comprovar limite FK/unique e GUC adulterável por SQL confiável, não prometer
   sandbox. Chave override coerente e inventário de objetos físicos identificáveis
   não são inferidos do nome lógico de TypeScript.
5. **Oracle independente e negativos.** Admin separado compara conjuntos/valores
   esperados fixos antes/depois de escrita/rollback, não o resultado filtrado por RLS.
   Mutar policy/dataset **próprios** de forma deliberada faz a contraprova falhar;
   detectar ausência de rows/expectativa vacuamente vazia. Controles de endpoint/
   ownership adulterados recusam antes de SQL/remove, sem provar em alvo alheio.
   Dois runs com overlap por barreira têm endpoints/datasets próprios e cleanup
   de um não afeta o outro. Fixture não é prova de executor ou G4 completo.
6. **Regressão e evidência.** Tests unitários privados e lane real explícita falham
   sem imagem/daemon/pré-requisito, sem skip/todo verde. Preservar testes/lane 004
   existentes e não torná-los dependentes de Drizzle/Nest. Registrar Node26.13.0,
   pg/PG/digest, run IDs, role, SQL profile, comandos/exits/casos/oracle e cleanup
   real por IDs. Falha de cleanup preserva primário e bloqueia; confirmar ausência
   dos recursos/temporários próprios na mesma execução, nunca prune por prefixo.

## Tasks / Subtasks

- [x] Inspecionar boundary privado 004 e preparar extensão fechada sem deps base (AC1; autoria).
- [x] Escrever DDL/seed TEXT/UUID e oracles independentes (AC2/4/5; executados na fase B e associados por hash ao checkout na C).
- [x] Implementar helper pg host/lifecycle/negativos (AC3/5; evidência fase B, bytes entregues na C).
- [x] Executar lane focal pg-only/sinais/dois runs após liberação independente (AC3–6; snapshot corrigido aplicado na fase C).
- [x] Conferir regressão 004 real e cleanup por IDs (AC6; snapshot focal).
- [x] Aplicar correções sob controle do coordenador após freeze, conferir hashes baseline/candidato e entregar checkout idêntico ao QA-A; Review sem autoaprovação.
- [x] Receber QA-A e delta independentes, incluindo aceite dos fixes host/casos
  por hash e fechamento do lint integrado, sem confundir fixtures com G4.

## Dev Notes / Testing

Harness atual tem `query` privado e smoke SELECT sem RLS. Não tentar acessar private
por cast/monkey-patch nem transformar fixture em admin client genérico. SQL de fixture
pode ser carregado de arquivo fechado identificado, nunca do ambiente do usuário.
Privado de teste não vira export `/testing`. Relações RQBv2 não são implementadas aqui;
SQL/seed devem permitir à 011 definir schema equivalente sem alterar a fixture.

Comandos esperados após instalação/emissão coordenadas 009:

```sh
npm run test:rls-fixtures --workspace=packages/tenancy
npm run test:harness --workspace=packages/tenancy
node packages/tenancy/.test-dist/tests/rls-fixtures.integration.js
```

Invocação direta só se emissão fresca aprovada estiver identificada; não ocultar exit
da compilação. Scripts são responsabilidade 009, não editar aqui. QA-A executa os
gates comuns lint/typecheck/test/build uma vez, serializados. `npm test` unitário
não cria DB automaticamente. Só a lane explícita opera recursos novos descartáveis.

## File List

Efetivamente alterada: `docs/stories/010-rls-fixtures-host-pg.md` (Ready → InProgress → Review).
Arquivos reais da autoria offline, disjuntos de 009 (harness/teste existentes
modificados; demais arquivos criados):

- `packages/tenancy/tests/support/postgres-harness.ts`
- `packages/tenancy/tests/postgres-harness.test.ts`
- `packages/tenancy/tests/support/rls-fixture.ts`
- `packages/tenancy/tests/fixtures/rls-text.sql`
- `packages/tenancy/tests/fixtures/rls-uuid.sql`
- `packages/tenancy/tests/rls-fixtures.test.ts`
- `packages/tenancy/tests/rls-fixtures.integration.ts`
- `docs/implementation/010-rls-fixtures-host-pg.md`
- `docs/implementation/evidence/010-rls-fixtures.json`

Remediação e regressão independente também entregues:

- `packages/tenancy/tests/host-cancellation.integration.ts`
- `docs/implementation/010-host-cancellation-fix.md`
- `docs/implementation/evidence/010-host-cancellation-fix.json`
- `docs/implementation/010-host-cancellation-tests.md`
- `docs/implementation/evidence/010-host-cancellation-tests.json`
- `docs/qa/010-host-cancellation-fix-review.md`
- `docs/qa/evidence/010-host-cancellation-fix-review.json`

Remediação da extensão de casos doctor, também entregue:

- `docs/implementation/010-doctor-case-race-fix.md`
- `docs/implementation/evidence/010-doctor-case-race-fix.json`
- `docs/qa/010-doctor-extension-review.md`
- `docs/qa/evidence/010-doctor-extension-review.json`

O guard e as cinco regressões novas usam os paths do harness e unitário já listados.
O adendo aceita o componente por hash, não promove a story nem dispensa QA-A.

Sem scripts/manifests/lock/config/source/exports/corpus/QA ou evidências antigas.
Só este executor altera os helpers compartilhados; posteriores consomem read-only.
Na fase B, os arquivos de código do checkout permaneceram congelados: somente
duas propostas em snapshot TMP, preservadas como diff/bytes/hashes na evidência
própria, **não aplicadas**. Sem novos arquivos duráveis fora desta File List.
Na fase C, após liberação do coordenador, somente os dois candidatos foram
aplicados por patch contextual, com baseline exato conferido antes e igualdade
integral de bytes/hashes após. Fontes 010 congeladas para QA-A; histórico B preservado.

### Liberação focal independente — coordenação

009A entregou instalação pinada de pg/types 8.23.1. O novo bloqueio de tipos
Drizzle em 009B não concede waiver adicional nem impede uma lane **pg-only** com
checagem nativa limpa. Fica liberada compilação focal em cópia física isolada dos
arquivos010 e dependências transitivas, herdando integralmente a base rigorosa e
`noEmitOnError:true`, seguida de testes PostgreSQL próprios somente se tsc exit0.
Não é gate global, emissão sob waiver, G3/G4 integrado ou dispensa do QA-A. Não
usar outputs compartilhados; manter SQL/fixtures do snapshot identificados por hash.
Qualquer erro nessa lane bloqueia sua execução; nenhum diagnóstico é ignorado.

## CodeRabbit Integration

**Disabled / não executado:** Git ausente e habilitação não declarada.
QA manual independente foca ownership, role, oracle, canários e cleanup real.

## Validação de preparação — SM / PO

- SM (2026-11-04): fontes, AC1–6 e arquivos claros; sem executor/DDL de produto público.
- PO (2026-11-04): **GO de preparação**, 9/10, confiança alta; Draft → Ready para
  autoria offline. Dependências 002/004/005 Done; pg/DB aguardam explicitamente 009.
  A barreira de execução não é removida por Ready. Sem QA ou G4 PASS.

## Dev Agent Record / QA Results

Autoria offline concluída por Dara / @data-engineer em 2026-11-04. Relatório:
[`010-rls-fixtures-host-pg.md`](../implementation/010-rls-fixtures-host-pg.md);
evidência de autoria/comandos/hashes:
[`010-rls-fixtures.json`](../implementation/evidence/010-rls-fixtures.json).
Lint focal dos cinco arquivos TypeScript próprios: primeiro exit 1 (dois warnings
próprios corrigidos), depois exit 0. Não é gate raiz, typecheck nem QA.
Finding estático de `pg-pool`: helper aguarda eventos públicos `remove` além de
`Pool.end()`; lint focal do helper após esse ajuste exit 0, sem executar pg.
Sem emissão compartilhada, execução pg/DB, recursos, testes unitários/reais ou
gates comuns nesta fase. Handoff 009 ainda necessário; status **InProgress**.
QA Results: pendentes de revisão independente QA-A; nenhum AC runtime aprovado.

**Fase B (2026-11-04): EXECUTED SNAPSHOT / NOT APPLIED.** Compilação nativa focal
pg-only herdando toda a base rigorosa: exit0/zero diagnósticos. Unitários 41/41,
zero skips; lane010 corrigida exit0 (TEXT/UUID/override, CRUD/oracles/contraprovas,
overlap, setup/work failures, SIGINT/SIGTERM); lane004 real exit0. Os reds anteriores
foram preservados: expectativa 23502 para tenant ausente divergiu de 42501 real.
Somente o snapshot foi corrigido; SQLSTATE exato, diagnósticos seguros e evidência
de fechamento/PIDs propostos em dois arquivos, com hashes baseline/candidato/diff.
Quinze containers e quinze redes próprios removidos e confirmados ausentes por ID,
pools/sockets fechados antes de teardown. Logs e snapshots completos em `phaseB`
do JSON próprio. TMP exclusivo removido e ausência confirmada após persistência;
link removido sem afetar node_modules compartilhado. Sem compiler/gates de produto,
waiver adicional ou auto-QA.
Captura catálogo/deparse 013 pendente: handoff chegou após conexões fechadas;
nenhum run extra criado. **InProgress** até aplicação controlada e QA independente.

**Fase C (2026-11-04): aplicação controlada concluída; Review.** Os dois baselines
atuais coincidiram exatamente com a fase B; `functions.patch` aplicou os hunks de
`rls-fixture.ts` e `rls-fixtures.integration.ts`. SHA/bytes do checkout resultante
iguais aos candidatos executados, nove outros inputs, config base, SQL, pins e lock
inalterados. Checks read-only Node26 C1/C2 exit0; nenhum teste, compiler, gate ou
recurso novo. Fases A/B e seus reds/greens/logs mantidos integralmente; fase C no JSON
associa evidência anterior à entrega por identidade, não por nova execução.
AC1–6 com implementação/evidência disponíveis para revisão; QA-A independente
continua **pendente**, sem auto-QA ou Done. ADR0007 lido: aceite humano das quatro
TS2420 adicionais é externo ao recorte pg-only; nenhum script/tipo/waiver alterado
aqui. G3 restante/G4 executor/G5 não concluídos. Captura 013 ainda pendente, sem novo run.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft das fixtures/harness/host pg | @sm |
| 2026-11-04 | 1.0.1 | Validação PO GO; Draft → Ready offline, DB condicionado a 009 | @po |
| 2026-11-04 | 1.0.2 | InProgress; fixtures/helper/oracles/testes escritos offline, execução aguarda handoff 009 | @data-engineer |
| 2026-11-04 | 1.0.3 | Execução focal pg-only real em snapshot; finding SQLSTATE corrigido só na cópia; proposta pendente de aplicação, sem QA final | @data-engineer |
| 2026-11-04 | 1.0.4 | Aplicação contextual dos dois candidatos após conferência baseline; checkout igual ao snapshot executado; InProgress → Review, QA-A pendente | @data-engineer |
| 2026-11-04 | 1.0.5 | Após reabertura pelo HIGH, fix e regressão independente aceitos no componente; InProgress → Review por coordenação, QA-A/Done pendentes | Coordenador |
| 2026-11-05 | 1.1.0 | QA-A delta PASS condicionado ao waiver exato; fixtures aceitas por hash/PG19 e lint fechado; Review → Done, sem novo DB ou G4/G5 | Coordenador |
