---
story_id: "013"
depends_on: ["009", "010"]
readiness_scope: "connected-pg-only-conditional"
offline_depends_on: ["002"]
offline_requires: ["existing-cli-v1-contracts", "user-execution-authorization"]
connected_requires: ["010:apply-handoff-validated-hashes", "installed-pg-pin", "doctor-profile-design"]
focal_runtime_requires: ["isolated-complete-pg-only-graph", "native-tsc-exit0-zero-diagnostics", "owned-fixtures-and-cleanup"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["cli-contract-tests", "readonly-catalog-postgres", "output-secret-canaries"]
---

# 013 — Inventário explícito e doctor read-only mínimo

## Status

Done

**Review → Done pelo coordenador**, com base no PASS_SCOPED independente de
[`013-cli-final-review.md`](../qa/013-cli-final-review.md) e gate013, após conferir
o hash da evidência e os pré-requisitos009/010 Done. Nenhum gate/PG foi repetido
nesta transição. Encerramento somente do CLI-fonte mínimo previsto nesta story;
bin instalado, TLS não comprovado, G6 integral e G4/G5 não são aprovados aqui.

**Submissão pelo coordenador após autoria/execução congeladas e QA independente
recebido:** [`013-cli-final-review.md`](../qa/013-cli-final-review.md),
**PASS_SCOPED para AC1–6 e G6 mínimo do CLI-fonte**. Evidência
`7de9627f3d950a5ea3f00c0f582c0a718a8b3b67ecd00ed6ec937f2021ccbd7c`;
37 casosPG +16 fronteiras/57 invocações atuais, native0 pg-only e cleanup auditados.
Não é bin instalado, TLS verificado, G6 integral, G4/G5 ou certificação RLS.
009/010 estão Done. Os parágrafos abaixo preservam o histórico da implementação.

**InProgress mantido; GO condicionado para código conectado e lane focal pg-only.**
Autoria restante após handoff APPLY010 validado por hashes; runtime focal somente
em isolamento com tsc nativo0/zero diagnósticos e recursos owned. Não depende do
executor/Drizzle nem do QA final010 para essa autoria. `depends_on:["009","010"]`
permanece para entrega integrada, QA-C/gates e fechamento; 014 não é liberada.
Metadata de fases é informativa para despacho manual, não altera o parser/DAG.

## Story / Executor Assignment

Como operador, quero validar inventário físico e inspecionar catálogo por CLI
read-only, para detectar drift e limitações sem executar migrations/dados ou
confundir diagnóstico com prova de isolamento. Executor `@dev`, QA independente
consolidado com 012. Etapa 8; U07/G6 mínimo, F07/F08. Os cinco arquivos offline estão
congelados após correções e verificação focal. A frente conectada pg-only pode
avançar após APPLY010/handoff, em paralelo ao pipeline009 e sem esperar executor011.
Entrega integrada continua condicionada a 009/010 Done e aos gates aplicáveis.

## Contexto e fontes

- [Contrato CLI](../planning/cli-contract.md), §§inventário/conexão/saída: JSON v1,
  single target, catálogo e códigos 0–5; parcial6 reservado para geração futura.
- [Escopo, F07/F08](../planning/scope-and-sequencing.md) e
  [arquitetura, §§7–9](../architecture.md): chave coerente, perfis limitados e
  tooling não importado pelo runtime. Não portar parser PSL/regex TS da referência.
- [Plano](../planning/integrated-execution-waves.md), §§3–6; fixtures 010 para
  testes reais próprios. Teste não aceita DB externo por herança de ambiente.
- [Desenho do perfil doctor](../implementation/013-doctor-profile-design.md),
  §§2–6: sessão READ ONLY, catálogo/roles, matcher fechado e contraprovas reais.
- [ADR0007](../decisions/0007-g3-four-ts2420-waiver.md): sete tuplas aceitas somente
  no gate integrado G3; **nenhum waiver** é permitido na lane focal pg-only013.

## Fases de prontidão e barreiras

**Fase offline — congelada.** Fonte própria após apply quoted/lint: tsc rigoroso
nativo0 e 30/30 unitários na cópia focal, conforme record histórico abaixo. Não é
QA/AC integral; os cinco arquivos permanecem read-only para esta continuação.
Finding que exigir alterá-los requer liberação explícita do freeze pelo coordenador,
com novos hashes e revisão afetada, não edição silenciosa do baseline.

**Fase conectada independente — GO condicionado.** Antes de editar os arquivos
restantes já planejados, receber do owner Data010 o handoff APPLY das duas correções
F010-01: paths, hashes baseline/candidato/aplicado e confirmação de igualdade com o
snapshot testado, políticas SQL010 preservadas e baseline estável para consumo
read-only. Editar helper requer unfreeze distinto, descrito no handoff serial abaixo.
Os resultados da cópia010 (tsc0, 41/41, lane RLS e 004 exit0, quinze pares de recursos
limpos) são evidência de prontidão, não prova de que o apply já ocorreu nem QA PASS.
Não esperar 010 Done/QA final para autoria após esse handoff. Até recebê-lo, autoria
conectada fica NO-GO; não pollar nem ler helpers em escrita. Atualização superveniente
nesta leitura: record010 fase C e [evidência fase C](../implementation/evidence/010-rls-fixtures.json)
registram APPLY concluído/hash-equivalente e **Review**, QA-A pendente e source
congelado. Consumir esse baseline read-only é permitido; isso não autoriza alterá-lo
nem aprova os casos que ainda dependem de extensão administrativa fechada.

Implementar `main.ts`/`doctor.ts`/`index.ts`, inventário de fixture e testes conectados
nos paths já previstos, usando o pg pinado instalado por 009A, sem importar ORM,
executor ou Nest. Desenvolver sobre o contrato do perfil existente, sem nova API
pública, bin instalado ou export de pacote. Declaração de `policyProfile` não prova
reconhecimento; sem deparse18.6/captura e contraprovas reais, resultado policy continua
inconclusive/unsupported, **nunca conformant**. Testar a política de outputs sem
inventar resultados de catálogo bem-sucedidos.

**Lane focal pg-only — GO de execução condicionado.** Cópia física própria dos
inputs congelados013 e do helper010 após handoff, dependências/transitivos reais e
tooling pinados; Node26.13.0/TS7.0.2 e base rigorosa inteira, inclusive
`strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
`noEmitOnError:true`. Config focal somente no sandbox próprio, sem alterar configs
do repo. Grafo completo do CLI e helpers importados, sem exclusão/strip de diagnósticos
ou imports para esconder erro. **Só após tsc nativo exit0 e zero diagnósticos** podem
rodar unitários/CLI/processos/PG; qualquer erro bloqueia, mesmo uma das sete tuplas
do waiver G3. Não usar pipeline009 com waiver para admitir esta lane clean.

**Fase integrada/entrega — continua bloqueada.** 009/010 Done, integração de tooling,
QA-C/gates completos e validação do pacote014 continuam obrigatórios. Resultados
focais não aprovam G3 integral/G4/G5/G6, não colocam 013 em Review/Done e não liberam
014. Nenhum novo QA é convocado só por esta preparação.

**Proibido nesta continuação:** install ou mudança de manifests/lock/scripts/configs/
exports do repo, outputs compartilhados (`dist`, `.test-dist`, node_modules), DB
existente/externo, `.env`/DSN herdado, SQL admin genérico ou credencial admin para Dev013.
Somente outputs transitórios no sandbox e registros013 já previstos; cleanup por
ownership na mesma execução. Scripts/bin são dos owners009/014. Casos sem boundary
seguro ficam bloqueados, não pulados/contabilizados como aprovados.

### Handoff serial opcional — contraprovas fechadas pelo owner Data010

`PostgresFixture.query` administrativo permanece privado. Dev013 não pode acessar
private por cast/reflection/monkey-patch, acrescentar callback SQL genérico, receber
credencial/endpoint admin ou alterar helpers010. Se a API atual não permitir as
contraprovas, enviar pedido concreto ao coordenador/Data010 **antes do freeze QA-A**.
Durante esse handoff, somente Data010 edita; Dev013 não captura/compila o helper em
mutação. Se QA-A já congelou inputs, aguardar liberação explícita/nova revisão afetada.

Paths já de ownership010, candidatos ao handoff serial, **não à allowlist Dev013**:

- `packages/tenancy/tests/support/postgres-harness.ts`
- `packages/tenancy/tests/support/rls-fixture.ts`
- `packages/tenancy/tests/postgres-harness.test.ts`
- `packages/tenancy/tests/rls-fixtures.test.ts`

Pedido: operações privadas tipadas por casos fechados, sem escolher SQL/identificador/
role arbitrários, atuando só nos recursos/OIDs/identidades sintéticas criados e
revalidados pelo run. Enumerar os casos aceitos no acordo de API antes de consumir:

1. Captura de deparse TEXT/UUID/override/quoted e identidade/dependências/version/build
   em duas sessões runtime; expectativas independentes das strings recebidas.
2. Drift isolado de key/coluna/cast/missing_ok/cláusula, USING(true)/OR true e
   contraprovas shadow function/operator/cast e collation, conforme desenho §6.
3. PUBLIC/role divergente, permissive extra, restrictive extra e policies por comando.
4. ENABLE/FORCE/NOT NULL/grants divergentes, incluindo capacidade TRUNCATE observada
   por catálogo, sem executar TRUNCATE como teste de permissão.
5. Identidade/login/ownership/BYPASS e memberships SET/inherit/admin_option/benigna,
   preservando direção das arestas e recusa de conformant não comprovado.
6. Objetos unsupported: herança/partition/view/domain/citext, tabela ausente ou não
   classificada e metadata negada. Só casos construíveis com fronteira segura entram.

Estes são IDs descritivos de casos, não autorização para SQL público/admin nem nomes
de funções impostos por SM/PO. Data limita variantes literais fechadas, implementa
negativos de ownership/entrada e preserva testes/oracles010, SQL010 e defaults
existentes. Mutação ocorre **fora de doctor**, em recurso novo por caso; não adaptar
o oracle baseline para aceitar drift deliberado. Expectativas próprias fixas da lane013
checadas independentemente antes/depois, com estado mutado explicitamente identificado.

Data devolve API fechada acordada, hashes/diff/tests pertinentes e handoff de freeze.
A execução de apoio é registrada como **execução independente de suporte à 013**,
não correção retroativa nem QA010/013; o owner atualiza seus registros010 autorizados
e Dev013 referencia run/hashes/resultados em seus registros013. Só então Dev013
consome read-only. Se não for possível cumprir sem ampliar boundary administrativo,
listar cada caso bloqueado, API/capacidade mínima faltante e motivo, devolver pedido
concreto e manter AC correspondentes pendentes; nunca contornar por cast ou mock verde.

Toda execução real013 usa recursos próprios/endpoint derivado do harness, login
runtime separado, oracle/admin protegido e cancelamento/deadlines finitos. Aguardar
fim dos clients/filhos/pools antes de teardown e confirmar ausência por IDs; preservar
erro primário/cleanup e canários. Capturar deparse/catálogo18.6 e contraprovas na
própria lane013 se ainda ausentes: o setup010, sozinho, não aprova matcher positivo.

## Acceptance Criteria

1. **Inventário v1 estrito, sem execução de config.** Implementar JSON version1
   com settingKey, tenantIdType, runtimeRole, schemas, emptyIntent e tables físicas
   únicas `(schema,name)`. Tenant tem coluna/tipo text|uuid, requireNotNull,
   forceRls e perfil suportado; shared exige justificativa. Rejeitar campo/versão/
   tipo desconhecido, duplicata, conflito/coluna ausente/incoerência/ambiguidade;
   vazio só com intenção explícita. Não importar TS/drizzle.config/.env, executar
   schema ou inferir tenant/shared por regex. Identificadores separados e valores
   de query parametrizados, sem concatenação SQL de input.
2. **Comandos/argv/outputs.** Validação offline de inventário e `doctor` único target,
   help/JSON/flags estritos. Nome interno de bin provisório só é ligado por 014;
   usar CLI ESM direta aqui, com shebang Node preservável no JS para o bin futuro.
   Flags desconhecidas/duplicadas e DSN em argv são erro2
   antes de conexão ou escrita. Doctor só conecta após inventário válido e seleção
   explícita de env pelo nome `--connection-env NAME`; sem fallback DATABASE_URL,
   leitura .env, DSN administrativa ou execução de scripts. Help exit0 textual,
   inclusive --json --help. JSON versionado em stdout, diagnósticos seguros stderr,
   sem prefixo misturado; contratos distinguem 0 conformant,1 findings,2 usage-error,
   3 execution-error,4 inconclusive/unsupported,5 cancelled. Exit6 é não aplicável
   ao read-only, testado como não emitido; não inventar geração parcial.
3. **Catálogo real read-only.** Usar conexão runtime dedicada, não pool da aplicação;
   transação READ ONLY e queries fechadas de catálogo, sem DDL/DML/seed/leitura de
   linhas de negócio/funções arbitrárias/probes A/B. Conferir current/session role,
   atributos/memberships recuperáveis/ownership, grants (incluindo TRUNCATE), ENABLE/
   FORCE, policies aplicáveis, chave/tipo/NOT NULL e tabelas não classificadas no
   universo declarado. Runtime role divergente não vira healthy. Não pedir superuser
   para contornar catálogo inacessível. Conexão termina em sucesso/erro/cancelamento.
4. **Honestidade de perfil/limites.** Definir perfil reconhecido a partir das fixtures
   fechadas TEXT/UUID; mudança de contrato exige decisão pontual antes de codificar
   matcher. Policy custom/expressão ambígua/permissive adicional/views/partitions/
   domains ou metadado insuficiente resultam finding/unsupported/inconclusive, não
   conformant por omissão nem equivalência arbitrária de SQL. Escopo de schemas
   explícito não afirma que todos os dados sensíveis do banco foram inventariados.
   `conformant` significa só checks anunciados, nunca G4/auth/isolamento certificado.
5. **Contraprovas e segredos.** Tests de contrato cobrem cada estado aplicável,
   inventário omitido/vazio/multischema/quoted/duplicado e flags/uso sem efeitos.
   Lanes reais próprias adicionam drift de policy/role/membership/permissive ampla,
   falta de grant/catálogo inacessível e objetos unsupported; oracle/admin prepara
   mutações da fixture separadamente, **não dentro de doctor**. Canários de DSN,
   password, tenant, principal, SQL/params e errors nested não aparecem em nenhum
   output, inclusive login/parse/query/cleanup falhos. Reportar somente códigos e
   identidade mínima de objeto; não serializar error aninhado completo.
6. **Empacotável e cleanup.** Tooling não é dependência do barrel runtime e usa pg
   já instalado, sem novas deps. Testes CLI em processo filho com argv/exit reais e
   SIGINT/SIGTERM provam cancelamento sem completed falso/hang; fechar client/tx,
   encerrar/aguardar filhos e confirmar nenhum recurso próprio residual. Imagem/
   requisito ausente é falha, não skip. Registrar comandos/versões/exits/hashes,
   casos e cleanup; QA-C independente. Bin instalado/exports e mesmo digest só são
   concluídos em 014, sem simular PACK por rodar arquivo da árvore.

## Tasks / Subtasks

- [x] Autoria offline: parsers/formatadores e testes negativos puros no subset liberado,
  com base nos contratos existentes; sem compilação/execução (AC1/2/5 parcial).
- [x] Verificação focal especificamente liberada: cópia física dos cinco arquivos,
  compilação estrita nativa limpa e 22 unitários; checkout congelado preservado.
  Não é gate integrado/QA, não conclui AC1/2/5 integrais nem libera doctor.
- [x] Autoria da partição produto conectada nos cinco arquivos autorizados, sobre
  handoff APPLY010 confirmado pelo coordenador; source congelado com tsc pg-only0
  e 30 unitários. Não inclui captura PG18.6/positivos/cancelamento real ou QA.
- [x] Conferir handoff APPLY010/hashes estáveis para consumo read-only; preparar código conectado
  pg-only nos paths restantes, sem aguardar QA final010 (AC1–6; fontes congeladas).
- [x] Acordar com Data010 apoio serial fechado;37 casos/capturas entregues com
  ownership e oracles privados, sem contornar boundary (AC3–5).
- [x] Compilar grafo focal completo estrito/isolado; só tsc nativo0/zero diagnósticos
  admite execução; capturar deparse18.6 e contraprovas reais se ainda ausentes (AC3–6).
- [x] Aguardar 009/010 Done para entrega integrada/tooling/QA-C/fechamento; resultados
  focais não dispensam gates nem liberam pacote014 (AC1–6).
- [x] Integrar e executar parser inventário/argv e JSON/exit/help com negativos (AC1/2).
- [x] Implementar sessão catálogo READ ONLY/diagnósticos mínimos (AC3/4).
- [x] Cobrir drift/unsupported/role e canários em unit/CLI/PG real (AC5; perfil PG18.6 delimitado).
- [x] Provar sinais/cleanup e entregar QA independente + handoff de source para bin014
  (AC6; o bin instalado/mesmo digest permanece exclusivo de014).

## Dev Notes / Testing

Reutilizar chave/default e grammar conservadora da arquitetura sem importar Nest
no CLI. `inventory` é o nome operacional da validação offline, não `check` de SQL;
documentar argv implementado no relatório. Não habilitar active probes, init, check,
batch, auto-fix ou novos tipos físicos. Logger SQL desativado. Tests criam env
sintético só para endpoint da fixture própria; CLI de produto nunca é executada
contra banco/credencial real do usuário nesta execução de desenvolvimento.

Comandos focais futuros: invocar TypeScript pinado com `-p` da config estrita própria
no sandbox, preservar argv/config/grafo/saídas/exit e hashes de todas as fontes copiadas;
após exit0, executar `node --test` sobre os testes emitidos e `node` sobre main/lane
doctor emitidos **nesse sandbox**, com owned fixtures e environment explícito.
Não invocar npm de modo que pretest/clean/build da árvore compartilhada seja disparado.
Leitura do endpoint/env é explícita somente no runner/CLI conectado, nunca no parser
ou em import side effects. Uma lane clean pg-only é distinta do checker integrado;
não restringir este último para ocultar erros. Nenhum desses comandos roda nesta
preparação SM/PO. Os comandos integrados abaixo continuam **futuros**, após
009/010 Done, liberação integrada e emissão coordenada:

```sh
node packages/tenancy/.test-dist/src/cli/main.js --help
npm run test:doctor --workspace=packages/tenancy
node packages/tenancy/.test-dist/tests/doctor.integration.js
```

QA-C executa lint/typecheck/test/build comuns uma vez, depois que 012/013 congelarem.
O futuro gate integral inclui os novos inputs CLI/testes; não excluí-los de configs,
inventários de inputs ou snapshots para contornar erros/mutações concorrentes.
Nenhum clean/install paralelo. Direto exige emissão fresca aprovada009, preserva exit
tsc original. O CLI não edita manifesto para criar seu script/bin; scripts previstos
vieram009 e empacotamento bin é ownership014. Resultado CLI não aprova G4.

## File List

Efetivamente escritos nesta autoria offline (sem emissão ou execução):

- `docs/stories/013-readonly-inventory-doctor.md`
- `packages/tenancy/src/cli/argv.ts`
- `packages/tenancy/src/cli/inventory.ts`
- `packages/tenancy/src/cli/output.ts`
- `packages/tenancy/tests/inventory.test.ts`
- `packages/tenancy/tests/cli-contract.test.ts`
- `docs/implementation/013-readonly-inventory-doctor.md`
- `docs/implementation/evidence/013-doctor.json`

O despacho explícito do coordenador autorizou também os dois registros próprios
acima, já previstos nesta File List; são registros manuais de autoria, não relatórios
de gates executados. Isso não libera outros arquivos nem a fase integrada.

**Baseline offline congelada — read-only nesta continuação:**

- `packages/tenancy/src/cli/argv.ts`
- `packages/tenancy/src/cli/inventory.ts`
- `packages/tenancy/src/cli/output.ts`
- `packages/tenancy/tests/inventory.test.ts`
- `packages/tenancy/tests/cli-contract.test.ts`

**Allowlist restante — autoria após handoff APPLY010; execução focal sob condições:**

- `packages/tenancy/src/cli/main.ts`
- `packages/tenancy/src/cli/doctor.ts`
- `packages/tenancy/src/cli/index.ts`
- `packages/tenancy/tests/doctor.integration.ts`
- `packages/tenancy/tests/fixtures/doctor-inventory.json`
- `docs/implementation/013-readonly-inventory-doctor.md`
- `docs/implementation/evidence/013-doctor.json`

Sem manifests/lock/config/scripts/root index/exports ou alterações de helpers010 e
arquivos011/012/QA. CLI não depende do schema Drizzle011. Pedido novo ao integrador
exige coordenação antes de alterar lista, jamais escritor paralelo oculto.
Helpers010 mencionados acima são handoff exclusivo Data010, não transferência a
Dev013. Novos testes conectados cabem em `doctor.integration.ts`; alterar os cinco
inputs congelados ou criar outro path exige liberação explícita antes da edição.

**Entregues por despachos posteriores, além da autoria offline acima:**

- `packages/tenancy/src/cli/catalog.ts`
- `packages/tenancy/src/cli/policy-profile.ts`
- `packages/tenancy/src/cli/inventory-cleanup.ts`
- `packages/tenancy/tests/doctor-profile.test.ts`
- `packages/tenancy/tests/doctor-deparse.test.ts`
- `packages/tenancy/tests/inventory-cleanup.test.ts`
- `docs/implementation/013-deparse-fix.md` e `evidence/013-deparse-fix.json`
- `docs/implementation/013-profile-classification-fix.md` e
  `evidence/013-profile-classification-fix.json`
- `docs/implementation/013-inventory-cleanup-fix.md` e
  `evidence/013-inventory-cleanup-fix.json`

Os paths `evidence/` desta lista são relativos a `docs/implementation/`.
Deparse e classificação por comandos têm revisão independente delimitada;
inventory-cleanup/30 novos unitários estão autorados, com QA pós-fix em execução.
Os37 casosPG e98 offline anteriores são históricos, não prova dos hashes novos.
Nova lanePG pós-fix em snapshot privado grava registros separados
`docs/implementation/013-postfix-pg-execution.md` e
`docs/implementation/evidence/013-postfix-pg-execution.json`, sem editar evidência
antiga. B18–B21 continuam sujeitos a resultados reais; nenhum G6/Done presumido.

**Entrega pós-fix efetiva e QA final delimitado:**

- `docs/implementation/013-postfix-pg-execution.md`
- `docs/implementation/evidence/013-postfix-pg-execution.json`
- `docs/implementation/evidence/013-postfix-pg-driver.mjs`
- `docs/qa/013-cli-final-review.md`
- `docs/qa/evidence/013-cli-final-review.json`
- `docs/qa/gates/013-readonly-inventory-doctor.yml`

O QA independente aceita B18–B21 no mínimo declarado; não transforma os limites
de TLS, close/end nativos, backend ainda executando ou trace de todos os mutators
em cobertura. A rodada atual e a evidência antiga são preservadas separadamente.

## CodeRabbit Integration

### Partição conectada — despacho paralelo autorizado

Após autorização atual do usuário para executar o levantamento, dividir autoria:

- **Dev013 produção:** `src/cli/main.ts`, `doctor.ts`, `index.ts`, novos
  `catalog.ts` e `policy-profile.ts`; relatório/evidência013 de produção.
- **QA/executor de testes distinto do QA final:** `tests/doctor.integration.ts`,
  `tests/fixtures/doctor-inventory.json`, novo `tests/doctor-profile.test.ts`,
  `docs/implementation/013-doctor-tests.md` e
  `docs/implementation/evidence/013-doctor-tests.json`.
- Contrato CLI externo v1 e campos do parser/output existentes preservados.
  Referência de perfil fechado: `policyProfile: "pg18-rls-v1"`; não significa
  reconhecimento até deparse18.6/contraprovas. Outro perfil é unsupported.
- Os cinco arquivos offline validados continuam congelados. Alteração necessária
  exige finding e realocação explícita, não dois escritores ocultos.
- Testes podem ser escritos antes, mas só compilar/executar o snapshot após handoff
  de produção/helpers, sem ler arquivos em escrita. Testes pg-only exigem tsc
  nativo0/zero diagnósticos, como já definido. Sem outputs compartilhados.
- Cada autor registra seus resultados; nenhum deles aprova a própria entrega.
  QA final é de execução distinta e os gates permanecem sob coordenação serial.

### Handoff serial de infraestrutura — coordenador

Antes do início efetivo de QA-A, liberar temporariamente o freeze **somente** para
Data Engineer, owner do harness, acrescentar mutações de catálogo fechadas para
contraprovas013. Arquivos realocados a esse owner nesta fase013:

- `packages/tenancy/tests/support/postgres-harness.ts`
- `packages/tenancy/tests/postgres-harness.test.ts`
- `packages/tenancy/tests/support/doctor-fixture-cases.ts`
- `docs/implementation/013-doctor-fixture-handoff.md`

Dev013 não edita esses arquivos. Nenhuma query/admin credential/endpoint genérico
é exposto. A API de teste aceita somente casos enumerados e verificados antes de
SQL, em recurso próprio com ownership conferido. Preservar lane004/010 e seus
históricos; novos bytes entram no snapshot de QA-A. Nova aquisição de recursos
exige cleanup por IDs na mesma execução. Fechar essa janela ao entregar o handoff;
nenhum gate compartilhado está autorizado enquanto houver writers ativos.

Registro da liberação focal anterior, histórico; as condições atuais conectadas
pg-only estão em “Fases de prontidão e barreiras” e no refinamento PO abaixo:

Liberação focal do coordenador após freeze offline: os cinco arquivos autorizados
podem ser verificados em cópia física própria por compilação estrita nativa limpa
e testes unitários, sem tocar outputs compartilhados, ligar main/doctor, acessar DB
ou dispensar dependências de entrega. O bloqueio integrado009 não autoriza ignorar
qualquer diagnóstico nessa lane; sem tsc exit0, não executar. Resultado focal não
é gate global, prova de doctor ou aprovação da story. Correções descobertas ficam
na cópia até liberação de escrita pelo coordenador após o QA do snapshot integrado.

**Disabled / não executado:** Git ausente, habilitação não declarada.
QA manual independente de argv/SQL read-only/matcher/canários/cleanup; não simular PASS.

## Validação de preparação — SM / PO

- SM (2026-11-04): AC1–6 e recorte mínimo rastreados ao contrato existente.
- PO (2026-11-04): recorte revisado, 9/10, confiança alta; **NO-GO de início** por
  009/010 ainda não Done. Manter Draft; quando promover, conferir perfil/argv real
  e infraestrutura congelada. Sem parecer QA/G6 ou certificação de segurança.

### Refinamento pontual — readiness offline, 2026-11-04

- Motivo novo: preferência do usuário por mais autoria independente; não repetir
  planejamento geral, criar story ou dispensar dependências de entrega.
- SM: contratos v1 existentes sustentam a autoria pura de inventário/argv/outputs
  e seus testes, sem pg/executor/fixtures. Allowlist de cinco arquivos conferida
  disjunta dos arquivos 009 fase B e 010 offline; AC1–6 preservados integralmente.
- PO: conferido estado **Draft** antes da edição; **GO offline**, Draft → Ready
  limitado à autoria desse subset. 002 Done e autorização vigente são suficientes
  para essa fase; 009/010 estão InProgress, não Done. **NO-GO** para compilação,
  runtime, doctorPG, QA/Review/Done e fechamento enquanto as barreiras persistirem.
- 006 Done/QA PASS da investigação e ADR0006 concluído são contexto, não liberação
  de G3 integral/G4/G5. Não há nova decisão arquitetural nem novo Architect necessário
  para esta granularidade; matcher de policy permanece condicionado à fase futura.
- Sem implementação ou teste executado, sem aprovação QA/release. O NO-GO inicial
  acima fica histórico e é supersedido somente quanto à autoria offline liberada.

### Refinamento novo — fase conectada pg-only, 2026-11-04

- Motivo novo/evidência efetiva: fonte013 congelada após tsc0/30pass e remediações
  quoted/lint; snapshot010 pg-only tsc0/41pass, lanes RLS/004 exit0 e quinze pares
  limpos. APPLY F010-01 ainda em andamento na solicitação; não presumir aplicado.
  Perfil doctor tem desenho existente, mas deparse18.6/contraprovas ainda pendentes.
- SM: separação pg-only permite desenvolver main/doctor/index e testes restantes
  sem executor/ORM. AC1–6 intactos, freeze offline preservado, handoff serial Data
  explícito para mutações administrativas enumeradas sem API admin genérica.
- PO: **GO condicionado para código conectado após APPLY010/hashes/handoff**, sem
  esperar QA final010; **GO focal condicionado** a tsc nativo0/zero diagnósticos,
  grafo pg-only completo isolado e owned resources/oracles/cleanup. Antes dessas
  condições, NO-GO para a respectiva fase. Preservar InProgress; não Review/Done.
- `depends_on` de entrega continua 009/010; gates integrados/QA-C/014 não dispensados.
  Sete tuplas G3 sob ADR0007 não são G3 PASS e não entram na lane focal013; G4/G5
  seguem sem waiver. Sem novo Architect ou QA só para este refinamento documental.
- Records anteriores abaixo são históricos e não foram sobrescritos. Nada executado
  de código/DB nesta chamada; memória da conversa/evidências fornecidas reaproveitada.
- Durante a validação, 010 avançou concorrentemente para Review: fase C registra
  dois arquivos aplicados iguais ao snapshot executado, SQL/config/pins intactos.
  O pré-requisito de APPLY tem evidência disponível; conferir hashes ao consumir.
  Freeze QA-A atual impede editar helpers sem liberação explícita do coordenador;
  casos sem API fechada atual continuam bloqueados até handoff Data/unfreeze.

## Dev Agent Record / QA Results

Autoria offline iniciada por Dex em 2026-11-04, após conferir Ready e o GO limitado
de SM/PO. Ready → InProgress não libera a fase integrada. Compilação/runtime/CLI/PG
e revisão permanecem pendentes; nenhum resultado de QA registrado aqui.

- Autoria encerrada nesta fase: parser JSON v1 estrito, argv estrito e projeção de
  output/help privados, com testes negativos e canários escritos, **não executados**.
  O checkbox de autoria não aprova AC1/2/5 nem G6; AC3/4/6 seguem pendentes.
- Contratos privados: `parseInventoryJson`, `parseCliArgv`, `formatCliOutput` e
  `formatCliHelp`; sem barrel/subpath/bin. `policyProfile` é referência opaca com
  forma validada, não ID suportado nem matcher. Identificadores físicos somente
  ASCII lowercase de até 63 caracteres, sem quoted/qualificação/normalização.
- CLI futura: `inventory --inventory PATH [--json]` e
  `doctor --inventory PATH --connection-env NAME [--json]`. Help é texto/0,
  inclusive `--json --help`. O parser não lê arquivo/env nem conecta; o formatador
  retorna strings/exits 0–5, sem escrever streams, sem estado partial/exit6.
- Saída minimizada: códigos allowlisted, contagens de escopo e `tableIndex` opcional;
  sem nomes físicos/role/credenciais/identidades/SQL/params/erros aninhados. A futura
  integração não pode enviar mensagens de erros externos para stdout/stderr.
- Uma execução shell read-only: `shasum -a 256` sobre os cinco arquivos próprios e
  contrato/config base, exit 0, para proveniência, não gate ou prova TypeScript.
  Somente inspeção/edição além disso; nenhum install/gate/Node/runtime/DB/filho.
  Sem repetições de execução, temporários ou recursos próprios a limpar.
- Relatório e hashes em `docs/implementation/013-readonly-inventory-doctor.md` e
  `docs/implementation/evidence/013-doctor.json`. Manifests/configs/scripts/exports,
  outputs compartilhados, main/doctor/index e helpers010 não foram alterados.
- Memória consultada: sim, resumo do coordenador `Nortrez/rls-drizzle` reaproveitado;
  MCP indisponível informado, sem tentativa de recuperação nem escrita de handoff.
  Parada em **InProgress**, sem esperar/pollar dependências; integrar somente após
  009/010 Done, handoff e liberação explícita. Sem QA PASS/Review/Done.

### Retomada focal autorizada — 2026-11-04

- Motivo novo: quatro TS2420 de Drizzle descobertos por 009B, além do waiver exato
  dos três TS2307; sem novo waiver ou emissão integrada. O GO focal do coordenador
  foi conferido antes de executar a cópia isolada; não se repetiu o gate raiz do QA.
- Cinco inputs copiados fisicamente, com topologia equivalente/base/manifests
  copiados e symlink de tooling interno autorizado. Hashes iguais ao baseline de
  autoria antes/depois; nenhum source/test do checkout alterado ou diff necessário.
- Node **26.13.0**, TypeScript **7.0.2**; todos os flags base preservados, inclusive
  `strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
  `noEmitOnError:true`. **tsc focal nativo exit0, zero diagnósticos**; nenhum waiver,
  stripping/noCheck/transpile-only ou exclusão de erro próprio.
- Só após tsc0: **22 unitários passaram, exit0**, 0 fail/skipped/cancelled/todo;
  canários de DSN/password/tenant/principal/SQL/params/nested errors e help/JSON/
  exits 0–5/recusa6 executados. Isso não prova CLI real, login/query/cleanup DB,
  sinais, G3 integrado, G4/G5/G6 ou reconhecimento de policy.
- **Finding 013-FOCAL-01 aberto:** nomes físicos quoted das fixtures010 (`Fixture Text`,
  `Fixture Override`, `Fixture UUID`, `Tenant ID`, `Parent Records` etc.) são
  recusados pela gramática atual. Não há interoperabilidade direta; registrar decisão
  de alinhamento antes de integrar doctor. Nenhum contrato/fixture/matcher alterado.
- TMP `dev013-focal-sv_vbj1s` removido na mesma execução; quatro filhos aguardados,
  nenhum process group residual, path ausente confirmado. Sem outputs compartilhados.
  Uma falha própria de instrumentação na descoberta inicial de paths (glob zsh,
  exit1) foi seguida da invocação absoluta correta; não foi falha de compilação.
- Somente registros próprios editados nesta retomada. Relatório/evidência registram
  comandos, flags, hashes, casos e cleanup; nenhuma aprovação QA ou mudança de
  lifecycle. **InProgress**; emissão integrada/doctor conectados permanecem bloqueados.
- Memória consultada: sim, resumo do coordenador e contexto anterior reaproveitados,
  sem investigação histórica repetida, spawn ou handoff MCP.

### Correção de findings com liberação superveniente do freeze

- 013-FOCAL-01 reproduzido em cópia isolada: tsc nativo0/zero erros, testes red
  exit1 com 23 pass/5 fail de 28; baseline anterior22/22 reaproveitado, não refeito.
- Após correção e regressões LINT-013-01: **tsc nativo0/zero erros, 30/30 unitários
  pass**, exit0, sem skip/cancel/todo. Mesmos flags base e Node26.13/TS7.0.2,
  sem waiver/ORM/stripping/supressão. Gates raiz reservados ao QA consolidado.
- Nomes físicos agora preservam case, espaços e pontuação literalmente, até63bytes
  UTF-8; recusam vazio, controles Cc/U+2028/U+2029 e UTF-16 malformado. Perfil
  NAMEDATALEN=64 padrão; outros builds unsupported até perfil próprio, a conferir
  na fase conectada. GUC/profile continuam conservadores; nenhum SQL/matcher criado.
- LINT-013-01 do parecer independente009: escape redundante removido e controles
  argv/justificativa representados numericamente. Testados todos C0/DEL, canários e
  duplicatas escapadas, sem remover contraprovas ou desabilitar regras.
- Coordenador liberou o freeze após capturaQA009. Baseline de cinco arquivos próprio
  conferido antes do apply, sem divergência; quatro arquivos alterados
  (`inventory.ts`, `argv.ts` e os dois testes), `output.ts` intacto. Hashes após apply
  idênticos ao snapshot green. Diff unified/hash e baselines no relatório/evidência.
  É liberação superveniente de dependência, não retrabalho de prompt.
- TMP `dev013-fix-7kazr5cu` removido; seis filhos aguardados, nenhum residual. Não
  tocar source009/QA/plan/manifests/configs/outputs compartilhados. Sem install/DB/
  runtime CLI/main/doctor. **Source013 congelado para revisão independente**, sem
  QA PASS/Review/Done. Findings remediados no source, validação QA pendente;
  admissão integrada permanece BLOCKED, sem novo waiver.
- Memória consultada: sim, baseline/resumos anteriores reutilizados. Sem polling,
  spawn, repetição de investigação ou handoff MCP.

### Partição produto conectada — source congelado para o TestExecutor

- Story e desenho do perfil lidos integralmente; GO/ownership da partição conferidos.
  Handoff do coordenador confirmou APPLY010/hash=baseline testado/Review. Helpers/
  testes em escrita não foram lidos/pollados ou alterados. Sem esperar011/Drizzle/Nest.
- Criados somente `src/cli/{main,doctor,index,catalog,policy-profile}.ts` e registros
  próprios. Cinco offline congelados, sources009/010, testes do executor paralelo,
  QA/plan/manifests/scripts/configs/exports e outputs compartilhados preservados.
- Main Node ESM/shebang; argv/JSON/outputs existentes; leitura regular bounded2MiB;
  único lookup explícito `process.env[NAME]`. URI segura limitada a postgres[ql],
  credenciais/host/db explícitos; TLS verificado por default. Fixture loopback sem
  TLS exige `?sslmode=disable`; options/search_path/role vindos da URI recusados.
- Sessão runtime dedicada, READ ONLY REPEATABLE READ, queries fixas pg_catalog e
  binds separados; identidade/atributos/memberships/ownership/grants/TRUNCATE,
  tabelas/tipos/RLS e todas policies/dependências implementados. Rollback/end/close,
  abort e deadlines finitos no source, **sem prova PG nesta autoria**.
- Label `pg18-rls-v1`; perfilunknown unsupported. Registro de deparse aprovado
  **vazio por falta da captura técnica**: conhecido sem observação é inconclusive,
  não conformant por label. Comparador puro `recognizePolicyProfile` e tipos próprios
  congelados/documentados no relatório. Sem equivalência SQL/expected autorreferente.
- Três cópias focais completas pg-only: cada tsc nativo0/zero erros, depois30/30
  units. Primeira rodada também12 smokes de main sem conexão e checks de perfil/
  pré-abort. Duas repetições classificadas finding estático (cobertura/grants/drift,
  depois UTF8client), com novos bytes; nenhuma falha de execução ou gate raiz.
- Final Node26.13/TS7.0.2/base integral strict/EOPT/skipLibCheckfalse/noEmitOnErrortrue;
  nenhum waiver na lane. ADR7 sete tuplas somente no pipeline integrado009 separado.
  Hashes do source final no relatório/evidência; outputs executados só no TMP próprio.
- Cleanup das três rodadas confirmado: 21 filhos aguardados, zero process groups
  residuais; TMPs removidos com JSON/FIFO/symlink/outputs, nenhuma conexão PG criada.
- **InProgress**. TestExecutor pode capturar source congelado após handoff final Data;
  deve compilar todo grafo final de testes/helpers e executar PG/cancelamento real.
  Capturar deparse18.6 em duas sessões e contraprovas é bloqueador de reconhecimento
  positivo/Review; não deixar skip/stub como aprovação. Sem QA PASS/G4/G5/G6/Done.
- Memória consultada: sim, contexto/handoffs fornecidos reaproveitados, sem spawn,
  polling, reinvestigação rotineira ou handoff MCP midtask.

### Handoff Data final: registro fechado e runtime host bloqueado

- Recebido handoff final de37casos/capturas de duas sessões, lidos somente como
  source/dados congelados. **SEC010-HOST-01 high impede DB com host helper**;
  nenhum arquivo host WIP foi lido/importado e nenhum novo client/pool/cluster abriu.
- Registro literal implementado em produção: TEXT/default, TEXT/override e UUID/
  quoted reais, com igualdade byte a byte, dependências em multiconjunto e consultas
  separadas para identidades built-in/OIDs/implementation. Sem expected autorreferente,
  equivalência SQL, normalization ou inferir arestas pinned ausentes do pg_depend.
- API original `recognizePolicyProfile(input:PolicyProfileInput):PolicyProfileResult`
  mantida; adição **opcional** catalogIdentity com tipos próprios documentados.
  Sem identidade não reconhece; build/locale/slots não observados ficam fora do
  perfil. CLI externo v1, label pg18-rls-v1 e cinco offline continuam intactos.
- Nova cópia focal completa pg-only: native0/zero diagnósticos, depois30/30 units
  e replay puro exit0 (**12 positivos capturados/15 negativos policy/9 sintéticos**).
  Não é execução CLI conectada, QA do matcher ou repetição dos37clusters Data.
- TMP `dev013-capture-replay-atov5318` removido, três filhos aguardados/zero residual;
  source/artefato iguais aos hashes antes/depois. Hashes finais novos no relatório/
  evidência, produção congelada. Dois patches documentais falharam por contexto/typo
  (falha própria de edição); nenhum compiler/test/replay falhou ou foi refeito por isso.
- **InProgress**. Pronto para autoria/captura do TestExecutor, mas DB/sinais/cleanup
  reais exigem handoff explícito do fix010 e nova compilação íntegra do grafo final.
  Sem QA PASS/Review/Done, sem esperar/pollar o worker, sem novos writers ou waiver.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft do inventário/doctor mínimo read-only | @sm |
| 2026-11-04 | 1.0.1 | Validação PO registrada; Draft mantido por 009/010 | @po |
| 2026-11-04 | 1.1.0 | Refinamento SM e validação PO: Draft → Ready só para autoria offline de cinco arquivos; dependências/AC/QA integrais preservados | @sm / @po |
| 2026-11-04 | 1.1.1 | Ready → InProgress; autoria offline dos parsers/outputs e testes não executados, com registros próprios autorizados no despacho; entrega integrada/QA pendentes | @dev Dex |
| 2026-11-04 | 1.1.2 | Verificação focal isolada: tsc nativo0/zero erros e 22 unitários pass; checkout congelado intacto; finding quoted010 aberto e cleanup confirmado; sem QA global | @dev Dex |
| 2026-11-04 | 1.1.3 | Findings quoted/lint remediados; red28/5falhas → green30pass em cópia estrita; apply após liberação do freeze e hashes; source congelado, QA independente pendente | @dev Dex |
| 2026-11-04 | 1.2.0 | SM/PO: GO conectado condicionado a APPLY010/hashes, lane focal pg-only clean e handoff serial Data para contraprovas; DAG/AC/QA integrais preservados | @sm / @po |
| 2026-11-04 | 1.2.1 | Cinco arquivos produto pg-only congelados; tsc focal0/30units e smokes sem PG; contratos/hashes/cleanup registrados; captura de perfil e provas conectadas pendentes | @dev Dex |
| 2026-11-04 | 1.2.2 | Dados Data finais incorporados ao registro literal/identidades; native0/30units/replay36pass sem DB; freeze atualizado, SEC010-HOST-01 mantém bloqueio runtime | @dev Dex |
