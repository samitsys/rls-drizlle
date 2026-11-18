# Execução integrada — waves até candidato local

Data: 2026-11-04. Preparação: **River / @sm**; validação de prontidão:
**Pax / @po**, na mesma chamada manual. Não é revisão independente de QA.

## 1. Autorização e baseline

O usuário autorizou planejar, despachar manualmente e executar as etapas 1–11,
incluindo integração e mudanças necessárias de manifests. O limite é um candidato
**local**, sem publicação. Este plano não autoriza publish, push, PR, tags,
`git init`, criação de recursos externos ou promoção automática das expansões X.
Esta entrega de preparação cria somente este arquivo e as stories 009–014.

Fontes normativas/técnicas reaproveitadas:

- [AGENTS.md](../../AGENTS.md), [README](../../README.md) e
  [arquitetura, §§4–8](../architecture.md): biblioteca nova, core privado,
  autorização antes da conexão, executor explícito e topologia npm/ESM.
- [Escopo, F01–F17/U00–U11](scope-and-sequencing.md),
  [verificação, §§2–6](verification-strategy.md) e
  [contrato CLI](cli-contract.md): recorte, oracles e gates distintos.
- [ADR 0004](../decisions/0004-drizzle-rc5-target.md) e
  [ADR 0005](../decisions/0005-g3-known-types-waiver.md): pin e exceção exata.
  Atualização vigente: [ADR0007](../decisions/0007-g3-four-ts2420-waiver.md), sete
  tuplas exatas em G3, sem aprovação integral e sem waiver na lane focal pg-only013.
- [004](../stories/004-disposable-postgres-harness.md) e
  [005](../stories/005-verification-corpus.md): harness e corpus existentes,
  não reimplementar nem confundir suas aprovações com SQL/HTTP do produto.

Baseline recebida e conferida na preparação: 002/004/005/007/008 Done;
006 InReview, sob outro QA em paralelo. **Não editar 006 nem seus artefatos**.
Resultado desse QA deve ser incorporado pelo coordenador antes de promover claims;
finding que invalide os snapshots usados interrompe a parte afetada, não se ignora.
Atualização do coordenador: 006 recebeu QA independente PASS da investigação e
está Done, sem findings acionáveis, conforme `docs/qa/gates/006-drizzle-rc5-validation.yml`.
Esse PASS não aprova compilação RC, G3 integral, G4 ou G5.
Core tem contratos, erros e `TenantScope` interno, sem executor/ORM/Nest.
Não há Git: usar hashes de inputs, não inventar commit/reviewed revision Git.

Memória consultada: sim, `Nortrez/rls-drizzle`, briefing/handoffs/query e registro
da conversa atual. Nenhum handoff aberto. Sessões abertas correspondem também a
trabalho paralelo, não autorização para consumir/escrever artefatos de outro agente.
O resumo da conversa não preserva o texto da resposta com os onze títulos;
a tabela abaixo é o **mapeamento operacional do escopo delegado**, não transcrição
literal daquela resposta nem nova ampliação de requisitos.

## 2. Etapas 1–11 e entregas verificáveis

**Atualização posterior 05/11/2026:** 012 Done por QA-C
`907c78a0…ecc2ccf`: DI29/530 suite, HTTP26 por assertions/original exit0 e cleanup.
Etapas operacionais1–8 concluídas (**8/11 nesta tabela**). 014 passou Draft→Ready;
os11 templates FINAL podem ser aplicados por despacho disjunto enquanto o desenho
dos runners instalados é fechado. Pack/runtime exigem seu próprio despacho/freeze
e mesmo digest/G5 sem waiver; não consumir outputs dist antigos.

**Atualização vigente 05/11/2026:** 009/010/011/013 Done. QA-B final011
`69888c85…fd72a4` aceitou AC1–6/G4 no freeze14 `0f400f31…f428299`, sem waiverG4;
G3 permanece native1/exatas7, não tsc PASS. Etapas operacionais1–5 e8 concluídas:
**6/11 nesta tabela operacional**, não percentual de esforço nem a contagem
histórica de etapas originais reportada na conversa. 012 passou Draft→Ready→InProgress e recebe
integrador exclusivo dos oito candidatos FINAL + manifests/lock `/nest`.
QA-C futuro prova DI/HTTP novos sem repetir QA-B imutável; 014 continua Draft até
012/013 Done. Seções staged antigas são proveniência, não bloqueios atuais.
Nenhuma publicação/push/PR ou escrita no consumidor NestJS externo foi autorizada nesta execução.

| Etapa operacional | Entrega | Story / unidade original | Evidência de saída exigida |
| --- | --- | --- | --- |
| 1 | Confirmar baseline, findings 006 e contratos pendentes | Coordenador; 009; U00 | Fontes/hashes e limites de decisão; não refazer probes 003/006 |
| 2 | Bootstrap integrado, pg pinado, type gate e contrato tipado | 009; U01/U08 inicial | Instalação normal, engines, diagnósticos exatos e inferência/negativos |
| 3 | Fixtures RLS e acesso host pg no harness seguro | 010; U02/U04 | TEXT/UUID, login runtime, oracle independente e cleanup |
| 4 | Executor SQL real sobre core privado | 011; U05 | Factory pública RC, lease, preflight/GUC LOCAL e callback tipado |
| 5 | Provar núcleo SQL/G4 | 011; U09 SQL | Matriz AUTH/CTX/SQL/TX/ROLE/CACHE em PostgreSQL real e contraprovas |
| 6 | Integração Nest DI | 012; U06 | forRoot/async factory, tokens/exports e instâncias reais |
| 7 | HTTP real autenticado + SQL | 012; U09 HTTP | AuthGuard → authorizer → SQL, spoofing/concorrência/cancelamento |
| 8 | Inventário/doctor mínimo read-only | 013; U07/G6 mínimo | Contrato de argv/JSON/exit, drift/unsupported e sessão fechada |
| 9 | Build/exports/tarball e consumer externo real | 014; U08/U09 instalado | Mesmo tgz/digest em tipos, DI, HTTP, DB e bin |
| 10 | Exemplo executável e documentação honesta | 014; U10 | Snippets compilados, exemplo pelo tgz, matriz implementado/limites |
| 11 | Supply chain local e decisão sobre candidato | 014; parte local U11/F17 | Conteúdo/deps/licenças/audit/digest, decisão QA; zero publicação |

Não há obrigação de publicar para concluir o recorte local. Nome/escopo/licença
de release continuam humanos; manter `private:true`/metadados internos até decisão.
Transportes, cache, OTel, prepared/poolers, `init`/`check`/active e benchmarks ficam
fora dos claims iniciais; fronteiras nativas expostas continuam exigindo negativos.

## 3. DAG e waves

```text
002 + 007 + 008 --------> 009 Done ───────┐
002 + 004 + 005 --------> 010 Done ───────┤ QA-A delta aceito sob exato7
                                     ├──> 011 Ready (AC3 aberto) ──> QA-B
                                     └──> 013 entrega completa ──────┐
                                               011 Done -> 012 Draft ├─> QA-C
                                               (Nest + HTTP) ────────┘
                                               012+013 Done -> 014 Draft -> QA-D
                                                                  -> candidato local
013 InProgress: baseline offline congelada; código conectado após APPLY010/hashes.
Runtime focal013: pg-only isolado, tsc nativo0/zero erros, recursos owned e cleanup.
Estas liberações não removem as arestas 009/010 -> 013 de entrega completa.
006 Done / QA PASS da investigação; G3 integral/G4/G5 não aprovados por isso.
012 Draft: probe DI FINAL clean; staged Dev/Test em TMP liberado (seção14), sem runtime/apply.
Exceção012 DI-only real em TMP: pipeline009/recibo e Pool inerte (seção15), sem HTTP/SQL/apply.
011 Ready: apply após reviews FINAL observerV2/TestV4, hashes e autorização (seção16).
011 pesquisa upstream única de rollback observável (seção13), sem runtime da biblioteca.
```

`depends_on` das stories registra dependências de entrega; 010 tem dependência de
execução DB em 009, não de autoria. Portanto preparar/escrever 009 e 010 é permitido
em paralelo. Iniciar uma dependente exige pré-requisitos Done e checagem PO do estado
atual, salvo fases explicitamente liberadas de autoria/focal independente: offline010
e offline/conectada pg-only013, com as condições específicas atuais da seção 10.
Pesquisa isolada012 (seção11) é outra liberação, distinta de autoria de produto;
`depends_on:["011"]` e 011 Done continuam exigidos para a integração012.
Autoria staged011 (seção12) também não muda `depends_on:["009","010"]`/Ready:
candidatos em TMP não integram o pacote antes da liberação de apply/base QA-A aceita.
013 preserva `depends_on:["009","010"]` para entrega e metadata informativa de
readiness por fase (`offline_*`, `connected_requires`, `focal_runtime_requires`).
O parser legado não passa a interpretar essa metadata: o despacho da exceção é
manual e restrito; o DAG mecânico de entrega continua com as mesmas sete arestas.

