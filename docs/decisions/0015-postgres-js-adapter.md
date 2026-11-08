# ADR0015 — Adapter postgres.js com Sql dedicado exclusivo

## Estado e autoridade

**Desenho GO_CONDITIONAL, sem prova runtime nova ou parecer QA.** A escolha humana
posterior **“Sql dedicado exclusivo (Recommended)”**, informada pelo coordenador
nesta continuação, resolve a decisão de ownership do blocker anterior F024-OWN-01.
O algoritmo de admissão/quarentena abaixo substitui o empréstimo compartilhado;
implementação depende de story admitida por SM/PO e validação independente.
Para a lacuna de evidência F024-R1-02, ver emenda focal final e design024§12;
o mecanismo test-only está fechado, mas a QA024 R1 FAIL não é superada por desenho.
ID0015 confirmado livre na execução inicial. Frente X02-04, item13497209352, contrato em
[024-postgres-js-adapter-design.md](../implementation/024-postgres-js-adapter-design.md).
Não cria/transiciona story024; a numeração do documento não reserva story ao SM/PO.

O usuário aprovou X02 completo em etapas, adapters opcionais no pacote atual e,
segundo o despacho atual, planoALL01 com “Aprovar e implementar”. Isso autoriza
fechar contratos/stories/validação, **não** encerrar arbitrariamente pool alheio,
alterar o core congelado, publicar/push/PR/merge ou compor WIP na main.
Não repetir a escolha já feita entre adapter, kernel e pacotes separados.

## Contexto verificado

- Story022/B0–B5 Done e QA R6 PASS scoped são entradas encerradas. Fechamento
  `docs/implementation/evidence/022-core-closure.json`, SHA256
  `c116c7a1a323f639a6edcaaee7aa047b3d05be161926c95a20088938b296b094`.
- B3 provou viabilidade de tipos ESM/CJS e runtime focal PostgreSQL real em26
  transações com prepare true/false, após patches explícitos020/022. Não é adapter
  completo, suporte CJS runtime geral ou prova da janela lost-ACK.
- Pins preservados: postgres4.1.0, Drizzle1.0.0-rc.5, pg8.23.1,
  TypeScript7.0.2, Node26.13.0 e Nest12.3.3. Nenhum install/probe foi repetido.
- A rota pública válida é `drizzle({ client: rootSql, relations })` →
  `db.transaction` → `Sql.begin`/`TransactionSql`; não `drizzle(reserved)`, fake
  Pool ou monkey-patching. ACKs individuais BEGIN/COMMIT/ROLLBACK são opacos.

## Alternativas arquiteturais A/B/C

| Alternativa | Resultado / tradeoff |
| --- | --- |
| A — adapter opcional no mesmo pacote, entrypoint `/postgres-js` | **Abordagem já aceita.** Lifecycle e tipos nativos próprios; helpers privados existentes apenas onde forem sound. Evita regressão pg, exige provas driver-specific; ownership agora exclusivo conforme decisão posterior |
| B — kernel transacional genérico pg/postgres.js | Rejeitada nesta expansão. Forçaria refactor do executor validado e falsa equivalência de ACK/acquire/release; não resolve a ausência de descarte público |
| C — pacotes separados | Rejeitada nesta expansão. Aumentaria distribuição/versionamento sem necessidade demonstrada; não resolve lifecycle. Não criar outro package/workspace |

## Decisões de desenho sem novo aceite de produto

1. Factories fixadas: `createPostgresJsTenantDatabase` e
   `createPostgresJsContextDatabase`, exclusivamente em
   `@rls-drizzle/tenancy-internal/postgres-js`; export adicional
   `PostgresJsAdapterError` restrito a esse entrypoint. Nenhum reexport root/wildcard.
2. Inferência sobre `PostgresJsDatabase<R>`/transação RC.5, sem casts para
   `NodePgDatabase`, Pool ou Sql falso. Query-only surface explícita no contrato.
3. Autorização/captura/contexto015–017 reutilizados sem alterar seus21 arquivos
   congelados; ownership do recurso não é deduzido de shape TypeScript.
4. Futuro peer `postgres:4.1.0` opcional; tornar `pg`/`@types/pg` opcionais
   preservando pins e lanes pg. Drizzle continua peer obrigatório neste delta.
   Mudanças compartilhadas serializadas por integrador, após QA023 e admissão.
