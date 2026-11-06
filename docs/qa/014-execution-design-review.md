# QA014 — Contratos de execução do candidato local

**FINDINGS_CONSOLIDATED — 05/11/2026.** Revisão independente do primeiro desenho
dos cinco targets Dev3/Test2, não revisão da implementação, QA-D, G5 ou suporte.
Três findings de contrato: dois HIGH e um MEDIUM. Nenhum foi corrigido ou fechado.
Coordenador deve repassar o lote ao Architect; não há pedido de novo aceite humano.

## Origem e recorte

- Frente já despachada: `local-candidate-execution-contract-review`.
- Desenho: `docs/implementation/014-local-candidate-execution-design.md`, SHA-256
  `9f4bab4055d3e31f30d528798ed68f641440764710c02e8c8c52ccf36357d6b4`, 511 linhas.
- JSON correspondente: `docs/implementation/evidence/014-local-candidate-execution-design.json`,
  SHA-256 `4297f243d7a377f7b2f0cf79a44dac8ea940d2072aeb573cd61f56891735161d`.
- Story014 atual **InProgress**,012/013 Done conforme despacho/adendo vigente.
  Draft/NO_GO/HTTP pendente nos records antigos são observações históricas, não findings.
- Lidos AC1–7, File List/adendo, arquitetura§8, plano§§4–6, verification-strategy e
  ADR0006/7/8. Consultadas apenas as interfaces009/010/CLI necessárias ao novo desenho.
  Não reaberta a investigação de core/ORM, fixtures antigas, DI, HTTP ou SQL.
- Templates: usados os bytes `candidates[].sourceUtf8` do FINAL imutável, não paths WIP.
  Os11 hashes de bytes conferem; mains Nest/exemplo são byte-idênticos;23 directives
  continuam presentes. Não foram executados tipos ou oracles desses templates.
- Evidence JSON desta revisão: [014-execution-design-review.json](evidence/014-execution-design-review.json).

## Findings acionáveis

### F014-DESIGN-01 — HIGH — Contexto puro não permite atestar TAR contra o build

**Local:** desenho§2:49–58,§3:119–163; JSON
`runnerContract.supportIo.inspectCandidateArchive`, `artifactAndInstallRules[1]`,
`candidateIdentityContract`. **AC1/3/4/6.**

`inspectCandidateArchive(bytes, context)` recebe somente
`{inputsSha256, buildReceiptSha256, npmPackRecord}`. Entretanto deve conferir o
conjunto **e bytes** de `dist` contra o build real e metadata/documentos anunciados.
Dois hashes não disponibilizam o conteúdo dos inputs nem `receipt.files`.
Lista/tamanhos/integrity do pack podem conferir o próprio archive, não a igualdade
com aquele build. Gerar `CandidateIdentity.files` do TAR e depois comparar o TAR
com essa lista seria circular.

O original `verifyReceipt` **devolve** o recibo após conferir inputs/outputs
(`compile-checked.mjs:308–322`); `receipt.files` nasce da verificação de outputs
(:256–261). O wrapper tem essa autoridade, mas o contrato não a transfere ao
inspector puro. Tampouco define os bytes/manifest esperados para package.json e
documentos fora de `dist`. Não é possível reconstruí-los de um digest, usar estado
global ou inferir a equivalência a partir de `npm list`.

**Impacto:** falta a prova não circular contra conteúdo stale/alterado ou manifesto
divergente; a cadeia de identidade das lanes depende desse resultado.

**Delta suficiente / critério de correção:** fechar o payload do contexto com o
inventário de outputs realmente verificado e a evidência dos inputs/metadata/docs
anunciados, sua vinculação aos hashes/recibo e quem o produz/verifica sob a lease.
Prever reutilização do artefato/record sem transformar o próprio archive em autoridade.
Test014 deve poder fornecer bytes válidos e autoridade de build distinta para provar
que alteração/extra/missing/metadata divergente é recusada antes de install. Não se
exige nova API pública, verificador009 ou pipeline de build.

### F014-DESIGN-02 — HIGH — Ownership do run-dir não tem handoff de autoridade fechado

