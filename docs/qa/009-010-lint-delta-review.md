# QA-A delta — remediação de QA-A-LINT-01

**PASS_ENTREGA_CONDICIONADA_AO_WAIVER. QA-A-LINT-01: CLOSED_BY_HASH.**
Revisão e execução independentes dos dois deltas finais, sem autoria de source/
testes009/013. Sem findings novos neste recorte. Não é strict compile PASS,
executor/Nest implementado, G4/G5, consumidor instalado ou publicação.

## Proveniência e freeze

Parent imutável: `docs/qa/evidence/009-010-integrated-review.json`, SHA-256
`140c87612bc0c581401e03a77c95772f4a62781cfc2d0b39ba7e510506eb4dad`.
Seu CONCERNS/lint1 continua histórico. Os resultados415/build/PG anteriores não
foram atribuídos aos fixes novos.

Consumidos FINALs `013-inventory-cleanup-fix.md`/JSON e
`009-runner-cleanup-fix.md`/JSON; JSONs conferidos respectivamente:
`c1fdf4853c13a2ff7dc32fdc7f5232180a053dbbe05e9ff642f8d164d4f41f23` e
`b1cb59ff2ee8848c7495532ce030fa99c324025fb04b8a01f44c4b4ecec5128e`.

Checkout real `/Users/satanare/dev/rls-drizzle`, Git ausente/não inicializado.
**5802 inputs** antes/depois, byte-idênticos durante a rodada: src/tests/scripts
inteiros, SQL/fixtures, configs, manifests/lock, dependências físicas e evidências/
corpus efetivamente consumidos. Os três oracles externos do corpus agora entram
no inventário **antes** dos gates, não em suplemento tardio. Digest do freeze:
`e2e73b389c8ac78a5b984085e0ccd9331f21ba8a6d168ff64bf61d4f313ab2b8`.

Delta de código contra parent: **dois alterados + quatro novos**, somente:

| Arquivo em `packages/tenancy/` | SHA-256 FINAL |
| --- | --- |
| `src/cli/index.ts` | `d15d4f277702029309555c01c64ff43b459a7190985926e91a58bf916043a939` |
| `src/cli/inventory-cleanup.ts` | `8e28801c50c0d3b60faa03c4aed0b72f6e4e978b4ede3729aa269845cbc0cc3c` |
| `tests/inventory-cleanup.test.ts` | `10cb59c6a0325c542a03db28b85df6af82b72423e3060e9da49eb635adcd3267` |
| `scripts/runner-signals.test.mjs` | `33d01d160bb57e290c3f408aaa144d8ecc53835200c46df89ea4f70f8e851fdc` |
| `scripts/runner-cleanup.mjs` | `3fd37797b8192797719e05e4bdc78c7fc9f777fb6d419823ec19d9a9e097197a` |
| `scripts/runner-cleanup.test.mjs` | `2527115b0b21f474b456f0a4181950e6c2bee3c29eae86f4b685cac1b41f6b1d` |

Runner `3b9be576...`, compiler `bdd3556f...`, classifier, contratos/inferência,
configs/pins e lock permanecem iguais ao parent. Nenhum candidate011/012 aplicado,
lido como implementação ou incluído artificialmente; Nest ausente e Drizzle ainda
type-only. AC3 humano011 continua não aceito e fora deste aceite.

## Revisão dos deltas

### Inventário013

`inventory-cleanup.ts:16–31` captura leitura e close em outcomes discriminados,
sem usar undefined/null/truthiness como sentinela. Uma tentativa de close ocorre
após qualquer leitura adquirida e é aguardada antes do settlement:

| Leitura / close | Resultado |
| --- | --- |
| sucesso / sucesso | Texto exato após close |
| falha / sucesso | Mesmo motivo primário por identidade, inclusive falsy |
| sucesso / falha | InventoryCleanupError com primaryFailure.failed=false e cleanupReason exato |
| falha / falha | InventoryCleanupError com primaryFailure.failed=true e os dois motivos exatos |

Sem finally, retry, segundo close, coerção/serialização de motivos ou I/O injetável
na API pública. Aquisição real fica antes do helper; open falho não agenda close.
Comparação independente recupera byte-identidade do open/mapeamento de erro, corpo
stat/read/UTF-8 bounded e **runCli inteiro** com a baseline811ca9. O_NOFOLLOW/
NONBLOCK, limite2MiB+sentinela e guard de cancelamento não mudaram.

Classificação externa permanece: cleanup falho é execution-error/exit3 inclusive
com cancelamento; close bem-sucedido permite a classificação original do primário
(inventory-invalid/exit2 ou cancelled/exit5). Razões privadas não entram na saída.
Os **30 testes novos** cobrem identidades, callbacks sync/async, deferidos, rejeições
primitivas/falsy, cancelamento e close único; são callbacks privados, **não** fault
nativo de FileHandle.close nem execução de um opener público novo.

