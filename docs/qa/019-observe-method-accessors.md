# QA019 — accessors e consumidor Observe real

## Veredito e limites

**PASS — AC1–5, no freeze019 e no consumidor/snapshot abaixo. F1 da V1 fechado
por esta evidência nova. AC6 NÃO EXECUTADO/NÃO APROVADO: sync é do coordenador.**

QA independente,06/11/2026, classe A/moderada. Uma rodada da biblioteca, uma do
consumidor e uma variante nova de bootstrap/HTTP. **1085/1085** na biblioteca;
**180/180 unitários API +1/1 contrato +84/84 integração +3/3 variante** no
consumidor, todos sem skips/pendências. Native exits do consumidor0.
**Typecheck da biblioteca continua native1, exatamente quatro TS2420 admitidos;
não é TSC strict PASS ou declaração de compatibilidade universal.**

O [FAIL da V1](018-external-consumer-validation.md) permanece histórico, sem
reescrita. F1 somente está fechado para o novo artefato019: bootstrap Observe real
e chamadas autenticadas A/B/A concluíram **sem skip específico RLS**, atravessando
a facade instrumentada. Nenhuma instalação/sync no consumidor NestJS externo real, mudança de story,
fonte/dependência real, publicação, commit/push/PR ou deploy pela QA.

## AC1–6 e revisão do delta

| AC | Avaliação |
| --- | --- |
| AC1 | **PASS.** `module.ts:113–118,148,159`: seis métodos como accessors próprios, getter definido, sem setter, funções estáveis em closure e objetos frozen. Nenhum método usa receiver para autenticar. Binding local continua frozen data, fora do DI. Superfície pública/generics preservados. |
| AC2 | **PASS.** `nest-module.test.ts:44–76,82–139`: get trap substitui métodos, cache WeakMap, `Reflect.apply` síncrono sem `async` no wrapper. Contraprova distingue frozen data/accessors, exige TypeError antes da chamada anterior, argumentos intactos, mesma Promise e mesma exceção síncrona. DI verifica descritores/estabilidade/imutabilidade e identidade distinta do wrapper. |
| AC3 | **PASS no recorte.** Gates eager/closed, mistura dos quatro entrypoints, duplicatas, reexport, contexts independentes, interrupção durante await e negativos foram mantidos. Matriz request scope56:8 isolados/32 DEFAULT/16 REQUEST, ambas as ordens,28 wrapped/28 sem proxy. Factory REQUEST/authorizer/acquire continuam zero nos negativos pertinentes; Pool consumer-owned. |
| AC4 | **PASS com admissão ADR0010, não TSC PASS.** Uma execução dos quatro gates; freeze integral antes/depois idêntico, negativos e flags preservados. |
| AC5 | **PASS.** Mesmo tgz novo instalado fisicamente no snapshot, peers efetivos consumidor NestJS externo;84 casos originais e variante3/3 com Observe real, transaction HTTP A/B/A, PostgreSQL real/roles restritas e cleanup verificado. |
| AC6 | **NOT_EXECUTED.** Nenhum sync/instalação gerenciada no checkout real. Coordenador deve comparar o destino com o manifest58 abaixo e preservar o estado corrente. |

O delta de inputs desde Q2 é **exatamente os dois arquivos autorizados** dos10093
inputs:10091 não mudaram. A máquina de estados, captura, SQL, pins e pipeline não
foram alterados. Entre os58 outputs atuais e os hashes da V1, **57 são idênticos**;
somente `nest/module.js` mudou. Todas as declarações públicas `.d.ts` permanecem
byte-idênticas, reforçando a inspeção das assinaturas genéricas existentes.
Comparação somente de evidências; nenhum teste baseline018 foi executado.

Contagem do arquivo Nest:145 casos, sendo127 com context Nest real
(95 method-wrapping,4 forwarding vazio,28 sem proxy),12 diretos de registry,
uma contraprova019 e cinco selectors/harness. As oito lanes focais são os quatro
entrypoints × methods/forward. Os12 diretos não são bootstrap Observe e não são
contados como contexts ou method-wrapping. Nenhuma exclusão/unwrap foi acrescentada.

