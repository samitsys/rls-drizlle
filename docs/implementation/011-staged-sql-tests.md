# TestAuthor011 — testes candidatos STAGED_ONLY

**Candidata v2 FINAL de autoria; revisão delta e execução pendentes. Não é quality gate.** Story011 permanece
**Draft**, sem apply, emissão, runtime, DB, G4 ou G5. O autor não aprova sua entrega.
Somente este relatório e
[`evidence/011-staged-sql-tests.json`](evidence/011-staged-sql-tests.json) são escritos
no checkout. Os quatro targets abaixo continuam ausentes nele.

## Contrato e inputs

Reaproveitados AGENTS, story011, desenho FINAL, corpus005 e contratos/core congelados.
`/Users/satanare/RTK.md` não existe; Git ausente, sem inicialização ou commits inventados.
Não houve nova pesquisa da referência, instalação ou alteração de manifests/locks,
exports, lifecycle, scripts009, fixtures010, produção ou trabalho de outros autores.

Factory consumida: `createTenantDatabase<TRelations extends AnyRelations>(options:
TenantDatabaseOptions<TRelations>): TenantDatabase<TRelations>`, exclusivamente no
futuro `/drizzle`. Os **cinco campos nomeados** do contrato009 são obrigatórios,
inclusive `settingKey`; a menção textual a seis campos no desenho não cria opção nova.
Sem fallback, DB customizado, hooks, logger ou result cache. Callback recebe
`NodePgTransaction<TRelations>` nativo, metadata readonly e resultado genérico.

Handoff FINAL Dev consumido somente após autorização do coordenador:

- Record: `011-staged-executor.md` + `evidence/011-staged-executor.json`.
- Manifest: `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
- Cinco sources reconstruídos de `sourceUtf8`, com hashes/manifest/baselines conferidos,
  somente no TMP próprio. Nenhum candidato de produção foi alterado.
- `LeaseControl<TClient, TTx>` e `withTenantLease` correspondem ao desenho FINAL.
  Unitários importam o arquivo privado relativo; não criam um tx Drizzle falso.

Schema usa apenas APIs públicas `pgSchema`, colunas nativas, PK/FK compostas e
`defineRelations` RQBv2. Não instala DDL, defaults ou injeção de tenant. Inventário
físico vem das três fixtures010, incluindo nomes quoted UUID e chave override.
O exemplo de cinco linhas do corpus005 é adaptado explicitamente à fixture010:
**18 sentinelas independentes, A/B/C, pai+filho por perfil**. Não se afirma que são
os mesmos dados literais do exemplo005.

## Candidatos reconstruíveis

Cada item no JSON preserva `targetPath`, ausência original, `sourceUtf8` integral,
`producedSha256`, tamanho e `diffUnified` completo desde `/dev/null`.
Latest v2: **50.276 bytes / 818 linhas**, não arquivos instalados no produto.
Manifest v2: `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`.
V1 integral (48.115 bytes / 774 linhas), seu manifest, bytes, diffs e logs originais
estão preservados em `history[0].recordUtf8` do JSON, sem reescrever o histórico.

| Target futuro | SHA-256 candidato |
| --- | --- |
| `packages/tenancy/tests/sql-executor.test.ts` | `5d6ced3dae58126fe215d9c043e863a267d0ffd5fce8eb3dac5e082ecbf095a9` |
| `packages/tenancy/tests/sql-executor.integration.ts` | `cf8df2d82f9a4022541da3708bf8e40d1360e36eca49518f2adb6f0eb6317a99` |
| `packages/tenancy/tests/executor-implementation.types.ts` | `ad32804ea2b4758a807d1d9ad022926cfee6f5946f486fe16911d42bda4aa94b` |
| `packages/tenancy/tests/support/sql-test-schema.ts` | `1bd836135ac907998f45c380339136670aecf2d10b69a51a13bd5612aa40f52a` |

## Matriz de autoria — todos os resultados runtime PENDING

IDs de SQL correspondem a marcadores `done` do candidato; esses marcadores só serão
emitidos depois de assertions reais. Não representam resultados desta chamada.
O JSON contém expectativas/oracles e pendências por ID.

| Requisito | Casos candidatos / oracle futuro |
| --- | --- |
| AC3 / TX-02, controle genérico | L01–L14: acquire/construção/BEGIN simulados, setup awaited, work, commit indeterminado, release uma vez/awaited, motivos primitivos/undefined/null/NaN/signed-zero, agregação ordenada/Object.is e AggregateError opaco. **Não prova SQL/Drizzle/RLS.** |
| AUTH-01/02 | `AUTH01-AWAIT-CANONICAL`, `AUTH02-REJECT-NO-LEASE`: barreira no authorizer, counts públicos de aquisição/work, recusa de config/access/negação/resolução inválida/erro original e captura de chave sem congelar caller. Principal é sintético; autenticação HTTP continua012. |
| AUTH-03 | `AUTH03-TEXT-EXACT-BOUND-VALUE`, `AUTH03-UUID-CANONICAL-REJECT`: valor canônico observado no GUC, TEXT exato e UUID uppercase recusado antes de lease. |
| CTX-01/02/03 | `CTX02-03-REENTRY-CLOSED`, `CTX01-TX03-MAX2-OVERLAP`: A→A/A→B no authorizer/work sem segundo acquire, descendente fechado, overlap por barreiras/PIDs distintos e falha A enquanto B ainda ativo. |
| SQL-01/03/08/09 | `SQL01-03-08-09-ABC-NATIVE`: SELECT sem filtro tenant, joins, raw/CTE, RQBv2 pai/filho; PID/xid/GUC antes/depois e tuplas exatas não vazias A/B/C para TEXT/UUID/override. Fault nativo do setter continua pendente abaixo. |
| SQL-02 / TX-05 | Root sem contexto retorna vazio; override com chave errada fecha; `TX05-PREFLIGHT-NONEMPTY-SAME-OTHER` recusa sessão não vazia, inclusive mesmo tenant, com work=0. Conexão descartada, não RESET. |
| SQL-04/05/06/07 | `SQL04-07-WRITES-ATOMIC-ORACLE`: INSERT explícito/cruzado/missing/null, bulk misto atômico, UPDATE próprio/cruzado/troca tenant, DELETE/RETURNING, upsert, unique scoped e FK composta; SQLSTATE via erro público/DrizzleQueryError.cause, oracle admin fechado após falhas. |
| TX-01/02 | `TX01-SAVEPOINT`, `TX02-COMMIT-ROLLBACK-ORACLE`: nested success/rollback e tenant externo; commit e rollback confirmados por expected admin independente, não inferido da leitura app. |
| TX-03 / CACHE-01 | `TX03-CACHE01-MAX1-ABA`, `TX03-ERROR-THEN-B-NO-RESIDUAL`: pool max1 A→B→A com mesmo PID no caminho de sucesso, GUC vazio fora da tx; erro descarta e nova chamada B permanece correta. Não exigir mesmo PID após descarte. |
| TX-04/05 | `TX04-RETAINED-HANDLE-LIMIT`, `TX04-05-ROOT-GUC-LIMIT`: retenção de tx/builder não é revogação; builder root aguardado dentro não ganha proteção; SQL confiável adulterando GUC lê B. **Não executar builder escapado em client reciclado como se tivesse lease válido.** |
| TX-06 | `TX06-STATEMENT-TIMEOUT`, `TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT`: SQLSTATE57014 do statement_timeout separado do timeout de connect max1 ocupado; HTTP abort/cancelamento SQL não suportados por inferência. |
| ROLE-01/02/03 | Helper010 valida login/grants/FORCE, subpools usam endpoint owned com login direto e catálogo de flags/membership; `ROLE02-03-DENIED-PRIVILEGES` exige recusa real de SET ROLE/TRUNCATE/ALTER. Oracle/counterproof010 detecta policy/dataset/missing-row adulterados. Não é verificação universal de views/definer. |
| AC1/6 / TYPE-01 parcial | Inferência contra factory real, tx nativo, select/insert/raw/objects/RQBv2/nested/resultado/metadata e **21 negativos**; 009/core types preservados. Remoção/reparação de cada directive e consumidor G5 continuam pendentes. |

Não há `test.skip`, `test.todo`, ORM fake, monkey-patch, driver internals ou novo
adapter público. Sentinelas são exclusivamente `ClientSentinel`/`TxSentinel` próprios.
Root/tx retidos, GUC hostil e cache externo são limites, não novas garantias.
SQL-10/prepared, poolers, cache integrado e OTel não foram adicionados/suportados.

## Bloqueios e lacunas que não foram dispensados

1. **`NATIVE-AC3-ROLLBACK` — SPECIFIED/BLOCKED.** Provocar primário conhecido e
   erro secundário de ROLLBACK por transporte owned, comparar identidade e causas
   efetivamente observáveis pela API pública; preservar também cleanup distinto.
   A RC.5 inspecionada pode ocultar o secundário. Spike pertence a outro owner.
   L06/L07 não satisfazem esse caso. Sem resultado inventado, skip ou waiver novo.
2. **`SQL01-SETTER-FAULT` — SPECIFIED/PENDING.** Rejeição nativa determinística do
   setter antes de work exige fronteira de fault owned e observação independente;
   os testes genéricos de setup não a substituem. Não inventar hook de produção.
3. **`AC6-SIGNAL-PRODUCT` — SPECIFIED/PENDING.** Subprocessos do produto/sinais,
   emissão fresca e seletor da lane dependem da entrega009/010 e QA-A/apply. O
   candidato reaproveita signalScope/helper010 e cleanup local, mas não declara que
   regressão do harness prova sinais do produto, SIGKILL/crash ou callbacks vazados.
4. Ordenação exata de preflight/setter e parametrização não são integralmente
   observáveis por um callback que só começa depois deles; PID/xid/GUC e leitura
   estática são evidências parciais, não substitutos do fault acima.

O runner candidato informa `complete:false`, enumera os casos bloqueados e termina
**exit1 mesmo se seu subset SQL concluir**. Não contém um teste falso que espere
comportamento errado para ficar verde. Após resolver os bloqueios, o integrador
deve substituir essa retenção explícita por casos reais/revisados, não só apagá-la.

## Feedback estático v1 — histórico preservado, não gate raiz

Snapshot físico próprio: os quatro testes + cinco candidatos FINAL Dev + core,
fixtures de tipos009/002 e helpers010 read-only. Harness consumido é o **sealed010
phaseB** (`3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7`),
não o harness do checkout com trabalho doctor013. Helper host consumido:
`58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`.
Isso é scope focal explicitamente enumerado, **não o grafo integrado atual**.

Config base e tsconfig do pacote copiados sem alteração: strict/EOPT/
noUncheckedIndexedAccess/noImplicitOverride/noEmitOnError, skipLibCheck:false.
Todos os TS do snapshot entraram no checker, sem `exclude` adicional ou alias novo.
O alias existente009 é conservado somente para sua fixture congelada; os quatro
testes novos usam paths relativos explícitos para sources reais, nunca stub.
Dependências físicas/sem symlinks, pins e hashes integrais por árvore constam no JSON.

Node **26.13.0**, TypeScript **7.0.2**, Drizzle **1.0.0-rc.5**, pg/types **8.23.1**.
Comando nativo, cwd `snapshot/packages/tenancy`:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node \
  ../../node_modules/typescript/bin/tsc -p tsconfig.json \
  --pretty false --locale en --noEmit --listFiles
```

