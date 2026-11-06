# QA12 — F9 Darwin bootstrap e primeiro pack real017

**Veredito: BLOCKED na admissão do artefato após PACK0, antes de install/G5.**
**QA11-BOOTSTRAP-01: CLOSED_SCOPED_BOOTSTRAP.**
**QA10-RUNNER-01: CLOSED_SCOPED_ENTRY_CHAIN.** Novo **QA12-PACK-01 / HIGH** aberto.
Data local05/11/2026; execução06/11/2026 UTC,00:59–01:05.

## Autoridade, versões e escopo

Execução somente no snapshot físico
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.
Manifesto `qa017-darwin-bootstrap-fixes-input-manifest.json`, SHA-256
`45ba03f14c4622b5e1c13fe4afe3d7394c755b035db748bffaa778da8aee9592`.
812 inputs, mesmos paths QA11, exatamente duas substituições F9; demais bytes e
9807 dependências/três symlinks internos conferidos antes/depois. Nenhum transitivo
omitido, output histórico executado ou manifesto antigo usado para admitir F9.

F9 fechado lido/arquivado, SHA
`07f308bc9771924078b8241ef632b4c193b1cc86e49b836b5c271968a87d20d1`;
QA11 fechado reconciliado. B1 foi **fornecido pelo coordenador**, não repetido.
Instrumentos QA11/QA10/Q9 reaproveitados. Sem origem/handoff/outra frente.

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, PATH inicial
pinado; Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5. Grafo72 entradas/1189
arquivos, strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true,
skipLibCheck:false. Pins/configs/flags/exports/source intocados pelo QA.

## Execuções e resultados reais

| Comando/etapa | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1, exatas7 aceitas, zero locais; **não TSC/G3 PASS** |
| `node packages/tenancy/scripts/compile-checked.mjs test` | **0** | Full1/target1/emitter2, wrapper0;67 arquivos |
| `node <logs>/focal-bootstrap.mjs` | **0** | Bootstrap stdlib **1/1**, sem skips |
| `node packages/tenancy/scripts/run-tests.mjs` | **0** | Suíte completa **960/960**, sem skips |
| `npm run build` | **0** | Full1/target1/emitter2, wrapper0;116 arquivos |
| `npm run test:consumer` | **1** | `R014_ENTRY_NON_SUCCESS`; report final `IDENTITY_MISMATCH` |
| PACK interno, ordinal1 | **0** | npm pack real criou tgz, PID11393 |
| `node packages/tenancy/scripts/clean-output.mjs test` / `build` | 0 / 0 | Após arquivo/revogação próprios |

**`npm test` decomposto explicitamente:** preparação test legítima uma vez, focal
sob lease/receipt/supervisor, depois runner normal completo com o **mesmo receipt**.
Não houve segundo pretest nem suíte duplicada. A repetição do bootstrap dentro da
bridge integral é a cobertura obrigatória do plano focal→full, não retry gratuito.

O wrapper QA focal importa APIs existentes read-only `leaseAsync`, `verifyReceipt`
e `superviseRuntime`; exige input hash do `.mjs` e entry emitido no receipt, verifica
antes/depois e aguarda groupEmpty antes de liberar lease. Não é entry instalado,
não cria proof/receipt e não chama worker. Receita/script e observações arquivados.
Focal:1 teste/pass1/fail0, duração5700,981166ms. Pai completo:960/pass960/fail0,
duração44047,128042ms. Bridge integral passou em5981,951541ms. Esses counts são
observados, não soma de probes internos ou projeção aritmética dos960 QA11.

Preparações condicionadas mantiveram16 removed+16 repaired em **cada** alvo,
native1/oracles esperados. Não são as contraprovas23+11 instaladas. Waiver7/G3 não
vira strictcompile PASS nem admissão de consumidor.

| Alvo | Token | SHA-256 receipt |
| --- | --- | --- |
| test, compartilhado focal/full | `68a765c5-3554-4359-b6d1-2b65d651ce13` | `aabc2c8d9910bf0bac0b9eee2fc8ab05b3ab3d03643fd67a14ae3de0e66040c3` |
| build | `0e775aac-3c89-47eb-84fd-2e6a1094562c` | `0dd7af5b33bc579614065168fe5405c66f271a8c62617e41e05734d47af64003` |

