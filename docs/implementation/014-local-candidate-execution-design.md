# 014 — Execução do mesmo pacote instalado: contrato implementável

**EXECUTION_DESIGN_READY_FOR_PO_AND_IMPLEMENTATION**, 05/11/2026. Desenho, não
implementação, QA, autorização de apply ou candidato aprovado. Story014 permanece
Draft/NO_GO;012 Review e HTTP012 pertencem ao outro executor. Não houve execução
de JS, npm, checker, build, testes, instalação, pack, audit, rede, HTTP ou banco.

## 1. Escopo, proveniência e decisões reaproveitadas

Frente `local-candidate-execution-design`, já despachada pelo coordenador. Somente
este MD e seu [JSON](evidence/014-local-candidate-execution-design.json) são escritos.
Os cinco targets abaixo estavam ausentes, inclusive symlinks. Os11 templates não
são reautorados: consumir os `candidates[].sourceUtf8` do FINAL014, verificando
bytes/hash/manifest antes de aplicar no momento autorizado.

| Input FINAL | SHA-256 do record / identidade reutilizada |
| --- | --- |
| Templates pg-owned | `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`; manifest `11fa2ca725d7123fb7bc2726d9be598edcdc7c71ea3c93dc65f1c565f2b1d47b` |
| QA estático012/014 | `55b75c78881ed6e055154fce1f50230c65462684dd39c98c396a7441791de8e6`; STATIC_NO_NEW_FINDING_SCOPED, não compiler/runtime |
| Integração012 | `fe97d4fcd5941af5c252d7adccb409e6e6d6c8f18b2a0144d99f445128fcba5e` |
| QA fixes012 | `a7e4430f93a9907f1e254fd27273559cc95b659663f4ce739f990a8f4be3864f`;530 PASS/DI29/lint0, type native1/exatas7; HTTP pendente |
| Freeze dessa QA | `2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4`;74 fontes, não freeze014 |
| Inventário22 | `fecb4c19a2a95be44c2ab90201caaf7c57e1584ef8f83e5423514ee72dd404f8` |
| Triagem anterior | `bb4405ff63a5f42fd65a2111a1268ef144f2f902cc9b4c0ed6123139470131c9` |
| Delta Nest104 | `d3d5ac86dfe4c3d6ee030a3ce845ddd0b9c8c553f499220e0acb186bbb54413f` |

Fontes locais: story014 AC1–7/File List, arquitetura§8, plano§§4–6,
verification-strategy§§2/4–6, scope-and-sequencing F13–17/U08–11 e ADR0006/7/8.
ESM único/NodeNext, workspace npm nativo, Node26.13.0/npm11.20.0/TS7.0.2,
Drizzle1.0.0-rc.5 exato, pg/types8.23.1, Nest12.3.3/reflect0.2.2/rxjs7.8.2
reaproveitados. Nenhuma descoberta de versão ou decisão estrutural nova: **sem ADR
novo**. Metadados0.0.0/private:true/UNLICENSED não mudam. Liberação de publicação,
nome de release, licença, push/PR e escrita no consumidor NestJS externo permanecem excluídos.

## 2. Arquivos, owners e comandos futuros

Prefixo dos cinco targets: `packages/tenancy/`. Dev e Test não escrevem nos mesmos
arquivos; integrador aplica seus FINALs por hashes. As assinaturas de apoio abaixo
são privadas de testes, nunca exports do pacote.

| Target / owner | Responsabilidade fechada |
| --- | --- |
| `scripts/run-consumer.mjs` / Dev014 | Exportar `runInstalledLane(mode, argv)` para os dois wrappers; validar argv, handlers antes da lease, consumir recibos originais, conter um runtime via supervisor009; nenhuma implementação de compiler/classificador/supervisor nova |
| `scripts/run-example.mjs` / Dev014 | Wrapper mínimo que chama `runInstalledLane('example', process.argv.slice(2))`; exige artefato existente, nunca faz segundo pack |
| `tests/support/installed-consumer.ts` / Dev014 | Tipos/validações puras, identidade do archive, materialização/instalação, geração do worker ESM **de teste**, protocolo privado e lifecycle da fixture existente; exports privados `inspectCandidateArchive`, `validateLaneRequest`, `runInstalledCandidate` |
| `tests/package-content.test.ts` / Test014 independente | `node:test` automático, sem PG/rede/install/pack: vetores de conteúdo/identidade/protocolo/estado/cleanup; mocks só de I/O do teste, não do executor/Pool em prova instalada |
| `tests/installed-consumer.integration.ts` / Test014 independente | Entry explícito, não `*.test.ts`; parse request, executa suporte e asserts independentes de HTTP/PG/bin/resultado. Não importado para executar pelo unit gate |

