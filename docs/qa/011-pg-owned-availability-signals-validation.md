# QA011 — availability/sinais pg-owned e consolidação QA-B

**PASS_SCOPED_PG_OWNED_AVAILABILITY_AND_SIGNALS4.** Quatro perfis novos validados,
nenhum finding de produto. **`finalStoryVerdict: PASS_SCOPED_QA_B`**: a story011
está apta ao fechamento **pelo coordenador**, no escopo implementado/testado abaixo.
Story, checklist, plano e ledger não foram alterados por este QA.

G4 aprovado como composição de provas reais complementares, **sem waiver de G4**.
G3 continua **native1/exatas7/zero novas, WAIVER_APPLIED — nunca tsc PASS**.
G5/distribuição/consumer/Nest e compatibilidade geral não foram aprovados.

## Base e review independente do delta

Input MD137 linhas lido integralmente; JSON/schema conferido antes dos campos:
`docs/implementation/evidence/011-pg-owned-availability-signals-parent.json`, SHA
`f23ade7e1ce37bbc0b8985725132170ceea87f270fd767523420f390328c5c72`.
Parent after `37fb3a4c83110c63591073fe3b0824e8aa3f257a08555b125b5b79e9dd9078af`.
Sete artifacts — parent, binding, provision, launch, absence, seal, cleanup-sealed —
com UTF-8/diffs/bytes/hashes completos no [JSON QA](evidence/011-pg-owned-availability-signals-validation.json).
Este reviewer não é autor do produto, testes, child ou parent novo.

- Baseline715 `4b7ab7d35e4cd4ae239e8031e11a463202669d077ba7ae4794387308a25c7c95`,
  recordd7b189ed; aceite transporte QA4f82
  `4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d` reutilizado.
  Archive252 decodificado e hashes conferidos, sem executar o código antigo.
- Treze blocos aceitos byte-idênticos; `verifiedProof` preservado SHA
  `fa23eb51490045a0374fc8c12c7c2c00fe4b965ca7586a7d26001da079483ca3`.
  Launcher idêntico. Transporte só mudou três literais para BEGIN/COMMIT/ROLLBACK.
- Seleção somente NEW/shared. EXPECTED decodificado com `object_pairs_hook`
  rejeitando duplicatas **antes de dict** e comparado aos14 pares path/hash exatos.
  Child escalar `ab01f9928549f71c907ab793541ed5e429668403f29492b3f7805794818e319c`.
- Framing/backpressure/opacidade, PID único, gates, classificadores unknown/falsy/
  Object.is, rescue finito e witnesses antes de metadata Pool.end reutilizados por
  igualdade de bytes. Não houve re-review integral de fontes14 imutáveis.
- Provision já cria src/tests/scripts físicos em ambas as árvores; shared/src real
  vazio. Integração da correção de layout comprovada por bytes, sem patch redundante.

