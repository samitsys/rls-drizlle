# Revisão independente da proposta arquitetural — Etapa 2

Data: **04/11/2026**. Gate **documental da proposta: CONCERNS**.
Não é QA do produto, aprovação de segurança, compatibilidade ou autorização de implementação/release.

**Estado vigente após re-review: PASS_DOCUMENTARY_ONLY**, conforme seção final. O parecer CONCERNS e os findings abaixo são preservados como histórico da primeira leitura.

## Parecer

A direção de transação explícita com `tx` nativo é **implementável em princípio por APIs públicas**: authorizer aguardado, identidade canônica capturada, ALS privado por instância, transação/conexão única, preflight, setter LOCAL e callback tipado. Não exige interceptação universal, monkey-patch, parser de schemas ou revogação mágica de handles. A alternativa facade foi corretamente adiada; o cliente base não ganha proteção por proximidade lexical.

**Não está demonstrada uma lane implementável/distribuível que satisfaça todos os contratos atuais.** Além do G3 já bloqueado pelos tipos upstream, é necessário fechar o desenho de aquisição/cleanup do client, restringir cache no DB fornecido e reconciliar os contratos abaixo. São correções delimitadas; não justificam reescrever o ORM ou ampliar o produto.

## Fontes e limites

- Leitura integral de `AGENTS.md`, `.aiox-core/constitution.md`, `docs/architecture.md` e dos quatro relatórios solicitados em `docs/planning/`: `security-review.md`, `verification-strategy.md`, `stack-validation.md`, `postgres-feasibility.md`.
- Apoio: convenções da matriz `docs/research/03-feature-parity-matrix.md`; propostas P1-H1/H3/H4/H7/H10/H11 e P2-M1 em `docs/research/05-recommended-improvements.md`; checklist da skill `architect-first` em `.claude/skills/architect-first/references/architecture-checklist.md`.
- Conferência local de evidência: `evidence/postgres-results.json`, trechos de `evidence/postgres-feasibility.mjs`, `evidence/stack-dist-tags.json` e JS/declarations preservados em `evidence/stack-upstream-artifacts.json`. Paths `evidence/` nesta revisão são relativos a `docs/planning/`. Inspecionar código upstream para avaliar viabilidade **não significa depender de seus internals no produto**.
- Revisão da edição de `architecture.md` com 390 linhas. Referências de linha são dessa leitura; documentos têm edição concorrente por outros responsáveis. Nenhum aceite depende de entrega futura de matrizes/DAG; sua completude não foi atestada aqui.
- Sem README, manifesto raiz da biblioteca ou `docs/decisions/`. `git status --short` retornou exit 128, `not a git repository`; não há diff Git integral disponível. `RTK.md` herdado não foi encontrado. Consulta global de memória específica para `rls-drizzle`/arquitetura não retornou hits; memória não substituiu as fontes locais.
- Versões são evidência preservada de outros probes, **não reconfirmação remota independente desta revisão**. Não foi refeita a auditoria da referência `@nestarc/tenancy@0.16.3`, SHA `81f97585b706289709ed51a68e242cc78e1c02fe`; não se afirma paridade.

## Findings

Severidade mede lacuna de **desenho/evidência**, não vulnerabilidade explorada de biblioteca existente. Todos permanecem abertos nesta revisão; recomendações não alteram os contratos de outros documentos automaticamente.

### AR-01 — Alta: lifecycle público ainda não satisfaz cleanup e erro original

**Trechos:** `architecture.md:210` promete “erro original da aplicação propaga”; `verification-strategy.md:65` exige que o pool não receba conexão comprovadamente inválida; `security-review.md:209–211` exige prova de descarte/cleanup por APIs públicas.

O snapshot `stack-upstream-artifacts.json`, chave `node-postgres/session.js:180–194`, contém:

