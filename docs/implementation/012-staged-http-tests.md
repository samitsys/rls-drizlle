# 012 — candidatos staged de testes DI/HTTP

**Vigente: v2 — STAGED_ONLY_TYPEFEEDBACK_EXACT7_NOT_PASS.** Quatro candidatos não
aplicados; feedback noEmit final **native1/exatamente7/zero novos/zero TS2578**.
Não é tsc PASS, G3 integral, runtime ou QA-C. Story012 continua Draft.

As seções até **Fase2** preservam o relato histórico da autoria v1, então sem
compilação e com noEmit PENDING. A fase2 abaixo encerra somente essa pendência de
feedback de fonte. A v1 integral, inclusive evidência e relatório, está no histórico
do JSON; testes/DI/HTTP/DB/emissão continuam não executados.

## Escopo e FINALs consumidos

GO PO: story012 §§47–116 e plano FINAL, seção14, sob despacho do coordenador.
Autoria exclusivamente no TMP `012-staged-http-tests-50fuihsm`; checkout recebeu
somente este relatório e `docs/implementation/evidence/012-staged-http-tests.json`.
Nenhum src/tests real, manifest, lock, export, config, story, ADR, QA ou record de
outro autor foi alterado; freeze QA-A do checkout respeitado.

- Produção011 FINAL: manifesto
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
  Cinco hashes/sourceUtf8 e manifesto canônico conferidos. Testes011 em WIP **não
  foram lidos**, copiados ou usados como schema. AC3 de rollback oculto continua
  bloqueado; a proposta de alteração **não foi aceita**.
- Produção012 FINAL, recebida durante esta autoria: manifesto
  `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`;
  JSON SHA256 `fa5042be7579609d03f9abaa98362bffa09b12e3cd5173057d4bbf8fb124abb8`.
  Quatro sourceUtf8/hashs e manifesto conferidos **após** o handoff; nenhum TMP
  WIP foi lido. Exports `/nest`, tuple NoInfer e códigos reais reconciliados.
- Desenho FINAL: `0319069be21c5b81d2b1f98625d259a42c3228072a0a5046ba2bb54cb71a709f`.
  Probe FINAL: `c238491f8252dcaf80c228c50c93f774fa2944a1e2a629b017b7b3e40499cdb6`.
  **28/28 e sete negativos históricos reutilizados, não reexecutados.** Seu
  node_modules foi removido; receita/lock não são dependências disponíveis.
- Corpus005 e estratégia DI/HTTP/AUTH/CTX reutilizados, sem modificar seu estado.
  Fixture TEXT010 fornece uma parent sentinela por tenant, com `${run}_A/B/C`:
  os candidatos exigem essas tuplas exatas não vazias e o oracle global18, não
  presumem as duas linhas do exemplo genérico antigo do corpus.

## Freeze dos quatro candidatos

Todos os targets reais foram conferidos **ausentes**, inclusive symlinks.
Baseline de cada arquivo: **null / ausência obrigatória**, não autorização de apply.

| Target futuro em `packages/tenancy/tests/` | SHA256 |
| --- | --- |
| `nest-module.test.ts` | `5aea85e09f84c75096cab9c57577cb6b1ee201d5411c5263fe1ae01375b63d43` |
| `nest-http.integration.ts` | `59c52c6bed7ff35b7d80bcb8be6a7d4b11101fa5a50eef66236ea63eed77914b` |
| `nest-contract.types.ts` | `7f1bcca50b943e09420caf67dafee05d6f8f6d81af12f52cffd769d8767d0e9b` |
| `support/nest-http-app.ts` | `66b31187679921ff11ae342aacc61c0035f67782ac3c97e8447d0d38df09f3ef` |

Manifesto dos quatro candidatos:
`b9ab749319a069034990105b1370d88810f7b5ad9a0351da1fe5b2a37b91ba43`.
Evidência própria SHA256:
`a3ffecb74b053a994df14a2dda31cbab9162c5ac5acb6e44fa6b3d70eb1f87c9`.
O JSON conserva **bytes UTF-8 integrais**, targetPath, baseline, producedSha256,
diffUnified, manifesto, inputs, matriz expandida, pendências e instrumento de coleta.

## Matriz autorada — nenhum resultado runtime

