# QA019/X01 — rodada independente de execução R1

Data: **06/11/2026**. **Veredito: FAIL** por falha funcional confirmada do probe.
Não corrigido pelo QA. Story permanece `Review`; transições/docs públicas/ledger
pertencem ao coordenador. Não é FAIL por mera ausência de um selo administrativo:
os probes positivos V1/V2 realmente retornaram3 em vez de0 no PostgreSQL18.6.

## Identidade e escopo

- WT exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x01-cli`.
- HEAD: `cf8d84852bbb6355b2049d9a3b0c37747d123809`.
- Freeze30 antes/depois, conferido:
  `cd08199ea0658750f7f14b189dde514f4f7c86a9aaf0c7495e66ac7f09edf0a9`.
  Array ordenado por path, objetos `{path,sha256}`, JSON compacto UTF-8 sem LF.
- Recibo Dev: `3b4562f94e39d28ad843221a70adb99528e4ba327bade925dbb5c4430190e5ca`;
 12 entradas não nulas conferidas. Nenhuma alteração de produto/teste/config/pin.
- Node **26.13.0**, npm **11.20.0**, TypeScript **7.0.2**, pg/@types/pg **8.23.1**,
  Drizzle **1.0.0-rc.5**, mysql2dev **3.24.6**, Nest **12.3.3** preservados.
  Fixture exige servidor **18.6**, imagem local hash-pinned; daemon preflight da
  preparação observou Docker29.6.1. Não houve nova instalação no WT.
- Evidência principal: `docs/qa/evidence/019-cli-expansion-x01.json`.
  Brutos, receipts copiados e coletores focais:
  `docs/qa/evidence/019-cli-expansion-x01/r1/`.

## Execuções reais e limite de parada

Todos os comandos abaixo tiveram cwd explícito no ROOT do WT e ambiente fechado,
HOME/TMPDIR/cache/npmrc próprios. Sem PG*/DATABASE_URL/credenciais herdadas.
Supervisão reutilizada de `scripts/run-tests.mjs:41–118`; grupos POSIX próprios.
Gates **sequenciais, exatamente uma execução por gate**, sem retry.

| Execução / motivo | Native exit | Resultado observado / bruto |
| --- | --- | --- |
| `npm run lint` — gate do freeze | **1** | Cinco warnings, zero errors; `--deny-warnings` reprova. `r1/lint.log` |
| `npm run typecheck` — checker nativo | **1** | Somente quatro TS2420 exatos ADR0010, unexpected0. `r1/typecheck.log` e `typecheck-checked-typecheck.json` |
| `npm test` — emissão condicionada + units/FS/regressões | **0** | **1043/1043**, fail0/cancel0/skip0. `r1/test.log:7359–7367` |
| `npm run build` — build corrente condicionado | **0** wrapper | Checker1/emitter2, quatro tuplas exatas, outputs atuais; não strict PASS. `r1/build.log`, `build-checked-build-last.json` |
| `node packages/tenancy/scripts/run-tests.mjs cli-x01` — lane PG/processos nova | **1** | **36/53**, fail17/cancel0/skip0; inclui três pais reprovados, portanto14 falhas folha. `r1/cli-x01.log` |

`test` e `build` conservaram `strict:true`, `exactOptionalPropertyTypes:true`,
`skipLibCheck:false`; checker native1/emitter native2 e `WAIVER_APPLIED` não são
TSC/G3/G4/G5 strict PASS. Dezesseis controles negativos locais do pipeline foram
perturbados/reparados; resultados estão nos receipts. Os **23+11 negativos instalados
foram preservados**, não executados nesta rodada: templates e âncoras do validator
conferidos contra HEAD em `r1/negative-preservation.json`. Não contar fixtures
positivas do validator como prova de pacote instalado.

**Limite real atingido:** a lane PG falhou e o runner009 revogou legitimamente
`.checked-test-receipt.json` (`run-tests.mjs:189–194`). Ausência conferida.
Não restaurado a partir da cópia QA, não recompilado, nem executado `.test-dist`
diretamente para contornar o guard. Assim:

- `node packages/tenancy/scripts/run-tests.mjs doctor`: **NOT_RUN/BLOCKED**;
  seria o equivalente de `test:doctor` sem o prehook duplicado, mas exige receipt atual.
- `npm run test:consumer`: **NOT_RUN/BLOCKED**, contrato lido integralmente;
  `run-consumer.mjs:245–249` exige o receipt revogado antes de pack/instalação.
- Exemplo pelo runner existente e mesmo novo tgz: **NOT_RUN/BLOCKED**.
- **Nenhum tgz X01 produzido; digest null.** O antigo08d00b5a… não foi reutilizado.
  Não há resultado instalado novo, nem aprovação emprestada de014/017.

## Findings consolidados de execução

### X01-R1-01 — HIGH — ACK de LOCK incompatível com pg8.23.1

- **Path:** `packages/tenancy/src/cli/probe.ts:161`, comparação em
  `packages/tenancy/src/cli/session.ts:82–84`.
- **Esperado:** após lock/recheck válidos, probe positivo V1/V2 exercita leituras
  missing/A/B/missing-after, compara tuplas e retorna0.
- **Atual:** o produto exige `response.command === 'LOCK TABLE'`. O driver instalado
  extrai apenas a primeira palavra do CommandComplete (`node_modules/pg/lib/result.js:5,28–38`),
  portanto retorna **`LOCK`**, não `LOCK TABLE`. A comparação falha antes do primeiro
  SELECT protegido e produz `ACK_INVALID`/execution-error3.
- **Prova executada:** positivos V1/V2 falharam `3 !== 0`; faltas de oracle/dados
  também deram3; faults de setter/rollback não alcançaram seus pontos; batches
  completos contendo probes falharam nas concurrency1/2/4. São efeitos da mesma
  causa, não17 bugs independentes. O próprio fault root observou protectedReads0.
  `r1/cli-x01.log:1–12,27–28,44–47` e blocos de assertion subsequentes.
- **Prova da causa:** leitura do fonte instalado acima e grounded-docs da tag exata
  `https://raw.githubusercontent.com/brianc/node-postgres/pg%408.23.1/packages/pg/lib/result.js`.
  Não foi necessário novo teste ou acesso a erro SQL bruto para demonstrar a
  incompatibilidade. A inferência da causa não inventa trace SQL ausente do bruto.
