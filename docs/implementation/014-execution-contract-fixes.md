# 014 — Delta dos três contratos de execução

**CONTRACT_FIXES_READY_FOR_INDEPENDENT_DELTA_REVIEW**, 05/11/2026. Somente desenho;
os três findings ficam **AUTHORED_PENDING_QA**, não fechados pelo autor. Frente
`local-candidate-execution-contract-fixes`; repetição motivada por **finding**.

Base imutável: MD `9f4bab4055d3e31f30d528798ed68f641440764710c02e8c8c52ccf36357d6b4`,
JSON `4297f243d7a377f7b2f0cf79a44dac8ea940d2072aeb573cd61f56891735161d`.
QA independente: [014-execution-design-review.md](../qa/014-execution-design-review.md),
JSON `c5a2dbf42e02ee5ccc8ac8039fe8ae66f78f1747498716329059897178833386`.
O [JSON deste delta](evidence/014-execution-contract-fixes.json) contém overrides
exatos e precondições, não substitui nem reescreve esses records.

Estado vigente recebido do coordenador:012/013 Done,014 InProgress; onze templates
aplicados exatamente, record `b7632a37cad5aecac91507ad4fd3333ab138b814cf0004a0e4ff4778e02c9e96`.
Draft/Review antigos não são bloqueios novos. Nenhum target de código é autorizado
por esta autoria; ledger/story/plano continuam exclusivos do coordenador.

## 1. F014-DESIGN-01/HIGH — autoridade independente do TAR

`verifyReceipt` original devolve `inputs/files` depois da verificação real009
(`compile-checked.mjs:256–265,308–322`). Não importar MJS sem tipos em TS, duplicar
esse verifier ou usar o TAR/npm file list como autoridade de si mesmos.

Contratos **privados**, no mesmo `tests/support/installed-consumer.ts`; aliases
Hex256/Hex512 são strings validadas por decoder, não casts de credibilidade:

```ts
type FileIdentity = Readonly<{ dev: string; ino: string }>;
type ExpectedMember = Readonly<{
  path: string; sha256: string; bytes: number; mode: 0o644 | 0o755;
  required: boolean;
  origin: Readonly<{ kind: 'build' | 'package-input' | 'workspace-auto-doc'; source: string }>;
}>;
type PackAuthority = Readonly<{
  format: 1; inputsSha256: string; buildReceiptSha256: string;
  compilerIdentity: string; buildFiles: Readonly<Record<string, string>>;
  packageJsonUtf8: string; expectedMembers: readonly ExpectedMember[];
}>;
type InspectContext = Readonly<{ authority: PackAuthority; npmPackRecord: unknown }>;
declare function decodePackAuthority(value: unknown): PackAuthority;
declare function inspectCandidateArchive(bytes: Uint8Array, context: InspectContext): CandidateIdentity;
```

`source` é relativo a package/workspace, nunca SQL/URL do caller. A função é pura:
leitura dos bytes recebidos e do contexto completo, sem filesystem/global/I/O.
Decoder valida shape/chaves exatas, hashes, finitude, limites herdados, paths únicos
e correspondência **bijetiva** entre buildFiles e membros `package/dist/*` obrigatórios.
`package/package.json` obrigatório corresponde aos bytes UTF8 fornecidos, hash,
comprimento e metadata anunciada; não fabricar bytes a partir de SHA.

**Produtor único: wrapper JS dentro da lease009 existente**, antes do supervisor:

1. `owned.assertOwner()`; chamar os originais `verifyReceipt(test/build)`. Em JS,
   projetar o retorno build para `buildFiles`, compilerIdentity e digest original
   de `receipt.inputs` (receita009 `SHA256(JSON.stringify(inputs))`, sem reordenar).
   Hash do arquivo de receipt lido com O_NOFOLLOW/fstat deve corresponder ao retorno
   reserializado semanticamente, com dev/inode/hash estáveis antes/depois da leitura;
   os tokens originais não são copiados para autoridade/logs.
