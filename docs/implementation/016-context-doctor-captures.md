# Implementação016 — D2: incorporação da captura Q3

Data: **05/11/2026**. Estado: **D2_SOURCE_AUTHORED_PENDING_INDEPENDENT_QA**.
Uma execução Dev/D por **nova evidência Q3**, continuando D1; não é QA, suporte
geral, doctor conformant, AC7 completo ou aprovação da story016. Não houve gates,
compilação, SQL, PostgreSQL, install, agentes ou alteração de pin/flag nesta execução.

## Evidência admitida e fechamento de proveniência

Lido integralmente `docs/qa/015-context-data-fixes-review.md` (SHA-256
`8ab8ab2783c04eaec2fbe0259ee8e0c41495a356d5fb4927f0d8262a456971f1`).
Q3 é **PASS_SCOPED_DATA_CAPTURE**, não aceite de matcher016/runtime015/instalado017.
Q2 FAIL e todos os históricos permanecem intocados.

| Artefato read-only | Bytes | SHA-256 |
| --- | ---: | --- |
| `packages/tenancy/tests/fixtures/doctor-context-captures.json` | 1230950 | `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8` |
| `docs/qa/evidence/015-context-data-fixes-raw.json` | 1783269 | `bb64c0d3b3e706f6003a17ecaa9700b3edbf2f3c5dffa66cd90168ce8a23c65a` |
| `docs/qa/evidence/015-context-data-fixes-review.json` | 30329 | `619d6ba81b09d84ac47497caf5b7aae0741555365e1ed2ab6d900a905c3e54c6` |

A leitura estruturada processou o JSON inteiro, não uma prévia truncada. Conferidos
hash/tamanho do artefato, hash de cada `sessions[].bytes`, igualdade desses bytes
parseados com `catalog`, hashes USING/WITH CHECK das 192 observações de policy e repetibilidade
integral por lane excluindo somente backendPid/backendStart. PIDs independentes:

| Lane / sessão | PID | SHA-256 dos bytes da sessão |
| --- | ---: | --- |
| alpine186 /1 | 141 | `523896472df23cd523225d1f8c33038b36156c605b62de66a58df24f307b0c2e` |
| alpine186 /2 | 142 | `b62b982f07409da69c370faca4ad4f1f8102f4be837c19c6f66200b8b452bc13` |
| debian186 /1 | 148 | `5a1455f0f3fcda9d958493fb512a5149ed7e8bb5b7aec62f0fc97d61e6227e3f` |
| debian186 /2 | 147 | `63113d15ad34f70048b53227382f0434037806053b95e4fc55080a535b12f51a` |

As 48 policies/sessão têm USING e WITH CHECK idênticos. Cada uma das 39 assinaturas
de gramática teve os slots físicos/GUC substituídos **na observação owned**, não
no produto nem em um target externo; templates e multiconjuntos coincidem entre
lanes. Histograma integral por sessão: **3 edges em9 policies,5 em9,7 em30**.
Nas 39 assinaturas: 3 folhas isoladas/3 edges,9 pares/5 edges,27 trios/7 edges.
Cada edge observado é pg_class: relação própria uma vez, cada attnum duas vezes.
Nenhum edge adicional de builtin foi observado ou fabricado.

Proveniência source conservada no artefato:

| Source | SHA-256 |
| --- | --- |
| `rls-context.sql` | `4913bfa335d8682226d5ce85b2371780a40b2167eafb54c5e5d35cadad43971e` |
| `doctor-context.sql` | `961dbdccb8eb0e8e5af85e184bd54eca355c0e68c5b82dba7057b3e843d85c6b` |
| `grammar-source.sql` | `8420915ed34d34dbbee5a64920cce83a293aff8b79647e7a5ba5921968946b27` |
| `capture-query.sql` | `a7118be2f9258e5683edb421a36c138eb02df1a964f663af52022ef1522f7ec0` |
| `context-fixture-cases.ts` | `c4b5ec90853c3247a661762b44c5efe34e869a3eab774237848dd728a62355d7` |
| `fixture-environments.ts` | `6eb87c5bc6749db627023ee24167c9dc774030984b4bfd53aa694f2ab7682b43` |

