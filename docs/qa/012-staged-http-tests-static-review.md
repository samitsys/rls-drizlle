# QA independente estático — Test012 v2 FINAL

**STATIC_FINDINGS: quatro findings consolidados (um HIGH, três MEDIUM), owner
TestAuthor012.** Lidos os quatro corpos integrais; não se interrompeu a análise no
primeiro MEDIUM. Nenhum candidato foi executado, materializado ou aplicado.
Não é QA-C, G3 integral, G4/G5, Ready, suporte ou Done; AC3 permanece não aceito.

## Objeto e integridade

Manifest v2:
`bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`.
Record FINAL:
`7201cad8af04a113df4632fdd6d5de807da4aa9c56446dc4392a691dc7dfe699`.
Relatório do autor lido:
`332991540197cbbfc1192b3e3c487292ae2b1ae72be59598e4e44a676eaba84d`.

Conferidos UTF-8/tamanhos/hashes, manifest JSON compacto, diffs exatos desde
`/dev/null` com destino `b/<target>` e ausência dos quatro targets, inclusive
symlinks. **61.004 bytes / 1.019 linhas** em memória, sem cópias no checkout/TMP.

| Target futuro em `packages/tenancy/tests/` | Linhas | SHA-256 |
| --- | ---: | --- |
| `nest-module.test.ts` | 250 | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` |
| `nest-http.integration.ts` | 259 | `e96a5063faef6483632cf58a3df0f7a206d5e7d832f268c7f8431d2afd2c6d2a` |
| `nest-contract.types.ts` | 118 | `802daf18893d2f80cbb0647a722439e3cec8809cd92480076d37bf1169c93fd1` |
| `support/nest-http-app.ts` | 392 | `7ef2b4998e1167cecc5028470177346286f437523871e61dbde0e0ba7aad79eb` |

`history.phase1.evidenceUtf8` reconstrói exatamente o record v1 de hash
`a3ffecb74b053a994df14a2dda31cbab9162c5ac5acb6e44fa6b3d70eb1f87c9`.
Relatório v1 integral preservado; seu hash calculado é
`6f87227be3d863bdbc08883978804ab978b21e61c68a7f5945d0d90fff7d6ff8`.
As 21 directives continuam na mesma ordem. Histórico das três falhas próprias do
primeiro checker e correções v2 não foi reescrito.

## Findings — um único lote

Todos os números abaixo são linhas de `sourceUtf8`, não linhas físicas do JSON.

### TEST-012-01 — MEDIUM: SQLSTATE nativo lido no nível errado

- **Local:** `support/nest-http-app.ts:248–255`; consumidores em
  `nest-http.integration.ts:190–213`. **ACs:** 5/6.
- **Esperado:** o `statement_timeout` real encerra a unidade com57014, sem confundir
  timeout de rede, callback ou outro erro com esse resultado.
- **Atual:** linha253 procura `code` diretamente no erro de `tx.execute`.
  A RC.5 envolve a rejeição do executor em `DrizzleQueryError`, cujo código nativo
  está em `cause`, não no wrapper. Um57014 correto vira `UNEXPECTED_ERROR` e faz
  os dois casos abort/close falharem.
- **Base estática:** `node_modules/drizzle-orm/pg-core/async/session.js:41–49` e
  `errors.js:14–30`, pin RC.5. Inspeção de contrato de erro, não execução de internals
  nem re-review do executor011.
- **Ação:** reconhecer a classe pública e inspecionar sua `cause` pública validada;
  continuar exigindo57014 exato. Não aceitar qualquer rejeição nem alterar produto.

### TEST-012-02 — MEDIUM: os faults HTTP não têm oracle causal específico

- **Local:** `nest-http.integration.ts:118–123` e
  `support/nest-http-app.ts:233–247`. **ACs:** 4/5.
- **Esperado:** provar o caminho HTTP para a tentativa cross, rollback intencional,
  SQL abortado e reject; não apenas a redação de uma resposta500.
- **Atual:** todos os quatro casos só exigem500 constante e leituras A/B restauradas.
  Não conferem se o fault anunciado foi alcançado ou qual foi a rejeição SQL.
  Um erro anterior ao write, ou outra falha de SQL, também deixa o baseline intacto
  e produz a mesma resposta. Por exemplo, falha de sintaxe no lugar da divisão por
  zero ainda satisfaz `sql-error-redacted-rollback`; throw anterior ao insert
  satisfaz o caso de rollback sem demonstrar desfazer esse write.
- **Ação:** registrar somente no estado da fixture a fronteira alcançada e a
  classificação segura do fault: p.ex. causa nativa42501 na tentativa cross,
  22012 na divisão por zero, e marcador/identidade do primário intencional após
  confirmação do write para rollback. Exigir esses fatos junto ao500 e oracle.
  Isso não pede reimplementar G4, serializar erros ou criar hook público de produto.

### TEST-012-03 — MEDIUM: rejeição de transporte genérica aceita como evidência

- **Local:** `nest-http.integration.ts:192–199,211–212`; helper
  `support/nest-http-app.ts:362–374`. **ACs:** 5/6.
- **Esperado:** abort do cliente observado como tal; depois do close aguardado,
  listener efetivamente fechado, não apenas request malsucedida.
- **Atual:** qualquer rejeição vira `ABORTED` na linha193. Uma conexão resetada
  antes do abort, embora o servidor tenha iniciado SQL, satisfaz esse valor. Na
  linha212 qualquer rejeição também prova suposta ausência de listener; um listener
  ainda aberto que não responda produz `FIXTURE_HTTP_DEADLINE` e é aceito.
- **Ação:** exigir o erro público de abort esperado e a fronteira/estado do signal;
  para fechamento, observar o evento/estado público do servidor ou recusa de conexão
  apropriada ao endpoint owned. Deadline, reset e erro genérico não são prova de
  listener ausente. Manter captura imediata de rejeições sem descartá-las como oracle.

### TEST-012-04 — HIGH: janela de aquisição parcial sem registro recuperável no IPC

- **Local:** `nest-http.integration.ts:225–233,242–248,253–258`. **AC:** 6.
- **Esperado:** o futuro supervisor deve poder identificar/verificar os recursos
  desta execução também em falha parcial/crash, antes de qualquer remediação por
  ownership. Mensagem de child é alegação, nunca autorização para remover um ID.
- **Atual:** `resources` só é enviada depois de `await super.acquire()` terminar.
  No helper congelado consumido pelo autor, `acquire` já cria/registra a rede e,
  depois, o container, antes de verificar/startar tudo. Se falhar após criar rede
  ou container, não há mensagem `resources`. Se o cleanup também falhar, `result`
  contém o erro/IDs localmente, mas a assertion interrompe e o catch final transmite
  somente `PRIMARY_OR_CLEANUP_FAILURE`, sem os parciais. Um crash entre criação e
  envio tem a mesma janela cega. Um parent limitado aos IDs registrados não dispõe
  desses IDs para auditar/remediar depois de child close.
- **Base focal:** snapshot read-only do próprio feedback012,
  `postgres-harness.ts:236–251`, hash
  `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a`.
  Não foi auditado/reparado o harness em escrita.
- **Ação:** fechar essa janela no handoff child/supervisor FINAL usando as fronteiras
  públicas existentes; tornar intents/recursos parciais da execução verificáveis
  pelo parent, inclusive no caminho de falha. O parent deve validar ownership/daemon
  independentemente, aguardar child close e jamais converter IDs recebidos ou busca
  global por label em autorização de destruição. Não implementar aqui um protocolo
  alternativo. Manter runtime NO-GO até o par FINAL resolver o caso.
- **Distinção:** não é finding pela mera ausência do parent já declarada PENDING.
  É um gap concreto do protocolo emitido por este child, a resolver junto desse
  parent; as assertions de ACK não cobrem o intervalo anterior ao envio.

## O que foi revisado sem nova alegação de execução

- **29 casos DI/cleanup:** identidades de providers/dedup, 12 duplicatas em branches
  invertidos, dois containers, factory retida/awaited-once, eager gate síncrono e
  códigos exatos. Sem introspecção do registry/markers, fake ORM ou token nominal
  inventado. `usingCleanup` usa estado discriminado e preserva `throw undefined`.
- **21 negativos/positivos:** tuples/callbacks anotados/NoInfer, root sem Nest,
  metadata readonly, schema/relations/valores e resultado inferido. Sem TS2578 no
  raw final; remoção/reparação individual e PACK continuam pendentes.
- **26 cenários HTTP:** credenciais opacas do mapa do servidor, principal por
  identidade e membership; spoofing/header/Host/path antes de acquire; A/B exatos
  não vazios; dois apps e peer dentro de A com Pools distintos; reuso max1, overlap
  max2 e descendente fechado. Os faults têm os gaps acima.
- **Dataset/oracle:** parents/children correspondem às colunas físicas conhecidas;
  expected A/B é fixo por run, não derivado da resposta. Oracle fechado global18
  é aguardado após os cenários. Não se atribui paridade à matriz SQL011 inteira.
- **Lifetime:** scopes de trabalho e branches HTTP têm observação imediata de
  rejeição e unblocks/finally; state tracking/drain é explícito. `bounded` não
  cancela a operação subjacente. Bootstrap parcial sem referência e closes DI
  ainda exigem a supervisão de processo delimitado já declarada;29 testes não são
  autorizados por esta análise nem podem ser silenciosamente omitidos numa futura
  lane DI-only. Não foi lido o adendo PO em escrita após a leitura inicial da story.
- **Pool/active-client:** teste HTTP observa `Pool.error`, mas não instrumenta um
  watcher de `PoolClient.error` emprestado. Não se reabre o HIGH011 nem se chama
  isso prova de correção da biblioteca. Se a fixture adicionar watcher público de
  consumidor, deverá declarar esse limite; ele não corrige o produto011.
- **Streams/IPC:** resultado sanitizado não substitui captura/scan de stdout/stderr,
  reaping e validação independente de ownership pelo parent FINAL. Nenhuma mensagem
  foi usada como autorização de ferramenta nesta revisão. Sinais, setter, AC3,
  runtime e QA-C continuam pendentes, sem novos findings por contagem.

## Feedback reutilizado, comandos e cleanup

Raw `noEmit-2` de012 conferido por SHA e parse de todas as mensagens completas:
**native1, exatamente sete tuplas ADR0005/0007, zero novas/TS2578,1.108 arquivos**.
SHA stdout `e741c9570c787126f16940669ec0ad802de5bea1d7542024b5ecf24aa6417bf8`;
stderr vazio. Não tsc PASS; nenhum checker/DI/JS/HTTP/SQL executado pelo QA.

Leituras de AGENTS/story012/desenho FINAL/records e corpus005 DI/HTTP reutilizadas.
Produções012/011 não foram re-revisadas; WIP011/setter, Nest de outro autor e
outputs/rootQA-A não foram lidos/alterados. Arquivos de suporte foram consultados
somente como contratos focais, em especial snapshot fechado para IPC.

Comandos `python3 -` de extração/metadata: exit0. Primeiro auditor de diff: **exit1,
falha própria**, pois assumiu destino sem prefixo `b/`; inspeção do envelope e
auditor corrigido: exit0, bytes/diffs íntegros. Auditoria raw/tuplas/corpus: exit0.
Nenhum finding foi criado a partir desse erro do auditor. Validação final dos
dois artefatos próprios é apenas parse/formato/hashes, não gate de código.

TMPs v1/fase2 do autor confirmados ausentes; recibo de9 PIDs/9 PGIDs aguardados e
ausentes reutilizado, sem perseguir processos alheios. TMP, test children, apps,
Pools, listeners, DB IDs criados pelo QA: **zero**; resíduos próprios: **zero**.
Escrita apenas neste relatório e no [JSON QA](evidence/012-staged-http-tests-static-review.json).

**Memória consultada: sim — resumo coordenador, sessão e FINALs reaproveitados.**
Sem MCP midtask, subagente, nova instalação, probe ou concessão de runtime DI-only.
