# 016 — T3: goldens Q3 e autoria conectada V2

Data: **05/11/2026**. Estado: **SOURCE_AUTHORED_PENDING_INDEPENDENT_QA**.
Uma execução T3, motivo novo: captura real QAQ3 disponibilizada depois de T2.
Não é aprovação própria, AC concluído, suporte, isolamento comprovado ou gate PASS.

## 1. Escopo e proveniência

Escrita restrita aos quatro testes abaixo e a este relatório. Nenhuma alteração de
produto/D2, helper, runner, manifesto, config, fixture JSON/SQL, story ou registro.
X1 continua owner de sql-executor.integration.ts; D2 continua owner de src/cli.

Lidos desenho015 §5/6/9, D1 completo/exports, T2 §3 e QAQ3 completo, além de source
atual necessário para mapear tipos. Não houve polling do relatório D2 nem nova
coleta. Constituição, README e estado do Git foram consultados; alterações alheias
foram preservadas.

Golden: `packages/tenancy/tests/fixtures/doctor-context-captures.json`, **1230950
bytes**, SHA-256 **bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8**.
Mesmo hash após a autoria; arquivo QA-owned intocado. Q3 é coleta preparatória,
não aprovação transferível de matcher ou runtime.

## 2. File List e hashes finais dos testes

Paths relativos a `packages/tenancy/`:

| Arquivo | SHA-256 |
| --- | --- |
| `tests/context-doctor.test.ts` | `ef2d44461f5bbd62d08b497b302bb7233a90589c49bc3284277fad7e86545726` |
| `tests/doctor-profile.test.ts` | `02e33ea651bcd98f4190704d4bd5d5acf0d90fe8979298aa975083cefe8c40d8` |
| `tests/doctor-deparse.test.ts` | `ca25341ac77821159e81300dff61f800424472d561d8b137aec838e91d346f8e` |
| `tests/doctor.integration.ts` | `4a0fca0d59f957eea910145e8fac3506f3a7c0dd6263614b00a09de5836e4f4c` |

Relatório novo: `docs/implementation/016-context-doctor-tests.md`; hash externo no
handoff final, sem autorreferência circular. Inventory runtime T1 preservado:
`doctor-context-inventory.json`, SHA-256
`ef7cf1e5e54c1a3ff2db95bfe4c142f0645c10b1e52ccce7c645f00ff61ec32e`.

## 3. Goldens e conversões explícitas

- Replay autorado das **192 observações**: duas lanes × duas sessões ×
  (39 assinaturas + quatro variantes de slots + cinco policies runtime).
  Não representa 192 testes executados/aprovados.
- Validação do hash/bytes completos do artefato e do JSON bruto de cada sessão;
  USING/WITH CHECK e seus SHA-256 são os bytes Q3, sem normalização, renderer de
  expected, parser SQL ou consulta ao alvo para fabricar expectativa.
- Inputs reais para eligibility, reconhecimento e `catalogPolicies`: OIDs,
  attnums, tipos, collation e referências extraídos de metadata. OIDs textuais
  aceitam somente dígitos canônicos/safe integers; bool/null/text são validados.
  Classes de dependência vêm de catalogClasses; duplicatas não são colapsadas.
- Gramática completa 3+9+27, folhas text/uuid/memberOf e ordem allOf2/3;
  variantes organization_id text/uuid, aspas duplicadas, uppercase, GUCs distintas
  e keyword-near. As cinco intenções runtime são constantes próprias do teste,
  derivadas das fixtures conhecidas, não da expressão observada.
- Identity privada: quatro funções legadas e dois operadores projetados das
  respectivas tuplas capturadas; 23 contextFunctions, 18 casts e cinco collations.
  Prolang conserva seu OID como string. Quatro tipos requeridos bool/text/uuid/
  _uuid são projetados dos sete tipos coletados. Os I/O de text/uuid/_uuid são
  resolvidos por nomes únicos nas funções capturadas; bool usa os campos D2
  receiveFunctionName/sendFunctionName, sem inventar OIDs ausentes.