| Wave | Trabalho manual permitido | Barreira / proibido |
| --- | --- | --- |
| A atual | **009 pipeline + 010 Review/freeze + 013 conectada pg-only após handoff**, arquivos disjuntos | Só 009 altera scripts/configs/lock. APPLY010 concluído documentalmente; consumo read-only por hashes, sem esperar QA final010. Extensão Data exige unfreeze específico; focal013 isolado só após tsc nativo0/zero diagnósticos |
| Pesquisa012 paralela | Sexta frente possível: microprobe público Nest12 registry/dedup/hooks/tuple em TMP próprio, sobre o desenho012 concluído | Não é sexta implementação do pacote. Cinco frentes de código já ativas informadas na solicitação; sem source/manifests/lock/outputs compartilhados, executor/Drizzle/DB/HTTP ou promoção Draft |
| Staged012 em vaga útil | Probe012 já FINAL28/28; após despacho, autoria DI real futura em TMP e Test futuro separado, quatro targets cada | Sem repeat do probe, source/exports/manifests/lock compartilhados, emissão/runtime/HTTP/DB. Apply só 011 Done/QA-B/Ready/autorização e hashes; seção14 |
| Execução012 DI-only | Executor distinto dos autores admite candidatas reais completas no TMP e roda somente nest-module.test emitido | Exceção restrita ao NO-GO anterior; pipeline009 inalterado/recibo atual, Pool pg Unix inerte, zero SQL/HTTP/PG, sem apply/QA-C/G5; seção15 |
| Staged011 em slots livres | Após handoff FINAL Architect, Dev e Test distintos escrevem somente candidatos em TMP próprios; produção/testes disjuntos | Despacho condicionado pelo coordenador, até seis frentes úteis. Sem apply/Ready integrado/emissão/runtime/DB; feedback opcional estrito `--noEmit` com sete tuplas exatas, sem PASS |
| Pesquisa upstream011 única | Proxy/fixture owned + `.mjs` público pg/Drizzle RC.5, separado dos candidatos | Só após helper pg-only nativo0; sem instalação/patch/driver hooks, library runtime ou claim G4. Controle positivo/fault e cleanup completos, conforme seção13 |
| A fan-in | QA-A único revisa 009+010; gates e lane fixtures serializados | Autor não aprova. Não confundir fixtures com executor/G4 |
| B | 011 executor/G4 e 013 CLI podem desenvolver em paralelo sobre contratos congelados | Nenhum arquivo de source compartilhado; 013 não toca exports/manifests/scripts. Build/test outputs sob lease do coordenador |
| C | 012 Nest após 011 Done; 013 pode continuar | Só 012 modifica dependências Nest/export Nest nessa wave. CLI usa invocação direta; bin final é 014 |
| C fan-in | QA-C consolida 012+013 e G5 parcial/G6 mínimo | Recursos por lane/run; não compartilhar container, pool, role mutável ou oracles |
| D | 014 sequencial: integrar pack/bin, consumer, exemplo/docs/supply chain | Congelar fontes antes de pack. Mesmo tgz/digest em todas as provas instaladas |

Na 013, a allowlist restante já planejada (`main.ts`/`doctor.ts`/`index.ts`,
`doctor.integration.ts`, JSON de fixture e registros próprios) passa a ter GO de
autoria **após APPLY010/handoff validado por hashes**, não após QA final010. Não
depende do executor/Drizzle. Runtime focal doctorPG é permitido somente na lane
pg-only isolada clean especificada na seção10; sem outputs compartilhados, install,
scripts/manifests/exports ou waiver. Integração/QA-C/gates/fechamento continuam
exigindo 009/010 Done. Matcher positivo depende de deparse18.6/captura e contraprovas
reais no perfil existente, não apenas de referência sintática `policyProfile`.

QA-B não espera CLI: é a barreira de segurança para Nest. QA-C não repete QA-B
sem finding ou mudança nos seus inputs. QA-D testa o pacote real, uma camada nova,
não repetição gratuita do monorepo. Em futura checagem, coordenar pausa dos writers
e snapshot físico completo de inputs congelados; não aprovar árvore em mutação.
Incluir os novos inputs CLI/testes na checagem integral conforme seu escopo/configs;
não excluir arquivos, alterar includes ou filtrar inputs para esconder erro/mutação
causados pela autoria paralela. A lane focal013 verifica seu grafo pg-only completo;
não é permissão para recortar o gate integrado ou chamá-lo de aprovado.

## 4. Ownership e integração de arquivos compartilhados

As File Lists nas stories são listas exatas **planejadas**, não arquivos já criados.
Fora delas, parar e pedir realocação ao coordenador/SM/PO antes de editar.

| Recurso | Owner único / janela serial |
| --- | --- |
| root `package.json`, `package-lock.json` | Integrador designado `@dev`: 009 → 012 → 014, sem escritores concorrentes; 011/013 pedem alterações, não editam |
| `packages/tenancy/package.json` (scripts/config exports/bin/files/peers) | Mesmo integrador: 009 → 012 → 014. 009 prepara scripts SQL futuros; 014 liga bin CLI e comandos consumer/exemplo |
| `packages/tenancy/tsconfig*.json`, scripts de compilação/type gate, `run-tests.mjs` | 009; congelados depois. Novo ajuste exige devolução serial ao mesmo integrador, File List/impacto atualizados antes da edição |
| `tsconfig.base.json`, `.nvmrc`, `.npmrc` | Preservados; Node/strict/skipLibCheck não negociáveis |
| `src/index.ts`, `contracts.ts`, `context/tenant-scope.ts` | Preservados; adapters compõem internals, não exportam `run`, scope, bypass ou pool |
| `src/drizzle/index.ts` | 009 só contrato; transferência exclusiva a 011 para executor, nunca a 013/012 |
| `src/errors.ts` | Só 011, se necessário acrescentar código de preflight; não reescrever core |
| Candidatos staged011 | Dev: cinco targets produção só no TMP; Test: quatro targets testes só em outro TMP. Contratos/barrel atuais QA-A read-only; quatro registros staged separados. Nenhuma transferência do checkout nesta fase |
| Harness 004 + novos helpers/fixtures RLS | Só Data010 edita; demais consomem read-only. Apoio opcional013 por handoff serial fechado antes do freeze QA-A, com hashes/negativos/testes010 preservados, conforme seção10 |
| `src/nest/` + testes Nest | 012 |
| Pesquisa DI012 (temporários) | Executor do probe somente em TMP próprio; só dois registros futuros duráveis012-nest-di-probe.md/json. Nenhum ownership de source/Nest/manifests de produto é liberado |
| Staged012 (temporários) | Dev quatro targets src/nest; Test quatro targets tests/Nest somente em TMP disjuntos; quatro registros novos próprios. Nenhuma escrita/aplicação de produto no checkout |
| `src/cli/` + inventário/testes CLI | 013; cinco inputs offline congelados. Restante da File List liberado para autoria após APPLY010/handoff; execução pg-only focal estrita/isolada. Sem barrel runtime/manifests/scripts/exports |
| Corpus 005 e documentos existentes de status/segurança/compatibilidade | Só 014 atualiza rastreio final, sem apagar histórico nem relaxar validator |
| `.test-dist/`, `dist/`, node_modules e execução de gates comuns | Um lease de execução do coordenador/QA por vez; output não é ownership de source |
| Cada story, relatório e evidência próprios | Seu executor; transições pelo responsável, QA Results somente pelo QA independente |

Na implementação, cada delegação deve conter story/AC, esta File List, comandos,
formato de saída e parada. Uma orientação corretiva depois do despacho é registrada
como retrabalho de prompt. Nenhum loop CLI de agentes é necessário/autorizado.

## 5. Contratos congelados e decisões realmente pendentes

Reaproveitar a arquitetura; não criar ADR para rediscutir pin, ALS, driver pg,
transação explícita, GUC LOCAL, pool dedicado ou ausência de bypass já registrados.

- API candidata: `TenantDatabase<TRelations extends AnyRelations>`;
  `transaction(access, work, options?)` infere resultado, entrega
  `NodePgTransaction<TRelations>` público + metadata canônica read-only. Relações
  RQBv2 por `defineRelations` e `drizzle({ client, relations })`. Sem `any`/casts
  que destruam inferência; consumidor é dono do `pool.end()`.
- **009 / Architect pontual:** ratificar factory/subpath `/drizzle`, opções públicas
  de transação e estratégia honesta de emissão. Hoje `noEmitOnError:true` impede
  emitir testes/dist quando os três erros aparecem. É necessário decidir o mecanismo
  antes de alterar scripts/configs; não aprovar transpile-only, `noCheck`, patches,
  supressões ou esconder exit. Se nenhuma emissão permitida for demonstrada, parar
  como BLOCKED, sem fingir que o waiver por si produz um tarball.
  Estado superveniente: desenho de emissão concluído no ADR0006, atualizado pelo
  ADR0007; pipeline009 em desenvolvimento. Texto acima registra a necessidade
  original, não exige convocar outro Architect nem bloqueia código pg-only013.
- **010:** fechar extensão privada e estreita de setup/oracle no harness: seus métodos
  SQL/admin hoje são privados e a fixture só tem SELECT, sem RLS. Não expor segredo
  admin/target arbitrário nem remover verificações de ownership para adicionar pg.
  Escalar a Architect somente se esse boundary tiver de mudar, não por inércia.
  Estado superveniente: fixtures/harness RLS testados em snapshot, APPLY F010-01
  concluído na fase C/Review, conforme seção10. Admin query segue privada. Apoio013 somente por operações enumeradas
  do owner Data010, preservando boundary, sem SQL/credencial admin genéricos.
- **011:** provar lifecycle da RC concreta, sobretudo erro primário + rollback/cleanup,
  release once/discard e commit indeterminado. Divergência real exige decisão/finding;
  defeito histórico da 0.45.4 não é defeito automaticamente atribuído à RC.
