# 002 — Bootstrap privado e núcleo de autorização/contexto

## Status

**Done**

Fundação privada concluída após QA PASS independente neste recorte. Não é
desbloqueio de G3 nem aprovação da integração SQL/Nest/Drizzle ou do backlog integral.

## Solicitação / Story

Como mantenedor da nova biblioteca, quero um pacote privado mínimo em
`packages/tenancy/`, com autorização e contexto assíncrono internos verificáveis,
para desenvolver a fundação independente sem importar a implementação, as APIs ou
os bloqueios específicos de ORM da referência `nestjs-tenancy`.

Executor: `@dev`. Revisão arquitetural: `@architect`. Gate de implementação:
`@qa`, separado do executor, com inspeção dos contratos, testes negativos e execução
de lint/typecheck/test/build. Revisão inicial CONCERNS registrada; correções
submetidas a re-review independente, sem autoaprovação do executor.

## Contexto, fontes e dependências

- `AGENTS.md`, seções Identidade, Stack, Modelo de segurança e Qualidade: biblioteca
  própria, latest estável, Node.js `26.13.0`, fail closed e evidência real.
- `docs/architecture.md`, decisões D04/D06/D09/D10 e seções 4–6/8: authorizer
  obrigatório, ESM/NodeNext, frame desde a autorização, identidade imutável,
  reentrada recusada, instâncias independentes e núcleo sem imports Nest/Drizzle.
- `docs/planning/scope-and-sequencing.md`, F02/F03/F14/F15 e U03/U08: este recorte
  antecipa somente a fundação independente e o skeleton privado. Não conclui U01,
  U03 integrado, U08 candidato ou aprova as demais unidades propostas.
- `docs/compatibility.md`, STACK-B1/G3: Drizzle `0.45.4` apresentou 70 diagnósticos
  upstream em compilação estrita pg-only com TS `7.0.2` e `6.0.3`. Isso continua
  bloqueando integração futura, não o core que não importa Drizzle. Não usar
  downgrade, RC/beta, `skipLibCheck`, ambient shims ou patch de `node_modules`.
- Story `001-docusaurus.md`: `Ready for Review`; site independente, não dependência
  desta entrega. Seus gates, ferramentas e dependências não validam a biblioteca.
- Snapshot de preparação: sem Git, README ou `package.json` raiz; lock raiz v3 com
  `packages: {}`. Sem biblioteca existente. Não apagar esse lock sem investigar sua
  reconciliação com o bootstrap. Decisões existentes estão na arquitetura.

Não há epic/PRD de implementação aprovado a presumir: a solicitação direta delimita
esta story. Nenhuma conexão, credencial, `.env`, instalação Nest/Drizzle ou banco é
necessária para o incremento. A dependência U01 aplicável aqui é a validação das
ferramentas realmente usadas pelo core; o bloqueio Drizzle não é declarado resolvido.

## Acceptance Criteria

1. **Bootstrap privado real.** Raiz e `packages/tenancy/package.json` são privados,
   sem identidade de publicação definitiva. O pacote usa ESM único (`type: module`),
   `module`/`moduleResolution: NodeNext`, imports relativos `.js`, declarations,
   `strict: true` e `skipLibCheck: false`. Build com TypeScript, sem bundler,
   transpile-only, alias dependente da árvore ou escape de tipos para passar gates.
   Reconfirmar a última versão estável do TypeScript antes da instalação e registrar
   versão exata/lock; `7.0.2` é apenas a baseline observada. Executar no Node.js
   `26.13.0`, registrando também npm e tooling efetivamente selecionado.
2. **Instalação e gates coerentes.** `npm run lint`, `npm run typecheck`, `npm test`
   e `npm run build`, da raiz, validam de fato o pacote. Lint usa ferramenta TS real
   compatível com a versão escolhida; testes usam `node:test`; typecheck inclui
   source e testes de tipos; build emite JS/declarations sem incluir os testes no
   runtime. Nenhum `echo`, sucesso artificial, `--if-present`, exclusão de erros ou
   teste vazio substitui validação. Documentar instalação limpa com `npm ci` e
   comandos exatos da topologia escolhida, sem depender de tooling global/site.
