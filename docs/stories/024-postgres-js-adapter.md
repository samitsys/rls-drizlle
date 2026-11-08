# Story024 — X02-04: adapter postgres.js dedicado exclusivo

## Status, autoridade e objetivo

**Done — QA independente aprovou o candidato final (PASS pleno).**

Review → Done — coordenador: QA R15 (sessão `ses_e42ea3e49ffedEz58rpCRr5QMT`,
candidato R16, 34 inputs, agregado
`889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`) retornou
**PASS pleno / `deliveryApproved: true`** após 16 rodadas de QA/Dev
documentadas integralmente em `docs/implementation/024-postgres-js-adapter-delivery.md`
e no ledger `.aiox/integrated-execution.json`. Gates comuns (lint/typecheck/
tooling/units 2224/2224/build) CLEAN; lane real contra PostgreSQL 18.6 via
Docker com `failed:false` e os 4 witnesses de protocolo
(`PJ04-WIRE-COMMIT-LOST-ACK`, `ROOT-ROLLBACK-ERROR`, `ROOT-ROLLBACK-UNDEFINED`,
`CHILD-RECOVERY`) corretos; `consumer`/`example` PASS com pacote instalado
real (tgz fresh, G5 PASS). AC01–18 percorridos individualmente: 17 em PASS
pleno; **AC10 (`PJ04-UNKNOWN`/lost-ACK individual) permanece no limite já
aceito em rodadas anteriores** (ACKs lifecycle individuais continuam opacos
por design do protocolo wire, não por lacuna de teste) — não é redução
silenciosa do AC, é o mesmo limite documentado desde a transição
Review anterior, sem regressão. Cleanup físico confirmado pela QA de forma
independente em todas as rodadas finais. Relatório final:
`docs/qa/024-postgres-js-adapter-review-r15.md`.

Nenhuma mudança de pins/flags/core, publicação, push, PR, merge ou commit
autorizada por esta transição — segue a mesma restrição das transições
anteriores. Achado operacional não bloqueador (fora do escopo desta story):
resíduos `014-run-*`/`014-control-*` de sessões anteriores no diretório TMP
compartilhado do harness, flagueados pela QA R15 por transparência, não
removidos por não serem identificáveis como próprios por ownership.

**Review — autoria integrada entregue à QA, sem aceite de produto.**

InProgress → Review — coordenador:32 inputs e agregado
`06bda4808dd2726b742c82504e7254812da0a964d42b4536dbdd856ed55a50e6`
conferidos, core21 sem drift. QA avaliará o recorte experimental e lacunas reais:
AC10/lost-ACK NOT_MEASURED e ACKs lifecycle individuais opacos não são PASS.
Nenhuma redução silenciosa dos ACs nem Done autorizado por esta transição.

Ready → InProgress — coordenador: começa autoria Dev/integrador única dos paths
fechados. Nenhum gate do autor; QA independente posterior do snapshot integrado.

Draft → Ready: o PO restringiu seu bloqueio exclusivamente à allowlist; sua
condição objetiva foi atendida no desenho §10 e nesta story: os dois paths abaixo
agora estão explicitamente admitidos para sexto export e contraprovas, sem novo
desenho ou relaxamento de guard. Aceites humanos desta sessão:
“Aprovar e implementar” e “Sql dedicado exclusivo (Recommended)”, em
`ses_e474c0285ffed2wIEuvcTQbJqV`. Hash da versão Draft preparada:
`5abe9b18931996177b4f41d31f080e5a49fbd978709282193e5d61470a778ecd`.
ID024 livre na conferência desta preparação. Não é aprovação do produto.
Somente o coordenador registra aceites, ledger e transições, na ordem
`Draft → Ready → InProgress → Review → Done`; não há transição unilateral aqui.

Como mantenedor da biblioteca reutilizável NestJS/Drizzle/PostgreSQL, quero o
adapter opcional `/postgres-js` com autorização fail closed, tipos nativos e
quarentena comprovada, para usar um **Sql dedicado exclusivo**, fornecido pela
aplicação, sem refatorar o executor pg ou presumir descarte seletivo inexistente.

O coordenador comunica aprovação humana **“Aprovar e implementar”** ALL01/X02 em
etapas e posterior **“Sql dedicado exclusivo (Recommended)”**. A segunda escolha
autoriza explicitamente `close()` do pool exclusivo em fault; o consumidor continua
responsável por `end()`. Não pedir novamente essa decisão, nem reinterpretá-la
como empréstimo compartilhado. Vincular as referências dos aceites e hashes no
registro do coordenador antes do despacho Dev. A autorização não cobre mudança
de pins/flags/core, publicação, push, PR, merge, commit ou WIP na main.

