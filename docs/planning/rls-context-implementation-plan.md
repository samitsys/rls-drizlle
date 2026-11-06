# Plano — Contexto RLS multidimensional

Data: **05/11/2026**. Estado: **PROPOSTA_DOCUMENTADA — NÃO IMPLEMENTADA**.

Revisão independente: **PASS_DOCUMENTARY_ONLY**, sem findings. Aprovação apenas
da consistência deste plano; contratos finais e implementação não estão aprovados.

Autorização: o usuário confirmou o entendimento e pediu criar o plano.
Não autoriza implementação, alteração de contratos, execução SQL ou publicação.

## 1. Objetivo, requisitos e baseline

Evoluir a biblioteca para transportar **n dimensões autorizadas e tipadas** até o
PostgreSQL, com configuração por aplicação e perfis de operação. Não embutir
organização, usuário ou conta como regras do núcleo. “n” significa configurável
dentro de limites explícitos, não tamanho ilimitado nem suporte a qualquer tipo.

O usuário confirmou: operações por principal sem tenant artificial são válidas;
o runtime deve ser configurável, mas o doctor não será um verificador universal de
SQL. Os exemplos de domínio abaixo são requisitos de uso, não nomes públicos
obrigatórios da API.

| ID | Requisito confirmado | Entrega |
| --- | --- | --- |
| R1 | Valores efetivos exclusivamente do authorizer; alegações do cliente não são autoridade | F1/F3 |
| R2 | Múltiplos GUCs parametrizados LOCAL na mesma transação/conexão; nenhuma query protegida antes do setup completo | F1/F3 |
| R3 | Ausência requerida, formato inválido e contexto preexistente impedem execução; rollback, concorrência e pool reuse comprovados | F1/F3 |
| R4 | Identidade por `app.user_id uuid` sem tenant obrigatório | F1 |
| R5 | `app.account_scope uuid[]`; vazio distinto de ausente e negação explícita quando requerido | F3 |
| R6 | Doctor: lane Debian/gnu real e captura `organization_id`, sem afrouxar reconhecimento | F1 |
| R7 | Inventário com múltiplos bindings, tabelas protegidas sem tenant e condições compostas reconhecíveis | F3 |
| R8 | Sem aprovação por silêncio, `unsupported`, `inconclusive` ou declaração do inventário | Todas |
| R9 | Preservar caso legado de tenant único e inferência Drizzle, com migração explícita | Todas |

`docs/architecture/rls-drizzle-context-spec.md`, citado na solicitação original,
**não existe neste checkout**. A fonte de R1–R9 é o texto do usuário e a confirmação
nesta conversa. Reconciliar esse arquivo se ele for fornecido; não presumir seu
conteúdo, fases de negócio, schema ou validação externa.

Baseline inspecionada:

- [Story 011](../stories/011-tenant-sql-executor.md),
  [012](../stories/012-nest-http-integration.md) e
  [013](../stories/013-readonly-inventory-doctor.md): **Done**;
  [014](../stories/014-local-package-candidate.md): **InProgress** nesta leitura.
- `src/contracts.ts` e `src/context/tenant-scope.ts`: resolução/metadata singulares,
  exigindo `tenantId`. Paths de source neste plano são relativos a
  `packages/tenancy/`, salvo indicação contrária.
- `src/drizzle/{contracts,executor}.ts`: um `settingKey`, preflight e setter
  singulares. `src/nest/module.ts` captura os mesmos campos explicitamente.
- `src/cli/inventory.ts`: `InventoryV1` com chave/tipo globais e `tenant|shared`.
- `src/cli/policy-profile.ts`: build Alpine/musl exato, três capturas fechadas e
  igualdade de expressão em bytes; `tenantColumn` é declarado, mas isso não gera
  evidência para qualquer nome de coluna.
- README/arquitetura preservam introduções históricas; não usá-las para negar a
  existência do executor atual. Não reabrir a investigação de rollback da011.

## 2. Alternativas e registro de decisões propostas

