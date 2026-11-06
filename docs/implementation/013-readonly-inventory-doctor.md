# 013 — Inventário/argv/outputs: autoria e verificação focal offline

Data: 2026-11-04. Executor: **Dex / @dev**. Estado: **InProgress**.
Estado atual: **cinco arquivos de produção pg-only escritos e congelados** para o
TestExecutor; parsers/testes offline preservados. Grafo completo de produção focal:
**tsc nativo exit0/zero diagnósticos e 30/30 unitários pass**. Main ESM/shebang,
controle de sessão e consultas de catálogo implementados, **ainda não executados
contra PostgreSQL**. Registro literal Data incorporado: três deparses/identidades,
com replay puro de 12 positivos e 24 negativos. CLI/PG conectados continuam sem
prova e bloqueados por **SEC010-HOST-01**; não usar a host helper em remediação.
Review/QA continuam pendentes. Não é QA PASS/G3/G4/G5/G6.
Histórico de autoria, baseline22, remediações e verificações preservado abaixo.

## Escopo e proveniência

Despacho explícito: cinco arquivos de código/testes disjuntos de 009/010, story e
estes dois registros próprios, previstos na File List. Os registros são manuais;
não representam emissão de outputs de build/testes. Nenhuma mudança de contrato
canônico, dependência, manifesto, config, script, export ou fixture010.

Lidos: [story atual](../stories/013-readonly-inventory-doctor.md),
[contrato CLI v1](../planning/cli-contract.md),
[plano integrado](../planning/integrated-execution-waves.md), AGENTS/README,
constitution, arquitetura e ADR0006. As fontes já autorizam parsing declarativo,
argv estrito e saída sanitizada; matcher de policy continua condicionado à fixture
e decisão concreta da fase integrada. `RTK.md`, `docs/framework/*` e os fallbacks
configurados em `docs/architecture/` não existem; não se inferiu seu conteúdo.
Git ausente conforme ambiente; nenhum comando Git ou inicialização executado.

Memória consultada: **sim**, pelo resumo fornecido do coordenador
`Nortrez/rls-drizzle`: 006 Done/QA PASS da investigação; 009 fase B e 010 offline
em andamento. MCP indisponível informado, sem recuperação nem handoff MCP aqui.

## Interfaces privadas offline — implementadas e congeladas

Nenhuma delas foi exportada pelo pacote ou por um subpath.

| Arquivo | Interface / comportamento |
| --- | --- |
| `src/cli/inventory.ts` | `parseInventoryJson(source: string): InventoryParseResult`; sucesso `{ok:true, inventory:InventoryV1}`, falha `{ok:false, code:InventoryErrorCode}` sem detalhes privados |
| `src/cli/argv.ts` | `parseCliArgv(argv: readonly string[]): ArgvParseResult`; união `command`/`help` ou erro seguro com intenção `json`; argv sem executable/script |
| `src/cli/output.ts` | `formatCliOutput(input: CliReportInput): CliOutput`; strings `stdout`/`stderr` e `exitCode` 0–5, sem escrever streams |
| `src/cli/output.ts` | `formatCliHelp(command?: CliCommand): CliOutput`; texto/exit0 e stderr vazio, inclusive após `--json --help` |

### Inventário

- Todos os campos v1 são obrigatórios; unknown fields, membros JSON duplicados
  (inclusive aliases Unicode escapados), tabelas `(schema,name)` repetidas e tipos
  desconhecidos são rejeitados. JSON é lido como texto, nunca importado/executado.
- `schemas` é lista não vazia e única. Cada tabela pertence a um schema declarado.
  `emptyIntent:true` exige `tables:[]`; `false` exige tabela presente. Não se infere
  cobertura de schemas não declarados.
- Identificadores físicos separados e exatos: string não vazia, Unicode bem formado,
  até **63 bytes UTF-8**, sem controles Unicode Cc ou U+2028/U+2029. Case, espaços
  (inclusive nas bordas), Unicode, pontos, vírgulas e aspas literais são preservados;
  não há trim, folding, normalização Unicode, splitting, truncamento ou geração SQL.
  JSON contém nome físico, não texto SQL quoted: `"Fixture Text"` no JSON representa
  o nome `Fixture Text`; aspas que façam parte do valor continuam parte do nome.
  Perfil offline limitado a UTF-8/NAMEDATALEN=64 padrão; outros builds/encodings são
  unsupported até perfil próprio. A fase conectada deverá verificar essa premissa.
- `settingKey` conserva a gramática lowercase de dois componentes da arquitetura.
  `tenantColumnType` deve coincidir com `tenantIdType`, ambos text/uuid. Os booleanos
  `requireNotNull` e `forceRls` descrevem expectativas explícitas, sem coerção.
- Nome privado concretizado para a referência: `policyProfile`, token
  `[a-z][a-z0-9-]{0,62}`, sem whitespace externo. É referência **opaca**: nenhum ID
  reconhecido, template ou matcher implementado. A fixture unitária usa um token
  deliberadamente não reconhecido para não fingir suporte. A fase conectada deve
  revalidar contrato e suporte antes de comparar catálogo ou produzir conformant.
- Shared exige `justification` não vazia, sem controles/whitespace externo; campos
  tenant em shared e justificativa shared em tenant são contradições rejeitadas.
  Resultado válido é uma cópia congelada, mas continua declaração do operador.

### Argv

Sintaxe privada escrita para a futura ligação, **não CLI executável nesta fase**:

```text
inventory --inventory PATH [--json]
doctor --inventory PATH --connection-env NAME [--json]
help [inventory|doctor]
--help
```

Flags podem anteceder/suceder o comando. Não há aliases, `--flag=value`, `--`,
comandos múltiplos, unknown/duplicadas, posicional de arquivo, dry-run, batch ou fix.
`--connection-env` só cabe em doctor e exige nome ASCII de env, não valor/assignment.
URLs/DSNs e strings libpq são recusados em qualquer posição, antes de help. Flags
fornecidas continuam sendo validadas com help; help dispensa os campos obrigatórios.
Nenhuma leitura de env/arquivo, fallback `DATABASE_URL`, `.env`, conexão ou stream.
`DATABASE_URL` só pode ser selecionado explicitamente como NAME, nunca herdado.

### Saída

`CliReportInput` recebe comando/status, intenção JSON, contagens `scope.schemas` e
`scope.tables`, checks/códigos/limitações allowlisted. `command:null` só é aceito
para usage-error antes de selecionar um comando, sem inventar doctor. Identidade
opcional de finding: `tableIndex` zero-based do inventário, nunca nomes físicos,
role, tenant ou principal. Índices/contagens são inteiros seguros não negativos.

JSON contém `schemaVersion:1`, `command`, `status`, `scope`, `checksExecuted`,
`findings`, `limitations`, `summary`, em uma linha terminada por newline. stderr
separado usa apenas status/códigos estáveis. Campos extras e erros aninhados não são
projetados; não existe API de serialização de erro bruto. O integrador deve manter
essa fronteira também no catch de login/query/cleanup e em seus próprios logs.

