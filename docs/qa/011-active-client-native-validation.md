# QA011 — primeira revisão do parent nativo / execução bloqueada

**PHASE1_STATIC_FINDINGS_BLOCK_RUNTIME.** Dois findings consolidados ao autor do
parent (sessão `ses_e57e86…`, conforme despacho): um HIGH e um MEDIUM. Todas as
551 linhas do MJS, o child188/protocolo e a fronteira de admissão foram lidos.
**Fase2 não iniciada:** zero checker, emissão, snapshot materializado, child nativo,
proxy, PostgreSQL ou Docker. Não se executaram controles para diagnosticar o parent.

## Objeto e proveniência

- Record FINAL parent:
  `1669b1812b9e179252674200be5f75d7e745794a84902d51e70c78e98934c4b5`.
- MJS original privado: **43.897 bytes / 551 linhas**,
  `382e107667178412ef062f362b81e73c27239f08107369634d44d53f3e7a14e9`.
- Diff completo contra o probe validado, reconstituído exatamente:
  `39ce4466f9319d9fbcd495333bd9e440ab8d91069920b02007ccce9d48cad695`.
- Archive do spike: `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`;
  source original `15f98a2616dfbae59e3231aef76f0a9f9406f2e38f6f97946317130e08b25866`,
  launcher `0aea042d4b39e91c8d55d8ba2abf57bfcdf64840f2f529d795f0ec38b1743937`.
  `bounded`, `backendAbsent` e `proxy.close` comparados byte a byte, sem reexecução.
- Child FINAL: record `efbd33fac9913e8fe75bcd55565fe059b7935f0150699d8fa03aacbdd8554667`,
  manifest `6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`,
  source **11.171 bytes / 188 linhas**,
  `955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949`.
  Reutilizado seu review FINAL; leitura do protocolo não reabre os units/O12.

Os bytes permanecem reconstruíveis nos records imutáveis, por JSON pointers e
hashes arquivados no [JSON deste QA](evidence/011-active-client-native-validation.json).
Cinco records de entrada do autor conferidos intactos. Nenhum candidato/parent/
child/produção foi corrigido, copiado para checkout ou importado pelo QA.

## Findings — números de linha do sourceUtf8 do parent

### NATIVE-PARENT-01 — HIGH: teardown não exige backend/oracle confirmados após falha

**Owner:** autor do parent. **Locais:** `441–452`, `508–531`.

**Esperado:** mesmo no caminho de falha/fatal OLD, reap/streams/grupo e fechamento
do proxy devem ser seguidos de backend ausente no PID wire e oracle fechado18
confirmado **antes** de remover o Docker owned. Se a confirmação não for possível,
reportar falha/resíduo, sem usar remoção do Docker como substituto da prova.

**Atual:** `runCase` só chama `backendAbsent`/`oracleRls` depois dos primeiros dois
passos de rescue. `rescueFailure` na linha447 pula essas verificações. Falha do
próprio backend witness na450 também pula o oracle451. O finally externo pode
encerrar os recursos na segunda tentativa, mas não retoma os witnesses perdidos:
seu gate529 é apenas `poolEnded && !liveChildren.size && !proxies.size`.
Nenhum estado de backend/oracle concluído participa desse gate.

**Interleaving concreto permitido, sem executar:** child/proxy já reaped/fechados;
`backendAbsent` falha ou não confirma no prazo → `runCase` lança → catch506 registra
falha → finally externo fecha Pool → mapas de children/proxies estão vazios →
`fixture.cleanup()` remove container/rede sem witness/oracle confirmado. Outra
variante: falha transitória de rescue pula os witnesses, segunda limpeza externa
zera os mapas e igualmente autoriza a remoção.

O resultado global pode permanecer operacionalmente falho, portanto não se afirma
falso PASS global. O defeito é perder a barreira/evidência exigida antes do teardown
irreversível. Não é adoção de ID alheio, tenant leak ou bug atribuído ao child.

**Correção solicitada ao owner:** rastrear a confirmação backend/oracle por caso
iniciado e retomá-la após o rescue externo quando possível; só liberar teardown
após essas confirmações. Incerteza deve permanecer estado explícito bloqueador,
sem forçar witness por destruição. Preservar o limite finito e ownership existente;
não criar supervisor novo ou repetir native para compensar relatório.

**Disposição:** impeditivo de Fase2 nesta revisão. Nenhum recurso foi adquirido.

### NATIVE-PARENT-02 — MEDIUM: cleanup pode substituir o erro primário

**Owner:** autor do parent. **Locais:** `361–447`, `506–507`.

**Esperado:** erro primário de protocolo/precondição/caso e falhas distintas de
rescue/fechamento devem sobreviver separados, sanitizados e em ordem. Uma falha
secundária não pode apagar a razão de a comparação ter sido invalidada.

**Atual:** não há captura do primário em `runCase`. O `finally` lança
`rescueFailure` na447, substituindo a exceção já em voo. Além disso, `??=` na445
descarta o erro de proxy se reap também falhou. O catch externo vê somente o erro
substituto, convertido para um código ou `PRIVATE_INSTRUMENT_FAILURE`.

