# 015 — F2: remediação dos findings Q4 atribuídos a T

Estado: **AUTHORED_PENDING_QA**. F2 identifica esta execução de QA fixes, não uma
fase de produto nova. Sem autoaprovação, fechamento de finding ou transição de story.
Escrita somente nos quatro sources autorizados e neste relatório, na worktree
`rls-context`; snapshot/logs Q4 e demais frentes permanecem intocados.

## Evidência e escopo

Lidos `docs/qa/015-context-runtime-review.md`, a tabela integral de findings,
`docs/qa/evidence/015-context-runtime-raw.json` e o review JSON correspondente.
Manifesto Q4: `cfe25d62d58f3cddcc5f5c6c556e3ddef7dcac54196c2694921ba44f1a305d42`.
Q4 observou lint exit1/9 warnings e checker nativo1 com sete tuplas aceitas mais
seis locais, sem emissão/runtime. Isso continua sendo a evidência histórica,
**não** um resultado recalculado depois desta autoria.

Lote T: um TS7022 e cinco warnings em três IDs. Findings I
Q4-TYPE-02/03/04 e Q4-LINT-03 ficam com seu owner/F3, não foram ignorados ou
retirados do grafo integrado. D2/T3/G5 não fazem parte desta execução.

## Alterações por finding

| Finding | Alteração autorada | Invariantes preservadas |
| --- | --- | --- |
| Q4-TYPE-01 | Em `nest-http.integration.ts`, separar `before` e `works` em duas consts com anotação explícita `number`. | Mesmos valores capturados, chamada HTTP403 e asserts de acquire/work antes/depois. Sem any, cast, expect-error ou supressão. |
| Q4-LINT-01 | Extrair fechamento/espera para `closeContextPool`, helper privado fora de finally; executar cleanup depois do catch de work, não dentro do finally externo. | Primary, poolCleanupError e cleanupError independentes; end/drain aguardados, timeout, contagem de clients/leases e veto de teardown incerto. |
| Q4-LINT-02 | Substituir os dois `new Array<string>(1)` por arrays owned tipados/esvaziados e atribuição `length=1`, com assert de ausência do índice0; passar Set diretamente a `Promise.allSettled`. | Arrays continuam realmente esparsos, não arrays densos de undefined; todos os negativos de holes e getters/prototypes/extras permanecem. Drain HTTP continua awaited. |

### Fechamento do Pool e falhas falsy

O helper privado conserva o algoritmo anterior: registra end settlement/rejection,
aguarda eventos `remove` e balanceamento acquired/released/created/removed, além de
connected/active/totalCount/waitingCount vazios. Só depois atribui `host.ended=true`.
O único finally restante nesse helper limpa o timer, sem throw/return de controle.

- Falha de work é capturada antes do fechamento e nunca substituída pelo cleanup.
  `safeCode` produz um código definido também para `throw undefined/null/false`;
  o resultado usa comparação com `undefined`, não truthiness do erro original.
- Rejeição de `Pool.end()` é registrada por boolean explícito `endRejected`,
  independentemente de seu reason ser falsy. Vira `PG_CLEANUP_FAILED`, não sucesso.
- Throw síncrono, timeout ou falha de fechamento é capturado no canal
  `poolCleanupError`. `host.ended` permanece false e o teardown do fixture é vetado
  com `cleanupError='PG_POOL_RESIDUAL'`; não há liberação/fechamento forçado de
  client alheio nem afirmação falsa de completed.
- Se o Pool não chegou a ser construído, o cleanup owned do fixture continua
  sendo tentado; falha nesse cleanup ocupa seu próprio canal.

Nenhuma query, role, parâmetro de Pool, prazo, oracle, valor canônico, API pública
ou expectativa de teste foi relaxada. O helper novo não é exportado.

## File List e proveniência

Hashes anteriores são os sources T2 conferidos por Q4, não arquivos do snapshot
reescritos. O SQL runner X1, wrapper, helpers T1/F1 e reports anteriores não foram
editados. Paths da tabela relativos a `packages/tenancy/`:

| Arquivo | Antes (T2/Q4) | Depois (F2 autorado) |
| --- | --- | --- |
| tests/nest-http.integration.ts | `77532c74933815e096710e7817eae8c39579f35f459f059a2440b3e63ccde95f` | `ac24da46f43477a925f5c54b8ba9c4c8e3dd0a283b52896b6db4990d38ad3254` |
| tests/support/context-fixture.ts | `403a74399e184bd54f14cb451fd1ecf275208fd45e6441ff4e1a9a11d9d8d3d2` | `870162f3d9cfacc43ad113fff4e5ebcca05a0fe0c67ccb47eee9c34f725b7e1c` |
| tests/context-runtime.test.ts | `9f49bc8c5541c8ab027c4cb411761a5749026878f49641ad4b7abb015f616490` | `37439c9a03363d2ec0d6904c44020f1a44686670b3e0ac98ee96c46295ba42dd` |
| tests/support/nest-http-app.ts | `11d2d15c19a9112a8d0c1f90cb59e737ee19d05423cbe0925ece113e1e7d3937` | `8559fb76fcf66676cea8d4216f56f61e962ae4c0bbb664d52d6f3e891fadda64` |

Quinto arquivo escrito: `docs/implementation/015-context-qa-fixes.md` (este
relatório; hash entregue separadamente, sem autorreferência).

## Validação, devolução e parada

**Zero execuções de validação:** sem lint/compiler/typecheck/test/build/PG/SQL,
install, subagentes ou recursos de teste. Somente leitura da evidence/source,
patches e hashing read-only. Sem novo dado de runtime ou gate verde a anunciar.
O protocolo apply-qa-fixes foi aplicado à autoria/devolução; rerun de gates e
bookkeeping da story ficam expressamente com Q5/coordenador por este despacho.

Q5 admitirá o novo freeze combinado F2/F3 e revalidará lint/typecheck antes de
qualquer emissão/runtime. Quantidades finais de diagnósticos não foram presumidas.
G3 nativo1/exatas7 continua **não PASS**; novos locais bloqueiam, warnings sem waiver
e G4/G5 sem waiver. Pins, flags e pipeline não foram alterados.

Memória consultada: **sim** — contexto Q4/T2 conciliado reaproveitado e busca dirigida
adicional sem evidence nova útil; nenhum probe011 repetido, handoff alheio consumido
ou nota durável escrita. Uma execução F2 por findings Q4 reais, sem replay de gate.
Critério de parada atingido: quatro sources mais relatório entregues em
AUTHORED_PENDING_QA; aceite permanece com revisão independente.
