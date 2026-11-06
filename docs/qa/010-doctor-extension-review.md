# QA010 — delta da extensão doctor013 no harness base

**`COMPONENT_STATIC_REVIEW_CONCERNS` — um finding MEDIUM.** Recorte: extensão
Data013, não host helper, CLI de produção, QA-A global ou aprovação010Done/G4/G5.

## F010-DOCTOR-CASE-RACE-01 — MEDIUM

**Owner:** Data010. **Local:**
`packages/tenancy/tests/support/postgres-harness.ts:423–430`.

O contrato em `docs/implementation/013-doctor-fixture-handoff.md:28–34` promete
**um caso por fixture, inclusive baseline**, recusando segunda configuração.
Não declara precondição de chamadas serializadas. O check da linha427 ocorre
antes do await da428; a reserva só ocorre na430, sem recheck após o await.

### Prova por interleaving do source congelado

Com uma fixture RLS pronta, owned e validações bem-sucedidas:

| Passo | Chamada A | Chamada B |
| --- | --- | --- |
| 1 | check doctorCase undefined passa | — |
| 2 | aguarda verifyContainer | — |
| 3 | — | check doctorCase undefined passa |
| 4 | — | aguarda verifyContainer |
| 5 | validação resolve; atribui baseline; retorna | — |
| 6 | — | validação resolve; atribui baseline; retorna |

**Esperado:** no máximo uma configuração aceita; a outra rejeita
`DOCTOR_CASE_ALREADY_CONFIGURED`. **Caminho permitido pelo código:** ambas
baseline/baseline retornam; com casos mutantes, duas configurações também podem
chegar à execução. Cada SQL ainda passa pela validação de ownership própria.

Isto é **argumento estático sobre o método original**, não reprodução runtime,
função espelhada executada ou resultado de FakeDocker. A ordem é suficientemente
explícita; não foi necessário compilar/rodar um novo teste para registrar o finding.

**Impacto proporcional:** consistência/independência das contraprovas privadas
quando chamadas se sobrepõem na mesma fixture. Não demonstra acesso a recurso
alheio, SQL arbitrário ou falha cross-tenant de produção. Os37 runs históricos
usaram um caso por fixture e **não são invalidados** por esse interleaving novo.

**Correção/regressão requerida ao owner:** reservar/serializar atomicamente a
capacidade, preservando validação antes de SQL. Adicionar teste focal sem DB,
por método público + FakeDocker com barreira de inspeção: baseline/baseline e
baseline/caso mutante sobrepostos; exigir um sucesso, uma rejeição específica e
no máximo uma mutação administrativa. Não exige repetir80 unitários/37 PG aqui.
Nenhum source foi corrigido nesta revisão.

## Delta e boundary preservado

Hashes atuais coincidem com bytes e diffs finais de `013-fixtures.json`:

| Fonte em `packages/tenancy/tests/` | SHA-256 |
| --- | --- |
| `support/postgres-harness.ts` | `3d79b73d132a358dee3fd26d1c703a54b2bba32e82c6e6fb83e85058e6860a17` |
| `support/doctor-fixture-cases.ts` | `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4` |
| `postgres-harness.test.ts` | `09f024f721997bde51abb517f330044162610a6762cac00a34347794ffd99fe4` |

Os três diffs reconstruíram exatamente os bytes. Remover **somente** os imports,
campo doctorCase, código safeCode novo e método configureDoctorCase produz
byte a byte o harness sealed
`3efd8854b762e5eb4c80e03c1207088157d53de53f8f5972faebade138de32f7`.
Portanto NativeDocker, pin/imagem, daemon/topologia/mounts/endpoint, roles/secrets,
query privado, setup/oracles/counterproofs/cleanup e caminho004 não foram alterados.
Nos testes antigos, a única linha substituída restringe o detector FakeDocker ao
setup fixture_app; nenhum assert antigo foi removido. Casos novos231–248 exercitam
reconfiguração **sequencial**, não cobrem a janela acima.