2. Para cada output listado, abrir o arquivo real de dist sem seguir symlink,
   fstat/read/fstat; calcular SHA e comprimento dos bytes e comparar SHA a
   `receipt.files[relativePath]`. Exigir conjunto exato, sem missing/extra.
   Registrar observações de dev/inode/size/mtime/ctime no wrapper, não como autoridade
   lida do TAR. Mode esperado portátil:0755 para bin efetivamente anunciado ou
   source com algum execute bit;0644 nos demais; setuid/setgid/sticky são recusados.
3. Capturar package.json real e conferir seu hash em `receipt.inputs`. Documentos
   locais reconhecidos, se existentes, são obrigatórios: README.md, LICENSE,
   LICENCE, LICENSE.md, LICENCE.md, NOTICE, NOTICE.md. Capturar bytes/hash/size/mode
   antes do pack. Para cada nome ausente no package, um arquivo regular homônimo
   da raiz workspace pode ser declarado **opcional** `workspace-auto-doc`, com
   bytes/hash/modo já esperados. Isto acomoda inclusão automática sem adivinhar o
   comportamento npm: inclusão/ausência é permitida explicitamente; bytes divergentes
   ou qualquer documento não anunciado são recusados. Não promover LICENSE ausente
   a aprovação; não escolher a allowlist depois de abrir o archive.
4. Canonicalizar PackAuthority com chaves recursivamente ordenadas, arrays de
   expectedMembers por path e buildFiles por chave; JSON compacto UTF8, sem newline.
   Hash desse contexto = `packAuthoritySha256`. Guardar cópia imutável em arquivo
   de controle do wrapper (seção2), não no diretório a ser apagado pelo entry.
   Projeção JSON passa por `decodePackAuthority` do suporte compilado **já admitido
   pelo recibo test**; não há import TS→MJS, classificador ou emissor novo.

Entry recebe a autoridade somente pelo bootstrap vinculado abaixo. Depois do pack,
antes de install, revalida arquivo/lease/identidades e bytes/modes dos inputs
anunciados; inspector compara cada membro do TAR à autoridade independente e só
então confere npmPackRecord como evidência adicional. Após runtime, wrapper repete
os originais verifyReceipt e as observações/docs capturadas, ainda sob a lease.
Mudança ou dúvida invalida o binding e o resultado; não selar candidato aprovado.
O contrato cobre writers cooperando com a lease e mudanças detectáveis; não promete
snapshot atômico contra atacante local que modifica/restaura bytes ocultamente.

`CandidateIdentity` acrescenta `packAuthoritySha256`. Reter
`candidate-authority.json` junto de candidate-identity.json: contexto completo acima,
sem tokens/credenciais. Reuso **reconstrói** autoridade a partir de recibos009 atuais
verificados e inputs reais antes do launch; exige igualdade do contexto/hash com o
record antigo, identidade do tgz e inspeção completa. Record contíguo/TAR isolado
não autoriza reuso. Divergência exige novo freeze/pack, nunca inventar autoridade
histórica de um digest. Modos/docs continuam verificáveis sem executar package code.

Oracle offline01: TAR válido sob autoridade A e membro alterado, missing/extra ou
package.json divergente sob autoridade B deve ser recusado **antes de install**.
Alterar só bytes/size/mode/docs esperados também deve falhar; A+A passa. Um membro
opcional ausente pode passar somente se pré-declarado assim; alterar seu hash não.

## 2. F014-DESIGN-02/HIGH — bootstrap do wrapper, não marker autoatestável

O original `superviseRuntime(...,{cwd,...},cancel)` usa stdio inherit e não oferece
IPC/env/capture hooks (`run-tests.mjs:38–67`). Mantê-lo intacto. **Único delta de
argv privado:** acrescentar `--launch-proof BASE64URL_JSON`; argv público dos
wrappers continua apenas `[--artifact ABS]`. O wrapper rejeita que o caller forneça
launch-proof/run-dir/endpoint/env/SQL/PID. Não há segredo no proof nem env novo.