3. **Topologia mínima, sem framework monorepo.** A base prevista na arquitetura é
   root privado encaminhando comandos por `npm --prefix packages/tenancy` e locks
   coerentes. Um único workspace **nativo npm**, limitado literalmente a
   `packages/tenancy`, só pode substituir essa base se `@architect` validar e
   registrar a necessidade concreta de lock/`ci`/gates raiz antes dessa escolha.
   Nesse caso, usar um lock de instalação raiz coerente e root gates direcionados
   ao único pacote. Não usar glob que incorpore `website/`, ferramentas de monorepo,
   vários pacotes ou dependências do AIOX/site. É bootstrap, não framework monorepo.
4. **Contratos mínimos tipados.** Implementar os contratos abaixo e metadata
   `readonly { tenantId: string }`. `principal` permanece opaco `unknown`, sem
   decoder/autenticação presumida. O núcleo de execução/contexto é interno; nomes
   internos não se tornam promessa de API pública. Nenhum export runtime público
   oferece `run`, setter/getter de contexto, bypass, executor SQL ou cliente base.
5. **Autorização obrigatória e anterior ao trabalho.** Configuração sem authorizer
   válido ou `tenantIdType: 'text' | 'uuid'` válido falha no bootstrap. Em cada
   chamada externa válida, aguardar exatamente uma autorização antes de invocar
   o callback interno de trabalho. Access ausente/malformado, negação (`null`),
   throw/reject ou resolução inválida nunca executam trabalho. Não há authorizer
   permissivo default, fallback ao candidato ou cache/retry de autorização.
6. **Snapshot sem mutação do consumidor.** Antes do `await`, capturar candidato e
   referência do principal em um novo request próprio readonly para o authorizer.
   Não reler o objeto access original para decidir identidade após a suspensão.
   Não clonar profundamente, congelar ou alterar o principal, access ou resolução
   pertencentes ao consumidor. Capturar uma vez o `tenantId` da resolução válida em
   metadata própria imutável em runtime; alterações posteriores do retorno/input
   não mudam o tenant autorizado. Frame guarda identidade, nunca principal/tokens.
7. **Identidade canônica explícita.** Validar candidato como string não vazia, sem
   NUL e whitespace externo; ele não é credencial. Validar novamente a identidade
   resolvida conforme configuração: TEXT preserva valor exato, sem normalização;
   UUID exige representação lowercase com hífens `8-4-4-4-12` hexadecimais, sem impor
   versão UUID. Não fazer trim, coerção, lowercase ou fallback silencioso. Candidato
   textual pode resolver para UUID autorizado; só a resolução validada é metadata.
8. **Frame desde authorizing e lifecycle fail closed.** Cada instância possui seu
   próprio `AsyncLocalStorage`. Instalar frame privado sem identidade autorizada
   antes de chamar o authorizer; somente depois da resolução válida habilitar o
   trabalho. Recusar nova entrada na mesma instância sob frame ativo, durante o
   authorizer ou trabalho, mesmo tenant ou A→B, antes de nova autorização/trabalho.
   Em `finally`, fechar frame em sucesso, negação ou erro e restaurar caller. Nova
   entrada de descendente que herdou frame fechado falha como scope fechado; não
   abrir scope novo nem reutilizar autorização. Não usar `storage.disable()` por
   operação nem singleton/global `Symbol.for` para compartilhar contexto.
