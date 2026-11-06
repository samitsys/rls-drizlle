# Revisão independente — story 007

**Verdict: PASS documental.** AC1–6 atendidos no recorte entregue; sem findings
bloqueadores ou waiver de QA. Lifecycle **InReview → Done**. Este parecer não
aprova 008, implementação integrada, G3/G4/G5, distribuição, suporte ou isolamento.

Revisor: **Quinn (@qa), GPT-6.1 Sol**, execução independente do autor @architect.
Data: **04/11/2026 UTC**. Inputs capturados às **18:51:05Z**, reconferidos às
**18:53:44Z**. Gate: [007-drizzle-rc5-target.yml](gates/007-drizzle-rc5-target.yml).
O `reviewed_revision` desse gate identifica os bytes finais da story, incluindo
as edições de QA; os hashes de entrada abaixo são preservados separadamente.

## Escopo e autoridade

Lidos integralmente: AGENTS atual, README, Constitution, qa-gate, lifecycle,
core-config, story 007, ADRs 0002/0003/0004, arquitetura, compatibilidade, os dois
planos e evidências 007. Consultados relatório e fontes pertinentes 006, hashes
003/006, manifests/configs/exports, runner e dependências efetivas dos gates.
ADR 0005 foi lido **somente para reconhecer a supersessão posterior** notificada
pelo harness/solicitante, não para emitir QA sobre a entrega 008.

Não se reabriu autorização para RC nem se exigiu instalar ORM no core independente.
Somente story 007 e os dois paths QA autorizados receberam escrita. File List foi
completada com os artefatos QA antes do digest final; ACs e Registro do executor
foram preservados. Nenhum agente adicional, install, DB, Docker, probe, pack,
limpeza dos outputs do checkout ou escrita remota foi executado por este revisor.
CodeRabbit indisponível neste diretório sem Git: **não executado**, não clean.
RTK herdado ausente; consultas de memória atual/global não trouxeram contexto útil.

## Snapshot 007 versus política vigente

1. **Entrega 007:** pin `drizzle-orm@1.0.0-rc.5` exato para desenvolvimento e
   integração, não probe-only; prerelease, sem suporte comprovado. G3 então
   **BLOCKED**, exigindo exit 0 estrito integral e demais verificações.
2. **Resultado técnico preservado de 006:** cinco superfícies positivas/mínimas
   continuam exit 1, três TS2307 upstream / zero locais. Install/ci e geração de
   SQL sem DB não equivalem a compatibilidade ou execução SQL.
3. **Decisão posterior 008/ADR 0005:** waiver parcial somente das três tuplas
   exatas path/posição/código/mensagem no pin RC.5; demais verificações G3 PENDING
   e obrigatórias; G4/G5 sem waiver. Não é correção técnica nem PASS. Não se exige
   restaurar BLOCKED como política atual para satisfazer o snapshot da 007.

Os sete documentos atuais não têm todos os hashes finais do autor 007. Cinco
snapshots documentais completos em `inputs-copy/docs/` conferem exatamente com
seus hashes de entrega 007. Seus diffs para o estado atual são apenas pontes e
ajustes de G3 pela supersessão posterior; o corpo do ADR 0004 permanece intacto
sob a nova ponte. AGENTS/README atuais foram lidos e comparados às cópias pré-007:
os hashes finais originais constam da evidência do autor, mas o sandbox 007 não
incluiu cópia integral pós-007 desses dois arquivos raiz. Não se afirma replay
byte a byte desses dois textos finais. A política atual, o registro original de
validação e os limites de preservação foram examinados sem atribuir 008 ao autor.

## Rastreabilidade dos ACs

