# QA014 — Revisão independente do delta dos três contratos

**DESIGN_EXECUTION_CONTRACTS_ACCEPTED_SCOPED — 05/11/2026.**
F014-DESIGN-01/02/03: **RESOLVED_DESIGN_SCOPED**. Nenhum finding novo no delta.
Este parecer fecha lacunas do **desenho**, não comprova sua implementação,
execução instalada, cleanup em runtime, G5, suporte ou candidato aprovado.

## Origem e reconstrução

Frente `local-candidate-execution-contract-delta-review`, já despachada. Revisor
independente do Architect e autor dos três findings anteriores. Uma revisão nova
justificada exclusivamente pela remediação desses findings; sem repetir as511 linhas.

| Input | SHA-256 |
| --- | --- |
| Delta MD,328 linhas | `9a46baa84988e5a168f51437fb41c73daf833b76f2de273ebbc468322622af48` |
| Delta JSON | `6c27ad025853613ca086c207088445aefe625aee356d976f46fa988b094e44b9` |
| Base JSON imutável | `4297f243d7a377f7b2f0cf79a44dac8ea940d2072aeb573cd61f56891735161d` |
| Base MD imutável | `9f4bab4055d3e31f30d528798ed68f641440764710c02e8c8c52ccf36357d6b4` |
| QA anterior JSON imutável | `c5a2dbf42e02ee5ccc8ac8039fe8ae66f78f1747498716329059897178833386` |
| QA anterior MD imutável | `099a9f36519d39159f484b9333e170f976d9b56b5207af6eeaf2c1bbf294d11d` |
| Desenho efetivo canônico, somente RAM | `997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1` |

Lidos o MD e o schema JSON do delta antes de selecionar campos. Verificadas as
dez precondições estruturais `before`; aplicados dez `after` em ordem e somente
um campo antes ausente (`/executionContracts`), em cópia profunda na RAM.
Canonicalização: chaves de objetos recursivamente ordenadas, arrays preservados,
JSON compacto UTF8/`ensure_ascii=false`, sem newline. Hash efetivo conferido.
Nenhum effective file foi escrito. Hash não é assinatura ou prova de runtime.

Os11 blocos de `reconstruction.unaffectedBlocks` são iguais entre base e desenho
efetivo; seus hashes canônicos individuais constam no [JSON deste QA](evidence/014-execution-contract-fixes-review.json).
Não repetidos tipos/23 negativos,11 templates, SQL/HTTP/DI/CLI, inventários ou
pesquisa upstream. Os records antigos permanecem inalterados, inclusive findings
então OPEN e observações históricas Draft/NO_GO.

## Disposições dos findings

### F014-DESIGN-01 — HIGH → RESOLVED_DESIGN_SCOPED

**Delta:** MD§1:21–102; JSON `fieldOverrides[0,4,9]`,
`addedFields[0].value.packAuthority` → efetivo `executionContracts.packAuthority`.
**AC1/3/4/6.**

O contexto agora contém `PackAuthority`: `buildFiles` do retorno verificado009,
identidade do compilador, vínculo dos inputs/receipt, bytes UTF8 reais de package.json
e inventário independente de membros esperados com tamanho/hash/modo/origem.
O wrapper o produz sob a lease original antes do pack, confrontando bytes reais de
dist com `receipt.files`; o inspector puro recebe dados, não precisa inferir
preimages de hashes ou consultar estado global.

A bijeção de `package/dist/*` obrigatórios, igualdade de metadata e allowlist de
documentos capturada **antes** do TAR fecham a comparação não circular. Documento
fallback opcional só pode faltar se pré-declarado; presença exige os bytes/modo
esperados. `npmPackRecord` é conferência adicional, não fonte da autoridade.
Há checkpoints antes de install e no retorno ao wrapper. Mudança/dúvida invalida o
binding, sem promessa de snapshot atômico contra atacante do mesmo OS.

`packAuthoritySha256` integra identidade/relatório. Reuso exige reconstrução pelos
recibos atuais originais e inputs reais, igualdade do contexto e nova inspeção;
candidate-authority/identity contíguos não se autoautorizam. D01-A-B permite ao Test
fornecer TAR A versus autoridade independente B e recusar bytes/metadata/docs/modo/
missing/extra antes de install. **Critério original atendido no contrato; não executado.**

### F014-DESIGN-02 — HIGH → RESOLVED_DESIGN_SCOPED

**Delta:** MD§2:106–186; JSON `fieldOverrides[1,3,7,8,9]`,
efetivo `executionContracts.launchAuthority`. **AC3/7.**

Expected identities agora nascem das criações exclusivas do wrapper e ficam em sua
memória. `LaunchProof` privado transporta captura de runRoot/controlRoot/authorityFile;
`LaunchObservation` é leitura separada do binder. O arquivo de controle está fora
do cleanup do entry. Marker, autoridade, lease atual e paths são comparados aos
expected, não adotados do path recebido.

Receitas explícitas e não circulares ligam leaseBinding, invocationId, runId,
authorityFile e invocationBinding. O resultado é conferido contra a captura do
wrapper. O único argv público continua artifact; o proof interno não contém endpoint,
credenciais ou PID externo. A origem confiável é o spawn do wrapper admitido, não
um JSON genérico ou autenticação criptográfica contra usuário arbitrário do mesmo OS.
Esse limite é compatível com o modelo do finding original.

