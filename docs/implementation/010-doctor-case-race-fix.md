# 010 — remediação F010-DOCTOR-CASE-RACE-01

**Correção comprovada pelo autor no recorte privado; congelada para QA independente.**
Não é aprovação QA, fechamento de story, gate integrado, isolamento de produção
ou candidato de pacote. Status/checklist da story permanecem com o coordenador.

## Finding e correção mínima

Fonte: [`010-doctor-extension-review.md`](../qa/010-doctor-extension-review.md),
finding MEDIUM, evidência QA SHA-256
`db6681c7427d8bc4a5553bc514db28e927ae945a360ad11c52d48497c63a77a8`.
Baseline do harness conferido antes de editar:
`3d79b73d132a358dee3fd26d1c703a54b2bba32e82c6e6fb83e85058e6860a17`.

`configureDoctorCase` mantém o guard rápido antes de qualquer inspect e acrescenta
**um segundo check após `await verifyContainer(true)`**, imediatamente antes de
consumir `doctorCase`, sem lacuna assíncrona entre check e atribuição. Uma chamada
que passou pelo primeiro guard mas perdeu a disputa recebe
`DOCTOR_CASE_ALREADY_CONFIGURED`. Não há lock, fila, reserva antes de ownership,
novo cancelamento, SQL arbitrário, reflection ou seam de produção.

O delta do harness é somente três linhas (dois comentários e o check). Permanecem:
guard fechado de nomes antes de inspect/SQL; RLS pronto obrigatório; ownership
antes de consumo/SQL; switch e seus 37 nomes/SQL intactos; query privada com nova
validação antes de cada mutação; baseline/oracles originais; consumo mesmo quando
a mutação falha; retry proibido, inclusive baseline; caminho004 e cleanup.
Consistência da capability privada é o escopo, não um isolation leak de produção.

## Regressão pública determinística

Cinco testes acrescentados em `packages/tenancy/tests/postgres-harness.test.ts`:

- Sobreposição baseline/baseline, baseline/policy-true, policy-true/baseline e
  policy-true/rls-off. `FakeDocker.call` já é async; as duas chamadas públicas são
  iniciadas antes de aguardar qualquer uma. O trace exige exatamente dois
  `network-inspect` antes das continuations, demonstrando que ambas atravessaram
  o primeiro guard antes da resolução. Sem sleeps, observer novo ou monkey-patch.
- `Promise.allSettled` exige exatamente um fulfillment e uma rejeição com o código
  específico. SQL administrativo é comparado integralmente com a mutação fechada
  do vencedor: zero para baseline, exatamente uma para vencedor mutante. Dois
  mutantes sobrepostos comprovam exatamente uma mutação, não só “no máximo”.
- Falha injetada no comando mutante mantém o caso consumido. Retry baseline é
  recusado antes de qualquer novo inspect/SQL. Cleanup fake ocorre em `finally`,
  com container/network ausentes explicitamente verificados.

Nenhum assert anterior foi removido/relaxado. Remover apenas o bloco novo dos testes
reconstrói SHA-256 original
`09f024f721997bde51abb517f330044162610a6762cac00a34347794ffd99fe4`.
Os 37 testes sequenciais continuam exigindo segunda chamada sem consumir inspect;
negativos de input desconhecido, RLS ausente e ownership forjado continuam verdes.

## RED/GREEN e grafo compilado

Node executado por path absoluto e PATH explícito:
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, versão `v26.13.0`.
TypeScript/binário darwin-arm64 **7.0.2**, pg/@types/pg **8.23.1**,
@types/node **26.6.6**, pg-pool **3.14.0**. Dependências transitivas reais copiadas
fisicamente, incluindo opcionais instaladas; sem instalação, symlink, shim ou driver
substituto. Pins e package.json hashes completos na evidência.

Dois snapshots completos e independentes RED/GREEN: sete fontes TS do harness,
casos, helper host e testes/runners004/010, dois SQL fixtures e cópia byte-idêntica
de `tsconfig.base.json`. Manifest privado TMP somente `{type:module,private:true}`.
Config focal estende a base completa; só define rootDir/outDir/include. Grafo
efetivo de **219 arquivos**, todos dentro do respectivo snapshot, sem source de
produto/CLI013, Drizzle ou Nest. Runners reais foram compilados para os negativos
de argv, não executados contra Docker/PostgreSQL.

Todos os flags da base foram comparados com `--showConfig`: ES2024, NodeNext para
module/moduleResolution, strict=true, skipLibCheck=false,
noUncheckedIndexedAccess=true, exactOptionalPropertyTypes=true,
noImplicitOverride=true, noFallthroughCasesInSwitch=true,
verbatimModuleSyntax=true, forceConsistentCasingInFileNames=true,
noEmitOnError=true, types=[node]. Sem override de rigor ou waiver.

**RED:** fonte antiga exata + testes novos; tsc nativo **exit0, stdout/stderr vazios**.
Rodados somente os quatro testes de overlap com
`--test-name-pattern=^overlapping doctor cases`: **exit1, 0/4 PASS, 4/4 FAIL**,
todos `2 !== 1` (dois fulfillments). Falha esperada de contraprova, não falha própria.

