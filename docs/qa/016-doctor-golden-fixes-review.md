# Q7 — Correção F4 e doctor com captura real

**Veredito: PASS_SCOPED_DOCTOR_CAPTURED.** **Q5-TEST-001 HIGH: CLOSED_SCOPED.** Nova admissão nativo0/zero diagnósticos,450/450 units e63/63 testes conectados PASS. Não altera status de story, registro ou aprovação integrada015/017.

## Motivo, independência e proveniência

Motivo novo: finding Q5-TEST-001 + delta F4 em **um único teste**. QA independente, sem subagentes/source fixes. Não é repetição gratuita de Q5, dos68 offline Q1 ou da coleta Q3.

Lidos F4 e o delta relevante; reaproveitados Q5/Q3/T3/D2 já reconciliados. Instrumentação extraída do raw Q5 conferido (`4eeebdde47f293012a06ab1440adfa27af308b79c0618ec36b7adc6f8592e0fe`), sem reinventar o parser TAP ou a closure. F5/F6 e demais paths em autoria fora da closure não foram lidos/aguardados.

| Overlay explícito | SHA-256 |
| --- | --- |
| `tests/context-doctor.test.ts` antes/Q5 | `ef2d44461f5bbd62d08b497b302bb7233a90589c49bc3284277fad7e86545726` |
| Mesmo source depois/F4 | `0f4abb3e5c9410bd409a567e0b316ec4bdc809ff70396ecdb7cca7f6ac709f15` |
| `docs/implementation/016-context-golden-fix.md` | `f542f4f420e302fc60028033cef9326261cd8c9319f6d57a2548cefc9e1494bc` |

Os outros45 inputs Q5 permaneceram idênticos. Todos46 inputs foram conferidos antes/cópia/depois, antes da execução conectada e no fechamento. F4 report, históricos Q5 e reports/captura Q3/T3/D2 preservados por hash. A captura Q3 continua1230950 bytes/hash `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8`.

## Admissão nova, física e rigorosa

- Node explícito **26.13.0**, TypeScript/native **7.0.2**, pg/@types **8.23.1**, @types/node **26.6.6**, Drizzle pin **1.0.0-rc.5** intacto.
- Mesma closure **29 TS/46 inputs** Q5:13 CLI completos, quatro unit roots, `doctor.integration.ts`, childroot `postgres-harness.integration.ts`, helpers completos e core transitivo. Nenhum import Drizzle/Nest; nenhum transitivo recortado/transformado. Topologia `tests`/`.test-dist/tests`/`.test-dist/src/cli` e fixtures/TS de inspeção por URL preservados.
- Dependências físicas próprias:9807 arquivos; SHA agregado antes/cópia/depois `a83c16ae446bb495672fb6127949acb3aa18c7ded8ddf0dc876ae556ede3172a`. Três symlinks revalidados dentro do snapshot; sem upgrade/install/config pessoal.
- Config local estende cópia **integral** da base: strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true, skipLibCheck:false, NodeNext/ES2024. Base SHA `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`.
- Uma compilação nativa: **exit0, zero diagnósticos,241 arquivos listados e29 outputs JS frescos**. Após runtime, os29 hashes continuaram iguais; contra Q5, somente `tests/context-doctor.test.js` mudou.
- Receipt focal QA próprio, antes de qualquer runtime de produto. **Sem waiver G3, supressão, alteração de flags ou receipt009 forjado.**

## Units — Q5-TEST-001 fechado neste escopo

Uma única invocação dos quatro roots reais emitidos, sem filtro e com os **450 nomes originais Q5 intactos**:

| Root | PASS/testes |
| --- | ---: |
| `context-doctor.test.ts` |276/276|
| `doctor-profile.test.ts` |123/123|
| `doctor-deparse.test.ts` |42/42|
| `inventory-v2.test.ts` |9/9|
| **Total** |**450/450**|

Exit0, zero failures/skips/cancelamentos/todo. TAP reportou475.726ms; processo supervisionado encerrado e grupo ausente.

**Evidência da correção, não apenas mudança textual:**

