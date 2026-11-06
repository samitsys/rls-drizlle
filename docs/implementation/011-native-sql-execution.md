# 011 — Primeira execução SQL nativa em snapshot privado

**SCOPED_SQL_RESULTS_INCOMPLETE_SETTER_FAILURE.** Uma única lane SQL executada,
com produção observerv2 FINAL e TestV4 exatos. **Quatro IDs concluídos; caso setter
interrompido; restante não alcançado.** Runtime/runner exit1, `complete:false` e
`sqlSubsetCompleted:false`. Não é G4 PASS, encerramento de HIGH/AC3, G5 ou Done.

## Autorização, revisão e snapshot

Despacho previamente registrado pelo coordenador em
`.aiox/integrated-execution.json`, front `sql-first-native-matrix`: primeira
execução do produto011, diferente de PG010/004 e dos reviews estáticos. Story011
InProgress e autorização expressa de snapshot privado conferidas. Nenhum novo
agente/supervisor, nova execução dos gates da base ou espera por HTTP/CLI.

Inputs congelados:

- Produção FINAL, manifest
  `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`;
  JSON `83989a3b208f25ab7863bd4c93a8b4b644912b7a4d268aed5aa54b1b82ca3ec6`.
- BaseTest v2 `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`;
  overlay V4 `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`;
  JSON V4 `249a59f2fdbd61e5ec06133cf856d54378fdbf15cf0783d00a1ff98db8eda795`.
- Helpers010 `postgres-harness.ts:773ad2ac…6dba9a` e
  `rls-fixture.ts:58f87875…224aae`; SQL/policies/oracle18 originais.
- Pipeline009 inalterado: compiler `bdd3556f…d8b588`, runner
  `3b9be576…bb496`, classifier `74a312cc…c5ae1`.

Snapshot físico próprio, sem `.env`, instalação, symlink para source raiz ou
outputs antigos. Copiados src/tests/scripts completos e configs/manifests/lock/
fixtures/dependências reais. **As cinco fontes de produção raiz em aplicação
concorrente não foram lidas nem copiadas:** seus bytes vieram exclusivamente do
JSON FINAL. Quatro TestV4 futuros, ainda ausentes, foram materializados dos bytes
congelados. Nenhum outro TS/import/include foi excluído ou relaxado.

Grafo capturado: **32 TS reais fora dos cinco targets + cinco produção + quatro
TestV4 = 41 TS**. 5.715 arquivos físicos de dependências; três links internos
do node_modules resolvem somente dentro do snapshot. Nenhum Nest candidate ou
teste observer em autoria foi lido/incluído artificialmente. Hashes/sources/diffs,
inventários e logs reconstruíveis estão no [JSON próprio](evidence/011-native-sql-execution.json).

## Admissão antes do JS — não tsc PASS

Node **26.13.0**, TS **7.0.2**, Drizzle **1.0.0-rc.5**, pg/types **8.23.1**.
`node scripts/compile-checked.mjs test`, uma preparação inalterada:

| Fase | Exit nativo / resultado |
| --- | --- |
| Full checker, 41 TS/grafo660 | **1**, exatamente sete tuplas, zero novas |
| Target checker, 38 TS/grafo657 | **1**, mesmas sete, zero novas |
| Negativos originais removed/repaired | **1/1**, 16 erros esperados em cada modo |
| Emissor condicionado, grafo657 | **2**, mesmas sete; 38 artefatos conferidos |
| Wrapper | **0 / WAIVER_APPLIED**, não compilação estrita aprovada |

Full checker inclui os **21 negativos novos** de implementação, sem TS2578.
strict/EOPT/skipLibCheck:false/noEmitOnError:true originais preservados; somente o
subprocesso emissor usa o controle autorizado pelo ADR0006. Recibo novo validado
por hash antes do runtime: **5.776 inputs e 38 outputs**. Após runtime, os mesmos
bytes continuavam intactos; runner revogou o recibo pelo exit1 e soltou a lease.
Nenhum teste unitário14, lint/build/445units/29MJS/PG19 foi repetido.

## Resultado da única lane SQL

Comando: `node scripts/run-tests.mjs sql`, runner existente sob lease própria.
PG **18.6**, Docker **29.6.1**, imagem pinada
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Role direta `fixture_app`, sem superuser/BYPASSRLS/membership/ownership; oracle
fechado confirmou **18 tuplas antes do caso falho**. Oracle posterior ao setter e
contraprovas de mutação não foram alcançados.

### Assertions efetivamente concluídas — perfil TEXT

1. `AUTH01-AWAIT-CANONICAL`.
2. `AUTH02-REJECT-NO-LEASE`.
3. `AUTH03-TEXT-EXACT-BOUND-VALUE`.
4. `CTX02-03-REENTRY-CLOSED`.

