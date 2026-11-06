# QA011 — delta de layout e primeira matriz nativa pg-owned

**LAYOUT_FIX_ACCEPTED_SCOPED / NATIVE_SCOPED_10_CASES_VALIDATED.**
`PG-NATIVE-ADMIT-LAYOUT-01` fechado neste delta. Admissão integral e dez cenários
nativos concluídos, sem finding novo, retry ou autofix. Não é aprovação G4 global,
G5, Done, HIGH, sinais, availability externa ou declaração de compatibilidade.

## Delta independente e inputs

| Input | SHA-256 |
| --- | --- |
| Layout fix FINAL JSON | `af8d1bc9c01ce822c973596cb5d07bea90497ee0d5ddbbb7e74a912a560cbd19` |
| Base binding fix JSON | `86ad24b0a4f112f7b8ece008db916311e23adc4f847830ff4f89106ce55b6beb` |
| QA anterior, imutável e ainda 0/10 naquela tentativa | `7d3daf050ab9292e8be6c9100866a89bbf3f127990313e49b91315de82358ab9` |
| QA produto, reutilizado sem rerun | `ad2ee0a47b87aaf3d3cab9931702a81528ab8fa7e0b50c057d9525311ee10381` |
| QA handoff2, reutilizado sem rerun | `18ec640171324adf5fb5c1797b8ffebef074997633acfb449784fb421cb807f0` |
| Full14, inalterado | `0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299` |
| Record compacto reconstruído, sem newline | `fe92ecebbf6baa27eff1c6bee4e7781a53f34f7327fcc4b806b8b722eef528f8` |

Autoria do delta: coordenador; reviewer independente, não autor. Conferidos os dois
records e o diff exato: somente quatro linhas em `provision.py`, depois dos sources
e antes das dependências, criam e verificam `src/tests/scripts` nas duas árvores.
Não há placeholder TS, input excluído, helper permissivo ou mudança de flags.
Atualizados in place apenas `sourceUtf8/sha256/utf8Bytes/lines`, preservando ordem
das chaves. Provision after `17dee6276d9224e8306a4e4d59bb935ef00fd5ebe9917395f937ad6f9c99fb38`,
3245 bytes/53 linhas. Restaurar esses quatro campos reproduz exatamente a base.

New66/shared24, 5715 hashes de dependências e os cinco outros artifacts são
byte-idênticos. A correção de 14 guards já fechada e o review a19 de parent911,
IPC/transporte/rescue foram reaproveitados, não reabertos. O stderr anterior era
genérico: não foi promovido retroativamente a ENOENT capturado. O layout agora
materializado satisfaz o contrato original; `shared/src` é diretório real vazio.

## Execuções e admissão fresca

Motivo novo registrado: **native-after-shared-layout-fix**. O TMP anterior foi
removido; receipt antigo não é portátil. Nenhum raw/receipt/output antigo foi
relocado ou reescrito para simular a admissão atual. Não houve units501, SQL21,
handoff2, root gate, upstream probe, OLD/NEW ou calibração.

| Execução única | Resultado / motivo |
| --- | --- |
| `provision.py` | exit0; snapshot físico próprio; os seis diretórios obrigatórios verificados antes de admit |
| `launch.py admit` | exit0, 9238ms no launcher; Node PID/PGID77606; seal new/shared completo |
| `launch.py run` | exit0, 63653ms; Node PID/PGID79245; dez children exit0/signal null |
| `absence.py` original | exit0; auditoria readonly por IDs/portas/grupos próprios |
| `archive-and-clean.py` original | archive verificado antes da remoção do staging por device/inode; guards satisfeitos |

Node absoluto `v26.13.0`, TS `7.0.2`, Drizzle `1.0.0-rc.5`, pg/types `8.23.1`.
HOME/TMP próprios, ambiente allowlisted, sem credenciais herdadas/PG*/DATABASE_URL/
NODE_OPTIONS; sem install/symlink/pin novo. New: **full1/target1/emitter2/wrapper0**,
exact7/zeroNew por estágio, negativos **16 removed + 16 repaired**, native1/16 locais
em cada controle. **Não é TSC PASS.** Shared: primeira admissão nativa **exit0/CLEAN**,
sem diagnóstico. Strict/EOPT true, skipLibCheck false, noCheck false e config base
noEmitOnError true; apenas o emissor condicionado009 usa a exceção ADR0006/7.

