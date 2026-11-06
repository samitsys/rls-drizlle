# QA009 — revisão estática e focal do bootstrap

**Resultado parcial: finding HIGH confirmado; devolver a Dev009.** Não é verdict
da story, QA-A integrado, G3 PASS ou aprovação de G4/G5. Story009 não foi alterada.
Revisão independente de autoria009/010/013, em 04/11/2026.

## SEC009-RUNNER-SIGNAL-01 — HIGH

- **Owner:** Dev009.
- **Local:** `packages/tenancy/scripts/run-tests.mjs:26–36`; interação com
  `compile-checked.mjs:28–49` (lease).
- **Problema:** o runner usa `spawnSync` com `detached:true`, mas não trata
  SIGTERM/SIGINT nem encaminha cancelamento ao grupo filho. O encerramento por
  sinal do próprio runner não alcança o trecho que mata o grupo após `spawnSync`
  nem o `finally` de invalidação/cleanup.
- **Esperado:** cancelamento encerra os processos owned, aguarda teardown limitado,
  revoga admissão/recibo e libera somente seu lease. Nenhum runtime residual.
- **Observado em PoC real:** SIGTERM encerrou o runner PID **85075**; o processo
  `node --test` PID **85077** continuou vivo, reparentado a PID1, com a suíte PID
  **85078** viva no mesmo PGID85077. Recibo e `.checked-lease` permaneceram presentes.
- **Risco:** cancelamento de futuras lanes DB/HTTP pode deixar operações/recursos
  ativos sem teardown; o lease residual também bloqueia novas preparações. Não
  executei DB e não afirmo vazamento RLS ou alteração comprovada de banco.
- **Proveniência:** arquivo revisado SHA-256
  `7841436efa75ea52b4f96f0247683d776d19fb984bae7eae7d25e2c808d10924`.

### Reprodução e encaminhamento

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node docs/qa/QA009bootstrap-audit.mjs
```

O auxiliar confere os hashes frozen, copia fisicamente apenas os arquivos009/core
enumerados e dependências instaladas do lock, sem workspace link e sem ler010/013.
Usa os configs reais inalterados, fixture de tipos009 e uma suíte própria que
registra PIDs e aguarda. Emite **somente esse snapshot focal**, inicia o runner e
envia SIGTERM ao PID do runner depois que a suíte confirma início. Captura estado
do recibo/lease e `ps` dos PIDs conhecidos. Não há gates globais ou includes
adulterados para alegar aprovação integrada.

Dev009 deve implementar cancelamento observável enquanto o filho está ativo,
encaminhamento ao grupo owned, espera de teardown e escalada limitada, com
invalidação do recibo e cleanup por token. Regressão independente deve cobrir
SIGINT/SIGTERM durante runtime, inclusive filho resistente ao sinal, sem remover
lease/output de outro owner. **Não corrigi o código autoral.**

## O que foi auditado

Leitura integral de AGENTS fornecido, README, Constitution, story009, relatório009
A/B/C, desenho009, ADR0005/0006/0007 e arquivos frozen009: quatro scripts novos,
contratos/barrel `/drizzle`, fixtures e wrappers TS, configs e manifests. Sem Git
disponível; identidade por SHA-256. `RTK.md` herdado não foi localizado.

### Evidência histórica focal conferida independentemente

- **17 hashes** de `phaseC.inputHashes` coincidem com os arquivos frozen atuais;
  lock preservado: `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
- Archives Brotli decodificados sem perda: B **111267 bytes**, SHA-256
  `1e430dd8209c00d29b6beb17b45ad8a46dacae9af51708f581ae16623bb7a360`;
  C **2355774 bytes**, SHA-256
  `12567cd201b5d66767f9ddce131fa110f07174e286031bdd91b33833ed3467fd`.
- Parser de auditoria próprio compara os **sete diagnósticos completos** aos
  literais dos ADRs, incluindo continuações. Checkers integral/alvo native**1**,
  emissores native**2**, wrappers operacionais**0**; nunca strict PASS.
- Nos logs test/build: integral **629** arquivos; alvo test **628**, build **625**;
  emissor corresponde ao grafo-alvo em contagem, e lista **9/24** arquivos emitidos.
  Configs registram strict:true, skipLibCheck:false, EOPT:true e
  noEmitOnError:false exclusivamente no emissor.
- **Por target**, remoção das 16 directives: sete upstream + 16 rejeições locais;
  reparo mantendo directives: sete upstream + 16 TS2578. Cada caso foi confrontado
  separadamente com path da fixture, linha, coluna, código e hash da mensagem;
  TS2578 na directive correspondente, não apenas exit1 ou contagem global.
- Os **seis hashes** das declarations aceitas coincidem entre script009,
  `006-rc5-fixtures.json.graphInputs` e dependência física atual.