- **012:** ratificar boundary detectável de registro duplicado e token/factory genérica
  se as APIs públicas Nest exigirem contrato novo; nenhuma coordenação global oculta.
  Desenho concluído em [012-nest-di-design.md](../implementation/012-nest-di-design.md).
  Faltam provas específicas registry/dedup/hooks/tuple: pesquisa em TMP liberada na
  seção11; tipos reais TRelations e integração de produto aguardam009/011.
- **013:** perfil fechado detalhado em
  [013-doctor-profile-design.md](../implementation/013-doctor-profile-design.md).
  Falta captura real de deparse18.6 e contraprovas: produzir na própria lane013
  quando ausentes; até verificar, inconclusive/unsupported, nunca conformant.

Decisões/finding ficam no relatório próprio da story; ADR novo só se a decisão for
realmente nova e durável, mediante escopo/ownership concedidos ao Architect pelo
coordenador. Esta preparação não cria/edita ADR.

## 6. Type gate honesto e gates de saída

Node **26.13.0**, Drizzle **1.0.0-rc.5 exato**, Nest latest estável reconferido na
instalação, `strict:true`, `skipLibCheck:false`. `pg` e seus tipos recebem pins
concretos em 009 após engines/types; não inventar versão neste plano.

O gate integrado compara path relativo real sob `node_modules/drizzle-orm`, linha,
coluna, código e mensagem completa com as **sete tuplas exatas** dos ADR0005/0007
(3 TS2307 + 4 TS2420); confere também versão instalada. Multiconjunto com erro
exatamente autorizado, sem duplicata/ausência parcial; caso limpo é zero diagnósticos
e exit nativo0. Não é G3 PASS. Lint e erros novos não estão aceitos. Na lane
pg-only013, a regra é mais direta: **zero diagnósticos e tsc nativo0, sem waiver**.
Só normalizar raiz física legitimamente diferente, sem casar basename/sufixo solto.
Reportar `compilerExit`, diagnósticos aceitos e novos separadamente. O comando
`npm run typecheck` continua não zero se tsc não zero; classificador eventualmente
verde significa apenas classificação, nunca compilação aprovada. Negativos de
inferência são rejeições esperadas verificadas, não diagnósticos aceitos por waiver.
Sem mysql2/driver extra, shim, patch, supressão, downgrade ou flags de relaxamento.

Os quatro comandos raiz reais são `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build`. QA executa uma rodada por mudança de código/fan-in congelado;
principal não a duplica antes. Quando emissão/typecheck interromper pretest/build,
registrar esse exit e executar lanes runtime explícitas somente com outputs frescos
identificados e emitidos por mecanismo aprovado, nunca outputs stale como fallback.
G4 e G5 **não têm waiver**. Se um requisito próprio de build/types/consumer de G5
continuar impedido, o candidato fica experimental/BLOCKED nesse gate; o aceite G3
não vira aprovação de G5, suporte estrito ou release.

| Revisão | Saída limitada exigida |
| --- | --- |
| QA-A | Instalação/tipos classificados com negativos íntegros; fixtures/host pg reais e cleanup. G3 parcial, G4/G5 não aprovados |
| QA-B | G4 SQL do executor implementado; matriz e lifecycle reais, zero regressão de isolamento, sem skips críticos |
| QA-C | DI/HTTP reais e CLI mínimo, separado de PACK. Sem declarar G5 completo antes do tarball |
| QA-D | Pacote instalado, mesmo digest em E2E, exemplo/docs/supply chain; resultado por G3/G4/G5/G6 e decisão de candidato local, não publicação |

Paradas obrigatórias: novo diagnóstico fora do waiver; engine/runtime incorreto;
quebra de inferência/negativo; isolamento/lifecycle falho; owner/target duvidoso;
imagem/daemon não autorizado; cleanup residual; emissão não aprovada; mudança de
contrato compartilhado; dependência/recurso/arquivo fora da lista; advisory relevante
sem triagem. Recusar destino inseguro antes de SQL. Não fazer pull, prune, audit fix,
reset ou alteração de banco existente para desbloquear. Cancelamento/cleanup falho
é falha, erro de COMMIT perdido não prova rollback e não autoriza retry.

## 7. Validação documental e estados

| Story | Criação SM | Validação PO de preparação | Estado inicial |
| --- | --- | --- | --- |
| [009](../stories/009-integrated-bootstrap-types.md) | AC/ownership/risco definidos | GO para bootstrap e fechamento pontual dos contratos; emissão condiciona código correspondente | Ready |
| [010](../stories/010-rls-fixtures-host-pg.md) | AC/oracle/cleanup definidos | GO para fase offline; DB condicionado ao handoff 009 | Ready |
| [011](../stories/011-tenant-sql-executor.md) | AC e matriz G4 definidos | NO-GO de início: aguarda 009/010 Done | Draft |
| [012](../stories/012-nest-http-integration.md) | AC DI/HTTP definidos | NO-GO de início: aguarda 011 Done | Draft |
| [013](../stories/013-readonly-inventory-doctor.md) | Contrato CLI mínimo definido | NO-GO inicial histórico; refinamento abaixo libera apenas autoria offline | Draft → Ready offline |
| [014](../stories/014-local-package-candidate.md) | PACK/exemplo/supply chain definidos | NO-GO de início: aguarda 012/013 Done | Draft |

Ordem vigente: **Draft → Ready → InProgress → Review → Done**. Usar Review nas
novas stories; `InReview` em documentos antigos não autoriza reescrevê-los. PO
revalida pré-requisitos antes de promover dependentes. Nenhum AC de implementação
foi concluído pela preparação documental, nenhum QA foi simulado e nenhuma story
foi colocada InProgress por este refinamento. 009 está InProgress; 010 avançou pelo
seu owner a Review. O Ready offline013 inicial evoluiu para InProgress por Dex, e o GO
conectado/focal condicionado da seção10 não conclui entrega nem muda esse estado.

Preparação read-only: inspeção de paths, conteúdos, links/dependências e metadados;
validação mecânica offline de unicidade, DAG, links e disjunção 009/010. Sem rerun
de gates de código para docs-only. Referência verde anterior (não reexecutada):
`docs/implementation/evidence/008-gates.json`, input manifest SHA-256
`f118c026bc96df6d4124f8eda1ad8a35777214b3cb444cd8cd9e0f22b6adfa89`,
179 testes do core/harness/corpus, **não stack integrada**. Não há hash Git.

Validação executada nesta preparação com `python3 -` (leitura de arquivos, `re`,
`json`, `hashlib` e `pathlib`, sem writes): exit 0,
`DOCUMENTARY_VALIDATION_OK; not QA or code gates`. Sete documentos novos, 46 links
locais resolvidos, IDs/dependências únicos e existentes, DAG acíclico e ownership
disjunto em 009/010, 011/013 e 012/013. Seções obrigatórias, AC numerados, metadados
de executor/QA distintos e estados Ready/Ready/Draft/Draft/Draft/Draft conferidos.
SHA-256 do arquivo de evidência verde anterior `008-gates.json`:
`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`.
Isso identifica a evidência reutilizada; não é execução nova dos seus quatro gates.

Config AIOX lida; suas sugestões de PRD sharded/ClickUp/template não substituem a
solicitação explícita e os artefatos locais adotados. Stories seguem formato numérico
local. Sem criar epic/PRD, ClickUp ou outros remotos para aparentar conformidade.
`/workspace/operator/RTK.md` referenciado pelo guia pessoal não foi encontrado; não
inferir seu conteúdo. Os arquivos efetivamente criados nesta execução são apenas
este plano e as seis stories novas. Parar antes de install/implementação/DB.

## 8. Execução manual iniciada pelo coordenador

Após a preparação, foram despachados Architect (decisão de emissão), Dev009
(instalação/engines/pins, antes do tooling condicionado) e Data Engineer010
(autoria offline, antes do handoff de instalação). Não há loop automático nem
teto financeiro configurado; o usuário respondeu “continuar sem”. Publicação
permanece excluída. Registros da execução em `.aiox/integrated-execution.json`.

Checagem mecânica do DAG: o extractor legado `extractDependsOn` não reconhece as
arrays YAML/JSON do frontmatter e retornou incorretamente zero arestas. Não usar
esse resultado para liberar dependentes. Aplicando as arrays explícitas como
`dependsOn` ao `planWaveBatches` existente, o resultado correto foi exit 0,
sete arestas e batches **009+010 → 011+013 → 012 → 014**, sem ciclos. A barreira
de execução DB de 010 continua separada. Nenhum arquivo do framework foi alterado.
O entrypoint CLI geral também falhou ao carregar `../../../quality/metrics-collector`;
não reparar esse subsistema fora do escopo nem apresentar o CLI como executado.

Architect concluiu o parecer [ADR 0006](../decisions/0006-waiver-aware-artifact-emission.md):
emissão isolada condicionada ao waiver exato, sem alteração da config base,
sem novo aceite humano nesse recorte e sem aprovação de compilação estrita.
Detalhamento de implementação em [009-emission-design.md](../implementation/009-emission-design.md).
O parecer será revisado junto à implementação por QA-A, não é autoaprovação.

## 9. Refinamento pontual anterior — terceira autoria independente (histórico)