| Grupo | Quantidade autorada | Oracles concretos no código |
| --- | ---: | --- |
| DI real futura | 28 | Sync/async awaited-once; 12 duplicatas (3 combinações × opções iguais/diferentes × branches invertidos); mesmo DynamicModule deduplicado; dois contexts; eager constructor/onModuleInit; throw/reject/null/authorizer ausente; missing provider/request scope; quatro seletores; hook posterior falho. |
| Cleanup da fixture | 1 | `usingCleanup` conserva identidades de primário + cleanup em AggregateError, inclusive `throw undefined`; não representa rollback nativo. |
| HTTP + PG explícitos | 26 | Ordem auth/authorizer/acquire/work; canonicalização; credenciais inválidas, spoofing e headers ambíguos; Host/path; rota pública sem bypass; writes/erro/rollback; reuse max1; overlap max2; falha A com B ativo; dois apps; descendente fechado; abort e close com SQL nativo ativo. |
| Negativos de tipos | 21 | Root sem Nest; metadata readonly; tuple/callback/retorno/seletores; settingKey obrigatório; relations/coluna/valor; access explícito; TResult/callback; ausência de Pool/bypass. |

Os sete temas negativos do probe foram adaptados à API real, com controles
adicionais. As directives são **somente na fixture negativa**, nunca em dependências.
Não há `test.skip`, `test.todo`, executor/transaction fake ou import placeholder.
**Executados0; pass/fail observados:null.** As contagens não são cobertura provada.

### DI e tipos

Imports futuros usam os subpaths públicos `/nest` e `/drizzle`; a DI chama a
factory011 real, não um executor sentinela. Consumers anotam `AppDb` e callbacks
de dependência explicitamente. Tokens continuam símbolos fracos: o controle de
symbols trocados é **positivo**, sem falsa garantia nominal/ordem no container.
Tx nativo, select/insert/relations/raw e TResult têm asserts de igualdade/NotAny.

`Module/Controller/Get/Req/Inject/UseGuards/Catch` são aplicados como funções públicas,
sem decorators de sintaxe nem alteração dos flags base. Nenhum testhook/segundo
argumento do probe ou import de registry/classe de erro privada foi usado.

Após FINAL012, erros têm oracle literal de **código + mensagem sanitizada sem cause**:
config inválida, factory failed, duplicate registration, bootstrap incomplete,
`NOT_ACTIVE` e `CLOSED`. Os dois últimos exigem **throw síncrono**; uma Promise
rejeitada observada não satisfaz o assert. Deadline da fixture, erro de rede ou
throw do callback sentinela não são aceitos como rejeição correta do gate.
`BINDING_INVALID` é conhecido, mas não se força estado privado por hook artificial.
Missing provider continua exceção externa Nest, separada da sanitização da biblioteca.

Unitários futuros criam **Pool pg real inerte**, com socket Unix sob TMP próprio,
sem listener/DB e sem conexão intencional. Observam eventos/contagens/ending/ended;
somente o owner encerra. Sem monkey-patch para contar invocações de métodos: eventos
zerados não são alegados como prova dinâmica universal de zero connect/query calls.
Resources pré-congelados não são presumidos mutáveis: compara-se o estado antes/depois.

### HTTP autenticado da aplicação, não feature de auth da biblioteca

Guard da fixture verifica credencial Bearer opaca em mapa fechado do servidor e
produz identidade por objeto conhecido. Authorizer externo verifica membership A/B
e canonicaliza aliases. Header é somente claim. Principal A alegando B exige403
antes de acquire; credenciais ausentes/malformadas/forjadas/expiradas exigem401.
Header tenant ausente/vazio/duplicado/comma exige400, por decisão desta aplicação.
Nenhuma dependência JWT/IdP foi adicionada nem decoder chamado de autenticação.

Controllers chamam **explicitamente** `db.transaction(access, callback nativo)`.
Schema/relations próprios correspondem a `Fixture Text.parents/children` de010,
sem copiar o schema WIP011. SQL usa driver/tx públicos reais futuros; não há Pool,
NodePgTransaction ou resposta SQL simulados. Erro AggregateError sintético existe
somente como fault do authorizer/error boundary e do helper de cleanup, nunca
como prova de preservação do erro secundário de rollback011.