Worktree exclusiva: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`,
branch `opencode/x02`. Sem escrita ou nova investigação em main/Symphony.
Nesta missão, **somente esta story** pode ser escrita; nenhum teste, compiler,
npm, instalação, SQL, Docker, recurso externo ou subagente é autorizado.

## Fontes e baseline reaproveitada

Leitura integral e hashes reconferidos nesta preparação:

| Contrato fonte | SHA256 |
| --- | --- |
| `docs/decisions/0015-postgres-js-adapter.md` | `9584387c2ee2cf549bb0107c50636cb0372e87b5b05cd0c3abda878e07eb6bbf` |
| `docs/implementation/024-postgres-js-adapter-design.md` | `31ddb7e64f62419401e8aa8aefdd06eeaca72e3de985c8c00f299adbfbcb7f63` |

ADR0015 e desenho024 são GO_CONDITIONAL de contrato, não prova runtime. Esta
story deriva API/algoritmo de §§3–8, matriz de §9 e allowlist de §10 do desenho.
O resumo ALL01 do desenho é suficiente; não reabrir a cópia Symphony.

- Core022 B0–B5 Done, QA R6 PASS scoped,21 arquivos congelados. Sem kernel, novo
  ALS, registry Nest ou mudança de `src/errors.ts`. Pg executor permanece intacto.
- Story023 Done, QA R1 PASS24/24+T01, cinco gates native0 e2187 units, informado
  pelo coordenador. **Não repetir023**, B3 ou probes020/022 nesta preparação.
  Nova sentinela pg instalada024 tem motivo próprio: candidato/distribuição novos;
  não é reabertura da matriz source023 nem reaproveitamento indevido de seu PASS.
- Preservar postgres4.1.0, Drizzle1.0.0-rc.5, pg/@typespg8.23.1,
  TypeScript7.0.2, Node26.13.0, Nest12.3.3 e pins restantes. Patches020/022
  explícitos existentes; `strict:true`, EOPTtrue, skipLibCheckfalse e negativos.
- B3 é viabilidade histórica; não adapter completo, prova lost-ACK ou runtime CJS.
- Memória consultada: **sim, via resumo relevante do coordenador**, reaproveitando
  freeze022,023 encerrada e decisão real de ownership. Sem outra consulta MCP ou
  consumo de handoff por este preparador.
- Grounded-docs reutilizado da tarefa do coordenador:
  `https://raw.githubusercontent.com/porsager/postgres/v4.1.0/README.md`,
  confrontado pelo Architect com declarations/runtime locais postgres4.1.0 e
  DrizzleRC.5. Consultas pg queries/Drizzle perf-queries/PG18 DEALLOCATE/DISCARD
  não substituem a fonte postgres.js nem prova do adapter. Nenhuma nova probe.

## G024-ALLOW-01 — blocker de admissão, não finding runtime

**Reconciliação posterior G024-DEP-01:** o coordenador admite explicitamente o
mesmo `mysql2@3.24.6` já presente na base, somente devDependency da nova fixture
postgres-js-esm e checagem de identidade na lane instalada. Necessidade decorre
da closure de declarations RC.5 documentada pelo Dev; não é driver runtime ou
suporte MySQL novo, nem waiver/patch/relaxamento. Não declarar ausência física
desse pacote na fixture nova; manter ausência contratual nas demais lanes.

**Histórico resolvido:** coordenador admitiu antes de edição de código
`packages/tenancy/scripts/compile-checked.mjs` (somente literal do sexto export) e
`packages/tenancy/scripts/checked-tooling.test.mjs` (contraprovas independentes
ausente/target incorreto/extra/wildcard/require), sob integrador único. O texto
abaixo descreve o gap original, não uma proibição ainda ativa desses dois deltas.

O contrato exige sexto export `/postgres-js` e pacote instalado agora (§8–9).
A allowlist fechada §10 **não inclui**
`packages/tenancy/scripts/compile-checked.mjs`. Porém o código atual
`:249–257` compara `metadata.exports` com literal dos cinco exports atuais;
o novo export obrigatoriamente aciona `Unauthorized private bin/exports`.
É incompatibilidade estática entre paths autorizados e entrega exigida, não
falha medida, motivo para mudar dependências ou autorização para editar o guard.

**Resolução requerida antes de Ready/código:** coordenador/Architect reconciliar
explicitamente a allowlist para o delta mínimo nesse arquivo, sob integrador único:
admitir exatamente o sexto export aprovado, preservando private/bin e rejeição
de exports desconhecidos, wildcard e require. Registrar onde ficam contraprovas
do guard; se exigirem alterar `packages/tenancy/scripts/checked-tooling.test.mjs`,
esse segundo path também precisa de admissão explícita (não incluído por esta story).
Não desabilitar guard, contorná-lo com build manual, ampliar allowlist genericamente,
nem adiar build/exports/consumer para ALL01. Nenhum desses paths é autorizado aqui.

Os demais deltas de distribuição têm paths presentes em §10; isso não prova sua
implementação. Necessidade adicional descoberta é reconciliação prévia, não
permissão implícita. A decisão exclusiva/algoritmo não precisa ser reaberta para
resolver este gap de integração.

## Contrato de produto e lifecycle obrigatório

