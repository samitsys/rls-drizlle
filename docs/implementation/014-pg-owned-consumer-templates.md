# 014 — Templates pg-owned FINAL, sem apply

**STAGED_PG_OWNED_CONSUMER_TEMPLATES_READY_FOR_REVIEW** — 05/11/2026.
Onze candidatos somente staged; **não QA, execução, suporte ou G5**. Story014
permanece Draft, entrega NO-GO e tgzDigest:null.

## Continuidade e inputs

Mesmo owner/sessão, despacho já registrado `consumer-pg-owned-template-migration`.
Ledger/story/AGENTS/plano somente lidos, sem polling ou nova frente/subagente.
Execução anterior: FINAL014 manifest
`14b9395ca6aa29b3ace2904358e14a0c0558c9bfe4632fdd1a9fc79a5b6e573c`, JSON
`340aabc2f172f44fb6c67182ff65f33772489688924591049bcff4ac02c10f92`.
Motivo novo: **API real alterada**, de tx nativo para contexto próprio; source/review
anteriores não validam esse delta. Não se repetiu review, probe ou teste antigo.

Contrato011 pg-owned: manifest
`f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe`, JSON
`578b01922176af8057f7dc29418d26efbf48ff7684a4b0d1b28fc2e109681126`.
ADR0008 `5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`
e desenho011 `9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`
conferidos. Nest continua o contrato público FINAL012 manifest1eee2604.../
JSONfa5042be..., **não o WIP012**, sem mudança de assinatura pública planejada.

O JSON011 é metadata de seis arquivos/hashes, **não contém sourceUtf8**. Os seis
sources FINAL aplicados coincidiram com afterSha256 antes de ler/copiar e após a
autoria. Snapshot exato desses inputs foi conservado no novo JSON para torná-lo
autocontido; não se inferiu código de hashes nem se leu Test011/Nest012 em WIP.
Archives antigos e QA estático3810863a permaneceram intactos; esse QA não é aceite
dos novos bytes, nem provas antigas011/012 foram transferidas ao novo lifecycle.

## Delta mínimo

- **Mains Nest e exemplo:** somente três acessos por arquivo, `tx.select`,
  `tx.query` e `tx.insert` → `tx.db.select/query/insert`. Cópias físicas continuam
  autossuficientes e idênticas, sem alias de workspace. AuthGuard/membership DEMO,
  schema/oracles, body guards, metadata canônica, Pool/lifecycle/erros não mudaram.
- **Tipos:**16 negativos originais preservados, apenas access path de queries
  migrado. Bloco positivo NotAny/Equal original intacto; acrescentados contexto/
  view exatos, db NotAny, três membros, child TResult/metadata e rollback():never.
  Sete negativos novos: tx.select antigo, lifecycle/client no view, setTransaction,
  db readonly, opções nested e alias savepoint. Total23 **autorados, não checados**.
  O JSON mapeia cada um dos16 originais para statement/linha parent e nova.
- **README:** só acréscimos de contrato/limites. Rollback lança
  `TenancyError('TENANT_TRANSACTION_ROLLBACK')` próprio, não classe Drizzle.
  Savepoint é `tx.transaction(work)` serial da biblioteca, queries via child.db;
  sem nested options/alias de compatibilidade. Não há nova rota/dataflow HTTP.
- **Sete arquivos byte-idênticos:** três manifests, três tsconfigs e core-only
  main. Pins/strict/EOPT/skipfalse/noUnchecked/noEmitOnError, nome privado0.0.0 e
  UNLICENSED preservados. Nenhuma dependência/decisão humana foi reaberta.

Query view é Pick tipado do DB nativo, **não NodePgTransaction**. Getter fechado/
suspenso não revoga DB/builders/prepared retidos, não intercepta SQL hostil e não
é sandbox de GUC/lifecycle. Callbacks confiáveis aguardam queries/children; HTTP
abort não garante cancel SQL. COMMIT sem ACK é desconhecido: sem retry/replay ou
rollback presumido; cleanup falho após COMMIT confirmado não significa rollback.
Erros pg/usuário continuam potencialmente sensíveis, não serializar causas em logs/
HTTP. SafeErrors e cleanup consumer-owned foram mantidos, não comprovados aqui.

## Freeze reconstruível

Manifest dos11 novos candidatos:
`11fa2ca725d7123fb7bc2726d9be598edcdc7c71ea3c93dc65f1c565f2b1d47b`.