| AC | Resultado | Evidência e verificação independente |
| --- | --- | --- |
| 1 | Atendido documentalmente | Sete documentos lidos; pin exato, autorização humana, desenvolvimento/integração e prerelease explícitos. Sem range/dist-tag flutuante, autorização automática de outra versão ou suporte presumido. Nest latest estável (12.3.3 observado em 006), Node26.13.0, strict:true/skipLibCheck:false preservados. |
| 2 | Atendido no snapshot 007 | ADR 0004 original conferido por hash/conteúdo; fala humana, alcance, riscos e três TS2307 corretos; G3 BLOCKED era o estado produzido, não correção. Ponte posterior não retroage o waiver. |
| 3 | Atendido | RQB v2, factory e generics correspondem aos bytes públicos/snapshots 006; propostas não aprovadas como API. Exemplos 0.45.4 históricos; corpos dos planos, ADRs 0002/0003 e fontes antigas intactos. |
| 4 | Atendido | 17 arquivos de packages, manifests/lock/configs/exports, 47 arquivos de website e dependências instaladas conferidos. Sem instalação de Drizzle/peers; entrypoint só contratos/erros, sem executor/contexto/bypass exportados. |
| 5 | Atendido com limites explícitos | 68 links locais e oito fences da auditoria original conferidos; própria checagem atual pré-QA: 75 links, oito Markdown, fences balanceadas/sem whitespace final; zero fragmentos nessas oito fontes, sem alegar teste de anchors inexistentes. 89 snapshots e 13 hashes históricos íntegros. Auditorias globais exit 1/concorrência preservadas. |
| 6 | Atendido para a cópia/snapshot executados | Quatro comandos reais exit 0, 179 testes, logs completos e runtime verificados no TMP. Inputs/tooling da cópia intactos. Sem alegar reexecução no checkout ou aprovação integrada; revisão independente e lifecycle registrados. |

## Fontes públicas e falhas técnicas

`006-rc5-fixtures.json`: **81 arquivos + oito respostas públicas = 89 snapshots**.
SHA256 e tamanho UTF-8 de cada conteúdo conferidos independentemente. Foram lidos
`adapted-v2/candidate.d.ts`, `consumer.ts`, `candidate-consumer.ts`, migração
RQB v1→v2 e fontes públicas RC.5 de `node-postgres/driver.ts` e `session.ts`.

- Migração preservada cita RC.5, remoção de RQB v1 dos drivers e `defineRelations`.
- Factory pública aceita config com `client` e `relations`; database/transaction
  recebem `TRelations extends AnyRelations`. `drizzle.mock({ relations })` e
  `TenantDatabase<typeof relations>` são coerentes com as fixtures adaptadas.
- O alias `/relations-v2` resolveu para `/relations` na aquisição 006; URL original,
  destino e bytes estão registrados. Não houve refetch nem identidade presumida
  entre tag mutável, documentação viva e tarball npm.
- Fonte RC já trata BEGIN/rollback; a falha AR-01 antiga não foi atribuída
  automaticamente à RC. Contratos futuros de lease/cleanup ainda exigem testes.
- Metadados canônicos readonly, authorizer anterior à conexão/callback, setter
  LOCAL parametrizado na mesma tx/client, roles segregadas, ausência de bypass
  implícito/cache protegido por suposição e limites de handles/SQL hostil mantidos.

Conferidas **mensagens completas**, código e posições, não apenas contagem, em
`original-root`, `original-minimal`, `original-driver`, `adapted-v2-native` e
`adapted-v2-candidate`:

| Path relativo a node_modules/drizzle-orm | Código | Mensagem |
| --- | --- | --- |
| singlestore/driver.d.ts:8:47 | TS2307 | Cannot find module 'mysql2' or its corresponding type declarations. |
| singlestore/driver.d.ts:9:60 | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| singlestore/session.d.ts:9:79 | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

Os 70 erros 0.45.4 permanecem históricos, não waiver nem “67 bugs corrigidos”.
Nenhuma dessas leituras executou compilador RC ou aprovou inferência integrada.

## Gates reais e logs

