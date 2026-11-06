# 012 — correções focais de tipos HTTP

**TYPE_FIX_CANDIDATE_FROZEN_PENDING_INDEPENDENT_NOEMIT.** Autoria de um delta
de uma linha e de receita TMP; findings não autoaprovados. Sem instalação,
checker, JS, emissão, testes, DI, HTTP, DB, gates raiz ou apply.

## FINALs consumidos, todos imutáveis

- Parent: manifesto `2583bb339a410d9a7fb7f59e4adad361d0f56af66e17675fc663e19e79bb19e8`;
  `evidence/012-http-test-fixes.json`, SHA
  `79b1867fdee2dec34f68d21e72b25939dbe4d3e13c58b2af20ff01b34783e5b8`.
- QA: `../qa/evidence/012-http-test-fixes-review.json`, SHA
  `9ca7aed503abbbb911aa837a0444d54f43f0710767c03427637276d1cf4d10f8`.
- Feedback independente: `evidence/012-http-overlay-type-admission.json`, SHA
  `80db650c12912eaeb446b6c859a92d13e2a117aaafa02d1beed399de7b4d8ab8`.
  Seu único noEmit observou native1/sete aceitos/quatro novos/zero TS2578 em
  49 fontes/1157 transitivos. **Não é resultado do candidato novo.**

Frente `nest-http-types-fix-author` registrada previamente pelo coordenador foi
conferida somente em leitura. Nenhuma escrita na coordenação, produção, QA,
históricos anteriores, stories, plano, manifests, locks ou exports do checkout.
Sem consulta a WIP setter/parent011/consumer014.

## TYPE012-HELPER-CLOSE-01 — delta mínimo

Somente `packages/tenancy/tests/support/nest-http-app.ts:490` futuro:

```diff
-        if (partial.listening) await bounded(adapter.close(), 'partial adapter close');
+        if (partial.listening) await bounded(Promise.resolve(adapter.close()), 'partial adapter close');
```

Normaliza a assinatura pública `Promise<unknown> | undefined` para a Promise
exigida por `bounded`, sem cast/any/non-null assertion ou alteração de flags.
A chamada continua dentro do `try`: um throw síncrono é capturado pelo mesmo
`catch`. Retorno `undefined` **não prova fechamento**. Permanecem intactas as
pós-condições `listening === false`, `address() === null`, listen já liquidado e
ausência de erros de cleanup antes de marcar `httpQuiescent`. Residual continua
bloqueando teardown Docker; partial cleanup e diagnóstico não foram removidos.

Todo o restante do helper é byte-identical ao parent. Os outros três targets,
incluindo a integração HTTP inteira, DI e21 negativos, também são byte-identical.

## TYPE012-EXPRESS-DECLARATIONS-01 — receita, ainda não validada

A receita completa no JSON reutiliza os dois manifests do feedback80db e
acrescenta **somente `@types/express: "5.0.6"` em `devDependencies` da raiz TMP**.
Não é runtime dependency, public peer ou instalação raiz. Pins anteriores de
Node26.13.0/TS7.0.2/RC5/pg e tipos8.23.1/Nest common/core/platform-express12.3.3/
reflect0.2.2/rxjs7.8.2/tipos Node26.6.6 permanecem iguais.

Metadata fornecida pelo coordenador, consulta read-only de **05/11/2026**:
`https://registry.npmjs.org/@types%2Fexpress/latest`, versão5.0.6,
`types: index.d.ts`, TypeScriptVersion5.2, MIT. Tarball, SRI e dependencies
fornecidos estão preservados no JSON, **não verificados por nova aquisição**.
Major5 para Express5.3.0 observado fundamenta a escolha; não prova compatibilidade.

Próximo executor: reconstruir snapshot integral congelado + overlay; manter
configs/negativos; usar HOME/cache/configs/env próprios e manifests completos,
começando sem node_modules/lock, com instalação normal `--engine-strict` e scripts
normais. Gerar lock legítimo incluindo os tipos transitivos; não editar lock
parcial, criar shim/declare-module, adicionar declarations especulativas ou copiar
vendor. Receita registra env, configs npm, manifests UTF-8 e argv completos.

**Instalação, novo lock/integrities e único noEmit independente: PENDING.**
Reutilizar coletor/classificador009 já congelado, sem novo parser/monitor.
Os quatro erros novos não receberam waiver; G3 exact7/native1 continua parcial,
não PASS. AC3 humano sem aceite; G4/G5 pendentes.

## Freeze reconstruível

Manifesto: `a48ff4fc4f0bfe9eb8e2d3e7b6b11f8082f099a8c921a6c4086c8d49ea5dc359`.

| Target futuro em `packages/tenancy/tests/` | SHA-256 |
| --- | --- |
| `nest-module.test.ts` — preservado | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` |
| `nest-http.integration.ts` — preservado | `44ff9585f30e145b45ed53c75257462e925ce99bde3e4068c70c057abdc399f0` |
| `nest-contract.types.ts` — preservado | `802daf18893d2f80cbb0647a722439e3cec8809cd92480076d37bf1169c93fd1` |
| `support/nest-http-app.ts` — uma linha | `07fb5c96f0392ad1521cf4cece5e7968bcdab9c6db6a394be679df1e258e2e80` |

[Evidência nova](evidence/012-http-type-fixes.json), SHA
`5882f921c29cb0024d4e8781c96fa816f51527de013dc34eff83084b156e9309`:
quatro fontes atuais, fontes parent UTF-8 exatas, hashes/manifests, diffs
contextuais e desde ausência, findings brutos reaproveitados, receita e limites.

## Execuções e cleanup

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Leituras/metadados e materialização Python | Dois findings novos comprovados; reutilizar FINALs/receita | exit0 |
| Patch TMP | Normalizar apenas retorno opcional público | Uma linha |
| Python de serialização/cleanup | Mesmo leitor SHA/UTF-8/difflib, sem checker ou subprocesso | exit0 |
| Conferência final de artefatos | Hashs/deltas/receita/preservação/ausência; não QA ou gate | exit0 |

Só o helper foi materializado no TMP `012-http-type-fix-t_ib5eqf`; removido após
preservar bytes e diffs. Ausência reconferida na mesma execução. Nenhum filho de
teste, Node/npm/TSC, PGID próprio, app/Pool ou recurso DB foi criado. PID do
serializador10304 confirmado ausente após seu término; grupo compartilhado
do harness não é owned nem foi sinalizado. Quatro targets reais continuam ausentes,
inclusive baseline do helper; nenhum apply. Sem subagente/MCP midtask/monitor.

**Memória consultada: sim — despacho, FINAL2583, QA9ca7 e feedback80db/receita/raw
reaproveitados; sem redescobrir ou reexecutar fases anteriores.**
