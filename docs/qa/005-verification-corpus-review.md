# Story 005 — Revisão QA preliminar independente

Data: **04/11/2026 UTC**. Revisor: **@qa / Quinn, GPT-6.1 Sol**, não autor da entrega.

**Resultado preliminar:** corpus atual rastreável e estados honestos; encontrados
**dois concerns medium no validator**, reproduzidos com negativos próprios. Os
68 testes existentes passam, mas não detectam essas duas lacunas de integridade.
**Sem gate PASS/FAIL/CONCERNS formal, Done ou transição de lifecycle.**
Quatro gates raiz aguardam evidência do coordenador/fan-in. **G3 permanece
bloqueado; G4/G5 e suporte SQL/RLS/Nest/consumer não estão aprovados.**

## Findings acionáveis

### TEST-005-01 — medium — Join aceita destino inexistente junto a destino válido

- Local: `packages/tenancy/tests/verification-corpus.test.ts:100–124,160–165`.
- `independentSources` confere os universos matriz↔TSV e os riscos das linhas,
  mas não resolve cada destino em `capacidades_planejadas` das melhorias.
  A validação do caso exige apenas que **algum** destino intersete suas capacidades.
- Reprodução: em cópia própria do TSV, acrescentar `/P9-99` ao campo
  `capacidades_planejadas` de `P1-H1`, preservando os destinos válidos. O validator
  aceita o corpus sem lançar erro, embora o join contenha capacidade inexistente.
  O controle que troca a melhoria por outra sem interseção é corretamente recusado.
- Impacto: uma ligação auxiliar quebrada pode receber validação verde. **Não há
  esse destino inválido no TSV atual**: todos os destinos atuais foram conferidos
  independentemente. É lacuna do oracle/negativos, não corrupção constatada do corpus.
- Ação: validar todos os destinos contra o universo independente de capacidades
  antes da interseção; adicionar negativo com mistura de destino válido/inválido,
  não só remoção de linha ou substituição por melhoria sem interseção. Relacionado
  ao AC5 e ADR 0003 §5 sobre joins inválidos.

### TEST-005-02 — medium — Detalhe core obrigatório pode desaparecer sem rejeição

- Local: `packages/tenancy/tests/verification-corpus.test.ts:183–190,246–258`.
- O requisito final verifica presença de AUTH/CTX em `seenSources`, não presença
  de cada **subcaso implemented-core/unit** exigido pelo AC2. O guard de escopo
  somente se aplica quando o próprio item se declara `implemented-core`.
- Reprodução: substituir `AUTH-01.core` por `AUTH-01.http`, ajustar o índice,
  mudar escopo/lane para `planned/e2e-http`, estado para `blocked`, fixture para
  `http-future`, fornecer blocker e remover histórico (`[]`/`null`). O validator
  aceita a perda do detalhe core: ficam cinco core, dez planned, com os 34 IDs e
  as dez famílias ainda presentes. Remover o caso sem substituí-lo é corretamente
  rejeitado pelo negativo já existente.
- Impacto: completude mínima do recorte core pode regredir sem alarme. Esta
  mutação **não** recebeu execução integrada nem reaproveitou evidência 002; a
  lacuna é cobertura estrutural mínima, não prova de bypass SQL ou promoção indevida.
  O corpus entregue atualmente possui os seis subcasos corretos.
- Ação: exigir para cada um dos seis `coreIds` um caso correspondente `.core`,
  `implemented-core`, lane `unit` e referências históricas válidas. Adicionar o
  negativo de substituição por caso planned com índice ainda consistente, além
  do negativo de simples remoção. Não é necessário proibir casos planejados
  adicionais para o mesmo ID-fonte.

Provas, comandos, resultados observados e hashes:
[evidência própria do QA](evidence/005-independent-review.md).
O coletor dos negativos retorna exit 0 por registrar observações; os dois
`expectationMet:false` **não são testes aprovados nem gate verde**.

## O que foi conferido

### Fontes, joins e semântica atual

- Relidos `AGENTS.md`, Constitution, tarefa `qa-gate` e ADR 0003 §§5–7; o ADR
  integral já havia sido lido nesta sessão. Lidos story, documento, JSON, relatório,
  validator integral, evidências 005, estratégia §3, linhas selecionadas das
  matrizes/TSVs, registro de riscos e testes/histórico 002. Não se executou o
  preflight ou qualquer comando por estar registrado em evidência.
- Reextraídos **34 IDs** da tabela independente da estratégia, não do índice do
  corpus. Índice único e bidirecional, com **15 casos / 19 adiamentos explícitos**.
  Famílias: AUTH4, CTX3, SQL10, TX6, ROLE3, DI2, CACHE1, HTTP2, TYPE1 e PACK2.
- Confirmados **6 implemented-core/specified**, **9 planned/blocked**,
  **zero executed** e todos os `evidence:null`. Cada adiamento descreve a obrigação
  restante; os seis core também mantêm o restante integrado explicitamente pendente.
