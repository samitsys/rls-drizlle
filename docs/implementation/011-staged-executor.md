# Dev011 — candidata staged do executor

**STAGED_ONLY / candidate-authored. Não aplicada ao checkout.** Story011 permanece
**Draft**. GO PO e despacho após FINAL Architect autorizam autoria em TMP e estes
dois records; não autorizam Ready, Review, Done, emissão, runtime, QA-A/G4/G5 ou
integração. Dependências009/010 Done e liberação de apply continuam obrigatórias.

## Base e escopo

Lidos AGENTS, story011 com readiness staged, core/contratos congelados e
[`011-executor-contract-design.md`](011-executor-contract-design.md) FINAL,
SHA-256 `35b327b518323bb321629ebcf30efa5ff1487d617ea3dd76bcf2c3702f3a3cc5`.
Implementada exatamente a composição e o seam ali ratificados; sem decisão nova
para contornar rollback. O doc chama de seis campos a lista que enumera os cinco
nomes do contrato; a candidata preserva os campos nomeados do contrato009, sem
adicionar opção ou default por conta dessa inconsistência textual.

Materialização exclusiva no TMP owned
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/011-staged-dev-WAlHUW`:
snapshot físico enumerado de core/contratos009, fixture tipada009 e dependências
reais do lock, sem symlinks de workspace, outros candidatos ou testesCLI WIP.
Root/src/tests/manifests/configs/outputs/scripts009 do checkout não foram alterados
por este autor; alterações concorrentes não foram copiadas nem revertidas.
Os únicos arquivos escritos no repositório são este relatório e
[`evidence/011-staged-executor.json`](evidence/011-staged-executor.json).

## API congelada para autoria dos testes

Export público candidato **somente no `/drizzle`**:

```typescript
export function createTenantDatabase<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabase<TRelations>;
```

- Options existentes: `pool`, `relations`, `authorizer`, `tenantIdType` e
  **`settingKey` obrigatória, sem fallback**. Factory síncrona/sem I/O valida a
  configuração e cria `TenantScope` privado por instância. Chave ASCII sem trim,
  coerção ou newline final; extras DB/cache/logger/hooks não são encaminhados.
- Capturas próprias readonly, sem freeze/mutação de Pool/relations/authorizer do
  consumidor. `relations` conserva referência e generic. O core captura o authorize
  bound e faz autorização, canonicalização, reentrada e fechamento; não foi editado.
- Único método público: `transaction<TResult>(access, work, options?)`. Validação
  de work/subset transacional antes do authorizer/acquire, snapshot próprio de
  isolationLevel/accessMode/deferrable. Não aceita snapshot ou override de tenant.
- Adapter fechado: `pool.connect()` somente após autorização; constrói
  `drizzle({ client, relations })` dentro do lifecycle, sem cache/logger/custom DB.
  Transação/callback usam `NodePgTransaction<TRelations>` nativo, sem assertions,
  `any`, tx fake ou construtores internos.
- Preflight via `tx.execute<TRow>(sql, 'objects')`: chave bind,
  `NULLIF(pg_catalog.current_setting(key, true), '')`, uma linha/shape/scalar
  string|null válidos. Qualquer string não vazia, mesmo tenant, lança
  `TENANT_SESSION_CONTEXT_PRESENT`; shape inválido falha com `TENANT_CONFIG_INVALID`.
  Setter `pg_catalog.set_config(key, canonical, true)` bind/LOCAL é aguardado antes
  de work. Não RESET, injeção de tenant em writes, instalação de policies ou migração.
- Consumidor mantém `pool.end()`. Root barrel não recebe factory; não há run,
  pool, contexto ou bypass público. `contracts.ts` só muda comentário, não assinatura.

Seam **privado**, importável por path relativo `src/drizzle/lease.ts`, nunca pelo
barrel/index do pacote:

```typescript
export interface LeaseControl<TClient, TTx> {
  readonly acquire: () => Promise<TClient>;
  readonly transaction: <TResult>(
    client: TClient,
    work: (tx: TTx) => Promise<TResult>,
  ) => Promise<TResult>;
  readonly release: (client: TClient, discard: boolean) => void | Promise<void>;
}