| Execução | Motivo / repetição | Resultado |
| --- | --- | --- |
| Preparação/materialização e conferência de manifest | Handoff FINAL recebido; fontes físicas próprias | Sem alteração de produção/root; zero symlinks |
| Node version / showConfig | Identificar engine e todos os flags herdados | exits0; Node26.13.0/config rigorosa |
| noEmit1 | Primeiro feedback com implementação real | native1; sete upstream aceitos + **dois erros próprios** TS2322/TS7022 |
| noEmit2 | **falha própria**: alias mutável tipado para configuração e anotação numérica do contador; só teste alterado | **native1; multiconjunto exatamente sete tuplas completas ADR0005/0007, zero novas/locais/TS2578; 635 arquivos**, sem JS emitido |
| Auditoria estática inicial/repetida | **falha própria**: busca ampla pegou palavras skip/todo em comentários; restringida a chamadas reais | Nenhum teste executado; verificadas ausência dos targets e integridade dos bytes |
| Selagem/cleanup | Tornar bytes/logs reconstruíveis e conferir ausência dos recursos próprios | Recibo no JSON; sem repetir checker/gates |

Raw stdout/stderr, argv/cwd/PIDs/exits, grafo, config, tuplas completas e integridade
das declarations RC estão preservados no JSON. **Não tsc PASS**, G3 integral ou
admissão de artefato. `--noEmit` não executou testes, queries, DB ou o produto.
Não houve lint/gates globais, build, pack, transpile, npm/install ou publicação.
Último verde008 citado pelo desenho (`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`)
é apenas histórico; não é evidência desta entrega.

