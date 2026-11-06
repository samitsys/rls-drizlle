# QA componente013 — revisão independente do fix de deparse

**Resultado: `COMPONENT_FIX_ACCEPTED`, restrito aos hashes FINAL abaixo.**
`SEC013-DEPARSE-01` foi remediado no fluxo local revisado: metadata, dependências
e identidade são verificadas antes da consulta privada que chama `pg_get_expr`.
**tsc nativo0/zero diagnósticos; 37/37 unitários, uma única execução.**

Não é QA final013, Review/Done, aprovação009/014, G3 integrado ou G4/G5/G6.
O revisor não escreveu produção013 nem os 37 testes. Sua autoria anterior da
regressão009 não recebe aprovação nesta tarefa. Nenhum registro do QA original,
story, source, teste, manifesto, lock ou configuração compartilhada foi alterado.

## Proveniência e identidade

Reaproveitados o resumo/handoff do coordenador e o finding MEDIUM original;
AGENTS/Constitution já lidos nesta sessão. Leitura integral dos oito sources CLI,
**somente** `doctor-deparse.test.ts`, relatório autoral e QA original.
Não lidos/copiados `doctor.integration.ts`, `doctor-profile.test.ts`, sources009
WIP ou runtime011. A lista física e o grafo confirmam essa delimitação.

- Evidência autoral FINAL `docs/implementation/evidence/013-deparse-fix.json`:
  `de05185cd074c3383fa834d7a900733b8217134cb2fb2a206d233b8f5fd58265`.
- QA original `docs/qa/evidence/013-doctor-static-review.json`:
  `9a43779668b72d487461f3aedc0072e7b5f689f9c883694fac0044142eaabaab`.
- A prova PG **REL_18_6 / commit724edf9bde9d356724ad384a2e196edc3c9f80f7**
  foi reutilizada, não reinvestigada: deparse de Const pode invocar type-output;
  READ ONLY não é sandbox de funções.

### Aceite por hash

Paths relativos a `packages/tenancy/`:

| Arquivo | SHA-256 |
| --- | --- |
| `src/cli/catalog.ts` | `a7b4631c33cd4be25ca429f6e668244295c66ddfa18117d49d59d027e5199058` |
| `src/cli/doctor.ts` | `a651fe8059fec193a676b07c70f8b2c9e193fc4d59782ceabfa11d69bb0acb80` |
| `src/cli/policy-profile.ts` | `3c717b421eed7676546ce219504f2272e5cc5fc4274a38fde27a3124d29ce609` |
| `tests/doctor-deparse.test.ts` | `1e0e202faf404e6950474ab987dec14f83725b9f1042a61c6878677108a6b32d` |