## Fechamento limitado QA10/QA11

Focal/bridge exigem baselines direta/npm real consumer/example da fixture e guard
real emitido, herança padrão: parent seis chaves, child sete. O perfil CF é derivado
de platform/UID reais e bytes exatos; demais envs/locale/Node/PATH/HOME/TMPDIR continuam
fechados. Contraprovas CF são aplicadas **após startup/import**, com baseline anterior;
plataformas alternativas são testes de predicado puro, não suporte da biblioteca.
F7/F8 e Node copiado permanecem obrigatórios: entered/mesma versão/outro realpath/
rejeição exata/sem signal; crash/import/spawn error não satisfazem os asserts.

Os testes passaram integralmente. Eventos individuais/PIDs internos não são
exportados em sucesso; a evidência é o resultado do agregador com asserts
incondicionais, não um dump de env. O consumer **público real**, com HOME/TMPDIR/
configs/cache próprios e sem variáveis sensíveis herdadas, avançou por bootstrap,
entry, proof e candidato até **PACK real** e produziu report validado/finalizado.
Isso fecha os findings de ambiente/bootstrap, **não pacote017/G5/AC4 integral**.
Alias CLI F8 mantém seu escopo estático: nesta execução seus gates estão BLOCKED,
sem23+11 perturbations ou ramo instalado positivo observado.

## Finding QA12-PACK-01 / HIGH — build/pack incompatível com admissão

**Owner:** I/@dev, contrato build/pack017.
**Paths mínimos:** `tests/support/installed-consumer.ts:1370–1389,385–387`,
`scripts/run-consumer.mjs:127–130` e `packages/tenancy/package.json:files`
(os dois primeiros sob `packages/tenancy/`).

**Expected:** tgz fresco compatível com PackAuthority/inspector existentes: bin CLI
executável0755 e ausência de `.map` proibidos pelo inspector.
**Actual:** PACK ordinal1 native0/closed, report `primaryCode:IDENTITY_MISMATCH`,
`artifactIdentity:not-observed`, sem candidate-identity/authority/npm-pack-record.
O tgz real retido contém **117 membros**, incluindo **58 `.map`**, e
`package/dist/cli/main.js` com modo **0644**, embora a autoridade projete0755.
Shebang correto presente; metadata empacotada idêntica ao package.json local.

Inspeção read-only dos **mesmos bytes**, com `/usr/bin/tar` instalado (sem novo
parser customizado, execução do inspector ou replay do pack):

```text
-rw-r--r-- ... 992 ... package/dist/cli/main.js
package/dist/cli/argv.d.ts.map
package/dist/cli/argv.js.map
package/dist/cli/catalog.d.ts.map
```

**Precisão:** o report localiza o bloqueio na fase de artefato após PACK0; não
serializa a instrução exata que rejeitou, nem preserva stdout/stderr bruto do PACK.
Não se afirma uma ordem de predicates observada. Modo/bin e58 maps são contradições
concretas do mesmo tgz com o contrato, suficientes para o lote do finding. Nenhuma
tentativa foi feita para obter verde, instalar ou neutralizar o inspector.

**Fix mínimo solicitado, não aplicado:** alinhar a saída legítima build/pack com o
contrato existente (bin0755 e exclusão de maps), mantendo pins/flags rigorosos e
checks independentes; testar o pack real. Preservar diagnóstico/record bounded de
pack rejeitado para distinguir predicates sem replay. Não chmod/editar o artefato
pelo QA, afrouxar o inspector, forjar identidade ou emprestar receipt histórico.

## Tgz observado, não admitido; G5 NÃO EXECUTADO

