# QA019/X01 — revisão independente de segurança estática

Data: **06/11/2026**. Recorte: código congelado, sem autoria do produto/testes.
Resultado: **NO_FINDING_CONFIRMED_IN_STATIC_SCOPE**. Nenhum finding de produto
confirmado nesta rodada. **Não é PASS de runtime, dos ACs, da story ou do pacote.**
O veredito integrado pertence exclusivamente à QA de execução paralela.

## Escopo, identidade e método

WT exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x01-cli`.
Story observada em `Review`; nenhuma transição realizada. Lidos integralmente:
`AGENTS.md`, `.aiox-core/constitution.md`, `README.md`, story019, ADR0012,
desenho019, implementação019 e seu recibo JSON. Revisados os **11 módulos de
produto** do recibo, `main.ts` preservado e os parsers/matchers/identidades
reutilizados nos caminhos de segurança. Testes/harness finais foram lidos apenas
para rastrear contraprovas; não constituem resultados de testes nesta revisão.

- Freeze de **30 arquivos packages** conferido:
  `cd08199ea0658750f7f14b189dde514f4f7c86a9aaf0c7495e66ac7f09edf0a9`.
  Algoritmo: array de objetos `{path,sha256}`, ordenado por path, Python
  `json.dumps(..., sort_keys=True, separators=(',', ':'))`, UTF-8, sem LF final.
  Apenas source/tests/scripts do conjunto; leases/outputs da QA paralela não são produto.
- Recibo Dev: `docs/implementation/evidence/019-cli-expansion-x01.json`, SHA256
  `3b4562f94e39d28ad843221a70adb99528e4ba327bade925dbb5c4430190e5ca`.
  **12/12 entradas não nulas conferidas**, sendo 11 fontes e o documento Dev;
  nenhum mismatch. Self-hash nulo deliberado não foi contado.
- ADR0012: `88180f0ddf128b5d1bed88caa33f261da0fc281eb7d33561412b143996b28ac5`.
  Desenho019: `d06853063fa4a110e5a3869756e9a26c34c276a382ad559771e0ed96a9749333`.
- Evidência desta revisão: `docs/qa/evidence/019-cli-expansion-x01-security.json`.
  Os hashes individuais das 11 fontes estão nesse arquivo.

## Matriz de inspeção estática

Paths abaixo são relativos a `packages/tenancy/`. As referências a testes
significam **asserção autorada identificada**, nunca teste executado por esta QA.

| Fronteira / contrato | Fluxo inspecionado e conclusão limitada | Contraprova autorada / pendência de execução |
| --- | --- | --- |
| AC2: argv, JSON fechado, duplicatas escaped, prototype, limites | `src/cli/argv.ts:100–171`, `artifacts.ts:14–45`, `index.ts:111–143`, `batch.ts:23–71`, `probe.ts:17–78`. Flags de outro comando/duplicadas e DSNs não viram consentimento; validação estrutural e limites precedem ENV/conexão/escrita. JSON não importa módulos nem aceita callback/SQL. Leitor fatal UTF-8 e limite físico em `artifact-files.ts:38–74`; parsers V1/V2 preservados. | `tests/cli-x01.test.ts:257–354,631–719,733–809,976–987,1031–1104`. |
| AC3/5: intenção externa e SQL canônico | `artifacts.ts:46–156,171–206`: renderização fonte separada do deparse; identifiers quoted/limite63, literal GUC separado, casts/operadores qualificados, colisões antes de escrever. Shared não recebe DDL. Check regenera SQL **e** manifesto a partir do inventário externo e compara bytes; hash atualizado pelo adulterador não legitima SQL, CRLF ou trailer. Não existe caminho de apply/conexão nesses comandos. | `tests/cli-x01.test.ts:356–451,557–620,1059–1075`; goldens próprios V1/V2. `tests/cli-x01.integration.ts:179–185` aplica somente pelo harness; não pelo produto. |
| AC4: preview, overwrite e identidade de arquivos | `artifact-files.ts:16–35,76–138,142–168`: NOFOLLOW/NONBLOCK, ancestrais reais, regular/nlink1, recusa path/inode de input e preexistentes por padrão. Plano inteiro precede staging. Dry-run retorna antes de qualquer primitiva de escrita; overwrite só substitui regular revalidado, não edita in-place. | `tests/cli-x01.test.ts:391–403,455–555,826–851,990–1017`; snapshot e intercepção de primitivas são provas diferentes, ainda a executar. |
| AC4/9: publicação parcial e cleanup FS | `artifact-files.ts:169–224`: staging privado, open exclusivo0600, sync/close, SQL antes do manifesto, link sem overwrite/rename consentido. States são marcados imediatamente após publicação. Cleanup enumera só scratch owned e rmdir do staging; não remove finais nem temporários do usuário. Publicação incompleta ou cleanup falho pós-publicação resulta6; cancel pós-par completo conserva written e resulta5. | `tests/cli-x01.test.ts:854–974`: falhas de promoção/close/cleanup e cancelamento. Não se afirma atomicidade do par nem ausência de resíduo quando cleanup falha. |
| AC6: role/identidade/deps antes de deparse | `doctor.ts:198–298,306–385`, `catalog.ts:234–276`: role efetiva/login, privilégios, memberships, owners, grants e identidade contextual completa inclusive V1 ativo; policy metadata e multiconjunto de dependências precedem `pg_get_expr`. Matchers V1/V2 comparam expressão completa e rejeitam extra-policy/custom/unknown. Nenhum resultado do inventário é promovido a prova do catálogo. | `policy-profile.ts:159–261`, `context-policy-profile.ts:39–192`, `policy-identities.ts:203–233`; `tests/cli-x01.integration.ts:295–330`. |
| AC6: elegibilidade física/planner e lock | `catalog.ts:133–172`, `indexes.ts:15–49`, `probe.ts:146–175`: heap permanente/base, sem herança/partição/generated/custom type/domain/collation; todos os índices são avaliados, não só candidatos leading. Partial/expression/custom AM/opclass/family/proc/operator impedem leitura. Inspeção só de metadata, sem chamar handlers/deparse de índice. LOCK ONLY ACCESS SHARE, re-inspeção e comparação OID/attnums precedem o primeiro SELECT protegido. | `tests/cli-x01.integration.ts:295–313`; fixtures fechadas em `tests/support/cli-x01-fixture-cases.ts:48–75`. Contador independente calibrado/resetado em `postgres-harness.ts:697–710`, observado em `793–797`. Isso ainda não prova execução zero nesta revisão. |
| AC6: contexto SQL e oracle | `probe.ts:59–102,142–207`: A/B canônicos distintos, arrays UUID como conjuntos, oracle não vazio/disjunto e multiconjuntos com multiplicidade. Preflight cobre todas as GUCs; só NULL/empty são ausência. Setters parametrizados LOCAL com ACK exato, savepoint/rollback/ausência entre lados, missing antes/depois, root rollback. SELECT fixo ONLY/LIMIT101 sem WHERE de tenant. Conteúdo oposto/missing com linhas gera finding; stale/overflow não recebe0. | `tests/cli-x01.integration.ts:228–290,315–339`; positivos reais esperam `[0,2,2,0]`, setters LOCAL e root rollback. Negativo de SELECT não substitui esses positivos. |
| AC7: pré-validação total e isolamento batch | `batch.ts:23–72,82–125`: todos os documentos antes de ENV, todas as URIs antes de cliente; 1–16 targets, concurrency1–4,16MiB referenciados, deadline explícito. Paths relativos ao batch, fila FIFO, novo client/socket por alvo, sem descoberta de targets/ENV, recursão ou subprocesso. | `tests/cli-x01.test.ts:733–793,976–987`; `tests/cli-x01.integration.ts:419–488`. |
| AC7/9: precedência, cancel e resultados individuais | `batch.ts:89–147`: cancel interrompe fila/ativos, aguarda workers e conserva reports; cleanup3 > cancel5 > subset deadline6, depois resultados completos3/1/4/0. Misto completo não é partial. Resultado interrupted não é anunciado completed; not-started mantém report/exit null. | `tests/cli-x01.integration.ts:490–544`, incluindo finding anterior preservado, autenticação real antes do sinal e sessão ausente. |
| AC8: índices somente advisory | `indexes.ts:15–31,50–79`, `catalog.ts:148–172`: até4097 observações para detectar excesso4096, somente metadata; attnum/primeira key, flags valid/ready/live, partial/expression, AM e builtin_safe. INCLUDE não se torna leading. Saída não contém nome/OID nem CREATE INDEX; ausência é recomendação, não drift RLS ou promessa de performance. | `tests/cli-x01.integration.ts:343–385`; `tests/support/cli-x01-installed.ts:316–318,381–423`. |
| AC9: privacidade e projeção | `output.ts:158–223,234–264`, `index.ts:137–143`, `session.ts:116–140`, `probe.ts:199–210`: saída reconstrói enums, índices e booleans; nested reports passam novamente pela projeção. Não serializa objetos de erro/cause, SQL/params, DSN/ENV/path, contextos/tuplas ou seus hashes de baixa entropia. Hashes de artefatos offline não são hashes do ProbePlan. | `tests/cli-x01.test.ts:176–180,854–879,903–974,1089–1104`; `tests/cli-x01.integration.ts:38–81`; registro de segredos antes da retenção no instalado. |
| AC9/1: lifecycle e regressão catálogo | `session.ts:35–140`: socket/client próprios, endOnce, listener error, deadline/abort, observação das promises pendentes, rollback/end/socket close antes de reportar; cleanup/broken/deadline não vira0. `main.ts:4–26` propaga sinais e fecha listeners próprios. `doctor.ts` mantém default `fullContextIdentity=false`; delta não introduz SELECT de dados no legado. Imports CLI não dependem de runtime/core Drizzle/Nest. | `tests/cli-x01.integration.ts:135–143,199–225,247–255,514–544`; encerramento finito/ausência de sessões dependem da QA executora. A análise não promete wall-clock rígido de OS/driver. |

## Findings consolidados e lacunas honestas

**Findings confirmados: 0** (critical0/high0/medium0/low0). Não há correção de
produto recomendada sem um fluxo concreto que viole o contrato. Não foram
transformados em findings os limites explicitamente aceitos: admin/DDL/builtins
concorrentes, diretório com writer hostil, oracle stale, TEXT grande antes do
limite aplicado em RAM ou budgets cooperativos.

As contraprovas `cross-side`, `missing-after`, `ack-invalid`, `setter-fail` e
`rollback-root-fail` de `tests/support/cli-x01-fixture-cases.ts:136–138,226–303`
modificam o transporte privado sobre PostgreSQL real. São contraprovas da reação
do cliente a respostas/falhas, **não evidência de vazamento físico da policy**.
O caso físico RLS-off exige finding pré-leitura; não demonstra SELECT vazando.

`K-X01-MISSING-AFTER` e `K-X01-CLEANUP` continuam **BLOCKED/UPSTREAM_BLOCKED**
(`tests/support/cli-x01-installed.ts:354–358,426–429`). Não há PASS sintético nem
prova instalada desses faults. Na leitura do fonte não se confirmou um bypass
real encoberto por essas lacunas: o caminho missing-after verifica qualquer linha,
e o caminho cleanup falho impede sucesso. Isso **não dispensa** o julgamento da
QA integrada sobre AC10/matriz, nem substitui positivos instalados A/B,
missing-before/after e cleanup real. Estes permanecem obrigatórios e pendentes
de evidência da QA executora.

## Handoff à QA executora e ao coordenador

1. Manter os dois casos instalados bloqueados visíveis e separados de falha de
   produto; não somá-los como executados/aprovados.
2. Exigir os positivos A/B com conteúdo distinto/multiplicidade, ausência antes e
   depois, GUCs LOCAL e teardown real na mesma execução, tanto na lane PG quanto
   no pacote instalado. Apenas leitura negativa/permissão insuficiente não basta.
3. Correlacionar resultados ao freeze/tgz X01 novo. A baseline014 (988/88) e PG017
   (16 casos) não aprova X01. Nenhum gate ou resultado dessas lanes é emitido aqui.
4. Somente a QA executora decide gates/runtime/instalação/tipos e o veredito
   integrado. Esta revisão encerra seu recorte estático sem writer de produto,
   correção, transição de status ou nova delegação.

## Execuções, documentação e memória

- **Uma rodada independente**, motivo novo: revisão do código de segurança X01
  congelado, não repetição da revisão anterior de desenho. Leituras/grep,
  `git status --short`, diff CLI restrito e hashes via Python/shasum apenas.
  **Zero execução de source/produto/compiler/lint/test/build/PG/Docker/bin/npm**,
  instalação, rede, benchmark ou pentest; nenhum agente adicional.
- Escritas somente neste relatório e no JSON próprio. Nenhum recurso, sessão DB,
  processo de produto, container ou diretório de teste criado por esta frente;
  não existe cleanup de recurso próprio pendente. Não se afirma ter verificado
  a ausência dos recursos da QA paralela.
- Falhas próprias de instrumentação: `RTK.md` ausente no path herdado; offset de
  leitura fora do arquivo corrigido por leitura integral; cálculo exploratório
  incluiu lease transitório e usou tuplas em vez de objetos no agregado. Corrigida
  a seleção/serialização do hash, sem alteração do freeze ou repetição de testes.
  Não são findings, falhas de produto ou retrabalho de prompt.
- Docs externas **reutilizadas da mesma tarefa**, desenho019 §8 e complemento
  Dev: Node.js26.13.0 (`fs`, `net`, `module`, `crypto`, AbortSignal/lifecycle),
  pg8.23.1 Client/source da tag, PostgreSQL18/runtime-alvo18.6 (RLS, READ ONLY,
  GUC, grants/deps, locks/savepoints, AM/opclass/family/amproc/amop). Nenhuma API
  externa adicional exigiu nova consulta. Consulta documental não é teste.
- Drizzle1.0.0-rc.5, mysql2dev3.24.6, Nest12.3.3 e TypeScript7.0.2 foram apenas
  contexto/pins preservados; não se declarou suporte ou compilação. ADR0010
  continua com exatos quatro TS2420/native1, emissão condicionada/native2 e
  strict/EOPT/skipLibCheck:false; nenhum strict PASS ou waiver de G4/runtime.
- **Memória consultada: sim** — briefing, handoff list read-only e query focal
  X01/cleanup; reaproveitados resumo do coordenador, guards013/014 e contexto
  015–017/ADR0010. Handoffs/sessões paralelas não foram reivindicados ou retomados;
  a tarefa é nova e especificamente delegada, não continuação dessas frentes.
