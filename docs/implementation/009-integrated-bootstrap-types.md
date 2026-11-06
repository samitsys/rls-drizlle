# Story 009 — Bootstrap integrado e contrato tipado

## Fase A — instalação e levantamento, 2026-11-04

**InProgress; sem QA.** Escopo desta execução: AC1 e levantamento de contratos.
Não implementa executor, API `/drizzle`, emissão ou classificador de tipos. Não
executa lint/typecheck/test/build, SQL, Docker ou consumidores empacotados. A fase B
depende da conclusão independente de Architect; seus arquivos em escrita não foram
lidos, alterados ou aguardados por polling.

Memória consultada: sim, `Nortrez/rls-drizzle` via briefing/handoff-list/query,
resumo da coordenação e artefatos 002/006, ADRs 0004/0005. Sessões abertas são também
trabalho paralelo; nenhum handoff da sessão coordenadora foi consumido. Baseline
006 Done/QA PASS de investigação e 007/008 Done veio da delegação vigente; não
reinterpreta isso como G3/G4/G5 aprovados. RTK e devLoadAlwaysFiles/fallback não
existem nesta árvore. Sem Git; hashes identificam inputs, não commit inventado.

### Pins e instalação

Registry oficial consultado **19:48:56.916Z–19:49:01.625Z**, antes de instalar.
Evidência: [009-bootstrap-types.json](evidence/009-bootstrap-types.json), com URLs,
UTC, engines, metadata pertinente, tarballs e integridades.

| Pacote | Pin peer + dev no workspace | Critério |
| --- | --- | --- |
| `drizzle-orm` | `1.0.0-rc.5` | Alvo humano exato; `rc5` aponta a sufixo diferente e não é usado. Sem `engines` declarado; isso não promete suporte. |
| `pg` | `8.23.1` | `latest` estável reconfirmado; Node `>=16.0.0`; satisfaz peer Drizzle `>=8`; API Pool/client e queries parametrizadas documentadas. |
| `@types/pg` | `8.23.1` | `latest` e tag `ts7.0`; `typeScriptVersion:5.6`; declarations próprias requeridas porque pg não declara `types`. Sem engine declarado. |

Os três peers são **exatos**, sem range de compatibilidade inferido; tipos pg são
peer porque o futuro contrato distribuído referencia `Pool`. Também estão em dev
para desenvolvimento local. Não é promessa de API integrada: somente instalação
e import focais foram verificados. Não se importaram Nest ou drivers extras.
`pg-cloudflare@1.4.1` é transitive opcional de pg, não outro driver de banco.

Raiz permanece `private:true`, Node `26.13.0`, npm declarado `11.20.0`, somente
workspace `packages/tenancy`. Nome interno/exports root/scripts/core inalterados.
Root `package.json` não precisou mudar; lock reconciliou o manifest do workspace.
`website` não foi instalado e seus manifests/lock mantêm hashes anteriores.

O primeiro shell abriu Node `24.21.0` (apenas descoberta). Toda instalação/probe foi
executada com binário absoluto Node **26.13.0**, npm **11.20.0**, `darwin/arm64` e
PATH explícito. Launcher `env -i`; subprocessos recebem allowlist literal com HOME,
TMPDIR/cache e user/global npmrc vazios e exclusivos. Não foram fornecidos tokens,
proxies, `NODE_OPTIONS`, variáveis DB ou `.env`. A observação do ambiente acrescentou
`__CF_USER_TEXT_ENCODING`; origem/impacto não estabelecidos, como no registro 006.

| Execução | Motivo | Exit / resultado |
| --- | --- | --- |
| A01 / A02 | Conferir runtime/npm escolhidos | 0 / 0; `26.13.0` / `11.20.0` |
| A03 / A04 | Ambiente observado e config npm efetiva | 0 / 0; engine-strict/save-exact true, ignore-scripts false |
| A05 `npm install --engine-strict --ignore-scripts=false --no-fund --foreground-scripts` | Instalar e reconciliar lock real | 0; 16 pacotes adicionados, 25 auditados, 0 vulnerabilidades reportadas |
| A06 `npm ci` com as mesmas flags | Reproduzir a árvore em cópia limpa com lock, sem node_modules/website | 0; 23 adicionados, 25 auditados, 0 vulnerabilidades reportadas |
| A07 / A08 `npm ls --all --json` | Conferir árvore limpa e árvore real | 0 / 0; outputs idênticos, peers opcionais vazios não são drivers instalados |
| A09 import ESM + geração SQL, sem DB | Confirmar runtime pg/Drizzle e assinatura da factory instalada | 0; `defineRelations`, `drizzle({client:pool,relations})`, SELECT `$1`, zero clients, `pool.end()` aguardado |
| Verificação focal e cleanup | Conferir transcrição contra raw state, invariantes/hashes e ausência de filhos/resíduos próprios | 0; `EVIDENCE_AND_INSTALLATION_INVARIANTS_OK`, temporário exclusivo removido às 19:56:15.457Z |

