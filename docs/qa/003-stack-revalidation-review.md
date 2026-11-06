# Story 003 — Revisão QA preliminar independente

Data: **04/11/2026 UTC**. Revisor: **@qa / Quinn, GPT-6.1 Sol**.
Escopo: investigação U01 da story 003, não implementada por este revisor.

**Resultado preliminar:** evidência consistente de investigação executada e de
reprodução de **STACK-B1 / G3 BLOCKED**, com uma ressalva documental de baixa
severidade. **Sem verdict de gate, PASS, FAIL, Done ou alteração de lifecycle.**
Os quatro gates raiz permanecem pendentes de evidência do coordenador/fan-in.
G3/G4/G5, segurança RLS e suporte da biblioteca **não estão aprovados**.

## Findings e pendências

### DOC-003-01 — low — Ambiente observado tem uma chave adicional

- Fonte: `docs/implementation/evidence/003-stack-commands.jsonl`, S01-runtime,
  `JSON.parse(stdout).env`, versus `S01.env` e `003-stack-fixtures.json.env`.
- O ambiente observado contém `__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47`, ausente
  da allowlist declarada. Todas as chaves declaradas coincidem; esta é a única
  diferença. O relatório (§1, linhas 30–36) deve distinguir ambiente **fornecido
  ao subprocesso** de ambiente **observado pelo runtime**.
- Ação: anotar essa diferença e seu limite de interpretação; não afirmar igualdade
  exata dos dois ambientes. O registro já preserva a diferença, portanto não é
  necessário substituir evidências históricas nem repetir installs por este motivo.
- Não foi encontrada variável de credencial, DB ou override Node entre essas
  diferenças. A origem da chave não foi demonstrada nesta revisão; não se presume
  contaminação por config npm nem impacto nos diagnósticos a partir dela.

### PEND-003-01 — Evidência de regressão raiz aguardando fan-in

`npm run lint`, `npm run typecheck`, `npm test` e `npm run build` não foram
executados por este QA nem atribuídos à story como verdes. Receber comandos,
runtime Node 26.13.0, exits e resultados do coordenador antes de decisão final.
É pendência deliberada de coordenação, não falha fabricada de compilação upstream.

Não foram identificados findings high no recorte documental/evidencial examinado.
O exit 1 esperado do compilador **não constitui, sozinho, motivo de FAIL da
investigação**, conforme AC6 da story e ADR 0003 §3.

## Base de revisão e limites operacionais

Lidos `AGENTS.md`, `README.md`, `.aiox-core/constitution.md`,
`.aiox-core/development/tasks/qa-gate.md`, a story 003, ADR 0003 integral,
relatório e todos os cinco arquivos de evidência abaixo. A tarefa qa-gate foi
usada como referência de critérios/autoridade; **a fase formal de gate e suas
transições não foram executadas**, conforme o escopo preliminar solicitado.

As verificações foram programas Python inline escritos pelo revisor, somente de
leitura: parsing JSON/JSONL, SHA-256, comparação byte a byte, reanálise de logs,
leitura de arquivos explicitamente inventariados no sandbox e GETs ao registry.
Foram lidos como dados os cinco scripts preservados (`probe.mjs`, `registry.mjs`,
`resolve.mjs`, `audit.mjs`, `augment.mjs`); **nenhum deles foi executado**.
S20 e seu texto `PASS_REPRODUCTION_ONLY_G3_BLOCKED` não foram aceitos como oracle
independente nem como compilação bem-sucedida: as comparações foram refeitas.

Não houve instalação, compilação, build/test, limpeza, DB, Docker, escrita remota,
leitura de `.env`, alteração de sandbox, implementação, dependências ou outras
stories. Nenhum agente foi criado. `/Users/satanare/RTK.md` está ausente.
O ambiente informa ausência de Git; CodeRabbit não foi executado e a configuração
canônica consultada não declara `coderabbit_integration.enabled`. Não há alegação
de análise CodeRabbit limpa. A consulta de memória não trouxe hits pertinentes.

