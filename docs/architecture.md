# Arquitetura Drizzle — Etapa 2

## Estado vigente da implementação — 07/11/2026

### 024 — adapter postgres.js autorado, sem validação de execução

O candidato adiciona `src/postgres-js/` e o sexto subpath `/postgres-js`, sem alterar
o executor pg ou os21 arquivos congelados. Usa tipos query-only nativos e APIs
públicas DrizzleRC.5 sobre Sql4.1.0 novo e exclusivo. Factories compartilham WeakMap
com tombstone; autorização precede gate fail-fast. Falha exige settlement nativo,
drain transitivo, close fulfilled e stats0 antes de nova root; cleanup incerto
deixa estado terminal. `shutdown` saudável não chama close/end.

Options transacionais são aplicadas por `nativeTx.setTransaction` dentro do callback
já observado, antes do preflight, não por config anterior ao callback Drizzle.
Recipe022 precede020 somente na lane instalada postgres-js; snapshots independentes
verificam composição. [Registro024](implementation/024-postgres-js-adapter-delivery.md):
autoria não é prova runtime; ACKs individuais opacos/lost-ACK não medido, sem kernel
universal, Nest postgres.js ou concorrência arbitrária no mesmo Sql.

### 022 — fronteiras comuns concluídas e congeladas em B0–B5

[ADR0014](decisions/0014-shared-core-foundation.md) e
[desenho022](implementation/022-shared-core-design.md): novo `/context` reutiliza
ContextScope/TenantScope sem outro ALS, DB ou `current()` global. `run` autoriza e
entrega metadata capturada; não transporta settings SQL nem concede capacidade.
Na composição recurso→DB, ambos os authorizers são aguardados; só após
`assertContextScopeEqual(context, resourceScope, databaseScope)` se obtém/usa
`tx.db`. Igualdade compara perfil, presença exata de dimensões, strings e arrays
ordenados, sem autenticar pelo shape. Divergência lança `CONTEXT_SCOPE_MISMATCH`.

Registro Nest extraído apenas para seam **privado**, preservando binding fora do
DI, reserva eager, unicidade por container e accessors. Executor `pg` não é
extraído para kernel genérico. Wrappers futuros observam a região real da chamada
pública, não SQL-only/HTTP-total; sem hooks/OTel no core.
Probe postgres.js pós-patch mínimo022 viável focalmente; não adapter de produção.
[QA R6](qa/022-shared-core-review-r6.md) aprovou o composto local experimental:
gates comuns0,156/156 instalados pelo mesmo tgz e SQL/HTTP R5 retidos por impacto.
[Freeze21](implementation/evidence/022-core-closure.json) identifica contratos,
scopes/config/values, runtime022, registro Nest e executor/lease/transaction pg.
Extensões autorizadas podem adicionar adapters/descriptors/fixtures em suas stories;
alterar essas fronteiras exige reabertura explícita por finding de segurança ou
incompatibilidade, com impacto/teste. Não é promessa de bytes eternamente imutáveis.
[Entrega e limites](implementation/022-shared-core-delivery.md).

### 020 — typings RC.5 corrigidos por opt-in explícito

[ADR0013](decisions/0013-drizzle-rc5-exact-optional-types-patch.md): helper standalone
distribuído no tgz, sem novo export/bin/hook, corrige30 campos em oito declarations
ESM/CJS. Identidade é upstream original +receita/helper +postimages, não SRI do
lock reescrito. Snapshots/pack authority/G3/G5 e validadores independentes exigem
PATCHED/CLEAN no caminho corrigido; sem fallback ao waiver.
[QA020 R2](qa/020-drizzle-rc5-types-patch-review-r2.md) comprovou G3/G5 checker/emitter0,
negativos16+23+11,1049 units e152 instalados. Os70 membros dist de R8, fontes
runtime e demais4871 arquivos Drizzle permanecem idênticos. Aplicar explicitamente
após install/ci que reinstale Drizzle; compilação limpa medida não é correção
upstream sem patch, suporte geral ou suporte `require` da biblioteca.
[Uso/artefato/limites](implementation/020-types-patch-delivery.md).

### X01/021 — CLI expandida, experimental com ressalvas

[ADR0012](decisions/0012-cli-expansion-x01.md) implementado na CLI existente:
renderer/FS offline para init/check, sessão privada read-only para probe/indexes e
scheduler batch limitado. Sem novo pacote/bin, dependências ou mudança no executor
root/Drizzle/Nest. Schemas legados1/2 preservados; schema3 só novos comandos;
partial6 apenas init/batch nos casos delimitados. Não há apply SQL/autofix.
[QA R8](qa/019-cli-expansion-x01-review-r8.md): **PASS local experimental**,32 casos
X01 por instalação, incluindo dois faults reais de protocolo e cleanup físico.
Validação independente das emissões e término normal0 comprovados nos dois modos;
AC1–10 atendidos nesse recorte, sem TSC strict PASS ou suporte/publicação geral.
[Uso e provas](implementation/019-cli-expansion-delivery.md).
Identificador canônico: [story021](stories/021-cli-expansion-x01.md), antes019 nesta
worktree. Pareceres/artefatos `019-cli-*` preservam sua numeração histórica.

### Baseline anterior001–017

O desenho abaixo conserva a proveniência documental da Etapa2 e das decisões
posteriores. Afirmações históricas de executor ausente ou implementação futura não
descrevem o estado atual: **011/012/013 estão Done** nos recortes aceitos pelos
[QA-B011](qa/011-pg-owned-availability-signals-validation.md),
[QA-C012](qa/012-integrated-nest-review.md) e [QA013](qa/013-cli-final-review.md).

O executor usa lifecycle próprio `pg` e Drizzle query-only no mesmo PoolClient,
conforme ADR0008: callback recebe exatamente `db`, `transaction` e `rollback`.
Nesting é serial e gerenciado pela biblioteca. Nest fornece DI/configuração e
token; autenticação/membership, schema/policies e Pool continuam da aplicação.
Não há interceptação universal, sandbox SQL ou revogação de handles já obtidos.

G3/G5 admitem **quatro TS2420 exatos/native1** pelo
[ADR0010](decisions/0010-mysql2-and-undefined-type-admission.md), não TSC PASS.
A [QA final014](qa/014-cli-final-validation.md) validou pack/instalação, runtime
PostgreSQL/Nest/CLI e exemplo pelo mesmo tgz:988/988 units e88/88 casos instalados.
Emissão condicionada mantém native2, strict/EOPT/skipLibCheck:false; não é suporte
geral, aprovação de publicação ou cobertura de todos os modos de falha.
Estado e comandos: [README](../README.md); limites: [segurança](security.md) e
[compatibilidade](compatibility.md). Nenhum resultado histórico foi reclassificado.

## Evolução015–017 — contexto integrado e recorte instalado validado

