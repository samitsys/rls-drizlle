# 015 — F5: fixtures e proveniência dos findings Q6

Estado: **AUTHORED_PENDING_QA**. Uma execução por Q6-UNIT-01/03/04, sem
autoaprovação, execução de gates ou transição de story. Worktree `rls-context`.

Lidos `docs/qa/015-context-fixes-review.md` e os casos bounded de
`docs/qa/evidence/015-context-fixes-raw.json`. Q6 observou680 testes/651 pass/29 fail;
lint0 warnings e checker nativo1/exatas7/zero locais são **resultados Q6**, não
resultados desta fonte corrigida. SQL/HTTP/G5 não foram executados por aquele gate.

## 1. Q6-UNIT-01 — contraprova uppercase válida como negativo

`tests/context-runtime.test.ts` deixa de aplicar `.toUpperCase()` ao accountA
somente numérico. O caso usa fixture local independente
`01234567-89ab-cdef-0123-456789abcdef`, sem alterar IDs sintéticos globais.

Dentro do mesmo caso parametrizado, novos asserts exigem formato lowercase
canônico no seed, bytes diferentes após uppercase, letras A–F e falha do formato
lowercase no valor resultante. Permanecem `CONTEXT_RESOLUTION_INVALID`, instanceof
TenancyError, callback proibido e acquire0. Não se converte o teste em positivo e
não se atribui bug ao codec. Nenhuma alteração de src R/D ou tolerância.

## 2. Q6-UNIT-03 — closure real do fixture tooling

Delta autorizado somente em `scripts/checked-tooling.test.mjs`, função `fixture()`:
copiar o diretório `src/context` inteiro, pelo mesmo `fs.cpSync` já usado para
drizzle/nest, em vez de copiar apenas tenant-scope.ts. Isso inclui config.ts,
context-scope.ts e values.ts e preserva futuros imports internos dessa closure.

Não foram alterados classifier, emitters, config/noEmit/flags, sete tuplas aceitas,
negativos16/16, receipts, supervisor, leases, runtime nem expectativas stale/zero/
deleted/symlink. Os oito TS2307 e quatro TS7006 descritos por Q6 pertenciam ao
sandbox incompleto; não foram adicionados à allowlist nem tratados como falhas do
checker integrado, que Q6 observou sem locais.

## 3. Q6-UNIT-04 — binding histórico002 sem congelar source015

### Artefato H1 read-only e fonte de verdade

Arquivo já materializado pelo coordenador:
`docs/testing/snapshots/002-tenant-scope.test.ts.txt`, **19082 bytes**,
SHA-256 `58e5def21a03929c9574c2302df8901b8da5953c2dca2f8ddea51effc8f273f8`.
Esse valor completo foi conferido por hashing read-only e coincide com
`002-qa-rereview.json.input_hashes[packages/tenancy/tests/tenant-scope.test.ts]` e
registro H1 read-only do coordenador. Nenhum acesso à árvore de origem foi feito.
A correção de transcrição do prompt não mudou a tarefa nem motivou teste extra.

O snapshot é texto histórico: **não é importado, compilado ou executado**. Nenhum
byte seu ou dos logs/gates002/005/Q6 foi escrito nesta execução.

### Corpus e validator

O fixture interno `core-002` ganha `sourceSnapshot` com exatamente sourcePath,
path, sha256 e bytes. Os seis `priorEvidence` apontam explicitamente por
`sourceBinding: core-002`, mantêm gate/run002 e explicam o escopo histórico, sem
aprovação da suíte015 atual. SchemaVersion, case IDs, historicalTests.path lógico,
joins/fontes independentes, estados specified/blocked e evidence:null não mudaram.

O validator passa a exigir:

1. Mapping EXATO do source lógico `packages/tenancy/tests/tenant-scope.test.ts`
   para o snapshot H1 acima — sem seleção de arquivo pelo caller, alias ou path
   arbitrário. Campos extras/ausentes e bindings em fixtures futuras são negados.
2. Hash canônico do input002 igual ao hash de sourceSnapshot e SHA-256 do conteúdo
   H1; bytes19082 também são conferidos. Não se substitui o hash002 pelo hash live.
3. Associação independente de títulos por cada um dos seis core IDs (25 títulos
   no total), sem duplicatas, empréstimo cross-ID ou expansão de sourceIds. Todos
   os títulos referenciados precisam estar efetivamente no snapshot.
4. Source live ainda existente e todos os títulos históricos requeridos presentes
   nele; seu conteúdo pode evoluir e seu hash não é fingido como execução002.
5. Os seis subcases core continuam obrigatórios pelo oracle literal
   `/required core subcase/`. Os seis negativos de substituição por HTTP planejado
   não foram removidos nem tiveram o expected afrouxado; um H1 válido permite que
   cheguem novamente a esse oracle, em vez do hash live/global incorreto de Q6.

O stale proof criptográfico foi **preservado**, agora adulterando o snapshot de
uma cópia owned e exigindo `/core tests match recorded 002 evidence/`. Não se
aceita apenas presença de títulos/contagem como substituto da criptografia.

