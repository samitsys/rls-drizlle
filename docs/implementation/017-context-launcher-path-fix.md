# 017 — F7: PATH do bootstrap sob npm lifecycle

Data: 05/11/2026. Owner I/@dev. Estado: **AUTHORED_PENDING_QA**.
Motivo novo: **Q9-RUNNER-01 / HIGH**; remediação própria baseada na evidência Q9.
Não é repetição de I1/I2/F3/F6, aprovação do finding ou conclusão da story.

## Evidência consultada

| Fonte somente lida | SHA-256 |
| --- | --- |
| docs/qa/017-context-installed-admission-review.md | 061ed6c674222e718aee8e25090621248af23c846fa9daedfbac68e32e2a9eea |
| docs/qa/evidence/017-context-installed-admission-raw.json | e5d082a430b4df3b5d9a26e086e3d5035ca0183efffb622bca5c637c578e21e1 |
| docs/qa/evidence/017-context-installed-admission-review.json | 4db160846962801f9ce28f4f09572d2b7c4cdc386acd4cf23d60e40ff91d0a55 |

Q9 observou o comando público consumer terminar com exit1 e
`INSTALLED_WRAPPER_FAILED`, antes de lease/LaunchProof/pack/install/G5. O primeiro
componente do PATH lifecycle foi **derivado do source npm hasheado**, não capturado
dinamicamente. O caller tinha Node26 no início de PATH e configs privados vazios.
O npm11.20.0 antepõe `.bin` local e ancestrais; a comparação do primeiro componente
em `cleanEnvironment` confundia executable já selecionado com search path futuro.

Os resultados Q9 (959/959 units, lint0, checker nativo1/exatas7/zero locais e build
condicionado0) pertencem ao grafo anterior, **não a este delta**. G5 continua
**NÃO EXECUTADO**: não se infere diagnóstico instalado a partir do waiver G3.

## Correção e guards

| Fronteira | Decisão de autoria e consequência |
| --- | --- |
| Runtime selecionado | Preservadas literalmente as verificações `process.version === 'v26.13.0'` e igualdade entre realpaths de `process.execPath` e do Node fixo. PATH ou metadata npm não autenticam o processo já iniciado. |
| Ambiente sensível | Mesmos guards de PG*, DATABASE_URL, NODE_OPTIONS, NODE_PATH, RLS014_, tokens/passwords/credentials/authorization/_auth, case-insensitive. Não se filtra silenciosamente uma credencial para continuar. |
| Config npm | Preservados prefixo TMP para userconfig/globalconfig/cache, captura de arquivo regular com identidade e exigência de configs user/global vazios. Nenhum arquivo privado de usuário é adotado. |
| PATH recebido | Exigidos string Unicode bem-formada, presença exata do bin pinado e componentes absolutos, normalizados, não vazios, sem ASCII0–31 ou DEL. Nenhum wildcard de `.bin`, confiança em env npm ou allowlist por nome de projeto. |
| Children | Componentes recebidos são descartados, inclusive `.bin` e outros diretórios aparentemente válidos. PATH passa a ser exclusivamente Node pinado, `/usr/bin`, `/bin`, `/usr/sbin`, `/sbin`, nessa ordem. A primeira posição é verificada após a reconstrução. |
| Ordem de admissão | `prepareInstalledEnvironment()` continua incondicional e sem parâmetros, antes de argumentos, lease e qualquer processo filho do runner. Erro de runtime/env/PATH não autoriza atividade instalada. |
| Consumer/example | A correção é no `runInstalledLane` compartilhado. `run-example.mjs` permanece somente lido, importando a mesma função. Invocação direta do bootstrap continua admitindo o ambiente positivo e rejeitando os adversos. |

O antigo helper privado `cleanEnvironment` foi renomeado/exportado como
`prepareInstalledEnvironment` **somente no módulo de scripts**, para o probe
stdlib importar a lógica real. Não há export npm, opção, flag, callback ou env
para saltar o helper ou os gates de produção. Não é seam de setter/contexto SQL.