Estado atual: recorte I-CONTEXT instalado validado pela QA014, com17 cenários e9
HTTP em cada lane. A [QA externa r2](qa/017-external-postgres-validation-r2.md)
completou a cobertura instalada de segundo/último setter: quatro faults nativos/ACK,
callback0, rollback1/ACK1, descarte/replacement limpo,16/16 casos e18 oracles.
Os resultados são próprios, não extensão automática dos PASS011–013.
[ADR0009](decisions/0009-typed-rls-context.md) e
[desenho015](implementation/015-context-design.md) congelam os contratos; o
[relatório017](implementation/017-context-delivery.md) registra o fan-in instalado.
As seções históricas posteriores não substituem esse contrato nem são reescritas.
O [fechamento conjunto](qa/001-015-017-closure-review.md) conferiu a identidade das
fontes Q8/Q7 e do build/artefato014 e admitiu015–017 no recorte experimental.
Não é TSC strict PASS, suporte universal ou aprovação de release pública.

`defineRlsContext({dimensions,profiles})` configura nomes lógicos→GUC/tipo
`text|uuid|uuid[]`. Cada perfil tem allowed/required/empty; required não vazio,
required subset allowed. Arrays required exigem deny; optional tem allow/deny
explícito. Nenhum perfil sem requisitos/admin implícito. Definição bootstrap não
vem de request. Config/resolução próprias são capturadas por own data descriptors,
copiadas e frozen; getters/keys extras/arrays esparsas são inválidos. Referências
opacas pool/relations/principal/candidates não são clonadas ou congeladas.

```text
handler/job fixa perfil -> principal autenticado + candidatos opacos
 -> único authorizer -> {profile,values} canônico capturado
 -> lease pg único -> BEGIN -> preflight TODAS as GUCs
 -> setters LOCAL somente dos valores presentes -> callback tx.db
    (desde a 0.1.2: um SELECT para o preflight e outro para os setters)
 -> nesting serial/snapshot único -> COMMIT/ROLLBACK -> release/discard
```

`createContextDatabase({pool,relations,context,authorizer})` preserva generics de
relations/dimensões/perfis e resultado. Callback recebe metadata readonly
`{profile,values}` específica do perfil, sem tenant fictício no principal-only.
Authorizer retorna uma união discriminada, perfil idêntico ao solicitado e sem
merge com candidates; candidates/principal não entram na metadata/SQL/logs.
`createTenantDatabase` é adapter do mesmo engine, metadata singular `{tenantId}`;
não vira union com o contexto. Legado mantém text sem novo teto/GUC original e o
getter own de tenantId lido uma vez. Captura contextual rejeita getters sem chamar.

`TenancyModule.forContext/forContextAsync` exportam somente `CONTEXT_DATABASE`;
legados exportam somente `TENANT_DATABASE`. Registry único recusa duplicação e
mistura. Async usa imports/inject/useFactory (sem useClass/useExisting). DI não
reifica generics: anotar `ContextDatabase<typeof relations, typeof context.dimensions,
typeof context.profiles>`. Pool/end continuam consumer-owned; não há auth/tx HTTP
automáticas. Root é independente de Nest/ORM/driver; `/drizzle`, `/nest`, `/cli`
são entrypoints separados, sem API pública para setter/client/baseDB/bypass.

### Registro Nest e instrumentação de providers — story018

O [ADR0011](decisions/0011-private-nest-registration.md) substitui o claim injetado:
reserva eager DEFAULT retorna somente um marker primitivo; configuração e executor
ficam no mesmo factory, que retém a capacidade de binding em closure. A reserva
não depende das dependências async, evitando ocultar duplicados request-scoped.
Registry por container usa estado em closure e funções arrow, sem private brand
ou comparação da identidade de objetos atravessando DI. Pool e delegates não são
armazenados no registry; APIs públicas e generics permanecem.

Instrumentação suportada neste recorte: proxy de identidade nova que encaminha
leituras/métodos/hooks sem alterar semântica, envolvendo valores de factories
**após** resolução de Promises. Não envolve Pool/relations/authorizer opacos nem
depende de unwrap. `WeakSet` também compara identidade e não resolveria o defeito.
Overrides hostis, captura de capacidades, replay de factories e supressão de hooks
ficam fora da garantia; o container/instrumentador é confiável. Testes DI-only não
constituem prova SQL/RLS ou revalidação do tarball014. Evidência própria em018.

**Finding018 e correção019:** [Observe0.3.22/consumidor externo](qa/018-external-consumer-validation.md)
envolve métodos em novas funções, incompatíveis com data properties congeladas.
A [019](stories/019-observe-method-accessors.md) expõe funções estáveis em closure
por getters próprios sem setter, mantendo freeze. Accessors com getter definido
permitem esse wrapper no get trap. A [QA019](qa/019-observe-method-accessors.md)
validou bootstrap Observe real sem workaround, transaction HTTP A/B/A200 e RLS
no artefato novo; o sync local conferiu58 outputs idênticos. Os resultados018
anteriores permanecem históricos, não aprovação universal de instrumentadores.

### Budgets contextuais fixos, sem override

| Item | Budget |
| --- | --- |
| Dimensões / perfis | 16 / 32 |
| Nome lógico/perfil | `[a-z][a-z0-9_]{0,47}`, sem constructor/prototype |
| GUC | Dois componentes lowercase, até63 bytes UTF-8, sem duplicatas |
| text | 1–1024 bytes UTF-8, well-formed, sem NUL/whitespace nas bordas |
| UUID | Lowercase canônico, sem coerção ou nova restrição de versão |
| UUID[] | 0–128 UUIDs distintos; readonly, ordem mantida, sem dedupe/sort |
| Serializado / resolução | 8192 / 32768 bytes; resolução soma keys+valores presentes |
| InventoryV2 | 2MiB UTF-8, 64 schemas, 1024 tables, justification shared1024 bytes |
| Bindings / AST | 16/tabela, 16 folhas/cláusula, profundidade2 (raiz allOf+folhas) |

Budgets de engenharia conservadores, não SLO/benchmark. Parser allOf2–16 não
significa matcher universal: o contrato inicial reconhece somente folhas e allOf
ordenado2/3 em ambientes/capturas exatos elegíveis; demais shapes são unsupported.
V1/schema1 permanece; V2/schema2 usa protected/bindings/AST declarativo. CLI não
importa TS ou escolhe perfil de autorização. Helper privado de coerência compara
key/type e exige bindings required no perfil estático da aplicação (arrays deny);
isso verifica intenção, não membership/policy executada. Capturas novas e Debian
continuam dependentes de coleta real + QA, sem derivar expected do banco-alvo.

## Proveniência documental — Etapa2 e decisões subsequentes (histórico)

Data: 04/11/2026. Status: **Etapa 2 concluída documentalmente — proposta técnica revisada**.
Re-review independente da Etapa 2: **PASS_DOCUMENTARY_ONLY** (histórico). Compatibilidade de produto:
**G3 com waiver parcial; demais verificações PENDING**, sem executor integrado implementado. Índice e conclusão em
[etapa-2-report.md](planning/etapa-2-report.md).