5. Nest postgres.js é X02-05 posterior: mesma seam privada022, sem registry novo
   de registro Nest, sem editar módulo pg por conveniência.

## F024-OWN-01 — blocker anterior preservado, não falha runtime medida

Declarações e runtime **instalados** postgres4.1.0 mostram:

- `types/index.d.ts:914–942`: `TransactionSql` não tem close/end/release;
  `ReservedSql.release():void` não recebe discard. `Sql.close()` e `end()` têm
  escopo de pool (`:893–896`), não de conexão reservada.
- `src/index.js:219–238`: `begin` adquire lease interna e a libera em `finally`,
  antes de o adapter observar settlement da Promise externa. `scope` usa
  `Promise.race` com `lease.closed`; perder a conexão não espera automaticamente
  callback desanexado (`:233–235`).
- `src/pool.js:729–741`: release devolve conexão com status idle ao pool; se não
  idle, fecha. Não executa reset de GUC de sessão nessa passagem.
- Resíduo **de sessão** detectado por preflight não desaparece com rollback de
  uma transação que não o criou. Portanto release idle não prova limpeza. Isso
  não acusa falha do B3: o fault B3 de preflight era LOCAL e o probe era dono do pool.
- `src/pool.js:817–823`: close atua em todas as conexões, marcando leases ativas
  para retirement. Fechar depois da rejeição não fornece atomicidade
  “quarentena desta conexão antes de outro borrower”. Nem `max:1` sozinho nem
  flag de `prepare` resolvem a fila externa ou acesso direto de outro consumidor.

Não há API pública local suficiente para especificar **descarte seletivo de
lease** com rootSql emprestado/compartilhado. RESET/DISCARD após a rejeição pelo
root pode atingir outra conexão; dentro da transação não equivale a reset de
sessão confirmado após fim. Não inventar `release(true)`, `reserved.close()`,
acesso a `lease.connection`, cancelamento como descarte ou terminate administrativo.
Isso bloqueou o contrato completo sob **empréstimo compartilhado**, não a
viabilidade CRUD/LOCAL ou a abordagem opcional aceita. Os fatos continuam válidos;
a decisão posterior muda o ownership, não cria descarte seletivo no driver.

## Histórico da escolha e decisão humana posterior

Foram encaminhadas três alternativas delimitadas:

1. **Sql dedicado exclusivo com autorização explícita de fechamento do pool em
   fault**: consumidor continua criando o Sql e sendo responsável por `end()`;
   adapter recebe direito explícito de `close()` para quarentena. Exige contrato
   adicional de exclusividade, coordenação de entradas/filas e drain antes de
   reutilização. Deve impedir novas operações na janela release→close e rejeitar
   compartilhamento entre instâncias. Não está provado por B3; detalhar e validar
   esse algoritmo antes de GO, sem prometer concorrência arbitrária no mesmo Sql.
2. **Sql exclusivo novo por operação**, com ownership de fechamento transferido
   ao adapter por uma factory de aquisição: evita reutilização de pool contaminado
   entre operações, mas muda API/lifetime e custo de conexão. Exige novo desenho
   exato, fechamento obrigatório e prova própria; não alegar ganho de eficiência.
3. **Manter rootSql emprestado sem autoridade de fechamento**: X02-04 permanece
   bloqueado para o requisito atual. Só avançar com outro mecanismo público
   demonstrado ou redução explícita de escopo aceita; não rebatizar unsupported
   como adapter completo.

**Opção1 escolhida explicitamente pelo usuário:** “Sql dedicado exclusivo
(Recommended)”. Opções2/3 não são a política implementável desta revisão.
Não pedir novamente a escolha já feita. O termo “validar antes de GO” acima
descreve a exigência do blocker original: agora há GO_CONDITIONAL de contrato,
e não declaração de prova runtime ou aprovação da implementação.

## Algoritmo escolhido e consequência de concorrência

- Campo obrigatório nas duas opções: `ownership:
  'exclusive-consumer-owned-close-on-fault'`. Ausência/boolean/outro literal é
  config inválida. Sql novo, ainda não usado, criado e terminado pelo consumidor;
  seu uso é exclusivo pelo adapter desde a criação até `shutdown()` e `sql.end()`.
- Registry privado `WeakMap<Sql, Claim>` único do módulo de ownership do adapter,
  compartilhado pelas duas factories. Claim síncrono antes de construir Drizzle;
  duplicata rejeita sem tocar no Sql. Tombstone não é removido em shutdown/fault.
  Não é auth capability ou registry Nest; outra cópia do package não é coordenada.
