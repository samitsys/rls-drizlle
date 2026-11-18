# 014 — Causa mínima comprovada; recuperação owned concluída

**CAUSE_CONFIRMED_OWNED_RECOVERY_COMPLETE_DIAGNOSTIC_ONLY.**
F014-NC-01: causa confirmada, **correção de produto não implementada**.
O resultado histórico UNCERTAIN permanece intacto; não é aprovação de consumer,
RLS, exemplo ou candidato experimental.

## Prova — 06/11/2026,06:12 UTC

Usada a alternativa autorizada: **dois apps instalados exatos + guard/sender reais
emitidos**, com transporte em memória controlado. Nenhum worker original/overlay,
RUN_PROBES, SQL ou recurso PostgreSQL foi executado/criado.

- `startFixtureConsumer` e `startContextFixtureConsumer` retornaram, respectivamente,
  `http://127.0.0.1:64994` e `http://127.0.0.1:64995`: **sem barra final**.
- Guard original exige barra final no READY (`support/installed-consumer.ts:618`).
  O sender original, sem alteração, lançou **PROTOCOL_FAILED síncrono** para a URL
  real: nenhum envio ao transporte ocorreu.
- Após esse erro, START_FAILED foi rejeitado pelo guard; o sender de FAILED também
  lançou sincronamente, **sem retornar Promise**. Logo o `.catch` encadeado na chamada
  não intercepta esse throw. Cascata reproduzida com código real, sem stderr arbitrário.
- `new URL(app.url).href` produziu a barra e foi aceito pelo mesmo guard/sender.
  Após fechamento **real** dos dois apps, CLOSED foi aceito no transporte modelado
  e o guard terminou `ok:true`. Isso **não é ACK de um worker original**.

Dois sentinelas TCP loopback em portas distintas receberam **0/0 conexões**; nenhum
SQL foi lido/encaminhado. Pools foram apenas construídos lazy no startup; handlers
de banco não foram chamados. Dois listeners HTTP fechados, com rebind das respectivas
portas comprovado; dois sentinelas fechados, sem erro de cleanup.

Um único subprocesso diagnóstico sob **superviseRuntime009 original**:
PID/PGID25339, native0/groupEmpty:true, sem sinal/escalation/deadline. Não houve
consumer/gate/typecheck/TSC/tsc-version/build/pack/install/audit/PG nem retry.

## Ownership e binding anteriores ao diagnóstico

Authority → marcador/owner/inodes → leaseBinding → invocationBinding/report e
PackAuthority reconciliados. PIDs originais64144/64224/65880 e grupos ausentes.
**Não se adotou lease pelo token**; seu hash foi conferido sem exportar owner bruto.

Bytes existentes admitidos foram verificados **somente por hashes/preimages**:
10093 inputs root/67 outputs test;10039 inputs instalados/2 outputs de emissão;
worker original e proof intactos. Não se chamou installation/verifyReceipt que
executaria `tsc --version`. Não foi criada nova admissão/attestation.
Tudo foi reconferido após o microprobe e antes de remover qualquer retenção.

## Recuperação concluída, ordem e limites

Evidências necessárias preservadas antes da remoção: authority, marcador, main.js
instalado, referências/hashes do worker/proof/report e manifest dos48 retidos.
Depois de comprovar processos/grupo encerrados e árvores inalteradas:

1. Transient dev16777233/ino110358681 removido; ausência conferida.
2. Authority exata e control `014-control-T6XEq6` ino110358680 removidos.
3. Marcador original removido; owner ino110358647 e lease ino110358646 removidos
   **por último**, com hashes/inodes e exclusividade reconferidos.

Lease/control/transient/marcador ausentes. HOME/cache/config/TMP próprios removidos
por identidade na mesma execução; grupos próprios ausentes. Os dois containers e
duas networks já removidos na rodada anterior não foram recriados; seu journal de
ausência foi reutilizado, **zero novas chamadas Docker/SQL**.

Retenção intencional: `014-run-LbhxRk` dev16777233/ino110358679 contém somente
`retained/` ino110358682, com **48 arquivos byte-for-byte intactos**, incluindo
tgz08d0, reports, proofs, negativos e audits. Outros runs, outputs/receipts do pacote
e histórico UNCERTAIN não foram alterados. Não se alega zero resíduos globais.

## Handoff técnico e evidências

Correção mínima indicada ao autor: canonicalizar URL no produtor com serialização
WHATWG, **sem relaxar o decoder**; tratar throws síncronos do sender/failure path
sem perder primário nem forjar READY/CLOSED. Acrescentar regressões direcionadas.
O diagnóstico prova essa causa/contraprova, não reexecuta a segurança instalada.

[JSON](evidence/014-worker-startup-diagnostic-recovery.json), SHA256
`9f2471ec5db4b3f30134ac2017eea0ce84ddbc6ff85c96015a4a23445a26e5ce`.
[Microprobe](evidence/014-worker-startup-microprobe-result.json),
[supervisor](evidence/014-worker-startup-supervisor-result.json).
Raw único, scripts e hashes de guard/sender/ownership vinculados no JSON.
Erros foram projetados por fase/classe/código allowlisted e hash, sem causa/stack,
password ou SQL real. Zero falha própria de instrumentação/retrabalho nesta rodada.

**Memória consultada: sim, reaproveitada** —5bdf/c1d7/ADR10/M4/6125.
Docs Node26 URL.href/WHATWG consultadas pelo principal e Node net/fs/child_process
da tarefa reutilizadas. Sem source/manifest/config/ledger/story edits, subagentes,
autofix, remote/consumidor externo/publish/push/PR ou alteração de pins/política.
