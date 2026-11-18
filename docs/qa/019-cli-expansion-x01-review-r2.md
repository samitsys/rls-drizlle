# QA019/X01 — rodada independente de execução R2

Data: **06/11/2026**. **Veredito: FAIL.** Um finding novo bloqueia a compilação:
dois **TS18046** no helper instalado. Não é falha de coleta nem diagnóstico admitido.
Os quatro gates foram executados uma vez; nenhuma lane runtime foi executada com
artefatos antigos. R1 permanece histórica e intacta. Sem fix QA/transição de story.

## Motivo, freeze e preservação

- Retomada autorizada por findings reais `X01-R1-01/02` e **seis arquivos corrigidos**;
  não retry da instrumentação R1. Mesmo QA independente, sem outro agente.
- WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- Novo freeze30, conferido antes/depois:
  `29b23413364936a7895ce934105c4f0a876afceb396006a23c1123fcc7bcff60`.
  Mesmos30 paths de `r1/freeze-before.json.files`, JSON compacto `{path,sha256}`
  ordenado por path, UTF-8 sem LF. Exatos6 deltas,24 arquivos restantes idênticos.
- Remediação lida integralmente e hashes conferidos:
  `docs/implementation/019-cli-expansion-x01-r1-fixes.md`:
  `fa647d3bc70bae5473bb43edade89ecd368723322b1062174110e372e813bcba`;
  `docs/implementation/evidence/019-cli-expansion-x01-r1-fixes.json`:
  `ecff939e2344212b584c48655f8e83da4895a66dd3c83dfe2e730956ba2e46d9`.
- Recibo Dev original não foi confrontado indevidamente como receipt corrente:
  ele é snapshot R1. A base corrente é manifest R1 + seis deltas autorizados R2.
- **29 arquivos históricos R1** (brutos/coletores/receipts e dois finais) capturados
  antes e novamente conferidos sem alteração;24 paths protegidos de manifests,
  configs/root/drizzle/nest/context também idênticos à R1/HEAD.
- Nenhuma escrita em produto/testes/config/pins/ledger/story/parent018/consumidor externo.

Evidência: `docs/qa/evidence/019-cli-expansion-x01-r2.json`;
raws/manifests/receipts/coletores em `docs/qa/evidence/019-cli-expansion-x01/r2/`.

## Gates executados e critério de parada

Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**. Pins preservados:
pg/@types/pg8.23.1, Drizzle1.0.0-rc.5, mysql2dev3.24.6, Nest12.3.3.
PG18.6 continua alvo da fixture, **não executado nesta R2**.

Coletor R1 reutilizado por wrapper R2: apenas destino e prefixo de temporário
parametrizados; sem novo supervisor. Cwd ROOT absoluto, ambiente fechado,
PATH Node26 + paths de sistema, HOME/TMPDIR/cache/npmrc próprios. Sem .env,
PG*/DATABASE_URL/NODE_OPTIONS/NODE_PATH/segredos herdados. Gates sequenciais:

| Execução / motivo | Native exit | Observado |
| --- | --- | --- |
| `npm run lint` — correções R1-02 | **0** | **0 warnings,0 errors** (`r2/lint.log:9`) |
| `npm run typecheck` — novo source | **1** | Quatro TS2420 aceitos **+ dois TS18046 inesperados**, admission **BLOCKED** (`r2/typecheck.log:9–26,1262`) |
| `npm test` — pipeline normal, sem restauração do receipt R1 | **1** | Pretest/full checker **BLOCKED** antes de emissão/testes (`r2/test.log:25–26,1262–1277`) |
| `npm run build` — pipeline normal de build corrente | **1** | Full checker **BLOCKED** antes de emissão (`r2/build.log:25–26,1262–1277`) |

**Não houve emitter native2 nesta R2**: a emissão foi corretamente impedida pelo
checker1 com seis diagnósticos. Não chamar o resultado `WAIVER_APPLIED`, TSC PASS,
G3/G4/G5 PASS ou aplicar waiver aos TS18046. Os quatro TS2420 são aceitos apenas
individualmente, não tornam admissível o conjunto completo desta R2.

Flags efetivas conferidas nos receipts de test/build:
`strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`,
`noEmitOnError:true`. Não houve supressão/cast/shim/patch/dependência/config nova.
Os16 negativos locais não chegaram à fase de perturbação nesta R2. Os **23+11
negativos instalados permanecem preservados**, com9 checks de templates/âncoras
reutilizados da R1; **não foram compilados/executados nesta rodada**.

