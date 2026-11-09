# 019 — completar os dois faults instalados

Autorização atual: **“autorizo completar”**, após distinguir completar testes de
aceitar lacunas. Não é waiver, redução de ACs ou aceite dos dois BLOCKED.
Story019 permanece Review. Documento complementar de instrumentação de teste;
ADR0012/API/produto/pins/guards não mudam. Relatórios R1–R5 são imutáveis.

## Capacidade existente reutilizada

O harness privado já dispõe de `openCliX01Wire` com modos fechados `missing-after`
e `rollback-root-fail`, comprovados na lane source R4. A lacuna é conectá-los ao
bin **instalado**, não criar hooks públicos, callbacks SQL admin, policy insegura
ou um cliente injetável. Proxy/DB somente loopback e recursos novos owned.

As provas são de reação a faults reais de transporte/protocolo do processo
instalado sobre PostgreSQL real. Não são demonstração de policy física vazando,
falha real de remoção de container ou cancelamento de SQL já em execução.

## K-X01-MISSING-AFTER

- Setup fechado baseline X01 e ProbePlan V1 independente, arquivo privado0600.
- Proxy `missing-after` encaminha autenticação e leituras reais; retém em RAM a
  DataRow A observada e a injeta somente na quarta leitura, após rollback/ausência.
- Bin real deve produzir exit1/PROBE_LEAK e check probe-missing-after.
- Exigir witness de fault aplicado, quatro leituras fechadas, autenticação,
  zero execução custom, oracle físico inalterado e teardown/sessões ausentes.
- Sem fault aplicado não há PASS. Não apresentar tupla injetada como vazamento DB.

## K-X01-CLEANUP

Batch serial, targets fechados e budget explícito suficiente para atingir o fault:

1. Doctor com inventário drift independente: finding1 concluído.
2. Probe baseline via proxy `rollback-root-fail`: positivos reais e erro de comando
   na tentativa de root ROLLBACK; deve registrar cleanupFailed e exit3.
3. Doctor via proxy `hold-authenticated`: retenção somente após ReadyForQuery real;
   deadline agregado interrompe esse target.
4. Indexes na fila: não iniciado. Não adicionar fail-fast ao produto para forçar isso.

Relatório global deve permanecer3/CLEANUP_FAILED, preservando finding anterior,
target interrompido e não iniciado. Exigir witness aplicado no rollback, leitura
protegida positiva anterior, autenticação e execução zero do último target.
O **cleanup final real do harness e de todos os backends continua obrigatório**:
erro de rollback reportado pelo produto não é licença para deixar resíduos.

## Evidence e validação independente

Estender somente facts privados do host, com campos fechados e minimizados:
`faultKind: 'none'|'missing-after'|'rollback-root-fail'`, `faultApplied:boolean` e
`rootRollbackAttempts:number`. Valores vêm dos frames/contadores observados,
nunca de um marcador de aprovação. Sem SQL/Bind/credenciais/rows no report.
Casos sem fault exigem none/false; novos casos exigem kind exato/appliedtrue.
Validator independente e mutantes devem rejeitar witnesses ausentes/falsos ou
incompatíveis, status/exit errado e cleanup real não observado.

Sem alterar os outros30 casos X01, os12 legados, as expectativas de segurança
ou os negativos23+11. Remover o preenchimento automático BLOCKED somente depois
de ligar os dois casos a capacidades executáveis; nunca substituí-lo por PASS.
Preservar rejeição/resultado honesto caso algum witness não seja atingido.

## Ownership e stop

- PG: somente `tests/support/rls-fixture.ts` e `cli-x01-fixture-cases.ts` no pacote;
  host/protocolo e tipos/fatos estruturais, sem importar helper instalado.
- Instalado: `tests/support/cli-x01-installed.ts`, `installed-consumer.ts`,
  `tests/installed-consumer.integration.ts`, `package-content.test.ts`;
  wiring, validators/fixtures sintéticas/mutantes. Sem editar PG ou produto.
- Coordenador: plano/story/ledger/docs e freeze; fontes e testes são dos autores.
- QA independente: gates uma vez após novo freeze, consumidor/exemplo pelo mesmo
  artefato atual. Avaliar reuso das matrizes source/doctor somente após conferir
  que os seus caminhos existentes permaneceram intactos; sem recontar testes.

Authors não executam gates/DB/instalações; QA valida e confere cleanup por ownership
na mesma execução. Qualquer finding real vem em lote, sem retry por parser.
Stop: dois testes implementados, execução independente com witnesses e cleanup
reais; sem aprovação autoral, publicação/commit/push/merge. Registros R5 continuam
CONCERNS até novo parecer. Memória/docs desta tarefa reutilizadas: Node26.13.0,
pg8.23.1 e PostgreSQL18/alvo18.6, protocolo e APIs já consultados.
