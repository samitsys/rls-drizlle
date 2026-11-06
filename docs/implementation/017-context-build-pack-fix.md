# 017 — F10: saída legítima build/pack

Estado: **AUTHORED_PENDING_QA**. Owner I/@dev. Data local:05/11/2026.
Execução única por **QA12-PACK-01/HIGH** e delta de ownership explicitamente
autorizado para config build/pipeline/bootstrap tooling. Sem agentes ou gates.

## Evidência reaproveitada

Lido integralmente `docs/qa/017-context-darwin-bootstrap-review.md`, SHA-256
`fdf5c7480b80eac4e3223791d98026651f40a86161f82eba556ef7e4580e750e`.
Contexto I/F9 e busca dirigida na memória reutilizados, sem origem/014, handoff
alheio ou nova investigação de outras frentes.

QA12 observou focal1/1 e full960/960, fechamento limitado dos findings PATH/env/
Darwin e primeiro PACK real ordinal1/native0. O mesmo tgz retido tinha117 membros,
58 maps e bin0644 contra autoridade0755; bloqueou em IDENTITY_MISMATCH antes de
install/G5. Não se atribui ordem exata de predicates ao raw nem erro upstream de
TypeScript. **G5 NÃO EXECUTADO.** Esses resultados pertencem a QA12, não a F10.
Nenhum tgz, output ou receipt histórico foi executado, alterado ou adotado aqui.

## Patch pontual

### Config de saída, não filtragem posterior

Em `packages/tenancy/tsconfig.build.json`, somente `sourceMap` e `declarationMap`
passam de true para false. `declaration:true`, extends/rootDir/outDir/include e
todos os flags rigorosos continuam. Não se filtra o pack nem remove `.map` depois
da emissão para aparentar conformidade. Target test e config base não mudaram.

`expectedOutputs` já deriva os sufixos da config efetiva: sourceMap:false e
declarationMap:false deixam `.js` + `.d.ts`. Para o mesmo conjunto que produziu116
outputs em QA12, a expectativa é58 outputs, não116. Não foi observado novo count
nesta autoria, nem introduzido count fixo ou tolerância a arquivo extra.

### Bin executável no staging admitido

Em `compile-checked.mjs`, depois da emissão admitida, igualdade checker/emitter e
`verifyArtifacts`, mas **antes de promoção e seal do receipt**, o build:

1. Confere o staging exato criado pela execução (dev/ino, diretório físico e parents
   sem symlink). Não adota staging por prefixo. Cleanup build também exige essa
   identidade antes de remover staging remanescente.
2. Confere metadata bin fechada: exatamente tenancy-internal→`./dist/cli/main.js`.
   Nenhum path de metadata é usado para escolher um destino arbitrário de chmod.
3. Exige output absoluto/normalizado/real, parent chain sem symlink e bin regular,
   sem hardlinks (`nlink:1`). Abre com O_NOFOLLOW e confere identidade fd/nome.
4. Lê apenas o prefixo bounded e exige shebang exato `#!/usr/bin/env node\n`, com
   tamanho/mtime/ctime estáveis durante a leitura. Bin ausente, alias, link, header
   inválido ou metadata inconsistente falham, não são consertados silenciosamente.
5. Aceita na emissão somente modo0644 ou0755; group-write/special bits/outros modos
   falham. Executa **fchmod(fd,0755)** somente nesse staging owned e verifica modo,
   identidade e invariância dos bytes. Não altera conteúdo nem inputs SRC.
6. Revalida bin antes de promoção e no destino promovido antes de escrever receipt.
   Exports/declarations, inventário exato e listas emitidas mantêm todos os checks.

`verifyBuildBin` é verificador read-only privado do módulo de scripts. A freshness
de receipt build o chama depois das validações existentes: exige0755 exato,
shebang/metadata/regularidade/identidade. **Hash de bytes não detecta chmod**; este
check explícito evita que0644/0775/04755 seja aceito sob o mesmo digest. Freshness
não executa chmod, repara arquivo ou modifica receipt. Target test não ganha
tratamento de bin.

Schema/format1 e receita dos hashes permanecem; nenhum campo de modo foi inventado
no receipt. Classifier, decisões de admissão, flags do emissor, native exits1/2 e
waiver exato7 permanecem. Os controles16 removed+16 repaired não foram tocados.

## Regressão autorada, não executada

O caso existente `output regression: stale suites, zero runtime tests, deleted
build files and symlink sentinels` continua descoberto pela mesma bridge, sem
alterar a bridge ou aumentar timeout. Dentro de sua fixture owned deverá:

- Executar uma preparação build legítima com config nomaps, exigir sucesso do
  wrapper, receipt nativo1/emitter2,16+16 controles, `.js`/`.d.ts`, ausência de maps
  no inventário admitido e bin0755. É tooling fixture, não prova de pack/G5.
- Exigir freshness positiva antes dos negativos e depois das restaurações.
  Alterar só modo para0644/0775/04755, comprovar bytes idênticos e exigir rejeição
  por modo. Nunca executar o arquivo enquanto tem modo adverso.
