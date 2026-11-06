# QA10 — F7 launcher e próxima fronteira instalada017

**Veredito: BLOCKED, antes de pack/install/G5.**
**Q9-RUNNER-01: CLOSED_SCOPED_BOOTSTRAP.** Novo **QA10-RUNNER-01 / HIGH** aberto.
Data local:05/11/2026; comandos em06/11/2026 UTC,00:08–00:13.
Sem aprovação017/AC4 integral, G3 PASS, G4 full ou suporte/release.

## Input e execução

Somente o snapshot físico
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`
foi usado para validações. Manifesto `qa017-launcher-fixes-input-manifest.json`,
SHA-256 `01ab150a9bc979c33c646241d88833324a20d701e09b42baa2ff583d68506958`.

-812 inputs: mesmos811 paths Q9, três substituições e novo bootstrap `.mjs`;
  delta exato dos quatro overlays autorizados. Grafo D2/T3/F4 preservado.
-9807 dependências físicas/três symlinks internos intactos antes/depois.
  Sem outputs/receipts Q9 usados para admitir novos bytes.
- F7 fechado lido e arquivado: `017-context-launcher-path-fix.md`,
  SHA-256 `e11c21c98ef72b417f256328a288fb5b1cbdfc1d2e5fa4adaeb7c5545bf89c26`.
  Script `1812cce7356a8c4926d91d7cd454b0f9fc47d736b01658779a06465a2337e130`,
  tooling `311883d7c1a55d224291d5eb19d274754e601d022f5128f66abbdbc95ad266fa`,
  bootstrap `8973452ce9c21251154253ee7cc32c425d05f603ed9b13d1a02abf86a2eb88b0`.
- Reports Q9 fechados lidos/reconciliados; coletores Q9/Q8 reutilizados. Nenhuma
  leitura de origem014/outra frente ou consumo de handoff. Q7/Q8 mantêm escopo próprio.

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node` e bin primeiro
no PATH inicial. Node26.13.0, npm11.20.0, TS7.0.2, Drizzle1.0.0-rc.5 exata.
Grafo completo72 entradas/1189 arquivos; `strict`, EOPT, `noUncheckedIndexedAccess`,
`noEmitOnError`:true, `skipLibCheck`:false. Nenhum pin/config/classifier alterado.

| Comando — uma execução | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1, exatas7 aceitas, zero locais; não TSC PASS |
| `npm test` | **0** | **960/960**, fail/cancelled/skipped/todo todos0 |
| `npm run build` | **0** | Condicionado;116 arquivos; native checker1/emitter2 |
| `npm run test:consumer` | **1** | `R014_ENTRY_REJECTED` e `INSTALLED_OWNERSHIP_UNCERTAIN` |
| `node packages/tenancy/scripts/clean-output.mjs test` | 0 | Após arquivo/revogação próprios |
| `node packages/tenancy/scripts/clean-output.mjs build` | 0 | Após arquivo/revogação próprios |

Pretest/build tiveram full checker1/target1/emitter2/wrapper0,
`WAIVER_APPLIED`,16 removed +16 repaired com native1 e oracles esperados em cada
preparação. Não são os23+11 controles instalados, que não executaram.

Receipts frescos: test token `1ee02446-06b0-411c-abd1-fe4710fdc676`, SHA
`a69f08b016c0e466f8d48b63a1f336c815a5449442d948f767e705e3ca6a3cdf`;
build token `43c0cb33-0694-4582-a4b7-2eee743105f3`, SHA
`15904b24c831c18a15aa26af33d864c09cbd69f47664b0b5254bc72609ebdb8d`.
Pipeline e wrapper reais, sem escrita/carimbo manual de receipt.

## F7 e fechamento limitado de Q9

O count **960 é observado no runner pai**, não soma prevista a959.
A bridge `installed launcher bootstrap regression is included in the unit flow`
passou em4691,816833ms. O `.mjs` registra **um teste agregador stdlib**, não28
subtests: o TAP interno e os eventos positivos ficam capturados pela bridge em
sucesso, sem transcrição individual no log pai. Não se inventa um segundo total
TAP observado. A aprovação da bridge exige exit0, fechamento de streams/grupos e
presença do título do teste interno.

