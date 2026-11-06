# 014 — causa de F014-WR-01 comprovada

**CAUSE_PROVEN_DIAGNOSTIC_ONLY.** Falha no drain do worker privado, não no corpo
de um probe. Uma reprodução instalada, sete corpos concluídos, **zero CASE_FAIL**.
Não aprova RLS, candidato, G5 ou overlay; finding permanece aberto para correção.

## Cadeia causal observada

1. `ownPool()` cria **uma única** Promise `socketsClosed`. Um `remove` anterior
   com `clients.size===0` resolve-a permanentemente; conexões posteriores não
   recriam a barreira. Isso ocorreu nos pools **1 e 3**.
2. No `PROBES_FINALLY`, `await p.end()` retornou com `total=0, waiting=0`, mas
   **tracked=1**. `await socketsClosed` retornou imediatamente, pois a Promise
   já estava resolvida. A asserção **`assert.equal(clients.size,0)`** falhou:
   `AssertionError/ERR_ASSERTION`, frame diagnóstico **654:340**.
3. O `finally` agregou as duas falhas em **PROBE_DRAIN_FAILED**, substituindo o
   retorno dos sete casos. O worker enviou **FAILED/PROBE_FAILED** real, não
   PROBES_DONE. O último case era I-CONTEXT, mas **seu corpo não falhou**.
4. Como o close falhou antes de `pools.delete(resource)`, `closeAll()` tentou
   fechar novamente o pool1. **endCalls=2**, tracked/total/waiting=0:
   erro allowlisted **PG_POOL_END_TWICE** (`Called end on pool more than once`).
   `work` já havia terminado e os dois apps já estavam fechados: não houve hang
   em `await work`, barrier de concorrência ou mixed registration.
5. O fechamento rejeitou antes de CLOSED. O segundo FAILED foi rejeitado pelo
   guard original, que não permite duplicar kind. Parent enviou STOP real;
   nenhum STOP aceito/CLOSED foi observado no worker. ACK20s + espera de exit5s
   terminaram em **SIGKILL/nativeExit:null**, stdio0. Não foi timeout45s de probes.

Fonte preservada: `docs/qa/evidence/014-worker-ready-installed-worker.mjs`,
`ownPool`628–633, `finally`725–730, `closeAll`732–744 e catch763–766.
A causa está no harness privado; não demonstra escape RLS ou defeito do core.
O raw antigo do PID66555 não recupera retroativamente seu case: a prova atual
reproduz a mesma assinatura na implementação exata preservada.

## Cronologia — journal do worker

| Seq / ms relativos | Fato |
| --- | --- |
|22/63;75/3231 | Pools1/3 chegam a tracked0; latch resolvida; depois reconectam |
|17,19,41,44,48,58,98 / até3395 | Sete CASE_END; I-CONTEXT inclui17 marks e9 asserts HTTP |
|103–106 /3396–3398 | Pool1: end retorna0, latch retorna com tracked1, ERR_ASSERTION |
|117–120 /3402–3403 | Mesma falha no pool3 |
|125/3404;127/3405 | Últimos remove dos pools1/3: tracked0, **depois** das falhas |
|132/3405 | WORK_FAIL/PROBE_DRAIN_FAILED com duas ERR_ASSERTION |
|137–142 /3406–3407 | Work settled e ambos apps fechados |
|145–148 /3408 | Segundo end do pool1, PG_POOL_END_TWICE, segundo FAILED rejeitado |

Parent: READY aceito3888ms; FAILED7274ms; STOP7275ms; ACK_FAILED27277ms;
SIGKILL32280ms; worker fechado32284ms. Execução: **07:05:39–07:06:22 UTC,
06/11/2026**. Não houve nova tentativa ou variante.

## Proveniência, overlay e execuções

- Reutilizados QA19072cf8, tgz **08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2**,
  authority/identity/lock/proofs retidos; arquivo e59 membros instalados conferidos.
- Copier/inspector/guard/Harness010 vêm dos outputs67 vinculados ao receipt
  existente, conferidos antes/depois. LeaseAsync e superviseRuntime originais;
  ENV/HOME/cache/npmconfigs/TMP fechados, endpoints/passwords somente IPC em memória.
