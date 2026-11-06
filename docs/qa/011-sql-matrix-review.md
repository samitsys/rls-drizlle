# 011 — auditoria independente dos casos SQL e agregação por hash

**SCOPED_SQL_CASES_ACCEPTED_BY_HASH.** Agregação admissível para os **20 IDs locais**
auditados: **4 markers históricos + 1 setter + 41 markers dos 15 IDs restantes**.
São **46 markers**, não 46 testes TAP nem uma execução global exit0. Nenhum finding
novo de produto, teste ou oracle. **Não aprova QA-B final/G4/G5/Done.**

## Fontes e independência

| Fonte imutável | SHA-256 / revisão |
| --- | --- |
| Primeira execução SQL, `011-native-sql-execution.json` | `0bbc2089122bfa1120ea4066dd5aa3bdb79200132c495aa0b0b47a1e81d2abfd` |
| Setter + primeira seleção15, `011-setter-and-remaining15-validation.json` | `2908516123adcc44457cb60ea3ea7566e2796c5c2ec04d6e01da57e7ee72286b` |
| Candidato de privacidade/seleção, `011-setter-params-test-fix.json` | `ea57bcefcaa20e31bb697d63da2f67c3f032a2b704e81f5aac2f96715b7a8241` |
| Produção NEW comum | manifest `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab` |
| TestV4 histórico | manifest `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`, integração `e15c07e9…09b257` |
| Integração nova | manifest `7f37d2658dda929d90335dc338834df8b2c07975e761307df86c2b9e56446925`, source `953e612c6480cf164d0ed14d2790955cda70f7ffb0ca6b88ba5ef06c44f5c964` |

Executor desta auditoria distinto dos autores e do executor SQL. Registro de
coordenação somente lido. Nenhum WIP de parent/handoff/observer foi consumido;
validação HTTP1497 e árvore dos 26 unitários não foram reabertas.

## Por que os quatro históricos podem ser agregados

- Cinco fontes NEW idênticas nas duas árvores; outros **53 arquivos** de código,
  fixtures, configs, manifests/lock e scripts iguais; **5.715 arquivos físicos** de
  dependências iguais. Três links internos também coincidem após normalizar o TMP.
- Único source diferente: integração. Único JS emitido diferente:
  `tests/sql-executor.integration.js`.
- `authorization`, `code`, `sqlstate`, `database`, `armNativeDiscard`, `semantics`,
  `reuseAndLimits` e `absent` são byte-idênticos entre V4/parent aceito/953e.
  Capture aceito preservado; fora do mapa/main, só mudou a assertion de params.
- `ownedPool` ganhou anteriormente instrumentação focal, mas seus ramos focais são
  inativos para o label `authorization`. Role, encerramento e semântica pertinentes
  aos quatro históricos permanecem equivalentes.
- Main histórico aguardou `authorization` — incluindo fechamento do Pool e oracle
  independente — antes de entrar no setter que falhou. Falha posterior não apaga
  esses quatro resultados. A primeira execução continua incompleta/exit1.
- Modo15 não chama novamente authorization/setter. Os três perfis preservam a ordem
  `semantics → reuseAndLimits`, com 12 markers before/after reais. Seeds/recursos são
  novos por fixture; compara-se o contrato/oracle, não igualdade de seeds entre runs.

## Matriz completa por ID

Linhas referem-se ao source953e; os hashes/ranges históricos correspondentes estão
no JSON. **H** = raw0bbc; **S/R** = raw290851, setter/remaining15.
**T/U/O** = TEXT/UUID/override. O oracle é administrativo independente de dados e
catálogo;18 é baseline, não uma aceitação baseada apenas em contagem.