9. **Retornos, erros e privacidade.** Preservar resultado inferido e erros externos
   do authorizer/trabalho, sem converter erro em sucesso. Erros próprios possuem
   códigos estáveis: `TENANT_CONFIG_INVALID` (bootstrap), `TENANT_ACCESS_REQUIRED`
   (access ausente/inválido), `TENANT_ACCESS_DENIED` (`null`),
   `TENANT_RESOLUTION_INVALID` (resolução inválida), `TENANT_TRANSACTION_REENTRY`
   (frame ativo) e `TENANT_SCOPE_CLOSED` (frame herdado fechado). O nome de reentrada
   acompanha a arquitetura, mas não significa transação SQL implementada. Esses
   erros não carregam tenant privado, principal, tokens, SQL/params ou URLs. Sem
   logs/serialização automática; erros externos não são presumidos seguros para
   exposição. A verificação de frame precede input/authorizer em novas entradas.
10. **Isolamento comprovado no core.** Testes unitários e de tipos cobrem todos os
    critérios abaixo, incluindo concorrência, reentrada do authorizer e descendente
    fechado. Duas instâncias não compartilham frame, identidade ou configuração;
    operações independentes sucessivas A→B→A não são confundidas com nesting.
    Registrar comandos, versões, exit codes, totais e limitações reais. Manter G3
    explicitamente bloqueado e nenhuma alegação de suporte Nest/Drizzle/RLS,
    distribuição instalada ou segurança de banco baseada nesses testes.

### Contratos de referência para implementação própria

```typescript
interface TenantAccessRequest {
  readonly tenantId: string;
  readonly principal: unknown;
}

interface TenantResolution {
  readonly tenantId: string;
}

interface TenantAuthorizer {
  authorize(access: TenantAccessRequest): Promise<TenantResolution | null>;
}
```

O callback desta story recebe somente metadata canônica, não `tx`. Seu invocador
é detalhe interno testável, não um `run` público provisório. Os tipos acima não
autorizam por si. A aplicação/authorizer continua responsável pela autenticidade e
membership; não criar IdP, HTTP guard ou extratores nesta entrega.

## Checklist / Tasks

- [x] Reconfirmar TS latest estável e validar tooling no runtime-alvo; registrar
  decisão de instalação/locks e obter validação arquitetural se usar workspace (AC 1–3).
- [x] Criar manifests privados, configs TS/lint e scripts reais raiz/pacote, sem
  alterar `website/` ou infraestrutura AIOX (AC 1–3).
- [x] Implementar contratos, validação text/uuid e erros próprios (AC 4–7/9).
- [x] Implementar frame ALS por instância, snapshot, autorização aguardada,
  metadata imutável e cleanup/restauração (AC 5–9).
- [x] Escrever e executar testes unitários/type tests e controles negativos (AC 10).
- [x] Executar instalação limpa, lint, typecheck, test e build da raiz no Node
  requerido; registrar resultados e revisar exports/declarations (AC 1–4/10).
- [x] Documentar uso dos comandos/status privado, limites e G3 aberto; atualizar
  File List efetiva e submeter a revisão independente, sem marcar Done (AC 10).

## Testing / Dev Notes

Estrutura inicial restrita a `packages/tenancy/src/context/`, contratos/erros
internos e `packages/tenancy/tests/` (unit/types). Não criar diretórios Nest,
Drizzle, CLI ou testing público vazios para aparentar features. Testes podem
importar módulos internos sem adicioná-los ao export map do pacote.

| Grupo | Casos mínimos verificáveis |
| --- | --- |
| Bootstrap/access | Authorizer/config inválidos; missing/malformed access e principal opaco; callback não chamado em erro. |
| Ordem | Promise de autorização controlada: trabalho permanece zerado enquanto pendente; authorize uma vez; `null`, throw/reject, resolução inválida impedem trabalho. |
| Identidade/snapshot | TEXT exato; vazio/NUL/whitespace externo/não string recusados; UUID canônico válido e uppercase/formato inválido recusados; candidato diferente da resolução; mutação de access durante await e de resolução após captura; objetos do consumidor permanecem mutáveis e inalterados pelo core; metadata não pode ser alterada. |
| Reentrada | Mesmo tenant e A→B dentro de authorizer/trabalho, inclusive após await: erro de reentrada e nenhuma segunda autorização; guard não depende de identidade já preenchida. |
| Fechamento | Descendentes criados no authorizer e trabalho, liberados por barreiras após sucesso/negação/rejeição do scope: nova entrada falha `TENANT_SCOPE_CLOSED`; caller pode iniciar scope independente após cleanup. |
| Concorrência | A/B intercalados por barreiras, sem sleeps probabilísticos; sequência externa A→B→A; falha de uma operação não fecha outra; duas instâncias independentes, inclusive sobreposição. |
| Erros/retorno | Resultado do callback preservado; erro externo preservado; códigos próprios previsíveis; canários privados ausentes dos erros próprios e nenhum log automático. |
| Tipos/build | `@ts-expect-error` para mutação de request/resolution/metadata e uso indevido de principal `unknown`; inferência de resultado preservada; declarations estritas; ausência de runtime export público de contexto/run/bypass/SQL. |

