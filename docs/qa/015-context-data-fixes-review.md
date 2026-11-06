# Q3 / QAdata015–016 — PASS_SCOPED_DATA_CAPTURE

Data: **05/11/2026**. QA independente de F1
(`ses_e525d4d61ffeFe7nUwqPckPlx8`), na worktree exclusiva
`/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`.

**Motivo novo: findings Q2-DATA-001/002 e quatro fontes alteradas por F1.**
Q2 FAIL, raw e receipts permanecem históricos, sem sobrescrita. Este PASS é de
**coleta preparatória**, não de runtime015, matcher016 ou distribuição017.

## Resultado e findings

| Verificação | Resultado observado |
| --- | --- |
| Admissão física completa | **nativo0, zero diagnósticos**, 211 arquivos compiler/libs/types, sete TS e sete JS frescos |
| ABI | **107/107 PASS**, zero falhas/skips/cancelamentos; nomes dos 87 positivos anteriores intactos +20 regressões |
| Coleta real | **exit0/completed:true**, Alpine e Debian, duas sessões distintas/lane |
| Metadata | Quatro stages com `nativeExit:0`; 48 policies/sessão, 39 assinaturas +4 variantes de slots +5 policies runtime |
| Análise do raw | **23 checks PASS**, nenhuma falha de análise ou finding novo |
| Cleanup | Dois containers, duas networks, processos observados e sandbox ausentes |

**Q2-DATA-001 HIGH — CLOSED_SCOPED.** A consulta metadata completa executou pela
role `fixture_app` nas quatro sessões reais, com locale de `pg_database` coerente
com a identidade capturada. Não se atribui retroativamente SQLSTATE ao Q2;
**42704 no relato F1 é dedução por fonte**, não causa observada no Q2.

**Q2-DATA-002 MEDIUM — CLOSED_SCOPED.** ABI aprovou retenção de lifecycle/IDs em
falha e aquisição parcial, primário/cleanup separados, barreira causal das duas
sessões, stage/exit nativo, oito SQLSTATE allowlisted e rejeição de stderr/códigos
arbitrários, canários e getters de exceptions. O coletor real publicou dois
`lifecycles` independentes de `captures`, quatro stages metadata e IDs cujas
ausências foram verificadas separadamente. Sucesso real não foi usado como
substituto dos testes negativos de falha.

Exceptions falsy foram revisadas **estaticamente**: `safeCode` transforma valores
não `HarnessError` em `PRIVATE_FAILURE`; o helper atribui esse código e retém data
em falha, sem usar a truthiness da exception como resultado. Não se inventa um
teste runtime adicional aos 107 nem se afirma que o coletor real provocou falhas.

## Snapshot, overlay e receipts

Relato F1 lido integralmente: `docs/implementation/015-context-data-fixes.md`,
SHA-256 `0dec4b7ddb74ef3b92d41c1d77b5570a3fb0da8d443d9e2d35c81c9b235b05fc`.
Overlay explícito sobre o manifesto T1, somente nestas quatro entradas:

| Path relativo a `packages/tenancy/` | SHA-256 F1 |
| --- | --- |
| `tests/support/context-fixture-cases.ts` | `c4b5ec90853c3247a661762b44c5efe34e869a3eab774237848dd728a62355d7` |
| `tests/support/postgres-harness.ts` | `a8dec0b1a1e92e22b27bc0fc561bf912c736cbcba996f7a1021a5ba45abbdafd` |
| `tests/context-capture.integration.ts` | `88149ba78a4e5b7283e06c1a5ba68e07d15f037074f27ede56438745e18ca106` |
| `tests/postgres-harness.test.ts` | `0c5f7255bbd252b25c6972fb7f9447f264b36bc8964b5f5a247761a026ae1039` |

