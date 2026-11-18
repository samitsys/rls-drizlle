# QA019/X01 — rodada independente de execução R3

Data: **06/11/2026**. **Veredito: CONCERNS — BLOCKED_RUNTIME_VALIDATION**.
**Não é aprovação da entrega/story/candidato experimental.** As correções de lint
e tipos foram validadas, mas doctor parou em um interlock omitido pelo coletor QA.
Isso é **falha própria de instrumentação**, não novo finding funcional do produto.
Faltam as provas positivas PG/instaladas obrigatórias; não se transforma ausência
de evidência em PASS nem em vulnerabilidade inventada. Story/ledger intocados.

## Freeze e motivo da rodada

- WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
- R3 autorizada por **finding real X01-R2-01 + código novo**, não retry de coleta.
- Freeze30 antes/depois:
  `495c92fc5cdefe8cba5a1d85a30644d4d81823e433f6e76b237618e39f294312`.
  Mesmos30 paths; objetos `{path,sha256}` ordenados por path, JSON compacto UTF-8 sem LF.
- Único delta R2→R3: `packages/tenancy/tests/support/cli-x01-installed.ts:129`,
  `return fail()` no lugar de `fail()`. SHA256 corrente:
  `db4d1cc05b2920d683112f24790fdf75e8e69b203c22c60b302f624e9ab5fa96`.
  Inversão da única linha em RAM reproduziu SHA exato R2;29/30 paths idênticos.
- Registro `docs/implementation/019-cli-expansion-x01-r2-fix.md` lido integralmente.
  Sem cast/supressão, mudança de chars0..31/limite256, API, flags ou handoff QA autoral.
- **60 arquivos históricos R1/R2** capturados e reconferidos sem alteração;
 24 paths protegidos de config/root/drizzle/nest/context permanecem idênticos.
  Nenhuma edição de produto/teste/pin/config/story/ledger/parent018/consumidor externo.

Evidência principal: `docs/qa/evidence/019-cli-expansion-x01-r3.json`.
Raw logs, receipts, manifesto e coletores focais:
`docs/qa/evidence/019-cli-expansion-x01/r3/`.

## Execuções e resultados reais

Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**; pins pg/@types/pg8.23.1,
Drizzle1.0.0-rc.5, mysql2dev3.24.6 e Nest12.3.3 preservados. PG18.6 é alvo da
fixture, **nenhum servidor PG foi iniciado nesta R3**.

Coletores R1 reutilizados por wrappers em R3, somente destino/prefixo temporário
parametrizados. Mesmo supervisor009, cwd ROOT absoluto, ambiente fechado,
HOME/TMPDIR/cache/npmrc próprios e PATH Node26 + sistema; sem .env/PG*/credenciais
herdadas. Gates sequenciais, uma execução por gate:

| Execução / motivo | Native exit | Observado |
| --- | --- | --- |
| `npm run lint` — confirmar warnings remediados | **0** | Zero warnings/errors (`r3/lint.log`) |
| `npm run typecheck` — revalidar X01-R2-01 | **1** | Exatos quatro TS2420 admitidos, unexpected0; `WAIVER_APPLIED` |
| `npm test` — emissão normal e units/FS/regressões correntes | **0** | **1043/1043**, fail0/cancel0/skip0 (`r3/test.log`) |
| `npm run build` — emissão corrente condicionada | **0** wrapper | Full checker1/target checker1/emitter2, exatos quatro, `WAIVER_APPLIED` |
| `node packages/tenancy/scripts/run-tests.mjs doctor` — primeira lane conforme ordem autorizada | **1** | **0/3**, fail3, todos no mesmo interlock antes de produto/DB (`r3/doctor.log`) |

Não é TSC/G3/G4/G5 strict PASS. Emissão test/build condicionada legítima mantém
native1/native2; flags efetivas `strict:true`, `exactOptionalPropertyTypes:true`,
`skipLibCheck:false` e noEmitOnError do checker preservadas.16 negativos locais
foram perturbados/reparados nos pipelines. **23+11 negativos instalados preservados,
não executados**; verificações de templates/âncoras R1/R2 reutilizadas por hashes.
Zero fixtures positivas do validator contadas como execução instalada.

## QA-INSTR-R3-01 — falha própria de instrumentação, não finding do produto

- **Path do contrato omitido:** `packages/tenancy/tests/doctor.integration.ts:473–486`.
- A lane exige os digests dos handoffs reais congelados em
  `DOCTOR013_PROD_MAIN_SHA256` e `DOCTOR013_HOST_FIX_SHA256`. O primeiro é comparado
  aos bytes de `src/cli/main.ts`; o segundo aos de `tests/support/rls-fixture.ts`,
  inclusive recusa explícita do host antigo vulnerável.