-192 replays Q3 passaram nas duas sessões de cada lane: bytes/hashes independentes,39 assinaturas ordenadas1/2/3 folhas, variantes físicas/GUC/quoting e cinco policies runtime. Cada replay agora alcança eligibility, reconhecimento real e witness positivo `catalogPolicies` com uma chamada de deparse bound aos OIDs esperados.
- `capturedIdentity` seleciona namespace11/default, cardinalidade1 e tupla completa OID100, conforme a query D2; os cinco registros brutos e OIDs das quatro sessões continuam conferidos. Nenhuma constante do produto foi usada como expected e nenhuma query/registry foi relaxada.
- O positivo de reordenação reconheceu de fato. F4 exige baseline eligible/recognized **antes** dos negativos; clones e witnesses separados começam com contador0. Guards de identidade/dependências, shape/role/key/SQL bytes e allOf4–16 passaram sem o baseline inválido que mascarava Q5.
- V1 preservou123 testes de bytes/identidades/multiconjuntos; root de deparse42 e parser9 preservados. allOf4–16 é intenção válida/unsupported no matcher, não suporte novo.

Assim, **Q5-TEST-001 CLOSED_SCOPED**, sem editar o relatório FAIL histórico. Não é fechamento da story ou prova de segurança universal.

## PostgreSQL conectado — resultado real

Após units verdes, uma execução de `doctor.integration.js --connected-only`, ESM fresco do mesmo snapshot. Supervisor `superviseRuntime` existente foi copiado e hash-conferido de `packages/tenancy/scripts/run-tests.mjs`; corpo e helpers conservados byte a byte. Bridge restrita a imports Node e assertion `requireThat`, sem carregar wrappers/receipts009. Grupo POSIX detached, timeout900000ms, grace1000ms/killWait5000ms; sem timeout, sinal ou escalonamento.

**Resultado nativo: exit0,63/63 testes reportados PASS**, zero fail/skip/cancel/todo; duração reportada146541.480625ms:

- **37 casos PG013** preservados, incluindo positivos text/uuid/override, roles/grants/RLS/FORCE/memberships, policies/deps/shadows e superfícies fora do subset.
- **24 casos V2:12 Alpine +12 Debian**, cada um em fixture nova com caso configurado uma vez. Baseline de cada lane reconheceu **cinco tabelas protegidas em uma chamada CLI**, incluindo identidade sem tenant, com schema2/check `inventory-v2` e sem `INCOMPLETE_EXECUTION`/`POLICY_RECOGNITION_PENDING`.
- Os outros **dois testes reportados são os pais**. Não confundir63 testes com63 fixtures/casos independentes.
- **67 invocações CLI reais**: seis exits0,31 exits1, três exits3 e27 exits4. Incluem três wrong-password no mesmo endpoint owned (legado +duas lanes) e um unknown-profile legado.57 invocações com expected negativo não retornaram0.
- `wrong-key`, `wrong-column`, `or-true`, `shadow-function`: unsupported/4; `metadata-denied`: inconclusive/4. Falta de check, policy permissive extra, RLS/FORCE off, TRUNCATE e custom-collation: findings/1 conforme a matriz. Unknown não foi convertido em conformant.
- custom-collation mantém precedência de finding porque também adiciona tabela não classificada; não é prova de vazamento. Nenhuma normalização de expressão foi usada pelo QA para classificar segurança.

Lanes exatas, sem suporte genérico:

| Lane | Imagem/hash verificado pelo helper |
| --- | --- |
| Alpine PG18.6/aarch64-musl | `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5` |
| Debian PG18.6/aarch64-gnu | `sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5` |

Não houve target externo ou DSN em argv. Ambiente do supervisor foi esvaziado e reconstruído por allowlist; sem PG*/NODE_OPTIONS/DOCKER_HOST/config pessoal herdados. Handoffs main/host vieram dos hashes source admitidos. DSN/senha somente na env explicitamente selecionada do child, formada pelo endpoint owned. O helper validou role runtime/pool/oracle antes da mutação; nenhum client SQL/admin genérico ou monkeypatch foi adicionado pelo QA.