- Universos independentes coincidem por igualdade literal: **292 capacidades /
  72 melhorias / 14 riscos S01–S14**. As 50 capacidades e 19 melhorias selecionadas
  existem. Todas as melhorias selecionadas intersetam capacidades do caso no TSV;
  os riscos e unidades de dependência atuais resolvem. Conferidos também todos
  os destinos atuais de `capacidades_planejadas`, além do que o validator faz.
  O corpus seleciona 13 riscos; S04 continua registrado na fonte independente,
  sem promessa de caso detalhado correspondente nesta entrega mínima.
- Ligações atuais são pertinentes ao recorte: AUTH/CTX distinguem identidade,
  awaited control, metadata e ALS; SQL/TX/ROLE detalham conexão/policy/privilégio;
  DI/HTTP exigem consumidor real; TYPE/PACK não herdam build privado como suporte.
  Os vínculos são rastreio **parcial/planejado**, não aceite integral das capacidades
  ou melhorias. Em particular, P5-M02 em CACHE é referência ao limite de cache/auth,
  não evidência de elegibilidade/key/Redis/search; X04 permanece fora do recorte.

### Evidência core e oracles futuros

- Lidos os corpos dos testes históricos referenciados, não apenas seus títulos.
  Conferidos hash de `tenant-scope.test.ts`, gate 002 e run 002: autorização
  awaited, input/negação, canonicidade, metadata frozen, reentrada, barreiras A/B,
  fechamento de descendentes e restauração do caller têm assertions reais.
  Nada disso prova aquisição, GUC, revogação de handle, HTTP ou DI-02.
- `contracts.types.ts` contém oito negativos internos; não foi contado como
  TYPE-01/PACK-01 integrado. Os **67 testes históricos não foram reexecutados**
  ou somados aos 68 testes do validator.
- As fixtures DB planejadas têm cinco tuplas A/B/C não vazias, role app por login
  TCP e seed/oracle admin segregados, comparação de tuplas completas e contraprova
  de sentinela owned. SQL-03 é SELECT representativo; não cobre CRUD inteiro.
  TX-03 exige reuse/overlap por PIDs e barreiras, sem sleep como prova.
- AUTH-04/HTTP-01 exigem credencial/membership e ordem real antes do executor.
  PACK exige tarball único/digest e consumer externo, sem alias/source/symlink.
  O texto de exemplo é preparação, não app ou executor fake. Não se exige agora
  execução de integrações explicitamente futuras para aprovar a especificação.

### Validator, negativos, comandos e hashes

- Validator privado só importa APIs nativas Node, fora de runtime/exports e sem
  novas dependências. Lookup parte do módulo, não de cwd; ausência de fontes falha.
  Valida enums/campos, fixtures, IDs/índice, lanes, blockers e referência histórica.
  `planned` não pode virar `executed`; core executed exige metadados completos,
  arquivo existente, hash e correspondência do registro por caso. Documento com
  hash válido não autentica execução, limite explicitado no documento.
- Inspecionados os negativos persistentes: IDs desconhecidos/duplicados/faltantes,
  ligação bidirecional, campos ausentes, melhoria sem interseção, riscos, lane,
  estado/evidência, arquivos independentes adulterados e drift da fonte core.
  Os dois findings acima são combinações que a suíte ainda não exercita.
- Todos os **21 hashes de inputs** de `005-corpus-validation.json` coincidem com
  os bytes atuais. As cópias de corpus/fontes/histórico no sandbox do executor
  coincidem com o checkout. Os captures `commands.json` e `commands-final.json`
  foram lidos como dados; stdout final/argv/cwd/exits coincidem com a evidência.
- Recompilação focal própria estrita Node26.13.0/TS7.0.2, somente para sandbox novo:
  exit0. JS gerado byte a byte igual ao do executor, SHA-256
  `d1066625efa3731105331ecb30ba24a1fc7b7910c76af2095fb0b1e6bc5bc451`.
  Reexecução focal com cwd `/`: **68 pass / 0 fail/cancelled/skipped/todo**.
  São testes de integridade, não 68 cenários de segurança executados.
- Negativos adicionais próprios: baseline aceita; dez corrupções isoladas
  corretamente recusadas; **duas corrupções aceitas indevidamente**, detalhadas
  acima. A extração temporária apenas expôs a função privada para sondagem;
  não alterou seu corpo nem arquivos de implementação no workspace.

## Pendências e restrições preservadas

- Saneamento/reavaliação dos dois concerns do validator pelo owner.
- Evidência serializada dos quatro gates raiz pelo coordenador. O JSON
  `005-corpus-gates.json` mantém `pending-fan-in`, exits/evidências `null` e
  `qaVerdict:null`; não substituído por lint/compile/test focal.
- CodeRabbit indisponível sem Git/config; não executado nem declarado limpo.
  Não houve instalação, npm ci, Docker, DB, escrita remota ou agentes adicionais.
  Nenhum output compartilhado foi compilado, limpo ou usado por este QA.
