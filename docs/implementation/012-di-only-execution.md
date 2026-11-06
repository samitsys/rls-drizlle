# 012 — execução focal DI-only das candidatas reais

**DI_ONLY29_NATIVE_ZERO_CLEAN_NOT_QA — 29/29 casos, runtime native0.** Story012
continua **Draft**; nenhum apply, QA-C, G4/G5, HTTP/E2E, consumidor instalado ou
suporte Nest declarado. Executor distinto dos autores; não é aprovação da entrega.

## Inputs e fronteira

- Produção012: `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`.
- Test012 v2: `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`.
- Produção011 PARENT: `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`. Não incorpora observer/HIGH active-client; rebase obrigatório antes da entrega SQL. AC3 humano não aceito.
- Snapshot físico completo: todos os src/tests/scripts/configs/fixtures atuais + 13 fontes candidatas. HTTP somente no checker; 21 negativos012 e 16 controles009 preservados.
- Dependências reais adquiridas somente no TMP: Node26.13.0, TS7.0.2, Nest common/core12.3.3, reflect0.2.2, rxjs7.8.2, DrizzleRC.5, pg/types8.23.1, tipos Node26.6.6. Instalação engine-strict/scripts normais, lock com resolved/integrity; sem platform-express ou alteração de exports.

## Resultado

- Admission: `WAIVER_APPLIED`; checker integral **1**, checker alvo **1**, emissor
  **2**, wrapper **0**. Exatamente sete tuplas completas aceitas por fase, zero
  novos/TS2578. Grafo integral: **45 fontes / 1.134 arquivos transitivos**; alvo e
  emissor: **42 fontes / 1.131 transitivos**, conforme exclusão original das fixtures
  `.types.ts` apenas da emissão. **42 artefatos** completos, frescos e admitidos.
- Controles009 inalterados: **16 remoções** produziram os erros literais esperados;
  **16 reparos** produziram TS2578 esperados. Ambos native1, com as sete tuplas
  upstream preservadas. Os 21 negativos012 permanecem no checker integral.
- Native1 nunca significa tsc PASS; G3 parcial, G4/G5 sem waiver.
- Runtime: **29 tests, 29 pass, 0 fail/cancelled/skipped/todo**, em
  **278,591792 ms** reportados pelo Node. Todos os 29 IDs confrontados ao raw `spec`.
- Somente `node --test <ownpkg>/.test-dist/tests/nest-module.test.js`, sob
  `leaseAsync`, com `verifyReceipt` imediatamente antes/depois. Inputs, outputs e
  recibo byte-equivalentes nos dois pontos; grupo próprio terminou sem sinal,
  timeout, escalada ou resgate. Nenhuma outra suite runtime foi executada.
- Pool pg real inerte: assertions de connect/acquire/error/total/waiting zero, antes do end pelo owner; ownerEnds=1 e ended=true exigidos pelos testes. Sem spy de métodos nem telemetria por Pool exportada.
- Unix paths são novos diretórios sob TMP próprio, sem servidor/socket PostgreSQL.
  Contexts retornados foram fechados pelas fixtures. Nos bootstraps parciais sem
  referência retornada, não se inventa `app.close()`: o filho/grupo foi delimitado
  e comprovadamente encerrado/reaped. Nenhuma query ou transaction ativa autorizada.

## Ledger de execuções

| Execução | Motivo | Exit |
| --- | --- | --- |
| node-version | Nova candidata / primeira execução; sem repetição de probe ou gates raiz | 0 |
| npm-version | Nova candidata / primeira execução; sem repetição de probe ou gates raiz | 0 |
| normal-isolated-npm-install | Nova candidata / primeira execução; sem repetição de probe ou gates raiz | 0 |
| pipeline009-prepare-test | Nova candidata / primeira execução; sem repetição de probe ou gates raiz | 0 |
| focal29-runtime | Nova candidata / primeira execução; sem repetição de probe ou gates raiz | 0 |
| Coleta externa inicial | **Falha própria**: parser de resumo esperava TAP, recebeu `spec`; runtime já era0 | 1 |
| Reconciliação de metadata | **Falha própria**, resolvida somente a partir do raw; sem rerun de checker/runtime | 0 |

## Finding de coleta — resolvido, sem mudança de candidata

`EXECUTOR_COLLECTION_FORMAT`: o coletor procurava `# tests 29`; o Node26 emitiu
`ℹ tests 29` e 29 linhas `✔`. A falha de bookkeeping ocorreu **depois** do runtime0,
da segunda validação do recibo e da liberação da lease. Histórico BLOCKED/traceback/
script original preservados em `collectionHistory`, sem reclassificar exits nativos.
Reconciliação usou exclusivamente o raw existente: sete contagens, 29 IDs, igualdade
de inputs/outputs/recibo e cleanup já concluído. Nenhum defeito de produção inferido;
nenhuma emissão, teste, instalação ou gate reexecutado para ajustar o registro.

## Evidência e cleanup

- JSON: `docs/implementation/evidence/012-di-only-execution.json`. Preserva bytes UTF-8 das fontes/scripts/configs e artefatos, manifest/lock/SRI, comandos/UTC/raw/exits, recibos/inventários antes/depois e PIDs/PGIDs conhecidos.
- Cleanup completed: `true`; TMP/node_modules/cache/Unix paths removidos por ownership
  em **2026-11-05T01:24:43.698Z**, antes da reconciliação documental. **15 PIDs e
  14 PGIDs conhecidos** ausentes, sem processos/listeners/pools próprios residuais;
  contagens não representam todo subprocesso efêmero. Resgate forçado: `false`.
- Sem source/test fix, mudanças nos verifiers, novos gates, subagentes ou remotos. Nenhuma aprovação da própria entrega.

Memória consultada: **sim** — resumo delegado, FINALs e adendo PO reaproveitados; consulta MCP read-only exigida pelas instruções superiores, sem escrita/handoff.
