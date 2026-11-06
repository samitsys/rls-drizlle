# QA11 — F8: fronteira de ambiente e alias CLI

**Veredito: FAIL — primeira baseline positiva do bootstrap unitário.**
**QA10-RUNNER-01 permanece OPEN_VALIDATION_BLOCKED. G5 NÃO EXECUTADO.**
Data local05/11/2026; comandos06/11/2026 UTC,00:35–00:38.

## Input e escopo

Validações somente no snapshot
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.
Manifesto `qa017-entry-environment-fixes-input-manifest.json`, SHA-256
`945c07bdac967b527dd465cc5fc54f34d2ece03dc78abbb05128c552a40a31ac`.

812 inputs: mesmos paths QA10, delta exato de cinco overlays (quatro F8 source/test
e uma story documental do coordenador).9807 deps físicas/três symlinks internos
intactos antes/depois. D2/T3/F4 mantido; nenhum transitivo omitido, pin/config alterado
ou manifesto histórico usado para admitir bytes novos. Outputs/receipts QA10 ausentes
antes de iniciar. Report F8 fechado lido/arquivado e SHA conferido:
`d6745c6a3c6b644a2063f291ab80e9f64fbc04c8a03b11642c5b09e2f0064243`.
Reports QA10 fechados reconciliados; instrumentação QA10/Q9/Q8 reutilizada com a
correção de ownership. Sem origem014, handoff ou investigação de outra frente.

## Gates reais — uma execução de cada

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, bin primeiro
no PATH. Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5. Grafo completo72 entradas,
1189 arquivos; strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true,
skipLibCheck:false. Nenhuma supressão, shim, driver ou install no root.

| Comando | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1/exatas7 aceitas/zero locais; **não TSC/G3 PASS** |
| `npm test` | **1** | **960 testes:959 PASS/1 FAIL**, cancel/skipped/todo0 |
| `node packages/tenancy/scripts/clean-output.mjs test` | 0 | Após arquivo das evidências |
| `npm run build` | — | **NÃO EXECUTADO**, bloqueado pela suíte |
| `npm run test:consumer` | — | **NÃO EXECUTADO**, bloqueado pela suíte |

Pretest fresco ADR0006/0007: full checker1/target1/emitter2, wrapper0,
WAIVER_APPLIED,67 arquivos.16 controles removed e16 repaired, cada modo native1,
oracles esperados. Isso autoriza apenas a emissão local condicionada executada,
não strictcompile PASS, build distribuível ou G5.
Token da preparação test: `0ed8f95d-cebf-432e-b275-f2d7710c02c2`.
O próprio `run-tests` revogou o receipt após a falha; checked-last e outputs foram
arquivados. Receipt ausente não foi reconstruído, copiado de outra rodada ou forjado.

## Finding QA11-BOOTSTRAP-01 / HIGH

**Owner:** I/@dev, F8 bootstrap/contrato de ambiente do entry.
**Paths mínimos:**
- `packages/tenancy/scripts/installed-launcher.test.mjs:108–110,143,213`;
- `packages/tenancy/tests/installed-consumer.integration.ts:707–721`;
- bridge `packages/tenancy/tests/tooling.test.ts:26–89` (propagação correta da falha).

**Expected:** a primeira baseline direta válida passa pelo wrapper e pelo guard
real importado de `.test-dist`, child status0, antes de qualquer negativo.
**Actual:** child status **42**, esperado0; probe externo status1; bridge FAIL.
A suíte pai terminou o lote sem filtro:959 PASS/1 FAIL,960 totais observados.

Trecho do mesmo raw:

```text
✖ installed launcher bootstrap regression is included in the unit flow (209.865584ms)
✖ installed launcher bootstrap: real npm lifecycle, direct invocation and closed guards (157.7075ms)
42 !== 0
.../tenancy-017-launcher-x6vlWB/probe.mjs:29:84
at accepted (.../scripts/installed-launcher.test.mjs:143:45)
at TestContext.<anonymous> (.../scripts/installed-launcher.test.mjs:213:5)
```

Contagens distintas: **pai960/959/1**; agregador stdlib interno **1/0/1**, duração
160,475542ms. O interno é um teste agregador, não uma contagem de probes negativos.

A primeira chamada a `accepted(await invoke())` falhou. O wrapper já retornara e
seus asserts de PATH/chaves haviam passado antes de lançar o child com env omitido.
O import do guard real fica fora do catch de rejeição; exit42 não é tratado como
sucesso, módulo ausente, crash ou spawn error. **Não se declara qual predicado do
guard falhou:** o probe faz assert de status com apenas `child.stderr`, antes de
analisar `child.stdout`; os eventos/mensagem fechada do child não chegam ao raw pai.
Não há evidência suficiente para culpar uma chave específica, HOME/TMPDIR ou UID.
Não foi feito replay/probe/patch para localizar ou fazer passar a condição.