`ci` é repetição **necessária por AC1**, não rerun de gates. `npm ls` cobre duas
árvores diferentes. Sem tentativas/falhas de install ou retrabalho de prompt.
O aviso de atualização npm `12.2.1` ficou registrado, sem atualizar ferramenta.
Scripts normais, sem mudança de policy: os **23 manifests instalados**, incluindo
workspace, não têm preinstall/install/postinstall/prepare; não alegar execução de
hooks inexistentes. Audit normal não equivale à revisão supply chain da story 014.

Lock após install, antes/depois de ci e no handoff:
`09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
Manifest do workspace:
`f2b0437ce38df0891f49adf20cfc3d0910bf2c6dc8982c192a1069f5a195d7b1`.
Integridades registry/lock e versões instaladas conferidas; validação normal npm,
não auditoria independente de signatures/tarballs. Outputs de install/ci/import são
integrais no JSON; config/ls têm campos pertinentes, inventário e hashes dos outputs,
não cópia integral. HTML adquirido é identificado por hash e trechos, não snapshot
integral permanente. Metadata/engines ausentes não constituem suporte comprovado.

### Levantamento dos contratos instalados — insumo, não decisão de API

- `node_modules/drizzle-orm/node-postgres/driver.d.ts:8–20`: database parametrizado
  por `TRelations extends AnyRelations`; factory pública aceita config com `client`
  (`Pool | PoolClient | Client`) e relações; mock não é executor.
- `node-postgres/index.d.ts` exporta `NodePgTransaction`; `session.d.ts:28–32`
  declara callback `(tx: NodePgTransaction<TRelations>) => Promise<T>` e options
  `PgTransactionConfig`; nested recebe callback sem options.
- `pg-core/session.d.ts:18–30`: `isolationLevel`, `accessMode`, `deferrable` e
  **`snapshot`** em união discriminada por isolation. O subset público de produto
  deve ser ratificado na fase B; não copiar automaticamente todo upstream. Nada
  nesta execução autoriza `snapshot` ou nova opção no produto.
- `@types/pg/index.d.ts:202/207/320–321`: `connect():Promise<PoolClient>`,
  `end():Promise<void>`, `release(err?:Error|boolean):void`. Exports de `@types/pg`
  incluem ESM `index.d.mts`. Tipos upstream têm `any` em queries pg, não autorização
  para apagar inferência própria/Drizzle. Nenhum tipo de API foi escrito nesta fase.
- Fontes runtime instaladas foram somente lidas e têm hashes no JSON. A factory
  preserva client fornecido. `node-postgres/session.js:52–85/90–100` inclui captura
  de erro de rollback externo e supressão no nested; não prometer preservação de
  erros/release ao compor client emprestado só por essa leitura. Lifecycle efetivo
  e política de erros pertencem à story 011, com evidência real, sem atribuir à RC
  bugs da versão histórica nem aprovar lifecycle por inspeção.
- Docs pg consultadas: [queries](https://node-postgres.com/features/queries),
  [transactions](https://node-postgres.com/features/transactions) e
  [Pool](https://node-postgres.com/apis/pool): parâmetros separados do SQL,
  transação na mesma instância de client, release/end explícitos. Migração
  [RQB v2](https://orm.drizzle.team/docs/relations-v1-v2) menciona RC.5. Docs vivas
  contextualizam; declarations/tarball instalado definem o contrato observado.

### Handoff e limites

**Instalação congelada para 010:** pg e types disponíveis no host/workspace com
os hashes acima. Não rodar outro `npm ci` na árvore compartilhada nem limpar
`dist/.test-dist` sem lease coordenado. A liberação de DB/compilação de 010 depende
da coordenação e de emissão autorizada; esta entrega não autoriza target externo.

009 continua **InProgress**: aguardam ratificação independente concluída de emissão
e API antes da fase B, AC2–6, evidências restantes de AC7 e QA-A consolidado 009+010.
Três TS2307 RC.5 permanecem somente waiver histórico exato ADR0005, não reexecutados
aqui; **G3 parcial e G4/G5 PENDING**, sem novo claim de suporte/RLS/compilação.
Cleanup confirmado no JSON: diretório exclusivo `009-phase-a-0USTvH` removido,
ausência verificada e zero processos filhos residuais identificados por ownership.
`node_modules` instalado no repositório é entrega intencional, não resíduo temporário.

## Fase B — parada por diagnóstico novo

**InProgress / BLOCKED tecnicamente**, sem Review ou QA. Motivo novo da execução:
Architect concluiu [ADR0006](../decisions/0006-waiver-aware-artifact-emission.md) e
[009-emission-design.md](009-emission-design.md); ambos e a story atual foram lidos
integralmente. Memória/contexto da fase A reaproveitados. Não houve reinstalação,
`npm ci`, alteração de dependências/lock, Nest, DB ou uso de outputs compartilhados.

### Implementação parcial preservada

- Contrato type-only em `src/drizzle/{contracts,index}.ts`, exportado apenas por
  `/drizzle`; root/core não alterados. `TenantDatabase<TRelations>` exige access,
  callback async com `NodePgTransaction<TRelations>` e metadata readonly; resultado
  genérico. `TenantTransactionOptions` usa somente `Pick<PgTransactionConfig,
  'isolationLevel'|'accessMode'|'deferrable'>`; não inclui `snapshot`.
- `TenantDatabaseOptions` tipa Pool, relations, authorizer, tenantIdType/settingKey.
  Nenhuma factory runtime, stub ou executor fake foi criado.
- Fixture `executor-contract.types.ts` contém asserts positivos (select, insert/
  returning, RQBv2, raw parametrizado, prepared, nested, resultado e non-any) e
  directives negativas para access/metadata/schema/options/superfícies indevidas.
  **Ainda não foi aprovada**: remoção das directives, controles mutados e respectivos
  oracles não foram implementados/executados após a descoberta do blocker.
- `tsconfig.json` mapeia o subpath público ao barrel source durante desenvolvimento.
  `tsconfig.types.json` é noEmit. `tsconfig.test.json` herda as opções rigorosas e
  exclui `*.types.ts` apenas da emissão de testes; o checker integral original
  continua incluindo todos os `src/**/*.ts` e `tests/**/*.ts`.
- A ligação de scripts novos no manifest foi desfeita **somente para os próprios
  edits desta fase**, após parar: scripts executáveis originais foram restaurados,
  sem deixar referências a helpers inexistentes. Novo subpath type-only permanece.
  `type-diagnostics.mjs`, `compile-checked.mjs`, recibos, runner/lanes e testes de
  tooling **não foram implementados**. `tooling.test.ts` original permanece intacto.

### Experimentos focais reais, não gates do produto

Tudo ocorreu no diretório exclusivo `009-phase-b-30lKk5`, usando explicitamente
Node **26.13.0** e CLI local TypeScript **7.0.2**. Dependências do sandbox apontavam
à instalação congelada; nenhuma instalação adicional ou alteração nelas.

| Execução | Motivo e resultado nativo |
| --- | --- |
| Caracterização checker | Fixture própria mínima importando `sql`, strict true/skipLibCheck false/noEmitOnError true, noEmit/listFiles: exit **1**, três TS2307 conhecidos. Não herdava os flags adicionais da base do produto; não valida seu grafo. |
| Caracterização emissor | Mesma fixture, noEmit false/noEmitOnError false/listFiles/listEmittedFiles: exit **2**, os mesmos três erros; JS, declaration e ambos maps produzidos somente no sandbox. Nenhum output promovido ou executado. |
| Contrato público focal | Snapshot de sources próprios + nova fixture e configs reais herdadas; `tsc -p tsconfig.types.json --noEmit --pretty false --locale en`: exit **1**, **sete diagnósticos upstream**, zero locais observados. Sem compilar os arquivos de 010 ou fingir gate integral. |
| Conferência do arquivo de logs | Decodificação Brotli/JSON e SHA-256: exit **0**; 111267 bytes completos, exits nativos 1/2/1 preservados. É checagem de evidência, não aprovação de tipos. |

A fixture focal do contrato herdou também `exactOptionalPropertyTypes:true`,
inalterado na base. Além das três tuplas históricas, ocorreram estes novos erros:

| Path relativo ao Drizzle instalado | Código / posição |
| --- | --- |
| `cockroach-core/policies.d.ts` | TS2420, 14:15 — CockroachPolicy / CockroachPolicyConfig, propriedade `as` |
| `cockroach-core/roles.d.ts` | TS2420, 7:15 — CockroachRole / CockroachRoleConfig, propriedade `createDb` |
| `pg-core/policies.d.ts` | TS2420, 14:15 — PgPolicy / PgPolicyConfig, propriedade `as` |
| `pg-core/roles.d.ts` | TS2420, 8:15 — PgRole / PgRoleConfig, propriedade `createDb` |

As mensagens comparam union incluindo `undefined` com propriedade opcional sem
essa union. Não atribuir esses quatro à allowlist TS2307, nem dizer que a
caracterização mínima os elimina. A execução parou nesse ponto, conforme ADR0005/
0006 e o plano: **não se tentou emitir o projeto com sete erros**, relaxar flag,
instalar driver, aplicar patch/shim, ampliar waiver ou repetir probe em busca de verde.

Logs integrais dos três subprocessos, incluindo grafo/listFiles dos dois primeiros,
estão em `phaseB.logArchive` de [009-bootstrap-types.json](evidence/009-bootstrap-types.json),
comprimidos sem perda por Brotli/base64 e SHA-256 do JSON descomprimido. O campo
`phaseB.publicContract.argv` registra a invocação focal exata. Os campos da fase A
permanecem snapshots daquela fase, não hashes atualizados do código parcial B.

Ocorreu correção **própria de transcrição de evidência**: um payload gzip incompleto
foi substituído pelo arquivo Brotli integral e sua decodificação/hash conferidos
antes da entrega. Uma tentativa de restaurar o manifest foi interrompida pelo
transporte e repetida com sucesso; não foi rerun de instalação ou de compilação.

### Handoff bloqueado ao coordenador

Lock permanece `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
Manifest parcial atual: `17247e3632761e84211239ca3ac4f4d017bf40e112149f2b105c6b1d266d8f87`.
Scripts originais, pinning e instalação mantidos; nenhum lease de `dist/.test-dist`
foi adquirido, nenhum desses outputs foi limpo/escrito. Atualização superveniente
da coordenação: 010 terminou autoria offline e está congelada; 013 agora escreve
CLI/testes offline disjuntos. Esses arquivos 013 não foram lidos e nenhuma autoria
parcial foi usada para caracterizar o blocker. Esta execução não libera DB,
compilação compartilhada ou contorna o blocker; não é retrabalho de prompt.

