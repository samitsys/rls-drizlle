# 011 — Triagem focal de SQL01-SETTER-FAULT

**FOCAL_DIAGNOSTIC_CANDIDATE_READY_REQUIRED_EVIDENCE_MISSING.** A causa original
não é recuperável dos dados retidos. Candidato de observabilidade autorado, não
aplicado, não compilado e não executado. Isso **não explica a falha específica**,
não demonstra bug de produção e não autoriza aceitar outro SQLSTATE.

## Evidência reaproveitada, sem repetição de teste

Input: [`011-native-sql-execution.json`](evidence/011-native-sql-execution.json), SHA-256
`0bbc2089122bfa1120ea4066dd5aa3bdb79200132c495aa0b0b47a1e81d2abfd`.
Source realmente executado: produção NEW
`b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab` e TestV4
`68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`.
**Não** se usou o overlay observer25/child `6f5a68c9…`, que permanece imutável.

- stdout nativo: **2.879 bytes**, SHA-256
  `d1fa7b41d2f97da43aa20e62c7f435208f8e398fbaa22e598b31205ac7641ef6`;
  contém apenas report sanitizado e `RUNTIME_RESULT`. stderr: **zero bytes**.
- Quatro IDs AUTH/CTX concluídos; setter interrompido; quinze IDs posteriores não
  alcançados. Isso não é matriz RLS completa. Subpool setter:
  created1/acquire3/release3/remove1 e fechamento confirmado.
- Pelo fluxo V4, preparo de role/PG18.6, linguagem/USAGE, DO e setting NULL precedem
  o terceiro checkout. A interrupção é anterior ao quarto borrow, mas os totais
  **não demonstram work0, descarte da unidade ou qual assertion falhou**.
- `setterFaultEvidence` e `discardEvidence` estão vazios. V4 só publica o primeiro
  após terminar todas as assertions, substituição, controle B, oracles e cleanup.
- V4:309–319 valida classe/query/params/cause/code/message/detail. A mesma região
  também pode ser interrompida por falha transacional ou pelas assertions seguintes.
  `executeRlsFixture` em `rls-fixture.ts:116` e `safeCode` no harness reduzem erros
  arbitrários/assertions a `PRIVATE_FAILURE`; main ainda assertava `result.ok`.
  Não foram retidos stage, operador, SQLSTATE efetivo, query fingerprint ou causa.

**Não há base para atribuir a falha a SQLSTATE incorreto, contrato de erro,
preflight, descarte, assertion específica ou produção.** Outro leitor não pode
reconstruir campos que nunca foram registrados. A evidência indispensável é o erro
retornado antes de sua validação e a primeira falha antes do collapse/cleanup.

## Candidato focal congelado

Somente target futuro `packages/tenancy/tests/sql-executor.integration.ts`, em TMP
próprio; baseline real do target **ausente / SHA null**. O JSON novo contém UTF-8
integral do parent e candidato, diff, hashes e mapa das linhas. Nenhum apply.

| Objeto | SHA-256 |
| --- | --- |
| Parent V4, 43.509 bytes / 657 linhas | `e15c07e9e53c5a1e64cf9818181ef58becba9a12cfe779a9c94bc35d1209b257` |
| Candidato, 56.267 bytes / 893 linhas | `5418d644303d8bdba3c297b4b65a7e99321107ea37e3c15745ce1bb0b53a2c9c` |
| Diff V4 → candidato | `e590d6fa8bc67d901c63ea112961201076f029bc9220d318995b66017eadd0a9` |

### Captura sanitizada, não correção funcional

- Noventa sites constantes before/after: role, linguagem, DO, missing setting,
  factory, unidade transacional, cada grupo de validação, descarte/end/remove,
  substituição/backend antigo ausente, B, oracles e cleanup.
- `sourceLine` aponta para a **chamada literal de mark no próprio candidato**,
  conferida por texto. Não é stack nem afirmação de linha de throw recuperada.
- O callback original de `assert.rejects` captura a rejeição **antes da primeira
  assertion**. Capturas distintas guardam falha de preparo/validação/work,
  primário do pool, cleanup e erro propagado, antes do `safeCode` externo.
  `transaction-rejection` é observação esperada, não finding; `lastStage` pode ser
  cleanup. A localização inicial vem dos eventos de falha preservados, não do
  último estágio isolado.
- Metadados: classe fechada (`AssertionError`, `DrizzleQueryError`, `DatabaseError`,
  `AggregateError`, `Error` ou tipo de primitive), operador em whitelist, SQLSTATE
  somente se string casar com `^[0-9A-Z]{5}$`, query pública somente como SHA-256
  e flags de igualdade com setter/preflight conhecidos. `expectedSqlstate:'42602'`
  é expectativa constante, **não um código observado**.
