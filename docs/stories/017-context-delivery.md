---
story_id: "017"
depends_on: ["015", "016"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["same-tarball-installed-context", "strict-consumer-types", "documented-capability-boundaries"]
preparation_readiness: "GO_PO_VALIDATED_AUTHORING_EXECUTION_AFTER_FREEZE"
delivery_readiness: "QA_ACCEPTED_EXPERIMENTAL_LOCAL_CANDIDATE_WITH_NOTES"
---

# 017 — Entrega instalada do contexto, exemplos e documentação verificável

## Status

Done

**Review → Done — 06/11/2026:** coordenador conferiu os cinco ajustes editoriais
exatos solicitados pela QA, links locais válidos e fence TS byte-idêntico ao
compilado. AC6/tarefas/File List reconciliados; fechamento local experimental com
ressalvas, não release pública ou TSC/G5 strict PASS. Nenhum gate repetido.

**InProgress → Review — 06/11/2026:** [QA conjunta independente](../qa/001-015-017-closure-review.md)
aceitou AC1–5/7/8 no candidato experimental e condicionou AC6 apenas à reconciliação
editorial exata, agora aplicada no README/arquitetura/segurança/compatibilidade/CLI.
Snippet TS literal SHA256 `2cded8942ed3a97f6552778c4816ac6c6c6911220feb3700a8d1f92b66a6e5df`:
zero locais/inesperados, native1/exatos quatro TS2420, strict/EOPT/skipLibCheck:false.
Sem execução da demo ou SQL ilustrativo. Mesmo artefato08d0 nos88 casos014 e16 r2;
nenhum rebuild/repack/gate integrado/PG repetido no fechamento documental.

**Supersessão pontual ADR0010:** mysql2dev3.24.6 e quatro TS2420 exatos substituem
as antigas sete tuplas/proibição de mysql2/G5 sem waiver preservadas abaixo como
histórico. Native1/emissão native2 e negativos mantidos, não TSC/G3/G5 strict PASS.
G4, isolamento e cleanup sem waiver. Doctor conserva as ressalvas016 de trace/
contador/cancelamento conectado, sem alegar SQL universal. Nome/licença jurídica,
publicação, outros runtimes/builds e suporte geral não são aprovados neste fechamento.

### Histórico de preparação e validação parcial

**Ready → InProgress pelo coordenador (05/11/2026):** GO do PO conferido para
autoria I sobre contratos015/016 congelados e snapshot014 local. Implementação
de consumidores/exemplo/docs pode avançar em paths disjuntos; pack/runtime/QA
dependem do freeze combinado e da admissão rigorosa, sem herdar PASS da origem.

**Fan-in após Q7/Q8 (05/11/2026):** runtime015 tem `PASS_SCOPED_RUNTIME015`
(698/698, build condicionado, SQL contextual e HTTP); doctor016 tem
`PASS_SCOPED_DOCTOR_CAPTURED` (450/450 units e61 casos PostgreSQL/63 testes).
Essas evidências são de snapshots distintos e **não aprovam um tgz combinado**.
A próxima validação produz admissão/artefato frescos com D2/T3 incorporados e
prioriza G5 instalado, sem waiver. Não repetir SQL/HTTP source015 imutável apenas
pela atualização CLI; lanes instaladas continuam necessárias para o mesmo digest.

I1/I2 e F3/F6 entregaram autoria; persiste a lacuna explícita de falha determinística
do segundo/último setter **instalada**, descrita em
[`017-context-delivery-completion.md`](../implementation/017-context-delivery-completion.md).
Não é falha de runtime comprovada nem autorização para ampliar API pública.
Nenhum resultado observado G5, tgz final ou aprovação017 até este marco.

**Atualização posterior — PostgreSQL externo (06/11/2026):** a
[QA independente r2](../qa/017-external-postgres-validation-r2.md) validou
16/16 casos instalados e18 oracles no mesmo artefato `08d00b5a`, PostgreSQL18.6,
Node26.13.0 e role runtime real nãoowner/sem superuser/BYPASSRLS. A lacuna de
segundo/último setter instalado está coberta por quatro faults: native22012 e
ACK inválido após SET real, com callback0, rollback1, descarte e replacement
limpo. F017-EPG-01 era sintaxe do provisioning privado, corrigida e validada.
DB/role/sessões/TMP/grupo próprios ausentes; nenhum dado existente alterado.
Os marcos anteriores ficam históricos. Não fecha017 inteira nem muda o waiver
ADR0010 para TSC/G3/G5 strict PASS; status permanece InProgress.

**Q9 — BLOCKED pré-G5:** freeze combinado passou lint0/zero warnings,
typecheck nativo1/exatas7/zero locais (**não TSC PASS**), **959/959 tests** e build
condicionado. O comando público `npm run test:consumer` falhou antes de pack/install:
`Q9-RUNNER-01 HIGH`, PATH do npm lifecycle incompatível com o guard do launcher.
Evidência: [`017-context-installed-admission-review.md`](../qa/017-context-installed-admission-review.md).
**G5 NÃO EXECUTADO**, sem tgz/lock/diagnósticos instalados; nenhuma falha upstream
presumida. Correção F7 restrita ao launcher/regressão; runtime/pins/flags inalterados.

**QA10 — BLOCKED no entry:** F7 passou a regressão com npm real e o comando público
ultrapassou o guard de PATH (`Q9-RUNNER-01 CLOSED_SCOPED_BOOTSTRAP`). Suíte960/960,
lint0 e typecheck exatas7/zero locais; build condicionado. Novo
`QA10-RUNNER-01 HIGH`: entry proíbe configs npm privados vazios que o wrapper valida
e o supervisor herda. PackAuthority foi capturada, mas não houve pack/tgz/install/G5.
F8 reconcilia o contrato de ambiente e revisa os guards restantes da cadeia em lote,
sem enfraquecer credenciais/Node/proofs. Evidência:
[`017-context-launcher-fixes-review.md`](../qa/017-context-launcher-fixes-review.md).

Preparação de **05/11/2026** na worktree autorizada. Não é candidato aprovado,
release, QA ou promoção da014. **PO — Draft → Ready em 05/11/2026:** Draft conferido;
plano, ADR0009 e desenho015 lido integralmente alinham objetivo/AC1–8 e File List I.
**GO para autoria** de interface, consumidor e docs; execução depende dos inputs
015/016 congelados e admissão de build/tipos/G5. FINAL Architect
`ses_e528b4f28ffeeKTchvF8BQYZK7` é desenho novo, não retrabalho. Nenhum código,
InProgress, teste executado ou QA PASS nesta chamada; coordenador despacha e controla
transições seguintes. Não é dependência da conclusão014 na origem.

## Story / Executor Assignment

Como mantenedor, quero validar contexto escalar e conjuntos em consumidor externo
do mesmo artefato, com docs fiéis ao recorte provado, para entregar a evolução sem
confundir teste de source com pacote instalável ou doctor com autorização geral.
Executor futuro integrador `@dev`, QA independente e coordenador único do registro.

## Fontes, baseline e dependências

- [Plano, §§5–8](../planning/rls-context-implementation-plan.md): **U4/U7** e docs;
  depende de [015](015-context-runtime.md) e [016](016-context-doctor.md), contratos
  congelados e provas de runtime/Nest/doctor **para execução/entrega**; autoria de
  interface/docs pode avançar a partir do desenho. A mesma entrega pode testar F1/F3 num
  freeze combinado, sem promessa de duas releases ou dispensa de nenhum milestone.
- Base de empacotamento: **snapshot014 COPIADO**, com seus runners/templates/
  contratos e limitações. [Story014](014-local-package-candidate.md) continua
  InProgress em outra sessão/árvore; não exigir que ela termine, promovê-la, alterar
  seu status, buscar patches na origem ou presumir suas falhas como aceitas.
- Workdir exclusivo `/workspace/operator/.local/share/opencode/worktree/a98b0a/rls-context`.
  Proveniência recebida: HEAD `e60e6e5` só README tracked, snapshot2076 sem mutação
  durante captura (branch atual feat/typed-rls-context; detached no desenho é
  histórico), manifest SHA-256
  `739e1234cd1eb716db267a749f5a5d34ddc669ba130c46dc66dc474302a19dae`.
  Untracked não é autorização para descartar/recriar conteúdo copiado.
- Reutilizar `packages/tenancy/scripts/run-consumer.mjs`, `run-example.mjs`, suporte
  `tests/support/installed-consumer.ts`, fixtures e guards014 **locais**, além do
  pipeline ADR0006/0007. Reconciliar condições do snapshot antes do despacho; se
  precisar correção de baseline014, identificar finding/path/impacto e corrigir
  sob ownership desta frente, sem pré-aprovar falha ou reabrir a outra sessão.
- **U0 congelado:** [ADR0009](../decisions/0009-typed-rls-context.md) e
  [desenho015](../implementation/015-context-design.md), §§2–9, fecham API/migração,
  output V2, limites, mensagens e File List. Essa é a spec executável validada pelo
  PO, sem presumir o path original ausente. Não há nova escolha arquitetural pendente.

## Milestones e rastreabilidade

| Milestone | Unidade | Requisitos e evidência |
| --- | --- | --- |
| M1 — F1 | U4 | R1–R4/R6/R8/R9: escalar, identidade, Nest, doctor organizacional e lacuna explícita |
| M2 — F3 | U7 | R1–R9: conjuntos, contexto composto, identidade protegida/V2 e regressão F1 |
| Freeze combinado | U4+U7 | Mesmo tgz/digest por todas as lanes da entrega, não duas releases presumidas |

Caso haja dois freezes por decisão posterior, cada candidato tem digest próprio e
matriz instalada própria; não misturar evidências entre digests. Neste recorte o
alvo é **uma entrega congelada combinada**, com casos M1 e M2 rastreáveis.

## Acceptance Criteria

- [x] **AC1 — Inputs e ownership reconciliados (R8/R9).** Integrador identifica
  inputs congelados015/016 e snapshot014 copiado (runners, templates, manifests,
  exports/bin, guards/receipts e contratos de relatório), com hashes e um writer
  por path. Distinguir baseline incompleta, regressão nova e falha de coleta; nada
  é falha pré-aprovada. Ajustes mínimos de scripts/metadata/exports ou correções
  identificadas ficam locais e rastreáveis, dentro da File List I; mudança de
  export/metadata/manifest fora dela exige delta exato do coordenador antes de
  escrever, não licença ampla de refactor. Sem alterar fontes014 da origem ou
  tratar seu status como dependência externa de entrega. Não usar placeholder tgz,
  receipt stale ou stub de runtime para admitir pack/execução.
- [x] **AC2 — Build e artefato fresco (R8/R9).** Pelo pipeline condicionado vigente,
  produzir ESM/declarations/exports/bin reais dos subpaths anunciados. Pack local
  privado gera `.tgz` e SHA-256/SHA-512/integrity, inventário/bytes/hashes dos inputs,
  sem output stale, symlink indevido, `.env`, segredo, fixture admin, node_modules
  ou paths privados. Conteúdo/exports/engines correspondem ao pacote testado; não
  publicar nem resolver nome/licença de release por inferência. Mudança de inputs
  invalida digest/receipts anteriores e exige nova evidência das lanes afetadas.
- [x] **AC3 — Consumidor externo estrito do mesmo tgz (R1–R5/R8/R9; M1+M2).**
  Instalar o artefato identificado em sandbox externo real, sem source/workspace/
  TS alias/symlink/node_modules herdado; registrar lock/integridade/pins/engines.
  Usar imports públicos root/drizzle/nest/cli conforme superfície anunciada. Tipos
  positivos e negativos cobrem dimensões/perfis escalares e UUID[], metadata,
  inferência select/relations/returning/raw/prepared/result e DI sync/async.
  **G4/G5 sem waiver**, consumidor instalado exige zero diagnósticos sob flags
  estritas; exatas7 da biblioteca não dispensam esse gate. Se tipos/build/exports
  bloquearem, reportar BLOCKED/experimental e não executar runtime sem sua admissão.
- [x] **AC4 — Runtime instalado F1 e F3 (R1–R5/R8/R9; M1+M2).** Mesmo tgz/digest
  observado nas lanes DI, HTTP loopback efêmero, SQL e exemplos. Principal autenticado,
  authorizer canônico e perfil autorizado demonstram identidade sem tenant fake,
  organização, organização+contas e sujeito quando requerido; legacy tenant continua
  pelo mesmo engine. Cross-org membership fica na aplicação com negativo próprio;
  vazio dependente nega antes de acquire e vazio independente não amplia acesso.
  Role/policies PostgreSQL reais provam A/B, CRUD/upsert, mudança de coluna protegida,
  raw/prepared/relações no mesmo tx, setup parcial sem callback, rollback/nesting e
  concorrência. `max:1` demonstra mesmo PID no reuse saudável; rollback no mesmo
  backend e descarte/replacement são evidências separadas. Não substituir prova de
  limpeza LOCAL pela troca de conexão nem counts por fatos causais de cada caso.
- [x] **AC5 — CLI instalado e cobertura não inflada (R6/R7/R8/R9; M1+M2).** Rodar
  bin instalado do mesmo digest, sem npx que baixe homônimo, com help/inventory/
  doctor e endpoint próprio. Exercitar V1/V2, Debian/gnu efetivamente suportado,
  organization_id, identidade protegida sem tenant, eq/memberOf/allOf e negativos
  representativos. Confrontar resultado/exits reais com captura/contraprovas016,
  sem usar declaração do inventário como prova. Registrar lacuna M1 antes de M2 e
  qualquer build/expressão unknown como unsupported/inconclusive, nunca conformant
  global por silêncio, classificação shared indevida ou universo oculto.
- [x] **AC6 — Exemplo e docs fiéis (R1–R9).** Exemplo executável instalado e snippets
  mostram bootstrap tipado, perfis, authorizer único, alegações versus valores,
  principal-only, arrays/vazio e migração explícita do legado ao mesmo engine.
  Demonstrar autenticação/membership não-prod, pool dedicado consumer-owned,
  shutdown, `tx.db`, writes explícitos e policies/constraints do consumidor. README,
  arquitetura, segurança, compatibilidade e contrato CLI distinguem implementado/
  executado/experimental/unsupported e quais builds/templates o doctor reconhece.
  Documentar limites numéricos U0, TOCTOU/revogação, chaves geridas/preflight,
  namespace/pool dedicado, erro sem valores, nesting/cleanup e COMMIT incerto.
  Não prometer SQL universal, sandbox hostil, revogação de handles, cancelamento
  SQL por HTTP abort, bypass/admin, proteção fora do DB ou ganho de performance.
  Snapshots/ADRs antigos não são reescritos para simular cobertura nova; casos do
  corpus só ganham estado executado com evidência correspondente.
  Exemplos/testes usam helper **privado** assertContextInventoryCoherence do
  desenho§5 em paths autorizados, mapeando tabela/operação a perfil estático da
  aplicação: GUC/tipo coerentes e toda dimensão consumida required (arrays deny).
  Negativos key/type/profile e binding opcional não passam. Não importar TS no CLI,
  selecionar perfil pelo JSON ou usar intenção coerente como prova do authorizer.
  Documentar parser allOf2–16 versus matcher inicial2/3, V1 schema1/V2 schema2,
  compatibilidade text/GUC/getter legados e ausência de override dos budgets novos.
- [x] **AC7 — Gates honestos e evidência por digest (R8/R9).** QA independente
  executa gates comuns uma vez no freeze combinado e lanes afetadas atuais, com
  ambiente/versões/argv/exits/logs/casos/limitações e digest por lane. Typecheck
  nativo da biblioteca conserva exit1 e multiconjunto **exatas7**, não tsc PASS;
  novos diagnósticos bloqueiam, emissão só ADR0006/0007. Doctor pg-only exige nativo0.
  Consumidor e G4/G5 não têm waiver. Falha de engine/infra/instalação/cleanup não
  vira skip/aprovação; dev/principal não duplicam gates antes do QA nem trocam
  dependência/pin/flag para produzir sucesso.
- [x] **AC8 — Privacidade, recursos e encerramento delimitados (R3/R8/R9).**
  Canários de principal/valores/conjuntos/SQL/DSN não vazam em stdout/erros/logs/tgz.
  A mesma execução encerra HTTP/clients/Pools/filhos e limpa fixtures/sandbox owned,
  verificando ausência de resíduos e preservando ownership incerto sem delete
  amplo. Reportar pendência se cleanup falhar; nenhum receipt completed falso.
  QA decide apenas esta entrega após fatos reais; coordenador atualiza015/016/017
  e seu registro sem autoaprovação. Não promover014 ou anunciar publicação/suporte
  geral com base em candidato experimental local.

## Tasks / Subtasks

- [x] **Design:** ADR0009/desenho015 integral e contratos015/016 conciliados;
  interface/migração, matriz F1/F3, limites e File List I§8 congelados para autoria.
- [x] **Admissão PO:** Draft conferido; AC1–8/dependências e ownership I validados
  para Draft → Ready, sem depender sessão014 original. Execução aguarda freeze de
  inputs, reconciliação/lease do coordenador e G5 estrito; não são aceites concluídos.
- [x] **Implementação de entrega:** adaptar fixtures/runner/exemplo ao contrato novo,
  com correções de baseline identificadas e sem dependências ou pins novos (AC1/2).
- [x] **Tests:** autorar positivos/negativos e observações independentes por caso;
  preservar guards reais/autoridade do tarball e mesma identidade por lane (AC3–5/8).
- [x] **Docs:** atualizar uso/migração/limites/compatibilidade/CLI e somente os estados
  comprovados do corpus, sem reinterpretar históricos (AC6).
- [x] **Freeze/QA:** fan-in015/016/017 estável, uma execução comum de gates por QA,
  lanes instaladas do mesmo digest e resolução rastreada de findings (AC7/8).
- [x] **Fechamento:** File List/checklists finais; coordenador faz transições após
  aceite independente e registra limites/pendências, sem promover014/publicar.

## Testing / CodeRabbit Integration / limites

Risco principal: pacote instalado divergir da fonte, falso gate por receipt/stub e
alegações de suporte indevidas. QA especializado em distribuição/consumidor real;
CodeRabbit, quando disponível no fluxo autorizado, é complementar e não substitui
zero diagnósticos G5 ou runtime instalado. Esta preparação não executa revisão.

Comandos **futuros pelo QA**, reaproveitando scripts existentes: `npm run lint`,
`npm run typecheck`, `npm test`, `npm run build` uma vez no freeze combinado;
`npm run test:sql`, `npm run test:http`, `npm run test:doctor`,
`npm run test:consumer`, `npm run test:example` conforme matriz/digest, sem duplicar
gates comuns por story. Pack/instalação só no pipeline admitido, em sandbox owned e
com cleanup. Reexecução exige finding/mudança relevante registrada; erro de parser/
coleta não exige replay quando logs brutos bastam. Nenhum desses comandos roda na
preparação; sem download/install/build/PG ou recursos criados nesta chamada.
Wrappers podem recompilar internamente: não são nova rodada por story. Usar receipt
fresco/lease serial; `test:example -- --artifact <tgz>` reutiliza artefato autorizado
pelo consumer. Coleta data T→QA anterior é etapa independente de preparação016,
não PASS transferido ou gate comum duplicado. G5 BLOCKED impede runtime instalado.

Preservar Node26.13.0, Drizzle1.0.0-rc.5 exato, pins atuais e `strict:true`,
`exactOptionalPropertyTypes:true`, `skipLibCheck:false`. Sem mysql2/driver extra,
override, downgrade, patch, shim, supressão ou waiver ampliado. Runners copiados
não tornam baseline014 aprovado; correções necessárias precisam de finding real.
Sem npm publish, upload, PR, push, tag, migrations em banco existente ou escrita
na origem. Nome/licença pública não são resolvidos por esta story.

## File List

**Fechamento conjunto e reconciliação editorial AC6:**
- `docs/qa/001-015-017-closure-review.md`
- `docs/qa/evidence/001-015-017-closure-review.json`
- `docs/qa/evidence/001-015-017-closure-review.mjs`
- `README.md`, `docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`
- `docs/planning/cli-contract.md`, `docs/implementation/014-local-package-candidate.md`
- `docs/implementation/017-external-consumer-peer-alignment.json` — consumidor, não novo artefato.
- `docs/stories/017-context-delivery.md`, `.aiox/integrated-execution.json`
O README hash-pinned do template do exemplo e o tgz permanecem inalterados.

**Adição autorizada — testes externos017, escopo concluído com QA r2:**
- [x] Falhas nativas/ACK do segundo/último setter no pacote instalado, com oracles
  independentes e cleanup verificado. Recorte de AC4/AC8, não aceite integral.
- `docs/qa/evidence/017-external-postgres-runner.mjs`
- `docs/qa/evidence/017-external-postgres-worker.mjs`
- `docs/qa/evidence/017-external-postgres-create-diagnostic.json`
- `docs/qa/evidence/017-external-postgres-provision-v1.tgz` (snapshot histórico)
- `docs/qa/evidence/017-external-postgres-qa-supervise-r2.mjs`
- `docs/qa/evidence/017-external-postgres-qa-run-r2.json`
- `docs/qa/evidence/017-external-postgres-validation-r2.json`
- `docs/qa/017-external-postgres-validation-r2.md`
- `docs/implementation/017-external-postgres-provision-fix.md`
Autoria, preflights e primeira QA permanecem preservados nos seus paths017
e no snapshot. Hashes/comandos/execuções e limites constam do parecer r2.

**Efetivamente escrito nesta preparação:**
- `docs/stories/017-context-delivery.md`

**File List congelada pelo desenho§8 e PO — I /017, E (existentes):** um writer por
path; outputs serializados pelo coordenador. Sem path novo ou wildcard autorizado.
Despacho fixa execução/parada; esta chamada só altera a story.
- `packages/tenancy/scripts/run-consumer.mjs`
- `packages/tenancy/scripts/run-example.mjs`
- `packages/tenancy/tests/support/installed-consumer.ts`
- `packages/tenancy/tests/package-content.test.ts`
- `packages/tenancy/tests/installed-consumer.integration.ts`
- `fixtures/consumers/core-only/src/main.ts`
- `fixtures/consumers/nest-esm/src/main.ts`
- `fixtures/consumers/nest-esm/src/contracts.types.ts`
- `examples/nest-http/src/main.ts`
- `examples/nest-http/README.md`
- `README.md`
- `docs/architecture.md`
- `docs/security.md`
- `docs/compatibility.md`
- `docs/planning/cli-contract.md`
- `docs/testing/verification-corpus.json`

Manifest/lock/tsconfig (incluindo fixtures/exemplo), base TS e verifier/pipeline009
são read-only; não há mudança estrutural necessária prevista. Finding demonstrado
de export/metadata/runner exige delta exato de ownership do coordenador **antes**
da escrita fora da lista, sem pins/deps novos. Não criar teste extra inexistente.
I só altera wrappers localmente no necessário para interfaces/receipts/fatos,
core-only/exports, readonly metadata e CLI schema2; não reescrever runners amplamente.

Source/runtime015 e CLI016 não são escrita desta frente. ADR0009/spec têm owner
Architect; relatórios de implementação/QA/receipts terão paths próprios definidos
no despacho, preservando antigos. `.aiox/rls-context-execution.json` é exclusivo do
coordenador; story014 e seus registros não mudam.

## Preparation Record / Change Log

| Data | Alteração | Execução / motivo |
| --- | --- | --- |
| 05/11/2026 | Draft inicial; nenhum AC executado | Mesma chamada SM/PO das três stories: preparar U4/U7/docs sobre snapshot014 copiado |
| 05/11/2026 | v0.1.1 — PO GO AUTORIA; Draft → Ready; AC1–8 e File List I congelados | Retomada por FINAL novo ADR0009/desenho015, não retrabalho; execução depende freeze/G5, zero código/gates/PG/agentes |

**Validação PO:** objetivo, rastreabilidade R1–R9, ACs verificáveis, segurança,
dependências e owners coerentes com plano/desenho completo. Nenhum bloqueador
estrutural de autoria; consumidor instalado continua podendo BLOCKED por zero
diagnósticos G5 não atingido, sem waiver/flexibilização ou fallback source. Não
depende do fechamento014 na origem. Ordem: autoria I com contrato congelado,
execução apenas após fan-in R/D/T/I, freeze/hashes e admissão; QA comum uma vez.
CodeRabbit não habilitado no core-config atual; revisão independente manual.

Uma atualização documental desta retomada teve patch recusado por contexto de
linha, sem alteração parcial; correção com contexto exato após conferência.
**Falha própria de edição**, sem nova validação/QA, finding de produto ou retrabalho
de prompt. Registros/ADR/desenho/source preservados; nenhuma execução de teste.

Memória consultada: **sim** — resumo conciliado do coordenador reaproveitado,
briefing/listagem read-only e busca dirigida; nenhum handoff consumido. Baseline
QA-C012 JSON `907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf`
é histórico do plano, não gate verde do snapshot014 nem destas capacidades. Uma
execução de preparação, somente leituras/estado Git/patch documental; zero execução
de runtime/QA, nenhum recurso criado ou cleanup pendente.