| Status | Exit retornado |
| --- | --- |
| conformant | 0 |
| findings | 1 |
| usage-error | 2 |
| execution-error | 3 |
| inconclusive / unsupported | 4 |
| cancelled | 5 |

`partial`/6 não existe na união e é recusado em runtime pelo formatador. Conformant
sem checks ou com findings é recusado, assim como findings vazio. Limitações
`DECLARED_SCHEMAS_ONLY`/`NO_ISOLATION_PROOF` são acrescentadas sempre; inventário
acrescenta `INVENTORY_ONLY`/`POLICY_RECOGNITION_PENDING`. Estados não conclusivos
acrescentam `INCOMPLETE_EXECUTION`, sem flag completed. O formatador não verifica
se checks foram realmente executados: essa responsabilidade é da integração/testes
reais futuros; códigos de catálogo nos tipos não implementam checks de catálogo.

## Testes escritos — registro inicial antes da execução focal

- `tests/inventory.test.ts`: raízes/campos/versão/tipos inválidos, omissão/vazio,
  multi-schema, quoted/qualificados/injeção, duplicatas de chave/tabela/schema,
  conflitos tenant/shared, tipos coerentes, perfil apenas declarativo, congelamento
  e canários de parse/nested errors. Recusa objeto sem executar coerção `toString`.
- `tests/cli-contract.test.ts`: comandos/flags/valores, DSN em posições distintas,
  help textual com JSON, estados/exits 0–5 e recusa 6, JSON separado de diagnóstico,
  contagens/índices/códigos inválidos, canários e `toJSON` de erro que não deve rodar.

São testes unitários offline; **não provam** DB/HTTP, leitura segura de arquivo,
login/query/cleanup reais, bin empacotado, sinais ou ausência de hang. Não se usou
mock como evidência de DB/HTTP. AC1/2/5 têm autoria parcial, validação pendente;
AC3/4/6 e o restante dos AC ficam pendentes integralmente.

## Execuções e limites — registro inicial de autoria

Uma execução shell, motivo novo: proveniência estática dos arquivos escritos.

```sh
shasum -a 256 packages/tenancy/src/cli/argv.ts packages/tenancy/src/cli/inventory.ts packages/tenancy/src/cli/output.ts packages/tenancy/tests/inventory.test.ts packages/tenancy/tests/cli-contract.test.ts docs/planning/cli-contract.md tsconfig.base.json
```

Exit **0**, sem emissão/execução de código. Inspeção por read/glob/grep/patch além
disso, incluindo conferência de imports e ausência de `any`/supressões nos três
sources, não é lint/typecheck nem prova de correção. Não houve repetições de gates,
falha própria de execução ou retrabalho de prompt; a continuação após interrupção
preservou os arquivos já escritos. Hashes abaixo e no [registro JSON](evidence/013-doctor.json).

| Input | SHA-256 |
| --- | --- |
| `src/cli/argv.ts` | `57f255c6eec2e825fd567582d5b88feeb4507827226a60fc5aa66ebf4ad0efee` |
| `src/cli/inventory.ts` | `44d94564ad9585397031b0fcf291a188565c57f55e0ef92a956de56940f191b0` |
| `src/cli/output.ts` | `240d2753211e2f95cf2c6f5fc0c65fb6a970790db77fe62deb4fa3e203ee81d4` |
| `tests/inventory.test.ts` | `1db672ed5c7cddfecc275f709870348f211f20191cd68194a7a970145eee947a` |
| `tests/cli-contract.test.ts` | `ed8df31bde6cc6acdb7d2af003363d543fb56c6b14f42734f29ef4f3993ecb5e` |
| `docs/planning/cli-contract.md` | `6e39fcea9e973538421e130fff4e240eb7c112bb5c7645f4627adef698ffd679` |
| `tsconfig.base.json` | `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036` |

Paths source/test relativos a `packages/tenancy/`. Nenhum Node/npm/DB foi chamado;
Node 26.13.0 é alvo exigido, não versão executada nesta autoria. Nenhum install,
lint/typecheck/test/build/CLI, processo filho, Docker, socket ou recurso externo.
`dist/`, `.test-dist/` e outputs compartilhados não foram gerados/limpos/tocados.
Nenhum temporário/recurso próprio foi criado; não há cleanup pendente desta fase.
Arquivos de autoria listados são a entrega intencional, não resíduos de execução.

Último gate verde histórico referido pelo plano, **não reexecutado nem aplicável
ao código novo**: `008-gates.json`, SHA-256
`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`.

## Parada e handoff

Parar **InProgress** após esta autoria, sem aguardar/pollar 009/010. Antes de
compilar/executar a integração: conferir 009/010 Done, handoff congelado e liberação explícita do
coordenador. Revalidar `policyProfile`, gramática e argv privados; fixar perfil
reconhecível da fixture antes do matcher. Depois integrar main/doctor/index,
sessão READ ONLY, classificação e cleanup real, com shebang/filhos/sinais/tests
PG próprios. QA-C executa os gates no fan-in serializado, sem usar outputs stale,
omitir estes inputs ou atribuir aprovação ao autor. Bin/consumidor continuam 014.

## Verificação focal nova autorizada — 2026-11-04

### Motivo, snapshot e isolamento

O coordenador liberou especificamente a lane focal na story e no novo despacho.
Motivo novo: 009B encontrou quatro TS2420 além dos três TS2307 aceitos. Não houve
waiver adicional nem autorização de emissão integrada. Não se repetiu o gate raiz
do QA: esta execução verifica **apenas** os parsers/formatadores e dois unitários,
sem importar ORM/pg/Nest ou afirmar que o restante do produto compila.