## Freeze e artefato para o coordenador

| Identidade | SHA256 |
| --- | --- |
| `packages/tenancy/src/nest/module.ts` | `155c110daa2e665cc4325d5a59f769288d6fb279511c91830f38cb07dbe6f5a4` |
| `packages/tenancy/tests/nest-module.test.ts` | `2078682daab463a0598022ee51b1e42f9b009f50bf26224b8e1759b7818c3dac` |
| Freeze integral10093, antes = depois | `b8059cb65bf49f45063511701a3404e4bcf7fb8f962aa7aa5d5ca66c608be74c` |
| Receipt build019 | `0254a8452e33920463f3a2d86e7612fc220870854c396afb3e6ff32decd6ed02` |
| Tarball novo validado | `eac4c42926f1bd2125a3f322b83b10afdbdbbdc8517f5c5668f7641bb7c70d49` |
| Manifest58 abaixo | `91cc0740d3d94a4597cb02b946b27ed6dfc397bfb5b12929e61ebed9a36cc35f` |
| `dist/nest/module.js` instalado | `37f96976de553590e95cd4c808a321b612ec1041c5e1d493036fb271f32e3cca` |

**Tgz preservado:**
[`evidence/019-observe-method-accessors/consumer/rls-drizzle-tenancy-internal-019-eac4c429.tgz`](evidence/019-observe-method-accessors/consumer/rls-drizzle-tenancy-internal-019-eac4c429.tgz).
54514 bytes,59 membros: manifest +58 outputs; bin executável0755.

**Manifest de comparação futura:**
[`evidence/019-observe-method-accessors/consumer/03-artifact.json`](evidence/019-observe-method-accessors/consumer/03-artifact.json),
campo `outputs`:58 paths relativos a `dist/` e seus hashes. O índice
`evidence/019-observe-method-accessors/final-index.json` liga tgz, receipt e manifest.

`verifyReceipt(packageRoot,'build')` original passou antes do pack e após a rodada.
`npm pack` normal, via npm físico do Node26, sem prepack/rebuild. Extração somente no
snapshot; todos os58 outputs instalados foram conferidos contra o receipt. Runtime
usou JS do tarball, nunca fontes TS da lib. Sem download/store/manifest/lock alterado.

## Execução1 — biblioteca019

Coletor e leitor Q2 copiados para019, mantendo descoberta/validação original de
versões e paths; adaptações de destino, allowlist de dois arquivos/hashes e
contagem da contraprova. Cwd `/workspace/operator/dev/rls-drizzle`, Node26.13.0 absoluto,
PATH da mesma versão e TMPDIR aprovado. Raws em
`evidence/019-observe-method-accessors/library/`.

| Comando | UTC início → fim,06/11/2026 | Native/exit externo | Resultado |
| --- | --- | ---: | --- |
| `npm run lint` |20:13:37.336 →37.694|0|Zero warnings/erros.|
| `npm run typecheck` |20:13:37.695 →39.900|**1**|Quatro TS2420 exatos, zero inesperados; WAIVER_APPLIED/ADR0010.|
| `npm test` |20:13:39.904 →20:14:49.448|0|1085/1085; fail/cancelled/skipped/todo0.|
| `npm run build` |20:14:49.451 →58.512|Wrapper0|Checker1/emitter2;58 outputs, emissão condicionada.|

As quatro tuplas são Cockroach policies14:15/roles7:15 e Pg policies14:15/roles8:15,
mensagens e multiplicidade exatas. `strict:true`, `exactOptionalPropertyTypes:true`,
`skipLibCheck:false` preservados, sem noCheck/patch/shim/supressão.
Preparações test/build conservaram full/checker1, emitter2 e negativos originais:
16 erros locais exatos por tentativa removed/repaired, mais quatro upstream,
native1. `.test-dist`67 e `dist`58 outputs; estágios e negative sandboxes removidos.
Sem transformar emissão experimental em TSC/G3/G5 PASS.

