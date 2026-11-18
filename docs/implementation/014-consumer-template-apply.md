# 014 — materialização exata dos onze templates FINAL

**AUTHOR_TEMPLATE_APPLY_FROZEN.** Onze arquivos aplicados,45.113 bytes/807 linhas,
sem reautoria. **Não compilados, instalados ou executados; `tgzDigest:null`.**
Nenhum gate, npm/Node, registry/rede, pack, audit, DI/HTTP/DB/Docker ou novo runner.
Não é QA, inferência comprovada, consumidor instalado, candidato aprovado ou G5.

## Autorização e inputs reaproveitados

Story014 observada **InProgress**, após Draft → Ready → InProgress do coordenador.
Frente `local-candidate-templates-apply` conferida dispatched antes do apply.
012/013 Done liberaram esta materialização antes apenas staged: motivo novo,
não reinvestigação ou repetição dos gates012. Skill `dev` permanece ativa.
Story/ledger/plano/status são exclusivos do coordenador e não foram escritos.
Não houve leitura de WIP, espera/polling do Architect ou alteração de seus records.

| Input FINAL | SHA-256 |
| --- | --- |
| `docs/implementation/evidence/014-pg-owned-consumer-templates.json` | `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e` |
| `docs/qa/evidence/012-014-pg-owned-staged-review.json` | `55b75c78881ed6e055154fce1f50230c65462684dd39c98c396a7441791de8e6` |
| `docs/qa/evidence/012-integrated-nest-review.json` | `907c78a0d76ec8929909a361b7e61c34b95859d850ca9f27c5c648a56ecc2ccf` |

Schema inspecionado antes dos campos: `candidates` contém11 entradas com
`targetPath/sourceUtf8/utf8Bytes/producedSha256`. Hashes parent staged não são a
baseline do checkout. **Todos11 baselines reais eram null/ausentes**, inclusive
dangling symlinks; todos os ancestrais existentes eram diretórios sem symlink.
Essa conferência ocorreu antes do primeiro patch e foi persistida no JSON próprio.

## Arquivos criados

