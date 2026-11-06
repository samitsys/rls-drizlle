# Handoff serial — infraestrutura privada de contraprovas 013

Data: 2026-11-04. Executor: Dara / @data-engineer. **API congelada para consumo
read-only de Dev013 e revisão independente.** Suporte à 013, não QA/Done de 010/013,
aprovação de matcher, G3/G4/G5/G6 ou execução do doctor de produto.

**Atualização concorrente detectada na conferência final:** coordenador reabriu
010 como **InProgress** por `SEC010-HOST-01` (high), em
[`010-frozen-fixture-security-review.md`](../qa/010-frozen-fixture-security-review.md).
A API de casos e captura podem ser lidas/copiadas como source/dados; **novo consumo
DB/runtime sobre o helper host fica bloqueado até remediação e handoff do owner010**.
Esta tarefa não altera `rls-fixture.ts` nem os testes/runners realocados à remediação.
Os 37 runs de apoio já estavam encerrados, com IDs/clients/pools/TMP limpos; seus
resultados observados não eliminam o interleaving de abort não coberto apontado pelo QA.

## Boundary e contrato

```ts
import { PostgresFixture } from './support/postgres-harness.js';
import { DOCTOR_FIXTURE_CASES } from './support/doctor-fixture-cases.js';
import type { DoctorFixtureCase } from './support/doctor-fixture-cases.js';

// Dentro do work de executeRlsFixture, depois do login/grants baseline verificados:
await fixture.configureDoctorCase(kind); // kind: DoctorFixtureCase
const endpoint = await fixture.endpoint(); // somente runtime, recurso owned validado
```

`DOCTOR_FIXTURE_CASES` é array literal frozen, com **37 nomes fechados**. Guard
`isDoctorFixtureCase(unknown)` não normaliza/coage input. Chave desconhecida falha
com `UNSUPPORTED_ARGUMENT` antes de SQL/inspect; caso conhecido sem setup RLS falha
`RLS_NOT_READY`. Exige mesma fixture com `setupRls()` e ownership existente confirmado.
Consome **um caso por fixture**, inclusive baseline; segunda configuração falha
`DOCTOR_CASE_ALREADY_CONFIGURED`. Consumo ocorre antes da mutação: falha não autoriza
retry parcial. Usar novo run para cada caso, sem restore/admin client genérico.

Mutação em switch fechado, numa transação SQL administrativa fixa via `query`
**privado**, que revalida container/rede/imagem/endpoint/mounts antes da execução.
Sem caller SQL, identificador/role/schema/setting/target/config arbitrário. Nenhuma
credencial ou endpoint admin exportado. `pg` permanece fora do harness base; o módulo
novo exporta somente nomes/tipo/guard, não SQL. Nenhum export de pacote/runtime novo.

Preservados os oracles010: setup administrativo compara 18 sentinelas antes da
mutação; **não atualizar o baseline para aceitar drift**. Após configurar negativo,
`oracleRls()` continua tendo o contrato baseline e não deve ser usado como se o
estado alterado fosse conformante. Dev013 lê catálogo em client próprio, depois
da mutação e do login baseline feito pelo helper host; fecha/end todos os seus
clients/filhos antes de retornar ao work, para o helper encerrar Pool antes de Docker.
As mutações pertencem ao harness, nunca ao código do doctor.

## Casos → efeito / objeto físico

Abreviações: **T** = `"Fixture Text".parents`; **U** =
`"Fixture UUID"."Parent Records"`. Roles de runtime continuam nomeadas `fixture_app`.
As tabelas extras abaixo ficam todas no schema `"Fixture Text"`; Dev013 deve
classificá-las explicitamente quando quiser isolar unsupported de unclassified.

