# Disposição e sequenciamento — perspectiva PO da Etapa 2

**Atualização X01/story021 (antes019) — reconciliação07/11/2026:** o usuário autorizou a expansão da CLI no mesmo
pacote/bin. Implementada e concluída com [QA PASS local experimental](../qa/019-cli-expansion-x01-review-r8.md):
32 casos X01 PASS por instalação, incluindo dois faults de protocolo e cleanup
físico; sem suporte geral ou autorização de publicação. [Entrega e limites](../implementation/019-cli-expansion-delivery.md).
A classificação futura de X01 no corpo é baseline histórica; X02–X07 não foram
autorizadas por essa implementação.
[Identidades canônicas e alias históricos](../stories/README.md); numeração reconciliada
não significa que as frentes já foram integradas.

## Política vigente — ponte das stories 007/008

O [ADR 0004](../decisions/0004-drizzle-rc5-target.md) e a
[compatibilidade](../compatibility.md) registram a escolha explícita do usuário:
**Drizzle 1.0.0-rc.5 exato** é alvo de desenvolvimento/integração, não somente probe.
É prerelease, não suporte aprovado. NestJS continua latest estável (12.3.3 na
observação 006), Node 26.13.0, `strict: true`, `skipLibCheck: false` obrigatórios.
Nenhum range/dist-tag flutuante ou troca automática por outra RC/beta/estável;
mudanças exigem decisão explícita e validação; avaliar estáveis sem presumir suporte.

**O corpo abaixo permanece baseline histórica da Etapa 2**, inclusive as exigências
latest estável Drizzle em §1/F14/U01/PO-1 e a ausência então registrada de manifests.
Para o planejamento vigente, esses pontos passam a usar o pin RC e validação
integral dele; F04 condiciona relações à prova RQB v2 (`defineRelations`, config
`relations`, generics públicos), não à API 0.45.4. Ver direção atual na arquitetura.
U01 não se encerra por esta decisão; U05/U08 integrado/U09 mantêm seus pré-requisitos.
O [ADR 0005](../decisions/0005-g3-known-types-waiver.md) registra o aceite humano
“considero como aceitavel, remova o bloqueio”: **G3 — waiver parcial dos três
TS2307; demais verificações PENDING e obrigatórias**. Somente as três tuplas exatas
path/posição/código/mensagem de 006 no pin RC.5 deixam de impedir avançar a
implementação integrada em story própria; PO-1/U01 não recebem aprovação integral.
006 permanece FAIL/exit 1, três upstream / zero locais nos mínimos/adapted-v2.
Novos erros/locais diferentes bloqueiam; os 70 erros 0.45.4 não estão aceitos.
Futuro type gate separará diagnósticos aceitos e exit nativo não zero, nunca dirá
que tsc passou. Inferência/negativos, engines, build/exports, biblioteca integrada
e consumidor continuam por validar. **G4/G5 sem waiver**; não é PASS ou correção.
Install/ci e runtime/geração SQL sem DB não aprovam compilação, SQL/RLS, HTTP,
distribuição ou G3/G4/G5. Não se autoriza mysql2, patch/shim/supressão ou relaxar TS.
O core segue independente; instalar o pin/integrar exige futura story própria.
Esta ponte substitui pontualmente política e limite probe-only de 006, não seus
resultados, snapshots, recortes ou ADRs 0002/0003, que ficam preservados.

Data: 04/11/2026. **Proposta pendente de aceite humano e revisão de @architect; não é backlog aprovado, story, contrato público, suporte ou paridade de produto.**

## 1. Autoridade, baseline e integridade

Esta entrega responde à delegação de planejamento da Etapa 2. A consolidação do @architect está na [arquitetura](../architecture.md): D01 exige latest estável e D02 direciona transação explícita. Os contratos detalhados são propostas técnicas, não garantias implementadas. O [reporte final da Etapa 1](../research/reports/Auditoria%20crítica%20da%20referência.md) registra o estado histórico anterior à autorização de continuidade; sua frase “Etapa 2 NÃO INICIADA” não é uma nova conclusão deste plano.

Entradas: [292 capacidades](../research/03-feature-parity-matrix.md), [72 melhorias](../research/05-recommended-improvements.md), [riscos S01–S14](../research/04-security-and-gaps.md), arquitetura e `AGENTS.md`. Referência auditada: `@nestarc/tenancy@0.16.3`, SHA `81f97585b706289709ed51a68e242cc78e1c02fe`. Consulta focal nesta atividade ao módulo nesse SHA e ao agent-guide vivo confirmou que este último ainda se identifica como 0.16.2: não substituir o snapshot da auditoria pela documentação rolling.