- Lock original **6301b915…8fbf02f**, byte-for-byte; main **7ae33b41…d7d925**
  restaurado pelo proof `nest-esm-emission-20.json`. **Zero emissão/TSC/receipt novo.**
- Overlay: **45 substituições de observação**, mais **dois seeds** dos datasets novos.
  Guard serializado byte-for-byte intacto; SQL, asserts, casos, protocolo e deadlines
  preservados. Diff completo e worker final arquivados. Não é artefato corrigido.
- Journal:148/512 eventos; enums/counters/ports próprios e projeção allowlisted de
  erros/basename/line/column. Sem stdio bruto, mensagens arbitrárias, SQL executado,
  rows, credenciais ou serialização de cause/stack. Revalidado por schema/valores.

| Execução | Motivo / resultado |
| --- | --- |
|3 verificações estáticas do gerador | Duas falhas próprias de match por indentação; corrigidas antes de instalar/criar recursos. Terceira confirmou45 matches e escapes. Zero worker |
|prepare-existing-artifact | Copier/inspector originais, lock/main retidos:0 |
|overlay-generation | Observabilidade na cópia owned:0 |
|syntax-only worker/driver/supervise, uma cada | `node --check`, sem avaliação/start:0/0/0 |
|isolated-npm-ci | Única instalação normal necessária, engine-strict/audit=false:0 |
|single-worker | Uma inicialização, duas fixtures novas para este finding; supervisor0, worker SIGKILL |
|Leitura de frames/lock e analysis | Mesmo raw, causa/assertion/counters/hashes e cleanup:0 chamadas de produto |

**Zero gates/build/pack/audit/fullconsumer/exemplo/research/driver-root reinstall.**
Repetições: duas **falhas próprias** de instrumentação estática; retry produto0,
retrabalho de prompt0. Nenhum source/manifests/lock/config/story/ledger/AGENTS alterado.

## Cleanup e limites

Os helpers originais removeram e verificaram ausência dos **dois containers e duas
networks**, com IDs nos reports. Worker29346 ausente; supervisorPGID29135 e todos
os grupos de preparação ausentes. Listeners53040/53041 recusaram conexão após close.
Contexts de probe0; ambos apps com close observado; pools2/4 fecharam e pools1/3
emitiram remove até tracked0, mas seu bookkeeping falhou. **Sem ACK de drain limpo**:
host handles restantes foram encerrados com o processo; sessões PG com as fixtures.

Docker home original descartado. TMP owned dev16777233/ino110456316, consumer,
HOME/cache/configs removidos após arquivar evidências; lease original
ino110468449/owner110468450 removida pelo próprio helper, sem recovery manual.
`014-run-rkZGbT/retained` mantém48 arquivos intactos. Sem sweep ou alegação de
zero resíduos globais/recursos desconhecidos; os novos raw são retenções deliberadas.

Correção futura deve impedir que uma geração anterior de conexões satisfaça a
barreira de fechamento e impedir segundo `pool.end()` após falha, preservando
asserts, erros primário/cleanup e contrato CLOSED. **Não implementada nesta frente.**

Evidência: [JSON](evidence/014-worker-probe-diagnostic.json), SHA256
`2cca30f38e047e51276c74804e3077e06df1d5e7a882de25e98d0a624c7979ca`;
[journal](evidence/014-worker-probe-worker.jsonl),
[parent](evidence/014-worker-probe-parent.jsonl),
[diff](evidence/014-worker-probe-complete-overlay.diff). Hashes completos no JSON.

**Memória consultada: sim** —19072cf8/5bdf/c1d7/ADR0010/M4/6125/9f247 reaproveitados.
Docs MCP já consultadas de Node26.13.0 fs/IPC/URL/test, pg8.23.1 pooling e
npm11.20.0 reutilizadas, sem API externa nova. Instalados Nest12.3.3,
Drizzle1.0.0-rc.5/mysql2@3.24.6/pg8.23.1; pg-pool3.14.0 no lock original.
