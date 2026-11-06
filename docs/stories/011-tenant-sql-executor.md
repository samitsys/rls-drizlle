---
story_id: "011"
depends_on: ["009", "010"]
readiness_scope: "GO_PG_OWNED_IMPLEMENTATION"
apply_requires: ["ADR0008-and-pg-owned-design-FINAL-hashes", "coordinator-owner-dispatch", "current-baseline-hashes-and-absence"]
runtime_requires: ["Dev-and-Test-FINAL-combined-freeze", "combined-full-graph-native-admission", "frozen-child-and-reviewed-owned-IO-instrument", "independent-runtime-executor", "owned-pg18.6-closed-oracles-cleanup"]
completion_blockers: []
historical_staged_requires: ["architect-011-FINAL-handoff", "coordinator-dispatch", "frozen-contract-snapshot-hashes"]
historical_upstream_readiness_scope: "UPSTREAMSPIKE_ONCE"
historical_upstream_requires: ["coordinator-dispatch", "frozen-reviewed-010-helper-copy", "native-tsc0-pg-only-helpers", "owned-loopback-proxy-and-fixture"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["postgres-g4-matrix", "lease-fault-injection", "strict-public-types"]
---

# 011 — Executor tenant-aware e provas SQL G4

## Status

Done

**Review → Done pelo coordenador (05/11/2026), por autorização expressa do QA
independente:** [`QA-B final`](../qa/011-pg-owned-availability-signals-validation.md),
JSON SHA-256 `69888c85156c61616414c835a1fc43bbb2994c59b948a8cddd19cae16cfd72a4`,
consolidou AC1–6 com `PASS_SCOPED_QA_B` e nenhum finding aberto. Freeze final14
`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`
reconferido no fechamento; File List e checklist reconciliados sem novo gate.

Suite501/501 PASS; SQL21 IDs/47 markers; handoff MAX1/MAX2 COMPLETE; dez cenários
nativos exit0; healthy/fault exit0 e SIGINT130/SIGTERM143 com drain/cleanup. G4 é
aceito **no recorte da011**, sem waiver. Exits1/`complete:false` das lanes parciais
permanecem históricos verdadeiros. Sinais fizeram COMMIT real, não cancelamento
SQL. G3 segue native1/exatas7/zero novas, **não tsc PASS**. Nest012, G5, pacote
instalado e compatibilidade geral ainda não aprovados. As notas PENDING abaixo
registram etapas anteriores; este fechamento é o estado vigente.

**InProgress → Review pelo coordenador (05/11/2026):** Dev6 e Test8 FINAL
entregues, 14 fontes conferidos no root. Freeze combinado
`c185d79391d4561b054f1cb3ae7ca8efd2a093922ed74621e0747546c95177b4`
(pares `[path,sha256]` ordenados, JSON compacto UTF-8 sem newline). Produção
`f425510d…f40f3fe`; testes `da3b8a03…8723d0c`. São 56 grupos autorados, não PASS.
QA independente recebe revisão/gates e matriz SQL; parent nativo recebe autoria
separada, sem execução antes de review/admissão. AC3 integral e G4/G5 pendentes.

**Evidências vigentes do freeze `0f400f31…f428299`:**
[`QA O09/M06`](../qa/011-pg-owned-unit-delta-review.md) fechou os dois findings,
com lint0/zero warnings, tipos native1/exatas7/zero novas (não tsc PASS), suite
501/501 PASS e SQL21 IDs/47 markers no recorte parcial. O
[`QA handoff`](../qa/011-pg-owned-handoff-validation.md), evidência
`18ec6401…cb807f0`, confirmou MAX1 RECHECKOUT/MAX2 DISPATCHER COMPLETE, sem findings,
com cleanup próprio. AC3 nativo, disponibilidade sem handler externo, sinais e
aceite global de QA-B continuam pendentes; não é Done nem suporte comprovado.

**Atualização nativa posterior:**
[`QA layout/nativo`](../qa/011-pg-owned-native-layout-delta-validation.md), JSON
`b74293c9…0b97543`, validou os dez cenários no mesmo freeze: rollback root/savepoint,
RELEASE falho, combo de secundários e COMMIT saudável/incerto/tag ROLLBACK. Admissão
integral, dez exits0, identidades/ordem em RAM com wire/oracles18/19 e cleanup próprio
confirmados, sem finding novo. O blocker instrumental de layout foi fechado.
Disponibilidade sem handler externo, sinais reais e consolidação QA-B ainda pendem;
G3 continua exceção exata, G5 e compatibilidade/distribuição não aprovados.

**Vigente — 05/11/2026: GO_PG_OWNED_IMPLEMENTATION**, conforme prontidão abaixo.
Status mantido, sem nova transição. A autorização humana **“implemente”** inclui a
revisão deliberada de contrato do ADR0008; não é waiver nem pedido de nova decisão.
As transições/reviews/impedimentos Drizzle-owned abaixo são histórico preservado,
nunca condição para repetir pesquisa antiga ou aprovar o novo executor.

### Transições anteriores — histórico Drizzle-owned

**Ready → InProgress pelo coordenador:** aplicação dos cinco fontes de produção
autorizada após os dois handoffs FINAL favoráveis: observerv2
[`011-active-client-error-fix-review.md`](../qa/011-active-client-error-fix-review.md)
e overlayTestV4 [`011-overlay-v4-review.md`](../qa/011-overlay-v4-review.md).
Conferência de baselines/hunks pelo owner continua obrigatória; testes novos do
observer são autoria separada, não autorização de escrita concorrente no checkout.
Gates/runtime exigem grafo combinado admitido e executor independente. AC3 original
permanece BLOCKED no ramo do secundário oculto, sem aceite humano ou G4/Done.

**Draft → Ready por PO para implementar e provar o produto, com AC3 aberto.**
009/010 Done e base QA-A aceita sob sete tuplas foram conferidos; não é novo G3 PASS.
Ready não aprova candidatas, não fecha AC3/QA-B/Done e não autoriza apply incondicional.
Reviews FINAL do observer/testes, reconciliação, hashes, autorização e admissão nativa
do grafo combinado continuam barreiras explícitas abaixo; não esperar CLI/HTTP/DI012.
As liberações staged/upstream anteriores ficam históricas, não são gates adicionais.

## Story / Executor Assignment

Como consumidor, quero executar trabalho Drizzle em transação explicitamente
autorizada, para que o GUC LOCAL e as policies reais delimitem o tenant sem facade
que esconda escapes. Executor `@dev`, QA independente; etapas 4–5, U05/U09 SQL,
F02–F06/F14. Dependências009/010 agora Done; seguir o handoff/reviews e gates abaixo.

Objetivo vigente: cumprir integralmente AC3 controlando BEGIN/COMMIT/ROLLBACK e
savepoints por `pg` público, com queries Drizzle nativas tipadas na mesma conexão.
Callback recebe `TenantTransaction<R>` próprio, não `NodePgTransaction`: query view
em `tx.db`, `transaction(work)` serial e `rollback()`, conforme ADR0008. Mantêm-se
autorização, isolamento, capacidades de query/resultado e ownership do Pool; não se
promete compatibilidade incidental com todos os membros de uma transação do ORM.

## Contexto e fontes

- **Vigentes:** [ADR0008](../decisions/0008-pg-owned-transactions.md),
  [desenho pg-owned completo](../implementation/011-pg-owned-transaction-design.md)
  e [adendo da arquitetura](../architecture.md#decisão-vigente011--lifecycle-pg-owned).
  Supersedem pontualmente lifecycle/API antigos, não seus históricos nem AC3.
- [Plano de waves](../planning/integrated-execution-waves.md), §§3–6: 013 pode
  desenvolver CLI em paralelo, sem editar estes arquivos, exports ou manifests.
- [Arquitetura, §§4–7](../architecture.md): unidade transacional explícita,
  autorização, preflight, lease externo, nesting/lifetime e limites de ameaça.
- [Verificação, §3](../planning/verification-strategy.md): AUTH/CTX/SQL/TX/ROLE/CACHE;
  [corpus 005](../testing/verification-corpus.json) como especificação, não teste executado.
- [009](009-integrated-bootstrap-types.md): API/inferência, gate exato e emissão;
  [010](010-rls-fixtures-host-pg.md): fixtures reais/oracle/host pg, não executor.
- [ADR 0005](../decisions/0005-g3-known-types-waiver.md): G4 sem waiver; defeitos
  históricos do adapter 0.45.4 não são presumidos na RC.5.
- [ADR0007](../decisions/0007-g3-four-ts2420-waiver.md): conjunto exato de sete tuplas
  de G3, sem aprovação integral; feedback staged é noEmit, não emissão sob waiver.
- [Desenho FINAL011, §5](../implementation/011-executor-contract-design.md): inspeção
  RC.5 captura `rollbackError` localmente e relança primário; runtime ainda não provado.
- [QA-A delta FINAL](../qa/009-010-lint-delta-review.md): base aceita sob waiver;
  [JSON](../qa/evidence/009-010-lint-delta-review.json) SHA-256
  `5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
- [Observer011 v2 FINAL](../implementation/011-active-client-error-fix.md) e
  [Test011 V4 FINAL](../implementation/011-setter-fault-test-candidate.md): fontes
  congeladas; os dois reviews independentes FINAL foram recebidos. Produção aplicada;
  TestV4 executado somente em snapshot privado, com resultado parcial abaixo.

## Prontidão vigente — GO_PG_OWNED_IMPLEMENTATION

PO conferiu alinhamento com o gold standard do desenho§9 e as capacidades AC1–6:
nenhuma incompatibilidade documental bloqueante identificada. Implementação,
inferência real e prova nativa continuam pendentes, não são pré-condição fictícia
para começar a implementar. 009/010/013 **Done**; 011 **InProgress**, 012/014 **Draft**.
DAG de entrega preservado; não reabrir Done nem liberar integração012/014.

FINALs lidos integralmente e identificados por SHA-256:
- ADR0008: `5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`.
- Desenho011: `9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`.
- Arquitetura: `489ff0a29a0909974c6515aa731363d0ff5f735d5c179cde00a0c62d41fd31c1`.

**GO de escrita real no root após despacho do coordenador:** Dev6 e Test8 em
paralelo, exclusivamente nos paths disjuntos da File List vigente. Não há obrigação
de manter tudo staged nem de aguardar outro SM/Architect/aceite humano. Cada owner
reconfere baseline/hunks ou ausência incluindo symlink antes de escrever; divergência
exige rebase coordenado, nunca overwrite. Core, helpers010/oracle18, pipeline009,
manifests/locks/configs, CLI013 Done e fontes012/014 permanecem read-only.

Baselines atuais conferidos, todos sob `packages/tenancy/`:

| Target existente | SHA-256 |
| --- | --- |
| `src/drizzle/executor.ts` | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` |
| `src/drizzle/lease.ts` | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` |
| `src/drizzle/contracts.ts` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` |
| `src/drizzle/index.ts` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` |
| `src/errors.ts` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` |
| `tests/executor-contract.types.ts` — ownership Test nesta revisão | `1f4c3826e439ca1162da501e0be5ca6bd052c3ac69c4c671ea7ee0af6c7609b9` |

Os cinco fontes aplicados são o manifest histórico `b1d00b5d…875d6ab` do desenho§1.
Novo `src/drizzle/transaction.ts` e os outros sete paths Test estão **ausentes**.
Reconstruir os cinco Test anteriores dos FINALs em camadas do desenho§1, preservando
settlement26, setter/seleção15 e handoff-oracle; não copiar WIP ou output stale.
Resultados b1d00/26units/SQL20/handoff2 preservam oracles/bugs/corpus, **não validam
o novo produto**. Não repetir o spike upstream suficiente nem OLD só por relatório.

Dev implementa contratos públicos§2 e seam privado§3: manager `transaction.ts`,
health callback e `transactionErrors` opcional; comandos pg fechados e aguardados,
savepoints com taint/drain e collector único **após release/cleanup**. Não delegar
lifecycle ao Drizzle, nem usar novo driver/patch/shim/internals/any/cast de tx fake.
COMMIT incerto rejeita/descarta sem retry ou rollback fabricado; handles retidos
continuam sem revogação/sandbox. Cinco opções de instalação e três opções root
permanecem; sem snapshot, nested options ou API auth/cancelamento nova.

Test pode autorar imediatamente contra os contratos type-only FINAL públicos e
privados, sem ler produção WIP nem fabricar runtime para imports. Compilação/emissão
e execução aguardam Dev FINAL + Test FINAL e freeze integral; contrato type-only
não é prova. Migrar positivos009 e o callback negativo para `({ db: tx }, tenant)`,
sem alterar as **16 directives negative=, statements, espaços/colunas ou oracles**;
scripts009 permanecem read-only. Novos negativos só no arquivo011 de implementação.
Preservar/adaptar26 controles do lease,20 IDs G4+handoff2 e acrescentar testes do
manager e AC3 root/savepoint nativo; não apagar capacidade para fingir retrocompatibilidade.

**AC3 integral, sem waiver:** o antigo bloqueio de secundário oculto passa a
**prova nativa pg-owned obrigatória PENDING**, não a resolvido. Root P+ROLLBACK R,
child P+ROLLBACK TO R, RELEASE falho/taint, drain, COMMIT incerto/tag ROLLBACK e
combos devem conservar causas realmente aguardadas, ordem/identidade e cleanup.
Parent MJS I/O será adaptação mínima de archives aceitos em despacho próprio,
produção read-only/child FINAL admitido; não criar supervisor/helper/admin novo
nem compartilhar ownership do instrumento. ReasonKind antigo não prova AC3.

Gates e runtime são do QA independente após freeze, uma rodada por mudança; autores
não duplicam gates. Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1, strict/EOPT e
skipLibCheck:false intactos; G3 exact7/native1 **não TSC PASS**, G4/G5 sem waiver.
Provas novas/sinais/oracle/backend/cleanup seguem desenho§11; falha preserva raw e
gera finding concreto, não skip/todo. Coordenador é único escritor do registro.
Esta preparação termina no GO; nenhum source/test/gate/DB/install/MCP midtask/spawn
executado aqui. Memória do prompt e FINALs reaproveitada, sem autoaprovação QA.

### Reconciliação operacional — evidências recebidas (histórico Drizzle-owned)

- [Aplicação dos cinco fontes](../implementation/011-integrated-executor.md):
  igualdade exata com manifest `b1d00b5d…875d6ab`; `/drizzle` exporta a factory real.
  Testes011 ainda não aplicados. O autor não repetiu gates.
- [Primeira lane SQL](../implementation/011-native-sql-execution.md), JSON
  `0bbc2089122bfa1120ea4066dd5aa3bdb79200132c495aa0b0b47a1e81d2abfd`:
  admissão full1/target1/emitter2/wrapper0, runtime1; quatro IDs AUTH/CTX concluídos,
  setter interrompido com `PRIVATE_FAILURE`, quinze IDs não alcançados. Cleanup
  confirmado pelo executor; não é G4. SQLSTATE/causa do setter não foram retidos:
  lacuna de instrumentação, não defeito de produção demonstrado.
- [Overlay observer](../implementation/011-observer-test-candidate.md): 25 grupos
  unitários e child nativo autorados, manifest `6f5a68c9…05bbd1`, noEmit native1/
  sete tuplas exatas; sem execução. Parent OLD/NEW ainda em autoria separada.

**Resultados posteriores recebidos, sem reescrever os históricos acima:**

- [Validação O12](../qa/011-observer-settlement-validation.md), JSON
  `e3829d685a2be71fb509c95cc830fff6b7c940b0488308cfd133b9467d405a50`:
  única suite **26/26 PASS**, TEST011-OBS-01 fechado no manifest1c2563b7.
- [Setter corrigido e seleção15](../implementation/011-setter-and-remaining15-validation.md),
  JSON `2908516123adcc44457cb60ea3ea7566e2796c5c2ec04d6e01da57e7ee72286b`:
  causa42602 confirmada; expectativa de params corrigida para o default privado do
  pin, sem alterar produção. Setter/B/backend/oracles concluídos, depois41 markers/
  15IDs e nove witnesses de descarte; uma admissão, dois modos parciais, cleanup
  confirmado. Os quatro AUTH/CTX históricos não foram repetidos; agregação por
  corpo/hash está em auditoria independente, não é G4 PASS.
- [Contraprova nativa OLD/NEW](../qa/011-active-client-native-delta-validation.md),
  JSON `4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d`:
  dois controles healthy válidos, OLD fatal após CUT entre queries e NEW aguardando
  callback, rejeitando e descartando uma vez, sem COMMIT. Backend/oracle por caso
  confirmados antes de teardown; cleanup completo. NATIVE-PARENT-01/02 resolvidos.
  Contraprova do HIGH aceita **somente nesse cenário e manifestb1d00**, não como
  garantia universal de disponibilidade ou solução para o rollback oculto.

- [Handoff saudável MAX1/MAX2](../qa/011-active-client-handoff-delta-validation.md),
  JSON `1c20a3945712dc6154161271379a34cf8b57cccf0ca0854d171b1716c1347186`:
  dois casos concluídos, TEST011-HANDOFF-01 fechado no manifest583c2f86; baseline
  exato de listeners, recheckout e dispatcher confirmados no escopo testado.
- [Auditoria independente da matriz](../qa/011-sql-matrix-review.md), JSON
  `235876ca4c55c38d4d52cced6ad51b7e4e4d48634fb8d277b9bbc9a1bef34fed`:
  agregação aceita por corpo/hash: **20 IDs / 46 markers**. Não são46 testes TAP,
  nem execução global exit0; os exits parciais1/1/1 permanecem. Nenhum finding novo.

Todas as frentes despachadas concluíram com cleanup. A decisão humana sobre AC3
oculto continua **não aceita**: seu ajuste não é inferido das provas acima. Freeze/
apply dos testes, sinais do produto e gates integrados/QA-B final continuam por
validar; G4/G5 e Done não estão aprovados. Nenhuma evidência acima autoriza repetir
testes somente para gerar relatórios.

## Prontidão anterior — integração e provas parciais reais (histórico Drizzle-owned)

**GO de preparação/implementação, Ready**, sem nova etapa SM/Architect/PRD. Contrato
público FINAL e observer mantêm API; a base QA-A foi aceita e009/010 estão Done.
O aceite do delta cobre lint0,445unit,29MJS e build60; PG19 reutilizado por hash,
zero resíduos. Nenhum desses resultados comprova o executor novo, G4/G5 ou tipos
integrais: native1/exato7 continua visível.

**Risco de conclusão explícito:** AC3 original permanece obrigatório e **BLOCKED
no ramo nativo de erro secundário de ROLLBACK oculto**; o usuário não aceitou mudar
essa obrigação. Ready autoriza implementar/obter evidência do restante, não reduzir
AC3 a causas observáveis, aceitar falso sucesso ou dispensar RLS. QA-B final/Done e
G4 completo podem continuar BLOCKED por esse ramo até solução ou decisão humana
explícita. Não usar skip/todo verde nem mudar contrato, expected ou waiver para passar.

### Apply/executar após handoffs FINAL — sem nova rodada de planejamento

1. Receber **review independente FINAL favorável por hash** do delta observer v2,
   no futuro handoff `docs/qa/011-active-client-error-fix-review.md`/JSON, e do
   overlay/testes V4 conciliados nos novos records011-overlay-v4-review. **Não ler
   WIP**. Finding impeditivo aberto ou bytes diferentes bloqueiam o apply afetado;
   autoria/Ready não são o parecer dessas revisões. Revisão estática favorável
   tampouco prova disponibilidade runtime do observer.
2. Fixar produção v2 manifest
   `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`;
   baseTest v2 `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`
   + overlay V4 `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`.
   TestV4 foi checado com produção parent antiga: **reconciliar com v2/observedErrors
   opcional antes da admissão**, preservando14 grupos genéricos/21 negativos e
   controles antigos; setter/sinais/active-client continuam provas nativas pendentes.
   FINALV4 tem20 IDs SQL (19 originais + setter), não20 resultados executados.
3. Conferir baselines atuais, autorização do coordenador e ownership; aplicar
   hunks contextuais dos **cinco targets Dev e quatro Test disjuntos** listados
   abaixo, sem alteração de manifests/lock/pins/base/010/pipeline ou código alheio.
   Ausência inclui symlink/dangling. Divergência = parar/rebase revisado, não overwrite.
4. Nova checagem nativa **do grafo inteiro combinado**, não reuso do noEmit antigo:
   root atual completo src/tests/scripts/configs/deps/oracles aceitos + produção v2
   e TestV4 conciliados, todos os transitivos/negativos reais. É barreira de admissão
   de execução desta revisão e parte da rodada QA-B, não gate duplicado pelo autor.
   Pipeline009 inalterado, full1/target1/emitter2/wrapper0/exato7/zero novos, flags
   rigorosos/recibos/inventários íntegros; rejeição é BLOCKED, não reduzir grafo,
   editar verifier ou usar transpile/strip/noCheck/outputs stale.

Depois dos dois reviews FINAL favoráveis, **coordenador pode despachar imediatamente**
apply/freeze e executor runtime/QA-B independente do Dev. Se optar por executar a
revisão primeiro em snapshot privado completo (sem root apply), os mesmos reviews,
hashes/admissão/oracles/cleanup valem; não requer outra aprovação de planejamento.
Não depender de conclusão HTTP/CLI/DI-only012 nem consumir seus TMPs/recursos.

### Partição de apply e baselines conferidos nesta preparação

Dev: `src/drizzle/{executor,lease,index,contracts}.ts` e `src/errors.ts`, todos sob
`packages/tenancy/`. Executor/lease ausentes. Hashes atuais dos três existentes:

| Target sob packages/tenancy | Baseline SHA-256 |
| --- | --- |
| `src/drizzle/index.ts` | `f43c46af3d1709a819ebad97852b94d9103f1c6126a5319e9d466a83b1bc71bc` |
| `src/drizzle/contracts.ts` | `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3` |
| `src/errors.ts` | `1de5237f789f784159acb29859b973c2a9f77c52ae7138ccad8f62b862cda170` |

Test: `tests/sql-executor.test.ts`, `tests/sql-executor.integration.ts`,
`tests/support/sql-test-schema.ts`, `tests/executor-implementation.types.ts`.
Quatro targets originalmente ausentes, ausência deve ser reconferida no apply.
Os recibos/sourcebytes dos FINALs são provenance, não permissão de sobrescrever.

### Runtime novo, evidência parcial honesta e QA-B

Role efetiva runtime/PG18.6 real, fixtures/policies/oracle administrativo fechado
de18 tuplas inalterados; sem endpoint externo, admin genérico, Pool/ORM fake ou
prova RLS por seam genérico. Executar unidades do lease separadas da prova SQL e
contraprovas HIGH **OLD/NEW nativas**, com versões identificadas e filhos/recursos
owned isolados; OLD não volta a produto nem vira fallback. Se NEW falhar, preservar
finding e bloquear os claims afetados, sem máscara de client.error/unhandled error.
Exercitar o restante da matriz, inclusive setter/signals/descarte e savepoints,
com expectativas reais falsificáveis; não converter erro inesperado em tolerado.

Registrar resultado por caso/versão: casos comprovados, falhas e pendências/AC3
BLOCKED distintos. `complete:false`/exit não zero do ramo incompleto não é sucesso
global e não impede conservar evidência útil dos casos efetivamente executados.
Sem skip/todo artificial, `|| true`, fake de rollback ou aceitação humana inferida.

Após apply/freeze, **QA-B executa os gates comuns uma vez por mudança de código**;
autor do apply não os roda antes para duplicar a rodada. Reutilizar closures antigas
inalteradas somente por hash/proveniência qualificada (PG004/010 não é executor011),
sem atribuir resultado antigo ao código novo. Admitir runtime por recibo fresco do
snapshot/checkout usado; não copiar recibo entre árvores. Futuro rebase012/014 usa
v2 e getter privado opcional compatível, sem prometer consumer já validado.
Cleanup de Pools/clients/filhos/sinais/sockets e containers/redes/TMP por IDs owned
na mesma execução, verificação de ausência e erro primário+cleanup preservados.
Recursos PG de CLI/DI de outros executores não são fechados/compartilhados.

## Readiness staged anterior — histórico de autoria

**GO condicionado ao handoff FINAL do Architect** de
`docs/implementation/011-executor-contract-design.md`, com factory/API/seams privados
tipados ratificados e hashes do snapshot. **Não ler WIP** nem deduzir que o nome
candidato `createTenantDatabase` já está aprovado. Coordenador despacha após FINAL;
até esse handoff, NO-GO de autoria. Contratos/barrel atuais e core/helper010 são
inputs congelados/read-only, não transferência de ownership enquanto QA-A verifica.

Partição mínima: dois autores independentes, cada um em TMP owned diferente. Paths
abaixo são **alvos futuros**, escritos somente em cópias/candidatos no TMP, nunca
na árvore real nesta fase. Não há owner compartilhado entre autores:

### Dev — produção candidata somente no TMP

- `packages/tenancy/src/drizzle/executor.ts`
- `packages/tenancy/src/drizzle/lease.ts`
- `packages/tenancy/src/drizzle/index.ts`
- `packages/tenancy/src/drizzle/contracts.ts`
- `packages/tenancy/src/errors.ts`

### Test — testes candidatos somente no TMP

- `packages/tenancy/tests/sql-executor.test.ts`
- `packages/tenancy/tests/sql-executor.integration.ts`
- `packages/tenancy/tests/support/sql-test-schema.ts`
- `packages/tenancy/tests/executor-implementation.types.ts`

Test usa o contrato FINAL, não modifica produção nem cria executor placeholder para
fazer suite passar. Dev não edita testes do outro autor. Troca de candidatos somente
por handoff fechado/source bytes/hash; não ler TMP em escrita. Contratos/seams
insuficientes geram pedido concreto ao coordenador/Architect, não invenção PO ou cast.

**Feedback opcional de tipos, exclusivamente `--noEmit`:** snapshot físico isolado
de fontes/contratos/dependências reais e pins já instalados, Node26.13.0/TS7.0.2/
Drizzle1.0.0-rc.5 exato; herdar todos os flags base, strict/skipLibCheck:false/EOPT/
noEmitOnError:true. Sem install, patch/shim, relaxamento ou tipos frouxos. Preservar
argv/config/grafo/stdout/stderr/exit nativo e todos os diagnósticos. Com erro, somente
native exit1 com multiconjunto **exatamente as sete tuplas completas ADR0005/0007**,
zero novos/locais/TS2578/duplicatas/ausências, pode ser feedback sem bloqueio novo;
não chamar isso tsc PASS, gate global, G3 aprovado ou emissão admitida. Se realmente
limpo, registrar zero diagnósticos/exit0 sem inventar waiver aplicado. Novo erro
bloqueia o candidato afetado; não aceitar contagem/código/basename como identidade.
Se o grafo candidato ainda não compila por dependência staged ausente, registrar
feedback bloqueado/pendente; não inserir stub ou excluir o erro para acomodá-lo.

**Proibido para candidatos/biblioteca até base QA-A aceita + liberação correspondente:** emitir candidatos,
executar testes/runtime/SQL/DB, pack/tgz, usar outputs compartilhados, instalar ou
alterar manifests/lock/scripts/configs/src/tests/root do checkout. Helpers010,
guards/cancelamento/cleanup PG, pipeline009/sinais e sources013/012/014 são read-only
ou fora de escopo; não tentar corrigir sua implementação em paralelo. Novos candidatos
não integram o programa atual: isso **não** autoriza excluir inputs reais do checker
integrado para fingir gate verde. Não usar sentinelas/fakes como prova RLS/G4.

**Apply futuro continua NO-GO:** exige 009/010 Done, aceitação da base por QA-A,
transição Draft → Ready antes de implementação/apply, owner transferido e autorização
expressa de apply pelo coordenador. Conferir hashes atuais de todos os targets contra
baseline captured (inclusive ausência original de arquivo novo); aplicar hunks com
contexto somente se iguais. Divergência = parar/rebase revisado, nunca sobrescrever
trabalho alheio ou copiar candidato por cima. G4/QA-B posteriores continuam obrigatórios.

Cada autor conserva source bytes UTF-8, targetPath, baseline hash/ausência, hash do
candidato, diff contextual, inputs/pins/contrato FINAL, comandos/exits/diagnósticos e
pendências em seu JSON/relatório próprios. Evidência deve reconstruir os candidatos
após cleanup do TMP. Sem Git, não inventar commits; hashes identificam revisões.
Fechar/aguardar filhos do checker e remover somente TMP owned na mesma execução,
confirmando ausência; cleanup falho é falha, sem apagar evidência do erro primário.
Não publicar/manter código candidato disperso ou depender só de path TMP removido.

## Pesquisa upstream única — histórico de autorização UPSTREAMSPIKE_ONCE

**GO condicionado**, separado de autoria staged e do executor/G4: investigar
observabilidade do erro secundário na combinação real Node26.13.0 + pg pinado +
Drizzle1.0.0-rc.5 instalado. A inspeção FINAL011 identifica captura local do erro de
ROLLBACK e release upstream sem efeito para client emprestado; é hipótese fundamentada,
não reprodução. A autorização atual antecipa **apenas este spike upstream** à base
QA-A completa (o desenho mencionava spike posterior), sem dispensar essa barreira
para biblioteca/testes011. Não usar referência Prisma/0.45.4 como prova desta RC.

### Separação técnica e pré-condições

- Um run de pesquisa delimitado, com controle positivo e fault, despachado pelo
  coordenador. Usar harness010 **congelado**, COMPONENT_FIX_ACCEPTED e regressões
  independentes fornecidas; conferir hashes e materializar helpers/deps/SQL por
  cópias físicas próprias. Não ler WIP nem alterar helper/runner/fixtures010.
- Helpers host **pg-only** compilam com Node26.13.0/TS7.0.2, todos os flags da base
  copiada, strict/EOPT/noEmitOnError:true/skipLibCheck:false: **tsc nativo0 e zero
  diagnósticos antes de usar o JS emitido desses helpers**. Não usar runner raiz.
- O microprobe `.mjs` é código de pesquisa original, não TS apagado/transpile-only
  nem emissão de source da biblioteca/staged. Importa somente APIs públicas JS dos
  pacotes pg/Drizzle já instalados, pinados e identificados por hashes, em árvore
  isolada. Não instalar, construir produto, importar library/src/candidato/emissor,
  patchar driver/ORM ou acessar session/query internals. As sete tuplas aceitas
  continuam visíveis como risco conhecido de tipos: **não é suporte/tsc PASS Drizzle**,
  nem waiver adicional. Não relaxar config de helper ou gerar artifact de produto.

### Reprodução segura por transporte owned

Proxy é fixture I/O descartável de fault, não adapter/query proxy da biblioteca,
interceptor de método do driver ou alternativa de implementação para cumprir AC3.

1. Criar fixture nova pelo harness seguro; endpoint runtime derivado dela, role
   direta não privilegiada e oracle administrativo **fechado** separado. Proxy TCP
   novo em `127.0.0.1`, porta efêmera, encaminha exclusivamente esse endpoint owned;
   recusar qualquer alvo/porta de entrada externo/herdado. Não passar credencial
   admin ao probe nem criar SQL administrativo genérico.
2. Pool novo exclusivamente do experimento, por API pública, com config própria
   capturada/imutável e `query_timeout` explícito/finito, sem mutar Pool/config raiz
   ou infraestrutura compartilhada. Startup/auth são encaminhados opacos, sem logs
   de payload/password/DSN. Parser de framing tem limites de memória/tamanho/deadline,
   nenhum payload privado persistido, e não modifica frames.
3. Controle positivo: mesmo caminho runtime/proxy com passthrough normal de ROLLBACK,
   transação real com SELECT1/setting LOCAL parametrizado e, se suportado pela fixture
   fechada, canário próprio. Work lança **objeto primário literal conhecido**, com
   identidade comparada no catch; oracle fechado confere baseline/canário antes e
   depois. Sem work/callback da biblioteca ou AggregateError fabricado.
4. Fault: armar por barreira do work-throw e observar framing real. Reter **somente um
   frame FrontendQuery simples de ROLLBACK** reconhecido exatamente, após o primário;
   encaminhar os demais frames intactos. Manter esse frame retido além do
   `query_timeout` configurado para provocar falha do driver. Não usar sleep como
   oracle de ordering; timeout é mecanismo de fault, barreiras/eventos de frame
   comprovam a fronteira. Se houver TLS/extended protocol/frame não reconhecido ou
   ausência da fronteira, parar inconclusivo; não alargar interceptação nem consultar
   internals para forçar reprodução. Jamais drenar o ROLLBACK retido depois do timeout
   para reutilizar conexão possivelmente inconsistente; descartar o client do teste.
5. Registrar rejeição pública da transaction por identidade e campos efetivamente
   observados (`error`/`cause`/`errors` quando existentes), eventos públicos documentados
   de client/Pool, frame metadata mínima e tempos/timeout. Não inserir cause/errors,
   copiar erro esperado para o resultado, fabricar AggregateError ou monkey-patch.
   Ausência de evento público não prova ausência do fault. Se hold/timeout/erro
   secundário não forem comprováveis pelo circuito público, resultado inconclusivo;
   eventual controle adicional pg direto para validar o fault fica no mesmo run
   delimitado, identificado separadamente, sem virar loop de tentativa.

PoolClient emprestado tem lease do próprio teste: finally externo libera/descarta
exatamente uma vez conforme o cenário e fecha o Pool próprio. Isso não é o helper011
em execução nem prova de que a biblioteca cumpre AC3. Não acrescentar segundo
ROLLBACK manual ao caminho Drizzle para “recuperar” o erro ou inspecionar campos privados.

### Evidência, cleanup e limite de conclusão

Registrar controle/fault esperado versus observado, pré-condições/PID, versão e
hashes das fontes upstream/helper/probe, config pública efetiva sem segredos,
query_timeout, eventos/identidade do primário/causas realmente expostas, bytes do
probe reproduzíveis e comandos/UTC/exits/raw sanitizados. Oracle admin fechado antes/
depois verifica efeito real, não expected gerado do resultado filtrado. Não divulgar
auth/startup, SQL privado ou canários fora do perfil seguro de evidência.

Finally obrigatório no mesmo run cobre falha parcial/sinais: encerrar/aguardar
sockets nas duas pontas e frames retidos, server proxy, client/Pool próprios,
filhos/listeners, depois teardown dos IDs PG owned e TMP. Oracle pós-rollback só
após encerramento confirmado da conexão retida; se isso não puder ser comprovado,
registrar inconclusivo/falha de cleanup, não sucesso. Confirmar ausência de sockets,
portas/listeners/processos e containers/redes por ownership; cleanup falho preserva
primário e bloqueia completed. Sem instalar ou manter recursos externos.

**Nenhuma conclusão de G4/AC3/PASS de produto.** Se o secundário continuar oculto
por API pública, registrar blocker concreto e alternativas públicas a avaliar;
decisão humana só se a solução proposta mudar o contrato/invariante (por exemplo,
dispensar preservar erro secundário), nunca por mera necessidade de reproduzir.
Não ampliar waiver, relaxar AC ou tratar observação estática como resultado runtime.
Staged011 continua só autoria; apply/emissão/testes/DB da biblioteca continuam NO-GO.

## Acceptance Criteria

1. **Factory real tipada e superfície pequena.** Implementar factory no `/drizzle`
    que recebe Pool dedicado + relations, authorizer obrigatório e config imutável
    tenantIdType/settingKey; retorna `TenantDatabase<TRelations>` revisado pelo ADR0008.
    Construir Drizzle pela API pública RC `drizzle({client,relations})`, sem result
    cache/logger/custom DB. Consumidor mantém `pool.end()`. Não expor pool/client
    base, run/context/bypass nem editar/exportar TenantScope. Usar o core privado
    existente para autorização/fechamento, não duplicá-lo nem apagar inferência.
    Callback recebe `TenantTransaction<TRelations>` próprio: readonly `db` com Pick
    explícito de queries nativas, `transaction(work)` e `rollback()`. Migrar
    `tx.select` para `tx.db.select`; não fingir assignability a NodePgTransaction,
    reescrever overloads ou expor lifecycle/client/internals no query view.
2. **Ordem fail closed comprovada.** Validação/reentrada → authorizer aguardado →
    captura canônica → pool.connect → BEGIN pg → preflight `NULLIF(current_setting(...,
    true),'')` → `set_config(key, canonical, true)` parametrizado/aguardado → callback
    contexto próprio + metadata readonly. Mesmo client/DB para queries Drizzle e
    comandos pg, sem Drizzle.transaction. Setting inválido no bootstrap falha; qualquer valor de sessão
   não vazio (inclusive mesmo tenant) recusa antes de work; não RESET/sanear pool.
   Chave/valor nunca interpolados como SQL de input. Falha/negação/resolução inválida
   não adquire client; falha de preflight/setter não chama work. Counts/barreiras/PID
   e oracle provam a mesma conexão/transação e ausência de efeitos antecipados.
3. **Lease/lifecycle/error.** Finally externo inclui construção Drizzle/BEGIN;
   sucesso com commit confirmado chama release uma vez; qualquer falha após
   aquisição chama release(true) uma vez. Sem aquisição não libera nada; não fecha
   Pool. Callback/SQL/BEGIN/commit/rollback/connection/release falhos propagam erro,
   preservando primário + falhas distintas por AggregateError, sem sucesso falso ou
    retry. Commit indeterminado não é reportado como rollback garantido. Injetar
    falhas por seam privado tipado, sem monkey-patch/internals do ORM/API permissiva.
    Confirmar semântica da RC concreta; se não puder cumprir, finding bloqueante.
    Aguardar/capturar diretamente comandos pg de root e savepoint: primário e
    secundários reais de ROLLBACK/ROLLBACK TO/RELEASE devem chegar ao collector único
    após cleanup, dedupe Object.is e Aggregate externo opaco, inclusive primário
    falsy. Prova nativa obrigatória; unit seam/razão sintética não satisfaz AC3.
    Falha nested SQL contamina root mesmo capturada; drenar descendants antes do
    comando final/release. COMMIT tentado sem confirmação não ganha retry/ROLLBACK
    automático ou causa fabricada; tag ROLLBACK não é ACK de COMMIT.
4. **G4 real não vacuamente verde.** Contra PG18 da fixture, runtime direto sem
   privilégios, executar AUTH-01…03, CTX-01…03, SQL-01…09, TX-01…06, ROLE-01…03
   no subset anunciado e CACHE-01. A/B/C conhecidos; SELECT/INSERT/UPDATE/DELETE/
   RETURNING/raw/CTE/joins/relações RQBv2, writes explícitos, bulk misto/upsert,
   rollback e TEXT/UUID. Policy/seed mutados próprios são detectados pelo oracle
   admin independente. Sem injeção automática de tenant ou migrations no bootstrap.
   Provar ausência de cache de resultados pelo caminho configurado/execução real.
5. **Concorrência e fronteiras nativas.** Pool max1 A→B→A e max2 com barreira real
   de overlap/PIDs; sem contexto residual após commit/rollback/erro. Reentrada
   externa mesmo tenant/A→B, inclusive em authorizer, falha antes de novo lease.
    Savepoint próprio por SQL pg real, serial e stack-owned, conserva tenant externo
    após sucesso/rollback nested e desfaz writes corretos. Parent pode recuperar erro
    child só após ROLLBACK TO+RELEASE confirmados; busy/abort capturado/taint/drain e
    contexto fechado têm testes. Descendente fechado não inicia nova operação; tx/builder retido
   e builder root não ganham proteção/revogação automática. Demonstrar limite de
   GUC adulterável/cache externo/SQL hostil; não declarar SQL-10/prepared/poolers
   suportados sem lane própria. TX-06 distingue statement timeout, aquisição e
   cancelamento; abort HTTP não promete cancel SQL. Teste DB de timeout/erro não
   substitui HTTP real da 012.
6. **Tipos, limpeza e evidência.** Positivos/negativos 009 continuam íntegros contra
    implementação real; raw/native types não viram `any`. Testes críticos não têm
   skip/todo; imagem ausente/engine errada/diag novo falham. Lanes fecham clients,
   pools, children/listeners/temporários antes do teardown por ownership; sinal e
   falha preservam primário/cleanup e ausência de resíduos é conferida por IDs na
   mesma execução. Registrar comandos/exits/hashes, deps/role/PG, casos/dados/PIDs,
    fault injections versus DB real e limites. QA-B decide G4, não o autor; G3 continua
    classificado separadamente e G5 não é aprovado por testes do monorepo.
    Migrar positivos e destructuring do callback negativo009 conforme desenho§9,
    preservando16 directives/statements/colunas/oracles/repaired contraproofs e
    scripts009. Cobrir view/TResult/relations/raw e novos negativos próprios011;
    contrato type-only/readiness não prova tipos ou runtime da revisão nova.

## Tasks / Subtasks

- [x] Sob ADR0008/GO PO e despacho, Dev6/Test8 implementam no root em ownership
  disjunto; conferir baselines atuais e congelar ambos FINAL para admissão/QA.
- [x] Após handoff FINAL Architect e despacho, escrever candidatos Dev/Test em TMP
  disjuntos e registrar bytes/diffs/hashes; feedback de tipos opcional noEmit apenas.
- [x] Pesquisa upstream única, se despachada: controle/ROLLBACK fault real com API
  pública, helper pg-only nativo0, evidência e cleanup; não cumpre AC3/G4 por si.
- [x] Confirmar dependências Done e validar assinaturas/factory/fixtures (AC1/6).
- [x] Compor core com lease, transação, preflight e setter parametrizados (AC1–3).
- [x] Implementar lifecycle pg-owned/manager/savepoints/taint/drain e collector final;
  migrar types009 sem alterar16 oracles; provar AC3 nativo root/savepoint integral.
- [x] Adicionar falhas determinísticas e verificação release-once/erro agregado (AC3).
- [x] Implementar schema equivalente às fixtures e matriz real G4 (AC4).
- [x] Testar concorrência/nesting/timeouts e limites de handles/SQL/cache (AC5).
- [x] Entregar relatório/cleanup de autoria/inputs congelados e solicitar QA-B;
  evidências runtime/cleanup e AC6 aceitos pelo QA-B final69888c85, sem nova rodada.

## Dev Notes / Testing

As notas/comandos Drizzle-owned abaixo são históricos. Para a revisão pg-owned,
valem desenho§§3–11 e sequência vigente ao final desta seção, não um rerun antigo.

`TenantScope.execute` é interno e já aguarda authorizer/captura metadata e marca
frame fechado em finally. O lease deve ficar dentro desse scope e envolver a chamada
transacional inteira. Não atribuir upstream fault à RC sem reprodução; usar API
pública e evidências atuais. Acrescentar erro seguro de preflight em `src/errors.ts`
se necessário, preservando códigos existentes; não registrar/serializar errors externos.

Na fase staged, apenas leitura/escrita dos candidatos próprios, eventual compilador
pinado com `--noEmit` no TMP e registros/cleanup próprios. Nenhum npm/install, suite
runtime ou comando DB. Os comandos abaixo são **futuros da integração**, após as
barreiras de Ready/apply/QA-A; QA serializa outputs compartilhados:

Exceção de pesquisa: compilar somente cópia dos helpers pg-only e executar `.mjs`
upstream próprio conforme UPSTREAMSPIKE_ONCE; não executar os comandos integrados
abaixo nem os candidatos staged. Esta chamada PO não executa nenhuma dessas fases.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:sql --workspace=packages/tenancy
node packages/tenancy/.test-dist/tests/sql-executor.integration.js
```

Invocação direta requer emissão fresca aprovada 009. Guardar exit nativo de cada
compilação mesmo com as sete tuplas aceitas ADR0007; G4 runtime tem resultado próprio
obrigatório sem waiver. QA-B comum usa snapshot congelado se 013 estiver escrevendo.
Lanes ausentes falham, nunca substituídas por mock/smoke upstream.

### Sequência vigente — somente planejada, após Dev/Test FINAL

QA independente executa `npm run lint`, `npm run typecheck` e **um único preparo**
via `npm test`. Com inputs/outputs intactos, a seleção SQL consome o mesmo receipt:
`node packages/tenancy/scripts/run-tests.mjs sql`; faults/sinais usam mecanismos
existentes com instrumento/child congelados e admitidos em despacho próprio.
`npm run test:sql --workspace=packages/tenancy` é alternativa que detém o preparo,
nunca um segundo preparer somado à sequência. Build é fase de artefato por
`npm run build`; checagens obrigatórias internas009 não são removidas como dedupe.
Registrar raw exits reais, sem presumir os históricos; native1/exact7 não é TSC PASS.
Novos diagnósticos, negativos ou receipt divergentes bloqueiam, sem editar verifiers.

## File List

### Allowlist vigente pg-owned — root após GO e despacho de cada owner

Dev é owner exclusivo dos seis fontes, sem testes:
- `packages/tenancy/src/drizzle/executor.ts`
- `packages/tenancy/src/drizzle/lease.ts`
- `packages/tenancy/src/drizzle/contracts.ts`
- `packages/tenancy/src/drizzle/index.ts`
- `packages/tenancy/src/drizzle/transaction.ts` (novo)
- `packages/tenancy/src/errors.ts`

Test é owner exclusivo dos oito paths, sem produção:
- `packages/tenancy/tests/sql-executor.test.ts`
- `packages/tenancy/tests/sql-executor.integration.ts`
- `packages/tenancy/tests/executor-implementation.types.ts`
- `packages/tenancy/tests/executor-contract.types.ts` (009 existente, migração restrita)
- `packages/tenancy/tests/transaction.test.ts` (novo)
- `packages/tenancy/tests/support/sql-test-schema.ts`
- `packages/tenancy/tests/support/active-client-fault.ts`
- `packages/tenancy/tests/support/pg-owned-transaction-fault.ts` (novo)

Records **novos**, separados por despacho/owner, não criados nesta preparação:
- Dev: `docs/implementation/011-pg-owned-executor.md`
- Dev: `docs/implementation/evidence/011-pg-owned-executor.json`
- Test: `docs/implementation/011-pg-owned-tests.md`
- Test: `docs/implementation/evidence/011-pg-owned-tests.json`
- QA: `docs/qa/011-pg-owned-review.md`
- QA: `docs/qa/evidence/011-pg-owned-review.json`
- Parent nativo, autoria isolada: `docs/implementation/011-pg-owned-native-parent.md`
- Parent nativo, bytes/diffs: `docs/implementation/evidence/011-pg-owned-native-parent.json`
- Fix de três findings lint: `docs/implementation/011-pg-owned-lint-fixes.md`
- Fix de três findings lint: `docs/implementation/evidence/011-pg-owned-lint-fixes.json`
- QA do delta lint: `docs/qa/011-pg-owned-lint-delta-review.md`
- QA do delta lint: `docs/qa/evidence/011-pg-owned-lint-delta-review.json`
- QA parent/rebind: `docs/qa/011-pg-owned-native-parent-review.md`
- QA parent/rebind: `docs/qa/evidence/011-pg-owned-native-parent-review.json`
- Fix abort privado M06: `docs/implementation/011-pg-owned-abort-fix.md`
- Fix abort privado M06: `docs/implementation/evidence/011-pg-owned-abort-fix.json`
- Fix oracle O09: `docs/implementation/011-pg-owned-order-oracle-fix.md`
- Fix oracle O09: `docs/implementation/evidence/011-pg-owned-order-oracle-fix.json`
- QA do lote O09/M06: `docs/qa/011-pg-owned-unit-delta-review.md`
- QA do lote O09/M06: `docs/qa/evidence/011-pg-owned-unit-delta-review.json`
- Fix guard/rebind do parent: `docs/implementation/011-pg-owned-native-binding-fix.md`
- Fix guard/rebind do parent: `docs/implementation/evidence/011-pg-owned-native-binding-fix.json`
- Handoff pg-owned MAX1/MAX2: `docs/qa/011-pg-owned-handoff-validation.md`
- Handoff pg-owned MAX1/MAX2: `docs/qa/evidence/011-pg-owned-handoff-validation.json`
- QA delta/execução nativa: `docs/qa/011-pg-owned-native-validation.md`
- QA delta/execução nativa: `docs/qa/evidence/011-pg-owned-native-validation.json`
- Parent disponibilidade/sinais, autoria: `docs/implementation/011-pg-owned-availability-signals-parent.md`
- Parent disponibilidade/sinais, bytes: `docs/implementation/evidence/011-pg-owned-availability-signals-parent.json`
- Fix layout do snapshot nativo: `docs/implementation/011-pg-owned-native-layout-fix.md`
- Fix layout do snapshot nativo: `docs/implementation/evidence/011-pg-owned-native-layout-fix.json`
- QA layout/admissão nativa: `docs/qa/011-pg-owned-native-layout-delta-validation.md`
- QA layout/admissão nativa: `docs/qa/evidence/011-pg-owned-native-layout-delta-validation.json`
- QA disponibilidade/sinais: `docs/qa/011-pg-owned-availability-signals-validation.md`
- QA disponibilidade/sinais: `docs/qa/evidence/011-pg-owned-availability-signals-validation.json`

Conservar bytes UTF-8/diffs/baselines/hashes/inputs/comandos/exits/pendências e
cleanup nos records próprios. Adaptação parent I/O em TMP futuro terá owner único
por despacho, bytes/diff/hash em seu record, sem editar archives/helper/pipeline.
Nenhum owner escreve o registro central; não há escrita compartilhada Dev/Test/QA.
PO nesta chamada escreve somente esta story e adendo pontual do plano.

### Histórico de File List e entregas Drizzle-owned — preservado

Efetivamente criado nesta preparação: `docs/stories/011-tenant-sql-executor.md`.
Nesta revisão PO só story011/plano são editados; nenhum target aplicado. O Ready
atual libera o fluxo condicionado da seção de prontidão, não dispensa reviews.
Registros futuros adicionais dos dois
autores staged, sem criar código no repo:

- `docs/implementation/011-staged-executor.md`
- `docs/implementation/evidence/011-staged-executor.json`
- `docs/implementation/011-staged-sql-tests.md`
- `docs/implementation/evidence/011-staged-sql-tests.json`

**Entregas posteriores recebidas, sem conclusão de G4:**

- `docs/implementation/011-integrated-executor.md`
- `docs/implementation/evidence/011-integrated-executor.json`
- `docs/implementation/011-native-sql-execution.md`
- `docs/implementation/evidence/011-native-sql-execution.json`
- `docs/implementation/011-observer-test-candidate.md`
- `docs/implementation/evidence/011-observer-test-candidate.json`

**Records autorizados por despacho, ainda em elaboração:**

- `docs/implementation/011-setter-failure-triage.md`
- `docs/implementation/evidence/011-setter-failure-triage.json`
- `docs/implementation/011-active-client-native-parent.md`
- `docs/implementation/evidence/011-active-client-native-parent.json`

Dev é owner exclusivo do primeiro par; Test, do segundo. A lista de targets de
produto abaixo continua **planejada após Ready**; GO staged não permite editá-los
fora do TMP. Registros integrados antigos não são os registros staged:

**Registros futuros separados da pesquisa upstream única:**

- `docs/implementation/011-native-rollback-observability.md`
- `docs/implementation/evidence/011-native-rollback-observability.json`

Probe `.mjs`, proxy e helpers copiados só no TMP próprio, sem novo source no repo;
preservar conteúdo/hash de reprodução nos registros antes do cleanup. A lista de
produto a seguir permanece bloqueada nesta pesquisa:

- `packages/tenancy/src/drizzle/executor.ts`
- `packages/tenancy/src/drizzle/lease.ts`
- `packages/tenancy/src/drizzle/contracts.ts`
- `packages/tenancy/src/drizzle/index.ts`
- `packages/tenancy/src/errors.ts`
- `packages/tenancy/tests/sql-executor.test.ts`
- `packages/tenancy/tests/sql-executor.integration.ts`
- `packages/tenancy/tests/support/sql-test-schema.ts`
- `packages/tenancy/tests/executor-implementation.types.ts`
- `docs/implementation/011-tenant-sql-executor.md`
- `docs/implementation/evidence/011-executor-g4.json`

009 transfere exclusivamente `/drizzle` após Done. Helpers 010/core/root index e
configs/manifests/scripts são read-only; pedir ao integrador mudança necessária
antes de editar, reavaliando story/inputs/review. Sem tocar arquivos 013 ou QA.

## CodeRabbit Integration

**Disabled / não executado:** Git ausente, habilitação não declarada.
QA independente de segurança SQL/lifecycle, com apoio Architect apenas em decisão
nova/finding concreto; não repetir ADRs de pin/core.

## Validação de preparação — SM / PO

- SM (2026-11-04): AC1–6 rastreáveis, testes negativos e ownership definidos.
- PO (2026-11-04): recorte revisado, 9/10, confiança alta; **NO-GO de início** por
  009/010 ainda não Done. Manter Draft, sem transição Ready simulada; revalidar
  contrato efetivamente entregue e findings antes de promover. Não é QA.

### Refinamento novo — segregação staged Dev/Test

PO: **GO condicionado de autoria staged** após FINAL Architect/factory/API/seams e
despacho do coordenador; **NO-GO de integração/apply/emissão/runtime** enquanto base
QA-A/009/010/Ready/liberação de apply não estiverem satisfeitos. Draft preservado,
AC1–6 intactos; não muda requisitos para aceitar placeholders. Feedback noEmit com
sete tuplas exatas é classificação de tipos, não PASS. Separação útil permite usar
slots livres até seis sem disputar arquivos/outputs com QA-A; monitoramento e novos
despachos são do coordenador a cada conclusão, nenhum spawn por esta preparação.
Memória consultada: conversa/evidências fornecidas reaproveitadas, sem reinvestigação
geral ou leitura do desenho011 em WIP. Sem concessão QA/G4/G5 ou entrega concluída.

### Refinamento PO novo — observabilidade upstream nativa

PO: **GO UPSTREAMSPIKE_ONCE condicionado** à fixture/helper010 congelados e aceitos
no recorte componente, helper pg-only tsc0 rigoroso e proxy/runtime inteiramente
owned. `.mjs` com imports públicos já instalados é pesquisa JS upstream, não emissão
de TS/produto ou contorno para anunciar suporte de tipos. FINAL011 agora disponível
e lido; evidência até aqui estática. Não altera AC1–6, Draft, delivery009/010,
partição staged, NO-GO de execução/apply da biblioteca ou exigência de QA-A/G4/G5.
Registros/recursos próprios, controle positivo e cleanup são obrigatórios. Se o
fault não for determinístico/observável, inconclusivo; não fabricar erro/agregação.
Memória da conversa/FINAL reaproveitada; só readiness documental nesta chamada.

### Refinamento PO atual — Draft → Ready, base aceita e AC3 aberto

Pré-requisitos009/010 Done e QA-A delta FINAL independente conferidos; contrato e
baselines suficientes para implementar/provar, portanto **GO Ready**. Ready não
exige que todos os AC já estejam satisfeitos; risco técnico AC3 é explícito e não
foi dispensado. Apply fica condicionado a reviews FINAL/hash observer/TestV4,
reconciliação/baselines/autorização; runtime somente após admissão integral e por
executor independente. QA-B final/Done/G4 completo continuam BLOCKED no ramo AC3
oculto sem solução/aceite, sem impedir as demais provas úteis. Não ler QA em WIP,
criar novo SM/Architect/pesquisa ou esperar HTTP/CLI para despachar após os FINALs.
Nenhum código/gate/DB/install/spawn/MCP midtask executado aqui; memória fornecida
e evidências finais reaproveitadas. Transição aplicada **Draft → Ready**, não Done.

## Dev Agent Record / QA Results

Implementação aplicada; provas SQL parciais conforme reconciliação acima.
Não há aceite de AC3, encerramento do HIGH, QA-B final ou G4/G5 PASS. Pareceres de
QA permanecem nos arquivos independentes referenciados, sem autoaprovação do autor.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Criação Draft do executor e matriz G4 | @sm |
| 2026-11-04 | 1.0.1 | Validação PO registrada; Draft mantido por 009/010 | @po |
| 2026-11-04 | 1.1.0 | GO staged Dev/Test em TMP condicionado ao FINAL Architect; Draft/DAG/AC e bloqueios de integração preservados | @po |
| 2026-11-04 | 1.2.0 | GO pesquisa upstream única de rollback oculto com proxy owned/helper pg-only clean; sem ampliar staged/runtime biblioteca/AC/waiver | @po |
| 2026-11-04 | 1.3.0 | Draft → Ready após009/010 Done/QA-A aceito; apply/runtime condicionados aos reviews v2/V4 e admissão; AC3 original aberto impede conclusão | @po |
| 2026-11-05 | 2.0.0 | GO_PG_OWNED_IMPLEMENTATION após autorização humana/ADR0008; InProgress mantido, API própria explícita, Dev6/Test8 root disjuntos, AC3 integral a provar sem waiver | @po |
