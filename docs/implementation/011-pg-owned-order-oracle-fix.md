# 011 — Correção do oracle O09

**PG_OWNED_ORDER_ORACLE_FIX_READY_FOR_DELTA_QA.** Finding
`TEST011-PGOWNED-ORDER-01` MEDIUM tratado em autoria; aceite **pendente de QA**.
Parecer176 linhas lido integralmente, evidence SHA
`762eea00c663eaf90598b62029cde9b259868ce67f5ba1d55df5ab80d1be06bd`.

## Justificativa e delta

Desenho§7, linhas449–458: fallback já capturado em client/cleanup permanece na sua
categoria; não é antecipado por ser relançado pelo control. Em O09, `transaction`
já consta no client channel depois de `observer` e também no cleanup. QA registrou
PGC04 PASS para essa regra; não se afirma nova observação runtime das referências.

Única alteração: array esperado em
`packages/tenancy/tests/sql-executor.test.ts:342`, mantendo título, helper
`orderedReasons`, comparação ordenada `Object.is` e `discarded(r.releases)`:

```text
[primary, observer, transaction, undefined, null, -0, 0, NaN, late, release, close]
```

Continuam11 referências, dedupe global, falsy, distinção -0/0, NaN e release-once.
As duplicatas de entrada não foram apagadas. A cláusula histórica de26 corpos
byte-idênticos ganha **somente a exceção O09**, justificada pelo finding real:
os outros25 controles e os9 PGC permanecem byte-idênticos. Produção/M06, os outros
sete Test paths, types009/36 negativos, children/protocolos e FINALs não mudaram.
WIP Dev/parent não foi lido; não houve investigação/autofix do finding de Dev.

## Hashes e fan-in

- Before: `b88c37b922915ad85ea00070de94eacc90d9326c41a154fa6e25e3a84473923e`.
- After: `07c7fa4c07e1002c8775c18f39c9df433b262baf08f09047902d5d80b600061d`.
- Manifest **local1**: `859fcd8e92005f400a832d6cfbbe9b4ca20d81f8ddfd1db8990733637bc19a88`.
  Receita: SHA-256 de `[[targetPath,afterSha256]]`, JSON UTF-8 compacto sem newline.

[JSON autocontido](evidence/011-pg-owned-order-oracle-fix.json): before/after UTF-8,
diff, hashes/linhas dos35 grupos, preservação25+9, helpers e sete paths por hash.
Test8 parent6ba69fdf e lint overlay140823cd continuam imutáveis. Freeze anterior
`384436b4aac5cf0b37dcb0d40a3ed0ce7fc2f39d69517631c187719c160a69a0`
é histórico; **nenhum novo full14 calculado**. Coordenador fará fan-in com o FINAL
Dev e rebind/admissão mecânicos. Os hashes dos children não mudam neste overlay.

## Execuções e limites

R1: parecer/§7 e baseline/ausência/FINALs; W1: patch de um oracle por finding novo;
R2: stdlib Python texto/hash/diff e preservação25+9; W2/R3: records e selagem textual.
Nenhum gate repetido ou retrabalho de prompt. Falha própria de metadata: os ranges
inclusivos dos helpers contavam a newline final como linha extra; corrigidos sem
mudar fontes/hashes ou executar testes. Valores anteriores preservados no JSON.

**Gates do autor0**: sem lint/typecheck/TSC/noEmit/test/build/JS/DB/npm/install/
probe/pack/audit/registry. Sem TMP, recursos de produto/children, subagentes,
supervisor, polling ou MCP midtask; cleanup não aplicável. Nenhum PID inventado.

Histórico QA: lint0warnings, G3 native1/exact7/zeroNew (**não TSC PASS**), preparo
exit0/16removed+16repaired, suite501/499PASS/2FAIL; receipt revogado, SQL/native0.
Esses resultados não aprovam este delta nem autorizam reutilizar outputs/receipt.
QA independente executará uma rodada sobre o novo lote Dev+Test FINAL. AC3 integral,
HIGH/G4/G5 permanecem pendentes. Pins/flags intactos; story Review, sem escrita de
story/plano/ledger/QA ou alteração de status pelo autor.

Memória consultada: **sim — contexto/FINALs/QA762/desenho§7; sem novo MCP**.
