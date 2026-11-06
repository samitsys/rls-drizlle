# ADR 0004 — Drizzle 1.0.0-rc.5 como alvo de desenvolvimento

Data: **04/11/2026**. Registro e alinhamento documental: **@architect**.

**Estado: decisão explícita do usuário registrada; implementação e compatibilidade
não aprovadas.** A autorização humana já foi dada: **“siga com o 1.0.0-rc.5 atualize
a doc do projeto”**. Não simula decisão técnica favorável de compatibilidade,
QA PASS, release ou suporte. Entrega documental na [story 007](../stories/007-drizzle-rc5-target.md).

> **Supersessão pontual — 04/11/2026:** o [ADR 0005](0005-g3-known-types-waiver.md)
> registra a aceitação humana somente dos três TS2307 exatos de 006 no pin RC.5,
> removendo esse impedimento ao avanço integrado, sem PASS de G3; demais verificações
> pendentes e G4/G5 sem waiver. O corpo abaixo permanece histórico e o pin inalterado.

## Contexto e fontes

- [AGENTS.md](../../AGENTS.md): biblioteca nova, Node **26.13.0**, NestJS latest
  estável, TypeScript rigoroso, fail closed e isolamento comprovado em PostgreSQL.
- [006, §§2–4](../implementation/006-drizzle-rc5-validation.md): consulta oficial em
  04/11/2026 observou Nest **12.3.3** estável, Drizzle `latest=0.45.4` e
  `rc=1.0.0-rc.5`. A versão exata RC.5 foi instalada só no sandbox; o dist-tag
  `rc5` aponta a outra versão com sufixo e não deve selecionar o alvo.
- [Registry](../implementation/evidence/006-rc5-registry.json),
  [fixtures/documentação/fontes preservadas](../implementation/evidence/006-rc5-fixtures.json)
  e [diagnósticos/grafos](../implementation/evidence/006-rc5-diagnostics.json)
  de 006 são evidência local; não houve nova consulta ou probe nesta decisão.
- [ADR 0002](0002-independent-core-bootstrap.md) e
  [ADR 0003](0003-independent-verification-wave.md): core independente e gates
  separados. Permanecem históricos, sem reescrita ou aprovação ampliada.

## Decisão e supersessão pontual

1. Adotar **`drizzle-orm@1.0.0-rc.5` exato** como alvo de desenvolvimento e
   integração, não somente investigação. Continua **prerelease**, não stable.
2. Substituir somente a exigência anterior de latest estável **Drizzle**, inclusive
   sua aplicação nos planos/U01/PO-1/G3 e nas condições históricas dos ADRs 0002/0003.
   NestJS continua latest estável (12.3.3 observado em 006, reconferir em futura
   atualização); Node **26.13.0**, `strict: true` e `skipLibCheck: false` intactos.
3. Ampliar a autorização além do limite sandbox/probe-only de 006. Seu relato
   “sem adoção” descreve aquele trabalho, não veto à decisão posterior. Preservar
   relatórios 003/006, fontes, snapshots, matrizes, corpus e resultados históricos;
   não retroagir autorização, exits ou instalação ao produto.
4. Não usar range ou dist-tag flutuante; outra RC/beta/estável ou mudança de
   estratégia exige **decisão explícita e validação**. Releases estáveis devem
   ser avaliadas, não automaticamente adotadas ou presumidas suportadas.
5. Não instalar Drizzle ou peers no core sem executor para simular integração.
   Manifests, lock, source, exports e dependências permanecem intactos nesta story.
   A instalação do pin e integração executável pertencem à futura story de
   implementação, respeitando os blockers e demais pré-requisitos existentes.

## G3: alvo alterado, bloqueio preservado

**G3 continua BLOCKED, agora avaliado contra a RC selecionada.** Em 006 os mínimos
root/node-postgres/driver e consumidores `adapted-v2` terminaram com **exit 1,
três TS2307 upstream / zero locais**. Os caminhos abaixo são relativos a
`node_modules/drizzle-orm/`:

| Declaração | Diagnóstico |
| --- | --- |
| `singlestore/driver.d.ts:8:47` | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts:9:60` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts:9:79` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

