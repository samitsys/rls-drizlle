# Dev012 — candidata Nest staged

**STAGED_ONLY_CANDIDATE_AUTHORED, sem apply.** Story012 permanece **Draft**.
Autoria de produção em TMP próprio após GO PO/dispatch; não é Ready/Review/Done,
QA, DI/HTTP/G4 runtime ou integração. Apply exige 011 Done + QA-B, Ready,
ownership/autorização expressos e confronto dos baselines.

## Inputs congelados e escopo

- Desenho FINAL `012-nest-di-design.md`, SHA-256
  `0319069be21c5b81d2b1f98625d259a42c3228072a0a5046ba2bb54cb71a709f`.
- Probe FINAL `evidence/012-nest-di-probe.json`, SHA-256
  `c238491f8252dcaf80c228c50c93f774fa2944a1e2a629b017b7b3e40499cdb6`:
  **28/28 + sete negativos reutilizados, não reexecutados**. É pesquisa DI com
  sentinelas, não comportamento da candidata demonstrado.
- Produção011 reconstruída dos bytes de `evidence/011-staged-executor.json`,
  manifest `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
  Cada hash foi conferido antes da reconstrução; nenhum stub/interceptação. AC3
  ocultando secundário continua bloqueado, proposta de mudar obrigação não aceita;
  não muda esta API de DI nem autoriza execução do produto.
- Core/contratos/fixture tipada009 copiados por paths enumerados e hashes congelados;
  sem copiar CLI, Test011/Test013 em WIP ou harness. Nenhum teste de outro autor lido.
- Somente quatro fontes candidatas, todas em TMP owned. Escrita no checkout limitada
  a este relatório e `evidence/012-staged-nest.json`; nenhum src/tests/exports,
  manifests/lock/root, scripts, ADR, story, QA ou output compartilhado alterado.

## API congelada para TestAuthor

```typescript
TenancyModule.forRoot<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): DynamicModule;