- **Uma operação root por Sql, fail-fast, sem fila de espera.** Authorizer é
  awaited e resolução capturada antes do claim operacional; transição síncrona
  `ready→active` imediatamente antes de chamar nativeDb.transaction. Segunda
  operação autorizada recebe POSTGRES_JS_BUSY, sem BEGIN. Não prometer throughput
  paralelo no mesmo Sql; aplicações que precisarem de sobreposição usam Sqls
  dedicados distintos. Não criar pool/fallback implicitamente.
- Owner operacional mantém gate fechado até settlement nativo **e** callback
  gerido/children drenados. Release interno não abre o gate. Falha de setup,
  callback root, SQL swallowed, rollback, commit ou conexão coloca `quarantining`;
  nenhum novo BEGIN é aceito nessa fase. Sem erro, retorna `ready` sem close e
  preserva reuse/prepared saudável.
- Na falha: capturar primário, aguardar settlement nativo e todos callbacks
  geridos/children; chamar o método público Sql.close capturado exatamente uma
  vez; exigir fulfillment e stats públicas todas zero. Só então `ready` novamente.
  Se close/stat falhar ou limpeza não puder ser confirmada: `faulted` terminal,
  sem retry/reset automático. COMMIT incerto continua incerto mesmo após close.
- Promise.race com lease.closed não libera gate: o callback observado na entrada
  permanece no drain. Novo `tx.db`/savepoint é negado após invalidar frames; handles
  já extraídos não são revogáveis e detached work é fora do contrato. Callback que
  nunca resolve não tem drain finito garantido; novas entradas continuam negadas,
  sem factory/bootstrap aguardando uma Promise global de prontidão.
- Savepoints públicos seriais ficam **dentro** da operação root e não passam pelo
  gate root; parent/child guards e rollback sentinel impedem deadlock de nesting e
  sucesso falso. Falha de child recuperada não exige fechar pool se o parent/commit
  permanecer íntegro; recovery incerto tainta o root, mesmo se o caller capturar.
- `shutdown():Promise<void>` é terminal e sem SQL: em ready sela closed; em active,
  quarantining ou faulted rejeita imediatamente com código próprio, sem esperar
  a operação e sem abrir gate. Isso evita `work→await shutdown→await work`.
  Consumidor para novas requisições, aguarda suas operações e chama shutdown,
  depois `sql.end()`; o adapter jamais chama end. Close em fault não é end.

Exclusividade é contrato com aplicação confiável, não propriedade inferida por TS
ou WeakMap. Proibidos uso direto de rootSql, mutação de métodos/options, queries
em callbacks do driver, listen/subscribe/reserve/end concorrentes, compartilhar
entre cópias do pacote e reusar builders/prepared fora do escopo. Sem essa premissa
o argumento release→close não é válido. Não alegar que Pick ou RLS sandboxam código
hostil da aplicação. Algoritmo exato/erros e casos de prova estão no desenho024 §6–9.

## Consequências e parada

Contrato revisável fechado no recorte exclusivo/fail-fast: **GO_CONDITIONAL**
para SM/PO elaborar/admitir story, não para ignorar implementação/testes. Não há
blocker causal novo identificado por leitura; close/stats/drain e negative cases
precisam de prova no adapter real. Findings de runtime reabrem o ponto específico.
QA023 PASS/cleanup concluído foi comunicado pelo coordenador; isso não valida024.
ALL01 e Nest05 continuam posteriores, core21/pg/pins/flags intocados.

Na execução inicial não houve nova consulta postgres via grounded-docs. Nesta
continuação foi **reutilizada a consulta versionada feita agora pelo coordenador**:
`https://raw.githubusercontent.com/porsager/postgres/v4.1.0/README.md`, via
grounded-docs, transactions/cancel/timeouts/cleanup/reserve. README e declarations/
runtime locais foram relidos para validar begin/close/end/release. Nenhuma medição
nova, compiler, probe ou teste. Docs rolling pg/Drizzle/PG18 não substituem essa
fonte. Bibliotecas consultadas: postgres4.1.0 e Drizzle1.0.0-rc.5 locais;020/022
reaproveitados. Novo motivo de execução: decisão humana posterior, não retrabalho
de prompt. Escritas restritas aos mesmos dois documentos; parar após revisão.