- [capability-disposition.tsv](capability-disposition.tsv): uma linha por ID original da matriz, sem renumeração, remoção ou deduplicação entre owners. O título e toda a evidência original são obtidos pelo join exato `id` na matriz. Os oito agrupamentos editoriais não são unidades de contagem.
- [improvement-disposition.tsv](improvement-disposition.tsv): uma linha por ID editorial das 72 melhorias; `original_id` preserva também o ID local do owner. Inclusive `P3-M-P3-*`, `P7-P7-M*` e `P8-R*` permanecem literais.
- `aceite_ref` combina `AC-Fxx` abaixo com `03:ID` ou `05:ID`. `03:ID` significa a linha de capacidade com esse ID e seu **critério de aceite**, no arquivo 03; `05:ID` significa a seção da melhoria e seu teste/aceite no arquivo 05. São chaves de consulta, não anchors Markdown inexistentes. Aceite adaptado da família complementa, não apaga, o requisito-fonte.
- `riscos` aponta ao registro S01–S14, sem reclassificar hipóteses como exploits. `unidade` aponta às unidades candidatas abaixo; `X*` são expansões condicionadas, não dependências obrigatórias do artifact inicial.
- Todas as linhas têm estado `PENDENTE_ACEITE`. Mesmo uma obrigação já fixada por `AGENTS.md` não aprova aqui a assinatura ou solução proposta. Exclusões e adiamentos são **propostas explícitas de recorte**, não capacidades consideradas entregues.
- `capacidades_planejadas` nas melhorias é um mapeamento semântico desta proposta. Não substitui o campo Rastreio da auditoria: em especial, P3-M-P3-02…14 usam no catálogo referências numericamente próximas que não descrevem todo o conteúdo da recomendação; P7/P8 citam grupo sem IDs individuais. O mapeamento adicional explicita esses vínculos sem corrigir silenciosamente fontes.

Esta matriz não escolhe isoladamente versão do pacote, prazo, estimativa ou SLA. Driver, formato, API, chave GUC e ferramentas propostos pelo @architect constam no documento de arquitetura, que prevalece para esses contratos. Nenhuma capacidade nova sem origem foi incluída: unidades e gates agrupam IDs já existentes e invariantes locais.

**Reconciliação arquitetural:** autorização e contexto vivem na unidade transacional explícita, não em middleware/guard instalado automaticamente. P1-25 (decorator de parâmetro) foi movido para X07; metadata canônica do callback é a interface inicial. P1-17/26/32 foram adaptados ao fail closed do executor: não prometem impedir entrada no controller nem neutralização automática de contexto herdado. Header é alegação extraída pela aplicação/helper, não autorização. Esses recortes mantêm o aceite-fonte rastreável, mas não alegam compatibilidade idêntica com a API HTTP da referência.

## 2. Vocabulário de disposição

| Valor TSV | Decisão de planejamento proposta | Implicação para o primeiro artifact candidato |
| --- | --- | --- |
| `CORE_INICIAL` | Comportamento funcional necessário no recorte inicial NestJS/Drizzle. | Implementar e provar antes de declarar esse comportamento; não copiar a interface Prisma. |
| `TOOLING_INICIAL` | Ferramenta, fixture, documentação executável ou gate necessário para validar o núcleo. | Necessário como evidência; não implica export público de helper nem a CLI inteira. |
| `FUTURA_CONDICIONADA` | Capacidade relevante mantida em avaliação, opcional/deferida. | Sem suporte inicial alegado; demanda, contrato e lane própria são condição de promoção. |
| `NAO_PORTAR` | Mecanismo Prisma, legado ou responsabilidade fora da biblioteca. | Não portar literalmente; a linha registra alternativa/equivalência ou limite. **Recorte pendente de aceite**, não eliminação definitiva aprovada. |
| `SPIKE_BLOQUEANTE` | Incerteza que impede decidir ou demonstrar a garantia inicial. | Resolver com evidência e revisão antes do gate correspondente; não “entregar spike” como feature suportada. |

`CORE_INICIAL` descreve intenção, não implementação. `TOOLING_INICIAL` não transforma scanner, dry-run, mock, snippet compilado ou `doctor` em prova de segurança. Uma mesma intenção aparece em vários IDs: todos permanecem rastreáveis, embora uma unidade possa satisfazer mais de um.

## 3. Famílias, justificativas e aceites adaptados

### F01 — Configuração e DI NestJS (`AC-F01`)

Inicial: registro sync/async factory, dependências injetadas, validação sem ambiguidade e exports intencionais. `useClass`/`useExisting` ficam propostos como expansão ergonômica: factory é suficiente para o primeiro consumidor, mas o adiamento reduz o escopo frente à referência e exige aceite. Não copiar globalidade de providers nem compartilhamento de ALS entre cópias por inércia.

**Aceite:** consumer Nest latest compila, resolve apenas tokens permitidos, factory é aguardada, rejeição/zero/múltiplos seletores falham antes de uso. Duas cópias têm comportamento testado ou rejeição/limite explícitos; root DB não é export tenant-scoped por conveniência. Riscos S02/S11/S12. Origem: P1-01…08, P1-H10/H11, P6-10.

### F02 — Identificação, autenticação e autorização (`AC-F02`)

