# 012 — QA independente dos gates integrados e DI

**NONPASS — dois findings novos bloqueiam o avanço.** A suíte integral terminou
**529/530**, incluindo **29/29 novos casos Nest/cleanup**. HTTP não foi executado.
O runner009 original revogou corretamente o receipt após a falha; **não há
autorização de consumo dos artefatos retidos**. Nenhum autofix ou retry.

## Inputs, escopo e preservação

- FINAL integrado `012-integrated-nest.json`: `fe97d4fc…8fcba5e`;
  review estático independente reutilizado: `55b75c78…91de8e6`.
- Oito fontes aplicadas conferidas byte a byte; manifest
  `b8477d67a87be11bea4d8015c143afedf24e7de983011ebb9e8952a24c09c058`.
- Produção/testes011: quatorze fontes `0f400f31…f428299`, QA-B
  `69888c85…fd72a4`, reutilizado sem repetir SQL21/handoff2/native10/signals4.
- **74 inputs** e **9810 entradas físicas** recalculados independentemente antes
  e depois, iguais ao freeze autoral:
  `6965b40721caaac5e112c661023932277fe42e882d66844814c6868c255471ed`.
- Sources `e8636d5e…bb47c2a`; dependências físicas `fccf2a3c…cbf4ab3`.
  Os65 originais, root manifest, scripts009, helpers010,011/013 e configs intactos.

Revisão nova: delta mínimo dos manifests/lock, peers opcionais, independência
estática root/tooling, gate/delegação contextual e resultados reais do grafo novo.
Não reabertos reviews/finding closures imutáveis, arquitetura ou probe28.
Story observada **Review**; coordenador continua único writer de status/ledger/plano.

## Findings consolidados

| ID / severidade | Evidência e AC | Critério de correção |
| --- | --- | --- |
| F012-GDI-01 — **MEDIUM, bloqueador do gate** | `packages/tenancy/tests/support/nest-http-app.ts:249`, AC6. `Promise.allSettled([...this.active])` gera `unicorn(no-useless-spread)`. `--deny-warnings`: **1 warning,0 errors, exit1**. Warnings não têm waiver. | Owner corrigir somente a construção redundante, preservando settlement/drain e comportamento. Lint precisa ficar sem warnings; não afrouxar regra/flags. |
| F012-GDI-02 — **HIGH, bloqueador da validação** | `packages/tenancy/scripts/checked-tooling.test.mjs:21–24,239`, `packages/tenancy/package.json:19–22`, AC1/6. A fixture reduzida copia o manifest agora contendo `/nest`, mas não copia `src/nest`. Seu build interno falha corretamente em `compile-checked.mjs:206`: **`Missing build export: ./dist/nest/index.d.ts`**. Propaga para `tests/tooling.test.ts:19`, único teste integral falho. | Owner reconciliar a fixture de regressão com os exports/fontes declarados, em despacho autorizado separado. Manter verificação de completude, negativos, stale-output/symlink oracles e pipeline009; não remover `/nest` real, fabricar artefato ou ignorar export faltante. Corrigir este finding exige autorização sobre a fixture009, read-only nesta QA. |

F012-GDI-02 é regressão de integração do grafo ampliado, não prova de falha no
build completo do produto, nem defeito novo do verificador fail-closed. As etapas
posteriores do mesmo teste interrompido não são consideradas executadas/aprovadas.
Sem finding adicional de tipos, isolamento ou DI neste recorte.

## Rodada única, serial, no root

Node absoluto `v26.13.0`; npm do mesmo PATH `11.20.0`; TypeScript/native
`7.0.2`, tipos Node `26.6.6`; Drizzle **`1.0.0-rc.5` exato**; pg/types `8.23.1`;
Nest common/core/platform-express `12.3.3`, reflect `0.2.2`, rxjs `7.8.2`,
typesExpress `5.0.6`. Cwd `/workspace/operator/dev/rls-drizzle`, UTC05/11/2026.