**Atualização de implementação — story 002:** a fundação privada e o núcleo interno
independente foram implementados em `packages/tenancy/` e receberam QA PASS no
[gate delimitado](qa/gates/002-library-foundation.yml), com 67 testes aprovados.
Isso não implementa
o executor SQL/Nest nem resolve G3. O recorte e o ajuste de topologia estão no
[ADR 0002](decisions/0002-independent-core-bootstrap.md); estado executável atual
e comandos estão no [README](../README.md). As evidências da Etapa 2 abaixo
permanecem históricas, não são reclassificadas como testes da implementação.

**Política vigente — story 007 / [ADR 0004](decisions/0004-drizzle-rc5-target.md):**
o usuário escolheu **`drizzle-orm@1.0.0-rc.5` exato** para desenvolvimento e integração,
não somente spike. Continua prerelease; substitui pontualmente latest estável
Drizzle e a restrição de 006 a probe, não seus resultados ou escopo histórico.
NestJS segue latest estável (12.3.3 observado em 006), Node **26.13.0**,
`strict: true` e `skipLibCheck: false` intactos. Sem range/dist-tag flutuante ou
troca automática por outra RC/beta/estável: novas versões exigem decisão explícita
e validação; estáveis devem ser avaliadas, não presumidas suportadas.
**Atualização vigente — story 008 / [ADR 0005](decisions/0005-g3-known-types-waiver.md):**
“considero como aceitavel, remova o bloqueio” aceita somente as três tuplas exatas
path/posição/código/mensagem de [006](implementation/006-drizzle-rc5-validation.md)
no pin RC.5. **G3 — waiver parcial dos três TS2307; demais verificações PENDING e
obrigatórias.** Esse impedimento ao avanço integrado é removido; não é PASS ou
correção técnica. Novos diagnósticos/locais diferentes bloqueiam normalmente.
Futuro type gate separará diagnósticos aceitos e exit nativo não zero, nunca dirá
que tsc passou. Inferência/negativos, engines, build/exports, biblioteca integrada
e consumidor continuam por validar; **G4/G5 sem waiver**.
Instalação/ci e runtime/SQL gerado sem DB não aprovam compilação, G4/G5 ou suporte.
O core não recebe ORM/peers aqui; instalação e integração ficam para story própria.

Este documento registra a direção da arquitetura e as propostas apresentadas para
validação. Não descreve implementação existente, suporte comprovado ou aprovação
de segurança. O usuário autorizou concluir o planejamento sem novas pausas. Probes
upstream usam somente sandboxes e recursos novos descartáveis; não constituem
implementação da biblioteca nem autorização para alterar bancos ou publicar pacote.

### Decisão vigente011 — lifecycle pg-owned

**05/11/2026 — DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION.** Após a autorização humana
“implemente” a proposta pg-owned, o [ADR0008](decisions/0008-pg-owned-transactions.md)
e o [desenho011](implementation/011-pg-owned-transaction-design.md) substituem
**somente** a direção Drizzle-owned de lifecycle/API nas seções4/5/7 e D02/D09/D11:
BEGIN/COMMIT/ROLLBACK/savepoints passam a ser geridos por `pg` público, no mesmo
PoolClient usado por `drizzle({client,relations})` para queries. Callback passa a
`TenantTransaction<R>` próprio (`db` nativo tipado query-only, `transaction`,
`rollback`); não é NodePgTransaction nem wrapper/interceptação universal do ORM.
Migração `tx.select` → `tx.db.select`; nesting usa savepoints próprios seriais.

Autorização/core/ALS, metadata, GUC LOCAL parametrizado, opções root restritas,
observer/handoff, release-once/discard e ownership do Pool são preservados. Uma
única agregação após cleanup deve conservar primary e erros reais de rollback,
inclusive nested, sem catch ORM ocultando secundários. COMMIT falho é incerto.
Handles/builders retidos e SQL hostil continuam fora da promessa de revogação.

É **decisão para implementação futura**, não código aplicado, prova de AC3 ou QA.
PO valida goal/story antes do código; tipos009, Nest012, templates014 e testes
staged têm migração explícita no desenho. Os contratos/fluxos Drizzle-owned abaixo
e seus resultados permanecem **históricos**, não instruções conflitantes nem PASS
transferível ao novo lifecycle. AC3 não foi reduzido; G3 exact7/native1 continua
waiver parcial e G4/G5 sem waiver. Nenhum pin/helper/pipeline foi alterado.

## 1. Objetivo e baseline da Etapa 2

**Política posterior vigente — execução009:** [ADR0007](decisions/0007-g3-four-ts2420-waiver.md)
registra o aceite humano de quatro TS2420 adicionais; a allowlist passa a sete
tuplas exatas, sem mudar os resultados históricos ou aprovar G3 integral/G4/G5.
O [ADR0006](decisions/0006-waiver-aware-artifact-emission.md) define emissão isolada
condicionada à checagem integral, inputs/outputs frescos e exit nativo preservado.
Config base, `strict`, `skipLibCheck:false` e `exactOptionalPropertyTypes:true`
permanecem. O desenho anterior continua, com essa supersessão pontual de política.

Biblioteca reutilizável para aplicações NestJS, com integração Drizzle e isolamento
de dados por PostgreSQL RLS. Não é um backend de negócio nem uma API compatível com
Prisma. Ao iniciar a Etapa 2, o alvo local continha infraestrutura AIOX, website
independente e auditoria da referência; ainda não havia biblioteca ou manifesto raiz
para seus quality gates. O bootstrap posterior é registrado separadamente na story 002.

Fontes locais:

- [Baseline e inventário](research/01-baseline-and-inventory.md).
- [Arquitetura da referência](research/02-reference-architecture.md).
- [Matriz de capacidades](research/03-feature-parity-matrix.md).
- [Segurança e lacunas](research/04-security-and-gaps.md).
- [Melhorias propostas](research/05-recommended-improvements.md).

A referência auditada é `@nestarc/tenancy@0.16.3`, commit
`81f97585b706289709ed51a68e242cc78e1c02fe`. Sua matriz é insumo de avaliação,
não promessa de paridade integral nem autorização para portar todas as integrações.

## 2. Registro de decisões