```ts
type CreatedDirectory = Readonly<{ path: string; dev: string; ino: string }>;
type CreatedFile = Readonly<{ path: string; dev: string; ino: string; sha256: string }>;
type LaunchProof = Readonly<{
  format: 1; invocationId: string; runId: string; mode: 'consumer' | 'example';
  runRoot: CreatedDirectory; controlRoot: CreatedDirectory;
  authorityFile: CreatedFile; invocationBindingSha256: string;
}>;
type LaunchAuthority = Readonly<{
  format: 1; invocationId: string; runId: string; mode: 'consumer' | 'example';
  runRoot: CreatedDirectory; transient: CreatedDirectory; retained: CreatedDirectory;
  marker: CreatedFile; packageRoot: CreatedDirectory;
  leaseDirectory: CreatedDirectory; leaseOwner: CreatedFile;
  leaseBindingSha256: string; packAuthority: PackAuthority;
  packAuthoritySha256: string; artifactPath: string | null;
}>;
declare function decodeLaunchProof(value: unknown): LaunchProof;
declare function validateLaneRequest(value: unknown, expected: LaunchProof,
  observed: LaunchObservation): ValidatedLaneRequest;
```

LaunchObservation é **dado produzido pelo binder local**, não entrada do caller:
authority JSON e suas identidades observadas, realpaths/lstats do conjunto acima,
hash/bytes do marker, comparação da lease e cancelamento presente. Decoder apenas
valida shape; não converte JSON arbitrário em evidência de criação.

**Criação e transporte:** wrapper captura em memória os dev/inode dos diretórios
criados por ele via mkdtemp exclusivo0700: runRoot e controlRoot separados, ambos
no TMP aprovado. Dentro do primeiro cria `transient/`, `retained/` e marker
`.014-owner.json`0400 por criação exclusiva; dentro de controlRoot cria
`launch-authority.json`0400 exclusivo, fora do
alcance do cleanup do entry. Valores esperados nascem das **operações de criação**,
não de descoberta posterior de marker/stat em path fornecido. Após cada criação,
conferir fstat/lstat sem symlinks e manter a identidade capturada; falha não adota
arquivo preexistente. `invocationId` =16 bytes aleatórios→hex32 público, não token.

`leaseBindingSha256 = H(canon({packageRoot,leaseDirectory,leaseOwner}))`, onde owner
contém somente identidade/hash, nunca token/JSON secreto. Capturas seguem
`owned.assertOwner()` original. `runId = H('014-run-v1\n'+invocationId+'\n'+
leaseBindingSha256+'\n'+canon(runRoot)).slice(0,32)`. Marker contém exatamente
format/invocationId/runId/mode/runRoot/transient/retained/leaseBindingSha256;
seu hash e identidade entram em LaunchAuthority. Hash dos bytes canônicos desse
arquivo = authorityFile.sha256. `invocationBindingSha256 = H(canon({format,
invocationId,runId,mode,runRoot,controlRoot,authorityFile}))`; esses campos, mais
binding, formam o LaunchProof não secreto transmitido no argv **gerado pelo wrapper**.
Schema exato/ordem/size máximo estão no JSON. Nenhuma dependência circular de hashes.

Entry recebe private argv do launch confiável e confere expected separados de
observed: mode/run-dir/artifact exatos, authorityFile/controlRoot/runRoot dev/inode,
hash do arquivo, derivação dos IDs/bindings, todas as identidades internas e marker,
packageRoot/lease owner ainda iguais. Flag authorized ou marker legível não basta.
Antes de pack/install/fixture acquire/spawn e **novamente antes de qualquer cleanup**,
revalidar o conjunto. Missing/forged/hash diferente/substituição inode/symlink/
outro run/lease divergente: rejeitar, zero adoção/remoção pelo entry, zero efeitos
seguintes. Wrapper só pode limpar recursos que ele criou após revalidar suas próprias
capturas; nunca usa o path falho do request como nova autoridade. Após remoção
autorizada de transient, o pós-check exige **ausência**, não o inode antigo presente:
o wrapper só aceita essa mudança se resultado vinculando sua invocação confirma a
etapa e o path está ENOENT; replacement presente continua falha/zero remoção.
Marker/controlRoot só são removidos pelo wrapper depois de groupEmpty, drain sem
UNCERTAIN, resultado vinculado e verificações finais. Confirmar suas ausências;
em UNCERTAIN conservar o controle concreto para reconciliação, sem cleanup0 fictício.

