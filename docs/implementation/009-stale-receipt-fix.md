# 009 — REG009-STALE-RECEIPT-01: revogação antes da validação de freshness

**Candidato local corrigido, com 8/8 provas focais autorais; QA independente
pendente.** Não é fechamento do finding, QA-A, G3 PASS ou aprovação de G4/G5.
Story submetida novamente a Review, nunca Done.

## Finding e decisão delimitada

Reaproveitada a regressão independente
[009-runner-signals-tests.md](009-runner-signals-tests.md): nove cenários no hash D,
8/9 passaram; somente input alterado manteve recibo stale. Oracle original:
recibo existente **expected:false / actual:true**, sem execução indevida da suíte.
Nenhum cenário de sinal foi repetido nesta remediação.

No runner anterior, `verifyReceipt` lançava antes da criação do revogador. Agora,
`packages/tenancy/scripts/run-tests.mjs:117–145,159–162` estabelece o revogador
**sob lease próprio e antes** da verificação completa. A falha de freshness
revoga o recibo próprio no tratamento já existente. `verifyReceipt`, o compiler,
o classificador, flags/configs, manifests e lock não foram alterados.

Ownership de cleanup não se confunde com admissão de execução:

- Recibo e evidência de preparação devem ser arquivos regulares, sem symlink.
  A última preparação test deve ter token correspondente, `identity.pkg` exato,
  `wrapperExitCode:0` e admissão bem-sucedida correspondente. Ler um token de
  um objeto arbitrário não basta para autorizar sua exclusão.
- A remoção reconfirma lease por `assertOwner`, parents físicos, inode/dev do
  pacote e do recibo e token do recibo. Mantidos os controles anteriores; a
  função completa `verifyReceipt` continua obrigatória antes/depois do runtime.
- Sem evidência segura ou token correspondente, ownership é incerto: falha
  antes do runtime **e preserva** o recibo, em vez de apagar objeto potencialmente
  foreign. Preparações pelo CLI sempre produzem essa evidência. Um recibo isolado
  deixa de ser suficiente para iniciar consumo; não há fallback.
- Revoga-se somente o recibo identificado, não a árvore de outputs. Outputs
  stale permanecem indisponíveis ao runner por ausência do recibo; uma futura
  preparação deve ser nova. Nenhum diretório alheio é limpo para corrigir este bug.

## Prova focal física

Uma execução Node **v26.13.0**, **23:27:44.730Z–23:28:43.695Z**, exit **0** do
auxiliar autoral. Dois snapshots físicos owned A/B, montados exclusivamente do
inventário selado de QA009, sem bootstrap independente, código011/CLI013 ou scan
do source atual inteiro. Os 21 arquivos frozen por snapshot foram confrontados
antes/depois; apenas os dois hashes D/candidato substituem os antigos. Dependências
físicas conferidas pelo lock, versões e árvore de bytes sem symlinks/workspace link.
Configs/includes reais preservados, mais uma suíte TS própria que marcaria início
caso qualquer admissão inválida escapasse. **Zero suítes runtime iniciadas.**

Nove preparações reais: uma em B produz o recibo foreign genuíno; oito em A,
uma por cenário distinto. Todas por `compile-checked.mjs test`, sem forjar/editar
recibo para permitir runtime e sem restaurar recibos antigos para nova admissão.
Recibos foreign e links só foram usados como fixtures de recusa.

Cada preparação confirmou separadamente **full checker1 / target checker1 /
emitter2 / wrapper0**, sete tuplas completas comparadas ao oracle independente,
`strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true` e
contraprovas **16 removidas +16 reparadas**. `noEmitOnError:false` somente no
emissor. **Native FAIL preservado; não é tsc PASS.**

| Caso | Esperado e observado |
| --- | --- |
| Source owned alterado | Exit1, `Stale checked receipt: inputs changed`; recibo revogado, lease liberado. **Agora actual:false / expected:false.** |
| Só output owned alterado | Exit1, `Stale checked receipt: output changed`; recibo revogado, lease liberado. |
| Lease foreign + input stale | Exit1/EEXIST; lease, recibo e output preservados. Só o criador remove a fixture foreign. |
| Recibo genuíno de B em A | Exit1/`Uncertain receipt ownership`; bytes/inode/dev do recibo preservados, original B intacto e lease A liberado. |
| Recibo symlink para B | Exit1/`Unsafe receipt`; link e alvo foreign intactos, lease liberado. |
| Recibo symlink dangling | Exit1/`Unsafe receipt`; link intacto e alvo continua ausente, lease liberado. |
| Evidência symlink | Exit1/`Unsafe preparation evidence`; link, alvo e recibo intactos, lease liberado. |
| Evidência ausente | Exit1/ENOENT; recibo preservado por ownership incerto, evidência movida intacta e lease liberado. |

Em todos: nenhuma suíte iniciada e zero processos/grupos owned **antes** do
cleanup de emergência. Nos sete casos do driver comum, output permanece idêntico;
no último caso, só o output deliberadamente adulterado é consumido como negativo.
Os resultados registram expected/actual, exits, stderr, recibo/lease, marcador
runtime e ausência de grupos. Não há assert relaxado ou test skip/stub.

