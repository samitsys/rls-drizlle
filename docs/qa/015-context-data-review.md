# Q2 / QAdata015–016 — FAIL_SCOPED_DATA_CAPTURE

Data: **05/11/2026**. QA independente, somente na worktree
`/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`.
Escopo: coleta preparatória do T1 congelado, **não QA final de produto**.

## Resultado

- **Admissão PASS_NATIVE0:** TypeScript 7.0.2, exit nativo **0**, zero
  diagnósticos, 211 arquivos na closure do compiler, sete TS locais e sete JS
  frescos. Sem waiver G3, supressão ou relaxamento de flags.
- **ABI PASS:** **87/87**, exit0, zero falhas/skips/cancelamentos.
- **Coleta FAIL:** primeira lane `alpine186`; ambas as consultas metadata por
  `fixture_app` terminaram com **psql exit3**. O entrypoint terminou exit1,
  `primary: DOCKER_COMMAND_FAILED`, `completed:false`, `captures:[]`.
- Readiness, setup contextual e oracle baseline chegaram a executar com sucesso
  antes das consultas metadata. As tentativas exit2 anteriores são o readiness
  loop interno autorado, não novas execuções QA.
- **Cleanup confirmado:** container/network exatos, processos observados e home
  temporário ausentes; sandbox owned removido nesta execução.
- `doctor-context-captures.json` **não foi criado**. Debian, quatro sessões,
  48 policies/sessão, 39 assinaturas, identidades/build/locale, tipos/casts,
  quoting/keywords, dependências e deparse **não foram validados**.

## Findings para T

### Q2-DATA-001 — HIGH / bloqueia a coleta

**Source:** `packages/tenancy/tests/support/context-fixture-cases.ts:113–151`.

O SELECT fechado de metadata falha nas duas conexões reais da role runtime da
primeira lane. Não há catálogo válido para fornecer a D2. A expressão específica
e o SQLSTATE não são recuperáveis do output preservado: o harness descarta stderr
privado e converte o exit não zero em `DOCKER_COMMAND_FAILED`.

**Correção solicitada:** investigar/corrigir a consulta metadata e seus privilégios
na fixture PostgreSQL18.6, preservando pins, role, READ ONLY/repeatable read,
`search_path=pg_catalog` e privacidade. Entregar novo freeze/hashes para nova
admissão independente. Não fabricar goldens nem alterar renderer para contornar.
Este finding é da infraestrutura T1, não prova de falha do runtime da biblioteca.

### Q2-DATA-002 — MEDIUM / evidência de falha incompleta

**Sources:** `packages/tenancy/tests/context-capture.integration.ts:31–38,49–50`;
`packages/tenancy/tests/support/postgres-harness.ts:105–108,257–259`.

O entrypoint só adiciona lifecycle em `captures` depois de sucesso completo.
Nesta falha, a saída perde lane/container/network adquiridos e seus resultados de
cleanup; também não preserva uma causa SQL sanitizada além do código genérico.
QA precisou recuperar os IDs por histórico read-only do daemon.

**Correção solicitada:** conservar lifecycle/IDs/cleanup das lanes adquiridas mesmo
em falha, independentemente das capturas válidas; acrescentar stage/exit nativo e
SQLSTATE allowlisted quando possível, sem SQL, password, DSN ou stderr arbitrário.

## Proveniência e admissão

Contrato: `docs/implementation/015-context-fixtures.md` completo, ADR0009 e
desenho015 §§6/7. SHA-256 do manifesto e receipts completos nos JSON de evidence.
Os **12 hashes T1**, base config e package ESM conferiram antes da cópia, depois
da compilação, depois do runtime e no fechamento.

Snapshot físico, sem symlinks: sete TS completos, quatro SQL, base config e package
ESM, com as quatro dependências instaladas completas:

| Dependência | Versão |
| --- | --- |
| `typescript` | 7.0.2 |
| `@typescript/typescript-darwin-arm64` | 7.0.2 |
| `@types/node` | 26.6.6 |
| `undici-types` | 8.9.0 |

Hashes por arquivo/diretório, versões, compiler libs/types, listFiles,
listEmittedFiles, timestamps e hashes dos JS estão preservados. Nenhum import
R/D/I, Drizzle, Nest ou `pg` npm entrou no grafo. O root runtime adicional
`postgres-harness.integration.ts` foi incluído para o argv negativo da ABI;
**a integração legada inteira não foi executada**.

`strict:true`, `exactOptionalPropertyTypes:true`, `noUncheckedIndexedAccess:true`,
`skipLibCheck:false`, NodeNext/ES2024/verbatimModuleSyntax e
`noEmitOnError:true` intactos. A base foi copiada por bytes; o config focal usou
exatamente a receita T1, somente dentro do sandbox.

