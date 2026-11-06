# 011 — ReusedNativeFaultFixture: parent nativo autorado

**SOURCE_ONLY / RUNTIME_PENDING, não QA ou HIGH resolvido.** Continuação da mesma
frente `sql-native-parent-reuse-author`, retomada após interrupção de modelo/DNS.
O coordenador registrou a retomada; este autor não alterou `.aiox/integrated-execution.json`.
Sem novo agente, supervisor de coordenação, monitor, framework ou repetição do spike.

## Entrega e motivo novo

Criados somente este documento e
[`evidence/011-active-client-native-parent.json`](evidence/011-active-client-native-parent.json),
SHA-256 **`1669b1812b9e179252674200be5f75d7e745794a84902d51e70c78e98934c4b5`**.
O JSON arquiva o source MJS original reconstruível: **551 linhas / 43897 bytes**,
SHA-256 **`382e107667178412ef062f362b81e73c27239f08107369634d44d53f3e7a14e9`**,
em `artifacts[]`, `futurePath:null`: instrumento privado de fixture-I/O, **não**
source/artefato da biblioteca, nem TS apagado. Não foi aplicado ao checkout.

O [spike anterior](011-native-rollback-observability.md) era vendor/in-process e
hold de ROLLBACK; não testava a factory OLD/NEW. A adaptação nova usa o
[child FINAL](011-observer-test-candidate.md) inalterado, manifest
`6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`, JSON SHA
`efbd33fac9913e8fe75bcd55565fe059b7935f0150699d8fa03aacbdd8554667` e source child
`955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949`.
Nenhum child/units/SQL/control/calibração foi executado nesta autoria.

## Reuso verificável, não reinvenção do transporte

Baseline preservado integralmente: source/proveniência do
[`011-native-rollback-observability.json`](evidence/011-native-rollback-observability.json),
SHA `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`.
O JSON novo inclui o original, launcher validado, diff unificado completo e hashes
dos componentes reutilizados **byte a byte**: `bounded`, `backendAbsent` e `close`
do proxy. ROLE_SQL é a consulta fechada de metadata do helper validado, não API admin.

Mudanças limitadas à fixture necessária: hold-ROLLBACK → CUT físico do socket;
metadata bounded de ciclos simple/extended/SYNC/Ready e PID; bridge IPC/processo
para quatro casos em vez de callback vendor local; rescue do child fatal pelo pai.
Startup/auth/rows/params permanecem opacos. BackendKeyData extrai **somente PID**;
cancel secret não entra em metadata/serialização; framing temporário fica bounded em RAM.
Limites herdados: frame64KiB, pending256KiB/direção, total1MiB/conexão,2048 frames,
socket8s. TLS/frame desconhecido/pipeline ambíguo/rotação/multisockets interrompem
como inconclusivo; não se amplia o parser para forçar o resultado.

## Bridge fechado e quatro casos finitos

| Ordem | Gate e resultado futuro exigido, NÃO observado ainda |
| --- | --- |
| OLD healthy | PAUSED + BEGIN confirmado + probe SELECT1/Ready T + pending0 + PID wire=IPC + listenerCount0; RESUME sem CUT; resultado nominal, COMMIT/Ready I e END limpo. |
| NEW healthy | Mesmo controle, listenerCount≥1 do observer real; mesma resolução nominal e liberação normal. |
| OLD fault | Somente após ambos os controles válidos: CUT do único frontend/backend owned. Nonzero sozinho não prova HIGH: exige fronteira válida, sem END/RESUME/WORK_SETTLED, sem sinal do parent, e assinatura stderr unhandled-error + Client emitter + conexão. Sobrevivência é inconclusiva, sem nova variante/retry. |
| NEW fault | Mesmo CUT; esperar CLIENT_END com callback ainda não settled/unitPhase ativo **antes** de RESUME. Work retorna nominalmente. Exigir WORK_SETTLED, rejeição error/aggregate, descarte1/release1 após callback, end/remove1, zero resíduos e zero COMMIT. |

CONFIG contém só run/scenario/endpoint runtime do proxy derivado de `fixture.endpoint()`;
nenhuma credencial admin/DSN/env herdado. Run vem do fixture real e corresponde ao seed.
Tipos/chaves de PAUSED, CLIENT_END, WORK_SETTLED e END são validados fechadamente;
END não é aceito por `ok` sozinho: todos os flags/contagens do child são conferidos.
Entry único fixo em cada árvore: `packages/tenancy/.test-dist/tests/support/active-client-fault.js`
com `--active-client-fault-child`. A factory continua import estático do child;
não existe escolha de implementação por CLI. Nenhum client.error externo ou handler
global mascara OLD; listeners do Pool de metadata do **pai** não tocam clients do child.

