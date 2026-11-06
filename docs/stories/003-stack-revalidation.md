---
story_id: "003"
depends_on: ["002"]
---

# 003 — Revalidação isolada da stack latest estável

## Status

Done

Preparação documental clara para investigação, não G3 aprovado.

## Solicitação / Story

Como mantenedor, quero reconfirmar a stack e reproduzir o bloqueio estrito em
sandbox, para decidir o próximo passo com evidência atual sem alterar a biblioteca.

Executor: `@dev` (investigação). `@architect` avalia implicações; `@qa` independente
revisa reprodução e conclusão. Nenhum executor concede seu próprio QA PASS.

## Contexto, fontes e dependências

- Solicitação direta autoriza o recorte U01 diagnóstico em paralelo a U02/U10,
  não todas as unidades ou expansões X de `docs/planning/scope-and-sequencing.md`,
  §§3 F14/F15 e 4 (paralelização).
- `docs/stories/002-library-foundation.md`: Done, QA PASS do core privado, 67 testes;
  nenhum executor SQL/Nest/Drizzle. Não reabrir sua implementação neste diagnóstico.
- `docs/decisions/0002-independent-core-bootstrap.md`, decisões 1/2 e fronteiras:
  core sem imports ORM e workspace único/lock raiz; G3 separado continua bloqueado.
- `docs/decisions/0003-independent-verification-wave.md`, §§2/3/6/7: parecer
  favorável ao diagnóstico independente, condicionado à execução/QA, sem G3 PASS.
- `docs/planning/stack-validation.md`, §§1–4: baseline histórica Nest `12.3.3`,
  Drizzle `0.45.4`, pg `8.23.1`, TS `7.0.2`; 70 diagnósticos upstream e zero locais.
  O install histórico usou `--ignore-scripts`: não prova instalação normal.
- `docs/planning/verification-strategy.md`, §§1/5/6, e `docs/compatibility.md`:
  distinguir investigação concluída, compilação e suporte integrado.

Não depende da entrega 004: nenhum DB, porta, Docker ou recurso externo de escrita
é necessário. Versões acima são baseline a reconferir, nunca pins presumidos.

## Acceptance Criteria

1. **Descoberta atual e reproduzível.** Consultar registry oficial antes de instalar;
   preservar URL, UTC, dist-tags, versão exata, engines, peers/optional peers,
   exports e integridade de Nest common/core/testing/platform-express, Drizzle ORM,
   `pg`/`@types/pg`, TypeScript e tipos/tooling realmente necessários. Confirmar que
   cada seleção é latest estável; discrepância entre tag e prerelease vira blocker,
   não licença para selecionar RC/beta ou versão antiga. Kit só se necessário,
   com justificativa; não é dependência obrigatória deste probe.
2. **Sandbox sem configuração herdada.** Usar diretório novo no TMP aprovado,
   `HOME`/cache próprios, ambiente permitido explícito e arquivos npm user/global
   vazios e distintos. Não ler `.env`, tokens, configs pessoais ou instalações do
   website. Executar Node **26.13.0** por caminho identificado, registrando
   `process.version`, plataforma/arquitetura e npm. Ausência do runtime é blocker.
3. **Instalação normal estrita.** Gerar manifest/lock próprios do sandbox com pins
   exatos e executar `npm install --engine-strict` e `npm ci --engine-strict`, com
   lifecycle scripts habilitados. Registrar argv/env permitido/exits/lock hashes e
   mudanças entre install e ci. Não usar `--ignore-scripts`, relaxar engines,
   override, downgrade, RC/beta, patch, shim ou dependência de outro banco/Prisma.
   Falha de install é resultado preservado; não inventar compilação subsequente.
4. **Fixture mínima auditável.** Preservar fonte/config completas: ESM/NodeNext,
   `strict:true`, `skipLibCheck:false`, import público mínimo documentado do adapter
   node-postgres, mais fixture Nest isolada para separar problemas. Resolver pelo
   export map da versão instalada, sem internals/monkey-patch. Compilar com tooling
   local do sandbox e guardar todos os diagnósticos e grafo `--listFiles`; nunca
   filtrar erros para tornar exit verde. Incluir fixture candidata tipada da API
   proposta e controles negativos de inferência/acesso conforme relatório de stack,
   sem importar source/dist local nem transformar proposta em API do pacote.
   Não conectar Pool nem executar SQL.