export function withTenantLease<TClient, TTx, TResult>(
  control: LeaseControl<TClient, TTx>,
  setup: (tx: TTx) => Promise<void>,
  work: (tx: TTx) => Promise<TResult>,
): Promise<TResult>;
```

Helper aguarda acquire; sem handle, zero release. Após acquire, engloba construção
Drizzle/BEGIN/transaction, captura primário na callback, aguarda setup antes de
work e conserva rejeição observável da transaction. Só chama release uma vez:
normal após resolução sem primário, `release(true)` se houve falha anterior.
Cleanup é aguardado; falha de release normal não gera segundo release/descarte.
Só devolve TResult depois de cleanup. Motivo único é relançado intacto; motivos
distintos por `Object.is` produzem AggregateError de mensagem constante, ordem
primário → transaction → cleanup, sem flatten/mutação de erros externos. Estado
wrapper/discriminado preserva `throw undefined/null`, sem sucesso falso se o control
resolver apesar de primário capturado. Sem log de SQL/causas, retry ou inferência
de rollback após COMMIT indeterminado.

Essa descrição é **código autorado e feedback estático**, não comportamento runtime
comprovado. Test author pode importar o seam relativo e usar tipos sentinela de
controle próprios, mas isso não representa um NodePgTransaction/RLS real. Nenhum
teste do outro autor foi lido, escrito ou executado nesta tarefa.

## Blocker AC3 preservado — ramo nativo

**BLOCKED, sem waiver.** Fonte RC.5 instalada
`node_modules/drizzle-orm/node-postgres/session.js`, SHA-256
`79914360c2856772efefd30bfb6dc0d268ea798746ce3d1a40dacd11f02571c4`:
linhas78–84 guardam rollbackError no catch local e relançam somente o primário.
Linhas60–63 não liberam nada se o adapter recebeu um PoolClient já emprestado;
savepoint98–100 também oculta a causa secundária. É inspeção desta RC, não prova
runtime nova, nem extrapolação de Prisma/0.45.4.

**Acessível à candidata:** rejeição de acquire, motivo de setup/work capturado na
callback, rejeição pública da transaction e erro de release. **Inacessível nesse
ramo:** erro secundário de ROLLBACK engolido pelo ORM. Agregar faults observáveis no
helper não satisfaz AC3 para esse ramo nativo. Não há declaração/promessa de que
esse erro foi preservado, nem resultado G4/QA. Spike upstream/decisão sobre solução
por API pública pertencem a outro owner; não executados aqui. Sem proxy de query,
monkey-patch, logger interceptador, BEGIN/ROLLBACK manual, tx aparente ou nova API.

## Feedback opcional de tipos — somente noEmit

Node **26.13.0**, TS **7.0.2**, Drizzle **1.0.0-rc.5**, pg/types **8.23.1**.
Snapshot herda base/config reais sem edição: strict=true, skipLibCheck=false,
EOPT=true, noEmitOnError=true e flags adicionais preservados. Todos os arquivos
TS presentes nesse snapshot entram no checker: fontes candidatas/core e fixture009
inalterada. Não é o programa integrado nem checker com inputs reais excluídos.

Comando nativo em ambas as execuções, cwd `snapshot/packages/tenancy` do TMP:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node \
  ../../node_modules/typescript/bin/tsc -p tsconfig.json \
  --pretty false --locale en --noEmit --listFiles
```

Os argv absolutos, `--showConfig`, versão, grafo, stdout/stderr, exit e mensagens
completas estão no JSON. Classificador009 congelado conferiu path físico, posição,
código, multiline/multiconjunto e seis declarations/integridade RC.5. **Ambas:
native exit1, sete tuplas exatas aceitas, zero novas/locais/TS2578, 628 arquivos no
grafo. Não tsc PASS, G3 integral ou admissão de emissão.** O label histórico
`WAIVER_APPLIED` do classificador é somente classificação desse feedback noEmit.
Arquivos de fonte/teste antes/depois iguais, sem JS/declarations/dist/.test-dist.

| Execução | Motivo / classificação da repetição | Resultado |
| --- | --- | --- |
| Setup físico próprio | Despacho staged novo; confirmar hashes009 e ausência dos novos arquivos | exit0, snapshot sem symlinks; checkout baseline preservado |
| Feedback noEmit1 | Primeira candidata completa, não stub | compiler1 / sete aceitos / zero novos; instrumento0 |
| Feedback noEmit2 | **Finding estático próprio**: `$` do RegExp JS admite terminador final; comparar match inteiro evita aceitar chave fora da gramática | compiler1 / sete aceitos / zero novos; instrumento0; candidato final |
| Primeira selagem | **Finding documental concorrente**: PO atualizou story011 para acrescentar UPSTREAMSPIKE_ONCE | exit1 por hash diferente; parada segura antes de apagar TMP, sem alterar story/fontes |
| Segunda selagem | **Finding de drift externo009**: hash de runner não consumido pela candidata mudou | exit1 na conferência referencial; sem ler/corrigir/copiar/reverter o novo runner; sem repetir tsc |
| Selagem e cleanup | Conservar bytes/diffs/hashes após remover TMP e provar não aplicação | Resultado no JSON próprio |

