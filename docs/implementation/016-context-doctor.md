# Implementação016 — D1: InventoryV2 e doctor conservador

Data: **05/11/2026**. Estado: **D1_SOURCE_AUTHORED_PENDING_INDEPENDENT_VALIDATION**.
Story016 permanece InProgress. Este relatório não é aceite de AC, QA, suporte novo,
tsc PASS ou evidência de PostgreSQL. ADR0009/desenho015 permaneceram intactos.

## Escopo entregue nesta execução

- Parser JSON V2 separado: campos exatos, discriminação explícita por version,
  scanner iterativo de duplicatas incluindo aliases escapados, budgets UTF-8,
  nomes físicos, referências/tipos de dimensões e bindings, predicados ordenados
  e ocorrência única de cada binding em cada cláusula. Snapshots próprios frozen.
  `parseInventoryJson` e `inventory.ts` V1 não foram editados.
- `protected` não exige dimensão tenant. `shared` continua separado e justificado.
  `allOf` de 2–16 folhas é intenção válida; nested allOf é recusado. O matcher
  inicial limita a 1–3 folhas, sem converter intenção em suporte observado.
- Overloads de `runDoctor` e `catalogPolicies` aceitam V1/V2. V2 percorre todos os
  bindings, não lê `tenantColumn`/`requireNotNull` de uma tabela contextual e não
  fabrica tenant. Login, conexão, snapshot, ownership/memberships, schemas,
  grants CRUD/TRUNCATE, RLS/FORCE, NOT NULL, shared e universo não classificado
  usam o mesmo fluxo comum. Cleanup/cancelamento e precedência não foram trocados.
- Metadata contextual vem somente de consultas fixas a pg_catalog, na mesma
  transação READ ONLY/repeatable read/search_path pg_catalog. Dados incluem locale,
  tipos e typelem/array/base/input/output/receive/send de bool/text/uuid/uuid[],
  identidades de funções necessárias e casts entre esses tipos. Ler pg_cast vazio
  é diferente de inventar edges: PostgreSQL também tem casts I/O genéricos.
  Não há consulta de negócio, execução de policy/função custom, DDL, admin, eval,
  SQL do inventário ou configuração TS carregada pelo CLI.
- Eligibility contextual inspeciona shape/role/command/permissive/cláusulas,
  metadata de cada binding e dependências antes de deparse. O hook futuro compara
  identidade exata e multiconjunto capturado instanciado por relationOid/attnums,
  nunca contagem inferida da igualdade013. Matcher separado compara bytes exatos
  USING e WITH CHECK; não normaliza SQL nem usa regex de equivalência.
- Renderer separado implementa somente a gramática de slots do desenho: classes
  físicas bare/quoted delimitadas e literal GUC escapado separadamente. Essas
  funções puras não afirmam que tais classes já foram provadas por captura; seus
  resultados não habilitam um template por conta própria.
- CLI seleciona schemaVersion2/check `inventory-v2` somente após V2 válido.
  Erros anteriores ficam schema1. V1 mantém projeção/enum/summary/exit históricos;
  `reportVersion?: 1|2` é interno, não flag nova. Nenhum binding, expressão SQL,
  metadata bruta, DSN ou valor de contexto é serializado no relatório.

## Estado de evidência: deliberadamente incompleto

Os registries privados `contextIdentityObservations` (policy-identities.ts) e
`observations` (policy-template.ts) estão **vazios**, não preenchidos com dados
fake nem com expected deparse presumido. Não há loader de capturas externas,
registro por usuário, wildcard de distro/build ou equivalência algébrica.

Um caso V2 bem formado/estruturalmente elegível, com metadata completa, retorna
**inconclusive / POLICY_OBSERVATION_MISSING**, sem `pg_get_expr`. Ausência de
identity retorna POLICY_IDENTITIES_MISSING. allOf4–16 e slots fora da gramática
ficam unsupported. Findings concretos de policy ausente/role/command/cláusulas ou
extra permissive continuam possíveis antes de reconhecimento. Findings têm
precedência sobre unsupported, que têm precedência sobre inconclusive.