## Evidência, hashes e comandos

[evidence/009-stale-receipt-fix.json](evidence/009-stale-receipt-fix.json) preserva
o source exato do auxiliar, comandos/argv/cwd, inventários e árvore de dependências,
oito resultados e archive Brotli sem perda de **22527404 bytes** com os 17 processos
CLI e as nove evidências completas de preparação/checkers/emissor/negativos.
Archive SHA-256: `fa644836277d16a1ed3c0a5efe773026dcd6969c61e5a268906dcc9b417d735a`.

| Arquivo | SHA-256 congelado |
| --- | --- |
| `packages/tenancy/scripts/run-tests.mjs` | `3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496` |
| `packages/tenancy/scripts/compile-checked.mjs` — inalterado | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` |
| Evidência desta remediação | `0e728a3a3b63844d612eda3bd7f38b3ecbe5d4f68e7fd3365a279bd9f304caef` |
| Auxiliar TMP — source preservado no JSON | `f1b7d6b27680ca22358a9cbc2b6c61fef7252f7eb760616575daa36ea2bba35c` |

Base D do runner: `6b5f75191a1a91a87ee923e5af0bfa31c5c44aaa263002f445459abf942e206f`,
reconfirmada por reconstrução read-only do texto anterior, sem executar o bug.
Evidência da regressão independente preservada:
`790e89672cf5ca0fe7fd8ffc3e8e9e6db573ba29dd53aeb38db3ba97e135d822`.
Oracle QA preservado: `0e5afbff2e0ac5c3eb4252a69c6ed283b5f91f53ee1f53ae5637151584fc8f57`.
Driver independente intacto: `38049d8d080b92f4ebc0e793d1fdd3674040dae80c465a1ea3bb25c3b097576b`.

| Execução | Motivo / classificação | Exit |
| --- | --- | --- |
| Python read-only de identidade/reverse patch + criação TMP exclusivo | `finding`: conferir hashes de entrada e ownership, não reinvestigar sinais | 0 |
| Node26 `--check packages/tenancy/scripts/run-tests.mjs` | Sintaxe de código novo | 0 |
| Node26 `--check <TMP>/driver.mjs` | Sintaxe de helper próprio novo | 0 |
| Node26 `<TMP>/driver.mjs` | `finding` REG009-STALE-RECEIPT-01, 8 cenários/9 preparações necessárias | 0 |
| Nove `node <snapshot>/scripts/compile-checked.mjs test` | Inputs/cenários distintos, recibos novos; não são gates raiz repetidos | 0 operacional, full1/alvo1/emissor2 |
| Oito `node <snapshot>/scripts/run-tests.mjs` | Recusas reais e preservação de ownership | 1 cada, sem signal/spawn error |
| Node26 read-only de archive/17 records/oracles/hash/process table | Integridade e cleanup, sem reemitir/executar suíte | 0 |
| Conferência final read-only de docs/links/hashes/cleanup | Selagem após documentação, sem repetir teste | Resultado no relatório final |

Não houve falha própria de código/helper, repetição runtime ou retrabalho de
prompt. Duas leituras iniciais usaram `scripts/` na raiz, inexistente; foram
corrigidas para `packages/tenancy/scripts/` sem escrita (**falha própria de
localização**, não repetição de gate). `RTK.md` e diretórios devLoadAlwaysFiles
ausentes; sem substitutos criados. Git ausente; não inicializado.

## Cleanup e parada

TMP exclusivo `009-stale-fix-hc9p1ofv` removido na mesma execução, incluindo auxiliar,
snapshots, outputs, recibos, evidências e fixtures foreign de autoria própria.
Nenhum lease A/B residual. **17 PIDs e17 PGIDs diretos registrados ausentes**,
zero processos com o path owned; isso não é contagem de todos os subprocessos
efêmeros do compilador. Nenhum cleanup emergencial foi necessário. Reconferência
read-only às **23:29:47.990Z** confirmou diretório ausente e zero resíduos.

Somente runner e record/status da story alterados; relatório/evidência novos.
`compile-checked.mjs`, testes independentes e docs/evidência `009-bootstrap-types*`
não editados. Sem DB, install/ci, gates raiz, outputs compartilhados, remotes,
subagentes ou chamadas MCP midtask.

**Pendências:** QA independente revisar novo freeze e executar fan-in/gates uma
vez, após todos os writers congelados. Os quatro cenários de sinais e demais
passes da versão D não são reatribuídos ao novo hash; são evidência anterior preservada. Esta prova não
exercita substituição de inode/token depois da captura, timeout interno ou spawn
error do supervisor. Controles inode/dev/token estão mantidos e reforçados com
assert do lease, mas hashes não são sandbox contra escritores hostis concorrentes.
Recibos sem evidência segura permanecem deliberadamente recusados/preservados.
**G3 parcial sete/native FAIL; G4/G5 sem waiver.**

Memória consultada: **sim, via resumo do coordenador/contexto herdado**, reutilizando
RC.5 exata, Node26/TS7/pg8.23.1 e limites do waiver. Nenhum novo MCP midtask.