**Local:** desenho§2:49–65,85–115;§8:425–444; JSON
`runnerContract.supportIo.validateLaneRequest`, `runnerContract.entryArgv`,
`stateMachine.resourceRegistry`/`safeRemoval`. **AC3/7.**

O wrapper cria o diretório e deve conservar dev/inode/marcador exclusivo. O entry
recebe somente autorização booleana/mode/runDir/artifactPath. Não está definido como
obtém os **valores esperados**, independentes do diretório recebido, nem como vincula
o marcador ao wrapper/lease e àquela invocação. `runId`32hex do IPC também não tem
derivação/vínculo definido com esse handoff. Ler marcador e stat do próprio path e
compará-los entre si demonstra consistência local, não criação pelo wrapper.

**Impacto:** Dev precisa inventar o boundary de adoção antes de install/spawn e,
principalmente, antes de remoção de transient. Realpath/prefixo/flag não provam
ownership. É lacuna de desenho; não se afirma exploração ou cleanup incorreto em
código ainda não implementado, nem se exige sandbox contra atacante local arbitrário.

**Delta suficiente / critério de correção:** especificar criação e autoridade do
descritor, campos esperados, transporte/lookup confiável compatível com o supervisor
original e checks antes de efeitos/remoção; vincular runId e resultado à invocação.
Valores lidos exclusivamente do alvo ou um token legível isolado não bastam.
Definir comportamento fechado para marker ausente/forjado/divergente, substituição
de dev/inode e diretório de outro run: zero adoção/remoção desses recursos. Preservar
argv sem endpoint/env/SQL/PID do caller, sem novo supervisor ou edição009.

### F014-DESIGN-03 — MEDIUM — Handoff Test2 não alcança os negativos offline exigidos

**Local:** desenho§2:43–59;§9:465–473; JSON `implementationOwnership[2–4]`,
`runnerContract.supportIo`, `offlineNegativeVectors[7–10]`. **AC1/2/3/6/7.**

Com os três exports/input contracts anunciados, o Test consegue inspecionar TAR e
validar request. Não consegue fornecer mensagem/estado/startup pendente/sinal/falha
de cleanup ao código real de protocolo/lifecycle: `runInstalledCandidate(request)`
deriva I/O localmente e o request fechado proíbe callbacks/config extras.
Não há seam privado por instância ou função pura compartilhada especificada.

Assim, os casos INIT/replay/STOP-before-INIT, START_PENDING+cancel, falsy primário+
cleanup e deadline/ACK ausente **não chamando fixture.cleanup** não são alcançáveis
offline por esses contratos. Um modelo escrito só no teste não valida o guard usado
em runtime; patch global de I/O adicionaria estado/coordenação não definidos.

**Impacto:** Dev3 e Test2 não podem congelar independentemente testes executáveis
dessas condições críticas mantendo a proibição de PG/install/pack no unit gate.

**Delta suficiente / critério de correção:** congelar nos mesmos targets um seam
privado mínimo de protocolo/estado/decisões de cleanup, usado pelo runtime real e
acessível ao Test, ou injeção local por instância de I/O de teste. Especificar inputs,
outputs/ações observáveis e binding aos guards reais; sem estado global e sem aceitar
endpoint/SQL arbitrário no entry. Os vetores devem atingir essa lógica sem recursos
reais; E2E continua usando Pool/Nest/pacote instalado reais, nunca app/tx fake.

## Matriz da revisão focal