Inicial: entrada programática autorizada, validação configurável, header e interface de resolução aplicável ao lifecycle real. Header/UUID/igualdade não autenticam. A aplicação autentica e verifica membership antes de qualquer efeito protegido. Não construir IdP/JWT verifier obrigatório. Extratores JWT/subdomain/path/composite e cross-check são relevantes, mas não necessários ao primeiro artifact; todos os IDs ficam condicionados e sem claim inicial.

**Aceite:** credencial falsa/expirada e principal A alegando B não chegam ao callback/SQL. Missing/empty/invalid, throw/reject de resolver/validator, headers duplicados e canonicalização são especificados e testados. Ausência de extractor opcional não remove obrigação de rejeitar spoofing na integração consumidora. Se cross-check for adotado, matriz completa de ausência/divergência não se confunde com observação. Riscos S01/S14. Origem: P1-19/28…55, P1-H1/H2/H5, P2-21/31, P7-04/05/14/15.

### F03 — Contexto, lifecycle e ausência (`AC-F03`)

ALS transporta identidade, não conexão nem autorização. Núcleo exige restauração do caller, paralelismo e boundary neutro. Lifetime, cancelamento e nesting são bloqueantes de **definição e teste**, não obrigação de inventar revogação global ou abort SQL universal. Ausência de tenant e rota pública nunca concedem capacidade administrativa.

**Aceite:** A/B paralelos e A→B→A em scopes independentes sucessivos, não reentrada nested; erro/rejection e ingresso sob contexto externo não herdam autorização indevida. Frame herdado ativo/fechado é recusado, não implicitamente reutilizado. Descendentes tardios/tx retido têm limite explícito, teste negativo e política; não usar `storage.disable()` global por request. A integração consumidora encerra request com erro, sem callback protegido; cancelamento HTTP não garante rollback SQL. Riscos S01/S02/S07/S09. Origem: P1-12…18/20/21/24…34/58/59/71/74, H3/H4/H6/H7/H8.

### F04 — Executor explícito Drizzle (`AC-F04`)

Preservar equivalência funcional por callback `tx` público, não hooks de modelos, ITX privada, cliente genérico `any` ou facade com falsa transparência. Raw/CRUD/joins/CTEs e relações no `tx` precisam de provas por caminho; as relações entram no núcleo candidato apenas se a API estável passar. Prepared, batch/pipeline e poolers não são necessários no primeiro artifact. Publicidade de uma API nativa no objeto `tx` não equivale a claim de cobertura da biblioteca para todos os seus usos.

**Aceite:** exigir identidade autorizada; `set_config` parametrizado LOCAL aguardado antes do callback na mesma conexão/PID; sucesso/erro preservam retorno; commit/rollback/pool reuse limpos. Falha no setter impede callback. Sem fallback ao cliente base; escapes root/driver e builders retidos são demonstrados e delimitados, sem prometer sandbox contra código hostil. Tipos de schema/resultado/relations/returning preservados no consumer empacotado. Nesting/savepoint exposto pelo `tx` exige spike e prova de GUC antes/depois de rollback, ou recorte tecnicamente demonstrável; não presumir que um wrapper consegue proibi-lo. Riscos S02/S03/S12. Origem: P1-67…72, P2-01/03/14…22, P8-03…10/14, P2-M1/M4, P8-R5/R7.

### F05 — Writes e integridade de schema (`AC-F05`)

Equivalência é isolamento em insert/update/bulk/upsert/returning, não mutação `create`/`createMany`/`upsert.update` Prisma. Propõe-se **não portar esses hooks**; manter dados explícitos e avaliar defaults SQL, rejeição de mismatch e constraints antes de fixar contrato. Nenhum gerador de schema de negócio ou injeção universal automática é pressuposto.

**Aceite:** escolher comportamento explícito/default e provar com PostgreSQL: tenant ausente/próprio/cruzado, alteração de chave, lote misto atômico, `ON CONFLICT`, retorno e rollback, tipos strict. `WITH CHECK` não é dispensado por helper. FK A→B e unique scoped/global têm responsabilidade/limite documentados e testes quando exigidos pelo exemplo. Nested writes não ganham suporte pela grafia de uma API Prisma. Riscos S02/S03. Origem: P2-07…13/26/32, P7-06/12, P8-13, P2-M3/M5.

### F06 — PostgreSQL RLS, GUC, roles e DDL (`AC-F06`)

Necessário inicialmente: policies reais, chave coerente, roles segregadas e least privilege. Tooling inclui SQL revisável/fixtures de setup e verificação, não migration automática em banco do consumidor nem gerenciamento administrativo universal. Views/definer, domains e schemas arbitrários não recebem suporte genérico inicial. Bypass administrativo e shared tables não são atalhos para desativar RLS.

**Aceite:** runtime não owner/superuser/BYPASSRLS e sem caminhos recuperáveis equivalentes; considerar `session_user`, `current_user`, memberships, ownership/FORCE, grants e ausência de TRUNCATE. `USING`/`WITH CHECK`, GUC null/empty/invalid, tipos físicos e quoting comprovados no DB. Consistência config/DDL/diagnóstico/docs; rollback DDL e drift preservado/reportado, nunca auto-fix silencioso. Demonstrar limite de adulteração GUC/sessão pré-contaminada: aplicação confiável não é sandbox SQL. Riscos S03/S05/S14. Origem: P1-09/10/22/23/69, P2-02/23…34/41, P3-19/22…30, P8-01/02/12, P2-M2/M5, P8-R3/R6.

