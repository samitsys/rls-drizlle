# Story020 — QA independente R1

**Veredito: FAIL. `deliveryApproved=false`.** Uma rodada, encerrada na falha real
de `npm run test:tooling`; sem QA fix, retry, aprovação ou transição da story.
Story020 permanece `Review`; story019 `Done` e ledger não foram alterados.

## Resultado e limite

- Workspace: **PRISTINE → PATCHED**, oito declarações,15 campos lógicos em dois
  formatos,30 edições,7874→8234 bytes. Os outros4871 arquivos físicos Drizzle,
  inclusive JS/CJS/maps, permaneceram idênticos; oito witnesses e controles/SRI
  preservados. Idempotência sem alteração de bytes, inodes ou timestamps.
- `lint`: native0, zero warnings. `typecheck`: **CLEAN/native0**, zero diagnósticos,
  accepted/unexpected vazios, identidade PATCHED; sem fallback waiver.
- `test:tooling`: **native1,21 testes,17 PASS,4 FAIL**, cancel/skip/todo0.
  Treze casos anteriores PASS; novos casos020: quatro PASS/quatro FAIL.
- Não executados: `npm test`, build, pack, consumidor ou exemplo020. Não há novo
  tgz, emissão principal020 ou aprovação G5. O dist existente continua sendo R8.

## Finding consolidado

### 020-R1-01 — HIGH — fixtures independentes não reproduzem os bytes normativos

**Local:** `packages/tenancy/scripts/drizzle-rc5-types-patch.test.mjs:49–50,69–70`.
Os dois template literals de `declarationFixture()` incluem um LF depois do
`sourceMappingURL`. Todos os oito preimages normativos preservados terminam
**sem LF**. `patchFixture()` escreve os templates diretamente, nas linhas94–96;
a fixture começa com bytes desconhecidos, não no estado normativo PRISTINE.

O helper recusa corretamente `Unknown/partial Drizzle patch state`. Não é erro
RLS, mudança runtime nem quatro bugs distintos; é uma falha da entrega de testes
que impede as provas independentes exigidas. Não afrouxar hashes/receita/helper
para acomodar a fixture errada.

| Caso que falhou, linha do teste | Evidência real |
| --- | --- |
|110 — preimages/postimages/idempotência | `inspect()` rejeita a fixture antes da aplicação; `tooling.log:43–49`. |
|201 — faults de staging/promoção/rollback | Esperava `/OWNED_STAGING_FAULT/`, recebeu rejeição do estado; fault não foi alcançado; `tooling.log:55–83`. |
|270 — CLI válida/inválida | Exits observados `[1,1,1,1,1,1,1,1]`, esperados `[0,0,0,0,1,1,1,1]`; `tooling.log:86–119`. |
|289 — compiler físico ESM/CJS | Baselines executados, mas `apply()` rejeita a fixture antes dos resultados PATCHED; `tooling.log:123–129`. |

**Impacto:** AC6 falha; idempotência/CLI na fixture e faults de escrita/rollback
não demonstrados. Testes negativos que aceitam uma rejeição genérica podem ser
vacuosos quando a fixture baseline já é inválida; seus PASS não provam todos os
branches pretendidos. O gate real native1 exige safe stop antes dos demais gates
e instalações, conforme o despacho.

**Devolução ao autor/coordenador:** corrigir apenas a geração das fixtures para
reproduzir exatamente os pre/postimages normativos, inclusive EOF, preservando
independência, hashes fechados, rigor e assertions. Não houve correção pelo QA.
Uma rodada posterior depende de código novo/finding remediado e novo freeze;
não foi iniciada nem autorizada por este parecer.

**Proveniência da causa:** preimages físicos preservados + leitura dos templates
congelados + erros brutos. Fixtures já foram removidas no teardown; seus bytes
não foram recapturados/recriados depois. Os hashes `normativePlusLfSha256` em
`derived-summary.json` são cálculos derivados dos preimages, não uma captura
posterior dos temporários.

## Compiler e rigor

`typecheck-checked-typecheck.json` registra o compiler real TS7.0.2, `exit:0`,
`signal:null`, `error:null`, `noEmit:true`, `strict:true`,
`exactOptionalPropertyTypes:true`, `skipLibCheck:false`, `noEmitOnError:true`.
Não houve emissão principal ou instalada para atribuir essas garantias a G5.

