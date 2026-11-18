# QA014 — Validação final do caminho crítico

**FAIL_OFFLINE_SUITE_BLOCKS_CANDIDATE — 05/11/2026.** Lint0; typecheck native1 com
**somente as sete tuplas upstream autorizadas**; suíte **567 testes,551 pass,16 fail**.
Um finding novo consolidado, **F014-FINAL-01 HIGH**, no builder comum de autoridade
Test2. **Parada antes de build/pack/consumer/G5/exemplo**, conforme a condição de
admissão do despacho; nenhum candidato pronto ou QA-D aprovado.

Frente única `local-candidate-final-validation`, QA independente dos autores.
Evidência/raw completo: [`evidence/014-candidate-final-validation.json`](evidence/014-candidate-final-validation.json),
SHA-256 **`ea0da33732c942b9d9903a9ed6a40315a7ce402a52c1f3a4a00bbff57a5d4555`**.
Sem subagentes, correção de produto, retry de gate ou documento por fase.

## Freeze, deltas e reuso

| Binding | SHA-256 |
| --- | --- |
| Dev FINAL fixes JSON | `83aef181721c32578d098128a7711794ea0dc9717cd612f0ecd3fcad6eab5507` |
| `tests/support/installed-consumer.ts` | `0d9da752a39a5184b40a81699ebcd3cf326137ac03a831d4bf7385818810fd44` |
| `scripts/run-consumer.mjs` | `1bd39be8d5c0baeb0b6ca0a131acb64602c1443aa37b746f9bf660a51b1bb3b6` |
| Test2 entry | `bb72055288d720c95b4413352c5916b0a3ee2acf3b33421b72a7b383b4e8d8fc` |
| Test2 unit | `e45cf7a49339a0139b7438d58e5bb1c264e77da8570220558e2a0073ae6a72d3` |
| Sources79 | `9fe2900ae4d8a17cb4a5d9ef911c7aed580f5836eaa600f9436c129bbfa272d7` |
| Dependências físicas9810 | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |
| **Freeze combinado** | **`9608d4e14f61d9009c74e55231c0369f8bab3b281aeaf7841bb73ecd778b3a3e`** |

Antes/depois: sources79, templates11, instalação física e identidade do package
root iguais. As duas bases83aef conferem com UTF8 do01570; fontes reais after,
diffs forward/reverse integrais e seus hashes conferidos independentemente.
Revisados **somente os hunks novos** contra QA407190, não contrato inteiro.
Tipos/IPC/guard/negativos/pins intactos; nenhum API/driver/waiver novo.

Test2 reutilizado pelo MD **3304eaf5…a1bb4b9**, sem segunda revisão integral.
QA8438/f81/407190 e contratos2470/QA613/e388 reutilizados fora dos deltas. Audit651f
e QA67eee aceitos **só root**; zero nova consulta audit. Partes históricas QA-B/
QA-C/CLI não foram reexecutadas como lanes de integração. A inspeção focal do
builder após falha real abaixo é motivo novo, não repetição do review anterior.

## Disposição dos10 grupos /11 IDs Dev3

**Aceite estático não é prova de execução instalada.** IDs RUN permanecem limitados
ao delta inspecionado; lifecycle/story/ledger não foram alterados.

| Grupo | Disposição e evidência |
| --- | --- |
| **GATE-02 HIGH** | **RESOLVED_SCOPED_NATIVE**:41 branches NOT_RUN literais, reason preservado/never exaustivo; TS2322 local ausente nos checkers reais. |
| **GATE-03 MEDIUM** | **RESOLVED_SCOPED_NATIVE**, ambas as parcelas: trim NUL/espaço Dev3 preservado; predicado char-code Test2 reutilizado. Lint0/zero warnings, sem rule disable. |
| **RUN-01 HIGH** | Delta aceito estático: current_setting medido na mesma tx após SELECT/RELATION/RAW A/B e conferido no parent; missing-setting null. SQL instalado **NOT_RUN**. |
| **RUN-02 HIGH + GATE-04 MEDIUM** | Delta aceito estático: primário por presença antes do close, cleanup separado, falhas falsy/ordem preservadas, sem segundo close falho nem finally substituidor. **GATE-04 resolvido no lint0**; composição work+close instalada NOT_RUN. |
| **RUN-03 HIGH** | Delta aceito estático: comandos não detached no grupo original009; prova bounded de ausência de descendentes antes de cleanup, excluindo somente entry vivo/observer aguardado. Falta de prova retém unsafe/lease. Caminho npm instalado NOT_RUN; não é sandbox contra fuga deliberada de grupo. |
| **RUN-04 MEDIUM** | Delta aceito estático: CLI compartilha types/build/ordinals do scope, mas negatives NA; Nest checked23 preservado. Projeção instalada NOT_RUN. |
| **RUN-05 MEDIUM** | Closure runtime/d.ts do root e opcionais inspecionados no delta; subpaths legítimos preservados. **A01/A02 falharam no setup comum antes dos guards**; validação runtime da correção permanece pendente. |
| **RUN-06 MEDIUM** | Delta aceito estático: pós-create decode/observe/argv/recheck dentro do tratamento owned; rollback usa capturas próprias ou retém identities/lease, sem adotar request inválido. Bootstrap instalado NOT_RUN. |
| **RUN-07 MEDIUM** | Delta aceito estático: unicidade/path seguro/bijeção npm↔TAR, size/mode e autoridade independente. **A03 falhou no setup comum**, sem observar a nova decisão de bijeção. |
| **RUN-08 MEDIUM** | Delta aceito estático: preimages bounded de lock/grafo/versions/engines/audit retidos antes do cleanup, com ordinals/hash/identities/rechecks. Nenhum dado instalado/audit novo foi produzido para validar esse caminho. |