5. **Oracle diagnóstico e proveniência.** Classificar diagnósticos locais versus
   upstream com path/código/mensagem e totais; corrigir erros da própria fixture,
   sem tocar dependências. Guardar snapshots/hashes de fixture, tsconfig, manifests,
   lock, comandos e saídas sanitizadas; testar resolução do import e configurações
   efetivas. Não pressupor que a contagem ainda será 70 nem que um coletor exit0
   significa compilação exit0. Não usar `any`, casts ou exclusões para esconder erros.
6. **Conclusão honesta.** Relatório novo informa observações, diferenças da baseline,
   comandos, versões, exits, limitações e blocker residual. Pode concluir esta
   **investigação** com compile FAIL upstream e zero erros locais, registrando
   explicitamente **G3 BLOCKED**. Se compile passar, isso apenas remove o obstáculo
   observado: G3 integrado não recebe PASS sem seus demais requisitos. Sem alteração
   de API, biblioteca, suporte, peers, versão de produto ou matriz de compatibilidade.

## Checklist / Tasks

- [x] Reconfirmar registry e preparar sandbox/env isolados (AC 1–2).
- [x] Executar install normal + ci estritos, preservando lock/saídas (AC 3).
- [x] Compilar fixtures mínimas e guardar grafo/diagnósticos integrais (AC 4–5).
- [x] Conferir proveniência e ausência de erros locais/contornos proibidos (AC 5).
- [x] Escrever conclusão delimitada e atualizar evidências/File List (AC 6).
- [ ] Submeter a QA independente; não marcar Done pelo executor.

## Testing / Dev Notes

Testes desta unidade são probes de dependências, **não testes de produto**. Negativo:
import público inválido em cópia descartável deve ser detectado como erro local,
sem contaminar a fixture principal; config efetiva deve comprovar checagem de libs.
Reprodução principal mantém o exit real mesmo quando esperado não zero. Evidência
ausente não vira PASS. Se o install falhar, marcar os probes dependentes não
executados e escalar; não alegar zero erros locais sem compilação executada.

Executar também `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
da raiz no runtime-alvo como regressão do core, registrando resultados separados.
Não confundir esses gates verdes com o compile da stack. Não alterar manifests,
locks, source, exports, `.npmrc`, website ou evidências históricas. Hashes antes/depois
dos manifests/locks existentes documentam preservação sem depender de Git.
Serializar os gates que compilam/limpam `.test-dist` com 004/005; independência de
stories não autoriza corrida nesse output. Não há dependência integral U01 entre elas.

## Fora de escopo

Resolver upstream por patch; instalar opcionais DB/Prisma; executor, SQL, Nest DI
da biblioteca, HTTP, pack/consumer do produto, suporte/publicação, release, push,
PR ou escrita remota. Nenhuma nova capacidade X está autorizada.

## CodeRabbit Integration

Indisponível/não executado: diretório sem Git e
`coderabbit_integration.enabled` não declarado em `.aiox-core/core-config.yaml`.
Não reportar análise limpa nem instalar integração. Revisão independente de `@qa`
com apoio de `@architect`: configs estritas, resolução pública, proveniência e
distinção entre investigação encerrada e G3 bloqueado.

## Validação de preparação — SM

- [x] Objetivo, fontes, limites e dependências explícitos.
- [x] AC verificáveis, cenários negativos e saída com blocker definidos.
- [x] Ownership exclusivo de relatório/evidências novos; nenhum manifest compartilhado.
- [x] Ready somente para o diagnóstico; não simula aceite humano ou validação PO/QA.

## File List

Arquivos efetivamente criados/atualizados no repositório nesta story:
- `docs/stories/003-stack-revalidation.md`
- `docs/implementation/003-stack-revalidation.md`
- `docs/implementation/evidence/003-stack-registry.json`
- `docs/implementation/evidence/003-stack-fixtures.json` — 31 arquivos completos com bytes/SHA-256, provenance das oito cópias históricas, 15 artefatos upstream selecionados e índice dos comandos.
- `docs/implementation/evidence/003-stack-commands.jsonl`
- `docs/implementation/evidence/003-stack-diagnostics.json`
- `docs/implementation/evidence/003-stack-preservation.json`

Review independente existente, com histórico preliminar e conclusão final de QA:
- `docs/qa/003-stack-revalidation-review.md`

Artefatos QA finais efetivamente criados no fechamento independente:
- `docs/qa/gates/003-stack-revalidation.yml` — gate final limitado à investigação.
- `docs/qa/003-stack-revalidation-verification.md` — evidência de verificação QA final.

Inventário temporário próprio, fora da biblioteca, preservado integralmente em
`003-stack-fixtures.json` sob `files[]` (não são novos arquivos de produto):

Base: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/003-stack-20261104-JbyslT/`.

