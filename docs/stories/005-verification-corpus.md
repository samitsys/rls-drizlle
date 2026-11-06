---
story_id: "005"
depends_on: ["002"]
---

# 005 — Corpus mínimo rastreável de verificação

## Status

Done

Preparação para corpus/validação, não implementação das lanes planejadas.

## Solicitação / Story

Como mantenedor, quero casos de verificação versionados e rastreáveis aos IDs da
estratégia, para separar evidência do core existente de testes de integração ainda
planejados, sem apresentar especificações como garantias RLS implementadas.

Executor: `@qa-specialist` produz corpus e validação. Review/gate deve ser de outro
revisor `@qa` independente; autor não autoaprova. ADR 0003 já valida o recorte do
validator privado sem dependências. Não há aceite humano simulado.

## Contexto, fontes e dependências

- Solicitação direta autoriza somente especificação mínima U10 em paralelo ao
  diagnóstico 003 e harness 004, não a finalização U10 nem as unidades U04–U09/X.
- `docs/planning/scope-and-sequencing.md`, F15/U10 e paralelização: corpus pode
  anteceder executores; exemplo real e evidência final dependem do candidato.
- `docs/planning/verification-strategy.md`, §§1/3/5/6: IDs AUTH/CTX/SQL/TX/ROLE/DI/
  CACHE/HTTP/TYPE/PACK e distinção unit/integration/E2E/instalado.
- `docs/stories/002-library-foundation.md`, Testing e QA Results: 67 testes do core,
  QA PASS limitado; `docs/decisions/0002-independent-core-bootstrap.md`, fronteiras:
  contexto/autorização internos não provam aquisição de conexão, SQL, Nest ou RLS.
- `README.md` e `docs/architecture.md`, atualização 002: executor e módulo Nest
  ausentes. Fontes históricas de probes não se tornam testes implementados.
- `docs/decisions/0003-independent-verification-wave.md`, §§5–7: corpus/validator
  independentes, estados specified/blocked/executed e negativos reais de integridade.
- `docs/research/03-feature-parity-matrix.md`, `05-recommended-improvements.md` e
  `04-security-and-gaps.md`: IDs originais de capacidades/melhorias e riscos S01–S14;
  joins auxiliares em `docs/planning/capability-disposition.tsv` e
  `improvement-disposition.tsv`. Não converter disposição proposta em aceite humano.

Sem dependência de DB, Docker, resultado de compilação Drizzle ou conclusão de 004.
Não modificar manifest/lock compartilhado. Não promover G3 ao validar o corpus.

## Acceptance Criteria

1. **Corpus versionado e machine-readable.** Entregar documento de leitura e JSON
   válido com `schemaVersion` semver. Cada caso tem ID único, IDs-fonte literais da
   estratégia, `capabilityIds`/`improvementIds` reais pertinentes, lane, escopo de
   implementação, estado de execução e campos concretos `prerequisites`,
   `failureOracle`, `data`, `actions`, `expected`, `evidence`, `risk`. Sem placeholder
   genérico como “testar segurança”. Evidência não executada é explicitamente
   pendente/nula, nunca um path que simule resultado existente. Capability IDs e
   riscos são não vazios e resolvem nas fontes; improvementIds só pode ficar vazio
   com justificativa de não aplicabilidade, nunca inventar ID para preencher campo.
2. **Rastreio íntegro e mínimo.** Cobrir AUTH-01…04, CTX-01…03 como casos detalhados
   do recorte core e suas fronteiras, mais ao menos um caso detalhado planejado
   representativo de SQL, TX, ROLE, DI, CACHE, HTTP, TYPE e PACK. Índice de todos os
   IDs da tabela da estratégia indica caso correspondente ou motivo explícito de
   planejamento fora deste incremento. Sem IDs extras inventados como se fontes,
   duplicação/renumeração ou afirmação de cobertura integral dos IDs não detalhados.