### Driver009 e helper MJS

`runner-cleanup.mjs` separa captura, tentativa de todas as ações e settlement.
Outcomes explícitos preservam undefined/null/false/0/-0/string vazia/NaN. Motivo
único é relançado intacto; múltiplos distintos por Object.is ficam ordenados
primário→cleanups em AggregateError, sem flatten/coerção ou mutação dos motivos.

No driver foram conferidos:
- Trabalho/subteste/parent capturados **antes** do cleanup; settlement fora de
  finally. Discovery, grupos, reap, residual, sockets/server, restore e foreign
  marker são ações capturadas; falha anterior não pula ações seguintes.
- Ownership da árvore/marker/arquivo regular é reconfirmado antes de restore e
  remoção da fixture foreign; grupos só são sinalizados após conferir seus membros.
  Ownership incerto não permite apagar recurso alheio.
- A checagem de ausência **antes** do rescue continua parte do resultado primário.
  Cleanup final bem-sucedido não converte primário rejeitado em sucesso.
- Falhas de cleanup persistem até o parent; interrompem os cenários seguintes,
  preservam árvore/diagnóstico quando ownership permite, sem “skip verde”. Estado
  privado before-removal contém só contagens/IDs, não causas/segredos ou admissão.
- Loop de ausência encerra no próprio deadline8s/25ms, sem polling sobrevivente
  ao Promise.race rejeitado. Preparação, fixture/worker, nove cenários e oracles
  foram comparados byte a byte às seções preservadas do driver38049 anterior.

**19 testes puros novos +9 cenários reais** passaram. Os testes puros não são
fault injection de cada ramo de filesystem/socket do driver: preservação de árvore
incerta e falhas reais de restore/ownership são também inspeção estática. Checks
path-based não prometem atomicidade contra filesystem hostil concorrente.

## Execuções independentes — uma rodada