É necessário decidir o tratamento dos **quatro novos diagnósticos** antes de
retomar admissão/emissão e concluir AC2–7. Não há autorização para absorvê-los no
waiver atual. Após desbloqueio e implementação restante, QA-A deve executar, em
fan-in coordenado após freeze de **todos** os writers 009/010/013 offline, uma rodada
dos quatro gates raiz reais (`npm run lint`,
`npm run typecheck`, `npm test`, `npm run build`) mais controles bootstrap/negativos
e lane de fixtures em lease serial. Não executar agora helpers ainda inexistentes.

Sem Review/Done, QA PASS, suporte integrado ou claim G4/G5. Cleanup confirmado às
**20:13:50.860Z**, exit 0: arquivo de logs comparado com os três registros originais,
hashes e scripts originais conferidos; zero filhos residuais, sandbox próprio removido
e ausência verificada. Nenhum lease/output compartilhado adquirido ou remanescente.

## Fase C — implementação submetida a Review

**Motivo novo: aceite humano “Aceitar quatro TS2420” (ADR0007) + findings locais.**
Não é repetição da instalação nem reclassificação dos resultados históricos A/B.
AGENTS, story atual, ADR0007 e desenho de emissão atualizado foram lidos completos;
o QA parcial `009-type-blocker-review.md` foi reaproveitado como evidência, não PASS.
As seis correções da coordenação na fixture foram preservadas (usos `void` e todas
as directives); 013 não foi alterada e os dois arquivos010 ainda em apply não foram
lidos. Sem instalação, ci, dependências novas, DB, gates raiz ou outputs compartilhados.

