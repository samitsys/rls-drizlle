# 009 — Autoria independente da regressão de cancelamento

**Resultado vigente: SPECIFIC_REGRESSION_FAIL — 8/9 cenários passaram.** Executor
de testes, não QA final; nenhuma aprovação de produto ou transição de lifecycle.
O cancelamento passou nos quatro cenários de sinal, mas o cenário de input alterado
falhou por manter recibo stale. Não fechar o HIGH nem declarar QA-A/G3 PASS.

Autoria anterior: `AUTHORED / EXEC PENDING`, quando a story ainda estava
`InProgress`. Execução liberada depois do handoff humano do fix frozen fase D.
O histórico de autoria abaixo permanece distinto da execução registrada ao final.

## Escopo e fontes reaproveitadas

Lidos AGENTS, README, Constitution, story009 reaberta, desenho009, ADR0006/0007,
relatório e raw JSON da revisão bootstrap independente. O auxiliar
`docs/qa/QA009bootstrap-audit.mjs` foi usado **somente como texto** para o inventário
focal; não executado, importado nem reutilizado como PoC contra o runner antigo.
Não reinvestigados upstream/paridade, os 17 hashes, contraprovas16/16 ou declarations
já auditadas. `RTK.md` e os arquivos `devLoadAlwaysFiles`/fallback não existem nos
paths indicados pela configuração; sem criar substitutos.

**Memória consultada: sim, por resumo do coordenador e contexto herdado.** Nenhum
MCP midtask, handoff consumido, subagente ou investigação paralela adicional.
Git ausente conforme ambiente; identidade por SHA-256, sem inicialização de Git.

Ownership exclusivo desta entrega:

- `packages/tenancy/scripts/runner-signals.test.mjs`;
- este relatório;
- `docs/implementation/evidence/009-runner-signals-tests.json`.

Nenhuma leitura dos sources013/host-fix WIP; nenhuma alteração dos scripts do
ownerCompiler, `checked-tooling.test.mjs`, manifests, story ou outputs comuns.

## Driver black-box e segurança do experimento

O teste é Node/ESM standalone. Chama apenas processos das interfaces CLI
`node <copypackage>/scripts/compile-checked.mjs test` e
`node <copypackage>/scripts/run-tests.mjs`. Não importa APIs privadas de produção,
não intercepta `spawn`, não usa preload e não instala dependências.

1. Exige Node26.13.0/POSIX e o hash selado da evidência independente. Para impedir
   execução inadvertida do PoC pré-fix, exige **dois hashes de freeze fornecidos
   pelo coordenador** em `RLS_009_RUNNER_SHA256`/`RLS_009_COMPILER_SHA256`. O hash do
   runner não pode ser o antigo vulnerável. O do compiler pode permanecer igual
   ao histórico se sua remediação não exigir alteração. Ausência de freeze falha
   explicitamente: não há skip/stub verde.
2. Faz cópia física dos arquivos enumerados em
   `physicalSnapshot.files` da evidência, exceto o bootstrap `checked-tooling`.
   Scripts remediados são copiados **somente na futura execução**, após conferir
   o freeze. Demais fontes/configs/lock devem coincidir com os hashes auditados.
   Não varre/copía o `src` atual inteiro nem inclui código de outras frentes.
3. Copia as bibliotecas instaladas enumeradas na evidência, conferindo versões no
   lock/manifests e hashes dos bytes da cópia. Preserva nomes/layout/identidade de
   vendor; recusa symlinks, inclusive alias de workspace para source. Sem `npm ci`.
4. Acrescenta somente uma suíte TS própria ao snapshot, sem alterar includes ou
   flags dos configs reais. A preparação CLI emite recibo novo na árvore owned.
   Confere separadamente checker1/alvo1/emissor2, flags estritos, sete tuplas
   completas contra o oracle independente, admissão sob waiver e contraprovas16/16.
   Não gera/adultera recibos ou hashes manualmente para admitir execução.
5. A suíte e descendentes confirmam início por socket Unix owned/token, depois de
   registrar os handlers resistentes. O supervisor confronta PID/PPID/PGID com
   `/bin/ps`, valida a cadeia runner → runtime → suíte → worker → grandchild e
   sinaliza **só o PID do runner**. Não usa sleep como barreira de início.
6. O supervisor mantém grupos próprios para emergência. Descoberta pré-handshake
   usa exclusivamente o path físico/token do sandbox, inclusive se houver
   reparenting. Antes de matar grupo, reconfirma que não há membro alheio. Não
   mata por nome genérico, faixa de PIDs ou grupo do próprio executor.
