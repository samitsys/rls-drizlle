# 017 — F8: contrato de ambiente e revisão estática da cadeia instalada

Data: 05/11/2026 local. Owner I/@dev. **AUTHORED_PENDING_QA**.
Novo despacho por **QA10-RUNNER-01 / HIGH**. Sem subagentes ou autoaprovação.
Critério de parada: lote de ambiente/cadeia e regressão autorados, para QA11.

## Evidência atual e reaproveitamento

Lidos integralmente, sem rerun ou instrumentação do produto:

| Fonte | SHA-256 |
| --- | --- |
| docs/qa/017-context-launcher-fixes-review.md | c10d2fb187026316f568e41ca3c648cfe4379f6cae3b7f9a286165c18ac892b4 |
| docs/qa/evidence/017-context-launcher-fixes-raw.json | 32f14732f491ae50ff3254a7f1775553f3f94a9592c6f1fde4bdd846cef0e54b |
| docs/qa/evidence/017-context-launcher-fixes-review.json | bc5f99ee60a40f967eb1a13ee0aa80acf63168faf30379f35313319ba4507709 |

QA10 fechou Q9 somente como **CLOSED_SCOPED_BOOTSTRAP**. Observou960/960 units,
lint0/zero warnings, checker nativo1/exatas7/zero locais, build condicionado0.
As28 contraprovas internas F7 não são28 testes TAP nem execução instalada.
O comando público real passou por bootstrap, lease, captura PackAuthority e launch
do entry; rejeitou antes de parseEntry/pack/install/G5 por configs npm herdadas.
PackAuthority não é digest tgz. Esses resultados são históricos QA10, não validação
do delta F8. **G5 NÃO EXECUTADO**, sem diagnóstico upstream instalado inferido.

F7/I2 e guards/proveniência conhecidos foram reaproveitados. A busca dirigida na
memória não substituiu as fontes locais. Nenhum patch, árvore de origem ou handoff
de outra frente foi consumido. Não houve revisão de arquitetura/Prisma/framework.

## Escolha mínima para QA10-RUNNER-01

`superviseRuntime` é shared/read-only e herda `process.env`. Em vez de afrouxar o
entry para aceitar configurações externas ou alterar a API do supervisor, o
wrapper valida primeiro o ambiente externo e **reconstrói esse ambiente herdado**.

- Runtime Node26.13.0 por versão e realpath preservado, sem confiar em PATH/npm
  metadata. Os mesmos guards PG*/DATABASE_URL/NODE_OPTIONS/NODE_PATH/RLS014_,
  token/password/credential/authorization/_auth permanecem; SECRET e AUTH literal
  também são recusados **antes de proof/lease/admissão**, não apagados para seguir.
- User/global configs continuam exigindo arquivos regulares, capturados por
  identidade, vazios, sob TMP. Config/cache agora exigem caminho normalizado,
  realpath idêntico e UID corrente; cache precisa ser diretório com parents sem
  symlink. `..`, aliases, symlinks e paths externos não passam por mero prefixo.
  Não se impõe novo modo de arquivo600 a um config vazio sob root privado: isso
  não fazia parte do contrato anterior. Nenhum default/config do usuário é lido.
- Se fornecido, npm_config_registry precisa ser exatamente
  `https://registry.npmjs.org/`; não há normalização permissiva ou fallback.
- PATH continua validado conforme F7 e reconstruído para Node pinado + system
  dirs fixos. HOME/TMPDIR preservados somente como diretórios normalizados,
  físicos, UID corrente, sob TMP aprovado. A validação inteira antecede a troca.
- Só sobrevivem **PATH, HOME, TMPDIR, LANG=C, LC_ALL=C, TZ=UTC**. Configs já validados,
  cache, registry, metadata npm e quaisquer extras não sensíveis são descartados.
  Não há novo campo/env/opção para evitar validação ou transportar credencial.
- O entry chama `assertInstalledEntryEnvironment()` incondicionalmente antes de
  parseEntry. Guard privado exportado apenas no módulo de testes para regressão:
  exige o runtime real pinado, exatamente as chaves permitidas, PATH/locale fixos
  e os diretórios físicos owned acima. Configs npm continuam proibidos no entry,
  inclusive quando vazios; agora o producer cumpre esse contrato.
