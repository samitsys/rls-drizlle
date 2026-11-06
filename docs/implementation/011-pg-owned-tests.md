# 011 — Testes reais do contrato pg-owned

**PG_OWNED_TESTS_READY_FOR_COMBINED_QA. Implementação Test8 no root, não aprovação.**
Oito paths reais escritos com patch; produção Dev6 não foi lida como WIP nem
alterada. Nenhum gate, build, emissão, instalação, JS, teste ou DB executado pelo
autor. AC3 integral continua dependente de prova nativa nova.

## Contrato e proveniência

Desenho **completo**, 732 linhas, lido: `011-pg-owned-transaction-design.md`, SHA
`9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`; ADR0008 SHA
`5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`.
PO GO/Story InProgress SHA
`b983aaeab567fcd2363602454ee690bd89b600bb514fd3b306ab24721b89c779` e plano§17
reaproveitados. Nenhuma API foi inferida do trabalho paralelo do Dev.

Sources anteriores foram recuperados dos FINALs, não de JS/outputs:
unit26 `3e5ec995…`, integração leaf `69b00c1d…`, types `ad32804e…`, schema
`1bd83613…`, active child `955eead9…`. Settlement tem um source próprio e refs
herdadas; handoff-oracle contém **só integration**. O delta params/setter/seleção15
`953e612c…` foi reconciliado com o novo setup pg: params/query ausentes no erro
nativo, não o antigo contrato Drizzle, e partição15/progressão antes/depois mantida.

Baselines antes da escrita: types009 existia com
`1f4c3826e439ca1162da501e0be5ca6bd052c3ac69c4c671ea7ee0af6c7609b9`; demais sete
targets e os records novos ausentes. A ausência inicial usou `Path.exists`;
checagem explícita de arquivo regular/ancestors sem symlink foi registrada no
freeze, não inventada retroativamente. Parent UTF-8, baselines e diffs dos oito
paths ficam no [JSON](evidence/011-pg-owned-tests.json).

## File list / freeze

Todos sob `packages/tenancy/`:

| Path | SHA-256 |
| --- | --- |
| `tests/sql-executor.test.ts` | `b88c37b922915ad85ea00070de94eacc90d9326c41a154fa6e25e3a84473923e` |
| `tests/sql-executor.integration.ts` | `669016c378e1b372bf5a2716f346819a73f77b193ca154354ad1307a39862b25` |
| `tests/executor-implementation.types.ts` | `7d06dbe0d6b7873ee0bd52dddc8541ce00b6cf31ea813a8d075498ceaea99457` |
| `tests/executor-contract.types.ts` | `a423ed5a22ac84ce7076a34799bb8a308d7b9874bb2aca47c92f2f2c7bd6b43c` |
| `tests/transaction.test.ts` | `0e7498cf40b11a40fbb802a8352383d0fa185ae2cdc9362b171edb0ed1cf6481` |
| `tests/support/sql-test-schema.ts` | `1bd836135ac907998f45c380339136670aecf2d10b69a51a13bd5612aa40f52a` |
| `tests/support/active-client-fault.ts` | `3e022e8168f5e3c893b5805ad3c680626211b36d0839ba2e4623d6cea62e47eb` |
| `tests/support/pg-owned-transaction-fault.ts` | `540dd5ce033aa12575eb09317ccaa320839997dc9297aa6aca0bc3894740bbd7` |

Não é entrega staged: esses arquivos estão materializados. Schema permanece
byte-idêntico. Não foram escritos produção, core, helpers010/oracle18, scripts009,
manifest/lock/config, AGENTS/README, histórias/plano/QA/coordenação ou FINALs antigos.

## Controles e tipos — autoria, execução0

- **26 controles L01–L14/O01–O12 preservados:** bodies byte-idênticos ao settlement
  após descontar só o import type novo. Incluem falsy/opaque, release-once, callback
  retida após rejeição precoce e transaction retida após callback/O12. Controles
  antigos com dois parâmetros continuam legítimos no seam com terceiro health guard.
- **9 PGC:** P/R/E/L/C com cleanup anterior ao resultado, callbacks promovidos,
  root Q, falsy/Object.is, erros distintos de mesma mensagem e Aggregate externo
  opaco; fallback já pertencente a client/cleanup não é antecipado. Readers são
  exercidos independentemente, lançando ou entregando snapshot JS malformado, sem
  exigir identidade não especificada de repetidos erros internos. Hook opcional e
  leitura pós-release, além do terceiro `assertHealthy`, são cobertos.
