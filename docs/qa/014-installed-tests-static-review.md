# QA014 — Revisão estática independente dos dois fontes Test2

**FINDINGS_CONSOLIDATED — 05/11/2026.** Cinco findings de código/oracle do Test2:
dois HIGH, três MEDIUM. Nenhum foi corrigido ou fechado nesta rodada.
Não é compilação, inferência, execução de testes, G5 ou diagnóstico do helper Dev3.

## Inputs e recorte

Frente `local-candidate-installed-tests-static-review`, já despachada. Primeira
revisão destes dois fontes novos, independente de seus autores. Ambos lidos por
inteiro, inclusive linha longa156 e main guard592–593 do entry. Hashes/bytes/linhas
reais conferem com o FINAL do owner:

| Input | SHA-256 |
| --- | --- |
| `docs/implementation/evidence/014-installed-tests-completion.json` | `c68225de05190e8ada82555254109e1683c800e2d33b19dca3eb944da4bec530` |
| `docs/implementation/014-installed-tests-completion.md` | `47058a4d7dfa442b22d6624b1b8608cd660606f465ff8d2e56ba1171f2f1ebff` |
| `packages/tenancy/tests/package-content.test.ts`,584 linhas/49.265 bytes | `02aa05e52a2bd860fedfae3bdb8047217cd0f4f393faff639b2495f9de59eed2` |
| `packages/tenancy/tests/installed-consumer.integration.ts`,593 linhas/51.608 bytes | `eefa7899c7fa5346d0941e5d35019c37407efd4c5bb24978fcbb8984e4c77c8d` |

Contrato2470 e tipos2e9 reutilizados do JSON ba81 e QA613, sem nova revisão de
contratos. DESIGN01/02/03 continuam fechados em desenho pelo QAe388; B014 continua
resolvido no contrato pelo QA613. Nenhum deles é reaberto por findings de implementação.
Não lidos runners/helper/manifests WIP Dev3, outputs/lease/receipt, nem reabertos
templates11/produção011/012/013/CLI/harness. Apenas os dois fontes Test2 e seus
records/contratos finais foram examinados nesta rodada.

Evidência: [014-installed-tests-static-review.json](evidence/014-installed-tests-static-review.json).

## Findings consolidados

### F014-T2-01 — HIGH — G3 aceita diagnósticos incompatíveis com as sete tuplas

**Fonte:** `packages/tenancy/tests/installed-consumer.integration.ts:391–396`
(shape genérico:81–94). **AC6.**

`EXACT_SEVEN_WAIVER` verifica native1, sete IDs declarados, sete diagnósticos e
contagens3 TS2307/4 TS2420. Não compara path/linha/coluna/messageSha256 de cada
diagnóstico à projeção das tuplas autorizadas, nem vincula essa correspondência a
uma evidência autoritativa verificada. `Diagnostic.location` inclusive admite global.

**Contraprova estática:** partindo de um report admissível, manter IDs/native exit/
códigos e substituir somente locations por global, ou linha/hash de mensagem por
outros valores válidos de shape. Nenhuma condição dessa branch muda. A representação
continua chamada EXACT_SEVEN apesar de deixar de representar o multiconjunto aceito.
Não foi executada essa contraprova; a conclusão vem do fluxo de predicados mostrado.

**Impacto:** o oracle independente do Test2 não detecta erro na projeção/classificação
G3. Isto não demonstra bypass do verifier009 real nem falha do helper ainda em autoria.

**Critério de correção:** vincular diagnósticos/IDs à projeção exata autorizada ou
à evidência autoritativa correspondente, conferindo identidade completa disponível
sem criar outro classificador/waiver ou mudar009. Dados legítimos devem admitir;
mesmos IDs/contagens com location/code/message digest/tupla duplicada ou trocada
devem recusar. Zero/native0 permanece distinto; nenhum waiver consumer.

### F014-T2-02 — MEDIUM — Hash dos negativos é comparado somente consigo mesmo

**Fonte:** `packages/tenancy/tests/installed-consumer.integration.ts:428–444`,
especialmente431. **AC2/6.**

`n.expectedSourceSha256 === n.restoredSourceSha256` não confere o digest esperado
com o FINAL congelado de `contracts.types.ts`. Os códigos/linhas/23 IDs são fixos,
mas dois hashes iguais arbitrários satisfazem o único vínculo ao texto-fonte.
O template FINAL conhecido tem SHA-256
`08b68ff3f344b43ba62f9c574fd4749fab2dc6c7d73126f62993e0ed6bd7976f`;
a substituição autorizada do tgz altera package.json, não esse arquivo.