Dois apps têm teste futuro que chama B **dentro da transaction de A**, com Pools
distintos, para detectar ALS global/reentry indevido; B deve retornar B e A continuar
A. Os demais casos não reimplementam a matriz SQL011: provam o caminho HTTP novo
e reutilizam `fixture.oracleRls()` fechado após app/Pool cleanup.

`NOTICE NEST012_SQL_ACTIVE` antecede pg_sleep no SQL fechado. Abort do cliente e
close ocorrem após esse evento, sem sleep de ordenação; a unidade deve drenar ao
deadline nativo **57014**, não cancelar instantaneamente. Após destroy hooks,
gate fechado recusa chamada nova sem revogar a unidade já iniciada. Requests,
descendentes e transactions são aguardados; erro HTTP sempre tem body constante,
sem causa/DSN/principal/token/SQL. Streams ainda precisam ser auditados no futuro.

## Pendências concretas para o coordenador

1. **P012-TYPES — PENDING:** nenhum checker/lint rodou. Depois de autorização,
   materializar em snapshot todo o grafo real:4 produção012 +5 produção011 +core
   +4 candidatos Test +helpers/transitivos e exports futuros. Dependências Nest
   não existem no root nem nos TMPs removidos. Não houve aquisição nesta entrega.
2. **P012-SUPERVISOR — PENDING antes de qualquer runtime:** parent temporário FINAL,
   por hash, que valide/register IDs owned antes de `resources-registered` ACK,
   observe streams, supervise/reap grupos POSIX e só audite/remedeie IDs após child
   close. A entrada candidata exige IPC e `--012-http-runtime-authorized` antes
   de adquirir recursos; **não executar diretamente**. Falhas de bootstrap parcial
   também precisam de processo delimitado, pois Nest pode não devolver referência.
3. **P012-INERT/PRIVATE — limites:** contagem real de eventos, não spy de métodos;
   registry/markers não são inspecionados. Prova pública usa identidade dos providers
   e SQL dos dois apps; não promete acesso a internals nem atomicidade de hooks.
4. **P012-RUNTIME/QA-C — BLOCKED:** 011 Done + QA-B,012 Ready, autorização de apply,
   dependências/hashes e baselines. A proposta AC3 não aceita não libera nada.
   Outro QA-C revisará esta autoria; HTTP no monorepo não substitui PACK instalado.

Pins futuros: Node26.13.0/TS7.0.2/common/core12.3.3/reflect0.2.2/rxjs7.8.2,
Drizzle1.0.0-rc.5, pg/types8.23.1, tipos Node26.6.6; platform-express12.3.3 somente
quando materializar o adapter HTTP. Todos os flags base continuam obrigatórios.
Feedback opcional futuro é `--noEmit`: native1 somente com **sete tuplas exatas e
zero novas**, nunca PASS;0 só se zero diagnósticos. **G4/G5 sem waiver.**

## Comandos, refinamentos e cleanup

Só leituras e autoria, mais comandos Python de metadata: shapes/ausência e TMP;
nomes dos28 casos históricos; hashes/manifests/source FINAL; validação textual;
`python3 <TMP>/collect.py` para selar bytes/diffs/matriz e remover o TMP. Todos
**exit0**, sem interpretar/importar TS/JS. Um `/bin/ps -axo ...` read-only da coleta
foi aguardado e seu PID confirmado ausente. Zero filhos de checker/install/runtime.
Verificação final `python3 -`, **exit0**: JSON/UTF8/manifesto, quatro hashes/diffs,
inputs FINAL inalterados, baselines ainda ausentes e TMP removido. Somente metadata;
não parsing/compilação TypeScript nem teste.

Refinamentos de fonte, **não repetição de gate**: critérios contra deadline/network
como falso sucesso; agregação de cleanup; NOTICE nativo; cross-app dentro de A;
e reconciliação dos códigos/throw síncrono após a nova dependência FINAL012.
Houve checagem textual antes e depois desses ajustes; não houve red/green runtime,
falha de compilação ocultada, reexecução do probe ou retrabalho de prompt.

Bytes e diffs foram reconstruídos/verificados **antes** de remover somente
`012-staged-http-tests-50fuihsm`. Ausência do TMP e dos quatro targets no checkout
confirmada na mesma execução. Nenhum app, Pool, listener, socket DB, container ou
processo de teste existiu para limpar. Nenhuma alegação de cleanup runtime provado.