Capturas/identidades Alpine013 e o comparador V1 não foram ampliados. As quatro
funções e dois operadores legados foram movidos literalmente para o registry de
identidades; `knownLegacyPolicyIdentities` mantém a comparação exata anterior.
V1 organization_id e Debian continuam **não reconhecidos** nesta fase. Principal-only
V2 nunca é ocultado como shared para forçar sucesso. Inventário validado não é
policy reconhecida nem prova de authorizer/isolamento.

**D2 requer novo despacho após evidência real T→QA**, não replay desta autoria:

1. Captura owned em duas sessões independentes por lane exata, imagem/pin/build/
   arquitetura/locale/encoding/identifier length, byte hashes e cleanup.
2. Identidades completas, incluindo I/O/typelem de uuid[], funções de deparse,
   operadores, casts presentes/ausentes e collation. Inserir constantes internas
   revisadas/deep-frozen, nunca carregar JSON do operador como autoridade.
3. Bytes USING/WITH CHECK e multiconjunto pg_depend **real** de cada folha/assinatura
   allOf ordenada2/3. Slots/indexação/checkBindingOrder devem refletir a captura.
   Confirmar quoting/aspas/metacaracteres e não interseção das classes bare com
   keywords PG18 por goldens independentes. Os fragmentos de string do template
   são exclusivamente bytes capturados; não construir expected a partir do alvo.
4. Acrescentar somente variantes V1 organization_id/build que tenham observação
   própria; não alterar as três capturas013 nem remover os guards legados.
5. T conclui testes, depois freeze combinado e QA independente. **AC7 não está
   completo neste D1**; AC1/2/4 positivos também dependem da coleta.

## Exports para integração de T/I (todos módulos CLI privados)

Nenhum export novo no root da biblioteca, `/drizzle`, `/nest` ou package.json.
Importar pelos módulos source existentes nos testes, sem importar runtime/ORM.

### inventory-v2.ts

Funções: `parseInventoryV2Json(source: string): InventoryV2ParseResult`;
`parseInventoryDocumentJson(source: string): InventoryDocumentParseResult`.

Tipos: `InventoryContextValueType`, `InventoryDimension`, `InventoryBinding`,
`InventoryPolicyLeaf`, `InventoryPolicyPredicate`, `InventoryContextPolicy`,
`ProtectedInventoryTable`, `InventoryV2`, `InventoryDocument`,
`InventoryV2ErrorCode`, `InventoryV2ParseResult`, `InventoryDocumentParseResult`.

Erros novos fechados (além de InventoryErrorCode legado):
`INVENTORY_LIMIT_EXCEEDED`, `INVENTORY_DIMENSION_INVALID`,
`INVENTORY_BINDING_INVALID`, `INVENTORY_PREDICATE_INVALID`.

### context-policy-profile.ts

Funções: `contextPolicyDeparseEligibility(input: ContextPolicyDeparseInput): ContextPolicyEligibility`;
`recognizeContextPolicyProfile(input: ContextPolicyProfileInput): PolicyProfileResult`.

Tipos: `ContextPolicyBinding`, `ContextPolicyProfileInput`,
`ContextPolicyDeparseInput`, `ContextPolicyEligibility`.

ContextPolicyBinding combina InventoryBinding e PolicyTemplateBinding com
`columnNumber,columnTypeOid,columnTypeNamespace,columnTypeKind,collationOid,
collationNamespace,collationName,collationDeterministic`. ContextPolicyProfileInput
usa `profile,serverVersionNum,relationOid,runtimeRoleOid,bindings,using,withCheck,
policies,catalogIdentity?`. DeparseInput substitui CatalogPolicy por PolicyMetadata.
O gate não usa expression text; recognizes exigem ambos os bytes capturados.

### policy-template.ts

Funções: `policyPredicateLeaves`, `policyLeafKind`, `renderPolicyIdentifier`,
`renderPolicySettingLiteral`, `renderPolicyTemplate`, `findContextPolicyTemplate`,
`instantiatePolicyDependencies`.

Tipos: `ContextPolicyLeafKind`, `PolicyTemplateBinding`, `PolicyTemplatePart`,
`ContextPolicyDependencyPattern`, `ContextPolicyTemplateObservation`.