## O que foi conferido

### AC1 — Registry e versões

- S03 contém respostas HTTP 200, URLs oficiais, UTC, headers, dist-tags, versões
  estáveis e manifests completos das 12 seleções. Seu stdout, parseado, coincide
  com `003-stack-registry.json`. S03 terminou antes do início de S04-install.
- Cada `latest` é estável e igual à maior versão estável da lista registrada,
  ao pin exato do manifest e à versão do lock. A integridade direta do lock é
  igual à `dist.integrity` registrada. Engines, peers, optional peers e exports
  estão preservados quando declarados; ausência não foi convertida em suporte.
- Contrachecagem própria: GET
  `https://registry.npmjs.org/<encodeURIComponent(packageName)>`, via Python
  `urllib.request` com `ProxyHandler({})`, sem npm, instalação ou credenciais.
  Entre **17:37:08.488856Z e 17:37:13.103650Z**, as 12 respostas foram HTTP 200.
  `latest`/maior estável e os campos `version`, `engines`, `peerDependencies`,
  `peerDependenciesMeta`, `exports` e `dist` coincidiram com os snapshots.
- Confirmadas: Nest common/core/testing/platform-express `12.3.3`, Drizzle
  `0.45.4`, pg/types-pg `8.23.1`, TS `7.0.2`, Node types `26.6.6`, Express types
  `5.0.6`, reflect-metadata `0.2.2`, rxjs `7.8.2`. Kit não é necessário ao probe.

### AC2–3 — Sandbox e instalação normal estrita

- S01 registra Node absoluto `v26.13.0`, `darwin/arm64`; S02 npm `11.20.0` e S06
  TS `7.0.2`. O launcher `env -i` está documentado integralmente; scripts usam
  objeto literal de ambiente e `shell:false`, não spread do ambiente do agente.
- HOME/cache/tmp e configs npm apontam ao sandbox exclusivo no TMP aprovado.
  Os dois configs vazios distintos têm o SHA-256 esperado. Conferida sua presença
  e a ausência controlada de `.npmrc`, `home/.npmrc` e `.env` no sandbox, sem abrir
  arquivos pessoais. Ressalva sobre ambiente observado: DOC-003-01 acima.
- S04/S05 preservam executável/argv integrais, UTC, cwd, env, signal/error e
  stdout/stderr. Ambos têm exit 0 e 125 pacotes, `--engine-strict`,
  `--ignore-scripts=false`, `--foreground-scripts`, sem engine relaxado ou force.
  S07 confirma `engine-strict:true`, `ignore-scripts:false`,
  `legacy-peer-deps:false`, `force:false` e configs próprios.
- As três cópias do lock são byte a byte idênticas, SHA-256
  `ca71ca8359bdd2bd2f43c8bb87f1f6d15eb3a3485329988f6135fce685ee2a00`.
  Lidos independentemente os 125 manifests instalados inventariados em S20:
  versões estáveis, zero `preinstall/install/postinstall`. Scripts estavam
  habilitados; não se alegou execução de scripts inexistentes. Não se encontrou
  driver de outro banco ou Prisma no inventário. Aviso de upgrade npm foi mantido.

### AC4–5 — Fixtures, configuração, imports e diagnósticos

- Os **31 snapshots** e **15 artefatos instalados selecionados** têm bytes e
  SHA-256 corretos, coincidentes também com os arquivos atuais explicitamente
  inventariados no sandbox. As oito cópias históricas coincidem integralmente
  com suas fontes e hashes, inclusive a candidata final access + metadata.
- Os 20 índices de comandos coincidem com o JSONL em todos os metadados; os
  40 hashes de stdout/stderr conferem. Todos têm `signal:null` e `error:null`.
  Não foram encontrados sinais registrados de timeout/truncamento. Isso verifica
  consistência dos registros, não autenticação criptográfica de sua autoria.