Hashes atuais dos quatro arquivos físicos também conferem; os dois SQL gerados
continuam vinculados à coleta/receipt Q3. Nenhum source TS/SQL da captura foi
executado/importado nesta reconciliação. Q3 já confirma cleanup de recursos owned;
D2 não criou recursos nem repetiu coleta/ABI. Uma falha própria de análise ocorreu:
contagem textual de coluna também encontrava o nome dentro da GUC. Corrigida pela
extração prévia dos literais **no mesmo artefato**, sem replay de produto/SQL.

## Identidades internas fechadas

`policy-identities.ts` contém duas observações **deep-frozen**, com lane, hash do
artefato, dois hashes de sessão e digest de imagem. Não há loader de JSON, API de
registro, wildcard de build/arquitetura ou dados fornecidos pelo operador como trust.

| Lane | Build literal | Imagem observada |
| --- | --- | --- |
| alpine186 | `PostgreSQL 18.6 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit` | `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5` |
| debian186 | `PostgreSQL 18.6 (Debian 18.6-1.pgdg12+2) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14+deb12u1) 12.2.0, 64-bit` | `sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5` |

Identidade requerida: serverVersionNum180006, UTF8, identifier length63,
collate/ctype `en_US.utf8`, provider `c`, locale/ICU rules null; datcollversion
Alpine null e Debian `2.36`. O digest documenta a captura; doctor não inspeciona
Docker nem oferece atestação do binário remoto. Build/metadata exatos não tornam
um servidor hostil confiável nem provam identidade universal de um ambiente.

Requeridas as **23 tuplas capturadas de pg_proc**, incluindo argumento/retorno por
OID, namespace, source, linguagem `12` (OID string capturado, não nome `internal`),
kind, volatility, strict e securityDefiner. OIDs:
`46,47,67,744,750,751,1242,1243,1282,1716,2077,2078,2400,2401,2414,2415,2509,2952,2953,2956,2961,2962,3294`.
Somente os operadores necessários `98/texteq/67` e `2972/uuid_eq/2956` são projetados;
o operador260 observado não é usado nos templates e não foi adicionado por inércia.

Tipos requeridos bool16/text25/uuid2950/_uuid2951, base/kind/namespace/collation,
typelem/typarray e I/O capturados. UUID[] exige element2950 e array input750/
output751/receive2400/send2401. Bool exige input1242/output1243 e os nomes
`boolrecv`/`boolsend` que o regproc capturado mostra; Q3 **não fornece seus OIDs**.
Esses OIDs de transporte binário bool não foram inventados nem anunciados como
validados. O recorte usa bool como argumento/literal, não transporte binário bool.

Comparados os **18 casts completos** tocando text/uuid/uuid[] — mesma seleção Q3,
não somente pares internos de quatro tipos. A ausência de casts diretos text→uuid/
uuid[] permanece observada, com I/O checado separadamente; qualquer adição/drift
impede deparse. Funções desses casts não são executadas. Requerida a collation
`default`: oid100, pg_catalog, provider `d`, encoding-1, deterministic true e os
cinco campos locale/collate/ctype/rules/version conforme tupla null observada.

## Templates e capacidades autoradas

`policy-template.ts` contém **39 chaves por lane /78 observações fechadas**. Chave:
lane + usingSignature + checkSignature + checkBindingOrder. Espécies:
`eq-text`, `eq-uuid`, `memberOf-uuid`; lista explícita dos 3 singles,9 pares e27
trios ordenados do corpus `grammar_0`…`grammar_38`. Não se gera produto cartesiano
aberto. WITH CHECK requer mesma assinatura e ordem de bindings `[0]`, `[0,1]` ou
`[0,1,2]`. Ordem divergente é unsupported; não há reordenação booleana.

