# Story022 — QA independente R3

**Veredito: FAIL. `deliveryApproved=false`.** F022-R2-01 resolvido causalmente:
tooling29/29. Novo finding **F022-R3-01** no inspector do helper022: a primeira
execução de units do composto teve **1216/1217 PASS**, runtime native1. Build
global, SQL/contextual/HTTP e instalações interrompidos; nenhum tgz produzido.
Story continua `Review`, sem freeze aprovado ou alteração de ledger pela QA.

Brutos: `docs/qa/evidence/022-shared-core/r3/` (**R3/** abaixo).

## Delta autorizado e integridade

Rodada por **finding + correção**, sem nova API/protocolo. Desenho022 §12 lido
antes dos gates. Reconstrução byte a byte confirmou:

1. Remover somente a linha253 adicionada a `scripts/compile-checked.mjs` reproduz
   exatamente o SHA anterior `273096b2d09e6385671bf0d7b3795ca9f60aa6862dabbe22e92fdf746eda04ae`.
2. Remover somente as cinco entradas509–513 de `scripts/checked-tooling.test.mjs`
   reproduz `3839f2841e53348a6bd50fc028c24f84a7ba8d64a1fbd0860e86418c2befed0b`.
   Guardas, flags, receipts, modos, bytes e ownership restantes não mudaram.

Paths acima relativos a `packages/tenancy/`. O loop agora nega context ausente,
JS/d.ts errados, export extra e wildcard, mantendo recusa **antes de chmod** e
modo0644. A prova runtime tooling passou pelo build aceito e por essas contraprovas;
não foi obtido verde pulando a finalização ou aprendendo allowlist do candidato.

Freeze R3 validado antes/depois pelo algoritmo explícito base41 R1 +quatro
overrides existentes +um additionalFile literal:

- Base41: `4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`.
- Effective42: `5c5368ba2387afb845842aa6139ccb8760f1fe021b2e967f2be288a4f4d994af`.
- Whole154: `9dc9a410cea99e0fd7747fb01714ecee6130f04c74130a49ca855e15e04f79c9`.
- 37/41 da base R1 iguais; só dois arquivos mudaram desde R2. Sem aprender drift.
- Baseline110: **98 byte-idênticos,12 deltas admitidos**. Os97 fora dos13 paths
  autorizados estão preservados. Main read-only permanece nos hashes aprovados
  module `155c110daa2e665cc4325d5a59f769288d6fb279511c91830f38cb07dbe6f5a4`
  e teste `2078682daab463a0598022ee51b1e42f9b009f50bf26224b8e1759b7818c3dac`.
- Reports e todos os arquivos dos manifestos R1/R2 preservados antes/depois.

## Finding consolidado

### F022-R3-01 — Alta, bloqueador de validação/distribuição

**Local causal:** `packages/tenancy/tests/support/postgres-js-types-recipe.ts:40–42`.
**Falha observada:** `packages/tenancy/tests/package-content.test.ts:2414`;
emissão `.test-dist/tests/package-content.test.js:2862:78`.

O scanner usa `/\bfrom\s*['"]([^'"]+)['"]/g` para inferir imports do helper.
Além dos quatro imports reais, captura a chave JSON da receita autorizada na
linha28 do helper:

```text
"transform": { "from": "TSQL extends Sql,", ... }
                    └─ match: from": "  → specifier falso ': '
```

Lista ordenada efetivamente calculada pelo mesmo padrão:
`[": ", "node:crypto", "node:fs", "node:path", "node:url"]`.
O oracle exige somente os quatro built-ins e lança `RECIPE022_INVALID`.
`admits` encapsula a rejeição como **`T014_UNEXPECTED_REJECTION`**.

**Esperado → observado:** o helper autorizado, com recipe/table/hash independentes
corretos, deve ser aceito sem admitir imports extras → a fixture positiva com
dois helpers é recusada antes do loop de contraprovas novo. Os históricos zero/um
helper foram aceitos nessa mesma execução antes da falha; as contraprovas seguintes
**desse caso** não foram alcançadas e não são contadas como PASS.

Análise offline dos raws/fontes, sem reexecutar produto, confirmou helper SHA
`198f4a7be23ca54e97d154f8798e1706bd84d21517176f47a135451ffc0eca34` e receita
canônica `de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`,
ambos normativos. Não é corrupção da receita ou import proibido real.
`R3/finding-f022-r3-01.json` retém matches/linhas/hash e conclusão causal;
quatro witnesses source/emissão completos estão em `source-witnesses/`.

**Impacto:** o inspector real de arquivo chama esse oracle em
`tests/support/installed-consumer.ts:440–441`. Portanto o candidato atual também
atingiria a recusa durante inspeção do helper empacotado. Units obrigatório falha;
não há motivo para executar pack/instalação para reencontrar o mesmo problema.
Trata-se de defeito do **oracle/inspector entregue**, não da coleta QA ou de
isolamento runtime demonstrado. Remediação deve distinguir import estático de
texto JSON, preservando schema, receita literal independente e negação de imports
extras/dinâmicos; não afrouxar as verificações nem alterar o helper para satisfazer
um regex incorreto. QA não fez correção.

## Gates e status nativos

Node26.13.0/npm11.20.0 absolutos em
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/`; TS7.0.2, DrizzleRC.5,
pg8.23.1/postgres4.1.0/mysql2dev3.24.6/Nest12.3.3 preservados. Sem install,
upgrade ou mudança de patch/config. HOME/TMPDIR/cache/npmrc owned fechados;
sem NODE_OPTIONS/NODE_PATH/PG/secrets herdados. Supervisor e budgets internos
originais preservados: gates900000ms; runtime de units pelo runner existente.

| Execução | Motivo | Native / evidência | PID/PGID |
| --- | --- | --- | --- |
| `node --version` | Identidade |0 |25094 |
| `npm --version` | Identidade |0 |25099 |
| `npm run lint` | Novo código/finding remediado |0, zero warnings/erros |25181 |
| `npm run typecheck` | Snapshot/guard novos |0, CLEAN |25221 |
| `npm run test:tooling` | Verificar correção e cinco contraprovas |0,29/29 |25293 |
| `npm test` com pretest automático | Primeira execução de units do composto |Pretest wrapper0; runtime observado1; npm stderr code1. Exit OS externo npm não observado pela interrupção do coletor, abaixo |npm26772; worker26916 |

**Falha própria de instrumentação, não finding do produto:** a chamada externa
`functions.shell` da sequência common foi iniciada com timeout120000ms e encerrou
o coletor durante units. Nenhum budget do runner foi aumentado; não foi timeout
do produto. O npm detached e o supervisor original de `run-tests.mjs` continuaram.

Em vez de repetir teste, a recuperação read-only observou os grupos owned já
identificados26772/26916, reteve os mesmos streams e aguardou ausência dentro do
budget original. `units-recovery.json` registra honestamente
`npmNativeExit:NOT_OBSERVED_COLLECTOR_INTERRUPTED`, não um exit npm0 inventado.
O **runner original** escreveu o resultado completo em `units.stdout.log:7585`:
childExit1/exit1, sinal/spawnError/stopReason null, sem escalada e groupEmpty true.
O npm completou stderr com lifecycle code1. A falha real de units e a rejeição
exata são conclusivas; não houve replay, recompilação extra ou timeout inflado.

`units-recovery-*` não é receipt copiado/reciclado: são capturas da preparação
e da execução original R3, com identidade/tempo/group recovery separados.
Uma execução de `recover-units.py` motivada por **falha própria**, sem executar
produto. Uma preparação de coletor de instalação foi descartada sem execução
ao fechar a frente por finding. Nenhuma consumer/example foi lançada.

### G3, pretest e units efetivos

- G3:10154 inputs globais completos,1259 arquivos no grafo, zero diagnósticos,
  accepted/unexpected0. Snapshot JSON original
  `207e2b2051997e34cb5c3f75e1d253b3be421773d046cd412c5ba5e57b08c47d`.
- `strict:true`, EOPT:true, skipLibCheck:false, noEmitOnError:true e NodeNext
  preservados. Nenhum waiver, shim ou supressão nova.
- Pretest automático: full checker0, target checker0, emitter0, wrapper0,
  admissão CLEAN.16 negativos locais removed native1/16 diagnósticos e repaired
  native1/16TS2578. Emissão atual `.test-dist` foi criada, não reaproveitada.
- Units:1217 testes,1216 PASS/1 FAIL, cancelled/skipped/todo0. Log completo,
  stack e RUNTIME_RESULT preservados. Receipt de test **revogado normalmente**
  após falha; não há autorização residual de execução.
- B1/lifetime/equality, worker, private seam sync/async/transient/mixed/scoped,
  proxies e boundaries best-effort passaram no recorte unitário. Isso não é
  evidência PostgreSQL/RLS ou instalação. Falha única em B4 descrita acima.
- Tooling29/29 inclui helper0226/6 e0208/8; sete compiler raws020 preservados na
  mesma execução, não focal avulsa. Novas contraprovas de exports chegaram à
  finalização real e passaram; F022-R2-01 está resolvido.

**STOP por F022-R3-01:** build global, SQL legado/contextual nas duas imagens,
HTTP, consumer e example pelo mesmo tgz continuam **não executados nesta rodada**.
Nenhum artefato original a compartilhar ou identidade física tgz a alegar.

## AC1–8 — aceite e limites

| AC | Estado R3 | Evidência efetiva / pendência |
| --- | --- | --- |
|1 B0 | Parcial; BLOCKED na integração | Origem/main e preservação conferidas, G3 e DI/proxy units passaram. HTTP/RLS instalado do composto não executado. |
|2 B1 | PASS source unit/types; instalado BLOCKED | Autorização awaited, snapshots frozen, lifetime, hostile inputs, A/B e inferência medidos; core-only físico ainda pendente. |
|3 lifetime/recurso→SQL | Parcial; SQL BLOCKED | Igualdade/keyset/ordem, reentry/closed e analogue recurso→efeito passaram. SQL real com barreiras A→B/revogação e oracle não executado. |
|4 B2 | PASS source unit/types; instalado BLOCKED | Registry único, capability privada, mixed drivers, eager/request/transient, closed e proxies testados; prova Nest instalada pendente. |
|5 B3 | Focais históricas retidas no recorte | ESM651/CJS R2 650 inputs iguais; CJS0+nove negativos/restauração e R6 source/assets não afetados. Sem replay ou novo suporte/ACK claim. |
|6 B4 | FAIL | Guard de build cinco exports remediado, mas oracle recusa helper022 autorizado. Dez negativos core-only, closures/absências físicas e pacote único ainda não medidos instalados. |
|7 B5 | PASS no recorte documental/unitário | Promise identity/sync throw/primary/error containment/end-once/privacy e proxy medidos; nenhum hook interno novo ou claim SQL-only/HTTP-total. |
|8 aceite/freeze | FAIL | Novo finding aberto e matriz incompleta. `deliveryApproved=false`, sem transição/freeze. |

Contadores I-CONTEXT18,4resource/4DBauth/2queries e mismatch/revoked query0
continuam **authored**, não resultados instalados desta rodada.23+11 negativos
Nest e os dez022 também não são inferidos dos16 locais. Core-only herdará peers
Drizzle/pg físicos; não anunciar sua ausência. Opcionais exigem varredura física
e resolução na instalação. Consumidores sem postgres devem registrar022
ABSENT/NOT_REQUIRED e estado PRISTINE se medido, não aplicação/PATCHED inventados.

## Reúso, patches e cleanup

`static-analysis.json`: ESM651 e CJS R2 650 inputs pertinentes sem drift,
configs/corpora/deps/pins iguais. CJS permanece source
`8348108d2ec72e72b5317423376c880676969d9bbf5836df63c28daac27ec882`;
seus nove negativos e restauração0 R2 retidos, **sem repetir CJS** por mudança de
build. R6 source `b4ca4898d6d09d9870ebed280995148514b579d2de175b8818dad752b45aff20`
e quatro assets iguais: prova anterior compiler0/runtime0/26transações/dois pools
encerrados permanece identificada, não novo PASS R3. ACK transacional individual
opaco/lost-ACK não medido; sem adapter completo, CJS runtime ou exactly-once.

Workspace020 e022 PATCHED/inspect; helpers/receitas normativos intactos.10012
arquivos de dependências iguais antes/depois, hash canônico
`9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
FAIL original TS2344, R1/R2 e histórico R3–R6 focal não foram reclassificados.

`cleanup.json` e recovery: cinco grupos externos dos launchers completos e os
grupos npm26772/units26916 novamente ausentes. Todos os scratch launcher,
inclusive o de units recuperado por dev/ino, removidos e ausentes. Leases
workspace/patch ausentes; fixtures020 observadas ausentes e prefixes físicos
020-types/022-helper vazios. Workers unitários finalizados; nenhum pool com
conexão SQL, sessão DB, container/network ou runroot de instalação criado nesta
rodada. Pools inertes dos unitários foram encerrados pelos finalizadores testados.
Sem remoção de recursos desconhecidos. `.test-dist` e `.checked-*-last/typecheck`
são outputs normais retidos, não resíduos de processo ou receipt aprovado.

Nenhum source/test/script do produto, manifest, lock, story ou ledger alterado
pela QA. Uma falha própria externa de coleta, recuperada sem replay; zero
retrabalho de prompt ou delegações. Memória consultada: **sim, contexto do
coordenador e provas da tarefa reaproveitados**, não MCP default/scratch.
Docs externas reutilizadas: DrizzleRC.5 release/transactions, postgres4.1.0
README/types, Nest12.3.3 providers/lifecycle, Node26 e TS7.0.2. Nenhuma API externa
nova usada/alterada, pesquisa latest ou compatibilidade geral inventada.

**Parada atingida:** F022-R3-01 consolidado, raws completos analisados e cleanup
confirmado. Devolver ao coordenador; não corrigir source nem iniciar outra rodada.