| ID | Estado | Direção e justificativa | Alternativa |
| --- | --- | --- | --- |
| D01 | Decisão explícita do usuário; ADR 0004 | NestJS latest estável; Drizzle **1.0.0-rc.5 exato** como alvo de desenvolvimento/integração prerelease, sem suporte comprovado. Substitui somente a exigência anterior de latest estável Drizzle. | Não escolher outra RC/beta/estável ou range flutuante automaticamente; decisão explícita e validação antes de mudança. |
| D02 | Direção adotada para detalhamento após autorização de continuidade do usuário | Transação tenant-aware explícita, entregando `tx` Drizzle no callback; favorece escopo verificável e APIs públicas. | Facade contextual B fica para avaliação posterior, sem segundo mecanismo de proteção. |
| D03 | Proposta técnica para implementação futura | Separar integração NestJS, contexto e execução transacional nos limites lógicos da seção 4. | Um service único reduz arquivos, mas mistura lifecycle HTTP, confiança e conexão SQL. |
| D04 | Proposta técnica para implementação futura | Authorizer obrigatório por operação, aguardado antes da transação; API explícita com candidato e principal. | ALS previamente preenchido ou string/branded type não constituem prova de autorização. |
| D05 | Proposta técnica para implementação futura | Primeiro adapter `node-postgres`/`pg`; outros drivers apenas com prova e demanda. | Postgres.js tem falha de tipos adicional em P8; adapter universal amplia superfície sem benefício comprovado. |
| D06 | Proposta técnica para implementação futura | ESM único, TypeScript NodeNext e build com compilador; sem bundler inicialmente. | Dual build CJS/ESM aumenta testes e risco de múltiplas instâncias de contexto; Nest12 já é ESM. |
| D07 | Proposta técnica para implementação futura | `tenant_id` explícito nas escritas; RLS verifica, não há injeção de campos. | Default SQL é opção de schema do consumidor; reescrever inserts/bulk/upserts duplica o ORM. |
| D08 | Proposta técnica para implementação futura | `app.tenant_id` como default; override único e imutável no bootstrap, refletido no inventário/DDL/diagnósticos. | Copiar `app.current_tenant` da referência sem alinhar os artefatos cria inconsistência. |
| D09 | Implementado (Story048) — supersede a proposta original para `ContextDatabase` | `TenantDatabase` legado mantém a proposta original: reentrada sempre recusada (`TENANT_TRANSACTION_REENTRY`), nesting só pelo `tx.transaction` público, mesmo tenant. `ContextDatabase` evoluiu: `db.transaction()` aninhado dentro de uma transação já ativa da MESMA instância entra automaticamente na transação corrente via `AsyncLocalStorage` (join, não reentrada/erro) — `executor.ts:478-501`; e `tx.withContext(request, work)` (`contracts.ts:61`) abre um filho em outro **perfil**, reautorizado e checado contra não-escalonamento das dimensões já resolvidas pelo pai, via savepoint real na mesma conexão. Concorrência: filhos de uma mesma transação enfileiram FIFO (`TENANT_TRANSACTION_BUSY` só para quem tenta reentrar no próprio ramo, não para irmãos). | Reabrir transação em outro client pode consumir pool, perder atomicidade ou bloquear com pool max1; permitir isso exigiu prova real (Docker+Postgres) de que savepoint+reautorização+não-escalonamento preservam RLS antes de generalizar. |
| D10 | Proposta técnica para implementação futura | Um pacote com limites lógicos e subpaths explícitos; npm e testes nativos Node. | Monorepo framework, pacotes por componente e test runner adicional não têm necessidade comprovada. |
| D11 | Refinamento após revisão AR-01/02 | Executor recebe Pool dedicado + schema, adquire um PoolClient por unidade e cria Drizzle nele por factory pública controlada, sem cache de resultados. Finally externo libera ou descarta o client, inclusive se BEGIN falhar. | Delegar pool/lifecycle a DB arbitrário não demonstra cleanup nem configuração de cache segura. |
| D12 | Implementado (Story050) | `ContextDatabase.query()`/`ContextTransaction.query()` (`contracts.ts:76/100`, `transaction.ts`): SQL cru na conexão/transação do frame ativo do ramo chamador, para adapters sem `tx` explícito. Reaproveita o mecanismo FIFO/BUSY de `transaction()`/`withContext()` (reserva `frame.child`/`stack` sem savepoint); contrato `{ rows: TRow[]; rowCount: number \| null }` (auditoria dos 77 call sites consumidor NestJS externo + exigência explícita do usuário para `rowCount` real do driver); barreira pré-envio (`scanStatementBoundary`) rejeita comandos de controle de transação/sessão e múltiplas instruções, documentada como defesa necessária-não-suficiente (`docs/security.md`). Sem fallback ao pool; `CONTEXT_NOT_ACTIVE`/`TENANT_SCOPE_CLOSED` fail-closed. | `tx.db.execute` continua a via preferida quando já se tem `tx`; `query()` só existe porque adapters reais (consumidor NestJS externo) recebem só `pg.Pool`/`ContextDatabase` top-level, nunca `tx`, na cadeia de injeção. `TenantDatabase` legado não ganhou este método (sem `withContext`/ALS de join hoje). |

D02 não aprova assinaturas públicas, driver, lifetime, suporte a nesting ou todas as
demais decisões do documento. Interceptação transparente universal não integra a
direção proposta: sua cobertura não foi demonstrada por API pública.

## 3. Restrições e premissas

- Runtime obrigatório: Node.js **v26.13.0**, com execução explícita das validações.
- Consulta ao npm em `2026-11-04T15:09:05Z`: `@nestjs/common` e `@nestjs/core`
  `12.3.3`, `drizzle-orm` `0.45.4`, `drizzle-kit` `0.31.11`. Snapshot histórico,
  não suporte comprovado. Em 006, Nest 12.3.3 continuava latest estável;
  Drizzle latest=0.45.4 e rc=1.0.0-rc.5. O alvo atual é o pin RC, não o dist-tag.
- Histórico 0.45.4: as falhas estritas Drizzle de P8 foram isoladas; pg-only reproduziu
  **70 diagnósticos upstream** tanto no TS `7.0.2` quanto no `6.0.3`, inclusive no
  import público mínimo. O diagnóstico está concluído, mas não há solução
  aceitável demonstrada naquela baseline. Os 70 erros ficam como comparação, não
  gate primário atual. Na RC selecionada, 006 reproduziu três TS2307 nas declarações
  SingleStore: `driver.d.ts:8:47` (`mysql2`), `driver.d.ts:9:60` e
  `session.d.ts:9:79` (`mysql2/promise`), transitivos no grafo pg-only.
  O ADR 0005 aceita somente esses três diagnósticos exatos como waiver parcial de
  G3, sem apagar o FAIL/exit 1 de 006 ou aceitar os 70 erros da 0.45.4. Demais
  verificações estritas da biblioteca/consumidor permanecem PENDING e obrigatórias;
  zero locais não basta. Sem mysql2, patch/shim, supressão ou relaxamento autorizados.
- Desempenho e escala: sem volume, SLA ou limiar numérico definido; medir overhead
  em cenários equivalentes, sem prometer resultado favorável.
- Confiabilidade: priorizar comportamento fail closed, concorrência, rollback e
  reutilização de conexões; política de cancelamento ainda precisa ser especificada.
- Manutenção: núcleo pequeno e integrações opcionais; ownership e política de
  manutenção/release não foram definidos.
- Uma transação delimita uma unidade de trabalho de banco. Não presumir transação
  abrangendo toda request, streaming ou chamadas externas demoradas.

## 4. Componentes e responsabilidades — proposta para validação

Os nomes abaixo são descritivos, não contratos de classes, exports ou pacotes.
A divisão é lógica; não decide monorepo, workspaces ou múltiplos pacotes.

