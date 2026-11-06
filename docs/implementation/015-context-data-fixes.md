# F1 — Remediação dos findings Q2-DATA-001/002

Data: **05/11/2026**. Estado: **AUTHORED_PENDING_QA / SOURCE_FROZEN_F1**.
Escopo: quatro fontes T1 na worktree exclusiva `rls-context`, somente findings
reais HIGH/MEDIUM de [Q2](../qa/015-context-data-review.md). Não fecha findings,
stories ou gates. Não é coleta aceita, compilação, ABI PASS nem suporte.

## 1. Causa comprovada e limite da conclusão

O raw existente confirma `query-app` exit3 nas duas sessões (linhas6166–6173),
seguido de cleanup. Não contém SQLSTATE ou expressão causadora. **Não é possível
recuperar retroativamente essa causa observada**; não atribuímos ao Q2 um SQLSTATE
que ele não preservou.

Há, porém, um defeito demonstrável por fonte oficial na consulta congelada:
`current_setting('lc_collate')` e `current_setting('lc_ctype')` consultam nomes que
não são GUCs no PostgreSQL18.6. A verificação não depende apenas da documentação
de locale ou de presumir que a consulta falhou por falta de privilégios:

- [`REL_18_6/src/backend/utils/misc/guc_tables.c`](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/misc/guc_tables.c):
  nenhum registro `lc_collate`/`lc_ctype`.
