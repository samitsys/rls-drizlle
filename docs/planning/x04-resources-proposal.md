# X04 — cache, resource keys e search tenant-aware

**PROPOSTA / implementação NÃO AUTORIZADA.** Nenhum backend escolhido, peer
instalado ou formato público aprovado. Aplicam-se C0 e os gates do
[plano comum](x03-x05-conditional-roadmap.md).

## Objetivo, alternativas e escopo

Separar composição de nomes, elegibilidade de cache e enforcement de busca.
Alternativas: apenas helpers explícitos; adapters opcionais por recurso (proposta
preferida quando houver consumidor); wrapper genérico que só repassa scope (não
aceitável como garantia de isolamento). Não obrigar Redis/vendor no core, nem
criar codec universal para recursos ainda sem uso. Root/d.ts não devem carregar
peers cache/search. Entrypoints e APIs serão decididos no desenho autorizado.

Resource keys são nomes, não ACL. Search tenant-aware só pode ser anunciado com
backend/adapter real comprovado. OpenSearch foi consultado para avaliar filtros,
**não selecionado**. Indexação, invalidação e consistência são contratos distintos;
sem mecanismo genérico de CDC/outbox nem sincronização DB→índice presumida.

## Fronteiras e invariantes propostas

- Autenticar e autorizar principal/dimensões/recurso antes do **lookup**, inclusive
  cache hit. Não pular a autorização porque há resposta pronta. Perfil/contexto
  multidimensional015–017 continua canônico; um tenant sozinho pode não separar
  respostas por conta, sujeito, permissões ou versão da policy.
- Missing/invalid/denied nunca usa chave global/crua. Em API protegida, falhar antes
  de storage/search. Se cache interceptor permitir skip, isso só evita storage;
  **não autoriza handler**. Gate do handler permanece obrigatório e independente.
- Key inclui ownership de app/ambiente/recurso/versão e dimensões que determinam
  a resposta, com encoding não ambíguo. Definir política de Unicode, bytes versus
  code units, delimitadores e colisões; não normalizar identidades por suposição.
  Testar namespace de cache versus resource no mesmo store.
- Não pôr tokens, URLs sensíveis, payload ou principal bruto em key/logs. Hash
  determinístico não é anonimização; não corrige autorização nem redige baseKey.
- Proposta conservadora: cache de resposta GET opt-in; métodos não aprovados
  recusados para cache mesmo com metadata/key factory. HEAD/métodos adicionais
  precisam decisão explícita, não herança acidental de Nest. Shared somente para
  resposta comprovadamente pública/invariante, não flag de bypass do banco.
- Toda variação relevante (input normalizado de domínio, principal/conta/sujeito,
  locale/versão de permissão se aplicável) deve integrar a identidade da resposta
  ou tornar a operação não cacheável. Credenciais não entram como key material.
- Search recebe escopo autorizado canônico e seleciona índice permitido pelo
  servidor. Cliente não pode alterar tenant/index/filter obrigatório. Enforce
  antes da consulta: pós-filtrar hits não protege contagem, agregações ou fetch-ID.
- ACL/credenciais do backend são fronteira própria e consumer-owned. A lib não
  impede quem possui credenciais diretas privilegiadas de ignorar o adapter;
  documentar esse limite sem vender RLS como proteção externa ao PostgreSQL.
- Definir ownership de clientes/conexões; não fechar cliente compartilhado do
  consumidor sem contrato. Falha de backend pode propagar erro seguro ou skip
  cache conforme decisão, nunca ampliar escopo/retornar dados de outro tenant.

## Etapas propostas e rastreabilidade

IDs R* são lotes de planejamento, não stories.