Receipt new token `bbacfe51-3f92-4df7-9e42-8fb3ed4b1054`: 5780 inputs/42 outputs.
Shared: 5738 inputs/3 outputs. Os inventories físicos foram rechecados ao final.
Os 23 checks do runtime original incluem before/after de cada um dos dez casos,
shared before-import/after-cleanup e new before-fixture. Input/output/receipt digests
permaneceram iguais por revision; novos receipts pertencem somente a este TMP.
Configs efetivas, grafos, tuplas completas, raw/exits/argv e verifiers estão no JSON.

## Matriz observada — 10/10 PASS scoped, nenhum NOT_RUN

| Cenário | Observação causal e assertions de identidade | Oracle unit → cleanup |
| --- | --- | --- |
| `root-rollback-healthy` | Mesmo P externo opaco, sem aggregate; ROLLBACK ACK; backend133 ausente antes de Pool.end | 18 → 18 |
| `root-rollback-fault` | ROLLBACK capturado/não encaminhado; rejeição nativa real, P preservado e um secundário SQL distinto; held descartado, não replay | 18 → 18 |
| `savepoint-recovery-healthy` | P do child preservado; RTO/RELEASE ACK; root resolve; backend221 legitimamente idle até Pool.end | 19 → 18 |
| `rollback-to-fault` | Child rejeita antes de restaurar o frame original uma vez; ACK/Ready T antes de RESUME; P/Rto preservados, root rollback | 18 → 18 |
| `release-fault` | Release nominal rejeita com S preservado entre child/root; sem P artificial/aggregate; restauração única e root rollback | 18 → 18 |
| `release-after-rollback-fault` | RTO saudável precede RELEASE retido; P/S preservados; restauração única depois da rejeição e antes de RESUME | 18 → 18 |
| `child-root-rollback-combo` | RTO retido → CHILD_REJECTED → CUT → CLIENT_END com callback ativa → RESUME; root query rejeita no client fechado, sem alegar frame ROLLBACK enviado | 18 → 18 |
| `commit-healthy` | COMMIT ACK, root resolve; backend441 idle permitido; canário removido pela factory antes de Pool.end | 19 → 18 |
| `commit-unknown` | COMMIT real encaminhado/ACK+Ready I observados e ocultados do client; caller continua unknown, oracle confirma efeito; sem retry/ROLLBACK | 19 → 18 |
| `commit-tag-rollback` | Abort SQL22012 real/Ready E; COMMIT recebe tag ROLLBACK inalterada/Ready I; rejeição de comando não confirmado | 18 → 18 |

Em todos: gate de socket/PID/BEGIN/savepoint e Ready T/E com quiescência antes de
armar; nenhum unknown frame/notice/protocol failure. Os faults de RTO/RELEASE
restauraram exatamente um frame, após CHILD_REJECTED e com Ready T antes de RESUME.
Não se usou timeout do supervisor como erro SQL. As contagens finais pendentes1
no root-fault/combo refletem o frame retido, não falta de quiescência no gate inicial.

O combo preservou P e dois secundários não-evento distintos, mais um `client.error`
real: três secundários no total, ordem/identidades comparadas em RAM. O witness de
evento da lane AC3 não aprova availability/HIGH sem handler externo. No tag ROLLBACK,
`secondaryAreErrors:false` é o motivo de comando não confirmado, não uma alegação
de Error nativo fabricado. Flags inaplicáveis false não foram reinterpretadas como
falhas; `deliveredOrderStable` é conferido no proof final, não no resultado intermediário.