Demais oito entradas T1, base config, package ESM e árvores completas das quatro
dependências iguais às de Q2. Cópias **físicas e sem symlinks**, sem install,
upgrade, ambient extras ou exclusão de transitivos. Sete TS/quatro SQL completos,
incluindo `postgres-harness.integration.ts` para o argv negativo; a integração
legada inteira não executou. Hashes de inputs/config/libs/types/JS e freshness
conferidos antes/depois; as 14 entradas de source/config/package permaneceram
intactas até o fechamento.

Node explícito **26.13.0**, TypeScript/native **7.0.2**, `@types/node` **26.6.6**,
`undici-types` **8.9.0**, host darwin/arm64, Docker daemon observado **29.6.1**.
`strict`, EOPT e `noUncheckedIndexedAccess` verdadeiros; `skipLibCheck:false`,
NodeNext/ES2024/verbatimModuleSyntax e `noEmitOnError:true` preservados.
**Sem waiver G3** e sem reaproveitar emissão/receipt antigos.

Instrumentação extraída e hash-conferida de `qaScripts` no raw Q2: admissão,
runner e cleanup corrigido. Mudanças apenas no sandbox para owner novo, overlay
F1 e análise do novo `lifecycles`; nenhum script/config do checkout foi alterado.
O parser corrigido de events ficou como contingência **não executada**: F1 já
preservou os IDs, dispensando recuperação pelo histórico do daemon.

## Dados observados

| Lane | PIDs distintos | Build real |
| --- | --- | --- |
| `alpine186` | 141 /142 | PG18.6, `aarch64-unknown-linux-musl`, gcc Alpine15.2.0 |
| `debian186` | 148 /147 | PG18.6 Debian `18.6-1.pgdg12+2`, `aarch64-unknown-linux-gnu`, gcc12.2.0 |

As duas lanes observaram UTF8, max_identifier_length63 e lc_collate/ctype
`en_US.utf8`, com database locale/provider/collation metadata conservados.
Sessões em READ ONLY/repeatable read, `search_path=pg_catalog`, login próprio
`fixture_app`, sem superuser/BYPASSRLS/createdb/createrole/membership/ownership.
Não houve herança de DSN, PG*, NODE_OPTIONS, DOCKER_HOST ou config Docker pessoal.

Pins e RepoDigests reais conferidos pelo helper:

- Alpine: `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
- Debian: `sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5`.
- Ambas `linux/arm64`, PGDATA `/var/lib/postgresql/18/docker`, diretório de dados
  declarado pela imagem `/var/lib/postgresql`; esses paths não são garantias de
  isolamento nem suporte genérico.

Em cada sessão: 48 policies completas, 23 funções, sete tipos, três operadores,
18 casts, 494 keywords e 14 resultados `quote_ident`. Verificados tipos e I/O
`text`/`uuid`/`_uuid`, `typelem`, built-ins necessários, collations/classes do
catálogo, NOT NULL/attnums/roles/command/permissive/RLS/FORCE, campos e checksums.
As 39 assinaturas ordenadas e as quatro variantes físicas/GUC/quoting/keyword-near
correspondem às fontes constantes próprias. Aspas duplicadas, uppercase e
`select_id` confirmados; nenhuma keyword observada intersecta as classes bare.

USING/WITH CHECK e seus hashes conferem em todas as 192 observações. Dentro de
cada lane, catálogo/expressões/dependências repetem-se entre sessões, excluídos
PID/backendStart. Isso prova repetibilidade deste lote, não equivalência universal
de SQL. Multiconjuntos reais de `pg_depend` foram conservados **com duplicatas**;
histograma observado por sessão: **3 dependências em9 policies,5 em9,7 em30**.
Nenhuma contagem3 foi herdada como regra de ANY/conjunções. Ausência de entrada
direta text→uuid/uuid[] em `pg_cast` foi registrada honestamente, sem inventar
linhas; identidades de I/O foram capturadas separadamente.

Hashes de SQL, generator/query e TS fontes conferem com o snapshot admitido.
Oracle de dez linhas permanece o seed predefinido, separado da metadata;
`after-crud` só altera a tupla autorada. Não se consultou actual para gerar
expected; não se importou renderer/matcher/runtime de produto. Os goldens agora
são **deparse real de fontes owned**, não catálogo-alvo externo.

## Execuções e cleanup

Uma execução de cada comando, cwd no mesmo sandbox fresco; `$NODE26` é
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`:

```sh
$NODE26 node_modules/typescript/bin/tsc --project packages/tenancy/tsconfig.capture.json --pretty false --listFiles --listEmittedFiles
$NODE26 --test packages/tenancy/.test-dist/tests/postgres-harness.test.js
$NODE26 packages/tenancy/.test-dist/tests/context-capture.integration.js
```

Motivos: admissão por **finding/delta F1**; ABI por **regressões F1**; coleta por
**consulta completa corrigida ainda sem evidência real**. Depois, uma análise dos
outputs já preservados e fechamento dos recursos. As verificações exact-ID
foram executadas pelo runner reaproveitado. **Zero retries/replays** de compiler,
ABI, coleta ou SQL por parser. Uma prévia metadata foi truncada pela ferramenta;
a análise seguinte usou o mesmo `capture.stdout`, sem repetir PG.

| Lane/recurso | ID confirmado ausente |
| --- | --- |
| Alpine container | `60a360593efcf5d12a3fa1fc90f66a77f79a8f3ee0a248fa7da238fde065a435` |
| Alpine network | `14dad1c2c502e235f75f7fb1719b7db7efe852eac155881b5bdefe77c213cf78` |
| Debian container | `0a7600d1a21606a8ef7d951f84a41ffb6025eb2535f648cad19215a7a03e80e2` |
| Debian network | `52b425eb595602345c51bde2185932471f2f175a045c3ba66102c9170634c1ef` |

Exact-ID `ls` exit0/stdout vazio, além do cleanup owned do helper e listas owner
antes/depois vazias. QA não deletou recursos Docker. Processos observados ausentes
e home temporário vazio. Sandbox
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/q3-data-uDIj4r`
removido após reconferir marker/realpath/parent; ausência confirmada em
**2026-11-05T22:23:32.168Z**. Sem `.test-dist` Q3 no checkout.

## Artefatos e limites

`packages/tenancy/tests/fixtures/doctor-context-captures.json` contém os **1230950
bytes exatos** do stdout completo válido, sem reserialização ou perda de campos.
SHA-256: `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8`.
Criado somente após validação e cleanup confirmados; sem placeholders.

- Raw novo: `docs/qa/evidence/015-context-data-fixes-raw.json`, **1783269 bytes**,
  SHA-256 `bb64c0d3b3e706f6003a17ecaa9700b3edbf2f3c5dffa66cd90168ce8a23c65a`.
- Receipt novo: `docs/qa/evidence/015-context-data-fixes-review.json`,
  SHA-256 `619d6ba81b09d84ac47497caf5b7aae0741555365e1ed2ab6d900a905c3e54c6`.

Raw inclui scripts/proveniência, comandos/argv/cwd/PIDs/tempos/stdout/stderr/exits,
receipts completos, validação e cleanup. Payloads observados sem credenciais,
password/DSN/canários ou config pessoal. Stderr privado do helper não é persistido;
os stages de sucesso não têm SQLSTATE fabricado. Q2/T1/F1 históricos conferidos
por hash e intocados. Nenhum novo finding ou falha própria de parser nesta rodada.

**Não aprova** runtime/isolamento/security015, matcher/renderer/registry016,
instalado017, G3/G4/G5 ou gates comuns. Não houve lint/typecheck/test/build de
produto, source fix, subagente, edição de story/registro/manifest/registry nem
leitura/espera das frentes T2/I2. Origem intocada. Dados disponíveis para futuro
despacho D2 pelo coordenador; nenhuma incorporação de suporte foi feita por QA.

Memória consultada: **sim** — busca dirigida `Nortrez/rls-drizzle`, handoff atual,
limites ADR0008/0009/G3 e próprios raw/findings/scripts Q2 reaproveitados. A busca
não trouxe evidência nova acionável; nenhum handoff consumido ou memória escrita.