Motivo novo (2026-11-04): preferência explícita do usuário por mais agentes
independentes. Não repete preparação geral nem adiciona stories. Estado informado e
conferido nos artefatos de trabalho: 009/010 InProgress; 006 Done/QA PASS já registrado;
ADR0006 concluído; Dev009 fase B e Data010 offline continuam com seus owners.

SM/PO reavaliaram somente a autoria offline da 013 à luz do contrato CLI v1 existente.
**GO offline: Draft → Ready**, condicionado exclusivamente a 002 Done, contratos
existentes e autorização de execução. Subset liberado, sem dependência de pg ou de
APIs ainda em escrita pelo executor/tooling/fixtures:

- `packages/tenancy/src/cli/argv.ts`
- `packages/tenancy/src/cli/inventory.ts`
- `packages/tenancy/src/cli/output.ts`
- `packages/tenancy/tests/inventory.test.ts`
- `packages/tenancy/tests/cli-contract.test.ts`

Autoria de funções puras/testes, sem rodá-los, importar pg/Drizzle/Nest/helpers,
resolver conexão/env ou implementar matcher de policy. **NO-GO** de compilação,
runtime/doctorPG, QA/fechamento antes de 009/010 Done e handoff integrado. 014 continua
dependendo da entrega completa 012/013 Done. AC1–6 da 013 não foram reduzidos;
validação PO de readiness não é QA, G6 PASS ou release. Sem novo Architect: não se
altera API nem decisão técnica, apenas a granularidade de execução manual.

Ownership desta chamada limitado a `docs/stories/013-readonly-inventory-doctor.md`
e este plano. Proibidos spawn, implementação, install/gates de código/CLI/DB,
manifests/scripts/exports e geração/limpeza de outputs. Memória consultada: sim,
contexto da mesma conversa reaproveitado, sem nova investigação histórica.

Validação documental deste refinamento: `python3 -`, read-only, exit 0,
`DOCUMENTARY_REFINEMENT_OK; not QA or code gates`; 22 links locais resolvidos,
subset de cinco arquivos disjunto de 009/010, seis AC preservados, DAG de entrega
acíclico com as mesmas sete arestas internas e estados conferidos. Duas execuções:
a primeira exit 1 por **falha própria da instrumentação**, que só aceitava `Done`
sem Markdown e não reconheceu `**Done**` da 002; a segunda corrigiu apenas esse
leitor/formato legado, sem alterar story/dependência para passar. Nenhum gate de
código, implementação ou QA foi executado; somente os dois documentos autorizados
foram editados. Não houve spawn nem recursos/outputs gerados para cleanup.

## 10. Refinamento novo — código conectado013 e execução focal pg-only

Motivo novo (2026-11-04): evidência efetiva de execução isolada e preferência do
usuário por até seis frentes independentes. Este refinamento libera uma frente
real adicional, não cria seis agentes/stories artificiais, não faz spawn e não
replaneja o recorte1–11. Nenhuma nova decisão arquitetural geral ou QA só documental.

Evidências reaproveitadas, não reexecutadas por SM/PO: fonte013 corrigida/congelada,
tsc estrito nativo0, 30/30 unitários e remediações quoted/lint; snapshot010 pg-only
tsc0/41pass, RLS real/004 exit0, quinze containers e quinze redes confirmados limpos.
Na solicitação, Data estava aplicando duas correções F010-01 com hashes; SQL010
preservado. Atualização concorrente: fase C010 agora registra APPLY concluído e
Review, hashes iguais ao snapshot testado, source congelado para QA-A pendente;
[evidência fase C](../implementation/evidence/010-rls-fixtures.json). Consumo
read-only permitido por essa identidade; edição ainda depende de unfreeze específico.
Não chamar evidência focal de QA final. 009 pipeline em desenvolvimento,
013 InProgress e 009/010 não Done por esta liberação. Aceite humano ADR0007 limitado
às sete tuplas G3; G4/G5 sem waiver, focal013 **sem qualquer waiver**.

### GO/NO-GO por fase

| Fase013 | Decisão PO e pré-requisitos | Não concede |
| --- | --- | --- |
| Baseline offline | Congelada, reutilizar hashes/30pass; não editar os cinco inputs sem unfreeze explícito | Aprovação integrada ou permissão de mudança silenciosa |
| Código restante pg-only | **GO** após handoff APPLY010 por hashes iguais ao snapshot testado e SQL010 intacto; fase C já registra essa entrega, conferir inputs ao consumir read-only. Sem handoff/identidade estável, NO-GO | Não exige QA final010, executor ou tipos ORM; não equivale a 010 Done nem unfreeze para editar helpers |
| Compilação/execução focal | **GO condicionado** a grafo CLI/helper pg-only completo em cópia física isolada, base estrita inteira/Node26.13.0/TS7.0.2, tsc nativo0/zero diagnósticos; após isso unit/CLI/PG próprios com oracle/cleanup | Não usa ADR0006/0007 para aceitar erro; não é checker integrado nem G3/G4/G5/G6 PASS |
| Matcher conformant | Só após captura/version/build deparse18.6, expectativas independentes, duas sessões e contraprovas reais do desenho existente | Sem evidência, policy fica inconclusive/unsupported; não inventar string aprovada |
| Integração/QA-C/entrega | **NO-GO** até 009/010 Done + gates integrados aplicáveis e revisão independente | Nenhuma promoção Review/Done, candidato014 ou release por autoria/focal |

Allowlist adicional Dev013, todos paths já planejados na story:

- `packages/tenancy/src/cli/main.ts`
- `packages/tenancy/src/cli/doctor.ts`
- `packages/tenancy/src/cli/index.ts`
- `packages/tenancy/tests/doctor.integration.ts`
- `packages/tenancy/tests/fixtures/doctor-inventory.json`
- `docs/implementation/013-readonly-inventory-doctor.md`
- `docs/implementation/evidence/013-doctor.json`