- Runtime arquivado: **3 testes / 3 pass / 0 fail**; consumer por diretório:
  native**1**, sete exatos, grafo alcança `dist/drizzle/contracts.d.ts`, não o
  source do contrato. Não é consumidor tgz/G5.

### Revisão estática dos controles

Conferidos multiconjunto exato, identidade RC.5/pins/lock/resolução, mensagens
multiline e paths físicos, bloqueio de diagnósticos locais/globais/TS2578 e saída
inválida, exits checker1/emitter2, checker integral e alvo, staging/inventário,
hashes antes/depois, recibos e descoberta de suítes/lanes. Bootstrap mantém casos
de zero suítes, stale/rename, quatro artifacts removidos, symlink/dangling/parent,
target arbitrário e cleanup de ownership incerto. A inspeção encontrou a falha de
cancelamento acima; esta lista **não equivale à execução de todos os negativos**.

O contrato é type-only, preserva generics Drizzle e access obrigatório e não
implementa factory fake, executor SQL ou proteção de banco. Não identifiquei na
superfície lida exports root novos indevidos; a prova de pacote instalado pertence
à fase integrada/consumidor.

## Execuções próprias e cleanup

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Python: shape da evidência009 | Localizar archives/pins sem ler WIP | exit0 |
| Python: runtime/finalFocal/inputHashes | Selecionar Node absoluto e conjunto frozen | exit0 |
| Node26: decodificar archives B/C | Integridade e estrutura raw | exit0 |
| Node26: estrutura de records C | Identificar tentativas finais versus falhas anteriores | exit0 |
| Python: keys de snapshot006 | Localizar identidade histórica das declarations | exit0 |
| Python: shape de graphInputs006 | Confirmar formato do inventário histórico | exit0 |
| Node26 `QA009bootstrap-audit.mjs` | Auditoria raw + reprodução independente do risco de sinal | exit0: finding reproduzido; prepare focal wrapper0/full1/alvo1/emitter2 |
| Node26 `QA009bootstrap-oracles.mjs` | Conferir oracles caso a caso e seis hashes006/atuais | exit0 |
| Python: resumo/hashes e ausência do TMP | Selagem da evidência e verificação final | exit0 |

Exit0 dos auxiliares significa **auditoria/PoC executados**, não ausência de bug.
Uma tentativa de `patch` do auxiliar foi recusada por falta do envelope
`*** Begin Patch`; corrigida antes da execução, sem escrita parcial (**falha
própria de edição**, não repetição de gate ou retrabalho de prompt).

Cleanup na mesma execução: somente grupos/PIDs owned85075/85077/85078 encerrados;
**zero PIDs residuais**, TMP `QA009bootstrap-OAXbRK` removido e ausência reconferida.
Nenhum output/lease compartilhado foi adquirido, lido ou limpo; sem DB, instalação,
remotes, subagentes ou handoff MCP midtask.

## Limites e próximo gate

Não executei `npm run lint`, `typecheck`, `test`, `build`, bootstrap completo nem
lanes integrais. Não li os sources010/013 em escrita. SIGINT não foi reproduzido;
o finding demonstra SIGTERM, e ambos carecem de handling na inspeção estática.

Os artifacts/recibos físicos históricos do autor já estavam removidos: não
recalculei o digest histórico dos **5739 inputs**, hashes dos bytes dos outputs ou
cleanup original a partir daquela árvore. Conferi integridade do archive, logs e
fontes preservadas; o inventário histórico9/24 é da **lista de emissão**, não
reinspeção de artifacts já apagados. A preparação da PoC gerou recibo novo e válido
em outra árvore física, com checker1/emitter2 e contraprovas16/16, antes do sinal.

Parada pelo finding HIGH acionável. QA-A/global continua pendente após correção e
freeze de todos os writers; reaproveitar esta auditoria somente por hashes iguais.
G3 permanece parcial; **G4/G5 sem waiver**. Sem transição Review/Done.

**Memória consultada: sim** — briefing/handoff-list/query no escopo
`Nortrez/rls-drizzle`; reaproveitados contexto do coordenador e limites dos waivers,
sem consumir handoff de sessão ativa ou interpretar memória como autorização.

## Arquivos de entrega

- `docs/qa/evidence/009-bootstrap-static-review.json` — diagnósticos, registros
  próprios, PIDs/ps, hashes/oracles e cleanup. SHA-256:
  `0e5afbff2e0ac5c3eb4252a69c6ed283b5f91f53ee1f53ae5637151584fc8f57`.
- `docs/qa/QA009bootstrap-audit.mjs` — PoC/auditor; SHA-256
  `ab52342fa91d528885e22d39adbe53fee4128c12a7aee592d4f7c5921edbf24d`.
- `docs/qa/QA009bootstrap-oracles.mjs` — auditor suplementar; SHA-256
  `a03201f3c8909f8dfa1f776e41107c50765aad23224000ce367929ef18afe78a`.
