# QA estático independente — candidatos de testes011

**Resultado: STATIC_FINDING — um finding MEDIUM, owner TestAuthor011.** Revisão
interrompida no primeiro finding acionável, conforme despacho. Não é QA-B final,
PASS, Ready, Done, G3 integral, G4 ou G5. Story011 continua Draft/STAGED_ONLY.

## TEST-011-01 — barreira de sockets consumida antes do shutdown

- **Local:** candidato futuro `packages/tenancy/tests/sql-executor.integration.ts`,
  linhas **53–62 e 81–88**; caminho que o expõe: **300–307 e 319–332**.
  Os números referem-se ao `sourceUtf8`, não às linhas físicas do JSON.
- **Owner:** TestAuthor011. **Severidade:** MEDIUM. **AC afetado:** 6.
- **Esperado:** cada `ownedPool` aguarda o fechamento dos clients da geração final
  antes de devolver controle ao teardown da fixture; `acquire === release` e
  `pool.totalCount === 0` não substituem o evento público `remove`.
- **Atual:** `allRemoved` é uma única Promise criada no nascimento do Pool; o
  listener resolve-a em **qualquer** transição de `connected.size` para zero.
  A lane max1 descarta clients nos preflights sujos e no erro de work, depois
  adquire outros. Uma remoção anterior pode, portanto, consumir essa Promise antes
  de a conexão final existir.
- **Interleaving concreto permitido:** descarte do preflight → `remove` leva o Set
  a zero e resolve `allRemoved` → nova conexão executa os casos seguintes/root →
  shutdown remove o client do inventário interno do Pool → `pool.end()` resolve →
  o evento `remove` desse client ainda está pendente → `await allRemoved.promise`
  retorna imediatamente → assertion `connected.size === 0` falha. O `finally`
  também cancela o timer de fechamento, sem ter aguardado esse último socket.
- **Evidência estática adicional:** no `pg-pool@3.14.0` instalado,
  `node_modules/pg-pool/index.js:133–143` permite resolver o end callback quando
  o inventário interno fica vazio; `172–187` só emite `remove` no callback de
  `client.end`. Não há patch, uso runtime de internals ou execução de banco nesta
  revisão. Isso fundamenta a possibilidade de ordering, não uma reprodução SQL.
- **Impacto:** falso negativo de cleanup em produto correto e retorno antecipado
  ao teardown sem a confirmação de sockets que o próprio candidato promete.
  Não é um defeito atribuído ao harness010 nem autorização para alterá-lo.
- **Correção solicitada:** tornar a barreira sensível ao início do shutdown
  (por exemplo, armar `closing` somente após work e resolver por Set vazio nessa
  fase, também cobrindo o Set já vazio). Aguardar as remoções da geração final e
  conservar primário/cleanup separados. Usar apenas eventos/APIs públicas no teste;
  não mudar API do produto, produção011 ou helper010.
- **Contraprova futura:** no escopo de testes autorizado posteriormente, cobrir
  descarte → Set vazio → reconexão → `pool.end` resolvido antes do último `remove`;
  cleanup deve continuar pendente até esse `remove`. Runtime permanece PENDING.

## Integridade e alcance

Os quatro `sourceUtf8` foram conferidos em memória: SHA-256, tamanho, linhas,
`diffUnified` exato desde `/dev/null`, hash do diff, manifest e ausência dos targets.
Nenhum candidato foi materializado/aplicado ou alterado. Totais selados:
**48.115 bytes, 774 linhas; 14 grupos unitários, 19 IDs SQL, 21 directives**.
Essas contagens não significam aprovação semântica completa nem execução.

| Objeto | SHA-256 |
| --- | --- |
| JSON FINAL do autor | `d4d3adc95b171194d2a049aec17014861b742ecc38c2c22e1c50c917c4cfa4f2` |
| Manifest dos quatro testes | `32469e18d29066c29a69f8e92c942cb84353d13ee70a561d7f000018f34bf0b3` |
| Unitários | `5d6ced3dae58126fe215d9c043e863a267d0ffd5fce8eb3dac5e082ecbf095a9` |
| Integração SQL | `dc380a8b7283e76a6332a619bbdea9bdc94ccb5d4ccd2011e7a456ae7c08b486` |
| Tipos | `ad32804ea2b4758a807d1d9ad022926cfee6f5946f486fe16911d42bda4aa94b` |
| Schema | `1bd836135ac907998f45c380339136670aecf2d10b69a51a13bd5612aa40f52a` |

