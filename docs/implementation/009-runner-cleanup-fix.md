# TestAuthor009 — remediação source-only de QA-A-LINT-01

**AUTHORED_SOURCE_ONLY / QA DELTA PENDING.** Corrigidos os dois throws de cleanup
apontados no driver, preservando primário e falhas secundárias. Não é lint verde,
QA/Done, nova execução9/9 ou liberação integrada009/010; ambos permanecem Review
conforme handoff, até a decisão independente e o gate obrigatório.

Fonte do finding: `docs/qa/009-010-integrated-review.md:14–30`. Baseline do driver:
`38049d8d080b92f4ebc0e793d1fdd3674040dae80c465a1ea3bb25c3b097576b`.
O warning de `src/cli/index.ts` pertence a outro owner: arquivo WIP não lido/editado.
Nenhuma alteração ou retomada de Nest012, produção009, classifier, configs,
manifests, tipos, story ou registrosQA.

## Delta e preservação

Helper novo **privado de testes**, `scripts/runner-cleanup.mjs` (26 linhas), com
três funções pequenas, sem I/O/logging/handlers globais:

- `captureOutcome`: registra fulfilled/value ou rejected/reason; `throw undefined`,
  null e demais valores falsy continuam rejeições, sem teste de truthiness.
- `collectCleanupFailures`: tenta **todas** as ações owned em ordem, capturando cada
  falha síncrona/assíncrona, inclusive undefined/null.
- `settleOutcome`: fora de finally, relança o motivo único intacto; múltiplos motivos
  distintos por `Object.is` viram AggregateError de mensagem constante, ordem
  **primário → cleanups**, sem flatten, mutação ou serialização dos erros.

Não é deslocamento cosmético de um throw para helper. O trabalho do subteste e
do parent inteiro é capturado antes de tentar cleanup. Cada restauração/check
também é uma ação capturada; não pode escapar de um finally e apagar o primário.

No driver final:

- Supervisor tenta discovery, cada grupo owned com ownership reconfirmado,
  reap bounded de todos os filhos e verificação residual, mesmo após falha anterior.
- Barrier tenta destruir cada socket e fechar o server, mesmo se outra ação falhar.
- Subteste tenta supervisor, socket, restore, foreign-marker e residual check. Só
  depois decide o resultado, conservando o primário e todas as falhas observáveis.
- Restore só é armado depois de ler o original; exige árvore/marker owned e arquivo
  regular não symlink. Foreign lease exige diretório/marker regulares próprios,
  token exato e apenas o arquivo esperado antes de remover sua fixture. Ownership
  incerto nunca autoriza unlink/remoção de recurso alheio.
- Qualquer cleanup falho é levado ao parent, mesmo se uma tentativa final funcionar.
  Os cenários seguintes param por contenção; isso **falha**, não produz skip verde.
- Parent tenta todos os supervisors/barriers/residual checks antes de decidir
  remoção. Com incerteza conhecida, preserva a árvore e seu estado para diagnóstico;
  não apaga como resolvido. A escrita de `.runner-cleanup-state.json` fica só na
  árvore owned verificada, flagwx, com contagens/PIDs/PGIDs e fase before-removal;
  **não** guarda causas/config/DSN/SQL nem é recibo de admissão.
- Falha de ownership/escrita/remoção/diagnóstico também é capturada e mantém erro.
  Se `rm` em si falhar parcialmente, não há segunda remoção: preserva-se o que
  restou; não se promete desfazer operações do filesystem ou escrever evidência
  quando o próprio ownership não pode ser confirmado.

A verificação de **zero PIDs/PGIDs antes do rescue** permanece dentro do resultado
primário. Resgatar órfãos em cleanup não a torna verde. Os nove cenários e seus
oracles de receipt/lease/foreign bytes, exits, handshake e hashes não foram relaxados.

**Ajuste adjacente, falha própria estática da autoria anterior:** o observador
`absent` usava Promise.race para o deadline, mas seu loop interno poderia continuar
após rejeição do race. Agora o próprio loop encerra no deadline, mantendo **8s/25ms**.
Não é nova reprodução runtime; evita polling pendente no caminho de cleanup falho.

## Contraprovas novas — AUTORADAS, NÃO EXECUTADAS

`scripts/runner-cleanup.test.mjs`: **19 casos**, sem DB, runner, filesystem ou
recursos externos. Doze casos nomeados mais sete parâmetros falsy:

| Grupo | Expected |
| --- | --- |
| Sucesso/value e sucesso undefined | Valor original, ações na ordem, nenhuma rejeição inventada. |
| Primário e cleanup isolados | Mesmo motivo/objeto, sem wrapper desnecessário. |
| Primário + sync/async cleanup | AggregateError ordenado com todos os motivos distintos. |
| Duplicatas e AggregateError externo | Object.is remove duplicatas de identidade; agregado externo continua opaco. |
| Restore/foreign-marker falhos | Ações seguintes de socket/residual ainda são tentadas; motivos preservados. |
| Rescue bem-sucedido após falha | Primário continua rejeitado, nunca green por cleanup. |
| Cleanup externo após agregado interno | Agregado primário inteiro é preservado, sem flatten. |
| 0/-0 e NaN | Distinção/dedup exatamente por Object.is. |
| undefined/null/false/0/-0/empty-string/NaN | Primário-only, cleanup-only e ambos mantêm rejeição e ordem. |

Cobertura autorada não é resultado nativo desses testes. Filesystem, sockets e
supervisão reais continuam dependendo da avaliação do delta pelo QA independente.

## Conferências realizadas, sem runtime

No Node26.13.0 absoluto, três `--check` separados para driver/helper/unit: **exit0**,
stdout/stderr vazios. Após reforçar os asserts de identidade do unit, somente esse
arquivo teve novo syntax check: **exit0**, sem executar testes. `--check` não
importa nem executa esses módulos e não é lint.

Um diff read-only por **reversão em memória** das regiões alteradas recuperou
exatamente o baseline38049..., **26513 bytes/554 linhas**. Isso prova que o restante
do driver original (fixture, parser, preparação, cenários e oracles) não mudou,
além da ordem de captura do original antes de armar a restauração. Nenhum baseline
foi escrito em disco, script serializado executado ou TMP criado para o diff.

| Fonte final | SHA-256 |
| --- | --- |
| `packages/tenancy/scripts/runner-signals.test.mjs` | `33d01d160bb57e290c3f408aaa144d8ecc53835200c46df89ea4f70f8e851fdc` |
| `packages/tenancy/scripts/runner-cleanup.mjs` | `3fd37797b8192797719e05e4bdc78c7fc9f777fb6d419823ec19d9a9e097197a` |
| `packages/tenancy/scripts/runner-cleanup.test.mjs` | `2527115b0b21f474b456f0a4181950e6c2bee3c29eae86f4b685cac1b41f6b1d` |

Hashes de produção conferidos antes/depois e **inalterados**:

- runner: `3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496`;
- compiler: `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588`.

O9/9 independente histórico citado no QA-A (`fc6c00e3...`) continua evidência do
driver/produto anteriores; não é apresentado como execução deste novo driver.
Nove oracles preservados não significam nove testes atuais executados.

## Execuções e handoff

| Execução | Motivo / classificação | Exit |
| --- | --- | ---: |
| Hash read-only inicial | finding QA-A-LINT-01, conferir baseline/ownership | 0 |
| Três syntax checks, um por arquivo | Código novo, sem import/execução | 0 cada |
| Reversão/diff/hash read-only | Provar delta restrito e produção inalterada | 0 |
| Syntax check unit final | Falha própria estática de oracle: acrescentados asserts `equal` de referências nos agregados, além do deepEqual | 0 |
| Hash read-only final das fontes | Selar o unit reforçado, preservar driver/helper e ausência de suppressions | 0 |

Sem rerun de testes/gates, falha própria de execução ou retrabalho de prompt. Os
ajustes estáticos de autoria/oracle acima não são falhas runtime reproduzidas.
Nenhum lint raiz/focal, TSC,415 testes, build, PG ou9sinais foi executado.
**Units0, runtime de biblioteca/runner0, DB0, TMP0, filhos de teste0**; não há
resíduo próprio a limpar. Nenhum lease/output compartilhado foi adquirido/limpo.

Coordenador/QP deve congelar os dois writers (driver009 e CLI do outro owner)
antes de executar gates compartilhados. QA distinto decide necessidade do9sinais.
Em cwd `packages/tenancy`, Node26, escolher **um** caminho focal, sem repetir units:

```sh
node --test scripts/runner-cleanup.test.mjs
```

Ou, se o delta exigir sinais reais, uma invocação conjunta:

```sh
RLS_009_RUNNER_SHA256=3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496 RLS_009_COMPILER_SHA256=bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588 node --test scripts/runner-cleanup.test.mjs scripts/runner-signals.test.mjs
```

Gates raiz ficam para a rodada independente autorizada após freeze. Nenhum recibo
antigo autoriza esses inputs novos; o runner focal conserva preparação fresca
estrita/receipts reais e o grafo real não foi recortado. Configs/strict/EOPT/TS7
e o waiver limitado7 permanecem: native1 conhecido **não é PASS**, warnings de
lint não foram aceitos e **G4/G5 continuam sem waiver**.

Escritas exclusivas: três scripts desta tabela e este novo relatório/JSON
`docs/implementation/evidence/009-runner-cleanup-fix.json`. Sem QA/Done próprio.
Memória consultada: **sim**, handoff, QA-A e contexto herdado; sem MCP midtask ou
subagentes. Selagem documental final é read-only, sem nova execução de código.