- **21 M:** root/setup SQL sem work, rollback secundário separado, nested2+ e
  sequências1/2/3, recuperação child, abort capturado root/child, sibling starting
  (segunda chamada antes de qualquer await)/active e parent BUSY,
  INCOMPLETE+drain e root P com child em voo, retained child/root/alias não revogado,
  limite puro seguro, SAVEPOINT/RTO/RELEASE falhos, root rollback falho, COMMIT
  incerto/unconfirmed sem retry, observe puro/single-use e manager+lease juntos.
  M20 exige `[P,R,E,L,C]`; M21 exige `[Q,P,R]` com P Aggregate externo opaco.
  Sentinelas são TDb/client genéricos próprios e **port de comandos fechado real**,
  nunca PoolClient/NodePgTransaction/driver fake ou implementação do manager no teste.
- Total **56 grupos autorados**, não56 PASS ou cenários SQL. Snapshot ACK inválido
  no port é uma rejeição do adapter representada por erro próprio; não fabrica
  QueryResult. ACK pg real é objeto da prova nativa `commit-tag-rollback` abaixo.
- **009:** 16 IDs/directives, statements, espaços, linhas e colunas conservados;
  arquivo continua88 linhas. Positivos migram `.db`; só o callback dos negativos
  de query vira `async ({ db: tx }, tenant)`. Scripts/oracles/repaired checks intactos.
- **011:** 36 negativos, incluindo os21 anteriores adaptados e15 de API própria;
  Equal/NotAny para view Pick exato/overloads, RQB, SELECT/RETURNING, raw/arrays/
  objects, prepared/CTE, TResult/nesting e metadata readonly. Sem tx.select antigo,
  lifecycle/client/internals/cache no view, snapshot/setTransaction ou child options.

Mapa de cada grupo/oracle e linha/statement original009 está no JSON. Checagens
foram textuais; nenhum claim de diagnóstico/código/hash de erro TSC novo foi feito.

## Integração e child de disponibilidade

Os20 IDs SQL originais, dois handoffs e oracle fechado18 permanecem. Functions
authorization/semantics/reuse/handoff são iguais após normalizar apenas `.db`;
`ownedPool` e `armNativeDiscard` não mudaram. Setter exige **DatabaseError pg**,
42602 e textos exatos, work0/discard/end/remove, P0 ausente/substituto/B/oracles;
não exige wrapper/query/params antigos. `nativeErrorMatched` não promete observar
SQL pelo erro; diagnóstico simples guarda stage/counters e código5 sanitizado
antes das assertions, sem copiar o coletor900 da triagem antiga.

Seletores fechados anteriores preservados: `--case SQL01-SETTER-FAULT`,
`--case SQL_REMAINING_15`, `--case ACTIVE-CLIENT-HANDOFF`; sem args é full.
Modo15 não repete AUTH/CTX/setter e conserva12 markers de função before/after.
Full acrescenta **PG-OWNED-ROOT-OPTIONS**: authorizer retido, options do caller
mutadas depois da captura e settings nativos serializable/read-only/deferrable
verificados por query, mais SELECT A positivo/oracle18. Não é uma matriz especulativa.
Há21 IDs no full e handoff2 focal; markers históricos46 não são somados como PASS novo.
`complete:false`, exit parcial e pendências nativas/sinais continuam explícitos.

`active-client-fault.ts` usa `.db` e conserva CONFIG/PAUSED/CLIENT_END/RESUME/
WORK_SETTLED/END. Acrescenta signalScope/abort antes de recursos e mantém **sem
client.error externo** na lane fatal/availability. OLD histórico usa child955
arquivado; novo hash exige admissão. reasonKind desse child **não é prova de AC3**.

## Child novo: protocolo fechado `pg-owned-v1`

Entrypoint compilado fixo: `tests/support/pg-owned-transaction-fault.js`, argumento
único `--pg-owned-transaction-fault-child`. Import estático da factory real do
mesmo snapshot admitido. Nenhuma opção/caminho de implementação público ou MJS
novo. O parent I/O aceito será adaptado pelo owner independente após review.