Lidos AGENTS/README/Constitution, story011, desenho FINAL, relatório005, registros
FINAL, quatro sources candidatos e fixtures físicas TEXT/UUID/override (override
está dentro de `rls-text.sql`). Corpus JSON conferido por hash; não se concluiu uma
auditoria integral de seus oracles antes da parada. Inspeção semântica desta rodada
é **parcial**; não emitir “audited no-new-finding” para os demais IDs.

Reaproveitado `noemit-2`: stdout/stderr conferidos por hash e sete tuplas completas
extraídas do raw comparadas ao multiconjunto registrado, consistente com
ADR0005/0007. **Native exit1, zero novos; não tsc PASS.** Snapshot focal sealed010,
não o grafo integrado atual. Não se repetiu review da produção011, pipeline009,
harness010 ou trabalho013.

AC3 nativo bloqueado, setter fault e sinais PENDING continuam explicitamente
pendentes; não são findings novos desta rodada nem exceções aprovadas.

## Execuções, limites e cleanup

1. Leitura estática e extração `python3 -` dos sources/records: exit0; nenhuma
   execução dos candidatos.
2. `python3 -` para integridade de bytes/diffs/manifest/targets e hashes dos raws:
   exit0. Segunda extração dos raws/inputs: exit0, **motivo novo: fechar evidência do
   finding**, sem repetir checker.
3. Inspeção somente de leitura do lifecycle no pg-pool instalado, ligada ao
   finding. Duas leituras HTTP read-only da fonte PostgreSQL18 descartaram a
   hipótese de SQLSTATE incorreto para missing/null; **não é finding**. A segunda
   busca corrigiu o padrão literal da primeira (**falha própria**, nenhum reprobe).
4. Node absoluto `26.13.0/bin/node --version`: exit0, `v26.13.0`; sem TSC.
5. Validação final dos dois artefatos próprios: parse/links/hashes/ausência de
   targets, registrada no retorno ao coordenador; não é gate de código.

Leituras de paths inexistentes: `RTK.md` herdado e tentativa de arquivo separado
`rls-override.sql` (na realidade incluído no TEXT); sem escrita/efeito. Sem install,
emissão, testes runtime, DB, Docker, gates globais, pack, subprocessos de teste,
TMP, listeners ou sockets próprios. Nenhum recurso próprio a limpar; processos
de leitura aguardados. TMP do autor confirmado ausente, sem procurar/remediar IDs
alheios. Escrita restrita a este relatório e ao
[JSON próprio](evidence/011-staged-sql-tests-static-review.json).

**Memória consultada: sim** — resumo delegado e query inicial; reaproveitados pins,
waivers e limites. Sem consumo de handoff, spawn, escrita de memória ou MCP midtask.

## ADENDO v2 FINAL — TEST-011-01 corrigido estaticamente; novo TEST-011-02

**Resultado da retomada: STATIC_FINDING (TEST-011-02, MEDIUM).**
Para **TEST-011-01**, conclusão delimitada:
**STATIC_FIX_ACCEPTED_BY_MANIFEST** no manifest
`ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`.
O finding v1 acima e suas evidências permanecem históricos, não apagados.
Não é aprovação runtime, G4/G5, QA-B, apply ou transição de story.

### Delta de TEST-011-01 efetivamente conferido

No `sourceUtf8` v2 da integração, linhas **55–123**:

- `notify` substitui a notificação antes de resolver a anterior. O loop não usa
  uma remoção histórica como condição terminal: consulta `connected`, contadores
  de todas as gerações, leases e contagens públicas atuais.
- Se end resolve antes do último remove, o Set/contadores impedem terminar; se
  remove chega antes de end, `endSettled` impede terminar. A inspeção de condição
  e captura de `changed.promise` não tem um `await` intermediário que perca evento.
