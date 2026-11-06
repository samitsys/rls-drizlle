# 017 — testes instalados em PostgreSQL externo: autoria

**AUTHOR_PENDING_QA — 06/11/2026.** Runner e worker privados entregues;
**16 casos NOT_RUN**, sem autoaprovação. Nenhuma execução Node, import de produto,
instalação, conexão, SQL, TCP, compiler, gate, build ou pack nesta frente.
Valores do `.env` não foram lidos pelo autor.

## Entrega e freeze

| Arquivo novo | Bytes | SHA256 |
| --- | ---: | --- |
| `docs/qa/evidence/017-external-postgres-runner.mjs` | 37762 | `7fbcea6839833662e852466f2e9539ff389c5f153dfc8c3aa29d5f6e480461e8` |
| `docs/qa/evidence/017-external-postgres-worker.mjs` | 20622 | `7df2a9892cc661be4f341a949354e09b7ac4a2086988c932bfe108ce782dc39c` |

Este MD e o [report JSON](017-external-postgres-tests.json) completam a allowlist
de quatro arquivos novos. JSON contém `sourceManifest`, guard proof **textual**,
casos, fontes, limites, execução e rollback Add-File condicionado à igualdade dos
bytes/hashes revisados. Não remover automaticamente nem sobrescrever alterações
posteriores. Ledger/story, `.env`, configs, core e evidências anteriores intactos.

Artefato readonly: `014-cli-final-consumerResources-014-run-6ke6Qr-rls-drizzle-tenancy-internal-0.0.0.tgz`,
54322 bytes, SHA256 `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`.
SHA512 no JSON; inventário59 da QA014c448 reutilizado. Autor conferiu hashes do
tgz, **não extraiu/reempacotou/executou**. Os988 testes/88 instalados dessa QA são
históricos: não validam estes scripts nem constituem novo TSC/G3/G5 PASS.

## Contrato fechado

- Opt-in explícito `RLS017_ALLOW_EXTERNAL_CREATE=1`, Node26.13.0 absoluto, cwd do
  repo e PGID próprio sob `superviseRuntime` **original009**, sem supervisor novo.
- Instalação normal npm11.20.0/engine-strict em TMP novo owned **antes de DDL**:
  tgz imutável, DrizzleRC.5, pg/@types8.23.1, mysql2dev3.24.6; ambiente, HOME,
  cache/configs fechados. TAR/bytes/modes/exports/lock/SRI verificados antes/depois.
- Somente o parent lê `DATABASE_URL` em RAM. Troca apenas pathname para manutenção
  `postgres`; não cria o DB original. Reconfere PostgreSQL18.6/admin. Nomes de DB e
  role aleatórios, ausência inicial, ACK/OID/owner/marker bound e journal projetado.
- Worker recebe **só URI runtime** por IPC; role LOGIN sem owner/memberships,
  super/bypass/createdb/createrole/inherit/replication. Sem credenciais em argv,
  ambiente, arquivos ou logs. Imports públicos instalados, nunca src/test internals.
- Schema novo `rls017`: users/organizations/contacts, ENABLE+FORCE RLS,
  USING/WITH CHECK e grants locais mínimos, sem CREATE/TEMP/TRUNCATE runtime.
  Oracle administrativo fixo de2 users/2 organizations/5 contacts antes/depois de
  cada caso; admin **não** serve de prova RLS.
- IPC com shapes/casos fechados, run/binding/sequence/digest e facts conferidos
  pelo parent antes de CONTINUE. Sem SQL/rows/errors brutos ou stdout/stderr
  arbitrário retido; qualquer output do worker falha. Npm output apenas contado.
- Quatro faults **instaladas**, seam privado no client pg real, SQL exato do
  artefato:3 preflights antes de setters; native2/3 produz22012 real; ACK2/3
  corrompe resposta só depois do SET real. Exige work0/rollback1 ACK/commit0,
  remove+end reais, outro PID limpo e restauração do descriptor em finally.