## Regressão autorada, não executada

`packages/tenancy/scripts/installed-launcher.test.mjs` usa apenas stdlib. Quando
executado futuramente, deverá:

1. Exigir o Node pinado e o npm11.20.0 real instalado nessa distribuição. Conferir
   os SHA-256 de package.json, set-path.js e make-spawn-args.js registrados em Q9.
   Não há fake npm, download, install, publish ou rede no teste.
2. Criar uma fixture privada sob TMP, com marker aleatório, dev/ino do root,
   HOME/cache próprios e user/global npm configs vazios. O package.json efêmero
   só declara `test:consumer`/`test:example` chamando o probe; não é alteração de
   manifest do repositório nem fixture consumidora instalada.
3. Exigir baselines positivas diretas e via os dois **npm lifecycles reais** antes
   dos negativos. O probe importa o helper de produção e registra o PATH visto na
   entrada do Node. Os asserts exigem `.bin` local primeiro no lifecycle e PATH
   reconstruído no bootstrap; essa futura captura não é apresentada como já feita.
4. Criar `.bin/node` trap somente após o Node do probe estar selecionado. Um child
   resolvido como `node` precisa usar o pin real, não o trap. A remoção do trap
   ocorre antes da próxima invocação; falha/timeout não satisfaz a baseline.
5. Distinguir entrada no Node, rejeição exata `INSTALLED_WRAPPER_REJECTED`/exit42 e
   sucesso privado `bootstrap-only` com marker por execução. Testar PG*/envs
   sensíveis, config fora de TMP/não vazia, cache fora de TMP e PATH ausente/vazio,
   sem bin pinado, relativo, vazio entre delimitadores, não normalizado ou com
   controle/DEL. Um negativo de credencial também passa pelo npm real.
6. Copiar o Node para path owned e executá-lo: mesma versão, realpath diferente,
   exigindo evidência de entrada antes da rejeição. **Não observado:** viabilidade
   dessa cópia no host (loader/signature/libs) é uma expectativa. Falha de launch,
   crash ou ausência do evento de entrada fazem o teste falhar, nunca passar.
7. Verificar estaticamente o compartilhamento consumer/example e a ordem helper
   → argumentos → lease no runner real. Não alegar execução instalada a partir
   desse wiring ou do marker positivo.

A bridge adicionada a `packages/tenancy/tests/tooling.test.ts` lança o `.mjs` no
fluxo unitário existente, sem import JS pelo TypeScript, supressões ou mudança em
config/discovery/classifier. Usa o auto harness stdlib de `node:test` no mesmo
processo do arquivo `.mjs`, não um segundo test-runner oculto. O teste anterior de
output regression permanece inalterado, exceto pelo import compartilhado de spawn.

### Deadlines, ownership e cleanup futuros

- Cada comando do bootstrap tem process group POSIX próprio, stdout/stderr bounded
  em256KiB, deadline8s, TERM/grace300ms/KILL, espera de close/streams até2s e
  verificação de ausência do grupo até2s. Spawn error, timeout e grupo remanescente
  são falhas, não negativos aceitos.
- Probe child é um Node sem descendants programados, com timeout3s/KILL e buffer
  de4KiB, no mesmo grupo owned do comando. O grupo externo cobre interrupção do
  probe e quaisquer descendants npm/shell.
- Bridge tem deadline240s, output bounded1MiB, IPC só com IDs exatos dos grupos
  owned e confirmação de ausência para descarte de IDs. Encaminha interrupções,
  aguarda4s no timeout, faz KILL de grupos restantes, verifica por até3s e exige
  close/streams. Não sinaliza processos descobertos por nome ou glob.
