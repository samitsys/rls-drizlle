# QA Q6 — Remediações F2/F3 e primeira suíte integrada015

Data: **05/11/2026**. Veredito: **FAIL** no gate integrado de testes.
**Não é `PASS_SCOPED_RUNTIME015`, G3 PASS, G4/G5 ou conclusão de story.**

## Autoridade, escopo e reuso

Execução exclusivamente no snapshot físico:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.

Manifesto **novo** `qa015-fixes-input-manifest.json`, SHA-256
`65e0fb3782a1c4f714e5edffb09aff5b344645cacc6b619036327ad06be8b619`.
Os810 paths coincidem com Q4; exatamente sete hashes mudaram, todos com before/after
conferidos contra Q4 e este manifesto. Não se usou o manifesto antigo para admitir
fontes novas. Root/dependências:9807 arquivos físicos e três symlinks internos
iguais ao Q4; zero divergências antes/depois. R15 intacto; doctor **D1/T2 congelado**,
sem leitura/aceite de D2/T3, cuja avaliação pertence à outra frente.

Reports F2/F3 fechados lidos e copiados aos logs, hashes:
- `015-context-qa-fixes.md`: `be0f5bfbc3df1c8ec22e89379e678d70e12723fcee2c83b17acaa4f1bbed6b62`.
- `017-context-qa-fixes.md`: `360cd5b3bf09d3b4e6ab82d67e19c7976cb2418fb67e681de71c9ea2c902789c`.

Reutilizados captura subprocess/stdout/stderr, inventário SHA-256, protocolo
`type-diagnostics.mjs`, análise por `.checked-*.json` e verificação final Q4.
Nenhum parser de diagnóstico novo, alteração de scripts, autofix ou agente.
Históricos Q4 conferidos byte a byte e **intactos**. Leitura do controle restrita
a reports fechados/evidências; nenhum comando, build ou output executado nele.

## Gates e native exits

PATH prefixado por `/Users/satanare/.nvm/versions/node/v26.13.0/bin` e TMPDIR
aprovado; ambiente/.npmrc preservados. Node26.13.0, npm11.20.0, TS7.0.2 nativo,
DrizzleRC.5 exata, pg/@types/pg8.23.1, Nest12.3.3 e oxlint1.91.0 intactos.
Flags rigorosos preservados; checker completo:72 entradas source/test e1189 no grafo.

| Execução nova | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings, `--deny-warnings` preservado |
| `npm run typecheck` | **1** | Native1, **exatas7 aceitas/zero locais**, `WAIVER_APPLIED`; **não TSC PASS** |
| `npm test` | **1** | Pretest autorizado; **680 testes,651 pass,29 fail,0 skipped/todo/cancelled** |
| `node packages/tenancy/scripts/clean-output.mjs test` | 0 | Limpeza do destino próprio, após arquivar evidências/artefatos |

Primeira execução real de `npm test`, não replay de Q4. O pretest preservou o
checker full1/target1 e emitter2, apenas as sete tuplas exatas; emissão condicionada
ADR0006/0007. Foram emitidos67 arquivos de testes. Contraprovas pipeline executadas
em cópia própria:16 directives removidas e16 reparadas, native1 em ambos, com
oracles exigidos; fonte original intocada. Isso **não** prova remoção/reparo de
todos os novos negativos contextuais/instalados nem G5.

Preparação test: token `e55b12ca-b41c-4fff-a0ee-d6c8fbdf0972`, wrapper0,
`WAIVER_APPLIED`. O wrapper validou receipt fresco antes do child; após runtime1,
revogou-o corretamente. Não se fabricou/copiou receipt para outro alvo; hash de
receipt pós-revogação não está disponível. Evidence original de preparação preservada.

Supervisor: PID/PGID45166, childExit1, groupEmpty:true, sem sinal, timeout,
escalation ou spawnError. Não confundir fechamento de processo com SQL cancellation.

## Findings Q4 — CLOSED_SCOPED

