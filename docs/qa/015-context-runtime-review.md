# QA Q4 — Story015: admissão do runtime contextual

Data: **05/11/2026**. Veredito: **BLOCKED**, com findings de compilação e lint.
**Não é `PASS_SCOPED_RUNTIME015`, G3 PASS, G4 PASS, G5 ou conclusão da story.**
Revisor independente; zero subagentes, remediações, alteração de story ou registro.

## Escopo e proveniência

Execução exclusivamente em:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.

- Manifesto `qa015-input-manifest.json`: SHA-256
  `cfe25d62d58f3cddcc5f5c6c556e3ddef7dcac54196c2694921ba44f1a305d42` confirmado.
- **810 inputs**, 9807 arquivos físicos de dependências e três symlinks internos;
  zero diferenças antes/depois. Dos inputs, 793 `worktree-final` e 17 overlays
  `frozen-D1-or-T2-not-later-D2-T3`. Nenhum acesso a D2/T3 ou à árvore de origem.
- Quinze hashes R e treze hashes T conferidos. A única divergência histórica T2 é
  `sql-executor.integration.ts`, legitimamente substituído pelo X1:
  `96ff2395df8414e42e57f3e00ee138b5092e60f4df55828467a9e2ddc1be0f33`.
- Wrapper contém `sql-context` e argv fixos `--case CONTEXT015`; HTTP mantém
  `--012-http-runtime-authorized`. Conferência estática, **não execução**.
- Lidos ADR0009 e desenho015 inteiros, story015, relatórios R/T/X1 e README.
  Snapshot sem `.git` é entrada física válida, não motivo para reconstruir grafo.

## Comandos executados — uma rodada

PATH prefixado por `/Users/satanare/.nvm/versions/node/v26.13.0/bin`;
`TMPDIR` dirigido ao temp aprovado; ambiente e `.npmrc` preservados, sem install.

| Comando | Exit | Resultado |
| --- | ---: | --- |
| `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node --version` | 0 | `v26.13.0` |
| `npm --version` | 0 | `11.20.0` |
| `npm run lint` | **1** | **9 warnings**, `--deny-warnings` intacto |
| `npm run typecheck` | **1** | Native checker **1**, 7 tuplas aceitas **+ 6 locais**, `admission=BLOCKED` |

TypeScript7.0.2 nativo darwin-arm64, oxlint1.91.0, Drizzle1.0.0-rc.5,
pg/@types/pg8.23.1 e Nest12.3.3. `strict:true`, EOPT:true,
`skipLibCheck:false`, `noEmit:true`, `noEmitOnError:true` conferidos no `showConfig`.
Grafo completo:1189 arquivos. Classificação pelo helper existente
`type-diagnostics.mjs`, preservando mensagens, locais e multiconjunto integral.
As sete tuplas upstream são exatamente as aceitas, mas **o conjunto total de13
não é admitido**. Não houve nova execução do compiler para analisar resultados.

## Findings em lote

Paths abaixo relativos a `packages/tenancy/`; todos os locais são do manifesto,
não de versões futuras. Fixes são orientações mínimas **não aplicadas/não testadas**.

| ID / severidade | Owner | Path:linha:coluna / erro | Fix mínimo proposto |
| --- | --- | --- | --- |
| Q4-TYPE-01 / HIGH | T | `tests/nest-http.integration.ts:309:50`, TS7022 em `works` | Capturar contador com anotação explícita `number`/const separado; preservar asserts acquire/work antes/depois. |
| Q4-TYPE-02 / HIGH | I | `tests/installed-consumer.integration.ts:467:52`, TS2345 | Separar `K-BIN` dos casos `CliFacts` antes de chamar `observed`, mantendo narrowing discriminado e correlação de processo, sem cast permissivo. |
| Q4-TYPE-03 / HIGH | I | `tests/package-content.test.ts:828:111`, `829:111`, `830:107`, três TS2339 | Capturar `observations.value` em const após os guards `kind==='observed'`, antes das closures; manter os negativos. |
| Q4-TYPE-04 / HIGH | I | `tests/support/installed-consumer.ts:1200:3`, TS2322 | Construir cada variante `CaseResult` pelo discriminante literal/constructor tipado; não afirmar por cast que união não correlacionada é variante validada. |
| Q4-LINT-01 / MEDIUM | T | `tests/support/context-fixture.ts:156:25`, `157:28`, `eslint(no-unsafe-finally)` | Extrair fechamento/espera do Pool para helper fora do finally; manter primary/poolCleanupError separados, timeout e veto de remoção quando houver residual. |
| Q4-LINT-02 / MEDIUM | T | `tests/context-runtime.test.ts:79:62`, `273:20`, `unicorn(no-new-array)`; `tests/support/nest-http-app.ts:627:45`, `unicorn(no-useless-spread)` | Criar array esparso por `length=1`, **não** por Array.from/undefined denso; passar o Set diretamente a `Promise.allSettled`. Preservar contraprova de holes e drain. |
| Q4-LINT-03 / MEDIUM | I | `tests/installed-consumer.integration.ts:43:110`, `tests/support/installed-consumer.ts:351:75`, `eslint(no-control-regex)`; mesmo helper `1846:104`, `2071:103`, `eslint(no-unsafe-finally)` | Validar control bytes sem regex proibida; preservar semântica octal. Transportar falhas primary/cleanup explicitamente, sem throw de finally substituindo primário e sem relaxar veto de recursos incertos. |