### F07 — Inventário e diagnóstico mínimo (`AC-F07`)

Proposta de tooling inicial: inventário físico explícito e comando de auditoria **single target read-only**, operável via CLI. Não decide formato público final nem implementa os comandos por simples paridade de nomes. Sem inventário inequívoco não há afirmação de cobertura. Catálogo reporta estado/drift/unsupported; não certifica equivalência arbitrária de policies. Active A/B, índices avançados, batch/deadline agregado e check textual completo ficam condicionados. A suíte de segurança independente continua obrigatória.

**Aceite:** vazio intencional distinto de input incompreendido; mapping lógico/físico e tipo têm origem, duplicates/unknown não viram healthy. Targets inequívocos e sem concatenação insegura; login runtime dedicado, catálogo consistente ou limites claros, cleanup em erro. Roles recuperáveis/permissive efetiva extra são finding; unsupported/inconclusivo não é sucesso. Canários em todos os outputs; sem DSN administrativa ou correção automática. Sem dados de tabela por default; active só com autorização separada quando futuramente incluído. Riscos S04/S05/S06/S10. Origem: P3-16/18/21/38…56, P2-40, P3-M-P3-01/07…13.

### F08 — CLI expandida, scaffold e legados (`AC-F08`)

`init`/`check`, prompts, preview, overwrite, lexer SQL, naming genérico e templates custom são propostas futuras, não pré-requisitos do primeiro artifact. Não portar parser PSL, descoberta `schema.prisma`, metadata por regex TS/Prisma, fallback de tipo desconhecido para TEXT, extensão Prisma ou markerless legado. Input/DDL/validação equivalentes são preservados em F06/F07; não há consumidores legados desta biblioteca que justifiquem compatibilidade automática.

**Aceite:** CLI mínima inicial tem argv estrito/help/exit/output e nenhum efeito em erro de uso. Ao promover geração: plano coerente, zero DB/zero writes em dry-run, falha/recusa parcial não anuncia sucesso, quoting/limite de nome/collision verificados. Check só afirma seu subset e nunca “safe to apply”; não infere shared do mesmo SQL. Parser legado excluído com alternativa rastreada, não declarado adaptado. Riscos S04/S06/S10/S14. Origem: P3-01…15/17/20/22…37, P6-05, P3-M-P3-01…07/14.

### F09 — Transportes e recursos distribuídos (`AC-F09`)

Planejamento complementar de07/11/2026: [X03–X05](x03-x05-conditional-roadmap.md),
com [X03](x03-transports-proposal.md), [X04](x04-resources-proposal.md) e
[X05](x05-observability-proposal.md). São propostas, **sem autorização de
implementação**; não alteram as disposições históricas deste documento.

HTTP S2S/Bull/BullMQ/Kafka/gRPC permanecem propostas opcionais por demanda. Execução programática fora de HTTP no núcleo **não significa suporte de worker/cron/framework**. GraphQL/WS/Rabbit/managed proxies e similares não recebem suporte por skip de guard ou shape estrutural. Mecanismo genérico de retry/exactly-once/idempotência de negócio não é requisito da biblioteca inicial.

**Aceite ao promover:** origem autenticada e membership no consumo; producer cru/falso/revogado, carrier fresco A→B→missing, conflito/casing, batch misto/replay e cancelamento sem efeitos. Nest producer/processor reais e SQL/RLS na role efetiva em lane própria. Hot Observable/callback externo deve vincular trabalho efetivo ou ser explicitamente unsupported; wrapping de `next` não basta. Riscos S01/S07/S10. Origem: P1-27/57/73, P4-01…16, P7-18/19/20/31/34, P4-M1…8.

### F10 — Cache, resource keys e search (`AC-F10`)

Propostas futuras; não inserir Redis/cache/vendor no núcleo para alegar paridade. Prefixo não autoriza acesso nem protege search por si. Adiar adapter não adia documentação inicial de que RLS só protege banco.

**Aceite ao promover:** A/B com mesma chave, namespace por app/recurso, sem fallback global em missing, autorização antes de lookup, shared comprovadamente público. Métodos e dimensões de principal/input em cache testados por HTTP real; backend search prova filtros, hits/counts/aggregations/fetch-ID e ingest separadamente. Migração de chaves e Unicode/separadores sem suposições. Riscos S01/S08/S11. Origem: P5-01…10/21/22, P7-21…23, P5-M01…03/M08/M09, P7-P7-M06.

### F11 — Eventos, diagnóstico observacional e OTel (`AC-F11`)

Propostas opcionais; não requerer emitter/SDK/exporter no primeiro artifact. Erros de ausência, logs mínimos seguros e hooks de controle aguardados continuam iniciais em F02/F03/F07; não são justificativa para implementar pipeline observacional. Métricas de pool só com necessidade operacional medida.

