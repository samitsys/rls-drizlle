# TestAuthor011 — candidato v4: setter fault, TEST-011-02 e TEST-011-03

**STAGED_ONLY / autoria FINAL do delta, sem merge, apply ou QA PASS.** Story011
permanece Draft. Runtime, SQL nativo e G4/G5 **PENDING**. V4 tem feedback noEmit
native1/sete tuplas exatas/zero novas; **não tsc PASS**, G3 integral ou emissão admitida.
Somente este relatório e
[`evidence/011-setter-fault-test-candidate.json`](evidence/011-setter-fault-test-candidate.json)
são novos registros no checkout. Os registros v2 em revisão não foram alterados.

## Base, ownership e hashes

- Base v2: manifest `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`;
  JSON `c4336af558d13d02a95639944e21ff01baf6acb7798d8690923195181b7d8551`.
- Único target alterado, **só no TMP**:
  `packages/tenancy/tests/sql-executor.integration.ts`; baseline real continua
  **ausente / SHA null**. Candidato pai v2:
  `cf8df2d82f9a4022541da3708bf8e40d1360e36eca49518f2adb6f0eb6317a99`.
- Pai imediato v3: manifest
  `4d0d63117cd88a3dd2a674572331fbc35eb25ae94fc8be31c321ce92c25131f2`, source
  `9e651b70cda87b5f781dd3fd7c9f4a53a425c8558bc11287dce31b2d634c640e`.
- Novo source integral V4: **43.509 bytes / 657 linhas**, SHA-256
  `e15c07e9e53c5a1e64cf9818181ef58becba9a12cfe779a9c94bc35d1209b257`.
- Diff contextual v3→v4:
  `ee2a91f528d87e6e31271541c1fbce53ed60e44cead7caa7f24d167784fd1d90`.
- Diff cumulativo v2→v4:
  `407689d951bf86ce819ae1a5d9fa28c7873289a902e218593d009c2cdf4c8baf`.
- Manifest do overlay de quatro candidatos, **não integrado**:
  `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`.
- Outros três candidatos, seus 14 grupos unitários e 21 negativos não mudaram.
  Os 19 IDs SQL anteriores permanecem; há **um novo ID**, total20, todos com
  execução pendente. Produção continua no manifest
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.

O JSON preserva UTF-8 integral do source novo, pais v2/v3, diffs v2/v3→v4 e diff
desde `/dev/null`, tamanhos/hashes, oracles e recibo de cleanup. `history[0]` conserva
os bytes exatos do JSON v3 (`d398e9ebebcd37b15550cebb4b6a87846183002fb5453334fca1fb40716812d3`)
e relatório v3 (`44514cb3fd6b857c1ad9ee15f47ecf7af3c1b7bd42ad909d0b636161656af784`).
V2 e produção foram confrontados antes/depois; nenhum source real ou registro deles
foi escrito. Não há promoção retroativa do source v3 a tipos/runtime aprovados.

## Grupo 1 — SQL01-SETTER-FAULT: AUTHORED_RUNTIME_PENDING

Autoria baseada no desenho FINAL
[`011-setter-fault-design.md`](011-setter-fault-design.md), fontes REL_18_6,
commit PostgreSQL `724edf9bde9d356724ad384a2e196edc3c9f80f7`.
Não se repetiu pesquisa upstream nem se executou o protocolo.

Caso futuro obrigatório, no mesmo helper `ownedPool` v2 max1:

1. Oracle fechado confirma baseline/policies de 18 tuplas. Borrow preparatório
   confirma PG18.6 (`180006`), login direto `fixture_app`, PID P0 e uma linha
   PL/pgSQL trusted com USAGE efetivo. Não corrige ACL/grants.
2. Executa o DO **constante de teste**, carrega a reserva `plpgsql` nesse backend
   e exige `current_setting(key,true)` **NULL**, não string vazia. Nenhum setter
   preparatório ou contexto de tenant de sessão é criado. Borrow é liberado uma
   vez, normalmente após sucesso e descartado se a preparação falhar.