I/O privado de apoio, a congelar nesses próprios arquivos: `validateLaneRequest`
recebe objeto unknown com somente `authorized:true`, `mode:'consumer'|'example'`,
`runDir:string`, `artifactPath?:string`; devolve esse request validado com paths
absolutos reais, ou lança código fechado antes de efeitos. Não aceita endpoint,
env, SQL, PID ou callback do caller. `inspectCandidateArchive(bytes, identity)`
recebe Uint8Array e contexto fechado `{inputsSha256,buildReceiptSha256,npmPackRecord}`
do run próprio, confere archive/metadata e devolve CandidateIdentity; não extrai
nem executa. `runInstalledCandidate(request)` recebe o request validado, deriva
recursos localmente e devolve Promise do runtimeReportContract no JSON, inclusive
falhas drenadas; falha irrecuperável também preserva resultado parcial sanitizado.
Fora dos cinco arquivos não é necessário DTO, script auxiliar ou API pública nova.

Contrato do entry: aceitar somente `--014-installed-runtime-authorized --mode
consumer|example --run-dir ABS [--artifact ABS]`. `run-dir` foi criado pelo wrapper,
é externo, real, com identidade dev/inode e marcador exclusivo do run. Sem flag,
argv desconhecido, modo example sem artifact ou marcador divergente: erro antes de
spawn/install/Docker. Sem side effects por import de módulos de apoio.

Scripts futuros no manifest: `test:consumer = node scripts/run-consumer.mjs` e
`test:example = node scripts/run-example.mjs`. Wrappers aceitam somente
`[--artifact ABS.tgz]`; example o exige. Comandos operacionais:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:consumer --workspace=packages/tenancy
npm run test:example --workspace=packages/tenancy -- --artifact ABS.tgz
```

`ABS.tgz` acima representa argumento real da execução futura, não fixture fake.
Consumer sem argumento faz exatamente um pack; com argumento reutiliza candidate
record contíguo válido e nunca repack. Example só reutiliza esse artefato. Nenhum
script executa build/pretest escondido, tenta lease recursiva ou seleciona tgz por
glob/mtime. Gates/preparação009 ocorrem antes, serializados pelo coordenador/QA.
O record contíguo tem nome fixo `candidate-identity.json` no mesmo `retained/` do
tgz; é criado com exclusividade e referencia seu basename exato. Cada invocação
grava seu próprio `retained/consumer-result.json` ou `example-result.json` no novo
run-dir, também exclusivo; reutilizar artefato não transfere ownership de remoção.

### Recibos e contenção009

Dentro de **uma** `leaseAsync(packageRoot, async owned => ...)`, verificar
`verifyReceipt(packageRoot,'test')` e `'build'`, antes de importar qualquer output
novo. Conferir que `.test-dist/tests/installed-consumer.integration.js` consta no
recibo test. Depois usar o original `superviseRuntime(process.execPath, args,
{cwd:packageRoot,timeoutMs:900000,graceMs:30000,killWaitMs:5000}, cancel)`;
importá-lo de `run-tests.mjs`, sem invocar `runTests` ou editar seu mapa de lanes.
Handlers SIGINT/SIGTERM existem antes de adquirir a lease; observar cancelamento
pendente antes da aquisição e novamente antes de spawn. Mesmo runtime/args/recibos
em cada wrapper.

O supervisor existente herda env/stdio e não oferece hooks de IPC/captura. Logo o
wrapper é chamado pelo executor com env allowlist já limpo; ele **recusa**, antes
de spawn, NODE_OPTIONS/NODE_PATH/PG*/DATABASE_URL/tokens/npm auth/config pessoal.
Não alterar env global de aplicação compartilhada nem acrescentar opções falsas ao
supervisor. O entry contém subprocessos finitos, não detached, dentro desse grupo;
npm/TSC/workers têm env próprio e pipes capturados/bounded. Não há novo supervisor
geral. Na volta, exigir `groupEmpty`, resultado do run e recibos frescos. O wrapper
não imprime erro/stack bruto que o supervisor capture; projeta códigos próprios.

Os recibos atestam fontes/outputs, **não execução014**. Não reescrevê-los, copiá-los
para outro root, fingir validação de snapshot ou clonar `receiptRevoker` privado.
Falha/cancelamento invalida o resultado014; nunca reutilizar resultado parcial como
PASS. Incerteza de recursos pode lançar erro com `retainLease:true`, mecanismo já
suportado por `leaseAsync`; registrar recurso concreto para reconciliação do owner.

## 3. Pack, conteúdo e identidade do candidato

1. Após readiness/apply/QA012/013 Done, congelar arquivos reais completos, manifests,
   lock, configs, scripts, templates e grafo efetivo. Manter raw checker/emissor e
   recibos009 separados. Build antigo atualmente existente não é input autorizado.
2. Criar diretório de run via mkdtemp no TMP aprovado, fora do repo e de ancestrais
   com node_modules. Separar `retained/` (tgz/evidência sanitizada identificados) de
   `transient/` (instalações/HOME/cache/config/IPC). Persistir somente outputs
   explicitamente identificados; nunca credenciais/config privada/log bruto secreto.
3. Entry executa uma vez, com npm absoluto correspondente ao Node pinado, cwd raiz:
   `npm pack --workspace=packages/tenancy --json --pack-destination RETAINED`.
   Registrar cwd/argv sanitizados/UTC/exits; scripts normais. Não adicionar hooks
   prepack que chamem build e disputem a lease. `--dry-run` não substitui pack.
4. Exigir um único resultado/arquivo regular novo e contido, sem symlink/hardlink;
   SHA-256 e SHA-512 dos bytes reais e SRI `sha512-BASE64` calculados, conferindo
   integrity fornecida pelo npm. `shasum` SHA-1 do npm não vira SHA-256.
5. Inspecionar archive antes de install/extract. Leitor local bounded do pacote,
   não dependência/framework novo: gzip<=32MiB, expandido<=128MiB,<=10000 entradas,
   membro<=16MiB; validar headers/checksum/tamanhos/end-of-archive. Admitir somente
   TAR regular/diretório com paths USTAR sob `package/`; recusar extended/PAX/GNU,
   links, devices, sparse, duplicatas, path absoluto, `..`, NUL embutido, backslash,
   nomes/UTF8 inválidos ou tamanhos/contagens inconsistentes. Este subset é uma
   restrição verificável do nosso pacote com paths curtos, não claim de leitor TAR
   universal. Se npm produzir formato fora dele, STOP preciso; não extrair primeiro.
6. Conjunto de arquivos = `dist` atestado pelo recibo build + `package/package.json`
   e somente documentos efetivamente incluídos pelo npm, revisados e hashados.
   Comparar também lista/tamanho npm com archive real. Rejeitar stale/extra/missing,
   `.env*`, node_modules, tests/admin fixtures/research, secrets e sources fora do
   anunciado. Sourcemaps só se anunciados, sem sourceRoot/file privado ou sources
   absolutos/escapando; se não emitidos, qualquer `.map` bloqueia.
7. Metadata: exports explícitos `.`/`./drizzle`/`./nest` e tooling se anunciado;
   `types`+`import` resolvem para regulares `.d.ts`/`.js` em `./dist/`, sem wildcard,
   alias/workspace/source. Import/reexport relativo `.js` deve fechar dentro do
   conjunto; bare imports devem ser peers/runtime declarados. Ausência de Prisma
   em imports/API/deps/declarations e de drivers extras obrigatórios é obrigatória.
8. Bin: ler **a única chave real** de `package.json.bin`, sem inventar nome de
   release; target exatamente `./dist/cli/main.js` (normalizar apenas `./`). Exigir
   shebang existente `#!/usr/bin/env node`, arquivo e modo executable do archive.
   Tooling `./cli`, se anunciado, aponta `dist/cli/index.{js,d.ts}` reais. Não criar
   `--version`: conferir name/version lendo manifest instalado, não feature CLI nova.