Sandbox owned criado e removido na mesma execução:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/dev013-focal-sv_vbj1s`.
Os cinco arquivos foram copiados fisicamente, sem mudanças, preservando a topologia
`packages/tenancy/src/cli/` e `packages/tenancy/tests/`. Nenhum import próprio extra
foi necessário. Base config e manifests foram copiados fisicamente para preservar
as opções e a interpretação ESM; nenhum script npm foi chamado. Somente o
`node_modules` da raiz do sandbox foi symlink para o tooling instalado, permitido
para este teste interno; **não é consumer PACK**. PATH usou Node26 explicitamente;
env dos filhos foi mínimo, sem herança de credenciais/DSN/`NODE_OPTIONS`.

Hashes dos cinco inputs e da base permanecem os da tabela inicial. Suportes copiados:

| Input adicional | SHA-256 |
| --- | --- |
| `package.json` | `b15a7ddcf575393a18013bb95188accc0e6997a26c563e987ec271e34d4356a3` |
| `packages/tenancy/package.json` | `17247e3632761e84211239ca3ac4f4d017bf40e112149f2b105c6b1d266d8f87` |

Os hashes das cópias foram comparados antes da execução; os oito inputs do checkout
foram conferidos novamente depois e estavam inalterados. **Nenhum diff proposto**:
não foi descoberto erro próprio que exigisse corrigir a cópia ou o checkout. O
resultado executado pertence exatamente ao snapshot copiado, não a código corrigido.

### Config focal e compilação nativa

Config criada **só no sandbox**, em `packages/tenancy/tsconfig.focal.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "rootDir": ".", "outDir": "./focal-dist" },
  "files": [
    "src/cli/argv.ts",
    "src/cli/inventory.ts",
    "src/cli/output.ts",
    "tests/inventory.test.ts",
    "tests/cli-contract.test.ts"
  ]
}
```

Todos os flags da base copiada foram herdados, sem override de rigor:
`target:ES2024`, `module:NodeNext`, `moduleResolution:NodeNext`, `strict:true`,
`skipLibCheck:false`, `noUncheckedIndexedAccess:true`, `exactOptionalPropertyTypes:true`,
`noImplicitOverride:true`, `noFallthroughCasesInSwitch:true`, `verbatimModuleSyntax:true`,
`forceConsistentCasingInFileNames:true`, `noEmitOnError:true`, `types:["node"]`.
Não houve stripping, transpile-only, `noCheck`, diagnóstico excluído ou waiver.

Comandos efetivamente executados (`$S` é o sandbox acima; `$NODE` e `$TSC` abaixo):

```sh
NODE=/Users/satanare/.nvm/versions/node/v26.13.0/bin/node
TSC=/Users/satanare/dev/rls-drizzle/node_modules/typescript/bin/tsc
$NODE --version
$NODE $TSC --version
$NODE $TSC -p "$S/packages/tenancy/tsconfig.focal.json" --pretty false --listFiles
$NODE --test --test-reporter=tap "$S/packages/tenancy/focal-dist/tests/inventory.test.js" "$S/packages/tenancy/focal-dist/tests/cli-contract.test.js"
```

| Execução | Motivo | Exit / resultado |
| --- | --- | --- |
| Descoberta inicial por shell | Localizar runtime/tooling, sem compilar | 1: glob zsh sem match em `/opt/homebrew/opt/node*`; **falha própria da instrumentação**, sem outputs/testes |
| `$NODE --version` | Comprovar runtime exato | 0; `v26.13.0` |
| `$NODE $TSC --version` | Comprovar compilador congelado | 0; `Version 7.0.2` |
| tsc focal nativo | Verificar o snapshot novo, antes dos testes | **0; zero diagnósticos, stderr vazio** |
| node:test dos dois JS emitidos | Provar unitários somente após compilação limpa | **0; 22/22 pass, 0 fail/cancelled/skipped/todo**, stderr vazio |
| `python3 -` read-only dos registros | Conferir JSON, 22 casos únicos, flags herdados, hashes de source/base e ausência do TMP | 0; `DOCUMENTARY_RECORD_VALID`; não é gate de produto |

O launcher oficial `typescript/bin/tsc` executou o TypeScript 7 instalado; não houve
API alternativa de emissão. `--listFiles` enumerou 209 arquivos, sem Drizzle,
`@types/pg` ou Nest. Foram emitidos exatamente cinco JS, exclusivamente em
`$S/packages/tenancy/focal-dist/`. As configs/inputs do produto completo não foram
alterados para obter esse resultado focal. Não se aplicou o waiver nem se alegou G3.

### Casos realmente executados e canários

Onze testes em cada arquivo, 22 no total. Foram exercitados sucesso text/uuid,
multi-schema e inventário vazio intencional; omissões/unknowns/tipos/duplicatas/
conflitos/quoted e coerção recusados; comandos/flags/valores/DSN inválidos; help
textual com `--json --help`; todos os estados 0–5 e recusa de partial/6; JSON sem
prefixos, limitações, contagens/índices e estados inconsistentes recusados.

Canários executados: DSN/password, tenant, principal, SQL/params e nested
`AggregateError` não aparecem nos retornos de erro/outputs sob teste. O `toJSON`
hostil do erro não foi invocado; o objeto não-string não executou `toString` no
parser. Isso prova somente os paths unitários dos parsers/formatadores. Não prova
sanitização de login/query/cleanup reais, comportamento de processo CLI, sinais,
DB/HTTP ou segurança RLS. `policyProfile` continua referência opaca, não garantia.

Hashes dos logs capturados em memória, antes do cleanup:

| Output | SHA-256 |
| --- | --- |
| tsc stdout, inclusive lista de arquivos/paths do sandbox | `8f77415c464057472dfcd55007e8124e818223a89148ef1a7f33357d46d04977` |
| node:test stdout TAP | `99a85bf0e8e194a2cb1477b1c889edc83174afa94054ecff0bdae4ec36a386dc` |
| stderr vazio em todos os quatro filhos | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |

TAP final: `tests 22; suites 0; pass 22; fail 0; cancelled 0; skipped 0; todo 0`,
`duration_ms 55.549291`. Duração observada, sem claim de benchmark.

### Finding original — interoperabilidade quoted com 010 (histórico pré-correção)

**013-FOCAL-01 — pendente antes da integração conectada.** Inspeção dos arquivos
`tests/fixtures/rls-text.sql` e `rls-uuid.sql` confirma nomes físicos que a gramática
atual recusa: schemas `Fixture Text`, `Fixture Override` e `Fixture UUID`; UUID usa
também `Parent Records`, `Child Records`, `Tenant ID`, `Parent ID` e `Value`.
Os valores de inventário seriam esses nomes físicos, sem as aspas sintáticas SQL;
espaços/uppercase já os tornam inválidos, mesmo sem incluir `"` no JSON.

Logo, **não há interoperabilidade direta entre o parser atual e essas fixtures**.
Os unitários verdes verificam a recusa declarada, não resolvem a divergência.
Diagnóstico é estático, pela gramática e DDL lidos; nenhuma fixture/DB foi executada
nesta lane. Não se mudou contrato para passar teste, não se editaram fixtures nem
se implementou matcher/catálogo. Coordenador/Architect devem decidir o alinhamento
antes do doctor real; o desenho de perfil exato segue sendo trabalho separado.

### Cleanup, checkout e parada

Os quatro filhos foram aguardados, seus process groups consultados: nenhum
remanescente. O `finally` removeu somente o TMP owned exato, incluindo seu symlink
(sem seguir o destino), e verificou que o path não existia mais. Resultado:
`sandboxRemoved:true`, `survivingProcessGroupsBeforeCleanup:[]`, `ownedChildrenRemaining:0`.
Sem DB/socket/Docker, install ou modificação de node_modules, source/test,
manifests/configs/scripts/exports ou `dist/.test-dist` compartilhados.