Sem install/manifests/lock/scripts/exports/configs do repo e sem outputs compartilhados.
Config/outputs focais só no sandbox próprio, inputs/deps/transitivos pinados completos;
preservar `strict`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`,
`noEmitOnError:true`. Não importar Drizzle/executor/Nest nem esconder diagnóstico do
grafo focal/integrado. Sem target externo/herdado; usar endpoint runtime owned,
sessão dedicada READ ONLY, sem admin no produto e sem leitura de dados de negócio.
Canários, deadlines, sinais e ausência de processos/pools/sockets/container/rede
próprios confirmados na mesma execução; falha de cleanup bloqueia resultado completed.

### Apoio serial Data010 — sem transferir ownership

Gargalo real: `PostgresFixture` mantém query administrativa privada. Se Dev013 não
puder preparar casos reais por API fechada existente, o coordenador encaminha ao
owner Data010 pedido enumerado conforme a seção de handoff da story013/desenho§6.
Só Data edita os mesmos paths010: `tests/support/postgres-harness.ts`,
`tests/support/rls-fixture.ts`, `tests/postgres-harness.test.ts` e
`tests/rls-fixtures.test.ts`, todos sob `packages/tenancy/`. Handoff antes do freeze
QA-A; se já congelado, pedir liberação explícita e considerar revisão dos novos inputs.

Operações de casos fechados para deparse/catálogo, drift de expressão/key/tipo,
role/grants/memberships, policies extras/PUBLIC, flags RLS e objetos unsupported;
identidades/OIDs e variantes somente do run próprio. **Nunca** SQL arbitrário,
callback administrativo genérico, credencial admin, cast para private ou edição do
helper pelo Dev013. Data preserva SQL/testes/oracles010 e registra essa execução
independente como suporte013, com hashes/diff/negativos/testes pertinentes. Dev013
consome API fechada acordada somente após handoff, read-only; não compila helper
durante a escrita do owner. Mutações fora de doctor e recurso novo por caso;
não enfraquecer oracle010 para aceitar estado deliberadamente divergente.

Se o boundary não permitir um caso, listar ID/expectativa/capacidade mínima faltante
e devolver pedido concreto; manter caso/AC pendentes, sem skip verde ou claim completo.
Nenhum helper novo/editar fora dos paths010 é autorizado por este plano. Os gates
futuros incluem os novos inputs completos; não excluir testes/CLI/helper para passar.

SM/PO preservaram AC1–6 e DAG de entrega com sete arestas internas. Alteração restrita
a esta story/plano; records históricos do Dev013 ficam intactos. Memória consultada:
sim, conversa/resumos/evidências fornecidos reaproveitados, sem investigação histórica
adicional. Nesta chamada somente documentação e validação read-only, sem código/DB,
spawn ou QA extra.

Validação deste refinamento: `python3 -`, read-only, resultado final exit0,
`CONNECTED_013_DOCUMENTARY_OK; not QA or code gates`. 28 links resolvidos; seis AC
e todo o Dev Agent Record histórico013 **byte-identical** aos hashes de entrada;
DAG idêntico/acíclico com sete arestas internas; sete paths restantes013 disjuntos
de 009/010; quatro paths de apoio continuam exclusivamente Data010. Hashes atuais
dos dois arquivos APPLY010 iguais aos candidatos executados, fase C/Review/QA
pendente conferidos sem executar TypeScript/testes/DB.

Execuções de validação: primeira exit1 por **falha própria de instrumentação**
(assert de estado010 InProgress da entrada, já superado por atualização concorrente
para Review); segunda corrigiu a leitura para o estado/evidência atuais, sem editar
010 ou dispensar pré-requisitos. Leitura inicial de hashes preservou baseline para
comparação, não foi gate. Somente os dois documentos autorizados alterados; nenhuma
implementação, instalação, recurso/temporário de teste, spawn ou QA extra.

## 11. Refinamento PO novo — probe DI012 em TMP, não início da story

GO pontual de pesquisa para a etapa7, motivado pelo desenho Architect012 concluído
e lacunas novas de comportamento público Nest12. Usuário autorizou o recorte1–11
até candidato local e até seis agentes; há cinco frentes de código ativas informadas
(pipeline009, produção/testes013, fixes/regressão010). O probe pode ocupar a sexta,
sem spawn por esta preparação nem subdivisão artificial. Não é repetição do provider
básico da Etapa2: verifica registry compartilhado, dedup de DynamicModule, hooks
em factory values, gate e compatibilidade da tuple FactoryProvider.

**012 permanece Draft**; DAG de entrega preserva 011 → 012 e 012/013 → 014.
Nada de source runtime Nest na biblioteca, placeholders de executor ou instalação
Nest no root. Pesquisa usa sentinelas concretas próprias em TMP, não Drizzle/SQL/
HTTP, e não comprova assinatura TRelations/tx/metadados reais (PENDING009/011),
integração do pacote, suporte Nest ou QA/G3 integral/G4/G5. Produto só após011 Done.

Condições de despacho da pesquisa (detalhadas na story012):

1. Sandbox owned fora da árvore, sob TMP aprovado; manifests/lock/node_modules e
   HOME/npm configs/cache vazios próprios. Environment por allowlist, sem tokens,
   configs pessoais/.env/preload/DSN herdados. Install e ci normais engine-strict,
   scripts normais, sem force/ignore-scripts/override/waiver.
2. Pins do snapshot registry já reconfirmado20:14Z: Nest common/core **12.3.3**,
   reflect-metadata **0.2.2**, rxjs **7.8.2**, TS **7.0.2**, Node **26.13.0**;
   tipos Node **26.6.6** já adotados, exigidos pela base. platform-express12.3.3
   somente se houver necessidade DI concreta registrada; não criar HTTP listener.
   Sem selecionar latest novamente ou trocar versões para obter sucesso.
3. Config herda cópia completa da base, **todos os flags**, strict/EOPT,
   skipLibCheck:false/noEmitOnError:true preservados. Sem casts/any/erasure para
   fazer adapter tuple compilar. **tsc nativo0/zero diagnósticos antes do JS**;
   nenhum dos sete diagnósticos G3 é aceito nesse probe Nest-only.
4. Registry privado por container/módulo estático, markers/claim/gate: sync/async,
   Promise retida, duplicatas sync/sync/sync-async/async-async, branches invertidas,
   mesmo DynamicModule reusado/importado/reexportado, dois contexts independentes,
   hooks de factory e uso eager/close/falha parcial. Oracles de identidade/ordem e
   contadores, não só output igual. Estado global/internals Nest são proibidos.
5. Sentinelas registram zero chamadas Pool-like/connect/query/end/delegação pela
   camada experimental em bootstrap inválido, sem Pool real. Limite explícito:
   isso não prova que a futura factory011 é inerte. Tuple usa tipos próprios
   rotulados, positivos/negativos reais; não prometer nominalidade de symbols.
6. Raw JSON/relatório com comandos/UTC/cwd/versions/pins/lock/outputs/exits, matriz,
   contexts/lifecycle/counters, hashes/config/fontes reconstruíveis e limites.
   Aguardar app.close/filhos/handlers; falha/sinal/deadline têm cleanup por ownership,
   sandbox removido e ausência de processos/listeners próprios conferida na mesma
   execução. Nenhum DB/Docker/serviço/recurso externo nem gate raiz.

Somente os seguintes registros **futuros** adicionais são liberados ao pesquisador:

- `docs/implementation/012-nest-di-probe.md`
- `docs/implementation/evidence/012-nest-di-probe.json`

Source/config/manifests experimentais não entram no repo/pacote; conteúdo/hash de
reprodução permanece nos registros, sem referência exclusiva a TMP apagado.
Demais paths012 de produto seguem bloqueados. Se API pública falhar em compartilhar
registry, distinguir markers, executar hooks ou preservar tuple sem erasure, parar
com blocker técnico preciso; não contornar por internals/globals nem inventar gate
humano artificial. Não anunciar Nest/executor implementado com base em sentinelas.

PO: GO de pesquisa, **NO-GO de integração antecipada**; Draft e AC de produto
preservados. Nesta chamada só story012/plano podem ser editados; nenhum registro
de probe ainda criado, install/probe/DB/spawn/QA executado. Memória consultada:
sim, conversa/evidências/desenho012 reaproveitados, sem investigação histórica extra.

Validação documental desta preparação: leitura inicial de hashes de AC/record/DAG
como baseline, seguida de `python3 -` read-only; resultado final exit0,
`NEST012_RESEARCH_READINESS_DOCUMENTARY_OK; not probe or QA`. 27 links resolvidos,
AC1–6 e record histórico012 byte-identical, Draft/dependência011 mantidos e DAG
de entrega canônico idêntico/acíclico. Só dois paths futuros de registro de pesquisa;
nenhum path de produto liberado. Primeira validação exit1 por **falha própria de
instrumentação** (buscava literal `ownership`, enquanto a regra escrita usava
`owned` e remoção limitada ao sandbox); segunda corrigiu só essa checagem, sem
reduzir a regra. Nenhum probe/install/JS experimental/DB/gate raiz ou QA executado.

## 12. Refinamento PO — autoria staged011 sem corrida com QA-A (snapshot histórico)

Motivo novo: segregação real de candidatos futuros, sob ordem do usuário de
reavaliar utilidade/independência a cada conclusão e preencher até seis slots quando
houver trabalho apto. Contexto fornecido, não reexecutado: admissão009 de sete tuplas
auditada em17hash/16pares negativos, mas HIGH de cancelamento do runner em correção;
helper010 COMPONENT_FIX_ACCEPTED após native0/42autor+11regressões independentes,
LOW documental fechado; Data37casos/80units/37pares PG removidos; source013 final
30units/replay12/24, testes CLI pg em execução; probe Nest28/28 clean,012 Draft e
sem ORM real. Nenhum desses resultados equivale a 009/010 Done ou base QA-A aceita.

**GO de autoria staged condicionado** ao FINAL do Architect de
`docs/implementation/011-executor-contract-design.md`. Não ler WIP; coordenador
despacha ao receber factory/API/seams privados tipados finais, snapshot/hashes.
`createTenantDatabase` permanece nome candidato até ratificação, não decisão PO.
**011 continua Draft**, delivery `depends_on:["009","010"]` e DAG intactos;
012/014 não são alteradas. Sem novo backlog, QA ou implementação nesta preparação.

Partição de alvos futuros, prefixo `packages/tenancy/`, **somente no TMP de cada autor**:

| Autor | Targets já planejados | Registro próprio autorizado |
| --- | --- | --- |
| Dev produção | `src/drizzle/executor.ts`, `lease.ts`, `index.ts`, `contracts.ts` (todos em src/drizzle) e `src/errors.ts` | `docs/implementation/011-staged-executor.md` + `docs/implementation/evidence/011-staged-executor.json` |
| Test independente | `tests/sql-executor.test.ts`, `tests/sql-executor.integration.ts`, `tests/support/sql-test-schema.ts`, `tests/executor-implementation.types.ts` | `docs/implementation/011-staged-sql-tests.md` + `docs/implementation/evidence/011-staged-sql-tests.json` |

Contrato/barrel atual009 e helpers010/core são inputs congelados read-only. Nenhum
autor modifica targets reais, source/tests do outro, manifests/lock/root/scripts,
guards/cleanup PG010, pipeline/sinais009 ou sources013/012/014. Test escreve contra
contrato FINAL sem stub/placeholder para satisfazer import; eventual troca de
candidatos só por handoff fechado/hash, nunca TMP em escrita. Lacuna de API/seam
volta como pedido concreto, não solução com cast/erasure.

Feedback opcional: checker pinado no sandbox com **`--noEmit`**, Node26.13.0/TS7.0.2/
RC.5 exata, todos os flags base e grafo candidato completo. Preservar nativo1 e
diagnósticos integrais; somente multiconjunto exato7 ADR0005/0007/zero novos pode
ser classificação sem blocker novo, nunca tsc PASS/G3/gate global/emissão. Caso
realmente limpo é exit0/zero diagnóstico; novo erro/TS2578/mensagem/path/posição
divergente bloqueia. Dependência staged ausente continua feedback pendente, sem
exclusão/stub. Não recortar o grafo real do checker integrado para vender sucesso:
esses candidatos ainda não são arquivos do programa atual.

**NO-GO de apply/integração:** 009/010 Done + QA-A aceita a base + transição
Draft → Ready + autorização/ownership de apply; conferir baseline hash/ausência
atual de cada target antes de hunks contextuais. Divergência exige parar/revisar,
nunca sobrescrever user work. Sem emissão/tgz/runtime/testes/SQL/DB antes da base
aceita/liberação correspondente; G4/QA-B e consumidor continuam por comprovar.

Os JSONs staged preservam targetPath, baseline/ausência, source bytes UTF-8, hash,
diff, contrato FINAL/inputs/pins, comandos/exits/diagnósticos e limites para apply
futuro reconstruível. TMP owned de cada autor é limpo na mesma execução, filhos
aguardados e ausência confirmada depois de persistir bytes/evidência. Sem Git,
hashes identificam revisão: nenhum commit/inicialização/reset/publicação autorizado.

Coordenador monitora **a cada conclusão** e só preenche vagas com trabalho útil,
pronto e disjunto, até seis concorrentes; FINAL Architect e fronteiras de apply
não são dispensados para ocupar slot. Esta chamada não agenda polling, spawn ou
loops. Somente story011/plano foram refinados; memória da conversa/evidências
reaproveitada, sem investigação geral, execução de código ou concessão de QA.

Validação documental: baseline de hashes lido, uma validação `python3 -` read-only,
exit0, `STAGED011_READINESS_DOCUMENTARY_OK; not typecheck, runtime or QA`.
30 links resolvidos; AC1–6 e record histórico011 byte-identical; Draft e delivery
009/010 preservados, DAG canônico idêntico/acíclico. Partição cinco targets Dev /
quatro Test disjunta e contida na File List futura, quatro registros próprios
separados. Desenho Architect WIP não lido. Sem repetição, install/gates/DB/spawn,
temp de autoria ou código criado; só story011/plano alterados nesta preparação.

## 13. Exceção de pesquisa — UPSTREAMSPIKE_ONCE, não runtime011

**GO condicionado** para uma investigação nativa nova e delimitada. O
[FINAL011, §5](../implementation/011-executor-contract-design.md) identificou na
fonte RC.5 que o erro de ROLLBACK é capturado localmente e o primário relançado;
release upstream não controla o PoolClient emprestado. Isso é evidência estática,
não reprodução. Preservar AC3 e decidir a implementação depois de observar o driver
real; sem atribuir defeito Prisma/0.45.4, ampliar waiver ou pedir aceite humano antes
de obter evidência. A condição temporal anterior de spike apósQA-A é antecipada
somente para esta pesquisa upstream pela autorização atual; produto continua bloqueado.

- Harness/helper/SQL010 congelados, COMPONENT_FIX_ACCEPTED e regressões independentes
  fornecidas: materializar cópias físicas próprias/hash, sem tocar source010/runner.
  Helpers host pg-only compilam com **tsc nativo0/zero diagnóstico**, todos os flags
  base, Node26.13.0/TS7.0.2/noEmitOnError:true/skipLibCheck:false/EOPT preservados.
- `.mjs` original do experimento importa APIs **públicas JS upstream** pg e
  Drizzle1.0.0-rc.5 já instalados/pinados, nunca library/src/emissor/candidato staged.
  Não é transpile-only de TS, build do produto nem tipos Drizzle aprovados; os sete
  diagnósticos conhecidos continuam risco G3 separado. Sem instalação ou waiver novo.
- Proxy TCP owned novo em loopback/porta efêmera só encaminha o endpoint runtime
  derivado da fixture owned, sem alvo externo/herdado. Startup/auth opacos e sem logs.
  Após barreira do work-throw literal conhecido, reconhecer e reter só um frame
  FrontendQuery ROLLBACK; demais frames intactos. Parser limitado, sem internals ou
  patch. Protocolo não reconhecido/TLS/extended ou fronteira não observada = inconclusivo.
- Pool novo público com config própria imutável e query_timeout explícito/finito;
  não alterar config/Pool compartilhado. Hold maior que esse timeout força o fault;
  timers são mecanismo de falha, não oracle de sucesso/ordenação. Não usar sleep nem
  polling de agentes para “achar” janela. Sem drenar/reusar conexão retida após timeout.
- Controle positivo normal ROLLBACK antes do fault; SELECT1/setting LOCAL/canário
  fechado somente via APIs upstream. Identidade do primário/rejeição e cause/errors/
  eventos públicos efetivamente expostos, metadata mínima de frames, timeout e
  oracle admin **fechado** antes/depois são evidência. Sem SQL admin genérico,
  credencial admin, AggregateError fabricado, casts/monkey-patch/rollback manual duplo.
  Fault não demonstrável = inconclusivo; eventual controle pg direto fica no mesmo
  run delimitado e identificado, não repetição aberta de tentativas.
- Lease/client/proxy/pool são do teste; finalmente encerrar/aguardar sockets nas
  duas pontas, frames/server/Pool/filhos/listeners e confirmar encerramento antes do
  oracle final/teardown PG por IDs owned. Confirmar ausência de proxy portas/listeners,
  sockets/processos, containers/redes e TMP na mesma execução, inclusive erro/sinal.
  Cleanup falho preserva primário e impede completed; nunca teardown de recurso alheio.

Registros futuros exclusivos dessa pesquisa, sem criar código no repo:

- `docs/implementation/011-native-rollback-observability.md`
- `docs/implementation/evidence/011-native-rollback-observability.json`

Preservar bytes do probe/proxy e hashes upstream/helpers/config, comandos/UTC/exits,
controle/fault/oracles/identidade observada/eventos públicos/raw sanitizados e limites
nos registros antes de limpar TMP; não reter auth/password/DSN/payload privado.
Não usar root runner neste experimento upstream (isolamento), independentemente do
aceite posterior do componente009; não instrumentar produto para obter observação.

**Draft/DAG/AC011 intactos**, candidatos continuam só autoria/noEmit; nenhuma emissão,
tgz/runtime/DB da biblioteca ou suiteG4 liberada. Pesquisa não é driver adapter,
executor implementado, G3 integral/G4/G5/QA ou prova de preservação de ambos os erros.
Se a API pública ocultar o secundário, reportar blocker e alternativas públicas;
decisão humana somente se a alternativa precisar mudar contrato/invariante, sem
relaxamento implícito. Esta preparação só edita story011/plano e valida documentos;
sem executar spike/DB/gates/install/spawn. Memória da conversa/evidência FINAL
reaproveitada, nenhuma investigação paralela rotineira.

Validação documental única `python3 -`, read-only, exit0:
`UPSTREAM011_SPIKE_READINESS_DOCUMENTARY_OK; not runtime or QA`. 32 links resolvidos;
AC1–6 e histórico011 byte-identical, Draft/delivery/DAG canônico idênticos e acíclicos,
staged somente autoria preservado e dois registros futuros upstream separados.
Nenhum probe/runtime/gate/DB/install/spawn ou recurso próprio criado nesta chamada;
sem repetição. Somente story011/plano foram editados, não source/candidatos/helpers.

## 14. Refinamento PO novo — autoria staged012 por API estável

**GO após despacho do coordenador**, para usar vaga útil sem ultrapassar seis frentes;
não é novo planejamento, novo Architect nem repetição dos28 cenários do probe. Fontes
finais: [desenho012](../implementation/012-nest-di-design.md),
[probe012](../implementation/012-nest-di-probe.md) e JSONs staged011. Manifests
produção011 `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df` e
testes011 `32469e18d29066c29a69f8e92c942cb84353d13ee70a561d7f000018f34bf0b3`
conferidos na evidência: sourcebytes futuros, noEmit/sete tuplas/zero novos não são
type PASS, factory instalada ou grafo atual do programa.

`createTenantDatabase`, settingKey REQUIRED e assinatura pública011 são estáveis
para código DI/registry/options/gate/sync-async factory e autoria HTTP futura.
Perda do secundário nativo011 agora comprovada por pesquisa; ajuste AC3 proposto
**AGUARDANDO ACEITE**, pedido de explicação não é aceite. Sem mudar AC3/waiver/011
Draft ou presumir autorização de apply. Se houver mudança pública real posterior,
reconciliar/revisar os candidatos afetados, não falsificar compatibilidade.

QA009 runner **COMPONENT_ACCEPTED_BY_HASH9/9** já concluído: não manter HIGH fechado
como bloqueio. QA-A global segue aguardando freeze Test013/review harness013,
separadamente. Não ler esses WIPs ou repetir suas verificações nesta preparação.

Partição futura mínima, todos os targets somente em TMP próprios, já previstos na
File List012:

| Owner | Targets sob packages/tenancy | Registros novos permitidos |
| --- | --- | --- |
| Dev | `src/nest/module.ts`, `contracts.ts`, `tokens.ts`, `index.ts` (todos src/nest) | `docs/implementation/012-staged-nest.md` e `docs/implementation/evidence/012-staged-nest.json` |
| Test separado | `tests/nest-module.test.ts`, `tests/nest-http.integration.ts`, `tests/nest-contract.types.ts`, `tests/support/nest-http-app.ts` | `docs/implementation/012-staged-http-tests.md` e `docs/implementation/evidence/012-staged-http-tests.json` |

Uma vaga permite Dev sozinho; Test usa outra quando útil/disponível. Nenhum stub de
factory/ORM/NodePgTransaction, cast de erasure ou assinatura falsa para concluir testes.
Contratos/bytes011 só por handoff final/hash; não TMP em escrita. Candidatos não
instalam features/transportes/cache/tracing/naming nem alteram src/tests/manifests/
locks/exports/root do checkout. Nenhuma emissão/runtime/suite/SQL/DB/HTTP nesta fase;
sourcebytes/diffs/hashes/inputs/limites persistidos nos records próprios antes do
cleanup TMP/filhos aguardados e ausência confirmada, inclusive erro/cancelamento.

Feedback nativo **`--noEmit` é opcional**, não barreira para simples autoria. Só com
dependências reais/grafo completo próprio, todos os flags strict/EOPT/skipLibCheck:false/
noEmitOnError:true e pins Node26.13.0/TS7.0.2/DrizzleRC.5. Native1/exato7 ADR0007/zero
novos é classificação, não PASS; novo erro/dep ausente fica pendente/bloqueado sem stub.
FINALprobe registra sandbox removido e JSON com fontes/manifest/lock/integrities,
sem instalação/archives Nest retidos demonstrados. Preferir cópias físicas pinadas
disponíveis; se necessária aquisição para feedback, autorizada só no TMP com manifest/
lock/HOME/npm configs/cache próprios e env allowlist sem tokens; install/ci normais
engine-strict/scripts normais, proveniência completa. Pins Nest common/core12.3.3,
reflect0.2.2/rxjs7.8.2/TS7.0.2/typesNode26.6.6, pg/types8.23.1 e RC.5 dos inputs011;
platform-express12.3.3 apenas se tipos dos testes HTTP planejados exigirem esse peer.
Sem root install, novos seletores latest, overrides ou repetição da pesquisa28unit.

**012 Draft/delivery011 preservados. NO-GO de apply:** 011 Done + QA-B, transição
Ready, autorização/ownership explícitos e hash/ausência atual de todos os targets
conferidos antes dos hunks. Divergência exige parar/revisar, não sobrescrever user work.
QA-C/G4/G5/consumer continuam obrigatórios. Não excluir inputs reais src/tests do
checker integrado porque os novos arquivos são candidatos separados em TMP.

Só story012/plano editados por PO; nenhum candidato/record novo criado, install/
typecheck/runtime/DB/spawn ou QA executado nesta chamada. Memória da conversa,
desenho/probe FINAL e evidências fornecidas reaproveitados; sem investigar referência
upstream ou subsistemas WIP rotineiramente.

Validação deste refinamento: duas leituras read-only de hashes/metadados finais e
uma validação documental `python3 -`, exit0,
`STAGED012_READINESS_DOCUMENTARY_OK; not typecheck, runtime or QA`. 31 links
resolvidos; AC1–6/record histórico012 byte-identical; Draft/depends011 e DAG canônico
idênticos/acíclicos. Dev4/Test4 disjuntos e contidos na File List futura, quatro
records novos separados; dois manifests011 conferidos/não aplicados. JSON do probe
confirma sandbox removido e reconstrução sem archives/node_modules retidos declarados.
Uma tentativa inicial de patch recusada por contexto textual impreciso, sem escrever;
correção classificada **falha própria**, não novo finding/QA. Nenhum install/typecheck/
runtime/DB/spawn nem leitura de source013/WIP; só story012/plano alterados.

## 15. Exceção mínima executável012 — DI-only real, sem SQL

**GO condicionado para executor distinto dos autores Prod/Test012**, mediante
despacho do coordenador. A ordem atual de continuar até candidato local autoriza
essa lane focal sem esperar011 Done, **não** integração/root apply/HTTP/DB. 012
continua Draft; DAG/AC originais, 011 Done/QA-B/Ready/autorização/baseline para apply,
G4/G5/QA-C e decisão humana AC3 não mudam. Não repetir o probe28 de sentinelas.

Inputs fechados: Prod012 `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`,
Test012 v2 `bc7b842a953f61acc3c1847f748383fb26a226b78a085fb4b0dfd6457b73e19a`,
Prod011 **PARENT imutável** `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.
Não consumir observer/HIGH active-client em WIP: sem conexão o ramo SQL não entra;
manifest parent deve constar na evidência. Rebase/revalidação obrigatórios quando
observer FINAL chegar para futura entrega SQL/integrada, sem apagar valor limitado
da evidência DI desta revisão. Nenhum aceite do ajuste diagnóstico humano é inferido.