| Componente | Responsabilidade | Fora da responsabilidade |
| --- | --- | --- |
| Aplicação consumidora | Autenticar o principal, autorizar acesso ao tenant e fornecer uma resolução confiável. | Delegar autorização a header, JWT apenas decodificado ou presença no ALS. |
| Integração NestJS | Configurar DI e conectar o fluxo de entrada ao contexto, respeitando a ordem real de autenticação/autorização. | Abrir transações implicitamente para toda request ou assumir que um guard posterior autorizou efeitos anteriores. |
| Contexto de tenant | Transportar identidade com escopo assíncrono definido; distinguir ausência de contexto de acesso administrativo. | Escolher conexão SQL, conceder privilégios ou tratar propagação como autenticação. |
| Executor transacional Drizzle | Aguardar autorização, adquirir client exclusivo do pool dedicado, criar Drizzle por factory pública sem result cache, abrir transação, configurar tenant localmente e aguardar o callback tipado; sempre finalizar o lease externo. | Reescrever queries, duplicar o ORM, usar fallback para cliente base ou interceptar todos os builders. |
| PostgreSQL e operação do consumidor | Aplicar policies e grants, separar roles de runtime/migration/admin e verificar ownership/FORCE quando aplicável. | Proteger automaticamente cache, brokers, busca, TRUNCATE ou SQL hostil com poder de alterar identidade. |

Rastreabilidade: P1-H1/H3/H7/H10, P2-M1/M2 e P8-R4/R5, descritos no
[catálogo de melhorias](research/05-recommended-improvements.md).

### Fluxo pretendido

```text
Entrada HTTP ou execução explícita fora de HTTP
  -> aplicação autentica principal e fornece access explícito
  -> executor cria frame privado authorizing e aguarda authorizer obrigatório
  -> captura identidade canônica autorizada
  -> pool.connect() e drizzle({ client, relations }), sem result cache
  -> Drizzle abre transação no client emprestado
  -> preflight recusa setting não vazio
  -> set_config parametrizado e LOCAL, aguardado no mesmo tx
  -> callback recebe tx e metadata canônica; usa somente esse tx
  -> commit ou rollback
  -> finally externo libera client em sucesso ou descarta em erro
  -> fecha frame e restaura caller
```

Uma falha na autorização ou ausência de access válido deve impedir a execução do
callback. Falha ao configurar o contexto SQL deve abortar a transação antes dele.
Não há fallback para queries pelo cliente base.

O pool permanece infraestrutura de confiança do consumidor; não é exportado como
acesso tenant-scoped pelo módulo. O executor não recebe um DB arbitrário configurado
externamente: constrói Drizzle no PoolClient adquirido, com relações tipadas e sem
result cache. Isso não impede o consumidor de manter outra referência ao pool e
utilizá-la incorretamente; esse uso não recebe garantia do executor.

### Fronteiras de segurança

- Extrair ou validar o formato do tenant não demonstra autorização. O contrato que
  liga o principal autorizado ao contexto está definido na seção 5 e ainda precisa
  ser implementado e testado; não exige ALS previamente preenchido.
- Contexto ALS não redireciona builders criados em outro cliente nem revoga
  automaticamente tarefas descendentes após o retorno do caller.
- O callback deve aguardar suas operações. Não há garantia atual de revogação de
  um `tx`, builder ou prepared statement retido fora de seu escopo.
- A role runtime não pode ser superuser nem possuir `BYPASSRLS` ou privilégios
  recuperáveis equivalentes. Policies reais continuam sendo a barreira de dados.
- A aplicação e o código capazes de escolher/alterar o GUC são confiáveis. A solução
  não é uma sandbox contra SQL arbitrário hostil ou comprometimento da aplicação.
- Rota pública e ausência de tenant não concedem acesso administrativo cross-tenant.

## 5. Contrato de identidade e API pública proposta

### Autorização antes de adquirir conexão

A API principal recebe explicitamente um candidato de tenant e um principal. O
principal tem tipo opaco `unknown` no contrato base; cada aplicação valida seu
formato, origem autenticada e membership no authorizer configurado por DI.

```typescript
interface TenantAccessRequest {
  readonly tenantId: string; // candidato, não autoridade
  readonly principal: unknown; // a aplicação comprova autenticidade
}

interface TenantResolution {
  readonly tenantId: string; // identidade canônica autorizada pela aplicação
}

interface TenantAuthorizer {
  authorize(access: TenantAccessRequest): Promise<TenantResolution | null>;
}
```

Este trecho especifica intenção, não código distribuído. Sem authorizer,
configuração inválida falha no bootstrap; sem access válido, negação, throw/reject
ou resolução inválida, a operação falha antes do callback e de adquirir conexão.
Não existe authorizer permissivo padrão, decoder JWT autenticador ou tipo branded
tratado como credencial. O authorizer é parte confiável da aplicação, não sandbox.

O ID canônico é validado novamente: string não vazia, sem NUL e sem whitespace
externo; não fazer trim, coerção, lowercase ou fallback silencioso. Regras do
domínio (UUID, slug etc.) pertencem à validação configurada pelo consumidor e ao
tipo de coluna. Uma aplicação pode resolver candidato textual para UUID; a policy
deve ler o mesmo valor canônico autorizado, não o input original.

`tenantIdType: 'text' | 'uuid'` é configuração explícita de instalação, sem inferir
tipo de uma string recebida. TEXT mantém igualdade compatível com a coluna;
`citext`, domains e collations não determinísticas não recebem suporte pelo
template base. UUID exige representação canônica lowercase com hífens antes de
abrir a transação, sem impor versão UUID como política de autorização. Inputs
equivalentes representam o mesmo UUID, não dois tenants; testes de isolamento
precisam de A/B realmente distintos.

### Operação transacional