### Emenda focal F024-R1-02 — testes, não waiver

Após QA R1 FAIL, Architect fechou desenho §12/ADR0015 para quatro testemunhas
TCP owned: COMMIT perdido antes do ACK ao cliente, rollback root com Error,
rollback root com `undefined` e recovery child. Não muda a API pública do driver:
ACKs individuais continuam NOT_EXPOSED. A prova futura separa estado confirmado
por oracle do resultado desconhecido para o caller; não promete desfazer COMMIT.
Não aprovar AC10 por renomear NOT_MEASURED: exigir execução causal real e QA.

Allowlist focal adicional antes da autoria: novos
`packages/tenancy/tests/support/postgres-js-wire-witness.ts` e
`packages/tenancy/tests/postgres-js-protocol.test.ts`; deltas nos seis paths
existentes enumerados no desenho §12, somente corpus, testemunhas e schemas/
oracles instalados. Sem produção, core21, deps, flags, harness ou evidências R1.
F024-R1-01 foi remediado em autoria e ainda precisa de validação independente.

Implementar exatamente API pública do desenho §3: runtime exports
`PostgresJsAdapterError`, `createPostgresJsTenantDatabase`,
`createPostgresJsContextDatabase`; oito tipos ali enumerados mais tipo da classe.
Sem reexports root, aliases extras, runtime CJS ou tipos pg. Options exigem Sql
real novo, relations, authorizer e `ownership:
'exclusive-consumer-owned-close-on-fault'`; legado exige settingKey/tenantIdType,
contextual exige definição. Não aceitar boolean/default/overload shared.

1. Captura fechada por descriptors, validação/cópia de contexto e binding de
   métodos; Sql é função opaca, não plain record. Não congelar/clonar recurso,
   principal ou relations. Reusar scopes/config/values privados sound sem editá-los.
2. Um `WeakMap<Sql, Claim>` privado em ownership, compartilhado pelas duas factories.
   Duplicata rejeita antes de stats/Drizzle/close/end; recheck/set síncronos sem
   callback consumidor entre eles. Frescor exige stats públicas com cinco zeros.
   Tombstone persiste após shutdown/fault/falha pós-claim; sem registro forte/global.
3. Factory síncrona sem rede/bootstrap Promise, Drizzle construído uma vez sobre
   **root Sql real**, não ReservedSql/TransactionSql/fake Pool. Query-only Pick
   nativo, inferência preservada, DB frozen e accessors transaction/shutdown estáveis.
4. Auth awaited e snapshot capturado antes do efeito; scope preserva precedência
   reentry/late-closed. Gate operacional **depois** da autorização: uma root por Sql,
   fail-fast BUSY sem fila/retry; ready→active síncrono antes de native transaction.
5. Dentro da mesma tx/backend: preflight de todas GUCs inclusive omitted antes de
   qualquer setter; setters LOCAL parametrizados, individuais awaited e ACK RowList
   command/count/linha/coluna/valor estritos; somente então callback protegido.
6. Sucesso exige work presente, callback e children settled/drained, nenhum taint,
   driver fulfilled. Release interno não abre gate. Sucesso volta ready sem close.
7. Falha após admissão conserva primário inclusive `undefined`, invalida frames e
   mantém gate em quarantining até settlement nativo **e** drain transitivo do
   callback, inclusive quando driver rejeita cedo por disconnect. Depois, close bound
   exatamente uma vez, fulfillment + stats públicas connections/opening/idle/leased/
   waiting todos0; não executar query root de saúde. Só então ready para operação
   futura reautorizada; falha de close/stats leva faulted terminal. Nunca replay.
8. Savepoints nativos seriais dentro da root, sem reentrar gate root; child reservado
   antes de await, parent getter/sibling paralelo BUSY/taint, child incompleto drena
   e impede commit. Catch rollback sentinel não permite sucesso falso. Recovery
   child com reason diferente tainta root; caso recuperado saudável pode continuar.
9. `shutdown()` sem SQL/close/end: ready→closed, closed idempotente; active BUSY,
   quarantining QUARANTINING, faulted FAULTED imediatos, sem await global/deadlock.
   Consumidor para requests, aguarda operações, shutdown e depois end separado.
10. Classe/codes/mensagens/ordem de AggregateError exatamente §7; não alterar core.
    Erro único preserva identidade, múltiplos distintos por Object.is com primário
    primeiro e mensagem `Tenant transaction lifecycle failed.`. Sem logs de secrets.

Exclusividade é premissa de aplicação confiável: sem root queries/driver callbacks,
listen/reserve/subscribe/end paralelos, mutação de métodos/options/codecs, múltiplas
cópias do pacote com mesmo Sql ou lifecycle/GUC SQL hostil. Pick/WeakMap/RLS não
são sandbox. Getter fechado nega novos acessos, não revoga handles já extraídos.
Callback/close que nunca settle não têm drain finito prometido; gate segue fechado,
novas chamadas/shutdown rejeitam sem esperar. Não prometer concorrência arbitrária
no mesmo Sql, descarte seletivo, timeout/cancel universal ou rollback certo em COMMIT
incerto. Dois Sqls exclusivos distintos podem sobrepor conforme prova nominal.