```js
await tx.execute(sql`begin${config ? sql` ${tx.getTransactionConfigSQL(config)}` : void 0}`);
try {
  const result = await transaction(tx);
  await tx.execute(sql`commit`);
  return result;
} catch (error) {
  await tx.execute(sql`rollback`);
  throw error;
} finally {
  if (isPool) session.client.release();
}
```

`BEGIN` está fora do `try/finally`; sua rejeição não passa por esse release. Rollback rejeitado substitui o erro anterior, e o finally não solicita `release(true)`. Isso **não prova** reutilização perigosa em todos os erros: pg pode retirar conexões em alguns caminhos. Prova que delegar simplesmente ao `db.transaction` não demonstra os contratos fortes.

**Correção de desenho:** definir ownership do client por unidade e política conservadora para resultado/saúde incertos. Avaliar aquisição `pool.connect()`, DB associado ao client por factory pública `drizzle(client, { schema })` e release/descarte sob finally externo. Isso requer ajustar o atual contrato “consumer fornece DB já criado” (`architecture.md:232–234`), não extrair session/client de campos privados. Delimitar preservação do erro original quando cleanup também falha; preservar ambos por mecanismo próprio definido, sem fingir conhecer fases ocultas do adapter. Sem alternativa pública demonstrada, manter a lane bloqueada para essas garantias.

**Teste futuro:** falhas de BEGIN, callback+ROLLBACK, COMMIT/conexão perdida, contagem de aquisições/releases/descarte e novo uso do pool. Mock de controle cobre decisões; PostgreSQL descartável cobre estado real. Resultado indeterminado nunca vira retry automático.

### AR-02 — Alta, condicional: DB configurado com cache não foi excluído

**Trechos:** `architecture.md:232` aceita DB “já criado”; `:257` apenas diz que cache não é dependência do núcleo; `:79` descreve execução pelo tx. O snapshot público `node-postgres/driver.d.ts` aceita `cache?: Cache`; `node-postgres/session.js:112–125` passa SQL/params a `queryWithCache` antes do `client.query`.

O mesmo SELECT/params pode ser usado em A e B, enquanto a identidade é GUC, não parâmetro desse SELECT. Logo, fornecer um DB com cache de resultados não tenant-aware invalida a inferência de que toda leitura pelo tx necessariamente alcança o RLS. O probe cria `drizzle(pool, { schema })` sem cache (`postgres-feasibility.mjs:27`); não demonstrou essa combinação. Não se afirma aqui vazamento executado nem comportamento universal de todo cache.

**Correção de desenho:** perfil inicial exige DB/factory **sem cache de resultados**; proibir opt-in de query cache no callback. Não inspecionar campos privados para certificar configuração. Se o consumidor fornece DB arbitrário, declarar essa pré-condição confiável e sua não verificabilidade, ou construir adapter por configuração pública controlada. Cache tenant-aware fica fora da garantia até lane específica, incluindo invalidação e identidade canônica.

**Teste futuro:** A aquece SELECT idêntico ao de B e vice-versa; verificar resultados e quantidade de queries reais. Controle com cache incompatível deve demonstrar o limite, não receber selo de isolamento.

### AR-03 — Média: assinaturas ilustrativas e ensaiadas ainda divergem

**Trechos:** `architecture.md:130–141` define `tenantId: string`; `security-review.md:55–82` usa `tenant: unknown`. A arquitetura exige segundo argumento `{ tenantId }` no callback (`:166–172`), mas a assinatura final preservada de `stack-validation.md:154–162` recebe apenas `tx`.

O relatório de stack chama corretamente os nomes de candidatos, mas a arquitetura remete a ele como assinatura candidata/testes: **o callback com metadata canônica não foi ensaiado naquele probe**. Não se deve ampliar o resultado observado por equivalência presumida.

**Correção de desenho:** declarar a seção 5 da arquitetura como contrato-alvo único e marcar os outros trechos como versões anteriores/ilustrativas. Atualizar futuramente a fixture para `(tx, tenant)` e os nomes escolhidos, sem reclassificar a compilação com 70 erros como PASS.