**Test2 nativo:** GATE-01/TS2345 também **RESOLVED_SCOPED_NATIVE**, sem erros locais;
GATE-03 Test2 coberto pelo lint0. T2-03 não recebe PASS dos oracles integrais:
F03 falhou no setup comum. T2-01/02/04/05 conservam o recorte estático anterior,
sem inventar sucesso dos asserts que não foram alcançados.

## Única rodada serial e pipeline009 original

Node absoluto `/workspace/operator/.nvm/versions/node/v26.13.0/bin/node`, npm do mesmo
PATH **11.20.0**, TS7.0.2/Drizzle **RC.5 exato**. Cwd root. Coletor/analisador8438
reutilizados/rebaseados; helpers012 pinados. HOME/cache/TMP/configs vazios próprios,
allowlist sem `.env`/PG*/DATABASE_URL/NODE_OPTIONS/tokens herdados; stdin DEVNULL.

| Comando, uma vez cada | UTC início → fim | PID/PGID | Native resultado |
| --- | --- | --- | --- |
| `npm run lint` |21:42:08.695567 →21:42:09.018632 |43854 | **0**,0 warnings/0 errors |
| `npm run typecheck` |21:42:09.040460 →21:42:11.119341 |43938 | **1**, exact7 upstream/0 locais, WAIVER_APPLIED |
| `npm test` |21:42:11.148025 →21:45:04.375623 |44043 | **1**, pretest admitiu; runtime falhou |

Tuplas completas path/posição/código/mensagem comparadas ao conjunto autorizado
e ao raw original: **3 TS2307 +4 TS2420 exatos**, zero novos/TS2578 nos checkers
principais. Native/full/target têm exit1; emissor condicionado tem **exit2**;
preparer0/WAIVER_APPLIED. **Não é TSC PASS nem G3 integral PASS.**

Graph full1173/56 fontes; target/emissor1169/52. strict/EOPT/
noUncheckedIndexedAccess true, skipLibCheck false, noCheck não habilitado. Apenas
emissor autorizado muda noEmit/noEmitOnError para false; checkers rigorosos intactos.
Os16 controles009 removed/repaired concluíram no pretest:16 rejeições locais e16
TS2578, native1; raw preservado. Sem pretest extra ou testes focais. Negativos23
instalados014 não executados.

**Resumo real:**567 tests,0 suites,551 pass,16 fail,0 cancelled/skipped/todo;
duration166219.278958ms. Os37 grupos014 resultaram em **21 pass/16 fail**, não37 PASS.
Supervisor original: runtimePID/PGID44289, childExit1, groupEmpty true, sem sinal,
timeout, spawn error ou escalation. Nenhuma falha foi neutralizada.

## Finding novo — F014-FINAL-01 HIGH