## ACs nominais verificáveis — desenho §9

Cada linha é AC obrigatório, com casos/variantes enumerados antes do freeze.
Mínimo **PJ-D source e instalado, legacy/context**; preparetrue/false onde pertinente.
Não exigir cross-product sem impacto, nem omitir uma variante sem justificativa.
Relatório liga caseId/variante → API/config/pins → ação → expected independente →
observação/erro/contadores/PID → oracle → cleanup → hash/tgz. Ausência de evidência
nunca vira PASS. Casos puros de ownership/injeção ficam unitários, complementados
pela prova real; doubles não substituem isolamento e cleanup no PostgreSQL.

| AC / ID fonte | Ação e resultado verificável |
| --- | --- |
| AC01 `PJ04-TYPE` | R/K/T, RowList, CRUD/relations/placeholders e NotAny preservados; negativos wrong-column/insert/result/profile/scalar-array/readonly, callback sync, ReservedSql/TransactionSql/Pool/NodePgDatabase e ownership omitido/boolean/literal errado. shutdown Promise<void>, error-code union, db sem $client/transaction/setTransaction nativos tipados; assinatura params real, sem prometer rigor inexistente |
| AC02 `PJ04-CAPTURE` | Mutação durante authorizer await não altera options/resolução capturada; getters/extras/symbols inválidos recusados sem invocação, authorizer bound, budgets015–017/optional/empty preservados; Sql não tratado como record nem deep-frozen |
| AC03 `PJ04-AUTH` | Missing/spoof/denied/invalid/empty acquire0/query0/callback0; barreira authorizer deferred; reentry/ancestry late-closed; recurso→DB reautoriza e compara igualdade antes de query. Denied/gate sem efeito não fecham Sql |
| AC04 `PJ04-SETUP` | Todas GUCs inclusive omitted preflighted antes de setters; resíduo de sessão **real** detectado; primeiro/segundo/último setter fault e ACK RowList malformado/valor errado com controle focal separado. Callback0, oracle intacto e close/stats0 em fault; sem batch setup |
| AC05 `PJ04-DATA` | A/B/A CRUD/raw, cross writes negadas, role runtime real sem superuser/BYPASSRLS/ownership, RLS/FORCE/grants conferidos. PID setup/work igual, contexto dentro e residual fora verificados; expected dataset canônico independente e oracle segregado |
| AC06 `PJ04-PREPARE` | Builders/placeholder nativos, preparetrue/false comprovados por statement name/RowList/catalog na mesma sessão (nome Drizzle não equivale wire). Rollback/reuse/reconnect com evidências distintas; reconstruir query dentro de cada lease, sem handles retidos ou claim eviction/pooler |
| AC07 `PJ04-NESTED` | Dois níveis seriais, child rollback recuperado e parent válido; sibling/parent getter BUSY, child não awaited/incompleto/erro tardio; rollback sentinel capturado ainda aborta. Drain transitivo impede COMMIT prematuro, sem deadlock gate root |
| AC08 `PJ04-PRIMARY` | Throw/reject inclusive undefined/sentinel capturado, query swallowed, erro rollback/cleanup e recovery child com reason diferente: nenhuma falsa resolução, primário/ordem/identidade preservados, AggregateError sem duplicata e sem unhandled rejection |
| AC09 `PJ04-FAULT` | Disconnect setup/work, COMMIT deferred-error, timeout/cancel nativos e rollback fault quando injetável por mecanismo público. Oracle classifica dados; nenhuma nova root até native settlement + callback drain + close fulfilled/stats0. Outro Sql/tenant preservado, sem selective discard, retry ou end do adapter |
| AC10 `PJ04-UNKNOWN` | Buscar janela COMMIT lost-ACK por sincronização owned e oracle committed/rolled-back/unknown. Se não alcançada, marcar NOT_MEASURED e devolver ao coordenador para aceite explícito do limite; não declarar PASS/caso executado, não inventar rollback conclusivo |
| AC11 `PJ04-OWN` | Duplicatas mesma identidade entre modos/após shutdown/fault/factory failure rejeitadas sem tocar recurso; Sqls distintos independentes; stats nonfresh/ownership inválido antes de Drizzle; tombstone persiste; sucesso close0, fault close1, adapter end0 |
| AC12 `PJ04-GATE` | Barreiras owner A antes settlement e janela release→close: B autoriza, BUSY/QUARANTINING sem BEGIN. Disconnect rejeita native antes de callback A resolver: gate fica fechado até drain. Pós-close stats0 permite nova auth/PID novo; close rejeitado/stat inválido/nãozero/getter throws deixa FAULTED terminal |
| AC13 `PJ04-CONCURRENT` | Mesmo Sql fail-fast sem FIFO/retry; duas instâncias/Sqls dedicados sobrepostas A/B com barreiras determinísticas, falhaA não fechaB nem mistura dados. Não anunciar throughput paralelo no mesmo Sql |
| AC14 `PJ04-SHUTDOWN` | Ready→closed/idempotente sem driver; dentro de work BUSY sem deadlock; quarantining/faulted rejeição imediata sem mudança; auth deferred resolvida depois recebe CLOSED/acquire0. Consumer shutdown→end separado; detached handle/trabalho e drain infinito explicitamente limitados |
| AC15 `PJ04-SEMANTICS` | Construção Drizzle altera somente quatro OIDs1082/1083/1114/1184 esperados; snapshots de proxies, raw/schema codecs e prepared/raw comparáveis; não restaurar mapas nem alegar que snapshot congela Sql/options |
| AC16 `PJ04-PACK` | Sexto subpath import/types com três runtime exports/oito tipos+classe, root dois exports inalterados; grafo privado JS+d.ts de postgres-js sem pg/@typespg/Nest. Wildcard/private deep imports/require negados; peers opcionais fisicamente ausentes por lane; recipes020/022, strict e mesmo tgz novo comprovados **nesta story** |
| AC17 `PJ04-CLEANUP` | Await callback/children/native drain; close-on-fault separado de shutdown/end. Stats/oracle de sessões e processos/grupos/container/network/scratch owned ausentes em sucesso/erro/interrupção; cleanup incerto bloqueia, end posterior do dono não apaga falha anterior |
| AC18 `PJ04-PG-SENTINEL` | Mesmo candidato instalado na lane pg: legacy/context, prepared pertinente023 e Nest baseline preservados, postgres fisicamente ausente,21 hashes core iguais. É prova de não regressão do novo artefato, não replay da suíte source023 |

