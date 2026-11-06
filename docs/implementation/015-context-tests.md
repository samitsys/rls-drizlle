# 015/016 — FINAL T2 de autoria de testes

Estado: **SOURCE_AUTHORED_QA_PENDING**. Não é QA, aprovação dos ACs, compilação
verificada, suporte ou transição de story. Worktree exclusiva `rls-context`.

Despacho novo após T1FINAL e R1/D1FINAL. Lidos integralmente os relatórios
`015-context-runtime.md`, `016-context-doctor.md` e desenho015 de243 linhas.
Nenhum contrato foi redesenhado. Zero subagentes, gates, compiler/typecheck/build,
install, testes, SQL, PostgreSQL ou Docker nesta autoria T2.

## 1. File List efetiva e hashes

Treze arquivos de source de testes escritos nesta T2, mais este relatório. Paths
da tabela são relativos a `packages/tenancy/`; o coordenador mantém stories/registro.

| Story | Arquivo | SHA-256 |
| --- | --- | --- |
| 015 | tests/context-runtime.test.ts | 9f49bc8c5541c8ab027c4cb411761a5749026878f49641ad4b7abb015f616490 |
| 015 | tests/context-contract.types.ts | 247ea2cefc69ea55a2cebf861f75b5f10c860629fab4113221a3ded7ba79d4f9 |
| 015 | tests/support/context-fixture.ts | 403a74399e184bd54f14cb451fd1ecf275208fd45e6441ff4e1a9a11d9d8d3d2 |
| 015 | tests/tenant-scope.test.ts | e084743b1468039b15f54084edd1e729f77edbd225f6cc2736731ab1e6cb4322 |
| 015 | tests/transaction.test.ts | a143274cc4ed1fdd5de3848384cbe86a8f04a4a9ac1c6eaef873aad1a0a7ce00 |
| 015 | tests/sql-executor.integration.ts | ebd3043c9c7b61fc828baa46177c5c19da6ca71c866f7b0337a645428e59d752 |
| 015 | tests/nest-module.test.ts | bdc3bf4bea519f289c0ad08a89807dcf7f48e68f1088c138f3e36c5086f81c57 |
| 015 | tests/support/nest-http-app.ts | 11d2d15c19a9112a8d0c1f90cb59e737ee19d05423cbe0925ece113e1e7d3937 |
| 015 | tests/nest-http.integration.ts | 77532c74933815e096710e7817eae8c39579f35f459f059a2440b3e63ccde95f |
| 016 | tests/inventory-v2.test.ts | 30dbd99d32e496f9957a234d269246b21456ab98fbe24a07317a6bef939f14a0 |
| 016 | tests/context-doctor.test.ts | 9f91a6e431d411d7c052cd9953743e50631d5c2179609aeddd73e329ea1c5e34 |
| 016 | tests/cli-contract.test.ts | 54aed9d4e70e2be971f2c38e48c863f2b7d3395044a7930d98ee80aff3d74b24 |
| 016 | tests/doctor.integration.ts | 41c5f99310f87b008e41ae457ca730c5a17fa3db7fad57809a8d56b19207b96a |

`context-test-schema.ts` e `doctor-context-inventory.json` já autorados em T1 foram
reutilizados sem nova escrita. Arquivos candidatos não necessários não foram
editados; em especial os contratos e testes antigos de executor/lease permanecem.

**Nenhum input do manifesto T1§4 foi escrito**, incluindo harness/ABI/coletor,
registries/cases, SQL010/013/contextuais e `scripts/run-tests.mjs`. Report T1 e slot
`doctor-context-captures.json` QA-owned intocados. Não houve mudança de src R/D/I,
manifests, lock, configs, pipeline, stories/status/registro ou árvore de origem.

## 2. Cobertura015 autorada

### Bootstrap, autoridade, snapshots e tipos