- Remover/mover o bin e inserir symlink para arquivo da própria fixture: exigir
  rejeição de missing/output inventory e symlink, preservando bytes/modo do alvo.
  Shebang alterado e hardlink owned também precisam falhar.
- Mutar somente o bin do manifest **da fixture**, testar path externo, alias `..`,
  nome diferente e múltiplos bins pelo verificador real, restaurando bytes originais.
  Nenhum manifest do repositório foi escrito nesta autoria.
- Habilitar sourceMap/declarationMap **explicitamente somente na config build da
  sandbox** antes do ramo de arquivos obsoletos. Os quatro oracles originais
  obsolete.js / .js.map / .d.ts / .d.ts.map continuam exigindo criação e remoção.
  Não se trocou expected para aceitar maps no build real.
- Preservar stale suites, rename, zero suites, missing lane, symlinks de output,
  sentinel externo à saída, alvos arbitrários e verificações de ausência de lease/
  staging. Cleanup da fixture exata continua no finally, verificando ausência.

Não houve criação de fixture/processo/recurso nesta autoria. Os comportamentos
acima são **expectativas para execução por QA13**, não resultados reportados.

## Consistência com wrapper e pack

`expectedOutputs`/`verifyArtifacts` continuam dinâmicos e estritos. `walk` do
wrapper e `capturePackAuthority` leem os arquivos do receipt/saída atual, logo não
dependem do antigo116 e deverão acompanhar os58 nomaps do mesmo source. Autoridade
continua projetando bin0755, agora preparado legitimamente no filesystem antes do
receipt. A expectativa é npm pack refletir esse modo; **pack real ainda precisa
confirmar isso em QA13**. Inspector/TAR, decodePackAuthority, LaunchProof, conteúdo
instalado, exports e G5 não foram alterados. Nenhum chmod de tgz ou de artefato
distribuído após receipt foi introduzido.

### Diagnóstico opcional do PACK rejeitado — não alterado

`tests/support/installed-consumer.ts` permaneceu intacto. Não se antecipou escrita
de npm-pack-record usado posteriormente como autoridade de source-candidate, nem
se criou schema/protocolo novo para diferenciar record rejeitado/admitido. Limite
mantido: report conserva PACK ordinal/process/native exit e hash de saída
sanitizada, mas não stdout/stderr bruto ou record JSON persistido antes do inspector.
A evidência QA12 descreve a inspeção read-only do mesmo tgz rejeitado; este lote
não reexecutou pack para diagnóstico. Não se apresenta record rejeitado como
CandidateIdentity ou autoridade aprovada. Esse complemento opcional foi deixado
fora para manter o fix mínimo e não misturar diagnóstico com admissão.

## Proveniência — somente quatro paths escritos

| Path | SHA-256 antes F10 | SHA-256 depois F10 |
| --- | --- | --- |
| packages/tenancy/tsconfig.build.json | f68edc6993f8cfa65ea4730e32ca33199ccfbe76fe29a28f52e4e8b8d18fa566 | 6f479a0ac7f3beaeff427b3309557a230e4e6bfc5d2846f345d9ded52362a2d7 |
| packages/tenancy/scripts/compile-checked.mjs | bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588 | 1915d97f2c0cea9edf46627d15c09ecb4825c4395d361d58c4a8e7fe5f2c0420 |
| packages/tenancy/scripts/checked-tooling.test.mjs | 68e46a6c7ca912033d2c4b0fc257be97545bf19c697c4f04a7954640853c9cc7 | 13fa20d6709dc5b860e4a348de989affe117cd18444d6873217b59b4c1000f4a |
| docs/implementation/017-context-build-pack-fix.md | ausente; novo | informado externamente ao próprio texto |

Helper instalado permitido opcionalmente, mas **não escrito**: SHA antes/depois
`dbc20c4bd815d2e8123b1b078bb7708d5d7241eb424447590509e7cca88e68e5`.
Base TS, strict/EOPT/noUnchecked/noEmitOnError/skipLibCheck:false, pins RC.5/Node26,
manifest/lock, política de emissão/classifier/waiver7/schema receipt, source R/D,
inspector/decode/TAR/LaunchProof/run-consumer, stories/registro e históricos intactos.

## Parada e responsabilidade

Uma autoria foreground por finding QA12 e delta exato autorizado: leituras,
memória dirigida, edição e SHA-256. Zero agentes/gates/compile/testes/npm probes,
build/pack/install/PG/runtime; nenhum status loop ou replay de produto. Critério
de parada atingido: config, preparação/freshness de bin e regressões autoradas.

**AUTHORED_PENDING_QA.** QA13 fará gates uma vez por rodada e pack real/G5 somente
quando admitido. Não se fecha QA12 pelo autor, não se declara storyDone, artefato
aceito ou G5 limpo. Consumidor continua exigindo native0/zero diagnósticos sem
waiver antes de emissão/runtime. Lacuna I2 de setter instalado permanece aberta;
nenhum seam novo. Não houve escrita em stories/registro ou publicação.

Memória consultada: **sim** — I/F9 e busca dirigida QA12; a evidência local atual
fundamenta o lote, sem consumo de handoff ou patch de outra frente.