Os dois `020_COMPILER_RAW` de `tooling.log:29–30`, extraídos sem replay em
`tooling-compiler-observations.json`, mostram:

| Label do teste | Native exit | Diagnósticos | Depois do patch na mesma fixture |
| --- | ---: | --- | --- |
| `esm-pristine` |1 | Quatro TS2420 | Não executado |
| `cjs-pristine` |1 | Quatro TS2420 nos quatro `.d.cts` físicos | Não executado |

Labels `*-pristine` são nomes do teste, **não aprovação dos bytes normativos da
fixture**. Não há contraprova completa quatro→zero, nem execução dos positivos
undefined nos15 campos/negativos boolean/SQL/enums/EOPT nessa fixture. CLEAN do
workspace não substitui essa evidência nem declara suporte CJS da biblioteca.

## Rastreabilidade AC1–9

| AC | Estado R1 | Evidência/pendência |
| --- | --- | --- |
|1 — Receita/identidade | PASS no workspace | Helper standalone/receita fechada revisados; oito pre/postimages e witnesses, manifest/lock/URL/SRI e hashes exatos conferidos. |
|2 — Transformação/CLI | PARTIAL | Check/apply/check/idempotência reais no workspace native0,30 edições e idempotência física; caso independente CLI válida e baseline da fixture falharam. |
|3 — Ownership/integridade/cleanup | PARTIAL | Árvore4879/alterações somente8, controles preservados, cleanup observado; faults staging/promoção/rollback não alcançados. PASS negativos não substitui baseline válida. |
|4 — Distribuição/authority | PENDING | Integração estática revisada; pack/arquivo instalado/authority atuais não executados. Quantidade de membros e hash do novo tgz não comprovados. |
|5 — G3/G5 CLEAN | PARTIAL | G3 workspace PATCHED/CLEAN/native0 e flags efetivas comprovados. Emissão principal, core-only e G5 instalado020 pendentes. |
|6 — Contraprova/limites | FAIL | Finding020-R1-01; baselines ESM/CJS native1/quatro, sem PATCHED0 na mesma fixture nem positivos/negativos posteriores. |
|7 — Regressões/evidência | PARTIAL | Treze testes tooling anteriores PASS; históricos e fontes preservados.16 negativos do prepare principal e23+11 instalados não executados nesta rodada. |
|8 — Mesmo novo tgz/finalização | NOT_RUN | Safe stop: sem pack, consumer/example,152 casos/64 X01/quatro faults ou finalização instalada020. |
|9 — Produto/comunicação | PARTIAL |35 fontes runtime, dist existente R8, históricos e checkout preservados; nenhuma alegação de suporte. Não há novo pacote020 para comparar seus membros dist. |

## Execuções realmente realizadas

WT/cwd exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
`node` e `npm` absolutos de `/workspace/operator/.nvm/versions/node/v26.13.0/bin/`;
argv, timestamps, PID/PGID e exits estão nos sete `*-launch.json`,
`*-invocation.json` e `*-runtime.json`. Helper abaixo é
`packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs`;
`--project-root` recebeu o WT absoluto, não um default.

| # | Comando efetivo | Motivo | Native/child exit | PID/PGID | groupEmpty |
| ---: | --- | --- | ---: | ---: | --- |
|1 | `node <helper> --check --project-root <WT>` | Baseline PRISTINE antes de escrever |0 |99226 | true |
|2 | `node <helper> --apply --project-root <WT>` | Aplicação explícita autorizada |0 |99474 | true |
|3 | `node <helper> --check --project-root <WT>` | Confirmar identidade PATCHED |0 |1395 | true |
|4 | `node <helper> --apply --project-root <WT>` | Provar idempotência, não retry |0 |1702 | true |
|5 | `npm run lint` | Gate do código020, inclui compat |0 |2336 | true |
|6 | `npm run typecheck` | G3 atual exige CLEAN/native0 |0 |2633 | true |
|7 | `npm run test:tooling` | Tooling anterior + nova contraprova numa execução |1 |3124 | true |