3. **Estados/layers honestos.** Separar escopo `implemented-core`/`planned` de estado
   `specified`/`blocked`/`executed`. Cenários futuros começam specified/blocked, com
   dependências e motivo concreto; executed exige comando, versões, resultado e
   evidência reais do caso. Separar unit, type, integration-postgres, e2e-http e
   installed-package. Para core, vincular
   arquivo e teste real/evidência 002, conferindo o conteúdo. AUTH-01…03 e CTX-01…03
   têm apenas subcasos core comprováveis: nunca marcar como implementada a exigência
   inteira de ausência de aquisição/GUC/SQL/revogação de handle/HTTP. AUTH-04 e demais
   superfícies ausentes são planned. Não marcar TYPE/PACK completos por existir build
   privado; DI-02 não recebe PASS por duas instâncias de TenantScope sem Nest.
4. **Casos com contraprova e dados.** Documentar precondições, dados A/B/C conhecidos
   não vazios quando DB, ordem e efeitos observáveis esperados, falhas que o oracle
   deve detectar e limites de confiança. AUTH/CTX incluem callback/authorizer counts,
   barreiras de sobreposição, canonicidade, reentrada e descendente fechado; SQL/TX/
   ROLE planejados exigem 004, login real e oracle independente. HTTP exige principal
   autenticado/membership e executor futuro; PACK exige tarball/digest e consumer
   fora da árvore. Contraprova não é executada contra DB nesta story.
5. **Validação reproduzível sem falsos testes.** Registrar comando de parse JSON,
   unicidade, integridade de IDs/ligações locais, campos/enums e estado/evidência,
   com resultados/limites reais. Incluir validator/test privado TypeScript/node:test
   sem deps novas, fora do runtime, aproveitando descoberta de testes atual; desenho
   segue ADR 0003 §5. Exigir negativos que rejeitem ID desconhecido/duplicado,
   campo ausente, joins de capacidade/melhoria/risco faltantes ou inválidos, lacuna
   no índice da matriz mínima, `executed` sem comando/versões/resultado/evidência
   real ou lane incompatível. Evidência core não pode promover cenário integrado.
   JSON válido/schema aprovado não significa caso de segurança executado. Não criar
   testes fake, TODO/skip verdes ou stubs de executor só para subir contagens.
6. **Entrega e revisão delimitadas.** Relatório registra fontes/hashes, UTC, Node
   **26.13.0**, comandos/exits e resultados distintos: corpus válido, teste implementado,
   teste planned e limitação. Executar lint/typecheck/test/build raiz e registrar
   regressão separada, sem atribuir seus totais ao corpus. G3 permanece bloqueado;
   G4/G5 não são aprovados. Nenhuma alegação de suporte, RLS ou equivalência integral.

## Checklist / Tasks

- [x] Extrair IDs e inspecionar testes/evidências 002, sem renomear fontes (AC 2–3).
- [x] Escrever documento/JSON e índice de IDs com estados e lanes (AC 1–3).
- [x] Detalhar dados/oracles/negativos e pré-requisitos das lanes futuras (AC 4).
- [x] Conferir parecer arquitetural aplicável (ADR 0003 §§5–7).
- [x] Implementar validator/test privado sem deps e seus negativos (AC 5).
- [x] Validar conteúdo/links/JSON e negativos aplicáveis, preservando saídas (AC 5).
- [x] Executar quatro gates; atualizar File List e registrar limites (AC 6).
  - Fan-in inicial de 170 testes e repetição final após correções de 179 testes,
    ambos com quatro gates exit0, registrados pelo coordenador em evidências próprias.
    Os JSONs iniciais com null permanecem históricos, não resultados finais atuais.
- [x] Submeter corpus e validação a revisor independente do autor, sem auto-PASS.
- [x] Corrigir TEST-005-01/02 do gate FAIL e adicionar regressões focais; inventário completo tratado pelo executor, sujeito a re-review.
- [x] Repetir quatro gates raiz após QA fixes via coordenador; 179 testes passaram.
- [x] Preparar handoff obrigatório ao re-review independente após verificação da fase; nenhum PASS ou Done concedido pelo executor/coordenador.