No repositório, esta retomada edita **somente** story/relatório/evidência próprios.
Não houve red/green ou rerun de compilação/unitário, pois o snapshot passou de
primeira; a falha de descoberta inicial é instrumentação, não diagnóstico do código.
Memória consultada: sim, resumo do coordenador/contexto anterior reaproveitados,
sem nova consulta rotineira nem handoff MCP. Parada **InProgress**, sem QA/Review/Done
global e sem liberar emissão integrada ou doctor conectado.

## Correção por findings reais — 013-FOCAL-01 e LINT-013-01

### Autorização, segurança e limite

A nova rodada foi motivada pelo finding real de nomes físicos. O baseline focal
22/22 não foi reexecutado por inércia. Consultado o desenho final
[013-doctor-profile-design.md](013-doctor-profile-design.md): nomes/metadata deverão
ser comparados por igualdade/binds separados; o registro de deparse reconhecido
continua sem evidência positiva, sem matcher implementado nesta entrega.

O experimento começou somente no TMP `dev013-fix-7kazr5cu`. Durante a execução,
o coordenador informou que QA009 havia concluído a captura congelada e **liberou a
escrita dos arquivos013**, além de realocar argv para LINT-013-01. É liberação
superveniente de dependência, não retrabalho de prompt. O relatório independente
`docs/qa/009-type-blocker-review.md`, linhas132–134, foi lido sem modificação.
Nenhum source009, QA, plano, manifesto, configuração ou output compartilhado mudou.

### Correção implementada

- Nomes físicos são dados exatos, não SQL: aceitam case/espaços/pontuação/Unicode,
  com `isWellFormed()` e `Buffer.byteLength(...,'utf8') <= 63`. NUL/controles Cc e
  separadores U+2028/U+2029 continuam recusados. Sem strip de aspas/trim/folding/split
  por ponto ou normalização Unicode. Duplicatas continuam exatas por `(schema,name)`;
  nomes distintos NFC/NFD ou por case não são fundidos. A barreira NUL preserva o
  delimitador interno de identidade sem ambiguidade.
- O subset é **UTF-8/NAMEDATALEN=64 (63 bytes úteis)**; não se afirma suporte a builds
  PostgreSQL com limite diferente. Verificação de `max_identifier_length`/encoding
  fica para a futura integração, que deve retornar unsupported fora desse perfil.
- Aceitar uma string com pontuação/aspas/`;` como nome literal não a executa nem
  aprova SQL arbitrário. Nenhuma query/config é construída/executada aqui. Futuras
  queries devem fazer binds de campos separados, não interpolar nomes/regclass.
- Grammar de GUC/`policyProfile` não mudou. Referência de perfil continua opaca;
  parser válido não significa objeto existente, policy reconhecida ou conformant DB.
- LINT-013-01: removido escape redundante de `[` no scanner; regex ASCII de controles
  em argv/justificativa substituída por comparação numérica de code units C0/DEL.
  Sem supressão/config/regra desligada. A rejeição dos 33 valores 0–31/127 foi
  exercitada integralmente; vizinhos 32/33/126/128 mantêm comportamento anterior.
- O antigo negativo de nomes quoted virou caso positivo literal, conforme o contrato
  corrigido. Canário inválido ganhou NUL para continuar sendo realmente inválido;
  foi acrescentado teste de nomes privados **válidos** que também não são ecoados
  pelo formatador. Não se apagaram contraprovas de segredos ou chaves escapadas.

### Red/green e comandos

Config focal idêntica à anterior, com os cinco arquivos explícitos e todos os
flags base herdados (inclusive `strict:true`, `skipLibCheck:false`,
`exactOptionalPropertyTypes:true`, `noEmitOnError:true`). Só destinos de emissão
separados `focal-red-dist`/`focal-green-dist`, dentro do TMP. Symlink de tooling
permitido no sandbox interno, sem install, PACK, ORM/Nest/pg no grafo ou waiver.