Nenhuma falha de tipos local foi ocultada ou relaxada; não houve teste/runtime/lint/
gates globais, instalação, DB, emissão ou execução do produto. Uma leitura inicial
usou path de story inexistente e foi corrigida pelo link do desenho; não alterou
arquivo nem repetiu investigação funcional. Sem retrabalho de prompt ou subagentes.

A story foi relida após a parada da selagem: hash inicial
`0ed3cab7d5a2c00ec6e5932a7166d7310bbef9e34eeaba439dd88b83a24c8a08`,
hash corrente revisado
`9076a28f3cb39bdec748ade520fd74d0ece5a12e614658f8e4bdd7678e34c9a3`.
A adição PO autoriza pesquisa upstream **separada**, não altera Draft, targets,
API staged ou bloqueio de runtime/apply dos candidatos. Não foi incorporada como
autorização para este autor executar spike. JSON mantém ambas as proveniências;
contrato FINAL/fontes consumidas/pins e baselines dos cinco targets permanecem
iguais. Sem repetir feedback de tipos por mudança documental e sem sobrescrever
trabalho do coordenador.

A segunda selagem observou o runner009 do checkout em hash
`3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496`,
distinto do referencial D `6b5f75191a1a91a87ee923e5af0bfa31c5c44aaa263002f445459abf942e206f`.
Runner não é input do snapshot/feedback011; nenhuma nova versão foi lida como código,
copiada ou revertida. Outros drifts referenciais, se presentes, ficam discriminados
no JSON. Isto **não** valida a nova009 nem libera base global/apply. A selagem final
confere os inputs realmente consumidos e targets011, conserva a observação externa
e limpa exclusivamente o TMP011. Não reabre o finding009 nem disputa seu ownership.

## Freeze de candidatos — não apply

Paths abaixo são **targets futuros**, relativos ao repo, não fontes instaladas.

| Target | Baseline SHA-256 | Candidata SHA-256 |
| --- | --- | --- |
| `packages/tenancy/src/drizzle/executor.ts` | **null — arquivo ausente esperado** | `8c8aee8625d2ba8df0e0199d8f727fb7d38499aae09c6319a3028929aacedca5` |
| `packages/tenancy/src/drizzle/lease.ts` | **null — arquivo ausente esperado** | `b75d0e2f3fa8da1c3d84b5431996942585648ee07f14ce57e208ff35002b2124` |
| `packages/tenancy/src/drizzle/index.ts` | `f43c46af3d1709a819ebad97852b94d9103f1c6126a5319e9d466a83b1bc71bc` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` |
| `packages/tenancy/src/drizzle/contracts.ts` | `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` |
| `packages/tenancy/src/errors.ts` | `1de5237f789f784159acb29859b973c2a9f77c52ae7138ccad8f62b862cda170` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` |

O JSON contém bytes UTF-8 integrais, targetPath, baseline hash/bytes/ausência,
produced hash e diff contextual por arquivo, mais os logs dos dois feedbacks.
Reconstruir candidatos em TMP novo a partir do JSON, nunca copiar sobre checkout.
Apply continua NO-GO: exige dependências Done, QA-A aceita, Draft→Ready,
transferência de ownership/autorização expressa e confronto de todos os baselines;
divergência exige parar/rebase revisado. AC3 nativo segue BLOCKED; AC2/4/5 e testes
da factory real continuam pendentes de runtime/G4 próprios. Limites de handles,
SQL hostil, cache externo, TRUNCATE e hard abort não ganharam garantias.

Memória consultada: **sim**, consulta inicial breve e conversa/ADR0007/core/desenho
FINAL reaproveitados; sem MCP de escrita/handoff midtask. Cleanup e baseline final
preservado registrados no JSON antes da entrega. A factory do checkout continua
ausente e seus barrels continuam como antes; nenhum export instalado foi criado.

Selagem concluída às **23:27:21.453Z**, exit0: bytes reconstruídos a partir do JSON
e hashes confrontados, cinco baselines dos targets intactos, filhos dos comandos
aguardados, zero processos residuais e TMP owned removido/ausência verificada.
Nenhum client/Pool/DB ou lease/output compartilhado foi criado. Baselines das
declarações novas `createTenantDatabase`, `LeaseControl` e `withTenantLease`:
**null**; os dois arquivos novos continuam ausentes no checkout.

Manifest dos cinco candidatos congelados:
`adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
Estado final **STAGED_ONLY_CANDIDATE_AUTHORED**, story **Draft**, AC3 nativo
**BLOCKED**. Entrega é de candidatos reconstruíveis para test author, não de
implementação instalada, QA ou prova de isolamento.
