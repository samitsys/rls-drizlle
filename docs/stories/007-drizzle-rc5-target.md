---
story_id: "007"
depends_on: ["002"]
---

# 007 — Alvo documental Drizzle 1.0.0-rc.5

## Status

Done

## Solicitação / Story

Como mantenedor, quero registrar a decisão explícita **“siga com o 1.0.0-rc.5
atualize a doc do projeto”**, para alinhar a política vigente e o planejamento ao
alvo de **desenvolvimento autorizado `drizzle-orm@1.0.0-rc.5`**, não apenas a um probe.

**DOCS ONLY.** Executor documental: `@architect`, para registrar a decisão humana
já dada e alinhar os documentos; não solicitar novamente a autorização nem simular
decisão técnica/QA anterior. Revisão final: `@qa` de outra pessoa/execução,
independente do autor. Entregar InReview; somente QA concede seu verdict/lifecycle.

## Contexto, fontes e dependências

- `AGENTS.md`, `README.md`, `docs/compatibility.md` e `docs/architecture.md`:
  política anterior latest estável, Node **26.13.0**, core privado independente,
  sem executor SQL/módulo NestJS ou garantia RLS fornecida pelo pacote.
- `docs/decisions/0002-independent-core-bootstrap.md` e
  `docs/decisions/0003-independent-verification-wave.md`: decisões históricas de
  independência do core, gates separados e ownership de outputs compartilhados.
- `docs/implementation/006-drizzle-rc5-validation.md`, §§2–4, e suas evidências
  `docs/implementation/evidence/006-rc5-{registry,fixtures,diagnostics}.json`:
  registry observado em 04/11/2026, Nest **12.3.3** estável, Drizzle `latest=0.45.4`,
  RC exata **1.0.0-rc.5**; install/ci normais passaram somente no sandbox.
  Mínimos e consumidores adaptados: **exit 1, três TS2307 upstream/zero locais**.
  `mysql2`/`mysql2/promise` são alcançados por declarações SingleStore no grafo
  pg-only; isso não autoriza instalar outro driver como correção.
- O mesmo relatório §3 e snapshots `adapted-v2/` documentam RQB v2:
  `defineRelations`, configuração `{ relations }` e generics públicos orientados
  a relações (`AnyRelations`/`NodePgDatabase`/`NodePgTransaction`). São propostas
  compile-only, não contratos públicos aprovados da biblioteca.
- `docs/planning/scope-and-sequencing.md`, F04/F14/U01/PO-1, e
  `docs/planning/verification-strategy.md`, §§3/5/6: pontos de alinhamento atual.

Única dependência de entrega: 002. O relatório 006 é insumo local disponível;
não depende de seu lifecycle QA nem o promove a aprovação de compatibilidade.
A autorização atual amplia o alvo além do spike 006, sem reescrever seu escopo
histórico. Não é necessário novo install, registry probe ou banco nesta story.

## Acceptance Criteria

1. **Política atual consistente.** Atualizar `AGENTS.md`, `README.md`,
   `docs/compatibility.md` e `docs/architecture.md`: Drizzle **1.0.0-rc.5 exato** é
   alvo de desenvolvimento autorizado por decisão explícita do usuário, não
   estável nem apenas versão de investigação. NestJS continua **latest estável**
   (12.3.3 na observação 006, reconferir em futura atualização); Node **26.13.0**,
   TypeScript rigoroso, `strict:true` e `skipLibCheck:false` permanecem obrigatórios.
   Nenhuma outra RC/beta é autorizada automaticamente, nenhum dist-tag flutuante
   substitui o pin e nenhuma versão futura recebe suporte presumido.
2. **Registro por architect.** Criar
   `docs/decisions/0004-drizzle-rc5-target.md` com a fala humana, alcance, fontes
   006, riscos de prerelease/quebra de API/RQB v2 e os três TS2307 residuais.
   Explicar a substituição pontual da política anterior, preservando os ADRs
   antigos. Declarar **G3 agora avaliado contra o alvo RC e ainda BLOCKED**: exige
   exit 0 integral estrito e demais critérios de produto/consumidor. Não liberar
   G3/G4/G5, suporte, release ou isolamento por mudança documental ou build do core.