| Target | SHA-256 dos bytes aplicados |
| --- | --- |
| `fixtures/consumers/nest-esm/package.json` | `9692be696ca5e1791c7c611438b9b5d5bd013567a6b54730322f3dfdd472ad96` |
| `fixtures/consumers/nest-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `fixtures/consumers/nest-esm/src/main.ts` | `5c9f04dd38cfc36ff9d5191221c50a9b9d97baff4c085ccafa3e54ed5d145735` |
| `fixtures/consumers/nest-esm/src/contracts.types.ts` | `08b68ff3f344b43ba62f9c574fd4749fab2dc6c7d73126f62993e0ed6bd7976f` |
| `fixtures/consumers/core-only/package.json` | `fab67d8ef62c86276d829ca7d643c7530ff0325524dbaf4d4e1b582bcf6ba0c8` |
| `fixtures/consumers/core-only/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `fixtures/consumers/core-only/src/main.ts` | `bade52b5f3e0461025024ed514d59a70e93b804f59d3f8175187fe8f3457476e` |
| `examples/nest-http/package.json` | `2874e9556d970c91355962ce821f641ca6e2c43c1984c3340a5d661a29a7522c` |
| `examples/nest-http/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `examples/nest-http/src/main.ts` | `5c9f04dd38cfc36ff9d5191221c50a9b9d97baff4c085ccafa3e54ed5d145735` |
| `examples/nest-http/README.md` | `63fd5a17e779cd3e3d84189e96beac49357f329790366c394f72561436fcaad6` |

Três chamadas `functions.patch Add File`, grupos7+2+2. Nenhuma conversão de BOM,
newline, estilo ou comportamento. Cada arquivo aplicado é byte-idêntico ao FINAL;
diffs desde `/dev/null` também coincidem com os diffs arquivados. Os mains Nest
são cópias físicas distintas, autossuficientes e byte-idênticas, não symlinks/aliases.
Os23 negativos foram conservados literalmente e mapeados com linha/statement/hash;
**não foram executados nem há alegação de inferência ou ausência de TS2578**.

Mantidos `tx.db`, nested próprio e `TenantTransaction{db,transaction,rollback}`,
core-only importando somente root e auth/membership **DEMO**, não produção.
O README do exemplo é novo; README/documentação raiz não foram alterados. Seu
texto histórico staged ainda menciona Draft/sem apply, deliberadamente preservado
por identidade de bytes; o status vigente está na story do coordenador e neste record.

## Freeze e reconstrução

**Manifesto canônico11, igual ao FINAL:**
`11fa2ca725d7123fb7bc2726d9be598edcdc7c71ea3c93dc65f1c565f2b1d47b`.

Receita: selecionar unicamente cada `targetPath` no record original de SHA acima;
codificar `sourceUtf8` em UTF-8 sem transformações e conferir bytes/hash. Ordenar
por targetPath os objetos `{targetPath,baselineSha256:null,producedSha256}`, nessa
ordem de chaves. SHA-256 do JSON compacto UTF-8, sem newline, produz o manifesto.
O JSON próprio registra lookup por índice **e** targetPath para todos11, origem
durável por SHA, hashes, contagens, diffs completos e auditorias before/after.

Receita alternativa de pares, identificada separadamente: SHA-256 do JSON compacto
de `[targetPath,sha256(bytes)]`, ordenado, sem newline:
`d69d88cb84496d570c9ffce2f3854e4eb4dee51932566a869268c79dbea9c351`.
Não confundir esse hash com o manifesto canônico de objetos.

O placeholder **`file:__014_TGZ_ABSOLUTE_PATH__` permanece exato nos três manifests**.
Não foi criado tgz, lock consumer, node_modules consumer ou dist consumer.
Substituição futura será somente no sandbox externo com artefato real identificado,
nunca nestes sources por um dist/path da árvore. `0.0.0/private/UNLICENSED`, pins e
flags rigorosos continuam byte-idênticos; nenhuma dependência foi acrescentada.

## Proteção do root e receipt

Before/after conferidos, sem alteração:

| Proteção | Resultado |
| --- | --- |
|74 inputs src/tests/scripts/configs/manifests/lock | `f2129a714721d46fb9206e31b525adf083ede22a77e693673ec7be9845d5ce03` |
|9810 entradas físicas node_modules | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |
|Freeze combinado vigente QA-C012 | `2f15b257a506e1e9dcbe0550cf8c521aa2e417f0d6969177a774ebb7a566e1e4` |
|Root test receipt | `cdc83990a9b98ef498a55edfeb7782c525a4a9f51ae975121abe2455e9fe60e7` |
|Token do mesmo receipt | `bc1cf696-8e51-4074-bced-4549bec650e6` |

Zero fontes011/012/013 ou scripts compartilhados modificados. Preservados root e
library manifests/lock, exports/bin, `.npmrc/.nvmrc`, configs base e receipts.
Outputs preexistentes foram somente hasheados; nenhum JS/dist/.test-dist importado
ou receipt emitido/verificado por execução. Templates estão fora do programa root.
Node_modules inventariado com `followlinks=False`, sem entrar no symlink workspace
ou em outros projetos. README raiz/AGENTS e demais records protegidos intactos.

Versões/identities da instalação012 e QA-C foram reutilizadas como contexto,
sem novo Node/npm/registry: Node26.13.0, TS7.0.2, DrizzleRC.5 exato, Nest12.3.3,
pg/types8.23.1, reflect0.2.2/rxjs7.8.2. Não são suporte comprovado destes templates.
G3 exact7/native1 **não é tsc PASS**; G5 exige seu próprio zero estrito, sem waiver.

## Execuções e cleanup

| Execução | Motivo / resultado |
| --- | --- |
| Leituras de story/despacho/FINALs e query read-only de memória | Confirmar autorização e reutilizar evidência, sem consumir handoff alheio. |
| Python schema/hash e manifesto/negativos | Identificar os campos reais e conferir fontes/reviews/receipt; exit0. |
| Python baseline | Antes de qualquer patch:11 ausências/ancestrais,74 protegidos, manifests/lock/receipt/outputs/node_modules; exit0. |
| Três renders Python, intercalados com três patches | Render de7 pequenos, main comum e types/README; patches7+2+2 somente do FINAL, Success. |
| Python selagem | Verificar11 bytes/diffs,23 negativos e proteção before/after; serialização/readback exit0. |
| Metadata documental e patch do relatório | Conservar saída dos patches com newlines originais; nenhum rerun de produto. |
| Python readback final | Conferência documental/hashes; não gate. |

Sem falha de parser/schema/hunk nesta etapa, sem finding ou retrabalho de prompt.
**Zero gates/install/runtime/rede/pack/audit**; nenhum comando Node/npm/TSC,
subagente, supervisor, produto JS, HTTP, Pool/client/socket/DB/Docker ou sinal.
Nenhum TMP criado: cleanup concluído por **não alocação**, resíduos owned zero;
nenhum recurso/processo compartilhado removido ou sinalizado. Sem commit/push/PR,
publicação ou consumidor NestJS externo write.

Critério de parada atingido:11 fontes + estes dois records, sem avançar runners,
manifests root ou execução do candidato. Esses passos exigem desenho FINAL e
despacho próprios do coordenador; esta frente não os aguarda nem os antecipa.

Evidência: [`evidence/014-consumer-template-apply.json`](evidence/014-consumer-template-apply.json).

**Memória consultada: sim** — FINAL014fe84/review55b75, instalação012fe97,
QA-C012907c78/receipt vigente e contrato013Done reutilizados, sem transferir PASS
da biblioteca aos templates instalados ou escrever memória rotineira.
