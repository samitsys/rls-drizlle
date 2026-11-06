# Dev011 — candidata v2: observer do client ativo

**STAGED_ONLY / código autorado, sem apply ou runtime. HIGH ainda NÃO RESOLVIDO por
prova.** Story011 permanece Draft; não há Ready/Review/Done ou QA/G4/G5. Esta entrega
implementa o desenho FINAL de `QA011-ACTIVE-CLIENT-01`; contraprova nativa permanece
pendente de base QA-A/Ready/apply e autorização correspondente.

## Proveniência e escopo

- Parent v1 **imutável**: `evidence/011-staged-executor.json`, manifest
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`, artifact SHA-256
  `daf5a85376092b8ad6d56fd7d1cea0e540dc809dbfc7636765497b35cf80eb8b`.
  Os cinco bytes/source hashes foram conferidos e reconstruídos em TMP novo.
- QA independente: `../qa/011-active-client-error-review.md`; raw SHA-256
  `87a6d17720e2ac690ae885b266e6a1a85b6f91d806c72c69c8a0265884514bb3`.
  Finding estático de disponibilidade/lifecycle; não houve reprodução runtime ou
  afirmação de tenant leak. A falta de listener do client não é coberta por pool.error.
- Desenho `011-active-client-error-design.md` FINAL, 149 linhas, SHA-256
  `85155a1dc38e275be90a79885fc22708900ff8a3029a6b598aff7d4af42c8aa5`.
- Só executor/lease mudam. Index, contratos e erros da candidata são byte a byte
  iguais ao parent. Baseline do checkout continua: executor/lease **ausentes**, três
  outros arquivos originais intactos. Nada foi aplicado ou escrito em src/tests,
  manifests/locks/configs, stories, QA ou artefatos antigos.
- Produção012 FINAL não alterada; somente seus **inputs congelados de core009 e
  classificador** foram reutilizados por bytes/hashes para evitar ler scripts/testes
  do checkout em WIP. Nenhuma fonte Nest foi editada/compilada aqui, nem testes
  Test011Setter/Test012/Test013 lidos. Nenhum install, lint/gate raiz ou probe repetido.

## Seam privado congelado para test author

`src/drizzle/lease.ts`, export relativo privado, **nunca pelo index**:

```typescript
export interface ObservedLeaseErrors {
  readonly seen: boolean;
  readonly reasons: readonly unknown[];
  readonly cleanupReasons: readonly unknown[];
}
// Único membro acrescentado a LeaseControl<TClient, TTx>:
readonly observedErrors?: (client: TClient) => ObservedLeaseErrors;
```

Acquire/transaction/release e `withTenantLease<TClient, TTx, TResult>` conservam
assinaturas. Controles antigos sem getter permanecem estruturalmente compatíveis;
isso **não é execução das14units**. Getter ausente não habilita omiti-lo no adapter pg.

Em executor.ts, sem export:

```typescript
interface ActiveClientLease {
  readonly client: PoolClient;
  readonly observedErrors: () => ObservedLeaseErrors;
  readonly release: (discard: boolean) => Promise<void>;
}
// Dentro da closure da factory:
function acquireObservedClient(): Promise<ActiveClientLease>;
```

Adapter concreto: `LeaseControl<ActiveClientLease, NodePgTransaction<TRelations>>`.
O wrapper é o recurso emprestado, **não ORM/tx fake**. Drizzle público continua
`drizzle({client: lease.client, relations}).transaction(...)`; access, autorização
antes de connect, canonicalização, GUC preflight/set_config LOCAL binds/await,
callback/metadata/TResult, cinco opções públicas e settingKey REQUIRED não mudam.
Sem nova API pública de timeout/driver/cache/observer ou root export.

## Lifetimes e fluxo candidatos

1. Factory cria Map/dispatcher privados **por instância**, sem listener no bootstrap.
   Acquire usa `Pool.connect(callback)` público, só err/client; não usa o terceiro
   callback frouxo. Instala handler regular client.error **na callback antes de
   resolve**, eliminando no código a janela do acquire Promise v1.
2. `ActiveClientObserver` guarda somente client/estado/motivos/listeners. Handler de
   erro só marca seen/acrescenta unknown; nunca throw/log/cancel/release ou callback
   externo. Snapshot readonly copia arrays, é puro; undefined/null não são ausência.
   End inesperado sem erro anterior registra diagnóstico **próprio**, mensagem
   constante, sem fingir uma causa vendor. Motivos ficam disponíveis à coleta final.
3. Helper consulta saúde antes de transaction/setup, após setup/antes de work e após
   **await work**, antes de devolver à callback nativa/COMMIT. Lança o primeiro motivo
   real, sem Aggregate intermediário. Falha própria de work conserva precedência.
   Transaction e callback iniciada são aguardadas mesmo em rejeição precoce de control;
   não há Promise.race, release antecipado, retry ou promessa de cancelar work hostil.
4. Após settlement, helper recolhe novamente e decide descarte por falha/inconclusão/
   saúde. Observer também reconsulta sua saúde na entrada de release. Uma chamada de
   release; sucesso normal não pode antecipar uma falha futura do próprio release.
5. Dispatcher temporário `pool.prependListener('release', ...)`, **um por factory**
   independentemente da concorrência. Só trata seu client/lease releasing-normal.
   No evento do pin, idleListener já existe: marca handoff monotônico e remove só
   handlers próprios/map antes de `_pulseQueue` poder reemprestar. Nenhum internals
   invocado, varredura de listeners alheios, maxListeners alterado ou registry global.
6. Discard conserva handler regular até client.end **confirmado pelo evento público**;
   não basta release(true) retornar. End já registrado evita aguardar evento perdido.
   Falha de release **antes de handoff** aguarda `client.end()` público e confirmação
   de end, sem segunda release/Pool.end. Falha adicional de end/detach entra em
   cleanupReasons, sem substituir a rejeição de release.
7. Sem end confirmado, erro permanece erro: Map/closure da factory são soltos, mas o
   guard mínimo do client vivo fica até end autolimpante, sem work/tenant/principal/
   config próprios. **Cleanup incompleto não é ausência de resíduo nem Pool seguro**;
   owner deve tratar o Pool suspeito. Não há promessa de reportar continuamente
   eventos futuros depois que a unidade já rejeitou por cleanup incompleto.
8. Falha de release **após handoff** propaga, mas nunca fecha client possivelmente
   reemprestado. Flag monotônica impede perder esse boundary por end reentrante.
   Dispatcher/onEnd/detach não lançam; exceções de detach são coletadas. Só remove
   listeners exatos próprios. Não promete reparar bookkeeping após listener externo
   lançar nem proteger contra sabotagem do emitter por código da aplicação.
9. Uma agregação final, após cleanup/última leitura: primário da callback → rejeição
   da transaction → reasons em ordem → erro de release → cleanupReasons. Object.is
   deduplica globalmente; motivo único intacto, AggregateError externo não achatado.
   Flags/wrappers conservam throw undefined/null. Collector inválido/lançador falha
   fechado com motivo observado, nunca transforma ausência de saúde em sucesso.

As garantias acima são **intenção implementada e revisão estática**, não resultado
runtime. Listener de Pool protege idle sob ownership do consumidor; não foi
substituído por logger/errorMonitor/uncaughtException. Código callback confiável
deve terminar/aguardar seu trabalho. Nenhum novo cancelamento, sandbox SQL, role,
cache, RQB, transação manual ou garantia de hard abort foi introduzido.

## Feedback opcional noEmit e execuções

Node **26.13.0**, TS **7.0.2**, RC.5 exata, pg/types **8.23.1**, pg-pool **3.14.0**.
Deps físicas e lock copiados, **nenhuma aquisição/install/ci**. Config/base rigorosas
integrais: strict/EOPT/noEmit/noEmitOnError true, skipLibCheck false e demais flags
originais. Snapshot próprio completo: cinco candidatos, core/fixture009 congelados
e todos os transitivos reais, não o programa integrado com WIP de outros autores.

Comando em `snapshot/packages/tenancy` do TMP owned:

```sh
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node \
  ../../node_modules/typescript/bin/tsc -p tsconfig.json \
  --pretty false --locale en --noEmit --listFiles
