# 010 — Remediação de SEC010-HOST-01

**Candidato local validado pelo autor; revisão independente pendente.** Story010
continua `InProgress`. Não é QA PASS, Done, executor do produto ou G4/G5.

## Correção e ownership

O helper não chama mais `client.release()`, nem no abort nem ao detectar um lease
residual. `acquire`/`release` medem atividade, mas não identificam o dono do client:
`Pool.query` libera seu próprio empréstimo; quem usa `pool.connect()` libera em
`finally`, **inclusive com signal abortado**. O runner existente foi corrigido para
cumprir esse contrato, sem a guarda anterior `!signal.aborted`.

Não há interrupção SQL prometida pelo abort. O helper aguarda a Promise da prova
de role e o callback; as queries da fixture drenam sob os limites já existentes:
connect2s, statement3s, query4s, close6s. Nenhum timeout foi aumentado. O callback
não é iniciado se o abort for observado ao concluir a prova de role. Subwork deve
continuar sendo aguardado pelo callback; signal não é autorização para abandonar
queries ou deixar de liberar leases.

`Pool.end()` e eventos públicos `remove` continuam necessários antes do teardown;
contadores de clients/leases/Pool precisam zerar. O fallback de deadline usa apenas
`Client.end()`, nunca `release()`: sem fechamento confirmado, mantém erro/resíduo e
não remove Docker como se o Pool estivesse fechado. Não há claim de cleanup universal
para callback não cooperativo, lease esquecido, SIGKILL/crash ou driver em falha.

## Observer privado — contrato congelado

```ts
function executeRlsFixture(
  fixture: PostgresFixture,
  work: (context: RlsWork) => Promise<void>,
  options?: {
    observe?: (event: { readonly phase: 'acquire' | 'release' | 'end' }) => void
  }
): Promise<RlsRunResult>;
```

Chamadas atuais de dois argumentos permanecem válidas. O observer é síncrono:

- `acquire`: chamado durante o evento público de aquisição, após registrar o lease;
  pode chamar `controller.abort()` antes de o callback interno de `Pool.query`
  concluir a aquisição. Não libera/encerra o client nessa janela.
- `release`: chamado durante o evento público de liberação, após retirar o lease.
- `end`: exatamente uma vez se o fechamento for confirmado, após `Pool.end()` e
  remoção dos clients, antes de `fixture.cleanup()`; não é um evento fictício de Pool.
- Payload novo, congelado, só `{ phase }`: sem client, Pool, SQL, endpoint ou segredo.
  Exceção síncrona do observer vira `HOST_OBSERVER_FAILED`, sem escapar do emitter
  ou pular cleanup. Cancelamento observado durante role/work produz `CANCELLED`;
  um erro primário já registrado não é sobrescrito por abort tardio. Em particular,
  se o observer `end` abortar e lançar, o resultado mantém `HOST_OBSERVER_FAILED`,
  mesmo com signal abortado. Cleanup continua obrigatório e não há sucesso falso.

  Alinhamento documental do coordenador para **LOW010-CANCEL-PRECEDENCE-01**:
  explicitar a precedência real, sem alterar bytes do helper ou repetir testes.

Sequências observadas: role-only `acquire → release → end`; query/lease adicional
`acquire → release → acquire → release → end`. Não se promete alternância global
sob múltiplos leases concorrentes. `end` não é emitido se o fechamento não for confirmado.
Esse seam é infraestrutura privada de testes, não export/config/API do pacote.

## Validação executada

Snapshot físico pg-only exclusivo, com harness/teste base **sealed010**, não WIP
do owner doctor013. Fontes baseline e hashes vêm de
`010-rls-fixtures.json.phaseB.sourceSnapshots`; as três fontes próprias atuais e
os dois SQL foram identificados antes da compilação. Base completa herdada, com
`strict:true`, EOPT, `noEmitOnError:true`, `skipLibCheck:false`; zero waiver.
Node **26.13.0**, TypeScript **7.0.2**, pg/types **8.23.1**, pg-pool **3.14.0**,
PostgreSQL **18.6**, imagem/digest sealed010 mantidos.