Stderr fatal só existe bounded em memória: scan de segredos owned e assinatura
fechada, hash/contagem/booleans na saída; buffers descartados sem dump bruto.
Nenhum message/stack/cause/params/auth/ROW payload é persistido. O child fornece
apenas `reasonKind`, não identidade/code/cause detalhados: este parent não inventa
essa prova diagnóstica nem recupera o rollback oculto. Oracle mais específico de
cause exigiria alteração separada pelo owner do child, não inferência do parent.

## Admissão obrigatória antes de qualquer execução futura

Entrada programática privada:
`new ReusedNativeFaultFixture({ownedRoot, admissions, verifyExistingAdmission}).run()`.
Uma execução por processo; nenhuma main automática, scheduler ou descoberta de sessões.
`ownedRoot/{old,new,shared}` deve ser físico/owned e imutável, sem symlinks/aliases.
O executor independente materializa e admite os grafos completos **antes** de usar
o parent; o parent não compila/emite, não é novo type gate nem concede admissão.

- OLD: produção `adaafd8…55df` + **testes históricos V4/14 units**, e child idêntico.
- NEW: produção `b1d00b5…d6ab` + overlay6f5a68/**25 units**, e mesmo child.
- São snapshots identificados, **não** alegação sobre tipos do root atual nem
  permissão para excluir erros atuais/alterar descoberta no run-tests009.
- Hashes de receipts/inputs/outputs são conferidos antes e depois de cada caso;
  enumeração de src/tests TS deve coincidir com o manifesto, sem includes ocultos.
  Child/factory JS têm paths fixos e hashes de emissão ainda **PENDING**.
- `verifyExistingAdmission` é o binding **somente leitura** do executor ao verificador
  congelado existente/receipts reais; não é callback de driver, SQL ou hook de produto.
  O JSON especifica exatamente seus campos de entrada/saída. Sem esse verificador,
  receipts reais e digests coincidentes, o parent recusa executar. Um callback que
  simplesmente devolva booleans/permit não constitui admissão e não pode ser usado.
- OLD/NEW exigem checker nativo1, **multiconjunto exato7**, zero novos, flags rigorosos
  integrais/NoCheck false/skipLibCheck false/EOPT true/noEmitOnError true e emissão
  condicionada vinculada. Shared/helpers pg-only exigem native0 antes do import.
  Cada verificação posterior reutiliza receipts, não reexecuta TSC por caso.

## Ownership, rescue e cleanup futuros

Signal scope/finally precedem acquire. O pai constrói **PostgresFixture real**, usa
imagem local/pin, rede/container/labels/tmpfs verificados pelo helper e oracles
admin fechados. IDs de teardown vêm do próprio objeto, nunca de mensagens do child.
Metadata Pool runtime próprio do pai usa query fechada de role e query parametrizada
de `pg_stat_activity`; PID-alvo deriva do BackendKeyData do socket owned, não de IPC
arbitrário. Fechar child/streams/grupo/proxy antecede witness de backend ausente e
oracle18/policies. Docker teardown é prova separada, não substituto desse witness.

Fatal/timeout não dependem do finally do child: TERM/KILL só do PID/PGID detached
registrado, wait de close/streams e ausência do grupo, ambos os sockets e listener.
Depois: fechar metadata Pool aguardando remove, cleanup do fixture com ownership
revalidado, diretórios runtime próprios e filhos Docker. Incompleto → falha/resíduo,
nunca completed. Sem prune, adoção de labels ou promessa universal contra crash/SIGKILL.
Executor reutiliza a política do launcher validado e confirma PGIDs reais por OS:
PGID herdado esperado não é falsamente registrado como observado. Também remove
suas árvores de admissão/TMP depois de preservar a evidência; não são outputs do root.

## Validação desta autoria e parada

Doze guards estáticos de source/protocolo e preservação dos cinco records FINAL.
**Um `Node26.13 --check`: exit0**, stdout/stderr vazios, sem imports/funções executados;
PID/PGID syntax18865 ausentes após wait. **Zero TSC/emissão/units/probe/DB/Docker/install**.
TMP de autoria removido na mesma execução, source/diff/bytes preservados no JSON;
zero Pool/socket/container/child nativo criado. Nenhuma falha própria de checker/coleta.
A interrupção de modelo não gerou repetição de execução ou finding de produto.

Critério de autoria atendido; **runtime/avaliação independente continuam PENDING**.
QA011-ACTIVE-CLIENT-01 não está encerrado como provado, AC3 secundário oculto não
foi aceito e G3 parcial7/G4/G5 não foram relaxados. Nenhuma nova pergunta humana.
Memória consultada: **sim, contexto e archives FINAL reaproveitados**, sem MCP midtask,
subagentes, monitoramento de outras frentes ou escrita no registro do coordenador.
