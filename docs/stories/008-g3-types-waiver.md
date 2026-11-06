---
story_id: "008"
depends_on: ["002"]
---

# 008 — Waiver documental restrito de tipos G3

## Status

Done

## Solicitação / Story

Como mantenedor, quero registrar a aceitação humana **“considero como aceitavel,
remova o bloqueio”**, referente aos três erros conhecidos da RC.5, para remover
**somente esse impedimento** ao avanço da implementação integrada, sem ocultar
falha do compilador nem aprovar compatibilidade ou isolamento.

**DOCS ONLY.** Executor: `@architect`, com apoio de `@dev` exclusivamente documental;
registra decisão humana já dada, não a inventa nem pede novo aceite. Entrega
InReview para `@qa` de execução/pessoa distinta, sem autoaprovação ou Done.

## Contexto / Dev Notes

- `AGENTS.md` (§Stack), `README.md` (§Alvo), `docs/compatibility.md`
  (§Alvo atual/Condição de desbloqueio) e `docs/architecture.md` (§§política/3):
  pin **`drizzle-orm@1.0.0-rc.5`**, prerelease, ainda sem integração SQL/Nest/RLS.
- `docs/decisions/0004-drizzle-rc5-target.md` (§G3) exige exit 0 e mantém bloqueio;
  a autorização atual o substitui **somente quanto aos três diagnósticos abaixo**.
- `docs/implementation/006-drizzle-rc5-validation.md` (§4), com
  `docs/implementation/evidence/006-rc5-diagnostics.json`,
  `006-rc5-fixtures.json` e `006-rc5-commands.jsonl` no mesmo diretório:
  mínimos e consumidores `adapted-v2` falharam com **exit 1, três upstream/zero
  locais**. Fontes originais não adaptadas e negativos possuem outros erros;
  não estão abrangidos.
- Dependência de entrega: 002. Artefatos locais de 006/007 são insumos, não
  dependências de aprovação QA. Preservar seus arquivos e lifecycle, inclusive
  mudanças concorrentes; esta story não os conclui nem reclassifica.

## Acceptance Criteria

1. **Decisão rastreável e limitada.** Criar ADR 0005 com a fala humana acima,
   data, fontes de 006 e waiver exclusivamente dos seguintes TS2307, relativos a
   `node_modules/drizzle-orm/`, no pin **1.0.0-rc.5**:

   | Path/posição | Módulo | Mensagem |
   | --- | --- | --- |
   | `singlestore/driver.d.ts:8:47` | `mysql2` | Cannot find module 'mysql2' or its corresponding type declarations. |
   | `singlestore/driver.d.ts:9:60` | `mysql2/promise` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
   | `singlestore/session.d.ts:9:79` | `mysql2/promise` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

   Não é blanket waiver por código, módulo ou contagem: novo erro, local/posição
   ou diagnóstico diferente bloqueia normalmente. Não estender à estável 0.45.4,
   outra versão ou falhas locais/contratos incompatíveis das fixtures originais.
2. **G3 parcial, não PASS.** Documentar **G3 — waiver parcial dos três TS2307;
   demais verificações PENDING e obrigatórias**. Remover somente esse impedimento
   para avançar implementação integrada em story própria. Manter inferência,
   controles negativos, engines, build/exports, biblioteca integrada e consumidor
   por validar. **G4 e G5 sem waiver**: PostgreSQL real/role efetiva, integração,
   HTTP e tarball consumidor continuam obrigatórios. Não declarar zero erros,
   compilação aprovada, compatibilidade/suporte, release ou garantia RLS.
3. **Falha visível e invariantes intactos.** Histórico tsc de 006 permanece FAIL,
   exit 1, sem edição de saídas. Futuro type gate deve informar os **três aceitos
   e exit nativo não zero**, quando presentes, separado dos demais resultados;
   nunca converter esse resultado em falso PASS/exit 0 do compilador. Preservar
   `strict: true`, `skipLibCheck: false`, Node **26.13.0**, Nest latest estável e pin
   exato. Aceitação não autoriza outro driver/mysql2, patch, shim, supressão,
   `any`/casts que apaguem inferência, downgrade ou versão/range/dist-tag flutuante.
   Nenhum script novo ou execução de probe é exigido nesta story documental.
4. **Alinhamento mínimo e histórico preservado.** Atualizar apenas os documentos
   canônicos da File List e pontes iniciais dos dois planos. ADR 0004 recebe
   **somente nota de supersessão pontual/link para ADR 0005**, preservando corpo e
   decisão do pin. Distinguir política vigente de baseline histórica; não reescrever
   corpos históricos dos planos, snapshots/evidências/relatórios 006/007, ADRs
   0002/0003, stories concluídas ou arquivos/lifecycle de 006/007. Sem mudanças
   de biblioteca, source/testes, dependências/manifests/locks/configs/scripts,
   SQL/DB, consumer, website, features ou operações remotas.