Reconstrução futura: conferir manifesto/hash de cada `sourceUtf8` no JSON e exigir
ausência atual do target, inclusive symlink; escrever primeiro em **novo TMP owned**.
Diffs não são autorização para apply. Divergência de baseline ou contrato exige
parar/revisar, nunca sobrescrever trabalho do usuário.

**Memória consultada: sim — conversa, FINALs011/012, desenho/probe e corpus005
reaproveitados.** Sem MCP midtask, subagente, remote, gates, instalação compartilhada
ou alteração dos arquivos009/010 de trabalhos anteriores.

## Fase2 — feedback real de tipos, v2, sem runtime

Nova autorização explícita recebida para fechar `P012-TYPES`, sem liberar
integração012. Produção012 manifesto `1eee2604…52958f0` e produção011
`adaafd8d…7355df` reconstruídas dos UTF-8 finais/hashes conferidos; nenhuma mudança
nesses nove candidatos. Não foram lidos o desenho/fix active-client em WIP,
testes011/CLI013 ou os dois writers de indexCLI/testSignals do checkout.
AC3 e o HIGH011 seguem com seus owners, sem aceite humano inferido desta fase.

### Grafo e aquisição limpa

TMP novo: `012-typefeedback-_a_xjsrj`, sob o diretório aprovado. Cópias físicas:
**4 produção012 +5 produção011 +3 core +4 testes próprios +3 helpers =19 TS**,
além dos dois SQL fechados, base/config e manifests. Todos os TS presentes entram
em `include:[src/**/*.ts,tests/**/*.ts]`; transitivos do checker somam **1.108 arquivos**.

Helpers read-only conferidos antes da cópia e na selagem:

- `postgres-harness.ts`: `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a`;
- `rls-fixture.ts`: `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`;
- `doctor-fixture-cases.ts`: `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4`.

Uma instalação **normal limpa**, começando sem node_modules/lock e sem copiar
dependências parcialmente. Manifest próprio pinado, HOME/cache/prefix/TMP e configs
npm user/global vazios próprios; env allowlist sem tokens/NODE_OPTIONS/configs
pessoais. `npm install --engine-strict`, scripts normais, sem force/ignore-scripts/
override. Exit0;42 pacotes instalados. Manifest/lock integrais e integrities estão
no JSON. Notice de atualização npm foi guardado, não seguido. Audit incidental0
vulnerabilidades não é avaliação de supply chain da014.

Pins efetivos: Node26.13.0/npm11.20.0/TS7.0.2/common/core12.3.3/reflect0.2.2/rxjs7.8.2/
Drizzle1.0.0-rc.5/pg e tipos8.23.1/tipos Node26.6.6. Identidade Drizzle validada por
versão, URL/integrity e **seis hashes de declarations** autorizadas; binário nativo
TS também hashado. **platform-express não instalado:** o grafo usa common/core e
INestApplication públicos, sem import/declaration do adapter concreto. O peer de
runtime HTTP continua sendo pré-condição futura, não foi simulado.

### Imports reais, sem alias/exports artificial

Antes do primeiro checker, os quatro testes próprios foram ajustados de imports
do futuro pacote para **barrels source relativos reais** (`../src/index.js`,
`../src/nest/index.js`, `../src/drizzle/index.js` e equivalentes no helper).
O manifest do pacote entregue por Prod012 foi conservado; não se acrescentaram
exports `/nest`, workspace links ou `paths`. A config focal só acrescenta `noEmit`
e herda a base byte a byte. Esse feedback verifica interfaces de fonte, **não os
exports publicados ou instalação do consumer014**. O negativo root sem Nest agora
aponta ao root source real; symbols trocados continuam controle positivo fraco.

### Checker e falha própria preservada

Comando das duas rodadas, cwd `<snapshot>/packages/tenancy`:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node \
  <snapshot>/node_modules/typescript/bin/tsc \
  -p <snapshot>/packages/tenancy/tsconfig.json \
  --noEmit --pretty false --locale en --listFiles
