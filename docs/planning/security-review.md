# Revisão independente data/security — Etapa 2

Data: **04/11/2026**. Status: **revisão de proposta; decisões pendentes do @architect e do usuário; não é aprovação de QA ou de isolamento**.

## 1. Parecer e escopo

A direção **A — callback com `tx` Drizzle nativo** é plausível por APIs públicas e preferível à interceptação universal não demonstrada. A garantia precisa ser condicional: autorização externa correta, queries executadas pelo `tx` aberto pelo executor, identidade SQL LOCAL estabelecida antes delas, policies e privilégios reais adequados e uso disciplinado do lifetime. Não existe implementação local cuja segurança esta revisão possa aprovar.

Recomendo detalhar A com **`TenantDatabase<TSchema>.transaction(access, callback, options?)` e `TenantAuthorizer` async obrigatório**, aguardado antes da tx; ALS exclusivamente interno/read-only, sem `run` arbitrário/bypass público ou autorização ambiente implícita. Manter default `app.tenant_id`, configuração imutável compartilhada com DDL/diagnósticos, writes explícitos sem injeção, rejeição de reentrada e savepoints nativos apenas no mesmo tenant após validação; root/admin fora do caminho tenant-scoped. Não prometer revogação do objeto nativo nem resistência a SQL hostil capaz de alterar GUC.

Esta edição incorpora a direção adicional recebida do coordenador durante a revisão. Ela **substitui a sugestão preliminar de `TenantContext.run(identity, work)` público**, que permitia pular a fronteira explícita de autorização e ampliava a dependência do lifecycle Nest/ALS. É melhoria de contrato proposta, não decisão já incorporada em `docs/architecture.md`.

**Bloqueantes antes de alegar segurança:** vínculo identidade→tx, fronteira de confiança do SQL, contrato GUC/policies/writes, privilégios recuperáveis e execução real por superfície. **Bloqueantes condicionais:** honestidade de CLI se anunciada, lifetime/cancelamento se anunciados como garantidos e compatibilidade estrita antes de anunciar suporte.

Material local lido: `AGENTS.md`, `.aiox-core/constitution.md`, `docs/architecture.md` (rascunho com 147 linhas nesta leitura), `docs/research/04-security-and-gaps.md` integral e seções P1/P2/P3/P8 de `docs/research/05-recommended-improvements.md`. Não há `README.md` raiz. `git status --short` retornou exit 128, `not a git repository`; portanto não há diff Git integral disponível. Nenhum arquivo de segredo foi aberto. Consulta a memória do projeto e busca global específica não retornaram hits; não são evidência de inexistência de trabalho anterior.

## 2. Fontes e natureza da evidência

Todas as fontes oficiais abaixo foram **consultadas por HTTP via webfetch nesta revisão**, em 04/11/2026. Consulta documental não é execução da API, SQL, driver ou biblioteca. `/docs/current` PostgreSQL identificou **18.6 / major 18**, com banner separado de 19 RC1. Os links `/18/` abaixo fixam o major correspondente; não fixam o conteúdo futuro da página. Drizzle/Nest/pg são documentação viva. Nenhuma versão instalável ou faixa de suporte foi aprovada por esta revisão.

