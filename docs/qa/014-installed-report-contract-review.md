# QA014 — Delta do contrato de relatório instalado

**INSTALLED_REPORT_CONTRACT_ACCEPTED_SCOPED — 05/11/2026.**
**B014-TEST-CONTRACT-01: RESOLVED_CONTRACT_SCOPED.** Nenhum finding novo neste delta.
O shape compartilhado é suficiente para a autoria independente de Dev3/Test2.
Não é aprovação desses fontes, testes executados, runtime, G5 ou candidato local.

## Origem e escopo

Frente já despachada `local-candidate-installed-report-contract-review`;
repetitionDecision `report-projection-delta-only-review`. Revisor independente do
autor do contrato e de Dev3/Test2. Revisão somente da projeção que faltava em B014,
não replay das511+328 linhas nem inspeção do código parcial/WIP.

| Input / reconstrução | SHA-256 |
| --- | --- |
| Novo MD,284 linhas | `cce211feb4f86fc69fa95f8eaf1e1f15f133f996f94e759aad19a140e2856607` |
| Novo JSON | `ba81ce5264604036474e2ad592ba22bdf9456166e772060e6e7cfa6a98b88a97` |
| Blocker B014 JSON | `b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f` |
| QA dos três DESIGN closures, reutilizado | `e388a449c34ffbf7a189c19c096c3fb1c6ecac5c23dda0103f7fcb2e3b19043f` |
| Efeito anterior, base4297 + delta6c27 | `997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1` |
| Efeito novo, somente RAM | `2470b3754ec9b4452e64eeaafbd63e4e6bff3cf370de8cbf202ca03c4574e832` |
| Tipos UTF8 MD↔JSON,65 linhas/15.546 bytes | `2e9c3730f07e9891ba060051236b39a94f70d860ce62b4dbef6265c39306a2ca` |

Lidos MD/schema JSON antes da seleção dos campos e B014§23–67. Conferidos hashes
dos sete inputs referenciados. Reconstrução: precondições antigas10+1, depois quatro
overrides e dois campos antes ausentes, em cópias profundas na RAM. Canonicalização
com objetos recursivamente ordenados, arrays preservados, JSON compacto UTF8,
`ensure_ascii=false`, sem LF. Ambos os hashes efetivos coincidem. A única fence TS
é byte-idêntica às linhas JSON unidas com LF e um LF final; nenhum TS/effective file
foi gerado ou executado. Os14 blocos declarados inalterados conferem por igualdade
e hash, incluindo as autoridades e o controle dos DESIGN closures anteriores.

Evidência detalhada: [014-installed-report-contract-review.json](evidence/014-installed-report-contract-review.json).

## B014 — critério atendido no contrato

O blocker original exigia retorno fechado que permitisse distinguir fatos inválidos
de um run válido apesar dos mesmos caseIds/status, sem expor dados privados.
O delta atende a essa condição nos seguintes pontos:

| Campo / trecho do novo MD | Avaliação independente |
| --- | --- |
| §§1–2:17–38,42–106,109–144 | RuntimeReport, Gates, Diagnostic, LaneReport e uniões CaseResult correlacionadas a CaseId têm shape fechado. Observation diferencia ausência de false/zero; PASS exige observações e validação, não basta o tipo TS |
| ReuseFacts/ConcurrentFacts:71–75,146–157 | Três frames A→B→A com PID positivo igual e ordinais reais; sete eventos de dois frames mais release, PIDs distintos e consistentes, ordem entered<PID<release<settled. O entry pode rejeitar PID/ordem inválidos mesmo com outcome PASS |
| Auth/SQL/TX/Limit:67–77,159–168 | Números e SQLSTATE whitelist chegam ao entry; datasets/metadata/identidade de erro são comparados privadamente pelo produtor real. Fronteira de confiança explícita, sem exigir raw rows ou prova universal contra código hostil |
| PROBES_DONE:98,126,134–144 | Exatamente seis ProgramCaseResults substituem os aliases antigos. Guard real valida nested schema/estado/tamanho e parent preserva fatos em lane.caseResults. DONE com falha não é sucesso; pacote não recebido não vira NOT_RUN inventado |
| HTTP:83–86,185–206 | Método/status/route/completion/redaction e contagens reais comparáveis; oito requests paralelos identificados. Abort não observado é INCONCLUSIVE; fechamento não promete SQL cancel |
| Oracle:87–88,130,208–214 | Baseline18/pós-probes18/final20 só após await do oracle correspondente resolver. Rejeição não reutiliza cardinalidade anterior; três contraprovas fechadas exigem restauração/validação por chamada |
| CLI:89–93,216–237 | Processo nativo separado do JSON projetado; enums/status/codes/checks/scope concretos compatíveis com013. K-CANCEL distingue envio real, sinal de término e exit5 tratado;143 não vira PASS |
| Compiler/gates:48–58,113–120,241–249 | G3 CLEAN0/zero ou exact7/native1 somente biblioteca; G5 install+ci/types/build reais e zero estrito. Erro consumer impede emissão/runtime e preserva NOT_RUN/G5_BLOCKED; PID ausente009 não é PID0 |
| Lanes/children/finalização:27–31,99–106,179–183,256–264 | CLI referencia instalação Nest/exemplo existente, sem outra instalação ou checker fictício. Contadores de filhos/streams e fase entry-return versus wrapper-final evitam alegar groupEmpty futuro dentro do grupo ativo |

