---
story_id: "020"
depends_on: ["021"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["exact-types-patch", "filesystem-safety", "strict-native-clean", "same-tarball-installed", "independent-retained-emissions"]
preparation_readiness: "GO_IMPLEMENTATION_READY"
delivery_readiness: "QA_R2_APPROVED_LOCAL_PATCHED_CLEAN"
---

# 020 — Correção reproduzível dos quatro TS2420 do Drizzle RC.5

**Reconciliação documental — 07/11/2026:** a dependência CLI anteriormente019 é
agora a [story021](021-cli-expansion-x01.md). A renumeração evita colisão com
019/Observe da frente principal; status Done, QA e closures020 permanecem intactos.

## Status

Done

**Review → Done — coordenador, 07/11/2026:** Review conferido antes da transição;
parecer independente [QA R2](../qa/020-drizzle-rc5-types-patch-review-r2.md) lido
integralmente: **PASS local PATCHED/CLEAN, deliveryApproved=true**, nenhum finding
novo. Freeze38, hashes do parecer/JSON/logs/tgz e oito postimages reconferidos.
AC1–9 atendidos no recorte: lint/typecheck/tooling/test/build e ambas instalações
native0;21/21 tooling,1049/1049 units,152 instalados/64 X01/quatro faults reais.
ESM/CJS quatro TS2420→zero, negativos16+23+11 e flags rigorosas preservados.
Sem fallback ao waiver, alteração de runtime/pins ou dispensa de cleanup.
Não é upstream RC.5 corrigido sem receita, suporte geral/CJS da biblioteca ou
publicação. [Uso e fechamento](../implementation/020-types-patch-delivery.md).

### Histórico anterior — estados no momento de cada etapa

**InProgress → Review — coordenador:** autoria entregue nos dez paths permitidos;
hashes conferidos e freeze38 `96acfa9d070a3c9e6085225da1fb9a893059ff0523e49f948132b8e182b52585`.
Os oito preimages físicos continuam PRISTINE; nenhum gate ou aplicação autoral.
QA independente pendente, sem aprovação ou alegação CLEAN neste momento.

**QA R1 — FAIL; finding020-R1-01:** aplicação do helper e typecheck real do
workspace comprovaram PATCHED/CLEAN/native0, sem alteração além das oito
declarations. Tooling17/21 falhou porque os dois templates independentes incluíam
LF final ausente nos preimages. Safe stop, sem units/build/pacote instalado.
O coordenador removeu somente esses dois LF (correção mínima de testes, sem API
ou impacto de segurança), sem alterar helper, receita ou hashes normativos.
Inversão exata recompõe o hash R1;37/38 arquivos permanecem idênticos. Freeze R2
`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.
Sem execução autoral; revalidação independente pendente. Histórico R1 preservado.

**Ready → InProgress — coordenador:** Ready conferido antes do despacho;
implementação explicitamente autorizada pelo usuário e limitada ao ADR0013.
Um Dev é dono dos dez paths de código/tooling; QA independente executará após freeze.

**Draft → Ready — PO, 06/11/2026:** Draft lido e conferido antes da transição;
validação documental abaixo concluída por autorização expressa nesta preparação.
Pronto para despacho do Dev pelo coordenador, sem início de implementação ou
aprovação QA. As demais transições permanecem sob controle do coordenador.

## Story / autorização e precedência

Como mantenedor da biblioteca e de seus consumidores de teste, quero aplicar
explicitamente uma correção versionada das declarações RC.5, para eliminar os
quatro TS2420 com compilação estrita real, sem mudar o runtime ou ocultar erros.

O usuário pediu **“resolva e termine”**, escolheu **“Resolver os quatro TS2420”**
e autorizou diretamente **patch versionado e reproduzível somente dos typings de
`drizzle-orm@1.0.0-rc.5` no desenvolvimento e nas consumer fixtures**, sem alterar
JS/runtime nem relaxar TypeScript. Esta preparação também recebeu autorização
expressa para criar em Draft, validar como PO e transicionar a Ready, parando aí.
Não há autorização para commit, merge, push, PR, publicação, novos recursos
externos, novas dependências ou pins.

A arquitetura **já foi concluída antes desta preparação**, na sessão
`ses_e4c4d2e56ffeo5UHQC3JhDnHNL`; não há worker de arquitetura ativo segundo o
despacho do coordenador. O [ADR0013](../decisions/0013-drizzle-rc5-exact-optional-types-patch.md)
e o [design020](../implementation/020-types-patch-design.md), lidos integralmente,
são o contrato fechado. O ADR0013 substitui somente a proibição deste patch nas
orientações/ADRs anteriores: não apaga waivers, reclassifica resultados antigos
ou permite fallback para eles no caminho corrigido. Não repetir arquitetura,
investigação RLS/runtime ou QA histórica.

## Fontes, baseline e prerequisites

- Workdir exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
  Origem, frente018/consumidor externo e históricos são read-only; preservar evolução015–017.
- ADR0013 SHA256: `450e5d48009af867228825e2b7ca37366768a3f2eddad1564082bd7d542e668e`.
  Design020 SHA256: `f004f32beb437ca0a556e2f2db1dc9f200d4bc6ce62ecd6421f1592358fa4e9b`.
  Hashes conferidos nesta preparação; nenhuma dependência foi modificada.
- [Story021/CLI, antes019](021-cli-expansion-x01.md) **Done**, preservada. Reutilizar o
  [fechamento R8](../implementation/evidence/019-cli-expansion-closure-r8.json):
  1047 units,152 casos instalados/64 X01/quatro faults reais; doctor162/PG53 são
  provas R4 reutilizadas, não execuções desta story. Freeze R8
  `e5877ae48af4565060771f9dc929d77b98e33c89a06c474a2d699c192a5bae01`, tgz R8
  `9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`.
  O novo helper muda o pacote: R8 não certifica o futuro tgz020.
- Node26.13.0/npm11.20.0/TypeScript7.0.2/Nest12.3.3/Drizzle1.0.0-rc.5 e
  mysql2dev3.24.6 permanecem; pg/@types/pg8.23.1 permanecem. Sem novo driver/pin.
  `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false` continuam.
- Reutilizar documentação grounded-docs registrada no design §8: Drizzle RLS,
  TypeScript EOPT, Node26 fs e npm11 files. RC.5 não indexado: documentação genérica
  não prova seus bytes nem suporte. Dev consulta documentação adicional somente
  se necessária a API externa ainda não coberta; indisponibilidade exige comunicar
  e solicitar autorização, não substituição silenciosa pelo conhecimento do modelo.
- Coordenador reconcilia ownership/sessões e congela inputs antes do Dev e do QA;
  ele é o único escritor do ledger. Nenhum despacho/ledger é realizado aqui.

## Escopo fechado da transformação

Aplicar somente `campo?: T;` → `campo?: T | undefined;` dentro das interfaces abaixo,
com todos os preimages/postimages SHA256 **exatamente iguais à tabela normativa
do design §1**, sem aprender hashes da instalação nem overrides:

| Paths relativos ao root físico Drizzle | Interface/campos por arquivo | Edições |
| --- | --- | ---: |
| `pg-core/policies.d.ts`, `pg-core/policies.d.cts` | `PgPolicyConfig`: `as`, `for`, `to`, `using`, `withCheck` | 10 |
| `cockroach-core/policies.d.ts`, `cockroach-core/policies.d.cts` | `CockroachPolicyConfig`: mesmos cinco campos | 10 |
| `pg-core/roles.d.ts`, `pg-core/roles.d.cts` | `PgRoleConfig`: `createDb`, `createRole`, `inherit` | 6 |
| `cockroach-core/roles.d.ts`, `cockroach-core/roles.d.cts` | `CockroachRoleConfig`: `createDb`, `createRole` | 4 |

Total: **oito arquivos,15 campos lógicos,30 edições,7874→8234 bytes (+360)**.
Preservar todos os outros bytes, classes, `implements`, imports, comentários,
maps e posições de linhas. Admitir undefined explícito somente nesses campos;
não prometer suporte Cockroach, require/CJS da biblioteca ou novas capacidades.

## Acceptance Criteria

- [x] **AC1 — Receita e identidade exatas.** Helper standalone do design §2,
  somente built-ins Node, receita fechada `drizzle-rc5-eopt-v1`, sem imports de
  src/dist/compiler/runtime Drizzle. Validar manifest/lock e pacote físico:
  `drizzle-orm@1.0.0-rc.5`, URL e SRI exatos do ADR0013 §Integridade. Registrar
  upstream + recipe/helper SHA256 + oito postimages; SRI é do tarball original,
  não do patch. Não editar lock, manifest upstream ou versão para ocultar mutação.
- [x] **AC2 — Transformação/CLI fail closed.** `(--check | --apply)
  --project-root <absolute-local-root>` sem defaults, duplicatas, args desconhecidos
  ou descoberta de instalações. Oito preimages=PRISTINE, oito postimages=PATCHED;
  partial/unknown/drift/identidade ou resolução ambígua bloqueiam antes de escrever.
  Exatamente30 edições; aplicação idempotente sobre PATCHED sem reescrita. Check é
  read-only e pode reportar PRISTINE; admissão exige PATCHED, não só exit0. JSON,
  limites de leitura/schema e exits seguem integralmente design §2.
- [x] **AC3 — Integridade/ownership/cleanup.** Provar validações de symlinks,
  hardlinks, pais/FDs/ownership/identidades, `O_NOFOLLOW`, limite1MiB e lease
  exclusiva, staging, promoção, rollback e cleanup owned conforme design §2.
  Falhas concorrentes/injetadas preservam não zero e não removem recursos alheios;
  não emitir sucesso com cleanup incompleto. Crash pode deixar partial/lease:
  bloquear, não recuperar heurística ou automaticamente. Snapshot amplo antes/depois
  prova que só os oito arquivos mudaram; JS/CJS/maps/todos os demais permanecem
  idênticos, além dos oito runtime witnesses exatos do design §1.
- [x] **AC4 — Distribuição explícita e authority.** Incluir somente
  `compat/drizzle-rc5-exact-optional-types.mjs` adicional a `dist` em `files`,
  modo0644/origin `package-input`, snapshot e pack authority com hash independente
  pré-pack. Scanner valida também `.mjs` com allowlist built-ins. Helper é input,
  não output tsc/TSFILE; não aceitar stale/invented outputs. Sem novos exports,
  bin, dependências, pins, hooks/postinstall/prepare ou mutação automática de peer.
  Consumidor executa por path o helper do próprio tgz instalado, sem checkout.
- [x] **AC5 — G3/G5 CLEAN verdadeiro.** Installation, prepare/checkers full/target,
  emitter, receipts/freshness e validação independente exigem identidade PATCHED e
  **zero diagnósticos/native0**, sem fallback waiver. Preservar parser/oracles e
  hashes upstream `singlestore/*`. Em CLEAN, inclusive emissão local/instalada:
  `noEmitOnError:true`, strict/EOPTtrue/skipfalse; nenhum cast/shim/suppression,
  noCheck, filtro de diagnóstico ou troca de compiler. Core-only continua CLEAN
  e desacoplado, sem invocar helper ou exigir mysql2/Drizzle para root.
- [x] **AC6 — Contraprova compiler e limites de tipos.** Na mesma fixture física
  owned Nest/Drizzle, PRISTINE reproduz exatamente quatro TS2420 ESM (tuplas e
  multiplicidade), native1; PATCHED dá zero/native0 mantendo source/config/compiler/
  graph roots. Não despatchar workspace nem aplicar em fixture com symlink para
  node_modules compartilhado. Fixture `.cts` type-only/NodeNext prova resolução
  física dos quatro `.d.cts` e CLEAN; caracterizar baseline CJS real separadamente.
  Positivos undefined nos15 campos e negativos de boolean/SQL/enums/EOPT não
  alterado, bytes/recipe adulterados e CLEAN forjado devem ter oracle independente.
- [x] **AC7 — Regressões e evidência íntegra.** Preservar todos os negativos
  **16 locais +23 e11 instalados**, TS2578 e ciclos removed/repaired, sem editar
  fontes para eliminar verificações. Com baseline0, perturbações instaladas dão23
  ou11/native1, não27/15 nem soma das duas execuções. Preservar stderr/signal/
  truncamento bloqueadores, históricos de waiver e schema discriminado para R7/R8;
  CLEAN atual sem patch proof físico/recipe/helper/raw é rejeitado mesmo re-selado.
- [x] **AC8 — Mesmo novo tgz e finalização normal.** Consumer e example instalam
  normalmente fora do repo o **mesmo novo tgz**, aplicam após ci o helper instalado,
  verificam postimages/witnesses/manifest/lock e iniciam snapshots só após patch.
  Compilação/emissão próprias CLEAN/native0; todos os **152 casos existentes
  (77+75),64 X01 e quatro faults** preservados nos dois modos. Finalizam chamadas
  normais independentes `assertInstalledReport` e `checkRetainedEmissions`, entry/
  wrapper0, childExit0/groupEmpty e ausência física de resíduos próprios. Novo
  freeze/authority/receipts vinculam o patch; não reutilizar receipt/tgz R8.
- [x] **AC9 — Produto e comunicação preservados.** Source runtime e hashes dos
  membros dist root/Drizzle/Nest/CLI iguais a R8; helper/manifest justificam nova
  identidade do pacote, não mudança artificial de JS. Históricos R1–R8, ADRs
  anteriores, story019 Done e evolução015–017 intocados. Docs correntes explicam
  precedência, opt-in desenvolvimento/consumo, nova aplicação após cada ci, mapas
  não regenerados e limites de plataforma. Anunciar CLEAN só após QA independente,
  restrito ao recorte medido; não suporte universal ou autorização de publicação.

## Tasks / Subtasks e matriz de provas

- [x] **Preparação SM:** ler AGENTS/constitution/README e fontes fechadas; criar
  Draft com autorização, ACs, allowlist, prerequisites e plano QA.
- [x] **Validação PO:** conferir completude/rastreabilidade, registrar GO/NO-GO
  documental e transicionar Draft→Ready somente se não houver blocking gap real.
- [x] **Dev único sequencial — AC1–4:** implementar helper/receita, units owned,
  integração mínima de snapshot/authority e manifest/lint/test:tooling.
- [x] **Mesmo Dev — AC5–7:** integrar G3/G5 e proof independente; manter oracle
  histórico, negativos e otimização R8 `ownFields/ownField`; contraprova compiler
  focused dentro do teste tooling novo, com fixtures temporárias físicas próprias.
- [x] **Mesmo Dev — AC8–9:** completar evidências/documentação corrente e file list;
  entregar diff/hashes e limitações. Autor não roda gates nem aprova produto.
- [x] **QA independente, uma rodada por freeze:** revisar diff/ownership e executar
  design §7; conferir AC1–9, logs native, reports/emissões, mesmo tgz e cleanup.
- [x] **Coordenador após QA:** reconciliar ACs/checklist/file list/evidência e
  transições remanescentes, sem saltar `InProgress → Review → Done`.

AC1–3: units reais/faults de filesystem do design §5; AC4: archive/authority e
mutantes independentes; AC5–7: contraprova real + gates/negativos e retained
re-selados; AC8: duas instalações normais e validação final independente; AC9:
comparação de snapshots/hashes R8 e revisão documental. Nenhum checkbox aberto
acima representa resultado já executado.

## Testing — uma rodada QA, não execução autoral

Seguir **design §7 integralmente**, com Node26.13.0/npm11.20.0 físicos, freeze único,
raw/exit/identidade por comando, supervisor009 existente e cleanup OWNED na mesma
execução (finally, subprocessos encerrados, groupEmpty/ausência física verificada).
Cada linha é uma execução separada, não concatenar comandos:

```sh
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --check --project-root "$PWD"
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"
npm run lint
npm run typecheck
npm run test:tooling
npm test
npm run build
npm run test:consumer
npm run test:example -- --artifact /ABSOLUTE/PATH/TO/THE/SAME/NEW.tgz
```

Placeholder de artifact não é comando pronto nem segundo pack autorizado. Não há
flag `--authorized`; consumer não recebe args. `test:tooling` agrega ambos `.mjs`
e a contraprova focused, sem repetição individual; `npm test` já executa pretest.
Ambiente instalado hermético conforme design/R8: HOME/TMPDIR owned sob
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode`, PATH absoluto
pinado, sem PG/DATABASE_URL/NODE_OPTIONS/NODE_PATH/secrets herdados e sem afrouxar
`prepareInstalledEnvironment`. Somente descartáveis já autorizados; nenhum recurso
externo novo. Reusar doctor162/PG53 e não repetir suites locais DB sem mudança
runtime/finding de segurança. Se isso surgir, parar e reavaliar escopo, não ampliar
o patch silenciosamente. Nova rodada só por finding/código novo; falha de coleta/
parser é instrumentação, reanalisar raw válido antes de reexecutar.

## File List / ownership

**Real na preparação SM/PO:** somente esta story; autoria e fechamento posteriores
estão discriminados abaixo, sem reclassificar a preparação como implementação.

**File List real Dev — paths relativos a `packages/tenancy/`, derivados do
design §§2–5; não autoriza alterar runtime `src/**`:**

| Arquivo | Delta permitido |
| --- | --- |
| `compat/drizzle-rc5-exact-optional-types.mjs` (novo) | Helper standalone/receita fechada |
| `scripts/drizzle-rc5-types-patch.test.mjs` (novo) | Units/faults e contraprova compiler focused com temporários owned |
| `package.json` | files exato, compat no lint, novo teste em test:tooling; sem deps/exports/pins/hooks |
| `scripts/type-diagnostics.mjs` | Identidade corrigida/snapshot compat/CLEAN obrigatório |
| `scripts/compile-checked.mjs` | Prepare/emissão CLEAN estrita/receipts, negativos16 intactos |
| `scripts/checked-tooling.test.mjs` | Fixtures/oracles históricos e inputs compat, sem patch em symlink compartilhado |
| `scripts/run-consumer.mjs` | Captura/recheck de pack authority para membro compat fechado |
| `tests/support/installed-consumer.ts` | Archive/instalação/helper/proof/pins/snapshots/report necessários |
| `tests/installed-consumer.integration.ts` | Validador independente CLEAN/retained/patch proof e negativos intactos |
| `tests/package-content.test.ts` | Mutantes/authority/helper/proof, incluindo evidências re-seladas |

**File List real de arquitetura/coordenação/QA:**
ADR0013 e design020; esta story; `AGENTS.md`,
`README.md`, `docs/compatibility.md`, `docs/implementation/014-local-package-candidate.md`,
`docs/architecture.md`, `docs/implementation/020-types-patch-delivery.md`,
`docs/implementation/evidence/020-types-patch-closure-r2.json` e
`.aiox/integrated-execution.json`. Pareceres `docs/qa/020-drizzle-rc5-types-patch-review-r{1,2}.md`,
JSONs `docs/qa/evidence/020-drizzle-rc5-types-patch-r{1,2}.json` e evidências/receipts/
preimages/diffs/logs/manifests/tgz em `docs/qa/evidence/020-drizzle-rc5-types-patch/r{1,2}/`.
R1 e R8 imutáveis. ADR0013/design020 são snapshots da decisão anterior ao código,
com hashes normativos preservados, não relatórios de execução.

Não editar design/ADR0013 para adequar implementação, locks, configs rigorosas,
templates hash-pinned, origens018/consumidor externo, archives/receipts R1–R8, story019 ou
fontes de negativos. Necessidade fora da allowlist exige explicar gap e obter
emenda explícita antes de escrever. Nenhum artefato adicional de framework.

## CodeRabbit Integration

Não executado nem integração remota autorizada. Reutilizar desenho concluído;
review independente QA cobre filesystem, integridade, tipos e finalização. Não
criar novo gate cosmético, framework ou serviço para cumprir esta seção.

## Validação PO / registro de execução

**GO documental — pronto para implementação; zero blocking gaps identificados.**
PO atuou sequencialmente após SM, nesta mesma execução, sem subagente. Esta é
validação de prontidão da story, **não julgamento QA da entrega pelo autor**.

- [x] Autorização direta rastreada ao ADR0013; arquitetura concluída antes do Draft,
  dois documentos finais lidos/hashados, sem decisão nova ou redescoberta.
- [x] Dependência019 Done conferida; R8 reaproveitado com seus limites, sem tratá-lo
  como prova do novo pacote ou apagar os resultados native1/native2 históricos.
- [x] AC1–3 derivados do ADR0013 e design §§1–2/5: oito paths/30 campos, hashes
  normativos, identidade fechada, idempotência/fail closed, ownership/cleanup.
- [x] AC4–5 derivados do design §§3–4: helper input explícito no tgz, authority/
  snapshot, G3/G5 CLEAN real e noEmitOnErrortrue, sem fallback ou nova API runtime.
- [x] AC6–8 derivados do design §5: mesma fixture pristine4→patched0, `.d.cts`
  type-only separado, negativos16/23/11,152 casos/64 X01/quatro faults e finalização
  normal independente. Oracles físicos/compilers não substituídos por reports.
- [x] AC9 e restrições derivados do design §§6–8: runtime/históricos preservados,
  documentação opt-in e após ci, sem suporte universal ou autorização remota.
- [x] Tasks, allowlist e provas suficientes para um Dev sequencial; QA independente
  única rodada, comandos §7, Node26/temp/supervisor009/cleanup explícitos. Autor
  não executa gates. Escopo não requer novos artefatos de framework.
- [x] Status Draft observado antes da transição autorizada a Ready. Implementação,
  QA e conclusão continuam pendentes; parar e devolver ao coordenador.

**Pendências de execução, não gaps de prontidão:** implementar, congelar nova
identidade e obter toda a evidência CLEAN/cleanup via QA independente. Licença/
publicação e compatibilidade geral continuam fora deste recorte.

- Execução única documental SM→PO, motivo: preparação necessária para código020
  após desenho final recebido. Sem subagentes, nova arquitetura, npm/compiler/
  testes/lint/build, patch aplicado, node_modules escrito ou ledger alterado.
- Memória consultada: **sim** — resumo do coordenador, briefing/handoff-list e
  query focal; reutilizados ADR0010 (por que quatro erros) e fechamento R8.
  Handoffs do coordenador/outras frentes não consumidos; não retomar sessão ativa.
- Docs externas: sem consulta nova nesta preparação documental; proveniência
  herdada do design indicada em prerequisites, não suporte/teste novo.
- Duas leituras auxiliares inexistentes (`/workspace/operator/RTK.md` e task
  `create-next-story.md`) são **falhas próprias de localização**, não findings do
  produto. Sem recriar framework; estrutura da story local e fontes fechadas
  bastam para esta preparação expressamente delimitada.
- Últimos gates históricos reutilizados apenas como baseline, não PASS020:
  lint R8 `77d486092f5ab2eba9f4fb09c1db4a62e8e1ee84283566e0d4cdb6820f7ab016`;
  test R8 `4d67a4bd808145982709f238270b7f4556d1b297379e86c4268ae2a368c4279e`.
  Typecheck R8 native1/quatro TS2420 e emitter native2 continuam históricos.
- Parada desta entrega: **Ready após validação PO**, devolver path/SHA256 e gaps
  reais ao coordenador. Não iniciar Dev, QA, handoff novo ou recursos de teste.

## Histórico de status

1. **Draft criado — SM, 06/11/2026:** arquivo antes inexistente conferido; escopo
   derivado da autorização e dos finais Architect. Nenhum código implementado.
2. **Validação PO — 06/11/2026:** Draft integralmente revisado contra ADR0013 e
   design020; GO documental, sem blocking gap, sem aprovação de produto.
3. **Draft → Ready — PO, 06/11/2026:** estado anterior conferido por leitura;
    transição expressamente autorizada, apenas depois da validação acima. STOP.
4. **Ready → InProgress — coordenador:** despacho do único Dev após GO documental.
5. **InProgress → Review — coordenador:** autoria/freeze conferidos, sem gates autorais.
6. **Review → Done — coordenador, 07/11/2026:** QA R2 independente PASS, AC1–9,
   checklist/File List/proveniência e documentação reconciliados, sem rerun.