LeafKind é `eq-text | eq-uuid | memberOf-uuid`. Template parts são bytes de string
ou `{leaf:number,slot:'column'|'setting'}` por índice da cláusula. Dependencies
pg_class usam `{className:'pg_class',binding:number|null}`: índice da folha USING,
ou null para própria relação. Demais classes têm identidade fixa. Multiplicidade
é a lista capturada. checkBindingOrder mapeia folhas WITH CHECK para índices USING.
`findContextPolicyTemplate` sempre retorna undefined em D1.

### policy-identities.ts

Funções: `knownLegacyPolicyIdentities`, `findContextPolicyIdentity`,
`hasContextPolicyIdentityObservations`.

Tipos: `ContextPolicyTypeIdentity`, `ContextPolicyFunctionIdentity`,
`ContextPolicyCastIdentity`, `ContextPolicyCatalogIdentity`,
`ContextPolicyIdentityObservation`.

`findContextPolicyIdentity` retorna undefined e
`hasContextPolicyIdentityObservations` retorna false em D1. Não existe API de
registro. IdentityObservation contém lane/captureSha256/identity, não JSON externo.

### catalog.ts / policy-profile.ts / doctor.ts / output.ts / index.ts

- `catalogPolicies`: overload V1 opcional e contextual
  `Omit<ContextPolicyDeparseInput,'policies'>`; resultado novo nomeado
  `CatalogPolicyResult` (policyCount,decision), sem mudança estrutural do retorno.
  Exports anteriores de catalog.ts preservados. CatalogQuery acrescenta somente
  `contextSession`, `contextTypes`, `contextFunctions`, `contextCasts` à allowlist.
- `policy-profile.ts`: funções/tipos anteriores preservados; PolicyProfileReason
  acrescenta `POLICY_BINDINGS_MISSING`, `POLICY_PREDICATE_UNSUPPORTED`,
  `POLICY_IDENTIFIER_UNSUPPORTED`. Nenhum código runtime TenancyError alterado.
- `runDoctor`: overloads InventoryV1, InventoryV2 e InventoryDocument, mesmos
  connectionUri/json/signal/Promise<CliOutput>. Sem cliente injetável público novo.
- `formatCliOutput`: CliReportInput acrescenta `reportVersion?:1|2` (default1);
  CliCheck acrescenta `inventory-v2`, aceito somente em reportVersion2. V2 exige
  esse check e recusa inventory-v1 misturado. CliFindingCode/status/exits intactos.
- `runCli`: export anterior preservado, agora usa dispatch explícito V1|V2.

## Arquivos escritos

Sob `packages/tenancy/src/cli/`: `catalog.ts`, `policy-profile.ts`, `doctor.ts`,
`output.ts`, `index.ts`, `inventory-v2.ts`, `policy-identities.ts`,
`policy-template.ts`, `context-policy-profile.ts`.
Também este `docs/implementation/016-context-doctor.md`. Nenhum path fora da
allowlist foi escrito; stories/registro/ADR/runtime/tests/fixtures são de outros owners.

## Validação e execução

**Uma execução Dev/D, motivo novo: autoria D1 autorizada da story016.** Sem subagentes,
tests/gates/typecheck/build/install/SQL/containers. Leitura estática própria não é
aprovação. Não há resultado novo de lint, compilação ou suite a anunciar. T deve
testar parser (todos os budgets/aliases/AST), guards com zero deparse, renderer por
goldens independentes, regressão V1 e schema1/2/exits/cancelamento/privacy. Depois
das constantes D2, QA valida positivos e adversariais em PostgreSQL real e instalado.
G3 nativo1/exatas7 permanece histórico/não PASS; G4/G5 continuam sem waiver.

Consultados os contratos congelados, source/testes013, constitution, README e
Git. Documentação PG18 via grounded-docs: pg_cast (casts I/O genéricos não aparecem
automaticamente em pg_cast) e pg_database (datlocale/daticurules/datcollversion).
Falhas próprias de leitura: RTK.md e docs/framework ausentes; nome inicial de ADR
incorreto, corrigido para 0009-typed-rls-context.md; fallback docs/architecture
também ausente. Nenhuma execução de produto repetida nem finding de produto alegado.

Memória consultada: **sim** — briefing/handoffs somente listados e busca dirigida;
reutilizados o guard pré-deparse013 e o contexto reconciliado do coordenador.
Sessões R/T/coordenador ativas não foram consumidas como retomada, nem handoffs
de outras frentes reclamados. Nenhum recurso de teste criado ou cleanup pendente.