| Comando | UTC início → fim | PID/PGID | Resultado |
| --- | --- | --- | --- |
| `npm run lint` | 16:58:34.979 → 16:58:35.351 | 57766 | exit1; F012-GDI-01 |
| `npm run typecheck` | 16:58:35.374 → 16:58:38.792 | 57794 | **native1**, accepted7/unexpected0, `WAIVER_APPLIED`; não TSC PASS |
| `npm test` | 16:58:38.828 → 16:59:13.979 | 57979 | pretest wrapper0/emissor2; runtime1; F012-GDI-02 |

O `npm test` original incluiu pretest e descoberta completa: **530 tests,0 suites,
529 pass,1 fail,0 cancelled,0 skipped,0 todo**, duração runtime28238.0895ms.
Runtime supervisionado pelo original009: PID/PGID58261, exit1, grupo vazio,
sem sinal/timeout/escalation. Não houve DI focal separado. O overlap501 foi
inevitável pela descoberta integral; os29 novos passaram. O09 e M06 passaram
neste run, sem reabrir as closures011. Nenhum gate extra de tooling/build foi
chamado; o build da fixture reduzida acima integra o teste original já descoberto.

### Admissão, negativos e flags

- Checker independente: native1; full pretest1; target1; emissor2; wrapper0.
- Em cada fase pertinente: **sete tuplas exatas**, três TS2307/quatro TS2420,
  mensagens/paths/posições completos no JSON; **zero novos/TS2578**.
- Grafo full1170/53 fontes, target/emissor1166/49 fontes; full contém os quatro
  `.types.ts`:21 negativos012,36 de implementação011,16 oracles009 e8 do core.
- Oracles009 executados pelo pretest:16 removed rejeitados nos locais/códigos/
  mensagens esperados e16 repaired com TS2578 esperado; ambos native1 e upstream7.
  Não se fizeram novas mutações independentes dos21 negativos012.
