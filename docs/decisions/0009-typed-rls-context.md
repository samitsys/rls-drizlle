# ADR 0009 — Contexto RLS tipado, perfis e reconhecimento fechado

Data: **05/11/2026**. Estado: **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**.
Autor: Aria/Architect. Escopo: U0 do [plano](../planning/rls-context-implementation-plan.md), stories [015](../stories/015-context-runtime.md), [016](../stories/016-context-doctor.md) e [017](../stories/017-context-delivery.md).
**Não é implementação, QA, runtime PASS ou promoção das stories Draft.** PO ainda valida a admissão.

## Contexto e alternativas

O usuário confirmou dimensões configuráveis, identidade sem tenant fictício e doctor não universal; posteriormente autorizou criar a worktree e implementar. Esta decisão detalha essa alternativa já aceita, sem nova rodada de seleção de produto.

| Alternativa | Trade-off | Disposição |
| --- | --- | --- |
| Fixar tenant/user/accounts no núcleo | Entrega curta, mas cada domínio altera contratos/lifecycle | Rejeitada |
| **Dimensões tipadas + perfis bootstrap + templates doctor fechados** | Núcleo único; limites e cobertura explícitos | **Escolhida** |
| Codecs/plugins arbitrários ou equivalência universal de SQL | Superfície de execução e prova sem limites | Fora do escopo |

## Decisão

1. Adicionar `defineRlsContext` e `createContextDatabase`, mantendo `createTenantDatabase` como adapter explícito do **mesmo engine**. Tipos suportados: `text`, `uuid`, `uuid[]`; sem plugins. Dimensões, GUCs, perfis e regras de vazio são capturados no bootstrap, nunca escolhidos/relaxados por alegações do cliente.
2. Perfil tem `allowed`, `required`, `empty`; ao menos uma dimensão requerida. Authorizer autoriza o perfil pedido e devolve `{ profile, values }` canônico. Resposta não é mesclada com candidatos. Metadata contextual é `{ profile, values }`, inferida pelo perfil; metadata legada continua `{ tenantId }`. Principal-only não cria dimensão tenant nem concede administração.
3. Captura contextual aceita somente own data descriptors, copia arrays e congela objetos próprios; adapter legado preserva o getter escalar own lido uma vez já testado. Resolução requerida ausente nega antes de acquire. `CONTEXT_EMPTY_DENIED` identifica `[]` em dimensão dependente; vazio opcional só é aceito mediante `empty: 'allow'`. `null`, omissão, string vazia e `{}` não são intercambiáveis.
4. Preservar integralmente [ADR0008](0008-pg-owned-transactions.md): um PoolClient, lifecycle pg-owned, queries públicas Drizzle em `tx.db`, nesting serial, snapshot único, reentrada/closed, erros primários/secundários, release-once e COMMIT incerto. Generalizar metadata do manager, não implementar outro lifecycle.
5. Preflight de todas as chaves da instância antes de qualquer setter. `NULL`/placeholder `''` são ausência legada; qualquer outro valor, inclusive `'{}'`, bloqueia. Nenhum RESET/sanitize. Setters LOCAL parametrizados, ACK conferido e callback somente após setup inteiro. Omissão nunca importa valor do pool.
6. Nest mantém `forRoot`/`forRootAsync` legados e adiciona `forContext`/`forContextAsync`, com `CONTEXT_DATABASE`; os quatro compartilham a mesma exclusão de registro por aplicação. Tokens não provam nominalmente seus generics: anotações e testes de consumidor são obrigatórios.
7. V1 permanece com parser/semântica/output existentes. Adicionar InventoryV2 explícito, `scope: 'protected'`, bindings e AST `eq/memberOf/allOf`; relatórios V2 usam `schemaVersion: 2`. JSON descreve intenção, não injeta configuração no runtime nem vira captura confiável.
8. Doctor só reconhece ambientes exatos observados e gramáticas delimitadas. F1 acrescenta igualdade `organization_id` text/uuid após captura própria. F3 reconhece folhas e conjunções canônicas de duas/três folhas; outras expressões continuam unsupported. Renderer de slots não é matcher nem parser SQL. Identidades/dependências/metadata elegíveis são verificadas **antes** de `pg_get_expr`.
9. Debian/gnu **não foi observado nesta execução** e não está aprovado. Duas sessões independentes de fixtures PostgreSQL18.6 por lane, identidades completas e contraprovas precedem inclusão no registry fechado; sem wildcard ou expected derivado do catálogo-alvo.
10. Configuração continua **TypeScript** e inventário **JSON**. Não introduzir YAML executável, ferramenta, dependência ou alteração de pins/flags por preferência.

## Consequências, limites e validação

- O [desenho015](../implementation/015-context-design.md) é o contrato executável desta decisão: assinaturas, limites, migração, ownership e matriz test-first. Os limites novos são budgets conservadores de engenharia, **não SLO nem desempenho medido**.
- A compatibilidade legada preserva contratos/validação/erros e o getter own de resolução lido uma vez; demais capturas estruturais recusam accessors/prototypes inesperados. Não há fallback de configuração contextual para tenant. Campos de extensibilidade não declarados são rejeitados.
- O subset do doctor é deliberadamente menor que o runtime: até16 dimensões no runtime não significam prova de qualquer conjunção16. Reconhecimento incompleto não aprova por silêncio; findings coexistem com lacunas.
- Callback/authorizer são código confiável; autenticação, relações entre permissões, revogação/TOCTOU, schema/policies e Pool pertencem à aplicação. Sem sandbox SQL, bypass, retry/replay, revogação de handles ou cancelamento SQL prometido por HTTP abort.
- Entrega017 pode validar F1/F3 no **mesmo tarball/digest**, sem duas releases fictícias. Snapshot014 copiado é pré-requisito a reconciliar, não PASS herdado nem dependência da outra sessão.
- Node26.13.0, RC.5 exata e strict/EOPT/skipLibCheck:false intactos. G3 nativo1/exatas7 não é tsc PASS; emissão ADR0006/0007. G4/G5 sem waiver; doctor pg-only exige nativo0.

## Registro desta execução

Uma execução nova de desenho estrutural, sem subagentes, código, gates, runtime, SQL, install ou auto-QA. Escrita restrita a este ADR e desenho015 na worktree `rls-context`; origem/registro/stories intocados. Leitura do checklist Architect-First aplicada proporcionalmente, sem artefatos ou scripts artificiais.

Memória consultada: **sim** — briefing, handoffs somente listados e busca dirigida; reaproveitados guard pré-deparse013 e contexto reconciliado do coordenador. Handoffs de outras frentes não consumidos. Falhas próprias: leituras de `RTK.md` ausente (já conhecido) e nome inexistente `run-doctor.mjs`, corrigido pela inspeção dos scripts reais; um patch sem mudança semântica recusado por contexto, corrigido sem mutação parcial. Nenhum finding do produto ou replay de testes. Sem recursos de teste criados ou cleanup pendente.
