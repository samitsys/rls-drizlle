# Dev014 — 11 templates consumer/exemplo FINAL, somente staged

**STAGED_ONLY_CONSUMER_TEMPLATES_AUTHORED_FINAL**. Autoria concluída em TMP;
**não aplicado, instalado, compilado ou executado**. Story014 permanece Draft,
entrega NO-GO, sem QA/G3/G4/G5/Done ou autorização de publicação.

## Continuidade e ownership

Mesma sessão Dev existente, sem agente/supervisor novo. Lidos AGENTS atualizado,
story014/adendo GO e despacho `consumer-template-author` já registrado pelo
coordenador em `.aiox/integrated-execution.json`. Registro lido uma vez, **não
editado/pollado**; somente o coordenador registra conclusão/bloqueio/despachos.

Esta é a primeira autoria desses templates (`previousExecution:null`): inventário
e supply-chain anteriores não continham consumers/exemplo. Não se repetiu sua
triagem, gates ou testes. A truncagem do despacho foi corrigida na mesma frente:
**retrabalho de prompt/falha própria de coordenação**, não finding do produto.

Scope final exclusivo: 11 future targets do adendo, todos **ABSENT/null** antes
e depois, incluindo targets symlink e inspeção de ancestrais. Nenhum deles foi
materializado no checkout. Escritas no repositório: somente este documento e
`evidence/014-staged-consumer-templates.json`; nenhum source/lib/test/script,
manifest/lock/config real, root README, story, QA ou registro compartilhado mudou
por esta autoria. A aplicação011 simultânea de outro owner não foi lida/copied.

## Contratos FINAL reutilizados, sem redesenho

Story014 SHA-256 conferido:
`a5263c6c2ec51df842261329a8470f52432d2ec5e598d19920b465012cfa5623`.

| Contrato arquivado | Manifest FINAL |
| --- | --- |
| Produção011 observerv2, cinco fontes | `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab` |
| Produção012, quatro fontes | `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0` |

Reconstruídos/conferidos em TMP pelos JSONs **imutáveis**, não por rootWIP:
`011-active-client-error-fix.json` (SHA `83989a3b208f25ab7863bd4c93a8b4b644912b7a4d268aed5aa54b1b82ca3ec6`)
e `012-staged-nest.json` (SHA `fa5042be7579609d03f9abaa98362bffa09b12e3cd5173057d4bbf8fb124abb8`).
Root index/contracts vieram do snapshot009 incluído no segundo JSON. Os11 hashes
dos inputs de API, manifests parent e respectivas origens constam da evidência.

APIs usadas como publicadas nesses sources FINAL:

- Root: `TenancyError`/código público, tipos TenantAccessRequest/Authorizer/Metadata.
  Nenhuma classe TenantScope inventada, import opcional ou API privada.
- `/drizzle`: factory `createTenantDatabase`, TenantDatabase/Options; cinco opções
  obrigatórias, transaction(access, work, options?) com tx nativo/metadata/TResult.
- `/nest`: TenancyModule, TENANT_DATABASE, AsyncTenancyOptions com tuple/NoInfer.
  Module/Controller/Inject/route/guard/filter são decorators públicos aplicados como
  funções, sem flags experimentais de decorators ou casts de Pool/tx/DB.

Mantidos nome interno0.0.0/private/UNLICENSED, pins e decisões existentes. Não se
reabriu decisão de pacote/licença/versão/arquitetura. Suposições de autoria: parent
futuro validado fornecerá endpoint/runtime credential da fixture fechada e tgz real
verificado; auth demonstrativa será substituída pela aplicação em produção.

## Conteúdo autorado

### Core-only (3 arquivos)

Importa somente o pacote root e Node, verifica namespace runtime com único export
TenancyError e constrói código **TENANT_ACCESS_REQUIRED** real. Access é exemplo
type-only, não identidade autenticada. Resolver Node observa se Nest/Drizzle/pg
estão disponíveis sem importá-los; não interpreta isso como prova de ausência
física. Manifest não declara opcionais, mas npm pode auto-instalar peers: o future
runner deve inventariar lock/layout efetivos antes de afirmar root independente.

### Consumer Nest (4 arquivos) e exemplo HTTP (4 arquivos)