5. **Verificação e entrega honestas.** Produzir evidências próprias 008 de
   consistência/limites do waiver, links/anchors locais, proveniência dos três
   diagnósticos, fences/whitespace e preservação antes/depois por hashes sem Git.
   Registrar comandos, UTC, inputs, runtime/cwd, exits/saídas e limitações. Prever
   gates raiz reais `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
   no Node26.13.0; serializar após liberação de outputs ou usar cópia isolada
   verificável/tooling existente, identificando-a. Reuse só com hashes de todos os
   inputs pertinentes conferidos e origem explícita; ausente/divergente = PENDING,
   não PASS presumido. Gates verdes do core não validam a RC integrada. Atualizar
   checklist/File List real/Dev Record/Change Log e entregar para QA independente.

## Checklist / Tasks

- [x] Capturar baseline/hashes e conferir os três diagnósticos/fontes 006 (AC1/5).
- [x] Registrar aceitação e limites no ADR 0005 (AC1–3).
- [x] Alinhar documentos/pontes e nota no ADR 0004, sem reescrever histórico (AC4).
- [x] Verificar claims, links, proveniência/preservação e registrar gates reais (AC5).
- [x] Atualizar registros e entregar InReview, sem autoaprovação (AC5).

## File List / Ownership

**Criados na execução 008:**
- `docs/decisions/0005-g3-known-types-waiver.md`
- `docs/implementation/evidence/008-documentation-validation.json`
- `docs/implementation/evidence/008-gates.json`

**Atualizados na execução 008:**
- `docs/stories/008-g3-types-waiver.md` — existente da preparação; lifecycle e registros.
- `AGENTS.md`
- `README.md`
- `docs/compatibility.md`
- `docs/architecture.md`
- `docs/planning/scope-and-sequencing.md` — apenas ponte vigente.
- `docs/planning/verification-strategy.md` — apenas ponte vigente.
- `docs/decisions/0004-drizzle-rc5-target.md` — apenas nota/link de supersessão.

Criados na revisão QA independente, **não pelo executor**:
`docs/qa/008-g3-types-waiver-review.md` e
`docs/qa/gates/008-g3-types-waiver.yml`, com evidência própria em
`docs/qa/evidence/008-waiver-verification.json`. Nenhuma escrita nos outputs 006/007.
Ownership documental compartilhado com 007 exige liberação/coordenação antes de
editar; registrar divergência concorrente sem sobrescrever/reverter trabalho alheio.
Não spawnar agentes.

Coordenação nesta execução: delegação atual atribui expressamente o alinhamento
mínimo à 008; os sete documentos compartilhados foram relidos e seus hashes
conferidos contra baseline antes do primeiro patch. A adição concorrente
`docs/implementation/evidence/007-review-preflight.json` foi detectada, não criada
ou editada pelo executor; hash preservado na evidência 008. Também foram observados
o lifecycle concorrente da story 007 (agora Done) e seus artefatos de review,
registrados como alterações externas, nunca escritos/revertidos pela 008. Nenhum
conflito nos sete documentos compartilhados editados foi detectado.

## CodeRabbit Integration / QA limits

Sem Git: CodeRabbit indisponível/não executado; não instalar integração ou alegar
análise limpa. QA final revisa AC1–5, restrição exata e ausência de falso PASS,
proveniência/preservação e coerência dos docs; não concede aceite humano substituto.

## Dev Agent Record / QA Results

Executor: **@architect (Aria), GPT-6.1 Sol**, 04/11/2026 UTC. Transições desta
execução: **Ready → InProgress → InReview**. QA independente **PENDING**; nenhum
verdict do executor, Done ou auto-PASS.

- Registrada literalmente a autorização “considero como aceitavel, remova o
  bloqueio”, recebida do usuário na sessão solicitante e reproduzida na delegação
  atual/story. ADR 0005 aceita só as três tuplas exatas da RC.5, não os 70 erros
  da 0.45.4, outros erros/versões ou contornos. Demais verificações G3 obrigatórias
  e PENDING; G4/G5 sem waiver. Não é correção, suporte ou isolamento comprovado.
- Baseline sem Git: 454 arquivos; 445 protegidos permanecem idênticos; a mudança
  concorrente da story 007 é registrada separadamente, sem atribuição à 008. Corpo
  histórico dos planos preservado byte a byte; ADR 0004 idêntico após retirar
  somente a nota nova. Relatórios/evidências/fixtures/snapshots 006/007 preservados;
  nenhum lifecycle alheio alterado pelo executor. Leitura histórica como dados,
  sem executar seus comandos.
- Validação documental própria: 85 links locais, incluindo um anchor, fences e
  whitespace; cinco positivos históricos conferidos contra JSON/saída bruta e
  declarações preservadas, incluindo coluna/código/mensagem e hashes. Fontes e
  preservação em [008-documentation-validation.json](../implementation/evidence/008-documentation-validation.json).
- Gates **novos**, scripts reais raiz em cópia física isolada, Node absoluto
  **26.13.0**, npm **11.20.0**, TS **7.0.2**, ambiente npm isolado conforme padrão
  002: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, todos
  **exit 0**; **179 testes, 179 pass, zero fail/skip**. `--showConfig` das três
  configurações confirma `strict:true`/`skipLibCheck:false`. Inputs 453 e tooling
  694 entries idênticos antes/depois entre cópia e checkout; 32 inputs pertinentes
  reconferidos na entrega. Detalhes em [008-gates.json](../implementation/evidence/008-gates.json).
- A cópia usa apenas tooling já instalado, sem instalação de consumidor. Os
  resultados não são testes de RC integrada, SQL/Nest/HTTP/RLS ou G3 integral.
  Sem instalação/DB/Docker/remotos; manifests/lock/configs/source/testes intactos.
  Outputs compartilhados não foram executados/limpos. Sem CodeRabbit (Git ausente),
  sem agentes adicionais. `/Users/satanare/RTK.md` não encontrado.
- Instrumentação/logs completos e manifests retidos em
  `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/008-docs-ifTpeC/`;
  dependem de preservação desse diretório ou nova execução isolada para auditoria.
  Tentativas preparatórias do verificador documental falharam de forma visível:
  adição/lifecycle concorrentes 007 detectados, evidência própria ainda ausente e
  scanner inicialmente incluindo tabela histórica. Ajustou-se somente instrumentação
  temporária/ordem de geração, sem mudar evidências históricas ou resultados dos
  gates. A execução documental final é registrada separadamente.

### QA Results — revisão independente, 04/11/2026

Revisor: **@qa Quinn**, execução distinta do autor da story e do executor 008.
**PASS documental**, AC1–5 atendidos, sem findings acionáveis; **InReview → Done**.
O Dev Agent Record acima permanece histórico da entrega, não verdict do executor.

Gate: PASS → docs/qa/gates/008-g3-types-waiver.yml

- Parecer: `docs/qa/008-g3-types-waiver-review.md`; evidência própria:
  `docs/qa/evidence/008-waiver-verification.json`.
- Confirmadas as três tuplas exatas RC.5 em diagnóstico/saída/declarações preservadas;
  cinco comandos mantêm **FAIL/exit 1**, três upstream/zero locais. Nenhum waiver
  por código/módulo/contagem, para 0.45.4, erros locais ou negativos.
- Conferidos 445 arquivos protegidos, corpos históricos/ADR 0004, 85 links/1 anchor,
  640 conteúdos de snapshots, cópia física de 453 inputs/tooling 694 entries e os
  32 inputs pertinentes atuais. Gates novos do executor reutilizados somente após
  auditoria integral de atribuição/logs: quatro exits 0, **179/179 testes do core**;
  não nova execução por QA nem validação da RC integrada.
- **G3 segue com waiver parcial dos três TS2307; demais verificações PENDING e
  obrigatórias. G4/G5 sem waiver.** Sem compilação RC aprovada, suporte, release ou
  RLS comprovado. Autorizações, inserções, transações e roles não foram dispensadas.
- Sem edição de docs/ADRs/evidências do executor/source/configs/006/007 por QA;
  sem outputs compartilhados, install/ci, rede, DB/Docker, remotos ou novos agentes.
  CodeRabbit não executado por ausência de Git/configuração; não alegada análise limpa.

## Validação de preparação — SM/PO

- [x] Objetivo/contexto, fontes, dependência e ownership definidos.
- [x] AC verificáveis e waiver restrito, sem promoção dos demais gates.
- [x] Preservação, evidências/gates e QA independente previstos.
- [x] Ready somente para execução documental; nenhuma decisão humana/QA simulada.

## Change Log

SemVer da story, não versão/release do pacote.

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Ready DOCS ONLY para registrar waiver humano restrito dos três TS2307 RC.5; demais verificações e QA pendentes. | @sm/@po |
| 2026-11-04 | 1.1.0 | Ready → InProgress → InReview; ADR 0005, alinhamento mínimo, preservação/proveniência e gates novos isolados; QA independente pendente. | @architect |
| 2026-11-04 | 1.1.1 | QA Gate PASS — Status: InReview → Done; somente documental, AC1–5 e evidências auditados; waiver G3 parcial, demais verificações PENDING/G4/G5 sem waiver. | @qa |
