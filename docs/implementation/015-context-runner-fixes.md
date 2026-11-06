# 015 — X1: selector SQL contextual e candidato de wrapper

Estado: **SOURCE_AUTHORED_QA_PENDING**. Não é execução, QA, aprovação dos ACs,
G4 integral, suporte ou transição de story. Worktree exclusiva `rls-context`.

Motivo novo X1: os dois bloqueios estáticos registrados no relatório T2§4. Escrita
restrita ao entrypoint SQL abaixo e este relatório. Não houve escrita em qualquer
input congelado Q3/T1, `scripts/run-tests.mjs`, HTTP source/guard, manifests,
configs/pipeline, stories/status/registro ou origem.

## 1. Fonte entregue

Arquivo: `packages/tenancy/tests/sql-executor.integration.ts`.
SHA-256: `96ff2395df8414e42e57f3e00ee138b5092e60f4df55828467a9e2ddc1be0f33`.

- Selector exato privado `--case CONTEXT015`, somente com quatro posições argv
  (node, JS, --case, CONTEXT015). Desconhecidos/extras continuam recusados antes de
  Docker. Não é feature pública do pacote nem runner novo.
- A nova seleção chama somente `contextMatrix`; não adquire fixture legada nem
  chama casos históricos como se fossem aprovados pela015. Os corpos dos casos
  contextuais T2, incluindo seus asserts/erros esperados, não foram reescritos.
- `full` sem argumentos ainda chama contexto e matriz histórica. Seleções
  full/handoff/setter/remaining15, seus IDs/selectedCases, counterproofs e três
  obrigações em `blocked` foram preservados, com o bloco legado apenas envolvido
  pela seleção e reindentado. Nenhuma delas ganhou exit0.

## 2. Condições do resultado scoped

Claim da seleção nova: **`executor-context015-scoped-only-not-full-G4`**.
Campo de sucesso específico: **`contextSubsetCompleted`**. O `complete:false`
global e `blocked` históricos permanecem, inclusive num futuro exit0 contextual.

As condições são observadas em runtime futuro, não declaradas aprovadas aqui:

1. Quatro fixtures reais distintas: Alpine/Debian × serial max1/parallel max3.
   `contextResults` guarda inclusive resultado parcial/falho; `contextFixtures`
   identifica environment/lane, dataset e IDs de container/network.
2. Oracle fechado T1 `baseline` antes/depois de cada fixture, dez linhas esperadas
   predefinidas, e `oracleRows === 10`. O caso CRUD já exige `after-crud` e restaura
   baseline em finally; não se deriva expected do resultado de consultas-alvo.
3. Role efetiva verificada, Pool ended, created/removed e acquired/released
   balanceados, zero erros de host, sem primary/poolCleanupError/cleanupError.
4. Cleanup do helper confirmado e **nova verificação independente read-only** de
   ausência dos quatro containers e quatro networks pelos IDs owned exatos. IDs
   precisam ter64 hex e ser distintos por fixture. O selector não remove/adota
   recursos e não abre API de SQL/DSN/admin.
5. Quatorze marcadores previstos comparados como multiconjunto exato aos
   observados; ausente, inesperado ou duplicado impede sucesso. Por lane:
   - serial: HEALTHY-REUSE-PRINCIPAL-OPTIONAL;
     CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH; SNAPSHOT-BEFORE-NATIVE-ACQUIRE;
     DIRECT-LOCAL-ROLLBACK-SAME-PID;
     ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF;
     ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER (todos prefixados `CTX015-`);
   - parallel: `CTX015-PARALLEL-CAUSAL-BARRIER`;
   - cada marcador é qualificado por tag Alpine/Debian, não apenas contado.
6. `contextMatrixCompleted` somente é marcado depois dos asserts de todos os
   resultados e marcadores. Depois disso ainda é exigido `local.dispose()` sem
   falha (sandbox temporário do Docker ausente), nenhuma lease histórica residual,
   nenhum erro/cancelamento e todos os witnesses de dataset/cleanup completos.

O report inclui `contextProofs` com os PIDs/fatos produzidos pelos asserts T2,
`contextSelectedMarkers`, `contextObservedMarkers`, missing/unexpected/duplicate,
`selectedUnconfirmedCases`, `contextResults`, `contextFixtures`, primary/cleanup,
`temporaryAbsent` e `cancelledSignal`. Assim PID saudável, LOCAL rollback no mesmo
PID, discard/replacement e concorrência causal continuam provas distintas.
As listas históricas `notExecuted` permanecem explícitas para a seleção contextual.