| Execução focal | Motivo | Exit |
| --- | --- | ---: |
| oxlint, três fontes próprias, `--deny-warnings` | finding: alteração de código | 0 |
| tsc `-p packages/tenancy/tsconfig.focal.json` | finding: checagem nativa sem diagnóstico | 0 |
| tsc `--showConfig` | provar herança integral dos flags | 0 |
| tsc `--listFilesOnly` | provar grafo sem Drizzle/Nest/source do produto | 0 |
| node `--test`, duas suítes focais | **42/42**, fail/skip/cancelled/todo zero | 0 |
| node `rls-fixtures.integration.js` | semântica original + oito contraprovas novas | 0 |
| auditoria exata de IDs/PIDs no supervisor | fechamento/ausência próprios | 0 |

Comandos completos, cwd, PIDs, tempos, stdout/stderr integrais e respectivos hashes
estão em `evidence/010-host-cancellation-fix.json`. Não houve rerun de gate raiz,
instalação, emissão compartilhada/waiver, nem reexecução da lane004 real: sua evidência
histórica permanece apenas histórica. As duas tentativas iniciais de inspeção de
metadados tiveram falha própria de formatação/tipo, sem execução do helper/DB:
uma exit1 e outra exit0 com output excessivo; corrigidas sem repetir testes.

As oito contraprovas novas são subprocessos reais supervisionados, não handlers
globais que transformam exceção não capturada em sucesso:

| Caso | Primário | Prova adicional |
| --- | --- | --- |
| abort síncrono no primeiro `acquire` (role) | CANCELLED | callback não executado |
| abort no primeiro `release` (role) | CANCELLED | callback não executado |
| abort em query pendente de Pool | CANCELLED | settlement SQLSTATE57014; sem release pelo helper |
| abort com query pendente de lease explícito | CANCELLED | SQLSTATE57014; um release pelo caller |
| abort durante aquisição explícita | CANCELLED | um release pelo caller; sem query extra |
| observer lança em acquire / release / end | HOST_OBSERVER_FAILED | três casos; cleanup preservado |

Todos esses filhos saíram com exit1 esperado; os históricos SIGINT/SIGTERM saíram
130/143, agora drenando SQLSTATE57014 e liberando pelo caller. Saídas stdout/stderr
dos **12 filhos: zero bytes**, sem exceção não capturada/unhandled rejection/hang
observados. Não se executou o helper antigo perigoso: a prova estática independente
do double release foi reaproveitada.

Preservados **28 grupos** RLS, **36 SQLSTATEs** exatos, overlap e oracles/contraprovas.
**13 sessões de Pool** com close confirmado antes de Docker cleanup, leases finais0;
**14 containers + 14 redes** novos e próprios confirmados ausentes por ID, e todos
os filhos encerrados. Snapshot/link/homes próprios removidos e ausência verificada;
`node_modules` compartilhado preservado. Os 15+15 históricos não foram apagados ou
reclassificados. Nenhum banco externo, `.env`, pull, prune, internals/monkey-patch,
configuração relaxada, handler global ou novo recurso do harness foi utilizado.

## Freeze para fan-in independente

| Fonte | SHA256 |
| --- | --- |
| `packages/tenancy/tests/support/rls-fixture.ts` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |
| `packages/tenancy/tests/rls-fixtures.test.ts` | `ad1dbd703c4adb7ad29f439e06d242a125592a65550499716fbd7928bb07c07f` |
| `packages/tenancy/tests/rls-fixtures.integration.ts` | `a1bcbeb7fc4b49086a03d4ef0df1eda7f1c71f5213a56590d9c7234dc277f41a` |

Nenhuma alteração na story, harness WIP, testes do executor independente, SQL,
manifests/lock/configs ou relatórios históricos/QA. O revisor final deve ser distinto
dos dois autores. Este documento não encerra o finding em nome do QA.

**Memória consultada: sim** — briefing/lista/query MCP e contexto/artefatos sealed010
reaproveitados; sem consumir handoff do coordenador ativo ou gerar handoff MCP midtask.
