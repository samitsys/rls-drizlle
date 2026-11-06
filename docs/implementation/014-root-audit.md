# 014 — Primeira consulta npm audit do root congelado

**ROOT_AUDIT_CLEAN_SCOPED_NOT_CANDIDATE_APPROVAL**, 05/11/2026.
Uma chamada autorizada, **native exit0**, zero advisories reportados em todas as
severidades; JSON válido, stderr vazio e POST público200 observado. Evidência parcial
do AC5, **não QA, candidato instalado, tgz, G5 ou aprovação jurídica**.

## Consulta e binding

Frente `local-candidate-root-audit`; contrato
[`014-local-candidate-execution-design.md`, §7](014-local-candidate-execution-design.md#7-cli-instalada-e-supply-chain).
Raw stdout/stderr, argv, timestamps, identity, ambiente fechado e hashes completos
estão no [JSON](evidence/014-root-audit.json).

```text
cwd: /Users/satanare/dev/rls-drizzle
argv: /Users/satanare/.nvm/versions/node/v26.13.0/bin/node /Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js audit --json
UTC: 2026-11-05T20:44:57.144323Z → 2026-11-05T20:44:58.181153Z
Node: v26.13.0; npm: 11.20.0; native exit: 0
stdout: 363 bytes; stderr: 0 bytes; timeout: false
```

Registry explícito `https://registry.npmjs.org/`; HOME/cache/TMP/userconfig/
globalconfig próprios, inicialmente vazios; nenhuma variável/credencial herdada.
`fetch-retries=0`, nenhum retry manual, omit vazio. Config local conferida somente
para as chaves públicas `engine-strict=true` e `save-exact=true`.
O log próprio registra POST200 de `/-/npm/v1/security/advisories/bulk`, 505ms.
Nenhum token/config pessoal ou debug log completo foi exposto como deliverable.

| Input | SHA-256 antes = depois |
| --- | --- |
| `package.json` | `e86e731de67509cb4a6e9293e90fa73d6970618cc5d59a5a60750c95fcd4f3c1` |
| `packages/tenancy/package.json` | `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a` |
| `package-lock.json` | `9d6fc2add05cb14ecfa91003de637ede54e39669e23a8b1571a34c80535d05a3` |
| `node_modules/.package-lock.json` | `2bde9310c5238d66ed46dd911bf64209fb775092cc97360b5c1e7da435db1e92` |
| Grafo de declarações + entradas externas | `ed28dc1c8d9c3fa951dd9083cbe42d95138353c1ec9e0d28a89a8a3b7d1436ea` |
| Dependências físicas, 9810 entradas | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |

Reutilizadas as receitas de hashing012. Os 126 manifests instalados conferem com
inventário22 + delta104 (`d3d5ac86…54413f`); as 163 entradas externas do lock seguem
idênticas à012. A mudança de lock foi metadata do workspace, não nova dependência.
Hash de bytes não é reinvestigação jurídica nem execução dos pacotes.

## Resultado e triagem factual

`auditReportVersion:2`, `vulnerabilities:{}`; info/low/moderate/high/critical/total
**todos0**. Nenhum advisory retornado para classificar individualmente; nenhuma
severidade foi reduzida, false positive presumido ou exceção de risco concedida.
Não houve erro de consulta/parser tratado como clean.

Metadata npm preservada literalmente: `prod:3, dev:163, optional:40, peer:0,
peerOptional:0, total:165`. Não somar categorias nem confundir esse total com os
126 pacotes externos físicos ou 163 registros externos do lock.

O root contém tooling DEV; Drizzle/pg/types são peers required e common/core/
reflect/rxjs são peers runtime opcionais e DEV locais. Platform-express/tipos
Express são DEV de testes. A flag `dev:true` não elimina possível papel runtime
no consumidor. Este grafo conhecido não prova reachability/exploitability.

**Clean limita-se ao snapshot root e à resposta consultada.** Cada grafo instalado
distinto core/Nest/exemplo continua exigindo sua própria consulta sob despacho;
não houve pack, consumidor ou artifact digest nesta frente. Advisory relevante
aberto bloqueará candidato aprovado; nenhum aceite humano foi simulado.

SEC014-01 tem somente a parcela root consultada. LIC014/LTR014 e gaps anteriores
Drizzle/oxlint/TypeScript permanecem intactos; não houve download ou nova análise
de licenças. `private:true`/`UNLICENSED` e decisão humana futura de publicação
permanecem. Audit não resolve os dois erros de tipos/quatro de lint informados
pelo coordenador, não reexecuta gates e não amplia waiver.

## Execuções e cleanup

A0: contrato/schema/baseline. A1: **falha própria** no seletor de configuração,
que omitiu `save-exact=true`; parou **antes de criar TMP ou executar npm/audit**.
Correção por leitura das chaves públicas, não retry de consulta. A2: identities,
único audit e preservação. A3: raw/triagem/records. A4: selagem e cleanup own.
Nenhum retrabalho de prompt, novo install/ci, fix/override, pack/build/gate,
DB/HTTP de produto, subagente, polling, mudança de source/status ou escrita remota.

Raw stdout/stderr arquivados no JSON antes de remover o TMP próprio, identificado
por device/inode/uid. O grupo17242 foi aguardado e estava vazio. Cleanup final
por ownership e confirmação de ausência constam no JSON; somente estes dois
records são retidos. Nenhum output/receipt dos gates foi lido ou alterado.

Memória consultada: **sim** — FINALs do coordenador, inventário22, delta104 e
triagem anterior reaproveitados; zero MCP novo nesta continuação, sem página ou
handoff rotineiro. Parada após consulta única, triagem e cleanup.