## Testing / Dev Notes

Validar machine-readable não é executar SQL/HTTP/PACK. O corpus não precisa de
executor: registrar prerequisites não satisfeitos e resultados pendentes. Conferir
links para casos reais em `packages/tenancy/tests/tenant-scope.test.ts` e
`contracts.types.ts`, além do relatório/gate 002; números não são cobertura nova.

O runner atual descobre `tests/*.test.ts` compilados por tsconfig.test.json.
Manter o validator no próprio `verification-corpus.test.ts`, sem criar
módulo adicional ou diretório de implementação. Sem alterar manifest/lock,
runner/configs comuns ou source/exports.
Um teste do próprio corpus deve falhar com corpus inválido; nunca passar afirmando
que todos os IDs têm executor. Determinar path de dados a partir do módulo/repo,
sem `.env`/DB e sem depender de cwd pessoal. Usar `npm run lint`, `npm run typecheck`,
`npm test`, `npm run build`; comandos da validação documental entram no relatório.
Serializar gates que compilam/limpam `.test-dist` com 003/004. Depende apenas de
002 Done, contratos e ADR 0003, não de U01 integral nem da implementação das outras stories.

## Fora de escopo

Implementar ou simular executor Nest/Drizzle, SQL/policies, DI/HTTP, pack/consumer,
exemplo de aplicação executável, integrações X, benchmark, alteração de suporte,
manifest/lock/deps/exports, site, release/push/PR/publicação ou escrita remota.

## CodeRabbit Integration

Indisponível/não executado: sem Git e habilitação não declarada no core-config.
Revisão independente foca rastreio, falsos positivos, scopes de evidência,
pré-requisitos e oracles; `@architect` apoia validator quando necessário.
Não registrar CodeRabbit PASS nem autoria e aprovação pelo mesmo revisor.

## Validação de preparação — SM

- [x] Recorte mínimo e todos os IDs rastreáveis sem expandir implementações.
- [x] AC/testes, fronteira core/planned e validator privado sem deps explícitos.
- [x] Arquivos separados de 003/004; sem manifest ou lock compartilhado.
- [x] Ready documental; não equivale a validação PO/QA formal ou aceite humano novo.

## File List

Efetivamente criados/atualizados nesta entrega (ownership exclusivo 005):
- `docs/stories/005-verification-corpus.md`
- `docs/testing/verification-corpus.md`
- `docs/testing/verification-corpus.json`
- `docs/implementation/005-verification-corpus.md`
- `docs/implementation/evidence/005-corpus-validation.json`
- `docs/implementation/evidence/005-corpus-gates.json`
- `packages/tenancy/tests/verification-corpus.test.ts` — validator/test privado, sem scripts comuns.
- `docs/implementation/evidence/005-corpus-qa-fixes-validation.json`
- `docs/implementation/evidence/005-corpus-qa-fixes-gates.json`
- `docs/implementation/evidence/005-apply-fixes-recovered.json` — recuperação administrativa autorizada; não é nova prova de código.

Artefatos de revisão independente efetivamente criados (FAIL histórico e re-review vigente):
- `docs/qa/005-verification-corpus-review.md`
- `docs/qa/005-verification-corpus-verification.md`
- `docs/qa/gates/005-verification-corpus.yml`
- `docs/qa/evidence/005-independent-review.md` — reprodução focal dos dois findings, sem alterar corpus/validator.
- `docs/qa/evidence/005-rereview.md` — nova prova independente, fechamento dos findings e snapshot integral do gate FAIL anterior.

## Dev Agent Record / QA Results

Executor `@qa-specialist` de especificação, não revisor final. Transição
Ready → InProgress ao iniciar, InProgress → InReview ao entregar em 2026-11-04.
Sem autoconcessão de QA PASS ou Done; review independente permanece pendente.