- O coletor QA reutilizado (`r1/run-lane.py:27–33`, via wrapper R3) construiu env
  fechado sem esses dois nomes. O primeiro interlock recebeu string vazia e
  lançou **`DOCTOR013_PROD_HANDOFF_REQUIRED`** nos três testes de topo.
- **Prova:** `r3/doctor.log:17,34,53`, todos com actual vazio, e
  `r3/doctor-log-index.json`. `assertExecutionHandoffs()` é a primeira instrução dos
  três testes, antes de Node target check, diretório de cenário ou fixture.
- **Classificação:** uma omissão própria de preflight/invocação QA. Não é parser,
  falha do runtime CLI, três regressões independentes, vazamento ou novo finding
  funcional. O primeiro hash ausente impede até verificar o segundo; não inventar
  resultado do segundo interlock ou dos casos conectados.
- **Impacto na evidência:** doctor não exercitou CLI/PG. O runner009 observou
  native1 e **revogou o receipt de testes**. A lane X01 e as lanes instaladas
  ficaram bloqueadas. A omissão deve ser corrigida numa próxima invocação
  autorizada usando handoffs realmente reconciliados, não um hash inventado para
  neutralizar o guard. Os hashes dos arquivos correntes foram registrados apenas
  para o coordenador em `r3/derived-summary.json`, não usados como autoautorização.
- **Ação nesta rodada:** nenhum retry, nova compilação, restauração de receipt,
  execução direta de `.test-dist`, flag offline-only ou alteração do interlock.
  Coletor/logs executados mantidos como foram para preservar a proveniência.

## Estado dos findings e limite de parada

| ID | Disposição R3 |
| --- | --- |
| **X01-R2-01 HIGH** | **RESOLVED_COMPILER_R3.** TS18046 desapareceu do full checker e das emissões; helper atualizado compila no grafo real,1043 testes correntes verdes. Preservação do guard confirmada pela inversão de uma linha. Não é alegação de execução do bin instalado. |
| **X01-R1-02 LOW** | **RESOLVED_LINT_R3.** lint0/zero warnings, sem supressão ou alteração global. |
| **X01-R1-01 HIGH** | **FIXED_IN_SOURCE_PENDING_POSITIVE_PG_AND_INSTALLED_PROOF.** ACK `LOCK` correto permanece; SQL/igualdade/lock/guards/recheck preservados. Nenhum positivo PG corrente para fechar a garantia funcional; não promover units a prova de isolamento. |

**Novos findings de produto confirmados nesta R3:0.** Uma falha de instrumentação
acima; a validação da entrega continua bloqueada. O parecer estático R1 continua
apenas sobre seu recorte/freeze; inversões SHA dos deltas R2/R3 e leitura
proporcional não são novo parecer de segurança integral nem PASS emprestado.

| Lane depois de doctor | Estado |
| --- | --- |
| `node packages/tenancy/scripts/run-tests.mjs cli-x01` | **NOT_RUN/BLOCKED**, receipt revogado |
| `npm run test:consumer` | **NOT_RUN/BLOCKED**, pack authority exige test/build receipts atuais |
| Exemplo pelo runner existente e mesmo novo tgz | **NOT_RUN/BLOCKED**, nenhum candidato X01 |

**artifactSha256:null**. Nenhum pack/instalação/novo tgz produzido;08d00b5a… e
outputs stale não foram usados. O build R3 condicionado/receipt continuam
disponíveis, mas `.checked-test-receipt.json` está ausente; os JS de testes
remanescentes não autorizam runtime sem o receipt.

## AC1–10 — rastreabilidade desta rodada

Paths de teste relativos a `packages/tenancy/`. “Parcial” não é aceite do AC inteiro
quando a matriz exige PG/bin instalado. Resultados R1/R2 não viram contagens R3.

