# QA014 — Primeira revisão estática independente do Dev3 FINAL

**FINDINGS_CONSOLIDATED — FINAL — 05/11/2026.** **10 grupos de correção:
4 HIGH,6 MEDIUM**. Oito findings estáticos e três IDs nativos reutilizados;
GATE-04 está consolidado com RUN-02, sem dupla contagem.
Revisão de implementação, não novo desenho. Este revisor não executou gates.
Nenhum finding foi corrigido/fechado; nenhum gate, runtime ou G5 foi aprovado.

**Vínculo final por versão:** este parecer trata exclusivamente do snapshot
`014-runners-completion.json` SHA-256
`01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507`,
incluindo `sources[].sourceUtf8` completo de support SHA-256
`9f9e47d8d9ac2da7565f0abe53afeb744b2cb09aee25e672f3f9a08e7f191f7b`.
O coordenador reconfirmou a integridade do JSON imutável. Dev3 pode agora alterar
o fonte real para GATE-02/03/04: **nenhum WIP foi lido, nenhuma revisão repetida e
nenhuma igualdade final do fonte novo ao hash antigo é exigida**. Manifesto7 é
proveniência histórica desse snapshot, não freeze atual. Findings permanecem
abertos para a versão antiga; não aprovam nem avaliam a versão corrigida. Próximo
QA avaliará deltas e gates. A vinculação tardia foi classificada pelo coordenador
como **retrabalho de prompt da coordenação**, não falha do produto ou deste QA.

## Origem, integridade e escopo

Frente `local-candidate-runners-static-review`, já despachada. Revisor não é autor
Dev3/Test2. Lidos integralmente os três fontes novos:317+7+2111 linhas. Conferidos
os bytes reais contra `sources[].sourceUtf8` do FINAL e o manifesto próprio7.

- FINAL JSON `docs/implementation/evidence/014-runners-completion.json`:
  `01570e70bf498a2b3605431bde47e3ae534fd4337e74a4813f8fea86e0033507`.
- FINAL MD: `fe60f0b7a8083e1da0c633fccade933479e558a2597b2941485cdfa2303c7188`.
- Manifesto7: `6381d1a443b2a7d5f8135003f25bfccfa672de11c10007d7ba7df6d669402a86`,
  SHA256 do JSON compacto UTF8/chaves recursivamente ordenadas, arrays preservados.
- Wrappers: run-consumer `2b287d01…31846a0`; run-example `12311a6a…bbc1478`.
- Suporte: installed-consumer `9f9e47d8…f191f7b`. Hashes completos,bytes/modos dos7
  arquivos e as referências estão no [JSON deste QA](evidence/014-runners-static-review.json).

Contratos2470/tipos2e9/QA613 e DESIGN closures e388 reutilizados, sem redesenho ou
reabertura de B014. Review Test2 f81 reutilizado; **nenhum dos dois fontes Test2 em
edição foi lido**. Não há finding de export ausente ou inferência sobre seu WIP.

Manifests/lock atuais foram confrontados apenas nos pontos da integração014:
scripts consumer/example, bin/exports./cli/files/peers e normalização do bin no lock.
A linha24 da fixture009 copia src/cli real condicionalmente, preservando as cópias
Drizzle/Nest. Proteção70 e templates11 antes/depois são evidência do coordenador/
FINAL; seus mapas no record coincidem. Não se repetiu scan integral desses fontes.

### Evidência nativa superveniente reutilizada

Fonte: [QA da primeira rodada integrada](014-test-delta-integrated-gates.md),
JSON anunciado pelo coordenador e pelo report com SHA-256
`8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed`.
Reutilização do report preservado, **sem novo hash do JSON ou execução dos gates**.
O coordenador confirmou, naquele momento, Dev3 em `9f9e47d8…f191f7b`;
vale agora o vínculo imutável por versão descrito acima, não o fonte real em edição.

- `npm run lint`: exit1, quatro warnings/zero errors, deny-warnings; três
  ocorrências pertencem a Dev3, uma a Test2.
- `npm run typecheck`: native1, sete diagnósticos autorizados **mais dois locais**;
  full checker do pretest de `npm test` repetiu os nove e bloqueou emissão/runner.