**GREEN:** cópia fresca da fonte corrigida; tsc nativo **exit0, zero diagnósticos**.
Suítes `postgres-harness.test.js` e `rls-fixtures.test.js`:
**exit0, 86/86 PASS, zero fail/cancelled/skipped/todo**.
Contabilidade: 80 unitários históricos Data + 1 regressão host preexistente + 5
novos. O host test adicional explica a diferença em relação ao handoff histórico80;
não houve alteração de suas expectativas. Sem rerun dos 80 no RED ou do GREEN.

G3 parcial de sete diagnósticos **não se aplica** a este grafo pg-only; tsc nativo0
era obrigatório e foi obtido. G4/G5 continuam sem waiver. Sem emissão de produto,
pipeline009, outputs compartilhados, gates root ou lint/typecheck/test root pelo autor.

## Execuções e repetições

Argv, cwd, env allowlisted, stdout/stderr integrais e hashes, PID/PGID, tempos,
configs e fontes/diffs estão em
[`evidence/010-doctor-case-race-fix.json`](evidence/010-doctor-case-race-fix.json).
Cwd de orquestração: `/Users/satanare/dev/rls-drizzle`. Cada comando tsc/test roda
na raiz de seu snapshot, com Node26 na frente do PATH.

| Execução | Motivo / classificação | Exit | PID/PGID |
| --- | --- | ---: | ---: |
| node-version inicial | Confirmar runtime | 0 | 22692 |
| red-tsc inicial | **falha própria**: cópia omitiu binário opcional TS da plataforma; launcher falhou antes da análise, sem testes | 1 | 22695 |
| node-version retomada | **falha própria**: retomada do snapshot completo | 0 | 24051 |
| red-complete-tsc | **falha própria**: corrigir só a cópia de dependências, sem flags/tipos alterados | 0 | 24113 |
| red-complete-effective-config | Comprovar todos os flags da base | 0 | 24116 |
| red-complete-graph | Delimitar grafo pg-only físico | 0 | 24118 |
| red-new-overlap-only | **finding**: contraprova nova no código antigo | 1 esperado | 24119 |
| green-tsc | **finding**: fonte corrigida, compilação fresca | 0 | 24565 |
| green-effective-config | Mesmos flags rigorosos no GREEN | 0 | 24566 |
| green-graph | Mesmo grafo completo, sem produto/CLI WIP | 0 | 24567 |
| green-all-units | **finding**: regressão após mudança real de código | 0 | 24569 |

Segunda **falha própria**, somente de instrumentação: o verificador posterior
esperava85 pela contagem histórica80+5, mas o output nativo já tinha86/86 verdes.
Foi corrigida a contabilidade com a regressão host preexistente, preservando o log
original e sem executar compiler/testes novamente. Nenhum retrabalho de prompt.
As falhas de preparação/contabilidade não são apresentadas como RED funcional.

## Preservação histórica e cleanup

Os 37 runs PostgreSQL históricos eram sequenciais e permanecem evidência adequada
dos efeitos SQL correspondentes **por inspeção do diff que não altera SQL/casos**.
Não equivalem a nova execução de PostgreSQL, prova nativa de isolamento, teste de
concorrência no banco ou aprovação dos bytes novos por QA. Nenhum dos37 foi repetido.

Helper host segue exatamente
`58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`:
`COMPONENT_FIX_ACCEPTED` e regressão independente11 são antecedentes preservados,
não reexecutados/reaprovados aqui. Não houve DB004/010/013, recursos DB, pools reais,
imagem/policy/seed alterados, leitura/cópia de source CLI013 em escrita, mudanças em
stories/QA/manifests/locks/config base/scripts/exports ou outros arquivos Data.

Todos os comandos tiveram seus process groups próprios confirmados ausentes após
close e novamente no cleanup. TMP exclusivo
`race010-a7c91-g2a_chox` removido com verificação explícita de ausência na mesma
execução, após persistir a evidência completa; nenhum recurso compartilhado removido.
Runner temporário de orquestração também removido. Recursos DB criados: **zero**.

## Hashes finais / handoff

| Arquivo | SHA-256 FINAL |
| --- | --- |
| `packages/tenancy/tests/support/postgres-harness.ts` | `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a` |
| `packages/tenancy/tests/postgres-harness.test.ts` | `20aa41222623381141c07de3a358c9a24177ba79961e07c634dfa0e87c4cf7e0` |
| `docs/implementation/evidence/010-doctor-case-race-fix.json` | `abb51a9c94ea2469663fd61dc01811a66a70f83889e1b24d3ba2384ebe221258` |

Somente os dois sources e estes dois registros próprios foram entregues. **Code
freeze; encaminhar a QA independente**, sem autoaprovação/Done e sem novas features.
QA deve avaliar atomicidade pós-await, consumo após falha e preservação do boundary;
coordenação atualiza story/status conforme seu fluxo.

**Memória consultada: sim** — handoff delegado, finding e contexto host/pins/G3
reaproveitados; consulta inicial MCP antes da implementação. Sem subagentes ou
MCP durante as execuções RED/GREEN. Arquivos de padrões apontados pelo framework
(incluindo fallbacks) e `/Users/satanare/RTK.md` não existem; nenhum foi criado.