```

Duas execuções: **native1 / exatamente sete tuplas / zero novos**, grafo628. Nenhum
TS2578/erro local ou flag relaxado. Label WAIVER_APPLIED é só classificação desse
feedback, **não tsc PASS, emissão, G3 integral ou solução runtime do HIGH**.

| Execução | Motivo / repetição | Resultado |
| --- | --- | --- |
| setup.mjs | Finding HIGH novo; reconstruir parent e baselines próprios | exit0; cinco sources, sem apply |
| feedback.mjs | Primeiro grafo completo v2 noEmit | instrumento0; native1/7 aceitos/0 novos |
| pid-feedback.mjs | **Finding de evidência**: helper009 original não retorna PID do compiler no record; capturar PID/PGID explicitamente, sem mudar código/config | instrumento0; native1/mesmas sete; PID=PGID81212 ausentes, groupEmpty; sem nova emissão ou probe |
| Diffs/selagem/cleanup | Conservar v1/v2, contexto e ausência dos recursos próprios | Resultado no JSON |

O primeiro child foi aguardado pelo helper; o PID não foi registrado ali, não se
inventa um ID retroativo. Segundo feedback preserva identidade dos mesmos inputs,
config efetiva e diagnósticos, com PID/PGID explícitos. Nenhum teste de processo,
fake emit, connection fault ou DB foi executado. Nenhuma falha de tipos local,
reinstalação, retrabalho de prompt ou subagente.

## Freeze e baselines

| Target futuro | SHA-256 v2 | Diferença do parent v1 |
| --- | --- | --- |
| `packages/tenancy/src/drizzle/executor.ts` | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` | observer/dispatcher/acquire callback |
| `packages/tenancy/src/drizzle/lease.ts` | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` | getter/health/settlement/collector |
| `packages/tenancy/src/drizzle/index.ts` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` | idêntico |
| `packages/tenancy/src/drizzle/contracts.ts` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` | idêntico |
| `packages/tenancy/src/errors.ts` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` | idêntico |

