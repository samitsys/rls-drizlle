---
story_id: "022"
depends_on: ["015", "020", "021"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["authorized-runtime-contract", "private-nest-registration", "postgres-js-feasibility", "strict-native-clean", "independent-exports-and-peers", "same-tarball-composition"]
preparation_readiness: "GO_CONDITIONAL_B0_B5_EXACT_PATCH_THEN_B3_T_B3_R_COMPOSITION"
delivery_readiness: "DONE_SCOPED_LOCAL_EXPERIMENTAL_B0_B5_FROZEN_QA_R6"
---

# 022 — Preparação mínima comum do core e congelamento B0–B5

## Status

Done

**Review → Done — coordenador, após [QA R6 independente PASS](../qa/022-shared-core-review-r6.md):**
`deliveryApproved=true`, zero findings novos, cinco gates comuns native0,
tooling29/29, units2187/2187 e consumer81/81 +example75/75 pelo mesmo tgz físico novo.
44 inputs e inventário156 reconferidos sem drift; artefato/parecer/hashes vinculados
no [fechamento](../implementation/evidence/022-core-closure.json). Cleanup owned
confirmado. SQL/HTTP R5 e focais B3 retidos por análise de impacto identificada,
não reexecutados/rebatizados na R6; G4 global não é automatizado pelo native0 scoped.
Freeze B0–B5 registra21 fontes comuns e política de reabertura por finding/teste.
Não é X02 completo, implementação X03–X05, suporte geral ou release. Sem commit,
merge, push, PR, publicação ou consumidor externo. Fechamento somente documental, sem rerun.

**QA R5 — FAIL; remediação candidata R6, 07/11/2026:**
[parecer R5](../qa/022-shared-core-review-r5.md): F022-R4-01 resolvido, gates
comuns/SQL scoped/HTTP native0, units2187/2187. Primeiro negativo instalado produz
TS2741 para `principal` ausente, mas seus dois oracles esperavam TS2345. Corrigido
somente esse literal nos dois validators; statement, diretiva, demais códigos e
produção preservados. Restauração R5 native0, nove negativos ainda não medidos.
[Inputs R6](../implementation/evidence/022-composite-r6-freeze.json):44/156, dois
arquivos mudados. Nova QA deve concluir consumidor/exemplo pelo mesmo tgz; SQL/HTTP
R5 podem ser retidos somente com análise de impacto explícita, não receipts antigos.

**Fechamento SQL authored — candidato R5, 07/11/2026:** Dev entregou os três
arquivos de §13.5; hashes conferidos pelo coordenador. Reconstrução estática do
runner anterior reproduziu seu SHA R4: corpos SQL preservados, alteração restrita
a import/witnesses/fechamento. Classifier puro e contraprovas independentes não
foram executados pelo autor. [Inputs R5](../implementation/evidence/022-composite-r5-freeze.json):44
paths efetivos, inventário156; writers encerrados para nova QA independente.
F022-R4-01 só será fechado pelo aceite dessa revisão; sem freeze final ou Done.

**F022-R4-01 — contrato reconciliado, implementação delimitada admitida:**
Architect fechou [§13 do desenho](../implementation/022-shared-core-design.md#13-f022-r4-01--fechamento-do-corpus-sql-não-aprovação-g4-global)
e ADR0014. Native0 será scoped ao corpus executado, exigindo multiconjuntos exatos,
roles/oracles/balanceamento/ausências; `complete:false` e obrigações históricas
permanecem separados de aprovação G4. Coordenador atribui ao Dev somente runner
(fechamento/witnesses), classifier privado e testes negativos de §13.5. Sem gates
do autor, sem nova operação SQL ou alteração de produção. QA independente e análise
de preservação histórica continuam obrigatórias antes de qualquer conclusão.

**QA R4 — BLOCKED, 07/11/2026:**
[parecer R4](../qa/022-shared-core-review-r4.md): cinco gates comuns native0,
tooling29/29 e units1217/1217. SQL full executou as assertions sem primary/cleanup,
com prova022 nas duas imagens, mas terminou native1 pelo fechamento histórico do
runner; receipt revogado corretamente. HTTP/instalações não iniciados. F022-R4-01
voltou ao Architect para reconciliar obrigações/proveniência e contrato de aceite;
nenhuma alteração de exit, supressão de pendências ou nova QA autorizada por esta
nota. Review e AC8 pendentes; R1–R4 não são reclassificados.

**QA R3 — FAIL; remediação candidata R4, 07/11/2026:**
[parecer R3](../qa/022-shared-core-review-r3.md): lint/typecheck0, tooling29/29,
units1216/1217; oracle022 confundiu a chave JSON `"from"` com import. Parser do
oracle agora exclui keyword precedida por quote, preservando `from'...'` compacto;
contraprovas cobrem JSON formatado, imports compactos autorizados e extra/proibido.
Helper/receita/produção não alterados, negativos antigos mantidos. [Inputs R4](../implementation/evidence/022-composite-r4-freeze.json):42
paths efetivos, inventário154, somente dois arquivos mudados desde R3. Correção
authored, sem gate do autor; Review e ACs pendentes mantidos.

**QA R2 — FAIL; remediação candidata R3, 07/11/2026:**
[parecer R2](../qa/022-shared-core-review-r2.md) confirmou findings R1 resolvidos:
lint0, typecheck CLEAN/native0, CJS atual0/nove negativos individuais preservados.
Tooling26/29 falhou por uma mesma causa: allowlist de build ainda limitada a quatro
exports. [Desenho §12](../implementation/022-shared-core-design.md#12-reconciliação-de-allowlist--finding-f022-r2-01)
reconcilia a allowlist **antes da escrita**: somente entrada literal de `/context`
em `compile-checked.mjs` e cinco contraprovas no loop tooling existente. Nenhuma
flag/receipt/bin/ownership afrouxado. [Inputs R3](../implementation/evidence/022-composite-r3-freeze.json):42
paths efetivos e inventário154; correção authored, nova QA necessária. Review mantido.

**QA R1 — FAIL; remediação candidata R2, 07/11/2026:**
[parecer independente](../qa/022-shared-core-review.md): dois TS2345 no validator
instalado e três warnings de lint; demais lanes não iniciadas, sem tgz/SQL/install.
Coordenador corrigiu somente três arquivos de testes (narrowing, `void` em
expressões negativas e uso do alias type-only CJS), sem remover negativos ou
alterar produção. [Inputs R2](../implementation/evidence/022-composite-r2-freeze.json)
derivam do manifesto R1 com três overrides explícitos; novo inventário154 e41
inputs efetivos. Correção **authored**, ainda não aceita pela QA. Review mantido.

**InProgress → Review — 07/11/2026, coordenador:** entregas de runtime/Nest/B5
e B4 recebidas, seus hashes conferidos e writers encerrados. Composição recurso→pg
adicionada ao corpus source e ao worker instalado via Nest, sem alterar executor;
I-CONTEXT mantém seus17 cenários e acrescenta `resource-sql-equality` (18 no candidato022).
Snapshot de autoria: `../implementation/evidence/022-composite-r1-freeze.json`,41
inputs explícitos e inventário de154 paths; não é freeze final de contratos ou PASS.
Gates não foram antecipados pelo autor; QA independente do composto é o próximo passo.

**Continuidade técnica — 07/11/2026:** helper0226/6, ESM/CJS native0 e18
negativos individuais pós-patch medidos; imagens exatas recuperadas e B3-R R6
compiler0/runtime0 nos dois modos de prepare, com cleanup completo. ACK
transacional individual opaco/lost-ACK não medido, sem claim de adapter ou suporte.
Composição B0–B5 em autoria por writers de escopo separado; novo corpus recurso→pg
authored e pendente de execução. [Entrega/proveniência](../implementation/022-shared-core-delivery.md).
Nenhum gate global, QA composta ou freeze concluído; ACs permanecem unchecked.

**Histórico PO — continuidade InProgress, 07/11/2026: GO condicionado B0–B5.** Estado
InProgress conferido; nenhuma regressão de status ou nova Draft. Após o finding
native, o usuário autorizou **“Autorizar patch mínimo”**, e o Architect fechou o
adendo vigente do [ADR0014](../decisions/0014-shared-core-foundation.md) e do
[desenho022 §11](../implementation/022-shared-core-design.md#11-adendo-vigente--finding-b3-t-e-patch-mínimo-autorizado),
lidos nesta continuidade. Admitidos helper separado, provas e pack wiring exatos;
native0 ESM/CJS pós-patch e negativos continuam **pendentes**. Dev pode concluir a
preparação B0–B5 na sequência técnica abaixo, sem novas admissões administrativas
entre passos bem-sucedidos. Não é liberação antecipada de produção, QA ou freeze;
todos os ACs de entrega permanecem unchecked.

**Histórico — bloqueio B3-T anterior à autorização do patch, 07/11/2026:** o
[probe isolado](../implementation/022-b3-type-probe.md) mediu native1 com um novo
TS2344 em `drizzle-orm/postgres-js/session.d.ts:34:30`, zero erros locais e zero
TS2420 antigos. Core/manifests/lock da worktree intactos; sandbox e processos owned
limpos. Sem B3-R, composição ou gates completos naquele momento. O bloqueio foi
devolvido à decisão humana; esse **FAIL original permanece preservado**, não
convertido em PASS pela autorização ou por eventual resultado pós-patch.

**Ready → InProgress — 07/11/2026, coordenador:** admissão PO focal conferida;
iniciada somente a medição B3-T mínima em sandbox owned. Sem liberação de código
do core, composição Nest, SQL ou gates completos. Parar após evidência native e
cleanup; erro novo exige decisão antes de prosseguir.

**PO — Draft → Ready, 07/11/2026: GO focal limitado a B3-T isolado.** Draft
conferido antes da transição; [ADR0014](../decisions/0014-shared-core-foundation.md)
e [desenho022](../implementation/022-shared-core-design.md) finais lidos
integralmente. Contratos fechados documentalmente, **não freeze nem viabilidade
comprovada**. A admissão permite somente a medição native mínima em sandbox owned
descrita abaixo, antes do corpus completo de tipos do desenho. Não libera B0/B1/B2,
B3-R, B4/B5 de produção, SQL, gates caros ou mudança de manifest/lock da worktree.
Todos os ACs permanecem unchecked. `Ready → InProgress` e execução pertencem ao
coordenador após reconciliação de ownership/ledger; não ocorreram nesta admissão.

**Criação SM/PO — 07/11/2026:** somente Draft; nenhum AC implementado ou aprovado.
Na criação, contratos finais dependiam do Architect, em **ADR0014** e
`docs/implementation/022-shared-core-design.md`, então pendentes. O PO poderia
validar e transicionar a Ready somente depois desse fechamento. Ordem obrigatória:
`Draft → Ready → InProgress → Review → Done`, conferindo o estado antes de cada
transição. A execução de criação terminou em Draft, sem implementação ou QA.

## Story e autorização

Como mantenedor da biblioteca, quero concluir uma única preparação mínima das
fronteiras comuns, para que extensões autorizadas possam usar contratos estáveis
sem reescrever o executor pg, duplicar autorização ou criar um kernel genérico.

O usuário confirmou **“Preparar uma vez, congelar”** e **“Consolidar mínima”** e,
posteriormente, solicitou **“conclua o core”**. A solicitação atual autoriza a
preparação comum **B0–B5**, incluindo a composição relevante e o probe focal,
condicionada ao desenho e à admissão PO. Não autoriza implementar integralmente
X02, promover X03–X05, escolher seus vendors ou publicar a biblioteca.

A autorização posterior **“Autorizar patch mínimo”** permite somente alterar
`TSQL extends Sql,` para `TSQL extends Sql | TransactionSql,` uma vez em cada uma
das duas declarations RC.5 `postgres-js/session.d.ts` e `session.d.cts`, por helper
novo explícito. Substitui pontualmente a proibição dessa correção na admissão
anterior; não amplia020, não é waiver, mudança JS/pin/flags ou autorização de
adapter X02 completo. A admissão vigente abaixo governa a continuidade.

O [plano compartilhado](../planning/x02-x05-shared-foundation-plan.md) e o
[inventário de impacto](../planning/x02-x05-feature-impact.tsv) são as fontes de
escopo B0–B5. Suas restrições a código/composição descrevem a autorização anterior,
somente documental; a solicitação posterior acima permite esta preparação, sem
apagar o histórico nem dispensar seus requisitos de segurança e evidência.

## Baseline, dependências e precedência

- Cwd exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
  Há WIP de CLI020/021, tooling, documentação e evidência: não descartar,
  sobrescrever em bloco ou tratar untracked como descartável.
- [015](015-context-runtime.md), com evolução016–017 integrada: preservar contratos
  legados/contextuais, captura canônica, dimensões, budgets e negativos.
- **Dependência de 018/registro Nest privado e 019/accessors Observe removida
  do `depends_on`, 11/11/2026, a pedido do usuário.** O código real dessas
  duas stories (da "frente principal/main") nunca esteve presente nem
  acessível neste repositório/worktree; confirmado por busca exaustiva
  (nenhum outro worktree Git, nenhum branch remoto além de `main`, diretórios
  de worktree OpenCode mencionados em versões anteriores deste texto
  verificados vazios). Manter o front-matter apontando para uma dependência
  fisicamente inacessível não refletia o estado real do projeto. Esta
  remoção **não invalida** a entrega022 (Done, QA R6 PASS) nem qualquer
  story posterior (023–034): nenhuma delas jamais consumiu código de 018/019
  fisicamente — toda a composição real construída nesta worktree (`src/nest/`,
  `src/drizzle/`, `src/postgres-js/` etc.) foi autorada independentemente.
  As stories018/019 continuam existindo como registro histórico/documental
  da frente principal (`018-private-nest-registration.md`,
  `019-observe-method-accessors.md`, [índice de identidades](README.md)),
  mas deixam de ser tratadas como dependência formal pendente desta story.
- [020](020-drizzle-rc5-types-patch.md) e [021/CLI](021-cli-expansion-x01.md)
  estão Done nos recortes locais documentados. CLI é021;019 permanece Observe.
  Não renumerar stories, ADRs ou evidências.
- [ADR0013](../decisions/0013-drizzle-rc5-exact-optional-types-patch.md) e receita020
  continuam vigentes: patch explícito, reproduzível, restrito às oito declarations,
  sem postinstall, alteração JS/CJS/maps ou fallback silencioso ao waiver.
- Preservar pins: Drizzle **`1.0.0-rc.5`**, Node **26.13.0**, TypeScript **7.0.2**,
  pg/@types/pg **8.23.1**, mysql2 dev **3.24.6**, Nest **12.3.3**.
  `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false` e negativos
  permanecem. RC.5 é prerelease, não promessa de suporte geral.
- ADR0014 selecionou **`postgres@4.1.0` exato**, engines **>=18**, para dev/probe
  opcional, não suporte. A primeira medição ficou isolada; a continuidade admite
  agora o pin dev e lock correspondente na worktree, conforme desenho §§8/11,
  sem peer/export/adapter postgres.js. Nest **12.3.3** permanece a base aceita;
 12.4.0 observado não exige nem autoriza atualização como condição de avanço.
  Não usar latest/range flutuante
  nem declarar compatibilidade por engines ou documentação apenas.
- QA020 R2/freeze38 (`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`)
  é a última referência verde PATCHED/CLEAN reutilizada nesta preparação documental;
  não certifica a futura composição022. QA das partes não se soma como PASS composto.

## Admissão PO vigente — patch mínimo e sequência técnica B0–B5

### Receita e precedência restritas

O finding confirmado é **TS2344 session.d.ts:34:30**, native1, zero erros locais e
zero TS2420 com020 PATCHED. Relatório e36 arquivos brutos de
`docs/implementation/evidence/022-b3-types/` permanecem históricos. Repetir B3-T
após o patch tem motivo novo **finding + correção explicitamente autorizada**;
não repetir o FAIL original, pesquisa de versões ou diagnóstico sem mudança.

Contrato normativo: desenho §11.2–11.4, receita
`drizzle-rc5-postgres-js-session-v1`, SHA256 canônico
`de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`.
Os únicos targets físicos autorizados, relativos a `node_modules/drizzle-orm/`:

| Target | Before bytes / SHA256 | After bytes / SHA256 |
| --- | --- | --- |
| `postgres-js/session.d.ts` | 2528 / `a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b` | 2545 / `985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1` |
| `postgres-js/session.d.cts` | 2539 / `33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f` | 2556 / `a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164` |

Uma ocorrência na linha18 por arquivo, +17 bytes cada; nenhum outro generic,
import, LF/encoding, JS/CJS/map ou dado Drizzle é alterado pelo helper novo.
Os oito witnesses runtime/bytes/hashes são os **exatos** da tabela §11.2, com
oracle independente. Não aceitar transformação sobre arquivo desconhecido.
`drizzle(client)` continua exigindo **Sql root**: a união da sessão interna não
transforma TransactionSql/ReservedSql em Sql nem autoriza casts, ISql universal,
shim/augmentation, supressão ou relaxamento de flags.

Helper020 original **imutável**: SHA256
`5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`, receita
`4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`.
Preservar seus testes e oito postimages. Helper novo standalone não importa ou
executa020; ambos usam sequencialmente a mesma lease física, sem remoção de lease
alheia. Aplicação só explícita por helper novo, nunca edição manual/postinstall.

### GO encadeado, sem novo ciclo PO a cada sucesso técnico

1. **Dev — helper/provas B3-T pós-patch primeiro.** Implementar helper novo e seus
   testes focais, corpus/configs ESM/CJS e extensões delimitadas de distribuição/
   tooling do adendo. Aplicar020 e depois022 explicitamente nas instalações owned
   dev/probe com postgres4.1.0; inspect confirma ambos PATCHED. Medir native0/zero
   diagnósticos nos dois grafos públicos, com `--showConfig`, `--listFiles`, after
   hashes, inferência Equal/NotAny e os nove negativos por módulo de §11.5, cada
   expect-error retirado/restaurado com erro local próprio e retorno a native0.
   Preservar todos os negativos015–020. Helper receipt não substitui compiler.
2. **Somente os dois CLEAN + negativos corretos liberam B3-R real owned.** Executar
   lane focal pública com role/oracle reais, conexão bound, autorização antes da
   transação, preflight/LOCAL/ACK SELECT, A/B/empty/spoof/divergência, CRUD/raw/
   prepared, savepoints seriais, rollback/erro capturado, reuse e faults de conexão/
   setter/COMMIT diferido, conforme §§5/11.5. Cleanup/drain/root.end e ausência de
   sessões/grupos/container owned devem ser verificados na mesma execução.
3. **Viabilidade runtime comprovada libera produção composta B0–B5.** Compor os
   deltas018/019 pertinentes e implementar `/context`, seam Nest privado, exports/
   inspector e boundaries conforme allowlist §§8/11, preservando pg, CLI e WIP.
   Nenhum novo pedido PO é necessário se os critérios anteriores passaram e o
   escopo não mudou; coordenador registra evidência/ownership e avanço no ledger.
4. **Entrega congelada → QA independente uma vez por snapshot.** Autor não roda o
   conjunto global antes da QA: lint/typecheck/tooling/units/build, pg legado+
   contextual/HTTP e consumidor+exemplo pelo **mesmo tgz novo** permanecem obrigatórios.
   Snapshot/receipt fresco e validação independente dos dois helpers. QA pode reter
   focais anteriores só com análise explícita de inputs/deps/receita/corpus não
   afetados; alteração pertinente exige nova focal, não replay indiscriminado.
   Só aceite independente permite Review→Done e freeze dos contratos.

**STOP real mantido:** qualquer diagnóstico novo/persistente, negativo enfraquecido,
identidade/receita divergente ou falha real de isolamento, integridade ou cleanup
interrompe o avanço dependente e volta consolidado ao coordenador/usuário. Sem
waiver, ampliação de patch, troca de pin ou workaround no core. Falha de coleta é
instrumentação: preservar/analisar brutos antes de repetir produto.

BEGIN/COMMIT/ROLLBACK têm ACK individual público **opaco**; settlement, estado SQL
e oracle são provas distintas. Janela lost-ACK não sincronizada permanece **não
medida**, não PASS, sem claim de recuperação/exactly-once; conforme §11.5, não
bloqueia por si esta preparação nem exige campanha artificial. Erro de COMMIT não
promete rollback posterior. Limites não dispensam isolamento/integridade/cleanup.

### Empacotamento e estados físicos

Empacotar agora o helper novo ao lado de020: `package.files` exatamente
`["dist","compat/drizzle-rc5-exact-optional-types.mjs","compat/drizzle-rc5-postgres-js-types.mjs"]`.
Sem export/bin/peer novo para compat ou postgres.js. Authority/snapshot/inspector
usam os dois paths literais e recipe oracle independente, sem aprender aprovação
do manifest/tgz. Extensões permitidas são somente as de §11.4/11.6, não rewrite014.
Com postgres4.1.0 presente, exigir022 PATCHED e020 PATCHED; sem driver nos
consumidores atuais, medir022 PRISTINE/NOT_REQUIRED quando for esse o estado,
não inventar aplicação nem adicionar driver para fabricar prova. Receita/helper
novo é validado como membro em ambas as instalações do mesmo tgz mesmo sem apply.

**F022-NAME resolvido no adendo:** novos testes022 são
`context-public-runtime.test.ts` e `context-public-runtime.types.ts`.
`context-runtime.test.ts` é corpus015 preservado, não arquivo novo nem alvo de
overwrite. Se os destinos novos passarem a existir por outro trabalho, reconciliar
ownership antes de editar; não repetir probes por essa reconciliação documental.

## Histórico — admissão focal anterior, executada e superada pontualmente

O contrato abaixo registra a admissão do diagnóstico original, já concluído com
native1. Previsões e proibições de patch ali são históricas; a autorização e a
sequência vigentes acima substituem somente esse recorte, sem reclassificar FAIL.

**GO operacional restrito.** ADR0014/desenho §5 identificaram por leitura que
`PostgresJsSession<TSQL extends Sql>` em RC.5 recebe `TransactionSql`, enquanto
postgres4.1.0 declara `TransactionSql extends ISql`. **TS2344 é previsto, ainda não
medido**; o conjunto de diagnósticos permanece desconhecido. A receita020 não cobre
essa declaration. Confirmar o conflito público instalado primeiro evita alterar a
base/lock ou escrever o corpus completo sobre um pin inviável.

A proposta do coordenador é consistente com o critério parar-first e o escopo
humano B0–B5. Esta admissão restringe operacionalmente o primeiro passo dos §§5/8
do desenho: **substitui, somente nesta medição preliminar, instalação/arquivos na
worktree por sandbox isolado**. Não altera contratos Architect, não é waiver nem
dispensa do B3-T completo ou de sua inferência/negativos.

### Contrato da única execução futura admitida

1. Coordenador identifica runId/runDir owned isolado sob
   `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`, reconcilia
   ownership e registra `Ready → InProgress` antes de despachar. Não compartilhar
   node_modules/store mutável nem usar symlink para instalação da worktree.
2. Instalar **no scratch apenas** `postgres@4.1.0`,
   `drizzle-orm@1.0.0-rc.5`, `typescript@7.0.2`, `mysql2@3.24.6` e
   `@types/node@26.6.6`, pins exatos, sob Node26.13.0. Retenção de identidade,
   manifest/lock e integridade dessa instalação é evidência, não edição dos arquivos
   homônimos da worktree. Não procurar versões alternativas ou adicionar peers
   para mascarar diagnósticos; dependências faltantes inesperadas exigem relato.
3. Copiar o helper020 autorizado para o runDir com hash de origem e aplicar
   **explicitamente** somente à instalação scratch. Reter saída, identidade RC.5,
   receita/helper e estado PATCHED confirmado; sem ampliação do patch ou fallback
   waiver. Usar docs por versão já registradas no desenho, consultar grounded-docs
   para API externa adicional não coberta; indisponibilidade deve ser comunicada.
4. Manter fonte mínima de imports **públicos** de `postgres` e
   `drizzle-orm/postgres-js`, sem deep import de `session.d.ts` para fabricar o
   conflito. Fonte e config próprias no runDir; flags rigorosas compatíveis com
   a base, obrigatoriamente `strict:true`, `exactOptionalPropertyTypes:true`,
   `skipLibCheck:false`, `noEmit:true`. Não escrever os arquivos de probe previstos
   na worktree, nem implementar runtime/probe SQL ou executar fonte contra banco.
5. Executar compiler exato instalado no scratch, reter stdout/stderr/exit **nativos**,
   `--showConfig` e `--listFiles`, flags efetivas, grafo público alcançado e todos os
   diagnósticos com paths/linhas/códigos/mensagens, sem filtro de erros. Hashes de
   fontes/config/helper/manifest/lock e logs ligam a evidência ao runDir. Falha de
   setup/grafo/patch é falha de instrumentação, não confirmação do TS2344 previsto.
6. Verificar que sources/manifests/lock/deps da worktree permaneceram inalterados
   por esta execução, sem reset ou restauração destrutiva de WIP. Na mesma execução,
   remover scratch de instalação e outputs transitórios apenas por ownership e
   verificar ausência de resíduos; reter config/fontes do diagnóstico, identidades,
   hashes e logs brutos no runDir de evidência. Falha de cleanup deve ser relatada,
   não convertida em sucesso. **Nenhum DB, container ou recurso remoto.**

**Allowlist fechada desta etapa:** scratch owned e evidência bruta/config/fontes
de diagnóstico no runDir; `docs/implementation/022-b3-type-probe.md` como relato
do **coordenador**; `.aiox/integrated-execution.json` somente pelo coordenador.
Nesta admissão SM/PO, a única escrita é esta story. Nenhum `packages/**`, fonte de
produção/teste da worktree, manifest/lock raiz ou do package, checker/config base,
helper020 original, docs Architect ou instalação da worktree pode ser alterado.

### Critério de parada e significado do resultado

- Diagnóstico novo confirmado no grafo instalado → **STOP**: reter brutos e
  reportar ao coordenador/usuário para decisão humana. Não executar composição,
  SQL/B3-R ou gates caros para redescobri-lo. Proibidos waiver, skipLibCheck,
  supressão, cast de client/tx, shim/augmentation, patch ampliado ou troca de pin.
- CLEAN/native0 nesse import mínimo → reter evidência que contradiz a previsão e
  **parar também**: não prova tipos/inferência finais, isolamento ou lifecycle.
  Coordenador deve admitir explicitamente o B3-T completo do desenho (corpus de
  positivos/negativos) antes de B3-R; este GO não permite avanço automático.
- Falha de instalação/instrumentação ou grafo não demonstrado → resultado
  inconclusivo, parar e relatar sem alegar bug confirmado. Reusar brutos suficientes
  antes de rerun; não abrir caça a versões.
- A leitura read-only do coordenador indica v3 estável **3.4.9**, cujo
  `TransactionSql` também estende `ISql`; `ReservedSql` estende `Sql` nessa tag.
  Isso é pendência de avaliação, **não alternativa v3 comprovada ou autorização
  para instalar/trocar o pin**. Se o conflito for medido, levar a decisão humana
  com o resultado exato, sem afirmar que v4 é o único candidato possível.

### Finding PO de allowlist — reconciliação antes do Dev completo

O desenho §8 chama `packages/tenancy/tests/context-runtime.test.ts` de novo,
mas o arquivo **já existe**, confirmado nesta leitura, com corpus015. Não é
finding de runtime. Antes de admitir implementação completa, reconciliar com
Architect/coordenador: acrescentar casos delimitados preservando o corpus ou
escolher `context-public-runtime.test.ts` como novo arquivo. Nenhuma dessas opções
é alteração de source autorizada aqui; não sobrescrever o arquivo existente/WIP.
Esse finding real de desenho não exige repetir probes nem invalida o diagnóstico
isolado, cuja allowlist não inclui esse path.

## Acceptance Criteria

- [x] **AC1 / B0 — Composição mínima e comprovada.** Investigar as correções reais
  Nest018/Observe019 na main e registrar origem, paths/deltas e candidato composto
  com020/021. Copiar somente mudanças relevantes de binding/registro privado,
  accessors e seus testes; **sem git merge** ou cópia ampla de árvore/docs históricas.
  Preservar WIP, executor pg e CLI. Composição exige provas DI/proxy, strict e
  HTTP/RLS instalado próprias; não herda aprovação das partes.
- [x] **AC2 / B1 — Runtime não SQL autorizado e opcional.** Entregar um subpath
  opcional pequeno, com nome/API fechados pelo Architect, reutilizando os privados
  `ContextScope`/`TenantScope` e captura existentes, sem segundo ALS ou authorizer
  paralelo. Fluxo explícito: access → authorizer aguardado → metadata canônica
  readonly → callback. Sem DB, GUC/settings SQL públicos, Nest/driver/OTel,
  `current()` global, setters, bypass, capability deserializável ou autorização por
  shape. Perfil é fixado pela aplicação; preservar legado e015–017.
- [x] **AC3 / B1 — Lifetime e composição de escopo.** Fechar e provar reentry,
  nesting, fechamento e tarefas tardias. Denied/invalid/missing/closed não executam
  efeito; capturas/arrays não podem mudar por mutação após autorização. Na composição
  recurso→SQL, o authorizer SQL continua obrigatório: comparar perfil/dimensões do
  escopo canônico do recurso com metadata reautorizada SQL **antes da query**;
  divergência bloqueia, sem guardar resultado sob escopo distinto. Metadata não vira
  autoridade nem fast-path de autorização. Provar A/B, empty, erro, concorrência,
  reentry/closed, inferência/negativos e divergência entre awaits, sem implementar
  cache/backend nesta story.
- [x] **AC4 / B2 — Extensão Nest privada, única e tipada.** Após B0, estabilizar
  seam mínimo de registro com driver-factory tipada, sem duplicar registry/state
  por driver ou degradar pg para `any`. Extrair apenas montagem privada se
  necessário. Preservar unicidade por aplicação inclusive drivers mistos,
  reserva eager, binding privado, capacidade fora do DI, sync/async, recusa síncrona
  not-active/closed e métodos estáveis em accessors readonly compatíveis com proxies
  de instrumentação. Provar conflitos/fechamento e tipos. Root e `/nest` pg não
  importam postgres.js; não publicar entrypoint de driver/Nest sem implementação.
- [x] **AC5 / B3 — Feasibility postgres.js por API pública.** Com pin concreto
  documentado e docs pertinentes consultadas, executar probe focal real com RC.5
  e PostgreSQL descartável owned. Provar encaixe de tipos sem cast para pg ou
  ocultação de `ReservedSql` versus `Sql`; conexão bound única para setup e queries,
  BEGIN/preflight/LOCAL/ACK, comportamento prepare efetivo e efeitos do driver RC.5
  sobre parsers/serializers, nesting/savepoints seriais e falhas/rollback/COMMIT
  incerto, descarte/reuse/cleanup. Manter inferência e negativos strict.
  Não implementar adapter X02 completo nem refatorar `src/drizzle/executor.ts`.
   Inviabilidade pública real impede freeze: registrar impacto e retornar ao usuário,
   sem cast/patch de runtime ou abstração especulativa para esconder a lacuna.
  **Exceção humana restrita vigente:** admitir o helper separado e a correção exata
  das duas declarations acima, com native0 ESM/CJS/inferência/negativos reais antes
  de B3-R. Nenhum JS/CJS/map, outro generic, pin, flag ou receita020 pode mudar;
  o FAIL original permanece histórico e falhas novas continuam STOP sem waiver.
- [x] **AC6 / B4 — Exports, peers e lanes independentes.** Atualizar o contrato
  de distribuição e validator instalado uma vez para extensões enumeradas,
  predeclaradas **independentemente do tarball**. Manter os dois exports runtime
  root existentes e subpaths atuais; novo runtime fica no subpath aprovado.
  Validar JS/d.ts, inferência/negativos, closure e ausência **física** dos peers
  opcionais pertinentes, exports desconhecidos e imports internos proibidos.
  Sem wildcard, allowlist aprendida do manifest candidato, autoaprovação ou export
  vazio. Lanes/descriptors podem receber extensões posteriores autorizadas sem
  pré-aprovar backend/dependência. Preservar receipt/snapshot global fresco,
  pack authority, supervisor, oracle e cleanup; não afrouxar o snapshot nem
   refatorar genericamente o coletor014.
  Incluir também o membro compat022/recipe oracle e checks físicos delimitados
  pelo desenho §11.4; pack não implica aplicação universal nem autoaprovação.
- [x] **AC7 / B5 — Boundaries observáveis sem implementação X05.** Documentar no
  desenho regiões/durações e payloads mínimos que wrappers futuros poderão observar.
  Uma duração de chamada pública pode incluir autorização, espera, trabalho e
  cleanup: não chamá-la SQL-only ou HTTP-total. Preservar sync throws, retorno/
  inferência, identidade de Promise quando aplicável, erro primário e accessors019;
  observação não mascara resultado. Coletores internos `observe` de integridade
  não são hooks externos best-effort. Sem OTel, emitter, event bus ou core hooks
  especulativos. Sinal interno novo exige necessidade aprovada e evidência de que
  wrapper/API pública é insuficiente, não uma previsão de expansão.
- [x] **AC8 — QA independente e freeze honesto.** Concluir a matriz abaixo num
  candidato identificado, atualizar checklist/File List e obter parecer independente
  antes de congelar B0–B5. Autor não aprova a entrega. Identificar regiões congeladas,
  extensões permitidas e processo de reabertura por finding de segurança ou
  incompatibilidade comprovada. Não anunciar suporte universal, X02 concluída ou
  congelamento antes do fechamento de decisões e das provas do composto.

## Tarefas e transições pendentes

- [x] Architect: entregar ADR0014 e `docs/implementation/022-shared-core-design.md`,
  com contratos fechados, docs e parada B3-T; não constitui viabilidade/freeze.
- [x] PO: ler documentos finais e registrar `Draft → Ready` **exclusivamente para
  diagnóstico B3-T mínimo isolado**, com allowlist/parada acima; não GO completo.
- [x] Coordenador: conferir Ready focal e registrar `Ready → InProgress` antes do
  diagnóstico, conforme histórico atual da story.
- [x] Executor focal: medir native1 isolado, preservar brutos/identidades e verificar
  cleanup/worktree inalterada; STOP relatado em `022-b3-type-probe.md`.
- [x] Architect: fechar adendo §11 após finding + autorização humana, receita exata,
  helper/pack/provas e resolução F022-NAME sem sobrescrever015.
- [x] PO: admitir nesta continuidade a sequência condicionada helper/B3-T→B3-R→
  composto→QA, sem nova Draft ou ciclo administrativo a cada sucesso técnico.
- [x] Dev: implementar helper novo/testes e corpus ESM/CJS, medir pós-patch native0
  com inferência/negativos e hashes exatos; não repetir baseline FAIL.
- [x] Dev: após os dois CLEAN, provar viabilidade runtime/cleanup B3-R real owned.
- [x] Dev: após B3-R viável, realizar composto/preparação mínima B0–B5 e pack wiring
  conforme allowlist vigente; preservar negativos/evidência, parar em finding real.
- [x] Coordenador: conferir entrega/File List, congelar inputs e registrar
  `InProgress → Review`, sem writers concorrentes sobre o candidato.
- [x] QA: executar validação agrupada independente, registrar limites/cleanup e
  findings em lote; nova rodada apenas por finding aberto ou código alterado.
- [x] Coordenador: após aceite independente, reconciliar provas e registrar
  freeze B0–B5 e `Review → Done`, sem autoaprovação.

## Matriz mínima de validação futura

| Frente | Prova exigida no candidato022 |
| --- | --- |
| Primeiro trabalho vigente | Medido: helper6/6, B3-T ESM/CJS native0,18 negativos individuais, B3-R R6 native0 e cleanup; composição e gates globais continuam pendentes |
| Gates comuns | No pacote real: `npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`, `npm run build`, uma vez por snapshot congelado de código na QA; preservar strict/EOPT/skipfalse, receita020 e CLEAN/native0 real |
| Runtime não SQL | Unitários e contratos positivos/negativos; autorização antes do efeito, A/B/empty, captura, erro, reentry/closed/tarefa tardia e composição canônica divergente antes de SQL |
| Nest composto | Legado/contextual, sync/async, eager, duplicatas/mistura de factories, binding privado, not-active/closed síncronos, accessors/proxy/observação e HTTP/RLS real |
| pg sentinela | `npm run test:sql` e `npm run test:http`: legado + contextual, role efetiva/RLS e regressões pertinentes ao composto; preservar provas antigas sem chamá-las novas |
| postgres.js focal | Após B3-T CLEAN ESM/CJS, B3-R real dos §§5/11.5: conexão/setup/ACK SELECT/prepare/falhas/reuse e cleanup owned; ACK transacional opaco/lost-ACK não medido explicitados, sem claim indevido |
| Distribuição | Build/pack e `npm run test:consumer` + `npm run test:example` obrigatórios com o **mesmo tgz novo/digest**, incluindo composição Nest/HTTP/RLS e runtime/subpaths anunciados, JS/d.ts e optional peers fisicamente ausentes nas lanes apropriadas |
| Evidência | Snapshot/receipt fresco para inputs/fontes/tests/scripts/config/lock/deps atuais; logs brutos, ambiente/pins, casos, resultado/limites, artifact e cleanup verificados por lane |

O autor não repete o conjunto de gates antes da QA. Probes focais de desenho não
substituem gates nem aprovação do candidato final. Instalações separadas por lane
quando necessárias, sem multiplicar tarballs por caso. QA seleciona demais lanes
por impacto: evidência antiga retida deve identificar seu candidato e dependências
não afetadas; não copiar receipts nem rebatizar resultado antigo como execução nova.
Não repetir probes históricos da referência ou recursos externos consumidor externo.

Cleanup ocorre na mesma execução, só por IDs com ownership identificado, com
verificação explícita de ausência de resíduos antes do relatório. Falhas de
parser/coletor são instrumentação: analisar logs brutos suficientes antes de repetir
produto. Falha real de isolamento, integridade ou cleanup bloqueia, sem waiver novo.

## File List — allowlist vigente condicionada, desenho §§8/11

**Entrega final R6 e freeze B0–B5:** [manifesto R6](../implementation/evidence/022-composite-r6-freeze.json)
e [fechamento com hashes](../implementation/evidence/022-core-closure.json) são a
File List efetiva:44 paths de candidato e21 fontes congeladas. Além da entrega
R1 abaixo, inclui classifier privado `tests/support/sql-corpus-completion.ts` e
`tests/sql-corpus-completion.test.ts`, fechamento do runner SQL de §13 e exceção
literal de build de §12. Pareceres independentes R1–R6/brutos preservados; somente
R6 tem `deliveryApproved=true`. Documentos correntes de estado e ledger atualizados
pelo coordenador, sem alterar bytes de produto aceitos ou reexecutar gates.

**Entrega candidata022/R1:** os paths de código/config/fixture efetivamente
entregues e seus hashes estão no [manifesto de autoria](../implementation/evidence/022-composite-r1-freeze.json).
Inclui novos runtime/registro/testes, distribuição/inspectors, helper/probes e
composição SQL source/instalada. `nest-contract.types.ts` não precisou de alteração;
suporte/harness pg, CLI e templates Nest/exemplo preservados. Inventário154 não
inclui outputs/deps: snapshot global fresco e evidências cabem à QA. README,
arquitetura, segurança, compatibilidade, entrega022, esta story e ledger receberam
estado/proveniência do coordenador; design/ADR já estavam aprovados na admissão.

**Único arquivo criado na preparação e alterado nesta admissão SM/PO:**

- `docs/stories/022-shared-core-foundation.md`

Paths abaixo são relativos ao root; agrupamentos de arquivos indicam todos os
nomes permitidos, não wildcards. Coordenador atribui ownership antes da escrita.

**Primeiro, helper/provas/pack wiring delimitado:**

- `packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs` (novo).
- `packages/tenancy/scripts/drizzle-rc5-postgres-js-types-patch.test.mjs` (novo):
  fixtures completas pre/post independentes, integridade/lease/rollback/cleanup.
- `packages/tenancy/tests/postgres-js-feasibility.types.ts` e
  `packages/tenancy/tests/postgres-js-feasibility.types.cts` (novos).
- `packages/tenancy/tsconfig.postgres-js-probe.json` e
  `packages/tenancy/tsconfig.postgres-js-probe-cjs.json` (novos).
- `packages/tenancy/package.json`: pin dev4.1.0, files3/test:tooling explícitos;
  `package-lock.json`: somente identidade correspondente, sem upgrade incidental.
- `packages/tenancy/scripts/type-diagnostics.mjs`,
  `packages/tenancy/scripts/run-consumer.mjs`,
  `packages/tenancy/scripts/checked-tooling.test.mjs`: somente inputs/checks/membros
  do adendo, sem relaxar snapshot/receipt, flags, diagnóstico ou authority.
- `packages/tenancy/tests/support/postgres-js-types-recipe.ts` (novo),
  `packages/tenancy/tests/support/installed-consumer.ts`,
  `packages/tenancy/tests/installed-consumer.integration.ts`,
  `packages/tenancy/tests/package-content.test.ts`: branch022/contraprovas exatas,
  preservando020 e formatos históricos.
- Targets físicos Drizzle: **somente as duas declarations da receita acima**, via
  execução explícita do helper novo, com witnesses/inventário/receipt separados.
- RunDir owned/evidência/relatos de entrega futuros; relatório FAIL e brutos originais
  não são editados. Story/ledger pelo coordenador, sem escrever ledger nesta missão.

**Após B3-T ESM/CJS CLEAN e negativos corretos, B3-R:**

- `packages/tenancy/tests/postgres-js-feasibility.integration.ts` e
  `packages/tenancy/tests/support/postgres-js-feasibility.ts` (novos).
- `packages/tenancy/package.json`: script `test:postgres-js-feasibility`;
  `package.json` raiz: só encaminhamento desse script;
  `packages/tenancy/scripts/run-tests.mjs`: só entrada da lane focal.

**Após viabilidade B3-R comprovada, produção composta e provas:**

- `packages/tenancy/src/context/index.ts`,
  `packages/tenancy/src/context/runtime-contracts.ts`,
  `packages/tenancy/src/context/runtime.ts`,
  `packages/tenancy/src/context/scope-equality.ts` (novos);
  `packages/tenancy/src/errors.ts` (somente mismatch).
- `packages/tenancy/src/nest/module.ts` e
  `packages/tenancy/src/nest/registration.ts` (novo, privado).
- `packages/tenancy/tests/nest-module.test.ts`,
  `packages/tenancy/tests/nest-contract.types.ts`;
  novos arquivos em `packages/tenancy/tests/`: `context-public-runtime.test.ts`,
  `context-public-runtime.types.ts`, `context-scope-equality.test.ts`,
  `nest-registration.test.ts`, `nest-registration.types.ts`,
  `observation-boundaries.test.ts`, `observation-boundaries.types.ts`.
- `packages/tenancy/tests/sql-executor.integration.ts`: somente composição recurso→pg.
- `packages/tenancy/tests/support/supported-subpaths.ts` e
  `packages/tenancy/tests/support/context-runtime-installed.ts` (novos);
  três arquivos de inspector/integração/package-content já listados: descriptor,
  casos/fatos022 e proveniência delimitada.
- `fixtures/consumers/core-only/src/main.ts`: casos/negativos022 delimitados.
- `packages/tenancy/package.json`: export `./context` e script focal;
  wiring raiz/run-tests limitado aos paths já listados.
- `README.md`, `docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`,
  `docs/implementation/022-shared-core-delivery.md` e
  `docs/qa/022-shared-core-review.md` (novos); story/ledger por seus responsáveis.

Qualquer path adicional exige reconciliação de escopo, não ampliação silenciosa.
`context-runtime.test.ts`/corpus015, helper020/testes/receita/oito postimages,
run-example e suporte pg existente permanecem intocados. Exceção posterior
F022-R2-01: `compile-checked.mjs` recebe somente a entrada literal `./context`
já aprovada, conforme §12 do desenho; seu restante permanece protegido.
`src/drizzle/executor.ts`,
executor/lease/manager pg e CLI são regiões de preservação, não alvos de refactor.
Nada autoriza sobrescrever WIP, refatorar014, criar segundo ALS/kernel, adapter
postgres.js completo, brokers/cache/search/OTel ou vendors X03–X05. Sem commit,
merge, push, PR, publish, sincronização consumidor NestJS externo ou mudanças remotas.

## Decisões abertas e critério de parada

Contratos definidos em ADR0014/desenho022: `/context`, três exports runtime,
igualdade canônica ordenada, seam privado `nest/registration.ts`, pin4.1.0,
descriptor independente dos cinco subpaths e boundaries B5. Não reabrir essas
decisões por suposição; viabilidade e QA continuam pendentes.

1. Helper novo ainda não entregue/aplicado/provado; native0 pós-patch ESM/CJS e
   negativos/inferência reais pendentes. TS2344 original é resultado FAIL preservado.
2. B3-R real, integridade/isolamento/cleanup e viabilidade pública ainda não medidos;
   sem eles não produzir composto nem anunciar suporte.
3. Produção composta B0–B5, gates/instalações do novo candidato e QA independente
   continuam pendentes, liberados sequencialmente por esta admissão técnica.

Não há nova decisão de versão/arquitetura ou colisão de nome pendente: desenho §11
resolveu F022-NAME; pins aceitos permanecem, sem gate artificial de atualizar Nest.
Dev avança entre passos aprovados tecnicamente sem nova rodada PO, mas finding
real exige STOP e decisão explícita, sem waiver ou ampliação do patch.

Parar esta execução PO após registrar admissão, mantendo InProgress. Não instalar, compilar,
executar código/gates/probes, alterar ledger/docs Architect ou criar subagentes aqui.
Não é verdict QA ou autorização de freeze, publicação ou mudanças remotas.

## Registro das execuções SM/PO

**Continuidade por finding + autorização nova — 07/11/2026:** lidos adendo
ADR0014/desenho §11, allowlist §8 corrigida, story InProgress e relatório native1.
GO condicionado para helper separado/provas→B3-T ESM/CJS→B3-R→composto B0–B5→QA,
sem nova Draft/transição ou administração intermediária por sucesso técnico.
F022-NAME resolvido pelo Architect; FAIL original preservado, pós-patch pendente.
Somente esta story alterada; sem código, gates/compiler/install, ledger, docs
Architect, banco ou subagentes. Nenhum recurso criado; cleanup não aplicável aqui.
Motivo novo real, não repetição de planejamento/QA/probe. Memória consultada:
**sim, contexto do coordenador e evidência B3-T reaproveitados**. Documentação externa
da mesma tarefa referenciada pelo adendo, sem nova API implementada ou consulta
redundante; nenhuma compatibilidade/native0/QA inventados nesta admissão documental.

**Continuação de admissão — 07/11/2026:** motivo novo, documentos Architect finais
e risco estrutural B3 identificado, não repetição da QA documental. Leitura integral
ADR0014/desenho022 e confirmação read-only do teste existente. Decisão PO:
GO limitado ao diagnóstico mínimo isolated native, sem aprovar produto ou tipos.
Somente esta story alterada; nenhum runtime, compiler/install, gate, banco, ledger,
doc Architect ou subagente. Nenhum recurso criado, cleanup não aplicável aqui.
Finding de desenho: colisão de path de teste, a reconciliar; TS2344 continua previsto.
Memória consultada: **sim, contexto do coordenador reaproveitado**, sem consulta
redundante. Docs externas por versão referenciadas no desenho, não reconsultadas:
postgres4.1.0 exato, Drizzle RC.5 declarations/transactions e Nest12.3.3 conforme
limites do Architect. Esta execução não usa API externa nem mede compatibilidade.

### Criação original — histórico

Uma execução nova SM/PO, motivada pelo pedido explícito de concluir o core,
não repetição do levantamento/QA documental anterior. Escrita limitada a esta story;
sem código, gates, npm/install, banco, subagentes ou alteração do ledger do coordenador.
Leitura do Git confirmou WIP existente. Leituras de `RTK.md`, persona SM e um path
incorreto de story retornaram ausentes; falhas próprias de leitura, sem finding do
produto, repetição de probe ou nova delegação. Papel delegado aplicado sem procurar
personas repetidamente. Nenhum recurso de teste criado; cleanup não aplicável.

Memória consultada: **sim, pelo coordenador e repassada no despacho** — decisões
X02 pg + postgres.js em entrypoints opcionais, baseline020/021 versus018/019 na
main, reúso de scopes/helpers privados, validator de quatro exports/snapshot global
e inventário33/QA documental. Sem nova consulta redundante ou consumo de handoff.
Bibliotecas/versões: baseline lida documentalmente; nenhuma API externa implementada
ou nova consulta grounded-docs nesta criação de Draft. Consultas por versão e prova
real permanecem obrigatórias no desenho/probe e na implementação autorizada.