Inspeção dos novos braços confirmou:
- 37 nomes literais únicos, array frozen e guard typeof-string/igualdade exata,
  sem coerção, JSON/config/SQL/identificadores/target fornecidos pelo caller.
- 37 arms fechados; baseline consome em chamadas sequenciais. SQL selecionado de
  literais, único splice é a variável mutation; BEGIN/COMMIT e query privado que
  revalida o recurso owned antes de cada comando.
- Revoke de catálogos, BYPASS/ownership/memberships, citext, tipo/collation e funções/
  operador/cast shadow operam só no cluster descartável próprio. Nomes/corpos são
  fixos; não há extensão, função, credencial ou endpoint admin escolhidos por input.
- configureDoctorCase não substitui rlsCatalog/oracle baseline para aceitar drift.
  O oracle original continua detectando a mutação, como exige o handoff.

## Provas históricas e limites

`013-fixtures.json`: SHA-256
`0da4702239b02a06543b5f226f1af13a2f51b527e5970bfab50df391d9e233db`.
Conferidos13 raw stdout/stderr por hash;80/80 no output final;37 efeitos únicos
(36+citext incremental),37 pares de IDs e37 traces de Pool fechado antes do
teardown. Ausência é a registrada nos audits históricos, não novo Docker query.

Duas sessões132/133 coincidem exceto PID. Deparse/OIDs/capturas não são aprovação
do matcher: pg_depend não é AST e não enumera built-ins pinned; identidades foram
capturadas separadamente. Persistem limites de cast pinned TEXT→UUID, collation
ICU/não determinística e login admin/SET ROLE. Nenhum positivo de CLI é inferido.

O HIGH antigo de release duplo permanece resolvido no boundary host
`58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae`;
parecer/regressão11 anteriores reaproveitados, sem reabrir ou rerun. Story010
Review e QA-A global pendentes não foram alterados. Fontes013/009 WIP não foram lidas.

## Execuções, cleanup e entrega

| Execução própria | Motivo | Exit |
| --- | --- | ---: |
| Node inline: hashes/shapes dos diffs/audit | Delimitar o novo delta e snapshots | 0 |
| Node inline: diff unitário e metadados | Verificar preservação dos asserts/baseline | 0 |
| Auditor data-only inicial | Comparar hunks/bytes | 1 — **falha própria**, presumiu label /dev/null para arquivo novo; Data usa a/path com baseline vazia |
| Auditor corrigido | Labels explícitos + mesma reconstrução integral | 0 |
| Node inline: hashes de entrega | Selar os registros próprios | 0 |

Correção somente do auditor, sem relaxar hunks/conteúdo. Nenhum rerun de teste,
compiler, gate, DB, instalação, VM ou execução de source do harness. **TMP0,
filhos0, recursos DB0, resíduos próprios0.** Sem subagente/MCP midtask ou handoff
de sessão. Parada pelo finding acionável; QA-A deve considerar sua remediação.

Entregas:
- `docs/qa/evidence/010-doctor-extension-review.json`, SHA-256
  `db6681c7427d8bc4a5553bc514db28e927ae945a360ad11c52d48497c63a77a8`.
- `docs/qa/QA010doctor-extension-audit.mjs`, SHA-256
  `3a5510736a600497a3fad6f2b6bf8309ba256d115abfc16214d0875e20275c34`.

**Memória consultada: sim**, contexto/handoffs e QA010 anteriores reaproveitados;
sem consulta MCP midtask. **G3 parcial; G4/G5 sem waiver.**

## Adendo FINAL — F010-DOCTOR-CASE-RACE-01

**`COMPONENT_FIX_ACCEPTED_PENDING_GLOBAL` — `F010-DOCTOR-CASE-RACE-01`
`CLOSED_BY_HASH`.** Revisão independente do código corrigido e dos registros
RED/GREEN do autor; não é autoaprovação do autor nem execução independente dos
testes. O parecer acima permanece integral como registro histórico do finding.