- Não é exact7-only nem WAIVER_APPLIED/TSC PASS. Runtime e G5 continuam NOT_RUN,
  consequência legítima do bloqueio, não findings adicionais.

GATE-01 e parcela Test2 de GATE-03 ficam com seu owner; não foram lidos os fontes
em correção nem examinadas suas correções. O freeze combinado registrado nessa
rodada não é uma nova admissão do WIP atual, nem foi refeito por este revisor.

## Findings priorizados

Prefixos: **support**=`packages/tenancy/tests/support/installed-consumer.ts`;
**wrapper**=`packages/tenancy/scripts/run-consumer.mjs`.

### F014-RUN-01 — HIGH — I-SQL emite PASS com settingMatched incompatível

**support:2007–2017,1728–1730; AC3/4/6.** Os seis cenários SELECT/RELATION/RAW A/B
publicam `settingMatched:null`. O contrato2470 exige true nesses seis e null apenas
em MISSING_SETTING. `passProgram` confere rows/dataset/childCount/role, mas omite
settingMatched e conserva PASS.

Mesmo com queries corretas, o report obrigatório fica semanticamente incompatível
com o contrato aceito e o assert independente do entry deve recusá-lo. Não é bug
comprovado de RLS/Drizzle: é dado/oracle errado no worker de teste.

**Correção verificável:** medir/comparar o setting na conexão transacional real,
publicar o boolean observado para cada cenário e conferir esse campo no parent.
Missing-setting continua null/rows0. Caso nominal deve satisfazer o contrato;
setting false/null indevido não pode permanecer PASS. Não preencher true por fiat.

### F014-RUN-02 — HIGH — finally de worker.close pode apagar o erro primário

**support:1827–1848; AC6/7.** O trabalho HTTP/probes fica em try com `finally`
que aguarda close e lança se este falha/retorna false. O catch que chama `primary`
só ocorre depois. Erro de work seguido de erro de drain é substituído pelo throw
do finally antes de ser registrado como primário. Mesmo quando close resolve, a
variável operation foi sobrescrita para DRAIN_FAILED e rotula o erro de work assim.

**Falha concreta de fluxo:** HTTP_CASE_FAILED + worker.close false/reject conserva
somente WORKER_DRAIN_UNCERTAIN/erro do close nesse catch; o primeiro objeto de erro
nunca entrou nos buckets do parent. Fail closed/UNCERTAIN não compensa perder causa.

**Correção verificável:** registrar work por presença/identidade antes de drenar,
capturar close como cleanup separado e manter classificação do estágio primário.
Com dois erros distintos, ambos sobrevivem na ordem de contrato; close isolado
continua falha, sem throw no finally substituindo o original ou retry de work.

**Vínculo nativo, sem duplicação:** **F014-GATE-04 MEDIUM** comprovou
`eslint(no-unsafe-finally)` em **support:1641:104 e1837:103**. A ocorrência1837
corrobora este finding; a1641 também integra o lote de correção dos finally.
O gate comprova ambos os warnings, não uma reprodução runtime da perda de erro.
Eliminar os dois sem desativar regra/ignorar cleanup, preservando identidade de
primário, inclusive falsy, drain/UNCERTAIN e ownership. O grupo mantém HIGH pelo
impacto estático de RUN-02; o ID e a severity MEDIUM do gate são preservados.

### F014-RUN-03 — HIGH — cleanup antecede confirmação de descendentes de npm

**support:672–716,953–964,1866–1878; wrapper:222–223; AC6/7.**
`captureInstalledCommand` acompanha o child imediato e seus pipes. Natural close
sem sinal/kill marca sua execução encerrada; runtimeCommand não observa descendentes
e deixa unsafeChildren=false. O próprio comentário711–712 delega o grupo completo
ao supervisor009, que só retorna **depois que o entry sai**. Mas o suporte já removeu
transient no caminho1878. A observação de descendentes1293–1385 só cobre worker,
não os comandos npm/install/scripts.

