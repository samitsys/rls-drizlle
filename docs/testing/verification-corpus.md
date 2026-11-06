# Corpus mínimo de verificação — schema 1.0.0

## Estado vigente e alcance deste snapshot

O schema/JSON005 abaixo permanece um **plano histórico de casos**, não a lista
completa dos testes atuais. Nenhum estado foi promovido em massa por contagem.
As referências a superfícies ausentes e G3 bloqueado descrevem a entrega005;
posteriormente011/012/013 foram implementados e aceitos no recorte dos seus QA.

| Evidência integrada posterior | Resultado aceito | Não comprova |
| --- | --- | --- |
| [QA-B011](../qa/011-pg-owned-availability-signals-validation.md) | SQL21/47 markers, handoff2, dez cenários nativos, quatro perfis disponibilidade/sinais | Todos os casos deste JSON, pacote instalado ou cancelamento SQL |
| [QA-C012](../qa/012-integrated-nest-review.md) | DI29, HTTP26; suite530 do freeze012 | Grafo014 novo ou E2E do tarball |
| [CLI013](../qa/013-cli-final-review.md) | Contrato mínimo help/inventory/doctor read-only | Bin instalado ou isolamento por mera observação de catálogo |
| [QA014](../qa/014-cli-final-validation.md) |988/988 units e88/88 casos instalados no mesmo tgz;23+11 negativos e cleanup owned completos | TSC estrito, snippets inline separados, segundo/último setter instalado, suporte universal ou publicação |

G3/G5 vigentes admitem somente quatro TS2420 exatos/native1 pelo ADR0010, não
TSC strict PASS; G4 recebeu aceite no recorte011, sem waiver. Uma correspondência
de IDs ou a existência de um relatório não basta para alterar `state`/`evidence`.
A trava do schema005 contra promover `planned` a `executed` permanece intacta;
as evidências posteriores são vinculadas aqui sem simular migração do corpus.
O adendo `localCandidate014` do JSON vincula os resultados atuais aos IDs realmente
executados; `delivery017`, `completionI2`, `cases`, `fixtures` e `index` continuam
snapshots históricos, não promoção em massa dos34 IDs-fonte.

## Snapshot da entrega005

Especificação da [story 005](../stories/005-verification-corpus.md), conforme
[ADR 0003 §5](../decisions/0003-independent-verification-wave.md). O
[JSON canônico](verification-corpus.json) é um **plano de casos**, não um executor.
Não há SQL/RLS, módulo Nest ou app de exemplo implementados nesta entrega.
**G3 continua bloqueado; G4/G5 não estão aprovados.**

## Recorte e contabilidade

- **34 IDs-fonte** da tabela §3 da
  [estratégia](../planning/verification-strategy.md): AUTH 4, CTX 3, SQL 10, TX 6,
  ROLE 3, DI 2, CACHE 1, HTTP 2, TYPE 1, PACK 2.
- **15 casos detalhados**: AUTH-01…03.core e CTX-01…03.core, mais AUTH-04.http,
  SQL-03.postgres, TX-03.postgres, ROLE-01.postgres, DI-01.nest,
  CACHE-01.postgres, HTTP-01.nest, TYPE-01.consumer e PACK-01.consumer.
- **19 IDs sem caso detalhado** possuem `caseIds: []` e motivo concreto em
  `index[].remaining`; não são cobertura implementada ou especificação integral.
- Seis casos `implemented-core` / `specified`, com referências históricas unitárias
  002; nove casos `planned` / `blocked`. **Zero casos `executed` neste corpus.**
  `specified` significa especificação versionada, não que o core deixe de existir.

Os sufixos `.core`, `.postgres`, `.nest`, `.http` e `.consumer` identificam casos
locais; **não renumeram IDs da estratégia**. O índice é bidirecional: cada referência
resolve um caso que contém o mesmo `sourceId`, e todo caso aparece no índice.
Os seis subcasos core cobrem somente a parcela interna descrita: `remaining` mantém
explícita a obrigação integrada que eles não satisfazem.

## Fontes independentes e joins

O validator privado em
`packages/tenancy/tests/verification-corpus.test.ts` obtém o universo esperado
**diretamente da tabela §3 da estratégia**, não de `cases` ou `index`. A contagem 34
é um alarme de drift dessa baseline, não uma enumeração copiada do JSON.

1. `capabilityIds` resolve por igualdade literal na
   [matriz 03](../research/03-feature-parity-matrix.md) e no
   [TSV de capacidades](../planning/capability-disposition.tsv).