**Aceite ao promover:** ativação explícita, ausência física do peer não quebra root/types, observers não autorizam nem dão auditoria durável, rejections contidas sem mascarar erro. Payload mínimo/canários/labels estáveis sem tenant/segredos; span fecha uma vez e mede apenas o lifecycle prometido, com provider real. Riscos S09/S11. Origem: P1-64…66, P5-11…20, P7-24, H8, P5-M04…07/M10.

### F12 — Harness seguro e oracle (`AC-F12`)

Tooling inicial bloqueia qualquer execução destrutiva em alvo não comprovadamente novo e descartável. Redis é extensão condicionada ao transporte, mas a obrigação de isolamento vale desde o primeiro harness PostgreSQL. Oracle privilegiado só na fixture descartável, separado da role testada, nunca export administrativo do produto.

**Aceite:** identidade/endpoint/volumes próprios, recusa de URLs externas/recursos existentes/inputs `.env`, dois runs isolados, cleanup só do criado em setup-failure/error/cancel. Negativo deliberadamente mutado é detectado por oracle independente, não por contagem invisível sob RLS. Redação de logs e teardown verificáveis. Riscos S10/S13. Origem: P2-43/46, P4-14, P6-23/25, P2-M6/P4-M8/P6-M6-03.

### F13 — Artefato e consumidor externo (`AC-F13`)

Distribuição reutilizável e tipos rigorosos são requisitos iniciais. Não copiar o pacote Prisma, tarball inteiro ou fixture SaaS legacy. Formato CJS/ESM/export maps é decisão bloqueada por teste latest Nest, não promessa dual-format. Helpers públicos opcionais podem esperar; harness interno não exige export `/testing` inicial.

**Aceite:** um tgz identificado por digest, instalação fora da árvore sem symlink fonte, root/entrypoints anunciados importáveis e declarações strict sem peers opcionais fisicamente presentes. Nenhum Prisma em runtime/API/d.ts/CLI. Conteúdo JS/d.ts/bin somente quando anunciados; sem segredos/stale dist, atribuição MIT quando reutilizado conteúdo. O mesmo candidato é usado no consumer e E2E; não promover resultado de versão histórica a candidato. Riscos S11/S12/S13. Origem: P1-11/60…63, P6-01…11/20…22/28/29, P7-30, P6-M6-01/02/06.

### F14 — Compatibilidade e tipos (`AC-F14`)

Última estável de NestJS e Drizzle é **obrigatória**, inclusive atualização da lane quando houver nova estável. O registro arquitetural indica Nest 12.3.3/Drizzle 0.45.4/Kit 0.31.11 em 04/11/2026; reconferir registry antes de fixar versões. Node 26.13.0 é obrigatório. Não trocar por release antigo/RC/beta, relaxar engine, `skipLibCheck`, `any` ou casts que apaguem inferência para desbloquear.

**Aceite:** diagnóstico reproduzível das falhas P8, solução demonstrada no conjunto latest estável, compile estrito biblioteca+tgz consumidor e instalação normal no runtime exato; DB/HTTP reais completam a lane. Range de peer não é matriz de suporte; versões anteriores/drivers adicionais só após teste separado. Se upstream impedir latest, escalar blocker; não substituir alvo unilateralmente. Riscos S11/S12/S14. Origem: P6-04/09/12, P7-02, P8-11, P1-H11/P6-M6-04/P8-R1/R2/R8/R9.

### F15 — Evidência, testes e exemplos (`AC-F15`)

Tooling inicial: unit/type/lint/build, suíte DB e consumer, exemplo Nest autenticado executável e relatório por lane. Não transplantar números de cobertura ou E2E da referência. Corpus documental estático, API gerada e site têm proveniência distinta. Site/CDN independente não entra no recorte inicial.

**Aceite:** comando/exit/runtime/deps/driver/PG/role/fixture/artifact/corpus identificados; A/B/C conhecidos, não prova vacuamente vazia. Separar unit mocks, HTTP em processo, PostgreSQL real e instalado; regressão de isolamento bloqueia. Coverage considera exclusões e thresholds a definir sem inventar percentual. Snippets efetivamente anunciados compilam e exemplos não injetam root em controllers. Riscos S01/S02/S12/S14. Origem: P6-13…16/18/19/24, P7-01/03/26…29/33, P3-56, P7-P7-M01…05/P3-M-P3-13.

### F16 — Performance (`AC-F16`)

Proposta futura condicionada a pergunta operacional e budget; não é requisito de suporte do primeiro artifact e não gera percentual/SLA. Sem claim de overhead zero ou superioridade Drizzle.

**Aceite ao promover:** baselines equivalentes na mesma role/policies/dataset/pool, múltiplos runs/ordem/workload/tails, fontes reconstruíveis e raw/environment/hashes retidos. Microbenchmark ALS e end-to-end têm hipóteses distintas. Harness F12 vem antes de qualquer reset. Riscos S02/S10/S14. Origem: P2-44/45, P7-32, P2-M7/P7-P7-M07.

