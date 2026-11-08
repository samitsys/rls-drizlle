# Segurança — fronteiras e evidências

Estado em 06/11/2026: executor011 e integração012 aceitos nos seus recortes;
[QA final014](qa/014-cli-final-validation.md) validou o candidato local experimental
instalado, PostgreSQL real/role efetiva, HTTP/CLI e exemplo no mesmo tgz. Esta
página não transforma tipos, imports ou testes unitários em prova de isolamento.

## Identidade e autorização

### Contexto015–017: contrato e recorte instalado

I-CONTEXT executou17 cenários e9 HTTP em cada lane, com oracles separados.
A [QA externa r2](qa/017-external-postgres-validation-r2.md) cobriu quatro faults
instalados no segundo/último setter: nativos22012 e ACK inválido após SET real,
callback0, rollback1/ACK1, commit0, descarte e replacement limpo. São16/16 casos
com18 oracles e cleanup próprio completo; não generalizar além desse mecanismo.
O [aceite conjunto](qa/001-015-017-closure-review.md) reconcilia015–017; o recorte
novo não herda automaticamente as provas011/012.
O handler fixa um perfil de bootstrap; cliente não pode pedir perfil mais fraco.
Principal `unknown` não é autenticado pela biblioteca. Authorizer da aplicação
verifica autenticação, membership e correlação organização↔contas↔sujeito e devolve
somente `{profile,values}` canônico. Candidatos opacos não são valores SQL efetivos
nem fallback para dimensão ausente. Identidade-only tem subject, sem tenant fake
e sem acesso administrativo. Testes autorados incluem conta de outra organização,
candidate alias≠UUID, spoofing e tentativa de downgrade pelo header.