| Alternativa | Consequência | Disposição neste plano |
| --- | --- | --- |
| Fixar três GUCs e scopes tenant/principal/account | Menor entrega imediata, mas cada domínio novo altera o núcleo e a taxonomia | Não recomendada |
| Esquema tipado configurável + perfis de execução + perfis doctor fechados | Extensão por configuração; exige contratos de presença, tipos e limites | **Recomendada pelo Architect** |
| Engine universal de autorização/SQL ou plugins executáveis | Superfície ampla, mais manutenção e equivalência sem prova | Fora do escopo |

| Decisão proposta | Justificativa / alternativa não escolhida |
| --- | --- |
| Um único núcleo transacional, com adaptação explícita do caso legado | Evita dois executores com regras de segurança divergentes |
| Dimensões/GUCs/tipos/perfis definidos no bootstrap | Cliente não pode escolher chave, tipo, exigências ou relaxar política por operação |
| `text`/`uuid` em F1 e `uuid[]` em F3 | Cobre o requisito sem codecs/plugins/tipos arbitrários |
| V2 explícito para novo inventário | Evita reinterpretar silenciosamente `InventoryV1` |
| Uma categoria de tabela protegida, com bindings e predicados | `principal` e `tenant` são usos, não uma taxonomia crescente de entidades |
| Doctor extensível por capacidades comprovadas, não por aceitação arbitrária de SQL | Preserva guards, capturas, dependências e contraprovas |

O entendimento funcional está confirmado; **assinaturas públicas, nomes e decisões
estruturais permanecem propostas**, a congelar em desenho/ADR antes de código.
Não se cria ADR nem se declara aprovação de arquitetura ou qualidade nesta autoria.

## 3. Contrato conceitual do runtime

### 3.1 Configuração e autorização

O bootstrap declara dimensões com nome lógico, GUC, tipo e limites. Cada perfil de
execução declara dimensões permitidas/requeridas e o tratamento de conjuntos vazios.
Chaves duplicadas, referências desconhecidas e combinações ambíguas falham no
bootstrap. Reutilizar a gramática conservadora de GUC e parâmetros SQL existentes.

A aplicação vincula a operação ao perfil configurado. Se a API permitir selecionar
um identificador de perfil, o authorizer também deve autorizar esse perfil. Não
confiar em seleção vinda de header/payload para trocar um perfil composto por outro
menos restritivo. Não inferir perfil da presença de campos retornados.

O authorizer recebe principal e alegações explícitas, e devolve resolução canônica
ou negação. A biblioteca valida integralmente essa resolução antes de acquire, sem
mesclar automaticamente valores com a entrada original. Capturar campos uma vez,
copiar coleções e congelar o snapshot próprio; não congelar objetos do consumidor.
Metadata tipada do callback contém a resolução capturada, sem tokens/principal
completo. Preservar inferência das dimensões e do Drizzle, sem `any` substitutivo.

| Exemplo de perfil de uso | Dimensões requeridas | Não implica |
| --- | --- | --- |
| Organização | Identificador de organização | Acesso a todas as contas por default |
| Identidade | Identificador do sujeito | Tenant fictício ou acesso administrativo |
| Organização + contas | Organização e conjunto autorizado não vazio | Conjunto global de contas reutilizável em qualquer organização |
| Perfil que também depende do sujeito | As dimensões acima e sujeito, conforme contrato | Sujeito opcional inferido do request |

O authorizer deve resolver relações entre dimensões: contas autorizadas **naquela
organização e operação**, não um produto cartesiano de permissões independentes.
RLS não autentica o principal nem prova a correção desse authorizer.

### 3.2 Presença e vazio

| Estado | Comportamento planejado |
| --- | --- |
| Dimensão requerida ausente/null | Negar antes de acquire e callback |
| Valor/tipo/formato/limite inválido | Rejeitar antes de acquire; sem coerção/trim/fallback |
| Conjunto autorizado vazio em perfil que depende dele | Negar explicitamente antes de acquire, com motivo estável e sem ecoar valores |
| Conjunto vazio em perfil independente dele | Pode ser aceito somente se declarado; nunca wildcard nem elevação de privilégio |
| Dimensão opcional omitida | Nenhum valor herdado do caller/pool; chave continua incluída no preflight |
| Campo desconhecido ou fora do perfil | Rejeitar; não transportar silenciosamente para o banco |