### Fechamento e preservação do boundary

Em `packages/tenancy/tests/support/postgres-harness.ts:428–433`, o segundo guard
fica depois de `await verifyContainer(true)` e antes da atribuição de doctorCase.
Não existe suspensão assíncrona entre esse check e a atribuição. Na mesma instância,
a primeira continuation que chega a esse trecho consome o caso; outra que tenha
passado pelo guard inicial rejeita `DOCTOR_CASE_ALREADY_CONFIGURED`. Isso vale
independentemente de qual verificação terminar primeiro, para todos os 37 nomes;
não depende da ordem de criação das duas Promises nos testes. Falha de verificação
continua rejeitando antes do consumo, sem garantir sucesso artificial a um caller.

O delta do harness é **exatamente dois comentários e um check**. Sua remoção
reconstrói integralmente o hash anterior `3d79b73d...`, mantendo a prova anterior
de preservação do sealed `3efd8854...`. Unknown input continua recusado antes de
inspect; RLS pronto e ownership permanecem obrigatórios; segunda chamada ordinária
é recusada pelo guard rápido. Consumo precede baseline e mutação, portanto uma
falha mutante não reabre a capacidade. Query privada ainda revalida ownership
antes de SQL; switch, SQL, oracles, cancelamento, NativeDocker e cleanup não mudaram.
Não surgiu API administrativa genérica nem nova garantia de isolamento de produção.

Remover somente o novo bloco dos testes reconstrói integralmente
`09f024f721997bde51abb517f330044162610a6762cac00a34347794ffd99fe4`;
nenhum assert antigo foi relaxado. Enum37 inalterado. Hostfix
`58f87875...` e regressão independente11 seguem como antecedentes, sem rerun.

### Regressões e evidência raw auditadas

- Quatro overlaps por chamadas públicas + FakeDocker async: baseline/baseline,
  baseline/policy-true, policy-true/baseline e policy-true/rls-off. O map síncrono
  inicia ambas antes de aguardar `Promise.allSettled`; o trace imediato exige dois
  network-inspect, comprovando a sobreposição antes do consumo. Sem sleep,
  monkey-patch ou script de snapshot executado pelo reviewer.
- Cada teste exige um fulfillment, uma rejeição específica e SQL integral do
  vencedor: zero para baseline; exatamente uma mutação para vencedor mutante.
  O cenário com dois mutantes garante uma mutação. O quinto teste injeta falha no
  comando mutante e exige retry recusado sem novo inspect/SQL. Ele comprova consumo
  após falha do comando; não simula aplicação SQL parcial em PostgreSQL real.
  Todos os cinco fazem cleanup fake em finally e verificam ausência dos recursos.
- Conferidos **11 comandos autorais**, argv/cwd, stdout/stderr por SHA-256,
  PID/PGID e registros processGroupAbsent. RED completo e GREEN têm **tsc nativo
  exit0**, stdout/stderr vazios, mesmos flags rigorosos, sem waiver: strict=true,
  skipLibCheck=false, exactOptionalPropertyTypes=true e noEmitOnError=true,
  entre os demais flags da base. Cada grafo físico pg-only tem **219 arquivos**,
  sete fontes, sem Drizzle/Nest/source de produto. Dependências/versões e hashes
  dos package.json conferidos, sem instalar ou executar seus binários nesta revisão.
- **RED funcional:** fonte antiga exata + testes novos; quatro overlaps executados,
  exit1, 0 pass/4 fail, todos `2 !== 1`. A falha inicial de preparação do compilador
  não foi tratada como RED funcional.
- **GREEN autoral:** fonte final exata, exit0, **86/86**, zero fail/cancelled/skipped/
  todo. Comparação dos nomes raw demonstra **80 históricos Data + 1 teste host
  preexistente (`host observes leases without assuming their release ownership`)
  + 4 overlaps + 1 falha mutante = 86**. Não é divergência de implementação.