**Contraprova estática:** alterar os dois digests para o mesmo outro hex64 não
altera nenhum assert. O entry pode aceitar declaração de restauração de outro
texto, mantendo contagens/posições previstas.

**Critério de correção:** conferir o digest esperado contra o fonte FINAL autorizado,
além da igualdade após restauração. Preservar os controles baseline/removed/repaired,
positivos e o tratamento honesto de divergência de instrumentação. Adicionar controle
positivo do digest correto e negativo com os dois hashes iguais mas diferentes do
FINAL; não inventar diagnósticos observados nem retipar consumer nesta revisão.

### F014-T2-03 — HIGH — PASS aceita zero filhos na lane que obrigatoriamente criou processos

**Fonte:** `packages/tenancy/tests/installed-consumer.integration.ts:359–373,460–479`;
contraprovas unitárias de report em `package-content.test.ts:532–546`. **AC3/4/6/7.**

A condição de sucesso dos contadores é apenas `spawned === closed`, active0,
streams0, forced=false. Assim0/0 passa também para Nest/exemplo, que exige worker
externo, e CLI, cujos próprios fatos PASS exigem processos iniciados com PIDs reais.
Não há correlação com um comando WORKER nessa lane; a única associação entre caso
CLI e CommandEvidence é K-CANCEL. Um contador0 contradiz esses fatos iniciados, mas
não é recusado.

**Contraprova estática:** em um report de sucesso consistente, trocar só os
ChildCounts da lane Nest/exemplo/CLI para `{spawned:0,closed:0,activeAtEnd:0,
streamsOpenAtEnd:0,forcedTermination:false}` mantém a condição464 verdadeira.
Remover a evidência de comando WORKER tampouco é verificado por esse oracle.
Isso não é a objeção genérica de que um worker pode mentir: é inconsistência entre
campos observáveis do próprio relatório aceito.

O único uso unitário de `assertInstalledReport` é a rejeição de objeto incompleto
na linha546. Não existe report completo positivo para exercitar esses asserts;
os positivos de `assertInstalledCase` não entram em `checkReport`.

**Critério de correção:** validar que contadores/processos/comandos são compatíveis
com a execução obrigatória da lane e a evidência do worker/CLI existente, sem nova
instalação ou contar duas vezes o scope aliased. Incluir report completo válido
positivo e mutações isoladas de0 filhos/worker ausente/contadores contraditórios;
preservar partial NOT_RUN honesto e fase outer-active. Não se exige executar agora
os testes nem inventar prova de fechamento do grupo antes da saída do entry.

### F014-T2-04 — MEDIUM — Identidade do candidato não confronta o receipt conhecido

**Fonte:** `packages/tenancy/tests/installed-consumer.integration.ts:384–389,574–583`.
**AC1/3/4/6.**

O main compara run/invocation/packAuthority/inputs e reabre o tgz para SHA256/
SHA512/SRI/size. Entretanto `candidate.buildReceiptSha256` é apenas hex64 no shape;
não é comparado com `authority.packAuthority.buildReceiptSha256`, já validado e
disponível. Rehash do tgz não demonstra esse outro campo da identidade.

**Contraprova estática:** trocar somente candidate.buildReceiptSha256 por outro
hex64 mantém os bindings e os bytes do tgz iguais; nenhum assert detecta a
contradição entre identidade relatada e autoridade do launch.

**Critério de correção:** rejeitar receipt digest divergente da autoridade válida,
com controle positivo e alteração isolada desse campo. Usar a autoridade já
disponível, não criar novo verifier, contrato, fonte de receipt ou leitor TAR paralelo.
Não é finding do inspector/helper Dev3: é assert faltante no código Test2 revisado.

### F014-T2-05 — MEDIUM — Negativos são mascarados por outra causa de rejeição

**Fonte:** `packages/tenancy/tests/package-content.test.ts:183–205,308–318`.
**AC1/3/6/7.**

Em T014-G02, **toda** mutação INIT é enviada depois de um INIT válido. O segundo
INIT já é proibido por count/estado, independentemente de host estrangeiro, extra
key, tamanho ou sequência. Um guard que omitisse validação do primeiro INIT e
somente recusasse repetição ainda satisfaria esses negativos. A direção incorreta
tem arranjo separado e não corrige esse mascaramento.

Em T014-P06, links/tipos proibidos são todos anexados como `package/unsafe`, fora
do inventário independente A. A recusa de arquivo extra basta, mesmo sem conferir
typeflag de um membro anunciado. Em P07:202, o cenário chamado checksum altera
o nome do arquivo (byte0); o inventário divergente pode recusar mesmo se o checksum
for ignorado. P01 positivo não isola essas mutações específicas.