| Target alterado | Parent SHA-256 | Novo SHA-256 |
| --- | --- | --- |
| `fixtures/consumers/nest-esm/src/main.ts` | `af58b25e4b9e1805e41cf4ac50123058ceb7eca61307cf750087af39144b931a` | `5c9f04dd38cfc36ff9d5191221c50a9b9d97baff4c085ccafa3e54ed5d145735` |
| `examples/nest-http/src/main.ts` | `af58b25e4b9e1805e41cf4ac50123058ceb7eca61307cf750087af39144b931a` | `5c9f04dd38cfc36ff9d5191221c50a9b9d97baff4c085ccafa3e54ed5d145735` |
| `fixtures/consumers/nest-esm/src/contracts.types.ts` | `db6b623d824f4ffc41f79699726838ec33b2b060bfe63f557363342cbfe7f004` | `08b68ff3f344b43ba62f9c574fd4749fab2dc6c7d73126f62993e0ed6bd7976f` |
| `examples/nest-http/README.md` | `dd005536c039266284741b52edb127f49bc796de26361ae35dbb6446e759aba9` | `63fd5a17e779cd3e3d84189e96beac49357f329790366c394f72561436fcaad6` |

[JSON novo](evidence/014-pg-owned-consumer-templates.json), SHA-256
`fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`,
conserva os11 sourceUtf8/bytes/hash, parent hashes, diffs contextuais, add-diffs
desde root ABSENT, manifesto/recipe e snapshots/origens dos inputs. Todos11 paths
reais e ancestrais conferidos antes/depois: **ausentes, sem symlink**, baseline:null.
Root, consumidor NestJS externo, manifests/locks/pipeline/helpers/tests/QA/archives não foram editados.
Escritas no repo limitadas a este MD e seu JSON novo.

## Execuções e parada

| Execução | Motivo/classificação | Resultado |
| --- | --- | --- |
| Leituras de adendo/ADR/design/FINALs | migração real de API, sem redesenho | leitura estática |
| Python hashes/shapes + lookup dirigido ledger | verificar origens/11ausências e localizar schema atual | exit0; sem polling |
| Python setup TMP | reconstruir parent11 e inputs FINAL hash-matching | exit0, PG_OWNED_TEMPLATE_PARENT_RECONSTRUCTED |
| Patches exclusivamente em TMP | delta4, sete inalterados | nenhum apply |
| Python delta estático | reversão das mudanças recupera types parent; main só3 acessos;16 oracles mantidos | exit0, PG_OWNED_TEMPLATE_STATIC_DELTA_CHECKED |
| Python serialização/cleanup | guardar todos bytes antes de remover TMP exato | exit0; TMP ausente |
| Python documental final | verificar bytes/diffs/manifest/ausências | sem compiler/runtime |

Adaptação de instrumentação, **não finding**: leitores legacy procuravam
`candidates/pendingDispatches`; metadata atual usa `files/afterSha256` e front
dispatched. Corrigida somente a leitura dos mesmos dados; zero testes repetidos.
Limitação de sourceUtf8 no archive011 resolvida por inputs FINAL verificados,
registrados acima. Sem falha de execução de produto ou retrabalho de prompt.

**Zero npm/install/registry/ci/tsc/noEmit/lint/test/build/pack/audit/JS/HTTP/DI/DB/
sinais/gates.** Nenhum placeholder executado/tgz fake. tgzDigest:null e compiler/
runtime PENDING_REAL_ARTIFACT. G3 exact7/native1 não é suporte/TS PASS, G5 exige seu
próprio zero estrito, G4/G5 sem novo waiver e AC3 não foi reduzido nem aprovado.

TMP `dev014-pg-owned-templates-svno9h3a` removido após serializar/conferir os bytes;
ausência confirmada na mesma execução. Zero child de produto/compiler/npm/Node,
PIDs/PGIDs próprios ativos, node_modules, Pool/client/socket/HTTP/DB ou resíduo.

Próximo passo pertence à **revisão estática independente em lote com FINAL012**.
Depois, somente mediante autorização própria: mesmo tgz real em instalação/tipos/
Nest/HTTP/PG/bin, oracles não vazios e cleanup efetivo. Review antigo não valida o
delta. Critério de parada atingido:11 candidatos +2 records +cleanup; nenhuma
continuação de apply/integração/nova frente nesta sessão.

**Memória consultada: sim**, FINAL014/QA3810863a/contratos012 e contexto fornecido
reaproveitados, sem MCP midtask, subagente/supervisor ou escrita no ledger.