### F17 — Publicação e supply chain (`AC-F17`)

Inicial: lock/manifest coerentes, triagem audit e provenance do candidato. OIDC/registry, tag imutável, automação de release e upload externos são condicionados a autorização de publicação, não necessários para gerar tgz local validável. Nenhuma chamada remota de escrita autorizada por este plano.

**Aceite:** gate de advisory relevante/reachability e exceção motivada com expiração, não `audit fix` irrestrito nem queda de severidade silenciosa; artifact/digest/source/deps íntegros. Antes de publicar, identidade versão/tag/workflow deve coincidir, gates obrigatórios sem `continue-on-error`, provenance verificável e ausência de verificações não alegada como sucesso. Riscos S13/S14. Origem: P6-17/18/22/26/27/30, P6-M6-05.

## 4. Unidades candidatas e DAG

Não são stories e não autorizam implementação. @architect confirma contratos; após aceite do recorte, @sm/@po podem detalhar stories e @qa define/verifica gates, sem autoconcessão de PASS por este plano.

| Unidade | Entrega/limite proposto | Pré-requisitos |
| --- | --- | --- |
| U00 | Revisar recorte linha a linha; decidir auth/contexto, nesting/lifetime, GUC, writes, inventário e limite de ameaça. | Aceite humano incremental da arquitetura; fontes 03/05. |
| U01 | Spike latest estável/Node26/types/driver público e formato do pacote; reproduzir/solucionar P8. | U00; nenhuma instalação implicitamente autorizada aqui. |
| U02 | Harness descartável, oracle independente e logs seguros, operáveis por CLI. | U00; antes de testes destrutivos de U01/U04/U07/U09. |
| U03 | Contexto autorizado, ALS neutro, erros/retornos e lifetime definido/testado. | Contrato U00; conjunto de versões U01 para código. |
| U04 | GUC/DDL revisável, policies/grants e comportamento de writes/constraints. | U00 + U01; U02 para prova DB. |
| U05 | Executor público tipado, `tx` explícito e pré-condições fail closed. | U01 + U03 + contrato U04; U02/U04 para prova DB. |
| U06 | DI sync/async-factory e HTTP com auth/membership anterior ao contexto autorizado; nenhuma transação request-wide implícita. | U01 + U03 + contrato de integração U00; U05 para fluxo protegido completo. |
| U07 | Diagnóstico mínimo CLI read-only/single target e inventário explícito, saneamento e achados honestos. | U00 + U01 + U04; U02 para testes; não exige U05 para catálogo. |
| U08 | Build/declarations/exports/pack e consumer strict fora da árvore, sem opcionais/Prisma. | U01; validação completa depende U03…U07. Pode começar com skeleton sem alegar suporte. |
| U09 | Segurança Drizzle/PG real + Nest HTTP + consumer do mesmo tgz; concorrência, falhas, cancel/rollback/reuse e oracle. | U02 + U04 + U05 + U06 + candidato U08; U07 verificado independentemente. |
| U10 | Exemplo executável e evidência por capacidade/lane/versão; suporte/unsupported explícitos. | Contratos U00/U01; finalização após U07/U08/U09. |
| U11 | Supply chain, identidade e publicação/provenance remota, somente se autorizada. | Candidato U08 + U09 + U10 + gates; não bloqueia empacotamento local. |
| X01 | CLI expandida init/check/active/batch/índices/geração. | Demanda e aceite próprio + U04/U07/U08; F07/F08/F12. |
| X02 | Prepared, pipeline/batch, poolers, drivers e relações/objetos SQL além do subset inicial comprovado. | Demanda e aceite por superfície + U01/U04/U05/U09; F04/F05/F06/F14. |
| X03 | Transportes/brokers/adapters/hot sources. | Demanda, auth por transporte e harness próprio + U03/U05/U08/U09; F09/F12. |
| X04 | Cache/resource/search e isolamento fora do PG. | Demanda/backend/ownership + U03/U08 e lane F10. |
| X05 | Eventos/OTel/pool metrics. | Demanda/política privacidade + U03/U08 e lane F11. |
| X06 | Benchmark e análise de performance. | Hipótese/budget + U02/U05/U09 e metodologia F16. |
| X07 | Ergonomia DI/extractors/testing públicos, adapters HTTP adicionais e docs site/CDN. | Demanda e contrato + U06/U08/U10 e gates específicos. |

```text
U00 -> U01
U00 -> U02
U00+U01 -> U03
U00+U01 -> U04  (prova DB só após U02)
U01+U03+contrato U04 -> U05
U01+U03+contrato U00 -> U06
U00+U01+U04 -> U07  (prova DB só após U02)
U01 -> U08 skeleton; U03+U04+U05+U06+U07 -> U08 candidato
U02+U04+U05+U06+U08 candidato -> U09
U07+U08+U09 -> U10 final -> aceite de candidato local
U08+U09+U10+autorização de publicação -> U11
demanda+aceite próprio+unidades-base -> X01…X07 (sem aresta reversa obrigatória)
```