| Caso | Efeito fixo, efetivamente validado em PostgreSQL |
| --- | --- |
| baseline | Sem SQL mutante; valida setup/ownership e consome caso. Seis tabelas/policies originais |
| policy-true | T: USING/WITH CHECK `true` |
| policy-wrong-key | T: key `app.wrong_tenant` nas duas cláusulas |
| policy-wrong-column | T: igualdade de `value`, não `tenant_id` |
| policy-wrong-cast | U: cast de `"Tenant ID"` para TEXT, não GUC para UUID |
| policy-missing-ok-false | T: `current_setting(...,false)` |
| policy-missing-with-check | T: recria FOR ALL com USING e `polwithcheck=NULL`; sem fallback aceito pelo perfil |
| policy-or-true | T: igualdade `OR true` nas duas cláusulas |
| policy-public | T: `polroles={0}` / PUBLIC |
| policy-other-role | T: policy para `doctor_other` NOLOGIN, não runtime |
| policy-permissive-extra | T: `doctor_extra`, permissive FOR ALL, true/true |
| policy-restrictive-extra | T: `doctor_extra`, restrictive FOR ALL, true/true |
| policy-command-select | T: policy recriada FOR SELECT, `polcmd='r'`, só USING |
| rls-off | T: DISABLE RLS |
| force-off | T: NO FORCE RLS; ENABLE preservado |
| runtime-truncate | T: GRANT TRUNCATE; teste leu privilégio, não executou TRUNCATE |
| runtime-bypass | ALTER ROLE fixture_app BYPASSRLS, depois da prova de login ordinário |
| runtime-owner | T: owner `fixture_app`, FORCE preservado |
| membership-set | `doctor_privileged` NOLOGIN/BYPASSRLS → fixture_app; INHERIT false, SET true, ADMIN false |
| membership-inherit-owner | T owner `doctor_privileged` NOLOGIN → fixture_app; INHERIT true, SET false, ADMIN false |
| membership-admin | `doctor_privileged` NOLOGIN/BYPASSRLS → fixture_app; ADMIN true, INHERIT/SET false |
| membership-benign | `doctor_benign` NOLOGIN → fixture_app; INHERIT false, SET true, ADMIN false, sem privilégios elevados |
| membership-reverse | fixture_app → `doctor_observer`; membro é observer, runtime não recebe membership |
| unclassified-table | Tabela extra `doctor_unclassified(id integer)` |
| view | `doctor_view`, definição SELECT id de T; nenhuma leitura de negócio pela captura |
| partition | `doctor_partitioned(tenant_id text,id)` e `doctor_partition_leaf`, LIST tenant A |
| inheritance | `doctor_inheritance_parent` e `doctor_inheritance_child` com INHERITS |
| domain | Domain `doctor_tenant_domain AS text`; tabela `doctor_domain`, tenant domain NOT NULL |
| citext | Extensão citext no cluster descartável, schema Fixture Text; tabela `doctor_citext`, tenant citext NOT NULL |
| nullable-tenant | `"Fixture Text".children`: remove PK `children_pkey` antes de DROP NOT NULL do tenant; não promete conservar PK incompatível com NULL |
| missing-table | DROP `"Fixture Text".children` |
| catalog-policy-denied | REVOKE SELECT em `pg_catalog.pg_policy` de PUBLIC; runtime recebe 42501 real |
| catalog-dependency-denied | REVOKE SELECT em `pg_catalog.pg_depend` de PUBLIC; runtime recebe 42501 real |
| shadow-function | Schema `"Doctor Shadow"`, current_setting(text,boolean) próprio; T passa a referenciá-lo |
| shadow-operator | Schema Doctor Shadow, operador `=` text/text próprio, função equals; T usa OPERATOR qualificado |
| shadow-cast | Cast explícito próprio TEXT → integer, função Doctor Shadow.to_integer; T usa casts integer |
| custom-collation | `doctor_custom`, libc/C determinística custom; tabela `doctor_collated`, tenant com esse OID de collation |

Cada mutação foi construída e seu efeito observado em catálogo real, não em mock
do doctor. Isso **não** afirma que o matcher/CLI rejeitou cada caso: essa execução é
responsabilidade de Dev013/QA. Casos de membership comprovam flags/direção/USAGE/SET
por built-ins; não se tratou BYPASSRLS como atributo herdado por USAGE.
Tabelas regulares extras não recebem policy/RLS automaticamente: resultados podem
combinar unsupported com findings concretos de cobertura/RLS. Não esperar exit4
isolado ignorando findings; o desenho exige preservar sua precedência.

## Captura PG18.6 para Dev013

Captura em run baseline necessário à validação da API, não run extra só para
deparse. Duas conexões runtime independentes, backend PIDs **132 e 133**, transações
`REPEATABLE READ READ ONLY`, `search_path=pg_catalog`, sem GUC de tenant. Catálogo
idêntico entre sessões exceto PID. `session_user=current_user=fixture_app`.

Servidor: **180006 / PostgreSQL 18.6**, aarch64-unknown-linux-musl, gcc Alpine15.2.0,
64-bit; max_identifier_length **63**, encoding **6**, datcollate/datctype
`en_US.utf8`. Imagem local/ID:
`postgres:18.6-alpine` /
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.

USING e WITH CHECK byte-idênticos em pais e filhos de cada perfil:

```sql
(tenant_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))
(tenant_id = NULLIF(current_setting('app.fixture_tenant'::text, true), ''::text))
("Tenant ID" = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)
```

SHA-256, respectivamente TEXT / override / UUID:

- `8e9a1a7cccb1d69e391c81b3ab20946efc7be73c1032090f7b8de5da74ab13b9`
- `a781345e76fa0847e4dc68c89489b8222f14876e82191092b29367db8c33c5de`
- `bacc7080d19564babcad8416e4f05a3f6eb61364bcccb0f3d94c3a75af1f16ec`

Catálogo/bytes integrais e hashes em
[`evidence/013-fixtures.json`](evidence/013-fixtures.json): `capture.baselineSessions`,
`capture.deparse`, `capture.queries`. Inclui policy name/cmd/permissiveness/roles,
schemas/tabelas/colunas/OIDs/tipos/collations, memberships, herança e dependências.
Igualdade TEXT OID98, função texteq OID67; UUID OID2972, função uuid_eq OID2956;
current_setting(text,boolean) OID3294; overload de um argumento OID2077 também
catalogado, **não é alternativa aprovada de policy**. Tipos TEXT25/UUID2950.
Collation do tenant TEXT: `pg_catalog.default`, OID100, provider `d`, determinística.

**Limite importante:** dependências baseline de `pg_policy` observadas não listam
built-ins pinned como referências de função/operador. As identidades built-in foram
lidas separadamente; não inventar arestas nem chamar pg_depend de AST. Dependências
custom de function/operator shadow foram observadas. Dev013 deve validar o par
template+identidade e suas contraprovas; se insuficiente, retornar inconclusive,
nunca conformant só por igualdade de string. Nada nesta captura é oracle de auth.

## Verificação focal e cleanup

Node **26.13.0 absoluto/PATH**, pg/@types8.23.1, TS7.0.2, @types/node26.6.6,
oxlint1.91.0. Cópia física completa da infra pg-only, base inteira herdada sem
relaxamentos (`strict`, EOPT e noEmitOnError true, skipLibCheck false); sem ORM,
Nest, source CLI013 em escrita ou outputs compartilhados. TSC nativo **exit0 e
zero diagnósticos** antes de cada execução. Sem waiver, strip ou classificador009.

| Execução | Exit / resultado | Motivo |
| --- | --- | --- |
| compile-support | 0, zero diagnósticos | Primeiro grafo focal com API nova |
| units-support | 1: 73/79 | FakeDocker confundiu CREATE ROLE doctor_* com o setup fixture_app |
| compile-unit-fix | 0 | **falha própria**: detector fake passa a exigir prefixo fixture_app LOGIN PASSWORD |
| units-fixed | 0: 79/79, zero skips | **falha própria**, regressão após correção do fake, sem mudar assertions/SQL |
| db-cases | 0: 36 casos, cada um em fixture própria | Validar SQL e efeitos novos; captura baseline integrada ao caso |
| lint-support / effective-config | 0 / 0 | Lint focal e comprovação dos flags efetivos |
| compile-final-cases | 0, zero diagnósticos | Acrescentar citext explícito, mecanismo de tipo base custom distinto de domain |
| units-final | 0: **80/80**, zero skip/todo | **finding** de cobertura citext; código novo |
| db-citext | 0, somente citext | **finding**: um caso novo; não repetiu os outros 36 |
| lint-final / program-files | 0 / 0 | Mudança real de source; grafo completo pg-only sem source produto/ORM |
| audit-support | 0 | Read-only, IDs próprios/ordem de fechamento/PIDs/bytes entre sessões/canários |

Argv/cwd/PIDs/flags, stdout/stderr, hashes dos inputs/outputs e scripts da lane
estão na evidência própria. O estágio de 36 casos antecede **somente** a adição de
citext ao switch/lista; não atribuir a esse estágio o hash posterior. SQL dos outros
36 casos permaneceu igual. Nova compilação e 80 unitários validaram os bytes finais;
a prova real incremental de citext ocorreu nesses bytes. Não houve rerun da grande
matriz/sinais010 nem dos quinze runs antigos. Sinais do produto013 ficam para Dev013.

Novos recursos: **37 containers e 37 redes**, um caso/cluster; todas as mutações em
clusters owned descartáveis. 38 clients de captura terminaram por finally aguardado;
37 Pools com zero clients/leases e confirmação de fechamento antes do teardown.
Remoção e segunda verificação read-only dos IDs exatos confirmaram ausência de
todos; temporários do Docker config e processos Node conhecidos também ausentes.
Sem prune, pull, alvos externos, credenciais pessoais, logs de segredo ou bypass
do boundary. Citext foi criado apenas dentro do cluster novo próprio, não instalado
como dependência de aplicação/tooling do repo.

Depois de persistir toda a evidência, `cleanup.py` terminou exit0: TMP exclusivo
`data013-fixtures-Mb6neN` removido e ausência confirmada na mesma execução; link
node_modules removido sem afetar o target compartilhado. Hashes dos sources, logs
e outputs foram conferidos antes da remoção. Todos os bytes/scripts/capturas
necessários à inspeção estão no JSON próprio; não há dependência de TMP residual.

