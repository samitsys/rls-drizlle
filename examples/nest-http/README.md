# Exemplo Nest HTTP — AUTHORED_PENDING_QA

Este diretório futuro será copiado para sandbox externo. Não é pacote instalado,
release, prova de isolamento, G5, suporte ou exemplo já compilado. Node26.13.0,
npm11.20.0, TS7.0.2 e pins do manifest são alvos de validação futura.

## Adendo017 — contexto e perfis

Autoria sobre ADR0009/desenho015. `startFixtureConsumer` preserva a aplicação
legada014. `startContextFixtureConsumer` é aplicação separada sobre `setupContext()`
owned de T: **não apontar ao mesmo cluster que setupRls()**. Ambos são ativados
explicitamente pelo worker autorizado e verificam a identidade do mesmo tgz fora
da aplicação. Retornar `expectedTarballSha256` continua não sendo atestado do tgz.

Root importa `defineRlsContext`; `/drizzle` fornece tipos/factory e `/nest` fornece
`CONTEXT_DATABASE`/`forContextAsync`. Relações Drizzle permanecem concretas; metadata
é readonly `{profile,values}`. Exemplo completo inline TS + policies SQL e limites
de confiança estão no [README raiz](../../README.md#contexto-tipado--guia017-autorado-ainda-não-validado-como-pacote-instalado).

| Rota contextual GET | Perfil fixo no handler | Operação |
| --- | --- | --- |
| `/identity` | identity | Tabela identities com user_id, sem tenant/organization |
| `/organizations` | organization | Organização UUID canônica autorizada |
| `/accounts` | accounts_subject | Organização+contas+sujeito, relações children na mesma tx |
| `/identity-optional-accounts` | identity_optional_accounts | Identidade independente; accounts `[]` permitido, não acesso a contas |

`demo-token-a/b/empty` são tokens opacos fixos **apenas de demonstração**. Autenticam
referências de principal privadas; não aceitar objeto principal do cliente.
`createDemoContextAuthority()` centraliza memberships correlacionadas e é a única
origem de values. `alias-A/B` são candidatos, não UUIDs SQL. A conta de B num pedido
de A é negada; não se mescla candidates com resolução. `x-profile/x-principal`
recebidos são recusados, sem downgrade para perfil mais fraco. Conta vazia no
perfil dependente produz `CONTEXT_EMPTY_DENIED` antes de acquire; o perfil opcional
não altera os requisitos de `/accounts`.

Schema/seed/policies são arquivos fechados do harness privado de teste, nunca
criados pelo exemplo. `context_fixture.identities` usa somente user_id;
organizations usa organization_id UUID; accounts/children usam organization_id,
subject_id e account_id com PK/FK compostas. SQL bruto, prepared, CRUD, snapshot,
pool reuse/rollback/discard e HTTP têm autoria de probes no runner, **não resultados
observados**. G5 native0/zero diagnósticos continua obrigatório antes de runtime.

Config aceita até16 dimensões/32 perfis; UUID[] até128 distintos; text1–1024 bytes;
serializado8192/resolução32768 bytes. Sem override dos budgets. Todas as GUCs são
preflightadas antes dos setters; namespace e pool dedicado são da aplicação.
Reuso saudável no mesmo PID, LOCAL+ROLLBACK no mesmo backend e discard com PID
replacement são cenários diferentes. TOCTOU/revogação, cancelamento SQL por HTTP,
revogação de handles, sandbox SQL e resultado de COMMIT rejeitado não são garantidos.

## Artefato e ativação explícita

`file:__014_TGZ_ABSOLUTE_PATH__` é placeholder deliberado **não executável agora**.
Não existe tarball nesta autoria. O integrador014 substituirá somente esse valor
por `file:` + path absoluto do tgz real local, após verificar seu digest. Não criar
arquivo tarball fake, alias workspace/src ou declaração fictícia do pacote.

O runner futuro instala normalmente com engine-strict no sandbox, conserva lock,
confere integridades/peers, executa checker rigoroso e build frescos. Não instalar
mysql2, patch, shim, skipLibCheck ou aplicar waiver G3 ao consumer para tapar erros.
G5 exige zero erros estritos. Scripts de typecheck/build do manifest são apenas
instruções futuras; nenhum foi executado nesta entrega.

Importar `dist/main.js` não inicia HTTP/Pool. O runner chama explicitamente
`startFixtureConsumer(input)` ou `startFromEnvironment(privateEnvironment)`.
Este último requer `RLS014_ENABLE_FIXTURE=1` e `RLS014_FIXTURE_JSON` bounded16KiB;
não lê `DATABASE_URL`, `.env` ou process.env implicitamente. Objeto aceito:

```text
host: 127.0.0.1
port: número do endpoint owned fornecido pelo parent
database: database do recurso descartável
user: fixture_app
password: credencial runtime passada privadamente, nunca admin
tarballSha256: SHA-256 do tgz real conferido pelo runner
```

Somente o parent validado possui/atesta container/rede/endpoints e lifetime; ser
loopback não comprova ownership. Nenhuma credencial real faz parte deste template.
`expectedTarballSha256` no retorno é **input declarado**, não atestado de digest
observado. O runner deve verificar o mesmo tgz/digest em todas as lanes, sem
serializar input, env, stack/causas, passwords ou paths privados nos relatórios.

## Autenticação de demonstração, nunca produção

`Bearer demo-token-a` autentica objeto principal privado A; `Bearer demo-token-b`,
B. Tokens fixos NÃO são credenciais de produção. `x-tenant-id` é somente alegação:
guard verifica A/B e membership por identidade antes da transação; authorizer
repete a autorização. Headers não podem fornecer o objeto principal. Em produção,
substituir esse autenticador por identidade verificada e autorização da aplicação;
a biblioteca não fornece auth, JWT parsing, middleware ou tenancy por header.

Após listen/init resolver: GET `/parents` retorna select nativo e relação children;
POST `/parents` aceita somente `id` inteiro positivo32bit e `value` string bounded
256bytes. Parser JSON tem limite2KiB, valores passam por type guards. Campo tenant
no body é recusado, não injetado. Write usa **metadata canônica** de
`db.transaction(access, async (tx, tenant) => ...)`, com returning tipado.
Schema corresponde ao Fixture Text: tenant_id TEXT, PK/FK compostas tenant/id.
Não há DDL, seed, migrations, SQL admin ou driver/ORM fake no exemplo.

### Contrato pg-owned — migração explícita, não alias de compatibilidade

O callback recebe `TenantTransaction<R>` próprio: `tx.db` é o query view tipado
do Drizzle nativo na mesma conexão, não `NodePgTransaction`. SELECT/INSERT/query/
execute usam `tx.db.select`/`tx.db.insert`/`tx.db.query`/`tx.db.execute`. Não existe
`tx.select`, `setTransaction` ou `savepoint()` compatível. Opções de transação
continuam somente na chamada root; pool/factory/authorizer/configuração Nest iguais.

`tx.transaction(async (child, tenant) => child.db.select()...)` é savepoint **da
biblioteca**, serial e aguardado, não lifecycle aninhado Drizzle. `tx.rollback()`
retorna never e lança `TenancyError` próprio com código
`TENANT_TRANSACTION_ROLLBACK`, não uma classe de erro Drizzle prometida. Capturar
esse erro no mesmo frame não desmarca o abort; child recuperado só permite parent
continuar após rollback-to/release confirmados. Não há nova rota ou operação HTTP
para controlar lifecycle: estes são contratos de callbacks confiáveis.

O parent futuro prepara fixture independente: A tem parent1/child11; B tem
parent2/child12, com sentinelas não vazias derivadas do run ID, conforme SQL Data
congelado. Deve comparar conjuntos/valores exatos com oracle próprio, verificar
spoofing, writes, rollback, concorrência e reuse — não inferir isolamento de
arrays vazios, de negação de acesso, do label RLS ou do digest declarado.
Nenhuma matriz A/B ou resposta é apresentada como resultado observado nesta autoria.

## Ownership, lifecycle e limites

Pool real dedicado pertence ao consumidor; biblioteca não chama Pool.end.
`close()` é idempotente por Promise, fecha ingressos da aplicação, aguarda app.close
e unidades rastreadas, depois aguarda Pool.end uma única vez. Falhas de shutdown
são coletadas; startup primário + cleanup são preservados, sem throw em finally.
O runner deve chamar/aguardar close em sucesso, erro ou sinal e auditar ausência
de sockets/recursos antes de apagar a fixture. Não encerrar o processo enquanto
work confiável ainda está ativo. Cleanup falho não é sucesso ou ausência comprovada.

Não há promessa de cancelar SQL por HTTP abort, revogar handles, abortar callback
hostil, sandbox SQL/admin, detectar cópias duplicadas do pacote ou compatibilidade
Windows/CommonJS. SafeErrors minimiza respostas deste exemplo; logs de providers,
instrumentação e processos do parent ainda exigem política de privacidade própria.

O getter `tx.db` recusa contexto fechado/parent suspenso, mas um DB, builder ou
prepared já obtido **não é revogado**. SQL hostil pode alterar GUC/lifecycle; o view
não é sandbox nem interceptor de todas as queries. Callbacks devem usar o leaf e
aguardar queries/children. Rejeição sem ACK de COMMIT deixa outcome desconhecido:
sem retry/replay e sem alegar rollback posterior; COMMIT confirmado seguido de
cleanup falho também não é rollback. Erros pg/usuário podem conter dados sensíveis:
não serializar suas causas para HTTP/logs. SafeErrors permanece o boundary local.

Os outros dois templates verificam root público sem imports opcionais e tipos
positivos/negativos do consumer. npm pode auto-instalar peers: ausência física de
Nest/Drizzle/pg precisa de inventário efetivo, não se presume pelo package.json.
Import root com opcionais presentes não prova independência física do root.
CLI instalada só será invocada via bin real do tgz (nome ainda a reconciliar), sem
npx, com `help`, `inventory --inventory PATH --json` e `doctor --inventory PATH
--connection-env PRIVATE_RUNTIME_NAME --json`; DSN nunca em argv. Doctor é read-only,
conformance de catálogo não prova isolamento; exits0/1/2/3/4/5 conforme contrato013,
sem init/check/partial6 anunciados. Nada disso foi executado aqui.

**Status: autoria somente.** Compilation/runtime/tgzDigest pendentes; story014
copiada permanece InProgress, sem PASS herdado. Apply/pack/entrega017 exigem freeze
combinado015/016/017, admissão rigorosa e QA independente; release humano
de nome/licença continua pendente. Pacote privado0.0.0/UNLICENSED, sem publish.
Este delta acompanha ADR0008/produção011 pg-owned: review estático e provas do
template/011 antigo não validam estes bytes, savepoints ou observabilidade AC3.
Tipo instalado e runtime do mesmo tgz real continuam por validar, sem waiver de G5.
