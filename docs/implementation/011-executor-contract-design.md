# Dev/Test011 — Factory pública e seam privado de lease

Data: **04/11/2026**. Aria (@architect), chamada manual. **Desenho, sem implementação,
runtime provado ou QA.** [Story 011](../stories/011-tenant-sql-executor.md) observada
**Draft**; QA-A/base aceita e dependências concluídas continuam pré-requisitos da
integração. Não promove Ready, não toca o runner/harness em escrita e não reabre
o modelo transacional da [arquitetura, §§5/7](../architecture.md).

## 1. Decisão pública congelada para autoria

Nome e assinatura ratificados tecnicamente para a implementação011:

```typescript
export function createTenantDatabase<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabase<TRelations>;
```

`AnyRelations` vem de `drizzle-orm`; os dois contratos vêm de
[contracts.ts congelado009](../../packages/tenancy/src/drizzle/contracts.ts).
Declaração acima é especificação, não corpo implementado. Export **somente de
`/drizzle`**, explicitamente pelo [index.ts](../../packages/tenancy/src/drizzle/index.ts),
junto aos três types existentes. Sem wildcard, novo subpath, export no root ou
API pública alternativa que receba driver hooks/DB factory/controle de lease.

Factory é **síncrona e sem I/O**: valida/captura configuração e cria um TenantScope
privado por instância. Não cria Pool, conecta, constrói transação, consulta DB,
instala policy, logger/cache ou abre recursos no bootstrap. `transaction` retorna
Promise e preserva exatamente o contrato009: access explícito, callback com
`NodePgTransaction<TRelations>` nativo e metadata canônica readonly, resultado
genérico e opções públicas restritas. Nenhum modelo de query é duplicado.

### Opções: conservar o contrato atual

Os **seis campos são obrigatórios**: `pool`, `relations`, `authorizer`,
`tenantIdType`, **`settingKey: string`**. `app.tenant_id` é o valor recomendado
dos exemplos/fixtures, **não fallback runtime** nesta implementação.

A arquitetura descrevia um default proposto; o contrato efetivamente congelado009
exige a chave. Não tornar optional nem usar overload/default silencioso por inércia.
Omitir/undefined/null/vazio é erro de configuração, não `app.tenant_id` implícito.
Uma futura mudança de conveniência exige alteração deliberada do contrato e de
seus negativos, não é necessária para entregar011.

Validação mínima antes de qualquer aquisição:

- Opções objeto válido; Pool dedicado fornecido pelo consumidor, com API pública
  `connect` callable. Não aceitar client/DB arbitrário como substituto nem inventar
  que shape check comprove autenticidade/configuração segura de um Pool.
- `relations` presente, objeto válido do contrato público; preservar seu tipo e
  referência, sem parser/reimplementação de schema, mutação ou deep freeze.
  Não exigir tabelas não vazias sem requisito; SQL-only pode ter relações vazias.
- Authorizer obrigatório e método callable, tenantIdType exatamente text/uuid;
  reutilizar a validação/captura do TenantScope existente, sem authorizer permissivo.
- Chave conforme gramática ASCII da arquitetura:
  `^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$`, sem trim/coerção/case folding. Copiar
  a string para configuração própria imutável. Não verificar policy/GUC por I/O
  no bootstrap nem afirmar que mudar a chave migra o banco.
- Não espalhar opções do consumidor em `drizzle`. Inputs extras de DB factory,
  cache, logger, conexão ou hooks não habilitam comportamento e devem ser recusados
  como configuração não suportada, não encaminhados ao ORM.
- Por chamada, validar `work` callable e opções transacionais antes de authorizer/
  conexão. Capturar snapshot próprio dos campos permitidos: isolationLevel,
  accessMode, deferrable, conforme valores públicos RC; ausência/undefined das
  propriedades opcionais segue o tipo009. Recusar snapshot/chave/tenant override
  e campos/valores fora do subset, sem ampliar `TenantTransactionOptions`.

Erros próprios usam `TENANT_CONFIG_INVALID`, sem incorporar input. Falta de access,
negação e resolução inválida continuam com os códigos do core. Código seguro
`TENANT_SESSION_CONTEXT_PRESENT`, já previsto na arquitetura mas ainda ausente no
erro congelado lido, será adicionado somente na implementação autorizada da story.

## 2. Composição por instância e limites

