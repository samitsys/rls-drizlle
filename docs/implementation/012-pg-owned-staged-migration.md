# 012 — migração staged para pg-owned

**STAGED_PG_OWNED_NEST_MIGRATION_READY_FOR_REVIEW.** Oito candidatos reconstruíveis;
três alterados e cinco preservados. Autoria somente, sem apply, instalação,
checker/noEmit, DI, HTTP, DB ou gates. Não é QA nem prova de isolamento/inferência.

## Fontes e autorização

| Input FINAL | Manifesto / SHA-256 da evidência |
| --- | --- |
| Dev011 pg-owned | `f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe` / `578b01922176af8057f7dc29418d26efbf48ff7684a4b0d1b28fc2e109681126` |
| Produção Nest012 | `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0` / `fa5042be7579609d03f9abaa98362bffa09b12e3cd5173057d4bbf8fb124abb8` |
| Test012 leaf | `a48ff4fc4f0bfe9eb8e2d3e7b6b11f8082f099a8c921a6c4086c8d49ea5dc359` / `5882f921c29cb0024d4e8781c96fa816f51527de013dc34eff83084b156e9309` |

ADR0008 (`5135e5af…846c4d`), design011 (`92376456…72cf08`), AGENTS e adendo
**“Autoria paralela vigente — migração pg-owned (05/11/2026)”** lidos. Frente
`nest-pg-owned-staged-migration` registrada previamente pelo coordenador e somente
consultada. Story012 permanece Draft; nenhuma transição/alteração de ACs/DAG.

O record Dev011 usa `manifestSha256/files`, sem fontes UTF-8 embutidas. Seus seis
arquivos FINAL foram conferidos pelos `afterSha256` antes de usar os contratos e
arquivados como dados no JSON novo. Não foram modificados nem confundidos com WIP.
Nenhum Test011/014 em WIP ou consumidor NestJS externo foi consultado. FINALs antigos intactos.

## Delta mínimo

- **`src/nest/module.ts`:** o parent ainda declarava `NodePgTransaction` na callback.
  A assinatura passa a `TenantDatabase<R>['transaction']`, com generic contextual,
  mantendo `assertActive` síncrono antes da delegação, options e TResult. Sem
  Parameters/ReturnType que apaguem generics, casts ou novo lifecycle/token.
- **`tests/support/nest-http-app.ts`:** oito acessos de query passam por `.db`:
  sete em `tx` e um no contexto peer chamado `native`. Esse nome não significa
  transação ORM fabricada. Reverter apenas esses oito acessos reconstrói exatamente
  o helper leaf: SQL, witnesses, causa42501/22012/57014, abort/close, requests,
  Pool ownership, adapter explícito e `Promise.resolve(adapter.close())` intactos.
- **`tests/nest-contract.types.ts`:** positivo de assignability nativa substituído
  por `TenantTransaction<R>` e `TenantQueryDatabase<R>`, com checks de igualdade.
  SELECT/RQB/RETURNING/raw/NotAny e resultado genérico preservados. Os21 negativos
  conservam IDs, ordem, annotations e statements seguintes byte a byte. O callback
  dos negativos de query usa `({ db: tx })`, sem criar alias público de compatibilidade.

Os outros cinco arquivos permanecem byte-idênticos. Registro/DI/config/authorizer,
bootstrap/shutdown, tokens e exports não ganharam API nova. `tx.db` é query view
nativo tipado; handles/builders já retidos não são revogados nem viram sandbox.
Nesting/rollback próprios pertencem ao executor011, não foram reimplementados aqui.

## Freeze reconstruível

Manifesto: `b8477d67a87be11bea4d8015c143afedf24e7de983011ebb9e8952a24c09c058`.