2. `improvementIds` resolve no [catálogo 05](../research/05-recommended-improvements.md)
   e no [TSV de melhorias](../planning/improvement-disposition.tsv).
   Cada melhoria deve intersectar uma capacidade selecionada no campo independente
   `capacidades_planejadas`. Nenhum ID é normalizado ou reescrito.
3. Os universos completos matriz↔TSV precisam coincidir: 292 capacidades e 72
   melhorias. Os riscos dos TSVs e de cada caso resolvem no
   [registro S01–S14](../research/04-security-and-gaps.md).
   `risk.rationale` explica pertinência, não declara exploit comprovado.
4. `dependencies` resolve unidades U/X na tabela de
   [sequenciamento](../planning/scope-and-sequencing.md). U03 em casos core denota
   somente o recorte interno entregue em 002, não U03 integrado concluído.

As disposições `PENDENTE_ACEITE` continuam propostas. Join válido não concede aceite
humano nem implementa capacidades. A proveniência da pesquisa é o snapshot
`@nestarc/tenancy@0.16.3`, SHA `81f97585b706289709ed51a68e242cc78e1c02fe`, registrado
nas matrizes locais; esta story **não atualizou nem reexecutou a auditoria externa**.
Hashes dos inputs efetivamente conferidos constam em
[005-corpus-validation.json](../implementation/evidence/005-corpus-validation.json).

## Contrato do JSON

| Campo | Regra / significado |
| --- | --- |
| `schemaVersion` | Semver `1.0.0`; validator recusa versão não suportada. |
| `sources` | Paths canônicos comparados com constantes independentes do validator. |
| `fixtures` | Identidade, estado, role, dados conhecidos, oracle e limites; fixtures futuras são descrições, não recursos criados. |
| `id`, `sourceIds` | Caso único derivado de ID-fonte literal; IDs-fonte conhecidos e sem duplicata no caso. |
| `capabilityIds`, `risk.ids` | Listas não vazias, únicas e resolvidas nas fontes. |
| `improvementIds` | Lista resolvida e semanticamente ligada por TSV; vazia exige `improvementNotApplicable` não branco. Quando aplicável, justificativa é `null`. |
| `lane` | `unit`, `type`, `integration-postgres`, `e2e-http`, `installed-package`, compatível com família/escopo. |
| `implementationScope` | `implemented-core` somente nos seis subcasos internos unitários; `planned` nas superfícies ausentes. |
| `state` | `specified`, `blocked` ou `executed`; distinto do escopo de implementação. |
| `prerequisites`, `actions`, `expected`, `failureOracle` | Listas não vazias com ordem, efeitos, observáveis e contraprovas concretas. |
| `data` | `fixtureId` resolvido e variações próprias não vazias, com escopo igual ao da fixture. |
| `dependencies`, `blockers`, `limits` | Dependências reais, motivo obrigatório em `blocked` e limites explícitos; blockers vazio nos demais estados. |
| `historicalTests`, `priorEvidence` | Só core: arquivo/título real de teste e gate/run 002; futuro usa `[]` / `null`. |
| `evidence` | `null` quando não executado; não inventar paths de resultado pendente. |
| `index` | Todos os 34 IDs, sem extras/duplicatas; casos correspondentes e obrigação restante ou motivo de adiamento. |

Para um subcaso core receber `executed`, é obrigatório fornecer `evidence.command`
(argv), `versions.node: 26.13.0`, TypeScript, `result`, `exitCode: 0`, `utc`, path
local existente e SHA-256. O documento de evidência por caso deve repetir exatamente
caseId/lane/implementationScope/comando/versões/resultado/exit/UTC. O run agregado
002 não é evidência por caso, e paths externos/ausentes ou hashes divergentes falham.
Resultado de execução com falha fica no relatório e impede essa promoção bem-sucedida;
não converter falha em green. Nenhum caso atual foi promovido.

**Schema desta wave recusa promoção de `planned` para `executed`.** Implementação
integrada futura precisa revisão própria do corpus/contrato/evidências antes de
remover essa trava; mudar apenas um campo ou emprestar resultado core é inválido.
Mesmo um documento existente com hash válido não autentica sua origem ou prova a
execução: o QA independente deve conferir comando, artefato, logs e oracle reais.

## Evidência histórica 002: alcance exato

Títulos em `historicalTests` foram conferidos no conteúdo de
`packages/tenancy/tests/tenant-scope.test.ts`. O validator confere também o hash do
arquivo contra `input_hashes` do
[run 002](../implementation/evidence/002-qa-rereview.json) e o
[gate 002](../qa/gates/002-library-foundation.yml). Os **67 testes históricos** não
são recontados como testes novos do corpus.

- AUTH-01: config/input/negação internos; objeto `principal` não é autenticado pelo
  core e aquisição de conexão nem existe nele.