```text
createTenantDatabase: validar + capturar opções + novo TenantScope privado
transaction: validar chamada
  -> TenantScope.execute(access, callback interno)
     -> reentrada/input -> authorizer aguardado -> metadata canônica
     -> withTenantLease(control de produção, setup SQL, work fechado sobre metadata)
        -> pool.connect -> Drizzle no client -> BEGIN -> preflight -> setter LOCAL
        -> work(tx nativo, metadata) -> commit/rollback -> release
     -> finally do scope fecha/restaura frame, inclusive após erro de cleanup
```

O core [TenantScope](../../packages/tenancy/src/context/tenant-scope.ts) já captura
o método authorize bound, instala frame authorizing, aguarda resolução, valida ID
TEXT/UUID e congela metadata. Usar `execute`, não editar/exportar/duplicar o core.
O callback interno só adquire o lease após autorização, e aguarda **também o cleanup**.
Validar work externo evita que a closure interna esconda um work inválido do check
do core e só falhe depois de adquirir client.

Reentrada na **mesma instância**, inclusive pelo authorizer, é recusada pelo core.
Chamadas sucessivas/paralelas usam o mesmo scope com frames próprios. Duas factories
criam scopes separados: não deduplicar configuração por Pool, criar ALS singleton
ou garantir detecção de reentrada cruzando executores independentes. Evitar que a
aplicação componha factories sobre o mesmo Pool como se fossem uma transação.
Detecção de registros Nest pertence ao desenho012, não a um registry global aqui.

Nesting suportável é `tx.transaction` nativo no mesmo tenant, não chamar novamente
a API externa. Frame closed impede nova operação pelo executor no descendente,
mas não revoga tx/builders/prepared handles retidos nem redireciona builders root.
SQL hostil pode alterar o GUC; callback é código confiável, não sandbox.
Consumidor aguarda todo trabalho e continua dono de `pool.end()` e shutdown.

## 3. Um único helper privado: contrato estável de autoria de faults

Caminho proposto da story: `src/drizzle/lease.ts`. Os exports abaixo servem **somente
a imports internos/relativos dos testes**, nunca a index/barrel/exports do pacote:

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

**Especificação type-only não compilada nesta entrega.** Não criar outros runners,
adapter universal, query interface genérica ou factory pública de controles.
`withTenantLease` não conhece tenant, SQL, Nest, Pool, Drizzle ou autorização.
O generic `TTx` não substitui o tipo nativo: só permite provar o controle de Promise/
lease com sentinelas sem fingir implementar um NodePgTransaction.

Adapter de produção fechado dentro do executor, sem argumento público para trocá-lo:

```typescript
const control: LeaseControl<PoolClient, NodePgTransaction<TRelations>> = {
  acquire: () => pool.connect(),
  transaction: (client, run) =>
    drizzle({ client, relations }).transaction(run, transactionOptions),
  release: (client, discard) => {
    if (discard) client.release(true);
    else client.release();
  },
};
```

Trecho candidato, não executado; pool/relations/opções são os snapshots já validados.
Construir Drizzle **dentro** da função transaction chamada pelo helper após acquire;
assim falha da factory pública e de BEGIN ficam dentro do lifecycle de lease.
O adapter usa somente APIs públicas RC; sem cache/logger/factory externa, campos
privados, `any`, assertion/cast ou monkey-patch. Preservar `TRelations` até o callback.

### Algoritmo obrigatório do helper

1. Aguardar acquire. Se rejeitar, propagar o motivo original e **zero release**;
   sem handle devolvido não se inventa client para cleanup.
2. Após obter client, envolver toda transaction em controle externo de cleanup.
   Callback passada ao control aguarda setup e, só então, work, uma vez e na ordem.
   Capturar motivo primário de setup/work dentro dessa callback e relançá-lo.
3. Capturar também eventual rejeição da transaction (construção/BEGIN/commit/
   rollback observável). Se control resolver apesar de a callback ter falhado,
   não converter em sucesso: preservar o primário e descartar o client.
4. Decidir discard pelo resultado da unidade **antes do release**. Unidade resolvida
   normalmente, sem primário, significa commit confirmado segundo o control:
   adapter chama `client.release()` uma vez. Qualquer falha anterior ao release
   chama `client.release(true)` uma vez, inclusive erro de aplicação.
5. Aguardar release mesmo quando sua assinatura concreta é void. Capturar throw/
   reject de cleanup. **Não tentar release novamente**, nem trocar para release(true)
   se o release normal lançou: preserva release-once e não é possível antecipar
   uma falha futura do próprio release. Commit confirmado + cleanup falho não é rollback.
