---
story_id: "014"
depends_on: ["012", "013"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["same-tarball-consumer-e2e", "package-content-types-exports", "local-supply-chain-triage"]
preparation_readiness: "GO_AUTHORING_ONLY_ON_DEDICATED_DISPATCH"
delivery_readiness: "GO_CONDITIONAL_LOCAL_INTEGRATION"
---

# 014 — Tarball, consumidor real e candidato local documentado

## Status

Done

**Fechamento independente: candidato local experimental com notas**, não release
nem017 integral Done. [Parecer documental](../qa/014-local-candidate-closure.md)
reutiliza a QA-D c44870e1 sem novos gates ou aprovação de produto ampliada.

**Estado vigente — 06/11/2026:** candidato local experimental validado pela
[QA-D final](../qa/014-cli-final-validation.md), JSON SHA256
`c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788`.
988/988 units,69/69 focal,lint/build0; consumer45+exemplo43=88/88 instalados PASS,
mesmo tgz08d00b5a, workers CLOSED/native0, CLI cancelado após readiness/native5.
Quatro TS2420 admitidos/native1 e emissão native2: **não é TSC/G5 strict PASS**.
Cleanup owned completo,10 containers e10 networks ausentes,89 evidências retidas.

AC2/6 foram pontualmente substituídos pelo ADR0010: mysql2 dev3.24.6 autorizado,
admissão somente de quatro TS2420, sem relaxar flags/negativos. Ressalvas de AC4/5
(snippets inline não compilados separadamente/licença/textos de release) não bloqueiam
este recorte local pela direção humana registrada; não foram convertidas em PASS.
Guia e rastreio das execuções: [candidato](../implementation/014-local-package-candidate.md).
Somente documentos reconciliados após a QA; sem repetir gates/build/pack/DB/audit.
Fechamento administrativo aprovado independentemente, não autoaprovação do autor.

### Histórico preservado de preparação e remediações

Os estados abaixo são snapshots datados; não sobrepõem o estado vigente acima.

**Continuidade após QA PATH:** parecer `9148f97b…f7652` reconciliado:39/39 focais,
569/569 completos,lint0/build0; exact7/native1 não TSC PASS. G5 ainda NOT_RUN.
Manifesto local isolado sem mudança de bytes, permissões, ACLs, xattrs ou mtime:
inode108840662/nlink4 →110015068/nlink1. Aliases desconhecidos e worktree ativa
`rls-context` intocados. Witness `../qa/evidence/014-manifest-inode-isolation.json`;
temporários próprios removidos/verificados na mesma execução. Guard intacto.
QA independente retoma somente receipts009 e consumidor npm real, sem repetir
gates imutáveis se os verificadores originais admitirem. Não é aprovação G5.

**Resultado pós-metadata:** QA `3a322ab6…2f10e4` validou metadata e os dois receipts
52/88 sem repetir gates. Consumidor chegou ao entry: F014-ENTRY-01 HIGH, rejeição
dos configs npm próprios vazios aceitos pelo wrapper. Pack/G5 NOT_RUN. Dev único
remedia apenas essa fronteira e contraprovas. Os recursos retidos foram recuperados
independentemente por ownership (`2d23e598…d2643f`):8 paths exatos ausentes, lease
removida por último, resíduos desse conjunto0. Nenhum sweep ou leitura de Dev WIP.

**Delta ENV FINAL:** `014-entry-env-fix.json` SHA1386aa87…6cf73, wrapperdc36f4c8,
entry43dbfa02/unit2d5fb276 conferidos. Guard real valida seletores vazios canônicos
sob TMP e fence de secrets; E01/E02 autorados NOT_RUN. QA independente recebe só
delta, uma rodada gates por código novo e continuação npm/pack/G5 se admitido.

**ENV aceito, primeiro pack observado:** QA `1a52b3ec…9ea2c13` confirmou41/41,
571/571,lint0/build0 e entry real. Npm pack0 gerou tgz8298a168…89811 rejeitado por
44 `.map` do build. PACK01 HIGH; instalação/G5 NOT_RUN, cleanup temporário0 e
artefato retido como evidência não admitida. Coordenador alterou somente
`tsconfig.build.json`: sourceMap/declarationMap false, declaration:true intacto.
Configf68edc69→6f479a0a; scripts009/inspector/authority/base/pins intocados.
Docs TSConfig sourceMap/declarationMap consultados via MCP; TS7.0.2 instalado.
QA independente comprovará saída sem maps e novo pacote real, sem relaxar guard.

**Fixture009 ajustada após finding:** QA5e8f3196…819aaca:570/571, MAPS02 no teste
que exige4outputs e copia buildconfig. Falha própria da análise de impacto inicial
do coordenador, não motivo para neutralizar oracle. Setup local agora habilita
sourceMap/declarationMap na fixture desse caso antes do build obsolete; três linhas,
checked-toolingc96e5f3b→3b41f22a, asserts de criação/remoção/sentinel/lease intactos.
Produto continua semmaps. QA independente faz focal original e gates completos,
build/consumer/G5 se admitido; nenhum gate autoral ou waiver novo.

**Maps resolvidos; bin em QA:** QA594b8dbc…1d28c confirmou oracle1/1,571/571,
build44 (22JS+22d.ts), tgz45files semmaps/danglingrefs. PACK02HIGH: binTAR0644 versus
0755 declarado. Dev74a6adc2…25c50 implementou modo0755 real no staging BUILD porFD
bound e capturaauthority que exige modo observado;2gruposcontraprovas NOT_RUN.
Ownership serial scripts009 restrito a esse finalizer/fixture; classifier/strict/
receiptcontracts/inspector intactos. Gates autorais0. QA independente recebe somente
delta e seguebuild/pack/G5zero se admitido; artefatos rejeitados não são candidatos.

**Tarball admitido e primeiro G5 instalado:** QAa2c94c79…a9da9 validou2/2 focais,
571/571, build44/bin0755 e tgz124a6b53…e9205 admitido. Core-only types/build/smoke0;
Nest/CLI G5native1 com7Drizzle conhecidos+3TS7016 por@types/express ausente. Sem
waiverG5, Nestemit/runtime/PG/exemplo NOT_RUN. Cleanup temporário0; tgz e29evidências
retidos. Coordenador adicionou somente devDependency @types/express5.0.6 às duas
fixturesNest/exemplo (docsNestcontrollersMCP eversão5.0.6local conferidas).
QA independente separa gap remediável de fixture dos7upstream no mesmoartifact,
reutilizando receiptsoriginais se admitidos; não ampliawaiver nem declaraG5PASS.

**Último estado conferido:** QA7c14e6c0…f2f157b aceitou os2devDependencies e
reutilizou receipts52/44/tgz124a6b53 sem repetir gates/repack. Guard de proveniência
do runner ainda exige manifests do archivefe84 imutável: NestINSTALL/TYPES NOT_RUN.
Portanto a remoção dos3TS7016 não foi comprovada; últimoG5 executado conserva10erros.
F014-EXPRESS-01 requer reconciliação técnica de linhagem preservando oarchive antigo
e guardfailclosed, sem autoridade fabricada. Core-only0 e cleanup próprio0 confirmados.
Não altera G5semwaiver nem torna os7Drizzle aceitos no consumidor. Pendentes ainda
23negativos, Nest/HTTP/PG/CLI instalados, exemplo/snippets, supplychain eQA-D.

**Reconciliação técnica de proveniência autorizada no escopo014:** emenda nova
limitada aos2manifests que adicionam @types/express5.0.6, parentfe84 e hashesbefore/
after/bytes; archive antigo imutável e9templates restantes intactos. Dev único muda
somente guardreal do suporte e contraprovas. Exigir emenda hash-pinned e igualdade
dosbytes atuais; ausência/mutação/ampliação bloqueiam, sem aprenderhash do checkout.
QA independente posterior usa pipelineoriginalfresh se código mudou e mesmo tgz
124a6b53 admitido; G5zero segue obrigatório, nenhumwaiver oupinnovo implícito.

**Emenda FINAL e critério proporcional:** Dev8eceba6e…89159, emenda2f1ce50b…7fdb1,
support9fad6e05/unitf94a0f01 conferidos; parentfe84 e9candidatos intactos.3contraprovas
autoradas NOT_RUN. QA independente valida delta econtinua mesmoartifact124a6b53.
Autorização posterior do usuário dispensa bloqueios meramente administrativos/
documentais sem efeito em lógica, erros ou confiabilidade da evidência; registrar
ressalva e prosseguir. Não é aceite presumido de errosG5, isolamento oucleanup incerto.

**Emenda aceita:** QAd56928e7…4aa99:44/44 focais,574/574 completos,lint0/build44
bin0755,45membros publicados idênticos ao tgz124a6. --artifact rejeitou corretamente
sidecar histórico de receipt/inputs diferentes. Falha própria de planejamento ao
pressupor prova histórica reutilizável; não é nova falha de lógica. Sem mudar código,
usar fluxo packoriginal com receiptsatuais e comparar digest124a6, preservando
provas antigas. Nenhum rerun de gates imutáveis ou bypass; G5realzero obrigatório.

**Bloqueio humano atual — QA1a138578…525513:** packoriginal/proofatual admitidos,
MESMOSHA124a6b53…8e9205, receipts52/44 e574/lint/build reutilizados semgates extras.
Core-onlyinstall/ci/types/build/smoke0. Nestinstall/ci0;TYPESnative1 exatamente
4TS2420+3TS2307DrizzleRC.5,0novos/inesperados.10→7 comprovado:3TS7016resolvidos.
G5semwaiver não passou. SemNestemit/runtime/CLI/PG/exemplo/23negativos instalados.
Cleanup temporário próprio0/leaseausente,29evidências+TARretidos. Nenhumagenteativo;
avanço requer decisão humana explícita sobre pin/contratoG5, não mero cosmético.
README/compat atualizados por esses hashes, sem novo gate documental.

**Decisão humana posterior — opção2:** usuário aceitou explicitamente somente as
sete tuplas Drizzle para avanço experimental, sem TSC/G5 PASS. ADR0009 registra
multiconjunto exato,23negativos, emissão isolada/condicionada e outcomeexperimental
distinto, preservando strict/base/G4/runtime/cleanup/pinRC.5. Supersede apenas a
exigência de zeroG5 dos AC2/6 para essa admissão experimental, não seus demais
requisitos nem snapshots históricos. Implementação eQA pendentes;014 InProgress.

**Direção humana posterior e instalação concluída:** ADR0010 autoriza mysql2 e
admissão dos4TS2420undefined, substituindo7como conjuntoativo apósdriverinstalado.
`mysql2@3.24.6` instalado normalengine-strict,exit0;rootlock/workspacemanifestpinados,
evidência6125d305…d7ee2.0gate/DBautoral,grupoeTMPprópriosausentes. Evolução015–017
mesclada/M4existente preservada (972suite emsnapshot, nãoadmissãodestemodificação).
Dev único agora adapta4emG3/G5,23negativos+11contextuais,fixtures/proveniênciapara
driver eadmissão/emissãoexperimental semrelaxarEOPTglobal. Bloqueiosapenasporimpacto
realemRLS/instalação/funcionamentoouconfiabilidadedelib;cosméticos sãoressalvas.

**Autoria ADR0010 FINAL recebida:** reportb62f1874…d4382;11hashs de fontes atuais,
read-onlypins e emendab30e644d…f7400 conferidos. M4/015–017 preservados,23+11negativos
mantidos.0gates/runtime autorais/0resíduos. QA independente em contexto enxuto recebe
somente o delta integrado e avança uma rodada freshgates→pack→consumer/exemplo
mesmoartifact se admitido, semnovoaceitepara4undefined oubarreiras cosméticas.

**Primeira preparação real após driver:** QA4d4b1300…dd000 confirmouTS2307=0 e
4TS2420autorizados,mais1TS2322localno constructorfixture(scopewidening). Não é
falhaRLS/instalação;principalcorrigiuapenasanotaçãocontextualOmit, unit271c60da→
e69a60f7,0gatesautorais. QAindependente retoma o caminho;nenhum novoaceite humano.

**Admissão4 validada:** QAda6bf3fa…3e6407 prepare0/checker1/emitter2 com4exatas,
TS2307/locais0;focal56/57. F05histórico gerava4masassertexige7;principalajustou
somenteg3DiagnosticData(true), unit93325e51, preservandoasserts econtrolesfalse-ready.
Manutençãodefixture,nãodefeitoRLS/instalação;0autorgates, QAseguefluxoprevisto.

**976pass e primeiro instalado após driver:** QAf3b0cdd0…8607 validou57/57 focal,
976/976full/build58/tgz08d00b5a/core-only0. Nest rejeitou23locais+4upstream, mas
doisoraclecodesestavamantigos:92TS2551/104TS2741. Devc1d75eba…c8b1 alinhou índices
8/13 nas3arrays e preservouprimário/cleanupnofinally,sem suprimir warning.1regressão
NOT_RUN;0autorgates, M4/pins/23+11/flagsintactos. QAprosseguiráfluxointegrado.

**Ready → InProgress pelo coordenador:** status Ready conferido em disco após a
transição anterior. Despachada apenas a materialização11 dos templates já revisados,
com owner único e fontes/paths disjuntos do desenho dos runners. Não é pack ou G5.

### Prontidão vigente — 05/11/2026

**Draft → Ready pelo coordenador:** dependências012 e013 conferidas Done. QA-C012
JSON `907c78a0…ecc2ccf`, QA013 `7de9627f…1ccbd7c`, QA-B011 `69888c85…fd72a4`.
AC1–7, File List, nomes/metadados privados e limites de G3/G5 são claros e mantidos;
nenhuma decisão humana bloqueia a autoria/integração local. Fechamento014 continua
dependendo de provas reais próprias do mesmo digest; nenhum waiver novo ou PASS G5.

**GO de materialização dos11 templates FINAL**, somente após despacho do owner:
`014-pg-owned-consumer-templates.json`, SHA
`fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`, manifest
`11fa2ca725d7123fb7bc2726d9be598edcdc7c71ea3c93dc65f1c565f2b1d47b`,
review estático `55b75c78…91de8e6`. Reconferir11 ausências/symlinks/ancestrais e
aplicar bytes exatos, sem instalar/compilar/executar placeholders tgz. Dois records
novos `014-consumer-template-apply.md/json` (JSON em evidence/). Manifests raiz,
scripts/testes014, bin/exports/files e execução pack/runtime aguardam o desenho
de lifecycle em elaboração e despacho exclusivo, não um novo aceite humano.
Essa autoria disjunta pode correr em paralelo ao Architect, que usa records FINAL.
Não alterar as queries/API/pins/negativos23 ou fontes012/011/013; sem consumidor NestJS externo write.

**Desenho dos cinco targets recebido:**
[`014-local-candidate-execution-design.md`](../implementation/014-local-candidate-execution-design.md),
JSON `4297f243d7a377f7b2f0cf79a44dac8ea940d2072aeb573cd61f56891735161d`.
Suas observações Draft/HTTP pendente são snapshots históricos, não o estado atual
014 InProgress/012 Done. O desenho define Dev3/Test2, mesmo tgz, IPC privado e
retenção UNCERTAIN, sem nova feature ou ADR. Antes de escrever runners/testes,
QA independente confere somente a executabilidade desses contratos e fronteiras
novas; não repete templates/DI/HTTP/SQL/inventários. Records exclusivos
`docs/qa/014-execution-design-review.md/json` (JSON em evidence/).
Não autoriza compilar/executar ou modificar os fontes para produzir a revisão.

**Review do desenho recebido:** QA `014-execution-design-review.md/json`, JSON
`c5a2dbf4…8833386`, consolidou F014-DESIGN-01/02 HIGH e F014-DESIGN-03 MEDIUM:
autoridade do inventário TAR/build, handoff de ownership do run-dir e seam dos
guards reais para testes offline. São lacunas do contrato novo, não falhas de
isolamento já implementado. Nenhum aceite humano requerido; Architect recebe só
esses três deltas. Records novos `014-execution-contract-fixes.md/json` (JSON em
evidence/), mantendo desenho/QA antigos e os11 templates intactos. Implementação
dos cinco targets aguarda revisão independente do delta, sem repetir os blocos
imutáveis nem executar gates/pack/runtime para responder a esses findings.

**Delta de contratos recebido:** `014-execution-contract-fixes.md/json`, SHA JSON
`6c27ad025853613ca086c207088445aefe625aee356d976f46fa988b094e44b9`, define
PackAuthority completo produzido sob lease, LaunchProof ligado à criação real e
guard por instância compartilhado por runtime/testes. Três findings ainda
AUTHORED_PENDING_QA. Design efetivo reconstruível `997d7263…45d46e1` com10 overrides
e1 campo novo;11 blocos anteriores preservados. QA original recebe só esses deltas
em dois records novos `014-execution-contract-fixes-review.md/json`, sem código ou
gates. Um patch administrativo recusado por grafia de contexto foi falha própria
do coordenador, corrigida após leitura dirigida; nenhuma execução de produto.

### GO de implementação Dev3 / Test2 — 05/11/2026

QA independente `014-execution-contract-fixes-review.md/json`, SHA JSON
`e388a449c34ffbf7a189c19c096c3fb1c6ecac5c23dda0103f7fcb2e3b19043f`, aceitou
o desenho efetivo `997d7263…45d46e1`: F014-DESIGN-01/02/03 resolvidos somente em
desenho, nenhum finding novo. Coordenador conferiu ACs/ownership e libera autoria
dos cinco targets reais, não build/pack/runtime nem aceite G5. Os11 templates
aplicados são read-only; não reautorá-los ou executar placeholder.

- **Dev/integrador único:** `scripts/run-consumer.mjs`, `scripts/run-example.mjs`
  e `tests/support/installed-consumer.ts`, sob `packages/tenancy/`, mais alterações
  mínimas de scripts/bin/exports em `package.json`, `package-lock.json` e
  `packages/tenancy/package.json`. Sem novas dependências/install; lock só metadata
  workspace correspondente, preservando todas versões/resolved/SRI. Anunciar `./cli`
  já implementado e bin privado provisório **`tenancy-internal`**, derivado do nome
  atual `@rls-drizzle/tenancy-internal`, target `./dist/cli/main.js`; não define nome
  de release. Apoio009 serial autorizado **somente** para copiar `src/cli` real na
  fixture `scripts/checked-tooling.test.mjs`, ao lado de drizzle/nest. Nenhum outro
  corpo/oracle/flag/verifier009 muda; root/core não recebem imports CLI/Nest.
- **Test independente:** `tests/package-content.test.ts` e
  `tests/installed-consumer.integration.ts` no mesmo pacote; consome interfaces
  privadas congeladas do desenho efetivo, sem consultar Dev WIP ou criar stub de
  runtime. Offline testa guards reais e autoridade independente; E2E fica entry
  explícito fora de descoberta unitária, usando pacote/Pool/Nest reais quando admitido.

Cada owner reconfere ausência incluindo symlinks/ancestrais e os baselines antes de
escrever. Divergência bloqueia só o path afetado, sem overwrite. Cada um entrega
dois records novos com UTF-8/diffs/hashes/contrato/limites e cleanup. **Zero gates
de autoria**, incluindo feedback noEmit/imports JS; QA independente executa uma
rodada após ambos FINAL e freeze completo. Pipeline009 original, APIs004/010, fontes
011/012/013 e23 negativos permanecem intactos. G3 exatas7/native1 não tsc PASS;
G5 tipos instalados exige zero, sem bypass/replay. Falha consumer impede emissão e
runtime dessa lane; resultado BLOCKED/experimental, nunca candidato aprovado.

**Finding superveniente de contrato B014-TEST-CONTRACT-01:** autor Test2 parou
antes do código, record `014-installed-tests.md/json`, SHA JSON
`b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f`.
O relatório fechado não expõe os fatos PIDs/barreira/resultados por caso necessários
aos asserts independentes; `gates/diagnostics/caseIds/lane id` também precisam de
shape compartilhado explícito. Não é falha de produto nem pedido de waiver. Os
dois fontes Test2 permanecem ausentes. Architect recebe **só** a projeção de
evidências e sua vinculação ao IPC/entry, em dois records novos
`014-installed-report-contract.md/json` (JSON em evidence/); QA independente do
delta antes do re-despacho Test2. Dev3 pode continuar partes não afetadas, mas não
inventar campos de relatório/IPC ou usar autoatestação de status como prova.

**Projeção compartilhada entregue para QA:**
`014-installed-report-contract.md/json`, SHA JSON
`ba81ce5264604036474e2ad592ba22bdf9456166e772060e6e7cfa6a98b88a97`, efeito
canônico `2470b3754ec9b4452e64eeaafbd63e4e6bff3cf370de8cbf202ca03c4574e832`.
Define tipos fechados de cases/gates/observações, facts PID A→B→A/barreira/HTTP/CLI/
oracle e PROBES_DONE, preservando privacidade e NOT_RUN/BLOCKED sem fatos falsos.
B014 permanece AUTHORED_PENDING_QA. Revisor recebe somente esse delta e critérios
de retomada nos dois records novos `014-installed-report-contract-review.md/json`;
depois ambos autores retomam dos FINALs parciais, sem recomeçar nem executar gates
no código ainda incompleto. DESIGN01/02/03 continuam fechados somente no desenho.

**B014 resolvido no contrato — retomada Dev/Test:** QA independente
`014-installed-report-contract-review.md/json`, SHA JSON
`61369785fd67179b1dd5d6d3c6b4e39ccf25b722b742cedce48235c070534d34`, aceitou
efeito2470b375 e encerrou B014-TEST-CONTRACT-01 como RESOLVED_CONTRACT_SCOPED,
sem finding novo. GO de retomada dos mesmos owners/mesma allowlist já despachada:
Dev completa worker/orquestração/report/IPC sobre o parcial43b1ca4c; Test escreve
os dois fontes ausentes, consumindo tipos finais partilhados, sem Dev WIP/stubs.
Dois pares novos de records `014-runners-completion.md/json` e
`014-installed-tests-completion.md/json` (JSON em evidence/), conservando os reports
parciais anteriores. Não refazer TAR/ownership/guards sem necessidade do delta;
ambos entregam freeze completo antes de uma revisão/gates QA. Zero gates de autoria.
Caso incompleto novo não permite runtime de wrappers ou uso de receipt stale.

**Test2 FINAL recebido:** `014-installed-tests-completion.md/json`, SHA JSON
`c68225de05190e8ada82555254109e1683c800e2d33b19dca3eb944da4bec530`.
Dois fontes gravados: package-content.test.ts `02aa05e5…59eed2` (29 grupos
autorados) e installed-consumer.integration.ts `eefa7899…77c8d` (asserts dos41 IDs).
Compiler/runtime/G5 NOT_RUN; não são29/41 PASS. Owner Dev continua no suporte.
QA independente pode revisar **só os dois Test2 congelados** e contrato2470b375
em paralelo, sem ler Dev WIP/importar JS/compilar. Essa revisão será reutilizada
por hash no fan-in; não substitui admissão/gates completos quando ambos FINALs
estiverem prontos. Records novos `014-installed-tests-static-review.md/json`.

**Review estático Test2 recebido:** QA
`014-installed-tests-static-review.md/json`, SHA JSON
`f81e3a37c0e904a70080fd5f40eb7db059f6a235b3840c70e35606a4ae2a5278`, encontrou
F014-T2-01/03 HIGH e F014-T2-02/04/05 MEDIUM. Oracles precisam conferir identidade
exata das sete tuplas G3, digest FINAL dos negativos, coerência entre filhos e
comandos, receipt do candidato versus autoridade e isolamento causal dos negativos
INIT/TAR. São findings dos testes, não execução G5 ou defeito comprovado do suporte.
Owner Test2 corrige **só seus dois fontes** e adiciona controles positivos/mutações
isoladas, em dois records novos `014-installed-test-fixes.md/json`. QA posterior
revisa apenas os deltas; demais blocos por hash são reutilizados. Dev3 continua no
próprio suporte; nenhum contrato/API, verifier009 ou waiver é reaberto/ampliado.

**Fan-in de fontes completo — 05/11/2026:** Test2 entregou
`014-installed-test-fixes.md/json`, JSON
`23f8c1e0de36ab08cf840f80cfa4789a5b2b6ca6e73b8af8b93587de0a6a5b50`.
OWN2 conferido: unit `b39619c7…668f16`, entry `dd0d9d50…fc6274d`;34 grupos
autorados, zero executados. Com Dev3 FINAL01570e70, não há autor em edição.
Cinco findings continuam AUTHORED_PENDING_QA. QA independente revisa somente os
deltas Test2 e executa a primeira rodada lint/typecheck/test014 pelo pipeline009
original, em paralelo à revisão estática Dev3. Não há consumidor/DB/E2E014 nessa
rodada. Reports `014-test-delta-integrated-gates.md/json` (JSON em evidence/).
Build/pack/tipos instalados serão priorizados se os checks forem admitidos; G3
exact7/native1 não é tsc PASS, G5 continua sem waiver.

**Primeira rodada014 bloqueada:** QA
`014-test-delta-integrated-gates.md/json`, SHA JSON
`8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed`, executou
lint/typecheck/test uma vez: lint1/quatro warnings; tipos1/sete upstream exatos +
dois erros locais; test1 no pretest, runtime NOT_RUN. Freeze `7a85d179…81d429`
intacto; receipt test revogado, sem emissão/build/pack/G5. T2-01/02/04/05 resolvidos
estaticamente; T2-03 continua pendente por TS2345. Novos GATE-01/02 HIGH (unions
Test2/Dev3) e GATE-03/04 MEDIUM (regex controles/throws em finally). Test2 corrige
somente seu entry; fixes Dev3 aguardam o lote da revisão estática em curso, sem
alterar o freeze sob revisão. Nova rodada só após remediações e fan-in FINAL.

**Fixes Test2 dos gates recebidos:** `014-test-gate-fixes.md/json`, JSON
`9c80811d3be7e5f2c4da90ac293ceb5cddd42871598ff5308b6edadd274ac8bf`, entry
`bb72055288d720c95b4413352c5916b0a3ee2acf3b33421b72a7b383b4e8d8fc` conferido.
Branches BinFacts/CliFacts separadas e checks char-code preservam a rejeição C0;
AUTHORED_PENDING_QA, sem fechar os findings. Unit/fixes anteriores intactos,
zero gates/runtime/recursos. Próxima QA será conjunta após remediação Dev3, não
uma rodada isolada para esse entry.

**Fixes Dev3 nativos em paralelo por versão:** GATE-02, parcelaDev GATE-03 e
GATE-04 já têm prova nativa suficiente para remediação. O QA estático passa a ler
somente os `sourceUtf8` imutáveis01570e70/hash9f9e47d8, conferidos em RAM; ownerDev
altera apenas `tests/support/installed-consumer.ts` e entrega novos
`014-runners-gate-fixes.md/json`. Não compartilhar WIP nem aprovar o fonte novo
por review da versão antiga. A orientação tardia desse vínculo por versão é
retrabalho de prompt do coordenador, registrado sem rerun. Próxima QA verifica
deltas atuais e gates uma vez após fan-in, preservando contratos e waivers.

**QA Dev3 FINAL recebido:** `014-runners-static-review.md/json`, JSON
`407190ce74c40b0e49719437ebd99e177ea902d0b0036d557c5e700a3eb41d63`, cobre
apenas01570e70/9f9e47d8 e consolida10 grupos (4 HIGH/6 MEDIUM). RUN01–08 tratam
facts SQL, erro primário no drain, descendentes npm antes cleanup, projeção CLI,
closure root/opcionais, bootstrap pós-criação, bijeção npm/TAR e retenção durável
de lock/grafo/audit. GATE02/03 reutilizados; GATE04 unidoRUN02 sem duplicação.
Mesmo ownerDev incorpora o lote à remediação já iniciada, somente suporte+wrapper;
Test2 adiciona contraprovas RUN05/07 somente no unit. Sem novo contrato/gates até
fan-in; fixes já autorados não são refeitos. Não aprova WIP/runtime/G5.

**Documentação externa para os fixes — grounded-docs:** a regra nova em AGENTS foi
incorporada. Consultados MCP Drizzle1.0 (`sql`/execute), PostgreSQL18
(`current_setting`/`set_config`), Node26 (`child_process`) e npmCLI11 (`pack`).
Pins locais permanecem DrizzleRC.5/pg8.23.1/TS7.0.2, Node26.13.0/npm11.20.0 e
fixturePG18.6. Os índices não têm entradas exatas RC.5/18.6; documentação major
relevante está disponível e a API RC.5 é conciliada às declarations públicas
instaladas, sem tratar documentação genérica como suporte provado. Consultas são
reutilizadas nos fixes; lógica interna/narrowing/regex permanece na exceção expressa.

**Contraprovas TAR entregues:** `014-archive-counterproofs.md/json`, JSON
`9636ef29b6915265a5d210a005dc4b815bbf58a5cf42daa0656a811557a172ba`, unit
`e45cf7a49339a0139b7438d58e5bb1c264e77da8570220558e2a0073ae6a72d3` conferido.
Prefixo34 grupos intacto, três novos positivos/mutantes RUN05/07;37 autorados e0
executados. Entrybb720552 preservado, zero gates/recursos. QA8438 revisa agora
somente esses deltas Test2 estáveis em `014-current-test-deltas-review.md`, sem
Dev WIP ou execução; resultado será reutilizado por hash no fan-in final.

**Deltas Test2 aceitos estaticamente:** QA
`014-current-test-deltas-review.md`, SHA
`3304eaf5b4e111bc2a237323a6a4d58d0f03cadf36677e0390e2b5014a1bb4b9`, não trouxe
finding novo. Entrybb720552 e unite45cf7a4/37 grupos permaneceram estáveis.
Narrowing/regex Test2 e três contraprovas são adequados por inspeção; compiler,
lint e execução continuam pendentes. Não fecha parcelas Dev3 ou aprova G5. Reusar
o parecer por hash na QA conjunta após FINAL Dev3, sem nova revisão dos mesmos
blocos nem rodada de gates isolada. Cleanup0, um MD somente.

**Fan-in dos fixes completo e execução enxuta autorizada — 05/11/2026:**
Dev entregou `014-runners-gate-fixes.md/json`, JSON
`83aef181721c32578d098128a7711794ea0dc9717cd612f0ecd3fcad6eab5507`; suporte
`0d9da752…10fd44` e wrapper `1bd39be8…bb3b6` conferidos. Test2bb720552/e45cf7a4
estáveis; nenhum autor ativo. Os10 grupos/11 IDs continuam AUTHOR_PENDING_QA.
Pedido do usuário de otimizar tempo aplicado sem novo framework/refactor/config:
um único QA revê somente deltas Dev e roda lint/typecheck/test uma vez; se admitido,
avança diretamente a build009 fresco, pack e G5; E2E/exemplo só com tipos instalados
zero, mesmo tgz. Reusa Test23304/rootSupply67eee e interrompe no primeiro bloqueio
concreto sem waiver novo. Um par de reports `014-candidate-final-validation.md/json`
(JSON em evidence/) registra a rodada/raw/cleanup, sem despachos a cada fase.

**Resultado e correção mínima:** QA `014-candidate-final-validation.md/json`,
JSON `ea0da337…7a5d4555`: lint0, exact7/native1 (não TSC PASS),551/567;16 falhas
comuns em `origin.source` do builder Test2. Dev10 grupos aceitos estaticamente,
GATE01–04 resolvidos nativamente; sem build/pack/G5. Principal corrigiu apenas
linha86 da fixture: buildsource relativo a `package/dist/`, demaisorigins relativos
a `package/`. Unit agora `541d6486…bfed22`; inversão recompõe e45cf7a4/diff5dd2c779.
Nenhum guard/decoder/contrato foi alterado. Sem autor adicional ou reportsautorais.
QA independente em contexto enxuto valida primeiro37 focais sobadmissão009; só
depois567completo/gates e build/pack/G5 seapto, em uma execução encadeada. Report
`014-builder-fix-validation.md/json`, rawreferenciado porhash sem duplicação.

**Avanço executado:** QA `014-builder-fix-validation.md/json`, JSON
`612d982353e656d52d8177bfd8699dd89642ddb7986315e9c862abc0a441f7f0`, confirmou
37/37 e567/567,lint0,exact7/native1(nãoTSPASS),build0/88outputs e receiptfresco.
FINAL01resolvido. `npm run test:consumer` bloqueou prépack porPATHfirstNode versus
`.bin` anteposto pornpm11: BUILDER01HIGH. Nãohá `.tgz`,G5aindanãoexecutado(não
diagnósticoG5/pin),zeroPG. DevcorrigeapenasENVwrapper/contraprovasunit, semremover
pin/verificação de segredos oupropagarPATHarbitrário. ConsultaMCPnpm11 `npm-run`
confirma o comportamento; fonteURLinicial`npm-run-script` vazia nãoé findingproduto.
Reports curtos `014-path-bootstrap-fix.md/json`; próximaQA sódelta+execuçãorealnpm.

**PATHfix recebido:** `docs/implementation/014-path-bootstrap-fix.json` (pathreal
sem evidence/), SHA `7e7f7a51…66ec51`; wrapperf6bd0768 eunit98e3b4ec conferidos.
NODEhint/execpinverificados e PATHreconstruído comNodeprimeiro+systemdirs, sem
herdarprefixosarbitrários;duascontraprovasnovasNOTRUN. AUTHOR_PENDING_QA. O mesmoQA
enxuto612d recebe sódelta e seguefocal/gatesfresh/build/consumer originalnpmatéG5
ouprimeirobloqueio; não reabre10grupos aceitos. Reports `014-path-bootstrap-validation.md/json`.

**Preparação supply chain delimitada — 05/11/2026:** sob despacho próprio, GO
somente para inventário read-only do **delta104** recém-instalado na012, AC5.
Lock atual `bfe591e1…66774cf`, freeze012 `6965b407…5471ed`. Não repetir inventário
antigo/triagem profunda Drizzle/TypeScript/oxlint nem transferir seus limites para
licenças novas. Não é Ready/apply/pack, instalação, audit, runtime ou aceite jurídico;
dependências012/013 e gates de entrega permanecem. Dois records novos exclusivos:
`docs/implementation/014-nest-dependency-delta.md` e
`docs/implementation/evidence/014-nest-dependency-delta.json`. Nenhuma escrita de
source/manifests/lock/configs ou nos records antigos; node_modules somente leitura.
Este trabalho pode correr em paralelo ao QA012 sem disputar outputs/lease.

**Desenho de execução instalado — preparação paralela:** sob despacho dedicado,
Architect pode especificar nos dois records novos
`docs/implementation/014-local-candidate-execution-design.md/json` (JSON em
`evidence/`) os runners/scripts/testes de AC1–7 já previstos na File List. Os11
templates e inventários existentes são reutilizados, não reautorados. Falta desenho
concreto do lifecycle pack/consumer/exemplo, fronteira de subprocesso com endpoint
privado, leitura do receipt, mesmo digest e cleanup; preparar isso não é nova feature
nem autorização de código/execução ou mudança no DAG. Nenhum ADR novo se não houver
decisão arquitetural nova; não redesenhar core/transações/Nest/CLI ou ampliar waiver.
011/013 Done e012 Review com DI29/530 testes aceitos delimitam contratos disponíveis;
HTTP012 continua exclusivo do QA. Authoring somente desses records/TMP textual own,
sem checker, runtime, DB, rede, pack/audit/install ou fonte compartilhada. Aplicação
e entrega014 continuam exigindo012/013 Done, readiness e despacho próprios.

## Story / Executor Assignment

Como mantenedor, quero validar o mesmo pacote empacotado fora da árvore, com exemplo,
documentação e supply chain local, para decidir sobre um candidato local utilizável
sem publicar nem extrapolar suporte. Executor `@dev`/integrador único, QA independente;
etapas 9–11, U08/U09 instalado/U10 e somente parte local de U11, F13/F14/F15/F17.
Pré-requisitos 012/013 Done implicam 009/010/011 revisados; não basta skeleton.

## Contexto e fontes

- [Arquitetura, §8](../architecture.md): ESM/NodeNext, declarations/subpaths,
  instalação externa, metadados humanos e pool consumer-owned.
- [Verificação, §§4–6](../planning/verification-strategy.md) e
  [escopo F13–F17/U08–U11](../planning/scope-and-sequencing.md): PACK/HTTP/DB
  do mesmo tgz, limites/compatibilidade e publicação condicionada, aqui excluída.
- [Plano](../planning/integrated-execution-waves.md), §§4–6 e
  [ADR 0005](../decisions/0005-g3-known-types-waiver.md): G3 parcial não aprova G5.
- [Corpus 005](../testing/verification-corpus.json): atualizar vínculos/estados só
  de casos realmente executados, preservando evidência histórica e validator.

## Acceptance Criteria

1. **Inputs congelados e pack real.** Integrador reconcilia scripts/bin/exports/files/
   peers só com superfícies efetivamente implementadas (root, `/drizzle`, `/nest` e
   tooling anunciado), mantendo pacote privado/nome interno/licença pendente de
   release. Build limpo gera JS ESM/declarations sem aliases monorepo. `npm pack`
   cria tgz local com SHA-256/SHA-512/integrity, lista/tamanhos e hashes de inputs;
   nada de output stale, `.env`, segredos, node_modules, fixtures admin, pesquisas
   ou sourcemap com path privado. Verificar executable/bin shebang quando anunciado.
   Drizzle permanece exato RC.5, sem Prisma ou deps opcionais futuras vazando d.ts.
2. **Consumer externo independente.** Materializar fixture ESM limpa fora do repo
   em sandbox próprio, sem symlink/src/workspace/TS path alias/node_modules herdado.
   Instalar **o tgz identificado**, npm normal engine-strict no Node26.13.0,
   pins concretos de peers testados; registrar lock/engines/integridade efetivos.
   Typecheck estrito biblioteca e consumer, positivos/negativos select/relations/
   returning/result/access e imports de subpaths reais. Testar root sem opcionais
   Nest/OTel/cache/broker/drivers extras fisicamente presentes se anunciado opcional;
   presença de declarations não é prova de import independente. Nenhum outro driver
   é instalado para tapar TS2307.
3. **Mesmo digest em runtime E2E.** Consumer Nest instalado resolve DI real, sobe HTTP
   loopback efêmero e opera DB/policies da fixture própria pelo executor do tgz,
   não código fonte. Repetir canonicidade/auth/spoofing/A-B/erro/rollback/reuse/
   concorrência e limite de cancelamento no caminho instalado com oracle separado.
   Executar bin instalado (help/inventário/doctor no endpoint próprio), sem npx
   que baixe pacote homônimo; canários e exits verificam saída instalada. Registrar
   digest observado em cada lane. Mudança de fonte/deps/bin exige novo digest e
   revalidar lanes afetadas; nunca misturar versões como se mesmo candidato.
4. **Exemplo e docs executáveis.** Exemplo Nest pequeno com AuthGuard/membership de
   demonstração explicitamente não-prod, token/factory tipada, Pool dedicado e
   transaction access/callback tx+metadata, writes tenant explícitos e shutdown
   consumer-owned. Compilar snippets/exemplo e executá-los pelo mesmo tgz em sandbox;
   não servir .env real. README/arquitetura/compatibilidade/segurança/corpus distinguem
   implementado/testado/experimental/unsupported; versões/driver/adapter/PG e casos
   exatos, sem paridade total, suporte estrito indevido, revogação de handles,
   cancel SQL garantido, sandbox hostil ou superioridade de performance. Não mudar
   snapshots/ADRs antigos nem promover todos os casos 005 a executed por contagem.
5. **Supply chain local.** Inventariar deps diretas/transitivas/licenças/proveniência,
   `npm audit --json` e triagem de advisories por relevância/reachability, com erros
   de consulta explicitamente reportados. Não audit fix/override/downgrade automático,
   nem ignorar severidade ou escrever exceção de risco sem aprovação humana. Advisory
   relevante aberto bloqueia candidato aprovado; proposta de exceção tem motivo e
   expiração, não aprovação simulada. Ausência de nome/licença humana de release
   bloqueia publicação, não criação do tgz experimental privado local. Nenhum upload,
   registry write, tag, PR, push, Git init ou resource externo.
6. **Gates/limites honestos.** Registrar raw compiler exits/tuplas aceitas/novos de
   biblioteca/consumer separados, engine/build/exports/runtime/HTTP/DB/CLI/audit por
   lane e digest. Três TS2307 aceitos em G3 não viram tsc PASS ou waiver de G5.
   Se emissão/build/types/consumer exigido de G5 não satisfizer seu gate, reportar
   BLOCKED/experimental, não candidato aprovado nem suporte comprovado. QA-D decide
   conclusão delimitada somente com todos os requisitos próprios comprovados;
   falha nova interrompe e volta como finding, nunca neutralizada por teste skip.
7. **Cleanup e entrega local.** Fechar app/requests/clients/pools/filhos antes de
   teardown ownership de container/rede; confirmar por IDs ausência de recursos e
   sockets/temporários transitórios na mesma execução. Sob falha/sinal, preservar
   erro primário + cleanup, nunca sucesso. Conservar somente tgz/evidências locais
   explicitamente identificados, sem resíduos secretos/admin. Relatório final lista
   cada execução/motivo, repetições finding/falha própria/retrabalho de prompt,
   arquivos/digests/casos/gates e limitações. Candidato local não autoriza publicação.

## Tasks / Subtasks

- [x] Confirmar Done/QA dos pré-requisitos e congelar contrato/deps/inputs (AC1/6).
- [x] Integrar pack/bin/scripts e verificar conteúdo/declarations/exports (AC1).
- [x] Materializar consumer independente, instalar tgz e testar tipos/negativos com admissão experimental ADR0010, não TSC PASS (AC2).
- [x] Executar DI/HTTP/PG/bin do mesmo digest, com canários e oracles (AC3).
- [x] Executar exemplo instalado e atualizar docs/corpus por evidência real (AC4).
- [ ] Compilar snippets inline separadamente — ressalva documental não bloqueante do recorte local, sem alegar execução (AC4).
- [x] Inventariar deps/licenças e triar os quatro audits de grafos distintos, zero advisories reportados, sem correção automática (AC5).
- [ ] Concluir licença/textos/proveniência jurídica e nome de release — fora da aprovação operacional local; publicação não autorizada (AC5).
- [x] Registrar cleanup/gates, obter QA-D experimental e parar no candidato local (AC6/7).

## Dev Notes / Testing

Templates de consumer ficam fora de `packages/tenancy/tests/**/*.ts` para não
contaminar a compilação unitária nem importar pacote instalado antes da instalação.
Runner copia templates para sandbox aprovado, substitui dependência somente pela
path absoluta do tgz local e instala ali; não adiciona exemplos/fixtures ao workspace.
Endpoint vem somente de helper010 validado, passado privadamente ao processo de
consumer dentro do lifetime; processo instalado nunca recebe admin credential.
Não reexportar `/testing` nem APIs internas para facilitar E2E.

Comandos previstos, sem execução nesta preparação:

```sh
npm ci --engine-strict
npm run lint
npm run typecheck
npm test
npm run build
npm pack --workspace=packages/tenancy --json
npm run test:consumer --workspace=packages/tenancy
npm run test:example --workspace=packages/tenancy
npm audit --json
```

QA-D executa gates uma vez em inputs congelados e lanes instaladas novas; logs
incluem cwd/argv/runtime e raw exits. Instalação e typecheck do consumer executam
no sandbox externo, não raiz; runner registra seus comandos completos sanitizados.
Se tsc impedir emissão, aplicar somente mecanismo decidido009, sem build fake.
Não há comando publish/push/PR ou release automatizado neste recorte.

## File List

Preparação read-only do delta Nest (sem integração014):
- `docs/implementation/014-nest-dependency-delta.md`
- `docs/implementation/evidence/014-nest-dependency-delta.json`
- `docs/implementation/014-local-candidate-execution-design.md`
- `docs/implementation/evidence/014-local-candidate-execution-design.json`
- `docs/implementation/014-consumer-template-apply.md`
- `docs/implementation/evidence/014-consumer-template-apply.json`
- `docs/qa/014-execution-design-review.md`
- `docs/qa/evidence/014-execution-design-review.json`
- `docs/implementation/014-execution-contract-fixes.md`
- `docs/implementation/evidence/014-execution-contract-fixes.json`
- `docs/qa/014-execution-contract-fixes-review.md`
- `docs/qa/evidence/014-execution-contract-fixes-review.json`
- `docs/implementation/014-runners-implementation.md`
- `docs/implementation/evidence/014-runners-implementation.json`
- `docs/implementation/014-installed-tests.md`
- `docs/implementation/evidence/014-installed-tests.json`
- `docs/implementation/014-installed-report-contract.md`
- `docs/implementation/evidence/014-installed-report-contract.json`
- `docs/qa/014-installed-report-contract-review.md`
- `docs/qa/evidence/014-installed-report-contract-review.json`
- `docs/implementation/014-runners-completion.md`
- `docs/implementation/evidence/014-runners-completion.json`
- `docs/implementation/014-installed-tests-completion.md`
- `docs/implementation/evidence/014-installed-tests-completion.json`
- `docs/qa/014-installed-tests-static-review.md`
- `docs/qa/evidence/014-installed-tests-static-review.json`
- `docs/implementation/014-installed-test-fixes.md`
- `docs/implementation/evidence/014-installed-test-fixes.json`
- `docs/qa/014-runners-static-review.md`
- `docs/qa/evidence/014-runners-static-review.json`
- `docs/qa/014-test-delta-integrated-gates.md`
- `docs/qa/evidence/014-test-delta-integrated-gates.json`
- `docs/qa/014-documentation-status-review.md`
- `docs/implementation/014-root-audit.md`
- `docs/implementation/evidence/014-root-audit.json`
- `docs/implementation/014-test-gate-fixes.md`
- `docs/implementation/evidence/014-test-gate-fixes.json`
- `docs/implementation/014-runners-gate-fixes.md`
- `docs/implementation/evidence/014-runners-gate-fixes.json`
- `docs/implementation/014-archive-counterproofs.md`
- `docs/implementation/evidence/014-archive-counterproofs.json`
- `docs/qa/014-current-test-deltas-review.md`
- `docs/qa/014-root-supply-chain-review.md`
- `docs/qa/014-candidate-final-validation.md`
- `docs/qa/evidence/014-candidate-final-validation.json`
- `docs/qa/014-builder-fix-validation.md`
- `docs/qa/evidence/014-builder-fix-validation.json`
- `docs/implementation/014-path-bootstrap-fix.md`
- `docs/implementation/014-path-bootstrap-fix.json` — path real entregue, sem mover record
- `docs/qa/014-path-bootstrap-validation.md`
- `docs/qa/evidence/014-path-bootstrap-validation.json`
- `docs/qa/evidence/014-manifest-inode-isolation.json`
- `docs/qa/014-post-metadata-validation.md`
- `docs/qa/evidence/014-post-metadata-validation.json`
- `docs/qa/evidence/014-post-metadata-retained-ownership.json`
- `docs/qa/014-retained-owned-recovery.md`
- `docs/qa/evidence/014-retained-owned-recovery.json`
- `docs/qa/evidence/014-recovery-before-cleanup.json`
- `docs/implementation/014-entry-env-fix.md`
- `docs/implementation/014-entry-env-fix.json`
- `docs/qa/014-entry-env-validation.md`
- `docs/qa/evidence/014-entry-env-validation.json`
- `docs/qa/014-pack-maps-validation.md`
- `docs/qa/evidence/014-pack-maps-validation.json`
- `docs/qa/014-maps-fixture-validation.md`
- `docs/qa/evidence/014-maps-fixture-validation.json`
- `docs/implementation/014-bin-mode-fix.md`
- `docs/implementation/014-bin-mode-fix.json`
- `docs/qa/014-bin-mode-validation.md`
- `docs/qa/evidence/014-bin-mode-validation.json`
- `docs/qa/014-express-types-validation.md`
- `docs/qa/evidence/014-express-types-validation.json`
- `docs/implementation/014-template-provenance-fix.md`
- `docs/implementation/014-template-provenance-fix.json`
- `docs/implementation/evidence/014-template-manifest-amendments.json`
- `docs/qa/014-template-provenance-validation.md`
- `docs/qa/evidence/014-template-provenance-validation.json`
- `docs/qa/014-fresh-pack-proof-validation.md`
- `docs/qa/evidence/014-fresh-pack-proof-validation.json`
- `docs/decisions/0010-mysql2-and-undefined-type-admission.md`
- `docs/implementation/evidence/014-mysql2-install.json`
- `docs/implementation/014-four-undefined-admission.md`
- `docs/implementation/014-four-undefined-admission.json`
- `docs/implementation/evidence/014-mysql2-consumer-template-amendments.json`
- `docs/qa/014-four-undefined-integrated-qa.md`
- `docs/qa/evidence/014-four-undefined-integrated-qa.json`
- `docs/qa/014-four-scope-fix-validation.md`
- `docs/qa/evidence/014-four-scope-fix-validation.json`
- `docs/qa/014-four-f05-validation.md`
- `docs/qa/evidence/014-four-f05-validation.json`
- `docs/implementation/014-negative-codes-cleanup-fix.md`
- `docs/implementation/014-negative-codes-cleanup-fix.json`
- `docs/qa/014-negative-codes-cleanup-validation.md`
- `docs/qa/evidence/014-negative-codes-cleanup-validation.json`
- `docs/implementation/014-worker-ready-url-fix.md`
- `docs/implementation/014-worker-ready-url-fix.json`
- `docs/qa/014-worker-startup-diagnostic-recovery.md`
- `docs/qa/evidence/014-worker-startup-diagnostic-recovery.json`
- `docs/qa/014-worker-ready-validation.md`
- `docs/qa/evidence/014-worker-ready-validation.json`
- `docs/qa/014-worker-probe-diagnostic.md`
- `docs/qa/evidence/014-worker-probe-diagnostic.json`
- `docs/implementation/014-worker-pool-drain-fix.md`
- `docs/implementation/014-worker-pool-drain-fix.json`
- `docs/qa/014-worker-pool-drain-validation.md`
- `docs/qa/evidence/014-worker-pool-drain-validation.json`
- `docs/implementation/014-cli-readiness-oracles-fix.md`
- `docs/implementation/014-cli-readiness-oracles-fix.json`
- `docs/qa/014-cli-readiness-oracles-validation.md`
- `docs/qa/evidence/014-cli-readiness-oracles-validation.json`
- `docs/qa/014-cli-final-validation.md`
- `docs/qa/evidence/014-cli-final-validation.json`
- `docs/qa/014-local-candidate-closure.md`
- `packages/tenancy/scripts/type-diagnostics.mjs` — admissão exata de quatro ADR0010
- `packages/tenancy/scripts/runner-signals.test.mjs` — oracle de quatro, sinais preservados
- `packages/tenancy/tests/type-diagnostics.test.ts` — oracle de quatro
- `packages/tenancy/scripts/checked-tooling.test.mjs` — cópia src/cli e contraprovas de admissão/emissão ADR0010

Efetivamente criado nesta preparação: `docs/stories/014-local-package-candidate.md`.
Allowlist **planejada** após Ready (última janela serial do integrador):

- `package.json`
- `package-lock.json`
- `packages/tenancy/package.json`
- `packages/tenancy/tsconfig.build.json` — transferência serial limitada a sourceMap/declarationMap (PACK01)
- `packages/tenancy/scripts/compile-checked.mjs` — transferência serial limitada ao finalizer bin BUILD (PACK02)
- `packages/tenancy/scripts/run-consumer.mjs`
- `packages/tenancy/scripts/run-example.mjs`
- `packages/tenancy/tests/package-content.test.ts`
- `packages/tenancy/tests/installed-consumer.integration.ts`
- `packages/tenancy/tests/support/installed-consumer.ts`
- `fixtures/consumers/nest-esm/package.json`
- `fixtures/consumers/nest-esm/tsconfig.json`
- `fixtures/consumers/nest-esm/src/main.ts`
- `fixtures/consumers/nest-esm/src/contracts.types.ts`
- `fixtures/consumers/core-only/package.json`
- `fixtures/consumers/core-only/tsconfig.json`
- `fixtures/consumers/core-only/src/main.ts`
- `examples/nest-http/package.json`
- `examples/nest-http/tsconfig.json`
- `examples/nest-http/src/main.ts`
- `examples/nest-http/README.md`
- `README.md`
- `docs/architecture.md`
- `docs/compatibility.md`
- `docs/security.md`
- `docs/testing/verification-corpus.md`
- `docs/testing/verification-corpus.json`
- `docs/implementation/014-local-package-candidate.md`
- `docs/implementation/evidence/014-local-candidate.json`
- `docs/implementation/014-staged-consumer-templates.md` (record futuro de autoria)
- `docs/implementation/evidence/014-staged-consumer-templates.json` (idem; novo)

Dist/tgz/locks consumer são outputs locais identificados no relatório, não source
versionado nem autorização para artifacts arbitrários; reter tgz em diretório local
ownership do run aprovado, com path/digest registrados. `docs/security.md` pode ser
novo: é documentação do modelo realmente exercitado, não claim universal.
Sem editar source dos adapters/core/CLI, configs009 ou helpers010/011/012, QA,
006/ADRs/snapshots/site/framework. Finding de código volta à story/owner apropriados,
com nova revisão dos inputs afetados antes de novo digest.

## CodeRabbit Integration

**Não executado:** não foi coletado parecer CodeRabbit nesta entrega.
QA manual independente de conteúdo/consumer/auth/SQL/docs/supply chain; não simular
provenance remota ou aprovação de release.

## Validação de preparação — SM / PO

- SM (2026-11-04): AC1–7, tasks e paths/outputs definidos; pacote local ≠ publicação.
- PO (2026-11-04): recorte revisado, 9/10, confiança alta; **NO-GO de início** por
  012/013 ainda não Done e gate G5 ainda não comprovado. Draft mantido; conferir
  contratos/decisões reais ao promover. Sem QA, aceite humano novo ou waiver ampliado.

### Adendo PO — readiness de autoria paralela, não de entrega

**GO_AUTHORING_ONLY sob despacho dedicado; aplicação014 continua NO-GO.** Draft,
depends_on012/013, AC1–7 e tasks permanecem intactos; não muda DAG, Ready, QA ou
aceite humano. A exigência anterior de pré-requisitos vale para integração/entrega,
não impede autoria isolada de templates futuros. G5 pendente e nome/licença de
release não bloqueiam essa autoria; tampouco ficam aprovados por ela.

**Partição:** um único Dev de templates, em TMP próprio no diretório aprovado,
sem overlap com produção/testes011/012, CLI013 ou o PO do plano. Este refinamento
escreve somente esta story; não cria TMP, templates ou os dois records futuros.
Após dispatch, os únicos targets candidatos são os **11 já listados acima**:
`fixtures/consumers/nest-esm/` (package.json, tsconfig.json, src/main.ts,
src/contracts.types.ts), `fixtures/consumers/core-only/` (package.json,
tsconfig.json, src/main.ts) e `examples/nest-http/` (package.json, tsconfig.json,
src/main.ts, README.md). Nenhum desses paths é materializado no checkout agora.
Exceção de preparação à janela após Ready: apenas bytes em TMP e os dois records
novos `014-staged-consumer-templates.md/json` nos paths da File List; nunca pack,
scripts/runners, manifests/locks reais, src/tests, README raiz ou plano compartilhado.

**Contratos FINAL reutilizáveis, não implementação instalada:**
- [Produção011 v2](../implementation/011-active-client-error-fix.md), manifesto
  `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`;
  API pública inalterada; HIGH ainda sem contraprova runtime e AC3 humano não aceito.
- [Produção012](../implementation/012-staged-nest.md), manifesto
  `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`;
  `TenancyModule`, `AsyncTenancyOptions`/NoInfer e `TENANT_DATABASE` em `/nest`.
- [Test012 v2 FINAL](../implementation/012-staged-http-tests.md#fase2--feedback-real-de-tipos-v2-sem-runtime), manifesto
  `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`:
  feedback de imports relativos de fonte, **não pack/consumer**; não ler overlay WIP.

**Autoria idiomática sem simulação:** Node26.13.0, TS7.0.2, ESM/NodeNext, strict,
exactOptionalPropertyTypes:true e skipLibCheck:false. Imports públicos futuros de
`@rls-drizzle/tenancy-internal`, `/drizzle` e `/nest`, com os nomes FINAL reais;
sem workspace/source alias, imports privados, declare module fictício, any/casts
para fingir TenantDatabase/tx/Pool. Root-only não importa opcionais. Factory
`createTenantDatabase` e `TenantDatabase<TRelations>` preservam tx nativo/TResult,
as cinco opções (pool, relations, authorizer, tenantIdType, settingKey obrigatório)
e transaction(access, work, options?) com metadata readonly, sem ampliar a API.

Exemplo fornece AuthGuard/membership **DEMONSTRAÇÃO NÃO-PROD**, claim validado e
autorizado externamente, chamada transacional explícita, writes pelo tenant canônico
da metadata e Pool dedicado consumer-owned com drenagem/shutdown pela aplicação.
Sem feature auth da biblioteca, DB/testpool fake, revogação de handles ou cancel SQL
garantido. Nome atual privado/UNLICENSED preservado; nenhuma autorização de publish.

Dependência `file:__014_TGZ_ABSOLUTE_PATH__` é **placeholder NÃO EXECUTADO**;
integrador014 futuro substitui pelo tgz local real identificado antes de instalar,
fora da árvore. Agora não existe tgz: tgzDigest:null, compilation/runtime:PENDING.
Não instalar, invocar TSC/feedback/JS, pack, consumidor E2E, HTTP/DB ou gates raiz;
não criar script de pack/CLI014 nesta autoria. Root tests e gates ficam inalterados.
G5 exige tipos estritos zero; G3 mantém exatamente sete tuplas/native exit1 esperado,
jamais tsc PASS, waiver de G5 ou decisão de suporte obtida por templates.

**Entrega futura de autoria:** records novos conservam UTF-8/diffs/SHA-256 por
target, manifesto, hashes dos contratos FINAL, baseline:null/ausência incluindo
symlinks, pendências e execução/motivo; conferir bytes antes do cleanup do TMP own.
Baseline/contrato divergente exige rebase, sem overwrite. Mudança real de API pública
bloqueia autoria só no campo/assinatura identificado; não por G5 ainda pendente.
Aplicação/pack/lanes instaladas seguem bloqueados por012/013 Done, readiness e gates
próprios de014, incluindo QA independente e mesmo tgzDigest por lane; sem atalho.
Checagem deste adendo é documental (links, paths disjuntos e ACs byte a byte),
não novo gate verde. Esta frente encerra no GO de autoria, aguardando dispatch Dev.

## Autoria paralela vigente — templates pg-owned (05/11/2026)

Sob novo despacho do coordenador, autorizado pelo usuário a abrir frentes autônomas,
migrar **somente os 11 templates staged** do FINAL `14b9395c…6e573c` para o contrato
do ADR0008/desenho011 e produção congelada
`f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`.
Queries passam para `tx.db`, nesting/rollback são próprios; não fabricar
NodePgTransaction, ampliar API ou revisar naming/licença/pins/flags. Contrato público
Nest usa o FINAL012 existente; nenhuma leitura de WIP012 é necessária.

Autoria em TMP próprio somente; os 11 future targets da allowlist anterior continuam
sem apply no checkout. Outputs exclusivos novos, acrescidos à File List por este
adendo: `docs/implementation/014-pg-owned-consumer-templates.md` e
`docs/implementation/evidence/014-pg-owned-consumer-templates.json`. Preservar FINALs
antigos, bytes/diffs/hashes/manifest e confirmar cleanup do TMP na mesma execução.
Sem instalação, compiler, pack, scripts/runners novos, HTTP/DB, audit ou gates.
Draft/dependências/AC1–7/G5/mesmo tgzDigest permanecem intactos; `tgzDigest:null`.
consumidor NestJS externo é o consumidor real identificado, mas esta frente não lê segredos, edita,
instala ou executa nada nesse repositório. Revisão independente em lote após FINAL;
o aceite estático antigo não aprova os novos bytes.

## Dev Agent Record / QA Results

### Fechamento documental independente — 06/11/2026

**DOCUMENTARY_CLOSURE_WITH_NOTES — Review → Done**, somente candidato local
experimental. [Parecer](../qa/014-local-candidate-closure.md) conferiu os claims
reconciliados contra a QA-D c44870e1, integralmente reutilizada, sem nova execução
de produto. Quatro TS2420/native1/emitter2 não são TSC/G3/G5 strict PASS; snippets
inline, licença/publicação e segundo/último setter instalado017 continuam ressalvas.
Não altera ACs/tasks/file list, snapshots anteriores ou estados integrais da017;
nenhum recurso adicional, release, publicação ou autoaprovação do autor documental.

### Atualização de entrega — 06/11/2026

Parecer independente vigente: `QA_D_EXPERIMENTAL_LOCAL_CANDIDATE_VALIDATED_WITH_NOTES`,
QA c44870e1. F014-NC-01/WR-01/PD-01/CR-01 resolvidos no recorte instalado.
Não altera o resultado UNCERTAIN dos runs anteriores. Snippets inline separados,
aprovação jurídica/licença de release e setter failure instalado017 continuam
ressalvas explícitas; nada autoriza publicação, suporte geral ou TSC strict PASS.
Adendo `localCandidate014` do corpus vincula somente os IDs realmente executados;
snapshots005/017 permanecem intactos. README de template hash-pinned preservado;
README raiz/guia vigente/arquitetura/compatibilidade/segurança atualizados.

### Histórico de QA e autoria (não status vigente)

**Revisão documental recebida:**
[`014-documentation-status-review.md`](../qa/014-documentation-status-review.md),
SHA `239d11f3fa3d929e56ac006119bf6fbee6de05789c657d65773b67c3014ce212`, aceitou
o estado factual dos quatro documentos e seus limites, sem findings. Não conclui
exemplo instalado/AC4 ou QA-D. Registro tardio desse despacho foreground foi falha
administrativa do coordenador, sem nova execução de revisão ou de gates.

**Audit root014 despachado:** uma consulta `npm audit --json` do lock congelado
`9d6fc2ad…5d05a3`, em ambiente próprio e separado dos gates. Reutiliza inventários22+
104 e triagem legal; não baixa novamente materiais antigos nem aplica audit fix.
Não será promovido a audit dos consumidores externos, cujos grafos distintos
continuam pendentes. Reports `014-root-audit.md/json` em implementation/e evidence/.
Advisory relevante aberto/falha de consulta não será tratado como clean.

**Audit root concluído:** `014-root-audit.md/json`, JSON
`651f1b4e80c55ffbd9c528afcce136a557c961b44bee1cc324832cc863592a9c`: consulta
única/native0/zero advisories reportados, grafo `ed28dc1c…7d1436ea`. Lock/manifests/
dependências físicas intactos e cleanup próprio0. Parcela root de AC5 apenas;
inventários/licenças e grafos instalados mantêm seus limites. Reusar este resultado
por hash, não repetir a mesma consulta para preencher metadados.

**QA da parcela root de supply chain despachado:** revisão independente somente
do raw/native exit/binding do audit651f e da composição factual com inventários22+
104/triagem existente. Sem nova consulta, download ou scan físico; sem resolver
licenças por inferência. Report único `014-root-supply-chain-review.md`, reutilizável
no QA-D. Não aprova consumidores, exemplo instalado, G5 ou candidato.

**Documentação de estado atual — coordenador:** README e compatibilidade foram
alinhados aos QA-B011/QA-C012/CLI013, removendo afirmações obsoletas de inexistência
do executor/Nest e distinguindo o freeze012 do grafo014 novo. `docs/security.md`
registra fronteiras já exercitadas, responsabilidades da aplicação e limites de
cancelamento/handles/COMMIT/RLS. Não declara pacote instalado ou AC4 concluído.
Mudança somente documental, sem nova rodada de gates: reaproveita o último gate
aceito012 (`a7e4430f…be3864f`, suite530) apenas como proveniência histórica; a rodada
014 em andamento é motivada pelo código novo, não por estes documentos.

**Dev3 completo recebido e reconciliado — 05/11/2026:**
[`014-runners-completion.md`](../implementation/014-runners-completion.md), JSON
`01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507`, contém os
três fontes completos. Coordenador conferiu manifesto7 `6381d1a4…9402a86`,
70 inputs protegidos e11 templates. AUTHOR_COMPLETE_READY_FOR_QA, não compilação,
runtime ou G5 aprovado. Parcial43b1 e receipt antigo stale preservados.
QA independente revisa agora somente Dev3 e deltas autorizados; Test2 continua
nos cinco fixes, sem leitura de WIP. Reports novos
`docs/qa/014-runners-static-review.md` e
`docs/qa/evidence/014-runners-static-review.json`. Após fan-in, gates/admissão uma
vez e prioridade ao build/pack/tipos instalados antes dos E2E caros.

**Freeze parcial Dev3, não entrega completa:**
[`014-runners-implementation.md`](../implementation/014-runners-implementation.md),
JSON `43b1ca4c…de43f2c`, registra3 fontes/993 linhas e deltas autorizados de
manifests/lock/fixture009. TAR/autoridade/launch/control/preparação install/type
autorados, mas report/IPC draft e worker/orquestração/runInstalledCandidate ausentes
por B014-TEST-CONTRACT-01; nenhum stub. Manifest parcial `55f9785b…249d40`, não
freeze combinado.70 inputs protegidos e11 templates intactos, zero gates/runtime/
recursos. Receipt root preservado **stale por construção**, não autoriza consumo.
Dev/Test retomam somente após contrato compartilhado FINAL revisado; não rodar
wrappers parciais nem repetir QA-C para fabricar admissão.

**Onze templates aplicados:**
[`014-consumer-template-apply.md`](../implementation/014-consumer-template-apply.md),
JSON `b7632a37…2c9e96`, confirmou11 fontes byte-idênticas ao FINAL,23 negativos e
manifest11fa2ca7 preservados. Coordenador reconferiu os11 UTF-8 e receipt root
inalterado. Nenhum gate/install/runtime/TMP; tgzDigest:null. Materialização não é
instalação externa, inferência/runtime testados ou G5. Runners ainda em desenho/review.

**Delta instalado Nest inventariado:**
[`014-nest-dependency-delta.md`](../implementation/014-nest-dependency-delta.md),
JSON `d3d5ac86…54413f`:104 novas instâncias/206 arestas/106 textos, sem gap textual
novo confirmado. TECH014-01 inventariado, não aprovado; baseline22 e lacunas legais
anteriores preservados. Zero audit/network/gates/runtime, manifests/lock intactos.
É preparação read-only de AC5, não integração014, aprovação jurídica ou G5.

Migração staged pg-owned entregue (05/11/2026), manifest `11fa2ca7…2b1d47b` em
`docs/implementation/014-pg-owned-consumer-templates.md/json` (JSON em `evidence/`).
Revisão independente consolidada
[`012-014-pg-owned-staged-review.md`](../qa/012-014-pg-owned-staged-review.md), JSON
`55b75c78…91de8e6`: **STATIC_NO_NEW_FINDING_SCOPED**, sem compiler/runtime/apply.
Onze templates, tgzDigest:null; Draft e gates próprios permanecem pendentes.

Autoria isolada concluída: 11 templates FINAL, manifest
`14b9395ca6aa29b3ace2904358e14a0c0558c9bfe4632fdd1a9fc79a5b6e573c`,
em `docs/implementation/014-staged-consumer-templates.md/json` (JSON em `evidence/`).
Nenhum target aplicado, instalação, compiler, pack ou runtime; `tgzDigest:null`.

QA independente: [revisão estática](../qa/014-staged-consumer-templates-review.md),
**STATIC_NO_NEW_FINDING**, evidência
`3810863a88ba71d95d5793ab31e31ca0650959e0c3668c28a022abb1fa30edc7` em
`docs/qa/evidence/014-staged-consumer-templates-review.json`. Selagem final reutilizou
o trabalho interrompido sem repetir revisão ou testes; cleanup confirmado pelo QA.

Story permanece Draft. Tarball/consumer/exemplo executado, tipos, G5 e decisão sobre
candidato local ainda pendentes. Review estático não autoriza integração ou pack.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft do candidato local, consumer/exemplo/docs/supply chain | @sm |
| 2026-11-04 | 1.0.1 | Validação PO registrada; Draft mantido por 012/013, sem QA | @po |
| 2026-11-04 | 1.0.2 | GO somente de autoria futura em TMP; entrega NO-GO, ACs e Draft preservados | @po |
| 2026-11-06 | 1.1.0 | InProgress→Review após QA-D experimental c44870e1;88 casos instalados, documentação reconciliada e ressalvas explícitas, sem novos gates | coordenador |
| 2026-11-06 | 1.1.1 | Review→Done por revisão documental independente com notas; recorte local experimental, QA-D c44870e1 reutilizada sem nova QA de produto; snippets/licença/lacuna017 preservados | @qa |