- AUTH-02: controle awaited, throw/reject/resolução inválida e privacidade de erros
  próprios; erro externo preservado não é sanitização HTTP.
- AUTH-03: snapshot, canonicidade e metadata imutável; não é GUC aplicado.
- CTX-01: barreiras A/B, falha A sem fechar B e instâncias internas independentes;
  não é pool reuse, ingresso HTTP ou DI-02.
- CTX-02: caller restaurado e nova entrada de descendente fechado recusada; não
  revoga handles nativos/tarefas já iniciadas nem cancela SQL.
- CTX-03: reentrada authorizing/work recusada antes da segunda autorização; não
  demonstra ausência de segundo client/BEGIN na API pública ainda ausente.

`packages/tenancy/tests/contracts.types.ts` foi inspecionado: oito negativos de
readonly/principal unknown/resultado e ausência de export público interno. Esse
limite é deliberadamente **não atribuído** a TYPE-01 ou PACK-01 completos.

## Fixtures e oracles futuros

`postgres-future` define cinco tuplas não vazias A/B/C independentes dos resultados
observados. Toda prova SQL/TX/ROLE exige 004 verificado, recurso novo owned, login TCP
direto da role app e conexão admin segregada para seed/oracle. Oracle compara tuplas
completas e cardinalidade, não só contagem visível sob RLS. Inserir sentinela owned
extra deve produzir rejeição, não sucesso normal; erro/parsing vazio não equivale a
conjunto vazio válido. Smoke 004 sem policies não implementa estes casos.

SQL-03 é só SELECT representativo. TX-03 exige max1 com mesmo PID reutilizado e
max2 com PIDs/eventos de overlap, sem sleeps como prova. ROLE-01 inspeciona login,
ownership e grants; membership recuperável e objetos especiais ficam ROLE-02/03.
CACHE-01 delimita a configuração do executor Drizzle sem result cache/logger, não
uma integração Redis/search. `psql` do harness não prova driver host/PoolClient.

## Preparação do exemplo futuro (não criado)

1. Resolver G3 com versões estáveis concretas reconferidas. Baseline documental
   desta wave: Nest 12.3.3, Drizzle 0.45.4, pg 8.23.1; não é nova consulta nem
   compatibilidade anunciada. Registrar PostgreSQL18/imagem/digest reais no run.
2. Após U04/U05/U06 e candidato U08, instalar o mesmo tarball/digest em consumer
   novo **fora da árvore**, sem alias, symlink de distribuição ou import de source.
3. Consumer implementa autenticação de principal sintético e membership pA→A,
   pB→B, pNone→nenhum. AuthGuard antecede controller/service; estes usam somente a
   API explícita tenant-aware e aguardam a unidade. Não injetar root DB protegido
   por convenção e não criar IdP como parte da biblioteca.
4. Aplicar setup revisado somente no recurso owned. Executar AUTH-04/HTTP-01 e as
   futuras extensões da matriz com dataset conhecido e oracle admin independente.
5. Guardar argv/exits/versões/role/PIDs/fixtures/digest/resultados reais. Finalizar
   exemplo e evidência U10 somente depois de U07/U08/U09 e revisão independente.

Estes passos não são comandos executados, app funcional, executor fake ou suporte
prometido. HTTP-02, PACK-02 e os demais adiados continuam pendentes.

## Validação e reprodução

Parse sem banco, na raiz:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node -e 'JSON.parse(require("node:fs").readFileSync("docs/testing/verification-corpus.json", "utf8"))'
```

O runner existente descobre o `.test.ts` após compilação. O lookup sobe a partir do
**módulo**, reconhece o workspace raiz e exige corpus/fontes locais; não depende de
cwd, `.env`, alias ou symlink de distribuição. A execução isolada registrada foi
compilada estritamente pelo TS existente para uma árvore sandbox com cópias reais
dos inputs e executada com cwd `/`. Não usou `.test-dist`/`dist` compartilhados.
Argv, outputs, ambiente e resultados estão no
[relatório](../implementation/005-verification-corpus.md) e sua evidência.

Os controles persistentes corrompem IDs, índice, joins/TSV/fontes, fixtures, campos,
lanes, estados e evidência; o validator precisa lançar erro. Também detectam drift
do hash da evidência core. São **testes de integridade**, não execução de AUTH/SQL,
HTTP, consumer ou de suas contraprovas. Sem suites vazias, TODO/skip ou métricas de
cobertura inventadas. Para regressão global, os quatro gates raiz ficam para o
fan-in serializado do coordenador, conforme restrição de paralelismo desta entrega.