P/R/Rto/Rroot/S/K e ordem vêm das assertions RAM do child congelado, com gates e
wire do parent independente; não se comparam referências entre processos, nem
se aprova pelo END/count/duração isolados. Child stdout/stderr0, nenhum erro unknown
serializado. Os proofs unit/cleanup/END e antes/depois por caso estão preservados.

## Witnesses, canário e COMMIT unknown

Oracles independentes confirmaram tuplas exatas18/19 e catálogo intacto: somente
os três casos commitados tinham outer160/A; inner161 sempre ausente. A factory fez
cleanup tenant-aware com DELETE RETURNING160; oracle18 foi confirmado antes de
liberar verify-cleanup/Pool.end. Unit-result/verify-unit ocorreu antes de caller end;
faults tinham backend ausente, healthy idle foi permitido somente até o end legítimo.

Unknown usou PIDs485/501 em duas gerações sequenciais independentes, sem overlap
permitido pelo guard original. Gen2 só foi autorizada depois do fechamento/ausência
e do oracle da primeira unidade, para cleanup, não replay da operação. Primeiro
COMMIT foi enviado uma vez; confirmação independente posterior não mudou o resultado
unknown do caller. Os dois PIDs foram verificados separadamente no finally.

## Cleanup e evidência

PostgreSQL18.6, Docker29.6.1, imagem linux/arm64
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Role efetiva `fixture_app`, sem superuser/BYPASSRLS/membership/ownership. Witnesses
confirmados antes de metadata Pool.end e fixture cleanup; ordem original preservada:
reap/grupo/streams → proxy/ambas as pontas → todos os wire PIDs + oracle independente
→ metadata pool end → fixture cleanup. Não houve UNCERTAIN/rescue para ocultar falha.

Auditoria original: container/rede próprios ausentes por IDs exatos, **11 portas**
sem listener, **10 grupos** de children e **228 PIDs Docker** ausentes. End final:
created/removed/ends 1/1/1 por caso, salvo unknown 2/2/2; activeLeases0, sem early
release/deadline. PIDs Docker têm ausência individual; PGIDs durante a vida não são
amostrados, apenas herança esperada. Compilers009 não exportam PIDs individuais:
o helper encerra seus grupos e `lsof +D` do TMP não encontrou handles/cwd; limite
mantido, sem inventar auditoria de IDs não registrados.

O [JSON autocontido](evidence/011-pg-owned-native-layout-delta-validation.json)
embute o archive original: fontes, seis artifacts, record, configs/grafos,
diagnósticos raw, receipts/admissions e runtime metadata fechado, com SHA/bytes por
arquivo. Decode/hashes conferidos; arquivos e diretórios podem ser reconstruídos
offline. Node_modules não é duplicado: lock/pins e hashes físicos preservados.
Archive persistido **antes** do cleanup do staging exato; depois incorporado ao
report e removido somente o sibling owned por inode. TMP, archive auxiliar e
runtime directories ausentes; nenhum recurso alheio inspecionado/adotado/removido.

Archive: **160 arquivos**, 13274161 bytes descomprimidos / 2839819 comprimidos;
SHA comprimido `c659e3d0ada526bb74c83e27689336929cb88416ab422714a4f6ba3be9e971f7`.
Arquivo original do archiver: SHA
`db7195aa1af5ab55bd4ef190b715dc9dafa514736d83b1db4b73f7ea7904c67b`.
Cleanup final confirmado em `2026-11-05T15:44:43.250513+00:00`.

Ledger por execução, argv/UTC/cwd/exits e classificação de repetição no JSON.
Nova preparação foi exigida pelo novo ownership/path após correção real; nenhum
compiler/runtime repetido para obter metadados, nenhuma falha de parser ou retrabalho
de prompt nesta rodada. Sem subagentes/polling/autofix/retry ou alteração de produto.
Somente estes dois reports escritos no repositório; QA anterior e demais FINALs
preservados, ledger/story/plano exclusivos do coordenador.

Memória consultada: **sim — contexto/QA7d3daf/af8d/base86ad/QAad2ee/handoff18ec e
review a19 reaproveitados; sem MCP midtask**. Escopo encerrado após evidência/cleanup.