Pelos asserts incondicionais da fonte admitida, esse resultado inclui:

- Baselines direta, npm consumer e npm example **da fixture bootstrap-only**, mais
  nova baseline direta ao fim; `.bin` primeiro observado no lifecycle real npm,
  PATH reconstruído fechado e child resolvido no Node pinado, não no trap.
-13 chaves de ambiente adversas, uma credencial pelo npm real, quatro casos de
  configs, cache fora de TMP, oito PATHs inválidos e Node copiado. São28 probes
  negativos internos, não28 casos TAP independentes nem consumer instalado.
- Node copiado **conseguiu iniciar**: a sequência exige evento `entered`, mesma
  versão/realpath diferente e rejeição exata/exit42, sem signal. Crash/spawn error
  não satisfazem os asserts. Nenhum negativo foi neutralizado para passar.
- Guards de Node/env/config preservados; helper incondicional antes de argumentos,
  lease e children; consumer/example compartilham o bootstrap. Cleanup/IPC são
  exigidos pela bridge, mas seus PIDs internos e root temporário não são exportados
  ao log pai em sucesso; não há alegação de listagem externa desses IDs.

Além da fixture, o comando **público verdadeiro** do repositório avançou além do
guard F7: adquiriu lease, capturou PackAuthority, criou autoridade/run/control e
lançou o entrypoint. Isso fecha **somente Q9-RUNNER-01/PATH-bootstrap**. Marker ou
fixture com nome `test:consumer` não são prova de pack/G5/runtime017.

## Finding QA10-RUNNER-01 / HIGH — ambiente wrapper → entry incompatível

**Owner:** I/@dev, integração/runner instalado017.
**Paths mínimos:** `packages/tenancy/tests/installed-consumer.integration.ts:710–712`,
`packages/tenancy/scripts/run-tests.mjs:69` e bootstrap do `run-consumer.mjs`.
**Expected:** configs user/global vazios e privados, aceitos no wrapper, permitirem
entrada no protocolo e preparação instalada, mantendo os guards de segurança.
**Actual:** consumer exit1 em5,696s; entry rejeita antes de `parseEntry`, pack,
install ou G5. Não produz `consumer-result.json`/`consumer-wrapper-final.json`.

O caller foi reconstruído como Q9: HOME/cache/tmp próprios, configs user/global
vazios em TMP aprovado, sem PG*/DATABASE_URL/NODE_OPTIONS/NODE_PATH/token/senha
herdados. F7 valida esses configs e apenas substitui PATH. O supervisor chama
`spawn(...,{cwd,stdio:'inherit',detached:true})` **sem env próprio**. Portanto o
entry herda `npm_config_userconfig` e `npm_config_globalconfig`, mas seu guard
na linha711 proíbe a **presença** de ambas as chaves, mesmo vazias/seguras.

Falha/stderr/autoridade são observados; a localização do guard decorre da análise
determinística do código e env efetivamente fornecidos, não de stack ou dump
dinâmico do child. Sem novo probe/rerun para descobrir uma configuração verde.
O comportamento fail-closed retém lease/control ao faltar report; essa consequência
não foi mascarada como sucesso nem constitui prova de recurso PG adquirido.

**Fix mínimo solicitado, não aplicado:** alinhar o contrato de env entre wrapper,
supervisor e entry, preservando rejeição de credenciais/configs indevidos; cobrir
a cadeia pelo comando público real até a admissão de entrada/report. Não remover
guards indiscriminadamente, ajustar pins ou contornar LaunchProof/receipts/G5.

## G5 e lanes: NÃO EXECUTADOS

PackAuthority efetivamente capturada:
`129f692bce48d8c38614a06a15ab7434be774a305e96287afcd1d17c461a3099`.
**Não é digest tgz.** Run ID owned: `50ea512a0def099f75681d4ada78de78`.
Não houve pack, tgz, lock, instalação, closure instalada, compiler ordinal,
native G5 exit ou diagnóstico G5. `null` significa não observado, não zero.

