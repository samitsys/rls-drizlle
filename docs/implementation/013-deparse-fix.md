# Dev013 — SEC013-DEPARSE-01: gate anterior ao deparse

Data: **2026-11-04**. **FINAL: source congelado para recaptura independente.**
Story013 permanece **InProgress**; remediação autoral, **não QA/Review/Done**.

## Finding e evidência reutilizada

Lido o relatório final [QA013](../qa/013-doctor-static-review.md), AGENTS,
story013, desenho do perfil e handoff Data37 final. JSON QA SHA-256:
`9a43779668b72d487461f3aedc0072e7b5f689f9c883694fac0044142eaabaab`.
JSON Data SHA-256:
`0da4702239b02a06543b5f226f1af13a2f51b527e5970bfab50df391d9e233db`.

Reutilizada a prova PostgreSQL **REL_18_6**, commit
`724edf9bde9d356724ad384a2e196edc3c9f80f7`: `ruleutils.c` encaminha Const para
`get_const_expr`/`getTypeOutputInfo`/`OidOutputFunctionCall`; `lsyscache.c` lê o
`pg_type.typoutput` efetivo e `fmgr.c` invoca a função. Trechos/proveniência do QA
preservados no novo JSON. **READ ONLY não é sandbox de funções**. Nenhuma nova
investigação web, execução de função custom ou exploração DB foi realizada.

O fix010 `COMPONENT_FIX_ACCEPTED 58f878...` e independent11/native0 são contexto
do coordenador, não resultados desta lane. Não se repetiu a investigação010.

## Remediação

- `catalog.ts`: `policies` agora lê somente OID, command, permissive, roles e
  booleans `using_present`/`check_present`. Não serializa/deparseia `pg_node_tree`.
- Dependências de **todas** as policies são materializadas antes da decisão. A
  classe referenciada é identificada pelo OID real do catálogo, com `CASE` e
  constantes qualificadas; classes desconhecidas permanecem `unknown`. Removido
  o inner namespace filter que poderia descartar uma aresta desconhecida.
- `policy-profile.ts`: gate metadata-only exige perfil/versão/slots conhecidos,
  estrutura da policy, cláusulas presentes, relação/attnum efetivos, tipo base
  `pg_catalog` **OID25 ou OID2950**, collation observada e multiconjunto exato:
  própria relação/subId0 uma vez + coluna tenant duas vezes. Dependência custom
  ou extra, inclusive tipo com nome enganoso, não autoriza deparse. Built-ins
  pinned continuam verificados separadamente, não inventados como arestas.
- Build/locale, funções/signatures/return OIDs e operadores/implementation OIDs
  são validados **antes** do deparse. Falta de evidência é inconclusive;
  incompatibilidade é finding/unsupported conforme o contrato interno.
- Só `catalogPolicies` alcança a consulta **privada** `policyExpressions`, após
  gate `eligible` e novo guard. Ela não é membro de `CatalogQuery`; filtra relação
  **e** policy por binds separados. `eligible` não significa `recognized`.
- Depois do deparse, OID/shape são conferidos e o reconhecedor exige os mesmos
  três literais byte a byte. Sem regex de equivalência, trim ou retirada de casts.
- `doctor.ts`: coluna/tipo são lidos antes de `catalogPolicies`. Shared consulta
  apenas presença de policies, sem dependências nem expressões. Relações/colunas
  fora do perfil não chegam ao deparse.

Preservados client dedicado, `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`,
`SET LOCAL search_path = pg_catalog`, SQL fixo/qualificado, binds, guards,
deadlines, redaction e cleanup. O gate usa evidência da **mesma conexão/snapshot**;
não há nova conexão, driver monkey-patch, instalação ou relaxamento de flags.
Isso é verificação do source e ordenação sintética, não prova DB desta propriedade.

## Interface e ordem para o TestExecutor

CLI externo v1, códigos de saída e label **`pg18-rls-v1`** inalterados.
Mantida `recognizePolicyProfile(input: PolicyProfileInput): PolicyProfileResult`.

Mudanças internas mínimas, **não adaptadas nos testes de outro owner**:

```typescript
interface CatalogConnection {
  query(config: { text: string; values: unknown[] }): Promise<{ rows: CatalogRow[] }>;
}
// catalogRows aceita essa interface estrutural; pg.Client continua compatível.
// catalogPolicies(client, relationOid, guard, context?) retorna:
// Promise<{ readonly policyCount: number; readonly decision: PolicyProfileResult }>
// context: Omit<PolicyDeparseInput, 'policies'>
```

`PolicyMetadata` exporta `oid`, `command`, `permissive`, `roleOids`, `usingPresent`,
`checkPresent` e `dependencies`, sem expressão. `PolicyDeparseInput` preserva os
campos de contexto de `PolicyProfileInput`, substitui policies por metadata e exige:
`columnTypeOid`, `columnTypeNamespace`, `columnTypeKind`, `collationNamespace`,
`collationName`, `collationDeterministic`. As três últimas aceitam null para UUID.
`policyDeparseEligibility` retorna `eligible/POLICY_DEPARSE_ELIGIBLE` ou decisão
não reconhecida. Contexto ausente em `catalogPolicies` nunca autoriza deparse.
Não se introduziu injeção de client em `runDoctor` nem configuração externa nova.

Ordem esperada depois dos checks de sessão/roles/identidades existentes:

1. Relação suportada → `grants`.
2. Shared → `policies` metadata-only → decisão; **nenhum deparse**.
3. Tenant → `column` e validações efetivas → `policies` metadata-only.
4. `dependencies` para cada policy OID → gate → guard.
5. Somente elegível → query privada de expressões → comparador byte-exato.

Trace positivo unitário: **metadata `[4242]` → dependencies `[6000]` → deparse
`[4242,6000]`**. Unknown/custom, erro de dependência, cancelamento no guard ou
metadata insuficiente não têm fallback para `pg_get_expr`.
As razões internas podem mudar de precedência: dependências/identidades agora
precedem comparação de texto. Não alterar os oracles positivos para compensar isso.

## Um ciclo focal red/green

