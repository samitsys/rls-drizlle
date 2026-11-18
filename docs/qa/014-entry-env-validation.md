# QA014 — ENV resolvido; tarball bloqueado antes de G5

**FAIL_PACK_CONTENT_MAPS_BEFORE_G5.** F014-ENTRY-01 resolvido no escopo:
**41/41 focais,571/571 completos** e entry npm real produziu relatório final válido.
Novo finding **F014-PACK-01 HIGH**: tarball contém44 `.map` proibidos pelo inspector.
Não há candidato aprovado, instalação ou diagnóstico G5 observado.

## Delta1386 e preservação

- [FINAL1386](../implementation/014-entry-env-fix.json) conferido pelo SHA completo
  recebido. Inversão dos edits recompõe exatamente os três baselines9148/3a322.
  Wrapper `dc36f4c8…191dac4`, entry `43dbfa02…4500c82`, unit `2d5fb276…9754413`.
  Support `0d9da752…10fd44` e009 intactos; sem reabrir contratos/10 grupos/coreSQL/Nest.
- Guard real extraído como export privado do teste, chamado pelo main; não é API
  do pacote. Cada alias exato de config é reobservado canônico, regular/nlink1 e
  vazio pelo reader bound original, byte-idêntico. Secrets continuam rejeitados.
- Seletores permanecem explícitos no filho, sem apagamento/fallback. Call-sites npm
  posteriores mantêm ENV/HOME/cache/configs próprios. E01/E02 exercitaram o wrapper
  real, filho herdado e guard real, incluindo aliases, links, arquivos inválidos e secrets.
- Recovery2d23 reutilizada, não repetida. Receipts pré-delta stale não autorizaram
  nada: ocorreram preparações frescas originais009 e verificação do build receipt.

## Execução encadeada — uma vez por comando

Exits reais e tempos externos em segundos:

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,100 | Identidade26.13.0 |
| npm absoluto `--version` | 0 | 0,277 | Identidade11.20.0 |
| Original009 prepare test | 0 | 6,026 | Código mudou; fullgraph fresco |
| Focal sob lease/verify/supervisor originais | 0 | 4,504 |41/41; feedback antes de full |
| `npm run lint` | 0 | 0,334 | Zero warnings/errors |
| `npm run typecheck` | **1** | 1,907 | Exatas7, zero inesperadas |
| `npm test`, pretest normal | 0 | 39,122 |571/571; runtime31,096s |
| `npm run build` original009 | 0 | 6,085 |88 outputs; exports verificados |
| `verifyReceipt` build original | 0 | 0,366 | Receipt/token frescos |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 4,104 | Entry executado; parar no bloqueio real |

Native checker/full1, emissor2, wrapper009 admitido sob waiver; flags estritos,
EOPT/skipLibCheck:false/fullgraph/16 controles009 preservados. Os23 negativos do
consumidor permanecem intactos, **NOT_RUN**, pois instalação não ocorreu.
**Não TSC PASS nem G3 integral PASS; G4/G5 sem waiver.** Sem skips/cancelamentos.
A segunda preparação test é o pretest obrigatório, não retry da suíte.

## F014-PACK-01 — artefato incompatível com sua admissão

O relatório wrapper-final tem `outcome:FAILED`, `primaryCode:IDENTITY_MISMATCH`,
apenas um comando: **npm pack original exit0**, PID66105. Todos os typechecks
instalados são `not-run/UPSTREAM_BLOCKED`;41 casos instalados NOT_RUN.

Análise read-only do tgz real, **sem extrair em disco nem reexecutar inspector**:
89 arquivos,44 `.map`; todos44 correspondem por hash ao build receipt admitido.
Exemplos: `package/dist/cli/argv.d.ts.map` e `package/dist/cli/argv.js.map`.
`package.json` empacotado mantém `files:["dist"]`. O guard real inalterado em
`tests/support/installed-consumer.ts:314` rejeita incondicionalmente `.map`.
[Witness](evidence/014-entry-env-pack-content-witness.json) vincula bytes, samples,
receipt e regra. O erro nativo não revela primeiro frame: não se afirma que maps
sejam a única violação possível, mas são uma incompatibilidade comprovada.

Correção delimitada: alinhar outputs publicáveis/authority/allowlist à política
existente; não contornar inspector, ocultar divergências ou executar tgz não admitido.
Não é diagnóstico instalado nem motivo para mudar pin/ampliar waiver.

Tarball real **não admitido**,53988 bytes, preservado com os reports em
`…/T/opencode/014-run-3OvfA5/retained/` e arquivado por hash na evidência:

- SHA-256: `8298a1684701291845fae27350769abcb236c1789988ed0c051667dbffd89811`
- SHA-512: `520bb00b815a6a2ccc023ecf12f3d0df3e790bd06e82e8bc0a738301dece4a2202860c7b45fc82dd8e36c31521973da5665709993ab125808bbf32d6f0258c0d`
- SRI: `sha512-UguwC4FaaizMAj7PEvPQ3z55C9Bugui8CnODAd7OSiIChgx7RfyC3Y42wxUhlz2lZlcJmTqxJYCLvzLW8CWMDQ==`

## Cleanup, limites e proveniência

-12 grupos collector/testes ausentes; supervisor original confirma grupo entry66103
  vazio. Sem escalation/timeout; command drain fechado. TMP/HOME/cache/configs do
  collector removidos na mesma execução; transient, control, marker e lease ausentes.
  Fixtures unit sem resíduos novos. **Resíduos temporários próprios0; uncertain:false.**
  Run/retained com tgz e relatórios, outputs009 e receipts ficam intencionalmente retidos.
- NOT_RUN: instalação/G5/23 negativos instalados, exemplo, PG/E2E/CLI/oracles014 e
  audit consumidor. Sem nova análise root audit651f/67eee ou grafos não instalados.
- Uma falha própria de parser: reader612d usava `lane.cases`; corrigido para
  `lane.caseResults` usando o mesmo raw. Nenhum gate/pack/consumidor repetido.
- [JSON](evidence/014-entry-env-validation.json), SHA-256
  `1a52b3ec8b6ef019cd5037cdb82c2d21258ec735234c5bb872ab969bf9ea2c13`.
  Raw único/hashado `014-entry-env-*`; sem cópia de inventários antigos.
- README/compat do coordenador continuam snapshots documentais569/3a322; links38
  já conferidos não certificam esta execução. QA não os alterou nem abriu frente docs.
- Memória consultada: **sim**;1386/3a322/2d23/9148/7e7f/612d/83aef reutilizados.
  Docs Node26 fs/test/child_process e npm11 reutilizadas, sem certificar patches.
  Node26.13.0/npm11.20.0, TS7.0.2, DrizzleRC.5 e pg8.23.1 intactos.
  Sem autofix/retry/subagentes, escrita de código/status/ledger/consumidor externo ou publicação/push/PR.