Freeze14 de toda a consolidação runtime:
`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
Snapshot `snapshot.json` SHA
`f5584f6751f16ca871c2deae03ea518032eb5b51684ac02348aa4db1c4171aba`,
NEW66/shared24 arquivos e5715 dependências físicas por árvore, sem symlink/install.
Sources vêm do snapshot fechado86ad +lint3/abort/O09, não do root WIP.

## Receita única e admissão

Python absoluto `/workspace/operator/.pyenv/versions/3.11.9/bin/python3` (3.11.9);
Node absoluto `/workspace/operator/.nvm/versions/node/v26.13.0/bin/node`.
Cwd único owned: `/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/011-availability-signals-4j3ozmjx`.
Argv/cwd/ambiente/UTC/raw/exits completos em `commandResults`, `launchResults`
e archive. HOME/TMPDIR próprios, ambiente fechado, sem `.env`/NODE_OPTIONS herdados.

| Execução e motivo | UTC05/11/2026 | Exit |
| --- | --- | --- |
| X1 `provision.py`: primeira materialização física após review favorável | 16:02:21–16:02:25 | 0 |
| X2 `launch.py admit`: admissão fresca009 +shared pg-only, não receipt root | 16:02:25–16:02:34 | 0 |
| X3 `launch.py run`: primeiros quatro perfis NEW, nenhum OLD | 16:02:34–16:02:51 | 0 |
| X4 `absence.py`: auditoria read-only IDs/portas/grupos próprios | 16:02:51–16:02:51 | 0 |
| X5 `seal.py`: arquivar bytes existentes antes de remover staging | 16:02:51–16:02:52 | 0 |
| X6 `cleanup-sealed.py`: remoção exata após verificar archive | 16:02:52–16:02:54 | 0 |

Admit PID/PGID35852; run36167, grupos ausentes ao fechar. Nenhum timeout,
parentGroupKilled, sinal outer ou supervisor adicional. Uma receita, sem retry.

TS7.0.2, Drizzle**1.0.0-rc.5 exata**, pg/@types/pg8.23.1. Strict/EOPT true,
skipLibCheck/noCheck false, noEmitOnError base true; exceção de emissão original
ADR0006/7, sem alterar config-base/inclusões. NEW **full1/target1/emitter2/wrapper0**,
sete tuplas completas autorizadas, zero novas;16 removed+16 repaired pelos oracles
originais009. Shared pg-only **native0 antes do runtime**, não beneficiário do waiver.

Token NEW `c6cb99be-d439-45da-a682-271db8f32f1d`:5780 inputs/42 outputs;
shared5738/3. **Onze verificações originais**, antes da fixture e antes/depois de
cada perfil, com os mesmos input/output/receipt digests. Receipts/configs/grafos/
raw preservados; comparação offline confirmou inventories, bytes e tuplas.
Nenhum receipt/output root usado, copiado ou alterado.

## Quatro proofs — resultado e causalidade

| Perfil | PID=PGID / backend | Exit / END.ok | Wire COMMIT/ROLLBACK | Release/discard | Parecer |
| --- | --- | --- | --- | --- | --- |
| NEW-healthy | 36401 /131 | 0 /true | 1/0 | 1/0 | PASS_SCOPED |
| NEW-fault | 36485 /147 | 0 /true | 0/0 | 1/1 | PASS_SCOPED |
| NEW-SIGINT | 36618 /163 | 130 /false | 1/0 | 1/0 | PASS_SCOPED |
| NEW-SIGTERM | 36707 /179 | 143 /false | 1/0 | 1/0 | PASS_SCOPED |

Todos: uma conexão autenticada, BEGIN1, probe Ready T/PAUSED e pending0,
queryPromisesSettled, PID wire=IPC, protocolo íntegro; callbackSettled=true,
unitSettledBeforeCallback=false, earlyRelease=false, created/remove/end1,
residualClients/leases0, poolErrors0, closeDeadline=false, stdout/stderr0.

**Healthy:** PAUSED → amostra OS própria → RESUME → WORK_SETTLED → COMMIT ACK/
Ready I → END true. Release normal, não descarte; ausência backend e oracle depois.

**Fault:** ps próprio → CUT nas duas pontas TCP, sem query pendente. CUT8104.816ms
→ CLIENT_END8105.389ms com callbackSettled=false/unitPhase=true → RESUME8105.401ms
→ WORK_SETTLED8105.501ms. Callback retorna nominalmente; unidade rejeita, COMMIT0,
release(true)1. Não foi injetado throw/query para fabricar a rejeição.
Child sem handler externo client.error/errorMonitor/global; listener ativo único
da biblioteca. Listener idle de Pool não mascara o client ativo. OLD fatal histórico
é somente proveniência QA4f82, **não execução nova**.

**Sinais:** uma consulta `/bin/ps -p <pid> -o pid=,ppid=,pgid=` por child, bound1s,
confirma PID=PGID e PPID36167, depois de PAUSED e antes do único kill negativo real:
- SIGINT: ps10785.947ms → kill aceito10785.967ms → WORK_SETTLED10786.170ms;
- SIGTERM: ps13603.212ms → kill aceito13603.223ms → WORK_SETTLED13603.399ms.

Sem RESUME artificial, CUT, deadline/escalation/rescue como sucesso. Child ab01
instala signalScope antes de Pool/IPC; abort marca protocolFailed e resolve espera,
aguarda transação/cleanup, ENDfalse e branch scope.received() produz130/143 com
`signal:null`. A combinação source+OS+IPC+wire+exits prova recebimento/drain;
intent/exit isolados não seriam suficientes.

**CANCELLED é global do processo privado; a unidade fez COMMIT real confirmado.**
Release normal1/ROLLBACK0 é esperado. Não há API pública AbortSignal nesta lib,
promessa de cancelamento SQL, rollback por sinal ou sucesso global do produto.

## Cleanup forte e preservação

PG18.6, Docker29.6.1, imagem linux/arm64
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Login direto efetivo fixture_app, sem SU/BYPASSRLS/memberships/ownership.
Ordem confirmada: reap/grupo/streams → proxy ambas as pontas fechado →
**backendAbsent131/147/163/179 e oracle18+catálogo tentados separadamente** →
metadata Pool.end → fixture cleanup. Ambos witnesses confirmados em case-finally
em todos os casos; nenhum UNCERTAIN/rescue ou destruição usada para esconder backend.

Auditoria independente: container
`06793d74f818aca0afb83b05c1c80d878e3221ac24c3e1e4449381b29ee78fae`
e rede `832d1f2c576efb63d037bf8574e97194d02842e853756ac454c28406baa845f6`
ausentes por IDs exatos; cinco portas54968/54970/54976/54981/54986 sem listener,
quatro grupos de children e72 PIDs Docker ausentes. PGIDs vivos de cada Docker CLI
não foram amostrados; herança esperada não foi apresentada como observação real.
Compilers009 não exportam PIDs individuais; não foram inventados ou reexecutados.

Archive original embutido:156 arquivos,12814969 bytes raw/2741057 comprimidos,
SHA comprimido `9163de2a079ffed8898dc638ee29fdaf97461093be9f23943f44cf2b7ef08cca`.
Todos os entries/bytes/hashes conferidos. Dependências não duplicadas no archive;
manifest5715 e matches físicos prévios de ambas as árvores preservados.
Original selado SHA `98755417f6ad9f8243ff6dadb3a95e1d99c3734f45a1d98e7240a815b3fa6bee`,
reconstruível por serialização descrita no JSON. `nativeSealedRecord.qaVerdict:null`
permanece correto: archiver não aprova QA; a decisão independente está neste report.

Archive verificado antes da remoção exata por ownership/inode; staging e sibling
selado removidos na mesma execução, após incorporar os bytes ao QA. Runtime dirs,
grupos, sockets e Pools fechados; nenhum recurso owned retido. Sem prune/global
kill, recurso externo/consumidor externo, unknown error/stack/message/ROW/params/credenciais.

## `finalStoryVerdict` — matriz AC1–6

**PASS_SCOPED_QA_B**, decisão final nova sobre evidências completas agora. Não
altera os FINALs nem transforma antigos exits1 parciais em complete:true.

Fontes por hash, com labels usados na matriz:

| Label | Evidência JSON / SHA-256 |
| --- | --- |
| S | `011-pg-owned-review.json` / `6cec0fce41cab5a6ba842299d2b6379882ede83bf44e09bd9b22e376fc295161` |
| L | `011-pg-owned-lint-delta-review.json` / `762eea00c663eaf90598b62029cde9b259868ce67f5ba1d55df5ab80d1be06bd` |
| U | `011-pg-owned-unit-delta-review.json` / `ad2ee0a47b87aaf3d3cab9931702a81528ab8fa7e0b50c057d9525311ee10381` |
| H | `011-pg-owned-handoff-validation.json` / `18ec640171324adf5fb5c1797b8ffebef074997633acfb449784fb421cb807f0` |
| N | `011-pg-owned-native-layout-delta-validation.json` / `b74293c946907f5051ced91a391519ca0d1f6d54bbecad93fd725d6350b97543` |
| A | Este QA / `independentProfileAssessment`, raw e archive156 no JSON associado |

S é review estático do baselinec185; L cobre lint3 no3844; U cobre abort/O09 e
freeze0f400. Não se alega que S/L executaram a revisão final. U/H/N/A são mesmo
0f400, conferido por hashes; demais corpos imutáveis reutilizados, sem reabrir tudo.
Três findings lint fechados por L; O09/M06 fechados por U. Nenhum finding aberto.

| AC | Fontes / casos e prova efetiva | Limite |
| --- | --- | --- |
| 1 — factory/tipos | S/L/U: drizzle público, core privado, TenantTransaction/query Pick; TResult/relations/raw,16 negativos009+36 negativos011; M01/M04/ROOTOPTIONS. PASS scoped. | Pool do consumidor; sem artefato instalado/Nest/G5. |
| 2 — fail closed | S/U/A: AUTH01–03 TEXT/UUID, setter fault work0, preflight não vazio mesmo/outro, M02; ordem/parametrização/PID sem efeitos antecipados. PASS scoped. | Authorizer é fronteira externa; GUC não é sandbox. |
| 3 — lifecycle/erro | U/N/A:14 L +12 O +9 PGC +21 M (56 grupos), O09/M06 corrigidos;10 nativos P/R/Rto/Rroot/S/K, RTO/RELEASE/root, COMMIT unknown/tag ROLLBACK; fault ativo sem handler externo. PASS scoped. | Sem retry/rollback garantido em COMMIT unknown; combo não alega ROLLBACK wire após socket fechado. |
| 4 — G4 SQL real | U/N/A:21 IDs/47 markers text19/uuid14/override14; AUTH/CTX/SQL01–09/TX/ROLE anunciados/CACHE01, A/B/C e writes/raw/CTE/joins/RQBv2; oracles18/19 e contraprovas dataset/missing-row/policy de U. PASS scoped. | Não todo corpus futuro; false counterproofDetected em A não apaga contraprovas reais de U. |
| 5 — concorrência/nesting | U/H/N/A: max1 A→B→A, max2 overlap/PIDs, reentrada/closed, busy/taint/drain, savepoints reais; handoff MAX1/MAX2 COMPLETE; statement/acquire timeout distintos; aliases/GUC/cache limits; SIGINT/TERM. PASS scoped. | Sem revogação de aliases, SQL-10/prepared/poolers/HTTP012/SIGKILL/cancel SQL. |
| 6 — tipos/limpeza/evidência | U/H/N/A: lint0/501PASS sem skips,16 removed+16 repaired,36 negativos; strict/EOPT e exatas7; receipts/full graphs; witnesses/cleanup próprio e raw por lane. PASS scoped com G3 separado. | Native1 não é tsc PASS; limitações PID descritas; G5 não aprovado. |

U preserva SQL exit1/complete:false,21 IDs/47 markers; H preserva exit1 parcial,
dois casos COMPLETE; N tem10/10 exits0, incluindo native AC3 integral. A adiciona
os quatro perfis faltantes. Nenhum caso falho foi aceito pelo exit parcial previsto;
a composição final aprova **o recorte G4 da011**, sem waiver e sem novo requisito
de feature/distribuição ou blocker de bug histórico do ORM anterior.

### Pendências concretas somente do coordenador

Dependências009/010 conferidas **Done**. Não falta prova obrigatória de AC1–6 no
escopo implementado. O coordenador deve reconciliar as caixas ainda abertas nas
linhas566/571–574: factory/dependências/tipos, schema/matriz G4, concorrência/nesting/
timeouts/limites e aceite QA-B/AC6; atualizar file list/referências e blockers antigos
no frontmatter/status. **Pode transicionar Review → Done da011 neste escopo**.
Nenhuma dessas escritas foi feita aqui; não há nova rodada/gate exigida por este QA.

Fora deste aceite: G5/build/exports/pack/install/consumer/Nest; compatibilidade geral
Node/Nest/Drizzle/PG; paridade total, performance, poolers/prepared, SIGKILL,
cancelamento SQL/HTTP e revogação de aliases. G3 mantém auditoria da exceção exata;
fechar011 não publica pacote nem aprova esses itens ou estende waiver a G4/G5.

## Registro de análise, repetições e parada

R1–R3: schema/diffs e auditoria de blocos/snapshot/EXPECTED/archive252 — motivo:
novo parent. X1–X6 acima: primeira receita desta frente. R4: inspeção dos proofs e
AC/FINALs, sem replay. R5 offline classify falhou porque o parser original consulta
paths de staging já removido; R6 comparação raw falhou por presumir headers absolutos
onde há `../../node_modules`. **Ambas falhas próprias de instrumentação**, não produto.
R7 corrigiu análise sobre o mesmo raw/paths relativos e conferiu156 entries/tuplas/
bindings/proofs; R8 conferiu oracles16 originais e FINAL5/casos; selagem só por hash.
Apresentação inicial excessiva de schema também foi corrigida por leitura dirigida.

Nenhuma repetição por finding/retrabalho de prompt; repetições de análise acima são
falha própria. **Zero rerun** de compiler/runtime para metadados. Sem root gates,
501/SQL21/handoff2/native10/OLD/probes/runnersignals9/build/install/registry, autofix,
novo subagente/polling/supervisor. Somente estes dois outputs QA escritos no repo;
produto/testes/helpers/scripts/configs/pins/FINALs/story/plano/ledger preservados.

Memória consultada: **sim — resumo, QA4f82/S/L/U/H/N e contratos congelados
reaproveitados; sem MCP midtask.** Escopo encerrado após os reports e cleanup.