São quatro registros reais `assertions-completed` da lane, **não quatro testes TAP**
nem uma matriz inteira verde. Exercitaram factory/transaction/setup reais,
autorização aguardada, captura canônica/parametrização TEXT, rejeição sem lease,
reentrada e scope fechado. Ainda não provam a matriz SELECT/write/RQB/RLS A/B.

### Falha delimitada, sem atribuição especulativa ao produto

`SQL01-SETTER-FAULT` não concluiu. O report preservado contém
`primary:'PRIVATE_FAILURE'`, `setterFaultEvidence:[]`, `discardEvidence:[]`.
O subpool `setter-reserved-prefix` registrou **created1/acquire3/release3/remove1**,
encerramento confirmado, sem deadline ou erro de end.

Pelo fluxo V4 imutável, a terceira aquisição é o checkout da factory: versão/
role/PID, linguagem/USAGE, **DO preparatório e current_setting NULL já haviam
passado**, e a factory já fora construída/autorizada. A falha está depois desse
checkout e antes do borrow de substituição; isso **não identifica** se falhou
preflight/setter, formato público do erro, SQLSTATE/texto, contagem ou descarte.

**SQLSTATE42602 e expected do setter não foram comprovados nem refutados pelo raw
disponível.** O teste só publica o objeto `observed` após sucesso total e
`executeRlsFixture/main` reduzem qualquer assertion/erro a `PRIVATE_FAILURE`.
Não foi recuperada uma causa que não foi registrada. Essa limitação é de
instrumentação/observabilidade do teste, **não finding confirmado do produto**.

Encaminhamento concreto: **TestAuthor011 deve fazer a triagem da falha nativa**, com
Dev011 somente se a causa demonstrar defeito da produção. Para uma execução futura
justificada por mudança/finding, preservar estágio e código/flags sanitizados de
falha no record, sem query/params/message/detail/stack/cause/segredos. Não mudar
expected42602, tolerar erro arbitrário ou repetir agora só para produzir relatório.

Dos **20 IDs únicos planejados**, quatro concluíram, um foi interrompido e **15
não foram alcançados**. TEXT/UUID/override de SELECT/RQB/raw/writes/upsert/bulk,
savepoints106/107/RETURNING, dirty-session/discard, A→B→A, overlap, timeout,
roles, GUC/handle limits e contraprovas de fixture permanecem sem resultado desta
rodada. O JSON discrimina os IDs; nenhum skip/fallback/recuperação os tornou verdes.

## Cleanup e limites de processo

Cleanup ocorreu no mesmo ciclo, **sem rescue**. Subpools:
authorization created1/acquire7/release7/remove1; setter created1/acquire3/release3/
remove1; ambos com end confirmado. Host Pool: leases0 antes/depois, clients0,
poolEnded:true, poolErrors0/clientErrors0. Nenhum Pool não confirmado.

Child/grupo **PID=PGID65410**, childExit1, signal:null, groupEmpty:true,
sem timeout/escalation; ausência também conferida por ID após o run. O wrapper,
compilers e cada comando Docker **não têm PID individual registrado**: não se
inventam metadados nem se repete execução para capturá-los. Compilers síncronos e
comandos do harness foram aguardados; a prova de grupo é a do runtime registrado.

Container `13bcdf8c0f207f42d6def22c64a786bc44b43773e74a25d0c4d53f8dbf8c01f3`
e rede `4aff4073db9703fca60ed345249acdeff9b485d8c482e921946f52a9f1b098cd`
ausentes, conferidos independentemente por filtros exatos. Porta62279 sem listener
por lsof. Backend host registrado131 pertence à fixture já removida; PIDs do setter
não foram serializados. TMPs de helper/negativos/lease e snapshot/deps próprios
removidos com ausência verificada; detalhes e raw de ausência no JSON.

## Ledger e handoff delimitado

- Uma leitura inicial do registro assumiu `fronts` como objeto: TypeError/exit1,
  **falha própria de leitor**, corrigida por leitura existente; nenhum teste repetido.
- Captura/selagem do snapshot exit0; prepare wrapper0; auditoria pré-runtime exit0;
  **uma lane runtime1**; auditoria de integridade/ausência exit0; arquivo de
  evidência/cleanup final conforme JSON. Sem rerun para parser/PID/relatório.
- Nenhum source/test/candidate/QA/story/plano/pin/manifests/registro de coordenação
  ou output raiz alterado. A aplicação raiz concorrente não foi usada como prova.
- **HIGH observer continua runtime-PENDING:** listeners client.error do TestV4
  podem mascarar OLD; não substitui a contraprova OLD/NEW separada.
- **AC3 secundário oculto BLOCKED, sem aceite humano. G4/G5 sem waiver.**

Handoff: **SCOPED_SQL_RESULTS**, quatro IDs com evidência nativa e falha setter
não classificada; triagem de teste necessária, matriz restante pendente. Nenhuma
concessão de QA-B final/Done. Memória consultada: **sim — contexto coordenador e
reviews/hashes anteriores reaproveitados; sem MCP midtask**.