- [`pg_proc.dat`, linhas6495–6501](https://github.com/postgres/postgres/blob/REL_18_6/src/include/catalog/pg_proc.dat#L6495-L6501):
  `current_setting(text)` usa `show_config_by_name`; a variante com boolean usa
  `show_config_by_name_missing_ok`.
- [`guc_funcs.c`, linhas806–837](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/misc/guc_funcs.c#L806-L837):
  a variante de um argumento chama `GetConfigOptionByName(..., false)`.
- [`guc.c`, linhas1273–1281 e5438–5446](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/misc/guc.c#L1273-L1281):
  nome ausente, sem `missing_ok`, produz `ERRCODE_UNDEFINED_OBJECT`;
  [`errcodes.txt`, linha376](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/errcodes.txt#L376)
  o mapeia para **42704**. Este é o resultado deduzido do fonte, **não SQLSTATE
  observado no Q2 nem nesta remediação**.
- [Catálogo `pg_database` do PG18](https://www.postgresql.org/docs/18/catalog-pg-database.html):
  `datcollate`/`datctype` são os campos text apropriados. O catálogo013 local já
  usa esses campos em `src/cli/catalog.ts:15,23–25`; foi somente lido.

Fontes HTTP consultadas retornaram200, incluindo tag `REL_18_6`. A leitura inicial
de `REL_18_STABLE` foi refinada para a tag exata; não se afirma que a branch móvel
é o pin executado. Não se afirma em qual versão esses GUCs deixaram de existir.

**Conclusão:** a incompatibilidade dessas duas expressões está comprovada por
fonte; serem a causa específica/única dos exits históricos continua não observado.
Não se executou diagnóstico focal apenas para obter verde: a evidência de leitura
é suficiente para a correção mínima, e a consulta completa segue pendente de QA.

## 2. Before/after — correção mínima

| Finding | Before | After autorado |
| --- | --- | --- |
| Q2-DATA-001 HIGH | Dois `current_setting` para nomes ausentes | Subqueries fixas em `pg_database`, filtradas por `current_database()`, para `datcollate`/`datctype`; mesmas chaves JSON |
| Q2-DATA-002 MEDIUM | Lifecycle só era publicado no sucesso em `captures` | `lifecycles` separado por lane tentada, inclusive falha parcial, IDs reconciliados, primário e erro de cleanup distintos; registro antes do break |
| Q2-DATA-002 MEDIUM | `Promise.all` podia rejeitar antes de fechar a outra sessão | `Promise.allSettled` aguarda ambas antes de propagar falha e iniciar teardown |
| Q2-DATA-002 MEDIUM | Stderr privado descartado sem diagnóstico SQL | Stage fechado por sessão, exit nativo e SQLSTATE allowlisted, sem mensagem/SQL/stderr arbitrário |

O helper privado `executeContextCapture(fixture)` centraliza exatamente o fluxo
fechado já existente: preflight/acquire/ready/setupContext/baseline/capture/oracle,
finally cleanup. Não recebe SQL, trabalho arbitrário, endpoint, image ou DSN.
Retorna lifecycle mesmo com falha; somente entrega `data` após metadata validada,
oracle independente e cleanup sem erro. `captures` mantém o shape positivo anterior
e só recebe dados válidos. Cancelamento ou cleanup incerto continuam sem completed.

O envelope `context-capture-data`, format1, ganha `lifecycles`; `commands` ganha
`nativeExit` (inclusive null se close não teve exit code), `stage?` e `sqlState?`.
O campo `exit` anterior permanece compatível. As phases são sanitizadas contra
conjunto finito, com fallback `private-command`; `safeCode` conserva sua allowlist.
Nenhuma propriedade de exception vira diagnóstico, nenhum erro externo vira causa
confiável e nenhum SQLSTATE altera autorização, retry, validação ou resultado.

As duas consultas metadata, apenas elas, recebem
`--set=VERBOSITY=sqlstate --set=SHOW_CONTEXT=never`, mantendo `ON_ERROR_STOP=1`.
[psql18](https://www.postgresql.org/docs/18/app-psql.html) documenta esse modo;
[`fe-protocol3.c:1061–1078`](https://github.com/postgres/postgres/blob/REL_18_6/src/interfaces/libpq/fe-protocol3.c#L1061-L1078)
comprova o formato severity + SQLSTATE sem mensagem quando o código existe.
Como libpq pode fazer fallback TERSE, o harness **não confia no modo sozinho**:

- Scratch privado limitado a128 bytes; stderr inteiro continua no budget agregado
  já existente. Nunca persiste stderr, argv, SQL, principal, password, DSN ou hints.
- Só extrai em `query-app`, stage `context-metadata-1|context-metadata-2`, exit3,
  sem falha do processo/budget/deadline, e mensagem inteira no formato fechado.
- Allowlist exata: `42501,42704,42883,42703,42601,42P01,42804,57014`.
  Código ausente/desconhecido, detalhe extra ou conteúdo arbitrário é descartado.
  Ausência de `sqlState` não é sucesso nem prova da causa.

Permanecem PG18.6, login `fixture_app`, READ ONLY/repeatable read,
`search_path=pg_catalog`, schemas/policies próprios e built-ins. Nenhum GRANT,
elevação de role, missing_ok/fallback de locale, SQL genérico ou alteração de
fixtures foi usado como remédio. Env fechado, socket local validado, limits,
timeout, seed/oracle predefinidos e ownership antes de mutação/delete intactos.

## 3. ABI de regressão autorada, não executada

Os **87 casos anteriores permanecem**, sem converter positivos em negativos ou
relaxar asserts. Acrescentados **20 casos**, com expectativa de107 no próximo QA
(contagem de autoria, não resultado de execução):

1. Lookup locale fixo e invariantes de query/privilégios.
2. Fluxo positivo fechado com duas sessões e lifecycle.
3. Metadata exit3: sem captura parcial, IDs/cleanup e argv sanitizador por sessão.
4. Barreira causal: segunda sessão precisa fechar antes de cleanup, sem replay.
5. Primário e cleanup falhando juntos, IDs mantidos e canários privados.
6. Aquisição parcial/lost create response com reconciliação owned.
7. Oito casos de SQLSTATE allowlisted, fragmentação de chunks e exit nativo.
8. Stderr arbitrário, canários, códigos desconhecidos, substrings e excesso128.
9. Código aparente fora de stage/phase/exit3 não é diagnóstico; phases privadas.
10. Exceptions com getters de stage/sqlState/stderr não são lidas como autoridade.
11. Oracle posterior rejeita e retém dados metadata já válidos.
12. Falha apenas no cleanup retém dados e evidencia incerteza.
13. Entrypoint rejeita target argv antes de Docker e publica arrays vazios separados.

Mocks continuam marcados `UNIT_ONLY_NOT_PG_EVIDENCE`, não representam catálogo real.
O novo teste de argv usa o root `context-capture.integration.ts`, **já incluído**
na closure T1; nenhum import ou dependência extra é necessário.

## 4. Novo freeze de quatro fontes

SHA-256/bytes depois medidos por `shasum -a 256` e `wc -c`, exits0. Os hashes
before/bytes before são a proveniência `admission.sourceBefore` do receipt Q2,
**não uma nova medição pré-patch desta execução**. Paths relativos a
`packages/tenancy/`:

| Path | SHA-256 before (Q2) | bytes before | SHA-256 after (F1) | bytes after |
| --- | --- | --- | --- | --- |
| tests/support/context-fixture-cases.ts | 75acbde823c4b5cf8688e46206aa81e62696ef7bdd801be55094415100dedf8a | 13686 | c4b5ec90853c3247a661762b44c5efe34e869a3eab774237848dd728a62355d7 | 13768 |
| tests/support/postgres-harness.ts | 1aa65c311da08879256930c4f9b6e466b5f2cf9525bf9f44b833b5a4a77e3856 | 51880 | a8dec0b1a1e92e22b27bc0fc561bf912c736cbcba996f7a1021a5ba45abbdafd | 55586 |
| tests/context-capture.integration.ts | e809d8cf5e3bb59625848256ea42e8c038c8cc8d0d99dd1237b2e7ed749d34f5 | 3011 | 88149ba78a4e5b7283e06c1a5ba68e07d15f037074f27ede56438745e18ca106 | 2950 |
| tests/postgres-harness.test.ts | c4a69d14a09d216b25466802998437537a61e6a2eded488624357c00f44c0234 | 37519 | 0c5f7255bbd252b25c6972fb7f9447f264b36bc8964b5f5a247761a026ae1039 | 51048 |

Conferidos agora e idênticos ao freeze/receipt Q2: `fixture-environments.ts`,
`doctor-fixture-cases.ts`, `postgres-harness.integration.ts`, os quatro SQL,
`scripts/run-tests.mjs`, base config e package ESM. Base continua
`70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`;
package continua `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a`.

Relato T1/Q2 e evidence não editados. Hashes reconfirmados:

- Raw: `be1f92221b2c75e35a0924b3c7235c12d978681ff9d6a4c39c220ad1b2f73d87`.
- Receipt: `a7c6733c28e13970b0ee6d689294e1aa4e94118239f3e1763b3b0aadffdee1a5`.

Este freeze substitui **somente essas quatro entradas** para uma admissão futura.
A admissão/ABI Q2 anterior deixa de admitir a closure T1 afetada; permanece
evidência histórica, não resultado novo. Nada aqui reabre ou invalida por inferência
outras frentes/closures R/D/I/T2.

## 5. Próxima execução — QA independente

Reusar integralmente a receita T1 §§4/5 e os coletores validados preservados no
raw Q2 (`qaScripts`: `admit.mjs`, `run.mjs`, cleanup). No sandbox novo, aplicar
explicitamente o overlay de quatro hashes desta seção ao manifesto anterior;
não executar o parser antigo esperando que hashes históricos admitam fontes novas.
Não alterar scripts/configs do checkout nem ignorar verificação de hash. Preservar
as verificações completas de cópia física/sem symlinks, versões, libs/types,
closure, emissão fresca, source antes/depois, cleanup e ausência dos IDs.

Mesmo grafo de sete TS/quatro SQL, dependências instaladas fisicamente copiadas:
TypeScript7.0.2 + darwin-arm64 7.0.2, @types/node26.6.6, undici-types8.9.0.
Base intacta, strict/EOPT/noUncheckedIndexedAccess/skipLibCheck:false e
noEmitOnError:true; **nativo0/zero diagnósticos obrigatório**, sem waiver G3.
Não reutilizar JS/receipt de Q2 ou de outro freeze.

No sandbox, `$NODE26=/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`;
comandos futuros, **não executados por F1**:

```sh
$NODE26 node_modules/typescript/bin/tsc --project packages/tenancy/tsconfig.capture.json --pretty false --listFiles --listEmittedFiles
$NODE26 --test packages/tenancy/.test-dist/tests/postgres-harness.test.js
$NODE26 packages/tenancy/.test-dist/tests/context-capture.integration.js
```

Só prosseguir após admissão fresca e ABI independente. QA confere duas lanes,
duas sessões/lane, locale/build,39 assinaturas/48 policies por sessão,
dependências/deparse reais e cleanup. Em qualquer falha, conferir `lifecycles`,
IDs/cleanup, commands com stages e `nativeExit`; SQLSTATE pode estar ausente sem
ser mascarado. QA é o único writer de `doctor-context-captures.json`.

## 6. Execuções, recursos e parada

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Uma autoria F1, sem agentes adicionais | Dois findings Q2 reais, tratados em lote | Quatro fontes e este relato; AUTHORED_PENDING_QA |
| Leituras locais, briefing/list/query e HTTP documental/fonte PG | Reusar evidência e provar incompatibilidade sem novo PG | Raw lido, não reprocessado/reexecutado; nenhuma causa histórica inventada |
| Hashing/metadados read-only | Novo freeze e preservação dos inputs não alterados | `shasum -a 256` e `wc -c`, exits0 |

**Nenhuma compilação, ABI, gate comum, npm test, build, coleta de lanes ou diagnóstico
focal executado.** Nenhum recurso Docker/PG/sandbox/processo de teste criado; não
há IDs F1 para cleanup. O cleanup histórico Q2 continua o do receipt, sem nova
declaração de verificação do daemon nesta execução.

Falhas próprias de leitura/instrumentação: `RTK.md` ausente e tentativa de ler
nome incorreto do ADR0009 (corrigido via glob); primeiro retorno documental foi
longo, então leitura HTTP refinada para extratos. Sem replay de gates ou SQL,
sem finding do produto por essas falhas. Nenhum retrabalho de prompt/delegação.

Memória consultada: **sim** — briefing/listagem/query dirigidos read-only em
`Nortrez/rls-drizzle`; reaproveitados limites reconciliados ADR0008/0009/G3 e
handoff do coordenador recebido no despacho. Não consumidos handoffs de outras
frentes, sem escrita de memória. Critério de parada: ambos findings com remediação
autorada e freeze entregue; **Q2-DATA-001/002 continuam AUTHORED_PENDING_QA**.
