# 016 — F4: projeção do golden e precondições positivas

Data: **05/11/2026**. Estado: **AUTHORED_PENDING_QA**.
Motivo novo: **Q5-TEST-001 HIGH**, finding real do QA independente.
Uma execução de autoria F4; nenhuma aprovação própria ou execução de produto.

## Escopo e hashes

Somente estes dois paths foram escritos:

- `packages/tenancy/tests/context-doctor.test.ts`
- `docs/implementation/016-context-golden-fix.md` — relatório novo.

SHA-256 do teste **antes**, conferido contra o freeze Q5:
`ef2d44461f5bbd62d08b497b302bb7233a90589c49bc3284277fad7e86545726`.

SHA-256 do teste **depois**:
`0f4abb3e5c9410bd409a567e0b316ec4bdc809ff70396ecdb7cca7f6ac709f15`.

O hash deste relatório é informado externamente no retorno final, sem
autorreferência circular. Nenhum outro teste, source D2, registry, metadata query,
fixture, manifesto, flag, story ou registro foi alterado nesta execução.

## Evidência reaproveitada e limite causal

Lido **inteiro** `docs/qa/016-doctor-captured-review.md`. O relatório foi suficiente
para o fix solicitado; não houve necessidade de reler raw/receipt nem de executar
um filtro experimental. Q5 observou 450 units: **257 PASS /193 FAIL**, com admissão
focal nativo0/zero diagnósticos. Esses números são **históricos de Q5**, não
resultados desta autoria nem garantia de compilação/execução do delta F4.

Q5 demonstrou causa suficiente: cinco collations eram projetadas em uma identidade
cuja consulta seleciona somente default. Isso bloqueava os192 positivos na
eligibility e um positivo de reordenação; vários negativos podiam passar com
baseline já rejeitado. **Não foi demonstrado que essa era a única divergência.**
F4 não transforma a causa suficiente em promessa de verde após a correção.

## Fix do mapeamento independente

Confrontados estaticamente:

1. `src/cli/catalog.ts:125–131`: seleção explícita
   `n.nspname='pg_catalog' AND c.collname='default'`.
2. `src/cli/doctor.ts:277–283`: projeção das linhas dessa seleção.
3. `src/cli/policy-identities.ts:176–184,203–225`: uma tupla default e comparação
   exata de multiconjuntos. Esses arquivos permanecem read-only.
4. O **artefato Q3 independente**: leitura dos campos das quatro sessões, sem
   chamar matcher, renderer, deparse ou PostgreSQL. Em todas, os OIDs brutos são
   `100,950,951,962,963`, e namespace11/default seleciona somente OID100.

`capturedIdentity` agora aplica essa seleção explícita aos registros Q3 e só
depois projeta os campos. Exige cardinalidade1 e a tupla independente completa:

```json
{"oid":100,"namespace":"pg_catalog","name":"default","provider":"d","encoding":-1,"deterministic":true,"locale":null,"collate":null,"ctype":null,"rules":null,"version":null}
```

Não há import de constants do registry como expected, consulta ao resultado do
produto para escolher dados, ampliação da identidade aceita ou relaxamento de
multiset. C/POSIX/ucs_basic/unicode não fazem parte dessa seleção de produção;
suas linhas continuam integralmente no catálogo bruto. A diferença de versão de
unicode entre lanes não é uma diferença da tupla default.

O witness de proveniência agora exige **cinco linhas brutas e os cinco OIDs em
cada uma das quatro sessões**, além da cardinalidade1 da projeção. Os campos da
tupla selecionada são conferidos pelo próprio mapper em cada chamada, inclusive
as quatro chamadas do witness de sessões. Nenhum JSON foi filtrado ou regravado.

## Precondições positivas autoradas

O helper privado `positiveBaseline` constrói um input Q3 próprio e exige, pelas
funções reais do produto:

- `eligible / POLICY_DEPARSE_ELIGIBLE`;
- `recognized / POLICY_RECOGNIZED` usando os bytes capturados.

