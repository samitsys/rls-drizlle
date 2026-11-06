# Dev011 — apply dos cinco fontes de produção v2

## Autorização e freeze pré-apply

Despacho existente `coordination.pendingDispatches/sql-source-apply` em
`.aiox/integrated-execution.json`, lido **sem escrita**. Executor desta frente é o
autor original, sem subagentes/supervisor. Registro/status pertencem ao coordenador.

Execução anterior: autoria staged v2. Mudança relevante:009/010 Done,011 passou a
Ready/InProgress pelo PO/coordenador e dois reviews FINAL favoráveis foram entregues.
Por que a evidência anterior não bastava: bytes em JSON ainda não eram fontes no
checkout. **Novo trabalho somente de apply/hash; nenhum novo TSC necessário.**

Pré-check consolidado em **05/11/2026 01:41:43.652Z**, Node26.13.0, exit0:

- Candidata `evidence/011-active-client-error-fix.json`, artifact SHA-256
  `83989a3b208f25ab7863bd4c93a8b4b644912b7a4d268aed5aa54b1b82ca3ec6`;
  manifest `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
- Review observer `../qa/evidence/011-active-client-error-fix-review.json`, SHA-256
  `bf56b3321d10e709ecae08f66ef9450fdf67dee63eed0b081713e471acc81e50`,
  **STATIC_FIX_CONSISTENT_PENDING_RUNTIME**, não HIGH PROVEN.
- Review TestV4 `../qa/evidence/011-overlay-v4-review.json`, SHA-256
  `fb4506a9f3d68a0bd4a12d142067d6fcba36ea17d380328e9b2af3ba45e0ac3e`,
  aceite apenas estático de TEST-011-02/03, não apply/execução dos testes.
- QA-A delta `../qa/evidence/009-010-lint-delta-review.json`, SHA-256
  `5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
- Status lidos:009 Done,010 Done,011 InProgress. Sem escrita em stories/plano/QA.

| Target | Baseline atual conferida antes de patch | Hash candidato a aplicar |
| --- | --- | --- |
| `packages/tenancy/src/drizzle/executor.ts` | ausente, inclusive symlink/dangling | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` |
| `packages/tenancy/src/drizzle/lease.ts` | ausente, inclusive symlink/dangling | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` |
| `packages/tenancy/src/drizzle/index.ts` | `f43c46af3d1709a819ebad97852b94d9103f1c6126a5319e9d466a83b1bc71bc` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` |
| `packages/tenancy/src/drizzle/contracts.ts` | `2495e9128c4584945bd958222a8ce4be110231ad74ff7d051066ce7c801298b3` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` |
| `packages/tenancy/src/errors.ts` | `1de5237f789f784159acb29859b973c2a9f77c52ae7138ccad8f62b862cda170` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` |

Ausência foi verificada por lstat/ENOENT, não exists que siga symlink. Os três
arquivos-base conferiram bytes e hashes originais. Cinco sources/diffs da candidata
foram lidos como dados; nenhum script serializado foi executado.

## Limite desta frente

Aplicar somente os hunks contextuais `diffFromRepositoryBaseline` já revisados,
conferir igualdade byte/hash exata dos cinco e congelar. Não rebasear/ajustar código.
Se baseline divergir, parar sem overwrite. Não tocar root barrel/core/manifests/
lock/pins/configs/scripts/helpers010/CLI013/Nest012/Test011 ou artefatos antigos.

Nenhum lint/TSC/noEmit/pretest/test/build/DB/npm/install ou runtime nesta frente.
Os raw de tipos/reviews existentes são reaproveitados: native1 com sete tuplas
exatas/zero novas **não é PASS**. A segunda captura PID/PGID anterior foi falha
própria de instrumentação, não fato novo do produto, e não será repetida.

Os quatro testes011 ainda não foram aplicados; o executor independente deverá
admitir o grafo completo atual + V4/novos testes conciliados, sem excluir inputs.
Outputs dist/.test-dist e recibos antigos não são prova executável da011: a mudança
de inputs exige nova preparação fresca, coordenada. Não foram lidos, usados ou
limpos nesta tarefa.

HIGH de client ativo continua runtime-unproven; rollback secundário oculto/AC3
permanece BLOCKED e sem aceite humano. G4/G5 não passam por apply estático. API de
source `/drizzle` passará a exportar createTenantDatabase real, mantendo Pool do
consumidor, NodePgTransaction nativo, access explícito e settingKey requerido;
root independente permanece sem factory/Nest. Isso não é isolamento RLS provado.

Memória consultada: **sim**, contexto/conversa e raw/reviews congelados reaproveitados;
sem nova chamada MCP, subagente ou mudança no registro de execução do coordenador.

## Entrega — APPLIED_SOURCE_FROZEN_PENDING_INDEPENDENT_RUNTIME

Concluído em **05/11/2026 01:47:36.150Z**, verificação estática exit0. Os cinco
fontes foram aplicados por patch contextual e os bytes completos conferiram com
`sourceUtf8` do v2. Os hashes finais são exatamente os da última coluna da tabela;
manifest aplicado `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
Dois arquivos eram ausentes e três originais bateram antes do apply. Nenhum mismatch
ou ajuste/rebase de fonte. Parent v1/v2 e reviews permaneceram imutáveis.

O source `/drizzle/index.ts` **agora exporta createTenantDatabase real**; não há
novo export no root independente. Os quatro targets de Test011 continuam ausentes,
conferidos só por lstat, sem ler WIP. Nenhuma execução de candidato ou output antigo.

Execuções: pré-check read/hash0; extração dos diffs revisados0; functions.patch
com sucesso em2Add/3Update; igualdade byte/hash e selagem do record0. Nenhum
lint/TSC/noEmit/test/pretest/build/DB/npm/install. Raw de comando e diffs efetivos
estão no JSON; não foram executados scripts serializados nem alterado o registro
do coordenador. Sem TMP, subprocessos próprios, Pool/client/socket/DB ou lease.

Uma correção de metadado da selagem apontou a proveniência histórica de tipos para
o record v2 correto, sem refazer checker/teste. Classificação: falha própria de
instrumentação, não finding do produto. Critério de parada atingido; fontes
congeladas para admissão do grafo combinado e runtime independente, sem HIGH PROVEN,
aceite AC3 oculto, G4/G5 PASS ou transição de status autoral.