- O contrato atual D2 tornou essa representação explícita e acrescentou
  contextCollations. O desencontro inicial com as consultas D1 não foi contornado
  inventando funções quote_literal/format_type, casts vazios ou lanname. Esta
  adaptação de teste **não é revisão/aprovação do source D2**.
- **Limite de proveniência:** Q3 registra server encoding, não um campo separado
  client_encoding. UTF8 no replay é configuração explícita do cliente sintético,
  não observação adicional alegada. O CLI conectado deve ler seu valor real.
- Repetibilidade compara todos os campos exceto PID/backendStart; checa login,
  privilégios, READ ONLY/repeatable read/search_path, 48 policies, 494 keywords,
  14 quotes e histograma de dependências **3:9 / 5:9 / 7:30**. Renderer é comparado
  a quote_ident capturado; nenhuma keyword observada intersecta as classes bare.
- Positivos V1 organization_id reutilizam os mesmos inputs Q3 completos; três
  capturas013 antigas permanecem intactas. Contraprovas adicionais impedem
  emprestar WITH CHECK de outro slot e colapsar o multiconjunto legado em Set.

## 4. Contraprovas e fronteira pré-deparse

Negativos T2 preservados. Novos negativos partem de metadata Q3 completa:
build/version/encoding/locale/ctype/provider/collation version, funções e ordem
de argumentos, operador/implementação, array typelem/I/O/bool transport name,
cast edge/multiplicidade e collation identity. Cada um exige **zero chamadas a
pg_get_expr** no seam privado existente de catalogPolicies.

Também cobertos: relação/atributo não resolvidos, tipo/collation/identificador
fora do subconjunto, foreign relation/attnum, dependência repetida adicionada ou
perdida, mesma cardinalidade com multiplicidade errada, função custom, roles,
command, restrictive, check ausente e permissive extra. O witness registra apenas
consultas fixas metadata/deps/deparse e confere os OIDs bound; não intercepta pg.

Key/column/order/USING vs WITH CHECK, whitespace, OR true, subquery e função custom
em bytes não podem ser recognized. Expressão não reconhecida fica unsupported/
inconclusive, sem inventar prova de insegurança. allOf4–16 são validados pelo parser
e recusados pelo matcher inicial. Ordem das linhas de catálogo/deps é irrelevante,
mas ordem de argumentos/folhas e bytes SQL não é normalizada.

doctor-deparse acrescenta inspeção dos cinco templates contextuais pelo seam
privado: somente SELECT pg_catalog, sem tabela de modelo, execução de função
custom, setter, DDL ou deparse nessa etapa. É teste da allowlist local, não trace
de todo SQL executado pelo CLI em PostgreSQL.

## 5. Matriz conectada autorada na entrada existente

`doctor.integration.ts` conserva os 37 casos013, argv, handoffs, limites, streams,
privacy e cleanup existentes. Nenhum entrypoint/flag/helpercase novo.

V2 usa `executeContextFixture`/setupContext e os seletores fechados Alpine18.6musl
e Debian18.6gnu arm64. O helper valida role/pool/oracle de dez linhas antes da
mutação. Cada lane/case tem fixture nova; só um configureContextDoctorCase, sem
reset administrativo. Baseline verifica **cinco tabelas protegidas em uma chamada
CLI** por lane, inclusive identities sem tenant. Não há container por assinatura.

Inventory fixo independente do output é comparado ao JSON T1 antes de uso;
schemas somente context_fixture, cinco tabelas, bindings e ordem predeterminados.
Não reclassifica identities como shared. O CLI é o ESM emitido existente em child
real sem modificar driver, CLI ou metadata. Só endpoint runtime owned é recebido;
env herdado/DSN pessoal nunca são targets. Password errado usa o mesmo target.

| Case fechado | Expectativa externa |
| --- | --- |
| baseline | conformant / exit0 após reconhecimento real D2 |
| wrong-key, wrong-column, or-true, shadow-function | unsupported ou inconclusive / exit4 |
| metadata-denied | unsupported ou inconclusive / exit4 |
| missing-check, extra-permissive, rls-off, force-off, runtime-truncate | findings / exit1 |
| custom-collation | findings / exit1: também cria tabela regular não classificada |
| wrong-password no baseline | execution-error / exit3, mesmo endpoint |