Node absoluto `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, primeiro no
PATH; npm-cli da mesma instalação, versão11.20.0. Env allowlisted, HOME/TMP/cache
próprios, sem NODE_OPTIONS/preload/config pessoal/.env/DB externa. Cada comando
individual tem argv/cwd/env/PID/PGID/streams/hashes/exits completos no JSON.

| Comando real | Exit | Resultado |
| --- | ---: | --- |
| npm-cli `--version` | 0 |11.20.0 |
| `npm run lint` | **0** | Zero warnings/errors nos inputs atuais |
| `npm run typecheck` | **1** | Exatamente sete tuplas autorizadas; zero novos |
| `npm test` | **0 operacional** | **445/445**, zero fail/skip/cancelled/todo |
| `npm run build` | **0 operacional** | Build fresco sob waiver;60 artifacts |
| `node --test scripts/runner-cleanup.test.mjs scripts/runner-signals.test.mjs` | **0** |19 cleanup +9 cenários +1 parent = **29/29**, zero fail/skip/cancelled/todo |
| Smoke ESM por Node `--input-type=module --eval` | 0 | Imports/exports do dist fresco, sem DB |

MJS conjunto em cwd `packages/tenancy`, com
`RLS_009_RUNNER_SHA256=3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496`
e
`RLS_009_COMPILER_SHA256=bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588`.
Uma única invocação, não dois runs focais sobrepostos.

Nomes/multiplicidade dos415 anteriores permanecem no raw novo; acrescentaram-se
exatamente os30 de inventário. Nenhum focal30 separado. No conjuntoMJS, sete
RUNTIME_RESULT mostram grupos vazios, spawnError nulo e exits
**130,143,130,143,0,1,1**; dois resistentes exigiram escalada. Dois negativos de
admissão recusaram sem suíte, preservando foreign bytes e revogando receipt stale.
Não se inventam exits numéricos dos dois negativos que só registram nonzero.

O observador QA capturou **nove preparações** antes da remoção da árvore do driver:
archive Brotli lossless/hash, streams nativos/configs/grafos e tokens distintos.
Cada preparação: full1/target1/emitter2/wrapper0, sete exatos e negativos16+16
mandatórios. Nenhum archive foi executado; foram somente analisados como dados.

### G3 e emissão

Oracle independente dos ADR0005/0007 comparou cada tupla completa e multiplicidade,
incluindo mensagens multiline, tanto no gate raiz quanto nas preparações/emissores.
Native1 não foi transformado em sucesso de tipos. `strict:true`, EOPT:true,
skipLibCheck:false, todos os flags da base e noEmitOnError:true permanecem;
noEmitOnError:false somente no emissor condicionado ADR0006, novamente classificado.
Sem erro novo, shim, supressão, novo driver ou redução do grafo real.

Root test/build: **full checker1 / target checker1 / emitter2 / wrapper0**.
35 arquivos TS no checker integral,33 na emissão test e15 sources build;
listas/configs completos no JSON. `npm test` gera33 JS frescos e build gera
**15 JS +15 declarations +30 maps**. Entrypoints `.` e `/drizzle` existem, com
resolução ESM real para dist: root só TenancyError; drizzle sem valores runtime.
Nenhuma factory/run/bypass/pool/Nest/CLI/bin indevida no manifest. Smoke local,
**não** G5/consumidor instalado ou suporte Nest.

Bootstrap checked-tooling/oracles independentes anteriores foram reutilizados por
hash. Sem nova invocação standalone do bootstrap ou campanha extra32. O caso output
regression já integrado no npmtest continua sendo executado por esse gate real;
suas preparações e negativos internos não foram removidos para reduzir contagens.

## PG010/004 reutilizado, não reexecutado

SQL, harness773ad2ac, host58f87875, testes/runnersPG e dependências atuais coincidem
com o parent, que preserva as **19 resource pairs/13 Pools fechados/38 ausências**.
Lista de inputs qualificados em pgReuse no JSON; configs/manifests/lock também
inalterados. O delta de inventárioCLI e o driver de sinais não integram a closure
runtime dessas lanes. Não se atribui PG antigo ao novo helper de inventário.

**Zero Docker/PG, clients/Pools/containers/redes novos nesta chamada.** Nenhuma
consulta de ausência Docker repetida. MatrizCLI PG atual, G4/G5, Nest/HTTP e AC3
humano011 continuam com seus próprios owners/gates, sem waiver novo.

## Cleanup, execução auxiliar e entrega

**194 PIDs/132 PGIDs conhecidos ausentes**, observados por descendência/grupo e
reconferidos antes do handoff; não representam cada processo efêmero. Driver
`009-sig-0i59IQ` e TMP QA `QA009010delta-PR2MCg` removidos e ausentes. Leases/staging
compartilhados ausentes. Sem rescue do QA ou sucesso obtido escondendo resíduos.
Dist/.test-dist/recibos novos permanecem como artefatos locais admitidos sob waiver.

Auxiliares foram escritos **somente no TMP próprio**, seus bytes/hashes ficaram
no JSON antes da remoção. Nenhum auxiliar durávelQA anterior, source, teste,
config, pin, ADR, story lifecycle ou evidência-parent foi alterado.

| Execução auxiliar | Motivo/classificação | Exit |
| --- | --- | ---: |
| Node inline: hashes FINAL/parent e criação TMP | finding QA-A-LINT-01, delimitar freeze e copiar coletorQA próprio | 0 |
| Coletor TMP `init` | Congelar5802 inputs, qualificar reusoPG e delta2+4 | 0 |
| Node inline: shape dos records FINAL | Localizar fontes/deltas, não executar snapshots | 0 |
| Node inline: metadata/driver anterior | Comparação estática dirigida | 0 |
| Coletor TMP `finalize`, inicial | **Falha própria**: parser esperava prefixo TAP#; Node spec usaℹ para diagnosticsJSON | 1 |
| Node inline: raw MJS/archive/summary | Diagnosticar somente formato dos mesmos bytes | 0 |
| Coletor TMP `finalize`, corrigido | Auditar raw445/29, nove preparações, hashes e cleanup, sem rerun | 0 |
| Node inline: selagem final | Conferir parent imutável, inputs/outputs e gates/cleanup | 0 |

Os sete comandos da tabela principal rodaram **uma vez cada**, pelo coletorTMP.
Repetição dos gates em relação ao parent: **finding QA-A-LINT-01**, pois houve
código novo. A única falha própria foi de análise; não repetiu compiler/test/runtime.
Sem retrabalho de prompt, subagentes, MCP midtask, install/ci ou publicação.

Entregas novas:
- `docs/qa/009-010-lint-delta-review.md`;
- `docs/qa/evidence/009-010-lint-delta-review.json`;
- gates009/010 atualizados com parent e este delta, preservando o verdict histórico.

**Decisão final: QA-A009/010 aprovado no escopo local sob o waiver exato de sete.**
QA-A-LINT-01 fechado pelos hashes desta revisão. Coordenador decide transições;
stories009/010 permanecem Review nesta entrega. Não é candidato de release completo,
G3 integral, G4/G5, aceite humanoAC3 ou aprovação de candidatos011/012 não aplicados.

**Memória consultada: sim — contexto, FINALs e evidências anteriores reaproveitados;
sem consulta MCP midtask.**