Entregues corpus schema 1.0.0/documentação e validator privado sem dependências
novas: 34 IDs-fonte indexados, 15 casos detalhados (seis core parciais specified,
nove futuros blocked), 19 IDs com adiamento explícito, zero casos executed.
Joins resolvem 50 capacidades e 19 melhorias selecionadas, preservando universos
independentes matriz↔TSV 292/72 e registro S01–S14. Fontes/hashes e outputs reais
em `docs/implementation/evidence/005-corpus-validation.json`.

Executado no Node26.13.0 absoluto, TS7.0.2, oxlint1.91.0, npm11.20.0 observado:
parse JSON exit0, lint focal exit0, compilação estrita do validator exit0 e
68 testes de integridade pass/fail0/cancelled0/skipped0/todo0 em sandbox separado.
Teste final com cwd `/` lê árvore copiada por lookup do módulo, sem alias ou
symlink de distribuição. Negativos reais removem/duplicam IDs, quebram joins
JSON/fontes/TSV, omitem campos, alteram lanes e tentam executed sem evidência.
São testes do validator, não AUTH/SQL/HTTP/consumer executados.

Testes/gate/run 002 e `contracts.types.ts` inspecionados; seis subcasos vinculam
títulos reais/hash histórico sem promover obrigação integrada. Os 67 testes 002
não foram reexecutados ou somados aos 68 do validator. Exemplo futuro apenas
planejado; nenhum app/executor fake, SQL/policy, DB ou suporte novo.

Quatro gates raiz **pendentes do coordenador** por restrição expressa de outputs
compartilhados com 004; não houve npm test/build nem limpeza dist/.test-dist na
árvore raiz pelo executor 005. Ver `005-corpus-gates.json` e relatório
`docs/implementation/005-verification-corpus.md`. G3/STACK-B1 continua bloqueado;
G4/G5 não aprovados. CodeRabbit não executado, sem resultado limpo simulado.

### Correções pelo executor original — 2026-11-04

Inventário completo: TEST-005-01 e TEST-005-02, ambos medium; ambos **FIXED pelo
executor**, sujeitos a verificação independente. Nenhum finding ignorado/deferido.

- TEST-005-01: resolução de todos os destinos de todas as melhorias no universo
  independente da matriz antes de checar interseção. Negativos persistentes
  preservam destinos válidos e acrescentam P9-99 em melhoria selecionada P1-H1 e
  não selecionada P5-M10; ambos devem falhar.
- TEST-005-02: exigir explicitamente cada `.core` implemented-core/unit e histórico
  válido. Seis negativos substituem cada core por planned/blocked HTTP sem histórico,
  com fixture/índice consistentes. Controle positivo admite AUTH-01.http adicional
  quando AUTH-01.core continua presente. Sem contagem fixa que impeça evolução.
- Red antes dos guards: compilação exit0, teste exit1, 77 testes/69 pass/8 fail
  esperadas na reprodução. Green: lint focal/compile estrito/test exit0,
  **77 pass**, zero fail/cancelled/skipped/todo no Node26.13.0/TS7.0.2.
- Sandbox independente; nenhum npm test/build/cleanup de outputs compartilhados
  com QA004. Gates raiz pós-correção pendentes do coordenador. Evidências novas
  `005-corpus-qa-fixes-validation.json` / `005-corpus-qa-fixes-gates.json`; outputs
  integrais e hashes reais no sandbox identificado, sem sobrescrever provas antigas.
- Corpus e fontes independentes inalterados; segue 34 IDs/15 casos/19 adiamentos,
  seis core specified/nove planned blocked/zero executed. Nenhuma prova SQL/HTTP/PACK.
- InProgress mantido durante a correção, **InReview** na devolução. QA Results e
  gate FAIL abaixo permanecem históricos intactos. Sem auto-PASS/Done; G3 bloqueado,
  G4/G5 não aprovados. Reenviar a `review-story` independente após fan-in.