1. Reconstruir em TMP own **todo o snapshot real** Prod011/012/core + TODOS os quatro
   Test012, HTTP/helper/tipos incluídos, fixtures/negativos/configs/scripts009 e
   helpers/deps/transitivos reais necessários. 21 negativos preservados; todos os
   src/tests presentes no checker integral, nada removido para ocultar os sete erros.
2. Copiar pipeline009 congelado/testado **sem editar verifier**. Só sua admissão
   waiver-aware pode emitir: full native1/target1/emitter2/wrapper0, exatas sete
   tuplas completas por fase, raw/config/grafo/hashes/negativos/outputs/recibo atuais
   preservados. Recibo/inventário conferidos antes de `node --test` e depois. Sem
   noCheck/transpile/type-strip/skipLibCheck/alias fake/output stale ou bypassreceipt.
   Rejeição por pins/engines/deps extras/grafo/negativos = **BLOCKED/erro exato**,
   não licença para modificar verificador, excluir fonte ou emitir manualmente.
3. Executar só o **nest-module.test.js emitido/admitido**, por path explícito;
   nenhuma descoberta geral de suites. HTTP/SQL ficam só no type graph: nada de
   requests/listeners, HTTP JS, PG, Docker ou testes G4. **29 units previstos, não
   resultados**. São candidatas reais chamando createTenantDatabase real, sem
   substituir factory/NodePgTx/DB por fake ou reutilizar port sentinela do probe.