6. Só devolver TResult depois do cleanup bem-sucedido. Com um motivo, relançar
   **o mesmo valor**; com dois ou mais motivos distintos observáveis, criar
   `AggregateError` próprio, mensagem constante, ordem primário → transação → cleanup.
   Não perder `throw undefined/null` ou outros valores não Error: usar estado
   discriminado/flag explícito, não `undefined` como sentinel de ausência de falha.
7. Distinguir motivos por identidade/valor (`Object.is`), evitando duplicar o mesmo
   erro primário relançado pela transação. Não achatar/mutar AggregateError externo:
   ele pode ser um motivo intacto. Não logar/serializar causas, SQL ou tokens.

Este algoritmo conserva **erros observáveis**. Não pode recuperar causas que a
implementação do control/ORM suprimiu; a limitação concreta RC está na seção5.
Perda de resposta de COMMIT deixa resultado indeterminado: falha/descarte, sem
retry ou afirmação de rollback. Helper não emite BEGIN/COMMIT/ROLLBACK por conta
própria nem faz saneamento/RESET do client.

## 4. Setup SQL de produção e separação dos testes

Usar `tx.execute` e `sql` públicos, valores parametrizados. No mesmo tx do work:

1. Ler `NULLIF(pg_catalog.current_setting(settingKey, true), '')`, com chave bind.
   Exigir exatamente uma linha e scalar string|null válido. Resultado desconhecido,
   cardinalidade errada ou shape inválido falha fechado. Qualquer string não vazia,
   inclusive igual ao tenant autorizado, recusa work; não RESET/sanear.
2. Aguardar `pg_catalog.set_config(settingKey, metadata.tenantId, true)` com ambos
   valores bind e LOCAL verdadeiro. Só após resolução executar work(tx, metadata).

O overload público RC `execute<TRow>(query, 'objects')` permite obter linhas tipadas
sem supor que o resultado raw genérico tenha sempre `.rows`; conferir shape real
mesmo assim. Não inserir colunas tenant automaticamente, duplicar query builders,
habilitar result cache/logger ou aceitar query pelo DB base como protegida.

**Autoria de faults:** importar `withTenantLease` e `LeaseControl` diretamente do
arquivo privado. Definir `TClient`/`TTx` como pequenos objetos/symbols sentinela
tipados **dos próprios testes**, nunca como NodePgTransaction falsificado. Control
simula início/commit/rollback e falhas de release por rejeições/contadores/barreiras;
setup e work recebem a mesma sentinela. Sem casts, interfaces ORM falsas, patch em
prototype/método pg/Drizzle ou acesso ao session interno.

Esses testes provam fluxo, agregação e cleanup do helper, **não SQL real, RLS,
semântica Drizzle ou suporte ao rollback-error nativo**. Testes black-box SQL podem
usar somente createTenantDatabase e fixtures owned, independentes de privates.

| Caso focado do helper | Resultado/oracle exigido |
| --- | --- |
| acquire rejeita | Mesmo motivo, zero transaction/setup/work/release. |
| transaction falha antes da callback: construção/BEGIN simulados | Setup/work zero; release(true) uma vez; motivo original. |
| Setup retido/falho | Work não inicia antes de resolução; se falhar, captura primário, transação falha e descarta. |
| Work resolve; commit simulado resolve | Mesmo TResult inferido; release normal uma vez, só depois do commit. |
| Work falha; transaction relança o mesmo motivo | Mesmo objeto/valor, sem AggregateError artificial de duplicação; release(true). |
| Work/setup falha e transaction rejeita motivo secundário distinto | AggregateError com ambos; não substituir primário pelo rollback simulado. |
| Work resolve; commit simulado rejeita | Falha original, descarte, sem retry ou promessa de rollback confirmado. |
| Cleanup falha com/sem primário | Mesmo erro isolado ou agregado ordenado; nunca segunda chamada release. |
| Motivos undefined/null/primitivos/AggregateError externos | Preservação sem sentinel ambígua/flattening/sucesso falso. |

Asserts de produção adicionais: autorização antes de acquire, negação/ID inválido
sem lease, A→B→A/max1 e concorrência/max2 com barreiras, PID/mesma tx, preflight
sujo/setter falho sem work, savepoints e limites de handles. Matriz G4 real/A-B-C,
TEXT/UUID, writes/raw/relações e oracle administrativo permanecem os AC da story.
Inferências/negativos009 devem ser repetidos contra a factory **real**, sem stub.