### Contrato e scripts entregues

- `/drizzle` continua **type-only**, sem factory/executor runtime inventado. Mantém
  `TRelations`, callback `NodePgTransaction<TRelations>`, access obrigatório, metadata
  readonly e resultado inferido. Opções públicas são somente isolationLevel/accessMode/
  deferrable; Pool dedicado/relations/authorizer/tenantIdType/settingKey tipados.
- `scripts/type-diagnostics.mjs` verifica Node26.13.0/TS7.0.2, pin peer/dev/lock/versão
  instalada RC.5, integridade/URL, resolução física única e **seis hashes de
  declarations conferidos contra o snapshot006**. Parser preserva mensagens e suas
  continuações; somente CRLF é normalizado. ANSI, final truncado, stderr desconhecido,
  falha/signal/timeout, diagnóstico global/TS2578, nova tupla ou multiconjunto não
  exatamente igual aos sete são bloqueadores. Zero com native0 é CLEAN, não waiver.
- O checker integral exige `showConfig.files` igual a todos os arquivos TS de src e
  tests. Configs efetivas mantêm strict/skip false/EOPT true/noEmitOnError true;
  grafo real, CLI, configs, outputs brutos e exits são registrados. `typecheck --native`
  não converte native1 em zero. `.checked-typecheck.json` é evidência local gerada.