U08 candidato antecede U09; falhas de U09 geram nova revisão/digest de U08 e repetição dos gates, não ciclo de dependência impossível. Testes podem ser especificados antes do código e executados incrementalmente; nenhum artifact passa por existência de skeleton.

### Paralelização permitida e proibida

- U01 diagnóstico offline e desenho U02 podem avançar em paralelo após U00; probes DB de U01 aguardam U02. Não contornar bloqueio strict usando lane mais antiga para avançar alegação de compatibilidade.
- Contratos fechados permitem U03 e U04 em paralelo; U05 depende de ambos. U06 pode avançar sobre contexto com fixture controlada, mas isso é teste HTTP/contexto, não prova SQL. U07 catálogo pode avançar independente de U05.
- U08 skeleton e especificação do corpus U10 podem avançar em paralelo às implementações. Consumer final e exemplo de uso real precisam do candidato e contratos finais. Não aprovar d.ts de skeleton como garantia dos tipos finais.
- Lanes de U09 podem paralelizar **com DB/roles/volumes/oracles exclusivos**, mas o mesmo tgz/digest e conjunto de versões. Não compartilhar conexão configurada, global ALS mutável de teste, target destrutivo nem alterações concorrentes de manifesto/lock/exports.
- X01…X07 podem ser planejadas em paralelo após o aceite específico. Alterar contrato comum, chave GUC, inventário scoped/shared, formatos de chave ou versão exige coordenação serial/revisão. A delegação atual não autoriza executar esses trabalhos.

## 5. Gates de saída propostos

Os IDs `PO-*` abaixo são locais a esta decomposição. Correspondência com a estratégia consolidada: PO-0 → G2 documental; PO-1 → G3 de compatibilidade; PO-2/PO-4 → pré-condições e execução de G4; PO-3 → qualidade transversal G3–G5; PO-5 → G5; PO-6 → publicação opcional, não o G6 de tooling/opcionais. Isso evita confundir o G3 bloqueado por Drizzle com uma revisão documental.

| Gate local | Exigência | Bloqueio/limite |
| --- | --- | --- |
| PO-0 — integridade/escopo | 292 IDs e 72 melhorias com join 1:1, famílias/risco/aceite, nenhum sem disposição; humano aceita recorte antes de implementação. | Plano documental não é PASS de QA ou paridade. |
| PO-1 — contratos e latest | U00/U01 resolvem P8 strict, versões registry reconferidas, driver público/tipos, auth/lifetime/nesting/GUC/writes e pacote. | Node26.13.0 + Nest/Drizzle latest obrigatórios; sem RC/downgrade/override/skipLibCheck como contorno. |
| PO-2 — segurança operacional | U02 prova alvo descartável/ownership, recusa externos, cleanup e oracle. | Nenhum runner destrutivo antes; não ler `.env`. |
| PO-3 — qualidade local | lint, typecheck, unit tests, build; consumers/snippets com tsconfigs próprios e strict. | Manifesto raiz da biblioteca não existe neste snapshot; comandos de produto ainda não executáveis. Não substituí-los pelo website. |
| PO-4 — isolamento real | U09 usa role efetiva/policies reais, CRUD/raw, missing/spoofing/A/B, joins/relações do subset, writes/upsert, mesma tx/PID, erro/cancelamento/rollback/concorrência/pool reuse e negativos com oracle. | Sem efeito protegido antes de autorização; sem herança residual. Prepared/pooler/transporte só promovidos com lanes próprias. |
| PO-5 — instalado e evidência | U07/U08/U10, normal install Node26, strict sem opcionais físicos, exports/imports suportados, mesmo digest em E2E, conteúdo/license/proveniência/audit e docs corretas. | Nenhum suporte por peer range/shape; nada de paridade integral; cada claim tem evidência. |
| PO-6 — publicação opcional | U11, identidade imutável/versionamento/provenance e autorização explícita. | Não publicar npm, fazer push, PR, tags ou mudanças remotas nesta atividade. |

Não usar o resultado limitado de `doctor` como substituto de PO-4/G4. No primeiro artifact, diagnóstico operacional pode ser restrito ao contrato de policy suportado; custom SQL desconhecido é unsupported/inconclusivo, nunca saudável por omissão. A suíte descartável testa writes; o diagnóstico operacional permanece read-only.

## 6. O que não exige suporte no primeiro artifact

Proposta pendente: versões antigas de Nest/Node, mais de um driver, poolers/managed proxies, statement pooling; prepared/batch/pipeline; APIs Prisma de extensão/injeção/array transaction; bypass administrativo/sharedModels; geração automática de schema/CLI init/check/markerless/active/batch; todos os tipos/schema/views/domains/custom policies; cinco extratores e cross-check; useClass/useExisting; helper público `/testing`; Fastify/GraphQL/WS; Kafka/Bull/gRPC/Redis/search/cache; OTel/events/pool metrics; site/CDN; benchmark e publicação registry/OIDC.