### Distribuição é entrega024, não dívida indefinida ALL01

Integrador serializa exports/peers/locks/descriptor/validators. `/postgres-js` só
import/types; `postgres:4.1.0` peer optional, pg/@typespg optional mantendo8.23.1;
Drizzle obrigatório. Nenhum runtime dependency novo, wildcard ou require/CJS build.
Descriptor independente enumera sexta entrada literal, runtime nomes e bare deps
permitidas (`drizzle-orm`, `postgres`, node builtins); não aprender aprovação do tgz.

Matriz instalada obrigatória deste freeze, mesmo tgz físico novo:

- `core-only`: sem postgres/pg/@typespg/Nest; root/context runtime e d.ts fechados.
- pg/Nest/exemplo: sem postgres; sentinela AC18 e negativos antigos preservados.
- **`postgres-js-esm`**: postgres4.1.0/DrizzleRC.5, sem pg/@typespg/Nest;
  API importada do pacote instalado, positivos/negativos/tipos e PJ-D real.

Ausência deve vir de inventário físico recursivo inclusive aninhados e resolução
isolada, não lock ou MODULE_NOT_FOUND sozinho. Sem symlink/TS checkout/alias para
simular pacote instalado. Receipt/snapshot/packAuthority novos, identidade física
dev/ino/tamanho/SHA256/SHA512/SRI/membros/exports verificada antes/depois dos usos.
Exemplo recebe o mesmo artifact; nenhuma cópia/repack. ALL01 posterior compõe outras
células; não pode absorver e ocultar AC16/AC18 pendentes da story024.

### Segurança, oracle e recursos

Somente recursos locais descartáveis pelo harness owned existente. Identificar
run/IDs/labels/PIDs/process groups/leases/paths antes de criar; nunca usar alvo
externo nem cleanup amplo. Role admin só provisiona/oracle; queries protegidas
usam role runtime restrita com políticas reais. Expected dataset/erros/ordem são
canônicos e independentes do adapter, não aprendidos de suas rows; oracle antes/
depois comprova integridade, persistência e sessões. Contraprovas existentes são
retidas/reusadas por impacto; alterações de policy/dataset para teste são owned e
restauradas, sem permitir lógica de negócio no banco.

Faults ACK/close/stat podem usar ports privados concretamente tipados e controles
focais aprovados no desenho, não fake Sql/Pool, monkeypatch privado ou patch driver.
Injeção pública indisponível deve ser reportada como gap com mecanismo e cobertura
faltante, não ser renomeada como prova real. Nenhum permissionamento novo de
harness/deps/runtime é inferido desta exigência. Logs brutos saneados preservados;
cleanup obrigatório no finally com confirmação independente de ausência por IDs.

## Allowlist futura e responsáveis — §10, sem expansão silenciosa

Todos os paths abaixo são relativos à worktree x02. Esta tabela é contrato para
despacho futuro **após resolver G024-ALLOW-01 e admitir a story**, não permissão de
edição nesta preparação. Nenhuma alteração nos21 arquivos core022 ou executor pg.

### Dev — somente arquivos novos

