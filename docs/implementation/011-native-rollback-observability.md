# 011 — Observabilidade nativa de rollback: UPSTREAMSPIKE_ONCE

Executor: **Aria, pesquisador runtime upstream, não QA**. Data: **04/11/2026**.
Janela do run: **23:32:03Z–23:32:13Z**. Autorização limitada:
[story011, UPSTREAMSPIKE_ONCE](../stories/011-tenant-sql-executor.md#pesquisa-upstream-única--upstreamspike_once).
Story continua Draft; AC3 e pré-requisitos QA-A da biblioteca não foram alterados.

## Resultado

**No caminho ensaiado, o erro secundário não foi exposto ao caller pelas APIs
públicas observadas.** A transaction Drizzle devolveu por identidade o primário
literal lançado pela callback, mesmo com ROLLBACK retido no transporte. Não houve
campos próprios `cause`/`errors`/`error` nem eventos públicos de erro client/Pool
antes do cleanup. **AC3 não resolvido; nenhuma aprovação G3 integral/G4/G5.**

| Caso no mesmo run | Wire/contexto comprovado | Rejeição pública observada |
| --- | --- | --- |
| Controle Drizzle real | BEGIN confirmado, callback uma vez, SELECT1, setter LOCAL parametrizado e canário owned com RETURNING; ROLLBACK simples encaminhado e CommandComplete + ReadyForQuery I recebidos | `returned === primary`; 0,333 ms entre captura do ROLLBACK e rejeição |
| Fault Drizzle real | Mesma sequência; após work-throw, exatamente um FrontendQuery ROLLBACK retido, zero encaminhamentos/CommandComplete; sessão anteriormente Ready T | `returned === primary`; **1202,148 ms** com `query_timeout=1200`; nenhum secundário exposto nos canais inspecionados |
| Calibração pg direta condicional | Novo Pool/proxy, mesmo hold exato; apenas `client.query('ROLLBACK')` standalone, sem BEGIN nem substituição de transação Drizzle | Erro nativo **`Query read timeout`**, stack pública `pg/lib/client.js:694:17`; **1201,356 ms** |

A calibração foi executada porque o fault Drizzle não expôs erro secundário; foi
prevista na autorização e integra **um único experimento delimitado**, não variantes
repetidas. Não fabricou erro/AggregateError nem adicionou ROLLBACK ao caminho Drizzle.

## O que é prova runtime e o que permanece inferência

- Runtime: handshake autenticado, role runtime direta, BEGIN/ROLLBACK no wire,
  fronteira work-throw → captura do único ROLLBACK, retenção sem encaminhamento,
  ausência de confirmação do servidor, duração bounded e erro nativo pg explícito
  na calibração. Não houve sleep como oracle de ordering.
- O único comando pendente no fault era esse ROLLBACK; a resolução após aproximadamente
  1200 ms coincide com o timeout público configurado. Os deadlines do probe,
  statement_timeout, idle-in-transaction e socket timeout eram maiores e não foram
  reportados como origem. Wire/contexto/tempos e calibração sustentam o mecanismo
  de fault, sem atribuição baseada somente em leitura estática.
- **Não observamos diretamente a identidade/shape de um objeto secundário oculto
  dentro da chamada Drizzle.** Não copiamos para ela o erro observado no pg direto.
  A conclusão é limitada aos canais/caso inspecionados, não impossibilidade universal
  de observação por qualquer API futura.
- A fonte RC já inspecionada captura `rollbackError` e relança `error`; o resultado
  runtime é consistente com essa explicação. Não se trata de defeito Prisma/0.45.4
  transferido por suposição, nem de nova inspeção estática substituindo reprodução.
- O canário de controle foi desfeito por rollback confirmado. No fault, ROLLBACK
  não chegou ao servidor: a conexão foi descartada, backend ausente foi confirmado
  e o oracle administrativo fechado voltou a conferir **18 tuplas exatas**. Isso
  não afirma que o comando ROLLBACK bloqueado tenha sido executado.

## Ambiente e isolamento

- Node **26.13.0**, `darwin/arm64`, executável absoluto; pg **8.23.1**,
  Drizzle **1.0.0-rc.5**, TypeScript **7.0.2**, @types/pg **8.23.1**,
  @types/node **26.6.6**. Nenhum registry/install novo.
- Helpers/SQL/deps em **cópias físicas**, 5693 arquivos de dependências com hashes,
  zero symlinks. Helper010 conferiu o hash autorizado:
  `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`.
- Helper host pg-only compilado antes do runtime, **tsc nativo exit0, stdout/stderr
  vazios**, com todos os flags da base preservados, inclusive strict/EOPT,
  skipLibCheck:false e noEmitOnError:true. Não é typecheck Drizzle/biblioteca.
- O probe `.mjs` é pesquisa JS original sobre imports públicos pg/Drizzle, sem
  type stripping, build/emissão011, import de library/src, stubs ou runner raiz.
  Comando runtime do probe terminou **exit0**; os sete diagnósticos conhecidos
  continuam waiver parcial de G3, não foram recompilados/reclassificados aqui.
- PostgreSQL **18.6**, Docker Desktop **29.6.1**, imagem local sem pull:
  `postgres:18.6-alpine`, ID/digest
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`,
  `linux/arm64`. Container/rede novos, labels/ownership conferidos pelo harness,
  tmpfs e endpoint loopback efêmero, role `fixture_app` sem superuser/BYPASSRLS/
  memberships/ownership. Nenhum DB externo ou credencial admin no microprobe.

Proxy fixture TCP próprio, não adapter de produto: startup/auth opacos, framing
bounded (frame 64 KiB, pending 256 KiB/direção, total 1 MiB/conexão, 2048 frames,
deadline 8 s), backpressure e exatamente uma conexão por caso. Só o frame simples
de ROLLBACK armado foi retido; não foi modificado/flushado/reutilizado. Frames
extended das queries parametrizadas anteriores passaram opacos; o alvo de fault
foi comprovadamente **simple Query**, não extended/TLS. Credenciais/payloads/valores
SQL privados não foram logados; evidência conserva apenas metadata protocolar e
resultado/canário booleano, além dos bytes reproduzíveis do source fechado.

## Cleanup e preservação

- Três leases experimentais: `release(true)` **uma vez cada**, conforme rejeição;
  três Pools próprios encerrados, clients removidos e contagens zeradas. Pool
  host do helper também encerrou com zero leases e zero eventos de erro.
- Três proxies/ambas as pontas encerrados, buffers retidos descartados. Consultas
  públicas parametrizadas de `pg_stat_activity` confirmaram cada PID backend ausente
  **antes** do oracle pós-caso. As portas **61832/61835/61843** não tinham listener
  no check lsof final, exit1/saída vazia por ausência.
- Container `17bc28ffed41d709a0f780195ebb27cc72dcafa8185b9099ad5dd68fc5534940`
  e rede `68baf83eca64a2a1373cd2fea9f1ecfd3602c430ee42c6a38f1d2c2be97d757e`
  removidos/ausentes por IDs e ownership, sem prune/coleta global.
- **74 PIDs Docker próprios ausentes** no check posterior; grupos dos cinco
  comandos nativos ausentes. O snapshot `PipeWrap/ProcessWrap` foi anterior ao
  exit do worker, não resíduo de processo após esses checks.
- TMP owned e cópias físicas removidos e ausência conferida. Seis inputs fechados
  preservados por hash. Nenhum shared output, source/config/lock/story/QA foi editado.
- Quatro exits2 iniciais de psql foram retries bounded de readiness do harness;
  PostgreSQL ficou pronto e os cenários executaram uma vez. **Zero falhas próprias
  e zero retrabalho/variants de spike.** Cleanup terminou na mesma execução.
  Ramo de cancelamento/sinais deste novo probe não foi exercitado; não alegamos
  testes de sinais aprovados por existência dos handlers.

## Evidência e consequência para 011

[011-native-rollback-observability.json](evidence/011-native-rollback-observability.json),
SHA-256 **`07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`**:
source bytes/hashes do probe/orquestrador/helpers/config, manifest físico de deps,
proveniência pública vendor, argv/UTC/exits/stdout/stderr sanitizados dos comandos
nativos, fases Docker/PIDs, timeline wire, erros realmente observados e checks
de cleanup. Saídas Docker contendo metadata privada/SQL/auth não foram persistidas
como dumps; somente contagens/fases/argv redigido e resultados fechados verificados.

O seam genérico011 pode preservar motivos **observáveis**, mas este experimento não
oferece um secundário ao caller nativo para ele agregar. Mantém-se o **blocker de
AC3 nesse ramo**, sem auto-QA, G4/G5, alteração de contrato ou solução por proxy em
produção. Próximo passo é avaliar alternativa sustentada por APIs públicas, não
repetir esta reprodução suficiente. Aceite humano só seria necessário para mudar
um invariante real, por exemplo dispensar preservar o secundário; nenhum foi presumido.

Memória consultada: **sim, pelo contexto coordenador já fornecido e reaproveitado**;
nenhuma chamada MCP midtask, handoff ativo consumido ou subagente. Execução classificada
**NEW_PROBE / UPSTREAMSPIKE_ONCE**, separada de autoria da biblioteca e de QA.