Os testes de lifecycle comprovam somente recusa de novas entradas pelo núcleo.
Não prometem revogar tarefas JavaScript já iniciadas, handles retidos, transações,
cancelamento SQL ou recursos externos. Autorização pode perder validade depois da
resolução; revogação instantânea não está prometida. Sem DB/E2E/consumer nesta story.

## Fora de escopo

Executor Drizzle/pg, SQL/GUC/RLS/DDL, pool/transactions/savepoints, módulo/DI Nest,
HTTP, CLI, transportes/cache/telemetria, benchmark, helpers públicos, pack/consumer,
publicação, push/PR e mudança remota. Não adicionar peers Nest/Drizzle para fingir
integração pronta. Nome/escopo npm, licença e mantenedores permanecem decisões de
release; nenhum metadado herdado da referência é presumido.

## CodeRabbit Integration

Não executado. `core-config.yaml` não declara `coderabbit_integration.enabled` e
o diretório não possui Git; não inferir habilitação nem reportar resultado limpo.
Revisão futura deve focar autorização anterior ao trabalho, snapshot sem mutar
principal, lifecycle ALS, ausência de exports inseguros e gates reais. Se a
ferramenta estiver indisponível, registrar limitação e encaminhar a revisão a
`@qa`/`@architect`, sem simular aprovação nem instalar integração nesta story.

## Validação de preparação — SM/PO

- [x] Objetivo e limite derivados da solicitação direta; nenhuma feature ORM/Nest/CLI incluída.
- [x] Contratos e critérios rastreáveis à arquitetura; U03/U08 recortados sem declarar U01/G3 concluídos.
- [x] Casos positivos/negativos e critérios de conclusão verificáveis; checklist de implementação pendente.
- [x] Website isolado; workspace somente como alternativa sob validação arquitetural explícita.
- [x] Status Ready refere-se apenas à preparação; sem código, testes de produto ou verdict de QA.

Lacunas não bloqueantes deste recorte: versão/tooling concretos exigem reconferência
na implementação; workspace exige validação se escolhido. Bloqueio de integração
futura permanece STACK-B1/G3. Esta validação é documental, não execução dos gates.

## File List

