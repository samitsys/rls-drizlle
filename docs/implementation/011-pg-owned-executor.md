# Dev011 — implementação pg-owned

**PG_OWNED_IMPLEMENTATION_READY_FOR_COMBINED_QA** — 05/11/2026.
Seis fontes implementados no checkout, não somente um plano. Este estado é entrega
do autor para fan-in; **não é aprovação, AC3 provado, G3 PASS, G4/G5 ou Done**.

## Autorização, baseline e ownership

- Despacho existente `sql-pg-owned-dev`, estado `dispatched`, lido em
  `.aiox/integrated-execution.json:1493–1505`; registro somente do coordenador.
- ADR0008: `5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`.
- [Desenho completo](011-pg-owned-transaction-design.md), 732 linhas, lido antes do
  código: `9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`.
- Story011 InProgress/GO lida, snapshot
  `b983aaeab567fcd2363602454ee690bd89b600bb514fd3b306ab24721b89c779`.
- Cinco baselines abaixo conferiram antes de qualquer escrita. `transaction.ts` e
  estes dois records estavam ausentes, incluindo symlinks nesses três novos paths.
- Parent de produção: manifest `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`,
  reconstruível por `evidence/011-active-client-error-fix.json#candidates[].sourceUtf8`.
  Seus FINALs não foram editados.

Somente os seis fontes e estes dois records foram escritos, por `functions.patch`.
Core/root barrel, Test8/types009, helpers010, scripts009, manifests/lock/configs,
stories/plano/registro/QA e owners012/014 não foram escritos. Sem Git neste root.
Não se leu, validou ou acomodou WIP dos testes paralelos.

## Freeze dos fontes

Paths abaixo relativos a `packages/tenancy/src/`. Hashes SHA-256 de bytes UTF-8:

| Fonte | Before | After |
| --- | --- | --- |
| `drizzle/contracts.ts` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` | `05a8ea09e63f279c56c934e870e7bc521929ebbca3e9a03b13d6eaaaabde2bdc` |
| `drizzle/executor.ts` | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` | `d2a20ae964aea50f93d1f69ad3e8f6304b973a2b6718d520017eff3de90c7fe0` |
| `drizzle/lease.ts` | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` | `cf5f4576e02ca40c91d1554ce6e13403466654b975920a1036521e14764c6189` |
| `drizzle/index.ts` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` | `aaaacd707dcb588534adf06cefd79df73bdab189ff8625b9213d21b92d862fdc` |
| `drizzle/transaction.ts` | ausente | `4559126c0c0eaa89ad34a17ad950fc6207d084033679b282b6c4ba300c893fdc` |
| `errors.ts` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` | `d54ee2dc22f4f35b3f33d88fd7d4e629fac339a4e34d86760616e80779b63868` |

Manifest desses seis pares, na ordem da tabela e formato especificado no JSON:
`f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`.
O [record JSON](evidence/011-pg-owned-executor.json) contém bytes, linhas e hashes
dos diffs, receita de reconstrução, checklist e ledger. Hash não é teste de tipos.

## Diferenças implementadas e contratos

- **contracts/index:** `TenantQueryDatabase` é o Pick explícito de 12 membros de
  `NodePgDatabase`, sem reescrever overloads. `TenantTransaction` tem somente `db`,
  `transaction(work)` e `rollback()`. `/drizzle` exporta a factory e os cinco types;
  não expõe o manager, o lease, novos subpaths ou runtime no root.
- **executor:** remove `sql`/`NodePgTransaction` e a chamada a `Drizzle.transaction`.
  Constrói DB nativo sobre o PoolClient adquirido e faz atribuição estrutural ao
  view. Runner é local à chamada autorizada; o setup do seam é no-op explícito.
  BEGIN usa whitelist de fragmentos literais, na ordem isolation/access/deferrable.
  Preflight/setter usam `client.query` parametrizado, uma linha/campo próprio e
  scalar validado; setter deve devolver o tenant canônico exato. ACKs de lifecycle
  são validados; COMMIT tag ROLLBACK rejeita. Estado privado distingue tentativa,
  confirmação, não commit e incerteza, sem examinar erros vendor.
- **transaction:** manager genérico privado single-use sem imports ORM/pg. Reserva
  child/stack sincronamente; nomes seguros internos monotônicos. Contexto congelado
  usa getter guardado e devolve o mesmo DB; child recebe a mesma metadata. Fecha
  entradas e drena descendants antes de recovery/final SQL. Busy/limit/incomplete
  contaminam monotonicamente. Abort é persistente e estável no frame. Recovery child
  confirmado permite capturar P; falha SQL promove P e conserva cada secundário.
  ROLLBACK TO falho não emite RELEASE. Root rollback é tentado uma vez antes de
  COMMIT; COMMIT tentado/rejeitado não ganha retry nem rollback automático.
- **lease:** acrescenta `ObservedTransactionErrors`, health callback terceiro e
  hook opcional. Readers independentes validam shape e invariantes; falha de um não
  elimina o outro. Guard lança uma causa existente, sem Aggregate/recursão. Mantém
  callbackSettled independente da Promise de control/manager. Depois do cleanup,
  agrega uma única vez: primary, callbacks promovidos, SQL/control fallback, client,
  release, cleanup. Fallback consulta identidade em todos os canais, inclusive
  cleanup, antes de ser classificado. Dedupe global usa Object.is; falsy/NaN/-0 e
  AggregateError externo são preservados sem inspeção/flatten.
- **errors:** cinco códigos próprios constantes do desenho§7 adicionados; anteriores
  mantidos. Nenhum input/SQL/tenant é incorporado às novas mensagens.

Observer e bloco de acquire/dispatcher conferiram **byte a byte** com o parent:

| Bloco preservado | SHA-256 |
| --- | --- |
| `type ClientPhase` até antes de `function isRecord` | `710b8c71216e7aaa41d33dec93074f3c1332aa293369f65e204e3ed3df2b50d3` |
| `const activeClients` até antes do return da factory | `f00ba650259643cfa680113c067af165046094fb61c4a11de99264f64eb7b876` |

Isso demonstra preservação textual de attach/error/end/handoff/release-once/detach,
não resultado runtime do novo grafo nem compatibilidade já testada.

## Checklist de autoria contra o desenho

`[x]` significa código implementado/revisado pelo autor, **não oracle aprovado**.

- [x] §1: baselines/ausências antes de escrita; sem overwrite de divergências.
- [x] §2: Pick exato, contexto próprio congelado/getter, cinco exports type-only.
- [x] §3: seam/port fechados exatos, manager independente, runner por chamada.
- [x] §4: captura de opções anterior à autorização, whitelist BEGIN, SQL parametrizado,
  resposta/ACK validados, contexto SQL na mesma conexão.
- [x] §5: single-use, setup antes de work, drain, guard pré-COMMIT, rollback secundário
  separado, nenhum rollback/retry após COMMIT tentado.
- [x] §6: serial/reserva síncrona, closed/leaf/ancestor guard, busy/limit/incomplete
  persistentes, abort estável, recovery legítimo e promoção em recovery falho.
- [x] §7: snapshots puros congelados com cópias e invariante derivada das listas;
  canais separados, reader independente, collector único após cleanup, Object.is.
- [x] §8: observer/acquire preservados, dois lifetimes, Pool pertence ao consumidor.
- [x] §§9–10: nenhuma capacidade de query removida do Pick; migração `.db` explícita,
  ownership restrita; nenhuma alteração de ferramentas para acomodar types novos.
- [ ] §11: tipos positivos/negativos, 26 controles, manager e collector executados.
- [ ] §11: PostgreSQL real, AC3 root/savepoint/RELEASE/combos/COMMIT incerto/tag ROLLBACK.
- [ ] §11: matriz20 IDs, handoff2, active client, sinais, backend/oracle e cleanup.
- [ ] §11: gates do freeze combinado, pacote consumidor, build/exports/G5.
- [x] §12: sem redução de AC3, fake transaction, cast/any novo, internals, patch ORM,
  driver novo, query wrappers, supressão, gate ou aprovação própria.

AC1–6 permanecem de **validação independente pendente**: autorização/mesma conexão
e LOCAL são os caminhos implementados; inferência/query results não foram compilados;
AC3 tem captura e recuperação próprias implementadas, mas prova nativa não executada;
pool/lifetimes/options/privacidade exigem regressões e oracles novos. Nenhum caso
histórico virou PASS deste manifest.

## Execuções e limites da evidência

| Execução | Motivo novo | Resultado |
| --- | --- | --- |
| E1 — leituras/read-only + `python3 -c` stdlib de baselines | Primeiro write do novo lifecycle autorizado; código antigo não implementa ADR0008 | exit0; oito hashes e três ausências conferidos |
| E2 — `functions.patch` nos seis fontes | Implementação real solicitada, contra desenho FINAL | operações concluídas; inclui refinamento estático de comentário e narrowing explícito do parent |
| E3 — `python3 -c` stdlib de metadados do parent | Localizar sourceUtf8 sem executar script serializado ou ler Test WIP | exit0; keys e diretórios listados |
| E4 — leitura estática + `python3 -c` stdlib de integridade | Congelar bytes/diffs após implementação e conferir observer preservado | exit0; seis fontes regulares, manifesto e dois blocos iguais ao parent |
| E5 — `functions.patch` dos records e conferência read/hash | Entregar proveniência e stop criterion, não repetir gate | registro próprio; selagem final pelo hash de seus inputs |

Leituras de declarações instaladas limitaram-se às APIs públicas de factory/DB e
tipos; não foram importadas/executadas. **Zero lint/TSC/noEmit/test/pretest/build,
DB/probe, npm/install, emissão, subprocesso de produto ou subagente.** A execução
dos coletores Python acima é somente leitura/hash/JSON/diff em RAM. Outputs antigos
dist/.test-dist/receipts não foram lidos, executados ou limpos.

Falhas próprias de instrumentação: `/Users/satanare/RTK.md` e os três caminhos
`docs/framework/{coding-standards,tech-stack,source-tree}.md` não existem. O glob
dos fallbacks também não encontrou arquivos. Não são findings do produto; usaram-se
AGENTS/constitution, desenho e fontes reais, sem rerun de compiler/teste/probe.

Nenhum TMP/arquivo auxiliar, child de produto, PID/PGID gerenciado, Pool/client/
socket/DB/fixture/lease foi criado por esta frente; portanto nenhum recurso externo
próprio restou para cleanup. Não há cleanup inferido por teardown de banco alheio.

## Próxima fronteira, sem execução autorizada ao autor

Aguardar também Test8 FINAL, congelar grafo completo e entregar ao QA independente.
QA deve executar uma rodada do desenho§11C pelos pipelines originais, preservando
16 negativos009 e os controles/matriz; admitir/revisar o instrumento nativo novo
antes das provas AC3 root/savepoint/COMMIT/sinais. Nenhum teste em WIP foi usado.
Não há blocker de implementação localizado nesta autoria; falha futura deve ser
registrada sobre o novo freeze, nunca corrigida mediante relaxamento de contrato.

Pins/flags não foram alterados: Node26.13.0, TS7.0.2, Drizzle1.0.0-rc.5,
pg-types8.23.1, strict/EOPT e skipLibCheck:false. **Não foi executada uma nova
verificação desses alvos.** G3 exige native1/exact7 e não TSC PASS; G4/G5 sem waiver.

Limites preservados: handles/queries já retidos não são revogados; SQL hostil não é
sandboxed; trabalho async arbitrário não é rastreado; callbacks devem aguardar suas
queries; não há promessa de cancelamento SQL/HTTP ou proteção de recursos externos.
Erros externos continuam opacos e potencialmente sensíveis; a aplicação deve tratar
logs/responses na sua boundary. Nenhum segredo/erro vendor foi serializado aqui.

Memória consultada: **sim** — briefing/handoff-list e consulta dirigida anterior;
checkpoint, ADR/desenho e evidências históricas reaproveitados. Probe07f0 já provou
o ocultamento antigo; não repetido. Handoffs de coordenação/owners em andamento não
foram consumidos para substituir o despacho atual. Nenhuma página durável foi escrita.