Pipeline removeu normalmente receipts/outputs dos targets antes da preparação e
limpou seus stagings em falha. `.checked-test-receipt.json`,
`.checked-build-receipt.json`, `.test-dist` e `dist` estão **ausentes**.
Nenhum receipt antigo restaurado ou output emitido por outra via.

**Parada no bloqueio real de compilação**, após os quatro gates exigidos:

| Lane prevista | Estado R2 |
| --- | --- |
| `node packages/tenancy/scripts/run-tests.mjs doctor` (primeira lane) | **NOT_RUN/BLOCKED**, sem receipt/output atual |
| `node packages/tenancy/scripts/run-tests.mjs cli-x01` | **NOT_RUN/BLOCKED**, mesma causa |
| `npm run test:consumer` | **NOT_RUN/BLOCKED**, sem test/build receipts atuais para pack authority |
| Exemplo pelo runner existente e mesmo novo tgz | **NOT_RUN/BLOCKED**, sem candidato corrente |

Runtime tests R2: **0 executados**, não “0/0 PASS”. Casos instalados R2: **0**.
**Nenhum tgz X01 produzido; artifactSha256:null.** Não utilizado08d00b5a… ou
qualquer output stale. Os resultados1043/1043 e36/53 continuam somente na R1.

## Finding novo consolidado

### X01-R2-01 — HIGH — sanitizer corrigido não compila sob TypeScript7 estrito

- **Path:** `packages/tenancy/tests/support/cli-x01-installed.ts:130:37` e
  `:130:69`; guard em128–129, helper `fail` em64.
- **Esperado:** `summary` validado como string antes de `.length` e `.charCodeAt`;
  manter rejeição de caracteres0..31 e limite256; full checker com somente os
  quatro TS2420 admitidos e pipeline capaz de emitir sob admissão existente.
- **Atual:** após `if (typeof summary !== 'string' || summary.length > 256) fail();`,
  o compilador real continua tratando `summary` como **unknown** na linha130 e
  reporta os dois TS18046. Não é warning cosmético nem parser inventado pela QA.
- **Prova:** mesmas duas tuplas em `r2/typecheck.log:25–26`, `r2/test.log:25–26`
  e `r2/build.log:25–26`; receipts classificam `accepted4/unexpected2/BLOCKED`.
  A leitura de `fail`/guard confirma o caminho de narrowing não aceito nesta
  declaração, sem necessidade de novo teste, instalação ou API externa.
- **Impacto:** o arquivo é suporte privado de teste, mas participa obrigatoriamente
  do full checker que governa test/build. Portanto impede emissão autorizada,
  execução e validação instalada de toda a entrega. **AC10 não atendido** e
  resolução runtime do ACK R1 não demonstrada. É falha real de compilação/entrega,
  não vulnerabilidade RLS comprovada ou mera falta de relatório.
- **Owner:** autor da frente instalado. Ajustar o narrowing sem relaxar as
  verificações de privacidade, flags, negativos ou gate; QA não alterou código.

## Findings R1 e revisão proporcional do delta

| ID | Disposição R2 / evidência |
| --- | --- |
| **X01-R1-01 HIGH** | **FIXED_IN_SOURCE_NOT_RUNTIME_VALIDATED_R2.** ACK agora exatamente `LOCK`; SQL lock, igualdade exata, guards e recheck mantidos. A inversão desse único token em RAM reproduziu SHA R1 do arquivo inteiro. Sem emissão/PG não se declara resolução funcional validada. |
| **X01-R1-02 LOW** | **RESOLVED_FOR_LINT_R2**, native0/zero warnings. Não reabre os cinco warnings antigos; nova regressão TS18046 é `X01-R2-01`, separada. |

Inspeção dos três deltas de produto confirmou preservação exata por inversão em
RAM e confronto SHA com manifest R1: token ACK apenas; `closeFailed` registra
close no finally e lança fora dele após write/sync bem-sucedido; exceção de write
primária continua propagada; `allSettled` recebe o mesmo Set diretamente e
continua aguardado. Não há remoção de lock/guards/drain/cleanup ou novo permissivo.
Os três supports mantêm intenção de cleanup e equivalência dos caracteres/regex;
o problema de compilação do sanitizer é explicitado acima.

O parecer R1 `NO_FINDING_CONFIRMED_IN_STATIC_SCOPE` vale somente para o freeze e
recorte anteriores. A checagem proporcional desses deltas não é reexecução da
auditoria de segurança integral, nem PASS runtime emprestado. Nenhum novo bypass
de segurança confirmado no delta lido; isso não elimina o bloqueio de entrega.

## Rastreabilidade AC1–10 — sem reaproveitar resultados como testes R2