Manifest v2 reconstruível:
`b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
JSON novo `evidence/011-active-client-error-fix.json` contém source UTF-8/diffs contra
v1 e checkout/parent manifest/hashes dos cinco, preservando v1 completo. Baselines
do checkout não se confundem com v1: executor/lease null/ausentes, index
`f43c46af...bc71bc`, contracts `2495e912...298b3`, errors `1de5237f...cda170`
(hashes integrais no JSON). Apply futuro deve reconferir presença/hash e parar em
divergência; nunca sobrescrever user work.

Produção012 e testes consumidores de v1 continuam usando API pública compatível,
mas **precisam rebasear o input privado/transitivo para v2 antes de apply/validação
integrada**. Não foram alterados os artefatos parent,12 ou testes em WIP. AC3 do
rollback secundário oculto **continua BLOCKED / ajuste humano NÃO ACEITO**; o observer
não fabrica causas que o ORM não expõe. Contraprova nativa OLD/NEW, guards/liberação/
handoff e14units/eventos adicionais ficam para os owners autorizados, após barreiras.

Memória consultada: **sim**, consulta inicial e contexto/QA/desenho FINAL/parent por
hash reutilizados. Sem MCP de escrita/handoff midtask ou memória permanente nova.
Cleanup e verificação final de TMP/PIDs/PGIDs estão no JSON antes da entrega.

Selagem concluída em **05/11/2026 01:17:43.667Z**, exit0: cinco fontes v2
reconstruídas do JSON e conferidas por hash, v1 e artefato012 preservados, cinco
baselines originais do checkout iguais. **Onze PIDs conhecidos e um PGID próprio
ausentes**, TSC aguardado, nenhum filho npm criado; TMP/node_modules próprios
removidos e ausência verificada na mesma execução. Nenhum recurso de client/Pool/
socket/DB/HTTP ou lease/output compartilhado criado nesta autoria.

Estado final **STAGED_ONLY_CANDIDATE_V2_AUTHORED**. O HIGH continua estático e
runtime-unproven, sem concessão de QA/Ready/apply; AC3 oculto, G4/G5 permanecem
pendentes/sem novo aceite ou waiver.
