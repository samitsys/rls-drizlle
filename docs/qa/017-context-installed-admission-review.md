# Q9 — Fan-in017 e primeira tentativa pública de admissão instalada

Data: **05/11/2026**. Veredito: **BLOCKED — runner antes de G5**.
**G5 NÃO EXECUTADO.** Não houve pack, instalação, compilação ou runtime consumidor.
Não é `G5_BLOCKED` por diagnóstico upstream. Status das stories/registro intocados.

## Autoridade e reaproveitamento

Validações somente no snapshot físico
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.
Manifesto `qa017-combined-input-manifest.json`, SHA-256
`0d5cb4a686272fd46ffc1f270c624458c7cc3e7382b7d54920a5d4256023ed20`.

-811 inputs, mesmos paths Q8; delta exato de13 overlays: seis sources D2 CLI,
  quatro testes T3/F4 e três stories documentais. D1/T2 não permanecem congelados.
-9807 arquivos de dependências e três symlinks internos conferidos antes/depois.
  Configs/pins e os811 inputs permaneceram intactos. Manifestos históricos não
  foram usados para admitir este novo grafo.
- Q7 fechado: review JSON `08d49ec2e40944ed2b3556821c3124c38aa685b83a712916303e4ea8c8a9f223`,
  raw `1281945cae9a74f99209cb0235805cabe431f602e4e28caecb154037529bf569`.
  Das46 bindings históricas,44 paths presentes no snapshot coincidem; os dois
  reports documentais `016-context-doctor-captures.md`/`016-context-doctor-tests.md`
  não estão neste snapshot. Não se alega46/46 arquivos locais: esses textos não
  integram o grafo compilado; a evidência fechada Q7 foi lida/arquivada separadamente.
- Q8 fechado: review JSON `befac4a6b0a5ec30f4c529bf1656130632e3a2de743c8558a5d44cf5f6d7926d`.
  Reutilizados seus coletores subprocess/hash e receipts/classifier existentes.
  Q7/Q8 não aprovam a instalação017. I1/I2 lidos; nenhum handoff de outra frente.