- Instrumentação: `probe.mjs`, `registry.mjs`, `resolve.mjs`, `audit.mjs`, `augment.mjs`.
- Fontes: `minimal.ts`, `minimal-driver.ts`, `consumer.ts`, `consumer-negative.ts`,
  `candidate.d.ts`, `candidate-consumer.ts`, `candidate-metadata-negative.ts`,
  `candidate-metadata-all-negative.ts`, `nest-only.ts`, `invalid-import.ts`.
- Configs: `tsconfig.json`, `tsconfig.minimal.json`, `tsconfig.driver.json`,
  `tsconfig.nest.json`, `tsconfig.native.json`, `tsconfig.candidate.json`,
  `tsconfig.native-negative.json`, `tsconfig.metadata-negative.json`,
  `tsconfig.candidate-negative.json`, `tsconfig.invalid-import.json`.
- Manifest/locks: `package.json`, `package-lock.json`,
  `package-lock.after-install.json`, `package-lock.after-ci.json`.
- Configs npm vazios distintos: `config/user.npmrc`, `config/global.npmrc`.

Os 15 artefatos instalados selecionados estão em `installedArtifacts[]`, com paths
e conteúdo completos: manifests de Drizzle, Nest common/core/testing/platform-express,
TS, pg e types/pg; declarações Drizzle driver, cache, index, column-builder,
gel date-duration, pg query e pg roles. As árvores temporárias `node_modules`,
`cache`, `home`, `tmp` não são arquivos versionáveis de implementação; a instalação
completa é reconstruível pelo lock e seu inventário consta em S08/S20.

## Dev Agent Record / QA Results

### Execução develop

- Executor: `@dev`, GPT-6.1 Sol; modo autônomo autorizado, sem novos agentes.
- Relatório: `docs/implementation/003-stack-revalidation.md`, com DoD delimitado.
- Node absoluto `v26.13.0`, `darwin/arm64`; npm `11.20.0`, TS estável `7.0.2`.
- Registry reconfirmado em 04/11/2026, 17:27:19–17:27:23 UTC: Nest `12.3.3`,
  Drizzle `0.45.4`, pg/types-pg `8.23.1`, Node types `26.6.6`, Express types
  `5.0.6`, reflect-metadata `0.2.2`, rxjs `7.8.2`. Manifest com 12 pins exatos;
  Kit desnecessário e não instalado. Nenhum downgrade, alias TS6 ou prerelease.
- S01–S19: `2026-11-04T17:27:19.114Z`–`17:27:55.111Z`; S20 autoverificação
  posterior tem UTC próprio. Todos os 20 comandos/argv/ambientes/exits/saídas e
  cada grafo `--listFiles` preservados integralmente no JSONL/evidências.
- Install normal e ci: **exit 0**, 125 pacotes cada, engines estritos e scripts
  habilitados (`ignore-scripts:false`). Nenhum manifest instalado tem lifecycle
  preinstall/install/postinstall; não se alegou execução de scripts inexistentes.
- Lock do sandbox idêntico entre install/ci, SHA-256
  `ca71ca8359bdd2bd2f43c8bb87f1f6d15eb3a3485329988f6135fce685ee2a00`.
- S11/S12/S14/S15: **exit 1**, 70 upstream / zero locais. Oracle confirmou o
  mesmo conjunto completo de diagnósticos da baseline S35-ts7-metadata histórica.
  **G3 BLOCKED / STACK-B1**, sem solução estável observada ou aprovação integrada.
- S13 Nest isolado: **exit 0** de compilação, sem bootstrap/HTTP nesta rodada.
- S16/S17/S18 negativos: **exit 1**, respectivamente 70+6, 70+1 e 70+9; import
  público inválido S19: **exit 1**, somente um erro local. Transformações das
  directives verificadas; zero `TS2578` não utilizado. S20 exit 0 comprova a
  reprodução/inputs, não converte os compiles integrais em PASS.
- Configs strict/NodeNext/skipLibCheck false efetivos, export maps públicos, HOME,
  cache e npm configs vazios distintos conferidos. Sem credenciais, `.env`, DB,
  Pool conectado, SQL, servidor HTTP, import de src/dist local, patch ou shims.
- Manifests/locks existentes e documentos históricos usados permaneceram com os
  mesmos hashes na janela do probe. Nenhum runtime/dependência/export do pacote
  foi alterado por este worker. Sem escrita remota, issue/PR, push ou publicação.
- Verificação documental/snapshots: cinco links existentes, fences balanceadas,
  hashes de 31 snapshots e dos streams de 20 comandos conferidos; somente
  `PASS_DOCUMENTARY_AND_SNAPSHOT_INTEGRITY_ONLY`, não QA.