Main é uma cópia física autossuficiente em cada diretório, **não alias entre
workspaces**. Usa schema/PK/FK compostas compatíveis com Fixture Text, TEXT tenant,
defineRelations nativo RC.5 (inclusive from/to composto), select, relação children
e insert-returning. SQL Data013 foi lido somente como texto/contrato físico e
sentinelas; nenhum seed/DDL/migration/admin SQL foi incluído ou executado.

Auth **DEMONSTRAÇÃO NÃO-PROD**: dois bearer tokens opacos fixos correspondem a
objetos principais privados por aplicação e memberships A/B. Header tenant é
alegação; guard valida membership antes de transaction e authorizer repete a
autorização antes de acquire. Headers não fornecem o principal. Write aceita
somente id inteiro positivo32bit e value bounded256bytes; parser JSON2KiB,
type guards, tenant do body recusado, tenant canônico vindo de metadata.

Pool real dedicado, consumer-owned, somente criado por invocação explícita.
Nenhum autostart/process.env/.env/DATABASE_URL fallback em import. Entrada privada
exige loopback127.0.0.1, fixture_app, endpoint/credential do parent e digest esperado.
Ativação por env exige chamada explícita com env allowlisted + ENABLE=1. Listener
idle de Pool não loga/lança causa; close idempotente interrompe ingressos, aguarda
app.close/work rastreado e depois Pool.end uma vez; primário/cleanup são preservados.
Sem promessa de SQL cancelado por HTTP abort, revogação de handles ou hard abort.

`contracts.types.ts` é **compile-only, funções não invocadas**: NotAny/Equal para
factory/select/returning/relações/metadata/TResult e16 negativos isolados por
`@ts-expect-error`: coluna/relação/valor/resultado/access/metadata/pool/bypass,
snapshot/settingKey, tuple/arity async e seletores proibidos. Não há `@ts-ignore`,
declare module fake, any/casts, callbacks ORM/driver falsos ou import ../src da lib.

README do exemplo descreve lifecycle, auth não-prod, peer auto-install, limites,
instalação futura e CLI pública mínima. Não fixa nome provisório de bin como se
existisse; futuro runner deve obter bin real do tgz, sem npx, sem DSN em argv.
Doctor read-only/exit0 não prova isolamento; só help/inventory/doctor, exits0–5.

## Manifest FINAL de candidatos

SHA-256 do manifesto ordenado por targetPath, JSON compacto UTF-8:
`14b9395ca6aa29b3ace2904358e14a0c0558c9bfe4632fdd1a9fc79a5b6e573c`.
Todos os baselines são null/ausência exigida.