- Duas falhas próprias do autor preservadas: omissão inicial do pacote opcional TS
  da plataforma e expectativa posterior85 no verificador. A segunda foi corrigida
  pela contabilidade, sem novo run de testes/compilador.

Os 37 runs PG históricos continuam somente evidência dos efeitos SQL inalterados;
não foram repetidos nem promovidos a prova de concorrência no banco. A aceitação
limita-se à consistência da capability privada e aos hashes abaixo.

### Hashes finais e vínculo histórico

| Arquivo | SHA-256 |
| --- | --- |
| `packages/tenancy/tests/support/postgres-harness.ts` | `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a` |
| `packages/tenancy/tests/postgres-harness.test.ts` | `20aa41222623381141c07de3a358c9a24177ba79961e07c634dfa0e87c4cf7e0` |
| `packages/tenancy/tests/support/doctor-fixture-cases.ts` | `66ff6ca04bd6ccf3510c06e13b1010f1c936a21ba6ff46a3c8d81e74ad56caf4` |
| `docs/implementation/evidence/010-doctor-case-race-fix.json` (277219 bytes) | `abb51a9c94ea2469663fd61dc01811a66a70f83889e1b24d3ba2384ebe221258` |
| `docs/qa/evidence/010-doctor-extension-review.json` atualizado | `67aef60d1d7baf29db5e7d64883cab921a308ef6a27af1098e9142661012f0bb` |
| `docs/qa/QA010doctor-extension-audit.mjs` atualizado | `8ad454053a80aaaa235b78bf07b670ee33546815e16cd9e2573a6e111692851a` |

Parecer anterior preservado como prefixo byte-idêntico, SHA-256
`d817c4ea5346861a66f45a7500a5fe82270363e631f5fd35b5ecb0c475bb70b7`.
Evidência QA anterior `db6681c7...` e seus sourceHashes históricos permanecem
referenciados; o JSON acrescenta finalSourceHashes/raceFixReview e resolução por
hash ao mesmo ID. O resultado inicial não foi apagado.

### Execuções próprias desta chamada e limites

Todos os comandos abaixo usam
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`. São leitores/hasheadores;
somente o auditor próprio atualiza seu JSON. Nenhum script recuperado foi executado.

| Execução | Motivo | Exit |
| --- | --- | ---: |
| Node inline: shape/hash da evidência final | Delimitar novo record | 0 |
| Node inline: comandos/snapshots/dependências/diff | Inspecionar provas finais | 0 |
| Node inline: configs/RED/GREEN/histórico TAP | Conferir rigor e contagem raw | 0 |
| `docs/qa/QA010doctor-extension-audit.mjs --race-fix` | Novo código/finding: auditoria condicionada antes do fechamento | 0 |
| Node inline: hashes de entrega/vínculos históricos | Selar JSON e auxiliar | 0 |
| Node inline: conferência final | Verificar prefixo histórico, hashes finais e fechamento sem rerun | 0 |

Repetições: motivo **finding/newcode**, não repetição de suítes; nenhuma falha
própria nova ou retrabalho de prompt nesta chamada. Cleanup autoral conferido nos
records e TMP autoral confirmado atualmente ausente. **TMP próprios0, filhos
lançados pelo reviewer0, recursos DB novos0, resíduos próprios0.**

Sem86 rerun,37 PG, host11, instalação, root gates ou MCP/subagentes midtask.
Sem leitura de CLI013/testes011/Nest em escrita, alteração de story, commit ou push.
**Não é010Done, QA-A global, G3 PASS, G4 ou G5.** Regressão86 fica para uma execução
no futuro QA-A global por despacho do coordenador; G3 mantém seu waiver parcial
exato de sete diagnósticos e G4/G5 continuam sem waiver. Independência de autoria
de produção/harness/testes preservada; nenhum finding novo neste delta.

**Memória consultada: sim — resumo e evidências anteriores reaproveitados;
sem nova consulta MCP midtask.**