Somente **depois** dessas assertions os negativos Q3 clonam o input e aplicam sua
mutação. Isso vale para metadata/identidade/dependências e bytes/intenção. O
witness negativo é criado separadamente, com contador de deparse inicial0
explicitamente conferido nos dois loops de guards Q3; a precondição pura não
alimenta esse contador. As assertions negativas de status, zero-deparse,
multiplicidade, attnum/column/key/order/OR/roles permanecem como estavam.

Também foram adicionadas precondições positivas antes dos negativos sintéticos
anteriores de ausência de identidade, custom/shadow deps, role/command/check,
permissive extra, bindings inválidos, build desconhecido, slots/dependency helper
e allOf4–16. Não se converteu qualquer expected eligible/recognized em unsupported.
O positivo de reordenação continua exigindo **recognized real**, agora também
precedido da validação do baseline não reordenado.

A leitura/validação do artefato e a inicialização de firstCatalog foram movidas
antes do registro dos testes. Assim, os callbacks negativos mais antigos também
podem estabelecer sua precondição sem depender de inicialização após um await.
Isso não adiciona root, teste, runner, registro público ou recurso externo.

Preservados:192 replays positivos, bytes/hashes Q3, flags/classes/empty/runtime
types, representação de funções/language `'12'` e bool I/O names, bem como
clientEncoding UTF8 **configurado no replay**, sem alegar observação nova Q3.

## Proveniência preservada

Hashes conferidos antes/depois desta autoria:

| Arquivo intocado | SHA-256 |
| --- | --- |
| `packages/tenancy/tests/fixtures/doctor-context-captures.json` | `bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8` |
| `docs/qa/016-doctor-captured-review.md` | `95080456829edb2fb290b7f18650b5bbea43a0a6843a5782dea271eb181888af` |
| `docs/implementation/016-context-doctor-tests.md` | `d65f81b772c1b5714f908541444a21ad3df346c4d485a120c8983804b65c571f` |

Os relatórios T3/Q5 permanecem históricos, inclusive a projeção incorreta descrita
em T3; este relatório novo registra a correção sem sobrescrever essa história.

## QA necessário e parada

**Não executados:** compiler/typecheck, tests, lint, build, install, PostgreSQL,
SQL, containers ou subagentes. Somente leitura estática, edição e hashes. Nenhum
recurso de teste criado; nenhum cleanup externo necessário ou pendente em F4.

QA7 independente deve admitir o **novo freeze** com as mesmas flags/dependências
e closure focal completa de29 fontes, e executar novamente **todos os450 units**
dos quatro roots Q5. O motivo da nova rodada é o **delta/finding F4**, não replay
sem alteração. Não executar só os antigos193 failures: os negativos antes
mascarados agora precisam satisfazer suas novas precondições e suas contraprovas.
Somente com units verdes avançar para a matriz conectada já autorada, por seus
wrappers/receipts atuais. Não repetir coleta Q3 nem fazer experimentos de filtro
para procurar verde. Se outro baseline falhar, isso exige diagnóstico de QA,
não reclassificação do expected ou ajuste especulativo nesta autoria.

Sem novo PASS de compilação, matcher, isolamento ou compatibilidade. G3 integrado
nativo1/exatas7 não é PASS; G4/G5 continuam sem waiver. Lacunas anteriores de trace
integral, custom execution e cancelamento conectado permanecem fora deste fix.

Critério de parada atingido: correção do golden + precondições negativas + este
relatório **AUTHORED_PENDING_QA**. Q5-TEST-001 não é autoencerrado por seu autor.

Memória consultada: **sim, reaproveitada** — contexto do coordenador sobre guard
pré-deparse013, proveniência Q3 e finding Q5; sem reiniciar história ou consumir
handoff alheio. Uma execução F4 classificada como **finding**; nenhuma repetição
de compiler/tests/coleta ou retrabalho de prompt.