| Target futuro | SHA-256 produzido |
| --- | --- |
| `fixtures/consumers/nest-esm/package.json` | `9692be696ca5e1791c7c611438b9b5d5bd013567a6b54730322f3dfdd472ad96` |
| `fixtures/consumers/nest-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `fixtures/consumers/nest-esm/src/main.ts` | `af58b25e4b9e1805e41cf4ac50123058ceb7eca61307cf750087af39144b931a` |
| `fixtures/consumers/nest-esm/src/contracts.types.ts` | `db6b623d824f4ffc41f79699726838ec33b2b060bfe63f557363342cbfe7f004` |
| `fixtures/consumers/core-only/package.json` | `fab67d8ef62c86276d829ca7d643c7530ff0325524dbaf4d4e1b582bcf6ba0c8` |
| `fixtures/consumers/core-only/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `fixtures/consumers/core-only/src/main.ts` | `bade52b5f3e0461025024ed514d59a70e93b804f59d3f8175187fe8f3457476e` |
| `examples/nest-http/package.json` | `2874e9556d970c91355962ce821f641ca6e2c43c1984c3340a5d661a29a7522c` |
| `examples/nest-http/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `examples/nest-http/src/main.ts` | `af58b25e4b9e1805e41cf4ac50123058ceb7eca61307cf750087af39144b931a` |
| `examples/nest-http/README.md` | `dd005536c039266284741b52edb127f49bc796de26361ae35dbb6446e759aba9` |

[JSON reconstruível](evidence/014-staged-consumer-templates.json): cada target tem
UTF-8 integral/bytes/hash/diff de /dev/null, manifesto, baselines/contratos, pendências
e cleanup. SHA do JSON:
`340aabc2f172f44fb6c67182ff65f33772489688924591049bcff4ac02c10f92`.
Os fontes arquivados de API não foram copiados para nenhum consumer.

## Execuções, instrumentação e cleanup

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Leituras AGENTS/story/despacho/FINALs/design/CLI | primeira autoria: reconciliar escopo e contratos existentes | sem execução de source ou polling |
| Inspeções dirigidas de JSON shape/API/Data | primeira autoria: campos reais e schema/sentinelas independentes | dados estáticos; sem SQL |
| Grep local relations.d.ts | conferir tuple público from/to composto do pin | leitura, sem ORM/TSC |
| `python3 -` setup TMP | conferir11 ABSENT, story, hashes/manifests parent e reconstruirAPI | exit0, AUTHORING_INPUTS_RECONCILED |
| Patches em TMP | primeira autoria; ajustes locais de guard/cleanup/map antes do freeze |11 targets, nenhum aplicado |
| `python3 -` cópia própria/shapes | cópia física do main do exemplo, flags/manifest/placeholder/directives | exit0, ELEVEN_TEMPLATES_STATIC_SHAPE_CHECKED |
| `python3 -` serialização/cleanup | guardar UTF-8/diffs/hashes e remover TMP exato na mesma execução | exit0;11 candidatos e TMP ausente |
| `python3 -` documental final | conferir reconstrução e11 ausências reais depois do cleanup | sem executar candidatos |

Falha própria de instrumentação menor: seletor inicial de source usou `target`
em vez de `targetPath`; saída de shape preservada, corrigido somente o leitor
dirigido sobre o mesmo JSON. Não foi finding de produto e **zero testes/compiler
repetidos**. Retrabalho de prompt do coordenador registrado separadamente.

TMP `dev014-consumer-templates-z0oc1n7e` removido **após serialização dos bytes**;
ausência verificada na mesma execução. Zero child npm/Node/compiler/runtime,
PIDs/PGIDs próprios ativos, node_modules, Pools/clients/sockets/HTTP/DB ou resíduos.
Não há resource ativo a encerrar nem trabalho delegado a aguardar/pollar.

## Limites e próxima fase, não autorizada aqui

- **tgzDigest:null; install/compilation/runtime/E2E PENDING_REAL_ARTIFACT.**
  `file:__014_TGZ_ABSOLUTE_PATH__` é placeholder deliberado; nada de tgz fake.
  Integrador futuro substitui somente a dependência pelo tgz local real verificado.
- Nenhum npm/install/registry lookup/pack/TSC/noEmit/type stripping/JS/HTTP/DB/gate.
  Pins são os prescritos (Node26.13.0/npm11.20.0/TS7.0.2/RC.5/pg8.23.1/Nest12.3.3);
  configs independentes preservam **todos** os flags da base arquivada, inclusive
  strict/EOPT/noUnchecked/noEmitOnError true/skipLibCheck false. Isso não é typecheck.
- Declarações instaladas, peers/tipos transitivos e adapter HTTP devem satisfazer
  o checker real; nenhuma supressão/driver extra poderá mascarar falha futura.
  G3 sete tuplas/native1 não é PASS nem waiver de G5; consumer exige zero próprio.
- Antes de aplicar, confrontar novamente ausência de cada target e hash dos
  contratos. Divergência exige rebase/autorização, nunca overwrite. Apply/pack/
  entrega dependem de012/013 Done e readiness014; AC1–7 não foram alterados.
- DI29 e CLI scoped37+16 são estados reportados pelo coordenador, não resultados
  dos templates; DI OLD011 não é G5 e HTTP parcial012 continua bloqueado no escopo.
- Future runner precisa do **mesmo digest** em instalação/DI/HTTP/PG/bin, fixture
  owned e oracle independente de conjuntos/sentinelas **não vazios** A/B. Texto
  de contrato/sentenças esperadas não é matriz RLS executada ou reporte fabricado.
- Cleanup/lifetimes/requests/sinais reais, supply chain atual e suporte continuam
  por provar. Nome/licença humanos de release permanecem pendentes, sem publish.

Critério de parada atingido:11 candidatos e dois records finais reconstruíveis,
limites explícitos e TMP limpo. **Nenhuma continuação de apply/runtime nesta frente.**
**Memória consultada: sim**, conversa/coordenador/FINALs reutilizados, sem MCP
midtask, novo agente/supervisor, escrita no ledger ou alteração de lifecycle.