3. **Propostas vigentes alinhadas, histórico preservado.** Ajustar nos documentos
   primários as propostas atuais de relações, configuração da factory e generics
   que dependam da API antiga, com fonte no relatório/snapshots 006. Não anunciar
   assinatura aprovada ou snippets como compilação integral verde. Se exemplos
   0.45.4 forem mantidos, rotulá-los como históricos, não instruções para o alvo RC.
   Inserir ponte de política atual no início de
   `docs/planning/scope-and-sequencing.md` e
   `docs/planning/verification-strategy.md`, apontando ao ADR 0004/compatibilidade e
   identificando os trechos latest estável como baseline anterior. Preservar o
   corpo histórico desses planos, baseline/probes, relatórios, ADRs anteriores,
   snapshots e evidências: não retroagir resultados ou trocar seus alvos/exits.
4. **Nenhuma adoção executável.** Registrar que declarar alvo não instala o ORM no
   core sem executor. Manter intactos source, testes, scripts, manifests/locks,
   configs, exports/peers/deps e website; sem instalação, alteração de CLI, banco,
   patch mysql2/dependências, shim, downgrade, `skipLibCheck` ou supressão de erros.
   O core permanece independente e não passa a fornecer SQL/Nest/RLS nesta story.
5. **Validação reproduzível e limitada.** Registrar em
   `docs/implementation/evidence/007-documentation-validation.json` verificações
   de consistência da política/claims, links e anchors locais dos documentos
   alterados, fences/whitespace e fontes 006 existentes. Preservar comandos,
   exits, UTC, inputs/hashes e verificações antes/depois dos históricos e source
   protegidos, sem depender de Git. Qualquer falha/limitação é explícita, não PASS
   presumido; mudanças concorrentes são delimitadas e reportadas, nunca revertidas.
6. **Gates e QA independentes.** Registrar em
   `docs/implementation/evidence/007-gates.json` os resultados reais de lint,
   typecheck, test e build no Node26.13.0, com revisão dos inputs, comandos, cwd,
   runtime, exits e saídas. Não disputar `dist/.test-dist` com a wave: aguardar
   liberação e serializar ou executar em cópia isolada verificável dos inputs,
   com tooling já disponível e sem instalar/alterar configs. Identificar execução
   isolada como tal; não alegar gates raiz executados quando não ocorreram. Evidência
   reutilizada só vale com todos os inputs pertinentes conferidos e origem/limites
   explícitos; resultado ausente/desatualizado fica pendente, sem aprovar o gate.
   `@qa` independente revisa AC1–6 e preservação; aprovação documental não remove
   falha upstream nem comprova compatibilidade. Atualizar checklist e File List real.

## Checklist / Tasks

- [x] Capturar inputs/hashes e conferir fontes 006 e ownership dos outputs.
- [x] Registrar decisão humana e riscos no ADR 0004 (AC2).
- [x] Alinhar quatro documentos primários e propostas vigentes (AC1/3/4).
- [x] Inserir pontes nos dois planos sem apagar o corpo histórico (AC3).
- [x] Verificar links, consistência e preservação; produzir evidência própria (AC5).
- [x] Registrar gates reais com execução/reuse delimitados e sem corrida (AC6).
- [x] Atualizar File List/Change Log e entregar InReview para QA independente.

## File List

Arquivos efetivamente alterados/criados por este incremento documental:
- `docs/stories/007-drizzle-rc5-target.md`
- `AGENTS.md`
- `README.md`
- `docs/compatibility.md`
- `docs/architecture.md`
- `docs/planning/scope-and-sequencing.md` — somente ponte de política atual.
- `docs/planning/verification-strategy.md` — somente ponte de política atual.
- `docs/decisions/0004-drizzle-rc5-target.md`
- `docs/implementation/evidence/007-documentation-validation.json`
- `docs/implementation/evidence/007-gates.json`
- `docs/qa/007-drizzle-rc5-target-review.md` — revisão independente, autoria @qa.
- `docs/qa/gates/007-drizzle-rc5-target.yml` — gate documental, autoria @qa.