## Hashes e congelamento

| Source | Antes (010 Review) | Depois (suporte013) |
| --- | --- | --- |
| `tests/support/postgres-harness.ts` | `3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7` | `3d79b73d132a358dee3fd26d1c703a54b2bba32e82c6e6fb83e85058e6860a17` |
| `tests/postgres-harness.test.ts` | `30b165a0bf39c2d1c9c8a0c50a1d968101bf5b55da3a1b5e8f5c841b816f90a9` | `09f024f721997bde51abb517f330044162610a6762cac00a34347794ffd99fe4` |
| `tests/support/doctor-fixture-cases.ts` | inexistente | `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4` |

Paths relativos a `packages/tenancy/`. Helper pg010 permanece
`9fbb9ee6d0a62c6e1654c98e3d1257108de4543230a80c33307b9e2fa9432a9c`;
runner010 `a96e8052ea61a7f25322b5fa1c3030f522c3f42d4785f5bc68fb40a38b9e40ba`.
SQL010, testes RLS, runner004 e config base também permaneceram byte-idênticos;
mapa completo antes/depois na evidência. Nova infra entra nos inputs futuros QA-A.
As provas 010 anteriores continuam **históricas para seus hashes**, não são
reclassificadas como QA dos novos bytes. Review010 anterior preservada como
histórico; o coordenador a reabriu InProgress pelo finding superveniente. Não Done.

Escopo escrito: somente esses três sources, este handoff e o JSON próprio
`013-fixtures.json` explicitamente autorizado. Não foram lidos sources CLI013 em
escrita, editados story/relatório/evidência do owner013, manifests, configs, scripts
compartilhados, helper pg, fixtures SQL, QA ou registros históricos010.

## Consumo Dev013 / limites restantes

Receber este handoff antes de copiar/compilar os helpers; a janela serial termina
aqui. Incluir o novo módulo transitivo no grafo focal completo e herdar a mesma
base, compilador/pins. Só tsc nativo0/zero diagnósticos permite rodar a lane doctor.
**A essa condição soma-se a liberação do host helper após SEC010-HOST-01.** Não
executar DB novo com o hash host histórico apenas porque o grafo compila limpo.
Usar `executeRlsFixture` e escolher um caso por run **depois** da verificação host
baseline; abrir conexão/CLI runtime própria após configure e aguardar end/close dos
recursos próprios antes de devolver o callback. CLI de contrato, não executada aqui:

```sh
"$NODE26" "$SANDBOX/packages/tenancy/.focal-dist/src/cli/main.js" doctor \
  --inventory "$INVENTORY" --connection-env OWNED_FIXTURE_PG --json
```

`OWNED_FIXTURE_PG` é sintético no runner do Dev013, derivado exclusivamente do
endpoint runtime da fixture, nunca logado/aceito de DB externo nesta lane.
Não executar essa linha sem source/config/artefato fresco completo e autorização
focal correspondente. API/types/casos são privados de testes, não `/testing`.

Limites não testados: todas as combinações de mutações; collation ICU/não
determinística; redefinição de cast pinned TEXT→UUID (a contraprova é TEXT→integer);
login admin seguido de SET ROLE reduzido (nenhum acesso admin disponibilizado).
Não contar tais variantes como executadas. Não há blocker para os 37 casos
enumerados; demanda adicional exige novo caso fechado/coordenação, jamais SQL genérico.
Matcher, outputs/exits, instrumentação zero business reads do **produto**, sinais,
falhas de connect/query/end do doctor e veredito QA013 seguem com Dev013/QA.

Conferência final inicial Node26 read-only terminou exit1 por uma premissa própria
de instrumentação (`Review` ainda atual); detectou o estado concorrente legítimo
`InProgress`, não erro nos hashes/capturas ou nova falha DB. Não houve rerun de DB,
tentativa de reverter o coordenador ou edição de source fora da allowlist. A parada
é handoff de source/dados e bloqueio de runtime até a remediação já delegada.
Conferência read-only corrigida `SUPPORT013_HANDOFF_FINAL`: Node26.13.0, exit0,
somente os três sources owned, hashes da captura/cleanup e estado documental; sem
ler source host em remediação. Confirma API congelada, TMP ausente e gate runtime
bloqueado. Coordenação superveniente de suspensão foi atendida: nenhum novo DB run,
sem esperar/pollar o worker010; não restaram recursos ativos desta tarefa.

Memória consultada: **sim**, contexto `Nortrez/rls-drizzle` reaproveitado. Sem spawn,
loop AIOX ou handoff MCP no meio da tarefa.