São imports transitivos das declarações SingleStore no grafo pg-only, não prova de
necessidade de outro driver runtime. **Não se autoriza mysql2/outro driver, patch,
shim, supressão, downgrade, `any` que apague inferência ou relaxamento de tipagem.**
Esta decisão não demonstrou correção técnica. Os **70 erros da estável 0.45.4**
continuam comparação histórica; não são o gate primário atual nem evidência de
“67 bugs corrigidos” ou desaparecimento do problema.

G3 exige **exit 0 integral estrito**, biblioteca integrada e consumidor, inferências
e controles negativos preservados, engines, build/exports e demais critérios do
produto. Install/ci normais de 006 passaram no sandbox; runtime import/geração SQL
select/insert/relação passaram sem DB. Não equivalem a compilação aprovada,
SQL executado ou isolamento. Build do core independente não resolve G3.
G4 exige PostgreSQL real/role efetiva; G5 exige integração/HTTP/tarball consumidor.
Nada aqui libera G3/G4/G5, distribuição, suporte, publicação ou garantia RLS.

## RQB v2 e direção das propostas

A [migração pública RQB v1→v2](https://orm.drizzle.team/docs/relations-v1-v2),
[relações v2](https://orm.drizzle.team/docs/relations-v2) e fontes do tag RC.5
usadas por 006 estão preservadas em `006-rc5-fixtures.json` (`documentation[]`).
Não se presume que documentação viva/tag mutável seja idêntica ao tarball.

Os snapshots `adapted-v2/` preservam tabelas/inferência/asserts: usam
`defineRelations(schema, ...)`, config `{ relations }` em `drizzle.mock`,
`NodePgDatabase<TRelations>` e `NodePgTransaction<TRelations>`, com
`TRelations extends AnyRelations`. A proposta compile-only
`TenantDatabase<TRelations>` mantém access explícito, metadata canônica readonly e
callback async tipado. **Não é API aprovada/implementada da biblioteca**, nem
compilação integral verde. A factory pública RC para client emprestado segue
`drizzle({ client, relations })`, não a forma histórica `drizzle(client, { schema })`.
A [arquitetura](../architecture.md) orienta o consumer por `typeof relations`;
snippets/generics antigos de 0.45.4 são históricos, não instruções RC.

Riscos: prerelease pode quebrar API, generics, semântica SQL e dependências antes
da versão estável; RQB v2 já exige adaptação. Zero diagnósticos locais não elimina
erros upstream. Revalidar lifecycle e inferência no alvo concreto; falhas antigas
da 0.45.4 não são atribuídas automaticamente à RC.

## Alternativas e limites preservados

| Alternativa | Disposição |
| --- | --- |
| Manter somente 0.45.4 estável ou aguardar correção estável | Baseline útil para comparação, mas não é a escolha atual do usuário. |
| Manter RC apenas como spike | Insuficiente: a autorização atual a escolhe como alvo de desenvolvimento/integração. |
| Selecionar outra RC/beta/estável automaticamente | Não autorizado; decisão explícita e validação necessárias. |
| Instalar mysql2, patch/shim ou relaxar a checagem | Não autorizado; não demonstrado como solução aceitável. |

Inalterados: aplicação autentica/autoriza; header/JWT/ALS não são credenciais;
authorizer obrigatório antes de adquirir conexão/callback; fail closed; setter
parametrizado LOCAL na mesma tx/client; sem bypass implícito, sem cache de
resultados protegido por RLS por suposição; roles segregadas e testes PostgreSQL
reais. Não se promete proteção de todos os caminhos, SQL hostil ou recursos externos.
O core segue privado e independente, sem executor SQL, módulo NestJS ou RLS.

## Verificação e próxima responsabilidade

Alinhamento documental em AGENTS/README/compatibilidade/arquitetura e pontes nos
planos, sem reescrever seu corpo histórico. Resultados e preservação ficam em
[007-documentation-validation.json](../implementation/evidence/007-documentation-validation.json)
e [007-gates.json](../implementation/evidence/007-gates.json). Gates sobre cópia
isolada, quando registrados, validam apenas os inputs atuais do core/harness/corpus,
não a stack RC integrada. Autor não concede QA PASS; revisão independente é pendente.