| Contrato | Resultado delimitado |
| --- | --- |
| TAR × build/input anunciado; CandidateIdentity | Lacuna F014-DESIGN-01; hashes/lista do pack não suprem autoridade ausente |
| TAR bounded/USTAR, UTF8/checksum/traversal/links/PAX/exports/bin | Requisitos fail-closed definidos; formato fora do subset dá STOP. Não provada compatibilidade do pack real |
| Argv estrito, sem endpoint/SQL/env/PID externos | Definido; ownership do run-dir separado em F014-DESIGN-02 |
| Instalação externa, npm install+ci normais, engines/pins | Definido; sem workspace/source links ou waiver consumer |
| Strict0/EOPT/23 negativos e restauração | Definido; códigos previstos não são diagnósticos observados; QA confere raw futuro |
| Endpoint parent-owned e INIT | Seis campos reais compatíveis com sourceUtf8; admin/DDL não atravessam IPC |
| IPC version/run/sequence/schema/order, READY/STOP/drain | Executável conceitualmente; teste dos guards reais requer F014-DESIGN-03 |
| Probe suites + HTTP + oracle | Públicos instalados reais, pools dedicados/PIDs/barreira; não confundem HTTP abort com SQL cancel |
| Supervisor009/grupo/lease/env | Reúso compatível: supervisor herda env/stdio; wrapper recusa env inseguro, não inventa hooks. Nenhum novo supervisor |
| UNCERTAIN/cleanup/falsy | Política correta: sem drain/ACK/close não chama PG cleanup; primário+cleanup preservados por presença/identidade, incluindo falsy. Prova offline falta conforme F014-DESIGN-03 |
| CLI/bin/./cli condicional | Compatível com CLI atual; env privado só do child doctor. Cópia condicional src/cli na fixture009 já divulgada, sem remover verificações |
| Mesmo tgz em core/Nest/CLI/exemplo/docs | Exigência preservada; chain-of-custody depende de F014-DESIGN-01/02; nenhuma lane executada |
| Supply chain/G3/G5/metadados | Separação correta: audit futuro por grafo, pendências não aceitas; exact7/native1 não TSC PASS; G5 zero; privado/UNLICENSED, sem release |

## Evidência reutilizada, não ampliada

- FINAL11: `fe84b369…705524e`; manifest `11fa2ca7…2b1d47b`.
- Review estático `55b75c78…91de8e6` cobre os templates, **não** os cinco novos targets
  nem o novo protocolo/runners. Não foi repetida sua revisão completa.
- QA-C012 `907c78a0…ecc2ccf`, suite530 `a7e4430f…be3864f` e SQL011
  `69888c85…fd72a4`: identidades SHA-256 conferidas, resultados reutilizados como
  evidência histórica delimitada. Zero nova prova ou transferência para G5.
- Memória consultada: **sim** — briefing/handoff-list/query no escopo explícito
  Nortrez/rls-drizzle; continuidade e limites G3/G5 reutilizados do despacho/FINALs.
  Handoff de sessão ativa não consumido; nenhuma observação de trabalho alheio/polling.

## Execuções, limites e parada

1. Skill QA + leituras normativas/Git status: enquadrar revisão independente.
2. MCP memória read-only: reaproveitar contexto, sem escrita durável/claim de handoff.
3. Leituras de desenho/JSON/AC/fontes e Python stdlib de hashes/UTF8: confrontar
   contratos com autoridades reais. Nenhum JS/npm/TSC/build/test/rede/DB executado.
4. Correção de coleta textual: primeiro seletor usou chave de target incorreta e
   imprimiu diffs extensos; coleta focada em `targetPath` corrigiu a apresentação.
   Outra projeção de referência incluiu subobjeto grande; hashes foram recuperados
   do RAW já salvo pelo harness, sem repetir gates. **Falhas próprias de coleta**,
   não findings de produto ou retrabalho de prompt. Tentativa de leitura do path
   inexistente `checked-receipt.mjs` foi substituída por descoberta da API real;
   `RTK.md` herdado ausente é limitação conhecida, sem instruções presumidas.
5. Patch somente destes dois records + validação documental/readback: entregar lote.

**Cleanup0 por não alocação:** nenhum TMP de fixture, child de produto, Pool,
socket, HTTP, DB, container ou rede criado. Apenas processos finitos de leitura/hash;
logs gerenciados automaticamente pelo harness não são recursos de teste criados
por este QA. Nenhum recurso/lease/output WIP de outro executor inspecionado.

**Não executado:** gates, pack/install/ci/audit, runtime, tipos dos consumers, SQL/HTTP
ou G5. Código dos cinco targets não revisado nem produzido nesta frente. Nenhuma
alteração de story/ledger/plano/design/source ou transição Done. Critério de parada
atingido: três findings consolidados nos dois records; correção cabe ao Architect
via coordenador. Uma próxima revisão só se justifica pelo delta desses contratos.
