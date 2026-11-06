# Revisão independente — Story 002

Data: **04/11/2026**. Revisor: **@qa / Quinn**, separado do executor.

**Parecer vigente: PASS somente para a fundação privada da Story 002**, conforme
re-review ao final deste documento e gate `gates/002-library-foundation.yml`.
O CONCERNS inicial abaixo foi preservado como histórico, não é o verdict vigente.

## Parecer inicial — histórico

**CONCERNS — fundação apta a receber complementação de testes/evidências e
re-review; não é QA PASS nem conclusão da story.** Não foi identificado bug alto
ou bloqueante de autorização, canonicalização ou lifecycle no código inspecionado.
Há dois findings médios de confiabilidade dos gates/cobertura abaixo. Os gates
reais já estão evidenciados, inclusive após `ci`; o aceite ainda requer tratar os
findings e consolidar a rastreabilidade final da entrega.

Este parecer cobre somente o core interno e o bootstrap privado. **G3 continua
bloqueado**: os 70 diagnósticos do grafo ORM não foram resolvidos nem dispensados.
Não se exige SQL, NestJS, Drizzle, pack/consumer ou features fora desta story para
aprovar apenas a fundação. Nenhuma garantia RLS deriva desta revisão.

## Escopo e método

- Lidos `AGENTS.md`, `.aiox-core/constitution.md`, a story, ADR 0002, plano de
  verificação e `docs/architecture.md`. O `RTK.md` herdado não foi encontrado em
  `/Users/satanare/RTK.md`. O ambiente informa ausência de repositório Git.
- Inspecionados integralmente os quatro arquivos de produção e os dois de testes
  de `packages/tenancy/`, seu `package.json` e os três tsconfigs; também
  `package.json`, `tsconfig.base.json`, `.npmrc`, `.nvmrc`, `.gitignore` e `README.md`
  da raiz. Conferidos lock, entrypoint e declarations emitidas relevantes.
- Sem instalação, `npm ci`, alteração de `node_modules`, execução dos gates em
  paralelo ao executor, leitura de `.env`/npmrc de usuário, banco, escrita remota,
  subagentes ou alteração de código/story. Único arquivo escrito: este parecer.
- Evidências do executor são identificadas como tais, não como execuções do QA.
  Os probes próprios abaixo foram somente de leitura sobre o `dist` já existente.

## Findings

### QA002-M01 — Médio: saídas obsoletas podem alimentar testes/build

**Local:** `packages/tenancy/package.json:20-22`, `tsconfig.test.json:4-7` e
`tsconfig.build.json:4-10`.

`pretest` apenas emite com `tsc`; `test` descobre arquivos em
`.test-dist/tests/*.test.js`. TypeScript não remove outputs de fontes removidas ou
renomeadas. Assim, depois de uma execução, remover/renomear uma suíte pode deixar
seu JS antigo sendo executado como se ainda pertencesse ao source atual. Remover
todos os `*.test.ts`, mantendo o teste de tipos, pode continuar executando a suíte
antiga. `npm ci` limpa dependências, **não** essas saídas. `dist` tem o mesmo risco
de resíduos de módulos/declarations removidos.

Isso não invalida automaticamente os 58 testes atuais, cujas fontes foram lidas;
é um caminho concreto de false green em execuções incrementais. Não é evidência
de que o executor tenha usado esse caminho. Constatação estática; não foi feita
remoção/renomeação de arquivos neste checkout para reproduzi-la.

**Correção/verificação necessária:** gerar testes e build em destinos limpos ou
implementar reconciliação equivalente. Em fixture descartável, compilar uma suíte,
remover/renomear sua fonte e repetir o comando: o JS antigo não pode ser executado.
Com zero testes runtime, o gate precisa falhar explicitamente. Repetir para um
módulo de produção removido e verificar ausência de JS/declarations residuais.
Não usar exclusões de tipos, `--if-present` ou sucesso artificial como correção.

### QA002-M02 — Médio: cenários exigidos não têm regressões persistentes completas

**Local:** `packages/tenancy/tests/tenant-scope.test.ts:108-123,162-184,222-275,284-302`.

O core parece implementar corretamente esses casos, mas os oracles atuais não
comprovam integralmente AC 6/8/9/10 e a tabela de testes da story:

1. O teste concorrente A/B verifica metadata retida por B depois da falha de A,
   mas não consulta o guard naquele momento. Mesmo que B tivesse sido fechado
   indevidamente, ler sua metadata e retornar ainda poderia passar. Fazer nova
   entrada de dentro de B, após A falhar: exigir `TENANT_TRANSACTION_REENTRY`,
   nunca `TENANT_SCOPE_CLOSED`, e nenhuma autorização/work adicional.
2. No authorizer só há reentrada A→B antes de um `await` explícito. Cobrir mesmo
   tenant e A→B após barreira/await; incluir access malformado para comprovar que o
   erro de frame precede validação de input. Exigir exatamente uma autorização.
3. O snapshot altera o candidato, não a referência de `input.principal`. Substituir
   também o principal enquanto a autorização aguarda e conferir a referência
   original no request próprio. Um getter contado de `resolution.tenantId` pode
   verificar explicitamente captura única, sem releitura.
4. Os descendentes fechados cobrem sucesso, negação e erros externos, mas não
   resolução inválida. Acrescentar essa saída, nenhum trabalho e reutilização
   independente do caller após cleanup. Cobrir também erro de work síncrono.
5. A privacidade tem canário somente para negação. Exercitar todos os códigos
   próprios pertinentes com canários; conferir message/propriedades/serialização,
   ausência de `cause` sensível e de logs automáticos. Erros externos devem seguir
   preservados, não ser tratados como sanitizados.

Itens 1–3 foram sondados parcialmente pelos probes próprios descritos abaixo e
passaram. Isso é evidência favorável ao código atual, **não substituto de testes
de regressão versionados**. Não foi demonstrada falha de isolamento nesses casos.

## Evidências disponíveis neste snapshot

| Origem | Comando/checagem | Resultado |
| --- | --- | --- |
| Executor, `002-install.json` | `npm install --engine-strict --no-fund` | exit 0; 7 pacotes adicionados, 9 auditados, 0 vulnerabilidades reportadas. |
| Executor, `002-gates-initial.json` | `npm run lint` | exit 0; 6 arquivos, 0 warnings/errors. |
| Mesmo arquivo | `npm run typecheck` | exit 0. |
| Mesmo arquivo | `npm test` | exit 0; 58 testes, 58 pass, 0 fail/cancelled/skipped/todo. |
| Mesmo arquivo | `npm run build` | exit 0. |
| Executor, `002-ci.json` | `npm ci --engine-strict --no-fund` | exit 0; hash do lock igual antes/depois: `aad5757c98dfc5f7c68dfaa9b66d24f2314544609e8c7c7d8f65f00aaeb83ba3`. |
| Executor, `002-gates-clean.json` | Os quatro gates após `ci` | Todos exit 0; lint 0 warnings/errors; 58 testes, 58 pass e nenhum fail/cancelled/skipped/todo. |
| Executor, `002-types-and-exports.json` | Versões, grafo TS e controles negativos | Node `26.13.0`, npm `11.20.0`, TS `7.0.2`, oxlint `1.91.0`; grafo inclui os seis arquivos próprios e nenhum import de integração; sem diretivas negativas, 8 diagnósticos esperados, exit 1. |
| Executor, `002-dependencies.json` | `npm ls --all --json` e `npm audit --json` | Ambos exit 0; audit reporta 0 vulnerabilidades. |
| Executor, `002-preservation-after.json` | Hashes antes/depois e topologia | 9 paths preservados; lock raiz alterado no bootstrap autorizado, snapshot original `MATCH`; sem lock filho. A evidência limita-se aos paths listados, não a diff integral. |
| QA, probe inline Node ESM | 8 verificações sobre artefato existente | exit 0, `process.version === 'v26.13.0'`. |

A repetição dos gates depois do `ci` e as versões de ferramentas foram conferidas
nas evidências disponibilizadas ao final da revisão. Isso resolve a pendência de
execução inicial; não significa limpeza de `dist`/`.test-dist` (M01). O lock e
`npm ls` também registram `@types/node` `26.6.6`. Resta consolidar a proveniência da
reconferência do TS latest estável anterior à instalação: o plano declara consulta,
mas os registros examinados aqui não contêm a resposta do registry correspondente.