7. A ausência de processos/grupos é exigida **antes** do cleanup de emergência;
   matar órfãos em `finally` não converte uma falha do runner em sucesso. `finally`
   reaproveita somente IDs marcados, aguarda fechamento, encerra socket, verifica
   zero resíduos e remove só o TMP com seu marcador. Polling limitado de teardown
   não é usado para ordenar sinal ou acompanhar progresso de outro agente.

**Isso é TESTEINFRA FOCAL, não gate integrado.** A preparação cobre integralmente
o grafo do snapshot focal009/core/contratos/fixture; não inclui a biblioteca
009+010+013 inteira. Não transforma o recorte em prova de produto, G3 PASS ou G4/G5.

## Casos e oracles da autoria — anteriores à execução

| Caso | Oracle |
| --- | --- |
| SIGINT com suíte iniciada | Exit tratado não zero; recibo revogado; lease próprio liberado; zero processos/grupos. |
| SIGTERM com suíte iniciada | Mesmo oracle; sinal enviado ao parent runner, não diretamente ao runtime. |
| SIGINT com worker/grandchild resistentes | Cadeia e grupo confirmados por handshake; teardown limitado e escalada efetiva. |
| SIGTERM com worker/grandchild resistentes | Ambos ignoram SIGTERM antes do handshake; nenhum sobrevivente pode ficar após runner terminar. |
| Natural zero | Release por socket; exit0 real, lease ausente e nenhum resíduo. |
| Natural nonzero | Falha deliberada de assert da fixture; exit não zero real, recibo revogado e lease ausente. |
| Hang com timeout de `node:test` | Sem release; timeout real da suíte cancela o teste, runner falha e invalida recibo/lease. |
| Lease de ownership incerto/foreign | Runner recusa; bytes do lease e de todos os outputs permanecem idênticos; fixture foreign só é removida pelo seu criador. |
| Input alterado após preparação | Mudança real em source owned, não em recibo; runner falha antes de iniciar a suíte e revoga recibo. |

Nos quatro casos de sinal, uma segunda preparação é tentada **depois do handshake
e antes do sinal**, com runtime ativo: deve falhar sem alterar lease, output ou
recibo ativos. Isso detecta `finally` executado antes de aguardar a Promise runtime.
Os exits de SIGINT/SIGTERM devem ser não zero e iguais entre os cenários
cooperativo/resistente do mesmo sinal; não se exige indevidamente exit0 nem se
mascara encerramento nativo por sinal como cleanup concluído. 130/143 são válidos.

### Lacunas deliberadas, sem testes verdes fictícios

- **Spawn error interno do runtime:** não há interface CLI documentada que permita
  trocar `process.execPath` com segurança. Não forçar EMFILE/limites globais,
  monkey-patch/preload ou API privada. Pendente de protocolo black-box seguro ou
  evidência específica do owner; não coberto pelo teste de input inválido.
- **Timeout interno do runner:** o timeout de `node:test` prova falha/hang de suíte,
  não prova o deadline interno do runner. Após freeze, coordenador/owner precisam
  informar se há deadline externo observável e viável. Sem inventar knob de core.
- **Lane exata alternativa:** os casos usam a seleção padrão do CLI com uma única
  suíte focal própria. Descoberta de lanes permanece no bootstrap do owner.
- **Gates integrais/DB/QA-A:** não executados aqui, não dispensados e sem waiver.

## Execuções e parada

Na chamada de autoria: somente autoria, leitura de fontes autorizadas e syntax check do
arquivo próprio. Nenhuma emissão, runtime, sinal real, instalação, gate raiz,
DB, lease/output comum ou temporário de execução foi criado.

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Node26 `--check packages/tenancy/scripts/runner-signals.test.mjs` — versão inicial | Validar sintaxe da autoria sem executar/importar runner WIP | exit0; não é teste runtime |
| Mesmo syntax check — versão final | Mudança de código: acrescentado oracle de exit determinístico entre os cenários do mesmo sinal | exit0; não é nova rodada QA |
| Node26 verifier read-only de hashes/JSON | Conferir identidade do arquivo próprio, oracle selado e status nove casos/não executados | exit0; sem importar ou executar os arquivos testados |

Hashes finais e conferência estática são registrados na evidência própria. Uma
eventual rechecagem de sintaxe após ajuste de autoria é **mudança de código**, não
nova rodada de QA ou repetição de gate. Nenhum verdict QA atribuído pelo autor.

**Parada da autoria (histórico):** EXEC aguardava liberação do coordenador e hashes
do fix congelado. A liberação posterior e seu resultado estão na seção EXEC abaixo.

## Comandos futuros — somente após liberação EXEC

Os valores abaixo são do protocolo deste **driver de teste**, não API de core.
Devem vir do freeze do coordenador; não calcular hashes lendo WIP para antecipar
a liberação. Em cwd `packages/tenancy`, com Node26 no PATH:

```sh
RLS_009_RUNNER_SHA256='<runner-frozen-sha256>' RLS_009_COMPILER_SHA256='<compiler-frozen-sha256>' node --test scripts/runner-signals.test.mjs
```

Rodada oficial QA-A futura, executada por QA distinto dos autores:

```sh
RLS_009_RUNNER_SHA256='<runner-frozen-sha256>' RLS_009_COMPILER_SHA256='<compiler-frozen-sha256>' node --test scripts/checked-tooling.test.mjs scripts/runner-signals.test.mjs
```

Se hashes/configs frozen divergem, parar e reconciliar o inventário com o
coordenador, sem atualizar allowlist/oracles silenciosamente. Registrar TAP,
exits reais, identidades/hashes de preparação, duração e cleanup na fase EXEC.
G3 continua waiver parcial sete, native FAIL; G4/G5 permanecem sem waiver.

## EXEC — fix frozen fase D, 04/11/2026

Handoff humano liberou executar os nove cenários, sem bootstrap completo, DB,
gates raiz, install/ci, remotes, subagentes ou MCP midtask. Relatório fase D e
scripts congelados foram lidos nesta fase, não durante sua escrita. Os canaries
do autor são evidência autoral, **não substituem esta execução**.

Hashes conferidos pelo programa antes/depois, novamente confrontados read-only:

| Arquivo | SHA-256 |
| --- | --- |
| `packages/tenancy/scripts/run-tests.mjs` | `6b5f75191a1a91a87ee923e5af0bfa31c5c44aaa263002f445459abf942e206f` |
| `packages/tenancy/scripts/compile-checked.mjs` | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` |
| `packages/tenancy/scripts/runner-signals.test.mjs` | `38049d8d080b92f4ebc0e793d1fdd3674040dae80c465a1ea3bb25c3b097576b` |

**O driver não foi alterado**, nenhum oracle relaxado. Os 21 arquivos originais
do snapshot focal, com os dois hashes D substituindo C, permaneceram iguais;
mais o driver somam 22 hashes reconferidos. Bibliotecas foram copiadas fisicamente
e confrontadas byte a byte na execução; configs/includes originais preservados.
Nada dos sources013/testes novos/host-fix foi incluído. O resultado não se estende
ao grafo integrado; somente componentes com bytes iguais podem ser reaproveitados.

Comando efetivamente executado em `packages/tenancy`, Node26.13.0 absoluto:

```sh
RLS_009_RUNNER_SHA256=6b5f75191a1a91a87ee923e5af0bfa31c5c44aaa263002f445459abf942e206f RLS_009_COMPILER_SHA256=bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588 /Users/satanare/.nvm/versions/node/v26.13.0/bin/node --test scripts/runner-signals.test.mjs
```

Uma invocação `EXEC009-1`, **23:15:46.729Z–23:16:51.151Z**, exit **1**, sem signal
ou spawn error do programa. Nove preparações novas: cada uma confirmou
**full1/target1/emitter2/wrapper0, sete tuplas completas, strict/EOPT verdadeiros,
skipLibCheck falso e negativos16+16**, sem restaurar/forjar recibos. Os stdout
integrais de compilação foram consumidos pelos asserts e não arquivados à parte;
o raw do programa registra os nove resultados. Isso não é tsc/G3 PASS.

Cada cenário muda a fonte da fixture owned (token único e/ou modo), e vários
caminhos revogam o recibo. As nove preparações são necessárias para novos inputs
e recibos genuínos; não são nove rodadas do gate integrado. O núcleo009/core,
contrato, libs, configs e scripts frozen são iguais entre os casos; a fixture e
o recibo não. QA-A não pode alegar igualdade de artefatos/recibos entre tentativas.

| Cenário | Observado |
| --- | --- |
| SIGINT ativo | PASS; runner130, grupo vazio, recibo revogado e lease ausente. |
| SIGTERM ativo | PASS; runner143, grupo vazio, recibo revogado e lease ausente. |
| SIGINT resistente | PASS; worker/grandchild confirmados, escalada verdadeira, runner130 e grupo vazio. |
| SIGTERM resistente | PASS; worker/grandchild confirmados, escalada verdadeira, runner143 e grupo vazio. |
| Natural zero | PASS; runner0 real, lease liberado, sem resíduos. |
| Natural nonzero | PASS; falha intencional real da suíte, runner1, recibo revogado e lease liberado. |
| Timeout da suíte | PASS; `test timed out after 1500ms`, runner1 e cleanup. Não é timeout interno124 do runner. |
| Foreign lease/output | PASS; recusa não zero, nenhuma suíte iniciada, bytes preservados. Fixture foreign removida somente pelo driver. |
| Input alterado | **FAIL**; recusa não zero e nenhuma suíte iniciada, mas recibo permanece. |

Nos quatro cenários de sinal, preparação concorrente foi recusada com runtime
confirmado ativo, preservando receipt/lease/output. Nenhum sleep ordenou o sinal.
O programa conta nove subtestes mais o teste parent: summary Node **10 tests,
8 pass, 2 fail**. Os dois fails são o nono subteste e seu parent, não dois casos
funcionais distintos. Zero skips/cancelled/todo no programa externo.

### REG009-STALE-RECEIPT-01 — falha reproduzida, owner Dev009

- **Local:** `packages/tenancy/scripts/run-tests.mjs:147–148,169–186` no hash D.
- **Preparação:** recibo válido recém-emitido pelo CLI no sandbox, sem adulteração;
  o driver acrescenta comentário real em `src/contracts.ts` da cópia owned.
- **Esperado:** consumo recusado não zero, sem executar suíte, **e recibo próprio
  invalidado**, conforme oracle previamente autorado e desenho009 §5.
- **Observado:** os dois primeiros controles passam; o assert
  `Changed inputs must revoke receipt` falha com `actual:true / expected:false`
  em `runner-signals.test.mjs:480`. O recibo stale ainda existe.
- **Causa estática coerente com o observado:** `verifyReceipt` lança por input
  alterado antes de atribuir `revoke = receiptRevoker(...)`; os catches chamam
  somente `revoke?.()`, ainda indefinido. Não foi demonstrada execução indevida
  nem quebra de isolamento DB: o consumo permaneceu fail-closed.
- **Estado:** finding aberto de revogação/admissão; autor do teste não concede
  severidade/verdict QA final nem corrige código fora de seu ownership.

No nono caso, a verificação de ausência do lease **anterior ao cleanup** vem após
o assert que falhou e não foi alcançada; não alegar essa prova individual. O
cleanup final do TMP e a ausência de processos foram confirmados separadamente.
Não repetir os nove casos no mesmo código para tentar obter verde.

### Cleanup e evidência

As nove cláusulas `finally` confirmaram zero PIDs/PGIDs owned e fecharam o socket.
Os sete cenários que iniciaram runtime passaram pela verificação de ausência
**antes** do cleanup de emergência. Houve sete handshakes runtime/suíte e dois
pares worker/grandchild resistentes. O resultado FAIL permaneceu FAIL depois do
cleanup; o supervisor não mascarou a falha do nono cenário.

TMP exclusivo `009-sig-186s6V` removido na execução. Reconferência read-only às
**23:18:15.177Z**: diretório ausente, **25 PIDs / 14 PGIDs registrados nos handshakes
ausentes**, nenhuma linha de processo com o path owned e nenhum resíduo nesse
TMP (incluindo outputs, lease e recibos). PIDs de compiladores/preparadores não
foram todos impressos; os supervisores os acompanharam e verificaram ausência
no programa. Não apresentar 25 como total de todos os subprocessos criados.

Raw stdout externo: **28317 bytes**, SHA-256
`45e4ca50ec27cebe0f729af7ae37bf5a52953d470c9eeb7f9c36c7d9d8cc8c22`;
stderr vazio. O JSON próprio preserva argv, cwd, hashes antes/depois e stdout/stderr
integrais, além do finding e resumo. Nada compartilhado foi limpo ou adquirido.

| Execução adicional | Motivo | Resultado / classificação |
| --- | --- | --- |
| `EXEC009-1` — nove cenários | Fix novo congelado do finding HIGH, liberação humana | exit1; **finding** de recibo stale; 8/9 casos passaram |
| Verifier read-only pós-execução | Conferir cleanup, raw, PIDs/PGIDs e 22 hashes sem reemitir | exit0; nenhuma repetição de gate |

Nenhuma falha própria de driver, correção de link validator, retrabalho de prompt
ou reexecução runtime nesta fase. Uma tentativa de patch documental foi recusada
por contexto digitado incorretamente, sem escrita parcial; corrigida em seguida
(**falha própria de edição**, não repetição de teste ou gate).
**Próximo passo:** Dev009 remediar a revogação
preservando ownership; coordenador congelar novo candidato e QA independente
revisar o finding e conduzir o fan-in autorizado. Não fechar o HIGH por conta
destes oito passes. Timeout interno300s/spawn error interno continuam não cobertos
por este driver black-box; não se usam APIs privadas para alegar cobertura.

Memória consultada: **sim**, resumo/handoff do coordenador e contexto herdado;
sem chamadas MCP midtask. G3 parcial sete, native FAIL; **G4/G5 sem waiver**.
