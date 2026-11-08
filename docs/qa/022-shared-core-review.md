# Story022 — QA independente R1

**Veredito: FAIL. `deliveryApproved=false`.** O candidato composto não pode ser
congelado: typecheck native1 com dois TS2345 locais e lint native1 com três warnings.
Não houve alteração de implementação, waiver, publicação ou transição da story.
Story022 permanece `Review`; fechamento e ledger pertencem ao coordenador.

## Findings consolidados

| ID | Severidade | Local exato | Esperado → observado / impacto |
| --- | --- | --- | --- |
| F022-R1-01 | Alta — bloqueador de compilação | `packages/tenancy/tests/installed-consumer.integration.ts:790:144` e `:927:62` | União discriminada deve continuar tipada ao extrair observações; CLEAN/native0 → dois **TS2345**, inferência de `observed<T>` exige `Observation<BoundaryFacts022>`, mas recebe também `ContextRuntimeFacts022`, `ClosureFacts022` e demais fatos022. O agrupamento de `caseId` não fornece um único T compatível ao helper. Impede o checker completo obrigatório e, portanto, emissão/execução/validação instalada dependentes. |
| F022-R1-02 | Média — gate obrigatório | `packages/tenancy/tests/nest-registration.types.ts:39:1`, `:41:1`; `packages/tenancy/tests/postgres-js-feasibility.types.cts:58:6` | Zero warnings sob `--deny-warnings` → dois `eslint(no-unused-expressions)` nos negativos de API privada e um `eslint(no-unused-vars)` em `NegativeSessionBounds`; native1. Preservar intenção e eficácia dos negativos ao remediar; não remover diretivas/corpus ou relaxar lint. |

F022-R1-01 é erro no corpus/validator **entregue**, não falha do coletor desta QA,
nem diagnóstico Drizzle admitido historicamente. Não é prova de defeito runtime
no isolamento. F022-R1-02 não prova risco de isolamento, mas o gate não passou.
Nenhum workaround, cast, supressão ou correção foi aplicado pela QA.