**Contraprova estática:** script npm inicia descendente finito, não detached, com
stdio fechado/ignorado e termina normalmente antes dele. O child/pipes fecham,
os contadores dizem closed e o transient/HOME ainda em uso pode ser removido.
O supervisor externo pode detectar/conter o sobrevivente depois; isso não torna
o teardown anterior seguro. Não se pressupõe fuga deliberada do process group.

**Correção verificável:** confirmar fechamento dos descendentes owned dos comandos
antes de permitir remoção; na ausência de prova, reter os recursos/lease concretos.
Preservar o supervisor original e a fase entry-return, sem exigir groupEmpty do
grupo que ainda contém o próprio entry ou criar supervisor geral substituto.

### F014-RUN-04 — MEDIUM — CLI herda negativos checked exclusivos de nest-esm

**support:1904–1909; AC2/3/4/6.** O clone `{...found,laneId,installationScope}`
copia `negatives` checked da instalação Nest para gate.laneId cli. O contrato
congela os23 controles somente na lane nest-esm; demais lanes usam not-run/
NOT_APPLICABLE. Copiar types/build/install ordinals é correto, copiar negativos
como se a lane CLI os tivesse executado não é a projeção contratada.

**Correção verificável:** preservar as referências reais do scope nos campos
compartilhados e marcar negatives NA na lane CLI, sem perder o checked original
da lane Nest e sem outro checker/install. Consumer com gates válidos deve produzir
Nest checked + CLI NA; exemplo/CLI continuam NA. Não depende de ler Test2 WIP.

### F014-RUN-05 — MEDIUM — Inspector admite dependência opcional no root

**support:329–345; AC1/2.** Dependencies e peerDependencies são fundidos sem
consultar peerDependenciesMeta ou distinguir a closure do entrypoint base. Um
bare import declarado é aceito em qualquer JS/d.ts, inclusive root. Assim, com TAR,
autoridade e npm record consistentes, root que importa `@nestjs/core` opcional não
é recusado pelo inspector. Isso contraria a independência/root-closure exigida;
não significa que o root atual efetivamente contenha esse import.

**Correção verificável:** validar a closure runtime/declarations do root quanto a
opcionais, mantendo imports legítimos do subpath Nest/CLI. Root independente deve
admitir; root/declaração alcançável que exige opcional deve recusar. Não banir Nest
globalmente, mudar peers ou introduzir parser/framework/public API por preferência.

### F014-RUN-06 — MEDIUM — Falha de bootstrap após criação fica fora do cleanup

**wrapper:185–193,275–285; leaseAsync original:76–87; AC7.** createLaunch retorna
as capturas owned; decodeLaunchProof, observeLaunch/validateLaneRequest e montagem
dos argumentos ocorrem antes do try que converte incerteza em retainedCarrier.
Se esse trecho lança, não há rollback das capturas nem retainLease no erro comum;
leaseAsync libera a lease e o outer catch não possui finalization. Run/control/
marker/transient podem ficar sem registro de retenção ou cleanup.

**Correção verificável:** incluir todo trecho posterior à criação no tratamento
owned: limpar somente capturas ainda verificadas, ou reter controles/lease e registrar
o recurso concreto quando cleanup não for seguro. Falha injetada no validator/leitura
pós-criação não pode liberar a lease silenciosamente deixando esses diretórios.
Não adotar paths do request inválido nem alterar leaseAsync009.

### F014-RUN-07 — MEDIUM — Lista npm aceita duplicata e omissão simultâneas

**support:348–354; AC1/6.** A lista npm tem comprimento comparado ao arquivo real,
mas cada item faz apenas find por path; não há unicidade/conjunto bijetivo.
Com archive/autoridade válidos e dois arquivos p/q, trocar a entrada q por outra
entrada p preserva comprimento/entryCount e passa os testes individuais de p;
unpackedSize/integrity dos bytes reais podem continuar iguais. A lista já não
corresponde ao TAR, embora o inspector a aceite como corroborada.

**Correção verificável:** exigir paths únicos e igualdade exata do conjunto npm
versus arquivos reais, além de tamanho/modo. Lista nominal admite; duplicata com
omissão de outro membro, mantendo contagens/digests válidos, recusa. A autoridade
independente continua sendo a fonte de conteúdo; não usar npm como autoridade.

### F014-RUN-08 — MEDIUM — Cleanup elimina lock/grafo e JSON de audit observados