- O bootstrap remove somente seu root exato, depois de active groups zero,
  conferência dev/ino, realpath, marker e árvore sem symlinks/recursos especiais.
  Confirma ausência do root depois da remoção. Incerteza veta delete e reporta o
  path retido. Primary e falha de cleanup são preservados por presença/agregação.
  Hard kill externo pode reter a fixture; a bridge não a adota nem apaga sem prova.

Nada disso foi exercitado nesta autoria; não há processo, fixture ou cleanup de
teste real a reportar. Não se afirma ausência de temporários históricos/alheios.

## Proveniência dos quatro paths autorizados

| Path | SHA-256 antes de F7 | SHA-256 após autoria |
| --- | --- | --- |
| packages/tenancy/scripts/run-consumer.mjs | 2b287d01b70e8617a7a9f1ba4f533b16f030dcc4b5e119453052cc2ce31846a0 | 1812cce7356a8c4926d91d7cd454b0f9fc47d736b01658779a06465a2337e130 |
| packages/tenancy/scripts/installed-launcher.test.mjs | ausente; novo | 8973452ce9c21251154253ee7cc32c425d05f603ed9b13d1a02abf86a2eb88b0 |
| packages/tenancy/tests/tooling.test.ts | e0ab6d79380169be6ffa87608a945b186877d9a908ac3dadb64af70f54684ab5 | 311883d7c1a55d224291d5eb19d274754e601d022f5128f66abbdbc95ad266fa |
| docs/implementation/017-context-launcher-path-fix.md | ausente; novo | informado externamente ao próprio texto |

Os arquivos preexistentes estavam untracked no Git; os hashes capturados antes
do patch, não `git diff`, são a baseline F7. Não se removeu ou adotou trabalho
alheio. Somente esses quatro paths foram escritos neste despacho.

## Limites e entrega a QA10

LaunchProof, verifyReceipt, PackAuthority, TAR, supervisor instalado e regra
**G5 native0/zero diagnósticos antes de emissão/runtime**, sem waiver, não foram
alterados. Nenhum receipt stale foi editado/revalidado, nem artifact/lock/report
instalado sintético foi produzido. Flags, pins Node26.13.0/Drizzle RC.5, Nest,
classifiers e manifests/configs/locks permanecem fora do delta.

O marker do probe comprova **somente bootstrap**, não pack/G5/runtime instalado.
QA10 deve executar a regressão, obter receipts fresh pelo pipeline legítimo e
rodar o comando público verdadeiro do pacote, verificando a próxima fase e
registrando o primeiro eventual bloqueio real. Para example, aplicar o contrato
real de artifact; não há autorização para contorná-lo com a fixture de bootstrap.
Não se antecipa PASS nem diagnóstico de G5. Lacuna I2 do segundo/último setter
instalado permanece aberta; nenhum seam novo foi implementado.

## Execuções e parada

Uma remediação F7 + regressão autorada, motivo **finding/delta Q9-RUNNER-01**.
Atividades: reaproveitamento do contexto I/guards, memória dirigida Q9, leitura de
fontes/evidências, autoria e SHA-256. Git status/diff foram somente leitura (diff
vazio porque os paths de código preexistentes são untracked). Houve uma leitura
auxiliar de RTK.md inexistente: **falha própria de leitura**, sem replay de produto.
Não houve repetição de gate, teste ou investigação em outra frente, import de
patch, consumo de handoff alheio, subagente, compiler, lint/typecheck, teste,
npm probe, build/install/pack, PostgreSQL ou runtime.

Critério de parada atingido: bootstrap e regressão autorados dentro da allowlist;
**AUTHORED_PENDING_QA**, sem autoaprovação, alteração de stories ou registro.
QA independente pode reexecutar por este delta; o coordenador conserva autoria
exclusiva do registro e das transições de status.

Memória consultada: **sim** — busca dirigida Q9/017 e contexto I/guards previamente
reunidos; a evidência atual fundamenta o delta. Nenhum patch/handoff de outra
frente foi consumido e nenhuma memória durável foi escrita.
