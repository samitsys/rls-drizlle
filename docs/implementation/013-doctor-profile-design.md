# Dev013 — Perfil reconhecível do doctor de catálogo

Data: **04/11/2026**. Aria (@architect), chamada manual. **Desenho de implementação,
não matcher aprovado, execução conectada, QA ou prova G4/G5.** Vinculação: AC3/4 da
story 013 informados na delegação; [contrato CLI](../planning/cli-contract.md) e
[arquitetura, §7](../architecture.md#7-postgresql-chave-escritas-e-migrations).
Não altera a story, o inventário/parser em escrita ou seus nomes de campos.
Não requer novo ADR: delimita o perfil já previsto, sem nova arquitetura de produto.

## 1. Evidência fechada e pendência real

Fontes de código lidas exclusivamente:

- [rls-text.sql](../../packages/tenancy/tests/fixtures/rls-text.sql): tabelas
  `parents/children`, coluna `tenant_id text NOT NULL`, ENABLE/FORCE e uma policy
  permissive `FOR ALL TO fixture_app`, USING e WITH CHECK explícitos/iguais.
  Perfis com `app.tenant_id` e override `app.fixture_tenant`.
- [rls-uuid.sql](../../packages/tenancy/tests/fixtures/rls-uuid.sql): nomes quoted,
  coluna `"Tenant ID" uuid NOT NULL`, mesmo contrato, com cast explícito para UUID.
- [Setup/oracle fechado](../../packages/tenancy/tests/support/postgres-harness.ts),
  `setupRls`, `oracleRls`, `counterproofRls` e consultas associadas: seis tabelas,
  role LOGIN sem privilégios elevados e dataset/oracle administrativo segregados.

O harness captura catálogo no setup e compara com esse baseline durante o run;
confere flags, comando, permissividade e USING/WITH CHECK não vazios/iguais.
**Isso detecta drift posterior, mas não demonstra que a expressão inicial seja
a policy esperada.** Não reutilizar esse oracle como reconhecimento semântico.

**Não existe snapshot de deparse PostgreSQL 18.6 real apresentado nesta tarefa.**
Portanto, o registro de expressões aprovadas começa vazio: reconhecimento positivo
conectado depende de captura independente e contraprovas no harness descartável.
Até lá, metadata/roles podem gerar findings, mas policy não validada é
`inconclusive`/`unsupported`, nunca `conformant`. Nenhuma decisão humana adicional
é necessária para desenhar esse recorte; falta evidência técnica, não novo waiver.

## 2. Sessão e consultas: nenhum efeito sobre dados de negócio

1. Validar comando/inventário/consentimento antes de conectar. Uma variável de
   ambiente selecionada explicitamente fornece a conexão; sem fallback de driver,
   `.env`, DSN em argv ou configuração herdada que selecione outro alvo/role.
2. Usar client runtime dedicado, não pool da aplicação nem admin rebaixado por
   `SET ROLE`. Recusar startup options não suportadas que alterem role/search_path;
   verificar identidade real, não confiar no username do DSN.
3. Iniciar **`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`**. Aplicar somente
   settings locais constantes revisados: `search_path = pg_catalog` e deadlines
   finitos do runner. Confirmar `transaction_read_only`/identidade antes dos checks.
   Nenhuma chamada a `set_config` ou mudança do tenant é necessária.
4. Queries fixas e revisadas, todas com catálogos/funções `pg_catalog` qualificados.
   Inputs de schema/table/coluna/role/key são **valores bind separados**; resolver
   OIDs por igualdade com `pg_namespace`/`pg_class`/`pg_attribute`/`pg_roles`. Não
   interpolar nomes em SQL, montar `schema.table`, executar `regclass` de texto
   composto ou importar configurações TS. SQL do inventário nunca é executável.
5. Somente leituras de catálogo e funções built-in de metadata/identidade/
   privilégios previamente enumeradas. Não executar policy, função nela referida,
   `EXPLAIN SELECT`, query de tabela de negócio, active probe A/B, seed, DDL/DML,
   `SET ROLE`, teste de permissão por tentativa ou função fornecida pelo operador.
   READ ONLY é defesa adicional, não sandbox para funções SQL arbitrárias.
6. Snapshot único, sem transação longa aberta: finalizar transação e **aguardar
   `client.end()` em todos os caminhos**, inclusive connect/query error, deadline,
   cancelamento e falha de parse. Não usar `pg_cancel_backend` como fallback.
   Falha de cleanup impede sucesso. Nenhum recurso persistente é criado pelo doctor.

Registrar versão real (`server_version_num`), identidade e checks executados sem
credencial ou SQL bruto. A sessão observada prova apenas seu estado naquele instante;
não prova como o pool/executor da aplicação opera, nem protege contra admin hostil.

## 3. Objetos e coluna: pré-condições do perfil

Catalogar todas as tabelas regulares dos schemas declarados, não apenas as listadas
no inventário. Resolver cada objeto/coluna exatamente uma vez por OID. Zero linhas,
catálogo truncado/indisponível ou campos NULL não substituem evidência negativa.

| Check | Regra operacional |
| --- | --- |
| Cobertura | Tabela regular não classificada ou objeto inventariado ausente, com catálogo completo, é finding de drift. Schemas fora do universo não são cobertos. Inventário vazio segue `emptyIntent`, sem inferir saúde de cobertura zero. |
| Relação | Somente `pg_class.relkind='r'`, permanente e não partition child; sem arestas de herança em `pg_inherits` como parent ou child. Partitioned tables, views, foreign/materialized tables, temporárias/unlogged e herança são unsupported neste perfil fechado. Não aplicar matcher a elas. |
| Coluna | `attnum>0`, não dropped; OID de tipo exatamente `pg_catalog.text` ou `pg_catalog.uuid`, coerente com inventário e identidade runtime. Domains, citext e tipos custom são unsupported, não normalizados para o base type. |
| Igualdade TEXT | Collation determinística e incluída na lane observada do perfil; collation custom/não determinística ou metadata não comprovada é unsupported/inconclusive. Não concluir equivalência por nome do tipo. |
| NOT NULL | `requireNotNull=true` exige `attnotnull=true`; se false, não prometer obrigatoriedade. Catalogar o valor efetivo. Valor desconhecido é inconclusive. |
| RLS | `relrowsecurity=true` para toda tabela tenant. `forceRls=true` exige `relforcerowsecurity=true`. Se false, não exigir desativação nem declarar ownership seguro: owner continua recusado. Divergência requerida é finding. |
| Setting/coluna | Key única/imutável e gramática da arquitetura; tipo/tenantColumn conforme inventário validado. Expressão reconhecida deve corresponder exatamente a esses valores, não apenas mencionar `current_setting`. |

Uma entrada shared exige justificativa já prevista, não recebe aprovação de
isolamento tenant. Policy/RLS custom nessa entrada não é interpretada como segura.
Checks globais de role ainda se aplicam. Defaults, CHECK/FK/unique, triggers, rules,
funções SECURITY DEFINER, views e recursos externos não são auditados por reconhecer
esta expressão; registrar esses limites, nunca inferir sua segurança.

## 4. Roles e grants: subset deliberadamente restrito

- Resolver `runtimeRole` por OID; exigir **`session_user = current_user = runtimeRole`**
  por nome/OID, LOGIN e `rolsuper=false`, `rolbypassrls=false`. Identidade diferente
  ou atributo perigoso conhecido é finding. Checar também `rolcreaterole`,
  `rolcreatedb` e `rolreplication`: o perfil inicial exige false, como na fixture.
  Role inexistente com catálogo completo é finding; metadata inacessível é inconclusive.
- Ler somente colunas necessárias de `pg_roles` e `pg_auth_members`, nunca
  `pg_authid`, senhas ou configurações pessoais. Checar owner das tabelas/schemas
  declarados e do database atual. Ownership direto runtime é finding, mesmo com
  FORCE: pode alterar a proteção. Não prometer inventário de ownership do cluster.
- **Subset inicial: nenhuma membership direta com `member=runtimeOid`.** Isso
  elimina caminhos transitivos originados nessa role sem implementar uma análise
  genérica de administração de roles. Membership recebida por outro principal
  não é capacidade do runtime e não deve ser confundida com essa direção da aresta.
- Se existir membership, não conceder conformant. Quando comprovável no PG18,
  usar `pg_has_role` com identidades/OIDs parametrizados e modos documentados
  `USAGE`/`SET`, mais `admin_option`, para registrar capacidade recuperável: owner
  por herança/SET, BYPASSRLS por SET, ou capacidade administrativa sobre role
  perigosa são findings. **Não tratar BYPASSRLS como atributo herdado por USAGE**,
  nem `rolinherit` isolado como fechamento de grafo. Membership cuja consequência
  não seja comprovada permanece unsupported, mesmo aparentemente benigna.
- Enumerar grants efetivos via built-ins revisados, incluindo schema USAGE,
  tabela CRUD, privilégios por coluna quando necessários e **TRUNCATE**. TRUNCATE
  disponível é finding de capacidade fora da barreira RLS; não testar executando.
  Não exigir grants CRUD ausentes como se o inventário tivesse declarado workload:
  reportar limitação de acesso, sem concluir isolamento por ausência de SELECT.
  Não inferir ausência de acesso por ACL NULL ou privilégio de tabela false quando
  grants por coluna podem existir. Delegação/administração não compreendida é unsupported.

Metadata necessária inacessível nunca autoriza pedir superuser. Não afirmar que
esses checks descobrem exploração arbitrária, funções elevadas ou mudanças de
privilégios posteriores ao snapshot.

## 5. Policy reconhecida: igualdade estrita, não parser de SQL

Consultar **todas** as policies da relação em `pg_policy`, não somente a primeira
ou um nome esperado. Não usar `information_schema` como prova de ausência de
objetos/policies potencialmente filtrados. Registrar aplicabilidade por OID:
`polroles` contém **0 = PUBLIC**, runtime, ou role com privilégios herdados que a
torne aplicável. Role alcançável somente por SET não é a role corrente, mas já
impede conformidade pelo contrato de memberships acima. Sem inventar que
`FOR ALL` (comandos) significa PUBLIC (roles).

O perfil inicial exige, para cada tenant table:

1. **Uma única policy total**, `polcmd='*'` (FOR ALL), `polpermissive=true`,
   `polroles` exatamente um elemento, o OID runtime. Nome da policy não comprova
   nem altera semântica; não exigir `tenant_isolation` se não há nome no contrato.
2. USING e WITH CHECK explícitos (`polqual`/`polwithcheck` não NULL), ambos
   reconhecidos pelo mesmo template da coluna/key/tipo. Não aceitar fallback
   implícito de WITH CHECK, ainda que PostgreSQL possa fazê-lo legitimamente.
3. Modelo de origem esperado, **não strings de deparse já aprovadas**:

   ```sql
   -- TEXT
   tenant_column = NULLIF(current_setting(setting_key, true), '')
   -- UUID
   tenant_column = NULLIF(current_setting(setting_key, true), '')::uuid
   ```

4. Extrair `pg_catalog.pg_get_expr(polqual, polrelid, false)` e a versão de
   WITH CHECK sob search_path fixo, para PostgreSQL **18.6** observado. Comparar
   byte a byte com alternativas **fechadas, observadas e testadas nessa versão**.
   Nada de trim, retirar parentheses/casts/qualificação, trocar operador, ordenar
   booleanos, regex de “contém tenant” ou equivalência SQL arbitrária.
5. Se houver slots de identificador/literal no template, o renderer é separado do
   matcher: escaping de identificador/literal por mecanismo revisado e testado
   com quoted names, quotes internas, keywords e key override. Não substituir
   tokens por regex em SQL recebido. Slots ainda sem lane/oracle → unsupported.
6. Deparse pode ocultar a identidade de operador/função/tipo: conferir dependências
   de `pg_policy` por `pg_depend` e identidades resolvidas nos catálogos. Rejeitar
   referências inesperadas/custom e conferir built-ins necessários da expressão
   observada, incluindo igualdade TEXT/UUID e `current_setting(text,boolean)`.
   **`pg_depend` não é AST nem garante listar toda coerção/função interna**; não
   inventar dependências ausentes. O par template+dependências precisa de
   contraprova de shadow operator/function/cast, sob search_path fixo. Sem prova
   suficiente dessa identidade, resultado inconclusive, não reconhecimento por texto.

Sem policy/ENABLE requerido, ausência de cláusula explícita requerida ou
polroles/command diferentes: finding de contrato/drift quando a divergência é
demonstrável, **não alegação automática de vazamento**. Qualquer policy permissive
extra aplicável é finding de superfície não declarada, mesmo se aparentemente
redundante; não dizer que necessariamente amplia acesso. PUBLIC é finding de
escopo de role divergente. Extra restrictive, policy não aplicável adicional,
expressão custom/desconhecida ou decomposição em várias policies por comando são unsupported;
não tentar provar conjunção/disjunção nem ignorar policy só porque parece restritiva.
Expressão desconhecida isoladamente não prova unsafe: status não conclusivo.

## 6. Resultado e contraprovas exigidas na fase conectada

Usar os status/campos já contratados, sem redefinir o parser offline:

- `finding`: violação concreta de requisito/metadado anunciado. Código estável
  deve descrever o fato, não “SQL inseguro” por heurística.
- `unsupported`: objeto/expressão/policy fora do subset reconhecível.
- `inconclusive`: falta de metadata, snapshot/template/identidade não comprovados.
- `conformant`/exit **0**: somente todos os checks anunciados completos e conformes
  no universo declarado. Nunca “safe”, isolamento comprovado ou G4 aprovado.
- Exits canônicos: **1** findings; **2** usage antes de conectar; **3** erro
  operacional; **4** unsupported/inconclusive; **5** cancelled. Exit 6 não se aplica
  a esse doctor sem geração. Havendo findings e lacunas, preservar findings/exit1
  e explicitar cobertura incompleta; nunca descartar o risco ou emitir conformant.
  Erro operacional/cleanup impede resultado completed; cancelamento com cleanup
  concluído usa exit5. Metadata negada só vira inconclusive por causa classificada,
  não por catch genérico que esconda falha de conexão/query.

**Antes de aprovar o matcher conectado**, Dev013/QA devem, em recursos descartáveis
owned do harness, sem alterar o source010 congelado por este parecer:

1. Capturar versão/build/config de deparse e snapshots TEXT/UUID/override e nomes
   quoted das seis tabelas. Oracle independente define coluna/key/tipo/role e
   built-ins esperados antes da leitura; não gerar expected da expressão recebida.
   Preservar bytes e hashes; observar duas sessões runtime independentes sob o
   mesmo ambiente. Outra versão de servidor é unsupported até lane própria.
2. Alterar isoladamente key, coluna, tipo/cast, `missing_ok`, cláusula faltante,
   `USING(true)`, `OR true`, função/operador shadow e collation custom. Nenhum vira
   conformant. Expressão equivalente mas fora das alternativas testadas também
   não passa. Não adicionar variantes ao matcher só porque o negativo falhou.
3. Exercitar PUBLIC, role diferente, policy permissive extra, restrictive extra,
   policies por comando, RLS/FORCE/NOT NULL divergentes, herança/partition/view,
   coluna domain/citext, tabela ausente/não classificada e metadata negada.
4. Login admin seguido de role reduzida, BYPASS direto, owner mesmo com FORCE,
   membership com SET/inherit/admin_option e membro benigno: finding ou unsupported
   conforme acima, nunca conformant. Provar direção das arestas de membership.
5. Instrumentar queries do doctor: só a allowlist de catálogos/controle
   transacional, binds separados e zero business reads/active probes/DDL/DML.
   Mutação negativa pertence ao **harness admin**, nunca ao produto doctor.
6. Canários DSN/senha/tenant/SQL em erros quoted/nested, connect/query/rollback/end
   failures, deadline e cancelamento: saída sanitizada, JSON válido, exit correto,
   end aguardado e zero resíduos do harness. Não serializar `Error`, detail/hint,
   query/params ou causa arbitrária do driver.

## 7. Entrega e preservação

Criado somente este documento. Sem leitura de source013/009 em escrita, instalação,
DB/gates, alteração de fixtures, execução de SQL, recursos ou cleanup necessário.
Memória Nortrez/rls-drizzle: query breve doctor/policy reaproveitou só a conversa
coordenadora, sem decisão de perfil anterior; nenhum handoff ativo consumido.
Execução única motivada por decisão nova de segurança, sem spawn ou auto-QA.

Hashes SHA-256 das fontes fechadas conferidas nesta entrega:

| Fonte | SHA-256 |
| --- | --- |
| `rls-text.sql` | `9f39a5e8947655a3cdfecba7667e8863edc097bc85d8ae1dfa6cd0d9cfd564a6` |
| `rls-uuid.sql` | `0a37fd579f543d69ec21d6d37d65d7bacb685dd20dec7cf71b593e6cc28ca809` |
| `postgres-harness.ts` | `3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7` |
| `cli-contract.md` | `6e39fcea9e973538421e130fff4e240eb7c112bb5c7645f4627adef698ffd679` |