**support:800–802,1687–1701,1878,1911–1924; AC2/5/6.** O lock instalado é lido e
convertido em lockSha256/graphSha256. Audit captura JSON, mas retém somente cache
com booleans/exits/outputSha256. Não há cópia identificada do lock/grafo efetivo
nem JSON sanitizado de audit nos artifacts retidos; removeTransient apaga as únicas
instalações/locks. O report contém hashes, não seus preimages.

Não é possível auditar versões/transitivos/reachability ou revisar erro/advisory
observado a partir desses hashes. A evidência para o owner de supply chain se perde,
exigindo repetir instalação/query; exit não zero corretamente bloqueado não supre
o requisito de registrar/permitir triar a observação. Não é finding jurídico.

**Correção verificável:** antes do cleanup, conservar os locks/grafos/versões/engines
efetivos e JSON de audit bounded/sanitizados necessários à triagem, explicitamente
identificados e vinculados aos hashes/comandos existentes. Ao fim, evidência deve
continuar verificável sem repetir install/audit, sem credencial/config privada/raw
Error ou mudança no schema público, política de advisory ou aprovação automática.

### F014-GATE-02 — HIGH — pendingCases não preserva a union CaseResult

**support:1023:3; AC6. Evidência nativa reutilizada8438**, não redescoberta:
TS2322 na construção do array com CaseId amplo, sem correlação discriminada de
CaseResult. O erro aparece no native checker e no full checker do pretest.
É diagnóstico local fora das sete tuplas autorizadas: bloqueia admissão/emissão
e impede alcançar o runner, não é falha observada de um caso runtime.

**Correção verificável:** construir variantes NOT_RUN com discriminação válida e
reasons honestos preservados, sem cast amplo/supressão/relaxamento ou mudança do
contrato. Remover esse diagnóstico no grafo rigoroso na futura rodada autorizada;
nenhuma reexecução solicitada ou feita nesta revisão.

### F014-GATE-03 — MEDIUM — Regex TAR gera warning bloqueador

**Parcela Dev3, support:285:75; AC1/6. Evidência nativa reutilizada8438:**
`eslint(no-control-regex)`. Com deny-warnings, integra o bloqueio nativo de lint.
A outra ocorrência desse mesmo ID pertence a Test2 e não é atribuída a Dev3.

**Correção verificável:** preservar rejeição de controles/privacy e trim de
NUL/espaço do TAR, eliminando o warning sem desativar a regra nem remover proteção.
Não implica falha de isolamento RLS ou execução de TAR malicioso observada.

## Matriz AC e aspectos conferidos

| AC | Leitura estática e limites |
| --- | --- |
| 1 | PackAuthority vem de verifyReceipt original e bytes independentes, rechecks e TAR bounded/SRI presentes; gaps root-optional/lista npm F05/F07 e warning TAR GATE-03 |
| 2 | Templates FINAL materializados fora do repo, install+ci normais/engine-strict, content rehash e strict0 antes de build; source negativo08b fixo/restaurado. Projeção CLI F04 e retenção F08 |
| 3 | Worker ESM importa pacote/main reais instalados, pools/PIDs/barreira/HTTP/CLI/oracle medidos; incompatibilidade de facts F01 e drain F02/F03. Nenhuma prova runtime produzida |
| 4 | Example reutiliza artefato, instalação própria e mesma bateria; F01/F04 afetam esse caminho/projeção. Sem alegação de snippets executados |
| 5 | Audit por grafo, erros/advisories bloqueiam, sem fix/override; triagem/licenças não aprovadas. Observações duráveis faltam em F08 |
| 6 | Comparador G3 exige tuplas exatas; a rodada superveniente está BLOCKED com9, não admitida. GATE-02 comprova erro local de tipos; GATE-03/04 bloqueiam lint. G5 sem waiver, NOT_RUN. Facts/evidência/classificação têm os findings estáticos próprios |
| 7 | Guard compartilhado/reservas únicas, IDs owned, ACK/close/streams/oracle antes de remover PG, UNCERTAIN retém; gaps F02/GATE-04, F03/F06. Cleanup desta revisão é separado do cleanup ainda não executado dos runners |