**CONFIG**: exatamente `{type:'CONFIG',run,scenario,endpoint}`; run32hex e enum
abaixo; endpoint apenas host127.0.0.1/port inteiro/database fixture/user fixture_app/
password48hex. Formato não prova ownership: parent verifica daemon/fixture/endpoint
antes de enviá-lo e fecha env herdado. Child verifica PG180006, role efetiva/PID,
super=false/BYPASS=false/memberships0. Toda unidade usa factory/queryview reais.

**RESUME**: exatamente `{type:'RESUME',run,phase}` para a única fase pendente;
somente `verify-unit` exige também `committed:boolean`. Args/nonce/fase/keys
desconhecidos falham. Duplicatas não são toleradas. Gates não cancelam unidade:
deadline/abort tornam a execução inválida, liberam espera e passam pelo drain.

Saídas fechadas: READY; eventos/gates abaixo; CLIENT_END; END. Gates levam
`type,protocol,run,scenario,phase,backendPid,ownedBackendPids,proof`. CLIENT_END leva
`unitBackendPid,endedClients,unitPhase,callbackSettled` e IDs fixos do caso: **não
atribui o PID inicial a todo client posterior**. END leva ok, IDs e proof, com
run/scenario null apenas em falha antes de CONFIG. Proof tem apenas stages
constantes, booleans/counts. PIDs são IDs owned públicos, refs/erros ficam em RAM.

| Cenário / gate de work | Ação causal do parent e resultado exigido |
| --- | --- |
| `root-rollback-healthy` / WORK_THROW_READY, `root-work` | RESUME; P deliberado; encaminhar ROLLBACK do produto, ACK+Ready I; caller recebe exatamente P, canário desfeito. |
| `root-rollback-fault` / mesmo | Após gate, reter **ROLLBACK real** sem encaminhar, até rejeição nativa de pg.query_timeout; sem timeout do supervisor como R. Discard/end devem fechar backend; `[P,R,...eventos]`. |
| `savepoint-recovery-healthy` / CHILD_THROW_READY, `child-work` | Encaminhar ROLLBACK TO+RELEASE; child rejeita P; RESUME after-child; parent continua e COMMIT preserva outer160, não inner161. |
| `rollback-to-fault` / mesmo | Reter RTO até rejeição real; child captura P. Em CHILD_REJECTED/after-child, encaminhar o frame original retido/ACK/Ready T para restaurar transporte, então RESUME; root rollback ACK, nunca COMMIT. |
| `release-fault` / CHILD_RETURN_READY, `child-return` | Child nominal; reter RELEASE até rejeição pg S; child recebe S real. Restaurar frame/ACK no after-child e RESUME; root não COMMIT; final conserva a **mesma ref S** capturada pela API child. |
| `release-after-rollback-fault` / CHILD_THROW_READY | RTO confirmado; reter RELEASE até S real; child recebe P intacto. Restaurar transporte no after-child; root rollback e final `[P,S,...]`. |
| `child-root-rollback-combo` / CHILD_THROW_READY | RTO retido rejeita nativamente; só após CHILD_REJECTED cortar socket owned e aguardar CLIENT_END antes de RESUME after-child. Root tenta `client.query(ROLLBACK)` fechado, capturando sua rejeição efetiva. Final `[P,Rto,Rroot,...E]` com duas refs SQL distintas e anteriores às refs de eventos. Não afirmar frame root enviado em socket já encerrado. |
| `commit-healthy` / COMMIT_READY, `root-work` | Encaminhar COMMIT/ACK; resolve TResult, release normal, outer160 confirmado. |
| `commit-unknown` / mesmo | Encaminhar COMMIT do produto, observar ACK/Ready no wire mas ocultá-los do client; pg.query_timeout rejeita K real, discard, zero replay/ROLLBACK. Oracle distingue efeito ocorrido; caller permanece incerto. |
| `commit-tag-rollback` / COMMIT_READY | Work capturou divisão por zero **real, causa22012**, após inserir canário. COMMIT responde ROLLBACK; API deve rejeitar COMMAND_UNCONFIRMED, não retornar TResult/repetir/fabricar rollback. |

P é um **AggregateError externo próprio do work**, com um inner conhecido, nunca
injetado como erro de driver. Child compara P por identidade, mantém seu conteúdo
opaco e rejeita aggregates intermediários nos secundários nativos. Refs reais
entregues pela API root/child e ordem do Aggregate da biblioteca são comparadas em
RAM e novamente após cleanup/Pool.end. Nenhuma identidade entre processos é alegada.