- Arquivo: `rls-drizzle-tenancy-internal-0.0.0.tgz`,89095 bytes.
- SHA256: `1e50e96c49125d47b63e092756b5be268f5b155922c1af24db62800053bc87bf`.
- SHA512: `733a287bbc2063b237b0385a761ec324b3330f701b9424c7134911be7d5160197a42de46de23d901b64284b95ae7538dff655a899fec6df038fb8b7557598878`.
- SRI calculado dos bytes: `sha512-czooe7wgY7I3sDhadh7DJLMzD3AblCTHE0kRvn1RYBl6Qt5G3iPZAbZChLla51ON/2VaiZ/sbfA4+4t1V1mIeA==`.
- PackAuthority SHA256: `2486692d96a2af1661416a671997d6b05753b8c3df82a31a1e96c383e9b9b9b6`.
- Run ID: `25bc98176ba6879496831aab0479352d`; PACK ordinal1/PID11393.

Os digests do tgz são observações independentes, **não CandidateIdentity admitida**.
Todos os gates instalados core-only/Nest/CLI estão BLOCKED com `not-run:
UPSTREAM_BLOCKED` (bloqueio anterior, **não erro upstream TypeScript observado**).
Nenhum install/ci, lock/closure instalada, compiler ordinal/native exit/diagnóstico
G5,23+11 controles, emissão ou runtime instalado.45 caseResults permanecem NOT_RUN.
DI/HTTP/SQL/CLI2/example pendentes. Sem artefato admitido para exemplo; não se usa
tgz rejeitado/cópia histórica como autoridade. Sete erros G3 não antecipam G5.

## Cleanup e recursos retidos

O report **wrapper-final real** registra transientRemoved:true, groupEmpty:true,
uncertain:false, cleanupCodes:[] e fixtureResources:[]; primary IDENTITY_MISMATCH
preservado. Não houve recuperação manual de lease nem wrapper-final fabricado.
Focal PID/PGID6518, units7703: childExit0/groupEmpty:true. Entry11392: childExit1,
groupEmpty:true, sem signal/deadline/escalation; PACK11393 closed/native0.

Reports e tgz foram correlacionados com build receipt/inputFreeze, hash do report
entry e intervalo de criação; cópias regulares e dev/ino/hashes conferidos. Descoberta
de path não foi usada como autorização de delete. Wrapper removeu controles/marker/
transient e liberou lease por seu próprio contrato; root de evidência não foi apagado.

Arquivados raws/receipts/outputs antes da revogação. Receipts próprios revogados;
clean-output test/build0; sem `.checked*`, lease, `dist` ou `.test-dist` no snapshot.
HOME/cache/tmp/configs privados removidos por dev/ino conhecido após arquivo.
Sandboxes negativos exatos `tenancy-009-negatives-rF3afn` e
`tenancy-009-negatives-wT7ocY` ausentes. Bootstrap cumpriu cleanup/grupos obrigatório;
seus IDs internos não foram exportados, não se inventa uma listagem externa deles.
`ps` posterior exit0/sem paths owned ativos. Nenhum dos cinco slots PG/Pool/listener
instalado adquirido; sem Docker probe/prune/kill por regex/adoção de recurso alheio.
812 inputs/9807 deps/três symlinks e26 reports históricos/controle intactos após.

**Retidos explicitamente, sem autoridade de runtime:** snapshot; logs/scripts/cópias
emitidas em `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-qa12-207cv_xo`;
root `014-run-EtPoHL/retained` no mesmo TMP aprovado, dev16777233/ino110113641,
com tgz rejeitado e reports reais. Não se afirma zero temporários.

## Motivo e parada

Uma rodada F9: input/versões → lint/types → preparação test → focal verificado →
suíte inteira pelo runner normal/same receipt → build → consumer público → análise
read-only do tgz existente → arquivo/cleanup/integridade. Parada no primeiro gargalo
causal da cadeia instalada. Zero retry/autofix/subagente/falha própria/retrabalho
de prompt. SQL/HTTP source015, Q7 PG, capturaQ3 e B1 não repetidos.
Lacuna I2 segundo/último setter instalado permanece aberta. Sem alteração de
stories/registro, G3 PASS/G4 full/Done, publicação ou aprovação final017.

**Memória consultada: sim** — contexto QA11/F9 e instrumentos corrigidos reaproveitados;
nenhum handoff consumido ou investigação de outra frente.
