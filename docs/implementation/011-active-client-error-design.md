# Dev/Test011 — Observer privado de erro do client ativo

**05/11/2026 UTC — Aria. DESIGN FINAL delimitado, não implementação/QA/runtime.**
Motivo: [QA011-ACTIVE-CLIENT-01 HIGH](../qa/011-active-client-error-review.md),
[JSON QA](../qa/evidence/011-active-client-error-review.json) SHA-256
`87a6d17720e2ac690ae885b266e6a1a85b6f91d806c72c69c8a0265884514bb3`.
[Candidato FINAL](evidence/011-staged-executor.json) manifest
`adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df` lido sem apply.
Finding estático de disponibilidade, **RUNTIME NÃO REPRODUZIDO**, não tenant leak.
Não bloqueia base009/010; este fix atende AC3 existente, sem waiver humano novo.
G3 parcial7 não é PASS; G4/G5 intactos. AC3 do rollback oculto segue NÃO ACEITO.

## 1. Decisão e fundamento público no pin

**Observer por lease, antes de resolver acquire; aguardar unidade inteira antes
de liberar.** Nenhuma opção do consumidor, custom Client/driver, hook de query,
monkeypatch, internals invocados, pool.end, logger ou uncaughtException global.
Inspeção somente read-only: pg8.23.1, pg-pool3.14.0, Drizzle1.0.0-rc.5.

- `@types/pg/index.d.ts:202–205`: `Pool.connect(callback): void` público; usar só
  err/client, não o terceiro callback frouxamente tipado. No pg-pool335–357, o
  idleListener sai e a callback é chamada **no mesmo trecho síncrono** do caminho
  padrão. Instalar `client.on('error', handler)` dentro dela **antes de resolve**
  fecha a janela de Promise/microtask. Falha sem client: zero listener/zero release.
- `session.js:53–59` observa só client adquirido pelo próprio ORM; nosso adapter
  continua com PoolClient emprestado. `pool.error` protege idle, não esse checkout.
- `pg-pool384–389` recoloca idleListener **antes** do evento público release;
  `_pulseQueue` pode reemprestar o client sincronicamente antes de release retornar.
  Remover observer apenas depois do retorno pode contaminar a unidade anterior.
- Usar um dispatcher **temporário de release por factory**, não acquire global:
  Map privado só de leases ativos, identidade do client, `prependListener('release',
  dispatcher)` ao primeiro lease e off quando mapa esvaziar. Zero estado global,
  um listener Pool independentemente da concorrência; não alterar maxListeners.
  O dispatcher nunca lança, nem remove listeners alheios. Não varrer container/Pool.
- `client.js:203–228` emite erro terminal antes de end; `end():Promise<void>` é
  público (`@types/pg:316–317`). Esses detalhes do pin sustentam o desenho, não
  nova prova runtime nem garantia contra listeners externos que sabotem o emitter.

## 2. Contrato privado EXATO para a nova candidata

Em `lease.ts`, conservar acquire/transaction/release existentes e acrescentar
somente o membro opcional abaixo; sem export por barrel/subpath:

```typescript
export interface ObservedLeaseErrors {
  readonly seen: boolean;
  readonly reasons: readonly unknown[];
  readonly cleanupReasons: readonly unknown[];
}
// Dentro de LeaseControl<TClient, TTx>:
readonly observedErrors?: (client: TClient) => ObservedLeaseErrors;
```

Em `executor.ts`, tipo/função privados, nenhum export público novo:

```typescript
interface ActiveClientLease {
  readonly client: PoolClient;
  readonly observedErrors: () => ObservedLeaseErrors;
  readonly release: (discard: boolean) => Promise<void>;
}
// Função dentro da closure da factory, compartilhando dispatcher/map privados:
function acquireObservedClient(): Promise<ActiveClientLease>;
```

Adapter: `LeaseControl<ActiveClientLease, NodePgTransaction<TRelations>>`;
acquire chama a função acima; transaction usa exclusivamente
`drizzle({client: lease.client, relations}).transaction(...)`; release/read delegam
ao lease. Wrapper é **recurso**, não ORM/tx fake. Manter generics e callbacks nativos,
sem any/assertions. Quatorze units sentinela antigas sem getter continuam válidas;
getter ausente significa control sem eventos, não justificativa para omiti-lo no pg.

## 3. Registro, saúde e agregação

Handler regular error: só marca seen e acrescenta motivo unknown em ordem de
chegada; **nunca throw**, rejeição solta, release/cancel/log ou callback externo.
Presença explícita, inclusive undefined/null; getter puro/não lançador devolve
snapshot readonly. seen implica reasons não vazio; não usar truthiness do motivo.
End inesperado enquanto ativo também invalida saúde; se não houve erro, registrar
Error próprio de mensagem constante, identificado como diagnóstico de end, não
causa vendor inventada. Conservar os motivos até o helper fazer a coleta final.