Canários/private endpoint tokens e valores contextuais foram conferidos pelo teste em cada child. A evidência persistida contém hashes de streams do CLI e projeções públicas validadas, **não DSNs/senhas/UUIDs de contexto**. As strings SQL do raw baseline são metadata controlada da fixture legada, não leitura de dados de negócio.

## Comandos, tempos e execuções

`$NODE26=/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`; cwd no novo snapshot/package owned conforme raw:

```sh
$NODE26 node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.q7.json --pretty false --listFiles --listEmittedFiles
$NODE26 --test --test-reporter=tap --test-concurrency=1 packages/tenancy/.test-dist/tests/context-doctor.test.js packages/tenancy/.test-dist/tests/doctor-profile.test.js packages/tenancy/.test-dist/tests/doctor-deparse.test.js packages/tenancy/.test-dist/tests/inventory-v2.test.js
$NODE26 packages/tenancy/.test-dist/tests/doctor.integration.js --connected-only
```

| Execução única | Motivo | Resultado/tempo UTC |
| --- | --- | --- |
| Q7-A admissão | finding Q5 +source F4 | exit0; receipt23:20:25.862 |
| Q7-U units completos | positivos193 e negativos antes mascarados | exit0;23:20:31.754–23:20:32.277 |
| Q7-PG integração | units verdes liberam matriz já admitida | exit0;23:21:49.941–23:24:16.580 |
| Q7-AN análise raw | conferir counts/status/fixtures sem replay |61 cases/67 children reconciliados|
| Q7-C ausência/arquivo | cleanup na mesma execução |122 exact-ID checks +remoção final|

Zero retries de compilador/units/PG e nenhuma rodada para F5/F6. Uma falha própria de leitura: offset1110 solicitado para helper de802 linhas; corrigida a leitura, sem execução/resultado de produto afetado. Nenhum finding novo ou retrabalho de prompt.

## Cleanup e raw

As61 fixtures confirmaram cleanup de pool/children antes de Docker teardown. Além dessas assertions, QA consultou **cada um dos61 containers e61 networks por ID exato adquirido**, em122 chamadas nativas exit0/stdout vazio, concluídas23:26:21.063Z. Sem consulta global/owner-prefix ou remoção de recurso alheio; outras lanes não foram usadas como critério de resíduo.

Grupos owned **91061** (units) e **93678** (integração) ausentes. Home/tmp vazios; snapshot, dependências copiadas, JS, fixtures e scripts/logs temporários removidos após arquivamento. Diretório Q7 inteiro ausente em **2026-11-05T23:27:39.561Z**:

`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/q7-doctor-MfIE9j`

Escrita no repo somente nos três paths autorizados:

- Este relatório.
- [Receipt JSON](evidence/016-doctor-golden-fixes-review.json).
- [Raw JSON](evidence/016-doctor-golden-fixes-raw.json), **988473 bytes**, SHA-256 **`1281945cae9a74f99209cb0235805cabe431f602e4e28caecb154037529bf569`**: logs completos,450 resultados,63 testes conectados/diagnósticos,67 stream hashes,61 lifecycles,122 ausência checks, inputs/outputs, comandos/ambiente/supervisão e scripts reaproveitados. Nenhum temporário Q7 retido.

## Limites do PASS

Não é recertificação da coleta Q3, full SQL trace do child, contagem de execução de função custom ou cancelamento conectado determinístico exit5; os seams seguros continuam ausentes. Zero-deparse está comprovado no seam unitário, **não como trace integral em PG**. A observação baseline013 é parte da matriz legada preservada, não nova coleta de templates Q3.

Não aprova runtime/isolamento015, consumer/instalado/build/exports017, G3/G4/G5, AC7 integral, publicação ou lifecycle. G3 integrado nativo1/exatas7 permanece outra lane, não PASS transferido. Não rodados gates comuns,68 offline Q1 ou novas coletas para corrigir parser. Story/lifecycle seguem sob decisão do coordenador.

Memória consultada: **sim, reaproveitada** do coordenador/Q1/Q5 — guard pré-deparse013, finding e receita/closure validadas; sem reset de história, nova busca ou consumo de handoff alheio.
