# 022 — entrega do core comum B0–B5

## Resultado final — core B0–B5 concluído e congelado

**Story022 Done**, após [QA independente R6 PASS](../qa/022-shared-core-review-r6.md),
`deliveryApproved=true`, nenhum finding novo. Coordenador conferiu Review antes
de transicionar a Done; AC1–8 e File List reconciliados. Não houve alteração de
código nem execução de gates no fechamento documental.

| Prova | Resultado aceito / proveniência |
| --- | --- |
| Gates comuns R6 | lint/typecheck/tooling/test/build native0;29/29 tooling,2187/2187 units;strict/EOPT/noEmitOnError true,skipLibCheck false |
| Consumidor +exemplo R6 |81/81 +75/75 =156/156, mesmo tgz físico original novo, apenas um PACK |
| Core instalado |6 casos,10 negativos individuais com erro local único e restauração0; cinco subpaths/closures JS+d.ts e imports privados negados |
| Recurso→SQL instalado | I-CONTEXT18 em ambos: resource4/DB4/matched2, mismatch/revoked queries0/0, oracle e cleanup reais |
| SQL/HTTP | R5 native0/scoped e native0 **retidos**,24 arquivos emitidos por closure iguais aos atuais, sem rerun R6 ou receipt copiado |
| B3 e nativas011 | Provas focais e cadeia015–020 retidas com hashes/impacto, não nova execução nem aprovação automática G4 |
| Cleanup R6 |15 grupos/133 PIDs/12 scratches e leases ausentes;10 containers/10 networks independentemente ausentes;182 evidências retidas antes da remoção dos originais owned |

### Freeze e artefato

[Fechamento canônico](evidence/022-core-closure.json):44 inputs efetivos e
inventário156 conferidos contra o freeze R6, sem drift;21 fontes do core congeladas,
SHA256 agregado **`92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`**.
Abrange contratos/root/errors, scopes/config/values, runtime022, Nest/registro privado
e pg/lease/transaction. Executor `pg` preservado, sem extração de kernel.
Adapters/descriptors/manifests/fixtures futuros podem ser adicionados somente em
stories autorizadas; mudanças nas fronteiras congeladas exigem finding de segurança
ou incompatibilidade identificado, impacto/teste e reabertura explícita.

