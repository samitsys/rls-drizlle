# 014 — Emenda fechada de proveniência dos templates

**AUTHOR_PENDING_QA — F014-EXP01 HIGH** (`F014-EXPRESS-01` no QA7c14).
Frente `local-candidate-template-provenance-fix`; finding não fechado.

QA reutilizado: `7c14e6c0c8b8d1c8bf617cf41c05cdfc377cfabe8cd0c9f0686a81cc1f2f157b`.
As duas entradas devDependency foram aceitas, mas Nest INSTALL/CI/TYPES não ocorreu.
Os10 diagnósticos anteriores continuam históricos: **não há prova de10→7**.

## Linhagem e delta autorizado

Archive histórico **intacto**:
`docs/implementation/evidence/014-pg-owned-consumer-templates.json`, SHA
`fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`.

Nova [emenda](evidence/014-template-manifest-amendments.json), SHA
`2f1ce50bf388048ac1f79b32891dc1b91be1068df628e4336e6d9ad38da7fdb1`.
Contém parentSha256 e **exatamente dois targets**, before/after hashes e sourceUtf8
novos. Conferência estática dos JSONs: única diferença semântica em ambos é
`devDependencies.@types/express = "5.0.6"`; nenhum manifest foi reeditado pelo autor.

| Target | Before SHA-256 | After SHA-256 |
| --- | --- | --- |
| `fixtures/consumers/nest-esm/package.json` | `9692be696ca5e1791c7c611438b9b5d5bd013567a6b54730322f3dfdd472ad96` | `2b93f684e3209c4ccc33b5143aed51f95e6eb8e260493f96d50a7151be425123` |
| `examples/nest-http/package.json` | `2874e9556d970c91355962ce821f641ca6e2c43c1984c3340a5d661a29a7522c` | `d71f9af2a9ff81c2dc2f2db51db650a4ec88cfd16107c8c20ca798d16da1121d` |

## Guard e cópia reais

- O código fixa literalmente os SHAs do parent **e** da emenda, antes do parse/
  reconciler. Não aprende hashes do checkout, aceita overrides ou descobre versões.
- Inventário efetivo continua com11 candidatos: dois manifests emendados e nove
  herdados byte a byte. Schema/count/targets/duplicatas/before/after/source e delta
  semântico são validados; runtime dependencies, scripts, flags e outros campos
  não podem mudar. Não é um framework genérico de migrations.
- Leitura limitada por FD O_NOFOLLOW, sem symlink parents/hardlinks/modos
  privilegiados; verifica identidade/metadata FD/named antes/depois. Todos11
  arquivos reais devem corresponder aos hashes efetivos **antes** de criar target.
- `prepareInstalledSandbox` usa `copyConsumerTemplate`, que copia sourceUtf8
  efetivo, incluindo os manifests novos. O bloco original de substituição e
  reversão de **somente file:TGZ** permanece byte-idêntico. Sem fallback antigo/atual.
- Helpers são exports privados de teste compartilhados com runtime; não são API
  do pacote, capabilities, hash overrides ou alterações de contratos/waivers/pins.

## Contraprovas autoradas — NOT_RUN

- **T014-TPL01:** reconciler real11/2/9 e copier real para os três templates;
  manifests com5.0.6 somente Nest/exemplo; reverter apenas TGZ restaura JSON efetivo.
- **T014-TPL02:** mecanismo estrutural compartilhado rejeita parent/schema/count/
  duplicatas/targets/hashes/source inválidos e mudanças semânticas não autorizadas,
  inclusive quando source e after hash são alterados coerentemente.
- **T014-TPL03:** copier com pins reais rejeita arquivos ausentes/mutados/truncados,
  emenda oversized/links, divergência individual dos11 candidatos, manifests antigos
  no disco, symlink e skipLibCheck adulterado; exige destino ainda ausente.

Fixtures só existirão quando QA executar: root exclusivo próprio, dev/ino em
finally, remoção na mesma execução e ENOENT confirmado. Nenhuma fixture autoral,
pack, rede, instalação ou PG. Nenhuma cópia durável do archive antigo no report.

## Fontes congeladas e reversibilidade

| Arquivo | Before SHA-256 | After SHA-256 |
| --- | --- | --- |
| `packages/tenancy/tests/support/installed-consumer.ts` | `0d9da752a39a5184b40a81699ebcd3cf326137ac03a831d4bf7385818810fd44` | `9fad6e05c8cfd6ef436eb0bcc8d4198f527151dba69033e8cf4fff0dabf05371` |
| `packages/tenancy/tests/package-content.test.ts` | `2d5fb276642400b1d2e65bab10f6943cd4462cc23ed21316243513bcf9754413` | `f94a0f01451f82c32fcda179bedbc30dc57d4764fbe685c08dd87ab120769c40` |

[JSON com edits reversíveis](014-template-provenance-fix.json), SHA
`8eceba6ea508525c227645b3ead909c7a1a1b707d45ef3633de0f42642d89159`.
Reconstruções textuais direta/inversa recuperam os dois hashes; prefixo de tipos,
tail G5/runtime e negativos originais preservados. Não é teste sintático/runtime.

Execuções, todas por **finding**: leitura/hash+memória/QA7c14; autoria da emenda,
support e contraprovas; comparação estática JSON/texto, serialização/readback.
Zero gates/imports Node/runtime/compiler/lint/test/build/pack/install/PG autorais.
Cleanup autoral: **0 recursos de produto criados, 0 resíduos próprios**. Nenhum
outro write, subagente, polling, autofix loop, autoaprovação, publish/push/PR/commit.

Docs reutilizados: Node26 fs/child_process/test, npm11, TypeScript7.0.2 e
Nest12.3.3/controllers; @types/express5.0.6 conferido antes pelo coordenador/QA.
Sem nova API externa ou inferência de suporte. Memória consultada: **sim**,
7c14/a2c94/74a6/594b/1386/3a322/9148 e query de proveniência.

Próximo executor: QA independente, linhagem original de receipts fresca para esta
fonte, depois **o mesmo tarball**
`124a6b53057ac744340feb78ace70c255c880fdf8475142ca947ba4ad48e9205`.
Não executado pelo autor. **G3 exact7/native1 não é PASS; G5 strict0 obrigatório.**
Parada em AUTHOR_PENDING_QA; sem aprovação de candidato nem redução comprovada de diagnósticos.
