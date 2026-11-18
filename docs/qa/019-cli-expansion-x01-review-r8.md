# QA019/X01 — rodada independente R8

**Veredito: PASS no recorte local experimental. `deliveryApproved=true` nesse
recorte, sob a admissão ADR0010 já vigente.** X01-R7-01 resolvido por evidência
própria: validator completo sobre preimages reais R7 dentro dos mesmos30s e,
depois, consumidor/exemplo com finalização independente e **native0 reais**.
**152/152 casos instalados PASS,64/64 X01, quatro faults reais PASS.**

Não é TSC/G3 strict PASS, compatibilidade geral ou autorização de release público.
Story continua **Review** para reconciliação do coordenador; QA não a transicionou.
R7 permanece FAIL/CANCELLED/SIGKILL histórico, sem reclassificação ou edição.

## Escopo, mudança e freeze

WT único: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
Plano `docs/implementation/019-retained-validator-remediation-plan.md` lido
integralmente. Motivo: **finding real X01-R7-01 +código novo de validator/unit**.
Autor não executou gates/runtime; esta é a execução independente autorizada.

Freeze31 **`e5877ae48af4565060771f9dc929d77b98e33c89a06c474a2d699c192a5bae01`**
antes/depois, método path/SHA/JSON ordenado já usado. Somente dois paths mudaram:

- `tests/installed-consumer.integration.ts` SHA
  `20a0f1c06e62e52174970a938f3340ed1bbc8e736b4d920d033768151350b354`.
- `tests/package-content.test.ts` SHA
  `411069ecd68c2107c7b9d80dd2b5b3b315478dfcd0ee2995324270e90f236081`.

Prefixo dos dois: `packages/tenancy/`.29 outros arquivos idênticos, incluindo
produto/PG/wire/facts9. **1100 históricos R1–R7,11 provas de reuso e599 arquivos
do checkout preservados**. Sem escrita QA em fonte/teste, story/ledger, configs,
pins/templates/deps, parent018/consumidor externo/origem. Nenhum agente adicional.

Delta revisado: snapshots locais `ownFields/ownField` validam prototype plain/null,
keys string sem Symbols, descriptors próprios data/enumerable sem invocar getters.
Canonical mantém ordenação/bytes e revalida por chamada, sem cache global.
GraphPairs usa lookup no snapshot validado; não varre o mapa inteiro por nome.
Checks de bytes/inputs/config/graph/native compiler/pins/TSFILE/roots/outputs e
identidades continuam presentes. A chamada final `checkRetainedEmissions` no
entry permanece antes do marcador/exit. Nenhum bypass ou budget aumentado.

Os deltas foram lidos antes dos gates. JS R7 real foi preservado com receipt/hash,
sem execução stale, e o diff emitido completo R7→R8 revisado após compilação normal.
Diff de teste TS tem preimagem inversa integral verificada. Uma tentativa de
reconstruir a preimagem TS do validator não bateu o SHA e **não foi aceita como
histórico**; usaram-se pins exatos e preimagens JS reais, não texto inventado.

## Gates R8 — uma vez cada

Node26.13.0/npm11.20.0/TypeScript7.0.2/Nest12.3.3/Drizzle1.0.0-rc.5/
pg e @types/pg8.23.1/mysql2dev3.24.6/PG18.6. Sem upgrade/instalação WT.

| Comando | Native / resultado |
| --- | --- |
| `npm run lint` | **0**, zero warnings/errors |
| `npm run typecheck` | **1**, exatos quatro TS2420 admitidos, unexpected0 |
| `npm test` | **0;1047/1047**, fail/cancel/skip0 |
| `npm run build` | **0 wrapper; full1/target1/emitter2** condicionados |

Strict/EOPTtrue e skipLibCheckfalse preservados nos grafos reais. Somente admissão
ADR0010, sem supressão/patch/shim/waiver novo ou restauração de receipt. Tipagem
nativa permanece não zero: **não é TSC/G3 strict PASS**.

Units cresceram1044→1047 pelos três testes da remediação: mapas5771/10051 com
contagem determinística de descriptors, mutantes re-selados de input/graph/native/
config e descriptors/prototype/Symbols/non-enumerable/undefined/getters/mutação
entre chamadas. Passagem é evidência de teste, não benchmark ou execução PG.
16 negativos locais preservados; consumidor Nest executou **23 legados +11
contextuais**, removed/repaired e source hash restaurado. CLI usa o mesmo gate,
não duplica esses34 negativos; exemplo não anuncia segunda execução deles.

## Offline PRIMEIRO — preimages reais R7, código atual R8

Executado após receipts atuais válidos, antes de consumer/PG/instalação. Somente
validator importado de `.test-dist` **R8**; dados/authority R7 imutáveis em
`r7/recovery1/interrupted-run-retained/retained/`. Autoridade daquele run antiga
foi usada para validar seus próprios preimages, nunca como receipt atual R8.