`CandidateIdentity` fechado: `{schemaVersion:1, package:{name,version,private,license},
artifact:{basename,sha256,sha512,sri,bytes}, inputsSha256, buildReceiptSha256,
contentManifestSha256, files:[{path,bytes,sha256,mode}]}`. Paths de arquivos são
relativos ao archive; localização do tgz é lookup local separado, não segredo/DSN.
Canonicalizar listas por path e serialização JSON compacta UTF8; preservar a receita
e o hash dos bytes do record. Nenhum campo de resultado substitui bytes observados.

### Impacto009 comprovado, mínimo e serial

`checked-tooling.test.mjs:21–26` copia src/drizzle e src/nest, **não src/cli**;
`compile-checked.mjs:202–207` exige todos os exports no output. Acrescentar `./cli`
ao manifest real fará a fixture reduzida falhar por falta do input correspondente.
Antes desse delta, coordenador deve conceder transferência serial mínima ao owner
009/integrador: copiar **src/cli real inteiro**, ao lado dos dois diretórios já
copiados. Não remover export/check/include, fabricar output ou reverter F012-GDI-02.
Bin-only continua validado pelo teste014, pois009 não verifica bin. Este apoio é
pré-requisito de integração condicional, não edição autorizada nesta frente nem
novo owner/ADR; se tooling não for anunciado, não inventar export para justificar
mudança. Testes futuros precisam provar que missing export/bin continuam falhando.

## 4. Instalação externa e gate de tipos sem waiver

Três materializações físicas: `core-only`, `nest-esm`, `example`. Não copiar fonte
da biblioteca, harness, SQL/admin helpers, node_modules raiz ou usar workspace link,
TS paths/extends do repo, NODE_PATH, preload, loader ou symlink de pacote. Copiar
somente os11 templates FINAL pertinentes; substituir **só** o valor exato
`file:__014_TGZ_ABSOLUTE_PATH__` por `file:`+realpath do tgz, validando JSON depois.
Registrar source hash original e manifest materializado. Recusar placeholder ainda
presente, alteração fora desse campo ou baseline divergente.

