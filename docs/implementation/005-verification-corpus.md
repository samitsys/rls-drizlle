# Implementação 005 — especificação e integridade do corpus

Executor: `@qa-specialist`, não revisor final. Data UTC: 2026-11-04.
Status entregue para **InReview**, sem QA PASS ou Done concedido pelo autor.

## Resultado delimitado

Entregues `docs/testing/verification-corpus.json` (schema 1.0.0), documento de
leitura e validator/test privado TypeScript + `node:test` no path da story.
Não há novas dependências, runtime/exports, app, SQL executor, publicação ou escrita
remota. Não foi lido `.env` nem executado/instalado banco. Sem Git no ambiente;
`/Users/satanare/RTK.md` herdado não encontrado.

34 IDs indexados; 15 casos detalhados (seis core parciais specified + nove futuros
blocked); 19 adiamentos explícitos; zero executed. Os casos trazem pré-condições,
roles/fixtures/dados, ações/resultados, contraprovas, dependências e limites.
AUTH/CTX completos, DI/HTTP/SQL/TYPE/PACK continuam sem comprovação integrada.

As fontes independentes são a estratégia §3, matrizes 03/05, registro S01–S14 e
TSVs de disposição. Universo completo matriz↔TSV verificado (292/72), sem
renumeração; melhorias intersectam capacidades selecionadas. Os hashes específicos
estão em `docs/implementation/evidence/005-corpus-validation.json`.
Não houve nova consulta à referência ou registry. A baseline externa é somente a
proveniência histórica registrada nas fontes locais, não auditoria nova.

## Evidência implementada versus especificada

| Objeto | Resultado / limite |
| --- | --- |
| Parse e integridade do JSON | Executados; não são provas de isolamento. |
| Validator/testes privados | 68 testes de integridade passaram, sem fail/cancelled/skipped/todo; compilação estrita e lint focal exit0. |
| Negativos de integridade | Corrompem JSON em memória e fontes em fixture copiada; assert.throws exige rejeição. Não são operações de segurança/SQL executadas. |
| Evidência 002 | Testes/títulos/hash/gate/run inspecionados e ligados aos seis subcasos internos; 67 testes históricos não reexecutados ou somados ao corpus. |
| Casos futuros | Nove blocked; nenhum SQL, HTTP, tipo Drizzle completo ou consumer executado. |
| Exemplo | Somente pré-condições/passos documentados; sem app/executor fake. |
| Gates raiz | PENDENTES de fan-in serializado pelo coordenador; nenhum total raiz declarado nesta entrega. |
| G3/G4/G5 | G3 continua bloqueado; G4/G5 não aprovados. |

## Ambiente e comandos efetivamente executados

Node **v26.13.0** explicitamente selecionado:
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`.
O `node` default do shell foi observado como v24.21.0 e **não foi usado** para
compilar/executar esta entrega. npm observado 11.20.0, TypeScript 7.0.2 e oxlint
1.91.0 da instalação existente; darwin/arm64. Sem install.

Sandbox criado exclusivamente para 005:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/story005-i31jD9`.
Cópias reais de corpus/fontes/gate/run/teste 002 e manifests necessários ao lookup;
sem alias ou symlink de distribuição. Tipos Node resolvidos da instalação existente
durante compilação do arquivo fonte, sem importar runtime de produto. Saída somente
em `<sandbox>/packages/tenancy/.test-dist`, nunca na árvore compartilhada.

Comandos abaixo executados a partir da raiz, usando o Node absoluto acima:

```sh
node --version
node node_modules/typescript/bin/tsc --version
node /Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js --version
node node_modules/oxlint/bin/oxlint packages/tenancy/tests/verification-corpus.test.ts --deny-warnings
node node_modules/typescript/bin/tsc --ignoreConfig --target ES2024 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck false --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noImplicitOverride --noFallthroughCasesInSwitch --verbatimModuleSyntax --noEmitOnError --types node --rootDir packages/tenancy --outDir /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/story005-i31jD9/packages/tenancy/.test-dist packages/tenancy/tests/verification-corpus.test.ts
```