### Fan-in final e recuperação administrativa — 2026-11-04

Coordenador repetiu sequencialmente `npm run lint`, `npm run typecheck`, `npm test`
e `npm run build` após as correções: todos exit0, **179 testes passaram**, zero
fail/cancelled/skipped/todo. Evidência integral e hashes:
`docs/implementation/evidence/003-005-wave-fan-in-final.json`. Os 17 inputs ficaram
estáveis e os 13 paths protegidos da baseline preservados. QA004 também observou
179 testes, mas sua aprovação cobre somente o harness, não esta correção.

O coordenador havia solicitado InReview antes de `sdc verify apply_qa_fixes`; o
verificador exige InProgress nessa etapa e recusou a ordem. A falha está preservada
em `005-rereview-preflight.json`. Usuário autorizou explicitamente corrigir a
transição e continuar. Estado restaurado a InProgress, verificação repetida com
sucesso e só então retorno a InReview. Registro:
`005-apply-fixes-recovered.json`. Sem alteração de código, teste, gate QA ou regra
do framework para produzir aprovação. Re-review independente obrigatório segue;
o gate FAIL abaixo é histórico até nova decisão exclusiva do QA.

### QA final independente — 2026-11-04

- Revisor: Quinn / `@qa`, GPT-6.1 Sol, distinto do executor `@qa-specialist`.
- Corpus atual conferido: 34 IDs/15 casos/19 adiamentos, seis core specified,
  nove planned blocked e zero executed; referências core e limites de SQL/HTTP/
  consumidor são honestos. Isso não compensa falha do mecanismo de integridade.
- **AC5 não atendido integralmente**: TEST-005-01 aceita join de melhoria com
  destino inexistente misturado a destinos válidos; TEST-005-02 aceita remover
  subcaso core obrigatório por substituição planned/HTTP com índice consistente,
  deixando de proteger o recorte mínimo de AC2. Ambos reproduzidos em sandbox
  próprio, sem editar corpus/validator/testes do workspace; severidade medium.
- Os 68 testes focais existentes passam, mas dois negativos adicionais próprios
  são aceitos indevidamente. Corrigir o validator e adicionar regressões antes de
  nova submissão. Não se exige executar SQL/HTTP/PACK fora do escopo desta story.
- Fan-in conferido em `docs/implementation/evidence/003-005-wave-fan-in.json`:
  lint/typecheck/test/build sequenciais exit0, 170 pass/zero fail/cancelled/skipped/
  todo, Node26.13.0 e hashes preservados. Resolve a pendência de regressão raiz,
  **não** os falsos verdes semânticos. Histórico do executor/JSON de gates pendentes
  acima permanece como registro anterior ao fan-in, não resultado final atual.
- Parecer, prova e fechamento em `docs/qa/005-verification-corpus-review.md`,
  `docs/qa/evidence/005-independent-review.md` e
  `docs/qa/005-verification-corpus-verification.md`. Sem install/ci/Docker,
  implementação alterada, escrita remota ou novos agentes; CodeRabbit não executado.
- Status aplicado por QA: InReview → InProgress. **G3 BLOCKED**, G4/G5 e story 004
  não aprovados. Digest dos bytes finais desta story em `reviewed_revision` no gate.

Gate: FAIL → docs/qa/gates/005-verification-corpus.yml

### Re-review Date: 2026-11-04

- Reviewed By: Quinn / `@qa` independente, GPT-6.1 Sol, mesmo revisor do FAIL e
  distinto do executor das correções. Texto QA anterior preservado como histórico.
- TEST-005-01 **fechado**: guard resolve todos os destinos de todas as72 melhorias
  contra matriz independente. Negativo original P1-H1 válido +P9-99 agora recusado
  pela mensagem específica; melhoria não selecionada P5-M10 também recusada.
