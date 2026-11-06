# SQL01-SETTER-FAULT011 — falha nativa do setter por prefixo reservado

**04/11/2026 — Aria. Desenho viável por fontes; RUNTIME PENDING.**
Sem teste/probe/DB/compiler novo; emissão/runtime011 seguem NO-GO até QA-A/Ready/apply.
Contrato/AC3 intactos, aceite pendente; nenhum TEST PASS, G4/G5 ou ID executado.

## Proveniência e cadeia causal

Fontes **REL_18_6**, commit `724edf9bde9d356724ad384a2e196edc3c9f80f7` ([ref][ref]):

1. [DO][do]: PL/pgSQL é instalado por default; DO exige USAGE da linguagem trusted.
   [acl.c][acl], `acldefault(OBJECT_LANGUAGE)`, concede USAGE a PUBLIC por default,
   **não garantia do ACL efetivo da fixture**; conferir antes, sem GRANT corretivo.
2. [functioncmds.c][cmd], `ExecuteDoStmt`, verifica trusted/USAGE e chama o inline
   handler; [dfmgr.c][load] chama `_PG_init` no carregamento da biblioteca.
3. [pl_handler.c][pl], `_PG_init`, define GUCs e chama `MarkGUCPrefixReserved("plpgsql")`.
   [guc.c][guc] mantém `reserved_class_prefix` no processo; Mark remove placeholders
   inválidos existentes e impede novos. O efeito é **por backend**, não por Pool/DB.
4. [guc_funcs.c][func], `show_config_by_name_missing_ok` → `GetConfigOptionByName`:
   [guc.c][guc] chama `find_option(name,false,missing_ok,ERROR)`. Ausente + missing_ok
   retorna NULL **sem criar placeholder**, mesmo para esse prefixo reservado.
5. `set_config_by_name` usa `set_config_option` com LOCAL quando terceiro arg=true;
   lookup para escrita cria placeholder, passando por `assignable_custom_variable_name`.
   Nome sintaticamente válido com prefixo reservado gera `ERRCODE_INVALID_NAME`:
   **SQLSTATE esperado 42602**, mapeado em [errcodes.txt][codes]. Em inglês, mensagem
   `invalid configuration parameter name "plpgsql.fixture_tenant"`, detail
   `"plpgsql" is a reserved prefix.` **Expectativa de fonte, ainda não observada.**

Confronto read-only com JSON FINAL [candidato][candidate]: manifest
`adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`, executor
`8c8aee8625d2ba8df0e0199d8f727fb7d38499aae09c6319a3028929aacedca5`.
A chave passa o match ASCII; NULLIF(current_setting(...,true),'') precede o setter
aguardado e work. Não é config recusada nem helper genérico simulando setup.

## Protocolo futuro único, pela factory REAL

1. Após liberação, usar fixture010 owned/PG18.6 e Pool runtime **novo, dedicado,
   max1**, endpoint verificado; idleTimeoutMillis=0 apenas nesse Pool de teste,
   sem concorrentes/maxLifetime/rotação durante a janela. Não modificar Pool/config
   consumidor existente nem adicionar query_timeout ao produto. Oracle admin fechado
   confere as 18 tuplas/policies antes. Manter deadlines/cleanup do harness aceito.
2. Borrow preparatório por `pool.connect()`: confirmar runtime direto, PG18.6,
   `pg_backend_pid()` P0 e uma linha pg_language plpgsql/trusted/USAGE efetivo.
   Executar **somente na preparação do teste**:
   `DO LANGUAGE plpgsql $$BEGIN NULL; END$$;`
   Em seguida consultar parametrizado `pg_catalog.current_setting($1,true)` com
   chave `plpgsql.fixture_tenant`; exigir uma linha com **NULL**, não string vazia.
   Não chamar set_config preparatório nem criar setting de tenant persistente.
3. Guardar referência do PoolClient/P0 e devolver com `client.release()` normal.
   Exigir pool total=1/idle=1/waiting=0 e nenhum end/remove. Via evento **público**
   acquire, registrar que o lease seguinte recebe o **mesmo objeto**; não executar
   queries no listener nem reutilizar o handle devolvido. Sem reconnect/rotação,
   essa identidade liga a preparação ao backend P0; max1 sozinho não é prova.
4. Criar `createTenantDatabase({pool,relations,authorizer,tenantIdType:'text',
   settingKey:'plpgsql.fixture_tenant'})`; executar transaction com access válido,
   authorizer contado/canônico e callback que apenas incrementaria workCount.
   Não fornecer hooks/DB factory, patch, query interception, tx fake ou setup falso.
5. Exigir rejeição pública **DrizzleQueryError do setter**, não TenancyError de
   validação/preflight, erro de DO, acquire ou timeout. Comparar em memória a query
   fechada `select pg_catalog.set_config($1, $2, true)` e cause nativa/SQLSTATE42602
   com origem reserved-prefix; campos query/cause são emitidos em errors.d.ts RC.5.
   A query do setter confirma passagem pelo preflight real; não inventar trace de SQL.
   Verificar cause/params só em memória; persistir flags/código/contagens sanitizados,
   nunca message/stack/query/params brutos. Preservar o primário/cause efetivamente
   retornados; identidade com erro interno não exposto não recebe prova fictícia.
6. authorizer=1, acquire da unidade=1, workCount=0; observar release público com
   descarte da unidade, uma vez, e remove/end do client P0. Sem retry/sucesso falso;
   não fabricar AggregateError. Confirmar backend P0 ausente antes do oracle fechado
   pós-falha, 18 tuplas/policies inalteradas. Novo borrow deve usar outro client/PID
   e fechar corretamente: evidencia descarte, não saneamento/reset/reuso do anterior.
7. Aguardar statements/erro/rollback e término dos clients/Pool antes do teardown
   owned; deadlines são controles de teste, não o fault esperado. Falha/cancelamento
   segue cleanup aceito, sem liberar lease alheio ou marcar ID completo prematuramente.

## Limites e alternativa

Linguagem ausente/untrusted/USAGE negado, DO recusado, chave já registrada, NULL não
obtido, backend substituído ou causa diferente → **precondição bloqueada/finding**,
não skip/PASS nem remediação por grants/admin capability nova. Não usar
`plpgsql.variable_conflict`: GUC registrada não vazia dispararia preflight antes.
Não identifiquei prefixo builtin incondicional equivalente nas fontes inspecionadas:
o registro de reservas começa vazio; não remover DO por suposição de preload.
O prefixo é configuração negativa aceita sintaticamente e recusada pelo servidor,
não feature de produção. Policies/grants/RLS e matriz G4 não mudam; nenhum dado
tenant é lido/escrito pelo work. Não há decisão humana nova para este desenho.

[ref]: https://api.github.com/repos/postgres/postgres/git/ref/tags/REL_18_6
[do]: https://www.postgresql.org/docs/18/sql-do.html
[acl]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/adt/acl.c
[cmd]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/commands/functioncmds.c
[load]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/fmgr/dfmgr.c
[pl]: https://github.com/postgres/postgres/blob/REL_18_6/src/pl/plpgsql/src/pl_handler.c
[guc]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/misc/guc.c
[func]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/misc/guc_funcs.c
[codes]: https://github.com/postgres/postgres/blob/REL_18_6/src/backend/utils/errcodes.txt
[candidate]: evidence/011-staged-executor.json

Entrega só deste arquivo. Source/test records WIP não lidos/editados; nenhum recurso
own/TMP/child criado, spawn/MCP midtask ou auto-QA. Memória: contexto fornecido
reaproveitado, sem conhecimento prévio útil setter/plpgsql. Execução nova do gap.