Exemplo: `INVALID_TRANSPORT_BOUNDARY` na401, seguido de
`OWNED_CHILD_GROUP_RESIDUAL` no reap e erro de proxy.close. A saída retém somente
o primeiro erro do rescue; o primário e a segunda falha de cleanup desaparecem.

**Correção solicitada ao owner:** conservar estado discriminado do primário e
coleção de falhas de cleanup distintas; propagar/agregar sem overwrite e persistir
somente classificações seguras, nunca mensagens/stack/cause/DSN. Sem alterar
produção/child, fabricar rollback secundário ou converter exceção em sucesso.

## Inspeção completa sem execução

| Trecho | Resultado estático / limite |
| --- | --- |
| 1–87 | Instrumento MJS original, paths fixos, hashes OLD/NEW/shared e SQL metadata fechado. Native state não é reimplementação da biblioteca. Helpers herdados não foram reexecutados. |
| 89–233 | Proxy só recebe endpoint loopback da fixture. Startup/auth/rows/Bind ficam opacos; PID vem de BackendKeyData, não do cancel secret. Framing/backpressure/limites e fechamento bounded; unknown/TLS/pipeline/multisocket invalidam. BEGIN/probe/ReadyT/pending0/PID/listener são gates antes do CUT físico. |
| 235–315 | PAUSED/END schemas fechados e contagens explícitas. Binding exige hashes atuais de receipts/inputs/outputs, árvore física, fontes históricas identificadas, child/factory fixos, flags/pins/proof. Callback real ainda seria obrigatório: não foi substituído por booleans nem declarado admitido. |
| 317–440 | Child detached, env allowlist sem credenciais admin, stdout/stderr bounded em RAM. Apenas flags/hash/contagens de assinatura são persistidos. Saudáveis exigem commit/ReadyI; OLD fatal exige assinatura específica, sem END/RESUME/WORK_SETTLED/sinal; NEW exige CLIENT_END ainda pausado, callback nominal, rejeição/descarte/release/end/remove e nenhum COMMIT confirmado no wire. ReasonKind é limite, não prova de code/cause oculto. |
| 441–551 | Reap e proxy não dependem do finally do child morto; scope precede acquire e fixture real mantém private intents. Falhas dos gates finais/causas têm os dois findings acima. Mesmo um status de caso positivo não é aceito sem cleanup/admissão final. |

O verificador programático foi inspecionado como **boundary pendente**, não
testado. A ausência de um binding concreto não é aqui um terceiro finding: o
despacho permitiria escrevê-lo usando os verifiers009 reais apenas após review
favorável. Não há callback `return true`, receipts sintéticos ou emissão admitida.
Graphs/configs/SRIs/receipts before-after/JS child-factory permanecem **não produzidos**
nesta fase, pois a barreira anterior impediu sua preparação/execução.

## Fase2 — quatro casos não iniciados

| Ordem autorizada condicionalmente | Estado observado nesta chamada |
| --- | --- |
| OLD healthy | NOT_RUN_PHASE1_BLOCKED; observação nativa:null |
| NEW healthy | NOT_RUN_PHASE1_BLOCKED; observação nativa:null |
| OLD fault | NOT_RUN_PHASE1_BLOCKED; observação nativa:null |
| NEW fault | NOT_RUN_PHASE1_BLOCKED; observação nativa:null |

Não houve calibração, retry, morte de OLD, sobrevivência de NEW, CUT, assinatura
fatal, oracle18 runtime ou benchmark. HIGH de disponibilidade da produção
`b1d00…d6ab` **não fechado como provado**. AC3 de rollback oculto não aceito;
G3 parcial/exact7 não é PASS e G4/G5 continuam sem waiver. Story observada
InProgress; nenhum status/AC foi alterado. A QA HTTP9ca7 permanece encerrada.

## Execuções, preservação e cleanup

1. Leituras dos FINALs/story011/design active-client/AGENTS e review do child.
2. Python readonly para shape/schema e três faixas1–185/186–370/371–551 do parent:
   exit0. Uma prévia incluiu o diff completo e foi truncada automaticamente;
   leitura integral foi feita nas faixas, sem executar ou modificar o instrumento.
3. Python readonly do child188 e binding/protocolo: exit0.
4. Leitor SHA/UTF-8/difflib reutilizado: parent/child, cinco inputs, baseline probe,
   launcher, diff e componentes herdados conferidos: exit0. Nenhum teste usado para
   corrigir coleta. Sem falha própria de parser/PID nem retrabalho de prompt.
5. Validação final dos dois registros próprios: parse/formato/hashes; não gate.

TMP autor conferido ausente; nenhum recurso alheio procurado para resgate. QA:
**TMP0, snapshot0, TSC0, emissão0, units0, native child0, Pool0, socket0, Docker0,
container0, rede0, install0**. Comandos readonly aguardados; resíduos próprios0.
O Node --check0/12 guards do autor são históricos, não reexecutados nem usados
como prova nativa. Fontes/records/outputs root e coordenação não foram alterados.

**Parada:** Fase1 concluída em lote e impeditivo identificado. Handoff delimitado
ao owner do parent; sem autofix, novo supervisor/monitor, polling de outras frentes,
subagentes ou MCP. Correção e nova revisão/admissão são pendências do coordenador.

**Memória consultada: sim — prompt, sessão e FINALs/reviews reaproveitados.**