- `docs/stories/002-library-foundation.md`
- `docs/decisions/0002-independent-core-bootstrap.md`
- `docs/qa/002-foundation-verification.md`
- `README.md`
- `.npmrc`
- `.nvmrc`
- `.gitignore`
- `package.json`
- `package-lock.json`
- `tsconfig.base.json`
- `packages/tenancy/package.json`
- `packages/tenancy/tsconfig.json`
- `packages/tenancy/tsconfig.build.json`
- `packages/tenancy/tsconfig.test.json`
- `packages/tenancy/src/contracts.ts`
- `packages/tenancy/src/errors.ts`
- `packages/tenancy/src/index.ts`
- `packages/tenancy/src/context/tenant-scope.ts`
- `packages/tenancy/tests/contracts.types.ts`
- `packages/tenancy/tests/tenant-scope.test.ts`
- `packages/tenancy/tests/tooling.test.ts`
- `packages/tenancy/scripts/clean-output.mjs`
- `packages/tenancy/scripts/run-tests.mjs`
- `docs/qa/002-foundation-review.md`
- `docs/qa/gates/002-library-foundation.yml`
- `docs/architecture.md` — nota de implementação/ADR; evidências históricas mantidas.
- `docs/compatibility.md` — distingue fundação da lane integrada não aprovada.
- `docs/implementation/evidence/002-initial-root-lock.json`
- `docs/implementation/evidence/002-preservation-before.json`
- `docs/implementation/evidence/002-preservation-after.json`
- `docs/implementation/evidence/002-install.json`
- `docs/implementation/evidence/002-ci.json`
- `docs/implementation/evidence/002-gates-initial.json`
- `docs/implementation/evidence/002-gates-clean.json`
- `docs/implementation/evidence/002-dependencies.json`
- `docs/implementation/evidence/002-types-and-exports.json`
- `docs/implementation/evidence/002-qa-fixes-initial.json`
- `docs/implementation/evidence/002-qa-fixes-gates.json`
- `docs/implementation/evidence/002-qa-fixes-clean.json`
- `docs/implementation/evidence/002-qa-fixes-types.json`
- `docs/implementation/evidence/002-qa-rereview.json`
- `docs/implementation/evidence/002-tooling-registry-reconfirmation.json`

`dist/` e `.test-dist/` são saídas geradas/ignoradas, não código a publicar.

## Dev Agent Record / QA Results

Implementação própria iniciada após preparação Ready e solicitação de continuidade
do usuário. Topologia workspace validada no ADR 0002; plano de verificação escrito
antes do código. Sem imports de implementação de referência, NestJS, Drizzle ou pg.

### Baseline anterior às correções QA — 04/11/2026

Ambiente efetivamente executado: Node **26.13.0**, npm **11.20.0**, TypeScript
**7.0.2**, oxlint **1.91.0**, @types/node **26.6.6**, darwin/arm64. Seleção por
binário Node absoluto; configs npm user/global vazios distintos e cache externo
próprio, sem ler `.env` ou credenciais. Instalação normal, sem `--ignore-scripts`.

- `npm install --engine-strict --no-fund`: exit0, lock reconciliado pelo npm; sem
  apagar o original, cujo snapshot/hash foram preservados.
- `npm ci --engine-strict --no-fund`: exit0; lock permaneceu idêntico.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: todos exit0,
  tanto inicialmente quanto após ci. Source/testes com strict e skipLibCheck=false.
- `npm test`: **58 testes passaram**, zero falhas/cancelados/skips/todo. São testes
  do núcleo implementado, não os probes upstream da Etapa 2.
- Controle de tipos em sandbox com as oito directives removidas: compilador falha
  com **8 diagnósticos locais esperados**, nenhum erro da fonte do core. Esse
  controle negativo não é compilação que deveria passar.
- Grafo `tsc --listFiles`: exit0 e sem Nest/Drizzle/pg. Entry ESM compilado exporta
  só `TenancyError` em runtime; import de subpath interno é recusado pelo export map.
- `npm ls --all --json`: exit0; `npm audit --json`: exit0, zero vulnerabilidades
  reportadas no conjunto instalado. Isso não é auditoria de segurança de SQL.
- Preservação: nove paths existentes (AGENTS/website/auditoria) intactos; única
  alteração prevista entre os paths protegidos é root lock, com snapshot original
  validado. Sem lock adicional no pacote, website fora do workspace.

Fontes/saídas integrais: `docs/implementation/evidence/002-*.json`. Sem DB, HTTP,
pack/consumer, integração Nest/Drizzle, benchmark ou publicação nesta unidade.
G3 permanece aberto; os 70 erros upstream não foram ocultados/excluídos de código
integrado existente: tal integração ainda não foi implementada.

### Correções QA — 04/11/2026

Inventário completo do parecer `docs/qa/002-foundation-review.md`: dois findings
médios, nenhum alto/bloqueante. Resolução pelo executor (sujeita a re-review):

