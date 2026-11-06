---
story_id: "009"
depends_on: ["002", "007", "008"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["strict-type-diagnostics", "negative-type-fixtures", "engine-install-build-review"]
---

# 009 — Bootstrap integrado e contrato tipado do executor

## Status

Done

**Fechamento pelo coordenador, após QA-A independente:**
[`009-010-lint-delta-review.md`](../qa/009-010-lint-delta-review.md),
**PASS_ENTREGA_CONDICIONADA_AO_WAIVER**. Lint0/zero warnings,445/445 testes raiz,
19 cleanup +9 cenários de sinais (29 registros com parent), build/exports locais
frescos e cleanup auditados. QA-A-LINT-01 fechado por hash; evidência
`5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
O typecheck permanece **native1/exatamente sete tuplas aceitas; não strict PASS**.
Não aprova executor011/Nest012/G4/G5 ou consumidor instalado. Sem novo gate nesta
transição; baselines e verdict reconferidos. Os parágrafos seguintes são históricos.

**Estado vigente do componente runner:** revisão independente
[`009-runner-final-review.md`](../qa/009-runner-final-review.md),
**COMPONENT_ACCEPTED_BY_HASH / 9 de 9 regressões**. Os findings
SEC009-RUNNER-SIGNAL-01 e REG009-STALE-RECEIPT-01 estão resolvidos no runner
`3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496`.
Este aceite não é Done009, QA-A global ou G3 integral; gates globais aguardam
o freeze coordenado de todos os inputs. O texto abaixo preserva o histórico.

Reaberta pelo coordenador após finding independente HIGH
**SEC009-RUNNER-SIGNAL-01**: SIGTERM pode deixar runtime/suíte detached vivos,
recibo e lease preservados. Relatório:
`docs/qa/009-bootstrap-static-review.md`. O Review anterior e os resultados
focais permanecem históricos; gates compartilhados bloqueados até correção.

Fase D submetida novamente a Review após correção e provas próprias; não é
fechamento do HIGH por QA. Cleanup confirmado às 23:05:51.826Z, 45 PIDs/13 grupos
próprios ausentes e TMP removido. QA independente e liberação da coordenação
continuam necessários antes de gates compartilhados.

Dev009 mantém ownership dos scripts `run-tests.mjs` e `compile-checked.mjs` para
remediação; nenhum outro autor os edita. Executor distinto de regressão recebe
somente `packages/tenancy/scripts/runner-signals.test.mjs`,
`docs/implementation/009-runner-signals-tests.md` e evidência própria
`docs/implementation/evidence/009-runner-signals-tests.json`. O QA final será
distinto dos autores. Testes usam snapshots próprios, nunca outputs compartilhados.

## Story / Executor Assignment

Como mantenedor, quero instalar o alvo autorizado e verificar o contrato público
do executor com inferência real, para implementar SQL sem fingir compilação verde.
Executor `@dev`; Architect somente para os pontos concretos abaixo; QA independente
do autor, em rodada consolidada com 010. Autorização de implementação recebida;
esta preparação não executa código. Etapas 1–2; U00/U01/U08 inicial, F04/F13/F14.

## Contexto e fontes

- [Plano de waves](../planning/integrated-execution-waves.md), §§3–6: ownership,
  emissão e gates. 010 pode escrever arquivos disjuntos em paralelo, mas depende
  desta instalação para usar pg no host. 006 está em QA separado, não editá-la.
- [Arquitetura, §§5/8](../architecture.md): `TenantDatabase<TRelations>` e ESM;
  core privado em `src/context/tenant-scope.ts` permanece independente de ORM/Nest.
- [ADR 0004](../decisions/0004-drizzle-rc5-target.md) e
  [ADR 0005](../decisions/0005-g3-known-types-waiver.md): RC.5 exata, waiver limitado.
- [006, §3](../implementation/006-drizzle-rc5-validation.md): candidata adaptada RQBv2
  e snapshots como insumo, não produto implementado nem aprovação integral.
- Decisão de emissão fechada por Architect nesta execução:
  [ADR 0006](../decisions/0006-waiver-aware-artifact-emission.md) e
  [contrato para Dev009](../implementation/009-emission-design.md). Checagem integral
  e exit nativo preservados; emissão isolada condicionada à allowlist exata e
  validação de inputs/outputs. Parecer não é QA, G3 integral ou waiver de G4/G5.

## Acceptance Criteria

Atualização de autorização pelo coordenador, posterior ao blocker009B: o usuário
escolheu “Aceitar quatro TS2420”. [ADR0007](../decisions/0007-g3-four-ts2420-waiver.md)
amplia somente a allowlist exata para sete tuplas (3 TS2307 + 4 TS2420). Aplicar
essa supersessão pontual aos AC4/5 e ao ADR0006; controles e exits permanecem,
novos erros bloqueiam, lint não é dispensado e G4/G5 continuam sem waiver.

1. **Dependências reproduzíveis.** No Node 26.13.0/npm declarado, instalar normalmente
   `drizzle-orm@1.0.0-rc.5` exato e selecionar versões concretas de `pg`/`@types/pg`
   por engines/APIs/types documentadas. Registrar consulta/versão/integridade/lock;
   confirmar `npm ci --engine-strict` em cópia limpa com scripts normais e sem
   overrides/ignore-engines/ignore-scripts como prova final. Root/workspace privados,
   website fora do workspace. Drizzle peer pinado exato e dev pin exato; pg/peers
   não prometem ranges não testados. Não instalar Nest ainda nem mysql2/driver extra.
2. **Contrato executor, sem executor fake.** Expor tipos no subpath `/drizzle`, não
   no core root: `TenantDatabase<TRelations extends AnyRelations>`, transaction com
   access explícito, callback `NodePgTransaction<TRelations>` + metadata canônica
   read-only, resultado inferido e options do subset público PostgreSQL. Sem
   `any`/casts que apaguem inferência, DB arbitrário/custom cache ou run/bypass/pool
   expostos como tenant-aware. Opções de factory com Pool dedicado + relations e
   authorizer/tenantIdType/settingKey são tipadas; implementação real só em 011.
3. **Inferência e controles negativos reais.** Fixtures da API distribuível testam
   select/insert/returning, raw parametrizado, `defineRelations`/RQBv2 e resultado
   genérico/metadata. Controles rejeitam coluna/relação/valor inválido, resultado
   incompatível, metadata mutável e API sem access; positivos não aceitam `any`
   inferido. Verificar diagnósticos intencionais e controle mutado sem o erro deve
   falhar; `@ts-expect-error` só em fixture negativa, nunca supressão de dependência.
4. **Gate honesto.** Capturar compiler argv/config/version/exit e todos os diagnósticos.
   Comparar somente as três tuplas exatas path/posição/TS2307/mensagem do ADR 0005
   e versão RC.5. Paths normalizados somente contra raiz real conhecida. Separar
   aceitos/novos; erro novo/mesma contagem em outro path/coluna/mensagem, outra versão,
   TS2578, saída truncada/não parseável ou falha de processo bloqueiam. Negativos
   persistentes testam cada caso e a classificação sem converter exit tsc em zero.
   `npm run typecheck` continua não zero quando tsc não zero; zero locais não é G3 PASS.
5. **Emissão decidida antes de alterar tooling.** Architect ratifica factory/subpath,
   options e mecanismo de emissão diante de `noEmitOnError:true` atual. Preservar
   strict/skipLibCheck e diagnósticos/exits nativos de teste/build; separar emissão
   autorizada/classificação de aprovação de compilação. Não usar noCheck, transpile-only,
   shim, patch, relaxamento silencioso ou dist stale. Sem mecanismo permitido,
   registrar BLOCKED antes de criar falsos artifacts. Artefatos devem vincular os
   inputs frescos/diagnósticos; falha fora da allowlist nunca alimenta runtime/pack.
6. **Integração mínima de tooling.** Scripts de diagnóstico/emissão/execução explícita
   preservam testes core e harness/corpus, testes não zero e limpeza confinada com
   recusa de symlink. Preparar comandos `test:rls-fixtures`, `test:sql`, `test:http`
   e `test:doctor` apontando às lanes exatas planejadas; lane ausente falha claramente,
   não skip/stub verde. Runner não perde suites existentes. Root gates continuam
   reais; quando pretest/build não completarem, registrar e executar runtime somente
   sobre emissão fresca aprovada, em comando separado com resultado próprio.
7. **Evidência e entrega.** Registrar pins/engines, inferências/negativos, outputs,
   hashes, erros aceitos/novos, exits e política de emissão, sem segredos de configs
   pessoais/npm. Testes/falhas de scripts encerram filhos e limpam só temporários
   próprios; confirmar ausência de resíduos. Entregar handoff para pg/010 somente
   após instalação/config congeladas, sem autorizar teste DB contra target externo.
   G3 parcial não vira G4/G5 ou suporte. Checklist/File List e submissão Review reais.

## Tasks / Subtasks

- [x] Conferir baseline/006 e ratificar pontos de emissão/API com Architect (AC2/5; ADR0006 e aceite posterior ADR0007 aplicados).
- [x] Selecionar pins pg/types e reconciliar manifests/lock com install normal (AC1; fase A, sem QA).
- [x] Criar contrato `/drizzle` e fixtures positivas/negativas (AC2/3; evidência focal, revisão integrada pendente).
- [x] Implementar classificação exata, testes adversos e comandos honestos (AC4–6; sete tuplas, exits nativos preservados).
- [x] Congelar instalação; coordenar 010 sem limpar outputs em paralelo (AC7; lock preservado, nenhum lease compartilhado usado).
- [x] Entregar relatório/gates/hashes/cleanup e solicitar QA-A (AC7; gates raiz/lane DB deliberadamente não executados pelo autor, comandos entregues ao coordenador).
- [x] Remediar SEC009-RUNNER-SIGNAL-01 com supervisão assíncrona, lease aguardado,
  revogação própria e canaries reais de sinais/descendentes; faseD com hashes,
  evidências e cleanup. QA independente final continua pendente.
- [x] Entregar remediação autoral de QA-A-LINT-01 no driver de sinais e helper
  privado de cleanup; 19 contraprovas novas autoradas, execução independente do
  novo freeze pendente. O aceite histórico9/9 não é resultado desse driver novo.
- [x] Receber QA-A delta independente do freeze atual: lint0,445/445, MJS19+9,
  build/exports e limpeza; fechar QA-A-LINT-01 sem ampliar o waiver de tipos.

## Dev Notes / Testing

Fontes de verdade: arquivos atuais e snapshots RC citados; não usar assinatura antiga
`NodePgTransaction<TSchema>` nem `drizzle(client,{schema})` da 0.45.4. Public factory
RC será `drizzle({client,relations})`. Não alterar core internals para contornar tipos.
Nome interno atual `@rls-drizzle/tenancy-internal` continua privado.

Comandos esperados na implementação/QA, um por execução com saída/exit preservados:

```sh
node --version
npm --version
npm ci --engine-strict
npm run lint
npm run typecheck
npm test
npm run build
node packages/tenancy/scripts/type-diagnostics.mjs
node packages/tenancy/scripts/run-tests.mjs
```

O script novo de diagnósticos usa configs reais estritas; sua saída distingue
classificação de compilerExit. O último comando só roda após emissão fresca aprovada,
não é substituto silencioso para `npm test` que falhou. QA executa gates comuns uma
vez no fan-in 009+010; não executar DB nesta story. `npm ci` é coordenado/exclusivo.

## File List

Efetivamente criados/alterados até a fase A:

- `packages/tenancy/package.json` — somente peers/devDependencies exatos.
- `package-lock.json` — reconciliação via install normal.
- `docs/stories/009-integrated-bootstrap-types.md` — InProgress/checklist/record parcial.
- `docs/implementation/009-integrated-bootstrap-types.md` — relatório e handoff parcial.
- `docs/implementation/evidence/009-bootstrap-types.json` — evidências focais.

Fase B: também criados `packages/tenancy/src/drizzle/contracts.ts`,
`packages/tenancy/src/drizzle/index.ts`, `packages/tenancy/tests/executor-contract.types.ts`
e `packages/tenancy/tsconfig.types.json`; modificados `packages/tenancy/tsconfig.json`,
`packages/tenancy/tsconfig.test.json` e o manifest do pacote (somente subpath adicional;
scripts originais restaurados após blocker). Relatório/evidência/story receberam
registro B, preservando A. Contratos/fixtures ainda não aprovados; helpers/lanes não
implementados. Root `package.json`, lock e base preservados nesta fase.

Allowlist **planejada** restante (não significa arquivos já implementados):

Fase C: lista abaixo efetivamente implementada, exceto `package-lock.json` e
`tsconfig.build.json`, preservados nesta fase. Root `package.json` ganhou aliases;
os quatro scripts, os dois testes TS de tooling e o bootstrap `.mjs` foram criados/
atualizados. Contratos/configs/fixture parcial B foram preservados e comprovados em
snapshot próprio; correções `void` da coordenação mantidas. Relatório/evidência têm
seções C novas sem reescrever A/B. Nenhum arquivo010/013/core/QA/canônico alterado.

- `package.json`
- `package-lock.json`
- `packages/tenancy/package.json`
- `packages/tenancy/tsconfig.json`
- `packages/tenancy/tsconfig.test.json`
- `packages/tenancy/tsconfig.build.json`
- `packages/tenancy/tsconfig.types.json`
- `packages/tenancy/scripts/type-diagnostics.mjs`
- `packages/tenancy/scripts/compile-checked.mjs`
- `packages/tenancy/scripts/run-tests.mjs`
- `packages/tenancy/src/drizzle/contracts.ts`
- `packages/tenancy/src/drizzle/index.ts`
- `packages/tenancy/tests/executor-contract.types.ts`
- `packages/tenancy/tests/type-diagnostics.test.ts`
- `packages/tenancy/tests/tooling.test.ts` — adaptar contratos de tooling ao ADR0006,
  preservando negativos de stale output, zero suites, symlinks e cleanup.
- `packages/tenancy/scripts/checked-tooling.test.mjs` — testes bootstrap do pipeline
  em Node/ESM, independentes de uma admissão previamente correta.
- `docs/implementation/009-integrated-bootstrap-types.md`
- `docs/implementation/evidence/009-bootstrap-types.json`

Owner único de manifests/lock/config/scripts nesta wave: integrador `@dev` desta
story. Não tocar arquivos 010, root tsconfig.base/.nvmrc/.npmrc, core ou QA.
Novas dependências/arquivos fora da lista exigem realocação antes de editar.

Entregues por realocação explícita para a remediação QA-A-LINT-01:

- `packages/tenancy/scripts/runner-signals.test.mjs` — driver atualizado, sem
  alteração de `run-tests.mjs`/`compile-checked.mjs`.
- `packages/tenancy/scripts/runner-cleanup.mjs` — helper privado dos testes.
- `packages/tenancy/scripts/runner-cleanup.test.mjs` — 19 contraprovas autoradas.
- `docs/implementation/009-runner-cleanup-fix.md`
- `docs/implementation/evidence/009-runner-cleanup-fix.json`

QA-A anterior:415/415 e build local sob waiver, mas CONCERNS por lint.
[`009-010-integrated-review.md`](../qa/009-010-integrated-review.md) conserva essa
evidência. Nova revisão independente do delta em execução, sem Done antecipado.

Fase D altera somente `scripts/run-tests.mjs`, `scripts/compile-checked.mjs` e
`scripts/checked-tooling.test.mjs` sob `packages/tenancy/`, além deste record e
relatório/evidência009. Nenhum arquivo de regressão independente,010/013/12 ou
`type-diagnostics.mjs` modificado. Instrumentos canary somente no TMP próprio,
preservados no archive D antes de cleanup.

## CodeRabbit Integration

**Disabled / não executado:** habilitação ausente no core-config e Git ausente.
Revisão manual independente de tipos/engines/exits; não simular CodeRabbit PASS.

## Validação de preparação — SM / PO

- SM (2026-11-04): objetivo, fontes, AC1–7, tarefas, arquivos e riscos suficientes;
  sem implementar API ou aprovar decisão arquitetural por texto.
- PO (2026-11-04): **GO de preparação**, 9/10, confiança alta no recorte; Draft →
  Ready. Pré-requisitos 002/007/008 Done; ratificação pontual AC5 integra a primeira
  tarefa e bloqueia alteração de emissão até ser resolvida. Sem QA/compatibilidade.
- Template adaptado ao formato numérico local e à solicitação direta; executor
  distinto do QA. Sem épico/ClickUp artificial ou loop CLI.

## Dev Agent Record / QA Results

### @dev Dex — REG009-STALE-RECEIPT-01, candidato local para Review

- Review → InProgress para tratar o novo finding independente de recibo stale.
  Escopo exclusivo: runner, compiler somente se necessário, relatório/evidência
  novos `009-stale-receipt-fix`; sem alterar autoria independente ou arquivos011/013.
- Reaproveitada a prova independente de sinais8/9; não repetir os quatro sinais.
  Revogador agora estabelecido antes de verifyReceipt, sob lease próprio e vinculado
  à evidência/token do pacote; ownership incerto falha e preserva objetos foreign.
- Prova autoral8/8: stale input/output revogados, lease/recibo foreign genuíno e
  symlinks preservados, nenhuma suíte inválida iniciada. Nove preparações novas:
  full1/alvo1/emissor2/wrapper0, sete exatos/strict/EOPT e negativos16+16, não PASS.
- Runner frozen `3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496`;
  compiler inalterado `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588`.
- Entregas/file list desta remediação: `packages/tenancy/scripts/run-tests.mjs`,
  `docs/implementation/009-stale-receipt-fix.md`,
  `docs/implementation/evidence/009-stale-receipt-fix.json` e este record/status.
  Nenhum `009-bootstrap-types*`, teste independente, manifest/lock/config ou 011/013 alterado.
- Cleanup na mesma execução: TMP próprio removido, 17 PIDs/PGIDs diretos conhecidos
  ausentes, zero resíduos por path, leases A/B ausentes. Sem DB/gates raiz/install,
  recursos compartilhados, spawn de agentes ou MCP midtask. Memória consultada:
  sim, resumo do coordenador; nenhum novo waiver.
- InProgress → Review após candidato focal; QA-A independente e fan-in pendentes.
  Não Done, não autoaprovação, não fechamento dos findings por autoria.

### @dev Dex — fase A, 2026-11-04

- Ready → InProgress após conferir estado e autorização. Escopo limitado a AC1 e
  levantamento de contratos; código/API/emissão não iniciados.
- Drizzle `1.0.0-rc.5`, pg/types `8.23.1` pinados exatos como peer/dev. Install real,
  ci limpo engine-strict/scripts normais, npm ls nas duas árvores e import ESM/SQL
  gerado sem DB: nove comandos focais, todos exit 0; sem gates lint/types/test/build.
- Node alvo via binário absoluto `26.13.0`, npm `11.20.0`; shell inicial `24.21.0`
  detectado antes de qualquer instalação. Ambiente npm isolado sem configs pessoais.
- Lock SHA-256 `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`;
  manifest workspace `f2b0437ce38df0891f49adf20cfc3d0910bf2c6dc8982c192a1069f5a195d7b1`.
- Relatório/evidência acima distinguem instalação de gates; root/core/website/configs
  e scripts preservados. Insumo `PgTransactionConfig.snapshot` registrado, não adotado.
- Handoff de instalação para coordenação/010; sem liberar DB externo ou outputs
  compartilhados. Fase B depende de Architect concluído; sem ler arquivos em escrita,
  polling, spawn ou loop CLI. AC2–7 restantes e QA-A pendentes; sem Review/Done.
- Memória consultada: sim (`Nortrez/rls-drizzle`, briefing/handoff-list/query e resumo
  recebido); waiver ADR0005 reaproveitado, não reinterpretado como G3 PASS ou G4/G5.
- Cleanup conferido: temporário exclusivo removido, ausência e zero filhos residuais
  verificados; confronto focal de outputs/hashes contra raw state exit 0, não gate.
  Nenhuma falha de instalação ou retrabalho de prompt. CI limpo exigido por AC1;
  duas verificações ls cobrem árvores distintas, não repetição de QA.

### @dev Dex — fase B, parada técnica

- Motivo novo: conclusão independente de ADR0006/desenho; ambos e story atual lidos
  integralmente. Contexto da conversa/memória reaproveitado, sem novo handoff MCP
  midtask, spawn ou reinstalação.
- Contrato `/drizzle` type-only e fixtures/configs preparados parcialmente; sem
  executor fake, root/core exports alterados ou opção snapshot. Scripts originais
  preservados no handoff; tooling novo não implementado.
- Caracterização TS7 isolada: checker exit 1, emissor exit 2 com três TS2307 na
  fixture mínima; quatro artifacts apenas temporários, não produto/compilação verde.
- Snapshot focal de contrato com configs herdadas: exit 1 e **sete upstream**, sendo
  quatro TS2420 novos (policies/roles pg e cockroach), fora do waiver; **BLOCKED**.
  `exactOptionalPropertyTypes:true`/strict/skipLibCheck/base mantidos. Não houve
  emissão do produto, gate raiz ou validação da autoria 010 ainda em paralelo.
- Asserts/negativos e subpath preparados não equivalem a AC2/3 aprovado; controles
  contrafactuais, classifier/emissão/recibos/lanes/bootstrap e QA-A continuam pendentes.
- Relatório e `phaseB` da evidência contêm diagnóstico integral, logs comprimidos
  sem perda/hash verificado, inputs/hashes, limites e cleanup. Lock fase A inalterado;
  nenhum lease/output compartilhado usado. Story permanece InProgress, não Review.
- Atualização superveniente incorporada: 010 autoria congelada, 013 CLI offline em
  escrita; arquivos 013 não lidos. Freeze de todos os writers exigido pelo coordenador
  antes de preparação/gates/outputs compartilhados; não é retrabalho de prompt.
- Cleanup B confirmado às 20:13:50.860Z: logs contra raw records, hashes e scripts
  originais conferidos, exit 0; temporário removido/ausência verificada, zero filhos.
  Nenhum lease/output compartilhado foi adquirido; instalação permaneceu disponível.
- Correção própria: payload de evidência incompleto substituído/conferido antes de
  entregar; uma operação de edição interrompida pelo transporte foi repetida com
  sucesso. Nenhuma repetição de instalação/gates para buscar aprovação.

### @dev Dex — fase C, Review

- Nova autorização explícita “Aceitar quatro TS2420” lida no ADR0007; allowlist
  exata agora sete, multiline/path/posição/código/identidade/decl hashes rigorosos.
  AGENTS/story/desenho atuais e QA parcial relidos; sem reinstalação ou novo waiver.
- Type gate, preparação estrita com staging/lease/recibos e runner receipt-aware
  implementados; lane ausente falha. Typecheck mantém native1; emissor TS7 native2
  não vira strict PASS quando wrappers operacionais retornam0 sob waiver.
- Dez testes bootstrap persistentes, seleção focal por finalidade/finding, mais
  contraprovas reais de 16 directives removidas e 16 erros reparados/TS2578, todos
  com oracles locais distintos da allowlist upstream. Lint focal final exit0.
- Snapshot final conhecido: checkers1/emissores2/wrappers0, runtime3/3; 9 JS test,
  24 arquivos build, 5739 inputs hashados estáveis. Consumer de declarations via
  diretório alcançou barrel distribuível, native1/sete aceitos, sem mapping source;
  não equivale a tgz/G5 ou grafo integral009+010+013.
- Helpers invalidam artifacts/recibos stale, recusam symlinks/targets arbitrários,
  preservam oracles002 (zero suítes, renames, quatro arquivos obsoletos e sentinelas).
  Ownership/lease/cleanup falho bloqueia, sem apagar recurso alheio.
- Ledger no relatório registra falhas próprias (mutação de teste malformada,
  zero-dir, lint, cache do teste e NODE_TEST_CONTEXT) e suas correções/reiterações;
  nenhum assert removido, prompt refeito ou gate raiz repetido.
- Sem ler os dois arquivos010 em apply, preparar outputs compartilhados, DB ou
  gates raiz. Código009 congelado para fan-in do coordenador; QA-A executará rodada
  independente após freeze de todos os writers. G3 parcial; G4/G5 sem waiver.
- Memória consultada: sim, reuso da conversa/ADRs/QA. Handoff MCP midtask não criado;
  cleanup próprio confirmado às 22:33:35.781Z, exit0: archives/17 hashes/recibos e
  igualdade das fontes focais conferidos, temporário removido e ausência/zero filhos
  verificados; leases compartilhados não adquiridos. InProgress → Review,
  **não Done nem aprovação própria**.

### @dev Dex — fase D, remediação do HIGH

- Finding independente `SEC009-RUNNER-SIGNAL-01` tratado sem reclassificar C.
  Runner usa spawn assíncrono, handlers antes do lease, encaminhamento SIGINT/TERM,
  teardown limitado do grupo com escalada e confirmação de ausência. Descendentes
  resistentes cobertos no grupo; escape de grupo/session fora do contrato POSIX.
- `leaseAsync` aguarda work/teardown, confere inode/dev/token e não segue/remove
  foreign/symlink. Teardown não comprovado conserva lease e falha. Abort revoga
  somente recibo próprio; sucesso mantém verificação antes/depois do runtime.
- Duas admissões no snapshot do mesmo canary (mudança concreta de preservação de
  exit): checkers1/emissor2/wrapper0, sete exatos e contraprovas16+16. Reuso do
  recibo de fixture entre asserts documentado; sem compilar negativos por assert.
- 14/14 casos iniciais +4/4 finais (inclui uma preparação), startup143 sem runtime,
  async lease final1/1 e lint focal0. Exits130/143/124/7/1/0 e escalada reais;
  concorrente EEXIST durante teardown, mutação de fonte bloqueada e foreign
  receipt/lease preservados. Sem falhas próprias D; ajuste de exit é finding local.
- Fonte final congelada nos hashes da faseD. Classificador/lock/base/contrato e
  auditoriaC reutilizados; snapshots D não são programa integrado. Teste async final
  tem asserts adicionais executados no checkout após preparar snapshot, diferença
  de hash explicitada; não alegar que foram compilados/rodados no canary.
- Gates raiz/DB/install/ci/outputs compartilhados não executados, nenhum agente
  delegado ou MCP midtask. Relatório/evidência D e cleanup próprios entregues;
  submissão apenas a Review, QA final distinto dos autores permanece obrigatório.
- Memória consultada: sim, checkpoint/conversa/ADR0007 e raw QA C reaproveitados.
- Cleanup D verificado às 23:05:51.826Z, exit0: 45 PIDs e 13 grupos conhecidos
  ausentes, lease/recibo sem resíduos, TMP próprio removido. Archive D de 1946684
  bytes validado, A/B/C preservados; nenhum recurso/output compartilhado adquirido.
  InProgress → Review, sem QA PASS/Done.

QA parcial independente anterior: `docs/qa/009-type-blocker-review.md`, histórico
de blocker/lint antes do aceite/correções, não revisão final da implementação C.
QA-A final continua pendente; nenhum verdict de QA foi atribuído pelo autor.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft com AC e ownership para bootstrap integrado | @sm |
| 2026-11-04 | 1.0.1 | Validação PO de preparação GO; Draft → Ready, sem QA | @po |
| 2026-11-04 | 1.1.0 | Fase A AC1: pins/install/ci e levantamento; Ready → InProgress, handoff parcial sem gates/QA | @dev |
| 2026-11-04 | 1.2.0 | Fase B parcial e BLOCKED: quatro TS2420 adicionais na configuração herdada; sem ampliar waiver/emissão/gates | @dev |
| 2026-11-04 | 1.3.0 | Fase C após aceite ADR0007: tooling/contraprovas/emissão condicionada, evidências focais e submissão Review para QA-A | @dev |
| 2026-11-04 | 1.4.0 | Fase D: SEC009-RUNNER-SIGNAL-01, supervisor POSIX/leaseAsync e provas focais, candidato congelado para nova Review independente | @dev |
| 2026-11-05 | 1.5.0 | QA-A delta independente PASS condicionado ao waiver exato; lint0/445/29/build, Review → Done; native1 não strict PASS e G4/G5 pendentes | Coordenador |