- **Impacto:** AC6 não funciona no caminho positivo normal; AC7 perde conclusão
  positiva de batches com probe e AC10 não pode comprovar candidato instalado.
  Fail-closed, não vazamento observado; é falha real de funcionamento/confiabilidade.
- **Owner:** Dev produto CLI. Corrigir contrato ACK sem remover lock, guards ou
  assertivas positivas. Depois, novo freeze/QA pelo coordenador, sem fix autoral aqui.

### X01-R1-02 — LOW — lint novo não atende `--deny-warnings`

- **Paths/diagnósticos:** `src/cli/artifact-files.ts:183` e
  `tests/support/rls-fixture.ts:253` (`no-unsafe-finally`);
  `src/cli/session.ts:132` (`no-useless-spread`);
  `tests/support/cli-x01-fixture-cases.ts:87` (`no-useless-escape`);
  `tests/support/cli-x01-installed.ts:128` (`no-control-regex`). Prefixo
  `packages/tenancy/` em todos os paths.
- **Esperado/atual:** lint sem warnings / cinco warnings e native1;
  `r1/lint.log:10–58`. ADR0010 não admite warnings.
- **Impacto:** gate de qualidade não verde; não demonstra por si falha de RLS,
  instalação ou cleanup. Não é a razão de segurança/funcionamento para este FAIL.
- **Owner:** autores dos cinco paths. Preservar proteção de cleanup/privacidade,
  sem desligar regra global ou neutralizar testes.

## Rastreabilidade AC1–10

Paths de teste abaixo relativos a `packages/tenancy/`. Status limita-se à evidência
produzida nesta rodada; não substitui a matriz instalada ainda bloqueada.