| ID | Origem / perfis / markers | Expected → observado e limite | Linhas |
| --- | --- | --- | --- |
| `AUTH01-AWAIT-CANONICAL` | H / T / 1 | Barreira do authorizer antes de acquire/work, metadata canônica readonly e GUC capturado; assertions concluídas. Não autenticação HTTP. | 306–340 |
| `AUTH02-REJECT-NO-LEASE` | H / T / 1 | Deny, resolução inválida, throw e access ausente sem callback/acquire; concluído. Principal sintético da aplicação. | 341–358 |
| `AUTH03-TEXT-EXACT-BOUND-VALUE` | H / T / 1 | TEXT com espaços/acentos/aspas preservado exatamente no GUC parametrizado; concluído. Não fuzzing SQL. | 359–365 |
| `CTX02-03-REENTRY-CLOSED` | H / T / 1 | Reentry A/A e A/B no authorizer/work e descendente fechado recusados antes do acquire; concluído. Não transporte/worker. | 366–388 |
| `SQL01-SETTER-FAULT` | S / T / 1 | Query exata, params ausentes, causa42602, work0, descarte/P0 ausente, substituto e controle B; quatro oracles concluídos. Não recupera params privados do erro. | 395–572 |
| `SQL01-03-08-09-ABC-NATIVE` | R / T,U,O / 3 | A/B/C não vazios, SELECT/RQB com relações/inner join/CTE raw e pid/xid/GUC estáveis; concluídos. Não prepared/all joins. | 575–600 |
| `SQL04-07-WRITES-ATOMIC-ORACLE` | R / T,U,O / 3 | Writes/RETURNING, bulk misto atômico, upsert, acessos cruzados, tenant ausente/null,23505/23503 distintos e oracle; concluídos. Só operações/constraints descritas. | 601–627 |
| `TX02-COMMIT-ROLLBACK-ORACLE` | R / T,U,O / 3 | Rollback restaura baseline; commit101 gera expected19 explícito; DELETE RETURNING restaura18. Não erro secundário oculto/COMMIT indeterminado. | 601–636 |
| `TX01-SAVEPOINT` | R / T,U,O / 3 |106 sobrevive nested bem-sucedido e rollback107,107 ausente, GUC externo e DELETE RETURNING106 completo; concluídos. | 638–651 |
| `TX06-STATEMENT-TIMEOUT` | R / T,U,O / 3 | SQL `statement_timeout` produz57014 e oracle18; concluído. Não cancelamento HTTP. | 652–654 |
| `ROLE02-03-DENIED-PRIVILEGES` | R / T,U,O / 3 | SET ROLE admin/TRUNCATE/disable RLS negados42501; oracle18. Privilégios da fixture, não proteção universal de RLS para TRUNCATE. | 655–658 |
| `AUTH03-UUID-CANONICAL-REJECT` | R / U / 1 | Resolução UUID uppercase recusada sem acquire/work; concluído. Não executado em T/O. | 659–668 |
| `SQL02-OVERRIDE-WRONG-KEY-CLOSED` | R / O / 1 | Setter default contra policy override retorna SELECT vazio; concluído. Não executado em T/U. | 669–675 |
| `TX03-CACHE01-MAX1-ABA` | R / T,U,O / 3 | Mesmo backend A→B→A, dados/GUC exatos e GUC externo vazio após cada unidade; concluídos. Não custom/result cache. | 678–694 |
| `TX05-PREFLIGHT-NONEMPTY-SAME-OTHER` | R / T,U,O / 3 | Sessão suja igual/diferente recusa work0; true/end/remove do client correto, novo B e oracle; concluídos. | 695–728 |
| `TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT` | R / T,U,O / 3 | Borrow max1 ocupado causa timeout antes de work; owner libera borrow. Não é SQL57014. | 729–737 |
| `TX03-ERROR-THEN-B-NO-RESIDUAL` | R / T,U,O / 3 | Erro A mantém identidade; descarte observado, novo B, oracle e GUC externo vazio; concluídos. Não resolve AC3. | 738–756 |
| `TX04-RETAINED-HANDLE-LIMIT` | R / T,U,O / 3 | Tx/builder nativos podem escapar; root DB externo lê vazio. Builder escapado não é executado/revogado: limite, não proteção prometida. | 757–764 |
| `CTX01-TX03-MAX2-OVERLAP` | R / T,U,O / 3 | Barreiras A/B em backends distintos; rollback A e B mantendo dados/GUC; concluídos. Não HTTP/duas apps. | 767–802 |
| `TX04-05-ROOT-GUC-LIMIT` | R / T,U,O / 3 | Root builder não recebe proteção do ALS; GUC adulterado explicitamente permite ler B: limite de SQL confiável demonstrado, não bypass seguro. | 803–813 |

Contagem recalculada dos arrays nos raws: remaining15 **T13/U14/O14 =41**;
agregada **T18/U14/O14 =46 markers**, **20 IDs distintos**, sem duplicação de
`(id,profile)`. O corpus005 é requisito/especificação, não prova de execução; seus
labels não foram promovidos nem somados a estes resultados locais.

## Oracles, conexão e witnesses

- Factory NEW usa `drizzle({client: lease.client, relations})`; preflight e
  `set_config(key, tenantAutorizado, true)` são aguardados no mesmo tx antes do work
  (`executor.ts:236–255`). Sem setter de sessão persistente na biblioteca.
- Role efetiva `fixture_app` verificada via conexão real: sem super/BYPASS,
  memberships/ownership/CREATE/TEMP; grants e FORCE RLS conferidos. O oracle usa
  `fixture_admin` via psql separado, não resultado filtrado da aplicação.
  Ambiente registrado nas três fixtures: PG18.6, Docker29.6.1 e a mesma imagem
  pinada `sha256:10a5c69a…2edadfb5`.
- Baseline literal18 compara cada coluna/ordem/tupla não vazia e catálogo de
  policies. Seed por run/tenant/kind; os valores A/B/C **não diferem por profile**
  isoladamente. A distinção física também usa profile/schema/key/colunas no oracle;
  não se inventa canário adicional exclusivo por profile.
- Setter: authorize1/work0/acquire1/release1/discardTrue1/end1/remove1; mesmo client
  preparado. P0=163, substituto164; query explícita confirmou P0 ausente. Controle B
  e quatro after-stages de oracle completados. Params ausentes comprovados sem
  serializar conteúdo; `TEST011-SETTER-PARAMS-01` aceito no escopo953e.