- `scripts/compile-checked.mjs`: lease exclusivo por pacote, invalidação do destino
  fixo, snapshot de fontes/testes/configs/scripts/manifests/lock/compilador/deps,
  checker integral + checker-alvo + contraprovas, depois emissor em staging próprio.
  **noEmitOnError:false somente no emissor**, sem noCheck/transpile-only. Exige os
  mesmos diagnósticos/grafo/options/includes e inputs estáveis entre passagens.
  Confere todos os JS/declarations/maps esperados, lista de emissão e exports;
  promove por rename e grava recibo fora de dist. Cleanup/lease falho revoga output
  e recibo da própria tentativa; ownership incerto nunca é roubado. SIGINT/TERM
  invalidam a admissão CLI; processos compiler/runtime usam grupos próprios.
- `scripts/run-tests.mjs` adquire lease e exige recibo atual + hashes dos inputs e
  outputs antes/depois do runtime; mantém descoberta de `.test.js`, recusa zero
  suítes e propaga o exit real. Alteração de fonte/output não vira fallback stale.
  `tooling.test.ts` conserva os oracles002 no bootstrap independente `.mjs`; isso
  evita depender de uma admissão correta para testar o próprio pipeline.
- Root/workspace oferecem `test:rls-fixtures`, `test:sql`, `test:http`, `test:doctor`.
  Seus destinos exatos são, respectivamente, `rls-fixtures.integration.js`,
  `sql-executor.integration.js`, `nest-http.integration.js`, `doctor.integration.js`.
  Uma lane ausente falha, não skip/stub verde. `test:harness` permanece disponível.
  Para consumir a mesma emissão fresca no fan-in, chamar diretamente o runner/lane,
  evitando repetir preparação sem motivo. `test:tooling` inicia por Node/ESM.
- Recibos `.checked-{test,build}-receipt.json` e evidências `-last.json` são locais,
  não conteúdo distribuível (`files:["dist"]`). O pack/consumer final da014 ainda
  deve consumir `verifyReceipt` sob lease e validar o tarball real; esta story não
  implementa nem aprova a distribuição/pack.

### Positivos, negativos e artefatos — prova focal explícita

Os experimentos usam **snapshot próprio conhecido**: core/contrato desta story,
fixture executor atual e testes do tooling, sem copiar os writers010/013. Não são
gates integrais do produto nem uma redução dos includes para alegar aprovação.
Os configs reais copiados mantêm todos os seus includes e flags; o checker exige
todos os arquivos TS existentes no snapshot. QA-A deve repetir no grafo integrado
congelado; nenhuma evidência focal substitui isso.

No snapshot final (22:17:46.736Z–22:18:30.124Z):

| Comando focal / fase | Native / wrapper / resultado |
| --- | --- |
| `type-diagnostics.mjs --native` | **1**, sete aceitos / zero novos; não strict PASS |
| Preparação test e build: checker integral + alvo | **1 / 1** em ambos, sete exatos |
| Emissor test e build | **2** em ambos; diagnostics e grafo iguais ao checker-alvo |
| `compile-checked.mjs test` / `build` | Wrapper **0 / 0**, somente `WAIVER_APPLIED` |
| Remoção das 16 directives, por preparação | Native1; sete upstream + **16 locais**, cada posição/código/hash de mensagem conferido separadamente, nunca como waiver |
| Reparo dos 16 erros mantendo directives | Native1; sete upstream + **16 TS2578** exatos; prova de que cada directive deixa de ser necessária |
| Runner do snapshot | **0**, três testes runtime (marker de tooling + wrappers dos oracles); não suíte total do produto |
| Consumer das declarations geradas | **1**, sete upstream / zero novos, grafo alcança `dist/drizzle/contracts.d.ts`; sem mapping source |

O consumer foi ligado por diretório ao pacote emitido; **não tgz instalado/G5**.
Import runtime do barrel `/drizzle` confirmou exports vazios (somente tipos), não
factory fake. Inventário final: **9 JS no target test**, **24 arquivos no build**
(JS/declarations/maps). A fixture negativa `.types.ts` não foi emitida. Ambos os
recibos cobrem **5739 hashes de inputs**, digest final
`884d046b3b5241f20015c54193cf370d819501d939ec38ba3f9fb500c17e7225`, incluindo deps
instaladas e executável nativo TS. O conjunto físico do snapshot é identificado
pelo path próprio no JSON; não confundir esse digest com a árvore integrada.

Os quatro runners de integração, deliberadamente ausentes nesse fixture pequeno,
retornaram **1** com `Missing compiled lane`; nenhum acessou DB. Isso prova falha
por ausência, não implementa SQL/HTTP/doctor nem reprova a lane010 real.