**Teste futuro:** candidato diferente do canônico; writes usam só metadata copiada; mutação de input/retorno após resolução não muda GUC/metadata; tentativas de atribuição a metadata falham nos tipos e não alteram o estado runtime. Revalidar inferência/resultados e erros negativos no consumidor integral.

### AR-04 — Média: contexto privado e fluxo inicial têm duas leituras

**Trechos:** `architecture.md:88–99` fala em “contexto confiável estabelecido” antes do executor e em ausência de contexto como falha. Já `:188–199` cria frame privado durante `authorizing`, depois da entrada com access explícito. `:193` menciona “acesso público ao contexto ... read-only”; o parecer `security-review.md:9` recomenda ALS exclusivamente interno/read-only.

O contrato detalhado é mais seguro e não depende de ALS previamente autorizado. O fluxo resumido, porém, ainda pode induzir middleware/setter público ou recusa de toda primeira chamada sem store ambiente.

**Correção de desenho:** reescrever o fluxo como access explícito → frame privado authorizing → authorizer → identidade canônica → tx. Preferir somente metadata do callback no núcleo inicial; se houver getter público, definir export, valores em authorizing/closed/fora de scope e garantir que nunca seja credencial. Isso não requer novo middleware.

**Teste futuro:** primeira chamada com access válido e sem store funciona; store ambiente não substitui authorizer; reentrada A→A/A→B inclusive no authorizer falha antes de nova autorização/conexão; descendente fechado recebe `TENANT_SCOPE_CLOSED`; paralelismo independente não é bloqueado por flag global.

### AR-05 — Média: boundary de DI/duplicação exige delimitação verificável

**Trechos:** `architecture.md:235–239` promete que “registros duplicados conflitantes falham”, ao mesmo tempo que storage é por instância e não unificado por `Symbol.for`. `security-review.md:99` exige reentrada detectável por outros providers do mesmo boundary. `verification-strategy.md:73–74` prevê dois registros, cópias e application contexts.

Não há contradição em instâncias independentes, mas não foi definido como reconhecer o **mesmo boundary** nem se a rejeição alcança cópias físicas do pacote. ALS privado não enxerga automaticamente uma segunda instância; nome igual de token não resolve isso. Também não está aprovado o lifecycle de authorizer request-scoped.

**Correção de desenho:** limitar a garantia a um registro/executor compartilhado por aplicação via providers/exports públicos conhecidos. Duplicação detectada deve falhar; cópias não detectáveis não recebem promessa de coordenação/reentry global. Não criar registry global nem inspecionar internals Nest. Definir suporte inicial a authorizer singleton com principal explícito, ou desenhar resolução request-scoped separadamente antes de anunciá-la.

**Teste futuro:** dois imports do mesmo registro, dois registros conflitantes, duas cópias físicas e dois application contexts; verificar DI efetiva, mesma instância onde exigido e independência onde permitida. Caso não suportado deve ter limite explícito, não “funciona por Symbol.for”.

### AR-06 — Média: alcance dos probes de doctor está ambíguo

**Trechos:** `verification-strategy.md:93–95` diz “probes com efeitos ... opt-in, transacionais”; `security-review.md:243–248` limita doctor a catálogo/leitura revisada, **sem writes/seed**. Transacional/rollback não torna qualquer efeito seguro.

**Correção de desenho:** para o perfil descrito, explicitar probes de leitura opt-in em sessão dedicada READ ONLY, sem DDL/DML/seed ou execução arbitrária de funções. Testes de escrita pertencem ao harness descartável de integração, não ao doctor de um alvo informado. CLI continua separada do núcleo.

**Teste futuro:** flags inválidas antes de conectar; nenhum write/admin executado; ausência de fixtures/oráculo ou catálogo incompleto resulta `inconclusive`. Saídas não se apresentam como QA integral.

