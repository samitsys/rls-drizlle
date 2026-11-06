# 011 — Parent privado de availability e sinais pg-owned

**AVAILABILITY_SIGNALS_PARENT_READY_FOR_INDEPENDENT_REVIEW. NOT_RUN.** Autoria de
I/O privado reconstruível, não QA, admissão ou prova nativa. Nenhum fonte14/child,
IPC, helper010, script009, config/pin, output root, story/plano/ledger ou instrumento
concorrente foi alterado. Nenhum WIP de AC3/native10 ou handoff/MAX1/MAX2 foi lido.

## Proveniência e implementação

Base: parent715/53903 bytes, SHA
`4b7ab7d35e4cd4ae239e8031e11a463202669d077ba7ae4794387308a25c7c95`, record
`d7b189edb649d0f8ebb6e8a311b55d0945270fd6c4d11b1eff52734ccd8a2304` e aceite
histórico QA `4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d`.
Archive252 comprimido/descomprimido e entradas conferidos, sem executar seu código.

Snapshot fechado reaproveitado do binding-fix FINAL
`86ad24b0a4f112f7b8ece008db916311e23adc4f847830ff4f89106ce55b6beb`:
NEW66/shared24 arquivos, dependências5715 por árvore, full14
`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
Não se adaptou o parent AC3/911; somente snapshots/hashes/admission metadata foram
reutilizados. Child availability completo lido e preservado, SHA
`ab01f9928549f71c907ab793541ed5e429668403f29492b3f7805794818e319c`.

Parent e binding agora admitem **somente NEW/shared**, sem criar ou executar OLD.
`EXPECTED.new` tem exatamente14 paths/hash pairs únicos iguais ao full14, incluindo
ambos os children e `transaction.ts`; child scalar aponta para **ab01**, não66d4.
Autor e provisioner futuro decodificam o literal JSON com `object_pairs_hook` que
rejeita duplicatas **antes** de formar dict e verificam igualdade de paths/hashes,
não só contagem. Snapshot materializável SHA
`f5584f6751f16ca871c2deae03ea518032eb5b51684ac02348aa4db1c4171aba`.

Diferença causal adicional obrigatória: executor pg-owned emite `BEGIN`, `COMMIT`,
`ROLLBACK` uppercase; o715 reconhecia apenas lowercase. Só esses três literais do
classificador privado foram ajustados. Todo o restante da classe de transporte é
byte-idêntico: framing/bounds, auth/ROW/params/cancel-secret opacos, PID/Ready,
backpressure, CUT e close. Não se introduziu parse/log de SQL arbitrário.

`verifiedProof` permanece byte-idêntico, SHA
`fa23eb51490045a0374fc8c12c7c2c00fe4b965ca7586a7d26001da079483ca3`:
verifyReceipt/full graph/classifier/16 removed+repaired/raw exits/effective flags009
originais. A admissão privada futura será fresca; receipt root revogado não serve.
O launcher aceito permanece byte-idêntico. Seal/cleanup continuam separados para
preservar o fluxo aceito: **sete sources** (parent + seis auxiliares), sem framework
novo nem autoaprovação. Archivers só escrevem no TMP/sibling owned, nunca em QA/root.

**Finding superveniente real PG-NATIVE-ADMIT-LAYOUT-01**, não lacuna de prompt:
QA7d3daf e fix FINALaf8d conferidos após o aviso. Não foi necessário patch I/O
adicional: o provision aceito715 já cria `packages/tenancy/{src,tests,scripts}` em
cada árvore, inclusive `shared/src` vazio. Linhas61–62 são byte-idênticas às atuais
93–94, SHA `674eed85a3c71f17f98a165260bf65f9c3134685a1f0eb22f57a32d1b207c332`.
`mkdir(exist_ok=True)` rejeita arquivo regular; rejeição de symlinks da árvore
inteira81→100 permanece byte-idêntica. O contrato é exigido antes do futuro admit,
sem TS placeholder, alteração de009walk/config ou execução nesta autoria. Prova
textual no JSON; nenhum WIP lido, espera/polling ou novo patch I/O redundante.

## Quatro perfis fechados — todos NOT_RUN

| Perfil privado | CONFIG existente | Ação/oracle causal futuro |
| --- | --- | --- |
| NEW-healthy | healthy | PAUSED + query promises settled + ReadyT/pending0 + PID único; RESUME; WORK_SETTLED; COMMIT ACK/ReadyI; END.ok=true/exit0; release normal1/end/remove1 e resíduos0. |
| NEW-fault | fault | Mesma fronteira, CUT somente sockets front/backend owned; CLIENT_END com callback pendente/unit ativa **antes** de RESUME; callback nominal, unidade rejeitada, COMMIT0, discard/release1/end/remove1, END.ok=true/exit0. |
| NEW-SIGINT | healthy | Após fronteira validada e snapshot OS pid/ppid/pgid, `process.kill(-ownedPgid,'SIGINT')` uma vez; nenhum RESUME artificial; WORK_SETTLED→END.ok=false→exit130/null signal. |
| NEW-SIGTERM | healthy | Mesmo protocolo; SIGTERM real uma vez, nenhum RESUME; WORK_SETTLED→END.ok=false→exit143/null signal. |

Sinais não viram enum/campos IPC da biblioteca/child. Um único `ps` com bound1s
confirma PGID=PID do child detached e PPID=parent antes da intervenção; não é polling.
Entrega não é inferida só por intent/exit: correlacionar kill aceito pelo OS,
source admitido de signalScope/branch `received()`, WORK_SETTLED/END em ordem,
callback/lease/end counters e wire. O IPC não expõe um campo `received` novo.

Neste child, abort resolve a espera mas não é passado à API de transação. O oracle
dos sinais exige e registra **COMMIT ACK real**, release normal1 e zero rollback;
o resultado global permanece **CANCELLED**, não sucesso de produto nem cancelamento
SQL. Nada promete revogação de builders, AbortSignal público ou proteção a SIGKILL.
Nenhum handler externo `client.error`/errorMonitor/uncaught/unhandled foi adicionado.

## Lifetime, limites e recipe futuro (não executado)

Rescue/reap/proxy-close originais precedem witnesses separados de backend e oracle18;
última oportunidade finita no outer finally **antes de metadata Pool.end**. Só então
o gate permite fixture cleanup/Docker. UNCERTAIN retém fixture/home/staging e não
apaga o primário, inclusive falsy; cleanup deduplica por Object.is, aggregate após
finally, classificação privada sem getters/mensagens/stack/cause de unknown.

Limites intactos: socket8s, idle3s, work/close6s, frame/buffer bounds e metadata
Pool max3; nenhuma calibração/sleep como oracle. Deadline/timeout/escalation/kill de
rescue não contam como entrega de sinal ou sucesso. Oracle18/baseline não é escrito.
Não se afirmam PID/PGID/backend reais nesta autoria nem novas observações runtime.

Após review independente, materializar `artifacts[].sourceUtf8` e `snapshot` em TMP
owned aprovado conforme receita JSON; verificar hashes antes de executar, então:

```text
python3 provision.py
python3 launch.py admit
python3 launch.py run
python3 absence.py
python3 seal.py
python3 cleanup-sealed.py
```

São receitas futuras, **zero invocações nesta autoria**. Não repetem OLD, 501 units,
SQL21, probes, calibração ou regressões9 de sinais009. Ausência externa usa IDs
owned exatos. Seal preserva bytes/compile-cache e receipts antes de remover staging;
não concede parecer QA. Se runtime incerto, não selar como sucesso nem destruir
fixture para fabricar ausência prévia. Admissão/verificações futuras11: NEW9/shared2.

## Hashes after dos instrumentos

| Artifact | SHA-256 |
| --- | --- |
| parent.mjs | `37fb3a4c83110c63591073fe3b0824e8aa3f257a08555b125b5b79e9dd9078af` |
| binding.mjs | `fa3baf269b9bb631a0a9f43e242b9f18e93260ab66bfb896834d4b932c1ce394` |
| provision.py | `bfc406e664f4c52fa0a5342e60546d087d30f1a9ce466d71357f2dc647f053c8` |
| launch.py | `ba000f43a75bac564a659ac4a51608ee2485c02186855aa457e05c354601277e` |
| absence.py | `443670146360fc68aa76d7b1dd9188077359970a44628f6156af605fa00c9b65` |
| seal.py | `f45dc3042a364853d47452f995b45c7191036c9973b4c156fa4afb4b297f8e1e` |
| cleanup-sealed.py | `8ba24dbc46e512ee6dfa16c3880a0a393257afe23f0b4648d167988403e8e024` |

## Execuções da autoria e parada

R1: FINALs/child inteiro e proveniência; M1: materialização textual em TMP próprio;
W1: patches I/O/NEW/sinais e auxiliares; R2: stdlib Python hash/diff/JSON literal/
blocos e archive252; R3: finding superveniente de layout e igualdade do mkdir já
presente; S1: records autocontidos, preservação de todos os bytes próprios
e cleanup do TMP por device/inode exatos, ausência confirmada na mesma execução.
Falhas próprias: dois hunks documentais com contexto inexato foram recusados sem
escrita; raw preservado e corrigido, sem rerun de código/gates. Sem retrabalho de prompt.

Zero JS/node--check/import/gates/npm/DB/Docker/TCP/sinais/probes/pack/audit/registry,
subagentes, novo supervisor, monitor ou polling. Somente os dois records novos no
repositório. Produto0 recursos; TMP próprio removido após arquivar/verificar bytes.
QAad2e/501PASS/SQL21 são baseline histórico, não prova deste instrumento. G3 native1/
exact7 **não TSC PASS**; strict/EOPT/skipLibCheck:false e pins intactos; AC3 integral,
HIGH/sinais novos, G4/G5 e Done continuam pendentes de execução/QA independentes.

Memória consultada: **sim — contexto/FINALs/QA4f82/QAad2e/desenho; sem novo MCP**.
