# QA013 — revisão final delimitada do CLI

**PASS_SCOPED — AC1–6 atendidos no recorte de CLI-fonte inventory/doctor-v1 e
G6 mínimo explicitado abaixo. Nenhum finding novo.** Revisão independente dos
autores de produção, testes e executor PG; conclusão própria por leitura de código,
oracles e auditoria dos registros nativos, não ratificação de labels autorais.

Não é CLI instalada, release, suporte TLS, certificação RLS, G3 integral/G4/G5,
aprovação011/012 ou aceite humanoAC3. Não depende de Nest012. Status/checklist da
story são do coordenador; esta revisão não os alterou nem impôs reexecução por
status administrativo ainda em atualização.

## Proveniência, fontes e identidade

Execução pós-fixes auditada: `docs/implementation/013-postfix-pg-execution.md` e
`docs/implementation/evidence/013-postfix-pg-execution.json` (**482514 bytes**), SHA
`5c460020a741b6222edbca42cd77012e1a1bbdb8f21711e657cbfc4ae3b5ad7a`.
Driver inspecionado integralmente, **não executado pelo QA**:
`docs/implementation/evidence/013-postfix-pg-driver.mjs`, SHA
`5e15be5c1a6555d55d3156595e795b1b7130b54ceeb2c72ef59152e7860fbfd4`.

Remover somente finalAuditAppend do JSON recupera os479237 bytes/SHA
`ef9b5abf5a1ba5f311826a8b95a24e311d8b04e9b7c49f7c3eb87cc40f5198b4`
gerados antes do adendo. Nenhum raw OLD foi substituído ou reinterpretado como
execução do FINAL. Conferidos26 inputs de source/config/SQL/JSON/manifest/lock,
iguais à execução pós-fix e ao QA-A anterior quando aplicável, antes/depois.

