# ADR 0007 — Aceite restrito de quatro TS2420 adicionais

Data: **04/11/2026**. Registro: coordenador Orion, execução da story 009.

**Estado: decisão humana explícita registrada; não é correção, compilação
aprovada, QA PASS, suporte ou aprovação de G3 integral/G4/G5.**

## Autorização e evidência

Após o QA confirmar sete diagnósticos upstream e zero locais no checker integrado,
o usuário respondeu **“Aceitar quatro TS2420”** à pergunta que explicitava: aceite
somente das quatro tuplas novas, flags rigorosos e exit nativo não zero mantidos,
G3 parcial e G4/G5 sem waiver. A autorização não é inferida do pedido de autonomia
nem do limite de seis agentes.

Evidência independente:
[009-type-blocker-review.md](../qa/009-type-blocker-review.md) e
[009-type-blocker.json](../qa/evidence/009-type-blocker.json), SHA-256
`11a726defe2836cd3f314adcd75ea54d6fac5d5d08288d637fe613b4e9424934`.
O QA executou `npm run typecheck` no Node26.13.0/TS7.0.2, exit **1**, sete upstream
e zero locais. Conferiu também a identidade das tuplas do experimento focal009B.

A inconsistência das declarations existe com `exactOptionalPropertyTypes:true`:
campos obrigatórios declarados como `Config['campo']` incluem `undefined`, mas
as interfaces implementadas declaram propriedades opcionais que não admitem esse
valor presente. O flag já existia na base; não é defeito demonstrado do executor.

## Decisão exata

Somente em **`drizzle-orm@1.0.0-rc.5` exato**, acrescentar às três tuplas do
[ADR0005](0005-g3-known-types-waiver.md) as quatro abaixo. Paths relativos à raiz
física verificada do pacote Drizzle. Linha, coluna, código e **mensagem completa**
integram a identidade; não aceitar por contagem, basename ou código isolado.

| Path | Linha | Coluna | Código | Classe / interface / propriedade |
| --- | ---: | ---: | --- | --- |
| `cockroach-core/policies.d.ts` | 14 | 15 | TS2420 | CockroachPolicy / CockroachPolicyConfig / as |
| `cockroach-core/roles.d.ts` | 7 | 15 | TS2420 | CockroachRole / CockroachRoleConfig / createDb |
| `pg-core/policies.d.ts` | 14 | 15 | TS2420 | PgPolicy / PgPolicyConfig / as |
| `pg-core/roles.d.ts` | 8 | 15 | TS2420 | PgRole / PgRoleConfig / createDb |

Mensagens literais, inclusive linhas de detalhamento:

```text
Class 'CockroachPolicy' incorrectly implements interface 'CockroachPolicyConfig'.
  Types of property 'as' are incompatible.
    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.
      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.
```

```text
Class 'CockroachRole' incorrectly implements interface 'CockroachRoleConfig'.
  Types of property 'createDb' are incompatible.
    Type 'boolean | undefined' is not assignable to type 'boolean'.
      Type 'undefined' is not assignable to type 'boolean'.
```

```text
Class 'PgPolicy' incorrectly implements interface 'PgPolicyConfig'.
  Types of property 'as' are incompatible.
    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.
      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.
```

```text
Class 'PgRole' incorrectly implements interface 'PgRoleConfig'.
  Types of property 'createDb' are incompatible.
    Type 'boolean | undefined' is not assignable to type 'boolean'.
      Type 'undefined' is not assignable to type 'boolean'.
```

## Aplicação ao pipeline e limites

- Política vigente: **G3 — waiver parcial de sete diagnósticos (três TS2307 e
  quatro TS2420); demais verificações PENDING e obrigatórias.**
- O multiconjunto admissível com erro passa a ser exatamente a união das três
  tuplas ADR0005 com estas quatro, sem duplicata/ausência parcial. Fluxo realmente
  limpo exige zero diagnósticos e exit nativo zero, sem alegar waiver aplicado.
- O [ADR0006](0006-waiver-aware-artifact-emission.md) e seu
  [desenho de emissão](../implementation/009-emission-design.md) continuam vigentes;
  substituir pontualmente somente o conjunto de três pelo conjunto exato de sete.
  Preservar checagem integral, checker/emissor separados, exit real de cada um,
  staging, hashes, negativos, completude, recibos e bloqueio de outputs obsoletos.
- `strict:true`, `skipLibCheck:false`, `exactOptionalPropertyTypes:true`, config
  base e pin permanecem. Sem outro driver, mysql2, patch, shim, supressão,
  `noCheck`, downgrade ou exclusão de grafo para esconder problemas.
- Erro local, TS2578, outro path/posição/mensagem, diagnóstico global ou qualquer
  novo diagnóstico upstream bloqueia normalmente. Os nove warnings de lint do QA
  **não** são aceitos por esta decisão; exigem correção e revisão próprias.
- Inferência/negativos, engines, build/exports, runtime e consumidor seguem por
  validar. **G4/G5 sem waiver**. Aceite de risco de tipos não aprova segurança,
  instalação, release, compatibilidade estrita ou publicação.

Os resultados históricos006/009B e o blocker QA permanecem inalterados como
evidência da política então vigente. Não reescrever logs ou alegar que o compilador
passou. Nova versão Drizzle ou ampliação futura exige decisão explícita própria.

## Alternativas e verificação

Manter o bloqueio era alternativa oferecida. O usuário escolheu o aceite limitado;
não escolheu relaxar flags, corrigir declarations localmente ou mudar o alvo.
Este registro é documental, vinculado à execução009; revisão independente ocorre
no QA da implementação. Nenhum gate é reexecutado só por este documento e seu
autor não concede QA PASS. Memória consultada: contexto desta conversa e query
sobre TS2420/waiver, sem precedente adicional.