**Exits:** SIGINT130/SIGTERM143 têm precedência. Somente `context015` pode sair0,
e apenas com `contextSubsetCompleted === true`; falha, exceção, marcador ausente,
cancelamento ou cleanup incerto resulta em não sucesso. Os demais modos continuam
exit1 fora de sinais. Não há skip/todo/desabilitação ou redução de asserts.

Esse exit0 scoped futuro não afirma G4 integral, native AC3 legado, sinais011,
regressão legada executada ou conclusão015. QA deve classificar a regressão
pertinente separadamente; fonte histórica ou snapshots anteriores não são PASS.

## 3. Patch futuro do wrapper — NÃO aplicado nesta execução

**Coordenador: aguardar Q3 parar e liberar seus inputs antes de aplicar.** Conferir
que os contextos abaixo ainda correspondem ao arquivo corrente; caso contrário,
reconciliar o delta, sem aplicar sobre trabalho em andamento. Não utilizar receipt
gerado antes da alteração do wrapper para executar a fonte alterada.

Patch mínimo/exato, usando o formato de patch do harness (quatro linhas adicionadas,
uma removida; nenhuma mudança de supervisor/lease/env/admissão):

```diff
*** Begin Patch
*** Update File: packages/tenancy/scripts/run-tests.mjs
@@
   'sql': 'sql-executor.integration.js',
+  'sql-context': 'sql-executor.integration.js',
   'http': 'nest-http.integration.js',
@@
-        const args = lane === undefined ? ['--test', ...files] : files;
+        const fixedArgs = lane === 'sql-context' ? ['--case', 'CONTEXT015']
+          : lane === 'http' ? ['--012-http-runtime-authorized'] : [];
+        const args = lane === undefined ? ['--test', ...files] : [...files, ...fixedArgs];
         runtime = await superviseRuntime(process.execPath, args, { cwd: pkg, ...timing }, cancel);
*** End Patch
```

`sql-context` é alias fechado para o **mesmo** JS existente e argv literal fixo;
HTTP recebe somente seu argumento de autorização já exigido, sem retirar guard.
Não há passthrough de process.argv, flags SQL/env/targets nem execução bare JS.
`Object.hasOwn(lanes,lane)`, existência do JS e pertença ao receipt, fresh hashes,
lease serial, receipt revocation, verificação posterior, ambiente e POSIX process
group/supervisor/kill/cleanup/cancelamento permanecem no mesmo caminho existente.

Nota de contagem: o patch acrescenta três linhas líquidas (uma entrada e troca
uma linha de args por três); não exige mudança de manifest, pin, range ou flags.

## 4. Receita de QA após aplicação autorizada e freeze

Executar somente por QA, com **Node v26.13.0** selecionado no PATH de node/npm.
O selector também confere a versão exata antes de adquirir recursos. Conferir
versão, aplicar o wrapper após liberação Q3 e **só então** gerar receipt fresco:

```sh
node --version
node packages/tenancy/scripts/compile-checked.mjs test
node packages/tenancy/scripts/run-tests.mjs sql-context
npm run test:http
```

Exigir `v26.13.0` na primeira linha e não prosseguir com outra versão. O wrapper
HTTP já gera sua própria preparação fresca; isso é etapa do comando vigente, não
uma rodada de QA por story. Não chamar o JS emitido diretamente para contornar
admissão/supervisor. Preservar logs brutos, receipt, hashes, PIDs, markers e
witnesses de cleanup. Dados reais de futura execução não foram antecipados aqui.

`npm run test:sql`/sem argumentos continua limitado pelas obrigações nativas
históricas e exit1: ninguém removeu o contrato011. A nova seleção permite avaliar
a matriz015 sem mascarar esse estado global. G3 mantém nativo1/exatas7 **não PASS**;
G4/G5 sem waiver. Regressões/gates comuns permanecem no plano combinado do QA.

## 5. Registro e parada

Uma execução X1 por findings novos T2§4. Só leitura focal dos trechos relevantes,
autoria de dois paths e hashes; nenhum agente, compiler, gate, install/build,
teste, SQL/PG/Docker ou recurso de teste. Não houve repetição de helper/coleta/QA,
autoaprovação ou atualização de story/status. Sem cleanup de recurso criado por X1.

Memória consultada: **sim, contexto já conciliado** T1/T2 e despacho X1;
reaproveitados ADR0008, limites dos históricos011 e G3/G4/G5, sem redescobrir probes,
consumir handoff alheio ou escrever nota durável. Parada: source selector scoped e
patch candidato entregues; aplicação do wrapper aguarda coordenador após Q3 e a
execução/revisão aguarda admissão do QA independente.