O nome/código exato do motivo de conjunto vazio será congelado em F0. Não fazer
`[]` virar negação apenas porque uma query particular usa `ANY`. Mesmo aceito num
perfil independente, `{}` serializado continua sendo **valor de conjunto vazio**,
não ausência. A policy correspondente também precisa ter comportamento de negação
comprovado para contexto ausente/vazio; o doctor não valida o authorizer.

### 3.3 Sequência de execução

1. Validar operação, reentrada, perfil configurado e input de autorização.
2. Executar authorizer no frame privado; capturar/copiar resolução uma única vez.
3. Validar tipos, presença, cardinalidade, bytes e semântica de vazio.
4. Adquirir um `PoolClient` dedicado e iniciar lifecycle **pg-owned**.
5. Executar preflight de **todas as chaves geridas pela instância**, inclusive as
   omitidas/opcionais/não usadas pelo perfil. Concluir todo o preflight antes do
   primeiro setter. A regra de vazio legado deve ser caracterizada e preservada;
   valor significativo preexistente, inclusive `{}`, recusa a operação.
6. Aplicar os valores resolvidos via `set_config(key, valor, true)` parametrizado
   no mesmo client/transação. Conferir acknowledgements/retornos de todos.
7. Somente após setup completo executar callback com `tx.db` e metadata tipados.
8. Commit/rollback e release/discard, conservando primário e secundários reais.

Não usar `RESET` para sanear e continuar: LOCAL não remove contexto persistente
anterior. Falha no segundo/último setter nunca chama callback e exige rollback e
cleanup. Savepoints herdam o snapshot e não autorizam troca de principal, perfil
ou dimensões. Preservar reentrada, ALS fechado, nesting serial, release-once e
COMMIT incerto do [ADR0008](../decisions/0008-pg-owned-transactions.md).

Nenhuma proteção universal de handles/builders retidos ou SQL hostil é prometida.
O callback é código confiável. Pool dedicado, namespaces coordenados e ausência de
acesso direto às tabelas protegidas fora da API continuam requisitos operacionais.
O preflight só conhece chaves registradas, não todos os GUCs possíveis do servidor.

## 4. Inventário e doctor

### 4.1 F1: extensão mínima sem reescrever o inventário

1. Identificar versão/build/arquitetura/locale reais do alvo Debian/gnu; não supor
   que o texto informado basta para aprovar outra identidade.
2. Capturar em fixtures próprias, em duas sessões independentes, as identidades e
   expressões da igualdade simples por `organization_id`, com chave/tipo reais.
3. Acrescentar somente variantes comprovadas e suas contraprovas. Não remover o
   guard de build, substituir por wildcard ou gerar expected da expressão recebida.
4. Preservar identidade dos built-ins, tipos, collation e dependências observadas.
   Guards de metadata/identidade precisam preceder o deparse em `src/cli/catalog.ts`.

Isso pode reconhecer tabelas organizacionais do Control Plane representáveis no
V1. **Não promete verificação completa da classe Identidade em F1.** Seu runtime
principal-only é entrega bloqueadora F1; seu inventário/reconhecimento completo
fica em F3. Enquanto isso, registrar a lacuna externamente e anexar o resultado
informativo real: nunca rotular essas tabelas como `shared`, ocultá-las do universo
para emitir aprovação global ou considerar o diagnóstico como liberação RLS-ADM-001
integral. Catálogo lido não equivale a contrato completo reconhecido.

### 4.2 F3: inventário V2 e predicados restritos

Modelo proposto, **não formato JSON/API já congelados**:

- Registro versionado de dimensões, GUCs e tipos; bindings por tabela identificam
  quais dimensões/colunas o contrato consome.
- Uma categoria de tabela protegida (`protected` ou `contextual`, escolher um nome
  em F0), distinta de `shared` com justificativa. Sujeito/tenant não exigem enums
  por entidade; a classe Identidade é uma tabela protegida comum sem coluna tenant.
- Colunas físicas, tipos, NOT NULL/FORCE, roles e comandos esperados explícitos.
- Predicados candidatos: `eq(coluna, dimensão)`, `memberOf(coluna, conjunto)` e
  `allOf(predicados)`. Cobrir `USING` e `WITH CHECK` explicitamente.
- Tipos, profundidade, quantidade de bindings/termos e tamanho são limitados.
  Rejeitar duplicatas, referências inexistentes e tipos incompatíveis.