- `packages/tenancy/src/postgres-js/index.ts`
- `packages/tenancy/src/postgres-js/contracts.ts`
- `packages/tenancy/src/postgres-js/capture.ts`
- `packages/tenancy/src/postgres-js/executor.ts`
- `packages/tenancy/src/postgres-js/transaction.ts`
- `packages/tenancy/src/postgres-js/ownership.ts`
- `packages/tenancy/src/postgres-js/errors.ts`
- `packages/tenancy/tests/postgres-js-adapter.test.ts`
- `packages/tenancy/tests/postgres-js-adapter.types.ts`
- `packages/tenancy/tests/postgres-js-adapter.integration.ts`
- `packages/tenancy/tests/postgres-js-ownership.test.ts`
- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts`
- `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`

O último helper é em `tests/support/`, conforme continuidade da lista abreviada
do desenho. Não editar probes B3, helpers pg ou classifier/corpus022/023.
`ownership.ts` é o único escritor do WeakMap/state/gate; ports de teste privados
tipados não viram opções públicas. Não copiar executor pg ou criar kernel.

### Integrador único — metadata, distribuição e fixtures

- `package.json`
- `package-lock.json`
- `packages/tenancy/package.json`
- `packages/tenancy/scripts/run-tests.mjs`
- `packages/tenancy/scripts/run-consumer.mjs`
- `packages/tenancy/tests/support/installed-consumer.ts`
- `packages/tenancy/tests/support/supported-subpaths.ts`
- `packages/tenancy/tests/installed-consumer.integration.ts`
- `packages/tenancy/tests/package-content.test.ts`
- `fixtures/consumers/core-only/src/main.ts`
- Novo `fixtures/consumers/postgres-js-esm/package.json`
- Novo `fixtures/consumers/postgres-js-esm/tsconfig.json`
- Novo `fixtures/consumers/postgres-js-esm/src/main.ts`

Fixtures novas são templates; lock só no sandbox owned. Não install nos templates,
novo workspace, upgrade de pins, postinstall automático, novo bundler/driver ou
edição de tsconfigs/base/patches. O integrador concentra criação/materialização
dos três templates para evitar concorrência com registry de consumer/metadata.
`compile-checked.mjs` e eventual `checked-tooling.test.mjs` continuam **fora** desta
allowlist até resolução explícita de G024-ALLOW-01.

### Documentação/evidência futura por autor

- Dev: novo `docs/implementation/024-postgres-js-adapter-delivery.md`, registrando
  API/limites/comandos/matriz e referências das provas, sem alterar o desenho/ADR.
- Integrador/coordenador: `README.md`, `docs/architecture.md`, `docs/security.md`,
  `docs/compatibility.md`, apenas delta024 comprovado; não reivindicar suporte geral.
- QA independente: novo `docs/qa/024-postgres-js-adapter-review.md` e evidência saneada
  em `docs/qa/evidence/024-postgres-js-adapter/`, com freeze e resultados por AC.
- Coordenador: progresso/File List desta story e, exclusivamente, ledger existente
  `.aiox/integrated-execution.json`/transições. Preparador/Dev não escrevem ledger.

## DAG, comandos futuros e freeze único

1. Coordenador reconciliar G024-ALLOW-01, registrar aceite humano/hashes e admitir
   Ready; não mudar status por este parecer. Sem reabrir decisão exclusiva.
2. Dev implementar adapter/testes novos conforme contrato. Integrador é único
   escritor dos compartilhados/templates; check-in/check-out de ownership no ledger.
3. Integrador serializa distribuição, lane source e consumer; revisão estática dos
   contratos/negativos antes de freeze. Qualquer path adicional exige admissão prévia.
4. Coordenador fecha um snapshot novo de código/config/deps/fixtures/scripts/docs;
   QA independente verifica hashes e executa rodada única por esse código/candidato.
5. QA valida gates, PJ-D source/instalado, opcionalidade/closures/negativos e sentinela
   pg instalada pelo mesmo artefato, cleanup; findings retornam ao autor/integrador.
6. Coordenador fecha somente após parecer independente e ACs comprovados/limites
   explicitamente aceitos. Sem autoaprovação do produto pelo SM/PO/Dev.

**Existentes**, a executar futuramente com runtime pinado e `workdir` x02 explícito,
sob HOME/TMPDIR/cache/supervisão e guards já existentes; não executar nesta missão:

```sh
mise exec node@26.13.0 -- npm run lint
mise exec node@26.13.0 -- npm run typecheck
mise exec node@26.13.0 -- npm run test:tooling
mise exec node@26.13.0 -- npm test
mise exec node@26.13.0 -- npm run build
mise exec node@26.13.0 -- npm run test:consumer
mise exec node@26.13.0 -- npm run test:example --workspace=packages/tenancy -- --artifact "$ARTIFACT024"
```

Lane source nova nominal aprovada pelo desenho: **`postgres-js-adapter`**, destino
`postgres-js-adapter.integration.js` no runner atual. Ainda não existe; integrador
deve materializar forwarding root/workspace e registrar argv real antes de QA.
Não inventar npm script já disponível ou executar teste fora de supervisão.
Lane instalada nova: **`postgres-js-esm`**, pelo consumer existente ampliado; não
criar runner ALL01 ou segundo pack authority. `ARTIFACT024` é path absoluto físico
produzido/validado pelo consumer, não valor presumido ou artefato023/R6 copiado.

Registrar argv, UTC, ambiente saneado, versões físicas/pins/patches, freeze, exits
nativos e logs brutos. Cinco gates comuns + tooling desta mudança rodam uma vez
na QA; principal/Dev não fazem rodada duplicada antes. Compilação interna exigida
pelo runner permanece protocolar, não nova aprovação. Negativo removido/reparado é
contraprova planejada, não rerun do produto. Nova rodada só por mudança/finding;
erros de parser/coleta são falha própria, preservar brutos e corrigir análise sem
reexecutar quando bastarem. Histórico023/022 não vira PASS024 por reaproveitamento.

## Checklist, parecer e critério de parada

- [x] Ler ambos AGENTS e contratos0015/desenho024 integralmente, conferir hashes/ID.
- [x] Converter matriz§9 em ACs nominais, delimitar ownership/allowlist§10 e DAG.
- [x] Identificar G024-ALLOW-01 com evidência estática, sem executar gates/probes.
- [x] Coordenador/Architect reconciliar path faltante e provas do guard, registrar
  aceite/hashes e liberar Ready somente após resolver blocker.
- [ ] Dev/integrador implementar somente paths admitidos e fechar snapshot novo.
- [ ] QA independente produzir provas AC01–AC18, artifact/closures/cleanup.
- [ ] Caso AC10 permaneça NOT_MEASURED, obter aceite explícito do limite sem PASS
  artificial; isolamento/integridade/cleanup não têm waiver.
- [ ] Coordenador atualizar File List/progresso/status após parecer independente.

**Parecer PO original BLOCKED, resolvido pela reconciliação inicial desta story**,
exclusivamente pelo gap verificável de
allowlist G024-ALLOW-01. O desenho exclusivo/fail-fast continua GO_CONDITIONAL;
esta story está preparada para reconciliação, sem contra-arquitetura ou feature
nova. As provas/runtime restantes são trabalho planejado, não findings presumidos.
Não há aprovação de produto ou autorização parcial silenciosa de implementação.

Parada desta missão: Draft + parecer + arquivo/hash + blocker reportados. Não
implementar ou editar fontes/contratos antigos para tentar remover o blocker.
Parada futura: QA independente da matriz instalada/source, zero resíduo owned e
ACs/limites aceitos, ou bloqueio documentado com evidência e responsável.

### File List / execução desta preparação

- `docs/stories/024-postgres-js-adapter.md` — único arquivo criado nesta missão.
- **Execução1 SM/PO**, motivo novo: preparar X02-04 após decisão humana exclusiva e
  desenho Architect fechado. Leituras/grep/git readonly/hash e patch desta story.
  Nenhum replay023/B3, compiler/npm/test/build/install/SQL/Docker/recurso/subagente.
- Repetições de produto: nenhuma. G024-ALLOW-01 é gap estático de contrato/allowlist,
  não resultado runtime, falha própria ou retrabalho de prompt.
- Bibliotecas/documentação reaproveitadas: postgres4.1.0 versionado e DrizzleRC.5
  local conforme Architect; grounded-docs consultado pelo coordenador, não por este
   subagente. Memória consultada: **sim, via resumo do coordenador**.

### Dev Agent Record — autoria parcial, sem aceite de produto

Execução Dev/integrador única:12 novos arquivos de fontes/testes e o registro
`docs/implementation/024-postgres-js-adapter-delivery.md`. **Autoria incompleta,
não pronta para QA integrada**, nenhum gate executado ou AC classificado PASS.
Sem mudança de status/checklist de produto/ledger. Core022:21 hashes reconferidos
iguais ao fechamento; WIP anterior e todos os compartilhados preservados.

Parada G024-DEP-01: declarations físicas RC.5 de postgres-js alcançam mysql2 via
`pg-core/async/db → columns/common → column-builder → singlestore-core →
singlestore/driver`. ADR0010 nomeia fixtures Nest/exemplo, enquanto o despacho024
proíbe novo driver. Solicita-se ao coordenador reconciliar explicitamente a
extensão do **mesmo mysql2@3.24.6, dev-only**, à fixture postgres-js-esm e seu
validator; sem runtime/peer MySQL, mudança de pin/flags/patch ou instalação nesta
execução. Não é erro TS medido nem falha runtime; cadeia/hash e delta mínimo no
registro de entrega. Nenhum manifest/lock/validator foi alterado para contornar.

File List Dev (novos; hashes individuais e agregado no registro de entrega):
- `packages/tenancy/src/postgres-js/index.ts`
- `packages/tenancy/src/postgres-js/contracts.ts`
- `packages/tenancy/src/postgres-js/capture.ts`
- `packages/tenancy/src/postgres-js/executor.ts`
- `packages/tenancy/src/postgres-js/transaction.ts`
- `packages/tenancy/src/postgres-js/ownership.ts`
- `packages/tenancy/src/postgres-js/errors.ts`
- `packages/tenancy/tests/postgres-js-adapter.test.ts`
- `packages/tenancy/tests/postgres-js-adapter.types.ts`
- `packages/tenancy/tests/postgres-js-adapter.integration.ts`
- `packages/tenancy/tests/postgres-js-ownership.test.ts`
- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts`
- `docs/implementation/024-postgres-js-adapter-delivery.md`