| AC | Resultado / fontes e provas efetivas |
| --- | --- |
| **1** | **Parcial.** Units `tests/cli-contract.test.ts` e `cli-x01.test.ts:257–334` passaram; mesmo pacote/bin preservado. DoctorV1 ainda retornou0 nos12 cenários de indexes (`cli-x01.integration.ts:382`). Positivos probe falharam antes da regressão V1/V2 planejada em247–255; lane doctor e instalado bloqueadas. |
| **2** | **Comprovado no source/PG executado.** Units de argv/JSON/UTF-8/limites/privacidade e batch inválido passaram (`cli-x01.test.ts:294–354,631–793,976–987`; integração419–433 com zero sessões). Sem alegar instalação. |
| **3** | **Comprovado no source/harness, instalado pendente.** Goldens independentes V1/V2, determinismo, quoting/limites/unsupported/preview sem primitivas de escrita passaram (`cli-x01.test.ts:356–451,826–851,990–1075`). SQL gerado aplicado apenas pelo harness owned em `cli-x01.integration.ts:179–185`, setup bem-sucedido. Isso não substitui os probes positivos reprovados. |
| **4** | **Comprovado no source/FS, instalado pendente.** Conflitos/overwrite/symlink/ancestor/hardlink/FIFO/inode/faults/close/partial6/cleanup passaram (`cli-x01.test.ts:455–555,854–974`). Nenhuma autorização de atomicidade multi-arquivo. |
| **5** | **Comprovado no source/FS, instalado pendente.** Tamper com hash atualizado, intenção externa diferente, bytes/trailer/CRLF/missing e links passaram (`cli-x01.test.ts:557–620`). Check não executou artefatos nem conectou DB nesses testes. |
| **6** | **FAIL — X01-R1-01.** Positivos A/B V1/V2 não alcançaram SELECT; zero prova de multiconjunto/missing-after nesses positivos. Dez recusas de superfície custom/unknown, dois preexisting e RLS-off físico passaram (`cli-x01.integration.ts:295–330`), mas negativos não substituem positivos. Missing-row e contraprovas de transporte reprovadas/preemptadas. |
| **7** | **Parcial/FAIL no caminho positivo com probe.** Pré-validação total, FIFO/concurrency com clientes autenticados retidos, subset deadline6, misto0/3/4/1 sem6, cleanup precedence e sinais conectados passaram (`cli-x01.integration.ts:419–544`). Batches positivos com probes concurrency1/2/4 deram3. Readiness/auth stall não demonstra cancelamento de SQL já em execução. |
| **8** | **Comprovado na lane PG, instalado pendente.**12/12 subcasos indexes passaram: ausência, leading, INCLUDE, partial/expression/custom AM/opclass, invalid/not-ready/not-live,4096/4097 (`cli-x01.integration.ts:352–385`). Catálogo apenas; sem SQL executável/benefício de performance presumido. |
| **9** | **Parcial.** Canários e projeções source/FS passaram; todos os processos PG testados foram sanitizados antes das assertivas. SIGINT/SIGTERM após auth em probe/batch passaram, incluindo reports anteriores e filas não iniciadas. Cleanup real foi executado mesmo nos testes falhos; limites abaixo. Nenhuma prova instalada. |
| **10** | **Não atendido.** Freeze/versões/exits/brutos próprios registrados;1043 units verdes não tornam a lane PG verde. Sem novo tgz/digest/bin instalado nem23+11 negativos instalados executados. Docs de status/checklist públicas ficam pendentes do coordenador; não promovidas pelo QA. |

## Cleanup e limites da evidência

- Todos os cinco grupos externos (`lint`, types, test, build, PG) e o grupo
  interno da lane PG reportaram **groupEmpty:true**, sem signal/escalation/timeout.
  Registros em `*-runtime.json`, `gates.json` e `cli-x01.log`.