- S10 comprova `strict:true`, `skipLibCheck:false`, NodeNext, ES2022, `noEmit`,
  decorators e metadata. As nove configs de compilação somente estendem a base
  e selecionam fixtures; sem paths, exclusões ou substituições de bibliotecas.
- S09 coincide com o export map instalado: `drizzle-orm`, `node-postgres`,
  `node-postgres/driver` e `pg-core` são exports públicos. Os grafos completos
  contêm os tipos resolvidos sob o sandbox, sem source/dist da biblioteca local.
  A cadeia driver → cache → barrel raiz → column-builder → outros dialects é
  sustentada pelas declarações preservadas e pelos grafos, não só pelo relatório.
- Reparseados **todos** os diagnósticos brutos, incluindo continuations multiline,
  paths, posições, códigos e origem, e comparados integralmente ao JSON
  estruturado. Conferidos os nove grafos `--listFiles` e ausência de erros globais.
  Nenhum diagnóstico foi removido para obter exit verde.

| Probe | Exit registrado | Upstream / locais | Arquivos no grafo |
| --- | ---: | ---: | ---: |
| S11 mínimo | 1 | 70 / 0 | 501 |
| S12 driver público | 1 | 70 / 0 | 500 |
| S13 Nest isolado | 0 | 0 / 0 | 727 |
| S14 consumidor nativo | 1 | 70 / 0 | 501 |
| S15 candidata | 1 | 70 / 0 | 973 |
| S16 negativo nativo | 1 | 70 / 6 | 501 |
| S17 metadata readonly | 1 | 70 / 1 | 973 |
| S18 nove negativos candidatos | 1 | 70 / 9 | 973 |
| S19 import inválido | 1 | 0 / 1 | 193 |

- Histograma upstream confirmado: TS2307 ×11, TS2344 ×18, TS2416 ×1,
  TS2420 ×5, TS2515 ×33, TS2559 ×2. S11/S12/S14/S15 coincidem com a baseline
  **inclusive mensagens multiline**, não apenas contagem. Nos negativos S16–18
  o mesmo conjunto upstream permanece intacto. O log histórico S35 tem hash
  `d9a02e731e42899acbff61d883d976f6d112170fd98c4666309f6a2887e1f4b2`.
- Confirmados TS2420 em `pg-core/query-builders/query.d.ts:23:22` e TS2559 em
  `pg-core/roles.d.ts:7:22`: o blocker não se resume a peers de outros bancos.
- As cópias negativas diferem somente pela remoção das directives previstas.
  S16 rejeita inserts, acesso inexistente e resultados incompatíveis; S17 produz
  TS2540 na mutação da metadata; S18 rejeita as nove chamadas propostas; S19
  produz somente TS2307 local no export deliberadamente inexistente. Zero TS2578.
  Inspeção das fixtures não encontrou `any`, casts ou directives ignore/nocheck
  escondendo erros. A proposta `.d.ts` permanece compile-only, não shim upstream.

### AC6 — Conclusão e preservação

- O relatório distingue install/ci bem-sucedidos, compile integral falho,
  controles negativos eficazes e investigação concluível com blocker residual.
  S20 exit 0 não foi usado para trocar o exit 1 dos compiladores.
- Nest isolado é somente compilação. API candidata, lifetime de tx/builder,
  autorização, RLS, runtime integrado e consumidor instalado não são aprovados.
- Comparações before/after dos cinco manifests/locks e três documentos históricos
  foram recalculadas e são internamente idênticas na janela registrada. Os atuais
  root manifest/lock, website manifest/lock e três históricos continuam iguais.
  O manifest atual `packages/tenancy/package.json` **difere** do hash do probe
  (atual `f9c7a581e0e220f26d4e88ee903745d6a5fe42fa12b698cfd40f2479041293c7`).
  Isso não invalida a comparação temporal nem prova alteração por 003: há workers
  ativos e o relatório limita expressamente sua garantia à janela do probe.
  Não foi investigado ou revisado aqui o conteúdo de outras entregas.

## Revisão identificada por conteúdo

Sem Git, os seguintes SHA-256 identificam o material efetivamente revisado:

| Arquivo | SHA-256 |
| --- | --- |
| `docs/stories/003-stack-revalidation.md` | `2cb3202a737a62a8f0427fe14c54fe42dccaf3ea8ae10e20cfae82aa64587a30` |
| `docs/implementation/003-stack-revalidation.md` | `1425b77841ea62485c7ee0c0d686091e3b643693628dc539ca17dfa8c2c603d2` |
| `docs/decisions/0003-independent-verification-wave.md` | `c1bb008924699e1db88dd065994d8e0935b5a322ffeec8bebb01c822531ac3a9` |
| `003-stack-registry.json` | `6be7358bbf782592dafa26c6ce1e23fc61b0088dc2e4a662f161f42ad6824560` |
| `003-stack-fixtures.json` | `f7f661df7b18dc76ea9b6320ce6fdf3d5b0311dc413d55bb9f24b934de995ef5` |
| `003-stack-commands.jsonl` | `6b2d556b76b9eff67b8b9da0e2372c5e57b019e4e88ab0f1d6de066d9577de40` |
| `003-stack-diagnostics.json` | `45d023dc4bcad3716e4c0ea004b703e74346d2dadf703ce765fc1c449014ab6c` |
| `003-stack-preservation.json` | `77fb944ae8692593e7d974d7dc81b82c5fd1f19d25ed15ffa91ae95d6cf6502f` |

Os cinco nomes abreviados acima estão em `docs/implementation/evidence/`.
Se os inputs forem alterados após este parecer, reavaliar as diferenças antes do
gate final. **Único arquivo escrito por esta revisão: este parecer preliminar.**

## Complemento — resolução documental de DOC-003-01

Conferido em 04/11/2026, após a revisão preliminar acima: o executor corrigiu o
§1 de `docs/implementation/003-stack-revalidation.md` e documentou a distinção
na story 003. Agora separa explicitamente ambiente **fornecido** e **observado**,
registra a única chave adicional `__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47` e não
presume sua origem ou impacto. **DOC-003-01 resolvido documentalmente**; não há
necessidade de alterar snapshots ou repetir probes para esta ressalva.

Os hashes dos cinco arquivos de evidência foram reconferidos contra a tabela
original deste parecer: todos permanecem idênticos. O parecer anterior e sua
identificação histórica foram preservados; os hashes dos documentos corrigidos,
que substituem somente as respectivas revisões documentais da tabela anterior, são:

- Story 003: `a8845f53ff6e0b563d656e79d3f62e954869a199a0788d24a51c22fd8a255fce`.
- Relatório 003: `13560daa80805d4df75541f3d16d0cc15d3e7004c274cf59fc7f8f8db213b9ae`.

Somente reavaliação documental: **sem gate ou transição de lifecycle**. Gates raiz
continuam pendentes do fan-in; G3 permanece bloqueado e G4/G5 não aprovados.

## Conclusão final após fan-in — 04/11/2026

**Gate PASS da investigação 003; Status InReview → Done.** DOC-003-01 resolvido,
AC1–6 atendidos no recorte diagnóstico. O fan-in raiz posterior foi auditado:
quatro gates sequenciais exit0, 170 pass/zero falhas/cancelados/skips/todo,
17 hashes de inputs atuais e 13 paths protegidos conferidos. QA não repetiu os
gates nem reexecutou install/ci ou scripts históricos. A pendência preliminar
PEND-003-01 está encerrada por essa evidência, não por presunção.

O histórico preliminar acima permanece intacto. Evidência final em
`docs/qa/003-stack-revalidation-verification.md`; gate e digest da story final em
`docs/qa/gates/003-stack-revalidation.yml`. Os cinco arquivos originais e seus
20 comandos continuam com hashes idênticos. Compiles principais mantêm exit1 e
70 upstream/zero locais: **G3/STACK-B1 BLOCKED**, G4/G5/suporte e story 004 não
aprovados. Nenhuma dependência de cleanup ou lane Docker 004 foi introduzida.