`withTenantLease` verifica saúde antes de transaction/setup, depois de setup/antes
de work, e **depois de await work, antes de devolver à callback nativa/COMMIT**.
Se unhealthy, lançar o primeiro motivo observado real, mesmo undefined/null;
não criar AggregateError intermediário ou wrapper a duplicar. Work que rejeita
conserva seu próprio primário. Depois do settlement da transaction, reconsultar
eventos: resolução nominal com erro observado **não** vira sucesso/release normal.
**Não Promise.race contra evento**: callback e transaction em voo são aguardadas
até settlement; não liberar enquanto ainda usam tx. Await externo infinito/hostil
não ganha garantia de cancelamento. Nenhum novo timeout de produto é introduzido.

Agregação uma única vez, após cleanup e última leitura: primário da callback →
rejeição nativa da transaction → reasons em ordem → erro de release → cleanupReasons.
Deduplicar globalmente por Object.is; relançar motivo único intacto, AggregateError
somente para distintos. Nunca flatten AggregateError externo ou fabricar o
secundário oculto da RC. O primeiro motivo usado pelo guard já entra nessa dedupe.
cleanupReasons contém só falhas adicionais de fechamento/detach, não substitui
o erro de release, que continua rejeitando. Não serializar causas/config/SQL/segredos.

## 4. Handoff, release e término dos listeners

Estado privado distingue active, releasing-normal, closing-discard, handed-off e ended.
Em erro observado/inconclusão da unidade, escolher release(true); sucesso confirmado
permite release normal. **Uma chamada**, nunca retry por release que lançou.
Normal: dispatcher trata só client/lease releasing-normal; no evento release do
pin já existe idleListener. Marca handed-off e remove somente handlers próprios
error/end/map **antes do possível recheckout**. Consumer reassume erros idle via
pool.error; nunca remover handler alheio ou manter observer antigo no novo lease.
Dispatcher/onEnd/detach não lançam: falhas próprias viram cleanupReasons.
Discard: manter listener regular até end confirmado; não desanexar só porque
release(true) retornou. End remove handlers/map e resolve fechamento; se já terminou,
usar estado registrado, sem aguardar evento perdido. Adapter aguarda fechamento.
Erro de release **antes do handoff**: manter proteção e aguardar client.end público,
sem segunda release nem pool.end. Agregar falha adicional de end/detach; não retornar
sucesso. Se end não for confirmado, cleanup está incompleto: não retirar o último
guard de um client vivo; guard mínimo autolimpante em end, sem reter work/tenant/
principal/config. Não anunciar ausência de resíduo; owner deve tratar Pool suspeito.
Erro de release **após handoff**: propagar, mas não fechar client possivelmente
reemprestado; idleListener/novo owner já respondem. Não prometer reparar bookkeeping
de Pool após exceção de listener externo. Caminhos normais/end provado removem mapa/
handlers e referências; não há registry permanente, leak planejado ou pool shutdown.

## 5. Aplicação futura e contraprova necessária — NÃO executar agora

| Cinco paths da candidata existentes | Mudança prevista no novo candidato |
| --- | --- |
| `packages/tenancy/src/drizzle/executor.ts` | Acquire callback, observer/dispatcher privado e adapter tipado. |
| `packages/tenancy/src/drizzle/lease.ts` | Getter opcional, guards/collector e motivos adicionais de cleanup. |
| `packages/tenancy/src/drizzle/index.ts` | Preservar exports; nenhuma exposição do seam/observer. |
| `packages/tenancy/src/drizzle/contracts.ts` | API pública inalterada; nenhuma opção/hook novo. |
| `packages/tenancy/src/errors.ts` | Preservar códigos; end-only diagnóstico interno, sem novo código público. |

Dev/Test: manter 14 sentinelas; acrescentar eventos antes de work/durante await,
resolução nominal unhealthy, múltiplos motivos/undefined/null/dedupe, erro de
release antes/depois do handoff, end antecipado, recheckout síncrono e listener
alheio preservado. Nenhum fake emit/seam prova o crash ou isolamento SQL real.
Só após QA-A/Ready/apply/autorização: pai possui fixture/proxy/endpoint privados;
child usa Pool próprio, pool.error idle normal e apenas client.end observador
externo por connect (**não client.error**, que mascararia a candidata antiga).
BEGIN/query/Ready T confirmados + barreira work-paused sem query em voo; pai corta
só esse socket owned e libera I/O finito por IPC, sem sleeps. Comparar controle/
OLD/NEW em escopo autorizado: OLD pode morrer antes do marcador END; NEW deve
aguardar work, rejeitar, descartar uma vez e emitir END sanitizado, não commit
fictício. Pai limpa também OLD fatal: sockets/child/PIDs/backend/oracle18/Pool/
container/rede, sem depender do finally morto; redigir canários/credenciais/erros.
Zero Node/TSC/DB/probe/TMP/spawn/MCP midtask nesta entrega; só este documento.
Memória consultada: contexto coordenador/QA/probe FINAL reaproveitado. Não declarar
HIGH corrigido, AC3 oculto aceito, G4/G5 PASS ou root/base novamente validados.