3. Pool total1/idle1/waiting0. Eventos públicos ligam o lease da factory ao mesmo
   objeto preparado/P0, sem query em listener, patch ou uso SQL do handle devolvido.
4. Factory REAL011 recebe `settingKey:'plpgsql.fixture_tenant'`, relations nativas
   e authorizer contado que resolve claim para A. A callback apenas contaria work.
5. Rejeição exigida: **DrizzleQueryError do setter**, query fechada igual a
   `select pg_catalog.set_config($1, $2, true)`, params canônicos conferidos somente
   em memória, cause nativa com **42602** e message/detail do prefixo reservado.
   Esses campos são públicos nas declarations RC.5 inspecionadas. Erro arbitrário,
   preflight/DO/validação/timeout ou sucesso não satisfazem as assertions.
6. Exige authorize1/acquire1/work0, mesmo client preparado, release da unidade
   uma vez com sinal público de descarte e end/remove de **P0** uma vez cada.
   O deferred é exclusivo desse objeto P0; não substitui nem altera a espera
   terminal por gerações do `ownedPool` v2. Falta de evento excede o prazo e falha.
7. Novo borrow deve ser outro objeto/PID e observar P0 ausente em pg_stat_activity
   antes do oracle admin fechado. Sem query na transaction que falhou. Oracle
   exige novamente as 18 tuplas/policies, sem derivar expected da leitura app.
8. Controle positivo obrigatório: nova unidade nativa B com tenant/tupla B exatos.
   Oracle posterior e fechamento terminal do Pool precisam concluir antes de
   adicionar `done('SQL01-SETTER-FAULT')` e evidência sanitizada.

O SQLSTATE, textos nativos, disponibilidade/ACL da linguagem, ordering de eventos
e ausência do backend são **expectativas falsificáveis de fonte**, não observações.
Qualquer divergência falha; não há skip, fallback, GRANT reparador ou alteração
antecipada de expected para acomodar um resultado ainda não executado.

Somente PID/flags/código/contagens podem entrar na evidência runtime. Query, params,
message/detail, stack, cause e DSN brutos **não são serializados**. Statements ficam
no source reconstruível, não são trace de SQL executado nesta chamada.

A lacuna de **autoria** foi substituída pelo caso real candidato, mas o setter
continua **NÃO PROVADO**. `complete:false` e exit1 retidos por AC3/sinais impedem
green global fictício. O ramo negativo e o controle B devem ser executados no SQL
nativo futuro; fixtures de tipos ou fakes não os substituem.

## Grupo 2 — finding superveniente TEST-011-02

QA FINAL v2 fornecido pelo coordenador: JSON
`60438b26eb0faaa22ee15c3bfed9e54f647dfb34ac67acbfd9fa0a536e9e4478`.
TEST-011-01 foi aceito **estaticamente** pelo QA nesse manifest v2; sua implementação
`ownedPool` foi preservada **byte a byte**. Não é aprovação runtime do shutdown.

Correção candidata de TEST-011-02, em `TX01-SAVEPOINT`, para TEXT/UUID/override:

- SELECT externo exige exatamente `{ id:106, tenantId:a, value:'nested_ok' }`
  depois que o nested bem-sucedido finaliza.
- Após o nested que insere107 e lança rollback, outro SELECT externo exige a
  mesma tupla106. A107 deve continuar ausente; GUC externo continua igual a `a`.
- DELETE106 agora usa RETURNING completo e exige exatamente aquela tupla, antes
  do oracle admin baseline. Não aceita DELETE de zero linhas nem inferência de
  que106 sobreviveu só porque o dataset final voltou a18.

Expected vem dos inputs fixos do caso, não do resultado. Nenhuma nova API, tabela,
seam, policy, grant ou fixture. **SOURCE_FIX_AUTHORED / REVIEW_PENDING**; sem
contraprova runtime e sem encerramento do finding pelo autor.

