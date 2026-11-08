# QA independente — reconciliação documental de 07/11/2026

**Veredito: PASS documental. Findings: nenhum.** Uma execução independente do
autor/coordenador, sem subagentes. Este parecer aceita somente a manutenção
documental solicitada em “execute o4”; não constitui nova aprovação do produto,
transição de story, integração de frentes ou autorização de merge/publicação.

Workdir: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x01-cli`.
HEAD observado: `cf8d84852bbb6355b2049d9a3b0c37747d123809`, igual à baseline informada.
Única escrita desta revisão: este novo parecer. Ledger, documentos revisados,
origem, dependências, código e evidências foram consumidos somente em leitura.

## 1. Quatro referências006 correntes

| Origem corrente | Destino relativo ao documento | Resultado |
| --- | --- | --- |
| `docs/architecture.md:382` | `implementation/006-evidence-index.md#fixtures` | PASS |
| `docs/compatibility.md:243` | `implementation/006-evidence-index.md#registry` | PASS |
| `docs/compatibility.md:244` | `implementation/006-evidence-index.md#fixtures` | PASS |
| `docs/compatibility.md:245` | `implementation/006-evidence-index.md#diagnosticos` | PASS |

Os headings `Registry`, `Fixtures` e `Diagnosticos` existem no índice. Os novos
destinos são versionáveis pela política Git atual, não ignorados; ainda não foram
adicionados ao index nem commitados. Não confundir versionável com já publicado.

Os destinos secundários do índice existem, inclusive os anchors Unicode reais
do relatório histórico `docs/implementation/006-drizzle-rc5-validation.md`:

- `#2-registry-e-pins`;
- `#3-fontes-originais-mudança-documentada-e-correções-próprias`;
- `#4-diagnósticos-e-grafo-versus-003`.

Também resolve o link ao parecer `docs/qa/006-drizzle-rc5-validation-review.md`.
Relatório e parecer006 continuam byte-idênticos a HEAD; SHA256 do relatório:
`e6bc321199f2b4cacf418fc1cfc58e684b8a9e54aaab77a59e1587998fdb555d`.
A conferência estática dos links locais dos 13 documentos correntes do escopo
encontrou **201 referências resolvíveis, zero destino/anchor inválido**. Inclui
links de diretório válidos; não inclui reinterpretação dos links do `.snapshot`.

### Proveniência dos brutos

Retentor conferido somente em leitura:
`/Users/satanare/dev/rls-drizzle/docs/implementation/evidence/`.
Os três hashes calculados coincidem simultaneamente com o índice e com
`sourceDigests` do original
`/Users/satanare/dev/rls-drizzle/docs/qa/evidence/006-independent-verification.json`.
SHA256 desse auditor original:
`83b4e14dfb1a84a92ad3cb71b07ca7f4493503818703e495c3333c1a047b1076`.

| Original | Bytes | SHA256 conferido |
| --- | ---: | --- |
| `006-rc5-registry.json` | 436102 | `a365339f4e338f194c255989c390db3a37dcb93e54f84c3a7c4eaf1695c3f514` |
| `006-rc5-fixtures.json` | 7139038 | `910a3017130d1b935c9e90ce1bd703815fe7090ee78cbf8d5e74a886e7a516bb` |
| `006-rc5-diagnostics.json` | 6913879 | `70b553f23e8a28bbc1b329cce88e4fac6ddd6f581a8a5b7c865f2ced9f0d8427` |

São 14489019 bytes, ignorados na origem e ausentes nesta worktree. Isso não é
finding novo: o índice e os dois documentos correntes explicitam que oferecem
proveniência/resumo portátil, **não os JSONs integrais**. Não houve cópia,
truncamento, geração substituta, consulta registry, nova execução006 ou publicação
de respostas/headers HTTP. Links históricos a brutos em snapshots/ADRs não foram
tratados como parte das quatro correções correntes nem como downloads portáteis.

## 2. Identidades, alias e preservação da story

- Frente principal:018/Nest privado e019/Observe estão Done, apenas na origem.
  Nenhum desses arquivos foi importado nesta worktree.
- CLI X01: canônica **021**, `story_id: "021"`, status **Done** preservado.
  Não há outra story021 na origem; nenhuma duplicação de `story_id` ativo foi
  encontrada em cada uma das duas árvores examinadas.
