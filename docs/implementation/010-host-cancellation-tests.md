# 010 — Regressões independentes de cancelamento do host

**SPECIFIC_REGRESSION_PASS — 11/11 casos executados.** Autoria de regressão,
**não revisão final**, QA PASS010, encerramento da story ou liberação do CLI013.
Execução: 2026-11-04, **22:50:11.205Z–22:50:55.301Z**. QA final deve ser distinto.

## Ownership e proveniência

Arquivos desta entrega, sem alterar fontes de outros autores:

- `packages/tenancy/tests/host-cancellation.integration.ts`
- `docs/implementation/010-host-cancellation-tests.md`
- `docs/implementation/evidence/010-host-cancellation-tests.json`

SHA256 da lane:
`1ab38f0e3cf7ea6d68e42a6c6dc7b1a1044b622dbcaf705c8a0e2c89cac15f16`.
SHA256 da evidência:
`9ce60f59c42dcadd6dc81d4ddf6bf2e85f00c2cb5e5ac64ca24ab390d91b609c`.

Handoff consumido: `docs/implementation/010-host-cancellation-fix.md` e evidência
`010-host-cancellation-fix.json`, hash
`b25a755e231f80c326c3116b3b23e8e6f35ca43e67e6e8ec59780fbde215c171`.
Helper executado **congelado**, hash
`58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`.
Os hashes dos inputs atuais foram reconferidos antes de remover o snapshot.
O parecer estático original de `SEC010-HOST-01` permanece histórico e intocado.

## Ambiente e gate anterior ao PostgreSQL