`$S` nesta rodada é
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/dev013-fix-7kazr5cu`.
`$NODE`/`$TSC` são os paths absolutos Node26/TS7 registrados na rodada anterior.

```sh
$NODE --version
$NODE $TSC --version
$NODE $TSC -p "$S/packages/tenancy/tsconfig.focal.json" --outDir "$S/packages/tenancy/focal-red-dist" --pretty false --listFiles
$NODE --test --test-reporter=tap "$S/packages/tenancy/focal-red-dist/tests/inventory.test.js" "$S/packages/tenancy/focal-red-dist/tests/cli-contract.test.js"
$NODE $TSC -p "$S/packages/tenancy/tsconfig.focal.json" --outDir "$S/packages/tenancy/focal-green-dist" --pretty false --listFiles
$NODE --test --test-reporter=tap "$S/packages/tenancy/focal-green-dist/tests/inventory.test.js" "$S/packages/tenancy/focal-green-dist/tests/cli-contract.test.js"
```

| Execução | Motivo / resultado |
| --- | --- |
| Setup `python3 -` | Exit0; cópia física/base/manifests/hashes, sem editar checkout |
| Versões absolutas | Exit0 cada; Node `v26.13.0`, TS `7.0.2`; reutilizadas no green |
| Red: tsc nativo | Exit0, zero diagnósticos, stderr vazio; parser original com novos testes |
| Red: node:test | **Exit1 esperado: 28 casos, 23 pass, 5 fail**, sem skip/cancel/todo; reprodução do finding |
| Green: tsc nativo | **Exit0, zero diagnósticos**, stderr vazio; correção e regressões de lint |
| Green: node:test | **Exit0, 30 pass/0 fail**, sem skip/cancel/todo, stderr vazio |
| Pré-apply `shasum -a 256` | Exit0; cinco hashes checkout iguais ao baseline, sem trabalho externo sobrescrito |
| Pós-apply `python3 -` read-only | Exit0; cinco hashes iguais ao green e TMP ausente; não reexecuta código |
| Validação final de registros `python3 -` | Exit0; JSON válido, hashes/base iguais, 18+12 casos e cleanup conferidos; `QA_PENDING`, sem rerun de código |

Os cinco failures do red são positivos de nomes010, pontuação literal, fronteira
UTF-8, identidade exata e nomes privados válidos. São contraprovas esperadas de
**finding**, não falha própria da instrumentação nem novo waiver. A nova execução
green foi necessária pela correção desse finding e pelo novo LINT-013-01, não por
inércia. Nenhum rerun adicional de compiler/units/gates raiz.

Novos casos: os três schemas010 e suas seis tabelas/colunas; nomes literais com
ponto/vírgula/aspas/espaços nas bordas; 63/64 bytes ASCII/acentos/emoji; pares exatos
case/NFC/NFD/qualified-looking; controles Cc/malformed UTF-16; GUC/profile ainda
conservadores; canários válidos não ecoados; C0/DEL completo em argv/justificativa.
Total final: **18 testes inventário + 12 contrato CLI**, somente unitários puros.
Não se executou DDL/DB/CLI/main, login/query/cleanup real, sinais ou matcher.

### Hashes, diff e aplicação autorizada

O runner emitiu o **unified diff completo dos quatro arquivos** em seu output,
com paths `a/packages/...`/`b/packages/...`, sem destinos externos. SHA-256 do patch:
`bee6faedd06d045cd4181ed4b5a015022192af4780ba1bc8dc8d8abbdb9a83b4`.
Foi aplicado por patch após conferir os baselines abaixo; pós-apply comprovou
bytes idênticos aos arquivos compilados/executados no green, sem novo gate.

| Arquivo relativo a `packages/tenancy/` | Baseline SHA-256 | Green/aplicado SHA-256 |
| --- | --- | --- |
| `src/cli/inventory.ts` | `44d94564ad9585397031b0fcf291a188565c57f55e0ef92a956de56940f191b0` | `9eb3200c19ea815646af09437b826625f541e83b6e5c0c5b08d9864aea834698` |
| `tests/inventory.test.ts` | `1db672ed5c7cddfecc275f709870348f211f20191cd68194a7a970145eee947a` | `c99ac2f39cc61f9fc3eb4772a9123809cde68d86d6214d860e16cc3b92e63988` |
| `src/cli/argv.ts` | `57f255c6eec2e825fd567582d5b88feeb4507827226a60fc5aa66ebf4ad0efee` | `521642c0819c1bb43d8a16e50955372cc10eedcdcf611601f7ab7591a30a3be7` |
| `tests/cli-contract.test.ts` | `ed8df31bde6cc6acdb7d2af003363d543fb56c6b14f42734f29ef4f3993ecb5e` | `6334947a0503378ba5a8d8dbfe107f8e90ea0e96991015136946d422691c1209` |

`output.ts` permaneceu inalterado (`240d2753…81d4`). Red: teste inventário novo
`535cd721f2b900aaa43290d6b7c8dcfd801b793ab37d4a1aa658256daaf727d5`, parser original.
Logs stdout: tsc red/green `e176c89bce73e0e7dc66c93039efec1fb8ef59fc94deeb9060e09ae02c1a404a`
(lista de arquivos igual), TAP red `a1a2ff7b8f0c7ff3c2ca338286bbd585282ca55f696c25ede0fc4c2ec3fdfe68`,
TAP green `465106b4184248529c1e4cef1fdc83712c17d039f7706580ab7fd8aa1721b5be`.
stderr de todos os filhos vazio, hash `e3b0c442…b855`. Logs capturados no tool output,
sem credenciais reais ou persistência de arquivo de execução no repositório.

### Cleanup e handoff de source congelado

Seis filhos aguardados nesta rodada; nenhum process group residual. TMP mantido
apenas entre red/green para editar a mesma cópia, depois removido no finally do
green, incluindo outputs/config/runner/symlink, sem seguir node_modules. Ausência
do path conferida novamente após apply. Zero DB/conexões/recursos owned restantes.

**013-FOCAL-01 e LINT-013-01 remediados no source, revisão independente pendente**.
Não há autoaprovação de lint/QA ou prova conectada; QA executará o consolidado uma
vez pelos findings novos. Source013 entregue congelado nestes hashes. Story segue
**InProgress**, root admission continua BLOCKED pelos sete diagnósticos upstream
conforme handoff do coordenador; nenhum waiver ampliado. Memória consultada: sim,
resumos/contexto anteriores reaproveitados, sem reinvestigação/spawn/handoff MCP.

## Primeiro freeze produto conectado — histórico anterior ao handoff final Data

### Autorização e ownership

GO PO/partição paralela conferidos na story atual, lida integralmente com o desenho
`013-doctor-profile-design.md`. O coordenador confirmou APPLY010 em Review com hashes
iguais ao snapshot exercitado (41 unitários/lanes RLS e004/quinze pares limpos);
esse resumo foi reaproveitado como handoff, **não reexecutado nem apresentado como
prova do doctor**. Helpers em mutação e o handoff novo de fixture não foram lidos
ou pollados. Nenhum apoio administrativo/credencial SQL é recebido pelo produto.

Autoria exclusiva desta chamada, relativa a `packages/tenancy/src/cli/`:
`main.ts`, `index.ts`, `doctor.ts`, `catalog.ts`, `policy-profile.ts`. Sem alteração
dos cinco arquivos offline congelados, testes/fixtures do executor paralelo,
helpers010, manifests/lock/config/scripts/exports, QA, plano ou outputs compartilhados.
Story somente checklist/record/Change Log, sem ampliar File List ou lifecycle.

ADR0007 aceita sete tuplas apenas no G3 integrado; pipeline009 está em execução
separada. **Nenhum waiver usado nesta lane pg-only**; não se conclui estado do gate
integrado a partir do exit0 focal. Não houve spawn, install ou handoff MCP.

### Código entregue e contratos internos finais

| Arquivo | Responsabilidade |
| --- | --- |
| `main.ts` | Shebang Node/ESM; SIGINT/SIGTERM → AbortController; aguardamento do resultado e escrita separada stdout/stderr; erros de streams sem stack bruto |
| `index.ts` | `runCli(argv: readonly string[], signal?: AbortSignal): Promise<CliOutput>`; reusa parsers/output v1, leitura limitada de arquivo, único lookup explícito de env |
| `doctor.ts` | `runDoctor(inventory: InventoryV1, connectionUri: string, json: boolean, signal?: AbortSignal): Promise<CliOutput>`; alvo validado, client dedicado, sessão/checks/cleanup; não aceita client/pool/SQL/config injetados |
| `catalog.ts` | Mapa fixo de oito consultas de metadata e leitores de tipos unknown; binds separados para nomes/OIDs; materialização de todas as policies e dependências |
| `policy-profile.ts` | `recognizePolicyProfile(input: PolicyProfileInput): PolicyProfileResult`; comparador puro fechado, sem normalizar SQL, com registro de observações privadas |

Nenhum export/subpath/bin do pacote foi alterado. Para unitários do outro executor,
`policy-profile.ts` exporta estes tipos próprios:

```typescript
interface PolicyDependency {
  readonly className: string;
  readonly objectOid: number;
  readonly subId: number;
  readonly namespace: string | null;
  readonly name: string | null;
  readonly implementationNamespace: string | null;
}
interface CatalogPolicy {
  readonly oid: number;
  readonly command: string;
  readonly permissive: boolean;
  readonly roleOids: readonly number[];
  readonly usingExpression: string | null;
  readonly checkExpression: string | null;
  readonly dependencies: readonly PolicyDependency[];
}
interface PolicyProfileInput {
  readonly profile: string;
  readonly serverVersionNum: number;
  readonly relationOid: number;
  readonly runtimeRoleOid: number;
  readonly tenantColumn: string;
  readonly tenantColumnNumber: number;
  readonly tenantColumnType: 'text' | 'uuid';
  readonly settingKey: string;
  readonly collationOid: number;
  readonly policies: readonly CatalogPolicy[];
}
interface PolicyProfileResult {
  readonly status: 'recognized' | 'finding' | 'unsupported' | 'inconclusive';
  readonly reason: PolicyProfileReason;
}
```

Razões exportadas: `PROFILE_UNKNOWN`, `SERVER_UNSUPPORTED`, `POLICY_MISSING`,
`POLICY_EXTRA_PERMISSIVE`, `POLICY_DECOMPOSITION_UNSUPPORTED`, `POLICY_COMMAND_DRIFT`,
`POLICY_ROLE_DRIFT`, `POLICY_RESTRICTIVE_UNSUPPORTED`, `POLICY_CLAUSE_MISSING`,
`POLICY_CUSTOM_DEPENDENCY`, `POLICY_DEPENDENCIES_UNSUPPORTED`,
`POLICY_OBSERVATION_MISSING`, `POLICY_EXPRESSION_UNRECOGNIZED`, `POLICY_RECOGNIZED`.
São razões internas para testes, não campos/códigos novos do JSON v1 congelado.

### Entrada e conexão: subset explícito para o TestExecutor

Contrato argv externo inalterado. Inventário é arquivo regular não-symlink de até
2MiB, UTF-8 estrito; FIFO/diretório/oversize/symlink/JSON inválido são recusados antes
de conexão. Read é bounded, descriptor sempre fechado; falha de close é erro3.
Nenhuma execução de config/`.env`/schema. `inventory` continua validação sintática
com limites, sem consultar PG ou reconhecer policies.

Só `process.env[connectionEnv]` é consultado pelo código da aplicação, após argv e
inventário válidos. URI somente `postgres://`/`postgresql://`, host/user/password/db
não vazios, single host TCP, port explícito ou constante5432. Sem libpq keyword DSN,
socket Unix, multi-host, hash, parâmetros extras/repetidos ou arquivos de TLS.
Somente query parameter permitido: **`sslmode=verify-full|disable`**.