Chamadas reais conferidas sem reprobe: `execute(query,'objects')` **é API pública
RC.5 que retorna rows[]** (`pg-core/async/db.d.ts:308–349`), portanto não é finding
de assinatura/retorno. Códigos TENANT_SCOPE_CLOSED/TENANT_TRANSACTION_BUSY e perfis
doctor policy-true/view existem nas interfaces atuais; não se inventou incompatibilidade.
Os tipos65 linhas do suporte coincidem com o FINAL. Script example delega ao wrapper
com modo correto; alterações de metadata/cópia CLI não mudam pins/strict/peers.

F81 permanece review dos Test2 antigos, sem nova avaliação de suas correções.
F014-T2-* não foi automaticamente atribuído ao Dev3; por exemplo, este produtor
G3 usa sete posições/códigos/message hashes reais e os23 negativos verificam08b.
Os findings estáticos decorrem do código Dev3 FINAL; os três IDs GATE atribuídos
ao Dev3 são evidência nativa alheia reutilizada, não novos gates desta frente.

## Execuções, limites e parada

1. **finding — código novo:** skill QA, FINAL MD/schema JSON, leitura completa dos
   três fontes e integração mínima dos4 suplementares, usando contratos já aceitos.
2. **finding — proveniência:** Python read/hash/JSON comparou own7 bytes/modos,
   três UTF8 completos, manifesto, igualdade dos mapas70+11 no record, sem repetir
   scan de produção nem ler Test2 em edição.
3. **finding — chamadas reais:** leituras focais do contrato de queries/erros,
   perfis010, declaração RC.5 e AC1–7; nenhuma investigação upstream ou execução.
4. **finding — entrega:** patch somente destes dois QA records. Última conferência
   física dos7 ocorreu antes da criação dos reports e coincidiu com o manifesto.
   Não foi executado selo/hash final após o patch; a proibição posterior de novos
   comandos foi respeitada. O vínculo final usa o snapshot imutável reconfirmado
   pelo coordenador, não estabilidade do fonte real em remediação. Nenhum finding
   foi autofixado; não cabe exigir que o WIP conserve o hash antigo.
5. **finding — evidência superveniente:** leitura do report integrado preservado,
   incorporação de GATE-02/03 e vínculo GATE-04→RUN-02. Sem reexecução, polling,
   redispatch ou leitura do WIP Test2. Total10 grupos, preservando os11 IDs.

Instrumentação própria: primeira projeção de metadata imprimiu baselines/diffs
extensos, truncados pelo harness; leitura de schema/projeção foi estreitada.
Lookup inicial em `pg-core/db.d.ts` não existia no layout RC; grep local encontrou
`pg-core/async/db.d.ts`. **Falhas próprias de coleta/lookup**, não produto ou motivo
de gates/research. Logs RAW do harness preservados; nenhum teste foi repetido.

**Memória consultada: sim, por reuso** de2470/QA613/e388/f81/FINAL01570 e contratos
originais009/010 já consultados. Nenhuma página, handoff ou novo lookup de memória.

**NOT_RUN por este revisor:** JS/import/syntax-check/identidade executável/npm/TSC/
lint/typecheck/test/build/pretest/pack/install/ci/audit/rede/PG/HTTP/Docker. Resultados
nativos alheios acima foram reutilizados, não ignorados ou reexecutados. Não consumidos
receipts stale/outputs como admissão; nenhum suporte inferido. Hashes deste par de
reports e reconferência física final dos7 **não foram emitidos** sob a última
restrição de comandos; não se afirma selo final independente.
**Cleanup0 por não alocação:** nenhum TMP próprio, child de produto, grupo gerenciado,
Pool/socket/DB/container/rede criado; somente processos finitos de leitura/hash.

Parada nos dois reports e parecer estático completo:10 grupos abertos, old closures
preservados. Sem code/design/old-QA/ledger/story/plano/status/consumidor externo edits, subagente,
polling, supervisor novo, nova frente ou gates. G5 zero continua obrigatório;
G3 atual9/native1 está BLOCKED, não exatas7/TSC PASS;
private0.0.0/UNLICENSED/licenças pendentes preservados.