- JSON continua não executável; sem TS/config importado, snippets SQL, callbacks,
  verificadores/plugins ou manifest externo que se autodeclare prova confiável.

Manter V1 com suas regras e parser estritos; adaptar sua representação interna sem
mudar significado. V2 não é detectado por tentativa e não altera o contrato de
saída/exit codes silenciosamente; versionar saída se a evolução exigir.

### 4.3 Reconhecimento e resultados

O vocabulário declarativo descreve intenção; não prova a expressão real. Renderer
de slots é separado do matcher e só recebe suporte após captura/escaping e
contraprovas próprios. Não analisar SQL arbitrário por regex, remover casts ou
parentheses, reordenar booleanos nem alegar equivalência semântica universal.

Cada perfil reconhecível exige versão/ambiente, built-ins/operadores/tipos/collation,
dependências e expressões observadas. O multiconjunto de dependências da igualdade
atual **não é transferível** à conjunção ou ao `ANY`. Não executar funções de policy
ou probes de dados dentro do doctor. Preservar sessão read-only, login próprio e
allowlist de consultas do [desenho013](../implementation/013-doctor-profile-design.md).

`OR`, subqueries e funções custom ficam fora do subset; funções built-in que
compõem os templates suportados precisam ser enumeradas/verificadas. Decomposição
em várias policies ou por comando só recebe suporte com desenho e provas próprios.
Policies permissive extras não são ignoradas; preservar checks de role/grants,
ownership, memberships, FORCE e capacidade TRUNCATE fora da barreira RLS.

- `finding`: divergência concreta comprovada; não afirmar automaticamente vazamento.
- `unsupported`/`inconclusive`: capacidade não suportada/evidência insuficiente;
  nunca aprovação. Findings coexistem com lacunas de cobertura.
- `conformant`: somente checks anunciados completos no universo declarado; não
  certificação do authorizer, do runtime ou de isolamento geral.
- Exits atuais: 0 conformant, 1 findings, 2 usage, 3 execution-error,
  4 unsupported/inconclusive, 5 cancelled. Cleanup falho impede sucesso.

## 5. Fases, dependências e critérios de aceite

Os IDs U0–U7 abaixo são **unidades candidatas deste plano**, não stories criadas,
nem os IDs Uxx do planejamento histórico. F1/F3 referem-se às prioridades do relato
do usuário; não se inventa F2 ou cronograma da aplicação consumidora.

| Unidade | Dependência | Entrega e critério de saída | Owner futuro |
| --- | --- | --- | --- |
| U0 — contrato e desenho | Este plano + reconciliação do baseline | Desenho/ADR de contexto, perfis, migração, vazio, limites, erros e inventário; assinaturas propostas e aceites revisados antes de código | Architect; decisão humana; SM/PO depois |
| U1 — runtime escalar F1 | U0 | Tenant legado e principal-only sem tenant; N dimensões escalares configuradas; validação antes de acquire; preflight completo e setup parcial seguros | Dev; QA independente |
| U2 — Nest/HTTP F1 | U1 | Configuração sync/async, inferência, providers, principal autenticado e resolução canônica; nenhuma seleção permissiva pelo cliente | Dev; QA independente |
| U3 — doctor mínimo F1 | U0 + lane de ambiente confirmada | Debian/gnu e igualdade `organization_id` somente nas variantes comprovadas; negativos não viram conformant; lacuna de Identidade explícita | Dev + suporte de fixtures; QA |
| U4 — evidência instalada F1 | U1/U2/U3 congelados + ownership014 reconciliado | Mesmo tarball/digest em tipos, DI, HTTP/SQL, CLI e exemplos F1; docs distinguem capacidade implementada e cobertura doctor pendente | Integrador/consumer; QA |
| U5 — conjuntos F3 | U1/U2 e desenho de `uuid[]` congelado | Codec limitado de UUID[], vazio explícito, contas vinculadas à organização/operação, falhas parciais e concorrência comprovadas | Dev; QA |
| U6 — inventário/doctor F3 | U0, contratos U5 e capturas próprias | V2, identidade protegida, múltiplos bindings e `eq/memberOf/allOf`; guards prévios ao deparse e contraprovas para cada perfil | Dev + fixtures; QA |
| U7 — evidência instalada F3 | U5/U6 congelados | Mesmo novo tarball/digest nas lanes instaladas; regressão F1; documentação completa do recorte e limites | Integrador/consumer; QA |