### Execuções de desenvolvimento e findings próprios

Há dez testes bootstrap persistentes. Foram exercitados em grupos focais, não
declarados como uma rodada QA integrada de dez testes. Grupos finais observados:
classifier 2/2; config/identity 1/1; output regression 1/1 (também pelo runtime);
cleanup/pipeline/failure regression 3/3. Identity/lease/inventory também passaram
no primeiro grupo. A rodada completa no checkout congelado fica para QA-A.

| Execução | Motivo / classificação de repetição | Resultado |
| --- | --- | --- |
| Hashes das seis declarations / fixture types inicial | Aceite humano novo, validar identidade e oracles locais | Hashes006 iguais; positivo native1/7 aceitos, remoção native1/16 rejeições locais |
| Bootstrap inicial | Desenvolvimento de scripts novos | 5/6; **falha própria** no teste mutava TS2307 para código malformado; parser recusou corretamente; caso alterado para TS9999 válido |
| Classifier + primeiro output regression | Finding anterior + caso novo | 2/2 classifier; **falha própria**: diretório de testes ausente gerava ENOENT, não a mensagem de zero suites; runner corrigido sem remover assert |
| Lint focal dos sete arquivos próprios | Encontrar warnings novos sem rodar gate raiz | Exit1, 13 warnings próprios (escapes redundantes/finally); corrigidos sem desligar regra |
| Config/identity + output regression | Cobrir config/decl adulterada e stale outputs | Output passou; **falha própria do teste**: cache de require causava recusa por resolução alternativa antes do hash; contraprova passou em subprocesso fresco |
| Primeiro runtime dos wrappers TS | Testar bootstrap sob node:test real | Exit1; **falha própria**: NODE_TEST_CONTEXT herdado tornava o subprocesso silencioso; env allowlist corrigida, asserts mantidos |
| Reexecução focal após correção | Findings anteriores, fontes modificadas | Runtime0, prepare0, consumer native1 sob waiver; sem instalar ou repetir gates raiz |
| Revisão de ownership/cleanup | Finding interno: falha ao liberar lease precisava revogar artifact promovido | Revogação adicionada; cleanup/pipeline/failure 3/3, erro local impede emissor e invalida destino antigo |
| Lint focal corrigido/final | Mudanças próprias/finding aberto | Exit0; zero warnings/errors nos sete arquivos próprios |
| Snapshot focal final | Validar emissão/recibos após hardening novo | Native1/checkers1/emissores2/wrappers0/runtime0; consumer1; logs preservam também tentativa runtime falha anterior |
| Selagem do archive C | **Falha própria de transcrição**: dois caracteres excedentes no primeiro base64 | Artefato gerado dos bytes originais e decodificado/conferido, exit0; 2355774 bytes/SHA-256 válidos, A/B preservados; sem repetir compiler |

Não houve retrabalho de prompt; updates de writers/autorização são dependências
reais. Logs integrais de compiler/config/version e comandos focais de emissão/
runtime/consumer estão em `phaseC.logArchive` da evidência, Brotli/base64 com hash.
As execuções bootstrap/lint intermediárias têm resultados no ledger e transcript;
não foram substituídas retroativamente por resultados verdes. Controles negativos
intencionais não são erro aceito do produto.

### Prontidão para QA-A / leases