- Somente este parecer/evidência própria 005 e uma nota de resolução no review003
  foram escritos no repositório. Corpus, validator, testes, manifest, lock e stories
  não foram alterados. O sandbox próprio foi mantido para auditoria.

## Revisão identificada por conteúdo

| Arquivo | SHA-256 |
| --- | --- |
| `docs/stories/005-verification-corpus.md` | `6222402f6e2c871c19c8aeeaa0194a8c57962ec65bc6d899d28858033d2407d6` |
| `docs/testing/verification-corpus.json` | `d4f6664143a26e8dd3df396d65fef46c912ef955ad4be00f227e004afdecc630` |
| `docs/testing/verification-corpus.md` | `eaf32039795bf0f4fc145198ecc0b2dfa5ea93de4293882e1005c4a7347a6917` |
| `packages/tenancy/tests/verification-corpus.test.ts` | `e19b65e00decd1101840c26136df219f6287a9fbfd0032ae1c34a808555ecb79` |
| `docs/implementation/005-verification-corpus.md` | `8a5ca3a630299558df7e6afb4e25e27eb631c27eae4f51d11fe1f409249ffe37` |
| `docs/implementation/evidence/005-corpus-validation.json` | `5cbcef23239267cababf7c7ccf4a75dd1e554fb4c8051a8760094a27df0cb849` |
| `docs/implementation/evidence/005-corpus-gates.json` | `86de30498cb6efb1027c15428125683b36508e1597655238e07c7627c4914915` |

Hashes referem-se à revisão preliminar, sem autenticação de autoria nem gate final.

## Conclusão final após fan-in — 04/11/2026

**Gate FAIL; Status InReview → InProgress.** TEST-005-01/02 permanecem abertos,
medium: AC5 exige rejeitar ligações inválidas e preservar o detalhe mínimo, mas
os dois negativos próprios são aceitos. O FAIL é por aceite do validator não
atendido, não por ausência autorizada de SQL/HTTP/PACK nem por finding high de
segurança presumido. O corpus atual tem estados honestos, porém isso não valida
um oracle que aceita as duas regressões demonstradas.

A pendência raiz preliminar foi resolvida: fan-in auditado com quatro gates
sequenciais exit0, 170 pass/zero fail/cancelled/skipped/todo, 17 inputs atuais e
13 preservações conferidos. Os 68 testes existentes continuam verdes; contagens
não eliminam os falsos verdes adicionais. Corpus/validator/provas originais e
histórico preliminar acima foram preservados.

Correções e re-review cabem ao owner, conforme ações dos dois findings. Evidência
final: `docs/qa/005-verification-corpus-verification.md`. Gate/digest dos bytes
finais da story: `docs/qa/gates/005-verification-corpus.yml`. Não houve alteração
de implementação/testes/corpus nem execução Docker/install/ci. **G3 BLOCKED;
G4/G5/suporte e story 004 não aprovados.**

## Re-review vigente após correções — 04/11/2026

**Gate PASS; InReview → Done. TEST-005-01 e TEST-005-02 fechados; zero findings
abertos.** Mesmo revisor independente do FAIL, não executor das correções. Todo o
texto anterior é histórico e foi preservado integralmente, não reclassificado.

Inspecionados validator corrigido e nove regressões novas: dois destinos mistos
(incluindo melhoria não selecionada), seis substituições core e positivo HTTP
adicional. Auditado red com oito falhas esperadas antes dos guards e green77pass.
Em sandbox QA novo, recompilação estrita0/JS igual ao green, **77 focais pass**,
driver original byte a byte com **13/13 expectativas satisfeitas**, inclusive os
dois falsos verdes anteriores agora recusados pelas mensagens específicas. Probes
complementares rejeitam cada substituição core e destino misto não selecionado;
HTTP adicional válido mantendo core é aceito. Não se impôs total fixo de15 casos.

Corpus/fontes inalterados e demais requisitos reconfirmados:34IDs/15casos/19
adiamentos, seis core specified/nove planned blocked/zero executed; universos
292/72/14 e joins atuais válidos. AC1–6 atendidos no recorte de especificação e
validator. Fan-in **final** auditado: quatro gates sequenciais0,179pass/zero demais
contadores,17inputs atuais e13preservações. Não se usou total179 como fechamento
dos findings nem como execução SQL/HTTP/PACK; não se repetiram gates raiz sem necessidade.

Prova vigente, comandos/hashes e snapshot integral do gate FAIL anterior:
[005-rereview.md](evidence/005-rereview.md). Verificação vigente acrescentada em
[005-verification-corpus-verification.md](005-verification-corpus-verification.md).
Gate/digest final: [005-verification-corpus.yml](gates/005-verification-corpus.yml).
**G3 BLOCKED; G4/G5 e suporte não aprovados.** Sem alteração de fonte/teste/corpus/
config/deps/outra story/prova antiga do executor; sem install/ci/Docker/remotos ou
agentes. CodeRabbit segue indisponível sem Git/config, não declarado limpo.