```text
                   ┌─ U1 runtime ─ U2 Nest ─┐
U0 desenho ────────┤                        ├─ U4 evidência F1
                   └─ U3 doctor mínimo ────┘

U1/U2 + desenho conjuntos ─ U5 runtime F3 ─┐
U0 + contratos U5 + capturas ─ U6 doctor ──┴─ U7 evidência F3
```

U3 pode ser desenvolvido em paralelo a U1/U2 em arquivos disjuntos. U6 pode ter
autoria após contratos congelados de U5, sem esperar sua execução final. Não
despachar F3 automaticamente com a entrega F1; alinhar prioridade/autorização.
Não é necessário esperar a 014 concluir para escrever o desenho; alterações de
source/exports/consumidor e evidência instalada exigem transferência de ownership
e snapshot estável, sem interferir no candidato em andamento.

### 5.1 Arquivos e ownership previstos

| Área | Targets candidatos, não autorização de escrita atual |
| --- | --- |
| Core e contratos | `src/contracts.ts`, `src/context/tenant-scope.ts`, `src/errors.ts`, barrels públicos se necessário |
| Executor | `src/drizzle/{contracts,executor,transaction,lease,index}.ts`; preservar lifecycle, alterar somente onde a captura/setup exigirem |
| Nest | `src/nest/` e testes correspondentes; validação não pode descartar dimensões novas |
| Doctor | `src/cli/{inventory,catalog,policy-profile,doctor,output}.ts` e demais parsers/output somente com impacto identificado |
| Provas | `tests/`, `tests/fixtures/`, `tests/support/`; reusar harness/oracles e estendê-los por ownership fechado |
| Artefato e exemplo | consumers instalados, `examples/`, manifests/exports/scripts somente pelo integrador designado |
| Documentação | Futuro desenho/ADR, `docs/planning/cli-contract.md`, README, arquitetura, segurança/compatibilidade e stories futuras |

SM/PO devem converter as unidades em stories com AC, File List exata, dependências
e transições `Draft → Ready → InProgress → Review → Done`. Não reservar numeração
nem marcar implementação/AC concluídos neste plano. Cada despacho futuro deve
delimitar paths, comandos, saída e parada. Um único escritor por path/registro;
outputs/gates compartilhados serializados, sem autoaprovação pelo autor.

## 6. Matriz mínima de validação

| Frente | Casos obrigatórios e evidência |
| --- | --- |
| Configuração/tipos | GUC/dimensão duplicados, nomes inválidos, referências desconhecidas, perfis ambíguos, mutation de config e arrays após captura; positivos/negativos de inferência sem `any` |
| Autorização | Principal ausente, spoofing de sujeito/tenant/contas, perfil menos restritivo, recusa/rejeição/retorno inválido do authorizer, operação identity-only e cross-org membership |
| Presença/vazio | Ausente/null/UUID inválido, item inválido de array, cardinalidade/bytes excedidos, vazio dependente negado antes de acquire, vazio independente explícito sem ampliar acesso |
| Setup | Preflight em TODAS as chaves, inclusive omitidas/opcionais; uma chave residual bloqueia; falha no segundo/último setter e retorno SQL divergente; zero callback em setup incompleto |
| RLS real | Role efetiva sem privilégios elevados, A/B de tenant/sujeito/conta, CRUD e upsert, mudança de colunas protegidas, SQL bruto, prepared e relações através do mesmo tx |
| Transação | Commit, rollback root/savepoint, recuperação de nested quando permitida, nenhuma troca de snapshot, primário + falhas de rollback/release, COMMIT incerto e contexto fechado |
| Pool/concorrência | `max:1` com identificação de backend antes/depois para provar reuse saudável; rollback com contexto limpo; descarte/replacement comprovado em lane separada; concorrência max>1 sem cruzamento de dimensões |
| Doctor positivo | Capturas independentes dos perfis suportados, inventário V1/V2, bindings por tabela, identidade sem coluna tenant, conjunção e membership, login/runtime real e queries read-only fechadas |
| Doctor negativo | Coluna/GUC/tipo trocados, USING/WITH CHECK divergentes, `OR true`, permissive extra, shadows/casts/collations, dependências/build desconhecidos, metadata negada, ownership/memberships/grants/TRUNCATE |
| Inventário/CLI | Versão/campo/duplicata/referência incompatível, expressão desconhecida, profundidade/tamanho, identidade como shared não contorna verificação; stdout/JSON/exit e cancelamento/cleanup preservados |
| Distribuição | Build/declarations/exports e mesmo `.tgz`/digest em consumer externo real, não import de source/workspace; inferência, DI, HTTP, SQL, CLI e exemplos do incremento |
| Privacidade/recursos | Canários de principal/valores/conjuntos/SQL/DSN em erros e logs; cleanup no mesmo run e ausência de recursos comprovada por IDs owned |