- A leitura pública de `Error.cause`/`AggregateError.errors` produz só esses fatos
  sanitizados, com rotas numéricas e limites explícitos. Nenhum objeto Error/cause,
  query, params, message, detail, stack, DSN ou AssertionError.actual/expected vai
  para o diagnóstico. Os textos/assertions originais continuam privados no teste.
- Limites: 128 marcas, 16 capturas, 12 fatos por captura, profundidade4 e até8
  membros por AggregateError. Truncamento e erro do coletor ficam explícitos.
  O coletor não lança, não substitui exceções, não instala handlers globais e não
  altera driver/query. Primitive throw é classificado sem testar truthiness.
- Os mesmos objetos continuam propagados. Quando já havia aggregate de cleanup,
  preserva-se sua construção e a ordem `[primary, ...cleanup]`, inclusive
  undefined/null. Counters progressivos são cópias dos campos próprios existentes.

### Seleção fechada

Exige exatamente `--case SQL01-SETTER-FAULT`; args ausentes, extras ou desconhecidos
falham **antes de Docker**. O futuro executor precisará encaminhá-los ao artefato
fresco admitido; nenhum runner/script/config foi alterado aqui.

Report futuro declara `selectedCases`, os **19 IDs não executados** e flags
`focalStarted`, `focalAssertionsCompleted`, `focalCaseCompleted`. Mantém
`complete:false`, `sqlSubsetCompleted:false` e exit não zero; nem sucesso focal
pode parecer full-matrix green. Não há tolerância automática ou continuação após
erro. Os quatro IDs AUTH/CTX concluídos historicamente não serão repetidos.

Todos os corpos dos vinte IDs continuam no source/grafo. Os outros três targets
V4, tipos/negativos e schema não foram alterados. Conferência textual do delta:
**41 assertions do setter e 4 do ownedPool**, em mesma ordem, e os mesmos
**4 oracleRls do setter**, sem alterar a implementação fechada do oracle18.
Continuam exigidos 42602, query/params/cause/textos exatos, work0, release(true),
end/remove1, client substituto/PID distinto, backend antigo ausente e B exato.
Isso é conferência textual do autor, **não typecheck, teste ou QA independente**.

## Execuções e limites

| Execução | Motivo / resultado |
| --- | --- |
| Triagem de dados, antes da interrupção | Reaproveitou raw/source/helper públicos; causa não retida; zero testes. |
| Retomada pontual | DNS `getaddrinfo ENOTFOUND api.openai.com` foi falha do provedor, não finding do produto. Nenhum TMP anterior da triagem encontrado. |
| Autoria focal | Um TMP owned, source V4 exato, diagnóstico e seleção; zero execução do candidato. |
| Conferência textual | Hashes, linhas/sites, assertions, corpos não selecionados e privacidade; sem parser TS/checker. |
| Selagem e cleanup | Bytes preservados nos dois records novos antes de remover apenas o TMP próprio; conferência de ausência. |

Falhas próprias de instrumentação registradas no JSON: leitura ampla anterior
imprimiu prepare.stdout e truncou; leitor anterior tratou lista como dict; nesta
retomada, auditor textual inicialmente exigiu por engano5 oracles, embora o parent
contenha4. Corrigiu-se só o coletor para derivar a contagem do parent, sem mudar
source ou repetir teste/checker. Não são findings do produto.

**Nesta tarefa: DB/DO/probe/runtime/testes/TSC/emissão/JS/install/gates = zero.**
O histórico continua uma lane SQL runtime1, full1/target1/emitter2/wrapper0 com sete
tuplas autorizadas; não tsc PASS nem G4. Observer25/child não executados por este
autor; parent proxy é outro owner e não foi alterado. Produção NEW5 e records V4/
observer/native preservados. Nenhum MCP/subagente/supervisor/monitor novo ou escrita
no registro do coordenador. Cleanup histórico foi reaproveitado, não reexecutado.

Próximo passo, **somente após despacho**: QA focal, admissão do grafo completo e
artefato fresco no ambiente Node26.13.0/TS7/RC.5/pg8.23.1, seguidos de uma única
execução setter justificada/registrada antecipadamente pelo coordenador. Este
record não concede essa autorização. AC3 hidden rollback continua não aceito;
G4/G5 sem waiver, sem avanço de story ou aprovação própria.

Memória consultada: **sim, contexto anterior reaproveitado; nenhum novo MCP**.