| AC | Estado na R2 / fonte da conclusão |
| --- | --- |
| **1** | **PENDING_RUNTIME_R2.** Nenhuma mudança de pacote/bin/help/legacy fora dos seis deltas; doctor e regressões não puderam executar. Provas R1 preservadas, não promovidas a R2. |
| **2** | **PENDING_RUNTIME_R2.** Parsers/argv/batch inalterados; nenhuma nova conexão/escrita de produto nesta R2. Ausência de execução não comprova contratos novamente. |
| **3** | **PENDING_RUNTIME_R2.** Renderer/goldens inalterados; close de staging revisado no delta. Preview/geração não executados por bloqueio antes das units. |
| **4** | **PENDING_RUNTIME_R2.** Revisado o delta `artifact-files.ts:178–185`, sem publicação/cleanup relaxados; faults FS não reexecutados. |
| **5** | **PENDING_RUNTIME_R2.** Check/comparação canônica inalterados; sem nova emissão ou execução. |
| **6** | **FIXED_IN_SOURCE_PENDING_RUNTIME.** ACK ajustado ao pg8.23.1 sem remover gates; não há positivo A/B/multiset/missing-before-after PG ou instalado R2. |
| **7** | **PENDING_RUNTIME_R2.** Batch inalterado; não há nova prova de mistura/concurrency/deadline/cancel; correção ACK precisa ser exercitada. |
| **8** | **PENDING_RUNTIME_R2.** Indexes inalterado;12 subcasos verdes pertencem à R1, não a esta rodada. |
| **9** | **PENDING_RUNTIME_R2.** Lint corrigido/cleanup fonte preservado; sanitizer novo bloqueia compilação. Sem nova prova runtime/instalada de canários/lifecycle. Cleanup dos quatro gates próprios verificado abaixo. |
| **10** | **FAIL — X01-R2-01.** Tipos fora do waiver bloqueiam test/build; sem source tests correntes/PG/bin instalado/novo tgz. Evidência própria honesta e freeze registrados, não suficientes para aceite. |

`K-X01-MISSING-AFTER`/`K-X01-CLEANUP` seguem **BLOCKED/UPSTREAM_BLOCKED**, não
executados e nunca contados PASS. Nenhuma lane instalada chegou a produzir
`BLOCKED_EXPERIMENTAL` nesta R2: não inventar resultado do runner não executado.
Não se usa essas duas lacunas como bloqueio administrativo universal; a causa
atual é concreta: compilação falha antes de qualquer validação instalada.

## Cleanup, execução, memória e documentação

- Quatro grupos próprios reaproveitando `superviseRuntime`009: todos
  **groupEmpty:true**, sem signal/escalation/deadline/spawnError.
- **8 verificações de ausência**: dois stagings capturados pelos pipelines,
  raiz HOME/TMP/cache/npmrc própria, lease, dois receipts e dois outputs.
  Conferidas em `r2/derived-summary.json`. Não houve limpeza arbitrária de paths.
- Nenhum client/socket/sessão PostgreSQL/container/network/wire/worker instalado
  criado nesta R2; nada a declarar como teardown PG executado. O limite R1 de IDs
  conferidos no harness mas não serializados permanece histórico, sem rerun para
  metadata ou inventário de IDs. Não se inventa observação de SQL em execução,
  vazamento físico ou cancelamento SQL a partir de stall autenticado.
- Nenhuma instalação WT/consumidor, recurso externo, publicação, commit/push/PR,
  alteração de permissões/config global ou delegação nova.
- **Uma rodada R2, quatro execuções de validação**, cada uma motivada por
  **finding/código novo**. Repetições dentro da R2:0; retries por coleta:0;
  retrabalho de prompt:0; falhas de instrumentação R2:0. Coletores da R1 lidos e
  reutilizados, nunca sobrescritos.
- **Memória consultada: sim**, reutilizada nesta mesma sessão/tarefa: briefing,
  handoff-list/query R1, guards013/014, contexto015–017 e exatos quatro do ADR0010.
  Nenhum handoff/sessão de outra frente reivindicado; resultados antigos não aprovam R2.
- Docs grounded **reutilizadas**, sem API nova implementada: Node26.13.0,
  PostgreSQL18/runtime18.6 e pg8.23.1; lookup exato R1 de
  `pg@8.23.1/packages/pg/lib/result.js` continua válido para a revisão do ACK.
  Os TS18046 são evidência direta do compilador instalado7.0.2, não inferência
  documental ou motivo para relaxar flags.

Encerrada esta rodada no critério autorizado: quatro gates coletados, bloqueio
consolidado e nenhum bypass/fix autoral. Coordenador recebe o lote e controla
qualquer próximo freeze/rodada e transição da story.
