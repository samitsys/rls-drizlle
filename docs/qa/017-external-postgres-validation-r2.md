# 017 — QA independente do provisioning externo r2

**INSTALLED_EXTERNAL_PG18_FAULT_LANE_VALIDATED.** Uma rodada instalada:
**16/16 PASS, 18 oracles, quatro faults reais; runner/worker native0, CLOSED.**
F017-EPG-01 resolvido nesta frente. Sem novos findings de produto.
Não fecha017 inteira, não declara TSC/G3/G5 PASS nem suporte universal.

## Delta e integridade

Revisadas somente quatro linhas contra o v1 lido em RAM via `tarfile`, sem extração:
remoção de `OWNER CURRENT_USER`, captura de `DatabaseError` e projeção limitada
PG/assertion/JS com SQLSTATE/posição. PostgreSQL18 usa o executor como default
owner; cheques posteriores ACK/OID/admin-owner/marker/server e cleanup intactos.
Diagnóstico anterior comprovou42601/posição57; não era pipeline/permissões/RLS.

Manifest autoral5b30d3d2 preservado: 12 rows conferidas antes/depois, com a row
histórica do runner validada contra o membro exato arquivado7fbcea68, não contra
o novo runner. Atualcb4b248a validado separadamente; worker7df2a989 inalterado.
Supervisor009 original59e5d50a e artefato08d0 imutáveis; sem novo build/pack.

## Execuções e motivos

| Execução | Motivo e resultado |
| --- | --- |
|Diff/hash somente leitura |Finding corrigido; quatro linhas, ownership/cleanup inalterados |
|`node --check` runner, uma vez |Código modificado: native0, stdio0; worker syntax0 anterior reutilizado |
|Uma lane pelo original009,240000ms, background |Novo despacho por finding; runner0, install0, worker0, sem sinais/timeouts/escalation |
|Instalação normal isolada dentro da lane |Sandbox anterior removido; necessária ao caso instalado, sem root install |
|Análise do mesmo raw e hashes/PGID/TMP |Conferência independente, sem conexão/SQL ou rerun |

UTC06/11/2026: syntax13:34:03.206–03.246; lane13:34:03.257–11.876.
Node26.13.0 absoluto; npm11.20.0; PostgreSQL18.6/180006; pg8.23.1;
pg-pool3.14.0; Drizzle1.0.0-rc.5; mysql2dev3.24.6.
ENV fechado, opt-in explícito; `.env` somente parent/RAM. URI/credenciais,
mensagens/stack/cause/SQL e stdio arbitrário não foram gravados/impressos.

## Casos e oracles

Todos PASS com oracle independente antes de CONTINUE: ROLE, OUTSIDE, IDENTITY,
ORGANIZATION, ACCOUNTS_A/B, HEALTHY_REUSE, CROSS_WRITE, CRUD_ROLLBACK, EMPTY_DENY,
CONCURRENT, native-second/native-last/ack-second/ack-last e CLEAN_FINAL.
18 verificações do dataset fixo; catálogo ENABLE/FORCE RLS/policies/grants validado.
ROLE observou login real nãoowner, sem superuser/BYPASSRLS/membership/privilégios
de criação. Admin ficou restrito a provisioning/oracles, não foi prova de RLS.

A/B visibilidade exata e concorrência com dois PIDs distintos; reuse saudável
usou o mesmo PID nas cinco observações; contexto externo/final sem visibilidade.
CROSS_WRITE42501/causeDepth1/insert0; CRUD1/1/1 com rollback; EMPTY_DENY acquire0/work0.

| Fault | Target / setters confirmados | Erro | PID descartado → replacement |
| --- | --- | --- | --- |
|native-second |2/1 |22012 |90625→90626 |
|native-last |3/2 |22012 |90626→90627 |
|ack-second |2/2 |TENANT_TRANSACTION_COMMAND_UNCONFIRMED |90627→90628 |
|ack-last |3/3 |TENANT_TRANSACTION_COMMAND_UNCONFIRMED |90628→90629 |

Cada fault: preflights[0,1,2], setters reais até target, **work0**, rollback1/ACK1,
commit0, remove1/end1 e replacement distinto/limpo. ACK seam privado altera reply
após SET real; não afirma ACK espontaneamente inválido do PostgreSQL nem patch ORM.
Worker **CLOSED/native0/output0**. Original ORACLE revalidou os59 membros instalados,
modes/exports/lock e artefato após worker; hashes rechecados externamente.

## Cleanup na mesma execução

DB exclusivo `rls017_8d0ba8b8fefef3891c1f35a9` OID75379 e role exclusiva
`rls017r_8d0ba8b8fefef3891c1f35a9` OID75380 tiveram ACK/owner/marker confirmados.
Sessões runtime ausentes por DB/role OIDs; DROPs condicionados à identidade,
catálogos confirmaram DB/role ausentes; admin.end concluído, codes[], forced:false.
Sem adoção por prefixo, mutação em DB/userdata/roles preexistentes ou reconexão QA.

Supervisor PGID35748 groupEmpty:true; ausência do grupo e PIDs35748/35750/36032
conferida externamente depois do término. TMP runner `rls017-C1fbzB`
dev16777233/ino111270722 e wrapper `017-external-postgres-qa-r2-ZAyUmb`
dev16777233/ino111270715 removidos pelos guards; ambos ausentes externamente.
Campo OUTER_OBSERVER_REQUIRED não foi tratado como prova autônoma.

## Evidências e contabilidade

- [Raw r2](evidence/017-external-postgres-qa-run-r2.json), SHA256
  `03a9e98ea0aa9d8a446e4b9d1aabaa64f61cd310604a677aecdbfaecfdf7a89b`.
- [Parecer JSON r2](evidence/017-external-postgres-validation-r2.json).
- [Coletor r2](evidence/017-external-postgres-qa-supervise-r2.mjs), SHA256
  `b765111d6a71271b501ecd27016617e0fab72c47ed160de08b24b9b1add77831`.
- Runner `cb4b248a0086500d224b9987427d36bd9d60d449b2221f802f59ef4b88df4bd1`.
- Artefato `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`;
  SHA512 também confere; lock `3f829fb5a5f326f1eebce9693a5e7eed7e773586483797a974593e2261eb0bfa`.

Repetição runtime r2: **finding**, correção real F017-EPG-01. **Falha própria**:
análise pós-run usou sufixo de tar e capturou também AppleDouble; duas análises
read-only falharam, listagem focal identificou o membro, caminho exato corrigiu
a análise completa do mesmo raw/tar. Nenhum rerun/conexão/finding RLS decorrente.
Retrabalho de prompt0/subagentes0/full gates0/typecheck0/build0/pack0/audits0.
Históricos/autor/runner/worker/core/locks/.env/story/ledger/consumidor externo intactos;
sem publish/push/PR ou recurso remoto além dos objetos descartáveis autorizados.

**Memória consultada: sim** — review017/preflight/c448/M4/ADR0010 e contrato233–317
reutilizados. Docs herdadas MCP: PostgreSQL18, pg8.23.1/pg-pool3.14.0 e Node26.
Nenhuma nova API externa; sem reabrir014/988/core ou converter waiver em PASS.