4. Pool pg real inerte usa Unix path inexistente sob TMP owned, sem listener/PG*
   env herdado. Qualquer tentativa observada/connect/acquire/error/queue/client/
   socket inesperado é FAIL; ENOENT/deadline não satisfaz oracle de gate. Sem patch
   de métodos/driver; eventos zero não são spy universal de chamadas. Apenas owner
   fecha Pool. Contexts/filhos parciais são delimitados/aguardados, sem hang.
5. Dependências reais pinadas só em TMP: reutilizar manifest/lock/integrities finais
   ou adquirir normalmente engine-strict/scripts normais, env/npm/HOME/configs/cache
   vazios próprios, sem token/root write. Node26.13.0/TS7.0.2/Nest12.3.3/reflect0.2.2/
   rxjs7.8.2/RC.5/pg-types8.23.1/typesNode26.6.6; não inventar peer/engine suportado.
6. Persistir manifests/bytes/hashes/receipts/raw/counters e resultados efetivos;
   await dos processos/PIDs/PGIDs/Pool/contexts retornados, Unix paths/TMP owned
   limpos e ausência confirmada na mesma execução, inclusive falha/sinal. Sem resíduo
   ou completed falso; manter erro primário/cleanup. Sem gate ou runtime nesta chamada PO.

Registros novos exclusivos do executor futuro:

- `docs/implementation/012-di-only-execution.md`
- `docs/implementation/evidence/012-di-only-execution.json`

Escopo é runtime focal experimental de candidatas de produto, **não G5 PASS,
compatibilidade Nest final, QA-C, pacote instalado ou integração root**. Leitura
estática do pipeline009 atual mostrou inventário genérico das dependências no lock,
checker de todos src/tests, negativos, controle de staging e verifyReceipt; não há
prova documental de que este snapshot adicional já foi admitido. O GO é estritamente
condicionado a esses controles reais, sem ajustar o verificador para fazê-lo passar.
Esta preparação só story012/plano, sem execução de gates/DB/install/spawn/MCP midtask;
memória da conversa/FINALs fornecidos reaproveitada.

Validação documental desta exceção: leituras estáticas delimitadas do pipeline/
FINALs e uma validação `python3 -` read-only, exit0,
`DI_ONLY012_READINESS_DOCUMENTARY_OK; no admission or runtime executed`. 31 links
resolvidos; AC1–6 e record histórico012 byte-identical; Draft/depends011/DAG canônico
idênticos e acíclicos; três manifests finais conferidos/não aplicados, quatro targets
Test ausentes inclusive symlinks e dois registros futuros exclusivos. Nenhum gate,
admissão/emissão/runtime/DB/install/spawn/MCP midtask executado, sem repetição ou
resíduo próprio; só story012/plano editados por PO.

## 16. PO — Ready011 para implementação/provas, sem fechar AC3

Base conferida:009/010 **Done**, transições do coordenador após
[QA-A delta FINAL](../qa/009-010-lint-delta-review.md) e
[JSON](../qa/evidence/009-010-lint-delta-review.json), SHA-256
`5a4443f6c1b51758d0168d9d4250db9f393695f9d3fd729f1a2162fa34fc1d04`.
Lint0/445unit/29MJS/build60, PG19 reutilizado por hash, zero resíduos; native1/exato7
permanece e não há G3 integral/G4/G5 aprovados. QA-A lease encerrado, não é barreira
pendente nem motivo de repetir suas closures inalteradas.

**011 Draft → Ready**: preparar/implementar/provar não equivale a satisfazer todos
os AC. AC3 original continua **BLOCKED no erro secundário nativo oculto**, sem aceite
humano de mudança. Não reinterpretar o requisito como “somente observáveis”, não
reduzir assertions/waiver nem criar skip/todo verde. Esse risco impede QA-B final/
Done/G4 completo se não resolvido, mas não obstrui provas independentes úteis.

Apply/executar fica condicionado, sem novo loop SM/Architect/readiness:

1. Coordenador recebe reviews **FINAL independentes favoráveis por hash** observer
   `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab` e TestV4
   `68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`, conciliado com
   baseTest v2 `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5`.
   QA011-active-client-error-fix/011-overlay-v4 em escrita **não foram lidos**;
   Ready não presume veredito. Favorável estático não encerra HIGH runtime-unproven.