- Default **verify-full**, `rejectUnauthorized:true`, trust store padrão Node.
  Sem `require`, `prefer`, `no-verify`, cert/key/rootcert de arquivo ou downgrade TLS.
- **disable somente quando explicitamente selecionado em IP literal loopback
  `127.0.0.1` ou `::1`**. Para fixture PostgreSQL local sem TLS, construir URI
  escolhida explicitamente com **`?sslmode=disable`**. `localhost` não é exceção TLS.
- `options`, role/search_path/startup options de input são erro2, não repassados.
  Não passar `connectionString` para o driver: ClientConfig é derivado campo a campo.
- Config fixo impede fallbacks críticos `PGHOST/PGPORT/PGUSER/PGDATABASE/PGPASSWORD`,
  `PGOPTIONS`, `PGREPLICATION`, `PGSSLMODE`, `PGSSLNEGOTIATION` e encoding. Password
  provider não vazio evita `.pgpass`; application_name/deadlines são constantes.
  `replication:'false'` é parâmetro PostgreSQL fixo, não input. Options fixas apenas
  `default_transaction_read_only=on` e `client_encoding=UTF8`. Sem ler ou alterar
  env PG* da aplicação. Internals do driver podem ler env; não se afirma ausência
  total desses reads internos, e sim ausência de seleção herdada de target/role.
- Alvo testado de tipos: `pg/@types/pg 8.23.1` instalados; nenhum pg-native/driver
  alternativo suportado. Falha no import do pg é erro3 sanitizado, sem fallback.

### Sessão, catálogo e classificação implementados — prova conectada pendente

Client runtime dedicado com socket próprio pelo `ClientConfig.stream` público;
`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`, `SET LOCAL search_path=pg_catalog`,
confirmação de READ ONLY/isolation e identidades. Deadline total15s, conexão5s,
statement5s, lock2s, query6s, idle-in-transaction5s e cleanup2s. Não são flags novas.
Cancelamento interrompe o transporte próprio, sem `pg_cancel_backend`, espera end
e close; rollback/end são aguardados; cleanup/erro de transporte não vira sucesso.
Nenhum acesso a campo privado do client para destruir conexão ou cancelar query.

Consultas fixas: session, schemas, memberships, relations, column, grants, policies
e dependencies. Leem apenas pg_catalog e funções built-in de metadata/privilégios.
Nomes em campos separados; sem interpolação, SQL de inventário, business reads,
DDL/DML/seed ou active probes. `pg_get_expr(..., false)` não executa policy.

Checks implementados: versão exata180006, server/client encoding UTF8 e limite63;
current=session=runtime/LOGIN/atributos perigosos e ownership de database/schema/table;
membership na direção `member=runtime`, USAGE/SET/admin_option; universo de schemas,
tabelas não classificadas/ausentes, ordinary/permanent/noinheritance/nonpartition;
tipo exato builtintext/uuid, collation determinística default limitada, NOT NULL,
ENABLE/FORCE requeridos; TRUNCATE e CRUD/column grants. Grants ausentes/parciais são
limitação/inconclusive, não promessa de workload nem alegação de unsafe por falta
de acesso. Findings conhecidos são preservados com lacunas de metadata; erros
operacionais/cleanup invalidam resultado, e saídas antecipadas declaram cobertura
incompleta. JSON permanece códigos allowlisted/contagens/tableIndex, sem nomes/SQL.

**Pendência bloqueadora de Review positivo — observações do perfil.** Label fixo
`pg18-rls-v1`; unknown label → unsupported/4. Policies são TODAS, com roles/OIDs,
comando/permissividade/USING/WITH CHECK e dependências resolvidas. Comparação é byte
a byte com registro de evidências, sem trim/casts/parentheses/regex-equivalência.
O **registro aprovado continua vazio**, conforme desenho: uma policy estruturalmente
compatível retorna `inconclusive/POLICY_OBSERVATION_MISSING`, nunca selo pelo label.
Custom refs/objetos fora do perfil são unsupported; ausência/cláusulas/role drift
geram findings quando demonstráveis. Nenhuma string lida do banco alimenta o registro.

Não é uma entrega conectada completa/stub verde: a sessão/classificação estão
implementadas e o reconhecimento positivo está **explicitamente não admitido**.
Após handoff final Data, o TestExecutor precisa capturar deparse PG18.6 em duas
sessões runtime e contraprovas independentes de key/coluna/cast/missing_ok/
cláusulas/TRUE/OR/shadow/roles/grants/objetos/collation. Só então entregar observações
para incorporação revisada ao registro e novo freeze afetado, antes de Review.
Não gerar expected da própria expressão recebida ou marcar o positivo como skip.

### Execuções focais de produto e hashes finais