- `assertInstalledReport` e `checkRetainedEmissions` **ambos concluíram**.
- Scopes reais: core-only **5771 inputs/209 graph entries** e Nest
  **10051 inputs/1166 graph entries**. Config/inputs/graph/TSFILE/native/identidades
  confrontados pelo validator integral, não substituídos por digest declarado.
- **2932.038375ms total observado**, budget **30000ms** intacto; report20.252375ms,
  emission71.175125ms, total inclui verificação dos receipts/leitura/preparo.
- **Native0, childExit0, groupEmptytrue**, sem timeout/escalation/sinal.
  Marcadores BEFORE/AFTER e métricas em `r8/offline-validation*.json/.log`.

Isso demonstra conclusão desta execução e a regressão por operações nos units,
**não ganho universal de performance, benchmark de ORM ou perfil de CPU**.

## Instalações normais — mesmo arquivo atual, finalização real

| Modo/lane | Casos | Native final do modo |
| --- | --- | --- |
| Consumidor core-only | **2 PASS** | |
| Consumidor nest-esm | **31 PASS** | |
| Consumidor cli | **44 PASS** =32 X01 +12 legados | **0** |
| Exemplo example | **31 PASS** | |
| Exemplo cli | **44 PASS** =32 X01 +12 legados | **0** |

**152 PASS, zero FAIL/BLOCKED/NOT_RUN;64 X01 PASS.** Entries **e** wrappers reais:
`EXPERIMENTAL_READY_FOR_QA`. Supervisores internos childExit0/groupEmptytrue;
sem deadline/escalation/sinal/spawn failure. Não se inferiu native0 só dos casos.

Nos dois entrypoints o marcador `R014_ENTRY_EXPERIMENTAL_NOT_TSC_G5_PASS` foi
emitido **depois** das chamadas independentes inalteradas, seguido de término0.
Assim, **quatro chamadas normais concluíram**: report-check +emission-check por
modo. Existem **três proofs de emissão únicos atuais**: core-only e Nest no
consumer, example no exemplo. A lane CLI referencia a proof do seu consumidor;
não se inventam quarta emissão ou execução duplicada dos negativos.

### Candidato e correlação

Fresh pack normal R8: pacote `@rls-drizzle/tenancy-internal@0.0.0`, private,
UNLICENSED; **78612 bytes,71 membros/70 outputs**, bin0755. Hash/modo/bytes de todos
os membros confrontados com identidade e receipt atuais.

- SHA256 **`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`**.
- Build receipt `61d32e7a8f34d7dfffbf9d123eb41648a4dba20ccef0b76dc351ac7bc9c2681a`.
- Pack authority `f223bcc29aa47789225d0c2df0ee8bd4a1114f885c42e8e32694315fc49bc7da`.
- Inputs `94b29a0631ebbc4f03e63dd552130b8459fe122ee7819e8b505781470968aa8f`.
- Content manifest `2dac39be1fc9c6a2c77ad18559bdfa34c40b5552a249929a0a328f7e41cf900e`.

Produto inalterado explica SHA igual. Receipt/authority são novos R8; não se
reusou08d0 ou artefato histórico aprovado, nem se forçou SHA diferente.
Exemplo recebeu literalmente o tgz recém-criado no consumidor:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/014-run-sdWpk1/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
Sem segundo pack. ArtifactIdentity integral igual em quatro reports; runIds/
invocation bindings próprios. Instalação fora da árvore e `.bin` real, sem fonte
local/npx/homônimo remoto. TgZ preservado em `r8/consumer-retained/`.

## Quatro faults indispensáveis — observados, não placeholders

| Modo/caso | PASS/exit | Kind/applied | ROOT / reads | Auth / sessões ausentes / cleanup real |
| --- | --- | --- | --- | --- |
| Consumer MISSING-AFTER | **PASS/1 PROBE_LEAK** | missing-after/true | **1 /4** | true/true/true |
| Consumer CLEANUP | **PASS/3 CLEANUP_FAILED** | rollback-root-fail/true | **2 /4** | true/true/true |
| Example MISSING-AFTER | **PASS/1 PROBE_LEAK** | missing-after/true | **1 /4** | true/true/true |
| Example CLEANUP | **PASS/3 CLEANUP_FAILED** | rollback-root-fail/true | **2 /4** | true/true/true |

Ambos cleanup cases têm `[1,3,5,null]`, states completed/completed/interrupted/
not-started, held report cancelled/CANCELLED, prior finding1, probe3/global3 e
stopReason deadline preservados. **Report.cleanup failed é o erro de rollback do
produto; host.cleanupComplete true é teardown físico final realmente completo.**
ROOT2 é agregado medido, não duas falhas injetadas. CustomFunctionCalls0.

O host real exige em RAM rowCounts físicos `[0,2,2,0]`, quatro leituras constrained,
auth/PID, ordem savepoint/ROOT, LOCAL/READ ONLY/search_path e oracle baseline
intacto antes de retornar. Os seis demais hosts por modo medem none/false,
ROOT1/zero reads e cleanup real; cancel tem entrega de sinal após autenticação.
Frames/SQL/params/rows/PID do backend não publicados. A prova é de **fault de
transporte/integridade do cliente instalado, não policy DB vazando fisicamente**,
remoção de container falha ou cancelamento de SQL já executando.