- `environmentAt` e `prepareInstalledSandbox` continuam criando HOME/cache/tmp e
  user/global configs vazios **próprios**, com env explícito, engine-strict e
  registry pinado para pack/install/audit. Nunca reutilizam o config removido do
  caller nem recorrem ao HOME real do usuário para configurar npm.

Não se criou módulo público, monkey-patch, env hook no supervisor ou dependência.
O helper privado do entry não executa lane, não recebe uma opção de bypass e não
substitui parseEntry, LaunchProof ou validação de ownership.

## Findings concretos consolidados

Posições abaixo são as do **source antes de F8**; nenhum finding está aprovado pelo
autor. Os adicionais são demonstrações estáticas, não falhas runtime observadas.

| ID | Producer/consumer antes de F8 e impacto demonstrável | Tratamento no lote |
| --- | --- | --- |
| QA10-RUNNER-01 / HIGH | run-consumer.mjs:52–75 valida e retém npm configs; run-tests.mjs:69 herda; installed-consumer.integration.ts:710–712 recusa sua presença. Interrompe antes do protocolo/pack. | Reconstrução mínima após validação + guard real isolável, ainda incondicional. Supervisor intocado. |
| F8-ENV-SECRET | run-consumer.mjs:55–56 não inclui SECRET; entry:711 inclui SECRET. Ex.: CLIENT_SECRET chegaria até o entry/lease antes da recusa. | Recusa SECRET no wrapper; união de guards sensíveis e AUTH literal antes da admissão, sem sanitizar credencial para continuar. |
| F8-ENV-PATH-ALIAS | run-consumer.mjs:58 checa prefixo TMP; capture usa plainParents que resolve parents em type-diagnostics.mjs:33–40. TMP/x/../arquivo pode apontar fora da base textual sem uma checagem de caminho canônico; cache nem exigia diretório físico. | Normalização/realpath/UID antes de capturar/desconsiderar configs; diretório cache físico. Não foi acessado path externo para demonstrar o caso. |
| F8-CLI-G5-NEGATIVES | installed-consumer.ts:2242–2247 clona todo gate Nest para lane CLI. installed-consumer.integration.ts:569–602 exige negativos23+11 em Nest, mas NOT_APPLICABLE no CLI com gate PASS. Fixture positiva package-content.test.ts:826 já usa NOT_APPLICABLE. Um gate Nest realmente positivo seria recusado no alias real. | Producer projeta só negatives do alias CLI como NOT_APPLICABLE quando o gate dono já é PASS. Typecheck/build/install ordinals/installationScope/status são preservados. Todos23+11 negativos continuam no gate Nest; gate bloqueado conserva seus fatos/reasons. Nenhum status virou PASS. |

**Nenhum finding concreto fora da allowlist exigiu patch/delta.** Parent env
minimal/locale e validação de HOME/TMPDIR fecham a mesma fronteira de herança;
não são alegações de novo exploit observado. Registry remoto e compatibilidade de
dependências não foram sondados nem classificados como erros de produto.

## Revisão estática obrigatória — lote completo