## Ownership de QA — previsto, não criado pelo autor

Previstos exclusivamente para QA independente, disjuntos das evidências do autor:
- `docs/qa/007-drizzle-rc5-target-review.md`
- `docs/qa/gates/007-drizzle-rc5-target.yml`

Nenhum outro arquivo tem escrita autorizada. Sem publicação, push, PR, escrita
remota, spawn de agentes ou execução de probes 003/006. Instrumentação transitória
de validação, se necessária, fica no TMP aprovado, não em scripts do produto.

## CodeRabbit Integration / QA limits

Diretório sem Git: CodeRabbit não executado nesta preparação; não instalar
integração nem declarar análise limpa. Revisão de `@qa` deve testar contradições
entre política nova e baseline, links/proveniência, preservação e ausência de
promoção indevida de gates. Autor do ADR/alinhamento não concede seu próprio PASS.

## Registro do executor — @architect

- Lifecycle: Ready → InProgress → InReview, em 04/11/2026. Sem Done ou QA PASS próprio.
- ADR 0004 registra a escolha humana, supersessão pontual e G3 BLOCKED no pin RC.
  RQB v2 e factory `drizzle({ client, relations })` alinhados aos snapshots 006;
  exemplos anteriores identificados como históricos 0.45.4, não apagados dos probes.
- Validação estática própria: links locais/anchors, fences/whitespace, versões,
  89 hashes de snapshots/documentação 006 e os três TS2307 em cinco superfícies
  conferidos. Corpo histórico dos dois planos, blocos AIOX e seção de segurança
  do AGENTS preservados; evidência JSON registra hashes antes/depois sem Git.
- Gates reais em cópia isolada: `npm run lint`, `npm run typecheck`, `npm test`,
  `npm run build`, todos exit 0 em Node 26.13.0, npm 11.20.0, TS 7.0.2, oxlint
  1.91.0. **179 testes, zero falhas/cancelamentos/skips**. Não executados no checkout;
  sem limpeza de seus outputs. Cópia de 448 inputs e tooling existente conferida
  antes/depois; 32 inputs pertinentes individualizados em `007-gates.json`.