Brutos integrais: `docs/qa/evidence/022-shared-core/r1/` (abreviado **R1/** abaixo).
`typecheck.stdout.log:9–18` contém os dois diagnósticos completos;
`typecheck.stderr.log` conserva a recusa CLEAN e o exit npm. Não houve erro de
spawn, timeout, sinal, truncamento ou falha de parser substituindo o diagnóstico.

## Identidade, estado físico e preservação

- Cwd exclusivo `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`,
  branch `opencode/x02`; WIP020/021 preservado (`R1/git-before.json`).
- Antes **e** depois:41 inputs explícitos,
  SHA256 canônico `4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`;
  inventário154,
  `22654dc3e9afd424bda7bcdfd703b75145d8f8be99beee2dbe8d795ee848f92b`.
  Comparação com o freeze de autoria, sem aprender novos hashes como baseline.
- Typecheck fresco: **10154 inputs,1259 arquivos no grafo**, sem drift dos inputs
  lidos. Snapshot global completo inclui src/tests/scripts, probes, configs, lock,
  os dois helpers e dependências; não foi particionado. SHA256 da serialização
  JSON do mapa original preservado:
  `2e463b70a059813bc657050151ce254267bdfb5aa4f61713a0b5efc75ed1984b`.
  `R1/checked-typecheck.raw.json` é cópia fiel da **evidência de falha PENDING**,
  não receipt de emissão ou autorização de execução.
- Flags efetivas preservadas: `strict:true`, `exactOptionalPropertyTypes:true`,
  `skipLibCheck:false`, `noEmitOnError:true`, `noEmit:true`, NodeNext.
  Compiler native1, zero erros de dependência, dois erros locais. Nenhum novo waiver.
- Node26.13.0/npm11.20.0 medidos; TS7.0.2/DrizzleRC.5/pg8.23.1/
  postgres4.1.0/mysql2dev3.24.6/Nest12.3.3 mantidos. Sem install ou upgrade.
- Inspeções normais do checker:020 **PATCHED**, helper
  `5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`, receita
  `4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`;
  022 **PATCHED**, driver **EXACT**, helper
  `198f4a7be23ca54e97d154f8798e1706bd84d21517176f47a135451ffc0eca34`, receita
  `de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`.
  Somente inspect, não apply; witnesses/targets capturados no raw.
- Inventário físico independente de **10012 arquivos de dependências** igual
  antes/depois, hash canônico
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Nenhum patch, JS/CJS/map, pin ou dependência foi alterado nesta QA.
- Baseline `022-before-code.json`:99/110 byte-idênticos,11 deltas nos paths
  admitidos. Portanto os98 protegidos fora dos12 autorizados estão preservados;
  a contagem99 inclui também um path autorizado que não precisou mudar.
  Executor/lease/transaction pg, contratos/scopes/config/values, CLI,
  compile-checked/run-example e helper/testes020 intactos.
- Fontes main read-only continuam nos hashes aprovados: module
  `155c110daa2e665cc4325d5a59f769288d6fb279511c91830f38cb07dbe6f5a4`;
  teste `2078682daab463a0598022ee51b1e42f9b009f50bf26224b8e1759b7818c3dac`.
  O teste local corresponde à fonte main. Provas em `R1/preservation.json`.

## Execuções — uma vez por comando

Executáveis absolutos em `/Users/satanare/.nvm/versions/node/v26.13.0/bin/`.
Cada chamada usou `superviseRuntime` existente, sem substituir protocolo,
ownership ou leases. Gates900000ms, grace30000ms/killWait10000ms; nenhum aumento.
HOME/TMPDIR/cache/npmrc fechados em scratch owned no diretório aprovado; sem
NODE_OPTIONS/NODE_PATH, credenciais PG ou secrets herdados. Notice automático
sobre npm12.2.2 não motivou atualização.

| Execução | Motivo | Native/child exit | PID/PGID | groupEmpty |
| --- | --- | ---: | ---: | --- |
| `node --version` | Identidade do launcher |0 |1402 |true |
| `npm --version` | Identidade do gerenciador |0 |1404 |true |
| `npm run lint` | Primeiro gate independente do snapshot022 |1 |1484 |true |
| `npm run typecheck` | Check barato independente; consolidar erros reais além do lint |1 |1816 |true |

Argv/env/timestamps/native exit/supervisor e remoção do scratch estão nos quatro
pares `*-launch.json`/`*-invocation.json`; stdout/stderr originais separados.
Zero retries de produto. `collect.py` e `analyze.py` são coletores/análise offline
de evidência, não runners substitutos do pacote.

**STOP após F022-R1-01:** não executar `test:tooling`, `npm test`/pretest,
`build`, SQL/contextual, HTTP, consumer ou example contra o checker bloqueado.
Não foi produzido tgz, receipt de emissão ou instalação022 nesta rodada. Assim,
não se alegam testes PostgreSQL novos, oracles novos,150+ casos instalados,
negativos instalados novos ou uso do mesmo tgz que não aconteceram.

## AC1–8 — evidência efetiva e limites

| AC | Estado nesta QA | Evidência / alcance |
| --- | --- | --- |
|1 / B0 | BLOCKED | Origem main e preservação conferidas; delegates concretos/accessors e extração mínima lidos. DI/proxy e HTTP/RLS **do composto** não executados. |
|2 / B1 | BLOCKED | Leitura confirma factories com scopes existentes, accessor frozen e metadata sem settings; root sem delta. Tipos alcançados pelo checker, mas units/instalação não executados. Não é aceite runtime. |
|3 / lifetime e recurso→SQL | BLOCKED | Igualdade compara perfis independentes, keyset e arrays ordenados, mismatch sanitizado. Corpus source `sql-executor.integration.ts:349–405` tem reautorização e barreiras A→B/revogação; não executado. Contadores authored não viraram medições. |
|4 / B2 | BLOCKED | Um registry privado por container, capability em closure, reserva eager, create concreta e sync gates lidos; fixture alternativa/mixed/proxy authored. F022-R1-02 afeta negativos privados; prova Nest instalada permanece pendente. |
|5 / B3 | HISTÓRICO RETIDO; sem PASS composto | ESM651/CJS650 hashes do grafo **todos iguais**; pin/lock/config/corpus/helper e B3-R R6 source/assets pertinentes iguais. Provas anteriores preservadas abaixo, sem replay ou receipt reciclado. Não sanam o checker atual. |
|6 / B4 | FAIL no requisito strict; demais BLOCKED | Descriptor literal independente enumera root2/context3/drizzle2/nest3/cli1 e closures JS+d.ts. F022-R1-01 impede validar corpus instalado; ausência física dos opcionais, dez negativos individuais, dois helpers0644 e same-tgz não foram medidos nesta QA. |
|7 / B5 | BLOCKED | Boundaries documentadas e test doubles de Promise/sync error/end-once/privacy lidos, nenhum hook de produção acrescentado. Units não executados; não afirmar PASS. |
|8 / aceite e freeze | FAIL | Freeze de autoria íntegro, QA independente e cleanup registrados; gates falharam e matriz restante não executada. `deliveryApproved=false`; não congelar contratos nem encerrar story. |

Core-only **não** pode ser anunciado sem Drizzle/pg físicos: são peers herdados.
A ausência exigida de todo @nestjs/*, reflect/rxjs, postgres/mysql2, OTel/cache/
brokers depende da futura varredura package.json/resolução na instalação owned,
não da árvore dev ou do lock. Consumidores sem postgres devem registrar022
ABSENT/NOT_REQUIRED e estado físico PRISTINE se observado, não PATCHED inventado.
Negativos16 locais e23+11 Nest não foram removidos ou relaxados; a execução
perturbada/restaurada deles e dos dez022 continua pendente para este composto.

## Provas anteriores retidas, não rebatizadas

`R1/historical-analysis.json` registra comparação dos grafos, hashes de cada
evidência anterior, configurações e fontes; todos os arquivos selados pelo freeze
B3-T continuam íntegros. Lock, dois inputs ESM/CJS, configs, helper/teste e entrada
B3-R permanecem iguais. **Zero drift nos651/650 inputs dos grafos B3-T**;
nenhum input desses grafos contém o validator com os TS2345 novos.

- `docs/implementation/evidence/022-b3-patched/`: helper6/6, ESM/CJS native0 e
 18 negativos individuais com restauração native0 são resultados **anteriores**.
- `docs/implementation/evidence/022-b3-runtime-r6/`: source SHA
  `b4ca4898d6d09d9870ebed280995148514b579d2de175b8818dad752b45aff20`
  e quatro assets iguais; compiler0/runtime0,26 transações em dois prepare modes,
  dois pools encerrados e cleanup histórico são anteriores, não execução desta QA.
  ACK BEGIN/COMMIT/ROLLBACK individual opaco; lost-ACK não medido. Sem claim de
  adapter postgres.js completo, recuperação exactly-once ou runtime CJS.
- Falha TS2344 original continua FAIL em `022-b3-types/`. R3 assets, R4 oracle
  execute/name e R5 brand Proxy permanecem falhas históricas corrigidas na R6;
  não contadas como novas falhas deste produto/snapshot.
- Contratos novos `/context`/Nest/recursos SQL não estão aprovados pela focal
  anterior. Não repetir B3-R para contornar compilação global bloqueada; próxima
  decisão de reúso/focal deve considerar os inputs efetivamente remediados.

## Cleanup, contabilidade e parada

`R1/cleanup.json`: quatro grupos owned novamente confirmados ausentes, quatro
scratch HOME/tmp/cache/config removidos e ausentes; leases verificadas ausentes.
Zero workers, pools, sessões SQL, containers, networks ou runroots de instalação
criados nesta rodada, pois nenhuma lane runtime/DB/consumer chegou a iniciar.
Não foram removidos recursos desconhecidos. Instalação workspace PATCHED e cache
de imagens pré-existentes permanecem intencionais; não são resíduos desta QA.
Outputs normais: somente `.checked-typecheck.json` de falha preservado e copiado,
sem emissão ou receipt aprovado. Antes/depois sem drift de fontes/dependências.

Uma rodada independente motivada por **código novo/composição final não revisada**;
nenhum gate duplicado. Falhas próprias de navegação: dois paths ausentes
(`/Users/satanare/RTK.md` e suporte de receita com nome presumido); sem efeitos,
finding de produto ou rerun. O coletor interrompeu o loop após lint1; typecheck
foi chamado separadamente **pela primeira vez**, para consolidar os bloqueios.
Zero falhas de parser/collector e zero retrabalho de prompt/delegação nesta rodada.

Memória consultada: **sim, contexto relevante consultado pelo coordenador e
repassado no despacho**, reaproveitado com as evidências locais; não foi usado o
escopo MCP divergente default/scratch, nem consumido handoff ou gravada memória.
Documentação externa da mesma tarefa reutilizada: DrizzleRC.5 release/transactions,
postgres4.1.0 README/types, Nest12.3.3 providers/lifecycle, Node26 e TS7.0.2.
Nenhuma API externa implementada/alterada; nenhuma consulta redundante ou claim
de compatibilidade geral a partir de documentação rolling.

**Parada atingida:** findings em lote e evidência preservados, cleanup conferido.
Devolver ao coordenador para remediação dos paths indicados e novo snapshot;
não corrigir source, mudar story/ledger ou iniciar nova QA nesta execução.