## Comandos observados — uma execução de cada

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node` e PATH inicial
prefixado pelo mesmo bin. Node26.13.0, npm11.20.0, TypeScript7.0.2, DrizzleRC.5 exata.
Grafo completo:72 entradas source/test e1189 arquivos transitivos; nenhum excluído.
`strict`, EOPT, `noUncheckedIndexedAccess`, `noEmitOnError`:true;
`skipLibCheck`:false. Flags/configs preservados, sem shim/driver/install no root.

| Comando | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1, exatas7 aceitas, zero locais; **não TSC PASS** |
| `npm test` | **0** | **959/959**, fail/cancelled/skipped/todo todos0 |
| `npm run build` | **0** | Build condicionado,116 arquivos; não strictcompile PASS |
| `npm run test:consumer` | **1** | `INSTALLED_WRAPPER_FAILED`, antes de LaunchProof/pack/install/G5 |
| `node packages/tenancy/scripts/clean-output.mjs test` | 0 | Após arquivo das evidências e revogação do receipt próprio |
| `node packages/tenancy/scripts/clean-output.mjs build` | 0 | Após arquivo das evidências e revogação do receipt próprio |

Contagem959 vem do output real da suíte integrada, **não Q7+Q8 somados**.
Pretest e build: checker full1/target1, emitter2, wrapper0, `WAIVER_APPLIED`.
Cada pipeline executou16 controles removed e16 repaired, ambos native1 e oracles
esperados. Não são os23+11 negativos instalados, que não chegaram a executar.

Receipts locais gerados pelo pipeline, verificados por token/target e arquivados:

| Alvo | Token | SHA-256 receipt |
| --- | --- | --- |
| test | `ae6c42be-0681-49a1-9331-5ea7e3316009` | `4284dcd5d741370caa3fc5cc222d43b0c22779fcf36b052cd27a0ae16f0395ed` |
| build | `3df4f02e-d54c-4dec-8cdc-dd77fc1cb172` | `0f60adc8feb98ac82412a53486678ca5ae8f7a9851e8f66599c2089e7225b700` |

Não foram escritos/carimbados manualmente. O consumer falhou antes de chamar
`verifyReceipt`; não se confunde presença local desses receipts com admissão instalada.

## Finding consolidado — Q9-RUNNER-01 / HIGH

**Owner:** I/@dev, runner instalado017. **Fase:** `cleanEnvironment`, pré-lease.
**Paths mínimos:** `packages/tenancy/scripts/run-consumer.mjs:49–59,175–177` e
`packages/tenancy/package.json` (`scripts.test:consumer`).

**Expected:** o comando público `npm run test:consumer`, com Node26 e ambiente
privado reconstruído, deve alcançar LaunchProof/PackAuthority/pack e depois G5.
**Actual:** exit1 em0,862s, apenas `INSTALLED_WRAPPER_FAILED`; sem report instalado,
run/control roots novos, artifact identity, lock, compiler ordinal ou supervisor.

O caller entregou PATH começando exatamente por
`/Users/satanare/.nvm/versions/node/v26.13.0/bin`; HOME/TMPDIR/cache próprios e
user/global npm configs vazios. Nenhum PG*/DATABASE_URL/NODE_OPTIONS/NODE_PATH,
token/senha/credential foi herdado. npm logs confirmam Node/npm/configs usados.

O npm11.20.0 instalado altera PATH para executar lifecycle scripts:
`@npmcli/run-script/lib/make-spawn-args.js:32` chama `setPATH` e
`lib/set-path.js:30–37` antepõe `projectPath/node_modules/.bin` e ancestrais.
O script do pacote apenas chama `node scripts/run-consumer.mjs`, sem reconstruir PATH.
Logo seu primeiro componente será `<snapshot>/packages/tenancy/node_modules/.bin`,
mas `cleanEnvironment():59` exige que seja o bin Node fixo. O guard rejeita a
invocação pública **antes** de `leaseAsync` e de qualquer compiler instalado.

**Precisão da evidência:** a falha/exit/stderr e ausência de launch foram observados;
o componente PATH do lifecycle é **derivado do código exato do npm instalado**,
arquivado e hasheado, não um dump dinâmico do env do child. O catch genérico não
exporta stack/guard; não se inventou uma captura. Nenhum rerun diagnóstico foi feito.

**Fix mínimo solicitado, não aplicado:** compatibilizar o entrypoint público com a
reconstrução/validação do PATH exigida pelo wrapper e adicionar regressão usando
o comando npm real. Preservar pin/realpath do Node e rejeição de ambiente sensível;
não desabilitar o guard, chamar worker direto, editar receipts ou relaxar G5.

## Instalação: fatos ausentes, não diagnósticos presumidos

| Etapa | Estado |
| --- | --- |
| LaunchProof / PackAuthority instalada / fresh tgz | NÃO EXECUTADO; digest/identity não produzidos |
| `npm install` / `npm ci` nos sandboxes | NÃO EXECUTADO; lock/closure instalados inexistentes |
| G5 core-only / Nest baseline | **NÃO EXECUTADO**; native exit/diagnósticos/ordinal não observados |
| Negativos23 legados +11 contextuais removal/repaired | NÃO EXECUTADO |
| Emissão/runtime root/core, Nest DI/HTTP, SQL e CLI2 | NÃO EXECUTADO |
| Exemplo via mesmo tgz admitido | NÃO EXECUTADO: nenhum tgz/admissão/lifecycle instalado disponível |

Não há SHA tgz, lock, installed graph, native G5 exit ou process ordinal a reportar.
As sete tuplas de G3 **não são evidência de que G5 falharia com as mesmas tuplas**.
Nenhum fallback, emissão instalada ou waiver G5 foi usado.

Lacunas I2 permanecem: fault instalado no segundo/último setter não implementado;
trace/cancel doctor sem prova integral. Não se cobre AC4 por inferência dos testes
source015 nem se aprova CLI2/schema2/conformant/unknown/unsupported por wiring estático.
SQL/HTTP source015, Q7 PG e capturaQ3 **não foram repetidos**.

## Cleanup e retenção

Na mesma execução, antes de limpar, foram arquivados logs integrais, checked records,
receipts, outputs emitidos, npm debug logs e fontes exatas do protocolo npm.

- Receipts próprios revogados; clean-output test/build exit0. Sem `.checked*`,
  lease/staging, `dist` ou `.test-dist` remanescentes no snapshot.
- Dois sandboxes negativos identificados nos pipelines confirmados ausentes:
  `tenancy-009-negatives-TesiwL` e `tenancy-009-negatives-a3FErc`.
- HOME/config/cache/tmp privados removidos pelo path exato desta execução, após
  inventário/hash e conferência dev/ino; npm logs preservados fora desse root.
- Supervisor units PID/PGID45392: childExit0/groupEmpty:true, sem escalation.
  Consumer não chegou a criar supervisor; seu PID/PGID **não foi observado**.
  `ps` posterior exit0, sem processos dos paths do snapshot/private/sandboxes.
- Nenhum launch root novo ou recurso de fixture adquirido; cinco slots
  `legacy/context/cli-drift/cli-unsupported/cli-context-unknown` não alcançados.
  Nenhum Pool/listener/container/network instalado a drenar/remover. Não se fez
  Docker probe/prune, adoção por label ou remoção de recurso alheio.
-811 inputs/9807 deps/três symlinks e14 reports históricos/controle intactos após.

**Retidos intencionalmente:** snapshot e
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-q9-m4_9e6wy`
com logs, receipts históricos e cópias de outputs para evidência/remediação. Não
constituem runtime authority após revogação, nem se afirma zero temporários.

## Registro de execução e parada

Uma rodada por novo fan-in D2/T3/F4: (1) integridade/versões; (2) lint/typecheck;
(3) suíte integrada/pretest; (4) primeiro build condicionado; (5) primeira tentativa
pública consumer; (6) análise estática dos mesmos raws/protocolo npm; (7) arquivo,
cleanup e verificação final. Cada gate rodou uma vez. Nenhum retry, autofix,
subagente, falha de parser ou retrabalho de prompt. Q9-RUNNER-01 é finding de runner,
não falha própria de instrumentação. Critério de parada: primeiro bloqueio causal.

**Memória consultada: sim** — busca017/G5 e instrumentação Q8 reaproveitadas;
ADR0006/0007 e limites Q7/Q8 preservados. Sem escrita de memória ou handoff alheio.