**Implementação para Review; nenhum QA PASS/Done.** Lock preservado:
`09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
Node26/npm11.20/pins e base rigorosa inalterados. Novo manifest root/workspace só
liga scripts/subpath; não houve install/ci ou alteração do lock. Hashes atuais de
todos os arquivos próprios relevantes estão em `phaseC.inputHashes`.

Depois de o coordenador congelar 009+010+013 offline e liberar outputs:

```sh
# PATH deve começar no binário Node26.13.0; não herdar o shell Node24 observado em A.
node --test packages/tenancy/scripts/checked-tooling.test.mjs
npm run lint
npm run typecheck
npm test
npm run build
# Consumir o MESMO recibo test atual, com recursos/lease serial autorizados:
node packages/tenancy/scripts/run-tests.mjs rls-fixtures
```

QA deve capturar os comandos separadamente: typecheck esperado não zero sob waiver
não autoriza `|| true`, nem encadear `typecheck && test` para impedir o avanço aceito.
Conferir configs/grafo integrado completo, sete tuplas/identidade, negativos,
emissão/recibos/symlinks/cleanup e todos os testes core/harness/corpus/CLI presentes.
Não executar SQL/HTTP/doctor enquanto suas lanes reais não existirem; elas devem
falhar por ausência. Nenhum desses gates raiz/lane DB foi executado por este worker.

Memória consultada: sim, contexto e evidências anteriores/QA/ADRs reaproveitados;
sem novo handoff MCP midtask. G3 parcial; inferência integrada e demais verificações
pendentes do QA; **G4/G5 sem waiver**. Cleanup C confirmado às **22:33:35.781Z**,
exit0: archives B/C e registros originais confrontados, 17 hashes atuais e fontes
focais iguais às entregues, ambos recibos atuais conferidos. Temporário exclusivo
removido/ausência verificada, zero processos próprios residuais; nenhum lease ou
staging compartilhado adquirido. Não foram criados recursos de DB.

## Fase D — SEC009-RUNNER-SIGNAL-01

**Candidato corrigido e congelado para Review; QA independente pendente.** O HIGH
da revisão `docs/qa/009-bootstrap-static-review.md` invalida a garantia histórica
de cancelamento da fase C. O raw independente foi reutilizado por hashes: contrato,
classificador, sete tuplas, seis declarations e oracles continuam válidos; o runner
C com `spawnSync` não encerrava o runtime quando seu próprio PID recebia SIGTERM.
Nenhum resultado A/B/C foi reescrito ou promovido a aprovação.

### Mudança confinada

- `run-tests.mjs` agora usa `spawn` assíncrono. Registra SIGINT/SIGTERM **antes do
  lease**, encaminha o primeiro sinal lógico ao grupo POSIX criado exclusivamente
  por seu filho `detached`, aguarda `close` e existência zero do grupo. Descendentes
  no grupo continuam cobertos quando o leader já terminou. Sem handler global de
  `uncaughtException` ou sucesso inventado.
- Timeout padrão **300000 ms**, grace **1000 ms**, espera pós-SIGKILL **5000 ms**;
  polling de existência a cada 20 ms. Sinais retornam **130/143**, timeout **124**,
  falha de spawn **1**. Exit natural não zero/sinal real são preservados; leader
  que deixa descendentes após exit0 resulta **1**, depois de encerrar o grupo.
  `RUNTIME_RESULT` explicita PID/PGID, exit/sinal nativos, motivo e escalada.
- `compile-checked.mjs` separa `leaseAsync`: aguarda Promise **e teardown**, depois
  libera somente directory/owner com inode/dev/token originais e sem symlinks.
  Lease incerto/residual não é roubado. Teardown não confirmado marca
  `retainLease`, conservando trava e falha; esse fallback não é sucesso/cleanup
  comprovado. O teste persistente injeta esse marcador; nenhum grupo real ficou
  pendente nos canaries executados.
- Recibo próprio revogado em abort/falha, com inode/dev/token e identidade do
  package. Recibo/lease substituído ou symlink alheio é preservado e causa erro.
  Descoberta, zero suítes, nomes exatos das lanes e hashes antes/depois do runtime
  continuam ativos. Turnos explícitos entregam sinais pendentes durante hashing
  síncrono antes de iniciar runtime ou declarar sucesso.
- Escopo suportado da supervisão: **darwin/linux, grupos POSIX**. Não há prova de
  portabilidade Linux nesta máquina darwin; outros platforms falham explicitamente.
  Processos hostis que escapem do grupo/session e SIGKILL no próprio runner estão
  fora da garantia; não se promete revogação por sinal não interceptável.
- Só três fontes alteradas: runner, helper de lease e teste original
  `checked-tooling.test.mjs`. Classificador/manifests/lock/configs/contratos/types
  preservados. Não houve leitura de testesCLI WIP, alteração010/013/12, DB,
  install/ci, gates raiz, outputs compartilhados, subagentes ou MCP midtask.
  `runner-signals.test.mjs` e seus relatórios pertencem a outro executor, não foram
  lidos, editados ou incorporados como aprovação da autoria D.

### Provas próprias — não programa integrado nem QA

Snapshot físico exclusivo de core/contrato009 e dependências do lock, canaries
próprios e cinco scripts009 enumerados; nenhuma cópia indiscriminada de scripts
WIP. Node **26.13.0**, TS **7.0.2**, RC.5/pg/types **8.23.1**, flags rigorosos e
allowlist exata mantidos. Duas preparações focais: inicial e após ajuste concreto
de exit do leader; ambas **full1/target1/emitter2/wrapper0**, sete aceitos/zero novos,
`16+16` contraprovas. **Não é tsc PASS.** Não se repetiu preparação por assert.

Para os asserts do mesmo programa, restaurou-se somente o recibo original do
fixture, após restaurar fonte/output, e `verifyReceipt` reconferiu identidade e
hashes. É reutilização controlada do canary admitido, não mecanismo de readmissão
produtivo nem autorização para restaurar recibos de uma aplicação.

| Execução | Motivo / repetição | Resultado |
| --- | --- | --- |
| Lint inicial de runner/lease | Código novo da correção | exit0, zero warnings/errors |
| `--test-name-pattern='async lease:'` inicial | Novo helper; sem copiar WIP | 1/1, exit0; Promise pendente mantém trava, rejeição libera, foreign/symlink preservados, retainLease mantém trava |
| `setup.mjs` próprio | Snapshot físico + admissão canaries | wrapper0, checkers1/emitter2, sete exatos, negativos16+16 |
| `cases.mjs` próprio | Finding HIGH e caminhos de falha | **14/14**, exit0; sinais reais SIGINT/SIGTERM cooperativos e resistentes/grandchild, timeout124, exit7, sinal natural143, sucesso0, source mutation bloqueada, spawn error1 e quatro casos foreign/symlink |
| `final-cases.mjs` próprio | Ajuste adjacente no mesmo supervisor: preservar exit7 do leader que deixa descendant; não ampliar para compiladores | **4/4**, exit0: nova preparação + leader0→1, leader7→7, SIGTERM resistente final143. Grupo vazio e escalada comprovados; preparação concorrente real recusada com EEXIST **durante teardown**, lease ainda presente |
| `startup.mjs` próprio | Sinal enquanto verificação inicial está ativa | exit0 do instrumento; runner143, sem spawn de runtime, sem lease/recibo residual |
| Teste async final | Assertions adicionais de cleanup residual e troca de diretório/inode | 1/1, exit0; nova rodada por mudança de teste, não repetição de QA |
| Lint focal final dos três arquivos | Fontes modificadas desde o lint inicial | exit0, zero warnings/errors |

Os canaries longos registram handshake com PIDs/PGIDs e `ps` antes de sinalizar;
não usam sleeps como ordenação. Durante resistência, recibo já ausente, descendant
vivo e lease presente; concorrente não chega a compilar. Ao terminar, grupos e
PIDs conhecidos ausentes. Simulações de objetos foreign foram preservadas pelo
produto e removidas explicitamente pelo instrumento, pois pertencem ao fixture.

Nenhum teste/comando D falhou; não houve retrabalho de prompt. A mudança após os
14 casos é classificada como **finding local de preservação de exit**, não
reexecução arbitrária: a versão anterior devolveria1 para leader7 com descendant.
Os casos específicos e SIGTERM final foram exercitados no hash final; os demais
14 são evidência da versão D imediatamente anterior, registrada separadamente.
O teste persistente ganhou assertions finais depois da última preparação; foi
executado diretamente no checkout final. Seu hash no snapshot compilado é o
anterior (não contém esses asserts novos), divergência explicitada no JSON.

### Freeze e próxima revisão

| Fonte final | SHA-256 |
| --- | --- |
| `scripts/run-tests.mjs` | `6b5f75191a1a91a87ee923e5af0bfa31c5c44aaa263002f445459abf942e206f` |
| `scripts/compile-checked.mjs` | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` |
| `scripts/checked-tooling.test.mjs` | `168bcac85d1676e547f84ef0d88b3628da3fd6301d7c9f2c9a764c37d7d4a701` |