O probe próprio importou `dist/context/tenant-scope.js` apenas como detalhe interno
e conferiu: entrypoint runtime somente `TenancyError`; três tentativas de subpath
interno recusadas com `ERR_PACKAGE_PATH_NOT_EXPORTED`; reentrada A/A e A/B e input
inválido no authorizer após await; B permanece ativo após A falhar; substituição da
referência do principal não altera o snapshot. Não houve build pelo QA, instalação
consumidora, banco ou teste de pacote distribuído. Os outputs foram observados no
tool de execução desta sessão, não criados como arquivo de evidência separado.

## Aspectos conformes por inspeção

- Authorizer obrigatório, capturado/bound na construção; configuração de tipo
  copiada; nenhuma dependência Nest/Drizzle/pg/Prisma no grafo próprio.
- Frame por instância, instalado antes da autorização; guard antecede access;
  `finally` fecha/limpa em todas as saídas dentro do frame. Não há singleton,
  `disable()`, setter/getter público ou armazenamento de principal no frame.
- Candidato e principal capturados antes da suspensão; objetos próprios frozen,
  sem congelar profundamente objetos externos. Resolução copiada uma vez.
- TEXT preservado sem normalização; UUID lowercase com hífens, sem impor versão.
  Autorização antecede work; retorno e erro externo preservados por `await`.
- Exports map permite somente `.`; barrel runtime contém apenas `TenancyError`.
  Declaration interna existir em `dist` não equivale a subpath público e não é
  sandbox contra imports arbitrários por caminho de filesystem.
- Scripts raiz apontam literalmente ao único workspace aprovado; TS estrito,
  `skipLibCheck: false`, `.js`/NodeNext, sem exclusões mascarando código ORM.
  Build seleciona fonte; typecheck inclui source e testes. README limita claims.

## Condições para re-review / aceite

1. Tratar M01 e adicionar as regressões relevantes de M02, sem ampliar o escopo.
2. Repetir os gates após eventuais correções e manter comandos/exits/totais. Os
   gates após `ci`, versões e controles negativos de tipos já foram conferidos;
   consolidar a reconferência do tooling selecionado. Auditar dependências não
   aprova segurança do produto.
3. Manter a preservação dos arquivos fora do recorte (já conferida para os 9 paths
   registrados) e atualizar file list/checklist pelo executor. O QA não alterou a
   story nem seu lifecycle por restrição desta revisão.
4. Rever evidências finais antes de qualquer QA PASS. CodeRabbit não foi executado
   (sem Git; limitação já prevista na story). G3/G4/G5 não recebem aprovação por
    extensão deste parecer.

## Re-review independente — 04/11/2026 — parecer vigente

**PASS — QA002-M01 e QA002-M02 resolvidos e verificados. Nenhum finding aberto
neste recorte.** O revisor não implementou as correções. Foram relidos os arquivos
alterados, o núcleo, contratos, erros, exports, configurações e regras locais de QA.
Não houve instalação ou alteração de produção/testes/config pelo QA.

### Resolução dos findings e qualidade dos oracles

- **M01 resolvido:** `pretest` limpa `.test-dist` antes de compilar; `prebuild`
  limpa `dist`. Os targets são uma enumeração fixa resolvida a partir do script,
  não do cwd ou de um path arbitrário recebido. `lstat` recusa symlink (inclusive
  dangling) e arquivo regular no destino. A remoção recursiva só recebe os dois
  diretórios gerados aprovados; não é uma sandbox contra mutação hostil concorrente
  do filesystem. Nenhuma garantia contra esse atacante é necessária/anunciada.
- `tooling.test.ts` usa fixtures novas, npm com config isolada e symlink somente
  para leitura das ferramentas instaladas. Remove esse symlink antes de descartar
  a fixture. Executa os scripts reais: compila suíte antiga, substitui por nova e
  exige ausência do output/marker antigo; remove a última suíte e exige falha com
  mensagem específica de zero suítes. Também remove módulo e exige ausência de
  JS, declarations e ambos os maps, preservando o entrypoint atual. Para symlinks
  de ambos os outputs e target arbitrário exige recusa e sentinel preservado.
- O runner descobre arquivos runtime compilados, recusa lista vazia e propaga
  status/erro do subprocesso Node. O contador `suites 0` do `node:test` não significa
  ausência de testes: não há `describe`, mas **67 testes efetivamente executados**.
  Os três testes de tooling e seus markers não são alegados como cobertura SQL.