Snapshot físico owned:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/dev013-deparse-fix-q_ljwoiw`.
Oito sources CLI completos + **somente** teste próprio
`packages/tenancy/tests/doctor-deparse.test.ts`. Base integral herdada; focal
sobrescreve apenas `rootDir`, `outDir`, `files`. Node **26.13.0**, TS **7.0.2**,
pg instalado; versão concreta, flags/config e lista do grafo estão no JSON.
`strict`, EOPT, `skipLibCheck:false`, `noEmitOnError:true` e demais flags mantidos.
Sem Drizzle/Nest/helpers/testes WIP no grafo; **nenhum waiver**.

Comandos, com `$S` apontando para esse snapshot e `$TSC` para o tsc instalado:

```sh
$NODE $TSC -p $S/packages/tenancy/tsconfig.focal.json --pretty false --listFiles
$NODE --test --test-reporter=tap $S/packages/tenancy/red-dist/tests/doctor-deparse.test.js
$NODE $TSC -p $S/packages/tenancy/tsconfig.focal-green.json --pretty false --listFiles
$NODE --test --test-reporter=tap $S/packages/tenancy/green-dist/tests/doctor-deparse.test.js
```

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Inspeções JSON QA/Data dirigidas | finding: conferir proveniência PG/contratos, não reinvestigar | hashes conferidos |
| Captura física + `node --version` | finding: isolamento e runtime exato | oito hashes iniciais iguais ao QA; v26.13.0 |
| Red tsc → teste | finding: demonstrar regressão contra SQL/ordem originais | **native0**, zero diagnósticos; **exit1, 0/25 pass** |
| Captura green/fresh outDir | finding: novo código e 12 casos complementares | red preservado; nenhum output reutilizado |
| Green tsc → teste | finding: validar remediação | **native0**, zero diagnósticos; **exit0, 37/37 pass**, zero skip/cancel/todo |
| Finalizador de evidência | conferir hashes/oracles/raw logs e limpar ownership exata | exit0; TMP ausente, groups ausentes |
| Validação documental final `python3 -` | conferir JSON/hash/source final, mesmos 25 casos iniciais e status/cleanup; não rerun de código | exit0, `FINAL_DEPARSE_HANDOFF_VALID` |

**Seam red explicitada:** apenas no sandbox, exportada interface estrutural
`CatalogConnection`, removido generic da chamada tipada de query e acrescentado
quarto argumento opcional ignorado. SQL/ordem/comportamento originais preservados.
O JSON contém diff; desfazer somente esse seam reproduz exatamente o hash original
`catalog.ts` do QA. O teste red importava a nova interface; não foi obtido por
erros de compilação nem por execução de TypeScript sem checagem.

Os **25 casos originais passam no green**; 12 suplementares foram acrescentados
depois do red, portanto os denominadores não são apresentados como iguais.
Há três positivos independentes Data (TEXT/default, override e UUID quoted),
negativos de tipo/OID/namespace/domain/coluna/relação/dependências/classes,
identidades/build/perfil/slots/collation, cláusulas/roles/permissividade, shared,
falta de metadata/contexto, erro de consulta, cancelamento e expressão alterada.
A marker `potentialCustomOutputReached` é somente reachability sintética: **não
executa nem comprova efeito de função custom PostgreSQL**.

Sem falhas próprias de compiler/runtime ou retrabalho de prompt neste ciclo.
Os 25 failures red são a contraprova esperada, não falhas ocultadas. Não houve
repetição de gate raiz/DB37 ou leitura/polling de testes do TestExecutor.

## Freeze FINAL

Relativos a `packages/tenancy/src/cli/`:

| Arquivo | SHA-256 |
| --- | --- |
| `catalog.ts` | `a7b4631c33cd4be25ca429f6e668244295c66ddfa18117d49d59d027e5199058` |
| `doctor.ts` | `a651fe8059fec193a676b07c70f8b2c9e193fc4d59782ceabfa11d69bb0acb80` |
| `policy-profile.ts` | `3c717b421eed7676546ce219504f2272e5cc5fc4274a38fde27a3124d29ce609` |
| `main.ts` (inalterado) | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `index.ts` (inalterado) | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |

Allowlist de regressão própria congelada, um arquivo:
`packages/tenancy/tests/doctor-deparse.test.ts`, SHA-256
`1e0e202faf404e6950474ab987dec14f83725b9f1042a61c6878677108a6b32d`.
`argv.ts`, `inventory.ts`, `output.ts`, manifests e base config inalterados;
todos os hashes do grafo estão na [evidência](evidence/013-deparse-fix.json).

JSON novo com **stdout/stderr/TAP integrais**, configs, source do teste red/green,
diff do seam e proveniência PG reutilizada. SHA-256:
`de05185cd074c3383fa834d7a900733b8217134cb2fb2a206d233b8f5fd58265`.
Nenhum registro histórico/QA/story foi sobrescrito por esta remediação.

## Cleanup, limites e recaptura

Quatro filhos focais e filho de versão aguardados; groups focais conferidos
ausentes. TMP owned removido sem seguir symlink de node_modules e ausência
confirmada. **Zero clients/pools/sockets/DB resources criados ou remanescentes.**

Gate fechado de dependências não é validador AST universal nem proteção contra
adulteração privilegiada de catálogos built-in. Efeito real de type-output,
CLI conectada, matriz37, sinais, redaction/cleanup reais e revisão independente
continuam fora desta prova unitária. Não se declara PASS do finding pelo autor.
**G3 sete diagnósticos aceitos não é PASS; G4/G5 continuam pendentes.**

**TestExecutor deve RECAPTURAR o grafo final somente após concluir o run no
snapshot antigo ou cancelá-lo graciosamente com cleanup.** Não misturar outputs
ou source dos dois snapshots; os resultados antigos não validam estes hashes.
Não houve interrupção/polling/coordenação com o worker durante a remediação.
Este handoff é source FINAL, não freeze QA-A ou autorização de fechamento013.

**Memória consultada: sim**, checkpoint, coordenador e handoffs finais
reaproveitados; sem MCP midtask, subagentes, commits, push ou publicação.