### Fixtures e novas contraprovas autoradas

`copyCorpusInputs` copia H1 na sua topologia própria para fixtures de validação,
inclusive joins independentes. A fixture de root lookup também copia H1, mas
continua intencionalmente sem as demais fontes canônicas para seu negativo.

F5 acrescenta **17 registros de teste previstos**, não executados:

- **11** mutations com oracles específicos: snapshot ausente, hash ausente, campo extra,
  source lógico trocado, path live usado como snapshot, hash stale, byte count
  errado, prior binding de outro fixture, títulos cross-ID, sourceIds cross-ID e
  texto de escopo fingindo aprovação atual;
- **1** positivo de evolução do source live sem promoção de estado/evidence;
- **2** negativos de empréstimo dos bytes live, com/sem adulteração do input_hashes em
  **cópia descartável** do run002 (nunca o registro real);
- **1** alias de path com bytes e digest idênticos que ainda deve ser recusado;
- **1** remoção de título live mantendo H1 válido;
- **1** ausência do source live, sem fallback para a fonte arquivada.

Cada contraprova nova valida sua baseline antes da mutação. Os seis negativos
required-core, o positivo HTTP adicional, joins e mutações anteriores permanecem.
A fixture uppercase e o copier tooling não adicionam registros de teste; corrigem
os casos existentes. Totais globais futuros dependem também de F4/F6 e descoberta
do runner — não se afirma697 testes aprovados ou qualquer count observado novo.

## 4. File List e SHA-256

Somente estes quatro arquivos existentes foram escritos, além deste relatório:

| Path | Antes | Depois F5 |
| --- | --- | --- |
| packages/tenancy/tests/context-runtime.test.ts | `37439c9a03363d2ec0d6904c44020f1a44686670b3e0ac98ee96c46295ba42dd` | `5d214db76278617264a216507b4d646bdfc23d8ba8da7d97db6c62a67ecbde9e` |
| packages/tenancy/scripts/checked-tooling.test.mjs | `c96e5f3b4add27de69c6b2d01330b370d82a8a0ac79672fb7c4856c830fd28c1` | `68e46a6c7ca912033d2c4b0fc257be97545bf19c697c4f04a7954640853c9cc7` |
| packages/tenancy/tests/verification-corpus.test.ts | `b802f73b6433133bd7a52825ac7cacbf26a8383486009b6eaa90cf15dc0b4880` | `b71f6f9794232cfa5923a3e311592374ff365cd1e629b4efacd8419ad97f0a6b` |
| docs/testing/verification-corpus.json | `cf12cde4d0f027b27ab12fcc1314641ee330b54317342cfa60839ac0b6e9a977` | `448b6c757c0d9875459a0abf3a7031801b93ed4cab1a09de3fc46a2ca5499dca` |

Hashes antes/depois read-only também confirmaram preservação de:

- H1: `58e5def21a03929c9574c2302df8901b8da5953c2dca2f8ddea51effc8f273f8`;
- `docs/implementation/evidence/002-qa-rereview.json`:
  `c2c7093c9ffdab84871421b09c9593277d6136486af4882c1841983159f9d6c2`;
- `docs/qa/gates/002-library-foundation.yml`:
  `412a8c8de4b90f0d739bbaa17aaa2b125d628815088b703692b0c39954f00794`.

Não houve escrita em src, SQL/HTTP/outros testes, harness/coletor/runner, manifests,
lock, base flags, pipeline de produção, reports anteriores, stories/registro ou
snapshot Q6/H1. Nenhum arquivo adicional de checkout foi necessário.

## 5. Devolução para QA8

QA8 deve incluir **o H1 existente** na nova topologia de overlay/manifesto, além dos
quatro sources novos e demais fixes F4/F6 coordenados. Não copiar receipt antigo.
Próxima revisão independente revalida lint/typecheck e suite integrada: expectativa
de exatas7 upstream/zero locais continua requisito, não evidência nova. O fixture
tooling completo deve alcançar os oráculos de stale/zero/deleted/symlink sem
inventar checker verde. Os corpus negativos devem falhar por seus oracles próprios.
Build/SQL/HTTP/G5 continuam sujeitos aos gates e à admissão posterior; G3
nativo1/exatas7 não é PASS e G4/G5 não recebem waiver.

**Zero compiler/lint/test/build/install/PG/SQL e zero subagentes/Git mutation.**
Somente leitura focal, patches e hashing; nenhum recurso de teste foi criado por
F5, portanto não há cleanup runtime pendente desta autoria. Uma execução de
remediação por findings reais, sem repetir T2/F2 ou investigação011.

Memória consultada: **sim** — contexto Q6/H1 conciliado e busca dirigida sem evidence
nova útil; históricos não foram usados como PASS atual. Correção de transcrição é
registro do coordenador, não finding de produto. Parada: lote T autorado em
AUTHORED_PENDING_QA; não fecha finding, não promove casos nem aprova entrega.