Os outros cinco sources (`argv`, `inventory`, `output`, `main`, `index`) coincidem
com o freeze original e o autoral. Seus hashes integrais estão no JSON próprio.
Os **13 inputs** (oito sources, teste, base, dois manifests e lock) e as **19
bibliotecas vendor** foram confrontados antes/depois, no workspace e na cópia.
Lock: `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.

## Revisão dos critérios

| Critério | Evidência e conclusão focal |
| --- | --- |
| Metadata antes de deparse | `catalog.ts:59–62` lê apenas OID/command/permissive/roles e presença das cláusulas; sem serializar `pg_node_tree`. |
| SQL privado, binds e OIDs | `catalog.ts:99–110,179–188`: `policyExpressions` não pertence a `CatalogQuery`; binds distintos `[relationOid, policyOid]`, `single` e conferência do OID retornado. Não há fallback para linha/OID errado. |
| Todas as policies/dependências | `catalog.ts:158–180` coleta a lista inteira e dependencies para cada OID antes do gate; erro/metadata inválida interrompe, sem deparse fallback. |
| Nenhuma classe desconhecida descartada | `catalog.ts:63–88`: CASE por OIDs reais dos catálogos, `ELSE 'unknown'`, LEFT JOINs; removido inner namespace filter. Arestas desconhecidas chegam ao gate e são recusadas. |
| Relação, attnum e tipos | `doctor.ts:267–289`, `policy-profile.ts:198–211`: OID efetivo25/2950, namespacepg_catalog, kindbase, coluna física/attnum e collation observada; não basta label TEXT/UUID. |
| Dependências exatas | `policy-profile.ts:166–194`: multiconjunto fechado de três arestas, relação própria/subId0 uma vez e mesma coluna duas vezes. Extra/custom/unknown não autoriza deparse. |
| Built-ins/build/locale | `policy-profile.ts:120–141,192–193`: build/locale exatos; quatro funções com OIDs, namespace, signatures/return OIDs e dois operadores com implementação exata. Tamanhos+unicidade tornam as coleções exatas. Built-ins pinned são checados separadamente, não inventados como arestas de pg_depend. |
| Policy/roles/cláusulas | `policy-profile.ts:147–165`: ausência/extras, command, permissividade, roles e USING/WITH CHECK são decididos sem expressão. Tests verificam **zero chamadas de deparse**, não somente reason/status. |
| Elegibilidade não é reconhecimento | `catalog.ts:179–189`, `policy-profile.ts:214–228`: o gate só admite leitura; depois o reconhecedor exige ambos os literais byte-exatos. Espaço extra não é aceito. Sem trim, regex de equivalência ou remoção de casts. |
| Shared nunca deparseia | `doctor.ts:261–264`: só presença de policies; não chama `catalogPolicies`, dependências ou expressões. Unit verifica uma consulta metadata-only. |
| Mesma sessão/snapshot e guards | `doctor.ts:52–54,115–132,165–186,279`: Client dedicado sem DI pública; BEGIN REPEATABLE READ READ ONLY, search_path constantepg_catalog, sessão/role verificadas. Mesmo client; guards antes/depois de awaits e imediatamente antes/depois da query privada (`catalog.ts:175,183–185`). Timeout/abort mantêm interrupção e cleanup existentes. |
| Shapes inválidos falham fechados | `catalog.ts:122–151,163–173,184–188`: parse estrito de texto/boolean/integer/roles, linha única e OID de policy; dados ausentes ou erro não viram recognized. Wrong-row check foi inspecionado estaticamente, não é um novo caso além dos37. |
| Seam estrutural não é injeção pública | `CatalogConnection` é seam do módulo interno; `runDoctor(inventory, uri, json, signal?)` continua construindo seu próprio Client. API CLI v1/profile label preservados pelos hashes inalterados. |

**Nenhum novo finding acionável encontrado nesse recorte.** A revisão não assume
parser AST universal, proteção contra catálogos built-in adulterados por principal
privilegiado nem validação de funções arbitrárias. O perfil continua fechado.

### Literais Data e contraprova histórica

As três expressões independentes arquivadas pelo QA original coincidem byte a
byte com os oracles autorais e com os três positivos executados:

- TEXT/default: `8e9a1a7cccb1d69e391c81b3ab20946efc7be73c1032090f7b8de5da74ab13b9`;
- TEXT/override: `a781345e76fa0847e4dc68c89489b8222f14876e82191092b29367db8c33c5de`;
- UUID quoted: `bacc7080d19564babcad8416e4f05a3f6eb61364bcccb0f3d94c3a75af1f16ec`.

Os stdout/stderr red/green arquivados foram conferidos por seus hashes e summaries.
O seam exclusivamente tipado do red foi revertido **em memória, como dados**;
recuperou exatamente o hash original de `catalog.ts`
`4911d71ebb88493c5c06ebe0965328decae48664578a1631c4281d3d1b30e4e3`.
Red: native0 e 0/25 pass, exit1 esperado. Os25 nomes originais permanecem entre
os37 green, na mesma ordem relativa; há casos novos intercalados, não se presume
que sejam os primeiros25. **O red não foi reexecutado.** O green autoral não foi
usado como substituto da execução independente abaixo.

## Execução independente, uma vez

Auxiliar próprio `docs/qa/QA013deparse-audit.mjs`. Captura física exclusiva de oito
sources e um teste, sem workspace-source aliases ou symlinks de vendor. Somente
closure real de TypeScript/pg/types instalada no lock foi copiada; nenhum pacote
Drizzle/Nest necessário ou presente no grafo. Vendor library IDs preservados
como paths de pacote; muda apenas a raiz administrativa da cópia.

Config focal herda **a base integral inalterada** e acrescenta só `rootDir`,
`outDir` e `files` dos nove arquivos permitidos. `--showConfig` conferiu todos os
flags da base, incluindo strict/EOPT/noEmitOnError verdadeiros e skipLibCheck
falso. Sem noCheck/type erasure/emissão sob waiver.

Node26.13.0, TS7.0.2, pg/@typespg8.23.1. Cwd: pacote copiado. Com `$S` = TMP e
`$NODE` = `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`:

```sh
$NODE $S/node_modules/typescript/bin/tsc --version
$NODE $S/node_modules/typescript/bin/tsc -p tsconfig.focal.json --showConfig
$NODE $S/node_modules/typescript/bin/tsc -p tsconfig.focal.json --pretty false --listFiles --listEmittedFiles
$NODE --test --test-reporter=tap $S/packages/tenancy/qa-deparse-out/tests/doctor-deparse.test.js
```

**23:46:30.894Z–23:46:32.969Z:** compiler0, **221 arquivos de grafo/zero
diagnósticos**, nove JS novos conferidos e **37/37 pass**, zero fail/cancel/skip/todo.
Os oito sources estão efetivamente no grafo, não só copiados; nenhum teste WIP
ou import de runtime011 entrou. Grafo/outputs foram hashados e reconferidos antes
do cleanup. Nenhum native não zero foi convertido em sucesso. Waiver G3 **não
foi utilizado e não seria admissível neste grafo CLI/pg-only**.

Cobertura dos37: três positivos, recusa por dependências/tipos/identidades/perfil/
slots/collation, policies/roles/cláusulas, metadata/contexto ausentes, erro de
dependência, guard cancelado, shared, bytes alterados e classes desconhecidas.
O trace positivo exige metadata `[4242]` → dependencies `[6000]` → deparse
`[4242,6000]`. O marker custom é apenas reachability local, **não efeito PG real**.

## Execuções, recursos e limites

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Três inspeções Node read-only de shape/config/diff autoral | Localizar prova fechada e contratos sem ler WIP ou reinvestigar PG | exit0 cada |
| Syntax check do auxiliar próprio | Validar autoria de infraestrutura antes de executar | exit0 |
| `node docs/qa/QA013deparse-audit.mjs` | Código novo do fix: revisão/prova independente única | exit0; version/showConfig/compiler/unit37 todos native0 |
| Resumo Node read-only pós-execução | Conferir bytes/hashes, outputs/config/records e cleanup | exit0 |

Nenhum rerun de runtime/red/DB37 ou gate raiz; nenhuma falha própria executada,
finding adicional, retrabalho de prompt, instalação, subagente ou MCP midtask.
O auxiliar não acessa configurações pessoais nem registra ambiente bruto.

Cleanup **na mesma execução**: grupos/PIDs diretos **15081/15082/15083/15186**
ausentes antes do fallback e reconferidos no finally; nenhum fallback de
emergência necessário. Os grupos cobrem também os subprocessos do wrapper tsc
e node:test; não se apresentam quatro PIDs diretos como contagem de todos eles.
TMP `QA013deparse-1P1vvk` removido, ausência confirmada às23:46:32.969Z. Zero
clients/pools/sockets de DB; os testes só usam RecordingCatalog. Nenhum output
ou recurso compartilhado foi adquirido/limpo.

O aceite resolve **a ordenação/barreira do componente nesses hashes**. Não prova
efeito real de função custom, transação/timeout/sinais contra PostgreSQL, matriz
conectada37, sandbox de funções, instalação do artefato ou bin014. O TestExecutor
conectado precisa recapturar seu próprio grafo final após terminar/limpar o antigo;
resultados OLD não validam este fix. QA-A integrado permanece separado e pode
reaproveitar somente evidência de componentes com hashes iguais.

**Memória consultada: sim**, resumo do coordenador e handoffs reaproveitados;
nenhuma chamada MCP midtask. G3 integrado continua parcial; G4/G5/G6 não aprovados.

## Arquivos próprios

- `docs/qa/013-deparse-fix-review.md` — este parecer focal.
- `docs/qa/evidence/013-deparse-fix-review.json` — records brutos, TAP/config/grafo/
  outputs/deps e hashes antes/depois; SHA-256 antes de anexar a matriz da revisão:
  `c55eb6dff25830d9cee9f0c76d6940ac760bfcc44b1db9d6a68f2e92e334efa5`.
- `docs/qa/QA013deparse-audit.mjs` — auxiliar reprodutível, SHA-256
  `adb71f760796c4d800662a1da209dce5686aca12e9c724d3fae4ad12da9c5bc5`.

O hash final do JSON/parecer é entregue no handoff; não inserir hash autorreferente
no próprio JSON. Não modificar fontes/testes para repetir este resultado.
