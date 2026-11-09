# ADR0017 — reconciliação Design A (ADR0011/Stories018-019) × Design B (registration.ts/Story022)

Data: 2026-11-09. Estado: **análise arquitetural, sem implementação**. Escopo:
somente a investigação pedida — determinar se `packages/tenancy/src/nest/registration.ts`
(Design B, atual pós-merge PR#2 `7ae5d08`, core21 congelado) cobre o Finding A2 do
[ADR0011](0011-private-nest-registration.md), e registrar a decisão de reconciliação.
Nenhum arquivo de produto, teste, story ou ledger foi alterado nesta rodada.

## Contexto

Após o merge de `main` (PR#2, `5528162`/Stories018-019, ADR0011) em `opencode/x02`
(Story024/X02-04), o conflito em `packages/tenancy/src/nest/module.ts` foi resolvido
mantendo inteiro o Design B — `module.ts` fino (66 linhas) delegando para
`packages/tenancy/src/nest/registration.ts` (Story022, "shared core foundation").
Ambos os arquivos pertencem ao core21 congelado em
[`022-core-closure.json`](../implementation/evidence/022-core-closure.json:57-58).
O Design A (inline, ~286 linhas, máquina de estados e providers no próprio
`module.ts`) **não está presente** no arquivo final — ele só existe nos commits
históricos `5528162`/`384e4f4`. Faltava confirmar se o fix de segurança do
ADR0011 (Finding A2) sobreviveu equivalentemente no Design B.

## Finding A2 — o que o ADR0011 exige

[ADR0011, §"Finding A2"](0011-private-nest-registration.md):

> fundir options/database sem presença eager independente deixa um registro async
> request-scoped invisível ao registry: seu factory pode nunca executar. Outro
> registro DEFAULT pode então configurar/ativar o registry, ocultando a duplicação.

A correção exigida: um provider `RESERVATION` (`FactoryProvider<string>`, escopo
`DEFAULT`, dependências **somente** `[REGISTRY, MARKER]`) que reserva presença de
forma síncrona e independente de qualquer dependência async/request-scoped do
consumidor. O provider de banco (`TENANT_DATABASE`/`CONTEXT_DATABASE`) depende de
`RESERVATION` para garantir que sua própria reserva já ocorreu antes de executar o
factory de configuração do usuário.

## Evidência de código — Design B já implementa o mesmo padrão

`packages/tenancy/src/nest/registration.ts:97-109` (função `registration`):

```ts
const reservation: FactoryProvider<string> = {
  provide: RESERVATION, scope: Scope.DEFAULT, inject: [REGISTRY, MARKER],
  useFactory: (registry: RegistrationRegistry, marker: string) => registry.reserve(marker),
};
return {
  module, imports: [RegistryModule, ...imports],
  providers: [{ provide: MARKER, useValue: randomUUID() }, reservation, provider], exports: [token],
};
```

Isto é, byte a byte, o mesmo desenho do ADR0011: `RESERVATION` é `FactoryProvider<string>`
em `Scope.DEFAULT`, injeta **apenas** `[REGISTRY, MARKER]` — nunca as dependências
async do consumidor — e seu factory só chama `registry.reserve(marker)`, devolvendo
o marker primitivo.

Os providers de banco dependem de `RESERVATION` antes de tocar na configuração do
consumidor:

- `syncRegistration` (`registration.ts:111-128`): `inject: [REGISTRY, RESERVATION]`.
- `asyncRegistration` (`registration.ts:130-162`, linha 146):
  `inject: [REGISTRY, RESERVATION, ...inject] as NonNullable<FactoryProvider<DB>['inject']>` —
  `RESERVATION` entra antes das dependências do `useFactory` do consumidor, e o
  `useFactory` do consumidor (linha 150, `await useFactory(...dependencies)`) só
  roda depois que `registry.register(marker)` (linha 148) já exige reserva prévia
  via `assertPending` (`registration.ts:42-44`).

Isso reproduz exatamente a garantia do ADR0011: a reserva de presença é instanciada
pelo Nest como provider `DEFAULT` independente, portanto nunca herda scope bubbling
de uma dependência `Scope.REQUEST`/`TRANSIENT` do consumidor — mesmo se o factory de
configuração nunca rodar, a presença já foi reservada e a duplicação é detectada.

`registry.reserve`/`registry.register` (`registration.ts:37-80`) implementam a mesma
máquina de estados do ADR0011 (`unregistered -> claimed -> configured -> active`,
com `failed`/`closed` absorventes e `issued` discriminando reserva de emissão),
closures com arrows, sem `this`/private brand, sem capacidade trafegando no DI —
mesmas invariantes descritas em ADR0011 §"Capacidade" e §"Proxy suportado".

**Conclusão:** Design B cobre o Finding A2 de forma equivalente, não por
coincidência superficial, mas pelo mesmo mecanismo estrutural (RESERVATION
DEFAULT-scoped, independente, bloqueando o provider de banco até reserva prévia).
Não há vulnerabilidade ativa em produção por este finding.

## Cobertura de teste — resposta ao mandato item 6

`packages/tenancy/tests/nest-registration.test.ts` já exercita o cenário exato do
Finding A2, de forma mais ampla que a matriz exigida pelo ADR0011:

- **Linhas 117-127** (`'022 alternative request dependency alone fails bootstrap
  before user factory; mixed request registrations duplicate eagerly'`): um
  registro `Scope.REQUEST` isolado falha com `TENANT_NEST_BOOTSTRAP_INCOMPLETE` e
  `factories` permanece `0` (o factory de configuração do consumidor nunca executa);
  dois registros `Scope.REQUEST` do mesmo tipo falham com
  `TENANT_NEST_DUPLICATE_REGISTRATION`, também com `factories === 0`.
- **Linhas 129-142** (`for mode in ['legacy','context'] × scope in [REQUEST,TRANSIENT]
  × reverse in [false,true]`): os quatro entrypoints reais (`TenancyModule.forRootAsync`/
  `forContextAsync`) com dependência `REQUEST`/`TRANSIENT` combinados com um driver
  alternativo `DEFAULT`, em ambas as ordens de import, sempre resultam em
  `TENANT_NEST_DUPLICATE_REGISTRATION` — 8 casos cobrindo exatamente a combinação
  "request-scoped legacy/context × registro DEFAULT válido" exigida no plano de
  evidência do ADR0011.
- **Linhas 104-116** (`'022 shared registry mixed drivers ...: eager duplicate'`):
  matriz cruzada `pgMode × otherMode × reverse` (4×4×2 = 32 casos) cobrindo
  `request`/`transient`/`sync`/`async` para o driver alternativo contra os quatro
  entrypoints reais do pg.

A validação independente de QA022 R6 (`docs/qa/022-shared-core-review-r6.md`,
linha "4 B2 — PASS — Registro privado/mixed/eager/scoped/closed/accessors/proxies e
negativos Nest23+11, DI/HTTP instalado") confirma que essa cobertura "eager/scoped"
foi exercitada e aprovada de forma independente sobre o core21 congelado, não é
apenas o código fonte lido por este ADR.

Não há gap de cobertura a registrar: a suíte do Design B não apenas iguala, mas
excede em generalidade a matriz que QA018-Q1 (finding `Q1-F1`) originalmente
apontou como incompleta no Design A — ali a lacuna era específica de
`nest-module.test.ts` não cruzar REQUEST contra os quatro entrypoints DEFAULT
(fechada só em QA018-Q2); aqui o harness genérico (`alternative()`, driver de teste
independente do pg) já nasceu cobrindo a mesma combinação, porque `registration.ts`
é compartilhado por qualquer driver, não reimplementado por tipo de banco.

## Decisão

**Manter o Design B como está.** Nenhuma correção de código é necessária nesta
rodada ou numa futura. O Design A (`5528162`, inline em `module.ts`) é considerado
**redundante** em relação ao mecanismo de segurança (Finding A2): sua lógica foi
superada estruturalmente pelo Design B, que já está em produção, validado por
QA022 R6 e faz parte do core21 congelado.

Recomendação: **arquivar/descartar o Design A** como implementação paralela
descontinuada. Não reabrir `module.ts`/`registration.ts` para portar nada do
Design A. O histórico de commits (`5528162`, ADR0011, QA018/Q2) permanece como
registro de proveniência do mecanismo, não como código a reconciliar.

### Por quê

- Evidência de código linha a linha mostra o mesmo padrão estrutural (RESERVATION
  DEFAULT-scoped e independente) nos dois designs — não é uma coincidência de
  nomenclatura, é a mesma correção arquitetural.
- A suíte de testes do Design B já prova o cenário de exploração do Finding A2
  (request-scope isolado nunca executa o factory, mas a reserva ainda detecta
  duplicação) de forma mais geral que a suíte do Design A no momento do merge.
- QA022 R6 validou essa cobertura independentemente, sobre o core21 congelado,
  antes mesmo deste merge existir — não é uma alegação não verificada.
- Reescrever `registration.ts` para "importar" o Design A violaria o core21
  congelado sem ganho de segurança, só para igualar nomenclatura/estrutura de
  arquivo — contrário à diretriz do projeto de não presumir que paridade de nomes
  implica melhoria.

## Limites desta análise

Não foi verificado aqui (fora do mandato desta rodada): TSC strict/typecheck real,
execução de gates, SQL/RLS real, instalação em consumidor, ou qualquer
comportamento fora do mecanismo de registro Nest DI. Esta análise é leitura de
código e documentação QA existente, não uma nova execução de testes. Se uma
rodada futura quiser reconfirmar em runtime, repetir apenas
`packages/tenancy/tests/nest-registration.test.ts` já basta — não é necessário
reabrir o core21.

Memória consultada: não (todo o contexto necessário veio dos arquivos citados,
conforme orientação do prompt coordenador).