Ausência required, resolução inválida e `[]` com deny negam antes de acquire/work.
Array optional allow pode ser omitido ou conter `[]`, serializado `'{}'`; isso só
serve operação independente e não amplia perfil dependente. `null`/undefined
presentes não são omissão. Config/resolução estrutural contextual rejeita getter,
campos extras, símbolos/prototypes não previstos; copia/freeze arrays próprias.
Os [budgets](architecture.md#budgets-contextuais-fixos-sem-override) são fixos,
sem override permissivo. Snapshot não autentica o principal e não resolve TOCTOU:
revogação durante await/acquire/tx continua responsabilidade da aplicação.

Preflight consulta **todas** as chaves geridas antes de qualquer setter, inclusive
fora do perfil atual e dimensões omitidas. Somente null/placeholder vazio `''`
representam ausência; whitespace, `'{}'` e qualquer residual significativo negam.
Não faz RESET. Namespace e Pool dedicado devem ser consumer-owned e confiáveis.
Setters parametrizados LOCAL usam a mesma conexão/tx e verificam ACK exato; erro
parcial não libera callback. Reuse saudável no mesmo PID, LOCAL/ROLLBACK no mesmo
backend e erro/discard com PID substituto são provas distintas, não intercambiáveis.

Erros próprios contextuais usam mensagens estáticas sem valores. Falha do
authorizer contextual vira `CONTEXT_AUTHORIZATION_FAILED`, não cause bruto; o
legado preserva a identidade da rejeição que já fazia parte do contrato. Erros
de aplicação/pg/cleanup continuam privados, não payload seguro. Códigos lifecycle
`TENANT_*` são históricos compartilhados e não inventam tenant no modo contextual.

No doctor, eligibility/dependências/builtins/tipos/roles precisam ser conhecidos
**antes de deparse**. Build desconhecido→unsupported, metadata insuficiente→
inconclusive, drift demonstrado→finding. SQL custom, OR, subquery, permissão extra
ou allOf fora do subset não são aceitos por normalização ou inferência semântica.
Inventário protegido sujeito-only nunca vira shared para esconder lacuna.

- A aplicação autentica o principal e verifica sua permissão para o tenant.
  Header, claim, subdomínio ou mensagem são alegações, não autorização.
- O authorizer resolve a identidade canônica antes de adquirir a conexão. Ausência,
  rejeição ou contexto inválido não permitem executar o callback tenant-scoped.
- `AsyncLocalStorage` transporta contexto; não aplica RLS nem protege cache,
  mensagens, logs ou índices externos ao PostgreSQL.
- O AuthGuard/membership do exemplo HTTP é **demonstração**, não autenticação de
  produção. Não há extração transparente universal ou bypass administrativo público.

## Transação e PostgreSQL

O executor adquire um PoolClient do Pool dedicado da aplicação. Lifecycle é próprio,
via `pg`; queries Drizzle usam `tx.db` na mesma conexão. O tenant é configurado por
`set_config(settingKey, tenantId, true)` parametrizado, limitado à transação.
O preflight recusa contexto SQL pré-existente não vazio; não promete sanear um Pool
contaminado nem depende de variável persistente de sessão.

Para que RLS seja barreira efetiva, a aplicação precisa provisionar policies,
grants e roles corretos. A role runtime não deve ser superuser nem ter BYPASSRLS;
ownership e `FORCE ROW LEVEL SECURITY` exigem atenção. Separe migrations/admin da
execução. O `doctor` observa conformidade do catálogo, não demonstra isolamento por
si só e não corrige policies automaticamente.

Writes devem usar tenant explícito autorizado; RLS e constraints precisam proteger
inserts/updates/upserts. Não há promessa de injeção automática de tenant em todas as
queries. RLS tampouco protege automaticamente TRUNCATE, unicidade global, integridade
referencial, recursos externos ao banco ou privilégios administrativos.

## Código confiável, nesting e falhas

- Callbacks são código confiável e devem aguardar queries e children. O query view
  não é sandbox SQL: comandos hostis podem alterar GUC ou lifecycle.
- `tx.transaction` cria savepoints próprios seriais. O getter `tx.db` e os métodos
  próprios recusam contexto fechado/suspenso, mas DB/builders/prepared handles já
  obtidos **não são revogados**.
- O executor drena callbacks/descendants gerenciados antes de finalizar o client.
  Erros primários e secundários de lifecycle/release/cleanup são preservados;
  AggregateError externo é opaco, sem promessa de payload seguro para serialização.
- COMMIT rejeitado deixa resultado incerto. Não há retry/replay nem garantia de
  que um rollback posterior desfez um commit possivelmente executado.
- HTTP abort e sinais não garantem cancelamento SQL. As provas de sinais011
  observaram COMMIT real e drain/cleanup, não cancelamento da query.
- A aplicação é dona do Pool e de seu shutdown. A biblioteca não chama `pool.end()`.

## Privacidade e isolamento fora do banco

Erros pg/usuário podem carregar SQL, parâmetros, rows e credenciais. Não serialize
causas brutas para HTTP, logs ou telemetria. A fronteira SafeErrors do exemplo não
substitui uma política de privacidade para providers, processos e instrumentação.
O [registro Nest018](decisions/0011-private-nest-registration.md) mantém a capacidade
de binding fora do DI e tolera proxies de forwarding sem alteração semântica, não
instrumentadores hostis que substituam o grafo, coletem capacidades ou omitam hooks.
Markers primitivos discriminam registros; não são credenciais de autorização.
Na019 os métodos instrumentáveis são accessors próprios sem setter que devolvem
funções estáveis em closure. Objetos frozen, capacidade fora do DI e gates de
lifecycle permanecem; o wrapper não ganha direito de emitir/bindar novamente.
[QA real Observe/Askawai](qa/019-observe-method-accessors.md) cobre o artefato019,
sem prometer segurança contra instrumentador hostil ou qualquer implementação Proxy.
Cache compartilhado pode contornar o banco; não anunciar cache tenant-aware sem
mecanismo e testes próprios. Filas/RPC/transports não recebem isolamento por inércia.

## Evidência aceita e pendências

Adendo de autoria I2/017: o relatório instalado acrescenta `fixtureResources`
com slots separados legacy/context/CLI negativos, IDs observados de container e
network, run ID público da fixture e binding da invocação. O ID público de dados
não é o token privado de ownership. Remoção continua exclusivamente no helper
fechado, que confere seus IDs/labels privados; metadata do relatório não autoriza
deletes. Só depois de cleanup bem-sucedido são observados ownershipChecked e
ausência por recurso. Aggregate `fixtureRemoved:true` não substitui a lista nem
prova limpeza do contexto por si só. Validador recusa IDs duplicados, binding
alheio, ausência não observada ou recurso contextual omitido numa entrega pronta.
O estado AUTHORED_PENDING_QA descreve somente a autoria I2 histórica. Posteriormente,
a QA014 observou os88 casos instalados e seus recursos/cleanup reais; a r2 acima
acrescenta uma fixture externa identificada por OID/owner/marker, com DB/role/sessões
observados ausentes. Metadata pública continua sem autorizar adoção ou delete.

- [011 / QA-B](qa/011-pg-owned-availability-signals-validation.md): SQL21 IDs/47
  markers, handoff MAX1/MAX2, dez cenários nativos e quatro perfis de
  disponibilidade/sinais. Aprovação delimitada das fixtures PostgreSQL reais.
- [012 / QA-C](qa/012-integrated-nest-review.md): DI29 e HTTP26, com auth/membership,
  spoofing, erros e cleanup no recorte documentado; não pacote instalado.
- [013 / CLI](qa/013-cli-final-review.md): inventário e doctor read-only no contrato
  mínimo; observação de catálogo não equivale a executar uma contraprova RLS.
- [014](stories/014-local-package-candidate.md): build/exports/tgz,88 casos instalados,
  exemplo e quatro audits validados no mesmo digest. Tipos conservam os quatro
  TS2420 admitidos pelo ADR0010, não TSC/G5 strict PASS. O aceite não é herdado
  por outro artefato nem por versões/builds não testados.

Essas evidências não comprovam paridade total com a referência, todas as versões de
PostgreSQL/Nest, PgBouncer, outros drivers/runtimes ou segurança contra código hostil.
Veja [compatibilidade](compatibility.md) e [arquitetura](architecture.md).