## Emenda focal — F024-R1-02 / witness TCP de protocolo público

**GO_CONDITIONAL do mecanismo test-only**, não PASS do produto. Leitura integral
de `docs/qa/024-postgres-js-adapter-review-r1.md` confirma FAIL R1 em lint native1
e lacunas AC08/09/10: lost-ACK NOT_MEASURED e recovery sem razão diferente provada.
F01 foi comunicado como remediado estaticamente; esta missão não o executou.
História R1 e fundações014/022/023 não são alteradas. Ownership Sql exclusivo já
aceito não é perguntado novamente, nem equivale a waiver dessas provas.

Decisão técnica focal: permitir witness **privado de teste** entre o único Sql
victim e PostgreSQL owned local, sslfalse. Frontend bytes são opacos; parser
backend incremental/bounded classifica somente CommandComplete C com cstrings
COMMIT/ROLLBACK exatos. Reter o frame inteiro antes de encaminhar qualquer byte,
pausar/reter suffix (inclusive Z), confirmar outcome por oracle direto independente
e só então destruir o pair owned. Sem fake Sql, patch/monkeypatch do driver,
protocolo em produção, captura de credenciais/rows/SQL ou novo privilégio/admin.

Contrato detalhado e precedência em **design024 §12**: frame≤1MiB, C payload≤64B,
queues≤256KiB/direção/pair,4096frames/pair,2pairs simultâneos/4aceitos por witness;
quatro cenários sequenciais≤12000ms cada, hold≤4000ms, oracle≤2000ms. Backpressure,
deadlines, malformed/EOF/bounds e teardown falham fechado apenas na fixture.
Nada é executado nesta missão documental.

Casos futuros source **e** instalado obrigatórios:

1. `PJ04-WIRE-COMMIT-LOST-ACK`: C/COMMIT retido, oracle vê marker committed antes
   do drop, API pending e gateBUSY; depois rejeição/close/stats0 e novo tenant limpo.
   Outcome servidor conhecido nessa execução, caller rejeita sem ACK/rollback certo.
2. `PJ04-WIRE-ROOT-ROLLBACK-ERROR` e
   `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`: C/ROLLBACK retido, oracle independente
   confirma ausência **e** INSERT do mesmoPK sem conflito seguido de rollback;
   drop causa erro nativo secundário distinto preservando primeiro primário,
   inclusive undefined, sem falsa resolução/reenfileirar operação.
3. `PJ04-WIRE-CHILD-RECOVERY`: child lança primário, C/ROLLBACK do recovery fica
   retido enquanto parent aguarda. Mesmo oracle, drop e captura pelo parent não
   podem neutralizar taint: root rejeita com primário+secundário real. Root rollback
   sozinho não cobre essa obrigação child de AC08.

NOT_EXPOSED permanece a descrição da **API**, não é trocado por ACK público
inventado. Novo literal de prova `COMMIT_ACK_LOSS_MEASURED` exige quatro cenários
reais/asserts/causalidade e validators independentes; R1 NOT_MEASURED não muda.
Não generalizar uma janela medida para todas as perdas de conexão, durabilidade,
failover, ACK de BEGIN/SAVEPOINT/RELEASE ou suporte universal. Close não é rollback.

§10 do design enumera exatos dois arquivos test-only novos e seis arquivos de
casos/integração/materialização/schema/contraprovas existentes permitidos para
futura remediação. Production src/core21/harness/manifests/locks/deps/flags/guards
fora do delta; nenhuma extensão genérica de allowlist. Relatórios posteriores são
dos responsáveis, com QA R2 independente e provas owned, sem editar QA R1.

Documentação nova reaproveitada: grounded-docs do coordenador, PostgreSQL18
`protocol-message-formats.html` e `protocol-flow.html` versionados; saída salva
`/Users/satanare/.local/share/opencode/tool-output/tool_1b98b8ad2001TXglkFQjn0ajLp`,
trechos C/Z/Simple Query lidos. READMEpostgres4.1.0/Node net da tarefa e runtime
local confrontados, sem alegar medição PG18.6. ExecuçãoArchitect nova por **finding**,
não retrabalho de prompt; escritas somente ADR0015/design024, sem código/probe/
compiler/test/network/recursos. Memória consultada: sim. Parada no contrato fechado;
eventual impossibilidade causal observada pelo Dev vira finding, nunca PASS por
renomeação de NOT_MEASURED ou autoaprovação.