Ainda pendentes corpus/matriz completos, helper instalado, fixtures e toda
distribuição/guards/runners/sentinela pg instalada. Preservar essa autoria parcial
para continuação da mesma unidade após reconciliação; não iniciar QA como entrega
integrada. Gates/probes/runtime não executados, nenhum recurso criado. Lost-ACK
`NOT_MEASURED`; callbacks/cleanup arbitrários e handles retidos continuam limites,
não garantias. Memória consultada: sim, via resumo do coordenador; postgres4.1.0
grounded-docs da tarefa reaproveitado e fontes nativas DrizzleRC.5 confrontadas.

### Dev Agent Record — continuação integrada por G024-DEP-01

Mesma autoria Dev/integrador retomada após reconciliação humana dev-only, sem
novo driver runtime, subagente ou repetição de gates. Snapshot de autoria integrado
entregue para QA **experimental mensurável**, sem declarar story/AC Done ou PASS.
Gates/compiler/tests/build/install/SQL/Docker/probes/serviços não executados;
zero recursos runtime criados. Status/checkboxes/ledger/parecer QA não alterados.

Implementados helper instalado e três templates `postgres-js-esm`, API e corpus
source/instalado, metadata/lock/exports/guard exato de seis subpaths e suas
contraprovas, lane nominal/source forwarding e consumer existente ampliado,
descriptor/validators, recipes022→020 com conferência independente e sentinela pg
instalada PREPARED_A/B. `mysql2@3.24.6` somente devDependency da fixture nova e
checagem explícita; pg/@typespg/Nest ausentes nela. Core022 reconferido21/21 iguais.