TenancyModule.forRootAsync<TRelations extends AnyRelations, TDependencies extends unknown[]>(
  options: AsyncTenancyOptions<TRelations, TDependencies>,
): DynamicModule;
```

`AsyncTenancyOptions` conserva imports por `ModuleMetadata` público, `inject`
obrigatório com mapped tuple readonly e `NoInfer`, callback com parâmetros anotados
`...TDependencies` e retorno `TenantDatabaseOptions<TRelations> | Promise<...>`.
`useClass?: never`/`useExisting?: never`; runtime recusa esses campos e qualquer
campo próprio desconhecido, mesmo com valor undefined. Captura factory/tokens/
imports em definições próprias, sem cachear Promise ou executor em método estático.
Tokens simbólicos **não** provam nominalmente o tipo/ordem dos valores no container.

Entrypoint futuro **somente `/nest`** exporta:

- `TenancyModule`;
- `TENANT_DATABASE = Symbol('TENANT_DATABASE')`, local, nunca Symbol.for;
- type `AsyncTenancyOptions`.

Sem forFeature/isGlobal/multibanco, provider de teste público ou segundo argumento
de instrumentação do probe. Root independente não ganha import Nest. Contratos DB
continuam em `/drizzle`; provider Nest chama de verdade `createTenantDatabase` de
`../drizzle/index.js` reconstruído da011, preservando tx nativo/metadata/TResult.

## Implementação candidata — sem alegar prova runtime

- `RegistryModule` privado estático compartilha provider `RegistrationRegistry` por
  API pública Nest. `Scope.DEFAULT` + factory **cria registry novo no container**;
  sem singleton/WeakMap global, instância estática, storage cross-app ou internals.
- Marcador UUID novo por forRoot/forRootAsync, useValue imutável explícito na metadata.
  Claim síncrono: segundo marker marca failed e lança erro de duplicata. Mesmo marker
  pode recuperar claim; segundo bind falha. Registry guarda **estado de binding**,
  não `TenantDatabase<AnyRelations>`, Pool, delegate ou Promise com generic apagado.
- Opções sync validadas/capturadas na definição e recapturadas no provider. Async
  factory aguardada uma vez por provider/container antes de captura/bind. Snapshot
  próprio readonly; não congela/muta Pool, authorizer ou relations do consumidor.
  Setting REQUIRED/gramática integral e subset de opções011 preservados.
- Executor real construído dentro do provider, após claim/opções válidas, inerte
  quanto a DB I/O conforme código011. Delegador `TenantDatabase<TRelations>` mantém
  assinatura genérica, tx/metadata/resultados e fecha sobre delegate tipado local.
- `configured → active` somente em `onApplicationBootstrap`, com um claim/bind;
  registry sem binding eager (incluindo propagação request scope) recusa o hook.
  `transaction` recusa **sincronamente** antes de active ou após closed: não aguarda
  bootstrap, não chama o delegate e não cria barreira que possa deadlockar.
- `onModuleDestroy` fecha o gate. Não chama Pool.connect/query/end, não cancela SQL
  ativo e não assume drenagem/shutdown do consumidor. Biblioteca não faz I/O SQL
  nos caminhos de configuração/duplicata; providers externos podem ter I/O próprio.
- `Module(metadata)(Class)` público, inject explícito e Scope.DEFAULT em providers;
  nenhum flag de decorators alterado. Imports transitivos Nest confinados a `/nest`.

Privados em `module.ts`: registry/claim, factory providers, quatro tokens internos,
validator/captura e `NestTenancyError`; nenhum export pelo barrel. Códigos próprios
constantes, sem cause externo/config/DSN/SQL/token no erro:
`TENANT_NEST_CONFIG_INVALID`, `TENANT_NEST_FACTORY_FAILED`,
`TENANT_NEST_DUPLICATE_REGISTRATION`, `TENANT_NEST_BINDING_INVALID`,
`TENANT_NEST_BOOTSTRAP_INCOMPLETE`, `TENANT_NEST_NOT_ACTIVE`, `TENANT_NEST_CLOSED`.
Falhas das transações já ativas continuam pertencendo ao executor/error boundary
da aplicação; não se promete sanitizar todos os logs de providers/Nest externos.

## Aquisição própria e feedback noEmit

Nest não estava instalado no root; TMP do probe já foi removido. Tentou-se primeiro
reaproveitar cópias físicas das deps pinadas existentes e adquirir Nest normalmente.
**Falha própria de preparação:** o lock novo não recebeu resolved/integrity dos
pacotes copiados. A identidade Drizzle recusou antes de iniciar tsc; não foi erro
TS aceito nem motivo para relaxar checker. Lock inicial e observação foram guardados.

Correção: mover **só a cópia own** e o lock inicial para paths próprios, manter
manifest exato e fazer aquisição normal limpa no mesmo TMP. Sem patch de lock,
force/ignore-scripts/override ou instalação no root. Não houve ci nem repetição dos
28 casos. HOME/cache/TMP/npm user/global configs vazios próprios e env allowlist,
sem token pessoal, .env ou preload. Scripts normais; notices npm preservados, não seguidos.

Pins efetivos: Node **26.13.0**, npm **11.20.0**, common/core **12.3.3**,
reflect-metadata **0.2.2**, rxjs **7.8.2**, TS **7.0.2**, @types/node **26.6.6**,
Drizzle **1.0.0-rc.5**, pg/@types/pg **8.23.1**. Sem platform-express; DI de produção
não exige seu adapter HTTP. Manifest e ambos os locks integrais, engines/integrities,
env/argv/UTC/PIDs/stdout/stderr/exits estão no JSON antes do cleanup.

Comando nativo, cwd `snapshot/packages/tenancy` do TMP próprio:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node \
  ../../node_modules/typescript/bin/tsc -p tsconfig.json \
  --pretty false --locale en --noEmit --listFiles
```