- O terminal exige end resolvido sem erro e é novamente conferido após aguardar
  `ending`. Deadline de 6.000ms/rejeição/lease residual não limpam a guarda nem
  marcam `poolEnded`. O handler de rejeição de end continua anexado, sem catch
  global que transforme a falha em sucesso.
- Work primário usa flag separado de seu motivo; cleanup é preservado, inclusive
  `throw undefined`, e é agregado depois do primário quando ambos falham.
- Linhas **435–445** recusam remoção da fixture com Pool não confirmado. Conferidos
  apenas a interface `Docker.call`, os dois comandos de remoção e `LocalDocker.dispose`
  no source sealed010 de SHA `3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7`:
  `container rm`/`network rm` passam pela guarda e dispose remove apenas o TMP.
  Não se repetiu review do harness nem se leu a versão013 em escrita.

Isso resolve a race estática identificada em v1. As sete contraprovas de shutdown
do autor continuam **SPECIFIED_RUNTIME_PENDING**, não testes executados.

### TEST-011-02 — sucesso do savepoint não observado fora do callback nested

- **Owner:** TestAuthor011. **Severidade:** MEDIUM. **AC:** 5; ID `TX01-SAVEPOINT`.
- **Local:** `packages/tenancy/tests/sql-executor.integration.ts`, candidato v2,
  linhas **277–288**, especialmente **279 e 284–286**.
- **Esperado:** a linha106 escrita pelo nested bem-sucedido permanece visível na
  transação externa, inclusive depois do rollback do nested seguinte; linha107
  não permanece. Isso distingue sucesso de rollback e sustenta o claim de
  `nested commit` da matriz, sem exigir durabilidade antes do commit externo.
- **Atual:** o retorno do insert106 é conferido **dentro** do callback nested,
  antes de sua finalização. Depois, só se exige ausência da107 e tenant externo;
  o DELETE106 não tem assertion de linhas afetadas/RETURNING. O oracle admin final
  espera baseline depois desse DELETE, sem distinguir se106 chegou a sobreviver.
- **Falso positivo concreto:** se o nested de sucesso desfizer106 ao encerrar,
  ainda poderá devolver o mesmo retorno do insert ao callback. O teste vê107
  ausente, executa DELETE106 de zero linhas e aceita baseline. Até um rollback
  indevido do nested seguinte que perdesse106 não seria detectado por esse oracle.
  É análise de suficiência das assertions, **não bug atribuído ao Drizzle** nem
  contraprova runtime executada.
- **Correção mínima solicitada:** exigir a tupla106 na transação externa após o
  sucesso e sua preservação após o nested falho, além de107 ausente; por exemplo,
  SELECTs nativos exatos e/ou DELETE106 com RETURNING exato após essas verificações.
  Sem novos hooks, APIs, mudanças de produção, fixtures ou helper010.
- **Critério de parada:** novo finding acionável no trecho não concluído em v1;
  interrompida a revisão. Não afirmar revisão completa/no-new-finding dos demais
  casos. Retenção/root/GUC continuam limites, não suporte a handles já liberados.

### Proveniência, comandos e limites da retomada

- JSON v2 FINAL: `c4336af558d13d02a95639944e21ff01baf6acb7798d8690923195181b7d8551`.
- Integração v2: `cf8df2d82f9a4022541da3708bf8e40d1360e36eca49518f2adb6f0eb6317a99`,
  **31.598 bytes / 473 linhas**. UTF-8, diff `/dev/null` e delta v1→v2 conferidos
  em memória; nenhum source foi materializado.
- `history[0].recordUtf8` reconstrói exatamente o JSON v1 `d4d3adc9…c4fa4f2`;
  `reportUtf8` reconstrói o relatório v1 `cfc28675…fd5186`. Preservados os logs
  dos dois erros próprios v1, sem atribuí-los ao checker v2.
- Os três outros objetos candidatos são idênticos aos v1: reaproveitada a
  integridade/revisão anterior, sem nova auditoria dos seus sources/diffs. Quatro
  targets ainda ausentes; produção/handoff inalterados. 14/19/21 são contagens,
  não provas executadas.
