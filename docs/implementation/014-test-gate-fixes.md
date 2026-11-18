# 014 — Fixes Test2 dos gates nativos

**AUTHOR_PENDING_QA**, 05/11/2026. Frente já registrada
`local-candidate-test-gate-fixes`. Motivo de repetição: findings nativos, não novo
contrato ou coleta. Apenas entry Test2 e estes dois reports alterados/criados.

## Evidência reutilizada

Lido QA MD146 e o JSON pinado
`8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed`.
Reutilizados raw existentes `/gates/typecheck/stdout/rawUtf8`,
`/gates/test/stdout/rawUtf8` e `/gates/lint/stdout/rawUtf8`: TS2345 em403:52,
union Observation<BinFacts>/Observation<CliFacts> inferida como Observation<BinFacts>;
no-control-regex em43:110. Nenhum compiler/lint foi executado para redescobri-los.
O primeiro leitor encontrou cópias espelhadas do mesmo raw no JSON; não houve
recaptura ou reexecução. Depois, só a projeção focal do lint Test2 foi exibida.

Hash antes do patch conferido, incluindo target/ancestrais sem symlink:
`dd0d9d501568f87b78bc7bb91927b5b48f8dd8f0de0a8e19d4be18dfdfc6274d`,
56.584 bytes/650 linhas. Ambos os reports novos estavam ausentes, inclusive symlinks.

## F014-GATE-01 HIGH — narrowing discriminado

`K-BIN` agora tem branch própria no switch, antes de extrair observations/process.
Os oito demais K-* compartilham somente CliFacts. As duas branches chamam o mesmo
`correlate('CLI', caseId, process)`; cada um dos nove IDs permanece coberto uma vez.
Não há cast, type erasure, supressão ou mudança de contrato. Counts/PIDs/WORKER/
ROOT_SMOKE, closed/streams/forced e entrega de sinal KCANCEL permanecem intactos.

Critério autorado: extrair BinFacts somente sob caseId K-BIN e CliFacts somente
sob os outros oito discriminantes, sem a union heterogênea no generic observed.
**Não verificado por compilação nesta autoria.** F014-T2-03 continua pendente de QA;
não é fechado pelo autor ou por raciocínio estático sobre a mudança.

## F014-GATE-03 MEDIUM — parcela Test2

O regex C0 foi substituído por checks de charCodeAt: após exigir string e até8.192
bytes UTF8, cada unidade UTF16 precisa ser maior que0x1f. Assim U+0000–U+001F
continuam rejeitados em qualquer posição, inclusive NUL/TAB/LF/CR. Espaço/empty
string e caracteres fora desse intervalo conservam a semântica anterior; não se
acrescentou proibição de DEL/C1 nem se relaxou o limite de bytes.

Critério autorado: mesma rejeição/privacy, sem regex de controles, lint disable ou
remoção do guard. Não foi executada bateria de chars nem lint. A parcela Dev3 de
F014-GATE-03 não foi lida/modificada, e o finding misto não é fechado aqui.

## Freeze e preservação

Depois: **56.754 bytes/655 linhas**, SHA-256
`bb72055288d720c95b4413352c5916b0a3ee2acf3b33421b72a7b383b4e8d8fc`.
O JSON contém os dois edits literais completos e a receita reversível; sua inversão
em RAM recuperou exatamente o baseline. Diff integral UTF8 n=3:1.735 bytes,
SHA `7f1cb07274226bac3973f213bf695e980537297102a570864ba49024df16b6f3`.
Só houve readback/hash/transformação de texto, nunca execução de TS/JS.

F014-T2-01/02/04/05 **RESOLVED_SCOPED pelo QA8438** são reutilizados: projeções
exatas G3, hash FINAL08b68 dos negativos, binding do receipt e vetores INIT/TAR
não foram tocados. Unit `package-content.test.ts` permanece byte-idêntico
`b39619c7…668f16`;34 grupos/41 IDs continuam autorados, sem runtime nesta autoria.
Seven APIs shared, private assert signature, schema/binder/main guard, privacy e
contratos2470 intactos. Não foi lido o suporte Dev3 ou sua revisão paralela.

Execuções, todas **finding**: G1 leitura QA/raw e hashes/ausências; G2 patch dos
dois locais do único fonte; G3 inversão/hash/diff documental e estes dois records;
G4 readback/selos. Sem falha de parser/hunk, nova coleta de gates ou retrabalho de
prompt. Readback textual corrigiu escaping Unicode no JSON do regex anterior para
preservar os backslashes literais: **falha própria de serialização documental**,
detectada antes da validação inversa, sem execução/gate ou finding de produto.
Manifests/config/contratos/old records/ledger/story/plano/status intactos.

**Zero gates/Node/JS/npm/TSC/lint/test/build/pack/rede/DB/resources** nesta autoria.
QA fará a rodada autorizada após fan-in com Dev; não a iniciei ou observei por polling.
Sem subagentes, supervisor, publicação/push/PR/consumidor externo write. **Cleanup0 por não
alocação**, zero TMP/children/Pool/socket/HTTP/PG/container/rede e nenhuma varredura
de recursos alheios. G3 exact7/native1 não PASS; G5 zero obrigatório, sem novo waiver.

**Memória consultada: sim, por reuso** de8438/23f8/2470/f81, sem escrita ou handoff.
Parada no entry congelado+2 reports; ambos os fixes **AUTHOR_PENDING_QA**, não aprovação.