**Native1, sete tuplas completas exatas, zero novos/locais/TS2578**, 997 arquivos
transitivos no grafo. Não tsc PASS, G3 integral, gate global ou emissão admitida.
Base e config copiadas sem mudança: strict/EOPT/noEmit/noEmitOnError true,
skipLibCheck false e demais flags mantidos, sem experimentalDecorators/
emitDecoratorMetadata novos. Classificador009 congelado verifica pin/integridade/
declarations e tuplas, sem ser editado. Todo grafo staged012+produção011 reconstruída
e fixture009 foi checado; não houve redução do programa integrado para alegar PASS.
Nenhuma fonte candidata importada/executada; sem JS/declarations/dist/.test-dist.

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Setup físico e hashes | Despacho staged novo; reconstruir produção011 e conferir probe | exit0, quatro baselines ausentes |
| npm --version | Identificar acquisition tooling próprio | exit0 / 11.20.0 |
| npm install --engine-strict inicial | Deps reais para feedback, preferindo cópia física | exit0, lock inicial preservado |
| Precondição do feedback | **Falha própria**: entradas copiadas sem integridade no lock | instrumento1; tsc não iniciado/native null |
| Repair own + npm install --engine-strict limpo | Remediar identidade sem patch/supressão | exits0/0; lock íntegro e todos os pins concretos |
| Feedback noEmit completo | Tipar implementação real nova | tsc1, sete aceitos/zero novos; instrumento0 |
| Diffs/selagem/cleanup | Conservar candidatos e confirmar ownership | Resultado final no JSON |

Sem falha de tipos local, retrabalho de prompt, subagente ou runtime da biblioteca.
A aquisição repetida tem motivo **falha própria de preparação**, não reinstalação
do probe por inércia. Não se executaram os sete negativos ou os28cenários novamente.

## Freeze e reconstrução

| Target futuro | Baseline | Candidata SHA-256 |
| --- | --- | --- |
| `packages/tenancy/src/nest/module.ts` | null / ausência exigida | `723ee7d619f5ce19fd4bcc18c29227429c86c4c380a8621a8c086f45e5d19edf` |
| `packages/tenancy/src/nest/contracts.ts` | null / ausência exigida | `06f9f86f26ad1789fbd8e11cea725539d602463cf32c0b56b0e21c8987edc3ab` |
| `packages/tenancy/src/nest/tokens.ts` | null / ausência exigida | `88a7ce1f3cae55c8acb3fbf90ddf043550b4d19e91462f943f9881b120de434e` |
| `packages/tenancy/src/nest/index.ts` | null / ausência exigida | `f81824306e923577db69b8c2cab2050de40c2b2c3a2824d62e5b0e3d4aa0d221` |

JSON `evidence/012-staged-nest.json`: bytes UTF-8 integrais/diff contextual/produced
hash de cada target, ausência esperada, metadata do grafo, origem011/probe,
manifests/locks/npm raw e instrumentos reconstruíveis. Reconstrução em TMP novo,
nunca copy sobre checkout; apply só após barreiras e novo confronto de hashes.

Limites preservados: registry/probe não prova DI do produto nem HTTP/PostgreSQL;
duas cópias físicas/loader duplicado, lazy loading, override/mutação de metadata,
multibanco e request-scoped authorizer não suportados no boundary inicial. Hooks
posteriores podem operar/falhar após ativação, sem atomicidade de todo bootstrap.
Uso anunciado após app.init/listen resolver. SQL ativo não é revogado pelo gate;
HTTP abort não implica cancel SQL, e ownership de Pool é sempre do consumidor.
G4/G5, AC3 nativo011 e QA-C/consumer continuam separados/pendentes.

Memória consultada: **sim**, consulta inicial breve + conversa/desenho/probe/produção011
por hashes; sem escrita permanente, handoff MCP midtask ou leitura de WIP alheio.
Cleanup verificado e manifest candidato final são registrados no JSON antes da entrega.

Selagem concluída em **05/11/2026 00:10:33.711Z**, exit0: quatro candidatos
reconstruídos dos bytes do JSON e conferidos por hash/diff; os quatro targets
continuam ausentes no checkout. **Sete PIDs e três grupos próprios ausentes**,
filhos npm aguardados, nenhum processo residual no TMP; cópias node_modules, HOME,
cache, configs e TMP removidos/ausência verificada na mesma execução. Nenhum
client/Pool/SQL/HTTP, bootstrap DI ou lease/output compartilhado foi criado.

Manifest congelado dos quatro candidatos:
`1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`.
Todos os baselines são **null / ausência esperada**. Estado final somente
**STAGED_ONLY_CANDIDATE_AUTHORED**; story Draft, apply/DI/HTTP/G4/G5/QA pendentes.
