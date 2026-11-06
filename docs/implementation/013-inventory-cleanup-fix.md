# Dev013 — QA-A-LINT-01: inventário, primário e cleanup

Data: **2026-11-04**. **FINAL_SOURCE_FROZEN_PENDING_QA_A**.
Autoria do fix e regressões, **não lint/test PASS nem aprovação independente**.
Story013 permanece InProgress; nenhuma transição de lifecycle.

## Finding e recorte

Lidos AGENTS, [QA-A final](../qa/009-010-integrated-review.md), os86 lines de
`src/cli/index.ts`, main e o estilo dos unitários privados. Finding:
`index.ts:42` lançava `InventoryCleanupError` dentro de finally, descartando a
falha primária quando leitura e close falhavam. O QA observou lint1/três warnings;
415/415, build wrapper0 e PG19 são **resultados anteriores, não desta mudança**.

Baseline `packages/tenancy/src/cli/index.ts` conferida antes de escrever:
`811ca9e594a6ef25a834fae10dc260419d459dd37c05575823c6c4dd19135863`.
Congelados hashes de33 TS existentes em src/tests e de manifests/base config/lock.
A remediação MJS simultânea pertence a outro owner; não foi lida/editada nem
assumida concluída. Nenhum outro CLI/profile/catalog/doctor/main/teste foi alterado.

## Reparação de controle de fluxo

Novo módulo **privado e específico do inventário**:
`packages/tenancy/src/cli/inventory-cleanup.ts`. Não é export do pacote, manager
genérico de recursos, opener injetável em `runCli` ou nova opção pública de FS.

`readInventoryAndClose(read, close)` recebe callbacks somente **depois** do open
real, registra outcomes discriminados de leitura e close, aguarda uma única
tentativa de close e então decide o retorno/erro. Não há finally nem throw
transferido para dentro de outro finally. Não há retry ou segundo close.

| Leitura | Close | Decisão interna |
| --- | --- | --- |
| sucesso | sucesso | retorna o texto exato, só após close resolver |
| falha | sucesso | relança o mesmo valor primário por identidade |
| sucesso | falha | InventoryCleanupError, primaryFailure.failed=false e cleanupReason exato |
| falha | falha | InventoryCleanupError, primaryFailure.failed=true/reason primário e cleanupReason exatos |

Ambos os outcomes usam tags booleanas, **não undefined/null como sentinela**.
Assim, rejeições primitivas/falsy continuam falhas. `InventoryCleanupError` tem
mensagem fixa `INVENTORY_FILE_CLEANUP_FAILED` e guarda os motivos apenas para
diagnóstico privado; não converte nem serializa esses valores.

`inventoryText` mantém o open real **antes** do helper. Falha de aquisição não
alcança os callbacks, portanto não tenta close. Após aquisição, todo o corpo real
stat/read/UTF-8/signal fica dentro do callback de leitura: qualquer resultado desse
corpo chega à tentativa única de close. Falha de close significa cleanup incerto,
não garantia de que o handle nativo foi liberado; reporta execução falha, sem retry.

Conferências byte a byte, sem executar TS:

- Aquisição real e `.catch` de mapeamento de open idênticos ao original.
- Corpo stat/read/decoder inteiro idêntico: arquivo regular, **2MiB + sentinela**,
  O_RDONLY/O_NONBLOCK/O_NOFOLLOW, UTF-8 fatal/ignoreBOM e guard de sinal intactos.
- `runCli` inteiro idêntico ao original; apenas importa a mesma classe de erro
  agora no módulo privado. `instanceof InventoryCleanupError` continua **antes**
  da classificação por signal.aborted.

Consequência do source, **não fault runtime novo**:

- Sucesso mantém fluxo original/exit0.
- InventoryFileError isolado mantém usage-error/INVENTORY_INVALID/exit2.
- Cancelamento isolado com close bem-sucedido mantém cancelled/CANCELLED/exit5.
- Close falho, com ou sem primário e **inclusive cancelamento**, mantém
  execution-error/EXECUTION_FAILED/**exit3**, agora sem perder o motivo primário.
- Outros erros primários mantêm as classificações anteriores. CLI v1, códigos,
  renderer e redaction inalterados; causas/paths/DSN não entram nos outputs.

## Regressões novas — source, não executadas

`packages/tenancy/tests/inventory-cleanup.test.ts`: **30 registros esperados por
leitura estática** (10 diretos +8 primários primitivos +8 cleanup primitivos
+4 combinações null/undefined), nenhum resultado runtime atribuído.

Cobrem sucesso/texto/close uma vez; primário isolado; close isolado; falhas duplas
com identidade; callbacks síncronos; undefined/null/false/0/string vazia/string/
bigint/symbol; read e close deferidos; cancelamento sozinho e com close falho;
motivos com toString/toJSON que não devem ser chamados. Outcomes deferidos
verificam que o resultado não se resolve antes de close concluir.

São callbacks privados de I/O, **não monkey-patch NodeFS/driver nem prova de falha
nativa de FileHandle.close**. A classificação real de runCli é preservada por
comparação do source, não testada aqui por opener público ou mocks do filesystem.

## Freeze FINAL e bytes

| Arquivo | SHA-256 | Bytes UTF-8 |
| --- | --- | ---: |
| `packages/tenancy/src/cli/index.ts` | `d15d4f277702029309555c01c64ff43b459a7190985926e91a58bf916043a939` | 4273 |
| `packages/tenancy/src/cli/inventory-cleanup.ts` | `8e28801c50c0d3b60faa03c4aed0b72f6e4e978b4ede3729aa269845cbc0cc3c` | 1434 |
| `packages/tenancy/tests/inventory-cleanup.test.ts` | `10cb59c6a0325c542a03db28b85df6af82b72423e3060e9da49eb635adcd3267` | 8341 |

Dos33 TS existentes, **somente index mudou**. Acrescidos exatamente o helper e
unit autorizados. Outros32 TS, incluindo profile119/deparse37 e suas fontes,
permanecem nos hashes iniciais; manifests/config/lock inalterados.

[Evidência nova](evidence/013-inventory-cleanup-fix.json): original index completo,
baseline/after hashes, diff contextual, bytes UTF-8 integrais dos três arquivos
finais, derivação de semântica e limites. SHA-256 do JSON:
`c1fdf4853c13a2ff7dc32fdc7f5232180a053dbbe05e9ff642f8d164d4f41f23`.

## Execuções e pendências

| Execução | Motivo/classificação | Resultado |
| --- | --- | --- |
| Leituras dirigidas AGENTS/finding/source/style | finding: conhecer fluxo real e scope | nenhuma execução desses sources |
| `python3 -` baseline | finding: conferir index811ca9 e proteger33 TS/configs | exit0, INVENTORY_CLEANUP_BASELINE_FROZEN |
| Patches index/helper/unit e complementos síncrono/cancel-only | finding: autoria e contraprovas no mesmo freeze | somente ownership autorizada |
| Releitura estática dos três sources | finding: conferir outcomes/close único/catch original | sem compiler/runtime |
| `python3 -` finalizador estático | finding: hashes/diff/bytes e limites de ownership | exit0, INVENTORY_CLEANUP_SOURCE_STATIC_INTEGRITY_OK |
| `python3 -` documental final | finding: conferir records/hashes/ausência de recursos | não executa TS ou gate |

**Zero gates executados:** não houve lint, tsc/typecheck, pretest/test, build,
runtime415/119/37, CLI ou PG. Não há native0 ou PASS novo. Sem falhas próprias ou
retrabalho de prompt. Nenhuma supressão, waiver de lint, stub, opção de checker,
dependência ou pin foi acrescentado/alterado.

QA independente precisa executar **uma vez** os gates ROOT lint/typecheck/test/
build sobre o novo freeze integral, incluindo os novos inputs, após o coordenador
reunir o delta deste owner e o MJS distinto. PG19 deve ser reutilizado mediante
hashes qualificados, **sem rerun nesta lane**. Não se presume que a suíte antiga415
ou build anterior validem este source novo. G3 continua sete diagnósticos exatos,
native1 **não TS PASS**; G4/G5 sem waiver. Aceite humano AC3 de011 continua alheio.

Nenhum TMP, filho compiler/runtime, processo persistente, pool/client/socket ou
recurso DB foi criado; zero cleanup/resíduo próprio pendente. **Edição destes
sources encerrada no FINAL; zero writer próprio remanescente.** Source liberado
para despacho QA delta pelo coordenador; não se afirma que o outro owner já parou.

**Memória consultada: sim**, conversa e QA-A final reutilizados; sem MCP midtask,
subagentes, instalação, remotes ou mudança de story/lifecycle.