## Contratos coerentes e evidência ainda não transferível

| Área | Parecer da proposta / limite |
| --- | --- |
| Autoridade/canônico | Authorizer obrigatório sem allow-all, principal `unknown` não autenticado por tipo, retorno canônico único e sem releitura do candidato: coerente. AUTH-01 “principal não verificado” exige validação **pelo authorizer da aplicação**, não detecção mágica pelo core. |
| Reentry/ALS | Frame desde authorizing, fechamento em finally e proibição de `disable()` por request: implementáveis por API Node pública; nenhum probe testou o executor inexistente. AR-04/05 delimitam ambiguidade, não demonstram bug runtime. |
| GUC/preflight | Mesma tx, parâmetros e recusa de valor não vazio, inclusive igual ao tenant: coerente. Preflight é novo aceite, **não um dos 22 casos**; não limpa pool nem impede GUC alterado no callback. TEXT/UUID têm igualdade distinta; UUID/custom key ainda não executados. |
| Native tx/lifetime | Savepoints depois do setter, sem reentry do executor; aguardar todo trabalho, sem retenção/detached/cancelamento garantido: limites honestos. Caracterizar também nesting concorrente; não presumir savepoints independentes em `Promise.all`. AR-01 permanece relevante para falhas. |
| Role trust | Runtime direto sem super/BYPASSRLS/ownership recuperável, session_user/memberships/SET ROLE e policies permissivas: perfil coerente. Template FORCE não torna owner confiável. O probe não demonstrou todos os caminhos de privilégios, views/definer ou ambientes de produção. |
| Escritas | Tenant explícito e WITH CHECK, sem injeção, constraints do consumidor e limites FK/unique: coerentes; upsert próprio do probe não prova todas as branches cross-tenant/DO NOTHING/default/UUID. |
| ESM/tipos | ESM único/NodeNext/imports `.js`, peers delimitados e sem segundo grafo CJS: plausível por APIs públicas. CJS upstream via require(ESM) em Node26 não obriga suporte CJS desta biblioteca. `NodePgTransaction` e tipos de schema são exports públicos, não garantia de programa strict aprovado. |

**Blocker de evidência mantido:** `stack-validation.md:7–9,220` registra 70 diagnósticos upstream tanto em TS7 quanto TS6, inclusive import mínimo; zero diagnóstico local e controles negativos úteis **não aprovam** o consumidor. G3 só sai com compilação integral exit 0, `strict:true`, `skipLibCheck:false`, build e consumidor do artefato. Não usar downgrade, RC, shims ou flags para ocultar o blocker sem decisão explícita.

**Alvos, não suporte:** dist-tags preservados às `15:31:32Z–15:31:33Z` mostram Nest `12.3.3` e Drizzle `0.45.4` como latest estáveis, separados dos RC/beta. Probes declaram execução em Node **26.13.0** e pg **8.23.1**; evidência PostgreSQL usa **18.6**. Reconfirmar estáveis antes de fixar/validar nova lane. Engines/install sem scripts não substituem build, HTTP, pack/consumer ou compatibilidade de produto.

**22 casos upstream:** `postgres-results.json` registra 22 aprovados, com três controles de limite: SQL troca GUC, setting persistente reaparece e root builder não segue tx. Não são 22 testes da biblioteca nem 22 proteções; não cobrem authorizer, ALS próprio, preflight, Nest HTTP, cleanup falho, UUID, PgBouncer ou tarball. Nenhum resultado foi reexecutado nesta revisão.

## Checklist arquitetural adaptado à biblioteca

Estados abaixo avaliam documentos/desenho, não execução do produto. Requisitos canônicos: `AGENTS.md` + auditoria; **não criar PRD, UI, endpoints de negócio, SLA ou percentual de cobertura fictícios** para satisfazer um template.