```

`--showConfig` e identidade foram registrados antes de cada rodada. strict,
EOPT, noUncheckedIndexedAccess, noEmitOnError e demais flags herdados permanecem
true; skipLibCheck=false, sem noCheck/paths/relaxamento. Nenhum JS/declaration/map
foi emitido em src/tests; nenhuma fonte candidata foi importada/executada.

| Rodada | UTC / exit nativo | Diagnósticos e consequência |
| --- | --- | --- |
| noEmit1 | 05/11/2026 00:44:28.063–00:44:29.126 / **1** | Sete aceitos + **3 próprios**: `raw.rows` no fixture types; mapa de credenciais inferido só com `fixture-a`; `identity.rows` no helper. Bloqueado, raw e sources integrais preservados. |
| noEmit2 | 00:44:57.538–00:44:58.528 / **1** | **Sete tuplas completas exatas, zero novas/locais, zero TS2578**,1.108 arquivos. Classificação, **não tsc PASS**. |

Correção restrita a dois testes: `execute(...,'objects')` retorna array nativo,
logo acessos/asserts agora usam o array, não `.rows`; o mapa explicita a união
readonly dos dois subjects de fixture. Nenhum cast/any, tipo de tx apagado,
supressão nova ou alteração de produção. **21 directives preservadas na mesma
ordem**, sem TS2578 final; não houve campanha adicional de remoção/mutação delas.

A segunda rodada é **falha própria justificada**, não repetição de probe/gate para
buscar aprovação. Toda v1 e a primeira rodada com três erros continuam disponíveis,
inclusive sources, config, full stdout/stderr, listFiles e hashes. Não há finding
de produção inferido desses erros próprios.

### Manifesto vigente v2 e conservação de histórico

| Target futuro em `packages/tenancy/tests/` | SHA256 v2 |
| --- | --- |
| `nest-module.test.ts` | `d7f1ae9119af34901ccb308a2f9dc3f5ce6a566092e26aeaaec0de8733ab2999` |
| `nest-http.integration.ts` | `e96a5063faef6483632cf58a3df0f7a206d5e7d832f268c7f8431d2afd2c6d2a` |
| `nest-contract.types.ts` | `802daf18893d2f80cbb0647a722439e3cec8809cd92480076d37bf1169c93fd1` |
| `support/nest-http-app.ts` | `7ef2b4998e1167cecc5028470177346286f437523871e61dbde0e0ba7aad79eb` |

Manifesto v2: `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`.
Evidência vigente: `7201cad8af04a113df4632fdd6d5de807da4aa9c56446dc4392a691dc7dfe699`.
Os quatro baselines reais continuam **null/ausência exigida**, sem apply.
`history.phase1` contém UTF-8 integral da evidência original com hash
`a3ffecb7…b1f87c9`; `phase2TypeFeedback` contém duas rodadas, diffs v1→v2,
sources/hashes completos, manifest/lock/configs, processos e instrumentos.

### Ledger e cleanup da fase2

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Setup Python | Preservar v1 e reconstruir grafo físico sem ler WIP | 0 |
| Node/npm versions | Identidade do tooling próprio | 0/0 |
| Instalação limpa | Deps reais para grafo novo de testes, não repetir probe28 | 0 |
| TS version/showConfig/noEmit1 | Primeiro feedback real do grafo inteiro | 0/0/**1**, sete +3 próprios |
| TS version/showConfig/noEmit2 | Correção dos três erros próprios; reconferir flags | 0/0/**1**, exatamente7/zero novos |
| Selagem Python | Conservar UTF-8/records/lock/diffs e verificar ausência de processos | 0 |
| Verificação documental final Python | Hashs/histórico/19 sources/1.108 graph paths/21 directives/PIDs/PGIDs/TMP, sem checker novo | 0 |

Todos os processos npm/TSC foram aguardados; **9 PIDs e9 PGIDs registrados**
confirmados ausentes após as chamadas e novamente antes do cleanup, sem resgate.
São IDs conhecidos, não contagem de todo subprocesso efêmero. Após preservar bytes,
removido somente `012-typefeedback-_a_xjsrj`, incluindo node_modules/cache/HOME/configs;
ausência confirmada na mesma execução. Quatro targets reais ainda ausentes.

**P012-TYPES encerrado apenas como feedback de fonte classificado.** Runtime,
supervisor IPC, 011 Done/QA-B/012 Ready/autorização/apply, QA-C e consumer continuam
pendentes. G3 é parcial com native1; **G4/G5 sem waiver**. Nenhum executor ativo,
bootstrap DI, teste29/26, probe28, HTTP, DB, emissão, gate raiz, install compartilhado,
source de outro owner, subagente ou MCP midtask foi executado/alterado nesta fase.