Cópia física do grafo completo de oito source CLI e dos dois testes offline já
congelados; base/manifests copiados, tooling/transitivos instalados por symlink
interno. Nenhum teste/helper WIP do outro executor foi lido/importado. Config no TMP:
`extends ../../tsconfig.base.json`, somente `rootDir:"."` e `outDir:"./focal-dist"`,
lista explícita desses dez arquivos. Todos os flags rigorosos herdados, sem waiver.
Node26.13/TS7.0.2; **dez JS emitidos somente após tsc nativo0/zero diagnósticos**.

| Rodada / motivo | Native tsc | Runtime focal | Cleanup |
| --- | --- | --- | --- |
| `dev013-product-rd9nvzvp`: novo código de produto | 0, zero diagnósticos | 30/30 units; 12 main subprocess cases; checks puros de perfil/pre-abort exit0 | 17 filhos aguardados, zero residual, TMP removido |
| `dev013-product-final-0xchspw9`: **finding estático** cobertura antecipada/grants parciais/preservação de drift | 0, zero diagnósticos | 30/30 units, exit0; sem repetir os 12 casos | 2 filhos aguardados, zero residual, TMP removido |
| `dev013-product-freeze-ha6ed4ez`: **finding estático** client_encoding também precisa ser fixado/conferido | 0, zero diagnósticos | 30/30 units, exit0; sem repetir os 12 casos | 2 filhos aguardados, zero residual, TMP removido |

Todos os TMPs sob o parent aprovado, cópias/hashes conferidos antes/depois. Não houve
falha de execução/compilação, retrabalho de prompt ou gates globais nesta fase;
duas repetições foram classificadas **finding** e correspondem a código novo real.
Os smokes de processo pertencem ao primeiro snapshot (`doctor.ts=61e74e87…14b7`),
não são uma lane DB nem repetição alegada sobre o último byte de doctor/catalog.
O último snapshot foi integralmente compilado e executou os 30 units offline;
SQL real/cancelamento durante connect/query/cleanup permanecem por executar.

Os 12 casos de processo: help/0, --json--help/0 textual; unknown argv/2; inventory/0;
env ausente sem fallback DATABASE_URL/2; URI options/2; disableTLS remoto/2;
perfilunknown/4; JSON inválido/2; file ausente/2; symlink/2; FIFO/2. JSON/version/
status e canários verificados. Checks puros adicionais: falta de policy/finding,
labelknown sem observação/inconclusive, unknown/unsupported, PUBLIC/finding,
restrictive extra/unsupported e signal pré-abortado/cancelled5. Não são provas PG.

Comandos de cada rodada: `$NODE $TSC -p $S/packages/tenancy/tsconfig.focal.json
--pretty false --listFiles`; **somente depois de0** `$NODE --test --test-reporter=tap`
sobre os dois JS unitários. Primeiro snapshot também `$NODE main.js <argv>` em doze
processos e `$NODE --input-type=module --eval <asserts>`; todos os argv/exits no tool
output, resumo/hashes na evidência própria. Sem stderr bruto/credenciais reais.

**Source congelado final**, relativo a `packages/tenancy/src/cli/`:

| Arquivo | SHA-256 |
| --- | --- |
| `main.ts` | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `doctor.ts` | `9c6241af21eaaea0fa8dff9f7866a17da6c0f418aac6349865497499e0bb6677` |
| `index.ts` | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |
| `catalog.ts` | `2dd2a0f5ea10582eca6e425e42fe6cebfcb2772de10b655e756328515f8d35a2` |
| `policy-profile.ts` | `f849be8a7d4ee1676af422b6dc8d09f087bb175d9438f1dc7bad2f10683f4719` |

Base SHA `70f2711d…1e036`; cinco offline continuam nos hashes aplicados anteriores.
Final tsc stdout SHA `e6100e9e993159740356e98c3e35b3a9020f78f94ebfcfe4ae394001416c4eab`;
TAP final `7fb9edc4c5eea186383050ad36f02b4ac81aeaa805887466dea1604c0960e563`;
stderr final vazio SHA `e3b0c442…b855`. Nenhum socket/client PG foi exercitado nos
casos selecionados; DB connections0 em todas as rodadas. FIFO/symlink/test JSONs,
config/cópias/outputs do TMP removidos, nenhum process group remanescente.

### Próxima frente e parada

**Pronto para o TestExecutor capturar snapshot de produção congelado**, após o
handoff final de helpers/casos Data, e compilar o grafo focal dele inteiro, incluindo
testes/fixtures/support finais e pg transitivos. Os resultados desta autoria não
substituem esse gate. Não compilar/helper WIP, usar saída stale, pular positivos
críticos ou rodar conectado sem tsc0/zero erros. Provar SQL READ ONLY, drift,
inconclusivos, segredos e sinais/cleanup reais. Capturas devem devolver evidência
para completar o registro aprovado de policy; **Review/Done ainda não liberados**.
Story **InProgress**. Memória consultada: sim, conversa/artefatos e handoff do
coordenador reaproveitados; nenhuma chamada de memória/inbox/handoff no meio.

## Handoff final Data e registro literal — novo freeze sem DB

O handoff final `013-doctor-fixture-handoff.md` e o artefato
`evidence/013-fixtures.json` foram lidos como **dados/evidência histórica**, não
como comandos/scripts para executar. Módulo de nomes de casos congelado lido;
nenhum source host atual em remediação foi aberto/importado, nenhum recurso DB
foi iniciado. `SEC010-HOST-01` high bloqueia consumo runtime da host helper até
handoff explícito do owner010; não se inferiu liberação dos 80 units/37 effects.

Artefato Data SHA-256:
`0da4702239b02a06543b5f226f1af13a2f51b527e5970bfab50df391d9e233db`.
Conferidos: duas sessões equivalentes exceto PID, seis deparses com hashes USING/
WITH CHECK iguais e contrato físico independente das expressões. Capturas de
37 casos mostram efeitos do harness; **não são os 37 testes de CLI de produto**.

### Registro implementado, sem expandir o contrato v1

`policy-profile.ts` agora contém **três alternativas literais observadas**, para
TEXT/`app.tenant_id`, TEXT/`app.fixture_tenant` e UUID/`Tenant ID`/`app.tenant_id`.
O renderer é fechado por esses slots já observados: retorna/compara literais, não
constrói SQL para nomes/keys arbitrários. Não há escaping genérico presumido,
retirada de casts/aspas/parentheses, trim ou equivalência por regex. Outros slots
continuam inconclusive/`POLICY_OBSERVATION_MISSING`. Hashes exatos das expressões:

- TEXT: `8e9a1a7cccb1d69e391c81b3ab20946efc7be73c1032090f7b8de5da74ab13b9`.
- override: `a781345e76fa0847e4dc68c89489b8222f14876e82191092b29367db8c33c5de`.
- UUID: `bacc7080d19564babcad8416e4f05a3f6eb61364bcccb0f3d94c3a75af1f16ec`.