| Item da skill / adaptação | Estado |
| --- | --- |
| Map before modify: estado atual, componentes e fluxo | Atendido documentalmente; biblioteca inexistente explicitada. |
| Requisitos/baseline/trade-offs | Atendido no recorte: transação explícita versus facade/interceptação; decisões D01–D10. Auditoria é insumo, não obrigação de copiar 292 capacidades. Disposição integral/DAG não atestados nesta delegação. |
| Contratos de identidade, conexão e API | **CONCERNS AR-01–05**; public APIs plausíveis, sem lane completa aprovada. |
| Modularidade/zero coupling adaptado | Limites lógicos context/drizzle/nest/testing/cli claros, website independente; independência de integrações opcionais planejada, não medida por script sobre código inexistente. Acoplamento intencional ao adapter pg não é dependência oculta. |
| Configuração adaptada | Bootstrap tipado/DI, snapshot imutável, chave/tipo compartilhados; não impor parser YAML runtime ou arquivo extra sem necessidade da biblioteca. Invariantes de segurança não viram flags de bypass. |
| Testes/riscos/observação | Plano por superfície, harness novo sem DSN herdado, sanitização, pack e limites explícitos. **AR-01/02/06** precisam de aceite correspondente; sem logs de principal/token como ferramenta de debug. |
| Compatibilidade/distribuição | **G3 bloqueado**, não PASS. ESM/pg são direções; nenhuma declaração de suporte por peer range ou docs vivas. |
| Validação multiperspectiva | Revisão security e esta revisão são insumos independentes; não equivalem a assinatura de PO/usuário/QA nem autorizam implementação. Não houve novo spawn. |
| Readiness | Planejamento pode ser encerrado **com ressalvas registradas**, não como desenho integralmente sem pendências. Reconciliar findings antes de stories que dependam deles; G3/G4/G5 continuam gates próprios. |

## Execução desta revisão e encaminhamento

Somente leituras não secretas, consulta Git/memória read-only, extração textual de JSON preservado e criação deste arquivo por **patch**. Não foram lidos `.env`, `.env.example` ou `.npmrc` de usuário. Nenhum DB, teste que acesse alvos, instalação, produto, website, story, configuração ou documento de outro responsável foi alterado; nenhum recurso remoto foi modificado.

Validação documental com Python: seis IDs AR únicos/ordenados, fences balanceadas, fontes locais presentes e contagens preservadas de 22 casos/três limites consistentes; sem erro. Isso não compila tipos nem valida SQL, runtime ou produto.

`npm run lint`, `npm run typecheck`, `npm test`, build/pack, testes de segurança e validação de runtime **não executados** nesta revisão. Não há manifesto da biblioteca para convertê-los em PASS; testes do website não seriam substitutos.

**Ao coordenador:** manter A/pg/ESM como direção proposta; reconciliar AR-03/04/06 editorialmente, decidir boundary AR-05 e resolver por desenho público AR-01/02. Preservar os blockers/limites de evidência acima. Este parecer é **CONCERNS exclusivamente documental**, não QA de produto nem aprovação humana.

## Re-review após incorporação AR-01–06 — 04/11/2026

**Veredito vigente: PASS_DOCUMENTARY_ONLY para o desenho e a conclusão documental do planejamento.** Não encontrei novo blocker de desenho no recorte revisado. Os seis findings históricos estão **resolvidos documentalmente**, não aprovados como comportamento implementado. Resolver G3 **não é condição para este parecer documental**; G3 continua bloqueando compatibilidade/distribuição do futuro produto.

### Fontes relidas e deltas conferidos

Relidos integralmente `docs/architecture.md` (438 linhas), `verification-strategy.md`, `decision-review.md`, `cli-contract.md`, `scope-and-sequencing.md`, ambos os TSVs de disposição, `stack-validation.md` e `postgres-feasibility.md`. Conferidos `evidence/client-lease-feasibility.mjs`, `client-lease-results.json`, registro do processo no `postgres-feasibility.log`, `postgres-run.json`, `stack-metadata-results.json` e trecho da assinatura/fixture em `stack-metadata-fixtures.txt`. Paths sem prefixo nesta seção são relativos a `docs/planning/`. Não foram executadas as fontes de probes nem refeitas consultas de versões remotas.

