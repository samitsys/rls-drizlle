# 017 — correção focal de provisioning externo

F017-EPG-01: diagnóstico isolado em 06/11/2026 confirmou erro PostgreSQL
`42601`, posição57, no `CURRENT_USER` do SQL original. Native1, sem ACK;
banco tentado observado ausente e `client.end` concluído. Sem instalação,
role ou worker nessa execução. [Projeção sanitizada](../qa/evidence/017-external-postgres-create-diagnostic.json).

## Delta validado por QA independente

- Remover `OWNER CURRENT_USER` de `CREATE DATABASE`; a documentação PostgreSQL18
  estabelece o executor como owner padrão. A conferência posterior por OID/owner
  permanece obrigatória, assim como ACK/marker para autorizar DROP.
- Preservar `DatabaseError` do `pg@8.23.1` para distinguir falha PostgreSQL,
  assertion e JavaScript. Reter `42601` e posição numérica, nunca mensagem,
  stack, SQL, URI ou credenciais. Sem mudanças em runtime/core/artefato/worker.
- Runner atual: `cb4b248a0086500d224b9987427d36bd9d60d449b2221f802f59ef4b88df4bd1`.
- Snapshot anterior completo dos scripts/manifest/QA: `017-external-postgres-provision-v1.tgz`,
  SHA256 `f255bfcb2792217d0247317afdb77729cd6cdf14d0b24dfffccdbea00388f602`.
  O runner arquivado conserva SHA256 `7fbcea6839833662e852466f2e9539ff389c5f153dfc8c3aa29d5f6e480461e8`.
  A autoria original é histórica e seus hashes não devem ser reinterpretados.

## Execução justificada

QA deve revisar somente esse delta e executar uma tentativa dos16 casos. Nova
instalação isolada é necessária porque o sandbox anterior foi removido pelo
cleanup; o artefato permanece imutável. Não repetir988 testes, build, pack ou
audits. Preservar relatórios anteriores e usar sufixo `-r2` para novos outputs.
Antes da QA, F017-EPG-01 permanecia aberto, sem resultado RLS novo apenas pela correção.

**Resultado posterior:** [QA r2](../qa/017-external-postgres-validation-r2.md)
confirmou16/16 casos,18 oracles, runner/worker native0 e CLOSED, cleanup completo
sem forced. F017-EPG-01 resolvido. A execução acima era o plano anterior à QA;
o diagnóstico e a primeira tentativa continuam históricos. Sem TSC/G5 strict
PASS ou fechamento integral017. Nenhum novo gate/build/pack/audit.

Documentação consultada via grounded-docs: PostgreSQL18 `CREATE DATABASE` e API
`pg.Client` (instalado8.23.1); `DatabaseError` conferido no driver instalado.
Memória consultada: sim — QA017, preflight e QA014 reaproveitados.
