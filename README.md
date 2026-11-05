# RLS Drizzle

Biblioteca nova para multitenancy NestJS + Drizzle + PostgreSQL RLS. O
`nestjs-tenancy` é somente referência funcional, não código-base ou dependência.

## Estado atual

Fundação privada em `packages/tenancy/`: contratos próprios, erros e núcleo interno
de autorização/contexto. **Ainda não há executor SQL, módulo NestJS ou isolamento
RLS fornecido pelo pacote.** O entrypoint não exporta run, contexto, bypass ou DB.
Nome/escopo e licença de publicação não foram definidos; os pacotes são privados.

A avaliação de tipos Drizzle continua separada desta fundação. Um build verde do
core não demonstra suporte integrado a NestJS/Drizzle nem segurança no PostgreSQL.
Veja [compatibilidade](docs/compatibility.md),
[arquitetura](docs/architecture.md) e
[ADR do bootstrap independente](docs/decisions/0002-independent-core-bootstrap.md).

## Alvo de desenvolvimento autorizado

**Atualização vigente — execução009:** o usuário escolheu **“Aceitar quatro
TS2420”**, registrados no [ADR0007](docs/decisions/0007-g3-four-ts2420-waiver.md).
G3 tem waiver parcial de **sete tuplas exatas** (três TS2307 + quatro TS2420),
não somente as três do histórico006 abaixo. A instalação pinada foi realizada
na009; executor/Nest/RLS do produto ainda não implementados. Flags e exit nativo
preservados, demais verificações obrigatórias/PENDING, G4/G5 sem waiver.

Por decisão explícita do usuário, **`drizzle-orm@1.0.0-rc.5` exato** é o alvo de
desenvolvimento/integração, não somente um spike. É **prerelease**, não stable nem
suporte comprovado. O [ADR 0004](docs/decisions/0004-drizzle-rc5-target.md) substitui
pontualmente a política anterior de latest estável Drizzle e o limite probe-only de
006, sem alterar os registros históricos. Nenhum range/dist-tag flutuante ou troca
automática por outra RC/beta/estável: mudanças futuras exigem decisão explícita e
validação; releases estáveis devem ser avaliadas, não presumidas suportadas.
NestJS continua **latest estável** (12.3.3 na observação 006 de 04/11/2026).

**G3 — waiver parcial dos três TS2307; demais verificações PENDING e obrigatórias.**
O usuário aceitou: “considero como aceitavel, remova o bloqueio”. O
[ADR 0005](docs/decisions/0005-g3-known-types-waiver.md) limita a exceção às três
tuplas exatas path/posição/código/mensagem de
[006](docs/implementation/006-drizzle-rc5-validation.md) no pin RC.5: os mínimos e
fixtures adaptadas falharam com exit 1, três upstream / zero locais. Somente esse
impedimento ao avanço integrado é removido, não é PASS ou correção técnica. Novos
erros/locais diferentes bloqueiam normalmente; os 70 erros da 0.45.4 não estão aceitos.
Futuro type gate separará os diagnósticos aceitos do exit nativo não zero, sem dizer
que tsc passou. Inferência/negativos, engines, build/exports, biblioteca integrada e
consumidor seguem por validar; **G4/G5 sem waiver**.
Instalação/ci e runtime import/geração SQL passaram no sandbox sem DB; não são
compilação aprovada. Os 70 erros da estável 0.45.4 são comparação histórica, não o
gate primário atual. Não se autoriza mysql2, patch/shim/supressão ou relaxamento de
tipagem. SQL, HTTP, RLS, distribuição e suporte integrado continuam não comprovados.

O core não recebe Drizzle/peers nesta story documental. A instalação do pin e a
integração ficam para story de implementação própria, com validação integral.
As propostas RQB v2 (`defineRelations`, config `relations` e novos generics públicos)
estão na [arquitetura](docs/architecture.md); não são API implementada da biblioteca.

## Desenvolvimento

Use **Node.js 26.13.0** (`.nvmrc`); npm observado: **11.20.0**.

```bash
npm ci --engine-strict
npm run lint
npm run typecheck
npm test
npm run build
```

Um workspace npm nativo inclui somente `packages/tenancy`; as ferramentas ficam na
raiz e um lock governa essa árvore. Não são necessários Nx/Turbo, Nest CLI, banco
ou `.env` para os testes do núcleo. Os testes compilam TypeScript antes de executar
`node:test`; `strict: true` e `skipLibCheck: false` se aplicam ao código e aos testes.

O build gera ESM e declarations em `packages/tenancy/dist/`. `npm test` gera a suíte
em `packages/tenancy/.test-dist/`. Essas saídas são ignoradas no Git.
Cada execução limpa somente seu destino de saída antes de compilar, recusando
symlinks nesses destinos. O gate de testes falha se não houver suítes runtime
compiladas; arquivos obsoletos não contam como testes da fonte atual.

## Documentação

O site em `website/` mantém dependências e lock próprios, fora do workspace da
biblioteca. Seus comandos estão em [website/README.md](website/README.md).
Não usar seus resultados como evidência de qualidade ou isolamento da biblioteca.

O planejamento e os probes em `docs/planning/` registram a Etapa 2; seus resultados
upstream não substituem os testes da implementação. O progresso deste incremento
está na [story 002](docs/stories/002-library-foundation.md).
# rls-drizlle