Contrato RC proposto: `TenantDatabase<TRelations extends AnyRelations>` com
`.transaction(access, work, options?)`
retorna `Promise<TResult>`, com resultado inferido do callback. O callback recebe
o `NodePgTransaction<TRelations>` público correspondente às relações concretas e, como segundo
argumento, metadata própria read-only `{ tenantId: string }` com o tenant canônico.
Isso permite writes explícitos sem reutilizar o candidato não canônico. Não há
facade de query nem `any` substituindo a inferência. A assinatura candidata e seus testes
positivos/negativos RC constam em [006, §3](implementation/006-drizzle-rc5-validation.md),
snapshots `adapted-v2/candidate.d.ts`, `adapted-v2/consumer.ts` e consumidores no
[índice das fixtures preservadas](implementation/006-evidence-index.md#fixtures).
O JSON integral é um bruto local não versionado; o índice registra hash e proveniência.
`NodePgDatabase<TRelations>`/`NodePgTransaction<TRelations>` recebem agora relações,
não os parâmetros antigos de schema. A candidata antiga
`TenantDatabase<TSchema>` e os generics/exemplos do
[relatório de stack](planning/stack-validation.md) são **históricos 0.45.4**,
não instruções para RC. As propostas adaptadas têm zero diagnósticos locais,
mas exit 1 integral pelos três TS2307 upstream; não são assinaturas aprovadas.

Direção RQB v2: declarar relações via `defineRelations(schema, ...)`, fornecer
`relations` à factory pública `drizzle({ client, relations })` e anotar o consumer
com `TenantDatabase<typeof relations>`. Em compile-only, 006 usa
`drizzle.mock({ relations })`. A forma anterior `drizzle(client, { schema })` é
**histórica 0.45.4**, não a chamada RC. Fonte pública usada por 006:
[migração RQB v1→v2](https://orm.drizzle.team/docs/relations-v1-v2) e
[relações v2](https://orm.drizzle.team/docs/relations-v2); bytes e fontes do tag
RC.5 preservados no JSON, sem nova aquisição nesta story. Não duplicar o ORM ou
apagar inferência para acomodar a mudança.

Exemplo de uso pretendido, não prova de implementação:

```typescript
const rows = await tenantDb.transaction(
  { tenantId: requestedTenant, principal: authenticatedPrincipal },
  async tx => tx.select().from(documents),
);

// Em writes: allowedData não contém tenantId vindo do cliente.
await tenantDb.transaction(access, async (tx, tenant) => {
  return tx.insert(documents).values({ ...allowedData, tenantId: tenant.tenantId });
});
```

O authorizer é aguardado uma vez por chamada externa. Um frame privado sem
identidade autorizada existe desde `authorizing`, para detectar reentrada também
durante a resolução. Somente após autorização ele recebe a identidade canônica
copiada e imutável; não armazena tokens ou principal completo. Input/retorno do
consumidor não são congelados nem relidos após a captura para escolher o GUC.
O contexto não possui getter/export público no núcleo inicial: a metadata do
callback é a interface read-only disponível ao consumidor. Não há `run(string)`,
setter, bypass ou cliente base exposto como tenant-aware.

A unidade de execução segue: validação de reentrada/input → frame de autorização →
autorização → captura de identidade → lease exclusivo → Drizzle no client →
transação Drizzle → preflight de sessão →
setter LOCAL aguardado → callback → commit/rollback
Drizzle → liberação/descarte do client → fechamento/restauração do contexto.
Configurações de transação são o
subconjunto público PostgreSQL da versão escolhida; não há chave/tenant override
por chamada, retry automático ou fallback fora da transação.

### Lifecycle e erros

| Evento | Contrato pretendido |
| --- | --- |
| Reentrada de `tenantDb.transaction` (`TenantDatabase` legado), mesmo tenant ou A→B | Recusar antes de nova autorização/conexão, inclusive quando o authorizer chama a própria API. Services colaboram recebendo o mesmo `tx`; membership não consulta circularmente essa API. |
| Reentrada de `contextDb.transaction` (`ContextDatabase`) dentro de uma transação já ativa da MESMA instância | **Story048:** não recusa — entra automaticamente na transação corrente via `AsyncLocalStorage` (join), mantendo perfil/metadata do pai. Reentrada só é recusada (`TENANT_TRANSACTION_REENTRY`) se o controle não expõe `withContext` (engine legado sem `enterContext`). |
| `tx.withContext(request, work)` (só `ContextDatabase`) | Abre um filho em outro perfil via savepoint real na mesma conexão: reautoriza, nega escalonamento além das dimensões já resolvidas pelo pai (`CONTEXT_ESCALATION_DENIED`), restaura o `set_config` do perfil pai só no caminho de sucesso (RELEASE não desfaz `set_config`; ROLLBACK TO desfaz sozinho). Um filho concorrente da mesma transação enfileira FIFO; reentrar no próprio ramo (filho chamando o pai) é `TENANT_TRANSACTION_BUSY` imediato, nunca enfileira (evita deadlock). |
| Preflight de sessão | Antes do setter, ler `NULLIF(pg_catalog.current_setting(settingKey, true), '')` na mesma tx, com todas as chaves configuradas em um único `SELECT` (desde a 0.1.2). Qualquer valor não vazio recusa callback, mesmo se igual ao tenant atual. Não fazer RESET ou prometer saneamento do pool. |
| Savepoint por `tx.transaction` | Permitir composição nativa no mesmo tenant/perfil. Setter externo ocorre antes dos savepoints; não redefinir tenant no nested (troca de perfil é só via `withContext`). |
| Callback lança/rejeita | Capturar erro primário dentro do callback e pedir rollback pela Promise nativa. Se rollback também falhar, reportar ambos em `AggregateError` próprio, sem ocultar o primário. Não converter erro em sucesso. |
| Setter falha | Callback nunca executa; rollback/erro propagam. |
| BEGIN/commit/rollback/conexão falham | Finally externo descarta o client por `release(true)` em qualquer falha da unidade, mesmo erro de aplicação conservadoramente. Propagar falha, sem sucesso falso/retry; não inferir estado interno não exposto. |
| Liberação externa falha | Preservar também falha de cleanup; se COMMIT já foi confirmado, erro de cleanup não significa rollback. Não repetir escrita automaticamente. |
| Scope retorna/falha | Marcar fechado e restaurar caller; novas chamadas pelo executor no descendente fechado falham. Handles nativos retidos não são revogados por isso. |
| Timeout | Não impor valor arbitrário por padrão. `statement_timeout` é mecanismo DB separado de timeout de aquisição. |
| Request/worker é cancelado | Sem garantia de cancelamento SQL. Handler deve aguardar a unidade; `AbortSignal` e cancelamento driver/HTTP são extensões condicionadas a teste próprio. |

Erros gerados pela biblioteca têm códigos estáveis implementados em
`src/errors.ts`: `TENANT_CONFIG_INVALID`, `TENANT_ACCESS_REQUIRED`,
`TENANT_ACCESS_DENIED`, `TENANT_RESOLUTION_INVALID`, `TENANT_SCOPE_CLOSED`,
`TENANT_TRANSACTION_REENTRY`, `TENANT_SESSION_CONTEXT_PRESENT`,
`TENANT_TRANSACTION_ROLLBACK`, `TENANT_TRANSACTION_BUSY`,
`TENANT_TRANSACTION_INCOMPLETE`, `TENANT_TRANSACTION_LIMIT` e
`TENANT_TRANSACTION_COMMAND_UNCONFIRMED` (motor de transação/concorrência);
mais os `CONTEXT_*` do `ContextDatabase` (Story048 em diante):
`CONTEXT_CONFIG_INVALID`, `CONTEXT_ACCESS_REQUIRED`, `CONTEXT_ACCESS_DENIED`,
`CONTEXT_AUTHORIZATION_FAILED`, `CONTEXT_RESOLUTION_INVALID`,
`CONTEXT_REQUIRED_MISSING`, `CONTEXT_EMPTY_DENIED`, `CONTEXT_SCOPE_MISMATCH`
e `CONTEXT_ESCALATION_DENIED` (negado quando um `withContext` tenta
escalonar além das dimensões já resolvidas pelo pai). Não incluem tokens, principal, tenant privado,
SQL/params ou URL. Falhas externas de authorizer, aplicação e Drizzle não são
automaticamente mensagens seguras para clientes: a biblioteca não as registra
nem serializa por padrão; o consumer precisa de error boundary que mantenha
detalhes internos fora de responses e logs públicos.

## 6. Integração NestJS e separação operacional

- `TenancyModule.forRoot` e `forRootAsync` registram configuração, authorizer,
  contexto por instância e executor. Seletores async concorrentes ou ausentes são
  erro; não copiar precedência ambígua da referência. O caminho inicial obrigatório
  é factory/inject; variantes useClass/useExisting seguem a disposição da matriz.
- O consumer fornece **Pool dedicado + relações tipadas** (`defineRelations` sobre
  o schema), não DB arbitrário, tx externo
  nem factory custom com cache. O executor adquire via `pool.connect()`, constrói
  `drizzle({ client, relations })` publicamente e controla o lease; o consumer controla
  `pool.end()` no shutdown. A biblioteca não fecha pool que não criou. Pool/client
  não são exportados pelo token tenant-aware.
- Um registro/executor compartilhado por aplicação no escopo inicial. Todos os
  providers consumidores do módulo usam essa mesma instância/contexto. Registros
  duplicados detectáveis no boundary público suportado falham; não há promessa de
  descobrir/coordenar cópias físicas independentes do pacote. Elas ficam fora do
  suporte até lane própria. Múltiplos bancos/namespaces não são inferidos nem
  unificados por `Symbol.for`; storage não é singleton global. Dois application
  contexts independentes não compartilham estado. Authorizer singleton com principal
  explícito é o perfil inicial; request-scoped depende de contrato/lane futura.
- Nest DI não reifica generics TypeScript. O consumer usa token explícito e
  anotação proposta `TenantDatabase<typeof relations>`; a factory tipada preserva inferência.
  Tipo incorreto declarado manualmente não é verificação runtime de schema.
- Fluxo HTTP inicial: AuthGuard da aplicação → controller/service → chamada
  explícita da API com principal autenticado e tenant candidato. Header/path/Host
  são alegações. O módulo não instala middleware autenticador nem transação global
  por request. Rota pública continua incapaz de consultar dados scoped sem autorização.
- Fora de HTTP, a mesma API exige principal/capacidade de aplicação e authorizer.
  Isso não anuncia suporte integrado a Kafka, Bull, gRPC, GraphQL ou WebSocket.
  Cada transporte terá resolução e testes de confiança próprios antes de suporte.

```text
Consumer Nest: auth/membership, schema/migrations e pools segregados
       |
       +--> Nest DI --> executor --> Drizzle node-postgres --> PostgreSQL RLS
                           |
                           +--> contexto por instância (somente identidade)

CLI / testing, quando anunciados, são entrypoints separados; runtime não depende deles.
Cache, brokers, busca e telemetria não são dependências do núcleo.
```

## 7. PostgreSQL, chave, escritas e migrations

Default proposto: `app.tenant_id`. Override é único no bootstrap, não por operação,
validado em gramática ASCII conservadora lowercase de dois componentes separados
por ponto (`[a-z_][a-z0-9_]*` em cada componente), sem normalização silenciosa.
O namespace deve pertencer à aplicação, não a settings de extensões em uso.
Runtime usa chave e valor como
parâmetros de `set_config`; configuração é congelada e compartilhada com inventário,
geração e diagnóstico. Alterar só a chave do runtime não altera policies existentes.

O perfil inicial documenta policies equivalentes a
`tenant_id = NULLIF(current_setting('app.tenant_id', true), '')` para TEXT, e cast
explícito para UUID quando a coluna é UUID. UUID inválido deve falhar, não causar
fallback sem filtro. O [probe PostgreSQL](planning/postgres-feasibility.md) exercitou
TEXT; UUID e schema customizado são aceites futuros, não garantias executadas.

Tenant-scoped tables usam `USING` e `WITH CHECK` apropriados ao comando. Novas
linhas exigem tenant explícito nos inserts: a biblioteca não injeta nem sobrescreve
campos em insert/update/upsert/bulk. Campo ausente é erro de tipo/NOT NULL conforme
schema; valor cruzado é recusado pela policy. Defaults SQL são escolha explícita
do consumidor, fora da promessa de auto-injeção.

Constraints tenant-scoped (p.ex., FK/unique compostas) são responsabilidade do
modelo do consumidor. RLS não torna uma FK simples cross-tenant segura nem impede
side-channels de unicidade; não impor schema universal de negócio.

Roles de migration/admin são segregadas. Runtime sem superuser/BYPASSRLS, ownership,
membership ou SET ROLE que recupere esses privilégios. FORCE RLS quando pertinente
não retira de um owner o poder de alterar DDL. Views/security-definer, TRUNCATE,
policies permissivas extras e grants exigem análise própria.

Pool dedicado ao executor, sem `SET SESSION` de identidade, session GUC preexistente
ou consultas tenant-scoped pelo cliente base. LOCAL preserva um setting persistente
anterior; não o remove. O preflight conservador recusa contexto já presente antes
do setup, com round-trip adicional a medir; não autentica nem impede poluição
posterior pelo callback. O executor pode limitar sua superfície, mas não impede
código confiável com acesso SQL de adulterar o GUC ou obter outro client.

**Cache de resultados não integra a lane inicial.** O executor constrói Drizzle
sem opção `cache` e o callback não deve habilitar result cache/query cache nem
consultar caches externos como se protegidos pelo RLS. SELECT idêntico/params pode
servir a A/B porque o tenant reside no GUC; um cache fora do DB pode evitar a policy.
Cache tenant-aware exige fronteira/invalidadores e lane próprios. Logger SQL também
não é habilitado automaticamente. Cache de plano/prepared no servidor é mecanismo
distinto de cache de resultados.

### Ownership e cleanup do client

A revisão AR-01 **histórica 0.45.4** identificou no adapter upstream inspecionado BEGIN fora do bloco
de finally e rollback capaz de substituir o erro primário. Por isso o executor
não delega a posse do client a `db.transaction` sobre Pool: adquire o client por API
`pg` pública e passa esse client à factory pública Drizzle. Nenhum acesso a session,
campos privados ou monkey-patch é necessário. A fonte RC preservada por 006 já
contém tratamento próprio de BEGIN/rollback; não atribuir automaticamente a ela o
defeito antigo. Esse snapshot tampouco prova o lifecycle do executor futuro:
revalidar erros/cleanup na RC, sem enfraquecer os contratos acima.
O finally do lease envolve inclusive
a chamada que emite BEGIN; o pool inteiro continua pertencendo ao consumidor.

Sucesso com commit confirmado → `client.release()` uma vez. Qualquer falha após
aquisição → `client.release(true)` uma vez, política conservadora que sacrifica
reuso mesmo em erro de negócio para não reutilizar client suspeito. Capturar erro
de setup/work dentro do callback permite preservá-lo se o rollback nativo falhar;
agregar primário e transacional/cleanup distintos, em vez de prometer que upstream
sempre devolve o original. Erros agregados são privados e não seguros para serializar.

Falha antes de adquirir client não chama release. Falha ao construir Drizzle ainda
passa pelo finally externo. Perda de resposta de COMMIT é indeterminada: descarte
do client não desfaz commit já ocorrido. Testes de controle de BEGIN/callback+
ROLLBACK/COMMIT/release e PostgreSQL real são bloqueantes antes de anunciar essas
garantias. Este desenho não é execução comprovada do futuro executor.

A autorização pode perder validade enquanto aguarda pool ou durante a transação.
Não há cache/retry de autorização nem promessa de observar revogação instantânea.
Revalidação/validade de membership é política do consumidor; garantia mais forte
exige contrato e evidência adicionais. Erro de commit com resposta perdida pode
significar resultado indeterminado, não prova de rollback; não repetir escrita
automaticamente.

Migrations pertencem ao consumidor: fluxo Drizzle/SQL revisável, aplicado pela role
de migration. Importar `pgPolicy` ou ativar RLS em metadados TS não comprova DDL
aplicado. Não gerar parser regex de schemas TypeScript nem executar migration no
bootstrap do módulo. Kit fica em desenvolvimento/tooling, nunca requisito runtime.

## 8. Distribuição e organização propostas

Um único pacote de tenancy em `packages/tenancy/`, com módulos lógicos internos e
subpaths explícitos para `/testing` e tooling quando anunciados; helpers públicos
não são obrigatórios no primeiro artefato. Não criar vários pacotes ou framework
de workspace antes de haver necessidade. O site Docusaurus que existia em
`website/` foi removido em 24/12/2026: era só um esqueleto, sem deploy.

```text
packages/tenancy/       # fundação privada criada na 002; integrações abaixo propostas
  src/context/         # sem imports Nest/Drizzle
  src/drizzle/         # executor node-postgres e tipos públicos
  src/nest/            # providers/configuração
  src/testing/         # helpers, não importados pelo runtime
  src/cli/             # geração/diagnóstico, sem import do barrel runtime
  tests/               # unit, integração, types e consumer fixtures
docs/planning/         # plano e evidência, não distribuídos no tarball
```

Build proposto: ESM único, `type: module`, `module/moduleResolution: NodeNext`,
declarations e imports relativos com extensão `.js`; `strict: true` e
`skipLibCheck: false`. Sem alias que só resolve no monorepo. Compilador TypeScript
é suficiente inicialmente; não há bundler ou transpile-only substituindo tipos.

Na integração futura, NestJS/pg serão peers nos ranges delimitados e efetivamente
validados; Drizzle deve manter o pin **1.0.0-rc.5 exato**, sem range que vire seletor
flutuante. DevDependencies fixarão versões exatas das lanes. **Hoje não há esses
peers no core**, nem instalação autorizada nesta story documental. Ranges `>=` sem teto
não prometem suporte a futuros majors. Integrações opcionais não vazam imports
em declarations do entrypoint base. CJS e Nest antigos não são suporte herdado da
referência; só entram mediante demanda e consumer lane própria.

Atualização aprovada tecnicamente no ADR 0002: usar workspace npm nativo explícito
`["packages/tenancy"]`, manifests privados e um lock raiz para instalar/verificar
essa fundação com um `npm ci`. Essa decisão
substitui a sugestão anterior de comandos `npm --prefix`/instalações separadas;
não introduz framework monorepo ou integração ORM para aparentar completude.

npm é a opção mínima coerente com as ferramentas já presentes; Node26 `node:test`
é o test runner inicial proposto. Lint precisa de ferramenta TS real validada no
bootstrap, não script vazio; escolha concreta deve aceitar a versão TS selecionada.
Root privado encaminha quality gates ao workspace nomeado, sem `--if-present`.
O lock raiz vazio original foi preservado com hash/snapshot antes de ser reconciliado
pelo npm no bootstrap; não foi apagado nem atribuído a instalação conhecida.

Nome/escopo npm, licença da nova biblioteca e mantenedores são metadados humanos
de release, não inferidos do nome da pasta ou licença da referência. Não bloqueiam
o desenho; bloqueiam publicação sem decisão explícita. Se código MIT da referência
for reutilizado, preservar seus avisos e proveniência.

## 9. Verificação, escopo e execução futura

- [Estratégia de verificação](planning/verification-strategy.md): casos mínimos,
  harness seguro, gates e consumer empacotado.
- [Stack e tipos](planning/stack-validation.md): instalações e compilação
  efetivamente executadas; bloqueios upstream não são contornados silenciosamente.
- [Prova PostgreSQL](planning/postgres-feasibility.md): 22 casos upstream, incluindo
  três limites confirmados; não é teste da biblioteca.
- [Revisão independente de segurança](planning/security-review.md).
- [Escopo e sequência](planning/scope-and-sequencing.md): matriz completa e DAG.
- [Contrato CLI](planning/cli-contract.md): inventário e diagnóstico mínimo,
  status/saídas propostos e geração/check como expansão condicionada.
- [Incorporação de revisões](planning/decision-review.md) e
  [compatibilidade](compatibility.md): decisões técnicas versus aceites de produto.

A facade B é adiada, não um segundo modelo de segurança. CLI, transportes e
observabilidade são classificados explicitamente no plano; a disposição não
transforma capacidade futura em paridade atual.

## 10. Fontes e validação desta edição

Documentação oficial consultada nesta sessão, em 04/11/2026:

- [Drizzle transactions](https://orm.drizzle.team/docs/transactions): callback `tx`,
  transações aninhadas e configurações por dialect; validar a versão concreta antes
  de transformar exemplos vivos em contrato do produto.
- [Drizzle RLS](https://orm.drizzle.team/docs/rls): schema, policies e roles; a página
  viva não comprova que cada API existe na versão estável selecionada.
- [node-postgres transactions](https://node-postgres.com/features/transactions):
  todos os statements da transação precisam usar a mesma instância de client.
- [Nest request lifecycle — fonte oficial](https://raw.githubusercontent.com/nestjs/docs.nestjs.com/master/content/faq/request-lifecycle.md):
  middleware antecede guards; a fonte viva não substitui teste da versão escolhida.
- npm `latest`: [Nest common](https://registry.npmjs.org/@nestjs%2Fcommon/latest),
  [Nest core](https://registry.npmjs.org/@nestjs%2Fcore/latest),
  [Drizzle ORM](https://registry.npmjs.org/drizzle-orm/latest) e
  [Drizzle Kit](https://registry.npmjs.org/drizzle-kit/latest).

Nesta etapa foram criados documentos e instrumentação de pesquisa. O probe
PostgreSQL executou somente APIs upstream em cluster novo descartável; o relatório
descreve a falha preparatória e o resultado final. Nenhum código da biblioteca,
artefato consumidor do produto, benchmark ou quality gate de implementação é
apresentado como executado. A conclusão documental e a revisão independente são
registradas no relatório final da Etapa 2, sem simular aprovação humana de release.