## Handoff original v1 — complementado pela revisão v2 abaixo

- Candidatos prontos para revisão/autoria runtime posterior, **execução PENDING**;
  nenhuma incompatibilidade de assinatura observada após noEmit2.
- Antes de apply: 009/010 Done, QA-A aceita, Draft→Ready, transferência de ownership
  e autorização expressa. Revalidar ausência dos quatro targets e baselines dos
  cinco sources Dev; drift exige parar/rebase, nunca copiar por cima.
- Não alterar APIs/seams/oracles para acomodar AC3; devolver finding técnico ao
  owner se o spike confirmar ausência de observabilidade. Nada foi resolvido em
  nome do spike ou do QA final.
- QA independente ainda deve executar unitários, SQL real/G4, faults/sinais,
  negativos contraprova e cleanup por IDs; G5 exige consumidor próprio.
- TMP único próprio removido após serialização/verificação; filhos do checker
  aguardados. Nenhum processo de teste, client, Pool, DB, container, rede ou listener
  foi criado nesta chamada. O recibo distingue cleanup local de futura limpeza PG.

**Memória consultada: sim** — resumo delegado, consulta breve inicial e artefatos
congelados reaproveitados. Não consumido handoff alheio nem escrita MCP midtask.

## Revisão v2 — finding MEDIUM TEST-011-01

**Motivo novo: finding independente**, não repetição de investigação. Review
`docs/qa/011-staged-sql-tests-static-review.md` e JSON SHA-256
`649d78f95e27cf2469b3842a0d47547120a25803d12bc07dc59bbfaf5fe15398`.
O revisor parou no primeiro finding; esta correção não implica auditoria dos demais
casos. Estado do finding pelo autor: **SOURCE_REMEDIATION_AUTHORED / REVIEW_PENDING**.
Não se concede encerramento QA.