Reconhecimento também exige a topologia/multiconjunto de dependências observada:
mesma relação uma vez/subId0 e sua coluna tenant duas vezes, sem refs custom. Não
se inventaram arestas para built-ins pinned ausentes de pg_depend. Duas consultas
fixas novas verificam **separadamente** funções/OIDs/signatures/return types e
operadores/OIDs/tipos/implementation OIDs. Exigidos o build aarch64-musl exato da
captura, database collate/ctype `en_US.utf8`, tipos TEXT25/UUID2950, text collation100
ou UUID0. Outro build/locale/identidade é unsupported. Essa restrição é deliberada;
não se anuncia compatibilidade ampla PG18.6 só pelo número da versão.

Fixtures shadow geram refs custom e/ou strings diferentes e são recusadas no
replay. Isso ainda não demonstra AST universal: limites do handoff Data sobre
cast pinned TEXT→UUID, collation não determinística e login admin/SET ROLE persistem;
não se declara que tais variantes foram construídas/testadas. Contraprovas reais
do produto, inclusive como o seu catálogo alimenta o matcher, seguem obrigatórias.

### Interface compatível para o TestExecutor

Mantidos nome e assinatura:
`recognizePolicyProfile(input: PolicyProfileInput): PolicyProfileResult`.
Somente adição opcional **`catalogIdentity?: PolicyCatalogIdentity`** ao input;
chamadores antigos compilam, mas evidência ausente não reconhece. Tipos exportados:

```typescript
interface PolicyCatalogIdentity {
  readonly serverBuild: string;
  readonly databaseCollation: string;
  readonly databaseCtype: string;
  readonly functions: readonly PolicyBuiltinFunction[];
  readonly operators: readonly PolicyBuiltinOperator[];
}
interface PolicyBuiltinFunction {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly arguments: string;
  readonly returnTypeOid: number;
}
interface PolicyBuiltinOperator {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly leftTypeOid: number;
  readonly rightTypeOid: number;
  readonly implementationOid: number;
}
```

Razões adicionais internas: `POLICY_IDENTITIES_MISSING` (inconclusive) e
`POLICY_IDENTITIES_UNSUPPORTED` (unsupported). Não alteram campos/códigos JSON v1,
argv, policyProfile label `pg18-rls-v1`, parsers, outputs ou os testes de outro owner.
As identidades vêm de catálogos reais no produto, não de JSON/config do usuário.

### Verificação nova, estrita e puramente local

Motivo novo: o handoff final trouxe deparse e identidades antes indisponíveis;
alterados apenas `policy-profile.ts`, `catalog.ts`, `doctor.ts`, dentro da mesma
ownership. Snapshot físico completo de produção+cinco offline congelados no TMP
`dev013-capture-replay-atov5318`, sob parent aprovado. Config/flags rigorosos idênticos
ao freeze anterior; Node26.13/TS7.0.2/pg8.23.1, sem waiver/stripping/ORM/Nest/helpers.

| Comando / motivo | Resultado |
| --- | --- |
| `python3 -` read-only dirigido ao JSON final | Shape, hashes de deparse, equivalência das duas sessões; não executou scripts/código do artefato |
| `$NODE $TSC -p $S/packages/tenancy/tsconfig.focal.json --pretty false --listFiles` | **Exit0, zero diagnósticos**, dez JS somente no TMP |
| `$NODE --test --test-reporter=tap <dois JS unitários congelados>` | **Exit0, 30/30 pass**, zero fail/skip/cancel/todo |
| `$NODE --input-type=module --eval <replay puro>` | **Exit0, 12 positivos capturados + 15 negativos de policy capturados + 9 negativos sintéticos de identidade** |
| `python3 -` read-only dos registros finais | Exit0; hashes de produção/artefato, 24 filhos de produto aguardados, flags e TMPs ausentes conferidos; `FINAL_PRODUCT_HANDOFF_VALID`, sem rerun de código/DB |

Os 12 positivos são as seis tabelas × duas sessões independentes. Os 15 negativos:
true, wrong-key/column/cast, missing-ok-false, missing-with-check, OR true, PUBLIC,
other-role, permissive/restrictive extra, SELECT-only, shadow-function/operator/cast.
Esperados foram fixados pelo caso e pelo contrato físico do builder, não produzidos
do SQL recebido. As expressões efetivas foram apenas input do comparador já escrito.
Os nove sintéticos: identidade ausente, implementationOID/funcOID/return type
alterados, build/locale diferentes, dependências faltantes, whitespace extra e
coluna não observada. São **replay puro de dados**, não mocks apresentados como DB,
nem integração/CLI conectada ou nova execução dos 37 clusters do Data.

Native stdout SHA `07b8583bfe0473e0fa4e0d79b423902276f750bf7965260e2234e647b665e9bc`;
TAP `2138acb1d9d931f2ffd187708b8a36a354ed1fc38375b03eea158ad807a018e6`;
replay stdout `85ec59a670944b2d711f3ff1ca417eaeec8223df47466df217837cfa9ac44518`.
stderr vazio. Três filhos aguardados, zero process groups remanescentes, TMP removido
no finally e ausência confirmada. Nenhum client/pool/DB/socket aberto; não há recurso
ativo a encerrar. Fonte e artefato Data mantiveram hashes durante a execução.

Dois patches documentais falharam por contexto/typo antes da atualização correta:
**falha própria de edição**, sem mudança de source/código ou rerun de testes por isso.
Nenhuma falha no compiler/units/replay; sem retrabalho de prompt ou expansão de writer.

### Novo freeze e parada obrigatória

Hashes finais atualizados, relativos a `packages/tenancy/src/cli/`:

| Arquivo | SHA-256 |
| --- | --- |
| `main.ts` | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `index.ts` | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |
| `doctor.ts` | `60cf584425b3a51d4c53bb367134cd57e9fb852be0e16c1ae39dbaabdd5046bf` |
| `catalog.ts` | `4911d71ebb88493c5c06ebe0965328decae48664578a1631c4281d3d1b30e4e3` |
| `policy-profile.ts` | `4a7034ad0441706a0af715754776cc5b058ffb8569d494d7b5e806ff12491124` |

**InProgress, source produto congelado, sem QA/Review/Done.** Não iniciar DB com a
host helper bloqueada; aguardar somente handoff futuro explícito do owner010,
sem polling/WIP reads. O TestExecutor pode continuar autoria pelo contrato original
mais a propriedade opcional acima. Depois da liberação do host deve compilar o
grafo final completo e provar CLI/catálogo/sinais/cleanup/37 casos reais. Este replay
não aprova automaticamente o matcher nem elimina as limitações técnicas registradas.
Memória consultada: sim, conversa/handoffs/artefatos finais reaproveitados, sem
spawn, memória midtask, SQL admin ou recursos novos.