- Limites16 dimensões/32 perfis, nomes48/GUC63 bytes e teto+1; text1–1024 UTF-8,
  UUID canônico, arrays0–128/duplicatas/ordem e teto+1. Helper privado real
  `assertContextBudget` exercita8192/32768 inclusivos e +1, números inválidos e
  negativos; resolução pública composta excede32768 sem exceder cardinalidade
  individual. Um UUID[128] tem4737 bytes, portanto8192 não é atingível por valor
  público válido; o teste mantém precedência da cardinalidade e cobre o helper.
- Own undefined/extra, símbolos, getters sem invocação, campos não enumeráveis,
  prototypes herdados/inesperados, mapas null-prototype positivos, arrays com
  holes/extras/getters/prototype inesperado e traps que lançam erro privado.
- Perfis required/allowed/empty, required ausente vs presente null/undefined,
  '{}' string vs [] e omissão; empty deny requerido/opcional antes de acquire,
  optional allow independente sem capacidade administrativa.
- Authorizer canônico e bound class, principal/candidates opacos, profile mismatch,
  tentativa de downgrade/source spoof, rejeição privada sem cause, clone de
  principal recusado e membership correlacionada organização+conta (não cartesiana).
- Captura de config/request/método durante autorização pendente e de resolução/
  arrays antes do await de work; consumidor não é congelado. ContextScope testa
  frame reentry/descendente fechado. O teste PG adicional bloqueia **a aquisição
  real** com um client max1 próprio, observa a fila por barreira de connect público,
  muta a resolução já retornada e depois verifica metadata/SQL/linhas originais.
- Tipos D/P/R e aliases, perfil literal, required vs optional/EOPT, arrays readonly,
  metadata sem tenant/principal, TResult, SELECT/RETURNING/raw/prepared/relations e
  nested com negativos nomeados; factory legado/contexto mutuamente exclusivos,
  superfícies sem client/setter/native transaction e Nest DI/async/inject anotados.
  Negativos continuam exigindo remoção/reparo contraprova no QA, não foram executados.

O teste de acquire usa um Pool real com **barreira de erro callback**; não fabrica
PoolClient ou Drizzle transaction. O formato callback foi alinhado ao acquire real
de R1; o positivo para na aquisição, não afirma proteção SQL.

### Lifecycle e legado

- Novos testes do manager genérico comprovam snapshot contextual idêntico em root/
  child/grandchild, recuperação de child e sequência dos comandos do mesmo engine.
- COMMIT incerto no controle genérico: callback uma vez, sem rollback/retry após
  tentativa, primário e release secundário preservados, discard/release uma vez.
  Não é nova prova de falha de transporte nativa ou resultado de commit no servidor.
- Getter legado own lido uma vez e identidade de rejeição anteriores não foram
  adulterados. Novo positivo legado text8193 não herda teto contextual. O enum
  exato de root passou a incluir `defineRlsContext`, como requerido por ADR0009;
  não passou a aceitar exports arbitrários ou DB/ALS/bypass.
- Suítes antigas de lease/transaction/COMMIT e suas obrigações nativas permanecem;
  nenhum bloqueio histórico virou waiver/PASS por estes testes de metadata.

### PostgreSQL — entrada SQL existente

`contextMatrix` é chamado na seleção **full** existente antes da matriz legada.
São quatro fixtures contextuais: Alpine/Debian × serial max1/parallel max3. Não há
novo runner, flag ou container por gramática/caso. Fixtures/seed/oracles são os T1.

- Reuse saudável A→B→principal-only→optional omitida/[]→organização text: mesmo PID
  antes/dentro/depois, todas as keys ausentes/vazias fora da transação.
- CRUD/upsert/returning, prepared, raw, relações e nesting; nega mudança de
  organização/conta/sujeito protegidos, insert cruzado, FK composto e unique.
  Root/child rollback preservam o seed. Mudança legítima de organizations/A usa
  oracle `after-crud`; restauração ocorre em finally e oracle baseline é refeito.
- Lane direta independente: BEGIN/LOCAL de todas as keys/ROLLBACK no **mesmo PID**.
  Policy sem contexto e com array '{}' não expõe linhas; UPDATE/DELETE retornam
  zero e INSERT falha42501. Não se exige que todo SELECT lance erro.
- Lane separada de erro SQL, discard/release/removal/end uma vez e PID replacement.
  Replacement não é apresentado como prova de limpeza por rollback.