Todos exit0. O relatório de evidência preserva argv absolutos, UTC e outputs.
Execução de teste final com cwd `/`:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node --test /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/story005-i31jD9/packages/tenancy/.test-dist/tests/verification-corpus.test.js
```

Exit0, 68 testes, pass68/fail0/cancelled0/skipped0/todo0. Uma execução inicial de
65 testes também passou; depois foram adicionados controles de remoção do detalhe
obrigatório/representativo e joins em arquivos independentes, gerando 68. Não somar
runs repetidos nem interpretar contagem como cobertura de segurança.

Checagem documental em `2026-11-04T17:40:28.162Z`, Node inline com fs/assert/crypto:
exit0; sete paths próprios, 14 links locais resolvidos, três JSONs válidos, 21 hashes
de inputs conferidos e stdout final idêntico byte a byte ao capture do sandbox;
fences balanceadas e sem trailing whitespace. Resultado documental somente.

## Validação pendente / handoff

`npm run lint`, `npm run typecheck`, `npm test` e `npm run build` **não foram
executados pelo executor 005**. Restrição expressa: worker 004 usa saídas
compartilhadas; test/build e limpezas devem ser serializados pelo coordenador.
Lint focal e compilação isolada não substituem regressão raiz. Os quatro comandos
têm `status: pending-fan-in` e `exitCode: null` em
`docs/implementation/evidence/005-corpus-gates.json`.

Revisor independente precisa conferir semântica dos oracles, ligações reais,
escopos históricos, segurança contra falsos positivos e gates raiz. Integridade
não autentica evidência de execução nem aprova o próprio autor. CodeRabbit não
executado (sem Git/habilitação declarada), sem resultado limpo simulado.

## Correções QA — TEST-005-01 / TEST-005-02

Executor original `@qa-specialist`, não revisor. Inventário completo do gate FAIL:
dois findings medium, nenhum descartado/deferido. O relatório e resultados acima
permanecem históricos da entrega inicial; não foram reescritos como aprovação.

| Finding | Resolução do executor, sujeita a re-review |
| --- | --- |
| TEST-005-01 | FIXED: todos os destinos de `capacidades_planejadas` de **todas** as melhorias são resolvidos no universo independente da matriz antes de qualquer interseção. Negativos acrescentam `/P9-99` sem apagar destinos válidos em P1-H1 selecionada e P5-M10 não selecionada. |
| TEST-005-02 | FIXED: cada um dos seis IDs exige seu detalhe literal `.core`, `implemented-core`, lane `unit` e histórico válido já conferido no loop de casos. Seis negativos substituem core por HTTP planned/blocked, com índice consistente, fixture HTTP e histórico removido. Controle positivo adiciona AUTH-01.http mantendo core e é aceito. Não há limite tautológico de quantidade de casos. |

Somente validator/testes privados, este relatório, story e novas evidências 005
foram alterados/criados. Corpus, matrizes/TSVs, reviews, gate FAIL e evidências
iniciais permanecem intactos. Não há auth/SQL/HTTP/consumer novo ou executado.

### Execução focal red → green

Sandbox próprio preservado:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/005-corpus-qa-fixes-TYysO9`.
Node26.13.0 absoluto, TS7.0.2, oxlint1.91.0 e @types/node26.6.6 existentes.
Compilação ESM/NodeNext estrita com `skipLibCheck=false`, flags equivalentes à
entrega inicial e emissão somente em `<sandbox>/packages/tenancy/.test-dist`;
execução `node --test <sandbox>/packages/tenancy/.test-dist/tests/verification-corpus.test.js`
com cwd `/`. Nenhuma limpeza/build/test do workspace compartilhado.

- Antes dos guards: compilação exit0; novos testes contra validator ainda antigo
  deram **exit1**, 77 testes/69 pass/**8 fail**, zero cancel/skip/todo. São as seis
  substituições core e os dois joins mistos; prova da reprodução, não teste verde.
- Após guards: lint focal exit0, compilação estrita exit0 e **77 pass**, zero
  fail/cancelled/skipped/todo, teste exit0 em `2026-11-04T17:58:42.725Z`.
  O controle positivo adicional permanece aceito. Nove testes novos de integridade,
  não nove casos de segurança ou soma com os runs anteriores.
- Argv completos, UTC/exits, hashes reais e outputs/excerpts em
  `docs/implementation/evidence/005-corpus-qa-fixes-validation.json`. Captures
  integrais `red.json`/`green.json` e hashes estão identificados no sandbox retido.

Comparação documental final exit0 em `2026-11-04T18:01:52.365Z`: 13 hashes
preservados, hash do validator/captures/comandos/exits conferidos e seção QA Results
da story idêntica byte a byte à anterior. A primeira comparação detectou metadata
`stderr` omitida no registro red; corrigida para a string vazia efetivamente capturada,
sem mudar resultados dos testes. Registro na evidência nova.

Os quatro gates raiz **após as correções** estão pendentes do coordenador,
serializados com a reserva de outputs do QA004. Registro novo em
`docs/implementation/evidence/005-corpus-qa-fixes-gates.json`; o fan-in anterior
de 170 testes é histórico e não substitui a regressão destas correções.
Reenviado em **InReview**, sem PASS/Done. QA Results/histórico FAIL preservados;
revisão independente decide fechamento. **G3 continua bloqueado; G4/G5 não aprovados.**