| Finding histórico | Resolução documental verificada | Limite que permanece |
| --- | --- | --- |
| AR-01 | D11 e arquitetura §§6–7: Pool dedicado + schema; `pool.connect()` → `drizzle(client, { schema })` público; finally externo inclui construção/BEGIN; sucesso libera uma vez, falha descarta conservadoramente. Captura primário e agrega falhas transacionais/cleanup distintas; erro após commit não é chamado de rollback. | Provar no executor real aquisição/release, descarte, composição de erros e estados indeterminados. Não acessar session privada nem acrescentar retry automático. |
| AR-02 | Arquitetura §7 e CACHE-01 excluem DB/factory arbitrário, result cache e opt-in de query cache; construção controlada sem logger SQL automático. | Controle de cache incompatível A/B não foi executado; cache externo não recebe proteção RLS. Nenhuma promessa contra código confiável que viole o contrato nativo. |
| AR-03 | Contrato-alvo único `access.tenantId`, callback `(tx, tenant)`; `decision-review.md:38` classifica o exemplo security como histórico. Stack §5 e S35–S40 ensaiam metadata read-only e write a partir dela. | Compilação integral continua falha. Readonly TS não prova freeze, origem canônica, await de autorização ou resistência a mutação runtime. |
| AR-04 | Fluxo explícito em `architecture.md:88–100`; frame desde authorizing e nenhum getter/export público (`:194–201`), somente metadata no callback. | Primeiro ingresso sem store, reentry durante authorizer, closed e paralelismo precisam de testes próprios. ALS não revoga handles. |
| AR-05 | `architecture.md:247–254` delimita um executor/contexto por boundary suportado, authorizer singleton; cópias físicas independentes não têm suporte de coordenação e apps independentes não compartilham estado. | DI real, duplicações detectáveis e exports ainda precisam de consumer; não há detecção global por Symbol.for nem generics reificados por Nest. |
| AR-06 | Verificação §4 e `cli-contract.md:38–54`: catálogo read-only; leitura A/B futura opt-in em READ ONLY dedicado; sem DDL/DML/seed/funções arbitrárias. | Contract tests, limpeza/cancelamento e diagnósticos reais futuros. Catálogo conforme não aprova auth, writes ou isolamento integral. |

D11 é uma solução pública plausível para o problema identificado: a posse do PoolClient permanece fora da transação Drizzle e não depende de seu finally interno. A política de descartar inclusive erro de negócio tem custo de conexão explícito, mas evita presumir saúde do client. Falha do próprio release deve ser preservada, sem segunda liberação automática ou alegação de recuperação garantida. Esse aceite de desenho não presume que a biblioteca já implementa tais caminhos.

### Evidência adicional: natureza e contagem

- **Lease: 5/5**, dos quais **três PostgreSQL real e dois controles fake**. Fonte e log são consistentes com sucesso, BEGIN inválido/descarte, callback com descarte/nova conexão e os controles de release único/primário+ROLLBACK. O fake não demonstra falha de rollback em servidor real. A fixture não cobre COMMIT perdido, release que lança, authorizer, ALS da biblioteca ou consumidor empacotado; não é implementação do executor.
- A fixture de lease bem-sucedida agora exercita um preflight de ausência antes do setter. Isso acrescenta viabilidade upstream delimitada, **não** prova a recusa de todo setting preexistente, override/UUID ou preflight do produto. A afirmação histórica de que o preflight não integrava os 22 casos continua correta.
- **S35/S36:** 70 upstream/zero locais; **S37/S38:** 70+uma rejeição de mutation; **S39/S40:** 70+nove rejeições esperadas. Todos os typechecks integrais permanecem com exit não zero. Os controles confirmam limites de tipos, não aprovação de compatibilidade. Node26 e últimas estáveis continuam os alvos obrigatórios registrados, sem downgrade/RC/skipLibCheck como solução implícita.
- Os **22 casos upstream** foram repetidos, não convertidos em 44 casos distintos. Não somar os cinco de lease como se fossem cinco testes PostgreSQL: dois são fake. Nenhum desses resultados é teste de produto. `postgres-run.json` registra cleanup dos recursos próprios da execução adicional.