Por sandbox: HOME/TMP/cache/userconfig/globalconfig vazios próprios; env allowlist
LANG/LC_ALL/TZ/PATH pinado e diretórios próprios, sem qualquer credencial herdada.
`npm install --engine-strict` gera lock; congelá-lo, depois `npm ci --engine-strict`
prova reinstalação normal do mesmo lock, scripts normais. Sem ignore-scripts,
legacy-peer-deps/force/overrides/omissões para encobrir problemas. Bounded captures
de8MiB por comando, deadline install/ci180s, checker120s, saída truncada=falha.
Sem npx. Guardar lock hash/versões/engines/graph efetivo e SRI do tgz resolvido.
Pacote instalado deve ser diretório físico sem symlink/link:true, manifest igual
ao archive e todos os arquivos anunciados hash-matching; tolerar só metadata de
instalação npm documentada, não diferença no conteúdo distribuído.

Antes/depois de cada lane, rehash tgz e árvore instalada; resolução por
`import.meta.resolve`/createRequire **originada no sandbox** fecha no pacote físico
instalado. Fechamento de declarations/imports também é teste, não inferência do
nome de import no snippet. Lock alone não prova bytes instalados.

Core-only: chamar `inspectInstalledRoot()` explicitamente após checker/build.
Exigir root runtime exporta somente TenancyError. Inventariar fisicamente todos
node_modules aninhados e resolução dos opcionais Nest/reflect/rxjs/OTel/cache/broker
e drivers extras; opcional fisicamente presente invalida essa prova. Drizzle/pg/
types-pg são peers **required atuais** e npm pode instalá-los: presença deles não
é finding de Nest opcional nem motivo para mudar os11 templates. A lista retornada
pelo template reporta presença de alguns peers, não garante ausência de todos.

Em cada sandbox executar TS **instalado ali** via Node absoluto e path de bin
resolvido no manifest local de typescript: `tsc -p tsconfig.json --noEmit`, flags
NodeNext/strict/skipLibCheck:false/EOPT:true/noUnchecked/noEmitOnError:true íntegros.
Registrar config efetiva/grafo/resolução/native exit/raw por sandbox, sem usar
`installation/classify`009 para promover o consumer a WAIVER_APPLIED.

**G5 tipo só PASS com exit0/zero diagnósticos**, incluindo declarations alcançadas
e positivos NotAny/Equal. Se as sete tuplas reaparecerem, registrar erro instalado
real e BLOCKED/experimental; não copiar classificador, instalar mysql2, suprimir,
alterar flags ou pedir waiver antes de evidência real. Checker falhou: não emitir
nem executar esse consumer; sem fallback a dist/JS artesanal equivalente à app.
Somente após zero executar build do template com `noEmitOnError:true` e verificar
outputs frescos. `contracts.types.ts` é compile-only, nunca importado em runtime.

### Os23 negativos e seus controles

Reutilizar todos os23 IDs e blocos positivos do FINAL014. Baseline com directives
deve ser clean (incluindo zero TS2578). Fazer dois controles no **sandbox instalado**,
sem reinstalar/repack: (a) remover só as23 linhas de directives, conservando linhas
vazias/posições; (b) restaurar directives e reparar só o statement incorreto. A
baseline original é restaurada em finally e rehashada; mutações nunca entram no tgz.

Removed exige23 rejeições no statement nomeado, zero fora deles/zero upstream;
validar código e semântica do membro/campo/contrato, não só contagem. Membros
ausentes usam TS2339; readonly TS2540; selected-result/result TS2322;
missing-access/nested-options TS2554; access-shape TS2345; relation/snapshot
TS2353; missing setting TS2741; insert value TS2769; tuple/arity factory e useClass
TS2322; useExisting explícito undefined TS2379/EOPT. Os dois últimos seguem os
campos opcionais `never` do FINAL012, não propriedades desconhecidas. São
expectativas derivadas da assinatura, **não diagnósticos já observados**. Diferença
meramente numérica/posição prevista é falha própria de instrumentação a confrontar
com raw/statement, não finding do produto; violação real de inferência/contrato é
finding. Nunca aceitar automaticamente qualquer erro. QA confere mensagens completas/hashes
efetivamente observados antes de aprovar o oracle. Repaired exige exatamente23
TS2578 nas directives, zero demais. Para declarations usadas adiante reparar
`const wrong: string = first.id` como `const wrong = ''` e `incomplete` como
`const incomplete: TenantDatabaseOptions<typeof relations> = options`; demais
statements negativos podem virar `void 0;`. Não apagar positivos nem seus usos.

## 5. Endpoint privado e worker externo: contrato compatível com os11 templates

Evidência de boundary existente: `PostgresFixture.endpoint():527–530` revalida
container/rede antes de devolver somente login fixture_app; admin permanece
privado. `setupRls/oracleRls/counterproofRls` são operações fechadas. Template main
staged:35–54 aceita **exatamente seis campos**,65 chama explicitamente o startup,
81–94 fecha,197 devolve url/digest declarado/close e205–214 oferece ativação env
opcional. Não existe protocolo de processo/ready no template: o apoio014 o adapta
fora dele, sem reautorá-lo ou transformar fixture em serviço de aplicação.