**Todos os sete IDs Q4 estão `CLOSED_SCOPED` somente no escopo estático/lint/tipos**:
Q4-TYPE-01/02/03/04 e Q4-LINT-01/02/03. Os seis diagnósticos locais e nove warnings
não reaparecem. O teste puro F3 de primary/falsy/cleanup também passou.
Não se aprovam por isso Pool/HTTP/CLI instalado, TAR adversarial inteiro ou runtime
SQL: outras falhas impedem a sequência. Ex.: testes TAR abaixo param antes do parser.

## Novos findings — lote completo das29 falhas

Paths relativos a `packages/tenancy/`. Fixes mínimos propostos, **não aplicados**.
Nenhuma das falhas foi pré-aceita por ser baseline014 ou fora de R.

### Q6-UNIT-01 — HIGH — Owner T — 1 falha

`tests/context-runtime.test.ts:123–132`, em particular126; assert auxiliar38.
Caso: `CTX accounts ["33333333-3333-4333-8333-333333333333"] rejects before acquire`.
Esperado: `TenancyError/CONTEXT_RESOLUTION_INVALID` antes de acquire.
Observado: `error instanceof TenancyError` **false** (esperado true).

Evidência estática causal: `ids.accountA` é um UUID **somente numérico**; `.toUpperCase()`
não muda bytes. O negativo está oferecendo valor canônico válido. A fronteira da
fixture44–52 usa sentinel `TEST_ACQUIRE_STOP`; o log não expõe a identidade do erro
original porque o próprio predicado aborta no instanceof. Não atribuir bug ao
codec por este negativo nem afirmar quebra de isolamento.
Fix mínimo: usar no caso uppercase um UUID com letras a–f e demonstrar que o valor
realmente mudou/ficou uppercase; manter rejeição, erro esperado e zero acquire.
Não converter este teste em positivo nem relaxar a regex do produto para verde.

### Q6-UNIT-02 — HIGH — Owner I — 16 falhas

`tests/package-content.test.ts:98–106` versus
`tests/support/installed-consumer.ts:231–232`.
Todos16 falham em `decodePackAuthority`, emitted JS166, **antes** do alvo principal.
Esperado: fixture de autoridade válida aceita, depois controles positivos/negativos.
Observado: `Error: INSTALLED_CONTRACT_INVALID` na construção da fixture.

Causa direta: `origin.source` para build é `dist/index.js`, mas `buildFiles` usa
`index.js`; o guard correto exige `output.path === 'package/dist/' + origin.source`.
Logo a fixture implica `package/dist/dist/index.js` e lookup incompatível.
Fix mínimo: construir origem build relativa a `package/dist/`, mantendo origem de
metadata/docs separada. **Não** afrouxar `decodePackAuthority`/PackAuthority nem
trocar negativos por catch genérico. Revalidar também negativos que hoje podem
ficar verdes por rejeição precoce da autoridade inválida.

Casos: P01/P02/P03/P05/P06/P07; L01/L02; T017-I2 resources/contextual negatives/CLI2;
F01/F02/F03/F04/F05. Inclui o teste TAR estendido F3, que não chegou à contraprova
octal; seu aceite comportamental continua pendente.

### Q6-UNIT-03 — HIGH — Owner T/tooling, delta de ownership pelo coordenador — 1 falha

`scripts/checked-tooling.test.mjs:21`, chamada227; wrapper `tests/tooling.test.ts`.
Caso: `output regression oracles remain executable outside admitted TS artifacts`.
Esperado: primeira preparação do sandbox exit0. Observado: **exit1**,
`Full checker admission blocked`, antes dos controles de stale/zero/deleted/symlink.

Fixture copia somente `context/tenant-scope.ts`; esse adapter e os factories atuais
importam `config.ts`, `context-scope.ts`, `values.ts`, que não são copiados.
Log do checker do sandbox contém oito TS2307 locais e quatro TS7006 derivados,
além das sete tuplas upstream. **Não** são novos erros no checker integrado real,
que teve zero locais. É defeito do fixture de regressão mantido no repositório,
não falha de instrumentação Q6.
Fix mínimo: incluir os três módulos contextuais reais na closure do fixture,
sem relaxar grafo/flags, retirar stale controls ou simular compiler verde.
Arquivo pipeline antes read-only exige autorização de delta, não escrita deste QA.

### Q6-UNIT-04 — HIGH — Owner I/corpus com coordenação T — 11 falhas