- Executável absoluto: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`.
  `PATH` coloca esse diretório primeiro; env allowlist, HOME/TMP exclusivos.
- TypeScript **7.0.2**, `pg`/`@types/pg` **8.23.1**, `pg-pool` **3.14.0**.
- PostgreSQL **18.6**, imagem local `postgres:18.6-alpine`, ID fixo
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
- Cópia física dos quatro TS (lane, helper, harness, cases fechados013), dois SQL,
  base integral e dependências instaladas; symlinks só apontam para dentro do
  snapshot. Nenhum source/teste de produção013 foi incluído.
- Manifests sealed010 usados somente para topologia ESM. Não foi usado o pipeline
  ativo do produto. A árvore física de dependências pode conter pacotes não usados;
  o **grafo compilado/executado é pg-only**, sem Drizzle/Nest/`packages/tenancy/src`.
- Focal estende `tsconfig.base.json`, adicionando apenas `rootDir`/`outDir`/`files`.
  Base SHA256 `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`.
  Todos os flags herdados, incluindo strict/EOPT/noEmitOnError=true e skipLibCheck=false.
- **tsc nativo exit0, zero diagnósticos, sem waiver**, antes de importar/executar
  a lane PG. `--listFiles`, hashes do grafo e `--showConfig` estão preservados.
  Não houve erro de compilação, relaxamento, shim ou suppressão.

## Protocolo e resultados

Consumo black-box de `executeRlsFixture(fixture, work, { observe })`:
observer recebe exclusivamente objeto frozen `{ phase: 'acquire'|'release'|'end' }`.
Não recebe Pool/client/SQL/segredo. O controle também chama a API com dois argumentos.
Nenhum patch do driver, acesso privado ou release de client gerenciado pelo Pool.

| Modo | Resultado esperado e observado |
| --- | --- |
| `role-first-acquire-abort` | Abort no primeiro acquire, role não verificada, work0, `CANCELLED`; acquire/release/end uma vez cada. |
| `managed-query-abort` | NOTICE antes do settlement; abort; query57014; `CANCELLED`; uma aquisição/liberação do work pelo Pool. |
| `explicit-client-abort` | NOTICE, abort, query57014; caller executa uma release bem-sucedida no finally mesmo após abort; `CANCELLED`. |
| `pending-query-work-returned` | Negativo deliberado: work retorna com query ativa; `PG_POOL_RESIDUAL`, lease1 no início do close; query57014, lease0 no fim e cleanup real. Não é sucesso do helper. |
| `observer-acquire-throws` | Exceção síncrona com canários; `HOST_OBSERVER_FAILED`, work0, cleanup completo. |
| `observer-release-throws` | Exceção síncrona com canários; `HOST_OBSERVER_FAILED`, work0, cleanup completo. |
| `observer-end-throws` | Exceção após close confirmado; `HOST_OBSERVER_FAILED`, cleanup completo. |
| `managed-query-sigint` | Parent envia SIGINT ao PID owned após IPC de NOTICE; query57014, signalScope confirma SIGINT; `CANCELLED`. |
| `managed-query-sigterm` | Mesmo protocolo com SIGTERM; query57014, signalScope confirma SIGTERM; `CANCELLED`. |
| `work-and-cleanup-failure` | Work lança `RLS_ASSERTION_FAILED`; transporte rejeita só a primeira remoção com `DOCKER_COMMAND_FAILED`; ambos preservados, pool fechado, retry owned no finally remove recursos. |
| `two-argument-control` | Query curta, helper sem erro, pool fechado e cleanup completo; nenhum observer exigido. |

Todas as cinco queries longas retornaram SQLSTATE **57014 exato**. O bloco fechado
emite `RAISE NOTICE 'HOST_CANCELLATION_QUERY_ACTIVE'` antes de `pg_sleep(30)`;
`statement_timeout=3000` drena a query. **Sem sleep de ordenação**, promessa de
cancelamento SQL instantâneo ou rollback. O negativo tem handlers da Promise
anexados imediatamente, sem fabricar unhandled rejection no próprio teste.

Trace típico: `acquire,release` da role, `acquire,release` do work, `end`.
Os traces completos por caso e lifecycle com elapsedMs/clients/leases estão na
evidência. Em todos os 11 casos, `pool-close-confirmed` precede
`docker-cleanup-start`, com clients0/leases0. Pool/client errors: **zero**.

## Supervisão, privacidade e cleanup

Lane é `.integration.ts` de entrada explícita: requer IPC, modo fechado,
`--fixed-helper-frozen` e Node exato. Não entra automaticamente em unitários.

Cada child usa `PostgresFixture`/`localDocker`/`signalScope`. Após acquire e **antes
de qualquer Pool**, envia somente os IDs recém-criados; parent confere IDs únicos,
labels/names correspondentes, imagem, rede, mounts e isolamento antes do ACK.
O token privado de ownership fica só na memória do supervisor, nunca no relatório.
Targets vêm exclusivamente de `endpoint()` validado; sem DSN externo, `.env`, SQL
admin genérico, pull/prune ou adoção de recursos alheios.

Parent faz fork com `--unhandled-rejections=strict`, pipes e IPC. Child usa
`uncaughtExceptionMonitor`, **não handler que captura/ignora erro fatal**.
Sinais são enviados apenas após `query-active`; o parent espera `close` antes de
auditar IDs ou considerar recuperação restrita. Deadlines do child e do parent
não foram acionados. O caminho de recuperação excepcional não precisou executar.

- **11 exits nativos de child0**, supervisor0, stdout/stderr de cada child **vazios**.
- **Zero uncaught/unhandled**, zero mensagem `async-failure`, falso sucesso ou hang.
- Os casos de sinais têm native exit0 porque esta entrada de teste consome o sinal
  e verifica `CANCELLED`; não são testes de exit130/143 do CLI do produto.
- **11 Pools confirmados fechados**, 11 containers + 11 redes ausentes, após cada
  child e novamente na auditoria final por IDs exatos. Zero resgate pelo parent.
- PIDs **e process groups** dos 11 children ausentes; TMP de cada child vazio.
- TMP do Docker parent/auditor removido. Logs/scripts/snapshots/hashes foram
  preservados antes de remover a raiz exclusiva
  `010-independent-cancel-ddtrb4xs`; ausência dessa raiz confirmada.
- Nenhum payload de erro externo, senha, DSN, SQL privado ou token saiu nos streams
  dos children. Canários literais aparecem apenas no source do teste preservado,
  não na saída runtime. A evidência não serializa credenciais do endpoint/inspect.

## Execuções e falha própria

| Execução | Motivo | Resultado |
| --- | --- | --- |
| `node --version` | Runtime exato antes da lane | 0, v26.13.0 |
| `node node_modules/typescript/bin/tsc --version` | Compilador exato | 0, 7.0.2 |
| `tsc -p packages/tenancy/tsconfig.host.focal.json --pretty false --listFiles` | Gate focal de todo o grafo | 0, zero diagnósticos |
| `tsc ... --showConfig` | Conferir todos os flags herdados | 0 |
| Primeiro `run.py` | Validar versions/symlinks antes do runtime | **1 — falha própria**, sem Node da lane/DB/Docker |
| Segundo `run.py` → supervisor + 11 forks | Depois de corrigir apenas o guard do instrumento | 0; 11/11, cada caso uma vez |
| `final-audit.mjs` | Revalidar os 22 IDs, 11 PIDs/groups e TMP antes de apagar snapshot | 0 |
| Exportação/verificação dos inputs | Preservar provas e remover somente a raiz owned | 0 |
| Verificação documental final read-only | Conferir hashes de sources/scripts/raw logs, evidência, TMP ausente e PIDs ausentes | 0 |

Falha própria: o guard inicialmente exigia symlinks resolvidos dentro de
`inputs/node_modules`. O link do workspace `@rls-drizzle/tenancy-internal` resolve
legitimamente em `inputs/packages/tenancy`; correção exige destino dentro de **todo
o snapshot físico**, sem liberar destinos externos. Não alterou helper, testes ou
base; **nenhum red runtime/tsc** foi ocultado. Repetição classificada como
**falha própria**, não finding do fix nem retrabalho de prompt.

Não repetidos: 40/42 unitários baseline, matriz histórica010, probes006/009,
root lint/typecheck/test/build ou gates do produto. Nenhum agente/MCP midtask,
story/gate/ADR/manifests/locks/produção013 modificado.

## Reprodução e handoff para QA distinto

Na evidência: `sourceSnapshots`, `manifestSnapshots`, `dependencyHashes`,
`compiledGraphHashes`, `compilerAndVersionExecutions`, `runtimeExecution`,
`runtime`, `finalAudit` e `supportScripts` integrais, com hashes. Os instrumentos
são temporários preservados como texto, não novos scripts do repositório.

Para uma execução futura autorizada, materializar `prepare.py`, `supervise.mjs`,
`run.py` e `final-audit.mjs` em **nova raiz exclusiva** no TMP aprovado, validar pins
e hashes e executar `python3 "$RUN/prepare.py"` antes de
`python3 "$RUN/run.py"`. O segundo só abre a lane após compile0 e validação da
config. Não chamar o child diretamente, pois exige ACK/IPC do parent.
Manter o mesmo env allowlist/Node absoluto e cleanup na execução. `export.py`
preservado é registro desta coleta, com guard desta raiz e evidência inexistente;
**não deve ser usado para sobrescrever esta evidência ou remover outra raiz**.

Pronto para **QA final independente deste autor**, limitado a esta regressão e aos
hashes testados. Não há claim de executor Drizzle, CLI013, G3 integral/G4/G5,
compatibilidade instalada, SQL hostil, TLS/poolers/cache, SIGKILL ou callback não
cooperativo. Não se atualizou nem autoaprovou o finding/story no parecer de QA.

**Memória consultada: sim — conversa, handoff e artefatos010 reaproveitados**;
sem MCP midtask conforme pedido.