Não houve diagnóstico adicional em source R ou D nesta checagem; isso **não**
aprova runtime, inferência inteira ou ausência de defeitos. Findings I bloqueiam o
grafo integrado mesmo quando referentes à entrega017/baseline014; não excluí-los.
Warnings não têm waiver. Sugestão automática do linter para supressão **não aplicada**.

## Parada, pendências e limites

Primeiro gargalo de admissão atingido. **Não executados** `npm test`, `npm run build`,
`run-tests.mjs sql-context`, `npm run test:http`, `npm run test:consumer` ou exemplo.
Não houve receipt de emissão/runtime, tarball, negativos removidos/reparados ou
queries de negócio. G5 não foi tentado: **não classificado como BLOCKED por
upstream instalado**. É simplesmente não executado, subordinado ao gate015.

AC1–8 e regressão pertinente permanecem pendentes. SQL015 ainda exige14 markers,
quatro fixtures, roles/oracles, PIDs/reuse/LOCAL rollback/discard distintos,
CRUD/raw/prepared/relations, snapshots, setup parcial e concorrência causal.
HTTP legado/contextual, dois apps e cleanup também não foram atestados.
SQL full legado permanece fora desta execução; nenhum exit/obrigação011 foi
alterado ou considerado aprovado. Não há PASS herdado de Q1/Q3 ou ABI.
Nenhuma afirmação de cancelamento SQL a partir de sinais/HTTP.

## Preservação e cleanup

Logs completos stdout/stderr, manifesto de hashes antes/depois e registro original
do checker retidos intencionalmente em:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-q4-77js4il3`.
O JSON raw deste relatório é limitado a diagnósticos/locais/metadados e referencia
os logs integrais por SHA-256; não houve filtro na execução/coleta do compiler.
Sem DSN, credenciais ou dump de ambiente nos registros.

- Única saída gerada no snapshot: `.checked-typecheck.json`, copiada byte a byte
  para `checked-typecheck.original.json` antes de remover a saída própria.
- Zero inputs/dependências/symlinks alterados; nenhuma restauração necessária.
- Sem `.checked-*`, `dist` ou `.test-dist` restantes; nenhum processo com o path
  exato do snapshot na verificação read-only `ps` (exit0).
- Zero containers/networks/Pool/HTTP/filhos runtime criados; não existem IDs owned
  para remover/verificar no Docker. Não foi feito prune/listagem/cleanup alheio.
- Snapshot de entrada do coordenador e logs retidos: **não se afirma zero temps**.

## Registro de execuções

1. Integridade/proveniência/versões: motivo novo, admissão do freeze Q4.
2. Lint e typecheck: uma execução de cada, gate independente solicitado.
3. Leitura dos resultados/finding e integridade final: análise sem replay.
4. Preservação/cleanup e estes três reports: entrega do primeiro bloqueio.

Repetições de gate: zero; remediações: zero; agentes: zero. Falhas próprias de
leitura: `RTK.md` ausente e Constitution não incluída no snapshot físico; não são
findings de produto nem motivo de replay/acesso à origem. Nenhum último gate
verde inventado. Transições de story continuam responsabilidade do coordenador.

**Memória consultada: sim** — briefing, handoffs apenas listados e busca dirigida;
reaproveitados contexto ADR0008, waiver exato/nativo não zero e separação G4/G5.
Nenhum handoff alheio consumido, página durável escrita ou histórico usado como PASS.