`tests/verification-corpus.test.ts:211–224`, check224;
`docs/testing/verification-corpus.json` e evidência002 histórica referenciada.
Esperado: arquivo core atual idêntico ao registrado002:
`58e5def21a03929c9574c2302df8901b8da5953c2dca2f8ddea51effc8f273f8`.
Observado, source `tenant-scope.test.ts` evoluído por015:
`e084743b1468039b15f54084edd1e729f77edbd225f6cc2736731ab1e6cb4322`.

O check global impede baseline e seis negativos de substituição de chegar ao
oracle `/required core subcase/`, mais positivo HTTP, dois joins e independent joins.
Fix mínimo: reconciliar o vínculo entre corpus vigente e evidência versionada;
preservar bytes/hash/logs002 imutáveis, fixando a fonte histórica correspondente
ou registrando evidência nova verificável para a versão atual. Não sobrescrever
hash histórico para parecer executado, remover o check ou aceitar stale evidence.

## Parada e pendências

29 falhas = **1 contextual +16 authority +1 tooling +11 corpus**. Todos os casos,
stacks, actual/expected e stdout integral preservados; análise sem reexecutar.
Não houve finding de produto R comprovado nesta execução, nem aprovação dele.

Primeiro gargalo após admissão: suíte integrada falhou. **Build, SQL CONTEXT015,
HTTP, consumer/G5 e exemplo NÃO executados**. Não há artefato build/tgz ou resultado
do compilador instalado; G5 não está "bloqueado por upstream observado" aqui.
G4/G5 seguem sem waiver. Sem SQL real,14 markers/quatro fixtures/PIDs/roles/oracles,
snapshot pós-acquire, setup parcial, CRUD/prepared/relations e HTTP permanecem
pendentes. Full SQL legado/AC3 nativo011 não executado nem alterado; `complete:false`
e obrigações antigas não se tornam PASS. Q5 doctor separado não é esta entrega.

## Cleanup e evidência retida

Logs próprios:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-q6-c_8pp04y`.

- Original do checker e da preparação arquivados;67 arquivos emitidos preservados
  em `emitted-test-artifacts/` **somente como evidência sem receipt/runtime autorizado**.
- Receipt revogado pelo wrapper; lease/staging ausentes. `.test-dist` removido
  pelo script existente; `.checked-typecheck.json` e `.checked-test-last.json`
  removidos somente após cópia byte a byte. Sem outputs `.checked*`, dist/test-dist.
- Sandboxes exatos `tenancy-009-negatives-NOgivE` e `tenancy-009-tooling-GMbhsZ`
  confirmados ausentes. Grupo45166 vazio; `ps` posterior sem processos do snapshot
  ou dos dois sandboxes. Sem ação sobre processos/recursos de outras sessões.
- Sem PostgreSQL/container/network/HTTP conectado nesta suíte offline; nenhum ID
  owned para teardown Docker e nenhum banco externo consultado. Pools unitários
  usam boundary de acquire sem conexão e fechamento await em finally.
-810 inputs/9807 dependencies/três symlinks e três reports Q4 intactos depois.
  Não houve alteração/remoção de expect-error em sources originais.
- Snapshot retido **para correção do bloqueio** e logs/artefatos retidos
  intencionalmente; não se afirma zero temps. Backups do coordenador intactos.

## Execuções e memória

1. Revalidação de manifesto/overlay/versões: motivo **finding/código F2/F3 novo**.
2. Lint/typecheck: uma execução nova por esse delta, classificada como **finding**,
   não replay gratuito. Nenhuma falha própria de coleta.
3. `npm test`/pretest: primeira execução real; contraprovas internas são protocolo
   do pipeline, não rodada adicional de QA.
4. Análise dos29 failures, arquivo/cleanup/integridade: sem replay/remediação.

**Memória consultada: sim** — contexto Q4 e busca dirigida; reutilizados ADR0008,
instrumentação Q4 e waiver exato/nativo não zero. Nenhum histórico virou PASS,
handoff consumido, nota durável escrita, subagente ou mudança de story/registro.
Próximo passo: coordenador despachar os quatro findings, congelar fontes corrigidas
e só então autorizar nova revisão independente. Este QA não corrige nem reexecuta.