Parent usa APIs públicas privadas-de-teste existentes: `localDocker`, `signalScope`,
`new PostgresFixture(docker,signal)`, `preflight/acquire/ready/setupRls`,
`oracleRls/counterproofRls/endpoint/cleanup`. **Não** envolver subprocesso externo
em `executeRlsFixture`: seu finally:150–154 só conhece o pool local e poderia
derrubar PG com child ainda incerto. Lifecycle014 registra explicitamente esse
child antes de permitir cleanup. Nenhum ajuste no harness010 é necessário.

Worker ESM de teste é texto autocontido gerado pelo apoio em sandbox externo:
importa `./dist/main.js`, APIs públicas do pacote **instalado**, drizzle e pg desse
sandbox; nunca src/alias ou cópia do harness. Não é app/reimplementação da biblioteca
nem transpiler. Só existe depois de tipos/build clean e verificação de identidade.
Parent faz spawn com Node absoluto, cwd sandbox, `shell:false`, `detached:false`,
stdio ignore/pipe/pipe/**ipc**, env allowlist sem segredo. IPC é privado por handle
do child próprio, não socket/porta aceita por terceiros. Nenhum endpoint em argv,
log ou HOME; não é necessário usar RLS014_FIXTURE_JSON no env do worker.

### Mensagens fechadas, limites e ordem

Todas têm protocolVersion:1, runId público32hex, sequence inteiro crescente e kind.
Validar chaves exatas, tamanho<=32KiB por mensagem, origem pelo handle, estado e
contagem; não serializar mensagens INIT. Schema completo também está no JSON.
Hashes usam hex lowercase64/128 e SRI sha512 correspondente; counts são inteiros
finitos não negativos. `PROBES_DONE.cases` contém exatamente os seis IDs I-* abaixo,
cada entrada somente `{id,passed:boolean}`; PID positivo safe integer e par de PIDs
distintos. READY exige URL http, hostname127.0.0.1, porta1–65535, sem userinfo/query/
fragment e path raiz, derivada do app próprio no worker hashado, não URL fornecida
pela aplicação externa. CLOSED exige true/0/true nos três campos, não truthiness.

| Direção / kind | Campos adicionais e efeito permitido |
| --- | --- |
| parent→worker `INIT` (uma vez) | lane nest-esm/example; artifactPath local validado; artifactSha256/sha512/sri/contentManifestSha256; fixture `{host:'127.0.0.1',port,database:'fixture',user:'fixture_app',password,tarballSha256}` exatamente como main; worker rehash bytes/instalação e valida equality do digest antes de chamar startup |
| worker→parent `READY` (uma vez) | observedArtifactSha256/sha512/sri, installedContentManifestSha256, packageName/version, url loopback/porta efêmera validada; somente após listen resolvido. `expectedTarballSha256` do template é comparação adicional, **não** evidência observada |
| parent→worker `RUN_PROBES` (uma vez, antes de writes HTTP) | Sem SQL/params/callback/config arbitrária; executa a bateria programática fixa descrita abaixo, usando somente app role |
| worker→parent `PROBES_DONE` | IDs dos casos fechados/resultados mínimos/PIDs positivos/equalities validadas; sem rows, SQL, credencial ou causas |
| parent→worker `STOP` | Sem campos adicionais; válido também enquanto startup/probes estão pendentes; marca stopping e drena resultado do trabalho, nunca promete cancelar SQL |
| worker→parent `CLOSED` | closeAcknowledged:true, pendingWork:0, probePoolsClosed:true; só depois de app.close/inFlight/pool.end e pools de probes encerrados; disconnect, exitCode e saída natural, não process.exit forçado |
| worker→parent `FAILED` | code enum INPUT_INVALID/IDENTITY_MISMATCH/START_FAILED/PROBE_FAILED/DRAIN_FAILED; primaryPresent:boolean e cleanupFailed:boolean discriminados, sem Error/message/stack/cause |

INIT só após parent verificar cancelamento, ownership e endpoint **naquele lifetime**.
Worker nunca recebe Docker/fixture/admin credentials, accepts external DSN ou opera
DDL. Novo READY duplicado, sequência repetida, null/array/falsy, extra keys,
desconexão, close sem ACK/exit divergente ou mismatch bloqueiam. STOP pré-INIT não
abre recurso. Sinal antes do acquire/spawn é observado novamente, sem abertura tardia.
Worker instala handlers antes de startup, mantém Promise de startup/probes para
drain; erro `undefined/null/false/0/''` é falha pela presença, não truthiness.

Prazos finitos: READY15s, requests10s, probes45s, STOP/drain20s, child close5s;
entry total840s dentro dos900s do supervisor. Budget total inclui installs e tipos;
esgotamento impede próximo acquire/spawn. Templates têm connection timeout3s mas
**não** statement timeout: não prometer bounded SQL HTTP. Deadline de drain vencido
é UNCERTAIN e retenção, não licença para remover PG. Captures worker/CLI<=1MiB;
HTTP body<=64KiB. Cancelamento exige destruir/aguardar requests próprios, parar
ingressos, esperar startup/work e close, aguardar child/streams/grupo antes do PG.

## 6. Casos instalados e oracle separado

Um recurso PG novo por lane Nest/exemplo; não compartilhar com HTTP012/QA011.
Imagem/harness18.6 e IDs/repoDigests reais registrados; sem pull implícito. Parent
faz baseline `oracleRls()` =18 tuples e três contraprovas dataset/missing-row/policy
fechadas com restauração antes do worker; nenhum SQL administrativo parametrizável.
Worker verifica login direto session_user=current_user=fixture_app/database fixture,
role NOSUPERUSER/NOBYPASSRLS/sem membership/ownership, via catálogo read-only com
SQL fixo; conexão somente do endpoint validado. Registrar booleans/PIDs, não rows.

### Programático do mesmo pacote (RUN_PROBES)

Não ampliar rotas do template para preencher lacunas. Seu HTTP só tem GET/POST,
guard só admite A/B e pool max4. O worker testa os demais contratos pela factory
pública instalada, importando schema/relations do main compilado, com pools reais
dedicados max1 (reuse) e max2 (sobreposição), config fixa segura, timeouts de fixture
(connection2s/query4s/statement3s/lock2s/idle-in-tx3s) e error listeners sem logs.

- **I-AUTH/CANON:** ausência/negação não chama work; authorizer confiável resolve
  alias sintético para A e metadata/setting/linhas são A; caller principal é objeto
  criado no worker, nunca header/JWT decoder. Testar origem não autorizada e B.
- **I-SQL:** select/relation/raw parametrizado A/B e missing setting por app role
  dão os conjuntos exatos conhecidos, não só arrays sem tenant estranho. Raw é
  código de teste confiável, não sandbox SQL. Não realizar queries admin.
- **I-TX:** insert dentro de root seguido de throw de sentinela e rollback próprio;
  child savepoint insert+rollback recuperado e parent continua A; erro SQL conhecido
  não vira sucesso. Todos esses writes são desfeitos; parent oracle continua18.
  Conservar identidade de erros internamente, inclusive falsy; projetar só checks.
- **I-REUSE:** max1 A→B→A, PID igual positivo e GUC/linhas corretos por frame;
  fora de transação app role não lê linhas protegidas. Sem SET SESSION.
- **I-CONCURRENT:** max2, barreira de Promise controlada após ambos callbacks/PIDs
  entrarem, antes de liberar work. PIDs distintos/intervalos sobrepostos e A/B
  corretos. Não usar sleeps ou número de Promise.all como prova de sobreposição DB.
- **I-TIMEOUT/LIMIT:** query fixa lenta sob statement timeout do pool de probe,
  rejeição esperada e oracle intacto após work/leases; distingue cancelamento HTTP.
  Getter fechado/nesting serial são negativos públicos; não alegar revogar db/
  builder/prepared retidos, interceptar GUC hostil ou provar rollback COMMIT sem ACK.

### HTTP e exemplo pelos mains FINAL

Parent não lê source/helper HTTP012 em execução. Expectativas vêm do FINAL014:
GET `/parents` com `Bearer demo-token-a/b` e x-tenant-id A/B retorna tenantId e
rows/related exatos: A parent1/child11 e B parent2/child12, valores derivados do run.
Rows são comparadas privadamente em memória, nunca persistidas no relatório.

Matriz: sem bearer/falso bearer401; claim ausente/inválida400; principal A alegando
B403; header duplicado não obtém acesso (400/403 conforme parsing efetivo, registrar
raw headers/status sem segredo); body tenantId/extra field/tipo/id inválido400;
body>2KiB413. Ausência/negação não muda oracle18. GETs A/B concorrentes preservam
conjuntos exatos; isso é paralelismo HTTP, separado da barreira DB acima. Alias
header não é rota de canonização: guard o recusa; canonização é caso programático.

POSTs válidos A/id101 e B/id102, valores sintéticos derivados do run, retornam
somente respectivo tenant e valor. Oracle final esperado = baseline18 + duas tuples
text/parent com tenant canônico (20), ordenadas por perfil text/uuid/override e
identity lexicográfica como SQL010, **não ordem numérica**. Duplicar PK ou valor
produz500 sanitizado e não muda oracle20; não imprimir erro pg. GET após falha
funciona e não troca tenant. Abortar GET real e aguardar request/socket encerrados;
GET posterior/oracle20 íntegros. Sem rota que segure SQL no template, esse caso não
prova SQL iniciado/cancelado/rollback: evidência programática cobre timeout separado.

Example executa a mesma bateria no seu sandbox/fixture próprios e **mesmo tgz**;
main é byte-idêntico ao nest-esm FINAL, não importado do repo. README/snippets são
conferidos com o código compilado e seus limites; não contar markup como execução.

## 7. CLI instalada e supply chain

Resolver bin por manifest instalado; conferir `.bin/<chave real>` aponta somente
ao target instalado, não ao source ou homônimo de PATH. Executar por Node absoluto
esse target real; smoke do link executable sob PATH pinado verifica wiring/shebang.
Sem npx e sem `--version` inventado. Rodar help/inventory/doctor reais do tgz;
inventário JSON é a fixture013 física copiada como **dado**, nunca helper/admin.

CLI existente lê explicitamente process.env[nome] (`src/cli/index.ts:72–76`):
somente para doctor construir URI do endpoint fixture_app owned com
`sslmode=disable` e passá-la em env **privado do child CLI**, variável
`RLS014_OWNED_PG`; argv contém apenas o nome, jamais URI. Nenhuma mudança na CLI
para fazê-la aceitar IPC. Não herdar RLS014_OWNED_PG/PG*/DATABASE_URL. Login admin
nunca sai do PostgresFixture. Capturar stdout/stderr separadamente e testar todos
os canários013 (senha/tenant/principal/SQL/params/nested-error), URI, senha e sua
forma percent-encoded antes de persistir qualquer output.