Na API, ausência requerida deve rejeitar antes de acquire; na policy isolada, provar
ausência de acesso/escrita indevida, não exigir que todo SELECT lance erro. UPDATE
que afeta zero linhas não equivale a autorização de escrita. Testes de rollback
precisam distinguir a política atual de descarte do teste deliberado de LOCAL no
mesmo backend: replacement de conexão não prova limpeza por rollback.

Os resultados antigos de tenant único são regressão reaproveitável, **não cobertura
das dimensões novas**. Nenhum suporte a prepared/relações/transporte é anunciado só
pela presença da API; exige lane positiva/negativa correspondente no recorte novo.

### 6.1 Gates futuros, sem execução nesta preparação

QA independente executa uma vez por freeze de código: `npm run lint`,
`npm run typecheck`, `npm test`, `npm run build`, e lanes afetadas já existentes
(`test:sql`, `test:http`, `test:doctor`, `test:consumer`, `test:example`). Selecionar
matriz por incremento/impacto sem duplicar gates comuns. Novas execuções só por
finding ou mudança relevante. Reusar logs brutos corrigindo coletores, sem replay
desnecessário. Falha de infraestrutura/recurso ausente não é skip verde.

Preservar Node **26.13.0**, Drizzle **1.0.0-rc.5 exato**, dependências pinadas e
`strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`. O typecheck
nativo permanece não zero sob as **sete tuplas exatas** autorizadas nos ADRs
[0005](../decisions/0005-g3-known-types-waiver.md)/
[0007](../decisions/0007-g3-four-ts2420-waiver.md); isso não é tsc PASS. Novos
diagnósticos bloqueiam. Emissão só pelo pipeline do
[ADR0006](../decisions/0006-waiver-aware-artifact-emission.md). **G4/G5 sem waiver**;
lane focal pg-only do doctor continua exigindo tsc nativo0/zero diagnósticos.

## 7. NFRs, limites e riscos a fechar em U0

| Tema | Premissa / decisão necessária antes de implementação |
| --- | --- |
| Performance | Sem SLO informado. Medir overhead por quantidade de dimensões e cardinalidade, separando autorização/acquire/preflight/setup/work/cleanup; comparar cenários equivalentes sem promessa de ganho |
| Escala | Sem volume conhecido. Definir limites concretos de dimensões, bytes por valor/resolução, itens UUID[], bindings/termos/profundidade; testar limite e limite+1. Não aceitar ilimitado por default |
| Confiabilidade | Sem fallback, retry/replay automático ou sucesso parcial. Preservar lifecycle pg-owned; cancelamento HTTP não significa cancelamento SQL |
| Segurança/privacidade | Principal e autorização externos; snapshot copiado, erro estável sem valores privados, roles segregadas, namespace/pool dedicados. GUC é texto PostgreSQL: tipo/codec pertence ao contrato da lib/policy |
| Revogação/TOCTOU | Snapshot evita mutação local, não garante membership vigente após await/acquire. Documentar janela/semântica e responsabilidade de revalidação do consumidor; sem cache de autorização implícito |
| Manutenção | Núcleo sem dependências pesadas novas; cada capacidade doctor tem ambientes/capturas/contraprovas e owner; crescimento por necessidade comprovada, não enum de entidades |
| Migração | Decidir nomes/assinaturas/generics e versão V2 exata; configuração legada e nova mutuamente exclusivas; adaptar tenant único ao mesmo núcleo sem defaults permissivos |
| Schema consumidor | Policies/constraints/defaults/migrations pertencem ao consumidor. A lib não injeta campos, não substitui FK/unique compostas nem verifica automaticamente segurança fora do banco |