| AC | Evidência R3 / limite |
| --- | --- |
| **1** | **Parcial.** Mesmos pacote/bin/exports; units `cli-contract.test.ts` e `cli-x01.test.ts:257–334` verdes no1043/1043. Doctor parou antes de todos os casos; regressão conectada V1/V2/instalado pendente. |
| **2** | **Source verificado, PG/instalado pendentes.** Units de argv/JSON/UTF-8/limites/ENV/batch `cli-x01.test.ts:294–354,631–793,976–987` passaram. Não houve target conectado nesta R3. |
| **3** | **Source/FS verificados.** Goldens independentes, quoting/63bytes/unsupported/dry-run e ausência de primitivas de write passaram (`cli-x01.test.ts:356–451,826–851,990–1075`). Sem aplicação de SQL pelo harness PG R3 nem bin instalado. |
| **4** | **Source/FS verificados, instalado pendente.** Conflito/overwrite/link/inode/FIFO/close/faults/partial6/cleanup passaram (`cli-x01.test.ts:455–555,854–974`). Close/finally remediado exercitado na suíte corrente, sem atomicidade do par prometida. |
| **5** | **Source/FS verificados, instalado pendente.** Tamper+hash atualizado, intenção externa diferente, bytes/missing/trailer/CRLF e links passaram (`cli-x01.test.ts:557–620`). |
| **6** | **PENDING_REQUIRED_PG_PROOF.** Validação de ProbePlan/oracle/canonical A=B/privacidade passou nos units (`cli-x01.test.ts:631–719,1089–1120`); ACK fonte corrigido não substitui A/B de conteúdo distinto/multiset/missing-before/after reais. Lane PG não executada nesta R3. |
| **7** | **Parcial.** Units batch de shape/budgets/duplicatas/pré-validação passaram (`cli-x01.test.ts:733–793,976–987`). Sem nova prova de FIFO/concurrency/deadline/cancel/cleanup conectado ou batch positivo com probes. |
| **8** | **Parcial.** Contratos/saída source preservados, caso unit URI/advisory verde. Os12 PG indexes verdes são históricos R1, não R3. Bin instalado não executado. |
| **9** | **Parcial.** Canários/projeção/FS/lifecycle source passaram no1043; suporte de sanitizer voltou a compilar com checks de caracteres/limite preservados. Não há nova prova conectada/instalada de sinais, sockets/sessões ou canários do bin real. Cleanup dos gates próprios verificado abaixo. |
| **10** | **BLOCKED, não atendido integralmente.** Freeze/versões/native exits/receipts/units próprios existem, mas faltam doctor/PG/bin instalado/mesmo novo tgz e negativos instalados executados. Sem candidate-ready ou aceite experimental. |

`K-X01-MISSING-AFTER` e `K-X01-CLEANUP` continuam declarados
**BLOCKED/UPSTREAM_BLOCKED**, não apagados nem contados PASS. Nenhum runner
instalado produziu resultado global nesta R3; não inventar `BLOCKED_EXPERIMENTAL`
como se tivesse sido executado. As duas lacunas não são o motivo desta parada;
faltam também os positivos/cleanup obrigatórios das lanes que nem iniciaram.
Wire fault não é vazamento físico; stall autenticado não prova cancelamento de
SQL já executando. Nenhuma dessas provas foi produzida nesta rodada.

## Cleanup e prestação de contas

- Cinco grupos externos dos comandos e os grupos internos de units/doctor
  reportaram **groupEmpty:true**, sem signals/escalation/deadline/spawnError.
- **8 ausências conferidas:** dois stagings de emissão, dois diretórios de
  negativos, raízes temporárias dos gates e doctor, lease e receipt de testes.
  Paths capturados em `r3/derived-summary.json`; diretórios próprios removidos e
  ausência conferida. Nenhum cleanup arbitrário ou de recurso de outra frente.
- Doctor parou antes de criar recursos de cenário: **zero clientes/sessões PG,
  containers/networks/wires ou filhos CLI de produto** criados por essa lane.
  Não se declara cleanup PG real executado. O limite histórico de IDs conferidos
  in-process mas não serializados na R1 permanece tal qual, sem rerun por metadata.
- Outputs `dist/.test-dist` e receipt build R3 são artefatos normais ignorados do
  pipeline, não resíduos externos. Receipt test revogado, não restaurado.
- Nenhuma instalação WT/consumidor, recurso remoto, registry write/publicação,
  commit/push/PR, mudança de permissões/config global ou subagente.
- **Uma rodada R3; cinco execuções de validação** pelos motivos listados. Gates
  repetidos em relação à R2 classificados **finding/código novo**. Dentro da R3:
  retries0, repetições de gates/lanes0, **falha própria de instrumentação1**,
  retrabalho de prompt0. Critério de parada aplicado após receipt revogado;
  nenhuma tentativa de completar contagens com testes stale.

**Memória consultada: sim**, reutilizada nesta mesma sessão/tarefa: briefing,
handoff-list/query iniciais, guards013/014, contexto015–017, ADR0010 e finais R1/R2.
Nenhuma sessão/handoff paralelo reivindicado, nenhuma evidência antiga tomada
como aprovação R3.

Docs grounded reutilizadas da mesma tarefa: Node26.13.0 fs/net/process/test/AbortSignal,
pg8.23.1 Client e fonte exata `pg@8.23.1/packages/pg/lib/result.js`, PostgreSQL18
(runtime-alvo18.6) RLS/READ ONLY/GUC/catálogos/locks. Nenhuma biblioteca/API externa
nova introduzida; o narrowing foi validado pelo compilador7.0.2 real. Sem consulta
redundante ou alegação de suporte ampliado.

Entregue ao coordenador com validação bloqueada, não aprovação. Próxima execução
exige autorização/reconciliação da omissão QA; este relatório não autoriza retry,
alteração de produto ou transição da story por conta própria.