O boundary confia no **caller interno wrapper e seu spawn**, com argv fechado e
source admitido009. Não há autenticação criptográfica contra usuário do mesmo OS
capaz de invocar diretamente o entry, forjar todo o bootstrap ou modificar código/
argv/memória. Esse atacante está fora do modelo, conforme QA; um path+hash vindo
de caller genérico não é aceito como autoridade autenticada. Sem chaves/assinaturas,
novo supervisor, parent PID arbitrário, socket administrativo ou mudança em009.

Proof, authority e marker são privados ao run, mas não são credenciais. Não reter
argv bruto/LaunchAuthority/lease owner JSON; logs usam `--launch-proof <internal>`.
Resultado e IPC usam o runId derivado e invocationBindingSha256; wrapper só sela o
resultado cujo binding coincide com a captura em memória. Não remover o artefato
reutilizado. Não confundir groupEmpty com fim SQL; UNCERTAIN continua retendo PG.

## 3. F014-DESIGN-03/MEDIUM — seam privado usado no runtime real

No **mesmo suporte TS** adicionar os exports abaixo. Nada disso é opção do entry
ou da biblioteca, executor SQL falso, supervisor ou backend genérico de I/O.

```ts
type GuardIdentity = Readonly<{
  role: 'parent' | 'worker'; runId: string; invocationBindingSha256: string;
}>;
type Presence<T> = Readonly<{ present: false }> | Readonly<{ present: true; value: T }>;
type ContractEvent =
  | Readonly<{ kind: 'AUTHORITY'; valid: boolean }>
  | Readonly<{ kind: 'MESSAGE'; direction: 'received' | 'sent'; value: unknown }>
  | Readonly<{ kind: 'FIXTURE_OWNED' | 'CHILD_STARTED' | 'START_SUCCEEDED' | 'START_FAILED'
      | 'WORK_SETTLED' | 'APP_CLOSED' | 'ORACLE_SETTLED' | 'FIXTURE_REMOVED'
      | 'TRANSIENT_REMOVED' | 'CANCEL' | 'DEADLINE' }>
  | Readonly<{ kind: 'CHILD_CLOSED'; natural: boolean; streamsClosed: boolean;
      descendantsEmpty: boolean }>
  | Readonly<{ kind: 'FAILURE'; stage: 'primary' | 'cleanup'; reason: unknown }>;
type CleanupPermission = 'none' | 'fixture' | 'transient' | 'retain';
type GuardAction = 'ADMIT_LOCAL_EFFECTS' | 'START_APP' | 'RUN_PROBES'
  | 'STOP_INGRESS' | 'WAIT_STARTUP' | 'DRAIN_WORK' | 'CLOSE_APP'
  | 'SEND_READY' | 'SEND_STOP' | 'SEND_CLOSED' | 'VERIFY_FINAL_ORACLE'
  | 'CHECK_CLEANUP' | 'RETAIN_OWNED' | 'REJECT';
type Step = Readonly<{ actions: readonly GuardAction[]; message: Presence<ProtocolMessageV1> }>;
interface ExecutionControl {
  accept(event: ContractEvent): Step;
  view(): GuardView;
  takeCleanupPermission(): CleanupPermission;
  settle(): Readonly<{ ok: true }> | Readonly<{ ok: false; reason: unknown }>;
}
type CleanupPorts = Readonly<{
  assertCurrentOwnership: () => Promise<boolean>;
  cleanupFixture: () => Promise<void>;
  removeTransient: () => Promise<void>;
}>;
declare function createExecutionControl(identity: GuardIdentity): ExecutionControl;
declare function performCleanupStep(control: ExecutionControl, ports: CleanupPorts): Promise<void>;
```

ProtocolMessageV1 é a união **fechada herdada** INIT/READY/RUN_PROBES/PROBES_DONE/
STOP/CLOSED/FAILED; o guard implementa seus checks, não recebe validator do caller.
GuardView tem somente role/runId/binding/phase/authorityValid/fixtureOwned/
childStarted/startPending/stopping/workSettled/appClosed/closeAck/childClosed/
oracleSettled/fixtureRemoved/transientRemoved/uncertain/primaryPresent/
cleanupFailureCount e lastSentSequence/lastReceivedSequence; sem reasons/credenciais.
Phase: UNBOUND/IDLE/START_PENDING/READY/WORK/DRAINING/UNCERTAIN/TERMINAL.