Somente `sql-executor.integration.ts` mudou no TMP. Os outros três candidatos,
14 grupos unitários, 19 IDs SQL e 21 negativos permanecem byte a byte iguais,
com execução **PENDING**. Root targets continuam ausentes. Produção011 permanece
no manifest `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.

### Correção candidata e raciocínio estático

- Remove a Promise one-shot `allRemoved`. Cada evento público connect/acquire/
  release/remove troca a notificação deferred por uma nova. A espera usa uma
  **condição atual**, não o fato de alguma notificação histórica ter resolvido.
- Após work aguardado, o terminal exige `Pool.end()` resolvido sem erro, Set atual
  de clients vazio, `created === removed` de todas as gerações, leases balanceados
  e contagens públicas do Pool zeradas. Depois de aguardar a Promise de end, a
  condição é conferida novamente, antes de marcar `poolEnded`.
- O prazo `HOST_LIMITS.closeMs` permanece **6.000ms**, sem aumento. Deadline,
  rejeição do end ou falta de remove/lease balance não viram sucesso: geram erro
  de cleanup, preservando primário por AggregateError. Rejeição nativa observável
  conserva o mesmo motivo; não há handler global nem erro de input serializado.
- Deadline pode deixar o resultado final de end indeterminado. Os indicadores
  seguros `closeDeadline`, `endSettled`, `endRejected` e `unconfirmedOwnedPools`
  explicitam isso; não se afirma que a Promise/driver/socket tenha encerrado.
- **Barreira de teardown:** o Set de Pools próprios só é limpo após a prova
  terminal. Pelo seam público `Docker.call` já existente, a candidata recusa os
  comandos `container rm`/`network rm` da fixture sealed enquanto houver fechamento
  não confirmado. Isso impede que o finally externo remova o banco após um close
  incompleto. Não há patch de pg/ORM, edição do harness010 ou comando novo de remoção.
  Uma falha desse tipo deixa IDs/resíduos no resultado para remediação por ownership;
  não inventa cleanup bem-sucedido nem apaga recursos alheios.

Interleaving revisado **somente na fonte real candidata**, sem clone executado:

| Passo | Estado/decisão v2 |
| --- | --- |
| Client antigo removido, Set vazio | Contadores atualizados e notificação trocada; não libera shutdown futuro. |
| Novo connect após o descarte | Set não vazio, `created > removed`; outra notificação nova. |
| `Pool.end` resolve antes do último remove | `endSettled=true`, mas terminal falso; loop aguarda evento atual. |
| Último remove chega e leases estão balanceados | Set vazio e contadores iguais; reavaliar terminal, aguardar end e conferir outra vez; somente então liberar teardown. |
| Último remove nunca chega / lease não balanceia | Deadline gera falha, mantém Pool não confirmado e recusa remoção Docker. |
| End rejeita, com/sem primário de work | Mesmo motivo observável de end, isolado ou agregado ao primário; sem sucesso/teardown autorizado. |

Isso é justificativa da mudança, **não reprodução dos eventos do pg**. QA-B deve
executar nativamente descarte→reconexão→end antes do último remove, ordens inversas,
múltiplas gerações, Pool vazio, remove ausente/deadline, lease residual e rejeição
de end com primário. Nenhum desses cenários foi executado nesta remediação.

### Feedback v2 e preservação do histórico

Novo TMP físico exclusivo, mesmos pins e flags da base original. Consumidos os
cinco sources FINAL de produção e o **mesmo sealed010** do feedback v1; não se leu
o harness013 em remediação nem copiou versão atual dele. Árvore física de deps
conferida contra os digests v1, sem install/symlinks/novo alias ou exclude.

| Execução v2 | Motivo | Resultado |
| --- | --- | --- |
| Verificação de review/v1/handoff + materialização | **finding TEST-011-01** | exits0; v1 e produção identificados pelos hashes originais; só integração candidata alterada |
| Node version / showConfig | Mesmo finding: confirmar runtime do checker e flags | exits0; Node26.13.0, strict/EOPT/noEmitOnError, skipLibCheck:false |
| Um novo noEmit | Código novo de shutdown, sem executar testes | **native exit1, exatamente sete tuplas ADR0005/0007, zero novas/locais/TS2578, 635 arquivos; zero emissão** |
| Auditoria estática do delta e selagem | Mesmo finding: conferir gerações, contagens/IDs e persistência v1/v2 | Sem runtime; source/diffs/raws completos no JSON; cleanup próprio na mesma execução |

Não houve erro próprio novo de compilação ou repetição do checker v2. Os erros
próprios históricos noEmit1/2 não foram apagados: `history[0].recordUtf8` reconstrói
**exatamente** o JSON v1 SHA-256
`d4d3adc95b171194d2a049aec17014861b742ecc38c2c22e1c50c917c4cfa4f2`, incluindo
manifest `32469e18d29066c29a69f8e92c942cb84353d13ee70a561d7f000018f34bf0b3` e logs
integrais. `history[0].reportUtf8` preserva também o relatório v1 original.
Latest `candidates`/manifest/feedback representam v2, com diff `/dev/null` para apply
futuro e diff v1→v2 para o revisor. Não executar os sources contidos no JSON.

**Sem tsc PASS**, emissão admitida, runtime, DB, testes, lint/gates globais,
transpile, pack ou publicação. Nenhum client/Pool/PG ID foi adquirido nesta chamada;
filhos do checker aguardados, TMP próprio removido e ausência verificada no recibo.

### Limites e handoff v2

- AC3 nativo permanece **BLOCKED**. Ajuste proposto aguarda aceite humano; **não
  aceito** nesta chamada. Setter fault e sinais do produto continuam PENDING.
- Aceites de componente009 9/9 e hostfix010 11/11 são contexto fornecido pelo
  coordenador, não validação nova desta candidata nem autorização de apply.
- Revisor independente deve decidir o delta de TEST-011-01. Não afirmar
  `no-new-finding` para a matriz inteira: o review anterior foi parcial.
- Story Draft, quatro baselines ausentes e barreiras de integração/QA-A/Ready/apply
  inalteradas. Riscos de ordering nativo e cleanup em falha continuam por executar
  após autorização, com IDs owned e sem considerar tipos como prova SQL.
- Memória reaproveitada: resumo delegado e histórico da mesma sessão. Sem nova
  chamada MCP midtask, sem handoff consumido e sem spawn.