Antes de efeitos e remoções, mismatch/ausência/forgery/inode trocado/outro run não
permitem adoção ou remoção pelo entry. Após remoção autorizada de transient, exige-se
resultado vinculado + ENOENT, não a presença do inode antigo; replacement não é
apagado. Wrapper valida suas próprias capturas para remover controle/marker, somente
depois de groupEmpty, drain e resultado vinculado; UNCERTAIN retém o controle e PG.
D02-foreign consegue expressar a contraprova offline. **Critério original atendido
no contrato; não executado.** Sem novo supervisor, hooks fictícios ou edição009.

### F014-DESIGN-03 — MEDIUM → RESOLVED_DESIGN_SCOPED

**Delta:** MD§3:190–296 e§4:300–309; JSON `fieldOverrides[2,5,6,7,8]`,
efetivo `executionContracts.executionControl`/`deltaOracles`. **AC1/2/3/6/7.**

O mesmo suporte fornece `createExecutionControl(identity)` e
`performCleanupStep(control, ports)`, privados. Eventos/actions/view/permission têm
formas e enums definidos. A closure é por instância, com validação/cópia fechada de
mensagem e regras de sequência/estado/tamanho; sem validator do caller ou modelo
paralelo só no teste. O runtime usa essas ações como guards e a função de cleanup
é o único callsite de remoção, com reserva antes de await e recheck de ownership.

Os traces definidos permitem testar INIT replay, STOP antes INIT, CANCEL durante
START_PENDING, startup resolvido sem READY tardio e close sem ACK/deadline. Sem
drain/ACK/close confiáveis há UNCERTAIN, não permissão PG/transient. O controle
positivo libera fixture uma vez e só então transient; ownership false/throw chama
zero operações. Test usa contadores locais; E2E conserva fixture.cleanup original,
Nest/Pool/transações/pacote instalado reais. Ports não entram no request do entry.

Worker recebe a mesma função **emitida e admitida**, autocontida, por toString com
hash da fonte e do worker; não copia biblioteca/harness nem introduz transpiler.
Essa estratégia é implementável sob a exigência declarada de helpers internos e
built-ins; a igualdade real dos bytes ainda será verificada na implementação.

Presença discriminada e Object.is preservam falsy e primário+cleanup; settle é
terminal/UNCERTAIN, memoizado, após cleanup local, com uma agregação por owner.
O wrapper não lança falsy ao canal truthy de leaseAsync009: usa resultado estruturado
ou carrier próprio não falsy/retainLease quando necessário. Falha de release não
substitui a lane nem reagrega erro do child; sem promessa de identidade entre IPC.
D03-* atinge os guards reais sem recursos de runtime. **Critério original atendido
no contrato; testes ainda não executados.**

## Rastreabilidade e preservação

| AC | Resultado desta revisão |
| --- | --- |
| 1 | Autoridade TAR×build e seam dos guards definidos; F01/F03 resolvidos em desenho |
| 2 | Seam offline definido; strict/23 negativos herdados sem nova revisão |
| 3 | Autoridade, bootstrap e protocolo/cleanup compartilhados definidos; F01/F02/F03 resolvidos em desenho |
| 4 | Mesmo artefato do exemplo vinculado à autoridade independente; nenhuma execução |
| 5 | Bloco supply chain inalterado; nenhum inventário/audit/aceite refeito |
| 6 | Binding e tratamento falsy/lease especificados; exact7/native1 não TSC PASS |
| 7 | Ownership e guards de cleanup testáveis definidos; UNCERTAIN não removido |

Preservados por igualdade dos blocos: pins, typeGate, negativeCases, limits,
deadlinesMs, endpointBoundary, installedCases, installedCli, supplyChain,
conditionalSerialIntegrationHandoff e outcomeRules. Evidência anterior R2/R4/R5/
R7/R8/R10/R12 reutilizada, sem reinvestigação. Mudanças nos vínculos R1/R3/R6/R9/R11
foram examinadas somente no delta acima.

Contexto do coordenador reutilizado, sem observar outras frentes: templates11 já
aplicados pelo record `b7632a37…2c9e96`, manifest `11fa2ca7…2b1d47b`, QA-C012
`907c78a0…ecc2ccf`;014 InProgress/012/013 Done. Não é checagem nova de aplicação ou
suporte. Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1/Nest12.3.3 e strict/EOPT/skipfalse
mantidos; G5 strict0 sem waiver, tgz null, privado/UNLICENSED e licenças pendentes.

## Execuções e parada

1. **finding:** skill QA e leitura dos dois novos records para confrontar somente
   os três critérios originais; não repetir review completo da base.
2. **finding:** Python stdlib read/hash/JSON, reconstrução em RAM e conferência de
   precondições/11 blocos; hashes coincidem. Nenhuma falha de coleta nesta rodada.
3. **finding:** patch somente destes dois novos QA records e validação documental
   de JSON/readback/hashes. Sem autofix no desenho ou código.

**Memória consultada: sim, por reuso** do contexto já consultado: QA c5a2/base4297,
FINALs11/QA-C012 e delta6c27. Nenhum novo lookup, escrita durável ou handoff.

**Cleanup0 por não alocação:** nenhum TMP próprio, child de produto, grupo gerenciado,
Pool/socket/HTTP/PG/container/rede criado. Somente processos finitos de leitura/hash.
Zero JS/npm/TSC/lint/build/test/pack/install/ci/audit/network/runtime nesta rodada;
nenhuma leitura de output/lease WIP nem polling de outros agentes.

**Parada:** dois reports entregues; três findings resolvidos exclusivamente no
desenho, zero novos findings. Sem reescrever QA/base/delta, ledger/story/plano ou
status; sem autorizar/aprovar implementação, G5, candidato local ou publicação.