File List atual:32 inputs enumerados com paths/SHA256 no
`docs/implementation/024-postgres-js-adapter-delivery.md#manifest-de-inputs-atuais-para-o-coordenadorqa`;
inclui os13 arquivos novos Dev, três templates, compartilhados da allowlist e quatro
docs. `run-consumer.mjs` é input reaproveitado, sem nova edição nesta continuação.
Este apêndice e o delivery são registros Dev adicionais, excluídos do agregado para
evitar autorreferência. Agregado32:
`06bda4808dd2726b742c82504e7254812da0a964d42b4536dbdd856ed55a50e6`.

Não implementado como prova: **AC10 lost-ACK NOT_MEASURED**, ACKs lifecycle
individuais NOT_EXPOSED e injeção focal de rollback/recovery diferente por API
pública indisponível (recortes AC08/09). Transporte setup opaco não mede esses ACKs.
Todos os ACs continuam pendentes de execução/aceite independente024; não promover
essas lacunas a PASS nem reaproveitar receipts022/023 como candidato novo.

Memória consultada: sim, resumo do coordenador e briefing/handoff-list read-only,
sem consumir outra frente. Docs: postgres4.1.0 versionado reaproveitado; grounded-docs
próprio Drizzle pg columns/Node net (rolling), confrontado com DrizzleRC.5 e alvo
Node26.13.0. Motivo da continuação: **finding real G024-DEP-01**, sem retrabalho de
prompt; tentativa de patch reaplicada é falha própria de edição, sem replay runtime.

### QA Results — veredito final e proveniência de encerramento

**reviewer:** sessão QA independente `ses_e42ea3e49ffedEz58rpCRr5QMT` (QA R15)
**verdict:** PASS (pleno, `deliveryApproved: true`)
**reviewed_revision:** digest determinístico do candidato — agregado SHA256 do
"Manifest candidato R16" (34 inputs) em
`docs/implementation/024-postgres-js-adapter-delivery.md`:
`889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`
**relatório completo:** `docs/qa/024-postgres-js-adapter-review-r15.md`
**closure-key:** `024:digest:889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`

Histórico de 16 rodadas de QA/Dev (R1–R15, achados F024-R1-01 a F024-R14-01,
todos resolvidos ou aceitos com limite documentado) em
`docs/implementation/024-postgres-js-adapter-delivery.md`. AC01–18
individualmente conferidos em R15: 17 PASS pleno; AC10 (`PJ04-UNKNOWN`/
lost-ACK individual) no mesmo limite de design já aceito desde a
transição Review anterior, sem regressão. [closure-key: 024:digest:889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c]
