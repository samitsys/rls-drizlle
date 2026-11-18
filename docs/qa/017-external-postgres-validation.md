# 017 — provisioning externo bloqueado em CREATE_DB

**BLOCKED_EXTERNAL_PROVISION_CREATE_DB — F017-EPG-01 OPEN.**
Uma execução autorizada, runner **native1/signal:null**. Worker não iniciado;
**16 casos NOT_OBSERVED**, incluindo os quatro faults. Nenhum PASS RLS instalado
ou fechamento017 concedido. QA014/c448 e waiver de tipos permanecem inalterados.

## Review e execução

Review independente integral dos dois scripts5b30d3d2, sem alteração autoral:
runner **7fbcea6839833662e852466f2e9539ff389c5f153dfc8c3aa29d5f6e480461e8**;
worker **7df2a9892cc661be4f341a949354e09b7ac4a2086988c932bfe108ce782dc39c**.
12 hashes de sourceManifest e artefato conferidos antes/depois; core/M4/988/c448
não reabertos. Ownership ACK/OID/owner/comment/server, role runtime segregada,
seam pg real, oracles independentes e cleanup sem adoção por prefixo revisados.

| Execução, uma vez cada | Motivo / resultado |
| --- | --- |
|Review/text/hash |Nova lane017; apta para tentativa controlada, sem conexão/DDL |
|`node --check` runner |Feedback sem avaliação:**0**, stdio0 |
|`node --check` worker |Feedback sem avaliação:**0**, stdio0 |
|Runner pelo `superviseRuntime` original009,240000ms |Única tentativa real em background:**native1**, sem timeout/sinal/escalation |
|Análise do mesmo report sanitizado |Localizar etapa/limite e verificar cleanup/hashes; zero chamadas de produto/SQL |

UTC: syntax **13:17:20.945–13:17:21.023**; runner
**13:17:21.029–13:17:29.480**,06/11/2026. Interrupção anterior ocorreu antes de
syntax/runtime e foi continuidade, não retry/finding ou retrabalho de prompt.
Retentativas0, autofix0, subagentes0, novos gates/build/pack/audit0.

## F017-EPG-01 — etapa e limite comprovados

Install normal engine-strict **native0**, sem forced/deadline. O runner passou
pelos checks de59 membros instalados/bytes/modes/exports/pins/lockSRI antes de DDL;
lock SHA256 `3f829fb5a5f326f1eebce9693a5e7eed7e773586483797a974593e2261eb0bfa`.
PostgreSQL18.6/servernum180006 e identidade admin de manutenção foram observados;
ausências iniciais dos nomes exclusivos foram verificadas pelo código admitido.

Falha no caminho pré-ACK de **CREATE_DB**, runner:207:
`dbAttempted:true`, **dbAck:false/dbOid:null/dbMarked:false**.
Role: **roleAttempted:false/roleOid:null**; sem schema, worker, oracle de dataset
ou sessão runtime. Report: `PRIVATE_TEST_FAILURE`, **sqlstate:null**, stage CREATE_DB.

**Causa nativa exata não retida.** A projeção allowlisted em runner:306 converte
demais SQLSTATEs e erros não-pg em null. Não atribuir a permissões, OWNER,
template, transação, rede ou biblioteca sem evidência. Isso limita o diagnóstico
da nova fronteira de provisioning, não estabelece falha de isolamento/core.

Remediação do autor/coordenador: preservar um discriminador sanitizado/allowlisted
específico dessa etapa, identificar e corrigir a causa de provisioning antes de
novo despacho. Nunca gravar message/stack/cause/URI/password/SQL bruto, afrouxar
ownership ou repetir estes scripts imutáveis nesta QA. Nenhuma correção aplicada.

## Cleanup do escopo tentado

DB exclusivo tentado: `rls017_1353440454138040833cea0c`; **ausente**, comprovado pelo
catálogo de manutenção no finally original. Sem ACK/OID/marker, não houve adoção
ou DROP. Role exclusiva não chegou a CREATE; `roleAbsent:null` foi preservado,
não convertido em ausência observada. `runtimeSessionsAbsent:null`: nenhum worker
runtime foi iniciado. Não foi consultado/modificado dado de outros bancos/roles.

Admin Client.end concluído; cleanup codes[], forced:false. Runner/instalação
PIDs77123/77126 ausentes. Supervisor original: PGID77123 **groupEmpty:true**,
reconferido externamente após término, não pelo campo OUTER_OBSERVER_REQUIRED.
Sem sockets/listeners de worker criados; conexão administrativa encerrada.

TMP runner `rls017-vTrljv`, dev16777233/ino110964326, removido pelo guard
dev/ino/marker original. TMP wrapper `017-external-postgres-qa-37bGvH`,
dev16777233/ino110964318, removido após groupEmpty. Ambos ausentes.
Sem conexão/SQL adicional ou recovery: não restou objeto owned criado confirmado.
Isso **não** é ausência global de DBs/roles/sessões desconhecidas.

## Artefato, evidências e limites

Tgz08d0,54322 bytes, SHA256
`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2` e SHA512
conferidos novamente após a tentativa. Recheck instalado pós-worker não alcançado;
TMP removido sem reinstalar nem fabricar receipt. Lane JS runtime, não nova prova
TSC/G3/G5; quatro TS2420/ADR0010 e pins continuam como antes.

[Report original](evidence/017-external-postgres-qa-run.json), SHA256
`054913793d22f6bf8b7613079e8efae1511c2fc673e236f1a1523e9dba1fbed0`.
[Parecer JSON](evidence/017-external-postgres-validation.json), SHA256
`6f7c27579e9f50cc73338496347cf02078fcc5d0f4b4877366eef2b81887580f`.
Somente projeções limitadas; stdio arbitrário descartado, não gravado/hashado.
`.env` lido apenas pelo runner parent em RAM, nunca alterado; URI e credenciais
nunca impressas/persistidas. Reports/scripts QA são retenções deliberadas.

**Memória consultada: sim** —017/preflight/c448/M4/ADR0010 e contrato faults233–317
reutilizados. Docs MCP Node26/pg8.23.1/pg-pool3.14.0/PostgreSQL18 já consultadas,
sem API externa nova. Sem alteração de source/config/manifest/lock/.env/story/
ledger/consumidor externo/recursos existentes ou publish/push/PR. Critério: finding real da
preparação nova com cleanup owned comprovado; nenhuma nova rodada autorizada.