**Impacto:** os testes não discriminam omissão dos guards que afirmam testar; não
é pedido genérico de100% de cobertura ou afirmação de que o parser real está errado.

**Critério de correção:** testar INIT inválido como primeiro pacote de um control
novo, com positivo no mesmo estado e replay separado. Para typeflag/checksum,
partir de membro/archive anunciado válido, preservar as outras condições/corroboration
e alterar o campo pretendido (checksum no próprio campo, não path). Um guard que
omitisse só essa validação não deve satisfazer o mesmo teste. Sem executar
parser/worker ou criar modelo paralelo nesta revisão.

## Matriz da inspeção estática

| Área | Resultado focal |
| --- | --- |
| API frozen7 e ownership Test2 | Chamadas reais às funções contratadas e import type; nenhum stub ou leitor WIP. Ausência/export do helper parcial não avaliada |
| TAR/autoridade/metadata | Encoder de dados plausível USTAR/alignment/checksum; positivos A+A e A×B, metadata/closure/bin/doc mutations presentes. Isolamento de alguns negativos requer F05 |
| Launch fixtures/binder | expected/observed separados, criação só de dados offline; main usa O_NOFOLLOW/fstat/size/identity/hash/ancestrais e validator real, sem SQL/endpoint externo |
| Controle/cleanup | Ports locais do executor real; positivos de reserva antes de await e fixture→transient, no-ACK/UNCERTAIN/ownership e falsy/Object.is/opaque Aggregate presentes, não executados |
| Protocolo | Novo PROBES_DONE tipado com positivo/negativos, snapshot detached e estados de drain; INIT mutations requerem F05 |
| Schema/privacy | Shapes fechados, descritores/getters/toJSON recusados, asserts e main só códigos fixos. Não há serialize de erro/payload privado |
| Programáticos/HTTP/CLI/oracle por caso | PID/order/barreira, números/status/SQLSTATE e contagens fixas conferidos; cancel CLI exige entrega+PID/native5 no report, não143 |
| Report integral/G3/negativos/candidate | Lacunas F01–F04; positivos por caso não substituem controle positivo do report completo |
| Import/admission/cancel | Main guard explícito, sem FS/runtime ao importar; sinais antes das leituras, Node pinado/env recusado, request fechado e non-success exit1. Propagação interna do suporte não inferida sem ler Dev3 |
| Fase/gates | G5 zero/flags/process linkage e bloqueio de emissão/runtime descritos no código; entry-return não inventa groupEmpty futuro. Nenhum gate foi executado |

29 grupos unitários e41 IDs instalados **autorados**, zero executados. Nenhuma
conclusão de compilação/inferência/lint ou de sucesso de grupo/caso foi produzida.

## Execuções, memória e parada

1. **finding — código novo:** leituras completas dos dois fontes e FINAL do Test014,
   confrontadas com contratos já aceitos; sem replay de511+328 ou outro owner.
2. **finding — proveniência:** Python stdlib read/hash/JSON/texto: hashes/bytes/linhas,
   expansão apenas da linha156 truncada na apresentação, main guard final e29 IDs.
   Truncamento de ferramenta não foi falha de parser/produto; nada foi executado.
3. **finding — consolidação:** releitura focal dos predicados já coletados, só nos
   mesmos fontes; cinco findings com contraprovas de fluxo estáticas, sem JS.
4. **finding — entrega:** patch destes dois QA records e selo documental/readback,
   incluindo rehash final dos dois fontes para confirmar estabilidade do freeze OWN2.

Sem falha de coleta/hunk/schema ou retrabalho de prompt nesta rodada. **Memória
consultada: sim, por reuso** de QA613/contrato2470/FINALc682, DESIGN closures e
QA-C012/FINALs já fornecidos. Nenhum novo lookup, página ou handoff.

**Cleanup0 por não alocação:** nenhum TMP próprio, child de produto, Pool/socket/
HTTP/PG/container/rede ou grupo gerenciado criado. Só processos finitos de leitura/
hash e os dois reports. Não observados recursos, tarefas ou outputs de outro agente.
Zero JS/import/syntax-check/npm/TSC/lint/type/test/build/pretest/pack/install/ci/
audit/registry/rede/Docker/PG/HTTP; sem subagentes/supervisor/polling/autofix.

G3 exact7/native1 não TSC PASS; G5 zero/sem waiver continua NOT_RUN. Pins, private/
UNLICENSED, licenças e tgz null preservados. **Parada:** dois records, cinco findings
abertos e cleanup0; nenhum código, contrato, QA anterior, status/ledger/story/plano
foi alterado; nenhuma frente/gate/execução adicional foi iniciada.