Tgz retido,89223 bytes:
`../qa/evidence/022-shared-core/r6/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
SHA256 **`a32c2d8825fb803091dd42b845d9d8e185c373d4c980aafd0f208aa981aea609`**.
Example usou exatamente o mesmo original físico até concluir; igualdade de conteúdo
com o tgz parcial R5 não é reúso: novo PACK/authority/inode R6 estão comprovados.
Parecer R6 SHA256 `25c8f9fdbbeef836a8d9be192275bcc23708ed97aa86ee739bc2c3da07f37b15`.
Receipts frescos e hashes dos arquivos estão no fechamento; não foram recriados.

### Execuções finais e motivos

Registro integral de **cada execução**, motivo, autoria, paths, resultado e
classificação de repetições: `.aiox/integrated-execution.json`, `core022.executions`.
Os pareceres R1–R6 preservam cada comando/native exit e recursos; resumo das revisões:

| Execução | Motivo / resultado |
| --- | --- |
| Runtime/Nest/B5 Dev | Implementação nova após viabilidade B3;15 arquivos authored, sem gates do autor |
| Distribuição B4 Dev | Frente independente ainda não implementada;13 arquivos, sem gates do autor |
| Coordenador SQL/docs | Composição recurso→SQL source/instalada e reconciliação; sem autoaprovação |
| QA R1 | Primeiro composto: FAIL por TS2345 no validator e lint; lanes dependentes não iniciadas |
| QA R2 | **finding** R1 corrigido: lint/types0; novo FAIL no guard de quatro exports; CJS refeito por input alterado |
| QA R3 | **finding** guard corrigido: tooling29/29; FAIL no oracle JSON/import; **falha própria** de coletor recuperada dos mesmos raws, sem replay |
| QA R4 | **finding** oracle corrigido: gates0/units1217; BLOCKED no fechamento histórico SQL; cleanup completo |
| Architect +Dev fechamento SQL | **finding** F022-R4-01 exigiu contrato scoped/catálogos/negativos; somente dois docs e depois três arquivos de teste |
| QA R5 | **finding** fechamento corrigido: gates0/units2187/SQL scoped0/HTTP0; FAIL na expectativa TS2345 versus TS2741; example não iniciado |
| QA R6 | **finding** dois literais corrigidos: PASS/156 instalados, SQL/HTTP anteriores retidos por impacto; **falha própria** de leitor corrigida sobre os mesmos brutos |
| Coordenador fechamento | Aceite independente recebido: hashes/proveniência/docs/Done/freeze; nenhum gate repetido |

Sem retrabalho de prompt/delegação nas rodadas de QA. Falhas próprias de navegação,
schema de archive, sintaxe e contexto de patch constam no ledger/relatórios e não
são findings de isolamento. R1–R5 e seus FAIL/BLOCKED/native1 permanecem intactos.

### Limites finais

Aceite **local experimental**, não X02 completo ou implementação X03–X05. Sem adapter
postgres.js público, suporte geral de versão/plataforma ou runtime CommonJS.
ACK BEGIN/COMMIT/ROLLBACK individual opaco; lost-ACK não medido. Native0 SQL é do
corpus, mantendo `complete:false`, `fullG4Approved:false` e obrigações nativas separadas.
Core-only tem Drizzle/pg obrigatórios físicos; só os opcionais foram comprovados
ausentes.020/022 requerem aplicação consciente onde necessária; consumidores sem
postgres mediram022 PRISTINE/NOT_REQUIRED. Node26.13.0/npm11.20.0/TS7.0.2/Nest12.3.3/
DrizzleRC.5 e pins preservados. Docs externas da tarefa reutilizadas para esses pins;
docs rolling não equivalem a compatibilidade universal.
Sem commit, merge, push, PR, publicação, alteração consumidor NestJS externo ou recursos remotos.
Instalação local PATCHED e cache de imagens permanecem intencionais.
**Memória consultada: sim** — decisões, provas anteriores, continuidade e coletores
reaproveitados; sem escrita manual rotineira de memória.

## Histórico — oracle de diagnóstico instalado corrigido para R6

[QA R5](../qa/022-shared-core-review-r5.md): **FAIL/deliveryApproved=false**.
Fechamento SQL scoped aceito; cinco gates comuns, SQL e HTTP native0, units2187.
Primeiro consumer chegou a Nest31/31 e CLI44/44, incluindo I-CONTEXT18, mas o
negativo core `principal` ausente produziu TS2741 contra TS2345 esperado. Exatamente
um diagnóstico local/native1; restauração0. Não é falha runtime do root smoke,
que terminou0; nove negativos restantes e exemplo não foram executados.

Coordenador corrigiu **somente dois literais** nos oracles produtor/independente,
TS2345→TS2741 para esse único ID. Sem aceitar lista de códigos, remover negativo
ou alterar fixture/flags/produção. Inputs R6:44 efetivos,
`f109c5b6eaa7dc5cabf649211f61b2a4bcbb8dc8ebe6ac3a880e9e05e9b4f886`;
inventário156 `b504a9ff010f9289f8d2a9c72c5b9dc37d62bff5a37992574b45df2701ce2e62`.
Autor não executou gates. Nova QA é por finding; pode reter SQL/HTTP R5 por impacto
com fontes/grafos pertinentes comprovadamente iguais, sem copiar receipts ou
rebatizar execução anterior. Consumidor/exemplo precisam do mesmo tgz atual.
R1–R5 preservados; cleanup R5 confirmado e artefato parcial não constitui aceite.

## Histórico — fechamento SQL authored, candidato R5 para QA

Dev entregou os três paths de §13.5 e encerrou escritas; hashes conferidos. Novo
classifier privado puro valida multiconjuntos, imagens/matriz, roles/oracles,
balanceamento e witnesses/ausências; contraprovas independentes incluem fatos
falsy, duplicatas, cleanup e reports antigos. Runner recebe apenas import,
witnesses após awaits e fechamento/report/exit. Reconstrução estática reproduziu
seu SHA R4 integral, sem alterar os corpos dos casos. Nenhum compiler/gate/recurso
executado nesta autoria; ainda **sem aprovação QA** de F022-R4-01.

Inputs R5 em `evidence/022-composite-r5-freeze.json`:44 paths efetivos,
`bb2deb305d1f648ed55feadacbe14041b6be2949afecb11b23b1f3c3b542748a`;
inventário156 `9f6023e124f1ae422cf67ea5cfb044abf796c1530cfbcabcc7214fd75f9575f9`.
Review mantido, R1–R4 e seus brutos intactos. Nova QA deve executar SQL full fresco
com native0 **scoped**, preservar complete/global false e analisar a cadeia nativa
histórica antes de HTTP/consumer/example pelo mesmo tgz. Nenhum receipt antigo
recuperado para ignorar a execução R4/native1.

## Histórico — fechamento SQL reconciliado antes da implementação

Architect fechou desenho §13/ADR0014 para F022-R4-01, hashes dos dois documentos
conferidos pelo coordenador. Classifier privado exigirá21 IDs/47 records exatos,
16 markers/quatro fixtures, roles/oracles/balanceamento e ausência física. Native0
será **scoped ao corpus**, não G4 global; `complete:false`, obrigações históricas
e seus statuses/reasons permanecem delimitados, sem claim de execução nativa nova.
Proveniência011 foi confrontada com archives/JSONs:7/14 fontes iguais, não paridade
integral fictícia; continuidade015–020 e sete retentores atuais exigem análise QA.

Dev admitido somente nos três paths de §13.5, sem alterar casos SQL, supervisor,
receipt, flags, harness, dependências ou produção. Nenhuma implementação/gate desse
fechamento ainda concluído; relato R4 abaixo continua BLOCKED histórico intacto.

## Histórico — QA R4 BLOCKED no fechamento do runner SQL

[QA R4](../qa/022-shared-core-review-r4.md): **BLOCKED/deliveryApproved=false**.
F022-R3-01 resolvido, cinco gates comuns native0, tooling29/29, units1217/1217,
80 outputs build. SQL full native1, apesar de47 records/21 IDs selecionados,
16 markers contextuais e zero primary/cleanup/resíduos. A prova recurso→DB022
passou em Alpine e Bookworm:4 autorizações DB,2 queries compatíveis, mismatch1,
revogação1 e queries protegidas0 nas negações. Não é full G4 PASS ou PASS instalado.

O fechamento do runner só admite exit0 no seletor contextual e ainda declara três
obrigações históricas pendentes. O coordenador não forçou exit0 nem apagou `blocked`;
Architect convocado apenas para reconciliar esse contrato com as obrigações e
provas reais existentes. Código R4 continua inalterado enquanto essa decisão é
fechada. Receipt foi revogado normalmente; HTTP, consumer e example não iniciados.
Cinco containers/cinco networks e grupos/scratch owned ausentes, confirmação
independente retida em `../qa/evidence/022-shared-core/r4/`. Nenhum tgz criado.

Execuções R4 motivadas pelo finding anterior; sem falha própria/replay nessa rodada.
Próximo passo depende da reconciliação, não de recompilar para ignorar SQL native1.

## Histórico — oracle022 remediado para R4

[QA R3](../qa/022-shared-core-review-r3.md): **FAIL/deliveryApproved=false**,
lint/typecheck0, tooling29/29, units1216/1217. Novo F022-R3-01: regex do oracle
interpretou a chave JSON `"from"` da receita como um quinto import. Helper/receita
continuam normativos; não é import proibido real. Coletor interrompido durante
units foi recuperado dos mesmos streams, **sem replay**; native runtime1 confirmado,
exit OS npm externo não observado. Cleanup owned confirmado; sem build/SQL/install.

Correção restrita ao oracle e contraprovas: ignorar `from` precedido por quote,
mantendo detecção de cláusulas compactas `from'...'`. Teste positivo inclui o JSON
real/formatado e imports compactos; negativos adicionais exigem recusar imports
extras, inclusive sem whitespace. Receita/tabelas/hash e helper020/022 intactos.
Nenhum gate foi executado pelo autor. R1–R3 permanecem FAIL históricos.
Inputs R4: `evidence/022-composite-r4-freeze.json`,42 paths efetivos,
`de2313907b5db367b6e6453c1253ba92dc70405b90728c65e05ce1b31875c26a`;
inventário154 `2cca537e859489bd4dfb07cb5e429e98a6709472450a8e04b9dfca2ddce781f9`.
Nova rodada motivada por **finding**, sem mudança de produção/API/pins/flags.

[QA R2](../qa/022-shared-core-review-r2.md): **FAIL/deliveryApproved=false**,
R1 resolvida (lint0/typecheck CLEAN0/CJS0+nove negativos), tooling26/29 por um único
guard de quatro exports em `compile-checked.mjs`. Nenhuma lane dependente, tgz,
SQL ou instalação foi iniciada. Brutos/R1/R2 preservados e cleanup confirmado.

Antes da escrita, o coordenador reconciliou a allowlist no desenho §12: acrescentar
somente o literal `./context` à igualdade fechada existente e cinco contraprovas de
metadados no loop tooling (context ausente, import/types errados, extra e wildcard).
Sem novo contrato, descriptor aprendido do candidato, mudança de flags, receipt,
bin ou ownership. Exceção pontual à preservação anterior de compile-checked, não
autorização para refatorá-lo. Autor não executou gates; correção ainda não aprovada.

Inputs R3: `evidence/022-composite-r3-freeze.json`,42 paths efetivos,
`5c5368ba2387afb845842aa6139ccb8760f1fe021b2e967f2be288a4f4d994af`;
inventário154 `9dc9a410cea99e0fd7747fb01714ecee6130f04c74130a49ca855e15e04f79c9`.
A preservação posterior deve excluir **13**, não12 paths autorizados da baseline110;
o novo path admitido é compile-checked, só nessa linha. Produção/pg/CLI/scopes e020
continuam byte-idênticos à entrega anterior. Nova rodada motivada por **finding**.

[QA R1](../qa/022-shared-core-review.md): **FAIL/deliveryApproved=false**,
lint1/três warnings e typecheck1/dois TS2345 locais no validator. Nenhuma lane
dependente, build/tgz ou recurso SQL/install executado; freeze e deps sem drift,
quatro grupos/scratch owned ausentes. Não é falha de isolamento demonstrada.

Coordenador corrigiu somente testes: ramos discriminados separados/observação
narrowed diretamente; `void` em dois acessos de API privada negativos; alias
type-only CJS exportado para preservar seu uso e os três bounds negativos.
Nenhum expect-error removido, flag relaxada ou código de produção alterado.
Nova QA é motivada por **finding**, não repetição sem mudança. Inputs efetivos R2
em `evidence/022-composite-r2-freeze.json`:41 paths, SHA256
`70a9aa6d17d0bec8f670fb2317e818779628735e678ca7570b1b105b3ea8800c`;
inventário154 `ee262a50321b722c7132317057027c29f6577df23b28ab0bd3f36f7097180d67`.
Os brutos R1 e seu manifesto original permanecem intactos. Nenhum gate foi
executado pelo autor para autoaprovar as correções.

O bloqueio ambiental abaixo foi resolvido: imagens18.6 Alpine/Bookworm recuperadas
pelos **digests exatos**, sem mudar pin/harness. Evidência:
`evidence/022-images-recovery/result.json`. Cache de imagens e instalação dev são
estado local intencional; scratch do provisionamento foi removido e conferido.

**B3-R R6: compiler0/runtime0**, PostgreSQL18.6 real, role restrita, nos modos
`prepare:true` e `false`. Brutos, argv, hashes e cleanup:
`evidence/022-b3-runtime-r6/{result,runtime-facts}.json` e logs adjacentes. Foram
medidas26 transações, autorização independente, negações antes da transação,
preflight/LOCAL/ACK SELECT na mesma conexão, A/B, CRUD/raw/prepared, savepoints de
dois níveis, rollback, erro SQL capturado, COMMIT diferido rejeitado e reconexão.
Os quatro OIDs alterados **pelo Drizzle** e valores temporais foram observados.
`execute()` RC.5 usa statement sem nome; com `prepare:false` global o catálogo
permaneceu sem statements nomeados, inclusive no builder com `prepare(...)`.

Limites: ACK individual BEGIN/COMMIT/ROLLBACK **opaco**; janela lost-ACK não medida.
Falha de COMMIT não promete rollback. A prova focal não entrega adapter postgres.js,
suporte geral, CommonJS runtime ou freeze do core. Dois pools encerrados, sessões
owned ausentes e container/network/scratch/grupos removidos e conferidos na execução.

Retidas as provas helper6/6, ESM/CJS native0 e18 negativos individuais pós-patch;
não foram repetidas para superar ausência de imagem. FAIL original TS2344 intacto.
Histórico de continuidade, preservado em diretórios separados:

| Execução | Motivo / resultado |
| --- | --- |
| Retomada Dev | Falha do harness `subscription_sharing_usage_limit_exceeded` antes do trabalho; sem finding do produto |
| R3 | Falha própria: assets SQL/TS não emitidos não foram copiados; compiler0/runtime1, cleanup completo |
| R4 | Oracle incorreto de nome de statement em `execute()`; corrigido pelo código público RC.5/postgres4, sem mudar isolamento |
| R5 | Falha própria: comparação de brand Proxy/plain nos mapas públicos; comparar entradas/identidades, não brand |
| R6 | Mesmo collector saneado, após correção do oracle: compiler0/runtime0 e cleanup completo |

**Composição B0/B1/B2/B4/B5 authored, sem QA global nem freeze final.** Runtime/Nest e
distribuição encerraram seus writers com allowlists exclusivas no ledger. O
coordenador acrescentou ao corpus SQL/contextual existente a prova recurso→pg,
com igualdade antes da query, reautorização suspensa por barreira causal, mudança
A→B e revogação. Essa prova nova está **authored, ainda não executada**.
O executor `pg`, scopes/config/values e CLI permanecem fora da allowlist.

Conferência estática do coordenador nesta continuidade: **98 arquivos protegidos**
do inventário `evidence/022-before-code.json` permanecem byte-idênticos, excluídos
somente os12 paths de alteração admitida. Inclui executor/lease/transaction pg,
scopes/config/values, CLI, compile-checked/run-example e helper/teste020. Fontes
Nest main aprovadas continuam nos dois hashes de origem registrados, sem escrita.
Essa conferência não substitui snapshot/receipt fresco ou QA depois da autoria.

### Autoria B0/B1/B2/B5 recebida

15 arquivos entregues pelo Dev, hashes individuais e agregado conferidos pelo
coordenador: `afae02058654b0f15e41ed950f32857466892504ea1027b932415b3d0a7542aa`
(SHA256 do mapa JSON canônico ordenado `path→sha256`). Inclui quatro fontes
`src/context/{index,runtime-contracts,runtime,scope-equality}.ts`, erro mismatch,
`src/nest/{module,registration}.ts`, teste Nest da main e sete testes/contratos novos
listados na story. Sem qualquer gate/compiler/install nesta execução. O writer
encerrou sua frente; **authored não significa QA aprovada**.

Nesta composição, o registro Nest permanece privado e os delegates `pg` concretos.
Factories `/context` reutilizam scopes/captura existentes e não expõem settings.
Testes escritos cobrem autorização, lifetime, mutação, hostile inputs/worker,
igualdade, mistura de registros privados e wrappers best-effort. A falha própria
de sintaxe do coletor de hashes foi corrigida sem repetir teste. Nenhum recurso
foi criado.

### Autoria B4 e integração instalada recebidas

13 arquivos B4 recebidos/conferidos, agregado
`1c4b78936f34368e9ea6427cc6a4e5a10e574b1c5aea10b024f871caf4205195` antes do delta
SQL instalado do coordenador. Descriptor independente fixa cinco subpaths e
closures JS/d.ts; dois helpers vinculados a snapshot/authority/oracle fechado.
Mesma core-only contém runtime, dez negativos individuais, closure e negações de
imports internos. Não houve compiler/teste/install/SQL nessa autoria.

O coordenador adicionou `resource-sql-equality` ao worker instalado e respectivos
schema/validator/contraprovas: agora18 cenários contextuais (17 preservados),
quatro autorizações recurso e quatro DB, duas queries A/B compatíveis, uma mudança
A→B e uma revogação durante authorizer suspenso, queries protegidas0 nas duas
negações. O DB desse caso é obtido pelo token Nest real do pacote instalado, não
mock; prova **authored, execução ainda pendente**. Oracle admin e cleanup continuam
do harness existente. Três arquivos B4 receberam somente esse delta posterior.

### Candidato para QA independente

Writers encerrados. Story transicionada InProgress→Review, após conferência do
estado; ACs continuam unchecked até aceite. Manifesto
`evidence/022-composite-r1-freeze.json`: **41 inputs explícitos**,
`4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`;
inventário de154 paths de fonte/fixture/config:
`22654dc3e9afd424bda7bcdfd703b75145d8f8be99beee2dbe8d795ee848f92b`.
É bloqueio de escrita para a revisão, **não congelamento aprovado dos contratos**.
QA deve gerar snapshot/receipts atuais, gates comuns uma vez e SQL/contextual/HTTP,
consumidor+exemplo no mesmo tgz novo. Não reaproveitar receipt020 ou novo nome para
provas B3 antigas; retenção exige análise explícita dos inputs pertinentes.

Documentação consultada/reutilizada: DrizzleRC.5 release/transactions via
grounded-docs e código local, postgres4.1.0 README/types, Nest12.3.3 providers/
lifecycle, Node26.13.0 e TS7.0.2. Docs rolling não certificam suporte dos pins.
Memória consultada: **sim** — decisões e guardas de distribuição014, autorização
do core e provas focais existentes. Sem nova escrita de memória ou claim de handoff.

## Histórico — primeira entrega parcial e bloqueio de imagens

**Authored, pending QA; preparação B0–B5 não concluída e não pronta para QA global.**
O patch mínimo autorizado foi implementado/aplicado e o B3-T completo medido:
ESM e CJS **native0**, zero diagnósticos, nove negativos individuais por módulo
com erro local próprio e retorno a native0. Isso não é aprovação do core composto,
suporte runtime CommonJS, suporte geral postgres.js ou aprovação QA.

**STOP operacional:** B3-R não passou do preflight. O daemon Docker Desktop29.6.1
respondeu `No such image` para `postgres:18.6-alpine` e
`postgres:18.6-bookworm`. A coleta posterior `image ls --all --no-trunc --digests`
confirmou ausência também dos dois IDs exatos do harness. Isso diverge da captura
anterior `022-local-prerequisites.json`, preservada. Não foi executado pull,
substituição de imagem/pin, retag, alteração do harness ou recurso remoto.
Nenhum cenário SQL/RLS, prepare, falha, savepoint ou COMMIT foi medido nesta rodada.
Ausência de imagem é pré-requisito ambiental, **não finding de isolamento do produto**.

Sem viabilidade B3-R, a condição para compor B0/B1/B2/B4/B5 não foi satisfeita.
Não foram copiados deltas da main nem editados runtime core, Nest, executor pg,
CLI, scopes/config/values, checker/snapshot ou receipt pipeline. O corpus B3-R
está apenas authored e compilado focalmente, não aprovado nem executado contra PG.

## Arquivos authored nesta execução

Paths relativos ao root; hashes SHA256 congelados em
`evidence/022-b3-patched/authored-hashes.json`:

| Arquivo | SHA256 |
| --- | --- |
| `package-lock.json` | `96b56a175b9cf60d438bb43e430d5ed4337ca772f6427b96858e97737fbe05d4` |
| `packages/tenancy/package.json` | `08cf0ace6093d819d1bc6352d92a74b262555fd086cb4fe156dd8510471120bc` |
| `packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs` | `198f4a7be23ca54e97d154f8798e1706bd84d21517176f47a135451ffc0eca34` |
| `packages/tenancy/scripts/drizzle-rc5-postgres-js-types-patch.test.mjs` | `3bf3b3c97b64f09c62915b238bef0156436898969b4aeeb34bddd5ee63d761a4` |
| `packages/tenancy/tests/postgres-js-feasibility.types.ts` | `18709ffbf1d6c70d232632bf0de09005a14369cc8920b5c2d7ce17c695eacef4` |
| `packages/tenancy/tests/postgres-js-feasibility.types.cts` | `c3fb5f5d585c52d0df898c782e44e45a69b8d29cafbc3ac5bf1dcede30e374ae` |
| `packages/tenancy/tsconfig.postgres-js-probe.json` | `1b5404b5a457b496d8a0a3b9117e3282d6a1297cc5d9823f11ef71def07c687b` |
| `packages/tenancy/tsconfig.postgres-js-probe-cjs.json` | `8057c82df71f16d1c7662ba8dabafba935c0e3f16f6a2cef11a59d74a22e44b5` |
| `packages/tenancy/tests/postgres-js-feasibility.integration.ts` | `e9107324063b91553b0315a5d4d561ed92899c7fab19a46c1f53a787415cf7ac` |
| `packages/tenancy/tests/support/postgres-js-feasibility.ts` | `48535b8e4470f990a4f7ff738e051bb27daef86d70ecc9f95fe4430e33a1b50d` |

Este relatório é o décimo primeiro arquivo authored, além dos brutos ignorados
retidos no diretório de evidência abaixo. Story/ADR/desenho/ledger não foram editados.
As mudanças prévias de020/021 e documentação não pertencem a esta execução.

Manifest recebeu somente dev pin `postgres:4.1.0`, files3 e novo teste focal no
script tooling. Lock recebeu somente o pacote/pin correspondente. Os peers não
mudaram. **Pack wiring ainda pendente:** os inspectors/authority/snapshot continuam
sem a extensão022; adicionar o helper a files não afirma distribuição validada.
Lane B3-R ainda não foi conectada ao supervisor/root scripts; a execução focal
usou emissão dedicada owned, não o runner global nem receipt de outro snapshot.

## Execuções e motivos

Brutos: `docs/implementation/evidence/022-b3-patched/`.

1. **Install autorizado:** Node26.13.0, npm11.20.0,
   `npm install --engine-strict --no-audit --no-fund`, normal, exit0. HOME/cache/
   npmrc/TMPDIR fechados e owned; sem ignore-scripts. Scratch removido por identidade,
   ausência verificada em `install.json`; instalação workspace permanece intencional.
2. **Teste focal do helper novo, uma vez:**
   `node --test packages/tenancy/scripts/drizzle-rc5-postgres-js-types-patch.test.mjs`,
   native0,6/6. Pre/postimages literais independentes, idempotência/read-only,
   integridade/driver ausente ou diferente, partial/witness/duplicate, links/FD race,
   staging/rename/write faults, rollback/cleanup e lease compartilhada020.
   Resíduos injetados foram preservados pelo helper e removidos apenas pelo dono
   da fixture; fixtures completas removidas com verificação de ausência.
3. **Aplicação explícita:**020 inspect PATCHED;022 inspect PRISTINE→apply→inspect
   PATCHED. Receita canônica
   `de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`.
   Inventário completo Drizzle antes/depois em `drizzle-before.json`/
   `drizzle-after.json`: **somente dois targets** mudaram, +17 bytes cada;
   witnesses intactos e lease ausente. Pre/postimages completos retidos.
4. **B3-T pós-correção autorizada**, não replay do FAIL original:
   `node node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.postgres-js-probe.json --noEmit --pretty false --locale en --listFiles`
   e equivalente `tsconfig.postgres-js-probe-cjs.json`, native0 ambos; showConfig
   separado. `strict:true`, EOPT:true, skipLibCheck:false, noEmitOnError:true e
   NodeNext preservados. `session.d.ts`/`.d.cts` alcançados nos respectivos grafos,
   hashes pós-patch exatos. `type-runs.json`, `type-proof.json`, grafos/hash e brutos
   retidos. Nada equivale a `npm run typecheck` global.
5. **18 negativos individuais**, em cópia owned: retirar/restaurar uma diretiva
   de cada vez; cada retirada native1 com exatamente um diagnóstico local, nenhum
   de dependência. Dois checks finais restaurados native0. `negative-runs.json`
   identifica IDs/diagnósticos/commands/grupos vazios e scratch ausente; corpus
   original não foi mutado. Negativos015–020 preservados.
6. **Emissão B3-R tentativa1 — falha própria de instrumentação:** config em scratch
   não tinha resolução de `@types/node` disponível antes do compiler; TS2688,
   native1, sem execução runtime. Brutos `runtime-compile.*` e `runtime-run.json`
   preservados. Não é finding de API nem justificativa para relaxar flags.
7. **Tentativa2 — correção dessa falha própria**, sem mudança de fonte/flags:
   link de resolução em scratch preparado antes de compilar. Compiler focal
   native0, mesmo rigor; emissão somente da closure do input B3-R para scratch.
   Runtime native1 **no preflight de imagem**, sem aquisição; fixture reportou
   container/network ausentes, grupo vazio e scratch ausente. Brutos
   `runtime-r2-*`; não repetir SQL inexistente nem rotular como PASS.
8. **Diagnóstico ambiental read-only:** inspect dos dois tags falhou; inventário
   Docker posterior confirmou ambos IDs ausentes. `docker-local-images.*` retém
   comando/native0/lista, não cria recursos. Não houve outra tentativa runtime.

Nenhum lint, checker global, tooling global, units globais, build global,
SQL/HTTP/consumer/example ou publicação executado pelo autor. Sem commit, merge,
push, PR, subagentes, alteração de recursos remotos ou receipts inventados.

## Preservação e cleanup

`preservation.json`: **110/110 arquivos da baseline022 inalterados**, incluindo
executor/lease/transaction pg, CLI, todos os scopes/config/values, tooling014,
teste015 `context-runtime.test.ts` e helper/teste020. Helper020 continua SHA256
`5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`;
sua receita e oito postimages não mudaram. Nenhuma cópia da main foi realizada.

Scratch install, fixtures helper, cópia de negativos e duas emissões runtime
removidos por ownership identificado; ausência verificada. Não houve container,
network, volume ou sessão SQL criados: preflight falhou antes de acquire.
O subprocesso runtime e os grupos dos negativos ficaram vazios. A instalação
normal e os dois patches workspace são estado local intencional, não resíduos.
O FAIL original `evidence/022-b3-types/` permanece intocado.

## Histórico — continuidade necessária após a primeira entrega

Coordenador deve reconciliar o provisionamento **local das imagens exatas** com
os pins atuais e autorização pertinente, sem substituir versão/digest ou alterar
harness para contornar a ausência. Depois retomar B3-R; não repetir B3-T/helper
sem mudança pertinente dos inputs. O corpus runtime ainda precisa comprovar todas
as oracles, incluindo igualdade/divergência canônica e captura sem mutações extras;
não tratar código authored como evidência. Somente B3-R viável libera composição,
pack wiring completo e futura QA independente única do snapshot final.

**Memória consultada: sim** — resumo validado do coordenador reaproveitado.
Briefing/handoff consultados nesta execução retornaram `default/scratch`
(`default_after_mismatch`), incompatível com a worktree; nenhum handoff desse
escopo foi consumido e nenhuma escrita de memória foi feita.
Grounded-docs reutilizado da tarefa para Drizzle RC.5 transactions, Nest12.3.3
custom providers/lifecycle e postgres4.1.0 README/types; typings4.1.0 foram relidos
via MCP para opções/RowList/stats usados no novo probe. Código instalado RC.5 e
TS7.0.2 foram verificados; docs rolling não equivalem a suporte desses pins.