Exits/status/json existentes: help0/text; inventory0/conformant; doctor baseline0
conformant; falta env/argv/inventory inválido2; senha errada no **mesmo endpoint**3;
drift1/findings e unsupported/inconclusive4 por casos fechados010 em fixtures novas
próprias. Cancel5 requer entrega observada do sinal ao processo pronto e fechamento;
corrida não observável é INCONCLUSIVE, não exit5 inventado/aceitar143 como PASS.
Não reexecutar toda013 para validar algoritmo; instalar testa wiring/JSON/exits/
redaction. Não há init/check/partial6. Doctor é catálogo, não prova de isolamento.

Supply chain: reutilizar inventário22+delta104/triagem; não repetir downloads antigos
ou declarar gaps resolvidos. Futuro executor faz `npm audit --json` sobre root
freeze014 e cada **grafo instalado distinto** do candidato (core/Nest/exemplo),
deduplicando grafo byte-equivalente sem fundir tooling DEV com runtime. Registrar
lock/graph/artifact digest, data, argv, raw exit e JSON/redaction. Audit advisory
exit não zero é distinto de erro de consulta/parsing; erro de consulta não é clean.
Relevância/reachability deve ser justificada, sem audit fix/override/downgrade.
Advisory relevante aberto bloqueia aprovado; exceção motivada/expirada só humana.
Pendências LIC014/TECH014/SEC014/REL014 existentes permanecem pendentes até prova/
decisão específica; nenhum achado jurídico vira aprovação por licença permissiva.