Finding prevalece sobre lacunas: custom-collation não é forçado a exit4, nem sua
metadata é apresentada como prova de vazamento. Positivo exige checks completos,
sem POLICY_RECOGNITION_PENDING/INCOMPLETE_EXECUTION. Negativo conformant provoca
parada depois de cleanup. Não se deriva o oracle da resposta do produto.

Validator JSON ganhou parâmetro interno schemaVersion com default1, sem afrouxar
V1; V2 exige schema2 e inventory-v2, recusa inventory-v1. O offline já autorado em
T2 mantém inventory V2 exit0 e documento inválido exit2/schema1; exits0–5 do output
unitário continuam no arquivo CLI anterior, intocado.

Privacy exige ausência de password/DSN reais, principal/SQL canaries antigos,
UUIDs/valores de contexto, nomes de bindings/GUC e SQL interno. Diagnósticos
persistem somente hashes de streams, exit/PID e projeção validada do relatório.
Child close é aguardado; contadores bloqueiam Docker teardown prematuro. Helper
aguarda pool.end/removals; resultado exige cleanup confirmado e ausência consultada
somente por IDs efetivamente adquiridos. Diretórios mkdtemp próprios têm ausência
conferida; erros primários e cleanup são preservados. Nenhum recurso foi criado T3.

## 6. Lacunas, comandos futuros e parada

**Não executado nesta autoria:** compiler/typecheck, lint, unit tests, build,
install, SQL/PG, Docker, runner de produto ou subagentes. Não existe count novo de
PASS. D2 paralelo e fan-in continuam exigindo freeze/revisão independente.

Lacunas explícitas:

1. Compilação estrita integrada, execução dos 192 replays e da matriz conectada
   precisam confirmar os contratos atuais. Nenhum snapshot Q3 substitui isso.
2. Trace integral do SQL do child, contagem de execução de função custom e
   cancelamento conectado determinístico exit5 continuam sem seam fechado seguro.
   Não foi criado SQL/admin genérico, pg monkeypatch nem PASS por ausência de log.
   As limitações de sinais/trace013 permanecem explicitamente preservadas.
3. Instalado, HTTP/executor, consumer e example pertencem às frentes próprias;
   não foram exercitados aqui. G3 **nativo1/exatas7 não é PASS**; G4/G5 sem waiver.
4. Pins, flags strict/EOPT/skipLibCheck:false e pipeline de emissão permanecem
   intactos. Não usar emissão antiga, striptypes ou waiver novo para validar T3.

Comandos **esperados do QA independente**, após freeze combinado e autorização dos
wrappers/receipts atuais, na raiz:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:doctor
```

Uma rodada combinada do coordenador também inclui os comandos SQL/HTTP/consumer/
example das outras frentes, sem repetir gates por story. Não reexecutar coleta
Q3/T1 para testar goldens já preservados. Este relatório não autoriza executar a
integração diretamente sem o wrapper/receipt/supervisor existente.

Critério de parada atingido: positivos/contraprovas offline e V2 conectada autorados
até a fronteira dos helpers existentes; nenhuma autoaprovação ou nova arquitetura.

## 7. Execuções e memória

Uma execução de autoria T3, motivo **evidência nova Q3**. Somente leituras, busca,
edições e hashes de arquivos; nova coleta de hash depois de delta próprio não é
reexecução de gate. Falhas próprias de instrumentação: RTK.md ausente; primeira
inspeção Python tentou functions no envelope de sessão em vez de catalog e recebeu
KeyError. Leitor corrigido reutilizou o mesmo JSON; zero replay de produto/coletor.
Nenhum finding de produto é atribuído a esses erros.

Memória consultada: **sim** — briefing/handoffs listados sem consumir frentes
ativas; busca dirigida reaproveitou guard pré-deparse013 e contexto T2/Q3 fornecido
pelo coordenador. Nenhuma nota durável escrita ou handoff de outra frente reclamado.