## AC1–10 — aceite do recorte, com fontes distintas

| AC | Evidência integrada julgada |
| --- | --- |
| **1** | **Atendido no recorte:**1047 units R8,legados/mesmo bin em ambos os modos; doctor162/162 R4 reutilizado. Produto/runtime/root/drizzle/nest intactos. |
| **2** | **Atendido no recorte:** units R8,input/schema/usage scope0 sem efeitos e redaction instalados; pré-validação/zero sessões R4. |
| **3** | **Atendido:** init dry/write→check V1/V2, goldens/manifestos externos e snapshots em ambos os modos; SQL aplicado só pelo harness na prova R4. |
| **4** | **Atendido no contrato:** units/FS/faults source e R4, mais conflito/overwrite/symlink reais instalados. Não se afirma toda falha FS no bin nem atomicidade do par. |
| **5** | **Atendido:** check positivo/tamper+hash atualizado/outra intenção em ambos; source FS R4. Não equivalência SQL arbitrária. |
| **6** | **Atendido no subset:** positivos A/B V1/V2,multiplicidades/unknown/insufficient e fault missing-after real em dois modos; guards/LOCAL/GUC/rollback source R4. Limite físico vs wire mantido. |
| **7** | **Atendido no contrato:** FIFO/concurrency/clientes distintos source R4; mixed1/3/4,deadline6,cancel5 e cleanup-fault3 real com subset/finding anterior preservado nos dois modos. |
| **8** | **Atendido no subset:** seis casos instalados por modo e12 subcasos PG R4; apenas advisory, sem DDL/performance universal. |
| **9** | **Atendido no recorte:** privacidade/schema/exits,erro de rollback reportado e cleanup físico; finalização independente e normal0 dos dois entries comprovadas R8. |
| **10** | **Atendido para entrega local experimental:** mesmo fresh tgz/dois modos,quatro faults,23+11 negativos e validator integral finalizado; tipos seguem admissão exata, sem strict PASS ou release geral. |

Doctor162/162 e PG X0153/53 são **R4 reutilizadas**, não testes R8. Provas compiladas
R6 de corpos legados/SQL/wire mantidas por11 hashes. Sem reextração desnecessária
ou rerun volumoso de DB; novos modos instalados realmente executados R8.

## Cleanup, proveniência e encerramento

- **Sete grupos externos vazios**: quatro gates, um offline, consumer e example.
  Entries internos também groupEmpty;44 filhos CLI fechados por modo, zero ativos/
  streams/forced termination. Sem timeout/escalation/sinais; lease ausente.
- Cinco fixtures registradas por modo:10 no total, com container/network IDs,
  ownership/oracle e ausência observados.16 hosts de cenário adicionais exigiram
  sessões/backend sockets/wires/timers/listeners/root/end e ausência independente
  por IDs capturados em seus finally. IDs desses cenários não serializados,
  limitação de retenção explicitada; fatos cleanup true não substituem esse código.
- Sandbox offline fica dentro do transient owned; remoção central e ENOENT
  independente no wrapper abrangem seu namespace. Sem recurso desconhecido removido.
- **92 arquivos consumer +61 exemplo** transferidos com byte/hash e dev/inode
  conferidos; somente arquivos regulares capturados e roots bound foram removidos.
  Dois roots retidos temporários ausentes;153 evidências deliberadamente sob QA.
- **Dez ausências locais** confirmadas: stagings/negativos/roots dos coletores,
  roots retidos e lease. Receipts/outputs atuais preservados normalmente.
- Coletores reusam supervisor009, mesmos budgets/env fechado, com PID do host e
  identidades do root gravados antes da espera longa. Sem framework novo.
- Freeze31/1100 históricos/599 checkout/11 provas reutilizadas conferidos depois.

Execuções: quatro gates por código novo; um offline por X01-R7-01; consumer e
example pelo mesmo candidato após offline concluído. **0 retries intrarodada,
0 source PG reruns,0 subagentes,0 retrabalho de prompt.** Uma falha própria de
análise: inversão TS do validator não reproduziu SHA antigo; descartada como
preimagem, sem teste repetido. Comparação usou JS R7 real receipt-bound/diff integral.

**Memória consultada: sim**, contexto da tarefa/guards013–014/evolução015–017/
ADR0010/históricos reutilizados; autorização vem do usuário atual. Docs grounded
da mesma tarefa: Node26.13.0,pg8.23.1,PostgreSQL18/runtime18.6,TypeScript7.0.2;
refactor interno de Map/descriptors, sem API externa nova.

**X01-R7-01 RESOLVED_R8**, X01-R6-01 e gaps dos faults agora comprovados nos dois
modos; nenhum finding novo. Permanecem READ ONLY não sandbox, oracle stale,
FS/admin concorrentes fora do contrato, sem auth/write-isolation/performance
universal e sem publicação/compatibilidade geral. Sem commit/push/PR/merge,
instalação WT, mudança de licença ou transição da story pela QA.