**Fonte:** `packages/tenancy/tests/package-content.test.ts:86`, AC1/6. O builder
`authority()` usa `origin.source = member.path.slice('package/'.length)` também
para outputs build, mas as chaves de `buildFiles` são relativas a **dist/**.

Exemplo literal: membro `package/dist/index.js` recebe source `dist/index.js`;
o guard real exige `package/dist/`+source, isto é, `package/dist/dist/index.js`, e
busca buildFiles[`dist/index.js`] quando a chave real é `index.js`. A rejeição
ocorre em support163–166, emittedJS102–108, antes da inspeção/oracles pretendidos.
Isso é defeito do **arranjo Test2**, não bug RLS/Drizzle demonstrado nem falha de
coleta. Guard e contrato não devem ser afrouxados para aceitar a fixture inválida.

Casos falhos: **P01/P02/P03/P05/P06/P07, L01/L02, F01–F05, A01–A03**.
Stacks brutos mostram decodePackAuthority/INSTALLED_CONTRACT_INVALID; A01/A02
encapsulam a rejeição do positivo em T014_UNEXPECTED_REJECTION. Um único motivo
comum consolidado, não16 findings. Negativos reject-only que passam não provam
seu guard-alvo quando a autoridade positiva já é inválida.

**Critério de correção:** ajustar somente os dados de origin.source dos membros
build para a mesma chave relativa a dist usada em buildFiles, preservando origins
corretos dos package-input/docs, autoridade independente, API frozen e todos os
positivos/mutantes. Sem alterar decodePackAuthority, suprimir asserts ou fabricar
artefatos. A validação dos caminhos nominais/negativos continua pendente; não foi
feito autofix nem rerun nesta frente.

## Artefatos, cleanup e limites

- Preparer emitiu52 outputs sob token **`1b3f8350-872c-4fd0-b8bb-40adaaa337a3`**.
  O runner original **revogou o receipt fresco após runtime1**. Receipt test atual
  ausente; `.test-dist`52 arquivos retido **inerte**, sem autorização para execução
  adicional. `.checked-test-last.json` e `.checked-typecheck.json` atuais preservados.
- **Build/pack/tgz/consumer/G5/exemplo NOT_RUN** pelo primeiro bloqueio da suíte.
  Nenhum digest tgz/candidato inventado. `dist/`60 arquivos preexistentes permanece
  byte-idêntico; receipt build antigo stale, não consumido. Lease/staging ausentes.
- Raw stdout/stderr, exits/argv/UTC, inventários e logs npm próprios arquivados no
  JSON antes do cleanup. Coletor e analisador próprios preservados em
  `evidence/014-candidate-final-validation-collector.py` e
  `evidence/014-candidate-final-validation-analysis.py`; hashes vinculados no JSON.
- Seis grupos identificados do coletor/runtime ausentes na mesma execução; zero
  sinais de cleanup. PIDs internos dos checkers009 não são expostos: nenhuma
  metadata retrospectiva inventada. Não houve wrapper014/fixture/PG/HTTP instalado.
- TMP **`014-candidate-qa-wdlrmj0s`**, dev16777233/ino109955987, removido somente após
  verificação de ownership e arquivamento. Runtime TMP tinha só node-compile-cache;
  ausência confirmada na mesma execução. **Resíduos temporários próprios0; DBs0**.
  Outputs root intencionalmente retidos acima não são alegados como cleanup apagado.
- Root audit651f/QA67eee não foram repetidos/promovidos a audit de consumidor.
  Licenças Drizzle/oxlint/TypeScript/LicenseRef, private/UNLICENSED e publicação
  permanecem pendentes; sem legal PASS, risk waiver ou suporte presumido.

## Execuções e parada

1. **finding/código novo83aef+Testfixes:** deltas/proveniência/freeze e reuso dos
   blocos intactos; sem novo despacho ou revisão integral de contratos/Test2.
2. **falha própria:** rebase inicial usou `sources[].path` em vez de `targetPath`;
   parou antes de TMP/gates. Corrigido só schema do coletor, nenhum comando de produto
   repetido. Na análise, normalizado o root relativo dos inventários dist arquivados;
   os60 hashes já coincidiam. Sem novo scan/gate para corrigir metadata.
3. **finding/rodada única autorizada:** identities Node/npm e lint/typecheck/test,
   raw/freezes/cleanup; a condição da suíte impediu build e fases caras.
4. **finding/raw novo:** análise dos sete diagnósticos e das16 falhas, leitura focal
   de builder/guard/stack; causa consolidada sem focal rerun/autofix.
5. **finding/entrega:** este MD+JSON em lote e coletores próprios, sem escrever
   fonte/config/manifests/lock/story/ledger/plano/status/consumidor externo. Sem publish/push/PR.

Documentação Node26/npm11/PostgreSQL18/Drizzle1.0 já consultada foi reutilizada,
com limites dos pins RC.5/18.6 preservados; nenhuma API externa nova ou consulta
redundante nesta frente. **STOP no primeiro bloqueio concreto: suíte exit1.**

Memória consultada: **sim, por reuso** de f81/8438/407190/3304/67eee/83aef/2470,
sem página/handoff novo. Nenhum passo administrativo intermediário foi solicitado.