Fragmentos de deparse dos três singles e separadores/parênteses observados são
compartilhados somente porque as 39 assinaturas das duas lanes coincidem.
Multiconjuntos de dependências são três listas capturadas e atribuídas
explicitamente às assinaturas, não uma fórmula aceita para outras expressões.
Relation OIDs, attnums e runtimeRole são sempre instanciados da sessão real;
nenhum OID de relação/role da fixture entrou como constante do produto.

Slots aceitam somente as classes físicas do desenho: bare `[a-z][a-z0-9_]*_id`
ou `ctx_[a-z0-9_]+`, ou uppercase inicial ASCII com letras/dígitos/espaço/underscore/
aspas, com quoting obrigatório/aspas duplicadas. As 494 keywords capturadas têm
interseção vazia com as classes bare; 14 quote_ident e a variante `quoted_slots`
comprovam os slots, incluindo `Organization "ID`, `Subject ID`, `Account ID`.
`keyword_near/select_id` e as quatro variantes de nomes/GUC reforçam a extração.
O renderer não é recognizer de SQL: bytes USING e WITH CHECK devem coincidir
exatamente depois dos guards, sem trim, regex-equivalence, casts/parênteses
normalizados, OR ou subqueries aceitos por semelhança.

V1 preserva as três expressões013 e `knownLegacyPolicyIdentities` Alpine sem
relaxamento. Acrescenta organization_id (por lane):

| Tipo | GUC realmente capturada | Fonte |
| --- | --- | --- |
| text | `app.tenant_id` | context_capture.organization_text |
| text | `app.organization_text` | context_fixture.organization_text |
| uuid | `app.organization_id` | context_capture.organization_uuid |
| uuid | `app.tenant_id` | context_fixture.organizations |

Esses novos casos V1 exigem identidade Q3 completa; a identidade pequena antiga
não os autoaprova. Debian também pode habilitar os três comparadores literais
antigos, **somente com identidade Q3 completa**: o subset4 funções/2 operadores foi
demonstrado no corpus próprio e os slots/bytes de folha são iguais em ambas as
lanes. Isso é instanciação do template parametrizado provado, não alegação de
que Q3 capturou novamente cada nome/key013 no Debian. O comparador literal V1
continua inalterado. Doctor coleta metadata ampliada para esse build Debian exato,
V1 organization_id ou V2 protected; V1 Alpine antigo mantém sua coleta anterior.

V2 permite identidade sem tenant artificial, organização, memberOf e conjunção
2/3 dentro dessas chaves. allOf4–16 continua válido no parser/unsupported no matcher.
Classes fora dos slots, outro build/arch/locale/collation, clauses não espelhadas,
custom func/op/type/cast, dependências desconhecidas ou metadata incompleta não
autorizam pg_get_expr. Policies extras permissive continuam findings; shared não
vira protegido nem oculta identidade. Exits, privacidade, schema1/2, grants,
roles/memberships/ownership, FORCE/NOT NULL e transação/cleanup do CLI permanecem.

## Delta de metadata e integração T3

Finding de autoria demonstrável: consultas/shape D1 eram preparação, não projeção
exata da captura. D2 corrige sem dependências novas:

- `contextFunctions` coleta somente os nomes das 23 tuplas capturadas, usa
  `p.prolang::text` como language e argument_types por OID; não pressupõe funções
  não capturadas de quote/format_type ou I/O binário bool na lista requerida.
- `contextCasts` usa source **ou** target em25/2950/2951, como o corpus real.
- `contextTypes` adiciona receive_name/send_name. O mapper bool usa somente esses
  nomes; text/uuid/_uuid usam receiveFunctionOid/sendFunctionOid. Comparação exige
  a tupla projetada exata, não o registro bruto inteiro nem campos extras.