**Critério de retomada:** Dev3 conhece exatamente os dados que deve produzir e
transportar; Test2 pode validar variantes, memberships e invariantes numéricos/
temporais do retorno unknown sem ler WIP ou inventar keys. São41 IDs de cenário
declarados (2 core,6 programáticos,20 HTTP,4 oracle,9 CLI), **não41 execuções ou
aprovações**. Cada lane exige somente o conjunto aplicável; caseIds espelha resultados
únicos e não representa contagem de executados.

## Compatibilidade focal e limites

- `src/cli/output.ts:3–9,36–38,65–93` confirma os enums/exits/checks e o JSON real.
  CliFacts é projeção: reportCommand/status/schema vêm de command/status/schemaVersion;
  findings são os codes dos objetos `findings[]`, findingCount seu comprimento;
  checksExecuted/scope mantêm valores observados. Help permanece texto, não JSON.
  Os quatro checks do baseline são verificados como conjunto de checks reais; não
  se inventa uma ordem diferente de execução do CLI.
- `tests/fixtures/doctor-inventory.json` contém um schema e duas tabelas: scope1/2
  é alcançável pelo inventário já autorizado, não nova capacidade de doctor.
- `PostgresFixture.oracleRls:394–399` atribui `evidence.oracleRows` **depois** das
  comparações. `counterproofRls:401–421` detecta, restaura e revalida antes de resolver.
  A projeção usa essas operações fechadas; não requer SQL admin novo. Não usa o
  boolean sticky como evidência de três chamadas distintas.
- Expectativas HTTP e contagens correspondem ao main FINAL já conhecido, com
  AuthGuard/GET/POST/returning e dois writes previstos. Não foram reabertos os11
  templates nem testado esse comportamento agora. Sem rotas extras ou app/tx fake.
- Dados comparados privadamente pelo worker/parent podem chegar como flags e
  contagens sob o boundary de testes confiáveis já aceito. O entry ainda confere
  os fatos expostos; não se exige publicar rows/causas/credenciais para reproduzir
  toda comparação privada.
- Nenhuma nova contradição nas fronteiras de autoridade/ownership/cleanup aceitas.
  O schema novo do pacote é consumido pelo guard compartilhado, sem mudar suas
  actions/permissions, endpoints, callbacks ou predicados de teardown. A definição
  de PROBES_DONE foi substituída explicitamente, não duplicada por outro modelo.
- Erros/partial outcomes continuam representáveis. Ausência de fatos não aprova
  caso obrigatório; PARSE_FAILED/ORACLE_REJECTED/OUTER_RUNTIME_ACTIVE não viram
  zeros/clean por default. Supply chain/licenças não são aprovadas por Gates/AUDIT.

## Preservação, execuções e parada

F014-DESIGN-01/02/03 continuam **RESOLVED_DESIGN_SCOPED pelo QA e388**, reutilizados,
não reabertos nem fechados novamente aqui. AC afetados:2/3/4/6/7; AC1/5 herdados,
sem nova revisão. Código Dev3 parcial e fontes Test2 não foram inspecionados;
nenhuma afirmação sobre completude desses trabalhos.

Execuções, todas classificadas **finding**:
1. Ler blocker e novo MD/schema JSON para revisar somente a projeção B014.
2. Read/hash/JSON stdlib e reconstrução em RAM; conferir4+2,14 blocos, tipos e IDs.
3. Leituras focais dos enums/JSON CLI, inventário e oracle010 para confrontar apenas
   os novos nomes/contagens/aliases normativos, sem rever seus algoritmos ou testes.
4. Patch destes dois novos reports e validação documental de JSON/hashes/readback.

Sem falha de coleta/schema/hunk nesta rodada; nenhuma repetição de gates, pesquisa
ou retrabalho de prompt. **Memória consultada: sim, por reuso** de B014b270,
base997d/QAe388/novo ba81 e QA-C012907c78/FINALs já fornecidos; sem novo lookup,
escrita durável ou handoff.

**Cleanup0 por não alocação:** nenhum TMP próprio, child de produto, grupo gerenciado,
Pool/socket/HTTP/PG/container/rede. Apenas processos finitos de leitura/hash e os
dois arquivos documentais autorizados. Zero JS/npm/TSC/lint/test/build/pack/install/
ci/audit/rede/runtime; zero polling, output/lease/receipt WIP ou recurso alheio.

Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1/Nest12.3.3 e strict/EOPT/skipfalse
preservados. Exact7/native1 não TSC PASS; G5 exige zero, sem waiver; tgz null,
privado/UNLICENSED/licenças pendentes. Parada nos dois reports: somente B014
resolvido no contrato, sem status/ledger/story/plano/source edits, autofix,
runtime, aprovação de implementação/G5/candidato ou novo gate de agentes.