- TEST-005-02 **fechado**: seis `.core` implemented-core/unit obrigatórios com
  histórico já validado. Substituição original AUTH-01→planned/HTTP e cada uma das
  seis substituições complementares agora recusadas. Controle HTTP adicional
  preservando core aceito, sem total fixo de casos. **Zero findings abertos.**
- Red do executor auditado: oito failures esperados antes dos guards; green77pass.
  QA recompilou estritamente em sandbox novo no Node26.13.0, JS igual ao green;
  reexecutou77focais (zero demais contadores), driver original byte a byte com13/13
  expectativas satisfeitas e oito probes complementares, incluindo positivo válido.
- Demais AC1–6 reconfirmados: corpus/fontes inalterados,34IDs/15casos/19adiamentos,
  seis core specified/nove planned blocked/zero executed; universos292/72/14 e
  joins atuais válidos. Nenhum caso SQL/HTTP/PACK executado por validar o corpus.
- Fan-in final do coordenador auditado, não repetido na raiz nesta rodada:
  lint/typecheck/test/build sequenciais exit0,179pass/zero demais contadores;
 17inputs e13preservações conferidos. Não se concede PASS apenas pelo total179.
- Prova própria e snapshot integral do gate FAIL anterior em
  `docs/qa/evidence/005-rereview.md`; parecer/verificação005 apenas acrescidos.
  Provas/captures antigos preservados. Sem tocar implementação/testes/corpus/
  config/deps/Dev Record/checklist/outras stories/evidências antigas do executor;
  sem install/ci/Docker/remotos ou novos agentes. CodeRabbit indisponível sem
  Git/config, não declarado limpo. **G3 BLOCKED; G4/G5 e suporte não aprovados.**
- Status aplicado exclusivamente pelo QA: **InReview → Done**. File List completa
  antes do SHA-256 final dos bytes integrais da story, vinculado no gate005.

Gate: PASS → docs/qa/gates/005-verification-corpus.yml

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Preparação documental do corpus U10 mínimo, sem novas garantias. | @sm |
| 2026-11-04 | 1.0.1 | Metadata/paths exatos, validator privado e executor @qa-specialist separado do gate final. | @sm |
| 2026-11-04 | 1.0.2 | ADR 0003 conferido; estados de execução separados, joins reais e negativos completos. | @sm |
| 2026-11-04 | 1.1.0 | Develop do corpus/validator: Ready → InProgress → InReview; 34 IDs, 15 casos, 68 testes de integridade em sandbox; gates raiz/review independente pendentes. | @qa-specialist (executor) |
| 2026-11-04 | 1.1.1 | QA Gate FAIL — Status: InReview → InProgress — TEST-005-01/02: joins inválidos e perda de detalhe core obrigatório aceitos pelo validator; fan-in verde não satisfaz AC5. | @qa |
| 2026-11-04 | 1.1.2 | apply-qa-fixes: TEST-005-01/02 corrigidos com regressões red/green; 77 testes focais de integridade; InProgress → InReview; gates raiz/re-review pendentes, FAIL histórico preservado. | @qa-specialist (executor) |
| 2026-11-04 | 1.1.3 | Recuperação administrativa autorizada explicitamente pelo usuário: InReview → InProgress para verificar apply_qa_fixes antes do handoff. A transição anterior foi solicitada prematuramente pelo coordenador; falha mecânica preservada em 005-rereview-preflight.json, sem alterar código, QA ou regras. | @aiox-master |
| 2026-11-04 | 1.1.4 | apply_qa_fixes verificado com sucesso; handoff InProgress → InReview na ordem correta. Quatro gates finais exit0, 179 testes; QA independente ainda obrigatório. | @aiox-master |
| 2026-11-04 | 1.1.5 | QA Gate PASS — Status: InReview → Done — TEST-005-01/02 fechados por reprodução independente; 77 focais e negativos originais/positivo válidos conferidos, fan-in179 auditado; FAIL e provas anteriores preservados, G3 BLOCKED/G4G5 não aprovados. | @qa |