- Novo CatalogQuery `contextCollations` lê somente pg_catalog/default e é obrigatório
  para as novas identidades. Campos SQL:
  `oid,namespace,name,provider,encoding,deterministic,locale,collate,ctype,rules,version`.
- Tipo novo `ContextPolicyCollationIdentity`; `ContextPolicyCatalogIdentity.collations?`
  é opcional para compatibilidade de source, mas sua ausência **não** permite novos
  positivos. `receiveFunctionOid/sendFunctionOid` tornam-se opcionais no tipo para
  representar honestamente bool, com `receiveFunctionName?/sendFunctionName?`.
  Nenhuma assinatura de função, parser, factory, report ou root export mudou.
- `ContextPolicyIdentityObservation` acrescenta sessionSha256?/imageDigest?; as duas
  entradas internas reais preenchem ambos. Demais exports e APIs D1 preservados.

T3 deve projetar as tuplas a partir da captura independente, não importar constants
internas para produzir expected. Falta de arrays/identity/collations é inconclusive;
tupla observada divergente é unsupported. Não alimentar identity com todos os7
tipos,3 operadores ou um language-name: o required tuple explícito tem4 tipos,
2 operadores e language OID string. Colunas e dependências continuam por dados reais.

## Arquivos, hashes e validação pendente

Somente seis sources D mudaram desde D1, além deste relatório novo:

| `packages/tenancy/src/cli/` | SHA-256 |
| --- | --- |
| `catalog.ts` | `d858dfc140aae253c0c47be199bda70d52f5dacb0363a6f51c958b489a1b7a9f` |
| `policy-profile.ts` | `2cefe8135f0104093901c621c8d6dd18cf37948c6e2fd9cd8e977383297a475b` |
| `doctor.ts` | `f68b40dec2c4e8ecca8969a2418a9fc781db68c81ef215299f966130f2ccd1c5` |
| `policy-identities.ts` | `9f853068659efbaa964e2995051b88577788e4ff249e9d70f122da213a80f08e` |
| `policy-template.ts` | `f5a437fbe348a4158e79eee5784e469beac8455e0fdd2da869e3d29d681fd9ef` |
| `context-policy-profile.ts` | `29fcb9bf9db3c22bf2e7acb0134a89be368e35f036243b4532372c47d57cb658` |

Closure SHA-256 dos seis sources:
`f9ccf2de2917b2c921a852a65145c7824b17b456235378e3e4087ac9bea57126`.
Algoritmo: SHA-256 do JSON UTF-8 sem newline, chaves = paths relativos completos
acima, valores = hashes, chaves ordenadas e separators `(',', ':')`.
Relatório não participa da própria closure; seu hash será entregue no FINAL.

`inventory-v2.ts`, `output.ts`, `index.ts`, relatórioD1, runtimeR, testesT/capturasQA,
harness/scripts, stories/registro, manifests/lock/pins/flags e desenho/ADR intocados
por D2. Nenhum backup/snapshot temporário D1 foi lido ou alterado.

Pendente: T3 conclui goldens/positivos/negativos independentes; QA admite de novo
o source D2, compila legitimamente e executa regressão V1/V2, 78 chaves, slots,
metadata adversarial com zero deparse, SQL real, CLI/schema1/2/exits/cleanup e
fan-in integrado/instalado. Q1 D1/68offline e Q3 data/107ABI não aprovam D2. Nenhum
resultado de teste ou compilação de produto foi produzido aqui. Node26.13.0,
RC.5 exata, strict/EOPT/skipLibCheck:false preservados; G3 exatas7/nativo1 não é
PASS, G4/G5 sem waiver. Não há doctor conformant a anunciar antes de QA real.

Memória consultada: **sim** — busca dirigida, guard013 e contexto D1 reaproveitados;
Q3 forneceu a evidência nova acionável. Sem consumo de handoff alheio, memória
escrita, subagentes, recursos de teste criados ou cleanup pendente desta autoria.