Nenhum sinal, spawn error, stopReason ou escalada nos sete grupos. O
`AssertionError: SAFE_STOP_STEP_FAILURE` do coletor é a parada intencional ao
native1 real do tooling, não um finding de instrumentação nem um segundo gate.
Compilers/CLIs internos pertencem à única execução de tooling, não a retries.

Coletores/análises offline: `preflight.py` uma vez; `snapshot-patched.py`
após apply, após idempotência e ao encerrar; `summarize.py` duas vezes, a segunda
para conferir flags e registrar falha própria de extração de metadados. Uma
consulta read-only usou a chave inexistente `receipt.compiler` e recebeu
`KeyError`; corrigida para `receipt.checked` sobre o mesmo bruto. Classificação:
**falha própria de parser**, sem reexecução de compiler/gates. Zero retries de
produto, QA fixes, retrabalho de prompt, agentes adicionais ou DB source reruns.
Verificação final offline apenas relê e sela evidências; não é nova rodada.

## Freeze, ambiente e reutilização

- Freeze38: `96acfa9d070a3c9e6085225da1fb9a893059ff0523e49f948132b8e182b52585`.
  União31 paths R8 +10 autorais,38 únicos;28 antigos byte-idênticos, três deltas
  autorizados. Sem aprender novo freeze para tolerar drift.
- Helper SHA256: `5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51`.
- Recipe SHA256: `4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`.
- Ambiente: Node26.13.0/npm11.20.0, TypeScript7.0.2, NestJS12.3.3,
  Drizzle1.0.0-rc.5, mysql2dev3.24.6. Pins/flags não alterados; sem instalação.
- Conferidos novamente1314 arquivos históricos,606 do checkout,35 fontes runtime
  e11 hashes de provas reutilizadas; todos inalterados. Dist existente igual aos
  membros distribuídos R8. Tabelas de paths/hashes em `freeze-before.json`.
- Reutilizados doctor162/162 e PG53/53 R4 pela proveniência/hash compilado R6;
  não são novas execuções020. R8 permanece PASS local experimental com
  native1/quatro TS2420 e emitter2, **não reclassificado CLEAN**.

## Cleanup e preservação

Sete grupos externos vazios; sete roots dos coletores ausentes após remoção
owned por dev/ino. Cwds das duas observações compiler ausentes. Fixtures do
tooling usam `finally/dispose`, com ownership/ausência verificados; não há erro
de teardown reportado. Limitação: IDs físicos de cada fixture interna não foram
todos serializados; a prova é o fluxo de teardown/assertions dos testes, não uma
lista posterior inventada. Leases workspace/patch ausentes.

Nenhum recurso PostgreSQL/Docker criado nesta rodada; nada alheio foi removido.
O workspace permanece intencionalmente **PATCHED**, não é resíduo a desfazer.
Receipts parciais atuais foram preservados como produzidos; sem restauração de
receipts antigos, despatch ou rollback parcial. Origem/018/consumidor externo sem escrita.
Sem commit/push/PR/merge/publicação ou mudança de story/ledger pelo QA.

## Arquivos da entrega e documentação

- Este parecer e `docs/qa/evidence/020-drizzle-rc5-types-patch-r1.json`.
- Brutos, snapshots, preimages, diffs, receipts e coletores exclusivamente em
  `docs/qa/evidence/020-drizzle-rc5-types-patch/r1/`.
- `derived-summary.json`: extração consolidada; `evidence-manifest.json`: catálogo
  de hashes finais sem autorreferência; `verify-final.py`: verificação read-only
  dos inputs/árvore física/limites e produção do catálogo.

Memória consultada: **sim** — query focal020; reaproveitados ADR0010/019R8,
proveniência e coletores já validados. Documentação externa da tarefa reutilizada:
DrizzleRC.5, TypeScript/EOPT7.0.2, Node26/fs e npm11.20.0 conforme design/ADR0013;
sem nova consulta ou implementação de API externa nesta consolidação. Esses
documentos não substituem evidência física nem são declaração de suporte.

**Parada:** entrega não aprovada; devolver finding020-R1-01 ao autor/coordenador,
preservando todas as falhas em lote. Nenhuma continuação automática.