- `docs/stories/019-cli-expansion-x01.md` é alias fino, sem frontmatter ativo nem
  campo `story_id`. Seus links à canônica e ao arquivo literal resolvem.
- Story020 mantém `story_id: "020"`, Done e `depends_on: ["021"]`.
  A dependência aponta para CLI, não para019/Observe.
- `docs/stories/README.md` distingue localização/frente/estado. Os nomes018/019
  ausentes na worktree aparecem como código, não links falsos para arquivos locais.
- Stories001–017 foram comparadas entre worktree e origem: bytes iguais.

O literal `docs/implementation/history/019-cli-expansion-x01.story.md.snapshot`
tem SHA256
`9bd054992ecb7d13caf64f888b4fd02228d5968c597888cf090ce07d208509b7`, também igual ao
hash da story019/CLI anterior registrado no manifesto QA020 R2. Comparação exata:
retirando da canônica a nota de reconciliação adicionada, restam somente as duas
substituições autorizadas de ID: frontmatter019→021 e título019→021. Todo o resto,
inclusive Done, ACs, checklists, resultados e narrativa histórica, foi preservado.
O arquivo literal não é uma story Markdown ativa; seus links relativos históricos
não foram retargeted.

SHA256 atual da story019/Observe da origem:
`fb0d92269b5fef922cd7f6da75432be57c7638c2606f703b26ebb2e2b8397c8a`, igual ao
informado no despacho.018/Nest permanece Done e não foi escrita por esta revisão.

README, arquitetura, compatibilidade, planejamento e guias de entrega qualificam
a antiga019 como CLI X01. O índice de identidades explica os IDs legados em QA,
closures e frentes `x01-*` do ledger. O novo bloco `documentationMaintenance`
registra a manutenção separadamente, sem converter registros históricos para021.
Não foi exigido find/replace de IDs antigos em provas imutáveis.

**Não houve merge nem validação do candidato composto** com018/Nest e019/Observe.
Tal integração e seus testes continuam separados e não autorizados por este pedido.

## 3. Código e evidências preservados