### Matrizes, DAG e checklist atualizado

Conferência offline independente confirmou conjuntos exatos de **292 capacidades/72 melhorias**, IDs únicos, original_id preservado, joins sem capacidades inexistentes, campos completos e `PENDENTE_ACEITE`. A disposição mantém recortes como propostas, sem convertê-los em paridade entregue. P1-25 está em X07; metadata do callback não exige decorator que dependa de contexto autorizado antes da unidade explícita.

O DAG separa contrato, implementação e prova: harness antes de execução destrutiva; contexto/schema antes do executor; candidato U08 antes de U09; falha gera nova revisão/digest, não dependência circular impossível. Expansões não impõem arestas de retorno ao núcleo. A correspondência local `PO-*` → G2/G3/G4/G5 é explícita em `scope-and-sequencing.md:191`; PO-6 não é confundido com G6. Esses gates continuam futuros, não executados pela existência do plano.

Checklist adaptado: estado/fluxos, alternativas, contratos canônicos, configuração imutável, ownership público, modularidade, recorte rastreável, DAG e plano de evidência estão suficientes **documentalmente**. Não se exige PRD/UI, YAML runtime, script de coupling sobre biblioteca inexistente ou números de desempenho inventados. Aprovação humana de recorte/release não é presumida por esta revisão.

### Observações editoriais não bloqueantes

1. `architecture.md:103,115–116` ainda conserva “ausência de contexto”/“contrato ... precisa ser definido”. Ler conforme §5: access/authorizer são obrigatórios e o próprio executor cria o frame; não exigir ALS preexistente. Recomenda-se atualizar a redação, sem mudar o desenho já explícito.
2. `capability-disposition.tsv`, P1-20, mantém “Leitura nullable” como CORE, embora não exista getter público inicial. Para esta conclusão prevalece o contrato canônico: observação interna/metadata, nunca novo getter implícito; recomenda-se explicitar essa adaptação ou adiar o getter literal. P1-21 já pode ser atendido pela recusa de ausência na API explícita.
3. `stack-validation.md:88` chama S30–S34 de snapshots finais, mas §5 declara corretamente S35–S40 como sucessores; `postgres-feasibility.md:137` ainda diz cleanup “nas duas tentativas” após relatar a terceira. Evidência posterior resolve a leitura; recomenda-se ajustar esses resumos históricos, sem ampliar a cobertura.

Esses pontos não exigem mudança estrutural, não autorizam suporte adicional e **não mantêm AR-01–06 abertos como blockers de desenho**. Testes futuros de SQL/GUC, roles recuperáveis, UUID, nesting/lifetime, cancelamento, DI/HTTP e tarball continuam obrigatórios para as garantias correspondentes; sua ausência nesta fase não reprova a conclusão documental.

**Execução do re-review:** somente leitura, verificações documentais offline com Python/JSON/CSV e patch deste relatório; verificações de conjuntos/joins e contagens real/fake/diagnósticos sem erro. Nenhum DB, probe, compilador, npm gate, build/pack, instalação ou teste de produto foi executado. Nenhuma fonte, outro documento, segredo, recurso remoto ou produto foi alterado. **Ao coordenador: planejamento revisado PASS_DOCUMENTARY_ONLY; G3 permanece bloqueado e nenhum QA de produto foi concedido.**
