# ADR 0008 — Lifecycle pg-owned, Drizzle para queries

Data: **05/11/2026**. Estado: **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**.
Autor: Aria/Architect. Decisão técnica para story011, **sem implementação, QA ou
aceite de AC3**. PO ainda deve reconciliar story/goal/gold standard antes do código.

## Autorização e problema

Após a proposta de controlar BEGIN/COMMIT/ROLLBACK pelo `pg`, usando Drizzle para
queries **na mesma conexão**, o usuário respondeu **“implemente”**. Esta autorização
permite revisar o contrato da biblioteca privada `0.0.0`; não aceita reduzir AC3,
patch/upstream, driver novo, internals, cast para fingir `NodePgTransaction` ou
relaxamento de tipos. Esta frente escreve apenas este ADR, o
[desenho011](../implementation/011-pg-owned-transaction-design.md) e o adendo pontual
da [arquitetura](../architecture.md#decisão-vigente011--lifecycle-pg-owned).

O [probe FINAL](../implementation/011-native-rollback-observability.md), JSON
`07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`, documenta que o
caminho Drizzle-owned não expôs o secundário de rollback nos canais ensaiados.
Capturar o primário e observar `client.error` não recupera um erro suprimido pelo
ORM. Não é necessário repetir essa investigação suficiente.

O root confere com produção NEW5 manifest
`b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`. OLD/NEW4,
26 units, SQL20/46markers e handoff2 são evidência **da implementação anterior**;
não aprovam a implementação pg-owned futura. Os cinco testes011 estão staged,
não materializados no root. Não há consumidor publicado nem promessa de manter a
assignability com `NodePgTransaction`.

## Alternativas

| Alternativa | Consequência | Decisão |
| --- | --- | --- |
| A — continuar Drizzle-owned e depender de mudança upstream | Mantém API nativa, mas o caminho conhecido oculta o secundário; exigiria correção upstream/release e nova validação. Não resolve agora AC3 sem autorização extra. | Não escolhida; sem patch, fork, shim ou espera tomada como solução. |
| **B — pg-owned**, Drizzle query-only no PoolClient adquirido | A biblioteca passa a aguardar e conservar diretamente cada comando transacional, inclusive rollback-to-savepoint. Exige API própria pequena e estados de nesting; preserva queries nativas tipadas. | **Escolhida**, autorizada pelo usuário, com desenho completo antes de código. |
| C — waiver/redução de AC3 a erros que o ORM expõe | Evita mudar lifecycle, mas abandona requisito não dispensado pelo usuário. | **Rejeitada**. |

Não se escolhe uma quarta alternativa de interceptação de todo ORM. Nenhuma
alegação de desempenho acompanha a decisão: overhead/round-trips só podem ser
comparados com medições equivalentes futuras.

## Decisão

1. Adquirir um `PoolClient` por unidade autorizada. Construir
   `drizzle({ client, relations })` publicamente nesse client, sem logger/cache.
   **Não invocar** `Drizzle.transaction`, transaction nativa aninhada,
   `setTransaction`, session/dialect privados ou constructors de transação do ORM.
2. Usar exclusivamente `client.query` para BEGIN/opções whitelisted,
   preflight/`set_config` parametrizados, COMMIT/ROLLBACK e savepoints próprios.
   Nenhum desses comandos usa `pool.query`. Chave/tenant nunca são interpolados.
3. Substituir o callback antigo por `TenantTransaction<TRelations>` próprio, com
   exatamente `db`, `transaction(work)` e `rollback()`. `db` é o mesmo objeto
   Drizzle, visto por `Pick` dos membros públicos de query enumerados no desenho.
   Não clonar/subclassificar/proxyar o ORM, fabricar transação nativa nem trocar
   generics/inferência por `any`.
4. Manter autorização antes de acquire, ALS/reentrada/metadata, configuração TS
   imutável, opções root restritas sem snapshot, tenant explícito nas escritas e
   ausência de API de Pool/client/base/bypass. A biblioteca não chama `pool.end()`.
5. Savepoints são seriais, stack-owned, com nomes internos únicos e contador finito.
   Falha SQL de lifecycle nested contamina o root mesmo se o caller capturar a
   rejeição; rollback interno confirmado pode ser recuperado pelo parent. Nenhum
   commit/release do client enquanto callback ou descendente gerenciado está ativo.
6. Preservar observer/handoff/release-once/discard/end existentes. Evoluir o seam
   privado para observar causas transacionais e compartilhar health guard. Manter
   secundários brutos privados até **uma única agregação depois do cleanup**:
   primary/callback → SQL/transação → client errors → release → cleanup;
   `Object.is`, presença discriminada para falsy, Aggregate externo opaco.
7. Falha de COMMIT deixa resultado incerto. Não fazer retry, replay nem afirmar que
   descarte/rollback posterior desfez commit possivelmente executado. ACK de comando
   inesperado não é commit confirmado. O desenho especifica esses caminhos.

## Consequências e limites

- Migração deliberada: `tx.select` → `tx.db.select`, `tx.query` → `tx.db.query`,
  `tx.execute` → `tx.db.execute`; nesting continua `tx.transaction`, agora próprio.
  `tx.rollback()` usa erro próprio estável, não classe de erro Drizzle prometida.
  `setTransaction` sai da superfície; configurar as três opções permitidas na raiz.
  Não há alias de compatibilidade ou `savepoint()` adicional.
- A inferência de relações/RQB, SELECT/RETURNING/raw/prepared/CTE/resultado permanece
  a do DB nativo. Isso exige novos positivos/negativos reais, não é suporte provado
  apenas pelo `Pick`. Types009 no root, testes staged, Nest012 e templates014 têm
  migração/ownership explicitados no desenho; dependências/exports Nest são fase própria.
- Getter de `db` e métodos próprios recusam contexto fechado/suspenso. Um `db`,
  builder ou prepared handle **já retido não é revogável**. SQL hostil pode emitir
  comandos de lifecycle ou alterar GUC. Não há sandbox nem promessa de interceptar
  queries arbitrárias; o callback é código confiável e deve aguardar suas queries.
- Uma falha real de rollback será observável por quem a aguarda diretamente. Isso
  torna possível cumprir AC3, **não constitui sua prova**. Root e savepoint, combos
  com release/client errors, COMMIT incerto e regressões precisam de testes futuros.
- Pins/flags intactos: Node26.13.0/TS7.0.2/RC.5/pg e types8.23.1,
  strict/EOPT/skipLibCheck:false. G3 exact7/native1 não é TSC PASS;
  ADR0006/7, G4/G5 sem waiver e históricos permanecem inalterados.

## Validação exigida e disposição

O [desenho completo](../implementation/011-pg-owned-transaction-design.md) congela
contratos, algoritmos, estados, seam privado, matriz de capacidades, ownership e
test plan. PO valida alinhamento antes de despachar Dev e Test em arquivos disjuntos;
QA independente executa os gates uma vez no freeze combinado e decide os aceites.
Nenhum checklist, fonte pública ou evidência antiga substitui essa validação.

Nesta autoria: leituras/mapa/hashes/documentos, **zero TSC, DB, instalação, código
de produto, probe ou teste**. Sem subagente/supervisor/monitor novo. Memória e FINALs
reaproveitados; nenhum recurso de fixture foi criado. A decisão não altera status
da story, AC3, plano, QA, pins ou registro do coordenador.