## 8. Máquina de estados e cleanup verificável

`NEW → SIGNAL_BOUND → RECEIPTS_VERIFIED → ARTIFACT_VERIFIED → INSTALLED →
TYPECHECKED → EMITTED → FIXTURE_OWNED → ENDPOINT_VALIDATED → CHILD_STARTED →
READY → WORK → DRAINING → CHILD_CLOSED → ORACLE_FINAL → PG_REMOVED →
TRANSIENT_REMOVED → COMPLETED`. Core-only/offline não adquire fixture; suas etapas
PG são NOT_APPLICABLE, não PASS artificial. Qualquer erro transita para DRAINING;
estado/presença discriminados `{ok:true,value}|{ok:false,reason}` internamente.

Registro ownership inclui diretório/dev/inode/marker, subprocessos handle/PID
criados, requests/sockets próprios, estado START_PENDING/ACTIVE/STOP_PENDING/CLOSED,
fixture/container/network concretos. Persistir intenção/IDs sanitizados antes de
spawn potencialmente bloqueante; nunca registrar senha/token privado de ownership.
Cancelar não libera recurso de outro dono; não cleanup por basename/glob/porta.

FINALLY: fechar ingressos e requests próprios → aguardar startup/work/transactions →
chamar/aguardar close do template e pools de probes → CLOSED ACK + child close +
streams fechados/sem descendants próprios → oracle final → fixture.cleanup por
IDs/labels existentes → verificar containerAbsent/networkAbsent → remover somente
transient validado e verificar ausência → grupo vazio/lease liberada → resultado.
Se não houve mutação, oracle18; pós-writes, oracle20. Oracle falho é primary, mas
permite cleanup após recursos drenados; não apagar evidência do erro.

Deadline/sinal/falha não tem retry implícito. TERM/KILL é contenção final do grupo,
não evidência de Pool.end/SQL cancel/backend encerrado. Sem ACK/close/drain confiável,
teardown PG é **UNCERTAIN**: reter IDs e fixture concreta, output/falha sanitizada
e lease se necessário; não executar cleanup para esconder backend vivo. HOME/
private transient só removível quando não há child usando-o. Limpeza tardia pertence
ao owner com esses IDs, não a varredura global. Não declarar cleanup0 nesse caso.

Resultados distinguem primaryPresent, primaryCode, cleanupCodes, cancelledSignal,
deadlineHit, processGroupEmpty, fixtureRemoved, transientRemoved, retainedArtifacts.
Conservar primário e cleanup simultâneos em memória, inclusive falsy/undefined;
evidência é projeção fechada sem causas/stack/DSN/rows/params/erro SQL. Falha de
redaction descarta conteúdo sensível e retém só code/byte count/hash seguro do
evento não secreto; não imprimir assertion diff com dados privados.