| Fronteira auditada | Correlação local e conclusão limitada |
| --- | --- |
| npm público → wrapper | Root/package scripts apontam consumer/example para runInstalledLane; F7 verifica Node real e PATH estrutural, não prefixo lifecycle confiável. Example importa a mesma função, sem escrita. |
| wrapper → supervisor → entry env | F8 produz seis chaves; supervisor read-only não adiciona env; entry exige essas mesmas chaves/valores. Credenciais/configs indevidos falham antes de argumentos/lease. Regressão usa child com env omitido. |
| Entry → parseEntry/raw | Flag autorizada e pares --mode/--run-dir/--launch-proof/--artifact coincidem com args wrapper. Limites9 argv/8192 bytes/canonical base64url preservados; example exige artifact. Sem formato alternativo. |
| LaunchProof/authority/ownership | format1, binding canônico SHA256, invocationId/runId, leaseBinding, physical dev/ino/hashes, marker400, dirs700 e packageRoot coincidem entre createLaunch, decodeLaunchProof, authorityShape, observeLaunch, validateLaneRequest e validateCurrent. Transient/retained/control topologia e veto a ancestor node_modules preservados. Nenhuma autoridade foi construída nesta autoria. |
| Receipts/G3 → PackAuthority | capturePackAuthority e libraryGate usam compilerIdentity, build receipt SHA, JSON inputs hash, files/diagnosticsDigest e effective options conforme compile-checked producer. Os sete diagnósticos continuam só projeção G3 verificada; nenhuma admissão de consumidor decorre deles. |
| Pack producer → TAR/metadata | npm pack workspace usa env novo de environmentAt, destination retained; JSON record/tgz é inspecionado contra autoridade independente. Exports . /drizzle /nest /cli, bin tenancy-internal→dist/cli/main.js/shebang, modo executável755 e outros644 coincidem com package.json/producer/inspector. Headers/checksum/octal/limits/origins/import closure não foram afrouxados. TAR real ainda não observado. |
| Executables/PATH | Node e npm usam paths absolutos pinados; shebang/npm/bin CLI têm Node pinado primeiro. CLI link é contido/verificado. NativeDocker chama /usr/local/bin/docker absoluto com env próprio e socket via OS userInfo, não DOCKER_HOST/HOME herdados. Não houve probe de Docker/PG. |
| TemplateFreeze017 → sandbox | Archive014 SHA e cinco overrides017 conferidos por hashes físicos; candidates históricos continuam imutáveis. Materialização só troca file:__014_TGZ_ABSOLUTE_PATH__ pelo tgz admitido e verifica reversibilidade; rootDir/src/outDir/dist e placeholder coincidem. Nenhum template foi editado. |
| Registry/pinned versions → install/ci | Environment explícito pinado registry.npmjs.org/engine-strict. Manifests declaram Node26.13.0/npm11.20.0, TS7.0.2, types26.6.6, Nest12.3.3, RC.5/pg8.23.1; core peers/optional inventory guard coerentes. Instalação física, SRI/resolved/lock graph e engines continuam verificações futuras, não suporte presumido nem query ao registry. |
| Install → G5 → emissão | Normal install+ci, tgz integrity/non-link, conteúdo instalado, TS bin e flags strict/EOPT/noUnchecked/noEmitOnError/skipLibCheck:false. Baseline native0, zero diagnósticos/completude/stderr vazio precedem23+11 perturbações, build e runtime. Sem waiver/fallback/emissão antecipada. |
| Candidate → report → wrapper final | Artifact/SRI/inputFreeze/PackAuthority/binding reportados são rechecados no entry. Validators distinguem observed/not-run/blocked e correlacionam ordinals/processes/lanes. Corrigido o conflito CLI negatives acima; restante do schema/bindings sem incompatibilidade concreta adicional identificada. Wrapper exige groupEmpty e remoção comprovada do transient antes de liberar lease/finalizar. |

Esta tabela é revisão estática de compatibilidade de contratos, **não garantia de
execução da cadeia**, de pack válido, dependência compatível, cleanup runtime,
G5 limpo ou aprovação de CLI/AC4. Não se ampliou para análise de produto alheio.

### Hashs do freeze conferidos (somente leitura)

Archive014: `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`.
Os cinco paths com override017 conferem exatamente com templateFreeze017:

- core-only/src/main.ts: `b8800d6a469ab478db201fb0572dd5e83106002623b6861d930703f5b84f010d`;
- nest-esm/src/main.ts: `41a26898c45f44183828d931e2b93bf0efe8771ebd32e636683ff05191461fa0`;
- nest-esm/src/contracts.types.ts: `6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef`;
- examples/nest-http/src/main.ts: `8a5ea1d708057bd19b9f04284a2d2974f2adcae99929b2d551fe3156402d5372`;
- examples/nest-http/README.md: `c5456ddc961df89cb1c64b847d8ea846ba328506e77caf203391f4608b5f5d3a`.

Os três manifests e tsconfigs conferem com seus producedSha256 históricos014.
Linhas23+11 dos negativos conferem com helper e validator (inclusive193–221).
Nenhum hash esperado de artefato real/receipt/template foi atualizado.

## Regressão autorada — expected, não observed

O agregador stdlib `.mjs` e a bridge existente continuam no mesmo fluxo unitário;
tooling.test.ts não foi editado. O nome do teste agregador e todos os28 negativos
F7 permanecem, inclusive Node copy com evento entered, mesma versão, realpath
diferente, exit42/rejeição exata e ausência de signal. Crash não aprova o caso.

Além do PATH/bootstrap marker, as baselines direta e npm consumer/example passam
a lançar child com **herança padrão**, que importa o guard real do entry emitido
em `.test-dist` pelo pretest legítimo. Sua main não é executada: não há args/proof,
receipt ou report falso. O child precisa passar esse guard e retornar exatamente
as seis chaves, Node/version corretos e marker privado. Imports ficam fora do
catch de rejeição esperada, portanto módulo ausente/erro de load não passa.

