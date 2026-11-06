---
story_id: "016"
depends_on: ["013", "015"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["closed-policy-evidence", "readonly-catalog-counterproofs", "inventory-v1-v2-regression"]
preparation_readiness: "GO_PO_VALIDATED_AUTHORING_PENDING_OBSERVATIONS"
delivery_readiness: "QA_ACCEPTED_DELIMITED_LOCAL_CANDIDATE_WITH_NOTES"
---

# 016 — Doctor Debian/gnu, inventário V2 e predicados de contexto fechados

## Status

Done

**Review → Done — 06/11/2026:** coordenador concluiu o recorte delimitado com as
ressalvas abaixo, após aceite independente e reconciliação documental. Não é
certificação universal de SQL/builds nem aprovação de publicação.

**InProgress → Review — 06/11/2026:** [QA conjunta independente](../qa/001-015-017-closure-review.md)
aceitou AC1–7 no recorte delimitado:36 fontes/testes/fixtures iguais ao Q7,
capturas Alpine/Debian próprias incorporadas e CLI instalado014 do mesmo tgz08d0.
Docs/handoff e File List reconciliados, sem repetir a matriz PostgreSQL ou gates.

**Ressalvas preservadas:** não houve trace SQL integral, contador de execução de
função custom ou cancelamento V2 conectado-after-auth determinístico. SIGINT/native5
no bin instalado usa startup real com endpoint inerte; não prova autenticação/SQL.
São limites explícitos da evidência aceita, não testes transformados em PASS.
Builds/gramáticas desconhecidos continuam unsupported/inconclusive; matcher cobre
somente folhas/allOf2/3 capturados, embora parser aceite2–16. Sem auditoria universal.

ADR0010 substitui pontualmente as cláusulas históricas de sete erros/sem mysql2/
G5 sem waiver por mysql2dev3.24.6 e quatro TS2420 exatos/native1, emissão native2,
strict/EOPT/skipLibCheck:false preservados. Não é TSC strict PASS ou waiver G4,
de isolamento/cleanup, suporte geral ou publicação.

### Histórico de preparação e validação parcial

**Ready → InProgress pelo coordenador (05/11/2026):** GO do PO conferido para
autoria sobre contratos015 congelados. D pode implementar parser/V2 e integração
conservadora em paralelo a R/T; suporte positivo Debian/gramáticas só depois da
coleta real e QA. Nenhuma captura foi aprovada por esta transição.

**Marco focal Q1 recebido:** `PASS_SCOPED_FOCAL_CLI`, grafo CLI inteiro nativo0/zero
diagnósticos e68/68 casos offline, sem findings de produto. Evidência
[`016-doctor-focal-review.json`](../qa/evidence/016-doctor-focal-review.json), SHA-256
`d02c2d43ffe5987d7deec65e9fa16d37ec2918f6ea554ea0383e748b4e03711e`.
Isso não aprovava PostgreSQL/novos perfis, G3/G4/G5 ou ACs integrais. D2 e coleta Q2
estavam pendentes naquele marco; a evidência posterior está registrada abaixo.

**Marco focal Q7 recebido (05/11/2026):** `PASS_SCOPED_DOCTOR_CAPTURED`, depois
de D2/T3 e correção F4. Compilação focal nativo0/zero diagnósticos, **450/450 units**
e **63/63 testes PostgreSQL** (37 casos legados +24 V2 em Alpine/Debian +2 pais;
61 fixtures, não63 casos independentes). `Q5-TEST-001: CLOSED_SCOPED`;
122 verificações por IDs exatos confirmaram ausência de61 containers/61 networks,
e o snapshot Q7 foi removido. Evidência:
[`016-doctor-golden-fixes-review.md`](../qa/016-doctor-golden-fixes-review.md) e
[`receipt JSON`](../qa/evidence/016-doctor-golden-fixes-review.json), SHA-256
`08d49ec2e40944ed2b3556821c3124c38aa685b83a712916303e4ea8c8a9f223`.

**Limites mantidos:** falta trace SQL integral do child, contador de execução de
função custom e cancelamento conectado determinístico exit5. Zero-deparse unitário
não é trace integral PG. Q7 não conclui AC7, freeze combinado, runtime015,
instalado017 ou G3/G4/G5. Status permanece **InProgress**; nenhum gate foi repetido
para esta atualização documental.

Preparação local de **05/11/2026**, parte da implementação do
[plano autorizado](../planning/rls-context-implementation-plan.md), não código ou QA.
IDs015–017 são locais desta worktree. **PO — Draft → Ready em 05/11/2026:** Draft
conferido; plano, ADR0009 e desenho015 lido integralmente alinham objetivo/AC1–7 e
File List D/T. **GO para AUTORIA** do parser/contratos/guards; lane Debian/capturas
pendentes impedem reconhecimento positivo/suporte/QA, não Ready. FINAL Architect
`ses_e528b4f28ffeeKTchvF8BQYZK7` é evidência nova desta retomada, não retrabalho.
Não é InProgress nem QA PASS; coordenador despacha owners e transições seguintes.

## Story / Executor Assignment

Como operador, quero verificar contratos de contexto anunciados contra o catálogo
real, para distinguir conformidade, drift e cobertura insuficiente sem usar o
inventário como prova nem transformar o doctor em verificador universal de SQL.
Executor futuro `@dev`, com suporte de fixtures de owner definido e QA independente.

## Fontes, baseline e dependências

- [Plano, §§1, 4–7](../planning/rls-context-implementation-plan.md): **U3/U6**.
  [Desenho013](../implementation/013-doctor-profile-design.md) delimita sessão
  read-only, consultas, guards e resultados; contratos atuais estão em
  `packages/tenancy/src/cli/inventory.ts`, `catalog.ts`, `policy-profile.ts` e
  `doctor.ts` do mesmo diretório. O matcher atual tem capturas fechadas Alpine/musl;
  declarar `tenantColumn` não reconhece automaticamente `organization_id`.
- 013 Done é baseline, não evidência de novos builds/predicados. 015 fornece os
  contratos de dimensões/GUC/tipos/vazio. [ADR0009](../decisions/0009-typed-rls-context.md)
  e [desenho015](../implementation/015-context-design.md), §§5–9, são o contrato
  congelado V2/protected/templates/limites. U0 está concluído para autoria; não há
  decisão arquitetural pendente por falta de observação Debian. A spec executável
  é esse desenho, não conteúdo presumido do path original ausente.
- Dependência015 é de **contratos congelados** para autoria U6, não obrigação de
  aguardar sua execução final. U3 pode correr em paralelo ao runtime em paths
  disjuntos após esta admissão. T entrega helper/ABI/coletor congelados; QA coleta
  data antes de D incorporar evidência no matcher positivo. Entrega combinada requer
  lane Debian/gnu real confirmada, provas próprias e regressão runtime/CLI na017.
- Workdir exclusivo `/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`.
  Proveniência recebida: HEAD `e60e6e5` só README tracked; snapshot2076, manifest
  `739e1234cd1eb716db267a749f5a5d34ddc669ba130c46dc66dc474302a19dae`, captura sem
  mutação. Branch atual feat/typed-rls-context; detached no desenho é histórico.
  011/012/013 Done; 014 InProgress em outra árvore. Não tocar origem/014
  nem consumir handoffs de outras frentes.

## Milestones e rastreabilidade

| Milestone | Unidade / requisitos | Recorte |
| --- | --- | --- |
| M1 — F1 | U3; R6/R8/R9 | Lane Debian/gnu + igualdade `organization_id` comprovadas |
| M2 — F3 | U6; R7/R8/R9, contratos R2/R4/R5 | V2, identidade protegida, múltiplos bindings, eq/memberOf/allOf |
| Freeze combinado | R8 e regressão M1+M2 | Uma revisão integrada; não promessa de duas releases |

R1/R3/R4/R5 de runtime pertencem à015; doctor não certifica authorizer. A lacuna de
identidade em M1 é explícita até M2, nunca escondida para concluir conformidade.

## Acceptance Criteria

- [x] **AC1 — Ambiente e captura mínima próprios (R6/R8/R9; M1).** Identificar
  versão/build/arquitetura/locale/collation reais Debian/gnu. Capturar identidades e
  expressões de igualdade por `organization_id`, com chave/tipo efetivos, em **duas
  sessões independentes** e fixtures próprias, bytes/hashes e oracle previamente
  definido. Acrescentar somente variantes comprovadas com contraprovas; não remover
  guard de build, usar wildcard ou derivar expected da expressão observada. Build
  desconhecido/evidência insuficiente continua unsupported/inconclusive.
  Registry fechado preserva Alpine013; Debian18.6/gnu exige pin/imagem e identidade
  observados (encoding/max_identifier_length/locale/ctype/collation/built-ins), duas
  sessões e QA antes de inclusão. Pin ausente é BLOCKED, nunca placeholder executável.
- [x] **AC2 — F1 não oculta identidade (R4/R6/R8; M1).** Reconhecer apenas tabelas
  organizacionais representáveis no V1 e efetivamente capturadas. Runtime
  principal-only é requisito F1 da015; seu reconhecimento completo é M2. No intervalo,
  anexar resultado informativo real e lacuna externa explícita, sem marcar a classe
  Identidade como shared, removê-la do universo para emitir sucesso global ou afirmar
  liberação integral de RLS-ADM-001. Catálogo lido não é reconhecimento completo.
- [x] **AC3 — Inventário V2 estrito e declarativo (R7/R8/R9; M2).** Versionar
  explicitamente dimensões/GUCs/tipos e bindings por tabela, com scope protected
  único, distinto de shared com justificativa; identidade sem coluna tenant é
  protegida comum, não enum obrigatório de entidades. Declarar colunas físicas,
  tipos, NOT NULL/FORCE, roles/comandos e USING/WITH CHECK. Rejeitar campos/versões,
  duplicatas/referências/tipos incompatíveis e limites excedidos de bytes, bindings,
  termos/profundidade do desenho§3/5: até16 bindings/tabela e16 folhas/cláusula,
  profundidade2 (allOf raiz sem allOf nested), documento2MiB/64 schemas/1024 tables,
  justificativa shared1024 bytes e budgets de dimensões/valores aplicáveis. Testar
  teto/teto+1, helper/precedência se teto inalcançável. Cada binding ocorre uma vez
  por cláusula, sem coluna/dimensão duplicada; eq escalar de mesmo tipo, memberOf
  uuid[] em coluna uuid. Policy única ALL permissive da runtimeRole. JSON não executável,
  sem imports TS, SQL snippets, callbacks/plugins ou manifest autoatestável. V1 mantém
  parser/semântica estritos; não detectar V2 por tentativa nem mudar output/exits
  silenciosamente. inventory.ts/parseInventoryJson V1 permanecem intactos; novo
  inventory-v2.ts contém parseInventoryV2Json/parseInventoryDocumentJson por version
  explícita. V1 schemaVersion1/bytes antigos; V2 válido schemaVersion2 e check
  inventory-v2. Erro antes de inventário válido continua schema1, conforme desenho§5.
- [x] **AC4 — Subset composto com evidência fechada (R2/R4/R5/R7/R8; M2).**
  `eq(coluna, dimensão)`, `memberOf(coluna, conjunto)` e `allOf(predicados)` são
  intenções declaradas, não provas. Cada template reconhecido tem captura própria
  de deparse, build/ambiente, built-ins/operadores/tipos/collation e multiconjunto
  real de dependências, com positivos/negativos. Evidência de igualdade não é
  transferida a ANY/conjunção. Guards de metadata/identidade precedem deparse em
  `catalog.ts`; negativos de eligibility demonstram **zero chamadas de deparse**.
  Matcher inicial aceita folhas eq text/uuid e memberOf uuid[], allOf ordenado de
  2/3 folhas (9+27 assinaturas tipadas), capturadas em lote nas duas sessões/lane,
  não um container por assinatura. allOf4–16 é válido no parser e unsupported no
  matcher. Renderer policy-template.ts é separado do matcher contextual, limitado
  às classes de slots provadas do desenho§6 e com goldens independentes/escaping;
  fora das classes é unsupported. Sem equivalência via regex, normalização de casts/
  parentheses, reordenação booleana ou SQL arbitrário. Verificar USING e WITH CHECK
  e negação de contexto ausente/vazio no recorte sustentado pelas fixtures próprias.
- [x] **AC5 — Fronteira read-only e checks preservados (R6/R7/R8/R9; M1+M2).**
  Login próprio runtime, sessão READ ONLY e allowlist fechada de consultas013, sem
  executar policy/função custom, probes de dados ou SQL do inventário. Verificar
  identidade/built-ins/dependências, RLS/FORCE/NOT NULL, ownership, memberships,
  grants e capacidade TRUNCATE fora do RLS. Policies permissive extras não somem;
  `OR`, subqueries, funções custom e decomposição por policies/comando ficam fora
  do subset salvo desenho/provas próprios previamente admitidos. Não usar superuser
  como remédio para metadata negada; tabelas não classificadas continuam visíveis
  nos checks de cobertura e justificativa shared não certifica isolamento protegido.
- [x] **AC6 — Resultados honestos e compatíveis (R8/R9; M1+M2).** Finding exige
  divergência comprovada, sem automaticamente alegar vazamento. Unsupported ou
  inconclusive nunca viram conformant por silêncio, inventário ou captura ausente;
  findings e lacunas coexistem. Conformant cobre somente checks completos do universo
  declarado, não authorizer/runtime/isolamento geral. Preservar stdout/JSON e exits
  0 conformant, 1 findings, 2 usage, 3 execution-error, 4 unsupported/inconclusive,
  5 cancelled, com precedência/cancelamento/cleanup do contrato013. Cleanup falho
  impede sucesso/completed falso; erros não vazam DSN/valores/SQL/principal/conjuntos.
- [x] **AC7 — Matriz positiva e adversarial real (R6/R7/R8/R9; freeze).** PostgreSQL
  real demonstra V1/V2, identidade sem tenant, bindings múltiplos, membership e
  conjunção no ambiente anunciado; cada caso depende da própria captura, não da
  declaração do operador. Negativos isolados cobrem coluna/GUC/tipo trocados,
  USING/WITH CHECK divergentes, `OR true`, extra permissive, shadows/casts/collations,
  dependências/build desconhecidos, metadata negada, memberships/ownership/grants/
  TRUNCATE e inventário inválido. Nenhum negativo vira conformant. Testar formatos,
  exits/sinais/cancelamento e fim de sessão/filhos. Cleanup no mesmo run prova zero
  resíduos por IDs owned; recurso ausente é bloqueio/falha, nunca skip verde.

## Tasks / Subtasks

- [x] **Design:** ADR0009/desenho015 completo e contratos015 conciliados; versão V2,
  protected, perfis, limites e File List§8 congelados para autoria.
- [x] **Admissão PO:** Draft conferido; AC1–7/dependências/owners D/T validados para
  Draft → Ready. Ambiente/capturas são observações exigidas antes de suporte/QA;
  coordenador ainda despacha execução, sem código ou coleta nesta validação.
- [x] **Coleta preparatória T → QA:** Q3 `PASS_SCOPED_DATA_CAPTURE`, após remediação
  dos dois findings Q2: nativo0, ABI107/107, duas sessões/lane Alpine/Debian,
  48policies/sessão e39assinaturas, bytes/hashes/oracle independente e cleanup.
  Captura real SHA-256 `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8`;
  D2 incorpora constantes depois. Isso não aprova matcher/isolamento ou ACs integrais.
- [x] **Implementação M1:** D2 incorporou somente identidades/builds e variantes
  organizacionais capturados; Q7 validou o recorte Alpine/Debian. Não é suporte
  genérico nem aceite integral de AC1/2/5/6.
- [x] **Implementação M2:** parser V2/bindings/predicados restritos, guards antes de
  deparse e compatibilidade V1 autorados e validados no recorte Q7. allOf4–16
  permanece unsupported no matcher; ACs integrais não são herdados.
- [x] **Tests:** fixtures/oracle/capturas independentes e negativos autorados;
  Q7 passou450 units e61 casos conectados. Esta tarefa de autoria não conclui
  a matriz AC7; a QA conjunta posterior aceitou o recorte demonstrado, mantendo
  trace/contador/cancelamento conectado como limites não executados, não PASS.
- [x] **Docs/handoff:** informar recorte, builds, templates e lacunas reais à017;
  não retroeditar snapshots013 como se já cobrissem os novos contratos.
- [x] **QA:** entregar freeze combinado; revisão independente decide aceites,
  findings e fechamento depois de evidências, sem autoaprovação.

## Testing / CodeRabbit Integration / limites

Risco principal: falso conformant por identidade/build/deparse/declaração. Revisão
por Architect/QA especializada no subset e suas contraprovas; CodeRabbit, se
disponível no fluxo autorizado, é complementar e não valida SQL arbitrário.
Nenhum agente adicional ou revisão de qualidade executada nesta preparação.

QA executa lint/typecheck/test/build comuns **uma vez no freeze combinado** de
015/016/017 e `npm run test:doctor` na matriz afetada; usar scripts atuais. Lane
focal pg-only continua exigindo **tsc nativo0/zero diagnósticos**, sem estreitar o
grafo integrado para ocultar erros. Dev/principal não repetem gates antes do QA.
Nova rodada exige finding/mudança relevante; corrigir coleta por logs suficientes.

**Coleta data anterior não é gate integrado repetido:** desenho§7 autoriza T a
adicionar exclusivamente `context-capture: context-capture.integration.js` no
run-tests existente. Após freeze helper/coletor, QA usa receipt fresco e
`node packages/tenancy/scripts/compile-checked.mjs test`, depois
`node packages/tenancy/scripts/run-tests.mjs context-capture`. Este PO não executa
esses comandos. Emissão impedida pelo snapshot014 requer finding/correção antes,
não execução sem admissão. T usa registry fechado alpine186/debian186 e métodos
setupContext/oracleContext/configureContextDoctorCase/captureContextCatalog, sem
SQL/DSN/PoolConfig ou client admin públicos; ABI cobre ownership/reentry/duplo setup.
R pode avançar em paralelo; depois D/T/I completam autoria para o freeze de produto.

Node26.13.0, Drizzle1.0.0-rc.5 exato, pins e flags strict/EOPT/skipLibCheck:false
intactos. G3 integrado native1/exatas7 dos ADR0005/0007 não é tsc PASS; emissão só
ADR0006/0007. G4/G5 sem waiver. Não instalar/trocar dependências, driver, patch,
shim, pin ou flag para passar. Nenhum install/gate/build/PG nesta preparação.

Sem init/migrations/auto-fix, funções executáveis ou auditoria universal de schema,
FK/unique/cache/filas. RLS não protege TRUNCATE. Doctor não valida autenticação,
membership do negócio ou execução transacional da015.

## File List

**Fechamento posterior conjunto, sem alteração do CLI:**
- `docs/qa/001-015-017-closure-review.md` e
  `docs/qa/evidence/001-015-017-closure-review.json` — matriz AC1–7/aceite/hashes.
- `docs/planning/cli-contract.md`, `docs/security.md`, `docs/compatibility.md`,
  `docs/architecture.md` — estado vigente/capturas e limites acima.
- `docs/stories/016-context-doctor.md`, `.aiox/integrated-execution.json`
  — checklist/transições pelo coordenador, sem reclassificar logs Q7.

**Entregas de implementação e QA reconciliadas:**
- `docs/implementation/016-context-doctor-captures.md` — autoria D2.
- `docs/implementation/016-context-doctor-tests.md` — autoria T3.
- `docs/implementation/016-context-golden-fix.md` — correção F4.
- `docs/qa/016-doctor-golden-fixes-review.md` — veredito independente Q7.
- `docs/qa/evidence/016-doctor-golden-fixes-review.json` — receipt Q7.
- `docs/qa/evidence/016-doctor-golden-fixes-raw.json` — logs e proveniência Q7.

**Efetivamente escrito nesta preparação:**
- `docs/stories/016-context-doctor.md`

**File List congelada pelo desenho§8 e PO:** E edita existente; N cria. Um writer
por path. Despacho determina execução/parada; esta chamada edita só a story.

**D /016 — E:**
- `packages/tenancy/src/cli/catalog.ts`
- `packages/tenancy/src/cli/policy-profile.ts`
- `packages/tenancy/src/cli/doctor.ts`
- `packages/tenancy/src/cli/output.ts`
- `packages/tenancy/src/cli/index.ts`

**D /016 — N:**
- `packages/tenancy/src/cli/inventory-v2.ts`
- `packages/tenancy/src/cli/policy-identities.ts`
- `packages/tenancy/src/cli/policy-template.ts`
- `packages/tenancy/src/cli/context-policy-profile.ts`

**T /016 — testes/infra de captura compartilhada015/016, E:**
- `packages/tenancy/tests/doctor-profile.test.ts`
- `packages/tenancy/tests/doctor-deparse.test.ts`
- `packages/tenancy/tests/cli-contract.test.ts`
- `packages/tenancy/tests/doctor.integration.ts`
- `packages/tenancy/tests/support/postgres-harness.ts`
- `packages/tenancy/tests/postgres-harness.test.ts`
- `packages/tenancy/scripts/run-tests.mjs` — somente entrada fechada context-capture

**T /016 — N:**
- `packages/tenancy/tests/fixtures/doctor-context-inventory.json`
- `packages/tenancy/tests/fixtures/doctor-context.sql`
- `packages/tenancy/tests/inventory-v2.test.ts`
- `packages/tenancy/tests/context-doctor.test.ts`
- `packages/tenancy/tests/context-capture.integration.ts`
- `packages/tenancy/tests/support/context-fixture-cases.ts`
- `packages/tenancy/tests/support/fixture-environments.ts`
- `packages/tenancy/tests/fixtures/doctor-context-captures.json` — slot de evidência,
  preenchido somente a partir de observação real QA, sem conteúdo fabricado

T é único owner de testes/fixtures nas duas stories; context-fixture.ts,
context-test-schema.ts e rls-context.sql estão listados primariamente na015 e são
reutilizados sem segundo writer. Helpers/capturas novos não autorizam reescrita
de SQL010/013 nem capturas013. `src/cli/inventory.ts`, argv/main/cleanup,
doctor-fixture-cases legado, lease/faults011, sql-test-schema legado e pipeline009
são read-only. Manifest/lock/tsconfig não têm alteração prevista; finding novo exige
delta exato do coordenador antes da escrita, sem pins/deps novos. R/runtime015,
I/consumer/docs017 e story014 não são escrita D. Não escrever `.aiox/rls-context-execution.json`:
registro exclusivo do coordenador. Records de capturas/QA terão paths próprios
definidos no despacho, nunca sobrescrita de evidência antiga.

## Preparation Record / Change Log

| Data | Alteração | Execução / motivo |
| --- | --- | --- |
| 05/11/2026 | Draft inicial; nenhum AC executado | Mesma chamada SM/PO das três stories: detalhar U3/U6 sem redesenhar ou executar doctor |
| 05/11/2026 | v0.1.1 — PO GO AUTORIA; Draft → Ready; AC1–7 e File List D/T alinhados | Retomada por FINAL novo ADR0009/desenho015, não retrabalho; lane/capturas continuam pendentes, zero código/gates/PG/agentes |

**Validação PO:** objetivo/testabilidade/rastreabilidade R6–R9 e contratos R2/R4/R5
coerentes com plano/desenho; nenhum bloqueador estrutural de autoria. Parser admite
subset maior que matcher sem falso suporte. Debian/gnu desconhecido e novas
expressões/dependências são observações obrigatórias antes do reconhecimento,
não decisões arquiteturais a reabrir. Coleta T→QA antes do matcher positivo e
fan-in/freeze R/D/T/I antes de uma rodada QA comum. CodeRabbit não habilitado no
core-config atual; revisão manual independente mantém o gate de qualidade.

Memória consultada: **sim** — contexto fornecido pelo coordenador, briefing/listagem
read-only e busca dirigida; sem consumir handoffs ou redescobrir probes011. Gate
histórico QA-C012 JSON `907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf`
é proveniência reaproveitada do plano, não aprovação desta story. Nenhum recurso
de teste foi criado e não há cleanup pendente desta preparação.