## Execução2 — consumidor atual, pacote instalado

Snapshot novo, não reutilização do conteúdo antigo018. HEAD de proveniência:
`[revisão omitida]`; git status inicial limpo, diferente do
HEAD/WIP da V1. Foram capturados161 arquivos por bytes, incluindo a implementação
atual auth/Identity/contracts, testes atuais e migration [migração de autenticação omitida]. Nenhum arquivo
original foi revertido para obter esse estado; alterações/commits entre V1 e esta
captura são externos. Captura estável na primeira tentativa, antes = cópia = depois.

Digest dos161 arquivos, antes e depois:
`4cd4ea4ac09bea70e98c7922c71da8976057bacd52c7daa037ba1402c97e4660`.
Nenhum delta concorrente no universo capturado durante a rodada. Manifests, lock,
links/realpaths e manifests físicos das dependências diretas também idênticos;
não se reivindica um hash integral de cada arquivo transitivo do store.
Sem copiar `.env`, `.git`, credenciais, caches, dist ou node_modules originais.

Peers via links absolutos da instalação consumidor NestJS externo: common/core/testing12.3.3,
Observe0.3.22, Drizzle1.0.0-rc.5, pg/@types8.23.1, reflect-metadata0.2.2,
rxjs7.8.2. Vitest4.1.12, Vite8.2.2, API TS6.0.3 e contracts TS7.0.2.
Realpaths/hashes em `consumer/06-dependencies-before.json`, `09-install-proof.json`
e `10-tool-identities.json`. `@repo/contracts`/configs workspace apontaram para
cópias; seu dist foi gerado dos fontes copiados, não emprestado do checkout real.

Ferramentas diretas instaladas, sem pnpm/corepack. Antes dos gates, preflight
confirmou `tsgolint` nativo7.0.2005 executável e presente no PATH por symlink próprio
para o bin físico consumidor NestJS externo; não repetiu a falha de lint da V1.

Cwd base:
`/tmp/external-consumer-snapshot`.
API=`apps/api`, contracts=`packages/contracts`. CLI sempre com
`/workspace/operator/.nvm/versions/node/v26.13.0/bin/node`.

| Escopo/comando equivalente ao script real | UTC início → fim | Native exit | Resultado |
| --- | --- | ---: | --- |
| contracts `tsc --noEmit -p tsconfig.json` |20:18:11.615 →11.814|0|Sem diagnósticos.|
| contracts `tsc -p tsconfig.json` |20:18:11.814 →11.898|0|Prerequisito dos exports.|
| API `tsc --noEmit -p tsconfig.json` |20:18:11.898 →17.360|0|Strict/skipLibCheckfalse reais, sem waiver artificial.|
| contracts `node --no-strip-types --test test/runtime.test.mjs` |20:18:17.361 →17.584|0|1/1.|
| API `vitest run --config ./vitest.config.ts` + JSON |20:18:17.591 →21.496|0|180/180,18 arquivos.|
| contracts `eslint index.ts src/` |20:18:21.496 →23.724|0|Sem findings.|
| API `oxlint --type-aware src/ test/` |20:18:23.724 →24.418|0|Zero warnings/erros,106 arquivos.|
| API `nest build` |20:18:24.419 →30.052|0|Build consumidor concluído.|
| Integração focal7 arquivos |20:18:31.996 →36.453|0|84/84, nenhum pendente.|
| Variante app-bootstrap sem workaround |20:18:36.454 →37.488|0|3/3, nenhum pendente.|

API mantém sua configuração original: `strict:true`, `skipLibCheck:false`, EOPT
não habilitado. Contracts mantém seu base original com `skipLibCheck:true`.
Exit0 destes consumidores não altera native1 da biblioteca com EOPTtrue.
Não foram rodados Turbo/docs/Web ou integrações fora dos sete arquivos autorizados.

