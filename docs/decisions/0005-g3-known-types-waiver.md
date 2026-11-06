# ADR 0005 — Waiver parcial dos três TS2307 conhecidos de G3

> Atualização pontual: o [ADR0007](0007-g3-four-ts2420-waiver.md) registra aceite
> humano posterior de quatro TS2420 exatos adicionais. As três tuplas abaixo e os
> resultados históricos permanecem; a admissão vigente com erro exige as sete tuplas.

Data: **04/11/2026**. Registro documental: **@architect**, [story 008](../stories/008-g3-types-waiver.md).

**Estado: aceitação humana explícita registrada; não é QA PASS, correção técnica,
compatibilidade ou suporte comprovado.** Fonte da autorização: mensagem direta do
usuário na sessão solicitante, reproduzida na delegação atual e na story 008:
**“considero como aceitavel, remova o bloqueio”**. Refere-se aos três erros de tipos
SingleStore/mysql2 da RC.5, não a supressão irrestrita nem a garantias de segurança.
O registro não inventa novo aceite ou atribui aprovação de QA ao usuário.

## Contexto e proveniência

- O [ADR 0004](0004-drizzle-rc5-target.md) autorizou **`drizzle-orm@1.0.0-rc.5`
  exato**, prerelease, como alvo de desenvolvimento/integração, mantendo então o
  bloqueio estrito. A presente decisão substitui **somente esse impedimento pelos
  três diagnósticos abaixo**, não a decisão do pin nem os demais requisitos.
- [Relatório 006, §4](../implementation/006-drizzle-rc5-validation.md#4-diagnósticos-e-grafo-versus-003),
  [diagnósticos](../implementation/evidence/006-rc5-diagnostics.json) (`commands[]`),
  [fontes/configs preservadas](../implementation/evidence/006-rc5-fixtures.json) e
  [comandos/saídas](../implementation/evidence/006-rc5-commands.jsonl) são evidências
  históricas conferidas, não comandos para executar. Mínimos `original-root`,
  `original-minimal`, `original-driver` e positivos `adapted-v2-native`/
  `adapted-v2-candidate`: **exit 1, três upstream / zero locais**. Não se reexecutou
  o probe, consultou registry ou alterou saídas/snapshots nesta decisão.

## Decisão e fronteira exata

**G3 — waiver parcial dos três TS2307; demais verificações PENDING e obrigatórias.**
Esses três deixam de impedir avançar a implementação integrada em story própria.
Não equivalem a G3 integral aprovado nem autorizam iniciar implementação nesta story.

A exceção se aplica **somente ao pin `drizzle-orm@1.0.0-rc.5`** e às tuplas exatas
path/linha/coluna/código/mensagem abaixo. Paths relativos a `node_modules/drizzle-orm/`:

| Path/posição | Código | Módulo | Mensagem literal |
| --- | --- | --- | --- |
| `singlestore/driver.d.ts:8:47` | TS2307 | `mysql2` | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts:9:60` | TS2307 | `mysql2/promise` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts:9:79` | TS2307 | `mysql2/promise` | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

**Não é blanket waiver por código, módulo ou contagem.** Novo erro ou diagnóstico,
path ou posição diferente bloqueia normalmente. Não abrange os **70 erros da
0.45.4**, outra versão, falhas locais/contratos incompatíveis das fixtures originais,
TS2578, adaptações incompletas ou controles negativos que deixem de rejeitar erros.
As rejeições intencionais dos negativos continuam exigidas; não viram erros aceitos.

## Relato obrigatório dos próximos gates

O compilador continua rigoroso: **`strict: true`, `skipLibCheck: false`**. Node
**26.13.0**, NestJS **latest estável** (12.3.3 observado em 006, reconferir em futura
atualização) e pin exato permanecem. Sem mysql2/outro driver extra, patch, shim,
supressão, tipos frouxos/`any`/casts que apaguem inferência, downgrade ou versão,
range/dist-tag flutuante. Não há autorização de contorno técnico.

Futuro type gate deve registrar separadamente os **diagnósticos aceitos** (tuplas
exatas), os demais diagnósticos e o **exit nativo não zero** do compilador quando
aqueles ocorrerem. Nunca converter isso em exit 0 ou afirmar “tsc passou”, zero
erros ou compilação aprovada. O histórico 006 continua **FAIL, exit 1**. Ausência
dos três em um gate futuro não prova G3 integral sem as demais verificações.
Esta story não implementa scripts verificadores nem reclassifica gates históricos.

Permanecem **PENDING e obrigatórios**: inferência e controles negativos, engines,
build/declarations/exports, biblioteca realmente integrada e pacote instalado em
consumidor no runtime-alvo. A ausência atual dessa integração não concede aprovação
fictícia. Os gates verdes do core independente não validam a RC integrada.
**G4 e G5 sem waiver**: PostgreSQL real/role efetiva, isolamento, integração NestJS,
HTTP e tarball consumidor continuam sujeitos a evidência própria. Nenhum aceite de
release, distribuição, suporte ou garantia RLS resulta desta decisão.

## Alternativas, risco e preservação

| Alternativa | Disposição |
| --- | --- |
| Continuar impedindo implementação até corrigir os três imports upstream | Não é a escolha humana atual; preservada como situação histórica do ADR 0004. |
| Aceitar somente os três diagnósticos conhecidos e manter a falha visível | Escolha explícita do usuário: remove esse impedimento, mantendo risco de compilação não limpa e revalidação futura. |
| Ocultar falhas, instalar outro driver ou dispensar G3/G4/G5 integralmente | Não autorizado; ampliaria indevidamente o aceite. |

Risco aceito: o grafo pg-only da RC selecionada continua com declarações transitivas
SingleStore não resolvidas; aceitação não corrige a dependência nem demonstra
segurança. Qualquer ampliação/mudança de versão exige nova decisão explícita e
validação. O waiver deve ser reavaliado frente aos resultados futuros, não herdado
automaticamente por novas versões.

Preservados: ADRs 0002/0003; corpo histórico do ADR 0004; corpos históricos dos dois
planos; relatórios, fixtures, saídas, snapshots e lifecycle 006/007. Somente política
vigente e pontes documentais são alinhadas. Sem alteração de source/testes,
manifests/locks/deps/configs, SQL/runtime; sem instalação, DB/Docker ou remotos.

## Verificação e entrega

Evidências próprias: [validação documental/proveniência/hashes](../implementation/evidence/008-documentation-validation.json)
e [gates em cópia isolada](../implementation/evidence/008-gates.json). Verificam o
recorte documentado e os inputs atuais do core, não instalação de consumidor ou
integração RC. Entrega **InReview**, sem Done ou auto-PASS, para QA independente.