## 9. AC → gate/executor e critério de parada

| AC | Arquivo/owner principal | Comando/gate futuro | Executor e STOP |
| --- | --- | --- | --- |
| 1 | runners+support Dev; package-content Test; manifests integrador | build009/recibos, pack real, conteúdo/exports/bin | QA-D uma rodada; stale/escape/mismatch/engine interrompe antes de install |
| 2 | support Dev; installed Test | install+ci normais, strict0/23 negativos/root-only físico | QA-D; erro real consumer bloqueia sua emissão/runtime/G5, não ampliar waiver |
| 3 | installed Test/support Dev | worker IPC/HTTP/PG/oracle/bin instalados | QA-D; fronteira insegura, isolamento ou digest diferente interrompe lane |
| 4 | run-example Dev/installed Test; docs integrador | exemplo externo strict/build/mesmo digest+snippets | QA-D; sem evidência de types/runtime, claims permanecem pendentes |
| 5 | support registros técnicos; integrador/auditor | graphs/locks + audit JSON/triagem reutilizada | QA-D; query error/advisory relevante/licença pendente não viram aceite |
| 6 | wrappers/support/relatório integrador | raw exits G3/G5 separados; predicate aprovado abaixo | QA-D independente, autor não aprova; novo erro não é skip verde |
| 7 | support/wrappers | drain/close/IDs/ausências/resultado de cleanup | QA-D; UNCERTAIN retém recurso, falha nunca COMPLETED/PASS |

Vetores mínimos sem PG em `package-content.test.ts`: entradas TAR escape/link/PAX/
duplicata/truncated/oversize/checksum; bin sem shebang/executable/target; export
ausente/escape/d.ts opcional vazando/private import/Prisma; dist extra/stale/receipt
ausente ou digest divergente; tgz mutado entre pack/install/lanes; instalado symlink/
hash diferente/peer opcional presente; placeholder não substituído; INIT repetido/
extra fields/foreign endpoint/state/STOP antes INIT; sinal antes acquire/spawn;
throw falsy+cleanup failure; deadline/ACK ausente não chama fixture.cleanup;
primary preservado; ausência de casos runtime não é sucesso. Oracles destes testes
não substituem nenhuma execução instalada/PG.

`tgzExists` significa bytes guardados e identidade conferida; não aprovado.
`lanePassed` exige seus casos obrigatórios reais sem skip, strict0 onde aplicável,
mesmo digest e cleanup confirmado. `candidateApproved` só pode ser decisão QA-D
com todos AC1–7, strict library/consumer/build exigidos por G5 satisfeitos, zero
regressão de segurança e supply chain resolvida/aceita no âmbito permitido. G3
exatas7/native1 continua WAIVER_APPLIED de disponibilidade, **não TSC PASS** nem
G5 PASS. Se biblioteca/consumer G5 falhar, resultado global BLOCKED/EXPERIMENTAL;
lanes independentes concluídas ficam identificadas, nunca ocultam o gate faltante.

Mudar source/deps/bin/export exige novo freeze/build/tgz/digest; evidência anterior
é histórica. Revalidar todas as lanes que consumiam o artefato alterado; reutilizar
só fatos byte-idênticos independentes, não relabelar lane antiga com digest novo.

## 10. Entrega e limites desta autoria

Execuções: skill Architect e leituras normativas/FINALs (contratos); memória
briefing/handoff-list/query read-only (continuidade, sem consumir handoff alheio);
Git status (árvore quase toda untracked, sem inferir ausência de Git); Python
stdlib de leitura dos11 UTF8/hashes/ausências (sem TMP); patches destes dois
records e validação documental de JSON/hash/readback. Nenhum gate foi repetido.
RTK.md herdado ausente: limitação de instrução já conhecida, não finding de produto.
Uma tentativa final de patch continha contexto inexistente e foi recusada
atomicamente; corrigiu-se apenas o patch textual. **Falha própria de edição**, não
finding de produto, marshalling, novo review ou repetição de testes. Sem retrabalho
de prompt nesta autoria.

Nenhum processo de produto, child gerenciado, TMP próprio, Pool/client/socket,
HTTP/DB/container/rede foi criado: **cleanup0 por não alocação**, não por inspeção
dos recursos do outro QA. Não ler outputs/lease/receipt WIP012, não observar QA por
polling. Hashes do QA FINAL são referência, não nova validação de seu runtime.

Handoff: Dev escreve apenas seus três targets; Test apenas os dois seus, sobre
este contrato e FINALs hashados, sem novos owners/pesquisa/vendor probe. Coordenador
continua único writer de ledger/story/plano e reconcilia readiness/aplicação,
incluindo apoio009 condicional, antes de executar. QA-D independente aprova ou
bloqueia implementação; este desenho não se autoaprova. **Parada atingida nos dois
records. Memória consultada: sim**, FINALs e limites G3/G5/CLI/fixtures reutilizados.