| Etapa | Entrega / dependências | Aceite de promoção futura | Origem |
| --- | --- | --- | --- |
| R0 | Matriz de recursos, autorização, dados públicos/privados e ownership; C0 | Backend e operações selecionados, variáveis de resposta e política missing explícitas; sem generalização multi-vendor | P5-02/P5-06/P5-10/P5-21, P5-M01/M02/M03/M08 |
| R1 | Contrato de resource keys ligado ao recurso escolhido; R0 | Encoding/namespace inequívocos, A/B e apps/resources disjuntos; missing não devolve raw key; migração/reversão seguras | P5-01/P5-02/P5-08, P7-22, P5-M01 |
| R2 | Cache explícito e backend aprovado; R0/R1 + harness | get/set/delete e operações anunciadas isoladas, TTL/unidades reais, invalidação de A não afeta B; sem reset global | P5-01/P5-05/P5-08/P5-10/P5-21, P7-21 |
| R3 | Adapter Nest HTTP opcional; R2 + contrato HTTP reconciliado | Auth antes de hit, elegibilidade antes de key metadata/factory, variações de resposta testadas e shared público explícito | P5-04/P5-06/P5-07, P5-M02, P7-21 |
| R4 | Search com vendor escolhido separadamente; R0 + harness | Enforcement real em ingest e leitura, índice/filtro obrigatórios não substituíveis; hit/count/aggregation/fetch-ID isolados | P5-09/P5-21/P5-22, P7-23, P5-M08 |
| R5 | Pacote consumidor, exemplos e limites; todas as lanes promovidas | Root/types sem peers fisicamente presentes, mesmo candidato em HTTP/backend, migração/cleanup e privacidade documentadas | P5-07/P5-22, P5-M09, P7-P7-M06, AC-F13 |

Search R4 pode ser promovido sem cache R2/R3; não depende de X03/X05. RLS só
entra como prova adicional nas operações que de fato usam PostgreSQL.

## Testes e operação necessários

### Keys/cache

- A/B com mesma logical key e mesmo ID de recurso; duas apps/resources no store;
  delimitadores embutidos, Unicode/surrogates/empty/length e conflito de namespace.
  Defaults compartilhados não podem esconder colisão. Contraprovas de encoding.
- Missing e autorização negada com storage spy + backend real: nenhuma leitura/
  escrita; caso de skip confirma que o gate do handler ainda nega operação privada.
- Nest HTTP real GET/HEAD/POST/PUT/PATCH/DELETE com/sem metadata string/factory,
  mesma rota e inputs/principals/contas diferentes. Mutação não é short-circuitada
  por cache indevido. Shared não recebe resposta personalizada ou tenant-private.
- TTL/expiração usando unidade da versão escolhida, hit/miss sem confundir null/
  undefined, invalidação e concorrência; não inventar defaults. Revogação após
  warm cache deve negar antes de hit; TTL não é garantia de revogação imediata.
- Migração de key: estratégia versionada/invalidação controlada; não buscar
  namespace antigo ambíguo como fallback. Delete/batch, se anunciados, ficam
  limitados ao escopo autorizado; sem wildcard/reset que atinja B/outro app.
- Falhas get/set/delete, logger e key factory não expõem chaves/payloads/segredos;
  canários cobrem também logs emitidos pelas dependências escolhidas.

### Search

- Dataset conhecido A/B com IDs sobrepostos: ingest/update/delete e query conforme
  superfície aprovada. Documento não pode declarar tenant distinto do autorizado.
- Query adversarial tenta trocar índice, remover/OR-sobrepor filtro e usar fetch-ID
  de B. Provar hits, counts, facets/aggregations, paginação/cursors e erros sem
  vazamento. Multi-search/scroll/export/scripts ficam unsupported até lane própria.
- Não confiar apenas em mock que recebeu `{tenantId,index}`. Backend/credenciais/
  ACL efetivos e credencial da aplicação testados, admin só no oracle descartável.
- Staleness/reindex e alteração de membership não legitimam dado cruzado. Definir
  mecanismo de enforcement independente da eventual consistência da projeção.
- Teardown de índice/cache/processos/volumes somente por ownership exato, inclusive
  setup parcial/erro/cancel. Sem apagar índice ou cache preexistente.

## Decisões pendentes

1. Consumidor e backend de cache/search, operações e versões/pins/digests exatos;
   estudar engines/peers e documentação compatível antes de código.
2. Formato público/versionamento/migração das keys; dimensões mínimas por recurso,
   encoding, tamanho e política de privacidade sem alegar anonimização por hash.
3. Métodos elegíveis, shared opt-in, TTL/unidade/limites, invalidação, revogação e
   erro de storage versus skip; sem números arbitrários ou SLA de consistência.
4. Modelo de índice/ACL/filtro e writer ownership de search; quem define e revisa
   todas as saídas que podem revelar dados, não apenas hits.

Conclusão futura limitada a cada backend/versão/operação testados. Nenhuma
implementação ou serviço criado agora; fontes e baseline no plano comum.
