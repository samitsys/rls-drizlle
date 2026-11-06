# M4 — M3-01 fechado; mesclagem validada localmente

**PASS_SCOPED_LOCAL_MERGE. M3-01: CLOSED.** Uma rodada nova, motivada pelo finding
M3-01 e pelo delta de uma linha do coordenador. **972/972 testes PASS**; build
condicionado wrapper0. Não é TSC/G3 estrito, G4/G5 PASS, story Done ou suporte novo.

## Autoridade e delta

Target `/Users/satanare/dev/rls-drizzle`, branch `main`, sem commit. Os seis hashes
autorizados conferiram antes/depois; somente
`packages/tenancy/tests/installed-consumer.integration.ts` mudou desde M3:

- Antes: `7c0cbe4f5b2aadee7ff54053ab502dad8c3684505e2c95d1722e91c0f1d07f0b`.
- Depois: `349f7d6b0baea6100cb3ce776c3dc8b0e2ef8c101edf6bbd7c68e3aac1ce5159`.
- Em `main(argv)`: `assertEntryEnvironment();` → `assertInstalledEntryEnvironment();`.
  Export/alias e sua delegação incondicional preservados; nenhum guard relaxado.

Snapshot físico M3 reutilizado, dev16777233/ino110266209:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-m3-gd8yrhi5/snapshot`.
1221 inputs/9807 deps/três symlinks conferidos; sem recópia integral nem receipts/
outputs antigos. Overlay explícito de um arquivo, bytes iguais ao target.
Manifesto M3 imutável SHA256
`2d4337c87fd79c4f6b54b91b89a4824308288472645b62b9a59ee683bde622ad`.
Nova autoridade M4 SHA256
`ae3719f8f49f0f43186cc055affeccf9b163cc4d55587b815fc61308b0938bcc`.
Os três reports M3 posteriores ao snapshot são documentação target-only, fora do
grafo executável; seus hashes também ficaram intactos. Não são erro do produto.

## Rodada executada — 06/11/2026,03:05–03:06 UTC

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; npm11.20.0,
TS7.0.2/DrizzleRC.5. strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true e
skipLibCheck:false preservados; checker com72 entradas, assertGraph integral.

| Comando, uma vez cada | Resultado |
| --- | --- |
| `node --version` / `npm --version` | 0/0, versões exatas |
| `npm run lint` | **0**, zero warnings |
| `npm run typecheck` | **native1**, exatas7 Drizzle, zero locais/inesperados; WAIVER_APPLIED, **não TSC PASS** |
| `npm test` | **0**,972 pass/972; fail/cancel/skipped/todo0 |
| `npm run build` | **wrapper0**, full1/target1/emitter2;58 outputs/nomaps/bin0755 |
| `clean-output.mjs test` / `build` | 0/0, somente outputs próprios |

Pretest fresco67 outputs, full1/target1/emitter2/wrapper0. Em cada preparação
test/build, removed16+repaired16 com native1 e oracles aprovados. Emissão local
condicionada não transforma os sete erros em compilação verde.

O teste `installed launcher bootstrap regression is included in the unit flow`
passou dentro da suíte completa (5687,116375ms). A assertion literal e a ordem do
guard não foram alteradas pelo QA. **M3-01 fechado por evidência nova**, não por
inspeção isolada. Duração da suíte62823,22975ms; nenhum focal duplicado.
Nenhum finding novo.

## Cleanup e preservação

Runtime PID/PGID58973, childExit0/groupEmpty:true, signalnull, sem escalation ou
timeout. Process check final sem paths owned ativos. Sandboxes negativos exatos
`tenancy-009-negatives-jAamJW` e `tenancy-009-negatives-bO9zSK` ausentes.
Receipts frescos test/build arquivados e depois revogados, sem escrita manual;
evidência nativa e outputs preservados em arquivo antes de remover as saídas.
Snapshot sem `.checked*`, lease, dist/test-dist; HOME/cache/tmp privados removidos
sob identidade própria dev16777233/ino110281339.

Zero diferenças pós-execução nos inputs/deps/symlinks e seis hashes. Outputs
legados target, branch/HEAD/status/worktrees intactos antes destes três reports;
reports M3/manifesto anterior preservados. Sem Git mutante, commit/push, subagente,
autofix, consumer real, instalação, pack, PG/HTTP/doctor, website ou implementação ADR.
Probes sintéticos de launcher continuam somente no fluxo unitário existente.

Retenção explícita **sem autoridade runtime**: snapshot versionado acima; logs,
receipts revogados e outputs arquivados em
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-m4-cccpjgvb`
(dev16777233/ino110281338). Não se alega zero temporários. Inputs e arquivos de
origem não foram editados pelo QA; somente overlay próprio e três reports novos.

**Escopo encerrado:** seis arquivos conciliados mais validação local aprovada com
o residual conhecido de sete tipos explicitamente preservado. Nenhum gate adicional
ou feature futura é necessário para este veredito delimitado.

**Memória consultada: sim** — contexto/coletores M3 reaproveitados; sem nova pesquisa
de política, consumo de handoff ou empréstimo de PASS histórico. Uma execução por
finding+delta; zero retry sem mudança, falha própria ou retrabalho de prompt em M4.