Closure **por instância**, sem dependências mutáveis/globals. AUTHORITY válido é
emitido apenas pelo binder que terminou seção2; invalid é terminal REJECT, sem
permissão de cleanup. Workers usam identidade derivada do launch validado do parent.
MESSAGE valida size/schema/run/sequence/direction/state e devolve cópia fechada do
pacote aceito; binder usa essa cópia, não o unknown mutável original. Duplicata ou
extra key retorna REJECT/falha, nunca START_APP/RUN_PROBES. Counters por direção.

| Evento / estado | Ações e invariantes que o runtime deve consumir |
| --- | --- |
| INIT válido worker IDLE | START_PENDING + START_APP uma vez; INIT repetido rejeita sem segundo startup |
| STOP antes INIT | stopping/DRAINING, nenhum START_APP; SEND_CLOSED quando sem trabalho/app; INIT posterior rejeita |
| CANCEL/STOP em START_PENDING | STOP_INGRESS/WAIT_STARTUP, sem READY/CLOSED/cleanup prematuros |
| START_SUCCEEDED após STOP | DRAIN_WORK/CLOSE_APP, nunca SEND_READY; esperar work/app encerrados para CLOSED |
| START_FAILED | Startup Promise rejeitada já settle: limpar startPending, preservar FAILURE separado; não inventar appClosed/ACK se cleanup não foi comprovado |
| WORK_SETTLED e APP_CLOSED worker | SEND_CLOSED apenas se stopping, startup resolvido e nenhum work; sem prometer cancel SQL |
| CLOSED válido parent | Schema true/0/true confirma closeAck/appClosed e startup resolvido mesmo sem READY após STOP; work local/child close ainda precisam settle |
| CHILD_CLOSED parent | childClosed somente natural+streamsClosed+descendantsEmpty; forced/unknown→UNCERTAIN |
| Parent drenado | VERIFY_FINAL_ORACLE uma vez, após work settled e ACK/close se child foi criado |
| ORACLE_SETTLED | CHECK_CLEANUP mesmo se oracle falhou e primário foi registrado; nunca apagar erro |
| DEADLINE sem drain/ACK/close | UNCERTAIN/RETAIN_OWNED; nenhuma permissão fixture/transient |

`takeCleanupPermission()` é a **única autorização** para os dois callsites de
remoção. Exige authority ainda válida, sem UNCERTAIN, startup resolvido/work settled,
ACK/child natural/streams/descendants se childStarted, oracle settled se fixtureOwned.
Reserva uma vez antes de await: fixture primeiro, transient somente após confirmação
de remoção da fixture; sem fixture/child, caminho offline não exige ACK/oracle
inexistentes. Worker nunca recebe permissão fixture/transient. `performCleanupStep`
consome a reserva, chama assertCurrentOwnership antes de I/O; false/throw invalida
autoridade, registra cleanup failure e retém, sem chamar nenhum remove. Só então
chama a operação enumerada, registra sucesso/evento ou FAILURE cleanup/UNCERTAIN.
Não aceita SQL/endpoint, não chama cleanup após timeout só porque há PID morto.

Binding concreto: `runInstalledCandidate` cria parent control e usa suas ações como
único guard de efeitos; monta CleanupPorts capturando **fixture.cleanup original** e
remoção do transient revalidado. Test offline usa a mesma performCleanupStep com
contadores em vez dessas duas operações. Não há callbacks/ports em ValidatedLaneRequest.
Worker gerado contém a **mesma função pura emitida** createExecutionControl:
inserir sua `Function.prototype.toString` no texto ESM já gerado, com hash registrado
e igualdade ao código admitido test009. Função autocontida (helpers internos,
Object/JSON/Error/AggregateError built-ins), sem imports/closures externas. Não
copiar biblioteca, fixture PG, runtime Nest ou verifier009 ao consumer; somente
esse guard privado de teste compartilhado, não modelo paralelo. Não é novo emissor TS.

