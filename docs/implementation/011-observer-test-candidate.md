# TestAuthor011 — observer: units e child nativo candidatos

**STAGED_ONLY / autoria congelada; execução e revisão independente PENDING.**
Entrega A:11 novas contraprovas do helper,25 grupos com as14 anteriores intactas.
Entrega B: **child original autorado; supervisor/proxy parent NÃO AUTORADO**.
Isso é lacuna explícita, não caso nativo completo nem HIGH corrigido. Nenhuma
concessão de QA/Ready/Done/G4/G5 ou autorização de apply/runtime.

Somente este arquivo e
[`evidence/011-observer-test-candidate.json`](evidence/011-observer-test-candidate.json)
foram escritos no checkout. Fontes somente em TMP próprio, removido após selagem.

## Inputs congelados e overlay

- Base de testes V4 imutável:
  `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`.
- Produção NEW FINAL, cinco sources reais:
  `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
- Produção OLD continua o parent
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
- Desenho FINAL: `011-active-client-error-design.md`, SHA
  `85155a1dc38e275be90a79885fc22708900ff8a3029a6b598aff7d4af42c8aa5`.
- Lido somente QA FINAL V4; não se leu QA do observer em escrita. V4, seus records,
  produção OLD/NEW e root source/manifests/scripts não foram editados.

Manifest candidato de testes, **não aplicado**:
`6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`.

| Target futuro | Mudança | SHA-256 |
| --- | --- | --- |
| `packages/tenancy/tests/sql-executor.test.ts` | Acrescenta O01–O11; prefixo completo das14 units V4 idêntico | `cfa39c7ab3325a0a1ba20642211bdf9e384507b4b2d95473ff43d981fd35a5c9` |
| `packages/tenancy/tests/sql-executor.integration.ts` | Só blocker explícito do supervisor nativo ausente | `6baf9e21f5a27c998fa5c4ccb944983fa42752f89245c9e62142fcd7ed16ee4d` |
| `packages/tenancy/tests/executor-implementation.types.ts` | Idêntico ao V4 | `ad32804ea2b4758a807d1d9ad022926cfee6f5946f486fe16911d42bda4aa94b` |
| `packages/tenancy/tests/support/sql-test-schema.ts` | Idêntico ao V4 | `1bd836135ac907998f45c380339136670aecf2d10b69a51a13bd5612aa40f52a` |
| `packages/tenancy/tests/support/active-client-fault.ts` | Novo child dedicado,188 linhas; necessário para não reutilizar o handler mascarante | `955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949` |

Os cinco baselines reais são **ausentes / SHA null**. JSON contém UTF-8 integral,
diff contra V4 e `/dev/null`, hashes/tamanhos, inputs e raw do checker. Sem depender
de TMP já removido. Integration conserva os20 IDs SQL e exatamente todos os corpos
V4: shutdown TEST01, assertions106/107/RETURNING de TEST02, witnesses TEST03 e setter.

## A — contraprovas do helper, não SQL/driver

Usam `withTenantLease` REAL do source NEW e o membro opcional privado
`observedErrors`. Sentinelas continuam objetos próprios, **não NodePgTransaction
falso**. Getter puro devolve cópias de seen/reasons/cleanupReasons; eventos vêm das
ações do controle/setup/work/release, não de efeitos colaterais do getter.
Não se exige garantia para getter hostil/lançador fora do contrato desta tarefa.

| ID | Assertion futura / oracle |
| --- | --- |
| O01 | seen antes de transaction, inclusive undefined/null/false/0/-0/NaN: nenhuma transaction/setup/work; motivo intacto e descarte1. |
| O02 | Evento após acquire e antes de setup: setup/work0 e descarte1. |
| O03 | Setup aguardado por barreira; evento antes de sua conclusão impede work. |
| O04 | Primário de setup antes dos eventos; motivos distintos ordenados/deduplicados. |
| O05 | Evento durante work pausado não cancela work nem libera cedo; release só com finally do work concluído; sem commit simulado. |
| O06 | Resultado nominal do work unhealthy não atravessa a callback para o commit do controle. |
| O07 | Transaction nominalmente resolvida com evento tardio não vira sucesso/release normal. |
| O08 | Controle rejeita cedo com callback em voo; helper drena callback, preserva motivos e não libera antes de settlement. |
| O09 | Ordem work→transaction→observer→release→cleanup; Object.is deduplica undefined/null/NaN e distingue0/-0 globalmente. |
| O10 | Leitura final detecta evento/cleanup durante release; uma release normal já escolhida não é tentada novamente. |
| O11 | Getter saudável conserva TResult por identidade; AggregateError externo permanece opaco/intacto. |

Barreiras Promise e flags observados no release são os oracles de ordering; não há
sleep ou timer nos novos testes unitários. **Todos25 grupos estão não executados**.
Esses controles não provam listener pg, acquire callback antes de resolve, dispatcher
por factory, handoff/recheckout, listener alheio, descarte físico, crash ou RLS.

## B — child implementado; parent bloqueia a contraprova nativa

O source novo tem entrypoint fechado `--active-client-fault-child`, configuração
por IPC privado e import **estático** da factory real `../../src/drizzle/index.js`.
O mesmo source deve ser compilado em árvores OLD/NEW admitidas, cada uma contendo
suas cinco fontes de produção por hash. Não aceita caminho de implementação/DSN
por CLI; não há TS erasure, executor JS reimplementado ou driver customizado.

Child autorado, **não executado**:

- Pool pg próprio, endpoint runtime loopback/fixture_app vindo do parent owned;
  valida formato fechado de CONFIG e role/PG18.6/PID. A validação local de formato
  **não prova ownership**: endpoint/proxy/IDs são responsabilidade do parent.
- Pool.error normal para idle. Em connect instala **apenas client.end externo**;
  não instala client.error, errorMonitor, uncaughtException ou handler global de
  rejection. O listener mascarante de `ownedPool` V4 não é chamado nessa lane.
- Factory real autoriza A; SELECT nativo exige tupla A exata; probe SELECT constante
  termina antes do IPC PAUSED. Apenas então o callback fica entre queries, sem query
  própria em voo. O parent ainda precisa verificar Ready T no wire independentemente.
- CLIENT_END envia flags, não causa. RESUME por IPC deixa work retornar **nominalmente**:
  sem throw/query após CUT que fabricaria a falha do observer. Prazo de protocolo
  só faz a execução falhar/inconclusiva, nunca serve de fault ou prova de ordering.
- Registra callback settled, release prematuro, release/discard/end/remove e rejeição
  pública; saudável exige resultado, fault exige rejeição/descarte1. Drena callback
  própria e espera remoção antes do caller Pool.end, com contagem terminal atual.
- END sanitizado só depois do finally: flags/códigos/PID/contagens, não config,
  password, query/params/stack/message/cause. Não impede a saída fatal OLD: o parent
  precisa reaproveitar seus próprios IDs sem depender de um finally morto.

**Não há fonte de parent TCP proxy/parser/supervisor neste overlay.** Por isso,
integration acrescenta `ACTIVE-CLIENT-ERROR-OLD-NEW / NATIVE_SUPERVISOR_AUTHORING_PENDING`
e conserva complete:false/exit1. O child isolado **não deve ser executado como
substituto do cenário inteiro**. A aceitação estática V4 não demonstra o HIGH,
pois sua fixture comum instala client.error externo.

### Pedido concreto de autoria restante — sem executar agora

Autorizar/entregar um parent original de fixture-I/O, no suporte permitido ou como
instrumento JS original reproduzível, antes de despachar o executor nativo:

1. Pai instala signal/finally antes da aquisição, possui fixture/container/network
   por ownership e oracle fechado18. Valida endpoint() antes de abrir proxy loopback
   efêmero. Não passa credencial admin ao child nem expõe callback SQL administrativo.
2. Só fork de caminhos fixos **dentro das duas árvores admitidas owned**; validar
   receipts/emissão fresca e hashes OLD/NEW/child/deps antes de fork. Sem paths CLI
   arbitrários, NODE_OPTIONS/NODE_PATH/PG* herdados ou outro handler externo.
3. Framer bounded para startup/auth opacos e simple/extended protocol, sem modificar
   query/params; reconhecer BEGIN, probe e ReadyForQuery T/pending0. Limites fixos de
   frame/buffer/deadline. TLS/frame desconhecido, rotação, mais de um socket ou
   fronteira ambígua → inconclusivo, sem ampliar parser/interceptação em execução.
4. Aguardar PAUSED + provas do wire + socket/PID únicos, CUT somente esse socket;
   NEW recebe RESUME depois de CLIENT_END. Saudáveis recebem RESUME sem CUT.
   Nenhum sleep, client.emit/error, query em listener ou manual throw para gerar fault.
5. Quatro controles obrigatórios: OLD healthy, NEW healthy, OLD fault, NEW fault.
   **OLD fatal não é fato já provado nem requisito assumido para qualquer erro**:
   só classificar reprodução se controles/fronteiras forem válidos e saída fatal
   nonzero ocorrer sem END. OLD sobrevivente/erro de precondição → inconclusivo.
   NEW deve drenar work e rejeitar, não reportar commit/sucesso falso, descartar1 e
   emitir END limpo. Validar todas as flags/contagens, não apenas `END.ok` ou exit.
6. Drenar streams com limites **sem persistir stderr fatal bruto**, startup/auth ou
   dados SQL. Parent possui children/PIDs/PGIDs e sockets: timeout/fatal exige wait/
   TERM/KILL só dos seus IDs e fechamento confirmado antes de oracle/teardown.
7. Após exit/sockets encerrados, P0 ausente e oracle18/policies exatos; encerrar Pool
   parent, proxy/listeners/frames, fixture owned e TMP; conferir ausência por IDs.
   Cleanup incompleto é erro/resíduo, não green. O fim do child não autoriza remover
   recurso alheio, nem promete cleanup universal de emitter/callback hostil.

Release-dispatcher/handoff/recheckout síncrono e listeners alheios também continuam
sem prova nativa. O protocolo em JSON explicita essas condições; **não é código de
supervisor concluído**, benchmark ou native TEST PASS. Este é o limite proporcional
de autoria desta chamada, não uma solicitação de execução sem gates.

## Feedback, execuções e handoff

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Read-only FINAL + materialização V4/NEW | Novo contrato privado/finding HIGH | exit0; inputs congelados, nenhum QA WIP lido |
| Autoria A e child B | Mesmo escopo; não implementar proxy universal nesta rodada |25 units/child autorados, parent explicitamente pendente; sem runtime |
| Snapshot físico completo | Feedback útil da nova superfície | quatro targets + child, cinco sources NEW reais, core/tipos e sealed010 original; deps exatas, sem alias/exclude novo |
| Node/showConfig | Engine e flags originais | exits0; Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1 |
| Um noEmit | Mesmo source final, sem execução | **native1; sete tuplas completas exatas, zero novas/locais/TS2578,636 arquivos; zero JS emitido** |
| Auditoria/selagem/cleanup | Bytes/diffs/imutabilidade e PIDs/PGIDs | stdout/stderr/argv/grafo/config no JSON; grupos próprios vazios e TMP removido |

**Falha própria de instrumentação na primeira selagem (exit1):** o coletor tentou
exigir os baselines históricos do produtor como estado atual do checkout. Parou
antes de escrever o JSON/apagar TMP. A conferência read-only encontrou os cinco
arquivos de produção já presentes e **exatamente iguais ao NEW b1d00b5**. Isso é
drift externo em relação ao histórico, não alteração feita por este autor, teste
executado ou autorização inferida. Não houve revert/overwrite. O record conserva
ambos os hashes e separa observação atual de baseline histórico. Os cinco targets
de testes continuam ausentes; V4 e os records de produção não mudaram.
Corrigiu-se somente o coletor/metadado, **sem repetir checker ou gates**.
Uma tentativa de patch documental também foi rejeitada por contexto incompleto da
tabela (falha própria); nenhum arquivo mudou nessa tentativa. Contexto corrigido.

Sem erro próprio novo de tipos ou repetição do checker. O snapshot contém todos os seus TS,
strict/EOPT/noEmit/noEmitOnError e skipLibCheck:false; **não é grafo integrado atual**.
G3 parcial7 não é tsc PASS, suporte, emissão admitida ou G3 integral. G4/G5 sem waiver.
Nenhum install/ci, gate raiz/lint, JS de candidato, emissão/transpile, teste, DB,
DO, proxy, socket, client/Pool ou child nativo foi executado/criado nesta chamada.

Handoff: revisar units/child independentemente, fechar autoria do parent e só depois
reconciliar QA observer/Ready/dispatch de execução. Apply requer baselines/hashes,
owner e autorização expressa; drift exige parar/rebase, sem sobrepor arquivos.
AC3 hidden rollback continua BLOCKED e humano **não aceitou** ajuste; setter42602 e
sinais PENDING. HIGH permanece **RUNTIME UNPROVEN**. O coordenador, não este autor,
reconcilia o registro de execução; nenhum registro de coordenação foi alterado.

**Memória consultada: sim, reaproveitada** da sessão/delegação/FINAL. Sem novo MCP,
handoff consumido ou subagente.