- `python3 -` para leitura da integração/records, manifest/histórico/delta e raw
  v2: **exit0 em cada chamada**. Leituras focais dos records010 localizaram o
  snapshot em `010-rls-fixtures.json` após lookup sem match no record de hostfix;
  ambas exit0, somente leitura, sem repetir review010.
- Raw `noemit-v2-finding` reaproveitado: SHA stdout
  `864b981ff137d734b5fd952604cd694a350c168727830465ea99f95776fb6d45`;
  **native1, sete tuplas completas exatas, zero novas/TS2578; não tsc PASS**.
  Nenhum checker, gate, probe, teste, DB, install, emissão ou child de teste novo.
- Repetição classificada **finding**: retomada por código novo de TEST-011-01;
  extrações adicionais fecham evidência do novo TEST-011-02. Sem retrabalho de prompt.
- TMP v1/v2 do autor confirmados ausentes; recibo v2 conserva filhos aguardados/
  ausentes. Nenhum TMP, client, Pool, DB ID, listener ou child de teste próprio
  criado nesta retomada: **zero resíduos próprios**.

**AC3 não aceito: requisito intacto.** Setter fault/sinais e runtime/G4/G5 continuam
PENDING, sem finding novo por inércia. Memória consultada: **sim, reaproveitada**
da sessão e do resumo delegado; sem nova chamada MCP ou handoff nesta retomada.

## BATCH FINAL v2 — varredura restante concluída

**Resultado do complemento: STATIC_REMAINING_REVIEW_COMPLETE_WITH_FINDING.**
Concluída a análise das linhas **289–473** da integração v2 fechada, manifest
`ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`.
Um finding novo, abaixo; nenhum outro finding acionável nessa faixa. Não é
aprovação substancial do executor, runtime, G4/G5 ou QA-B final.

**Retrabalho de prompt:** o coordenador substituiu o critério anterior de parar
no primeiro MEDIUM por concluir/consolidar todo o restante. A interrupção em
TEST-011-02 seguia o despacho anterior; este complemento não é reprobe nem revisão
de correção nova. Não se reabriu TEST-011-01, que continua com aceite estático
restrito ao manifest v2. TEST-011-02 continua aberto/encaminhado; não se leu o novo
candidato Setter+TEST02 em escrita nem se presume sua correção.

### TEST-011-03 — descarte de client anunciado, mas não observado por caso

- **Owner:** TestAuthor011. **Severidade:** MEDIUM. **ACs:** 2, 3 e 5.
- **Local v2:** `packages/tenancy/tests/sql-executor.integration.ts`, linhas
  **332–341** (`TX05-PREFLIGHT-NONEMPTY-SAME-OTHER`) e **351–357**
  (`TX03-ERROR-THEN-B-NO-RESIDUAL`).
- **Esperado declarado:** sessão não vazia é recusada e sua conexão descartada,
  sem RESET; falha A também descarta sua conexão antes da próxima unidade B.
  A matriz usa literalmente `discards connection` e `failed A discarded`.
- **Atual:** o primeiro caso verifica código, work=0 e GUC limpo na query seguinte;
  o segundo verifica identidade do erro, dados B e GUC limpo. Nenhum captura o
  client/PID dessas unidades nem exige sua remoção. Os PIDs de320–329 pertencem
  somente ao caminho A→B→A de sucesso. As contagens genéricas de `ownedPool`
  podem balancear inteiramente no shutdown final, sem descarte nessas fronteiras.
- **Falsos positivos concretos:** no preflight, limpar a sessão e devolver o mesmo
  client ao Pool produziria o erro esperado, work=0 e a query externa com GUC
  vazio, apesar do RESET/saneamento proibido. No erro de work, rollback LOCAL já
  elimina o GUC; devolver o client normalmente em vez de descartá-lo ainda permite
  B correto e GUC externo vazio. Ambos os caminhos podem satisfazer essas assertions
  e os contadores finais sem cumprir o descarte anunciado.