- `strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
  `noUncheckedIndexedAccess:true`, demais flags base preservados; `noCheck` não
  habilitado (default false). Checkers `noEmitOnError:true`.
- Única exceção de emissão:009/ADR0006/7 com `noEmit:false` e
  `noEmitOnError:false`, staging conferido, **49 outputs completos**. Não é uma
  autorização geral de emissão nem G3 PASS.

## DI real:29 resultados, sem SQL

28 casos DI +1 cleanup, todos `✔` no spec original; títulos e linhas brutas no JSON:

- Sync/lifecycle: executor idêntico entre consumidores, superfície sem Pool/bypass,
  token symbol local, recursos não congelados, close bloqueia uso sem fechar Pool.
- Async: tuple/imports reais, factory uma vez, barreira impede consumer prematuro.
-12 duplicatas: sync/sync, sync/async, async/async × opções iguais/diferentes ×
  branches normais/invertidos; erros literais esperados antes de autorização/SQL.
- Mesmo DynamicModule reexportado: identidade deduplicada; em dois contexts:
  executores distintos, factory duas vezes e gates de close independentes.
- Constructor/`onModuleInit` eager: duas recusas síncronas, sem deadlock.
- Throw/reject/null/authorizer ausente; missing provider; request scope sem binding;
  quatro seletores inválidos; falha posterior de bootstrap sem atomicidade prometida.
- Cleanup conserva identidades primária/secundária, inclusive `throw undefined`.

Pool é `pg.Pool` real inerte com socket Unix em TMP próprio. Casos verificam zero
connect/acquire/error, total/waitingCount0, nenhum fechamento pela biblioteca e
`pool.end()` uma vez pelo owner. Nenhuma query/DB/listener HTTP foi alocado nesta
lane. Contadores não são prova universal de toda chamada interna. Independência
ALS funcional entre contexts e SQL ativo continuam exigindo a lane PostgreSQL/HTTP.

O delegador em `src/nest/module.ts:158–163` conserva
`TenantDatabase<TRelations>['transaction']`, recusa síncrona antes de delegar e
encaminha access/work/options sem cast/erasure. Positivos e negativos do checker
novo não trouxeram diagnósticos extras. Tokens Nest continuam sem garantia nominal
de relação token/valor nem de ordem de symbols.

## Manifests, opcionais e dependências

O delta estrutural é exatamente `/nest`, quatro peers opcionais e seis DEV exatas;
scripts/exports anteriores/metadata privada intactos. Root byte-idêntico. Nenhum
import Nest em fontes fora de `/nest` ou tooling. Uma entrada lock por pacote
Nest/reflect/rxjs;104 additions,0 removals, apenas metadata do workspace alterada
entre entradas preexistentes. As104 SRI SHA512/URLs e as11 dependências pinadas
foram conferidas contra lock/metadata registry arquivada/manifest físico.
Não houve download, install/ci ou verificação nova de assinatura/provenance.
Ausência efetiva de Nest em consumidor core-only não foi simulada; PACK014 pendente.

## Receipt, cleanup e próximo executor

Preparação fresca009 token **`40d5e415-e607-4d45-a25a-9f81640d89f8`**, wrapper0.
O runner verificou o receipt antes do runtime, mas o **revogou após exit1**, conforme
contrato. Novo receipt não foi recriado. Seu inode/hash transitórios não foram
observáveis pelo coletor externo entre pretest/runtime; não foram inventados.
O antigo receipt foi arquivado somente como baseline, nunca usado como admissão.

Retidos intencionalmente `.test-dist/` com49 outputs e `.checked-test-last.json`
fresco, além de `.checked-typecheck.json`: material diagnóstico, **não receipt
válido**. Inventários, hashes, token, input/output digests e identities atuais estão
no JSON. `dist/` antigo byte-preservado e não consumido. Lease/staging ausentes.

Ambiente por allowlist, stdin vazio, HOME/cache/npm configs/TMP próprios, sem
`.env`, PG*/DATABASE_URL/NODE_OPTIONS/tokens herdados. Raw stdout/stderr, UTC,
argv/cwd/exits e hashes preservados. Canários/DSN não apareceram nos logs.
IDs internos não expostos pelo `execute`009 não foram inventados nem motivaram rerun.

Todos os seis grupos observados próprios ausentes após wait; runtime TMP continha
somente cache Node, sem fixture/inert/negative TMP. Logs/cache/coletor arquivados
antes da remoção exclusiva de `QA012-integrated-gates-di-8xszutbq`; ausência
confirmada na mesma execução. **Zero resíduos temporários owned e zero DBs.**

HTTP permanece bloqueado pelos findings e ausência de receipt. Após remediação e
nova admissão autorizadas, seu executor ainda precisará encaminhar
`--012-http-runtime-authorized`: `run-tests.mjs http` não encaminha esse argumento.
Usar instrumento estreito com **originais** `leaseAsync`, `verifyReceipt` e
`superviseRuntime(process.execPath,[HTTPjs,'--012-http-runtime-authorized'])`,
handlers antes da lease e cleanup do grupo owned; não alterar unilateralmente o runner.
Nenhum protocolo HTTP novo foi escrito/executado aqui.

## Execuções e limites

1. Leituras/schema/hash/estado Git: admissão/reuso e revisão do delta; sem produto.
2. Identidades Node/npm: duas execuções exit0, necessárias ao runtime pinado.
3. Três gates acima: uma execução cada, serial; motivo novo: integração012/29 casos.
4. Leitores pós-run: analisar o mesmo raw, consolidar findings e selar preservação.
5. Cleanup owned na mesma coleta: arquivo+ausência; sem sinalizar grupo compartilhado.

Uma saída de inspeção excessiva/truncada é **falha própria de instrumentação**,
não finding de produto; somente a leitura foi estreitada, sem repetir testes.
Sem retrabalho de prompt, subagentes, polling operacional, autofix, retry,
publish/push/PR/consumidor externo writes ou mudança de lifecycle.

**Não GATES_DI_VALIDATED_PENDING_HTTP. Não G3 PASS/G5/Done/compatibilidade.**
Evidência autocontida: [`evidence/012-integrated-gates-di-review.json`](evidence/012-integrated-gates-di-review.json).

Memória consultada: **sim** — contexto do coordenador/FINALs69888,55b75,fe97 e
desenho DI reaproveitados; briefing/handoff list/query read-only, sem consumir
handoff de sessão alheia ou registrar notas rotineiras.