Integração original, assertions intactas: bootstrap2, identity-me13, rls-context10,
rls-isolation20, rls-meta12, tenancy-adapters10, tenancy-members17 = **84**.
São42 casos RLS,10 adapters e30 Identity/Membership (20 destes HTTP), além dos dois
do AppModule (um deles HTTP). Queries reais exercitaram três GUCs, writes negados,
pool reuse/rollback e memberships. Native0 foi conferido junto às assertions;
nenhum `success:true` foi aceito com teste pendente ou worker abortado.

### Variante nova — prova efetiva de transaction com Observe

Somente no snapshot: AppModule passa `skipInstrumentation:()=>false` e o spec
original recebe seed/sessions sintéticos e um teste adicional, preservando as duas
assertions originais. Bootstrap continua por `NestFactory.create(AppModule,
{instrument:ObserveInstrument})`, sem TestModule/overrideProvider/wrapper QA.
Variantes completas/hashes em `consumer/33-variant-diff.json`; originais restaurados
antes do cleanup. Não houve edição do checkout real.

`consumer/51-variant-runtime.json` comprova:

- Servidor HTTP efetivo em `127.0.0.1:52126`, porta0 na criação.
- `transaction` permanece accessor frozen sem setter; leitura pelo Observe devolve
  wrapper **distinto** da arrow retornada diretamente pelo getter, estável em
  leituras repetidas. A arrow foi lida somente para identidade, não usada na query.
- O `DrizzleUserProfileReader` real do AppModule possui essa mesma facade
  instrumentada. Seu `findByPrincipal` chama `this.db.transaction`; a rota real
  autenticada chegou a ele sem substituição de provider/adapter.
- GET `/api/auth/me` **A,B,A →200,200,200**, corpo de cada identidade correto e sem
  password/totp secret. Tokens aleatórios permaneceram apenas em memória; evidência
  grava IDs sintéticos/status, não cookies/tokens/payloads.
- Pool real da aplicação com **max1**, backend PID **129** antes/depois; três GUCs
  ausentes após as chamadas (normalizados por NULLIF), leitura de users sem contexto0.
- Quinze tabelas public: owner `external-consumer_migrator`, RLS e FORCEtrue em todas;
  `external-consumer_app` sem superuser/BYPASSRLS.

A variante3/3 contém os dois testes originais e **um cenário novo** com três
requisições autenticadas; não são três testes novos nem rerun dos82 casos restantes.
Não se afirma que toda a suíte original rodou sem workaround: essa prova é a variante.
**F1 fechado** para este artefato/combinação, sem ampliar a confiança a proxies hostis.

## PostgreSQL, telemetria e cleanup

Servidor próprio em Docker Desktop/`desktop-linux`, PostgreSQL18.6 aarch64-musl,
imagem já disponível `postgres:18.6-alpine`, `--pull=never`, ID
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Container `6b11f23f1165fa36e09fd06fb33f8b2d138b18c365295c9a80f3ebf4affff6b8`;
rede `ebf6c9cf8fdac62bd5edfbdb23534704a4ebb01849f4a28a5939bce50e249ff4`.
Ownership conferido por labels/IDs nos raws locais; token privado não reproduzido aqui.
Tmpfs `/var/lib/postgresql`, sem bind/volume persistente; porta `127.0.0.1:51998`.

Harness copiado: exatamente três endpoints55433 substituídos pelo endpoint próprio.
SHA original `c007e0fee6a939d9a09d262cba07edb51b6f446c647f38e5e1263fcb23574e0f`;
privado `3eaada595ee2a2cfc968b58d5a0057602b2ef2ef48410e20ff625fe58cc3008a`.
SQL/bootstrap/migrations existentes, sem edição para passar, somente nos DBs
descartáveis deste servidor. Nenhuma conexão ao PostgreSQL compartilhado55433.
Runtime e migrator com superuser/BYPASSRLS/createdbfalse; catálogo real registrado
na variante. Ao terminar: apenas postgres/template0/template1, nenhuma sessão client.

Observe real preservado, nenhum `enabled:false`; env por allowlist, sem credenciais
herdadas/.env. Placeholders originais e `OBSERVE_ENDPOINT=http://127.0.0.1:52008`
como defesa. Collector local: **0 batches/0 bytes**, sem payloads registrados.
O wrapper distinto prova instrumentação mesmo sem exportação; não é uma captura
universal de egress. Nenhum serviço remoto/chave real foi habilitado.