Erros ficam em buckets locais primary/cleanup por **presença**. Deduplicar por
Object.is, primary antes de cleanup, Aggregate externo opaco; settle só terminal/
UNCERTAIN, memoriza um único resultado/uma única AggregateError se >1 razão distinta.
Uma razão falsy é devolvida intacta em `{ok:false,reason}`. Nada disso é serializado.
Na leaseAsync009, callback normal devolve resultado **estruturado** (inclusive
falha), e wrapper decide exit depois da liberação; não rejeitar com undefined/false,
pois o canal interno009 usa truthiness. Só se necessário reter a lease, lançar
**Error carrier não falsy** de código fixo/retainLease:true, reconhecido por identidade
no catch do wrapper, sem transportar/agregar causas privadas. Falha de liberação009
é registrada adicionalmente sem substituir a falha da lane nem reagregar o erro
já fechado do child. Uma agregação local por owner/processo, não identidade de erro
atravessando IPC. Logs projetam somente codes/booleans. Falha tardia de cleanup local
é coletada antes de settle, nunca no finally substituindo o primário. Isto não
modifica009 nem reduz o requisito falsy.
Violação de guard, autoridade inválida, cancelamento/deadline e UNCERTAIN registram
uma razão interna de código fixo quando não há razão correspondente; ausência de
Error recebido não permite ok:true. settle antes de terminal é erro de uso do seam,
não finalização precoce; sucesso só depois de cleanup confirmado de todos os owned.

## 4. Handoff Test2, reconstrução e parada

| Oracle offline novo | Arranjo no código real / efeito esperado | AC |
| --- | --- | --- |
| D01-A/B | inspector(bytes A, authority B) rejeita output/metadata/docs/mode divergentes; sem install | 1/3/4/6 |
| D02-foreign | expected do wrapper A + observações marker/root/authority de B ou inode/hash substituído: REJECT, zero ports/acquire | 3/7 |
| D03-replay | worker control IDLE→INIT→INIT/extra key: um START_APP, rejeição seguinte | 1/2/3/6/7 |
| D03-early-stop | STOP antes INIT: zero START_APP; INIT seguinte não abre app | 3/7 |
| D03-pending | INIT→CANCEL→START_SUCCEEDED: WAIT_STARTUP, CLOSE_APP, nenhum READY/cleanup antes de drain | 3/7 |
| D03-no-ack | parent fixtureOwned/childStarted→work settled→child close sem CLOSED→deadline; performCleanupStep com contadores: zero cleanupFixture/removeTransient | 6/7 |
| D03-positive | parent com authority/ACK/close/drain/oracle válidos: fixture exatamente uma vez, depois transient uma vez; ownership false chama zero | 7 |
| D03-falsy | para undefined/null/false/0/'' e objeto compartilhado: primary+cleanup preservados, Object.is/dedupe, settle idempotente e um Aggregate no máximo | 6/7 |

Dev permanece nos runners2+support; Test nos dois testes. E2E mantém Nest/pg/Pool/
pacote instalado **reais**; nenhum mock offline vira G5. AC5 e demais blocos do QA
R2/R4/R5/R7/R8/R10/R12 são herdados sem reinvestigação. Pins/strict/EOPT/skipfalse,
metadados privados e licenças pendentes intactos; G3 exact7/native1 não TSC PASS,
G5 strict0 sem waiver. Pack/install/audit/tgz continuam NOT_RUN/null nesta autoria.

Execuções desta remediação: F1 leitura dirigida QA/base/APIs; F2 hashes/precondições;
F3 patches só destes dois records; F4 reconstrução/readback/hash documental em RAM.
Reconstrução efetiva: `997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1`
(10 overrides,1 campo adicionado;11 blocos de contrato inalterados). Não é hash de
tgz, assinatura/autenticidade externa ou evidência de execução.
Motivo de repetição: três findings reais. A primeira validação documental passou as
precondições, mas falhou ao imprimir a contagem final por variável de path sombreada
(`AttributeError`); correção só do leitor, **falha própria**, não produto ou novo
teste. Sem hunk failure/retrabalho de prompt; nenhum gate/research/runtime repetido. Memória consultada:
**sim**, contexto/FINALs/QA já consultados reutilizados, sem novo lookup ou escrita.
Zero TMP, processo de produto, Pool/socket/HTTP/PG/container/rede: cleanup0 por não
alocação. Autor não fecha findings, status, ledger ou QA. Parar nestes dois records.