- A lane executou o `finally` de `withFixture` em sucesso, falha e setup-failure:
  aguardou filhos, verificou sockets frontend/backend fechados, zero sessões
  runtime, fechou listeners/wires, removeu fixture e **consultou ausência de cada
  container/network pelo ID64 capturado**, antes de remover diretório próprio e
  Docker HOME (`cli-x01.integration.ts:135–152,199–225`). Não houve marker de falha
  de cleanup. O único `X01_CASE_FAILED` tem campo cleanup vazio.
- **Limitação de retenção:** esses IDs foram conferidos no harness, mas não
  serializados no log. Não se inventou inventário pós-execução nem nova conexão
  para repetir a prova. A evidência de ausência por ID é a assertiva executada no
  mesmo processo; não um relatório externo adicional de IDs.
- O coletor encontrou somente os próprios HOME/cache/npmrc/tmp vazios ao final
  da lane; removeu sua raiz capturada e confirmou ausência. Staging/negativos
  dos pipelines e `.checked-lease` ausentes:8 checks em `r1/derived-summary.json`.
  Outputs `dist/.test-dist` atuais permanecem ignorados; receipt test revogado,
  receipt build preservado. Não são recursos externos órfãos.
- Nenhum root014 de instalado criado, recurso existente removido, registry write,
  publicação, commit/push/PR ou alteração parent/Nest018. As24 verificações de
  manifests/configs/root/drizzle/nest/context contra HEAD passaram.
- `K-X01-MISSING-AFTER` e `K-X01-CLEANUP` continuam declarados
  **BLOCKED/UPSTREAM_BLOCKED**, não executados e não contados PASS. Nem essas duas
  lacunas de instrumentação nem o status global experimental são usadas como
  bloqueio universal administrativo; o FAIL decorre do probe funcionalmente quebrado.
- Faults wire não são vazamento físico de policy. Recusa RLS-off pré-read também
  não é demonstração de SELECT vazando. Sem promessa de auth/membership, writes,
  segurança contra admin/DDL concorrente ou TEXT hard-cap.

## Parecer estático, documentação e memória

Lidos os finais da QA segurança, sem alterá-los e sem novo teste por sua chegada:

- `docs/qa/019-cli-expansion-x01-security-review.md`, SHA256
  `9c016bd2b2f2cd601a6c40b59a6427a9758690bf9adabad710c9a08b3c2a49d3`.
- `docs/qa/evidence/019-cli-expansion-x01-security.json`, SHA256
  `589755c255e15a3f0da70fba795cc972cf8480110b058a9bcece28ea52fc0439`.

Resultado reaproveitado **somente no recorte estático**:
`NO_FINDING_CONFIRMED_IN_STATIC_SCOPE`, zero execuções de gates/runtime daquela
frente. Não neutraliza o finding funcional confirmado aqui nem empresta PASS.

Docs grounded reutilizadas do desenho019 §8 e complemento Dev: Node26.13.0
fs/net/module/crypto/child_process/test/AbortSignal, pg8.23.1 e PostgreSQL18/RLS/
catálogos/READ ONLY/locks/savepoints (runtime-alvo18.6). Consulta adicional focal
via grounded-docs à tag **pg8.23.1/result.js**, para confirmar a causa do ACK.
Nenhum contrato externo novo implementado. Drizzle/Nest são pins preservados,
não suporte ampliado.

**Memória consultada: sim** — briefing/handoff-list read-only e query019/X01/ADR0010;
reaproveitados guards013/014, contexto015–017, admissão exata e isolamento da frente
parent018. Handoffs/sessões paralelas não reivindicados. Os resultados014/017 não
foram reaproveitados como aprovação.

Uma rodada, cinco execuções de validação com motivos acima. **Repetições:0;
retrabalho de prompt:0.** Falha própria de navegação: offset de leitura além do
fim de `type-diagnostics.mjs`, corrigido lendo o arquivo integral; nenhuma
reexecução de gate/teste. Coletores só usam brutos/receipts e runner009 existente.
Encerrado no limite de revogação do receipt; findings em lote para o coordenador,
sem despachar Dev ou aplicar correção por conta própria.