Esta lane AC3 instala **witness client.error regular público** para guardar refs
de eventos em RAM e separá-las dos secundários SQL no protocolo timeout. Portanto
**não substitui a lane fatal/HIGH sem handler externo**. Para combo exige evento
native CUT e exatamente dois secundários não-evento, distintos, na ordem Rto/Rroot;
demais faults timeout exigem um. Nenhum unknown/cause/stack/message/SQL/params é
serializado. END.ok/contagem isolada não é oracle suficiente: validade depende do
source admitido + causalidade exclusiva/frames/ACKs + witnesses/oracles do parent.

### Lifetime e verificação externa obrigatória

Pool owned max1: conexão2s, query4s, statement3s, close6s (HOST_LIMITS010 inalterado);
idle-in-transaction **24s só neste Pool de teste** para os gates/faults; nenhuma
configuração nova da biblioteca. Hold nativo não é sleep: parent confirma comando,
socket/PID e prévias queries/Ready settled. Frame desconhecido, warning espúrio,
precondição perdida ou timeout do supervisor → falha/inconclusivo, nunca R aceito.

Após resultado, **UNIT_RESULT/verify-unit** retém caller Pool.end. Parent comprova
wire, ausência do backend descartado e oracle exato18 ou **19 literal** com outer
TEXT parent160/A/`${run}_pg_owned_outer`, catálogo intacto. ACK committed é dado
da verificação independente, não muda a classificação COMMIT unknown do caller.
Se committed, child inicia unidade autorizada de cleanup, verifica rows1/160,
inner161 ausente e DELETE RETURNING160. Em **CLEANUP_DONE/verify-cleanup**, parent
confirma oracle18 antes de permitir Pool.end. Após END, confirma todos PIDs ausentes,
proxy/socket/Pool/grupo closed antes de Docker; healthy idle backend só desaparece
após caller Pool.end. Permitir no transporte uma segunda geração sequencial de
client para cleanup de COMMIT unknown, nunca segundo fault concorrente.

SignalScope/abort são reais e anteriores a recursos; isto **não executa prova de
sinais**. Todas queries, callbacks e descendants são aguardados pela API; não há
Promise.race, query/error fake, monkeypatch ou cancelamento presumido. Cleanup
inconclusivo é END.ok=false/resíduo e exige rescue independente por ownership; não
destruir fixture para esconder backend. O autor não escreveu parent/proxy/supervisor.

## Execuções e fan-in

1. Leitura integral/hashes/baselines e materialização por patch dos FINALs.
2. Autoria real Test8 contra §2/§3, sem importar/executar WIP Dev.
3. Conferências Python de texto/hashes/16 statements009/case-map; snapshots de
   autoria preservados. Novas leituras refletiram M21/drain/RootOptions, sibling starting e o guard
   contra aggregate SQL intermediário, **não rerun de testes/gates por relatório**.
4. Freeze dos oito sources/parents/diffs, records e cleanup apenas do TMP próprio.

Sem falha de parser/instrumentação nesta frente. Pré-check symlink tem a limitação
documentada acima, não resultado de produto. Zero DB/probe antigo/OLD/JS/TSC/lint/
test/build/install/gates; sem MCP midtask/subagente/monitor/supervisor/polling ou
recursos nativos. Filhos background/grupos novos0; não inventar PIDs de ferramentas
foreground. TMP/aux próprios removidos depois de persistir/verificar bytes.

Históricos07f0/26units/e382/SQL20/235876ca/handoff1c20/OLDNEW4f82 são somente
baseline/oracles/transport reutilizáveis. **Não PASS do código novo.** QA independente
receberá Dev FINAL + este Test FINAL, fará um freeze combinado e uma rodada dos
gates/admissão/recibo conforme desenho§11C. G3 native1/exact7 não é TSC PASS;
Node26.13/TS7/RC.5/strict/EOPT/skipLibCheck:false intactos, G4/G5 sem waiver, AC3
integral e sinais/artefato/consumer continuam a provar. Nenhuma autoaprovação.

Memória consultada: **sim — prompt/FINALs reaproveitados; sem novo MCP**.