Reaproveitado QA-A delta **445/445/lint0/build60** em
`docs/qa/evidence/009-010-lint-delta-review.json`, SHA
`5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
Inclui profile119, deparse37, cleanup30 e parsers/renderers/argv atuais. Sem rerun
root445/119/37/30, gates, PG010/004 ou matriz37. A execução PG foi de executor
distinto; este QA verificou os raw e seu código de prova, sem se atribuir a autoria
daqueles testes ou das execuções.

| Source atual em `packages/tenancy/` | SHA-256 |
| --- | --- |
| `src/cli/main.ts` | `5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692` |
| `src/cli/catalog.ts` | `a7b4631c33cd4be25ca429f6e668244295c66ddfa18117d49d59d027e5199058` |
| `src/cli/doctor.ts` | `a651fe8059fec193a676b07c70f8b2c9e193fc4d59782ceabfa11d69bb0acb80` |
| `src/cli/policy-profile.ts` | `761e502e7e4308ebb00b3da3ebb3653a582af4f766925e5cccdb539bf46a0d9b` |
| `src/cli/index.ts` | `d15d4f277702029309555c01c64ff43b459a7190985926e91a58bf916043a939` |
| `src/cli/inventory-cleanup.ts` | `8e28801c50c0d3b60faa03c4aed0b72f6e4e978b4ede3729aa269845cbc0cc3c` |
| `tests/doctor.integration.ts` | `4791c50c907f9ed322e03ba3106f0edca7a7be6d3f85555426ff243e16b0d6ec` |
| `tests/support/postgres-harness.ts` | `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a` |
| `tests/support/rls-fixture.ts` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |

Demais hashes integrais no JSON próprio. Mudança posterior de AGENTS para
continuidade/prevenção de retrabalho e eventual atualização administrativa da
story não são drift desses sources; foram separadas das evidências imutáveis.

## AC1–6: requisito, prova e conclusão

| AC da story013 | Prova avaliada | Conclusão |
| --- | --- | --- |
| AC1 — JSON v1 estrito, sem config executável | Parser/tests atuais por hash, corpus unitário do QA-A, runner offline histórico e B18 atual; identifiers separados, parametrização e sem import TS/.env. Duplicatas/quoted/UTF8/limites/coerência e emptyIntent permanecem no contrato revisado. | PASS para validação declarativa; não descobre schemas sensíveis não declarados. |
| AC2 — argv/help/JSON/exits/single target | argv/output/main inalterados e testes atuais;57 CLI reais cobrem0–5, sem6; B18 observa ausência de conexão no endpoint selecionado por toda vida do processo em5 cenários. Help é texto mesmo com json/help. | PASS CLI ESM direta. Bin instalado/mesmo digest fica014, conforme AC2/6. |
| AC3 — catálogo real read-only |37 fixtures atuais, login runtime, catálogo/roles/grants/RLS e negativos; três traces wire íntegros com BEGIN READ ONLY REPEATABLE READ/search_path fixo/ROLLBACK/Terminate e consultas fechadas. | PASS no perfil PG18.6 observado; não executa probes/dados/DDL/DML do operador. |
| AC4 — perfil/limites honestos | Duas capturas runtime independentes antes do primeiro positivo; três templates fixos TEXT/UUID/override.19 drifts e16 casos não conclusivos; positivos e mixed findings preservados. Gate metadata/dependências antes de deparse já revisado, mesmo hash. | PASS: ausência/custom/unknown nunca vira conformant; nenhuma equivalência universal de SQL. |
| AC5 — contraprovas/canários/erros | Oracles fixos da matriz e assertions de canários/shape/exit no teste independente; auth real errada, resets nativos connect/query/rollback, timeout e sinais atuais. Root cleanup30 e projeção pública fixa já revisados. | PASS delimitado: falhas observadas e fronteira de sanitização; sem afirmar que foram injetados errors driver arbitrários ou falha nativa de FileHandle.close/client.end. |
| AC6 — empacotável/lifecycle/filhos/cleanup | CLI fora do barrel, pg existente, shebang/build local60 por reuso, processos reais SIGINT/SIGTERM e fechamento de child/proxy/client antes de Pool/Docker;38 pares ausentes nos registros. | PASS entrega de source preparada para014. Não é PACK/bin instalado/G5 nem lifecycle Done automático. |

O contrato `docs/planning/cli-contract.md:89–95` exige artefato instalado antes de
anunciar a CLI instalada como implementada. Essa condição **não foi dispensada**:
a story013 AC2/6 delega bin/exports/mesmo artefato à014. Este parecer é de source
CLI e G6 mínimo, não encerra esse requisito de distribuição antecipadamente.

## Native e comandos autorais — auditados, não repetidos

Node26.13.0/TS7.0.2/pg e types8.23.1. Snapshot físico de18 TS/230 arquivos no
programa, nove sourcesCLI, seis testes e três helpers reais. Closure reconstruída
estaticamente pelo QA coincide com files e lista nativa; sem Drizzle/Nest/candidato.
19 vendors físicos confrontados por versão/lock e hash de árvore com o checkout.

Os cinco comandos abaixo têm argv/cwd/streams integrais/bytes/hash/PID/PGID no
JSON autoral e cópia dos records no JSON QA. `$S` é o snapshot removido;
`$NODE26=/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`:

| Comando | Exit observado | Motivo |
| --- | ---: | --- |
| `$NODE26 --version` |0| Confirmar Node26.13.0 |
| `$NODE26 $S/node_modules/typescript/bin/tsc --version` |0| Confirmar TS7.0.2 |
| `$NODE26 .../tsc -p $S/doctor013.tsconfig.json --showConfig` |0| Capturar config efetiva |
| `$NODE26 .../tsc -p $S/doctor013.tsconfig.json --pretty false --listFiles` |**0**| Gate nativo anterior a qualquer import/runtimePG |
| `$NODE26 $S/packages/tenancy/.test-dist/tests/doctor.integration.js --connected-only` |0| Executar os37 casos pós-fix, não OLD |

Todos stdout/stderr conferidos por SHA/bytes, stderr vazio; sem rescue/deadline.
Flags **todos** comparados à base atual: strict/EOPT/noEmitOnError true,
skipLibCheck false, NodeNext/ES2024 e demais flags preservados. Config focal só
lista inputs/rootDir/outDir. Native stdout contém230 paths, **zero diagnóstico**.
Não foi usada admissão/waiver G3 nessa lane. O typecheck global continua native1
com sete exatos, conforme QA-A; não se promove native0 pg-only a suporte Drizzle.

## Matriz37: oracles e dados reais

Raw externo do runner: **38 testes/38 pass**, contando parent; zero
fail/skip/cancelled/todo. Parsed records de cases/CLI/verdicts/capturas coincidem
integralmente com as linhas JSON do stdout, não só com o resumo autoral.

-41 CLI: **4×0,19×1,17×4,1×3**. Três positivos baseline TEXT/UUID/override e
  membership reversa conformes;16 fixtures não conclusivas,19 drifts concretos,
  mais perfilunknown4 e senha errada3. Nenhum negativo terminou0.
- Expected de cada caso é fixo e independente do output do doctor, não o baseline
  mutado do harness. O QA recompôs as categorias. Domain/citext/custom-collation
  mantêm tanto CATALOG_DRIFT quanto o motivo unsupported/inconclusive; finding1
  não elimina a limitação.
- Duas sessões137/138: metadata idêntica exceto PID, login real fixture_app,
  READ ONLY/search_path pg_catalog, versão180006/build/locale exatos, seis policies
  com os literais independentes e18 arestas de dependência. O observer registra
  três funções/dois operadores; não se inventa uma quarta função nesse snapshot.
  A consulta de identidade do produto verifica seu conjunto fechado adicional.
- Remediações SEC013-DEPARSE-01, F013-PROFILE-01, quoted/argv e cleanup não foram
  reabertas por inércia: catálogo/guards/shared e perfil atual coincidem com as
  revisões independentes anteriores; os tests profile119/deparse37/cleanup30 estão
  no QA-A445. `r+a` não é caso Data37: seu aceite continua unit/algoritmo, não um
  cenário PG inventado nesta matriz.

**Retenção honesta:** a matriz guarda PID/exit/hashes dos dois streams de cada
child e os verdicts públicos validados, não o texto bruto individual dos41 spawns
nem cada path aleatório de inventário. O stdout externo completo e o runner4791
retêm as assertions de shape/canários/status. Flags/perfis são reconstruíveis do
source congelado. Não aleguei possuir argv/DSN/streams brutos que não foram retidos,
nem repeti37 para repor metadata. Fronteiras16 têm streams públicos completos.

## B18–B21: o que a instrumentação realmente prova

| Grupo | Executado / resultado | Alcance |
| --- | --- | --- |
| B18 |5 lifetimes: help0, invalid JSON2, unknown flag2, duplicate env2, selected env missing2;0 accepts/upstream | Antes de conexão nesse endpoint owned, inclusive ausência de fallback DATABASE_URL. Não é auditoria global de rede/syscalls nem98 offline reexecutados. |
| B21 |3 positivos0;19 queries e14 Bind por sessão; Ready I→T→I, ROLLBACK/Terminate e dois sockets fechados | Sessões/protocolo reais PG3.0, allowlist14 ligada ao catálogo por hash, metadata→dependencies→policyExpressions. Binds separados/contagens; valores descartados, não comparação universal de OIDs. |
| B20 |4 sinais5: SIGINT/SIGTERM após SASL real ou DataRow session real retido | Connect/query **nativo do client pendente** e saída cancelled sem completed falso/hang. Servidor pode já ter concluído SQL; não é cancelamento comprovado de backend ainda executando. |
| B19 |3 resets e1 timeout nativo, todos3 | Transporte/query pending/rollback observado com falha sanitizada. Reset no ROLLBACK impede encaminhá-lo; EOF encerra sessão/tx, não prova ROLLBACK executado com sucesso. |

**57 invocações totais:**8×0,19×1,4×2,5×3,17×4,4×5; nenhuma6. Não são57 unitários.
Proxy encaminha frames reconhecidos sem fabricar ErrorResponse/deparse/rows;
descarta auth/SCRAM/secret key/DataRow e não registra valores Bind. UnknownSQL falha
fechado, não é encaminhado/serializado. Sinais não vêm de timer cego; timers são
deadlines/fault de retenção, não evidência falsa de barreira.16 listeners e22 ends
de sockets encerrados, zero forcedCleanup/rescue.

### Pendências que este parecer não transforma em cobertura

- **TLS:** código usa verify-full por default e plaintext só com consentimento
  loopback; integraçãoTLS não foi testada. Não se anuncia suporte TLS por este
  gate. O contrato mínimo não exige matriz de transportes/certificados.
- **FileHandle.close/client.end nativos ou payload driver nested arbitrário:**
  não injetados. AC5 exige sanitização/erro/cleanup, não um método específico de
  injeção; projeção fixa não recebe Error, catches não serializam causas, helper30
  preserva motivos privados e faults nativos atuais exercitam o caminho público.
  Isso não autoriza afirmar que todos os faults nativos possíveis foram executados.
- **Backend ainda executando após sinal:** mais forte que o AC6 sobre CLI/client
  com query real pendente. A prova DataRow+promise pendente satisfaz esse recorte,
  sem prometer pg_cancel_backend ou tolerância universal a backend travado.
- **Wiretrace dos37 e igualdade de cada bind:** não feitos. AC3 e desenho§6.5
  exigem allowlist/binds/passividade; isso é sustentado pelo source revisado,37
  contraprovas reais e três traces positivos completos, não por alegação de
  interceptação de toda operação. Não se anuncia parserSQL universal ou sandbox.
- **Adminlogin→SET ROLE:** CLI não oferece parâmetro para fazê-lo; startup options
  arbitrárias são recusadas e sessão/current role são comparadas de fato. Attributes
  perigosos/owner/memberships são exercitados nos casos fechados. Não se afirma nova
  execução desse subcaso mais forte do desenho nem se cria API administrativa para
  simulá-lo; o aceite não inclui esse modo como capacidade suportada.

Não foi encontrado AC1–6 do **recorte mínimo anunciado** que exija esses métodos
adicionais de injeção, TLS, wiretrace por mutator ou SQL backend ainda ativo. Eles
continuam limites explícitos. **G6 mínimo PASS_SCOPED não é G6 completo de todas as
capacidades opcionais ou transportes, nem garantia fora dos checks anunciados.**

## Cleanup e independência

38 containers/redes únicos e38 Pools: clients/leases0 confirmados antes de
docker-cleanup-start em cada trace. Recursos owned por run; ausência por IDs exatos
foi verificada na execução pelo runner/harness e pela fronteira. Não foi feita
nova queryDocker de QA nem confundido rmtree com prova de remoção do banco.

63 PIDs Node registrados na rodada + supervisor preflight anterior são históricos;
o JSON QA conserva readback por PID/grupo quando observado agora, sem tratar
eventual reutilização numérica como resíduo original. Cinco grupos de comandos
confirmados ausentes;57 children aguardados,16 listeners/22 ends fechados antes
de Pool/Docker. Dois snapshots autorais removidos/ausentes; sem rescue que esconda
falha. Asserções de guard impedem remover DB com child/observer/Pool ainda ativo.

Auditoria própria: **compiler0 execuções, runtime0, DB0, filhos0**, apenas leitores
Node26 e edição dos três paths autorizados. TMP QA `QA013final-Z717Eh` foi removido
na mesma execução após serializar o auxiliar no JSON; ausência confirmada. Sem
alterar source, testes/oracles, driver autoral, OLD, QA-A anterior, configs, pins,
manifests, lock, lifecycle ou recursos compartilhados. Nenhum TLS/HTTP/NestWIP lido.

| Execução própria | Motivo | Exit |
| --- | --- | ---: |
| Node inline: shape/hash do novo JSON e samples | Delimitar raw/freeze sem executar driver |0|
| Node inline: matrix/verdicts/trace/capturas | Conferir natureza dos registros e o protocolo |0|
| Node inline: identidadeQA-A/lifecycle/metadata e criar TMP | Qualificar reuso e preparar leitor próprio |0|
| `node <TMP>/audit.mjs` | Auditoria integral nativa/raw/oracles/config/grafos/vendors/cleanup/source antes-depois |0|
| Node inline: selagem final | Hashes, source atual, parent imutável, outputs próprios e ausênciaTMP |0|

Nenhuma repetição de teste, falha própria executada, retrabalho de prompt,
subagente/MCP midtask, install/ci, probe novo, conexãoDB, remote ou publicação.
As falhas próprias autorais (preflight digest/optional metadata/patch documental)
continuam classificadas separadamente; não são findings de produto.

## Conclusão e handoff

**PASS_SCOPED para entrega013 do CLI-fonte mínimo:** contratos e integração real
do perfil delimitado comprovados por execução distinta e auditoria independente.
Nenhum finding novo aberto neste freeze. Reaproveitar por hashes; mudança de code/
oracles/target requer reavaliar o delta. Coordenador decide status/fechamento.

Artefatos próprios: este parecer, `docs/qa/evidence/013-cli-final-review.json` e
`docs/qa/gates/013-readonly-inventory-doctor.yml`. Instalação/bin/digest014, suporte
TLS, matrizNest/HTTP/consumer e candidato local completo permanecem nos seus gates.
G3 integrado continua parcial7/native1; **G4/G5 sem waiver**. Não há aprovação de
types Drizzle, garantia SQL11 ou aceite humanoAC3 por este parecer.

**Memória consultada: sim — contexto, FINALs, QA-A e reviews por hash reaproveitados;
sem nova consulta MCP midtask.**