- Git indisponível (exit 128), RTK herdado ausente; CodeRabbit não executado.

### Correção documental DOC-003-01 — executor

- Finding low lido no review preliminar; S01-runtime conferido antes da edição.
  `S01.env` é o ambiente fornecido ao subprocesso e coincide com a allowlist de
  `003-stack-fixtures.json.env`. `JSON.parse(S01.stdout).env` é o observado pelo
  runtime: todas as chaves fornecidas coincidem, mas há uma única chave adicional,
  `__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47`, ausente da allowlist fornecida.
- A diferença conferida não é credencial nem override DB/Node. Sua origem e
  eventual impacto no resultado não foram demonstrados; nenhuma origem,
  contaminação ou impacto é presumido.
- Resolução documental aplicada no §1 do relatório: distinguir explicitamente os
  dois ambientes, sem afirmar igualdade exata. Alterados somente relatório e
  esta story; os cinco arquivos de evidência/snapshots/comandos e o review QA
  permanecem preservados. Sem reinstalação, probes ou gates compartilhados.
- File List inclui o review preliminar existente e separa os dois artefatos QA
  finais como previstos, não criados. Status **InReview** preservado, sem PASS,
  Done ou alteração de QA Results; reavaliação da resolução cabe ao QA.

### Pendências para coordenador / QA

- Gates raiz `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
  **não executados por este worker**, conforme coordenação explícita para não
  limpar `dist`/`.test-dist` usados em paralelo. Coordenador executará serialmente.
- QA independente ainda pendente; nenhum QA PASS ou Done foi concedido.
- Compilação integral da stack permanece FAIL upstream. DB/RLS, consumidor real
  instalado, suporte e demais critérios G3/G4/G5 não fazem parte da prova obtida.

### QA final independente — 2026-11-04

- Revisor: Quinn / `@qa`, GPT-6.1 Sol, não executor desta investigação.
- AC 1–6 atendidos no recorte diagnóstico: registry reconferido independentemente,
  snapshots/hashes/20 comandos e diagnósticos integrais auditados; install/ci
  normais estritos documentados. DOC-003-01 resolvido documentalmente, com os cinco
  arquivos de evidência originais intactos.
- Fan-in do coordenador conferido em
  `docs/implementation/evidence/003-005-wave-fan-in.json`: quatro gates raiz
  sequenciais exit0 no Node26.13.0, 170 pass/zero fail/cancelled/skipped/todo,
  17 inputs atuais e 13 paths protegidos conferidos. Estes são resultados de
  regressão raiz, não testes da stack. QA não repetiu esses gates nem executou
  install/ci/Docker; o registro histórico de pendência do executor acima é superado
  por esta evidência posterior.
- Gate da **investigação**, não compatibilidade: S11/S12/S14/S15 continuam exit1,
  70 diagnósticos upstream/zero locais. **G3/STACK-B1 BLOCKED**; G4/G5, suporte,
  DB/RLS, consumidor instalado e story 004 não estão aprovados por este parecer.
- Parecer e evidência final: `docs/qa/003-stack-revalidation-review.md` e
  `docs/qa/003-stack-revalidation-verification.md`. CodeRabbit não executado,
  conforme limitação prevista, sem resultado limpo simulado.
- Status aplicado por QA: InReview → Done. Digest dos bytes finais desta story
  consta em `reviewed_revision` no gate, sem autorreferência no próprio documento.

Gate: PASS → docs/qa/gates/003-stack-revalidation.yml

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Preparação documental do diagnóstico U01 delimitado pela solicitação direta. | @sm |
| 2026-11-04 | 1.0.1 | Metadata do planner e paths de evidência exclusivos explicitados. | @sm |
| 2026-11-04 | 1.0.2 | ADR 0003 conferido; fixture candidata/negativos e serialização de outputs explícitos. | @sm |
| 2026-11-04 | 1.0.3 | Development started (autonomous mode) — Status: Ready → InProgress; somente sandbox/evidências U01. | @dev |
| 2026-11-04 | 1.0.4 | Development complete — Status: InProgress → InReview; install/ci normais e reprodução dos 70 upstream documentados, G3 BLOCKED; gates raiz/QA com coordenador. | @dev |
| 2026-11-04 | 1.0.5 | DOC-003-01: distinção factual entre ambiente fornecido/observado; evidências preservadas e File List QA atualizada, mantendo InReview. | @dev |
| 2026-11-04 | 1.0.6 | QA Gate PASS — Status: InReview → Done; investigação concluída com blocker upstream preservado, fan-in conferido e G3/G4/G5 não aprovados. | @qa |
