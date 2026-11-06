---
story_id: "015"
depends_on: ["011", "012"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["typed-context-contract", "postgres-context-isolation", "nest-http-regression"]
preparation_readiness: "GO_PO_VALIDATED_AUTHORING"
delivery_readiness: "QA_ACCEPTED_EXPERIMENTAL_LOCAL_CANDIDATE_WITH_NOTES"
---

# 015 — Runtime de contexto tipado, Nest e adaptação do tenant legado

## Status

Done

**Review → Done — 06/11/2026:** coordenador concluiu o recorte local experimental
com as ressalvas abaixo, após aceite independente e reconciliação documental.
Não é aprovação de publicação ou suporte geral.

**InProgress → Review — 06/11/2026:** [QA conjunta independente](../qa/001-015-017-closure-review.md)
aceitou AC1–8 no candidato local experimental, com ressalvas. Conferiu16 fontes
runtime/Nest iguais ao Q8 e29 fontes/58 outputs do build014; mesmo tgz08d0 nos88
casos instalados e16 casos externos r2/18 oracles/quatro faults second-last.
Docs/handoff e File List reconciliados; nenhum gate integrado ou PG foi repetido.

**Supersessão pontual vigente:** ADR0010 autoriza mysql2dev3.24.6 e somente quatro
TS2420 exatos/native1 (emissão native2), mantendo strict/EOPT/skipLibCheck:false
e negativos. As cláusulas antigas de sete diagnósticos/sem mysql2/G5 sem waiver
abaixo são históricas. Não é TSC/G3/G5 strict PASS; G4, isolamento e cleanup sem
waiver. Membership/auth e Pool são da aplicação; sem SQL sandbox, garantia de
COMMIT reversível, cancelamento SQL por HTTP ou suporte universal/publicação.

### Histórico de preparação e validação parcial

**Ready → InProgress pelo coordenador (05/11/2026):** desenho ADR0009/015
congelado e GO do PO conferidos. Autorizada implementação R e autoria T em paths
disjuntos na worktree; observações reais, gates e QA continuam pendentes. Não é
aceite dos ACs nem suporte anunciado.

**Marco Q8 recebido (05/11/2026):** `PASS_SCOPED_RUNTIME015`, com **698/698 tests**,
lint exit0/zero warnings e typecheck nativo1/exatas7 aceitas/zero locais
(**não TSC/G3 PASS**). Build condicionado exit0; SQL CONTEXT015 exit0 com quatro
fixtures/14 markers exatos; HTTP legado/contextual exit0. Os quatro findings Q6
foram `CLOSED_SCOPED`, sem novos findings bloqueadores no recorte executado.
Evidência: [`015-context-suite-fixes-review.md`](../qa/015-context-suite-fixes-review.md)
e [receipt JSON](../qa/evidence/015-context-suite-fixes-review.json), SHA-256
`befac4a6b0a5ec30f4c529bf1656130632e3a2de743c8558a5d44cf5f6d7926d`.

O snapshot Q8 mantém doctor D1/T2 congelado; D2/T3 foi validado separadamente no
Q7 e ainda precisa integrar o freeze final017. Q8 não conclui todos os ACs,
G4 integral, obrigações nativas011 ou G5 instalado. Cleanup SQL tem verificação
externa por IDs; HTTP usa asserts do helper sem exportar IDs individuais. Receipts
revogados e outputs removidos; snapshot/logs retidos como evidência histórica.
Status permanece **InProgress** até reconciliação final, sem rerun por documentação.

Preparação local de **05/11/2026**, após autorização humana para criar a worktree
e implementar o [plano de contexto](../planning/rls-context-implementation-plan.md).
IDs015–017 são novos nesta worktree; não pertencem ao backlog histórico Uxx.
**PO — Draft → Ready em 05/11/2026:** Draft conferido em disco; plano, ADR0009 e
desenho015 completo reconciliados. **GO para autoria** nos owners/paths congelados
abaixo: objetivo, AC1–8, dependências, limites e migração estão alinhados. Esta
admissão sucede o FINAL Architect `ses_e528b4f28ffeeKTchvF8BQYZK7`; é retomada por
desenho novo, não retrabalho. Não é InProgress, AC implementado ou QA PASS. Despacho
e transições seguintes pertencem ao coordenador, sem iniciar código nesta chamada.

## Story / Executor Assignment

Como aplicação consumidora, quero transportar dimensões autorizadas e tipadas em
uma única transação PostgreSQL, para usar organização, identidade sem tenant e
conjuntos de contas sem duplicar o engine de isolamento ou perder inferência.
Executor futuro: `@dev`; desenho por Architect e aceite por QA independente.

## Fontes, baseline e dependências

- Fonte de requisitos: [plano, §§1–3, 5–7](../planning/rls-context-implementation-plan.md).
  Cobre **U1/U2/U5**: escalar/Nest F1 e `uuid[]` F3. U0 é pré-requisito de desenho,
  não uma implementação presumida. A autorização atual sucede a restrição de
  autoria documental do plano, sem dispensar seus contratos e provas.
- [ADR0008](../decisions/0008-pg-owned-transactions.md) preserva lifecycle pg-owned;
  [arquitetura vigente](../architecture.md#estado-vigente-da-implementação--05112026),
  `src/contracts.ts`, `src/context/tenant-scope.ts`, `src/drizzle/contracts.ts` e
  `src/nest/contracts.ts` ainda têm contrato singular de tenant. Paths `src/` e
  `tests/` nesta referência são de `packages/tenancy/`.
- 011/012/013 estão Done no snapshot; 014 está InProgress em outra árvore/sessão.
  Trabalho **somente** em `/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`.
  Não ler/escrever a origem para sincronizar entregas em andamento.
- Proveniência recebida: HEAD `e60e6e5`, somente README tracked; snapshot copiado de
  2076 arquivos, manifest SHA-256
  `739e1234cd1eb716db267a749f5a5d34ddc669ba130c46dc66dc474302a19dae`, sem mutação
  durante captura. Não tratar arquivos untracked do snapshot como descartáveis.
- **U0 congelado e validado para autoria:** [ADR0009](../decisions/0009-typed-rls-context.md)
  e [desenho015 integral](../implementation/015-context-design.md), §§2–4/7–9, fecham
  API/generics, codec, erros, budgets, migração e ownership. A spec executável é
  esse desenho; não presumir conteúdo do path original ausente. Branch atual
  `feat/typed-rls-context`; detached no desenho é observação histórica do snapshot.
- `defineRlsContext`/`createContextDatabase` e `ContextDatabase<R,D,P>` preservam
  literais e inferência; metadata contextual `{profile,values}`, legada `{tenantId}`.
  `TenantTransaction<R,TMetadata>`/manager generalizados usam o mesmo engine.
  Configuração legada e nova são mutuamente exclusivas, sem fallback contextual.
- 016 consome os contratos congelados desta story; 017 comprova a entrega instalada.
  Não depende de aguardar a conclusão014 em outro repositório.

## Milestones e rastreabilidade

| Milestone | Unidade / requisitos | Saída esperada |
| --- | --- | --- |
| M1 — F1 | U1/U2; R1/R2/R3/R4/R9 | Dimensões `text`/`uuid`, principal-only, Nest e legado |
| M2 — F3 | U5; R1/R2/R3/R5/R9 | `uuid[]`, vazio explícito e contexto composto |
| Freeze combinado | R8 e regressão R1–R5/R9 | QA sobre M1+M2 congelados, não duas releases prometidas |

R6/R7 são entregues na016; distribuição e documentação de R1–R9 na017. M1 não pode
ser omitido ou depender de tenant artificial. A autorização do plano abrange os
dois milestones; agrupá-los não inventa cronograma, F2 ou release F1 separada.

## Acceptance Criteria

- [x] **AC1 — Bootstrap fechado e tipado (R1/R2/R3/R9; M1+M2).** Dimensões lógicas,
  GUCs, tipos e perfis são definidos no bootstrap e capturados em snapshot próprio.
  Duplicatas, GUC inválido, referências desconhecidas e perfis ambíguos falham antes
  de uso. Tipos ficam restritos a `text`/`uuid` em M1 e `uuid[]` em M2. Budgets
  contextuais fixos do desenho§3: 16 dimensões/32 perfis, nomes lógicos/perfis pela
  gramática fechada até48 caracteres, GUC até63 bytes, text1–1024 bytes, UUID[]0–128
  UUIDs distintos em ordem, valor serializado8192/resolução32768 bytes. Testar teto/
  teto+1; teto composto inalcançável exige helper+precedência pública. São budgets,
  não SLO medido; nenhum override é aceito e ignorado. allowed/required não vazios,
  required subset allowed, dimensões usadas e empty exato para arrays permitidas,
  requerida deny/opcional allow ou deny explícito. Mutation da
  configuração e de arrays depois da captura não altera execução; não congelar
  objetos do consumidor nem substituir inferência por `any`.
- [x] **AC2 — Autoridade única e perfil autorizado (R1/R3/R4/R5; M1+M2).** O
  authorizer recebe principal autenticado e alegações explícitas e é a única fonte
  de valores efetivos. A resolução canônica não é mesclada com o request original.
  Perfil é vinculado pela aplicação; se selecionável na API, também é autorizado,
  sem downgrade por header/payload ou inferência pela presença de campos. Principal
  ausente, negação, rejeição, resolução inválida, campos desconhecidos/fora do perfil
  e spoofing impedem acquire/callback. Organização+contas exige membership resolvida
  **naquela organização/operação** pela aplicação, não produto cartesiano de grants;
  incluir contraprova cross-org sem fingir que a biblioteca autentica membership.
- [x] **AC3 — Snapshot e validação antes do banco (R1/R3/R5; M1+M2).** Capturar own
  data descriptors/campos exatos sem invocar getters contextuais; rejeitar accessors,
  símbolos/prototypes inesperados, extras mesmo undefined e arrays esparsas/com
  extras. Copiar profundamente coleções e congelar apenas snapshots próprios.
  Capturar authorize por data descriptor, bind uma vez, preservando classes; tratar
  pool/relations/principal/candidates como referências opacas. Mutation de arrays
  durante awaits não muda SQL ou metadata.
  Validar formato, presença, null, bytes, cardinalidade e cada UUID antes de acquire,
  sem coerção, trim, fallback ou consulta protegida. Metadata é tipada, sem tokens
  ou principal completo. Exceções de captura/retorno inválido têm erro privado
  estável, sem cause com resolução bruta. **Exceção legada explícita:** own getter
  de resolution.tenantId continua lido exatamente uma vez no frame privado e seu
  positivo existente é preservado; não admite getter no factory contextual.
- [x] **AC4 — Presença e vazio determinísticos (R3/R4/R5; M1+M2).** Dimensão requerida
  ausente/null nega antes de acquire. Perfil dependente de conjunto vazio nega com
  `CONTEXT_EMPTY_DENIED`, inclusive array opcional com deny, não por efeito acidental
  de `ANY`. Opcional omitida é ausência; null/undefined presentes são resolução
  inválida. Required omitida usa `CONTEXT_REQUIRED_MISSING`; shape/tipo inválidos
  usam `CONTEXT_RESOLUTION_INVALID`, conforme tabela de erros do desenho§3. Vazio
  independente só é aceito com allow explícito, nunca wildcard; [] serializa '{}',
  a string '{}' no retorno é inválida. Identidade por `app.user_id uuid` funciona sem tenant fictício e
  não concede capacidade administrativa. Campos opcionais omitidos não herdam pool
  ou caller. Testes isolados da policy provam ausência/vazio sem acesso/escrita
  indevidos; SELECT vazio não precisa lançar erro e UPDATE zero não prova permissão.
- [x] **AC5 — Preflight completo e setup indivisível (R2/R3/R5; M1+M2).** Um único
  PoolClient dedicado e transação pg-owned fazem preflight de **todas as chaves
  geridas pela instância**, inclusive omitidas/opcionais/fora do perfil atual, antes
  do primeiro setter, em ordem lexicográfica dos nomes lógicos. Preflight mantém
  alias tenant_context e aceita NULL/placeholder ''; residual significativo,
  inclusive `{}`, recusa sem `RESET` para continuar. Aplicar cada valor por
  `set_config(key, valor, true)` parametrizado, no mesmo client; validar todos os
  ACKs SELECT/uma linha/campo/valor idêntico antes do callback, com formato de
  preflight igualmente conferido. Falha/divergência no segundo/último setter implica
  zero callback, rollback e cleanup. Nenhum `pool.query`, setter público ou base DB
  alternativo protege essa unidade de trabalho.
- [x] **AC6 — Lifecycle e contexto preservados (R2/R3/R9; M1+M2).** Manter frame
  privado de autorização, reentrada recusada, ALS fechado, nesting serial/stack-owned
  e savepoints com o mesmo snapshot, sem troca de principal/perfil/dimensões. Cobrir
  sucesso/erro/rollback root e nested, recuperação permitida, falhas combinadas de
  rollback/client/release e release-once, conservando primário e secundários reais.
  COMMIT rejeitado/ACK inesperado continua incerto, sem retry/replay ou promessa de
  desfazimento; Pool e `pool.end()` continuam consumer-owned, conforme ADR0008.
- [x] **AC7 — Nest e migração sem segundo engine (R1/R4/R9; M1+M2).** Configuração
  `forContext`/`forContextAsync` e `CONTEXT_DATABASE`, mantendo forRoot/forRootAsync
  legados, preservam dimensões/perfis e inferência. Registry único recusa duplicação/
  mistura entre quatro modos; cada modo exporta só seu token. Token não prova
  generics nominalmente: anotações/factory e testes compiláveis são obrigatórios.
  HTTP autentica antes da resolução; não há perfil
  permissivo escolhido pelo cliente nem transação HTTP automática. Tenant único
  legado usa adaptação explícita ao **mesmo núcleo**, mantendo fail closed e
  positivos/negativos anteriores; text/GUC legados conservam validação original sem
  novos tetos contextuais, códigos TENANT e rejeição original do authorizer. Não
  ampliar tipos/valores nem criar executor paralelo. Tipos positivos e
  negativos cobrem dimensões escalares/arrays, metadata, SELECT/RETURNING/raw,
  prepared, relações e resultado sem apagar generics Drizzle.
- [x] **AC8 — Isolamento real e privacidade (R1–R5/R8/R9; freeze).** PostgreSQL real,
  role efetiva não superuser/BYPASSRLS e policies/roles owned demonstram tenants,
  sujeitos e contas A/B, CRUD/upsert, tentativa de mudar coluna protegida, raw SQL,
  prepared e relações **no mesmo tx**. Provar `max:1` com mesmo backend PID antes/
  depois de reuse saudável; separar lane de rollback LOCAL no mesmo backend da
  lane de descarte/replacement. Concorrência max>1 não cruza dimensões. Canários de
  principal/valores/conjuntos/SQL/DSN não aparecem em erros/logs. Cleanup na mesma
  execução confirma ausência de resíduos por IDs owned; falha de recurso não é skip.

## Tasks / Subtasks

- [x] **Design:** ADR0009/desenho015 completo conciliados com plano; limites,
  migração, vazio, erros, generics e invariantes pg-owned fechados, File List§8 transcrita.
- [x] **Admissão PO:** Draft conferido; AC1–8, requisitos/dependências e ownership
  validados para Draft → Ready. Despacho/snapshot/lease finais ficam com coordenador;
  nenhum código, gate ou QA foi executado nesta validação.
- [x] **Implementação M1 — autoria:** contratos/core/executor escalar, principal-only,
  adaptação legado e Nest síncrono/assíncrono autorados por R1, hashes conferidos em
  `015-context-runtime.md`; Q8 aprovou o recorte runtime/Nest, sem aceite integral
  dos ACs ou do pacote instalado.
- [x] **Implementação M2 — autoria:** codec UUID[], snapshot profundo, perfis compostos
  e vazio explícito autorados no mesmo engine; não é prova de isolamento nem aceite
  dos ACs. Q8 validou vazio, snapshots e isolamento real no recorte documentado.
- [x] **Tests — autoria:** T2 entregou casos de tipos, configuração, spoofing, setup
  parcial, lifecycle e PostgreSQL/HTTP reais em `015-context-tests.md`. Nada foi
  compilado/executado por T2; após F5/F6, Q8 observou698/698 e SQL/HTTP reais.
  O fechamento integral dos AC1–8 não é herdado desta tarefa de autoria.
- [x] **Docs/handoff:** registrar API/limites efetivos e deltas para016/017; nenhum
  resultado antigo de tenant único passa a ser prova das novas dimensões.
- [x] **QA:** entregar freeze combinado a revisão independente; findings resolvidos,
  File List/checklist finais e evidência antes de Review/Done pelo coordenador.
  Q8 era PASS_SCOPED_RUNTIME015; freeze final com D2/T3 e distribuição foi depois
  conferido pela QA conjunta de fechamento, preservando cada digest/alcance.

## Testing / CodeRabbit Integration / limites

Risco principal: isolamento/autorização e perda de inferência. Revisão especializada
de contratos/segurança por Architect e QA, sem agentes adicionais nesta preparação.
CodeRabbit, se disponível no fluxo autorizado, é complementar; não substitui PG real
ou aceite independente e não produz aprovação por ausência de findings.

QA executa **uma vez por freeze combinado** lint/typecheck/test/build e lanes
afetadas existentes `npm run test:sql` / `npm run test:http`; gates comuns são
compartilhados com016/017, não repetidos por story. Dev/principal não executam uma
rodada antes. Reexecução só por finding ou mudança relevante registrada; erros de
coleta usam logs brutos suficientes, não replay automático. Nesta preparação: zero
gates, install/build/PG ou recursos de teste criados.

Preservar Node26.13.0, Drizzle1.0.0-rc.5 exato e demais pins; `strict:true`,
`exactOptionalPropertyTypes:true`, `skipLibCheck:false`. G3 mantém exit nativo1 com
**exatamente sete tuplas** ADR0005/0007, nunca tsc PASS; novos diagnósticos bloqueiam.
Emissão somente pelo pipeline ADR0006/0007; G4/G5 sem waiver. Não baixar dependências,
instalar driver extra, mudar pin/flag, patch/shim ou suprimir erro para passar.

Callback é confiável; não prometer SQL sandbox, revogação de handles retidos,
cancelamento SQL por abort HTTP, autorização contínua/revogação após await, proteção
fora do DB ou desempenho superior. Documentar TOCTOU e namespace/pool dedicados.

## File List

**Fechamento posterior conjunto, sem alteração de runtime:**
- `docs/qa/001-015-017-closure-review.md` — matriz AC1–8 e qualificadores.
- `docs/qa/evidence/001-015-017-closure-review.json` — fontes/hashes/aceite.
- `docs/qa/017-external-postgres-validation-r2.md` — faults instalados e isolamento.
- `README.md`, `docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`
  — estado executado e limites atuais; antigos snapshots permanecem históricos.
- `docs/stories/015-context-runtime.md`, `.aiox/integrated-execution.json`
  — checklist, transições e registro pelo coordenador.

**Entregas e remediações reconciliadas no Q8:**
- `docs/implementation/015-context-suite-fixes.md` — autoria F5.
- `docs/implementation/017-context-pack-fixture-fix.md` — autoria F6 compartilhada.
- `packages/tenancy/scripts/checked-tooling.test.mjs` — closure contextual do fixture.
- `packages/tenancy/tests/verification-corpus.test.ts` — binding histórico H1/live.
- `docs/testing/verification-corpus.json` — vínculo histórico versionado.
- `docs/testing/snapshots/002-tenant-scope.test.ts.txt` — texto histórico, não executável.
- `docs/qa/015-context-suite-fixes-review.md` — veredito independente Q8.
- `docs/qa/evidence/015-context-suite-fixes-review.json` — receipt Q8.
- `docs/qa/evidence/015-context-suite-fixes-raw.json` — logs/proveniência Q8.

**Efetivamente escrito nesta preparação:**
- `docs/stories/015-context-runtime.md`

**File List congelada pelo desenho§8 e PO:** E = editar existente; N = criar.
Um writer por path; despacho do coordenador fixa execução/parada. Não é permissão
para esta chamada editar source/tests. Nenhum path extra ou wildcard autorizado.

**R /015 — runtime e Nest, E:**
- `packages/tenancy/src/contracts.ts`
- `packages/tenancy/src/errors.ts`
- `packages/tenancy/src/index.ts`
- `packages/tenancy/src/context/tenant-scope.ts`
- `packages/tenancy/src/drizzle/contracts.ts`
- `packages/tenancy/src/drizzle/executor.ts`
- `packages/tenancy/src/drizzle/transaction.ts`
- `packages/tenancy/src/drizzle/index.ts`
- `packages/tenancy/src/nest/contracts.ts`
- `packages/tenancy/src/nest/module.ts`
- `packages/tenancy/src/nest/tokens.ts`
- `packages/tenancy/src/nest/index.ts`

**R /015 — N:**
- `packages/tenancy/src/context/config.ts`
- `packages/tenancy/src/context/values.ts`
- `packages/tenancy/src/context/context-scope.ts`

**T /015 — testes, E:**
- `packages/tenancy/tests/contracts.types.ts`
- `packages/tenancy/tests/executor-contract.types.ts`
- `packages/tenancy/tests/executor-implementation.types.ts`
- `packages/tenancy/tests/tenant-scope.test.ts`
- `packages/tenancy/tests/sql-executor.test.ts`
- `packages/tenancy/tests/transaction.test.ts`
- `packages/tenancy/tests/sql-executor.integration.ts`
- `packages/tenancy/tests/nest-contract.types.ts`
- `packages/tenancy/tests/nest-module.test.ts`
- `packages/tenancy/tests/nest-http.integration.ts`
- `packages/tenancy/tests/support/nest-http-app.ts`

**T /015 — N:**
- `packages/tenancy/tests/fixtures/rls-context.sql`
- `packages/tenancy/tests/support/context-fixture.ts`
- `packages/tenancy/tests/support/context-test-schema.ts`
- `packages/tenancy/tests/context-runtime.test.ts`
- `packages/tenancy/tests/context-contract.types.ts`

Infra T compartilhada de captura/harness tem lista primária na016; pode servir015
sem segundo writer. R não edita esses paths. `src/drizzle/lease.ts`, faults011,
sql-test-schema legado e SQL010/013 são read-only; preservar nome privado set-tenant
e generalizar metadata sem alterar lifecycle/seams existentes. CLI pertence a D/016;
consumer/examples/docs a I/017. Manifest/lock/tsconfig e pipeline009 read-only;
finding novo exige delta exato do coordenador antes da escrita, sem pins/deps novos.
O registro `.aiox/rls-context-execution.json` tem escritor exclusivo coordenador.

## Preparation Record / Change Log

| Data | Alteração | Execução / motivo |
| --- | --- | --- |
| 05/11/2026 | Draft inicial; nenhum AC executado | Uma chamada SM/PO: converter U1/U2/U5 autorizados em story, sem implementação/QA |
| 05/11/2026 | v0.1.1 — PO GO; Draft → Ready; AC1–8 alinhados e File List R/T congelada | Retomada por FINAL novo ADR0009/desenho015, não retrabalho; zero código/gates/PG/agentes |

**Validação PO:** objetivo/ACs testáveis, rastreabilidade R1–R5/R8/R9, segurança,
sequência e ownership coerentes com plano e desenho lido integralmente. Nenhum
bloqueador estrutural de autoria identificado. Observações de tipos/PG/cleanup
continuam pendentes e não são aceites. R pode avançar enquanto T prepara coleta
da016; fan-in R/D/T/I precede QA combinado. CodeRabbit não está habilitado no
core-config atual; revisão manual independente permanece, sem gate Dev duplicado.

Memória consultada: **sim** — resumo do coordenador reaproveitado (plano
PASS_DOCUMENTARY_ONLY, genérico tipado/principal-only e doctor não universal),
briefing/listagem read-only e busca dirigida; nenhum handoff de outra frente
consumido. Baseline histórico QA-C012 JSON
`907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf` é apenas
proveniência do plano, não gate desta story. `/Users/satanare/RTK.md` ausente, como
já registrado no plano; falha própria de leitura, não finding de produto.