| Finding | Resolução implementada | Evidência |
| --- | --- | --- |
| QA002-M01 | FIXED: cleanup limitado a `.test-dist`/`dist`, recusa symlink/target arbitrário e runner que falha sem suítes runtime. | `tooling.test.ts`: remover/renomear suítes e módulo, verificar outputs e zero testes. |
| QA002-M02 | FIXED: principal substituído durante await; getter contado; reentrada A/A, A/B e input inválido após await; resolução inválida/cleanup; work throw síncrono; guard de B após falha de A; canários dos seis códigos e ausência de logs. | Regressões persistentes em `tenant-scope.test.ts`. |

- Primeira validação das adições identificou erro de sintaxe em cast de um teste;
  corrigido antes do reenvio. Saída preservada em `002-qa-fixes-initial.json`.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: todos exit0
  após correção e novamente após **novo** `npm ci --engine-strict --no-fund`.
  **67 testes passaram**, zero fail/cancelled/skipped/todo. O total inclui três
  testes de tooling; os markers de suas fixtures não são cobertura de produto.
- `npm ls --all --json` e `npm audit --json`: exit0; zero vulnerabilidades
  reportadas. Lock inalterado após ci e nove paths protegidos continuam intactos.
- TypeScript **7.0.2**, oxlint **1.91.0** e @types/node **26.6.6** reconfirmados no
  registry como `latest`, versões/integridades iguais ao lock. Resposta persistida
  em `002-tooling-registry-reconfirmation.json`. Esta é uma **nova consulta** após
  correções, não prova retroativa da consulta pré-instalação, cujo retorno só
  constava no histórico de ferramentas. Sem mudança de versão/dependência.
- Ambiente npm isolado e Node **26.13.0** mantidos. Resultados integrais e hashes
  dos inputs em `002-qa-fixes-gates.json`/`002-qa-fixes-clean.json`.

Implementação concluída para re-review: **InProgress → InReview**. O executor não
concede QA PASS nem altera a story para Done. O parecer CONCERNS inicial permanece
histórico até decisão independente atualizada. G3 integrado continua bloqueado.

## QA Results

### Re-review independente — 2026-11-04 — Quinn (@qa)

**PASS somente para a fundação privada desta story.** M01/M02 resolvidos; scripts,
oracles e testes revisados sem implementação pelo revisor. QA repetiu os quatro
gates sequencialmente no Node **26.13.0**, env isolado, sem instalação: todos exit 0;
**67 testes passaram**, zero fail/cancelled/skipped/todo. Entry após build expõe
somente `TenancyError`; subpaths internos recusados, testes fora de `dist`.

Gates/ci/lock, controles negativos de tipos, registry e preservação do executor
conferidos. O CONCERNS inicial permanece histórico no parecer, superado por este
re-review. Fonte/scripts/testes/config não foram alterados pelo QA.

Gate: PASS → docs/qa/gates/002-library-foundation.yml

- Parecer: `docs/qa/002-foundation-review.md`, seção de re-review vigente.
- Execução própria: `docs/implementation/evidence/002-qa-rereview.json`.
- Limitação: CodeRabbit não executado, sem Git/config habilitada, conforme previsto.
- **STACK-B1/G3 permanece bloqueado**; SQL/RLS, NestJS/Drizzle, consumer/pack e
  G4/G5 não recebem aprovação por extensão deste gate. Os 70 erros upstream não
  foram corrigidos ou suprimidos aqui.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 04/11/2026 | 1 | Story criada e validada documentalmente para fundação privada, mediante solicitação direta. | SM/PO |
| 04/11/2026 | 2 | Bootstrap e núcleo implementados; gates/ci/controles executados, revisão independente pendente. | Dev |
| 2026-11-04 | 2.0.1 | M01/M02 corrigidos; 67 testes e quatro gates após ci; Status: InProgress → InReview. Versão 2 anterior tratada como 2.0.0 para continuidade semântica. | @dev |
| 2026-11-04 | 2.0.2 | QA Gate PASS — Status: InReview → Done | @qa |