- Residual significativo em cada key, inclusive opcional/omitida/fora do perfil;
  preflight de todas as keys em ordem de **nomes lógicos**, antes de setters;
  cinco contraprovas do protocolo de preflight e nove casos de setters2/último
  (erro SQL nativo ou ACK inválido: valor/tag/field/rowCount/extra/rows), zero work,
  rollback e discard aguardado. Nenhum RESET usado para continuar.
- Concorrência A/B em poolmax3 com barreira causal de duas transações e PIDs
  distintos; compara organização/sujeito/conta de cada lado e drena ambos em falha.

As contraprovas de ACK aguardam consulta **real** e corrompem só a resposta no
seam público de query do client owned, restaurado em finally. Não afirmam que o
servidor PostgreSQL espontaneamente devolve ACK incorreto. Erros SQL de setter
usam a mesma conexão runtime com SELECT1/0. Nenhum client/admin genérico ou novo
fixturecase SQL foi acrescentado ao helper T1 congelado.

### Nest e HTTP — entradas existentes

- DI real sync/async contextual, token só contextual, bootstrap/eager/close
  síncronos, await/imports/inject factory, instâncias independentes, Pool/end
  consumer-owned, factory throw/reject/null/missing-context. Matriz cruzada dos
  quatro modos de registro preserva duplicação/mistura recusada.
- Helper HTTP novo está dentro de `nest-http-app.ts`: autenticação sintética da
  aplicação → perfil fixo por handler → authorizer canônico → acquire → tx.db SQL.
  Header de perfil/organização/conta é candidato, nunca autoridade/configuração.
- HTTP real para dois apps sync/async com frames/authorizers independentes; gate
  no authorizer A permite B prosseguir sem adquirir client para A antes do aceite.
  Credenciais ausentes/forjadas, cross-org/account/profile/[] dependente negam sem
  novo acquire/work; identidade e optional allow vazio funcionam no handler fixo.
  Depois de fechar A, B continua; erros são projetados sem canários.
- Duas fixtures HTTP adicionais (uma/lane), usando pool runtime owned; close/drain
  de requests/listener e Pool são aguardados. Fixture subclass recusa Docker cleanup
  enquanto um app/listen pendente não tiver quiescência confirmada. Nenhuma feature
  de autenticação/middleware/transação HTTP foi adicionada ao produto.

`assertContextInventoryCoherence` privado compara GUC/tipo por nome e exige todas
as dimensões dos bindings em required/allowed do perfil estático, arrays com deny.
Positivo usa accounts_subject; negativos incluem key trocada, perfil com subject
opcional, perfil array allow e mapeamento ausente. JSON não configura o runtime.

## 3. Cobertura016 autorada e pendências exatas

- Parser: dispatch V1/V2, campos obrigatórios/extras em cada nó, aliases duplicados
  escapados, unknown version/type/ref, colunas/dimensões/tabelas duplicadas, schemas,
  compatibilidade eq/memberOf, AST com ocorrência única, profundidade e cardinalidade,
  false explícito preservado; budgets16 bindings/folhas,64 schemas,1024 tables,
  documento2MiB/identificador63 bytes/justificativa1024 e +1. allOf2/3/4/16 válidos;
  allOf4 é unsupported no matcher inicial. Binding17 também cruza o teto global16
  dimensões distintas; o negativo registra essa precedência pública, sem inventar
  dezessete dimensões válidas para isolar um limite impossível.
- Output: schema1 default intacto, schema2/check inventory-v2, mistura/check errado
  recusado, exits0/1/2/3/4/5, projeção sem bindings/principal/arrays/SQL/DSN.
  CLI real offline via child existente testa inventário contextual schema2 e erro
  anterior a inventário válido mantendo schema1, sem ampliar o oracle V1 antigo.
- Guards: zero deparse com identidade ausente, build completo-looking desconhecido,
  metadata de binding inválida, custom/shadow function/operator/type/collation/deps,
  role/command/clause drift e permissive extra. Unknown evidence nunca recognized.