| ID | Fonte exata e seção consultada | O que sustenta, não o que prova em runtime |
| --- | --- | --- |
| F01 | [PostgreSQL Row Security Policies, §5.9](https://www.postgresql.org/docs/18/ddl-rowsecurity.html), consultado em `/docs/current/ddl-rowsecurity.html` | Default-deny, ownership/FORCE/BYPASSRLS, composição OR/AND, limites de TRUNCATE e integridade referencial. |
| F02 | [CREATE POLICY](https://www.postgresql.org/docs/18/sql-createpolicy.html), Description, Per-Command Policies e Application of Multiple Policies; consulta `/current/sql-createpolicy.html` | `USING`, `WITH CHECK`, triggers, RETURNING, ON CONFLICT e falha do statement inteiro. |
| F03 | [Configuration Settings Functions, §9.28.1](https://www.postgresql.org/docs/18/functions-admin.html#FUNCTIONS-ADMIN-SET); consulta `/current/functions-admin.html#FUNCTIONS-ADMIN-SET` | `current_setting(..., true)`, `set_config(..., true)` e NULL como reset ao default. |
| F04 | [SET, Description e LOCAL](https://www.postgresql.org/docs/18/sql-set.html); consulta `/current/sql-set.html` | Restauração da sessão após término da tx; rollback a savepoint anterior desfaz settings posteriores. |
| F05 | [SET ROLE, Description e Notes](https://www.postgresql.org/docs/18/sql-set-role.html); consulta `/current/sql-set-role.html` | `SET ROLE NONE`, session_user e capacidade de assumir outras roles. |
| F06 | [Role Membership, §21.3](https://www.postgresql.org/docs/18/role-membership.html); consulta `/current/role-membership.html` | Caminhos `INHERIT` e `SET`, que não são equivalentes. |
| F07 | [Customized Options, §19.16](https://www.postgresql.org/docs/18/runtime-config-custom.html); consulta `/current/runtime-config-custom.html` | Custom GUC de duas partes é placeholder, não identidade autenticada. Uma tentativa anterior em `/current/extend-custom-options.html` retornou 404 e não foi usada como fonte. |
| F08 | [Drizzle Transactions](https://orm.drizzle.team/docs/transactions), callback, savepoints, relational queries e config PostgreSQL | Possibilidade pública de usar tx/nesting; não prova compatibilidade do artefato estável escolhido. |
| F09 | [Drizzle SQL](https://orm.drizzle.team/docs/sql), sql template, sql<T> e sql.raw() | Bind parameters; `sql.raw()` não faz escaping e `sql<T>` não valida runtime. |
| F10 | [Drizzle RLS](https://orm.drizzle.team/docs/rls), Enable RLS, Policies e Migrations | DDL/schema são camada distinta do contexto runtime. A página exibe `withRLS` e exemplos vivos; não se adotou essa API como existente no estável alvo. |
| F11 | [node-postgres Transactions](https://node-postgres.com/features/transactions) | Todos os statements da tx precisam do mesmo client; `pool.query` não o garante. |
| F12 | [node-postgres Pool](https://node-postgres.com/apis/pool), pool.query e releasing clients | Conexão emprestada deve ser liberada; `release(true)` destrói o client adquirido. Não demonstra que Drizzle oferece controle dessa liberação em toda integração. |
| F13 | [Node AsyncLocalStorage](https://nodejs.org/api/async_context.html#asynclocalstoragerunstore-callback-args), página identificada v26.13.0; run/getStore/disable e async/await | Descendentes async herdam store; retorno de run não os revoga; disable afeta a instância, não uma request isolada. |
| F14 | [Nest request lifecycle, fonte oficial](https://raw.githubusercontent.com/nestjs/docs.nestjs.com/master/content/faq/request-lifecycle.md), Summary | Middleware precede guards; não serve como prova da configuração real do consumidor. |
| F15 | [CREATE VIEW, Notes](https://www.postgresql.org/docs/18/sql-createview.html); consulta `/current/sql-createview.html` | Policies/permissões de owner por padrão versus `security_invoker`; view não equivale a function SECURITY DEFINER. |
| F16 | [CREATE FUNCTION, SECURITY INVOKER/DEFINER e Writing SECURITY DEFINER Functions Safely](https://www.postgresql.org/docs/18/sql-createfunction.html#SQL-CREATEFUNCTION-SECURITY); consulta `/current/sql-createfunction.html` | Privilégios do owner, search_path e EXECUTE PUBLIC exigem análise própria. |

Referências locais rastreáveis:

- **L01:** [`docs/architecture.md`](../architecture.md), D02 e §§4–5: direção A, fronteiras e contratos ainda pendentes; linhas 97–108 já reconhecem lifetime e SQL confiável.
- **L02:** [`04-security-and-gaps.md`](../research/04-security-and-gaps.md), S01–S05/S12/S14, “Superfícies sem aceite empírico transferível para Drizzle”, P2-M1–M5 e §§494–544: riscos e resultados anteriores, não reexecutados aqui.
- **L03:** [`05-recommended-improvements.md`](../research/05-recommended-improvements.md), IDs P1-H1/H3/H4/H5/H7/H9/H10; P2-M1–M6; P3-M-P3-01–04/07–13; P8-R1–R8. Os IDs identificam seções exatas, não prioridades numéricas desta revisão.
- A referência histórica dessas notas é `@nestarc/tenancy@0.16.3`, SHA `81f97585b706289709ed51a68e242cc78e1c02fe`. Não foi feita nova auditoria comparativa de release/HEAD da referência, nem se afirma paridade atual. Os findings abaixo dizem respeito ao contrato proposto para o alvo, não a novos exploits da referência.

## 3. Contrato proposto de identidade e pequena API

### 3.1 Responsabilidade e autoridade — autorização obrigatória por chamada

Separar três objetos conceituais: **alegação extraída**, **principal autenticado** e **resolução de tenant autorizada**. Somente o último chega ao contexto protegido. Validar formato ou igualdade de header/JWT/path não valida membership. A aplicação autentica o principal, verifica assinatura/issuer/audience/tempo quando aplicáveis e fornece um `TenantAuthorizer` que verifica sua permissão de atuação no tenant. A lib torna a **invocação/await dessa decisão externa obrigatória em toda chamada** e valida seu retorno antes de abrir tx. Não incorpora IdP, membership store ou mecanismo administrativo.

API ilustrativa de contrato, não código implementado nem assinatura final compilada. `NativeTransaction<TSchema>` e `TenantTransactionOptions` são notações a resolver com os tipos públicos da integração concreta, não exports existentes. O segundo parâmetro read-only do callback é **correção sugerida** para disponibilizar o tenant canônico sem getter ALS público nem reutilização do candidato:

```ts
interface TenantAccess {
  readonly tenant: unknown;    // candidato não autorizado
  readonly principal: unknown; // identidade fornecida pela integração consumidora
}

interface TenantAuthorizer {
  authorize(access: Readonly<TenantAccess>): Promise<{ tenantId: string } | null>;
}

interface TenantDatabase<TSchema> {
  transaction<R>(
    access: TenantAccess,
    callback: (
      tx: NativeTransaction<TSchema>,
      tenant: Readonly<{ tenantId: string }>,
    ) => Promise<R>,
    options?: TenantTransactionOptions,
  ): Promise<R>;
}

// Controller/service invocado depois do AuthGuard do consumidor.
// authorizer foi fornecido obrigatoriamente no registro do TenantDatabase.
return tenantDatabase.transaction(
  { tenant: tenantClaim, principal: request.user },
  async (tx, tenant) =>
    await repository.create(tx, { ...allowedData, tenantId: tenant.tenantId }),
);
```

`allowedData` é DTO allowlisted **sem** `tenantId`; a aplicação não toma tenant persistido do input bruto. RLS ainda precisa recusar mismatch, sem contar com ordem de spread como barreira. Se não houver metadata no callback, é preciso outra forma explícita de obter o resultado canônico; não usar `access.tenant` após a autorização para os writes.

`TenantAuthorizer` é configuração confiável do consumidor, não callback selecionável pelo usuário/request. Deve retornar tenant canônico autorizado ou `null` para negação; throw/rejected Promise também impedem tx/callback, distinguindo falha operacional de negação sem fallback. Ausência do provider falha na configuração; não existe allow-all default. Retorno malformado, vazio, tipo incompatível ou inválido é erro da resolução, não permissão de continuar com o candidato. Nunca consumir um thenable sem await.

Um `principal: unknown`, objeto com `authenticated: true`, `Object.freeze` ou brand TS não prova autenticação. Authorizer valida a proveniência/contrato do principal e membership; isso continua responsabilidade externa, agora com ponto de decisão obrigatório e testável. O consumidor escolhe sua política para principal de usuário/serviço e não recebe confiança só porque o AuthGuard existiu. O core não precisa reter principal/token em ALS: basta copiar/canonicalizar o tenant retornado e congelar metadata própria, sem congelar objeto do consumidor. Não reconsultar `access` mutável para decidir a identidade SQL depois do await; entrada/retorno não devem ser compartilhados mutavelmente pelo authorizer.

`NativeTransaction<TSchema>` representa o tipo **nativo exato** do callback da integração Drizzle/driver escolhida, preservando schema e inferências. Não é interface genérica que duplica o ORM, nem `any`. Uma integração concreta validada deve preceder universalização de drivers. DI expõe executor e eventual observação read-only estritamente definida, nunca `.base`, `.pool` ou `.admin` como acessos tenant-scoped. `options` não altera authorizer, principal, tenant, chave GUC ou modo bypass; limita-se às opções transacionais públicas aprovadas/testadas. Não aceitar flags de cancelamento fingindo suporte.

### 3.2 Crítica da direção recebida e correções propostas

**Benefício:** o controller/service chama explicitamente a API depois do AuthGuard; não há middleware core autorizando antes do guard nem store ambiente tomado como permissão. A Promise autorizadora pendente não abre transação nem prende conexão da unidade protegida. Isso não impede que o próprio authorizer consulte um diretório externo; essa consulta e seus privilégios são do consumidor, não da tx tenant-aware.

**Cuidados necessários:**

1. Reentrância precisa ser guardada desde **authorizing**, não somente dentro do callback; authorizer que chama a mesma API recursivamente deve falhar, não causar recursão/dupla aquisição. Não consultar membership chamando circularmente a própria transação que depende dela. A coordenação de instâncias/DI deve definir um boundary lógico único para detectar chamadas por outro provider da mesma integração, sem um singleton global que misture aplicações Nest independentes.
2. Canonicalização é parte da decisão autorizadora: o callback e o GUC usam somente seu retorno validado/copied, nunca o candidato original. Para UUID, a lib valida representação canônica e compara IDs semanticamente; não interpreta normalização como autorização. Para TEXT, nenhuma transformação silenciosa.
3. Authorizer precisa receber input explícito em vez de ler request global/ALS implicitamente. Se for request-scoped, DI e lifecycle concretos precisam ser testados; não presumir scope Nest correto por tipagem. O core não deve depender de middleware/RxJS para conservar autorização.
4. Negação/falha/retorno inválido não executam callback nem **abrem a tx protegida**. Teste deve contar aquisições de conexão do executor, separadamente de eventual I/O do authorizer. Logs não recebem `access`, principal ou erro bruto com tokens.
5. Há janela entre autorização e aquisição/commit: revogação de membership durante fila de pool ou tx não é automaticamente observada. Não adicionar cache de decisão nem retry silencioso; política de validade/revalidação/cancelamento pertence ao consumidor. Se necessária garantia mais forte, ela requer contrato adicional, não “ALS read-only”.

Essas correções refinam a direção, não adicionam auth framework ou comprovação empírica inexistente. [L03 P1-H1/H3/H10, P2-M2; F13/F14]

### 3.3 Escopo temporal proposto

- Toda chamada exige `access` explícito. A API cria frame privado por invocação, inicialmente `authorizing`; após authorize válido, captura uma única identidade antes de adquirir tx. ALS registra só identidade canônica e lifecycle interno, não é autorização ambiente para outra chamada.
- Nenhum `run` público, store mutável, `setTenant`, `withoutTenant`, `sharedModels` ou fallback root integra esta superfície mínima. Rotas públicas e operações globais não ganham acesso tenant-scoped por ausência de identidade.
- Reentrada de `transaction` em scope ativo, A→A ou A→B, é rejeitada antes de chamar authorizer novamente/adquirir outra tx. **Não** reutilizar tx implicitamente nem abrir segunda conexão silenciosa. Repositories internos recebem o `tx` já existente.
- Frame interno passa por autorização/aquisição/setup/callback/finalização/fechamento; é encerrado em todos os caminhos. Guard pode rejeitar uso sob frame fechado herdado, com erro de lifecycle distinto, sem considerar a identidade antiga uma permissão. Invocações independentes em novos ingressos recebem access novo e authorizer novo. Não usar `AsyncLocalStorage.disable()` por request, nem alegar que fechar frame revoga descendentes, tx ou builders nativos.
- Jobs têm nova fronteira de autenticação/autorização e chamam `transaction(access, callback)` explicitamente; não reutilizam closure/tx da request. Trabalho detached não é suportado como continuação da unidade protegida. A proposta não oferece revogação instantânea de transação em andamento.

Fontes: L01 §§4–5; L03 P1-H1/H3/H4/H7/H10, P8-R5; F08/F11/F13/F14.

## 4. Contrato SQL/GUC e execução A

### 4.1 Chave e coerência

**Recomendação:** default `app.tenant_id`, alinhado ao modelo local; não copiar implicitamente `app.current_tenant`. Permitir, se aprovado, **um override de instalação** `settingKey`, imutável por executor, nunca por request/tenant. A configuração declara também `tenantIdType: 'text' | 'uuid'`. Não inventar aliases nem gravar simultaneamente em ambas as chaves.

Runtime, exemplos, policies/defaults, inventário e diagnósticos consomem o mesmo contrato declarativo. DDL já aplicado não muda ao trocar configuração: exige migration revisada pelo consumidor e detecção explícita de drift. A proposta não significa que carregar um arquivo atualize o banco automaticamente.

Aceitar somente subconjunto conservador de chave custom de duas partes lowercase, por exemplo `app.tenant_id`, com validação de configuração e namespace reservado ao consumidor; não aceitar nomes de settings built-in ou de extensões em uso. Nome e valor são argumentos TEXT de `pg_catalog.set_config`, portanto podem e devem ser parametrizados, não interpolados como SQL. DDL usa identificadores corretamente quoted e literal de chave escapado pelo mecanismo do gerador, nunca `sql.raw` de input não confiável. Custom GUC não é segredo ou capability. [F03/F07/F09; L03 P8-R3, P3-M-P3-03]

### 4.2 Sequência exigida

1. Validar estrutura do access/opções e ausência de scope de execução ativo ou fechado herdado; criar frame interno e **aguardar TenantAuthorizer obrigatório**, recusar negação/falha/retorno inválido. Capturar tenant canônico/configuração, sem fallback para candidato/ALS.
2. Só então chamar `db.transaction` público da integração selecionada. Não receber tx externo não inicializado como se já fosse protegido.
3. **Na própria tx e antes de qualquer query de dados**, verificar `NULLIF(current_setting(settingKey, true), '')`: valor preexistente não vazio indica configuração/pool incompatível e deve impedir callback. Esta é proposta de detecção conservadora, com round-trip adicional a medir, não limpeza de sessão nem prova de origem do valor.
4. Aguardar `tx.execute(sql\`select pg_catalog.set_config(${settingKey}, ${tenantId}, true)\`)` (representação ilustrativa do template Drizzle). O SQL equivalente é `select pg_catalog.set_config($1, $2, true)`. Erro aqui aborta antes do callback, sem fallback.
5. Invocar e aguardar `callback(tx, tenantMetadata)`; somente queries construídas/executadas pelo tx permanecem no caminho. Sucesso ao caller somente após a Promise pública da transação concluir o commit; erro propaga após rollback/cleanup tentado.
6. Fechar frame de execução em todos os desfechos; não aplicar `set_config(..., NULL, false)` ou `RESET` na saída como suposta garantia universal.

O preflight não é autenticação e não bloqueia alteração de GUC pelo callback. Configurar LOCAL protege o caminho correto mesmo sob um valor de sessão anterior, mas ao terminar a tx o anterior pode reaparecer; por isso se propõe **recusar** esse estado, não anunciá-lo saneado. Ausência pode aparecer como NULL ou string vazia conforme histórico; ambas são ausência para o contrato. `NULL` em `set_config` restaura default, não cria valor SQL NULL. [F03/F04/F11; L02 S03; L03 P2-M2/P8-R7]

### 4.3 Raw SQL e root escapes

`tx.execute(sql\`...\`)` com estrutura SQL revisada, valores parametrizados e acesso a tabelas efetivamente cobertas por RLS é candidato ao mesmo isolamento de DML que builders; depende de teste real. Parametrização impede que um valor vire estrutura SQL, mas **não autoriza** a estrutura escolhida pelo programador.

Raw confiável inclui risco de `set_config`, `SET ROLE`, controle manual de transação, DDL, chamada SECURITY DEFINER e acesso a objetos não protegidos. Não permitir esses usos pelo contrato do callback; com tx nativo a biblioteca **não consegue policiá-los universalmente**. O modelo não suporta usuário enviando SQL arbitrário, mesmo usando app role. Um probe A→B via GUC deve documentar o limite esperado, não fingir que uma regex/brand impediu o PostgreSQL.

Cliente root, `pool.query`, driver diretamente, builder/prepared criado pelo root e qualquer referência externa **não são redirecionados pelo ALS**. Root com role/policies corretas e sessão limpa tende a negar linhas sem GUC; root numa sessão contaminada pode observar outra identidade. Nenhum desses acessos adquire garantia do executor porque foi chamado lexicalmente dentro de seu callback. Segregação DI reduz erro; não revoga referências mantidas pelo consumidor. [F01/F03/F09/F11/F15/F16; L03 P1-H3, P2-M1/M2/M5, P8-R4/R5]

## 5. Policies e contrato de escrita

### 5.1 Dois templates de comparação, sem função autenticadora

DDL **ilustrativo para revisão/migrations do consumidor, não executado nesta tarefa**. Assume tabela física regular `app.items`, coluna `tenant_id NOT NULL`, role `app_runtime` já provisionada e grants DML mínimos. Não cria role, senha, schema, tabela ou grants administrativos.

```sql
-- Exemplo para tenant_id TEXT: comparação na semântica da coluna.
ALTER TABLE app.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.items FORCE ROW LEVEL SECURITY;
CREATE POLICY items_tenant ON app.items
  FOR ALL TO app_runtime
  USING (tenant_id = NULLIF(pg_catalog.current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(pg_catalog.current_setting('app.tenant_id', true), ''));
```

Para **UUID**, usar em ambos os predicados:

```sql
tenant_id = NULLIF(pg_catalog.current_setting('app.tenant_id', true), '')::uuid
```

TEXT preserva identidade: não aplicar lowercase/trim silencioso. Propor rejeitar ID autorizado vazio, whitespace-only e NUL antes da tx; limites de tamanho/encoding devem ser documentados e aprovados, sem inventar aqui um número de produto. O schema precisa usar igualdade/collation compatível com a identidade: `citext`, domains e collations não determinísticas não são TEXT exato automaticamente e ficam fora do template inicial. Authorizer resolve UUID canônico; a lib valida seu retorno antes da tx. Uppercase/lowercase do mesmo UUID não são tenants A/B diferentes. Não converter TEXT arbitrariamente como se UUID fosse.

Ausência/empty → NULL no predicado → nenhuma linha autorizada; UUID inválido não vazio pode gerar erro de cast, nunca acesso sem filtro. A lib deve rejeitar antes da tx. **Distinção essencial:** o executor lança erro por access ausente/negado/resolução inválida, sem autorização ambiente; uma query SQL direta com esse template pode retornar zero linhas, não necessariamente lançar. Não prometer que qualquer SQL sem contexto sempre gera exceção.

O template assume conjunto aplicável de policies revisado: permissive adicional pode ampliar via OR. Restrictive só restringe com permissive aplicável; não basta verificar presença/nome da policy. FORCE foi incluído como defesa em profundidade, **não** como permissão para runtime ser owner. [F01/F02; L03 P2-M3/M5, P3-M-P3-07/09/10]

### 5.2 Writes explícitos como baseline; default SQL é alternativa opt-in do schema

**Escolha recomendada para o núcleo:** nenhum preenchimento ou sobrescrita de `tenant_id` pelo executor. Na criação, consumidor fornece tenant da identidade autorizada; tipagem Drizzle segue o schema real. Rejeição de valor divergente é feita pelo `WITH CHECK`, inclusive em raw. A API não altera tipos para aparentar que coluna obrigatória é opcional.

Alternativa legítima, não default obrigatório: consumidor define `DEFAULT NULLIF(current_setting('app.tenant_id', true), '')` para TEXT ou cast `::uuid` para UUID, mantém NOT NULL e policies equivalentes. Default só cobre coluna omitida/`DEFAULT`; **não** cobre NULL explícito nem corrige valor B informado em A, e não substitui WITH CHECK. Default torna omissão opcional apenas se schema/tipos Drizzle também o declararem. Não adotar `$defaultFn` baseado em ALS como equivalente ao default PostgreSQL para raw SQL. [F02/F03/F09; L03 P2-M3]

| Operação em tx A | Comportamento proposto/esperado do contrato a testar |
| --- | --- |
| SELECT/UPDATE/DELETE de linhas B | USING não as disponibiliza; UPDATE/DELETE podem afetar zero, não necessariamente erro. Testar contagem e estado final. |
| INSERT A / INSERT B / NULL | A permitido se demais regras atendidas; B recusado por WITH CHECK; NULL recusado sem proteção relaxada (policy/constraint). Não normalizar B para A silenciosamente. |
| INSERT sem tenant | Baseline sem default: recusa por schema/DB. Perfil com default opt-in: insere A; sem setting não vira escrita global. |
| UPDATE de linha A mudando tenant para B | WITH CHECK recusa nova linha; UPDATE sem alterar tenant permanece A. Inclui expressões/raw e BEFORE triggers. |
| UPSERT / ON CONFLICT DO UPDATE | Verificar INSERT proposto, USING da linha existente e WITH CHECK do novo valor; SELECT pode ser exigida, inclusive com RETURNING. Conflito com B não deve produzir update cruzado. Não prometer ausência de erro/side-channel por UNIQUE global. |
| ON CONFLICT DO NOTHING | Testar com/sem arbiter; não chamar no-op “autorização bem-sucedida” nem assumir que evita toda verificação de policy. |
| Bulk único com A+B | Uma linha que falha WITH CHECK aborta o statement inteiro; conferir estado após rollback. |
| Múltiplos statements / savepoint capturado | Erro não capturado aborta a unidade transacional; erro recuperado por savepoint pode permitir commit dos outros statements. Não prometer atomicidade de negócio além desse contrato. |

FK/UNIQUE/PK continuam com verificações fora da filtragem RLS. Quando a relação de negócio exige mesma tenancy, consumidor modela chave/referência composta `(tenant_id, id)` e decide escopo de unicidade; lib não infere isso por schema. Triggers, cascades e funções exigem revisão específica. Erros SQL podem revelar existência/valores: consumidor decide tradução/minimização sem transformar erro em sucesso. [F01/F02/F16; L03 P2-M3/M5]

## 6. Savepoints, lifetime, falhas e pool

| Situação | Contrato proposto e limite verificável |
| --- | --- |
| `tx.transaction(async tx2 => ...)` nativo | Candidato a savepoint do mesmo tenant. GUC é estabelecido na outer tx **antes** de todo savepoint do callback. Rollback do inner não deve apagar o setup anterior. Não reconfigurar tenant no inner. Só anunciar suporte depois de execução concreta. [F04/F08] |
| Executor A→A ou A→B dentro da tx | Rejeitar reentrada da própria API; não abrir segunda conexão, nem fazer join/savepoint implícito. Context switch pela própria API também é recusado. Não equivale a impedir raw SET/GUC. [L03 P1-H3, P2-M4] |
| Savepoint anterior ao setup | Não aceitar tx externa pré-aberta. Não há garantia se o consumidor cria/gerencia transação ou savepoint manualmente e faz rollback que remove o setup. A superfície nativa não pode ser descrita como revogada pela lib. [F04] |
| Late-await | Builder pertence ao executor/tx no qual foi criado, não ao tenant ambiente no momento do await. Root criado em A e awaited em B continua root; tx A retido e awaited em B não vira tx B. Retorno de tx/builder/prepared/cursor/stream ou closure que os captura é uso fora do contrato. [F08/F11; L03 P8-R5] |
| Operações pendentes no retorno | Exigir await de todo trabalho de banco dentro do callback. Assimilação de um thenable retornado diretamente pode aguardar esse thenable, mas não objetos aninhados, timers, arrays de builders ou Promises destacadas. Não há detector universal de referências escapadas. |
| tx/builder retido após commit/rollback | Pode falhar no driver, ou ter comportamento perigoso específico da integração. **Não presumir falha segura.** Characterization tests devem registrar o resultado e bloquear a lane se contrariar garantias anunciadas; a API A não oferece revogação universal. [L01 linhas 101–108; L03 P2-M4] |
| Throw/reject/setup SQL falha | Callback nunca roda se setup falha; erro em callback propaga por tx pública com rollback. Tratar erro de rollback/cleanup sem ocultar o original; não responder sucesso nem fazer fallback root. [F08/F11] |
| Conexão perdida/commit com resposta perdida | Resultado pode ser indeterminado; não traduzir todo erro em “nenhuma escrita ocorreu”. Sem retry automático, especialmente com efeitos externos ou commit desconhecido. Nova tentativa exige nova autorização/contexto/tx conforme política consumidora. |
| Cancelamento de HTTP/job | Desconexão/unsubscribe não cancela SQL automaticamente. Baseline mínimo não oferece AbortSignal/hard cancellation; request abortada pode ainda concluir/commitar se callback continuar. Isso deve ser explícito; não anunciar “cancel-safe” ou rollback automático por request. |
| Futuro cancel/timeout | Só incluir após driver público + teste de cancelamento/rollback/liberação; distinguir aquisição, statement e total com cleanup. Nunca `Promise.race` abandonando trabalho e liberando client ainda em uso. Timeout de statement não é revogação de tx/builder. [F12; L03 P2-M4/P3-M-P3-12] |
| Pool reuse | Sempre nova tx e setup aguardado por entrada; medir GUC/role/PID reais em pool 1 e maior, com A/B concorrentes, sucesso e erro. Testar ausência após término em conexões limpas; não exigir identidade de PID entre transações diferentes/pooler. [F04/F11] |
| Sessão previamente contaminada | Preflight recusa valor não vazio, inclusive defaults de role/database/conexão. Não prometer remoção do valor anterior ao encerrar tx. Pool novo, credenciais/configuração limpas e retirada de conexão suspeita são operação do consumidor/adapter. [F03/F04] |
| Rollback falha/client suspeito | Não devolver ao pool como se saudável. Exigir evidência de comportamento do driver/Drizzle; se preciso adquirir client via API pública e destruir por `release(true)`, esse lifecycle precisa de desenho/teste próprio, sem acessar internals. Se lane não consegue garantir cleanup adequado por APIs públicas, bloquear o suporte correspondente. [F12] |

**Não resolver o último caso com promessa documental:** a futura integração precisa demonstrar o que seu driver faz em rollback/commit falhos. Suporte a PgBouncer, prepared/reconnect/eviction, relações, batches e streaming exige lanes próprias; o fato de Drizzle documentar a API não transfere as execuções Prisma de L02.

## 7. Privilégios reais, membership recuperável e administração

Perfil de implantação recomendado: login runtime dedicado, `current_user = session_user = runtimeRole` esperado, sem superuser, BYPASSRLS, ownership de tabelas/schemas protegidos ou caminhos que permitam recuperar esses poderes. A igualdade é um **perfil inicial conservador**, não prova suficiente: runtime pode ter memberships perigosas mesmo com ambos iguais.

Auditar role atual **e** principal de sessão e caminhos transitivos pertinentes: privilégios herdados, roles assumíveis via `SET`, ownership recuperável, ADMIN/CREATEROLE e outros poderes administrativos, grants de DML/TRUNCATE/REFERENCES, schemas graváveis e funções privilegiadas executáveis. Não tratar NOINHERIT como proibição de SET ROLE. `SET ROLE NONE` pode recuperar session_user; app “rebaixada” de login owner não fica segura por observar apenas current_user. Se deployments com roles assumidas forem futuramente necessários, exigem perfil versionado e análise adicional; não dar healthy automático. [F05/F06; L03 P3-M-P3-08]

`FORCE ROW LEVEL SECURITY` submete owner cooperativo ao DML normal; owner ainda pode alterar/desabilitar RLS/policies. Superuser/BYPASSRLS continuam fora. Runtime não deve ser owner mesmo com FORCE, nem membro recuperável de owner. Não usar `row_security=off` como bypass administrativo: pode lançar erro em vez de liberar linhas. [F01]

Migrations e provisioning de roles/grants/ownership são do consumidor, com conexão administrativa segregada e revisão humana. Lib não guarda credencial admin, não aplica auto-revoke, não muda roles em runtime e não exporta `withoutTenant` como caminho cross-tenant. Quando administração for necessária, consumidor define autorização/capability/auditoria e cliente separado; não é mecanismo de isolamento fornecido por A.

Views precisam de revisão de owner, `security_invoker`, grants e tabelas base; funções SECURITY DEFINER exigem revisão de owner, EXECUTE, corpo e search_path. Não classificar toda view/function como protegida porque a tabela base tem policy; tampouco chamar toda função privilegiada automaticamente de exploit. Metadados incompletos → limite/inconclusivo, não ausência de risco. [F15/F16; L03 P2-M5/P8-R6]

## 8. CLI: inventário independente e diagnóstico honesto

CLI é proposta de contrato, **não requisito para implementar agora**. Núcleo A pode ser validado sem um parser universal de Drizzle/TypeScript ou SQL.

### 8.1 Inventário explícito

Propor manifesto declarativo versionado, sem execução automática de TS, com: chave GUC e tipo de identidade; role runtime esperada; conjunto de schemas no universo auditado; entradas por tuple física `(schema, table)`; classificação `tenant-scoped`/`shared` com justificativa; coluna/tipo/nullability/default esperados; contrato de policy e FORCE esperado. Identificadores são campos separados, não string separada por ponto ou substring regex.

Rejeitar duplicatas/contradições, tipo desconhecido e input inválido. Inventário vazio é `empty-intent` explicitamente declarado, não descoberta bem-sucedida de cobertura zero. Não inferir shared do SQL que está sendo validado. Introspecção compara catálogo contra esse universo e aponta tabelas não classificadas; fora dos schemas declarados é **fora de escopo**, nunca presumido seguro. Manifesto não prova por si que o usuário declarou todos os schemas/tabelas importantes.

Schema TS carregado por tooling é código do consumidor: só executar por comando explicitamente solicitado, com trust boundary documentada. O `check` proposto não precisa importar TS nem carregar `drizzle.config.ts` silenciosamente. [L03 P3-M-P3-01/04; F10]

### 8.2 Geração, check e doctor separados

| Comando/modo proposto | Alcance e saída que não induzem aprovação falsa |
| --- | --- |
| `init`/geração | Produz plano/artefatos revisáveis, sem DSN ou conexão, migrate/push/apply/DDL remoto. Mesma chave/tipo em todos os outputs; recusa/parcial/falha de escrita não viram completed coerente. Dry-run não grava. Não há auto-fix de produção. |
| `check` offline | Valida inventário e conformidade de artefatos **na gramática/trechos suportados**. SQL arbitrário/comandos fora do escopo produzem `unsupported` ou seção não analisada explícita, não “safe to execute”. Pode ser reduzido a validação de manifesto/artefato; não é o `drizzle-kit check` nem prova do estado DB. |
| `doctor` catálogo, opt-in de conexão | Usa login real runtime, sem admin nem SET ROLE automático; consulta catálogo/permissões, chave/tipos/policies/ownership/FORCE/memberships no escopo. Sessão dedicada, limites operacionais e consistência de leitura definidos; não pede pg_authid/senhas. Reporta conformidade observada, não certificação. |
| `doctor` probes de leitura, opt-in separado | SELECT limitado em tx READ ONLY dedicada, identidade LOCAL, rollback/close aguardados; fixtures existentes A/B distintas por igualdade tipada e no-context. Não cria seed, não faz writes ou chama funções custom arbitrárias. Sem dados oráculo suficientes: `inconclusive`, não “isolamento comprovado”. |

Distinguir achado `unsafe`, `drift`, `unsupported`, `inconclusive`, `cancelled` e sucesso **limitado ao escopo observado**. Índice ausente é finding de estrutura/desempenho, não vazamento RLS por si. Policy custom diferente do template é drift/unsupported até análise adequada; restrictive que nega tudo não comprova disponibilidade. Não prometer equivalência semântica universal de SQL ou ausência de drift após o snapshot.

Doctor read-only não prova INSERT/UPDATE/upsert/WITH CHECK, autenticação, lifetime, pool reuse ou artefato consumidor. Essas provas ficam em suíte separada PostgreSQL descartável autorizada. SELECT de uma função pode ter efeitos; por isso limitar probes à estrutura revisada e registrar limites para funções/policies custom, mesmo em READ ONLY.

Parsing de flags desconhecidas/duplicadas deve falhar antes de qualquer efeito; definir códigos não zero para resultado incompleto/erro de uso, sem inventar números neste parecer. JSON/text/stderr passam por mesma minimização e sanitização; não imprimir DSN, senha, tenant/principal IDs ou expressões SQL brutas por padrão. Falta de privilégio de catálogo é inconclusiva, não motivo para solicitar admin. [L03 P3-M-P3-02/03/07/08/09/11/12/13]

## 9. Registro priorizado de findings e critérios de aceite

Severidade refere-se à **lacuna de contrato ou evidência**, não a vulnerabilidade explorada de uma biblioteca inexistente. **Bloqueante:** impede a alegação correspondente de isolamento/suporte. **Alta:** risco material sob pré-condição identificada ou uso comum fora da promessa. **Média:** precisão/operabilidade, sem escape demonstrado por si. Todos estão abertos nesta revisão; os aceites abaixo são futuros e não executados.

| ID / severidade | Achado, condição e recomendação | Critério de aceite e fonte exata |
| --- | --- | --- |
| SEC-01 **Bloqueante** | L01 deixa ligação auth→identidade ainda pendente. A direção recebida de `TenantAuthorizer` obrigatório elimina `run` público/ambient access, mas precisa de contrato/aceite; formato não autentica. | Provider ausente impede configuração; Promise pendente, null/throw/reject e retorno inválido não abrem tx protegida/chamam callback. Toda chamada independente reautoriza; retorno canônico diferente do candidato é a única identidade usada, sem reread de input mutado. Integração real recusa JWT forjado/expirado quando aplicável, header/Host/path ambíguos e principal sem membership; chamada depois de AuthGuard comprovada. L03 **P1-H1/H3/H5/H10**; F14 Summary; §§3–4. |
| SEC-02 **Bloqueante** | ALS não vincula conexão; root/raw/prepared externo podem escapar. Preservar callback nativo, declarar SQL confiável e matriz de superfícies. | GUC/role/PID observados via tx em CRUD/raw/relações/prepared anunciados; setup falho não chama callback. Root/prepared root/driver exercitados como controles negativos, sem reclassificação por ALS. Probe GUC A→B registra limite de SQL hostil, não promessa de bloqueio. L03 **P2-M1/M2, P8-R4/R5**; F03/F09/F11; §4. |
| SEC-03 **Bloqueante** | Default/chave configurável incoerentes e schema TEXT/UUID não definidos podem negar serviço ou consumir identidade errada. | Default e override em runtime/DDL/manifesto/doctor concordam; chave divergente gera finding; NULL/empty/UUID inválido, commit e rollback exercitados. UUID A/B canonicamente iguais recusados; TEXT preservado. L03 **P8-R3, P3-M-P3-03/10**; F02/F03/F07; §§4–5. |
| SEC-04 **Bloqueante** | Sem WITH CHECK e sem contrato de writes, update/upsert/bulk podem contrariar a promessa. Não injetar/sobrescrever tenant silenciosamente. | Matriz §5 executada nas duas tipagens/perfis anunciados, incluindo INSERT omitido/próprio/cruzado/NULL, update A→B, upsert nas duas branches, RETURNING, lote misto e estados pós-erro; mais permissive ampla deve ser detectada/reprovada. L03 **P2-M3/M5, P3-M-P3-09/13**; F01/F02. |
| SEC-05 **Bloqueante** | Runtime owner/BYPASSRLS ou session_user/membership recuperável invalidam a barreira. FORCE não revoga DDL. | PostgreSQL real com runtime não privilegiado; fixtures de super/bypass/owner com FORCE e login owner rebaixado produzem findings antes de healthy. Paths INHERIT/SET versionados e grants perigosos revisados, sem admin solicitado pelo doctor. L03 **P2-M2/M5, P3-M-P3-07/08, P8-R6**; F01/F05/F06/F15/F16. |
| SEC-06 **Alta**; bloqueante de claim de imutabilidade | Reentrada A→B, savepoint anterior ao setup e mudança de contexto não têm contrato comprovado. | Guard rejeita reentrada A→A/A→B, inclusive durante authorize e via providers do mesmo boundary lógico, antes de nova autorização/aquisição; invocações paralelas independentes não se bloqueiam por estado global. Native nested commit/rollback conserva A na outer; rollback de inner não apaga setup anterior; raw SET permanece limite explícito. L03 **P1-H3/H10, P2-M4, P8-R7**; F04/F08; §§3.2/6. |
| SEC-07 **Alta**; bloqueante de claim de revogação | Late-await, descendentes e tx/builder retido não são revogados pelo ALS/finally. | Testes de caracterização antes/depois de fechamento, await de A em B, root dentro do callback, closure/timer tardio e request paralela; guards próprios rejeitam frame fechado, sem alegar que revogam nativo. Retenção/execução externa documentada como não suportada. L03 **P1-H4, P2-M4, P8-R5**; F11/F13; §§3.3/6. |
| SEC-08 **Bloqueante para pool/error guarantees** | LOCAL não remove session pollution anterior; rollback/cancel/commit desconhecido precisam de comportamento da lane, não suposição. | Pool 1 e maior A/B concorrentes com throw/reject/setup fail/statement timeout/conexão perdida/rollback falho; nenhum sucesso falso ou client suspeito reusado como saudável. Sessão contaminada recusa callback e não é anunciada limpa. Cancel HTTP sem integração não é descrito como rollback garantido; suporte de cancel só após lane específica. L03 **P2-M2/M4, P8-R7**; F03/F04/F12; §6. |
| SEC-09 **Bloqueante se CLI anunciada como gate de segurança** | Inventário pode omitir scoped e check textual pode dar aprovação falsa; doctor não demonstra writes. | Casos vazio intencional/erro de leitura/duplicado/multischema/shared adulterado/tabela omitida/DDL fora do trecho distinguíveis; relatório contém universo, checks executados e limites. Nenhum green textual/catalog-only é promovido a QA/isolamento completo. L03 **P3-M-P3-01/04/09/13**; F01/F02; §8. |
| SEC-10 **Alta** | Diagnóstico pode divulgar segredos/IDs; comando mal interpretado pode causar efeitos fora do pedido. | Flags inválidas não abrem client/gravam; sentinelas sintéticas DSN/password quoted/nested error/SQL privado ausentes de todos outputs; geração sem DB, doctor sem DDL/DML/admin e cancel/partial não viram sucesso. L03 **P3-M-P3-02/03/11/12**; §8. |
| SEC-11 **Bloqueante de compatibilidade, não exploit** | APIs de docs vivas/RC e falhas strict consumer anteriores não aprovam o tx tipado no stack alvo. | Artefato instalado no consumidor, `strict` e `skipLibCheck:false`, inferência de tx/schema e erros de tipo esperados preservados; execução em Node **26.13.0**, Nest/Drizzle **estáveis atuais reconferidos**, driver/PG concretos registrados; sem downgrade/RC/skipLibCheck como contorno não autorizado. L01 §3; L03 **P8-R1/R2/R8**; F08/F10. |
| SEC-12 **Média**, elevada se requisito de integridade exigir | FK/UNIQUE/views/functions/índices e limites de ID não podem receber garantia genérica do ORM. | Documentar e exercer FK cruzada/unicidade deliberada em schema de teste; objetos custom fora da matriz → unsupported; índices como performance, não prova RLS. Limites de ID e igualdade/collation definidos sem normalização silenciosa. L03 **P2-M5, P3-M-P3-05/10/14**; F01/F02/F15/F16; §§5/7–8. |

## 10. Próximas decisões para coordenação, sem autorização de execução

1. Validar `transaction(access, callback, options?)`, provider autorizador obrigatório, tenant canônico disponível ao callback e ALS privado, sem `run`/bypass/ambient access. Aprovar os cuidados de §3.2 e a não revogabilidade do tx nativo.
2. Aprovar default `app.tenant_id`, eventual override de instalação, tipos iniciais TEXT/UUID e writes explícitos sem injeção.
3. Decidir lane concreta estável e verificar seu lifecycle público de transação/pool antes de prometer nested/prepared/cancel. Não escolher versões antigas para contornar P8.
4. Aprovar perfil de role dedicado e plano de evidência contra PostgreSQL descartável. Assegurar preflight de sessão incompatível e limites de resultado indeterminado.
5. Se CLI entrar no escopo, aprovar inventário e mensagens limitadas de check/doctor; não acoplar a demonstração de A a um verificador universal.

### O que foi e não foi executado

**Executado nesta revisão:** leituras locais não secretas, consultas de memória sem hits, HTTP de documentação oficial, consulta Git read-only que confirmou ausência de repositório e criação/edição deste único arquivo por patch. Validação documental com `python3` conferiu fences balanceadas, 12 IDs SEC únicos/ordenados, três links relativos existentes e presença da direção `TenantAuthorizer`/`transaction(access, callback, options?)`; resultado sem erro. Isso não verifica URLs futuras, semântica de SQL/tipos ou segurança. O SQL e TypeScript apresentados são exemplos de contrato para revisão, **não foram compilados nem executados**.

**Não executado:** instalação/dependências, implementação da biblioteca, autenticação real, migration/DDL/DML/SELECT contra qualquer banco, Docker/pooler, testes unit/integration/E2E, `npm run lint`, `npm run typecheck`, `npm test`, build/pack/consumer, benchmark, QA gate, publicação, push/PR ou novos agentes. Ausência de manifesto raiz da biblioteca impede tratar os gates genéricos como testes do produto; website não foi usado como substituto. Nenhum `.env`, `.env.example`, DSN ou segredo foi lido. Não foram editados arquitetura, código, website, stories ou configurações.

**Conclusão:** insumo independente de planejamento entregue; proposta tecnicamente plausível e condicionada aos aceites, sem aprovação de segurança, compatibilidade, paridade ou QA.