**Fix mínimo solicitado, não aplicado:** compatibilizar a baseline positiva e o
guard real preservando as checagens de segurança, e preservar o stdout fechado do
child na falha para localizar o predicado. Validar baseline antes dos negativos.
Não remover asserts, afrouxar guard, simular proof ou chamar runtime diretamente.
É falha da regressão/fronteira do runner, **não bug RLS demonstrado**.

### Alcance real da regressão e status QA10

Baselines npm consumer/example da fixture, baseline extra/entry isolado,
negativos F8/F7 e Node copiado **não foram alcançados nesta rodada**. Nenhum crash
foi aceito como rejeição válida. Não se emprestam os resultados do Node copy QA10.
O guard real emitido foi invocado pela baseline, mas rejeitou o ambiente; main,
parseEntry/LaunchProof e candidato instalado não executaram.

QA10-RUNNER-01 permanece **aberto, validação bloqueada**: a reconstrução F8 é visível
no source, mas a regressão não está verde e a cadeia pública não foi autorizada
a executar. O fechamento histórico de Q9/PATH continua somente no escopo QA10,
sem aprovação nova do bootstrap completo F8 ou do pacote.

## Alias CLI — revisão estática solicitada

`tests/support/installed-consumer.ts:2242–2250` projeta `negatives:NOT_APPLICABLE`
**apenas** no alias CLI quando `found.status === 'PASS'`. Spread preserva
typecheck/build/install ordinals/status; installationScope segue o dono Nest/example.
O gate dono não é alterado e, se bloqueado, o alias conserva negatives/reasons.

Validator `installed-consumer.integration.ts:550–608` ainda exige no dono Nest
baseline/build limpos,23 legados+11 contextuais removed/repaired, ordinals/processes,
hash/restauração e diagnósticos esperados. CLI continua alias, não nova instalação.
**Conclusão: compatibilidade estática do delta; nenhuma prova instalada ou gate
PASS observado.** Não se criou report sintético nem se executou ramo G5 verde.

## Fases não executadas

Build, consumer público, lease/LaunchProof/PackAuthority instalado, pack, install/ci,
core-only/Nest G5,23+11 negativos instalados, emissão/runtime/DI/HTTP/SQL/CLI2 e
example: **NOT_RUN**. TgZ SHA256/SHA512/SRI, lock, closure instalada, compiler ordinal,
native G5 exit e diagnósticos G5 são **não observados**, não zero/sem erros.
Sete diagnósticos G3 não antecipam resultado G5 nem autorizam waiver de consumidor.

SQL/HTTP source015, Q7 PG e capturaQ3 não foram repetidos. Lacuna I2 do segundo/
último setter instalado permanece aberta; sem inferência de AC4 completo, storyDone,
G4 full, suporte geral ou publicação.

## Cleanup e retenção

- Arquivados logs integrais, config/listFiles/diagnósticos, checked-last e67 outputs
  de pretest antes de limpar. Receipt revogado automaticamente pelo runner.
- Fixture exata indicada no raw `tenancy-017-launcher-x6vlWB` ausente; helper passa
  pela conferência marker/dev/ino/árvore/grupos antes do delete. Nenhuma falha de
  cleanup/aggregate registrada. QA só confirmou ausência desse path, sem deletá-lo
  externamente nem adotar diretórios por nome/diferença.
- Sandbox negativo exato `tenancy-009-negatives-xBxoZa` ausente.
- Supervisor unit PID/PGID56003: childExit1/groupEmpty:true, sem signal/spawnError/
  timeout/escalation. Bridge exige fechamento dos seus grupos/streams; IDs internos
  não foram exportados no raw pai. `ps` posterior exit0 e sem paths owned ativos.
- Clean-output test0; sem `.checked*`, lease, `.test-dist` ou `dist`. Não houve
  build/consumer HOME/cache/transient/control ou cinco slots PG adquiridos.
  Nenhum Pool/listener/container/network instalado, Docker probe/prune, kill por
  regex ou adoção de recurso alheio. Nenhuma incerteza foi apagada especulativamente.
-812 inputs/9807 deps/três symlinks e22 reports históricos/controle intactos após.

**Retidos explicitamente:** snapshot e
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-qa11-vjvgoy4i`
com logs e cópias emitidas para evidência/remediação. Não autorizam runtime futuro;
não se afirma zero temporários.

## Execuções, motivo e parada

Rodada única por QA10-RUNNER-01/delta F8: (1) input/versões; (2) lint/types;
(3) suíte integrada/pretest; (4) análise dos mesmos raws e revisão estática alias;
(5) arquivo/cleanup/integridade. Parada no primeiro gargalo causal após lote completo.
Zero retry, autofix, subagente, falha própria de instrumentação ou retrabalho de
prompt. Source/configs/stories/registro/reports históricos intocados.

**Memória consultada: sim** — QA10/F8 e coletores QA10/Q9/Q8 corrigidos reaproveitados;
nenhum handoff consumido ou investigação de outra frente.