- Encoder/renderer: goldens **independentes de slots** bare/Uppercase/aspas/space/
  keyword-near, bytes63/+1 e sintaxe adversarial; instanciação de dependências
  preserva multiconjunto/order, não aplica fórmula de contagem.

**Ainda NÃO autorado como positivo de matching/integração016:** goldens de deparse
observados, identidade completa revisada e variantes de bytes/deps/build/shadows
contra registry D2. O arquivo de captura é QA-owned e seu formato final/mapeamento
de constantes D2 ainda não foi entregue a T2. Não foi polled/lido/criado/inventado,
e nenhum teste exige que registry vazio seja o estado final ou o chama PASS.
Os slots unitários sintéticos não substituem os goldens PG reais. Não houve nova
matriz conectada V2 de doctor antes desses dados; os cenários conectados013 foram
preservados. Novo despacho estreito após QAdata/D2 pode completar esses positivos.

## 4. Bloqueios estáticos de orquestração reportados

Não foram executados nem corrigidos para obter verde:

1. `tests/sql-executor.integration.ts`, final de `main`: a atribuição histórica de
   `process.exitCode` é sempre1 fora dos exits de sinal; `complete:false` e os
   bloqueios nativos legados continuam. A nova matriz contextual é alcançável no
   full, mas `npm run test:sql` não pode ser interpretado como PASS por este fonte.
   Não remover obrigações011/014 ou trocar exit por0 sem reconciliação independente.
2. `tests/nest-http.integration.ts`, início de `main`: exige o argumento exato
   `--012-http-runtime-authorized`. O `run-tests.mjs http` congelado passa somente o
   JS, portanto falha no guard antes da aquisição. O novo código contextual está
   na entrada HTTP existente após o baseline, preservando esse guard de admissão.
   Reconciliar a fronteira wrapper/guard com ownership/autorização próprios antes
   do gate final, sem contornar receipt/supervisor por execução direta não admitida.
3. T2 é somente source autorado. Compilação integrada e todos os negativos de tipos
   ainda não foram executados: quaisquer diagnósticos novos bloqueiam. Nenhuma
   evidência focal T1/Q1 admite estes arquivos integrados Drizzle/Nest.

## 5. QA futuro e critério de parada

Após fan-in/freeze R/D/T/I e reconciliação dos blockers, QA independente executa os
comandos comuns uma vez: `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build`; depois as lanes existentes `npm run test:sql`,
`npm run test:http`, `npm run test:doctor` e consumer/example da017 com o mesmo
artefato admitido. Exigir receipts frescos ADR0006/0007 e supervisor/lease atuais.
Não reexecutar coleta T1, não usar striptypes, não emitir ignorando erros ou afrouxar
flags/pins. G3 **nativo1/exatas7 não é PASS**; G4/G5 sem waiver. Não há count novo
de testes aprovados, compatibilidade ou garantia SQL para anunciar nesta autoria.

Critério atingido: autoria015 entregue para compilação/runtime/revisão independente,
016 negativos/contratos possíveis entregues, pendências dependentes de captura e
blockers concretos separados. Não aguarda/polla QAdata, não altera stories e não
aprova a própria entrega. Depois de finding/novo source, somente novo despacho.

## 6. Execuções, interrupção e memória

Uma execução T2, motivo novo: R1/D1FINAL e despacho de completar testes. A mensagem
de continuação retomou o mesmo trabalho, sem reiniciar investigação. Comandos
executados foram somente leitura/busca e coletas de hashes após deltas reais de
cobertura SQL/text mínimo. Nenhum runtime/recurso de teste criado: cleanup de
PG/HTTP/container não se aplica a esta autoria. Falhas próprias de instrumentação:
uma leitura com offset fora do arquivo e um patch com contexto extra recusado,
ambos corrigidos sem executar produto; não são findings de produto ou replay.

Memória consultada: **sim** — contexto T1 e decisões ADR0008/0009/G3 reaproveitados;
busca dirigida adicional não forneceu evidência nova útil. Nenhum handoff de outra
frente foi consumido e nenhuma nota durável foi escrita manualmente.