Sandbox do autor, ainda disponível na revisão:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/007-docs-219rv8qw`.
Cwd dos comandos: seu subdiretório **`inputs-copy`**, não o checkout.
Janela dos quatro gates: **18:36:44.668447Z–18:36:49.690437Z**.
Execução registrada: Node absoluto **v26.13.0**, darwin/arm64, npm **11.20.0**,
TypeScript **7.0.2**, oxlint **1.91.0**. Runner lido integralmente: subprocessos
sem shell, ambiente allowlist, HOME/TMP/configs próprios, cópia física de tooling,
sem install e com limpeza somente na cópia. Config efetiva strict=true,
skipLibCheck=false, engine-strict=true, ignore-scripts=false.

| Comando | Exit | Bytes stdout integral | SHA256 stdout |
| --- | ---: | ---: | --- |
| npm run lint | 0 | 249 | f3b4e2acef84218f23baa3056428f3bd589dbc886abcc7229188eec304aeb6a8 |
| npm run typecheck | 0 | 154 | 6089761c8e248bc3675db904fa7cb62d70bec4c8388dbf99b1897196623b2e0f |
| npm test | 0 | 13005 | 3d747f07d04e7309875cb0ffcd1bd5b9b24b57aa3c42edb729ad9b2cc2e4f781 |
| npm run build | 0 | 235 | b5554622a9a31bbd7bbe09bda05afc5f433c2f5e325e268fad7a626bba6e472d |

Lidos os quatro `*.stdout.txt` integrais, inclusive as 204 linhas do teste:
**179 pass, zero fail/cancelled/skipped/todo**. Stderr vazio em todos os nove
registros (cinco prechecks e quatro gates), SHA256
`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
Bytes dos logs conferem com stdout/stderr em `gates-full.json` e hashes publicados.
`007-gates.json` guarda **stdoutExcerpt** do teste, não log integral.

Nenhum gate foi reexecutado por este QA. Reutilização restrita à execução histórica
identificada: os **448 inputs da cópia** permanecem idênticos ao manifesto
`064adf4974a79284912ddde31b16733848e18238a91ce677f74042af98fa1bd1`.
Os **691 arquivos de tooling** no checkout e na cópia conferem com o manifesto
`e75e04a4f4229e36ef4baebea55986c156cca8cd9ab6682fbd185c01244d0475`,
e os três symlinks relativos também conferem; o workspace link resolve na cópia.
Dos 32 inputs pertinentes, **30 atuais coincidem**; os dois planos mudaram nas
pontes 008, não nos corpos/seções §3 e unidades U/X lidos pelo validador.
Isso não transforma o run 007 em teste automático dos documentos atuais/008.

Hashes de instrumentação/registros TMP conferidos (instrumentação apenas lida):

| Arquivo no sandbox | SHA256 |
| --- | --- |
| before.json | a4949118a78c32511dd328e69aff35ead1f21bfa7f84d23642a637ce58f4503e |
| run-gates.py | dc40bcc142573a967629e82eb959074ff6b77a788991b645b41daf949d325405 |
| validate-docs.py | b35edc99b35fb136af77dc678bfba03220e5d683b6829d4c56968d29c23206df |
| gates-full.json | 96334f0e332766811a37ec82d14e642ac4e0c653cac401a1a151b7bc79588ffb |
| gate-records.json | f84247d54b5edb7a6d31d5fe414ddd89354e8431eebbbe4d164d405d7fcb0bed |
| documentation-final-tree-audit.json | aeed09589be1ec6565fed314b6e769695ff0146acac4180c9b7315ea0f4e1356 |
| documentation-full.json | 2c061444b7044f8c0a72ff51885badfc7b1093e5425ec095af233543d84a6d9c |
| final-integrity.json | bb6f5fc7ffeef2ace4335ec1bc8e44363b4b9e7f0186ec038d567cbaf8dee6ed |

Limite já declarado pelo autor: logs/mapas completos dependem da retenção do TMP.
O registro inicial de sucesso do validador foi resumido no JSON/transcript; seu
arquivo rolling foi sobrescrito pela auditoria posterior exit 1. Não se apresenta
esse arquivo posterior como raw record da primeira execução exit 0. Arquivar o TMP
antes da remoção pelo sistema é recomendação de retenção, não gate de produto.

## Preservação delimitada e concorrência

Comparação própria read-only com `before.json`, sem Git, em 18:51–18:53 UTC:

| Grupo preexistente | Arquivos | SHA256 agregado da baseline, conferido |
| --- | ---: | --- |
| packages | 17 | 45b221702f7cd31f607b26a348e6a08ea119118aab7da0ae9de3e459aa9a691d |
| website | 47 | 3d6dc43727cf24b7061ed1e0ee4a86c287d0d543f8649e0c761bf6932108618e |
| docs históricos fora do ownership | 420 | f4f8cd79ca65c8345e294d1f52be440eaa87cf0fc1d8e1c6844be9e6067d75e4 |
| framework/config de agentes | 1324 | 69b31fb8d4fec4e1bc4aeed05fd50e9182250aa6c86b1f74e66ca67564cb5c0d |

Algoritmo agregado: SHA256 de registros ordenados por path POSIX relativo,
`path + NUL + sha256(bytes) + newline`, UTF-8; comparação dos mapas, não só totais.
Exclusões originais mantidas: node_modules/outputs/cache, symlinks, `.env/.env.*`;
tooling conferido separadamente. Não foram lidos arquivos `.env`.

**Não há igualdade global atual dos 1.909 protegidos**: 1.908 coincidem. O único
preexistente divergente é `.aiox/sdc/007/state.json`, de
`92f67a21f1c40e0a97df9db0d338cd167e028a92d89a10a6e3faf08f49f7704a`
para `98fb436eb4ee83a82884427a07dc7f61e2dfde28011ae3b1f70147990f3df428`.
Conteúdo atual registra develop passado/review pendente e atualização
**18:49:41.025Z**, posterior à integridade final do autor **18:47:24Z**. É delta de
coordenação, fora dos inputs executáveis e desta escrita QA; identidade do escritor
não demonstrada. Não revertido nem atribuído ao autor 007.

Adições externas observadas: `.aiox/sdc/007/dispatch/review.md`,
`docs/implementation/evidence/007-review-preflight.json`, quatro arquivos
dispatch/state de `.aiox/sdc/008/`, story 008 e ADR 0005. Não são entregáveis do
autor 007 nem objeto de aprovação neste parecer. Os diffs dos sete documentos
primários foram delimitados acima como supersessão posterior, não hash igual.

Os exits globais **1 às 18:44:38Z e 18:46:19Z** do autor foram preservados. O
primeiro raw record tem zero falhas de conteúdo/links e detecta a adição da story
008; a segunda auditoria acrescenta dispatch/state. O exit 0 posterior de
`final-integrity.json` tem escopo delimitado, não saneia esses exits ou a árvore.

Conferidos os 13 hashes individuais históricos listados na evidência 007,
incluindo ADRs 0002/0003, relatório 006 e evidências 003/006. Corpos dos planos
continuam byte a byte iguais à baseline (sem título original):
`899faabc04b2870ee92a098427507f3462729b9ece5f4c25955df41f108fd992` e
`6ad50296b9c91e28a6962f727c94b3a88c23d16bae470a6d02218f14c75745c9`.
Blocos AIOX e seção de segurança do AGENTS também idênticos. Não foi detectada
mudança inexplicada em código, testes, locks, exports, segurança ou fontes históricas.

## Hashes dos inputs da revisão

SHA256 dos bytes, sem normalização. A coluna 007 identifica o registro do autor;
a coluna QA identifica o conteúdo realmente observado, não substitui o original.