- **Correção mínima solicitada:** observar por eventos/APIs públicos o client
  correspondente a cada unidade e exigir seu `remove` na fronteira de falha;
  alternativamente, combinar observação do PID anterior com remoção e nova conexão
  posterior, sem acessar internals. No preflight, o client explicitamente adquirido
  já está disponível para identificar a geração. No work falho, capturar PID/evento
  dentro do callback antes do throw. Não executar handles liberados, introduzir hook
  de produto ou alterar produção/harness. Não exigir mesmo PID depois do descarte.
- **Limite:** é lacuna de prova dos testes, não bug afirmado da implementação
  candidata já revisada. Sem mutação executada, DB ou reprobe. Os unitários de
  `LeaseControl` verificam o boolean genérico, mas não substituem esta observação
  da ligação real com PoolClient na lane SQL.

### Cobertura estática do restante / disposição consolidada

| Faixa v2 | Conferência e limite |
| --- | --- |
| 289–295 | Statement timeout exige SQLSTATE57014; SET ROLE/TRUNCATE/ALTER exigem42501 e oracle. Não são prova de HTTP abort nem novas promessas de cancelamento. |
| 296–312 | UUID uppercase exige rejeição antes de aquisição/work; chave errada override exige vazio, contrastado com o positivo não vazio já revisado. |
| 315–365 | Max1 A→B→A exige mesmo PID, tuplas exatas e GUC externo vazio. Aquisição ocupada é aguardada, exige erro nativo e libera o holder em finally. Descarte tem a lacuna TEST-011-03. Handles são apenas retidos, não executados após release. |
| 368–414 | Overlap usa dois PIDs/barreiras, observa rejeições imediatamente e drena os dois ramos em finally. A falha A é observada antes de liberar B; B exige suas linhas/GUC. Queries/deadlines da fixture continuam limites do teste, não garantia de lifetime ilimitado. Root usa capacidade max2 fora do lease; forgery de GUC é limite explícito, sem ampliar suporte. Oracle final confere baseline. |
| 417–473 | Ausência é conferida pelos IDs owned e resultado da fixture. Chamadas de oracles/counterproofs são aguardadas; falha de resultado/ausência leva a erro, não subset verde. Relatório é sanitizado e permanece complete:false/exit1 com bloqueios; cleanup separado, sem declaração de zero resíduos em fechamento não confirmado. Guarda v2 já aceita não foi reaberta. |

Unitários, tipos e schema: corpos já lidos/analisados nas rodadas anteriores,
sem novo delta; reutilizada a revisão existente, sem reler corpos, recomputar
hashes/diffs ou reconstruir artefatos. Preservadas inferência nativa/negativos,
sentinelas genéricas e correspondência física conhecida das18 sentinelas. Não
se confundem essas inspeções com contraprovas de negativos ou SQL executado.

Disposição acumulada deste manifest: **TEST-011-01 aceito somente estaticamente;
TEST-011-02 e TEST-011-03 abertos para o autor**. O lote não cria finding por
contagem para setter/sinais/AC3; esses limites conhecidos continuam pendentes,
e **AC3 não foi aceito nem alterado**. QA-B final permanece obrigatório.

### Execução e preservação deste complemento

- Uma extração `python3 -` somente de JSON/linhas289–473 e respectivas entradas
  da matriz: **exit0**. Reutilizados manifest, baselines, contratos, corpus e
  feedback de tipos já verificados; nenhum hash de candidato/raw foi refeito.
- Escrita exclusivamente por apêndice nos dois arquivos QA próprios. Validação
  final restrita a parse/formato dos artefatos QA; sem gates/TSC/JS de candidato,
  DB, instalação, novo probe, subagente ou MCP.
- Repetição: **retrabalho de prompt**, pela mudança expressa do critério de parada;
  não correção de falha própria, reabertura do fix1 ou inspeção do WIP do autor.
- TMP/children de teste/clients/Pools/DB/listeners criados: **0**; recursos próprios
  pendentes de cleanup: **0**. Nenhum recurso alheio inspecionado ou removido.
- **Memória consultada: sim, reaproveitada** da sessão/delegação; sem nova consulta.