Node de compiler/ABI/coleta: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`,
**v26.13.0, darwin/arm64**. Docker daemon observado: **29.6.1**.
Alpine preflight/image exit0 com pin
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
O pin Debian permaneceu no registry congelado, mas essa lane não foi iniciada;
nenhum version()/build/locale/deparse novo é declarado observado.

Env de filhos allowlisted: PATH com Node26, HOME/DOCKER_CONFIG vazios próprios,
TMPDIR próprio, LANG/LC_ALL=C. Sem herdar DSN, PG*, NODE_OPTIONS, DOCKER_HOST ou
config pessoal. O helper usa o socket local validado e somente `psql` dentro do
container owned. Raw evidence não contém credenciais ou DSN de banco.

## Execuções e comandos

`$NODE26` indica o executável absoluto acima. Os três comandos abaixo tiveram
cwd no mesmo sandbox físico, não no checkout:

```sh
$NODE26 node_modules/typescript/bin/tsc --project packages/tenancy/tsconfig.capture.json --pretty false --listFiles --listEmittedFiles
$NODE26 --test packages/tenancy/.test-dist/tests/postgres-harness.test.js
$NODE26 packages/tenancy/.test-dist/tests/context-capture.integration.js
```

| Execução | Motivo | Resultado |
| --- | --- | --- |
| 1 admissão física + tsc | Novo freeze T1 preparatório | nativo0/zero diagnósticos |
| 1 ABI | Pré-condição independente antes de PG | 87/87, exit0 |
| 1 coleta | Observar lote owned nas lanes autorizadas | exit1 na primeira lane; parada |
| 1 fechamento read-only | Recuperar IDs omitidos pelo output de falha e comprovar ausência | events + exact-ID ls, exit0; versão do daemon exit0 |
| 1 correção de análise | **falha própria**: parser inicial tratou action multiword de Docker events como token único | stdout preservado reanalisado, sem replay do comando |

O primeiro filtro de events por owner retornou somente eventos de container.
Uma consulta **nova** `type=network`, na mesma janela já encerrada, recuperou a
metadata ausente; connect/disconnect referenciam o container exato. Não houve
replay de events, compiler, ABI, coleta ou SQL por erro do parser.
Não houve autorremediação, subagente ou execução de lint/typecheck/test/build
comuns. Argv, cwd, PIDs, horários, stdout/stderr/exit dos comandos QA e phases/exits
sanitizados dos filhos Docker estão no raw; stderr SQL descartado pelo harness
**não é apresentado como preservado nem como causa conhecida**.

Notas de instrumentação: `RTK.md` ausente e leitura de slice ABI fora do intervalo
não são findings do produto. O Node default v24.21.0 foi usado somente para criar
o mkdtemp/marker; nenhuma compilação ou teste usou esse runtime.

## Cleanup

- Container: `f3d06860b99369d0eac447d938836a8a7e8a689972af91d4d9eca3511626571b`.
- Network: `07b083c49ddef327ef336b598460066f7c3fc211e8404d27e525c21102fe0e7d`.
- Ambos ausentes por consultas read-only `ls --filter id=<exact-id>` com exit0 e
  stdout vazio. Histórico mostra create/destroy; listas owner antes/depois vazias.
- Helper executou remoção após suas verificações de ownership; QA não removeu
  nenhum recurso Docker.
- Sandbox
  `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/q2-data-Sq7Wzx`
  removido somente após reconferir marker SHA-256, realpath e parent exatos.
  Ausência confirmada em **2026-11-05T21:30:27.104Z**. Scripts QA foram preservados
  no raw antes da remoção. Não restaram `.test-dist` criados por Q2 no checkout.

## Evidence e limite do veredito

- `docs/qa/evidence/015-context-data-raw.json` — **310741 bytes**;
  SHA-256 `be1f92221b2c75e35a0924b3c7235c12d978681ff9d6a4c39c220ad1b2f73d87`.
- `docs/qa/evidence/015-context-data-review.json` —
  SHA-256 `a7c6733c28e13970b0ee6d689294e1aa4e94118239f3e1763b3b0aadffdee1a5`.

Nenhum PASS de suporte, runtime/security015, matcher016, instalado017 ou G3/G4/G5.
Stories, registros, manifests, source e testes não foram editados. Origem intocada.
Critério de parada atingido: uma admissão, ABI e tentativa de coleta, findings e
cleanup; coordenador deve encaminhar a remediação a T antes de nova coleta.

Memória consultada: **sim** — `Nortrez/rls-drizzle`, briefing/listagem/busca dirigidos
read-only, limites ADR0008/0009/G3 e handoff do coordenador reaproveitados. Nenhum
handoff de outra frente consumido ou página escrita.