Os **38 paths** do `freeze-before.json` QA020 R2 coincidem com seus hashes.
O agregado foi reconstruído do JSON compacto da lista `files` e permanece:
`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.
Também coincidem35 fontes runtime,11 provas de reutilização source e quatro
controles de manifests/lock/Drizzle. Recorte estático de138 paths de código,
testes, fixtures e configurações do `repositoryBefore`: nenhuma divergência.
Não se usou o conjunto607 indiscriminadamente como gate contra documentos
legitimamente atualizados nesta manutenção.

Dos1407 registros de `historicalFiles`,1406 permanecem no path/hash original.
A única mudança de path/conteúdo esperada é a story019/CLI agora alias: seus bytes
anteriores foram preservados integralmente no `.snapshot` com o hash do próprio
manifesto, conforme §2. Não é perda de histórico ou finding de produto.
Pareceres e evidências R1–R8 permanecem nos hashes originais. Relatórios003 e
pareceres003 inspecionados, relatório006 e parecer006 permanecem iguais a HEAD.

| Evidência imutável | SHA256 atual |
| --- | --- |
| `docs/implementation/evidence/019-cli-expansion-closure-r8.json` | `27d634c9c4e1f41cbd6d6c1b2ad898a47f5d11d178a0a55562693f05792f60b4` |
| `docs/implementation/evidence/020-types-patch-closure-r2.json` | `e5d426317c61c409f7e37ba51aa168f9ebd3a2b46152a582ae1f4e3cd51444ea` |
| `docs/qa/020-drizzle-rc5-types-patch-review-r2.md` | `cf41dba4ead03b07634cee89725c71e239dc582bab96a726e2e2229714e0c38d` |
| `docs/qa/evidence/020-drizzle-rc5-types-patch-r2.json` | `7b9d1b1f227bc34eceb0a3102ad696f434fb6308d63c619e80f4a5f743f0fa97` |
| Tgz020 R2 em `docs/qa/evidence/020-drizzle-rc5-types-patch/r2/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz` | `8af16728e05e94d9fadfec56bf61e3b3fa900c4c47dafdaf429779d59ae33620` |

O fechamento020 foi apenas identificado por hash nesta revisão, não reescrito.
Os demais hashes acima coincidem com os fornecidos no despacho. Native0 dos
comandos QA020 R2,21 tooling/1049 units/152 instalados são **resultados anteriores**
reaproveitados por identidade das evidências, não execuções desta revisão.
Não houve novo lint/typecheck/build/test/consumer, reaplicação de patch ou inspeção
executável do runtime. Pins, flags rigorosas e negativos não foram alterados.

## 4. Execuções estáticas, motivos e limites

Uma execução QA, subdividida nas seguintes chamadas shell somente de leitura;
Python usou apenas leitura, SHA256, parsing e subprocessos Git read-only, sem
importar/executar scripts do projeto ou produzir arquivos auxiliares:

| Chamada | Comando/operação | Motivo |
| --- | --- | --- |
| E1 | `git status --short` | Identificar alterações preexistentes; não atribuí-las à manutenção ou à QA |
| E2 | `python3` — leitura textual/JSON/headings | Ler documentos afetados, adendos correntes, ledger e headings006 |
| E3 | `python3` — SHA256, metadata, comparação literal; `git rev-parse HEAD`, `git check-ignore --no-index` | Conferir três brutos/auditor, freeze38, artefato, IDs, baseline e archive |
| E4 | `python3` — parsing de links/anchors e JSON; `git check-ignore --no-index` | Conferir quatro referências, destinos secundários e política de arquivos novos |
| E5 | `python3` — leitura dos grupos do manifesto e trechos documentais | Delimitar controles/históricos; distinguir adendos vigentes de texto histórico |
| E6 | `python3` — SHA256 dos grupos preservados e parsing corrigido; `git show HEAD:<path>` | Conferir preservação e finalizar links/IDs sem gates de produto |
| E7 | `python3` — comparação do archive ao manifesto, hashes documentais; `git show HEAD:<path>` | Resolver a exceção de renumeração e conferir paths003 efetivos e limites006 |

Leituras dedicadas `read`/`grep`/`glob`: AGENTS, constitution, README, índice de
stories, registro da manutenção, índice006, stories019/020/021, docs correntes,
manifesto e coletor histórico como texto. Skill QA consultada, sem ativar workflow
de código, CodeRabbit, nova delegação ou transição de lifecycle.

Falhas próprias de instrumentação/localização, **não findings**:

1. `read /Users/satanare/RTK.md` não encontrou o arquivo referenciado; sem escrita
   ou tentativa de reconstruí-lo.
2. O parser inicial de links exigia arquivo regular e sinalizou indevidamente o
   diretório válido `docs/stories/`. Correção somente na análise em memória;
   resultado final201/201 válido. Classificação da repetição: **falha própria**.
3. Uma tentativa de comparação usou o nome inexistente
   `003-drizzle-types-diagnosis.md`; `glob` localizou os nomes003 efetivos e E7
   conferiu esses paths. Classificação da continuação: **falha própria**.

A divergência esperada do path019 agora alias foi reconciliada com o snapshot
literal, não usada como novo defeito. Zero retries de produto, zero retrabalho de
prompt, zero nova rodada de QA de código. Nenhum recurso de teste, processo,
DB/Docker, rede de documentação/registry, install, staging, commit, push ou merge
foi criado/executado; não há cleanup de recursos desta revisão a realizar.

**Memória consultada: sim** — briefing e lista de handoffs em leitura, além do
resumo focal006/019 fornecido pelo coordenador. Reaproveitados proveniência006,
separação018/019 e fechamento020; nenhum handoff paralelo consumido ou histórico
retomado como tarefa. Nenhuma página/handoff/ledger foi escrita pelo revisor.

**Bibliotecas/APIs externas consultadas nesta revisão: nenhuma.** Exceção
documental aplicável: renomeação, links, proveniência e texto, sem implementação
ou alteração de API externa; grounded-docs dispensável neste escopo.

Critério de parada atingido: quatro referências correntes, identidade canônica,
alias/arquivo literal, dependência020 e preservação de código/evidências verificados.
PASS exclusivamente documental; não aprova uma futura composição das frentes.