- **M02 resolvido:** regressões persistentes conferem substituição da referência
  de principal, leitura única do getter da resolução, reentrada A/A e A/B e input
  inválido após await no authorizer, fechamento após resolução inválida, caller
  novamente utilizável e throw síncrono de work. O teste concorrente agora consulta
  o guard de B **depois** de A falhar: exige reentry (não scope fechado) e exatamente
  duas autorizações. Canários cobrem os seis códigos, stack/serialização/cause e
  ausência de logs; erro externo conserva identidade/detalhes.

### Evidência conferida e execução própria

- A falha inicial de sintaxe continua registrada em `002-qa-fixes-initial.json`:
  lint/typecheck/test falharam, sem falso sucesso; build passou pois não compila
  testes. Não foi apagada nem reclassificada como execução verde.
- `002-qa-fixes-gates.json` e `002-qa-fixes-clean.json`: quatro gates verdes após a
  correção; novo `ci` normal/estrito, lock inalterado, `npm ls`/audit verdes. Hashes
  atuais de fonte/scripts/testes/config coincidem com os inputs do executor.
  Apenas README difere por atualização documental lida e incluída no rerun do QA.
- `002-tooling-registry-reconfirmation.json`: versões e integridades dos três
  pacotes conferidas contra o lock. É consulta nova, não prova retroativa da
  consulta original; antecede o novo `ci` da revisão, sem downgrade/RC/patch.
- `002-qa-fixes-types.json`: grafo atual estrito inclui fonte e testes, sem
  Nest/Drizzle/pg. Retirar as oito directives em sandbox produz oito diagnósticos
  exclusivamente em `contracts.types.ts`; não são erros de runtime mascarados.
- **QA executou sequencialmente**, na raiz, Node absoluto `26.13.0` e env isolado
  de `002-install.json`: `npm run lint`, `npm run typecheck`, `npm test`,
  `npm run build`, todos **exit 0**. Lint: nove arquivos, zero warnings/errors.
  Testes: **67 pass**, zero fail/cancelled/skipped/todo; duração observada
  `2736.937708 ms`, não benchmark de performance do produto.
- Após build próprio, QA conferiu entrypoint com apenas `TenancyError`, três
  imports de subpath recusados e ausência de testes no `dist`. Os vinte inputs
  rastreados permaneceram idênticos antes/depois; paths protegidos mantêm os hashes
  informados pelo executor. Evidência própria: `002-qa-rereview.json`.

### Rastreabilidade dos ACs

| AC | Conclusão e prova |
| --- | --- |
| 1–3 | Atendidos: manifests privados, ESM/NodeNext estrito, tooling concreto, registry/lock, ci e gates reais; único workspace autorizado pelo ADR. |
| 4 | Atendido: contratos readonly/unknown, export map fechado e entrypoint conferido após build; sem primitiva de contexto pública. |
| 5 | Atendido: configuração/input negativos, autorização aguardada uma vez, negação/throw/reject/resolução inválida impedem work. |
| 6–7 | Atendidos: snapshot próprio sem congelar consumidor, metadata frozen, captura única, TEXT exato e UUID canônico, candidato distinto da resolução. |
| 8 | Atendido: frame desde authorizing, reentrada/closed precedem input, cleanup e caller restaurado, sem singleton/disable. |
| 9 | Atendido: resultado/erro preservados, seis códigos próprios, canários e logs; controles de tipos preservam inferência. |
| 10 | Atendido para o core: concorrência com barreiras, A/B/A, instâncias independentes, descendentes fechados, testes/types e limites documentados. |

Gate: PASS → docs/qa/gates/002-library-foundation.yml

Status aplicado pela autoridade QA: **InReview → Done**, Change Log `2.0.2`.
CodeRabbit permanece **não executado**, sem Git/config habilitada, conforme a
limitação prevista. Não há SLA/claim de performance a aprovar. **STACK-B1/G3 continua
bloqueado; G4/G5, SQL/RLS, NestJS/Drizzle, consumidor instalado e distribuição não
foram testados ou aprovados.** Os 70 erros upstream não foram resolvidos/excluídos
por esta fundação. Nenhum commit, push, PR, publicação ou banco foi utilizado.