Paths da tabela são relativos a `packages/tenancy/`. Logs brutos de preparação,
canaries/handshakes, instrumentos reproduzíveis e hashes ficam no archive D da
evidência. Hash lock permanece `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`;
classificador permanece `74a312cc74bf5b832ef42e94e75948af475ae9754349fe9d1069dbb5d4ac5ae1`.

Antes de gates compartilhados, QA distinto deve revisar os hashes finais e a
regressão independente de sinais quando seu autor a congelar. Comando focal do
teste próprio: `node --test --test-name-pattern='async lease:' packages/tenancy/scripts/checked-tooling.test.mjs`.
Não executar o bootstrap completo que copie WIP ou preparar outputs compartilhados
sem freeze/liberação da coordenação. O plano QA-A anterior continua pendente;
**Review não é QA PASS, Done ou G3 integral; G4/G5 sem waiver**.

Memória consultada: **sim**, checkpoint/conversa, ADR0007 e auditoria C reutilizados;
nenhuma nova chamada MCP midtask. Cleanup D confirmado às **23:05:51.826Z**, exit0:
**45 PIDs / 13 grupos próprios ausentes**, lease/recibo sem resíduos e TMP removido.
Archive D de **1946684 bytes**, SHA-256
`c13534ab3b01400071a1f1ece0dea03f7b485260c06ccea8c2e6e959930b16bd`,
decodificado/conferido; A/B/C preservados. Nenhum output/lease compartilhado ou
recurso DB adquirido. Status InProgress → Review, sem atribuir aprovação própria.
