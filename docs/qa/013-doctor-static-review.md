# QA013 — segurança estática do CLI congelado

**Resultado: `COMPONENT_STATIC_CONCERNS` — um finding MEDIUM acionável.**
Owner: **Dev013**. Não é PASS/Review/Done da story, QA conectado, G3 integral,
G4/G5 ou aprovação do artefato014. Nenhum HIGH novo foi demonstrado.

## SEC013-DEPARSE-01 — MEDIUM — deparse precede a barreira de dependências

**Locais:** `packages/tenancy/src/cli/catalog.ts:59–63,143–151`;
`packages/tenancy/src/cli/doctor.ts:262–284`.

**Esperado:** inspeção passiva de catálogo não deve invocar código de tipo custom
fora do perfil antes de decidir unsupported. READ ONLY não é sandbox de funções.

**Real:** a primeira consulta de policies chama incondicionalmente
`pg_catalog.pg_get_expr` para USING e WITH CHECK. Só depois o código consulta
`pg_depend`, valida a coluna e chama o reconhecedor. No PostgreSQL18.6, deparse de
uma constante não NULL chama a função de output de seu tipo. A recusa posterior
como `POLICY_CUSTOM_DEPENDENCY` não desfaz essa chamada.

**Pré-condição concreta:** uma policy da relação inspecionada contém Const de
tipo base custom já instalado, com `pg_type.typoutput` custom. O doctor não precisa
instalar tipos, alterar a policy ou executar seu predicado. Não se pressupõe que
o usuário runtime possa criar o tipo nem se demonstra comprometimento do servidor.

### Prova estática, com versão exata

Tag PostgreSQL **REL_18_6**, commit
`724edf9bde9d356724ad384a2e196edc3c9f80f7`, resolvido pela API pública:

1. [`ruleutils.c:2712–2787`](https://github.com/postgres/postgres/blob/724edf9bde9d356724ad384a2e196edc3c9f80f7/src/backend/utils/adt/ruleutils.c#L2712)
   — `pg_get_expr_worker` reconstrói a árvore e chama o deparser.
2. Mesmo arquivo, **9279–9281/11493–11496** — nó `T_Const` chama `get_const_expr`,
   que usa `getTypeOutputInfo` e `OidOutputFunctionCall`.
3. [`lsyscache.c:3209–3234`](https://github.com/postgres/postgres/blob/724edf9bde9d356724ad384a2e196edc3c9f80f7/src/backend/utils/cache/lsyscache.c#L3209)
   — o OID vem efetivamente de `pg_type.typoutput`.
4. [`fmgr.c:1763–1769`](https://github.com/postgres/postgres/blob/724edf9bde9d356724ad384a2e196edc3c9f80f7/src/backend/utils/fmgr/fmgr.c#L1763)
   — esse OID é carregado e a função de output é invocada.

URLs, bytes, SHA-256 integrais e trechos estão no JSON QA. O primeiro lookup
exploratório da branch18 não é a proveniência final: a prova acima usa commit/tag.

### PoC própria, sem banco

Após **tsc nativo0/zero diagnósticos** dos oito sources congelados, executei
`catalogPolicies` emitido sobre um adapter sintético que registra as consultas:

```text
policy deparse requested     values=[4242]
dependency lookup requested  values=[6000]
recognizer => unsupported / POLICY_CUSTOM_DEPENDENCY
```

Isso comprova **a ordem do código local**, não simula uma exploração PostgreSQL.
A invocação de type-output é demonstrada separadamente pelo source exato18.6.
Não executei função custom, policy, SQL de teste ou consulta DB. Não alego leitura
de negócio, escrita, bypass de READ ONLY ou exfiltração reproduzidos.

**Consequência:** execução inesperada de código de output já instalado durante uma
operação anunciada como passiva. O risco depende desse código; daí MEDIUM, sem
atribuir ao problema um vazamento cross-tenant que não foi demonstrado.

**Encaminhamento:** separar leitura de metadata/dependências do deparse; recusar
referências de tipos/código não validadas antes de `pg_get_expr`. Exigir contraprova
fechada distinta com efeito observável de type-output, sem executar esse caminho
no doctor para só então classificá-lo unsupported. Não corrigi produção/testes.

## Identidade e escopo

Lidos AGENTS, story013, desenho do perfil, registros finais de produção e handoff
Data. Oito sources atuais coincidem antes/depois com os hashes do freeze:

| `packages/tenancy/src/cli/` | SHA-256 |
| --- | --- |
| `argv.ts` | `521642c0819c1bb43d8a16e50955372cc10eedcdcf611601f7ab7591a30a3be7` |
| `inventory.ts` | `9eb3200c19ea815646af09437b826625f541e83b6e5c0c5b08d9864aea834698` |
| `output.ts` | `240d2753211e2f95cf2c6f5fc0c65fb6a970790db77fe62deb4fa3e203ee81d4` |
| `main.ts` | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `doctor.ts` | `60cf584425b3a51d4c53bb367134cd57e9fb852be0e16c1ae39dbaabdd5046bf` |
| `index.ts` | `811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863` |
| `catalog.ts` | `4911d71ebb88493c5c06ebe0965328decae48664578a1631c4281d3d1b30e4e3` |
| `policy-profile.ts` | `4a7034ad0441706a0af715754776cc5b058ffb8569d494d7b5e806ff12491124` |

`013-doctor.json`:40580bytes/SHA
`8bf199674808c04965d37263f9c1034eac58ef65a5262725efdc4d2c4a5b3a3f`.
`013-fixtures.json`:2880062bytes/SHA
`0da4702239b02a06543b5f226f1af13a2f51b527e5970bfab50df391d9e233db`.
São proveniências da leitura, não freeze dos JSONs em execução do TestExecutor.

## Demais controles inspecionados e limites

- **Entrada:** argv/JSON versionados estritos; DSN em argv recusado; duplicatas JSON
  inclusive escapes; nomes físicos case-preserved≤63bytes, sem concatenação SQL;
  arquivo regular/O_NOFOLLOW, leitura bounded2MiB e UTF-8 fatal, close aguardado.
- **Conexão:** lookup explícito `process.env[NAME]`; URI de subconjunto validado,
  sem startup options de input/role/.env; campos pg derivados, password provider,
  TLS verificado por default e plaintext apenas loopback literal explicitamente.
  Fallbacks críticos PG* neutralizados por campos explícitos. O driver ainda lê
  variáveis internamente; `NODE_PG_FORCE_NATIVE` não foi exercitado e não recebe
  claim universal de neutralização/compatibilidade com pg-native instalado.
- **Sessão:** client/socket dedicados; BEGIN READ ONLY REPEATABLE READ, search_path
  constantepg_catalog e verificação de identidade/encoding/versão/limite. Consultas
  locais são fixas, nomes/OIDs em binds separados, sem SQL do inventário/DDL/DML/
  business reads/active probes. Finding acima qualifica a passividade indireta.
- **Lifecycle:** inspeção de abort, race com stopped, destruição do socket owned,
  endOnce/rollback/close aguardados e deadlines; falha de cleanup/broken/deadline
  impede conformant. A própria PoC não abre client/socket; paths reais de erro,
  sinais, TLS e cleanup aguardam a execução independente do TestExecutor.
- **Catálogo:** roles reais/atributos/ownership/memberships na direção correta;
  grants efetivos/TRUNCATE; cobertura em schemas declarados; ordinary/permanent,
  sem partition/inheritance; OID exato TEXT/UUID, collation, NOT NULL, ENABLE/FORCE
  conforme inventário. Grants insuficientes não viram “isolamento comprovado”.
- **Policies:** todas são materializadas; PUBLIC/role/command/cláusulas/matriz de
  permissividade não são ignorados. Três alternativas byte-exatas, sem regex de
  equivalência. Multiconjunto de dependências exige relação1+coluna2; identidades
  built-in/build/locale verificadas no reconhecedor. `catalogIdentity` ausente
  retorna inconclusive; dados incompatíveis não recebem default reconhecido.
- **Saída:** códigos/índices/contagens allowlisted, sem serialização de driver Error,
  credential/SQL/params; checks/findings/limitações separados. Inspeção estática não
  substitui canários reais de connect/query/rollback/end, stdout/stderr e processo.

## Auditoria das provas disponíveis

**Data:**13 stdout/stderr integrais conferidos por hash; os dois raw reports
correspondem aos37 efeitos únicos de fixture. Duas sessões132/133 são idênticas
exceto PID. Seis deparses USING/WITH CHECK batem com três literais independentes;
tipos/collations das seis colunas tenant, quatro funções e dois operadores
conferidos nas duas sessões. A captura do opcode usa nome regproc; o produto lê
implementationOID adicionalmente, cujo resultado conectado não foi validado aqui.
Não inferi approval dos37 casos de CLI a partir desses37 setups de apoio.

**Produto:** o JSON registra native0/30units e replay12positivos+15policy-negativos+
9sintéticos, mas preserva **resumos e hashes, não stdout/TAP/replay integrais**.
Não atesto execução/categorias individuais desses resultados só pelo resumo.
As classes/limites do matcher foram inspecionadas no source e nas capturas; não
repeti esse replay nem li `doctor.integration.ts`/`doctor-profile.test.ts` em escrita.

**Própria:** PoC motivada pelo finding, não rerun de gate global. Cópia física dos
oito sources e base integral em TMP exclusivo, deps instaladas por symlink apenas
read-only; config focal só rootDir/outDir/files, rigor preservado. Node26.13.0,
TS7.0.2: compiler0/220arquivos/zero erros, showConfig0 e PoC0. Sem waiver ou type
erasure; graph sem Drizzle/Nest. Isso não é artefato distribuível/bin014.

## Execuções e cleanup

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Quatro inspeções Node inline de shapes/rounds/identidades | Localizar freezes, raw records e limites do replay | exit0 cada |
| Quatro operações HTTP dirigidas (cinco requests) | Investigar novo risco, resolver tag18.6 e rastrear chamada de type-output | HTTP200; nenhuma escrita remota |
| `node docs/qa/QA013doctor-audit.mjs` | Auditoria raw, arquivamento de trechos/hashes PG pinados e PoC específica | exit0; filhos compiler/showConfig/PoC0/0/0 |
| Node suplementar — primeira tentativa | Conferir identidades/colunas | **exit1, falha própria:** aplicou tipo tenant a colunas id integer; nenhuma escrita do JSON/DB/runtime |
| Node suplementar corrigido | Mesma auditoria, selecionando nomes tenant físicos independentes | exit0; seis colunas tenant por sessão e hashes finais conferidos |

Não houve repetição de DB/CLI37, gate raiz ou execução de teste WIP. A repetição do
auditor suplementar é **falha própria**, não finding de produção ou retrabalho de
prompt; nenhum assert de produto foi alterado.

TMP `QA013doctor-LbFHDY` removido; três filhos51783/51798/51799 reaped, zero PIDs/
groups residuais na execução; symlink removido sem seguir o target. Zero conexões
DB e nenhum output compartilhado acessado. Nenhum source/story/manifest/lock/config/
script autoral, gate final ou registro de owner foi alterado.

Parada com finding MEDIUM acionável e limitações explícitas. QA runtime/gates/
artefato continuam pendentes. Fix010 e LOW documental fechado reaproveitados sem
rerun;009WIP não lido/revisado. Sem paridade upstreamPrisma, subagente ou MCP midtask.
**G3 parcial; G4/G5 sem waiver. Memória consultada: sim**, contexto fornecido e
revisão010 anterior reaproveitados.

## Artefatos QA

- `docs/qa/evidence/013-doctor-static-review.json`, SHA-256:
  `9a43779668b72d487461f3aedc0072e7b5f689f9c883694fac0044142eaabaab`.
- `docs/qa/QA013doctor-audit.mjs`, SHA-256:
  `4f2df13254f9d1812be904ecd3fa87533c9c9b5867e2311196d0bf38754d3b9f`.