Core-only/Nest baseline,23 legados+11 contextuais removal/repaired, emissão,
root smoke, DI/HTTP/SQL/CLI2 e exemplo permanecem **NOT_RUN**. Example não tem tgz
admitido/autoridade de artefato utilizável. Não se presume erro upstream pelas sete
tuplas G3, nem se oferece waiver G5. SQL/HTTP source015, Q7 PG e capturaQ3 não foram
repetidos. Lacuna I2 segundo/último setter instalado permanece aberta; sem AC4 total.

## Cleanup na mesma execução e limites de observação

Logs/checked records/outputs/receipts e autoridade real foram arquivados **antes**
da remoção. O wrapper reportou `INSTALLED_OWNERSHIP_UNCERTAIN` e reteve os objetos.
QA não apagou por prefixo: conferiu presencialmente dev/ino/hash, marker/runId,
leaseBinding, PackAuthority e receipt, packageRoot exato e criação dentro do intervalo
do comando. Lease owner PID3665 ausente; transient/retained vazios; `ps` sem paths
owned. Só então removeu individualmente os objetos bound:

- `014-run-ib78Nc`, dev16777233/ino110055150;
- `014-control-xLTxk8`, dev16777233/ino110055151;
- `<snapshot>/packages/tenancy/.checked-lease`, dev16777233/ino110055098,
  owner.json ino110055099; arquivos e diretórios vazios rechecados antes de unlink/rmdir.

A recuperação independente está documentada, **não é um wrapper-final inventado**.
Primários `R014_ENTRY_REJECTED` e `INSTALLED_OWNERSHIP_UNCERTAIN` permanecem no raw.
Receipts revogados; clean-output test/build0; sem `.checked*`, lease, `dist` ou
`.test-dist`. HOME/cache/config/tmp privado removido por identidade exata após arquivo.
Sandboxes negativos `tenancy-009-negatives-0rP2DP` e `tenancy-009-negatives-qbVOL9`
ausentes. Bootstrap concluiu seu cleanup obrigatório; nenhum root launcher novo
restante na observação antes/depois, sem remoção externa por prefixo.

Supervisor units PID/PGID174: childExit0/groupEmpty:true. Supervisor entry existiu,
mas seu PID/PGID **não foi exportado** pelo catch; o retorno de `superviseRuntime`
exige close/groupEmpty, complementado por `ps` posterior sem paths owned.
Nenhum dos cinco slots de fixture foi adquirido: a rejeição env antecede a chamada
do candidato. Nenhum Pool/listener/PG/container/network instalado a limpar; sem
Docker probe/prune ou adoção de outra frente.

**Falha própria de instrumentação — uma:** depois do cleanup, o coletor final
tratou diferença de diretórios temporários como ownership e falhou num assert por
um root sem binding. Raw inicial preservado. A análise foi corrigida para os IDs
owned acima; o root sem vínculo não foi inspecionado/adotado/removido. Nenhum gate,
consumer ou clean-output foi reexecutado. Não é finding de produto ou resíduo nosso.

812 inputs/9807 deps/três symlinks e18 reports históricos/controle intactos após.
**Retidos explicitamente:** snapshot e
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-qa10-caedy4y1`
com logs, cópias emitidas e autoridade/receipts históricos em evidência privada.
Nenhuma cópia autoriza runtime após revogação; não se afirma zero temporários.

## Execuções, motivo e parada

Rodada única por finding Q9-RUNNER-01/delta F7: (1) input/versões; (2) lint/types;
(3) suíte+bootstrap; (4) build condicionado; (5) consumer público; (6) análise dos
mesmos raws/ownership e arquivo/cleanup; (7) correção da análise do coletor
(**falha própria**, sem replay). Zero retry de gate, autofix, subagente ou retrabalho
de prompt. Parada no primeiro bloqueio instalado. Sem alteração de story/registro,
publicação, instalação no root, driver adicional, shim ou supressão.

**Memória consultada: sim** — busca dirigida Q9/F7 e coletores Q9/Q8 reaproveitados;
nenhum handoff consumido ou investigação de outra frente.