Essas decisões pendentes não impedem produzir o plano, mas impedem tratar suas
assinaturas/limites como contrato implementável já congelado. Não há prazo ou
estimativa numérica sem sizing após U0.

## 8. Não objetivos e conclusão operacional

- Não criar engine de autenticação/autorização, templates de domínio obrigatórios,
  bypass, admin cross-tenant implícito ou setter público de contexto.
- Não executar migrations ou alterações em banco existente; futuro teste usa só
  recursos descartáveis owned, com cleanup verificável.
- Não implementar parser/verificador universal de SQL, aprovação por strings
  fornecidas pelo operador, plugins executáveis ou equivalência arbitrária.
- Não prometer proteção de cache/filas/busca, TRUNCATE, handles retidos ou código
  SQL hostil; nenhum suporte novo a drivers/poolers/transporte é presumido.
- Não publicar, fazer push/PR ou modificar a integração014 nesta preparação.

**Próxima ação proposta:** detalhar U0 e congelar desenho/ADR de contrato genérico;
depois SM/PO preparam stories e o coordenador solicita/recebe autorização de
implementação. F1 entrega identidade e doctor organizacional mínimo sem esperar
conjuntos; F3 entrega conjuntos e verificação de contexto composto/identidade.
Até cada capacidade ter prova, o diagnóstico é informativo e a lacuna é explícita.

## 9. Registro desta preparação

Registro exclusivo do coordenador, restrito a este plano; não modifica o registro
de execução da integração em andamento.

| Execução | Responsável | Motivo | Estado |
| --- | --- | --- | --- |
| P1 | Coordenador | Reconciliar requisitos confirmados, memória, contratos e ownership | Concluída; somente leitura |
| P2 | Architect, chamada manual única | Propor evolução genérica de contexto/inventário e sequência F1/F3, sem código | Concluída; sessão `ses_e52a11adbffeGoKj6Mf8OOWtk0`, retorno textual sem escrita |
| P3 | Coordenador | Consolidar o parecer e os requisitos no plano, sem aceitar decisões como implementadas | Concluída; único arquivo deste plano |
| P4 | QA documental independente, chamada manual única | Revisar segurança, prioridades, migração e limites do plano antes de entregá-lo | Concluída; `PASS_DOCUMENTARY_ONLY`, sem findings; sessão `ses_e529b7789fferykCWthV321Mwd` |

Baseline observada: stories 011/012/013 Done; 014 InProgress. O registro
`.aiox/integrated-execution.json` contém também despachos históricos, que não são
autorização para reabrir frentes. Não editar fontes, manifests, testes, fixtures,
documentos de integração ou seus registros nesta preparação.

Gate de baseline reaproveitado, não reexecutado nem transferido às novas
capacidades: [QA-C012](../qa/012-integrated-nest-review.md), JSON SHA-256
`907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf`.
Registro012: lint0, suite530/530 e HTTP26 no freeze aprovado; G3 native1/exatas7,
não tsc PASS. Não se afirma que esse seja o último gate de outra sessão em escrita.

Falhas próprias de coleta, sem findings de produto e sem reexecução de testes:
`/Users/satanare/RTK.md` ausente (também observado independentemente pelo Architect)
e tentativa de ler um nome inexistente de relatório012, corrigida usando a fonte
canônica indicada pela story. Nenhuma repetição de agente até esta consolidação;
zero testes/SQL/build/install. Nenhum recurso de teste criado ou cleanup pendente.

P4 leu o plano integral e contratos de apoio, conferiu os dez links locais por
script read-only e não executou gates/runtime. Limite do parecer: consistência
documental, sem aprovar contratos finais/arquitetura implementada/isolamento,
performance ou compatibilidade, nem reconferir o digest do gate histórico.
Após o parecer, o coordenador atualizou apenas este registro e a indicação de
revisão no cabeçalho; nenhuma alteração semântica ou nova rodada foi necessária.

Memória consultada: sim — discussão anterior sobre RLS composto, entendimento
confirmado nesta conversa e atividade recente da integração. Evidência histórica
não substitui os contratos atuais nem autoriza execução.