| Target sob `packages/tenancy/` | SHA-256 atual | Delta |
| --- | --- | --- |
| `src/nest/module.ts` | `3ae75f312227b9fbe5dafe694a0d34a55f09b62528fa33dc20b88370ceb155e9` | Assinatura/delegador |
| `src/nest/contracts.ts` | `06f9f86f26ad1789fbd8e11cea725539d602463cf32c0b56b0e21c8987edc3ab` | Nenhum |
| `src/nest/tokens.ts` | `88a7ce1f3cae55c8acb3fbf90ddf043550b4d19e91462f943f9881b120de434e` | Nenhum |
| `src/nest/index.ts` | `f81824306e923577db69b8c2cab2050de40c2b2c3a2824d62e5b0e3d4aa0d221` | Nenhum |
| `tests/nest-module.test.ts` | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` | Nenhum |
| `tests/nest-http.integration.ts` | `44ff9585f30e145b45ed53c75257462e925ce99bde3e4068c70c057abdc399f0` | Nenhum |
| `tests/nest-contract.types.ts` | `8b1e2ab5960442c6b704f1c829934306eb6d4a4a11092832ff6f1364161a8e8f` | Tipos próprios |
| `tests/support/nest-http-app.ts` | `720daf5873e3658b8c9b3d54601c7992e34064be8410698ce5c41fe1d1953cf9` | Oito `.db` |

[JSON](evidence/012-pg-owned-staged-migration.json), SHA
`2fe5732e8f5acc26999ea5a5129680e82fdd2eebbd447c122098e404dd904a1a`:
oito fontes/parents UTF-8 integrais, bytes/linhas, before/after hashes, baselines,
diffs contextuais e desde ausência, origens verificadas e `deterministic_recipe`.
`beforeSha256` identifica o parent congelado; **baseline real é ausência/null**.

## Execuções, falhas de leitura e cleanup

| Execução | Motivo / resultado |
| --- | --- |
| Leituras de regras/adendo/design/ADR/front | Contrato novo autorizado, sem reabrir decisões. |
| Lookup do nome da story | Nome presumido ausente; glob localizou o arquivo real. Falha própria, não produto. |
| Primeiro leitor de metadados | exit1/KeyError: esquema Dev011 diferente. Nenhum TMP criado antes da falha. |
| Introspecção/correção e reconstrução Python | exit0; manifesto correto, seis fontes FINAL verificadas, oito targets/records ausentes e ancestrais sem symlink. |
| Patches de fonte | Somente três corpos afetados, no TMP; sem wrappers de ORM ou query hooks. |
| Selagem/text/hash/diff/cleanup Python | exit0; fontes preservadas antes de remover o TMP próprio. |
| Conferência final dos records | exit0; hashes/diffs/21 negativos/ausência; não checker ou QA. |

Falhas de lookup/esquema têm raw/descrição no JSON, sem repetir gate ou teste.
Só `012-pg-owned-g0f877cn` foi criado e removido, incluindo o auxiliar de ownership.
Oito targets reais foram verificados ausentes, inclusive symlinks/ancestrais, antes
e depois. Zero subprocessos de produto, grupos próprios ou recursos de runtime;
resíduos owned zero. Serializador PID56067 confirmado ausente após término;
grupo compartilhado não foi sinalizado. Escrita no checkout só nestes dois records.

## Pendências e limites

Revisão estática independente consolidada com014; depois admissão/compilação e
provas DI/HTTP/PG/consumer próprias após011 Done/QA-B/Ready e autorização. DI29 e
feedback1497e814 pertencem à API antiga: nenhum PASS transferido. Não repetir
probe28/07f0 para esta autoria. Receita/pins/manifests/lock/configs não mudaram.

Node26.13.0/TS7.0.2/DrizzleRC5 exato/pg e types8.23.1/Nest12.3.3 e flags rigorosos
permanecem. G3 exact7/native1 parcial **não é PASS**; G4/G5 sem waiver. AC3 integral,
sem aceite ou redução. Sem novo subagente/supervisor/monitor/polling/MCP midtask.

**Memória consultada: sim — contexto, FINALs012/fixtures010/scripts009 e despacho
com design/Dev011 congelados reaproveitados; nenhuma busca histórica nova.**