Isso **não** dispensa testes negativos de fronteiras expostas, limite explícito no README/compatibilidade, consulta da última estável, instalação de consumidor externo ou prova PG real. Native `tx` retido, nesting/savepoint e cancelamento não podem ser simplesmente declarados “futuros” para esconder falha de lifecycle inicial: resolver spike/limite verificável antes do candidato. Suporte posterior exige promover cada ID, registrar decisão e passar os testes adicionais, não apenas remover a palavra “deferido”.

## 7. Validação desta entrega

Somente os três arquivos de `docs/planning/` pertencem a esta entrega. Sem stories, implementação, instalação, mudança de arquitetura/website/auditoria, testes DB ou publicação. README e manifesto raiz ausentes, Git não inicializado: não há diff Git nem execução legítima dos scripts raiz de qualidade da biblioteca neste snapshot.

Validação mecânica offline executada com `python3`/`csv.DictReader`/expressões regulares sobre as fontes e os TSVs: **PASS_DOCUMENTARY_ONLY**. Conferidos igualdade de conjuntos de IDs (não só totais), unicidade, IDs originais das melhorias, campos obrigatórios, enums, estado pendente, famílias/aceites/unidades existentes, riscos S01–S14 e todos os joins de capacidades das melhorias. Não há IDs extras, faltantes ou duplicados. Resultado documental, sem alegação de QA/isolamento/compatibilidade.

| Owner | Capacidades verificadas | Melhorias verificadas |
| --- | ---: | ---: |
| P1 | 74 | 11 |
| P2 | 46 | 7 |
| P3 | 56 | 14 |
| P4 | 16 | 8 |
| P5 | 22 | 10 |
| P6 | 30 | 6 |
| P7 | 34 | 7 |
| P8 | 14 | 9 |
| **Total** | **292** | **72** |

| Disposição proposta | Capacidades | Melhorias |
| --- | ---: | ---: |
| CORE_INICIAL | 64 | 7 |
| TOOLING_INICIAL | 74 | 25 |
| FUTURA_CONDICIONADA | 116 | 26 |
| NAO_PORTAR | 19 | 0 |
| SPIKE_BLOQUEANTE | 19 | 14 |
| **Total** | **292** | **72** |

Nenhuma melhoria foi apagada por sobreposição; zero em `NAO_PORTAR` para melhorias significa que todas as recomendações têm uma resposta de planejamento, não que todos os mecanismos descritos nelas serão implementados. As 19 capacidades `NAO_PORTAR` mantêm a proposta de alternativa/limite e o aceite original consultável.

Índice por família (o mapeamento exaustivo é a coluna `familia`, não estes totais):

| Família | Capacidades | Melhorias |
| --- | ---: | ---: |
| F01 | 10 | 1 |
| F02 | 33 | 5 |
| F03 | 21 | 3 |
| F04 | 33 | 5 |
| F05 | 12 | 1 |
| F06 | 33 | 6 |
| F07 | 24 | 6 |
| F08 | 24 | 4 |
| F09 | 23 | 7 |
| F10 | 13 | 5 |
| F11 | 14 | 5 |
| F12 | 5 | 3 |
| F13 | 16 | 4 |
| F14 | 5 | 6 |
| F15 | 18 | 8 |
| F16 | 3 | 2 |
| F17 | 5 | 1 |
| **Total** | **292** | **72** |

Reprodução mínima da verificação de contabilidade e dos joins, a partir da raiz, sem alterar arquivos:

```sh
python3 - <<'PY'
from pathlib import Path
from collections import Counter
import csv, re

caps = set(re.findall(r'^\| (P\d+-\d+) \|',
    Path('docs/research/03-feature-parity-matrix.md').read_text(), re.M))
imps = dict(re.findall(r'^- \*\*ID:\*\* `([^`]+)` \(original `([^`]+)`\)\.',
    Path('docs/research/05-recommended-improvements.md').read_text(), re.M))
for name, source, total in [('capability', caps, 292), ('improvement', imps, 72)]:
    with Path(f'docs/planning/{name}-disposition.tsv').open() as f:
        rows = list(csv.DictReader(f, delimiter='\t'))
    ids = [row['id'] for row in rows]
    assert len(ids) == len(set(ids)) == total
    assert set(ids) == set(source)
    assert all(None not in row and all(row.values()) for row in rows)
    assert all(row['estado'] == 'PENDENTE_ACEITE' for row in rows)
    if name == 'improvement':
        assert all(source[row['id']] == row['original_id'] for row in rows)
        assert all(set(row['capacidades_planejadas'].split('/')) <= caps for row in rows)
    print(name, len(rows), dict(Counter(row['disposicao'] for row in rows)))
print('PASS_DOCUMENTARY_ONLY')
PY
```

Quality gates npm de produto não executados: `package.json` raiz ausente, sem biblioteca implementada. Não foram instaladas dependências para fabricar uma execução verde. A revisão de conteúdo e o aceite dos recortes continuam pendentes mesmo com contabilidade documental correta.