- Close local idempotente, inclusive rejeição, end nativo único e espera dos
  removes **atuais**, sem latch de geração anterior. CLOSED mais native0 observado
  pelo parent; A/B/A saudável mesmo PID separado dos cenários com descarte.
- Cleanup na mesma execução: worker encerrado, sessões datid+roleOID, DROP somente
  com ownership completo, ausência de DB/role, admin close, TMP/process drain.
  Terminate somente de sessões runtime owned e `forced` impede sucesso. DDL
  incerto nunca autoriza adotar objeto pelo prefixo ou DROP desconhecido.

## Casos — todos NOT_RUN

`ROLE`, `OUTSIDE`, `IDENTITY`, `ORGANIZATION`, `ACCOUNTS_A`, `ACCOUNTS_B`,
`HEALTHY_REUSE`, `CROSS_WRITE`, `CRUD_ROLLBACK`, `EMPTY_DENY`, `CONCURRENT`,
`native-second`, `native-last`, `ack-second`, `ack-last`, `CLEAN_FINAL`.

Inclui organização com subject e sem o subject opcional, accounts composto,
NULLIF/ausência, cause42501 Drizzle, CRUD/rollback, empty-deny antes de acquire,
relations/raw/prepared curtos e concorrência com barreira causal/finally/allSettled.
Não amplia a matriz014 nem promete proteção universal.

## Entrega para QA independente — uma execução

Não foi executado pelo autor. Usar Node absoluto
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, opt-in acima e cwd
`/Users/satanare/dev/rls-drizzle`. Invocar o runner pelo `superviseRuntime`
exportado em `packages/tenancy/scripts/run-tests.mjs`, com `timeoutMs:240000` e
argumentos `--report ABSOLUTO_NOVO`, cujo basename obedeça
`017-external-postgres-[a-z0-9-]+.json` sob `docs/qa/evidence/`.

Budgets: work200s, install90s, worker90s, cleanup25s, query5s/lock2s. Rejeição de
guard não é teste RLS. Validar fatos/oracles, native0+CLOSED, ausência owned e TMP,
sem forced; conferir `groupEmpty` externamente após a saída do runner. Seu campo
`outerGroupAbsent:OUTER_OBSERVER_REQUIRED` não prova ausência do próprio PGID.
Em falha, preservar a projeção e IDs incertos; sem retry/autofix ou DROP por prefixo.

## Fontes e atividade autoral

Memória consultada: **sim** — lacuna017 instalada, contrato source de faults e
QA014c448 reutilizados. Briefing/handoffs consultados; frentes anteriores não
foram reabertas. Sem subagentes ou mudanças de ledger/story.

Documentação via grounded-docs: contexto atual fornecido pelo coordenador para
Node26, pg8.23.1, Drizzle1.0/declaraçõesRC.5 e PostgreSQL18; adicionais consultadas:
`functions-info` (shobj_description/pg_control_system), `functions-admin`
(pg_terminate_backend com timeout) do PostgreSQL18 e `zlib` Node26
(gunzipSync/maxOutputLength). Metadata local pg-pool3.14.0 conferido como texto:
exporta `.` mas não `./package.json`; leitura física corrigida sem importar internals.
Não presumir docs indexadas exatamente paraRC.5. Pins/admissão ADR0010 preservados.

Execuções de produto: **0**. Atividade: leitura/autoria e checks text/hash/JSON.
Releituras de hashes decorreram de alterações autorais, não de retries de produto.
Uma busca em path inexistente `context-database.ts` foi corrigida para
`executor.ts` (**falha própria de coleta**, não finding do produto).
Tentativa de leitura de `/Users/satanare/RTK.md` também retornou inexistente.
Cleanup autoral: **0 recursos criados / 0 operações**; cleanup real ainda NOT_RUN.

**Critério de parada atingido: AUTHOR_PENDING_QA.** Não é QA PASS, declaração de
compatibilidade, autorização de publicação ou fechamento da story017.