- Sandbox retido: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/007-docs-219rv8qw`.
  Logs completos e instrumentação ficam ali, com paths/hashes e limites nos JSONs;
  o log de testes no JSON é excerpt explícito. Preservar TMP ou repetir em nova
  cópia para arquivamento de longo prazo, sem fabricar log integral neste relato.
- Não houve install, DB/Docker, aquisição remota, pack, mudança de implementação,
  dependências/exports, corpus/tests005, website ou framework. RTK herdado ausente;
  memória consultada sem contexto pertinente. Diretório sem Git; CodeRabbit não
  executado. Esta verificação não é QA nem teste integrado SQL/HTTP/RLS/distribuição.
- Mudança concorrente detectada na auditoria final de 18:44 UTC:
  `docs/stories/008-g3-types-waiver.md` foi adicionado fora deste ownership, sem
  criação/edição por este executor; em seguida surgiram arquivos de dispatch/state
  em `.aiox/sdc/008/`, também externos. A comparação global retornou exit 1 por essa
  adição; os 1.909 arquivos protegidos preexistentes continuaram idênticos e os
  32 inputs pertinentes dos gates foram reconferidos. Não removido/revertido;
  origem não atribuída. Janela inicial exit 0 e delta final constam na evidência.

## Validação de preparação — SM/PO

- [x] Autorização humana explícita, pin exato e recorte DOCS ONLY registrados.
- [x] AC verificáveis, responsabilidade architect/QA e ownership disjunto definidos.
- [x] Dependência somente 002; fontes 006 distinguem falha técnica e investigação.
- [x] Ready para execução documental, sem implementar a story ou conceder QA PASS.

## Change Log

Versão abaixo é da story (SemVer), não release ou alteração de versão do pacote.

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Story Ready DOCS ONLY para alvo Drizzle RC exata explicitamente autorizado; histórico/core preservados e G3 BLOCKED. | @sm/@po |
| 2026-11-04 | 1.0.1 | InProgress: @architect iniciou alinhamento documental; baseline/hashes capturados em sandbox próprio, sem disputar outputs. | @architect |
| 2026-11-04 | 1.1.0 | Alinhamento DOCS ONLY e ADR 0004; pin RC autorizado, RQB v2 proposto, histórico/core preservados; gates isolados exit 0 e evidências próprias. InReview para QA independente; G3 BLOCKED. | @architect |
| 2026-11-04 | 1.1.1 | QA Gate PASS documental — Status: InReview → Done. Snapshot 007 conferido, supersessão posterior ADR 0005 delimitada; sem aprovação de 008 ou G3/G4/G5. | @qa |

## QA Results

### Review Date: 2026-11-04

### Reviewed By: Quinn (@qa), GPT-6.1 Sol — execução independente do @architect

**PASS documental**, restrito aos AC1–6 da entrega 007. Relatório completo em
`docs/qa/007-drizzle-rc5-target-review.md`. Não houve implementação nem alteração
do Registro do executor ou dos ACs pelo revisor.

- Pin **1.0.0-rc.5 exato** autorizado para desenvolvimento/integração, prerelease,
  sem suporte presumido; Nest latest estável, Node26.13.0 e tipagem rigorosa mantidos.
- O snapshot produzido pela 007 mantinha **G3 BLOCKED**, três TS2307 upstream e
  exit 1 em 006. A política vigente foi supersedida pontualmente depois pela
  **008/ADR 0005: waiver parcial das três tuplas exatas; demais verificações PENDING
  e obrigatórias; G4/G5 sem waiver**. Isso não corrige o compilador nem aprova 008.
- RQB v2/factory/generics conferidos nas fontes públicas preservadas em 006;
  propostas não são API implementada ou compilação integral aprovada.
- 89 snapshots e 13 hashes históricos conferidos; 68 links/fences da auditoria
  original e 75 links atuais pré-QA sem falhas. Corpos históricos dos planos e
  blocos AIOX/modelo de segurança do AGENTS permanecem idênticos à baseline.
- Logs integrais no TMP comprovam os quatro gates exit 0 e **179 testes aprovados**
  na cópia isolada, não no checkout. O JSON de testes contém somente excerpt,
  explicitamente identificado. Não houve reexecução dos gates por este QA.
- Os 448 inputs da cópia e 691 arquivos de tooling conferem. Dos 32 inputs
  pertinentes, 30 ainda coincidem; os dois planos diferem somente nas pontes
  posteriores do waiver, fora das seções lidas pelos testes. Não se atribui à
  execução histórica cobertura automática das revisões documentais posteriores.
- Preservação atual delimitada: packages/website/históricos/framework intactos;
  **1.908/1.909** protegidos preexistentes coincidem. A exceção é o state de
  orquestração `.aiox/sdc/007/state.json`, atualizado após a entrega; há adições de
  dispatch/preflight e 008, externas à autoria revisada. Auditorias globais do
  autor tiveram exit 1 e não são apresentadas como árvore global limpa.
- Somente esta story e os dois artefatos QA foram escritos. Sem install, DB,
  Docker, limpeza de outputs compartilhados, alteração de implementação ou remotos.
  CodeRabbit não executado: diretório sem Git; nenhum resultado limpo presumido.

### Gate Status

Gate: PASS → docs/qa/gates/007-drizzle-rc5-target.yml

Lifecycle aplicado: **InReview → Done**. O gate registra SHA256 dos bytes finais
desta story, após File List, QA Results, Status e Change Log; não é hash do input
anterior nem aprovação de compatibilidade por extensão.