2. Dev aplica somente cinco targets `src/drizzle/{executor,lease,index,contracts}.ts`
   e `src/errors.ts`; Test somente quatro targets SQL já planejados, sob
   packages/tenancy. Partições disjuntas. Executor/lease e quatro testes ausentes;
   baselines existentes index=`f43c46af…bc71bc`, contracts=`2495e912…298b3`,
   errors=`1de5237f…cda170`, hashes integrais na story/JSON. Conferir novamente no
   apply e exigir autorização/hunks contextuais; divergência bloqueia overwrite.
3. Reconciliar V4 com produção v2/getter opcional sem quebrar controles antigos e
  14 unidades genéricas/21 negativos. V4 tem20 IDs SQL (19 +setter), **não resultados**.
   Novo checker integral da revisão combinada, com **todos inputs atuais do root**,
   core/fixtures/transitivos/pins/negativos + v2/V4; não reusar feedback noEmit antigo
   do parent como validação da combinação. QA-B admite somente via pipeline009
   inalterado/recibo fresco: full1/target1/emitter2/wrapper0/exato7/zero novos.
   Falha = BLOCKED, sem relaxamento, exclusão, fake SQL ou edição de verifier.
4. Após apply/freeze, executor runtime/QA-B **independente do Dev** executa novos
   gates comuns uma vez por revisão; o autor do apply não os duplica antes. Revisões
   e closures antigas inalteradas só por hash qualificado, sem promover resultados
   antigos ao executor novo. Se coordenador optar por primeira execução em snapshot
   completo privado sem apply, mesmas condições/reviews/admissão valem; não exige
   nova rodada de planejamento nem conclusão de HTTP/CLI/DI012.
5. SQL real da factory v2/role efetiva/PG18.6 em recursos owned, policies e oracle
   fechado18 inalterados. Contraprovas OLD/NEW HIGH em filhos/snapshots próprios,
   sem restaurar OLD no produto, mascarar client.error ou usar seam genérico como
   prova RLS. Setter/signals/descarte/savepoint e restante G4 geram resultados por
   caso; erro inesperado continua falha, AC3 continua BLOCKED/complete:false/exit
   não zero, nunca PASS global. Não usar `|| true`/skip para contornar esse estado.
6. Pools/clients/filhos/PIDs/PGIDs/sockets/containers/redes/TMP fechados/aguardados
   e ausência por IDs owned na mesma execução; cleanup falho preserva primário e
   falha. Nenhum recurso de outro executor CLI/PG/DI compartilhado ou encerrado.

**GO Ready condicionado para execução real** assim que os dois handoffs QA FINAL
chegarem. Nenhum novo manifesto/lock/pin/config/base/helper/pipeline alterado; 012/014
mantêm suas dependências/QA e futuro rebase do input privado011 v2 compatível.
Esta preparação só story011/plano; nenhuma aplicação, TSC/emissão/teste/DB/install/
spawn/MCP midtask ou edição de records/QA em WIP. Memória/evidências da conversa
reaproveitadas, sem outro planejamento geral ou pesquisa.

Validação documental única `python3 -`, read-only, exit0,
`READY011_DOCUMENTARY_OK; no code gates, apply or runtime`:40 links resolvidos,
009/010 Done e hash QA-A delta conferidos; AC1–6/record histórico011 byte-identical,
DAG idêntico/acíclico; Dev5/Test4 disjuntos, seis targets ausentes e três hashes
originais existentes iguais às baselines dos FINALs. Manifests observerV2/TestV4/
baseTestV2 conferidos. QA011 em escrita não lido; handoffs FINAL continuam condição.
Sem repetição, TSC/emissão/teste/DB/install/spawn/MCP ou aplicação de source; somente
story011/plano alterados. Ready de preparação não é aceite do risco AC3 nem QA-B PASS.

## 17. Decisão vigente011 — GO_PG_OWNED_IMPLEMENTATION

**05/11/2026.** Usuário autorizou **“implemente”** após a proposta pg-owned com
contrato tipado/savepoints próprios; não dispensou AC3. PO leu integralmente
[ADR0008](../decisions/0008-pg-owned-transactions.md), SHA-256
`5135e5afe349e8b4aa18e53e546f15707948ba2000f9d6b179d054a347846c4d`,
[desenho011](../implementation/011-pg-owned-transaction-design.md), SHA-256
`9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08`, e arquitetura
FINAL `489ff0a29a0909974c6515aa731363d0ff5f735d5c179cde00a0c62d41fd31c1`.
Alinhamento documental do gold standard/capacidades conferido sem finding impeditivo;
não é implementação, admissão de tipos, runtime ou autoaprovação de QA.

Esta seção supersede **somente** lifecycle/API/ownership/readiness011 antigos das
seções3–5/12–16; todo o texto anterior permanece histórico. Estado conferido:
009/010/013 **Done**, 011 **InProgress**, 012/014 **Draft**; DAG de entrega inalterado.
Não reabrir Done nem repetir spike/OLD/QA-A suficiente por inércia. Manifestb1d00,
26 units,20 IDs G4/46 markers e handoff2 são baseline histórica/oracles, não PASS
transferível ao novo manager. QA-B novo não espera012/014 nem requer outro SM/Architect.

**GO de implementação real no root**, após dispatch imediato do coordenador e
reconferência dos baselines/hunks/ausência da [story011](../stories/011-tenant-sql-executor.md):

| Owner exclusivo | Paths sob packages/tenancy | Records novos, já na File List011 |
| --- | --- | --- |
| Dev011, seis fontes | `src/drizzle/{executor,lease,contracts,index,transaction}.ts` (transaction novo), `src/errors.ts` | `docs/implementation/011-pg-owned-executor.md` + `docs/implementation/evidence/011-pg-owned-executor.json` |
| Test011, oito paths | `tests/{sql-executor.test,sql-executor.integration,executor-implementation.types,executor-contract.types,transaction.test}.ts` e `tests/support/{sql-test-schema,active-client-fault,pg-owned-transaction-fault}.ts` | `docs/implementation/011-pg-owned-tests.md` + `docs/implementation/evidence/011-pg-owned-tests.json` |
| QA/runtime independente, após ambos FINAL | Freeze integral/admissão/gates/provas e adaptação mínima de instrumentos I/O aceitos em despacho próprio; fontes read-only | `docs/qa/011-pg-owned-review.md` + `docs/qa/evidence/011-pg-owned-review.json` |

Dev/Test podem autorar paralelamente contra contratos públicos/privados FINAL;
Test não depende de produção WIP para autoria. Não criar runtime fake, instalar,
compilar/executar WIP ou manter tudo staged indefinidamente. Cinco fontes aplicados
e types009 conferem com desenho§1; transaction.ts+sete Test ausentes, inclusive
symlinks. Types009 baseline `1f4c3826e439ca1162da501e0be5ca6bd052c3ac69c4c671ea7ee0af6c7609b9`;
adaptar positivos/destructuring query view preservando16 directives, statements,
espaços/colunas/oracles/repaired checks. Novos negativos só em types011; pipeline009,
core/helpers010/oracle18/manifests/locks/configs/CLI013 e archives congelados read-only.

Callback passa honestamente a `TenantTransaction<R>{db,transaction,rollback}`:
`db` é Pick explícito do DB nativo, `tx.select` → `tx.db.select`; lifecycle SQL pg
na mesma conexão, sem Drizzle.transaction/novo driver/patch/shim/internals/casts.
Queries/resultados/RQB/raw/CTE/writes, opções root isolation/access/deferrable sem
snapshot, autorização/ALS/GUC LOCAL, observer/handoff/release-once são preservados
como requisitos a implementar/provar. Savepoints seriais próprios exigem taint,
drain e recuperação só confirmada; não revogam handles nem criam sandbox/auth nova.

**AC3 integral PENDING de prova nativa pg-owned root/savepoint**, nunca waived ou
resolvido pelo desenho: comandos awaited conservam primário/secundários reais,
collector único após release/cleanup; COMMIT incerto sem retry/rollback fabricado.
Preservar/adaptar26 controles,20 IDs G4+handoff2 e ampliar manager/faults/sinais.
Parent MJS futuro reutiliza I/O aceito com child novo FINAL e observações RAM reais;
instrumento terá owner/despacho próprios, sem supervisor/helper/admin novo ou
ownership compartilhado. Rejeição por reasonKind antigo não prova identidade AC3.

QA independente recebe freeze Dev+Test FINAL completo. Uma rodada de lint/typecheck/
test por código novo; um único preparo de teste via wrapper escolhido e mesmo receipt
para unit/SQL/faults, conforme desenho§11C/story. Build na fase de artefato; preservar
checagens obrigatórias009, raw exits/grafo/negativos/SRI/recibo e cleanup owned.
Node26.13.0/TS7.0.2/RC.5/pg-types8.23.1/strict/EOPT/skipLibCheck:false intactos;
G3 exact7/native1 não é TSC PASS; G4/G5 sem waiver. Nenhum output stale é executável.
Owners012/014 migram somente após contrato011 congelado e seus próprios despachos/
gates/dependências; autoria não libera integração/HTTP/consumer prematuros.

Registro central `.aiox/integrated-execution.json` **somente pelo coordenador**;
entrada `sql-pg-owned-po-readiness` lida, não editada. Esta chamada só reconcilia
story011 e acrescenta esta seção; preserva históricos/QA/FINALs. Parada no
**GO_PG_OWNED_IMPLEMENTATION**, sem código/TSC/probe/DB/install/gates/subagente/
supervisor/polling/MCP midtask. Memória do prompt/FINALs reaproveitada.
