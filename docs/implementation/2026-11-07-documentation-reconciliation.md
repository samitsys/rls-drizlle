# Manutenção documental — 07/11/2026

**Concluída; revisão independente PASS documental, sem findings.**
[Parecer](../qa/2026-11-07-documentation-reconciliation-review.md). Pedido do usuário:
“execute o4”, manutenção das referências006 e reconciliação de numeração.
Somente documentação na worktree `x01-cli`; sem merge, commit, push, código,
dependências, configuração de tipos ou repetição de gates.

## 1. Quatro referências correntes corrigidas

| Documento | Referência anterior | Destino portátil |
| --- | --- | --- |
| `docs/architecture.md` | `implementation/evidence/006-rc5-fixtures.json` | [Índice — Fixtures](006-evidence-index.md#fixtures) |
| `docs/compatibility.md` | `implementation/evidence/006-rc5-registry.json` | [Índice — Registry](006-evidence-index.md#registry) |
| `docs/compatibility.md` | `implementation/evidence/006-rc5-fixtures.json` | [Índice — Fixtures](006-evidence-index.md#fixtures) |
| `docs/compatibility.md` | `implementation/evidence/006-rc5-diagnostics.json` | [Índice — Diagnosticos](006-evidence-index.md#diagnosticos) |

Os originais não estavam perdidos: permanecem locais na árvore principal, ignorados
pelo Git, cerca de14MB. Os três SHA256 foram conferidos contra `sourceDigests` da
auditoria independente006, sem nova consulta registry/probe. O índice versionável
explicita nomes, tamanhos, hashes, retentor local, resumo publicado e limites.
Não oferece os JSONs como download nem reclassifica resultados históricos. Não
adicionar indiscriminadamente payloads/headers HTTP ao Git, nem criar substitutos
truncados com nomes de evidências originais. Nenhum bruto foi alterado ou publicado.

Os links aos brutos em **snapshots históricos**006/ADRs não foram reescritos;
preservam o contexto de aquisição. Esta correção é dos quatro links dos documentos
correntes, não alegação de que todos os payloads de todas as investigações estão
disponíveis em um clone novo.

## 2. Numeração canônica sem colisão

- 019 fica reservado à story Observe da frente principal, lida em estado Done e
  não alterada/importada aqui.
- CLI X01 passa de019 para **[021](../stories/021-cli-expansion-x01.md)**, mantendo
  Done, ACs e aceite original. Não foi criada nova funcionalidade ou aprovação QA.
- 020 agora depende de021/CLI, não019/Observe.
- O [caminho anterior](../stories/019-cli-expansion-x01.md) é um alias sem metadata
  `story_id`; links históricos continuam resolvendo sem segunda story019 ativa.
- [Índice de identidades](../stories/README.md) distingue IDs canônicos, frentes e
  alias. README/arquitetura/compatibilidade/planejamento/guias correntes apontam021.

Antes de renumerar foi feita uma cópia literal, sem regeneração, do documento
completo: [snapshot019/CLI](history/019-cli-expansion-x01.story.md.snapshot), SHA256
`9bd054992ecb7d13caf64f888b4fd02228d5968c597888cf090ce07d208509b7`.
Sua extensão `.snapshot` evita tratá-lo como story canônica ou Markdown corrente;
inclusive os links relativos originais são preservados como bytes históricos.
Pareceres, brutos, manifests, closures, comandos e código `019-cli-*` não foram
renumerados ou re-hashados para fingir que já usavam021.

**Não houve integração.**018/Nest e019/Observe continuam na frente principal;
CLI021/tipos020 continuam nesta worktree. Integrar código, resolver mudanças
concorrentes e validar o candidato composto são atividades separadas, ainda não
executadas/autorizadas por este pedido documental.

## 3. Preservação e validação

Último gate de código continua sendo [QA020 R2](../qa/020-drizzle-rc5-types-patch-review-r2.md),
native0 nos sete comandos;21/21 tooling,1049/1049 units e152/152 instalados.
Freeze38 preservado:
`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.
Tgz permanece `8af16728e05e94d9fadfec56bf61e3b3fa900c4c47dafdaf429779d59ae33620`.
Logs/hashes completos no [fechamento020](evidence/020-types-patch-closure-r2.json),
que não foi alterado nesta manutenção. Nenhum desses testes foi reexecutado.

Validação desta tarefa é somente estática: quatro destinos/anchors existentes e
versionáveis, links correntes/alias, metadata/IDs/dependência de stories, snapshot
literal, três hashes006, freeze de código/artefato/closures e diff de documentação.
Não usar link-check como prova nova de tipos, isolamento, build ou consumidor.

## 4. Execuções e motivos

1. Coordenador: leitura da memória/documentos, localização dos brutos006 e colisão
   de IDs; uma cópia arquivística literal e edições documentais autorizadas.
2. QA documental independente: necessária pelo risco de renumeração/proveniência;
   **PASS**,201/201 links correntes resolvíveis, quatro destinos006/anchors,
   metadata/IDs/dependência, snapshot literal e preservação de código/evidências.
   Sem SM/PO/Architect ou QA de código nova. Três falhas próprias de leitura/parser
   foram corrigidas na análise, sem retry de produto ou retrabalho de prompt.
3. Coordenador: registrar o parecer, conferir encerramento e concluir o ledger,
   sem repetir verificações suficientes ou gates.

O revisor confirmou os38 inputs do código,35 fontes runtime e1406/1407 paths
históricos no mesmo hash; a única exceção de path é a antiga story019/CLI, cujo
conteúdo integral foi comprovado no snapshot literal. Fechamentos019/020, tgz e
pareceres QA não foram alterados. Novos índice, alias e snapshot são versionáveis
pela política atual, mas continuam sem staging/commit/publicação.

Memória consultada: sim — proveniência006, frentes018/019 e fechamentos CLI/tipos.
Nenhuma API externa implementada; grounded-docs dispensável nesta manutenção textual.