Cleanup em `finally` externo ao Vitest, com labels/IDs antes de remover somente
recursos próprios. Harnesses destruíram seus DBs normalmente nesta rodada, antes
de remover o servidor. `consumer/48-cleanup.json` e `50-final-resource-verification.json`:
DBs gerados ausentes, container/rede/volumes/sandbox ausentes, receipt ainda válido,
34 subprocessos com `groupEmpty:true`, PG/collector/HTTP com **ECONNREFUSED**.
Snapshot/TMP próprios removidos; artefato/receipts/raws/scripts preservados.

Biblioteca: lease ausente, staging/negative sandboxes removidos, pool directories
removidos por asserts originais; runtime groupEmptytrue, sem escalada. O inventário
do TMP compartilhado observou um diretório `019-qa-cli-*` de ownership não comprovado
durante a janela; não foi atribuído à rodada nem removido por prefixo. A garantia de
cleanup refere-se aos recursos próprios identificados, não ao esvaziamento do TMP
compartilhado ou à interrupção de trabalhos externos.

## Execuções, instrumentação e critério de parada

| Execução | Motivo e classificação | Resultado |
| --- | --- | --- |
| Revisão019/ADR/delta e preflight | **finding F1 + código novo aprovado**, contexto reutilizado | ACs revisados, allowlist de dois inputs, sem baseline/gate antigo. |
| Coletor library, quatro gates | Delta real019 exige uma rodada nova |1085/1085; lint0/typecheck1/build wrapper0, negativos e freeze íntegros.|
| Preflight consumidor/variante | Prevenir falhas de montagem antes dos gates |Três ajustes próprios descritos abaixo; nenhuma execução de produto a repetir.|
| Coletor consumer,34 comandos | Novo artefato instalado e nova captura atual |Gates0 e84/84, pack/PG/telemetria/cleanup; argv/cwd/UTC/exits individuais em `consumer/49-executions.json`.|
| Variante34, dentro do coletor | Cenário novo autorizado para atingir transaction sob Observe |3/3, HTTP A/B/A, max1 e catálogo; F1 fechado.|
| Leitores/review/final-verify/finalize | Interpretar os mesmos raws, comparar outputs e confirmar cleanup |Sem suíte/gate adicional; IDs/sockets e tarball conferidos.|

**Falhas próprias somente no preflight**, não findings do produto: probe avulso de
tsgolint usou path lexical em vez do realpath; literal SQL do gerador de variante
exigiu escape; `node --check` não era parser adequado ao `import type` da fixture.
Resolvidos antes dos gates consumidores; parser TS6.0.3 de fontes, sem emissão/runtime,
registrou zero parse diagnostics. Notas em `preflight-notes.json` e fonte final em
`variant-preview.ts`. Não houve relaxamento de flags, novo skip, fix em WIP ou retry
de gate. A falha antiga de PATH/lint da V1 não foi repetida.

Sem retrabalho de prompt, subdelegação, CodeRabbit, baseline por inércia ou nova
arquitetura. Critério de parada atingido após library + consumer + variante.
**Recomendação:** coordenador pode prosseguir ao sync local condicionado do mesmo
tgz validado, verificando os58 hashes no destino e o estado atual do consumidor externo. Isso
não é aprovação de AC6 já executado nem autorização para mudar vendor/manifest/lock.

**Memória consultada: sim** — query019/Observe e contexto recebido012/ADR0010/F1V1.
**Documentação reaproveitada:** grounded-docs Nest12.3.3 custom providers/lifecycle/
Reflector e SDK Observe0.3.22, incluindo o get trap instalado já lido. Sem pesquisa
redundante ou nova dependência/API de produto. Evidências locais ignoradas em
[`evidence/019-observe-method-accessors/`](evidence/019-observe-method-accessors/),
sem staging forçado. Story e registro do coordenador não foram editados.