## Execuções v3 — histórico preservado

1. Leitura do desenho/contratos públicos e materialização/hash da base v2: exit0;
   novo motivo de autoria do gap existente, sem execução dos candidatos.
2. Patch somente no TMP: caso setter + assertions do savepoint. O segundo grupo
   veio de **finding real** comunicado durante a tarefa; orientação complementar
   registrada como **retrabalho de prompt superveniente**, não rerun por status.
3. Auditoria estática/diffs/manifest/IDs/immutabilidade: exit0. Sem clone JS,
   ORM fake, monkey-patch, internals ou consulta ao harness013/Nest012 em escrita.
4. **Não houve novo checker/noEmit, setup de dependências ou Node.** Declarations
   públicas foram conferidas read-only. O native1/sete tuplas de v2 é só histórico
   daquele source: não valida os novos trechos. Tipos novos aguardam checker integral
   futuro, com Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1 e todos os flags rigorosos.
5. Selagem serializa bytes antes de remover o TMP próprio; ausência confirmada na
   mesma execução. Zero compiler/test children, clients, Pool, DB/PG IDs, sockets
   ou listeners criados. Recibo no JSON; nenhum recurso alheio remediado.

AC3 nativo continua **BLOCKED**, ajuste humano **não aceito**. Sinais do produto
PENDING. Não houve emissão, transpile, runtime, SQL/DO, teste, install, lint/gates
globais, alteração de lifecycle ou autoaprovação QA/G4/G5.

Merge somente após review v2 e review deste delta, base009/010 Done, QA-A aceita,
Ready/ownership e autorização expressa de apply. Conferir o hash pai v2 e ausência
dos quatro targets; drift exige parar/rebase revisado, nunca sobrepor arquivos.

**Memória consultada: sim, reaproveitada** do histórico/resumo delegado. Sem nova
operação MCP midtask, handoff consumido ou spawn.

## V4 — finding TEST-011-03: descarte observado por unidade

**Motivo novo: finding MEDIUM real**, não rodada por status. Lote FINAL do QA
`docs/qa/011-staged-sql-tests-static-review.md`, JSON
`6ac311c16f07f6c0dd44e337516f90062f185894da0f7a2fccc075e363ef92c8`.
O autor entrega **SOURCE_FIX_AUTHORED / REVIEW_PENDING**, não encerra o finding.

Alteração nos dois casos existentes, nos três perfis TEXT/UUID/override:

1. `armNativeDiscard` instala listeners antes da unidade. O primeiro acquire
   público captura o PoolClient real; no preflight, deve ser o mesmo objeto
   preparado com sessão suja. No erro de work, o PID é consultado no tx nativo
   antes do throw conhecido, além da captura pública do client.
2. A testemunha é **nova por unidade e vinculada a um só client**. Exige acquire1,
   release1 e sinal público literal `true` de descarte desse objeto. Só então
   aguarda **end1 e remove1 desse mesmo client**, com prazo 6s; falta de evento,
   sinal errado ou contagem errada falha, não satisfaz o caso.
3. **Oracle independente contra remoção automática:** release normal/RESET não
   produz o sinal literal true exigido pelo adapter congelado `release(true)`.
   Mesmo que idle/lifetime/maxUses remova o client depois, o caso falha por falta
   desse sinal antes de aceitar remove. Não se depende de uma janela curta de
   tempo nem se afirma desabilitar opções não verificadas. O idleTimeoutMillis=0
   já existente continua; o corpo/config de `ownedPool` não mudou.
4. Listeners só registram eventos/identidade; não executam query, release, end ou
   RESET para produzir a remoção. O wait é posterior à rejeição esperada e deve
   concluir antes de B e antes do Pool.end do caller. Dispose remove somente os
   listeners próprios, sem operação sobre a conexão.