| Path | Entrega 007 | Entrada QA atual |
| --- | --- | --- |
| AGENTS.md | 742885352aeec02a409e247e42f27237f039f5262b23a396f3f11c3d8ae59665 | af6c44ec82ca5eda6a105b5563a3195625dbb57e993f24bc821a43bc7653a2a0 |
| README.md | 21d835124b005b043ff3a2cb6b94bd8deaa41fc8fbb86a96e7e00bb9849724a6 | b94ac77c303d071e92f38f162e458e6312b935ae5db77b823d067efb21a50c33 |
| docs/architecture.md | df7a583d89e6a7f19cccd2c951af9bb6fefdbde46a0afe7a9f773ba426aeac25 | a9eafbf0707cd1d037f6a19cadc0d7ace0f07c2a469d8de42ebcaff5a2747eec |
| docs/compatibility.md | 58a15625a0f555bb084fb91b22c54f5a3bb66b902f485f0923d12a29272b1a74 | 48dc53f1c9702cf71cb4206ede3526497ec2d0ee62dd1d9cd472d405a0e32b87 |
| docs/planning/scope-and-sequencing.md | c4f84b82b4f2913b5aa3b19df02c86ffe10d56b227853024a8b6fe7c85d23f88 | e53e17d316b29545386d6bd34c3e85473edbc5cd34cbe2d014f454e337f09f3e |
| docs/planning/verification-strategy.md | 3c80cdb79615dce97f7e57de52d92d53ab761e5c5f1f10e5ddb9209819a63117 | 861d4617741281564bf999a3af2a77e3f22403bd80fa7ab4babcd12009a61fd3 |
| docs/decisions/0004-drizzle-rc5-target.md | 551cb87295a00543a1498726e0f7cf136250059d0da9195160d08ca75cbc3b00 | b95744818e48104c0f70db35922ef29810b1a326d57a3561b0de63b6b9c574ac |
| docs/stories/007-drizzle-rc5-target.md | 90df591cc8dc447440e661acd245d0d5c4b9d03bd0cab9912d8f9d194a6c6bcc | 90df591cc8dc447440e661acd245d0d5c4b9d03bd0cab9912d8f9d194a6c6bcc |

Outros inputs preservados:

| Path | SHA256 na entrada QA |
| --- | --- |
| docs/decisions/0005-g3-known-types-waiver.md | 0c84c95bbf86736a2b94fe19fb404586dae5dfb13c35dd457c44e9e4c3dfea62 |
| docs/implementation/evidence/007-documentation-validation.json | 5c2b6db84f32b2ad1ae40528870e05f4dfdc3b87abedbbf6a07e23147e5f9ee3 |
| docs/implementation/evidence/007-gates.json | b03ec7bf7de2f8567ebec8fe56f29221c424f63ef2092beb4d1033a2b3b569c6 |
| docs/implementation/evidence/006-rc5-fixtures.json | 910a3017130d1b935c9e90ce1bd703815fe7090ee78cbf8d5e74a886e7a516bb |
| docs/implementation/evidence/006-rc5-diagnostics.json | 70b553f23e8a28bbc1b329cce88e4fac6ddd6f581a8a5b7c865f2ced9f0d8427 |
| docs/implementation/evidence/006-rc5-registry.json | a365339f4e338f194c255989c390db3a37dcb93e54f84c3a7c4eaf1695c3f514 |

## Conclusão

Sem finding que impeça o alinhamento documental solicitado. Os limites de TMP,
concorrência e evidência reutilizada estão explícitos, sem falsear exits. O PASS
encerra **somente a 007**. G3 segue a política atual do ADR 0005, sem aprovação
integral por extensão; G4/G5 continuam sem waiver e exigem provas próprias.

Reprodução do digest final, da raiz: `shasum -a 256 docs/stories/007-drizzle-rc5-target.md`.
O resultado deve ser o `reviewed_revision` do gate, retirando apenas o prefixo
`sha256:`. Não há digest autorreferente dentro da própria story.

## Verificação final dos artefatos QA

Checagens próprias read-only, Python inline: a primeira terminou **exit 1** porque
o verificador de tabelas comparou a coluna **Entrega 007** de arquitetura com o
arquivo atual supersedido, em vez da coluna/seleção de inputs atuais. É erro da
checagem QA, não drift descoberto no produto; não houve ajuste desses inputs para
obter sucesso. Corrigida somente a seleção na instrumentação transitória, a segunda
terminou **exit 0 às 18:58:23Z**: seis hashes da tabela de outros inputs conferem,
sete documentos de política permanecem iguais à entrada QA, nove Markdown/76 links
locais/fences/whitespace conferem e YAML foi parseado com PyYAML 6.0.3 já disponível.

Removendo em memória apenas Status, linha 1.1.1, dois paths QA da File List e QA
Results adicionados por esta execução, recupera-se exatamente o hash de entrada
`90df591cc8dc447440e661acd245d0d5c4b9d03bd0cab9912d8f9d194a6c6bcc`.
Isso confirma a preservação dos ACs, Registro do executor e demais seções.
SHA256 final da story, igual ao gate:
`2bcac39c05641b634da8b03ebf258798f66c4daf5d754bebb38ca2953fb61f22`.