Novas contraprovas: metadata extra não sensível é descartada pelo wrapper; sua
reinserção no entry falha; user/global configs vazios mas reintroduzidos no entry
falham; cache/registry reintroduzidos e SECRET/AUTH/credential/PG/Node envs falham.
Registry externo, aliases em config/cache/HOME/TMPDIR e symlink de config owned
devem falhar. Há baselines positivas antes dessas mutações. O teste não altera
status/receipts para simular a passagem da cadeia pública instalada.

Config symlink de teste aponta apenas para arquivo da própria fixture. Unlink
confere dev/ino e tipo; primary/cleanup são transportados por presença inclusive
falsy e agregados fora do finally. Root removal continua sujeito a marker/dev/ino,
árvore sem links, groups/streams drenados e verificação de ausência. Deadlines,
output bounds, IPC de PGIDs owned e veto a delete por incerteza F7 permanecem.
Nenhum root/grupo/recurso foi criado agora; isso será exercitado por QA11.

O ajuste CLI é uma correção estática de producer para o contrato positivo já
existente no validator/fixture. Não se executou um report real positivo de G5/CLI
para validá-lo, nem se criou report sintético alegando observação instalada.

## Arquivos realmente escritos e proveniência

| Path | SHA-256 antes F8 | SHA-256 depois F8 |
| --- | --- | --- |
| packages/tenancy/scripts/run-consumer.mjs | 1812cce7356a8c4926d91d7cd454b0f9fc47d736b01658779a06465a2337e130 | 5d8145882d7279c1ba549feb23e89222367ff25f2a5a81a76a0d4197e48ec487 |
| packages/tenancy/scripts/installed-launcher.test.mjs | 8973452ce9c21251154253ee7cc32c425d05f603ed9b13d1a02abf86a2eb88b0 | 60cd8ed5aab39b14202410da3366637b1e9a268a00dc810387e430fb8103e412 |
| packages/tenancy/tests/installed-consumer.integration.ts | 3ea79f3ea3b48fd8da05d31f03f31731017a5b7c7bae17364595e47aa30db5f6 | ca33dbd351f8b55e40e7701c7dff9d188bdef0b2180c7a88a397198eeb2cb23a |
| packages/tenancy/tests/support/installed-consumer.ts | 9c816b26318b3cbcbd012af9772baee523947c53060130c8698b574973441777 | dbc20c4bd815d2e8123b1b078bb7708d5d7241eb424447590509e7cca88e68e5 |
| docs/implementation/017-context-entry-environment-fix.md | ausente; novo | informado externamente ao próprio texto |

Nenhuma escrita fora desses cinco paths. Manifests/configs/pins/flags, classifier,
emitter, run-tests.mjs, bridge, package-content, receipts, source R/D, stories,
registro e reports históricos intocados. Lacuna I2 segundo/último setter instalado
continua aberta. Sem seam de setter, autorização de publicação ou nova feature.

## Execuções, limites e handoff de responsabilidade

Uma execução F8, motivo **finding/delta QA10-RUNNER-01 + revisão estática batch
expressamente solicitada**. Somente leituras, autoria e hashes. Uma consulta de
path de harness incorreto gerou leitura/busca sem resultado; **falha própria de
localização**, corrigida consultando o import real, sem executar produto. Não houve
retrabalho de prompt ou repetição de gate. Zero agentes, gates/compiler/typecheck,
lint/tests/build, npm probes, install/pack, PG ou runtime nesta autoria.

Lote concluído para QA11, sem necessidade de delta externo identificada. QA11
executará somente após esta entrega, usando fontes/receipts fresh e o comando
público real até entry/report/pack, respeitando o primeiro bloqueio real. Nenhum
resultado novo, G5 exit/diagnóstico, tgz ou sucesso instalado é antecipado. O waiver
de sete diagnósticos e seus exits nativos permanecem inalterados; consumidor exige
zero diagnósticos sem waiver antes de emissão/runtime. Coordenador é o único
escritor de stories/registro. Autor não fecha o finding ou a story.

Memória consultada: **sim** — contexto F7/I2 e busca dirigida atual; evidência local
QA10 prevalece, sem handoff alheio ou escrita de memória durável.