5. No preflight sujo igual/diferente, permanecem erro exato e work0. Após cada
   falha, oracle fechado exige as18 tuplas/policies; a próxima unidade **na mesma
   factory** B precisa de exatamente um acquire de objeto novo e da tupla B completa
   conhecida. O caso de erro A exige o mesmo descarte antes desse controle B.
6. GUC externo vazio e oracles finais permanecem. Evidência runtime adicionada
   contém apenas perfil/kind, flags e contagens; o PoolClient é removido por
   destructuring antes de formar o objeto serializado.

Assim, GUC vazio, rollback, PID diferente ou contadores apenas no shutdown não
podem sozinhos satisfazer o claim de descarte. Sem driver/ORM fake, hooks de produto,
casts, mudanças de grant/policy, novo helper fora do target ou bypass de RLS.

**Preservação por hash:** o corpo integral de `ownedPool` é o mesmo de v2/v3,
SHA `f35c99eb876170591895062ff80ef38d94af21d78a1ec71c838a01e0669f68af`;
condição terminal atual e guarda de teardown de TEST-011-01 não foram reabertas.
Setter inteiro e assertions106/107/RETURNING de TEST-011-02 permanecem; continuam
14 grupos unitários,20 IDs SQL e21 negativos, sem testes nativos executados.

### Feedback e execuções V4

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Leitura do lote FINAL, captura v3 e materialização | **finding TEST-011-03** | exit0; histórico v3 preservado; somente integração candidata modificada |
| Snapshot físico próprio | Mesmo finding, feedback útil do overlay completo | exit0; quatro candidatos V4 + cinco sources FINAL de produção + core/tipos e **sealed010 original**, não harness013 atual |
| Node version / showConfig | Conferir engine/flags originais | exits0, Node26.13.0, strict/EOPT/noEmitOnError, skipLibCheck:false; sem novo alias/exclude |
| Um checker V4 `--noEmit --listFiles` | Mesmo finding; inclui também trechos v3 antes não checados | **native1; sete tuplas completas ADR0005/0007, zero novas/locais/TS2578;635 arquivos; zero JS emitido** |
| Auditoria de source/diffs e selagem | Mesmo finding, conferir imutabilidade e reconstrução após cleanup | bytes/logs/argv/config/grafo preservados no JSON; TMP próprio removido na mesma execução |

Não houve erro próprio novo nem repetição do checker V4. Pins continuam
Node26.13.0/TS7.0.2/Drizzle1.0.0-rc.5/pg-types8.23.1; árvores físicas de dependências
coincidem com os digests congelados. O snapshot inclui todos os seus TS e herda
todos os flags da base; é focal declarado, **não o programa integrado atual**.
Fonte e API públicas do Pool são reais; o compilador não executa seus eventos.
O native1 preservado **não é tsc PASS, G3 integral, G4/G5 ou admissão de emissão**.

**Viabilidade/contraprovas nativas PENDING:** executar, após liberação, descarte
correto nos três tipos de falha e rejeitar controles de release normal+RESET ou
remove tardio por rotação, remover client errado, faltar end/remove e duplicar
release/acquire. Não se executou clone/fake para afirmar essas propriedades.
O sinal literal true e a ordem real dos eventos também precisam da lane nativa.

AC3 permanece BLOCKED e **não aceito** pelo humano; sinais do produto PENDING,
setter42602 continua hipótese própria AUTHORED_RUNTIME_PENDING. `complete:false`
e exit1 continuam. Nenhum runtime, DB/DO, emissão/transpile, pack/install, gate
global, apply, mudança de story ou auto-QA ocorreu. Filhos do checker foram
aguardados; TMP/PIDs próprios ausentes e PG IDs criados0 no recibo.

Handoff V4 é para **QA delta independente** e merge futuro condicionado a v2/base
Done/QA-A/Ready/ownership/autorização expressa, com conferência dos hashes e quatro
targets ausentes. Memória reaproveitada; nenhum MCP midtask ou spawn.
