# M3 — QA local da mesclagem M2

**Veredito: FAIL.** Uma rodada local do código composto: **971/972 testes PASS,
1 FAIL**. Sem autofix ou retry. Build condicionado **NOT_RUN** após a falha unitária.
Não é conclusão de produto017 nem avaliação G5/ADR0009.

## Input e escopo

Target `/Users/satanare/dev/rls-drizzle`, branch `main`. `main` não é subdiretório:
a ambiguidade do despacho foi corrigida e classificada como **retrabalho de prompt**,
sem gates anteriores. Lido o relatório M2, SHA256
`f00cb0f6ee68c11f1977e24b1c72da580ebc7ac64959e8b287ec6dc9778f7369`.
Os seis hashes finais autorizados conferiram antes/depois, sem writer concorrente.
AGENTS/ADRs preservados; implementação experimental futura não foi exigida.

Snapshot físico exclusivo, sem outputs/receipts históricos:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-m3-gd8yrhi5/snapshot`.
1221 inputs,9807 arquivos físicos de dependências e três symlinks internos
recriados/revalidados. Receita: tracked+untracked exclude-standard para o grafo da
biblioteca, scripts, fixtures, exemplos e docs; framework/website irrelevantes fora;
sem seguir `.env`, secrets, outputs ou dependências externas por symlink.
Manifesto completo retido: `input-manifest.json`, SHA256
`2d4337c87fd79c4f6b54b91b89a4824308288472645b62b9a59ee683bde622ad`.

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, npm11.20.0,
TS7.0.2/Drizzle1.0.0-rc.5. Flags efetivas strict/EOPT/noUncheckedIndexedAccess/
noEmitOnError:true, skipLibCheck:false. Checker com72 entradas; nenhum transitivo
resolvido excluído (assertGraph do pipeline). Nenhuma instalação ou mudança de pin.

| Execução, uma vez cada | Resultado |
| --- | --- |
| `node --version`, `npm --version` | 0/0; versões exatas |
| `npm run lint` | **0**, zero warnings |
| `npm run typecheck` | **native1**, sete tuplas Drizzle exatas, zero inesperados; WAIVER_APPLIED, **não TSC/G3 PASS** |
| `npm test` | **1**;972 testes,971 pass,1 fail; cancel/skipped/todo0 |
| `npm run build` | **NOT_RUN**, condicionado aos units verdes |
| `node packages/tenancy/scripts/clean-output.mjs test` | **0**, cleanup próprio |

Pretest fresco: full1/target1/emitter2, wrapper0,67 outputs; controles removed16 e
repaired16, native1 em ambos. Token
`b31abc74-c511-4dcd-bcd6-8073c9fb69cf`. Não se executou JavaScript de receipt histórico.
Suíte integral pelo pipeline/supervisor atuais, duração49866,770708ms; nenhum focal
F9/bootstrap separado foi repetido. Resultados anteriores QA14 não foram herdados.

## M3-01 — regressão unitária de integração: assertion textual desatualizada

**Severidade: HIGH para o gate local; owner: autor da conciliação M2/test tooling.**
Teste externo: `packages/tenancy/tests/tooling.test.ts`,
`installed launcher bootstrap regression is included in the unit flow`.
Falha interna: `packages/tenancy/scripts/installed-launcher.test.mjs:213`:

```text
assert.ok(mainSource.indexOf('assertInstalledEntryEnvironment();') >= 0)
actual: false; expected: true
```

O teste extrai somente o corpo de `async function main(`. A composição em
`packages/tenancy/tests/installed-consumer.integration.ts:736` chama
`assertEntryEnvironment();`; esse export delega **incondicionalmente** para
`assertInstalledEntryEnvironment();` nas linhas684–685. A chamada exigida literalmente
não está dentro do recorte `mainSource`. A assertion seguinte na linha214 também
depende desse spelling para verificar a ordem anterior a `parseEntry(argv)`.

Expected: a contraprova de entry guard/ordem reconhece o contrato composto e o
bootstrap unitário completa sem falha. Actual: native1 no subteste antes da criação
da fixture bootstrap (linha216); o wrapper unitário propaga1. Não é evidência de
bypass ou falha de isolamento em runtime, nem falha dos sete tipos upstream.
É uma inconsistência real e reproduzida do teste de integração dos arquivos, não
um metadado documental cosmético nem motivo para implementar ADR0009.

**Correção mínima solicitada, não aplicada:** alinhar as assertions de presença e
ordem ao entry público realmente chamado, preservando também prova da delegação
incondicional ao guard fechado. Alternativamente preservar o spelling direto sem
perder o export/guard. Não remover a contraprova ou relaxar o ambiente.
Responsabilidade causal entre os seis M2: `tests/installed-consumer.integration.ts`;
contraparte preservada: `scripts/installed-launcher.test.mjs:211–214`.
Nenhum outro finding foi observado. Não se afirma que o restante desse bootstrap
passaria depois da correção: ele parou na primeira assertion.

## Cleanup, integridade e parada

Supervisor runtime PID/PGID39499: childExit1, groupEmpty:true, signalnull, sem
timeout/escalation. Inspeção final de processos: nenhum path owned ativo.
Sandbox negativo exato `tenancy-009-negatives-zgysSc` já removido pelo helper.
Evidências/preparação e67 outputs arquivados antes da remoção. O supervisor revogou
o receipt test fresco ao falhar; nenhum receipt foi refeito para cleanup.
Ressalva de coleta: o campo genérico `receiptsArchivedBeforeRevocation:true` no
`result.json` não se aplica ao receipt já revogado pelo supervisor. O que foi
arquivado neste caminho é a preparação nativa e os outputs; não se alega cópia
retida do receipt removido. Correção de análise do mesmo raw, sem rerun/finding novo.
`clean-output test` removeu apenas a saída própria. Snapshot sem `.checked*`, lease,
dist ou test-dist; HOME/cache/tmp privados removidos sob identidade dev/ino própria.

Depois da execução: zero diferenças nos1221 inputs/9807 deps/três symlinks e seis
hashes autorizados; outputs antigos do target intactos; branch/HEAD/status/worktrees
iguais ao baseline antes de escrever estes três reports. Origem e backup M2 intocados.
Nenhum DB/container criado, nenhuma lane consumer/G5/pack/install/PG/HTTP ou
publicação executada. Sem Git mutante, commit/push, alteração de source ou lifecycle.

Retidos explicitamente para diagnóstico **sem autoridade de runtime**: snapshot,
logs nativos, manifesto, preparação e cópia dos outputs em
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-m3-gd8yrhi5`.
Root dev16777233/ino110266208; snapshot dev16777233/ino110266209. Não se afirma zero
temporários: a retenção é deliberada, sem receipts/leases executáveis.

Uma rodada por **código novo conciliado M2**. Parada após finding unitário real;
nenhum replay, autofix, subagente ou pesquisa nova de política. Não há G5 PASS,
story Done ou suporte experimental novo. O próximo passo é corrigir M3-01 pelo
autor, não reexecutar este mesmo input ou desenvolver a feature futura.

**Memória consultada: sim** — contexto M2/QA14, briefing/lista e busca dirigida
reaproveitados; nenhum handoff consumido. A correção de path é retrabalho de prompt,
não finding do produto.