## 5. Limite concreto da superfície RC: rollback secundário não exposto

Inspeção nova necessária ao seam, **sem executar probe/DB**, no pacote instalado
`drizzle-orm@1.0.0-rc.5`:

- `node-postgres/driver.d.ts:11–16`: factory pública `drizzle({client,relations})`.
- `node-postgres/session.d.ts:28/32`: transactions públicas retornam `Promise<T>`;
  `@types/pg/index.d.ts:320–321`: PoolClient.release(Error|boolean) é público/void.
- **Fonte instalada `node-postgres/session.js:78–84`**:

  ```javascript
  } catch (error) {
    if (!connectionError) await tx.execute(sql`rollback`).catch((e) => {
      rollbackError = e;
    });
    throw error;
  } finally {
    release();
  }
  ```

O rollbackError é armazenado, não agregado/relançado ao caller. `release()` nas
linhas60–63 retorna sem efeito se não há poolClient adquirido pelo próprio adapter;
no caminho contratado, entregamos um PoolClient já emprestado. Capturar o primário
na callback não torna essa causa secundária disponível. No savepoint, linhas98–100,
há igualmente catch de rollback-to-savepoint sem exposição da causa.

**Consequência real para AC3:** o helper proposto consegue agregar um rollback-error
que o control exponha, mas o caminho nativo de alto nível inspecionado não garante
expor esse erro. Não aprovar AC3 completo/G4 ou escrever teste fake que finja
resolver o problema upstream. Isso não é atribuição de bug Prisma/0.45.4 à RC:
é evidência desta fonte RC, sem alegar reprodução runtime já feita.

Após QA-A, spike mínimo **novo e focado**, se necessário à decisão de implementação:
na fixture descartável owned, provocar work primário conhecido e perda controlada
da conexão na fronteira de rollback, com barreira/PID comprovado e observação
independente da falha. Usar controle do servidor/transport e eventos públicos do
Pool pertencente ao teste, não patch/driver hooks da API de produto. Comparar
motivos observáveis do caller ao cenário; preservar fonte/hash/logs/limites e
cleanup. Falha em tornar o cenário determinístico é resultado inconclusivo, não PASS.

Se o alto nível continuar ocultando a causa, **blocker técnico de AC3**: é preciso
demonstrar alternativa por APIs públicas/documentadas que mantenha tx nativo/tipos/
ownership, antes de anunciá-la. Não adotar construtores/session internos, proxy de
query, logger para interceptar falhas, rollback manual duplo ou casts para criar
um tx aparente. Nenhuma dessas alternativas está autorizada por este desenho.

Nome/assinatura/options/seam acima não precisam de nova autorização humana.
**Dispensar a obrigação de preservar o rollback-error oculto mudaria um invariante
real e exigiria decisão explícita**; não presumir tal aceite nem criar um gate
humano artificial para o restante do desenho. A pendência não impede autoria
especificada do helper, mas impede afirmar cumprimento integral do ramo nativo.

## 6. Proveniência e entrega

Criado somente este documento. Sem alteração de story/source/index/exports,
manifests/lock/config, scripts, evidências QA ou WIP009/010/013; sem instalação,
gates, DB, spawn ou recursos/TMP próprios. Cleanup de recursos criados: zero.
Memória Nortrez/rls-drizzle consultada brevemente para lease/fault/factory;
reaproveitado estado coordenador/QA-A, sem decisão adicional de seam ou autorização
nova. Handoffs ativos não consumidos. Autor não concede QA/Ready/Done/G4/G5.

SHA-256 conferidos dos inputs desta decisão:

| Input | SHA-256 |
| --- | --- |
| `src/drizzle/contracts.ts` | `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3` |
| `src/drizzle/index.ts` | `f43c46af3d1709a819ebad97852b94d9103f1c6126a5319e9d466a83b1bc71bc` |
| `src/context/tenant-scope.ts` | `645a653dddd0531b3babda394b4eeb6b01bc546778fa885e8d06d0ac8fa7e336` |
| `node_modules/drizzle-orm/node-postgres/session.js` | `79914360c2856772efefd30bfb6dc0d268ea798746ce3d1a40dacd11f02571c4` |

Último gate verde histórico já consultado: `008-gates.json`, SHA-256
`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`;
não se reutiliza como evidência da base atual, helper011 ou integração RC.
Validação desta entrega é exclusivamente estática/documental de links/fences/
whitespace/hashes, sem executar código de implementação ou testes.