- Nove witnesses de descarte, três por profile: dirty-same/dirty-other/work. Cada
  um exige acquire/release/true/end/remove1 do client correto, antes de B e Pool.end.
  Isso não é execução de contraprovas adicionais de release normal/RESET/eviction.
  Catálogo de ausência de backend foi consultado explicitamente só para P0 setter;
  nos demais, a prova é evento público + objeto substituto, não query de cada PID.
- Reuse A/B/A: PIDs356/671/987 por profile; overlap usa444≠445,758≠759,1075≠1076.
- **Três counterproofs** dataset/missing-row/policy derivam do loop literal awaited
  concluído antes de `remainingWorkCompleted`, final oracle18 e flag real
  `counterproofDetected:true`. Não há log/contador individual por mutação; não se
  apresenta essa inferência como trace SQL. Mutam TEXT na fixture, com oracle global.

## Admissão e identidade dos artefatos

Ambas as preparações originais: full **1** / target **1** / emissor **2** / wrapper
**0**, sete tuplas completas exatas por fase, zero novas. Raw reanalisado
estaticamente; nenhuma execução de verificador embutido. Removed/repaired009:
**16 erros literais esperados em cada modo**, exits1/1;21 negativos de implementação
preservados, sem TS2578 nos programas positivos.

- Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1 e compiler nativo comum; flags originais
  strict/EOPT/noEmitOnError/skipLibCheck:false. Só emissor condicionado altera seu
  noEmitOnError. **Native1 nunca é tsc PASS/G3 integral.**
- Grafo SQL: **41 TS/full660 transitivos;38 TS/alvo-emissor657;38 outputs**.
  Não é a closure HTTP49, árvore unit26 ou todos os artefatos atuais do root.
- Recibo novo `e4abaf2b…8d88b9e`: mesmo artefato nos dois modos,5776 inputs/38 outputs,
  verificado antes/depois inclusive child1. Adapters finitos chamam leaseAsync,
  verifyReceipt e superviseRuntime009 existentes; sem novo TSC entre modos.
- Recibo histórico `c8c91591…ccc8a3f`: bytes reconstruídos do prepare, batendo com
  SHA independente pré-runtime; auditoria pós-runtime registrou inputs/outputs
  intactos e revogação pelo runner após exit1. Não é novo recibo ou nova execução.
- 5714 arquivos de pacotes +62 fontes/configs =5776 inputs. O5715º arquivo físico é
  cache não executável `node_modules/.package-lock.json`, hashado à parte e igual
  nas duas árvores; não pertence ao grafo/recibo do verifier009 inalterado.

## Cleanup e limites do verdict

Raws retêm native exits **1/1/1**, flags `complete:false/sqlSubsetCompleted:false`;
os dois novos modos concluem suas flags focais, sem mudar o exit parcial para zero.
Na primeira execução, setter falhou e15 não foram alcançados; esse histórico não
foi reescrito como sucesso.

Host pools: end confirmado, leases0/clients0, erros0; subpools balanceados e sem
deadline/rejeição de end. Remaining15 registra created/remove21/21,
acquire/release78/78. Filtros exatos Docker arquivados retornaram vazios/exit0;
lsof vazio/exit1 para62279/59226/59319. Groups65410/934/3544 encerrados nos
checkpoints arquivados, sem sinal/escalada. Drivers924/3478 também foram registrados
ausentes; seus grupos não são alegados como owned. PIDs individuais de cada
compiler/comando Docker não foram registrados. TMP/deps/outputs removidos pelos
executores antes de seus FINALs; **não se repetiram probes de ausência nesta QA**.

**Continuam fora do aceite:** HIGH OLD/NEW/handoff nativos, secundário oculto AC3
sem aceite humano, sinais do produto, gates integrados/root apply dos testes,
prepared statements, poolers, custom caches, transports/HTTP auth, G5/compatibilidade
Nest e QA-B final/G4/Done. Esses bloqueios conhecidos não são findings novos.

Futuro QA-B pode reutilizar este review **por hashes e closure pertinentes**, sem
novo checker por formalidade. Novo source de produção/testes ou integração com
outra árvore exige reconciliar a evidência aplicável, não transferir o aceite
automaticamente nem repetir todos os casos por inércia.

## Execuções desta auditoria

- Leituras, extrações SHA/UTF-8, diffs e correlação raw/recibos/casos: somente Python
  de metadados, exit0. Nenhum JS/TS armazenado foi interpretado/executado.
- **Falhas próprias de leitor:** um IndexError após imprimir o final de um excerpt
  de160 linhas; depois, hash de bloco sem a newline e premissa incorreta sobre
  inclusão do cache npm no recibo. Corrigidos contra os mesmos bytes/raw; histórico
  preservado no JSON. Não são findings do produto nem motivaram rerun.
- Só este relatório e `docs/qa/evidence/011-sql-matrix-review.json` escritos.
  Recursos próprios de app/Pool/DB/TMP/grupos persistentes criados: **0**. Filhos
  auxiliares de leitura encerrados pelo harness; sem polling, resgate ou remediação
  de recursos históricos/alheios.

**Memória consultada: sim — resumo, FINALs e leitores/classificador canônico009
reaproveitados; consulta mínima read-only, sem nova investigação de arquitetura/pins.**
